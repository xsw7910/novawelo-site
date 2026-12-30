/* Explicit opt-in on the marketing site only. No GA script on the generator forms. */
(function () {
  'use strict';
  const id='G-KWNZEKM66T', key='novawelo_site_analytics_v1';
  if(location.pathname.startsWith('/tools/')) return;
  let active=false;
  const read=()=>{try{return localStorage.getItem(key);}catch{return null;}};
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
    const tag=document.createElement('script');tag.async=true;tag.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);tag.referrerPolicy='no-referrer';document.head.append(tag);
  }
  const banner=document.createElement('section');banner.className='analytics-banner';banner.hidden=true;banner.setAttribute('aria-label','Website analytics preferences');
  banner.innerHTML='<strong>Help improve our website?</strong><p><span class="short">Allow optional Google Analytics?</span><span class="full">Optional Google Analytics measures website visits, toolkit downloads and app-store clicks. You can use all site features without it.</span> <a href="/website-privacy/">Website privacy</a>.</p><div class="actions"><button type="button" class="btn dark" data-consent="allow">Allow<span> analytics</span></button><button type="button" class="btn line" data-consent="decline">Decline<span> analytics</span></button></div>';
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
  document.addEventListener('click',event=>{
    if(!active||typeof window.gtag!=='function')return;
    const a=event.target.closest('a[href]');if(!a)return;
    let u;try{u=new URL(a.href);}catch{return;}
    let name,details={};
    if(u.origin===location.origin && /\/resources\/NovaWelo_Free_Host_Toolkit\.(pdf|docx)$/.test(u.pathname)){name='toolkit_download';details={format:u.pathname.endsWith('.pdf')?'pdf':'docx'};}
    else if(u.hostname==='play.google.com'&&u.pathname==='/store/apps/details'&&u.searchParams.get('id')==='com.novaaistudio.guest_tablet_app'){name='store_click';details={store:'google_play'};}
    else if(u.hostname==='www.amazon.com'&&u.pathname==='/gp/mas/dl/android'&&u.searchParams.get('p')==='com.novaaistudio.guest_tablet_app'){name='store_click';details={store:'amazon_appstore'};}
    else if(u.origin===location.origin && ['/tools/wifi-qr-code/','/tools/checkout-instructions/'].includes(u.pathname)){name='tool_open';details={tool:u.pathname.includes('wifi')?'wifi_qr':'checkout'};}
    else if(u.origin===location.origin&&u.pathname==='/'&&u.hash==='#demo'){name='demo_open';}
    if(name)window.gtag('event',name,details);
  });
  const choice=read();
  if(choice==='allowed')start();
  else if(choice!=='declined')banner.hidden=false;
})();
