"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.join(__dirname, "..", "..");

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    shell: false,
  });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status === null ? 1 : result.status);
  }
}

let ran = 0;

const flowTest = path.join(root, "tests", "check-flow.js");
if (fs.existsSync(flowTest)) {
  console.log("Running tests/check-flow.js");
  run(process.execPath, [flowTest]);
  ran += 1;
}

const wireTest = path.join(root, "tests", "check-wire.js");
if (fs.existsSync(wireTest)) {
  console.log("Running tests/check-wire.js");
  run(process.execPath, [wireTest]);
  ran += 1;
}

const iconsTest = path.join(root, "tests", "check-icons.js");
if (fs.existsSync(iconsTest)) {
  console.log("Running tests/check-icons.js");
  run(process.execPath, [iconsTest]);
  ran += 1;
}

const packageJsonPath = path.join(root, "package.json");
if (fs.existsSync(packageJsonPath)) {
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
  const testScript = pkg.scripts && pkg.scripts.test;
  const placeholder =
    typeof testScript === "string" &&
    /no test specified/i.test(testScript);
  if (typeof testScript === "string" && testScript.trim() && !placeholder) {
    console.log("Running package.json test script");
    run("npm", ["test"]);
    ran += 1;
  }
}

if (ran === 0) {
  console.log("No existing tests found; skipping.");
} else {
  console.log("Existing tests passed.");
}
