// Validates every card and README.md against GitHub's rules, and rasterises each card to
// profile/.check/*.png (its resting, finished state) for a visual check.
//
//   node profile/check.mjs        exit code 1 on any problem

import { mkdir, readdir, readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = new URL("../", import.meta.url);
const CARDS = new URL("cards/", import.meta.url);
const OUT = new URL(".check/", import.meta.url);
const config = JSON.parse(await readFile(new URL("config.json", import.meta.url), "utf8"));
const compactLinks = config.links.length > 4;
const LINK_WIDTH = compactLinks ? `${Math.floor(97 / config.links.length)}%` : "23%";
const problems = [];
const fail = (file, message) => problems.push(`${file}: ${message}`);

const SIZES = {
  header: [1280, 420],
  stats: [630, 360],
  languages: [630, 360],
  projects: [1280, 96],
  footer: [1280, 214],
};
const expectedSize = (name) => {
  if (name.startsWith("project-")) return [630, 240];
  if (name.startsWith("link-")) return [compactLinks ? 240 : 300, 96];
  return SIZES[name] ?? [1280, null];
};

await mkdir(OUT, { recursive: true });
const files = (await readdir(CARDS)).filter((f) => f.endsWith(".svg")).sort();
if (!files.length) fail("profile/cards", "no cards rendered");

for (const file of files) {
  const svg = await readFile(new URL(file, CARDS), "utf8");
  const name = file.replace(/-(light|dark)\.svg$/, "");

  if (/<script/i.test(svg)) fail(file, "contains <script>");
  if (/\bon[a-z]+\s*=/i.test(svg)) fail(file, "contains an event handler attribute");
  if (/:hover/.test(svg)) fail(file, "uses :hover");
  if (/(href|src)\s*=\s*"(?!#|data:)/i.test(svg.replace(/xmlns(:\w+)?="[^"]*"/g, ""))) fail(file, "references an outside file");
  if (/url\((?!#|data:)/.test(svg)) fail(file, "CSS url() to an outside file");
  if (!/<title id="title">[^<]+<\/title>/.test(svg)) fail(file, "missing <title>");
  if (!/prefers-reduced-motion:reduce/.test(svg)) fail(file, "no prefers-reduced-motion rule");
  if (/<text/.test(svg) && !/@font-face\{font-family:"JBM"[^}]*base64,/.test(svg)) fail(file, "text without the embedded font");
  if (/@keyframes/.test(svg) && !/infinite/.test(svg)) fail(file, "animation does not loop");
  for (const m of svg.matchAll(/animation:\S+ ([\d.]+)s/g)) {
    const s = Number(m[1]);
    if (s < 10 || s > 14) fail(file, `loop of ${s}s is outside 10-14s`);
  }

  const [w, h] = [Number(svg.match(/width="(\d+)"/)[1]), Number(svg.match(/height="(\d+)"/)[1])];
  const [ew, eh] = expectedSize(name);
  if (w !== ew || (eh && h !== eh)) fail(file, `size ${w}x${h}, expected ${ew}x${eh ?? "any"}`);

  try {
    // librsvg parses strict XML: a malformed card throws here.
    const png = await sharp(Buffer.from(svg), { density: 72 }).png().toBuffer();
    const meta = await sharp(png).metadata();
    if (meta.width !== w) fail(file, `rasterised width ${meta.width} != ${w}`);
    await sharp(png).toFile(fileURLToPath(new URL(file.replace(".svg", ".png"), OUT)));
  } catch (error) {
    fail(file, `not valid SVG: ${error.message}`);
  }
}

// README: <picture> pairs that exist, alt text everywhere, the agreed widths.
const readme = await readFile(new URL("README.md", ROOT), "utf8");
const pictures = [...readme.matchAll(/<picture>([\s\S]*?)<\/picture>/g)];
if (!pictures.length) fail("README.md", "no <picture> elements");
for (const [block] of pictures) {
  const dark = block.match(/media="\(prefers-color-scheme: dark\)" srcset="([^"]+)"/)?.[1];
  const light = block.match(/media="\(prefers-color-scheme: light\)" srcset="([^"]+)"/)?.[1];
  const img = block.match(/<img alt="([^"]*)" src="([^"]+)" width="([^"]+)">/);
  if (!dark || !light || !img) {
    fail("README.md", `incomplete <picture>: ${block.slice(0, 80)}`);
    continue;
  }
  if (!img[1].trim()) fail("README.md", `empty alt for ${img[2]}`);
  if (!["100%", "49%", LINK_WIDTH].includes(img[3])) fail("README.md", `unexpected width ${img[3]}`);
  for (const path of [dark, light, img[2]]) {
    try {
      await stat(new URL(path, ROOT));
    } catch {
      fail("README.md", `missing file ${path}`);
    }
  }
  const name = img[2].match(/cards\/(.+)-light\.svg/)?.[1] ?? "";
  const want = name.startsWith("link-") ? LINK_WIDTH : ["stats", "languages"].includes(name) || name.startsWith("project-") ? "49%" : "100%";
  if (img[3] !== want) fail("README.md", `${name} should be ${want}, is ${img[3]}`);
}
for (const m of readme.matchAll(/<a href="([^"]+)"><picture>[\s\S]*?cards\/((?:project|link)-[^"]+)-light\.svg/g))
  if (!m[1]) fail("README.md", `card ${m[2]} has no link`);
const linkedCards = [...readme.matchAll(/<a href="[^"]+"><picture>/g)].length;

if (problems.length) {
  console.error(`FAILED: ${problems.length} problem(s)\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(
  `OK: ${files.length} SVG cards valid (parsed and rasterised by librsvg), no scripts, hover or outside files, ` +
    `fonts embedded, loops 10-14 s, reduced-motion fallback; README has ${pictures.length} <picture> elements ` +
    `(${linkedCards} linked), all with alt text and existing light/dark files. PNGs in profile/.check/`,
);
