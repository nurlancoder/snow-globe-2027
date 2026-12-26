// Bütün hərəkət yalnız vaxtdan (t, saniyə) asılıdır: eyni t həmişə eyni kadrı verir.
export const CUES = {
  build: 2,        // boş masa, kod yazılmağa başlayır
  base: 2.3,       // taxta altlıq
  glass: 2.95,     // şüşə
  land: 4.4,       // qar, ağaclar, ev
  penguin: 5.9,    // pinqvin
  digits: 7.4,     // 2026 şarları
  enter: 9.0,      // "npm run 2027"
  storm: 9.5,      // qar fırtınası
  drop: 12,        // 2027
  end: 18,
};

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const progress = (t, from, to) => clamp01((t - from) / (to - from));
export const smooth = (x) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
export const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;

// Yay kimi açılma: hədəfi bir az keçir, sonra yerinə oturur
export const spring = (x, wobble = 2.2) => (x <= 0 ? 0
  : 1 - Math.exp(-6 * x) * Math.cos(wobble * Math.PI * x));

// Videoda səhnə sıfırdan qurulur, canlı səhifədə isə hamısı əvvəldən hazırdır
export const mode = { assemble: true };
export const appear = (t, cue) => (!mode.assemble || t < CUES.build ? 1 : spring((t - cue) / 0.8));

export function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let x = Math.imul(state ^ (state >>> 15), 1 | state);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
