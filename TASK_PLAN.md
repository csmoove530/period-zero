# Period Zero — accepted task plan (batch 1)

Twelve independently reviewable **claim** tasks, **1.00 OUSD** each, on **Tempo**, eligibility **TAP `tap:identity:verified`**. Nothing in this file is funded until Cuy approves the funding program. After a task is published, the coordinator must read back its live eligibility, asset, and reward before anyone is asked to claim it.

Claim mode is required so one contributor can reserve a specific payable piece of work. Split larger ideas; do not combine two of these items into one delivery.

Shared acceptance for every code task:

- Allowed files only, as listed.
- `npm run check` passes on the delivered commit (lint, headless run, determinism, 16 ms frame budget at 1280×720).
- Visual review against [BRIEF.md](BRIEF.md): one painting, no text/logos/faces, weather as light.
- No `Math.random`, `Date.now`, or module-level network.

---

### 1. `pz-01-palette-clear-marine`

- **Deliverable:** A new palette JSON evoking a clear, cool Menlo Park marine morning, in the spirit of spatial sky color (Turrell) rather than a postcard.
- **Allowed files:** `palettes/clear-marine.json` only.
- **Dependencies:** Palette schema in `TECHNICAL_SPEC.md` / `src/palette.js`.
- **Acceptance:** File has `id` `clear-marine`, `title`, `background`, and at least five colors; `normalizePalette` accepts it. Colors must be distinct from the default palette (not a copy). Visual review: the conductor loads it with the official module and confirms it still reads as Period Zero.

### 2. `pz-02-palette-overcast-gold`

- **Deliverable:** A new palette JSON for overcast or late light: muted golds in grey-blue atmosphere.
- **Allowed files:** `palettes/overcast-gold.json` only.
- **Dependencies:** Same schema as above.
- **Acceptance:** `id` `overcast-gold`, at least five colors, `normalizePalette` accepts it, not a copy of the default or of `clear-marine` if that file already exists. Visual review with the official module.

### 3. `pz-03-module-sun-bloom`

- **Deliverable:** A module that adds a soft sun bloom or late glare. No hard geometric disk, no lens-flare cliché.
- **Allowed files:** `modules/sun-bloom.js` only.
- **Dependencies:** Module interface, default palette, weather `isDay` and `cloudCover` (bloom recedes as cloud cover rises; almost gone at night).
- **Acceptance:** Exports `meta.id` `sun-bloom` and `draw`. Checks pass. Deterministic. Visual review: a luminous presence, not a logo-like circle.

### 4. `pz-04-module-marine-layer`

- **Deliverable:** A low atmospheric band — Menlo Park marine layer — driven by `humidity` and `cloudCover`.
- **Allowed files:** `modules/marine-layer.js` only.
- **Dependencies:** Module interface, weather fixture.
- **Acceptance:** `meta.id` `marine-layer`. Density clearly responds to humidity in two fixture stills the contributor documents in a short comment at the top of the file (no extra doc file). Checks pass. Does not bury the horizon completely at the default fixture.

### 5. `pz-05-module-color-wash`

- **Deliverable:** A slow, large-scale color-field wash. Almost no detail. This is the Turrell-like space behind other layers (`zIndex` below the official horizon veil, which is 10).
- **Allowed files:** `modules/color-wash.js` only.
- **Dependencies:** Module interface, palette `colorAt` helpers if useful.
- **Acceptance:** `meta.id` `color-wash`, `zIndex < 10`. Motion is slow (period on the order of minutes, not seconds). Checks pass. Visual review: the painting feels deeper, not busier.

### 6. `pz-06-module-atmosphere-grain`

- **Deliverable:** Seeded, subtle atmospheric grain or air texture. No sparkle, no film-damage look.
- **Allowed files:** `modules/atmosphere-grain.js` only.
- **Dependencies:** Seeded `input.rng` only.
- **Acceptance:** `meta.id` `atmosphere-grain`, high `zIndex` (e.g. 80–99) at low alpha. Different seeds change the grain; the official determinism check still passes. Must not be obvious at a glance from 1280×720; visible only as atmosphere.

### 7. `pz-07-weather-mapper`

