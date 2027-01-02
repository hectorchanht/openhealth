---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 3)
severity: high
repo: hectorchanht/openhealth
---

# Two open tabs: a save in one erases the card and note saved in the other

## Evidence
- `space.js:159` writes the whole state the tab read at load; there is no `storage` listener or re-read
- `node test.js`: KNOWN BUG at `test.js:784-785`

## Next step
Re-read or merge before saving. Check first whether the shared Dawn Space module should own this, since sibling products use it.

## Done when
- The two-tab KNOWN BUG becomes a passing `ok()`.
