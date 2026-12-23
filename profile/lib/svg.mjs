// SVG building blocks shared by every card: escaping, the looping animation timeline, the
// embedded JetBrains Mono subset and the card frame.
//
// GitHub shows README images through <img>, so a card may not run scripts, react to hover or load
// anything. Everything here is inline: CSS keyframes in a <style>, the font as base64.

import { readFile } from "node:fs/promises";
import subsetFont from "subset-font";

export const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const unesc = (s) =>
  s
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");

/** JetBrains Mono advances every glyph by 600/1000 em. */
export const textWidth = (text, size) => String(text).length * size * 0.6;

export function truncate(text, size, maxWidth) {
  const max = Math.floor(maxWidth / (size * 0.6));
  return text.length <= max ? text : `${text.slice(0, Math.max(1, max - 1)).trimEnd()}…`;
}

/** Greedy word wrap for a monospace font; the last line is truncated with an ellipsis. */
export function wrap(text, size, maxWidth, maxLines) {
  const max = Math.floor(maxWidth / (size * 0.6));
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (next.length <= max) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = truncate(`${kept[maxLines - 1]} ${lines[maxLines]}`, size, maxWidth);
    if (!kept[maxLines - 1].endsWith("…")) kept[maxLines - 1] = truncate(`${kept[maxLines - 1]}……`, size, maxWidth);
    return kept;
  }
  return lines;
}

export const n = (v) => Number(v.toFixed(2));

/**
 * One loop shared by every element of a card: build (elements appear at their own time, so the
 * build ripples across the card), hold the finished card, clear in the same order, build again.
 * Each element gets a class whose keyframes encode its appear time, so all elements stay in step
 * on every loop. Without animation (reduced motion, or a renderer that ignores CSS animation)
 * every element shows its finished state.
 */
export class Motion {
  constructor(period) {
    this.period = period;
    this.rules = new Map();
  }

  static KINDS = {
    pop: ["opacity:0;transform:scale(.25)", "opacity:1;transform:none"],
    drop: ["opacity:0;transform:translateY(-38px)", "opacity:1;transform:none"],
    flip: ["opacity:0;transform:scaleX(0)", "opacity:1;transform:none"],
    fade: ["opacity:0", "opacity:1"],
    rise: ["opacity:0;transform:translateY(10px)", "opacity:1;transform:none"],
    growY: ["transform:scaleY(0)", "transform:none"],
    growX: ["transform:scaleX(0)", "transform:none"],
  };

  static PREFIX = { pop: "p", drop: "d", flip: "fl", fade: "fa", rise: "r", growY: "gy", growX: "gx" };

  /** Class for an element of `kind` that appears at fraction `at` of the loop (0 to 0.8). */
  cls(kind, at, dur = 0.03) {
    const a = Math.round(Math.min(Math.max(at, 0), 0.8) * 400);
    const d = Math.round(dur * 400);
    const key = `${Motion.PREFIX[kind]}${a}_${d}`;
    if (!this.rules.has(key)) {
      const [from, to] = Motion.KINDS[kind];
      const start = a / 4;
      const end = Math.min(start + d / 4, 86);
      // Clear in the same order as the build, finishing before the loop restarts.
      const hide = n(88 + (6 * a) / 320);
      const gone = n(Math.min(hide + 2.5, 99.5));
      this.rules.set(
        key,
        `@keyframes ${key}{0%,${n(start)}%{${from}}${n(end)}%,${hide}%{${to}}${gone}%,100%{${from}}}` +
          `.${key}{animation:${key} ${this.period}s cubic-bezier(.2,.75,.25,1) infinite}`,
      );
    }
    const origin = kind === "growY" ? " oy" : kind === "growX" ? " ox" : "";
    return `m${origin} ${key}`;
  }

  /** A one-off keyframe rule (e.g. the light sweeping across the name). */
  custom(name, keyframes, extra = "") {
    this.rules.set(name, `@keyframes ${name}{${keyframes}}.${name}{animation:${name} ${this.period}s linear infinite${extra}}`);
    return name;
  }

  css() {
    return (
      ".m{transform-box:fill-box;transform-origin:center}.oy{transform-origin:50% 0}.ox{transform-origin:0 50%}" +
      [...this.rules.values()].join("") +
      "@media (prefers-reduced-motion:reduce){.m,.fx{animation:none!important}}"
    );
  }
}

const FONT_DIR = new URL("../../node_modules/@fontsource/jetbrains-mono/files/", import.meta.url);
const fontFiles = new Map();
const fontFile = (weight) => {
  if (!fontFiles.has(weight)) fontFiles.set(weight, readFile(new URL(`jetbrains-mono-latin-${weight}-normal.woff2`, FONT_DIR)));
  return fontFiles.get(weight);
};

/** Every character drawn as text in `markup` (text nodes only). */
export function usedChars(markup) {
  const chars = new Set();
  for (const match of markup.matchAll(/<(text|tspan)\b[^>]*>([^<]*)</g)) for (const c of unesc(match[2])) chars.add(c);
  return [...chars].sort().join("");
}

async function fontFaces(markup) {
  const chars = usedChars(markup);
  if (!chars.trim()) return "";
  const faces = [];
  for (const weight of [400, 700]) {
    if (weight === 700 && !/class="[^"]*\bb\b/.test(markup)) continue;
    const subset = await subsetFont(await fontFile(weight), chars, { targetFormat: "woff2" });
    faces.push(
      `@font-face{font-family:"JBM";font-weight:${weight};src:url(data:font/woff2;base64,${subset.toString("base64")}) format("woff2")}`,
    );
  }
  return faces.join("");
}

/** A small "Sample data" chip in the top-right corner of cards drawn without fetched data. */
function sampleChip(w, theme) {
  const label = "Sample data";
  const cw = textWidth(label, 12) + 20;
  return (
    `<g><rect x="${n(w - cw - 18)}" y="16" width="${n(cw)}" height="24" rx="5" fill="${theme.sq[1]}"/>` +
    `<text class="t" x="${n(w - cw / 2 - 18)}" y="32.5" font-size="12" text-anchor="middle" fill="${theme.text}">${label}</text></g>`
  );
}

/** The finished SVG document for one card in one theme. */
export async function svgDoc({ w, h, theme, title, desc, body, motion, sample = false, defs = "" }) {
  const content =
    `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="14" fill="${theme.card}" stroke="${theme.border}"/>` +
    body +
    (sample ? sampleChip(w, theme) : "");
  const fonts = await fontFaces(content);
  const style =
    fonts +
    `.t{font-family:"JBM",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}.b{font-weight:700}` +
    (motion ? motion.css() : "");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc">` +
    `<title id="title">${esc(title)}</title><desc id="desc">${esc(desc)}</desc>` +
    `<style>${style}</style>` +
    (defs ? `<defs>${defs}</defs>` : "") +
    content +
    `</svg>\n`
  );
}

/** A square bullet, the card's section label and a muted command beside it. */
export function heading(theme, x, y, label, command, motion) {
  const cls = motion ? ` class="${motion.cls("fade", 0)}"` : "";
  return (
    `<g${cls}><rect x="${x}" y="${y - 11}" width="11" height="11" rx="2" fill="${theme.accent}"/>` +
    `<text class="t b" x="${x + 22}" y="${y}" font-size="17" fill="${theme.text}">${esc(label)}</text>` +
    (command
      ? `<text class="t" x="${n(x + 22 + textWidth(label, 17) + 16)}" y="${y}" font-size="15" fill="${theme.muted}">${esc(command)}</text>`
      : "") +
    `</g>`
  );
}
