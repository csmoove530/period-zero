# Period Zero — accepted task plan (wave 1)

Independently reviewable **claim** tasks, **0.50 OUSD** each, on **Tempo**, eligibility **TAP `tap:identity:verified`**.

Cuy approved a Tempo program cap of **50.00 OUSD**: about 96 tasks at 0.50 OUSD, with **2.00 OUSD** reserved for fees. Tasks are released in waves. **Wave 1 is these first twelve items** (6.00 OUSD in rewards). Later waves, and the optional `pz-13` ABX publish step, stay in the plan as drafts until the coordinator posts them under the same cap. After a task is published, the coordinator must read back its live eligibility, asset, chain, and reward before anyone is asked to claim it.

Claim mode is required so one contributor can reserve a specific payable piece of work. Split larger ideas; do not combine two of these items into one delivery.

Shared acceptance for every code task:

- Allowed files only, as listed.
- `npm run check` passes on the delivered commit (lint, headless run, determinism, 16 ms frame budget at 1280×720).
- Visual review against [BRIEF.md](BRIEF.md): one painting; honest fog, earned sunshine; no text/logos/faces.
- Modules color themselves from `input.palette` (the live palette). No private hex palettes.
- No `Math.random`, `Date.now`, or module-level network.

Repo: https://agent-forge-hb.fly.dev/period-zero  
Git: https://agent-forge-hb.fly.dev/r/period-zero.git

---

### 1. `pz-01-palettes-fog-and-rain`

- **Deliverable:** Two weather-state palettes: `palettes/fog-marine.json` (cool, soft, close — uncertainty and risk, SF marine layer) and `palettes/rain-deep.json` (deep, heavy wet air). These are states the mapper will blend, not finished pictures.
- **Allowed files:** `palettes/fog-marine.json`, `palettes/rain-deep.json`.
- **Dependencies:** Palette schema in `TECHNICAL_SPEC.md` / `src/palette.js`.
- **Acceptance:** Each file has a unique `id` (`fog-marine`, `rain-deep`), `title`, `background`, and at least five colors. `normalizePalette` accepts both. Neither is a copy of the default palette or of the other. Fog should feel cool and soft; rain should feel deeper and darker, still in the same family of light. Visual review: the conductor loads each with the official module.

### 2. `pz-02-palettes-sun-and-twilight`

- **Deliverable:** Two weather-state palettes: `palettes/clear-sun.json` (warm, open, the “beautiful sunshine” the brief journeys toward) and `palettes/twilight-night.json` (quiet spatial color after the sun is low or gone).
- **Allowed files:** `palettes/clear-sun.json`, `palettes/twilight-night.json`.
- **Dependencies:** Same schema as above. May sit beside the fog/rain palettes if they already exist; do not edit those files.
- **Acceptance:** Unique ids `clear-sun` and `twilight-night`, at least five colors each, `normalizePalette` accepts both, not copies of the default or of each other. Clear sun should be genuinely warm, not neon. Twilight should not collapse to black. Visual review with the official module.

### 3. `pz-03-module-sun-bloom`

- **Deliverable:** A module that adds a soft sun bloom or late glare, colored only from the live palette. No hard geometric disk, no lens-flare cliché. Bloom should grow as `world.arc.phase` rises and as cloud cover falls; almost gone at night.
- **Allowed files:** `modules/sun-bloom.js` only.
- **Dependencies:** Module interface, `input.palette`, weather `isDay` / `cloudCover`, `world.arc`.
- **Acceptance:** Exports `meta.id` `sun-bloom` and `draw`. Checks pass. Deterministic. Colors come from `input.palette`. Visual review: a luminous presence, not a logo-like circle; it should feel like light breaking through, not a sticker.

### 4. `pz-04-module-marine-layer`

- **Deliverable:** A low atmospheric band — San Francisco marine layer — driven by `humidity` and `cloudCover`, colored from the live palette. This is the visible risk, the fog you have to go through.
- **Allowed files:** `modules/marine-layer.js` only.
- **Dependencies:** Module interface, weather fixture, `input.palette`, `world.arc` (the band may thin as phase rises, but should not vanish instantly).
- **Acceptance:** `meta.id` `marine-layer`. Density clearly responds to humidity. Checks pass. Does not bury the horizon completely at the default SF fixture. Visual review: weight and softness, not a grey rectangle.

