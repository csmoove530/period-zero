// Real San Francisco geodata (contract section 2 and 6.2), read from 3d/data/. Nothing here touches the network:
// the files are local and were baked offline by 3d/tools/.
import * as THREE from 'three/webgpu';

const bin = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`geodata missing: ${url}`); return r.arrayBuffer(); };
const json = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`geodata missing: ${url}`); return r.json(); };

function makeTerrain(meta, grids) {
  const { offset, scale } = meta.encode;
  const near = grids.near; const far = grids.far;
  const sample = (g, x, z) => {
    let fx = (x - g.minX) / g.dx - 0.5; let fz = (z - g.minZ) / g.dz - 0.5;
    if (fx < 0) fx = 0; else if (fx > g.width - 1.001) fx = g.width - 1.001;
    if (fz < 0) fz = 0; else if (fz > g.height - 1.001) fz = g.height - 1.001;
    const ix = fx | 0; const iz = fz | 0; const tx = fx - ix; const tz = fz - iz; const d = g.data; const i = iz * g.width + ix;
    return ((d[i] * (1 - tx) + d[i + 1] * tx) * (1 - tz) + (d[i + g.width] * (1 - tx) + d[i + g.width + 1] * tx) * tz) / scale - offset;
  };
  const inNear = (x, z) => x > near.minX + near.dx && x < near.maxX - near.dx && z > near.minZ + near.dz && z < near.maxZ - near.dz;
  /** Ground height in meters above NAVD88 at local (x, z). 10 m data over the city, 30 m beyond. */
  const heightAt = (x, z) => (inNear(x, z) ? sample(near, x, z) : sample(far, x, z));
  const scratch = new THREE.Vector3();
  /** Unit ground normal at local (x, z). Pass a Vector3 to fill; without one a shared scratch vector is returned. */
  const normalAt = (x, z, target = scratch) => {
    const e = inNear(x, z) ? 10 : 30;
    return target.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
  };
  // Float textures for layers that want detail in a shader: red = meters above NAVD88, linear filtering.
  const tex = (g) => {
    const f = new Uint16Array(g.width * g.height);
    for (let i = 0; i < f.length; i += 1) f[i] = THREE.DataUtils.toHalfFloat(g.data[i] / scale - offset);
    const t = new THREE.DataTexture(f, g.width, g.height, THREE.RedFormat, THREE.HalfFloatType);
    t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    t.needsUpdate = true;
    // uv = ((x - minX) / (maxX - minX), (z - minZ) / (maxZ - minZ)); row 0 of the data is the north edge (minZ)
    t.userData.bounds = { minX: g.minX, maxX: g.maxX, minZ: g.minZ, maxZ: g.maxZ };
    return t;
  };
  const heightTexture = tex(near); const heightTextureFar = tex(far);
  return {
    heightAt, normalAt, heightTexture, heightTextureFar,
    bounds: { minX: far.minX, maxX: far.maxX, minZ: far.minZ, maxZ: far.maxZ },
    nearBounds: { minX: near.minX, maxX: near.maxX, minZ: near.minZ, maxZ: near.maxZ },
    mesh: null, // set by the scaffold once the shared mesh is built
    source: meta.source,
  };
}

