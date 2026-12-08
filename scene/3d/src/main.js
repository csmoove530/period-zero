// Through the Fog 3D: the host (base slot, 3D-00). Builds the renderer, the geodata, the shared services and the
// placeholder scene, loads the layers in slot order, and runs the frame loop. This is the only file that reads the
// wall clock (through src/host.js) and the page; layers get everything through ctx and frame.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { sfCivilNow, loadJson, loadHeldRecord } from '../../src/host.js';
import { readParams } from './params.js';
import { clockInput, clockAt, skyFixturePath, skyFrom } from './hooks.js';
import { loadGeo } from './geo.js';
import { makeShared } from './services.js';
import { makeCameraRig } from './camera.js';
import { makeBaseScene } from './placeholders.js';
import { loadPalettes, makeDefaultLight } from './light-default.js';
import { makeOverlay, measureComposition } from './overlay.js';
import { SLOTS, slotOrder } from './slots.js';

const params = readParams(location.search);
const hudEl = document.getElementById('hud');
const state = { ready: false, errors: [], warnings: [], layers: [], params };
window.__ttf = state; // read by the checks and by anyone debugging; layers cannot reach it (no window access)
const log = {
  info: (...a) => console.log(...a),
  warn: (...a) => { state.warnings.push(a.map(String).join(' ')); console.warn(...a); },
  // a layer that fails is reported once, as an error, and the rest keeps rendering
  error: (...a) => { state.errors.push(a.map((x) => (x && x.stack ? `${x.message}` : String(x))).join(' ')); console.error(...a); },
};

// Quality tiers: what the scaffold itself spends, and the render scale each tier starts from and may fall to.
const TIERS = { high: { scale: 0.75, floor: 0.5 }, medium: { scale: 0.6, floor: 0.45 }, low: { scale: 0.5, floor: 0.4 } };

