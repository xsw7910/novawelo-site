"""Verify the homepage identifies NovaWelo as its own brand and product."""
import re
import unittest
from pathlib import Path
from html import unescape

from test_geo_pages import load, ORIGIN, APP_ID, PLAY, FIRE

HOME = ORIGIN + "/"
ORG_ID = HOME + "#organization"
SITE_ID = HOME + "#website"
TITLE = "NovaWelo - Digital Guest Guide for Airbnb & Vacation Rentals"
PRODUCT_PROFILE = "https://www.producthunt.com/posts/novawelo"
BRAND_PROFILES = {
    "https://www.facebook.com/100063745555316/",
    "https://www.linkedin.com/company/novaaistudio-ca/",
    "https://www.youtube.com/@Nova_AI_App_Studio",
}


class BrandSearchTests(unittest.TestCase):
    def test_title_social_title_and_visible_heading_identify_brand(self):
        raw, page = load("/")
        title = unescape(re.search(r"<title>(.*?)</title>", raw, re.S).group(1))
        heading = re.sub(r"<[^>]+>", "", re.search(r"<h1>(.*?)</h1>", raw, re.S).group(1))
        self.assertEqual(title, TITLE)
        self.assertEqual(page.meta["og:title"], TITLE)
        self.assertEqual(page.h1, 1)
        self.assertIn("NovaWelo - Digital Guest Guide", unescape(heading))
        self.assertEqual(page.canonical, [HOME])

    def test_distinct_website_identity_connects_product_and_publisher(self):
        _, page = load("/")
        websites = [s for s in page.schemas if s.get("@type") == "WebSite"]
        self.assertEqual(len(websites), 1)
        website = websites[0]
        self.assertEqual(website["@id"], SITE_ID)
        self.assertEqual(website["name"], "NovaWelo")
        self.assertEqual(website["alternateName"], "NovaWelo - Digital Guest Guide")
        self.assertEqual(website["url"], HOME)
        self.assertEqual(website["about"]["@id"], APP_ID)
        self.assertEqual(website["publisher"]["@id"], ORG_ID)

    def test_product_and_studio_have_separate_identity_links(self):
        _, page = load("/")
        organizations = [s for s in page.schemas if s.get("@type") == "Organization"]
        self.assertEqual(len(organizations), 1)
        organization = organizations[0]
        app = next(s for s in page.schemas if s.get("@type") == "SoftwareApplication")
        self.assertEqual(organization["@id"], ORG_ID)
        self.assertEqual(organization["name"], "Nova AI Studio")
        self.assertEqual(set(organization["sameAs"]), BRAND_PROFILES)
        self.assertEqual(app["@id"], APP_ID)
        self.assertEqual(app["publisher"]["@id"], ORG_ID)
        self.assertEqual(set(app["sameAs"]), {PLAY, FIRE, PRODUCT_PROFILE})
        self.assertEqual(set(app["installUrl"]), {PLAY, FIRE})
        self.assertNotIn("aggregateRating", app)
        self.assertNotIn("offers", app)
