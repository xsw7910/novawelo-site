{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ic = n => `<svg aria-hidden="true"><use href="#${n}"/></svg>`;
const still = matchMedia('(prefers-reduced-motion:reduce)');

/* The words are the app's own, in its eight guide languages. */
const LANG = {
  en: {"n": "English", "loc": "en-US", "hi": ["Good morning", "Good afternoon", "Good evening"], "sep": ",", "w": "Welcome! We hope you have a relaxing stay by the lake.", "out": "Checkout", "today": "today", "tap": "Tap anywhere to open the guide", "back": "Return to standby", "stay": "How was your stay?", "scan": "Scan for guide", "by": "Powered by NovaWelo", "wx": ["Now {}", "High {}", "Low {}"], "wifi": ["WiFi", "Get connected"], "rules": ["House rules", "Simple guidelines"], "car": ["Parking", "Where to park"], "call": ["Emergency", "Get help if needed"], "star": ["Recommendations", "Eat, visit and enjoy"], "bag": ["Extras", "Add to your stay"]},
  fr: {"n": "Français", "loc": "fr-FR", "hi": ["Bonjour", "Bon après-midi", "Bonsoir"], "sep": ",", "w": "Bienvenue ! Nous vous souhaitons un séjour reposant au bord du lac.", "out": "Départ", "today": "aujourd’hui", "tap": "Touchez l’écran pour ouvrir le guide", "back": "Retour à l’accueil", "stay": "Comment s’est passé votre séjour ?", "scan": "Guide à scanner", "by": "Propulsé par NovaWelo", "wx": ["Maintenant {}", "Max. {}", "Min. {}"], "wifi": ["Wi-Fi", "Se connecter"], "rules": ["Règlement intérieur", "Quelques règles simples"], "car": ["Stationnement", "Où se garer"], "call": ["Urgences", "Besoin d’aide ?"], "star": ["Recommandations", "Manger, visiter, profiter"], "bag": ["Suppléments", "Pour votre séjour"]},
  es: {"n": "Español", "loc": "es-ES", "hi": ["Buenos días", "Buenas tardes", "Buenas noches"], "sep": ",", "w": "¡Bienvenidos! Esperamos que disfruten de una estancia relajante junto al lago.", "out": "Salida", "today": "hoy", "tap": "Toca la pantalla para abrir la guía", "back": "Volver al inicio", "stay": "¿Qué tal tu estancia?", "scan": "Escanea la guía", "by": "Con tecnología de NovaWelo", "wx": ["Ahora {}", "Máx. {}", "Mín. {}"], "wifi": ["Wifi", "Conéctate"], "rules": ["Normas de la casa", "Normas sencillas"], "car": ["Aparcamiento", "Dónde aparcar"], "call": ["Emergencias", "Ayuda si la necesitas"], "star": ["Recomendaciones", "Comer, visitar y disfrutar"], "bag": ["Extras", "Añade a tu estancia"]},
  de: {"n": "Deutsch", "loc": "de-DE", "hi": ["Guten Morgen", "Guten Tag", "Guten Abend"], "sep": ",", "w": "Willkommen! Wir wünschen Ihnen einen erholsamen Aufenthalt am See.", "out": "Check-out", "today": "heute", "tap": "Zum Öffnen auf den Bildschirm tippen", "back": "Zurück zum Startbildschirm", "stay": "Wie war Ihr Aufenthalt?", "scan": "Für den Guide scannen", "by": "Bereitgestellt von NovaWelo", "wx": ["Jetzt {}", "Max. {}", "Min. {}"], "wifi": ["WLAN", "WLAN nutzen"], "rules": ["Hausregeln", "Einfache Regeln"], "car": ["Parken", "Wo Sie parken können"], "call": ["Notfall", "Hilfe im Notfall"], "star": ["Empfehlungen", "Essen und Ausflüge"], "bag": ["Extras", "Für Ihren Aufenthalt"]},
  pt: {"n": "Português", "loc": "pt-BR", "hi": ["Bom dia", "Boa tarde", "Boa noite"], "sep": ",", "w": "Boas-vindas! Desejamos uma estadia relaxante à beira do lago.", "out": "Check-out", "today": "hoje", "tap": "Toque na tela para abrir o guia", "back": "Voltar à tela inicial", "stay": "Como foi sua estadia?", "scan": "Escaneie o guia", "by": "Desenvolvido por NovaWelo", "wx": ["Agora {}", "Máx. {}", "Mín. {}"], "wifi": ["Wi-Fi", "Conecte-se"], "rules": ["Regras da casa", "Regras simples"], "car": ["Estacionamento", "Onde estacionar"], "call": ["Emergência", "Ajuda quando precisar"], "star": ["Recomendações", "Comer, passear, curtir"], "bag": ["Extras", "Para a sua estadia"]},
  zh: {"n": "中文", "loc": "zh-CN", "hi": ["早上好", "下午好", "晚上好"], "sep": "，", "w": "欢迎！祝您在湖畔度过轻松愉快的时光。", "out": "退房", "today": "今天", "tap": "点击屏幕任意位置打开指南", "back": "返回待机画面", "stay": "您的入住体验如何？", "scan": "扫码看指南", "by": "由 NovaWelo 提供", "wx": ["现在 {}", "最高 {}", "最低 {}"], "wifi": ["Wi-Fi", "连接网络"], "rules": ["房屋守则", "简单守则"], "car": ["停车", "停车位置"], "call": ["紧急情况", "需要时寻求帮助"], "star": ["推荐", "吃喝玩乐"], "bag": ["附加服务", "为入住增添服务"]},
  ja: {"n": "日本語", "loc": "ja-JP", "hi": ["おはようございます", "こんにちは", "こんばんは"], "sep": "、", "w": "ようこそ！湖畔でゆったりとお過ごしください。", "out": "チェックアウト", "today": "本日", "tap": "画面をタップするとガイドが開きます", "back": "待機画面に戻る", "stay": "ご滞在はいかがでしたか？", "scan": "スキャンしてガイドを見る", "by": "Powered by NovaWelo", "wx": ["現在 {}", "最高 {}", "最低 {}"], "wifi": ["Wi-Fi", "インターネットに接続"], "rules": ["ハウスルール", "簡単なルール"], "car": ["駐車場", "駐車場所"], "call": ["緊急時", "困ったときは"], "star": ["おすすめ", "食べる・巡る・楽しむ"], "bag": ["オプション", "ご滞在をもっと快適に"]},
  ko: {"n": "한국어", "loc": "ko-KR", "hi": ["좋은 아침입니다", "안녕하세요", "좋은 저녁입니다"], "sep": ",", "w": "환영합니다! 호숫가에서 편안한 시간 보내시기 바랍니다.", "out": "체크아웃", "today": "오늘", "tap": "화면을 누르면 가이드가 열립니다", "back": "대기 화면으로 돌아가기", "stay": "숙박은 어떠셨나요?", "scan": "스캔하여 가이드 보기", "by": "Powered by NovaWelo", "wx": ["현재 {}", "최고 {}", "최저 {}"], "wifi": ["와이파이", "인터넷 연결하기"], "rules": ["숙소 이용 규칙", "간단한 이용 규칙"], "car": ["주차", "주차할 곳"], "call": ["긴급 상황", "도움이 필요할 때"], "star": ["추천 장소", "먹고, 보고, 즐기기"], "bag": ["추가 서비스", "숙박을 더 즐겁게"]}
};
const ORDER = ['wifi', 'rules', 'car', 'call', 'star', 'bag'];
const list = a => `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
const items = a => a.map(([b, i, p]) => `<div class="it"><b>${b}</b>${i ? `<i>${i}</i>` : ''}<br>${p}</div>`).join('');
const BODY = {
  wifi: `<div class="wf"><div><small>Network name (SSID)</small><b>LakeviewGuest</b><small>Password</small><b>sunset-dock-2026</b></div><div class="q"><img src="assets/qr-wifi.svg" alt="Sample Wi-Fi code"></div></div>`,
  rules: list(['No smoking indoors', 'Quiet hours are 10 PM to 8 AM', 'No parties or events', 'Please treat the home as your own']),
  car: list(['Park in the gravel spot on the left of the driveway', 'One vehicle only. More parking on Shore Road, 3 minutes away', 'The driveway is steep in winter, so please drive slowly']),
  call: list(['Police, fire or ambulance: call 911', 'Your host: (555) 014-2290, any time', 'Water shut-off: under the kitchen sink, turn clockwise']),
  star: items([['The Driftwood Café', 'Breakfast', 'Try the blueberry scones. Go before 9 AM on weekends.'], ['Pine Ridge Trail', 'Outdoors', 'Easy 2-mile loop through the woods, 5 minutes by car.']]),
  bag: items([['Late checkout', '$30', 'Stay until 2 PM instead of 11 AM.'], ['Kayak for the day', '$45', 'Two paddles and life jackets are included.']]),
  clock: list(['Load the dishwasher and start it', 'Leave the keys on the kitchen counter', 'Close the windows and lock the door'])
};

const fresh = () => ({view: 'std', lang: 'en', home: 'Lakeview Cottage', name: 'Emma', w: null, out: '11:00 AM', now: null, off: null, rate: -1, last: false, dim: false, hot: '', wx: [19, 22, 11]});
function screen(s) {
  const L = LANG[s.lang], now = s.now || new Date(), h = now.getHours();
  const time = `${h % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}<small>${h < 12 ? 'AM' : 'PM'}</small>`;
  const day = d => d.toLocaleDateString(L.loc, {weekday: 'short', month: 'short', day: 'numeric'});
  const date = now.toLocaleDateString(L.loc, {weekday: 'long', month: 'long', day: 'numeric'});
  const off = s.off || new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3);
  const hi = L.hi[h < 12 ? 0 : h < 18 ? 1 : 2] + (s.name ? L.sep : ''), out = s.last ? L.today : day(off);
  const pn = `<div class="pn">${esc(s.home)}</div>`, by = `<div class="pw">${ic('home')}${L.by}</div>`, w = esc(s.w ?? L.w);
  let v;
  if (s.view === 'std') v = `<div class="v std" lang="${s.lang}">${pn}<div class="hr"></div>
    <div class="l"><div class="hi">${hi}<em>${esc(s.name)}</em></div><div class="w">${w}</div><div class="o">${L.out} <b>${out} · ${s.out}</b></div></div>
    <div class="r"><div class="d">${date}</div><div class="t">${time}</div><div class="wx">${ic('cloud')}${L.wx.map((x, i) => x.replace('{}', s.wx[i] + '°')).join('<i>·</i>')}</div>${s.last ? `<div class="pill stars">${L.stay}${[0, 1, 2, 3, 4].map(i => `<svg class="${i <= s.rate ? 'f' : ''}"><use href="#star"/></svg>`).join('')}</div>` : ''}</div>
    <button class="pill tap" data-go="gd">${ic('book')}<i></i>${L.tap}${ic('next')}</button>${by}
    <div class="code"><img src="assets/qr-site.svg" alt=""><span>${L.scan}</span></div></div>`;
  else if (s.view === 'gd' || s.view === 'menu') v = `<div class="v gd" lang="${s.lang}"><div class="l">${pn}<div class="t">${time}</div><div class="d">${date}</div><div class="hi">${hi} ${esc(s.name)}</div><div class="w">${w}</div></div>
    <div class="r"><button class="out" data-go="clock">${ic('clock')}<span>${L.out} ${out}<b>${s.out}</b></span><span class="e">${ic('next')}</span></button>
    <div class="tiles">${ORDER.map(k => `<button class="tile${s.hot === k ? ' hot' : ''}" data-go="${k}"><span class="disc">${ic(k)}</span><span><b>${L[k][0]}</b><small>${L[k][1]}</small></span><span class="e">${ic('next')}</span></button>`).join('')}</div>
    <div class="foot"><button class="pill" data-go="std">${ic('moon')}${L.back}</button><button class="pill" data-go="menu" aria-label="Language">${ic('globe')}</button></div></div>${by}</div>
    ${s.view === 'menu' ? `<div class="menu"><div>${Object.entries(LANG).map(([k, l]) => `<button data-lang="${k}" lang="${k}"${k === s.lang ? ' aria-current="true"' : ''}>${l.n}</button>`).join('')}</div></div>` : ''}`;
  else v = `<div class="v sec"><div class="hd"><button data-go="gd" aria-label="Back to the guide">${ic('back')}</button>${ic(s.view)}${s.view === 'clock' ? L.out : L[s.view][0]}</div><div class="sheet">${BODY[s.view]}</div></div>`;
  return `${v}<div class="dim"></div>`;
}
function device(el) {
  el.innerHTML = '<div class="scr"></div>';
  const scr = el.firstChild, d = {s: fresh(), view: ''};
  d.draw = () => {
    scr.innerHTML = screen(d.s);
    if (d.view === d.s.view) scr.firstChild.style.animation = 'none'; // only a change of screen fades
    d.view = d.s.view;
    scr.classList.toggle('dark10', d.s.dim);
  };
  d.draw();
  return d;
}

/* the hero tablet: a visitor drives it, and it goes back to standby when idle, as the app does */
const demo = device($('#demo'));
let idle;
/* an invitation on the tablet itself, until it is first tapped */
const demoEl = $('#demo');
demoEl.classList.add('new');
demoEl.insertAdjacentHTML('beforeend', `<div class="touch" aria-hidden="true">${ic('hand')}Tap to try it</div>`);
$('#demo').addEventListener('click', e => {
  const b = e.target.closest('button'), s = demo.s;
  if (b?.dataset.lang) { s.lang = b.dataset.lang; s.view = 'gd'; }
  else if (b) s.view = b.dataset.go;
  else if (s.view === 'std' || s.view === 'menu') s.view = 'gd';
  else return;
  demoEl.classList.remove('new');
  const keep = $('#demo').contains(document.activeElement);
  demo.draw();
  if (keep) $('#demo button')?.focus({preventScroll: true});
  clearTimeout(idle);
  idle = setTimeout(() => { demo.s = fresh(); demo.draw(); }, 75000);
});
setInterval(() => { if (demo.s.view === 'std') demo.draw(); }, 20000);

/* questions */
const Q = [['wifi', 'What’s the Wi-Fi password?'], ['car', 'Where do we park?'], ['clock', 'What time is checkout?'], ['cup', 'How does the coffee maker work?'], ['star', 'Anywhere good for dinner?'], ['rules', 'Are pets okay?'], ['bag', 'Could we check out late?'], ['call', 'Who do I call if something breaks?'], ['moon', 'When are quiet hours?'], ['book', 'Where are the extra towels?']];
const lane = a => { const h = a.map(([i, t]) => `<span>${ic(i)}${t}</span>`).join(''), hid = h.replaceAll('<span>', '<span aria-hidden="true">'); return `<div class="lane">${h}${hid}${hid}${hid}</div>`; };
$('#mq').innerHTML = lane(Q.slice(0, 5)) + lane(Q.slice(5));
$('#pause').onclick = e => { const on = $('#mq').classList.toggle('stop'); e.target.textContent = on ? 'Play' : 'Pause'; e.target.setAttribute('aria-pressed', on); };

/* one stay */
const stay = $('#stay'), arts = [...stay.querySelectorAll('article')];
const at = (d, h, m) => new Date(2026, 5, d, h, m); // a Thursday-to-Tuesday stay in June 2026
const base = {...fresh(), off: at(9, 11, 0)};
const SCENE = [
  {now: at(4, 15, 0)}, {view: 'wifi', now: at(4, 15, 5)}, {view: 'gd', now: at(5, 18, 40)}, {now: at(5, 22, 0), dim: true, wx: [13, 21, 11]}, {now: at(9, 9, 58), last: true, rate: 4, wx: [16, 24, 12]}
];
/* all five screens are there from the start, one over the other; scrolling slides the next one up, so two screens never show through each other */
$('#story').inert = true;
$('#story').innerHTML = `<div class="reel">${SCENE.map(s => `<div class="scr${s.dim ? ' dark10' : ''}">${screen({...base, ...s})}</div>`).join('')}</div>`;
const layers = [...$('#story .reel').children];
$('#float').innerHTML = [
  `<div data-f="0"><h4>${ic('cal')}Booking calendars</h4><p class="now"><span>Thu – Tue</span><span>Emma</span></p><p><span>Tue – Sat</span><span>Lucas</span></p></div>`,
  `<div data-f="1"><h4>${ic('wifi')}LakeviewGuest</h4>Emma’s phone is connected</div>`,
  `<div data-f="4" class="rev"><img src="assets/qr-site.svg" alt=""><span><b>Thank you, Emma!</b><br>Scan to leave a public review.</span></div>`
].join('');
const floats = [...$('#float').children];
/* Friday's guide goes round its languages while it is the one on show */
const tongues = Object.keys(LANG).map(lang => { const t = document.createElement('template'); t.innerHTML = screen({...base, ...SCENE[2], lang}); return t.content.firstElementChild; });
layers[2].querySelector('.v').replaceWith(tongues[1]);
let tick, turn = 1;
function talk(on) {
  if (!on) { clearInterval(tick); tick = 0; }
  else if (!tick && !still.matches) tick = setInterval(() => { const old = [...layers[2].querySelectorAll('.v')]; const next = tongues[++turn % tongues.length]; next.classList.add('in'); layers[2].append(next); setTimeout(() => old.forEach(o => o !== next && o.remove()), 800); }, 2300);
}
/* Sun and moon follow the scroll, as shares of the sky: [step, x, y]. The sun is high at arrival,
   sets behind the hills on Friday, and is up again on the other side on the last day. */
const WIDE = {sun: [[0, .84, .15], [1, .9, .24], [2, .395, .715], [2.6, .37, 1.05], [3.2, .99, .7], [4, .885, .21]], moon: [[2.2, .6, .5], [3, .74, .175], [3.8, .82, -.2]]};
const TALL = {sun: [[0, .76, .125], [1, .86, .15], [2, .78, .165], [2.6, .74, .5], [3.2, .2, .5], [4, .24, .155]], moon: [[2.2, .5, .4], [3, .72, .137], [3.8, .82, -.2]]};
function place(el, path, p, w, h) {
  let i = 0;
  while (i < path.length - 2 && p > path[i + 1][0]) i++;
  const a = path[i], b = path[i + 1], f = Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0]))), e = f * f * (3 - 2 * f);
  el.style.transform = `translate(${(a[1] + (b[1] - a[1]) * e) * w}px,${(a[2] + (b[2] - a[2]) * e) * h}px)`;
}
const sky = $('#sky'), sun = $('#sun'), moon = $('#luna'), low = sun.querySelector('.low'), high = sun.querySelector('.high');
stay.classList.add('js');
const clamp = x => Math.min(1, Math.max(0, x));
const AIR = [...sky.querySelectorAll('.air')], stars = sky.querySelector('.stars'), clouds = sky.querySelector('.clouds'), dusk = sky.querySelector('.dusk');
function show(el, o) { el.style.opacity = o.toFixed(3); el.style.visibility = o > 0 ? 'visible' : 'hidden'; }
/* p runs from 0 to 4, one per step, and everything in the section is drawn from it */
function draw(p) {
  const small = innerWidth <= 820, w = sky.clientWidth;
  const h = small ? parseFloat(getComputedStyle($('.stage')).paddingTop) / 150 * 844 : sky.clientHeight; // on a phone the sky is the strip above the tablet
  const way = small ? TALL : WIDE, night = clamp(1 - Math.abs(p - 3) * 1.25);
  place(sun, way.sun, p, w, h); place(moon, way.moon, p, w, h);
  show(sun, clamp(Math.max(2.6 - p, p - 3.2) * 6)); show(moon, clamp(1.6 - Math.abs(p - 3) * 2.4));
  show(low, clamp(p - 1)); show(high, clamp(2 - p));
  AIR.forEach((a, i) => show(a, i ? clamp(p - i + 1) : 1));
  show(stars, night); show(dusk, night * .75); show(clouds, .75 - night * .68);
  layers.forEach((l, i) => { const o = i ? clamp((p - i + .5) / .5 + .5) : 1, over = i < 4 && p - i > .75; l.style.visibility = o > 0 && !over ? 'visible' : 'hidden'; l.style.transform = `translate3d(0,${((1 - o) * 100).toFixed(2)}%,0)`; });
  const words = (el, i, far, soft) => { const d = p - i; show(el, clamp((.5 - Math.abs(d)) / soft)); el.style.transform = `translate3d(0,${(-d * far).toFixed(1)}px,0)`; };
  arts.forEach((a, i) => words(a, i, small ? 64 : 150, .2));
  floats.forEach(f => words(f, +f.dataset.f, small ? 40 : 90, .08));
  talk(Math.abs(p - 2) < .7);
}
/* the drawn position follows the finger closely and evens out its jumps */
let cur = -1, want = 0, last = 0, busy = false;
function aim() {
  $('#nav').classList.toggle('on', scrollY > 60);
  const run = stay.offsetHeight - sky.offsetHeight;
  want = 4 * clamp((-stay.getBoundingClientRect().top / run - .04) / .9); // it rests a little at both ends
  if (!busy && Math.abs(want - cur) > .0005) { busy = true; last = performance.now(); requestAnimationFrame(step); }
}
function step(t) {
  const gap = want - cur;
  cur = cur < 0 || still.matches || Math.abs(gap) < .001 || Math.abs(gap) > 1.5 ? want : cur + gap * (1 - Math.exp(-Math.max(1, t - last) / 70));
  last = t; draw(cur);
  if (cur !== want) requestAnimationFrame(step); else busy = false;
}
addEventListener('scroll', aim, {passive: true});
addEventListener('resize', () => { cur = -1; aim(); });
aim();

/* edit on the phone, see it on the tablet */
const live = device($('#live')); $('#live .scr').inert = true;
const sync = () => {
  Object.assign(live.s, {home: $('#fHome').value.trim() || 'Your property', name: $('#fName').value.trim(), w: $('#fWel').value, out: $('#fOut').value});
  $('#ptitle').textContent = live.s.home; live.draw();
};
$('#form').addEventListener('input', sync); sync();
}
