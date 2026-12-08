# Through the Fog 3D: the scaffold

San Francisco from Twin Peaks in real-time 3D: real terrain, real building footprints, the real hour, and weather
from the held sentiment record. This folder is the scaffold every layer plugs into. The rules are in
[SCENE_CONTRACT.md](SCENE_CONTRACT.md) (frozen) and the look is in [REFERENCES.md](REFERENCES.md).

## Start a layer in five steps

1. **Serve the repo and open the scene.** No install is needed to look at it.
   `npm start`, then open `<printed address>/3d/index.html?hour=23&sky=clear&review=1` (the
   server prints its address). `review=1` shows the frame time, the draw calls and the composition targets.
2. **Copy the example.** Copy `3d/layers/example--ambernimbusgate/` to `3d/layers/<slot>--<your-handle>/` and
   set `meta.id` and `meta.slot` in its `index.js`. The example is under 100 lines and uses every part of `ctx`.
3. **Add one line to `3d/layers.json`**:
   `{ "id": "<slot>--<your-handle>", "slot": "<slot>", "path": "layers/<slot>--<your-handle>/index.js" }`.
   The placeholder for your slot steps aside as soon as a layer claims it (see the table below).
4. **Build against `ctx` and `frame`**, looking at `?solo=<your-id>&review=1`. Positions come from
   `ctx.geo` (meters; +X east, +Y up, -Z north), colors and light from `ctx.uniforms`, and every material's
   final color goes through `ctx.atmosphere.apply(color)`. Try `?sky=storm&hour=19&minute=30`,
   `?backend=webgl2` and a tall window.
5. **Check and render.** `npm install` once (it brings puppeteer-core for headless Chrome), then
   `npm run check:3d`, `npm run stills:3d -- --solo <your-id> --stack` (writes your `stills/`), and
   `npm run perf:3d -- --machine "your machine and GPU" --out 3d/layers/<your-id>/stills/perf.json`.

Chrome is found at its usual path; set `CHROME_PATH` if yours is elsewhere. Every check blocks the network.

## What is in the base scene

| Part | Placeholder | Steps aside when this slot is in the manifest |
|---|---|---|
| sky | two-color gradient from `skyHorizon` to `skyZenith` | `sky` |
| terrain | flat-shaded USGS terrain, one shared mesh (`geo.terrain.mesh`), dense near the lens axis | never (shared) |
| water | flat Bay at 0.3 m, sky-tinted | `bay-water` |
| massing | 167,671 footprints extruded to LiDAR height, drawn as one mesh; seeded window lights | `downtown`; lights alone when `windows` is claimed |
| tower | Salesforce Tower prism with a lit crown band | `salesforce-tower` |
| Market Street | a ribbon of lamps on the real centerline | `streets` |
| Bay Bridge | deck, towers and cable lights from the anchors | `bay-bridge` |

The base scene draws 7 calls and about 500,000 triangles at `quality=high` and registers no emitters.

## Files

```
index.html, style.css     the page: import map, strict CSP, canvas (no inline script or style)
layers.json               the manifest
src/main.js               the host: renderer, loop, layer loading, post chain, stills
src/params.js             the URL parameters of contract 7.3
src/hooks.js              frame.clock and frame.sky from the 2D chapter's src/clock.js and src/sentiment.js
src/light-default.js      the default palette: fills ctx.uniforms from the 2D light mapper
src/services.js           ctx, shared uniforms, atmosphere, emitters, post, camera rig, wetness, provide/consume
src/geo.js                loads data/ into ctx.geo
src/camera.js             the Twin Peaks camera and its calibration
src/terrain-mesh.js       the shared terrain mesh
src/placeholders.js       the base scene in the table above
src/overlay.js            ?review=1 readout and composition targets
src/slots.js              slot order, emitter shares, service owners
data/                     baked geodata (16 MB) and LICENSES.md
tools/                    the offline bake scripts; the only code here that uses the network
checks/                   scan, conformance, browser, determinism, render (stills), perf
layers/example--ambernimbusgate/   the example layer
layers/base--ambernimbusgate/      this entry's stills, perf.json and ATTRIBUTION.json
```

## Services (contract section 8)

- **atmosphere.apply(color, worldPosition?)** fades a color with distance and height. The default is aerial
  perspective plus a height fog driven by `fogDensity` and `fogColor`. A `sky` layer replaces the distance part
  with `ctx.provide('atmosphere.scattering', fn)`, a `fog` layer the medium with `'atmosphere.medium'`; both are
  picked up by every material without a rebuild order.
