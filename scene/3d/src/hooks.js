// Time and weather hooks (contract 7.1). Pure functions over the 2D chapter's own clock.js and sentiment.js, so
// the two chapters agree on the hour and the weather for the same inputs. The wall clock is read by the host
// (main.js, through src/host.js) and passed in as `now`.
import { clockFromLocal, advanceLocal } from '../../src/clock.js';
import { weatherFromSentiment } from '../../src/sentiment.js';

/**
 * The civil-time input, resolved the way src/bootstrap.js resolves it:
 * a given hour, or a still, pins the time (hour 12, minute 0, day 332, PST unless given); otherwise the real
 * San Francisco clock runs. As in the 2D chapter, ?minute and ?day count only together with ?hour or ?still.
 */
export function clockInput(params, now) {
  if (params.hour !== null || params.still) {
    return { hour: params.hour ?? 12, minute: params.minute ?? 0, second: 0, dayOfYear: params.day ?? 332, utcOffset: -8 };
  }
  return { ...now };
}

/** world.clock after `seconds` of motion, exactly as the 2D engine advances it at speed 1. */
export const clockAt = (input, seconds) => clockFromLocal(advanceLocal(input, seconds));

/** The record the sky is read from: ?sky loads the 2D chapter's fixture for that state, else the held record. */
export const skyFixturePath = (params) => (params.sky ? `fixtures/sentiment-${params.sky}.json` : null);

export function skyOverrides(params) {
  const o = {};
  for (const k of ['optimism', 'turbulence', 'clarity']) if (params[k] !== null) o[k] = params[k];
  return o;
}

/** world.sky from a held record (null falls back to haze inside weatherFromSentiment). */
export const skyFrom = (held, params) => weatherFromSentiment(held || (params.sky ? { sky_state: params.sky } : null), skyOverrides(params));
