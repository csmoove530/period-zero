# Geodata sources and licenses

Everything in `3d/data/` is baked offline by the scripts in `3d/tools/`. The runtime reads only these files.
Committed size: 16.2 MB (budget 25 MB).

| Files | Source | License | What was done to it |
|---|---|---|---|
| `terrain/near.bin`, `terrain/far.bin`, `terrain/terrain.json` | U.S. Geological Survey, 3D Elevation Program (3DEP), dynamic elevation service `elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer`, fetched 2026-12-01 | Public domain (U.S. Government work). Credit: U.S. Geological Survey | Resampled to two grids in the local frame (about 8 x 10 m over the city, 24 x 30 m over the whole extent), meters above NAVD88, stored as 16-bit (elevation + 100) x 20. No-data set to sea level; 1,726 stray posts along no-data edges replaced by the median of their neighbours; sea bed clamped at -20 m |
| `buildings/*` | City and County of San Francisco, DataSF, "Building Footprints" (dataset `ynuv-fyni`), from `data.sf.gov`, fetched 2026-12-01 | Open Data Commons Public Domain Dedication and License (ODC PDDL 1.0) | Outer rings simplified to 0.5 m, projected to the local frame, extruded to the dataset's LiDAR median height above the terrain; footprints under 12 m² or 2.5 m dropped; sorted by 400 m cell; stored as typed arrays |
| `buildings/*` (19 towers) | `3d/tools/tall-buildings-post-2010.json`: towers finished after the LiDAR survey, compiled by hand from public records of height and completion year | Facts, not subject to copyright. Positions were checked against Wikidata (CC0 1.0) | Replaces or adds the prism for each tower, with a simple footprint of the recorded width |
| `anchors.json` | Positions of the named landmarks, compiled by hand from public records and checked against the terrain and footprints above (each entry says how in its `checked` note) | Facts, not subject to copyright | Projected to the local frame; the shoreline is traced from the terrain at 0.5 m |
| `geo.json` | Written by `3d/tools/bake-anchors.mjs` | Ours, released with the rest of this entry | The origin, the frame, the extent and the depth range |

No photograph, map tile, texture or third-party model is included. three.js r187 in `3d/vendor/three/` is MIT
licensed and was already in the repo.
