#!/usr/bin/env python3
"""Generate static localized NovaWelo pages and shared UI strings from locales/*.json.

The generated HTML is checked in for GitHub Pages. No runtime translation or external calls.
Run python3 scripts/build_i18n.py then review and test the generated diff.
"""
import argparse
import html
import json
import re
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
ORIGIN='https://novawelo.novaaistudio.ca'
LANGS={'en':'English','fr':'Français','es':'Español','de':'Deutsch'}
LOCALIZED=('fr','es','de')
PAGES={'hub':'/resources/','wifi':'/tools/wifi-qr-code/','checkout':'/tools/checkout-instructions/',
       'signs':'/tools/guest-sign-generator/',
       'guide1':'/guides/airbnb-guest-guide-tablet/','guide2':'/guides/fire-tablet-guest-guide/',
       'privacy':'/website-privacy/'}
OTHER_GUIDES=['/guides/airbnb-welcome-book-template/','/guides/airbnb-house-rules-template/',
              '/guides/vacation-rental-parking-instructions-template/','/guides/reduce-repetitive-guest-questions/']
LASTMOD='2026-12-30'
ALT_START='<!-- locale-alternates:start -->'
ALT_END='<!-- locale-alternates:end -->'
NAV_START='<!-- locale-navigation:start -->'
NAV_END='<!-- locale-navigation:end -->'
SIGNS_START='<!-- signs:start -->'
SIGNS_END='<!-- signs:end -->'
TOOL_KEYS=('wifi','checkout','signs')
STYLE='<link rel="stylesheet" href="/assets/i18n.css?v=1">'
COPY_SCRIPT='<script defer src="/assets/locale-copy.js?v=1"></script>'
ANALYTICS='<script defer src="/assets/site-analytics.js?v=5"></script>'
TOOLS='<script defer src="/assets/host-tools.js?v=3"></script>'
UI='<script defer src="/assets/host-tools-ui.js?v=3"></script>'
QR='<script defer src="/assets/vendor/qrcode-2.0.4.js"></script>'
SIGNS=('<link rel="stylesheet" href="/assets/guest-signs.css?v=2">'+QR+'<script defer src="/assets/guest-signs-copy.js?v=1"></script>'
       '<script defer src="/assets/guest-signs.js?v=1"></script><script defer src="/assets/guide-demo.js?v=1"></script><script defer src="/assets/guest-signs-ui.js?v=1"></script>')
E=html.escape

def url(lang,key):
    return ('' if lang=='en' else '/'+lang)+PAGES[key]

def alternatives(key):
    pairs=[(l,ORIGIN+url(l,key)) for l in LANGS]+[('x-default',ORIGIN+url('en',key))]
    return ALT_START+'\n'+'\n'.join(f'<link rel="alternate" hreflang="{l}" href="{u}">' for l,u in pairs)+'\n'+ALT_END

def language_nav(lang,key,label,home=False):
    cls='nw-home-language' if home else 'nw-language'
    links=[]
    for l,name in LANGS.items():
        current='' if home or l!=lang else ' aria-current="page"'
        links.append(f'<a href="{url(l,key)}" lang="{l}" hreflang="{l}"{current}>{name}</a>')
    return NAV_START+'\n'+f'<nav class="{cls} no-print" aria-label="{E(label)}"><div><span>{E(label)}</span>{"".join(links)}</div></nav>\n'+NAV_END

def link(href,text,cls='',extra=''):
    return f'<a'+(f' class="{cls}"' if cls else '')+f' href="{E(href)}"{extra}>{E(text)}</a>'

def heading(h,level=2):
    return f'<h{level}>{E(h)}</h{level}>'

def para(text):
    return '<p>'+E(text)+'</p>'

def intro(kicker,title,summary):
    return '<div class="growth-intro"><p class="toolkit-kicker">'+E(kicker)+'</p>'+heading(title,1)+para(summary)+'</div>'

