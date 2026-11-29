/**
 * Manifest-based composer (contract v2).
 * modules/manifest.json lists layers; z comes from the slot map, so parallel
 * layer submissions add one file and one manifest line, never touching bootstrap.js.
 * Entries that share a slot are variants: one is shown per held round (rotation).
 */
import { hashString } from './rng.js';
import { slotZ } from './slots.js';

export async function loadManifest(url = './modules/manifest.json') {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to load ${url}`);
  const manifest = await response.json();
  if (!manifest || !Array.isArray(manifest.layers)) throw new Error('manifest.layers must be an array');
  return manifest;
}

/** Pick one variant per slot, deterministically from (seed, round). */
export function selectVariants(entries, seed = '', roundId = '') {
  const bySlot = new Map();
  for (const entry of entries) {
    const key = entry.slot || entry.id;
    if (!bySlot.has(key)) bySlot.set(key, []);
    bySlot.get(key).push(entry);
  }
  const picked = [];
  for (const [slot, group] of bySlot) {
    if (group.length === 1) picked.push(group[0]);
    else picked.push(group[hashString(`${seed}|${roundId}|${slot}`) % group.length]);
  }
  return picked;
}

export async function loadLayers(manifest, { seed = '', roundId = '', solo = null, hide = [], base = new URL('../modules/', import.meta.url) } = {}) {
  let entries = selectVariants(manifest.layers, seed, roundId);
  if (solo) entries = entries.filter((e) => e.id === solo);
  if (hide.length) entries = entries.filter((e) => !hide.includes(e.id));
  const layers = [];
  for (const entry of entries) {
    const module = await import(new URL(entry.file, base).href);
    const z = Number.isFinite(entry.z) ? entry.z : slotZ(entry.slot);
    if (Number.isFinite(entry.z) && slotZ(entry.slot) !== null && slotZ(entry.slot) !== entry.z) {
      console.warn(`manifest: ${entry.id} z=${entry.z} differs from slot ${entry.slot} (${slotZ(entry.slot)})`);
    }
    layers.push({ module, id: entry.id, slot: entry.slot || entry.id, zIndex: Number.isFinite(z) ? z : undefined });
  }
  return layers;
}
