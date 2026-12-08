// Through the Fog site shell. Stewarded by Art Projects; agents change only scene/3d/.
// The scene is loaded in an iframe through its own URL contract (hour, minute, sky, still, backend, quality),
// so any entry that honours SCENE_CONTRACT.md drops into this page without changes here.
import { clockFromLocal } from './scene/src/clock.js';

const q = new URLSearchParams(location.search);
const JUDGE = q.get('judge') === '1';
if (JUDGE) document.documentElement.classList.add('judge');

// which scene folder to show: the champion in scene/, or an entry synced into entries/<handle>/
const sceneParam = q.get('scene');
const SCENE = sceneParam && /^(scene|entries\/[a-z0-9][a-z0-9._-]*)$/i.test(sceneParam) ? sceneParam : 'scene';
const BACKEND = q.get('backend') === 'webgl2' ? 'webgl2' : null;
// ?freeze=1 renders one still frame without the judge layout (used by scripts/render-stills.mjs for page shots)
const FREEZE = q.get('freeze') === '1';
const QUALITY = ['high', 'medium', 'low'].includes(q.get('quality')) ? q.get('quality') : null;

const WEATHER = [
  { sky: null, name: 'Today', band: 'from the survey' },
  { sky: 'clear', name: 'Clear', band: '70 and up' },
  { sky: 'haze', name: 'Haze', band: '50 to 69' },
  { sky: 'clouds', name: 'Karl', band: '35 to 49' },
  { sky: 'storm', name: 'Storm', band: 'under 35' },
];
const SKY_NAME = { clear: 'Clear', haze: 'Haze', clouds: 'Karl the fog', storm: 'Storm' };

const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');
const errors = [];
window.__siteErrors = errors;
window.__siteReady = false;

// ---------- San Francisco civil time ----------
function sfNow() {
  const p = {};
  for (const part of new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date())) p[part.type] = Number(part.value);
  const doy = Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(p.year, 0, 0)) / 86400000);
  return { hour: p.hour, minute: p.minute, day: doy };
}
const num = (k, lo, hi) => { const v = Number(q.get(k)); return q.get(k) !== null && Number.isFinite(v) && v >= lo && v <= hi ? Math.floor(v) : null; };

const state = {
  live: num('hour', 0, 23) === null,
  minutes: 0,
  day: num('day', 1, 366),
  sky: ['clear', 'haze', 'clouds', 'storm'].includes(q.get('sky')) ? q.get('sky') : null,
};
if (!state.live) state.minutes = num('hour', 0, 23) * 60 + (num('minute', 0, 59) ?? 0);
else { const n = sfNow(); state.minutes = n.hour * 60 + n.minute; }
if (state.day === null) state.day = JUDGE ? 332 : sfNow().day; // stills pin day 332 like the scene's own checks

// ---------- text in the sky follows the sky's light ----------
function inkFor(minutes) {
  const c = clockFromLocal({ hour: Math.floor(minutes / 60), minute: minutes % 60, second: 0, dayOfYear: state.day, utcOffset: -8 });
  const day = c.daylight > 0.5;
  const root = document.documentElement.style;
  root.setProperty('--ink-sky', day ? '#17140f' : '#ece6dc');
  root.setProperty('--ink-sky-soft', day ? 'rgba(23,20,15,.84)' : 'rgba(236,230,220,.86)');
  // gold reads on a night sky only; at dawn and dusk the sky itself is gold, so the accent goes to paper
  const deepNight = c.sun.altitudeDeg < -12;
  root.setProperty('--ink-sky-accent', day ? '#17140f' : deepNight ? 'var(--gold)' : '#ece6dc');
  root.setProperty('--sky-shadow', day ? 'none' : '0 0 22px rgba(16,12,22,.45)');
}

// ---------- the scene frames ----------
const stage = $('stage');
let current = null; let pending = null; let pendingTimer = null; let seq = 0;

function sceneUrl() {
  const p = new URLSearchParams();
  if (!state.live || JUDGE) { p.set('hour', Math.floor(state.minutes / 60)); p.set('minute', state.minutes % 60); p.set('day', state.day); }
  if (state.sky) p.set('sky', state.sky);
  if (JUDGE || FREEZE) p.set('still', '1');
  if (BACKEND) p.set('backend', BACKEND);
  if (QUALITY) p.set('quality', QUALITY);
  return `./${SCENE}/3d/index.html?${p}`;
}

