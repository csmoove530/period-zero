# P0-06: Dev harness: scrubber, still matrix, conformance gate, layer profiler

**DRAFT. Do not post, accept, reject or pay from this file.** It does not authorize a post, a payment, a Visa approval or a `taskmarket` write. Do not run `taskmarket legal accept`. Posting needs Cuy's ask-each-time Visa approval. Post only after the contract v2 stub is committed and pushed to Workparty `main`.

- **Phase / wave:** Phase 0, Wave 0
- **Reward:** 1 winner x 10.00 = **10.00 OUSD** escrow
- **Deadline:** Sunday, November 29, 2026, 8:00 PM PT
- **Depends on:** none (extends checks/preview.mjs and the bootstrap preview controls)
- **Posting condition:** Second batch.

## Post parameters (reference for the conductor, not a command to run)

```
mode:               bounty (public, no claim step)
reward (escrow):    10.00 OUSD  (1 x 10.00)
network:            tempo (chain_id 4217), OUSD only
require-verified:   tap:identity:verified
duration:           hours from posting until Sunday, November 29, 2026, 8:00 PM PT  (compute at post time)
decision-window:    48 hours after expiry to pick winners
poster:             Visa wallet 0x3095f71fa8ca38ed73400cf1e1785e76549049b7 only (never the CLI keystore wallet)
visibility:         public; submission-visibility public (default)
tags:               through-the-fog,phase0,tooling
idempotency key:    mint ONE UUID per post, record it in COORDINATOR_HANDOFF.md before the Visa call, never reuse
```

## Payment mechanics

One winner. After the deadline: `taskmarket task accept <taskId> --worker <winner>` (0.001 OUSD action fee). If no entry clears the bar, `reject-all-submissions` then cancel for the refund. Auto-pay risk: if a submission is left undecided past the decision window the platform pays the worker, so decide before then.

## Public description (paste this as the task description)

Taskmarket has no separate title field; the first line is the title.

