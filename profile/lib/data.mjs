// Fetched GitHub data (profile/data/github.json, written by fetch.mjs) or, when there is none,
// clearly labelled sample data. Numbers are never invented for real cards: a card drawn from
// sample data carries a "Sample data" chip.

import { readFile } from "node:fs/promises";

const DATA_FILE = new URL("../data/github.json", import.meta.url);

function seeded(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
export { seeded };

const iso = (d) => d.toISOString().slice(0, 10);

function sampleData(config) {
  const rand = seeded(config.username);
  const days = [];
  const end = new Date();
  for (let i = 364; i >= 0; i--) {
    const d = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate() - i));
    const r = rand();
    days.push({ date: iso(d), count: r < 0.45 ? 0 : Math.floor(r * r * 12) });
  }
  return {
    sample: true,
    login: config.username,
    fetchedAt: null,
    totals: { commits: 420, pullRequests: 36, issues: 18, stars: 24, repos: 20, followers: 12 },
    calendar: { source: "sample", days },
    languages: [
      { name: "Python", size: 640 },
      { name: "TypeScript", size: 160 },
      { name: "Jupyter Notebook", size: 90 },
      { name: "Shell", size: 40 },
      { name: "Dockerfile", size: 30 },
      { name: "Other", size: 40 },
    ],
    repos: [],
  };
}

export async function loadData(config) {
  let raw;
  try {
    raw = JSON.parse(await readFile(DATA_FILE, "utf8"));
  } catch {
    return sampleData(config);
  }
  return { sample: false, ...raw };
}

/** Days arranged as GitHub draws them: one column per week (Sunday first), 7 rows. */
export function calendarWeeks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  if (!sorted.length) return [];
  const first = new Date(`${sorted[0].date}T00:00:00Z`).getUTCDay();
  const cells = [...Array(first).fill(null), ...sorted];
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/**
 * The profile graph's shading: 0 for no contributions, then levels 1-4 by quartile of the
 * account's own *active* days, so one very busy day does not wash every other day out.
 */
export function quartileLevels(days) {
  const active = days.map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
  if (!active.length) return () => 0;
  const q = (p) => active[Math.min(active.length - 1, Math.floor(p * active.length))];
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  return (count) => (!count ? 0 : count <= q1 ? 1 : count <= q2 ? 2 : count <= q3 ? 3 : 4);
}

export function streaks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let longest = { length: 0, start: null, end: null };
  let run = { length: 0, start: null, end: null };
  for (const d of sorted) {
    if (d.count > 0) {
      run = run.length ? { ...run, length: run.length + 1, end: d.date } : { length: 1, start: d.date, end: d.date };
      if (run.length > longest.length) longest = { ...run };
    } else run = { length: 0, start: null, end: null };
  }
  // Current streak: ending today, or yesterday if today has nothing yet (as GitHub counts it).
  let i = sorted.length - 1;
  if (i >= 0 && sorted[i].count === 0) i--;
  let current = { length: 0, start: null, end: null };
  if (i >= 0 && sorted[i].count > 0) {
    const end = sorted[i].date;
    let start = end;
    let length = 0;
    while (i >= 0 && sorted[i].count > 0) {
      start = sorted[i].date;
      length++;
      i--;
    }
    current = { length, start, end };
  }
  const total = sorted.reduce((s, d) => s + d.count, 0);
  return { total, longest, current };
}

/** Whole-percent shares that add up to exactly 100 (largest remainder), top `limit` + Other. */
export function languageShares(languages, limit = 6) {
  const sorted = [...languages].filter((l) => l.size > 0).sort((a, b) => b.size - a.size);
  const top = sorted.slice(0, limit);
  const rest = sorted.slice(limit).reduce((s, l) => s + l.size, 0);
  if (rest > 0) top.push({ name: "Other", size: rest });
  const total = top.reduce((s, l) => s + l.size, 0) || 1;
  const exact = top.map((l) => ({ ...l, exact: (l.size / total) * 100 }));
  exact.forEach((l) => (l.pct = Math.floor(l.exact)));
  let left = 100 - exact.reduce((s, l) => s + l.pct, 0);
  [...exact].sort((a, b) => b.exact - b.pct - (a.exact - a.pct)).forEach((l) => {
    if (left > 0) {
      l.pct++;
      left--;
    }
  });
  return exact.filter((l) => l.pct > 0);
}

export function formatDate(isoDate) {
  if (!isoDate) return "-";
  const d = new Date(`${isoDate}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
