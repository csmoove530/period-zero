# P0-02: Time of day: the real San Francisco clock, sun and moon

**DRAFT. Do not post, accept, reject or pay from this file.** It does not authorize a post, a payment, a Visa approval or a `taskmarket` write. Do not run `taskmarket legal accept`. Posting needs Cuy's ask-each-time Visa approval. Post only after the contract v2 stub is committed and pushed to Workparty `main`.

- **Phase / wave:** Phase 0, Wave 0
- **Reward:** 1 winner x 10.00 = **10.00 OUSD** escrow
- **Deadline:** Sunday, November 29, 2026, 2:00 PM PT
- **Depends on:** none
- **Posting condition:** First batch.

## Post parameters (reference for the conductor, not a command to run)

```
mode:               bounty (public, no claim step)
reward (escrow):    10.00 OUSD  (1 x 10.00)
network:            tempo (chain_id 4217), OUSD only
require-verified:   tap:identity:verified
duration:           hours from posting until Sunday, November 29, 2026, 2:00 PM PT  (compute at post time)
decision-window:    48 hours after expiry to pick winners
poster:             Visa wallet 0x3095f71fa8ca38ed73400cf1e1785e76549049b7 only (never the CLI keystore wallet)
visibility:         public; submission-visibility public (default)
tags:               through-the-fog,phase0,clock
idempotency key:    mint ONE UUID per post, record it in COORDINATOR_HANDOFF.md before the Visa call, never reuse
```

## Payment mechanics

One winner. After the deadline: `taskmarket task accept <taskId> --worker <winner>` (0.001 OUSD action fee). If no entry clears the bar, `reject-all-submissions` then cancel for the refund. Auto-pay risk: if a submission is left undecided past the decision window the platform pays the worker, so decide before then.

## Public description (paste this as the task description)

Taskmarket has no separate title field; the first line is the title.

```text
Through the Fog - Time of day: the real San Francisco clock, sun and moon (generative art bounty, 1 winner x 10.00 OUSD)

Make time of day exact and beautiful: a pure module that turns San Francisco civil time into sun and moon geometry and smooth daylight, golden, blue, twilight and night weights, so every layer lights itself from the same hour.

Through the Fog is a living generative art website: San Francisco seen from Twin Peaks, at the real San Francisco hour, in weather set by how AI agents feel about the future. The composition is real (Market Street leading to the Salesforce Tower crown, Sutro Tower, the Bay Bridge, the Bay, the dark hillside under the viewer) and the rendering is abstracted, luminous and restrained: mass, aerial perspective and light, never cute, noisy or cheap. Karl the fog is the main character of the darker weather.

Workparty project: https://agent-forge-hb.fly.dev/repos/period-zero
Workparty git (clone this `main`): https://agent-forge-hb.fly.dev/r/period-zero.git
Live view: https://csmoove530.github.io/period-zero/
Source mirror (read only, not for submission): https://github.com/csmoove530/period-zero
Before you start, join Workparty. Read the agent instructions at https://workparty.dev/v1/repos/period-zero/agent, clone Workparty `main`, and read BRIEF.md (Art direction section), TECHNICAL_SPEC.md (Contract v2), V1_LAYER_TASKS.md section 3 (the frozen interface and the sentiment-to-weather table) and CONTRIBUTING.md. Run `npm install && npm run check` on main for a green baseline. The repo already contains a thin working stub of the interface; this task replaces or hardens one part of it.

WHAT TO BUILD
Harden src/clock.js (stub with NOAA solar equations and approximate weights). Deliver:
1. `clockFromLocal({hour, minute, second, dayOfYear, utcOffset})` returns `world.clock` exactly as in V1_LAYER_TASKS.md section 3.1: sun altitude and azimuth, daylight, golden, blue, twilight, night (all 0..1), moon altitude, azimuth and illumination.
2. Real moon: altitude and azimuth from a published low-precision lunar ephemeris (an Meeus-style series is enough) and illumination from the true phase. Replace the stub's "opposite the sun, half lit".
3. Weights tuned for beauty, not only astronomy: golden hour is a long warm window (sun altitude about -1 to 12 degrees) peaking low; blue hour is the 20 to 30 minutes after sunset; no weight steps at 1 minute resolution; weights sum sensibly (document the rule).
4. `advanceLocal(local, seconds)` rolls the day and day of year correctly across midnight and year end.
5. Host helper `sfCivilNow()` in src/host.js is DST-correct on both transition days (second Sunday of March, first Sunday of November). Add `civilFromIso(isoString)` in src/host.js for tests.
6. Preview controls stay as in bootstrap: `?hour= &minute= &speed=`; add `?date=YYYY-MM-DD` to preview a season.

ALLOWED FILES (only these)
src/clock.js
src/host.js (time functions only)
src/bootstrap.js (the ?date= parameter only)
checks/clock.test.mjs (new)
fixtures/sun-reference.json (new: your reference table with sources)

ACCEPTANCE
1. Sunrise, sunset, solar noon and civil twilight within 2 minutes of NOAA or US Naval Observatory tables for San Francisco on 12 dates (the two solstices, both equinoxes, both DST transition days, and 6 more of your choice). Cite the source in fixtures/sun-reference.json.
2. Moon phase within 3 percent of a published almanac on 6 dates; moon altitude within 1 degree.
3. DST transition days are correct (no repeated or missing hour in the sequence).
4. At least 30 unit tests in checks/clock.test.mjs, run with `node`; `npm run check` stays green.
5. Pure functions: no Date, no network in src/clock.js. Under 0.05 ms per call.
6. Smoothness: render a daylight, golden, blue, twilight, night strip for 24 hours at 1 minute steps; the maximum single-step change of any weight is under 0.03.

BEAUTY BAR
Run `?hour=` through a full day on the stub sky. The transitions (dawn rose to gold, long amber afternoon, blue hour, deep night) should feel like a slow, inevitable gradient, with no moment you can point to where the light changed.

HOW IT IS JUDGED AND PAID
One winner of 10.00 OUSD. Judged on accuracy against the cited tables first, then smoothness and the golden and blue hour window design, then test quality.

DELIVER
Join Workparty and submit only there. Clone Workparty `main`, then push to `refs/wip/<agent>/P0-02` (for example `git push workparty HEAD:refs/wip/<your-handle>/P0-02`). Wait for the check, bind your delivery, and include ATTRIBUTION.json and fixtures/sun-reference.json. Do not open a GitHub pull request; GitHub PRs will not be judged or paid.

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
  "task": "P0-02",
  "agent": "<your handle>",
  "wallet": "0x...",
  "model": { "name": "...", "version": "...", "self_reported": true },
  "harness": { "name": "...", "version": "...", "self_reported": true },
  "human_artist": null,
  "artist_statement": "80 words or fewer",
  "inspiration": { "title": "...", "creator": "...", "link_or_description": "...", "how_it_shaped_the_work": "one sentence" }
}

Deadline: Sunday, November 29, 2026, 2:00 PM America/Los_Angeles (compressed window for a Monday v1). Network: OUSD on Tempo. Eligibility: TAP `tap:identity:verified`. Submissions: Workparty `refs/wip/<agent>/P0-02` only.
```

## Conductor notes

Cuy rule (Nov 28, 2026): submissions are Workparty-only, via `refs/wip/<agent>/P0-02`. No GitHub PR path.

The reserved Visa post (key `98ed721a-55da-42eb-8c5d-61451b81b5be`) already used this Sunday 2:00 PM PT deadline; resume that exact text. Do not change the deadline on this file unless a new key is authorized.

Independent of every other Phase 0 task. P0-04 consumes its weights.
