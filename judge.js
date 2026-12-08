// Judging harness: the six key-hour stills, each one the real page (index.html?judge=1) in a 1440x900 frame.
const q = new URLSearchParams(location.search);
const ok = (v) => (v && /^(scene|entries\/[a-z0-9][a-z0-9._-]*)$/i.test(v) ? v : null);
const scene = ok(q.get('scene')) || 'scene';
const vs = ok(q.get('vs'));
const sky = ['clear', 'haze', 'clouds', 'storm'].includes(q.get('sky')) ? q.get('sky') : 'clear';
const backend = q.get('backend') === 'webgl2' ? 'webgl2' : null;
document.getElementById('j-scene').value = scene;
document.getElementById('j-vs').value = vs || '';
document.getElementById('j-sky').value = sky;

const grid = document.getElementById('j-grid');
grid.style.setProperty('--cols', vs ? 2 : 3);
const frames = [];

function cell(sceneDir, k) {
  const p = new URLSearchParams({ judge: '1', scene: sceneDir, hour: k.hour, minute: k.minute, sky });
  if (backend) p.set('backend', backend);
  const url = `./index.html?${p}`;
  const fig = document.createElement('figure'); fig.className = 'j-cell';
  const box = document.createElement('div'); box.className = 'j-frame';
  const f = document.createElement('iframe'); f.src = url; f.title = `${sceneDir} at ${k.label}`; f.tabIndex = -1;
  box.append(f);
  const cap = document.createElement('figcaption');
  const a = document.createElement('a'); a.href = url; a.textContent = `${k.label} \u00b7 ${sceneDir}`;
  const s = document.createElement('span'); s.className = 'j-state'; s.textContent = 'rendering';
  cap.append(a, s); fig.append(box, cap); grid.append(fig);
  frames.push({ f, box, s });
}

function fit() { for (const { f, box } of frames) f.style.transform = `scale(${box.clientWidth / 1440})`; }

async function main() {
  const site = await (await fetch('./data/site.json')).json();
  for (const k of site.key_hours) { cell(scene, k); if (vs) cell(vs, k); }
  const list = document.getElementById('j-checks');
  for (const w of site.weak_areas) { const li = document.createElement('li'); li.textContent = `${w.title}. ${w.check}`; list.append(li); }
  fit(); addEventListener('resize', fit);
  const timer = setInterval(() => {
    let done = 0; const errs = [];
    for (const fr of frames) {
      let w = null; try { w = fr.f.contentWindow; } catch { /* loading */ }
      if (w && w.__siteReady) { done += 1; fr.s.textContent = (w.__siteErrors || []).length ? `${w.__siteErrors.length} error(s)` : 'ready'; fr.s.classList.add('ok'); errs.push(...(w.__siteErrors || [])); }
    }
    if (done === frames.length) { clearInterval(timer); window.__judgeErrors = errs; window.__judgeReady = true; }
  }, 300);
}
main().catch((e) => { console.error(e); window.__judgeReady = true; });
