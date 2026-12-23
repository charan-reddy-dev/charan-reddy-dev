// Every card as { w, h, title, desc, body, motion, sample, defs } for one theme. render.mjs wraps
// each in svgDoc() twice (light and dark). Coordinates are in SVG pixels; full-width cards are
// 1280 wide, half-width cards 630.

import { createHash } from "node:crypto";
import { calendarWeeks, formatDate, languageShares, levelFor, seeded, streaks } from "./data.mjs";
import { icon } from "./icons.mjs";
import { pixelText } from "./pixelfont.mjs";
import { esc, heading, Motion, n, textWidth, truncate, wrap } from "./svg.mjs";

const rect = (x, y, w, h, rx, fill, cls = "", extra = "") =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${fill}"${cls ? ` class="${cls}"` : ""}${extra}/>`;
const text = (x, y, size, fill, content, { bold = false, anchor, cls = "" } = {}) =>
  `<text class="t${bold ? " b" : ""}${cls ? ` ${cls}` : ""}" x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}"${anchor ? ` text-anchor="${anchor}"` : ""}>${esc(content)}</text>`;
const fmt = (v) => Number(v).toLocaleString("en-US");

// 1. Header ------------------------------------------------------------------------------------

export function headerCard({ config, face }, theme) {
  const W = 1280;
  const H = 420;
  const motion = new Motion(14);
  const out = [];

  // Photo: 40x40 rounded squares, 7 shades flipped per theme so it always reads as a face.
  const pitch = 9;
  const [px0, py0] = [34, 30];
  const last = 2 * (face.size - 1);
  for (const c of face.cells) {
    const fill = c.level === null ? theme.empty : theme.name === "light" ? theme.ramp7[6 - c.level] : theme.ramp7[c.level];
    out.push(rect(px0 + c.x * pitch, py0 + c.y * pitch, 8, 8, 1.8, fill, motion.cls("pop", 0.01 + (0.17 * (c.x + c.y)) / last)));
  }

  // Name: a 5x7 pixel font on a grid that starts as a random contribution graph.
  const name = pixelText(config.header.name);
  const cols = name.columns + 4;
  const rows = 11;
  const area = 1250 - 430;
  const gp = Math.min(area / cols, 236 / rows);
  const cell = gp * 0.8;
  const gx0 = 430;
  const gy0 = 38;
  const rand = seeded(`${config.username}:${config.header.name}`);
  // A quiet graph (the two faintest levels) so the lit name stands out in both themes.
  const litFill = theme.name === "dark" ? theme.sq[4] : theme.sq[3];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const level = rand() < 0.64 ? 0 : 1;
      out.push(rect(gx0 + x * gp, gy0 + y * gp, cell, cell, 3, theme.sq[level], motion.cls("pop", 0.02 + (0.12 * (x + y)) / (cols + rows))));
    }
  const clip = [];
  for (const [x, y] of name.cells) {
    const [cx, cy] = [gx0 + (x + 2) * gp, gy0 + (y + 2) * gp];
    out.push(rect(cx, cy, cell, cell, 3, litFill, motion.cls("pop", 0.17 + (0.15 * x) / name.columns + 0.003 * y)));
    clip.push(rect(cx, cy, cell, cell, 3, "#000"));
  }
  const gridW = cols * gp;
  const sweepW = 180;
  const sweep = motion.custom(
    "sweep",
    `0%,36%{transform:translateX(0);opacity:0}37%{opacity:.85}52%{transform:translateX(${n(gridW + sweepW)}px);opacity:.85}53%,100%{transform:translateX(${n(gridW + sweepW)}px);opacity:0}`,
  );
  out.push(
    `<g clip-path="url(#nameclip)">${rect(gx0 - sweepW, gy0, sweepW, rows * gp, 0, "url(#sweepfill)", `fx ${sweep}`, ' opacity="0"')}</g>`,
  );
  const defs =
    `<clipPath id="nameclip">${clip.join("")}</clipPath>` +
    `<linearGradient id="sweepfill" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${theme.sweep}" stop-opacity="0"/>` +
    `<stop offset=".5" stop-color="${theme.sweep}" stop-opacity=".75"/><stop offset="1" stop-color="${theme.sweep}" stop-opacity="0"/></linearGradient>`;

  const ty = gy0 + rows * gp + 50;
  out.push(`<g class="${motion.cls("rise", 0.1)}">${text(gx0, ty, 26, theme.text, config.header.role, { bold: true })}</g>`);
  out.push(`<g class="${motion.cls("rise", 0.13)}">${text(gx0, ty + 33, 16, theme.muted, config.header.tagline)}</g>`);
  out.push(
    `<g class="${motion.cls("rise", 0.16)}">${rect(gx0, ty + 54, 11, 11, 2, theme.accent)}${text(gx0 + 20, ty + 64, 16, theme.muted, config.header.location)}</g>`,
  );

  return {
    w: W,
    h: H,
    motion,
    defs,
    body: out.join(""),
    title: `${config.header.name}: ${config.header.role}`,
    desc: `${config.photo.alt}. The name ${config.header.name} in a pixel font on a contribution-graph grid. ${config.header.role}. ${config.header.tagline}. ${config.header.location}.`,
  };
}

