// Hero Salesforce Tower and Generative LED Crown (3D-06, salesforce-tower slot)
// Authentic Pelli Clarke Pelli tapered rounded-square obelisk (326 m), pearlescent
// glass curtain wall with anti-aliased horizontal spandrel & vertical aluminum fin
// rhythm, sparse warm/cool night office windows, recessed 360-degree generative
// LED crown core behind a 3D sculpted open steel-and-glass lattice exoskeleton,
// subtle tight cobalt atmospheric crown aura, and pulsed red apex aviation beacons.
// Pure TSL node materials (WebGPU + WebGL2), zero allocations in update().

export const meta = {
  id: 'salesforce-tower--goozeman',
  slot: 'salesforce-tower',
  title: 'Hero Salesforce Tower and Crown',
  version: '1.0.0',
  contract: '3d-1',
};

const MAX_CROWN_EMITTERS = 11520;
const MAX_OFFICE_EMITTERS = 420;
const BEACON_COUNT = 4;

function clamp(x, a, b) {
  return Math.min(b, Math.max(a, x));
}

// Smooth Pelli Clarke Pelli entasis taper curve: u in [0, 1] -> radius scale in [0.51, 1.0].
// Full rounded-square base tapering gently through the mid-shaft, then curving gracefully
// inward across the upper floors and 9-story open architectural crown.
function taperAt(u) {
  const uc = clamp(u, 0, 1);
  // Subtle podium flare at the very base, smooth convex obelisk curve upward
  const flare = uc < 0.05 ? (1 - uc / 0.05) * 0.025 : 0;
  return 1.0 + flare - 0.11 * Math.pow(uc, 1.32) - 0.38 * Math.pow(uc, 3.55);
}

// Superellipse exponent softens gently from crisp rounded square (3.9) at the base
// to a softer oval-square obelisk (2.75) at the crown apex.
function superExpAt(u) {
  const uc = clamp(u, 0, 1);
  return 3.9 - 1.15 * Math.pow(uc, 1.8);
}

// Point on a centered superellipse at angle theta, half-widths (rx, rz), exponent p.
function superellipsePoint(theta, rx, rz, p, out) {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const inv = 2 / p;
  const x = (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), inv) * rx;
  const z = (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), inv) * rz;
  out.x = x;
  out.z = z;
  return out;
}

// Analytical outward unit normal (XZ) of a superellipse at angle theta.
function superellipseNormal(theta, rx, rz, p, out) {
  const eps = 0.004;
  const p0 = superellipsePoint(theta - eps, rx, rz, p, { x: 0, z: 0 });
  const p1 = superellipsePoint(theta + eps, rx, rz, p, { x: 0, z: 0 });
  // Tangent along increasing theta: (dx, dz). Outward normal in XZ (+X east, -Z north)
  // Note: for (cos t, sin t), tangent is (-sin t, cos t); outward is (cos t, sin t) = (dz, -dx).
  const tx = p1.x - p0.x;
  const tz = p1.z - p0.z;
  let nx = tz;
  let nz = -tx;
  const len = Math.hypot(nx, nz) || 1;
  nx /= len;
  nz /= len;
  // Ensure outward orientation (positive dot with position)
  const pt = superellipsePoint(theta, rx, rz, p, { x: 0, z: 0 });
  if (nx * pt.x + nz * pt.z < 0) {
    nx = -nx;
    nz = -nz;
  }
  out.x = nx;
  out.z = nz;
  return out;
}

// Lightweight indexed BufferGeometry builder with position, normal, uv, and vec4 aMeta.
class MeshBuilder {
  constructor() {
    this.pos = [];
    this.norm = [];
    this.uv = [];
    this.meta = [];
    this.idx = [];
  }

  addVertex(x, y, z, nx, ny, nz, u, v, m0 = 0, m1 = 0, m2 = 0, m3 = 0) {
    const id = this.pos.length / 3;
    this.pos.push(x, y, z);
    this.norm.push(nx, ny, nz);
    this.uv.push(u, v);
    this.meta.push(m0, m1, m2, m3);
    return id;
  }

  addTri(a, b, c) {
    this.idx.push(a, b, c);
  }

  addQuad(a, b, c, d) {
    this.idx.push(a, b, c, a, c, d);
  }

  // Add a 3D beam segment between two 3D points with explicit radial outward vector (rx,ry,rz).
  // widthT = tangential thickness, depthR = radial depth, metaKind = shader classification.
  addBeam(ax, ay, az, bx, by, bz, rx, ry, rz, halfT, halfR, uStart, vStart, uEnd, vEnd, metaKind, metaHeight0, metaHeight1) {
    const dx = bx - ax;
    const dy = by - ay;
    const dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return;
    const ux = dx / len;
    const uy = dy / len;
    const uz = dz / len;

    // Orthogonalize radial vector against beam axis
    const rDotU = rx * ux + ry * uy + rz * uz;
    let rnx = rx - rDotU * ux;
    let rny = ry - rDotU * uy;
    let rnz = rz - rDotU * uz;
    const rLen = Math.hypot(rnx, rny, rnz) || 1;
    rnx /= rLen;
    rny /= rLen;
    rnz /= rLen;

    // Tangent vector = cross(u, r)
    const tx = uy * rnz - uz * rny;
    const ty = uz * rnx - ux * rnz;
    const tz = ux * rny - uy * rnx;

    // 4 corners at start (A) and end (B): outer-left, outer-right, inner-right, inner-left
    const corners = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ];

    const faceNormals = [
      [rnx, rny, rnz, 1.0],      // outer face (catches sun/sky)
      [tx, ty, tz, 0.45],        // right flank (catches LED edge bounce)
      [-rnx, -rny, -rnz, 0.0],   // inner face (faces LED core directly)
      [-tx, -ty, -tz, 0.45],     // left flank (catches LED edge bounce)
    ];

    for (let f = 0; f < 4; f += 1) {
      const c0 = corners[f];
      const c1 = corners[(f + 1) % 4];
      const fn = faceNormals[f];
      const ox0 = tx * (c0[0] * halfT) + rnx * (c0[1] * halfR);
      const oy0 = ty * (c0[0] * halfT) + rny * (c0[1] * halfR);
      const oz0 = tz * (c0[0] * halfT) + rnz * (c0[1] * halfR);

      const ox1 = tx * (c1[0] * halfT) + rnx * (c1[1] * halfR);
      const oy1 = ty * (c1[0] * halfT) + rny * (c1[1] * halfR);
      const oz1 = tz * (c1[0] * halfT) + rnz * (c1[1] * halfR);

      const i0 = this.addVertex(ax + ox0, ay + oy0, az + oz0, fn[0], fn[1], fn[2], uStart, vStart, metaKind, fn[3], metaHeight0, 0);
      const i1 = this.addVertex(ax + ox1, ay + oy1, az + oz1, fn[0], fn[1], fn[2], uStart, vStart, metaKind, fn[3], metaHeight0, 0);
      const i2 = this.addVertex(bx + ox1, by + oy1, bz + oz1, fn[0], fn[1], fn[2], uEnd, vEnd, metaKind, fn[3], metaHeight1, 0);
      const i3 = this.addVertex(bx + ox0, by + oy0, bz + oz0, fn[0], fn[1], fn[2], uEnd, vEnd, metaKind, fn[3], metaHeight1, 0);
      // Orient winding outward
      const e1x = (ax + ox1) - (ax + ox0);
      const e1y = (ay + oy1) - (ay + oy0);
      const e1z = (az + oz1) - (az + oz0);
      const e2x = (bx + ox1) - (ax + ox0);
      const e2y = (by + oy1) - (ay + oy0);
      const e2z = (bz + oz1) - (az + oz0);
      const cx = e1y * e2z - e1z * e2y;
      const cy = e1z * e2x - e1x * e2z;
      const cz = e1x * e2y - e1y * e2x;
      if (cx * fn[0] + cy * fn[1] + cz * fn[2] >= 0) {
        this.addQuad(i0, i1, i2, i3);
      } else {
        this.addQuad(i0, i3, i2, i1);
      }
    }
  }

  build(THREE) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(this.norm, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geom.setAttribute('aMeta', new THREE.Float32BufferAttribute(this.meta, 4));
    geom.setIndex(this.idx);
    geom.computeBoundingSphere();
    return geom;
  }
}

