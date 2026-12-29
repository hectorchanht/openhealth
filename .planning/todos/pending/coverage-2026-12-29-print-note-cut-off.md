---
created: 2026-12-29
class: bug
source: .planning/audits/coverage-2026-12-29.md (gap 1)
severity: high
repo: hectorchanht/openhealth
---

# A long note is cut off on the printed appointment sheet

## Evidence
- The note prints as its 3-row textarea (`space.js` `renderHTML`; print rules in `index.html`), so text past the box is lost
- Chromium, print media, 12-line note: 94 px visible of 318 px
- `node test.js`: KNOWN BUG "index.html print: a note longer than its box is cut off on the printed sheet"

## Next step
Print the note as text next to a hidden textarea; this works in every browser. `field-sizing:content` in the print rules is
smaller and was tried in a scratch copy: Chromium then shows 318 of 318 px. Safari and Firefox were not tried.

## Done when
- The KNOWN BUG becomes a passing `ok()`, and a 12-line note shows in full in a real print preview.
