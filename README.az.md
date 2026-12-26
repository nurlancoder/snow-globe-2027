# 2027 qar kürəsi

Three.js ilə yazılmış 3D qar kürəsi. Model və şəkil faylı yoxdur: pinqvin, ev, ağaclar, şarlar və bütün teksturalar kodla yaranır.

**Tez bax:** `qar-kuresi.html` faylını ikiqat kliklə aç (internet lazım deyil).

- Klik, toxunuş və ya Space: silkələ, 2027 gəlsin
- R: əvvəldən, F: tam ekran, siçan: kamera

**Kodu dəyişmək üçün** (Node.js lazımdır):

    npm install
    npm run 2027

Sonra brauzerdə http://127.0.0.1:8000/qar-kuresi.html aç.

| Fayl | Nə edir |
|---|---|
| `src/timeline.js` | Hadisələrin vaxtı və hərəkət əyriləri |
| `src/globe.js` | Şüşə, taxta altlıq, qar, ağaclar, ev |
| `src/penguin.js` | Pinqvin və onun hərəkətləri |
| `src/digits.js` | 2026 və 2027 folqa şarları |
| `src/snow.js` | Qar, fırtına, konfetti |
| `src/world.js` | İşıq, arxa fon, kamera |
| `src/render.js` | Kadrın yığılması, parıltı, rəng |
| `video/` | Reel montajı, səs və render |

Videonu yenidən yaratmaq: `node video/render.mjs kadrlar 0 1`, sonra `python video/audio.py ses.wav` (numpy lazımdır), sonra ffmpeg.

İstifadə olunan açıq layihələr: three.js (MIT), Nunito və JetBrains Mono şriftləri (SIL OFL).
