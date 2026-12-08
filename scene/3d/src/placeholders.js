// The plain placeholder scene owned by the base slot, so the stack renders end to end before any layer lands:
// gradient sky, lit terrain, flat water, dark extruded massing, the tower, the bridge and Market Street as simple
// solids with a few lights. Each one steps aside when a layer claims its slot. Final looks belong to the layers.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { buildTerrainGeometry } from './terrain-mesh.js';

const { vec2, vec3, float, color, mix, max, dot, normalize, floor, fract, step, smoothstep, fwidth, attribute, uniform,
  positionWorld, cameraPosition, normalWorld, Fn } = TSL;

// 1 below lo, 0 above hi (a smoothstep with its edges the usual way round, then inverted: reversed edges are undefined in WGSL)
const fall = (hi, lo, x) => float(1).sub(smoothstep(lo, hi, x));
// A small hash with no integer math, so both backends agree. p: vec2.
const hash2 = Fn(([p]) => { const p3 = fract(vec3(p.x, p.y, p.x).mul(0.1031)).toVar(); p3.addAssign(dot(p3, p3.yzx.add(33.33))); return fract(p3.x.add(p3.y).mul(p3.z)); });

export function makeBaseScene({ shared, rig, claimed, quality, lamps }) {
  const { scene, geo, uniforms: u, atmosphere } = shared;
  const made = []; // { mesh, slot } for dispose and for the draw-call count
  const keep = (mesh, slot) => { mesh.name = `base:${slot}`; scene.add(mesh); made.push({ mesh, slot }); return mesh; };

  /** Plain light model shared by the placeholders: sun and moon as directional light, sky and ground as ambient. */
  const shade = (albedo, n = normalWorld) => {
    const sun = u.sunColor.mul(u.sunIntensity).mul(max(dot(n, u.sunDirection), 0));
    const moon = u.moonColor.mul(u.moonIntensity).mul(max(dot(n, u.moonDirection), 0));
    const hemi = mix(u.ambientGround, u.ambientSky, n.y.mul(0.5).add(0.5));
    return vec3(albedo).mul(sun.add(moon).add(hemi));
  };
  const basic = (node, opts = {}) => { const m = new THREE.MeshBasicNodeMaterial(opts); m.colorNode = node; return m; };
  // how much the lamps are on: follows the share of lit windows and the weather's light visibility
  const glow = lamps.mul(u.lightsVisibility.mul(0.6).add(0.4));

  // --- sky: a gradient that reaches the zenith color within a few degrees, because the lens only sees a thin band
  if (!claimed.has('sky')) {
    const dir = normalize(positionWorld.sub(cameraPosition));
    const up = smoothstep(-0.004, 0.075, dir.y).pow(0.8);
    const sunGlow = max(dot(dir, u.sunDirection), 0).pow(24).mul(u.sunIntensity).mul(0.12);
    const m = basic(mix(u.skyHorizon, u.skyZenith, up).add(u.sunColor.mul(sunGlow)), { side: THREE.BackSide, depthWrite: false });
    const sky = keep(new THREE.Mesh(new THREE.SphereGeometry(52000, 48, 24), m), 'sky');
    sky.frustumCulled = false; sky.renderOrder = -1000; sky.userData.followCamera = true;
  }

  // --- terrain: the shared mesh. It stays when the terrain slot is claimed; that layer replaces the material.
  const terrainGeo = buildTerrainGeometry(geo, rig.base.yaw, quality);
  const ground = mix(color(0x1d211c), color(0x2b2a26), smoothstep(20, 260, positionWorld.y));
  const terrain = keep(new THREE.Mesh(terrainGeo, basic(atmosphere.apply(shade(ground)))), 'terrain');
  terrain.frustumCulled = false; geo.terrain.mesh = terrain;

  // --- water: one flat sheet at the water level, darker than the sky it faces
  if (!claimed.has('bay-water')) {
    const e = geo.extent; const w = e.maxX - e.minX; const d = e.maxZ - e.minZ;
    const view = normalize(cameraPosition.sub(positionWorld));
    const fresnel = float(1).sub(max(view.y, 0)).pow(5);
    const body = mix(u.skyZenith.mul(0.2), u.skyHorizon.mul(0.62), fresnel).add(u.ambientSky.mul(0.05));
    const water = keep(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), basic(atmosphere.apply(body))), 'bay-water');
    water.position.set((e.minX + e.maxX) / 2, geo.anchors.waterLevel, (e.minZ + e.maxZ) / 2);
  }

  // Prism builder used by the massing, the tower and the bridge. Attribute aWall = (meters along the wall,
  // meters above the base, a per-building seed, 1 on walls and 0 on roofs).
  function prismBuffers(maxTris) {
    const pos = new Float32Array(maxTris * 9); const nrm = new Float32Array(maxTris * 9); const wall = new Float32Array(maxTris * 12); let v = 0;
    const vert = (x, y, z, nx, ny, nz, a, b, c, d) => { pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; nrm[v * 3] = nx; nrm[v * 3 + 1] = ny; nrm[v * 3 + 2] = nz; wall[v * 4] = a; wall[v * 4 + 1] = b; wall[v * 4 + 2] = c; wall[v * 4 + 3] = d; v += 1; };
    return {
      get tris() { return v / 3; }, room: (n) => v / 3 + n <= maxTris,
      /** ring: flat [x, z, ...]; only walls that face (fromX, fromZ) are built when cull is true. */
      prism(ring, n, y0, y1, seed, fromX, fromZ, cull, roofIdx) {
        let cx = 0; let cz = 0; for (let i = 0; i < n; i += 1) { cx += ring[i * 2]; cz += ring[i * 2 + 1]; } cx /= n; cz /= n;
        let along = 0;
        for (let i = 0; i < n; i += 1) {
          const ax = ring[i * 2]; const az = ring[i * 2 + 1]; const bx = ring[((i + 1) % n) * 2]; const bz = ring[((i + 1) % n) * 2 + 1];
          const ex = bx - ax; const ez = bz - az; const len = Math.hypot(ex, ez); if (len < 0.05) continue;
          let nx = ez / len; let nz = -ex / len; const mx = (ax + bx) / 2; const mz = (az + bz) / 2;
          if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
          if (!cull || nx * (fromX - mx) + nz * (fromZ - mz) > 0) {
            // two triangles, wound so the front face looks along the outward normal
            const flip = (ex * nz - ez * nx) > 0; // cross(e, up) . n sign
            const A = [ax, y0, az, along, 0]; const B = [bx, y0, bz, along + len, 0]; const C = [bx, y1, bz, along + len, y1 - y0]; const D = [ax, y1, az, along, y1 - y0];
            const order = flip ? [A, B, C, A, C, D] : [A, C, B, A, D, C];
            for (const p of order) vert(p[0], p[1], p[2], nx, 0, nz, p[3], p[4], seed, 1);
          }
          along += len;
        }
        for (let k = 0; k < roofIdx.length; k += 3) {
          let i0 = roofIdx[k]; let i1 = roofIdx[k + 1]; let i2 = roofIdx[k + 2];
          const x0 = ring[i0 * 2]; const z0 = ring[i0 * 2 + 1]; const x1 = ring[i1 * 2]; const z1 = ring[i1 * 2 + 1]; const x2 = ring[i2 * 2]; const z2 = ring[i2 * 2 + 1];
          if ((z1 - z0) * (x2 - x0) - (x1 - x0) * (z2 - z0) < 0) { const s = i1; i1 = i2; i2 = s; } // face up
          for (const i of [i0, i1, i2]) vert(ring[i * 2], y1, ring[i * 2 + 1], 0, 1, 0, 0, y1 - y0, seed, 0);
        }
      },
      geometry() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, v * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm.slice(0, v * 3), 3));
        g.setAttribute('aWall', new THREE.BufferAttribute(wall.slice(0, v * 4), 4));
        g.computeBoundingSphere(); g.userData = { triangles: v / 3 }; return g;
      },
    };
  }
  const triangulate = (ring, n) => {
    if (n === 3) return [0, 1, 2]; if (n === 4) return [0, 1, 2, 0, 2, 3];
    const pts = []; for (let i = 0; i < n; i += 1) pts.push(new THREE.Vector2(ring[i * 2], ring[i * 2 + 1]));
    return THREE.ShapeUtils.triangulateShape(pts, []).flat();
  };

  // Placeholder windows: a seeded share of wall cells glows warm or cool. Far away the cells are smaller than a
  // pixel, so the wall fades to the average instead of shimmering. Gone when the windows slot is claimed.
  const windowLight = (strength) => {
    if (claimed.has('windows')) return vec3(0);
    const w = attribute('aWall', 'vec4'); const cell = vec2(w.x.div(3.3), w.y.div(3.5)); const id = floor(cell); const f = fract(cell);
    const share = u.cityLightLevel.mul(0.4);
    const rnd = hash2(id.add(vec2(w.z.mul(113.1), w.z.mul(57.7))));
    const lit = step(float(1).sub(share), rnd);
    const pane = smoothstep(0.26, 0.36, f.x).mul(fall(0.74, 0.64, f.x)).mul(smoothstep(0.3, 0.42, f.y)).mul(fall(0.8, 0.68, f.y));
    const crisp = fall(0.9, 0.3, max(fwidth(cell.x), fwidth(cell.y)));
    const level = fract(rnd.mul(17.3)).mul(0.75).add(0.35); // no two windows equally bright
    const amount = mix(share.mul(0.2), lit.mul(pane).mul(level), crisp).mul(w.w);
    const tint = mix(color(0xc4957c), color(0x97a1bc), step(0.7, hash2(id.add(vec2(w.z.mul(31.7), 9.2)))));
    return tint.mul(amount).mul(strength).mul(glow);
  };

  // --- massing: every footprint the lens can see, extruded to its LiDAR height; near-black with a lighter roof
  const eye = rig.eye;
  if (!claimed.has('downtown')) {
    const b = geo.buildings; const yaw = rig.base.yaw; const half = (quality === 'low' ? 12 : 15) * Math.PI / 180;
    const budget = quality === 'high' ? 250000 : quality === 'medium' ? 150000 : 80000;
    const picks = [];
    for (let i = 0; i < b.count; i += 1) {
      const dx = b.centroids[i * 2] - eye.x; const dz = b.centroids[i * 2 + 1] - eye.z; const dist = Math.hypot(dx, dz); if (dist < 40) continue;
      let da = Math.atan2(dx, -dz) - yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > half) continue;
      picks.push([i, Math.max(b.heights[i], Math.sqrt(b.areas[i])) / dist]);
    }
    picks.sort((p, q) => q[1] - p[1]);
    const buf = prismBuffers(budget); const box = new Float32Array(8); let built = 0;
    for (const [i, size] of picks) {
      const o = b.ringOffsets[i]; const n = b.ringOffsets[i + 1] - o; const y0 = b.baseElev[i] - 3; const y1 = b.baseElev[i] + b.heights[i]; const seed = (b.ids[i] % 997) / 997 + 0.001;
      const detailed = size > 0.0045 && n > 4; // about 20 pixels tall at 1600 wide: keep the true outline
      if (detailed) {
        if (!buf.room(n * 3)) break;
        const ring = b.vertices.subarray(o * 2, (o + n) * 2); buf.prism(ring, n, y0, y1, seed, eye.x, eye.z, true, triangulate(ring, n));
      } else {
        if (!buf.room(6)) break;
        // small or far: the footprint's bounding box turned to its longest edge
        let bx = 1; let bz = 0; let best = 0;
        for (let k = 0; k < n; k += 1) { const ex = b.vertices[(o + (k + 1) % n) * 2] - b.vertices[(o + k) * 2]; const ez = b.vertices[(o + (k + 1) % n) * 2 + 1] - b.vertices[(o + k) * 2 + 1]; const l = ex * ex + ez * ez; if (l > best) { best = l; bx = ex; bz = ez; } }
        const l = Math.hypot(bx, bz) || 1; bx /= l; bz /= l; let a0 = Infinity; let a1 = -Infinity; let c0 = Infinity; let c1 = -Infinity;
        for (let k = 0; k < n; k += 1) { const x = b.vertices[(o + k) * 2]; const z = b.vertices[(o + k) * 2 + 1]; const a = x * bx + z * bz; const c = -x * bz + z * bx; if (a < a0) a0 = a; if (a > a1) a1 = a; if (c < c0) c0 = c; if (c > c1) c1 = c; }
        const corner = (a, c, k) => { box[k * 2] = a * bx - c * bz; box[k * 2 + 1] = a * bz + c * bx; };
        corner(a0, c0, 0); corner(a1, c0, 1); corner(a1, c1, 2); corner(a0, c1, 3);
        buf.prism(box, 4, y0, y1, seed, eye.x, eye.z, true, [0, 1, 2, 0, 2, 3]);
      }
      built += 1;
    }
    const w = attribute('aWall', 'vec4');
    const albedo = mix(color(0x3a3833), color(0x2a2b30), w.w); // roofs a little lighter and warmer than walls
    const mesh = keep(new THREE.Mesh(buf.geometry(), basic(atmosphere.apply(shade(albedo).add(windowLight(1.5))))), 'downtown');
    mesh.userData.buildings = built; mesh.userData.candidates = picks.length;
  }

  // --- Salesforce Tower: a dark rounded column with a lit crown band (the hero layer replaces it)
  if (!claimed.has('salesforce-tower')) {
    const sf = geo.anchors.salesforceTower; const n = sf.footprint.length; const ring = new Float32Array(n * 2);
    sf.footprint.forEach(([x, z], i) => { ring[i * 2] = x; ring[i * 2 + 1] = z; });
    const buf = prismBuffers(n * 2 + n); buf.prism(ring, n, sf.base.y - 3, sf.base.y + sf.height, 0.5, eye.x, eye.z, false, triangulate(ring, n));
    const w = attribute('aWall', 'vec4');
    const band = smoothstep(sf.crown.bottom - 2, sf.crown.bottom + 2, w.y).mul(w.w);
    // the crown: rows of LED pixels, deep blue at the bottom of the band, blue-white at the top
    const rows = smoothstep(0.15, 0.4, fract(w.y.div(2.2))).mul(0.35).add(0.65);
    const crownColor = mix(color(0x3f5dba), color(0x8cbaff), smoothstep(sf.crown.bottom, sf.crown.top, w.y).pow(1.6));
    const crown = crownColor.mul(band).mul(rows).mul(lamps).mul(1.55).mul(u.lightsVisibility.mul(0.4).add(0.6));
    keep(new THREE.Mesh(buf.geometry(), basic(atmosphere.apply(shade(color(0x1b2028)).add(windowLight(0.9).mul(float(1).sub(band))).add(crown)))), 'salesforce-tower');
  }

  // Ribbon builder for the street and the bridge deck: a strip of quads along a polyline.
  function ribbon(points, width, lift, vertical = false, kind = 0) {
    const n = points.length; const pos = new Float32Array((n - 1) * 18); const along = new Float32Array((n - 1) * 18); let v = 0; let s = 0;
    for (let i = 0; i < n - 1; i += 1) {
      const a = points[i]; const b = points[i + 1]; const ex = b.x - a.x; const ez = b.z - a.z; const len = Math.hypot(ex, ez) || 1; const px = (-ez / len) * width / 2; const pz = (ex / len) * width / 2;
      const quad = vertical
        ? [[a.x, a.y, a.z, s, 0], [b.x, b.y, b.z, s + len, 0], [b.x, b.y + width, b.z, s + len, 1], [a.x, a.y + width, a.z, s, 1]]
        : [[a.x - px, a.y + lift, a.z - pz, s, 0], [b.x - px, b.y + lift, b.z - pz, s + len, 0], [b.x + px, b.y + lift, b.z + pz, s + len, 1], [a.x + px, a.y + lift, a.z + pz, s, 1]];
      for (const k of [0, 1, 2, 0, 2, 3]) { const p = quad[k]; pos[v * 3] = p[0]; pos[v * 3 + 1] = p[1]; pos[v * 3 + 2] = p[2]; along[v * 3] = p[3]; along[v * 3 + 1] = p[4]; along[v * 3 + 2] = kind; v += 1; }
      s += len;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aAlong', new THREE.BufferAttribute(along.slice(0, v * 3), 3)); g.computeBoundingSphere();
    return g;
  }
  const resample = (pts, stepMeters, y) => {
    const out = [];
    for (let i = 0; i < pts.length - 1; i += 1) { const a = pts[i]; const b = pts[i + 1]; const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / stepMeters)); for (let k = 0; k < n; k += 1) { const t = k / n; const x = a.x + (b.x - a.x) * t; const z = a.z + (b.z - a.z) * t; out.push({ x, y: y(x, z, a.y + (b.y - a.y) * t), z }); } }
    const last = pts[pts.length - 1]; out.push({ x: last.x, y: y(last.x, last.z, last.y), z: last.z }); return out;
  };

  // --- Market Street: a gold line of lamps on the real centerline, draped on the terrain
  if (!claimed.has('streets')) {
    const line = resample(geo.anchors.marketStreet.centerline, 25, (x, z) => geo.terrain.heightAt(x, z));
    const a = attribute('aAlong', 'vec3'); const cellX = a.x.div(30);
    // two rows of lamps, one down each side; past the point where a lamp is smaller than a pixel, an even gold line
    const dot = fall(0.11, 0.03, fract(cellX).sub(0.5).abs()).mul(fall(0.15, 0.05, a.y.sub(0.5).abs().sub(0.34).abs()));
    const amount = mix(float(0.3), dot.mul(4).add(0.03), fall(0.7, 0.15, fwidth(cellX)));
    const lit = color(0xd49e7d).mul(amount).mul(glow);
    const m = basic(atmosphere.apply(shade(color(0x17171a)).add(lit)), { side: THREE.DoubleSide });
    keep(new THREE.Mesh(ribbon(line, geo.anchors.marketStreet.widthMeters * 0.45, 1.0), m), 'streets');
  }

  // --- Bay Bridge: deck, towers and main cables as thin solids with a row of white lights
  if (!claimed.has('bay-bridge')) {
    const west = geo.anchors.bayBridgeWest; const east = geo.anchors.bayBridgeEast; const parts = [];
    const deckLine = (pts) => resample(pts, 60, (x, z, y) => y);
    parts.push(ribbon(deckLine(west.deck), 22, 0), ribbon(deckLine(east.deck), 26, 0));
    // main cables: a parabola from tower top to tower top, sagging to just above the deck, drawn as an upright ribbon
    const cable = (p, q, topP, topQ, sagTo) => { const pts = []; for (let k = 0; k <= 24; k += 1) { const t = k / 24; const y = topP + (topQ - topP) * t - 4 * (((topP + topQ) / 2) - sagTo) * t * (1 - t); pts.push({ x: p.x + (q.x - p.x) * t, y, z: p.z + (q.z - p.z) * t }); } return ribbon(pts, 2.2, 0, true, 1); };
    const stops = [west.piers[0], west.towers[0], west.towers[1], west.piers[1], west.towers[2], west.towers[3], west.piers[2]];
    const tops = [west.deckElevation, west.towerHeight, west.towerHeight, west.deckElevation + 25, west.towerHeight, west.towerHeight, west.deckElevation];
    for (let i = 0; i < stops.length - 1; i += 1) parts.push(cable(stops[i], stops[i + 1], tops[i], tops[i + 1], west.deckElevation + 6));
    // towers: upright ribbons facing the viewpoint
    const tower = (p, top, width) => { const dx = p.x - eye.x; const dz = p.z - eye.z; const l = Math.hypot(dx, dz) || 1; const px = (-dz / l) * width / 2; const pz = (dx / l) * width / 2; return ribbon([{ x: p.x - px, y: 0, z: p.z - pz }, { x: p.x + px, y: 0, z: p.z + pz }], top, 0, true, 2); };
    for (const t of west.towers) parts.push(tower(t, west.towerHeight, 11));
    parts.push(tower(east.tower, east.towerHeight, 10));
    let total = 0; for (const g of parts) total += g.attributes.position.count;
    const pos = new Float32Array(total * 3); const along = new Float32Array(total * 3); let o = 0;
    for (const g of parts) { pos.set(g.attributes.position.array, o * 3); along.set(g.attributes.aAlong.array, o * 3); o += g.attributes.position.count; g.dispose(); }
    const merged = new THREE.BufferGeometry(); merged.setAttribute('position', new THREE.BufferAttribute(pos, 3)); merged.setAttribute('aAlong', new THREE.BufferAttribute(along, 3)); merged.computeBoundingSphere();
    const a = attribute('aAlong', 'vec3');
    const isCable = step(0.5, a.z).mul(step(a.z, 1.5)); const isTower = step(1.5, a.z); const isDeck = float(1).sub(step(0.5, a.z));
    // deck: road lamps every 40 m; cables: white LEDs every 14 m; towers: dark steel, faintly floodlit so they read
    const every = mix(float(40), float(14), isCable); const cellX = a.x.div(every);
    const dot = fall(0.2, 0.06, fract(cellX).sub(0.5).abs());
    const points = mix(float(0.35), dot.mul(2.4), fall(0.7, 0.15, fwidth(cellX)));
    const lit = color(0xdad7e3).mul(points.mul(isDeck.mul(0.55).add(isCable)).add(isTower.mul(0.1))).mul(glow);
    const steel = vec3(0.05, 0.052, 0.06).mul(u.ambientSky.add(u.sunColor.mul(u.sunIntensity).mul(0.25)).add(0.02));
    keep(new THREE.Mesh(merged, basic(atmosphere.apply(steel.add(lit)), { side: THREE.DoubleSide })), 'bay-bridge');
  }

  return {
    meshes: made,
    update(camera) { for (const { mesh } of made) if (mesh.userData.followCamera) mesh.position.copy(camera.position); },
    stats() { let tris = 0; for (const { mesh } of made) { const g = mesh.geometry; tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3; } return { drawCalls: made.length, triangles: Math.round(tris), parts: made.map((m) => m.slot) }; },
    dispose() { for (const { mesh } of made) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); } made.length = 0; },
  };
}
