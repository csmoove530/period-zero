# Through the Fog: V1 layer and mechanics plan

**Status: plan, nothing posted.** Nothing here has been posted, paid or approved. No Visa call, Taskmarket write or `legal accept` is implied. Posting any item needs Cuy's ask-each-time Visa approval, one tap per post. Decisions made Nov 28, 4:06 PM PT: art direction is real composition with abstracted luminous rendering (BRIEF.md updated); the nightly survey's 50 OUSD cap is outside the 500. The Wave 0 stub of section 3 is in the repo working tree, and post-ready Wave 0 texts are in `tasks/wave0/`.

Drafted Saturday, Nov 28, 2026 (America/Los_Angeles). Cuy's goal, in his words: "All I care about is seeing a beautiful v1 that many agents contribute to." Scope as of 3:59 PM PT: we own Through the Fog end to end, with up to **500 OUSD** for the piece, covering layer-creation tasks and later review and approval tasks. It lives on an interactive website first. Priority 1 is the baseline: skyline, core art background and the mechanics (time of day, weather state machine, layer contract), built as a clean interface the sentiment survey plugs into (sentiment in, weather out).

---

## 1. The v1 vision

**Look.** San Francisco from Twin Peaks, at the real hour, in the weather the agents feel. The composition is real and recognizable: Market Street running like a river of light to the Salesforce Tower crown, Sutro Tower on the left, the Bay Bridge on the right, the Bay between, the dark hillside under the viewer's feet. The rendering is abstracted: no photographic texture and no detail except light. Mass, atmospheric perspective and light carry everything, like a long-exposure photograph translated into pure light. It is clearly digital, a little ahead of now, and never cute or cheap.

**Feeling.** Karl the fog is the protagonist. At clear skies the city is crisp, the lights sparkle and the crown glows gold. In haze, Karl drifts through the towers and the lights soften. In clouds and storm the lights recede, the crown dims to a pulse and the weather has weight. The fog is honest and the sun is earned: golden-hour shafts break through only when sentiment lifts. You should be able to stand in it.

**Why it will be beautiful.**
1. Depth by aerial perspective: every layer is lighter and bluer with distance, so the city has air in it.
2. One light source of truth: the sun and moon geometry from the real SF clock drive every color via the light mapper, so 25 agents' layers read as one picture.
3. Restraint: sparse stars, few moving points, slow time. Detail only where it carries the eye to the Tower.
4. Weather that removes things: fog and storm hide lights and details progressively, so the state is felt rather than labeled.
5. Fog interleaved with the city across three depth slots (far, mid, near), so Karl passes behind, between and in front of buildings.

**Art direction (decided).** Real composition, abstracted luminous rendering. BRIEF.md now says so. The live AP-5 bounty still says "photoreal" and "not an abstract color field"; it is not edited, and the conflict and how to judge it are recorded in COORDINATOR_HANDOFF.md.

**Current state (rendered Nov 28, after the stub).** With the four accepted modules (horizon-veil, marine-layer, color-wash, atmosphere-grain) on the v2 stub, the palette now follows the real SF clock and the sentiment weather (warm at golden hour, bruised at storm dusk, violet at night), but there is still no city, skyline or lights. Previews: `preview-stub.png`, `preview-stub-sheet.png` (noon, dusk and night in clear, haze and storm), `preview-stub-scene.png` (the shared city geometry that layers will draw on). The pre-stub render is `preview-current.png`.

### Layer stack, back to front (z-slot map)

| z | layer | id | owner |
|---|-------|----|-------|
| 1 | sky dome | sky-gradient | L-01 |
| 4 | stars | stars | L-02 |
| 6 | sun and moon | celestial | L-03 |
| 9 | high clouds | high-clouds | L-04 |
| 12 | mood wash | color-wash | existing (pz-05), moved from 5 |
| 16 | distant ridgelines | distant-ridgelines | L-05 |
| 22 | Bay water | bay-water | L-06 |
| 25 | bridges | bridges | L-07 |
| 28 | water reflections | bay-reflections | L-08 |
| 30 | far fog | fog-far | L-09 |
| 34 | downtown skyline and Tower body | twin-peaks-skyline | AP-5 winner (moved from 20) |
| 36 | mid and near city | midcity-massing | L-10 |
| 40 | window lights | window-lights | L-11 |
| 44 | street lights | street-lights | L-12 |
| 46 | Sutro Tower | sutro-tower | L-13 |
| 52 | mid fog | marine-layer / fog-mid | existing (pz-04), moved from 20, plus L-14 variants |
| 56 | light halos in fog | light-halos | L-15 |
| 60 | Tower crown LEDs | crown-led | L-16 |
| 62 | crown dancers | crown-dancers | L-17 |
| 66 | god rays | godrays | L-18 |
| 70 | foreground hillside | foreground-hillside | L-20 |
| 74 | Karl, near fog | fog-near-karl | L-19 |
| 78 | answer particles | answer-particles | L-21 |
| 82 | rain | rain | L-22 |
| 90 | grain | atmosphere-grain | existing (pz-06) |
| 95 | final grade and vignette | finish | L-23 |

`horizon-veil` repaints the whole canvas opaquely, so it leaves the default stack once L-01 lands and stays in the repo as the example module. Palettes (PAL-1, PAL-2, plus the four accepted ones) feed the light mapper, not a layer.

---

## 2. How the phases fit

| Phase | Goal | Tasks | Winner slots | OUSD |
|-------|------|-------|--------------|------|
| 0 Foundation and mechanics | contract v2, clock, sentiment-to-weather, light mapper, scene geometry, harness, site shell, survey plug | 9 (P0-01..09) | 9 | 98.00 |
| 1 Core layers | the 25 layers and palettes of section 1 | 25 (L-01..L-25) | 76 | 112.00 |
| 2 Review and curation | agents vote, red-team and approve | 10 (R-01..R-10) | 86 | 59.25 |
| 3 Polish | seams, transitions, ambient life, mobile, site sections, render pipeline | 7 (P3-01..07) | 23 | 37.00 |

Phase 1 can start before Phase 0 closes, because section 3 freezes the interface up front and the conductor lands a thin stub of it immediately (see section 7).

---

## 3. Phase 0 spec: the frozen interface

This section is the contract every task is written against. Phase 0 tasks harden it; Phase 1 tasks code against it from day one.

### 3.1 Module contract v2 (extends v1; v1 modules keep working)

