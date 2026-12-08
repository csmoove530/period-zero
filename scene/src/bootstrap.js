import { PeriodZeroEngine } from './engine.js';
import { normalizePalette } from './palette.js';
import { loadManifest, loadLayers } from './composer.js';
import { loadJson, loadHeldRecord, loadAnswers, sfCivilNow } from './host.js';

const PALETTE_IDS = ['fog-marine', 'rain-deep', 'clear-sun', 'twilight-night',
  // v1: L-24 time-of-day and L-25 weather-by-time palettes
  'dawn-sf', 'morning-sf', 'noon-sf', 'golden-hour-sf', 'blue-hour-sf', 'night-sf',
  'fog-dawn', 'fog-night', 'storm-dusk', 'rain-night', 'clear-night-sparkle'];

function params() {
  return new URLSearchParams(location.search);
}

function queryFlag(name, fallback) {
  const p = params();
  if (!p.has(name)) return fallback;
  const value = p.get(name);
  if (value === '' || value === '1' || value === 'true') return true;
  if (value === '0' || value === 'false') return false;
  return value;
}

function queryNumber(name, fallback) {
  const p = params();
  if (!p.has(name)) return fallback;
  const n = Number(p.get(name));
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Preview controls (all optional):
 *   ?hour= &minute= &speed=       SF civil time and timelapse
 *   ?sky=clear|haze|clouds|storm  force a sky state (loads fixtures/sentiment-<sky>.json)
 *   ?optimism= &turbulence= &clarity=   override the sky vector inputs
 *   ?solo=<layer id> &hide=a,b    isolate or hide layers
 *   ?palette=<id>                 show palettes/<id>.json alone instead of the live blend
 *   ?scene=1                      draw the shared city geometry on top
 *   ?review=1 &still=1 &seed= &time=    stills for checks and review
 */
export async function boot(canvas, options = {}) {
  // ?palette=<id> shows one palette on its own (palette bounties are judged this way): it replaces the live blend.
  const paletteParam = queryFlag('palette', null);
  const forcedPalette = typeof paletteParam === 'string' && /^[a-z0-9-]+$/.test(paletteParam) ? paletteParam : null;
  const [paletteRaw, manifest] = await Promise.all([
    loadJson(options.paletteUrl || `./palettes/${forcedPalette || 'light-weather-default'}.json`),
    loadManifest(options.manifestUrl || './modules/manifest.json'),
  ]);
  const paletteSet = {};
  if (!forcedPalette) await Promise.all(PALETTE_IDS.map(async (id) => {
    const raw = await loadJson(`./palettes/${id}.json`, { optional: true });
    if (raw) paletteSet[id] = normalizePalette(raw, id);
  }));

  const seed = String(options.seed ?? queryFlag('seed', 'period-zero-review'));
  const still = Boolean(options.still ?? queryFlag('still', false));
  const time = Number(options.time ?? queryFlag('time', 0));

  const skyParam = queryFlag('sky', null);
  let held = null;
  if (typeof skyParam === 'string') held = await loadJson(`./fixtures/sentiment-${skyParam}.json`, { optional: true });
  if (!held) held = await loadHeldRecord();
  const answers = await loadAnswers();

  // Still mode defaults to a fixed noon so checks are reproducible; live mode follows the real SF clock.
  const hourParam = queryNumber('hour', null);
  let clock;
  if (hourParam !== null || still) {
    clock = { hour: hourParam ?? 12, minute: queryNumber('minute', 0), second: 0, dayOfYear: queryNumber('day', 332), utcOffset: -8 };
  } else {
    clock = sfCivilNow();
  }

  const solo = typeof queryFlag('solo', null) === 'string' ? queryFlag('solo', null) : null;
  const hideRaw = queryFlag('hide', '');
  const hide = typeof hideRaw === 'string' && hideRaw ? hideRaw.split(',') : [];
  const layers = await loadLayers(manifest, { seed, roundId: held && held.round_id ? String(held.round_id) : '', solo, hide });

  const skyOverrides = {};
  for (const key of ['optimism', 'turbulence', 'clarity']) {
    const v = queryNumber(key, null);
    if (v !== null) skyOverrides[key] = v;
  }

  const engine = new PeriodZeroEngine({
    canvas,
    layers,
    palette: normalizePalette(paletteRaw),
    paletteSet,
    held,
    skyOverrides,
    clock,
    speed: queryNumber('speed', 1),
    answers,
    overlay: queryFlag('scene', false) ? 'scene' : null,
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