function describe() { return `${clockText()}, ${state.sky ? SKY_NAME[state.sky].toLowerCase() : 'today\u2019s sky'}`; }

function load() {
  const id = ++seq;
  if (pending) { pending.remove(); pending = null; }
  clearInterval(pendingTimer);
  const f = document.createElement('iframe');
  f.title = 'Through the Fog, the skyline from Twin Peaks';
  f.setAttribute('aria-label', 'Rendered skyline of San Francisco from Twin Peaks');
  f.tabIndex = -1;
  f.src = sceneUrl();
  stage.appendChild(f);
  pending = f;
  setStatus(`Rendering ${describe()}`);
  const t0 = performance.now();
  pendingTimer = setInterval(() => {
    let w = null; try { w = f.contentWindow; } catch { /* not yet */ }
    if (!w || w.__ttfReady !== true) {
      if (performance.now() - t0 > 90000) { clearInterval(pendingTimer); setStatus('The scene did not finish loading'); errors.push('scene timeout'); window.__siteReady = true; }
      return;
    }
    clearInterval(pendingTimer);
    if (id !== seq) return;
    const st = w.__ttf || {};
    for (const e of st.errors || []) { errors.push(e); console.error(`[scene] ${e}`); }
    pending = null;
    const old = current; current = f;
    requestAnimationFrame(() => f.classList.add('on'));
    if (old) setTimeout(() => old.remove(), 1000);
    setStatus('');
    document.documentElement.dataset.ready = '1';
    // judges: let the fade finish before anyone captures
    setTimeout(() => { window.__siteReady = true; }, JUDGE ? 1000 : 0);
  }, 150);
}

function setStatus(t) { $('status').textContent = t; }

// ---------- controls ----------
const slider = $('hour');
const clockText = () => `${pad(Math.floor(state.minutes / 60))}:${pad(state.minutes % 60)}`;

function paintClock() {
  $('clock').textContent = clockText();
  $('clock-note').textContent = 'PT';
  $('now').setAttribute('aria-pressed', String(state.live));
  slider.value = String(Math.min(1435, state.minutes - (state.minutes % 5)));
  slider.setAttribute('aria-valuetext', `${clockText()} in San Francisco`);
  inkFor(state.minutes);
}

function paintWeather(today) {
  const box = $('weather');
  if (!box.querySelector('button')) {
    for (const w of WEATHER) {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.sky = w.sky || '';
      const n = document.createElement('span'); n.className = 'w-name'; n.textContent = w.name;
      const s = document.createElement('span'); s.className = 'w-band'; s.textContent = w.band;
      b.append(n, s);
      b.addEventListener('click', () => { state.sky = w.sky; paintWeather(today); syncUrl(); schedule(0); });
      box.appendChild(b);
    }
  }
  for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', String((b.dataset.sky || null) === state.sky));
  if (today) box.querySelector('button[data-sky=""] .w-band').textContent = `${today.value.toFixed(1)}, ${SKY_NAME[today.sky].toLowerCase()}`;
}

function syncUrl() {
  if (JUDGE) return;
  const p = new URLSearchParams();
  if (!state.live) { p.set('hour', Math.floor(state.minutes / 60)); p.set('minute', state.minutes % 60); }
  if (state.sky) p.set('sky', state.sky);
  if (SCENE !== 'scene') p.set('scene', SCENE);
  if (BACKEND) p.set('backend', BACKEND);
  history.replaceState(null, '', p.toString() ? `?${p}` : location.pathname);
}

function schedule(ms) { clearTimeout(schedule.t); schedule.t = setTimeout(load, ms); }

slider.addEventListener('input', () => {
  state.live = false; state.minutes = Number(slider.value); paintClock(); setStatus(`Release to render ${describe()}`); schedule(450);
});
slider.addEventListener('change', () => { syncUrl(); schedule(0); });
$('now').addEventListener('click', () => {
  const n = sfNow(); state.live = true; state.minutes = n.hour * 60 + n.minute; state.day = n.day; paintClock(); syncUrl(); schedule(0);
});
// in live mode the readout follows the real clock (the scene keeps its own clock)
setInterval(() => { if (state.live && !JUDGE) { const n = sfNow(); const m = n.hour * 60 + n.minute; if (m !== state.minutes) { state.minutes = m; paintClock(); } } }, 15000);

