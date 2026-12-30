// Rocket models. Heights are metres above the engine exit plane; the kit stores them nose-first (x = L - height).
import { Model, bands } from './kit.js';

const TAU = Math.PI * 2;
/** Stage-by-stage rocket builder on top of the kit. */
class Rocket {
  constructor(L, panel = 6, fuel = 'rp1') { this.L = L; this.M = new Model({ panel, rocket: 1 }); this.M.fuel = fuel; }
  /** Cylinder or cone from height h0 to h1. */
  s(h0, h1, r0, r1 = r0, c = '#eceaf0', { m = 'skin', y = 0, z = 0, seg = 56, base } = {}) { this.M.lathe({ rows: [[this.L - h1, r1], [this.L - h0, r0]], at: [0, y, z], c, m, seg, rear: base ? 'flat' : undefined }); return this; }
  /** Curved nose from h0 to h1. k: fullness (higher is blunter); tip: end radius. */
  nose(h0, h1, r, c = '#eceaf0', { m = 'skin', y = 0, z = 0, k = .6, tip = .02, seg = 56 } = {}) { const n = 16, H = h1 - h0, rows = []; for (let i = 0; i <= n; i++) { const t = i / n; rows.push([this.L - h1 + H * t, Math.max(tip * r, r * (Math.sin(Math.acos(1 - t)) ** (k * 1.25)))]); } this.M.lathe({ rows, at: [0, y, z], c, m, seg }); return this; }
  ring(n, R, a0 = 0) { return Array.from({ length: n }, (_, i) => { const a = a0 + i / n * TAU; return [R * Math.sin(a), R * Math.cos(a), a]; }); }
  /** Engine bells: list of [y, z], exit at height h. */
  eng(list, r, l, h = 0, o = {}) { for (const [y, z] of list) this.M.bell({ at: [this.L - h - l, y, z], r, l, ...o }); return this; }
  fin(a, R, h0, h1, span, { sweep = .5, tipc = .5, c = '#dcdae2', t = .06, m = 'skin' } = {}) { const X = (h) => this.L - h, H = h1 - h0; this.M.surf({ le: [[0, X(h1)], [span, X(h1) + H * sweep]], te: [[0, X(h0)], [span, X(h1) + H * sweep + H * tipc]], at: [0, R * Math.sin(a), R * Math.cos(a)], ang: a * 180 / Math.PI, mirror: false, t, c, m, n: 8 }); return this; }
  /** Raised fairing or raceway running up the side. */
  duct(a, R, h0, h1, w = .2, c = '#cfccd6', m = 'skin') { this.M.body({ st: [[this.L - h1, w * .3, w * .3], [this.L - h1 + w * 3, w, w], [this.L - h0, w, w]], at: [0, R * Math.sin(a), R * Math.cos(a)], c, m, seg: 14, step: 99 }); return this; }
  band(h, r, c, w = .25, o) { return this.s(h - w / 2, h + w / 2, r * 1.004, r * 1.004, c, o); }
  /** Launch escape tower standing on height h. */
  tower(h, r, l, c = '#e6e4ec') { const M = this.M, X = (q) => this.L - q; for (const a of [0, 1, 2, 3].map((i) => i * TAU / 4 + .78)) M.strut([X(h), r * .8 * Math.sin(a), r * .8 * Math.cos(a)], [X(h + l * .38), r * .3 * Math.sin(a), r * .3 * Math.cos(a)], r * .07, { c: '#b9b6c0' }); this.s(h + l * .36, h + l * .9, r * .36, r * .36, c, { seg: 24, base: true }); this.nose(h + l * .9, h + l, r * .36, c, { k: .8, seg: 24 }); return this; }
  legs(n, R, h0, h1, a0, c, w = .5) { for (const [y, z] of this.ring(n, R, a0)) this.M.body({ st: [[this.L - h1, w * .3, w * .3], [this.L - h1 + w * 2, w * .7, w * .7], [this.L - h0 - w, w, w], [this.L - h0, w * .8, w * .8]], at: [0, y, z], c, seg: 18, step: 99, rear: 'flat' }); return this; }
}
const quad = (a, b, n = 8, ph = 0, cy = 0, cz = 0) => (x, y, z) => (Math.floor(((Math.atan2(y - cy, z - cz) + Math.PI + ph) / TAU) * n + 1e-6) % 2 ? a : b);
const W = '#e9e7ee', K = '#1a191f', OR = '#c0692c', ST = '#b9b8bf', GN = '#6f7a6c';