async function main() {
  const quality = params.quality || 'high';
  const canvas = document.getElementById('view');
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: params.backend === 'webgl2', logarithmicDepthBuffer: true });
  await renderer.init();
  const backend = renderer.backend && renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2';
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.info.autoReset = false; // reset once per frame below, so the readout counts the whole frame
  const scene = new THREE.Scene();

  const here = new URL('.', import.meta.url);
  const [geo, palettes, manifestRaw, heldRaw] = await Promise.all([
    loadGeo(new URL('../data/', here)),
    loadPalettes(loadJson, new URL('../../palettes/', here)),
    loadJson(new URL(`../${params.manifest}`, here).href, { optional: true }),
    params.sky ? loadJson(new URL(`../../${skyFixturePath(params)}`, here).href, { optional: true }) : loadHeldRecord(new URL('../../data/sentiment/index.json', here).href),
  ]);

  // --- hooks: the 2D chapter's clock and sky, for the same inputs
  const input = clockInput(params, sfCivilNow());
  const sky = skyFrom(heldRaw, params);

  const shared = makeShared({ renderer, scene, geo, seed: params.seed, quality, log });
  const u = shared.uniforms;
  const rig = makeCameraRig(geo);
  const camera = rig.camera;

  // --- viewport and render scale. Stills render at scale 1 so the PNG is the size asked for; live frames start
  // at the tier's scale (0.75 at high, the budget's setting) and adapt to hold the frame time.
  const tier = TIERS[quality];
  const viewport = { width: 1, height: 1, dpr: 1, renderScale: params.still ? 1 : tier.scale };
  function resize() {
    viewport.width = Math.max(1, window.innerWidth); viewport.height = Math.max(1, window.innerHeight); viewport.dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(viewport.dpr * viewport.renderScale); renderer.setSize(viewport.width, viewport.height, false);
    rig.calibrate(viewport.width / viewport.height);
  }
  resize();

  // --- layers from the manifest, filtered by ?solo and ?without, in slot order
  const manifest = Array.isArray(manifestRaw) ? manifestRaw : [];
  const chosen = manifest.filter((l) => l && typeof l.id === 'string' && typeof l.path === 'string' && (!params.solo || l.id === params.solo) && l.id !== params.without)
    .sort((a, b) => slotOrder(a.slot) - slotOrder(b.slot));
  const claimed = new Set(chosen.map((l) => l.slot));

  // --- the base slot's own placeholder scene (each part steps aside for the layer that claims its slot)
  const lamps = TSL.uniform(0); // base-private: how far the placeholder lamps are on
  const baseScene = makeBaseScene({ shared, rig, claimed, quality, lamps });

  const layers = [];
  const switchOff = (l, where, err) => {
    l.ok = false; l.error = `${where}: ${err && err.message ? err.message : err}`;
    if (l.ctx) { scene.remove(l.ctx.root); shared.removeLayer(l.entry.id); }
    try { if (l.api && l.api.dispose) l.api.dispose(); } catch { /* already failing */ }
    log.error(`[${l.entry.id}] ${where} failed, layer switched off:`, err);
  };
  for (const entry of chosen) {
    const l = { entry, api: null, ctx: null, ok: false, error: null, setupMs: 0 };
    layers.push(l);
    try {
      if (!/^layers\/|^checks\/fixtures\//.test(entry.path) || /\.\.|^[a-z]+:|^\//i.test(entry.path)) throw new Error(`manifest path must stay inside 3d/layers/ (${entry.path})`);
      const t0 = performance.now();
      const mod = await import(`../${entry.path}`);
      if (!mod.meta || mod.meta.id !== entry.id) log.warn(`[${entry.id}] meta.id does not equal the manifest id`);
      if (mod.meta && mod.meta.contract !== '3d-1') log.warn(`[${entry.id}] meta.contract is ${mod.meta && mod.meta.contract}, expected 3d-1`);
      if (!SLOTS[entry.slot]) log.warn(`[${entry.id}] unknown slot '${entry.slot}'`);
      l.ctx = shared.makeCtx({ id: entry.id, slot: entry.slot, assetBase: new URL(`../${entry.path.replace(/[^/]+$/, '')}`, here).href });
      l.api = (await mod.setup(l.ctx)) || {};
      l.setupMs = performance.now() - t0; l.ok = true;
    } catch (err) { switchOff(l, 'setup', err); }
  }
  state.layers = layers.map((l) => ({ id: l.entry.id, slot: l.entry.slot, get ok() { return l.ok; }, get error() { return l.error; }, get setupMs() { return l.setupMs; } }));
  shared.flushEmitters();

  // --- post chain: the scene pass, then every layer's pass in order. With no post-slot layer loaded the scaffold
  // adds a default tone map: exposure, then a soft shoulder so lamps roll off instead of clipping.
  const pipeline = new THREE.RenderPipeline(renderer);
  const scenePass = TSL.pass(scene, camera);
  let out = scenePass; const info = { camera, scene, renderer, scenePass, uniforms: u };
  for (const p of shared.passes) {
    try { out = p.fn(out, info) || out; } catch (err) { const l = layers.find((x) => x.entry.id === p.layerId); if (l) switchOff(l, 'post pass', err); else log.error('post pass failed:', err); }
  }
  if (!layers.some((l) => l.ok && l.entry.slot === 'post')) {
    const c = TSL.vec3(out.rgb).mul(u.exposure); const knee = 0.7;
    const soft = TSL.float(knee).add(TSL.float(1 - knee).mul(TSL.tanh(c.sub(knee).div(1 - knee))));
    out = TSL.vec4(TSL.select(c.greaterThan(TSL.vec3(knee)), soft, c), 1);
  }
  pipeline.outputNode = out;

  const applyLight = makeDefaultLight(palettes);
  const frame = { time: 0, dt: 0, clock: null, sky, light: u, camera, viewport, quality };
  const paletteOwned = () => shared.services.has('palette') || layers.some((l) => l.ok && l.entry.slot === 'palette');

  function step(t, dt) {
    frame.time = t; frame.dt = dt; frame.clock = clockAt(input, t);
    if (!paletteOwned()) applyLight(u, frame.clock, frame.sky, t); else u.time.value = t;
    lamps.value = Math.min(1, Math.max(0, (u.cityLightLevel.value - 0.06) * 4));
    rig.update(frame, shared.cameraRig.get());
    baseScene.update(camera);
    for (const l of layers) {
      if (!l.ok || !l.api.update) continue;
      try { l.api.update(frame); } catch (err) { switchOff(l, 'update', err); }
    }
    shared.flushEmitters();
    renderer.info.reset();
    pipeline.render();
  }

  // --- review overlay and readout
  let overlay = null;
  if (params.review) { document.body.classList.add('review'); overlay = makeOverlay(document, hudEl, document.getElementById('overlay')); }
  const times = new Float32Array(120); let ti = 0; let filled = 0; const sorted = new Float32Array(120);
  const timing = () => { sorted.set(times); const s = sorted.subarray(0, filled).sort(); return { median: s[Math.floor(filled / 2)] || 0, p95: s[Math.min(filled - 1, Math.floor(filled * 0.95))] || 0 }; };
  // what one frame draws: every visible mesh in the scene, plus the full-screen pass at the end
  const countScene = () => { let calls = 1; let tris = 0; scene.traverseVisible((o) => { if (!(o.isMesh || o.isPoints || o.isLine) || !o.geometry) return; calls += 1; const g = o.geometry; const n = g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0); tris += (n / 3) * (o.isInstancedMesh ? o.count : 1); }); return { drawCalls: calls, triangles: Math.round(tris) }; };
  const readout = () => {
    const tm = timing(); const r = countScene(); const c = frame.clock;
    return `Through the Fog 3D | ${backend} | ${quality} | scale ${viewport.renderScale.toFixed(2)} | frame ${tm.median.toFixed(1)} ms (p95 ${tm.p95.toFixed(1)}) | calls ${r.drawCalls} | tris ${r.triangles}\n`
      + `SF ${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')} day ${c.dayOfYear} | sky ${sky.state} fog ${sky.fog.toFixed(2)} | layers ${layers.filter((l) => l.ok).length}/${layers.length} | emitters ${shared.flushEmitters()}`
      + (state.errors.length ? `\n${state.errors.length} error(s): ${state.errors[0]}` : '');
  };
  const snapshot = () => {
    state.frame = { time: frame.time, clock: frame.clock, sky: frame.sky, viewport: { ...viewport }, quality };
    state.backend = backend; state.stats = { ...countScene(), base: baseScene.stats(), emitters: shared.flushEmitters(), ...timing() };
    state.composition = measureComposition(geo, rig);
    state.uniforms = Object.fromEntries(Object.entries(u).map(([k, n]) => [k, n.value && n.value.isColor ? n.value.getHexString() : n.value && n.value.toArray ? n.value.toArray() : n.value]));
    if (overlay) { overlay.hud(readout()); overlay.draw(state.composition, viewport.width, viewport.height); }
  };

  window.addEventListener('resize', () => { resize(); for (const l of layers) { if (l.ok && l.api.resize) { try { l.api.resize(viewport); } catch (err) { switchOff(l, 'resize', err); } } } if (params.still) { step(params.t, 0); snapshot(); } });

  const finish = async () => { const b = renderer.backend; if (b.device && b.device.queue) await b.device.queue.onSubmittedWorkDone(); else if (b.gl) b.gl.finish(); };
  if (params.still) {
    // one frame at t; drawn twice so every pipeline is compiled and every texture uploaded before the capture
    step(params.t, 0); step(params.t, 0);
    await finish();
    snapshot();
    // the drift video is a run of stills: each frame asks for its own t
    state.stillAt = async (t) => { step(t, 0); await finish(); };
    state.ready = true; window.__ttfReady = true;
    return;
  }

  // --- live loop with dynamic render scale: hold the frame under the budget, recover when there is headroom
  let last = performance.now(); let t = params.t; let sinceScale = 0;
  // perf runs call this to step the loop themselves at a fixed dt and read back the frame times
  state.advance = (dt) => { const s0 = performance.now(); t += dt; step(t, dt); return performance.now() - s0; };
  // perf runs: stop the display loop, then step by hand and wait for the GPU to finish each frame
  state.pause = () => { renderer.setAnimationLoop(null); state.lockScale = true; };
  state.finish = finish;
  state.setRenderScale = (s) => { viewport.renderScale = s; renderer.setPixelRatio(viewport.dpr * s); renderer.setSize(viewport.width, viewport.height, false); };
  renderer.setAnimationLoop(() => {
    const now = performance.now(); const ms = now - last; last = now; const dt = Math.min(0.1, ms / 1000); t += dt;
    step(t, dt);
    times[ti] = ms; ti = (ti + 1) % times.length; filled = Math.min(times.length, filled + 1); sinceScale += 1;
    if (sinceScale >= 90 && filled === times.length && !state.lockScale) {
      const { median } = timing(); let s = viewport.renderScale;
      if (median > 15.5 && s > tier.floor) s = Math.max(tier.floor, s - 0.05); else if (median < 11 && s < tier.scale) s = Math.min(tier.scale, s + 0.05);
      if (s !== viewport.renderScale) state.setRenderScale(s);
      sinceScale = 0;
    }
    if (!state.ready) { state.ready = true; window.__ttfReady = true; }
    if (overlay && sinceScale % 15 === 0) snapshot();
  });
  state.snapshot = () => { snapshot(); return state; };
}

main().catch((err) => { log.error('Through the Fog 3D failed to start:', err); hudEl.textContent = `failed to start: ${err.message}`; document.body.classList.add('review'); window.__ttfReady = true; });
