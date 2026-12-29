(function(){
  'use strict';
  const $=id=>document.getElementById(id), api=window.NovaHostTools;
  const msg=(id,text)=>{$(id).textContent=text;};
  function download(blob,name){
    const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);
  }
  if($('wifi-form')){
    let canvas=null;
    const actions=['wifi-download','wifi-print'];
    const clear=()=>{canvas=null;$('qr-preview').replaceChildren();$('network-preview').textContent='';$('wifi-result').hidden=true;actions.forEach(id=>$(id).disabled=true);msg('wifi-status','');};
    $('wifi-form').addEventListener('input',clear);
    $('security').addEventListener('change',()=>{$('wifi-password').disabled=$('security').value==='nopass';if($('security').value==='nopass')$('wifi-password').value='';});
    $('wifi-form').addEventListener('submit',e=>{
      e.preventDefault();clear();
      try{
        const ssid=$('ssid').value, payload=api.wifiPayload(ssid,$('security').value,$('wifi-password').value,$('hidden-network').checked);
        qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];
        const qr=qrcode(0,'M');qr.addData(payload,'Byte');qr.make();
        const n=qr.getModuleCount(), scale=Math.max(6,Math.floor(900/(n+8)));
        canvas=document.createElement('canvas');canvas.width=canvas.height=(n+8)*scale;canvas.setAttribute('aria-label','Scannable guest Wi-Fi QR code');
        const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000';
        for(let r=0;r<n;r++) for(let c=0;c<n;c++) if(qr.isDark(r,c))ctx.fillRect((c+4)*scale,(r+4)*scale,scale,scale);
        $('qr-preview').append(canvas);$('network-preview').textContent=ssid;$('wifi-result').hidden=false;actions.forEach(id=>$(id).disabled=false);msg('wifi-status','QR code generated. Scan it with your phone to test before printing.');
      }catch(err){msg('wifi-status',err.message || 'Could not generate the code. Check the details and try again.');}
    });
    $('wifi-download').addEventListener('click',()=>{if(canvas)canvas.toBlob(b=>{if(b)download(b,'novawelo-guest-wifi.png');},'image/png');});
    $('wifi-print').addEventListener('click',()=>{if(canvas)window.print();});
    $('wifi-reset').addEventListener('click',()=>{ $('wifi-form').reset();$('wifi-password').disabled=false;clear();$('ssid').focus();});
  }
  if($('checkout-form')){
    let result='';
    const actions=['checkout-copy','checkout-download','checkout-print'];
    const clear=()=>{result='';$('checkout-preview').textContent='';$('checkout-result').hidden=true;actions.forEach(id=>$(id).disabled=true);msg('checkout-status','');};
    $('checkout-form').addEventListener('input',clear);
    $('checkout-form').addEventListener('submit',e=>{
      e.preventDefault();clear();
      try{result=api.checkoutText($('property').value,$('checkout-time').value,[...$('checkout-form').querySelectorAll('input[type="checkbox"]:checked')].map(x=>x.value),$('checkout-extra').value);
        $('checkout-preview').textContent=result;$('checkout-result').hidden=false;actions.forEach(id=>$(id).disabled=false);msg('checkout-status','Instructions ready. Review before sharing.');
      }catch(err){msg('checkout-status',err.message);}
    });
    $('checkout-copy').addEventListener('click',async()=>{if(!result)return;try{await navigator.clipboard.writeText(result);msg('checkout-status','Copied to clipboard.');}catch{msg('checkout-status','Clipboard unavailable. Select and copy the text in the preview or download it.');}});
    $('checkout-download').addEventListener('click',()=>{if(result)download(new Blob([result],{type:'text/plain;charset=utf-8'}),'novawelo-checkout-instructions.txt');});
    $('checkout-print').addEventListener('click',()=>{if(result)window.print();});
    $('checkout-reset').addEventListener('click',()=>{$('checkout-form').reset();clear();$('property').focus();});
  }
})();
