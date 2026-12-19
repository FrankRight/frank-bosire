// Writes every pull request merged into AGNT5's public repositories to src/prs.json.
import { readFile, writeFile } from "node:fs/promises";

const file = new URL("../src/prs.json", import.meta.url);
const query = "author:FrankRight org:agnt5dev is:pr is:merged is:public";
const headers = { accept: "application/vnd.github+json", "user-agent": "pull-request-list" };
if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

const list = [];
for (let page = 1; ; page++) {
  const url = `https://api.github.com/search/issues?q=${encodeURIComponent(query)}&sort=created&order=asc&per_page=100&page=${page}`;
  const reply = await fetch(url, { headers });
  if (!reply.ok) throw new Error(`GitHub answered ${reply.status}`);
  const { items, total_count, incomplete_results } = await reply.json();
  if (incomplete_results) throw new Error("GitHub returned only part of the list");
  list.push(...items.map((item) => ({ repo: item.repository_url.split("/").pop(), number: item.number, title: item.title })));
  if (list.length >= total_count || !items.length) break;
}

const old = JSON.parse(await readFile(file, "utf8"));
if (list.length < old.length) throw new Error(`Found ${list.length}, fewer than the ${old.length} already listed. Nothing was changed.`);
const lines = list.map(({ repo, number, title }) => `  { "repo": ${JSON.stringify(repo)}, "number": ${number}, "title": ${JSON.stringify(title)} }`);
await writeFile(file, `[\n${lines.join(",\n")}\n]\n`);
console.log(`${list.length} merged pull requests, ${list.length - old.length} new`);
