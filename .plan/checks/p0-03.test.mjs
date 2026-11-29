import { test } from 'node:test';
import { runNode, runIfPresent } from './run-repo-check.mjs';

test('npm run check: lint, headless, determinism, frame budget', () => {
  runNode('checks/run-all.mjs', 'npm run check');
});

test('checks/sentiment.test.mjs if present on this tree', (t) => {
  const r = runIfPresent('checks/sentiment.test.mjs');
  if (r.skipped) t.skip(r.path + ' is not in this tree yet');
});