export const ROCKET_MODELS = {
  saturnv() { const R = new Rocket(110.6, 12, 'rp1'), q = (p = 0) => quad(K, W, 8, p), a = 5.05, b = 3.3;
    R.s(3, 12, a, a, q()); R.s(12, 23.5, a, a, W); R.s(23.5, 36, a, a, W); R.s(36, 42, a, a, q(.39)); R.s(42, 47.6, a, a, q()); R.s(47.6, 66.5, a, a, W); R.s(66.5, 72, a, b, W); R.s(72, 75.2, b, b, q()); R.s(75.2, 84.6, b, b, W); R.s(84.6, 85.6, b, b, K);
    R.s(85.6, 94.2, b, 1.95, W); R.s(94.2, 98.4, 1.95, 1.95, '#c9c6d0', { m: 'metal' }); R.s(98.4, 101.8, 1.95, .5, W); R.tower(100.6, 1.0, 10);
    for (const h of [21, 24, 48, 66.3]) R.band(h, a, '#9d9aa6', .22);
    R.s(2.6, 3.1, 4.7, a, '#6d6a72', { base: true }); const p = 3.05; R.eng([[0, 0], [p, p], [p, -p], [-p, p], [-p, -p]], 1.85, 4.5, -1.6);
    for (const [y, z, g] of R.ring(4, 1, .785)) { R.M.body({ st: [[R.L - 8.8, .1, .1], [R.L - 5.5, 1.3, 1.3], [R.L - 1.2, 2.05, 2.05]], at: [0, y * 4.35, z * 4.35], c: W, linear: true }); R.fin(g, 6, .8, 6.4, 2.7, { sweep: .6, tipc: .35, c: ST }); }
    return R.M; },

  saturn1b() { const R = new Rocket(68.3, 9), b = 3.3, L8 = R.ring(8, 2.35, .39);
    R.s(3.2, 21, 1.33, 1.33, W, { seg: 32 }); L8.forEach(([y, z], i) => R.s(3.2, 21, .89, .89, i % 2 ? K : W, { y, z, seg: 28 }));
    R.s(1.6, 3.4, 3.2, 3.2, ST, { base: true }); R.s(20.4, 24.4, 3.25, b, W); R.s(24.4, 29.5, b, b, quad(K, W, 8)); R.s(29.5, 42, b, b, W); R.s(42, 43, b, b, K);
    R.s(43, 51.6, b, 1.95, W); R.s(51.6, 56, 1.95, 1.95, '#c9c6d0', { m: 'metal' }); R.s(56, 59.3, 1.95, .5, W); R.tower(58.4, 1, 9.9);
    R.eng([...R.ring(4, 1.0, .785), ...R.ring(4, 2.5, 0)], .58, 1.9, 0); for (const [, , g] of R.ring(8, 1, 0)) R.fin(g, 3.1, 1.4, 6.6, 2.8, { sweep: .55, tipc: .4, c: W });
    return R.M; },

  falcon9() { return f9(new Rocket(70, 6)).M; },
  falconheavy() { const R = new Rocket(70, 6); f9(R); for (const s of [1, -1]) f9(R, 0, s * 3.95, true); return R.M; },

  starship() { const R = new Rocket(124.4, 9, 'ch4'), r = 4.5, S = '#c3c4cb', T = '#25242b';
    const st = (h0, h1) => { R.s(h0, h1, r, r, S, { m: 'metal' }); };
    st(1, 72); for (let h = 3; h < 72; h += 3.7) R.band(h, r, '#8f9098', .1, { m: 'metal' });
    R.s(72, 74.4, r, r, '#4c4b54', { m: 'metal' }); const half = (x, y, z) => (z > .4 ? T : S);
    R.M.lathe({ rows: [[R.L - 110.5, r], [R.L - 74.4, r]], c: half, m: 'tile', seg: 72 }); R.nose(110.5, 124.4, r, half, { m: 'tile', k: .78, seg: 72 });
    for (const [a, w, h] of [[-.1, 3.4, 13], [Math.PI + .1, 3.4, 13]]) { const g = a + Math.PI / 2; R.fin(g, r - .2, 75.6, 75.6 + h, w, { sweep: .42, tipc: .55, c: T, t: .05 }); R.fin(g, r - 1.5, 111.4, 119.4, w * .95, { sweep: .3, tipc: .55, c: T, t: .06 }); }
    for (const [y, z, g] of R.ring(3, r, .5)) for (let i = 0; i < 3; i++) R.fin(g, r, 66.5 + i * .9, 66.9 + i * .9, 3.2, { sweep: 0, tipc: 1, c: '#7d7e86', t: .4, m: 'metal' });
    for (const g of [.9, 2.3, 4.0, 5.4]) R.duct(g, r, 1, 24, .75, S, 'metal');
    R.s(.6, 1.1, 4.3, r, '#55545c', { base: true }); R.eng(R.ring(3, .95), .62, 2, -1); R.eng(R.ring(10, 2.35), .62, 2, -1); R.eng(R.ring(20, 3.85), .6, 2, -.9);
    return R.M; },

  sls() { const R = new Rocket(98.3, 9, 'h2'), r = 4.2;
    R.s(1.5, 62, r, r, OR, { m: 'foam' }); R.s(28, 33, r * 1.004, r * 1.004, '#a65a26', { m: 'foam' }); R.s(62, 65, r, r, OR, { m: 'foam' }); R.s(65, 73.5, r, 2.6, W); R.s(73.5, 79, 2.6, 2.6, OR, { m: 'foam' }); R.s(79, 81.2, 2.6, 2.6, W); R.s(81.2, 86.2, 2.6, 2.6, W); R.nose(86.2, 90.6, 2.6, W, { k: .7, tip: .2 }); R.s(90, 97, .46, .46, W, { seg: 24 }); R.nose(97, 98.3, .46, W, { seg: 24 });
    for (const s of [1, -1]) srb(R, 0, s * (r + 2.0), 54, 1.86, 4);
    R.s(.8, 1.6, 3.6, r, '#8a4a20', { base: true }); R.eng(R.ring(4, 2.6, .785), 1.2, 3.2, -1.4); R.duct(.6, r, 4, 60, .22, OR, 'foam'); R.duct(-.6, r, 4, 60, .22, OR, 'foam');
    return R.M; },

  shuttle() { const R = new Rocket(56.1, 7, 'h2'), r = 4.2;
    R.M.lathe({ rows: Array.from({ length: 10 }, (_, i) => { const t = i / 9; return [R.L - 9.2 + 3.2 * t, Math.max(.05, r * Math.sqrt(1 - t * t))]; }), c: OR, m: 'foam', seg: 56 });
    R.s(9.2, 42.5, r, r, OR, { m: 'foam' }); R.nose(42.5, 56, r, OR, { m: 'foam', k: .9 }); R.band(38, r, '#a65a26', 4, { m: 'foam' });
    for (const s of [1, -1]) srb(R, 0, s * (r + 1.95), 45.5, 1.86, 3);
    orbiter(R.M, { at: [R.L - 40.2, r + 2.15, 0] }); return R.M; },

  ariane5() { const R = new Rocket(53, 6, 'h2'), r = 2.7;
    R.s(3, 30.5, r, r, '#e4dfd6'); R.s(30.5, 33, r, r, K); R.s(33, 36.5, r, r, W); R.s(36.5, 44.5, r, r, W); R.nose(44.5, 53, r, W, { k: .75 });
    for (const s of [1, -1]) { const z = s * (r + 1.65); R.s(2.4, 28.6, 1.53, 1.53, W, { z, seg: 40 }); R.nose(28.6, 32.6, 1.53, W, { z, seg: 40 }); R.s(1.4, 2.6, 1.75, 1.6, '#cfccd6', { z, seg: 40, base: true }); R.eng([[0, z]], 1.45, 2.6, -1.2, { fuel: 'solid' }); for (const h of [6, 14, 22]) R.band(h, 1.53, '#8d8a96', .2, { z, seg: 40 }); }
    R.s(2.2, 3, 2.2, r, '#6d6a72', { base: true }); R.eng([[0, 0]], 1.05, 3, -.7); R.duct(1.57, r, 4, 30, .16);
    return R.M; },

  ariane6() { const R = new Rocket(62, 6, 'h2'), r = 2.7;
    R.s(2.4, 24, r, r, '#e4dfd6'); R.s(24, 27.2, r, r, K); R.s(27.2, 41.6, r, r, W); R.s(41.6, 52.6, r, r, W); R.nose(52.6, 62, r, W, { k: .75 }); R.band(41.6, r, '#9d9aa6', .2);
    for (const [y, z] of R.ring(4, r + 1.78, .785)) { R.s(1.4, 17.5, 1.7, 1.7, W, { y, z, seg: 40 }); R.nose(17.5, 21.8, 1.7, W, { y, z, seg: 40 }); R.s(.6, 1.6, 1.4, 1.7, '#8d8a96', { y, z, seg: 40, base: true }); R.eng([[y, z]], 1.0, 2.0, -1, { fuel: 'solid' }); }
    R.s(1.8, 2.4, 2.2, r, '#6d6a72', { base: true }); R.eng([[0, 0]], 1.05, 3, -.9); return R.M; },

  atlas5() { const R = new Rocket(58.3, 5), r = 1.9, B = '#a8793f';
    R.s(1.8, 32.5, r, r, B, { m: 'metal' }); R.s(32.5, 35, r, r, ST); R.s(35, 38, r, 2.7, W); R.s(38, 50.5, 2.7, 2.7, W); R.nose(50.5, 58.3, 2.7, W, { k: .72 });
    for (const g of [.6, 1.6, 2.6, 3.9, 5.3]) { const y = (r + .82) * Math.sin(g), z = (r + .82) * Math.cos(g); R.s(1.2, 17, .79, .79, W, { y, z, seg: 28 }); R.nose(17, 20, .79, W, { y: y - .15 * Math.sin(g), z: z - .15 * Math.cos(g), seg: 28 }); R.eng([[y, z]], .7, 1.5, -.4, { fuel: 'solid' }); }
    R.s(1, 1.9, 1.7, r, '#6d6a72', { base: true }); R.eng([[.75, 0], [-.75, 0]], .72, 1.9, -.6); R.duct(.1, r, 3, 32, .14, '#c79a5a'); return R.M; },

  deltaivh() { const R = new Rocket(72, 7, 'h2'), r = 2.55;
    const core = (z, top) => { R.s(2.6, 38, r, r, OR, { z, m: 'foam' }); R.s(1.6, 2.8, 2.2, r, W, { z, base: true }); R.eng([[0, z]], 1.22, 3.2, -1.4); if (!top) R.nose(38, 45.5, r, W, { z, k: .62 }); R.duct(1.57, 1, 0, .1, .01); };
    core(0, true); core(r * 2.08); core(-r * 2.08); R.s(38, 47.5, r, r, W); R.s(47.5, 52, r, r, OR, { m: 'foam' }); R.s(52, 64, r, r, W); R.nose(64, 72, r, W, { k: .75 }); R.band(52, r, '#6d6a72', .25); return R.M; },

  vulcan() { const R = new Rocket(63.3, 6, 'ch4'), r = 2.7;
    R.s(2, 13, r, r, '#b9824c', { m: 'metal' }); R.s(13, 20, r, r, (x, y, z) => (R.L - x < 13 + 5 * Math.abs(Math.sin(Math.atan2(y, z) * 2.5)) ? '#c33a2c' : W)); R.s(20, 34, r, r, W); R.s(34, 45, r, r, W); R.s(45, 55, r, r, W); R.nose(55, 63.3, r, W, { k: .75 }); R.band(34, r, '#9d9aa6'); R.band(45, r, '#9d9aa6');
    for (const g of [.5, 1.2, 3.64, 4.34]) { const y = (r + .84) * Math.sin(g), z = (r + .84) * Math.cos(g); R.s(1.2, 19, .81, .81, W, { y, z, seg: 28 }); R.nose(19, 21.9, .81, W, { y, z, seg: 28 }); R.eng([[y, z]], .75, 1.6, -.5, { fuel: 'solid' }); }
    R.s(1.2, 2, 2.3, r, '#6d6a72', { base: true }); R.eng([[1.15, 0], [-1.15, 0]], .92, 2.4, -.8); return R.M; },

  soyuz21a() { return soyuz(new Rocket(46.3, 4), { top: 'fairing' }); },
  vostok() { return soyuz(new Rocket(38.4, 4), { top: 'vostok' }); },

  protonm() { const R = new Rocket(58.2, 6, 'hyp'), r = 2.05;
    R.s(3, 21.2, r, r, W); for (const [y, z] of R.ring(6, 2.75, 0)) { R.s(2, 18.8, .8, .8, W, { y, z, seg: 28 }); R.nose(18.8, 20.4, .8, W, { y, z, seg: 28 }); R.s(1, 2, .95, .8, '#8d8a96', { y, z, seg: 28, base: true }); R.eng([[y, z]], .72, 1.9, -.5); }
    R.s(21.2, 23.5, r, r, '#6d6a72', { m: 'metal' }); R.s(23.5, 36.4, r, r, W); R.s(36.4, 41.5, r, r, W); R.band(36.4, r, '#6d6a72', .5); R.s(41.5, 43, r, 2.18, W); R.s(43, 52, 2.18, 2.18, W); R.nose(52, 58.2, 2.18, W, { k: .66 }); R.band(43, 2.18, '#7a86b8', .3); return R.M; },

  energia() { const R = new Rocket(58.7, 7, 'h2'), r = 3.88;
    R.s(3, 51, r, r, '#d8d6dc', { m: 'foam' }); R.nose(51, 58.7, r, '#d8d6dc', { m: 'foam', k: .75 }); R.s(20, 24, r * 1.003, r * 1.003, '#a9a6b2', { m: 'foam' }); R.s(1.8, 3, 3.4, r, '#6d6a72', { base: true }); R.eng(R.ring(4, 2.1, .785), 1.15, 3.2, -1.2);
    for (const [y, z] of [[-1.7, 5.45], [-1.7, -5.45], [3.0, 5.0], [3.0, -5.0]]) { const q = 1.95; R.s(2.4, 33.4, q, q, W, { y, z, seg: 40 }); R.nose(33.4, 38.4, q, W, { y, z, seg: 40 }); R.band(12, q, K, .5, { y, z, seg: 40 }); R.band(27, q, K, .5, { y, z, seg: 40 }); R.s(1.4, 2.4, 1.8, q, '#55525c', { y, z, seg: 40, base: true }); R.eng([[.62, .62], [.62, -.62], [-.62, .62], [-.62, -.62]].map(([a, b]) => [y + a, z + b]), .62, 2, -.7, { fuel: 'rp1' }); }
    orbiter(R.M, { at: [R.L - 45.5, r + 2.15, 0], buran: true }); return R.M; },

  n1() { const R = new Rocket(105, 11), G = '#8d918c', D = '#4b4e4c';
    R.s(2.5, 14, 8.2, 6.95, quad(D, G, 8)); R.s(14, 30, 6.95, 5.2, G); R.M.lathe({ rows: [[R.L - 2.6, 8.2], [R.L - .8, 8.5]], c: D, seg: 64, rear: 'flat' }); R.s(33, 41, 4.95, 4.1, quad(W, G, 8)); R.s(41, 53, 4.1, 3.45, G); R.s(56, 67, 3.25, 2.7, W); R.s(69.5, 78, 2.6, 2.95, W); R.s(78, 91, 2.95, 2.95, W); R.nose(91, 98, 2.95, W, { k: .7, tip: .22 }); R.s(97, 103.4, .42, .42, W, { seg: 22 }); R.nose(103.4, 105, .42, W, { seg: 22 });
    for (const [h0, h1, r0, r1, n] of [[29.8, 33.2, 5.1, 4.95, 18], [52.8, 56.2, 3.4, 3.25, 14], [66.8, 69.8, 2.7, 2.6, 12]]) { const A = R.ring(n, 1), B = R.ring(n, 1, TAU / n / 2); for (let i = 0; i < n; i++) { R.M.strut([R.L - h0, A[i][0] * r0, A[i][1] * r0], [R.L - h1, B[i][0] * r1, B[i][1] * r1], .11, { c: '#c9c6d0' }); R.M.strut([R.L - h0, A[(i + 1) % n][0] * r0, A[(i + 1) % n][1] * r0], [R.L - h1, B[i][0] * r1, B[i][1] * r1], .11, { c: '#c9c6d0' }); } R.s(h0, h1, r0 * .6, r1 * .6, '#6f6d78', { m: 'metal' }); }
    for (const [, , g] of R.ring(6, 1, .3)) R.duct(g, 7.5, 1, 28, .5, D); for (const [, , g] of R.ring(4, 1, .785)) for (let i = 0; i < 4; i++) R.fin(g, 8.3, 1 + i * .9, 1.35 + i * .9, 3.2, { sweep: 0, tipc: 1, c: ST, t: .3 });
    R.eng(R.ring(24, 7.4), .78, 2.2, -1.2); R.eng(R.ring(6, 2.6), .78, 2.2, -1.2); return R.M; },

  cz5() { const R = new Rocket(57, 6, 'h2'), r = 2.5;
    R.s(2.4, 31, r, r, W); R.s(31, 33, r, r, '#5b78b8'); R.s(33, 43, r, r, W); R.s(43, 44.6, r, 2.6, W); R.s(44.6, 50, 2.6, 2.6, W); R.nose(50, 57, 2.6, W, { k: .66 }); R.band(43, r, '#5b78b8', .5);
    for (const [y, z] of R.ring(4, r + 1.75, .785)) { R.s(1.6, 22.6, 1.675, 1.675, W, { y, z, seg: 40 }); R.nose(22.6, 27.6, 1.675, W, { y: y * .97, z: z * .97, seg: 40 }); R.band(12, 1.675, '#5b78b8', .5, { y, z, seg: 40 }); R.s(.8, 1.6, 1.5, 1.675, '#6d6a72', { y, z, seg: 40, base: true }); const n = Math.hypot(y, z), u = [y / n * .75, z / n * .75]; R.eng([[y + u[0], z + u[1]], [y - u[0], z - u[1]]], .66, 2, -.8, { fuel: 'rp1' }); }
    R.s(1.6, 2.4, 2.1, r, '#6d6a72', { base: true }); R.eng([[.9, 0], [-.9, 0]], .74, 2.2, -.8); return R.M; },

  cz2f() { const R = new Rocket(62, 5, 'hyp'), r = 1.675;
    R.s(2, 28.5, r, r, W); R.s(28.5, 30, r, r, '#6d6a72'); R.s(30, 44, r, r, W); R.s(44, 45.6, r, 1.9, W); R.s(45.6, 53.4, 1.9, 1.9, W); R.nose(53.4, 57.6, 1.9, W, { k: .75, tip: .22 }); R.s(57, 60.8, .4, .4, W, { seg: 20 }); R.nose(60.8, 62, .4, W, { seg: 20 }); R.band(30, r, '#b8362e', .5); R.band(45, 1.8, '#b8362e', .4);
    for (const [, , g] of R.ring(4, 1, .785)) R.fin(g, 1.88, 46.2, 48.6, .9, { sweep: 0, tipc: 1, c: ST, t: .12 });
    for (const [y, z] of R.ring(4, r + 1.18, .785)) { R.s(1.4, 13.2, 1.125, 1.125, W, { y, z, seg: 32 }); R.nose(13.2, 15.4, 1.125, W, { y, z, seg: 32 }); R.s(.7, 1.4, 1.0, 1.125, '#6d6a72', { y, z, seg: 32, base: true }); R.eng([[y, z]], .62, 1.8, -.6); }
    for (const [, , g] of R.ring(4, 1, 0)) R.fin(g, r, 1.4, 4.4, 1.5, { sweep: .5, tipc: .4, c: W }); R.s(1.2, 2, 1.5, r, '#6d6a72', { base: true }); R.eng(R.ring(4, .8, 0), .58, 1.8, -.6); return R.M; },

  v2() { const R = new Rocket(14, 1.8, 'alc'), Y = quad('#1b1a20', '#e9e7ee', 4, .785);
    R.M.body({ st: [[0, .01, .01], [.6, .12, .12], [2, .38, .38], [4, .7, .7], [6, .825, .825], [8.4, .82, .82], [11, .66, .66], [13.2, .46, .46]], c: (x, y, z) => (x < 2.2 ? '#e9e7ee' : (x > 8.4) === (Y(x, y, z) === '#1b1a20') ? '#1b1a20' : '#e9e7ee'), seg: 48, rear: 'flat' });
    for (const [i, a] of [0, 1, 2, 3].map((i) => [i, i * TAU / 4])) R.M.surf({ le: [[0, 9.9], [.55, 11.2], [1.05, 12.1]], te: [[0, 13.9], [1.05, 13.9]], at: [0, .55 * Math.sin(a), .55 * Math.cos(a)], ang: a * 360 / TAU, mirror: false, t: .06, c: i % 2 ? '#1b1a20' : '#e9e7ee' });
    R.eng([[0, 0]], .37, 1.2, .1); return R.M; },

  mercuryredstone() { const R = new Rocket(25.4, 3, 'alc'), r = .89;
    R.s(1.2, 15.2, r, r, W); R.s(15.2, 17.8, r, r, quad(K, W, 4)); R.s(12.4, 13.2, r * 1.004, r * 1.004, K); R.s(17.8, 18.2, r, .95, K); R.s(18.2, 20, .95, .42, '#2a2930', { m: 'metal' }); R.s(20, 20.9, .42, .36, '#2a2930', { m: 'metal' }); 
    for (const a of [0, 1, 2]) { const g = a * TAU / 3; R.M.strut([R.L - 20.8, .34 * Math.sin(g), .34 * Math.cos(g)], [R.L - 23, .14 * Math.sin(g), .14 * Math.cos(g)], .035, { c: '#c8452f', m: 'skin' }); } R.s(22.8, 24.6, .2, .2, '#c8452f', { seg: 20, base: true }); R.nose(24.6, 25.4, .12, '#c8452f', { seg: 16 });
    for (const [, , g] of R.ring(4, 1, .785)) R.fin(g, r, .5, 3.1, .95, { sweep: .5, tipc: .5, c: K }); R.s(.7, 1.2, .8, r, '#6d6a72', { base: true }); R.eng([[0, 0]], .55, 1.4, -.3); return R.M; },

  titan2() { const R = new Rocket(33.2, 4, 'hyp'), r = 1.525, S = '#b4b5bb';
    R.s(1.6, 19.6, r, r, S, { m: 'metal' }); R.s(19.6, 21.6, r, r, '#77767f', { m: 'metal' }); R.s(21.6, 27.4, r, r, S, { m: 'metal' }); R.s(27.4, 29.8, r, 1.15, W); R.s(29.8, 31.6, 1.14, .5, K); R.s(31.6, 32.6, .5, .42, K); R.nose(32.6, 33.2, .42, K, { tip: .5 }); for (const h of [6, 11.5, 16]) R.band(h, r, '#8d8c95', .18, { m: 'metal' });
    R.duct(.8, r, 2, 21, .12, W); R.duct(3.9, r, 2, 21, .12, W); R.s(1, 1.6, 1.2, r, '#6d6a72', { base: true }); R.eng([[0, .75], [0, -.75]], .6, 1.8, -.4); return R.M; },

  electron() { const R = new Rocket(18, 2), r = .6, C = '#201f25';
    R.s(.7, 11.2, r, r, C); R.s(11.2, 12.4, r, r, '#2e2d35'); R.s(12.4, 14.6, r, r, C); R.s(14.6, 15.6, r, r, C); R.nose(15.6, 18, r, C, { k: .66 }); R.band(14.6, r, '#77747f', .06); R.band(11.2, r, '#77747f', .06); R.band(12.4, r, '#c33a2c', .1);
    R.s(.45, .7, .55, r, '#55525c', { base: true }); R.eng([[0, 0], ...R.ring(8, .4)], .125, .4, -.0); R.duct(1.2, r, 1, 11, .04, '#3a3942'); return R.M; },

  pslv() { const R = new Rocket(44, 4, 'solid'), r = 1.4, B = '#8a4a2f';
    R.s(2, 20.4, r, r, B); R.s(20.4, 23, r, r, W); R.s(23, 33, r, r, W); R.s(33, 35, r, 1.6, W); R.s(35, 39.6, 1.6, 1.6, W); R.nose(39.6, 44, 1.6, W, { k: .6 }); R.band(20.4, r, K, .4); R.band(33, r, '#8a4a2f', .6);
    for (const [y, z] of R.ring(6, r + .54, .52)) { R.s(1.4, 11.4, .5, .5, W, { y, z, seg: 24 }); R.nose(11.4, 13.4, .5, B, { y, z, seg: 24 }); R.eng([[y, z]], .4, 1.1, 0); }
    R.s(1.2, 2, 1.2, r, '#55525c', { base: true }); R.eng([[0, 0]], .95, 1.9, -.6); return R.M; },

  lvm3() { const R = new Rocket(43.5, 4, 'hyp'), r = 2;
    R.s(3.4, 24, r, r, W); R.s(24, 26, r, r, '#b9b6c0'); R.s(26, 33, r, r, W); R.s(33, 34.2, r, 2.5, W); R.s(34.2, 38.2, 2.5, 2.5, W); R.nose(38.2, 43.5, 2.5, W, { k: .7 }); R.band(33, r, '#c0692c', .4);
    for (const s of [1, -1]) { const z = s * (r + 1.7); R.s(1.6, 21.6, 1.6, 1.6, W, { z, seg: 40 }); R.nose(21.6, 25.4, 1.6, W, { z, seg: 40 }); for (const h of [6, 12, 18]) R.band(h, 1.6, '#c0692c', .3, { z, seg: 40 }); R.s(.8, 1.7, 1.75, 1.6, '#cfccd6', { z, seg: 40, base: true }); R.eng([[0, z]], 1.25, 2.2, -1, { fuel: 'solid' }); }
    R.s(2.6, 3.4, 1.7, r, '#6d6a72', { base: true }); R.eng([[.95, 0], [-.95, 0]], .85, 2.2, .6, { hot: false }); return R.M; },

  newglenn() { const R = new Rocket(98, 9, 'ch4'), r = 3.5;
    R.s(2.4, 9, r, r, '#d5d3da'); R.s(9, 50, r, r, W); R.s(50, 57.5, r, r, W); R.s(57.5, 74, r, r, W); R.s(74, 87, r, r, W); R.nose(87, 98, r, W, { k: .75 }); R.band(57.5, r, '#5b78b8', .5); R.band(74, r, '#9d9aa6', .3);
    for (const s of [1, -1]) R.fin(s > 0 ? 0 : Math.PI, r, 3, 14, 3.4, { sweep: .62, tipc: .3, c: W }); for (const [, , g] of R.ring(4, 1, .785)) R.fin(g, r, 51, 54.6, 2.5, { sweep: .3, tipc: .55, c: '#c9c6d0', t: .1 });
    R.legs(6, r + .1, 2.6, 11, .52, '#c9c6d0', .8); R.s(1.6, 2.4, 3, r, '#6d6a72', { base: true }); R.eng([[0, 0], ...R.ring(6, 2.25)], .92, 2.6, -1); return R.M; },

  h3() { const R = new Rocket(63, 6, 'h2'), r = 2.6;
    R.s(2.4, 33, r, r, OR, { m: 'foam' }); R.s(33, 37.5, r, r, W); R.s(37.5, 45, r, r, OR, { m: 'foam' }); R.s(45, 46.4, r, r, W); R.s(46.4, 55, r, r, W); R.nose(55, 63, r, W, { k: .72 }); R.band(46.4, r, '#b8362e', .35);
    for (const [y, z] of R.ring(4, r + 1.32, .785)) { R.s(1.2, 12, 1.25, 1.25, W, { y, z, seg: 34 }); R.nose(12, 14.6, 1.25, W, { y, z, seg: 34 }); R.eng([[y, z]], .85, 1.8, -.5, { fuel: 'solid' }); }
    R.s(1.6, 2.4, 2.2, r, '#6d6a72', { base: true }); R.eng([[1.1, 0], [-1.1, 0]], .92, 2.8, -1); return R.M; },

  delta2() { const R = new Rocket(38.9, 4), r = 1.22, T = '#4f9aa0';
    R.s(1.6, 25.6, r, r, T); R.s(25.6, 27, r, r, W); R.s(27, 29, r, 1.45, W); R.s(29, 35, 1.45, 1.45, W); R.nose(35, 38.9, 1.45, W, { k: .66 }); R.band(18, r, '#e9e7ee', 1.6);
    for (const [y, z] of R.ring(9, r + .54, .35)) { R.s(1.0, 11.4, .5, .5, W, { y, z, seg: 24 }); R.nose(11.4, 13, .5, W, { y: y * .97, z: z * .97, seg: 24 }); R.eng([[y, z]], .42, 1.1, -.2, { fuel: 'solid' }); }
    R.s(1, 1.6, 1.05, r, '#6d6a72', { base: true }); R.eng([[0, 0]], .74, 1.9, -.4); return R.M; },

  angara5() { const R = new Rocket(55.4, 6), r = 1.45;
    const urm = (y, z, nose) => { R.s(2, 24, r, r, W, { y, z, seg: 40 }); R.s(8.6, 9.8, r * 1.004, r * 1.004, '#5b78b8', { y, z, seg: 40 }); if (nose) R.nose(24, 28, r, W, { y, z, seg: 40 }); R.s(1.2, 2, 1.25, r, '#6d6a72', { y, z, seg: 40, base: true }); R.eng([[y, z]], .74, 2.1, -.8); };
    urm(0, 0); for (const [y, z] of R.ring(4, 2 * r + .1, .785)) urm(y, z, true); R.s(24, 28.5, r, 1.8, W); R.s(28.5, 35.5, 1.8, 1.8, W); R.s(35.5, 37, 1.8, 2.18, W); R.s(37, 48.4, 2.18, 2.18, W); R.nose(48.4, 55.4, 2.18, W, { k: .66 }); R.band(37, 2.18, '#b8362e', .35); return R.M; },

  falcon1() { const R = new Rocket(21.3, 2.4), r = .84;
    R.s(.9, 12.4, r, r, W); R.s(12.4, 13.6, r, r, '#6d6a72'); R.s(13.6, 16.8, r, .76, W); R.nose(16.8, 21.3, .76, W, { k: .6 }); R.band(16.8, .77, '#9d9aa6', .08); R.band(1.4, r, K, .8); R.duct(1.2, r, 1.2, 12.2, .06); R.s(.6, .9, .7, r, '#55525c', { base: true }); R.eng([[0, 0]], .48, 1.3, -.4); return R.M; },
};

