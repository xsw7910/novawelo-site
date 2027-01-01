{
const $ = s => document.querySelector(s);
const {ic, LANG, fresh, screen, device, drive} = window.NovaGuideDemo;
const still = matchMedia('(prefers-reduced-motion:reduce)');

/* for the optional website statistics: which part of the demo was used, never what was typed */
const tell = (part, what) => document.dispatchEvent(new CustomEvent('novawelo:demo', {detail: {part, what}}));
drive($('#demo'), tell);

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
$('#form').addEventListener('input', () => { sync(); tell('edit', 'preview'); }); sync();
}
