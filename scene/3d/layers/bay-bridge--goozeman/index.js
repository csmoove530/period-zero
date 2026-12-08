// Hero San Francisco-Oakland Bay Bridge layer (3D-05, bay-bridge slot)
// West Span twin suspension spans + Central Anchorage + Yerba Buena Tunnel Portals
// + East Span Self-Anchored Suspension (SAS) tower & skyway + 25k generative LEDs
// + deck lights, diurnal moving traffic streaks, and synchronized red tower beacons.

export const meta = {
  id: 'bay-bridge--goozeman',
  slot: 'bay-bridge',
  title: 'Hero Bay Bridge with LEDs',
  version: '1.0.0',
  contract: '3d-1',
};

const MAX_LED_EMITTERS = 25000;
const MAX_DECK_EMITTERS = 4900;

function vLerp(a, b, t) {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

function vDistXZ(a, b) {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

function vNormXZ(dx, dz) {
  const l = Math.hypot(dx, dz) || 1;
  return { x: dx / l, z: dz / l };
}

function clamp(x, a, b) {
  return Math.min(b, Math.max(a, x));
}

// Fast zero-dependency indexed BufferGeometry builder with per-vertex linear RGB color.
class GeoBuilder {
  constructor() {
    this.pos = [];
    this.norm = [];
    this.col = [];
    this.idx = [];
  }

  addQuad(p0, p1, p2, p3, nx, ny, nz, r, g, b) {
    const base = this.pos.length / 3;
    this.pos.push(
      p0.x, p0.y, p0.z,
      p1.x, p1.y, p1.z,
      p2.x, p2.y, p2.z,
      p3.x, p3.y, p3.z,
    );
    this.norm.push(
      nx, ny, nz,
      nx, ny, nz,
      nx, ny, nz,
      nx, ny, nz,
    );
    this.col.push(
      r, g, b,
      r, g, b,
      r, g, b,
      r, g, b,
    );
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  // Oriented box / tapered prism from bottom center (cx, cy, cz) along arbitrary basis.
  addPrism(cx, cy, cz, ax, ay, az, bx, by, bz, ux, uy, uz, halfA0, halfB0, halfA1, halfB1, height, r, g, b) {
    const makePt = (sa, sb, h) => ({
      x: cx + ax * sa + bx * sb + ux * h,
      y: cy + ay * sa + by * sb + uy * h,
      z: cz + az * sa + bz * sb + uz * h,
    });
    const p00 = makePt(-halfA0, -halfB0, 0);
    const p10 = makePt(halfA0, -halfB0, 0);
    const p11 = makePt(halfA0, halfB0, 0);
    const p01 = makePt(-halfA0, halfB0, 0);

    const q00 = makePt(-halfA1, -halfB1, height);
    const q10 = makePt(halfA1, -halfB1, height);
    const q11 = makePt(halfA1, halfB1, height);
    const q01 = makePt(-halfA1, halfB1, height);

    const addFace = (a, bPt, c, d, shade) => {
      const e1x = bPt.x - a.x; const e1y = bPt.y - a.y; const e1z = bPt.z - a.z;
      const e2x = c.x - a.x; const e2y = c.y - a.y; const e2z = c.z - a.z;
      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      this.addQuad(a, bPt, c, d, nx, ny, nz, r * shade, g * shade, b * shade);
    };

    addFace(p00, p10, q10, q00, 1.0);
    addFace(p10, p11, q11, q10, 0.94);
    addFace(p11, p01, q01, q11, 0.98);
    addFace(p01, p00, q00, q01, 0.92);
    addFace(q00, q10, q11, q01, 1.05);
    addFace(p01, p11, p10, p00, 0.72);
  }

  // Strut between two 3D points pA and pB with rectangular cross-section (width x depth).
  addBeam(pA, pB, width, depth, r, g, b) {
    const dx = pB.x - pA.x;
    const dy = pB.y - pA.y;
    const dz = pB.z - pA.z;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.05) return;
    const ux = dx / len; const uy = dy / len; const uz = dz / len;
    let refX = 0; let refY = 1; let refZ = 0;
    if (Math.abs(uy) > 0.94) { refX = 1; refY = 0; refZ = 0; }
    let ax = refY * uz - refZ * uy;
    let ay = refZ * ux - refX * uz;
    let az = refX * uy - refY * ux;
    const al = Math.hypot(ax, ay, az) || 1;
    ax /= al; ay /= al; az /= al;
    const bx = uy * az - uz * ay;
    const by = uz * ax - ux * az;
    const bz = ux * ay - uy * ax;
    this.addPrism(
      pA.x, pA.y, pA.z,
      ax, ay, az,
      bx, by, bz,
      ux, uy, uz,
      width * 0.5, depth * 0.5,
      width * 0.5, depth * 0.5,
      len, r, g, b,
    );
  }

  // Smooth polygonal tube along a list of 3D points.
  addTube(points, radius, sides, r, g, b) {
    if (points.length < 2) return;
    const nPts = points.length;
    const baseVertex = this.pos.length / 3;
    const rings = [];

    for (let i = 0; i < nPts; i += 1) {
      const pPrev = points[Math.max(0, i - 1)];
      const pNext = points[Math.min(nPts - 1, i + 1)];
      let tx = pNext.x - pPrev.x;
      let ty = pNext.y - pPrev.y;
      let tz = pNext.z - pPrev.z;
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;

      let rx = 0; let ry = 1; let rz = 0;
      if (Math.abs(ty) > 0.94) { rx = 1; ry = 0; rz = 0; }
      let nx = ry * tz - rz * ty;
      let ny = rz * tx - rx * tz;
      let nz = rx * ty - ry * tx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const bx = ty * nz - tz * ny;
      const by = tz * nx - tx * nz;
      const bz = tx * ny - ty * nx;

      const p = points[i];
      const rad = typeof radius === 'function' ? radius(i / (nPts - 1)) : radius;
      rings.push(baseVertex + i * sides);
      for (let s = 0; s < sides; s += 1) {
        const ang = (s / sides) * Math.PI * 2;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const vx = nx * ca + bx * sa;
        const vy = ny * ca + by * sa;
        const vz = nz * ca + bz * sa;
        this.pos.push(p.x + vx * rad, p.y + vy * rad, p.z + vz * rad);
        this.norm.push(vx, vy, vz);
        const shade = 0.85 + 0.15 * Math.max(0, vy);
        this.col.push(r * shade, g * shade, b * shade);
      }
    }

    for (let i = 0; i < nPts - 1; i += 1) {
      const r0 = rings[i];
      const r1 = rings[i + 1];
      for (let s = 0; s < sides; s += 1) {
        const sNext = (s + 1) % sides;
        this.idx.push(r0 + s, r1 + s, r1 + sNext);
        this.idx.push(r0 + s, r1 + sNext, r0 + sNext);
      }
    }
  }

  // Trapezoidal box-girder ribbon along a 3D polyline.
  addDeckRibbon(points, topHalfW, botHalfW, height, lateralOffset, r, g, b) {
    if (points.length < 2) return;
    const nPts = points.length;
    const rings = [];
    for (let i = 0; i < nPts; i += 1) {
      const pPrev = points[Math.max(0, i - 1)];
      const pNext = points[Math.min(nPts - 1, i + 1)];
      const fwd = vNormXZ(pNext.x - pPrev.x, pNext.z - pPrev.z);
      const rx = fwd.z;
      const rz = -fwd.x;
      const p = points[i];
      const cx = p.x + rx * lateralOffset;
      const cy = p.y;
      const cz = p.z + rz * lateralOffset;
      rings.push([
        { x: cx - rx * topHalfW, y: cy + height * 0.5, z: cz - rz * topHalfW },
        { x: cx + rx * topHalfW, y: cy + height * 0.5, z: cz + rz * topHalfW },
        { x: cx + rx * botHalfW, y: cy - height * 0.5, z: cz + rz * botHalfW },
        { x: cx - rx * botHalfW, y: cy - height * 0.5, z: cz - rz * botHalfW },
      ]);
    }

    for (let i = 0; i < nPts - 1; i += 1) {
      const a = rings[i];
      const c = rings[i + 1];
      const faces = [
        [a[0], c[0], c[1], a[1], 1.04],
        [a[1], c[1], c[2], a[2], 0.96],
        [a[2], c[2], c[3], a[3], 0.65],
        [a[3], c[3], c[0], a[0], 0.92],
      ];
      for (let f = 0; f < 4; f += 1) {
        const [p0, p1, p2, p3, shade] = faces[f];
        const e1x = p1.x - p0.x; const e1y = p1.y - p0.y; const e1z = p1.z - p0.z;
        const e2x = p2.x - p0.x; const e2y = p2.y - p0.y; const e2z = p2.z - p0.z;
        let nx = e1y * e2z - e1z * e2y;
        let ny = e1z * e2x - e1x * e2z;
        let nz = e1x * e2y - e1y * e2x;
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        this.addQuad(p0, p1, p2, p3, nx, ny, nz, r * shade, g * shade, b * shade);
      }
    }
  }

  toGeometry(THREE) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(this.norm, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geom.setIndex(this.idx);
    geom.computeBoundingSphere();
    return geom;
  }
}

function samplePolyline(pts, u) {
  if (!pts || pts.length === 0) return { x: 0, y: 50, z: 0 };
  if (pts.length === 1) return { x: pts[0].x, y: pts[0].y, z: pts[0].z };
  const segLens = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const l = vDistXZ(pts[i], pts[i + 1]);
    segLens.push(l);
    total += l;
  }
  const target = clamp(u, 0, 1) * (total || 1);
  let acc = 0;
  for (let i = 0; i < segLens.length; i += 1) {
    if (acc + segLens[i] >= target || i === segLens.length - 1) {
      const localT = segLens[i] > 0.001 ? clamp((target - acc) / segLens[i], 0, 1) : 0;
      return vLerp(pts[i], pts[i + 1], localT);
    }
    acc += segLens[i];
  }
  return pts[pts.length - 1];
}

function deckElevNear(pts, x, z, fallbackY) {
  if (!pts || pts.length === 0) return fallbackY;
  if (pts.length === 1) return pts[0].y ?? fallbackY;
  let bestDist2 = Infinity;
  let bestY = fallbackY;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const l2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1);
    const px = a.x + dx * t;
    const pz = a.z + dz * t;
    const d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (d2 < bestDist2) {
      bestDist2 = d2;
      bestY = a.y + (b.y - a.y) * t;
    }
  }
  return bestY;
}

