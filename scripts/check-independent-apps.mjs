import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateArt } from "../apps/cyber-shop/scripts/validate-art.mjs";
import { validateScenery } from "../apps/cyber-shop/scripts/validate-scenery.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "src/.vuepress/dist");
const errors = [];
const checked = new Set();
const apps = [
  { id: "estuary-lines", title: "湾区调度局", namespace: "estuary-lines:save:v1" },
  { id: "hex-mahjong", title: "海克斯麻将主持台", namespace: "hex-mahjong" },
  { id: "cyber-shop", title: "赛博杂货铺", namespace: "cyber-shop:save:v1" },
  { id: "color-sudoku", title: "涂色数独", namespace: "color-sudoku:save:v2" },
];
const check = (condition, message) => { if (!condition) errors.push(message); };

// Walk exact directory entries even on Windows, where existsSync alone ignores case.
function exactFile(relative) {
  const normalized = relative.replaceAll("\\", "/");
  if (normalized.startsWith("/") || normalized.split("/").some(part => part === "..")) return false;
  let cursor = dist;
  for (const part of normalized.split("/").filter(Boolean)) {
    if (!fs.existsSync(cursor) || !fs.statSync(cursor).isDirectory()) return false;
    if (!fs.readdirSync(cursor).includes(part)) return false;
    cursor = path.join(cursor, part);
  }
  return fs.existsSync(cursor) && fs.statSync(cursor).isFile();
}

function checkResource(url, from, appId) {
  if (/^(?:[a-z]+:|\/\/|#)/i.test(url)) return;
  const clean = decodeURIComponent(url.split(/[?#]/)[0]);
  if (!clean) return;
  const relative = clean.startsWith("/") ? clean.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(from), clean));
  check(relative.startsWith(`${appId}/`), `Application asset escaped its base: ${from} -> ${url}`);
  const exists = exactFile(relative);
  check(exists, `Missing asset or case mismatch: ${from} -> ${url}`);
  if (!exists || checked.has(relative)) return;
  checked.add(relative);
  if (relative.endsWith(".css")) {
    const css = fs.readFileSync(path.join(dist, relative), "utf8");
    for (const match of css.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/g)) checkResource(match[1], relative, appId);
  }
}

function readEntry(relative) {
  if (exactFile(relative)) return fs.readFileSync(path.join(dist, relative), "utf8");
  errors.push(`Missing site entry: ${relative}`);
  return "";
}

const home = readEntry("index.html");
const portfolio = readEntry("ai-portfolio/index.html");
check(home.includes('href="/ai-portfolio/"'), "Missing homepage link to the AI portfolio");
for (const app of apps) {
  const entry = `${app.id}/index.html`;
  if (!exactFile(entry)) { errors.push(`Missing application entry: ${entry}`); continue; }
  const html = fs.readFileSync(path.join(dist, entry), "utf8");
  check(html.includes(app.title), `Wrong application title: ${entry}`);
  check(!html.includes("/src/main.ts"), `Unbuilt source entry remains: ${entry}`);
  const resources = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)=["']([^"']+)["']/g)].map(match => match[1]);
  const scripts = resources.filter(url => /\.js(?:[?#]|$)/.test(url));
  check(scripts.length > 0, `No built JavaScript found: ${entry}`);
  for (const url of resources) checkResource(url, entry, app.id);
  const assetDir = path.join(dist, app.id, "assets");
  const bundles = fs.existsSync(assetDir) ? fs.readdirSync(assetDir).filter(file => file.endsWith(".js")).map(file => fs.readFileSync(path.join(assetDir, file), "utf8")).join("\n") : "";
  check(bundles.includes(app.namespace), `Save namespace missing from emitted ${app.id} JavaScript`);
  check(portfolio.includes(`href="/${app.id}/"`), `Missing AI portfolio link to ${app.id}`);
}

// The portfolio must ship the actual 16:9 screenshot, not a missing/renamed placeholder.
for (const id of ["color-sudoku", "estuary-lines"]) {
  const cover = `assets/ai-portfolio/${id}.webp`;
  check(exactFile(cover) && portfolio.includes('/' + cover), `Missing ${id} screenshot cover`);
  if (exactFile(cover)) {
    const bytes = fs.readFileSync(path.join(dist, cover));
    const source = fs.readFileSync(path.join(root, 'src/.vuepress/public', cover));
    const tag = bytes.toString('ascii', 12, 16);
    const size = tag === 'VP8 ' ? [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff]
      : tag === 'VP8X' ? [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)]
      : tag === 'VP8L' ? [1 + (bytes.readUInt32LE(21) & 0x3fff), 1 + ((bytes.readUInt32LE(21) >>> 14) & 0x3fff)] : [];
    check(bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP' && size[0] === 1200 && size[1] === 675 && bytes.equals(source), `Invalid or stale 1200×675 ${id} WebP`);
  }
}

const art = await validateArt({ distRoot: dist });
errors.push(...art.errors);
const scenery = validateScenery({ distRoot: dist });
errors.push(...scenery.errors);
console.log(JSON.stringify({ scenery }, null, 2));

console.log(JSON.stringify({ applications: apps.map(app => app.id), checkedResources: checked.size, art: { expected: art.expected, generated: art.generated, originalDrawn: art.originalDrawn, validatedFiles: art.validatedFiles, validatedDistFiles: art.validatedDistFiles, opaqueCutouts: art.opaqueCutouts }, errors }, null, 2));
assert.equal(errors.length, 0, "Independent application artifact checks failed");
