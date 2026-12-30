# Tools

You only need these to add or reshape a machine. The website itself needs none of them.

The pictures are rendered from the same models the site spins in 3D, using [Blender](https://www.blender.org) as a Python module:

```
pip install bpy pillow numpy
```

`bpy` needs the exact Python version named on its [PyPI page](https://pypi.org/project/bpy/). Rendering uses the processor only, so allow around 20 seconds a card.

For example, after changing the F-16C in `js/models/jets.js`, run these from the repository folder:

```
node tools/export.mjs js/models/jets.js JET_MODELS f16c
python3 tools/render.py card tools/out/card 1200 860 56 f16c
python3 tools/render.py ortho tools/out/ortho 0 0 32 f16c
python3 tools/webp.py
node tools/sizes.mjs
npm test
```

The other two sets are `rockets.js ROCKET_MODELS` and `museum.js MUSEUM_MODELS`. Leave the id out of the first command to export a whole set.

| File | What it does |
|---|---|
| `export.mjs` | Builds models in Node and writes them for Blender |
| `render.py` | Card pictures (`card`) and flat true-scale pictures (`ortho`) |
| `poses.json` | Camera angle for machines that need their own |
| `hero.py` | The hangar scene on the front page, lights on or `dark` |
| `webp.py` | Shrinks the renders into `img/` |
| `sizes.mjs` | Writes `js/data/sizes.js`, the true size of every picture |
| `three-entry.js` | The parts of three.js the site uses, bundled into `vendor/three.min.js` with `npx esbuild tools/three-entry.js --bundle --format=esm --minify --outfile=vendor/three.min.js` (after `npm install three`) |
