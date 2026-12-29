---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 6)
severity: medium
repo: hectorchanht/openhealth
---

# Inlined Dawn Analytics is v1.3.0; the shared source is v1.5.0, and no gate notices

## Evidence
- `index.html:329` `$lib_version: '1.3.0'`; dawn-analytics `8b90cfc` and `e7dc382` (2026-12-13) are v1.5.0
- dawn-analytics `scripts/check-inline.mjs index.html`: FAIL, stale or edited copy, exit 1
- `index.html:497` still sends `duration_bucket`; v1.5.0 sends `duration_s`
- This is the one copied shared module here without a CI check. Reuse: dawn-analytics `browser/dawn-analytics.js`, byte for byte

## Next step
Re-inline the canonical file, keep the site wrapper (`index.html:549` onward), and run `check-inline.mjs` in CI.

## Done when
- `check-inline.mjs` passes, and CI turns red when the copy is old.
