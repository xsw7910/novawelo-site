"""Acceptance tests for the crawlable product facts and guide comparison pages."""
import json
from html.parser import HTMLParser
from pathlib import Path
import unittest
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET
import importlib.util

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://novawelo.novaaistudio.ca"
FACTS = "/guides/novawelo-product-facts/"
COMPARE = "/guides/digital-guest-guide-comparison/"
APP_ID = ORIGIN + "/#software"
PLAY = "https://play.google.com/store/apps/details?id=com.novaaistudio.guest_tablet_app"
FIRE = "https://www.amazon.com/gp/mas/dl/android?p=com.novaaistudio.guest_tablet_app"
SOURCES = {
    "https://touchstay.com/digital-guidebook",
    "https://touchstay.com/pricing-entry",
    "https://betterstr.com/services/guestbook/",
    "https://getporchkit.com/",
}

class ParsedPage(HTMLParser):
    def __init__(self, raw):
        super().__init__()
        self.hrefs, self.canonical, self.assets, self.schemas, self.h1, self.meta = [], [], [], [], 0, {}
        self.in_json = False
        self.feed(raw)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a": self.hrefs.append(a.get("href", ""))
        if tag == "h1": self.h1 += 1
        if tag == "link":
            if a.get("rel") == "canonical": self.canonical.append(a.get("href"))
            elif a.get("rel") in ("stylesheet", "icon"): self.assets.append(a.get("href"))
        if tag in ("script", "img") and a.get("src"): self.assets.append(a["src"])
        if tag == "meta": self.meta[a.get("name", a.get("property"))] = a.get("content")
        if tag == "script" and a.get("type") == "application/ld+json": self.in_json = True
    def handle_data(self, data):
        if self.in_json:
            self.schemas.append(json.loads(data))
    def handle_endtag(self, tag):
        if tag == "script": self.in_json = False

def load(route):
    p = ROOT / route.strip("/") / "index.html"
    if route == "/": p = ROOT / "index.html"
    assert p.is_file(), f"Missing page {route}"
    raw = p.read_text(encoding="utf-8")
    return raw, ParsedPage(raw)

class GeoTests(unittest.TestCase):
    def test_both_pages_are_discoverable_and_crawlable(self):
        urls = [n.text for n in ET.parse(ROOT/"sitemap.xml").iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        spec = importlib.util.spec_from_file_location("geo_indexnow", ROOT/"scripts/indexnow.py")
        indexnow = importlib.util.module_from_spec(spec); spec.loader.exec_module(indexnow)
        tracked = indexnow.marketing_urls((ROOT/"sitemap.xml").read_bytes())
        home = load("/")[1]
        hub = load("/resources/")[1]
        for route in (FACTS, COMPARE):
            with self.subTest(route=route):
                raw, page = load(route)
                url = ORIGIN + route
                self.assertEqual(page.h1,1)
                self.assertEqual(page.canonical,[url])
                self.assertEqual(page.meta["og:url"],url)
                self.assertGreater(len(page.meta["description"]),60)
                self.assertEqual(urls.count(url),1)
                self.assertEqual(tracked[url],route.strip("/")+"/index.html")
                self.assertTrue(indexnow.is_indexable(raw.encode(),url))
                self.assertIn(route,home.hrefs)
                self.assertIn(route,hub.hrefs)
                self.assertIn("/#demo",page.hrefs)
                self.assertIn("/resources/",page.hrefs)
                self.assertIn("/assets/site-analytics.js?v=5",page.assets)
                for href in page.hrefs + page.assets:
                    if href.startswith("/"):
                        p = urlsplit(href).path
                        target = ROOT / p.lstrip("/")
                        if p.endswith("/"): target /= "index.html"
                        self.assertTrue(target.is_file(),href)

    def test_locale_generator_preserves_newer_english_hub_lastmod(self):
        spec = importlib.util.spec_from_file_location("geo_i18n", ROOT/"scripts/build_i18n.py")
        i18n = importlib.util.module_from_spec(spec); spec.loader.exec_module(i18n)
        xml = (ROOT/"sitemap.xml").read_text()
        updated = i18n.sitemap(xml)
        self.assertIn("<loc>" + ORIGIN + "/resources/</loc><lastmod>2027-01-01</lastmod>", updated)
        self.assertEqual(xml, updated)

    def test_product_facts_and_home_schema_agree(self):
        raw, page = load(FACTS)
        home = load("/")[1]
        for text in ("14-day free trial","one-time purchase","no subscription","after the first successful sync",
                     "English","French","Spanish","German","Portuguese","Chinese","Japanese","Korean",
                     "same tablet","not an emergency service","Nova AI Studio"):
            self.assertIn(text.lower(),raw.lower(),text)
        self.assertIn(PLAY,page.hrefs); self.assertIn(FIRE,page.hrefs)
        self.assertIn(COMPARE,page.hrefs)
        for page_with_app in (page, home):
            app = next(x for x in page_with_app.schemas if x.get("@type") == "SoftwareApplication")
            self.assertEqual(app["@id"],APP_ID)
            self.assertEqual(app["name"],"NovaWelo")
            self.assertEqual(app["publisher"]["name"],"Nova AI Studio")
            self.assertEqual(set(app["installUrl"]),{PLAY,FIRE})
            self.assertEqual(app["url"],ORIGIN+"/")
            self.assertNotIn("aggregateRating",app)
            self.assertNotIn("offers",app)
            self.assertIn("Android",app["operatingSystem"])

    def test_comparison_identifies_sources_and_limitations(self):
        raw, page = load(COMPARE)
        self.assertTrue(SOURCES.issubset(set(page.hrefs)))
        for term in ("Touch Stay","BetterSTR","PorchKit","NovaWelo","free plan","one-time","not independently tested",
                     "December 31, 2026","published by Nova AI Studio","not affiliated","14-day"):
            self.assertIn(term.lower(),raw.lower(),term)
        self.assertIn(FACTS,page.hrefs)
        self.assertIn("no monthly subscription",raw.lower())
        self.assertNotIn("aggregateRating",raw)
        self.assertNotIn("best app",raw.lower())
