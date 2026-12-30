// Battle (top-trumps against the computer) and the silhouette quiz.
import { $, $$, ALL, DECKS, cardHTML, esc, img, statRows, store, text } from '../ui.js';
import { cpuPick, newGame, newQuiz, play as round } from '../battle.js';

export function play(view, mode, deck) {
  const quiz = mode === 'quiz', kind = mode === 'rockets' || deck === 'rockets' ? 'rockets' : 'jets';
  view.innerHTML = `<div class="intro"><h1>${quiz ? 'Name that silhouette' : 'Battle'}</h1><p>${quiz ? 'Ten shadows from across the hangar. Keys 1 to 4 work too.' : 'Pick your card’s best stat. The higher number takes both cards, and the winner picks next.'}</p></div>
    <div class="tools"><div class="seg" role="group" aria-label="Game"><a href="#play-jets" aria-current="${!quiz && kind === 'jets'}">Jet battle</a><a href="#play-rockets" aria-current="${!quiz && kind === 'rockets'}">Rocket battle</a><a href="#play-quiz" aria-current="${quiz}">Silhouettes</a></div>${quiz ? '' : `<label>Opponent<select id="lv"><option value="cadet">Cadet (guesses)</option><option value="ace">Ace (plays its best)</option></select></label>`}</div><div id="bt"></div>`;
  return quiz ? runQuiz($('#bt')) : runBattle($('#bt'), kind);
}

function runBattle(bt, kind) {
  const d = DECKS[kind], lv = $('#lv'); lv.value = store.get('level', 'cadet'); let g, key;
  const rec = () => store.get('battle', { w: 0, l: 0 }), pips = (n) => `<div class="pips" aria-hidden="true">${Array.from({ length: g.size }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</div>`;
  const hud = (done) => `<div class="hud"><div>You: ${g.you.length} cards${pips(g.you.length)}</div><span>${`Round ${done ? g.round : g.round + 1} of ${g.max}`}</span><div class="cpu" style="text-align:right">Computer: ${g.cpu.length} cards${pips(g.cpu.length)}</div></div>`;
  const back = '<div class="card back" role="img" aria-label="Computer’s card, face down"><img src="img/aeris-mark-orbit-white.png" alt=""></div>', lab = (k) => d.stats.find((s) => s.key === k);
  const start = () => { g = newGame(d.cards, 12); turn(); };
  const turn = () => {
    const you = g.you[0], mine = g.turn === 'you'; if (!mine) key = cpuPick(g.cpu[0], d.stats, d.scale, lv.value);
    bt.innerHTML = `${hud()}<div class="say" role="status"><span>${mine ? '<b>Your turn.</b> Pick a stat on your card.' : `<b>The computer plays ${esc(lab(key).label.toLowerCase())}.</b> You have ${text(you.stats[key], lab(key).unit)}.`}</span>${mine ? '' : '<button type="button" class="btn" id="go">Reveal its card</button>'}</div>
      <div class="arena"><div class="flip in">${cardHTML(kind, you, { link: false, foot: false, eager: true, rows: statRows(d, you, (s) => (mine ? { tag: 'button', attr: `type="button" data-k="${s.key}"` } : { cls: s.key === key ? 'on' : '' })) })}</div><div class="flip">${back}</div></div>`;
    if (mine) $$('[data-k]', bt).forEach((b) => { b.onclick = () => show(b.dataset.k); }); else { $('#go').onclick = () => show(key); $('#go').focus({ preventScroll: true }); }
  };
  const show = (k) => {
    const r = round(g, k), s = lab(k), face = (c, w) => cardHTML(kind, c, { link: false, foot: false, eager: true, rows: statRows(d, c, (x) => ({ cls: x.key === k ? `on${w ? ' w' : ''}` : '' })) }), A = `${esc(r.a.name)}, ${text(r.a.stats[k], s.unit)}`, B = `${esc(r.b.name)}, ${text(r.b.stats[k], s.unit)}`;
    bt.innerHTML = `${hud(true)}<div class="say" role="status"><span><b>${r.res === 'you' ? 'You take both cards.' : r.res === 'cpu' ? 'The computer takes both cards.' : 'A tie. Both cards go back.'}</b> ${esc(s.label)}: ${A} against ${B}.</span><button type="button" class="btn" id="nx">${g.over ? 'See the result' : 'Next round'}</button></div>
      <div class="arena"><div class="flip ${r.res === 'you' ? 'won' : r.res === 'cpu' ? 'lost' : ''}">${face(r.a, r.res === 'you')}</div><div class="flip in ${r.res === 'cpu' ? 'won' : r.res === 'you' ? 'lost' : ''}">${face(r.b, r.res === 'cpu')}</div></div>`;
    $('#nx').onclick = g.over ? end : turn; $('#nx').focus({ preventScroll: true });
  };
  const end = () => {
    const y = g.you.length, c = g.cpu.length, q = rec(); if (y > c) q.w++; else if (c > y) q.l++; store.set('battle', q);
    bt.innerHTML = `${hud(true)}<div class="say" role="status"><span><b>${y > c ? 'You win the hangar.' : c > y ? 'The computer wins this one.' : 'Dead level.'}</b> ${y} cards to ${c} after ${g.round} rounds. Your record on this device: ${q.w} won, ${q.l} lost.</span><button type="button" class="btn" id="again">Deal again</button></div><div class="arena one"><div class="flip in">${cardHTML(kind, (y >= c ? g.you : g.cpu)[0], { foot: false, eager: true })}</div></div>`; $('#again').onclick = start; $('#again').focus({ preventScroll: true });
  };
  lv.onchange = () => { store.set('level', lv.value); start(); }; start();
}

