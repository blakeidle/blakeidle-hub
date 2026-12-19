"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const root = fs.realpathSync(path.resolve(__dirname, "..", ".."));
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

function regexAllowed(text) {
  const trimmed = text.replace(/\s+$/g, "");
  if (!trimmed) return true;
  if (trimmed.endsWith("++") || trimmed.endsWith("--")) return false;
  const prev = trimmed[trimmed.length - 1];
  if ("([{=,:;!&|?~^*%<>+-".includes(prev)) return true;
  return /(?:^|[^.\w$])(?:return|case|throw|typeof|void|delete|new|in|of|await|yield|else|do)$/.test(
    trimmed
  );
}

function isInsideRoot(resolvedPath) {
  const relative = path.relative(root, resolvedPath);
  return (
    relative === "" ||
    (relative !== ".." &&
      !relative.startsWith(".." + path.sep) &&
      !path.isAbsolute(relative))
  );
}

function readRepoText(filePath) {
  const resolved = fs.realpathSync(path.resolve(filePath));
  if (!isInsideRoot(resolved)) {
    throw new Error("Refusing to read JavaScript outside the repository: " + filePath);
  }
  return { resolved: resolved, text: fs.readFileSync(resolved, "utf8") };
}

function skipQuoted(source, start, quote) {
  let i = start + 1;
  while (i < source.length) {
    if (source[i] === "\\") {
      i += 2;
      continue;
    }
    if (source[i] === quote) return i + 1;
    i += 1;
  }
  return source.length;
}

function skipRegex(source, start) {
  let i = start + 1;
  let inClass = false;
  while (i < source.length) {
    const current = source[i];
    if (current === "\\") {
      i += 2;
      continue;
    }
    if (current === "[") inClass = true;
    else if (current === "]" && inClass) inClass = false;
    else if (current === "/" && !inClass) {
      i += 1;
      while (i < source.length && /[a-z]/i.test(source[i])) i += 1;
      return i;
    } else if (current === "\n") {
      return i;
    }
    i += 1;
  }
  return source.length;
}

function stripCommentsStringsAndRegex(source) {
  let out = "";
  let i = 0;
  const stack = [{ type: "code", brace: 0 }];

  while (i < source.length) {
    const state = stack[stack.length - 1];
    const current = source[i];
    const next = source[i + 1];

    if (state.type === "template") {
      if (current === "\\") {
        i += 2;
        continue;
      }
      if (current === "`") {
        stack.pop();
        out += "``";
        i += 1;
        continue;
      }
      if (current === "$" && next === "{") {
        stack.push({ type: "code", brace: 1 });
        out += "{";
        i += 2;
        continue;
      }
      i += 1;
      continue;
    }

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
      i = Math.min(source.length, i + 2);
      out += " ";
      continue;
    }

    if (current === "'" || current === '"') {
      i = skipQuoted(source, i, current);
      out += current + current;
      continue;
    }

    if (current === "`") {
      stack.push({ type: "template" });
      i += 1;
      continue;
    }

    if (current === "/" && regexAllowed(out)) {
      i = skipRegex(source, i);
      out += "0";
      continue;
    }

    if (current === "{") {
      state.brace += 1;
      out += current;
      i += 1;
      continue;
    }

    if (current === "}") {
      if (
        state.brace === 1 &&
        stack.length > 1 &&
        stack[stack.length - 2].type === "template"
      ) {
        stack.pop();
        out += " ";
        i += 1;
        continue;
      }
      state.brace = Math.max(0, state.brace - 1);
      out += current;
      i += 1;
      continue;
    }

    out += current;
    i += 1;
  }

  return out;
}

function looksLikeEsm(file) {
  if (file.endsWith(".mjs")) return true;
  const text = stripCommentsStringsAndRegex(readRepoText(file).text);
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
      fs.copyFileSync(readRepoText(file).resolved, tmpFile);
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