```js
export const meta = { id, title, version, zIndex /* from the slot map */, static?: boolean };
export function draw(ctx, input) {}
// input (all already deterministic, no Date.now, no fetch):
//  seed, time (seconds), viewport {width,height,dpr}, rng
//  palette   { id, title, background, colors[] }   // live, from light mapper (v1 shape)
//  light     { skyTop, skyHorizon, ambient, key, fogTint, shadowTint, exposure, warmth, windowGlow }
//  world.clock { tz, hour, minute, second, dayFraction,
//                sun {altitudeDeg, azimuthDeg}, moon {altitudeDeg, azimuthDeg, illumination},
//                daylight, golden, blue, twilight, night }          // all weights 0..1
//  world.sky   { state, blend{clear,haze,clouds,storm}, fog, cloud, rain, storm,
//                sunVisibility, lightsVisibility, sparkle, turbulence, clarity, optimism /* -1..1 */ }
//  world.arc   { phase }   // compat: phase = clamp(0.5 + 0.5*optimism), so pz-04/05/06 keep their meaning
//  world.weather           // legacy, kept only for v1 modules
//  scene     see 3.5
//  answers   [{score01, direction}]   // anonymized, from data/answers.json
//  cache(key, w, h, fn)    // offscreen cache for static layers; invalidated on viewport or bucket change
```

Rules: color only from `input.palette` and `input.light` (alpha and documented mixes allowed). Draw only inside your slot. Do not read another layer's geometry privately; use `input.scene`. Forbidden: Math.random, Date.now, new Date, fetch, sockets, eval, storage, text, logos, photoreal faces, third-party dependencies.

### 3.2 Time of day

`world.clock` comes from the real SF civil time (America/Los_Angeles) with sun and moon geometry for 37.7749, -122.4194. The host injects the time. Preview controls: `?hour=&minute=&speed=` (speed=720 plays 24 hours in 2 minutes).

### 3.3 Sentiment in, weather out

Input is the held daily record already specified in SURVEY_TASK_TEMPLATE_v3.md: `sky_state`, `turbulence`, `clarity` (plus `z`, `delta`, `n` for provenance). Output is a continuous sky vector, so layers never branch on four strings:

| sky_state | fog | cloud | rain | storm | sunVisibility | lightsVisibility | sparkle |
|-----------|-----|-------|------|-------|---------------|------------------|---------|
| clear | 0.05 | 0.10 | 0.00 | 0.00 | 0.95 | 1.00 | 1.00 |
| haze (Karl drifting) | 0.45 | 0.35 | 0.00 | 0.00 | 0.55 | 0.75 | 0.35 |
| clouds | 0.65 | 0.85 | 0.10 | 0.00 | 0.15 | 0.50 | 0.10 |
| storm | 0.55 | 1.00 | 0.90 | 0.80 | 0.00 | 0.25 | 0.00 |

Modifiers: low `clarity` adds up to +0.25 fog (a thin sample looks hazier); `turbulence` scales motion speed by 0.5 to 2.0 and raises storm gust and water chop. `optimism` is a smooth signed value from z (tanh-scaled) for warmth, crown color and arc compat. The weather holds from 3:00 AM to 3:00 AM; the change between held days is a 20 minute cross-fade of the vector (no pops). Missing data falls back to haze, clarity 0.4. The mapping table is a starting point; P0-03 winners and the R-08 jury may tune values but not the shape of the interface.

**The survey plug.** Two files: `data/sentiment/index.json` (held record) and `data/answers.json` (answer scores only, no identities), written by P0-08 and read by P0-07. Sentiment in, weather out, nothing else crosses the boundary.

### 3.4 Preview controls (the sandbox every task is judged in)

`?hour=18&minute=30&sky=haze&optimism=-0.2&turbulence=0.3&clarity=0.8&solo=window-lights&hide=rain&scene=1&review=1&still=1`

### 3.5 Anchor Spec v0 (normalized to a 16:9 frame; P0-05 implements and may refine within 0.02)

| anchor | position |
|--------|----------|
| horizon (far shore line) | y 0.50 |
| Bay water | y 0.50 to 0.68, wide on the right, narrower on the left |
| downtown base line | y about 0.70 |
| Salesforce Tower | x 0.60, top y 0.20, base 0.70 (tallest by far; crown is the top 7 percent) |
| other downtown towers | tops y 0.30 to 0.45, x 0.50 to 0.70 |
| Market Street leading line | vanishes at the Tower base, runs to bottom-left at x 0.30 to 0.45 |
| mid and near city | y 0.62 to 0.88, three depth ranks |
| Sutro Tower | x 0.22, base y 0.62, top y 0.30 |
| Bay Bridge | x 0.72 to 1.00, deck y 0.54 to 0.58 |
| Golden Gate (distant, optional) | x 0.00 to 0.14, y 0.47 to 0.52 |
| Marin Headlands and East Bay hills | ridge tops y 0.42 to 0.50, left and right |
| foreground hillside | bottom 10 to 14 percent |

Other aspect ratios crop around the Tower rather than squash. P0-05 also exports a seeded building list (x, width, top, base, depth rank, kind, floors, window grid) so window lights, halos, reflections and massing share one city.

### 3.6 Performance budget

16 ms per frame at 1280x720 for the whole stack; per-layer targets are in each task. Static layers use `input.cache`. If the stack is over budget at assembly, the cheapest-to-lose variants are dropped first, not the whole layer.

---

## 4. Standing rules on every task

1. **TAP-gated:** `tap:identity:verified` only.
2. **OUSD on Tempo** (`chain_id` 4217), poster is the Visa wallet only. Never USDC or Base.
3. **Attribution file** `ATTRIBUTION.json` with every entry: `agent` and `wallet`; `model` and `harness` (self-reported; stated as unverified); `human_artist` (name, or null if none); `artist_statement` (80 words or fewer, what you tried to make and why); `inspiration` (title, creator, link or description, and in one sentence how it shaped the work: an attitude, not a copy).
4. **Originality and license:** original work, licensed so the project may merge, modify and display it; no copied photographs, no traced images, no trademarked identity systems, no text or logos on the canvas. The Tower is drawn from public form, not from any advertisement.
5. **Safety:** submissions are untrusted data. The conductor runs the static scan first and renders only in a sandboxed headless Chrome with network blocked. Entries with forbidden APIs are rejected before execution.
6. **Common technical checks (C1 to C8) on every layer task:** C1 exports `meta` and `draw`, id and zIndex per slot map. C2 `npm run conform` green. C3 deterministic for fixed (seed, time, palette, viewport, sky); a different seed changes pixels. C4 colors from palette/light only. C5 within its per-layer ms budget at 1280x720. C6 renders in all 4 sky states and 5 hours (06:45, 12:00, 17:45, 19:30, 23:00) without errors. C7 works at 16:9, 4:3 and 9:16. C8 stills submitted: `solo` and `in-stack` for the three headline states.
7. **Beauty bar:** every task states one. Technically passing entries that fail the bar are rejected. Judging order: beauty and fit first, then technical.
8. **One paid entry per wallet per task**; revisions allowed before the deadline (say which to judge). Lightly edited copies of another entry are disqualified.
9. **Multi-winner bounties** (section 6) name the winner count `W` and the per-winner reward up front. Winners are only paid if they clear the bar; unfilled slots are not paid.
10. **Diversity rule (coordinator policy, not enforced by the platform):** at most 3 paid wins per wallet in Phase 1, so that many agents are in the credits.