// Build an Art Deco West Span steel suspension tower + concrete pedestal pier.
function buildWestTower(steel, concrete, towerPos, fwd, deckY, topY, waterLevel, halfSpanW) {
  const rx = fwd.z;
  const rz = -fwd.x;
  const pierBot = waterLevel - 20;
  const pierMid = waterLevel + 12;
  const pierTop = waterLevel + 16;

  // Massive stepped concrete caisson pier
  concrete.addPrism(
    towerPos.x, pierBot, towerPos.z,
    rx, 0, rz,
    fwd.x, 0, fwd.z,
    0, 1, 0,
    halfSpanW + 7.5, 11.0,
    halfSpanW + 6.8, 10.2,
    pierMid - pierBot,
    0.58, 0.57, 0.55,
  );
  // Upper stepped concrete pedestal plinth
  concrete.addPrism(
    towerPos.x, pierMid, towerPos.z,
    rx, 0, rz,
    fwd.x, 0, fwd.z,
    0, 1, 0,
    halfSpanW + 5.2, 8.2,
    halfSpanW + 4.4, 7.2,
    pierTop - pierMid,
    0.64, 0.63, 0.61,
  );

  // Twin Art Deco stepped cellular steel legs (crisp, clearly readable silhouette!)
  const legColor = [0.68, 0.72, 0.78];
  const braceColor = [0.56, 0.60, 0.68];
  const tier1 = deckY + 2;
  const tier2 = deckY + (topY - deckY) * 0.52;
  const tier3 = topY - 6;

  for (let side = -1; side <= 1; side += 2) {
    const lx = towerPos.x + rx * (halfSpanW * side);
    const lz = towerPos.z + rz * (halfSpanW * side);

    steel.addPrism(
      lx, pierTop, lz,
      rx, 0, rz,
      fwd.x, 0, fwd.z,
      0, 1, 0,
      3.5, 5.4,
      2.9, 4.5,
      tier1 - pierTop,
      legColor[0], legColor[1], legColor[2],
    );
    steel.addPrism(
      lx, tier1, lz,
      rx, 0, rz,
      fwd.x, 0, fwd.z,
      0, 1, 0,
      2.75, 4.0,
      2.45, 3.4,
      tier2 - tier1,
      legColor[0] * 1.02, legColor[1] * 1.02, legColor[2] * 1.02,
    );
    steel.addPrism(
      lx, tier2, lz,
      rx, 0, rz,
      fwd.x, 0, fwd.z,
      0, 1, 0,
      2.35, 3.2,
      2.15, 2.85,
      tier3 - tier2,
      legColor[0] * 1.05, legColor[1] * 1.05, legColor[2] * 1.05,
    );
    steel.addPrism(
      lx, tier3, lz,
      rx, 0, rz,
      fwd.x, 0, fwd.z,
      0, 1, 0,
      2.65, 3.5,
      2.45, 3.2,
      topY - tier3 + 2.8,
      legColor[0] * 1.08, legColor[1] * 1.08, legColor[2] * 1.08,
    );
  }

  const pt = (side, y) => ({
    x: towerPos.x + rx * (halfSpanW * side),
    y,
    z: towerPos.z + rz * (halfSpanW * side),
  });

  // Below-deck X-bracing (2 bays) + lower roadway support floor-beam
  const subLevels = [pierTop + 1.5, (pierTop + deckY - 7) * 0.5, deckY - 7.5];
  for (let i = 0; i < subLevels.length - 1; i += 1) {
    const y0 = subLevels[i];
    const y1 = subLevels[i + 1];
    steel.addBeam(pt(-1, y0), pt(1, y1), 2.0, 2.3, braceColor[0], braceColor[1], braceColor[2]);
    steel.addBeam(pt(1, y0), pt(-1, y1), 2.0, 2.3, braceColor[0], braceColor[1], braceColor[2]);
    steel.addBeam(pt(-1, y1), pt(1, y1), 2.6, 3.4, legColor[0] * 0.94, legColor[1] * 0.94, legColor[2] * 0.94);
  }

  // Grand Art Deco roadway portal cross-strut + haunches
  const portalTopY = deckY + 15.5;
  steel.addBeam(pt(-1, portalTopY), pt(1, portalTopY), 3.8, 4.0, legColor[0] * 0.98, legColor[1] * 0.98, legColor[2] * 0.98);
  steel.addBeam(pt(-1, deckY + 9.5), pt(-0.62, portalTopY), 2.1, 2.6, braceColor[0], braceColor[1], braceColor[2]);
  steel.addBeam(pt(1, deckY + 9.5), pt(0.62, portalTopY), 2.1, 2.6, braceColor[0], braceColor[1], braceColor[2]);

  // 4 Signature Above-Deck Art Deco X-Bracing Bays
  const bayCount = 4;
  const bayTop = topY - 3.2;
  const bayH = (bayTop - portalTopY) / bayCount;
  for (let b = 0; b < bayCount; b += 1) {
    const y0 = portalTopY + b * bayH;
    const y1 = portalTopY + (b + 1) * bayH;
    steel.addBeam(pt(-1, y0), pt(1, y1), 2.05, 2.4, braceColor[0], braceColor[1], braceColor[2]);
    steel.addBeam(pt(1, y0), pt(-1, y1), 2.05, 2.4, braceColor[0], braceColor[1], braceColor[2]);
    const strutH = b === bayCount - 1 ? 3.8 : 2.7;
    const strutD = b === bayCount - 1 ? 4.0 : 3.1;
    steel.addBeam(pt(-1, y1), pt(1, y1), strutH, strutD, legColor[0], legColor[1], legColor[2]);
  }
}

// Build massive Central Concrete Anchorage (Pier W4) between West Towers 2 & 3.
function buildCentralAnchorage(concrete, pos, fwd, deckY, waterLevel, halfSpanW) {
  const rx = fwd.z;
  const rz = -fwd.x;
  const baseBot = waterLevel - 20;
  const caissonTop = waterLevel + 14;
  const bodyTop = deckY + 18;

  concrete.addPrism(
    pos.x, baseBot, pos.z,
    rx, 0, rz,
    fwd.x, 0, fwd.z,
    0, 1, 0,
    halfSpanW + 8.5, 30.0,
    halfSpanW + 7.5, 28.0,
    caissonTop - baseBot,
    0.57, 0.56, 0.54,
  );
  concrete.addPrism(
    pos.x, caissonTop, pos.z,
    rx, 0, rz,
    fwd.x, 0, fwd.z,
    0, 1, 0,
    halfSpanW + 6.5, 25.0,
    halfSpanW + 5.8, 23.0,
    (deckY - 6) - caissonTop,
    0.63, 0.62, 0.60,
  );
  for (let side = -1; side <= 1; side += 2) {
    const sx = pos.x + rx * ((halfSpanW + 1.8) * side);
    const sz = pos.z + rz * ((halfSpanW + 1.8) * side);
    concrete.addPrism(
      sx, deckY - 6, sz,
      rx, 0, rz,
      fwd.x, 0, fwd.z,
      0, 1, 0,
      4.5, 23.5,
      3.9, 21.0,
      bodyTop - (deckY - 6),
      0.66, 0.65, 0.63,
    );
  }
  concrete.addPrism(
    pos.x, deckY + 12, pos.z,
    rx, 0, rz,
    fwd.x, 0, fwd.z,
    0, 1, 0,
    halfSpanW + 5.8, 21.0,
    halfSpanW + 5.4, 20.0,
    6.5,
    0.68, 0.67, 0.65,
  );
}

// Build Yerba Buena Island architectural concrete tunnel portal.
function buildTunnelPortal(concrete, steel, pos, fwd, deckY, waterLevel) {
  const rx = fwd.z;
  const rz = -fwd.x;
  const baseBot = waterLevel - 15;
  const portalTop = deckY + 26;

  for (let side = -1; side <= 1; side += 2) {
    const sx = pos.x + rx * (15.5 * side);
    const sz = pos.z + rz * (15.5 * side);
    concrete.addPrism(
      sx, baseBot, sz,
      rx, 0, rz,
      fwd.x, 0, fwd.z,
      0, 1, 0,
      5.2, 13.0,
      4.4, 11.5,
      portalTop - baseBot,
      0.62, 0.61, 0.59,
    );
  }
  concrete.addPrism(
    pos.x, deckY + 12, pos.z,
    rx, 0, rz,
    fwd.x, 0, fwd.z,
    0, 1, 0,
    20.5, 11.5,
    19.5, 10.5,
    14.5,
    0.66, 0.65, 0.63,
  );
  concrete.addPrism(
    pos.x, baseBot, pos.z,
    rx, 0, rz,
    fwd.x, 0, fwd.z,
    0, 1, 0,
    16.5, 12.5,
    15.5, 11.5,
    (deckY - 6.5) - baseBot,
    0.56, 0.55, 0.53,
  );
  steel.addPrism(
    pos.x + fwd.x * 4, deckY - 6.5, pos.z + fwd.z * 4,
    rx, 0, rz,
    fwd.x, 0, fwd.z,
    0, 1, 0,
    11.0, 5.0,
    11.0, 5.0,
    18.5,
    0.08, 0.08, 0.09,
  );
}

