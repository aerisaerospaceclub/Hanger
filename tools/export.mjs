import { resolve } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';
const [, , src, name, ids] = process.argv; const mod = await import(pathToFileURL(resolve(src))); const set = mod[name]; const out = fileURLToPath(new URL('./out/models', import.meta.url)); mkdirSync(out, { recursive: true });
for (const id of ids ? ids.split(',') : Object.keys(set)) {
  const M = set[id](), g = M.build(); const parts = [...g.parts]; if (M.plumes.length) parts.push(...M.plumeMesh().build().parts);
  const meta = { id, box: g.box, opt: g.opt, parts: [] }; const bufs = []; let off = 0;
  for (const p of parts) { const c = p.position.length / 3; meta.parts.push({ mat: p.mat, count: c, off }); for (const a of [p.position, p.normal, p.uv, p.color]) { bufs.push(Buffer.from(a.buffer)); off += a.byteLength; } }
  writeFileSync(`${out}/${id}.bin`, Buffer.concat(bufs)); writeFileSync(`${out}/${id}.json`, JSON.stringify(meta));
  console.log(id, Math.round(g.parts.reduce((s, p) => s + p.position.length / 9, 0)), g.box.map((b) => b.map((v) => +v.toFixed(1))).join(' | '));
}
const { panelMap } = await import(new URL('../js/models/kit.js', import.meta.url)); writeFileSync(`${out}/panel.raw`, Buffer.from(panelMap(1024).buffer));
