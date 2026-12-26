import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
const out = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const [name, width, height] of [['desktop', 1440, 810], ['mobile', 390, 844]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log('ERR', e.message));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 300)));
  await page.goto(pathToFileURL('qar-kuresi.html').href);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${out}/live-${name}-1.png` });
  await page.locator('canvas').click();
  await page.waitForTimeout(5500);
  await page.screenshot({ path: `${out}/live-${name}-2.png` });
  await page.close();
}
await browser.close();
