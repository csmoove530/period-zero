import { colorAt, parseHex } from '../src/palette.js';

export const meta = {
  id: 'horizon-veil',
  title: 'Horizon veil',
  version: '0.1.0',
  zIndex: 10,
};

/**
 * Official example module: a quiet atmospheric veil and soft horizon.
 * Contributors should copy this shape, not this exact image.
 */
export function draw(ctx, input) {
  const { viewport, palette, world, rng, time } = input;
  const { width, height } = viewport;
  const weather = world?.weather;
  const cloud = weather?.cloudCover ?? 0.5;
  const humidity = weather?.humidity ?? 0.5;
  const isDay = weather?.isDay ?? 1;

  const skyTop = colorAt(palette, isDay ? 0.25 : 0.05);
  const mid = colorAt(palette, 0.45 + cloud * 0.15);
  const horizon = colorAt(palette, 0.72);
  const ground = colorAt(palette, 0.12);

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(0.42, mid);
  sky.addColorStop(0.62, horizon);
  sky.addColorStop(1, ground);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const veilY = height * (0.52 + (humidity - 0.5) * 0.08);
  const drift = Math.sin(time * 0.04 + rng.float(0, Math.PI * 2)) * width * 0.04;
  const glow = ctx.createRadialGradient(
    width * 0.55 + drift,
    veilY,
    width * 0.05,
    width * 0.55 + drift,
    veilY,
    width * (0.55 + cloud * 0.15),
  );
  const haze = parseHex(horizon);
  glow.addColorStop(0, `rgba(${haze[0]}, ${haze[1]}, ${haze[2]}, ${0.28 + humidity * 0.2})`);
  glow.addColorStop(0.45, `rgba(${haze[0]}, ${haze[1]}, ${haze[2]}, ${0.12 + cloud * 0.1})`);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.globalCompositeOperation = 'soft-light';
  for (let i = 0; i < 5; i += 1) {
    const y = veilY + (rng.float(-1, 1) + Math.sin(time * 0.03 + i)) * height * 0.03;
    const band = ctx.createLinearGradient(0, y - height * 0.08, 0, y + height * 0.08);
    const alpha = 0.05 + humidity * 0.06;
    band.addColorStop(0, 'rgba(255, 255, 255, 0)');
    band.addColorStop(0.5, `rgba(255, 255, 255, ${alpha})`);
    band.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, y - height * 0.08, width, height * 0.16);
  }
}