// Compute SoMa street-grid yaw from Market Street anchor polyline, falling back to authentic 44.4 deg.
function computeSomaYaw(geo) {
  const line = geo && geo.anchors && geo.anchors.marketStreet && geo.anchors.marketStreet.centerline;
  if (Array.isArray(line) && line.length >= 2) {
    const a = line[0];
    const b = line[line.length - 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    if (Math.hypot(dx, dz) > 50) {
      // Azimuth east of north (+X east, -Z north)
      return Math.atan2(dx, -dz);
    }
  }
  return 0.775;
}

// Build Draw Call 1: Tapered rounded-square glass curtain-wall shaft + subterranean podium skirt + top slab.
function buildShaftGeometry(THREE, cfg) {
  const { halfW, halfD, totalHeight, crownBottom, skirtDepth, radialSegs, heightSegs } = cfg;
  const b = new MeshBuilder();
  const pt = { x: 0, z: 0 };
  const nm = { x: 0, z: 0 };

  // Build vertical profile heights from -skirtDepth up to crownBottom
  const ys = [-skirtDepth, -skirtDepth * 0.4, 0];
  for (let i = 1; i <= heightSegs; i += 1) {
    ys.push((i / heightSegs) * crownBottom);
  }

  const rowStarts = [];
  for (let r = 0; r < ys.length; r += 1) {
    const y = ys[r];
    const uH = clamp(y / totalHeight, 0, 1);
    const s = y < 0 ? taperAt(0) * 1.015 : taperAt(uH);
    const p = superExpAt(uH);
    const rx = halfW * s;
    const rz = halfD * s;

    // Approximate slope dy/dr for accurate tilted outward normal
    const du = 0.004;
    const sNext = y < 0 ? s : taperAt(clamp(uH + du, 0, 1));
    const slopeTilt = y < 0 ? 0 : -((sNext - s) * halfW) / (du * totalHeight);

    rowStarts.push(b.pos.length / 3);
    for (let i = 0; i <= radialSegs; i += 1) {
      const frac = i / radialSegs;
      const theta = frac * Math.PI * 2;
      superellipsePoint(theta, rx, rz, p, pt);
      superellipseNormal(theta, rx, rz, p, nm);

      let nx = nm.x;
      let ny = slopeTilt;
      let nz = nm.z;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;

      // Cornerness measure: peaks near the 4 rounded corners (theta = pi/4 + k*pi/2)
      const cornerness = Math.pow(Math.abs(Math.sin(2 * theta)), 1.5);
      // uv.x = 0..4 (1.0 per facade face), uv.y = elevation in meters above baseY
      // aMeta = (uH, cornerness, isCapOrPodium, theta / (2*PI))
      const isPodium = y < 14 ? 1.0 : 0.0;
      b.addVertex(pt.x, y, pt.z, nx, ny, nz, frac * 4, y, uH, cornerness, isPodium, frac);
    }
  }

  const stride = radialSegs + 1;
  for (let r = 0; r < ys.length - 1; r += 1) {
    const a0 = rowStarts[r];
    const b0 = rowStarts[r + 1];
    for (let i = 0; i < radialSegs; i += 1) {
      // Outward CCW winding: cross(+Y, +theta) points along outward radial normal
      b.addQuad(a0 + i, b0 + i, b0 + i + 1, a0 + i + 1);
    }
  }

  // Dark structural roof deck at crownBottom so there is no hollow void below the LED core
  const uTop = clamp(crownBottom / totalHeight, 0, 1);
  const sTop = taperAt(uTop);
  const pTop = superExpAt(uTop);
  const centerIdx = b.addVertex(0, crownBottom, 0, 0, 1, 0, 0, crownBottom, uTop, 0, 2.0, 0);
  const rimStart = b.pos.length / 3;
  for (let i = 0; i <= radialSegs; i += 1) {
    const frac = i / radialSegs;
    const theta = frac * Math.PI * 2;
    superellipsePoint(theta, halfW * sTop, halfD * sTop, pTop, pt);
    b.addVertex(pt.x, crownBottom, pt.z, 0, 1, 0, frac * 4, crownBottom, uTop, 0, 2.0, frac);
  }
  for (let i = 0; i < radialSegs; i += 1) {
    b.addTri(centerIdx, rimStart + i + 1, rimStart + i);
  }

  return b.build(THREE);
}

// Build Draw Call 2: Recessed 360-degree luminous LED crown drum sitting inside the open lattice.
function buildCrownCoreGeometry(THREE, cfg) {
  const { halfW, halfD, totalHeight, crownBottom, crownTop, radialSegs, crownCoreSegs } = cfg;
  const b = new MeshBuilder();
  const pt = { x: 0, z: 0 };
  const nm = { x: 0, z: 0 };

  const inset = 2.6; // Recessed 2.6 m inside the outer architectural steel-glass exoskeleton
  const yStart = crownBottom + 1.0;
  const yEnd = crownTop - 2.4;
  const span = Math.max(8, yEnd - yStart);

  const rowStarts = [];
  for (let r = 0; r <= crownCoreSegs; r += 1) {
    const v = r / crownCoreSegs;
    const y = yStart + v * span;
    const uH = clamp(y / totalHeight, 0, 1);
    const s = taperAt(uH);
    const p = superExpAt(uH);
    const rx = Math.max(4, halfW * s - inset);
    const rz = Math.max(4, halfD * s - inset);

    const du = 0.004;
    const sNext = taperAt(clamp(uH + du, 0, 1));
    const slopeTilt = -((sNext - s) * halfW) / (du * totalHeight);

    rowStarts.push(b.pos.length / 3);
    for (let i = 0; i <= radialSegs; i += 1) {
      const frac = i / radialSegs;
      const theta = frac * Math.PI * 2;
      superellipsePoint(theta, rx, rz, p, pt);
      superellipseNormal(theta, rx, rz, p, nm);
      let nx = nm.x;
      let ny = slopeTilt;
      let nz = nm.z;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;

      // uv = (azimuth 0..1, crownV 0..1), aMeta = (theta, y/totalHeight, 0=side, cornerness)
      const cornerness = Math.pow(Math.abs(Math.sin(2 * theta)), 1.4);
      b.addVertex(pt.x, y, pt.z, nx, ny, nz, frac, v, theta, uH, 0.0, cornerness);
    }
  }

  for (let r = 0; r < crownCoreSegs; r += 1) {
    const a0 = rowStarts[r];
    const b0 = rowStarts[r + 1];
    for (let i = 0; i < radialSegs; i += 1) {
      b.addQuad(a0 + i, b0 + i, b0 + i + 1, a0 + i + 1);
    }
  }

  // Recessed interior dark-blue mechanical roof cap inside the open oculus
  const uCap = clamp(yEnd / totalHeight, 0, 1);
  const sCap = taperAt(uCap);
  const pCap = superExpAt(uCap);
  const rxCap = Math.max(4, halfW * sCap - inset);
  const rzCap = Math.max(4, halfD * sCap - inset);
  const capCenter = b.addVertex(0, yEnd - 0.8, 0, 0, 1, 0, 0.5, 1.0, 0, uCap, 1.0, 0);
  const capRing = b.pos.length / 3;
  for (let i = 0; i <= radialSegs; i += 1) {
    const frac = i / radialSegs;
    const theta = frac * Math.PI * 2;
    superellipsePoint(theta, rxCap, rzCap, pCap, pt);
    b.addVertex(pt.x, yEnd, pt.z, 0, 1, 0, frac, 1.0, theta, uCap, 1.0, 0);
  }
  for (let i = 0; i < radialSegs; i += 1) {
    b.addTri(capCenter, capRing + i + 1, capRing + i);
  }

  return b.build(THREE);
}

// Build Draw Call 3: 3D sculpted open architectural steel-and-glass lattice crown exoskeleton.
// Vertical projecting fins + horizontal tapered perimeter rings + upper diagrid bracing +
// bold crown base collar and curved top oculus parapet rim.
function buildCrownLatticeGeometry(THREE, cfg) {
  const { halfW, halfD, totalHeight, crownBottom, crownTop, finCount, ringCount, latticeSubdiv } = cfg;
  const b = new MeshBuilder();

  const span = Math.max(12, crownTop - crownBottom);
  const sampleRingPt = (theta, y, radialOffset) => {
    const uH = clamp(y / totalHeight, 0, 1);
    const s = taperAt(uH);
    const p = superExpAt(uH);
    const rx = halfW * s + radialOffset;
    const rz = halfD * s + radialOffset;
    const pt = superellipsePoint(theta, rx, rz, p, { x: 0, z: 0 });
    const nm = superellipseNormal(theta, rx, rz, p, { x: 0, z: 0 });
    return { x: pt.x, y, z: pt.z, nx: nm.x, nz: nm.z };
  };

  // 1. Vertical sculpted architectural fins / mullions (24 around the superellipse, 6 per face)
  // Crisp tapered silhouette width (~0.68-0.92 m) with wide ~4 px luminous LED apertures between fins!
  const vSegs = 8;
  for (let k = 0; k < finCount; k += 1) {
    const frac = k / finCount;
    const theta = (frac + 0.5 / finCount) * Math.PI * 2;
    // Slightly bolder primary structural piers every 3rd fin (corner / quarter piers)
    const isMajor = (k % 3 === 0);
    const halfT = isMajor ? 0.46 : 0.34;
    const halfR = isMajor ? 0.92 : 0.76;
    const radOff = -0.32;

    for (let sIdx = 0; sIdx < vSegs; sIdx += 1) {
      const v0 = sIdx / vSegs;
      const v1 = (sIdx + 1) / vSegs;
      const y0 = crownBottom + v0 * span;
      const y1 = crownBottom + v1 * span;
      const p0 = sampleRingPt(theta, y0, radOff);
      const p1 = sampleRingPt(theta, y1, radOff);
      // Taper fin width subtly near the very top rim for crisp architectural refinement
      const topNarrow = 1.0 - 0.14 * v1;
      b.addBeam(
        p0.x, p0.y, p0.z,
        p1.x, p1.y, p1.z,
        (p0.nx + p1.nx) * 0.5, 0.18, (p0.nz + p1.nz) * 0.5,
        halfT * topNarrow, halfR,
        frac, v0, frac, v1,
        isMajor ? 1.0 : 0.5, v0, v1,
      );
    }
  }

  // 2. Horizontal tapered perimeter ring beams (spandrel hoops across the open crown)
  // Includes bolder crown base collar (r=0) and curved top oculus parapet ring (r=ringCount-1)
  const hSegs = latticeSubdiv;
  for (let r = 0; r < ringCount; r += 1) {
    const v = r / (ringCount - 1);
    const y = crownBottom + v * span;
    const isBase = r === 0;
    const isTop = r === ringCount - 1;
    const halfVert = isBase ? 0.95 : (isTop ? 0.85 : 0.36);
    const halfRad = isBase ? 1.12 : (isTop ? 1.10 : 0.78);
    const radOff = isTop ? -0.42 : -0.32;

    for (let i = 0; i < hSegs; i += 1) {
      const f0 = i / hSegs;
      const f1 = (i + 1) / hSegs;
      const t0 = f0 * Math.PI * 2;
      const t1 = f1 * Math.PI * 2;
      const p0 = sampleRingPt(t0, y, radOff);
      const p1 = sampleRingPt(t1, y, radOff);
      b.addBeam(
        p0.x, p0.y, p0.z,
        p1.x, p1.y, p1.z,
        (p0.nx + p1.nx) * 0.5, isTop ? 0.25 : 0.08, (p0.nz + p1.nz) * 0.5,
        halfVert, halfRad,
        f0, v, f1, v,
        (isBase || isTop) ? 2.0 : 0.8, v, v,
      );
    }
  }

  // 3. Fine recessed architectural diagrid filigree bracing spanning alternating crown tiers
  // Adds subtle structural depth up close without muddying the crisp orthogonal lattice at 6 km!
  const diagTiers = ringCount - 1;
  for (let t = 0; t < diagTiers; t += 1) {
    const v0 = t / diagTiers;
    const v1 = (t + 1) / diagTiers;
    const y0 = crownBottom + v0 * span;
    const y1 = crownBottom + v1 * span;
    const dir = (t % 2 === 0) ? 1 : -1;

    for (let k = 0; k < finCount; k += 2) {
      const kNext = (k + dir + finCount) % finCount;
      const th0 = ((k + 0.5) / finCount) * Math.PI * 2;
      const th1 = ((kNext + 0.5) / finCount) * Math.PI * 2;
      const p0 = sampleRingPt(th0, y0, -1.05);
      const p1 = sampleRingPt(th1, y1, -1.05);
      b.addBeam(
        p0.x, p0.y, p0.z,
        p1.x, p1.y, p1.z,
        (p0.nx + p1.nx) * 0.5, 0.12, (p0.nz + p1.nz) * 0.5,
        0.16, 0.32,
        k / finCount, v0, kNext / finCount, v1,
        0.25, v0, v1,
      );
    }
  }

  return b.build(THREE);
}

// Build Draw Call 4: Four crisp aviation warning beacons mounted on the curved apex parapet.
function buildBeaconsGeometry(THREE, cfg) {
  const { halfW, halfD, totalHeight, crownTop } = cfg;
  const uTop = clamp(crownTop / totalHeight, 0, 1);
  const sTop = taperAt(uTop);
  const pTop = superExpAt(uTop);
  const rx = halfW * sTop - 0.6;
  const rz = halfD * sTop - 0.6;

  const b = new MeshBuilder();
  const beaconPositions = [];
  const pt = { x: 0, z: 0 };

  // Place 4 beacons at the four rounded corners of the apex parapet (plus slightly elevated mast)
  const segU = 10;
  const segV = 6;
  const radius = 1.15;
  const mastY = crownTop + 1.35;

  for (let k = 0; k < BEACON_COUNT; k += 1) {
    const theta = (k * 0.5 + 0.25) * Math.PI;
    superellipsePoint(theta, rx, rz, pTop, pt);
    beaconPositions.push({ x: pt.x, y: mastY, z: pt.z });

    const startIdx = b.pos.length / 3;
    for (let iv = 0; iv <= segV; iv += 1) {
      const phi = (iv / segV) * Math.PI;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);
      for (let iu = 0; iu <= segU; iu += 1) {
        const lam = (iu / segU) * Math.PI * 2;
        const nx = sinP * Math.cos(lam);
        const ny = cosP;
        const nz = sinP * Math.sin(lam);
        b.addVertex(
          pt.x + nx * radius,
          mastY + ny * radius,
          pt.z + nz * radius,
          nx, ny, nz,
          iu / segU, iv / segV,
          k, 0, 0, 0,
        );
      }
    }
    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv += 1) {
      for (let iu = 0; iu < segU; iu += 1) {
        const a = startIdx + iv * stride + iu;
        const bIdx = a + 1;
        const c = a + stride + 1;
        const d = a + stride;
        b.addQuad(a, bIdx, c, d);
      }
    }
  }

  return { geometry: b.build(THREE), positions: beaconPositions };
}

