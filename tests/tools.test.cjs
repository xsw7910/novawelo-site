const test = require('node:test');
const assert = require('node:assert/strict');
const {wifiPayload, checkoutText} = require('../assets/host-tools.js');
test('WiFi escapes all QR delimiters and preserves whitespace', () => assert.equal(wifiPayload('A;B:C,"\\','WPA',' s;:,"\\ ',true),'WIFI:T:WPA;S:A\\;B\\:C\\,\\"\\\\;P: s\\;\\:\\,\\"\\\\ ;H:true;;'));
test('open network excludes password',()=>assert.equal(wifiPayload('Guest','nopass','ignore',false),'WIFI:T:nopass;S:Guest;;'));
test('WiFi refuses missing SSID or WPA password',()=>{assert.throws(()=>wifiPayload('','WPA','abc',false));assert.throws(()=>wifiPayload('Guest','WPA','',false));});
test('checkout time is formatted for guests with selected tasks only',()=>assert.equal(checkoutText('Cabin','00:30',['Return keys'],'Lock the door.'),'Checkout instructions\nCabin\nCheckout: 12:30 AM\n\n• Return keys\n\nLock the door.\n\nThank you for staying with us!'));
const {copyFor}=require('../assets/host-tools.js');
for(const [lang,time] of [['fr','13 h 45'],['es','13:45'],['de','13:45 Uhr']]){
  const t=copyFor(lang);
  test(lang+' QR payload preserves network bytes and localized validation',()=>{
    assert.equal(wifiPayload('Café; Gäste','WPA','süßePassphrase',true,lang),wifiPayload('Café; Gäste','WPA','süßePassphrase',true));
    assert.throws(()=>wifiPayload('Guest','WPA','abc',false,lang),{message:t.wpa_error});
    assert.throws(()=>wifiPayload('','WPA','abc',false,lang),{message:t.ssid_error});
  });
  test(lang+' checkout uses localized labels, time and text',()=>{
    assert.equal(checkoutText('Casa','13:45',['Custom task'],'Extra line',lang),
      t.checkout_heading+'\nCasa\n'+t.checkout_time_prefix.trimEnd()+' '+time+'\n\n• Custom task\n\nExtra line\n\n'+t.thank_you);
    assert.throws(()=>checkoutText('Casa','25:00',[],'',lang),{message:t.time_error});
  });
}