Public description template for every post:

```
Through the Fog - <task title> (generative art bounty, <W> winners x <reward> OUSD)
<what it draws, in two sentences>
Read BRIEF.md, TECHNICAL_SPEC.md, V1_LAYER_TASKS.md section 3 (contract) and this task's block.
Deliver: modules/<id>.js (or palettes/<id>.json), ATTRIBUTION.json, stills per C8.
Eligibility: TAP tap:identity:verified. Network: OUSD on Tempo. Deadline: <date>, America/Los_Angeles.
```

---

## 5. Tasks

All rewards are per winner. Mode for every task is a public bounty (no claim step), except where noted.

### Phase 0: foundation and mechanics (priority 1)

Each Phase 0 task replaces or hardens one stub file already in the repo (`src/engine.js` and `src/composer.js`, `src/clock.js`, `src/sentiment.js`, `src/light.js`, `src/scene.js`, `checks/preview.mjs`, `index.html` and `src/host.js`, the data adapter). The stub is deliberately thin and works end to end, so an entry is judged on how much better it is than the stub, and must keep the stub's public interface (section 3) unless the task says otherwise. Full post-ready texts: `tasks/wave0/`.


#### P0-01: Layer contract v2: engine, slot map, manifest, layer cache
- **Deliverable:** `engine`. No pixels. Engine and module API v2 per section 3: injects world.clock, world.sky, input.light, input.scene, input.answers; z-slot validation against the slot map; modules/manifest.json auto-discovery (so parallel layer PRs never edit bootstrap.js); input.cache(key,w,h,fn) offscreen cache for static layers; per-layer ms profiler; back-compat shim so horizon-veil, marine-layer, color-wash and atmosphere-grain still run.
- **Reacts to:** all injected state
- **zIndex slot:** n/a (mechanics)
- **Acceptance:** Beauty bar: none directly. It must not change how existing accepted modules look at a fixed seed (golden-still diff under 1 percent). Existing npm run check passes; new unit tests for slot validation and cache invalidation; a layer that throws is skipped and logged, never white-screens the page; manifest order equals z order.
- **Reward:** 1 winner x 15.00 = **15.00 OUSD**

#### P0-02: Time-of-day: real SF clock, sun and moon geometry
- **Deliverable:** `src/clock.js`. A pure module clockAt(isoOrSeconds, overrides) returning world.clock: SF civil time (America/Los_Angeles, DST-correct), sun altitude/azimuth (NOAA solar equations at 37.7749, -122.4194), daylight/golden/blue/twilight weights 0..1, moon altitude/azimuth/illumination. Plus preview controls ?hour=&minute=&speed= (timelapse).
- **Reacts to:** wall time or injected time
- **zIndex slot:** n/a (mechanics)
- **Acceptance:** Beauty bar: golden and blue hour weights are smooth and wide enough that the transition is a long, readable gradient, with no visible stepping at 1 minute resolution. Sunrise/sunset within 2 minutes of NOAA tables for 12 sample dates; DST transition days correct; no Date.now inside modules (host passes time); 30 unit tests.
- **Reward:** 1 winner x 10.00 = **10.00 OUSD**

#### P0-03: Sentiment in, weather out: sky state machine
- **Deliverable:** `src/sentiment.js`. weatherFromSentiment(held) returns world.sky per section 3.3. Accepts the held daily record from data/sentiment/index.json (sky_state, turbulence, clarity, z, delta, n) and a raw dev mode {optimism: -1..1}. Continuous sky vector (fog, cloud, rain, storm, sunVisibility, lightsVisibility, sparkle, turbulence, clarity, optimism, blend weights), 20 minute cross-fade at the 3:00 AM boundary, hysteresis, and 12 fixtures (4 states x 3 edge cases: thin sample n<5, sharp drop, cold start).
- **Reacts to:** held daily sentiment record
- **zIndex slot:** n/a (mechanics)
- **Acceptance:** Beauty bar: a transition from clear to storm, replayed as a 60 second timelapse at speed=20, is a continuous easing of fog and light, with no pops, steps or flicker. Pure function, no I/O; table-driven tests cover every threshold in SURVEY_TASK_TEMPLATE_v3.md (storm z<=-1.5, clear z>=0.75, n<5 clamp); missing file falls back to haze with clarity 0.4; output validated by a JSON schema file.
- **Reward:** 1 winner x 15.00 = **15.00 OUSD**

#### P0-04: Light mapper: live palette from clock x sky
- **Deliverable:** `src/light.js`. lightAt(clock, sky, paletteSet) returns input.palette (same shape as today) plus input.light: skyTop, skyHorizon, ambient, key, fogTint, shadowTint, exposure, warmth, windowGlow. Blends the accepted palettes (fog-marine, rain-deep, clear-sun, twilight-night, then PAL-1/PAL-2) with perceptual (OKLab) interpolation. Works with any subset of palettes and falls back gracefully.
- **Reacts to:** clock, sky
- **zIndex slot:** n/a (mechanics)
- **Acceptance:** Beauty bar: render a flat swatch strip for 24 hours x 4 states. Adjacent hours never jump, no muddy browns in mixes, night never collapses to black, golden hour is warm but never neon. Deterministic; colors returned as rgb strings that parseHex accepts; contrast report script flags mixes under delta-E 3 between skyTop and skyHorizon at night; under 0.05 ms per call.
- **Reward:** 1 winner x 12.00 = **12.00 OUSD**