// Build Draw Call 5: Tight feather-soft outer atmospheric crown corona shell (additive).
function buildCrownHaloGeometry(THREE, cfg) {
  const { halfW, halfD, totalHeight, crownBottom, crownTop, haloRadSegs } = cfg;
  const b = new MeshBuilder();
  const pt = { x: 0, z: 0 };
  const nm = { x: 0, z: 0 };

  const y0 = crownBottom - 7.0;
  const y1 = crownTop + 6.5;
  const vSegs = 12;

  const rowStarts = [];
  for (let r = 0; r <= vSegs; r += 1) {
    const v = r / vSegs;
    const y = y0 + v * (y1 - y0);
    const uH = clamp(y / totalHeight, 0, 1);
    const s = taperAt(uH);
    const p = superExpAt(uH);
    // Smooth radial bulge hugging the crown tightly (~4.8 m at middle, tapering in at top/bottom)
    const bulge = 1.6 + 3.6 * Math.sin(v * Math.PI);
    const rx = halfW * s + bulge;
    const rz = halfD * s + bulge;

    rowStarts.push(b.pos.length / 3);
    for (let i = 0; i <= haloRadSegs; i += 1) {
      const frac = i / haloRadSegs;
      const theta = frac * Math.PI * 2;
      superellipsePoint(theta, rx, rz, p, pt);
      superellipseNormal(theta, rx, rz, p, nm);
      b.addVertex(pt.x, y, pt.z, nm.x, 0.1, nm.z, frac, v, 0, 0, 0, 0);
    }
  }

  for (let r = 0; r < vSegs; r += 1) {
    const a0 = rowStarts[r];
    const b0 = rowStarts[r + 1];
    for (let i = 0; i < haloRadSegs; i += 1) {
      b.addQuad(a0 + i, b0 + i, b0 + i + 1, a0 + i + 1);
    }
  }

  return b.build(THREE);
}

