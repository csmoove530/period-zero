// The slot table of contract section 5 and the budget shares of section 10.
export const SLOTS = Object.freeze({
  base: { order: 0, emitters: 0 }, palette: { order: 5, emitters: 0 }, sky: { order: 10, emitters: 0 },
  'night-sky': { order: 12, emitters: 0 }, terrain: { order: 20, emitters: 20000 }, 'bay-water': { order: 25, emitters: 0 },
  downtown: { order: 30, emitters: 0 }, windows: { order: 32, emitters: 140000 }, streets: { order: 34, emitters: 50000 },
  'salesforce-tower': { order: 40, emitters: 12000 }, 'bay-bridge': { order: 42, emitters: 30000 }, sutro: { order: 44, emitters: 64 },
  fog: { order: 60, emitters: 0 }, rain: { order: 70, emitters: 0 }, camera: { order: 80, emitters: 0 }, post: { order: 90, emitters: 0 },
  // not a bounty slot: the scaffold's own example layer and test fixtures
  example: { order: 95, emitters: 64 },
});
export const EMITTER_CAP = 262144;
// Named services and the one slot allowed to provide each (contract section 8). Any other name must start with
// the provider's own slot, for example 'bay-bridge.deckCurve'.
export const SERVICE_OWNERS = Object.freeze({
  'atmosphere.scattering': 'sky', 'atmosphere.medium': 'fog', wetness: 'rain', palette: 'palette',
});
export const slotOrder = (slot) => (SLOTS[slot] ? SLOTS[slot].order : 95);
