// ?review=1: the frame-time and draw-call readout (contract 7.3) and the composition overlay, which draws the
// target boxes of contract section 3 and where the real anchors land. Host-only code; layers never touch the DOM.
import { TARGETS } from './camera.js';

/** Where the anchors land in the frame, and whether each is inside its target. Pure geometry, no drawing. */
export function measureComposition(geo, rig) {
  const A = geo.anchors; const p = {}; const inside = (v, r) => v >= r[0] && v <= r[1];
  const top = rig.toFrame(rig.crown.x, rig.crown.y, rig.crown.z, {});
  const tower = { ...top, ok: inside(top.x, TARGETS.towerTop.x) && inside(top.y, TARGETS.towerTop.y) };
  const bridge = A.bayBridgeWest.towers.map((t) => { const f = rig.toFrame(t.x, t.top ?? A.bayBridgeWest.towerHeight, t.z, {}); return { name: t.name, ...f, ok: inside(f.x, TARGETS.bridgeTowers.x) && inside(f.y, TARGETS.bridgeTowers.y) }; });
  const ms = A.marketStreet; const market = ms.centerline.slice(ms.straightFrom, ms.straightTo + 1).map((q) => ({ name: q.name, ...rig.toFrame(q.x, q.y, q.z, {}) }));
  // target line: from (0.45, 1.0) to (0.38, 0.45); measure the street's x where it crosses y = 1.0 and y = 0.45
  const xAt = (y) => { for (let i = 0; i < market.length - 1; i += 1) { const a = market[i]; const b = market[i + 1]; if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) return a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x); } const a = market[0]; const b = market[market.length - 1]; return a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x); };
  const tol = TARGETS.marketStreet.tolerance;
  const marketFit = { xAtBottom: xAt(TARGETS.marketStreet.from[1]), xAtTop: xAt(TARGETS.marketStreet.to[1]) };
  marketFit.ok = Math.abs(marketFit.xAtBottom - TARGETS.marketStreet.from[0]) <= tol && Math.abs(marketFit.xAtTop - TARGETS.marketStreet.to[0]) <= tol;
  // ridgeline: the highest terrain between 11 and 46 km along nine lines of sight across the frame
  const cam = rig.camera; const eye = cam.position; const ridge = [];
  const yaw0 = rig.base.yaw; const hf = 2 * Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect);
  for (let k = 0; k < 9; k += 1) {
    // sampled from just left of the tower to the right edge: further left the hills fall away to the open Bay
    const fx = 0.34 + (0.62 * k) / 8; const th = yaw0 + Math.atan((fx - 0.5) * 2 * Math.tan(hf / 2)); let best = -Infinity; let at = null;
    for (let d = 11000; d <= 46000; d += 120) { const x = eye.x + Math.sin(th) * d; const z = eye.z - Math.cos(th) * d; const b = geo.terrain.bounds; if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) break; const h = geo.terrain.heightAt(x, z); const ang = (h - eye.y) / d; if (ang > best) { best = ang; at = [x, h, z]; } }
    if (at) { const f = rig.toFrame(at[0], at[1], at[2], {}); ridge.push({ ...f, ok: inside(f.y, TARGETS.ridgeline.y) }); }
  }
  p.tower = tower; p.bridge = bridge; p.market = market; p.marketFit = marketFit; p.ridge = ridge;
  p.ok = { tower: tower.ok, bridge: bridge.every((b) => b.ok), market: marketFit.ok, ridge: ridge.length > 0 && ridge.every((r) => r.ok) };
  p.aspect = cam.aspect; p.fov = cam.fov;
  return p;
}

export function makeOverlay(doc, hudEl, canvasEl) {
  const g = canvasEl.getContext('2d');
  return {
    hud(text) { hudEl.textContent = text; },
    draw(comp, width, height) {
      const dpr = 1; canvasEl.width = width * dpr; canvasEl.height = height * dpr; g.clearRect(0, 0, width, height);
      const X = (x) => x * width; const Y = (y) => y * height; const good = '#58e08a'; const bad = '#ff6a5c'; const box = 'rgba(120,200,255,0.9)';
      g.lineWidth = 1.5; g.font = '12px ui-monospace, monospace';
      const rect = (r, label) => { const x0 = r.x ? r.x[0] : 0; const x1 = r.x ? r.x[1] : 1; g.strokeStyle = box; g.setLineDash([6, 4]); g.strokeRect(X(x0), Y(r.y[0]), X(x1) - X(x0), Y(r.y[1]) - Y(r.y[0])); g.setLineDash([]); g.fillStyle = box; g.fillText(label, X(x0) + 4, Y(r.y[0]) - 4); };
      rect(TARGETS.towerTop, 'tower crown top'); rect(TARGETS.bridgeTowers, 'Bay Bridge towers'); rect(TARGETS.ridgeline, 'East Bay ridgeline');
      g.strokeStyle = box; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(X(TARGETS.marketStreet.from[0]), Y(TARGETS.marketStreet.from[1])); g.lineTo(X(TARGETS.marketStreet.to[0]), Y(TARGETS.marketStreet.to[1])); g.stroke(); g.setLineDash([]);
      g.fillStyle = box; g.fillText('Market Street', X(TARGETS.marketStreet.to[0]) - 96, Y(TARGETS.marketStreet.to[1]) + 4);
      const dot = (p, ok, r = 4) => { g.fillStyle = ok ? good : bad; g.beginPath(); g.arc(X(p.x), Y(p.y), r, 0, Math.PI * 2); g.fill(); };
      dot(comp.tower, comp.tower.ok, 5); for (const b of comp.bridge) dot(b, b.ok); for (const r of comp.ridge) dot(r, r.ok, 3);
      g.strokeStyle = comp.marketFit.ok ? good : bad; g.lineWidth = 2; g.beginPath(); comp.market.forEach((m, i) => (i ? g.lineTo(X(m.x), Y(m.y)) : g.moveTo(X(m.x), Y(m.y)))); g.stroke();
    },
  };
}
