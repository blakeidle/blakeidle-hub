"use strict";

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const skipDirs = new Set([".git", "node_modules", "_site"]);

function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDirs.has(entry.name)) continue;
    const child = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(child, files);
    else if (entry.isFile() && (child.endsWith(".html") || child.endsWith(".css"))) files.push(child);
  }
}

const files = [];
walk(root, files);

const failures = [];
let iconCount = 0;

for (const file of files) {
  const rel = path.relative(root, file);
  const text = fs.readFileSync(file, "utf8");
  if (/font-awesome|cdnjs\.cloudflare\.com\/ajax\/libs\/font-awesome/i.test(text)) {
    failures.push(rel + " still loads Font Awesome");
  }
  if (/\bfa-(solid|regular|brands)\b/.test(text) || /<i class="fa-/.test(text)) {
    failures.push(rel + " still uses Font Awesome icon markup");
  }
  const icons = text.match(/<svg class="hub-icon"/g);
  if (icons) iconCount += icons.length;
  if (icons) {
    const unlabeled = text.match(/<svg class="hub-icon"[^>]*>/g) || [];
    unlabeled.forEach(function (tag) {
      if (!/aria-hidden="true"/.test(tag) && !/aria-label="/.test(tag)) {
        failures.push(rel + " has a hub icon without aria-hidden or aria-label");
      }
    });
  }
}

if (iconCount < 20) {
  failures.push("expected inline SVG hub icons, found " + iconCount);
}

if (failures.length) {
  failures.forEach(function (item) {
    console.error("FAIL " + item);
  });
  process.exit(1);
}

console.log("Inline SVG icons present (" + iconCount + ") and Font Awesome is gone.");
