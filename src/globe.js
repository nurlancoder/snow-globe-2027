import * as THREE from 'three';
import { CUES, appear, lerp, makeRandom, progress, smooth } from './timeline.js';

export const GROUND = -0.5;          // qarın səviyyəsi
export const TABLE = -1.36;          // masanın səviyyəsi

const hills = (x, z) => .035 * Math.sin(x * 3.1 + 1) * Math.cos(z * 2.7) + .02 * Math.sin(x * 7 + z * 5);
export const groundHeight = (x, z) => GROUND + hills(x, z) * smooth((.86 - Math.hypot(x, z)) / .4);

function woodTexture() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 });
  const c = canvas.getContext('2d');
  const random = makeRandom(21);
  c.fillStyle = '#6b3d22';
  c.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 420; i++) {
    const y = random() * 512, wave = 3 + random() * 9;
    c.strokeStyle = random() > .5 ? `rgba(35,15,6,${.08 + random() * .22})` : `rgba(190,120,70,${.05 + random() * .14})`;
    c.lineWidth = .6 + random() * 3;
    c.beginPath();
    for (let x = 0; x <= 1024; x += 32) c.lineTo(x, y + Math.sin(x / 1024 * Math.PI * 2 + i) * wave);
    c.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function plaqueTexture(text) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 256 });
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 1024, 256);
  c.fillStyle = c.strokeStyle = '#101010';
  c.lineWidth = 7;
  c.strokeRect(26, 26, 972, 204);
  c.font = '800 104px "Nunito Variable", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 512, 134);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

const glassMaterial = (room, side) => new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side,
  blending: THREE.AdditiveBlending,
  uniforms: { room: { value: room }, power: { value: 1 } },
  vertexShader: `
    varying vec3 facing, world;
    void main() {
      world = (modelMatrix * vec4(position, 1.)).xyz;
      facing = mat3(modelMatrix) * normal;
      gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
    }`,
  fragmentShader: `
    uniform samplerCube room;
    uniform float power;
    varying vec3 facing, world;

    //@show globe
    // Şüşə: kənarlar işığı daha çox əks etdirir
    void main() {
      vec3 eye = normalize(world - cameraPosition);
      vec3 n = normalize(facing);
      if (!gl_FrontFacing) n = -n;

      float rim = pow(1. - abs(dot(eye, n)), 4.);
      vec3 ray = reflect(eye, n);
      vec3 light = textureCubeLodEXT(room, ray, 3.2).rgb;

      light *= (.022 + rim * .8) * power;
      gl_FragColor = vec4(light, 1.);
    }
    //@end`,
});

function createBase() {
  const base = new THREE.Group();
  const map = woodTexture();
  map.repeat.set(3, 1);
  const wood = new THREE.MeshPhysicalMaterial({ map, roughness: .42, clearcoat: .7, clearcoatRoughness: .18 });
  const brass = new THREE.MeshPhysicalMaterial({ color: '#e0a54a', metalness: 1, roughness: .24 });
  const outline = [[0, -1.36], [1.0, -1.36], [1.05, -1.33], [1.06, -1.26], [1.03, -1.21], [.97, -1.18], [.94, -1.1],
    [.93, -.92], [.95, -.82], [.93, -.76], [.86, -.735], [.7, -.73], [0, -.73]].map(([r, y]) => new THREE.Vector2(r, y));
  const curve = new THREE.SplineCurve(outline.slice(1, -1)).getPoints(90);
  const body = new THREE.Mesh(new THREE.LatheGeometry([outline[0], ...curve, outline.at(-1)], 160), wood);
  body.castShadow = body.receiveShadow = true;
  base.add(body);
  for (const [radius, y, tube] of [[.735, -.71, .034], [.985, -1.185, .014]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 24, 160), brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    ring.castShadow = true;
    base.add(ring);
  }
  const plaque = new THREE.Mesh(
    new THREE.CylinderGeometry(.952, .952, .2, 64, 1, true, -.42, .84),
    new THREE.MeshPhysicalMaterial({ color: '#ffd382', metalness: .65, roughness: .42, envMapIntensity: 2, map: plaqueTexture('nurlantechlife') }));
  plaque.position.y = -1.0;
  base.add(plaque);
  return base;
}

