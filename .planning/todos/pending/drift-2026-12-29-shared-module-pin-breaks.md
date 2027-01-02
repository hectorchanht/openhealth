---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 8)
severity: medium
repo: hectorchanht/openhealth
---

# Upstream changes to shared modules turn this repo red, while readers already run the new code

## Evidence
- `index.html:191` loads dawn-space.js live by URL with no `integrity`; `test.js:416` pins its MD5
- So the pin detects a change only after readers have it, and only at the next push or weekly run
- Repeated: `1528c91` re-pinned the Space module; `6db6aba` and `83b6423` re-synced the chrome, the latter with main already red

## Next step
Decide in dawn-studio: have a release there update its consumers, or serve immutable versioned files.

## Done when
- A shared release no longer needs a manual repair commit here.
