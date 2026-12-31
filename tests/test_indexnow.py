import importlib.util
import pathlib
import unittest
from unittest.mock import Mock

FILE = pathlib.Path(__file__).resolve().parents[1] / "scripts/indexnow.py"
spec = importlib.util.spec_from_file_location("indexnow", FILE)
indexnow = importlib.util.module_from_spec(spec)
if FILE.exists():
    spec.loader.exec_module(indexnow)

HOST = "https://novawelo.novaaistudio.ca"
def sitemap(*urls):
    return ("<urlset xmlns='http://www.sitemaps.org/schemas/sitemap/0.9'>" +
            "".join(f"<url><loc>{url}</loc></url>" for url in urls) +
            "</urlset>").encode()
def html(url):
    return f'<html><head><link rel="canonical" href="{url}"></head></html>'.encode()

class IndexNowTests(unittest.TestCase):
    def test_select_changed_added_and_deleted_only(self):
        root, old, new, unchanged = HOST+"/", HOST+"/guides/old/", HOST+"/guides/new/", HOST+"/resources/"
        snapshots = {
            "base": {"sitemap.xml": sitemap(root, old, unchanged), "index.html": html(root),
                     "guides/old/index.html": html(old), "resources/index.html": html(unchanged)},
            "head": {"sitemap.xml": sitemap(root, new, unchanged), "index.html": html(root)+b"new",
                     "guides/new/index.html": html(new), "resources/index.html": html(unchanged)},
        }
        self.assertEqual(indexnow.changed_urls(lambda sha,p:snapshots[sha].get(p), "base","head"),
                         {root: "updated", new:"added", old:"deleted"})

    def test_ignores_nonmarketing_and_unsafe_paths(self):
        urls = [HOST+"/privacy-google.html", HOST+"/terms.html", HOST+"/website-privacy/",
                HOST+"/tests/", HOST+"/guides/../secret/", HOST+"/guides/x/?secret=1",
                HOST+"/guides/x/#fragment", "https://evil.test/guides/x/", HOST+"/guides/x/index.html"]
        self.assertEqual(indexnow.marketing_urls(sitemap(*urls)), {})

    def test_only_supported_localized_marketing_routes(self):
        paths=['resources/','tools/wifi-qr-code/','tools/checkout-instructions/',
               'guides/airbnb-guest-guide-tablet/','guides/fire-tablet-guest-guide/']
        urls=[HOST+'/'+lang+'/'+path for lang in ('fr','es','de') for path in paths]
        rejects=[HOST+'/it/resources/',HOST+'/fr/website-privacy/',
                 HOST+'/es/guides/not-localized/',HOST+'/de/tools/checkout-instructions/?private=x',
                 HOST+'/fr/tools/../account/',HOST+'/es/help.html']
        result=indexnow.marketing_urls(sitemap(*(urls+rejects)))
        self.assertEqual(set(result),set(urls))
        self.assertEqual(result[HOST+'/fr/tools/wifi-qr-code/'],'fr/tools/wifi-qr-code/index.html')

    def test_sitemap_only_changes_do_not_notify_existing_page(self):
        root=HOST+"/"
        read=lambda sha,p: (sitemap(root)+b"\n"*(sha=="head")) if p=="sitemap.xml" else html(root)
        self.assertEqual(indexnow.changed_urls(read,"base","head"),{})

    def test_key_verified_before_nonempty_submit(self):
        key=Mock(return_value=(404,b"not found"))
        post=Mock()
        with self.assertRaises(RuntimeError):
            indexnow.notify({HOST+"/":"updated"}, key, post)
        post.assert_not_called()

    def test_submits_only_exact_candidate_urls_and_checks_receipt(self):
        get=Mock(side_effect=[(200,indexnow.KEY.encode()),(200,html(HOST+"/")),(404,b"gone")])
        post=Mock(return_value=202)
        self.assertEqual(indexnow.notify({HOST+"/":"updated",HOST+"/guides/gone/":"deleted"},get,post),202)
        payload=post.call_args.args[0]
        self.assertEqual(payload["urlList"],[HOST+"/",HOST+"/guides/gone/"])
        self.assertEqual(payload["host"],"novawelo.novaaistudio.ca")

    def test_wrong_status_does_not_submit(self):
        get=Mock(side_effect=[(200,indexnow.KEY.encode()),(200,html(HOST+"/guides/old/"))])
        post=Mock()
        with self.assertRaises(RuntimeError):
            indexnow.notify({HOST+"/guides/old/":"deleted"},get,post)
        post.assert_not_called()

    def test_api_failure_not_reported_as_accepted(self):
        get=Mock(side_effect=[(200,indexnow.KEY.encode()),(200,html(HOST+"/"))])
        with self.assertRaises(RuntimeError):
            indexnow.notify({HOST+"/":"updated"},get,Mock(return_value=429))

    def test_no_changes_makes_no_requests(self):
        request=Mock()
        self.assertIsNone(indexnow.notify({},request,request))
        request.assert_not_called()

    def test_deployment_baseline_requires_matching_success_and_skips_failed(self):
        target="a"*40; prior="b"*40
        deployments=[{"sha":target,"ref":"main","id":3},{"sha":"c"*40,"ref":"main","id":2},
                     {"sha":prior,"ref":"main","id":1}]
        statuses={3:[{"state":"success","environment_url":HOST+"/"}],2:[{"state":"failure"}],
                  1:[{"state":"inactive"},{"state":"success","environment_url":HOST+"/"}]}
        self.assertEqual(indexnow.deployment_range(deployments, lambda id: statuses[id],target),prior)
        statuses[3]=[{"state":"in_progress"}]
        self.assertIsNone(indexnow.deployment_range(deployments,lambda id:statuses[id],target))

if __name__=="__main__": unittest.main()
