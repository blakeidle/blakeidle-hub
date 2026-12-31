#!/usr/bin/env bash
# Tests for scripts/precheck.sh, hooks/pre-push and scripts/precheck/verify_manifest.py.
# Each test builds a throwaway git repo from tests/precheck/fixtures and runs the
# real script against it. Nothing here touches GitHub.
# Usage: bash tests/precheck/run-tests.sh
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
SRC="$(cd "$HERE/../.." && pwd)"
FIX="$HERE/fixtures"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
PASS=0; FAIL=0

ok()   { PASS=$((PASS+1)); echo "PASS  $1"; }
bad()  { FAIL=$((FAIL+1)); echo "FAIL  $1"; }
check() { # check <name> <condition-exit>
  if [ "$2" = 0 ]; then ok "$1"; else bad "$1"; fi
}

# make_repo <name> <fixture>  -> path in $REPO
make_repo() {
  REPO="$TMP/$1"
  mkdir -p "$REPO"
  cp -r "$SRC/scripts" "$REPO/scripts"
  cp -r "$SRC/hooks" "$REPO/hooks"
  mkdir -p "$REPO/.precheck"
  cp "$SRC/.precheck/gitleaks.toml" "$REPO/.precheck/"
  cp -r "$FIX/$2/." "$REPO/"
  (cd "$REPO" && for f in $(find . -name '*.html.fixture'); do mv "$f" "${f%.fixture}"; done)
  git -C "$REPO" init -q
  git -C "$REPO" -c user.email=test@example.com -c user.name=test add -A
  git -C "$REPO" -c user.email=test@example.com -c user.name=test commit -qm fixture
}

run_precheck() { # run_precheck <repo> [args...]
  local repo="$1"; shift
  (cd "$repo" && bash scripts/precheck.sh "$@" > "$repo.out.txt" 2>&1)
  echo $?
}

echo "== precheck tests (tools: lychee=$(command -v lychee >/dev/null && echo yes || echo no), semgrep=$(command -v semgrep >/dev/null && echo yes || echo no), gitleaks=$(command -v gitleaks >/dev/null && echo yes || echo no), zizmor=$(command -v zizmor >/dev/null && echo yes || echo no))"

# 1. good fixture passes
make_repo good good
rc=$(run_precheck "$REPO")
check "good fixture passes (exit 0)" "$([ "$rc" = 0 ] && echo 0 || echo 1)"
[ "$rc" = 0 ] || cat "$REPO.out.txt"

# 2. manifest written with required fields
python3 - "$REPO/.precheck/manifest.json" <<'PYEOF'
import json, sys
d = json.load(open(sys.argv[1]))
assert d["result"] == "pass", d["result"]
assert len(d["tree_hash"]) == 40, d["tree_hash"]
assert "index.html" in d["files"] and len(d["files"]["index.html"]) == 64
assert ".precheck/manifest.json" not in d["files"]
for k in ("ci-scripts", "escape", "links", "static", "secrets", "workflows"):
    assert k in d["checks"], k
PYEOF
check "manifest has result, tree hash, file sha256 and all checks" "$?"

# 3. manifest tree hash equals git write-tree of the committed content (minus manifest)
IDX="$TMP/expected-index"; rm -f "$IDX"
GIT_INDEX_FILE="$IDX" git -C "$REPO" add -A
GIT_INDEX_FILE="$IDX" git -C "$REPO" rm -q --cached --ignore-unmatch .precheck/manifest.json .precheck/ci-manifest.json
expected=$(GIT_INDEX_FILE="$IDX" git -C "$REPO" write-tree)
actual=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["tree_hash"])' "$REPO/.precheck/manifest.json")
check "manifest tree hash matches the git tree" "$([ "$expected" = "$actual" ] && echo 0 || echo 1)"

# 4. bad escape fixture fails on escape
make_repo bad-escape bad-escape
rc=$(run_precheck "$REPO")
grep -q "FAIL  escape" "$REPO.out.txt"; g=$?
check "unescaped dynamic innerHTML/insertAdjacentHTML fails (exit $rc)" "$([ "$rc" = 1 ] && [ "$g" = 0 ] && echo 0 || echo 1)"

# 5. allowlist suppresses a reviewed statement, and stops suppressing once edited
python3 - "$REPO" <<'PYEOF'
import json, subprocess, sys, os
repo = sys.argv[1]
out = subprocess.run([sys.executable, os.path.join(repo, "scripts/precheck/escape_check.py"), repo, "/dev/null"], capture_output=True, text=True).stdout
fps = [json.loads(l)["fingerprint"] for l in out.splitlines() if not json.loads(l).get("summary")]
with open(os.path.join(repo, ".precheck/escape-allowlist.txt"), "w") as fh:
    for fp in fps:
        fh.write("index.html %s\n" % fp)
PYEOF
rc=$(run_precheck "$REPO")
check "allowlisted escape findings pass" "$([ "$rc" = 0 ] && echo 0 || echo 1)"
sed -i 's/Hello/Hi/' "$REPO/index.html"
rc=$(run_precheck "$REPO")
check "edited allowlisted statement is flagged again" "$([ "$rc" = 1 ] && echo 0 || echo 1)"

