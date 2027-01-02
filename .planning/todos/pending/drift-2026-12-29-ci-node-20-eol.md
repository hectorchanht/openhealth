---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 14)
severity: low
repo: hectorchanht/openhealth
---

# CI runs the tests on Node 20, past end of life

## Evidence
- `.github/workflows/test.yml:14` uses 20; `.github/workflows/dawn-publish.yml:18` uses 24
- Node 20 support ended April 2026

## Next step
Move `test.yml` to 24.

## Done when
- Both workflows use one supported version.
