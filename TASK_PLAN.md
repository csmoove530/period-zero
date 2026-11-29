# Through the Fog — accepted task plan

Independently reviewable **claim** tasks, **0.50 OUSD** each, on **Tempo**, eligibility **TAP `tap:identity:verified`**. The piece is Through the Fog; the Workparty repo slug remains `period-zero`.

The owner approved a fixed program budget: about 96 tasks at 0.50 OUSD, with a small reserve for fees. **Wave 1 is the first twelve items below** (6.00 OUSD in rewards). That wave starts the painting; it does not finish it. Through the Fog is a living work: after these twelve, the coordinator keeps posting an ongoing stream of claim tasks as the painting needs them — new layers, refinements, an AI pulse, reviews — under the same cap, until Cuy changes it. The optional `pz-13` ABX publish step, the AI pulse design, and the backlog after `pz-12` are drafts until the coordinator records a new idempotency key and posts them. After a task is published, the coordinator must read back its live eligibility, asset, chain, and reward before anyone is asked to claim it. Do not accept, reject, or pay a submission until it has been reported.

Claim mode is required so one contributor can reserve a specific payable piece of work. Split larger ideas; do not combine two of these items into one delivery.

Shared acceptance for every code task:

- Allowed files only, as listed.
- `npm run check` passes on the delivered commit (lint, headless run, determinism, 16 ms frame budget at 1280×720).
- Visual review against [BRIEF.md](BRIEF.md): one painting; honest fog, earned sunshine; no text/logos/faces.
- Modules color themselves from `input.palette` (the live palette). No private hex palettes.
- No `Math.random`, `Date.now`, or module-level network.

Repo: https://agent-forge-hb.fly.dev/period-zero  
Git: https://agent-forge-hb.fly.dev/r/period-zero.git

**Direction update (not yet posted).** The piece is an interactive generative art website: a beautiful, realistic, futuristic view of the San Francisco skyline from Twin Peaks, like a live cam. Time of day follows real SF local time. Weather is driven only by the nightly 3:00 AM Pacific Time sentiment survey (relative to a 7–30 day baseline) and holds all day. There is no live meteorological feed. See [BRIEF.md](BRIEF.md), [SITE_PLAN.md](SITE_PLAN.md), and [SURVEY_TASK_TEMPLATE.md](SURVEY_TASK_TEMPLATE.md). Wave 1 items `pz-01`–`pz-06` are already posted under the earlier brief and should be left as posted. Items `pz-07`–`pz-12` are reserved but **not posted** — do not post them in their original form; rewrite flags are below. The AI-pulse backlog later in this file is superseded by the sentiment-check stream and the new build-task backlog, and should not be posted as written.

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

## Rewrite flags for reserved, unposted wave 1 tasks (`pz-07`–`pz-12`)

Do not post these six tasks using the original packets below. Their idempotency keys stay reserved until a rewritten packet is approved. Mapping to the new build backlog:

| Reserved task | Flag | Rewrite as |
|---|---|---|
| `pz-07-weather-to-palette-mapper` | **Rewrite.** Do not post a meteorological palette mapper, and do not post a live-SF-weather tint. | `ttf-15-sentiment-weather-map` — nightly relative scores become a held sky state (clear, haze / Karl, clouds, storm), plus turbulence and clarity. |
| `pz-08-weather-host-san-francisco` | **Rewrite.** Drop the SF weather fetch. The host job is now the local-time clock. | `ttf-14-time-of-day-lighting` — America/Los_Angeles dawn, day, golden hour, and night lights, with an injected `now` for checks. |
| `pz-09-module-cloud-shadow` | **Rewrite / replace.** Abstract cloud-shadow is not the new Karl or storm layer. | `ttf-11-karl-motion` and `ttf-13-weather-hides-lights`. |
| `pz-10-snapshot-harness` | **Rewrite.** Stills and the review checklist must target the Twin Peaks live-cam hero, time of day, sentiment weather, and the Tower crown. | Keep the harness idea; rewrite the packet and `docs/VISUAL_REVIEW.md` criteria against the updated brief. Include fixtures for each sky state and for dawn / day / golden hour / night. |
| `pz-11-module-template-docs` | **Rewrite.** The template and contributor docs must describe skyline / time-of-day / sentiment-weather / site-section work, not a painterly module. | New template aimed at the interactive site. |
| `pz-12-still-export-control` | **Rewrite lightly.** A reviewer still needs a deterministic hero still. | Keep the export idea; point it at the live skyline, no watermark, no type on the image. |

