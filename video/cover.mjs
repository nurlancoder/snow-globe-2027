// node video/cover.mjs <fayl.png>
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('pageerror', (e) => console.log('ERR', e.message));
await page.goto(pathToFileURL('video/video.html').href);
await page.evaluate(() => window.cover());
await page.screenshot({ path: process.argv[2] });
await browser.close();
