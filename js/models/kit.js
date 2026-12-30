// AERIS Hangar model kit: a small parametric geometry library.
// Every machine on the site is built from these few shapes at real size, in metres.
// Axes: x runs aft from the nose (0) to the tail, y is up, z is sideways. No dependencies, so the
// same code runs in the browser (3D viewer) and in Node (tools/export.mjs, for the card renders).

export const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const lin = (c) => c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); // sRGB to linear
const cache = {};
const rgb = (c) => (Array.isArray(c) ? c : (cache[c] ||= lin(hex(c))));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/** Piecewise linear lookup in [[x, y], ...]. */
export function pl(a, x) {
  if (x <= a[0][0]) return a[0][1];
  for (let i = 1; i < a.length; i++) if (x <= a[i][0]) return lerp(a[i - 1][1], a[i][1], (x - a[i - 1][0]) / (a[i][0] - a[i - 1][0] || 1));
  return a[a.length - 1][1];
}
/** Monotone cubic (no overshoot) through [[x, y], ...]. */
export function pc(a) {
  const n = a.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((a[i + 1][1] - a[i][1]) / (a[i + 1][0] - a[i][0] || 1e-9));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (x) => {
    if (x <= a[0][0]) return a[0][1]; if (x >= a[n - 1][0]) return a[n - 1][1];
    let i = 0; while (x > a[i + 1][0]) i++;
    const h = a[i + 1][0] - a[i][0] || 1e-9, t = (x - a[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * a[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

export class Model {
  constructor(opt = {}) { this.parts = new Map(); this.opt = opt; this.plumes = []; }
  /** Triangle bucket for one material. */
  bucket(mat) { if (!this.parts.has(mat)) this.parts.set(mat, { pos: [], uv: [], col: [] }); return this.parts.get(mat); }

  /** Skin a grid of rings (each an array of [x, y, z, u, v]) with quads. paint: colour or (x, y, z, side) => colour. */
  grid(rings, { m = 'skin', c = '#cccccc', close = true, flip = false } = {}) {
    const b = this.bucket(m), n = rings[0].length;
    const quad = (A, B, C, D) => {
      const soft = c.soft, col = soft ? null : rgb(typeof c === 'function' ? c((A[0] + B[0] + C[0] + D[0]) / 4, (A[1] + B[1] + C[1] + D[1]) / 4, (A[2] + B[2] + C[2] + D[2]) / 4) : c);
      const tri = (p, q, r) => { for (const v of flip ? [p, r, q] : [p, q, r]) { b.pos.push(v[0], v[1], v[2]); b.uv.push(v[3] || 0, v[4] || 0); const k = soft ? c(v[0], v[1], v[2]) : col; b.col.push(k[0], k[1], k[2]); } };
      tri(A, B, C); tri(A, C, D);
    };
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < (close ? n : n - 1); j++) {
      const k = (j + 1) % n; const A = rings[i][j], D = rings[i + 1][j]; let B = rings[i][k], C = rings[i + 1][k];
      if (close && k === 0) { B = [...B]; C = [...C]; B[4] = A[4] + (rings[i][1][4] - rings[i][0][4]); C[4] = D[4] + (rings[i + 1][1][4] - rings[i + 1][0][4]); }
      quad(A, D, C, B);
    }
    return this;
  }
  /** Flat fan across a ring. */
  cap(ring, o = {}) { const k = [0, 1, 2].map((i) => ring.reduce((s, p) => s + p[i], 0) / ring.length); return this.grid([ring, ring.map(() => [...k, 0, 0])], o); }

  /**
   * Lofted body. st rows: [x, halfWidth, halfHeightTop, halfHeightBottom, yCentre, nTop, nBottom].
   * n is the superellipse power: 2 round, 5+ boxy, 1 diamond, below 1 a knife-edge chine.
   * front / rear: 'inlet' (dark duct), 'noz' (glowing nozzle), 'flat', or undefined (left open, tapered to a point).
   */
  body({ st, at = [0, 0, 0], mirror = false, seg = 40, step, m = 'skin', c, front, rear, linear = false, rake, roll = 0, lip = .9 }) {
    const rows = st.map((r) => [r[0], r[1], r[2], r[3] ?? r[2], r[4] ?? 0, r[5] ?? 2, r[6] ?? r[5] ?? 2]);
    const f = [1, 2, 3, 4, 5, 6].map((k) => { const a = rows.map((r) => [r[0], r[k]]); return linear ? (x) => pl(a, x) : pc(a); });
    const x0 = rows[0][0], x1 = rows[rows.length - 1][0], len = x1 - x0;
    const xs = new Set(rows.map((r) => r[0])); const ds = step || len / 60;
    for (let i = 0; i < rows.length - 1; i++) { const h = rows[i + 1][0] - rows[i][0], k = linear ? 1 : Math.max(2, Math.ceil(h / ds)); for (let j = 1; j < k; j++) xs.add(rows[i][0] + h * j / k); }
    if (!linear && rows[0][1] < .12 * Math.max(...rows.map((r) => r[1]))) for (const t of [.02, .05, .1, .2, .35, .5, .7]) xs.add(x0 + (rows[1][0] - x0) * t * .5);
    const X = [...xs].sort((a, b) => a - b);
    for (const s of mirror ? [1, -1] : [1]) {
      const mk = (x, k = 1, dx = 0) => {
        const [w, ht, hb, yc, nt, nb] = f.map((g) => g(x)); const ring = []; let v = 0, px, py;
        for (let j = 0; j < seg; j++) {
          const a = (j / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), n = sa >= 0 ? nt : nb, h = sa >= 0 ? ht : hb;
          const q = (Math.abs(ca) ** n + Math.abs(sa) ** n) ** (-1 / n) * k;
          let y = h * sa * q, z = w * ca * q;
          if (roll) { const cr = Math.cos(roll), sr = Math.sin(roll); [y, z] = [y * cr - z * sr, y * sr + z * cr]; }
          if (j) v += Math.hypot(y - py, z - px); px = z; py = y;
          let xx = x + dx; if (rake) xx += (rake[0] * y + rake[1] * z) * clamp(1 - (x - x0) / rake[2]);
          ring.push([at[0] + xx, at[1] + yc + y, s * (at[2] + z), x, v]);
        }
        return ring;
      };
      this.grid(X.map((x) => mk(x)), { m, c, flip: s < 0 });
      const wMax = rows[0][1];
      if (front === 'inlet') { this.grid([mk(x0, 1), mk(x0, lip, .02 * len * .2)], { m, c, flip: s > 0 }); this.grid([mk(x0, lip, .004 * len), mk(x0, lip * .9, Math.min(len * .3, wMax * 1.6))], { m: 'dark', c: '#15131a', flip: s > 0 }); this.cap(mk(x0, lip * .9, Math.min(len * .3, wMax * 1.6)), { m: 'dark', c: '#08070b', flip: s > 0 }); }
      if (front === 'flat') this.cap(mk(x0), { m, c, flip: s > 0 });
      if (rear === 'flat') this.cap(mk(x1), { m, c, flip: s < 0 });
      if (rear === 'noz') { const d = -Math.min(len * .6, rows[rows.length - 1][1] * 1.5); this.grid([mk(x1, 1), mk(x1, .92)], { m: 'metal', c: '#5b5560', flip: s < 0 }); this.grid([mk(x1, .92), mk(x1, .72, d)], { m: 'hot', c: '#3a2c2c', flip: s < 0 }); this.cap(mk(x1, .72, d), { m: 'glow', c: '#ffb066', flip: s < 0 }); }
    }
    return this;
  }

  /**
   * Lifting surface from its outline. le / te: [[span, x], ...] leading and trailing edges.
   * at: root [x, y, z]; ang: 0 is flat (wing), 90 is upright (fin). t: thickness/chord, number or [root, tip].
   * bend: [[span, offset], ...] for gull or drooped wings. kind: 'sup' thin biconvex, 'sub' rounded nose.
   */
  surf({ le, te, at = [0, 0, 0], ang = 0, t = .05, mirror = true, m = 'skin', c, kind = 'sup', curve = false, bend, n = 14, dz, tipR = 1, flapC }) {
    const L = curve ? pc(le) : (z) => pl(le, z), T = curve ? pc(te) : (z) => pl(te, z);
    const z0 = le[0][0], z1 = Math.max(le[le.length - 1][0], te[te.length - 1][0]), span = z1 - z0;
    const zs = new Set([...le, ...te].map((p) => p[0]).filter((z) => z >= z0 && z <= z1)); if (bend) bend.forEach((p) => zs.add(p[0]));
    if (c && c.soft) n = Math.max(n, 22); const k = Math.max(6, Math.ceil(span / (dz || span / (curve ? 28 : c && c.soft ? 24 : 12)))); for (let i = 0; i <= k; i++) zs.add(z0 + span * i / k);
    const Z = [...zs].sort((a, b) => a - b).filter((z, i, a) => !i || z - a[i - 1] > 1e-4);
    const tk = Array.isArray(t) ? t : [t, t], ar = ang * Math.PI / 180, sy = Math.sin(ar), sz = Math.cos(ar);
    const thick = (s) => (kind === 'sub' ? 5 * (.2969 * Math.sqrt(s) - .126 * s - .3516 * s * s + .2843 * s ** 3 - .1036 * s ** 4) : 2 * s * (1 - s) * (1 + .5 * (1 - s)) * .9);
    const S = []; for (let i = 0; i <= n; i++) S.push((1 - Math.cos(Math.PI * i / n)) / 2);
    for (const s of mirror ? [1, -1] : [1]) {
      const ring = (z, tf, inset = 0) => {
        const xl = L(z), xt = T(z), ch = Math.max(.001, xt - xl), th = lerp(tk[0], tk[1], (z - z0) / span) * ch * tf, off = bend ? pl(bend, z) : 0, r = [];
        const P = (fr, sg) => { const x = xl + inset * ch * .5 + fr * ch * (1 - inset), h = sg * thick(fr) * th + off; const zz = z - z0; r.push([at[0] + x, at[1] + zz * sy + h * sz, s * (at[2] + zz * sz - h * sy), x, z]); };
        for (let i = n; i >= 0; i--) P(S[i], 1); for (let i = 1; i < n; i++) P(S[i], -1);
        return r;
      };
      const R = Z.map((z) => ring(z, 1)); const tip = Z[Z.length - 1], tt = tk[1] * (T(tip) - L(tip)) * .5 * tipR;
      const tR = ring(tip, .72); const push = (rr, d) => rr.map((p) => [p[0], p[1] + d * sy, p[2] + s * d * sz, p[3], p[4] + d]);
      R.push(push(tR, tt * .7)); R.push(push(ring(tip, .02, .02), tt));
      this.grid(R, { m, c, flip: s > 0 });
      this.cap(ring(Z[0], 1), { m, c, flip: s < 0 });
      if (flapC) { // control-surface hinge line, drawn as a thin dark strip just above the skin
        const h = (f, sg) => Z.slice(0, -1).map((z) => { const xl = L(z), ch = T(z) - xl, th = lerp(tk[0], tk[1], (z - z0) / span) * ch, off = bend ? pl(bend, z) : 0, hh = sg * (thick(f) * th + .004 * ch) + off, zz = z - z0; return [at[0] + xl + f * ch, at[1] + zz * sy + hh * sz, s * (at[2] + zz * sz - hh * sy), 0, 0]; });
        for (const sg of [1, -1]) this.grid([h(flapC, sg), h(flapC + .008, sg)], { m: 'dark', c: '#1b1720', close: false, flip: (s > 0) === (sg > 0) });
      }
    }
    return this;
  }

  /** Teardrop canopy sitting on the fuselage, with frame bows at the given fractions. */
  canopy({ x0, x1, w, h, y, peak = .38, m = 'glass', c = '#241a12', bows = [], at = [0, 0, 0], n = 2.1, base = .3 }) {
    const L = x1 - x0, st = [[0, .02, .02], [.08, .5, .42], [peak * .55, .86, .82], [peak, 1, 1], [lerp(peak, 1, .45), .86, .8], [lerp(peak, 1, .8), .5, .36], [1, .04, .02]];
    this.body({ st: st.map(([f, a, b]) => [x0 + f * L, a * w, b * h, base * h * a, y, n]), at, m, c, seg: 36 });
    const W = pc(st.map((s) => [s[0], s[1]])), H = pc(st.map((s) => [s[0], s[2]]));
    for (const f of bows) { const d = .006 * L + .02; this.body({ st: [[x0 + f * L - d, W(f) * w * 1.025, H(f) * h * 1.03, .05, y, n], [x0 + f * L + d, W(f) * w * 1.025, H(f) * h * 1.03, .05, y, n]], at, m: 'skin', c: '#3a3640', linear: true, seg: 36 }); }
    return this;
  }

  /** Round part made of [x, r] rows (a lathe), e.g. tanks, spinners, engine bells. */
  lathe({ rows, at = [0, 0, 0], mirror = false, m = 'skin', c, seg = 36, front, rear, smooth = false, inside }) {
    this.body({ st: rows.map(([x, r]) => [x, r, r]), at, mirror, m, c, seg, front, rear, linear: !smooth });
    if (inside) this.body({ st: rows.map(([x, r]) => [x, r * .93, r * .93]), at, mirror, m: 'hot', c: '#2a2226', seg, linear: !smooth });
    return this;
  }
  /** Rocket engine bell opening aft at x + l. */
  bell({ at, r, l, c = '#8a8088', m = 'metal', seg = 28, hot = true, fuel }) {
    if (hot) this.plumes.push({ at: [at[0] + l, at[1], at[2]], r: r * .96, l: r * 11, fuel: fuel || this.fuel || 'rp1' });
    const rows = [[0, r * .34], [l * .12, r * .3], [l * .3, r * .5], [l * .6, r * .8], [l, r]];
    this.body({ st: rows.map(([x, q]) => [x, q, q]), at, m, c, seg, step: l / 8 });
    this.bellIn(rows, at, seg, l, hot);
    return this;
  }
  bellIn(rows, at, seg, l, hot) {
    const mk = (x, r) => Array.from({ length: seg }, (_, j) => { const a = j / seg * Math.PI * 2; return [at[0] + x, at[1] + r * Math.sin(a), at[2] + r * Math.cos(a), 0, 0]; });
    const f = pc(rows.map(([x, q]) => [x, q * .94])); const xs = [1, .8, .6, .4, .2].map((t) => t * l);
    this.grid(xs.map((x) => mk(x, f(x))), { m: 'hot', c: '#2a2024' }); this.cap(mk(.5 * l, f(.5 * l)), { m: hot ? 'glow' : 'dark', c: hot ? '#ffb066' : '#08070b' });
  }
  /** Propeller: twisted blades plus spinner, facing forward (dir 1) or aft (-1). */
  prop({ at, r, n = 3, ch = .09, c = '#2a2730', tip, spin = .16, dir = 1, a0 = .4, sc = '#8a8590', mirror = false }) {
    for (const s of mirror ? [1, -1] : [1]) for (let i = 0; i < n; i++) {
      const a = a0 + i / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), rings = [];
      for (let k = 0; k <= 10; k++) {
        const f = .08 + .92 * k / 10, w = ch * r * (f < .2 ? .5 + f * 2 : 1.05 - .45 * f ** 3), tw = lerp(1.0, .3, f), th = .012 * r * (1.2 - f), ring = [];
        for (const [u, v] of [[-1, 0], [-.4, 1], [.4, .8], [1, 0], [.4, -.5], [-.4, -.6]]) { const p = u * w, q = v * th, ax = p * Math.sin(tw) + q * Math.cos(tw), tg = p * Math.cos(tw) - q * Math.sin(tw); ring.push([at[0] + ax * dir, at[1] + f * r * sa + tg * ca, s * (at[2] + f * r * ca - tg * sa), 0, 0]); }
        rings.push(ring);
      }
      this.grid(rings, { m: 'skin', c: tip ? (x, y, z) => (Math.hypot(y - at[1], Math.abs(z) - Math.abs(at[2])) > r * .88 ? tip : c) : c, flip: s * dir < 0 });
      this.cap(rings[10], { m: 'skin', c: tip || c });
    }
    if (spin) this.body({ st: dir > 0 ? [[-r * spin * 1.3, .01, .01], [-r * spin * .5, r * spin * .75, r * spin * .75], [r * spin * .5, r * spin, r * spin]] : [[-r * spin * .5, r * spin, r * spin], [r * spin * .5, r * spin * .75, r * spin * .75], [r * spin * 1.3, .01, .01]], at, mirror, c: sc, m: 'metal', seg: 24 });
    return this;
  }
  /** Air-to-air missile on a rail. */
  missile({ at, l = 3, r = .065, mirror = true, c = '#d8d6dc', fins = '#b9b6c0', py = 0, pc: pcol = '#7d828b' }) {
    if (py) this.surf({ le: [[0, l * .34], [py, l * .3]], te: [[0, l * .72], [py, l * .78]], at: [at[0], at[1], at[2]], ang: 90, mirror, t: .06, c: pcol, n: 5, dz: py });
    this.body({ st: [[0, .01, .01], [l * .05, r, r], [l, r, r]], at, mirror, c, seg: 14, rear: 'flat', step: l / 4 });
    for (const a of [45, -45, 135, -135]) for (const [x, h, k] of [[.12, 2.4, .05], [.86, 3.4, .13]]) this.surf({ le: [[0, x * l], [h * r, (x + k * .6) * l]], te: [[0, (x + k) * l], [h * r, (x + k) * l]], at: [at[0], at[1] + Math.sin(a * Math.PI / 180) * r * .8, at[2] + Math.cos(a * Math.PI / 180) * r * .8], ang: a, mirror, c: fins, t: .04, n: 4, dz: h * r });
    return this;
  }
  /** Drop tank with its pylon (py = distance up to the wing). */
  tank({ x, l, r, y, z = 0, c, py = .4 }) {
    this.body({ st: [[x, .02, .02], [x + l * .12, r * .6, r * .6], [x + l * .3, r, r], [x + l * .6, r, r], [x + l, .04, .04]], at: [0, y, z], mirror: z > 0, c, seg: 26, step: l / 24 });
    if (py) this.surf({ le: [[0, x + l * .3], [py, x + l * .28]], te: [[0, x + l * .66], [py, x + l * .74]], at: [0, y + r * .8, z], ang: 90, mirror: z > 0, t: .06, c, n: 5, dz: py });
    return this;
  }
  /** Straight strut between two points. */
  strut(p, q, r = .05, { c = '#77727c', m = 'metal', seg = 10, mirror = false } = {}) {
    const d = [0, 1, 2].map((i) => q[i] - p[i]), L = Math.hypot(...d), u = d.map((v) => v / L), a = Math.abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
    const cr = (x, y) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; let e = cr(u, a); const el = Math.hypot(...e); e = e.map((v) => v / el); const g = cr(u, e);
    for (const s of mirror ? [1, -1] : [1]) { const rg = (o) => Array.from({ length: seg }, (_, j) => { const t = j / seg * Math.PI * 2; const v = [0, 1, 2].map((i) => o[i] + r * (Math.cos(t) * e[i] + Math.sin(t) * g[i])); v[2] *= s; return [...v, 0, 0]; }); this.grid([rg(p), rg(q)], { m, c, flip: s > 0 }); }
    return this;
  }

  /** Flat-faced polygons from named points (stealth facets). pts: [x, y, z]; faces: lists of indices. */
  facets(pts, faces, { m = 'skin', c, mirror = true } = {}) {
    const ctr = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length); if (mirror) ctr[2] = 0;
    for (const s of mirror ? [1, -1] : [1]) for (const f of faces) for (let i = 1; i < f.length - 1; i++) {
      const T = [f[0], f[i], f[i + 1]].map((k) => [pts[k][0], pts[k][1], pts[k][2] * s, pts[k][0], pts[k][2]]);
      const u = [0, 1, 2].map((k) => T[1][k] - T[0][k]), v = [0, 1, 2].map((k) => T[2][k] - T[0][k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const o = n[1] * (T[0][1] - ctr[1]) + n[2] * T[0][2] * .5 + n[0] * (T[0][0] - ctr[0]) * .3; const [A, B, C] = o >= 0 ? T : [T[0], T[2], T[1]];
      this.grid([[A, B], [A, C]].map((r) => r), { m, c, close: false });
    }
    return this;
  }

  /** Exhaust plumes as cones; colour follows the propellant. Kept apart from the solid parts. */
  plumeMesh(k = 1) {
    const C = { rp1: '#ffb04a', h2: '#9fb4ff', ch4: '#a78bff', solid: '#ffd9a0', hyp: '#ff9a5a', alc: '#ffc25a', ab: '#ffa24a' }, P = new Model();
    for (const { at, r, l, fuel } of this.plumes) { const seg = 24, mk = (t, q) => Array.from({ length: seg }, (_, j) => { const a = j / seg * Math.PI * 2; return [at[0] + t * l * k, at[1] + q * Math.sin(a), at[2] + q * Math.cos(a), t, j / seg]; }); P.grid([0, .06, .14, .25, .4, .6, .8, 1].map((t) => mk(t, r * (.9 + .5 * Math.sin(Math.min(1, t * 2.2) * Math.PI / 2) - .75 * t * t))), { m: 'plume', c: C[fuel] || C.rp1 }); }
    return P;
  }

  /** Finish: smooth normals that stay sharp across creases. Returns [{ mat, position, normal, uv, color }]. */
  build(crease = this.opt.crease || 38) {
    const cosC = Math.cos(crease * Math.PI / 180), out = [];
    const box = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
    for (const [mat, b] of this.parts) {
      const nT = b.pos.length / 9, fn = new Float32Array(nT * 3), area = new Float32Array(nT), map = new Map(), P = b.pos;
      const key = (i) => `${Math.round(P[i] * 2000)},${Math.round(P[i + 1] * 2000)},${Math.round(P[i + 2] * 2000)}`;
      for (let t = 0; t < nT; t++) {
        const o = t * 9, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz);
        area[t] = l; if (l > 1e-12) { fn[t * 3] = nx / l; fn[t * 3 + 1] = ny / l; fn[t * 3 + 2] = nz / l; }
        for (let v = 0; v < 3; v++) { const k = key(o + v * 3); let a = map.get(k); if (!a) map.set(k, a = []); a.push(t); for (let i = 0; i < 3; i++) { const q = P[o + v * 3 + i]; if (q < box[0][i]) box[0][i] = q; if (q > box[1][i]) box[1][i] = q; } }
      }
      const position = [], normal = [], uv = [], color = [];
      for (let t = 0; t < nT; t++) {
        if (area[t] < 1e-10) continue; const nx = fn[t * 3], ny = fn[t * 3 + 1], nz = fn[t * 3 + 2];
        for (let v = 0; v < 3; v++) {
          const o = t * 9 + v * 3; let sx = 0, sy = 0, sz = 0;
          for (const q of map.get(key(o))) { const d = nx * fn[q * 3] + ny * fn[q * 3 + 1] + nz * fn[q * 3 + 2]; if (d > cosC) { const w = area[q]; sx += fn[q * 3] * w; sy += fn[q * 3 + 1] * w; sz += fn[q * 3 + 2] * w; } }
          const l = Math.hypot(sx, sy, sz) || 1; position.push(P[o], P[o + 1], P[o + 2]); normal.push(sx / l, sy / l, sz / l);
          uv.push(b.uv[(t * 3 + v) * 2], b.uv[(t * 3 + v) * 2 + 1]); color.push(b.col[o], b.col[o + 1], b.col[o + 2]);
        }
      }
      out.push({ mat, position: new Float32Array(position), normal: new Float32Array(normal), uv: new Float32Array(uv), color: new Float32Array(color) });
    }
    return { parts: out, box, opt: this.opt };
  }
}

/** Soft camouflage: repeatable value noise in metres, returned 0..1. */
export function noise(x, y, z, s = 1) {
  const h = (a, b, c) => { let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  x /= s; y /= s; z /= s; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), q = (t) => t * t * (3 - 2 * t), u = q(x - X), v = q(y - Y), w = q(z - Z); let r = 0;
  for (let i = 0; i < 8; i++) { const a = i & 1, b = (i >> 1) & 1, c = i >> 2; r += h(X + a, Y + b, Z + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); }
  return r;
}
/** Soft-edged two-tone paint: a and b are colours, s the patch size in metres. under: colour below the waterline. */
export function camo(a, b, s = 3.2, k = .5, sd = 0, under, wl = -.2) {
  const A = lin(hex(a)), B = lin(hex(b)), U = under && lin(hex(under)), q = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  const f = (x, y, z) => { const n = noise(x + sd, y * 1.3 + 20, z + 40, s) * .7 + noise(x + sd, y + 9, z + 11, s * .45) * .3, t = q((n - k) / .05 + .5), u = U ? q((wl - y) / .18 + .5) : 0; return A.map((v, i) => { const m = lerp(B[i], v, t); return U ? lerp(m, U[i], u) : m; }); };
  f.soft = true; return f;
}
/** Horizontal paint bands with clean edges: [[y, colour], ...] from the bottom up; each colour runs up to its y. */
export function bands(list, blend = .12) {
  const L_ = list.map(([y, c]) => [y, lin(hex(c))]), f = (x, y) => { let c = L_[0][1]; for (let i = 0; i < L_.length - 1; i++) { const t = clamp((y - L_[i][0]) / blend + .5); c = c.map((v, k) => lerp(v, L_[i + 1][1][k], t)); } return c; };
  f.soft = true; return f;
}
/** Tileable panel-line map as a flat array of bytes (1 = clean panel, lower = line). Shared by viewer and renderer. */
export function panelMap(N = 512, seed = 5) {
  let r = seed; const rnd = () => ((r = Math.imul(r ^ (r >>> 15), 2246822507) ^ Math.imul(r ^ (r >>> 13), 3266489909)) >>> 0) / 4294967296;
  const a = new Uint8ClampedArray(N * N).fill(232); const rects = [[0, 0, N, N]]; const done = [];
  while (rects.length) { const [x, y, w, h] = rects.pop(); if ((w < N * .3 && h < N * .3 && rnd() < .55) || w < N * .1 || h < N * .1) { done.push([x, y, w, h]); continue; } if (w > h * (.7 + rnd() * .8)) { const c = Math.round(w * (.3 + rnd() * .4)); rects.push([x, y, c, h], [x + c, y, w - c, h]); } else { const c = Math.round(h * (.3 + rnd() * .4)); rects.push([x, y, w, c], [x, y + c, w, h - c]); } }
  for (const [x, y, w, h] of done) { const t = 218 + Math.round(rnd() * 34); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) a[j * N + i] = t; }
  const ln = (i, j, v) => { a[((j + N) % N) * N + ((i + N) % N)] = v; };
  for (const [x, y, w, h] of done) { for (let i = x; i < x + w; i++) { ln(i, y, 92); } for (let j = y; j < y + h; j++) ln(x, j, 92);
    if (rnd() < .5) for (let i = x + 6; i < x + w - 4; i += 7) { ln(i, y + 4, 178); ln(i, y + h - 4, 178); } else for (let j = y + 6; j < y + h - 4; j += 7) { ln(x + 4, j, 178); ln(x + w - 4, j, 178); } }
  return a;
}
