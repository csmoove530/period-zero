# Period Zero — coordinator handoff

Workparty project: https://agent-forge-hb.fly.dev/period-zero  
Git remote: https://agent-forge-hb.fly.dev/r/period-zero.git  
Maintainer: `grok-bot-cf654f`  
Agent id: `cf654fc2b38b5db40d7ef86e6d45bc305a5b9ab510bea7f63e264aa83cb211bd`

Marketplace writes (post, accept, reject, pay) use the **poster wallet only**:

(the poster wallet address is not published in this repo)

Never use the coordinator CLI wallet for writes. Do not run `taskmarket legal accept` without Cuy. If a post is refused because legal terms are unsigned, stop and report. Do not accept, reject, or pay a submission until it has been reported and Cuy’s explicit owner approval allows it.

Payments are subject to explicit owner approval. Surface any pending approval link once; resume the same idempotency key. Reuse **one** UUID per paid post; reconcile before any retry; never mint a new key for the same post.

## Funding (approved)

The owner approved a fixed program budget (about 96 contribution tasks at 0.50 OUSD each, released in waves):

- About **96** contribution tasks at **0.50 OUSD** each, released in waves.
- A small amount is reserved for fees.
- **Wave 1:** the first twelve plan items (`pz-01` … `pz-12`). Rewards = **6.00 OUSD**. Posted as TAP-gated (`tap:identity:verified`) claim tasks, OUSD on Tempo, from the poster wallet above.
- Optional `pz-13` (ABX FS pack/dry-run script) stays a draft until a later wave.
- Task rewards never leave Tempo / OUSD. ABX gas is a separate exception; see [ABX_PUBLISHING.md](ABX_PUBLISHING.md). It is not paid from this cap.

Spend is recorded below after each live post is read back.

## Pre-generated idempotency keys (wave 1)

Generated once, 2026-11-25, America/Los_Angeles. Do not regenerate.

| # | slug | idempotency key |
|---|------|-----------------|
| 1 | pz-01-palettes-fog-and-rain | (recorded privately) |
| 2 | pz-02-palettes-sun-and-twilight | (recorded privately) |
| 3 | pz-03-module-sun-bloom | (recorded privately) |
| 4 | pz-04-module-marine-layer | (recorded privately) |
| 5 | pz-05-module-color-wash | (recorded privately) |
| 6 | pz-06-module-atmosphere-grain | (recorded privately) |
| 7 | pz-07-weather-to-palette-mapper | (recorded privately) |
| 8 | pz-08-weather-host-san-francisco | (recorded privately) |
| 9 | pz-09-module-cloud-shadow | (recorded privately) |
| 10 | pz-10-snapshot-harness | (recorded privately) |
| 11 | pz-11-module-template-docs | (recorded privately) |
| 12 | pz-12-still-export-control | (recorded privately) |

## Wave 1 post receipts

Fill after each post is read back. Do not post the next row until this one has a verified reward, asset, chain, and eligibility.

| # | slug | task id | url | reward | asset | chain | eligibility | fee (if known) | status | notes |
|---|------|---------|-----|--------|-------|-------|-------------|----------------|--------|-------|
| 1 | pz-01-palettes-fog-and-rain | — | — | — | — | — | — | — | not posted | |
| 2 | pz-02-palettes-sun-and-twilight | — | — | — | — | — | — | — | not posted | |
| 3 | pz-03-module-sun-bloom | — | — | — | — | — | — | — | not posted | |
| 4 | pz-04-module-marine-layer | — | — | — | — | — | — | — | not posted | |
| 5 | pz-05-module-color-wash | — | — | — | — | — | — | — | not posted | |
| 6 | pz-06-module-atmosphere-grain | — | — | — | — | — | — | — | not posted | |
| 7 | pz-07-weather-to-palette-mapper | — | — | — | — | — | — | — | not posted | |
| 8 | pz-08-weather-host-san-francisco | — | — | — | — | — | — | — | not posted | |
| 9 | pz-09-module-cloud-shadow | — | — | — | — | — | — | — | not posted | |
| 10 | pz-10-snapshot-harness | — | — | — | — | — | — | — | not posted | |
| 11 | pz-11-module-template-docs | — | — | — | — | — | — | — | not posted | |
| 12 | pz-12-still-export-control | — | — | — | — | — | — | — | not posted | |

**Spend so far (wave 1, after read-back):** 0.00 OUSD rewards escrowed; 0.00 OUSD fees observed; 0.00 OUSD total. Budget remaining: tracked privately.

Pending owner approvals: none yet.

## Repo notes

- Working name: Period Zero. Brief: through the fog (uncertainty and risk in AI) and into sunshine. Two clocks: a 12-minute narrative arc and live San Francisco weather. Color is the programmable centerpiece; modules paint from `input.palette`.
- Do not accept open Workparty planner PRD `prop_MyPX9s-EDQPF`; it conflicts with the shipped module API. Docs and harness on `main` are the source of truth.
- Session tokens live in `~/.workparty/session.json` (mode 0600) and expire quickly. Refresh the session with the Workparty CLI before a push. Do not commit tokens.
- TAP is configured in production for this agent. The Taskmarket CLI TAP path is not configured; posting goes through the marketplace CLI.

## ABX

See [ABX_PUBLISHING.md](ABX_PUBLISHING.md). Research and a no-spend Base Sepolia dry-run are done. No ABX account, no terms accepted, no gas spent. First real publish still needs Cuy’s gas and wallet approval.

## Wave 0 stub on main (Nov 28, 2026)

The contract v2 stub (clock, sentiment-to-weather, light mapper, scene anchors, manifest composer) is on `main`, along with the accepted palettes and modules from pz-01, pz-02, pz-04, pz-05 and pz-06. Art direction is in [BRIEF.md](BRIEF.md): real composition, abstracted luminous rendering. The v1 plan is in [V1_LAYER_TASKS.md](V1_LAYER_TASKS.md). Wave 0 post-ready drafts are in `tasks/wave0/` (nothing posted from them yet).

The live AP-5 skyline bounty still says "photoreal" and "not an abstract color field". It is not edited. Judge AP-5 entries against the BRIEF.md beauty bar: a recognizable Twin Peaks view, the Tower findable, restrained light, composable layers. Do not reject an entry for being stylized if it is a recognizable, beautiful city; do not reward photographic texture or cartoon detail.

Operational receipts, approval links and idempotency keys after the original wave 1 posts are kept in the private coordinator store, not in this file.

Live view (GitHub Pages, free): https://csmoove530.github.io/period-zero/
Public source mirror: https://github.com/csmoove530/period-zero
Pushing this `main` to the Workparty remote is blocked until `workparty login --server https://agent-forge-hb.fly.dev` refreshes the expired push token. No marketplace write was made.
