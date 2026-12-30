// Jets and Rockets: the browsable decks.
import { $, $$, esc, DECKS, cardHTML, countryName, COUNTRY, picks, tilt, store } from '../ui.js';
const ERAS = [['1940s and 1950s', 0, 1960], ['1960s and 1970s', 1960, 1980], ['1980s and 1990s', 1980, 2000], ['2000 onward', 2000, 9999]];
const TEXT = { jets: 'From the first jet fighter to today’s stealth aircraft. The number beside each stat is its rank in the deck.', rockets: 'From the V-2 to Starship. Every engine, booster and fin is modelled, and the flame colour follows the real fuel.' };
const mem = {};

export function deck(view, kind) {
  const d = DECKS[kind], f = (mem[kind] ||= { q: '', c: '', e: '', s: '' });
  const codes = [...new Set(d.cards.flatMap((c) => c.country.split('/')))].sort((a, b) => COUNTRY[a].localeCompare(COUNTRY[b]));
  view.innerHTML = `<div class="intro"><h1>${d.label}</h1><p>${TEXT[kind]}</p></div>
    <form class="tools" role="search" onsubmit="return false"><label class="s">Search<input type="search" id="q" placeholder="Name, maker or role" value="${esc(f.q)}" autocomplete="off"></label>
      <label>Country<select id="fc"><option value="">All</option>${codes.map((c) => `<option value="${c}">${esc(COUNTRY[c])}</option>`).join('')}</select></label>
      <label>Era<select id="fe"><option value="">All</option>${ERAS.map((e, i) => `<option value="${i}">${e[0]}</option>`).join('')}</select></label>
      <label>Sort<select id="fs"><option value="">Deck order</option><option value="new">Newest first</option><option value="old">Oldest first</option>${d.stats.map((s) => `<option value="${s.key}">${esc(s.label)}</option>`).join('')}</select></label>
      <span class="sp"></span><span class="cnt" id="cnt" role="status"></span></form><div class="grid" id="grid"></div>
    <div class="pickbar" id="bar"><span id="barT"></span><a class="btn sm" id="barGo">Compare</a><button type="button" class="btn ghost sm" id="barX" style="color:#fff;border-color:#6c3fa3">Clear</button></div>`;
  $('#fc').value = f.c; $('#fe').value = f.e; $('#fs').value = f.s;
  const P = picks[kind], bar = () => {
    const n = P.map((id) => d.cards.find((c) => c.id === id).name); $('#bar').classList.toggle('on', n.length > 0);
    $('#barT').textContent = n.length === 1 ? `${n[0]}. Pick one more.` : n.join(' and '); const go = $('#barGo'); go.style.display = n.length === 2 ? '' : 'none'; if (n.length === 2) go.href = `#compare-${kind}-${P[0]}-${P[1]}`;
    $$('.pick', view).forEach((b) => { const on = P.includes(b.dataset.pick); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Picked' : 'Compare'; });
  };
  const draw = () => {
    Object.assign(f, { q: $('#q').value, c: $('#fc').value, e: $('#fe').value, s: $('#fs').value });
    const q = f.q.trim().toLowerCase(), e = f.e === '' ? null : ERAS[f.e];
    let l = d.cards.filter((c) => (!f.c || c.country.split('/').includes(f.c)) && (!e || (c.year >= e[1] && c.year < e[2])) && (!q || [c.name, c.maker, c.role, countryName(c.country)].join(' ').toLowerCase().includes(q)));
    if (f.s === 'new') l = l.slice().sort((a, b) => b.year - a.year); else if (f.s === 'old') l = l.slice().sort((a, b) => a.year - b.year); else if (f.s) l = l.slice().sort((a, b) => (b.stats[f.s] ?? -1) - (a.stats[f.s] ?? -1));
    $('#grid').innerHTML = l.map((c, i) => cardHTML(kind, c, { picked: P.includes(c.id), eager: i < 4 })).join('') || `<p class="empty">Nothing in the deck matches. <button type="button" class="btn ghost sm" id="clr">Clear the filters</button></p>`;
    $('#cnt').textContent = `${l.length} of ${d.cards.length}`; if ($('#clr')) $('#clr').onclick = () => { ['q', 'fc', 'fe', 'fs'].forEach((i) => { $('#' + i).value = ''; }); draw(); }; bar();
  };
  ['q', 'fc', 'fe', 'fs'].forEach((i) => $('#' + i).addEventListener('input', draw));
  $('#grid').addEventListener('click', (ev) => { const b = ev.target.closest('[data-pick]'); if (!b) return; const i = P.indexOf(b.dataset.pick); if (i >= 0) P.splice(i, 1); else { P.push(b.dataset.pick); if (P.length > 2) P.shift(); } bar(); });
  $('#barX').onclick = () => { P.length = 0; bar(); };
  tilt($('#grid')); draw();
}
