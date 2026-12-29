---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 18)
severity: low
repo: hectorchanht/openhealth
---

# Fourteen finished worktrees remain, and there is no `.gitignore`

## Evidence
- `git worktree list`: 14 under `.claude/worktrees/` before this sweep, all clean, each branch 0 commits ahead of main
- `.claude/` is ignored only through this machine's `.git/info/exclude`

## Next step
Confirm no live session uses them, then remove; add a `.gitignore`.

## Done when
- Only active worktrees are listed.
