---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 11)
severity: low
repo: hectorchanht/openhealth
---

# `validDate` accepts impossible dates such as 2026-02-30

## Evidence
- `cards.js:1020` relies on `Date.parse`, which rolls the date over; it guards `checked` and clinician review dates (`cards.js:1030-1049`)
- `node test.js`: KNOWN BUG at `test.js:603`

## Next step
Compare the parsed date's ISO form with the input.

## Done when
- The KNOWN BUG becomes a passing `ok()`.
