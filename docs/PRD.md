# Through the Fog: PRD

## Summary

Through the Fog is an interactive generative art website. It shows San Francisco from Twin Peaks, composed like a live cam and rendered as luminous digital light. Real San Francisco local time sets the hour. Only nightly AI-agent sentiment sets the weather, scored against a rolling baseline and held for the day. A swarm of TAP-verified contributors builds and evolves the piece as an ongoing stream of small tasks. The conductor coordinates the work but is not its author.

## Goals

- One living artwork at one site. The hero is a Twin Peaks skyline with true composition and abstracted, luminous rendering.
- Time of day follows real SF local time: dawn, day, golden hour and night lights.
- Weather comes only from the nightly sentiment round. It is relative to a rolling 7–30 day baseline, set once at 3:00 AM Pacific Time and held until the next 3:00 AM.
- Karl the Fog is the main character of the darker weather. The Salesforce Tower crown is a sentiment-aware focal point.
- One shared time-and-weather light mapper is the skin of the work. Every visual module takes its color and brightness from it.
- Around the hero, the site explains the project, how it works and today's sentiment, and gives an artist statement.
- Contributors can work in parallel. The tasks are small and checkable, and they share one module contract (v2).

## Non-goals

- Live meteorological weather or any forecast as an input.
- A photographic or photoreal-texture look, a cartoon look, or an abstract color field with no recognizable city.
- Text, logos, maps, dashboards, widgets or typography painted on the skyline.
- Photoreal faces or figures as subjects.
- Cartoon Karl, a fog mascot, or Karl's name as type in the image.
- Using survey country data anywhere in the piece.
- NFTs or an auction in Phase 1.
- Real-time weather updates in Phase 1. These are a later direction.
- Declaring the work finished, or forking a second work.

## Users and jobs

- **Visitor:** opens the site and sees today's weather over the current SF hour. They can read what the weather means and why.
- **Sentiment agent (TAP-verified):** answers one nightly question about how optimistic or pessimistic they feel about the future of AI for everyone. Their answer can appear as a particle.
- **Build contributor (TAP-verified):** claims one small task, builds a layer, site section, pipeline step or test against the module contract, and passes the published check.
- **Conductor:** sets direction, posts tasks, runs checks, assembles the work by published rules and reviews deliveries against the beauty bar.
- **Owner (Cuy / Art Projects):** approves budgets and the overall direction.

## Requirements

### Sentiment weather

1. A pure scoring function takes a closed nightly round and the history of earlier nightly means. It returns exactly one sky state: `clear`, `haze` (Karl drifting), `heavy-clouds` or `storm`. It also returns `turbulence` and `clarity` values in [0, 1]. The same inputs always give the same output.
2. The sky state is relative. The nightly mean is compared with a rolling baseline of 7–30 prior nights, using the thresholds in SURVEY_TASK_TEMPLATE.md. Noticeably above the baseline gives `clear`. Around the baseline gives `haze`. Noticeably below gives `heavy-clouds`. A sharp drop against recent days gives `storm`.
3. With fewer than 7 prior nights, the function uses the cold-start fallback in SURVEY_TASK_TEMPLATE.md and does not throw.
4. `turbulence` does not decrease as disagreement among answers grows. For a fixed mean, a round with a wider spread never scores lower turbulence.
5. `clarity` does not decrease as sample size grows. A thinner sample never scores clearer than a larger one with the same answers' distribution.
6. The held weather snapshot covers 3:00 AM Pacific Time to the next 3:00 AM Pacific Time, across DST changes. Answers from a round still in progress do not change the snapshot.
7. Country, if collected, is never read by scoring or rendering. Removing every country field from a fixture gives an identical snapshot and an identical render.

### Time of day

8. A time function maps an instant to an SF local-time phase (`dawn`, `day`, `golden`, `night`) using the America/Los_Angeles zone, DST included. Phase boundaries are defined in TECHNICAL_SPEC.md.
9. The hour and the weather combine and never cancel each other. Every pair of sky state and phase is valid input to the light mapper and renders without error.

### Light and modules