// Build shared emitter buffers (<= 12,000 total) in world space for 3D-04 water, 3D-11 fog, 3D-13 bloom.
function buildEmitterData(cfg, beaconLocalPositions, rng) {
  const {
    baseX, baseY, baseZ, yaw, halfW, halfD, totalHeight, crownBottom, crownTop,
    crownCols, crownRows, officeCount,
  } = cfg;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const toWorld = (lx, ly, lz) => ({
    x: baseX + lx * cosY + lz * sinY,
    y: baseY + ly,
    z: baseZ - lx * sinY + lz * cosY,
  });

  // 1. Crown LED emitters distributed across the recessed crown superellipse
  const crownCount = Math.min(MAX_CROWN_EMITTERS, crownCols * crownRows);
  const crownPositions = new Float32Array(crownCount * 3);
  const crownColors = new Float32Array(crownCount * 3);
  const crownBaseIntensities = new Float32Array(crownCount);
  const crownIntensities = new Float32Array(crownCount);

  const yStart = crownBottom + 1.5;
  const yEnd = crownTop - 2.6;
  const pt = { x: 0, z: 0 };
  let idx = 0;
  for (let r = 0; r < crownRows && idx < crownCount; r += 1) {
    const v = (r + 0.5) / crownRows;
    const y = yStart + v * (yEnd - yStart);
    const uH = clamp(y / totalHeight, 0, 1);
    const s = taperAt(uH);
    const p = superExpAt(uH);
    const rx = Math.max(4, halfW * s - 2.4);
    const rz = Math.max(4, halfD * s - 2.4);
    // Vertical crown envelope: brightest in the luminous core band, softer at edges
    const vEnv = Math.sin(v * Math.PI) * 0.65 + 0.35;

    for (let c = 0; c < crownCols && idx < crownCount; c += 1) {
      const frac = (c + 0.5) / crownCols;
      const theta = frac * Math.PI * 2;
      superellipsePoint(theta, rx, rz, p, pt);
      const wp = toWorld(pt.x, y, pt.z);
      crownPositions[idx * 3] = wp.x;
      crownPositions[idx * 3 + 1] = wp.y;
      crownPositions[idx * 3 + 2] = wp.z;

      // Blend authentic REFERENCES.md crown palette: core #8cbaff -> body #3f5dba
      const wave = 0.5 + 0.5 * Math.sin(theta * 3.0 + v * 5.2 + rng.float(-0.2, 0.2));
      const coreMix = clamp(vEnv * (0.35 + 0.65 * wave), 0, 1);
      // Linear-ish RGB from #3f5dba (0.247, 0.365, 0.729) to #8cbaff (0.549, 0.729, 1.0)
      crownColors[idx * 3] = 0.247 + (0.549 - 0.247) * coreMix;
      crownColors[idx * 3 + 1] = 0.365 + (0.729 - 0.365) * coreMix;
      crownColors[idx * 3 + 2] = 0.729 + (1.000 - 0.729) * coreMix;

      const baseI = (0.55 + 0.75 * coreMix) * vEnv;
      crownBaseIntensities[idx] = baseI;
      crownIntensities[idx] = baseI;
      idx += 1;
    }
  }

  // 2. Apex aviation warning beacon emitters (4)
  const beaconPositions = new Float32Array(BEACON_COUNT * 3);
  const beaconColors = new Float32Array(BEACON_COUNT * 3);
  const beaconIntensities = new Float32Array(BEACON_COUNT);
  for (let k = 0; k < BEACON_COUNT; k += 1) {
    const wp = toWorld(beaconLocalPositions[k].x, beaconLocalPositions[k].y, beaconLocalPositions[k].z);
    beaconPositions[k * 3] = wp.x;
    beaconPositions[k * 3 + 1] = wp.y;
    beaconPositions[k * 3 + 2] = wp.z;
    beaconColors[k * 3] = 1.0;
    beaconColors[k * 3 + 1] = 0.14;
    beaconColors[k * 3 + 2] = 0.11;
    beaconIntensities[k] = 1.1;
  }

  // 3. Sparse lit office glazing emitters along the main curtain wall shaft
  const officePositions = new Float32Array(officeCount * 3);
  const officeColors = new Float32Array(officeCount * 3);
  const officeBaseIntensities = new Float32Array(officeCount);
  const officeIntensities = new Float32Array(officeCount);
  for (let i = 0; i < officeCount; i += 1) {
    const floorFrac = rng.float(0.08, 0.96);
    const y = 16 + floorFrac * (crownBottom - 20);
    const uH = clamp(y / totalHeight, 0, 1);
    const s = taperAt(uH);
    const p = superExpAt(uH);
    const theta = rng.float(0, Math.PI * 2);
    superellipsePoint(theta, halfW * s + 0.3, halfD * s + 0.3, p, pt);
    const wp = toWorld(pt.x, y, pt.z);
    officePositions[i * 3] = wp.x;
    officePositions[i * 3 + 1] = wp.y;
    officePositions[i * 3 + 2] = wp.z;

    const isCool = rng.float(0, 1) > 0.72;
    if (isCool) {
      officeColors[i * 3] = 0.59;
      officeColors[i * 3 + 1] = 0.67;
      officeColors[i * 3 + 2] = 0.82;
    } else {
      officeColors[i * 3] = 0.85;
      officeColors[i * 3 + 1] = 0.66;
      officeColors[i * 3 + 2] = 0.49;
    }
    const baseI = rng.float(0.22, 0.52);
    officeBaseIntensities[i] = baseI;
    officeIntensities[i] = baseI;
  }

  return {
    crown: {
      positions: crownPositions,
      colors: crownColors,
      baseIntensities: crownBaseIntensities,
      intensities: crownIntensities,
      count: crownCount,
    },
    beacons: {
      positions: beaconPositions,
      colors: beaconColors,
      intensities: beaconIntensities,
      count: BEACON_COUNT,
    },
    offices: {
      positions: officePositions,
      colors: officeColors,
      baseIntensities: officeBaseIntensities,
      intensities: officeIntensities,
      count: officeCount,
    },
  };
}

