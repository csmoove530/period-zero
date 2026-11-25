#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const steps = ['lint.mjs', 'run-headless.mjs', 'determinism.mjs', 'frame-budget.mjs'];
for (const step of steps) {
  console.log(`\n--- ${step} ---`);
  const result = spawnSync(process.execPath, [path.join(dir, step)], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
console.log('\nall checks passed');
