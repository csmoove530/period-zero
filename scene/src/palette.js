export function normalizePalette(raw, fallbackId = 'untitled') {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Palette must be an object');
  }
  const colors = Array.isArray(raw.colors) ? raw.colors.map(String) : [];
  if (colors.length < 3) {
    throw new Error('Palette must include at least three colors');
  }
  const background = String(raw.background || colors[0]);
  return {
    id: String(raw.id || fallbackId),
    title: String(raw.title || raw.id || fallbackId),
    background,
    colors,
  };
}

export function colorAt(palette, t) {
  const colors = palette.colors;
  if (colors.length === 1) return colors[0];
  const x = Math.min(1, Math.max(0, t)) * (colors.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  if (i >= colors.length - 1) return colors[colors.length - 1];
  return mixHex(colors[i], colors[i + 1], f);
}

export function mixHex(a, b, t) {
  const ca = parseHex(a);
  const cb = parseHex(b);
  const r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
  const g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
  const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

export function parseHex(color) {
  const value = String(color).trim();
  const hex = value.startsWith('#') ? value.slice(1) : null;
  if (hex && (hex.length === 6 || hex.length === 3)) {
    const full = hex.length === 3
      ? hex.split('').map((c) => c + c).join('')
      : hex;
    return [
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16),
    ];
  }
  const rgb = value.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  throw new Error(`Unsupported color: ${color}`);
}
