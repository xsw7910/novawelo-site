"""Site acceptance tests. Run: python -m unittest discover -s tests -v"""
import os, contextlib, functools, http.server, pathlib, threading, unittest, xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
PAGES = ['/guides/airbnb-guest-guide-tablet/', '/guides/fire-tablet-guest-guide/', '/guides/airbnb-welcome-book-template/', '/tools/wifi-qr-code/', '/tools/checkout-instructions/', '/tools/guest-sign-generator/']
NEW_GUIDES = {
    '/guides/airbnb-cleaning-checklist/': 'NovaWelo_Turnover_Checklist',
    '/guides/airbnb-house-rules-template/': 'NovaWelo_House_Rules_Template',
    '/guides/vacation-rental-parking-instructions-template/': 'NovaWelo_Parking_Instructions_Template',
    '/guides/reduce-repetitive-guest-questions/': 'NovaWelo_Guest_Questions_Checklist',
}
PAGES += list(NEW_GUIDES)
class SiteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(('127.0.0.1',0), functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)))
        threading.Thread(target=cls.server.serve_forever,daemon=True).start()
        cls.origin=f'http://127.0.0.1:{cls.server.server_port}'
        cls.pw=sync_playwright().start()
        cls.browser=cls.pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.shutdown(); cls.server.server_close()
    def setUp(self):
        self.page=self.browser.new_page(viewport={'width':390,'height':844},accept_downloads=True)
    def tearDown(self): self.page.close()
    def visit(self,path):
        response=self.page.goto(self.origin+path)
        self.assertEqual(response.status,200,path)
    def test_seo_pages_are_distinct_indexable_and_mobile(self):
        urls={e.text for e in ET.parse(ROOT/'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
        titles=set()
        for path in PAGES:
            self.assertIn('https://novawelo.novaaistudio.ca'+path,urls)
            self.visit(path)
            self.assertEqual(self.page.locator('h1').count(),1)
            titles.add(self.page.title())
            self.assertEqual(self.page.locator('link[rel=canonical]').get_attribute('href'),'https://novawelo.novaaistudio.ca'+path)
            self.assertGreater(len(self.page.locator('meta[name=description]').get_attribute('content')),60)
            self.assertTrue(self.page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'))
        self.assertEqual(len(titles),len(PAGES))
    def test_resource_hub_links_all_new_pages_and_existing_downloads(self):
        self.visit('/resources/')
        for path in PAGES: self.assertGreater(self.page.locator(f'a[href="{path}"]').count(),0)
        self.assertEqual(self.page.locator('a[href="NovaWelo_Free_Host_Toolkit.pdf"]').count(),1)
        self.assertEqual(self.page.locator('a[href="NovaWelo_Free_Host_Toolkit.docx"]').count(),1)
    def test_new_guides_downloads_and_desktop(self):
        for path, file_stem in NEW_GUIDES.items():
            for size in ({'width': 390, 'height': 844}, {'width': 1440, 'height': 1000}):
                self.page.set_viewport_size(size)
                self.visit('/resources/')
                self.page.locator(f'a[href="{path}"]').click()
                self.assertEqual(self.page.url, self.origin+path)
                self.assertTrue(self.page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'))
                self.assertGreater(self.page.locator('a[href="/#demo"]').count(), 0)
                self.assertGreater(self.page.locator('a[href="/resources/"]').count(), 0)
            for extension, signature in (('pdf', b'%PDF-'), ('docx', b'PK')):
                filename = f'{file_stem}.{extension}'
                with self.page.expect_download() as dl:
                    self.page.locator(f'a[download][href="/resources/{filename}"]').click()
                self.assertEqual(dl.value.suggested_filename, filename)
                contents = pathlib.Path(dl.value.path()).read_bytes()
                self.assertGreater(len(contents), 1000)
                self.assertTrue(contents.startswith(signature))
                self.assertEqual(contents, (ROOT / 'resources' / filename).read_bytes())
    def test_14_day_trial_consistent_on_public_entry_points(self):
        for size in ({'width':390,'height':844},{'width':1440,'height':1000}):
            self.page.set_viewport_size(size)
            self.visit('/')
            if self.page.get_by_role('button',name='Decline analytics').is_visible():
                self.page.get_by_role('button',name='Decline analytics').click()
            self.assertIn('Free for 14 days',self.page.locator('meta[name=description]').get_attribute('content'))
            self.assertEqual(self.page.locator('.perks').get_by_text('14-day free trial',exact=True).count(),1)
            self.assertIn('14 days',self.page.locator('#price .huge').inner_text())
            self.assertTrue(self.page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'))
            self.page.locator('header a[href="help.html"]').click()
            self.assertEqual(self.page.url,self.origin+'/help.html')
            self.assertIn('Your 14 free days start the first time you use it.',self.page.locator('#install .note').inner_text())
            self.page.locator('footer a[href="terms.html"]').click()
            self.assertEqual(self.page.url,self.origin+'/terms.html')
            self.assertIn('NovaWelo is free to try for 14 days.',self.page.locator('main').inner_text())
    def test_wifi_generator_local_download(self):
        requests=[]
        self.page.on('request', lambda r: requests.append(r.url))
        self.visit('/tools/wifi-qr-code/')
        self.page.get_by_label('Network name (SSID)').fill('Cabin; Guest')
        self.page.get_by_label('Wi-Fi password').fill('Guest:secret123')
        self.page.get_by_role('button',name='Generate QR code').click()
        self.assertTrue(self.page.locator('#qr-preview canvas').is_visible())
        self.assertEqual(self.page.locator('#network-preview').inner_text(),'Cabin; Guest')
        with self.page.expect_download() as dl: self.page.get_by_role('button',name='Download PNG').click()
        self.assertEqual(dl.value.suggested_filename,'novawelo-guest-wifi.png')
        self.assertGreater(pathlib.Path(dl.value.path()).stat().st_size,100)
        self.assertFalse(any(not u.startswith(self.origin) and not u.startswith('data:') for u in requests),requests)
        self.assertFalse(any('Guest:secret123' in u for u in requests),requests)
        self.assertTrue(self.page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'))
    def test_checkout_copy_and_print_preview(self):
        self.visit('/tools/checkout-instructions/')
        self.page.get_by_label('Property name').fill('Lakeview Cottage')
        self.page.get_by_label('Checkout time').fill('10:30')
        self.page.get_by_label('Additional instructions').fill('Leave the key on the table.')
        self.page.get_by_role('button',name='Generate instructions').click()
        result=self.page.locator('#checkout-preview').inner_text()
        self.assertIn('Lakeview Cottage',result)
        self.assertIn('10:30 AM',result)
        self.assertIn('Leave the key on the table.',result)
        self.assertTrue(self.page.get_by_role('button',name='Print / save PDF').is_enabled())
        with self.page.expect_download() as dl: self.page.get_by_role('button',name='Download text').click()
        self.assertIn('Leave the key on the table.',pathlib.Path(dl.value.path()).read_text())
    def test_analytics_requires_affirmative_consent_and_safe_events(self):
        requests=[]
        self.page.route('https://www.googletagmanager.com/**',lambda route:(requests.append(route.request.url),route.fulfill(body='// test tag',content_type='application/javascript')))
        self.visit('/resources/?utm_source=tiktok&utm_medium=organic_video&utm_campaign=guest_wifi_day01&password=SHOULD_NOT_LEAK')
        self.assertEqual(requests,[])
        self.page.get_by_role('button',name='Decline analytics').click()
        self.assertEqual(requests,[])
        self.page.get_by_role('button',name='Analytics preferences').click()
        self.page.get_by_role('button',name='Allow analytics').click()
        self.page.wait_for_function("window.dataLayer && window.dataLayer.some(x=>x[0]==='event' && x[1]==='page_view')")
        self.assertEqual(len(requests),1)
        self.assertNotIn('SHOULD_NOT_LEAK',self.page.evaluate('JSON.stringify(window.dataLayer)'))
        self.assertIn('guest_wifi_day01',self.page.evaluate('JSON.stringify(window.dataLayer)'))
        with self.page.expect_download():
            self.page.get_by_role('link',name='Download PDF').click()
        self.assertTrue(self.page.evaluate("window.dataLayer.some(x=>x[0]==='event' && x[1]==='toolkit_download')"))
        self.page.goto(self.origin+'/tools/wifi-qr-code/')
        self.assertFalse(self.page.evaluate("!!window.dataLayer"))
if __name__=='__main__': unittest.main()
