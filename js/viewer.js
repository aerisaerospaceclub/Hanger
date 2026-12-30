// The spinnable 3D view on each full card. Built on demand from js/models, so there are no model files to download.
import * as T from '../vendor/three.min.js';
import { panelMap } from './models/kit.js';

const LOAD = { jets: () => import('./models/jets.js').then((m) => m.JET_MODELS), rockets: () => import('./models/rockets.js').then((m) => m.ROCKET_MODELS), museum: () => import('./models/museum.js').then((m) => m.MUSEUM_MODELS) };
let R = null, env = null, panel = null;

function setup() {
  if (R) return R;
  R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.outputColorSpace = T.SRGBColorSpace;
  // a small dark room with strip lights, only used for reflections
  const s = new T.Scene(), box = (w, h, d, x, y, z, c, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
  s.add(new T.Mesh(new T.BoxGeometry(20, 12, 20), new T.MeshBasicMaterial({ color: 0x1b1328, side: T.BackSide })));
  box(12, .2, 1.2, 0, 5.6, 0, 0xffffff, 9); box(12, .2, .6, 0, 5.6, 4.5, 0xe6d4ff, 7); box(12, .2, .6, 0, 5.6, -4.5, 0xe6d4ff, 7);
  box(.2, 3, 7, -9, 1.5, 0, 0xffeedd, 5); box(.2, 4, 5, 9, 1, 0, 0x9a4dff, 6); box(7, 2, .2, 0, 1, -9.4, 0x8a3bff, 5); box(14, .1, 14, 0, -5.8, 0, 0x3a2360, 1);
  const p = new T.PMREMGenerator(R); env = p.fromScene(s, .035).texture; p.dispose();
  const N = 512, g = panelMap(N), d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const v = 255 - (255 - g[i]) * .8; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  panel = new T.DataTexture(d, N, N, T.RGBAFormat); panel.wrapS = panel.wrapT = T.RepeatWrapping; panel.magFilter = T.LinearFilter; panel.minFilter = T.LinearMipmapLinearFilter; panel.generateMipmaps = true; panel.anisotropy = 8; panel.needsUpdate = true;
  return R;
}
const MAT = {
  skin: { roughness: .42, metalness: .12, clearcoat: .3, clearcoatRoughness: .3 }, metal: { roughness: .3, metalness: .92 }, foam: { roughness: .88, metalness: 0 }, tile: { roughness: .62, metalness: 0 },
  glass: { roughness: .06, metalness: .3, clearcoat: 1, clearcoatRoughness: .04 }, dark: { roughness: .8, metalness: 0 }, hot: { roughness: .5, metalness: .6 }, solar: { roughness: .18, metalness: .5, clearcoat: 1 }, film: { roughness: .15, metalness: 0, transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false },
};
const geo = (p) => { const g = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(k, new T.BufferAttribute(p[k], n)); return g; };
const RIM = { vertexShader: 'varying float f; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); f = 1. - abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float f; void main(){ float k = pow(f, 2.4); gl_FragColor = vec4(mix(vec3(.05,.035,.16), vec3(.55,.45,1.), k), .9); }' };
const FIRE = { vertexShader: 'varying float f; varying vec2 u; varying vec3 c; void main(){ u = uv; c = color; vec4 p = modelViewMatrix * vec4(position,1.); f = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float t; varying float f; varying vec2 u; varying vec3 c; void main(){ float w = .86 + .14 * sin(t * 31. + u.x * 26.) * sin(t * 17.); float a = pow(f, 1.7) * pow(1. - u.x, 1.6) * w; gl_FragColor = vec4(mix(c, vec3(1.,.95,.86), pow(1. - u.x, 6.) * f) * 1.5, a * .55); }' };

export async function mount(host, kind, id, { burn = false } = {}) {
  const make = (await LOAD[kind]())[id]; const r = setup(); if (!host.isConnected) return null;
  const M = make(), built = M.build(), rocket = built.opt.rocket, up = rocket && kind === 'rockets';
  const scene = new T.Scene(); scene.environment = env; const spin = new T.Group(), body = new T.Group(); scene.add(spin); spin.add(body);
  const trash = []; const keep = (x) => (trash.push(x), x);
  const tex = keep(panel.clone()); tex.repeat.set(1 / (built.opt.panel || 4), 1 / (built.opt.panel || 4)); tex.needsUpdate = true;
  const real = new T.Group(), blue = new T.Group(), fire = new T.Group(); body.add(real, blue, fire); blue.visible = false; const solids = [];
  for (const p of built.parts) {
    const g = keep(geo(p)); solids.push(g); let m;
    if (p.mat === 'glow') m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); else m = new T.MeshPhysicalMaterial({ vertexColors: true, envMapIntensity: 1, ...(MAT[p.mat] || MAT.skin), ...(['skin', 'metal', 'foam', 'tile'].includes(p.mat) ? { map: tex } : {}) });
    real.add(new T.Mesh(g, keep(m)));
  }
  let fm = null; if (M.plumes.length) { fm = keep(new T.ShaderMaterial({ ...FIRE, uniforms: { t: { value: 0 } }, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); for (const p of M.plumeMesh(up ? .8 : 1).build().parts) fire.add(new T.Mesh(keep(geo(p)), fm)); }
  const sun = new T.DirectionalLight(0xfff1e2, 1.9), rim = new T.DirectionalLight(0x9a55ff, 1.5), fill = new T.HemisphereLight(0xcbb8ff, 0x1c0f30, .55); scene.add(sun, rim, fill);
  // nose-aft model axes to viewer axes: rockets stand up, aircraft fly level
  const [lo, hi] = built.box, c = lo.map((v, i) => (v + hi[i]) / 2); body.children.forEach((k) => k.position.set(-c[0], -c[1], -c[2])); if (up) body.rotation.z = -Math.PI / 2;
  const L = hi[0] - lo[0], S = hi[2] - lo[2], H = hi[1] - lo[1], rad = Math.hypot(L, S, H) / 2;
  sun.position.set(-1.2 * rad, 1.8 * rad, 1.3 * rad); rim.position.set(1.4 * rad, .7 * rad, -1.6 * rad);
  const cam = new T.PerspectiveCamera(28, 1, rad / 60, rad * 30), ctl = new T.OrbitControls(cam, r.domElement); Object.assign(ctl, { enableDamping: true, dampingFactor: .07, enablePan: false, autoRotate: true, autoRotateSpeed: .9, minDistance: rad * 1.2, maxDistance: rad * 9 });
  const VIEWS = { hero: up ? [-.75, .16, 1] : [-1, .42, .95], side: [0, .02, 1], top: up ? [0, 1, .001] : [0, 1, .001], front: up ? [0, -1, .001] : [-1, .03, 0] };
  let from = null, to = null, k = 1, live = true, raf = 0, last = 0;
  const dist = (v) => { // distance that fits the box as seen from direction v
    const d = new T.Vector3(...v).normalize(), rt = new T.Vector3(0, 1, 0).cross(d); if (rt.lengthSq() < 1e-4) rt.set(1, 0, 0); rt.normalize(); const u = d.clone().cross(rt), dim = up ? [H, L, S] : [L, H, S], ext = (a) => (Math.abs(a.x) * dim[0] + Math.abs(a.y) * dim[1] + Math.abs(a.z) * dim[2]) / 2, t = Math.tan(cam.fov * Math.PI / 360);
    const flat = Math.max(ext(u), ext(rt)), room = host.clientHeight / Math.max(120, host.clientHeight - 118); // the controls take the bottom strip
    return Math.max(ext(u) * room / t, ext(rt) * (v === VIEWS.hero && !up ? .84 : 1) / (t * cam.aspect)) * 1.04 + ext(d) * (ext(d) > flat ? 1 : .42);
  };
  const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, 0, 24, w, h); };
  let burning = false, at = 'hero'; const flame = () => { fire.visible = burning && !!fm && !(up && at === 'front'); }; // no flame when looking straight into the engines
  const view = (n, now) => { at = n; flame(); const v = VIEWS[n], p = new T.Vector3(...v).normalize().multiplyScalar(dist(v)); ctl.autoRotate = n === 'hero' && !matchMedia('(prefers-reduced-motion: reduce)').matches; if (now) { cam.position.copy(p); k = 1; ctl.update(); } else { from = cam.position.clone(); to = p; k = 0; } };
  let lines = null;
  const blueprint = (on) => {
    if (on && !lines) { lines = true; const rm = keep(new T.ShaderMaterial({ ...RIM, transparent: true, side: T.FrontSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })), lm = keep(new T.LineBasicMaterial({ color: 0xb9a8ff, transparent: true, opacity: .55 })); solids.forEach((g) => { const m = new T.Mesh(g, rm); blue.add(m); const e = keep(new T.EdgesGeometry(g, 24)); blue.add(new T.LineSegments(e, lm)); }); blue.children.forEach((q) => q.position.set(0, 0, 0)); }
    blue.visible = on; real.visible = !on; host.classList.toggle('bp', on);
  };
  const engines = (on) => { burning = on; flame(); };
  const tick = (t) => {
    if (!live) return; raf = requestAnimationFrame(tick); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    if (k < 1) { k = Math.min(1, k + dt * 1.9); const e = 1 - (1 - k) ** 3, a = from.clone().normalize().lerp(to.clone().normalize(), e).normalize(); cam.position.copy(a.multiplyScalar(from.length() + (to.length() - from.length()) * e)); cam.lookAt(0, 0, 0); if (k === 1) ctl.update(); } else ctl.update();
    if (fm) fm.uniforms.t.value = t / 1000; r.render(scene, cam);
  };
  host.prepend(r.domElement); size(); const ro = new ResizeObserver(size); ro.observe(host); engines(burn); view('hero', true); r.render(scene, cam); host.classList.add('ready'); raf = requestAnimationFrame(tick);
  ctl.addEventListener('start', () => { ctl.autoRotate = false; k = 1; host.dispatchEvent(new Event('grab')); });
  return { view, blueprint, engines, hasFire: !!fm, dims: { L, S, H }, scene, cam, destroy() { live = false; cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); r.domElement.remove(); trash.forEach((x) => x.dispose()); } };
}
