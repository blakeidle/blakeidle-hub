"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.join(__dirname, "..", "..");
const skipDirs = new Set([".git", "node_modules", "_site"]);
const ESM_HINT =
  /(?:^|[^.\w$])import(?:\s|\(|\.meta\b)|(?:^|[^.\w$])export(?:\s|\{|\*)/;

function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) {
        walk(path.join(dir, entry.name), files);
      }
      continue;
    }
    if (entry.isFile() && (entry.name.endsWith(".js") || entry.name.endsWith(".mjs"))) {
      files.push(path.join(dir, entry.name));
    }
  }
}

function nodeCheck(file) {
  return spawnSync(process.execPath, ["--check", file], {
    encoding: "utf8",
  });
}

function stripCommentsAndStrings(source) {
  let out = "";
  let i = 0;
  while (i < source.length) {
    const current = source[i];
    const next = source[i + 1];

    if (current === "/" && next === "/") {
      i += 2;
      while (i < source.length && source[i] !== "\n") i += 1;
      continue;
    }

    if (current === "/" && next === "*") {
      i += 2;
      while (i + 1 < source.length && !(source[i] === "*" && source[i + 1] === "/")) {
        i += 1;
      }
      i += 2;
      out += " ";
      continue;
    }

    if (current === "'" || current === '"' || current === "`") {
      const quote = current;
      i += 1;
      while (i < source.length) {
        if (source[i] === "\\") {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      out += quote + quote;
      continue;
    }

    out += current;
    i += 1;
  }
  return out;
}

function looksLikeEsm(file) {
  if (file.endsWith(".mjs")) return true;
  const text = stripCommentsAndStrings(fs.readFileSync(file, "utf8"));
  return ESM_HINT.test(text);
}

const files = [];
walk(root, files);
files.sort();

if (files.length === 0) {
  console.log("No .js or .mjs files found.");
  process.exit(0);
}

let failed = 0;
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pr-js-syntax-"));

try {
  for (const file of files) {
    const rel = path.relative(root, file);
    const result = nodeCheck(file);
    if (result.status !== 0) {
      failed += 1;
      process.stderr.write(result.stderr || result.stdout || "");
      console.error("FAIL syntax " + rel);
      continue;
    }

    // Node's --check treats ESM .js files as unchecked when the package is
    // not "type": "module". Re-check those files through a temporary .mjs copy.
    if (file.endsWith(".js") && looksLikeEsm(file)) {
      const tmpFile = path.join(tmpDir, rel.replace(/[\\/]/g, "__") + ".mjs");
      fs.copyFileSync(file, tmpFile);
      const esmResult = nodeCheck(tmpFile);
      if (esmResult.status !== 0) {
        failed += 1;
        process.stderr.write(esmResult.stderr || esmResult.stdout || "");
        console.error("FAIL syntax " + rel);
        continue;
      }
    }

    console.log("OK " + rel);
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

if (failed) {
  console.error(failed + " file(s) failed node --check");
  process.exit(1);
}

console.log("Checked " + files.length + " JavaScript file(s).");
