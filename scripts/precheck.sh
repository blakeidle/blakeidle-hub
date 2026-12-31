#!/usr/bin/env bash
# precheck.sh - local self-check that runs BEFORE anything is pushed to GitHub.
#
# Runs, on the working tree (tracked + untracked, not ignored files):
#   1. ci-scripts  the repo's own .github/scripts/*.js checks that CI runs
#   2. escape      HTML sinks fed dynamic values without an escaping helper
#   3. links       lychee --offline --root-dir . (internal links); online with --online
#   4. static      semgrep CE community rules if installed, else built-in grep rules
#   5. secrets     gitleaks if installed, else built-in regexes (+ CI check-secrets.js)
#   6. workflows   zizmor if installed
# Every external tool is optional: if missing, the script prints a free install
# hint and marks the check "skipped".
#
# Writes .precheck/manifest.json (tree hash, per-file sha256, tool versions, result).
# Exit 0 = pass, 1 = findings, 2 = usage or internal error.
#
# Usage: scripts/precheck.sh [--root DIR] [--online] [--manifest PATH] [--no-manifest] [--quiet]
# Env:   PRECHECK_ZIZMOR_BLOCK=0  make zizmor findings warn only (default: blocking,
#                                 since the workflows on this branch have no zizmor findings)
set -u
export PYTHONDONTWRITEBYTECODE=1

ROOT=""
ONLINE=0
MANIFEST=""
WRITE_MANIFEST=1
QUIET=0
while [ $# -gt 0 ]; do
  case "$1" in
    --root) ROOT="$2"; shift 2 ;;
    --online) ONLINE=1; shift ;;
    --manifest) MANIFEST="$2"; shift 2 ;;
    --no-manifest) WRITE_MANIFEST=0; shift ;;
    --quiet) QUIET=1; shift ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    *) echo "precheck: unknown option $1" >&2; exit 2 ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
if [ -z "$ROOT" ]; then
  ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
fi
ROOT="$(cd "$ROOT" && pwd)" || exit 2
cd "$ROOT" || exit 2
[ -n "$MANIFEST" ] || MANIFEST="$ROOT/.precheck/manifest.json"

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
RESULTS="$WORK/results.tsv"
: > "$RESULTS"
FAILED=0

say() { [ "$QUIET" = 1 ] || printf '%s\n' "$*"; }
record() { printf '%s\t%s\t%s\t%s\n' "$1" "$2" "$3" "$4" >> "$RESULTS"; if [ "$2" = "fail" ]; then FAILED=1; fi; }
have() { command -v "$1" >/dev/null 2>&1; }

say "precheck: root $ROOT"

# ---------------------------------------------------------------- file list
FILES="$WORK/files.txt"
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  git ls-files -co --exclude-standard -z | tr '\0' '\n' | LC_ALL=C sort -u > "$FILES"
else
  find . -type f -not -path './.git/*' | sed 's|^\./||' | LC_ALL=C sort > "$FILES"
fi
grep -v -E '^\.precheck/(manifest|ci-manifest)\.json$|(^|/)__pycache__/|\.pyc$' "$FILES" | while IFS= read -r f; do [ -f "$f" ] && printf '%s\n' "$f"; done > "$WORK/files2.txt"
cat "$WORK/files2.txt" > "$FILES"