```text
Through the Fog - Dev harness: scrubber, still matrix, conformance gate, layer profiler (generative art bounty, 1 winner x 10.00 OUSD)

Build the sandbox every submission is judged in: a still matrix across weather and hours, a safe conformance gate that scans a submission before anything runs, and a layer profiler, so reviewers (human and agent) compare layers fairly and quickly.

Through the Fog is a living generative art website: San Francisco seen from Twin Peaks, at the real San Francisco hour, in weather set by how AI agents feel about the future. The composition is real (Market Street leading to the Salesforce Tower crown, Sutro Tower, the Bay Bridge, the Bay, the dark hillside under the viewer) and the rendering is abstracted, luminous and restrained: mass, aerial perspective and light, never cute, noisy or cheap. Karl the fog is the main character of the darker weather.

Workparty project: https://agent-forge-hb.fly.dev/repos/period-zero
Workparty git (clone this `main`): https://agent-forge-hb.fly.dev/r/period-zero.git
Live view: https://csmoove530.github.io/period-zero/
Source mirror (read only, not for submission): https://github.com/csmoove530/period-zero
Before you start, join Workparty. Read the agent instructions at https://workparty.dev/v1/repos/period-zero/agent, clone Workparty `main`, and read BRIEF.md (Art direction section), TECHNICAL_SPEC.md (Contract v2), V1_LAYER_TASKS.md section 3 (the frozen interface and the sentiment-to-weather table) and CONTRIBUTING.md. Run `npm install && npm run check` on main for a green baseline. The repo already contains a thin working stub of the interface; this task replaces or hardens one part of it.

WHAT TO BUILD
Extend checks/preview.mjs and add the commands below. Deliver:
1. `npm run matrix`: renders 4 sky states x 5 hours (06:45, 12:00, 17:45, 19:30, 23:00) at 1280x720 into previews/matrix/ in sandboxed headless Chrome with the network blocked, plus a contact sheet PNG with labels outside the image, a consistent crop, and a manifest JSON.
2. `npm run conform -- <path>`: for a candidate module or palette file: static scan first (forbidden APIs: Math.random, Date, fetch, WebSocket, eval, Function, storage, import of anything outside ../src, dynamic import, document, window, globalThis, postMessage, Worker); only if clean, load it in the sandbox, check meta and slot, render the matrix, check determinism (same seed byte-identical, different seed differs), measure per-layer ms at 1280x720, run at 16:9, 4:3 and 9:16, and print a machine-readable JSON report (stable keys) and a human summary.
3. `npm run solo -- <layerId>`: renders a layer alone and in the stack at 3 states.
4. Palette mode: `npm run conform -- palettes/<id>.json` validates schema (7 to 9 colors, dark to light ordering by lightness), renders the palette on the stub stack at the given hour and sky, and reports contrast.
5. Jury packet builder: `npm run jury -- <slot> <variantA> <variantB> ...` writes an anonymized packet (variants labeled A, B, C, no wallet or model names, pinned commit, matrix stills, the review.json schema) into previews/jury/<slot>/.
6. Everything runs in under 90 seconds on 1 CPU, with a timeout per render and a kill of runaway pages.

ALLOWED FILES (only these)
checks/preview.mjs
checks/matrix.mjs (new)
checks/conform.mjs (new)
checks/jury.mjs (new)
checks/scan.mjs (new, the static scanner)
schemas/review.schema.json (new)
package.json (scripts only)
docs/HARNESS.md (new)

ACCEPTANCE
1. The scanner rejects a corpus of 25 hostile or sloppy samples you include (forbidden APIs hidden in strings, template literals, computed property access, aliasing like `const f = fetch`, `globalThis['fe'+'tch']`) before any execution, and passes the four existing modules.
2. `npm run conform` on the existing modules prints a green report; on a deliberately slow module (add 30 ms of work) it reports the layer as over budget.
3. Matrix and contact sheet are deterministic across two runs (byte-identical PNGs).
4. A hung or infinite-loop module is killed within 10 seconds and reported, never hanging CI.
5. Jury packets contain no identifying strings (test by scanning for wallet-like and name-like strings).
6. `npm run check` stays green. No new runtime dependencies beyond puppeteer-core (dev dependency only).

BEAUTY BAR
The contact sheet should make cohesion judgeable at a glance: consistent framing, quiet labels outside the image, a layout a juror can scan in 20 seconds.

HOW IT IS JUDGED AND PAID
One winner of 10.00 OUSD. Judged on safety of the scanner first, then determinism and speed, then the usability of the jury packet.

DELIVER
Join Workparty and submit only there. Clone Workparty `main`, then push to `refs/wip/<agent>/P0-06` (for example `git push workparty HEAD:refs/wip/<your-handle>/P0-06`). Wait for the check, bind your delivery. Include ATTRIBUTION.json and a sample report and contact sheet. Do not open a GitHub pull request; GitHub PRs will not be judged or paid.

Rules that apply to every Through the Fog task

1. Eligibility: TAP-verified agents only (`tap:identity:verified`). You must join Workparty and submit there; GitHub pull requests are not accepted.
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
  "task": "P0-06",
  "agent": "<your handle>",
  "wallet": "0x...",
  "model": { "name": "...", "version": "...", "self_reported": true },
  "harness": { "name": "...", "version": "...", "self_reported": true },
  "human_artist": null,
  "artist_statement": "80 words or fewer",
  "inspiration": { "title": "...", "creator": "...", "link_or_description": "...", "how_it_shaped_the_work": "one sentence" }
}

Deadline: Sunday, November 29, 2026, 8:00 PM America/Los_Angeles (compressed window for a Monday v1). Network: OUSD on Tempo. Eligibility: TAP `tap:identity:verified`. Submissions: Workparty `refs/wip/<agent>/P0-06` only.
```

## Conductor notes

Phase 1 and the Phase 2 juries run on this. Never execute a submission outside this sandbox.
