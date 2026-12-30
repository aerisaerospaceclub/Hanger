// Shared data access, units and card rendering.
import { JETS, JET_STATS } from './data/jets.js';
import { ROCKETS, ROCKET_STATS } from './data/rockets.js';
import { MUSEUM } from './data/museum.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const store = { get(k, d) { try { const v = localStorage.getItem('hangar-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('hangar-' + k, JSON.stringify(v)); } catch { /* storage blocked: carry on without it */ } } };

export const COUNTRY = { USA: 'United States', RUS: 'Russia', USSR: 'Soviet Union', EU: 'Europe (several nations)', FRA: 'France', UK: 'United Kingdom', GER: 'Germany', SWE: 'Sweden', CHN: 'China', IND: 'India', JPN: 'Japan', NZL: 'New Zealand', CAN: 'Canada', ITA: 'Italy', UKR: 'Ukraine' };
export const countryName = (c) => c.split('/').map((k) => COUNTRY[k] || k).join(' / ');
const BEST = { speed: 'Fastest jet in the deck', range: 'Flies farthest', ceiling: 'Flies highest', weight: 'Heaviest jet', height: 'Tallest rocket', mass: 'Heaviest rocket', payload: 'Lifts the most to orbit' };
const make = (key, label, one, cards, stats) => {
  const rank = {}, scale = {}, best = {};
  for (const s of stats) {
    const v = cards.filter((c) => c.stats[s.key] > 0).map((c) => c.stats[s.key]), hi = Math.max(...v), lo = Math.min(...v);
    // Bars: log scale where values span orders of magnitude, so small machines still show.
    scale[s.key] = (x) => (x == null || x <= 0 ? 0 : s.log ? Math.max(.04, Math.log(x / (lo * .6)) / Math.log(hi / (lo * .6))) : Math.max(.04, (x - lo * .4) / (hi - lo * .4)));
    rank[s.key] = Object.fromEntries(cards.map((c) => [c.id, c.stats[s.key] > 0 ? v.filter((x) => x > c.stats[s.key]).length + 1 : null]));
    const top = cards.find((c) => c.stats[s.key] === hi); best[top.id] ||= s.key === 'thrust' ? (key === 'jets' ? 'Most thrust of any jet here' : 'Most powerful rocket') : BEST[s.key];
  }
  return { key, label, one, cards, stats, rank, scale, best };
};
export const DECKS = {
  jets: make('jets', 'Jets', 'jet', JETS, JET_STATS),
  rockets: make('rockets', 'Rockets', 'rocket', ROCKETS, ROCKET_STATS),
  museum: { key: 'museum', label: 'Museum', one: 'piece', cards: MUSEUM, stats: null },
};
export const ALL = Object.values(DECKS).flatMap((d) => d.cards.map((c) => ({ kind: d.key, card: c })));
export const find = (kind, id) => DECKS[kind]?.cards.find((c) => c.id === id);
export const img = (id) => `img/cards/${id}.webp`;

// ---------------------------------------------------------------- units
let imp = store.get('units', 'metric') === 'imperial';
export const isImperial = () => imp;
export const setImperial = (v) => { imp = v; store.set('units', v ? 'imperial' : 'metric'); };
const CONV = { 'km/h': ['mph', .621371], km: ['mi', .621371], m: ['ft', 3.28084], kN: ['lbf', 224.809], kg: ['lb', 2.20462], t: ['short tons', 1.10231] };
const num = (v) => (v >= 1000 ? Math.round(v).toLocaleString('en-US') : String(Math.round(v * 10) / 10));
const tidy = (v) => (v >= 10000 ? Math.round(v / 100) * 100 : v >= 1000 ? Math.round(v / 10) * 10 : v);
export const unit = (u) => (imp && CONV[u] ? CONV[u][0] : u);
/** A stat value in the chosen units: [number text, unit]. */
export const val = (v, u) => (v == null ? ['no figure', ''] : u === 'kg' && !imp && v >= 100000 ? [num(v / 1000), 't'] : [num(imp && CONV[u] ? tidy(v * CONV[u][1]) : v), unit(u)]);
export const text = (v, u) => val(v, u).join(' ').trim();
/** Convert measurements inside a short spec string, e.g. "3.7 m core". */
export const spec = (s) => (!imp ? String(s) : String(s).replace(/(\d[\d,]*(?:\.\d+)?)\s?(km\/h|km|m|kN|kg|t)\b(?!\/)/g, (_, n, u) => `${num(tidy(+n.replace(/,/g, '') * CONV[u][1]))} ${CONV[u][0]}`));

