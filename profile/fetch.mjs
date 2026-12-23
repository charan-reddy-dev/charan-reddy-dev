// Reads public GitHub data for the profile cards and saves it to profile/data/github.json.
//
//   GITHUB_TOKEN=... node profile/fetch.mjs
//
// Without a token it prints a message and exits successfully, so render.mjs falls back to
// labelled sample data. Only public data is read; nothing is written to GitHub.

import { mkdir, readFile, writeFile } from "node:fs/promises";

const config = JSON.parse(await readFile(new URL("config.json", import.meta.url), "utf8"));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log("fetch: GITHUB_TOKEN is not set; skipping. render.mjs will draw labelled sample data.");
  process.exit(0);
}

const login = config.username;
const headers = {
  Authorization: `bearer ${token}`,
  "User-Agent": `${login}-profile-cards`,
  Accept: "application/vnd.github+json",
};

async function graphql(query, variables) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (!res.ok || body.errors) throw new Error(`GraphQL ${res.status}: ${JSON.stringify(body.errors ?? body).slice(0, 400)}`);
  return body.data;
}

async function rest(path) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`https://api.github.com${path}`, { headers });
    const limited = res.status === 429 || (res.status === 403 && (res.headers.get("x-ratelimit-remaining") === "0" || res.headers.has("retry-after")));
    if (limited) {
      const wait = Number(res.headers.get("retry-after") ?? 20);
      console.log(`fetch: rate limited on ${path.split("?")[0]}, waiting ${wait}s`);
      await new Promise((r) => setTimeout(r, wait * 1000));
      continue;
    }
    if (!res.ok) throw new Error(`GET ${path} -> ${res.status} ${await res.text()}`);
    return res.json();
  }
  throw new Error(`GET ${path}: still rate limited`);
}

const now = new Date();
const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59));
// Like the profile graph: from the Sunday of the week that began a year ago, through today.
const from = new Date(to);
from.setUTCDate(from.getUTCDate() - 365);
from.setUTCDate(from.getUTCDate() - from.getUTCDay());
from.setUTCHours(0, 0, 0, 0);
const day = (d) => d.toISOString().slice(0, 10);

const PROFILE_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!, $cursor: String) {
  user(login: $login) {
    login name createdAt
    followers { totalCount }
    pullRequests { totalCount }
    issues { totalCount }
    contributionsCollection(from: $from, to: $to) {
      contributionYears
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
    }
    repositories(first: 100, after: $cursor, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        name url description stargazerCount isArchived createdAt
        primaryLanguage { name }
        repositoryTopics(first: 10) { nodes { topic { name } } }
        languages(first: 20, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } }
      }
    }
  }
}`;

const YEAR_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) { contributionsCollection(from: $from, to: $to) { totalCommitContributions } }
}`;

// Profile, calendar and every public repository (paged).
let cursor = null;
let user;
const repos = [];
do {
  const data = await graphql(PROFILE_QUERY, { login, from: from.toISOString(), to: to.toISOString(), cursor });
  user ??= data.user;
  repos.push(...data.user.repositories.nodes);
  cursor = data.user.repositories.pageInfo.hasNextPage ? data.user.repositories.pageInfo.endCursor : null;
} while (cursor);

const collection = user.contributionsCollection;
let days = collection.contributionCalendar.weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount }));
let calendarSource = "graphql";