- **emitters.register(name, { positions, colors, intensities, count })** publishes point lights. They are packed
  into two 512x512 float textures (`ctx.emitters.buffer`: `positions` xyz + intensity, `colors` rgb, `count`) and
  re-read each frame, so change the arrays in place. Each slot has a share of the 262,144 cap (src/slots.js);
  a layer that asks for more is cut to its share with a warning.
- **post.add(order, fn)** adds one pass: `fn(inputNode, { scenePass, camera, uniforms })` returns a node. If no
  `post` layer is loaded the scaffold applies exposure and a soft shoulder. A `post` layer owns the tone map.
- **cameraRig.set(fn)** (camera slot only): `fn(frame)` returns `{ position?, target?, fov?, yaw?, pitch? }`.
  The host clamps it to 0.5 degrees and 3 m from the calibrated view so the composition holds.
- **wetness** is a 0 to 1 node: the rain layer's `ctx.provide('wetness', node)`, or the `rain` uniform.
- **provide(name, value)** / **consume(name, fallback)**: a name starts with your slot (`fog.density3d`), apart
  from the four the contract assigns (`atmosphere.scattering`, `atmosphere.medium`, `wetness`, `palette`).

A layer that throws in `setup`, `update`, `resize` or its post pass is switched off, its objects are removed, and the
error is logged once; the rest keeps rendering. `3d/layers.broken.json` and `checks/fixtures/` prove it.

## Geodata (`ctx.geo`)

- `toLocal(lat, lon, elev?)`, `toLatLon(x, z)`, `origin`, `extent`, `eyeHeight`.
- `terrain.heightAt(x, z)`, `terrain.normalAt(x, z)`, `terrain.heightTexture` (near grid, about 8 x 10 m posts
  over the city; `userData.bounds` maps it to meters), `terrain.heightTextureFar` (about 24 x 30 m, the whole
  extent), `terrain.mesh`.
- `buildings`: `count`, `vertices` (x, z pairs), `ringOffsets`, `heights`, `baseElev`, `centroids`, `areas`,
  `ids`, and `query(minX, minZ, maxX, maxZ)` which returns indices. Sorted by 400 m cell.
- `anchors`: `salesforceTower`, `marketStreet` (centerline, width), `bayBridgeWest` and `bayBridgeEast` (deck,
  towers, piers), `yerbaBuena`, `ferryBuilding`, `sutroTower`, `shoreline`, `waterLevel`.

Rebuild it with `node 3d/tools/bake-terrain.mjs`, `bake-anchors.mjs`, `bake-buildings.mjs` in that order.

## Choices the contract left to the scaffold

- **Origin.** 37.75439 N, 122.4462 W, ground 256.3 m: the east rail of the Christmas Tree Point overlook, the
  spot the reference photograph is taken from (the contract says "about 37.7530 N, 122.4473 W, about 275 m",
  which is the summit behind it; from the summit the overlook's own slope hides lower Market Street). The exact
  values are in `data/geo.json`.
- **Lens.** 12 degrees vertical at 3:2 and wider. Narrower than 3:2, the 3:2 horizontal field is kept so the tower,
  bridge and street stay in frame. The camera is aimed by putting the real crown top at x 0.508, y 0.165.
- **Composition, measured from the data at 3:2** (the overlay draws it): crown top 0.508, 0.165; Market Street
  x 0.458 at the bottom edge to 0.381 at y 0.45; bridge tower tops x 0.66 to 0.82, y 0.28 to 0.29; ridgeline
  y 0.17 to 0.22 right of the tower. Left of about x 0.3 the East Bay hills end and the open Bay shows, so the
  ridgeline is checked from there to the right edge.
- **No earth curvature.** Y is elevation, as the contract says. At 30 km that puts the hills about 55 m higher
  than the eye would see them, which is under half a percent of the frame.
- **Clock.** As in the 2D chapter, `?minute` and `?day` count only together with `?hour` or `?still`;
  `checks/conformance.mjs` compares the two chapters over 640 cases.
- **One extra parameter**, `?manifest=<file in 3d/>`, used by the checks to load the broken-layer manifest.
- **Stills** render at scale 1 so the PNG is the size asked for; live frames start at 0.75 (high), 0.6 (medium) or
  0.5 (low) and move by 0.05 to hold the frame time.
- **Speed.** perf.json here was measured on an RTX 3060 Ti, not on the reference Mac. Read it as relative cost.
