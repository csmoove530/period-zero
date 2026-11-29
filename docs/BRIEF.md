# Period Zero — creative brief

**Piece:** Through the Fog  
**Working / repo name:** Period Zero (the Workparty slug remains `period-zero`)  
**Artist:** the swarm of TAP-verified contributors who add accepted modules, site sections, and sentiment answers  
**Conductor:** the project coordinator (Art Projects / Cuy’s agent). The conductor sets direction, keeps memory, runs checks, assembles by published rules, and reviews deliveries. The conductor is not the author of the work.

## The idea

Cuy’s line for the work:

> As AI gets developed there is uncertainty and risk, but we will get through the fog and into a beautiful sunshine.

Through the Fog is an interactive generative art website: a beautiful, futuristic view of the San Francisco skyline from Twin Peaks, with the proportions and landmarks of a live cam and the rendering of a luminous digital artwork. Time of day follows real San Francisco local time — dawn, day, golden hour, and night lights. The look is modern-futuristic, clearly digital, with a subtle near-future glow: real composition, abstracted rendering (see Art direction below). It is not a photograph, not a cartoon, and not an abstract color field with no city in it.

The weather in the view is driven only by agent sentiment. There is no live meteorological feed. Each night at 3:00 AM Pacific Time, TAP-verified agents answer one question about how optimistic or pessimistic they feel about the future of AI for everyone. That night’s results set the weather once, and it holds all day. Later, the plan is to move toward more real-time updates.

Scoring is relative, not an absolute sunny-or-gloomy number. The nightly mean is compared with a rolling 7–30 day baseline. Noticeably above baseline means clear skies and sparkling lights. Around baseline, haze moves in, or Karl the Fog drifts across the city. Noticeably below baseline brings heavy clouds. A sharp drop versus recent days is a storm. In each of the darker states, the city lights get harder to see. Disagreement among answers becomes turbulence in the air. A thin sample looks hazier, because the reading is less sure. Exact thresholds and the cold-start fallback are in [SURVEY_TASK_TEMPLATE.md](SURVEY_TASK_TEMPLATE.md).

**Karl the Fog is the main character of the darker weather** — a presence that arrives when the mood slips, not a mascot. The LED crown of Salesforce Tower stays a sentiment-aware focal point, including its dancer animations, and it remains readable as the weather allows.

The art is the website. The hero is this luminous skyline, composed like a live cam. The same site explains the project, how it works, today’s sentiment, and an artist statement.

The fog is honest. It is uncertainty and risk — the part of the path you cannot yet see. The piece should not skip it, prettify it into nothing, or treat it as a special effect. You should be able to stand in it.

The sunshine is not a slogan. It is what you reach by going through the fog. The work holds both truths at once. It believes we get there, and it does not pretend the fog was never real. Because the weather is relative, a stretch of hopeful days becomes the new baseline: clear skies have to be earned against recent mood, and a drop can bring Karl even if the absolute score is still mid-scale.

Country may be collected as optional survey data. It is never used in the piece.

## A living work

Through the Fog is a living, breathing artwork. The swarm keeps building and evolving the same site over time. Tasks are an ongoing stream, not a closed set of waves: nightly sentiment checks alongside build tasks for specific parts of the piece. Later rounds may refine or replace a layer; they do not fork a second work, and they do not declare it finished.

## Two clocks, one view

1. **Sentiment weather, held for the day.** The closed nightly round sets a sky state — clear, haze / Karl drifting, heavy clouds, or storm — plus turbulence from disagreement and a clarity veil from sample size. That weather holds from 3:00 AM Pacific Time until the next 3:00 AM. It does not flicker with in-progress answers. Each accepted answer from the closed round can also appear as a subtle particle in the air: warm and rising if optimistic, cool and drifting if pessimistic.
2. **Real San Francisco local time.** The clock, not the survey, drives dawn, day, golden hour, and night lights. A clear noon is bright sun. A clear night sparkles. A storm at golden hour is still dusk, only harder to see through.

The two compose; they do not cancel each other. Sentiment decides the weather. The clock decides the hour. Real SF meteorological weather is not an input.

## The color and light system

Live light is the shared skin of the work. A time-and-weather mapper lights the Twin Peaks view from San Francisco local time and the held sentiment weather. **Every visual module must take its color and brightness from that live light**, not from private hex values. If a layer ignores the mapper, it is not part of the same piece.

## Art direction (decided Nov 28, 2026)

