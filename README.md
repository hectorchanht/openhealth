# OpenHealth

**Birth, aging, sickness and death — in the plainest language.**

OpenHealth opens the whole of health — birth, aging, sickness and death — in the plainest language, for ages 3 to 90, organised by the four stages every life passes through. Education, never diagnosis.

**Live:** https://openhealth.dawnstudio.app/

Founding brief: `~/openhealth-idea-2026-11-21.md` in the Dawn workspace (filed 2026-11-21). Single static page, no trackers, EN / 繁中 toggle.

Status: the live page's STATUS section is the single public status. As of 2026-12-07: roadmap step 1 (seed content pack, 8 starter cards, two per hall) and step 2 (the Space: a private appointment sheet) are done; next is step 3 (grilling, incl. a clinician review route).

## Files
- `index.html` — the page (EN / 繁中; `?lang=zh` and `#card-<id>` / `#hall-<id>` are URL state).
- `cards.js` — the seed content pack: the one source of the published cards, plus the rules and renderer. No build, no deps.
- `space.js` — the Space, “My appointment sheet” (`#space`): save cards, tick the questions to bring, add a note, print. Stored only in this browser (`localStorage` key `openhealth-space-v1`): card ids, question indexes, the card's `checked` date at save time, and the note. No card text, no network call, no analytics. Reads cards from `OpenHealthCards.published()`. Its storage rules (device-local store, blocked storage detected, unreadable data never overwritten, orphans counted) come from the one shared Dawn Space module, `https://dawnstudio.app/lib/dawn-space/v1/dawn-space.js` (repo dawn-studio), loaded by URL; `test.js` pins its MD5 (`SHARED_MD5`) and fetches it to test (`DAWN_SPACE_FILE=<path>` uses a local copy).
- `test.js` — `node test.js` (offline) / `node test.js --live` (also checks the deployed files match the repo by MD5). CI runs it on every push and weekly.

## Card rules (test.js fails if any breaks)
- Every card sits in one hall (生 sheng / 老 lao / 病 bing / 死 si), in EN and 繁中 with the same number of points.
- Every card has: what to know, red flags ("get help now if", with HK 999 / Canada 911), and questions to ask a clinician.
- Every card is sourced (https, WHO / NHS / CDC / HK Health Bureau) and carries a `checked` date. Past 365 days it is stale, is not rendered, and CI goes red.
- No dosing on cards. Education, never diagnosis.

## Space rules (test.js fails if any breaks)
- One source: `space.js` holds no card id, title or question; it reads `cards.js`.
- Private: no `fetch` / beacon / analytics in `space.js`; the browser e2e also checks no request while editing.
- A card updated after it was saved is flagged; a saved card no longer published is kept and counted; malformed stored data is refused whole, reported, and left untouched (clearing starts fresh).
- Bridges to sibling Dawn spaces (OpenLaw wills, OpenInsurance family notebook) are live-checked by `node test.js --live`.
- Not built yet: sync through one Dawn account (needs a shared account layer, a step-3 decision). Every card states it has not been clinician-reviewed.

## Provenance
Drafted from OpenTeacher content pack v1 (`openteacher/source/content-packs/openhealth/content-pack-v1.md`), then re-checked against the live sources on 2026-12-06. Corrections made: palliative care now uses WHO's current figures (56.8 million people a year need it; about 14% receive it), replacing the older 40 million; the memory-loss and sleep-apnoea cards moved from Mayo Clinic (not machine-verifiable) to NHS pages; the blood-pressure red flags follow NHS's emergency list instead of a 180/120 threshold. No clinician has reviewed the cards yet (roadmap step 3).
