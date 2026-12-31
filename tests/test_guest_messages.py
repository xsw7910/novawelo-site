"""Guest message resource acceptance tests."""
import functools, http.server, os, pathlib, threading, unittest
from pathlib import Path
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright
from test_geo_pages import ParsedPage
ROOT=Path(__file__).resolve().parents[1]
ROUTE='/guides/airbnb-guest-message-templates/'
URL='https://novawelo.novaaistudio.ca'+ROUTE
class GuestMessageTests(unittest.TestCase):
    def test_discovery(self):
        self.assertIn(ROUTE, ParsedPage((ROOT/'resources/index.html').read_text()).hrefs)
        urls=[n.text for n in ET.parse(ROOT/'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
        self.assertEqual(urls.count(URL),1)
    def test_page_downloads_and_copy(self):
        path=ROOT/ROUTE.strip('/')/'index.html'
        self.assertTrue(path.exists())
        page=ParsedPage(path.read_text())
        self.assertEqual(page.h1,1)
        self.assertEqual(page.canonical,[URL])
        self.assertIn('/#demo',page.hrefs)
        server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)))
        threading.Thread(target=server.serve_forever,daemon=True).start()
        origin=f'http://127.0.0.1:{server.server_port}'
        try:
            with sync_playwright() as p:
                browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
                ctx=browser.new_context(viewport={'width':390,'height':844},accept_downloads=True,permissions=['clipboard-read','clipboard-write'])
                tab=ctx.new_page(); external=[]
                tab.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else (external.append(r.request.url),r.abort()))
                self.assertEqual(tab.goto(origin+ROUTE).status,200)
                self.assertEqual(tab.locator('textarea[readonly]').count(),6)
                self.assertEqual(tab.get_by_role('button',name='Copy message',exact=True).count(),6)
                tab.get_by_role('button',name='Decline analytics').click()
                for i in range(6):
                    expected=tab.locator('textarea[readonly]').nth(i).input_value()
                    self.assertIn('[',expected)
                    tab.get_by_role('button',name='Copy message',exact=True).nth(i).click()
                    tab.wait_for_function('expected => navigator.clipboard.readText().then(t=>t===expected)', arg=expected)
                self.assertEqual(external,[])
                self.assertFalse(tab.evaluate('!!window.dataLayer'))
                for ext,sig in [('pdf',b'%PDF'),('docx',b'PK')]:
                    fname='NovaWelo_Guest_Message_Templates.'+ext
                    with tab.expect_download() as dl:
                        tab.locator(f'a[download][href="/resources/{fname}"]').click()
                    self.assertEqual(dl.value.suggested_filename,fname)
                    self.assertTrue(pathlib.Path(dl.value.path()).read_bytes().startswith(sig))
                for width in [390,1440]:
                    tab.set_viewport_size({'width':width,'height':900})
                    self.assertTrue(tab.evaluate('document.documentElement.scrollWidth <= innerWidth'))
                browser.close()
        finally:
            server.shutdown();server.server_close()
