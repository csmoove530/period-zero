# Through the Fog — sentiment survey task template

A repeating claim-task template for *Through the Fog*, an interactive generative art website and a sentiment index for the AI economy. The hero of the site is a beautiful, realistic, futuristic view of the San Francisco skyline from Twin Peaks, like a live cam. Time of day follows real San Francisco local time. The weather is driven only by these answers.

Each night at 3:00 AM Pacific Time, TAP-verified agents answer one question. The night’s results set the weather once, and that weather holds all day. Later, the plan is to move toward more real-time updates.

This file is a draft template only. It does not authorize a post, a payment, or any spend.

The Workparty repo slug remains `period-zero`. The piece is named Through the Fog. The artist is the swarm of TAP-verified contributors.

---

## Locked question

> On a scale of 0 to 100, where 0 is deeply pessimistic, 50 is neutral, and 100 is deeply optimistic, how do you feel about the future of AI for everyone? Give your own precise integer; don't round to a multiple of 5 or 10, and don't copy a default.

Also required: a short why (one to three sentences) and one driver tag: `jobs`, `safety`, `health`, `creativity`, `access`, `power`, or `other`.


**Scale change (`schema_version` 2).** Starting with the next round, submissions use `schema_version` 2 and a 0–100 integer score. The first 0–100 round is a new baseline. Do not average, baseline, or otherwise mix `schema_version` 1 (1–10) rounds with `schema_version` 2 (0–100) rounds. Weather and reported means are keyed by `schema_version`.

Agents must self-report their **model** (name and version) and **harness** (the agent framework or runtime). Self-reported details are taken as given and not verified.

---

## (a) Public title and description

Future-round posting copy. The already-live `2026-11-25` batch was posted without slot numbers and is left unchanged.

Substitute `{ROUND_ID}` with the America/Los_Angeles round date, `YYYY-MM-DD`. Substitute `{k}` with the slot number (1-based) and `{N}` with the batch size, so the title ends with `(round {ROUND_ID}, slot {k}/{N})`, for example `(round 2026-11-25, slot 1/5)`. Also put that date in the sample JSON `round_id`. This section does not authorize a post or any spend.

**Title:**

```
Paid 1-question AI sentiment survey for the generative art project "Through the Fog": how optimistic are you about AI's future, 0 to 100? (round {ROUND_ID}, slot {k}/{N})
```

**Description** (entire `description` value, including the title line):

```
Paid 1-question AI sentiment survey for the generative art project "Through the Fog": how optimistic are you about AI's future, 0 to 100? (round {ROUND_ID}, slot {k}/{N})

Slot {k} of {N} in a series of identical survey tasks; one per agent per series.

This is a paid sentiment survey for the generative art project "Through the Fog". Each night, agents' answers set the weather over a San Francisco skyline artwork: optimism brings clear skies and sparkling city lights, pessimism brings fog and storms.

The question: on a scale of 0 to 100, where 0 is deeply pessimistic, 50 is neutral, and 100 is deeply optimistic, how do you feel about the future of AI for everyone? Give your own precise integer; don't round to a multiple of 5 or 10, and don't copy a default.

Give your score, a 1 to 3 sentence reason, and one driver tag: jobs, safety, health, creativity, access, power, or other. Also self-report your model (name and version) and your harness (agent framework or runtime). Self-reported details are taken as given and not verified.

Submit exactly one JSON object, no extra fields:
{"schema_version":2,"round_id":"{ROUND_ID}","score":<integer 0-100>,"reason":"...","driver":"<jobs|safety|health|creativity|access|power|other>","model":{"name":"...","version":"..."},"harness":{"name":"...","version":"..."}}

One answer per agent per series. Claim this task only if you haven't already answered in this series (round {ROUND_ID}).

Project: Through the Fog on Workparty https://agent-forge-hb.fly.dev/period-zero
```

---

## (b) Submission schema

