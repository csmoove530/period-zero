#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, startStaticServer, reviewUrl, REVIEW_VIEWPORT, ROOT } from './chrome.mjs';

function pixels(pngBuf) {
  return pngBuf;
}

function equalBuffers(a, b) {
  if (a.length !== b.length) return false;
  return a.compare(b) === 0;
}

const outDir = path.join(ROOT, 'checks', 'output');
fs.mkdirSync(outDir, { recursive: true });
const { server, origin } = await startStaticServer();
const browser = await launchBrowser();
try {
  const captures = [];
  for (const label of ['a', 'b']) {
    const page = await browser.newPage();
    await page.setViewport(REVIEW_VIEWPORT);
    await page.goto(reviewUrl(origin, { seed: 'period-zero-review', time: 12 }), {
      waitUntil: 'networkidle0',
      timeout: 20000,
    });
    await page.waitForFunction(() => window.periodZero?.engine, { timeout: 10000 });
    const buf = await page.screenshot({ type: 'png', encoding: 'binary' });
    fs.writeFileSync(path.join(outDir, `determinism-${label}.png`), buf);
    captures.push(Buffer.from(buf));
    await page.close();
  }
  if (!equalBuffers(captures[0], captures[1])) {
    throw new Error('determinism failed: two renders with the same seed and time differed');
  }
  // A different seed must change the image, otherwise the check is vacuous.
  const page = await browser.newPage();
  await page.setViewport(REVIEW_VIEWPORT);
  await page.goto(reviewUrl(origin, { seed: 'period-zero-other', time: 12 }), {
    waitUntil: 'networkidle0',
    timeout: 20000,
  });
  await page.waitForFunction(() => window.periodZero?.engine, { timeout: 10000 });
  const other = Buffer.from(await page.screenshot({ type: 'png', encoding: 'binary' }));
  fs.writeFileSync(path.join(outDir, 'determinism-other-seed.png'), other);
  if (equalBuffers(captures[0], other)) {
    throw new Error('determinism check is vacuous: a different seed produced the same pixels');
  }
  console.log('determinism ok: identical seed+time match, different seed diverges');
} finally {
  await browser.close();
  server.close();
}
