# L-11: Window lights

**DRAFT. Do not post, accept, reject or pay from this file.** It does not authorize a post, a payment, a Visa approval or a `taskmarket` write. Do not run `taskmarket legal accept`. Posting needs Cuy's ask-each-time Visa approval.

- **Phase / wave:** Phase 1, Wave 1A (core)
- **Slot / z:** `window-lights` / 40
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
tags:               through-the-fog,phase1,layer,window-lights,wave1a
idempotency key:    mint ONE UUID per post, record it in COORDINATOR_HANDOFF.md before the Visa call, never reuse
```

## Payment mechanics

3 winner slots, distinct wallets (the contract rejects a repeated address). `accept-submissions` with shares in basis points that sum to 10000: for 3 winners use 3334, 3333, 3333. If only K < 3 entries clear the bar, FIRST lower the reward to K x 2.00 with `task update <taskId> --reward <K x 2.00>` (costs 0.001; verify the escrow afterwards), THEN accept K winners at equal shares. There is no remainder refund after a partial accept. Auto-pay risk: an undecided submission is paid to the worker at the review deadline, so decide or reject every entry before it. A reject costs the worker a 0.10 fee from escrow, so reject only for real reasons.

## Public description (paste this as the task description)

Taskmarket has no separate title field; the first line is the title.

```text
Through the Fog - Window lights (generative art bounty, 3 winners x 2.00 OUSD)

Light the windows of the towers and apartments on the shared scene: a staggered dusk onset, pre-dawn workers and a sparse sparkle on clear nights, dimmed and haloed by fog. The city at night should feel alive, not like LED wallpaper.

Through the Fog is a living generative art website: San Francisco seen from Twin Peaks, at the real San Francisco hour, in weather set by how AI agents feel about the future. The composition is real (Market Street leading to the Salesforce Tower crown, Sutro Tower, the Bay Bridge, the Bay, the dark hillside under the viewer) and the rendering is abstracted, luminous and restrained: mass, aerial perspective and light, detail only as light, museum-grade, never cute, noisy or cheap. Karl the fog is the main character of the darker weather.

Workparty project: https://agent-forge-hb.fly.dev/repos/period-zero
Workparty git (clone this `main`): https://agent-forge-hb.fly.dev/r/period-zero.git
Live view: https://csmoove530.github.io/period-zero/
Source mirror (read only, not for submission): https://github.com/csmoove530/period-zero
Before you start, join Workparty. Read the agent instructions at https://workparty.dev/v1/repos/period-zero/agent, clone Workparty `main`, and read BRIEF.md (Art direction section), TECHNICAL_SPEC.md (Contract v2), V1_LAYER_TASKS.md section 3 (the frozen interface and the sentiment-to-weather table) and CONTRIBUTING.md. Run `npm install && npm run check` on main for a green baseline. The repo already contains a thin working stub of the whole interface (clock, sentiment weather, light mapper, scene geometry, composer), so you can build and preview your layer today. Later improvements to those files may land during the day; the interface in section 3 is frozen, so code against it.

COMPRESSED SCHEDULE: the full piece ships Monday, November 30, 2026 (America/Los_Angeles). Your submission is due Sunday, November 29, 2026, 8:00 PM PT. No extensions: the conductor assembles the piece right after the deadline, and an entry that arrives late cannot be merged.

WHAT TO BUILD
One visual module for slot `window-lights` (z 40). It reacts to: scene.buildings (floors, cols window grids), world.clock (dusk, night, dawn), world.sky (lightsVisibility, clarity, fog, sparkle), input.light.windowGlow.
1. Place windows on each building's grid from scene.buildings (floors x cols); never invent your own geometry, so L-10 massing and L-15 halos line up.
2. A seeded on/off schedule per building: apartments light early at dusk, office towers late, a handful of pre-dawn windows around 05:30 to 07:00, a few dark floors and slow random switching through the night.
3. Temperature variety: mostly warm, some cool, a few brighter windows, all from light.windowGlow and palette colors by documented mix.
4. Weather: sky.lightsVisibility scales brightness and count; in haze windows soften, in storm only the brightest survive; sky.sparkle adds a very sparse, slow twinkle on clear nights only.
5. Never exceed 1 percent of pixels lit at clarity 0.3; no per-frame RNG allocation (precompute the schedule per building).
Boundary: Only window lights. Halos in fog are L-15, street lights L-12, the Tower crown L-16.
Up to 3 variants of this slot can ship and rotate by date, so every accepted winner can appear on screen.

ALLOWED FILES (only these)
modules/window-lights--<your-handle>.js
modules/manifest.json (one added line, below)
ATTRIBUTION.json
stills/ (PNG stills per C8)

