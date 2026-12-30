// The full card: 3D view, numbers, story, and a link you can share.
import { $, $$, esc, DECKS, find, img, statRows, spec, text, countryName, toast } from '../ui.js';
let v3 = null, token = 0, photos = null;
const LBL = { length: 'Length', span: 'Wingspan', crew: 'Crew', built: 'Built', engines: 'Engines', stages: 'Stages', flights: 'Flights', diameter: 'Diameter' };
const NOZZLE = ['x15', 'natter', 'spaceshipone'], NO_BURNER = ['yb49', 'ho229']; // rocket planes ignite; these two jets had no afterburner
const X = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>';

export function openDetail(dlg, kind, id, { imperial } = {}) {
  const c = find(kind, id); if (!c) return false; const d = DECKS[kind], gold = kind === 'museum', L = d.cards, i = L.indexOf(c), pv = L[(i - 1 + L.length) % L.length], nx = L[(i + 1) % L.length], my = ++token;
  v3?.destroy(); v3 = null;
  const kv = gold ? [['Year', c.year], ...c.specs.map(([a, b]) => [a, spec(b)]), ['Maker', c.maker], ['Country', countryName(c.country)]]
    : [['First flight', c.year], ['Status', c.status], ...Object.entries(c.info).map(([k, v]) => [LBL[k] || k, k === 'length' || k === 'span' ? text(v, 'm') : spec(v)]), ['Country', countryName(c.country)]];
  dlg.className = 'full' + (gold ? ' gold' : ''); dlg.setAttribute('aria-label', c.name);
  dlg.innerHTML = `<div class="fc"><div class="fv" id="fv"><img src="${img(c.id)}" alt="3D model of the ${esc(c.name)}"><div class="dims" id="dims"></div><p class="msg" id="msg">Building the 3D model…</p>
      <div class="vc" id="vc" hidden><div class="seg" role="group" aria-label="Look"><button type="button" data-l="real" aria-pressed="true">Model</button><button type="button" data-l="bp" aria-pressed="false">Blueprint</button></div>
        <div class="seg" role="group" aria-label="View"><button type="button" data-v="hero" aria-pressed="true">Spin</button><button type="button" data-v="side" aria-pressed="false">Side</button><button type="button" data-v="top" aria-pressed="false">Top</button><button type="button" data-v="front" aria-pressed="false">${kind === 'rockets' ? 'Engines' : 'Front'}</button></div>
        <div class="seg" id="burnS" hidden><button type="button" data-b aria-pressed="false">${kind === 'rockets' || NOZZLE.includes(id) ? 'Ignite' : 'Afterburner'}</button></div></div></div>
    <div class="fi"><h2>${esc(c.name)}</h2><p class="by">${esc(gold ? `${c.type}. ${c.rarity}.` : `${c.role}, by ${c.maker}`)}</p>
      ${gold ? `<p class="fact">${esc(c.headline)}</p><p>${esc(c.story)}</p><h3>Why it matters</h3><p>${esc(c.why)}</p><h3>What happened to it</h3><p>${esc(c.fate)}</p><h3>In numbers</h3>` : `<div class="stats">${statRows(d, c)}</div><p class="fact">${esc(c.fact)}</p>`}
      <dl class="kv">${kv.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
      ${gold ? '' : `<p class="nt">${esc(c.note || 'Rounded published figures.')}</p>`}<p class="nt">Read more: <a href="${esc(c.src)}" target="_blank" rel="noopener">${esc(c.name)} on Wikipedia</a></p>
      <div class="row"><button type="button" class="btn" id="share">Share this card</button>${gold ? '' : `<a class="btn ghost" href="#compare-${kind}-${c.id}-${nx.id}">Compare</a>`}</div>
      <div class="row"><a class="btn ghost sm" href="#${kind}-${pv.id}">← ${esc(pv.name)}</a><a class="btn ghost sm" href="#${kind}-${nx.id}">${esc(nx.name)} →</a></div></div></div>
    <button type="button" class="x" id="x" aria-label="Close">${X}</button>`;
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; dlg.focus({ preventScroll: true });
  $('#x', dlg).onclick = () => dlg.close();
  $('#share', dlg).onclick = async () => { const url = location.href, title = `${c.name} | AERIS Hangar`; try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); toast('Link copied', dlg); } } catch (e) { if (e.name !== 'AbortError') toast('Copy the link from the address bar', dlg); } };
  const fv = $('#fv', dlg), msg = $('#msg', dlg);
  // a real photo, if someone has added one to img/photos
  photos ||= fetch('img/photos/manifest.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  photos.then((P) => {
    const ph = P[c.id]; if (!ph?.file || my !== token) return;
    const b = document.createElement('button'), seg = document.createElement('div'); let fig = null; b.type = 'button'; b.textContent = 'Photo'; b.setAttribute('aria-pressed', 'false'); seg.className = 'seg'; seg.append(b); $('#vc', dlg).append(seg); $('#vc', dlg).hidden = false;
    b.onclick = () => { if (fig) { fig.remove(); fig = null; } else { fig = document.createElement('figure'); fig.className = 'photo'; const im = new Image(), cap = document.createElement('figcaption'); im.src = `img/photos/${ph.file}`; im.alt = `Photo of the ${c.name}`; cap.textContent = ph.credit || ''; fig.append(im, cap); fv.append(fig); } b.setAttribute('aria-pressed', !!fig); };
  });
  requestAnimationFrame(() => setTimeout(async () => {
    try {
      const { mount } = await import('../viewer.js'); if (my !== token || !dlg.open) return;
      const m = await mount(fv, kind, id, { burn: kind === 'rockets' }); if (!m) return; if (my !== token || !dlg.open) { m.destroy(); return; } v3 = m;
    } catch (e) { console.warn('3D view unavailable:', e.message); msg.textContent = ''; return; }
    msg.textContent = 'Drag to turn, pinch or scroll to zoom'; fv.addEventListener('grab', () => { msg.style.opacity = 0; }, { once: true }); setTimeout(() => { msg.style.opacity = 0; }, 5000);
    const { L: ln, S, H } = v3.dims; $('#dims', dlg).innerHTML = kind === 'rockets' ? `Height ${text(c.stats.height, 'm')}<br>Width ${text(Math.round(Math.max(S, H) * 10) / 10, 'm')}` : `Length ${text(c.info?.length ?? Math.round(ln * 10) / 10, 'm')}<br>Span ${text(c.info?.span ?? Math.round(S * 10) / 10, 'm')}`;
    $('#vc', dlg).hidden = false; const press = (b, on) => b.setAttribute('aria-pressed', on);
    if (v3.hasFire && !NO_BURNER.includes(id)) { $('#burnS', dlg).hidden = false; let on = kind === 'rockets'; const b = $('[data-b]', dlg); press(b, on); b.onclick = () => { on = !on; v3.engines(on); press(b, on); }; }
    $$('[data-l]', dlg).forEach((b) => { b.onclick = () => { v3.blueprint(b.dataset.l === 'bp'); $$('[data-l]', dlg).forEach((q) => press(q, q === b)); }; });
    $$('[data-v]', dlg).forEach((b) => { b.onclick = () => { v3.view(b.dataset.v); $$('[data-v]', dlg).forEach((q) => press(q, q === b)); }; });
  }, 60));
  return true;
}
export function closeDetail() { token++; v3?.destroy(); v3 = null; }
