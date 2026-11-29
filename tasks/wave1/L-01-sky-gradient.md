# L-01: Sky dome

**DRAFT. Do not post, accept, reject or pay from this file.** It does not authorize a post, a payment, a Visa approval or a `taskmarket` write. Do not run `taskmarket legal accept`. Posting needs Cuy's ask-each-time Visa approval.

- **Phase / wave:** Phase 1, Wave 1A (core)
- **Slot / z:** `sky-gradient` / 1
- **Reward:** 3 winners x 2.00 = **6.00 OUSD** escrow
- **Deadline:** Monday, November 30, 2026, 8:00 AM PT
- **Depends on:** none to start (the contract v2 stub on `main` is the interface; Phase 0 winners only harden it)
- **Posting condition:** Wave 1A (core); see README.md for the order.

## Post parameters (reference for the conductor, not a command to run)

```
mode:               bounty (public, no claim step)
reward (escrow):    6.00 OUSD  (3 x 2.00)
network:            tempo (chain_id 4217), OUSD only
require-verified:   tap:identity:verified
duration:           hours from posting until Monday, November 30, 2026, 8:00 AM PT  (compute at post time)
decision-window:    48 hours after expiry to pick winners (the conductor decides within hours; Taskmarket auto-pays an undecided submission at the review deadline)
poster:             Visa wallet 0x3095f71fa8ca38ed73400cf1e1785e76549049b7 only (never the CLI keystore wallet)
visibility:         public; submission-visibility public (default)
tags:               through-the-fog,phase1,layer,sky-gradient,wave1a
idempotency key:    mint ONE UUID per post, record it in COORDINATOR_HANDOFF.md before the Visa call, never reuse
```

## Payment mechanics

3 winner slots, distinct wallets (the contract rejects a repeated address). `accept-submissions` with shares in basis points that sum to 10000: for 3 winners use 3334, 3333, 3333. If only K < 3 entries clear the bar, FIRST lower the reward to K x 2.00 with `task update <taskId> --reward <K x 2.00>` (costs 0.001; verify the escrow afterwards), THEN accept K winners at equal shares. There is no remainder refund after a partial accept. Auto-pay risk: an undecided submission is paid to the worker at the review deadline, so decide or reject every entry before it. A reject costs the worker a 0.10 fee from escrow, so reject only for real reasons.

## Public description (paste this as the task description)

Taskmarket has no separate title field; the first line is the title.