# 6. broken internal link fails
make_repo bad-link bad-link
rc=$(run_precheck "$REPO")
grep -q "FAIL  links" "$REPO.out.txt"; g=$?
check "broken internal link fails (exit $rc)" "$([ "$rc" = 1 ] && [ "$g" = 0 ] && echo 0 || echo 1)"

# 7. secret fails (fake token written only into the throwaway repo)
make_repo bad-secret bad-secret
fake="ghp_$(printf 'Z9y8X7w6V5u4T3s2R1q0P9o8N7m6L5k4J3h2')"
printf 'window.T = "%s";\n' "$fake" >> "$REPO/config.js"
rc=$(run_precheck "$REPO")
grep -q "FAIL  secrets" "$REPO.out.txt"; g=$?
check "leaked token fails secret scan (exit $rc)" "$([ "$rc" = 1 ] && [ "$g" = 0 ] && echo 0 || echo 1)"

# 8. eval() fails static check
make_repo bad-static bad-static
rc=$(run_precheck "$REPO")
grep -q "FAIL  static" "$REPO.out.txt"; g=$?
check "eval() fails static check (exit $rc)" "$([ "$rc" = 1 ] && [ "$g" = 0 ] && echo 0 || echo 1)"

# 9. missing optional tools: skipped with install hints, no crash
make_repo missing good
MIN="$TMP/min-bin"; mkdir -p "$MIN"
for b in bash git python3 node sed grep find tr sort head wc awk mktemp rm cp cat dirname mkdir env uname; do
  p=$(command -v "$b") && ln -sf "$p" "$MIN/$b"
done
(cd "$REPO" && PATH="$MIN" bash scripts/precheck.sh > "$REPO.out.txt" 2>&1); rc=$?
grep -q "Free install" "$REPO.out.txt"; g=$?
skipped=$(python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); print(sum(1 for c in d["checks"].values() if c["status"]=="skipped"))' "$REPO/.precheck/manifest.json")
check "missing lychee/semgrep/gitleaks/zizmor are skipped with free install hints (skipped=$skipped)" "$([ "$rc" = 0 ] && [ "$g" = 0 ] && [ "$skipped" -ge 1 ] && echo 0 || echo 1)"
rc2=$(run_precheck "$REPO")
python3 "$SRC/scripts/precheck/verify_manifest.py" "$REPO/.precheck/manifest.json" "$REPO/.precheck/manifest.json" >/dev/null
check "verify accepts identical manifests" "$?"

# 10. verify detects drift
make_repo drift good
run_precheck "$REPO" > /dev/null
cp "$REPO/.precheck/manifest.json" "$TMP/committed.json"
echo "<p>changed after the local check</p>" >> "$REPO/about.html"
(cd "$REPO" && bash scripts/precheck.sh --manifest .precheck/ci-manifest.json > /dev/null 2>&1)
python3 "$SRC/scripts/precheck/verify_manifest.py" "$TMP/committed.json" "$REPO/.precheck/ci-manifest.json" > "$TMP/verify.txt"; rc=$?
grep -q "file changed since local check: about.html" "$TMP/verify.txt"; g=$?
check "verify fails when a file changed after the local check" "$([ "$rc" = 1 ] && [ "$g" = 0 ] && echo 0 || echo 1)"
python3 "$SRC/scripts/precheck/verify_manifest.py" "$TMP/does-not-exist.json" "$REPO/.precheck/ci-manifest.json" > /dev/null; rc=$?
check "verify exits 2 when the committed manifest is missing" "$([ "$rc" = 2 ] && echo 0 || echo 1)"

# 11. pre-push hook blocks a failing tree and an uncommitted manifest
make_repo hook bad-link
(cd "$REPO" && echo "refs/heads/x 1111111111111111111111111111111111111111 refs/heads/x 0000000000000000000000000000000000000000" | bash hooks/pre-push origin url > /dev/null 2>&1); rc=$?
check "pre-push blocks when precheck fails" "$([ "$rc" = 1 ] && echo 0 || echo 1)"
make_repo hook-good good
(cd "$REPO" && echo "refs/heads/x 1111111111111111111111111111111111111111 refs/heads/x 0000000000000000000000000000000000000000" | bash hooks/pre-push origin url > /dev/null 2>&1); rc=$?
check "pre-push notes an uncommitted manifest while the draft is under review" "$([ "$rc" = 0 ] && echo 0 || echo 1)"
git -C "$REPO" add .precheck/manifest.json && git -C "$REPO" -c user.email=test@example.com -c user.name=test commit -qm manifest
(cd "$REPO" && echo "refs/heads/x 1111111111111111111111111111111111111111 refs/heads/x 0000000000000000000000000000000000000000" | bash hooks/pre-push origin url > /dev/null 2>&1); rc=$?
check "pre-push allows a passing tree with committed manifest" "$([ "$rc" = 0 ] && echo 0 || echo 1)"
(cd "$REPO" && echo "refs/heads/x 0000000000000000000000000000000000000000 refs/heads/x 1111111111111111111111111111111111111111" | bash hooks/pre-push origin url > /dev/null 2>&1); rc=$?
check "pre-push skips branch deletions" "$([ "$rc" = 0 ] && echo 0 || echo 1)"

echo "== $PASS passed, $FAIL failed"
[ "$FAIL" = 0 ]
