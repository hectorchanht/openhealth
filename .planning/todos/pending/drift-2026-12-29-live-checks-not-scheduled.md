---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 12)
severity: low
repo: hectorchanht/openhealth
---

# `node test.js --live` runs only by hand

## Evidence
- `.github/workflows/test.yml:15` runs the plain form; no workflow uses `--live`
- So deployed-file MD5s and the links to sibling Dawn spaces (`README.en.md:41`) are not watched. Today they pass

## Next step
Add `--live` to a scheduled run.

## Done when
- A broken sibling link turns a scheduled run red.