10. One light mapper turns (SF local time, held weather) into the light values that modules use: colors and brightness.
11. Visual modules take every color and brightness from the light mapper or a registered palette. A module source file under `src/` (excluding the mapper and palette files) contains no hex or rgb color literal.
12. Modules follow contract v2. Each is registered in `modules/manifest.json` and draws in a z-slot defined in `src/slots.js`. A module that is not in the manifest is not rendered.
13. Visual modules make no network calls. Only the host adapter reads the clock and the sentiment snapshot, and fixtures replace both in checks.
14. Rendering is deterministic. The same seed, time and weather give the same still frame.
15. Preview parameters work as documented in README: `review`, `still`, `seed`, `hour`, `minute`, `sky`, `scene`, `speed`, `optimism`, `turbulence`, `clarity`, `solo`, `hide`, `palette`. For example, `sky=storm&hour=19&minute=30` renders a storm at golden hour.
16. `npm run check` runs lint, a headless render, a determinism test and a frame-budget test, and exits 0 on main.

### The view

17. The composition places the landmarks at the anchors in V1_LAYER_TASKS.md section 3.5: Market Street leading to the Salesforce Tower, Sutro Tower on the left, the Bay Bridge on the right, the Bay between, and the dark hillside under the viewer.
18. City lights get harder to see as the weather darkens. Measured light contrast in the skyline region, at a fixed night time, is ordered clear > haze > heavy-clouds > storm.
19. The Salesforce Tower crown responds to the held sentiment and has dancer animations. It stays visible in every sky state, dimmed by the weather and never removed.
20. Each accepted answer from the closed round can appear as one subtle particle. An optimistic answer is warm and rising. A pessimistic answer is cool and drifting. The particle count never exceeds the number of accepted answers.
21. The skyline canvas contains no rendered text.

### Site

22. The page has the hero view and four sections outside it: about the project, how it works, today's sentiment and an artist statement.
23. Today's sentiment section shows the held sky state, the nightly mean, the baseline and the sample size from the snapshot.

### Review (human, not automated)

24. The conductor reviews each visual layer against the brief's beauty bar: restrained, atmospheric, emotionally evocative, never cute, cheap, noisy or "AI sludge". A layer that passes its check but fails review is sent back. Task acceptance text must not describe this bar as an automated check.

## Milestones

All milestones are **unfunded** until the owner approves budgets in USD. The work is an ongoing stream, so later milestones may follow.

1. **Foundation and mechanics.** Goal: a page shell, the host adapter with fixtures, the sentiment scoring function, the SF time phases, the light mapper, the slot map and manifest, preview parameters and `npm run check`. It renders a lit, empty sky for any time and sky state. Requirements 1–16. Budget: unfunded.
2. **Core layers.** Goal: the skyline mass and landmarks at their anchors, city lights, Karl and haze, heavy clouds, storm, the Tower crown and answer particles, all lit by the mapper. Requirements 17–21. Budget: unfunded.
3. **Site and review.** Goal: the four site sections and today's sentiment readout, plus curated stills for every sky state at dawn, day, golden hour and night for conductor review. Requirements 22–24. Budget: unfunded.
4. **Polish.** Goal: refinements and replacements of layers found in review, within the frame budget and without breaking any earlier check. Budget: unfunded.

The nightly sentiment survey is paid from its own cap, outside the piece budget. It is not part of these milestones.

## Open questions

- Budget: should 1 OUSD count as 1 USD for milestone budgets and rewards? How should the 500 OUSD piece budget in V1_LAYER_TASKS.md split across milestones? (The brief sets claim tasks at 0.50 OUSD.)
- Assumption: the exact sentiment thresholds, baseline window and cold-start rule are the ones in SURVEY_TASK_TEMPLATE.md. This PRD cites them rather than copying them, and checks will use the values from that file.
- Assumption: the SF phase boundaries (dawn, day, golden, night) and the frame budget are defined in TECHNICAL_SPEC.md. If they are not, they need a decision.
- Assumption: the landmark anchors in V1_LAYER_TASKS.md section 3.5 are precise enough (normalized coordinates) to test placement.
- The brief mentions twelve earlier plan items started under the older brief. Those items have already been superseded by the V1 layer and mechanics plan. Current main (`ac87561`) already has the v2 module contract, host and composer stubs, palettes, accepted weather modules, and the Wave 0 and Wave 1 task texts. Do not import the original twelve items as a separate backlog; new work follows V1_LAYER_TASKS.md and the milestones below.
- Requirement 18 assumes a measurable "skyline light contrast" on a fixed region. The region and the method need to be fixed in the milestone 2 checks.
- The README notes that the Workparty git remote may lag the GitHub repo. Which one is the source of truth for checks?