#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, startStaticServer, reviewUrl, REVIEW_VIEWPORT, ROOT } from './chrome.mjs';

const outDir = path.join(ROOT, 'checks', 'output');
fs.mkdirSync(outDir, { recursive: true });

const { server, origin } = await startStaticServer();
const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  await page.setViewport(REVIEW_VIEWPORT);
  const url = reviewUrl(origin);
  const errors = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.text().includes('favicon.ico')) errors.push(msg.text());
  });
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 20000 });
  await page.waitForFunction(() => window.periodZero?.engine, { timeout: 10000 });
  const shot = path.join(outDir, 'headless-review.png');
  await page.screenshot({ path: shot, type: 'png' });
  const info = await page.evaluate(() => {
    const { engine } = window.periodZero;
    return {
      seed: engine.seed,
      moduleIds: engine.modules.map((m) => m.id),
      width: engine.viewport.width,
      height: engine.viewport.height,
    };
  });
  if (errors.length) {
    throw new Error(`page errors:\n${errors.join('\n')}`);
  }
  if (!info.moduleIds.includes('horizon-veil')) {
    throw new Error('expected official horizon-veil module to be loaded');
  }
  console.log(`headless ok: ${shot} (${info.width}x${info.height}, modules=${info.moduleIds.join(',')})`);
} finally {
  await browser.close();
  server.close();
}
