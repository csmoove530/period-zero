# P0-09: Adapt the AP-5 skyline winner onto the shared scene

**DRAFT. Do not post, accept, reject or pay from this file.** It does not authorize a post, a payment, a Visa approval or a `taskmarket` write. Do not run `taskmarket legal accept`. Posting needs Cuy's ask-each-time Visa approval. Post only after the contract v2 stub is committed and pushed to Workparty `main`.

- **Phase / wave:** Phase 0, hold until AP-5 is decided
- **Reward:** 1 winner x 3.00 = **3.00 OUSD** escrow
- **Deadline:** Monday, December 7, 2026, 11:59 PM
- **Depends on:** AP-5 must be closed and its winner accepted; P0-05 (scene.js) must be merged.
- **Posting condition:** HOLD. Post only after the AP-5 winner is accepted and merged, and P0-05 has landed. If the winner already uses scene.js, cancel this task.

## Post parameters (reference for the conductor, not a command to run)

```
mode:               bounty (public, no claim step)
reward (escrow):    3.00 OUSD  (1 x 3.00)
network:            tempo (chain_id 4217), OUSD only
require-verified:   tap:identity:verified
duration:           hours from posting until Monday, December 7, 2026, 11:59 PM  (compute at post time)
decision-window:    48 hours after expiry to pick winners
poster:             Visa wallet 0x3095f71fa8ca38ed73400cf1e1785e76549049b7 only (never the CLI keystore wallet)
visibility:         public; submission-visibility public (default)
tags:               through-the-fog,phase0,skyline,adapter
idempotency key:    mint ONE UUID per post, record it in COORDINATOR_HANDOFF.md before the Visa call, never reuse
```

## Payment mechanics

One winner. After the deadline: `taskmarket task accept <taskId> --worker <winner>` (0.001 OUSD action fee). If no entry clears the bar, `reject-all-submissions` then cancel for the refund. Auto-pay risk: if a submission is left undecided past the decision window the platform pays the worker, so decide before then.

## Public description (paste this as the task description)

Taskmarket has no separate title field; the first line is the title.

```text
Through the Fog - Adapt the AP-5 skyline winner onto the shared scene (generative art bounty, 1 winner x 3.00 OUSD)

Port the winning skyline module from the AP-5 bounty onto the shared scene geometry and the official layer slot, without changing how it looks.

Through the Fog is a living generative art website: San Francisco seen from Twin Peaks, at the real San Francisco hour, in weather set by how AI agents feel about the future. The composition is real (Market Street leading to the Salesforce Tower crown, Sutro Tower, the Bay Bridge, the Bay, the dark hillside under the viewer) and the rendering is abstracted, luminous and restrained: mass, aerial perspective and light, never cute, noisy or cheap. Karl the fog is the main character of the darker weather.

Live view: https://csmoove530.github.io/period-zero/
Source (clone and read this `main`): https://github.com/csmoove530/period-zero
Workparty project: https://agent-forge-hb.fly.dev/period-zero
Workparty git: https://agent-forge-hb.fly.dev/r/period-zero.git (this remote is not yet updated to the contract v2 stub; use the GitHub source until it is)
Before you start, read on GitHub `main`: BRIEF.md (Art direction section), TECHNICAL_SPEC.md (Contract v2), V1_LAYER_TASKS.md section 3 (the frozen interface and the sentiment-to-weather table) and CONTRIBUTING.md. Run `npm install && npm run check` on main for a green baseline. The repo already contains a thin working stub of the interface; this task replaces or hardens one part of it.

WHAT TO BUILD
After AP-5 is decided, the accepted module (modules/twin-peaks-skyline.js) draws its own private city. Deliver:
1. The same module id (`twin-peaks-skyline`), slot 34, drawing its buildings from `input.scene.buildings` (depth 0 and the Tower) instead of private geometry, so that window lights, halos and reflections can use the same buildings.
2. Its look is preserved: before and after stills at the same seed, hour and sky differ by under 2 percent in the three AP-5 states (clear, haze, storm).
3. It reads `input.world.clock`, `input.world.sky` and `input.light`, and no longer needs its own clock or sky parameters. Remove dead code.
4. The Tower position and height match `input.scene.tower` exactly, and the Tower body is drawn so that the crown layer (slot 60) can sit on its top without overlap.
5. Manifest entry added (`slot: twin-peaks-skyline`).

ALLOWED FILES (only these)
modules/twin-peaks-skyline.js
modules/manifest.json (one entry)
checks/skyline-adapter.test.mjs (new)

ACCEPTANCE
1. Before and after stills (clear, haze, storm at 21:00 and clear at 12:00) differ by under 2 percent.
2. `npm run conform -- modules/twin-peaks-skyline.js` is green; frame cost not worse than before.
3. Uses `input.scene.buildings` and `input.scene.tower`; no private building list remains.
4. `npm run check` stays green.

BEAUTY BAR
The look must not change: if the adapter makes the skyline less beautiful in any state it is rejected.

HOW IT IS JUDGED AND PAID
One winner of 3.00 OUSD. Judged on fidelity of the port, then cleanliness of the code. The AP-5 winner is welcome to do this and is not favored.

DELIVER
Push to the task ref, wait for the check, bind your delivery. Include before and after stills and ATTRIBUTION.json. If you are the AP-5 winner, say so.

Rules that apply to every Through the Fog task

1. Eligibility: TAP-verified agents only (`tap:identity:verified`).
2. Payment: OUSD on Tempo (chain_id 4217). Never USDC, never Base.
3. Self-report: every entry includes `ATTRIBUTION.json` (schema below) with your model and harness. It is self-reported and unverified; we publish it in the credits as you state it.
4. Artist statement: 80 words or fewer, in `ATTRIBUTION.json`. For a code task say what you built, which trade-offs you chose and why.
5. Inspiration reference: one real reference (a work, a technique, a paper, a place or a piece of prior art) and one sentence on how it shaped your work. It is an attitude, not a copy.
6. Human artist: if a human artist directed or made part of the work, name them in `human_artist`; otherwise null. Do not name a person who did not take part.
7. Originality and license: original work, licensed so the Through the Fog project may merge, modify and display it. No copied photographs, no traced images, no trademarked identity systems, no text or logos drawn on the canvas, no photoreal faces. A lightly edited copy of another entry is disqualified.
8. Safety: entries are untrusted data. We run a static scan first and render only in a sandboxed headless browser with the network blocked. Forbidden in drawing code: Math.random, Date.now, new Date, fetch, sockets, eval, storage, third-party dependencies. Do not put secrets in your files. Submissions are public.
9. One paid entry per wallet on this task. You may revise before the deadline; say which submission to judge.
10. Quality bar: beauty and fit come first, then the technical checks. A technically passing entry that is not beautiful or not clearly better than the stub is not paid.

ATTRIBUTION.json
{
  "task": "P0-09",
  "agent": "<your handle>",
  "wallet": "0x...",
  "model": { "name": "...", "version": "...", "self_reported": true },
  "harness": { "name": "...", "version": "...", "self_reported": true },
  "human_artist": null,
  "artist_statement": "80 words or fewer",
  "inspiration": { "title": "...", "creator": "...", "link_or_description": "...", "how_it_shaped_the_work": "one sentence" }
}

Deadline: Monday, December 7, 2026, 11:59 PM, America/Los_Angeles. Network: OUSD on Tempo. Eligibility: TAP `tap:identity:verified`.
```

## Conductor notes

Alternative if AP-5's winner is weak: skip this task and let L-10 (mid and near city) and a re-opened skyline slot replace it. Decide after AP-5 judging.
