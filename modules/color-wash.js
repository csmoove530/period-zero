import { colorAt, parseHex } from '../src/palette.js';

export const meta = {
  id: 'color-wash',
  title: 'Color wash',
  version: '0.1.0',
  zIndex: 5,
};

/**
 * pz-05 — a slow, large-scale color-field wash from the live palette.
 * Almost no detail: the Turrell-like space behind the other layers
 * (zIndex below the official horizon veil, which is 10). It carries the
 * journey — cooler and closer at low arc.phase, more open and warm as
 * phase rises, always via input.palette. Motion is on minute-long
 * periods, so the field breathes like weather, not entertainment.
 */
export function draw(ctx, input) {
  const { viewport, palette, world, rng, time } = input;
  const { width, height } = viewport;
  const phase = world?.arc?.phase ?? 0;
  const rgba = (rgb, a) => `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a.toFixed(3)})`;

  // The journey slides the sampled palette positions: cool end at low
  // phase, warm end as the sun is earned.
  const deep = parseHex(colorAt(palette, 0.08 + phase * 0.22));
  const glow = parseHex(colorAt(palette, 0.45 + phase * 0.35));
  const lift = parseHex(colorAt(palette, 0.62 + phase * 0.2));

  // Broad vertical field: cool and close low, opening warm high.
  // It thins slightly as the arc rises — the fog gives way to light.
  const field = ctx.createLinearGradient(0, 0, 0, height);
  field.addColorStop(0, rgba(glow, 0.1 + phase * 0.1));
  field.addColorStop(0.55, rgba(deep, 0.16 - phase * 0.06));
  field.addColorStop(1, rgba(deep, 0.22 - phase * 0.08));
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, width, height);

  // Two huge soft fields, drifting on minute-long periods.
  const slow = (period, offset) => Math.sin((time * 2 * Math.PI) / period + offset);
  for (let i = 0; i < 2; i += 1) {
    const cx = width * rng.float(0.25, 0.75) + slow(360, i * 2.1) * width * 0.06;
    const cy = height * (0.42 + rng.float(-0.12, 0.12) - phase * 0.08)
      + slow(480, i * 3.3) * height * 0.04;
    const radius = width * (0.55 + phase * 0.25) * rng.float(0.85, 1.1);
    const tone = i === 0 ? glow : lift;
    const strength = (i === 0 ? 0.16 : 0.12) * (0.75 + phase * 0.25);
    const wash = ctx.createRadialGradient(cx, cy, radius * 0.05, cx, cy, radius);
    wash.addColorStop(0, rgba(tone, strength));
    wash.addColorStop(0.6, rgba(tone, strength * 0.4));
    wash.addColorStop(1, rgba(tone, 0));
    ctx.fillStyle = wash;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }
}
