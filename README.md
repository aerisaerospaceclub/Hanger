# AERIS Hangar

**80 jets, rockets and flying impossibilities, built in 3D and dealt as power cards.**
Made by [A.E.R.I.S](https://github.com/aerisaerospaceclub), the Aerospace Exploration and Rocketry Innovation Society.

![The AERIS Hangar front page](docs/home.jpg)

| | |
|---|---|
| ![Jet cards](docs/jets.jpg) | ![The full card with its 3D model](docs/card.jpg) |
| ![Rockets at true scale](docs/scale.jpg) | ![The museum](docs/museum.jpg) |

## What is inside

- **Jets (30) and Rockets (30)** as power cards, with search, filters, sorting and each stat's rank in the deck.
- **Museum (20)** of one-offs, from a wooden flying boat to a helicopter on Mars, each with its story.
- **A 3D model of every machine.** Spin it, light the engines, or switch to a blueprint.
- **True scale:** the whole deck on one ground line, next to a person and the Qutub Minar.
- **Compare** any two, side by side and at the same scale.
- **Play:** a card battle against the computer, and a silhouette quiz.
- Metric or imperial, dark or light, a link for every card, and it works offline once visited.

## Run it

There is nothing to install or build.

```
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` straight from the disk does not work, because browsers block modules there.
Run the checks with `npm test` (Node 20 or newer, no packages needed).

## Put it online

1. Push this folder to the `main` branch of a GitHub repository.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.

Every push then runs the checks and publishes the site.

## Change or add a machine

1. **Facts:** `js/data/jets.js`, `rockets.js` or `museum.js`. Copy an entry, give it a new short `id`, and link a source.
2. **Model:** the file of the same name in `js/models/`. Shapes are written in metres; `kit.js` explains each one. The checks compare every model with the length and span on its card.
3. **Pictures:** see [`tools/README.md`](tools/README.md). They are rendered from the model, so nothing is drawn by hand.
4. Run `npm test`.

Corrections to the facts are very welcome: open an issue with a source.

## About the numbers

Figures are rounded, from makers and reference works. Where sources disagree or a figure is an estimate (the J-20 and Su-57 above all), the card says so. Fast-moving entries (Starship, New Glenn, Vulcan, PSLV, H3, Tejas Mk1A, AV-8B) were last checked on 30 December 2026.

The models are simplified from published dimensions. They are not engineering drawings. Aircraft and rocket names belong to their owners, who have not endorsed this project.

## Licence

Code, models and pictures: [MIT](LICENSE). The A.E.R.I.S name and logo are not covered by it. [three.js](https://threejs.org) is MIT. Fonts (Orbitron, Exo 2) are under the SIL Open Font License.
