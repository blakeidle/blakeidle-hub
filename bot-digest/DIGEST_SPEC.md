# Bot digest spec: post-merge verification (DRAFT, spec only)

Nothing in this spec posts anywhere. It does not post to X, open issues or comment on PRs. It describes what the bot layer (G2b's team) would check after a merge, and the short digest Blake reads on his next login.

## When it runs
After a pull request is merged into `main` on blakeidle/blakeidle-hub. Read-only checks only.

## Checks (in order)

| # | Check | How (read-only) | Pass condition |
|---|---|---|---|
| 1 | Merge landed on main | Read the PR state and the `main` head commit | PR is merged, and its merge commit is on `main` |
| 2 | Checks green | List check runs for the merge commit | PR checks, CodeQL, link check and Precheck verify all completed with success (or were not run, which is reported, not hidden) |
| 3 | Pages deploy matches | Read the latest Pages deployment for the merge commit, then fetch the live pages | Deploy succeeded for that commit, and each changed page on https://hub.blakeidle.com/ matches the repo copy |
| 4 | No drift | Compare `.precheck/manifest.json` file hashes with the files at the merge commit, and with the live files | Every hash matches |
| 5 | Links | Lychee offline for internal links; online sample for external links | No broken internal links |

Each result is labelled DATA (what was read, with its source) or INFERENCE (what the bot concluded).

## Digest format (5 lines max)

```
Precheck digest: <PR #n> merged <yes/no> at <time ET>
Checks: <green | failing: names | not run: names>
Pages: <live matches merge commit | differs: pages | deploy pending>
Drift: <none | files: list>
Next: <nothing needed | one action for Blake>
```

Rules:
- Plain words, facts only, no blame.
- If everything passes, line 5 says "Next: nothing needed".
- If something fails, line 5 names one action and links the failing check.
- The digest waits for Blake's next login. It is not sent or posted automatically.

## Limits
- The bot layer does not merge, re-run paid reviewers, or change repository settings.
- If a check cannot be read, the digest says "unknown" instead of guessing.
