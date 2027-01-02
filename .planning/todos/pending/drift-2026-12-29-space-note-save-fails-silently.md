---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 4)
severity: medium
repo: hectorchanht/openhealth
---

# A note that cannot be saved (storage full) gives no warning

## Evidence
- `space.js:201-204`: the input handler saves but does not redraw, so the failed-save message stays hidden
- `node test.js`: KNOWN BUG at `test.js:799-800`; adding a card in the same state does warn

## Next step
Show the existing warning without redrawing the field being typed in.

## Done when
- The storage-full note KNOWN BUG becomes a passing `ok()`.
