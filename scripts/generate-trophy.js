import { mkdir, writeFile } from "node:fs/promises";

const username = "yh192168";
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("GITHUB_TOKEN is missing");

async function github(path) {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      "Accept": "application/vnd.github+json",
      "Authorization": `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "YH192-profile-trophy-generator"
    }
  });
  if (!response.ok) {
    throw new Error(`GitHub API ${response.status} for ${path}: ${await response.text()}`);
  }
  return response.json();
}

const user = await github(`/users/${username}`);
const repos = await github(`/users/${username}/repos?per_page=100&type=owner`);
const owned = repos.filter(repo => !repo.fork);
const stars = owned.reduce((sum, repo) => sum + repo.stargazers_count, 0);
const forks = owned.reduce((sum, repo) => sum + repo.forks_count, 0);
const languages = new Set(owned.map(repo => repo.language).filter(Boolean)).size;

const trophies = [
  { icon: "★", title: "STARS", value: stars, rank: stars >= 100 ? "S" : stars >= 25 ? "A" : stars >= 5 ? "B" : "C" },
  { icon: "●", title: "FOLLOWERS", value: user.followers, rank: user.followers >= 100 ? "S" : user.followers >= 25 ? "A" : user.followers >= 5 ? "B" : "C" },
  { icon: "▣", title: "REPOSITORIES", value: user.public_repos, rank: user.public_repos >= 50 ? "S" : user.public_repos >= 20 ? "A" : user.public_repos >= 5 ? "B" : "C" },
  { icon: "⑂", title: "FORKS", value: forks, rank: forks >= 50 ? "S" : forks >= 10 ? "A" : forks >= 1 ? "B" : "C" },
  { icon: "⌘", title: "LANGUAGES", value: languages, rank: languages >= 8 ? "S" : languages >= 5 ? "A" : languages >= 2 ? "B" : "C" },
  { icon: "◈", title: "PUBLIC GISTS", value: user.public_gists, rank: user.public_gists >= 20 ? "S" : user.public_gists >= 5 ? "A" : user.public_gists >= 1 ? "B" : "C" }
];

const esc = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const cards = trophies.map((t, i) => {
  const x = 12 + (i % 3) * 216;
  const y = 12 + Math.floor(i / 3) * 126;
  return `
  <g transform="translate(${x} ${y})">
    <rect width="204" height="112" rx="13" fill="#20243a" stroke="#39415f"/>
    <text x="17" y="29" fill="#70a5fd" font-size="20">${esc(t.icon)}</text>
    <text x="47" y="28" fill="#a9b1d6" font-size="10" font-weight="700" letter-spacing="1.2">${esc(t.title)}</text>
    <text x="17" y="70" fill="#ffffff" font-size="27" font-weight="700">${esc(t.value)}</text>
    <rect x="148" y="76" width="39" height="23" rx="7" fill="#312e59" stroke="#7b2ff7"/>
    <text x="167.5" y="92" text-anchor="middle" fill="#c4b5fd" font-size="12" font-weight="700">${esc(t.rank)}</text>
  </g>`;
}).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="660" height="260" viewBox="0 0 660 260" role="img" aria-labelledby="title desc">
<title id="title">YH192 GitHub Trophies</title>
<desc id="desc">Locally generated GitHub achievement cards for ${esc(username)}.</desc>
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#111827"/><stop offset="1" stop-color="#17132d"/></linearGradient></defs>
<rect width="660" height="260" rx="18" fill="url(#bg)"/>
<text x="330" y="251" text-anchor="middle" fill="#7f8bb8" font-size="9">YH192-STUDIO · GENERATED FROM GITHUB PUBLIC PROFILE DATA</text>
${cards}
</svg>`;
await mkdir("profile", { recursive: true });
await writeFile("profile/trophy.svg", svg, "utf8");
console.log(`Generated trophy.svg for ${username}: ${trophies.map(t => t.title + "=" + t.value).join(", ")}`);
