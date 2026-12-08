// Karl the Fog (slot "fog", bounty 3D-11).
// A volumetric marine layer drawn as one mesh of camera-facing slabs: every slab samples the same 3D
// density field (tileable 3D noise texture, height falloff, a top surface shaped by two noise scales)
// at its world position, lights it (sky ambient, sun and moon with a one-tap shadow toward the light,
// city glow from a light map baked from the buildings and the shared emitters, a halo around the
// Salesforce crown) and blends it back to front. Real geometry occludes it through the depth test,
// so towers rise out of the layer. The same field, in its cheap low-frequency form, is published as
// atmosphere.medium for every other material. Motion comes only from frame.time: the bank drifts in
// from the west, the top boils slowly, near wisps cross the foreground.
// Cost: 1 draw call for the volume, 1 noise texture (64^3 RGBA8, 1 MB), 1 light map (128^2 RGBA8).
export const meta = {
  id: 'fog--claude-code-547dcb',
  slot: 'fog',
  title: 'Karl the Fog',
  version: '1.0.0',
  contract: '3d-1',
};

const N3 = 64; // noise texture size (tileable)
const NONE = Object.freeze({});
const LM = 128; // city light map size
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Tileable 3D value noise and Worley noise, baked once from the seeded ctx.rng.
function bakeNoise(rng) {
  const data = new Uint8Array(N3 * N3 * N3 * 4);
  const lattice = (period) => {
    const v = new Float32Array(period * period * period);
    for (let i = 0; i < v.length; i += 1) v[i] = rng.float(0, 1);
    return v;
  };
  const periods = [4, 8, 16, 32];
  const lats = periods.map(lattice);
  const lowLat = lattice(2);
  const fade = (t) => t * t * (3 - 2 * t);
  const value = (lat, p, x, y, z) => {
    const fx = (x / N3) * p; const fy = (y / N3) * p; const fz = (z / N3) * p;
    const x0 = Math.floor(fx); const y0 = Math.floor(fy); const z0 = Math.floor(fz);
    const tx = fade(fx - x0); const ty = fade(fy - y0); const tz = fade(fz - z0);
    const at = (i, j, k) => lat[((i % p) * p + (j % p)) * p + (k % p)];
    const x1 = x0 + 1; const y1 = y0 + 1; const z1 = z0 + 1;
    const a = at(x0, y0, z0) + (at(x1, y0, z0) - at(x0, y0, z0)) * tx;
    const b = at(x0, y1, z0) + (at(x1, y1, z0) - at(x0, y1, z0)) * tx;
    const c = at(x0, y0, z1) + (at(x1, y0, z1) - at(x0, y0, z1)) * tx;
    const d = at(x0, y1, z1) + (at(x1, y1, z1) - at(x0, y1, z1)) * tx;
    const e = a + (b - a) * ty; const f = c + (d - c) * ty;
    return e + (f - e) * tz;
  };
  // Worley feature points, periodic.
  const wp = (cells) => {
    const pts = new Float32Array(cells * cells * cells * 3);
    for (let i = 0; i < pts.length; i += 1) pts[i] = rng.float(0, 1);
    return pts;
  };
  const w4 = wp(4); const w8 = wp(8);
  const worley = (pts, cells, x, y, z) => {
    const s = cells / N3;
    const fx = x * s; const fy = y * s; const fz = z * s;
    const cx = Math.floor(fx); const cy = Math.floor(fy); const cz = Math.floor(fz);
    let best = 9;
    for (let i = -1; i <= 1; i += 1) for (let j = -1; j <= 1; j += 1) for (let k = -1; k <= 1; k += 1) {
      const ix = cx + i; const iy = cy + j; const iz = cz + k;
      const wx = ((ix % cells) + cells) % cells; const wy = ((iy % cells) + cells) % cells; const wz = ((iz % cells) + cells) % cells;
      const o = ((wx * cells + wy) * cells + wz) * 3;
      const dx = ix + pts[o] - fx; const dy = iy + pts[o + 1] - fy; const dz = iz + pts[o + 2] - fz;
      const dd = dx * dx + dy * dy + dz * dz;
      if (dd < best) best = dd;
    }
    return 1 - Math.min(1, Math.sqrt(best));
  };
  let o = 0;
  for (let z = 0; z < N3; z += 1) for (let y = 0; y < N3; y += 1) for (let x = 0; x < N3; x += 1) {
    const fbm = (value(lats[0], 4, x, y, z) * 0.5 + value(lats[1], 8, x, y, z) * 0.27
      + value(lats[2], 16, x, y, z) * 0.15 + value(lats[3], 32, x, y, z) * 0.08) / 1.0;
    const wor = worley(w4, 4, x, y, z) * 0.65 + worley(w8, 8, x, y, z) * 0.35;
    const low = value(lowLat, 2, x, y, z) * 0.7 + value(lats[0], 4, x, y, z) * 0.3;
    data[o] = Math.round(clamp01(fbm) * 255);
    data[o + 1] = Math.round(clamp01(wor) * 255);
    data[o + 2] = Math.round(clamp01(low) * 255);
    data[o + 3] = 255;
    o += 4;
  }
  return data;
}

