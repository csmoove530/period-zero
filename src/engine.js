import { createRng } from './rng.js';
import { normalizePalette } from './palette.js';
import { normalizeWeather, weatherFingerprint } from './weather.js';
import { validateModule } from './module-api.js';

/** Slow journey from fog (0) toward breakthrough sunshine (1). Default period: 12 minutes. */
export const ARC_PERIOD_SECONDS = 12 * 60;

export function arcPhase(time, period = ARC_PERIOD_SECONDS) {
  const p = period > 0 ? period : ARC_PERIOD_SECONDS;
  const u = ((Number(time) % p) + p) % p / p;
  // Smoothstep so the emergence gathers, then opens.
  return u * u * (3 - 2 * u);
}

export class PeriodZeroEngine {
  constructor({ canvas, modules, palette, weather, seed = 'period-zero', still = false }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.seed = String(seed);
    this.still = Boolean(still);
    this.time = 0;
    this.running = false;
    this._raf = null;
    this._lastTs = null;
    this.palette = normalizePalette(palette);
    this.weather = normalizeWeather(weather);
    this.modules = modules.map((mod, i) => validateModule(mod, mod.meta?.id || `module-${i}`))
      .sort((a, b) => a.zIndex - b.zIndex);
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
  }

  inputAt(time) {
    return {
      seed: this.seed,
      time,
      palette: this.palette,
      viewport: this.viewport,
      world: {
        weather: this.weather,
        arc: { phase: arcPhase(time), periodSeconds: ARC_PERIOD_SECONDS },
      },
    };
  }

  frame(time = this.time) {
    const { ctx, viewport, palette } = this;
    if (!viewport) throw new Error('Call resize() before frame()');
    ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, viewport.width, viewport.height);

    for (const mod of this.modules) {
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      const input = {
        ...this.inputAt(time),
        rng: createRng(this.seed, `${mod.id}:${weatherFingerprint(this.weather)}`),
      };
      mod.draw(ctx, input);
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
