"""Real local-browser acceptance for translated tools and consent boundaries."""
import functools
import http.server
import json
import os
from pathlib import Path
import threading
import unittest
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
DATA={l:json.loads((ROOT/'locales'/f'{l}.json').read_text()) for l in ('fr','es','de')}
PAGES=('/resources/','/tools/wifi-qr-code/','/tools/checkout-instructions/','/tools/guest-sign-generator/',
       '/guides/airbnb-guest-guide-tablet/','/guides/fire-tablet-guest-guide/','/website-privacy/')

class MultilingualBrowserTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)))
        threading.Thread(target=cls.server.serve_forever,daemon=True).start()
        cls.origin=f'http://127.0.0.1:{cls.server.server_port}'
        cls.pw=sync_playwright().start()
        cls.browser=cls.pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
    @classmethod
    def tearDownClass(cls):
        cls.browser.close();cls.pw.stop();cls.server.shutdown();cls.server.server_close()

    def page(self):
        page=self.browser.new_page(viewport={'width':390,'height':844},accept_downloads=True)
        outside=[];requests=[]
        page.set_default_timeout(10000)
        page.on('request',lambda r:requests.append((r.url,r.post_data)))
        def guard(route):
            if route.request.url.startswith(self.origin+'/'):route.continue_()
            else:
                outside.append(route.request.url)
                if route.request.url.startswith('https://www.googletagmanager.com/gtag/js?'):route.fulfill(body='// GA disabled for local test',content_type='application/javascript')
                else:route.abort()
        page.route('**/*',guard)
        return page,outside,requests

    def visit(self,page,path):
        self.assertEqual(page.goto(self.origin+path).status,200,path)

    def test_home_language_entry_and_equivalent_switch(self):
        languages=list(DATA)
        for i,lang in enumerate(languages):
            page,outside,_=self.page()
            try:
                self.visit(page,'/')
                page.locator('[data-consent="decline"]').click()
                page.locator(f'.nw-home-language a[href="/{lang}/resources/"]').click()
                self.assertEqual(page.url,self.origin+f'/{lang}/resources/')
                self.assertEqual(page.locator('html').get_attribute('lang'),lang)
                page.locator(f'.growth-cards a[href="/{lang}/tools/wifi-qr-code/"]').click()
                self.assertEqual(page.url,self.origin+f'/{lang}/tools/wifi-qr-code/')
                other=languages[(i+1)%len(languages)]
                page.locator(f'.nw-language a[href="/{other}/tools/wifi-qr-code/"]').click()
                self.assertEqual(page.locator('html').get_attribute('lang'),other)
                self.assertEqual(page.locator('h1').inner_text(),DATA[other]['wifi']['title'])
                self.assertEqual(outside,[])
            finally:page.close()

    def test_localized_pages_fit_mobile_tablet_and_desktop(self):
        page,outside,_=self.page()
        try:
            for lang in DATA:
                for path in PAGES:
                    self.visit(page,f'/{lang}'+path)
                    self.assertEqual(page.locator('html').get_attribute('lang'),lang)
                    self.assertEqual(page.locator('h1').count(),1)
                    for width in (320,390,768,1440):
                        page.set_viewport_size({'width':width,'height':900})
                        page.evaluate('document.fonts.ready')
                        self.assertTrue(page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'),(lang,path,width,page.evaluate('document.documentElement.scrollWidth')))
                    if path.startswith('/tools/'):self.assertEqual(page.locator('.analytics-banner').count(),0)
                    else:self.assertTrue(page.locator('.analytics-banner').is_visible())
            self.assertEqual(outside,[])
        finally:page.close()

    def test_localized_consent_and_generator_downloads_remain_local(self):
        for lang,d in DATA.items():
            page,outside,requests=self.page()
            try:
                self.visit(page,f'/{lang}/resources/?utm_source=pinterest&password=NOT_FOR_ANALYTICS')
                banner=page.locator('.analytics-banner')
                self.assertTrue(banner.is_visible())
                self.assertEqual(banner.get_attribute('aria-label'),d['analytics']['aria'])
                self.assertEqual(banner.locator('a').get_attribute('href'),f'/{lang}/website-privacy/')
                self.assertIn(d['analytics']['allow'],banner.locator('[data-consent="allow"]').inner_text())
                self.assertFalse(outside)
                banner.locator('[data-consent="decline"]').click()
                self.assertFalse(outside)
                page.get_by_role('button',name=d['common']['prefs'],exact=True).click()
                banner.locator('[data-consent="allow"]').click()
                page.wait_for_function("window.dataLayer && window.dataLayer.some(x=>x[0]==='event'&&x[1]==='page_view')")
                self.assertNotIn('NOT_FOR_ANALYTICS',page.evaluate('JSON.stringify(window.dataLayer)'))
                # Verify the actual translated hub link emits the existing tool-open event, not an input value.
                page.evaluate("""document.addEventListener('click', e=>{if(e.target.closest('a[href]'))e.preventDefault();},{once:true})""")
                page.locator(f'.growth-cards a[href="/{lang}/tools/wifi-qr-code/"]').click()
                self.assertTrue(page.evaluate("window.dataLayer.some(x=>x[0]==='event'&&x[1]==='tool_open'&&x[2].tool==='wifi_qr')"))
                # Open the real link and ensure accepted marketing consent cannot activate either generator.
                page.locator(f'.growth-cards a[href="/{lang}/tools/wifi-qr-code/"]').click()
                outside.clear();requests.clear()
                self.assertFalse(page.evaluate('!!window.dataLayer || !!window.gtag'))
                js=d['js']
                page.locator('#ssid').fill('QA_PRIVATE_Café')
                page.locator('#wifi-password').fill('abc')
                page.locator('#wifi-form button[type="submit"]').click()
                self.assertEqual(page.locator('#wifi-status').inner_text(),js['wpa_error'])
                page.locator('#wifi-password').fill('QA_PRIVATE_é123456')
                page.locator('#wifi-form button[type="submit"]').click()
                self.assertEqual(page.locator('#wifi-status').inner_text(),js['qr_ready'])
                self.assertEqual(page.locator('#qr-preview canvas').get_attribute('aria-label'),js['qr_aria'])
                self.assertEqual(page.locator('#network-preview').inner_text(),'QA_PRIVATE_Café')
                with page.expect_download() as download:
                    page.locator('#wifi-download').click()
                self.assertEqual(download.value.suggested_filename,js['wifi_filename'])
                self.assertTrue(Path(download.value.path()).read_bytes().startswith(b'\x89PNG'))
                page.evaluate('window.print=()=>{window.testPrinted=true}')
                page.locator('#wifi-print').click()
                self.assertTrue(page.evaluate('window.testPrinted'))
                page.emulate_media(media='print')
                self.assertTrue(page.locator('#wifi-result').is_visible())
                self.assertFalse(page.locator('.nw-language').is_visible())
                page.emulate_media(media='screen')
                page.locator('#wifi-reset').click()
                self.assertFalse(page.locator('#wifi-result').is_visible())
                self.assertTrue(page.locator('#wifi-download').is_disabled())
                self.assertEqual(outside,[])
                self.assertFalse(any('QA_PRIVATE' in u+(p or '') for u,p in requests))
                # Follow the localized checkout related-resource link.
                page.locator(f'.related a[href="/{lang}/tools/checkout-instructions/"]').click()
                outside.clear();requests.clear()
                self.assertFalse(page.evaluate('!!window.dataLayer || !!window.gtag'))
                page.locator('#property').fill('QA_PRIVATE_Casa é')
                page.locator('#checkout-time').fill('13:45')
                page.locator('#checkout-extra').fill('QA_PRIVATE_Extra ü')
                page.locator('#checkout-form button[type="submit"]').click()
                preview=page.locator('#checkout-preview').inner_text()
                clock={'fr':'13 h 45','es':'13:45','de':'13:45 Uhr'}[lang]
                self.assertIn(js['checkout_heading'],preview)
                self.assertIn(js['checkout_time_prefix'].strip()+' '+clock,preview)
                self.assertIn(d['checkout']['tasks'][0],preview)
                self.assertNotIn(d['checkout']['tasks'][4],preview)
                self.assertIn('QA_PRIVATE_Extra ü',preview)
                self.assertIn(js['thank_you'],preview)
                self.assertEqual(page.locator('#checkout-status').inner_text(),js['checkout_ready'])
                with page.expect_download() as download:
                    page.locator('#checkout-download').click()
                self.assertEqual(download.value.suggested_filename,js['checkout_filename'])
                self.assertEqual(Path(download.value.path()).read_text(),preview)
                # Test the real copy-button handler with local-only clipboard substitute.
                page.evaluate("""Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.testCopied=t;}}})""")
                page.locator('#checkout-copy').click()
                self.assertEqual(page.locator('#checkout-status').inner_text(),js['copy_ready'])
                self.assertEqual(page.evaluate('window.testCopied'),preview)
                page.evaluate('window.print=()=>{window.testPrinted=true}')
                page.locator('#checkout-print').click()
                self.assertTrue(page.evaluate('window.testPrinted'))
                page.locator('#checkout-reset').click()
                self.assertFalse(page.locator('#checkout-result').is_visible())
                self.assertTrue(page.locator('#checkout-copy').is_disabled())
                self.assertEqual(outside,[])
                self.assertFalse(any('QA_PRIVATE' in u+(p or '') for u,p in requests))
            finally:page.close()
