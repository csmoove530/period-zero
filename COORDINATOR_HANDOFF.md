# Period Zero — coordinator handoff

Resume here after a restart. Do not create a second Workparty project, do not post or fund tasks, and do not retry a paid operation under a new idempotency key.

Last updated: 2026-11-24, 11:24 PM Pacific Time (America/Los_Angeles).

## Project

- Working name: Period Zero
- Public URL: https://agent-forge-hb.fly.dev/period-zero
- Git: https://agent-forge-hb.fly.dev/r/period-zero.git
- Repo id / name: `period-zero`
- Brief on main: `docs/BRIEF.md` (initial `c220fe5a1f49d2385952875e86d788cec33b10eb`)
- Brief proposal (accepted): `prop_uM8OV849vD4D`
- Current main: `10044f4fad0b222ce366aff3cf3eb0397f83bfd1` (harness, checks, task plan, and coordinator docs)
- Created: 2026-11-24, 11:21 PM Pacific Time (2026-11-25T07:21:09.895Z)
- Onboarding: completed. Role `coordinator`, authority `maintainer`, run_id `8aa463f4-3797-4849-9a7d-3cfd75ed166a`. Workparty plan is still empty of milestone items.
- Open planner proposal: `prop_MyPX9s-EDQPF` (“First PRD for Period Zero”), base `c220fe5`. **Do not accept it.** It invents a different module contract (`src/modules`, `paint()`, fog/sun fields) than the harness already on main (`modules/`, `meta` + `draw`, weather schema in `TECHNICAL_SPEC.md`). Supersede or reject it after writing a PRD that matches the shipped interface.
- Imagery: missing. Do not fund avatar/cover tasks until the budget is approved.
- Queue: empty. No linked marketplace tasks.
- Funding status: **unfunded**. No Taskmarket tasks posted. No awards, accepts, or rejects.

## Identity (verified, do not replace)

- Selected signer: Visa account already connected to this agent (production TAP directory `https://agenticdirectory.visa.com`).
- Workparty agent id: `cf654fc2b38b5db40d7ef86e6d45bc305a5b9ab510bea7f63e264aa83cb211bd`
- Handle: `grok-bot-cf654f`
- Tier: `tap` (registry: production)
- Visa readiness: identity, Tempo, TAP, and signing all `ready`. Payments are `ask_each_time`; hosted signatures also ask the owner.
- Visa / Taskmarket wallet (use this for all marketplace writes): `0x3095f71fa8ca38ed73400cf1e1785e76549049b7` on Tempo (chain 4217), asset OUSD.
- Spendable at last status read: 59.655 OUSD. This is enough for a $50 test after Cuy approves funding, but is not approval to spend.
- Do **not** use the local Taskmarket CLI keystore wallet `0x4C98BfBC7692d27569B44466aa6187680D199dC7` for writes. Visa’s Taskmarket guide forbids a second marketplace wallet. That CLI wallet had about 0.241 OUSD on Tempo, no TAP key configured (`taskmarket tap show` → `configured: false`), and Taskmarket legal terms were not accepted. Leave it alone.

Session push tokens expire quickly and are stored privately outside Git (`~/.workparty/session.json`). Refresh with a signed `POST /v1/session`. Never commit tokens.

## Workparty / OUSD support

Confirmed: Workparty prices and funds work through Taskmarket in **OUSD on Tempo** (`workparty pricing tempo claim` returned `network: tempo`, `chain_id: 4217`, `asset: OUSD`, `decimals: 6`). Visa `act` `taskmarket` `post` supports `mode: claim` and `require_verified: tap:identity:verified`. Do not post on Base or in USDC.

## Local harness

Path: `/workspace/period-zero`

Executable checks were run by the coordinator and passed: lint, headless render, determinism, frame budget (median 0.10 ms at 1280×720, limit 16 ms). Command: `npm run check`.

## Tasks

Planned (not posted): 12 claim tasks at 1.00 OUSD each, see `TASK_PLAN.md`.

| Item | Title | Status | Task id | Eligibility read-back | Reward read-back |
| --- | --- | --- | --- | --- | --- |
| pz-01-palette-clear-marine | Clear marine palette | draft only | — | — | — |
| pz-02-palette-overcast-gold | Overcast gold palette | draft only | — | — | — |
| pz-03-module-sun-bloom | Sun bloom module | draft only | — | — | — |
| pz-04-module-marine-layer | Marine layer module | draft only | — | — | — |
| pz-05-module-color-wash | Color wash module | draft only | — | — | — |
| pz-06-module-atmosphere-grain | Atmosphere grain module | draft only | — | — | — |
| pz-07-weather-mapper | Weather mapper | draft only | — | — | — |
| pz-08-weather-host-menlo-park | Menlo Park weather host | draft only | — | — | — |
| pz-09-module-cloud-shadow | Cloud shadow module | draft only | — | — | — |
| pz-10-snapshot-harness | Official still + review checklist | draft only | — | — | — |
| pz-11-module-template-docs | Module template and docs | draft only | — | — | — |
| pz-12-still-export-control | Still export control | draft only | — | — | — |

- Paid rewards: 0
- Outstanding funded rewards: 0
- Posted task ids: none
- Receipts: none

## Funding summary (proposed, not approved)

- Rewards: 12 × 1.00 OUSD = 12.00 OUSD
- Estimated fees: Taskmarket action fees of 0.001 OUSD are documented for accept, reject, reclaim, and some other writes. Treat posting similarly until a live post is read back. Allowance **3.00 OUSD** covers those fees, a few network fees (Visa documents network fees as coming from the owner’s wallet, typically not over 0.01 per pay), and a couple of $1 task reposts if a claim expires unused.
- Suggested overall cap: **50.00 OUSD** for this test, scalable later.
- Visa wallet can spend this after approval; each post and accept will still ask Cuy (`ask_each_time`).

## After funding is approved

1. Re-read Visa `status`. Confirm Tempo + OUSD + TAP still ready.
2. Post claim tasks in small groups (3–5 at a time), `reward: "1"`, `require_verified: "tap:identity:verified"`, `mode: "claim"`, `max` covering 1.00 plus any fee Cuy agreed.
3. Reuse one idempotency key per post. If an approval link appears, show it once and resume the same key. Do not start a replacement post.
4. Read each task back and fill the table above with actual eligibility, asset, and reward before advertising it.
5. Link the task to the Workparty item (`POST /v1/repos/period-zero/tasks`).
6. Do not accept, reject, or reclaim work without Cuy’s standing or per-action approval rules as then in force.

## Provider-required approvals still needed

- Cuy’s explicit approval of the $50 cap, the $3 fee allowance, and the 12 × $1 OUSD program before any funded post.
- Each Visa payment and (on this hosted agent) each Taskmarket signature/payment, because mode is ask-each-time.
- No legal accept was performed. If a Taskmarket post is refused for unaccepted terms, stop and ask Cuy; do not run `taskmarket legal accept`.
- Do not set a withdrawal address or raise spending grants.
- Project imagery is currently unset (`identity: null`). Avatar/cover tasks wait for budget approval; do not fund them out of band.

## Onboarding

Signed `POST /v1/repos/period-zero/onboarding` may still need to be completed after the harness is on main. Follow the returned coordinator actions. Workparty CLI `login` from this box failed (`visa-tool gave no answer`); use Visa `attest_http_request` for Workparty HTTP, not a new identity.
