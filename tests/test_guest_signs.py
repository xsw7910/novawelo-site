"""The guest sign generator in a real browser: readiness, downloads, privacy and the demo after them."""
import functools
import http.server
import os
import pathlib
import re
import threading
import unittest
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
PAGE = '/tools/guest-sign-generator/'


class GuestSigns(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT)))
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.origin = f'http://127.0.0.1:{cls.server.server_port}'
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None, args=['--no-sandbox', '--disable-dev-shm-usage'])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def open(self, path=PAGE, locale='en-US', **view):
        page = self.browser.new_page(viewport=view or {'width': 390, 'height': 844}, accept_downloads=True, locale=locale)
        self.addCleanup(page.close)
        page.set_default_timeout(15000)
        self.requests, self.errors = [], []
        page.on('request', lambda r: self.requests.append((r.url, r.post_data)))
        page.on('pageerror', lambda e: self.errors.append(str(e)))
        self.assertEqual(page.goto(self.origin + path).status, 200)
        return page

    def download(self, page, button):
        with page.expect_download() as dl:
            page.locator(button).click()
        return dl.value.suggested_filename, pathlib.Path(dl.value.path()).read_bytes()

    def test_set_and_single_sign_are_made_in_the_browser(self):
        page = self.open()
        self.assertTrue(page.locator('#signs-one').is_disabled())  # only example text so far
        page.fill('#sign-home', 'QA_PRIVATE Cottage')
        page.fill('#sign-ssid', 'QA_PRIVATE_SSID')
        page.fill('#sign-password', 'QA_PRIVATE_PASSWORD')
        page.locator('#signs-count').get_by_text('5 of 6').wait_for()
        name, data = self.download(page, '#signs-all')
        self.assertEqual(name, 'novawelo-guest-signs.pdf')
        self.assertTrue(data.startswith(b'%PDF-') and data.rstrip().endswith(b'%%EOF'))
        self.assertIn(b'/Count 5/', data)  # parking was left empty, so no example sign is printed
        self.assertEqual(data.count(b'/MediaBox[0 0 612 792]'), 5)
        start = int(re.search(rb'startxref\n(\d+)', data)[1])
        self.assertTrue(data[start:].startswith(b'xref'))
        for i, offset in enumerate(re.findall(rb'(\d{10}) 00000 n', data[start:]), 1):
            self.assertTrue(data[int(offset):].startswith(b'%d 0 obj' % i))
        page.check('input[name=paper][value=a4]')
        page.locator('[data-show=checkout]').click()
        page.locator('[data-show=checkout][aria-pressed=true]').wait_for()
        name, data = self.download(page, '#signs-one')
        self.assertEqual(name, 'novawelo-sign-checkout.pdf')
        self.assertIn(b'/Count 1/', data)
        self.assertIn(b'/MediaBox[0 0 595.28 841.89]', data)
        self.assertFalse([u for u, body in self.requests if 'QA_PRIVATE' in u + (body or '')])
        self.assertFalse([u for u, _ in self.requests if not u.startswith((self.origin, 'data:', 'blob:'))])
        self.assertFalse(page.evaluate('!!window.dataLayer || localStorage.length + sessionStorage.length > 0'))
        self.assertEqual(self.errors, [])

    def test_result_shows_the_hosts_own_details_on_the_demo_tablet(self):
        page = self.open()
        self.assertTrue(page.locator('#signs-result').is_hidden())
        page.fill('#sign-home', '<b>Cabin</b>')
        page.fill('#sign-ssid', 'Cabin Guest')
        page.fill('#sign-password', 'pine-tree-1')
        self.download(page, '#signs-all')
        tablet = page.locator('#signs-demo')
        tablet.wait_for()
        self.assertIn('14 days', page.locator('#signs-result').inner_text())
        self.assertIn('<b>cabin</b>', tablet.inner_text().lower())
        tablet.click()
        tablet.locator('[data-go=wifi]').click()
        self.assertIn('Cabin Guest', tablet.inner_text())
        self.assertIn('pine-tree-1', tablet.inner_text())
        self.assertEqual(self.errors, [])

    def test_wrong_password_and_too_much_text_hold_a_sign_back(self):
        page = self.open()
        page.fill('#sign-ssid', 'Cabin')
        page.fill('#sign-password', 'abc')
        page.locator('#sign-wifi-error').get_by_text('WPA passwords').wait_for()
        self.assertTrue(page.locator('#signs-one').is_disabled())
        page.locator('[data-sign=rules] summary').click()
        page.fill('#rules-more', 'x\n' * 80)
        page.locator('#sign-note').get_by_text('too long').wait_for()
        self.assertTrue(page.locator('#signs-one').is_disabled())

    def test_page_and_sign_languages_and_paper(self):
        for lang in ('fr', 'es', 'de'):
            page = self.open(f'/{lang}{PAGE}', locale='de-DE')
            self.assertEqual(page.locator('#sign-language').input_value(), lang)
            self.assertTrue(page.locator('input[value=a4]').is_checked())
            self.assertEqual(self.errors, [])


if __name__ == '__main__':
    unittest.main()
