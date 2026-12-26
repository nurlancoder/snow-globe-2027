import * as THREE from 'three';
import { createWorld } from './world.js';

export async function createStage(canvas, width, height) {
  await document.fonts.load('800 104px "Nunito Variable"');
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return { renderer, world: createWorld(renderer) };
}
