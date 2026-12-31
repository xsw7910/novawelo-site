"""Verify the approved cleaning checklist is discoverable and downloadable."""
from pathlib import Path
import hashlib
import unittest
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET
from test_geo_pages import ParsedPage
ROOT = Path(__file__).resolve().parents[1]
ROUTE = "/guides/airbnb-cleaning-checklist/"
URL = "https://novawelo.novaaistudio.ca" + ROUTE
FILES = {
    "NovaWelo_Turnover_Checklist.pdf": "2467778f89d5d4c96ee9b9926f708a629a707e0ad291a3cfa31288efb611d69d",
    "NovaWelo_Turnover_Checklist.docx": "bbcb7a2d82c3e5a4e357a3905a5a730e09d44bdbe278dab33ec761c9ee91d6d0",
}
class TurnoverGuideTests(unittest.TestCase):
    def test_route_in_toolkit_and_sitemap(self):
        self.assertIn(ROUTE, ParsedPage((ROOT/"resources/index.html").read_text()).hrefs)
        urls = [n.text for n in ET.parse(ROOT/"sitemap.xml").iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        self.assertEqual(urls.count(URL), 1)
    def test_approved_files_and_page(self):
        path = ROOT/ROUTE.strip("/")/"index.html"
        self.assertTrue(path.is_file())
        raw = path.read_text()
        page = ParsedPage(raw)
        self.assertEqual(page.canonical, [URL])
        self.assertEqual(page.h1, 1)
        self.assertEqual(page.meta["og:url"], URL)
        self.assertIn("14 days", raw)
        self.assertIn("No monthly subscription", raw)
        self.assertIn("/help.html#clean", page.hrefs)
        for filename, expected in FILES.items():
            self.assertIn("/resources/"+filename, page.hrefs)
            self.assertEqual(hashlib.sha256((ROOT/"resources"/filename).read_bytes()).hexdigest(), expected)
        for href in page.hrefs+page.assets:
            if href.startswith("/"):
                route = urlsplit(href).path
                target = ROOT/route.lstrip("/")
                if route.endswith("/"): target /= "index.html"
                self.assertTrue(target.is_file(), href)