// 2. About: git log --graph ----------------------------------------------------------------------

export function aboutCard({ config }, theme) {
  const W = 1280;
  const items = config.about;
  const step = 46;
  const y0 = 104;
  const H = y0 + (items.length - 1) * step + 50;
  const motion = new Motion(12);
  const out = [heading(theme, 40, 52, "about", "git log --graph --oneline", motion)];
  const gx = 58;
  const yEnd = y0 + (items.length - 1) * step;
  out.push(rect(gx - 1.5, y0 - 6, 3, yEnd - y0 + 6, 1.5, theme.sq[2], motion.cls("growY", 0.03, 0.04 + 0.055 * items.length)));
  items.forEach((item, i) => {
    const y = y0 + i * step;
    const at = 0.04 + i * 0.055;
    const hash = createHash("sha1").update(item.message).digest("hex").slice(0, 7);
    const head = i === 0;
    out.push(
      `<g class="${motion.cls("pop", at)}">${rect(gx - 7, y - 12, 14, 14, 3, head ? theme.accent : theme.card, "", ` stroke="${theme.accent}" stroke-width="2.5"`)}</g>`,
    );
    let x = 84;
    const parts = [text(x, y, 16, theme.accent, hash, { bold: true })];
    x += textWidth(hash, 16) + 14;
    if (head) {
      const label = "(HEAD -> main)";
      parts.push(text(x, y, 16, theme.text, label, { bold: true }));
      x += textWidth(label, 16) + 12;
    }
    const dateW = textWidth(item.when, 15);
    parts.push(text(x, y, 16, theme.text, truncate(item.message, 16, W - 40 - dateW - 28 - x)));
    parts.push(text(W - 40, y, 15, theme.muted, item.when, { anchor: "end" }));
    out.push(`<g class="${motion.cls("rise", at + 0.012)}">${parts.join("")}</g>`);
  });
  return {
    w: W,
    h: H,
    motion,
    body: out.join(""),
    title: "About, as a git log",
    desc: items.map((i) => `${i.when}: ${i.message}`).join(". "),
  };
}

// 3. Experience: before -> after impact as bars of squares ---------------------------------------

function ratioLabel(before, after) {
  const ratio = before / after;
  if (ratio >= 3) return `${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}x faster`;
  return `-${Math.round((1 - after / before) * 100)}%`;
}

