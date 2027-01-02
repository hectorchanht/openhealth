---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 7)
severity: medium
repo: hectorchanht/openhealth
---

# `node test.js` is documented as offline but needs dawnstudio.app

## Evidence
- `README.md:27`, `README.en.md:27` and `test.js:1` say offline
- `test.js:415-424` downloads the shared Space module on every run
- With `DAWN_SPACE_URL=http://127.0.0.1:9/x` the run crashes with no pass/fail summary

## Next step
Correct the wording and name `DAWN_SPACE_FILE` as the offline route, or skip those tests clearly when offline.

## Done when
- Docs and behaviour agree with the network off.
