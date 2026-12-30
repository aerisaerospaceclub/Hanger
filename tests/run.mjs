// npm test: checks the cards, the 3D models and the game rules. No dependencies.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { JETS, JET_STATS } from '../js/data/jets.js';
import { ROCKETS, ROCKET_STATS } from '../js/data/rockets.js';
import { MUSEUM } from '../js/data/museum.js';
import { SIZES } from '../js/data/sizes.js';
import { JET_MODELS } from '../js/models/jets.js';
import { ROCKET_MODELS } from '../js/models/rockets.js';
import { MUSEUM_MODELS } from '../js/models/museum.js';
import { cpuPick, newGame, newQuiz, play } from '../js/battle.js';

let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const root = new URL('../', import.meta.url), file = (p) => existsSync(new URL(p, root)), ids = new Set();

for (const [deck, stats, models] of [[JETS, JET_STATS, JET_MODELS], [ROCKETS, ROCKET_STATS, ROCKET_MODELS], [MUSEUM, null, MUSEUM_MODELS]]) for (const c of deck) {
  ok(/^[a-z0-9]+$/.test(c.id) && !ids.has(c.id), `id "${c.id}" is unique and link-safe`); ids.add(c.id);
  for (const k of ['name', 'maker', 'country', 'year', 'src']) ok(c[k], `${c.id}.${k} is filled in`);
  ok(c.year > 1900 && c.year <= new Date().getFullYear(), `${c.id}.year makes sense`); ok(/^https:\/\//.test(c.src), `${c.id}.src is a link`);
  if (stats) { ok(c.fact && c.note && c.role && c.status, `${c.id} has a fact, note, role and status`); for (const s of stats) { const v = c.stats[s.key]; ok(v === null || (Number.isFinite(v) && v >= 0), `${c.id}.${s.key} is a number or null`); } }
  else ok(c.headline && c.story && c.why && c.fate && c.rarity && c.specs.length > 2, `${c.id} has its whole story`);
  ok(file(`img/cards/${c.id}.webp`), `${c.id} has a card picture`); ok(file(`img/scale/${c.id}.webp`), `${c.id} has a scale picture`);
  const g = models[c.id]?.().build(); ok(g, `${c.id} has a 3D model`); if (!g) continue;
  ok(g.parts.every((p) => p.position.every(Number.isFinite) && p.normal.every(Number.isFinite)), `${c.id} model has no broken points`);
  const L = g.box[1][0] - g.box[0][0], S = g.box[1][2] - g.box[0][2], near = (a, b, t) => Math.abs(a - b) / b < t;
  if (deck === JETS) { ok(near(L, c.info.length, .09), `${c.id} model length ${L.toFixed(1)} matches ${c.info.length} m`); ok(near(S, c.info.span, .1), `${c.id} model span ${S.toFixed(1)} matches ${c.info.span} m`); }
  if (deck === ROCKETS) ok(near(L, c.stats.height, .05), `${c.id} model height ${L.toFixed(1)} matches ${c.stats.height} m`);
  ok(SIZES[c.id] && Math.abs(SIZES[c.id][0] - L) < .02, `${c.id} is up to date in sizes.js (run tools/sizes.mjs)`);
}
for (const d of ['cards', 'scale']) for (const f of readdirSync(new URL(`img/${d}/`, root))) ok(ids.has(f.replace('.webp', '')), `img/${d}/${f} belongs to a card`);

const photos = JSON.parse(readFileSync(new URL('img/photos/manifest.json', root), 'utf8')); for (const [id, p] of Object.entries(photos)) ok(ids.has(id) && p.credit && file(`img/photos/${p.file}`), `photo for ${id} has a card, a credit and a file`);

// battle: no card is ever lost or copied, and every game ends
const scale = Object.fromEntries(JET_STATS.map((s) => [s.key, (v) => v / 1e6]));
for (let i = 0; i < 300; i++) {
  const g = newGame(JETS, 12); let k = 0;
  while (!g.over && k++ < 99) { const who = g.turn, c = who === 'you' ? g.you[0] : g.cpu[0], r = play(g, cpuPick(c, JET_STATS, scale, i % 2 ? 'ace' : 'cadet')); if (r.res === 'tie' && g.turn !== who) ok(false, 'a tie keeps the turn'); }
  if (new Set([...g.you, ...g.cpu]).size !== 12 || !g.over || g.round > g.max) { ok(false, 'battle keeps all 12 cards and ends'); break; }
}
ok(true, 'battles'); const t = newGame([{ id: 'a', stats: { x: 5 } }, { id: 'b', stats: { x: null } }], 2, { rnd: () => .99 }); ok(play(t, 'x').res !== 'tie' && t.over, 'a missing figure loses');
const pool = [...JETS.map((card) => ({ kind: 'jets', card })), ...MUSEUM.map((card) => ({ kind: 'museum', card }))];
for (const q of newQuiz(pool, 10)) ok(q.options.length === 4 && new Set(q.options).size === 4 && q.options.includes(q.card), 'quiz question has four different options, one right');

// everything the page asks for exists
const html = readFileSync(new URL('index.html', root), 'utf8'); for (const m of html.matchAll(/(?:src|href|content)="((?:img|css|js|fonts)\/[^"]+|manifest\.webmanifest)"/g)) ok(file(m[1]), `index.html needs ${m[1]}`);
const sw = readFileSync(new URL('sw.js', root), 'utf8'); for (const m of sw.matchAll(/'((?:img|css|js|fonts|vendor)\/[^']+)'/g)) ok(file(m[1]), `sw.js needs ${m[1]}`);
console.log(`${n - bad} of ${n} checks passed (${ids.size} cards)`); process.exit(bad ? 1 : 0);