export function experienceCard({ config }, theme) {
  const W = 1280;
  const roles = config.experience;
  const motion = new Motion(12);
  const out = [heading(theme, 40, 52, "experience", "git show --stat internships", motion)];
  const colW = 580;
  const pitch = 15;
  const maxSq = 30;
  let maxY = 0;
  roles.forEach((role, ri) => {
    const x0 = 40 + ri * (colW + 40);
    let at = 0.05 + ri * 0.08;
    out.push(
      `<g class="${motion.cls("rise", at)}">${text(x0, 104, 22, theme.text, role.company, { bold: true })}` +
        `${text(x0 + colW, 104, 14, theme.muted, role.where, { anchor: "end" })}` +
        `${text(x0, 128, 14, theme.muted, truncate(role.role, 14, colW))}</g>`,
    );
    let y = 170;
    for (const item of role.impact) {
      at += 0.03;
      out.push(`<g class="${motion.cls("fade", at)}">${text(x0, y, 15, theme.text, truncate(item.label, 15, colW))}</g>`);
      if (item.before && item.after) {
        const after = Math.max(1, Math.round((maxSq * item.after.value) / item.before.value));
        for (let i = 0; i < maxSq; i++)
          out.push(rect(x0 + i * pitch, y + 12, 12, 12, 2.5, theme.sq[1], motion.cls("pop", at + 0.004 * i)));
        out.push(`<g class="${motion.cls("fade", at + 0.13)}">${text(x0 + maxSq * pitch + 10, y + 23, 14, theme.muted, item.before.text)}</g>`);
        for (let i = 0; i < after; i++)
          out.push(rect(x0 + i * pitch, y + 30, 12, 12, 2.5, theme.accent, motion.cls("pop", at + 0.14 + 0.004 * i)));
        out.push(
          `<g class="${motion.cls("fade", at + 0.16)}">${text(x0 + after * pitch + 10, y + 41, 14, theme.text, item.after.text, { bold: true })}` +
            `${text(x0 + colW, y, 15, theme.accent, ratioLabel(item.before.value, item.after.value), { bold: true, anchor: "end" })}</g>`,
        );
      } else if (item.saved) {
        const count = Math.min(item.saved.value, 2 * maxSq);
        for (let i = 0; i < count; i++) {
          const [cx, cy] = [i % maxSq, Math.floor(i / maxSq)];
          out.push(rect(x0 + cx * pitch, y + 12 + cy * 18, 12, 12, 2.5, theme.accent, motion.cls("pop", at + 0.003 * i)));
        }
        out.push(
          `<g class="${motion.cls("fade", at + 0.16)}">${text(x0 + colW, y, 15, theme.accent, item.saved.text, { bold: true, anchor: "end" })}` +
            `${text(x0 + maxSq * pitch + 10, y + 41, 13, theme.muted, "1 square = 1 hour")}</g>`,
        );
      }
      y += 82;
    }
    maxY = Math.max(maxY, y);
  });
  const H = maxY + 6;
  return {
    w: W,
    h: H,
    motion,
    body: out.join(""),
    title: "Experience and measured impact",
    desc: roles
      .map(
        (r) =>
          `${r.company}, ${r.role}: ` +
          r.impact
            .map((i) => (i.saved ? `${i.label}, ${i.saved.text}` : `${i.label} from ${i.before.text} to ${i.after.text}`))
            .join("; "),
      )
      .join(". "),
  };
}

// 4. Stack -----------------------------------------------------------------------------------------

export function stackCard({ config }, theme) {
  const W = 1280;
  const motion = new Motion(12);
  const items = config.stack.slice(0, 16);
  const [tw, th, gap, x0, y0] = [136, 118, 16, 40, 78];
  const rows = Math.ceil(items.length / 8);
  const H = y0 + rows * (th + gap) - gap + 34;
  const out = [heading(theme, 40, 52, "stack", "ls ~/tools | wc -l", motion)];
  out.push(text(W - 40, 52, 15, theme.muted, `${items.length} tools`, { anchor: "end" }));
  const tile = theme.empty;
  items.forEach((item, i) => {
    const [cx, cy] = [x0 + (i % 8) * (tw + gap), y0 + Math.floor(i / 8) * (th + gap)];
    out.push(
      `<g class="${motion.cls("flip", 0.03 + i * 0.022, 0.035)}">${rect(cx, cy, tw, th, 10, tile)}` +
        icon({ slug: item.icon, fallback: item.fallback }, cx + tw / 2 - 21, cy + 22, 42, tile, theme.text) +
        text(cx + tw / 2, cy + 96, 14, theme.text, truncate(item.name, 14, tw - 12), { anchor: "middle" }) +
        `</g>`,
    );
  });
  return {
    w: W,
    h: H,
    motion,
    body: out.join(""),
    title: "Tech stack",
    desc: `Tools: ${items.map((i) => i.name).join(", ")}.`,
  };
}