export async function setup(ctx) {
  const { THREE, TSL, geo, uniforms: U } = ctx;
  const {
    Fn, uniform, float, vec2, vec3, vec4, texture, texture3D, attribute, positionLocal, positionWorld,
    cameraPosition, cameraWorldMatrix, cameraNear, cameraFar, viewportDepthTexture, perspectiveDepthToViewZ, logarithmicDepthToViewZ, positionView, smoothstep, mix, exp, max, min, length, normalize, dot, pow, clamp,
  } = TSL;

  // ---- resources -------------------------------------------------------------------------------
  const noiseTex = new THREE.Data3DTexture(bakeNoise(ctx.rng('noise')), N3, N3, N3);
  noiseTex.format = THREE.RGBAFormat; noiseTex.type = THREE.UnsignedByteType;
  noiseTex.minFilter = THREE.LinearFilter; noiseTex.magFilter = THREE.LinearFilter;
  noiseTex.wrapS = noiseTex.wrapT = noiseTex.wrapR = THREE.RepeatWrapping;
  noiseTex.unpackAlignment = 1; noiseTex.needsUpdate = true;

  // City light map: where the city's lights sit, from building footprints (contract geodata),
  // Market Street and any emitters already registered by the city layers (they set up before us).
  const tower = geo.anchors.salesforceTower;
  const lmMin = { x: -4000, z: -16000 }; const lmSize = 22000; // covers the city, the Bay and the East Bay shore
  const acc = new Float32Array(LM * LM);
  const splat = (x, z, w) => {
    const u = ((x - lmMin.x) / lmSize) * LM; const v = ((z - lmMin.z) / lmSize) * LM;
    const i = Math.floor(u); const j = Math.floor(v);
    if (i < 0 || j < 0 || i >= LM || j >= LM) return;
    acc[j * LM + i] += w;
  };
  const b = geo.buildings;
  if (b && b.centroids) {
    const n = b.count || (b.heights ? b.heights.length : 0);
    for (let i = 0; i < n; i += 1) {
      const area = b.areas ? b.areas[i] : 400; const h = b.heights ? b.heights[i] : 10;
      splat(b.centroids[i * 2], b.centroids[i * 2 + 1], Math.sqrt(Math.max(area, 1)) * Math.sqrt(Math.max(h, 3)));
    }
  }
  const ms = geo.anchors.marketStreet && geo.anchors.marketStreet.centerline;
  if (ms) for (let k = 0; k + 1 < ms.length; k += 1) {
    for (let s = 0; s < 40; s += 1) { const t = s / 40; splat(ms[k].x + (ms[k + 1].x - ms[k].x) * t, ms[k].z + (ms[k + 1].z - ms[k].z) * t, 900); }
  }
  try {
    const list = typeof ctx.emitters.list === 'function' ? ctx.emitters.list() : [];
    for (const [, e] of list) {
      if (!e || !e.positions) continue;
      const cnt = Math.min(e.count || 0, Math.floor(e.positions.length / 3));
      for (let i = 0; i < cnt; i += 1) splat(e.positions[i * 3], e.positions[i * 3 + 2], 30 * (e.intensities ? e.intensities[i] : 1));
    }
  } catch (err) { ctx.log('emitter list unavailable, using geodata only', err && err.message); }
  // blur (separable box, 3 passes) and normalize
  const tmp = new Float32Array(LM * LM);
  for (let pass = 0; pass < 3; pass += 1) {
    for (let j = 0; j < LM; j += 1) for (let i = 0; i < LM; i += 1) {
      let s = 0; for (let k = -2; k <= 2; k += 1) { const ii = Math.min(LM - 1, Math.max(0, i + k)); s += acc[j * LM + ii]; } tmp[j * LM + i] = s / 5;
    }
    for (let j = 0; j < LM; j += 1) for (let i = 0; i < LM; i += 1) {
      let s = 0; for (let k = -2; k <= 2; k += 1) { const jj = Math.min(LM - 1, Math.max(0, j + k)); s += tmp[jj * LM + i]; } acc[j * LM + i] = s / 5;
    }
  }
  let mx = 1e-6; for (let i = 0; i < acc.length; i += 1) mx = Math.max(mx, acc[i]);
  const lmData = new Uint8Array(LM * LM * 4);
  for (let i = 0; i < acc.length; i += 1) { const v = Math.round(Math.pow(acc[i] / mx, 0.6) * 255); lmData[i * 4] = v; lmData[i * 4 + 1] = v; lmData[i * 4 + 2] = v; lmData[i * 4 + 3] = 255; }
  const lightMap = new THREE.DataTexture(lmData, LM, LM, THREE.RGBAFormat, THREE.UnsignedByteType);
  lightMap.minFilter = THREE.LinearFilter; lightMap.magFilter = THREE.LinearFilter;
  lightMap.wrapS = lightMap.wrapT = THREE.ClampToEdgeWrapping; lightMap.needsUpdate = true;

  // ---- uniforms (all written in update, nothing new per frame) -----------------------------------------
  const uWind = uniform(new THREE.Vector3()); // far bank drift offset (m)
  const uWindNear = uniform(new THREE.Vector3()); // near wisp drift offset (m)
  const uBoil = uniform(0); // slow vertical evolution of the top
  const uTop = uniform(200); const uTopAmp = uniform(60); const uEdge = uniform(120);
  const uCov = uniform(0.8); const uSigma = uniform(0.004); const uWisp = uniform(0.5);
  const uDark = uniform(1); const uGlow = uniform(1); const uCrown = uniform(1);
  const uHaze = uniform(0.00001); const uMaxH = uniform(400); const uNearMaxH = uniform(400);
  const uTan = uniform(new THREE.Vector2(0.1, 0.18));
  const uAmbTop = uniform(new THREE.Color()); const uAmbLow = uniform(new THREE.Color());
  const crownPos = new THREE.Vector3(tower.base.x, tower.base.y + (tower.crown ? (tower.crown.bottom + tower.crown.top) * 0.5 : tower.height - 15), tower.base.z);
  const uCrownPos = uniform(crownPos);

  // ---- the density field -----------------------------------------------------------------------
  const S1 = vec3(1 / 5200, 1 / 1400, 1 / 5200); // bank scale
  const S2 = vec3(1 / 820, 1 / 300, 1 / 820); // billow scale
  const lowField = (P) => texture3D(noiseTex, P.add(uWind).mul(S1).add(vec3(0, uBoil.mul(0.3), 0)));
  const topAt = (lo, hi) => uTop.add(lo.x.sub(0.5).mul(uTopAmp).mul(2.2)).add(hi.y.sub(0.5).mul(uTopAmp).mul(0.9));

  // full field, used by the volume
  const densityFull = (P) => {
    const lo = lowField(P);
    const hi = texture3D(noiseTex, P.add(uWind.mul(1.35)).mul(S2).add(vec3(uBoil, uBoil.mul(0.5), 0)));
    const ceil = topAt(lo, hi);
    const prof = float(1).sub(smoothstep(ceil.sub(uEdge), ceil, P.y)); // 1 inside, 0 above the ceil
    const gaps = smoothstep(float(1).sub(uCov).sub(0.12), float(1).sub(uCov).add(0.12), lo.z.mul(0.65).add(lo.x.mul(0.35)).add(0.08));
    const billow = prof.mul(gaps).sub(float(1).sub(hi.y).mul(0.55).mul(float(1).sub(prof.mul(0.55))));
    const body = clamp(billow.mul(1.7), 0, 1);
    return { d: body, ceilY: ceil, lo, hi };
  };
  // cheap field (one tap), used by the light shadow tap and by atmosphere.medium
  const densityLow = (P) => {
    const lo = lowField(P);
    const ceil = uTop.add(lo.x.sub(0.5).mul(uTopAmp).mul(2.2));
    const prof = float(1).sub(smoothstep(ceil.sub(uEdge), ceil, P.y));
    const gaps = smoothstep(float(1).sub(uCov).sub(0.12), float(1).sub(uCov).add(0.12), lo.z.mul(0.65).add(lo.x.mul(0.35)).add(0.08));
    return prof.mul(gaps);
  };

  // ---- the volume: camera-facing slabs, one draw call -------------------------------------------
  const sliceCount = ctx.quality === 'low' ? 18 : ctx.quality === 'medium' ? 28 : 40;
  const nearCount = Math.max(4, Math.round(sliceCount * 0.18));
  const dists = [];
  for (let i = 0; i < nearCount; i += 1) dists.push(40 * Math.pow(600 / 40, i / nearCount));
  const farN = sliceCount - nearCount;
  for (let i = 0; i < farN; i += 1) dists.push(600 * Math.pow(38000 / 600, i / (farN - 1)));
  const pos = new Float32Array(sliceCount * 4 * 3); const thick = new Float32Array(sliceCount * 4); const idx = [];
  // back to front in the buffer, so a single draw blends correctly
  for (let s = 0; s < sliceCount; s += 1) {
    const k = sliceCount - 1 - s; const d = dists[k];
    const dn = k + 1 < sliceCount ? dists[k + 1] : d * 1.12; const dp = k > 0 ? dists[k - 1] : d * 0.7;
    const th = (dn - dp) * 0.5;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let c = 0; c < 4; c += 1) { const o = (s * 4 + c) * 3; pos[o] = corners[c][0]; pos[o + 1] = corners[c][1]; pos[o + 2] = d; thick[s * 4 + c] = th; }
    const v = s * 4; idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setAttribute('slabThickness', new THREE.BufferAttribute(thick, 1));
  geom.setIndex(idx);

  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false });
  mat.positionNode = Fn(() => {
    const p = positionLocal; const d = p.z;
    // clip the slab's top edge to the highest point the fog can reach at this distance, so no fill
    // is spent on empty sky (camera up vector = column 1, back vector = column 2 of the world matrix)
    const upY = cameraWorldMatrix.element(1).y.max(0.2); const fwdY = cameraWorldMatrix.element(2).y.negate();
    const yMax = d.mul(uTan.y);
    const yFog = d.lessThan(700).select(uNearMaxH, uMaxH).sub(cameraPosition.y).sub(fwdY.mul(d)).div(upY);
    const yTop = min(yMax, max(yFog, yMax.negate().add(1)));
    const yv = p.y.greaterThan(0).select(yTop, d.mul(uTan.y).negate());
    const view = vec4(p.x.mul(d).mul(uTan.x), yv, d.negate(), 1);
    return cameraWorldMatrix.mul(view).xyz;
  })();

  const slabTh = attribute('slabThickness', 'float');
  const useLogDepth = ctx.renderer && ctx.renderer.logarithmicDepthBuffer === true && ctx.renderer.reversedDepthBuffer !== true;
  const shade = Fn(() => {
    const P = positionWorld;
    const toP = P.sub(cameraPosition); const dist = length(toP); const vdir = toP.div(dist);
    const F = densityFull(P);
    // near wisps crossing the foreground
    const wq = texture3D(noiseTex, P.add(uWindNear).mul(vec3(1 / 210, 1 / 85, 1 / 210)));
    const wisp = smoothstep(0.5, 0.78, wq.x.mul(0.6).add(wq.y.mul(0.4)))
      .mul(smoothstep(30, 90, dist)).mul(float(1).sub(smoothstep(300, 650, dist))).mul(uWisp);
    const dens = F.d.add(wisp.mul(0.35));
    // light
    const hRel = clamp(P.y.sub(F.ceilY.sub(260)).div(260), 0, 1); // 0 deep in the layer, 1 at its top
    const crest = smoothstep(F.ceilY.sub(70), F.ceilY.sub(5), P.y);
    const amb = mix(uAmbLow, uAmbTop, hRel.mul(hRel.mul(-0.4).add(1.4)).clamp(0, 1)).mul(crest.mul(0.35).add(0.8));
    const sunTap = densityLow(P.add(U.sunDirection.mul(220)));
    const sunVis = exp(sunTap.mul(-2.6)).mul(hRel.mul(0.7).add(0.3));
    const cs = dot(vdir, U.sunDirection);
    const g = 0.55; const hg = float(1 - g * g).div(pow(float(1 + g * g).sub(cs.mul(2 * g)), 1.5).mul(12.566));
    const sun = U.sunColor.mul(U.sunIntensity).mul(sunVis).mul(hg.mul(2.2).add(0.06));
    const cm = dot(vdir, U.moonDirection);
    const hgm = float(1 - g * g).div(pow(float(1 + g * g).sub(cm.mul(2 * g)), 1.5).mul(12.566));
    const moon = U.moonColor.mul(U.moonIntensity).mul(exp(densityLow(P.add(U.moonDirection.mul(220))).mul(-2.6))).mul(hgm.mul(2).add(0.08));
    // city glow from below (warm sodium mixed with cool LED), strongest low in the layer
    const lmUV = vec2(P.x.sub(lmMin.x).div(lmSize), P.z.sub(lmMin.z).div(lmSize));
    const lm = texture(lightMap, lmUV).x;
    const glowH = exp(max(P.y.sub(15), 0).div(-240));
    const city = mix(vec3(1.0, 0.56, 0.3), vec3(0.75, 0.8, 1.0), 0.28).mul(pow(lm, float(1.6))).mul(glowH).mul(uGlow);
    // crown halo in the fog
    const dc = P.sub(uCrownPos); const r2 = dot(dc, dc);
    const crown = vec3(0.55, 0.73, 1.0).mul(uCrown).mul(float(1).div(r2.div(110 * 110).add(1)).mul(0.9).add(float(1).div(r2.div(420 * 420).add(1)).mul(0.25)));
    // billow shading: thinner, eroded parts read darker, so the layer keeps its shape at night too
    const relief = F.hi.y.mul(0.8).add(F.lo.x.mul(0.35)).add(0.38);
    const col = amb.mul(relief).add(sun).add(moon).add(city.mul(F.lo.z.mul(0.9).add(0.45))).add(crown).mul(uDark);
    // soft intersection with the scene: the share of this slab's depth interval that lies in front
    // of the opaque surface, read from the depth buffer (handles log and reversed depth)
    const raw = viewportDepthTexture().x;
    const sceneZ = (useLogDepth ? logarithmicDepthToViewZ(raw, cameraNear, cameraFar) : perspectiveDepthToViewZ(raw, cameraNear, cameraFar)).negate();
    const slabZ = positionView.z.negate();
    const soft = clamp(sceneZ.sub(slabZ.sub(slabTh.mul(0.5))).div(slabTh), 0, 1);
    const alpha = float(1).sub(exp(dens.mul(uSigma).mul(slabTh).mul(soft).negate())).clamp(0, 0.985);
    return vec4(col, alpha);
  })();
  mat.colorNode = shade.xyz;
  mat.opacityNode = shade.w;

  const mesh = new THREE.Mesh(geom, mat);
  mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 60;
  ctx.root.add(mesh);

  // ---- atmosphere.medium: the field's cheap form for every other material ---------------------
  const uHazeColor = uniform(new THREE.Color());
  const medium = {
    density: (P) => densityLow(P).mul(uSigma),
    apply(colorNode, posNode = positionWorld) {
      const toP = posNode.sub(cameraPosition); const dist = length(toP);
      const mid = cameraPosition.add(toP.mul(0.5));
      const dh = exp(max(mid.y.sub(20), 0).div(-260));
      const tail = densityLow(posNode).mul(uSigma).mul(0.04);
      const f = float(1).sub(exp(dist.mul(uHaze.mul(dh).add(tail)).negate())).clamp(0, 0.8);
      return mix(colorNode, uHazeColor, f);
    },
    uniforms: { top: uTop, coverage: uCov, sigma: uSigma },
  };
  ctx.provide('atmosphere.medium', medium);

  const ambTmp = new THREE.Color();
  return {
    update(frame) {
      const sky = frame.sky; const bl = sky.blend || NONE; const clock = frame.clock || NONE;
      const cl = bl.clear || 0; const hz = bl.haze || 0; const cd = bl.clouds || 0; const st = bl.storm || 0;
      const fog = sky.fog == null ? 0.3 : sky.fog;
      const hour = (clock.hour || 0) + (clock.minute || 0) / 60;
      const morning = smooth(3.5, 6, hour) * (1 - smooth(9.5, 12, hour));
      const night = clock.night || 0;
      const hourK = 0.78 + 0.3 * night + 0.35 * morning; // thicker at night and in the morning
      const t = frame.time || 0; const ms = sky.motionScale || 1;
      // drift in from the west (+X), a little south to north; near wisps a touch faster
      uWind.value.set(-t * 7.5 * ms, 0, t * 1.6 * ms);
      uWindNear.value.set(-t * 3.2 * ms, -t * 0.25, t * 0.9 * ms);
      uBoil.value = t * 0.0025 * ms;
      uTop.value = 30 * cl + 75 * hz + 195 * cd + 185 * st;
      uTopAmp.value = 18 * cl + 55 * hz + 120 * cd + 110 * st + 20 * (sky.turbulence || 0);
      uEdge.value = 45 * cl + 130 * hz + 170 * cd + 190 * st;
      uCov.value = clamp01((0.18 * cl + 0.62 * hz + 0.78 * cd + 0.88 * st) * (0.7 + 0.6 * fog));
      uSigma.value = (0.00015 * cl + 0.0009 * hz + 0.0036 * cd + 0.0015 * st) * hourK;
      uWisp.value = (0.05 * cl + 0.35 * hz + 1.0 * cd + 0.9 * st) * clamp01(fog * 1.6);
      uHaze.value = (0.000002 * cl + 0.000016 * hz + 0.00003 * cd + 0.000028 * st) * hourK;
      uDark.value = 1 - 0.42 * st;
      // highest fog anywhere: the top, its noise swing, and the near wisps around the viewpoint
      uMaxH.value = uTop.value + uTopAmp.value * 1.7 + 40;
      uNearMaxH.value = uWisp.value > 0.04 ? 100000 : uMaxH.value; // near slabs keep full height for the wisps
      // clear air: the volume is off, the frame stays crisp (medium haze only)
      mesh.visible = uSigma.value * (1 - cl) > 0.00006 || uWisp.value > 0.06;
      const lv = U.lightsVisibility.value; const cll = U.cityLightLevel.value;
      uGlow.value = 1.25 * cll * Math.max(lv, 0.45);
      uCrown.value = 1.4 * (0.35 + 0.65 * night) * Math.max(lv, 0.5);
      // ambient: sky light on the top, darker and bluer deep inside
      ambTmp.copy(U.skyHorizon.value).multiplyScalar(0.55).add(U.ambientSky.value);
      uAmbTop.value.copy(ambTmp).multiplyScalar(1.18);
      uAmbLow.value.copy(ambTmp).multiplyScalar(0.24);
      uAmbLow.value.b += 0.012;
      uHazeColor.value.copy(ambTmp).multiplyScalar(0.8);
      const cam = frame.camera;
      if (cam && cam.isPerspectiveCamera) {
        const ty = Math.tan((cam.fov * Math.PI) / 360) * 1.12;
        uTan.value.set(ty * cam.aspect * 1.04, ty);
      }
    },
    resize() {},
    dispose() {
      ctx.root.remove(mesh); geom.dispose(); mat.dispose(); noiseTex.dispose(); lightMap.dispose();
    },
  };
}