// Build East Span iconic single white-steel 4-shaft Self-Anchored Suspension (SAS) tower.
function buildEastSASTower(eastSteel, concrete, towerPos, fwd, deckY, topY, waterLevel) {
  const rx = fwd.z;
  const rz = -fwd.x;
  const pierBot = waterLevel - 18;
  const pierTop = waterLevel + 14;

  concrete.addPrism(
    towerPos.x, pierBot, towerPos.z,
    rx, 0, rz,
    fwd.x, 0, fwd.z,
    0, 1, 0,
    16.0, 18.0,
    13.5, 15.0,
    pierTop - pierBot,
    0.66, 0.66, 0.65,
  );
  eastSteel.addPrism(
    towerPos.x, pierTop, towerPos.z,
    rx, 0, rz,
    fwd.x, 0, fwd.z,
    0, 1, 0,
    7.8, 9.2,
    5.8, 6.8,
    (deckY + 6) - pierTop,
    0.88, 0.90, 0.94,
  );

  const shaftBot = deckY + 4;
  const shaftTop = topY - 4;
  const shaftH = shaftTop - shaftBot;
  const offsets = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < 4; i += 1) {
    const [sx, sz] = offsets[i];
    const bx0 = towerPos.x + rx * (sx * 3.2) + fwd.x * (sz * 3.8);
    const bz0 = towerPos.z + rz * (sx * 3.2) + fwd.z * (sz * 3.8);
    const bx1 = towerPos.x + rx * (sx * 1.9) + fwd.x * (sz * 2.2);
    const bz1 = towerPos.z + rz * (sx * 1.9) + fwd.z * (sz * 2.2);
    eastSteel.addBeam({ x: bx0, y: shaftBot, z: bz0 }, { x: bx1, y: shaftTop, z: bz1 }, 2.7, 2.9, 0.93, 0.95, 0.98);
  }

  const collarCount = 8;
  for (let c = 1; c <= collarCount; c += 1) {
    const f = c / (collarCount + 0.5);
    const y = shaftBot + f * shaftH;
    const wR = 4.6 - f * 1.6;
    const wF = 5.4 - f * 1.8;
    eastSteel.addPrism(
      towerPos.x, y - 1.2, towerPos.z,
      rx, 0, rz,
      fwd.x, 0, fwd.z,
      0, 1, 0,
      wR, wF,
      wR * 0.97, wF * 0.97,
      2.4,
      0.86, 0.89, 0.93,
    );
  }

  eastSteel.addPrism(
    towerPos.x, shaftTop - 1, towerPos.z,
    rx, 0, rz,
    fwd.x, 0, fwd.z,
    0, 1, 0,
    3.6, 4.2,
    2.8, 3.2,
    8.5,
    0.96, 0.97, 1.0,
  );
  eastSteel.addPrism(
    towerPos.x, shaftTop + 7.5, towerPos.z,
    rx, 0, rz,
    fwd.x, 0, fwd.z,
    0, 1, 0,
    1.8, 1.8,
    0.55, 0.55,
    9.0,
    0.98, 0.99, 1.0,
  );
}

// Custom TSL metallic/painted-steel or concrete material routed through ctx.atmosphere.apply.
function makeStructureMaterial(ctx, opts) {
  const { THREE, TSL, uniforms } = ctx;
  const {
    color, vec3, float, dot, max, pow, mix, normalize,
    normalWorld, positionWorld, cameraPosition, vertexColor,
  } = TSL;

  const mat = new THREE.MeshBasicNodeMaterial();
  const baseCol = vertexColor().mul(color(opts.tint));
  const N = normalize(normalWorld);
  const V = normalize(cameraPosition.sub(positionWorld));
  const Lsun = normalize(uniforms.sunDirection);
  const Lmoon = normalize(uniforms.moonDirection);

  // Sun diffuse + wrap lighting for sculptural readability at dusk & midday
  const ndlSun = max(dot(N, Lsun), 0.0);
  const sunWrap = max(dot(N, Lsun).mul(0.65).add(0.35), 0.0);
  const sunLight = uniforms.sunColor.mul(uniforms.sunIntensity).mul(mix(ndlSun, sunWrap, 0.28));

  // Moon diffuse at night so steel towers keep subtle 3D sculptural presence
  const ndlMoon = max(dot(N, Lmoon), 0.0);
  const moonLight = uniforms.moonColor.mul(uniforms.moonIntensity).mul(ndlMoon.mul(2.0).add(0.30));

  // Hemisphere ambient sky/ground
  const hemiFactor = N.y.mul(0.5).add(0.5);
  const hemi = mix(uniforms.ambientGround, uniforms.ambientSky, hemiFactor);

  // Metallic sun specular + warm/cool Fresnel horizon rim (catches 16:40 & 17:20 dusk light!)
  const H = normalize(Lsun.add(V));
  const spec = pow(max(dot(N, H), 0.0), float(opts.specPower)).mul(opts.specStrength);
  const wetBoost = ctx.wetness ? ctx.wetness.mul(0.45).add(1.0) : float(1.0);
  const specCol = uniforms.sunColor.mul(uniforms.sunIntensity).mul(spec).mul(wetBoost);

  const fresnel = pow(float(1.0).sub(max(dot(N, V), 0.0)), float(2.8));
  const rimCol = mix(uniforms.skyHorizon, uniforms.sunColor, float(0.32))
    .mul(fresnel.mul(opts.rimStrength));

  // Subtle architectural night bounce from bridge's own LEDs & deck lamps onto steel towers
  const nightSelfGlow = color(opts.nightBounceTint)
    .mul(opts.nightBounceUniform)
    .mul(float(0.65).add(N.y.negate().max(0.0).mul(0.35)));

  const wetDarken = ctx.wetness ? float(1.0).sub(ctx.wetness.mul(opts.wetDarken)) : float(1.0);

  const lit = baseCol.mul(wetDarken).mul(
    hemi.mul(1.3).add(sunLight.mul(0.88)).add(moonLight).add(vec3(0.022, 0.025, 0.034)),
  ).add(specCol).add(rimCol).add(nightSelfGlow);

  mat.colorNode = ctx.atmosphere.apply(lit, positionWorld);
  return mat;
}

function makeQuadInstancedGeometry(THREE, count, attributes, boundsCenter, boundsRadius) {
  const quad = new THREE.PlaneGeometry(1, 1);
  const geom = new THREE.InstancedBufferGeometry();
  geom.index = quad.index;
  geom.setAttribute('position', quad.attributes.position);
  geom.setAttribute('uv', quad.attributes.uv);
  for (const [name, data, itemSize] of attributes) {
    geom.setAttribute(name, new THREE.InstancedBufferAttribute(data, itemSize));
  }
  geom.instanceCount = count;
  geom.boundingSphere = new THREE.Sphere(boundsCenter.clone(), boundsRadius);
  quad.dispose();
  return geom;
}

// Smooth SF diurnal traffic density (0.18 at 3 AM, ~0.98 at rush hour, ~0.55 at 23:00).
function trafficDensityForHour(hourDecimal) {
  const h = ((hourDecimal % 24) + 24) % 24;
  const morning = Math.exp(-Math.pow((h - 8.5) / 2.2, 2)) * 0.62;
  const midday = Math.exp(-Math.pow((h - 13.0) / 3.5, 2)) * 0.42;
  const evening = Math.exp(-Math.pow((h - 17.8) / 2.8, 2)) * 0.78;
  const nightTail = Math.exp(-Math.pow((h - 22.0) / 2.6, 2)) * 0.32;
  return clamp(0.18 + morning + midday + evening + nightTail, 0.16, 1.0);
}

