(function(root){
  "use strict";
  const translations=typeof module==='object'&&module.exports?require('./locale-copy.js'):(root.NovaLocaleCopy||{});
  const EN={
    ssid_error:'Enter a network name (1–32 UTF-8 bytes, no control characters).',
    security_error:'Choose a supported network security type.',
    password_error:'Enter your guest Wi-Fi password.',
    wpa_error:'WPA passwords usually require 8–63 bytes or 64 hexadecimal digits.',
    time_error:'Enter a valid checkout time.',
    checkout_heading:'Checkout instructions',checkout_time_prefix:'Checkout:',
    thank_you:'Thank you for staying with us!',
    qr_aria:'Scannable guest Wi-Fi QR code',
    qr_ready:'QR code generated. Scan it with your phone to test before printing.',
    qr_error:'Could not generate the code. Check the details and try again.',
    wifi_filename:'novawelo-guest-wifi.png',
    checkout_ready:'Instructions ready. Review before sharing.',
    copy_ready:'Copied to clipboard.',
    copy_error:'Clipboard unavailable. Select and copy the text in the preview or download it.',
    checkout_error:'Could not generate instructions. Check the details and try again.',
    checkout_filename:'novawelo-checkout-instructions.txt'
  };
  const copyFor=lang=>Object.hasOwn(translations,lang)?translations[lang].tools:EN;
  class ValidationError extends Error {}
  const escapeWifi = v => v.replace(/[\\;,:"]/g, '\\$&');
  function wifiPayload(ssid,security,password,hidden,lang='en'){
    const t=copyFor(lang);
    if(!ssid || new TextEncoder().encode(ssid).length>32 || /[\u0000-\u001f\u007f]/.test(ssid)) throw new ValidationError(t.ssid_error);
    if(!['WPA','nopass'].includes(security)) throw new ValidationError(t.security_error);
    if(security==='WPA' && (!password || /[\u0000-\u001f\u007f]/.test(password))) throw new ValidationError(t.password_error);
    if(security==='WPA' && !(/^[0-9a-fA-F]{64}$/.test(password)) && (new TextEncoder().encode(password).length<8 || new TextEncoder().encode(password).length>63)) throw new ValidationError(t.wpa_error);
    return 'WIFI:T:'+security+';S:'+escapeWifi(ssid)+';'+(security==='WPA'?'P:'+escapeWifi(password)+';':'')+(hidden?'H:true;':'')+';';
  }
  // '13:45' as guests read it: 1:45 PM, 13 h 45, 13:45 or 13:45 Uhr.
  function clockText(time,lang='en'){
    const m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
    if(!m) throw new ValidationError(copyFor(lang).time_error);
    const h=Number(m[1]);
    return lang==='fr'?m[1]+' h '+m[2]:lang==='de'?m[1]+':'+m[2]+' Uhr':lang==='es'?m[1]+':'+m[2]:(h%12||12)+':'+m[2]+(h<12?' AM':' PM');
  }
  // The QR code itself, from the vendored encoder that the page loads.
  function qrCode(payload){
    const make=root.qrcode;
    make.stringToBytes=make.stringToBytesFuncs['UTF-8'];
    const qr=make(0,'M');qr.addData(payload,'Byte');qr.make();
    return qr;
  }
  function checkoutText(property,time,tasks,extra,lang='en'){
    const t=copyFor(lang),display=time?t.checkout_time_prefix.trimEnd()+' '+clockText(time,lang):'';
    return [t.checkout_heading,property.trim(),display,tasks.length?'\n'+tasks.map(t=>'• '+t).join('\n'):'',extra.trim()?'\n'+extra.trim():'','\n'+t.thank_you].filter(Boolean).join('\n');
  }
  const api={wifiPayload,clockText,qrCode,checkoutText,copyFor,ValidationError};
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.NovaHostTools=api;
})(typeof window==='undefined'?globalThis:window);