def header(lang,key,c):
    return ('<body class="resource-page growth-page localized-page">'+link('#main',c['skip'],'skip')+
            '<header class="resource-header"><div class="wrap">'+
            '<a class="logo" href="/"><img src="/assets/icon.png" alt="" width="36" height="36">NovaWelo</a>'+
            link(url(lang,'hub'),c['resources'],'resource-back')+
            link('/help.html',c['help_en'],'resource-help',' hreflang="en"')+
            link('/#get',c['get'],'btn gold small',' hreflang="en"')+
            '</div></header>'+language_nav(lang,key,c['language_label']))

def footer(lang,key,c):
    items=[link('/',c['home_en'],extra=' hreflang="en"'),link('/help.html',c['help_en'],extra=' hreflang="en"'),
           link(url(lang,'hub'),c['resources']),link(url(lang,'privacy'),c['privacy']),link('/terms.html',c['terms_en'],extra=' hreflang="en"')]
    if key not in TOOL_KEYS:
        items.insert(-1,f'<button type="button" class="analytics-settings">{E(c["prefs"])}</button>')
    return '<footer class="growth-footer"><div class="wrap"><a class="logo" href="/"><img src="/assets/icon.png" alt="" width="36" height="36">NovaWelo</a><p>'+''.join(items)+'</p><small>'+E(c['copyright'])+'</small></div></footer></body></html>\n'

def digital(lang,c):
    return ('<section class="digital-cta no-print"><p class="toolkit-kicker">'+E(c['digital_kicker'])+'</p>'+
            heading(c['digital_title'])+para(c['digital_body'])+para(c['demo_note'])+
            '<div class="actions">'+link('/#demo',c['demo'],'btn dark',' hreflang="en"')+
            link('/#get',c['get'],'btn line',' hreflang="en"')+'</div></section>')

def related(lang,key,d):
    c=d['common'];r=[link(url(lang,k),d[k]['title']) for k in ('guide1','guide2','signs','wifi','checkout') if k!=key]
    r.append(link(url(lang,'hub'),c['toolkit_link']))
    return '<section class="related no-print">'+heading(c['related'])+'<div class="growth-links">'+''.join(r)+'</div></section>'

def head(lang,key,d):
    title=d[key]['title']+' | NovaWelo'
    desc=d[key]['description']
    canon=ORIGIN+url(lang,key)
    scripts=COPY_SCRIPT
    if key=='wifi':scripts+=TOOLS+QR+UI
    elif key=='checkout':scripts+=TOOLS+UI
    elif key=='signs':scripts+=TOOLS+SIGNS
    else:scripts+=ANALYTICS
    return ('<!doctype html>\n<html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n'
            f'<title>{E(title)}</title><meta name="description" content="{E(desc)}"><meta name="theme-color" content="#0d2b2b">\n'
            f'<meta property="og:type" content="website"><meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{canon}"><meta property="og:image" content="{ORIGIN}/assets/icon.png"><meta name="twitter:card" content="summary">\n'
            f'<link rel="canonical" href="{canon}">\n{alternatives(key)}\n'
            '<link rel="icon" href="/assets/icon.png"><link rel="stylesheet" href="/style.css?v=14"><link rel="stylesheet" href="/assets/growth.css?v=2">'+STYLE+scripts+'</head>\n')

