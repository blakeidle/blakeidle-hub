"use strict";

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "..");
const cnamePath = path.join(root, "CNAME");

if (!fs.existsSync(cnamePath)) {
  console.log("No CNAME file present; skipping.");
  process.exit(0);
}

const value = fs.readFileSync(cnamePath, "utf8").trim();
if (!value) {
  console.error("FAIL CNAME exists but is empty");
  process.exit(1);
}

console.log("CNAME is present and non-empty: " + value);
