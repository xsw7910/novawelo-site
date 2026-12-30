import pathlib
import unittest
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from urllib.parse import urlsplit
from zipfile import ZipFile

ROOT = pathlib.Path(__file__).resolve().parents[1]
GUIDES = {
    'airbnb-house-rules-template': 'NovaWelo_House_Rules_Template',
    'vacation-rental-parking-instructions-template': 'NovaWelo_Parking_Instructions_Template',
    'reduce-repetitive-guest-questions': 'NovaWelo_Guest_Questions_Checklist',
}

class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(); self.hrefs = []; self.canonical = []; self.h1 = 0
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'a' and 'href' in attrs: self.hrefs.append(attrs['href'])
        if tag == 'link' and attrs.get('rel') == 'canonical': self.canonical.append(attrs['href'])
        if tag == 'h1': self.h1 += 1

class HostGuideAssets(unittest.TestCase):
    def test_guides_hub_sitemap_assets_and_internal_links(self):
        hub = PageParser()
        hub.feed((ROOT / 'resources/index.html').read_text())
        urls = {n.text for n in ET.parse(ROOT/'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
        for slug, stem in GUIDES.items():
            path = f'/guides/{slug}/'
            article = PageParser()
            article.feed((ROOT / path.strip('/') / 'index.html').read_text())
            self.assertEqual(article.h1, 1)
            self.assertEqual(article.canonical, ['https://novawelo.novaaistudio.ca'+path])
            self.assertIn(path, hub.hrefs)
            self.assertIn(article.canonical[0], urls)
            self.assertIn('/#demo', article.hrefs)
            for href in article.hrefs:
                parsed = urlsplit(href)
                if href.startswith('/') and not parsed.netloc:
                    target = ROOT / parsed.path.lstrip('/')
                    if target.is_dir(): target /= 'index.html'
                    self.assertTrue(target.is_file(), href)
            for ext, magic in [('pdf',b'%PDF-'),('docx',b'PK')]:
                filename = f'{stem}.{ext}'
                self.assertIn(f'/resources/{filename}', article.hrefs)
                asset = ROOT / 'resources' / filename
                self.assertTrue(asset.read_bytes().startswith(magic))
                if ext == 'docx':
                    with ZipFile(asset) as z: self.assertIsNone(z.testzip())
if __name__ == '__main__': unittest.main()