def hub(lang,d):
    c,h=d['common'],d['hub']
    out=intro(h['kicker'],h['title'],h['intro'])
    out+='<nav class="tool-links" aria-label="'+E(c['tools_kicker'])+'">'+link(url(lang,'signs'),d['signs']['button'])+link(url(lang,'wifi'),h['wifi_button'])+link(url(lang,'checkout'),h['checkout_button'])+'</nav>'
    out+='<div class="toolkit-downloads">'+link('/resources/NovaWelo_Free_Host_Toolkit.pdf',c['download_pdf_en'],'btn dark',' download hreflang="en"')+link('/resources/NovaWelo_Free_Host_Toolkit.docx',c['download_word_en'],'btn line',' download hreflang="en"')+'</div>'
    out+='<p class="toolkit-formats">'+E(h['formats'])+'</p>'+para(h['download_note'])+'<div class="toolkit-grid">'
    for i,card in enumerate(h['cards'],1):
        out+=f'<article><img src="/resources/host-toolkit-preview-{i}.webp" alt="{E(card["alt"])}" loading="lazy" width="420" height="544"><div>'+heading(card['title'],3)+para(card['body'])+'</div></article>'
    out+='</div><section class="growth-hub">'+heading(h['tools_heading'])+para(h['tools_intro'])+'<div class="growth-cards">'
    s=d['signs']
    out+='<article class="wide">'+heading(s['card_title'],3)+para(s['card_body'])+link(url(lang,'signs'),s['button'],'btn dark')+'</article>'
    for key in ('wifi','checkout'):
        out+='<article>'+heading(h[key+'_card_title'],3)+para(h[key+'_card_body'])+link(url(lang,key),h[key+'_button'],'btn dark')+'</article>'
    out+='</div>'+heading(h['guides_heading'])+'<div class="growth-links">'+''.join(link(url(lang,k),d[k]['title']) for k in ('guide1','guide2'))+'</div>'
    out+=heading(c['more_en_guides'],3)+'<div class="growth-links">'+''.join(link(p,t+' ('+c['english_label']+')',extra=' hreflang="en"') for p,t in zip(OTHER_GUIDES,h['english_guides']))+'</div></section>'
    return out+digital(lang,c)

def buttons(items):
    return '<div class="actions">'+''.join(f'<button class="btn {cls}" {attrs}>{E(text)}</button>' for cls,attrs,text in items)+'</div>'

def label(field,text):
    return f'<label for="{field}">{E(text)}</label>'

def wifi(lang,d):
    c,w=d['common'],d['wifi']
    out=intro(c['tools_kicker'],w['title'],w['intro'])+'<div class="tool-layout"><section class="input-card no-print">'+heading(w['network_details'])+'<form id="wifi-form" autocomplete="off">'
    out+=label('ssid',w['ssid_label'])+f'<input id="ssid" type="text" required maxlength="32" autocomplete="off" placeholder="{E(w["ssid_placeholder"])}">'
    out+=label('security',w['security_label'])+f'<select id="security"><option value="WPA">{E(w["wpa_label"])}</option><option value="nopass">{E(w["open_label"])}</option></select>'
    out+=label('wifi-password',w['password_label'])+f'<input id="wifi-password" type="password" maxlength="64" autocomplete="new-password" placeholder="{E(w["password_placeholder"])}">'
    out+=f'<label class="check"><input type="checkbox" id="hidden-network"> {E(w["hidden_label"])}</label>'
    out+=buttons([('dark','type="submit"',w['generate']),('line','id="wifi-reset" type="button"',w['reset'])])
    out+='<p id="wifi-status" class="status" role="status" aria-live="polite"></p></form><p class="privacy-note">'+E(w['privacy_note'])+'</p></section>'
    out+='<section class="preview-card"><div class="no-print">'+heading(w['preview_title'])+para(w['preview_intro'])+'</div>'
    out+='<div id="wifi-result" class="print-sheet" hidden><span class="sign-kicker">'+E(w['sign_kicker'])+'</span>'+heading(w['sign_title'])+'<div id="qr-preview"></div><p id="network-preview"></p>'+para(w['sign_hint'])+'<small>'+E(w['made_with'])+'</small></div>'
    out+=buttons([('dark','id="wifi-download" type="button" disabled',w['download']),('line','id="wifi-print" type="button" disabled',w['print'])])+'</section></div>'
    out+='<section class="guide-article no-print">'+heading(w['instructions_title'])+'<ol>'+''.join('<li>'+E(t)+'</li>' for t in w['instructions'])+'</ol>'+para(w['instructions_note'])+'</section>'
    return out+digital(lang,c)+related(lang,'wifi',d)