function createGround() {
  const snow = new THREE.MeshPhysicalMaterial({ color: '#f1f6ff', roughness: .88, sheen: .5, sheenColor: '#bcd2ff', sheenRoughness: .4 });
  const top = new THREE.CircleGeometry(1, 128, 0, Math.PI * 2);
  const rings = new THREE.RingGeometry(.0001, .855, 128, 48);
  const position = rings.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = -position.getY(i);
    position.setXYZ(i, x, groundHeight(x, z), z);
  }
  rings.computeVertexNormals();
  top.dispose();
  const ground = new THREE.Group();
  const surface = new THREE.Mesh(rings, snow);
  surface.receiveShadow = true;
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(.985, 96, 32, 0, Math.PI * 2, Math.acos(GROUND / .985), Math.PI - Math.acos(GROUND / .985)), snow);
  ground.add(surface, bowl);
  return { ground, snow };
}

function createTree(height, seed, snow, bulbs) {
  const tree = new THREE.Group();
  const random = makeRandom(seed);
  const needles = new THREE.MeshStandardMaterial({ color: '#1f6b50', roughness: .85 });
  const layers = 5;
  const cone = (radius, tall, lift, frill) => {
    const geometry = new THREE.ConeGeometry(radius, tall, 72, 10, true);
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const down = .5 - y / tall, angle = Math.atan2(z, x);
      const wave = 1 + frill * down ** 2 * Math.sin(angle * 9 + lift * 30);
      p.setXYZ(i, x * wave, y - down ** 3 * tall * .18 * (1 + .6 * Math.sin(angle * 9 + lift * 30)), z * wave);
    }
    geometry.computeVertexNormals();
    return geometry;
  };
  for (let i = 0; i < layers; i++) {
    const k = i / (layers - 1), radius = lerp(.36, .13, k) * height, y = lerp(.24, .86, k) * height, tall = .4 * height;
    const branch = new THREE.Mesh(cone(radius, tall, i, .12), needles);
    const cover = new THREE.Mesh(cone(radius * .8, tall * .82, i, .2), snow);
    branch.position.y = y;
    cover.position.y = y + tall * .125;
    needles.side = THREE.DoubleSide;
    tree.add(branch, cover);
    for (let b = 0; b < 7 - i; b++) {
      const angle = (b / (7 - i)) * Math.PI * 2 + random() * .5 + i;
      bulbs.push({ tree, at: new THREE.Vector3(Math.cos(angle) * radius * 1.02, y - tall * .52, Math.sin(angle) * radius * 1.02), tone: Math.floor(random() * 4), phase: random() * 6.28 });
    }
  }
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.045 * height, .06 * height, .2 * height, 20), new THREE.MeshStandardMaterial({ color: '#5a3822', roughness: .9 }));
  trunk.position.y = .06 * height;
  tree.add(trunk);
  tree.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return tree;
}

