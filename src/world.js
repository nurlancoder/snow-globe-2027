import * as THREE from 'three';
import { CUES, mode, appear, clamp01, easeOut, lerp, makeRandom, progress, smooth } from './timeline.js';
import { createGlobe, groundHeight, TABLE } from './globe.js';
import { createPenguin } from './penguin.js';
import { createDigits } from './digits.js';
import { createConfetti, createSnow, stormAt } from './snow.js';

// Otağın işıqları: şüşədə və folqada əks olunan "softbox"lar
function createRoom(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#0a1026');
  const panel = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel('#fff1dd', 9, 2.4, 4.2, -6, 4.5, 4.5);
  panel('#fff1dd', 9, .5, 4.2, -3.6, 5.2, 6);
  panel('#8fb6ff', 6, 1.4, 6, 7, 2, 1);
  panel('#ffffff', 5, 6, 1.6, 0, 8, -1);
  panel('#ffcf9a', 3.2, 5, 1.2, 0, -1.6, 7);
  panel('#ff9d5c', 4, 5, 1, 2, -.4, -7);
  panel('#4a78ff', 3, 4, 3, -7, 1, -4);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(20, 32), new THREE.MeshBasicMaterial({ color: '#1a1411' }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.5;
  room.add(floor);
  const random = makeRandom(4);
  for (let i = 0; i < 40; i++) {
    const a = random() * 6.28;
    panel(['#ffb45a', '#ffd9a0', '#7fb0ff'][i % 3], 14, .13, .13, Math.cos(a) * 8, random() * 5 - .5, Math.sin(a) * 8);
  }
  const cube = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  new THREE.CubeCamera(.1, 50, cube).update(renderer, room);
  const environment = new THREE.PMREMGenerator(renderer).fromScene(room, .02).texture;
  return { cube: cube.texture, environment };
}

// Arxa fon: fokusdan çıxmış işıqlar
function createBackdrop() {
  const uniforms = { time: { value: 0 }, party: { value: 0 } };
  const random = makeRandom(31);
  const tones = ['vec3(1.,.58,.22)', 'vec3(1.,.74,.4)', 'vec3(.3,.5,1.)', 'vec3(1.,.4,.36)'];
  const spots = Array.from({ length: 40 }, (_, i) => {
    const strand = i < 13 ? 0 : i < 26 ? 1 : 2;
    const x = strand === 2 ? random() * 6.4 - 3.2 : ((i % 13) / 12) * 6.6 - 3.3;
    const y = [1.75 + .1 * x * x * .5, 2.75 + .09 * (x - .8) ** 2, .2 + random() * 3.4][strand] + random() * .12;
    const radius = strand === 2 ? .2 + random() * .22 : .1 + random() * .06;
    const tone = tones[strand === 2 ? 1 + i % 3 : Math.floor(random() * 4)];
    return `glow(p, vec2(${x.toFixed(2)}, ${y.toFixed(2)}), ${radius.toFixed(3)}, ${tone}, ${(random() * 6.28).toFixed(2)}) * ${[1.15, .8, .13][strand]}`;
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), new THREE.ShaderMaterial({
    uniforms, depthWrite: false,
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec2 p; uniform float time, party;
      vec3 glow(vec2 p, vec2 at, float r, vec3 c, float phase) {
        float d = length(p - at) / r;
        float disc = smoothstep(1., .86, d) * (.55 + .45 * smoothstep(.3, .95, d));
        return c * disc * (.5 + party * .7) * (.78 + .22 * sin(time * 2.2 + phase));
      }
      void main() {
        vec3 night = mix(vec3(.004, .007, .022), vec3(.02, .042, .13), exp(-dot(p - vec2(0., .4), p - vec2(0., .4)) * .16));
        night += vec3(.075, .03, .012) * party * exp(-dot(p - vec2(0., .2), p - vec2(0., .2)) * .22);
        gl_FragColor = vec4(night + ${spots.join(' + ')}, 1.);
      }`,
  }));
  mesh.position.set(0, .3, -7);
  return { mesh, uniforms };
}

function createTable() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 });
  const c = canvas.getContext('2d');
  const random = makeRandom(8);
  c.fillStyle = '#2a1c16';
  c.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) {
    c.strokeStyle = random() > .5 ? `rgba(8,4,2,${random() * .35})` : `rgba(120,78,52,${random() * .2})`;
    c.lineWidth = .5 + random() * 2.5;
    const y = random() * 1024;
    c.beginPath();
    for (let x = 0; x <= 1024; x += 64) c.lineTo(x, y + Math.sin(x / 1024 * 6.283 + i * .3) * 5);
    c.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 9);
  map.anisotropy = 16;
  const table = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshPhysicalMaterial({ map, roughness: mode.assemble ? .36 : .6, clearcoat: mode.assemble ? .5 : 0, clearcoatRoughness: .25, specularIntensity: mode.assemble ? 1 : .18 }));
  table.rotation.x = -Math.PI / 2;
  table.position.set(0, TABLE, 5);
  table.receiveShadow = true;
  return table;
}

export const shakeAt = (t) => {
  const force = smooth(progress(t, CUES.enter + .1, CUES.storm + .2)) * (1 - easeOut(progress(t, CUES.storm + .9, CUES.storm + 1.9)));
  return force * Math.sin((t - CUES.enter) * 21);
};

export function createWorld(renderer) {
  const scene = new THREE.Scene();
  const { cube, environment } = createRoom(renderer);
  scene.environment = environment;
  scene.environmentIntensity = .55;

  const globe = createGlobe(cube);
  const penguin = createPenguin();
  const digits = createDigits();
  const snow = createSnow();

  globe.group.add(penguin.group, digits.group, snow.mesh);
  scene.add(globe.group);

  const confetti = createConfetti(digits.popTime);
  globe.group.add(confetti.mesh);
  const backdrop = createBackdrop();
  scene.add(backdrop.mesh, createTable());

  penguin.group.position.set(0, 0, 0);
  const stand = new THREE.Group();
  stand.position.set(.02, groundHeight(.02, .36) + .004, .36);
  stand.scale.setScalar(1.12);
  stand.add(penguin.group);
  globe.group.add(stand);
  digits.group.position.set(0, .3, -.02);
  digits.group.scale.setScalar(.385);

  // Şarların ipləri
  const threadMaterial = new THREE.MeshStandardMaterial({ color: '#dfe8ff', roughness: .5 });
  const threads = [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.0028, .0028, 1, 6), threadMaterial);
    globe.group.add(m);
    return m;
  });

  const shadowed = (light, size) => {
    light.castShadow = true;
    light.shadow.mapSize.set(size, size);
    light.shadow.bias = -.0004;
    light.shadow.normalBias = .012;
    light.shadow.radius = 3;
    Object.assign(light.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: .5, far: 16 });
    scene.add(light, light.target);
    return light;
  };
  const key = shadowed(new THREE.DirectionalLight('#ffe9cf', 2.5), 2048);
  const sky = shadowed(new THREE.DirectionalLight('#a9c4ff', 1.15), 1024);
  const rim = new THREE.DirectionalLight('#5e8dff', 2.2);
  rim.position.set(3.5, 2.2, -4);
  const glow = new THREE.PointLight('#ffb347', 0, 3.2, 1.6);
  glow.position.set(0, .66, .55);
  globe.group.add(glow);
  const hearth = new THREE.PointLight('#ff9b3d', .16, .7, 1.8);
  hearth.position.set(-.42, -.36, .36);
  globe.group.add(hearth);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(27, 9 / 16, .1, 60);
  const from = new THREE.Vector3(), to = new THREE.Vector3(), middle = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  function tie() {
    globe.group.updateMatrixWorld(true);
    const inverse = globe.group.matrixWorld.clone().invert();
    penguin.hand.getWorldPosition(to).applyMatrix4(inverse);
    threads.forEach((thread, i) => {
      const live = [digits.items[1][i], digits.items[0][i]].find((d) => d.holder.visible);
      thread.visible = Boolean(live) && penguin.group.visible;
      if (!thread.visible) return;
      from.set(0, -.56, 0);
      live.digit.localToWorld(from).applyMatrix4(inverse);
      thread.scale.set(1, from.distanceTo(to), 1);
      thread.position.copy(middle.addVectors(from, to).multiplyScalar(.5));
      thread.quaternion.setFromUnitVectors(up, from.clone().sub(to).normalize());
    });
  }

  // sample: [0..1) təsadüfi ədədlər; işığı və linzanı tərpədib yumşaq kölgə və dərinlik verir
  function update(t, sample = [.5, .5, .5, .2, .5, .5], look = 0) {
    const shake = shakeAt(t);
    globe.group.rotation.z = shake * .055;
    globe.group.position.set(shake * .06, Math.abs(shake) * .035, 0);
    globe.group.rotation.y = Math.sin(t * .35) * .05;

    globe.update(t);
    penguin.update(t, shake);
    digits.update(t, shake);
    snow.update(t);
    confetti.update(t);
    tie();

    const party = smooth(progress(t, CUES.drop, CUES.drop + .6));
    glow.intensity = party * (.8 + .1 * Math.sin(t * 6.28));
    backdrop.uniforms.time.value = t;
    backdrop.uniforms.party.value = party;
    hearth.intensity = .16 * clamp01(appear(t, CUES.land));

    key.position.set(-3.6 + (sample[0] - .5) * 1.7, 5.2 + (sample[1] - .5) * 1.7, 4.4);
    const a = sample[2] * 6.283, r = Math.sqrt(sample[3]) * .96;
    sky.position.set(Math.cos(a) * r * 7, Math.sqrt(1 - r * r) * 7 + .4, Math.sin(a) * r * 7);

    placeCamera(t, sample, look);
  }

  function placeCamera(t, sample, look) {
    const hook = easeOut(t / 2.2);
    const punch = Math.exp(-Math.max(0, t - CUES.drop) * 3.2) * (t >= CUES.drop ? 1 : 0);
    let distance, angle, height, aim;
    if (t < CUES.build && mode.assemble) {
      [distance, angle, height, aim] = [lerp(6.6, 9, hook), lerp(-.42, -.1, hook), .95, lerp(.02, -.16, hook)];
    } else if (t < CUES.enter) {
      const k = smooth(progress(t, CUES.build, CUES.enter));
      [distance, angle, height, aim] = [mode.assemble ? lerp(11.9, 11.2, k) : 8.7, lerp(-.38, .2, k), 1.15, -.2];
    } else {
      const k = smooth(progress(t, CUES.enter, CUES.enter + .9)), orbit = smooth(progress(t, CUES.drop, CUES.end));
      [distance, angle, height, aim] = [lerp(mode.assemble ? 11.2 : 8.7, 8.1, k) + orbit * .8 - punch * .9, lerp(.2, -.12, k) + orbit * .34, lerp(1.15, .75, k) + orbit * .25, lerp(-.2, -.12, k)];
    }
    // Əl kamerası kimi yüngül tərpəniş
    angle += Math.sin(t * .9) * .008 + look;
    height += Math.sin(t * 1.3) * .02;
    const lens = .035;
    camera.position.set(Math.sin(angle) * distance + (sample[4] - .5) * lens, height + (sample[5] - .5) * lens, Math.cos(angle) * distance);
    camera.lookAt(0, aim, 0);
  }

  return { scene, camera, update, stormAt };
}