// 5. Stats: towers of blocks on a log scale ------------------------------------------------------

export function statsCard({ data }, theme) {
  const W = 630;
  const H = 360;
  const motion = new Motion(12);
  const t = data.totals;
  const metrics = [
    ["commits", t.commits],
    ["PRs", t.pullRequests],
    ["issues", t.issues],
    ["stars", t.stars],
    ["repos", t.repos],
  ];
  const max = Math.max(1, ...metrics.map(([, v]) => v));
  const out = [heading(theme, 32, 48, "stats", "git rev-list --count", motion)];
  const base = 296;
  metrics.forEach(([label, value], i) => {
    const cx = 32 + 56 + i * 113;
    const blocks = value > 0 ? Math.max(1, Math.round((10 * Math.log10(value + 1)) / Math.log10(max + 1))) : 0;
    for (let j = 0; j < blocks; j++) {
      const fill = theme.ramp7[Math.min(6, 2 + Math.round((j / 9) * 4))];
      out.push(
        `<g class="${motion.cls("drop", 0.04 + i * 0.06 + j * 0.012, 0.035)}">${rect(cx - 22, base - (j + 1) * 17, 44, 14, 3, fill)}</g>`,
      );
    }
    const top = base - blocks * 17;
    out.push(
      `<g class="${motion.cls("rise", 0.06 + i * 0.06 + blocks * 0.012)}">${text(cx, top - 12, 22, theme.text, fmt(value), { bold: true, anchor: "middle" })}</g>`,
    );
    out.push(text(cx, base + 26, 14, theme.muted, label, { anchor: "middle" }));
  });
  out.push(text(W - 32, H - 16, 12, theme.muted, "log scale · public data", { anchor: "end" }));
  return {
    w: W,
    h: H,
    motion,
    sample: data.sample,
    body: out.join(""),
    title: "GitHub stats",
    desc: `${metrics.map(([l, v]) => `${fmt(v)} ${l}`).join(", ")}${data.sample ? " (sample data)" : ""}.`,
  };
}

// 6. Languages: 10x10, one square per percent -----------------------------------------------------

export function languagesCard({ config, data }, theme) {
  const W = 630;
  const H = 360;
  const motion = new Motion(12);
  const excluded = new Set(config.languages?.exclude ?? []);
  const shares = languageShares(
    data.languages.filter((l) => !excluded.has(l.name)),
    6,
  );
  const colors = [6, 5, 4, 3, 2, 1, 0].map((i) => theme.ramp7[i]);
  const out = [heading(theme, 32, 48, "languages", "by bytes of code", motion)];
  const [gx, gy, pitch] = [32, 80, 25];
  let k = 0;
  shares.forEach((lang, li) => {
    for (let i = 0; i < lang.pct && k < 100; i++, k++) {
      const [x, y] = [k % 10, Math.floor(k / 10)];
      out.push(rect(gx + x * pitch, gy + y * pitch, 21, 21, 3.5, colors[li], motion.cls("pop", 0.03 + k * 0.0034)));
    }
  });
  shares.forEach((lang, li) => {
    const y = 100 + li * 34;
    out.push(
      `<g class="${motion.cls("rise", 0.05 + li * 0.05)}">${rect(320, y - 13, 16, 16, 3, colors[li])}` +
        text(346, y, 15, theme.text, truncate(lang.name, 15, 170)) +
        text(W - 32, y, 15, theme.text, `${lang.pct}%`, { bold: true, anchor: "end" }) +
        `</g>`,
    );
  });
  const shown = [...excluded].filter((name) => data.languages.some((l) => l.name === name));
  const note = shown.length ? `1 square = 1% · excl. ${shown.join(", ").replace("Jupyter Notebook", "notebooks")}` : "1 square = 1% · public repos";
  out.push(text(W - 32, H - 16, 12, theme.muted, note, { anchor: "end" }));
  return {
    w: W,
    h: H,
    motion,
    sample: data.sample,
    body: out.join(""),
    title: "Languages",
    desc: `${shares.map((l) => `${l.name} ${l.pct}%`).join(", ")} of code in public repositories${shown.length ? `, excluding ${shown.join(", ")}` : ""}${data.sample ? " (sample data)" : ""}.`,
  };
}