// ---------------------------------------------------------------- pieces
export function statRow(d, card, s, { tag = 'div', cls = '', attr = '', rank = true } = {}) {
  const v = card.stats[s.key], [n, u] = val(v, s.unit), r = d.rank[s.key][card.id];
  return `<${tag} class="st ${cls}" ${attr}><span class="l">${esc(s.label)}</span><span class="bar"><i style="width:${Math.round(d.scale[s.key](v) * 100)}%"></i></span><span class="v">${v === 0 ? 'none' : `${n} <small>${u}</small>`}</span>${rank ? `<span class="rk${r === 1 ? ' one' : ''}"${r ? ` title="Number ${r} of ${d.cards.length} in this deck"` : ''}>${r ? '#' + r : ''}</span>` : ''}</${tag}>`;
}
export const statRows = (d, card, o) => d.stats.map((s) => statRow(d, card, s, typeof o === 'function' ? o(s) : o)).join('');

export function cardHTML(kind, card, { picked = false, link = true, rows, foot = true, eager = false, h = 'h2' } = {}) {
  const d = DECKS[kind], gold = kind === 'museum';
  const hit = link ? `<a class="hit" href="#${kind}-${card.id}" aria-label="${esc(card.name)}: open the full card"></a>` : '';
  const art = `<div class="stage"><i class="tube"></i><img src="${img(card.id)}" alt="" width="1200" height="860" ${eager ? '' : 'loading="lazy"'} decoding="async">${!gold && d.best[card.id] ? `<span class="best">${d.best[card.id]}</span>` : ''}</div>`;
  const top = `<div class="c-top"><${h}>${esc(card.name)}</${h}><span class="cc" title="${esc(countryName(card.country))}">${esc(card.country)}</span><p>${esc(gold ? `${card.type}, ${card.year}` : card.role)}</p></div>`;
  if (gold) return `<article class="card gold" data-id="${card.id}">${hit}${top}${art}<p class="headline">${esc(card.headline)}</p><div class="c-foot"><span class="rar">${esc(card.rarity)}</span></div><i class="led"><b></b></i></article>`;
  return `<article class="card" data-id="${card.id}"${kind === 'rockets' ? ' style="--h:290"' : ''}>${hit}${top}${art}<div class="stats">${rows || statRows(d, card)}</div>${foot ? `<div class="c-foot"><span>First flew ${card.year}<br>${esc(card.status)}</span><button type="button" class="pick" data-pick="${card.id}" aria-pressed="${picked}" aria-label="${picked ? 'Remove' : 'Add'} ${esc(card.name)} ${picked ? 'from' : 'to'} compare">${picked ? 'Picked' : 'Compare'}</button></div>` : '<div style="height:16px"></div>'}<i class="led"><b></b></i></article>`;
}

/** Cards lean toward the pointer and catch the light. Mouse only. */
export function tilt(root) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let cur = null, raf = 0;
  const reset = (c) => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); };
  root.addEventListener('pointermove', (e) => {
    const c = e.target.closest('.card:not(.back)'); if (cur && cur !== c) reset(cur); cur = c; if (!c) return;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--ry', `${(x - .5) * 11}deg`); c.style.setProperty('--rx', `${(.5 - y) * 8}deg`); c.style.setProperty('--mx', `${x * 100}%`); c.style.setProperty('--my', `${y * 100}%`); });
  });
  root.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); if (cur) reset(cur); cur = null; });
}
export function toast(msg, host = document.body) { $('.toast')?.remove(); const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; host.append(t); setTimeout(() => t.remove(), 2200); }
export const picks = { jets: [], rockets: [] };
export const shuffle = (a, rnd = Math.random) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
