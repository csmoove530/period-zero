/**
 * Light mapper (contract v2, STUB: P0-04 hardens it, with OKLab blending).
 *
 * lightAt(clock, sky, paletteSet, fallbackPalette) returns
 *   { palette, light }
 * palette keeps the v1 shape { id, title, background, colors[] } and is a
 * weighted blend of the accepted weather palettes. light carries named
 * colors every layer should use instead of private hex values.
 */
import { colorAt, mixHex, parseHex } from './palette.js';

const SAMPLES = 7;
const clamp01 = (x) => Math.min(1, Math.max(0, x));

export function paletteWeights(clock, sky) {
  const day = clock.daylight;
  const dim = 1 - day;
  const w = {
    'clear-sun': day * sky.sunVisibility * (1 - sky.rain),
    'fog-marine': day * (1 - sky.sunVisibility) * (1 - sky.rain),
    'rain-deep': day * sky.rain + dim * sky.rain * 0.5,
    'twilight-night': dim * (1 - 0.5 * sky.rain),
  };
  return w;
}

function rgb(arr) {
  return `rgb(${Math.round(arr[0])}, ${Math.round(arr[1])}, ${Math.round(arr[2])})`;
}

function blendPalettes(entries) {
  // entries: [{palette, weight}], weights sum to 1
  const colors = [];
  for (let k = 0; k < SAMPLES; k += 1) {
    const t = k / (SAMPLES - 1);
    const acc = [0, 0, 0];
    for (const { palette, weight } of entries) {
      const c = parseHex(colorAt(palette, t));
      acc[0] += c[0] * weight;
      acc[1] += c[1] * weight;
      acc[2] += c[2] * weight;
    }
    colors.push(rgb(acc));
  }
  const bg = [0, 0, 0];
  for (const { palette, weight } of entries) {
    const c = parseHex(palette.background);
    bg[0] += c[0] * weight;
    bg[1] += c[1] * weight;
    bg[2] += c[2] * weight;
  }
  return { colors, background: rgb(bg) };
}

export function lightAt(clock, sky, paletteSet, fallbackPalette) {
  const weights = paletteWeights(clock, sky);
  const entries = [];
  let total = 0;
  for (const [id, weight] of Object.entries(weights)) {
    if (weight > 0.001 && paletteSet && paletteSet[id]) {
      entries.push({ palette: paletteSet[id], weight });
      total += weight;
    }
  }
  let palette;
  if (!entries.length || !(total > 0)) {
    palette = fallbackPalette;
  } else {
    for (const e of entries) e.weight /= total;
    const blended = blendPalettes(entries);
    palette = {
      id: `live:${entries.map((e) => `${e.palette.id}@${e.weight.toFixed(2)}`).join('+')}`,
      title: 'Live light',
      background: blended.background,
      colors: blended.colors,
    };
  }
  const night = clock.night;
  const light = {
    skyTop: colorAt(palette, night > 0.5 ? 0.05 : 0.2),
    skyHorizon: colorAt(palette, 0.72),
    ambient: colorAt(palette, 0.4),
    key: colorAt(palette, 0.92),
    fogTint: colorAt(palette, 0.62),
    shadowTint: colorAt(palette, 0.04),
    windowGlow: mixHex(colorAt(palette, 0.85), colorAt(palette, 1), 0.5),
    exposure: clamp01(0.35 + 0.65 * Math.max(clock.daylight, 0.25 * clock.blue + 0.15)),
    warmth: clamp01(0.8 * clock.golden + 0.2 * sky.sunVisibility),
  };
  return { palette, light };
}