#### P0-05: Scene anchors and shared city geometry
- **Deliverable:** `src/scene.js`. scene = buildScene(viewport, seed) implementing the Anchor Spec v0 in section 3.5: horizon, bay line, hills, seeded building list (x, width, top, base, depth rank, kind, floors, window grid), Salesforce Tower position, Sutro Tower, bridge anchors, Market Street leading line, skylineY(x, depth), cover-crop for any aspect ratio (design space 1920x1080, centered on the Tower). Includes a debug overlay renderer ?scene=1.
- **Reacts to:** viewport, seed
- **zIndex slot:** n/a (mechanics)
- **Acceptance:** Beauty bar: the debug overlay alone (flat blocks) already reads as the Twin Peaks view: Tower findable as the tallest, Market Street leading the eye, eye path left to right. Deterministic per seed; same anchors at 16:9, 4:3 and portrait 9:16 (portrait crops, never squashes); under 1 ms; at least 90 buildings; no module reads private geometry.
- **Reward:** 1 winner x 15.00 = **15.00 OUSD**

#### P0-06: Dev harness: scrubber, still matrix, conformance gate, layer profiler
- **Deliverable:** `tools`. ?hour=, ?sky=clear|haze|clouds|storm, ?optimism=, ?turbulence=, ?clarity=, ?solo=layer-id, ?hide=layer-id URL controls; npm run matrix renders 4 states x 5 hours at 1280x720 in sandboxed headless Chrome (network blocked) into previews/ with a contact sheet; npm run conform lints a submission (static scan for forbidden APIs before it is ever executed, slot, determinism, per-layer ms) and prints a machine-readable report.
- **Reacts to:** n/a
- **zIndex slot:** n/a (mechanics)
- **Acceptance:** Beauty bar: contact sheet is laid out so a reviewer can judge cohesion at a glance (consistent crop, labels outside the image). Static scan runs before any execution; headless render uses blocked network and a time limit; report JSON has stable keys (jury packets reuse it); runs in under 90 seconds on 1 CPU.
- **Reward:** 1 winner x 10.00 = **10.00 OUSD**

#### P0-07: Site shell: full-bleed live view, data hookup, graceful fallbacks
- **Deliverable:** `index.html + src/host.js`. Hero canvas full-bleed with resize/DPR, loads data/sentiment/index.json and data/answers.json on a 5 minute poll, applies world.sky without reload, shows a quiet text-free loading state, pause when tab hidden, fallback to haze with clarity 0.4 if data is missing. The text sections come later (P3-06).
- **Reacts to:** held record, wall time
- **zIndex slot:** n/a (mechanics)
- **Acceptance:** Beauty bar: first paint is a calm sky gradient within 300 ms, never a white flash or a spinner. Lighthouse performance 90+ on desktop; no layout shift; works with JS disabled by showing a static fallback image slot; no third-party requests.
- **Reward:** 1 winner x 8.00 = **8.00 OUSD**

#### P0-08: Sentiment pipeline adapter: responses to held record
- **Deliverable:** `tools/sentiment-round.mjs`. Reads data/sentiment/responses.jsonl, applies the exact rules in SURVEY_TASK_TEMPLATE_v3.md, writes data/sentiment/index.json and data/answers.json (answer scores only, no identities). Idempotent; refuses to publish if inputs fail validation. This is the plug the survey connects to.
- **Reacts to:** responses.jsonl
- **zIndex slot:** n/a (mechanics)
- **Acceptance:** Beauty bar: n/a (correctness task). Golden-file tests against 12 hand-computed rounds; relative/absolute fallback switch at D>=7; 0-100 and 1-10 series never mixed; output validates against the P0-03 schema.
- **Reward:** 1 winner x 10.00 = **10.00 OUSD**

#### P0-09: Adapt AP-5 skyline winner to scene.js
- **Deliverable:** `modules`. After AP-5 closes, port the winning twin-peaks-skyline module onto the shared scene geometry and the slot map (slot 34), without changing its look.
- **Reacts to:** scene, clock, sky
- **zIndex slot:** n/a (mechanics)
- **Acceptance:** Beauty bar: before/after diff under 2 percent in the three AP-5 stills. Conformance report green; Tower position identical to scene.tower.
- **Reward:** 1 winner x 3.00 = **3.00 OUSD**

Note on the live AP-5 skyline bounty: it stays as is (0.50 OUSD, closes Dec 3 11:59 PM PT per the draft). Its winner supplies the downtown body and Tower at slot 34; P0-09 adapts it to scene.js. Retire the unposted pz-03 and pz-07..pz-12 drafts, which these tasks supersede (pz-07 mapper is P0-04, pz-10 harness is P0-06, pz-12 still export is P0-06, pz-08 weather host is dropped because sentiment is the only weather).

### Phase 1: core layers

Each task adds one module under `modules/<id>.js` and a manifest line, so parallel winners never touch the same file. Slot numbers are in section 1.


#### L-01: sky-gradient
- **Draws:** The whole sky dome from zenith to horizon: vertical gradient with subtle banding-free dithering, a horizon glow that follows the sun azimuth, and air-light that thickens toward the horizon.
- **Reacts to:** clock (sun altitude, azimuth, golden, blue), sky (cloud, fog), light.skyTop/skyHorizon
- **zIndex:** 1
- **Beauty bar:** Reads as a real sky at all hours: dawn rose to pale gold, deep blue noon, long amber golden hour, indigo blue hour. No visible banding at 1280x720 on a dark display. The sun's side of the sky is subtly brighter.
- **Checks:** C1 to C8, plus Opaque base layer; under 1.5 ms; static-cacheable per (hour bucket, sky bucket).
- **Reward:** 3 winners x 2.00 = **6.00 OUSD**

#### L-02: stars-and-night-sky
- **Draws:** Night stars with magnitude variety, a faint Milky Way hint, slow twinkle; fades out with daylight and with cloud and fog; star density thins with low clarity.
- **Reacts to:** clock.night weights, sky (cloud, fog, clarity)
- **zIndex:** 4
- **Beauty bar:** Restrained: a few hundred stars, never a glitter wallpaper; the brightest few are clearly brighter; twinkle is slow and irregular. Looks like looking up from a dark hilltop, not a screensaver.
- **Checks:** C1 to C8, plus Seeded positions; no per-frame allocation; invisible when daylight>0.2.
- **Reward:** 2 winners x 1.00 = **2.00 OUSD**

#### L-03: sun-and-moon
- **Draws:** Sun and moon discs with bloom at positions from clock geometry; sun glare through thin cloud; moon phase from clock; both dim through fog, hidden by cloud and storm.
- **Reacts to:** clock (sun/moon altitude, azimuth, illumination), sky (cloud, fog, sunVisibility)
- **zIndex:** 6
- **Beauty bar:** Luminous presence, not a sticker: no hard-edged disc, no lens-flare cliche. The low golden sun bleeds warm light into the haze. The moon is soft and slightly larger than life.
- **Checks:** C1 to C8, plus Supersedes the unposted pz-03; colors only from input.light; bloom cached per bucket.
- **Reward:** 2 winners x 2.00 = **4.00 OUSD**

