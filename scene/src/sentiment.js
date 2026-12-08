/**
 * Sentiment in, weather out (contract v2, STUB: P0-03 hardens it).
 *
 * Input: the held daily record, data/sentiment/index.json
 *   { sky_state: 'clear'|'haze'|'clouds'|'storm', turbulence, clarity, z?, delta?, n?, ... }
 * Output: world.sky, a continuous vector so layers never branch on strings.
 * Pure. No I/O. The host loads the file (src/host.js).
 */
export const SKY_STATES = Object.freeze(['clear', 'haze', 'clouds', 'storm']);

const BASE = Object.freeze({
  clear: { fog: 0.05, cloud: 0.10, rain: 0, storm: 0, sunVisibility: 0.95, lightsVisibility: 1.0, sparkle: 1.0, optimism: 0.6 },
  haze: { fog: 0.45, cloud: 0.35, rain: 0, storm: 0, sunVisibility: 0.55, lightsVisibility: 0.75, sparkle: 0.35, optimism: 0 },
  clouds: { fog: 0.65, cloud: 0.85, rain: 0.1, storm: 0, sunVisibility: 0.15, lightsVisibility: 0.5, sparkle: 0.1, optimism: -0.4 },
  storm: { fog: 0.55, cloud: 1.0, rain: 0.9, storm: 0.8, sunVisibility: 0, lightsVisibility: 0.25, sparkle: 0, optimism: -0.8 },
});

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const num = (x, d) => (Number.isFinite(Number(x)) && x !== null && x !== '' ? Number(x) : d);

/** Fallback when the held record is missing or malformed: haze, thin sample. */
export const FALLBACK_HELD = Object.freeze({ sky_state: 'haze', turbulence: 0.3, clarity: 0.4 });

export function weatherFromSentiment(held, opts = {}) {
  const rec = held && typeof held === 'object' ? held : FALLBACK_HELD;
  const state = SKY_STATES.includes(rec.sky_state) ? rec.sky_state : 'haze';
  const base = BASE[state];
  const clarity = clamp(num(opts.clarity, num(rec.clarity, 0.4)), 0.2, 1);
  const turbulence = clamp(num(opts.turbulence, num(rec.turbulence, 0.3)), 0, 1);
  // A thin sample looks hazier: up to +0.25 fog at the lowest clarity.
  const fog = clamp(base.fog + ((1 - clarity) / 0.8) * 0.25, 0, 1);
  const z = Number(rec.z);
  const derived = Number.isFinite(z) ? Math.tanh(z / 1.5) : base.optimism;
  const optimism = clamp(num(opts.optimism, derived), -1, 1);
  const blend = { clear: 0, haze: 0, clouds: 0, storm: 0 };
  blend[state] = 1;
  return {
    state,
    blend,
    fog,
    cloud: base.cloud,
    rain: base.rain,
    storm: base.storm,
    sunVisibility: base.sunVisibility,
    lightsVisibility: base.lightsVisibility,
    sparkle: base.sparkle,
    turbulence,
    clarity,
    optimism,
    motionScale: 0.5 + 1.5 * turbulence,
  };
}

const NUMERIC = ['fog', 'cloud', 'rain', 'storm', 'sunVisibility', 'lightsVisibility', 'sparkle',
  'turbulence', 'clarity', 'optimism', 'motionScale'];

/** Linear cross-fade between two sky vectors, t in 0..1 (the 3:00 AM boundary uses 20 minutes). */
export function mixSky(a, b, t) {
  const k = clamp(t, 0, 1);
  const out = { state: k < 0.5 ? a.state : b.state, blend: {} };
  for (const s of SKY_STATES) out.blend[s] = a.blend[s] * (1 - k) + b.blend[s] * k;
  for (const key of NUMERIC) out[key] = a[key] * (1 - k) + b[key] * k;
  return out;
}

export const CROSSFADE_SECONDS = 20 * 60;

/** Legacy v1 weather derived from the sky, so v1 modules keep running. */
export function legacyWeather(sky, clock) {
  const code = { clear: 0, haze: 45, clouds: 3, storm: 95 }[sky.state] ?? 45;
  return {
    location: 'San Francisco, CA',
    latitude: 37.7749,
    longitude: -122.4194,
    temperatureC: 13,
    cloudCover: sky.cloud,
    humidity: clamp(sky.fog + 0.35, 0, 1),
    windSpeedMps: 1.5 + sky.turbulence * 8,
    isDay: clock && clock.daylight > 0.25 ? 1 : 0,
    weatherCode: code,
    observedAt: null,
    sky_state: sky.state,
  };
}
