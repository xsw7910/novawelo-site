const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const signs=require('../assets/guest-signs.js');
const copy=require('../assets/guest-signs-copy.js');
const {ValidationError}=require('../assets/host-tools.js');
const locale=lang=>JSON.parse(fs.readFileSync(path.join(__dirname,'../locales',lang+'.json'),'utf8'));
const empty={ui:'en',home:'',message:'',ssid:'',security:'WPA',password:'',showPassword:true,hidden:false,rules:[],quietFrom:'22:00',quietTo:'08:00',rulesExtra:'',
  parking:'',parkingNotes:[],time:'11:00',tasks:[0],checkoutExtra:'',emergency:'',address:'',host:'',emergencyNotes:''};
const ready=(sign,changes,lang='en')=>signs.content(sign,{...empty,...changes},lang);

const shape=x=>x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,shape(v)])):typeof x;
test('every language has the same words',()=>{
  for(const lang of ['fr','es','de']){
    assert.deepEqual(shape(copy[lang]),shape(copy.en),lang);
    assert.deepEqual(shape(locale(lang).signs),shape(locale('en').signs),lang);
  }
});
test('checkout tasks are those of the checkout generator',()=>{
  for(const lang of ['fr','es','de'])assert.deepEqual(copy[lang].tasks,locale(lang).checkout.tasks);
  const page=fs.readFileSync(path.join(__dirname,'../tools/checkout-instructions/index.html'),'utf8');
  for(const task of copy.en.tasks)assert.ok(page.includes(`value="${task}"`),task);
});
test('a sign with example text is never ready',()=>{
  for(const sign of ['welcome','wifi','rules','parking'])assert.equal(ready(sign,{}).ready,false,sign);
  assert.equal(ready('welcome',{home:'Cabin'}).ready,true);
  assert.equal(ready('parking',{parkingNotes:['lock']}).ready,true);
  assert.equal(ready('rules',{rulesExtra:'Feed the cat'}).ready,true);
});
test('the Wi-Fi sign carries the real network, or no code at all',()=>{
  const good=ready('wifi',{ssid:'A;B',password:'password1'});
  assert.equal(good.ready,true);assert.equal(good.blocks.find(b=>'qr' in b).qr,'WIFI:T:WPA;S:A\\;B;P:password1;;');
  const bad=ready('wifi',{ssid:'Cabin',password:'abc'});
  assert.equal(bad.ready,false);assert.ok(bad.error);assert.equal(bad.blocks.find(b=>'qr' in b).qr,'');
  const quiet=ready('wifi',{ssid:'Cabin',password:'password1',showPassword:false});
  assert.ok(!JSON.stringify(quiet.blocks.filter(b=>!('qr' in b))).includes('password1'));
  assert.ok(ValidationError);
});
test('times are written as the sign language writes them, on one line',()=>{
  assert.equal(ready('checkout',{time:'13:45'}).blocks[0].big,'1:45\u00a0PM');
  assert.equal(ready('checkout',{time:'13:45'},'fr').blocks[0].big,'13\u00a0h\u00a045');
  assert.equal(ready('rules',{rules:['quiet']},'de').blocks[0].list[0],'Ruhezeit: 22:00\u00a0Uhr bis 08:00\u00a0Uhr');
});
test('wrapping keeps every character and breaks words that are too wide',()=>{
  const measure=s=>s.length;
  assert.deepEqual(signs.wrap(measure,'one two three',7),['one two','three']);
  assert.deepEqual(signs.wrap(measure,'abcdefghij',4),['abcd','efgh','ij']);
  assert.deepEqual(signs.wrap(measure,'8:00\u00a0AM x',6),['8:00\u00a0A','M x']);
});
