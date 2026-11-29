/**
 * Period Zero module interface.
 *
 * A visual module is an ES module that exports:
 *   meta: { id, title, version, zIndex }
 *   draw(ctx, input)
 *
 * `input` is:
 *   seed      string   — run seed; use createRng(seed, meta.id), never Math.random
 *   time      number   — seconds from the start of the run (0 in still mode)
 *   palette   object   — { id, title, background, colors[] }
 *   viewport  object   — { width, height, dpr }
 *   world     object   — { clock, sky, arc, weather(legacy) }, see V1_LAYER_TASKS.md section 3.1
 *   light     object   — named colors from the light mapper (v2)
 *   scene     object   — shared city geometry and anchors (v2)
 *   answers   array    — anonymized sentiment answers (v2)
 *   cache     function — cache(key, w, h, fn) offscreen cache for static layers (v2)
 *   rng       object   — createRng(seed, meta.id), provided by the engine
 *
 * Modules must be deterministic for a fixed (seed, time, palette, viewport, weather numerics).
 * They must not fetch, write to disk, draw text or logos, or depict photoreal faces.
 * They should read like weather made of light, not like a dashboard or map.
 */

/** v2 is additive: modules still export meta + draw; input gains clock, sky, light, scene, answers, cache. */
export const MODULE_INTERFACE_VERSION = 2;

export function validateModule(mod, sourceId, zOverride) {
  if (!mod || typeof mod !== 'object') {
    throw new Error(`${sourceId}: module must export an object`);
  }
  const meta = mod.meta;
  if (!meta || typeof meta !== 'object') {
    throw new Error(`${sourceId}: missing meta`);
  }
  if (!meta.id || typeof meta.id !== 'string') {
    throw new Error(`${sourceId}: meta.id is required`);
  }
  if (typeof mod.draw !== 'function') {
    throw new Error(`${sourceId}: draw(ctx, input) is required`);
  }
  return {
    id: meta.id,
    title: String(meta.title || meta.id),
    version: String(meta.version || '0.1.0'),
    zIndex: Number.isFinite(zOverride) ? zOverride : (Number.isFinite(meta.zIndex) ? meta.zIndex : 0),
    draw: mod.draw,
    sourceId,
  };
}
