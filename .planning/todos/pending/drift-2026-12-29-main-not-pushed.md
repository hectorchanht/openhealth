---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 10)
severity: medium
repo: hectorchanht/openhealth
---

# Local `main` is 6 commits ahead of `origin/main`: the newest tests do not guard main

## Evidence
- `git log origin/main..main` at `f47fc86`: 6 commits, `c8b0990` (2026-12-14) to `f47fc86` (2026-12-28)
- The diff is `test.js` only (+403 lines), so the served site does not change
- CI passed on branch `worktree-coverage-burn-2026-12-28` at `f47fc86`

## Next step
Push `main`, then confirm CI.

## Done when
- `git log origin/main..main` is empty and CI is green.