# ---------------------------------------------------- 1. repo CI scripts
CI_SCRIPTS="run-existing-tests check-js-syntax check-cname check-html-links check-canonicals check-redirects check-secrets"
if have node && [ -d .github/scripts ]; then
  ci_fail=0; ci_ran=0
  for s in $CI_SCRIPTS; do
    if [ -f ".github/scripts/$s.js" ]; then
      ci_ran=$((ci_ran+1))
      if node ".github/scripts/$s.js" > "$WORK/ci-$s.log" 2>&1; then
        say "  ok    ci:$s"
      else
        ci_fail=$((ci_fail+1)); say "  FAIL  ci:$s"; sed 's/^/        /' "$WORK/ci-$s.log" | head -20 | while IFS= read -r l; do say "$l"; done
      fi
    fi
  done
  for t in tests/check-*.js; do
    [ -f "$t" ] || continue
    grep -q "${t##*/}" .github/scripts/run-existing-tests.js 2>/dev/null && continue
    ci_ran=$((ci_ran+1))
    if node "$t" > "$WORK/t.log" 2>&1; then say "  ok    ci:$t"; else ci_fail=$((ci_fail+1)); say "  FAIL  ci:$t"; sed 's/^/        /' "$WORK/t.log" | head -20 | while IFS= read -r l; do say "$l"; done; fi
  done
  if [ "$ci_ran" = 0 ]; then record ci-scripts skipped 0 none
  elif [ "$ci_fail" = 0 ]; then record ci-scripts pass 0 "node $(node --version)"
  else record ci-scripts fail "$ci_fail" "node $(node --version)"; fi
else
  say "  skip  ci-scripts (node or .github/scripts missing)"; record ci-scripts skipped 0 none
fi

