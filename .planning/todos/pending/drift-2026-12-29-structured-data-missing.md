---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 15)
severity: low
repo: hectorchanht/openhealth
---

# No structured data on the public page

## Evidence
- `index.html` has description, canonical and social tags but no `application/ld+json`
- The board consistency template (conv-680) asks for it on every public page

## Next step
Add JSON-LD that claims no medical review, since no clinician has signed.

## Done when
- Valid JSON-LD is present and tested.
