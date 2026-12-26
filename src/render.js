import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const halton = (index, base) => {
  let f = 1, r = 0;
  for (let i = index; i > 0; i = Math.floor(i / base)) { f /= base; r += f * (i % base); }
  return r;
};

// Bir kadrı çoxlu yüngül fərqli kadrın ortalaması kimi yığır:
// nəticədə hamar kənarlar, yumşaq kölgə, dərinlik və hərəkət bulanıqlığı alınır.
export function createFilm(renderer, world, width, height, offline = false) {
  const target = (type, extra) => new THREE.WebGLRenderTarget(width, height, { type, ...extra });
  const single = target(THREE.HalfFloatType, { samples: offline ? 0 : 4 });
  const sum = target(THREE.FloatType, { depthBuffer: false });
  const add = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { map: { value: single.texture }, weight: { value: 1 } },
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true,
    vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D map; uniform float weight; varying vec2 p; void main(){ gl_FragColor = vec4(min(texture2D(map, p).rgb, vec3(24.)) * weight, 1.); }',
  }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), .26, .7, 1.1);
  bloom.setSize(width, height);
  const finish = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, seed: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D map; uniform float seed; varying vec2 p;
      float noise(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
      void main() {
        gl_FragColor = vec4(texture2D(map, p).rgb, 1.);
        gl_FragColor.rgb *= 1. - .38 * pow(length((p - .5) * vec2(.9, 1.1)) * 1.25, 2.6);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += (noise(gl_FragCoord.xy) - .5) * .018;
      }`,
  }));

  const free = () => [single, sum, bloom].forEach((o) => o.dispose());

  function shoot(t, { samples = 1, shutter = 0, shift = 0, look = 0 } = {}) {
    const { camera, scene } = world;
    renderer.setRenderTarget(sum);
    renderer.setClearColor(0, 0);
    renderer.clear();
    for (let i = 0; i < samples; i++) {
      const pick = samples === 1 ? undefined : [2, 3, 5, 7, 11, 13].map((base) => halton(i + 1, base));
      world.update(t + ((i + .5) / samples - .5) * shutter, pick, look);
      const [jx, jy] = samples === 1 ? [0, 0] : [halton(i + 1, 2) - .5, halton(i + 1, 3) - .5];
      camera.setViewOffset(width, height, jx, shift * height + jy, width, height);
      renderer.setRenderTarget(single);
      renderer.clear();
      renderer.render(scene, camera);
      add.material.uniforms.weight.value = 1 / samples;
      const { autoClear } = renderer;
      renderer.autoClear = false;
      renderer.setRenderTarget(sum);
      add.render(renderer);
      renderer.autoClear = autoClear;
    }
    bloom.render(renderer, null, sum, 0, false);
    finish.material.uniforms.map.value = sum.texture;
    finish.material.uniforms.seed.value = (t * 60) % 50;
    renderer.setRenderTarget(null);
    finish.render(renderer);
  }
  return { shoot, free };
}