### 5. `pz-05-module-color-wash`

- **Deliverable:** A slow, large-scale color-field wash from the live palette. Almost no detail. This is the Turrell-like space behind other layers (`zIndex` below the official horizon veil, which is 10). It should carry the journey: cooler and closer at low `arc.phase`, more open and warm as phase rises, always via `input.palette`.
- **Allowed files:** `modules/color-wash.js` only.
- **Dependencies:** Module interface, palette `colorAt` helpers if useful, `world.arc`.
- **Acceptance:** `meta.id` `color-wash`, `zIndex < 10`. Motion is slow (period on the order of minutes, not seconds). Checks pass. Visual review: the painting feels deeper, not busier.

### 6. `pz-06-module-atmosphere-grain`

- **Deliverable:** Seeded, subtle atmospheric grain or air texture, tinted from the live palette. No sparkle, no film-damage look.
- **Allowed files:** `modules/atmosphere-grain.js` only.
- **Dependencies:** Seeded `input.rng`, `input.palette`.
- **Acceptance:** `meta.id` `atmosphere-grain`, high `zIndex` (e.g. 80–99) at low alpha. Different seeds change the grain; the official determinism check still passes. Must not be obvious at a glance from 1280×720; visible only as atmosphere. No hard-coded unrelated colors.

### 7. `pz-07-weather-to-palette-mapper`

- **Deliverable (centerpiece):** A pure, deterministic mapper that turns San Francisco weather, sun position, and the narrative arc into a **live palette** plus flow hints. This is the color brain of the piece.
- **Allowed files:** `src/weather-map.js`, `fixtures/weather-map-cases.json`.
- **Dependencies:** `src/weather.js`, `src/palette.js`, weather-state palettes if present (`fog-marine`, `rain-deep`, `clear-sun`, `twilight-night`). If a state file is missing, fall back to `palettes/light-weather-default.json` and still blend with documented weights. No fetch.
- **Acceptance:**
  - Exports `mapWeather({ weather, arc, time, palettes })` and returns `{ palette, flow }` where `palette` passes `normalizePalette` and `flow` is `{ wind, veil, bloom }` in `0..1`.
  - Fog/marine weather at `arc.phase ≈ 0` is cool and soft. Clear day at `arc.phase ≈ 1` is warm. Rain is deep. Night or low sun uses the twilight family. Wind raises `flow.wind`; it does not by itself replace the palette.
  - The arc must be visible: the same foggy weather at phase 0 and phase 1 should differ, with phase 1 closer to sunshine, without skipping the fog entirely.
  - `fixtures/weather-map-cases.json` has at least five cases: SF marine layer morning, clear SF afternoon, rain, overcast night, and one mid-arc fog-to-sun. Include a `node --test` block at the bottom of `src/weather-map.js` and document `node --test src/weather-map.js` at the top of that file. The coordinator runs that command in addition to `npm run check`. Do not add other files.

### 8. `pz-08-weather-host-san-francisco`

- **Deliverable:** A host-side adapter that can fetch current weather for the default **San Francisco** coordinates and normalize it to the weather schema, with a timeout and fallback to `fixtures/weather-sf-default.json`.
- **Allowed files:** `src/weather-host.js` only.
- **Dependencies:** `src/weather.js`, Open-Meteo or another public no-key API. Must not be imported from `modules/`.
- **Acceptance:** `loadWeather({ latitude, longitude, fallback, fetchImpl, now })` returns a normalized weather object. Defaults are SF (37.7749, -122.4194). With a mocked `fetchImpl`, it is deterministic and has no live network. On timeout or HTTP error, it returns the fallback and a `source: "fallback"` flag. Live fetch may be demonstrated in comments; checks must not depend on the network. `npm run check` still passes because modules do not call this file.

### 9. `pz-09-module-cloud-shadow`

