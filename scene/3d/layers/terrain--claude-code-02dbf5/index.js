// 3D-03 Terrain and hillsides (slot "terrain").
// Shades the scaffold's shared terrain mesh with one TSL node material and dresses it with a
// field of East Bay house lights. No textures are loaded: every pattern is procedural noise in
// world space, so nothing tiles at any distance. The urban mask is derived at setup from the
// shared DataSF footprints (ctx.geo.buildings), so parks and hills read as vegetation and the
// city floor reads as pavement.
export const meta = {
  id: 'terrain--claude-code-02dbf5',
  slot: 'terrain',
  title: 'Terrain and hillsides',
  version: '1.1.0',
  contract: '3d-1',
};

const LIGHTS_MAX = 20000;

export async function setup(ctx) {
  const { THREE, TSL, geo, uniforms: U } = ctx;
  const {
    Fn, If, float, vec2, vec3, vec4, color, uniform, positionWorld, normalWorld, cameraPosition, mix, smoothstep,
    max, abs, pow, exp, dot, normalize, length, texture, dFdx, dFdy, cross, sign, attribute, saturate, cameraProjectionMatrix, cameraViewMatrix, screenDPR, viewportSize,
  } = TSL;
  const terrain = geo.terrain;
  const water = Number.isFinite(geo.anchors && geo.anchors.waterLevel) ? geo.anchors.waterLevel : 0;
  const disposables = [];

  // ---------------------------------------------------------------- urban mask (from footprints)
  // R: footprint occupancy on an 8 m grid (blocks vs streets); G: blurred building density (city vs park).
  const mask = buildUrbanMask(THREE, geo.buildings);
  if (mask) disposables.push(mask.tex);

  // ---------------------------------------------------------------- per-frame uniforms (own)
  const uDay = uniform(1);
  const uDusk = uniform(0);
  const uNight = uniform(0);
  const uLightsOn = uniform(0);
  const uAfterglow = uniform(new THREE.Vector3(-0.9, 0.2, 0.3));
  const wet = ctx.wetness && ctx.wetness.isNode ? ctx.wetness : (U.rain || float(0));

  // ---------------------------------------------------------------- terrain material
  // One generated 512x512 noise tile whose channels hold different frequencies (R 8+16 cells,
  // G 32+64, B 128, A 4+8 per tile). Three taps at three world scales and rotations give
  // features from 600 m down to 1 cm; mip-mapping averages far detail instead of shimmering,
  // and the incommensurate scales and angles hide any repeat. The two detail taps only run
  // near the camera (explicit gradients, so they are legal inside the branch) and fade out
  // before their cut-off, so there is no seam.
  const noiseTex = makeNoiseTexture(THREE, ctx.rng('noise'));
  disposables.push(noiseTex);
  const P = positionWorld;
  const toCam = cameraPosition.sub(P);
  const dist = length(toCam);
  const V = toCam.div(dist);
  const rot = (a) => { const c = Math.cos(a), s = Math.sin(a); return (q) => vec2(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c))); };
  const R = [rot(0.37), rot(1.91), rot(-0.83)];
  const NEAR_B = 3600, NEAR_C = 450;

  const ground = Fn(() => {
    const N0 = normalize(normalWorld);
    const h = P.y;
    const slope = saturate(float(1).sub(N0.y)); // 0 flat .. ~0.3 at 45 degrees
    const above = h.sub(water);

    // Noise: A (2400 m tile) = 300, 75, 19 and 600 m features; B (30 m) = 3.7 m, 0.9 m, 0.23 m;
    // C (1.2 m) = 15 cm, 4 cm, 1 cm. Values are -1..1.
    const A = texture(noiseTex, R[0](P.xz).div(2400).add(vec2(0.13, 0.71))).sub(0.5).mul(2);
    const uvB = R[1](P.xz).div(30).add(vec2(0.47, 0.29));
    const uvC = R[2](P.xz).div(1.2).add(vec2(0.81, 0.05));
    const gBx = dFdx(uvB), gBy = dFdy(uvB), gCx = dFdx(uvC), gCy = dFdy(uvC);
    const B = vec4(0, 0, 0, 0).toVar();
    const C = vec4(0, 0, 0, 0).toVar();
    If(dist.lessThan(NEAR_B), () => {
      B.assign(texture(noiseTex, uvB).grad(gBx, gBy).sub(0.5).mul(2).mul(smoothstep(NEAR_B, NEAR_B * 0.7, dist)));
      If(dist.lessThan(NEAR_C), () => {
        C.assign(texture(noiseTex, uvC).grad(gCx, gCy).sub(0.5).mul(2).mul(smoothstep(NEAR_C, NEAR_C * 0.65, dist)));
      });
    });

    // Masks -------------------------------------------------------------
    let urban = float(0);
    let lot = float(0);
    if (mask) {
      const muv = vec2(P.x.sub(mask.minX).div(mask.w), P.z.sub(mask.minZ).div(mask.d));
      const inside = smoothstep(0, 0.01, muv.x).mul(smoothstep(1, 0.99, muv.x)).mul(smoothstep(0, 0.01, muv.y)).mul(smoothstep(1, 0.99, muv.y));
      const m = texture(mask.tex, muv);
      urban = smoothstep(0.05, 0.28, m.g).mul(inside);
      lot = m.r.mul(inside);
    }
    // East Bay flats: no footprints there; low ground east of the Bay is town, hills are wild.
    const eastBay = smoothstep(9000, 10500, P.x);
    const ebTown = eastBay.mul(smoothstep(230, 70, h)).mul(smoothstep(-0.5, 0.3, A.a).mul(0.5).add(0.5));
    urban = max(urban, ebTown);

    const macro = A.r.mul(0.65).add(A.g.mul(0.35));
    const scrubRegion = smoothstep(-0.45, 0.25, macro.add(N0.z.mul(-0.45))); // denser on north-ish faces
    const bush = smoothstep(0.05, 0.45, B.r.add(B.g.mul(0.3)).add(scrubRegion.mul(0.9)).sub(0.55));
    const scrubMask = max(bush, scrubRegion.mul(0.25));
    const rock = smoothstep(0.18, 0.4, slope.add(A.b.mul(0.1)));

    // Bump: scrub mounds (3.7 m), clumps (0.9 m), tufts (15 cm) and blades (4 cm).
    const wild = float(1).sub(urban);
    const hb = bush.mul(0.9).add(B.g.mul(0.25)).add(B.b.mul(0.12)).add(C.r.mul(0.03)).add(C.g.mul(0.012)).mul(wild.mul(0.85).add(0.15));
    // Perturb the world normal by the screen-space height gradient (Mikkelsen's bump method).
    const sx = dFdx(P); const sy = dFdy(P);
    const r1 = cross(sy, N0); const r2 = cross(N0, sx);
    const det = dot(sx, r1);
    const grad = sign(det).mul(dFdx(hb).mul(r1).add(dFdy(hb).mul(r2)));
    const N = normalize(abs(det).mul(N0).sub(grad).add(N0.mul(1e-6)));
    const grain = B.b.mul(0.3).add(C.r.mul(0.3)).add(A.b.mul(0.15)).add(0.5);

    // Albedo --------------------------------------------------------------
    // December grass: green after the first rains, straw where it is dry and exposed.
    const grassGreen = mix(color(0x525a34), color(0x636a40), grain);
    const grassStraw = mix(color(0x6e6340), color(0x857652), grain);
    const grass = mix(grassGreen, grassStraw, saturate(A.a.mul(0.9).add(N0.z.mul(0.6)).add(0.45)));
    const scrub = mix(color(0x1d261a), color(0x2d3623), grain.mul(0.7).add(B.g.mul(0.15)));
    const chert = mix(color(0x4a3a33), color(0x5b4a40), grain);
    let veg = mix(grass, scrub, scrubMask);
    veg = mix(veg, chert, rock.mul(0.8));
    // City floor: streets (low occupancy) darker asphalt, lots and sidewalks a touch lighter.
    const asphalt = mix(color(0x26272a), color(0x2f2f31), grain);
    const lotc = mix(color(0x3a3834), color(0x45413b), grain);
    const city = mix(asphalt, lotc, smoothstep(0.15, 0.6, lot));
    let alb = mix(veg, city, urban.mul(0.92));
    // Shore: wet mud and sand in the last meters above the water line.
    const shore = smoothstep(3.0, 0.6, above);
    alb = mix(alb, color(0x2e2a24), shore.mul(0.8));
    // Hydro-flattened Bay floor (at the water line): a dark seabed, in case no water layer covers it.
    alb = mix(alb, color(0x0e1418), smoothstep(0.35, 0.05, above));
    // Wet: darker albedo, sheen added below.
    alb = alb.mul(mix(float(1), float(0.55), wet));

    // Lighting ------------------------------------------------------------
    const Ls = normalize(U.sunDirection);
    const sunUp = smoothstep(-0.02, 0.06, Ls.y);
    const ndl = saturate(dot(N, Ls).add(0.08).div(1.08));
    const sun = U.sunColor.mul(U.sunIntensity).mul(ndl).mul(sunUp);
    const hemi = mix(U.ambientGround, U.ambientSky, N.y.mul(0.5).add(0.5));
    const Lm = normalize(U.moonDirection);
    const moon = U.moonColor.mul(U.moonIntensity).mul(saturate(dot(N, Lm))).mul(smoothstep(-0.02, 0.1, Lm.y));
    // City glow: the lit city below throws a faint warm light up the slopes facing it.
    const glowDir = normalize(vec3(0.62, 0.32, -0.58));
    const near = smoothstep(6000, 1500, dist);
    const cityGlow = color(0xffa060).mul(U.cityLightLevel).mul(U.lightsVisibility).mul(uNight.mul(0.8).add(0.2))
      .mul(saturate(dot(N, glowDir)).mul(0.035).mul(near).add(urban.mul(0.012)));
    // Dusk rim: west-facing and grazing surfaces pick up the afterglow behind the viewer.
    const ag = normalize(uAfterglow);
    const graze = pow(float(1).sub(saturate(dot(N, V))), 2.0);
    const rimCol = mix(U.skyHorizon, color(0xff8a4c).mul(0.5), 0.6);
    // A sheen, not only diffuse: grass blades scatter the low warm light at grazing angles, so
    // it is scaled by a floor added to the albedo and stays readable on dark slopes.
    const rim = rimCol.mul(saturate(dot(N, ag).add(0.15))).mul(graze.mul(1.4).add(0.45)).mul(uDusk).mul(near.mul(0.5).add(0.5))
      .mul(alb.mul(2.6).add(color(0x2a1c12)))
      // hillsides, not pavement: the city floor and flat ground stay darker than the buildings
      .mul(wild.mul(smoothstep(0.0, 0.1, slope).mul(0.6).add(0.4)).mul(0.9).add(0.1));
    let lit = alb.mul(sun.add(hemi).add(moon).add(cityGlow)).add(rim);

    // Wet sheen: Fresnel reflection of the sky on flat, wet ground.
    const fres = pow(float(1).sub(saturate(dot(N, V))), 5).mul(0.9).add(0.04);
    const skyRef = mix(U.skyHorizon, U.skyZenith, 0.3);
    lit = lit.add(skyRef.mul(fres).mul(wet).mul(smoothstep(0.25, 0.02, slope)).mul(0.6));

    // Far ridge: a hint of extra darkness on the crest so it reads as a crisp band.
    const far = smoothstep(9000, 20000, dist);
    lit = lit.mul(mix(float(1), float(0.82), far.mul(smoothstep(150, 400, h))));
    return lit;
  });

  const mat = new THREE.MeshBasicNodeMaterial();
  mat.colorNode = ctx.atmosphere.apply(ground(), positionWorld);
  disposables.push(mat);

  const meshes = [];
  const target = terrain && terrain.mesh;
  if (target) {
    target.traverse((o) => { if (o.isMesh) { meshes.push({ o, prev: o.material }); o.material = mat; } });
  } else ctx.log('no geo.terrain.mesh; nothing to shade');

  // ---------------------------------------------------------------- East Bay house lights
  const lights = makeHouseLights(ctx, terrain, water);
  let quads = null;
  if (lights.count > 0) {
    ctx.emitters.register('terrain.houses', { positions: lights.positions, colors: lights.colors, intensities: lights.intensities, count: lights.count });
    // One merged mesh of screen-aligned quads (4 vertices per light), expanded in the vertex
    // stage to a fixed pixel size. A single plain draw: cheaper than 20k sprite instances.
    const n = lights.count;
    const center = new Float32Array(n * 12), corner = new Float32Array(n * 8), col = new Float32Array(n * 12), dat = new Float32Array(n * 12);
    const index = new Uint32Array(n * 6);
    const cx = [-1, 1, 1, -1], cz = [-1, -1, 1, 1];
    for (let i = 0; i < n; i += 1) {
      for (let k = 0; k < 4; k += 1) {
        const v = 4 * i + k;
        for (let c = 0; c < 3; c += 1) { center[3 * v + c] = lights.positions[3 * i + c]; col[3 * v + c] = lights.colors[3 * i + c]; dat[3 * v + c] = lights.data[3 * i + c]; }
        corner[2 * v] = cx[k]; corner[2 * v + 1] = cz[k];
      }
      const o = 6 * i, v0 = 4 * i;
      index[o] = v0; index[o + 1] = v0 + 1; index[o + 2] = v0 + 2; index[o + 3] = v0; index[o + 4] = v0 + 2; index[o + 5] = v0 + 3;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(center, 3));
    g.setAttribute('corner', new THREE.BufferAttribute(corner, 2));
    g.setAttribute('lcolor', new THREE.BufferAttribute(col, 3));
    g.setAttribute('ldata', new THREE.BufferAttribute(dat, 3)); // intensity, size in px, on-threshold
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(16000, 100, -5000), 20000);
    const aPos = attribute('position', 'vec3'), aCorner = attribute('corner', 'vec2');
    const aCol = attribute('lcolor', 'vec3'), aDat = attribute('ldata', 'vec3');
    const pm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const clip = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(aPos, 1));
    const off = aCorner.mul(aDat.y).mul(screenDPR).div(viewportSize).mul(clip.w);
    pm.vertexNode = clip.add(vec4(off.x, off.y, 0, 0));
    const on = smoothstep(aDat.z, aDat.z.add(0.04), U.cityLightLevel.mul(1.12)).mul(uLightsOn);
    const d2 = dot(aCorner, aCorner);
    const core = exp(d2.mul(-9)).add(exp(d2.mul(-2.5)).mul(0.12)).mul(saturate(float(1).sub(d2)));
    const emit = aCol.mul(aDat.x).mul(core).mul(on);
    // Transmitted emission only: atmosphere(c) - atmosphere(0) keeps the in-scatter out of the additive sum.
    const zero = vec3(0, 0, 0);
    pm.colorNode = max(ctx.atmosphere.apply(emit, aPos).sub(ctx.atmosphere.apply(zero, aPos)), zero);
    quads = new THREE.Mesh(g, pm);
    quads.frustumCulled = false;
    quads.renderOrder = 1;
    ctx.root.add(quads);
    disposables.push(pm, g);
  }

  return {
    update(frame) {
      const c = frame.clock || {};
      const day = c.daylight ?? 1;
      uDay.value = day;
      uNight.value = c.night ?? 0;
      uDusk.value = Math.min(1, Math.max(c.golden ?? 0, (c.twilight ?? 0) * 0.8, (c.blue ?? 0) * 0.6));
      uLightsOn.value = Math.min(1, Math.max(0, 1.15 - day * 1.1));
      const s = frame.light && frame.light.sunDirection ? frame.light.sunDirection.value : null;
      if (s) uAfterglow.value.set(s.x, Math.max(0.12, s.y + 0.2), s.z);
    },
    dispose() {
      for (const m of meshes) m.o.material = m.prev;
      if (quads) ctx.root.remove(quads);
      for (const d of disposables) d.dispose();
    },
  };
}

