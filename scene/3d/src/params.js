// URL parameters of contract 7.3, plus the 2D chapter's sky overrides and a manifest switch used by the checks.
// Pure: takes the query string, returns plain values. No defaults that depend on the clock.
export const SKY_STATES = Object.freeze(['clear', 'haze', 'clouds', 'storm']);
export const QUALITY = Object.freeze(['high', 'medium', 'low']);

export function readParams(search = '') {
  const q = new URLSearchParams(search);
  const num = (k) => { const v = q.get(k); if (v === null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
  const oneOf = (k, list) => (list.includes(q.get(k)) ? q.get(k) : null);
  const id = (k) => { const v = q.get(k); return v && /^[a-z0-9][a-z0-9._-]*$/i.test(v) ? v : null; };
  const manifest = q.get('manifest');
  return {
    hour: num('hour'), minute: num('minute'), day: num('day'),
    sky: oneOf('sky', SKY_STATES),
    optimism: num('optimism'), turbulence: num('turbulence'), clarity: num('clarity'),
    seed: q.get('seed') || 'through-the-fog',
    still: q.get('still') === '1',
    t: num('t') ?? 0,
    backend: q.get('backend') === 'webgl2' ? 'webgl2' : null,
    solo: id('solo'), without: id('without'),
    quality: oneOf('quality', QUALITY),
    review: q.get('review') === '1',
    // a second manifest in 3d/ (file name only), so the checks can load a broken layer without touching layers.json
    manifest: manifest && /^[a-z0-9][a-z0-9._-]*\.json$/i.test(manifest) ? manifest : 'layers.json',
  };
}
