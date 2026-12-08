// Through the Fog 3D, slot `sky` (3D-01): sky dome, high clouds and aerial perspective.
//
// One draw call: a camera-centred dome whose TSL material paints
//   - the palette's zenith/horizon gradient, made directional: warm toward the sun, cooler away;
//   - the twilight structure a Twin Peaks view really faces at dusk (it looks almost straight away from
//     the winter sunset): the Earth's shadow rising as a blue-grey band over the East Bay, the pink
//     Belt of Venus above it, and the orange glow on the sun side;
//   - Rayleigh + Mie single scattering terms (phase functions, air-mass extinction) for the sun glow,
//     daytime horizon brightening and a faint moon aureole;
//   - a civil-twilight afterglow band around the horizon (orange toward the sun, rose away from it)
//     grading to the palette's deep zenith, so 17:20 reads as dusk even facing away from the sunset;
//   - two thin high cloud decks (cirrus ~8 km, altostratus ~4 km) on a curved-Earth shell, lit by the
//     sunlight that still reaches their height (so they catch sunset color from below after the ground
//     is in shadow), cover following sky.cloud;
//   - a low cloud bank shaped in view angles (soft veils in haze, heaped masses as cloud builds, a dark
//     storm deck), bases lit from below by city light at night;
//   - triangular dither in display space so dark gradients never band.
// It provides `atmosphere.scattering`: per-channel extinction and in-scatter along any view ray with
// exponential Rayleigh and Mie density, so the scaffold's atmosphere.apply fades distance correctly.
// It never writes ctx.uniforms; it reads them and frame.sky.

export const meta = {
  id: 'sky--claude-code-02dbf5',
  slot: 'sky',
  title: 'Sky and atmosphere',
  version: '1.1.0',
  contract: '3d-1',
};

const RAD = Math.PI / 180;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const TAU_R = [0.045, 0.098, 0.236]; // Rayleigh optical depth, sea level, ~650/550/450 nm
function airMass(altDeg) {
  const a = Math.max(altDeg, -1.5);
  return 1 / (Math.sin(Math.max(a, 0) * RAD) + 0.50572 * (a + 6.07995) ** -1.6364);
}
// Sunlight color after the path through the air at a given apparent sun altitude.
function transmit(out, altDeg, aerosol) {
  const m = airMass(altDeg);
  for (let j = 0; j < 3; j += 1) out[j] = Math.exp(-(TAU_R[j] + aerosol * (1.1 - 0.1 * j)) * m);
  return out;
}

