// The one shared terrain mesh (contract 6.2): a fan of rings around the viewpoint, so detail follows the lens.
// Columns are dense inside the camera's field and coarse behind it; rings grow with distance. About 290k
// triangles. The terrain slot shades this mesh; nobody rebuilds it.
import * as THREE from 'three/webgpu';

export function buildTerrainGeometry(geo, yaw, quality = 'high') {
  const DEG = Math.PI / 180; const t = geo.terrain; const b = t.bounds;
  const k = quality === 'low' ? 2 : quality === 'medium' ? 1.4 : 1;
  // bearings: dense within 15 degrees of the view axis, widening geometrically to 4 degree steps behind
  const angles = [0]; let step = 0.09 * k; let a = 0;
  while (a < 180) { if (a > 15) step = Math.min(4, step * 1.3); a = Math.min(180, a + step); angles.push(a); }
  const bearings = [...angles.slice(1).reverse().map((x) => -x), ...angles].slice(1); // (-180, 180], seam closed below
  // rings: fast growth on the hilltop, 6% to 1.5 km, 2% to 4 km, then 1% out to the ridge
  const radii = [2.5]; let r = 2.5;
  while (r < 47000) { r *= r < 100 ? 1.25 : r < 1500 ? 1 + 0.06 * k : r < 4000 ? 1 + 0.02 * k : 1 + 0.01 * k; radii.push(Math.min(r, 47000)); }
  const cols = bearings.length; const rows = radii.length;
  const pos = new Float32Array((cols * rows + 1) * 3); const nrm = new Float32Array((cols * rows + 1) * 3); const n = new THREE.Vector3();
  const put = (i, x, z) => {
    const cx = Math.max(b.minX + 40, Math.min(b.maxX - 40, x)); const cz = Math.max(b.minZ + 40, Math.min(b.maxZ - 40, z));
    pos[i * 3] = cx; pos[i * 3 + 1] = t.heightAt(cx, cz); pos[i * 3 + 2] = cz;
    t.normalAt(cx, cz, n); nrm[i * 3] = n.x; nrm[i * 3 + 1] = n.y; nrm[i * 3 + 2] = n.z;
  };
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < cols; i += 1) { const th = yaw + bearings[i] * DEG; put(j * cols + i, Math.sin(th) * radii[j], -Math.cos(th) * radii[j]); }
  const center = cols * rows; put(center, 0, 0);
  const idx = new Uint32Array(((rows - 1) * cols * 2 + cols) * 3); let q = 0;
  for (let i = 0; i < cols; i += 1) { const i2 = (i + 1) % cols; idx[q++] = center; idx[q++] = i2; idx[q++] = i; }
  for (let j = 0; j < rows - 1; j += 1) for (let i = 0; i < cols; i += 1) {
    const i2 = (i + 1) % cols; const p0 = j * cols + i; const p1 = j * cols + i2; const p2 = (j + 1) * cols + i; const p3 = (j + 1) * cols + i2;
    idx[q++] = p0; idx[q++] = p1; idx[q++] = p2; idx[q++] = p1; idx[q++] = p3; idx[q++] = p2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 60000);
  g.userData = { triangles: idx.length / 3, rings: rows, columns: cols };
  return g;
}
