// Shared uniforms (contract 7.2), shared services (section 8) and the per-layer ctx (section 6.1).
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { createRng } from '../../src/rng.js';
import { SLOTS, EMITTER_CAP, SERVICE_OWNERS } from './slots.js';

const { uniform, vec3, float, exp, abs, mix, select, positionWorld, cameraPosition, length, Fn } = TSL;
const EMITTER_SIDE = 512; // 512 x 512 texels = the 262,144 emitter cap

export function makeShared({ renderer, scene, geo, seed, quality, log }) {
  const uniforms = Object.freeze({
    sunDirection: uniform(new THREE.Vector3(0, 1, 0)), sunColor: uniform(new THREE.Color(1, 0.95, 0.85)), sunIntensity: uniform(1),
    moonDirection: uniform(new THREE.Vector3(0, -1, 0)), moonColor: uniform(new THREE.Color(0.6, 0.7, 0.9)), moonIntensity: uniform(0.05),
    skyZenith: uniform(new THREE.Color(0.05, 0.14, 0.28)), skyHorizon: uniform(new THREE.Color(0.11, 0.12, 0.22)),
    ambientSky: uniform(new THREE.Color(0.1, 0.12, 0.2)), ambientGround: uniform(new THREE.Color(0.03, 0.03, 0.04)),
    exposure: uniform(1), cityLightLevel: uniform(0.8), lightsVisibility: uniform(1), fogDensity: uniform(0.00004),
    fogColor: uniform(new THREE.Color(0.1, 0.11, 0.18)), rain: uniform(0), storm: uniform(0), time: uniform(0),
  });
  const services = new Map();

  // --- Atmosphere. Every material routes its final color through apply(); the node resolves the providers when
  // the shader is built (first render), so a sky or fog layer that loads later still takes effect.
  const FOG_SCALE_HEIGHT = 400; // meters: the default fog thins with altitude, so hills stand out of it
  const defaults = {
    // clear-air aerial perspective toward the horizon color (replaced by the sky slot's atmosphere.scattering)
    scattering: (c, p) => { const d = length(p.sub(cameraPosition)); return mix(c, uniforms.skyHorizon.mul(0.6), float(1).sub(exp(d.mul(-0.000012))).clamp(0, 1)); },
    // height fog from fogDensity (sea-level density) and fogColor (replaced by the fog slot's atmosphere.medium)
    medium: (c, p) => {
      const ray = p.sub(cameraPosition); const d = length(ray); const k = float(1 / FOG_SCALE_HEIGHT); const kdy = k.mul(ray.y);
      const column = select(abs(kdy).lessThan(0.001), float(1), float(1).sub(exp(kdy.negate())).div(kdy));
      const depth = uniforms.fogDensity.mul(exp(k.mul(cameraPosition.y).negate())).mul(d).mul(column);
      return mix(c, uniforms.fogColor, float(1).sub(exp(depth.negate())).clamp(0, 1));
    },
  };
  const run = (provider, fallback, c, p) => {
    if (!provider) return fallback(c, p);
    return typeof provider === 'function' ? provider(c, p, uniforms) : provider.apply(c, p, uniforms);
  };
  const atmosphere = {
    /** Color after aerial perspective and fog. positionWorldNode defaults to the fragment's world position. */
    apply(colorNode, positionWorldNode = positionWorld) {
      return Fn(() => {
        const c = vec3(colorNode);
        const afterAir = run(services.get('atmosphere.scattering'), defaults.scattering, c, positionWorldNode);
        return vec3(run(services.get('atmosphere.medium'), defaults.medium, afterAir, positionWorldNode));
      })();
    },
    defaults,
  };

  // --- Emitters: every layer's point lights in one shared buffer, as two float textures (512 x 512).
  //   positions texel = x, y, z, intensity      colors texel = r, g, b (linear), 1
  // Read texel i at ((i % 512) + 0.5, (floor(i / 512)) + 0.5) / 512, for i < count.
  const posData = new Float32Array(EMITTER_SIDE * EMITTER_SIDE * 4); const colData = new Float32Array(EMITTER_SIDE * EMITTER_SIDE * 4);
  const mkTex = (data) => { const t = new THREE.DataTexture(data, EMITTER_SIDE, EMITTER_SIDE, THREE.RGBAFormat, THREE.FloatType); t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
  const emitterBuffer = { positions: mkTex(posData), colors: mkTex(colData), width: EMITTER_SIDE, height: EMITTER_SIDE, count: uniform(0) };
  const emitterSets = new Map(); let emitterCount = 0; let emittersDirty = false;
  function packEmitters() {
    emittersDirty = false; let n = 0;
    for (const set of emitterSets.values()) {
      const room = Math.min(set.count, EMITTER_CAP - n);
      for (let i = 0; i < room; i += 1) {
        const o = (n + i) * 4;
        posData[o] = set.positions[i * 3]; posData[o + 1] = set.positions[i * 3 + 1]; posData[o + 2] = set.positions[i * 3 + 2];
        posData[o + 3] = set.intensities ? set.intensities[i] : 1;
        colData[o] = set.colors ? set.colors[i * 3] : 1; colData[o + 1] = set.colors ? set.colors[i * 3 + 1] : 1; colData[o + 2] = set.colors ? set.colors[i * 3 + 2] : 1; colData[o + 3] = 1;
      }
      set.offset = n; n += room;
    }
    emitterCount = n; emitterBuffer.count.value = n;
    emitterBuffer.positions.needsUpdate = true; emitterBuffer.colors.needsUpdate = true;
  }
  const emittersFor = (layerId, slot) => ({
    /** Publish or replace a named set of point lights. Arrays are read when called; call again after changing them. */
    register(name, data) {
      const share = SLOTS[slot] ? SLOTS[slot].emitters : 0; let used = 0;
      for (const [k, s] of emitterSets) if (s.slot === slot && k !== `${layerId}:${name}`) used += s.count;
      let count = Math.max(0, Math.min(data.count | 0, Math.floor((data.positions ? data.positions.length : 0) / 3)));
      if (used + count > share) { log.warn(`[${layerId}] emitters: ${used + count} is over the ${slot} share of ${share}; the extra lights are left out`); count = Math.max(0, share - used); }
      emitterSets.set(`${layerId}:${name}`, { slot, layerId, name, positions: data.positions, colors: data.colors, intensities: data.intensities, count, offset: 0 });
      emittersDirty = true;
    },
    unregister(name) { if (emitterSets.delete(`${layerId}:${name}`)) emittersDirty = true; },
    get buffer() { return emitterBuffer; },
    get count() { if (emittersDirty) packEmitters(); return emitterCount; },
    list() { if (emittersDirty) packEmitters(); return [...emitterSets.values()].map((s) => ({ layer: s.layerId, name: s.name, slot: s.slot, count: s.count, offset: s.offset })); },
  });

  // --- Post: one chain, passes sorted by order; the host builds it after every layer has set up.
  const passes = [];
  // --- Camera rig: owned by the camera slot; the host clamps what it returns to the limits of section 3.
  let rig = null; let rigOwner = null;
  // --- Wetness: a 0..1 node, the rain slot's if provided, else the rain uniform.
  const wetness = Fn(() => { const w = services.get('wetness'); return float(w && w.isNode ? w : (typeof w === 'function' ? w(uniforms) : uniforms.rain)).clamp(0, 1); })();

  const shared = {
    THREE, TSL, renderer, scene, geo, seed, quality, uniforms, services, atmosphere, passes, wetness, emitterBuffer,
    cameraRig: { get: () => rig, owner: () => rigOwner },
    flushEmitters() { if (emittersDirty) packEmitters(); return emitterCount; },
    removeLayer(layerId) {
      for (const k of [...emitterSets.keys()]) if (k.startsWith(`${layerId}:`)) { emitterSets.delete(k); emittersDirty = true; }
      for (let i = passes.length - 1; i >= 0; i -= 1) if (passes[i].layerId === layerId) passes.splice(i, 1);
      for (const [k, v] of [...services]) if (v && v.__layer === layerId) services.delete(k);
      if (rigOwner === layerId) { rig = null; rigOwner = null; }
    },
  };

  /** The ctx handed to one layer's setup(). */
  shared.makeCtx = ({ id, slot, assetBase }) => {
    const root = new THREE.Group(); root.name = id; scene.add(root);
    const tag = (v) => { if (v && (typeof v === 'object' || typeof v === 'function')) { try { Object.defineProperty(v, '__layer', { value: id, configurable: true }); } catch { /* frozen value: fine */ } } return v; };
    const ctx = {
      THREE, TSL,
      backend: renderer.backend && renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2',
      renderer, root, geo, uniforms, atmosphere, wetness, quality,
      emitters: emittersFor(id, slot),
      post: {
        /** Add one TSL pass: fn(inputNode, info) returns the output node. Lower order runs first. */
        add(order, fn) {
          if (passes.some((p) => p.layerId === id)) { log.warn(`[${id}] post.add: one pass per layer; the second one is ignored`); return; }
          passes.push({ order: Number(order) || 0, fn, layerId: id, slot }); passes.sort((a, b) => a.order - b.order);
        },
      },
      cameraRig: {
        /** fn(frame) returns { position, target, fov }. Only the camera slot may set it. */
        set(fn) { if (slot !== 'camera') { log.warn(`[${id}] cameraRig.set: only the camera slot may set the rig`); return; } rig = fn; rigOwner = id; },
      },
      assets: {
        /** Loads a file from this layer's own assets/ folder: a texture, an ArrayBuffer, JSON or a glTF scene. */
        async load(rel) {
          if (typeof rel !== 'string' || /^[a-z]+:|^\/|\.\.|\\/i.test(rel)) throw new Error(`assets.load: only paths inside your assets/ folder (${rel})`);
          const url = new URL(`assets/${rel}`, assetBase).href;
          if (/\.(png|jpe?g|webp)$/i.test(rel)) return new THREE.TextureLoader().loadAsync(url);
          if (/\.glb$/i.test(rel)) { const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); return (await new GLTFLoader().loadAsync(url)).scene; }
          const res = await fetch(url); if (!res.ok) throw new Error(`assets.load: ${rel} not found`);
          return /\.json$/i.test(rel) ? res.json() : res.arrayBuffer();
        },
      },
      /** A seeded generator from the run seed, this layer's id and `name`. */
      rng(name = '') { const g = createRng(seed, `${id}:${name}`); return { float: (a = 0, b = 1) => g.float(a, b), int: (a, b) => Math.floor(g.float(a, b + 1)), pick: (arr) => arr[Math.min(arr.length - 1, Math.floor(g.float(0, arr.length)))] }; },
      /** Publish a named service. Only the owning slot may provide it. */
      provide(name, value) {
        const owner = SERVICE_OWNERS[name] || String(name).split('.')[0];
        if (owner !== slot) { log.warn(`[${id}] provide('${name}'): that service belongs to the ${owner} slot`); return false; }
        services.set(name, tag(value)); return true;
      },
      consume(name, fallback) { return services.has(name) ? services.get(name) : fallback; },
      log: (...a) => log.info(`[${id}]`, ...a),
    };
    return ctx;
  };
  return shared;
}
