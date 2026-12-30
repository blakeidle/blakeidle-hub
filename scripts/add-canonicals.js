"use strict";

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const skipDirs = new Set([".git", "node_modules", "_site"]);
const HOST = "https://hub.blakeidle.com";

function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const child = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) walk(child, files);
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(".html")) files.push(child);
  }
}

function canonicalFor(file) {
  const rel = path.relative(root, file).replace(/\\/g, "/");
  if (rel === "404.html") return HOST + "/";
  if (rel === "index.html") return HOST + "/";
  if (rel.endsWith("/index.html")) return HOST + "/" + rel.slice(0, -"index.html".length);
  return HOST + "/" + rel;
}

const files = [];
walk(root, files);
files.sort();

let changed = 0;
for (const file of files) {
  const href = canonicalFor(file);
  const tag = '<link rel="canonical" href="' + href + '">';
  let html = fs.readFileSync(file, "utf8");
  if (/<link\s+rel=["']canonical["'][^>]*>/i.test(html)) {
    const next = html.replace(/<link\s+rel=["']canonical["'][^>]*>/i, tag);
    if (next !== html) {
      fs.writeFileSync(file, next);
      changed += 1;
    }
    continue;
  }
  if (/<meta\s+name=["']viewport["'][^>]*>/i.test(html)) {
    html = html.replace(/(<meta\s+name=["']viewport["'][^>]*>)/i, "$1\n" + tag);
  } else if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, function (m) {
      return m + "\n" + tag;
    });
  } else {
    throw new Error("No head/viewport in " + file);
  }
  fs.writeFileSync(file, html);
  changed += 1;
  console.log("canonical " + path.relative(root, file) + " -> " + href);
}

console.log("Updated canonicals on " + changed + " file(s).");
