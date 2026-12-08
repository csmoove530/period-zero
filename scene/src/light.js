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
  // v1 assembly glue: the four stub weights, each routed to the hour and weather
  // palettes from L-24 / L-25 when present (falls back to the stub ids otherwise).
  const day = clock.daylight;
  const dim = 1 - day;
  const h = clock.hour + clock.minute / 60;
  const am = h < 12;
  const sunW = day * sky.sunVisibility * (1 - sky.rain);
  const fogW = day * (1 - sky.sunVisibility) * (1 - sky.rain) + dim * (sky.fog || 0) * (1 - sky.rain);
  const rainW = day * sky.rain + dim * sky.rain * 0.5;
  const nightW = dim * (1 - 0.5 * sky.rain) * (1 - (sky.fog || 0));
  const g = clock.golden, b = clock.blue;
  const w = {};
  const add = (id, v) => { if (v > 0) w[id] = (w[id] || 0) + v; };
  // clear daylight: dawn / morning / noon / golden hour
  const goldW = am ? 0 : g;
  const dawnW = am ? g : 0;
  const plainDay = Math.max(0, 1 - goldW - dawnW);
  add('golden-hour-sf', sunW * goldW);
  add('dawn-sf', sunW * dawnW);
  add(h >= 11 && h < 15 ? 'noon-sf' : 'morning-sf', sunW * plainDay);
  // night: blue hour, then deep night with the sparkle of a clear sky
  const blueShare = Math.min(1, b * 1.4);
  // afterglow: the first half hour after sunset keeps a burnt-orange horizon
  const alt = clock.sun ? clock.sun.altitudeDeg : -90;
  const glow = !am && alt < 0 && alt > -9 ? Math.min(1, (alt + 9) / 6) * 0.6 : 0;
  add('golden-hour-sf', nightW * blueShare * glow);
  add('blue-hour-sf', nightW * blueShare * (1 - glow));
  add('night-sf', nightW * (1 - blueShare) * (1 - 0.5 * (sky.sparkle || 0)));
  add('clear-night-sparkle', nightW * (1 - blueShare) * 0.5 * (sky.sparkle || 0));
  // fog and rain moments
  // mid-day fog and rain keep the engine's neutral stub palettes; the swarm's
  // fog-dawn and storm-dusk are tuned for low sun, so they only take the edges.
  const lowSun = Math.max(g, b);
  if (day > 0.5) {
    add(am ? 'fog-dawn' : 'golden-hour-sf', fogW * lowSun * (am ? 1 : 0.35));
    add('fog-marine', fogW * (1 - lowSun * (am ? 1 : 0.35)));
  } else add('fog-night', fogW);
  if (day > 0.35) {
    const sd = am ? 0 : lowSun;
    add('storm-dusk', rainW * sd);
    add('rain-deep', rainW * (1 - sd));
  } else add('rain-night', rainW);
  w.__stub = {
    'clear-sun': sunW,
    'fog-marine': fogW,
    'rain-deep': rainW,
    'twilight-night': nightW,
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
  const stub = weights.__stub || {};
  delete weights.__stub;
  for (const [id, weight] of Object.entries(weights)) {
    if (weight > 0.001 && paletteSet && paletteSet[id]) {
      entries.push({ palette: paletteSet[id], weight });
      total += weight;
    }
  }
  if (!entries.length) {
    for (const [id, weight] of Object.entries(stub)) {
      if (weight > 0.001 && paletteSet && paletteSet[id]) {
        entries.push({ palette: paletteSet[id], weight });
        total += weight;
      }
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
