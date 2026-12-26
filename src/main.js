import './page.css';
import { createStage } from './setup.js';
import { createFilm } from './render.js';
import { CUES, mode } from './timeline.js';

mode.assemble = false;
const LOOP = 42;                      // bu saniyədən sonra 2026-ya qayıdır
const canvas = document.querySelector('canvas');
const fade = document.querySelector('.fade');
const size = () => {
  const ratio = Math.min(devicePixelRatio, 1.5);
  return [Math.round(innerWidth * ratio), Math.round(innerHeight * ratio)];
};

const { renderer, world } = await createStage(canvas, ...size());
let film, start = performance.now(), look = 0, wanted = 0;

function fit() {
  const [width, height] = size();
  film?.free();
  renderer.setSize(width, height, false);
  world.camera.aspect = width / height;
  // Dar ekranda kürənin yanları kəsilməsin
  world.camera.fov = 27 * Math.max(1, (9 / 16) / world.camera.aspect);
  world.camera.updateProjectionMatrix();
  film = createFilm(renderer, world, width, height);
}

// Silkələ: qar fırtınası başlayır və 2027 gəlir
const shakeGlobe = () => { start = performance.now() - CUES.enter * 1000; };
addEventListener('resize', fit);
addEventListener('pointermove', (e) => { wanted = (e.clientX / innerWidth - .5) * -.5; });
canvas.addEventListener('click', shakeGlobe);
addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') shakeGlobe();
  if (e.code === 'KeyR') start = performance.now();
  if (e.code === 'KeyF') document.documentElement.requestFullscreen?.();
});

fit();
renderer.setAnimationLoop(() => {
  let t = (performance.now() - start) / 1000;
  if (t > LOOP) { start = performance.now(); t = 0; }
  fade.style.opacity = Math.max(0, 1 - t / .8, t - LOOP + 1);
  look += (wanted - look) * .06;
  film.shoot(t, { look });
});
