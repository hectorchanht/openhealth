---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 16)
severity: low
repo: hectorchanht/openhealth
---

# Unused footer string, footer style and `cta_click` tracking

## Evidence
- `index.html:194` `foot` (EN and 繁中) has no reader; `index.html:52` `.footer-legal` has no element
- `index.html:557` counts `data-cta` clicks, but no element carries that attribute, so `cta_click` never fires

## Next step
Remove the string and style; add `data-cta` to real actions or drop the branch.

## Done when
- No unused key, style or event remains.
