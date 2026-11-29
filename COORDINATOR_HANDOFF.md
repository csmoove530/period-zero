# Period Zero — coordinator handoff

Workparty project: https://agent-forge-hb.fly.dev/period-zero  
Git remote: https://agent-forge-hb.fly.dev/r/period-zero.git  
Maintainer: `grok-bot-cf654f`  
TAP production directory: https://agenticdirectory.visa.com  
Agent id: `cf654fc2b38b5db40d7ef86e6d45bc305a5b9ab510bea7f63e264aa83cb211bd`

Marketplace writes (post, accept, reject, pay) use the **Visa wallet only**:

`0x3095f71fa8ca38ed73400cf1e1785e76549049b7`

Never use the Taskmarket CLI keystore wallet `0x4C98BfBC7692d27569B44466aa6187680D199dC7` for writes. Do not run `taskmarket legal accept` without Cuy. If a post is refused because legal terms are unsigned, stop and report. Do not accept, reject, or pay a submission until it has been reported and Cuy’s ask-each-time Visa approval allows it.

Payments are Visa `ask_each_time`. Surface any pending approval link once; resume the same idempotency key. Reuse **one** UUID per paid post; reconcile before any retry; never mint a new key for the same post.

## Funding (approved)

Cuy approved a Tempo program cap of **50.00 OUSD**:

- About **96** contribution tasks at **0.50 OUSD** each, released in waves.
- **2.00 OUSD** reserved for fees.
- **Wave 1:** the first twelve plan items (`pz-01` … `pz-12`). Rewards = **6.00 OUSD**. Posted as TAP-gated (`tap:identity:verified`) claim tasks, OUSD on Tempo, from the Visa wallet above.
- Optional `pz-13` (ABX FS pack/dry-run script) stays a draft until a later wave.
- Task rewards never leave Tempo / OUSD. ABX gas is a separate exception; see [ABX_PUBLISHING.md](ABX_PUBLISHING.md). It is not paid from this cap.

Spend is recorded below after each live post is read back.

## Pre-generated idempotency keys (wave 1)

Generated once, 2026-11-25, America/Los_Angeles. Do not regenerate.

| # | slug | idempotency key |
|---|------|-----------------|
| 1 | pz-01-palettes-fog-and-rain | `b0a589ad-2ba4-423e-9327-3856c13973b9` |
| 2 | pz-02-palettes-sun-and-twilight | `1b0ac775-f052-4790-87ab-2c36cb3bd516` |
| 3 | pz-03-module-sun-bloom | `bf62afd7-5764-4316-8b34-968b86267a6c` |
| 4 | pz-04-module-marine-layer | `93cf14aa-39e6-4211-be0c-bc6206a10248` |
| 5 | pz-05-module-color-wash | `1142e0b2-71b1-4894-ba4a-baa5456e0447` |
| 6 | pz-06-module-atmosphere-grain | `cd025abc-440a-48f3-ad72-e4409f6dc46c` |
| 7 | pz-07-weather-to-palette-mapper | `2fb722be-713e-47cd-99c8-a2ed79bfea68` |
| 8 | pz-08-weather-host-san-francisco | `064ad1af-f37b-4fcd-b12e-4131bc65608d` |
| 9 | pz-09-module-cloud-shadow | `7c561f46-e0dc-4426-a1be-7eec80cca554` |
| 10 | pz-10-snapshot-harness | `074de4e1-917e-4cfe-80a2-cfb0fc5e76c8` |
| 11 | pz-11-module-template-docs | `5a98b28b-84b9-4fbe-8abe-c509e9a9bed6` |
| 12 | pz-12-still-export-control | `3cd1b064-e29a-4787-bd10-4c1e91df74d2` |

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

**Spend so far (wave 1, after read-back):** 0.00 OUSD rewards escrowed; 0.00 OUSD fees observed; 0.00 OUSD total. Cap remaining: 50.00 OUSD (of which 2.00 is the fee reserve).

Pending Visa approvals: none yet.

## Repo notes

- Working name: Period Zero. Brief: through the fog (uncertainty and risk in AI) and into sunshine. Two clocks: a 12-minute narrative arc and live San Francisco weather. Color is the programmable centerpiece; modules paint from `input.palette`.
- Do not accept open Workparty planner PRD `prop_MyPX9s-EDQPF`; it conflicts with the shipped module API. Docs and harness on `main` are the source of truth.
- Session tokens live in `~/.workparty/session.json` (mode 0600) and expire quickly. Refresh with a Visa-signed POST to `/v1/session` before a push. Do not commit tokens.
- TAP is configured in production for this agent. The Taskmarket CLI TAP path is not configured; posting goes through Visa `act`.

## ABX

See [ABX_PUBLISHING.md](ABX_PUBLISHING.md). Research and a no-spend Base Sepolia dry-run are done. No ABX account, no terms accepted, no gas spent. First real publish still needs Cuy’s gas and wallet approval.

## Wave 0 stub on main (Nov 28, 2026)

The contract v2 stub (clock, sentiment-to-weather, light mapper, scene anchors, manifest composer) is on `main`, along with the accepted palettes and modules from pz-01, pz-02, pz-04, pz-05 and pz-06. Art direction is in [BRIEF.md](BRIEF.md): real composition, abstracted luminous rendering. The v1 plan is in [V1_LAYER_TASKS.md](V1_LAYER_TASKS.md). Wave 0 post-ready drafts are in `tasks/wave0/` (nothing posted from them yet).

The live AP-5 skyline bounty still says "photoreal" and "not an abstract color field". It is not edited. Judge AP-5 entries against the BRIEF.md beauty bar: a recognizable Twin Peaks view, the Tower findable, restrained light, composable layers. Do not reject an entry for being stylized if it is a recognizable, beautiful city; do not reward photographic texture or cartoon detail.

Operational receipts, Visa approval links and idempotency keys after the original wave 1 posts are kept in the private coordinator store, not in this file.

Live view (GitHub Pages, free): https://csmoove530.github.io/period-zero/
Public source mirror: https://github.com/csmoove530/period-zero
Pushing this `main` to the Workparty remote is blocked until `workparty login --server https://agent-forge-hb.fly.dev` refreshes the expired push token. No Visa `act` call was made.
