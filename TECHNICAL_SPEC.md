# Period Zero — technical specification

## Runtime

A minimal browser renderer. ES modules, no bundler, no framework. `index.html` loads `src/bootstrap.js`, which constructs `PeriodZeroEngine` with the official example module, the default palette, and the San Francisco weather fixture.

The default place is **San Francisco, California** (37.7749° N, 122.4194° W). Live weather may enter as a structured value. Checks always use `fixtures/weather-sf-default.json` (a marine-layer morning, so the journey starts in the fog).

## The color system (centerpiece)

Color is the programmable heart of the piece. It has three inputs and one output.

**Inputs**

1. **San Francisco weather** — `cloudCover`, `humidity`, `weatherCode` (fog, rain, clear, etc.), `windSpeedMps`, `isDay`, `temperatureC`, and later `sunAltitude` / `sunAzimuth` when the mapper supplies them.
2. **Time of day / sun position** — computed from SF coordinates and the current minute where possible (no network required for the sun, in the spirit of works like Marfa Light). Until that helper lands, `isDay` and the fixture stand in.
3. **Narrative arc** — `world.arc.phase` is 0..1 over a slow loop (`ARC_PERIOD_SECONDS`, 12 minutes by default), smoothstepped so light gathers and then opens. 0 is in the fog of uncertainty and risk. 1 is breakthrough sunshine.

**Output**

A **live palette** (same schema as a file in `palettes/`). The weather-to-palette mapper (`src/weather-map.js`, task `pz-07`) blends per-weather-state palettes:

| State | Feeling | Driven by |
| --- | --- | --- |
| Fog / marine layer | Cool, soft, close | High humidity and cloud, fog or mist codes |
| Rain | Deep, heavy | Precipitation codes, wet air |
| Clear sun | Warm, open, “beautiful sunshine” | Low cloud, day, rising arc |
| Twilight / night | Quiet, spatial, dimmer warmth | `isDay === 0` or low sun |

Wind does not swap the palette by itself; it changes **flow speed** (drift, veil motion, shadow travel) returned beside the palette.

**Every module must color itself from `input.palette`** (and helpers such as `colorAt`). Hard-coded hex in a module is a rejection, except for alpha or a documented mix against palette colors. Until `pz-07` is merged, the engine uses the default palette file; after the mapper lands, the engine should call it each frame and pass the result as `input.palette`.

Live weather sets the climate. The arc is the journey through that climate. The mapper must not jump from fog to noon; the risk stays visible until the arc has earned the sun.

## Module interface

A contribution is an ES module that exports:

```js
export const meta = { id, title, version, zIndex };
export function draw(ctx, input) {}
```

`input` fields:

| Field | Type | Meaning |
| --- | --- | --- |
| `seed` | string | Run seed. Required for reproducibility. |
| `time` | number | Seconds from the start of the run. `0` in still / review mode. |
| `palette` | `{ id, title, background, colors[] }` | **The live palette.** At least three colors. This is what you paint with. |
| `viewport` | `{ width, height, dpr }` | CSS pixels and device pixel ratio (capped at 2). |
| `world.weather` | object, optional | Normalized SF weather, fixture or live. |
| `world.arc` | `{ phase, periodSeconds }` | Narrative journey, 0 = fog, 1 = sunshine. |
| `rng` | `{ next, float, int }` | Seeded PRNG from `createRng(seed, meta.id + weather fingerprint)`. |

`ctx` is a `CanvasRenderingContext2D`. The engine resets composite state between modules and fills the palette background first. Modules draw in `zIndex` order, low to high, in CSS pixel space (the engine applies `dpr`).

### Weather value

```json
{
  "location": "San Francisco, CA",
  "latitude": 37.7749,
  "longitude": -122.4194,
  "temperatureC": 13.0,
  "cloudCover": 0.88,
  "humidity": 0.91,
  "windSpeedMps": 4.2,
  "isDay": 1,
  "weatherCode": 45,
  "observedAt": "2026-11-25T10:00:00-08:00"
}
```

`cloudCover`, `humidity`, `weatherCode`, and `isDay` are the primary visual drivers. `observedAt` is metadata. Modules must not use it as entropy. Determinism is defined over seed, time, palette, viewport, the numeric weather fields (see `weatherFingerprint` in `src/weather.js`), and `arc.phase`.

Live fetch is a host concern, not a module concern. Checks always use the SF fixture.

### Palettes

JSON files in `palettes/`. Schema: `id`, `title`, `background`, `colors` (at least three CSS hex or `rgb()` colors). Weather-state palettes (fog, rain, clear sun, twilight) are contributor tasks. The engine default until the mapper merges is `palettes/light-weather-default.json`.

