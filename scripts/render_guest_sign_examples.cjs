/* Rebuild the checked-in public examples with the production sign renderer.
 * Maintainers only: install @napi-rs/canvas and run
 *   node scripts/render_guest_sign_examples.cjs
 * No dependency is required by the website or its visitors. */
const fs = require('node:fs');
const path = require('node:path');
const {createCanvas, GlobalFonts, Path2D} = require('@napi-rs/canvas');
const root = path.join(__dirname, '../assets');
for (const [file, name] of [['YoungSerif.woff2', 'Young Serif'], ['Figtree.woff2', 'Figtree']]) {
  if (!GlobalFonts.registerFromPath(path.join(root, 'fonts', file), name)) throw new Error('Font unavailable: '+file);
}
globalThis.Path2D = Path2D;
globalThis.qrcode = require(path.join(root, 'vendor/qrcode-2.0.4.js'));
const api = require(path.join(root, 'guest-signs.js'));
const output = path.join(root, 'guest-sign-examples');
const filenames = {
  welcome: 'airbnb-welcome-sign.webp', wifi: 'vacation-rental-wifi-qr-sign.webp',
  rules: 'airbnb-house-rules-sign.webp', parking: 'vacation-rental-parking-sign.webp',
  checkout: 'airbnb-checkout-sign.webp', emergency: 'vacation-rental-emergency-info-sign.webp'
};
// Clearly fictional property and credentials; no real addresses or contact numbers.
const details = {ui:'en',home:'Example Cottage',message:'Welcome to your vacation rental!',
  ssid:'NOVAWELO_EXAMPLE_ONLY',security:'WPA',password:'ExampleOnly-NotARealNetwork-2027',showPassword:false,hidden:false,
  rules:['smoking','parties','quiet'],quietFrom:'22:00',quietTo:'08:00',rulesExtra:'',
  parking:'Use the marked guest space.\nKeep the driveway clear.',parkingNotes:[],
  time:'11:00',tasks:[0,1,2,3],checkoutExtra:'',emergency:'',address:'[Your property address]',
  host:'[Your host contact]',emergencyNotes:'First-aid kit: [location]'};
fs.mkdirSync(output,{recursive:true});
for (const sign of api.SIGNS) {
  const content = api.content(sign, details, 'en');
  if (!content.ready) throw new Error(sign+' not ready');
  content.made = 'EXAMPLE ONLY  ·  Replace details in NovaWelo before printing';
  const canvas = createCanvas(1,1);
  if (!api.render(canvas, content, 'classic', 'letter', 960, {})) throw new Error(sign+' does not fit');
  fs.writeFileSync(path.join(output, filenames[sign]),canvas.toBuffer('image/webp',90));
  console.log(filenames[sign], canvas.width, canvas.height);
}
