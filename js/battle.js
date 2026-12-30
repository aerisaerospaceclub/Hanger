// Rules for the two games. No page code here, so tests can run it directly.
const mix = (a, rnd) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const val = (c, k) => (c.stats[k] == null ? -1 : c.stats[k]);

/** Deal `size` cards, half each. The game ends when a side runs out, or after `max` rounds. */
export function newGame(cards, size = 12, { rnd = Math.random, max = 24 } = {}) {
  const deck = mix(cards, rnd).slice(0, size), half = size / 2;
  return { you: deck.slice(0, half), cpu: deck.slice(half), size, max, round: 0, turn: 'you', over: false, last: null, won: 0 };
}
/** The computer's choice. ace: its strongest stat compared with the whole deck. cadet: any stat it has. */
export function cpuPick(card, stats, scale, level = 'ace', rnd = Math.random) {
  const has = stats.filter((s) => card.stats[s.key] > 0);
  if (level === 'cadet') return has[Math.floor(rnd() * has.length)].key;
  return has.reduce((b, s) => (scale[s.key](card.stats[s.key]) > scale[b.key](card.stats[b.key]) ? s : b)).key;
}
/** Play one round on a stat. Higher wins both cards; a tie sends each card back. The winner picks next. */
export function play(g, key) {
  const a = g.you.shift(), b = g.cpu.shift(), av = val(a, key), bv = val(b, key);
  const res = av > bv ? 'you' : bv > av ? 'cpu' : 'tie';
  if (res === 'you') { g.you.push(a, b); g.won++; } else if (res === 'cpu') g.cpu.push(b, a); else { g.you.push(a); g.cpu.push(b); }
  if (res !== 'tie') g.turn = res;
  g.round++; g.last = { a, b, key, res }; g.over = !g.you.length || !g.cpu.length || g.round >= g.max;
  return g.last;
}
/** Silhouette quiz: `n` questions, each with one right answer and three from the same deck. */
export function newQuiz(pool, n = 10, rnd = Math.random) {
  return mix(pool, rnd).slice(0, n).map((q) => ({ ...q, options: mix([q, ...mix(pool.filter((p) => p.kind === q.kind && p.card.id !== q.card.id), rnd).slice(0, 3)], rnd).map((p) => p.card) }));
}
