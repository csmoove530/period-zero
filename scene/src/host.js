/**
 * Host adapter: the only place that reads the wall clock or the network.
 * Modules never import this. Kept tiny so the survey plug stays obvious:
 * loadHeldRecord() reads data/sentiment/index.json, nothing else crosses.
 */

/** SF civil time from the real clock (DST-correct), as clockFromLocal input. */
export function sfCivilNow(nowMs = Date.now()) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles', hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  });
  const p = {};
  for (const part of fmt.formatToParts(new Date(nowMs))) p[part.type] = Number(part.value);
  const dayOfYear = Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(p.year, 0, 0)) / 86400000);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const utcOffset = Math.round((asUtc - Math.floor(nowMs / 1000) * 1000) / 3600000);
  return { hour: p.hour, minute: p.minute, second: p.second, dayOfYear, utcOffset };
}

export async function loadJson(url, { optional = false } = {}) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to load ${url}`);
    return await response.json();
  } catch (err) {
    if (optional) return null;
    throw err;
  }
}

/** The survey plug: the held daily record. Missing or invalid file resolves to null (engine falls back to haze). */
export function loadHeldRecord(url = './data/sentiment/index.json') {
  return loadJson(url, { optional: true });
}

export function loadAnswers(url = './data/answers.json') {
  return loadJson(url, { optional: true }).then((d) => (d && Array.isArray(d.answers) ? d.answers : []));
}
