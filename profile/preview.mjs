// Local preview: the README as GitHub lays it out, in light and dark side by side, at GitHub's
// README content width. Serves the repository read-only.
//
//   node profile/preview.mjs            then open http://localhost:4173
//   PORT=5000 node profile/preview.mjs

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const PORT = Number(process.env.PORT ?? 4173);
const TYPES = { ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".md": "text/plain; charset=utf-8" };

async function page() {
  const readme = await readFile(`${ROOT}README.md`, "utf8");
  const html = readme.split("<details>")[0].replace(/<!--[\s\S]*?-->/g, "");
  const mode = (m) =>
    html.replace(/<picture>[\s\S]*?<\/picture>/g, (block) => {
      const src = block.match(new RegExp(`prefers-color-scheme: ${m}\\)" srcset="([^"]+)"`))[1];
      const [, alt, , width] = block.match(/<img alt="([^"]*)" src="([^"]+)" width="([^"]+)">/);
      return `<img alt="${alt}" src="/${src}" width="${width}">`;
    });
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Profile README preview</title><link rel="icon" href="data:,">
<style>
  body { margin: 0; font: 14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f6f8fa; }
  header { position: sticky; top: 0; z-index: 2; display: flex; gap: 12px; align-items: center; padding: 10px 20px; background: #24292f; color: #fff; }
  header button { font: inherit; padding: 4px 12px; border-radius: 6px; border: 1px solid #57606a; background: #32383f; color: #fff; cursor: pointer; }
  header button[aria-pressed="true"] { background: #0969da; border-color: #0969da; }
  header label { margin-left: auto; }
  main { display: flex; gap: 24px; justify-content: center; padding: 24px; flex-wrap: wrap; }
  .gh { box-sizing: content-box; width: var(--w); padding: 24px; border-radius: 6px; }
  .gh.light { background: #ffffff; border: 1px solid #d0d7de; color: #1f2328; }
  .gh.dark { background: #0d1117; border: 1px solid #30363d; color: #e6edf3; }
  .gh h2 { margin: 0 0 12px; font-size: 12px; font-weight: 600; opacity: .7; }
  .gh p { margin: 0 0 16px; text-align: center; }
  .gh img { max-width: 100%; vertical-align: top; }
  .gh a { text-decoration: none; }
  .hidden { display: none; }
  @media (prefers-reduced-motion: reduce) { .note::after { content: " (your system asks for reduced motion: cards show their finished state)"; } }
</style></head>
<body>
<header>
  <strong>charan-reddy-dev / README.md</strong>
  <button data-show="both" aria-pressed="true">Both</button>
  <button data-show="light" aria-pressed="false">Light</button>
  <button data-show="dark" aria-pressed="false">Dark</button>
  <label>README width <select id="width"><option value="830" selected>830 px (GitHub profile)</option><option value="1012">1012 px (repository page)</option><option value="390">390 px (phone)</option></select></label>
</header>
<main style="--w: 830px">
  <section class="gh light"><h2 class="note">LIGHT · prefers-color-scheme: light</h2>${mode("light")}</section>
  <section class="gh dark"><h2 class="note">DARK · prefers-color-scheme: dark</h2>${mode("dark")}</section>
</main>
<script>
  const main = document.querySelector("main");
  document.querySelectorAll("[data-show]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-show]").forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
    document.querySelector(".gh.light").classList.toggle("hidden", b.dataset.show === "dark");
    document.querySelector(".gh.dark").classList.toggle("hidden", b.dataset.show === "light");
  }));
  document.getElementById("width").addEventListener("change", (e) => main.style.setProperty("--w", e.target.value + "px"));
</script>
</body></html>`;
}

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path === "/" || path === "/index.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      return res.end(await page());
    }
    const file = normalize(`${ROOT}${path}`);
    if (!file.startsWith(normalize(ROOT)) || file.includes(`${sep}node_modules${sep}`)) throw Object.assign(new Error(), { code: "ENOENT" });
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
    res.end(body);
  } catch (error) {
    res.writeHead(error.code === "ENOENT" || error.code === "EISDIR" ? 404 : 500, { "content-type": "text/plain" });
    res.end(error.code === "ENOENT" ? "not found" : "error");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`preview: http://localhost:${PORT}`));