// 7. Streak: the year graph, then the longest streak lights up day by day ------------------------

export function streakCard({ data }, theme) {
  const W = 1280;
  const H = 300;
  const motion = new Motion(14);
  const days = data.calendar.days;
  const weeks = calendarWeeks(days);
  const s = streaks(days);
  const max = Math.max(0, ...days.map((d) => d.count));
  const out = [heading(theme, 40, 50, "contributions", "git log --since='1 year ago'", motion)];
  const [gx, gy, pitch, cell] = [40, 98, 17, 13];
  const pos = new Map();
  let lastMonth = -1;
  let lastLabelWeek = -10;
  weeks.forEach((week, wi) => {
    const firstDay = week.find(Boolean);
    if (firstDay) {
      const month = new Date(`${firstDay.date}T00:00:00Z`).getUTCMonth();
      if (month !== lastMonth) {
        // Like GitHub: no label for a month that starts too close to the previous label or the end.
        if (wi - lastLabelWeek >= 3 && wi < weeks.length - 2) {
          out.push(
            text(gx + wi * pitch, gy - 10, 12, theme.muted, new Date(Date.UTC(2000, month, 1)).toLocaleString("en-US", { month: "short", timeZone: "UTC" })),
          );
          lastLabelWeek = wi;
        }
        lastMonth = month;
      }
    }
    week.forEach((day, di) => {
      if (!day) return;
      const [x, y] = [gx + wi * pitch, gy + di * pitch];
      pos.set(day.date, [x, y]);
      out.push(rect(x, y, cell, cell, 2.5, theme.sq[levelFor(day.count, max)], motion.cls("pop", 0.02 + (0.2 * wi) / weeks.length + 0.002 * di)));
    });
  });
  if (s.longest.length) {
    let i = 0;
    for (let d = new Date(`${s.longest.start}T00:00:00Z`); i < s.longest.length; d.setUTCDate(d.getUTCDate() + 1), i++) {
      const p = pos.get(d.toISOString().slice(0, 10));
      if (!p) continue;
      out.push(
        rect(p[0] - 1, p[1] - 1, cell + 2, cell + 2, 3, theme.accent, motion.cls("pop", 0.3 + (0.22 * i) / Math.max(1, s.longest.length - 1), 0.02), ` stroke="${theme.text}" stroke-width="1.2"`),
      );
    }
  }
  const legendY = gy + 7 * pitch + 22;
  out.push(text(gx, legendY + 10, 12, theme.muted, "Less"));
  theme.sq.forEach((c, i) => out.push(rect(gx + 40 + i * 17, legendY, 12, 12, 2.5, c)));
  out.push(text(gx + 40 + 5 * 17 + 6, legendY + 10, 12, theme.muted, "More"));
  const source =
    data.calendar.source === "search"
      ? data.calendar.privateIncluded
        ? "public and private commits, PRs, issues and new repositories"
        : "counted from public commits, PRs, issues and new repositories"
      : data.calendar.source === "graphql"
        ? "GitHub contribution calendar, last 12 months"
        : "sample data";
  out.push(text(gx + 200, legendY + 10, 12, theme.muted, source));

  const px = 990;
  const range = (r) => (r.length ? `${formatDate(r.start)} - ${formatDate(r.end)}` : "no streak yet");
  const panel = [
    [fmt(s.total), "contributions, last 12 months", "rolling 365 days"],
    [`${s.current.length} day${s.current.length === 1 ? "" : "s"}`, "current streak", range(s.current)],
    [`${s.longest.length} day${s.longest.length === 1 ? "" : "s"}`, "longest streak", range(s.longest)],
  ];
  panel.forEach(([value, label, sub], i) => {
    const y = 96 + i * 66;
    out.push(
      `<g class="${motion.cls("rise", 0.1 + i * 0.06)}">${rect(px - 18, y - 20, 4, 52, 2, i === 2 ? theme.accent : theme.sq[2])}` +
        text(px, y, 24, theme.text, value, { bold: true }) +
        text(px, y + 19, 13, theme.muted, label) +
        text(px, y + 35, 12, theme.muted, truncate(sub, 12, W - 40 - px)) +
        `</g>`,
    );
  });
  return {
    w: W,
    h: H,
    motion,
    sample: data.sample,
    body: out.join(""),
    title: "Contribution streak",
    desc: `${fmt(s.total)} contributions in the last 12 months; current streak ${s.current.length} days; longest streak ${s.longest.length} days (${range(s.longest)}). Source: ${source}.`,
  };
}

