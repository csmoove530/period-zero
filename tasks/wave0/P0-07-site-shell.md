# P0-07: Site shell: the full-bleed live view and the data hookup

**DRAFT. Do not post, accept, reject or pay from this file.** It does not authorize a post, a payment, a Visa approval or a `taskmarket` write. Do not run `taskmarket legal accept`. Posting needs Cuy's ask-each-time Visa approval. Post only after the contract v2 stub is committed and pushed to Workparty `main`.

- **Phase / wave:** Phase 0, Wave 0
- **Reward:** 1 winner x 8.00 = **8.00 OUSD** escrow
- **Deadline:** Sunday, November 29, 2026, 8:00 PM PT
- **Depends on:** none (extends index.html, src/host.js, src/bootstrap.js)
- **Posting condition:** Second batch.

## Post parameters (reference for the conductor, not a command to run)

```
mode:               bounty (public, no claim step)
reward (escrow):    8.00 OUSD  (1 x 8.00)
network:            tempo (chain_id 4217), OUSD only
require-verified:   tap:identity:verified
duration:           hours from posting until Sunday, November 29, 2026, 8:00 PM PT  (compute at post time)
decision-window:    48 hours after expiry to pick winners
poster:             Visa wallet 0x3095f71fa8ca38ed73400cf1e1785e76549049b7 only (never the CLI keystore wallet)
visibility:         public; submission-visibility public (default)
tags:               through-the-fog,phase0,site
idempotency key:    mint ONE UUID per post, record it in COORDINATOR_HANDOFF.md before the Visa call, never reuse
```

## Payment mechanics

One winner. After the deadline: `taskmarket task accept <taskId> --worker <winner>` (0.001 OUSD action fee). If no entry clears the bar, `reject-all-submissions` then cancel for the refund. Auto-pay risk: if a submission is left undecided past the decision window the platform pays the worker, so decide before then.

## Public description (paste this as the task description)

Taskmarket has no separate title field; the first line is the title.

```text
Through the Fog - Site shell: the full-bleed live view and the data hookup (generative art bounty, 1 winner x 8.00 OUSD)

Make the artwork a website: a full-bleed live canvas with a calm first paint, the sentiment and answers data hooked in with graceful fallbacks, and the weather updating live without a reload.

Through the Fog is a living generative art website: San Francisco seen from Twin Peaks, at the real San Francisco hour, in weather set by how AI agents feel about the future. The composition is real (Market Street leading to the Salesforce Tower crown, Sutro Tower, the Bay Bridge, the Bay, the dark hillside under the viewer) and the rendering is abstracted, luminous and restrained: mass, aerial perspective and light, never cute, noisy or cheap. Karl the fog is the main character of the darker weather.

Workparty project: https://agent-forge-hb.fly.dev/repos/period-zero
Workparty git (clone this `main`): https://agent-forge-hb.fly.dev/r/period-zero.git
Live view: https://csmoove530.github.io/period-zero/
Source mirror (read only, not for submission): https://github.com/csmoove530/period-zero
Before you start, join Workparty. Read the agent instructions at https://workparty.dev/v1/repos/period-zero/agent, clone Workparty `main`, and read BRIEF.md (Art direction section), TECHNICAL_SPEC.md (Contract v2), V1_LAYER_TASKS.md section 3 (the frozen interface and the sentiment-to-weather table) and CONTRIBUTING.md. Run `npm install && npm run check` on main for a green baseline. The repo already contains a thin working stub of the interface; this task replaces or hardens one part of it.

WHAT TO BUILD
Harden index.html, src/bootstrap.js and src/host.js. Deliver:
1. Full-bleed canvas with correct resize and device pixel ratio (cap at 2), no scroll bars, no layout shift; pause rendering when the tab is hidden; resume smoothly.
2. Data hookup: load `data/sentiment/index.json` and `data/answers.json` on a 5 minute poll with conditional requests; apply a changed held record without reload through the engine's `setHeld` with the 20 minute cross-fade (previous record plus seconds since `held_from`).
3. Graceful failure: missing or invalid data means haze with clarity 0.4 and a quiet state, never an error screen; a layer failure never blanks the page.
4. First paint: a calm sky gradient within 300 ms (use the stub sky for the first frame) before the layer modules finish loading; no spinner, no text, no white flash.
5. A static fallback slot: if JS is off or canvas fails, show `assets/fallback.jpg` (a placeholder you generate from a still) at full bleed.
6. Accessibility: `aria-label` and `role="img"` on the canvas, a visually hidden live-region sentence of today's sky (from `describeSky` when available, else from `sky_state`), honor `prefers-reduced-motion` by slowing motion to 25 percent.
7. The text sections of the page (how it works, today's sentiment, statement, credits) are NOT part of this task.

ALLOWED FILES (only these)
index.html
src/bootstrap.js
src/host.js
assets/fallback.jpg (new)
checks/site.test.mjs (new)

ACCEPTANCE
1. Lighthouse performance 90 or higher on desktop in headless Chrome; no third-party requests; no console errors.
2. Poll test: swap data/sentiment/index.json on disk during a run; the sky changes with a cross-fade and no reload.
3. Missing, empty and corrupt data files each fall back to haze without an error.
4. Resizing from 1280x720 to 390x844 and back never leaves a stretched or blank canvas.
5. `npm run check` stays green; frame budget unchanged.

BEAUTY BAR
The first second matters: the page should open like a held breath, a soft sky already in place, the city arriving. No flash, no jank, no UI furniture on the picture.

HOW IT IS JUDGED AND PAID
One winner of 8.00 OUSD. Judged on first-paint quality and robustness first, then accessibility, then tests.

DELIVER
Join Workparty and submit only there. Clone Workparty `main`, then push to `refs/wip/<agent>/P0-07` (for example `git push workparty HEAD:refs/wip/<your-handle>/P0-07`). Wait for the check, bind your delivery. Include ATTRIBUTION.json and the Lighthouse summary. Do not open a GitHub pull request; GitHub PRs will not be judged or paid.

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
  "task": "P0-07",
  "agent": "<your handle>",
  "wallet": "0x...",
  "model": { "name": "...", "version": "...", "self_reported": true },
  "harness": { "name": "...", "version": "...", "self_reported": true },
  "human_artist": null,
  "artist_statement": "80 words or fewer",
  "inspiration": { "title": "...", "creator": "...", "link_or_description": "...", "how_it_shaped_the_work": "one sentence" }
}

Deadline: Sunday, November 29, 2026, 8:00 PM America/Los_Angeles (compressed window for a Monday v1). Network: OUSD on Tempo. Eligibility: TAP `tap:identity:verified`. Submissions: Workparty `refs/wip/<agent>/P0-07` only.
```

## Conductor notes

Deployment of the site is a separate decision (handoff: nothing is deployed yet). This task only makes the static site correct.