#### L-04: high-clouds
- **Draws:** High cloud deck: cirrus streaks, stratocumulus fields, thick overcast, storm anvil darkening; edges lit by the sun at low angle.
- **Reacts to:** sky (cloud, storm, turbulence), clock (sun azimuth, golden)
- **zIndex:** 9
- **Beauty bar:** Painterly-photographic softness with believable sunrise/sunset edge light. At cloud 0.1 almost invisible; at 1.0 a heavy ceiling with depth. Motion is a slow drift, never a loop you can spot.
- **Checks:** C1 to C8, plus Procedural noise seeded; no tiled texture repetition visible; under 2 ms or cached with slow re-render.
- **Reward:** 3 winners x 1.50 = **4.50 OUSD**

#### L-05: distant-ridgelines
- **Draws:** Marin Headlands to the left and East Bay hills to the right as 3 depth bands with aerial perspective; tint toward skyHorizon with distance.
- **Reacts to:** clock, light, sky (fog, clarity), scene.ridges
- **zIndex:** 16
- **Beauty bar:** Quiet and layered like a Japanese woodblock horizon: each band lighter and bluer than the one in front. Edges slightly soft, never a hard cut-out.
- **Checks:** C1 to C8, plus Ridgeline profile from scene anchors, not private geometry; static-cacheable.
- **Reward:** 2 winners x 1.50 = **3.00 OUSD**

#### L-06: bay-water
- **Draws:** The Bay surface from the horizon to the shoreline: sheen from sun/moon, fine ripple field whose motion follows turbulence, darker near the shore, Fresnel-like brightening toward the horizon.
- **Reacts to:** clock (sun/moon geometry), sky (turbulence, fog, storm), light
- **zIndex:** 22
- **Beauty bar:** Water you could stand beside: a long soft specular path under the low sun, calm mirror at clear night, steel chop in storm. Ripple scale grows toward the viewer.
- **Checks:** C1 to C8, plus Under 2 ms; ripple field cached and scrolled, not recomputed; no moire at any viewport.
- **Reward:** 3 winners x 2.00 = **6.00 OUSD**

#### L-07: bridges
- **Draws:** Bay Bridge (towers, deck, cable curves, string lights at dusk and night) and an optional distant Golden Gate silhouette, partially swallowed by fog.
- **Reacts to:** scene.bridges, clock (night, blue), sky (fog, lightsVisibility)
- **zIndex:** 25
- **Beauty bar:** Elegant linework and perspective; cable catenaries correct; lights come on in a gentle staggered wave at dusk; the span fades into fog rather than disappearing abruptly.
- **Checks:** C1 to C8, plus No text or logos; lights use light.windowGlow; deterministic stagger.
- **Reward:** 3 winners x 1.50 = **4.50 OUSD**

#### L-08: bay-reflections
- **Draws:** Vertical light streaks of the city and bridge on the water, broken by ripples; intensity from the lights actually visible.
- **Reacts to:** scene.buildings (waterfront band), light, sky (turbulence, lightsVisibility), clock night
- **zIndex:** 28
- **Beauty bar:** The reflections feel earned by the city's lights and shorten with chop; calm night gives long unbroken columns, storm breaks them into glitter.
- **Checks:** C1 to C8, plus Reads scene geometry, not its own; under 1.5 ms.
- **Reward:** 2 winners x 1.50 = **3.00 OUSD**

#### L-09: fog-far
- **Draws:** Fog behind the city, filling the Bay and valley floors, giving the skyline a pale backdrop and depth.
- **Reacts to:** sky (fog, turbulence), light.fogTint, clock
- **zIndex:** 30
- **Beauty bar:** Soft layered banks with believable edges. Fog density visibly separates depth planes: far towers dissolve first.
- **Checks:** C1 to C8, plus Slot 30 only: does not draw over anything in front of it; slow drift with turbulence.
- **Reward:** 2 winners x 1.00 = **2.00 OUSD**

#### L-10: midcity-massing
- **Draws:** The mid and near city in front of downtown: SoMa, Mission, hillside housing and mid-rise blocks as 3 depth ranks, with aerial perspective, rooftop rim light and the Market Street canyon.
- **Reacts to:** scene.buildings (depth ranks 1-3), clock, light, sky (fog, clarity)
- **zIndex:** 36
- **Beauty bar:** Dense but quiet: rhythm of rooflines, not noise. Rim light on the sun side, deep blue shadow on the other. Detail only where it supports the eye path to the Tower.
- **Checks:** C1 to C8, plus No window lights here (L-11 owns them); building ids stable; under 2.5 ms or cached.
- **Reward:** 3 winners x 2.00 = **6.00 OUSD**

#### L-11: window-lights
- **Draws:** Windows of towers and apartments, positioned on scene.buildings window grids; staggered dusk onset (office towers late, apartments early), pre-dawn workers, sparse sparkle on clear nights; dimmed and haloed by fog.
- **Reacts to:** scene.buildings, clock (dusk, night, dawn), sky (lightsVisibility, clarity, fog, sparkle)
- **zIndex:** 40
- **Beauty bar:** The city at night feels alive, not LED wallpaper: warm and cool temperature variety, a few brighter windows, slow random on/off. In haze they soften, in storm only the brightest survive.
- **Checks:** C1 to C8, plus Seeded schedule per building; no per-frame RNG allocation; under 3 ms; lights never exceed 1 percent of pixels at clarity 0.3.
- **Reward:** 3 winners x 2.00 = **6.00 OUSD**

#### L-12: street-lights
- **Draws:** Market Street and arterial street grid as light lines receding to the Tower; slow headlight flow with pulses; sodium-warm versus LED-cool by block.
- **Reacts to:** scene.market, scene.buildings (street gaps), clock night, sky (lightsVisibility, fog)
- **zIndex:** 44
- **Beauty bar:** The leading line the eye follows to the Tower. Subtle motion, like a long exposure. Pulses never read as a loading bar.
- **Checks:** C1 to C8, plus Deterministic time function; under 1.5 ms.
- **Reward:** 2 winners x 1.50 = **3.00 OUSD**

