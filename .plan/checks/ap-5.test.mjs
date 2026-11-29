import { test } from 'node:test';
import { runNode } from './run-repo-check.mjs';

test('npm run check: lint, headless, determinism, frame budget', () => {
  runNode('checks/run-all.mjs', 'npm run check');
});