def checkout(lang,d):
    c,w=d['common'],d['checkout']
    out=intro(c['tools_kicker'],w['title'],w['intro'])+'<div class="tool-layout"><section class="input-card no-print">'+heading(w['customize_title'])+'<form id="checkout-form" autocomplete="off">'
    out+=label('property',w['property_label'])+f'<input id="property" type="text" maxlength="80" placeholder="{E(w["property_placeholder"])}">'
    out+=label('checkout-time',w['time_label'])+'<input id="checkout-time" type="time" value="11:00" required><fieldset><legend>'+E(w['tasks_label'])+'</legend>'
    for i,task in enumerate(w['tasks']):
        out+=f'<label class="check"><input type="checkbox" value="{E(task)}"'+(' checked' if i<4 else '')+f'> {E(task)}</label>'
    out+='</fieldset>'+label('checkout-extra',w['extra_label'])+f'<textarea id="checkout-extra" maxlength="800" rows="4" placeholder="{E(w["extra_placeholder"])}"></textarea>'
    out+=buttons([('dark','type="submit"',w['generate']),('line','type="button" id="checkout-reset"',w['reset'])])
    out+='<p id="checkout-status" class="status" role="status" aria-live="polite"></p></form><p class="privacy-note">'+E(w['privacy_note'])+'</p></section>'
    out+='<section class="preview-card"><div class="no-print">'+heading(w['preview_title'])+para(w['preview_intro'])+'</div><div id="checkout-result" class="print-sheet checkout-sheet" hidden><pre id="checkout-preview"></pre><small>'+E(w['made_with'])+'</small></div>'
    out+=buttons([('dark','id="checkout-copy" type="button" disabled',w['copy']),('line','id="checkout-download" type="button" disabled',w['download']),('line','id="checkout-print" type="button" disabled',w['print'])])+'</section></div>'
    out+='<section class="guide-article no-print">'+heading(w['advice_title'])+para(w['advice_body'])+'</section>'
    return out+digital(lang,c)+related(lang,'checkout',d)

def icon(name):
    return f'<svg aria-hidden="true"><use href="#{name}"/></svg>'

def step(text):
    number,words=text.split('. ',1)
    return f'<h2 class="sign-step"><span>{number}</span>{E(words)}</h2>'

SIGN_EXAMPLES={
    'welcome':'airbnb-welcome-sign.webp', 'wifi':'vacation-rental-wifi-qr-sign.webp',
    'rules':'airbnb-house-rules-sign.webp', 'parking':'vacation-rental-parking-sign.webp',
    'checkout':'airbnb-checkout-sign.webp', 'emergency':'vacation-rental-emergency-info-sign.webp',
}

def sign_gallery(w):
    g=w['gallery']
    out='<section id="sign-examples" class="sign-examples no-print">'+heading(g['title'])+para(g['note'])+'<div class="sign-examples-grid">'
    for key,filename in SIGN_EXAMPLES.items():
        item=g['items'][key]
        out+=f'<figure><img src="/assets/guest-sign-examples/{filename}" alt="{E(item["alt"])}" width="960" height="1242" loading="lazy" decoding="async"><figcaption>{E(item["caption"])}</figcaption></figure>'
    return out+'</div>'+link('#sign-form',g['cta'],'btn dark')+'</section>'

