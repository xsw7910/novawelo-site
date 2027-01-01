"""Static guest-sign examples are discoverable without executing the tool."""
from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
DIR = '/assets/guest-sign-examples/'
FILES = {
    'airbnb-welcome-sign.webp', 'vacation-rental-wifi-qr-sign.webp',
    'airbnb-house-rules-sign.webp', 'vacation-rental-parking-sign.webp',
    'airbnb-checkout-sign.webp', 'vacation-rental-emergency-info-sign.webp',
}

class Gallery(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.in_gallery = False
        self.images = []
        self.captions = []
        self.caption = False
        self.copy = []
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'section' and attrs.get('id') == 'sign-examples':
            self.in_gallery = True
        if self.in_gallery and tag == 'img':
            self.images.append(attrs)
        if self.in_gallery and tag == 'figcaption':
            self.caption = True
            self.captions.append('')

    def handle_endtag(self, tag):
        if self.in_gallery and tag == 'figcaption':
            self.caption = False
        if self.in_gallery and tag == 'section':
            self.in_gallery = False

    def handle_data(self, text):
        if self.in_gallery:
            self.copy.append(text)
        if self.caption:
            self.captions[-1] += text


class GuestSignImagesTests(unittest.TestCase):
    def test_each_tool_page_has_six_accessible_static_example_images(self):
        for prefix, example_note in (('', 'English'), ('fr/', 'anglais'), ('es/', 'inglés'), ('de/', 'Englisch')):
            page = ROOT / (prefix + 'tools/guest-sign-generator/index.html')
            source = page.read_text()
            with self.subTest(page=page):
                gallery = Gallery(source)
                self.assertEqual({img.get('src') for img in gallery.images}, {DIR + name for name in FILES})
                self.assertEqual(len(gallery.images), 6)
                self.assertEqual(len(gallery.captions), 6)
                self.assertTrue(all(len(caption.strip()) > 25 for caption in gallery.captions))
                self.assertIn(example_note, ''.join(gallery.copy))
                self.assertGreater(source.index('id="sign-examples"'), source.index('</form>'))
                for attrs in gallery.images:
                    self.assertGreater(len(attrs['alt']), 20)
                    self.assertEqual(attrs['loading'], 'lazy')
                    self.assertGreater(int(attrs['width']), 0)
                    self.assertGreater(int(attrs['height']), int(attrs['width']))
                    image = ROOT / attrs['src'].lstrip('/')
                    self.assertTrue(image.is_file())
                    self.assertLess(image.stat().st_size, 100_000)
                    self.assertEqual(image.read_bytes()[8:12], b'WEBP')
                self.assertLess(sum((ROOT / i['src'].lstrip('/')).stat().st_size for i in gallery.images), 400_000)

if __name__ == '__main__': unittest.main()
