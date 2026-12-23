// The header photo as a 40x40 grid: each cell is either empty (plain background) or one of
// 7 shade levels, 0 = darkest part of the face, 6 = brightest.

import sharp from "sharp";

const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * Background = cells that look like the backdrop *and* connect to the border, so dark shadows
 * inside the face are never cleared. The backdrop colour is the median of the top corners.
 */
export async function faceGrid(file, crop, size = 40) {
  const { data } = await sharp(file)
    .extract({ left: crop.left, top: crop.top, width: crop.size, height: crop.size })
    .resize(size, size, { kernel: "lanczos3" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const px = (x, y) => {
    const i = (y * size + x) * 3;
    return [data[i], data[i + 1], data[i + 2]];
  };

  const corners = [];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) corners.push(px(x, y), px(size - 1 - x, y));
  const ref = [0, 1, 2].map((c) => corners.map((p) => p[c]).sort((a, b) => a - b)[corners.length >> 1]);

  const looksLikeBackdrop = (p) => {
    const [r, g, b] = p;
    const bluish = b - r > 22 && b > 110;
    return dist(p, ref) < 58 || bluish;
  };

  const empty = new Array(size * size).fill(false);
  const queue = [];
  for (let i = 0; i < size; i++) queue.push([i, 0], [i, size - 1], [0, i], [size - 1, i]);
  while (queue.length) {
    const [x, y] = queue.pop();
    if (x < 0 || y < 0 || x >= size || y >= size) continue;
    const k = y * size + x;
    if (empty[k] || !looksLikeBackdrop(px(x, y))) continue;
    empty[k] = true;
    queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }

  // Histogram equalisation over the face only, so the 7 shades are all used and it reads as a face.
  const values = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!empty[y * size + x]) values.push(lum(...px(x, y)));
  const sorted = [...values].sort((a, b) => a - b);
  const levelOf = (v) => {
    let lo = 0;
    let hi = sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid] < v) lo = mid + 1;
      else hi = mid;
    }
    return Math.min(6, Math.floor((lo / sorted.length) * 7));
  };

  const cells = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) cells.push({ x, y, level: empty[y * size + x] ? null : levelOf(lum(...px(x, y))) });
  return { size, cells };
}
