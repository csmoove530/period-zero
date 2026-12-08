// The fixed camera of contract section 3: Twin Peaks viewpoint, long lens down Market Street, calibrated from
// the real geodata so the Salesforce Tower crown lands on its composition target at every aspect ratio.
import * as THREE from 'three/webgpu';

// Targets as fractions of the frame (x from the left, y from the top), stated for a 3:2 frame.
export const TARGETS = Object.freeze({
  towerTop: { x: [0.50, 0.53], y: [0.14, 0.18] },
  marketStreet: { from: [0.45, 1.0], to: [0.38, 0.45], tolerance: 0.06 },
  bridgeTowers: { x: [0.60, 0.82], y: [0.26, 0.34] },
  ridgeline: { y: [0.16, 0.22] },
  sky: { y: [0, 0.18] },
});
export const LIMITS = Object.freeze({ yawPitchDeg: 0.5, positionMeters: 3 });
const DEG = Math.PI / 180;
// A long lens: 12 degrees vertical for a 3:2 frame and anything wider (so 16:9 simply shows more to each side).
// Narrower than 3:2, the horizontal field of the 3:2 frame is held instead, because that is what keeps the tower,
// the bridge and Market Street in the picture, until the vertical field would pass 30 degrees.
export const VFOV = 12;
export const HFOV_3_2 = 2 * Math.atan(Math.tan((VFOV / 2) * DEG) * 1.5);
export function fovFor(aspect) {
  if (aspect >= 1.5) return VFOV;
  return Math.min(30, (2 * Math.atan(Math.tan(HFOV_3_2 / 2) / aspect)) / DEG);
}
/** Where the crown top sits in the frame: the 3:2 target for landscape frames, lower in a portrait frame. */
export const towerTopTarget = (aspect) => ({ x: 0.508, y: aspect >= 1.2 ? 0.165 : 0.34 });

const dirOf = (yaw, pitch, out) => out.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));

export function makeCameraRig(geo) {
  const sf = geo.anchors.salesforceTower;
  const eye = new THREE.Vector3(0, geo.terrain.heightAt(0, 0) + geo.eyeHeight, 0);
  const crown = new THREE.Vector3(sf.base.x, sf.base.y + sf.height, sf.base.z);
  const camera = new THREE.PerspectiveCamera(12, 16 / 9, geo.depth.near, geo.depth.far);
  const base = { yaw: 0, pitch: 0, fov: 12, aspect: 16 / 9 };
  const v = new THREE.Vector3(); const dir = new THREE.Vector3(); const tgt = new THREE.Vector3(); const pos = new THREE.Vector3(); const off = new THREE.Vector3();

  function place(position, yaw, pitch, fov) {
    camera.position.copy(position); camera.fov = fov; camera.aspect = base.aspect; camera.updateProjectionMatrix();
    camera.lookAt(tgt.copy(position).add(dirOf(yaw, pitch, dir))); camera.updateMatrixWorld(true);
  }
  /** Recompute the default pose for an aspect ratio: aim so the crown top projects onto its target. */
  function calibrate(aspect) {
    base.aspect = aspect; base.fov = fovFor(aspect);
    const want = towerTopTarget(aspect);
    const to = v.copy(crown).sub(eye);
    base.yaw = Math.atan2(to.x, -to.z); base.pitch = Math.atan2(to.y, Math.hypot(to.x, to.z));
    for (let i = 0; i < 6; i += 1) { // a few fixed-point steps on the real projection
      place(eye, base.yaw, base.pitch, base.fov);
      const p = v.copy(crown).project(camera); const x = p.x * 0.5 + 0.5; const y = 0.5 - p.y * 0.5;
      const hf = 2 * Math.atan(Math.tan((base.fov * DEG) / 2) * aspect);
      base.yaw += (x - want.x) * hf; base.pitch -= (y - want.y) * base.fov * DEG;
    }
    place(eye, base.yaw, base.pitch, base.fov);
    return base;
  }
  /** Pose for a frame: the default with a slow drift, or the camera slot's rig clamped to the limits. */
  function update(frame, rig) {
    let yaw = base.yaw; let pitch = base.pitch; let fov = base.fov; pos.copy(eye);
    const r = rig ? rig(frame) : null;
    if (r && r.position && r.target) {
      off.copy(r.position).sub(eye); if (off.length() > LIMITS.positionMeters) off.setLength(LIMITS.positionMeters); pos.copy(eye).add(off);
      const to = v.copy(r.target).sub(r.position); const lim = LIMITS.yawPitchDeg * DEG;
      let dy = Math.atan2(to.x, -to.z) - base.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      yaw = base.yaw + Math.max(-lim, Math.min(lim, dy));
      pitch = base.pitch + Math.max(-lim, Math.min(lim, Math.atan2(to.y, Math.hypot(to.x, to.z)) - base.pitch));
      if (Number.isFinite(r.fov)) fov = Math.max(base.fov * 0.8, Math.min(base.fov * 1.25, r.fov));
    } else {
      const t = frame.time; // the default drift: a slow breath, well inside the limits, zero at t = 0
      yaw += 0.16 * DEG * Math.sin(t * 0.105); pitch += 0.05 * DEG * Math.sin(t * 0.071);
      pos.x += 0.6 * Math.sin(t * 0.083); pos.y += 0.12 * Math.sin(t * 0.127);
    }
    place(pos, yaw, pitch, fov);
  }
  /** Project a world point to frame fractions { x, y } (y from the top); behind is true when it is behind the lens. */
  function toFrame(x, y, z, out = { x: 0, y: 0, behind: false }) {
    v.set(x, y, z).project(camera); out.x = v.x * 0.5 + 0.5; out.y = 0.5 - v.y * 0.5; out.behind = v.z > 1; return out;
  }
  return { camera, eye, base, calibrate, update, toFrame, crown };
}