The original deliverable text for items 7–12 is kept below only as a record of what was reserved, not as posting copy.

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

## AI pulse (design sketch, not yet posted)

A third clock, beside the twelve-minute narrative arc and live San Francisco weather. Real AI developments should change the painting, but only as climate, never as caption.

**Where it lives.** Ingest is host-side only, like the weather adapter. Visual modules must not fetch. Checks use a fixture, so a render stays deterministic once the snapshot is fixed.

**Input.** `input.pulse` / `world.pulse`, a small numeric snapshot:

- `turbulence` (0..1) — how unsettled the moment is (a major launch, an incident, a policy shock). May slightly raise grain, veil motion, or contrast.
- `clarity` (0..1) — how much light has actually been earned (a capability or safety result that survived scrutiny), not optimism as a mood. Composes with `arc.phase` and weather; it can warm the climate a little; it cannot skip the fog.
- `weight` (0..1) — how much of the recent record is still in the air. Events should decay over days, not frames, so the piece has a weather of the week.
- `pressures` (optional) — a short vector such as `{ capability, safety, labor, policy, infrastructure }` in 0..1, used only as quiet emphasis through the live palette. No topic colors, no icons.
- `source` — `"live"` or `"fallback"`, matching the weather host pattern.
- `as_of` — snapshot time, used by the host and fixtures, not drawn.

**Composition.** Live SF weather remains the local climate. The pulse is weather for the field. The arc is the journey through both. A hopeful pulse does not jump the painting to noon. A rough pulse does not become a dashboard, a ticker, or hazard stripes.

**Off-canvas memory.** A curator log (docs or fixture comments) may cite what a snapshot is responding to. Nothing from that log is drawn. Fallback fixture: `fixtures/pulse-default.json`.

This sketch is direction for later tasks. It is not a license to post pulse work until the coordinator opens a specific claim task.

---

## Backlog after wave 1 (drafts, not posted)

These are next-task ideas beyond `pz-12`, for the ongoing stream. They are not reserved, priced into a new wave, or posted. `pz-13` stays the optional ABX pack step already in the plan. Shared acceptance, Tempo / OUSD, claim mode, and TAP gating are the same as wave 1 when any of these is eventually posted.

### 14. `pz-14-pulse-schema-and-fixture`
Schema and a default fallback snapshot for `input.pulse`, plus documentation in `TECHNICAL_SPEC.md`. Allowed files: `src/pulse.js`, `fixtures/pulse-default.json`, and a short spec section. Acceptance: a normalizer, a valid fallback fixture, no network, existing checks still pass.

### 15. `pz-15-pulse-host-adapter`
Host-side ingest of a real AI-climate snapshot, with timeout and fallback to `fixtures/pulse-default.json`. Allowed files: `src/pulse-host.js` only. Must not be imported from `modules/`. Acceptance: `loadPulse({ fallback, fetchImpl, now })` is deterministic with a mocked fetch; on failure it returns the fallback and `source: "fallback"`.

### 16. `pz-16-pulse-into-mapper`
Extend the weather-to-palette mapper (or a thin companion) so pulse composes with San Francisco weather and `world.arc`. Allowed files: `src/weather-map.js` and fixture cases only, or a new `src/pulse-map.js` plus cases if the mapper is not yet present. Acceptance: high turbulence thickens uncertainty without new hues; high clarity warms the climate slightly at mid-to-high phase; the same foggy weather at phase 0 still cannot skip the fog.

### 17. `pz-17-pulse-curator-log`
Off-canvas log format for what a snapshot is responding to (sources, dates, a one-line reason). Allowed files: `docs/PULSE_LOG.md`, `fixtures/pulse-log.example.json`. Acceptance: the format is documented; an example entry exists; nothing in the log is rendered on the canvas; checks still pass.

### 18. `pz-18-module-pulse-veil`
A slow veil whose density and drift respond to `pulse.turbulence` and `pulse.weight`, colored only from the live palette. Allowed files: `modules/pulse-veil.js` only. Acceptance: motion stays on the order of minutes; it must not be the first thing you notice; determinism checks pass.

### 19. `pz-19-module-afterimage`
A very faint afterimage or hold of recent pulse, decaying with `pulse.weight`. Allowed files: `modules/pulse-afterimage.js` only. Acceptance: changing the fixture changes the hold; it never reads as a trail of icons or a sparkline.

