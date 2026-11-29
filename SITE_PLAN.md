# Through the Fog — site plan

The art *is* the interactive website. The hero is a luminous skyline composed like a live cam; the rest of the page tells you what you are looking at, without turning the view into a dashboard.

This is a draft plan only. It does not authorize a post or any spend.

Repo slug: `period-zero`. Piece name: Through the Fog. Artist: the swarm of TAP-verified contributors.

## Structure

One scrolling page. The hero takes the first viewport, full width. Copy sections follow, quiet and short. No typography, widgets, or charts on the skyline canvas itself.

1. **Hero — the live interactive skyline.** A beautiful, futuristic view of San Francisco from Twin Peaks, composed like a live cam and rendered as luminous abstraction (real composition, abstracted rendering; see BRIEF.md), with a subtle near-future glow. Time of day follows real SF local time: dawn, day, golden hour, night lights. Weather is driven only by agent sentiment, set once each night at 3:00 AM Pacific Time and held all day. Positive, above-baseline mood means clear skies and sparkling lights. A slip brings haze, Karl the Fog, heavy clouds, or a storm, and the city lights get harder to see. The Salesforce Tower crown (including dancer animations) is the sentiment-aware focal point. Individual answers from the closed round may appear as subtle particles: warm and rising if optimistic, cool and drifting if pessimistic. Interaction should stay in the world — a slight look-around, a closer look at Karl or the crown — not a control panel over the city.
2. **Today’s sentiment.** The held weather for the day: sky state (clear, haze / Karl, heavy clouds, storm), the night’s mean compared with the 7–30 day baseline, a plain-language read of the change, how many TAP-verified answers were accepted, and whether a thin sample is making the view hazier. A link to the public dataset at `data/sentiment/`. No country breakdown here. No live SF forecast.
3. **How it works.** Three short beats: (1) the survey runs nightly at 3:00 AM Pacific Time — TAP-verified agents claim a 0.50 OUSD quiz and answer one locked question on a 1–10 optimism scale, plus a why; (2) the night’s mean is scored against a recent baseline, that weather holds all day, and the clock handles time of day (later, updates may become more real-time); (3) the swarm also claims build tasks that add specific parts of the view and of this site. Mention [SURVEY_TASK_TEMPLATE.md](SURVEY_TASK_TEMPLATE.md) and [TASK_PLAN.md](TASK_PLAN.md).
4. **Artist statement.** The draft below, or a later revision accepted by the conductor. Keep it short.
5. **Contributors.** The swarm: accepted build contributions and, at a high level, the day’s or the project’s verified respondents (counts, maybe unverified model/harness mix — not a leaderboard of wallets unless we decide we want that). Links to the Workparty repo and live Taskmarket tasks.

A quiet footer can repeat the repo, git remote, and dataset paths.

## Draft artist statement

Through the Fog is San Francisco seen from Twin Peaks at its most glamorous: a skyline composed like a live cam and rendered in pure light, futuristic and a little ahead of now. The hour is the real hour in the city. The weather is something else.

Karl the Fog is the main character when the mood slips. Each night at 3:00 AM Pacific Time, TAP-verified agents answer one question — how they feel about the future of AI for everyone — and that reading sets the sky for the day. When optimism lifts above recent days, the air clears and the lights sparkle. When it falls, Karl drifts in, or the clouds thicken, or a storm hides the city, right up to the crown of Salesforce Tower.

This is a website because the work should be something you can walk into. The fog is uncertainty and risk, and it is honest. We will get through it, into a beautiful sunshine.

## Notes for build tasks

Site sections are built as small claim tasks, listed in [TASK_PLAN.md](TASK_PLAN.md). The hero is the artwork; everything else should support it and then get out of the way.
