// True scale: everything on one ground line.
import { $, DECKS, esc, text, isImperial } from '../ui.js';
import { SIZES } from '../data/sizes.js';
const SHORT = (n) => n.replace(/ \(.*\)| "[^"]*"| \+ Super Heavy/g, '');
const PERSON = '<svg viewBox="0 0 20 60" aria-hidden="true"><g fill="currentColor"><circle cx="10" cy="5.6" r="5.2"/><path d="M4 13h12a3 3 0 0 1 3 3v17a2 2 0 0 1-4 0V20h-1v38a2 2 0 0 1-3.6 0V37h-.8v21A2 2 0 0 1 6 58V20H5v13a2 2 0 0 1-4 0V16a3 3 0 0 1 3-3z"/></g></svg>';
const QUTUB = '<svg viewBox="0 0 143 725" aria-hidden="true"><g fill="currentColor"><path d="M4 725 26 404h91l22 321zM29 392l8-144h69l8 144zM39 236l5-90h55l5 90zM46 136l4-68h43l4 68zM52 58l5-42h29l5 42z"/><path d="M18 402h107v-12H18zM31 246h81v-12H31zM40 146h63v-11H40zM47 68h49V57H47zM60 16 71 0l12 16z" opacity=".75"/><g stroke="#0f0617" stroke-width="3" opacity=".35"><path d="M40 404 24 725M58 404 50 725M76 404v321M94 404l8 321M54 248l-6 144M71 248v144M89 248l6 144"/></g></g></svg>';
let zoom = null, kind = 'rockets';

export function scale(view, arg) {
  if (DECKS[arg]) { if (kind !== arg) zoom = null; kind = arg; } const d = DECKS[kind], up = kind === 'rockets';
  const items = d.cards.map((c) => { const [l, w] = SIZES[c.id], h = up ? c.stats.height : l; return { c, h, w: w * h / l }; }).sort((a, b) => a.h - b.h);
  const refs = [{ svg: PERSON, h: 1.75, w: .58, n: 'You, roughly' }, ...(up ? [{ svg: QUTUB, h: 72.5, w: 14.3, n: 'Qutub Minar' }] : [])];
  const all = [...items, ...refs.map((r) => ({ ...r, ref: 1 }))].sort((a, b) => a.h - b.h), max = Math.max(...all.map((x) => x.h));
  view.innerHTML = `<div class="intro"><h1>True scale</h1><p>${up ? 'Every rocket standing on the same ground, drawn to one scale. Scroll back for the small ones, tap one to open it.' : 'Seen from above, nose up, drawn to one scale. Scroll back for the small ones, tap one to open it.'}</p></div>
    <div class="tools"><div class="seg" role="group" aria-label="Deck">${Object.values(DECKS).map((k) => `<a href="#scale-${k.key}" aria-current="${k.key === kind}">${k.label}</a>`).join('')}</div><label>Zoom<input type="range" id="z" min="0" max="100" step="1"></label></div>
    <div class="yard"><div class="rules" id="rl"></div><div class="yard-s" id="ys" tabindex="0" role="group" aria-label="Machines in order of size. Scroll sideways."><div class="lane" id="ln">${all.map((x) => (x.ref ? `<div class="unit ref" data-h="${x.h}" data-w="${x.w}">${x.svg}<span>${x.n}<small>${text(x.h, 'm')}</small></span></div>` : `<button type="button" class="unit" data-id="${x.c.id}" data-h="${x.h}" data-w="${x.w}"><img src="img/scale/${x.c.id}.webp" alt="" loading="lazy"><span>${esc(SHORT(x.c.name))}<small>${text(Math.round(x.h * 10) / 10, 'm')}</small></span></button>`)).join('')}</div></div></div>`;
  const box = Math.max(330, Math.min(innerHeight * .6, 620)), lo = (box - 24) / max, hi = lo * 9, FOOT = 92;
  const draw = (keep) => {
    const p = lo * (hi / lo) ** (zoom / 100), H = Math.max(box, Math.min(max * p + 24, box * 1.0)), ys = $('#ys'), was = ys.scrollWidth, at = (ys.scrollLeft + ys.clientWidth / 2) / was;
    $('#ln').style.height = `${box + FOOT}px`; $('#ln').style.paddingBottom = `${FOOT}px`;
    view.querySelectorAll('.unit').forEach((u) => { const h = u.dataset.h * p, w = u.dataset.w * p, m = Math.max(13, (92 - w) / 2 + 8); u.style.width = `${w}px`; u.style.height = `${h}px`; u.style.margin = `0 ${m}px`; const g = u.firstElementChild; g.style.width = `${w}px`; g.style.height = `${h}px`; });
    const st = [2, 5, 10, 20, 25, 50].find((s) => s * p > 46) || 50; let a = '', b = ''; for (let m = st; m * p < H; m += st) { a += `<i class="rule" style="bottom:${FOOT + m * p}px"></i>`; b += `<b style="bottom:${-(box - m * p)}px;top:auto">${text(m, 'm')}</b>`; }
    ys.querySelectorAll('.rule').forEach((r) => r.remove()); $('#ln').insertAdjacentHTML('afterbegin', a); $('#rl').innerHTML = b;
    if (keep) ys.scrollLeft = at * ys.scrollWidth - ys.clientWidth / 2;
  };
  if (zoom == null) zoom = 0; $('#z').value = zoom; draw(false); $('#ys').scrollLeft = 1e6;
  $('#z').addEventListener('input', (e) => { zoom = +e.target.value; draw(true); });
  $('#ln').addEventListener('click', (e) => { const u = e.target.closest('[data-id]'); if (u) location.hash = `#${kind}-${u.dataset.id}`; });
}