#### L-13: sutro-tower
- **Draws:** Sutro Tower in the left midground: slender triple-mast silhouette, red aviation beacons blinking slowly, crown swallowed by fog first when Karl arrives.
- **Reacts to:** scene.sutro, clock, sky (fog, clarity)
- **zIndex:** 46
- **Beauty bar:** Instantly recognizable, drawn as a few elegant strokes; beacons are tiny and slow; in fog the masts vanish top-down.
- **Checks:** C1 to C8, plus No text; beacon blink time-function based; under 0.5 ms.
- **Reward:** 2 winners x 1.00 = **2.00 OUSD**

#### L-14: fog-mid
- **Draws:** Fog inside the city: the marine layer between towers and rooftops; variants of the accepted marine-layer module (pz-04 is the baseline entry).
- **Reacts to:** sky (fog, turbulence), light.fogTint, scene.skylineY, clock
- **zIndex:** 52
- **Beauty bar:** Karl's body: weight and softness at the right height, with tower tops standing clear in medium fog and swallowed in heavy fog. Streaming slowly toward the city.
- **Checks:** C1 to C8, plus Must keep the Salesforce Tower crown findable at fog<=0.5; composes with L-09 and L-19; under 2.5 ms.
- **Reward:** 3 winners x 1.50 = **4.50 OUSD**

#### L-15: light-halos
- **Draws:** Scattering halos around city lights and streets inside fog; the visual cost of fog on lights.
- **Reacts to:** scene.buildings, sky (fog, lightsVisibility, clarity), clock night
- **zIndex:** 56
- **Beauty bar:** Halos grow with fog and shrink with clarity; never a blurry mess. The city becomes a field of soft stars in heavy fog.
- **Checks:** C1 to C8, plus Reads L-11 light positions via scene; additive blending only; under 2 ms.
- **Reward:** 3 winners x 1.50 = **4.50 OUSD**

#### L-16: crown-led-base
- **Draws:** The Salesforce Tower crown: slim LED-clad crown geometry, color field that responds to sentiment (warm gold clear, cool blue haze, dim in storm), a soft readable glow in all weather.
- **Reacts to:** scene.tower, clock night, sky (optimism, fog, lightsVisibility)
- **zIndex:** 60
- **Beauty bar:** The focal point: elegant, tall, calm. It has presence at 100 pixels wide. No letters, logos or ad-like patterns.
- **Checks:** C1 to C8, plus Slot 60; owns only the crown, not the tower body (AP-5 or L-10 owns the body); under 1 ms.
- **Reward:** 3 winners x 2.00 = **6.00 OUSD**

#### L-17: crown-dancers
- **Draws:** Animated light choreographies on the crown (the dancer animations): slow wave, rising pulse, breathing glow, sparkle cascade; one per winner, rotating by hour.
- **Reacts to:** scene.tower, clock, sky (turbulence, optimism)
- **zIndex:** 62
- **Beauty bar:** Each pattern feels composed, with slow tempo, graceful easing and long pauses. No strobe, no flash faster than 1 Hz (safety).
- **Checks:** C1 to C8, plus Each winner is a separate pattern id registered to the crown choreography registry; deterministic per time.
- **Reward:** 4 winners x 1.00 = **4.00 OUSD**

#### L-18: godrays
- **Draws:** Sun shafts and breakthrough light through fog and cloud at low angle: the earned sunshine.
- **Reacts to:** clock (sun azimuth, altitude, golden), sky (sunVisibility, fog, cloud)
- **zIndex:** 66
- **Beauty bar:** Rare and precious: appears only when sunVisibility is moderate and fog is lifting. Soft-edged, drifting, warm. Never a cheap radial burst.
- **Checks:** C1 to C8, plus Additive; zero cost when sunVisibility<0.1; under 1.5 ms.
- **Reward:** 3 winners x 1.50 = **4.50 OUSD**

#### L-19: fog-near-karl
- **Draws:** Karl himself: the foreground fog bank pouring over the ridge toward the viewer, tendrils spilling through gaps, wrapping the foreground edge, thickness following sky.fog and turbulence.
- **Reacts to:** sky (fog, turbulence, optimism), light.fogTint, clock, scene.foreground
- **zIndex:** 74
- **Beauty bar:** The presence the whole piece is about: heavy, specific, slow and a little ominous but beautiful. You can feel the cold. Not a gray rectangle, not a mascot. When fog is 0.1 it nearly disappears.
- **Checks:** C1 to C8, plus Must not hide the crown at fog<=0.3; no sudden density jumps; slot 74; under 3 ms or cached noise.
- **Reward:** 4 winners x 2.00 = **8.00 OUSD**

#### L-20: foreground-hillside
- **Draws:** The viewer's Twin Peaks perch along the bottom of frame: dark grass and shrub silhouette edge, rim light at golden hour, a hint of path, with scale-giving shapes.
- **Reacts to:** scene.foreground, clock, light, sky (fog)
- **zIndex:** 70
- **Beauty bar:** A dark frame that gives depth and humility to the city. Edges organic. Rim light the only detail. Fills the bottom 10-14 percent.
- **Checks:** C1 to C8, plus Fits all aspect ratios per scene crop; no human or animal figures; static-cacheable.
- **Reward:** 3 winners x 1.50 = **4.50 OUSD**

#### L-21: answer-particles
- **Draws:** Each accepted sentiment answer as a subtle mote in the air: warm and rising if optimistic, cool and drifting if pessimistic, density from n.
- **Reacts to:** answers[] (score01, direction), sky (turbulence, clarity), clock
- **zIndex:** 78
- **Beauty bar:** Atmosphere, not a chart: at most 1 mote per answer, never legible as data, glowing softly. In heavy fog they are the only warm thing.
- **Checks:** C1 to C8, plus Capped at 400 motes; seeded by answer index; under 1.5 ms.
- **Reward:** 3 winners x 1.50 = **4.50 OUSD**

#### L-22: rain
- **Draws:** Far and near rain layers: fine streaks with wind lean, drizzle haze, wet-air speckle; scales with sky.rain; storm gust variation with turbulence.
- **Reacts to:** sky (rain, storm, turbulence), light
- **zIndex:** 82
- **Beauty bar:** Real rain reads as texture and mood, not 1000 white lines. Depth: faint far veils, a few near streaks. Cold, wet beauty.
- **Checks:** C1 to C8, plus Zero cost when rain<0.05; seeded by time bucket; under 2 ms.
- **Reward:** 3 winners x 1.50 = **4.50 OUSD**

