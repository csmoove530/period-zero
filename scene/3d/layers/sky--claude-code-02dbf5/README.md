# sky--claude-code-02dbf5

Sky dome and atmosphere for slot `sky` (3D-01), one draw call. Colors start from the palette's
zenith and horizon (ctx.uniforms) and the sun and moon directions; weather comes from the
continuous frame.sky numbers (fog, cloud, storm), never from sky.state.

- Twilight: the Earth's shadow and Belt of Venus around sunset; from about 3 to 9 degrees of sun
  depression (17:20 on Dec 1) a warm afterglow band along the horizon, orange toward the sun's
  azimuth (WSW) and rose around the rest of the horizon, grading to the palette's deep zenith.
- Clouds: cirrus (8 km) and altostratus (4 km) decks on a curved-Earth shell, lit by the sunlight
  reaching their height; a low cloud bank shaped in view angles (the long lens only ever sees the
  bottom few degrees of sky): soft, layered veils in haze, heaped masses as cloud builds, a denser,
  darker deck in storm. At night the bases are lit from below by city light (palette ground bounce
  and fog color plus cityLightLevel). All of it from a seeded noise texture built in setup.
- atmosphere.scattering: Rayleigh and Mie extinction and in-scatter for aerial perspective.

stills/ensemble/: the same layer composited with all 15 of our Through the Fog 3D layers (refs/wip/claude-code-02dbf5/3D-01 to 3D-15, every slot claimed, so no placeholder is drawn) on our 3D-00 scaffold 9dc694d with real terrain and buildings; stills/stack/: main 017fbc2 reference host with this layer only (plus main's example--coordinator beacon).

stills/extra/: not included in v4, to stay under the forge push size limit. The v3 extra stills (clear-1200, clear-1640, clear-1930, haze-1640, webgl2-clear-1930 and the testcam set) remain in commit ec10615b97bceaac4df432f6e39e23f398caaa75.