// 8. Projects --------------------------------------------------------------------------------------

export function projectsHeadingCard({ config }, theme) {
  const W = 1280;
  const H = 96;
  const motion = new Motion(12);
  const out = [heading(theme, 40, 56, "projects", "ls ~/pinned", motion)];
  const count = config.projects.length;
  out.push(
    `<g class="${motion.cls("fade", 0.06)}">${text(W - 40, 56, 15, theme.muted, `${count} repositories · click a card to open it`, { anchor: "end" })}</g>`,
  );
  for (let i = 0; i < 18; i++)
    out.push(rect(420 + i * 19, 42, 14, 14, 2.5, theme.sq[1 + (i % 4)], motion.cls("pop", 0.04 + i * 0.012)));
  return { w: W, h: H, motion, body: out.join(""), title: "Pinned projects", desc: `${count} pinned repositories follow.` };
}

export function projectCard({ data }, theme, project) {
  const W = 630;
  const H = 240;
  const motion = new Motion(12);
  const out = [];
  for (let i = 0; i < 9; i++) {
    const [x, y] = [i % 3, Math.floor(i / 3)];
    out.push(rect(28 + x * 9, 28 + y * 9, 7, 7, 1.5, i === 4 ? theme.accent : theme.sq[2], motion.cls("pop", 0.02 + i * 0.008)));
  }
  out.push(`<g class="${motion.cls("rise", 0.08)}">${text(70, 50, 21, theme.text, truncate(project.name, 21, 470), { bold: true })}</g>`);
  const repo = data.sample ? null : data.repos?.find((r) => r.name === project.repo);
  if (repo) {
    out.push(
      `<g class="${motion.cls("fade", 0.12)}">${text(W - 28, 49, 13, theme.muted, `${fmt(repo.stars)} star${repo.stars === 1 ? "" : "s"}`, { anchor: "end" })}</g>`,
    );
  }
  wrap(project.description, 15, W - 56, 3).forEach((line, i) =>
    out.push(`<g class="${motion.cls("fade", 0.12 + i * 0.02)}">${text(28, 92 + i * 22, 15, theme.muted, line)}</g>`),
  );
  if (project.proof) {
    out.push(
      `<g class="${motion.cls("rise", 0.2)}">${rect(28, 158, 10, 10, 2, theme.accent)}${text(46, 167.5, 14, theme.accent, truncate(project.proof, 14, W - 74), { bold: true })}</g>`,
    );
  }
  let x = 28;
  out.push(
    `<g class="${motion.cls("pop", 0.24)}">${rect(x, 196, 12, 12, 2.5, theme.accent)}</g>${text(x + 20, 207, 14, theme.text, project.language)}`,
  );
  x += 20 + textWidth(project.language, 14) + 18;
  project.tags.slice(0, 3).forEach((tag, i) => {
    const w = textWidth(tag, 13) + 18;
    if (x + w > W - 28) return;
    out.push(
      `<g class="${motion.cls("pop", 0.27 + i * 0.03)}">${rect(x, 189, w, 26, 6, theme.sq[1])}${text(x + w / 2, 206, 13, theme.text, tag, { anchor: "middle" })}</g>`,
    );
    x += w + 8;
  });
  return {
    w: W,
    h: H,
    motion,
    body: out.join(""),
    title: `Project: ${project.name}`,
    desc: `${project.description} ${project.proof ?? ""} Language: ${project.language}. Tags: ${project.tags.join(", ")}.`,
  };
}

// 9. Links ---------------------------------------------------------------------------------------