function createHouse(snow) {
  const house = new THREE.Group();
  const map = woodTexture();
  map.rotation = Math.PI / 2;
  const wall = new THREE.MeshStandardMaterial({ map, color: '#ffcfa8', roughness: .8 });
  const window = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb14a', emissiveIntensity: 3 });
  const add = (geometry, material, x, y, z) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    house.add(m);
    return m;
  };
  add(new THREE.BoxGeometry(.32, .2, .26), wall, 0, .1, 0);
  const gable = new THREE.Shape([new THREE.Vector2(-.16, 0), new THREE.Vector2(.16, 0), new THREE.Vector2(0, .14)]);
  add(new THREE.ExtrudeGeometry(gable, { depth: .26, bevelEnabled: false }), wall, 0, .2, -.13);
  for (const side of [-1, 1]) {
    const roof = add(new THREE.CapsuleGeometry(.022, .22, 8, 20), snow, side * .092, .283, 0);
    roof.scale.z = 7.6;
    roof.rotation.z = side * .85;
  }
  add(new THREE.BoxGeometry(.05, .13, .05), new THREE.MeshStandardMaterial({ color: '#8d4a3a', roughness: .9 }), .09, .35, -.05);
  add(new THREE.SphereGeometry(.036, 20, 14), snow, .09, .42, -.05).scale.y = .5;
  for (const x of [-.085, .085]) add(new THREE.BoxGeometry(.07, .075, .012), window, x, .115, .13);
  add(new THREE.BoxGeometry(.062, .12, .014), new THREE.MeshStandardMaterial({ color: '#7a2f2f', roughness: .6 }), 0, .06, .13);
  return { house, window };
}

export function createGlobe(room) {
  const globe = new THREE.Group();
  const base = createBase();
  const glass = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 120), glassMaterial(room, THREE.FrontSide));
  const inner = new THREE.Mesh(new THREE.SphereGeometry(.985, 160, 120), glassMaterial(room, THREE.BackSide));
  inner.material.uniforms.power.value = .45;
  outer.renderOrder = 10;
  inner.renderOrder = 1;
  glass.add(inner, outer);

  const land = new THREE.Group();
  const { ground, snow } = createGround();
  land.add(ground);
  const bulbs = [];
  for (const [x, z, height, seed] of [[-.5, -.3, .8, 5], [.55, -.22, .7, 9], [.3, -.56, .58, 14], [-.16, -.6, .5, 17]]) {
    const tree = createTree(height, seed, snow, bulbs);
    tree.position.set(x, groundHeight(x, z) - .02, z);
    tree.rotation.y = seed;
    land.add(tree);
  }
  const { house, window } = createHouse(snow);
  house.position.set(-.5, groundHeight(-.5, .16) - .012, .14);
  house.rotation.y = .5;
  land.add(house);

  // Ağacların işıqları
  const tones = ['#ffc14d', '#ff5d6c', '#59b8ff', '#fff0c9'].map((c) => new THREE.Color(c));
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(.0125, 14, 10), new THREE.MeshBasicMaterial(), bulbs.length);
  const matrix = new THREE.Matrix4(), color = new THREE.Color();
  globe.updateMatrixWorld(true);
  bulbs.forEach(({ tree, at }, i) => {
    tree.updateMatrix();
    at.applyMatrix4(tree.matrix);
    lamps.setMatrixAt(i, matrix.makeTranslation(at.x, at.y, at.z));
  });
  land.add(lamps);
  globe.add(base, land, glass);

  function update(t) {
    const baseSize = appear(t, CUES.base), landSize = appear(t, CUES.land);
    base.scale.setScalar(baseSize);
    base.position.y = TABLE * (1 - baseSize);
    glass.scale.setScalar(appear(t, CUES.glass));
    land.visible = landSize > .001;
    land.scale.set(1, Math.max(.001, landSize), 1);
    land.position.y = GROUND * (1 - landSize) * .9;
    const party = smooth(progress(t, CUES.drop, CUES.drop + .5));
    bulbs.forEach(({ tone, phase }, i) => {
      const twinkle = .55 + .45 * Math.sin(t * (party ? 6.28 : 2) + phase);
      lamps.setColorAt(i, color.copy(tones[tone]).multiplyScalar(lerp(.55, 3.4, party) * (.35 + twinkle)));
    });
    lamps.instanceColor.needsUpdate = true;
    window.emissiveIntensity = 2.6 + party * 2 + Math.sin(t * 9) * .15;
  }
  return { group: globe, update };
}
