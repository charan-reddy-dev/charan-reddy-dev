// Logos from simple-icons (24x24 paths). Brands it does not carry (gRPC, LinkedIn, plain mail...)
// get a simple line icon drawn here. Brand colours are kept unless they would vanish against the
// tile, in which case the text colour is used.

import * as simpleIcons from "simple-icons";
import { contrast } from "./theme.mjs";

const BY_SLUG = new Map(
  Object.values(simpleIcons)
    .filter((icon) => icon && typeof icon === "object" && icon.slug && icon.path)
    .map((icon) => [icon.slug, icon]),
);

const LINE_ICONS = {
  rpc: '<rect x="2.5" y="4" width="7" height="6" rx="1.2"/><rect x="14.5" y="14" width="7" height="6" rx="1.2"/><path d="M9.5 7h5.5a3 3 0 0 1 3 3v4M14.5 17H9a3 3 0 0 1-3-3v-4"/><path d="M16 12l2 2 2-2M8 12l-2-2-2 2"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3.5"/><path d="M8 10.5v6.5M8 7.4v.1M12 17v-6.5M12 13.6a3 3 0 0 1 6 0V17"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  code: '<path d="M8.5 7L4 12l4.5 5M15.5 7L20 12l-4.5 5M13.5 5l-3 14"/>',
};

export function hasLogo(slug) {
  return BY_SLUG.has(slug);
}

/** Icon markup sized `size`, top-left at (x, y), coloured for the given background. */
export function icon({ slug, fallback }, x, y, size, background, textColor) {
  const scale = size / 24;
  const brand = BY_SLUG.get(slug);
  if (brand) {
    const color = contrast(`#${brand.hex}`, background) >= 2.6 ? `#${brand.hex}` : textColor;
    return `<path transform="translate(${x} ${y}) scale(${scale.toFixed(4)})" d="${brand.path}" fill="${color}"/>`;
  }
  const body = LINE_ICONS[fallback] ?? LINE_ICONS.code;
  return (
    `<g transform="translate(${x} ${y}) scale(${scale.toFixed(4)})" fill="none" stroke="${textColor}" ` +
    `stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</g>`
  );
}
