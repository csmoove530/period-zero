#!/usr/bin/env node
// Minimal preview renderer (the full harness is task P0-06).
// usage: node checks/preview.mjs out-dir "name=query" ...   e.g. "noon-haze=hour=12&sky=haze"
// Network is blocked except the local static server; no submission code runs outside this sandboxed page.
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, startStaticServer, REVIEW_VIEWPORT } from './chrome.mjs';

const [outDir, ...jobs] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const { server, origin } = await startStaticServer();
const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  await page.setViewport(REVIEW_VIEWPORT);
  await page.setRequestInterception(true);
  page.on('request', (r) => (r.url().startsWith(origin) || r.url().startsWith('data:') ? r.continue() : r.abort()));
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('favicon')) errors.push(m.text()); });
  for (const job of jobs) {
    const [name, query] = job.split('=', 2).length === 2 && job.indexOf('=') > 0
      ? [job.slice(0, job.indexOf('=')), job.slice(job.indexOf('=') + 1)] : [job, ''];
    await page.goto(`${origin}/index.html?review=1&still=1&seed=period-zero-review&time=0&${query}`, { waitUntil: 'networkidle0', timeout: 20000 });
    await page.waitForFunction(() => window.periodZero?.engine, { timeout: 10000 });
    await page.screenshot({ path: path.join(outDir, `${name}.png`), type: 'png' });
    console.log('wrote', `${name}.png`);
  }
  if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; } else console.log('no page errors');
} finally {
  await browser.close();
  server.close();
}
