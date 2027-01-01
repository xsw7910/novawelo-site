#!/usr/bin/env python3
"""Notify IndexNow of changed NovaWelo marketing pages after successful Pages deploy."""
import argparse
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import subprocess
import time
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, Request, build_opener
import xml.etree.ElementTree as ET

HOST = "novawelo.novaaistudio.ca"
ORIGIN = f"https://{HOST}"
KEY = "51c1799c09814f30bd941a3447eb567f"
KEY_URL = f"{ORIGIN}/{KEY}.txt"
ENDPOINT = "https://api.indexnow.org/indexnow"
GH_API = "https://api.github.com/repos/xsw7910/novawelo-site"
ROOT = Path(__file__).resolve().parents[1]
PUBLIC_PATH = re.compile(r"/(?:help\.html|resources/|(?:guides|tools)/[a-z0-9]+(?:-[a-z0-9]+)*/|(?:fr|es|de)/(?:resources/|tools/(?:wifi-qr-code|checkout-instructions|guest-sign-generator)/|guides/(?:airbnb-guest-guide-tablet|fire-tablet-guest-guide)/))?")
SHA = re.compile(r"[a-f0-9]{40}")

def marketing_urls(xml):
    if xml is None:
        raise RuntimeError("Missing sitemap: refusing to infer public URLs")
    results = {}
    for loc in ET.fromstring(xml).iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc"):
        url = loc.text or ""
        if url.startswith(ORIGIN) and PUBLIC_PATH.fullmatch(url[len(ORIGIN):]):
            path = url[len(ORIGIN):].lstrip("/")
            results[url] = path + "index.html" if url.endswith("/") else path
    return results

class PageMetadata(HTMLParser):
    def __init__(self, raw):
        super().__init__()
        self.canonical = []
        self.noindex = False
        self.feed(raw.decode("utf-8"))
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "link" and "canonical" in attrs.get("rel", "").lower().split():
            self.canonical.append(attrs.get("href"))
        if tag == "meta" and attrs.get("name", "").lower() in ("robots", "bingbot", "googlebot"):
            self.noindex |= bool(re.search(r"\b(?:noindex|none)\b", attrs.get("content", ""), re.I))

def is_indexable(raw, url):
    if raw is None:
        return False
    meta = PageMetadata(raw)
    return not meta.noindex and meta.canonical == [url]

def changed_urls(read, base, head):
    old = marketing_urls(read(base,"sitemap.xml"))
    new = marketing_urls(read(head,"sitemap.xml"))
    result = {}
    for url in old.keys() | new.keys():
        path = new.get(url) or old[url]
        before, after = read(base,path), read(head,path)
        old_public = url in old and is_indexable(before,url)
        new_public = url in new and is_indexable(after,url)
        if new_public and (not old_public or before != after):
            result[url] = "updated" if old_public else "added"
        elif old_public and after is None:
            result[url] = "deleted"
    return result

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def http(request):
    try:
        with build_opener(NoRedirect).open(request, timeout=15) as response:
            return response.status, response.read(2_000_000)
    except HTTPError as exc:
        return exc.code, exc.read(1024)

def get_live(url):
    return http(Request(url, headers={"Cache-Control":"no-cache", "User-Agent":"NovaWelo-IndexNow/1"}))

def post(payload):
    status, _ = http(Request(ENDPOINT, data=json.dumps(payload).encode("utf-8"),
                             headers={"Content-Type":"application/json; charset=utf-8"},method="POST"))
    return status