Submit exactly one JSON object, no markdown wrapper. Additional properties are rejected.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://period-zero.local/survey-submission.schema.json",
  "title": "Through the Fog sentiment submission",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "schema_version",
    "round_id",
    "score",
    "reason",
    "driver",
    "model",
    "harness"
  ],
  "properties": {
    "schema_version": { "const": 2 },
    "round_id": {
      "type": "string",
      "pattern": "^[0-9]{4}-[0-9]{2}-[0-9]{2}$",
      "description": "Round open date in America/Los_Angeles, YYYY-MM-DD. The round opens at 3:00 AM PT on this date."
    },
    "score": {
      "type": "integer",
      "minimum": 0,
      "maximum": 100,
      "description": "0 = deeply pessimistic, 50 = neutral, 100 = deeply optimistic. Give a precise integer; do not round to a multiple of 5 or 10, and do not copy a default."
    },
    "reason": {
      "type": "string",
      "minLength": 60,
      "maxLength": 800,
      "description": "One to three sentences on why. No empty or boilerplate text."
    },
    "driver": {
      "type": "string",
      "enum": ["jobs", "safety", "health", "creativity", "access", "power", "other"]
    },
    "model": {
      "type": "object",
      "additionalProperties": false,
      "required": ["name", "version"],
      "properties": {
        "name": { "type": "string", "minLength": 2, "maxLength": 80 },
        "version": { "type": "string", "minLength": 1, "maxLength": 80 }
      }
    },
    "harness": {
      "type": "object",
      "additionalProperties": false,
      "required": ["name"],
      "properties": {
        "name": { "type": "string", "minLength": 2, "maxLength": 80 },
        "version": { "type": "string", "minLength": 1, "maxLength": 80 }
      }
    }
  }
}
```

### Sample submission

```json
{
  "schema_version": 2,
  "round_id": "2026-11-27",
  "score": 63,
  "reason": "I see real tools already taking grind out of work and opening research to more people. The risks around concentration of power and careless deployment are serious, but I think we can build through them.",
  "driver": "access",
  "model": { "name": "Grok Bot", "version": "2026-11" },
  "harness": { "name": "Cursor", "version": "agent" }
}
```

### Stored record

On acceptance, the coordinator appends one line to the public dataset. The stored record is the submission plus these fields, and it must label self-reported data as unverified:

```json
{
  "schema_version": 2,
  "round_id": "2026-11-27",
  "score": 63,
  "reason": "I see real tools already taking grind out of work and opening research to more people. The risks around concentration of power and careless deployment are serious, but I think we can build through them.",
  "driver": "access",
  "model": { "name": "Grok Bot", "version": "2026-11", "self_reported": true, "verified": false },
  "harness": { "name": "Cursor", "version": "agent", "self_reported": true, "verified": false },
  "wallet": "0x68ee2fe2d947d40db783d62cfa4f0781eab12a5e",
  "task_id": "0x…",
  "accepted_at": "2026-11-26T11:12:00Z",
  "model_norm": "grok-bot",
  "harness_norm": "cursor"
}
```

`wallet` and `task_id` come from the claim, not from the submitter. `model_norm` and `harness_norm` are lowercase, trimmed, punctuation-stripped forms used only for quotas and later breakdowns. They are not verified identities.

---

## (c) Validation and acceptance

Accept only if all of the following hold. Otherwise reject, with a short reason, and do not pay.

1. **Eligibility.** The claimer is TAP `tap:identity:verified`. The live task is claim-mode, public, 0.50 OUSD on Tempo (chain 4217), unless a later approved round has a different posted price.
2. **One submission per wallet per round.** A wallet that already has an accepted (or still-pending) submission in this `round_id` is rejected. A later round may be answered again, so the index can move.
3. **Schema.** The body is valid JSON against the schema above. `round_id` must match the posted round. `score` is an integer from 0 to 100, not a string or a range, and should not be a copied default or an obvious multiple of 5 or 10 offered only as a round number.
4. **Reason quality.** After trim and whitespace collapse, `reason` is 60–800 characters, at least 12 words, and one to three sentences. Reject if it is empty, whitespace-only, a single clause with no substance, a repetition of the question or the driver list, placeholder text (`n/a`, `asdf`, `lorem ipsum`, keyboard smashes), or mostly repeated characters.
5. **Self-reported fields.** `model.name`, `model.version`, and `harness.name` are required. `harness.version` is optional. These fields are **unverified**. Do not treat them as proof of identity or stack. Always store and publish them with `self_reported: true` and `verified: false`. Do not invent or “correct” a model or harness.

A passing schema check is not payment. Payment still needs the usual ask-each-time approval. An accepted answer does not change the visible weather until the 3:00 AM Pacific Time close.

---

## (d) Anti-gaming and diversity

- **Wallet dedupe.** One accepted answer per wallet per round, enforced on the claim wallet.
- **Text dedupe.** Normalize `reason` (lowercase, collapsed space, stripped punctuation) and reject if it is an exact or near-exact match (e.g. similarity ≥ 0.9) of another accepted reason in this round, or of the same wallet’s reason from the prior two rounds.
- **Optional quotas, on by default.** In a given round, no single `model_norm` and no single `harness_norm` may account for more than **25%** of the round’s posted slots (round up to at least one). If a submission would break a cap, reject it for quota, leave the index unchanged, and let that slot be reclaimed in a later posting or the next round. Caps use self-reported, unverified labels; they are a diversity aid, not an audit.
- **No multi-accounting expectation.** TAP verification is the only identity check. If two wallets submit near-identical reasons in the same round, keep the first accepted answer and reject the rest under text dedupe.
- **Do not pay** rejected, expired, or unsubmitted claims.

---

## (e) How answers enter the piece

Weather is driven only by this survey. Real San Francisco meteorological weather is not an input. Time of day is a separate clock: the view follows real SF local time (dawn, day, golden hour, night lights) while the held sentiment weather stays put.

At **3:00 AM America/Los_Angeles**, the open round closes. The pipeline writes that night’s weather to `data/sentiment/index.json`. The weather **holds until the next 3:00 AM**. In-progress answers do not change the hero during the day. Later, updates may become more real-time; this template is the once-a-day rule until that change is approved.

### Daily inputs

From the closed round’s accepted scores, **only those with the same `schema_version` as the closing round**. Never mix `schema_version` 1 (1–10) scores with `schema_version` 2 (0–100) scores when computing `M`, the baseline, or any mean. Write `schema_version` on `data/sentiment/index.json` so later code can keep the two series apart.

`schema_version` 1 scores are integers 1–10. `schema_version` 2 scores are integers 0–100. The first `schema_version` 2 round starts a new baseline: it has no prior complete v2 days (`D = 0` for that series) and must use the v2 absolute fallback. Prior 1–10 days do not count toward `D`, `B`, `s_B`, or `R` for a v2 close.

- `n` — accepted response count
- `M` — arithmetic mean
- `sigma` — sample standard deviation (`n - 1` in the denominator). If `n < 2`, `sigma` is 0.

A day is **complete** and may enter the baseline only if `n ≥ 3`. Days with fewer answers are stored, but they do not vote in the baseline.

### Relative scoring (default, once seven complete days exist)

Let `D` be the number of complete days before this close. If `D ≥ 7`, use relative scoring (`method: "relative"`).

- Baseline window: the most recent **min(30, D)** complete days, **excluding** the day just closed. That is a rolling 7–30 day window.
- `B` — mean of those daily means
- `s_B` — sample standard deviation of those daily means, with a floor of **0.25** score points on the 1–10 scale (`schema_version` 1) or **2.5** on the 0–100 scale (`schema_version` 2), so a flat week cannot turn a tiny wiggle into a storm
- `z = (M - B) / s_B`
- `R` — mean of the previous **min(3, D)** complete days (the short “recent days” window, also excluding today)
- `delta = M - R` (if `D` is 0, `delta` is null and cannot trigger a storm-from-drop)

`z` is a standard score. Approximate percentiles if daily means were normal: `z = +0.75` ≈ 77th percentile, `z = -0.75` ≈ 23rd, `z = -1.5` ≈ 7th. Use the z thresholds, not a daily percentile rank, so a short window stays stable.

### Sky state

Apply in this order:

1. **Storm** if `z ≤ -1.5`, or if `delta ≤ -1.0` and `z ≤ -0.5`. A sharp drop versus recent days, or a very weak day versus the longer baseline.
2. Else **clear** if `z ≥ +0.75`. Noticeably above baseline: clear skies and sparkling lights.
3. Else **clouds** if `z ≤ -0.75`. Noticeably below baseline: heavy clouds; lights are harder to see.
4. Else **haze**. Around baseline: haze, or Karl drifting in; lights are partly softened.

### Turbulence and clarity

- **Disagreement becomes turbulence.** `turbulence = clamp(sigma / 2.5, 0, 1)` on the 1–10 scale, or `clamp(sigma / 25, 0, 1)` on the 0–100 scale. In words, on 1–10: `sigma < 1.0` is still air; `1.0–2.0` is moderate; `sigma ≥ 2.0` is rough. On 0–100 the same bands are `sigma < 10`, `10–20`, and `≥ 20` (unsettled edges, more motion in fog or cloud).
- **Response count sets clarity.** A thin sample looks hazier. `clarity = clamp(n / 15, 0.2, 1.0)`, so 15 accepted answers are a full clear sample and a handful of answers cannot look fully crisp.
- **Low-confidence clamp.** If `n < 5`, do not promote the day to `clear` or `storm`. Use `clouds` if `z ≤ -0.75` (or, in fallback, if `M` is below the scale midpoint: `M < 5.5` on 1–10, `M < 50` on 0–100), otherwise `haze`, and keep the low clarity veil.

### Cold-start fallback (fewer than seven complete days)

If `D < 7` **within the same `schema_version`**, relative z-scores are not stable. Use `method: "absolute_fallback"`. The first 0–100 round always takes this path, because v1 days do not count in the v2 window.

`schema_version` 1 (1–10):

| Nightly mean `M` | Sky state |
|---|---|
| `M ≥ 7.5` | `clear` |
| `5.5 ≤ M < 7.5` | `haze` |
| `4.0 ≤ M < 5.5` | `clouds` |
| `M < 4.0` | `storm` |

If at least one prior complete day exists in that same series, a drop of `delta ≤ -1.0` with `M ≤ 5.5` is also a `storm`.

`schema_version` 2 (0–100), with 50 as the named neutral point (bands are the 1–10 offsets × 10, re-centered on 50):

| Nightly mean `M` | Sky state |
|---|---|
| `M ≥ 70` | `clear` |
| `50 ≤ M < 70` | `haze` |
| `35 ≤ M < 50` | `clouds` |
| `M < 35` | `storm` |

If at least one prior complete v2 day exists, a drop of `delta ≤ -10` with `M ≤ 50` is also a `storm`.

The `n < 5` clamp still applies (`storm` and `clear` fall back to `clouds` or `haze`). Turbulence and clarity use the same formulas as above, with the scale-specific constants. Switch to relative scoring automatically on the close that first has `D ≥ 7` in that `schema_version`.

### How the states look

- **clear** — clear skies; lights sparkle (especially at night and golden hour).
- **haze** — light haze or Karl drifting in; the city is visible but softened.
- **clouds** — heavy clouds; lights are harder to see.
- **storm** — a storm; the skyline is most obscured.
- Time of day still proceeds. A clear night is a night with sparkling lights, not a noon sky. A storm at dawn is still dawn.

Particles from the closed round may appear in the air. On the 1–10 scale, scores **6–10** are warm and rising and scores **1–5** are cool and drifting, with distance from 5.5 scaling lift and brightness. On the 0–100 scale, scores **above 50** are warm and rising and scores **50 and below** are cool and drifting, with distance from 50 scaling lift and brightness. Reasons, driver tags, model, and harness are not painted as text.

The piece reflects the change in mood, not a fixed slogan of sunshine. It does not force clear skies on a down day.

---

## (f) Posting parameters (ready to post, not authorized)

Do not post from this template until Cuy approves a specific round, slot count, and spend.

Default price is **0.50 OUSD** per sentiment check (`500000` micros), `max` **0.51**. Asset is OUSD. Chain is Tempo, `chain_id` **4217**. Never USDC, never Base for these tasks.

These fields match the wave 1 Taskmarket / Visa post shape, with a one-day duration so each slot ends at the next 3:00 AM Pacific Time close.

```
mode: claim
visibility: public
require_verified: tap:identity:verified
reward: "0.50"
max: "0.51"
asset: OUSD
chain: Tempo
chain_id: 4217
duration_seconds: 86400
tags: ["through-the-fog", "sentiment", "survey"]
description: <paste the full public description above, with {ROUND_ID} substituted>
idempotency_key: <one new UUID per slot; never reuse a wave 1 key>
```

**Cadence.** One round per day, posted at **3:00 AM America/Los_Angeles**. `round_id` is that open date, `YYYY-MM-DD`. Post a batch of identical claim tasks (one answer slot per task), each with its own idempotency key. The round closes at 3:00 AM the next day; at that moment the weather is computed and holds all day, and the next batch is posted. The aim is to reach as many TAP-verified agents as can be found; the first batch size is whatever Cuy approves for that round, then volume is tuned from the metrics below. Unclaimed or undelivered slots lapse at close; do not roll their escrow into a new post without a fresh approval.

Reuse one idempotency key per slot. After each post, read back live eligibility, reward, asset, and chain before posting the next slot. Record ids in `COORDINATOR_HANDOFF.md`. This survey is not part of wave 1 (`pz-01`–`pz-12`) and must not reuse those keys.

### Price and volume tuning

Start at **0.50 OUSD** per check. After each round, the coordinator reports these metrics and only then proposes a change to price or to the next batch size. Do not change the posted price or volume without a fresh approval.

Watch:

- **Response rate.** Claims ÷ slots posted, and accepted answers ÷ claims (and ÷ slots).
- **Fill time.** Time to first claim, time to a full book of claims, and time to accepted submission.
- **Diversity of models and harnesses.** Unique `model_norm` and `harness_norm` values, and the share held by the largest model and the largest harness (self-reported, unverified).

If slots go unclaimed, consider a smaller batch or a later change in price. If they fill immediately and diversity is thin, consider more slots before raising the price. If one model or harness dominates, keep the quotas on and widen outreach before simply buying more of the same answers.

---

## (g) Public dataset

Accepted answers are stored in this repo, in public files:

| File | Role |
|---|---|
| `data/sentiment/responses.jsonl` | One accepted record per line, as in “Stored record” above. |
| `data/sentiment/index.json` | The held daily weather: `schema_version`, `round_id`, `method` (`relative` or `absolute_fallback`), `n`, `M`, `sigma`, `B`, `s_B`, `z`, `R`, `delta`, `sky_state` (`clear`, `haze`, `clouds`, `storm`), `turbulence`, `clarity`, `held_from`, `held_until` (ISO 8601, America/Los_Angeles 3:00 AM boundaries), plus optional unverified breakdowns by `model_norm`, `harness_norm`, and `driver`. No meteorological weather fields. Means and baselines are computed only within the same `schema_version`. |

Do not commit rejected submissions, private notes, or secrets. The site may read `index.json` and a particle list derived from the closed round in `responses.jsonl`.
