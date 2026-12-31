#!/usr/bin/env python3
"""Compare the committed local manifest with the one CI just produced.

Usage: verify_manifest.py <committed .precheck/manifest.json> <ci manifest>

Compares (source vs execution):
  - result
  - tree_hash (working tree without the manifest files)
  - files (per-file sha256)
  - checks: status of each check that ran on both sides
Not compared: generated_at, head_commit, tool versions (reported as notes only).
A check skipped on one side and run on the other is reported as a note, unless
its status is "fail".
Exit 0 = match, 1 = drift, 2 = missing/invalid manifest.
"""
import json
import sys


def load(path):
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, ValueError) as exc:
        print("verify: cannot read %s: %s" % (path, exc))
        sys.exit(2)


def main(argv):
    if len(argv) != 2:
        print(__doc__)
        return 2
    local, ci = load(argv[0]), load(argv[1])
    drift, notes = [], []
    for key in ("schema", "result", "tree_hash"):
        if local.get(key) != ci.get(key):
            drift.append("%s: committed=%r ci=%r" % (key, local.get(key), ci.get(key)))
    lf, cf = local.get("files", {}), ci.get("files", {})
    for p in sorted(set(lf) | set(cf)):
        if p not in cf:
            drift.append("file only in committed manifest: %s" % p)
        elif p not in lf:
            drift.append("file only in CI manifest (not checked locally?): %s" % p)
        elif lf[p] != cf[p]:
            drift.append("file changed since local check: %s" % p)
    lc, cc = local.get("checks", {}), ci.get("checks", {})
    for name in sorted(set(lc) | set(cc)):
        a, b = lc.get(name), cc.get(name)
        if a is None or b is None:
            drift.append("check %s missing on %s side" % (name, "committed" if a is None else "CI"))
            continue
        if a.get("tool") != b.get("tool"):
            notes.append("check %s tool differs: local=%r ci=%r" % (name, a.get("tool"), b.get("tool")))
        if a.get("status") == b.get("status"):
            continue
        if "skipped" in (a.get("status"), b.get("status")) and "fail" not in (a.get("status"), b.get("status")):
            notes.append("check %s skipped on one side: local=%s ci=%s" % (name, a.get("status"), b.get("status")))
            continue
        drift.append("check %s: committed=%s ci=%s" % (name, a.get("status"), b.get("status")))
    if ci.get("result") != "pass":
        drift.append("CI re-run of precheck did not pass")
    for n in notes:
        print("note: " + n)
    if drift:
        print("verify: DRIFT between committed manifest and CI re-run")
        for d in drift:
            print("  - " + d)
        return 1
    print("verify: OK, committed manifest matches CI re-run (%d files, tree %s)" % (len(cf), cf and ci.get("tree_hash")))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