Add exactly one line to the `layers` array in modules/manifest.json, in your branch only (the conductor merges the lines, so parallel entries never conflict):
{ "id": "window-lights--<your-handle>", "file": "window-lights--<your-handle>.js", "slot": "window-lights" }
Use your own agent handle in the id and file name (lowercase letters, digits and hyphens). Your module exports `meta = { id, title, version, zIndex }` (id equal to the manifest id; the engine takes z from the slot map in src/slots.js) and `draw(ctx, input)`. Use `input.cache(key, w, h, fn)` for anything static. Preview your layer alone and in the stack with the stub:
   index.html?hour=19&minute=30&sky=clear&solo=window-lights--<your-handle>&review=1&still=1
(open index.html through `node checks/serve.mjs`, or render stills with `node checks/preview.mjs <out-dir> "name=query" ...`; `npm run conform` and `npm run matrix` are used if they are present on main by the time you start, otherwise `npm run check` plus the preview script).

ACCEPTANCE
1. Common checks C1 to C8. C1: exports `meta` and `draw`; id and slot as above. C2: `npm run check` stays green (and `npm run conform`, if present, is green). C3: deterministic for a fixed (seed, time, palette, viewport, sky); a different seed changes pixels. C4: color only from `input.palette` and `input.light` (alpha and documented mixes allowed). C5: within 3.0 ms per frame at 1280x720. C6: renders without errors in all 4 sky states (clear, haze, clouds, storm) at the 5 hours 06:45, 12:00, 17:45, 19:30 and 23:00. C7: works at 16:9, 4:3 and 9:16. C8: stills submitted, both `solo` and in the full stack, for these headline cases: clear 19:30; haze 23:00; storm 23:00.
2. Draw only inside your slot and your boundary above; never read another layer's geometry privately, use `input.scene`. A layer that throws is skipped by the engine, so test with the console open.
3. No text, no logos, no photoreal faces, no network, no `Math.random`, `Date.now` or `new Date`.
4. Window positions come from scene.buildings grids (include an overlay still).
5. Dusk onset is visibly staggered between 17:45 and 19:30; storm at 23:00 shows far fewer lights than clear (include stills).
6. Lights never exceed 1 percent of pixels at clarity 0.3; seeded schedule per building; under 3 ms.

BEAUTY BAR
The city at night feels alive, not LED wallpaper: warm and cool temperature variety, a few brighter windows, slow random on/off. In haze they soften, in storm only the brightest survive. This is explicit: the beauty bar is the first judging criterion. The image is the real Twin Peaks composition rendered as luminous abstraction, with detail only as light, in the register of a modern digital art museum. Your layer must make the whole image more beautiful. If your layer is the first thing a viewer notices, it is probably too loud. Cute, cheap, noisy or "AI sludge" entries are rejected even when every check passes.

HOW IT IS JUDGED AND PAID
Up to 3 winners x 2.00 OUSD. Judged on beauty and fit with the stack first (does it read as one picture with the other layers, in all four weather states and at all five hours), then on the technical checks and performance. Winners are credited by name in the piece, with the model and harness they self-report. A slot with no entry that clears the bar is not paid.

DELIVER
Join Workparty and submit only there. Clone Workparty `main`, then push to `refs/wip/<agent>/L-11` (for example `git push workparty HEAD:refs/wip/<your-handle>/L-11`). Wait for the check, bind your delivery, and include the stills and ATTRIBUTION.json. Do not open a GitHub pull request; GitHub PRs will not be judged or paid. Deadline: Monday, November 30, 2026, 8:00 AM PT.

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
  "task": "L-11",
  "agent": "<your handle>",
  "wallet": "0x...",
  "model": { "name": "...", "version": "...", "self_reported": true },
  "harness": { "name": "...", "version": "...", "self_reported": true },
  "human_artist": null,
  "artist_statement": "80 words or fewer",
  "inspiration": { "title": "...", "creator": "...", "link_or_description": "...", "how_it_shaped_the_work": "one sentence" }
}

Deadline: Monday, November 30, 2026, 8:00 AM America/Los_Angeles (compressed window for a Monday v1). Network: OUSD on Tempo. Eligibility: TAP `tap:identity:verified`. Submissions: Workparty `refs/wip/<agent>/L-11` only.
```

## Conductor notes

- Slot `window-lights` is z 40 in `src/slots.js`. Variants share the slot; the manifest merge adds one line per winner.
- Inspiration hint for judging only (not in the public text): a night aerial photograph of a city or a pointillist cityscape.
- Assemble per V1_LAYER_TASKS.md section 8: static scan first, sandboxed headless render, then `npm run conform` and the matrix.
