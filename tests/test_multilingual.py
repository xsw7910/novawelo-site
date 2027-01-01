"""Static localized SEO graph, local links and generated-source reproducibility."""
from html.parser import HTMLParser
from html import escape
from pathlib import Path
from urllib.parse import urljoin,urlsplit
import json
import subprocess
import sys
import unittest
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
ORIGIN='https://novawelo.novaaistudio.ca'
LANGS=('en','fr','es','de')
GROUPS=('/resources/','/tools/wifi-qr-code/','/tools/checkout-instructions/','/tools/guest-sign-generator/',
        '/guides/airbnb-guest-guide-tablet/','/guides/fire-tablet-guest-guide/','/website-privacy/')
def url(lang,path):return ('' if lang=='en' else '/'+lang)+path
def file(path):return ROOT/path.lstrip('/')/'index.html'

class Page(HTMLParser):
    def __init__(self,text):
        super().__init__();self.lang=None;self.canonical=[];self.alternates={};self.a=[];self.sources=[];self.title=[];self.description='';self.h1=0;self._title=False;self.feed(text)
    def handle_starttag(self,tag,attributes):
        a=dict(attributes)
        if tag=='html':self.lang=a.get('lang')
        elif tag=='link':
            if a.get('rel')=='canonical':self.canonical.append(a.get('href'))
            if a.get('rel')=='alternate':
                code=a.get('hreflang')
                if code in self.alternates:raise AssertionError('duplicate hreflang '+str(code))
                self.alternates[code]=a.get('href')
            if a.get('rel') in ('stylesheet','icon'):self.sources.append(a.get('href'))
        elif tag=='a':self.a.append(a)
        elif tag in ('script','img') and a.get('src'):self.sources.append(a['src'])
        elif tag=='meta' and a.get('name')=='description':self.description=a.get('content','')
        elif tag=='h1':self.h1+=1
        elif tag=='title':self._title=True
    def handle_endtag(self,tag):
        if tag=='title':self._title=False
    def handle_data(self,data):
        if self._title:self.title.append(data)

class MultilingualStaticTests(unittest.TestCase):
    def test_generated_locale_files_are_current(self):
        subprocess.run([sys.executable,str(ROOT/'scripts/build_i18n.py'),'--check'],check=True)

    def test_all_equivalents_have_reciprocal_self_canonical_and_hreflang(self):
        sitemap={n.text for n in ET.parse(ROOT/'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
        localized_titles=set()
        for path in GROUPS:
            expected={l:ORIGIN+url(l,path) for l in LANGS}
            expected['x-default']=expected['en']
            for lang in LANGS:
                current=url(lang,path)
                p=Page(file(current).read_text())
                self.assertEqual(p.lang,lang,current)
                self.assertEqual(p.h1,1,current)
                self.assertEqual(p.canonical,[expected[lang]],current)
                self.assertEqual(p.alternates,expected,current)
                for l in LANGS:
                    self.assertEqual(len([a for a in p.a if a.get('href')==url(l,path) and a.get('lang')==l]),1,(current,l))
                self.assertIn(expected[lang],sitemap) if path!='/website-privacy/' else self.assertNotIn(expected[lang],sitemap)
                if lang!='en':
                    title=''.join(p.title);self.assertNotIn(title,localized_titles);localized_titles.add(title)
                    self.assertGreater(len(p.description),70,current)
        self.assertEqual(len(localized_titles),21)

    def test_all_localized_internal_links_and_assets_exist(self):
        for lang in LANGS[1:]:
            for path in GROUPS:
                current=url(lang,path);text=file(current).read_text();p=Page(text)
                for href in p.sources+[a.get('href','') for a in p.a]:
                    link=urlsplit(urljoin(ORIGIN+current,href))
                    if link.netloc!=urlsplit(ORIGIN).netloc:continue
                    target=ROOT/link.path.lstrip('/')
                    if link.path.endswith('/'):target/='index.html'
                    self.assertTrue(target.is_file(),(current,href))
                if path.startswith('/tools/'):
                    self.assertNotIn('site-analytics.js',text,current)
                    self.assertNotIn('googletagmanager.com',text,current)
                    self.assertIn('locale-copy.js',text,current)
                else:
                    self.assertIn('/assets/site-analytics.js?v=5',text,current)
                for phrase in ('TODO TRANSLATE','lorem ipsum','TRANSLATION_PLACEHOLDER'):
                    self.assertNotIn(phrase.lower(),text.lower())
                if path=='/resources/':
                    downloads=[a for a in p.a if 'download' in a]
                    self.assertEqual(len(downloads),2)
                    self.assertTrue(all(a.get('hreflang')=='en' and a['href'].startswith('/resources/') for a in downloads))
                    d=json.loads((ROOT/'locales'/f'{lang}.json').read_text())
                    label=d['common']['english_label']
                    english_guides=['/guides/airbnb-welcome-book-template/','/guides/airbnb-house-rules-template/',
                                    '/guides/vacation-rental-parking-instructions-template/','/guides/reduce-repetitive-guest-questions/']
                    for href,title in zip(english_guides,d['hub']['english_guides']):
                        self.assertNotIn('('+label.lower()+')',title.lower())
                        self.assertIn(f'href="{href}" hreflang="en">{escape(title)} ({escape(label)})</a>',text)

        home=Page((ROOT/'index.html').read_text())
        self.assertEqual(home.alternates,{})
        for lang in LANGS[1:]:
            self.assertTrue(any(a.get('href')==url(lang,'/resources/') for a in home.a))