// All-time commit contributions, one collection per year.
let commitContributions = 0;
for (const year of collection.contributionYears) {
  const data = await graphql(YEAR_QUERY, { login, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` });
  commitContributions += data.user.contributionsCollection.totalCommitContributions;
}

// Search counts public commits linked to the account, whatever the calendar reports.
const search = async (kind, query, dateOf) => {
  const dates = [];
  let total = 0;
  for (let page = 1; page <= 10; page++) {
    const result = await rest(`/search/${kind}?q=${encodeURIComponent(query)}&per_page=100&page=${page}`);
    total = result.total_count;
    dates.push(...result.items.map(dateOf));
    if (result.items.length < 100) break;
  }
  return { total, dates };
};
const allCommits = await rest(`/search/commits?q=${encodeURIComponent(`author:${login}`)}&per_page=1`);

/**
 * Contributions in private repositories, as GitHub counts them in the owner's own graph: commits
 * on the default branch, repositories created, pull requests and issues opened. Only dates are
 * kept; no private repository name or content leaves this function. Needs a token of the account
 * itself that can read its private repositories (PROFILE_TOKEN in the workflow); the workflow's
 * built-in token cannot, and then nothing is added.
 */
async function privateContributions(fromDay, toDay) {
  let owned;
  try {
    const me = await rest("/user");
    if (me.login?.toLowerCase() !== login.toLowerCase()) return { available: false, dates: [] };
    owned = [];
    for (let page = 1; page <= 10; page++) {
      const batch = await rest(`/user/repos?visibility=private&affiliation=owner&per_page=100&page=${page}`);
      owned.push(...batch);
      if (batch.length < 100) break;
    }
  } catch {
    return { available: false, dates: [] };
  }
  const dates = [];
  for (const repo of owned) {
    if (repo.fork) continue;
    const created = repo.created_at.slice(0, 10);
    if (created >= fromDay && created <= toDay) dates.push(created);
    for (let page = 1; page <= 10; page++) {
      let batch;
      try {
        batch = await rest(
          `/repos/${repo.full_name}/commits?author=${login}&since=${fromDay}T00:00:00Z&until=${toDay}T23:59:59Z&per_page=100&page=${page}`,
        );
      } catch {
        break; // empty repositories answer 409
      }
      dates.push(...batch.map((c) => c.commit.author.date.slice(0, 10)));
      if (batch.length < 100) break;
    }
  }
  const items = await search("issues", `author:${login} is:private created:${fromDay}..${toDay}`, (i) => i.created_at.slice(0, 10));
  dates.push(...items.dates);
  return { available: true, dates };
}
let privateIncluded = false;

// The contribution calendar comes back empty when GitHub hides an account's activity from
// everyone but its owner (seen for this account in 2026: anonymous visitors and the API get 0,
// while the signed-in owner sees the real graph). Then the year is rebuilt from public data by
// GitHub's own rules for what counts: commits (author date), pull requests and issues opened
// (creation date), and repositories created. When the calendar is visible again it is used as is.
if (collection.contributionCalendar.totalContributions === 0 && allCommits.total_count > 0) {
  const range = `${day(from)}..${day(to)}`;
  const commits = await search("commits", `author:${login} author-date:${range}`, (i) => i.commit.author.date.slice(0, 10));
  const prs = await search("issues", `author:${login} type:pr created:${range}`, (i) => i.created_at.slice(0, 10));
  const issues = await search("issues", `author:${login} type:issue created:${range}`, (i) => i.created_at.slice(0, 10));
  const created = repos.map((r) => r.createdAt.slice(0, 10)).filter((d) => d >= day(from) && d <= day(to));
  const counts = new Map();
  for (const d of [...commits.dates, ...prs.dates, ...issues.dates, ...created]) counts.set(d, (counts.get(d) ?? 0) + 1);
  const hidden = await privateContributions(day(from), day(to));
  for (const d of hidden.dates) counts.set(d, (counts.get(d) ?? 0) + 1);
  days = [];
  for (let d = new Date(from); d <= to; d.setUTCDate(d.getUTCDate() + 1)) days.push({ date: day(d), count: counts.get(day(d)) ?? 0 });
  calendarSource = "search";
  privateIncluded = hidden.available;
  console.log(
    `fetch: contribution calendar is hidden (0); rebuilt from public data: ${commits.dates.length} commits, ` +
      `${prs.dates.length} PRs, ${issues.dates.length} issues, ${created.length} repositories created in the last year` +
      (hidden.available
        ? `; plus ${hidden.dates.length} private contributions (counts only)`
        : "; private contributions not readable with this token (set PROFILE_TOKEN to include them)"),
  );
}

const languageSizes = new Map();
for (const repo of repos)
  for (const edge of repo.languages.edges) {
    const prev = languageSizes.get(edge.node.name) ?? { name: edge.node.name, color: edge.node.color, size: 0 };
    prev.size += edge.size;
    languageSizes.set(edge.node.name, prev);
  }

const out = {
  fetchedAt: new Date().toISOString(),
  login: user.login,
  profile: { name: user.name, createdAt: user.createdAt },
  totals: {
    commits: Math.max(commitContributions, allCommits.total_count),
    pullRequests: user.pullRequests.totalCount,
    issues: user.issues.totalCount,
    stars: repos.reduce((s, r) => s + r.stargazerCount, 0),
    repos: user.repositories.totalCount,
    followers: user.followers.totalCount,
  },
  calendar: { source: calendarSource, privateIncluded, from: day(from), to: day(to), days },
  languages: [...languageSizes.values()].sort((a, b) => b.size - a.size),
  repos: repos.map((r) => ({
    name: r.name,
    url: r.url,
    description: r.description,
    stars: r.stargazerCount,
    language: r.primaryLanguage?.name ?? null,
    topics: r.repositoryTopics.nodes.map((t) => t.topic.name),
    archived: r.isArchived,
  })),
};

await mkdir(new URL("data/", import.meta.url), { recursive: true });
await writeFile(new URL("data/github.json", import.meta.url), `${JSON.stringify(out, null, 2)}\n`);
const t = out.totals;
console.log(
  `fetch: saved profile/data/github.json: ${t.commits} commits, ${t.pullRequests} PRs, ${t.issues} issues, ${t.stars} stars, ` +
    `${t.repos} repos, ${days.reduce((s, d) => s + d.count, 0)} contributions in the last year (${calendarSource}), ${out.languages.length} languages`,
);
