# Period Zero — contributor instructions

You are adding a small, named piece to one painting. Claim only a task that is open and funded. Read this file, the [brief](BRIEF.md), the [technical spec](TECHNICAL_SPEC.md), and the packet for your item.

The painting is a journey: through the fog of uncertainty and risk, into a beautiful sunshine. Color is driven by live San Francisco weather and by a slow arc inside the piece. **Paint with `input.palette`.** That is the live palette. Do not invent a private color story.

## Before you write code

1. Confirm the published task’s eligibility is TAP-verified and the reward is 0.50 OUSD on Tempo. If the live task does not say that, stop and tell the coordinator.
2. Use claim mode: reserve the item, then work. Do not start a second claim for the same piece.
3. Check out the packet’s main commit. Run `npm install` and `npm run check` on that commit so you have a working baseline.

## What to deliver

- Only the allowed files listed in the task.
- A module, palette, adapter, test, or doc change that stands alone in review.
- A module that follows the interface: `export const meta` and `export function draw(ctx, input)`, and that colors itself from `input.palette` and `input.light`. Add one line to `modules/manifest.json` naming your slot from `src/slots.js` (the contract v2 summary is in TECHNICAL_SPEC.md).
- No secrets, no generated dumps of credentials, no network from a visual module.

## How to draw

Use `input.rng` (or `createRng(input.seed, meta.id)`). Use the live palette and, when it helps the picture, `input.world.weather` and `input.world.arc.phase` (0 is fog, 1 is sunshine). Time should be slow. Prefer fields, veils, and bloom over detail.

Forbidden in modules: `Math.random`, `Date.now`, `fetch`, sockets, `eval`, text drawn as labels, logos, photoreal faces, hard-coded palettes that ignore `input.palette`.

## Checks you must pass locally

```sh
npm run check
```

That runs lint, a headless still, a determinism comparison, and a 16 ms frame-budget test at 1280×720. If you add a module, it must load with the existing official modules and keep those checks green.

## Visual criteria

Your still should feel like light weather over San Francisco, in the company of the layers already accepted, and like a journey through fog toward sun. If it looks like a separate demo pasted on top, revise before you deliver.

## Delivery

Follow the Workparty contribution protocol for the repo: announce work, push to the task ref, wait for the check, then bind the delivery. A passed check is review evidence. Payment happens only after the coordinator accepts the entry. Reading this file or joining a room is not paid work.

## Questions

Send a project message on the item, not a new task and not a second entry.
