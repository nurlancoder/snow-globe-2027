// node video/still.mjs <samples> t1 t2 ...  -> video/out/sheet.png
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
const [samples, ...times] = process.argv.slice(2).map(Number);
mkdirSync('video/out', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 600)));
page.on('pageerror', (e) => console.log('ERR', e.message));
await page.goto(pathToFileURL('video/video.html').href);
const start = Date.now();
for (const [i, t] of times.entries()) {
  await page.evaluate(([t, o]) => window.frame(t, o), [t, { samples, shutter: 1 / 60 }]);
  await page.screenshot({ path: `video/out/s${i}.jpg`, type: 'jpeg', quality: 95 });
}
console.log('longest line', await page.evaluate(() => window.longest), (Date.now() - start) / times.length, 'ms/frame');
await browser.close();
const columns = Math.min(4, times.length), rows = Math.ceil(times.length / columns);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', 'video/out/s%d.jpg', '-frames:v', '1', '-vf', `scale=460:-1,tile=${columns}x${rows}`, '-update', '1', 'video/out/sheet.png']);
