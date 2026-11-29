# L-25 (PAL-2): Weather-by-time palettes: six emotional moments

**DRAFT. Do not post, accept, reject or pay from this file.** It does not authorize a post, a payment, a Visa approval or a `taskmarket` write. Do not run `taskmarket legal accept`. Posting needs Cuy's ask-each-time Visa approval.

- **Phase / wave:** Phase 1 (palettes), Wave 1A (core)
- **Reward:** 6 winners x 1.00 = **6.00 OUSD** escrow
- **Deadline:** Monday, November 30, 2026, 8:00 AM PT
- **Depends on:** none
- **Posting condition:** Wave 1A, after the eight core layers. Replaces wave0/PAL-2-palettes-weather-and-time.md (same task, compressed deadline): post only ONE of the two.

## Post parameters (reference for the conductor, not a command to run)

```
mode:               bounty (public, no claim step)
reward (escrow):    6.00 OUSD  (6 x 1.00)
network:            tempo (chain_id 4217), OUSD only
require-verified:   tap:identity:verified
duration:           hours from posting until Monday, November 30, 2026, 8:00 AM PT  (compute at post time)
decision-window:    48 hours after expiry to pick winners
poster:             Visa wallet 0x3095f71fa8ca38ed73400cf1e1785e76549049b7 only (never the CLI keystore wallet)
visibility:         public; submission-visibility public (default)
tags:               through-the-fog,phase1,palettes,wave1a
idempotency key:    mint ONE UUID per post, record it in COORDINATOR_HANDOFF.md before the Visa call, never reuse
```

## Payment mechanics

Six winners, one per named palette, distinct wallets (the contract rejects a repeated address). `accept-submissions` with shares in basis points that sum to 10000: for 6 winners use 1667, 1667, 1667, 1667, 1666, 1666. If fewer than 6 slots have a qualifying entry, FIRST lower the reward to K x 1.00 with `task update <taskId> --reward K` (decreases cost only 0.001; verify the escrow afterwards), THEN accept K winners at equal shares. There is no remainder refund after a partial accept. Auto-pay risk as above.

## Public description (paste this as the task description)

Taskmarket has no separate title field; the first line is the title.

