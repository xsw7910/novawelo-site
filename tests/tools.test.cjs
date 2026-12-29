const test = require('node:test');
const assert = require('node:assert/strict');
const {wifiPayload, checkoutText} = require('../assets/host-tools.js');
test('WiFi escapes all QR delimiters and preserves whitespace', () => assert.equal(wifiPayload('A;B:C,"\\','WPA',' s;:,"\\ ',true),'WIFI:T:WPA;S:A\\;B\\:C\\,\\"\\\\;P: s\\;\\:\\,\\"\\\\ ;H:true;;'));
test('open network excludes password',()=>assert.equal(wifiPayload('Guest','nopass','ignore',false),'WIFI:T:nopass;S:Guest;;'));
test('WiFi refuses missing SSID or WPA password',()=>{assert.throws(()=>wifiPayload('','WPA','abc',false));assert.throws(()=>wifiPayload('Guest','WPA','',false));});
test('checkout time is formatted for guests with selected tasks only',()=>assert.equal(checkoutText('Cabin','00:30',['Return keys'],'Lock the door.'),'Checkout instructions\nCabin\nCheckout: 12:30 AM\n\n• Return keys\n\nLock the door.\n\nThank you for staying with us!'));
