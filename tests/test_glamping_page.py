"""Acceptance checks for the new standalone English glamping guide."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET
import unittest
import importlib.util

ROOT = Path(__file__).resolve().parents[1]
ROUTE = "/guides/glamping-guest-guide/"
URL = "https://novawelo.novaaistudio.ca" + ROUTE

class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.links, self.canonical, self.sources, self.headings, self.meta = [], [], [], [], {}
        self.language = ""
        self.feed(text)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.language = a.get("lang")
        elif tag == "a":
            self.links.append(a.get("href",""))
        elif tag == "link":
            if a.get("rel") == "canonical":
                self.canonical.append(a.get("href"))
            elif a.get("rel") in ("stylesheet", "icon"):
                self.sources.append(a.get("href"))
        elif tag in ("script", "img") and a.get("src"):
            self.sources.append(a["src"])
        elif tag in ("h1", "h2"):
            self.headings.append(tag)
        elif tag == "meta":
            self.meta[a.get("name", a.get("property"))] = a.get("content")

class GlampingPageTests(unittest.TestCase):
    def test_guide_is_indexable_discoverable_and_linked_to_existing_tools(self):
        path = ROOT / ROUTE.strip("/") / "index.html"
        self.assertTrue(path.is_file(), "Glamping guest guide has not been created")
        raw = path.read_text()
        page = Page(raw)
        self.assertEqual(page.language, "en")
        self.assertEqual(page.headings.count("h1"), 1)
        self.assertEqual(page.canonical, [URL])
        self.assertEqual(page.meta["og:url"], URL)
        self.assertIn("glamping", page.meta["description"].lower())
        self.assertNotIn("noindex", (page.meta.get("robots") or "").lower())
        self.assertIn("14-day free trial", raw)
        self.assertIn("no monthly subscription", raw)
        self.assertIn("/assets/site-analytics.js?v=5", page.sources)
        for href in ("/resources/", "/tools/wifi-qr-code/", "/tools/checkout-instructions/", "/#demo", "/#get"):
            self.assertIn(href, page.links)
        for href in page.links + page.sources:
            if href.startswith("/"):
                path_part = urlsplit(href).path
                target = ROOT / path_part.lstrip("/")
                if path_part.endswith("/"):
                    target /= "index.html"
                self.assertTrue(target.is_file(), href)
        hub = Page((ROOT / "resources/index.html").read_text())
        self.assertEqual(hub.links.count(ROUTE), 1)
        locs = [node.text for node in ET.parse(ROOT / "sitemap.xml").iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        self.assertEqual(locs.count(URL), 1)
        self.assertNotIn("glamping-guest-guide", "\n".join(h for h in page.links if h.startswith(("/fr/","/es/","/de/"))))
        spec = importlib.util.spec_from_file_location("indexnow_glamping", ROOT / "scripts/indexnow.py")
        indexnow = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(indexnow)
        self.assertEqual(indexnow.marketing_urls((ROOT/"sitemap.xml").read_bytes())[URL], "guides/glamping-guest-guide/index.html")
        self.assertTrue(indexnow.is_indexable(raw.encode(), URL))