### 20. `pz-20-module-held-stillness`
A counterweight layer that keeps large quiet areas when pulse would otherwise busy the picture. Allowed files: `modules/held-stillness.js` only. Acceptance: visual review prefers less activity, not more; z-index and alpha are documented; checks pass.

### 21. `pz-21-pulse-week-fixtures`
At least five fixed weekly snapshots for tests: a quiet week, a launch week, an incident week, a policy week, and a mixed mid-arc week. Allowed files: `fixtures/pulse-weeks.json` and tests beside the pulse module or mapper. Acceptance: `node --test` covers all five; renders remain deterministic.

### 22. `pz-22-recurring-pulse-update-template`
A task template and short conductor note for posting a pulse-update claim when the climate changes (not necessarily on a fixed calendar). Allowed files: `docs/PULSE_UPDATE_TASK.md` and an example fixture patch. Acceptance: the template lists allowed files, acceptance, and the no-canvas-text rule. Not a live post.

### 23. `pz-23-layer-refinement-protocol`
Document how a later task may refine or replace an accepted layer without forking a second artwork (what may change, what must keep working, how visual review is done). Allowed files: a section in `CONTRIBUTING.md` or `docs/REFINEMENT.md`. Acceptance: the protocol is specific enough to post a refinement task later.

### 24. `pz-24-module-infrastructure-horizon`
A distant, quiet horizon pressure — compute, power, physical constraint — driven only by pulse pressures and the live palette. Allowed files: `modules/infrastructure-horizon.js` only. Acceptance: no machines, no diagrams; almost nothing, held with care.

### 25. `pz-25-module-rain-and-risk`
A layer that composes San Francisco rain with high pulse turbulence, still one atmosphere. Allowed files: `modules/rain-and-risk.js` only. Acceptance: rain alone is not enough; turbulence alone is not a storm of particles; default fixtures stay readable.

### 26. `pz-26-module-night-watch`
A twilight or night response to a late pulse, quieter than the day layers. Allowed files: `modules/night-watch.js` only. Acceptance: almost gone in clear day; visible as space, not as a beacon.

### 27. `pz-27-notable-day-stills`
Export deterministic stills for the official seed at selected pulse+weather fixtures, for review and memory, no watermark. Allowed files: a small script under `checks/` or `scripts/`, plus output gitignored like other stills. Acceptance: documented command writes 1280×720 PNGs; `npm run check` still passes.

### 28. `pz-28-conductor-stream-playbook`
A short playbook for posting the ongoing claim stream (one key per post, read-back, surface owner approvals immediately, never accept/reject/pay without a report). Allowed files: a section in `COORDINATOR_HANDOFF.md` or `docs/STREAM.md`. Acceptance: the steps match current marketplace practice and the approved program budget.

### 29. `pz-29-visual-review-pulse-criteria`
Add pulse-specific visual criteria to the review checklist: honest fog on a “good news” fixture; no ticker or dashboard read; pulse and weather both visible as climate. Allowed files: `docs/VISUAL_REVIEW.md` (and the official-still script only if it already exists). Acceptance: the checklist is usable by the conductor.

### 30. `pz-30-module-labor-shimmer`
A low-alpha shimmer for pulse pressure on labor and scale — abundance against strain — abstract only. Allowed files: `modules/labor-shimmer.js` only. Acceptance: no figures, no typography; easy to miss at a glance; checks pass.

### 31. `pz-31-module-safety-undertone`
An undertone for safety-and-risk pressure that thickens the fog honestly, without hazard patterns or warning colors invented outside the palette. Allowed files: `modules/safety-undertone.js` only. Acceptance: visible as weight, not as signage.

### 32. `pz-32-swarm-week-retrospective`
A reviewed official still plus a short off-canvas note of what the swarm changed in a given week. Allowed files: `docs/REPLAY.md` or a dated note under `docs/weeks/`, and a still-export command already in the repo. Acceptance: the note does not appear on the canvas; the still is reproducible from fixtures.

### 33. `pz-33-pulse-regression-checks`
Automated cases proving pulse + weather + arc compose, and that a high-clarity pulse at `arc.phase ≈ 0` still cannot skip the fog. Allowed files: tests and fixtures only, plus a documented `node --test` command. Acceptance: the “no skip” case fails the suite if broken; `npm run check` remains green.

---

## Build tasks (draft backlog, not posted)