def signs_tool(w):
    """The three steps of the sign generator. The English page has this part too, between markers."""
    def text(field,label_text,placeholder='',limit=80,extra=''):
        return label(field,label_text)+f'<input id="{field}" type="text" maxlength="{limit}" autocomplete="off"'+(f' placeholder="{E(placeholder)}"' if placeholder else '')+extra+'>'
    def area(field,label_text,placeholder='',limit=600,rows=3):
        return label(field,label_text)+f'<textarea id="{field}" maxlength="{limit}" rows="{rows}"'+(f' placeholder="{E(placeholder)}"' if placeholder else '')+'></textarea>'
    def check(name,value,label_text,on=False,extra=''):
        return f'<label class="check"><input type="checkbox" name="{name}" value="{value}"'+(' checked' if on else '')+f'{extra}> {E(label_text)}</label>'
    def group(sign,symbol,body):
        return (f'<details class="sign-group" data-sign="{sign}"'+(' open' if sign in ('welcome','wifi') else '')+f'><summary>{icon(symbol)}<span>{E(w["signs"][sign])}</span><small data-state="{sign}"></small></summary><div>{body}</div></details>')
    rules=''.join(check('rules',k,v,k in ('smoking','parties','quiet')) for k,v in w['rules'].items())
    rules+=('<div class="sign-pair"><div>'+label('quiet-from',w['quiet_from'])+'<input id="quiet-from" type="time" value="22:00"></div><div>'+label('quiet-to',w['quiet_to'])+'<input id="quiet-to" type="time" value="08:00"></div></div>')
    wifi=(text('sign-ssid',w['ssid_label'],w['ssid_placeholder'],32)+label('sign-security',w['security_label'])+f'<select id="sign-security"><option value="WPA">{E(w["wpa_label"])}</option><option value="nopass">{E(w["open_label"])}</option></select>'+
          text('sign-password',w['password_label'],w['password_placeholder'],64,' autocapitalize="none" spellcheck="false"')+check('show-password','1',w['show_password'],True)+check('hidden-network','1',w['hidden_label'])+'<p class="status" id="sign-wifi-error" role="status"></p>')
    out='<form id="sign-form" class="sign-tool" autocomplete="off"><div class="sign-steps"><section class="input-card">'+step(w['step1'])
    out+=group('welcome','home',text('sign-home',w['home_label'],w['home_placeholder'])+area('sign-message',w['message_label'],w['message_placeholder'],240,2))
    out+=group('wifi','wifi',wifi)
    out+=group('checkout','clock',label('sign-time',w['time_label'])+'<input id="sign-time" type="time" value="11:00"><fieldset><legend>'+E(w['tasks_label'])+'</legend>'+''.join(check('tasks',i,x,i<4) for i,x in enumerate(w['tasks']))+'</fieldset>'+area('checkout-more',w['checkout_extra'],rows=2))
    out+=group('parking','car',area('sign-parking',w['parking_label'],w['parking_placeholder'])+''.join(check('parking',k,v) for k,v in w['parking'].items()))
    out+=group('rules','rules',rules+area('rules-more',w['rules_extra'],rows=2))
    out+=group('emergency','call',text('sign-emergency',w['emergency_label'],w['emergency_placeholder'],20)+text('sign-address',w['address_label'],limit=140)+text('sign-host',w['host_label'])+area('sign-notes',w['notes_label'],w['notes_placeholder'],400,2)+'<p class="sign-hint">'+E(w['blank_note'])+'</p>')
    out+='<p class="privacy-note">'+E(w['privacy_note'])+'</p></section><section class="input-card">'+step(w['step2'])+'<fieldset class="sign-styles"><legend>'+E(w['style_label'])+'</legend>'
    for k,v in w['styles'].items():
        out+=f'<label><input type="radio" name="style" value="{k}"'+(' checked' if k=='classic' else '')+f'><canvas data-style="{k}" aria-hidden="true"></canvas><span>{E(v)}</span></label>'
    out+='</fieldset>'+label('sign-language',w['language_label'])+'<select id="sign-language">'+''.join(f'<option value="{l}" lang="{l}">{name}</option>' for l,name in LANGS.items())+'</select><p class="sign-hint">'+E(w['language_note'])+'</p>'
    out+='<fieldset class="sign-paper"><legend>'+E(w['paper_label'])+f'</legend><label class="check"><input type="radio" name="paper" value="letter" checked> {E(w["paper_letter"])}</label><label class="check"><input type="radio" name="paper" value="a4"> {E(w["paper_a4"])}</label></fieldset></section></div>'
    out+='<section class="preview-card sign-preview">'+step(w['step3'])+'<div class="sign-thumbs">'
    for k,v in w['signs'].items():
        out+=f'<button type="button" data-show="{k}"'+(' aria-pressed="true"' if k=='welcome' else ' aria-pressed="false"')+f'><canvas aria-hidden="true"></canvas><span>{E(v)}</span></button>'
    out+='</div><div class="sign-page"><canvas id="sign-canvas" role="img"></canvas><b id="sign-example" hidden>'+E(w['js']['example'])+'</b></div><p id="sign-note" class="sign-hint" role="status"></p>'
    out+='<div class="actions"><button class="btn dark" type="button" id="signs-all" disabled>'+E(w['download_all'])+'</button><button class="btn line" type="button" id="signs-one" disabled>'+E(w['download_one'])+'</button></div><p id="signs-count" class="sign-hint"></p><p id="signs-status" class="status" role="status" aria-live="polite"></p>'
    out+='<button class="sign-reset" type="button" id="signs-reset">'+E(w['reset'])+'</button></section></form>'
    out+='<section id="signs-result" class="sign-result" tabindex="-1" hidden><div><p class="toolkit-kicker">'+E(w['result_kicker'])+'</p>'+heading(w['result_title'])+para(w['result_body'])+'<ul>'+''.join('<li>'+E(x)+'</li>' for x in w['result_points'])+'</ul>'+link('/#get',w['result_button'],'btn gold',' hreflang="en"')+'</div><div class="tablet" id="signs-demo" role="group" aria-label="NovaWelo"></div></section>'
    out+='<section class="guide-article">'+heading(w['about_title'])+'<ol>'+''.join('<li>'+E(x)+'</li>' for x in w['about'])+'</ol>'+para(w['about_note'])+heading(w['faq_title'])+''.join(heading(q,3)+para(a) for q,a in w['faq'])+'</section>'
    out+=sign_gallery(w)
    words=json.dumps(dict(w['js'],signs=w['signs']),ensure_ascii=False).replace('<','\\u003c')
    sprite=re.search(r'<svg width="0" height="0".*?</svg>',(ROOT/'index.html').read_text(),re.S)[0]
    return out+f'<script type="application/json" id="sign-words">{words}</script>'+sprite

