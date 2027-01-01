"""End-to-end consent and conversion signals using a network-isolated GA tag stub."""
import functools
import http.server
import os
import pathlib
import threading
import unittest
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
TOOLKIT = {
    'NovaWelo_Guest_Message_Templates': ('guest_messages', '/guides/airbnb-guest-message-templates/'),
    'NovaWelo_Turnover_Checklist': ('turnover_checklist', '/guides/airbnb-cleaning-checklist/'),
    'NovaWelo_Free_Host_Toolkit': ('host_toolkit', '/resources/'),
    'NovaWelo_House_Rules_Template': ('house_rules', '/guides/airbnb-house-rules-template/'),
    'NovaWelo_Parking_Instructions_Template': ('parking_instructions', '/guides/vacation-rental-parking-instructions-template/'),
    'NovaWelo_Guest_Questions_Checklist': ('guest_questions', '/guides/reduce-repetitive-guest-questions/'),
}

class ConversionEvents(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0),
            functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT)))
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.origin = f'http://127.0.0.1:{cls.server.server_port}'
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(
            executable_path=os.environ.get('CHROMIUM_PATH') or None,
            args=['--no-sandbox', '--disable-dev-shm-usage'])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        self.page = self.browser.new_page(viewport={'width': 1440, 'height': 1000}, accept_downloads=True)
        self.page.set_default_timeout(8000)
        self.external_requests = []
        self.requests = []
        self.page.on('request', lambda r: self.requests.append((r.url, r.post_data)))
        def route_external(route):
            if route.request.url.startswith(self.origin+'/'):
                route.continue_()
            else:
                self.external_requests.append(route.request.url)
                if route.request.url.startswith('https://www.googletagmanager.com/gtag/js?'):
                    route.fulfill(body='// intentionally no GA telemetry', content_type='application/javascript')
                else: route.abort()
        self.page.route('**/*', route_external)

    def tearDown(self):
        self.page.close()

    def visit(self, path):
        self.assertEqual(self.page.goto(self.origin+path).status, 200)

    def allow(self):
        self.page.get_by_role('button', name='Allow analytics').click()
        self.page.wait_for_function("Array.from(window.dataLayer||[]).some(x=>x[0]==='event' && x[1]==='page_view')")

    def events(self, name):
        return self.page.evaluate("""name=>Array.from(window.dataLayer||[])
            .filter(x=>x[0]==='event'&&x[1]===name).map(x=>x[2]||{})""",name)

    def keep_on_page(self):
        # Click the real visible links; suppress only navigation in this local test
        # so analytics dataLayer remains inspectable. Download tests use real downloads.
        self.page.evaluate("""document.addEventListener('click',event=>{
            if(event.target.closest('a[href]'))event.preventDefault();
        })""")

    def test_direct_demo_landing_distinct_from_click_and_consent(self):
        self.visit('/?utm_source=pinterest&password=DO_NOT_SEND#demo')
        self.assertFalse(self.events('demo_landing'))
        self.assertFalse(self.external_requests)
        self.allow()
        self.assertEqual(self.events('demo_landing'),[{}])
        self.assertEqual(self.events('demo_open'),[])
        self.assertNotIn('DO_NOT_SEND',self.page.evaluate('JSON.stringify(window.dataLayer)'))
        self.page.get_by_role('button',name='Analytics preferences').click()
        self.page.get_by_role('button',name='Allow analytics').click()
        self.assertEqual(self.events('demo_landing'),[{}], 'repeated allow must not double-count')
        self.page.reload()
        self.assertEqual(self.events('demo_landing'),[{}], 'new consented page view counts only once')
        self.visit('/')
        self.page.set_viewport_size({'width':390,'height':844})
        self.assertFalse(self.events('demo_landing'))
        self.page.locator('.hero a[href="#demo"]').click()
        self.assertEqual(self.events('demo_open'),[{}])
        self.assertFalse(self.events('demo_landing'))

    def test_preconsent_demo_click_is_not_a_landing_or_retroactive_event(self):
        self.page.set_viewport_size({'width':390,'height':844})
        self.visit('/')
        # In a fresh context, the prompt is visible but does not block the hero.
        self.page.locator('.hero a[href="#demo"]').click()
        self.assertEqual(self.page.evaluate('location.hash'),'#demo')
        self.assertFalse(self.external_requests)
        self.allow()
        self.assertEqual(self.events('demo_open'),[])
        self.assertEqual(self.events('demo_landing'),[])

    def test_home_to_toolkit_and_store_ctas_with_demo_interaction(self):
        self.page.set_viewport_size({'width':390,'height':844})
        self.visit('/')
        self.allow()
        self.keep_on_page()
        self.page.locator('.hero a[href="#demo"]').click()
        self.assertEqual(self.events('demo_open'),[{}])
        # Actual guest guide navigation and edit demo typing.
        self.page.locator('#demo .touch').click()
        self.page.locator('#demo [data-go="wifi"]').click()
        self.page.set_viewport_size({'width':1440,'height':1000})
        self.page.locator('#fHome').fill('DEMO_PRIVATE_SENTINEL')
        self.assertEqual(self.events('demo_start'),[{}])
        self.assertIn({'screen':'guide'},self.events('demo_screen'))
        self.assertIn({'screen':'wifi'},self.events('demo_screen'))
        self.assertEqual(self.events('edit_demo_start'),[{}])
        self.assertNotIn('DEMO_PRIVATE_SENTINEL',self.page.evaluate('JSON.stringify(window.dataLayer)'))
        self.page.locator('.hero a[href^="https://play.google.com/store/apps/details"]').click()
        self.page.locator('#get a[href^="https://www.amazon.com/gp/mas/dl/android"]').click()
        self.assertEqual(self.events('store_click'),[
            {'store':'google_play','place':'top','demo_used':'yes'},
            {'store':'amazon_appstore','place':'bottom','demo_used':'yes'}])
        self.page.locator('.hero a[href="/tools/guest-sign-generator/"]').click()
        self.assertEqual(self.events('tool_open'),[{'tool':'guest_signs'}])
        self.page.locator('#free-host-toolkit').click()
        self.assertEqual(self.events('toolkit_open'),[{}])
        self.visit('/resources/')
        self.keep_on_page()
        self.page.locator('.growth-cards a[href="/tools/wifi-qr-code/"]').click()
        self.page.locator('.growth-cards a[href="/tools/checkout-instructions/"]').click()
        self.assertEqual(self.events('tool_open'),[{'tool':'wifi_qr'},{'tool':'checkout'}])
        self.assertFalse(self.events('toolkit_open'))

    def test_all_download_clicks_use_only_known_resource_and_format(self):
        self.visit('/resources/')
        self.allow()
        for stem,(resource,path) in TOOLKIT.items():
            self.visit(path)
            for i,ext in enumerate(('pdf','docx')):
                filename=f'{stem}.{ext}'
                with self.page.expect_download() as dl:
                    self.page.locator(f'a[download][href$="{filename}"]').click()
                self.assertEqual(dl.value.suggested_filename,filename)
                self.assertEqual(pathlib.Path(dl.value.path()).read_bytes(),(ROOT/'resources'/filename).read_bytes())
                self.assertEqual(self.events('toolkit_download')[-1],{'format':ext,'resource':resource})
                self.assertEqual(len(self.events('toolkit_download')),i+1)
            # A lookalike URL, filename and private query are never emitted.
            self.keep_on_page()
            self.page.evaluate("""()=>{const a=document.createElement('a');
                a.href='/resources/NovaWelo_Private.pdf?note=DO_NOT_SEND';a.textContent='Unlisted test resource';document.body.append(a);}""")
            self.page.get_by_text('Unlisted test resource').click()
            self.assertEqual(len(self.events('toolkit_download')),2)
            self.assertNotIn('DO_NOT_SEND',self.page.evaluate('JSON.stringify(window.dataLayer)'))

    def test_tools_remain_local_even_after_marketing_consent(self):
        self.visit('/resources/')
        self.allow()
        for path in ('/tools/wifi-qr-code/','/tools/checkout-instructions/'):
            self.requests.clear(); self.external_requests.clear()
            self.visit(path)
            self.assertFalse(self.page.evaluate("!!window.dataLayer || !!window.gtag"))
            if 'wifi' in path:
                self.page.get_by_label('Network name (SSID)').fill('QA_PRIVATE_SSID')
                self.page.get_by_label('Wi-Fi password').fill('QA_PRIVATE_PASSWORD')
                self.page.get_by_role('button',name='Generate QR code').click()
                self.assertTrue(self.page.locator('#qr-preview canvas').is_visible())
            else:
                self.page.get_by_label('Property name').fill('QA_PRIVATE_PROPERTY')
                self.page.get_by_label('Additional instructions').fill('QA_PRIVATE_NOTE')
                self.page.get_by_role('button',name='Generate instructions').click()
                self.assertIn('QA_PRIVATE_NOTE',self.page.locator('#checkout-preview').inner_text())
            self.assertFalse(self.external_requests)
            self.assertFalse(any('QA_PRIVATE' in (url+(post or '')) for url, post in self.requests))
            self.assertFalse(self.page.evaluate("!!window.dataLayer || !!window.gtag"))

    def test_declined_analytics_never_tracks_demo_or_downloads(self):
        self.visit('/#demo')
        self.page.get_by_role('button',name='Decline analytics').click()
        self.assertFalse(self.external_requests)
        self.page.locator('#demo .touch').click()
        self.assertFalse(self.events('demo_landing'))
        self.assertFalse(self.events('demo_start'))
        self.visit('/guides/airbnb-house-rules-template/')
        with self.page.expect_download():
            self.page.get_by_role('link',name='Download PDF').click()
        self.assertFalse(self.events('toolkit_download'))
        self.assertFalse(self.external_requests)

if __name__=='__main__': unittest.main()
