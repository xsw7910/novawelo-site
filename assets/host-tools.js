(function(root){
  "use strict";
  const escapeWifi = v => v.replace(/[\\;,:"]/g, '\\$&');
  function wifiPayload(ssid,security,password,hidden){
    if(!ssid || new TextEncoder().encode(ssid).length>32 || /[\u0000-\u001f\u007f]/.test(ssid)) throw new Error('Enter a network name (1–32 UTF-8 bytes, no control characters).');
    if(!['WPA','nopass'].includes(security)) throw new Error('Choose a supported network security type.');
    if(security==='WPA' && (!password || /[\u0000-\u001f\u007f]/.test(password))) throw new Error('Enter your guest Wi-Fi password.');
    if(security==='WPA' && !(/^[0-9a-fA-F]{64}$/.test(password)) && (new TextEncoder().encode(password).length<8 || new TextEncoder().encode(password).length>63)) throw new Error('WPA passwords usually require 8–63 bytes or 64 hexadecimal digits.');
    return 'WIFI:T:'+security+';S:'+escapeWifi(ssid)+';'+(security==='WPA'?'P:'+escapeWifi(password)+';':'')+(hidden?'H:true;':'')+';';
  }
  function checkoutText(property,time,tasks,extra){
    let display='';
    if(time){
      const m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
      if(!m) throw new Error('Enter a valid checkout time.');
      const h=Number(m[1]);display='Checkout: '+(h%12||12)+':'+m[2]+(h<12?' AM':' PM');
    }
    return ['Checkout instructions',property.trim(),display,tasks.length? '\n'+tasks.map(t=>'• '+t).join('\n'):'',extra.trim()?'\n'+extra.trim():'','\nThank you for staying with us!'].filter(Boolean).join('\n');
  }
  const api={wifiPayload,checkoutText};
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.NovaHostTools=api;
})(typeof window==='undefined'?globalThis:window);
