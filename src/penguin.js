import * as THREE from 'three';
import { CUES, appear, clamp01, lerp, makeRandom, progress, smooth } from './timeline.js';

const soft = (edge0, edge1, x) => smooth((x - edge0) / (edge1 - edge0));

// Tüklərin rəngi: tünd bel, ağ üz və qarın, çəhrayı yanaqlar
function coatTexture() {
  const [w, h] = [1024, 512];
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = canvas.getContext('2d');
  const image = c.createImageData(w, h);
  const random = makeRandom(3);
  const [back, white, blush] = [[34, 52, 96], [250, 250, 255], [255, 150, 160]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const phi = (x / w) * Math.PI * 2, theta = (y / h) * Math.PI;
    const px = -Math.cos(phi) * Math.sin(theta), py = Math.cos(theta), pz = Math.sin(phi) * Math.sin(theta);
    const eye = Math.min(Math.hypot((Math.abs(px) - .27) / .36, (py - .3) / .36), Math.hypot(px / .5, (py - .1) / .28));
    const belly = Math.hypot(px / .66, (py + .5) / .66);
    const inside = pz > 0 ? Math.max(soft(1.05, .95, eye), soft(1.05, .95, belly)) : 0;
    const cheek = pz > 0 ? soft(.17, .05, Math.hypot(Math.abs(px) - .47, (py - .06) * 1.25)) * .75 : 0;
    const grain = .93 + random() * .1;
    for (let k = 0; k < 3; k++) {
      image.data[(y * w + x) * 4 + k] = lerp(lerp(back[k], white[k], inside), blush[k], cheek) * grain;
    }
    image.data[(y * w + x) * 4 + 3] = 255;
  }
  c.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// Toxunma naxışı (papaq və şərf)
function knitTexture(repeatX, repeatY) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
  const c = canvas.getContext('2d');
  c.fillStyle = '#222';
  c.fillRect(0, 0, 64, 64);
  c.lineCap = 'round';
  for (const [color, width] of [['#777', 24], ['#ddd', 12]]) {
    c.strokeStyle = color;
    c.lineWidth = width;
    for (const y of [-64, 0, 64]) {
      c.beginPath(); c.moveTo(6, y + 4); c.lineTo(26, y + 52); c.stroke();
      c.beginPath(); c.moveTo(58, y + 4); c.lineTo(38, y + 52); c.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 8;
  return texture;
}

export function createPenguin() {
  const penguin = new THREE.Group();
  const mesh = (geometry, material, parent = penguin) => {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const wool = (color, rx, ry) => new THREE.MeshPhysicalMaterial({
    color, roughness: .95, bumpMap: knitTexture(rx, ry), bumpScale: 5, sheen: 1, sheenRoughness: .5, sheenColor: '#ffd9d0',
  });
  const orange = new THREE.MeshPhysicalMaterial({ color: '#ff9a2e', roughness: .38, clearcoat: .5 });
  const ink = new THREE.MeshPhysicalMaterial({ color: '#07080d', roughness: .06, clearcoat: 1 });
  const spark = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const fur = new THREE.MeshPhysicalMaterial({ roughness: .82, sheen: 1, sheenRoughness: .45, sheenColor: '#8fa8e8' });

  //@show penguin
  // Pinqvin: bir yumru bədən və iki parlaq göz
  const ball = new THREE.SphereGeometry(1, 96, 72);
  const body = mesh(ball, fur.clone());
  body.material.map = coatTexture();
  body.scale.set(.215, .235, .2);
  body.position.y = .235;

  const eyes = [-1, 1].map((side) => {
    const eye = mesh(ball, ink);
    eye.geometry = new THREE.SphereGeometry(.031, 32, 24);
    eye.position.set(side * .066, .305, .178);
    return eye;
  });

  const beak = mesh(ball, orange);
  beak.geometry = new THREE.SphereGeometry(.036, 32, 24);
  beak.scale.set(1.15, .62, 1.1);
  beak.position.set(0, .262, .205);
  //@end

  eyes.forEach((eye, i) => {
    const shine = new THREE.Mesh(new THREE.SphereGeometry(.0088, 12, 10), spark);
    shine.position.set(.009, .012, .024);
    const small = shine.clone();
    small.scale.setScalar(.5);
    small.position.set(-.01, -.01, .027);
    eye.add(shine, small);
    eye.rotation.y = (i ? 1 : -1) * .18;
  });

  // Gülən gözlər: ^ ^
  const smiles = [-1, 1].map((side) => {
    const arc = mesh(new THREE.TorusGeometry(.025, .0068, 12, 32, Math.PI), ink);
    arc.position.set(side * .068, .296, .2);
    arc.rotation.set(-.2, side * .34, 0);
    return arc;
  });

  const feet = [-1, 1].map((side) => {
    const foot = mesh(new THREE.SphereGeometry(.062, 32, 20), orange);
    foot.scale.set(1, .42, 1.3);
    foot.position.set(side * .092, .018, .08);
    return foot;
  });

  const wingMaterial = fur.clone();
  wingMaterial.color.set('#243763');
  const wings = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * .192, .255, .01);
    const wing = mesh(new THREE.SphereGeometry(.1, 32, 24), wingMaterial, pivot);
    wing.scale.set(.32, 1.05, .62);
    wing.position.y = -.08;
    penguin.add(pivot);
    return pivot;
  });

  // Papaq
  const hat = new THREE.Group();
  hat.position.set(0, .392, -.012);
  hat.rotation.x = -.1;
  const red = '#ff4d5e';
  mesh(new THREE.SphereGeometry(.166, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), wool(red, 26, 7), hat).scale.set(1, .82, .97);
  const brim = mesh(new THREE.TorusGeometry(.16, .031, 24, 80), wool('#fff3ea', 34, 3), hat);
  brim.rotation.x = Math.PI / 2;
  brim.scale.set(1, .97, 1.25);
  const pompom = new THREE.InstancedMesh(new THREE.SphereGeometry(.013, 8, 6),
    new THREE.MeshStandardMaterial({ color: '#fff6ef', roughness: 1 }), 260);
  const random = makeRandom(11), matrix = new THREE.Matrix4(), point = new THREE.Vector3();
  for (let i = 0; i < 260; i++) {
    point.setFromSphericalCoords(.034 + random() * .012, Math.acos(1 - 2 * (i + .5) / 260), i * 2.39996);
    pompom.setMatrixAt(i, matrix.makeTranslation(point.x, point.y + .158, point.z));
  }
  pompom.castShadow = true;
  hat.add(pompom);
  penguin.add(hat);

  // Şərf
  const scarf = mesh(new THREE.TorusGeometry(.186, .033, 24, 90), wool(red, 40, 4));
  scarf.rotation.x = Math.PI / 2 - .06;
  scarf.scale.set(1.08, 1.02, 1.05);
  scarf.position.y = .178;
  const tail = mesh(new THREE.CapsuleGeometry(.031, .085, 8, 20), wool(red, 8, 5));
  tail.scale.z = .55;
  tail.position.set(.088, .112, .186);
  tail.rotation.set(-.12, .3, .16);

  const BLINKS = [.9, 3.4, 6.7, 7.9, 13.6, 15.7, 17.2];

  function update(t, shake) {
    const size = appear(t, CUES.penguin);
    penguin.visible = size > .001;

    // Sevinc: hər musiqi vuruşunda (0.5 s) bir hoppanış
    const joy = smooth(progress(t, CUES.drop + .3, CUES.drop + .8));
    const beat = ((t / .5) % 1 + 1) % 1;
    const air = joy * Math.max(0, Math.sin(beat * Math.PI));
    const landing = joy * smooth(1 - Math.min(beat, 1 - beat) * 6);
    const breath = Math.sin(t * 3) * .012;
    const stretch = 1 + breath + air * .06 - landing * .13;
    penguin.scale.set(size * (2 - stretch), size * stretch, size * (2 - stretch));
    penguin.position.y = air * .095;

    const worry = smooth(progress(t, CUES.enter, CUES.storm + .2)) * (1 - smooth(progress(t, CUES.drop - .2, CUES.drop + .2)));
    penguin.rotation.z = shake * .3 + Math.sin(t * 1.4) * .025 + joy * Math.sin(t * Math.PI * 2) * .07;
    penguin.rotation.y = Math.sin(t * .8) * .14 * (1 - worry);
    penguin.rotation.x = -.05 - worry * .08;

    const blink = Math.max(...BLINKS.map((b) => clamp01(1 - Math.abs(t - b) / .09)));
    const laughing = t > CUES.drop + .75 && t < CUES.drop + 3.1;
    const open = 1 + worry * .22;
    eyes.forEach((eye) => eye.scale.set(open, open * (1 - blink * .88), 1));
    eyes.forEach((eye) => { eye.visible = !laughing; });
    smiles.forEach((arc) => { arc.visible = laughing; });
    beak.scale.y = .62 + (worry + air) * .3;

    const flap = joy * (1.9 + Math.sin(t * Math.PI * 4) * .55);
    wings[0].rotation.z = -.28 - flap - worry * (.8 + Math.sin(t * 40) * .1);
    // Sağ qanad şarların ipini tutur
    const holds = smooth(progress(t < CUES.build ? 99 : t, CUES.digits, CUES.digits + .4));
    wings[1].rotation.z = .28 + holds * 1.75 + joy * Math.sin(t * Math.PI * 4) * .22;
    feet.forEach((foot, i) => { foot.rotation.x = air * (i ? .5 : .35); });
    tail.rotation.z = .16 + Math.sin(t * 2.1) * .06 + shake * .6 + air * .5;
  }

  const hand = new THREE.Object3D();
  hand.position.set(0, -.18, 0);
  wings[1].add(hand);
  return { group: penguin, update, hand };
}