def signs(lang,d):
    c,w=d['common'],d['signs']
    return intro(c['tools_kicker'],w['title'],w['intro'])+signs_tool(w)+digital(lang,c)+related(lang,'signs',d)

def guide(lang,key,d):
    c,g=d['common'],d[key]
    out=intro(c['guide_kicker'],g['title'],g['intro'])+'<div class="guide-article">'
    for section in g['sections']:
        out+='<section>'+heading(section['heading'])+''.join(para(p) for p in section['text'].split('\n\n'))+'</section>'
    out+='<div class="actions">'+link(url(lang,'wifi'),d['hub']['wifi_button'],'btn dark')+link(url(lang,'checkout'),d['hub']['checkout_button'],'btn line')+'</div></div>'
    return out+digital(lang,c)+related(lang,key,d)

def privacy(lang,d):
    w=d['privacy']
    return (intro(d['common']['privacy'],w['title'],w['intro'])+'<div class="guide-article">'+heading(w['stats_title'])+para(w['stats_body'])+
            '<p>'+E(w['google_prefix'])+link('https://policies.google.com/technologies/partner-sites',w['google_link'])+E(w['google_suffix'])+'</p><p>'+E(w['contact'].rstrip())+' '+link('mailto:novaai.studio.support@gmail.com','novaai.studio.support@gmail.com')+'.</p>'+
            heading(w['tools_title'])+para(w['tools_body'])+heading(w['app_title'])+'<p>'+E(w['app_body'].rstrip())+' '+link('/privacy-google.html',w['app_link'],extra=' hreflang="en"')+E(w['app_suffix'])+'</p></div>')

def render(lang,key,d):
    body={'hub':hub,'wifi':wifi,'checkout':checkout,'signs':signs,'privacy':privacy}.get(key)
    content=body(lang,d) if body else guide(lang,key,d)
    width='wrap' if key in ('hub',)+TOOL_KEYS else 'wrap guide-wrap'
    return head(lang,key,d)+header(lang,key,d['common'])+f'<main id="main" class="growth-main"><div class="{width}">'+content+'</div></main>'+footer(lang,key,d['common'])

def marker(text,start,end,new,insert):
    if start in text:
        return re.sub(re.escape(start)+r'.*?'+re.escape(end),lambda _:new,text,count=1,flags=re.S)
    return insert(text,new)

