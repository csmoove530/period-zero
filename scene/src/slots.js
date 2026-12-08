/**
 * Official z-slot map for Through the Fog (contract v2).
 * One slot per layer, back to front. Variants of one slot share its z.
 * A manifest entry names its slot; the engine takes z from here, not from
 * the module's own meta.zIndex (v1 modules keep their file untouched).
 */
export const SLOT_MAP = Object.freeze({
  'sky-gradient': 1,
  'stars': 4,
  'celestial': 6,
  'high-clouds': 9,
  'color-wash': 12,
  'distant-ridgelines': 16,
  'bay-water': 22,
  'bridges': 25,
  'bay-reflections': 28,
  'fog-far': 30,
  'twin-peaks-skyline': 34,
  'midcity-massing': 36,
  'window-lights': 40,
  'street-lights': 44,
  'sutro-tower': 46,
  'marine-layer': 52,
  'light-halos': 56,
  'crown-led': 60,
  'crown-dancers': 62,
  'godrays': 66,
  'foreground-hillside': 70,
  'fog-near-karl': 74,
  'answer-particles': 78,
  'rain': 82,
  'atmosphere-grain': 90,
  'finish': 95,
});

export function slotZ(slot) {
  return Object.prototype.hasOwnProperty.call(SLOT_MAP, slot) ? SLOT_MAP[slot] : null;
}
