# OpenHealth

**Birth, aging, sickness and death — in the plainest language.**

OpenHealth opens the whole of health — birth, aging, sickness and death — in the plainest language, for ages 3 to 90, organised by the four stages every life passes through. Education, never diagnosis.

**Live:** https://openhealth.dawnstudio.app/

Founding brief: `~/openhealth-idea-2026-11-21.md` in the Dawn workspace (filed 2026-11-21). Single static page, no trackers, EN / 繁中 toggle.

Status: the live page's STATUS section is the single public status. As of 2026-12-10: roadmap step 1 (seed content pack, 8 starter cards, two per hall), step 2 (the Space: a private appointment sheet) and step 3 (grilling: the four decisions below, plus the first HK system card and the clinician-review record) are done. Step 4 is under way: the caregiver pack shipped 2026-12-10 (three Hong Kong cards for adults caring for a parent — Family Medicine Clinics, Elderly Health Care Vouchers, Hospital Authority palliative care); 12 cards. Step 4 completes when the first named volunteer doctor reviews the cards (Hector finds the doctor; no review record exists until one signs). Step 5 (the next audiences, Hong Kong first) shipped 2026-12-10: a 生 card for new parents on the Department of Health's Maternal and Child Health Centres and a 病 card for the frightened 3am reader on Hospital Authority A&E triage; 14 cards. The kicker labels that repeated each section heading were removed (impeccable: a heading speaks once).

## Decisions (step 3 grilling, 2026-12-10)
Taken by Hector's board on the recommended option (board todo `germinate-openhealth-step3-grilling-2026-12-07`).
1. **Audience order:** adult children caring for an aging parent first (the 老 and 死 halls); new parents (生) and the frightened 3am reader (病) follow.
2. **Clinician review route:** a named volunteer doctor reviews each card. The card shows the reviewer's name, Medical Council of Hong Kong registration number, the review date and the version read (the card's `checked` date). A card edited after review shows "awaits re-review". Hector finds the doctor; until one signs, every card says it is not yet reviewed and no `review` record exists.
3. **Hong Kong vs Canada:** Hong Kong's referral / waitlist / records layer first; Canada later.
4. **The Space and the one Dawn account:** the appointment sheet stays device-only. When the shared Dawn account layer exists, syncing becomes an opt-in, end-to-end encrypted choice (same open dependency as OpenInsurance step 3).

## Files
- `index.html` — the page (EN / 繁中; `?lang=zh` and `#card-<id>` / `#hall-<id>` are URL state).
- `cards.js` — the seed content pack: the one source of the published cards, plus the rules and renderer. No build, no deps.
- `space.js` — the Space, “My appointment sheet” (`#space`): save cards, tick the questions to bring, add a note, print. Stored only in this browser (`localStorage` key `openhealth-space-v1`): card ids, question indexes, the card's `checked` date at save time, and the note. No card text, no network call, no analytics. Reads cards from `OpenHealthCards.published()`. Its storage rules (device-local store, blocked storage detected, unreadable data never overwritten, orphans counted) come from the one shared Dawn Space module, `https://dawnstudio.app/lib/dawn-space/v1/dawn-space.js` (repo dawn-studio), loaded by URL; `test.js` pins its MD5 (`SHARED_MD5`) and fetches it to test (`DAWN_SPACE_FILE=<path>` uses a local copy).
- `test.js` — `node test.js` (offline) / `node test.js --live` (also checks the deployed files match the repo by MD5). CI runs it on every push and weekly.

## Card rules (test.js fails if any breaks)
- Every card sits in one hall (生 sheng / 老 lao / 病 bing / 死 si), in EN and 繁中 with the same number of points.
- Every card has: what to know, red flags ("get help now if", with HK 999 / Canada 911), and questions to ask a clinician.
- Every card is sourced (https, WHO / NHS / CDC / HK Health Bureau / HK Hospital Authority / HK Elderly Health Care Voucher Scheme / HK Family Health Service) and carries a `checked` date. Past 365 days it is stale, is not rendered, and CI goes red.
- No dosing on cards. Education, never diagnosis.
- A clinician review is shown only from a complete `review` record: `{ by, reg, date, version }` — reviewer name, Medical Council of HK registration number (e.g. `M12345`), review date (not in the future), and the `checked` date that was read. A broken record keeps the card off the page. `review.version` ≠ `checked` renders as "awaits re-review". STATUS's "no clinician has reviewed" claim is tested against the pack.

## Space rules (test.js fails if any breaks)
- One source: `space.js` holds no card id, title or question; it reads `cards.js`.
- Private: no `fetch` / beacon / analytics in `space.js`; the browser e2e also checks no request while editing.
- A card updated after it was saved is flagged; a saved card no longer published is kept and counted; malformed stored data is refused whole, reported, and left untouched (clearing starts fresh).
- Bridges to sibling Dawn spaces (OpenLaw wills, OpenInsurance family notebook) are live-checked by `node test.js --live`.
- Not built yet: sync through one Dawn account — decided (step 3) as opt-in, end-to-end encrypted, once the shared account layer exists. Every card states it has not been clinician-reviewed.

## Provenance
Drafted from OpenTeacher content pack v1 (`openteacher/source/content-packs/openhealth/content-pack-v1.md`), then re-checked against the live sources on 2026-12-06. Corrections made: palliative care now uses WHO's current figures (56.8 million people a year need it; about 14% receive it), replacing the older 40 million; the memory-loss and sleep-apnoea cards moved from Mayo Clinic (not machine-verifiable) to NHS pages; the blood-pressure red flags follow NHS's emergency list instead of a 180/120 threshold. No clinician has reviewed the cards yet (roadmap step 4).

Caregiver pack (step 4, 2026-12-10): `hk-family-medicine-clinic` (老), `hk-elderly-health-voucher` (老), `hk-palliative-services` (死), each re-checked that day against the live official page in English and 繁中 (HA Content_ID 10052, 10096, 1038; hcv.gov.hk eligibility page and recipient FAQ). Note found at source: HA renamed its General Out-patient Clinics to Family Medicine Clinics on 11 October 2025, and from 15 August 2026 the clinic phone booking line only accepts calls showing caller ID. `test.js` pins each card's key facts (rename date, 24-hour booking window, HK$2,000 / HK$8,000, 7 clusters, standard referral form).

Step 5 (2026-12-10), the next audiences, Hong Kong first: `hk-maternal-child-health-centre` (生; fhs.gov.hk child health service, schedule, registration and centre pages: free for Eligible Persons incl. HK resident children under 11, HK$365 otherwise; vaccines at 1, 2, 4, 6, 12, 18 months; development checks at 6, 12, 18 months; hearing screen under 4 months; vision from 4 years; by appointment, newborn jaundice / feeding problems seen without delay; FHS 24-hour Information Hotline 2112 9900) and `hk-ae-triage` (病; HA Content_ID 10051, 10045, 235504: A&E at 18 HA hospitals, five triage categories, targets 95% of category II in 15 min and 90% of category III in 30 min, HK$400 for Eligible Persons with categories I and II exempt, HK$2,100 otherwise, refund HK$350 / HK$1,850 within 24 hours via HA Go or the registration office if leaving before the doctor). Each re-checked that day against the live page in English and 繁中. `fhs.gov.hk` added to source authorities with a look-alike test. Not used: a 24-hour nurse line — no official Hong Kong source for one was found; the FHS hotline is an information line and is described as such.