def notify(changes, get=get_live, submit=post):
    if not changes:
        print("No changed public marketing URLs; nothing submitted.")
        return None
    if len(changes)>10000 or any(not url.startswith(ORIGIN) or not PUBLIC_PATH.fullmatch(url[len(ORIGIN):])
                                 or change not in ("added","updated","deleted") for url,change in changes.items()):
        raise RuntimeError("Unexpected URL in submission; refusing to notify")
    status, body = get(KEY_URL)
    if status != 200 or body.strip() != KEY.encode():
        raise RuntimeError(f"IndexNow key is not verified live (HTTP {status}); nothing submitted.")
    for url, change in sorted(changes.items()):
        status, body = get(url)
        if (status not in (404,410) if change=="deleted" else status!=200 or not is_indexable(body,url)):
            raise RuntimeError(f"Live HTML/status not consistent with {change}: {url} (HTTP {status}); nothing submitted.")
    status = submit({"host":HOST,"key":KEY,"keyLocation":KEY_URL,"urlList":sorted(changes)})
    if status not in (200,202):
        raise RuntimeError(f"IndexNow HTTP {status}; not accepted. No automatic resubmission.")
    print(f"IndexNow HTTP {status}: {'received' if status==200 else 'received, key validation pending'}; not proof of indexing.")
    return status

def git_read(sha, path):
    if not SHA.fullmatch(sha):
        raise RuntimeError("Invalid commit SHA")
    subprocess.run(["git","cat-file","-e",f"{sha}^{{commit}}"],cwd=ROOT,check=True)
    check = subprocess.run(["git","cat-file","-e",f"{sha}:{path}"],cwd=ROOT,stderr=subprocess.DEVNULL)
    if check.returncode:
        return None
    return subprocess.check_output(["git","show",f"{sha}:{path}"],cwd=ROOT)

def gh_get(path):
    # Only GitHub's ephemeral read-only Actions credential is used, never in IndexNow payload.
    headers = {"Accept":"application/vnd.github+json", "User-Agent":"NovaWelo-IndexNow/1",
               "X-GitHub-Api-Version":"2022-11-28"}
    if token := os.getenv("GH_TOKEN"):
        headers["Authorization"] = f"Bearer {token}"
    status, body = http(Request(GH_API+path, headers=headers))
    if status!=200:
        raise RuntimeError(f"GitHub deployment API HTTP {status}; nothing submitted")
    return json.loads(body)

def deployment_range(deployments, statuses, target):
    """Deployment list is newest first; compare target with preceding successful main deployment."""
    seen_target = False
    for deployment in deployments:
        if deployment["ref"] != "main":
            continue
        sha = deployment["sha"]
        if (not seen_target and sha != target) or (seen_target and sha == target):
            continue
        verified = any(status["state"]=="success" and status.get("environment_url") in (ORIGIN,ORIGIN+"/")
                       for status in statuses(deployment["id"]))
        if not seen_target:
            if verified:
                seen_target = True
        elif verified:
            if not SHA.fullmatch(sha):
                raise RuntimeError("Invalid previous deployment SHA")
            return sha
    if seen_target:
        raise RuntimeError("No previous successful Pages deployment in history; no bulk submission")
    return None

def wait_for_deployment(target):
    if not SHA.fullmatch(target):
        raise RuntimeError("Invalid target commit SHA")
    for attempt in range(24):
        deployments=gh_get("/deployments?environment=github-pages&per_page=30")
        baseline=deployment_range(deployments,lambda id:gh_get(f"/deployments/{int(id)}/statuses"),target)
        if baseline:
            return baseline
        if attempt < 23:
            time.sleep(20)
    raise RuntimeError("Timed out waiting for successful Pages deployment; nothing submitted.")

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    group=parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--deployment-sha")
    group.add_argument("--base")
    parser.add_argument("--head")
    parser.add_argument("--submit",action="store_true")
    args=parser.parse_args()
    if args.deployment_sha:
        if args.head:
            parser.error("--head cannot be combined with --deployment-sha")
        head=args.deployment_sha
        base=wait_for_deployment(head)
    else:
        if not args.head or args.submit:
            parser.error("--base requires --head and is dry-run only")
        base,head=args.base,args.head
    if not (ROOT/f"{KEY}.txt").read_text(encoding="utf-8").strip() == KEY:
        raise RuntimeError("Repository key file mismatch")
    changes=changed_urls(git_read,base,head)
    print(f"Baseline {base}, deployed candidate {head}", flush=True)
    print(json.dumps(changes,indent=2,sort_keys=True),flush=True)
    if args.submit:
        notify(changes)
    else:
        print("Dry run: no notification sent.")

if __name__=="__main__":
    main()
