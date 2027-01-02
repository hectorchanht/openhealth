---
created: 2026-12-29
class: bug
source: .planning/audits/coverage-2026-12-29.md (gap 12)
severity: low
repo: hectorchanht/openhealth
---

# A long web address makes the page scroll sideways at 320 px

## Evidence
- Live site, Chromium, 320 px, 繁中, card `ca-health-records` open: 17 px overflow, from `services.princeedwardisland.ca`
- No overflow at 360 or 375 px, or in English at 320 px. `scripts/e2e.cjs` starts at 375 px, so it does not see this
- `node test.js`: KNOWN BUG "index.html .hc li: a long web address does not wrap …"

## Next step
Add `overflow-wrap:anywhere` to `.hc`.

## Done when
- The KNOWN BUG becomes a passing `ok()`, and `scripts/e2e.cjs` also runs at 320 px.
