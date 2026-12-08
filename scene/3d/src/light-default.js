// The default palette slot: the 2D chapter's light mapper (src/light.js) feeding the shared uniforms of
// contract 7.2. The palette bounty (3D-15) replaces it by providing 'palette' and writing the uniforms itself.
import * as THREE from 'three/webgpu';
import { lightAt } from '../../src/light.js';
import { normalizePalette } from '../../src/palette.js';

export const PALETTE_IDS = ['fog-marine', 'rain-deep', 'clear-sun', 'twilight-night', 'dawn-sf', 'morning-sf', 'noon-sf',
  'golden-hour-sf', 'blue-hour-sf', 'night-sf', 'fog-dawn', 'fog-night', 'storm-dusk', 'rain-night', 'clear-night-sparkle'];

export async function loadPalettes(loadJson, base) {
  const set = {};
  await Promise.all(PALETTE_IDS.map(async (id) => { const raw = await loadJson(new URL(`${id}.json`, base).href, { optional: true }); if (raw) set[id] = normalizePalette(raw, id); }));
  const fallbackRaw = await loadJson(new URL('light-weather-default.json', base).href, { optional: true });
  return { set, fallback: fallbackRaw ? normalizePalette(fallbackRaw) : { id: 'fallback', title: 'fallback', background: '#0e1440', colors: ['#0b0f2e', '#182f7c', '#6b80c4', '#fcd898'] } };
}

const tmp = new THREE.Color();
function parse(css, target) {
  const m = /^rgb\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(css);
  if (m) return target.setRGB(m[1] / 255, m[2] / 255, m[3] / 255, THREE.SRGBColorSpace);
  return target.set(css); // hex, converted from sRGB by three
}
function direction(altDeg, azDeg, target) {
  const a = THREE.MathUtils.degToRad(altDeg); const z = THREE.MathUtils.degToRad(azDeg);
  return target.set(Math.sin(z) * Math.cos(a), Math.sin(a), -Math.cos(z) * Math.cos(a)); // azimuth from north, clockwise; north is -Z
}
/** Share of windows lit, from the civil hour: evening peak, thinning after midnight, almost none by day. */
export function cityLightLevel(clock) {
  const h = clock.hour + clock.minute / 60; const dark = 1 - clock.daylight;
  const late = h < 5 ? h + 24 : h; // 19:00 -> 19, 02:00 -> 26
  const evening = late >= 17 ? Math.max(0.18, 0.62 - Math.max(0, late - 21) * 0.075) : 0.3;
  return 0.04 + dark * (h >= 5 && h < 12 ? 0.3 : evening);
}

/** Writes every shared uniform from world.clock and world.sky. No allocation: call it each frame. */
export function makeDefaultLight(palettes) {
  let lastKey = ''; let light = null;
  return function apply(u, clock, sky, time) {
    const key = `${clock.dayOfYear}:${clock.hour}:${clock.minute}:${clock.second}:${sky.fog.toFixed(4)}:${sky.rain.toFixed(4)}:${sky.sunVisibility.toFixed(4)}`;
    if (key !== lastKey) { lastKey = key; light = lightAt(clock, sky, palettes.set, palettes.fallback).light; }
    const day = clock.daylight; const dark = 1 - day;
    parse(light.skyTop, u.skyZenith.value); parse(light.skyHorizon, u.skyHorizon.value);
    // The 2D palettes are tuned for a full-height sky. This lens sees only the few degrees above the ridge, so
    // after dark both ends are pulled to the night reference: deep navy above, greyer and darker at the ridge.
    const nightPull = clock.night * (1 - 0.35 * sky.fog);
    u.skyZenith.value.lerp(tmp.set(0x0e2448), 0.88 * nightPull); u.skyHorizon.value.lerp(tmp.set(0x1b1e37), 0.92 * nightPull);
    parse(light.key, u.sunColor.value);
    parse(light.ambient, u.ambientSky.value).multiplyScalar(0.07 + 0.6 * day);
    parse(light.shadowTint, u.ambientGround.value).multiplyScalar(0.2 + 0.5 * day);
    // fog takes the palette's fog tint by day and sinks toward the night sky after dark, so it never greys the frame
    parse(light.fogTint, u.fogColor.value).multiplyScalar(0.18 + 0.82 * day).lerp(tmp.copy(u.skyHorizon.value).multiplyScalar(0.85), 0.8 * dark);
    direction(clock.sun.altitudeDeg, clock.sun.azimuthDeg, u.sunDirection.value);
    direction(clock.moon.altitudeDeg, clock.moon.azimuthDeg, u.moonDirection.value);
    u.sunIntensity.value = day * (0.25 + 0.75 * sky.sunVisibility) * 2.2;
    u.moonColor.value.setRGB(0.55, 0.66, 0.9);
    u.moonIntensity.value = clock.night * Math.max(0, Math.sin(THREE.MathUtils.degToRad(clock.moon.altitudeDeg))) * (clock.moon.illumination ?? 0.5) * 0.12 * sky.sunVisibility;
    u.exposure.value = 1;
    u.cityLightLevel.value = cityLightLevel(clock);
    u.lightsVisibility.value = sky.lightsVisibility;
    u.fogDensity.value = 0.000008 + sky.fog * 0.00009;
    u.rain.value = sky.rain; u.storm.value = sky.storm; u.time.value = time;
    return light;
  };
}
