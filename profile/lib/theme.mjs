// Colours for both modes. Every card is drawn once per theme with these baked in, and README.md
// switches between the two files with <picture> + prefers-color-scheme.

const hex = (h) => {
  const n = h.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
};
const toHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** `count` colours spread evenly along the given stops (piecewise linear in RGB). */
export function ramp(stops, count) {
  const rgb = stops.map(hex);
  return Array.from({ length: count }, (_, i) => {
    const pos = (i / (count - 1)) * (rgb.length - 1);
    const seg = Math.min(Math.floor(pos), rgb.length - 2);
    return toHex(mix(rgb[seg], rgb[seg + 1], pos - seg));
  });
}

function luminance(color) {
  const [r, g, b] = hex(color).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/**
 * name: "light" | "dark". squares: 5 colours from empty to full.
 * ramp7: the 7 accent shades used for the face, languages and towers, from faint to strong
 * *as seen on this background* (light: pale -> deep red, dark: dim -> bright red).
 */
export function buildThemes(config) {
  const out = {};
  for (const name of ["light", "dark"]) {
    const t = config.theme[name];
    out[name] = {
      name,
      card: t.card,
      border: t.border,
      text: t.text,
      muted: t.muted,
      sq: t.squares,
      empty: t.squares[0],
      accent: t.squares[3],
      strong: t.squares[4],
      ramp7: ramp(t.squares.slice(1), 7),
      sweep: name === "light" ? "#FFFFFF" : "#FFE3E0",
    };
  }
  return out;
}
