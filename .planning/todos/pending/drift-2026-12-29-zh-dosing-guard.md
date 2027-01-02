---
created: 2026-12-29
class: drift
source: .planning/audits/drift-2026-12-29.md (finding 2)
severity: high
repo: hectorchanht/openhealth
---

# The "no dosing" gate does not catch ordinary Chinese dosing text

## Evidence
- Rule: `README.en.md:33` (No dosing on cards), stated as "test.js fails if any breaks"
- `cards.js:1061` ends `(mg|ml|毫克|毫升)\b`; `\b` does not match between 毫升 and punctuation, a CJK character or the end of text
- `node test.js`: KNOWN BUG "250毫克。" and "5 毫升" are not rejected (`test.js:599-600`)
- No published card contains a dose today (searched `cards.js`), so the hole is latent

## Next step
Apply `\b` only to the Latin units; promote both `knownBug` lines to `ok()`.

## Done when
- Both Chinese examples are rejected by `cardProblems`.
