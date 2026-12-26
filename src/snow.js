import * as THREE from 'three';
import { CUES, clamp01, makeRandom, progress, smooth } from './timeline.js';
import { GROUND } from './globe.js';

const COUNT = 2600, RADIUS = .93, STEP = 1 / 240;

export const stormAt = (t) => smooth(progress(t, CUES.storm, CUES.storm + .9)) * (1 - smooth(progress(t, CUES.drop - .35, CUES.drop + 1.6)));

// Küləyin və düşmənin yolunu əvvəlcədən toplayırıq ki, hər kadr ayrıca hesablana bilsin
const table = (speed) => {
  const sums = [0];
  for (let i = 1; i <= 70 / STEP; i++) sums.push(sums[i - 1] + speed(i * STEP) * STEP);
  return (t) => sums[Math.max(0, Math.min(sums.length - 1, Math.round(t / STEP)))];
};

//@show snow
// Qar: hər dənəciyin öz bucağı, ölçüsü və sürəti var
export function createSnow() {
  const random = makeRandom(2027);
  const flakes = Array.from({ length: COUNT }, () => ({
    angle: random() * Math.PI * 2,
    radius: Math.sqrt(random()),
    height: random(),
    size: .0032 + random() ** 3 * .0065,
    rate: .6 + random() * .8,
  }));
  const flake = new THREE.IcosahedronGeometry(1, 1);
  const white = new THREE.MeshStandardMaterial({
    color: '#fff', emissive: '#7f9fd8', emissiveIntensity: .45,
  });
  const mesh = new THREE.InstancedMesh(flake, white, COUNT);
  //@end
  mesh.frustumCulled = false;

  const swirl = table((t) => .12 + stormAt(t) * 7.5);
  const fall = table((t) => .085 - stormAt(t) * .55);
  const matrix = new THREE.Matrix4();

  function update(t) {
    const storm = stormAt(t);
    const calm = smooth(progress(t, CUES.land, CUES.land + 1)) || (t < CUES.build ? 1 : 0);
    const spin = swirl(t), drop = fall(t);
    flakes.forEach((f, i) => {
      const y01 = (((f.height - drop * f.rate) % 1) + 1) % 1;
      const y = GROUND + y01 * (RADIUS - GROUND) * .985;
      const edge = Math.sqrt(Math.max(0, RADIUS ** 2 - y ** 2));
      const angle = f.angle + spin * (1.35 - f.radius * .6) * f.rate;
      const r = f.radius * edge;
      // Sakit havada dənəciklərin yalnız bir hissəsi görünür
      const shown = clamp01((i < 620 ? calm : 0) + storm * 1.4 - (i / COUNT) * .4);
      const edgeFade = clamp01(y01 * 14) * clamp01((1 - y01) * 14);
      const s = f.size * shown * edgeFade * (1 + storm * .5);
      matrix.makeScale(s, s, s);
      matrix.setPosition(Math.cos(angle) * r, y, Math.sin(angle) * r);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, update };
}

// Şar partlayanda folqa parçaları, sonra qızılı konfetti
export function createConfetti(popTime) {
  const random = makeRandom(99);
  const BITS = 44, GOLD = 260, total = BITS * 4 + GOLD;
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.022, .013),
    new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, metalness: .85, roughness: .25 }), total);
  mesh.frustumCulled = false;
  const golds = ['#ffc23d', '#ffe39a', '#ff9f2e', '#7fb4ff', '#ffffff'], blues = ['#8fb8ff', '#dbe8ff', '#5f8fe6'];
  const color = new THREE.Color();
  const bits = Array.from({ length: total }, (_, i) => {
    const pop = i < BITS * 4;
    mesh.setColorAt(i, color.set(pop ? blues[i % 3] : golds[i % 5]));
    const angle = random() * 6.283, up = random() * 2 - 1;
    return { pop, digit: Math.floor(i / BITS), angle, up, power: .15 + random() * .3, a: random(), b: random(), c: random(), spin: 3 + random() * 7 };
  });
  const dummy = new THREE.Object3D();

  function update(t) {
    bits.forEach((bit, i) => {
      let size = 0;
      if (bit.pop) {
        const age = t - popTime(bit.digit);
        if (age > 0 && age < 1.1) {
          const out = 1 - Math.exp(-7 * age);
          const flat = Math.sqrt(1 - bit.up ** 2) * bit.power * out;
          dummy.position.set((bit.digit - 1.5) * .3 + Math.cos(bit.angle) * flat, .3 + bit.up * bit.power * out - age * age * .4, Math.sin(bit.angle) * flat);
          size = 1 - age / 1.1;
        }
      } else {
        const age = t - CUES.drop - .15 - bit.a * 2.2;
        if (age > 0) {
          const y = .84 - age * (.2 + bit.b * .12);
          const r = Math.sqrt(bit.c) * Math.sqrt(Math.max(0, .85 - y * y)) * .92;
          dummy.position.set(Math.cos(bit.angle + age * .4) * r, y, Math.sin(bit.angle + age * .4) * r);
          size = Math.min(1, age * 5) * clamp01((y - GROUND - .02) * 12);
        }
      }
      dummy.scale.setScalar(size);
      dummy.rotation.set(t * bit.spin + bit.a * 6, t * bit.spin * .7 + bit.b * 6, bit.c * 6);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, update };
}
