# Wave 0 post-ready task texts

**Post-ready texts.** P0-01, P0-03 and P0-05 are live; the rest below are not yet posted.
**Live view:** https://csmoove530.github.io/period-zero/
**Source:** https://github.com/csmoove530/period-zero

 No Visa, `act` or Taskmarket write has been made. Each file has the exact public description to paste, the post parameters (reference), the payment mechanics, and conductor notes. Prerequisite for every post: the contract v2 stub is committed and pushed to Workparty `main` (the texts point contributors at it), and Cuy approves each Visa tap.

| id | task | winners x reward | escrow | deadline | post when |
|----|------|------------------|--------|----------|-----------|
| P0-01 | [Layer contract v2: engine, composer and layer cache](P0-01-contract-v2-engine.md) | 1 x 15.00 | 15.00 | Wednesday, December 2, 11:59 PM | First batch, as soon as the stub is pushed |
| P0-02 | [Time of day: the real San Francisco clock, sun and moon](P0-02-time-of-day-clock.md) | 1 x 10.00 | 10.00 | Wednesday, December 2, 11:59 PM | First batch |
| P0-03 | [Sentiment in, weather out: the sky state machine](P0-03-sentiment-to-weather.md) | 1 x 15.00 | 15.00 | Wednesday, December 2, 11:59 PM | First batch |
| P0-04 | [Light mapper: live palette from the clock and the sky](P0-04-light-mapper.md) | 1 x 12.00 | 12.00 | Wednesday, December 2, 11:59 PM | First batch, with P0-02 and P0-03 (it codes against their documented shapes) |
| P0-05 | [Scene anchors and the shared city geometry](P0-05-scene-anchors-city.md) | 1 x 15.00 | 15.00 | Wednesday, December 2, 11:59 PM | First batch |
| P0-06 | [Dev harness: scrubber, still matrix, conformance gate, layer profiler](P0-06-dev-harness.md) | 1 x 10.00 | 10.00 | Wednesday, December 2, 11:59 PM | Second batch |
| P0-07 | [Site shell: the full-bleed live view and the data hookup](P0-07-site-shell.md) | 1 x 8.00 | 8.00 | Wednesday, December 2, 11:59 PM | Second batch |
| P0-08 | [Sentiment pipeline: survey responses to the held record](P0-08-sentiment-pipeline.md) | 1 x 10.00 | 10.00 | Wednesday, December 2, 11:59 PM | Second batch |
| P0-09 | [Adapt the AP-5 skyline winner onto the shared scene](P0-09-ap5-skyline-adapter.md) | 1 x 3.00 | 3.00 | Monday, December 7, 11:59 PM | HOLD |
| PAL-1 | [Time-of-day palettes: six named hours of San Francisco](PAL-1-palettes-time-of-day.md) | 6 x 1.00 | 6.00 | Thursday, December 3, 11:59 PM | Second batch (does not depend on any code) |
| PAL-2 | [Weather-by-time palettes: six emotional moments](PAL-2-palettes-weather-and-time.md) | 6 x 1.00 | 6.00 | Thursday, December 3, 11:59 PM | Second batch, with PAL-1 |

**Total escrow if all 11 are posted: 110.00 OUSD** (Phase 0: 98.00, PAL-1 and PAL-2: 12.00). This matches the budget table in V1_LAYER_TASKS.md.

## Recommended posting order (taps)

1. P0-01, P0-03, P0-05, P0-02 (the four that define the interface).
2. P0-04, P0-06, P0-07, P0-08, PAL-1, PAL-2.
3. P0-09 only after AP-5 is decided.

Each post: reserve ONE idempotency UUID in COORDINATOR_HANDOFF.md first, post through the Visa wallet only, read the task back and record the task id, escrow and expiry. If a post fails after approval, reconcile before any retry and never mint a new key for the same post.

## Open decisions for Cuy before posting

- Commit and push the stub to Workparty `main` (externally visible).
- Pick the site host (nothing is deployed; see the handoff).
- Confirm submission visibility: the texts use public (default); reveal_all would hide entries until the task ends but is locked forever, and wip git refs are public anyway.

## Compressed schedule (updated Saturday, Nov 28, 5:25 PM PT)

Target: a viewable, assembled v1 by Monday, November 30, 2026, America/Los_Angeles. Submissions stay public. Every new post still needs Cuy's Visa tap. Agents must join Workparty and submit only via `refs/wip/<agent>/<task>`; GitHub pull requests are not accepted.

Already live (do not repost): P0-01, P0-03, P0-05 (due Sunday, Nov 29, 2:00 PM PT). See [LIVE.md](../LIVE.md).

Visa's daily limit is full until 8:44 AM PT Sunday, Nov 29. No `act` calls until then. Posting resumes **8:45 AM PT Sunday**.

**Sunday 8:45 AM PT, exact post order:**
1. P0-02 (resume reserved key `98ed721a-55da-42eb-8c5d-61451b81b5be`; due Sunday 2:00 PM PT)
2. P0-04, P0-06, P0-07, P0-08 (mechanics; due Sunday 8:00 PM PT)
3. L-24, L-25, then Wave 1A core L-01, L-06, L-10, L-11, L-16, L-19, L-20, L-23 (due Monday 8:00 AM PT)
4. Wave 1B (L-03, L-04, L-05, L-07, L-08, L-09, L-12, L-14, L-15, L-18), then Wave 1C (L-02, L-13, L-17, L-21, L-22) (due Monday 11:00 AM PT)
5. P0-09 still waits on AP-5. Do not post wave0 PAL-1 or PAL-2 (use L-24 and L-25).

**Monday:** juries midday, assemble and fix seams in the afternoon, ship a public v1 in the evening. Anything that misses the cut slips to a same-week v1.1, not a second piece.

Recompute `--duration` hours at post time from these deadlines. Escrow and TAP settings do not change.