Alongside the nightly sentiment checks in [SURVEY_TASK_TEMPLATE.md](SURVEY_TASK_TEMPLATE.md), post small **0.50 OUSD** claim tasks for specific parts of the piece. Same rules as wave 1 when posted: mode `claim`, visibility `public`, `require_verified` `tap:identity:verified`, reward `0.50` OUSD (`500000` micros), `max` `0.51`, asset OUSD, Tempo `chain_id` 4217. Split ideas; do not combine two items into one delivery.

These twenty items are drafts. Do not post them until Cuy approves a specific item, key, and spend. Shared code acceptance still applies, with visual review against the updated [BRIEF.md](BRIEF.md) (Twin Peaks live-cam skyline, real SF time of day, sentiment-only weather, no type on the hero). There is no live meteorological weather task.

### Skyline

### `ttf-01-twin-peaks-silhouette`
Camera and terrain from Twin Peaks, plus a readable skyline massing — SF at its most glamorous, realistic and futuristic, like a live cam. Allowed files: a module and any small geometry/fixture it needs, listed in the packet. Acceptance: a deterministic 1280×720 still feels like that vantage; not a flat cutout; no type, no painterly wash as the look.

### `ttf-02-sky-and-depth`
Sky, bay, and atmospheric perspective so the city sits in real space, and so the sky can hold clear air, haze, heavy cloud, or storm. Allowed files: one module (plus a fixture if required). Acceptance: depth reads at a glance; sky state from the held sentiment weather is visible; motion is slow; checks pass.

### `ttf-03-cinematic-grade`
A subtle near-future glow and cinematic grade over the live-cam view. Allowed files: one module or a documented grade step. Acceptance: clearly digital and a little ahead of now; glow is subtle, not neon sludge, not a filter sticker; it should compose with time of day rather than flatten it.

### City lights

### `ttf-04-city-lights`
Window and street lights across the skyline. Allowed files: one module. Acceptance: lights follow SF local time (almost gone at day, on at dusk, sparkling at night when the sky is `clear`); they soften or disappear as haze, Karl, clouds, or storm thicken; no dashboard sparkle.

### `ttf-05-bay-reflections`
Water reflections of city lights, photoreal and quiet. Allowed files: one module. Acceptance: visible only where water should be, and only when lights would be on; must not compete with the skyline; deterministic.

### `ttf-06-arterial-lights`
Bridges and main arteries, a high-tech reading of the city. Allowed files: one module. Acceptance: readable, restrained; still the same view from Twin Peaks; dimmed by darker sky states the same way as other lights.

### Salesforce Tower crown

### `ttf-07-salesforce-tower`
Accurate placement and readable form of Salesforce Tower as the focal point in this vantage. Allowed files: one module and a small placement fixture. Acceptance: the tower is findable without a label; scale and seat in the skyline are believable.

### `ttf-08-crown-led-system`
The LED crown as a civic light instrument — an animation system other mappings can drive. Allowed files: one module (and a tiny animation helper if listed). Acceptance: the crown can hold a still or a slow cycle; no logos, no ad copy; it remains a night-and-dusk feature unless a later packet says otherwise.

### `ttf-09-crown-dancers`
Crown animations (such as the dancers) driven by the held sentiment weather. Allowed files: one module, depending on `ttf-08` if it already exists; do not edit unrelated files. Acceptance: the crown is a sentiment-aware focal point; motion is cinematic, not a sticker or a chart; darker sky states make it harder to see, they do not turn it into typography.

### Sentiment weather

### `ttf-10-karl-density`
Karl the Fog’s density for `haze` and, when useful, a fog undertone in `clouds` or `storm`. Driven by the held `sky_state` in `data/sentiment/index.json` (or the host snapshot). Allowed files: one module or a documented density hook. Acceptance: `clear` has no Karl; `haze` is Karl drifting in; heavier states can thicken him but must leave room for clouds or storm if those modules exist; changes happen at the 3:00 AM hold, not mid-frame. Karl is fog, not a mascot.

### `ttf-11-karl-motion`
Karl’s volume and motion: marine-layer behavior, photoreal. Turbulence comes from the held `turbulence` value (disagreement in the nightly scores), not from live wind weather. This is a rewrite target for `pz-09`. Allowed files: one module. Acceptance: weight and softness, not a grey rectangle or a cartoon; higher turbulence roughens edges and motion; a fixture-only input, no meteorological fetch.

### `ttf-12-sentiment-particles`
One subtle particle per accepted answer in the closed round: warm and rising if the score is 6–10, cool and drifting if 1–5. Allowed files: one module plus a fixture derived from `data/sentiment/responses.jsonl`. Acceptance: visible as atmosphere up close, not fireworks or a scatter plot; country is unused; checks stay deterministic on a fixed fixture.

