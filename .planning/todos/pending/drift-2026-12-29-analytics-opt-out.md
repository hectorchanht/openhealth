---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 5)
severity: medium
repo: hectorchanht/openhealth
---

# No opt-out control on the page, and opt-out in one tab does not stop another

## Evidence
- `index.html:220` says "opt-out in footer/settings", but nothing outside the module calls `DA.setOptOut` (`index.html:510`, `:542`)
- Only Do Not Track stops collection for a reader (`index.html:301`)
- `flush()` (`index.html:372`) and `endSession()` (`index.html:493`) do not re-read the opt-out flag: KNOWN BUG at `test.js:733`

## Next step
Add the control (check whether the shared footer should own it; load `impeccable` first). Fix the flag check in dawn-analytics, not in this copy.

## Done when
- A reader can turn analytics off and on, and open tabs respect it.
