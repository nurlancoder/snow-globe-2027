import * as THREE from 'three';
import { CUES, appear, makeRandom, spring } from './timeline.js';

// Hər rəqəm bir və ya bir neçə yumşaq xətdir; xəttin üstünə folqa şar "şişirdilir"
const STROKES = {
  2: [[[-.27, .24], [-.2, .43], [0, .5], [.2, .42], [.25, .2], [.1, -.06], [-.12, -.29], [-.27, -.48]],
      [[-.27, -.48], [0, -.48], [.29, -.48]]],
  0: [[[0, .5], [-.21, .38], [-.28, 0], [-.21, -.38], [0, -.5], [.21, -.38], [.28, 0], [.21, .38]]],
  6: [[[.2, .44], [.02, .5], [-.18, .36], [-.28, .04], [-.27, -.24], [-.12, -.46], [.08, -.49], [.25, -.36],
       [.27, -.15], [.13, .02], [-.07, .02], [-.24, -.12]]],
  7: [[[-.28, .48], [0, .48], [.28, .48]], [[.28, .48], [.14, .14], [0, -.16], [-.07, -.49]]],
};
const TUBE = 0.142;

//@show digits
// Rəqəm: əyri xəttin üstünə folqa şar şişirdilir
function balloon(char, foil) {
  const digit = new THREE.Group();
  for (const points of STROKES[char]) {
    const path = new THREE.CatmullRomCurve3(
      points.map(([x, y]) => new THREE.Vector3(x, y, 0)),
      char === '0');
    const tube = new THREE.TubeGeometry(path, 90, TUBE, 28);
    digit.add(new THREE.Mesh(tube, foil));

    for (const end of [0, 1]) {
      const round = new THREE.SphereGeometry(TUBE, 28, 20);
      const cap = new THREE.Mesh(round, foil);
      cap.position.copy(path.getPoint(end));
      digit.add(cap);
    }
  }
  digit.scale.z = 0.8;
  return digit;
}
//@end

// Folqanın tikiş yerindəki xırda qırışlar
function creaseTexture() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 256 });
  const c = canvas.getContext('2d');
  const random = makeRandom(7);
  c.fillStyle = '#808080';
  c.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 260; i++) {
    const seam = i % 2 ? 0 : 128;
    const x = random() * 1024;
    const reach = 14 + random() * 34;
    c.strokeStyle = random() > .5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.35)';
    c.lineWidth = 1.5 + random() * 3;
    for (const y of [seam, seam + 256]) {
      c.beginPath();
      c.moveTo(x, y - reach);
      c.quadraticCurveTo(x + random() * 8 - 4, y, x, y + reach);
      c.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.4, 1);
  texture.anisotropy = 8;
  return texture;
}

export function createDigits() {
  const group = new THREE.Group();
  const bumpMap = creaseTexture();
  const foil = (color, emissive) => new THREE.MeshPhysicalMaterial({
    color, emissive, metalness: 1, roughness: .2, bumpMap, bumpScale: 1.4, clearcoat: .6, clearcoatRoughness: .12, envMapIntensity: 1.9,
  });
  const silver = foil('#dcebff', '#16294d');
  const gold = foil('#ffb52e', '#3a1c00');

  const build = (text, material) => [...text].map((char, i) => {
    const digit = balloon(char, material);
    digit.position.x = (i - 1.5) * .81;
    const holder = new THREE.Group();
    holder.add(digit);
    holder.traverse((o) => { o.castShadow = true; });
    group.add(holder);
    return { holder, digit, index: i };
  });
  const oldYear = build('2026', silver);
  const newYear = build('2027', gold);

  const popTime = (i) => CUES.drop - 1.5 + i * .25;
  const bornTime = (i) => CUES.drop + i * .125;

  function place({ holder, digit, index }, size, t) {
    holder.visible = size > .001;
    digit.scale.set(size, size, size * .8);
    digit.position.y = Math.sin(t * 1.7 + index * 1.1) * .035 + (index % 2 ? .05 : -.03);
    digit.rotation.set(Math.sin(t * 1.1 + index) * .06, Math.sin(t * .9 + index * 2) * .16, Math.sin(t * 1.3 + index * 1.7) * .06);
  }

  function update(t, shake) {
    group.rotation.z = shake * .12;
    const shown = appear(t, CUES.digits);
    oldYear.forEach((d) => {
      const left = popTime(d.index) - t;
      const swell = left < .25 ? 1 + (.25 - left) * 1.1 : 1;
      place(d, left > 0 ? Math.max(0, appear(t, CUES.digits + d.index * .09) && shown) * swell : 0, t);
    });
    newYear.forEach((d) => place(d, spring((t - bornTime(d.index)) / .95, 2.6), t));
  }
  return { group, update, popTime, items: [oldYear, newYear] };
}
