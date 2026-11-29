// Shared helper for Through the Fog plan checks. Node built-ins only; no network.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export function runNode(relOrArgs, label) {
  const args = Array.isArray(relOrArgs) ? relOrArgs : [relOrArgs];
  const result = spawnSync(process.execPath, args, {
    cwd: ROOT,
    stdio: 'inherit',
    env: process.env,
    timeout: 50_000,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${label || args.join(' ')} exited ${result.status}`);
  }
}

export function runIfPresent(rel, label, nodeArgs = []) {
  if (!existsSync(path.join(ROOT, rel))) return { skipped: true, path: rel };
  runNode([...nodeArgs, rel], label || rel);
  return { skipped: false, path: rel };
}