function makeBuildings(meta, raw) {
  const n = meta.count;
  const centroids = new Float32Array(raw.centroids); const h16 = new Uint16Array(raw.heights); const b16 = new Int16Array(raw.base);
  const counts = new Uint8Array(raw.counts); const r16 = new Int16Array(raw.rings); const ids = new Uint32Array(raw.ids);
  const vertices = new Float32Array(meta.vertexCount * 2); const ringOffsets = new Uint32Array(n + 1);
  const heights = new Float32Array(n); const baseElev = new Float32Array(n); const areas = new Float32Array(n);
  const cell = meta.cell; const cells = new Map();
  let v = 0;
  for (let i = 0; i < n; i += 1) {
    const cx = centroids[i * 2]; const cz = centroids[i * 2 + 1]; const c = counts[i];
    ringOffsets[i] = v; heights[i] = h16[i] / 10; baseElev[i] = b16[i] / 10;
    let a = 0;
    for (let k = 0; k < c; k += 1) { vertices[(v + k) * 2] = cx + r16[(v + k) * 2] / 10; vertices[(v + k) * 2 + 1] = cz + r16[(v + k) * 2 + 1] / 10; }
    for (let k = 0; k < c; k += 1) { const p = (v + k) * 2; const q = (v + ((k + 1) % c)) * 2; a += vertices[p] * vertices[q + 1] - vertices[q] * vertices[p + 1]; }
    areas[i] = Math.abs(a) / 2;
    const key = `${Math.floor(cx / cell)},${Math.floor(cz / cell)}`;
    const run = cells.get(key); if (run) run[1] = i + 1; else cells.set(key, [i, i + 1]);
    v += c;
  }
  ringOffsets[n] = v;
  /** Indices of the buildings whose centroid lies in the box (local meters). */
  function query(minX, minZ, maxX, maxZ) {
    const out = [];
    for (let cz = Math.floor(minZ / cell); cz <= Math.floor(maxZ / cell); cz += 1) for (let cx = Math.floor(minX / cell); cx <= Math.floor(maxX / cell); cx += 1) {
      const run = cells.get(`${cx},${cz}`); if (!run) continue;
      for (let i = run[0]; i < run[1]; i += 1) { const x = centroids[i * 2]; const z = centroids[i * 2 + 1]; if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) out.push(i); }
    }
    return out;
  }
  // vertices: x,z pairs in local meters; building i owns vertices ringOffsets[i] .. ringOffsets[i + 1] - 1 (one
  // outer ring, counter-clockwise in (x, z)); heights in meters above baseElev; baseElev in meters above NAVD88.
  return { count: n, vertices, ringOffsets, heights, baseElev, centroids, areas, ids, query, source: meta.source, addedAfter2010: meta.addedAfter2010 };
}

export async function loadGeo(base = new URL('../data/', import.meta.url)) {
  const at = (p) => new URL(p, base).href;
  const geoMeta = await json(at('geo.json'));
  const [tMeta, bMeta, anchors] = await Promise.all([json(at(geoMeta.terrain)), json(at(geoMeta.buildings)), json(at(geoMeta.anchors))]);
  const [nearBuf, farBuf, ...b] = await Promise.all([
    bin(at(tMeta.grids.near.file)), bin(at(tMeta.grids.far.file)),
    ...['centroids', 'heights', 'base', 'counts', 'rings', 'ids'].map((k) => bin(at(bMeta.files[k]))),
  ]);
  const grids = { near: { ...tMeta.grids.near, data: new Uint16Array(nearBuf) }, far: { ...tMeta.grids.far, data: new Uint16Array(farBuf) } };
  const terrain = makeTerrain(tMeta, grids);
  const buildings = makeBuildings(bMeta, { centroids: b[0], heights: b[1], base: b[2], counts: b[3], rings: b[4], ids: b[5] });
  const { metersPerDegLat, metersPerDegLon } = geoMeta.frame; const o = geoMeta.origin;
  /** Local tangent plane at the origin: +X east, +Y up (meters above NAVD88), -Z north. The only projection. */
  const toLocal = (lat, lon, elev = 0, target = null) => {
    const x = (lon - o.lon) * metersPerDegLon; const z = -(lat - o.lat) * metersPerDegLat;
    return target ? target.set(x, elev, z) : { x, y: elev, z };
  };
  const toLatLon = (x, z) => ({ lat: o.lat - z / metersPerDegLat, lon: o.lon + x / metersPerDegLon });
  return { toLocal, toLatLon, origin: Object.freeze({ ...o }), extent: geoMeta.extent, depth: geoMeta.depth, eyeHeight: geoMeta.camera.eyeHeight, terrain, buildings, anchors };
}