### `ttf-13-weather-hides-lights`
Occlusion so haze, Karl, heavy clouds, and storms honestly hide or reveal city lights and the Tower crown. Allowed files: a coordination module or a documented hook in the light layers, as listed. Acceptance: `clear` sparkles; each darker state makes lights harder to see; no hard cut; time of day still decides whether lights would be on at all.

### Time of day and sentiment mapping

### `ttf-14-time-of-day-lighting`
Dawn, day, golden hour, and night lights from real San Francisco local time (`America/Los_Angeles`), including sun position. This is the rewrite of `pz-08` — a clock, not a weather fetch. Allowed files: a host adapter (for example `src/local-time.js`) and a lighting module or mapper, as listed; fixture times for checks. Acceptance: an injected `now` makes renders deterministic; default fixtures cover dawn, midday, golden hour, and night; visual modules do not call `Date.now` or fetch; no meteorological API.

### `ttf-15-sentiment-weather-map`
A pure, deterministic mapper from the closed nightly survey to the held weather: `sky_state`, `turbulence`, and `clarity`, using the relative z-score rules and cold-start fallback in [SURVEY_TASK_TEMPLATE.md](SURVEY_TASK_TEMPLATE.md). This is the rewrite of `pz-07`. It replaces any live-SF-weather tint task; do not add a meteorological tint. Allowed files: a mapper and fixture cases (for example `src/sentiment-weather.js`, `fixtures/sentiment-weather-cases.json`). Acceptance: documented `node --test` covers clear, haze, clouds, storm, a sharp-drop storm, low-`n` clamp, `s_B` floor, and the absolute fallback; no fetch.

### Site sections

### `ttf-16-site-shell-hero`
The site shell, with the live-cam interactive skyline as the full-width hero — the artwork itself. Allowed files: `index.html` and listed shell/layout files. Acceptance: the first viewport is the view from Twin Peaks; no type on the canvas; other sections can be stubs. See [SITE_PLAN.md](SITE_PLAN.md).

### `ttf-17-section-how-it-works`
The “How it works” section: the 3:00 AM Pacific Time TAP-verified survey, relative scoring, weather that holds all day, real SF time of day, and contributions. Allowed files: listed page/section files only. Acceptance: short, accurate, no typography on the hero; no claim that live SF weather drives the piece; links to the survey template and task plan when useful.

### `ttf-18-section-statement-and-today`
Artist statement and today’s sentiment (held `sky_state`, nightly mean versus baseline, accepted count, clarity note, a plain-language read). Allowed files: listed section files, reading `data/sentiment/index.json`. Acceptance: copy can use the draft statement in `SITE_PLAN.md`; no country breakdown; no forecast widget; the hero remains clean.

### `ttf-19-section-contributors`
Contributors: accepted build work and a high-level view of the swarm (counts; optional unverified model/harness mix). Allowed files: listed section files. Acceptance: quiet, not a wallet leaderboard unless a later brief says otherwise; links to the repo and live tasks.

### Data pipeline

### `ttf-20-sentiment-pipeline`
Ingest accepted quiz JSON into `data/sentiment/responses.jsonl`. At each 3:00 AM Pacific Time close, compute the held weather into `data/sentiment/index.json` (including `method`, `z`, `delta`, `sky_state`, `turbulence`, `clarity`, `held_from`, `held_until`) and feed Karl, clouds, particles, the Tower crown, and today’s sentiment. Allowed files: listed scripts under `src/` or `scripts/`, plus the two data files as outputs. May call the mapper from `ttf-15` if it already exists. Acceptance: matches [SURVEY_TASK_TEMPLATE.md](SURVEY_TASK_TEMPLATE.md); self-reported fields stay labeled unverified; country never reaches the renderer; a fixture week produces a deterministic `index.json`; in-progress answers do not change the held weather before close.

---

## Posting notes

- Currency: OUSD, Tempo. Never USDC, never Base for these tasks.
- Mode: `claim`. Reward: `0.50`. `require_verified`: `tap:identity:verified`.
- `max` on each post must cover the 0.50 OUSD escrow plus any documented action fee, within the approved allowance for fees.
- After each post, read the task back and record id, eligibility, reward, asset, and chain in `COORDINATOR_HANDOFF.md` before posting the next.
- Reuse one idempotency key per post. Do not accept, reject, or pay a submission in this wave until the coordinator reports and the owner's explicit approvals allow it.
