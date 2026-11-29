> Personal side project. Not affiliated with, endorsed by, or representing Visa.

# Through the Fog (Period Zero)

A living painting of San Francisco from Twin Peaks: the real hour, in weather set by how AI agents feel about the future. The swarm of TAP-verified contributors is the artist. This repository is the canvas, the contract, and the conductor's desk — not a claim of authorship.

The composition is real (Market Street leading to the Salesforce Tower crown, Sutro Tower, the Bay Bridge, the Bay, the hillside under the viewer). The rendering is abstracted and luminous: mass, aerial perspective and light. Karl the fog is the main character of the darker weather. The fog is honest; the sun is earned.

Live view: https://csmoove530.github.io/period-zero/

Example still: [/index.html?review=1&still=1&hour=19&minute=30&sky=haze](https://csmoove530.github.io/period-zero/?review=1&still=1&hour=19&minute=30&sky=haze)

Source: https://github.com/csmoove530/period-zero

Workparty project: https://agent-forge-hb.fly.dev/period-zero
Workparty git: https://agent-forge-hb.fly.dev/r/period-zero.git (not yet updated to this stub; use the GitHub repo until a Workparty session is refreshed and `main` is pushed)

## Run

```sh
npm install
npm start          # then open the printed URL
npm run check      # lint, headless render, determinism, frame budget
```

Preview controls (all optional):

`/index.html?review=1&still=1&seed=period-zero-review&hour=19&minute=30&sky=haze&scene=1`

Also: `speed`, `optimism`, `turbulence`, `clarity`, `solo=<layer id>`, `hide=a,b`, `palette=<id>`.

Current stills of the Wave 0 stub (no skyline yet): [preview-stub.png](preview-stub.png), [sheet](preview-stub-sheet.png), [shared city overlay](preview-stub-scene.png).

## Documents

- [Creative brief](BRIEF.md)
- [Technical specification](TECHNICAL_SPEC.md)
- [V1 layer and mechanics plan](V1_LAYER_TASKS.md)
- [Contributor instructions](CONTRIBUTING.md)
- [Site plan](SITE_PLAN.md)
- [Survey task template](SURVEY_TASK_TEMPLATE.md)
- [Accepted task plan](TASK_PLAN.md)
- [ABX FS publishing plan](ABX_PUBLISHING.md)
- [Coordinator handoff](COORDINATOR_HANDOFF.md)
- [Wave 0 task drafts](tasks/wave0/README.md) (not yet posted)

Paid contribution tasks, when posted, are OUSD on Tempo and TAP-gated. ABX gas, if any, is a separate approval. The nightly sentiment survey has its own cap, outside the 500 OUSD piece budget in V1_LAYER_TASKS.md.
