{
const find = document.querySelector('#find'), none = document.querySelector('#none');
const items = [...document.querySelectorAll('main article, .fix details')], parts = [...document.querySelectorAll('main section')];
const text = items.map(i => i.textContent.toLowerCase().replaceAll('wi-fi', 'wifi'));
find.hidden = false;
find.addEventListener('input', () => {
  const words = find.value.toLowerCase().replaceAll('wi-fi', 'wifi').split(/\s+/).filter(Boolean);
  items.forEach((el, i) => { el.hidden = !words.every(w => text[i].includes(w)); });
  parts.forEach(p => { p.hidden = !p.querySelector('article:not([hidden]), details:not([hidden])'); });
  none.hidden = parts.some(p => !p.hidden);
});
/* the contents list marks the part being read */
const links = [...document.querySelectorAll('.toc a')], strip = document.querySelector('.toc ol');
let now = -1;
function mark() {
  const seen = parts.findLastIndex(p => !p.hidden && p.getBoundingClientRect().top < innerHeight * .35), i = Math.max(0, seen);
  if (i === now) return;
  now = i;
  links.forEach((a, n) => { a.classList.toggle('on', n === i); n === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
  if (strip.scrollWidth > strip.clientWidth) strip.scrollLeft = links[i].offsetLeft - 16;
}
addEventListener('scroll', mark, {passive: true});
addEventListener('resize', mark);
/* links in from outside still work after a search has hidden their target */
document.addEventListener('click', e => { if (e.target.closest('a[href^="#"]') && find.value) { find.value = ''; find.dispatchEvent(new Event('input')); } });
mark();
}