def english(text,key):
    text=marker(text,ALT_START,ALT_END,alternatives(key),lambda t,n: re.sub(r'<link rel="canonical"[^>]*>',lambda m:m[0]+'\n'+n,t,count=1))
    text=marker(text,NAV_START,NAV_END,language_nav('en',key,'Resource language'),lambda t,n:t.replace('</header>','</header>\n'+n,1))
    if STYLE not in text:text=text.replace('</head>',STYLE+'\n</head>',1)
    if key in ('wifi','checkout'):
        text=text.replace('/assets/host-tools.js"', '/assets/host-tools.js?v=3"').replace('/assets/host-tools-ui.js"', '/assets/host-tools-ui.js?v=3"')
    return text

def english_signs(text):
    words=json.loads((ROOT/'locales/en.json').read_text())['signs']
    text=text.replace('/assets/guest-signs.css?v=1','/assets/guest-signs.css?v=2')
    return marker(text,SIGNS_START,SIGNS_END,SIGNS_START+'\n'+signs_tool(words)+'\n'+SIGNS_END,None)

def home_links(text):
    text=marker(text,NAV_START,NAV_END,language_nav('en','hub','Resource languages',home=True),lambda t,n:t.replace('  </div>\n  <div class="heroDevice">',n+'\n  </div>\n  <div class="heroDevice">',1))
    if STYLE not in text:text=text.replace('</head>',STYLE+'\n</head>',1)
    return text

def sitemap(text):
    for key in PAGES:
        if key=='privacy':continue
        for lang in LOCALIZED:
            addr=ORIGIN+url(lang,key)
            if f'<loc>{addr}</loc>' not in text:text=text.replace('</urlset>',f'  <url><loc>{addr}</loc><lastmod>{LASTMOD}</lastmod></url>\n</urlset>')
        addr=ORIGIN+url('en',key)
        # Keep later English edits (e.g. new resource links) from being backdated
        # by the fixed localization release date.
        text=re.sub(r'(<loc>'+re.escape(addr)+r'</loc><lastmod>)([^<]+)(<\/lastmod>)',
                    lambda m:m[1]+(max(LASTMOD,m[2]) if re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}',m[2]) else LASTMOD)+m[3],text)
    return text

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--check',action='store_true');args=parser.parse_args()
    translations={lang:json.loads((ROOT/'locales'/f'{lang}.json').read_text()) for lang in LOCALIZED}
    expected={}
    for lang,d in translations.items():
        for key in PAGES:expected[ROOT/url(lang,key).lstrip('/')/'index.html']=render(lang,key,d)
    locale_js={lang:{"tools":d['js'],"analytics":dict(d['analytics'],privacy=d['common']['privacy'])} for lang,d in translations.items()}
    expected[ROOT/'assets/locale-copy.js']='/* Generated by scripts/build_i18n.py from locales/*.json. Public UI copy only. */\n(function(root){\n  const copy='+json.dumps(locale_js,ensure_ascii=False,indent=2)+';\n  if(typeof module==="object"&&module.exports)module.exports=copy;else root.NovaLocaleCopy=copy;\n})(typeof window==="undefined"?globalThis:window);\n'
    for key,path in PAGES.items():
        p=ROOT/path.lstrip('/')/'index.html';expected[p]=english(english_signs(p.read_text()) if key=='signs' else p.read_text(),key)
    p=ROOT/'index.html';expected[p]=home_links(p.read_text())
    p=ROOT/'sitemap.xml';expected[p]=sitemap(p.read_text())
    changed=[]
    for p,text in expected.items():
        if not p.exists() or p.read_text()!=text:
            changed.append(str(p.relative_to(ROOT)))
            if not args.check:p.parent.mkdir(parents=True,exist_ok=True);p.write_text(text)
    if args.check and changed:raise SystemExit('Out-of-date generated files: '+', '.join(changed))
    print(('Verified' if args.check else 'Generated')+f' localization across {len(expected)} files; {len(changed)} changed.')
if __name__=='__main__':main()
