# Snow Globe 2027

A 3D snow globe written in JavaScript with three.js. Shake it, and 2026 turns into 2027.

<img src="docs/shake.gif" width="360" alt="The snow globe is shaken, the silver 2026 balloons pop and golden 2027 balloons inflate">

There are no 3D models or image files: the penguin, the cabin, the trees, the foil balloons, the knitted hat and every texture are generated in code.

[Azərbaycanca təlimat](README.az.md)

## Try it

Download [`qar-kuresi.html`](qar-kuresi.html) and open it in a browser. It is one self-contained file and works offline.

| Input | Action |
|---|---|
| Click, tap, Space or Enter | Shake the globe |
| Mouse move | Turn the camera |
| R | Start again |
| F | Full screen |

## Run from source

Requires Node.js.

```bash
npm install
npm run 2027
```

Then open http://127.0.0.1:8000/qar-kuresi.html

## How it works

- **Everything is a function of time.** Each module exposes `update(t)`, so the same `t` always gives the same frame.
- **Glass** is a small shader: a Fresnel rim plus reflections from a procedurally built studio.
- **Balloons** are tubes along curves with a crease bump map and a metallic material.
- **Snow** is one instanced mesh with 2,600 flakes. Wind and fall speed are integrated up front, so any frame can be drawn on its own.
- **Video frames** average 20 to 36 slightly different renders, which gives soft shadows, smooth edges and motion blur.

| File | Purpose |
|---|---|
| `src/timeline.js` | Cue times and easing |
| `src/globe.js` | Glass, base, ground, trees, cabin |
| `src/penguin.js` | The penguin and its animation |
| `src/digits.js` | 2026 and 2027 foil balloons |
| `src/snow.js` | Snow, storm, confetti |
| `src/world.js` | Lights, backdrop, camera |
| `src/render.js` | Frame accumulation, bloom, final color |
| `video/` | Reel edit, synthesized soundtrack, frame renderer |

Code comments are in Azerbaijani.

## Credits

[three.js](https://threejs.org) (MIT), [Nunito](https://fonts.google.com/specimen/Nunito) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (SIL Open Font License).

## License

[MIT](LICENSE)
