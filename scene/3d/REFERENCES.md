# Through the Fog 3D: references

The art direction for the 3D round. Read it with `3d/SCENE_CONTRACT.md`.

The photographs below belong to their authors. They are not in the repo and must not be copied, traced or used as textures. This file describes what to take from each one. Colors were sampled from the photos and are starting points, not targets to match pixel for pixel.

## Primary: Twin Peaks at night (the picture to beat)

A long-lens night photograph from Twin Peaks, the view Cuy picked as his favorite.

- **Sky:** deep navy at the top (about `#0e2448`), going a little greyer and darker toward the ridgeline (about `#1b1e37`). Almost no stars. No glow dome over the city.
- **East Bay hills:** a dark band (about `#0e2042`) with a thin scatter of lights along it.
- **Salesforce Tower:** the tallest thing in the frame, upper center. The crown is a blue-white LED band (core near `#8cbaff`, body near `#3f5dba`); the shaft below it is a dark glass column with fine light.
- **Market Street:** a gold diagonal (warm sodium and LED light, around `#d49e7d` with brighter cores) from the bottom of the frame up into downtown. It is the line the eye follows.
- **Bay Bridge:** to the right of the tower. White LEDs along the west span's suspension cables (about `#dad7e3`), the towers clearly readable, the deck a fine line of light running off to the right.
- **The city:** a dense, granular field of tiny lights over near-black building mass (about `#0d0c10`). Mixed warm windows (about `#c4957c`) and cool ones (about `#97a1bc`). Every building reads as a solid dark object with lights on it.
- **Air:** crisp. No haze, no bloom smear. Each light is a small point with a tight halo.

## Warm dusk (three photographs from Twin Peaks)

- **Orange band:** a hot orange-red sky band low over the East Bay hills (around `#ed7b52`), going pale toward the top, a grey-blue haze layer sitting on the Bay, the towers dark against it, Market Street already lit red and white.
- **Fire clouds:** long bands of lit cloud in orange and red (around `#c15c37` to `#daca96`), the Bay catching the sky, the city a warm brown texture with the first lights on.
- **Pastel:** a soft gradient from peach to pale blue with no clouds (horizon near `#bda3a8`), the tower catching the last sun in gold, the city still in daylight detail.

What to take: the order of light at dusk (sky first, then water, then the city coming on), and how the sky color lands on the Bay and on the tower's glass.

## Futuristic night (two photographs)

Dense gold city light, white bridge LEDs, City Hall's dome lit in color, everything sharp. What to take: the density and the crispness. Accents stay small and few; the crown stays the brightest object.

## The 3D look: TypeGPU landscape demo

The TypeGPU landscape demo video posted by @reczko_konrad on X: https://x.com/reczko_konrad/status/2126964877096833461

A real-time GPU landscape with volumetric clouds lit from the side at sunset, deep aerial perspective in layers over hills, a low sun with soft scattering, and dense instanced detail. What to take: the volumetric light, the layered depth and the sense of a live, lit world you could move through. Don't take the content (forests, fields) or the toolchain; our stack is three.js.

## What the piece should never look like

- A translucent grey wireframe or pale see-through slabs (the main weakness of the 2D draft).
- Fog that greys out the whole frame. Fog should be thick in places and thin in others, with lights glowing through it.
- A storm that hides the city. Lights, crown and bridge stay readable in every weather.
- Text, logos, signage, faces, or the look of an advertisement.
