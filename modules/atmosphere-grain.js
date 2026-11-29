import { colorAt, parseHex } from '../src/palette.js';

export const meta = {
  id: 'atmosphere-grain',
  title: 'Atmosphere grain',
  version: '0.1.0',
  zIndex: 90,
};

/**
 * Seeded, subtle atmospheric grain: fine air texture tinted from the
 * live palette. It sits high (zIndex 90) at very low alpha, so at
 * 1280x720 it reads as atmosphere, not as a pattern or damage.
 *
 * Determinism: every value comes from the seeded input.rng, which the
 * engine recreates per frame from (seed, module id, weather). The
 * speckle count depends only on the viewport, and the slow drift
 * depends only on time, so a fixed (seed, time) always draws the
 * same frame while a different seed draws a different grain.
 */
export function draw(ctx, input) {
  const { viewport, palette, rng, time, world } = input;
  const { width, height } = viewport;
  const phase = world?.arc?.phase ?? 0.5;
  // Grain is a touch stronger while the piece is still in the fog.
  const fogFactor = 1 - phase * 0.3;

  const light = parseHex(colorAt(palette, 0.82));
  const dark = parseHex(colorAt(palette, 0.18));
  const mid = parseHex(colorAt(palette, 0.55));

  // Slow, barely-there drift: the air moves, the grain does not crawl.
  const driftX = Math.sin(time * 0.05) * 1.5;
  const driftY = Math.cos(time * 0.04) * 1.5;

  // Large-scale air mottling first: a few wide, very faint breaths of
  // palette colour, so the grain has a slow field to sit in.
  const blobs = 18;
  for (let i = 0; i < blobs; i += 1) {
    const cx = rng.float(0, width);
    const cy = rng.float(0, height);
    const radius = rng.float(70, 220);
    const tone = rng.float(0, 1) < 0.5 ? mid : light;
    const alpha = rng.float(0.006, 0.016) * fogFactor;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    glow.addColorStop(0, `rgba(${tone[0]}, ${tone[1]}, ${tone[2]}, ${alpha})`);
    glow.addColorStop(1, `rgba(${tone[0]}, ${tone[1]}, ${tone[2]}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }

  // Fine speckle: one faint dot per ~1100 px, sized 1-2 px, tinted
  // light or dark from the palette. No sparkle: alphas stay at or
  // below 0.05, and no dot is ever drawn bright or large.
  const area = width * height;
  const count = Math.max(250, Math.min(1100, Math.floor(area / 1100)));
  for (let i = 0; i < count; i += 1) {
    const x = (rng.float(0, width) + driftX + width) % width;
    const y = (rng.float(0, height) + driftY + height) % height;
    const size = rng.float(0.6, 1.8);
    const tone = rng.float(0, 1) < 0.6 ? light : dark;
    const alpha = rng.float(0.015, 0.05) * fogFactor;
    ctx.fillStyle = `rgba(${tone[0]}, ${tone[1]}, ${tone[2]}, ${alpha})`;
    ctx.fillRect(x, y, size, size);
  }
}
