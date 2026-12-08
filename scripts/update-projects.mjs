// Keeps the project cards in profile.json in sync with the latest repositories.
// Runs in GitHub Actions right before the Expressive Profile renderer.
import { readFileSync, writeFileSync } from "node:fs";

const LIMIT = 4;
const repository = process.env.GITHUB_REPOSITORY ?? "Fokslk/Fokslk";
const [owner, profileRepo] = repository.split("/");
const token = process.env.GITHUB_TOKEN;

const headers = {
  "User-Agent": "expressive-profile",
  Accept: "application/vnd.github+json",
};
if (token) headers.Authorization = `Bearer ${token}`;

const response = await fetch(
  `https://api.github.com/users/${owner}/repos?per_page=100&type=owner&sort=pushed`,
  { headers },
);
if (!response.ok) throw new Error(`GitHub API ${response.status}: ${await response.text()}`);

const repos = await response.json();
const latest = repos
  .filter((repo) => !repo.fork && repo.name !== profileRepo)
  .sort((a, b) => (Date.parse(b.pushed_at ?? "") || 0) - (Date.parse(a.pushed_at ?? "") || 0))
  .slice(0, LIMIT)
  .map((repo) => repo.name);

if (!latest.length) {
  console.log("No public repositories found; keeping the current project list.");
  process.exit(0);
}

const profileUrl = new URL("../profile.json", import.meta.url);
const profile = JSON.parse(readFileSync(profileUrl, "utf8"));
profile.projects.repos = latest;
writeFileSync(profileUrl, JSON.stringify(profile, null, 2) + "\n");

console.log(`Project cards: ${latest.join(", ")}`);
