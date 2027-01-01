/* The sign generator's page: reads the form, keeps the preview in step and makes the downloads.
   Nothing typed here is stored or sent. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id),form=$('sign-form');
  if(!form)return;
  const api=window.NovaGuestSigns,tools=window.NovaHostTools,copy=window.NovaSignCopy;
  const words=JSON.parse($('sign-words').textContent),ui=document.documentElement.lang||'en';
  const photos={};
  let shown='welcome',queued=0,busy=false,demo=null,seen=false;

  /* Letter for the countries that print on it, A4 for the rest. */
  const paperHere=()=>/-(US|CA|MX|PH|CO|CL|VE|GT|CR|PA|DO|SV|HN|NI)\b/i.test(navigator.language||'')?'letter':'a4';
  const defaults=()=>{$('sign-language').value=ui;form.elements.paper.value=paperHere();};
  const many=name=>[...form.querySelectorAll(`input[name="${name}"]:checked`)].map(x=>x.value);
  const time=(id,fallback)=>$(id).value||fallback;
  function read(){
    return {ui,home:$('sign-home').value,message:$('sign-message').value,
      ssid:$('sign-ssid').value,security:$('sign-security').value,password:$('sign-password').value,
      showPassword:many('show-password').length>0,hidden:many('hidden-network').length>0,
      rules:many('rules'),quietFrom:time('quiet-from','22:00'),quietTo:time('quiet-to','08:00'),rulesExtra:$('rules-more').value,
      parking:$('sign-parking').value,parkingNotes:many('parking'),
      time:time('sign-time','11:00'),tasks:many('tasks').map(Number),checkoutExtra:$('checkout-more').value,
      emergency:$('sign-emergency').value,address:$('sign-address').value,host:$('sign-host').value,emergencyNotes:$('sign-notes').value};
  }
  const choice=()=>({style:form.elements.style.value,paper:form.elements.paper.value,lang:$('sign-language').value});
  const dpr=()=>Math.min(3,window.devicePixelRatio||1);

  let all={};
  function update(){
    queued=0;
    const d=read(),{style,paper,lang}=choice();
    let count=0;
    for(const sign of api.SIGNS){
      const c=api.content(sign,d,lang),button=form.querySelector(`[data-show="${sign}"]`),thumb=button.querySelector('canvas');
      c.fits=api.render(thumb,c,style,paper,Math.max(90,thumb.clientWidth)*dpr(),photos);
      c.ok=c.ready&&c.fits;all[sign]=c;count+=c.ok;
      button.classList.toggle('example',!c.ok);button.setAttribute('aria-pressed',sign===shown);
      const state=form.querySelector(`[data-state="${sign}"]`);
      state.textContent=c.ok?words.ready:'';state.classList.toggle('ok',c.ok);
    }
    const c=all[shown],page=$('sign-canvas');
    api.render(page,c,style,paper,Math.max(270,page.clientWidth)*dpr(),photos);
    page.setAttribute('aria-label',words.preview.replace('{sign}',words.signs[shown]));
    $('sign-example').hidden=c.ready||!!c.error;
    const note=c.error||(!c.fits?words.too_long:c.ready?'':words.need[shown]);
    if($('sign-note').textContent!==note)$('sign-note').textContent=note;
    if($('sign-wifi-error').textContent!==all.wifi.error)$('sign-wifi-error').textContent=all.wifi.error||'';
    for(const canvas of form.querySelectorAll('canvas[data-style]'))api.render(canvas,c,canvas.dataset.style,paper,Math.max(80,canvas.clientWidth)*dpr(),photos);
    $('signs-count').textContent=words.count.replace('{n}',count);
    $('signs-all').disabled=busy||!count;$('signs-one').disabled=busy||!c.ok;
    if(demo)demo();
  }
  const soon=()=>{if(!queued)queued=requestAnimationFrame(update);};
  const show=sign=>{if(sign&&sign!==shown){shown=sign;soon();}};

  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('input',()=>{
    $('sign-password').disabled=$('sign-security').value==='nopass';
    $('signs-status').textContent='';soon();
  });
  /* the preview follows the part of the form that the host is in */
  form.addEventListener('focusin',e=>{if(!e.target.closest('summary'))show(e.target.closest('[data-sign]')?.dataset.sign);});
  form.querySelectorAll('.sign-group summary').forEach(x=>x.addEventListener('click',()=>{if(!x.parentElement.open)show(x.parentElement.dataset.sign);}));
  form.addEventListener('click',e=>show(e.target.closest('[data-show]')?.dataset.show));
  $('signs-reset').addEventListener('click',()=>{form.reset();defaults();$('sign-password').disabled=false;$('signs-status').textContent='';shown='welcome';soon();$('sign-home').focus();});
  addEventListener('resize',soon);

  function save(blob,name){
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  async function download(signs,name,title){
    if(busy)return;
    busy=true;update();$('signs-status').textContent=words.working;
    try{
      await assets;
      const {style,paper}=choice(),pages=signs.map(s=>all[s]);
      save(await api.makePdf(pages,style,paper,title,photos),name);
      $('signs-status').textContent=signs.includes('wifi')?words.done_wifi:words.done;
      result();
    }catch(err){console.error(err);$('signs-status').textContent=words.failed;}
    busy=false;update();
  }
  $('signs-all').addEventListener('click',()=>{const home=$('sign-home').value.trim();download(api.SIGNS.filter(s=>all[s].ok),'novawelo-guest-signs.pdf',home||'NovaWelo guest signs');});
  $('signs-one').addEventListener('click',()=>{if(all[shown].ok)download([shown],`novawelo-sign-${shown}.pdf`,all[shown].title);});

  /* After a download: the demo tablet of the home page, showing what this host typed. */
  function mine(lang){
    const d=read(),t=copy[lang]||copy.en,out={};
    const list=sign=>api.content(sign,d,lang).blocks.flatMap(b=>b.list||[]);
    for(const [view,sign] of [['rules','rules'],['car','parking'],['clock','checkout']])if(all[sign].ok&&list(sign).length)out[view]=list(sign);
    const call=[[t.emergency.number,d.emergency],[t.emergency.host,d.host],[t.emergency.address,d.address]].filter(x=>x[1].trim()).map(x=>x[0]+': '+x[1].trim()).concat(list('emergency'));
    if(call.length)out.call=call;
    if(all.wifi.ok)out.wifi={ssid:d.ssid,password:d.security==='nopass'||!d.showPassword?'':d.password,qr:code(d)};
    return out;
  }
  function code(d){
    const qr=tools.qrCode(tools.wifiPayload(d.ssid,d.security,d.password,d.hidden,ui)),n=qr.getModuleCount(),canvas=document.createElement('canvas');
    canvas.width=canvas.height=(n+4)*6;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.width);ctx.fillStyle='#000';
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))ctx.fillRect((c+2)*6,(r+2)*6,6,6);
    return canvas.toDataURL();
  }
  function result(){
    const guide=window.NovaGuideDemo,box=$('signs-result');
    box.hidden=false;
    document.querySelector('.digital-cta')?.setAttribute('hidden','');
    if(!demo&&guide){
      const now=()=>{const d=read(),c=choice();return {home:d.home.trim()||copy[c.lang].sample,name:'',w:d.message.trim()||copy[c.lang].welcome,out:tools.clockText(d.time,c.lang),mine,langs:Object.keys(copy)};};
      const tablet=guide.drive($('signs-demo'),undefined,()=>({...guide.fresh(),...now(),lang:choice().lang}),words.tap);
      demo=()=>{Object.assign(tablet.s,now());tablet.draw();};
    }
    if(!seen){seen=true;box.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'nearest'});}
  }

  /* Photographs and typefaces come from this site; a sign is still drawn without them if one is missing. */
  const load=src=>new Promise(done=>{const img=new Image();img.onload=()=>{photos[src]=img;done();soon();};img.onerror=()=>done();img.src='/assets/'+src;});
  const fonts=document.fonts?Promise.all(['400 40px "Young Serif"','400 20px Figtree','600 20px Figtree','700 20px Figtree'].map(f=>document.fonts.load(f))).catch(()=>{}).then(soon):Promise.resolve();
  const assets=Promise.all([fonts,...Object.values(api.STYLES).filter(s=>s.photo).map(s=>load(s.photo))]);
  defaults();update();
})();