/** A 512x512 RGBA8 tile of tileable gradient noise, one band per channel:
 * R 8+16 cells, G 32+64, B 128, A 4+8 per tile. */
function makeNoiseTexture(THREE, rng) {
  const S = 512;
  const data = new Uint8Array(S * S * 4);
  const acc = new Float32Array(S * S);
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const bands = [[[8, 0.7], [16, 0.3]], [[32, 0.7], [64, 0.3]], [[128, 1]], [[4, 0.7], [8, 0.3]]];
  for (let ch = 0; ch < 4; ch += 1) {
    acc.fill(0);
    for (const [G, amp] of bands[ch]) {
      const gx = new Float32Array(G * G), gz = new Float32Array(G * G);
      for (let i = 0; i < G * G; i += 1) { const a = rng.float(0, Math.PI * 2); gx[i] = Math.cos(a); gz[i] = Math.sin(a); }
      const cs = S / G;
      for (let y = 0; y < S; y += 1) {
        const iy = Math.floor(y / cs), fy = (y % cs) / cs, y1 = (iy + 1) % G, wy = fade(fy);
        for (let x = 0; x < S; x += 1) {
          const ix = Math.floor(x / cs), fx = (x % cs) / cs, x1 = (ix + 1) % G, wx = fade(fx);
          const k00 = iy * G + ix, k10 = iy * G + x1, k01 = y1 * G + ix, k11 = y1 * G + x1;
          const n00 = gx[k00] * fx + gz[k00] * fy, n10 = gx[k10] * (fx - 1) + gz[k10] * fy;
          const n01 = gx[k01] * fx + gz[k01] * (fy - 1), n11 = gx[k11] * (fx - 1) + gz[k11] * (fy - 1);
          const nx0 = n00 + (n10 - n00) * wx, nx1 = n01 + (n11 - n01) * wx;
          acc[y * S + x] += amp * (nx0 + (nx1 - nx0) * wy);
        }
      }
    }
    // Gradient noise sits in about -0.5..0.5; map to 0..1 with mid at 0.5.
    for (let i = 0; i < S * S; i += 1) data[4 * i + ch] = Math.max(0, Math.min(255, Math.round((acc[i] * 1.5 + 0.5) * 255)));
  }
  const tex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true; tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

/** R = footprint occupancy on an 8 m grid, G = density blurred over ~120 m. RG8 data texture. */
function buildUrbanMask(THREE, b) {
  if (!b || !b.count || !b.vertices) return null;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < b.count; i += 1) {
    const x = b.centroids[2 * i], z = b.centroids[2 * i + 1];
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  minX -= 200; minZ -= 200; maxX += 200; maxZ += 200;
  const cell = 8;
  const W = Math.min(2400, Math.ceil((maxX - minX) / cell));
  const D = Math.min(2400, Math.ceil((maxZ - minZ) / cell));
  const cx = (maxX - minX) / W, cz = (maxZ - minZ) / D;
  const occ = new Float32Array(W * D);
  const v = b.vertices, ro = b.ringOffsets;
  for (let i = 0; i < b.count; i += 1) {
    const s = ro[i], e = ro[i + 1];
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let k = s; k < e; k += 1) { const x = v[2 * k], z = v[2 * k + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const i0 = Math.max(0, Math.floor((x0 - minX) / cx)), i1 = Math.min(W - 1, Math.floor((x1 - minX) / cx));
    const j0 = Math.max(0, Math.floor((z0 - minZ) / cz)), j1 = Math.min(D - 1, Math.floor((z1 - minZ) / cz));
    if (i1 - i0 < 1 && j1 - j0 < 1) { occ[j0 * W + i0] += b.areas[i] / (cx * cz); continue; }
    for (let j = j0; j <= j1; j += 1) {
      const pz = minZ + (j + 0.5) * cz;
      for (let ii = i0; ii <= i1; ii += 1) {
        const px = minX + (ii + 0.5) * cx;
        let inside = false;
        for (let k = s, kk = e - 1; k < e; kk = k, k += 1) {
          const xi = v[2 * k], zi = v[2 * k + 1], xj = v[2 * kk], zj = v[2 * kk + 1];
          if ((zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) inside = !inside;
        }
        if (inside) occ[j * W + ii] = 1;
      }
    }
  }
  // Density: separable box blur, radius 7 cells (~120 m span), twice.
  const blur = (src, r) => {
    const tmp = new Float32Array(W * D); const out = new Float32Array(W * D); const n = 2 * r + 1;
    for (let j = 0; j < D; j += 1) { let acc = 0; for (let i = -r; i <= r; i += 1) acc += src[j * W + Math.min(W - 1, Math.max(0, i))]; for (let i = 0; i < W; i += 1) { tmp[j * W + i] = acc / n; acc += src[j * W + Math.min(W - 1, i + r + 1)] - src[j * W + Math.max(0, i - r)]; } }
    for (let i = 0; i < W; i += 1) { let acc = 0; for (let j = -r; j <= r; j += 1) acc += tmp[Math.min(D - 1, Math.max(0, j)) * W + i]; for (let j = 0; j < D; j += 1) { out[j * W + i] = acc / n; acc += tmp[Math.min(D - 1, j + r + 1) * W + i] - tmp[Math.max(0, j - r) * W + i]; } }
    return out;
  };
  const dens = blur(blur(occ, 7), 7);
  const fine = blur(occ, 1);
  const data = new Uint8Array(W * D * 2);
  for (let k = 0; k < W * D; k += 1) { data[2 * k] = Math.min(255, Math.round(fine[k] * 255)); data[2 * k + 1] = Math.min(255, Math.round(dens[k] * 255)); }
  const tex = new THREE.DataTexture(data, W, D, THREE.RGFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.flipY = false;
  tex.needsUpdate = true;
  return { tex, minX, minZ, w: maxX - minX, d: maxZ - minZ };
}

/** About 20k house lights east of the Bay (plus a few on Treasure Island), densest on the flats. */
function makeHouseLights(ctx, terrain, water) {
  const rng = ctx.rng('houses');
  const bounds = terrain && terrain.bounds ? terrain.bounds : { minX: -6000, maxX: 26000, minZ: -16000, maxZ: 6000 };
  const heightAt = terrain && terrain.heightAt ? terrain.heightAt : () => water;
  const pos = new Float32Array(LIGHTS_MAX * 3);
  const col = new Float32Array(LIGHTS_MAX * 3);
  const inten = new Float32Array(LIGHTS_MAX);
  const data = new Float32Array(LIGHTS_MAX * 3);
  const minX = Math.max(bounds.minX, 6400), maxX = Math.min(bounds.maxX, 24000);
  const minZ = bounds.minZ, maxZ = bounds.maxZ;
  const palette = [[1.0, 0.74, 0.52], [1.0, 0.66, 0.42], [0.96, 0.82, 0.66], [0.72, 0.78, 0.95], [1.0, 0.9, 0.78]];
  const weights = [0.34, 0.24, 0.18, 0.14, 0.10];
  let n = 0;
  for (let tries = 0; tries < 900000 && n < LIGHTS_MAX; tries += 1) {
    let x = rng.float(minX, maxX), z = rng.float(minZ, maxZ);
    const islands = x < 9600;
    // Street-grid alignment: most houses sit on block lines of a district grid.
    const ang = 0.5 + 0.35 * Math.sin(x / 3100) * Math.cos(z / 2700);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    let u = x * ca + z * sa, w = -x * sa + z * ca;
    if (rng.float(0, 1) < 0.62) w = Math.round(w / 92) * 92 + rng.float(-3, 3);
    else if (rng.float(0, 1) < 0.5) u = Math.round(u / 140) * 140 + rng.float(-3, 3);
    x = u * ca - w * sa; z = u * sa + w * ca;
    const h = heightAt(x, z);
    if (!(h > water + 1.2)) continue;
    let p;
    if (islands) p = z < -8200 ? 0.05 : 0.012; // Treasure Island housing, wooded Yerba Buena
    else if (h < 45) p = 0.55;
    else if (h < 140) p = 0.42;
    else if (h < 260) p = 0.22;
    else if (h < 360) p = 0.09;
    else p = 0.03; // ridge-top roads and houses: the thin scatter along the crest
    // Neighborhood clumping, parks and freeways between them.
    const blob = Math.sin(x / 610 + Math.sin(z / 830) * 2.1) * Math.cos(z / 540 + Math.cos(x / 970) * 1.7);
    p *= Math.max(0, 0.55 + 0.6 * blob);
    if (rng.float(0, 1) > p) continue;
    const k = 3 * n;
    pos[k] = x; pos[k + 1] = h + rng.float(2.5, 7); pos[k + 2] = z;
    let r = rng.float(0, 1), ci = 0;
    while (ci < weights.length - 1 && r > weights[ci]) { r -= weights[ci]; ci += 1; }
    const c = palette[ci];
    col[k] = c[0]; col[k + 1] = c[1]; col[k + 2] = c[2];
    const bright = rng.float(0, 1);
    inten[n] = 0.8 + 2.6 * bright * bright;
    data[k] = inten[n];
    data[k + 1] = 2.2 + 2.2 * bright; // sprite size in px (gaussian core plus a faint tight halo)
    data[k + 2] = rng.float(0.05, 0.95); // on-threshold against cityLightLevel
    n += 1;
  }
  return { count: n, positions: pos.subarray(0, 3 * n), colors: col.subarray(0, 3 * n), intensities: inten.subarray(0, n), ["data"]: data.subarray(0, 3 * n) };
}