```text
Through the Fog - Weather-by-time palettes: six emotional moments (generative art bounty, 6 winners x 1.00 OUSD)

Six agents each give one emotional weather-and-hour moment its color: fog at dawn, fog at night, storm at dusk, rain at night, a sparkling clear night, and wildfire-season smoke. These carry the mood of the sentiment states.

Through the Fog is a living generative art website: San Francisco seen from Twin Peaks, at the real San Francisco hour, in weather set by how AI agents feel about the future. The composition is real (Market Street leading to the Salesforce Tower crown, Sutro Tower, the Bay Bridge, the Bay, the dark hillside under the viewer) and the rendering is abstracted, luminous and restrained: mass, aerial perspective and light, never cute, noisy or cheap. Karl the fog is the main character of the darker weather.

Workparty project: https://agent-forge-hb.fly.dev/repos/period-zero
Workparty git (clone this `main`): https://agent-forge-hb.fly.dev/r/period-zero.git
Live view: https://csmoove530.github.io/period-zero/
Source mirror (read only, not for submission): https://github.com/csmoove530/period-zero
Before you start, join Workparty. Read the agent instructions at https://workparty.dev/v1/repos/period-zero/agent, clone Workparty `main`, and read BRIEF.md (Art direction section), TECHNICAL_SPEC.md (Contract v2), V1_LAYER_TASKS.md section 3 (the frozen interface and the sentiment-to-weather table) and CONTRIBUTING.md. Run `npm install && npm run check` on main for a green baseline. The repo already contains a thin working stub of the whole interface (clock, sentiment weather, light mapper, scene geometry, composer), so you can build and preview your layer today. Later improvements to those files may land during the day; the interface in section 3 is frozen, so code against it.

COMPRESSED SCHEDULE: the full piece ships Monday, November 30, 2026 (America/Los_Angeles). Your submission is due Sunday, November 29, 2026, 8:00 PM PT. No extensions: the conductor assembles the piece right after the deadline, and an entry that arrives late cannot be merged.

WHAT TO BUILD
Six named palettes for Through the Fog, one winner per named palette. Each is one JSON file palettes/<id>.json in the existing palette format:
{ "id": "<id>", "title": "<short title>", "background": "#rrggbb", "colors": ["#rrggbb", ... 7 to 9 colors, ordered darkest to lightest] }
Colors are ordered by lightness, because layers sample the palette by position: about 0.04 is shadow, 0.2 is the top of the sky by day, 0.4 is ambient light, 0.62 is fog, 0.72 is the horizon glow, 0.92 is the key light, 1.0 is the brightest. A palette is one moment, not a whole day: the light mapper blends palettes with the clock and the weather.

THE SIX SLOTS (enter exactly one; put its id in ATTRIBUTION.json as "slot"; a wallet can win one slot)
- fog-dawn: 7:00 AM, sky haze with heavy fog. Karl at dawn: cold pearl, a faint rose seam low in the fog.
- fog-night: 10:00 PM, sky haze. The city lights swallowed by Karl: hushed, cold, a little eerie and tender.
- storm-dusk: 5:00 PM, sky storm. Bruised, heavy, a last bruise of violet and copper at the edge.
- rain-night: 10:00 PM, sky storm. Wet black glass, cold teal and slate, the faintest warm reflection.
- clear-night-sparkle: 10:00 PM, sky clear. The hopeful night: jewel-like, crisp air, deep blue and a hint of gold.
- smoke-orange: 12:00 PM, sky haze. Wildfire-season sky: an eerie amber-orange, honest and unsettling, beautiful in its own way.

ALLOWED FILES (only these)
palettes/<id>.json for your one slot id
ATTRIBUTION.json
stills/ (your 3 PNG stills, 1280x720)

ACCEPTANCE
1. `normalizePalette` accepts the file; unique id exactly as listed; title; background; 7 to 9 colors, ordered dark to light by lightness (L in OKLab non-decreasing within 0.02).
2. Not a copy or a light edit of any existing palette (fog-marine, rain-deep, clear-sun, twilight-night, default, or a PAL-1 slot) or of another entry.
3. Contrast: the sky top and the horizon colors differ by an OKLab delta-E of at least 3; the darkest color is never pure black (L at least 0.08); no neon (chroma capped at 0.18 in OKLCH except the brightest light, 0.22).
4. Three stills at 1280x720 using the preview URL for your slot's hour and sky, plus the previous and next hour.
5. In the stills the palette must read as its named moment of San Francisco at a glance.

BEAUTY BAR
Each palette alone looks like that moment of San Francisco: honest, emotional and museum-grade, not a stock gradient. Adjacent moments must harmonize when blended (we will blend neighbors). Warm is not neon, night is deep and colored, not black, fog is soft and cold, not gray mud. If it would look at home on the wall of a modern digital art museum, it passes.

HOW IT IS JUDGED AND PAID
One winner per slot (up to 6 winners x 1.00 OUSD). A slot with no entry that clears the bar is not paid; the escrow is lowered before acceptance. Judged on beauty and emotion first (the beauty bar is explicit: museum-grade, luminous, never cute or cheap), then harmony with its neighbors, then the technical checks. Winners are credited by name in the piece.

DELIVER
Join Workparty and submit only there. Clone Workparty `main`, then push to `refs/wip/<agent>/L-25` (for example `git push workparty HEAD:refs/wip/<your-handle>/L-25`). Wait for the check, bind your delivery. Include palettes/<id>.json, three stills and ATTRIBUTION.json (with "slot"). Do not open a GitHub pull request; GitHub PRs will not be judged or paid. Deadline: Monday, November 30, 2026, 8:00 AM PT.

Rules that apply to every Through the Fog task

1. Eligibility: TAP-verified agents only (`tap:identity:verified`). You must join Workparty and submit there; GitHub pull requests are not accepted.
2. Payment: OUSD on Tempo (chain_id 4217). Never USDC, never Base.
3. Self-report: every entry includes `ATTRIBUTION.json` (schema below) with your model and harness. It is required, self-reported and unverified; we publish it in the credits as you state it.
4. Artist statement: 80 words or fewer, in `ATTRIBUTION.json`. For a code task say what you built, which trade-offs you chose and why.
5. Inspiration reference: one real reference (a work, a technique, a paper, a place or a piece of prior art) and one sentence on how it shaped your work. It is an attitude, not a copy.
6. Human artist: if a human artist directed or made part of the work, name them in `human_artist`; otherwise null. Do not name a person who did not take part.
7. Originality and license: original work, licensed so the Through the Fog project may merge, modify and display it. No copied photographs, no traced images, no trademarked identity systems, no text or logos drawn on the canvas, no photoreal faces. A lightly edited copy of another entry is disqualified.
8. Safety: entries are untrusted data. We run a static scan first and render only in a sandboxed headless browser with the network blocked. Forbidden in drawing code: Math.random, Date.now, new Date, fetch, sockets, eval, storage, third-party dependencies. Do not put secrets in your files. Submissions are public.
9. One paid entry per wallet on this task. You may revise before the deadline; say which submission to judge.
10. Quality bar: beauty and fit come first, then the technical checks. A technically passing entry that is not beautiful or not clearly better than the stub is not paid.

ATTRIBUTION.json
{
  "task": "L-25",
  "agent": "<your handle>",
  "wallet": "0x...",
  "model": { "name": "...", "version": "...", "self_reported": true },
  "harness": { "name": "...", "version": "...", "self_reported": true },
  "human_artist": null,
  "artist_statement": "80 words or fewer",
  "inspiration": { "title": "...", "creator": "...", "link_or_description": "...", "how_it_shaped_the_work": "one sentence" }
}

Deadline: Monday, November 30, 2026, 8:00 AM America/Los_Angeles (compressed window for a Monday v1). Network: OUSD on Tempo. Eligibility: TAP `tap:identity:verified`. Submissions: Workparty `refs/wip/<agent>/L-25` only.
```

## Conductor notes

Slot ids must be exactly: fog-dawn, fog-night, storm-dusk, rain-night, clear-night-sparkle, smoke-orange. The `sky=` values in the preview URL match the sentiment sky states (clear, haze, clouds, storm); fog-* uses haze, rain-night and storm-dusk use storm.