// Seeded, tileable multi-octave value noise in four channels (low, mid, detail, streak), built once.
function buildNoise(rng, N) {
  const data = new Uint8Array(N * N * 4);
  const lattice = (p) => {
    const g = new Float32Array(p * p);
    for (let i = 0; i < g.length; i += 1) g[i] = rng.float(0, 1);
    return g;
  };
  const sample = (g, p, x, y) => {
    const xi = Math.floor(x); const yi = Math.floor(y);
    const fx = x - xi; const fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx); const sy = fy * fy * (3 - 2 * fy);
    const i0 = ((xi % p) + p) % p; const j0 = ((yi % p) + p) % p;
    const i1 = (i0 + 1) % p; const j1 = (j0 + 1) % p;
    const a = g[j0 * p + i0]; const b = g[j0 * p + i1]; const c = g[j1 * p + i0]; const d = g[j1 * p + i1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  const chans = [
    { base: 4, oct: 5 }, // broad cover
    { base: 8, oct: 4 }, // mid billows
    { base: 16, oct: 3 }, // detail
    { base: 4, oct: 4, sx: 4, sy: 1 }, // anisotropic streaks (cirrus); stretched later in uv
  ];
  const lat = chans.map((c) => { const ls = []; for (let o = 0; o < c.oct; o += 1) ls.push(lattice(c.base << o)); return ls; });
  for (let y = 0; y < N; y += 1) {
    for (let x = 0; x < N; x += 1) {
      for (let k = 0; k < 4; k += 1) {
        const c = chans[k];
        let v = 0; let amp = 0.5; let norm = 0;
        for (let o = 0; o < c.oct; o += 1) {
          const p = c.base << o;
          v += amp * sample(lat[k][o], p, (x / N) * p, (y / N) * p);
          norm += amp; amp *= 0.5;
        }
        data[(y * N + x) * 4 + k] = Math.round((v / norm) * 255);
      }
    }
  }
  return data;
}

export async function setup(ctx) {
  const { THREE, TSL, uniforms: u } = ctx;
  const {
    Fn, uniform, vec2, vec3, vec4, float, texture, mix, exp, pow, max, min, clamp, smoothstep, normalize, dot, length,
    positionWorld, cameraPosition, screenCoordinate, fract, sin, sqrt, asin, abs, select,
  } = TSL;

  const quality = ctx.quality || 'high';

  // ---- Noise texture for the cloud decks (256 KB at high, 64 KB at low).
  const N = quality === 'low' ? 128 : 256;
  const noiseData = buildNoise(ctx.rng('cloud-noise'), N);
  const noiseTex = new THREE.DataTexture(noiseData, N, N, THREE.RGBAFormat);
  noiseTex.wrapS = THREE.RepeatWrapping;
  noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = THREE.LinearFilter;
  noiseTex.minFilter = THREE.LinearMipmapLinearFilter;
  noiseTex.generateMipmaps = true;
  noiseTex.colorSpace = THREE.NoColorSpace;
  noiseTex.needsUpdate = true;

  // ---- Per-frame scalars computed on the CPU from the shared uniforms and frame.sky (layer-owned).
  const U = {
    sunAlt: uniform(0), // degrees
    sunH: uniform(new THREE.Vector2(0, 1)), // sun azimuth as a unit xz vector
    glowCol: uniform(new THREE.Vector3()), // sun-side horizon glow (reddened sunlight)
    beltCol: uniform(new THREE.Vector3()), // Belt of Venus color x strength
    shadowK: uniform(0), // Earth-shadow strength
    shadowElev: uniform(0), // Earth-shadow height on the anti-sun horizon, degrees
    twil: uniform(0), // twilight / golden-hour strength (0 at noon and deep night)
    awayK: uniform(0.12), // how much cooler the horizon is away from the sun
    dayK: uniform(0), // daylight scattering strength
    haze: uniform(0),
    overcast: uniform(0),
    gradK: uniform(10), // how fast the horizon color gives way to the zenith color
    mieCol: uniform(new THREE.Vector3()), // sun aureole color x strength (daytime)
    moonGlow: uniform(new THREE.Vector3()),
    cover: uniform(0.1),
    cirrusLit: uniform(new THREE.Vector3()), // sunlight reaching the cirrus deck
    altoLit: uniform(new THREE.Vector3()), // ... and the altostratus deck
    cloudAmb: uniform(new THREE.Vector3()), // sky + city fill on the cloud undersides
    wind: uniform(new THREE.Vector2()), // drift offset in meters
    betaM: uniform(21e-6), // Mie scattering at sea level, per meter
    rayleighK: uniform(1),
    hor: uniform(new THREE.Vector3()), // horizon color with a night luminance guard (no glow dome)
    agMix: uniform(0), // how much of the palette's cool horizon the afterglow replaces
    agSun: uniform(new THREE.Vector3()), // civil-twilight afterglow band toward the sun's azimuth
    agAnti: uniform(new THREE.Vector3()), // ... and the rose band it leaves around the rest of the horizon
    upCol: uniform(new THREE.Vector3()), // city light reaching cloud bases from below (night)
    veil: uniform(0), // soft haze veils (aerosol layers lifted into thin stratus)
    lowCov: uniform(0), // low cloud bank cover (stratocumulus, storm deck)
    bankThr: uniform(0.6), // low bank cover threshold at the horizon
    bankSoft: uniform(0.08), // edge softness (wide for haze veils)
    bankFlat: uniform(16), // degrees of elevation per noise tile (smaller: flatter, layered veils)
    bankA: uniform(0), // bank opacity
    deckW: uniform(0), // high-deck weight: 0 for clear skies and under a storm deck (fades, never pops)
    bankTop: uniform(4), // elevation (degrees) over which the bank thins out
    lowLit: uniform(new THREE.Vector3()), // sunlight reaching the low bank
    stormK: uniform(0), // sky.storm: darker cores
    camY: uniform(277),
  };

  const LUMA = vec3(0.2126, 0.7152, 0.0722);
  const luma = (c) => dot(c, LUMA);

  // ---- Sky radiance without clouds: shared by the dome and by aerial perspective.
  // full = false is the cheap variant used by aerial perspective on every opaque pixel: small-angle
  // elevation, no sun aureole, no moon, no below-horizon handling.
  const AP_AG = 0.4;
  const makeClearSky = (full) => Fn(([dir]) => {
    const d = normalize(dir);
    const elev = full ? asin(clamp(d.y, -1, 1)).mul(57.29578) : d.y.mul(57.29578); // degrees
    const e = max(elev, 0);
    const hxz = normalize(vec2(d.x, d.z).add(vec2(1e-5, 0)));
    const muh = dot(hxz, U.sunH); // +1 toward the sun's azimuth, -1 away
    const sideW = clamp(muh.mul(0.5).add(0.5), 0, 1); // clamped: pow() of a float-error negative is NaN (a 1-px line at the anti-sun azimuth)
    const antiW = smoothstep(0.2, -0.75, muh);
    const sunDir = u.sunDirection;
    const mu = dot(d, sunDir);

    // Directional horizon: warm on the sun side, cooled and desaturated away from it.
    const hor = U.hor;
    const zen = u.skyZenith;
    const cool = mix(vec3(luma(hor)), zen.mul(luma(hor).div(max(luma(zen), 1e-4))), 0.55);
    const awayK = U.awayK;
    const horDir = mix(mix(hor, cool, awayK), hor.mul(U.twil.mul(0.3).add(1)), pow(sideW, 1.6));
    // Gradient: horizon band gives way to the zenith color within a few degrees (as in a long lens).
    const g = float(1).sub(exp(e.mul(RAD).mul(U.gradK).negate()));
    const ridgeDark = float(1).sub(smoothstep(4, 0, e).mul(0.12).mul(float(1).sub(U.dayK))); // greyer, darker to the ridge at night
    let col = mix(horDir, zen, g).mul(ridgeDark);

    // Earth's shadow on the anti-sun side, then the Belt of Venus just above it.
    const es = U.shadowElev.mul(muh.negate().max(0.15));
    const below = float(1).sub(smoothstep(es.sub(0.6), es.add(1.4), e));
    col = col.mul(mix(vec3(1), vec3(0.58, 0.64, 0.86), below.mul(antiW).mul(U.shadowK)));
    const bz = e.sub(es).sub(1.8).div(select(e.greaterThan(es.add(1.8)), float(2.8), float(3.4)));
    const belt = exp(bz.mul(bz).negate()).mul(pow(antiW, 0.8)).mul(float(1).sub(below.mul(0.7)));
    col = col.add(U.beltCol.mul(belt));

    // Civil-twilight afterglow: a warm band hugging the whole horizon, orange toward the sun's azimuth
    // and rose away from it, a few degrees deep (a long lens frames only the bottom of the sky).
    const agSide = pow(sideW, 2.5);
    const agBand = exp(pow(e.div(agSide.mul(3.5).add(2.6).add(U.haze.mul(2.5))), 1.5).negate()); // flat-topped, then a quick fall
    // Aerial perspective takes a share of it only (AP_AG), so downtown keeps its contrast and the
    // East Bay ridge stays a silhouette against the band instead of melting into it.
    const agB = full ? agBand : agBand.mul(AP_AG);
    col = col.mul(float(1).sub(agB.mul(U.agMix))).add(mix(U.agAnti, U.agSun, agSide).mul(agB));
    // Sun-side glow: low reddened band plus a Mie forward lobe (Henyey-Greenstein g = 0.8, no disc).
    const glowBand = exp(e.div(U.haze.mul(5).add(4)).negate()).mul(pow(sideW, 5));
    col = col.add(U.glowCol.mul(glowBand));
    // Daytime Rayleigh horizon brightening, whiter in haze (kept in both variants so distant ground
    // converges to exactly the horizon sky behind it: no seam).
    const airV = float(1).sub(exp(float(1).div(max(d.y, 0.02).add(0.04)).mul(-0.12)));
    col = col.add(mix(hor, vec3(luma(hor)), U.haze.mul(0.6)).mul(airV.mul(U.dayK).mul(0.18)));
    if (!full) return max(col, vec3(0));
    const hg = float(1 - 0.64).div(pow(float(1.64).sub(mu.mul(1.6)), 1.5)).mul(0.08);
    col = col.add(U.glowCol.mul(hg.mul(0.35)));
    col = col.add(U.mieCol.mul(min(hg, 6)));
    // Moon aureole.
    const mm = max(dot(d, u.moonDirection), 0);
    col = col.add(U.moonGlow.mul(pow(mm, 40).mul(0.8).add(pow(mm, 6).mul(0.08))));
    // Below the horizon (hidden by terrain, but keep it sane).
    col = col.mul(float(1).sub(smoothstep(0, -10, elev).mul(0.35)));
    return max(col, vec3(0));
  });
  const clearSky = makeClearSky(true);
  const clearSkyLow = makeClearSky(false);

  // ---- One cloud deck on a curved-Earth shell at height H (meters above the viewer).
  const R = 6371000;
  // Distance along a view ray with vertical component yv to a shell H meters above the viewer (stable form).
  const shellDist = (yv, H) => {
    const b = yv.mul(R);
    const c = float(H * (H + 2 * R));
    return c.div(sqrt(b.mul(b).add(c)).add(b));
  };
  const deck = (d, H, scale, stretch, ch, lit, density, drift, up) => {
    const yv = max(d.y, 0.0005);
    const t = shellDist(yv, H);
    const p = vec2(d.x, d.z).mul(t).add(U.wind.mul(drift));
    const uv0 = p.div(scale).mul(stretch);
    const n0 = texture(noiseTex, uv0);
    const n1 = texture(noiseTex, uv0.mul(3.1).add(vec2(0.37, 0.11)));
    const shape = ch === 'cirrus'
      ? n0.w.mul(0.65).add(n1.y.mul(0.35))
      : n0.x.mul(0.55).add(n0.y.mul(0.3)).add(n1.z.mul(0.15));
    const thr = float(1).sub(U.cover.mul(density.x));
    const cov = smoothstep(thr.sub(0.02), thr.add(density.y), shape);
    const fade = smoothstep(0.004, 0.06, yv).mul(float(1).sub(smoothstep(150000, 320000, t)));
    const alpha = cov.mul(fade).mul(density.z);
    // Lighting: forward scattering toward the sun, thin edges brighter, base darker.
    const mu = dot(d, u.sunDirection);
    const phase = float(0.55).add(pow(max(mu, 0).mul(0.5).add(0.5), 8).mul(1.6));
    const thick = smoothstep(thr, thr.add(0.25), shape);
    const sun = lit.mul(phase).mul(float(1).sub(thick.mul(0.45)));
    // City light from below lights the bases (night); thicker parts catch more of it.
    const col = U.cloudAmb.mul(float(0.75).add(thick.mul(0.25).negate())).add(sun).add(U.upCol.mul(thick.mul(0.5).add(0.6).mul(up)));
    return vec4(col, alpha);
  };

  // ---- Low cloud bank: soft stratified veils in haze, heaped stratocumulus as cloud builds, a denser,
  // darker deck in storm. Seen from Twin Peaks through a long lens, low cloud tens of kilometers out
  // only ever fills the bottom few degrees of sky, where its depth is foreshortened away and its height
  // is what shows. So it is shaped in view angles (azimuth and elevation, wrapping due south, behind
  // the camera): masses a few degrees across, ragged tops, bases lit from below by the city at night,
  // dark rain-laden cores. Three texture taps, skipped by a uniform branch when there is no bank.
  const AZ_TILES = 8; // 45 degrees of azimuth per noise tile (more than the frame is wide: no visible repeat)
  const bank = (d, bg, e) => {
    const hxz = normalize(vec2(d.x, d.z).add(vec2(1e-5, 0)));
    const az = TSL.atan(hxz.x, hxz.y.negate()); // 0 north, +pi/2 east, wraps due south
    const uv = vec2(az.mul(AZ_TILES / (2 * Math.PI)).add(U.wind.x.mul(1.2e-5)), e.div(U.bankFlat).add(0.37));
    const nA = texture(noiseTex, uv);
    const nB = texture(noiseTex, uv.sub(vec2(0, 0.025))); // ~0.4 degrees lower, for the lit undersides
    const nD = texture(noiseTex, uv.mul(vec2(2.2, 1.6)).add(vec2(0.5, 0.2))); // billows
    const shape = nA.x.mul(0.3).add(nA.y.mul(0.5)).add(nD.y.mul(0.2));
    const below = nB.x.mul(0.3).add(nB.y.mul(0.5)).add(nD.y.mul(0.2));
    // Cover thins with elevation: a bank with a ragged top, or in storm a deck over the whole view.
    const thr = U.bankThr.add(pow(e.div(U.bankTop), 1.4).mul(0.3));
    const dens = smoothstep(thr, thr.add(U.bankSoft), shape);
    const core = smoothstep(thr.add(0.05), thr.add(0.22), shape);
    const under = clamp(shape.sub(below).mul(7), 0, 1); // density rising upward: an underside
    const crest = clamp(below.sub(shape).mul(7), 0, 1); // density falling upward: a top
    const dark = float(1).sub(core.mul(U.stormK.mul(0.45).add(0.25)));
    const city = U.upCol.mul(under.mul(1.1).add(0.75)).mul(dark);
    const amb = U.cloudAmb.mul(float(0.42).sub(core.mul(0.16))).mul(dark);
    const sunP = U.lowLit.mul(crest.mul(0.7).add(0.35)).mul(float(1).sub(core.mul(0.45)));
    // The farthest masses, right on the horizon, sink into the air in front of them.
    const air = exp(e.div(-1.1)).mul(0.55);
    // Haze veils are thin: the air behind shows through and they add the city light they scatter.
    const veilC = bg.add(U.upCol.mul(under.mul(1.2).add(0.8))).add(U.lowLit.mul(0.3));
    const c = mix(mix(city.add(amb).add(sunP), veilC, U.veil), bg, air);
    const a = dens.mul(smoothstep(-0.2, 0.25, e)).mul(U.bankA);
    return vec4(c, a);
  };

  const skyColor = Fn(([dir]) => {
    const d = normalize(dir);
    const col = clearSky(d).toVar();
    const upperDim = float(1).sub(U.lowCov.mul(0.35)); // a low deck shades the high ones from the city light
    // The decks only run when there is cover to show and no storm deck hides them (a uniform branch:
    // clear skies and storms skip their taps).
    TSL.If(U.deckW.greaterThan(0.01), () => {
      const ci = deck(d, 8000, 26000, vec2(0.35, 1.6), 'cirrus', U.cirrusLit, vec3(0.75, 0.22, 0.55), 1.0, 0.25);
      col.assign(mix(col, ci.xyz.mul(upperDim), ci.w.mul(U.deckW)));
      if (quality !== 'low') { // the low tier keeps only the cirrus deck
        const al = deck(d, 4000, 16000, vec2(1, 1), 'alto', U.altoLit, vec3(1.0, 0.18, 0.85), 0.6, 0.45);
        col.assign(mix(col, al.xyz.mul(upperDim), al.w.mul(U.deckW)));
      }
    });
    TSL.If(U.bankA.greaterThan(0.01), () => {
      const lo = bank(d, col, max(d.y, 0).mul(57.29578)); // small-angle elevation: the bank lives below ~15 degrees
      col.assign(mix(col, lo.xyz, lo.w));
    });
    return col;
  });

  // ---- Dome.
  const domeMat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
  const viewDir = positionWorld.sub(cameraPosition);
  const raw = skyColor(viewDir);
  // Triangular dither of +-1 code value in display space (sqrt approximates the sRGB curve in the darks).
  const sc = screenCoordinate.xy;
  const ign = (p) => fract(fract(dot(p, vec2(0.06711056, 0.00583715))).mul(52.9829189)); // interleaved gradient noise
  const h1 = ign(sc);
  const h2 = ign(sc.add(vec2(47.0, 17.0)).mul(1.0));
  const dither = h1.add(h2).sub(1).div(255);
  const disp = sqrt(max(raw, vec3(0))).add(dither);
  domeMat.colorNode = max(disp, vec3(0)).mul(max(disp, vec3(0)));
  domeMat.fog = false;
  const segW = quality === 'low' ? 32 : 64;
  const domeGeom = new THREE.SphereGeometry(40000, segW, segW / 2);
  const dome = new THREE.Mesh(domeGeom, domeMat);
  dome.frustumCulled = false;
  dome.renderOrder = 1; // after the opaque scene (it writes no depth), so a host placeholder sky never covers it
  dome.name = 'sky-dome';
  ctx.root.add(dome);

  // ---- atmosphere.scattering: extinction and in-scatter along a view ray.
  const HR = 8000;
  const HM = 1200;
  const BETA_R = [5.8e-6, 13.5e-6, 33.1e-6];
  // Mean density of an exponential atmosphere between heights y0 and y1 (exact for a straight ray).
  const meanDensity = (y0, y1, H) => {
    const dy = y1.sub(y0);
    const a = exp(y0.div(-H));
    const b = exp(y1.div(-H));
    const exact = a.sub(b).mul(H).div(select(abs(dy).lessThan(1), float(1), dy));
    return select(abs(dy).lessThan(1), a, exact);
  };
  const transmittance = Fn(([posW]) => {
    const v = posW.sub(cameraPosition);
    const dist = length(v);
    const y0 = max(cameraPosition.y, 0);
    const y1 = max(posW.y, 0);
    const dR = meanDensity(y0, y1, HR);
    const dM = meanDensity(y0, y1, HM);
    const tau = vec3(BETA_R[0], BETA_R[1], BETA_R[2]).mul(U.rayleighK).mul(dR).add(vec3(U.betaM.mul(dM).mul(1.1), U.betaM.mul(dM), U.betaM.mul(dM).mul(0.92))).mul(dist);
    return exp(tau.negate());
  });
  const inscatter = Fn(([posW]) => {
    const v = posW.sub(cameraPosition);
    // Aerial perspective converges to the horizon sky in that direction (no clouds, no dither).
    const d = normalize(vec3(v.x, max(v.y.div(length(v)), 0.004).mul(length(v.xz)), v.z));
    return clearSkyLow(d);
  });
  const scattering = {
    contract: '3d-1',
    // color after extinction plus in-scatter (the scaffold may call this directly)
    apply(colorNode, posNode = positionWorld) {
      const T = transmittance(posNode);
      return colorNode.mul(T).add(inscatter(posNode).mul(vec3(1).sub(T)));
    },
    transmittance: (posNode = positionWorld) => transmittance(posNode),
    inscatter: (posNode = positionWorld) => inscatter(posNode),
    skyColor: (dirNode) => clearSky(dirNode),
    skyColorWithClouds: (dirNode) => skyColor(dirNode),
  };
  ctx.provide('atmosphere.scattering', scattering);

  // ---- CPU side.
  const tmp = [0, 0, 0];
  const tmp2 = [0, 0, 0];

  // Sunlight reaching a cloud deck that sees the sun at apparent altitude a (no allocation).
  function deckLit(out, a, fog, overcast, storm) {
    const up = smooth(-0.6, 1.5, a);
    transmit(tmp2, a, 0.05 + 0.25 * fog);
    // Hue from the transmitted light, brightness compressed so low-sun decks glow orange, not grey.
    const mx = Math.max(tmp2[0], 1e-6);
    const e = 1.7 * up * Math.pow(mx, 0.3) * (0.3 + 0.7 * (1 - overcast)) * (1 - 0.6 * storm);
    out.set(e, e * (tmp2[1] / mx) * 0.96, e * (tmp2[2] / mx) * 0.9);
  }
  const EMPTY_SKY = Object.freeze({});

  function update(frame) {
    const sky = frame.sky || EMPTY_SKY;
    const sd = u.sunDirection.value;
    const alt = Math.asin(Math.max(-1, Math.min(1, sd.y))) / RAD;
    U.sunAlt.value = alt;
    const hl = Math.hypot(sd.x, sd.z) || 1;
    U.sunH.value.set(sd.x / hl, sd.z / hl);
    const fog = clamp01(sky.fog ?? 0.05);
    const cloud = clamp01(sky.cloud ?? 0.1);
    const storm = clamp01(sky.storm ?? 0);
    const overcast = smooth(0.2, 0.95, cloud);
    // sky.fog is ~0.24 in a default 'clear' (clarity 0.4) and ~0.64 in 'haze': aerosol haze starts above clear.
    const haze = smooth(0.2, 0.7, fog);
    U.haze.value = haze;
    U.overcast.value = overcast;
    const open = 1 - 0.85 * overcast; // directional effects survive only in open sky

    const night = 1 - smooth(-16, -4, alt);
    U.gradK.value = 9 + 9 * night - 4 * haze;
    U.dayK.value = smooth(-4, 12, alt) * open;
    U.twil.value = smooth(-15, -3, alt) * (1 - smooth(6, 20, alt)) * open;
    // Away from the sun the horizon cools through blue hour; around sunset it stays peach (anti-twilight).
    U.awayK.value = (0.12 + 0.5 * U.twil.value * (1 - smooth(-4, 2, alt)) * (1 - 0.8 * smooth(-11.5, -5, alt) * (1 - smooth(-1, 4, alt)))) * open;

    // Sun-side glow: the reddened light of a sun just below / above the horizon.
    transmit(tmp, Math.max(alt, -1) + 3, 0.06 + 0.3 * fog);
    const gk = smooth(-13, -2, alt) * (1 - smooth(10, 28, alt)) * open * (1.1 - 0.4 * haze);
    const ga = 0.85 * gk * (1 - 0.4 * smooth(-2, -12, alt));
    // Civil-twilight boost: the band low on the sun side stays vivid until the sun is ~7 degrees down.
    const gb = 1 + 1.6 * smooth(0.5, -5, alt) * (1 - smooth(-7, -12, alt));
    // Hue from the transmitted sunlight, brightness from the twilight curve (extinction alone would
    // crush the glow to black long before the real sky lets it go).
    const gmx = Math.max(tmp[0], 1e-6);
    const gi = 0.2 * ga * gb;
    U.glowCol.value.set(gi, gi * (tmp[1] / gmx) * 0.92, gi * (tmp[2] / gmx) * 0.8);

    // Civil-twilight afterglow (sun 0 to 9 degrees down, strongest around 3 to 7): toward the sun the
    // reddened sunlight itself; around the rest of the horizon a rose band, its hue mixed from that
    // sunlight (70%) and the palette's horizon (30%). Dimmed and widened by haze, gone under overcast.
    const z0 = u.skyZenith.value;
    const h0 = u.skyHorizon.value;
    const agK = smooth(-11.5, -5, alt) * (1 - smooth(-1, 4, alt)) * open * (1 - 0.35 * haze);
    const hmx = Math.max(h0.r, h0.g, h0.b, 1e-4);
    const sr = 1; const sg = (tmp[1] / gmx) * 0.92; const sb = (tmp[2] / gmx) * 0.8;
    const ai = 0.45 * agK;
    U.agAnti.value.set(ai * (0.7 * sr + 0.3 * h0.r / hmx), ai * (0.7 * sg + 0.3 * h0.g / hmx) * 0.92, ai * (0.7 * sb + 0.3 * h0.b / hmx) * 0.85);
    const si0 = 0.3 * agK;
    U.agSun.value.set(si0 * sr, si0 * sg, si0 * sb);
    U.gradK.value += 14 * agK; // above the band the sky gives way to the palette's deep zenith within the frame
    U.agMix.value = 0.65 * agK;

    // Earth's shadow and the Belt of Venus (only while the sun is near or just below the horizon).
    U.shadowElev.value = Math.max(0, -alt) * 0.95 + 0.4;
    U.shadowK.value = smooth(2, -1.5, alt) * (1 - smooth(-2.5, -6, alt)) * open;
    // Both hand the low sky over to the afterglow as the sun sinks past ~3 degrees.
    const bk = smooth(5, 0, alt) * (1 - smooth(-2.5, -6, alt)) * open * (1 - 0.5 * haze);
    // Belt color: backscattered sunset light, pink-orange.
    U.beltCol.value.set(0.36 * bk, 0.17 * bk, 0.105 * bk);

    // Daytime Mie aureole around the sun (never a disc).
    const si = u.sunIntensity.value;
    const sc3 = u.sunColor.value;
    const mk = 0.012 * si * (0.4 + 1.6 * haze) * open;
    U.mieCol.value.set(sc3.r * mk, sc3.g * mk, sc3.b * mk);

    // Moon aureole.
    const mi = u.moonIntensity.value;
    const mc = u.moonColor.value;
    const mg = mi * (0.25 + 1.2 * haze) * (1 - 0.7 * overcast);
    U.moonGlow.value.set(mc.r * mg, mc.g * mg, mc.b * mg);

    // Clouds: cover follows sky.cloud; light reaching each deck sees the sun ~2.9 (8 km) or ~2.0 (4 km)
    // degrees lower than the ground does, so the decks glow after sunset.
    U.cover.value = 0.12 + 0.78 * cloud;
    deckLit(U.cirrusLit.value, alt + 2.9, fog, overcast, storm);
    deckLit(U.altoLit.value, alt + 2.0, fog, overcast, storm);
    // Low bank: broken stratocumulus as cloud builds, denser and darker in storm.
    U.lowCov.value = smooth(0.45, 0.95, cloud);
    U.stormK.value = storm;
    // Haze veils: soft aerosol layers in hazy air, giving way to real cloud as a deck builds.
    U.veil.value = smooth(0.3, 0.56, fog) * (1 - U.lowCov.value);
    const lc = U.lowCov.value;
    U.bankThr.value = 0.58 - 0.2 * lc - 0.08 * storm - 0.16 * U.veil.value;
    U.bankTop.value = 6 + 8 * storm - 1.5 * U.veil.value;
    U.bankSoft.value = 0.08 + 0.22 * U.veil.value;
    U.bankFlat.value = 16 - 9 * U.veil.value;
    U.bankA.value = Math.max(0.96 * lc, 0.85 * U.veil.value);
    U.deckW.value = (U.cover.value > 0.24 ? 1 : 0) * (1 - smooth(0.3, 0.6, storm));
    deckLit(U.lowLit.value, alt + 1.0, fog, overcast, storm);
    // City light on cloud bases at night: the palette's ground bounce and air color carry its hue and
    // level; the direct share scales with the palette's cityLightLevel (a sodium/LED mix, ~3000 K).
    const nightUp = 1 - smooth(-14, -2, alt);
    const ag = u.ambientGround.value;
    const fc = u.fogColor.value;
    const city = nightUp * clamp01(u.cityLightLevel.value) * clamp01(u.lightsVisibility.value);
    U.upCol.value.set(
      nightUp * (1.2 * ag.r + 0.25 * fc.r) + 0.06 * city,
      nightUp * (1.2 * ag.g + 0.25 * fc.g) + 0.038 * city,
      nightUp * (1.2 * ag.b + 0.25 * fc.b) + 0.022 * city);
    const z = z0;
    const h = h0;
    // Night guard: whatever palette runs, a clear night horizon may be only a little brighter than
    // the zenith (the primary reference has no glow dome). Overcast nights may glow more (city uplight).
    const lz = 0.2126 * z.r + 0.7152 * z.g + 0.0722 * z.b;
    const lh = 0.2126 * h.r + 0.7152 * h.g + 0.0722 * h.b;
    const cap = lz * (1.15 + 1.6 * overcast) + 0.002;
    const kh = night > 0 && lh > cap ? 1 - night * (1 - cap / lh) : 1;
    U.hor.value.set(h.r * kh, h.g * kh, h.b * kh);
    U.cloudAmb.value.set((z.r + h.r * kh) * 0.75, (z.g + h.g * kh) * 0.75, (z.b + h.b * kh) * 0.75);

    // Wind drift from the west-south-west at a steady 14 m/s: a pure function of frame.time (deterministic,
    // and no jump when the weather crossfades).
    const tnow = frame.time || 0;
    const windX = 14 * tnow;
    const windZ = -5 * tnow;
    U.wind.value.set(windX, windZ);

    // Air: Mie haze grows with sky.fog (aerosol, not the fog volumes, which belong to 3D-11).
    U.betaM.value = 16e-6 * (1 + 5 * haze + 2 * overcast);
    U.rayleighK.value = 1;

    if (frame.camera) dome.position.copy(frame.camera.position);
  }

  return {
    update,
    dispose() {
      ctx.root.remove(dome);
      domeGeom.dispose();
      domeMat.dispose();
      noiseTex.dispose();
    },
  };
}