export async function setup(ctx) {
  const { THREE, TSL, geo, uniforms, quality } = ctx;
  const rng = ctx.rng('tower');
  const seedOffset = rng.float(0.0, 97.0);

  // Extract Salesforce Tower anchor robustly (compatible with both stub and 3D-00 real geodata)
  const sf = (geo && geo.anchors && geo.anchors.salesforceTower) || {};
  const fallbackBase = geo && typeof geo.toLocal === 'function'
    ? geo.toLocal(37.7897, -122.3972, 8)
    : { x: 4409.58, y: 8, z: -4085.43 };
  const rawBase = sf.base || fallbackBase;
  const baseX = Number.isFinite(rawBase.x) ? rawBase.x : fallbackBase.x;
  const baseZ = Number.isFinite(rawBase.z) ? rawBase.z : fallbackBase.z;
  const terrainY = geo && geo.terrain && typeof geo.terrain.heightAt === 'function'
    ? geo.terrain.heightAt(baseX, baseZ)
    : (Number.isFinite(rawBase.y) ? rawBase.y : 8);
  const baseY = Number.isFinite(rawBase.y) ? rawBase.y : terrainY;

  // Deep subterranean podium skirt prevents any floating gap on sloping USGS DEM terrain
  const skirtDepth = Math.max(16, (baseY - terrainY) + 16);
  const totalHeight = Number.isFinite(sf.height) && sf.height > 100 ? sf.height : 326;
  const halfW = Number.isFinite(sf.footprintHalfWidth) && sf.footprintHalfWidth > 10 ? sf.footprintHalfWidth : 26;
  const halfD = halfW * 1.03;

  // Normalize crown band (supports both relative heights and absolute elevations)
  let rawCrownTop = sf.crown && Number.isFinite(sf.crown.top) ? sf.crown.top : totalHeight;
  let rawCrownBottom = sf.crown && Number.isFinite(sf.crown.bottom) ? sf.crown.bottom : (totalHeight - 38);
  if (rawCrownTop > totalHeight + 2) {
    rawCrownTop -= baseY;
    rawCrownBottom -= baseY;
  }
  const crownTop = clamp(rawCrownTop, totalHeight * 0.92, totalHeight);
  // Real Salesforce Tower open architectural crown spans ~9 stories (~38-40 m).
  // Ensuring ~38 m of open exoskeleton guarantees crisp readability at 6 km on both stub and 3D-00.
  const crownBottom = clamp(Math.min(rawCrownBottom, crownTop - 38), totalHeight * 0.82, crownTop - 26);

  const yaw = computeSomaYaw(geo);

  // Quality scaling (high / medium / low)
  const isHigh = quality === 'high';
  const isMed = quality === 'medium';
  const cfg = {
    baseX,
    baseY,
    baseZ,
    yaw,
    halfW,
    halfD,
    totalHeight,
    crownBottom,
    crownTop,
    skirtDepth,
    radialSegs: isHigh ? 64 : (isMed ? 48 : 32),
    heightSegs: isHigh ? 60 : (isMed ? 40 : 28),
    crownCoreSegs: isHigh ? 20 : (isMed ? 14 : 10),
    finCount: isHigh ? 24 : (isMed ? 20 : 16),
    ringCount: isHigh ? 6 : 5,
    latticeSubdiv: isHigh ? 48 : (isMed ? 36 : 24),
    haloRadSegs: isHigh ? 48 : 32,
    crownCols: isHigh ? 160 : (isMed ? 120 : 80),
    crownRows: isHigh ? 72 : (isMed ? 48 : 30),
    officeCount: isHigh ? MAX_OFFICE_EMITTERS : (isMed ? 200 : 80),
  };

  // --- Shared dynamic layer uniforms (updated smoothly in update(), zero allocations) ---
  const {
    uniform, attribute, vec2, vec3, float, color, mix, clamp: tClamp, smoothstep,
    sin, cos, abs, pow, exp, fract, floor, min, max, dot, normalize, reflect,
    positionWorld, normalWorld, cameraPosition, uv,
  } = TSL;

  const uNight = uniform(1.0);          // 0..1 night weight
  const uDaylight = uniform(0.0);       // 0..1 daytime weight
  const uGolden = uniform(0.0);         // 0..1 golden hour weight
  const uDusk = uniform(0.0);           // 0..1 dusk/twilight/blue-hour afterglow weight
  const uSunHoriz = uniform(new THREE.Vector3(-0.9, 0.15, 0.4)); // Western dusk/sun azimuth vector
  const uClearBlend = uniform(1.0);     // continuous sky.blend.clear
  const uHazeBlend = uniform(0.0);      // continuous sky.blend.haze + clouds
  const uOptimism = uniform(0.5);       // continuous sky.optimism mapped to 0..1
  const uMotion = uniform(1.0);         // continuous motion speed scale
  const uFogAmt = uniform(0.2);         // continuous sky.fog
  const uCloudAmt = uniform(0.1);       // continuous sky.cloud
  const uCrownGlow = uniform(1.0);      // diurnal crown intensity multiplier
  const uOfficeGlow = uniform(1.0);     // diurnal office glazing multiplier
  const uBeaconGlow = uniform(1.0);     // diurnal beacon multiplier
  const uSeed = uniform(seedOffset);
  const uCrownBottomM = uniform(crownBottom);
  const uTotalHeightM = uniform(totalHeight);

  // Portable deterministic pseudo-random helper (pure arithmetic, WebGPU + WebGL2 identical)
  const hash2 = (p) => fract(sin(dot(p, vec2(127.1, 311.7)).add(uSeed)).mul(43758.5453));

  // Shared view vector and sky reflection helper
  const viewDir = normalize(cameraPosition.sub(positionWorld));
  const wetNode = ctx.wetness || uniforms.rain;

  // ============================================================================
  // MATERIAL 1: Main Tapered Curtain-Wall Glass Shaft (TSL MeshBasicNodeMaterial)
  // ============================================================================
  const shaftMat = new THREE.MeshBasicNodeMaterial();
  {
    const uvNode = uv();
    const metaNode = attribute('aMeta', 'vec4'); // (uH, cornerness, isPodiumOrCap, radialFrac)
    const nW = normalize(normalWorld);
    const nDotV = max(dot(nW, viewDir), float(0.0));
    const fresnel = float(0.07).add(float(0.93).mul(pow(max(float(1.0).sub(nDotV), float(0.0001)), float(3.8))));

    // Height & architectural floor/bay coordinates
    const yMeters = uvNode.y;
    const uH = metaNode.x;
    const cornerness = metaNode.y;
    const isCap = smoothstep(float(1.5), float(1.9), metaNode.z);
    const isPodium = smoothstep(float(0.4), float(0.9), metaNode.z).mul(float(1.0).sub(isCap));

    // 61 architectural floors (~4.68 m/floor -> ~3.3 px/floor at 6 km, anti-aliased)
    const floorCoord = max(yMeters, float(0.0)).div(float(4.68));
    const floorIdx = floor(floorCoord);
    const floorFrac = fract(floorCoord);
    // Smooth horizontal spandrel mullion band (dark/metallic gap between floor vision glass)
    const spandrelBand = smoothstep(float(0.18), float(0.04), floorFrac)
      .add(smoothstep(float(0.84), float(0.98), floorFrac));
    const visionMask = tClamp(float(1.0).sub(spandrelBand.mul(0.88)), float(0.0), float(1.0));

    // Mechanical louver floors (real Salesforce Tower has subtle mid-rise mechanical bands)
    const mechBand1 = exp(pow(uH.sub(0.32), float(2.0)).mul(-1400.0));
    const mechBand2 = exp(pow(uH.sub(0.64), float(2.0)).mul(-1400.0));
    const mechMask = tClamp(mechBand1.add(mechBand2), float(0.0), float(1.0));

    // 12 major aluminum fin bays per face (48 around perimeter -> ~3.0 px/bay at 6 km)
    const bayCoord = uvNode.x.mul(12.0);
    const bayIdx = floor(bayCoord);
    const bayFrac = fract(bayCoord);
    // Smooth aluminum vertical fin ridge (zero aliasing)
    const finRidge = pow(max(cos(bayFrac.mul(Math.PI * 2.0)).mul(0.5).add(0.5), float(0.0001)), float(4.0));
    const finSep = smoothstep(float(0.12), float(0.02), bayFrac)
      .add(smoothstep(float(0.88), float(0.98), bayFrac));

    // Sky reflection direction & gradient
    const refl = reflect(viewDir.negate(), nW);
    const skyT = tClamp(refl.y.mul(2.4).add(0.28), float(0.0), float(1.0));
    const skyReflCol = mix(uniforms.skyHorizon, uniforms.skyZenith, skyT);

    // Direct sun diffuse & specular (golden hour 16:40 & daylight 12:00)
    const sunDir = normalize(uniforms.sunDirection);
    const nDotL = max(dot(nW, sunDir), float(0.0));
    const halfVec = normalize(sunDir.add(viewDir));
    const sunSpec = pow(max(dot(nW, halfVec), float(0.0001)), float(28.0));

    // Warm western dusk afterglow (17:20 twilight/blue-hour + 16:40 golden hour)
    // Uses horizontal sunset vector so the west-facing rounded glass catches peach/gold even at -5.7 deg alt
    const duskSunDot = max(dot(nW, normalize(uSunHoriz)), float(0.0));
    const duskHalf = normalize(normalize(uSunHoriz).add(viewDir));
    const duskSpec = pow(max(dot(nW, duskHalf), float(0.0001)), float(14.0));
    const clearSkyFactor = float(1.0).sub(uniforms.storm.mul(0.75)).mul(float(1.0).sub(uCloudAmt.mul(0.45)));
    const duskPeach = color(0xf2a46d);
    const duskGold = color(0xffd292);
    const duskCoolZenith = color(0x284b86);

    // Base glass color transitions smoothly from crisp pearlescent daytime blue-silver
    // -> twilight steel-blue -> deep midnight obsidian at night
    const dayGlassBase = mix(color(0x556c85), color(0x88a4be), uH.mul(0.55).add(finRidge.mul(0.25)));
    const duskGlassBase = mix(color(0x1f2d47), color(0x3a4d6d), uH.mul(0.45).add(cornerness.mul(0.3)));
    const nightGlassBase = mix(color(0x060a14), color(0x0c1324), uH.mul(0.4).add(cornerness.mul(0.25)));

    let glassBase = mix(nightGlassBase, duskGlassBase, tClamp(uDusk.add(uGolden.mul(0.7)), float(0.0), float(1.0)));
    glassBase = mix(glassBase, dayGlassBase, uDaylight);
    // Darken slightly in storm/rain while boosting wet specular contrast
    const wetDarken = float(1.0).sub(wetNode.mul(0.26)).sub(uniforms.storm.mul(0.18));
    glassBase = glassBase.mul(max(wetDarken, float(0.48)));

    // Architectural silver aluminum mullions & horizontal spandrel bands
    const metalTint = mix(
      color(0x131d32),
      mix(color(0x70849c), color(0xc9d6e4), uDaylight),
      tClamp(uDaylight.add(uDusk.mul(0.65)).add(uGolden.mul(0.85)), float(0.0), float(1.0)),
    );
    const mullionWeight = tClamp(spandrelBand.mul(0.42).add(finRidge.mul(0.26)).add(mechMask.mul(0.35)), float(0.0), float(0.72));
    let facadeCol = mix(glassBase, metalTint, mullionWeight);

    // Sky reflection weighted by Fresnel + wetness
    const reflStrength = mix(float(0.24), float(0.68), fresnel).mul(float(1.0).add(wetNode.mul(0.35)));
    const reflScale = mix(float(0.32), float(0.95), tClamp(uDaylight.add(uDusk.mul(0.75)).add(uGolden.mul(0.85)), float(0.0), float(1.0)));
    facadeCol = facadeCol.add(skyReflCol.mul(reflStrength).mul(reflScale));

    // Direct sun lighting (daylight & golden hour — balanced so 16:40 gleams rich gold, not clipped white)
    const directSunCol = mix(uniforms.sunColor, duskGold, uGolden);
    const sunTerm = nDotL.mul(0.36).add(sunSpec.mul(float(0.45).add(finRidge.mul(0.35)))).mul(uniforms.sunIntensity);
    facadeCol = facadeCol.add(directSunCol.mul(sunTerm).mul(float(0.42)));

    // Warm golden-peach western dusk reflection (17:20 twilight/dusk + 16:40 golden hour)
    const goldenLowSun = uGolden.mul(float(1.0).sub(uDaylight.mul(0.68)));
    const duskStrength = tClamp(uDusk.mul(0.92).add(goldenLowSun.mul(0.75)), float(0.0), float(1.05)).mul(clearSkyFactor);
    const warmWestCatch = duskSunDot.mul(0.50).add(duskSpec.mul(0.75)).add(cornerness.mul(duskSunDot).mul(0.36));
    const warmGrad = mix(duskPeach, duskGold, tClamp(uH.mul(0.7).add(duskSpec.mul(0.5)), float(0.0), float(1.0)));
    facadeCol = facadeCol.add(warmGrad.mul(warmWestCatch).mul(duskStrength).mul(float(0.58).add(finRidge.mul(0.24))));

    // Upper-bevel cool cobalt twilight reflection for contrast against the warm sunset side
    const coolBevelCatch = pow(max(uH, float(0.0001)), float(1.5)).mul(fresnel).mul(float(1.0).sub(duskSunDot.mul(0.55)));
    facadeCol = facadeCol.add(duskCoolZenith.mul(coolBevelCatch).mul(uDusk).mul(0.65));

    // Subtle upward indigo-blue crown light spill illuminating the top 10 floors below the crown!
    const distBelowCrown = max(uCrownBottomM.sub(yMeters), float(0.0));
    const crownSpill = exp(distBelowCrown.mul(-0.040)).mul(uCrownGlow);
    const crownSpillCol = color(0x467ae8).mul(crownSpill).mul(float(0.32).add(finRidge.mul(0.24)).add(spandrelBand.mul(0.22)));
    facadeCol = facadeCol.add(crownSpillCol);

    // Subtle night rim glint along the curved rounded-square bevels
    const nightRim = fresnel.mul(cornerness.mul(0.5).add(0.5)).mul(uNight).mul(0.14);
    facadeCol = facadeCol.add(color(0x28406e).mul(nightRim));

    // --- Fine interior lit office floors & sparse occupied windows (night & dusk) ---
    // High-resolution fine architectural glazing bays (22 per face) with slim horizontal light slits
    // so the shaft reads as a sleek dark glass column with refined light ("crown stays brightest").
    const winBayCoord = uvNode.x.mul(22.0);
    const winBayIdx = floor(winBayCoord);
    const winBayFrac = fract(winBayCoord);
    const winMullion = smoothstep(float(0.16), float(0.03), winBayFrac)
      .add(smoothstep(float(0.84), float(0.97), winBayFrac));

    const floorSeed = hash2(vec2(floorIdx, float(3.7)));
    const suiteIdx = floor(winBayCoord.div(4.0));
    const suiteSeed = hash2(vec2(floorIdx.mul(1.37), suiteIdx.add(11.3)));
    const winSeed = hash2(vec2(floorIdx.mul(2.13), winBayIdx.add(29.1)));

    // Selective occupied corporate strips + sparse late-night offices (restrained, never noisy)
    const floorBandOn = smoothstep(float(0.81), float(0.89), floorSeed);
    const suiteOn = smoothstep(float(0.71), float(0.80), suiteSeed);
    const windowOn = max(
      floorBandOn.mul(smoothstep(float(0.24), float(0.38), winSeed)),
      suiteOn.mul(smoothstep(float(0.46), float(0.60), winSeed)),
    );

    // Keep podium lobby warmly lit, mechanical floors dark, and top 3 floors below crown serene
    const lobbyMask = smoothstep(float(18.0), float(4.0), yMeters).mul(smoothstep(float(-2.0), float(2.0), yMeters));
    const officeElevMask = smoothstep(float(10.0), float(20.0), yMeters)
      .mul(smoothstep(uCrownBottomM.sub(4.0), uCrownBottomM.sub(16.0), yMeters))
      .mul(float(1.0).sub(mechMask));

    // Warm tungsten (#cf9466) vs warm white (#e8d3b3) vs sparse cool office LED (#8db2de)
    const tempRand = hash2(vec2(floorIdx.add(7.1), suiteIdx.mul(3.1)));
    const warmCol = mix(color(0xcf9466), color(0xe8d3b3), fract(tempRand.mul(3.7)));
    const coolCol = color(0x8db2de);
    const officeCol = mix(warmCol, coolCol, smoothstep(float(0.72), float(0.86), tempRand));

    // Narrow horizontal vision-glass slit mask for razor-fine architectural floor light strips
    const fineSlit = smoothstep(float(0.26), float(0.42), floorFrac)
      .mul(smoothstep(float(0.76), float(0.60), floorFrac));
    const paneMask = fineSlit.mul(float(1.0).sub(winMullion.mul(0.82)));
    const officeIntensity = float(0.42).add(winSeed.mul(0.58));
    const totalOfficeEmit = officeCol
      .mul(windowOn.mul(officeElevMask).add(lobbyMask.mul(0.38)))
      .mul(paneMask)
      .mul(officeIntensity)
      .mul(uOfficeGlow)
      .mul(float(0.66));

    // Apply podium darkening & roof deck cap
    facadeCol = mix(facadeCol, facadeCol.mul(0.68), isPodium);
    facadeCol = facadeCol.add(totalOfficeEmit);
    facadeCol = mix(facadeCol, color(0x091020), isCap);

    shaftMat.colorNode = ctx.atmosphere.apply(facadeCol, positionWorld);
  }

  // ============================================================================
  // MATERIAL 2: Recessed 360-Degree Generative LED Crown Core (TSL)
  // ============================================================================
  const crownCoreMat = new THREE.MeshBasicNodeMaterial();
  {
    const uvNode = uv(); // (azimuth 0..1, crownV 0..1)
    const metaNode = attribute('aMeta', 'vec4'); // (theta, uH, isCap, cornerness)
    const theta = metaNode.x;
    const isCap = smoothstep(float(0.5), float(0.9), metaNode.z);
    const vCrown = uvNode.y;
    const t = uniforms.time.mul(uMotion);

    // Subtle discrete LED diode pitch grid (reads as luminous architectural matrix!)
    const ledRow = fract(vCrown.mul(36.0));
    const ledColFrac = fract(uvNode.x.mul(128.0));
    const rowMask = float(0.78).add(float(0.22).mul(smoothstep(float(0.06), float(0.26), ledRow).mul(smoothstep(float(0.94), float(0.74), ledRow))));
    const colMask = float(0.84).add(float(0.16).mul(smoothstep(float(0.05), float(0.24), ledColFrac).mul(smoothstep(float(0.95), float(0.76), ledColFrac))));
    const ledGrid = rowMask.mul(colMask);

    // Layer A: Calm oceanic blue-white breathing currents (dominant in haze / clouds / fog)
    const calmWave1 = sin(theta.mul(2.0).add(t.mul(0.24)).add(vCrown.mul(2.8))).mul(0.5).add(0.5);
    const calmWave2 = cos(theta.mul(3.0).sub(t.mul(0.18)).add(vCrown.mul(4.2))).mul(0.5).add(0.5);
    const breathe = sin(t.mul(0.32).add(vCrown.mul(2.0))).mul(0.12).add(0.88);
    const calmField = calmWave1.mul(0.55).add(calmWave2.mul(0.45)).mul(breathe);

    // Layer B: Clear-weather lively iridescent upward-drifting wave shimmer
    const driftY = vCrown.mul(6.8).sub(t.mul(0.52));
    const clearRibbon1 = sin(theta.mul(3.0).add(driftY).add(sin(theta.mul(2.0).sub(t.mul(0.20))).mul(1.1))).mul(0.5).add(0.5);
    const clearRibbon2 = sin(theta.mul(5.0).sub(t.mul(0.34)).add(vCrown.mul(8.5))).mul(0.5).add(0.5);
    const clearField = clearRibbon1.mul(0.62).add(clearRibbon2.mul(0.38));

    // Layer C: Ultra-low-res abstract luminous light-columns drifting gently around the drum
    // (Abstract pure-light pulses — zero faces, zero recognizable figures, zero text/logos)
    const pulse1Ang = theta.sub(t.mul(0.18)).sub(uSeed.mul(0.05));
    const pulse1 = exp(pow(sin(pulse1Ang.mul(0.5)), float(2.0)).mul(-11.0))
      .mul(exp(pow(vCrown.sub(0.52), float(2.0)).mul(-5.5)));

    const pulse2Ang = theta.add(t.mul(0.13)).add(float(2.15));
    const pulse2 = exp(pow(sin(pulse2Ang.mul(0.5)), float(2.0)).mul(-13.0))
      .mul(exp(pow(vCrown.sub(0.45), float(2.0)).mul(-6.5)));

    const pulse3Ang = theta.sub(t.mul(0.10)).add(float(4.1));
    const pulse3 = exp(pow(sin(pulse3Ang.mul(0.5)), float(2.0)).mul(-9.0))
      .mul(exp(pow(vCrown.sub(0.60), float(2.0)).mul(-5.0)));

    const abstractPulses = tClamp(pulse1.mul(0.75).add(pulse2.mul(0.65)).add(pulse3.mul(0.58)), float(0.0), float(1.0));

    // Blend calm fog/haze currents with clear iridescent shimmer continuously
    const weatherMix = tClamp(uClearBlend.mul(0.75).add(uOptimism.mul(0.25)), float(0.0), float(1.0));
    let pattern = mix(calmField, clearField, weatherMix);
    pattern = tClamp(pattern.mul(0.76).add(abstractPulses.mul(0.42)), float(0.0), float(1.0));

    // Keep full 360-degree cobalt-blue crown body richly luminous everywhere (floor 0.34),
    // with bright #8cbaff crests surging across the entire width so the crown shines as one
    // cohesive iconic band through the crisp dark open-lattice exoskeleton!
    const vEnv = smoothstep(float(0.0), float(0.14), vCrown)
      .mul(smoothstep(float(1.0), float(0.88), vCrown))
      .mul(0.38).add(0.62);
    const coreSignal = tClamp(float(0.32).add(pattern.mul(0.68)).mul(vEnv), float(0.0), float(1.0));

    // Authentic REFERENCES.md color palette:
    // Rich cobalt body (#3f5dba) -> luminous sky-blue core (#8cbaff) -> crisp ice-white peak (#d6eaff)
    const colDeep = color(0x28479e);
    const colBody = color(0x3f5dba);
    const colCore = color(0x8cbaff);
    const colPeak = color(0xd8ecff);
    // Subtle iridescent cyan/periwinkle tint in high-optimism clear weather
    const iridTint = mix(color(0x74cbff), color(0xa4b8ff), sin(theta.mul(3.0).add(t.mul(0.3))).mul(0.5).add(0.5));
    const coreWithIrid = mix(colCore, iridTint, uClearBlend.mul(uOptimism).mul(0.24));

    let ledCol = mix(colDeep, colBody, smoothstep(float(0.10), float(0.42), coreSignal));
    ledCol = mix(ledCol, coreWithIrid, smoothstep(float(0.36), float(0.76), coreSignal));
    ledCol = mix(ledCol, colPeak, smoothstep(float(0.76), float(0.97), coreSignal));

    // Subtle cool-indigo atmospheric shift during storms while keeping high readability
    ledCol = mix(ledCol, ledCol.mul(vec3(0.86, 0.95, 1.16)), uniforms.storm.mul(0.32));

    // Apply LED diode matrix texture & HDR luminance scaled cleanly by diurnal curve.
    // Slightly boost HDR radiance in heavy fog/haze/storm so real LED brilliance stays crisp
    // after ctx.atmosphere.apply() applies distance extinction!
    const fogPunch = float(1.0).add(uFogAmt.mul(0.85)).add(uniforms.storm.mul(0.40));
    const hdrGain = uCrownGlow.mul(fogPunch).mul(float(1.55).add(pow(max(coreSignal, float(0.0001)), float(1.35)).mul(1.95)));
    let finalCore = ledCol.mul(ledGrid).mul(hdrGain);

    // Subtle ambient daylight surface on the recessed LED panel at noon so it looks physical
    const dayPanel = mix(color(0x4f6482), color(0x7e97b4), vCrown).mul(uDaylight).mul(0.52);
    finalCore = finalCore.add(dayPanel);

    // Recessed interior roof cap stays deep dark sapphire
    finalCore = mix(finalCore, color(0x0b1630).mul(float(1.0).add(uDaylight.mul(2.0))), isCap);

    crownCoreMat.colorNode = ctx.atmosphere.apply(finalCore, positionWorld);
  }

  // ============================================================================
  // MATERIAL 3: 3D Open Architectural Lattice Crown Exoskeleton (TSL)
  // ============================================================================
  const latticeMat = new THREE.MeshBasicNodeMaterial();
  {
    const metaNode = attribute('aMeta', 'vec4'); // (kind, outerFaceFactor 0..1, crownV, 0)
    const nW = normalize(normalWorld);
    const nDotV = max(dot(nW, viewDir), float(0.0));
    const fresnel = pow(max(float(1.0).sub(nDotV), float(0.0001)), float(3.0));
    const outerFace = metaNode.y; // 1.0 = outward face, 0.45 = fin flank, 0.0 = inner face toward LED core
    const vCrown = metaNode.z;

    const sunDir = normalize(uniforms.sunDirection);
    const nDotL = max(dot(nW, sunDir), float(0.0));
    const duskSunDot = max(dot(nW, normalize(uSunHoriz)), float(0.0));
    const clearSkyFactor = float(1.0).sub(uniforms.storm.mul(0.75)).mul(float(1.0).sub(uCloudAmt.mul(0.45)));

    // Outer face: architectural white-silver steel in daylight/dusk -> razor-crisp dark navy
    // silhouette at night so every vertical fin & horizontal ring reads over the bright LEDs!
    const daySteel = mix(color(0x889cb4), color(0xd8e2ee), nDotL.mul(0.55).add(0.35));
    const duskSteel = mix(color(0x1b2b48), color(0x4b6386), duskSunDot.mul(0.6).add(0.25));
    const nightSteel = color(0x070d1c);

    let steelCol = mix(nightSteel, duskSteel, tClamp(uDusk.add(uGolden.mul(0.8)), float(0.0), float(1.0)));
    steelCol = mix(steelCol, daySteel, uDaylight);

    // Direct sun catch on white-silver exoskeleton fins (daylight & golden hour)
    const sunSpec = pow(max(dot(nW, normalize(sunDir.add(viewDir))), float(0.0001)), float(20.0));
    steelCol = steelCol.add(uniforms.sunColor.mul(nDotL.mul(0.34).add(sunSpec.mul(0.42))).mul(uniforms.sunIntensity).mul(0.52));

    // Warm peach-gold sunset rim light on the western lattice fins at 17:20 dusk & 16:40 golden hour
    const goldenLow = uGolden.mul(float(1.0).sub(uDaylight.mul(0.68)));
    const duskStrength = tClamp(uDusk.mul(0.92).add(goldenLow.mul(0.75)), float(0.0), float(1.05)).mul(clearSkyFactor);
    steelCol = steelCol.add(color(0xf7b980).mul(duskSunDot.mul(0.58).add(fresnel.mul(0.22))).mul(duskStrength).mul(0.52));

    // Inner-face & flank blue-white grazing backlight from the recessed LED crown core!
    const innerBacklight = float(1.0).sub(outerFace);
    const vEnv = smoothstep(float(0.0), float(0.12), vCrown).mul(smoothstep(float(1.0), float(0.90), vCrown));
    const ledBounce = color(0x4e86f5)
      .mul(innerBacklight.mul(0.46).add(fresnel.mul(0.12)))
      .mul(float(0.30).add(vEnv.mul(0.70)))
      .mul(uCrownGlow);

    const finalLattice = steelCol.add(ledBounce);
    latticeMat.colorNode = ctx.atmosphere.apply(finalLattice, positionWorld);
  }

  // ============================================================================
  // MATERIAL 4: Pulsing Red Apex Aviation Warning Beacons (TSL)
  // ============================================================================
  const beaconMat = new THREE.MeshBasicNodeMaterial();
  {
    // Crisp slow FAA aviation red strobe pulse driven solely by uniforms.time
    const wave = sin(uniforms.time.mul(2.1)).mul(0.5).add(0.5);
    const pulse = float(0.22).add(float(0.78).mul(pow(max(wave, float(0.0001)), float(2.8))));
    const fogBoost = float(1.0).add(uFogAmt.mul(0.9));
    const beaconCol = color(0xff221c).mul(pulse).mul(uBeaconGlow).mul(fogBoost).mul(3.4);
    beaconMat.colorNode = ctx.atmosphere.apply(beaconCol, positionWorld);
  }

  // ============================================================================
  // MATERIAL 5: Tight Feather-Soft Cobalt Atmospheric Crown Aura (TSL Additive)
  // ============================================================================
  const haloMat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
  {
    const uvNode = uv();
    const nW = normalize(normalWorld);
    const nDotV = max(dot(nW, viewDir), float(0.0));
    // Soft bell radial falloff (peaks subtly around center, vanishes cleanly at silhouette edge -> zero hard line!)
    const edgeSoft = pow(max(nDotV, float(0.0001)), float(2.4));
    // Smooth vertical fade at top & bottom of crown halo
    const vFade = pow(max(sin(uvNode.y.mul(Math.PI)), float(0.0001)), float(1.9));
    const breathe = sin(uniforms.time.mul(0.32).add(uvNode.x.mul(Math.PI * 2.0))).mul(0.08).add(0.92);

    // Tight, subtle photographic corona — never smears or obscures the sharp lattice!
    const auraStrength = edgeSoft.mul(vFade).mul(breathe)
      .mul(uCrownGlow)
      .mul(float(0.18).add(uFogAmt.mul(0.24)))
      .mul(float(1.0).sub(uDaylight.mul(0.92)));

    const auraCol = mix(color(0x3f6ae0), color(0x88bcff), vFade.mul(0.58));
    // Attenuate lightly with distance fog so it integrates naturally with the air
    haloMat.colorNode = auraCol.mul(auraStrength);
    haloMat.opacityNode = tClamp(auraStrength.mul(1.8), float(0.0), float(0.55));
  }

  // --- Build Geometries & Meshes (5 draw calls total, budget <= 8) ---
  const shaftGeom = buildShaftGeometry(THREE, cfg);
  const crownCoreGeom = buildCrownCoreGeometry(THREE, cfg);
  const latticeGeom = buildCrownLatticeGeometry(THREE, cfg);
  const beaconBuilt = buildBeaconsGeometry(THREE, cfg);
  const haloGeom = buildCrownHaloGeometry(THREE, cfg);

  const towerGroup = new THREE.Group();
  towerGroup.name = 'salesforce-tower-assembly';
  towerGroup.position.set(baseX, baseY, baseZ);
  towerGroup.rotation.y = yaw;

  const shaftMesh = new THREE.Mesh(shaftGeom, shaftMat);
  shaftMesh.name = 'salesforce-shaft';
  shaftMesh.frustumCulled = false;

  const crownCoreMesh = new THREE.Mesh(crownCoreGeom, crownCoreMat);
  crownCoreMesh.name = 'salesforce-crown-core';
  crownCoreMesh.frustumCulled = false;

  const latticeMesh = new THREE.Mesh(latticeGeom, latticeMat);
  latticeMesh.name = 'salesforce-crown-lattice';
  latticeMesh.frustumCulled = false;

  const beaconMesh = new THREE.Mesh(beaconBuilt.geometry, beaconMat);
  beaconMesh.name = 'salesforce-beacons';
  beaconMesh.frustumCulled = false;

  const haloMesh = new THREE.Mesh(haloGeom, haloMat);
  haloMesh.name = 'salesforce-crown-halo';
  haloMesh.renderOrder = 40;
  haloMesh.frustumCulled = false;

  towerGroup.add(shaftMesh, crownCoreMesh, latticeMesh, beaconMesh, haloMesh);
  ctx.root.add(towerGroup);

  // --- Register Shared Emitters (<= 12,000 total) ---
  const emitterData = buildEmitterData(cfg, beaconBuilt.positions, rng);
  ctx.emitters.register('salesforce-crown-leds', {
    positions: emitterData.crown.positions,
    colors: emitterData.crown.colors,
    intensities: emitterData.crown.intensities,
    count: emitterData.crown.count,
  });
  ctx.emitters.register('salesforce-tower-beacons', {
    positions: emitterData.beacons.positions,
    colors: emitterData.beacons.colors,
    intensities: emitterData.beacons.intensities,
    count: emitterData.beacons.count,
  });
  ctx.emitters.register('salesforce-tower-offices', {
    positions: emitterData.offices.positions,
    colors: emitterData.offices.colors,
    intensities: emitterData.offices.intensities,
    count: emitterData.offices.count,
  });

  // Track last emitter scaling to avoid unnecessary per-frame loops (zero allocs, < 0.01 ms JS)
  let lastCrownEmitScale = -1;
  let lastOfficeEmitScale = -1;

  return {
    update(frame) {
      const clock = frame.clock;
      const sky = frame.sky;

      const night = clock && Number.isFinite(clock.night) ? clock.night : 0;
      const daylight = clock && Number.isFinite(clock.daylight) ? clock.daylight : 0;
      const golden = clock && Number.isFinite(clock.golden) ? clock.golden : 0;
      const blue = clock && Number.isFinite(clock.blue) ? clock.blue : 0;
      const twilight = clock && Number.isFinite(clock.twilight) ? clock.twilight : 0;

      // Continuous weather scalars (never branch on discrete sky labels)
      const blend = (sky && sky.blend) || {};
      const clearB = Number.isFinite(blend.clear) ? blend.clear : 0.5;
      const hazeB = (Number.isFinite(blend.haze) ? blend.haze : 0) + (Number.isFinite(blend.clouds) ? blend.clouds : 0);
      const fog = sky && Number.isFinite(sky.fog) ? sky.fog : 0.2;
      const cloud = sky && Number.isFinite(sky.cloud) ? sky.cloud : 0.1;
      const lightsVis = sky && Number.isFinite(sky.lightsVisibility) ? sky.lightsVisibility : 1.0;
      const optimism = sky && Number.isFinite(sky.optimism) ? clamp(sky.optimism * 0.5 + 0.5, 0, 1) : 0.5;
      const motionScale = sky && Number.isFinite(sky.motionScale) ? clamp(sky.motionScale, 0.45, 1.8) : 1.0;

      // Horizontal sun azimuth direction for dusk/afterglow grazing reflection
      if (clock && clock.sun && Number.isFinite(clock.sun.azimuthDeg)) {
        const az = clock.sun.azimuthDeg * (Math.PI / 180);
        uSunHoriz.value.set(Math.sin(az), 0.16, -Math.cos(az));
      }

      const dusk = clamp(blue * 0.85 + twilight * 0.65, 0, 1);

      uNight.value = night;
      uDaylight.value = daylight;
      uGolden.value = golden;
      uDusk.value = dusk;
      uClearBlend.value = clearB;
      uHazeBlend.value = clamp(hazeB, 0, 1);
      uOptimism.value = optimism;
      // Slower silky motion in haze/fog, gently livelier in clear weather
      uMotion.value = motionScale * (0.68 + 0.42 * clearB);
      uFogAmt.value = fog;
      uCloudAmt.value = cloud;

      // Crown luminance curve: brightest landmark at night (1.0), radiant at dusk (~0.72),
      // tasteful glow at golden hour (~0.32), subtle architectural presence at midday (~0.14)
      const crownDiurnal = clamp(
        0.14
        + night * 0.86
        + dusk * (1 - night) * 0.60
        + golden * (1 - night) * 0.24,
        0.14,
        1.05,
      );
      // Keep crown crisp and readable in every weather (never vanished in storm)
      const crownWeather = 0.72 + 0.28 * lightsVis;
      const crownScale = crownDiurnal * crownWeather;
      uCrownGlow.value = crownScale;

      // Office windows turn on smoothly through twilight/dusk into night
      const cityLvl = uniforms.cityLightLevel ? uniforms.cityLightLevel.value : 0.8;
      const officeScale = clamp(
        (night * 1.0 + dusk * 0.78 + golden * 0.22) * (0.35 + 0.65 * cityLvl) * (0.45 + 0.55 * lightsVis),
        0,
        1.15,
      );
      uOfficeGlow.value = officeScale;

      // Aviation beacons bright from dusk through night, subdued in daylight
      const beaconScale = clamp(0.18 + night * 0.82 + dusk * 0.72 + golden * 0.35, 0.18, 1.0);
      uBeaconGlow.value = beaconScale;

      // Update 4 beacon emitter intensities (4 scalar writes, zero allocations)
      const bWave = 0.5 + 0.5 * Math.sin((frame.time || 0) * 2.1);
      const bPulse = (0.22 + 0.78 * Math.pow(bWave, 2.8)) * beaconScale * 1.3;
      const bInt = emitterData.beacons.intensities;
      for (let k = 0; k < BEACON_COUNT; k += 1) {
        bInt[k] = bPulse;
      }

      // Rescale crown & office emitter buffers only when diurnal level shifts meaningfully
      if (Math.abs(crownScale - lastCrownEmitScale) > 0.015) {
        lastCrownEmitScale = crownScale;
        const dst = emitterData.crown.intensities;
        const src = emitterData.crown.baseIntensities;
        const n = emitterData.crown.count;
        for (let i = 0; i < n; i += 1) dst[i] = src[i] * crownScale;
      }
      if (Math.abs(officeScale - lastOfficeEmitScale) > 0.015) {
        lastOfficeEmitScale = officeScale;
        const dst = emitterData.offices.intensities;
        const src = emitterData.offices.baseIntensities;
        const n = emitterData.offices.count;
        for (let i = 0; i < n; i += 1) dst[i] = src[i] * officeScale;
      }
    },

    dispose() {
      ctx.root.remove(towerGroup);
      shaftGeom.dispose();
      crownCoreGeom.dispose();
      latticeGeom.dispose();
      beaconBuilt.geometry.dispose();
      haloGeom.dispose();
      shaftMat.dispose();
      crownCoreMat.dispose();
      latticeMat.dispose();
      beaconMat.dispose();
      haloMat.dispose();
    },
  };
}
