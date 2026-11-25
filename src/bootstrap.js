import { PeriodZeroEngine } from './engine.js';
import { normalizePalette } from './palette.js';
import { normalizeWeather } from './weather.js';
import * as horizonVeil from '../modules/horizon-veil.js';

async function loadJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to load ${url}`);
  return response.json();
}

function queryFlag(name, fallback) {
  const params = new URLSearchParams(location.search);
  if (!params.has(name)) return fallback;
  const value = params.get(name);
  if (value === '' || value === '1' || value === 'true') return true;
  if (value === '0' || value === 'false') return false;
  return value;
}

export async function boot(canvas, options = {}) {
  const [paletteRaw, weatherRaw] = await Promise.all([
    loadJson(options.paletteUrl || './palettes/light-weather-default.json'),
    loadJson(options.weatherUrl || './fixtures/weather-menlo-park-default.json'),
  ]);
  const seed = String(options.seed ?? queryFlag('seed', 'period-zero-review'));
  const still = Boolean(options.still ?? queryFlag('still', false));
  const time = Number(options.time ?? queryFlag('time', 0));
  const engine = new PeriodZeroEngine({
    canvas,
    modules: [horizonVeil],
    palette: normalizePalette(paletteRaw),
    weather: normalizeWeather(weatherRaw),
    seed,
    still,
  });
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const resize = () => engine.resize(window.innerWidth, window.innerHeight, dpr);
  resize();
  window.addEventListener('resize', resize);
  engine.time = Number.isFinite(time) ? time : 0;
  if (still) engine.frame(engine.time);
  else engine.start();
  window.periodZero = { engine };
  return engine;
}
