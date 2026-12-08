# Through the Fog 3D: contract notes

Clarifications to `3d/SCENE_CONTRACT.md` during the 3D round. Each note binds every entrant equally.

1. Monday, November 30, 2026. All 3D tasks are due Tuesday, December 1, 2026 at 4:00 PM PT. Until the 3D-00 winner is merged at that time, layer entrants build against the reference stub in `3d/src/` (see `3d/STUB.md`). Its geodata is placeholder and it has no `npm run check:3d`, `stills:3d` or `perf:3d` yet, so render your stills and speed log with your own headless Chrome script; the file names and contents in section 9 still apply. 3D-00 entrants may replace the stub, `3d/layers.json` and the example layer entirely.

2. Tuesday, December 1, 2026. `review=1` is a host-owned URL parameter (SCENE_CONTRACT section 7.3). The frame in section 7.1 has no `review` field, and layers must not parse `location.search`. The scaffold will expose `ctx.review` as a boolean, true when the page is opened with `review=1`. Layer debug overlays (including the 3D-15 24-hour uniform plot) must render only when `ctx.review` is true, and must not appear in the ordinary picture or in judging stills that omit `review=1`. Until the winning 3D-00 scaffold lands, gating a debug plot on the `review=1` query parameter in a layer entry is acceptable so judges can open `3d/index.html?solo=<layer-id>&review=1` and see it.