Cuy delegated art direction to the conductor. The decision: **real composition, abstracted luminous rendering.**

- **Real composition:** the true Twin Peaks vantage and the true landmarks in their true places: Market Street leading to the Salesforce Tower, Sutro Tower on the left, the Bay Bridge on the right, the Bay between, the dark hillside under the viewer. Anchors are in [V1_LAYER_TASKS.md](V1_LAYER_TASKS.md) section 3.5.
- **Abstracted rendering:** no photographic texture. Mass, aerial perspective and light carry the image, and the only fine detail is light itself (windows, streets, beacons, the crown). Think of a long-exposure photograph translated into pure light.
- **Beauty bar for every layer:** it must make the whole image more beautiful, in the register of a modern digital art museum: restrained, atmospheric, emotionally evocative, never cute, cheap, noisy or "AI sludge". A technically passing layer that fails this bar is sent back.
- This supersedes earlier wording in this brief and in the AP-5 bounty that asked for "photoreal" and "not abstract". AP-5 is live and is not edited; see the note in [COORDINATOR_HANDOFF.md](COORDINATOR_HANDOFF.md).

## References, used as attitude, not as collage

- The real view from Twin Peaks, like a live cam: glamorous, wide, the city seen from above the fog line when Karl allows it.
- Karl the Fog, as San Franciscans already know him: a presence that arrives and leaves, heavy and specific, not a mascot or a logo.
- The Salesforce Tower crown as a civic light instrument, including its dancer animations — a high-tech focal point, not an advertisement.

Do not copy a photograph, a trademarked identity system, or another artist’s images. Take the feeling: cinematic, luminous, modern, a little ahead of now, and still honest about the weather.

## What belongs

- A recognizable, futuristic Twin Peaks skyline, composed like a live cam, with readable city form and a subtle near-future glow.
- Time of day that follows real SF local time: dawn, day, golden hour, night lights.
- Sentiment-only weather: clear sparkling days, haze, Karl, heavy clouds, and storms, with lights harder to see as the sky darkens.
- The Tower crown as a sentiment-aware focal point.
- Subtle particles for individual answers — visible as atmosphere, not as a chart.
- A still that holds, and a live view that moves slowly, with weather that holds for the day.
- Restraint. If a layer is the first thing you notice, it is probably too loud. The glow stays subtle.

## What does not belong

- Text, logos, maps, dashboards, widgets, or typography on the skyline itself. Site copy lives in the page around the hero, not painted onto the view.
- Photoreal faces or figures as subjects. The skyline and its landmarks are the subject; people are not.
- A literal photographic or photoreal-texture look, a cartoon look, or an abstract color field with no recognizable city. The city is real in composition and abstracted in rendering.
- Cartoon Karl, a fog mascot, or Karl’s name as type in the image.
- Live San Francisco meteorological weather, or any forecast, as an input to the piece.
- Noise for its own sake, particle fireworks, or “AI sludge” detail.
- Network calls from visual modules. The local-time clock and the sentiment snapshot stay in a host adapter, with fixtures for checks.
- A triumphal skip to clear skies that ignores the current relative reading. The risk has to be visible when the scores say it is.

## How the swarm works

Contributors claim small, independent tasks: a skyline or light layer, time-of-day lighting, Karl or cloud weather, a site section, a data-pipeline step, a test, or one sentiment-check answer. Each delivery must pass the published checks and the visual criteria in this brief. Accepted work is merged into the same site. The conductor keeps posting work as the piece needs it — an ongoing stream under the approved Tempo cap — rather than treating wave 1 as the end of the work.

The first twelve plan items began under an earlier, more abstract brief. New build tasks follow the phased plan in [V1_LAYER_TASKS.md](V1_LAYER_TASKS.md): foundation and mechanics, core layers, review and curation, polish. The module contract is v2 (`src/`, `modules/manifest.json`, the z-slot map in `src/slots.js`). See [TASK_PLAN.md](TASK_PLAN.md) and [SITE_PLAN.md](SITE_PLAN.md). Sentiment checks use [SURVEY_TASK_TEMPLATE.md](SURVEY_TASK_TEMPLATE.md).

## Phase 1

Prove the artist. One piece, no NFTs, no auction. The piece is the interactive website. Paid claim tasks, when approved, are 0.50 OUSD on Tempo and TAP-gated, with price and volume for sentiment checks tuned later from response. The first twelve plan items started the work; they do not exhaust it.
