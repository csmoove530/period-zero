import { createRng } from './rng.js';
import { normalizePalette } from './palette.js';
import { validateModule } from './module-api.js';
import { clockFromLocal, advanceLocal } from './clock.js';
import { weatherFromSentiment, mixSky, legacyWeather, CROSSFADE_SECONDS } from './sentiment.js';
import { lightAt } from './light.js';
import { buildScene } from './scene.js';
import { drawSceneDebug } from './scene-debug.js';

/**
 * Legacy v1 arc period, kept for modules that read world.arc.periodSeconds.
 * In v2, world.arc.phase follows sentiment optimism, not a timer.
 */
export const ARC_PERIOD_SECONDS = 12 * 60;

export function arcPhase(time, period = ARC_PERIOD_SECONDS) {
  const p = period > 0 ? period : ARC_PERIOD_SECONDS;
  const u = ((Number(time) % p) + p) % p / p;
  return u * u * (3 - 2 * u);
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/**
 * Contract v2 engine.
 * Options:
 *   canvas, seed, still
 *   layers      [{ module, id?, slot?, zIndex? }]  from the manifest composer
 *   modules     v1 style array of module namespaces (still accepted)
 *   palette     fallback palette (v1 shape)
 *   paletteSet  { id: palette } for the light mapper
 *   held        held daily record (data/sentiment/index.json) or null
 *   previousHeld, secondsSinceChange   3:00 AM cross-fade
 *   skyOverrides { optimism, turbulence, clarity }
 *   clock       SF civil time { hour, minute, second, dayOfYear, utcOffset }
 *   speed       civil seconds per animation second (1 = real time)
 *   answers     [{ score01, direction }]
 *   overlay     'scene' to draw the debug city
 */
export class PeriodZeroEngine {
  constructor(options) {
    const {
      canvas, modules = [], layers = null, palette, paletteSet = null, held = null,
      previousHeld = null, secondsSinceChange = Infinity, skyOverrides = {},
      clock = {}, speed = 1, answers = [], overlay = null, seed = 'period-zero', still = false,
    } = options;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.seed = String(seed);
    this.still = Boolean(still);
    this.time = 0;
    this.running = false;
    this._raf = null;
    this._lastTs = null;
    this.palette = normalizePalette(palette);
    this.paletteSet = paletteSet;
    this.clockInput = clock;
    this.speed = Number.isFinite(speed) ? speed : 1;
    this.answers = answers;
    this.overlay = overlay;
    this.setHeld(held, { previousHeld, secondsSinceChange, skyOverrides });
    const source = layers || modules.map((module) => ({ module }));
    this.modules = source
      .map((layer, i) => {
        const id = layer.id || layer.module?.meta?.id || `module-${i}`;
        const v = validateModule(layer.module, id, layer.zIndex);
        return { ...v, slot: layer.slot || v.id };
      })
      .sort((a, b) => a.zIndex - b.zIndex);
    this.layerTimings = {};
    this.profile = false;
    this._failed = new Set();
    this._cache = new Map();
    this._lightKey = null;
    this._lightValue = null;
    this._sceneKey = null;
    this._scene = null;
  }

  setHeld(held, { previousHeld = null, secondsSinceChange = Infinity, skyOverrides = {} } = {}) {
    this.held = held;
    this.skyOverrides = skyOverrides;
    const next = weatherFromSentiment(held, skyOverrides);
    if (previousHeld && secondsSinceChange < CROSSFADE_SECONDS) {
      this.sky = mixSky(weatherFromSentiment(previousHeld, skyOverrides), next, secondsSinceChange / CROSSFADE_SECONDS);
    } else {
      this.sky = next;
    }
    this.roundId = held && held.round_id ? String(held.round_id) : '';
    this._lightKey = null;
  }

  resize(width, height, dpr = 1) {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    const ratio = Math.max(1, Math.min(2, dpr));
    this.canvas.width = Math.floor(w * ratio);
    this.canvas.height = Math.floor(h * ratio);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.viewport = { width: w, height: h, dpr: ratio };
    this._cache.clear();
    this._sceneKey = null;
  }

  sceneFor() {
    const { width, height } = this.viewport;
    const key = `${width}x${height}|${this.seed}`;
    if (this._sceneKey !== key) {
      this._scene = buildScene(this.viewport, this.seed);
      this._sceneKey = key;
    }
    return this._scene;
  }

  _makeCache(id) {
    return (key, w, h, fn) => {
      const k = `${id}:${key}:${w}x${h}`;
      let entry = this._cache.get(k);
      if (!entry) {
        if (this._cache.size > 64) this._cache.clear();
        const canvas = typeof OffscreenCanvas !== 'undefined'
          ? new OffscreenCanvas(w, h)
          : Object.assign(document.createElement('canvas'), { width: w, height: h });
        fn(canvas.getContext('2d'));
        entry = canvas;
        this._cache.set(k, entry);
      }
      return entry;
    };
  }

  inputAt(time) {
    const local = advanceLocal(this.clockInput, time * this.speed);
    const clock = clockFromLocal(local);
    const sky = this.sky;
    const lightKey = `${Math.floor(clock.secondsOfDay / 20)}|${clock.dayOfYear}|${sky.state}|${sky.fog.toFixed(3)}|${sky.rain.toFixed(3)}|${sky.sunVisibility.toFixed(3)}`;
    if (this._lightKey !== lightKey) {
      this._lightValue = lightAt(clock, sky, this.paletteSet, this.palette);
      this._lightKey = lightKey;
    }
    const { palette, light } = this._lightValue;
    return {
      seed: this.seed,
      time,
      palette,
      light,
      viewport: this.viewport,
      world: {
        clock,
        sky,
        arc: { phase: clamp(0.5 + 0.5 * sky.optimism, 0, 1), periodSeconds: ARC_PERIOD_SECONDS },
        weather: legacyWeather(sky, clock),
      },
      scene: this.sceneFor(),
      answers: this.answers,
    };
  }

  frame(time = this.time) {
    const { ctx, viewport } = this;
    if (!viewport) throw new Error('Call resize() before frame()');
    const base = this.inputAt(time);
    ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = base.palette.background;
    ctx.fillRect(0, 0, viewport.width, viewport.height);

    const fingerprint = `${this.sky.state}|${this.sky.fog.toFixed(3)}|${this.sky.cloud.toFixed(3)}|${this.sky.turbulence.toFixed(3)}`;
    for (const mod of this.modules) {
      if (this._failed.has(mod.id)) continue;
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      const input = {
        ...base,
        rng: createRng(this.seed, `${mod.id}:${fingerprint}`),
        cache: this._makeCache(mod.id),
      };
      const t0 = this.profile ? performance.now() : 0;
      try {
        mod.draw(ctx, input);
      } catch (err) {
        // A layer that throws is skipped and reported, never a white screen.
        this._failed.add(mod.id);
        console.error(`layer ${mod.id} failed and was skipped: ${err && err.message}`);
      }
      if (this.profile) this.layerTimings[mod.id] = performance.now() - t0;
      ctx.restore();
    }
    if (this.overlay === 'scene') {
      ctx.save();
      drawSceneDebug(ctx, base.scene, viewport);
      ctx.restore();
    }
  }

  start() {
    if (this.still) {
      this.frame(0);
      return;
    }
    this.running = true;
    this._lastTs = null;
    const tick = (ts) => {
      if (!this.running) return;
      if (this._lastTs == null) this._lastTs = ts;
      const dt = Math.min(0.05, (ts - this._lastTs) / 1000);
      this._lastTs = ts;
      this.time += dt;
      this.frame(this.time);
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
  }
}

export function measureFrame(engine, time, rounds = 8) {
  const samples = [];
  engine.frame(time);
  for (let i = 0; i < rounds; i += 1) {
    const t0 = performance.now();
    engine.frame(time);
    samples.push(performance.now() - t0);
  }
  samples.sort((a, b) => a - b);
  return {
    medianMs: samples[Math.floor(samples.length / 2)],
    maxMs: samples[samples.length - 1],
    samples,
  };
}
