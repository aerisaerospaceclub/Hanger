// Routes, header controls and swiping between sections.
// Links look like #jets, #jets-sr71, #compare-jets-sr71-f22, #scale-rockets, #play-quiz.
import { $, $$, DECKS, find, isImperial, setImperial, store } from './ui.js';
import { home } from './views/home.js';
import { deck } from './views/deck.js';
import { museum } from './views/museum.js';
import { scale } from './views/scale.js';
import { compare } from './views/compare.js';
import { play } from './views/play.js';
import { closeDetail, openDetail } from './views/detail.js';

const view = $('#view'), dlg = $('#full'), ORDER = ['home', 'jets', 'rockets', 'museum', 'scale', 'compare', 'play'];
const NAME = { home: 'AERIS Hangar', jets: 'Jets', rockets: 'Rockets', museum: 'Museum', scale: 'True scale', compare: 'Compare', play: 'Play' };
const titleOf = (n) => (n === 'home' ? 'AERIS Hangar: jets, rockets and the impossible, in 3D' : `${NAME[n]} | AERIS Hangar`);
let cur = null, leave = null, pos = {}, back = null;

function draw(name, a) {
  leave?.(); leave = null; view.className = '';
  leave = ({ home, scale, compare, play, museum }[name] || deck)(view, ...(name === 'jets' || name === 'rockets' ? [name] : a)) || null;
}
function route() {
  const [name0, ...a] = location.hash.slice(1).split('-'), name = ORDER.includes(name0) ? name0 : 'home', card = DECKS[name] && a[0] && find(name, a[0]);
  $$('.nav a').forEach((t) => (t.dataset.s === name ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current')));
  const sig = card ? name : [name, ...a].join('-');
  if (card) {
    if (!cur) { draw(name, []); cur = name; }
    if (!dlg.open) back = cur === name || cur?.split('-')[0] !== name ? cur : name; openDetail(dlg, name, card.id); document.title = `${card.name} | AERIS Hangar`; return;
  }
  document.title = titleOf(name);
  if (dlg.open) { back = null; dlg.close(); if (cur === sig) return; }
  if (cur === sig) return;
  const from = cur?.split('-')[0]; if (cur) pos[cur] = scrollY; draw(name, a); cur = sig;
  if (from && from !== name) { void view.offsetWidth; view.classList.add(ORDER.indexOf(name) > ORDER.indexOf(from) ? 'view-l' : 'view-r'); }
  if (from !== name || name === 'compare') scrollTo(0, from === name ? scrollY : pos[sig] || 0);
}
dlg.addEventListener('close', () => { if (dlg.open) return; /* another card opened before this event arrived */ closeDetail(); dlg.innerHTML = ''; if (back != null) { const b = back; back = null; history.replaceState(null, '', b && b !== 'home' ? '#' + b : location.pathname + location.search); cur = b; document.title = titleOf(b.split('-')[0]); $$('.nav a').forEach((t) => (t.dataset.s === b.split('-')[0] ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current'))); } });
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
addEventListener('hashchange', route);

// swipe between sections on touch screens; carousels, sliders, forms and the open card keep their own gestures
let t0 = null;
document.addEventListener('touchstart', (e) => { t0 = e.touches.length === 1 && !dlg.open && !e.target.closest('.track, .yard, input, select, .seg, .nav, .pickbar') ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null; }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!t0) return; const c = e.changedTouches[0], dx = c.clientX - t0.x, dy = c.clientY - t0.y, dt = Date.now() - t0.t; t0 = null; if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * .6 || dt > 700) return;
  const n = ORDER[ORDER.indexOf((cur || 'home').split('-')[0]) + (dx < 0 ? 1 : -1)]; if (n) location.hash = '#' + n;
}, { passive: true });

// header controls
const root = document.documentElement, dark = () => root.dataset.theme !== 'light', lab = () => { $('#theme').setAttribute('aria-label', dark() ? 'Switch to the light theme' : 'Switch to the dark theme'); $('#units').textContent = isImperial() ? 'ft, lb' : 'm, kg'; $('#units').setAttribute('aria-label', isImperial() ? 'Imperial units. Switch to metric' : 'Metric units. Switch to imperial'); };
$('#theme').onclick = () => { root.dataset.theme = dark() ? 'light' : 'dark'; store.set('theme', root.dataset.theme); lab(); };
$('#units').onclick = () => { setImperial(!isImperial()); lab(); const y = scrollY; if (cur != null) { const [n, ...a] = cur.split('-'); if (n !== 'play') draw(n, a); scrollTo(0, y); } };
lab(); route();
if ('serviceWorker' in navigator && /(^|\.)github\.io$|^localhost$/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
