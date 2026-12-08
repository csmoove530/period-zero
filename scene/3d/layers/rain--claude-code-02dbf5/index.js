// Through the Fog 3D, slot `rain` (3D-12): rain and storm.
//
// Three draw calls, all TSL node materials:
//   1. Near rain: instanced streaks in a box in front of the long lens (8 m to 160 m), falling and
//      wrapping in the vertex shader from frame.time only. Each streak is at least one pixel wide (its
//      opacity is scaled down instead), so thin rain never shimmers. Streaks are lit by the city below
//      and behind them, by the sky, and by lightning.
//   2. Distant rain curtains: a few tall soft sheets over the Bay and the East Bay, procedurally
//      streaked and slowly sweeping, faded by distance toward the horizon with the palette fog density
//      (cheap: they are translucent veils of air, not surfaces).
//   3. Lightning: rare, soft flashes inside the clouds over the East Bay in storm only. Seeded event
//      times (at least 20 s apart), a gentle rise and fall (no strobing; never more than 2 pulses per
//      second), peak kept below the crown.
// ctx.provide('wetness', node): a TSL node in 0..1 that streets, roofs, terrain and water can read.
// Everything scales with the continuous sky.rain and sky.storm: in clear and haze there is no rain.

export const meta = {
  id: 'rain--claude-code-02dbf5',
  slot: 'rain',
  title: 'Rain and storm',
  version: '1.0.0',
  contract: '3d-1',
};

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export async function setup(ctx) {
  const { THREE, TSL, uniforms: u } = ctx;
  const {
    Fn, uniform, float, vec2, vec3, vec4, mix, max, min, fract, floor, sin, abs, exp, pow, smoothstep, normalize, dot, length,
    positionGeometry, positionWorld, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, instanceIndex, attribute, uv, hash, varying,
  } = TSL;
  const quality = ctx.quality || 'high';
  const disposables = [];

  const U = {
    rain: uniform(0), // 0..1 visible amount
    wet: uniform(0),
    wind: uniform(new THREE.Vector2(0.18, 0.05)), // slant (horizontal m per vertical m)
    lightCol: uniform(new THREE.Vector3()), // streak light (sky + city)
    flash: uniform(0), // lightning brightness now
    flashDir: uniform(new THREE.Vector3(0.7, 0.05, -0.7)),
    pxAngle: uniform(0.00024), // radians per pixel (from the camera fov and viewport)
    curtain: uniform(0),
  };

  // ---- Wetness service (the contract default is sky.rain; ours lags slightly behind the rain onset).
  ctx.provide('wetness', U.wet);

  // ---- 1. Near rain streaks.
  const COUNT = quality === 'high' ? 5000 : quality === 'medium' ? 3200 : 1800;
  const geo = new THREE.PlaneGeometry(1, 1, 1, 1); // x in [-0.5, 0.5] across, y in [-0.5, 0.5] along the streak
  const inst = new THREE.InstancedBufferGeometry();
  inst.index = geo.index;
  inst.setAttribute('position', geo.attributes.position);
  inst.setAttribute('uv', geo.attributes.uv);
  const seeds = new Float32Array(COUNT * 4);
  const r = ctx.rng('drops');
  for (let i = 0; i < COUNT; i += 1) {
    // distance from the camera along the view (biased near), lateral, phase, size
    seeds[i * 4] = Math.pow(r.float(0, 1), 1.6);
    seeds[i * 4 + 1] = r.float(-1, 1);
    seeds[i * 4 + 2] = r.float(0, 1);
    seeds[i * 4 + 3] = r.float(0, 1);
  }
  inst.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));
  inst.instanceCount = COUNT;
  disposables.push(geo, inst);

  // Camera basis (read from frame.camera each frame; never written).
  const camFwd = uniform(new THREE.Vector3(0, 0, -1));
  const camRight = uniform(new THREE.Vector3(1, 0, 0));
  const camPosU = uniform(new THREE.Vector3());
  const tU = uniform(0);
  const halfFov = uniform(0.105);
  const aspect = uniform(16 / 9);

  const dropMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const seedA = attribute('seed', 'vec4');
  const dropAlpha = varying(float(0), 'vRainA');
  const dropV = varying(float(0), 'vRainV');
  dropMat.positionNode = Fn(() => {
    const s = seedA;
    const dist = s.x.mul(152).add(8);
    // lateral spread fills the view frustum at that distance (a little wider)
    const halfW = dist.mul(halfFov).mul(aspect).mul(1.15);
    const halfH = dist.mul(halfFov).mul(1.25);
    const fallSpeed = s.w.mul(2.5).add(7.5); // m/s
    const H = halfH.mul(2);
    const phase = fract(s.z.sub(tU.mul(fallSpeed).div(H)));
    const yOff = phase.sub(0.5).mul(H);
    const lat = s.y.mul(halfW);
    const center = camPosU.add(camFwd.mul(dist)).add(camRight.mul(lat.add(yOff.mul(U.wind.x)))).add(vec3(0, yOff, 0));
    // streak: motion blur length (1/50 s shutter) and at least one pixel wide
    const len = fallSpeed.mul(0.02).mul(s.w.mul(0.6).add(0.7));
    const realW = s.w.mul(0.0015).add(0.0025);
    const pixW = dist.mul(U.pxAngle).mul(1.1);
    const w = max(realW, pixW);
    dropAlpha.assign(realW.div(w).mul(smoothstep(8, 14, dist)).mul(float(1).sub(smoothstep(110, 160, dist))));
    dropV.assign(uv().y);
    const along = normalize(vec3(U.wind.x.negate(), -1, U.wind.y.negate())).negate();
    return center.add(camRight.mul(positionGeometry.x.mul(w))).add(along.mul(positionGeometry.y.mul(len)));
  })();
  // positionNode is in local space; the mesh stays at the origin with identity transform.
  const streakFade = float(1).sub(abs(dropV.sub(0.5)).mul(2)).pow(0.7);
  dropMat.colorNode = U.lightCol.add(vec3(0.75, 0.8, 1.0).mul(U.flash.mul(0.18)));
  dropMat.opacityNode = dropAlpha.mul(streakFade).mul(U.rain).mul(0.8);
  const drops = new THREE.Mesh(inst, dropMat);
  drops.frustumCulled = false;
  drops.renderOrder = 70;
  drops.name = 'rain-near';
  ctx.root.add(drops);
  disposables.push(dropMat);

  // ---- 2. Distant rain curtains (tall soft sheets facing the camera).
  const sf = ctx.geo && ctx.geo.anchors && ctx.geo.anchors.salesforceTower;
  const view = sf ? new THREE.Vector3(sf.base.x, 0, sf.base.z).normalize() : new THREE.Vector3(0.68, 0, -0.73);
  const side = new THREE.Vector3(-view.z, 0, view.x);
  const curtainGeo = new THREE.BufferGeometry();
  const cr = ctx.rng('curtains');
  const pos = [];
  const uvs = [];
  const ids = [];
  const idx = [];
  const NC = 3; // each sheet blends into a 4x MSAA half-float target: coverage is the cost
  for (let k = 0; k < NC; k += 1) {
    const d = cr.float(4500, 22000);
    const off = cr.float(-0.55, 0.55) * d * 0.22;
    const w = cr.float(1500, 3600) * (d / 12000);
    const top = cr.float(1500, 2600);
    const c = view.clone().multiplyScalar(d).addScaledVector(side, off);
    const base = pos.length / 3;
    for (const [sx, sy] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      pos.push(c.x + side.x * sx * w * 0.5, sy * top - 20, c.z + side.z * sx * w * 0.5);
      uvs.push(sx * 0.5 + 0.5, sy);
      ids.push(k + cr.float(0, 0.99));
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  curtainGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  curtainGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  curtainGeo.setAttribute('cid', new THREE.Float32BufferAttribute(ids, 1));
  curtainGeo.setIndex(idx);
  disposables.push(curtainGeo);
  const curtainMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  const cid = attribute('cid', 'float');
  const cuv = uv();
  // streak texture: many thin vertical bands, slanted and falling, with a soft ragged top and edges
  const sweep = tU.mul(0.004).add(cid.mul(0.37));
  const xs = cuv.x.add(cuv.y.mul(U.wind.x.mul(0.6))).add(sweep);
  const band = hash(floor(xs.mul(220)).add(cid.mul(1000)));
  const fall = fract(cuv.y.mul(3).add(tU.mul(0.35)).add(band));
  const streaks = smoothstep(0.35, 0.95, band).mul(float(0.55).add(fall.mul(0.45)));
  const edge = smoothstep(0, 0.22, cuv.x).mul(smoothstep(1, 0.78, cuv.x));
  const topFade = float(1).sub(smoothstep(0.45, 1.0, cuv.y.add(sin(cuv.x.mul(9).add(cid.mul(3))).mul(0.08))));
  const veil = edge.mul(topFade).mul(float(0.35).add(streaks.mul(0.65)));
  const curtainCol = U.lightCol.mul(1.6).add(vec3(0.8, 0.85, 1.0).mul(U.flash.mul(0.25)));
  // The curtains are translucent veils of air, not opaque or emissive surfaces, so instead of the full
  // atmosphere.apply per fragment (seven overlapping sheets made that the costliest thing here) they
  // fade by distance toward the horizon color with the palette's fog density.
  const cDist = length(positionWorld.sub(cameraPosition));
  const cT = exp(cDist.mul(u.fogDensity.mul(0.6).add(0.00002)).negate());
  curtainMat.colorNode = mix(u.skyHorizon.mul(0.9), curtainCol, cT);
  curtainMat.opacityNode = veil.mul(U.curtain).mul(0.5).mul(cT.mul(0.6).add(0.4));
  const curtains = new THREE.Mesh(curtainGeo, curtainMat);
  curtains.frustumCulled = false;
  curtains.renderOrder = 69;
  curtains.name = 'rain-curtains';
  ctx.root.add(curtains);
  disposables.push(curtainMat);

  // ---- 3. Lightning glow inside the clouds over the East Bay (a soft billboard, additive).
  const flashGeo = new THREE.PlaneGeometry(1, 1);
  disposables.push(flashGeo);
  const flashMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const fuv = uv().sub(0.5).mul(2);
  const fr = length(fuv.mul(vec2(1, 1.6)));
  const glow = exp(fr.mul(fr).mul(-3.2)).add(exp(fr.mul(-9)).mul(0.5));
  flashMat.colorNode = vec3(0.78, 0.82, 1.0).mul(glow).mul(U.flash);
  flashMat.opacityNode = float(1);
  const flashMesh = new THREE.Mesh(flashGeo, flashMat);
  flashMesh.frustumCulled = false;
  flashMesh.renderOrder = 68;
  flashMesh.visible = false;
  flashMesh.name = 'rain-lightning';
  ctx.root.add(flashMesh);
  disposables.push(flashMat);

  // Seeded lightning schedule: one candidate per 30 s slot, at a seeded offset, only some slots fire;
  // a flash is one or two soft pulses (0.45 s apart), each a 0.12 s rise and a 0.7 s fall.
  const SLOT = 30;
  const slotSeed = ctx.rng('lightning');
  const slotTable = new Float32Array(256 * 4);
  for (let i = 0; i < 256; i += 1) {
    slotTable[i * 4] = slotSeed.float(2, SLOT - 8); // time inside the slot (keeps >= 20 s between flashes... see below)
    slotTable[i * 4 + 1] = slotSeed.float(0, 1); // fires if < storm-scaled chance
    slotTable[i * 4 + 2] = slotSeed.float(0, 1); // second pulse?
    slotTable[i * 4 + 3] = slotSeed.float(-1, 1); // azimuth jitter
  }
  const pulse = (dt) => (dt < 0 ? 0 : dt < 0.12 ? smooth(0, 0.12, dt) : Math.exp(-(dt - 0.12) / 0.32));
  const flashOut = { v: 0, az: 0 };
  function flashAt(t, chance) {
    // only even slots may fire, so two flashes are always at least SLOT (30 s) apart
    const s = Math.floor(t / SLOT);
    let best = 0;
    let az = 0;
    for (let k = s - 1; k <= s; k += 1) {
      if (k < 0 || (k & 1)) continue;
      const e = (k >> 1) % 256;
      if (slotTable[e * 4 + 1] > chance) continue;
      const t0 = k * SLOT + slotTable[e * 4];
      let v = pulse(t - t0);
      if (slotTable[e * 4 + 2] < 0.5) v = Math.max(v, 0.7 * pulse(t - t0 - 0.45));
      if (v > best) { best = v; az = slotTable[e * 4 + 3]; }
    }
    flashOut.v = best;
    flashOut.az = az;
    return flashOut;
  }

  const EMPTY = Object.freeze({});
  const tmpV = new THREE.Vector3();
  return {
    update(frame) {
      const sky = frame.sky || EMPTY;
      const rain = clamp01(sky.rain ?? 0);
      const storm = clamp01(sky.storm ?? 0);
      const turb = clamp01(sky.turbulence ?? 0.3);
      const amount = smooth(0.15, 0.85, rain);
      U.rain.value = amount;
      U.curtain.value = smooth(0.3, 0.9, rain);
      U.wet.value = smooth(0.05, 0.5, rain);
      U.wind.value.set(0.12 + 0.35 * turb * (0.4 + 0.6 * storm), 0.04 * turb);
      const visible = amount > 0.001;
      drops.visible = visible;
      curtains.visible = U.curtain.value > 0.001;

      // Light on the rain: sky ambient plus the city's glow (rain in front of the lit city reads warm).
      const a = u.ambientSky.value;
      const f = u.fogColor.value;
      const city = u.cityLightLevel.value * u.lightsVisibility.value;
      const night = frame.clock ? 1 - smooth(-10, 2, frame.clock.sun.altitudeDeg) : 1;
      // Rain is seen against dark ground and lit from below by the city: give it the horizon sky and a
      // sodium-and-LED city term so it reads at night on its own, not only in a lightning flash.
      const hz = u.skyHorizon.value;
      U.lightCol.value.set(a.r * 0.8 + f.r * 0.7 + hz.r * 0.6 + 0.09 * city * night, a.g * 0.8 + f.g * 0.7 + hz.g * 0.6 + 0.075 * city * night, a.b * 0.8 + f.b * 0.7 + hz.b * 0.6 + 0.065 * city * night);

      // Lightning: storm only, never in clear, haze or clouds.
      const t = frame.time || 0;
      tU.value = t;
      const chance = smooth(0.35, 0.8, storm) * 0.75;
      let fl = 0;
      let az = 0;
      if (chance > 0) { const res = flashAt(t, chance); fl = res.v; az = res.az; }
      // Peak kept well under the crown (the crown is the brightest object in every weather).
      U.flash.value = fl * 0.55 * smooth(0.35, 0.8, storm);
      flashMesh.visible = U.flash.value > 0.001;

      const cam = frame.camera;
      if (cam) {
        camPosU.value.copy(cam.position);
        camFwd.value.set(0, 0, -1).applyQuaternion(cam.quaternion); // matrixWorld may be stale before the host renders
        camRight.value.crossVectors(camFwd.value, tmpV.set(0, 1, 0)).normalize();
        halfFov.value = (cam.fov || 12) * Math.PI / 360;
        aspect.value = cam.aspect || 16 / 9;
        const vh = (frame.viewport && frame.viewport.height) || 900;
        U.pxAngle.value = (2 * halfFov.value) / vh;
        if (flashMesh.visible) {
          // inside the clouds over the East Bay, 18 km out, a few degrees above the ridge
          const yaw = Math.atan2(view.x, -view.z) + 0.25 + az * 0.22;
          const d = 18000;
          flashMesh.position.set(cam.position.x + Math.sin(yaw) * d, 1500, cam.position.z - Math.cos(yaw) * d);
          flashMesh.lookAt(cam.position);
          flashMesh.scale.set(9000, 3200, 1);
        }
      }
    },
    dispose() {
      ctx.root.remove(drops);
      ctx.root.remove(curtains);
      ctx.root.remove(flashMesh);
      for (const d of disposables) d.dispose();
    },
  };
}
