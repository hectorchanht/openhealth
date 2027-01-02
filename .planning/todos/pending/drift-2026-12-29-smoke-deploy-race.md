---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 13)
severity: low
repo: hectorchanht/openhealth
---

# The push smoke check may test the previous deploy

## Evidence
- `.github/workflows/smoke.yml:22` sleeps a fixed 90 s and does not confirm the new version is live
- `.github/workflows/dawn-publish.yml:30` waits up to 1200 s for the same deploy

## Next step
Fix it in dawn-test-kit `landing/smoke.yml` (this file is vendored), then re-vendor.

## Done when
- The smoke job checks the pushed version.
