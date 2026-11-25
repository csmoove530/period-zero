#!/usr/bin/env node
import { launchBrowser, startStaticServer, reviewUrl, REVIEW_VIEWPORT, FRAME_BUDGET_MS } from './chrome.mjs';

const { server, origin } = await startStaticServer();
const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  await page.setViewport(REVIEW_VIEWPORT);
  await page.goto(reviewUrl(origin, { seed: 'period-zero-review', time: 8 }), {
    waitUntil: 'networkidle0',
    timeout: 20000,
  });
  await page.waitForFunction(() => window.periodZero?.engine, { timeout: 10000 });
  const result = await page.evaluate(async (budget) => {
    const { measureFrame } = await import('/src/engine.js');
    return measureFrame(window.periodZero.engine, 8, 12);
  }, FRAME_BUDGET_MS);
  if (result.medianMs > FRAME_BUDGET_MS) {
    throw new Error(`frame budget failed: median ${result.medianMs.toFixed(2)}ms > ${FRAME_BUDGET_MS}ms at 1280x720`);
  }
  console.log(`frame budget ok: median ${result.medianMs.toFixed(2)}ms, max ${result.maxMs.toFixed(2)}ms (limit ${FRAME_BUDGET_MS}ms)`);
} finally {
  await browser.close();
  server.close();
}