# ---------------------------------------------------- 2. HTML escaping
if have python3; then
  python3 "$SCRIPT_DIR/precheck/escape_check.py" "$ROOT" "$ROOT/.precheck/escape-allowlist.txt" > "$WORK/escape.json" 2> "$WORK/escape.err"
  rc=$?
  n=$(python3 -c 'import json,sys
n=0
for l in open(sys.argv[1]):
    d=json.loads(l)
    if d.get("summary"): n=d["unreviewed"]
print(n)' "$WORK/escape.json" 2>/dev/null || echo 0)
  if [ "$rc" = 0 ]; then say "  ok    escape (0 unreviewed)"; record escape pass 0 "escape_check.py"
  elif [ "$rc" = 1 ]; then
    say "  FAIL  escape ($n unreviewed sink(s) with unescaped dynamic data)"
    python3 -c 'import json,sys
for l in open(sys.argv[1]):
    d=json.loads(l)
    if not d.get("summary"): print("        %s:%s %s  unescaped: %s" % (d["path"], d["line"], d["sink"], ", ".join(d["unescaped"])))' "$WORK/escape.json" | while IFS= read -r l; do say "$l"; done
    record escape fail "$n" "escape_check.py"
  else say "  ERROR escape checker"; cat "$WORK/escape.err" >&2; record escape fail 1 "escape_check.py"; fi
else
  say "  skip  escape (python3 missing; install free from https://www.python.org/downloads/)"; record escape skipped 0 none
fi

# ---------------------------------------------------- 3. links
if have lychee; then
  if [ "$ONLINE" = 1 ]; then MODE=""; MODE_NAME="online"; else MODE="--offline"; MODE_NAME="offline"; fi
  INPUTS=()
  grep -q -E '\.html$' "$FILES" && INPUTS+=('./**/*.html')
  grep -q -E '\.md$' "$FILES" && INPUTS+=('./**/*.md')
  if [ "${#INPUTS[@]}" = 0 ]; then
    say "  ok    links (no html/md files)"; record links pass 0 "lychee $(lychee --version | awk '{print $2}') $MODE_NAME"
  else
    lychee $MODE --no-progress --root-dir . --exclude-path node_modules --exclude-path _site --exclude-path .git \
      --exclude-path tests/precheck/fixtures \
      --accept 200,204,206,301,302,303,307,308,401,403,429 "${INPUTS[@]}" > "$WORK/lychee.log" 2>&1
    rc=$?
    if [ "$rc" = 0 ]; then say "  ok    links (lychee $MODE_NAME)"; record links pass 0 "lychee $(lychee --version | awk '{print $2}') $MODE_NAME"
    else say "  FAIL  links (lychee $MODE_NAME)"; grep -E '\[404\]|\[ERROR\]|Error|errors' "$WORK/lychee.log" | head -20 | sed 's/^/        /' | while IFS= read -r l; do say "$l"; done; record links fail 1 "lychee $(lychee --version | awk '{print $2}') $MODE_NAME"; fi
  fi
elif [ -f .github/scripts/check-html-links.js ] && have node; then
  say "  note  lychee not installed; using the repo's own check-html-links.js for internal links"
  say "        free install: https://github.com/lycheeverse/lychee/releases (or: cargo install lychee / brew install lychee)"
  if node .github/scripts/check-html-links.js > "$WORK/links.log" 2>&1; then record links pass 0 "check-html-links.js (lychee missing)"
  else say "  FAIL  links (check-html-links.js)"; sed 's/^/        /' "$WORK/links.log" | head -20 | while IFS= read -r l; do say "$l"; done; record links fail 1 "check-html-links.js (lychee missing)"; fi
elif have python3; then
  say "  note  lychee not installed; using the built-in internal-link check"
  say "        free install: https://github.com/lycheeverse/lychee/releases (or: cargo install lychee / brew install lychee)"
  python3 "$SCRIPT_DIR/precheck/links_internal.py" "$ROOT" > "$WORK/links.log" 2>&1
  if [ $? = 0 ]; then record links pass 0 "built-in internal links (lychee missing)"
  else say "  FAIL  links (built-in internal-link check)"; sed 's/^/        /' "$WORK/links.log" | head -20 | while IFS= read -r l; do say "$l"; done; record links fail 1 "built-in internal links (lychee missing)"; fi
else
  say "  skip  links (lychee and python3 missing). Free install: https://github.com/lycheeverse/lychee/releases"; record links skipped 0 none
fi
if [ "$ONLINE" = 1 ] && [ -f .github/scripts/check-external-links.js ] && have node; then
  if node .github/scripts/check-external-links.js > "$WORK/ext.log" 2>&1; then say "  ok    links:external"; record links-external pass 0 "check-external-links.js"
  else say "  FAIL  links:external"; record links-external fail 1 "check-external-links.js"; fi
fi

# ---------------------------------------------------- 4. static patterns (CodeQL-like)
USE_GREP=1
if have semgrep; then
  semgrep scan --config p/javascript --metrics=off --quiet --json -o "$WORK/semgrep.json" . > "$WORK/semgrep.log" 2>&1
  rc=$?
  if [ "$rc" -gt 1 ] || [ ! -s "$WORK/semgrep.json" ]; then
    say "  note  semgrep could not run its registry rules (offline?); using built-in grep rules"
  else
    USE_GREP=1   # built-in rules always run too (they catch eval/document.write that p/javascript does not)
    SG_STATUS=pass
    python3 - "$WORK/semgrep.json" "$ROOT/.precheck/static-baseline.txt" > "$WORK/semgrep.summary" <<'PYEOF'
import json, sys, os
d = json.load(open(sys.argv[1]))
base = set()
if os.path.exists(sys.argv[2]):
    for l in open(sys.argv[2]):
        l = l.strip()
        if l and not l.startswith("#"):
            base.add(l)
new = 0
for r in d.get("results", []):
    key = "%s %s" % (r["path"], r["check_id"].split(".")[-1])
    if key in base:
        continue
    new += 1
    print("        %s:%s %s (%s)" % (r["path"], r["start"]["line"], r["check_id"].split(".")[-1], r["extra"]["severity"]))
print("NEW=%d" % new)
PYEOF
    n=$(sed -n 's/^NEW=//p' "$WORK/semgrep.summary")
    SGV="semgrep $(semgrep --version 2>/dev/null | head -1)"
    if [ "$n" = 0 ]; then say "  ok    static (semgrep community rules, 0 new)"
    else say "  FAIL  static (semgrep: $n new finding(s))"; grep -v '^NEW=' "$WORK/semgrep.summary" | while IFS= read -r l; do say "$l"; done; SG_STATUS=fail; fi
    SG_NEW="$n"; SG_TOOL="$SGV"
  fi
else
  say "  note  semgrep not installed; using built-in grep rules. Free install: uv tool install semgrep  (or pipx install semgrep)"
fi
if [ "$USE_GREP" = 1 ]; then
  n=0
  : > "$WORK/grep.txt"
  while IFS= read -r f; do
    case "$f" in *.js|*.mjs|*.html) ;; *) continue ;; esac
    case "$f" in tests/precheck/*|scripts/precheck*) continue ;; esac
    grep -n -E '(^|[^A-Za-z0-9_.])eval[[:space:]]*\(|new[[:space:]]+Function[[:space:]]*\(|document\.writeln?[[:space:]]*\(|javascript:[[:space:]]*[A-Za-z_$]' "$f" 2>/dev/null | grep -v 'precheck-allow-static' | sed "s|^|$f:|" >> "$WORK/grep.txt"
  done < "$FILES"
  n=$(wc -l < "$WORK/grep.txt" | tr -d ' ')
  TOOL="built-in grep rules"; [ -n "${SG_TOOL:-}" ] && TOOL="$SG_TOOL + built-in grep rules"
  TOTAL=$((n + ${SG_NEW:-0}))
  if [ "$n" = 0 ] && [ "${SG_STATUS:-pass}" = pass ]; then say "  ok    static (built-in grep rules)"; record static pass 0 "$TOOL"
  else
    [ "$n" = 0 ] || { say "  FAIL  static (built-in grep rules: $n)"; sed 's/^/        /' "$WORK/grep.txt" | head -20 | while IFS= read -r l; do say "$l"; done; }
    record static fail "$TOTAL" "$TOOL"
  fi
fi

# ---------------------------------------------------- 5. secrets
if have gitleaks; then
  gitleaks dir . --no-banner --redact --exit-code 1 --config .precheck/gitleaks.toml > "$WORK/gitleaks.log" 2>&1
  rc=$?
  GLV="gitleaks $(gitleaks version 2>/dev/null)"
  if [ "$rc" = 0 ]; then say "  ok    secrets (gitleaks)"; record secrets pass 0 "$GLV"
  else say "  FAIL  secrets (gitleaks)"; grep -E 'RuleID|File:|leaks found' "$WORK/gitleaks.log" | sed 's/^/        /' | head -20 | while IFS= read -r l; do say "$l"; done; record secrets fail 1 "$GLV"; fi
else
  say "  note  gitleaks not installed; using built-in regexes. Free install: https://github.com/gitleaks/gitleaks/releases (or brew install gitleaks)"
  if have python3; then
    python3 - "$FILES" > "$WORK/secrets.txt" <<'PYEOF'
import re, sys
pats = [
  ("AWS access key", r"\bAKIA[0-9A-Z]{16}\b"),
  ("private key", r"-----BEGIN (?:RSA |OPENSSH |EC |DSA |ENCRYPTED )?PRIVATE KEY-----"),
  ("GitHub token", r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b"),
  ("GitHub fine-grained PAT", r"\bgithub_pat_[A-Za-z0-9_]{22,}\b"),
  ("Slack token", r"\bxox[baprs]-[A-Za-z0-9-]{10,}\b"),
  ("Stripe live key", r"\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b"),
  ("Google API key", r"\bAIza[0-9A-Za-z\-_]{35}\b"),
  ("OpenAI-style API key", r"\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}\b"),
  ("npm token", r"\bnpm_[A-Za-z0-9]{36}\b"),
]
n = 0
for f in open(sys.argv[1]).read().split("\n"):
    if not f or f.startswith("tests/precheck/fixtures/"):
        continue
    try:
        b = open(f, "rb").read()
    except OSError:
        continue
    if b"\0" in b[:8000]:
        continue
    t = b.decode("utf-8", "replace")
    for name, p in pats:
        for m in re.finditer(p, t):
            n += 1
            print("%s:%d %s" % (f, t[:m.start()].count("\n") + 1, name))
print("N=%d" % n)
PYEOF
    n=$(sed -n 's/^N=//p' "$WORK/secrets.txt")
    if [ "$n" = 0 ]; then say "  ok    secrets (built-in regexes)"; record secrets pass 0 "built-in regexes"
    else say "  FAIL  secrets (built-in regexes: $n)"; grep -v '^N=' "$WORK/secrets.txt" | sed 's/^/        /' | while IFS= read -r l; do say "$l"; done; record secrets fail "$n" "built-in regexes"; fi
  else
    record secrets skipped 0 none
  fi
fi

# ---------------------------------------------------- 6. workflows (zizmor)
if have zizmor && [ -d .github/workflows ]; then
  zizmor --offline --no-progress .github/workflows > "$WORK/zizmor.log" 2>&1
  rc=$?
  total=$(grep -o -E '^[0-9]+ finding' "$WORK/zizmor.log" | awk '{print $1}')
  [ -n "$total" ] || total=0
  ZV="zizmor $(zizmor --version | awk '{print $2}')"
  if [ "$rc" = 0 ]; then say "  ok    workflows (zizmor)"; record workflows pass 0 "$ZV"
  elif [ "${PRECHECK_ZIZMOR_BLOCK:-1}" = 0 ]; then say "  warn  workflows (zizmor: $total finding(s); warning only because PRECHECK_ZIZMOR_BLOCK=0)"; record workflows warn "$total" "$ZV"
  else say "  FAIL  workflows (zizmor: $total finding(s))"; grep -E '^(error|warning)\[' "$WORK/zizmor.log" | sort | uniq -c | sed 's/^/        /' | while IFS= read -r l; do say "$l"; done; record workflows fail "$total" "$ZV"; fi
elif [ ! -d .github/workflows ]; then
  record workflows skipped 0 "no workflows"
else
  say "  skip  workflows (zizmor not installed). Free install: https://github.com/zizmorcore/zizmor/releases (or pipx install zizmor / brew install zizmor)"
  record workflows skipped 0 none
fi

# ---------------------------------------------------- manifest
RESULT=pass; [ "$FAILED" = 0 ] || RESULT=fail
if [ "$WRITE_MANIFEST" = 1 ]; then
  TREE="none"
  if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    TMPIDX="$WORK/index"
    if [ -f "$(git rev-parse --git-path index)" ]; then cp "$(git rev-parse --git-path index)" "$TMPIDX"; fi
    GIT_INDEX_FILE="$TMPIDX" git add -A >/dev/null 2>&1
    GIT_INDEX_FILE="$TMPIDX" git rm -q -r --cached --ignore-unmatch .precheck/manifest.json .precheck/ci-manifest.json ':(glob)**/__pycache__/**' ':(glob)**/*.pyc' >/dev/null 2>&1
    TREE="$(GIT_INDEX_FILE="$TMPIDX" git write-tree 2>/dev/null || echo none)"
  fi
  mkdir -p "$(dirname "$MANIFEST")"
  python3 - "$FILES" "$RESULTS" "$MANIFEST" "$TREE" "$RESULT" "$ONLINE" <<'PYEOF'
import hashlib, json, sys
files, results, out, tree, result, online = sys.argv[1:7]
hashes = {}
for f in open(files).read().split("\n"):
    if not f:
        continue
    h = hashlib.sha256()
    with open(f, "rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    hashes[f] = h.hexdigest()
checks = {}
for line in open(results).read().splitlines():
    name, status, n, tool = line.split("\t")
    checks[name] = {"status": status, "findings": int(n), "tool": tool}
doc = {
    "schema": "precheck-manifest/1",
    "result": result,
    "tree_hash": tree,
    "online_links": online == "1",
    "checks": checks,
    "files": hashes,
}
with open(out, "w") as fh:
    json.dump(doc, fh, indent=2, sort_keys=True)
    fh.write("\n")
PYEOF
  say "precheck: manifest written to ${MANIFEST#$ROOT/} (tree $TREE)"
fi

if [ "$RESULT" = pass ]; then say "precheck: PASS"; exit 0; fi
say "precheck: FAIL (see findings above)"
exit 1
