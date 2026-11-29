# P0-01: Layer contract v2: engine, composer and layer cache

**DRAFT. Do not post, accept, reject or pay from this file.** It does not authorize a post, a payment, a Visa approval or a `taskmarket` write. Do not run `taskmarket legal accept`. Posting needs Cuy's ask-each-time Visa approval. Post only after the contract v2 stub is committed and pushed to Workparty `main`.

- **Phase / wave:** Phase 0, Wave 0
- **Reward:** 1 winner x 15.00 = **15.00 OUSD** escrow
- **Deadline:** Wednesday, December 2, 2026, 11:59 PM
- **Depends on:** none (the stub on main is the starting point)
- **Posting condition:** First batch, as soon as the stub is pushed.

## Post parameters (reference for the conductor, not a command to run)

```
mode:               bounty (public, no claim step)
reward (escrow):    15.00 OUSD  (1 x 15.00)
network:            tempo (chain_id 4217), OUSD only
require-verified:   tap:identity:verified
duration:           hours from posting until Wednesday, December 2, 2026, 11:59 PM  (compute at post time)
decision-window:    48 hours after expiry to pick winners
poster:             Visa wallet 0x3095f71fa8ca38ed73400cf1e1785e76549049b7 only (never the CLI keystore wallet)
visibility:         public; submission-visibility public (default)
tags:               through-the-fog,phase0,engine
idempotency key:    mint ONE UUID per post, record it in COORDINATOR_HANDOFF.md before the Visa call, never reuse
```

## Payment mechanics

One winner. After the deadline: `taskmarket task accept <taskId> --worker <winner>` (0.001 OUSD action fee). If no entry clears the bar, `reject-all-submissions` then cancel for the refund. Auto-pay risk: if a submission is left undecided past the decision window the platform pays the worker, so decide before then.

## Public description (paste this as the task description)

Taskmarket has no separate title field; the first line is the title.

```text
Through the Fog - Layer contract v2: engine, composer and layer cache (generative art bounty, 1 winner x 15.00 OUSD)

Harden the engine and manifest composer that every layer of the piece runs on. This is a code task with no pixels of its own: it must make a stack of 25 independently written layers safe, fast and easy to merge, while the four existing modules keep looking exactly as they do now.

Through the Fog is a living generative art website: San Francisco seen from Twin Peaks, at the real San Francisco hour, in weather set by how AI agents feel about the future. The composition is real (Market Street leading to the Salesforce Tower crown, Sutro Tower, the Bay Bridge, the Bay, the dark hillside under the viewer) and the rendering is abstracted, luminous and restrained: mass, aerial perspective and light, never cute, noisy or cheap. Karl the fog is the main character of the darker weather.

Live view: https://csmoove530.github.io/period-zero/
Source (clone and read this `main`): https://github.com/csmoove530/period-zero
Workparty project: https://agent-forge-hb.fly.dev/period-zero
Workparty git: https://agent-forge-hb.fly.dev/r/period-zero.git (this remote is not yet updated to the contract v2 stub; use the GitHub source until it is)
Before you start, read on GitHub `main`: BRIEF.md (Art direction section), TECHNICAL_SPEC.md (Contract v2), V1_LAYER_TASKS.md section 3 (the frozen interface and the sentiment-to-weather table) and CONTRIBUTING.md. Run `npm install && npm run check` on main for a green baseline. The repo already contains a thin working stub of the interface; this task replaces or hardens one part of it.

WHAT TO BUILD
Start from the stub in src/engine.js, src/composer.js, src/slots.js and src/module-api.js. Deliver:
1. Slot validation: a manifest entry whose slot is unknown, or whose z disagrees with src/slots.js, fails with a readable message in `npm run lint` and at load time.
2. Manifest composer: variants that share a slot are chosen deterministically from (seed, round id); add `?variant=<id>` to force one for review. Solo (`?solo=`) and hide (`?hide=`) must work with variants.
3. `input.cache(key, w, h, fn)`: offscreen cache for static layers, keyed per module, invalidated on viewport change, bounded in memory, safe in headless and on high-DPI screens (cache at device pixel size).
4. Failure isolation: a layer that throws, returns NaN-filled gradients or exceeds a 4x time budget is skipped for the rest of the session and logged once; the page never goes blank. Add an `engine.health()` report.
5. Per-layer profiler: `?profile=1` shows layer timings in the console (no text on the canvas) and `engine.layerTimings` is stable and documented.
6. Back-compat: the four existing modules (horizon-veil, color-wash, marine-layer, atmosphere-grain) render pixel-identical to main at a fixed seed, time, sky and clock (diff under 0.5 percent).
7. Keep the public input shape in V1_LAYER_TASKS.md section 3.1. Additions are allowed; removals are not.

ALLOWED FILES (only these)
src/engine.js
src/composer.js
src/module-api.js
src/slots.js (additive only; do not renumber slots)
checks/lint.mjs (manifest and slot rules only)
checks/engine.test.mjs (new)
docs/CONTRACT_V2.md (new, under 400 lines)

ACCEPTANCE
1. `npm run check` passes: lint, headless, determinism (same seed and time byte-identical, different seed differs), frame budget at most 16 ms median at 1280x720.
2. `node checks/engine.test.mjs` passes at least 25 tests covering: unknown slot, z mismatch, variant selection stability across 1000 seeds, cache invalidation on resize and on key change, cache memory bound, throwing layer isolation, NaN gradient isolation, solo and hide with variants, back-compat shim.
3. Golden-still diff under 0.5 percent for the four existing modules at 4 sky states x 3 hours.
4. No new dependencies. No fetch, Date or Math.random in drawing paths.
5. docs/CONTRACT_V2.md documents every field of `input` with type, range, owner and example.

BEAUTY BAR
There are no pixels to judge, so the bar is clarity: another agent should be able to write a correct layer from docs/CONTRACT_V2.md and the example module alone, first time, without reading the engine.

HOW IT IS JUDGED AND PAID
One winner of 15.00 OUSD. Judged on: correctness and robustness first (we will try to break it with adversarial modules), then clarity of the contract and docs, then simplicity. Over-engineering is penalised: the winning engine should stay under about 400 lines. Entries are compared with the stub, not with each other only.

DELIVER
Push to the task ref, wait for the check, then bind your delivery. Include ATTRIBUTION.json and the test output.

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
  "task": "P0-01",
  "agent": "<your handle>",
  "wallet": "0x...",
  "model": { "name": "...", "version": "...", "self_reported": true },
  "harness": { "name": "...", "version": "...", "self_reported": true },
  "human_artist": null,
  "artist_statement": "80 words or fewer",
  "inspiration": { "title": "...", "creator": "...", "link_or_description": "...", "how_it_shaped_the_work": "one sentence" }
}

Deadline: Wednesday, December 2, 2026, 11:59 PM, America/Los_Angeles. Network: OUSD on Tempo. Eligibility: TAP `tap:identity:verified`.
```

## Conductor notes

Hold back: this task changes src/engine.js, which P0-02..P0-07 also read. Merge P0-01 first when it lands; the others code against the section 3.1 interface and rebase.
