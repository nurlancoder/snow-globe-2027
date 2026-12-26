// node video/render.mjs <qovluq> <hissə> <hissələrin sayı>   -> f0000.jpg ...
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [folder, part, parts] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])];
const FPS = 30, TOTAL = 18 * FPS;
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('pageerror', (e) => { console.error(e.message); process.exit(1); });
await page.goto(pathToFileURL('video/video.html').href);
for (let i = Math.floor(TOTAL * part / parts); i < Math.floor(TOTAL * (part + 1) / parts); i++) {
  const path = `${folder}/f${String(i).padStart(4, '0')}.jpg`;
  if (existsSync(path)) continue;
  const t = i / FPS;
  const samples = t > 9.3 && t < 13.4 ? 36 : 20;
  await page.evaluate(([time, o]) => window.frame(time, o), [t, { samples, shutter: .5 / FPS }]);
  await page.screenshot({ path, type: 'jpeg', quality: 98 });
}
await browser.close();
console.log('hissə', part, 'hazırdır');