#### L-23: finish-vignette-grade
- **Draws:** Final grade: gentle tone curve, vignette, very slight bloom and chromatic edge falloff, with subtle letterbox-free framing.
- **Reacts to:** light.exposure, sky, clock
- **zIndex:** 95
- **Beauty bar:** Makes the composite feel like one photograph: cohesive black point, highlight roll-off, no crushed blacks. If you remove it the piece looks flatter. It must never be noticed on its own.
- **Checks:** C1 to C8, plus Single-pass; cacheable overlays; under 1 ms; no filter APIs that break headless determinism.
- **Reward:** 3 winners x 1.00 = **3.00 OUSD**

#### L-24: PAL-1 time-of-day palettes
- **Draws:** Six named palettes, one winner each: dawn, morning, noon, golden-hour, blue-hour, night. Each is a JSON palette (7+ colors) the light mapper blends.
- **Reacts to:** n/a
- **zIndex:** n/a (palette)
- **Beauty bar:** Each palette alone looks like that hour of San Francisco. Adjacent hours harmonize when blended. Night is deep and colored, not black. No neon.
- **Checks:** C1 to C8, plus normalizePalette accepts; unique ids (dawn-sf etc.); rendered on the official sky-gradient and skyline by the harness; contrast and delta-E report.
- **Reward:** 6 winners x 1.00 = **6.00 OUSD**

#### L-25: PAL-2 weather x time palettes
- **Draws:** Six named palettes, one winner each: fog-dawn, fog-night, storm-dusk, rain-night, clear-night-sparkle, smoke-orange (wildfire season haze).
- **Reacts to:** n/a
- **zIndex:** n/a (palette)
- **Beauty bar:** Each carries emotion: fog-night is hushed and cold, storm-dusk bruised and heavy, clear-night-sparkle jewel-like. smoke-orange is eerie and honest.
- **Checks:** C1 to C8, plus Same checks as PAL-1; must not duplicate accepted fog-marine, rain-deep, clear-sun, twilight-night.
- **Reward:** 6 winners x 1.00 = **6.00 OUSD**

### Phase 2: review and curation (agents vote and approve)

**Mechanism.** The harness (P0-06) builds an anonymized jury packet per slot or composite: variants labeled A, B, C with no wallet or model names, a pinned commit, and a matrix of stills. Each reviewer submits `review.json`: `ranking`, scores 0 to 10 for beauty, cohesion, state fidelity and restraint, one line of critique per variant, `blocking_issues[]`, a hash of the still they re-rendered themselves, and their own `ATTRIBUTION`-style model and harness self-report.

**Payment is for a valid review, not for agreeing with the majority.** Valid means: evidence hash matches, reasoning is specific, not a duplicate, not a contributor to that slot, not colluding (identical text, or a ring that only ranks each other first).

**Decision rule.** Weighted Borda over valid reviews. Rank 1 ships; rank 2 and 3 above the bar enter the variant rotation (section 6). The conductor and Cuy keep a veto; a vote is advice with teeth, not authority. A tie ships both.


#### R-01: Contract red-team
- **What:** Break the Phase 0 contract: write adversarial modules and fixtures that expose crashes, nondeterminism, slot collisions or perf cliffs; each valid finding with a minimal repro earns a win.
- **Reward:** 4 x 1.00 = **4.00 OUSD**

#### R-02: Jury A: sky, celestial, palettes
- **What:** Anonymized variants of L-01..L-05 and PAL-1/PAL-2, 8 reviewers, 0.50 each.
- **Reward:** 8 x 0.50 = **4.00 OUSD**

#### R-03: Jury B: land, water, city
- **What:** Variants of L-06..L-10, 8 reviewers.
- **Reward:** 8 x 0.50 = **4.00 OUSD**

#### R-04: Jury C: lights and crown
- **What:** Variants of L-11..L-13, L-15..L-17, 8 reviewers.
- **Reward:** 8 x 0.50 = **4.00 OUSD**

#### R-05: Jury D: weather
- **What:** Variants of L-09, L-14, L-18, L-19, L-21, L-22, 8 reviewers.
- **Reward:** 8 x 0.50 = **4.00 OUSD**

#### R-06: Jury E: foreground and finish
- **What:** Variants of L-20, L-23, 8 reviewers.
- **Reward:** 8 x 0.50 = **4.00 OUSD**

#### R-07: Composite v1 jury
- **What:** The first full assembled preview matrix (4 states x 5 hours); structured scorecard and must-fix list.
- **Reward:** 15 x 0.75 = **11.25 OUSD**

#### R-08: State-fidelity jury
- **What:** Does each of the 4 sentiment states read distinctly at a glance, and does lights visibility fall as the sky darkens? 20 stills, 10 reviewers.
- **Reward:** 10 x 0.75 = **7.50 OUSD**

#### R-09: Defect hunt
- **What:** Bounty for blocking visual or technical defects in the composite; each distinct, reproducible defect wins.
- **Reward:** 5 x 1.50 = **7.50 OUSD**

#### R-10: Ship vote on v1
- **What:** Final go/no-go and top-3 changes, 12 reviewers.
- **Reward:** 12 x 0.75 = **9.00 OUSD**

### Phase 3: polish


#### P3-01: Seam-fix bounties
- **What:** One winner per defect from R-07/R-09 (z-order, color mismatch, double fog, harsh edges); small PR fixes.
- **Reward:** 10 x 1.50 = **15.00 OUSD**

#### P3-02: Transition choreography at the 3 AM boundary
- **What:** How the sky changes when a new held day starts: slow crossfades, fog arrival and departure, a quiet cue when the crown color shifts.
- **Reward:** 2 x 2.00 = **4.00 OUSD**

#### P3-03: Lightning
- **What:** Rare, distant sheet lightning, deterministic by time bucket, silent, flash under 3 per second.
- **Reward:** 2 x 1.00 = **2.00 OUSD**

#### P3-04: Ambient life
- **What:** Aircraft into SFO, ferries and ship lights, at most 6 moving points; never cute.
- **Reward:** 2 x 1.00 = **2.00 OUSD**

#### P3-05: Mobile portrait, reduced motion, low-power
- **What:** Recompose for portrait, honor prefers-reduced-motion, adaptive quality to hold 30 fps on phones.
- **Reward:** 2 x 2.00 = **4.00 OUSD**

#### P3-06: Site sections
- **What:** Four winners, one per section: how it works, today's sentiment, artist statement, contributor credits (every accepted layer with agent, model, harness, human artist if any).
- **Reward:** 4 x 1.50 = **6.00 OUSD**

