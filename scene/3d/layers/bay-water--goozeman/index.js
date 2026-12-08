// Through the Fog 3D — Slot: bay-water (3D-04)
// Photorealistic San Francisco Bay water surface & animated broken light reflections.
// TSL node materials only (WebGPU & WebGL2 parity), zero allocations in update().

export const meta = {
  id: 'bay-water--goozeman',
  slot: 'bay-water',
  title: 'San Francisco Bay Water & Reflections',
  version: '1.0.0',
  contract: '3d-1',
};

const MAX_REFLECTORS = 64;

function clampNum(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstepJS(edge0, edge1, x) {
  const t = clampNum((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Signed horizontal distance from (x, z) to an ordered polyline running south->north.
 * Positive on the east (Bay) side of the SF shoreline, negative inland (west).
 */
function signedDistEastOfPolyline(x, z, pts) {
  let minD2 = 1e18;
  let bestSign = 1;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const ax = pts[i].x;
    const az = pts[i].z;
    const bx = pts[i + 1].x;
    const bz = pts[i + 1].z;
    const abx = bx - ax;
    const abz = bz - az;
    const len2 = abx * abx + abz * abz;
    const t = len2 > 1e-6 ? clampNum(((x - ax) * abx + (z - az) * abz) / len2, 0, 1) : 0;
    const px = ax + abx * t;
    const pz = az + abz * t;
    const dx = x - px;
    const dz = z - pz;
    const d2 = dx * dx + dz * dz;
    if (d2 < minD2) {
      minD2 = d2;
      const cross = abx * (z - az) - abz * (x - ax);
      bestSign = cross >= 0 ? 1 : -1;
    }
  }
  return bestSign * Math.sqrt(minD2);
}

/**
 * Build an adaptive subdivided Bay surface geometry with soft shoreline & depth attributes.
 * Keeps triangle count well below 60k (high ~34k, medium ~20k, low ~11k) in 1 draw call.
 */
function buildBayGeometry(THREE, geo, quality) {
  const anchors = geo.anchors || {};
  const waterLevel = Number.isFinite(anchors.waterLevel) ? anchors.waterLevel : 0;
  const isPlaceholder = Boolean(geo.terrain && geo.terrain.placeholder);
  const heightAt = geo.terrain && typeof geo.terrain.heightAt === 'function'
    ? geo.terrain.heightAt
    : () => 0;

  // Extended SF eastern shoreline polyline (south -> north -> Golden Gate)
  const rawShore = Array.isArray(anchors.shoreline) && anchors.shoreline.length >= 2
    ? anchors.shoreline
    : [
      { x: 5307, z: -1892 },
      { x: 5307, z: -3006 },
      { x: 5219, z: -3896 },
      { x: 4867, z: -4731 },
      { x: 3283, z: -6123 },
    ];

  const sfShore = [
    { x: rawShore[0].x + 250, z: 7800 },
    { x: rawShore[0].x + 120, z: 2200 },
    ...rawShore.map((p) => ({ x: p.x, z: p.z })),
    { x: 1400, z: -6450 },
    { x: -1600, z: -6350 },
  ];

  // East Bay coastline (Alameda -> Oakland -> Emeryville -> Berkeley -> Richmond)
  const toLocal = typeof geo.toLocal === 'function' ? geo.toLocal : null;
  const ebPt = (lat, lon, fx, fz) => (toLocal ? toLocal(lat, lon, 0) : { x: fx, z: fz });
  const eastShore = [
    ebPt(37.735, -122.255, 16900, 1990),
    ebPt(37.775, -122.275, 15200, -2450),
    ebPt(37.805, -122.305, 12520, -5780),
    ebPt(37.824, -122.298, 13140, -7900),
    ebPt(37.844, -122.298, 13140, -10120),
    ebPt(37.874, -122.306, 12440, -13460),
    ebPt(37.916, -122.362, 7500, -18130),
  ];

  const yb = anchors.yerbaBuena && anchors.yerbaBuena.center
    ? anchors.yerbaBuena.center
    : { x: 7385, z: -6390 };

  const nx = quality === 'low' ? 84 : quality === 'medium' ? 116 : 156;
  const nz = quality === 'low' ? 72 : quality === 'medium' ? 100 : 136;

  // Non-uniform spacing concentrated around Central Bay, SF shoreline & Bay Bridge
  const xs = new Float32Array(nx + 1);
  const zs = new Float32Array(nz + 1);
  for (let i = 0; i <= nx; i += 1) {
    const u = i / nx;
    const warped = u + 0.14 * Math.sin(u * Math.PI * 2 - 0.55) * (1 - u);
    const t = clampNum(warped, 0, 1);
    xs[i] = 1400 + t * 22600; // 1,400 m .. 24,000 m
  }
  for (let j = 0; j <= nz; j += 1) {
    const v = j / nz;
    const s = (v - 0.5) * 2;
    const warped = 0.5 + 0.5 * (0.68 * s + 0.32 * s * s * s);
    zs[j] = -22000 + clampNum(warped, 0, 1) * 29500; // -22,000 m .. +7,500 m
  }

  const vCount = (nx + 1) * (nz + 1);
  const positions = new Float32Array(vCount * 3);
  const shoreAttr = new Float32Array(vCount * 4);
  const insideMask = new Uint8Array(vCount);

  // Sit cleanly at waterLevel on real terrain; on the reference stub sit just above its 0.5m placeholder plane.
  const waterY = waterLevel + (isPlaceholder ? 0.85 : 0.06);

  for (let j = 0; j <= nz; j += 1) {
    const z = zs[j];
    for (let i = 0; i <= nx; i += 1) {
      const x = xs[i];
      const idx = j * (nx + 1) + i;
      const h = heightAt(x, z);
      const dSF = signedDistEastOfPolyline(x, z, sfShore);
      const dEB = -signedDistEastOfPolyline(x, z, eastShore);
      const distYB = Math.hypot(x - yb.x, z - yb.z);
      const ybCalm = smoothstepJS(240, 740, distYB);

      let shoreAlpha;
      let depthNorm;
      let coastProx;

      if (isPlaceholder) {
        // Soft SF waterfront contact + ultra-smooth atmospheric feather into far East Bay horizon (zero hard seam!)
        const sfFade = smoothstepJS(-40, 160, dSF);
        const bowlFade = smoothstepJS(3.0, 0.2, h - waterLevel);
        const ebFade = smoothstepJS(-2600, 1800, dEB);
        shoreAlpha = sfFade * bowlFade * ebFade;
        depthNorm = clampNum(Math.min(Math.max(0, dSF), Math.max(0, dEB + 1400)) / 1400, 0, 1) * ybCalm;
        coastProx = 1 - clampNum(Math.min(Math.max(0, dSF), Math.max(0, dEB + 400)) / 420, 0, 1);
        insideMask[idx] = (dSF > -380 && h < waterLevel + 18 && dEB > -3200) ? 1 : 0;
      } else {
        // Real USGS 3DEP terrain: soft depth-based shoreline fade with zero hard polygon seam.
        const depth = waterLevel - h;
        const elevFade = smoothstepJS(-1.8, 1.4, depth);
        const sfGuard = smoothstepJS(-420, 40, dSF);
        shoreAlpha = elevFade * sfGuard;
        depthNorm = clampNum(depth / 12.0, 0, 1) * ybCalm;
        coastProx = 1 - smoothstepJS(0.0, 3.2, depth);
        insideMask[idx] = (dSF > -650 && h < waterLevel + 24) ? 1 : 0;
      }

      const p3 = idx * 3;
      positions[p3] = x;
      positions[p3 + 1] = waterY;
      positions[p3 + 2] = z;

      const s4 = idx * 4;
      shoreAttr[s4] = shoreAlpha;
      shoreAttr[s4 + 1] = depthNorm;
      shoreAttr[s4 + 2] = coastProx;
      shoreAttr[s4 + 3] = ybCalm;
    }
  }

  // Emit only Bay-relevant quads
  const maxIndices = nx * nz * 6;
  const rawIdx = new Uint32Array(maxIndices);
  let ptr = 0;
  for (let j = 0; j < nz; j += 1) {
    for (let i = 0; i < nx; i += 1) {
      const a = j * (nx + 1) + i;
      const b = a + 1;
      const c = a + (nx + 1);
      const d = c + 1;
      if ((insideMask[a] | insideMask[b] | insideMask[c] | insideMask[d]) === 0) continue;
      rawIdx[ptr++] = a;
      rawIdx[ptr++] = c;
      rawIdx[ptr++] = b;
      rawIdx[ptr++] = b;
      rawIdx[ptr++] = c;
      rawIdx[ptr++] = d;
    }
  }

  const indices = rawIdx.subarray(0, ptr);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aShore', new THREE.BufferAttribute(shoreAttr, 4));
  geom.setIndex(new THREE.BufferAttribute(indices, 1));
  geom.computeBoundingBox();
  geom.computeBoundingSphere();

  return { geom, waterY, triCount: ptr / 3 };
}

/**
 * Precompute architectural reflection anchors from geo.anchors & East Bay coastline.
 * Organically clustered around real Bay landmarks: Bay Bridge West/East spans,
 * Salesforce Tower crown, Ferry Building / Embarcadero piers, Yerba Buena,
 * Port of Oakland cranes, Emeryville, and Berkeley Marina.
 */
function buildArchitecturalReflectors(geo, rng) {
  const a = geo.anchors || {};
  const toLocal = typeof geo.toLocal === 'function' ? geo.toLocal : null;
  const list = [];

  const push = (x, y, z, radius, r, g, b, intensity, group) => {
    list.push({ x, y, z, radius, r, g, b, intensity, group });
  };

  // 1. Bay Bridge West Span (Hero reflection curtain: 4 towers + Bay Lights white LED cables + warm amber deck)
  const bbw = a.bayBridgeWest;
  if (bbw && Array.isArray(bbw.towers)) {
    const th = bbw.towerHeight || 160;
    for (let i = 0; i < bbw.towers.length; i += 1) {
      const tw = bbw.towers[i];
      // Crisp cool-white Bay Bridge tower LED column (#dad7e3 -> #eef2ff)
      push(tw.x, th * 0.78, tw.z, 26, 0.88, 0.91, 1.0, 3.3, 'bridge');
      if (i === 1 || i === 3) {
        // Warm amber-gold roadway & pier wash under key towers
        push(tw.x + 25, 58, tw.z - 18, 44, 0.98, 0.72, 0.40, 2.0, 'bridge');
      }
    }
    // Suspension cable LED midpoints between towers (Bay Lights shimmer!)
    for (let i = 0; i < bbw.towers.length - 1; i += 2) {
      const t0 = bbw.towers[i];
      const t1 = bbw.towers[i + 1];
      const cx = (t0.x + t1.x) * 0.5;
      const cz = (t0.z + t1.z) * 0.5;
      push(cx, 102, cz, 34, 0.86, 0.90, 1.0, 2.4, 'bridge');
    }
  }

  // 2. Bay Bridge East Span (Signature white SAS tower + sweeping curved roadway deck toward Oakland)
  const bbe = a.bayBridgeEast;
  if (bbe && bbe.tower) {
    const th = bbe.towerHeight || 160;
    push(bbe.tower.x, th * 0.82, bbe.tower.z, 30, 0.92, 0.95, 1.0, 3.4, 'bridge');
  }
  if (bbe && Array.isArray(bbe.deck) && bbe.deck.length >= 2) {
    for (let s = 0; s < bbe.deck.length - 1; s += 1) {
      const d0 = bbe.deck[s];
      const d1 = bbe.deck[s + 1];
      const steps = 2;
      for (let k = 1; k <= steps; k += 1) {
        const f = k / (steps + 1);
        const dx = d0.x + (d1.x - d0.x) * f;
        const dy = (d0.y || 34) + ((d1.y || 22) - (d0.y || 34)) * f + 10;
        const dz = d0.z + (d1.z - d0.z) * f;
        const isWarm = (k + s) % 2 === 0;
        push(
          dx, dy, dz, 40,
          isWarm ? 0.98 : 0.88,
          isWarm ? 0.74 : 0.91,
          isWarm ? 0.42 : 1.0,
          isWarm ? 1.65 : 1.55,
          'bridge'
        );
      }
    }
  }

  // 3. Salesforce Tower Crown blue-white LED reflection aura on the Central Bay behind Embarcadero
  const sf = a.salesforceTower;
  if (sf && sf.base) {
    const crownY = (sf.base.y || 8) + (sf.height || 326) * 0.94;
    push(sf.base.x, crownY, sf.base.z, 44, 0.55, 0.75, 1.0, 2.4, 'crown');
    push(sf.base.x + 2950, 95, sf.base.z - 2800, 56, 0.42, 0.68, 1.0, 1.8, 'crown');
  }

  // 4. Ferry Building & SF Embarcadero Waterfront Piers (warm amber-gold harbor shimmer)
  const fb = a.ferryBuilding;
  if (fb) {
    push(fb.x + 280, 68, fb.z - 220, 42, 0.98, 0.75, 0.44, 1.9, 'waterfront');
  }
  if (Array.isArray(a.shoreline) && a.shoreline.length >= 4) {
    for (let i = 2; i <= 3; i += 1) {
      const sp = a.shoreline[i];
      push(sp.x + 180, 32 + rng.float(0, 16), sp.z - 140, 46, 0.96, 0.70, 0.42, 1.35, 'waterfront');
    }
  }

  // 5. Yerba Buena & Treasure Island Shoreline Cluster
  const yb = a.yerbaBuena && a.yerbaBuena.center;
  if (yb) {
    push(yb.x - 190, 42, yb.z + 110, 44, 0.98, 0.74, 0.44, 1.6, 'island');
    push(yb.x - 120, 28, yb.z - 520, 52, 0.90, 0.85, 0.74, 1.35, 'island');
  }

  // 6. East Bay Shoreline — organically clustered (Port of Oakland cranes, Emeryville, Berkeley Marina)
  const eastClusters = [
    [37.801, -122.314, 72, 44, 0.95, 0.88, 0.76, 1.90], // Port of Oakland cranes white-gold
    [37.808, -122.316, 56, 52, 0.96, 0.72, 0.40, 1.75], // Port of Oakland sodium
    [37.827, -122.301, 68, 48, 0.98, 0.74, 0.44, 1.80], // Emeryville peninsula
    [37.834, -122.300, 78, 46, 0.92, 0.86, 0.96, 1.60], // Emeryville towers
    [37.857, -122.307, 46, 58, 0.96, 0.72, 0.44, 1.25], // Aquatic Park / South Berkeley
    [37.866, -122.314, 52, 48, 0.98, 0.78, 0.48, 1.45], // Berkeley Marina
    [37.878, -122.312, 48, 60, 0.95, 0.74, 0.48, 1.15], // North Berkeley / Albany shore
    [37.898, -122.342, 52, 56, 0.96, 0.78, 0.54, 1.05], // Point Isabel / Richmond
  ];

  if (toLocal) {
    for (let i = 0; i < eastClusters.length; i += 1) {
      const [lat, lon, elev, rad, r, g, b, inten] = eastClusters[i];
      const p = toLocal(lat, lon, elev);
      const jx = rng.float(-90, 90);
      const jz = rng.float(-90, 90);
      push(p.x + jx, p.y, p.z + jz, rad + rng.float(-6, 12), r, g, b, inten, 'eastbay');
    }
  }

  return list;
}

export async function setup(ctx) {
  const { THREE, TSL, geo, uniforms, quality } = ctx;
  const rng = ctx.rng('bay-water');

  const {
    Fn, Loop, uniform, texture, attribute,
    float, int, vec2, vec3, vec4,
    mix, smoothstep, pow, exp, sin, cos, fract, floor, max, dot, cross, normalize, length, reflect, inverseSqrt,
    positionWorld, cameraPosition,
  } = TSL;

  // 1. Build adaptive Bay surface mesh (1 draw call, ~27k tris at high quality)
  const { geom, waterY } = buildBayGeometry(THREE, geo, quality);

  // 2. Precompute architectural reflection anchors & allocate 64x2 RGBA Float DataTexture (2 KB)
  const anchorsList = buildArchitecturalReflectors(geo, rng);
  const activeSlots = quality === 'low' ? 14 : quality === 'medium' ? 22 : 30;

  const texData = new Float32Array(MAX_REFLECTORS * 2 * 4);
  const emitterTex = new THREE.DataTexture(texData, MAX_REFLECTORS, 2, THREE.RGBAFormat, THREE.FloatType);
  emitterTex.minFilter = THREE.NearestFilter;
  emitterTex.magFilter = THREE.NearestFilter;
  emitterTex.wrapS = THREE.ClampToEdgeWrapping;
  emitterTex.wrapT = THREE.ClampToEdgeWrapping;
  emitterTex.generateMipmaps = false;
  emitterTex.needsUpdate = true;

  // Pre-allocated scratch buffers for zero-allocation live emitter packing in update()
  const livePosX = new Float32Array(MAX_REFLECTORS);
  const livePosY = new Float32Array(MAX_REFLECTORS);
  const livePosZ = new Float32Array(MAX_REFLECTORS);
  const liveRad = new Float32Array(MAX_REFLECTORS);
  const liveColR = new Float32Array(MAX_REFLECTORS);
  const liveColG = new Float32Array(MAX_REFLECTORS);
  const liveColB = new Float32Array(MAX_REFLECTORS);
  const liveScore = new Float32Array(MAX_REFLECTORS);
  const liveInten = new Float32Array(MAX_REFLECTORS);

  function writeSlot(slotIdx, x, y, z, rad, r, g, b, inten) {
    const o0 = slotIdx * 4;
    const o1 = (MAX_REFLECTORS + slotIdx) * 4;
    texData[o0] = x;
    texData[o0 + 1] = y;
    texData[o0 + 2] = z;
    texData[o0 + 3] = rad;
    texData[o1] = r;
    texData[o1 + 1] = g;
    texData[o1 + 2] = b;
    texData[o1 + 3] = inten;
  }

  let lastEmitterCount = -1;
  let initializedTex = false;

  /**
   * Pack live ctx.emitters (supporting both stub list() and 3D-00 packed buffer)
   * together with Bay architectural reflection anchors into the 64x2 texture.
   * Strictly zero heap allocations.
   */
  function syncReflectors(cityWeight, forceRefresh) {
    const emitterApi = ctx.emitters;
    const totalCount = emitterApi && Number.isFinite(emitterApi.count) ? emitterApi.count : 0;
    if (initializedTex && !forceRefresh && totalCount === lastEmitterCount && totalCount === 0) {
      return;
    }
    lastEmitterCount = totalCount;
    initializedTex = true;

    let liveUsed = 0;
    const maxLiveSlots = Math.min(activeSlots - 8, 28);

    if (totalCount > 0 && emitterApi) {
      for (let k = 0; k < maxLiveSlots; k += 1) {
        liveScore[k] = 0;
      }

      const considerEmitter = (ex, ey, ez, cr, cg, cb, inten) => {
        if (ey < waterY + 3 || inten <= 0.02) return;
        if (ex < 2200 || ex > 23000 || ez < -21000 || ez > 6000) return;
        const hBoost = 1 + Math.min(ey, 340) * 0.012;
        const distCam = Math.hypot(ex, ez) + 500;
        const score = (inten * hBoost * 6500) / distCam;

        for (let k = 0; k < liveUsed; k += 1) {
          const dx = livePosX[k] - ex;
          const dz = livePosZ[k] - ez;
          if (dx * dx + dz * dz < 140 * 140) {
            if (score > liveScore[k]) {
              livePosX[k] = livePosX[k] * 0.65 + ex * 0.35;
              livePosY[k] = Math.max(livePosY[k], ey);
              livePosZ[k] = livePosZ[k] * 0.65 + ez * 0.35;
              liveColR[k] = liveColR[k] * 0.6 + cr * 0.4;
              liveColG[k] = liveColG[k] * 0.6 + cg * 0.4;
              liveColB[k] = liveColB[k] * 0.6 + cb * 0.4;
              liveScore[k] = score;
            }
            liveInten[k] = Math.min(3.4, liveInten[k] + inten * 0.18);
            liveRad[k] = Math.min(68, liveRad[k] + 2.5);
            return;
          }
        }

        if (liveUsed < maxLiveSlots) {
          const k = liveUsed;
          liveUsed += 1;
          livePosX[k] = ex;
          livePosY[k] = ey;
          livePosZ[k] = ez;
          liveRad[k] = 28;
          liveColR[k] = cr;
          liveColG[k] = cg;
          liveColB[k] = cb;
          liveScore[k] = score;
          liveInten[k] = Math.min(3.0, inten * 1.5);
        } else {
          let minIdx = 0;
          let minVal = liveScore[0];
          for (let k = 1; k < maxLiveSlots; k += 1) {
            if (liveScore[k] < minVal) {
              minVal = liveScore[k];
              minIdx = k;
            }
          }
          if (score > minVal) {
            livePosX[minIdx] = ex;
            livePosY[minIdx] = ey;
            livePosZ[minIdx] = ez;
            liveRad[minIdx] = 28;
            liveColR[minIdx] = cr;
            liveColG[minIdx] = cg;
            liveColB[minIdx] = cb;
            liveScore[minIdx] = score;
            liveInten[minIdx] = Math.min(3.0, inten * 1.5);
          }
        }
      };

      // Path A: Stub / list() API
      if (typeof emitterApi.list === 'function') {
        const entries = emitterApi.list();
        for (let eIdx = 0; eIdx < entries.length; eIdx += 1) {
          const data = entries[eIdx] && entries[eIdx][1];
          if (!data || !data.positions || !data.count) continue;
          const pos = data.positions;
          const col = data.colors;
          const ints = data.intensities;
          const cnt = data.count;
          const stride = cnt > 400 ? Math.max(1, Math.floor(cnt / 400)) : 1;
          for (let i = 0; i < cnt; i += stride) {
            const p3 = i * 3;
            const ex = pos[p3];
            const ey = pos[p3 + 1];
            const ez = pos[p3 + 2];
            const cr = col ? col[p3] : 1.0;
            const cg = col ? col[p3 + 1] : 0.85;
            const cb = col ? col[p3 + 2] : 0.65;
            const inten = ints ? ints[i] : 1.0;
            considerEmitter(ex, ey, ez, cr, cg, cb, inten);
          }
        }
      } else if (emitterApi.buffer) {
        // Path B: Packed emitter buffer from 3D-00 scaffold
        const buf = emitterApi.buffer;
        const arr = buf.array || (buf instanceof Float32Array ? buf : null);
        if (arr && arr.length >= 8) {
          const itemStride = Math.max(6, Math.round(arr.length / Math.max(1, totalCount)));
          const cnt = Math.min(totalCount, Math.floor(arr.length / itemStride));
          const step = cnt > 600 ? Math.max(1, Math.floor(cnt / 600)) : 1;
          for (let i = 0; i < cnt; i += step) {
            const o = i * itemStride;
            const ex = arr[o];
            const ey = arr[o + 1];
            const ez = arr[o + 2];
            const cr = itemStride >= 8 ? arr[o + 4] : arr[o + 3];
            const cg = itemStride >= 8 ? arr[o + 5] : arr[o + 4];
            const cb = itemStride >= 8 ? arr[o + 6] : arr[o + 5];
            const inten = itemStride >= 8 ? arr[o + 7] : (arr[o + 3] || 1.0);
            considerEmitter(ex, ey, ez, cr, cg, cb, inten);
          }
        }
      }
    }

    let slot = 0;
    for (let k = 0; k < liveUsed && slot < activeSlots; k += 1) {
      writeSlot(
        slot,
        livePosX[k], livePosY[k], livePosZ[k], liveRad[k],
        liveColR[k], liveColG[k], liveColB[k], liveInten[k]
      );
      slot += 1;
    }

    const anchorAtten = totalCount > 200 ? 0.35 : 1.0;
    const anchorScale = cityWeight * anchorAtten;
    for (let i = 0; i < anchorsList.length && slot < activeSlots; i += 1) {
      const a = anchorsList[i];
      writeSlot(
        slot,
        a.x, a.y, a.z, a.radius,
        a.r, a.g, a.b, a.intensity * anchorScale
      );
      slot += 1;
    }

    for (; slot < MAX_REFLECTORS; slot += 1) {
      writeSlot(slot, 0, -1000, 0, 10, 0, 0, 0, 0);
    }

    emitterTex.needsUpdate = true;
  }

  // Layer-owned TSL uniforms (mutated cleanly in update() with zero allocations)
  const uWaveTime = uniform(0);
  const uTurbulence = uniform(0.3);
  const uDaylight = uniform(0);
  const uGolden = uniform(0);
  const uTwilight = uniform(0);
  const uBlue = uniform(0);
  const uNight = uniform(1);
  const uSunVis = uniform(0.95);
  const uFog = uniform(0.05);

  const wetnessNode = ctx.wetness || uniforms.rain;
  const scatteringSvc = ctx.consume('atmosphere.scattering', null);

  // Analytical 2D sharpened Gerstner-like wave: returns vec3(dHdx, dHdz, height)
  const evalWave = Fn(([pos, dir, freq, speed, amp, timeVal, phaseOff]) => {
    const ph = dot(pos, dir).mul(freq).add(timeVal.mul(speed)).add(phaseOff);
    const s = sin(ph);
    const c = cos(ph);
    const steep = c.mul(freq).mul(amp).mul(float(1.0).add(s.mul(0.38)));
    const h = s.mul(0.5).add(0.5);
    return vec3(dir.x.mul(steep), dir.y.mul(steep), h.mul(amp));
  });

  // Procedural expanding rain-drop concentric ring normal perturbation
  const evalRainLayer = Fn(([pos, cellSize, timeVal, seedOff]) => {
    const scaled = pos.div(cellSize);
    const cell = floor(scaled);
    const local = fract(scaled).sub(0.5);
    const h1 = fract(sin(dot(cell.add(seedOff), vec2(127.1, 311.7))).mul(43758.5453));
    const h2 = fract(sin(dot(cell.add(seedOff), vec2(269.5, 183.3))).mul(43758.5453));
    const center = vec2(h1.sub(0.5).mul(0.55), h2.sub(0.5).mul(0.55));
    const delta = local.sub(center);
    const dist = length(delta).max(0.001);
    const age = fract(timeVal.mul(0.68).add(h1.mul(6.283)));
    const ringR = age.mul(0.46);
    const dRing = dist.sub(ringR).mul(14.0);
    const band = exp(dRing.mul(dRing).negate());
    const ripple = cos(dist.sub(ringR).mul(38.0)).mul(band).mul(float(1.0).sub(age));
    const dir = delta.div(dist);
    return dir.mul(ripple);
  });

  // Main TSL water fragment evaluation
  const waterShader = Fn(() => {
    const wPos = positionWorld;
    const pXZ = wPos.xz;
    const shore = attribute('aShore', 'vec4');
    const shoreAlpha = shore.x;
    const depthNorm = shore.y;
    const coastProx = shore.z;
    const ybCalm = shore.w;

    const toCam = cameraPosition.sub(wPos);
    const camDist = length(toCam).max(1.0);
    const V = toCam.div(camDist);

    // Distance attenuation tuned for 6–18 km Twin Peaks long-lens perspective
    const detailNear = exp(camDist.mul(-0.000085)).clamp(0.14, 1.0);
    const microNear = exp(camDist.mul(-0.00016)).clamp(0.0, 1.0);

    // Organic Golden Gate tidal slicks & wind lanes (broad glossy bands vs ruffled wind patches)
    const slickP1 = dot(pXZ, vec2(0.0016, 0.0011)).add(uWaveTime.mul(0.032));
    const slickP2 = dot(pXZ, vec2(-0.0008, 0.0021)).sub(uWaveTime.mul(0.022));
    const slickP3 = dot(pXZ, vec2(0.0031, -0.0019)).add(uWaveTime.mul(0.045));
    const slickWave = sin(slickP1).mul(0.48).add(sin(slickP2).mul(0.34)).add(sin(slickP3).mul(0.18));
    const slickNorm = slickWave.mul(0.5).add(0.5);
    const slickFactor = mix(float(0.52), float(1.32), slickNorm);
    const calmSlick = mix(slickFactor, float(1.12), uniforms.storm.mul(0.72));

    // Continuous weather-driven wave energy
    const shoreCalm = mix(float(0.35), float(1.0), depthNorm.mul(ybCalm));
    const weatherAmp = float(0.58).add(uTurbulence.mul(0.78)).add(uniforms.storm.mul(1.35));
    const waveScale = weatherAmp.mul(shoreCalm).mul(calmSlick);

    // Organic domain warp so waves never align into synthetic stripes
    const warpX = sin(dot(pXZ, vec2(0.0052, 0.0029)).add(uWaveTime.mul(0.16))).mul(22.0);
    const warpZ = cos(dot(pXZ, vec2(-0.0031, 0.0059)).sub(uWaveTime.mul(0.14))).mul(22.0);
    const pWarped = pXZ.add(vec2(warpX, warpZ));

    // 5-octave directional Bay waves (exact analytical slopes, tuned for 6–18 km perspective)
    // Macro swells from Golden Gate (WNW & NW)
    const w1 = evalWave(pXZ, normalize(vec2(0.84, 0.54)), float(0.019), float(0.40), float(2.15).mul(waveScale), uWaveTime, float(0.4));
    const w2 = evalWave(pXZ, normalize(vec2(0.62, -0.78)), float(0.032), float(0.54), float(1.48).mul(waveScale), uWaveTime, float(2.1));
    // Meso wind chop & capillary shimmer (horizontal striations & wave-face Fresnel contrast)
    const w3 = evalWave(pWarped, normalize(vec2(0.74, -0.67)), float(0.066), float(0.86), float(1.05).mul(waveScale).mul(detailNear), uWaveTime, float(1.3));
    const w4 = evalWave(pWarped, normalize(vec2(0.32, -0.95)), float(0.118), float(1.18), float(0.68).mul(waveScale).mul(detailNear), uWaveTime, float(4.2));
    const w5 = evalWave(pWarped, normalize(vec2(0.92, 0.39)), float(0.245), float(1.62), float(0.38).mul(waveScale).mul(detailNear), uWaveTime, float(5.7));

    const slopeSum = vec2(
      w1.x.add(w2.x).add(w3.x).add(w4.x).add(w5.x),
      w1.y.add(w2.y).add(w3.y).add(w4.y).add(w5.y)
    ).toVar();

    // Normalized wave crest height for storm dark-ridge & wind-whipped whitecap flecks
    const crestSum = w1.z.add(w2.z).add(w3.z).add(w4.z).div(float(4.8).mul(waveScale.max(0.25))).clamp(0.0, 1.0);

    // Rain-drop expanding concentric ripples on closer Bay water (streamlined 1-layer cellular ring)
    const rainStrength = max(uniforms.rain, wetnessNode).clamp(0.0, 1.0);
    const rainA = evalRainLayer(pXZ, float(15.0), uWaveTime, vec2(1.7, 3.1));
    const rainSlope = rainA.mul(rainStrength).mul(microNear).mul(0.36);
    slopeSum.addAssign(rainSlope);

    // Perturbed world-space water normal
    const N = normalize(vec3(slopeSum.x.negate(), float(1.0), slopeSum.y.negate()));

    // Physically-motivated Schlick Fresnel (F0 = 0.02) at Twin Peaks grazing angle
    const NdotV = max(dot(N, V), float(0.015));
    const roughness = float(0.10)
      .add(uTurbulence.mul(0.14))
      .add(uniforms.storm.mul(0.38))
      .add(rainStrength.mul(0.12))
      .clamp(0.08, 0.78);

    const f0 = float(0.02);
    const oneMinusNdotV = float(1.0).sub(NdotV).clamp(0.0, 1.0);
    const f2 = oneMinusNdotV.mul(oneMinusNdotV);
    const fresnelRaw = f0.add(float(1.0).sub(f0).mul(f2.mul(f2).mul(oneMinusNdotV)));
    // Slight roughness softening so wave faces drop into deep dark obsidian water while grazing crests catch sky
    const fresnel = mix(fresnelRaw.mul(0.88), fresnelRaw.mul(0.62).add(0.05), roughness);

    // Sky reflection direction & multi-band sky gradient
    const R = reflect(V.negate(), N);
    const rY = max(R.y, float(0.002));
    const elevT = pow(rY.mul(3.8).clamp(0.0001, 1.0), float(0.58));

    let skyReflBase;
    if (scatteringSvc && typeof scatteringSvc.sampleSky === 'function') {
      skyReflBase = scatteringSvc.sampleSky(R);
    } else if (scatteringSvc && typeof scatteringSvc.skyColor === 'function') {
      skyReflBase = scatteringSvc.skyColor(R);
    } else {
      skyReflBase = mix(uniforms.skyHorizon, uniforms.skyZenith, elevT);
    }

    // At night, deepen the reflected sky into rich San Francisco navy-indigo (#0e2448 -> #081226)
    // rather than flat pale grey, letting tidal slicks & wave crests modulate the dark liquid sheen.
    const nightSkyDeepen = mix(
      vec3(1.0, 1.0, 1.0),
      vec3(0.42, 0.50, 0.74),
      uNight.mul(float(1.0).sub(uTwilight)).clamp(0.0, 1.0)
    );
    const skyDeepened = skyReflBase.mul(nightSkyDeepen);

    // Poetic warm dusk / golden horizon reflection (fiery coral-orange #ed7b52 -> dusty rose -> twilight navy #0e2448)
    const duskStrength = max(uGolden, uTwilight.mul(0.96))
      .mul(float(1.0).sub(uniforms.storm.mul(0.78)))
      .mul(float(0.45).add(uSunVis.mul(0.55)));
    const horizonGlow = exp(rY.mul(-6.8));
    const midTwilight = exp(rY.mul(-2.0));
    const farBayFactor = smoothstep(float(6200.0), float(14500.0), camDist);
    // Warm coral-orange band strongest across mid/far Bay ripples, cooling toward twilight indigo in wave troughs
    const duskHot = vec3(0.96, 0.49, 0.30).mul(horizonGlow.mul(mix(float(0.78), float(1.18), farBayFactor)));
    const duskRose = vec3(0.68, 0.36, 0.40).mul(midTwilight.mul(0.42));
    const duskIndigo = vec3(0.07, 0.14, 0.30).mul(float(1.0).sub(horizonGlow).mul(0.55));
    const duskBand = duskHot.add(duskRose).add(duskIndigo);
    const duskWaveBand = mix(float(0.68), float(1.26), smoothstep(float(-0.10), float(0.11), N.x.mul(0.55).sub(N.z.mul(0.84))));
    const skyWithDusk = mix(skyDeepened, max(skyDeepened, duskBand.mul(duskWaveBand)), duskStrength.mul(0.95));

    // Darken storm sky reflection for brooding slate-obsidian storm water
    const stormSkyDamp = float(1.0).sub(uniforms.storm.mul(0.56));
    const skyRefl = skyWithDusk.mul(stormSkyDamp).mul(mix(float(0.82), float(1.12), slickNorm));

    // Deep San Francisco Bay body color (deep obsidian-indigo at night, rich teal-navy by day, darker in storm)
    const nightBody = vec3(0.004, 0.009, 0.022);
    const twilightBody = vec3(0.016, 0.022, 0.052);
    const dayBody = vec3(0.020, 0.068, 0.110).add(uniforms.ambientSky.mul(0.16));
    const baseBody = mix(
      mix(nightBody, twilightBody, max(uTwilight, uBlue).mul(0.85)),
      dayBody,
      uDaylight
    );
    // Deep wave trough darkening in storms & chop
    const troughShade = mix(float(0.65), float(1.15), crestSum);
    const stormDarkBody = baseBody.mul(float(1.0).sub(uniforms.storm.mul(0.52))).mul(troughShade);

    // Subtle shoreline shallow absorption
    const shallowTint = mix(stormDarkBody, stormDarkBody.mul(vec3(0.84, 1.05, 1.10)).add(vec3(0.004, 0.008, 0.012)), coastProx.mul(0.5));

    // Storm crest wind-whipped silver-slate flecks (distinctively rough vs calm haze!)
    const foamMask = smoothstep(float(0.58), float(0.92), crestSum)
      .mul(uniforms.storm)
      .mul(detailNear)
      .mul(0.34);
    const foamCol = mix(vec3(0.18, 0.22, 0.30), uniforms.skyHorizon.mul(0.75), float(0.45));

    // Combine deep body + grazing Fresnel sky reflection + storm crests
    const waterCol = mix(shallowTint, skyRefl, fresnel).add(foamCol.mul(foamMask)).toVar();

    // Sun & Moon specular glitter path across Bay waves
    const sunDir = normalize(uniforms.sunDirection);
    const sunAbove = smoothstep(float(-0.08), float(0.06), sunDir.y);
    const Hsun = normalize(sunDir.add(V));
    const sunSpec = pow(max(dot(N, Hsun), float(0.0001)), mix(float(160.0), float(32.0), roughness))
      .mul(sunAbove)
      .mul(uniforms.sunIntensity.mul(0.45).add(uGolden.mul(0.60)))
      .mul(uSunVis);
    waterCol.addAssign(uniforms.sunColor.mul(sunSpec).mul(fresnel));

    const moonDir = normalize(uniforms.moonDirection);
    const moonAbove = smoothstep(float(-0.04), float(0.10), moonDir.y);
    const Hmoon = normalize(moonDir.add(V));
    const moonSpec = pow(max(dot(N, Hmoon), float(0.0001)), mix(float(110.0), float(28.0), roughness))
      .mul(moonAbove)
      .mul(uniforms.moonIntensity.mul(1.85).add(uNight.mul(0.10)))
      .mul(float(1.0).sub(uniforms.storm.mul(0.75)));
    waterCol.addAssign(uniforms.moonColor.mul(moonSpec).mul(fresnel));

    // --- Long Broken Vertical Reflections of Emitters (Bay Bridge, Salesforce Crown, Waterfront, East Bay) ---
    const camToP_xz = pXZ.sub(cameraPosition.xz);
    const camDirXZ = normalize(camToP_xz).toVar();
    const T_world = vec3(camDirXZ.x, float(0.0), camDirXZ.y);
    const T_n = normalize(T_world.sub(N.mul(dot(T_world, N)))).toVar();
    const B_n = normalize(cross(N, T_n)).toVar();

    // Anisotropic reflection roughness: crisp laterally, elongated longitudinally
    const axBase = float(0.0046)
      .add(uTurbulence.mul(0.0052))
      .add(uniforms.storm.mul(0.022))
      .add(uFog.mul(0.0042))
      .toVar();
    const azBase = float(0.095)
      .add(uTurbulence.mul(0.055))
      .add(uniforms.storm.mul(0.12))
      .toVar();

    // High-frequency cross-sightline horizontal dash sparkle (breaks reflections into crisp horizontal dashes!)
    const alongRay = dot(pWarped, camDirXZ);
    const acrossRay = dot(pWarped, vec2(camDirXZ.y.negate(), camDirXZ.x));
    const dash1 = sin(alongRay.mul(0.145).add(acrossRay.mul(0.024)).sub(uWaveTime.mul(1.65)));
    const dash2 = sin(alongRay.mul(0.275).sub(acrossRay.mul(0.036)).add(uWaveTime.mul(2.35)));
    const dash3 = cos(alongRay.mul(0.072).add(acrossRay.mul(0.015)).sub(uWaveTime.mul(0.95)));
    const slopeTowardCam = dot(vec2(N.x, N.z), camDirXZ.negate());
    const dashSignal = slopeTowardCam.mul(5.5).add(dash1.mul(0.52)).add(dash2.mul(0.32)).add(dash3.mul(0.38));
    const crispDash = smoothstep(float(-0.22), float(0.68), dashSignal);
    const stormDash = smoothstep(float(-0.48), float(0.82), dashSignal);
    const shimmerMod = mix(
      mix(float(0.04), float(1.75), crispDash),
      mix(float(0.12), float(1.25), stormDash),
      uniforms.storm.mul(0.72).add(uFog.mul(0.28)).clamp(0.0, 1.0)
    );

    const reflAccum = vec3(0.0, 0.0, 0.0).toVar();

    Loop(int(activeSlots), ({ i }) => {
      const uTex = float(i).add(0.5).div(float(MAX_REFLECTORS));
      const pRad = texture(emitterTex, vec2(uTex, float(0.25))).level(0);
      const cInt = texture(emitterTex, vec2(uTex, float(0.75))).level(0);

      const ePos = pRad.xyz;
      const eRad = pRad.w;
      const eCol = cInt.rgb;
      const eInt = cInt.w;

      const toE = ePos.sub(wPos);
      const dist2 = max(dot(toE, toE), float(400.0));
      const invDist = inverseSqrt(dist2);
      const L = toE.mul(invDist);

      // Fast visibility mask (above water + forward along camera sightline, zero extra sqrt!)
      const aboveMask = toE.y.sub(2.0).mul(0.07).clamp(0.0, 1.0);
      const tallBonus = ePos.y.sub(110.0).mul(0.003).clamp(0.0, 0.48);
      const fwdDot = dot(toE.xz, camDirXZ).mul(invDist);
      const forwardMask = fwdDot.add(0.18).add(tallBonus).mul(2.4).clamp(0.0, 1.0);

      const rawH = L.add(V);
      const H = rawH.mul(inverseSqrt(max(dot(rawH, rawH), float(0.0001))));
      const hB = dot(H, B_n);
      const hT = dot(H, T_n);

      const angR = eRad.mul(invDist).clamp(0.0014, 0.048);
      const ax = axBase.add(angR);
      const az = azBase.add(angR.mul(2.1));

      const uX = hB.div(ax);
      const uZ = hT.div(az);
      // Physically-based Anisotropic GGX / Trowbridge-Reitz microfacet lobe (zero exp(), crisp core + natural shimmer tail!)
      const d2 = uX.mul(uX).add(uZ.mul(uZ));
      const invGGX = float(1.0).div(float(1.0).add(d2.mul(0.68)));
      const lobe = invGGX.mul(invGGX);

      const atten = float(1.0).div(float(1.0).add(dist2.mul(invDist).mul(0.00022)));
      const contrib = eCol.mul(eInt).mul(lobe).mul(atten).mul(aboveMask).mul(forwardMask);
      reflAccum.addAssign(contrib);
    });

    // Scale reflections by Fresnel, broken horizontal-dash shimmer, weather visibility & dusk/night balance
    // Keeps bridge & skyline glints clearly readable even in rough storm water
    const visFactor = mix(float(0.38), float(1.0), uniforms.lightsVisibility);
    const duskSoften = mix(float(1.0), float(0.52), duskStrength);
    const dayDamp = float(1.0).sub(uDaylight.mul(0.86));
    const reflEnergy = fresnel.mul(0.82).add(0.18).mul(shimmerMod).mul(visFactor).mul(duskSoften).mul(dayDamp);

    // Smooth shoulder compression so bright Bay Bridge columns stay crisp and detailed
    const rawRefl = reflAccum.mul(reflEnergy).mul(1.38);
    const compressedRefl = rawRefl.div(rawRefl.mul(0.32).add(1.0));
    waterCol.addAssign(compressedRefl);

    // Subtle shoreline lapping foam sheen right at water-land contact
    const shoreFoam = smoothstep(float(0.76), float(0.98), coastProx)
      .mul(shoreAlpha)
      .mul(float(0.030).add(uniforms.storm.mul(0.055)))
      .mul(detailNear);
    waterCol.addAssign(mix(uniforms.skyHorizon, vec3(0.36, 0.44, 0.54), float(0.45)).mul(shoreFoam));

    // Route final water color through shared atmosphere (aerial perspective & Karl fog!)
    const finalRGB = ctx.atmosphere.apply(waterCol, wPos);

    return vec4(finalRGB, shoreAlpha);
  });

  const waterOut = waterShader();
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  mat.colorNode = waterOut.rgb;
  mat.opacityNode = waterOut.a;

  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = 'bay-water-surface';
  mesh.renderOrder = 25;
  mesh.frustumCulled = false;
  ctx.root.add(mesh);

  // Initial reflector pack
  syncReflectors(0.9, true);

  let frameCounter = 0;

  return {
    update(frame) {
      const clock = frame.clock || {};
      const sky = frame.sky || {};
      const motion = Number.isFinite(sky.motionScale) ? sky.motionScale : 1;

      uWaveTime.value = frame.time * motion;
      uTurbulence.value = Number.isFinite(sky.turbulence) ? sky.turbulence : 0.3;
      uDaylight.value = Number.isFinite(clock.daylight) ? clock.daylight : 0;
      uGolden.value = Number.isFinite(clock.golden) ? clock.golden : 0;
      uTwilight.value = Number.isFinite(clock.twilight) ? clock.twilight : 0;
      uBlue.value = Number.isFinite(clock.blue) ? clock.blue : 0;
      uNight.value = Number.isFinite(clock.night) ? clock.night : 1;
      uSunVis.value = Number.isFinite(sky.sunVisibility) ? sky.sunVisibility : 0.9;
      uFog.value = Number.isFinite(sky.fog) ? sky.fog : 0.05;

      const cityWeight = clampNum(
        0.16 + 0.84 * Math.max(uniforms.cityLightLevel.value || 0, uTwilight.value * 0.55, uNight.value),
        0.12,
        1.0
      );
      const emitterCount = ctx.emitters && Number.isFinite(ctx.emitters.count) ? ctx.emitters.count : 0;
      const shouldRefresh = frameCounter === 0 || emitterCount !== lastEmitterCount || (emitterCount > 0 && (frameCounter % 4 === 0));
      if (shouldRefresh) {
        syncReflectors(cityWeight, true);
      }
      frameCounter += 1;
    },

    resize() {},

    dispose() {
      ctx.root.remove(mesh);
      geom.dispose();
      mat.dispose();
      emitterTex.dispose();
    },
  };
}
