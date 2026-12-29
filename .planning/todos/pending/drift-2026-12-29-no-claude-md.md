---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 17)
severity: low
repo: hectorchanht/openhealth
---

# No CLAUDE.md, so repo rules live only in comments and README history

## Evidence
- No CLAUDE.md or AGENTS.md at the root
- Rules are scattered: do not edit shared copies (`functions/_middleware.js:4`, `.smoke/RESULTS.md:38`), allowlist sync (`.github/workflows/dawn-publish.yml:3`), pinned MD5 (`test.js:416`)

## Next step
Write a short CLAUDE.md per the owner's claude-md standard.

## Done when
- An agent finds these rules in one file.