export async function setup(ctx) {
  const { THREE, TSL, geo, quality } = ctx;
  const {
    uniform, attribute, varying, positionLocal, cameraPosition, uv,
    vec2, vec3, float, color, mix, smoothstep, clamp: tslClamp,
    sin, cos, pow, exp, dot, cross, normalize, length, max, fract,
  } = TSL;

  const anchors = geo.anchors || {};
  const waterLevel = Number.isFinite(anchors.waterLevel) ? anchors.waterLevel : 0;

  const west = anchors.bayBridgeWest || {
    deck: [
      { x: 5254, y: 60, z: -3918 },
      { x: 6187, y: 60, z: -5065 },
      { x: 6944, y: 60, z: -5889 },
    ],
    towers: [
      { x: 5501, y: 0, z: -4208 },
      { x: 5827, y: 0, z: -4597 },
      { x: 6320, y: 0, z: -5210 },
      { x: 6654, y: 0, z: -5599 },
    ],
    towerHeight: 160,
  };
  const east = anchors.bayBridgeEast || {
    deck: [
      { x: 7684, y: 40, z: -6635 },
      { x: 10060, y: 30, z: -7002 },
      { x: 12965, y: 20, z: -7792 },
    ],
    tower: { x: 7974, y: 0, z: -6802 },
    towerHeight: 160,
  };

  const westDeck = west.deck && west.deck.length >= 2 ? west.deck : [
    { x: 5254, y: 60, z: -3918 },
    { x: 6944, y: 60, z: -5889 },
  ];
  const westTowersRaw = west.towers && west.towers.length >= 2 ? west.towers : [];
  const westTowerH = Number.isFinite(west.towerHeight) ? west.towerHeight : 160;
  const eastDeckRaw = east.deck && east.deck.length >= 2 ? east.deck : [
    { x: 7684, y: 40, z: -6635 },
    { x: 12965, y: 20, z: -7792 },
  ];
  const eastTowerRaw = east.tower || (east.towers && east.towers[0]) || samplePolyline(eastDeckRaw, 0.08);
  const eastTowerH = Number.isFinite(east.towerHeight) ? east.towerHeight : 160;

  // Give stub flat deck a realistic arched vertical grade (+6m crest at central anchorage)
  const yMinW = Math.min(...westDeck.map((p) => p.y));
  const yMaxW = Math.max(...westDeck.map((p) => p.y));
  const addGradeArch = (yMaxW - yMinW) < 2.0;
  const westDeckYAt = (x, z, uApprox) => {
    const base = deckElevNear(westDeck, x, z, 60);
    return addGradeArch ? base + Math.sin(clamp(uApprox, 0, 1) * Math.PI) * 6.0 : base;
  };

  const sfAnchorPt = {
    x: westDeck[0].x,
    y: westDeckYAt(westDeck[0].x, westDeck[0].z, 0),
    z: westDeck[0].z,
  };
  const ybiWestPt = {
    x: westDeck[westDeck.length - 1].x,
    y: westDeckYAt(westDeck[westDeck.length - 1].x, westDeck[westDeck.length - 1].z, 1),
    z: westDeck[westDeck.length - 1].z,
  };

  const westSpanNodes = [{ type: 'sfAnchor', x: sfAnchorPt.x, y: sfAnchorPt.y, z: sfAnchorPt.z }];
  const nTowers = westTowersRaw.length;
  for (let i = 0; i < nTowers; i += 1) {
    const t = westTowersRaw[i];
    const uApprox = (i + 1) / (nTowers + 1);
    const dy = westDeckYAt(t.x, t.z, uApprox);
    const topY = Math.max(dy + 86, waterLevel + westTowerH);
    westSpanNodes.push({ type: 'tower', index: i, x: t.x, y: dy, z: t.z, topY });
    if (nTowers >= 4 && i === 1) {
      const mid = vLerp(westTowersRaw[1], westTowersRaw[2], 0.5);
      const midY = westDeckYAt(mid.x, mid.z, 0.5);
      westSpanNodes.push({ type: 'centralAnchor', x: mid.x, y: midY, z: mid.z });
    }
  }
  westSpanNodes.push({ type: 'ybiAnchor', x: ybiWestPt.x, y: ybiWestPt.y, z: ybiWestPt.z });

  const westCumLen = [0];
  for (let i = 1; i < westSpanNodes.length; i += 1) {
    westCumLen.push(westCumLen[i - 1] + vDistXZ(westSpanNodes[i - 1], westSpanNodes[i]));
  }
  const westTotalLen = westCumLen[westCumLen.length - 1] || 1;

  // Aligned East Span spine passing cleanly through SAS tower & sweeping toward Oakland
  const eStart = { x: eastDeckRaw[0].x, y: eastDeckRaw[0].y, z: eastDeckRaw[0].z };
  const eDeckYAtTower = deckElevNear(eastDeckRaw, eastTowerRaw.x, eastTowerRaw.z, eStart.y - 2);
  const sasTowerPt = {
    x: eastTowerRaw.x,
    y: eDeckYAtTower,
    z: eastTowerRaw.z,
    topY: Math.max(eDeckYAtTower + 100, waterLevel + eastTowerH),
  };
  const eMidTarget = eastDeckRaw.length > 2 ? eastDeckRaw[1] : vLerp(eStart, eastDeckRaw[eastDeckRaw.length - 1], 0.45);
  const dirToEast = vNormXZ(eMidTarget.x - sasTowerPt.x, eMidTarget.z - sasTowerPt.z);
  const sasEastAnchorPt = {
    x: sasTowerPt.x + dirToEast.x * 188,
    y: eDeckYAtTower - 1.5,
    z: sasTowerPt.z + dirToEast.z * 188,
  };

  const eastControl = [eStart, sasTowerPt, sasEastAnchorPt];
  for (let i = 1; i < eastDeckRaw.length; i += 1) {
    const p = eastDeckRaw[i];
    if (vDistXZ(p, sasEastAnchorPt) > 120) {
      eastControl.push({ x: p.x, y: p.y, z: p.z });
    }
  }
  const eastCurvePts = [];
  for (let i = 0; i < eastControl.length - 1; i += 1) {
    const p0 = eastControl[Math.max(0, i - 1)];
    const p1 = eastControl[i];
    const p2 = eastControl[i + 1];
    const p3 = eastControl[Math.min(eastControl.length - 1, i + 2)];
    const steps = i < 2 ? 6 : 10;
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const cr = (a, b, c, d) => 0.5 * (
        (2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3
      );
      if (i < 2) {
        eastCurvePts.push(vLerp(p1, p2, t));
      } else {
        eastCurvePts.push({
          x: cr(p0.x, p1.x, p2.x, p3.x),
          y: cr(p0.y, p1.y, p2.y, p3.y),
          z: cr(p0.z, p1.z, p2.z, p3.z),
        });
      }
    }
  }
  eastCurvePts.push(eastControl[eastControl.length - 1]);

  const westSteel = new GeoBuilder();
  const eastSteel = new GeoBuilder();
  const concrete = new GeoBuilder();

  const WEST_HALF_W = 12.2;
  const beaconList = [];

  // 1. West Span towers, Central Anchorage, SF Anchorage, YBI West Portal
  for (let i = 0; i < westSpanNodes.length; i += 1) {
    const node = westSpanNodes[i];
    const pPrev = westSpanNodes[Math.max(0, i - 1)];
    const pNext = westSpanNodes[Math.min(westSpanNodes.length - 1, i + 1)];
    const fwd = vNormXZ(pNext.x - pPrev.x, pNext.z - pPrev.z);
    const rx = fwd.z;
    const rz = -fwd.x;

    if (node.type === 'tower') {
      buildWestTower(westSteel, concrete, node, fwd, node.y, node.topY, waterLevel, WEST_HALF_W);
      beaconList.push({
        x: node.x - rx * WEST_HALF_W,
        y: node.topY + 4.0,
        z: node.z - rz * WEST_HALF_W,
        phase: node.index * 0.25,
      });
      beaconList.push({
        x: node.x + rx * WEST_HALF_W,
        y: node.topY + 4.0,
        z: node.z + rz * WEST_HALF_W,
        phase: node.index * 0.25,
      });
    } else if (node.type === 'centralAnchor') {
      buildCentralAnchorage(concrete, node, fwd, node.y, waterLevel, WEST_HALF_W);
    } else if (node.type === 'sfAnchor') {
      const bot = waterLevel - 15;
      concrete.addPrism(
        node.x, bot, node.z,
        rx, 0, rz,
        fwd.x, 0, fwd.z,
        0, 1, 0,
        WEST_HALF_W + 6.5, 16.0,
        WEST_HALF_W + 5.0, 14.0,
        (node.y + 8) - bot,
        0.58, 0.57, 0.55,
      );
    } else if (node.type === 'ybiAnchor') {
      buildTunnelPortal(concrete, westSteel, node, fwd, node.y, waterLevel);
    }
  }

  // 2. West Span double-deck Warren truss, catenary cables, suspenders, 25k LEDs & deck streetlights
  const rngLed = ctx.rng('bay-bridge-leds');
  const rngDeck = ctx.rng('bay-bridge-deck');
  const rngTraffic = ctx.rng('bay-bridge-traffic');

  const ledPosArr = [];
  const ledParamArr = []; // u, v, seed, faceTint
  const deckLightPos = [];
  const deckLightCol = [];
  const deckLightMeta = []; // size, intensity, kind, phase

  const cableYForSpan = (nA, nB, s) => {
    const deckY = nA.y + (nB.y - nA.y) * s;
    const isATower = nA.type === 'tower';
    const isBTower = nB.type === 'tower';
    if (isATower && isBTower) {
      const yMid = deckY + 10.5;
      const yTop = nA.topY + (nB.topY - nA.topY) * s;
      const d = 2 * s - 1;
      return yMid + (yTop - yMid) * d * d;
    }
    if (!isATower && isBTower) {
      const yAnchor = nA.y + 7.5;
      const curve = 0.24 * s + 0.76 * s * s;
      return yAnchor + (nB.topY - yAnchor) * curve;
    }
    if (isATower && !isBTower) {
      const yAnchor = nB.y + 7.5;
      const u = 1 - s;
      const curve = 0.24 * u + 0.76 * u * u;
      return yAnchor + (nA.topY - yAnchor) * curve;
    }
    return deckY + 12;
  };

  // True-to-life ~24,400 West Span LEDs at high quality (14.8k medium, 7.6k low)
  // Leave clean 18m tower/anchorage clearance zones so Art Deco steel towers stay razor-sharp!
  const qualityLedScale = quality === 'low' ? 0.31 : quality === 'medium' ? 0.60 : 1.0;
  const targetLeds = Math.floor(24400 * qualityLedScale);
  const colSpacingM = quality === 'low' ? 18.0 : quality === 'medium' ? 12.5 : 9.4;
  const CLEARANCE_M = 18.0;

  let estTotalVertMeters = 0;
  for (let i = 0; i < westSpanNodes.length - 1; i += 1) {
    const nA = westSpanNodes[i];
    const nB = westSpanNodes[i + 1];
    const spanLen = vDistXZ(nA, nB);
    const nCols = Math.max(4, Math.floor(spanLen / colSpacingM));
    for (let c = 1; c < nCols; c += 1) {
      const s = c / nCols;
      const distA = s * spanLen;
      const distB = (1 - s) * spanLen;
      if (distA < CLEARANCE_M || distB < CLEARANCE_M) continue;
      const dy = nA.y + (nB.y - nA.y) * s;
      const cy = cableYForSpan(nA, nB, s);
      estTotalVertMeters += Math.max(0, cy - (dy + 7.4)) * 2;
    }
  }
  const ledVertStep = Math.max(0.45, estTotalVertMeters / Math.max(1000, targetLeds));

  const westTrafficSegs = [];
  for (let i = 0; i < westSpanNodes.length - 1; i += 1) {
    const nA = westSpanNodes[i];
    const nB = westSpanNodes[i + 1];
    const spanLen = vDistXZ(nA, nB);
    const fwd = vNormXZ(nB.x - nA.x, nB.z - nA.z);
    const rx = fwd.z;
    const rz = -fwd.x;

    const upperA = { x: nA.x, y: nA.y + 4.8, z: nA.z };
    const upperB = { x: nB.x, y: nB.y + 4.8, z: nB.z };
    const lowerA = { x: nA.x, y: nA.y - 5.0, z: nA.z };
    const lowerB = { x: nB.x, y: nB.y - 5.0, z: nB.z };

    westSteel.addDeckRibbon([upperA, upperB], 10.6, 10.2, 2.0, 0, 0.44, 0.47, 0.52);
    westSteel.addDeckRibbon([lowerA, lowerB], 10.4, 10.0, 2.0, 0, 0.34, 0.37, 0.42);

    westTrafficSegs.push(
      {
        start: { x: upperB.x + rx * 3.5, y: upperB.y + 2.2, z: upperB.z + rz * 3.5 },
        end: { x: upperA.x + rx * 3.5, y: upperA.y + 2.2, z: upperA.z + rz * 3.5 },
        len: spanLen,
        laneType: 0,
      },
      {
        start: { x: upperB.x - rx * 3.5, y: upperB.y + 2.2, z: upperB.z - rz * 3.5 },
        end: { x: upperA.x - rx * 3.5, y: upperA.y + 2.2, z: upperA.z - rz * 3.5 },
        len: spanLen,
        laneType: 0,
      },
      {
        start: { x: lowerA.x + rx * 3.5, y: lowerA.y + 2.0, z: lowerA.z + rz * 3.5 },
        end: { x: lowerB.x + rx * 3.5, y: lowerB.y + 2.0, z: lowerB.z + rz * 3.5 },
        len: spanLen,
        laneType: 1,
      },
      {
        start: { x: lowerA.x - rx * 3.5, y: lowerA.y + 2.0, z: lowerA.z - rz * 3.5 },
        end: { x: lowerB.x - rx * 3.5, y: lowerB.y + 2.0, z: lowerB.z - rz * 3.5 },
        len: spanLen,
        laneType: 1,
      },
    );

    // Side Warren truss chords + diagonals on both faces
    const trussBays = Math.max(8, Math.round(spanLen / 28));
    for (let side = -1; side <= 1; side += 2) {
      const ox = rx * (WEST_HALF_W * 0.94 * side);
      const oz = rz * (WEST_HALF_W * 0.94 * side);
      westSteel.addBeam(
        { x: nA.x + ox, y: nA.y + 6.2, z: nA.z + oz },
        { x: nB.x + ox, y: nB.y + 6.2, z: nB.z + oz },
        1.5, 1.5, 0.58, 0.62, 0.68,
      );
      westSteel.addBeam(
        { x: nA.x + ox, y: nA.y - 6.0, z: nA.z + oz },
        { x: nB.x + ox, y: nB.y - 6.0, z: nB.z + oz },
        1.5, 1.5, 0.45, 0.48, 0.54,
      );
      for (let k = 0; k < trussBays; k += 1) {
        const s0 = k / trussBays;
        const s1 = (k + 1) / trussBays;
        const p0 = vLerp(nA, nB, s0);
        const p1 = vLerp(nA, nB, s1);
        const pBot0 = { x: p0.x + ox, y: p0.y - 5.8, z: p0.z + oz };
        const pTop0 = { x: p0.x + ox, y: p0.y + 6.0, z: p0.z + oz };
        const pBot1 = { x: p1.x + ox, y: p1.y - 5.8, z: p1.z + oz };
        const pTop1 = { x: p1.x + ox, y: p1.y + 6.0, z: p1.z + oz };
        westSteel.addBeam(pBot0, pTop0, 0.95, 0.95, 0.50, 0.54, 0.60);
        if (k % 2 === 0) {
          westSteel.addBeam(pBot0, pTop1, 0.95, 0.95, 0.48, 0.52, 0.58);
        } else {
          westSteel.addBeam(pTop0, pBot1, 0.95, 0.95, 0.48, 0.52, 0.58);
        }
      }

      // Main catenary suspension cable
      const cableSegs = 28;
      const cablePts = [];
      for (let c = 0; c <= cableSegs; c += 1) {
        const s = c / cableSegs;
        const p = vLerp(nA, nB, s);
        const cy = cableYForSpan(nA, nB, s);
        cablePts.push({
          x: p.x + rx * (WEST_HALF_W * side),
          y: cy,
          z: p.z + rz * (WEST_HALF_W * side),
        });
      }
      westSteel.addTube(cablePts, 1.15, 6, 0.72, 0.76, 0.82);
    }

    // Vertical steel suspender rods + ~24,400 generative West Span LEDs
    const nLedCols = Math.max(4, Math.floor(spanLen / colSpacingM));
    for (let c = 1; c < nLedCols; c += 1) {
      const s = c / nLedCols;
      const distA = s * spanLen;
      const distB = (1 - s) * spanLen;
      if (distA < CLEARANCE_M || distB < CLEARANCE_M) continue;

      const p = vLerp(nA, nB, s);
      const deckY = nA.y + (nB.y - nA.y) * s;
      const cableY = cableYForSpan(nA, nB, s);
      const topLim = cableY - 1.2;
      const botLim = deckY + 7.4;
      const colH = topLim - botLim;
      const uLong = (westCumLen[i] + s * spanLen) / westTotalLen;

      if (c % 3 === 0 && colH > 3.0) {
        for (let side = -1; side <= 1; side += 2) {
          const sx = p.x + rx * (WEST_HALF_W * side);
          const sz = p.z + rz * (WEST_HALF_W * side);
          westSteel.addBeam(
            { x: sx, y: deckY + 6.0, z: sz },
            { x: sx, y: cableY, z: sz },
            0.50, 0.50, 0.62, 0.66, 0.72,
          );
        }
      }

      if (colH > 1.5) {
        const nDots = Math.max(2, Math.floor(colH / ledVertStep));
        for (let side = -1; side <= 1; side += 2) {
          const sx = p.x + rx * (WEST_HALF_W * side);
          const sz = p.z + rz * (WEST_HALF_W * side);
          for (let d = 0; d <= nDots; d += 1) {
            if (ledPosArr.length / 3 >= MAX_LED_EMITTERS) break;
            const vFrac = nDots > 0 ? d / nDots : 0.5;
            const ly = botLim + vFrac * colH;
            ledPosArr.push(sx, ly, sz);
            const seedVal = rngLed.float(0, 1);
            const tintBias = rngLed.float(-1, 1);
            ledParamArr.push(uLong, vFrac, seedVal, (side > 0 ? 0.5 : -0.5) + tintBias * 0.35);
          }
        }
      }
    }

    // West Span roadway streetlights: warm sodium/amber-white fine beaded line
    const lampStep = 14;
    const nLamps = Math.max(4, Math.floor(spanLen / lampStep));
    for (let l = 1; l < nLamps; l += 1) {
      const s = l / nLamps;
      const p = vLerp(nA, nB, s);
      for (let side = -1; side <= 1; side += 2) {
        if (deckLightPos.length / 3 >= MAX_DECK_EMITTERS - 1500) break;
        const lx = p.x + rx * (9.8 * side);
        const lz = p.z + rz * (9.8 * side);
        const warmShift = rngDeck.float(0, 1);
        deckLightPos.push(lx, p.y + 8.4, lz);
        deckLightCol.push(1.0, 0.79 + warmShift * 0.09, 0.52 + warmShift * 0.14);
        deckLightMeta.push(4.2, 0.56, 0.0, rngDeck.float(0, 1));
      }
      if (l % 2 === 0 && deckLightPos.length / 3 < MAX_DECK_EMITTERS - 1500) {
        const lx = p.x + rx * 9.2;
        const lz = p.z + rz * 9.2;
        deckLightPos.push(lx, p.y - 2.6, lz);
        deckLightCol.push(1.0, 0.68, 0.36);
        deckLightMeta.push(3.8, 0.42, 0.0, rngDeck.float(0, 1));
      }
    }
  }

  // Subtle architectural tower leg uplights, pier maritime markers & YBI portal wash
  for (let i = 0; i < westSpanNodes.length; i += 1) {
    const node = westSpanNodes[i];
    if (node.type === 'tower') {
      const pPrev = westSpanNodes[Math.max(0, i - 1)];
      const pNext = westSpanNodes[Math.min(westSpanNodes.length - 1, i + 1)];
      const fwd = vNormXZ(pNext.x - pPrev.x, pNext.z - pPrev.z);
      const rx = fwd.z;
      const rz = -fwd.x;
      for (let side = -1; side <= 1; side += 2) {
        for (let k = 0; k < 8; k += 1) {
          const f = (k + 0.5) / 8;
          const ly = node.y + 18 + f * (node.topY - node.y - 24);
          deckLightPos.push(
            node.x + rx * (WEST_HALF_W * side),
            ly,
            node.z + rz * (WEST_HALF_W * side),
          );
          deckLightCol.push(0.84, 0.86, 0.94);
          deckLightMeta.push(5.2, 0.18, 1.0, rngDeck.float(0, 1));
        }
        // Subtle green maritime channel fender light at pier waterline
        deckLightPos.push(
          node.x + rx * ((WEST_HALF_W + 6.5) * side),
          waterLevel + 11.5,
          node.z + rz * ((WEST_HALF_W + 6.5) * side),
        );
        deckLightCol.push(0.24, 0.92, 0.56);
        deckLightMeta.push(3.6, 0.46, 2.0, rngDeck.float(0, 1));
      }
    } else if (node.type === 'ybiAnchor') {
      const pPrev = westSpanNodes[Math.max(0, i - 1)];
      const fwd = vNormXZ(node.x - pPrev.x, node.z - pPrev.z);
      const rx = fwd.z;
      const rz = -fwd.x;
      for (let k = -2; k <= 2; k += 1) {
        deckLightPos.push(
          node.x + rx * (k * 3.6) - fwd.x * 2.5,
          node.y + 7.2,
          node.z + rz * (k * 3.6) - fwd.z * 2.5,
        );
        deckLightCol.push(1.0, 0.72, 0.40);
        deckLightMeta.push(6.0, 0.58, 3.0, rngDeck.float(0, 1));
      }
    }
  }

  // 3. East Span: YBI East Portal, SAS White Tower, Asymmetric Cable Loop, Suspender Fan & Twin Skyway
  const eastStartFwd = vNormXZ(sasTowerPt.x - eStart.x, sasTowerPt.z - eStart.z);
  buildTunnelPortal(concrete, eastSteel, eStart, eastStartFwd, eStart.y, waterLevel);

  const sasFwd = vNormXZ(sasEastAnchorPt.x - eStart.x, sasEastAnchorPt.z - eStart.z);
  buildEastSASTower(eastSteel, concrete, sasTowerPt, sasFwd, sasTowerPt.y, sasTowerPt.topY, waterLevel);

  // Single iconic aviation beacon crowning the gleaming East Span SAS spire
  beaconList.push({
    x: sasTowerPt.x,
    y: sasTowerPt.topY + 13.5,
    z: sasTowerPt.z,
    phase: 0.5,
  });

  // Subtle architectural cool-white spire accent glow on the East Span SAS tower
  for (let k = 0; k < 14; k += 1) {
    const f = k / 13;
    const ly = sasTowerPt.y + 14 + f * (sasTowerPt.topY - sasTowerPt.y - 6);
    deckLightPos.push(sasTowerPt.x, ly, sasTowerPt.z);
    deckLightCol.push(0.88, 0.92, 1.0);
    deckLightMeta.push(6.8, 0.24 + f * 0.14, 1.0, rngDeck.float(0, 1));
  }

  const sasRx = sasFwd.z;
  const sasRz = -sasFwd.x;
  const SAS_DECK_OFFSET = 11.2;
  const SAS_CABLE_OUTER = 17.5;

  const buildSASCableSide = (side) => {
    const westPts = [];
    const nW = 24;
    for (let i = 0; i <= nW; i += 1) {
      const s = i / nW;
      const p = vLerp(eStart, sasTowerPt, s);
      const yAnchor = eStart.y + 5.5;
      const cy = yAnchor + (sasTowerPt.topY - yAnchor) * (0.20 * s + 0.80 * s * s);
      const lat = (2.6 * s + SAS_CABLE_OUTER * (1 - s) * 0.85) * side;
      westPts.push({ x: p.x + sasRx * lat, y: cy, z: p.z + sasRz * lat });
    }
    eastSteel.addTube(westPts, 1.15, 6, 0.94, 0.96, 1.0);

    const eastPts = [];
    const nE = 16;
    for (let i = 0; i <= nE; i += 1) {
      const s = i / nE;
      const p = vLerp(sasTowerPt, sasEastAnchorPt, s);
      const u = 1 - s;
      const yAnchor = sasEastAnchorPt.y + 4.5;
      const cy = yAnchor + (sasTowerPt.topY - yAnchor) * (0.30 * u + 0.70 * u * u);
      const lat = (2.6 * u + SAS_CABLE_OUTER * (1 - u) * 0.9) * side;
      eastPts.push({ x: p.x + sasRx * lat, y: cy, z: p.z + sasRz * lat });
    }
    eastSteel.addTube(eastPts, 1.15, 6, 0.94, 0.96, 1.0);

    for (let i = 2; i < nW - 1; i += 2) {
      const topPt = westPts[i];
      const s = i / nW;
      const p = vLerp(eStart, sasTowerPt, s);
      const botPt = {
        x: p.x + sasRx * ((SAS_DECK_OFFSET + 6.0) * side),
        y: p.y + 2.0,
        z: p.z + sasRz * ((SAS_DECK_OFFSET + 6.0) * side),
      };
      eastSteel.addBeam(botPt, topPt, 0.52, 0.52, 0.92, 0.94, 0.98);
    }
    for (let i = 2; i < nE - 1; i += 2) {
      const topPt = eastPts[i];
      const s = i / nE;
      const p = vLerp(sasTowerPt, sasEastAnchorPt, s);
      const botPt = {
        x: p.x + sasRx * ((SAS_DECK_OFFSET + 6.0) * side),
        y: p.y + 2.0,
        z: p.z + sasRz * ((SAS_DECK_OFFSET + 6.0) * side),
      };
      eastSteel.addBeam(botPt, topPt, 0.52, 0.52, 0.92, 0.94, 0.98);
    }
  };
  buildSASCableSide(-1);
  buildSASCableSide(1);

  eastSteel.addDeckRibbon(eastCurvePts, 7.6, 5.4, 4.6, -SAS_DECK_OFFSET, 0.88, 0.91, 0.95);
  eastSteel.addDeckRibbon(eastCurvePts, 7.6, 5.4, 4.6, SAS_DECK_OFFSET, 0.88, 0.91, 0.95);

  const eastTrafficSegs = [];
  let eastDistAcc = 0;
  let nextPierDist = 560;
  let nextLampDist = 20;

  for (let i = 0; i < eastCurvePts.length - 1; i += 1) {
    const a = eastCurvePts[i];
    const b = eastCurvePts[i + 1];
    const segLen = vDistXZ(a, b);
    if (segLen < 1) continue;
    const fwd = vNormXZ(b.x - a.x, b.z - a.z);
    const rx = fwd.z;
    const rz = -fwd.x;

    eastTrafficSegs.push(
      {
        start: { x: b.x - rx * SAS_DECK_OFFSET, y: b.y + 3.4, z: b.z - rz * SAS_DECK_OFFSET },
        end: { x: a.x - rx * SAS_DECK_OFFSET, y: a.y + 3.4, z: a.z - rz * SAS_DECK_OFFSET },
        len: segLen,
        laneType: 0,
      },
      {
        start: { x: a.x + rx * SAS_DECK_OFFSET, y: a.y + 3.4, z: a.z + rz * SAS_DECK_OFFSET },
        end: { x: b.x + rx * SAS_DECK_OFFSET, y: b.y + 3.4, z: b.z + rz * SAS_DECK_OFFSET },
        len: segLen,
        laneType: 1,
      },
    );

    while (nextPierDist <= eastDistAcc + segLen) {
      const f = clamp((nextPierDist - eastDistAcc) / segLen, 0, 1);
      const p = vLerp(a, b, f);
      const pierBot = waterLevel - 16;
      for (let side = -1; side <= 1; side += 2) {
        const px = p.x + rx * (SAS_DECK_OFFSET * side);
        const pz = p.z + rz * (SAS_DECK_OFFSET * side);
        concrete.addPrism(
          px, pierBot, pz,
          rx, 0, rz,
          fwd.x, 0, fwd.z,
          0, 1, 0,
          3.6, 5.2,
          5.2, 4.4,
          (p.y - 2.0) - pierBot,
          0.66, 0.67, 0.68,
        );
      }
      nextPierDist += 165;
    }

    // Fine beaded line of warm-white highway lamps running cleanly off to the right edge!
    while (nextLampDist <= eastDistAcc + segLen) {
      const f = clamp((nextLampDist - eastDistAcc) / segLen, 0, 1);
      const p = vLerp(a, b, f);
      for (let side = -1; side <= 1; side += 2) {
        if (deckLightPos.length / 3 >= MAX_DECK_EMITTERS - 40) break;
        const lx = p.x + rx * (SAS_DECK_OFFSET * side);
        const lz = p.z + rz * (SAS_DECK_OFFSET * side);
        const coolVar = rngDeck.float(0, 1);
        deckLightPos.push(lx, p.y + 6.2, lz);
        deckLightCol.push(0.98, 0.89 + coolVar * 0.06, 0.74 + coolVar * 0.14);
        deckLightMeta.push(4.4, 0.44, 0.0, rngDeck.float(0, 1));
      }
      nextLampDist += 28;
    }

    eastDistAcc += segLen;
  }

  // --- Shared dynamic uniforms updated in update(frame) with ZERO allocations ---
  const uTime = uniform(0);
  const uLedMaster = uniform(1.0);
  const uSparkle = uniform(1.0);
  const uFogSoft = uniform(0.1);
  const uStormFloor = uniform(0.0);
  const uDeckMaster = uniform(1.0);
  const uBeaconMaster = uniform(1.0);
  const uTrafficMaster = uniform(1.0);
  const uTrafficDensity = uniform(0.65);
  const uTrafficPhase = uniform(0.0);
  const uNightBounceWest = uniform(0.06);
  const uNightBounceEast = uniform(0.08);

  // --- Draw Calls 1, 2, 3: Static Painted Steel & Concrete Structures ---
  const westSteelGeo = westSteel.toGeometry(THREE);
  const eastSteelGeo = eastSteel.toGeometry(THREE);
  const concreteGeo = concrete.toGeometry(THREE);

  const westSteelMat = makeStructureMaterial(ctx, {
    tint: 0xd0d7e2,
    specPower: 28,
    specStrength: 0.46,
    rimStrength: 0.34,
    wetDarken: 0.18,
    nightBounceTint: 0x9aa6c6,
    nightBounceUniform: uNightBounceWest,
  });
  const eastSteelMat = makeStructureMaterial(ctx, {
    tint: 0xeef3fa,
    specPower: 36,
    specStrength: 0.58,
    rimStrength: 0.38,
    wetDarken: 0.12,
    nightBounceTint: 0xc2d0ea,
    nightBounceUniform: uNightBounceEast,
  });
  const concreteMat = makeStructureMaterial(ctx, {
    tint: 0xbcb8b2,
    specPower: 8,
    specStrength: 0.08,
    rimStrength: 0.16,
    wetDarken: 0.26,
    nightBounceTint: 0x7c746a,
    nightBounceUniform: uNightBounceWest,
  });

  const westSteelMesh = new THREE.Mesh(westSteelGeo, westSteelMat);
  westSteelMesh.name = 'bay-bridge-west-steel';
  const eastSteelMesh = new THREE.Mesh(eastSteelGeo, eastSteelMat);
  eastSteelMesh.name = 'bay-bridge-east-steel';
  const concreteMesh = new THREE.Mesh(concreteGeo, concreteMat);
  concreteMesh.name = 'bay-bridge-concrete';

  ctx.root.add(westSteelMesh, eastSteelMesh, concreteMesh);

  const bridgeCenter = new THREE.Vector3(
    (sfAnchorPt.x + eastControl[eastControl.length - 1].x) * 0.5,
    70,
    (sfAnchorPt.z + eastControl[eastControl.length - 1].z) * 0.5,
  );
  const bridgeRadius = 7500;

  // --- Draw Call 4: West Span Cable LEDs (~24,400 instances, FrontSide single-pass!) ---
  const ledCount = Math.floor(ledPosArr.length / 3);
  const ledPosF32 = new Float32Array(ledPosArr);
  const ledParamF32 = new Float32Array(ledParamArr);
  const ledGeo = makeQuadInstancedGeometry(
    THREE,
    ledCount,
    [
      ['aPos', ledPosF32, 3],
      ['aParam', ledParamF32, 4],
    ],
    bridgeCenter,
    bridgeRadius,
  );

  const ledMat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });

  {
    const aPos = attribute('aPos', 'vec3');
    const aParam = attribute('aParam', 'vec4');
    const vWorldCenter = varying(aPos, 'vLedWorld');
    const vParam = varying(aParam, 'vLedParam');

    // Camera-facing quad with FrontSide normal facing camera: cross(camRight, camUp) = +toCam
    const toCamVec = cameraPosition.sub(aPos);
    const dist = length(toCamVec);
    const toCam = normalize(toCamVec);
    const camRight = normalize(cross(vec3(0, 1, 0), toCam));
    const camUp = cross(toCam, camRight);

    // Delicate photographic pinpoint bead sizing (never blown-out white sails!)
    const baseSize = dist.mul(0.00033).add(0.85).mul(float(1.0).add(uFogSoft.mul(0.45)));
    const ridgeBoost = smoothstep(0.88, 1.0, aParam.y).mul(0.28).add(1.0);
    const quadSize = baseSize.mul(ridgeBoost);

    ledMat.positionNode = aPos
      .add(camRight.mul(positionLocal.x.mul(quadSize)))
      .add(camUp.mul(positionLocal.y.mul(quadSize)));

    // Original generative shimmer driven purely by frame.time (uTime)
    // High-contrast delicate interference ribbons so shimmering wave texture reads clearly!
    const uSpan = vParam.x;
    const vHeight = vParam.y;
    const seed = vParam.z;
    const faceTint = vParam.w;

    const slowT = uTime.mul(0.42);
    // Layer 1: Sweeping catenary breathing tide across twin spans
    const tide = sin(uSpan.mul(12.56).sub(slowT.mul(1.2)).add(vHeight.mul(3.0))).mul(0.5).add(0.5);
    // Layer 2: Counter-propagating silk interference curtains
    const waveA = sin(uSpan.mul(34.0).sub(uTime.mul(0.92)).add(sin(vHeight.mul(6.4).add(slowT)))).mul(0.5).add(0.5);
    const waveB = cos(uSpan.mul(52.0).add(uTime.mul(0.68)).sub(vHeight.mul(8.2))).mul(0.5).add(0.5);
    const interference = pow(waveA.mul(waveB), float(0.85));
    // Layer 3: Gentle ascending/descending shimmer cascade along vertical cables
    const verticalPulse = sin(vHeight.mul(18.0).sub(uTime.mul(1.4)).add(uSpan.mul(22.0))).mul(0.5).add(0.5);
    // Layer 4: Crisp per-LED crystalline twinkle modulated by sky.sparkle
    const twinkleRaw = sin(uTime.mul(2.4).add(seed.mul(62.8318))).mul(0.5).add(0.5);
    const twinkle = pow(twinkleRaw, float(6.0)).mul(uSparkle).mul(0.85);
    // Steady silver-white thread tracing the upper catenary ridge
    const ridgeSteady = smoothstep(0.86, 1.0, vHeight).mul(0.62);

    const animIntensity = float(0.16)
      .add(tide.mul(0.28))
      .add(interference.mul(0.74))
      .add(verticalPulse.mul(0.20))
      .add(twinkle)
      .add(ridgeSteady);

    // Front (south) cable curtain subtly brighter than back (north) curtain for clean 3D depth
    const faceScale = mix(float(0.58), float(1.0), smoothstep(-0.3, 0.3, faceTint));

    // Razor-crisp pinpoint core + tight gossamer halo
    const dUv = uv().sub(vec2(0.5, 0.5));
    const r2 = dot(dUv, dUv);
    const core = exp(r2.mul(-46.0));
    const halo = exp(r2.mul(-10.0)).mul(float(0.14).add(uFogSoft.mul(0.16)));
    const edgeFade = smoothstep(0.25, 0.08, r2);
    const radial = core.add(halo).mul(edgeFade);

    // Palette centered squarely on #dad7e3 with delicate ice/warm-pearl micro-variation
    const baseSilver = color(0xdad7e3);
    const coolIce = color(0xc5d2f0);
    const warmPearl = color(0xf0e7df);
    const microTint = mix(coolIce, warmPearl, tslClamp(faceTint.mul(0.7).add(0.5), 0.0, 1.0));
    const ledCol = mix(baseSilver, microTint, float(0.26));

    // Carefully calibrated non-clipping luminance so additive stack produces delicate silver filaments!
    const hdrCol = ledCol.mul(animIntensity).mul(faceScale).mul(uLedMaster).mul(float(0.32).add(uStormFloor.mul(0.24)));

    const inScatter = ctx.atmosphere.apply(vec3(0.0, 0.0, 0.0), vWorldCenter);
    const attenuated = max(ctx.atmosphere.apply(hdrCol, vWorldCenter).sub(inScatter), vec3(0.0, 0.0, 0.0));

    ledMat.colorNode = attenuated;
    ledMat.opacityNode = radial;
  }

  const ledMesh = new THREE.Mesh(ledGeo, ledMat);
  ledMesh.name = 'bay-bridge-leds';
  ledMesh.frustumCulled = false;
  ledMesh.renderOrder = 42;
  ctx.root.add(ledMesh);

  // --- Draw Call 5: Deck Streetlights, Tower Uplights & Pier Markers (FrontSide!) ---
  const deckLightCount = Math.floor(deckLightPos.length / 3);
  const deckLightPosF32 = new Float32Array(deckLightPos);
  const deckLightColF32 = new Float32Array(deckLightCol);
  const deckLightMetaF32 = new Float32Array(deckLightMeta);
  const deckLightGeo = makeQuadInstancedGeometry(
    THREE,
    deckLightCount,
    [
      ['aPos', deckLightPosF32, 3],
      ['aCol', deckLightColF32, 3],
      ['aMeta', deckLightMetaF32, 4],
    ],
    bridgeCenter,
    bridgeRadius,
  );

  const deckLightMat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });

  {
    const aPos = attribute('aPos', 'vec3');
    const aCol = attribute('aCol', 'vec3');
    const aMeta = attribute('aMeta', 'vec4');
    const vWorldCenter = varying(aPos, 'vDeckWorld');
    const vCol = varying(aCol, 'vDeckCol');
    const vMeta = varying(aMeta, 'vDeckMeta');

    const toCamVec = cameraPosition.sub(aPos);
    const dist = length(toCamVec);
    const toCam = normalize(toCamVec);
    const camRight = normalize(cross(vec3(0, 1, 0), toCam));
    const camUp = cross(toCam, camRight);

    // Fine beaded line of light running off to the right (no blown-out bar!)
    const quadSize = aMeta.x.mul(0.55).add(dist.mul(0.00024)).mul(float(1.0).add(uFogSoft.mul(0.35)));
    deckLightMat.positionNode = aPos
      .add(camRight.mul(positionLocal.x.mul(quadSize)))
      .add(camUp.mul(positionLocal.y.mul(quadSize)));

    const dUv = uv().sub(vec2(0.5, 0.5));
    const r2 = dot(dUv, dUv);
    const core = exp(r2.mul(-38.0));
    const halo = exp(r2.mul(-8.5)).mul(float(0.18).add(uFogSoft.mul(0.20)));
    const edgeFade = smoothstep(0.25, 0.08, r2);
    const radial = core.add(halo).mul(edgeFade);

    const scint = sin(uTime.mul(3.1).add(vMeta.w.mul(62.8318))).mul(0.08).mul(uSparkle).add(0.96);
    const hdrCol = vCol.mul(vMeta.y).mul(scint).mul(uDeckMaster).mul(float(1.15).add(uStormFloor.mul(0.75)));

    const inScatter = ctx.atmosphere.apply(vec3(0.0, 0.0, 0.0), vWorldCenter);
    const attenuated = max(ctx.atmosphere.apply(hdrCol, vWorldCenter).sub(inScatter), vec3(0.0, 0.0, 0.0));

    deckLightMat.colorNode = attenuated;
    deckLightMat.opacityNode = radial;
  }

  const deckLightMesh = new THREE.Mesh(deckLightGeo, deckLightMat);
  deckLightMesh.name = 'bay-bridge-deck-lights';
  deckLightMesh.frustumCulled = false;
  deckLightMesh.renderOrder = 43;
  ctx.root.add(deckLightMesh);

  // --- Draw Call 6: GPU-Animated Moving Traffic Headlights & Taillights (FrontSide!) ---
  const allTrafficSegs = [...westTrafficSegs, ...eastTrafficSegs];
  const totalTrafficLen = allTrafficSegs.reduce((acc, seg) => acc + seg.len, 0) || 1;
  const trafficCount = quality === 'low' ? 420 : quality === 'medium' ? 720 : 1000;

  const trStartF32 = new Float32Array(trafficCount * 3);
  const trEndF32 = new Float32Array(trafficCount * 3);
  const trMetaF32 = new Float32Array(trafficCount * 4);

  let trIdx = 0;
  for (let s = 0; s < allTrafficSegs.length && trIdx < trafficCount; s += 1) {
    const seg = allTrafficSegs[s];
    const share = s === allTrafficSegs.length - 1
      ? trafficCount - trIdx
      : Math.max(2, Math.round((seg.len / totalTrafficLen) * trafficCount));
    for (let k = 0; k < share && trIdx < trafficCount; k += 1) {
      const o3 = trIdx * 3;
      const o4 = trIdx * 4;
      trStartF32[o3] = seg.start.x;
      trStartF32[o3 + 1] = seg.start.y;
      trStartF32[o3 + 2] = seg.start.z;
      trEndF32[o3] = seg.end.x;
      trEndF32[o3 + 1] = seg.end.y;
      trEndF32[o3 + 2] = seg.end.z;

      const speedMps = rngTraffic.float(21, 31);
      trMetaF32[o4] = rngTraffic.float(0, 1);
      trMetaF32[o4 + 1] = speedMps / Math.max(40, seg.len);
      trMetaF32[o4 + 2] = seg.laneType;
      trMetaF32[o4 + 3] = rngTraffic.float(0, 1);
      trIdx += 1;
    }
  }

  const trafficGeo = makeQuadInstancedGeometry(
    THREE,
    trIdx,
    [
      ['aStart', trStartF32, 3],
      ['aEnd', trEndF32, 3],
      ['aMeta', trMetaF32, 4],
    ],
    bridgeCenter,
    bridgeRadius,
  );

  const trafficMat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });

  {
    const aStart = attribute('aStart', 'vec3');
    const aEnd = attribute('aEnd', 'vec3');
    const aMeta = attribute('aMeta', 'vec4');

    const uProgress = fract(aMeta.x.add(uTrafficPhase.mul(aMeta.y)));
    const worldPos = mix(aStart, aEnd, uProgress);
    const vWorldPos = varying(worldPos, 'vTrafficWorld');
    const vMeta = varying(aMeta, 'vTrafficMeta');
    const vProg = varying(uProgress, 'vTrafficProg');

    // Compute FrontSide-safe camera-facing tangent basis so both westbound & eastbound lanes face camera!
    const toCamVec = cameraPosition.sub(worldPos);
    const dist = length(toCamVec);
    const toCam = normalize(toCamVec);
    const camRight = normalize(cross(vec3(0, 1, 0), toCam));
    const segDir = normalize(aEnd.sub(aStart));
    const projRaw = segDir.sub(toCam.mul(dot(segDir, toCam)));
    const projLen = length(projRaw);
    const alignedDir = mix(camRight, normalize(projRaw.add(vec3(0.0001, 0.0, 0.0))), smoothstep(0.05, 0.25, projLen));
    // Ensure streakRight has positive dot with camRight so cross(streakRight, streakUp) === +toCam!
    const flipSign = smoothstep(-0.01, 0.01, dot(alignedDir, camRight)).mul(2.0).sub(1.0);
    const streakRight = alignedDir.mul(flipSign);
    const streakUp = cross(toCam, streakRight);

    const heightSz = dist.mul(0.00030).add(1.6).mul(float(1.0).add(uFogSoft.mul(0.32)));
    const lengthSz = heightSz.mul(2.35);

    trafficMat.positionNode = worldPos
      .add(streakRight.mul(positionLocal.x.mul(lengthSz)))
      .add(streakUp.mul(positionLocal.y.mul(heightSz)));

    const dUv = uv().sub(vec2(0.5, 0.5));
    const r2 = dot(dUv, dUv);
    const core = exp(r2.mul(-32.0));
    const halo = exp(r2.mul(-7.5)).mul(0.24);
    const edgeFade = smoothstep(0.25, 0.08, r2);
    const radial = core.add(halo).mul(edgeFade);

    const segEdge = smoothstep(0.0, 0.06, vProg).mul(smoothstep(1.0, 0.94, vProg));
    const active = smoothstep(uTrafficDensity.add(0.06), uTrafficDensity.sub(0.04), vMeta.w);

    const headCol = color(0xfff1d4);
    const tailCol = color(0xff2a1a);
    const vehCol = mix(headCol, tailCol, vMeta.z);
    const hdrCol = vehCol.mul(uTrafficMaster).mul(active).mul(segEdge).mul(float(1.15).add(uStormFloor.mul(0.65)));

    const inScatter = ctx.atmosphere.apply(vec3(0.0, 0.0, 0.0), vWorldPos);
    const attenuated = max(ctx.atmosphere.apply(hdrCol, vWorldPos).sub(inScatter), vec3(0.0, 0.0, 0.0));

    trafficMat.colorNode = attenuated;
    trafficMat.opacityNode = radial;
  }

  const trafficMesh = new THREE.Mesh(trafficGeo, trafficMat);
  trafficMesh.name = 'bay-bridge-traffic';
  trafficMesh.frustumCulled = false;
  trafficMesh.renderOrder = 44;
  ctx.root.add(trafficMesh);

  // --- Draw Call 7: Crisp Synchronized Red Aviation Beacons atop all 5 Towers (FrontSide!) ---
  const beaconCount = beaconList.length;
  const bPosF32 = new Float32Array(beaconCount * 3);
  const bPhaseF32 = new Float32Array(beaconCount);
  for (let i = 0; i < beaconCount; i += 1) {
    bPosF32[i * 3] = beaconList[i].x;
    bPosF32[i * 3 + 1] = beaconList[i].y;
    bPosF32[i * 3 + 2] = beaconList[i].z;
    bPhaseF32[i] = beaconList[i].phase;
  }

  const beaconGeo = makeQuadInstancedGeometry(
    THREE,
    beaconCount,
    [
      ['aPos', bPosF32, 3],
      ['aPhase', bPhaseF32, 1],
    ],
    bridgeCenter,
    bridgeRadius,
  );

  const beaconMat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });

  {
    const aPos = attribute('aPos', 'vec3');
    const aPhase = attribute('aPhase', 'float');
    const vWorldCenter = varying(aPos, 'vBeaconWorld');
    const vPhase = varying(aPhase, 'vBeaconPhase');

    const toCamVec = cameraPosition.sub(aPos);
    const dist = length(toCamVec);
    const toCam = normalize(toCamVec);
    const camRight = normalize(cross(vec3(0, 1, 0), toCam));
    const camUp = cross(toCam, camRight);

    // Razor-sharp photographic pinpoint ruby gems (~2.5-3.5px core, tight halo!)
    const quadSize = dist.mul(0.00072).add(2.0).mul(float(1.0).add(uFogSoft.mul(0.45)));
    beaconMat.positionNode = aPos
      .add(camRight.mul(positionLocal.x.mul(quadSize)))
      .add(camUp.mul(positionLocal.y.mul(quadSize)));

    const dUv = uv().sub(vec2(0.5, 0.5));
    const r2 = dot(dUv, dUv);
    const core = exp(r2.mul(-52.0));
    const halo = exp(r2.mul(-10.5)).mul(0.24);
    const edgeFade = smoothstep(0.25, 0.08, r2);
    const radial = core.add(halo).mul(edgeFade);

    const pulseWave = cos(uTime.mul(2.1).add(vPhase.mul(0.35))).mul(0.5).add(0.5);
    const pulse = float(0.46).add(pow(pulseWave, float(1.8)).mul(0.85));

    const beaconCol = color(0xff1e14).mul(pulse).mul(uBeaconMaster).mul(float(2.4).add(uStormFloor.mul(1.2)));
    const inScatter = ctx.atmosphere.apply(vec3(0.0, 0.0, 0.0), vWorldCenter);
    const attenuated = max(ctx.atmosphere.apply(beaconCol, vWorldCenter).sub(inScatter), vec3(0.0, 0.0, 0.0));

    beaconMat.colorNode = attenuated;
    beaconMat.opacityNode = radial;
  }

  const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
  beaconMesh.name = 'bay-bridge-beacons';
  beaconMesh.frustumCulled = false;
  beaconMesh.renderOrder = 45;
  ctx.root.add(beaconMesh);

  // --- Register Shared Emitters for Bay Water Reflections (3D-04) & Fog In-Scatter (3D-11) ---
  const ledEmitCol = new Float32Array(ledCount * 3);
  const ledEmitInt = new Float32Array(ledCount);
  for (let i = 0; i < ledCount; i += 1) {
    const faceTint = ledParamF32[i * 4 + 3];
    const mixAmt = clamp(faceTint * 0.35 + 0.5, 0, 1);
    ledEmitCol[i * 3] = 0.84 + mixAmt * 0.04;
    ledEmitCol[i * 3 + 1] = 0.83 + mixAmt * 0.03;
    ledEmitCol[i * 3 + 2] = 0.90 - mixAmt * 0.03;
    ledEmitInt[i] = 0.65 + ledParamF32[i * 4 + 1] * 0.35;
  }
  ctx.emitters.register('bay-bridge-leds', {
    positions: ledPosF32,
    colors: ledEmitCol,
    intensities: ledEmitInt,
    count: ledCount,
  });

  const deckEmitTotal = Math.min(MAX_DECK_EMITTERS, deckLightCount + beaconCount);
  const deckEmitPos = new Float32Array(deckEmitTotal * 3);
  const deckEmitCol = new Float32Array(deckEmitTotal * 3);
  const deckEmitInt = new Float32Array(deckEmitTotal);
  const deckCopyCount = Math.min(deckLightCount, deckEmitTotal - beaconCount);
  for (let i = 0; i < deckCopyCount; i += 1) {
    deckEmitPos[i * 3] = deckLightPosF32[i * 3];
    deckEmitPos[i * 3 + 1] = deckLightPosF32[i * 3 + 1];
    deckEmitPos[i * 3 + 2] = deckLightPosF32[i * 3 + 2];
    deckEmitCol[i * 3] = deckLightColF32[i * 3];
    deckEmitCol[i * 3 + 1] = deckLightColF32[i * 3 + 1];
    deckEmitCol[i * 3 + 2] = deckLightColF32[i * 3 + 2];
    deckEmitInt[i] = deckLightMetaF32[i * 4 + 1];
  }
  for (let i = 0; i < beaconCount; i += 1) {
    const idx = deckCopyCount + i;
    if (idx >= deckEmitTotal) break;
    deckEmitPos[idx * 3] = bPosF32[i * 3];
    deckEmitPos[idx * 3 + 1] = bPosF32[i * 3 + 1];
    deckEmitPos[idx * 3 + 2] = bPosF32[i * 3 + 2];
    deckEmitCol[idx * 3] = 1.0;
    deckEmitCol[idx * 3 + 1] = 0.11;
    deckEmitCol[idx * 3 + 2] = 0.07;
    deckEmitInt[idx] = 2.2;
  }
  ctx.emitters.register('bay-bridge-deck', {
    positions: deckEmitPos,
    colors: deckEmitCol,
    intensities: deckEmitInt,
    count: deckEmitTotal,
  });

  // --- Frame Update (ZERO allocations, continuous time & weather curves only) ---
  function update(frame) {
    const t = frame.time || 0;
    const clock = frame.clock || {};
    const sky = frame.sky || {};

    const night = clamp(clock.night ?? 0, 0, 1);
    const golden = clamp(clock.golden ?? 0, 0, 1);
    const twilight = clamp(clock.twilight ?? 0, 0, 1);
    const daylight = clamp(clock.daylight ?? 0, 0, 1);

    const fog = clamp(sky.fog ?? 0.1, 0, 1);
    const storm = clamp(sky.storm ?? 0, 0, 1);
    const sparkle = clamp(sky.sparkle ?? 0.7, 0, 1);
    const lightsVis = clamp(sky.lightsVisibility ?? 1.0, 0, 1);

    // Expressive time-of-day curve:
    // 12:00 daylight -> 0.02 (clean steel), 16:40 golden -> 0.20, 17:20 twilight -> 0.56, 23:00 night -> 1.0
    const eveningOn = clamp(night + twilight * 0.62 + golden * 0.22, 0, 1);
    const darkFactor = 0.02 + 0.98 * eveningOn;

    // Distinct weather visibility response: crisp bright in clear, gentler in haze, moody yet findable in storm
    const weatherVis = 0.48 + 0.52 * lightsVis;
    const fogCalming = 1.0 - fog * 0.22;

    uTime.value = t * (0.65 + 0.35 * (1.0 - fog * 0.6));
    uLedMaster.value = darkFactor * weatherVis * fogCalming;
    uSparkle.value = sparkle * (0.35 + 0.65 * eveningOn);
    uFogSoft.value = clamp(fog * 0.85 + storm * 0.45, 0, 1.3);
    uStormFloor.value = (fog * 0.45 + storm * 0.75) * eveningOn;

    const deckOn = 0.04 + 0.96 * clamp(night + twilight * 0.78 + golden * 0.38 + storm * 0.30, 0, 1);
    uDeckMaster.value = deckOn * (0.54 + 0.46 * lightsVis);

    uBeaconMaster.value = (0.22 + 0.78 * clamp(eveningOn + fog * 0.45 + storm * 0.55, 0, 1)) * (0.68 + 0.32 * lightsVis);

    const hourDecimal = (clock.hour ?? 23) + (clock.minute ?? 0) / 60;
    const density = trafficDensityForHour(hourDecimal);
    const speedScale = 1.18 - density * 0.32;
    uTrafficDensity.value = density;
    uTrafficPhase.value = t * speedScale;
    uTrafficMaster.value = (0.10 + 0.90 * clamp(eveningOn + golden * 0.35 + storm * 0.40, 0, 1)) * (0.56 + 0.44 * lightsVis);

    // Subtle tower steel night bounce so Art Deco X-bracing & white SAS spire remain sculptural at night
    uNightBounceWest.value = (0.015 + 0.075 * eveningOn) * (1.0 - daylight * 0.85);
    uNightBounceEast.value = (0.025 + 0.105 * eveningOn) * (1.0 - daylight * 0.85);
  }

  function dispose() {
    ctx.root.remove(
      westSteelMesh,
      eastSteelMesh,
      concreteMesh,
      ledMesh,
      deckLightMesh,
      trafficMesh,
      beaconMesh,
    );
    westSteelGeo.dispose();
    eastSteelGeo.dispose();
    concreteGeo.dispose();
    ledGeo.dispose();
    deckLightGeo.dispose();
    trafficGeo.dispose();
    beaconGeo.dispose();

    westSteelMat.dispose();
    eastSteelMat.dispose();
    concreteMat.dispose();
    ledMat.dispose();
    deckLightMat.dispose();
    trafficMat.dispose();
    beaconMat.dispose();
  }

  return { update, dispose };
}