function runQuiz(bt) {
  let Q, i, score, done; const N = 10;
  const start = () => { Q = newQuiz(ALL, N); i = score = 0; ask(); };
  const ask = () => {
    const q = Q[i]; done = false;
    bt.innerHTML = `<div class="quiz"><div class="hud"><span>${i + 1} of ${N}</span><span>${score} right</span></div><div class="qz" id="qz"><img src="${img(q.card.id)}" alt="Silhouette to identify"></div><div class="opts">${q.options.map((o) => `<button type="button" data-id="${o.id}">${esc(o.name)}</button>`).join('')}</div><div class="qa" id="qa" role="status"></div></div>`;
    $$('.opts button', bt).forEach((b) => { b.onclick = () => answer(b); });
  };
  const answer = (b) => {
    if (done) return; done = true; const q = Q[i], ok = b.dataset.id === q.card.id; if (ok) score++; $('#qz').classList.add('show');
    $$('.opts button', bt).forEach((x) => { x.disabled = true; if (x.dataset.id === q.card.id) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
    $('#qa').innerHTML = `<p>${ok ? 'Right.' : `It was the ${esc(q.card.name)}.`} ${esc(q.card.fact || q.card.headline)}</p><div class="row" style="margin-top:12px"><button type="button" class="btn" id="nq">${i + 1 < N ? 'Next shadow' : 'See your score'}</button></div>`;
    $('#nq').onclick = () => { if (++i < N) ask(); else end(); }; $('#nq').focus({ preventScroll: true });
  };
  const end = () => { const best = Math.max(score, store.get('quiz', 0)); store.set('quiz', best); bt.innerHTML = `<div class="quiz"><div class="say" role="status"><span><b>${score} out of ${N}.</b> ${score === N ? 'Perfect. You could run air defence.' : score > 6 ? 'Sharp eyes.' : 'The decks are open if you want to study.'} Best on this device: ${best}.</span><button type="button" class="btn" id="again">Play again</button></div></div>`; $('#again').onclick = start; };
  const key = (e) => { const n = +e.key; if (n >= 1 && n <= 4 && !done && !e.target.closest('input, select, dialog')) $$('.opts button', bt)[n - 1]?.click(); };
  addEventListener('keydown', key); start(); return () => removeEventListener('keydown', key);
}
