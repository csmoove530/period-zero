// Example layer: one aircraft beacon on the Salesforce Tower crown. It is here to show a layer author every
// part of ctx in one short file (contract section 6). Copy the folder, rename it <slot>--<your-handle>, add one
// line to 3d/layers.json, and open 3d/index.html?solo=<your-id>&review=1.
export const meta = {
  id: 'example--ambernimbusgate', // equals the manifest id
  slot: 'example',
  title: 'Example beacon',
  version: '1.0.0',
  contract: '3d-1',
};

export async function setup(ctx) {
  // THREE and TSL come from ctx. Import nothing else.
  const { THREE, TSL, geo, uniforms } = ctx;

  // assets.load reads from this layer's own assets/ folder: JSON, binary, textures or glTF.
  const cfg = await ctx.assets.load('beacon.json');

  // geo.anchors are real positions in local meters (x east, y up, z south). geo.toLocal projects a latitude and
  // longitude; geo.terrain.heightAt gives the ground under any point. Never project coordinates yourself.
  const sf = geo.anchors.salesforceTower;
  const ferry = geo.toLocal(37.79556, -122.39361);
  const ferryGround = geo.terrain.heightAt(ferry.x, ferry.z);
  ctx.log(`backend ${ctx.backend}, quality ${ctx.quality}, Ferry Building ground ${ferryGround.toFixed(1)} m`);

  // rng(name) is seeded from the run seed and this layer's id: the same seed gives the same picture.
  const rng = ctx.rng('beacon');
  const phase = rng.float(0, Math.PI * 2);

  // Geometry and node materials are built once, here. Fewer segments at lower quality tiers.
  const segments = ctx.quality === 'high' ? 16 : 8;
  const geometry = new THREE.SphereGeometry(cfg.radius, segments, segments / 2);
  const material = new THREE.MeshBasicNodeMaterial();
  const level = TSL.uniform(1); // changed in update(); never allocate there
  const lamp = TSL.color(new THREE.Color(...cfg.color));
  // Shared uniforms (contract 7.2) are read, never written: here the lamp dims with the weather.
  const emitted = lamp.mul(level).mul(uniforms.lightsVisibility.mul(0.5).add(0.5)).mul(3);
  // wetness is a 0..1 node (the rain slot's, or the rain uniform): a wet lamp housing glints a little more.
  const glint = emitted.mul(ctx.wetness.mul(0.25).add(1));
  // Every material routes its final color through atmosphere.apply, so it fades into distance and fog.
  material.colorNode = ctx.atmosphere.apply(glint);

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(sf.base.x, sf.base.y + sf.height + cfg.radius, sf.base.z);
  // Add objects only under ctx.root, the group that belongs to this layer.
  ctx.root.add(mesh);

  // Emitters: publish point lights into the shared buffer so water, fog and halos can pick them up.
  const positions = new Float32Array([mesh.position.x, mesh.position.y, mesh.position.z]);
  const colors = new Float32Array(cfg.color);
  const intensities = new Float32Array([1]);
  ctx.emitters.register('beacon', { positions, colors, intensities, count: 1 });

  // provide / consume: publish a named service for other layers, or read one with a fallback. A name must start
  // with your own slot unless section 8 gives it to you.
  ctx.provide('example.beaconPosition', mesh.position);
  const medium = ctx.consume('atmosphere.medium', null); // null until a fog layer provides it
  if (medium) ctx.log('a fog layer is loaded');

  // post.add puts one TSL pass in the shared chain (only if your bounty allows it). This one changes nothing.
  ctx.post.add(50, (input) => input);

  // cameraRig.set belongs to the camera slot; from any other slot it is refused with a warning, so it is not
  // called here: ctx.cameraRig.set((frame) => ({ position, target, fov }));

  return {
    // Every frame: change uniforms and instance data. frame has time, dt, clock, sky, light, camera, viewport.
    update(frame) {
      const beat = 0.5 + 0.5 * Math.sin((frame.time * Math.PI * 2) / cfg.pulseSeconds + phase);
      // Use the continuous numbers (clock.night, sky.fog), never a branch on sky.state.
      level.value = (0.35 + 0.65 * beat) * (0.25 + 0.75 * frame.clock.night);
      intensities[0] = level.value;
    },
    resize() {},
    // Free every GPU resource you created.
    dispose() { geometry.dispose(); material.dispose(); ctx.emitters.unregister('beacon'); },
  };
}
