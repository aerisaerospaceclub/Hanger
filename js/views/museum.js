// The museum: a carousel whose centre piece zooms in.
import { $, $$, DECKS, cardHTML } from '../ui.js';
let last = 1; // start with a neighbour on both sides
export function museum(view) {
  const L = DECKS.museum.cards;
  view.innerHTML = `<div class="intro"><h1>Museum</h1><p>Machines that flew once, flew strangely, or should not have flown at all. Swipe through, then open one to read what happened.</p></div>
    <div class="track" id="trk" tabindex="0" role="group" aria-label="Museum pieces. Use the left and right arrow keys.">${L.map((c, i) => `<div class="slide" data-i="${i}">${cardHTML('museum', c, { eager: Math.abs(i - last) < 3 })}</div>`).join('')}</div>
    <div class="car"><button type="button" class="arr" id="pv" aria-label="Previous piece">‹</button><div class="ticks" id="tk">${L.map((c, i) => `<button type="button" data-i="${i}" aria-label="${c.name.replace(/"/g, '')}"></button>`).join('')}</div><button type="button" class="arr" id="nx" aria-label="Next piece">›</button><span class="pos" id="pos" role="status"></span></div>`;
  const trk = $('#trk'), S = $$('.slide', trk), T = $$('#tk button'); let idx = -1, raf = 0, down = null, moved = 0;
  const mark = (i) => { if (i === idx) return; idx = last = i; S.forEach((s, j) => { s.classList.toggle('sel', j === i); }); T.forEach((t, j) => (j === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'))); $('#pos').textContent = `${i + 1} of ${L.length}`; };
  const near = () => { const m = trk.scrollLeft + trk.clientWidth / 2; let b = 0, bd = 1e9; S.forEach((s, j) => { const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - m); if (d < bd) { bd = d; b = j; } }); return b; };
  const go = (i, smooth = true) => { const s = S[Math.max(0, Math.min(S.length - 1, i))]; trk.scrollTo({ left: s.offsetLeft + s.offsetWidth / 2 - trk.clientWidth / 2, behavior: smooth ? 'smooth' : 'instant' }); };
  trk.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => mark(near())); }, { passive: true });
  $('#pv').onclick = () => go(idx - 1); $('#nx').onclick = () => go(idx + 1); $('#tk').onclick = (e) => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
  trk.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); } else if (e.key === 'Enter' && e.target === trk) location.hash = `#museum-${L[idx].id}`; });
  // a side piece slides to the centre first; the centre piece opens
  trk.addEventListener('click', (e) => { const s = e.target.closest('.slide'); if (!s) return; if (moved > 6) { e.preventDefault(); return; } if (+s.dataset.i !== idx) { e.preventDefault(); go(+s.dataset.i); } }, true);
  trk.addEventListener('focusin', (e) => { const s = e.target.closest('.slide'); if (s && e.target.matches(':focus-visible')) go(+s.dataset.i); });
  trk.addEventListener('dragstart', (e) => e.preventDefault());
  trk.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { down = { x: e.clientX, l: trk.scrollLeft }; } moved = 0; });
  const mv = (e) => { if (!down) return; moved = Math.max(moved, Math.abs(e.clientX - down.x)); if (moved > 6) { trk.classList.add('drag'); trk.scrollLeft = down.l - (e.clientX - down.x) * 1.2; } }, up = () => { if (!down) return; down = null; if (trk.classList.contains('drag')) { const n = near(); trk.classList.remove('drag'); go(n); } };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
  mark(last); requestAnimationFrame(() => go(last, false));
  return () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
}