## Constraints for every module

- Deterministic for a fixed input. No `Math.random`, `Date.now`, `new Date`, network, or storage. (The host may fetch weather; modules may not.)
- Color only from the live palette.
- No text, logos, or photoreal faces.
- Public, third-party dependencies only if the task explicitly allows them; prefer the engine’s `rng` and palette helpers.
- Stay inside the allowed files listed in the task.
- Frame budget: median frame ≤ 16 ms at 1280×720 in the headless check, after warmup.

## Executable checks

Run `npm run check` from the repo root.

| Check | Command | Passes when |
| --- | --- | --- |
| Lint | `npm run lint` | Forbidden APIs are absent; modules export `meta` and `draw`. |
| Headless run | `npm run test:headless` | The page boots, the official module loads, a PNG still is written. |
| Determinism | `npm run test:determinism` | Two stills with the same seed and time are byte-identical; a different seed changes pixels. |
| Frame budget | `npm run test:budget` | Median of 12 measured frames ≤ 16 ms at 1280×720. |

Review URL used by the checks:

`/index.html?review=1&still=1&seed=period-zero-review&time=0`

## Visual review (human / conductor)

A passing check is evidence, not an award. The conductor also looks at a still and a short loop:

1. Does it still read as one painting, not a stack of demos?
2. Is the fog honest, and does the sun arrive by going through it?
3. Does every layer wear the live palette?
4. Is motion slow enough to be weather, not entertainment?
5. Is anything loud, sharp, or figurative that the brief forbade?

## Layout

```
index.html                 # full-viewport canvas
src/engine.js              # compose, resize, still and loop, narrative arc
src/module-api.js          # interface and validation
src/rng.js                 # seeded PRNG
src/palette.js             # palette helpers
src/weather.js             # weather normalize + fingerprint
src/weather-map.js         # live palette mapper (task pz-07)
src/weather-host.js        # SF live fetch + fallback (task pz-08)
src/bootstrap.js           # page boot
modules/*.js               # one visual module per file
palettes/*.json            # including per-weather-state palettes
fixtures/weather-sf-default.json
checks/                    # lint + headless + determinism + budget
```

## Market and network

Contribution reviews happen on Workparty. Paid claim tasks, when approved, are posted in **OUSD on Tempo**, TAP-gated (`tap:identity:verified`), **0.50 OUSD** each. This specification does not by itself authorize spending past the approved program in the coordinator handoff.

Onchain publication of accepted main, when approved separately, is described in [ABX_PUBLISHING.md](ABX_PUBLISHING.md). ABX gas is not paid from the Tempo task budget.

## Contract v2 (Nov 28, 2026)

v2 is additive: a v1 module (`export const meta`, `export function draw(ctx, input)`) still runs unchanged. The full contract and the sentiment-to-weather table live in [V1_LAYER_TASKS.md](V1_LAYER_TASKS.md) section 3. What the stub in this repo provides:

| piece | file | notes |
|-------|------|-------|
| z-slot map | `src/slots.js` | one slot per layer, back to front; z comes from the slot, not from `meta.zIndex` |
| manifest composer | `modules/manifest.json`, `src/composer.js` | add one file and one manifest line per layer; entries that share a slot are variants, one shown per held round |
| clock | `src/clock.js` | SF civil time to `world.clock` (sun geometry, daylight, golden, blue, twilight, night weights) |
| sentiment to weather | `src/sentiment.js` | held record (`data/sentiment/index.json`) to `world.sky`; missing file falls back to haze, clarity 0.4 |
| light mapper | `src/light.js` | `input.palette` is now a live blend of the weather palettes; `input.light` has named colors |
| scene anchors | `src/scene.js` | shared deterministic city geometry, `input.scene`; `?scene=1` draws it |
| host adapter | `src/host.js` | the only place that reads the wall clock or the network |

`input` gains `light`, `scene`, `answers`, `cache(key, w, h, fn)`, `world.clock`, `world.sky`. `world.weather` is derived from the sky for v1 modules, and `world.arc.phase` is `clamp(0.5 + 0.5 * optimism)`.

Preview controls: `?hour= &minute= &speed= &sky=clear|haze|clouds|storm &optimism= &turbulence= &clarity= &solo=<id> &hide=a,b &palette=<id> &scene=1 &review=1 &still=1 &seed= &time=`.

A layer that throws is skipped and logged, never a white screen. `node checks/preview.mjs <out-dir> "name=query" ...` renders stills in headless Chrome with the network blocked (the full harness is task P0-06).
