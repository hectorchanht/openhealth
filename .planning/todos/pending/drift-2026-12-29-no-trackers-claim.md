---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 1)
severity: high
repo: hectorchanht/openhealth
---

# READMEs say "no trackers"; the page ships PostHog analytics

## Evidence
- `README.md:11` (沒有 tracker), `README.en.md:11` (no trackers): text dates from the first commit `698ff6c`
- `index.html:220-574`: Dawn Analytics (PostHog), wired in `d5c5829` on 2026-11-30
- It stores a random ID (`index.html:265`) and sends pageview, outbound host and error events. On a health site this claim matters
- The page itself never mentions analytics: no such text in the i18n line `index.html:194`

## Next step
Correct both READMEs, and tell readers on the page what is counted.

## Done when
- README and page describe the analytics that run; a test pins the wording against the code.
