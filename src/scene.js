/**
 * Scene anchors and shared city geometry (contract v2, STUB: P0-05 replaces it).
 *
 * One deterministic city that every layer reads, so window lights, halos,
 * reflections and massing line up. Coordinates are normalized to a 16:9
 * design frame (u across, v down, 0..1). Anchor Spec v0, see V1_LAYER_TASKS.md 3.5.
 */
import { createRng } from './rng.js';

export const DESIGN = Object.freeze({ width: 1920, height: 1080 });

export const ANCHORS = Object.freeze({
  horizon: { v: 0.50 },
  bay: { top: 0.50, bottom: 0.68 },
  downtownBase: { v: 0.70 },
  tower: { u: 0.60, top: 0.20, base: 0.70, width: 0.022, crownFraction: 0.07 },
  market: { vanish: { u: 0.60, v: 0.70 }, bottom: { u0: 0.30, u1: 0.45, v: 1.0 } },
  midcity: { top: 0.62, bottom: 0.88 },
  sutro: { u: 0.22, base: 0.62, top: 0.30 },
  bayBridge: { u0: 0.72, u1: 1.0, deckV0: 0.54, deckV1: 0.58 },
  goldenGate: { u0: 0.0, u1: 0.14, v0: 0.47, v1: 0.52 },
  ridges: { topV0: 0.42, topV1: 0.50 },
  foreground: { top: 0.87 },
});

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function makeBuildings(seed) {
  const rng = createRng(seed, 'scene-city');
  const out = [];
  let n = 0;
  const push = (b) => {
    const heightPx = (b.base - b.top) * DESIGN.height;
    const widthPx = b.w * DESIGN.width;
    out.push({
      id: `b${n += 1}`,
      ...b,
      floors: Math.max(2, Math.round(heightPx / 9)),
      cols: Math.max(2, Math.round(widthPx / 10)),
    });
  };
  // Downtown cluster (depth 0): the tower rises from the middle of it.
  let u = 0.455;
  while (u < 0.735) {
    const w = rng.float(0.007, 0.019);
    const centerBias = 1 - Math.min(1, Math.abs(u - 0.60) / 0.16);
    const top = 0.46 - centerBias * rng.float(0.05, 0.16) - rng.float(0, 0.03);
    push({ u, w, top: clamp(top, 0.27, 0.46), base: 0.70, depth: 0, kind: 'office' });
    u += w * rng.float(0.65, 1.0);
  }
  push({
    u: ANCHORS.tower.u - ANCHORS.tower.width / 2,
    w: ANCHORS.tower.width,
    top: ANCHORS.tower.top,
    base: ANCHORS.tower.base,
    depth: 0,
    kind: 'tower',
  });
  // Mid and near city (depth 1..3).
  const ranks = [
    { depth: 1, base: 0.77, topMin: 0.62, topMax: 0.71, from: 0.28, to: 1.0, wMin: 0.008, wMax: 0.022 },
    { depth: 2, base: 0.83, topMin: 0.70, topMax: 0.78, from: 0.0, to: 1.0, wMin: 0.010, wMax: 0.026 },
    { depth: 3, base: 0.90, topMin: 0.78, topMax: 0.86, from: 0.0, to: 1.0, wMin: 0.012, wMax: 0.03 },
  ];
  for (const r of ranks) {
    let x = r.from;
    while (x < r.to) {
      const w = rng.float(r.wMin, r.wMax);
      push({ u: x, w, top: rng.float(r.topMin, r.topMax), base: r.base, depth: r.depth, kind: r.depth === 3 ? 'low' : 'residential' });
      x += w * rng.float(0.7, 1.05);
    }
  }
  return out.sort((a, b) => a.depth - b.depth || a.u - b.u);
}

/** Map the design frame onto any viewport: cover-crop centered on the Tower, never squash. */
export function frameMapping(width, height) {
  const s = Math.max(width / DESIGN.width, height / DESIGN.height);
  const cw = DESIGN.width * s;
  const ch = DESIGN.height * s;
  const offX = clamp(width / 2 - ANCHORS.tower.u * cw, Math.min(0, width - cw), 0);
  const offY = ch > height ? (height - ch) * 0.4 : 0;
  return { scale: s, contentWidth: cw, contentHeight: ch, offsetX: offX, offsetY: offY };
}

export function buildScene(viewport, seed = 'period-zero') {
  const { width, height } = viewport;
  const m = frameMapping(width, height);
  const X = (u) => m.offsetX + u * m.contentWidth;
  const Y = (v) => m.offsetY + v * m.contentHeight;
  const buildings = makeBuildings(seed);
  const toPx = (b) => ({
    ...b,
    x: X(b.u),
    width: b.w * m.contentWidth,
    y: Y(b.top),
    bottom: Y(b.base),
  });
  const A = ANCHORS;
  return {
    version: 0,
    design: DESIGN,
    mapping: m,
    X,
    Y,
    anchors: A,
    horizonY: Y(A.horizon.v),
    bay: { top: Y(A.bay.top), bottom: Y(A.bay.bottom) },
    downtownBaseY: Y(A.downtownBase.v),
    tower: {
      x: X(A.tower.u),
      width: A.tower.width * m.contentWidth,
      top: Y(A.tower.top),
      base: Y(A.tower.base),
      crownTop: Y(A.tower.top),
      crownBottom: Y(A.tower.top + (A.tower.base - A.tower.top) * A.tower.crownFraction),
    },
    market: {
      vanishX: X(A.market.vanish.u),
      vanishY: Y(A.market.vanish.v),
      bottomX0: X(A.market.bottom.u0),
      bottomX1: X(A.market.bottom.u1),
      bottomY: Y(A.market.bottom.v),
    },
    sutro: { x: X(A.sutro.u), base: Y(A.sutro.base), top: Y(A.sutro.top) },
    bayBridge: {
      x0: X(A.bayBridge.u0), x1: X(A.bayBridge.u1),
      deckY0: Y(A.bayBridge.deckV0), deckY1: Y(A.bayBridge.deckV1),
    },
    goldenGate: { x0: X(A.goldenGate.u0), x1: X(A.goldenGate.u1), y0: Y(A.goldenGate.v0), y1: Y(A.goldenGate.v1) },
    ridges: { topY0: Y(A.ridges.topV0), topY1: Y(A.ridges.topV1) },
    foregroundTopY: Y(A.foreground.top),
    midcity: { topY: Y(A.midcity.top), bottomY: Y(A.midcity.bottom) },
    buildings: buildings.map(toPx),
    /** Top edge (px) of the skyline at pixel x for a depth rank; the base line where none covers x. */
    skylineY(x, depth = 0) {
      let best = null;
      for (const b of this.buildings) {
        if (b.depth !== depth) continue;
        if (x >= b.x && x <= b.x + b.width && (best === null || b.y < best)) best = b.y;
      }
      return best === null ? Y({ 0: A.downtownBase.v, 1: 0.77, 2: 0.83, 3: 0.90 }[depth] ?? 0.9) : best;
    },
  };
}
