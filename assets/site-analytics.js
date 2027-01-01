/* Explicit opt-in on the marketing site only. No GA script on the generator forms. */
(function () {
  'use strict';
  const id='G-KWNZEKM66T', key='novawelo_site_analytics_v2', oldKey='novawelo_site_analytics_v1';
  // Generator pages remain telemetry-free in every supported language.
  const publicPath=path=>path.replace(/^\/(?:fr|es|de)(?=\/)/,'');
  if(publicPath(location.pathname).startsWith('/tools/')) return;
  const lang=document.documentElement.lang;
  const localized=/^(fr|es|de)$/.test(lang);
  const copy=localized?window.NovaLocaleCopy?.[lang]?.analytics:null;
  // Never fall back to an untranslated consent prompt if locale copy fails to load.
  if(localized&&!copy)return;
  const escape=text=>text.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let active=false, landingSent=false;
  // Distinguish a page opened at the demo fragment from a later CTA click.
  // Read no arbitrary fragment; this boolean is used only after opt-in.
  const initialDemoLanding=location.pathname==='/'&&location.hash==='#demo';
  /* v2 also covers the demo: an earlier "no" still counts, an earlier "yes" is asked again */
  const read=()=>{try{return localStorage.getItem(key)||(localStorage.getItem(oldKey)==='declined'?'declined':null);}catch{return null;}};
  const write=value=>{try{localStorage.setItem(key,value);}catch{}};
  function safeLocation(){
    const url=new URL(location.origin+location.pathname);
    const source=new URLSearchParams(location.search);
    const fields={
      utm_source:/^(tiktok|instagram|youtube|facebook|threads|pinterest|x|producthunt|google|reddit|newsletter|linkedin)$/i,
      utm_medium:/^(organic_video|organic_social|organic_search|referral|social|email|video|organic)$/i,
      utm_campaign:/^(free_host_toolkit|[a-z][a-z0-9_]{0,45}_day[0-9]{2})$/i
    };
    for(const [name,pattern] of Object.entries(fields)) {
      const v=source.get(name);
      if(v && pattern.test(v))url.searchParams.set(name,v);
    }
    return url.href;
  }
  function referrer(){try{const u=new URL(document.referrer);return /^https?:$/.test(u.protocol)?u.origin+'/':'';}catch{return '';}}
  function start(){
    if(active)return;
    active=true;window['ga-disable-'+id]=false;
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){window.dataLayer.push(arguments);};
    const g=window.gtag;
    g('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});
    g('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    g('js',new Date());
    g('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,allow_google_ad_storage:false,page_location:safeLocation(),page_referrer:referrer(),page_title:document.title,cookie_expires:7776000});
    g('event','page_view',{page_location:safeLocation(),page_referrer:referrer(),page_title:document.title});
    // One landing signal per consented page view, not a replay of earlier clicks.
    if(initialDemoLanding&&!landingSent&&location.hash==='#demo'){landingSent=true;g('event','demo_landing',{});}
    const tag=document.createElement('script');tag.async=true;tag.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);tag.referrerPolicy='no-referrer';document.head.append(tag);
  }
  const banner=document.createElement('section');banner.className='analytics-banner';banner.hidden=true;banner.setAttribute('aria-label',copy?copy.aria:'Website analytics preferences');
  banner.innerHTML='<strong>Help improve our website?</strong><p><span class="short">Allow optional Google Analytics?</span><span class="full">Optional Google Analytics measures website visits, demo use, toolkit downloads and app-store clicks. You can use all site features without it.</span> <a href="/website-privacy/">Website privacy</a>.</p><div class="actions"><button type="button" class="btn dark" data-consent="allow">Allow<span> analytics</span></button><button type="button" class="btn line" data-consent="decline">Decline<span> analytics</span></button></div>';
  if(copy)banner.innerHTML='<strong>'+escape(copy.title)+'</strong><p><span class="short">'+escape(copy.short)+'</span><span class="full">'+escape(copy.full)+'</span> <a href="/'+lang+'/website-privacy/">'+escape(copy.privacy)+'</a></p><div class="actions"><button type="button" class="btn dark" data-consent="allow">'+escape(copy.allow)+'<span>'+escape(copy.suffix)+'</span></button><button type="button" class="btn line" data-consent="decline">'+escape(copy.decline)+'<span>'+escape(copy.suffix)+'</span></button></div>';
  document.body.append(banner);
  function decline(){
    write('declined'); banner.hidden=true; window['ga-disable-'+id]=true;
    if(active){
      active=false; window.gtag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      for(const cookie of document.cookie.split(';')) {
        const name=cookie.split('=')[0].trim();
        if(/^_ga($|_)/.test(name)){
          for(const domain of ['', '; domain='+location.hostname, '; domain=.novaaistudio.ca']){
            document.cookie=name+'=; Max-Age=0; path=/'+domain+'; SameSite=Lax';
          }
        }
      }
      location.reload();
    }
  }
  banner.querySelector('[data-consent="allow"]').addEventListener('click',()=>{write('allowed');banner.hidden=true;start();});
  banner.querySelector('[data-consent="decline"]').addEventListener('click',decline);
  document.querySelectorAll('.analytics-settings').forEach(b=>b.addEventListener('click',()=>{banner.hidden=false;banner.querySelector('[data-consent="allow"]').focus();}));
  /* The way from the demo to the store: demo_open (link to it), demo_start (first tap), demo_screen,
     demo_language, edit_demo_start, then store_click with demo_used. Known names only, each sent once
     per page view, nothing typed, and nothing from before the visitor allowed analytics. */
  const SCREENS={gd:'guide',wifi:'wifi',key:'arrival',rules:'house_rules',car:'parking',call:'emergency',star:'recommendations',cup:'appliances',bag:'extras',clock:'checkout'};
  const sent=new Set();let demoUsed=false;
  function once(name,details){
    const mark=name+JSON.stringify(details);
    if(sent.has(mark))return;
    sent.add(mark);window.gtag('event',name,details);
  }
  document.addEventListener('novawelo:demo',event=>{
    if(!active||typeof window.gtag!=='function')return;
    const {part,what}=event.detail||{};
    if(part==='edit'){once('edit_demo_start',{});return;}
    demoUsed=true;once('demo_start',{});
    if(part==='screen'&&Object.hasOwn(SCREENS,what))once('demo_screen',{screen:SCREENS[what]});
    else if(part==='language'&&/^[a-z]{2}$/.test(what))once('demo_language',{language:what});
  });
  // Explicit public files only. Never send a raw download URL, query, or filename.
  const DOWNLOADS=new Map([
    ['NovaWelo_Free_Host_Toolkit','host_toolkit'],
    ['NovaWelo_House_Rules_Template','house_rules'],
    ['NovaWelo_Parking_Instructions_Template','parking_instructions'],
    ['NovaWelo_Guest_Questions_Checklist','guest_questions'],
    ['NovaWelo_Turnover_Checklist','turnover_checklist'],
    ['NovaWelo_Guest_Message_Templates','guest_messages']
  ].flatMap(([stem,resource])=>['pdf','docx'].map(format=>[
    '/resources/'+stem+'.'+format,{format,resource}
  ])));
  const TOOLS={'/tools/wifi-qr-code/':'wifi_qr','/tools/checkout-instructions/':'checkout','/tools/guest-sign-generator/':'guest_signs'};
  const place=a=>a.closest('.hero')?'top':a.closest('#get')?'bottom':'page';
  document.addEventListener('click',event=>{
    if(!active||typeof window.gtag!=='function')return;
    const a=event.target.closest('a[href]');if(!a)return;
    let u;try{u=new URL(a.href);}catch{return;}
    let name,details={};
    if(u.origin===location.origin && DOWNLOADS.has(u.pathname)){name='toolkit_download';details=DOWNLOADS.get(u.pathname);}
    else if(u.origin===location.origin&&publicPath(u.pathname)==='/resources/'&&publicPath(location.pathname)!=='/resources/'){name='toolkit_open';}
    else if(u.hostname==='play.google.com'&&u.pathname==='/store/apps/details'&&u.searchParams.get('id')==='com.novaaistudio.guest_tablet_app'){name='store_click';details={store:'google_play',place:place(a),demo_used:demoUsed?'yes':'no'};}
    else if(u.hostname==='www.amazon.com'&&u.pathname==='/gp/mas/dl/android'&&u.searchParams.get('p')==='com.novaaistudio.guest_tablet_app'){name='store_click';details={store:'amazon_appstore',place:place(a),demo_used:demoUsed?'yes':'no'};}
    else if(u.origin===location.origin && Object.hasOwn(TOOLS,publicPath(u.pathname))){name='tool_open';details={tool:TOOLS[publicPath(u.pathname)]};}
    else if(u.origin===location.origin&&u.pathname==='/'&&u.hash==='#demo'){name='demo_open';}
    if(name)window.gtag('event',name,details);
  });
  const choice=read();
  if(choice==='allowed')start();
  else if(choice!=='declined')banner.hidden=false;
})();
