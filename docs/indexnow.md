# IndexNow notifications for NovaWelo

The existing GitHub Pages branch deployment is unchanged. GitHub's dynamic
`pages build and deployment` workflow has no workflow file in the repository;
a separate main-push workflow waits for a successful `github-pages` deployment
of that exact commit, using the GitHub deployments and statuses API. It finds
the previous successful main deployment and compares the two revisions.
No notification occurs on pull requests or if only key/automation files,
images, scripts, legal pages or sitemap timestamps changed.

Only canonical, indexable HTML pages listed in the sitemap are eligible:
homepage, help.html, resources/, guides/<slug>/ and tools/<slug>/. Added or
changed HTML is checked live for HTTP 200, matching canonical and no noindex;
deleted HTML is eligible if it was public and now returns 404/410.
Removing a sitemap entry alone is not treated as deletion. Redirects, other
hosts, query parameters, fragments, noncanonical URLs, legal pages, downloads,
tests, and verification files are not submitted. Style-only edits do not
trigger a notice. Sitemap remains the full crawler inventory.

The public root UTF-8 key file is `51c1799c09814f30bd941a3447eb567f.txt`.
Every nonempty submission verifies that exact live key first. No secrets or
analytics information are included in the notification. The workflow's
built-in ephemeral GitHub token is read-only for repository contents and
deployments, not sent to IndexNow. No custom token or password is required.

## Verification

1. Merge the integration PR and confirm the Pages deployment succeeds.
2. Confirm the key URL returns 200 and exactly the key:
   `curl -fsS https://novawelo.novaaistudio.ca/51c1799c09814f30bd941a3447eb567f.txt`
3. Open Actions → IndexNow after Pages deployment on the same commit. The
   first key-only deployment should log no changed marketing URLs and no
   submission. A later content change should log that deployment's exact
   before/after commit SHAs and only the changed candidate URLs.
4. HTTP 200 is received; HTTP 202 is received but key validation is
   pending. Neither means a URL is indexed. Inspect Bing Webmaster Tools
   IndexNow URL submission history/index reports separately.
5. A deployment timeout, live status mismatch, missing previous deployment
   or non-200/202 endpoint result fails the job. No automated POST retry.
   Examine logs and IndexNow history before rerunning a failed job; do not
   rerun a successful job. If a deployment never succeeded, the following
   successful deployment compares against the previous successful revision.

Local tests: `PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -p test_indexnow.py -v`.
Local no-network preview of any two known Git commits:
`python3 scripts/indexnow.py --base <previous-sha> --head <candidate-sha>`.
No direct manual submission mode is provided; --submit requires confirmation
of the deployment through the GitHub API.

Official protocol: https://www.indexnow.org/documentation and
https://www.indexnow.org/faq
