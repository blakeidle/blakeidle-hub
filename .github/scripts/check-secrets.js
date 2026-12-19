"use strict";

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "..");
const skipDirs = new Set([".git", "node_modules", "_site"]);
const skipExt = new Set([
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".ico",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".pdf",
  ".zip",
  ".gz",
  ".wasm",
]);

const patterns = [
  { name: "AWS access key", re: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: "private key", re: /-----BEGIN (?:RSA |OPENSSH |EC |DSA |ENCRYPTED )?PRIVATE KEY-----/g },
  { name: "GitHub token", re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b/g },
  { name: "GitHub fine-grained PAT", re: /\bgithub_pat_[A-Za-z0-9_]{22,}\b/g },
  { name: "Slack token", re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
  { name: "Slack webhook", re: /https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/_-]+/g },
  { name: "Stripe live key", re: /\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b/g },
  { name: "Google API key", re: /\bAIza[0-9A-Za-z\-_]{35}\b/g },
  { name: "OpenAI-style API key", re: /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}\b/g },
  { name: "npm token", re: /\bnpm_[A-Za-z0-9]{36}\b/g },
];

function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) {
        walk(path.join(dir, entry.name), files);
      }
      continue;
    }
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (skipExt.has(ext)) continue;
    files.push(path.join(dir, entry.name));
  }
}

function isProbablyBinary(buffer) {
  const sample = buffer.subarray(0, 8000);
  for (let i = 0; i < sample.length; i += 1) {
    if (sample[i] === 0) return true;
  }
  return false;
}

const files = [];
walk(root, files);
files.sort();

const findings = [];

for (const file of files) {
  const buffer = fs.readFileSync(file);
  if (isProbablyBinary(buffer)) continue;
  const text = buffer.toString("utf8");
  const rel = path.relative(root, file);
  for (const pattern of patterns) {
    pattern.re.lastIndex = 0;
    let match;
    while ((match = pattern.re.exec(text))) {
      const line = text.slice(0, match.index).split(/\n/).length;
      findings.push(rel + ":" + line + " " + pattern.name);
    }
  }
}

if (findings.length) {
  findings.forEach(function (item) {
    console.error("FAIL possible secret " + item);
  });
  console.error(findings.length + " possible secret leak(s) found");
  process.exit(1);
}

console.log("Secret scan passed across " + files.length + " file(s).");