function f9(R, y = 0, z = 0, side = false) {
  const r = 1.85, soot = (x) => { const h = R.L - x; return h < 9 ? '#a9a6ae' : h < 20 ? '#cfccd3' : W; }, o = { y, z, seg: 48 };
  R.M.lathe({ rows: [[R.L - 41.2, r], [R.L - 30, r], [R.L - 20, r], [R.L - 14, r], [R.L - 9, r], [R.L - 2, r]], at: [0, y, z], c: soot, seg: 48 });
  if (side) { R.s(41.2, 42, r, r, K, o); R.nose(42, 46.4, r, W, { ...o, k: .62 }); } else { R.s(41.2, 47.7, r, r, K, o); R.s(47.7, 56, r, r, W, o); R.s(56, 57.4, r, 2.6, W, o); R.s(57.4, 64.4, 2.6, 2.6, W, o); R.nose(64.4, 70, 2.6, W, { ...o, k: .75 }); }
  const M = R.M, L = R.L; for (const g of [.785, 2.356, 3.927, 5.498]) { const s = Math.sin(g), c = Math.cos(g); M.body({ st: [[L - 11.4, .1, .1], [L - 9.6, .32, .32], [L - 2.6, .48, .48], [L - 1.6, .4, .4]], at: [0, y + s * (r + .05), z + c * (r + .05)], c: K, seg: 16, step: 99, rear: 'flat' }); for (let i = 0; i < 2; i++) { const h = side ? 40 : 45.6; M.surf({ le: [[0, L - h - i * .5]], te: [[0, L - h - i * .5 + .22]].map((q) => q), at: [0, y + s * r, z + c * r], ang: g * 180 / Math.PI, mirror: false, t: .5, c: '#6f6d78', m: 'metal', ...{ le: [[0, L - h - i * .5], [1.35, L - h - i * .5]], te: [[0, L - h - i * .5 + .24], [1.35, L - h - i * .5 + .24]] }, n: 5 }); } }
  R.s(1.3, 2.1, r * .97, r, K, { ...o, base: true }); R.eng([[y, z], ...R.ring(8, 1.28, .39).map(([a, b]) => [y + a, z + b])], .47, 1.5, -.1); return R;
}

