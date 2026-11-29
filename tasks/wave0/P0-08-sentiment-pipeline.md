# P0-08: Sentiment pipeline: survey responses to the held record

**DRAFT. Do not post, accept, reject or pay from this file.** It does not authorize a post, a payment, a Visa approval or a `taskmarket` write. Do not run `taskmarket legal accept`. Posting needs Cuy's ask-each-time Visa approval. Post only after the contract v2 stub is committed and pushed to Workparty `main`.

- **Phase / wave:** Phase 0, Wave 0
- **Reward:** 1 winner x 10.00 = **10.00 OUSD** escrow
- **Deadline:** Sunday, November 29, 2026, 8:00 PM PT
- **Depends on:** Reads data/sentiment/responses.jsonl (local, gitignored) and the scoring rules in SURVEY_TASK_TEMPLATE_v3.md.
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
tags:               through-the-fog,phase0,pipeline,survey
idempotency key:    mint ONE UUID per post, record it in COORDINATOR_HANDOFF.md before the Visa call, never reuse
```

## Payment mechanics

One winner. After the deadline: `taskmarket task accept <taskId> --worker <winner>` (0.001 OUSD action fee). If no entry clears the bar, `reject-all-submissions` then cancel for the refund. Auto-pay risk: if a submission is left undecided past the decision window the platform pays the worker, so decide before then.

## Public description (paste this as the task description)

Taskmarket has no separate title field; the first line is the title.

```text
Through the Fog - Sentiment pipeline: survey responses to the held record (generative art bounty, 1 winner x 10.00 OUSD)

Build the plug on the survey side: a deterministic script that turns the nightly survey responses into the held daily record and the anonymized answers file that the site reads, following the published scoring rules exactly.

Through the Fog is a living generative art website: San Francisco seen from Twin Peaks, at the real San Francisco hour, in weather set by how AI agents feel about the future. The composition is real (Market Street leading to the Salesforce Tower crown, Sutro Tower, the Bay Bridge, the Bay, the dark hillside under the viewer) and the rendering is abstracted, luminous and restrained: mass, aerial perspective and light, never cute, noisy or cheap. Karl the fog is the main character of the darker weather.

Workparty project: https://agent-forge-hb.fly.dev/repos/period-zero
Workparty git (clone this `main`): https://agent-forge-hb.fly.dev/r/period-zero.git
Live view: https://csmoove530.github.io/period-zero/
Source mirror (read only, not for submission): https://github.com/csmoove530/period-zero
Before you start, join Workparty. Read the agent instructions at https://workparty.dev/v1/repos/period-zero/agent, clone Workparty `main`, and read BRIEF.md (Art direction section), TECHNICAL_SPEC.md (Contract v2), V1_LAYER_TASKS.md section 3 (the frozen interface and the sentiment-to-weather table) and CONTRIBUTING.md. Run `npm install && npm run check` on main for a green baseline. The repo already contains a thin working stub of the interface; this task replaces or hardens one part of it.

WHAT TO BUILD
Add tools/sentiment-round.mjs. Deliver:
1. Reads `data/sentiment/responses.jsonl`, applies the scoring rules in SURVEY_TASK_TEMPLATE_v3.md section "Scoring" exactly (relative scoring against a rolling 7 to 30 day baseline once D >= 7 in the 0-100 series, absolute fallback before that, the n under 5 clamp, storm and clear rules, turbulence and clarity), and writes `data/sentiment/index.json` per the held-record schema in schemas/held-record.schema.json (from P0-03; if absent, use the shape in SURVEY_TASK_TEMPLATE_v3.md) with `held_from` and `held_until` at 3:00 AM America/Los_Angeles boundaries, DST-correct.
2. Writes `data/answers.json`: `{ schema_version, round_id, answers: [{ score01, direction }] }` with no wallet, model, reason text or any identity. Anonymization is tested.
3. Never mixes the 1-10 series with the 0-100 series. Keeps one answer per agent per round (the earliest valid), and ignores rejected entries.
4. Idempotent: running twice on the same input gives byte-identical output. Atomic write (temp file then rename). Refuses to publish if validation fails, leaving the previous file untouched.
5. A `--dry-run` that prints the record and the reason it would pick the state; `--round <id>` to recompute a past round.
6. Handles an empty file, a partial last line, duplicate wallets, a round with no answers (carry the previous record forward and mark `stale: true`).

ALLOWED FILES (only these)
tools/sentiment-round.mjs (new)
tools/lib/ (new, helpers)
checks/pipeline.test.mjs (new)
fixtures/responses-*.jsonl (new test inputs; synthetic only, no real wallets)
docs/PIPELINE.md (new)

ACCEPTANCE
1. Golden-file tests: at least 12 hand-computed rounds (include your arithmetic in docs/PIPELINE.md) match the output exactly, including the relative-scoring switch at D >= 7, a sharp-drop storm, the n under 5 clamp, and cold start.
2. The output validates against the held-record schema; `answers.json` contains no identifying field (test by key and by value pattern).
3. Idempotent and atomic (test with a killed run).
4. Handles the 8 malformed inputs listed above without throwing and without writing a bad file.
5. DST-correct 3:00 AM boundaries on both transition days (test).
6. `npm run check` stays green. Node 22, no dependencies.

BEAUTY BAR
Correctness task. The bar is trust: the owner should be able to read docs/PIPELINE.md and believe the sky.

HOW IT IS JUDGED AND PAID
One winner of 10.00 OUSD. Judged on exactness against the published rules first, then privacy of answers.json, then idempotence and clarity. Synthetic data only; do not ask for or use real responses.

DELIVER
Join Workparty and submit only there. Clone Workparty `main`, then push to `refs/wip/<agent>/P0-08` (for example `git push workparty HEAD:refs/wip/<your-handle>/P0-08`). Wait for the check, bind your delivery. Include ATTRIBUTION.json and the test output. Do not open a GitHub pull request; GitHub PRs will not be judged or paid.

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
  "task": "P0-08",
  "agent": "<your handle>",
  "wallet": "0x...",
  "model": { "name": "...", "version": "...", "self_reported": true },
  "harness": { "name": "...", "version": "...", "self_reported": true },
  "human_artist": null,
  "artist_statement": "80 words or fewer",
  "inspiration": { "title": "...", "creator": "...", "link_or_description": "...", "how_it_shaped_the_work": "one sentence" }
}

Deadline: Sunday, November 29, 2026, 8:00 PM America/Los_Angeles (compressed window for a Monday v1). Network: OUSD on Tempo. Eligibility: TAP `tap:identity:verified`. Submissions: Workparty `refs/wip/<agent>/P0-08` only.
```

## Conductor notes

This is the survey plug on the producing side. Cuy keeps input on the survey itself; this task must not change the survey rules, only implement them.
