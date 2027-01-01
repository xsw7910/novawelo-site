import pathlib,unittest,xml.etree.ElementTree as ET
ROOT=pathlib.Path(__file__).resolve().parents[1]
PAGES=['guides/airbnb-guest-guide-tablet','guides/fire-tablet-guest-guide','guides/airbnb-welcome-book-template','tools/wifi-qr-code','tools/checkout-instructions','tools/guest-sign-generator']
class StaticTests(unittest.TestCase):
    def test_pages_in_sitemap_and_resource_hub(self):
        locs={x.text for x in ET.parse(ROOT/'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
        hub=(ROOT/'resources/index.html').read_text()
        for p in PAGES:
            self.assertTrue((ROOT/p/'index.html').exists(),p)
            self.assertIn('https://novawelo.novaaistudio.ca/'+p+'/',locs)
            self.assertIn('href="/'+p+'/"',hub)
