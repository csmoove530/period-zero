import { colorAt, parseHex } from '../src/palette.js';

export const meta = {
  id: 'marine-layer',
  title: 'Marine layer',
  version: '0.1.0',
  zIndex: 20,
};

/**
 * pz-04 — a low atmospheric band: the San Francisco marine layer.
 * The visible risk, the fog you have to go through. Driven by humidity
 * and cloudCover, colored only from the live palette. The band thins
 * as world.arc.phase rises but never vanishes instantly, and it stays
 * soft at the edges — weight, not a grey rectangle. At the default SF
 * fixture the horizon still reads through the top of the band.
 */
export function draw(ctx, input) {
  const { viewport, palette, world, rng, time } = input;
  const { width, height } = viewport;
  const weather = world?.weather;
  const humidity = weather?.humidity ?? 0.6;
  const cloud = weather?.cloudCover ?? 0.5;
  const wind = weather?.windSpeedMps ?? 2;
  const phase = world?.arc?.phase ?? 0;

  // Density clearly responds to humidity; cloud cover deepens it.
  // Fixture (0.91 / 0.88) -> ~0.90; a dry clear morning (0.20 / 0.10) -> ~0.26.
  const density = (0.2 + 0.8 * humidity) * (0.7 + 0.3 * cloud);
  // The arc thins the band as the sun is earned, but it never vanishes
  // instantly: 45% of the density remains at phase 1.
  const thin = 1 - 0.55 * phase;
  const peak = 0.4 * density * thin;

  // Low band: centered below the horizon glow, lifting slightly as the
  // arc rises. Soft vertical falloff on both edges.
  const centerY = height * (0.68 - phase * 0.04);
  const half = height * 0.11;
  const fog = parseHex(colorAt(palette, 0.62));
  const wisp = parseHex(colorAt(palette, 0.45));

  const band = ctx.createLinearGradient(0, centerY - half * 1.6, 0, centerY + half * 1.6);
  const rgba = (rgb, a) => `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a.toFixed(3)})`;
  band.addColorStop(0, rgba(fog, 0));
  band.addColorStop(0.32, rgba(fog, peak * 0.55));
  band.addColorStop(0.5, rgba(fog, peak));
  band.addColorStop(0.72, rgba(fog, peak * 0.75));
  band.addColorStop(1, rgba(fog, 0));
  ctx.fillStyle = band;
  ctx.fillRect(0, centerY - half * 1.6, width, half * 3.2);

  // Slow, soft puffs along the band — seeded positions, so the layout is
  // stable for a fixed seed; only a slow sinusoidal drift moves with time.
  const driftRate = 0.015 + wind * 0.002;
  for (let i = 0; i < 6; i += 1) {
    const baseX = rng.float(0.05, 0.95) * width;
    const y = centerY + rng.float(-0.55, 0.55) * half;
    const radius = width * rng.float(0.12, 0.22);
    const drift = Math.sin(time * driftRate + i * 1.7) * width * 0.03;
    const strength = peak * 0.5 * rng.float(0.5, 1);
    const tone = i % 2 === 0 ? fog : wisp;
    const puff = ctx.createRadialGradient(
      baseX + drift, y, radius * 0.05,
      baseX + drift, y, radius,
    );
    puff.addColorStop(0, rgba(tone, strength));
    puff.addColorStop(0.6, rgba(tone, strength * 0.45));
    puff.addColorStop(1, rgba(tone, 0));
    ctx.fillStyle = puff;
    ctx.fillRect(baseX + drift - radius, y - radius, radius * 2, radius * 2);
  }
}
