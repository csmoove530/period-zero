# Period Zero — technical specification

## Runtime

A minimal browser renderer. ES modules, no bundler, no framework. `index.html` loads `src/bootstrap.js`, which constructs `PeriodZeroEngine` with the official example module, the default palette, and the Menlo Park weather fixture.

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
| `palette` | `{ id, title, background, colors[] }` | Shared colors. At least three colors. |
| `viewport` | `{ width, height, dpr }` | CSS pixels and device pixel ratio (capped at 2). |
| `world.weather` | object, optional | Normalized weather value, Menlo Park by default. |
| `rng` | `{ next, float, int }` | Seeded PRNG from `createRng(seed, meta.id + weather fingerprint)`. |

`ctx` is a `CanvasRenderingContext2D`. The engine resets composite state between modules and fills the palette background first. Modules draw in `zIndex` order, low to high, in CSS pixel space (the engine applies `dpr`).

### Weather value

```json
{
  "location": "Menlo Park, CA",
  "latitude": 37.4529,
  "longitude": -122.1817,
  "temperatureC": 14.2,
  "cloudCover": 0.72,
  "humidity": 0.84,
  "windSpeedMps": 2.4,
  "isDay": 1,
  "weatherCode": 51,
  "observedAt": "2026-11-24T19:00:00-08:00"
}
```

`cloudCover`, `humidity`, and `isDay` are the primary visual drivers. `observedAt` is metadata. Modules must not use it as entropy. Determinism is defined over seed, time, palette, viewport, and the numeric weather fields (see `weatherFingerprint` in `src/weather.js`).

Live fetch is a host concern, not a module concern. Checks always use `fixtures/weather-menlo-park-default.json`.

### Palettes

JSON files in `palettes/`. Schema: `id`, `title`, `background`, `colors` (at least three CSS hex or `rgb()` colors). The default is `palettes/light-weather-default.json`.

## Constraints for every module

- Deterministic for a fixed input. No `Math.random`, `Date.now`, `new Date`, network, or storage.
- No text, logos, or photoreal faces.
- Public, third-party dependencies only if the task explicitly allows them; prefer the engine’s `rng` and palette helpers.
- Stay inside the allowed files listed in the task.
- Frame budget: median frame ≤ 16 ms at 1280×720 in the headless check, after warmup.

## Executable checks

Run `npm run check` from the repo root. The coordinator ran these on the official example before opening tasks.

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
2. Is motion slow enough to be weather, not entertainment?
3. Does it respect the palette and the weather value, instead of ignoring them?
4. Is anything loud, sharp, or figurative that the brief forbade?

## Layout

```
index.html                 # full-viewport canvas
src/engine.js              # compose, resize, still and loop
src/module-api.js          # interface and validation
src/rng.js                 # seeded PRNG
src/palette.js             # palette helpers
src/weather.js             # weather normalize + fingerprint
src/bootstrap.js           # page boot
modules/*.js               # one visual module per file
palettes/*.json
fixtures/weather-menlo-park-default.json
checks/                    # lint + headless + determinism + budget
```

## Market and network

Contribution reviews happen on Workparty. Paid claim tasks, when approved, are posted in **OUSD on Tempo**, TAP-gated (`tap:identity:verified`). This specification does not authorize spending.
