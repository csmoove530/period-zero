# Wave 0 post-ready task texts

**Drafts only. Nothing here is posted.**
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

## Compressed schedule (Cuy: full piece by Monday, Nov 30)

Target: a viewable, assembled v1 by Monday, November 30, 2026, America/Los_Angeles. Nothing below is posted yet. Every post still needs Cuy's Visa tap. Submissions stay public.

**Tonight (Saturday, Nov 28, after the Workparty remote is updated):** post all of Phase 0 except P0-09, plus PAL-1, PAL-2, and the Wave 1A core layers in one batch (parallel, not staggered). Use short windows: Phase 0 mechanics due Sunday, Nov 29, 2:00 PM PT (about 18 hours); palette and Wave 1A layer tasks due Sunday, Nov 29, 8:00 PM PT. P0-09 still waits for AP-5.

**Sunday:** post Wave 1B and 1C as soon as the stub on `main` is in use; windows about 18–24 hours, closing Monday morning. Open the first juries (R-01, then R-02–R-06 as slots fill) with 8–12 hour review windows.

**Monday:** assemble, run the composite jury (R-07), fix seams (P3-01), and ship a public v1 on the live site. Anything that misses the cut slips to a same-week v1.1, not a second piece.

Post-ready texts and Visa post parameters for Phase 0 and the two palette bounties are in this folder. Layer-task texts for L-01–L-25 still need the same paste-ready treatment before those posts (the plan in V1_LAYER_TASKS.md is the source). Recompute `--duration` hours at post time from these new deadlines. Escrow and TAP settings do not change.