- **Deliverable:** A pure function that maps a normalized weather value to a suggested palette id and intensity hints for modules (`bloom`, `veil`, `grain` in `0..1`).
- **Allowed files:** `src/weather-map.js`, `fixtures/weather-map-cases.json`.
- **Dependencies:** `src/weather.js` normalize/fingerprint. No fetch.
- **Acceptance:** Exported `mapWeather(weather)` is deterministic. The fixture file contains at least four cases (clear day, marine layer, overcast night, hot clear). Include a `node --test` block at the bottom of `src/weather-map.js` and document `node --test src/weather-map.js` at the top of that file. The coordinator runs that command in addition to `npm run check`. Do not add other files.

### 8. `pz-08-weather-host-menlo-park`

- **Deliverable:** A host-side adapter that can fetch current weather for the default Menlo Park coordinates and normalize it to the weather schema, with a timeout and fallback to `fixtures/weather-menlo-park-default.json`.
- **Allowed files:** `src/weather-host.js` only.
- **Dependencies:** `src/weather.js`, Open-Meteo or another public no-key API. Must not be imported from `modules/`.
- **Acceptance:** `loadWeather({ latitude, longitude, fallback, fetchImpl, now })` returns a normalized weather object. With a mocked `fetchImpl`, it is deterministic and has no live network. On timeout or HTTP error, it returns the fallback and a `source: "fallback"` flag. Live fetch may be demonstrated in comments; checks must not depend on the network. `npm run check` still passes because modules do not call this file.

### 9. `pz-09-module-cloud-shadow`

- **Deliverable:** Slow shadow or luminance modulation suggesting cloud movement, using `cloudCover` and `windSpeedMps` (speed of drift, not a weather vane).
- **Allowed files:** `modules/cloud-shadow.js` only.
- **Dependencies:** Module interface and weather numerics.
- **Acceptance:** `meta.id` `cloud-shadow`. Drift is a function of seed, time, and wind, not of wall-clock date. Checks pass. Visual review: a passing dimness, not a hard eclipse or cartoon cloud.

### 10. `pz-10-snapshot-harness`

- **Deliverable:** A check that writes a dated-style, fixed-seed official still into `checks/output/official-still.png` and a short visual review checklist used by the conductor.
- **Allowed files:** `checks/official-still.mjs`, `docs/VISUAL_REVIEW.md`.
- **Dependencies:** Existing `checks/chrome.mjs`.
- **Acceptance:** `node checks/official-still.mjs` writes a 1280×720 PNG still for `seed=period-zero-review` and `time=0`. `docs/VISUAL_REVIEW.md` lists the brief’s visual criteria as a yes/no checklist. Existing `npm run check` remains green (do not break the four official checks; this extra script may be added to `checks/run-all.mjs` only if the change stays within these allowed files — `checks/run-all.mjs` is **not** allowed, so keep the new script standalone).

### 11. `pz-11-module-template-docs`

- **Deliverable:** A starter module template and a short addition to contributor docs that points at it.
- **Allowed files:** `modules/_template.js`, `CONTRIBUTING.md`.
- **Dependencies:** Module interface and official `horizon-veil` as the reference implementation. The template must not become a default loaded module.
- **Acceptance:** `_template.js` exports `meta` and a `draw` stub that compiles, uses `input.rng`, and draws nothing loud (or a commented empty body). `CONTRIBUTING.md` gains a “Start from the template” section. `bootstrap.js` must **not** import the template. `npm run check` passes (lint walks `modules/`, so the template must satisfy lint).

### 12. `pz-12-still-export-control`

- **Deliverable:** A still-export helper so a reviewer can download one deterministic PNG from the page (or a tiny documented key binding) without changing the default loop for ordinary visitors.
- **Allowed files:** `src/export-still.js`, `src/bootstrap.js`, `index.html`.
- **Dependencies:** Existing engine `frame()` and review query params.
- **Acceptance:** With `?review=1`, a control or documented key (e.g. `E`) triggers a PNG download of the current canvas. Default loop without `review` is unchanged. Checks, which already use `review=1`, still pass. No new network. No watermark text on the image.

---

## Posting notes (after funding approval only)

- Currency: OUSD, Tempo. Never USDC, never Base.
- Mode: `claim`. Reward: `1`. `require_verified`: `tap:identity:verified`.
- `max` on each post must cover the 1.00 OUSD escrow plus any documented action fee.
- After each post, read the task back and record id, eligibility, reward, and asset in `COORDINATOR_HANDOFF.md`.
- Keep 3–5 funded tasks open at a time in the later rolling loop, not all twelve at once, unless Cuy prefers a single batch.
