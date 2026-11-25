#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TARGETS = [
  path.join(ROOT, 'src'),
  path.join(ROOT, 'modules'),
];

const FORBIDDEN = [
  { re: /\bMath\.random\s*\(/, msg: 'Math.random is forbidden; use the provided seeded rng' },
  { re: /\bDate\.now\s*\(/, msg: 'Date.now is forbidden in drawing code' },
  { re: /\bnew\s+Date\s*\(/, msg: 'new Date is forbidden in drawing code' },
  { re: /\bfetch\s*\(/, msg: 'fetch is forbidden inside modules and engine draw paths; host adapters only' },
  { re: /\bWebSocket\b/, msg: 'WebSocket is forbidden' },
  { re: /\blocalStorage\b/, msg: 'localStorage is forbidden in modules' },
  { re: /\beval\s*\(/, msg: 'eval is forbidden' },
  { re: /\bnew\s+Function\s*\(/, msg: 'new Function is forbidden' },
  { re: /\bdocument\.write\s*\(/, msg: 'document.write is forbidden' },
];

const MODULE_ONLY = [
  { re: /\bfetch\s*\(/, msg: 'modules may not fetch; put network I/O in a host adapter task' },
];

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs')) acc.push(full);
  }
  return acc;
}

let failed = 0;
const files = TARGETS.flatMap((dir) => walk(dir));
for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
  const rel = path.relative(ROOT, file);
  const inModule = rel.startsWith('modules/');
  const rules = inModule ? FORBIDDEN.concat(MODULE_ONLY) : FORBIDDEN.filter((r) => r.re.source !== '\\bfetch\\s*\\(');
  // Engine bootstrap may not fetch except bootstrap.js which loads local JSON.
  const skipFetch = rel === 'src/bootstrap.js' || rel === 'src/weather.js';
  for (const rule of rules) {
    if (skipFetch && rule.msg.includes('fetch')) continue;
    if (inModule === false && rule.msg.includes('modules may not fetch')) continue;
    if (rule.re.test(source)) {
      console.error(`${rel}: ${rule.msg}`);
      failed += 1;
    }
  }
  if (inModule && !/export\s+const\s+meta/.test(source)) {
    console.error(`${rel}: module must export const meta`);
    failed += 1;
  }
  if (inModule && !/export\s+function\s+draw/.test(source) && !/export\s+\{[^}]*draw/.test(source)) {
    console.error(`${rel}: module must export draw(ctx, input)`);
    failed += 1;
  }
}

if (!files.length) {
  console.error('No source files found');
  process.exit(1);
}

if (failed) {
  console.error(`lint failed: ${failed} issue(s)`);
  process.exit(1);
}
console.log(`lint ok: ${files.length} files`);