export function linkCard({ config }, theme, link) {
  // Four buttons sit at 23% of the README; a fifth makes them narrower (19%) to keep one row.
  const compact = config.links.length > 4;
  const W = compact ? 240 : 300;
  const H = 96;
  const motion = new Motion(10);
  if (compact) {
    // Icon and label on top, the handle across the full width underneath (fits an email address).
    const out = [
      `<g class="${motion.cls("pop", 0.03)}">${icon({ slug: link.icon, fallback: link.fallback }, 18, 18, 26, theme.card, theme.text)}</g>`,
      `<g class="${motion.cls("rise", 0.07)}">${text(54, 38, 17, theme.text, link.label, { bold: true })}</g>`,
      `<g class="${motion.cls("fade", 0.1)}">${text(18, 74, 11.5, theme.muted, truncate(link.handle, 11.5, W - 30))}</g>`,
    ];
    [0, 1, 2].forEach((i) => out.push(rect(W - 44 + i * 9, 24, 6, 6, 1.2, theme.sq[2 + i], motion.cls("pop", 0.12 + i * 0.02))));
    return { w: W, h: H, motion, body: out.join(""), title: `${link.label}: ${link.handle}`, desc: `Link to ${link.label} (${link.handle}).` };
  }
  const iconSize = 36;
  const tx = 76;
  const out = [
    `<g class="${motion.cls("pop", 0.03)}">${icon({ slug: link.icon, fallback: link.fallback }, 24, (H - iconSize) / 2, iconSize, theme.card, theme.text)}</g>`,
    `<g class="${motion.cls("rise", 0.07)}">${text(tx, 44, 18, theme.text, link.label, { bold: true })}</g>`,
    `<g class="${motion.cls("fade", 0.1)}">${text(tx, 66, 13, theme.muted, truncate(link.handle, 13, W - tx - 40))}</g>`,
  ];
  [[0, 0], [1, 1], [0, 2]].forEach(([dx, dy], i) =>
    out.push(rect(W - 36 + dx * 7, 37 + dy * 7, 6, 6, 1.2, theme.accent, motion.cls("pop", 0.12 + i * 0.02))),
  );
  return { w: W, h: H, motion, body: out.join(""), title: `${link.label}: ${link.handle}`, desc: `Link to ${link.label} (${link.handle}).` };
}

// 10. Footer -------------------------------------------------------------------------------------

export function footerCard({ config, data }, theme) {
  const W = 1280;
  const H = 214;
  const motion = new Motion(10);
  const out = [];
  const prompt = `$ ${config.footer.command}`;
  [...prompt].forEach((ch, i) => {
    if (ch !== " ")
      out.push(`<g class="${motion.cls("fade", 0.02 + i * 0.008, 0.005)}">${text(40 + i * 10.8, 58, 18, i === 0 ? theme.accent : theme.text, ch, { bold: i === 0 })}</g>`);
  });
  const objects = 40;
  out.push(`<g class="${motion.cls("fade", 0.22)}">${text(40, 94, 15, theme.muted, `Enumerating objects: ${objects}, done.`)}</g>`);
  for (let i = 0; i < objects; i++) {
    out.push(rect(40 + i * 18, 112, 14, 14, 2.5, theme.empty));
    out.push(rect(40 + i * 18, 112, 14, 14, 2.5, theme.accent, motion.cls("pop", 0.25 + i * 0.006, 0.02)));
  }
  out.push(`<g class="${motion.cls("fade", 0.5)}">${text(40 + objects * 18 + 10, 124.5, 15, theme.muted, `100% (${objects}/${objects})`)}</g>`);
  out.push(`<g class="${motion.cls("rise", 0.53)}">${text(40, 170, 18, theme.accent, config.footer.done, { bold: true })}</g>`);
  // No date here: a stamp would change every day and turn the daily workflow into a commit bot.
  // The cards change (and get committed) only when the public data behind them changes.
  const stamp = data.sample
    ? "sample data · run the workflow to fetch real numbers"
    : "redrawn by GitHub Actions from public GitHub data";
  out.push(text(W - 40, 170, 13, theme.muted, stamp, { anchor: "end" }));
  return {
    w: W,
    h: H,
    motion,
    body: out.join(""),
    title: config.footer.done,
    desc: `${prompt}. ${config.footer.done}. ${stamp}.`,
  };
}
