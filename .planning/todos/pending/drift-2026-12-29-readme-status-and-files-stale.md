---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 9)
severity: medium
repo: hectorchanht/openhealth
---

# README status stops at step 13, and its file list predates the publish allowlist

## Evidence
- `README.md:13`, `README.en.md:13`: "As of 2026-12-10", ending at step 13; step 14 is done (`index.html:194`, `README.en.md:106`)
- The same line calls the page's STATUS "the single public status", then keeps a second copy, which is how it drifted
- File list (`README.en.md:22-27`) omits `functions/`, `_routes.json`, `dawn-publish.json`, `dawn-chrome.json`, `platform-stores.json`, `.smoke/`, `404.html` and three of the four scripts
- Since `18d13f5` a new site file answers 404 until it is in `_routes.json`; neither README says so
- The host list in `README.en.md:32` omits `assembly.nu.ca`, which `cards.js:41` allows

## Next step
Replace the status copy with a pointer, complete the file list, and state the allowlist step.

## Done when
- Both READMEs match the tree and hold no second status.