function srb(R, y, z, H, r, n) {
  const o = { y, z, seg: 40 }; R.s(3, H - 5.4, r, r, W, o); R.nose(H - 5.4, H, r, W, { ...o, k: .56 }); for (let i = 1; i <= n + 1; i++) R.band(3 + (H - 9) * i / (n + 2), r, '#9d9aa6', .22, o); R.band(H - 5.6, r, K, .5, o);
  R.s(.6, 3.2, r * 1.42, r, '#dcdae2', { ...o, base: true }); R.eng([[y, z]], r * .98, 2.8, -1.3, { fuel: 'solid' });
}

/** Shuttle-type orbiter lying along the stack, belly toward the tank. */
export function orbiter(M, { at = [0, 0, 0], buran = false } = {}) {
  const L = 37.2, wh = '#e9e7ee', bk = '#232229', T = bands([[at[1] - .75, bk], [99, wh]], .25), [ax, ay, az] = at, A = (p) => [ax + (p[0] || 0), ay + (p[1] || 0), az + (p[2] || 0)];
  M.body({ st: [[0, .06, .06, .06, -1.0], [.8, .95, .8, .7, -.95, 2.1], [2.6, 1.75, 1.55, 1.0, -.6, 2.2, 3], [5.2, 2.4, 2.35, 1.45, -.25, 2.3, 4], [8, 2.6, 2.7, 1.75, 0, 2.4, 6], [29, 2.6, 2.7, 1.75, 0, 2.4, 6], [32.4, 2.6, 2.65, 1.75, 0, 2.6, 6]], at, m: 'tile', c: T, rear: 'flat', seg: 88 });
  M.surf({ le: [[0, 9.6], [2.7, 20.6], [9.4, 26.8], [9.6, 27.6]], te: [[0, 32.6], [2.7, 33.0], [9.6, 30.7]], at: A([0, -1.25, 2.3]), ang: 3, t: [.055, .07], m: 'tile', c: (x, y, z) => (y - at[1] < -1.2 + (Math.abs(z) - 2.3) * .05 ? bk : wh), flapC: .8 });
  M.surf({ le: [[0, 25.2], [1.2, 27.4], [7.4, 33.4]], te: [[0, 33.4], [7.4, 36.6]], at: A([0, 2.4, 0]), ang: 90, mirror: false, t: .1, m: 'tile', c: wh, flapC: .68 });
  if (!buran) M.body({ st: [[25.6, .3, .3], [27.4, 1.15, 1.2], [31, 1.35, 1.45], [33.6, 1.3, 1.35]], at: A([0, 1.75, 1.75]), mirror: true, m: 'tile', c: wh, rear: 'flat' });
  else M.body({ st: [[29, .3, .3], [31, .9, .9], [33.6, .9, .9]], at: A([0, 1.6, 1.7]), mirror: true, m: 'tile', c: wh, rear: 'flat' });
  for (const z of [.42, -.42]) M.strut([ax + 3.7, ay + 1.52, az + z], [ax + 4.55, ay + 2.08, az + z * 1.1], .36, { m: 'glass', c: '#15131a', seg: 6 }); for (const z of [1.18, -1.18]) M.strut([ax + 4.15, ay + 1.38, az + z], [ax + 5.1, ay + 1.86, az + z * 1.15], .34, { m: 'glass', c: '#15131a', seg: 6 });
  M.body({ st: [[9.6, 2.62, 2.73, .1, .02, 2.4], [9.75, 2.62, 2.73, .1, .02, 2.4]], at, c: '#8d8a96', linear: true }); M.body({ st: [[27.6, 2.62, 2.73, .1, .02, 2.4], [27.75, 2.62, 2.73, .1, .02, 2.4]], at, c: '#8d8a96', linear: true });
  if (!buran) for (const [y, z] of [[1.9, 0], [-.25, 1.35], [-.25, -1.35]]) M.bell({ at: A([32.2, y, z]), r: 1.15, l: 2.9 }); else for (const z of [.9, -.9]) M.bell({ at: A([32.4, .8, z]), r: .5, l: 1.2, hot: false });
  return M;
}