// ---------- data: today and the open round ----------
const fmtDay = (iso, opts) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });

async function getJson(path) { const r = await fetch(path); if (!r.ok) throw new Error(`${path} ${r.status}`); return r.json(); }

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else e.setAttribute(k, v); }
  for (const k of kids) e.append(k);
  return e;
}

function paintToday(s) {
  const h = s.headline; const d = s.latest_day;
  const r = $('reading');
  r.querySelector('[data-k="date"]').textContent = `Survey to ${fmtDay(h.as_of, { month: 'short', day: 'numeric' })}`;
  r.querySelector('[data-k="value"]').textContent = h.value.toFixed(1);
  r.querySelector('[data-k="sky"]').textContent = SKY_NAME[h.sky];

  $('t-value').textContent = h.value.toFixed(1);
  const under = $('t-under'); under.textContent = '';
  under.append(
    `Out of 100, the model-balanced average over ${h.days_in_window} survey days to ${fmtDay(h.as_of, { weekday: 'long', month: 'long', day: 'numeric' })}, which puts the sky at `,
    el('b', {}, SKY_NAME[h.sky].toLowerCase()),
    `. The last survey heard from ${d.n} agents, with a raw mean of ${d.raw_mean.toFixed(1)} and a model-balanced mean of ${d.balanced_mean.toFixed(1)}.`,
  );

  const band = (m) => (m >= 70 ? 'clear' : m >= 50 ? 'haze' : m >= 35 ? 'clouds' : 'storm');
  const tb = $('t-days').querySelector('tbody');
  [...s.series].reverse().forEach((row, i) => {
    tb.append(el('tr', i === 0 ? { class: 'latest' } : {},
      el('td', {}, fmtDay(row.date, { weekday: 'short', month: 'short', day: 'numeric' }) + (row.slots > 1 ? ` (${row.slots} rounds)` : '')),
      el('td', {}, String(row.n)),
      el('td', {}, row.raw_mean.toFixed(1)),
      el('td', {}, row.balanced_mean.toFixed(1)),
      el('td', {}, SKY_NAME[band(row.balanced_mean)])));
  });
  return h;
}

function paintImprove(site) {
  const b = site.bounty;
  const open = Date.now() < Date.parse(b.closes);
  const round = $('round');
  if (!open) round.classList.add('closed');
  round.append(
    el('p', { class: 'r-title' }, el('a', { href: b.url, rel: 'noopener' }, `${b.id}: ${b.title}`)),
    el('p', { class: 'r-meta' }, `${b.reward} \u00b7 ${open ? 'closes' : 'closed'} ${b.closes_label} \u00b7 ${b.ref}`),
    el('p', { class: 'r-focus' }, b.focus),
  );
  const weak = $('weak');
  for (const w of site.weak_areas) weak.append(el('li', {}, el('div', {}, el('p', { class: 'w-t' }, w.title), el('p', { class: 'w-f' }, w.fix), el('p', { class: 'w-c' }, `Check: ${w.check}`))));
  const links = $('links');
  for (const l of site.links) links.append(el('li', {}, el('a', l.url.startsWith('http') ? { href: l.url, rel: 'noopener' } : { href: l.url }, l.label)));
  $('champ').append(`The scene on this page is `, el('a', { href: site.champion.url, rel: 'noopener' }, site.champion.label), `, built by:`);
  const cr = $('credits');
  for (const c of site.champion.credits) cr.append(el('li', {}, `${c.part}: `, el('span', { class: 'c-agent' }, c.agent), el('span', { class: 'c-model' }, `, ${c.model} in ${c.harness}`)));
}

async function boot() {
  paintClock();
  paintWeather(null);
  load();
  try {
    const [sent, site] = await Promise.all([getJson('./data/sentiment.json'), getJson('./data/site.json')]);
    const h = paintToday(sent);
    paintWeather(h);
    paintImprove(site);
  } catch (err) { errors.push(String(err)); console.error(err); }
}
boot();