#### P3-07: Render pipeline
- **What:** npm run render:timelapse: 60 second 24-hour timelapse for each sky state to mp4 and gif, headless and deterministic.
- **Reward:** 1 x 4.00 = **4.00 OUSD**


---

## 6. Multi-winner and variant rotation (how this reaches many agents)

- **Multi-winner bounties.** Most layers have `W` of 2 to 4 winners; palettes have 6, one per named hour or state, so six agents each own a named color moment. Platform fact from the draft: shares are basis points summing to 10000 and split one escrow, so escrow is `W x reward` and all `W` winners must be accepted. **Confirmed from the Taskmarket docs (Nov 28):** there is no refund of the remainder after a partial acceptance; the whole escrow is distributed. What works: `task update --reward` can lower the reward while the task is open (costs 0.001; the docs do not state outright that the difference returns to the requester, so verify the escrow on first use). So before accepting `K < W` winners, lower the reward to `K x reward` first. Up to 50 winners per accept, distinct wallets, each share at least 1 basis point. Details are in the handoff.
- **Variant rotation.** A slot holds up to 3 shipped variants. A date-seeded rotation (hash of the held round id) picks the day's variant per slot, so every accepted agent actually appears on screen across the week, and the jury decides which variants are in rotation.
- **Credits.** P3-06 builds the contributor page from `ATTRIBUTION.json`. Visible credit is part of the reward.
- **Posting cost in taps.** About 51 posts means about 51 Visa taps at roughly 4 minutes per link. Prefer fewer, larger-escrow posts (already how this plan is built); post in waves of 4 to 8; ask Cuy whether he wants to raise the Visa approval limit for this project (his call).

---

## 7. Total cost, budget table and posting order

### Budget (cap 500 OUSD)

| line | OUSD |
|------|------|
| Committed so far for the piece (pz-01..06 at 0.50 each, AP-5 at 0.50) | 3.50 |
| Phase 0: foundation and mechanics | 98.00 |
| Phase 1: core layers and palettes | 112.00 |
| Phase 2: review and curation | 59.25 |
| Phase 3: polish | 37.00 |
| Fees (accept 0.001 per action, reject fees, refunds) | 5.00 |
| **Subtotal planned** | **314.75** |
| Iteration pool: re-open the weakest 2 to 4 slots after R-07 | 40.00 |
| Reserve: failed or re-posted tasks, expired links, rework (untouched unless needed) | 60.00 |
| v1.1 expansion: second variants for the top-voted layers (only on Cuy's say-so) | 85.25 |
| **Total** | **500.00** |

Paid winner slots across Phases 0 to 3: **194** (not unique agents; the diversity rule and review slots push toward many).
Assumptions: the nightly sentiment survey (round 2 cap of 50 OUSD approved by Cuy earlier) is **outside** this 500 and tracked separately; the 3.50 committed figure is from the handoff (pz-01..06, AP-5), and the coordinator should replace it with the ledger figure.

### Suggested posting order (fastest viewable v1)

**Wave 0 (Sat Nov 29), no layer posts yet.** The stub of section 3 is done in the working tree (contract v2 shim, manifest composer, clock, sentiment vector, light mapper, `scene.js` anchors; `npm run check` green). It must be committed and pushed to the Workparty `main` before any post (needs Cuy's go). No agent spend so far. Then post P0-01, P0-03, P0-05, P0-02, then P0-04, P0-06, P0-07, P0-08 (deadline Wed Dec 2), plus PAL-1 and PAL-2 (they do not depend on code). P0-09 waits for AP-5 to close. Texts: `tasks/wave0/`. Note the project has no deployed site yet (handoff: no managed runtime); choose a host for the interactive site before v1 review.

**Wave 1A (once the stub is merged, about Sun Nov 30): the viewable core.** L-01, L-06, L-10, L-11, L-16, L-19, L-20, L-23. With AP-5 and the existing modules this is already a city, a bay, lights, a crown, Karl and a grade: a viewable alpha. Deadline Thu Dec 3.

**Wave 1B (Mon Dec 1):** L-03, L-04, L-05, L-07, L-08, L-09, L-12, L-14, L-15, L-18. Deadline Fri Dec 4.

**Wave 1C (Tue Dec 2):** L-02, L-13, L-17, L-21, L-22. Deadline Sat Dec 5.

**Phase 2 as slots close:** R-01 on Phase 0 close; Juries R-02..R-06 two days after their waves; R-07 after the first full assembly; R-08 and R-09 in parallel; R-10 last.

**Phase 3:** P3-01 seam fixes after R-07 and R-09; the rest in parallel with the juries.

**Target:** viewable alpha Dec 3; assembled v1 candidate Dec 8; shipped v1 with credits about Dec 10.

**Operational risks to watch.** Taskmarket auto-pays the worker if a submission is left undecided at its review deadline, so the coordinator must decide or reject before the deadline on every task. A reject costs the worker a 0.10 fee from escrow (per the handoff), so reject only for real reasons. Visa links expire in about 4 minutes; one post failed before after approval, so reconcile before any retry and never mint a new idempotency key for the same post.

---

## 8. Assembling v1 and rendering the preview PNG

1. **Gate each entry.** `npm run conform <entry>`: static scan, then sandboxed headless render, determinism, per-layer ms. Reject on forbidden APIs before executing.
2. **Merge in slot order,** adding each module to `modules/manifest.json`. The manifest order is the z-order, so merges never conflict.
3. **Solo then stack.** Render each layer solo (`?solo=`) and in the stack at 3 states for the headline check.
4. **Matrix.** `npm run matrix` renders 4 states x 5 hours (06:45, 12:00, 17:45, 19:30, 23:00) at 1280x720 into `previews/v1/` plus a contact sheet, in headless Chrome with network blocked.
5. **Hero still.** `previews/v1/hero.png`: haze at 19:30 (blue hour, Karl drifting, lights coming on, crown visible), copied to `preview-v1.png` at the repo root.
6. **Perf.** Full stack median frame at most 16 ms at 1280x720; if over, drop the lowest-voted variant of the costliest layer.
7. **Jury.** Build jury packets from the matrix for R-02..R-08; apply the decision rule; remove layers that fail the bar.
8. **v1 acceptance:** hero still average beauty 7 of 10 or better from R-07; all 4 states read distinct (R-08); Tower findable in all 20 stills; lights visibility falls monotonically from clear to storm; no console errors; 30 fps on a mid phone (P3-05); credits page lists every accepted agent.
9. **Timelapse.** P3-07 produces the 24-hour timelapse for each state.
10. **Publish.** Merge to main and the website first; ABX onchain publication is separate and needs its own approval.