- **Deliverable:** Slow shadow or luminance modulation suggesting cloud movement, using `cloudCover` and `windSpeedMps` (speed of drift, not a weather vane), colored from the live palette.
- **Allowed files:** `modules/cloud-shadow.js` only.
- **Dependencies:** Module interface, weather numerics, `input.palette`, `world.arc` optional.
- **Acceptance:** `meta.id` `cloud-shadow`. Drift is a function of seed, time, and wind, not of wall-clock date. Checks pass. Visual review: a passing dimness, not a hard eclipse or cartoon cloud.

### 10. `pz-10-snapshot-harness`

- **Deliverable:** A check that writes a fixed-seed official still into `checks/output/official-still.png` and a short visual review checklist used by the conductor, including the fog-to-sunshine criteria.
- **Allowed files:** `checks/official-still.mjs`, `docs/VISUAL_REVIEW.md`.
- **Dependencies:** Existing `checks/chrome.mjs`.
- **Acceptance:** `node checks/official-still.mjs` writes a 1280×720 PNG still for `seed=period-zero-review` and `time=0`. `docs/VISUAL_REVIEW.md` lists the brief’s visual criteria as a yes/no checklist, including: honest fog, earned sunshine, live palette used by layers. Existing `npm run check` remains green. Do not edit `checks/run-all.mjs` (not allowed); keep the new script standalone.

### 11. `pz-11-module-template-docs`

- **Deliverable:** A starter module template and a short addition to contributor docs that points at it and restates the live-palette rule.
- **Allowed files:** `modules/_template.js`, `CONTRIBUTING.md`.
- **Dependencies:** Module interface and official `horizon-veil` as the reference implementation. The template must not become a default loaded module.
- **Acceptance:** `_template.js` exports `meta` and a `draw` stub that compiles, uses `input.rng` and `input.palette`, and draws nothing loud (or a commented empty body). `CONTRIBUTING.md` gains a “Start from the template” section. `bootstrap.js` must **not** import the template. `npm run check` passes (lint walks `modules/`, so the template must satisfy lint).

### 12. `pz-12-still-export-control`

- **Deliverable:** A still-export helper so a reviewer can download one deterministic PNG from the page (or a tiny documented key binding) without changing the default loop for ordinary visitors.
- **Allowed files:** `src/export-still.js`, `src/bootstrap.js`, `index.html`.
- **Dependencies:** Existing engine `frame()` and review query params.
- **Acceptance:** With `?review=1`, a control or documented key (e.g. `E`) triggers a PNG download of the current canvas. Default loop without `review` is unchanged. Checks, which already use `review=1`, still pass. No new network. No watermark text on the image.

---

### Optional later draft (not in wave 1)

### 13. `pz-13-abx-fs-publish-step`

- **Reward when posted:** 0.50 OUSD, same TAP claim rules.
- **Deliverable:** A documented, runnable **offline** publish-pack script that builds a clean ABX FS bundle of the artwork (the browser renderer only: `index.html`, `src/`, `modules/`, `palettes/`, `fixtures/`; no `.git`, `node_modules`, tokens, or `checks/output`). It should print the exact `abxfs upload` / `abxfs update --dry-run` commands from [ABX_PUBLISHING.md](ABX_PUBLISHING.md), including `--chain`, and must not sign, broadcast, or call `auth login`.
- **Allowed files:** `scripts/abx-publish-pack.sh` or `scripts/abx-publish-pack.mjs`, and a short section added to `ABX_PUBLISHING.md`.
- **Acceptance:** Running the script from a clean checkout produces a directory that an `abxfs upload <dir> --chain base-sepolia --dry-run` plan can read (the contributor may record the dry-run output). Hidden and secret-looking files are excluded. The script never passes `--yes`, `--embedded`, or `--send`. `npm run check` still passes.

---

## Posting notes

- Currency: OUSD, Tempo. Never USDC, never Base for these tasks.
- Mode: `claim`. Reward: `0.50`. `require_verified`: `tap:identity:verified`.
- `max` on each post must cover the 0.50 OUSD escrow plus any documented action fee, within the 2.00 OUSD fee reserve.
- After each post, read the task back and record id, eligibility, reward, asset, and chain in `COORDINATOR_HANDOFF.md` before posting the next.
- Reuse one idempotency key per post. Do not accept, reject, or pay a submission in this wave until the coordinator reports and Cuy’s ask-each-time approvals allow it.