function soyuz(R, { top }) {
  const vk = top === 'vostok', D = vk ? '#a9aca6' : '#59655a', O = vk ? '#8f938c' : '#c98a3c', c0 = 1.03; R.s(2, 16, c0, c0, D); R.s(16, 24, c0, 1.475, D); R.s(24, 27.4, 1.475, 1.33, D); R.s(1.6, 2, .9, c0, O, { base: true });
  const four = (y, z) => [[.42, .42], [.42, -.42], [-.42, .42], [-.42, -.42]].map(([a, b]) => [y + a, z + b]); R.eng(four(0, 0), .36, 1.2, .3, { seg: 20 });
  for (const [y0, z0] of R.ring(4, 1, .785)) { // tapered boosters leaning in to meet the core
    const at = (h) => { const t = h / 19.6, q = 2.5 - 1.35 * t; return [y0 * q, z0 * q]; }, seg = (h0, h1, r0, r1, c) => { const [a, b] = at(h0), [e, f] = at(h1), n = 32, rg = (h, y, z, r) => Array.from({ length: n }, (_, j) => { const g = j / n * TAU; return [R.L - h, y + r * Math.sin(g), z + r * Math.cos(g), R.L - h, g * r]; }); R.M.grid([rg(h1, e, f, r1), rg(h0, a, b, r0)], { c }); };
    seg(1.6, 6, 1.34, 1.34, O); seg(6, 7.4, 1.34, 1.2, W); seg(7.4, 17.4, 1.2, .5, D); seg(17.4, 19.6, .5, .06, D); const [y, z] = at(1.6); R.s(1.2, 1.7, 1.2, 1.34, '#55525c', { y, z, seg: 32, base: true }); R.eng(four(y, z), .4, 1.3, 0, { seg: 20 }); R.fin(Math.atan2(y0, z0), 2.5 + 1.2, 1.4, 3.6, .7, { sweep: .5, tipc: .5, c: '#8d8a96' }); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + .5) / 8 * TAU; R.M.strut([R.L - 27.3, 1.3 * Math.sin(a), 1.3 * Math.cos(a)], [R.L - 28.5, 1.3 * Math.sin(b), 1.3 * Math.cos(b)], .045, { c: '#c9c6d0' }); R.M.strut([R.L - 27.3, 1.3 * Math.sin(a + TAU / 8), 1.3 * Math.cos(a + TAU / 8)], [R.L - 28.5, 1.3 * Math.sin(b), 1.3 * Math.cos(b)], .045, { c: '#c9c6d0' }); }
  if (top === 'fairing') { R.s(28.4, 35, 1.33, 1.33, D); R.s(33, 34.6, 1.336, 1.336, O); R.s(35, 36.2, 1.33, 1.5, W); R.s(36.2, 41.8, 1.5, 1.5, W); R.nose(41.8, 46.3, 1.5, W, { k: .58 }); R.band(39.6, 1.5, '#5b78b8', .5); }
  else { R.s(28.4, 31, 1.3, 1.3, D); R.s(31, 31.9, 1.3, 1.3, W); R.s(31.9, 35, 1.3, 1.3, W); R.nose(35, 38.4, 1.3, W, { k: .58 }); R.M.lathe({ rows: [[R.L - 34, .52], [R.L - 33.96, .52]], at: [0, 0, 0], c: W }); R.M.body({ st: [[R.L - 34.4, .5, .5], [R.L - 32.8, .5, .5]], at: [0, .92, 0], m: 'dark', c: '#2a2832', seg: 24, step: 99 }); }
  return R.M;
}