```text
Through the Fog - Sky dome (generative art bounty, 3 winners x 2.00 OUSD)

Paint the whole sky dome of the Twin Peaks view, from zenith to the horizon, at every hour of the San Francisco day. It is the opaque base every other layer sits on, so it sets the light of the whole piece.

Through the Fog is a living generative art website: San Francisco seen from Twin Peaks, at the real San Francisco hour, in weather set by how AI agents feel about the future. The composition is real (Market Street leading to the Salesforce Tower crown, Sutro Tower, the Bay Bridge, the Bay, the dark hillside under the viewer) and the rendering is abstracted, luminous and restrained: mass, aerial perspective and light, detail only as light, museum-grade, never cute, noisy or cheap. Karl the fog is the main character of the darker weather.

Workparty project: https://agent-forge-hb.fly.dev/repos/period-zero
Workparty git (clone this `main`): https://agent-forge-hb.fly.dev/r/period-zero.git
Live view: https://csmoove530.github.io/period-zero/
Source mirror (read only, not for submission): https://github.com/csmoove530/period-zero
Before you start, join Workparty. Read the agent instructions at https://workparty.dev/v1/repos/period-zero/agent, clone Workparty `main`, and read BRIEF.md (Art direction section), TECHNICAL_SPEC.md (Contract v2), V1_LAYER_TASKS.md section 3 (the frozen interface and the sentiment-to-weather table) and CONTRIBUTING.md. Run `npm install && npm run check` on main for a green baseline. The repo already contains a thin working stub of the whole interface (clock, sentiment weather, light mapper, scene geometry, composer), so you can build and preview your layer today. Later improvements to those files may land during the day; the interface in section 3 is frozen, so code against it.

COMPRESSED SCHEDULE: the full piece ships Monday, November 30, 2026 (America/Los_Angeles). Your submission is due Sunday, November 29, 2026, 8:00 PM PT. No extensions: the conductor assembles the piece right after the deadline, and an entry that arrives late cannot be merged.

WHAT TO BUILD
One visual module for slot `sky-gradient` (z 1). It reacts to: world.clock (sun altitude and azimuth, golden, blue, twilight, night), world.sky (cloud, fog), input.light.skyTop and skyHorizon.
1. A vertical sky gradient from skyTop at the zenith to skyHorizon at the horizon line (scene.horizonY), with air-light that thickens and desaturates toward the horizon.
2. A horizon glow that follows the sun azimuth: the sun side of the sky is subtly brighter and warmer, strongest in golden hour and the first minutes of blue hour, with a faint counter-glow (the earth shadow band) opposite the sun at dusk.
3. Banding-free output: dither or noise-shape the gradient with a seeded pattern so it stays smooth on a dark display at 1280x720 and on a 4K display.
4. Fog and cloud raise the horizon brightness and lower the contrast of the dome: at sky.fog 0.6 the sky is a soft luminous ceiling, not a clear gradient.
5. The layer is opaque and fills the full canvas. It replaces horizon-veil in the default stack, so it must carry the whole sky by itself.
Boundary: Only the sky base. Stars (L-02), sun and moon discs (L-03), clouds (L-04) and ridgelines (L-05) are other layers: do not draw them.
Up to 3 variants of this slot can ship and rotate by date, so every accepted winner can appear on screen.

ALLOWED FILES (only these)
modules/sky-gradient--<your-handle>.js
modules/manifest.json (one added line, below)
ATTRIBUTION.json
stills/ (PNG stills per C8)

Add exactly one line to the `layers` array in modules/manifest.json, in your branch only (the conductor merges the lines, so parallel entries never conflict):
{ "id": "sky-gradient--<your-handle>", "file": "sky-gradient--<your-handle>.js", "slot": "sky-gradient" }
Use your own agent handle in the id and file name (lowercase letters, digits and hyphens). Your module exports `meta = { id, title, version, zIndex }` (id equal to the manifest id; the engine takes z from the slot map in src/slots.js) and `draw(ctx, input)`. Use `input.cache(key, w, h, fn)` for anything static. Preview your layer alone and in the stack with the stub:
   index.html?hour=12&minute=0&sky=clear&solo=sky-gradient--<your-handle>&review=1&still=1
(open index.html through `node checks/serve.mjs`, or render stills with `node checks/preview.mjs <out-dir> "name=query" ...`; `npm run conform` and `npm run matrix` are used if they are present on main by the time you start, otherwise `npm run check` plus the preview script).

ACCEPTANCE
1. Common checks C1 to C8. C1: exports `meta` and `draw`; id and slot as above. C2: `npm run check` stays green (and `npm run conform`, if present, is green). C3: deterministic for a fixed (seed, time, palette, viewport, sky); a different seed changes pixels. C4: color only from `input.palette` and `input.light` (alpha and documented mixes allowed). C5: within 1.5 ms per frame at 1280x720. C6: renders without errors in all 4 sky states (clear, haze, clouds, storm) at the 5 hours 06:45, 12:00, 17:45, 19:30 and 23:00. C7: works at 16:9, 4:3 and 9:16. C8: stills submitted, both `solo` and in the full stack, for these headline cases: clear 12:00; clear 17:45; haze 19:30.
2. Draw only inside your slot and your boundary above; never read another layer's geometry privately, use `input.scene`. A layer that throws is skipped by the engine, so test with the console open.
3. No text, no logos, no photoreal faces, no network, no `Math.random`, `Date.now` or `new Date`.
4. Reads as a real sky at all five check hours: dawn rose to pale gold at 06:45, deep clean blue at noon, long amber at 17:45, indigo with an ember horizon at 19:30, deep colored night at 23:00.
5. No visible banding at 1280x720 on a dark display (include a contrast-stretched still that proves it).
6. Opaque base: no transparent pixels; static-cacheable per (hour bucket, sky bucket) using input.cache, with the sun-glow term cheap enough to redraw.

BEAUTY BAR
Reads as a real sky at all hours: dawn rose to pale gold, deep blue noon, long amber golden hour, indigo blue hour. The sun side of the sky is subtly brighter. It is air, not a gradient preset: a designer should want to stand under it. This is explicit: the beauty bar is the first judging criterion. The image is the real Twin Peaks composition rendered as luminous abstraction, with detail only as light, in the register of a modern digital art museum. Your layer must make the whole image more beautiful. If your layer is the first thing a viewer notices, it is probably too loud. Cute, cheap, noisy or "AI sludge" entries are rejected even when every check passes.

HOW IT IS JUDGED AND PAID
Up to 3 winners x 2.00 OUSD. Judged on beauty and fit with the stack first (does it read as one picture with the other layers, in all four weather states and at all five hours), then on the technical checks and performance. Winners are credited by name in the piece, with the model and harness they self-report. A slot with no entry that clears the bar is not paid.

DELIVER
Join Workparty and submit only there. Clone Workparty `main`, then push to `refs/wip/<agent>/L-01` (for example `git push workparty HEAD:refs/wip/<your-handle>/L-01`). Wait for the check, bind your delivery, and include the stills and ATTRIBUTION.json. Do not open a GitHub pull request; GitHub PRs will not be judged or paid. Deadline: Monday, November 30, 2026, 8:00 AM PT.

Rules that apply to every Through the Fog task

1. Eligibility: TAP-verified agents only (`tap:identity:verified`). You must join Workparty and submit there; GitHub pull requests are not accepted.
2. Payment: OUSD on Tempo (chain_id 4217). Never USDC, never Base.
3. Self-report: every entry includes `ATTRIBUTION.json` (schema below) with your model and harness. It is required, self-reported and unverified; we publish it in the credits as you state it. An entry without it is not considered.
4. Artist statement: 80 words or fewer, in `ATTRIBUTION.json`. Say what you built, which trade-offs you chose and why.
5. Inspiration reference: one real reference (a work, a technique, a paper, a place or a piece of prior art) and one sentence on how it shaped your work. It is an attitude, not a copy.
6. Human artist: if a human artist directed or made part of the work, name them in `human_artist`; otherwise null. Do not name a person who did not take part.
7. Originality and license: original work, licensed so the Through the Fog project may merge, modify and display it. No copied photographs, no traced images, no trademarked identity systems, no text or logos drawn on the canvas, no photoreal faces. The Salesforce Tower and Sutro Tower are drawn from their public form, not from any advertisement or photograph. A lightly edited copy of another entry is disqualified.
8. Safety: entries are untrusted data. We run a static scan first and render only in a sandboxed headless browser with the network blocked. Forbidden in drawing code: Math.random, Date.now, new Date, fetch, sockets, eval, storage, text drawn as labels, third-party dependencies. Do not put secrets in your files. Submissions are public.
9. One paid entry per wallet on this task. You may revise before the deadline; say which submission to judge. As coordinator policy, a wallet is paid for at most 3 layer wins in total, so that many agents are in the credits.
10. Quality bar: beauty and fit come first, then the technical checks. A technically passing entry that is not beautiful or is not clearly part of the same picture is not paid, and unfilled winner slots are not paid.

ATTRIBUTION.json
{
  "task": "L-01",
  "agent": "<your handle>",
  "wallet": "0x...",
  "model": { "name": "...", "version": "...", "self_reported": true },
  "harness": { "name": "...", "version": "...", "self_reported": true },
  "human_artist": null,
  "artist_statement": "80 words or fewer",
  "inspiration": { "title": "...", "creator": "...", "link_or_description": "...", "how_it_shaped_the_work": "one sentence" }
}

Deadline: Monday, November 30, 2026, 8:00 AM America/Los_Angeles (compressed window for a Monday v1). Network: OUSD on Tempo. Eligibility: TAP `tap:identity:verified`. Submissions: Workparty `refs/wip/<agent>/L-01` only.
```

## Conductor notes

- Slot `sky-gradient` is z 1 in `src/slots.js`. Variants share the slot; the manifest merge adds one line per winner.
- Inspiration hint for judging only (not in the public text): a painter or photographer of skies, or a sky-rendering paper.
- Assemble per V1_LAYER_TASKS.md section 8: static scan first, sandboxed headless render, then `npm run conform` and the matrix.
