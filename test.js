// OpenHealth seam tests. `node test.js` (reads one file from dawnstudio.app; with no network, point DAWN_SPACE_FILE at a
// local copy of it) or `node test.js --live` (also checks the deployed site).
// Fails if a card breaks the care guardrails, goes stale, loses a source, drops a hall,
// if the page stops loading or rendering the cards, or if STATUS drifts from the shipped pack.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const C = require('./cards.js');

let failed = 0, passed = 0, knownBugs = 0;
function ok(cond, name) { if (cond) passed++; else { failed++; console.error('FAIL ' + name); } }
const NOW = new Date();
function finish() {
  console.log(passed + ' passed, ' + failed + ' failed' + (knownBugs ? ', ' + knownBugs + ' known bugs (see KNOWN BUG lines)' : ''));
  process.exit(failed ? 1 : 0);
}
// run a repo script in a child process / a repo Python script loaded as module `r`, without its main part
const child = (cmd, args, env) => require('child_process').spawnSync(cmd, args, { encoding: 'utf8', env: Object.assign({}, process.env, { PYTHONUTF8: '1' }, env) });
const pyModule = (file, lines, args) => child('python3', ['-c', ['import importlib.util, sys', 'sys.dont_write_bytecode = True',
  's = importlib.util.spec_from_file_location("r", sys.argv[1]); r = importlib.util.module_from_spec(s); s.loader.exec_module(r)'].concat(lines).join('\n'), path.join(__dirname, file)].concat(args || []));
function tmpDir(f) { const d = fs.realpathSync(fs.mkdtempSync(path.join(require('os').tmpdir(), 'oh-test-'))); try { return f(d); } finally { fs.rmSync(d, { recursive: true, force: true }); } }

// --- rules on fixtures (prove the guards bite) ---------------------------------
const good = JSON.parse(JSON.stringify(C.CARDS[0]));
ok(C.cardProblems(good, NOW).length === 0, 'fixture: a good card passes');
const mut = (f) => { const c = JSON.parse(JSON.stringify(good)); f(c); return C.cardProblems(c, NOW); };
ok(mut(c => { c.sources = []; }).length > 0, 'unsourced card is rejected');
ok(mut(c => { c.sources[0].url = 'https://some-blog.example/fever'; }).length > 0, 'non-authority source is rejected');
ok(mut(c => { c.sources[0].url = 'http://www.nhs.uk/x'; }).length > 0, 'non-https source is rejected');
ok(mut(c => { c.sources[0].url = 'https://nhs.uk.evil.example/x'; }).length > 0, 'look-alike host is rejected');
ok(mut(c => { c.checked = '2020-01-01'; }).some(p => /stale/.test(p)), 'stale card (older than review cadence) is rejected');
ok(mut(c => { c.hall = 'misc'; }).length > 0, 'card outside the four halls is rejected');
ok(mut(c => { c.en.flags = []; }).length > 0, 'card without red flags is rejected');
ok(mut(c => { c.zh.ask = []; }).length > 0, 'card without questions is rejected');
ok(mut(c => { delete c.zh; }).length > 0, 'card missing 繁中 is rejected');
ok(mut(c => { c.en.know.push('Give 250 mg every 4 hours'); c.zh.know.push('x'); }).some(p => /dosing/.test(p)), 'dosing (mg) is rejected');
ok(mut(c => { c.zh.flags.pop(); }).some(p => /same number/.test(p)), 'EN / 繁中 drift is rejected');
ok(C.isAuthority('https://www.who.int/x') && C.isAuthority('https://www.healthbureau.gov.hk/x') && !C.isAuthority('https://who.int.example/x'), 'authority host match');

// --- the shipped pack ------------------------------------------------------------
const PACK = 21; // the shipped pack size; STATUS must agree (tested below)
ok(C.CARDS.length === PACK, 'pack has ' + PACK + ' cards: ' + C.CARDS.length);
C.CARDS.forEach(c => ok(C.cardProblems(c, NOW).length === 0, 'card ' + c.id + ' valid: ' + C.cardProblems(c, NOW).join('; ')));
const ids = C.CARDS.map(c => c.id);
ok(new Set(ids).size === ids.length, 'card ids unique');
C.HALLS.forEach(h => ok(C.CARDS.filter(c => c.hall === h.id).length >= 2, 'hall ' + h.zh + ' has at least 2 cards'));
const pal = C.CARDS.find(c => c.id === 'palliative-care');
ok(/56\.8 million/.test(pal.en.know.join(' ')) && /14%/.test(pal.en.know.join(' ')), 'palliative card carries the current WHO figures (56.8M / 14%)');
ok(/31 July 2026/.test(C.CARDS.find(c => c.id === 'advance-directive-hk').en.know.join(' ')), 'HK AMD card carries the commencement date');
// step 3: the first Hong Kong system card, for adult children caring for a parent (the decided audience)
const ref = C.CARDS.find(c => c.id === 'hk-specialist-referral');
ok(!!ref && ref.hall === 'lao', 'HK specialist-referral card sits in 老 (caregivers first)');
ok(!!ref && ref.sources.every(x => /^https:\/\/www\.ha\.org\.hk\//.test(x.url)), 'HK referral card is sourced to the Hospital Authority');
ok(!!ref && /2 weeks and 8 weeks/.test(ref.en.know.join(' ')) && /兩星期同八星期/.test(ref.zh.know.join(' ')), 'HK referral card carries the HA triage targets (2 / 8 weeks)');
ok(!!ref && /three months/.test(ref.en.know.join(' ')) && /三個月/.test(ref.zh.know.join(' ')), 'HK referral card carries the 3-month referral letter rule');
ok(!!ref && /Accident and Emergency/.test(ref.en.flags.join(' ')) && /急症室/.test(ref.zh.flags.join(' ')), 'HK referral card routes an acute turn to A&E');
// step 4: the caregiver pack — Hong Kong system cards in 老 / 死, each tied to the facts re-checked at the live source
const CARE = { 'hk-family-medicine-clinic': 'lao', 'hk-elderly-health-voucher': 'lao', 'hk-palliative-services': 'si' };
Object.keys(CARE).forEach(id => {
  const c = C.CARDS.find(x => x.id === id);
  ok(!!c && c.hall === CARE[id], 'caregiver pack: ' + id + ' sits in ' + CARE[id]);
  ok(!!c && c.sources.every(s => /^https:\/\/www\.(ha\.org\.hk|hcv\.gov\.hk)\//.test(s.url)), 'caregiver pack: ' + id + ' is sourced to the HK authority that runs it');
  ok(!!c && /999/.test(c.en.flags.join(' ')) && /999/.test(c.zh.flags.join(' ')), 'caregiver pack: ' + id + ' routes an emergency to 999 in its own flags');
});
const fmc = C.CARDS.find(c => c.id === 'hk-family-medicine-clinic') || { en: { know: [] }, zh: { know: [] } };
ok(/11 October 2025/.test(fmc.en.know.join(' ')) && /2025 年 10 月 11 日/.test(fmc.zh.know.join(' ')), 'FMC card carries the GOPC → Family Medicine Clinic rename date');
ok(/next 24 hours/.test(fmc.en.know.join(' ')) && /未來 24 小時/.test(fmc.zh.know.join(' ')), 'FMC card carries the 24-hour episodic booking window');
ok(/caller ID/.test(fmc.en.know.join(' ')) && /來電顯示/.test(fmc.zh.know.join(' ')), 'FMC card carries the caller-ID phone booking rule (from 2026-08-15)');
const hcv = C.CARDS.find(c => c.id === 'hk-elderly-health-voucher') || { en: { know: [] }, zh: { know: [] } };
ok(/HK\$2,000/.test(hcv.en.gist) && /HK\$8,000/.test(hcv.en.know.join(' ')) && /2,000 元/.test(hcv.zh.gist) && /8,000 元/.test(hcv.zh.know.join(' ')), 'voucher card carries the annual amount and accumulation limit (2,000 / 8,000)');
ok(/65 or over/.test(hcv.en.gist) && /1 January/.test(hcv.en.know.join(' ')) && /not for in-patient/.test(hcv.en.know.join(' ')), 'voucher card carries eligibility, deposit date and the in-patient exclusion');
ok(/2838 0511/.test(hcv.en.know.join(' ')) && /2838 0511/.test(hcv.zh.know.join(' ')), 'voucher card carries the balance hotline');
const pcs = C.CARDS.find(c => c.id === 'hk-palliative-services') || { en: { know: [] }, zh: { know: [] } };
ok(/all 7 Hospital Authority clusters/.test(pcs.en.know.join(' ')) && /七個聯網/.test(pcs.zh.know.join(' ')), 'palliative services card: all 7 clusters');
ok(/Standard Referral Form for Palliative Care/.test(pcs.en.know.join(' ')) && /紓緩治療服務標準轉介表格/.test(pcs.zh.know.join(' ')), 'palliative services card names the standard referral form');
ok(/bereavement/.test(pcs.en.know.join(' ')) && /哀傷輔導/.test(pcs.zh.know.join(' ')), 'palliative services card names bereavement support for the family');
ok(C.isAuthority('https://www.hcv.gov.hk/en/') && !C.isAuthority('https://hcv.gov.hk.example/x'), 'voucher scheme host counts as a source authority; look-alikes do not');

// step 5: the next audiences, Hong Kong first — new parents (生) and the frightened 3am reader (病), each tied to facts re-checked at the live source
const NEXT = { 'hk-maternal-child-health-centre': ['sheng', /^https:\/\/www\.fhs\.gov\.hk\//], 'hk-ae-triage': ['bing', /^https:\/\/www\.ha\.org\.hk\//] };
Object.keys(NEXT).forEach(id => {
  const c = C.CARDS.find(x => x.id === id);
  ok(!!c && c.hall === NEXT[id][0], 'step 5: ' + id + ' sits in ' + NEXT[id][0]);
  ok(!!c && c.sources.length > 0 && c.sources.every(s => NEXT[id][1].test(s.url)), 'step 5: ' + id + ' is sourced to the HK authority that runs it');
  ok(!!c && /999/.test(c.en.flags.join(' ')) && /999/.test(c.zh.flags.join(' ')), 'step 5: ' + id + ' routes an emergency to 999 in its own flags');
  ok(!!c && c.checked === '2026-12-10', 'step 5: ' + id + ' carries the date its facts were re-checked');
});
const mchc = C.CARDS.find(c => c.id === 'hk-maternal-child-health-centre') || { en: { gist: '', know: [] }, zh: { gist: '', know: [] } };
ok(/birth to 5/i.test(mchc.en.gist + mchc.en.title) && /初生至五歲/.test(mchc.zh.gist + mchc.zh.title), 'MCHC card: birth to age 5');
ok(/HK\$365/.test(mchc.en.know.join(' ')) && /365 元/.test(mchc.zh.know.join(' ')) && /under 11/.test(mchc.en.know.join(' ')) && /11 歲以下/.test(mchc.zh.know.join(' ')), 'MCHC card: free for eligible persons (children under 11), HK$365 otherwise');
ok(/1, 2, 4, 6, 12 and 18 months/.test(mchc.en.know.join(' ')) && /一個月、兩個月、四個月、六個月、一歲同一歲半打針/.test(mchc.zh.know.join(' ')), 'MCHC card: the immunisation schedule');
ok(/2112 9900/.test(mchc.en.know.join(' ')) && /2112 9900/.test(mchc.zh.know.join(' ')) && /24-hour/.test(mchc.en.know.join(' ')) && /24 小時/.test(mchc.zh.know.join(' ')), 'MCHC card: the FHS 24-hour information hotline');
ok(/jaundice/.test(mchc.en.know.join(' ')) && /黃疸/.test(mchc.zh.know.join(' ')) && /appointment/.test(mchc.en.know.join(' ')) && /預約/.test(mchc.zh.know.join(' ')), 'MCHC card: by appointment, newborn jaundice seen without delay');
const ae = C.CARDS.find(c => c.id === 'hk-ae-triage') || { en: { gist: '', know: [] }, zh: { gist: '', know: [] } };
ok(/18 Hospital Authority hospitals/.test(ae.en.gist) && /18 間公立醫院/.test(ae.zh.gist), 'A&E card: 18 public hospitals');
ok(['critical', 'emergency', 'urgent', 'semi-urgent', 'non-urgent'].every(w => ae.en.gist.includes(w)) && ['危殆', '危急', '緊急', '次緊急', '非緊急'].every(w => ae.zh.gist.includes(w)), 'A&E card: the five triage categories (EN + 繁中)');
ok(/95%.*15 minutes/.test(ae.en.know[0]) && /90%.*30 minutes/.test(ae.en.know[0]) && /95%.*15 分鐘/.test(ae.zh.know[0]) && /90%.*30 分鐘/.test(ae.zh.know[0]), 'A&E card: HA service targets (II 95%/15 min, III 90%/30 min)');
ok(/HK\$400/.test(ae.en.know.join(' ')) && /400 元/.test(ae.zh.know.join(' ')) && /HK\$2,100/.test(ae.en.know.join(' ')) && /2,100 元/.test(ae.zh.know.join(' ')) && /critical or emergency do not pay/.test(ae.en.know.join(' ')) && /豁免/.test(ae.zh.know.join(' ')), 'A&E card: HK$400 / HK$2,100 fee, critical + emergency exempt');
ok(/HK\$350/.test(ae.en.know.join(' ')) && /HK\$1,850/.test(ae.en.know.join(' ')) && /350 元/.test(ae.zh.know.join(' ')) && /1,850 元/.test(ae.zh.know.join(' ')) && /24 hours/.test(ae.en.know.join(' ')) && /24 小時/.test(ae.zh.know.join(' ')), 'A&E card: refund HK$350 / HK$1,850 within 24 hours');
ok(C.isAuthority('https://www.fhs.gov.hk/english/') && !C.isAuthority('https://fhs.gov.hk.example/x') && !C.isAuthority('https://evilfhs.gov.hk/x'), 'Family Health Service host counts as a source authority; look-alikes do not');

// step 6: deepen the new-parent pack — the vaccine schedule itself, and antenatal / postnatal care (re-checked at the live FHS pages, EN + 繁中)
const STEP6 = { 'hk-childhood-immunisation': 'sheng', 'hk-antenatal-postnatal': 'sheng' };
Object.keys(STEP6).forEach(id => {
  const c = C.CARDS.find(x => x.id === id);
  ok(!!c && c.hall === STEP6[id], 'step 6: ' + id + ' sits in ' + STEP6[id]);
  ok(!!c && c.sources.some(s => /^https:\/\/www\.(fhs|chp)\.gov\.hk\//.test(s.url)) && c.sources.every(s => C.isAuthority(s.url)), 'step 6: ' + id + ' is sourced to the HK authority that runs it');
  ok(!!c && /999/.test(c.en.flags.join(' ')) && /999/.test(c.zh.flags.join(' ')), 'step 6: ' + id + ' routes an emergency to 999 in its own flags');
  ok(!!c && c.checked === '2026-12-10', 'step 6: ' + id + ' carries the date its facts were re-checked');
});
const imm = C.CARDS.find(c => c.id === 'hk-childhood-immunisation') || { en: { gist: '', know: [] }, zh: { gist: '', know: [] } };
const immEn = imm.en.know.join(' '), immZh = imm.zh.know.join(' ');
ok(/newborn — BCG and hepatitis B/.test(immEn) && /初生——卡介苗、乙型肝炎疫苗/.test(immZh), 'immunisation card: newborn BCG + hepatitis B');
ok(/2 months — DTaP-IPV \(1st\) and pneumococcal \(1st\)/.test(immEn) && /6 months — DTaP-IPV \(3rd\) and hepatitis B \(3rd\)/.test(immEn) && /六個月——DTaP-IPV（第三針）同乙型肝炎（第三針）/.test(immZh), 'immunisation card: the infant schedule (2 / 4 / 6 months)');
ok(/12 months — MMR/.test(immEn) && /varicella/.test(immEn) && /18 months — DTaP-IPV booster and MMRV/.test(immEn) && /1 July 2018/.test(immEn) && /十八個月/.test(immZh) && /2018 年 7 月 1 日/.test(immZh), 'immunisation card: 12 / 18 months, MMRV for children born from 1 July 2018');
ok(/Primary 1/.test(immEn) && /Primary 5 — HPV/.test(immEn) && /Primary 6 — dTap-IPV/.test(immEn) && /小五/.test(immZh) && /小六/.test(immZh), 'immunisation card: the school doses (P1 / P5 / P6)');
ok(/Scientific Committee on Vaccine Preventable Diseases/.test(imm.en.gist) && /疫苗可預防疾病科學委員會/.test(imm.zh.gist) && /School Immunisation Teams/.test(imm.en.gist) && /學童免疫注射小組/.test(imm.zh.gist), 'immunisation card: who recommends it, who gives it');
const anc = C.CARDS.find(c => c.id === 'hk-antenatal-postnatal') || { en: { gist: '', know: [] }, zh: { gist: '', know: [] } };
const ancEn = anc.en.gist + ' ' + anc.en.know.join(' '), ancZh = anc.zh.gist + ' ' + anc.zh.know.join(' ');
ok(/^Since 6 July 2026,/.test(anc.en.gist) && /^Phase 1 \(since 6 July 2026\)/.test(anc.en.know[0]) && /^由 2026 年 7 月 6 日起/.test(anc.zh.gist) && /^第一階段（2026 年 7 月 6 日起）/.test(anc.zh.know[0]) && /Hospital Authority/.test(anc.en.gist) && /醫管局/.test(anc.zh.gist), 'antenatal card: the move to the Hospital Authority from 6 July 2026');
ok(/15 Maternal and Child Health Centres moved to 9 public hospitals/.test(ancEn) && /十五間母嬰健康院.*九間公立醫院/.test(ancZh), 'antenatal card: phase 1 (15 centres → 9 hospitals)');
ok(/BookHA/.test(ancEn) && /HA Go/.test(ancEn) && /預約通/.test(ancZh) && /HA Go/.test(ancZh), 'antenatal card: book the first visit through BookHA in HA Go');
ok(/Phase 2, in 2027: Prince of Wales Hospital/.test(ancEn) && ['Fanling', 'Wong Siu Ching', 'Lek Yuen'].every(x => ancEn.includes(x)) && ['粉嶺', '王少清', '瀝源', '威爾斯親王醫院'].every(x => ancZh.includes(x)), 'antenatal card: phase 2 (2027, Prince of Wales + 3 centres)');
ok(/postnatal depression/.test(ancEn) && /產後抑鬱/.test(ancZh) && /breastfeeding/.test(ancEn) && /母乳/.test(ancZh), 'antenatal card: the postnatal check (depression screening, breastfeeding)');
ok(/moving less/.test(anc.en.flags.join(' ')) && /郁得少/.test(anc.zh.flags.join(' ')), 'antenatal card: reduced baby movements is a red flag');
// step 6: deepen the 3am pack — what to do before A&E at night (HK), then decision 3's second half: Canada's system layer
const night = C.CARDS.find(c => c.id === 'hk-night-before-ae') || { hall: '', sources: [], checked: '', en: { gist: '', know: [], flags: [] }, zh: { gist: '', know: [], flags: [] } };
const nEn = night.en.gist + ' ' + night.en.know.join(' '), nZh = night.zh.gist + ' ' + night.zh.know.join(' ');
ok(night.hall === 'bing' && night.checked === '2026-12-10', 'night card: sits in 病, carries the re-check date');
ok(night.sources.length > 0 && night.sources.every(s => /^https:\/\/www\.(hkfsd\.gov\.hk|ha\.org\.hk|fhs\.gov\.hk)\//.test(s.url)), 'night card: sourced to the HK authorities that run each service (FSD, HA, FHS)');
ok(/999/.test(night.en.flags.join(' ')) && /999/.test(night.zh.flags.join(' ')), 'night card: routes an emergency to 999 in its own flags');
ok(/exact address/.test(nEn) && /floor and room/.test(nEn) && /phone number/.test(nEn) && /operator’s questions/.test(nEn) && /事發地址/.test(nZh) && /聯絡電話/.test(nZh), 'night card: what to tell 999 (FSD: address, phone, what is wrong, follow the questions)');
ok(/evening, on Sundays and on public holidays/.test(nEn) && /夜間、星期日同公眾假期/.test(nZh) && /2026/.test(nEn), 'night card: HA Family Medicine Clinics with evening / Sunday / holiday sessions (2026 list)');
ok(/public or private clinic/.test(nEn) && /公立或者私家診所/.test(nZh), 'night card: HA asks non-emergencies to use a clinic');
// the step 5 finding stays true on the page: 2112 9900 is described as pre-recorded information, never as a nurse line
ok(/2112 9900/.test(nEn) && /pre-recorded/.test(nEn) && /預錄/.test(nZh) && /no official 24-hour nurse/i.test(nEn) && /搵唔到香港有官方嘅 24 小時護士/.test(nZh), 'night card: no official HK 24-hour nurse line; the FHS hotline is pre-recorded information');
ok(!C.CARDS.some(c => /2112 9900/.test(c.en.know.join(' ')) && /2112 9900[^.]*nurse/.test(c.en.know.join(' '))), 'no card calls the FHS information hotline a nurse line');
const ca = C.CARDS.find(c => c.id === 'ca-811-nurse-line') || { hall: '', sources: [], checked: '', en: { gist: '', know: [], flags: [] }, zh: { gist: '', know: [], flags: [] } };
const caEn = ca.en.gist + ' ' + ca.en.know.join(' '), caZh = ca.zh.gist + ' ' + ca.zh.know.join(' ');
ok(ca.hall === 'bing' && ca.checked === '2026-12-10', 'Canada 811 card: sits in 病, carries the re-check date');
// step 7: each jurisdiction named on the card has its own line, in EN and 繁中, sourced to its own official host (one source per jurisdiction)
const CA_JUR = [['British Columbia', '卑詩省', 'healthlinkbc.ca'], ['Alberta', '亞省', 'albertahealthservices.ca'], ['Quebec', '魁北克', 'quebec.ca'], ['Nova Scotia', '新斯科舍省', 'novascotia.ca'],
  ['Ontario', '安大略省', 'ontario.ca'], ['Saskatchewan', '薩斯喀徹溫省', 'saskatchewan.ca'], ['Manitoba', '緬尼托巴省', 'gov.mb.ca'], ['New Brunswick', '紐賓士域省', 'gnb.ca'],
  ['Newfoundland and Labrador', '紐芬蘭與拉布拉多省', 'gov.nl.ca'], ['Yukon', '育空', 'yukon.ca'], ['Northwest Territories', '西北地區', 'gov.nt.ca'],
  // step 8: PEI (its Find Health Care page loaded that day) and Nunavut (its Department of Health page) — every province and territory now
  ['Prince Edward Island', '愛德華王子島', 'princeedwardisland.ca'], ['Nunavut', '努納武特', 'gov.nu.ca']];
const onHost = (u, h) => new RegExp('^https://([a-z0-9-]+\\.)*' + h.replace(/\./g, '\\.') + '/').test(u);
ok(ca.sources.length === CA_JUR.length && CA_JUR.every(j => ca.sources.filter(s => onHost(s.url, j[2])).length === 1), 'Canada 811 card: each jurisdiction sourced to its own official page, one each (' + CA_JUR.length + ')');
CA_JUR.forEach((j, i) => ok(ca.en.know[i] && ca.en.know[i].startsWith(j[0] + ' — ') && ca.zh.know[i] && ca.zh.know[i].startsWith(j[1] + '——'), 'Canada 811 card: ' + j[0] + ' has its own line (EN + 繁中)'));
ok(/911/.test(ca.en.flags.join(' ')) && /911/.test(ca.zh.flags.join(' ')) && /not 811/.test(ca.en.flags.join(' ')) && /唔係 811/.test(ca.zh.flags.join(' ')), 'Canada 811 card: an emergency is 911, not 811 (EN + 繁中)');
ok(/not for emergencies/.test(ca.en.gist) && /唔係緊急電話/.test(ca.zh.gist), 'Canada 811 card: 811 is not an emergency line');
ok(['British Columbia', 'Alberta', 'Quebec', 'Nova Scotia'].every(p => caEn.includes(p)) && ['卑詩省', '亞省', '魁北克', '新斯科舍省'].every(p => caZh.includes(p)), 'Canada 811 card: the four provinces checked (EN + 繁中)');
ok(/24 hours a day, 7 days a week/.test(caEn) && /5 pm to 9 am/.test(caEn) && /130 languages/.test(caEn) && /130 種語言/.test(caZh), 'Canada 811 card: HealthLink BC — nurses 24/7, pharmacists 5 pm–9 am, 130+ languages');
ok(/240 languages/.test(caEn) && /240 種語言/.test(caZh), 'Canada 811 card: Alberta Health Link — 240+ languages');
ok(/365 days a year/.test(caEn) && /Cree Territory of James Bay or Nunavik/.test(caEn) && /365 日/.test(caZh) && /Nunavik/.test(caZh), 'Canada 811 card: Info-Santé — 24h / 365 days, not in Cree Territory of James Bay or Nunavik');
ok(/125 languages including Cantonese/.test(caEn) && /廣東話/.test(caZh) && /7‑1‑1/.test(caEn), 'Canada 811 card: Nova Scotia — 125+ languages incl. Cantonese, TTY 7-1-1');
// step 8: all 13 provinces and territories are on the card; no line says a jurisdiction could not be read any more
ok(CA_JUR.length === 13 && ca.en.know.length === 13 && ca.zh.know.length === 13 && !/could not read an official page/.test(caEn) && !/讀唔到/.test(caZh), 'Canada 811 card: all 13 provinces and territories, no unread line left');
const pei = ca.en.know.find(k => k.startsWith('Prince Edward Island')) || '', nu = ca.en.know.find(k => k.startsWith('Nunavut')) || '';
ok(/registered nurse 24 hours a day, seven days a week/.test(pei) && /TTY 7‑1‑1/.test(pei), 'Canada 811 card: PEI 8-1-1 — registered nurse 24/7, TTY 7-1-1 (Health PEI Find Health Care)');
ok(/no 811 nurse line/.test(nu) && /community health centres/i.test(nu) && !/\d{3}/.test(nu.replace(/811/g, '')) && /冇列出 811/.test(ca.zh.know.find(k => k.startsWith('努納武特')) || ''), 'Canada 811 card: Nunavut — no 811 line listed, contact the community health centre, no invented number');
const mb = ca.en.know.find(k => k.startsWith('Manitoba')) || '';
ok(/not 811/.test(mb) && /204‑788‑8200/.test(mb) && /1‑888‑315‑9257/.test(mb), 'Canada 811 card: Manitoba is Health Links–Info Santé, not 811 (as the province lists it)');
ok(/registered nurse day or night/.test(caEn) && /TTY 7‑1‑1\) or chat online/.test(caEn), 'Canada 811 card: Ontario Health811 — registered nurse day or night, TTY 7-1-1, online chat');
ok(/100 languages/.test(caEn) && /1‑877‑800‑0002/.test(caEn) && /psychiatric nurses/.test(caEn), 'Canada 811 card: Saskatchewan HealthLine — RN / RPN / RSW, 100+ languages, fallback number');
ok(/Medicare card/.test(caEn) && /10 minutes/.test(caEn) && /Medicare 卡/.test(caZh), 'Canada 811 card: New Brunswick Tele-Care — about 10 minutes, no Medicare card needed');
ok(/no toll-free line/.test(caEn) && /long-distance charges/.test(caEn) && /長途/.test(caZh), 'Canada 811 card: Yukon — no toll-free line, charges may apply');
ok(/1‑844‑259‑1793/.test(caEn) && /over 200 others/.test(caEn) && /1‑888‑709‑2929/.test(caEn), 'Canada 811 card: NWT (1-844-259-1793, 200+ languages) and NL (1-888-709-2929)');
ok(![ca.en, ca.zh].some(t => t.know.concat(t.gist).some(k => /\d-\d{3}-\d{3}-\d{4}|\d{3}-\d{3}-\d{4}/.test(k))), 'Canada 811 card: phone numbers use non-breaking hyphens (no split at 375px)');
[['https://health811.ontario.ca/x', 'https://ontario.ca.example/x'], ['https://www.saskatchewan.ca/x', 'https://notsaskatchewan.ca/x'], ['https://www.gov.mb.ca/health/', 'https://gov.mb.ca.evil.example/x'],
 ['https://www.gnb.ca/en/x', 'https://evilgnb.ca/x'], ['https://www.gov.nl.ca/hcs/', 'https://fakegov.nl.ca/x'], ['https://yukon.ca/en/811', 'https://yukon.ca-help.example/x'], ['https://www.hss.gov.nt.ca/en/x', 'https://hssgov.nt.ca/x'],
 ['https://www.hkfsd.gov.hk/eng/', 'https://hkfsd.gov.hk.example/x'], ['https://www.healthlinkbc.ca/x', 'https://healthlinkbc.ca.evil.example/x'], ['https://www.albertahealthservices.ca/x', 'https://albertahealthservices.ca-help.example/x'],
 ['https://www.quebec.ca/en/x', 'https://notquebec.ca/x'], ['https://811.novascotia.ca/', 'https://novascotia.ca.example/x'],
 ['https://www2.gov.bc.ca/gov/x', 'https://fakegov.bc.ca/x'], ['https://myhealth.alberta.ca/account', 'https://notalberta.ca/x'], ['https://www.alberta.ca/x', 'https://alberta.ca.evil.example/x'],
 ['https://www.princeedwardisland.ca/en/x', 'https://princeedwardisland.ca-help.example/x'], ['https://www.gov.nu.ca/en/x', 'https://evilgov.nu.ca/x']].forEach(([good, bad]) =>
  ok(C.isAuthority(good) && !C.isAuthority(bad), 'Canada / step 6 host ' + new URL(good).hostname + ' counts as a source authority; look-alike ' + new URL(bad).hostname + ' does not'));
// step 7: Canada's referral / waitlist layer — finding a family doctor through each province's central registry (decision 3's second half)
const fd = C.CARDS.find(c => c.id === 'ca-family-doctor') || { hall: '', sources: [], checked: '', en: { gist: '', know: [], flags: [], ask: [] }, zh: { gist: '', know: [], flags: [], ask: [] } };
const fdEn = fd.en.gist + ' ' + fd.en.know.join(' '), fdZh = fd.zh.gist + ' ' + fd.zh.know.join(' ');
ok(fd.hall === 'lao' && fd.checked === '2026-12-10', 'family doctor card: sits in 老 (for yourself or a parent), carries the re-check date');
const FD_JUR = [['British Columbia', '卑詩省', 'healthlinkbc.ca'], ['Ontario', '安大略省', 'ontario.ca'], ['Quebec', '魁北克', 'quebec.ca'], ['Nova Scotia', '新斯科舍省', 'novascotia.ca'], ['Manitoba', '緬尼托巴省', 'gov.mb.ca'],
  // step 8: Alberta from Alberta Health Services' own page (not the PCN-run site), PEI from Health PEI's Find Health Care page
  ['Alberta', '亞省', 'albertahealthservices.ca'], ['Prince Edward Island', '愛德華王子島', 'princeedwardisland.ca']];
ok(fd.sources.length === FD_JUR.length && FD_JUR.every(j => fd.sources.filter(s => onHost(s.url, j[2])).length === 1), 'family doctor card: each province sourced to its own official page, one each');
FD_JUR.forEach((j, i) => ok(fd.en.know[i] && fd.en.know[i].startsWith(j[0] + ' — ') && fd.zh.know[i] && fd.zh.know[i].startsWith(j[1] + '——'), 'family doctor card: ' + j[0] + ' has its own line (EN + 繁中)'));
ok(!/Saskatchewan|Nunavut\b|Yukon|Northwest|New Brunswick|Newfoundland/.test(fdEn) && !/努納武特|薩斯喀徹溫|育空|西北地區/.test(fdZh), 'family doctor card: names no province whose official registry page was not read');
ok(fd.sources.every(s => !/albertafindaprovider|albertafindadoctor/.test(s.url)), 'family doctor card: Alberta sourced to Alberta Health Services, never the finder site itself');
const fdAb = fd.en.know.find(k => k.startsWith('Alberta')) || '', fdPei = fd.en.know.find(k => k.startsWith('Prince Edward Island')) || '';
ok(/not a waiting list but a search/.test(fdAb) && /share your information/.test(fdAb) && /Health Link 811/.test(fdAb) && /唔係輪候名單/.test(fd.zh.know.join(' ')), 'family doctor card: Alberta is a search, not a waiting list (said in EN + 繁中)');
ok(/Provincial Patient Registry/.test(fdPei) && /Maple/.test(fdPei) && /Provincial Patient Registry/.test(fd.zh.know.join(' ')), 'family doctor card: PEI Provincial Patient Registry, Maple while waiting');
ok(/911/.test(fd.en.flags.join(' ')) && /911/.test(fd.zh.flags.join(' ')) && /do not wait for a family doctor/.test(fd.en.flags[0]) && /唔好等家庭醫生/.test(fd.zh.flags[0]), 'family doctor card: an emergency is 911, never a wait for the list (EN + 繁中)');
ok(/not care/.test(fd.en.gist) && /唔等於有人睇/.test(fd.zh.gist), 'family doctor card: being on the list is not care');
ok(/Personal Health Number/.test(fdEn) && /under five minutes/.test(fdEn) && /original date/.test(fdEn) && /PHN/.test(fdZh) && /原本登記日期/.test(fdZh), 'family doctor card: BC Health Connect Registry (PHN, <5 min, clinic waitlists keep their date)');
ok(/Care Connector/.test(fdEn) && /urgent needs are matched first/.test(fdEn) && /valid Ontario health card/.test(fdEn) && /referral letter/.test(fdEn) && /轉介信/.test(fdZh), 'family doctor card: Ontario Health Care Connect (Care Connector, urgent first, health card, referral letter)');
ok(/GAMF/.test(fdEn) && /15 April 2024/.test(fdEn) && /2024 年 4 月 15 日/.test(fdZh), 'family doctor card: Quebec GAMF, SNP care since 15 April 2024');
ok(/Monday to Friday, 10 am to 6 pm/.test(fdEn) && /no Nova Scotia health card/.test(fdEn) && /refer you to a specialist/.test(fdEn) && /轉介專科/.test(fdZh), 'family doctor card: Nova Scotia NFPR (811 Mon–Fri 10–6, VirtualCareNS can refer to a specialist)');
ok(/1‑866‑690‑8260/.test(fdEn) && /1‑866‑690‑8260/.test(fdZh), 'family doctor card: Manitoba Family Doctor Finder number (non-breaking hyphens)');
ok(/refer me to a specialist/.test(fd.en.ask.join(' ')) && /轉介專科/.test(fd.zh.ask.join(' ')), 'family doctor card: asks who refers to a specialist without a family doctor (the referral layer)');
// step 8: Canada's records layer — how a person sees their own test results and records, one line per province, each from its own official page
const rc = C.CARDS.find(c => c.id === 'ca-health-records') || { hall: '', sources: [], checked: '', en: { gist: '', know: [], flags: [], ask: [] }, zh: { gist: '', know: [], flags: [], ask: [] } };
const rcEn = rc.en.gist + ' ' + rc.en.know.join(' '), rcZh = rc.zh.gist + ' ' + rc.zh.know.join(' ');
ok(rc.hall === 'bing' && rc.checked === '2026-12-10', 'records card: sits in 病, carries the re-check date');
const RC_JUR = [['British Columbia', '卑詩省', 'gov.bc.ca'], ['Alberta', '亞省', 'alberta.ca'], ['Quebec', '魁北克', 'quebec.ca'], ['Ontario', '安大略省', 'ontario.ca'], ['Nova Scotia', '新斯科舍省', 'novascotia.ca'],
  ['Saskatchewan', '薩斯喀徹溫省', 'saskatchewan.ca'], ['New Brunswick', '紐賓士域省', 'gnb.ca'], ['Newfoundland and Labrador', '紐芬蘭與拉布拉多省', 'gov.nl.ca', 'nlhealthservices.ca'],
  // step 9: the records gaps — each added only with its own official page on seeing or requesting your own records (Nunavut: none found)
  ['Manitoba', '緬尼托巴省', 'gov.mb.ca'], ['Prince Edward Island', '愛德華王子島', 'princeedwardisland.ca'], ['Yukon', '育空', 'yukon.ca'], ['Northwest Territories', '西北地區', 'gov.nt.ca']];
ok(RC_JUR.every(j => j.slice(2).every(h => rc.sources.some(s => onHost(s.url, h)))) && rc.sources.every(s => RC_JUR.some(j => j.slice(2).some(h => onHost(s.url, h)))), 'records card: every jurisdiction sourced to its own official host(s), and no other source');
RC_JUR.forEach((j, i) => ok(rc.en.know[i] && rc.en.know[i].startsWith(j[0] + ' — ') && rc.zh.know[i] && rc.zh.know[i].startsWith(j[1] + '——'), 'records card: ' + j[0] + ' has its own line (EN + 繁中)'));
const rcLast = rc.en.know[RC_JUR.length] || '', rcLastZh = rc.zh.know[RC_JUR.length] || '';
ok(rc.en.know.length === RC_JUR.length + 1 && rcLast.startsWith('Nunavut: we did not find an official page') && rcLastZh.startsWith('努納武特：') && /did not find an official page/.test(rcLast) && !/\d{3}/.test(rcLast) && /搵唔到/.test(rcLastZh), 'records card: Nunavut (no page found) named only as not listed, with no number or service claim');
ok(!/Nunavut\b/.test(rc.en.title + rc.en.gist + rc.en.know.slice(0, RC_JUR.length).join(' ')), 'records card: no claim about a jurisdiction whose page was not read');
ok(/right to ask for a copy/.test(rc.en.gist) && /有權申請/.test(rc.zh.gist), 'records card: without a portal you can still ask for a copy (EN + 繁中)');
ok(/not a diagnosis/.test(rc.en.gist) && /唔等於診斷/.test(rc.zh.gist) && /ranges differ between labs/.test(rc.en.gist), 'records card: out of range is not a diagnosis; ranges differ between labs');
ok(/911/.test(rc.en.flags[0]) && /do not wait for a result/.test(rc.en.flags[0]) && /911/.test(rc.zh.flags[0]) && /唔好等結果/.test(rc.zh.flags[0]), 'records card: an emergency is 911, never a wait for a result (EN + 繁中)');
ok(/back to 2020/.test(rcEn) && /2 to 3 days/.test(rcEn) && /September 2023/.test(rcEn) && /2020/.test(rcZh), 'records card: BC Health Gateway (labs back to 2020, 2–3 days, imaging since Sept 2023)');
ok(/My Personal Records/.test(rcEn) && /Alberta\.ca Account/.test(rcEn) && /MyChart/.test(rcEn), 'records card: Alberta MyHealth Alberta Account (My Personal Records, MyChart, Alberta.ca Account)');
ok(/14 or over/.test(rcEn) && /1 December 2026/.test(rcEn) && /without delay/.test(rcEn) && /after 7 days/.test(rcEn) && /2026 年 12 月 1 日/.test(rcZh), 'records card: Québec Health Booklet (14+, labs without delay since 1 Dec 2026, pathology / imaging 7 days)');
ok(/OLIS/.test(rcEn) && /does not describe a portal for patients/.test(rcEn) && /1‑800‑291‑1405/.test(rcEn), 'records card: Ontario — OLIS is for providers; no patient portal claimed; ServiceOntario consent line');
ok(/25 June 2026/.test(rcEn) && /within 24 hours/.test(rcEn) && /14 days after/.test(rcEn) && /24 小時/.test(rcZh), 'records card: Nova Scotia YourHealthNS (24 h labs since 25 June 2026, imaging 14 days)');
ok(/MySaskHealthRecord/.test(rcEn) && /MyHealthNB/.test(rcEn) && /registration code|get a code/.test(rcEn) && /MyGovNL/.test(rcEn) && /16 and over/.test(rcEn), 'records card: Saskatchewan, New Brunswick (registration code), NL (MyGovNL, 16+)');
// step 9: fresher sources — Saskatchewan's 2024 release (not 2023), NL's MyChart move (29 April 2026) from NL Health Services
ok(rc.sources.some(s => /saskatchewan\.ca\/government\/news-and-media\/2024\//.test(s.url)) && !rc.sources.some(s => /\/2023\//.test(s.url)) && /14 or older/.test(rcEn) && /SGI/.test(rcEn) && /2018/.test(rcEn) && /2018/.test(rcZh), 'records card: Saskatchewan from its 2024 release (14+, SGI ID, surgeries from 2018)');
ok(/MyChart since 29 April 2026/.test(rcEn) && /2026 年 4 月 29 日/.test(rcZh) && /before your provider has reviewed them/.test(rcEn) && /activation code/.test(rcEn) && /1‑833‑961‑3750/.test(rcEn), 'records card: NL MyHealthNL on MyChart since 29 April 2026 (results may show before review, activation code, help line)');
// step 9: the four gaps filled, each with the fact its own page states
const rcLine = n => rc.en.know.find(k => k.startsWith(n + ' — ')) || '';
ok(/no central place/.test(rcLine('Manitoba')) && /24 hours/.test(rcLine('Manitoba')) && /72 hours/.test(rcLine('Manitoba')) && /30 days/.test(rcLine('Manitoba')) && /Personal Health Information Act/.test(rcLine('Manitoba')), 'records card: Manitoba — no central record; ask the facility; PHIA 24 h / 72 h / 30 days');
ok(/Request to Access or Disclose Personal Health Information/.test(rcLine('Prince Edward Island')) && /Health PEI/.test(rcLine('Prince Edward Island')) && !/811|24\/7/.test(rcLine('Prince Edward Island')), 'records card: PEI — the online request form, by Health PEI facility; no service claim beyond it');
ok(/Access to Information Office/.test(rcLine('Yukon')) && /healthaccess@yukon\.ca/.test(rcLine('Yukon')) && /867‑667‑5919/.test(rcLine('Yukon')), 'records card: Yukon — HSS Access to Information Office, healthaccess@yukon.ca, 867-667-5919');
ok(/two pieces of government ID/.test(rcLine('Northwest Territories')) && /under \$100/.test(rcLine('Northwest Territories')) && /1‑855‑846‑9601/.test(rcLine('Northwest Territories')), 'records card: NWT — form, two IDs, no fee under $100, Office of Client Experience');
ok(C.isAuthority('https://nlhealthservices.ca/news/x') && !C.isAuthority('https://nlhealthservices.ca.evil.example/x') && !C.isAuthority('https://fakenlhealthservices.ca/x'), 'NL Health Services host counts as a source authority; look-alikes do not');
// step 9: Canada's specialist referral and its wait — carded only because at least two provinces' own pages explain it; each named province
// has its own line (EN + 繁中) and its own official source, and nothing is claimed for the provinces whose page was not read
const sp = C.CARDS.find(c => c.id === 'ca-specialist-referral') || { hall: '', sources: [], checked: '', en: { title: '', gist: '', know: [], flags: [], ask: [] }, zh: { title: '', gist: '', know: [], flags: [], ask: [] } };
const spLine = n => sp.en.know.find(k => k.startsWith(n + ' — ')) || '';
ok(sp.hall === 'lao' && sp.checked === '2026-12-10', 'specialist card: sits in 老 (for yourself or a parent, like the HK referral card), carries the re-check date');
const SP_JUR = [['Ontario', '安大略省', 'ontario.ca'], ['British Columbia', '卑詩省', 'gov.bc.ca'], ['Quebec', '魁北克', 'quebec.ca'], ['Nova Scotia', '新斯科舍省', 'novascotia.ca'], ['Saskatchewan', '薩斯喀徹溫省', 'saskatchewan.ca'],
  // step 10: three more, each only from its own page — Alberta (Primary Care Alberta's FAST page), Manitoba (its wait-time page), NL (NL Health Services)
  ['Alberta', '亞省', 'primarycarealberta.ca'], ['Manitoba', '緬尼托巴省', 'gov.mb.ca'], ['Newfoundland and Labrador', '紐芬蘭與拉布拉多省', 'nlhealthservices.ca'],
  // step 11: two territories, each only from its own patient-facing document — NWT (HSS quick guide, April 2026), Nunavut (Health policy, January 2024)
  ['Northwest Territories', '西北地區', 'hss.gov.nt.ca'], ['Nunavut', '努納武特', ['gov.nu.ca', 'assembly.nu.ca']]];
// step 12: a jurisdiction may cite more than one of its own official hosts (Nunavut: its Department of Health's report tabled at its Legislative Assembly)
const spOnJur = (u, j) => [].concat(j[2]).some(h => onHost(u, h));
ok(SP_JUR.length >= 2 && SP_JUR.every(j => sp.sources.some(s => onHost(s.url, [].concat(j[2])[0]))) && sp.sources.every(s => SP_JUR.some(j => spOnJur(s.url, j))), 'specialist card: at least two provinces, each sourced to its own official host, and no other source');
SP_JUR.forEach((j, i) => ok(sp.en.know[i] && sp.en.know[i].startsWith(j[0] + ' — ') && sp.zh.know[i] && sp.zh.know[i].startsWith(j[1] + '——'), 'specialist card: ' + j[0] + ' has its own line (EN + 繁中)'));
const spLast = sp.en.know[SP_JUR.length] || '';
ok(sp.en.know.length === SP_JUR.length + 1 && spLast.startsWith('Other provinces and territories: we did not find an official page') && !/\d/.test(spLast) && /搵唔到/.test(sp.zh.know[SP_JUR.length] || ''), 'specialist card: the unread provinces are only named as not listed, with no number or claim');
ok(!/New Brunswick|Prince Edward|Yukon/.test(sp.en.title + sp.en.gist + sp.en.know.join(' ')) && !/紐賓士域|愛德華王子島|育空/.test(sp.zh.title + sp.zh.gist + sp.zh.know.join(' ')), 'specialist card: no claim about a province or territory whose page was not read (New Brunswick, PEI, Yukon)');
// step 11: the Northwest Territories and Nunavut, each with the fact its own document states
ok(/nearest place that offers it/.test(spLine('Northwest Territories')) && /Medical Travel Benefit Application Form/.test(spLine('Northwest Territories')) && /each follow-up appointment needs its own approval/.test(spLine('Northwest Territories')) && /60 days/.test(spLine('Northwest Territories')) && /60 日/.test(sp.zh.know[SP_JUR.findIndex(j => j[0] === 'Northwest Territories')] || ''), 'specialist card: NWT — referral to the nearest place, the provider applies for prior approval, each follow-up approved, 60-day appeal (EN + 繁中)');
ok(/valid referral from a Nunavut practitioner/.test(spLine('Nunavut')) && /nearest approved centre/.test(spLine('Nunavut')) && /used first/.test(spLine('Nunavut')) && /client travel agreement/.test(spLine('Nunavut')) && !/\d{3}[‑-]\d/.test(spLine('Nunavut')) && /最近嘅認可中心/.test(sp.zh.know[SP_JUR.findIndex(j => j[0] === 'Nunavut')] || ''), 'specialist card: Nunavut — a Nunavut practitioner’s referral, the nearest approved centre, other insurance first, no phone number claimed (EN + 繁中)');
// step 12: the Nunavut line's policy is past the sunset its own Department named; the line says so and cites that report, and no newer policy is claimed
const nuZh = sp.zh.know[SP_JUR.findIndex(j => j[0] === 'Nunavut')] || '';
ok(/published in January 2024/.test(spLine('Nunavut')) && /ends on 31 March 2026/.test(spLine('Nunavut')) && /revised policy is expected in 2026/.test(spLine('Nunavut')) && /could not read a newer one/.test(spLine('Nunavut')) && /community health centre/.test(spLine('Nunavut')) && /2024 年 1 月公布/.test(nuZh) && /2026 年 3 月 31 日屆滿/.test(nuZh) && /讀唔到較新嘅版本/.test(nuZh) && /健康中心確認/.test(nuZh), 'specialist card: Nunavut — says the January 2024 policy sunsets 31 March 2026 and no newer one was read; confirm with the health centre (EN + 繁中)');
ok(sp.sources.some(s => /^https:\/\/assembly\.nu\.ca\/sites\/default\/files\/2025-09\/TD-454-6.*Medical%20Travel%20Policy%20Review%20WWH\.pdf$/.test(s.url)) && sp.sources.filter(s => onHost(s.url, 'assembly.nu.ca')).length === 2, 'specialist card: the sunset claim cites the Department of Health report itself (assembly.nu.ca, August 2025); its only other Assembly source is the step 14 Hansard');
ok(C.isAuthority('https://assembly.nu.ca/sites/default/files/x.pdf') && !C.isAuthority('https://assembly.nu.ca.evil.example/x') && !C.isAuthority('https://fakeassembly.nu.ca/x') && !C.isAuthority('https://nu.ca/x'), 'Legislative Assembly of Nunavut host counts as a source authority; look-alikes and the bare parent do not');
ok(sp.sources.some(s => /2024-01\/Medical%20Travel%20Clients/.test(s.url)) && sp.sources.some(s => /quick-guide-accessing-medical-travel-supports-nwt\.pdf$/.test(s.url)), 'specialist card: the territories cite their patient-facing documents (Nunavut 2024 policy, NWT quick guide), not the provider referral form');
ok(/priority from 1 to 4/.test(spLine('Ontario')) && /priority 1 is an emergency/.test(spLine('Ontario')) && /cancellation list/.test(spLine('Ontario')), 'specialist card: Ontario — two tracked waits, priority 1–4 (1 = emergency), cancellation list');
ok(/booking form/.test(spLine('British Columbia')) && /within 2 weeks to within 26 weeks/.test(spLine('British Columbia')) && /兩星期內到 26 星期內/.test(sp.zh.know[1] || ''), 'specialist card: BC — booking form to the health authority, adult priorities 2–26 weeks');
ok(/CRDS/.test(spLine('Quebec')) && /3 days to 12 months/.test(spLine('Quebec')) && /Axelle/.test(spLine('Quebec')) && /never asks for personal information or sends links/.test(spLine('Quebec')) && /3 日到 12 個月/.test(sp.zh.know[2] || ''), 'specialist card: Quebec — CRDS, 3 days to 12 months, Axelle never asks for personal information or sends links');
// step 10: Quebec's CRDS list re-checked (26 specialties on the page, not three); Alberta, Manitoba and NL, each with the fact its own page states
ok(/lists 26 specialties/.test(spLine('Quebec')) && /geriatrics/.test(spLine('Quebec')) && /26 個專科/.test(sp.zh.know[2] || ''), 'specialist card: Quebec — the page lists 26 CRDS specialties (EN + 繁中)');
ok(/FAST/.test(spLine('Alberta')) && /central intake/.test(spLine('Alberta')) && /1‑833‑553‑3278/.test(spLine('Alberta')) && /status of a referral/.test(spLine('Alberta')) && /1‑833‑553‑3278/.test(sp.zh.know[SP_JUR.findIndex(j => j[0] === 'Alberta')] || ''), 'specialist card: Alberta — FAST central intake, referral status line 1-833-553-3278 (non-breaking hyphens, EN + 繁中)');
ok(/wait 1/.test(spLine('Manitoba')) && /wait 2/.test(spLine('Manitoba')) && /but not wait 1/.test(spLine('Manitoba')) && /Emergencies are not put on a wait list/.test(spLine('Manitoba')), 'specialist card: Manitoba — wait 1 / wait 2, the dashboard shows wait 2 only, emergencies not wait-listed');
ok(/cataract/.test(spLine('Newfoundland and Labrador')) && /hip and knee/.test(spLine('Newfoundland and Labrador')) && /one waitlist/.test(spLine('Newfoundland and Labrador')) && /next available surgeon/.test(spLine('Newfoundland and Labrador')) && /For other specialties, ask/.test(spLine('Newfoundland and Labrador')), 'specialist card: NL — central intake for cataract and hip / knee only; other specialties: ask');
ok(C.isAuthority('https://www.primarycarealberta.ca/page14225.aspx') && !C.isAuthority('https://primarycarealberta.ca.evil.example/x') && !C.isAuthority('https://fakeprimarycarealberta.ca/x'), 'Primary Care Alberta host counts as a source authority; look-alikes do not');
ok(/pooled referrals/.test(spLine('Nova Scotia')) && /48 hours/.test(spLine('Nova Scotia')), 'specialist card: Nova Scotia — pooled referrals, cancel 48 hours ahead');
ok(/any surgeon in the province/.test(spLine('Saskatchewan')) && /Specialist Directory/.test(spLine('Saskatchewan')) && /surgical care co-ordinator/.test(spLine('Saskatchewan')), 'specialist card: Saskatchewan — any surgeon in the province, Specialist Directory, surgical care co-ordinator');
ok(/911/.test(sp.en.flags[0]) && /do not wait for the specialist appointment/.test(sp.en.flags[0]) && /911/.test(sp.zh.flags[0]) && /唔好等專科預約/.test(sp.zh.flags[0]), 'specialist card: an emergency is 911, never a wait for the appointment (EN + 繁中)');
ok(/referral can be updated/.test(sp.en.flags[1]) && /811/.test(sp.en.flags[1]) && /更新轉介/.test(sp.zh.flags[1]), 'specialist card: a change while waiting goes back to the family doctor (referral updated) or 811');
ok(/refer me to a specialist/.test(fd.en.ask.join(' ')) && !!C.CARDS.find(c => c.id === 'ca-family-doctor') && C.CARDS.findIndex(c => c.id === 'ca-specialist-referral') === C.CARDS.findIndex(c => c.id === 'ca-family-doctor') + 1, 'specialist card: follows the family-doctor card that asks who refers you');
ok(![sp.en, sp.zh].some(t => t.know.concat(t.gist).some(k => /\d-\d{3}-\d{3}-\d{4}|\d{3}-\d{3}-\d{4}/.test(k))), 'specialist card: phone numbers use non-breaking hyphens (no split at 375px)');
ok(C.isAuthority('https://swt.hlth.gov.bc.ca/StepsToScheduledSurgery.xhtml') && C.isAuthority('https://waittimes.novascotia.ca/x') && !C.isAuthority('https://swt.hlth.gov.bc.ca.evil.example/x') && !C.isAuthority('https://waittimesnovascotia.ca/x'), 'BC and Nova Scotia wait-time sites count as their province\'s host; look-alikes do not');
ok(![rc.en, rc.zh].some(t => t.know.concat(t.gist).some(k => /\d-\d{3}-\d{3}-\d{4}|\d{3}-\d{3}-\d{4}/.test(k))), 'records card: phone numbers use non-breaking hyphens (no split at 375px)');
ok(C.isAuthority('https://www.chp.gov.hk/en/static/24008.html') &&!C.isAuthority('https://chp.gov.hk.example/x') && !C.isAuthority('https://evilchp.gov.hk/x'), 'Centre for Health Protection host counts as a source authority; look-alikes do not');

// --- clinician review record (step 3 decision: named volunteer doctor, MCHK reg. no., date, version read) ---
const R = { by: 'Dr Test Fixture', reg: 'M12345', date: '2026-12-08', version: good.checked };
const withReview = (r) => { const c = JSON.parse(JSON.stringify(good)); c.review = r; return c; };
ok(C.cardProblems(withReview(R), NOW).length === 0, 'review: a complete record passes');
ok(C.cardProblems(withReview(Object.assign({}, R, { reg: '' })), NOW).some(p => /reg/.test(p)), 'review: missing registration number is rejected');
ok(C.cardProblems(withReview(Object.assign({}, R, { reg: '12345' })), NOW).some(p => /reg/.test(p)), 'review: malformed registration number is rejected');
ok(C.cardProblems(withReview(Object.assign({}, R, { by: '' })), NOW).some(p => /by/.test(p)), 'review: anonymous review is rejected');
ok(C.cardProblems(withReview(Object.assign({}, R, { date: '2999-01-01' })), NOW).some(p => /future/.test(p)), 'review: future-dated review is rejected');
ok(C.cardProblems(withReview(Object.assign({}, R, { version: '2026-12-09', date: '2026-12-08' })), NOW).some(p => /newer/.test(p)), 'review: reviewing a version newer than the review date is rejected');
ok(C.cardProblems(withReview({ by: 'Dr X' }), NOW).length >= 3, 'review: a partial record is a defect');
ok(C.reviewState(good) === 'none' && C.reviewState(withReview(R)) === 'current' && C.reviewState(withReview(Object.assign({}, R, { version: '2026-01-01' }))) === 'outdated', 'review state: none / current / outdated');
{
  C.CARDS.push(Object.assign(withReview(R), { id: 'review-fixture' }));
  C.CARDS.push(Object.assign(withReview(Object.assign({}, R, { version: '2026-01-01' })), { id: 'review-old-fixture' }));
  ['en', 'zh'].forEach(l => {
    const h = C.renderHTML(l, NOW);
    const cur = h.slice(h.indexOf('card-review-fixture')), old = h.slice(h.indexOf('card-review-old-fixture'));
    ok(/data-review="current"/.test(cur.slice(0, cur.indexOf('</article>'))) && cur.slice(0, cur.indexOf('</article>')).includes('M12345') && cur.slice(0, cur.indexOf('</article>')).includes('Dr Test Fixture'), l + ': a current review shows the reviewer and reg. no.');
    ok(/data-review="outdated"/.test(old.slice(0, old.indexOf('</article>'))) && /re-review|再覆核/.test(old.slice(0, old.indexOf('</article>'))), l + ': a card changed since review says it awaits re-review');
  });
  C.CARDS.pop(); C.CARDS.pop();
  const bad = Object.assign(withReview({ by: 'Dr X', reg: 'nope' }), { id: 'bad-review-fixture' });
  C.CARDS.push(bad); ok(!C.renderHTML('en', NOW).includes('card-bad-review-fixture'), 'a card with a broken review record is never rendered'); C.CARDS.pop();
}
// no claim of review until a real one exists: the shipped pack's review count and STATUS agree
const reviewedCount = C.CARDS.filter(c => C.reviewState(c) === 'current').length;

// --- rendering ---------------------------------------------------------------------
['en', 'zh'].forEach(l => {
  const html = C.renderHTML(l, NOW);
  ok((html.match(/<article class="card hc"/g) || []).length === PACK, l + ': all ' + PACK + ' cards render');
  C.HALLS.forEach(h => ok(html.includes('id="hall-' + h.id + '"'), l + ': hall anchor ' + h.id));
  ids.forEach(id => ok(html.includes('id="card-' + id + '"'), l + ': deep-link anchor card-' + id));
  ok((html.match(/class="flags"/g) || []).length === PACK, l + ': every card shows red flags');
  const arts = html.split('<article class="card hc"').slice(1);
  ok(arts.length === PACK && arts.every(a => /<p class="sos">[^<]*999[^<]*911/.test(a)), l + ': every card shows HK 999 and Canada 911');
  ok(!/<script/i.test(html), l + ': rendered cards contain no script');
  // T17 (conv-463): a card previews title + gist + emergency line; the full text sits behind one native <details>
  ok(arts.every(a => /^[^]*?<p class="gist">[^<]*<\/p><p class="sos">[^<]*<\/p><details class="more"><summary>[^<]+<\/summary><h5>/.test(a) && (a.match(/<details/g) || []).length === 1 && /<\/details><\/article>/.test(a)), l + ': every card shows gist + emergency line, the rest behind <details class="more">');
  ok(arts.every(a => { const pre = a.split('<details')[0]; return !/class="flags"|<ul>|class="src"/.test(pre); }), l + ': no list, red-flag list or source line outside the collapsed part');
});
const stale = JSON.parse(JSON.stringify(C.CARDS[0])); stale.checked = '2019-01-01';
C.CARDS.push(stale); stale.id = 'stale-fixture';
ok(!C.renderHTML('en', NOW).includes('card-stale-fixture'), 'a stale card is never rendered');
C.CARDS.pop();

// --- page wiring + STATUS ------------------------------------------------------------
const page = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
ok(/<script src="\/cards\.js"><\/script>/.test(page), 'page loads cards.js');
ok(/OpenHealthCards\.renderHTML\(l/.test(page), 'page renders the cards on language switch');
ok(/addEventListener\("hashchange", openHash\)/.test(page) && /openHash\(\);/.test(page) && /details\.more"\); if\(d\) d\.open=true/.test(page), 'a #card- deep link (incl. the Space links) opens the card\'s full text, on load and on hashchange');
ok(/details\.more\[open\]/.test(page) && /opened\.forEach/.test(page), 'switching language keeps open cards open');
ok(/\.hc \.more:not\(\[open\]\)>:not\(summary\)\{display:none\}/.test(page), 'a closed card paints none of its full text (T17 counts painted lines)');
ok(/\.hc:has\(\.more:not\(\[open\]\)\) \.gist\{[^}]*-webkit-line-clamp:8[^}]*overflow:hidden/.test(page), 'a closed card clamps its gist to 8 lines; opening the card unclamps it');
ok(/id="halls"/.test(page) && /href="#hall-sheng"/.test(page) && /href="#hall-si"/.test(page), 'page has the cards container and hall links');
ok(/searchParams\.get\("lang"\)|URLSearchParams\(location\.search\)\.get\("lang"\)/.test(page), 'URL = state: ?lang= is read');
ok(/history\.replaceState/.test(page), 'URL = state: language is written to the URL');
const iMatch = /const I=(\{.*?\});\n/s.exec(page);
ok(!!iMatch, 'i18n block found');
const I = iMatch ? JSON.parse(iMatch[1]) : { en: {}, zh: {} };
ok(Object.keys(I.en).sort().join() === Object.keys(I.zh).sort().join(), 'EN / 繁中 i18n keys match');
ok(new RegExp(C.CARDS.length + ' sourced cards').test(I.en.status) && new RegExp(C.CARDS.length + ' 張').test(I.zh.status), 'STATUS pill matches the shipped pack (' + C.CARDS.length + ' cards)');
ok(/Step 2 \(2026-12-07\)/.test(I.en.statusBody) && /第 2 步（2026-12-07）/.test(I.zh.statusBody), 'STATUS body records step 2');
ok(/Step 3 \(2026-12-10\)/.test(I.en.statusBody) && /第 3 步（2026-12-10）/.test(I.zh.statusBody), 'STATUS body records step 3');
ok(/adult children caring for an aging parent/.test(I.en.statusBody) && /Hong Kong’s health system comes before Canada’s/.test(I.en.statusBody) && /named volunteer doctor/.test(I.en.statusBody) && /opt-in, end-to-end encrypted/.test(I.en.statusBody), 'STATUS records the four grilling decisions (EN)');
ok(/照顧年老父母/.test(I.zh.statusBody) && /先做香港/.test(I.zh.statusBody) && /具名義務醫生/.test(I.zh.statusBody) && /端對端加密/.test(I.zh.statusBody), 'STATUS records the four grilling decisions (繁中)');
ok(/first clinician review is next/.test(I.en.status) && /下一步係第一次臨床覆核/.test(I.zh.status), 'STATUS names the first clinician review next');
ok(/Step 14 done/.test(I.en.status) && /第 14 步完成/.test(I.zh.status) && /Step 4 stays open/.test(I.en.status) && /第 4 步仍然進行中/.test(I.zh.status), 'STATUS pill: step 14 done, step 4 still open');
ok(new RegExp('— ' + PACK + ' sourced cards').test(I.en.status) && new RegExp('— ' + PACK + ' 張有來源嘅卡').test(I.zh.status), 'STATUS pill card count matches the pack (' + PACK + ')');
ok(/Step 5 \(2026-12-10\)/.test(I.en.statusBody) && /第 5 步（2026-12-10）/.test(I.zh.statusBody) && ['Maternal and Child Health Centres', 'A&E triage'].every(x => I.en.statusBody.includes(x)) && ['母嬰健康院', '急症室分流'].every(x => I.zh.statusBody.includes(x)), 'STATUS body records step 5 and names its two cards');
ok(/steps 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13 and 14 are done; step 4 is under way/.test(I.en.statusBody) && /第 1、2、3、5、6、7、8、9、10、11、12、13 同 14 步已完成；第 4 步進行中/.test(I.zh.statusBody), 'STATUS body: which steps are done, step 4 not');
ok(/Step 4 \(under way, 2026-12-10\)/.test(I.en.statusBody) && /第 4 步（進行中，2026-12-10）/.test(I.zh.statusBody), 'STATUS body records step 4 as under way, not done');
ok(['Family Medicine Clinics', 'Elderly Health Care Vouchers', 'palliative care'].every(s => I.en.statusBody.includes(s)) && ['家庭醫學診所', '長者醫療券', '紓緩治療'].every(s => I.zh.statusBody.includes(s)), 'STATUS body names the three caregiver cards');
ok(/under way/.test(I.en.road[3]) && /進行中/.test(I.zh.road[3]), 'ROADMAP marks step 4 under way');
ok(reviewedCount === 0 ? (/No clinician has reviewed/.test(I.en.statusBody) && /未有臨床醫生覆核/.test(I.zh.statusBody)) : !/No clinician has reviewed/.test(I.en.statusBody), 'STATUS review claim matches the pack (' + reviewedCount + ' reviewed)');
ok(!/No content cards are published yet/.test(page) && !/暫時未有內容卡出版/.test(page), 'STATUS no longer claims no cards are published');
ok(/done 2026-12-06/.test(I.en.road[0]) && /完成/.test(I.zh.road[0]), 'ROADMAP marks step 1 done');
ok(/done 2026-12-07/.test(I.en.road[1]) && /2026-12-07 完成/.test(I.zh.road[1]), 'ROADMAP marks step 2 done');
ok(/done 2026-12-10/.test(I.en.road[2]) && /2026-12-10 完成/.test(I.zh.road[2]), 'ROADMAP marks step 3 done');
ok(I.en.road.length === 14 && I.zh.road.length === 14 && /Clinician review/.test(I.en.road[3]) && !/done|完成/.test(I.en.road[3] + I.zh.road[3]), 'ROADMAP names step 4 (clinician review) and does not claim it');
ok(/Hong Kong first/.test(I.en.road[4]) && /new parents/.test(I.en.road[4]) && /3am/.test(I.en.road[4]) && /done 2026-12-10/.test(I.en.road[4]) && /先做香港/.test(I.zh.road[4]) && /新手父母/.test(I.zh.road[4]) && /2026-12-10 完成/.test(I.zh.road[4]), 'ROADMAP step 5 (next audiences, HK first) EN + 繁中, done');
ok(/Canada/.test(I.en.road[5]) && /811/.test(I.en.road[5]) && /vaccine/.test(I.en.road[5]) && /A&E/.test(I.en.road[5]) && /done 2026-12-10/.test(I.en.road[5]) && /加拿大/.test(I.zh.road[5]) && /811/.test(I.zh.road[5]) && /疫苗/.test(I.zh.road[5]) && /急症室/.test(I.zh.road[5]) && /2026-12-10 完成/.test(I.zh.road[5]), 'ROADMAP step 6 (deeper packs, then Canada) EN + 繁中, done');
ok(/Step 6 \(2026-12-10\)/.test(I.en.statusBody) && /第 6 步（2026-12-10）/.test(I.zh.statusBody) && ['Childhood Immunisation Programme', 'antenatal', 'before A&E', '811'].every(x => I.en.statusBody.includes(x)) && ['兒童免疫接種計劃', '產前', '去急症室之前', '811'].every(x => I.zh.statusBody.includes(x)), 'STATUS body records step 6 and names its four cards');
ok(/Canada/.test(I.en.road[6]) && /Ontario/.test(I.en.road[6]) && /family doctor/.test(I.en.road[6]) && /own official page/.test(I.en.road[6]) && /done 2026-12-10/.test(I.en.road[6]) && /加拿大/.test(I.zh.road[6]) && /安大略省/.test(I.zh.road[6]) && /家庭醫生/.test(I.zh.road[6]) && /2026-12-10 完成/.test(I.zh.road[6]), 'ROADMAP step 7 (Canada beyond four provinces, family doctor) EN + 繁中, done');
ok(/Step 7 \(2026-12-10\)/.test(I.en.statusBody) && /第 7 步（2026-12-10）/.test(I.zh.statusBody) && ['Ontario', 'Saskatchewan', 'New Brunswick', 'Newfoundland and Labrador', 'Yukon', 'Northwest Territories', 'Manitoba', 'family doctor'].every(x => I.en.statusBody.includes(x)) && ['安大略省', '薩斯喀徹溫省', '紐賓士域省', '紐芬蘭與拉布拉多省', '育空', '西北地區', '緬尼托巴省', '家庭醫生'].every(x => I.zh.statusBody.includes(x)), 'STATUS body records step 7, the jurisdictions added and the family-doctor card');
ok(/Prince Edward Island and Nunavut are not listed/.test(I.en.statusBody) && /愛德華王子島同努納武特冇列出/.test(I.zh.statusBody), 'STATUS body keeps step 7’s record: PEI and Nunavut were not checked then');
ok(/Canada’s records layer/.test(I.en.road[7]) && /own official page/.test(I.en.road[7]) && /Prince Edward Island and Nunavut/.test(I.en.road[7]) && /done 2026-12-10/.test(I.en.road[7]) && /加拿大紀錄層/.test(I.zh.road[7]) && /愛德華王子島同努納武特/.test(I.zh.road[7]) && /2026-12-10 完成/.test(I.zh.road[7]), 'ROADMAP step 8 (records layer, provinces still unread) EN + 繁中, done');
ok(/Step 8 \(2026-12-10\)/.test(I.en.statusBody) && /第 8 步（2026-12-10）/.test(I.zh.statusBody) && ['Health Gateway', 'MyHealth Alberta Account', 'Québec Health Booklet', 'YourHealthNS', 'MySaskHealthRecord', 'MyHealthNB', 'Prince Edward Island', 'Nunavut', 'Find a Primary Care Provider', 'not a waiting list'].every(x => I.en.statusBody.includes(x)) && ['Health Gateway', '愛德華王子島', '努納武特', '唔係輪候名單', '紀錄'].every(x => I.zh.statusBody.includes(x)), 'STATUS body records step 8: the records card, PEI, Nunavut, Alberta');
ok(/specialist referral/.test(I.en.road[8]) && /at least two provinces/.test(I.en.road[8]) && /records card/.test(I.en.road[8]) && /own official page/.test(I.en.road[8]) && /done 2026-12-10/.test(I.en.road[8]) && /專科轉介/.test(I.zh.road[8]) && /最少兩個省份/.test(I.zh.road[8]) && /紀錄卡/.test(I.zh.road[8]) && /2026-12-10 完成/.test(I.zh.road[8]), 'ROADMAP step 9 (Canada specialist referral + records gaps) EN + 繁中, done');
ok(/Step 9 \(2026-12-10\)/.test(I.en.statusBody) && /第 9 步（2026-12-10）/.test(I.zh.statusBody) && ['Ontario', 'British Columbia', 'Quebec', 'Nova Scotia', 'Saskatchewan', 'CRDS', 'Manitoba', 'Yukon', 'Northwest Territories', 'Nunavut is still not listed', 'MyChart'].every(x => I.en.statusBody.includes(x)) && ['CRDS', '緬尼托巴省', '育空', '西北地區', '努納武特仍然冇列出', 'MyChart'].every(x => I.zh.statusBody.includes(x)), 'STATUS body records step 9 and names its provinces, the records gaps filled, and Nunavut still unlisted');
// step 10: the referral layer in more provinces, the gaps re-checked; the ROADMAP names it, STATUS records what was and was not listed
ok(/more provinces/.test(I.en.road[9]) && /own official page/.test(I.en.road[9]) && /Nunavut/.test(I.en.road[9]) && /CRDS/.test(I.en.road[9]) && /done 2026-12-10/.test(I.en.road[9]) && /再加省份/.test(I.zh.road[9]) && /努納武特/.test(I.zh.road[9]) && /CRDS/.test(I.zh.road[9]) && /2026-12-10 完成/.test(I.zh.road[9]), 'ROADMAP step 10 (referral layer in more provinces, gaps re-checked) EN + 繁中, done');
ok(/Step 10 \(2026-12-10\)/.test(I.en.statusBody) && /第 10 步（2026-12-10）/.test(I.zh.statusBody) && ['Alberta', 'FAST', 'Manitoba', 'wait 2', 'Newfoundland and Labrador', 'central intake', '26 specialties', 'New Brunswick', 'bot wall', 'Nunavut is still not listed on the records card'].every(x => I.en.statusBody.includes(x)) && ['亞省', 'FAST', '緬尼托巴省', 'wait 2', '中央接收', '26 個專科', '紐賓士域省', '努納武特仍然冇列出'].every(x => I.zh.statusBody.includes(x)), 'STATUS body records step 10: the three provinces added, Quebec 26, what stays unlisted and why');
ok((I.en.statusBody.match(/\(21 cards then\)/g) || []).length === 3 && (I.zh.statusBody.match(/（當時共 21 張）/g) || []).length === 3, 'STATUS body: steps 9, 10 and 11 now say "then" (21 cards), step 12 is the one that says "now"');
// step 11: the territories on the specialist card, the walled pages re-checked; the ROADMAP names it, STATUS records what was and was not listed
ok(/still unread/.test(I.en.road[10]) && /own official page/.test(I.en.road[10]) && /Northwest Territories and Nunavut added/.test(I.en.road[10]) && /Yukon still not listed/.test(I.en.road[10]) && /done 2026-12-10/.test(I.en.road[10]) && /西北地區同努納武特/.test(I.zh.road[10]) && /育空仍然冇列出/.test(I.zh.road[10]) && /2026-12-10 完成/.test(I.zh.road[10]), 'ROADMAP step 11 (territories on the referral card, walled pages re-checked) EN + 繁中, done');
ok(/Step 11 \(2026-12-10\)/.test(I.en.statusBody) && /第 11 步（2026-12-10）/.test(I.zh.statusBody) && ['Northwest Territories', 'Nunavut', 'medical travel', '60 days', 'Cloudflare 522', 'Yukon', 'bot walls we did not get around', 'Care Coordination Centre', 'by 2027-12-10 or go'].every(x => I.en.statusBody.includes(x)) && ['西北地區', '努納武特', '醫療交通', '60 日', 'Cloudflare 522', '育空', '冇繞過', 'Care Coordination Centre', '2027-12-10 之前'].every(x => I.zh.statusBody.includes(x)), 'STATUS body records step 11: the two territories added, what stays unlisted and why, NL C3 not cited, PEI records deadline');
// step 12: the walled provinces re-tried, Nunavut's policy freshness; the ROADMAP names it, STATUS records what stays unlisted and the sunset
ok(/walled referral provinces tried again/.test(I.en.road[11]) && /own official page/.test(I.en.road[11]) && /all three still walled and still not listed/.test(I.en.road[11]) && /31 March 2026/.test(I.en.road[11]) && /done 2026-12-10/.test(I.en.road[11]) && /被擋住嘅轉介省份/.test(I.zh.road[11]) && /三個仍然被擋，仍然冇列出/.test(I.zh.road[11]) && /2026 年 3 月 31 日屆滿/.test(I.zh.road[11]) && /2026-12-10 完成/.test(I.zh.road[11]), 'ROADMAP step 12 (walled provinces re-tried, Nunavut policy freshness) EN + 繁中, done');
ok(/Step 12 \(2026-12-10\)/.test(I.en.statusBody) && /第 12 步（2026-12-10）/.test(I.zh.statusBody) && ['Cloudflare 522', 'open.yukon.ca', 'did not get around any of them', 'What We Heard', 'ends on 31 March 2026', 'may be out of date', 'Nunavut is still not listed on the records card'].every(x => I.en.statusBody.includes(x)) && ['Cloudflare 522', 'open.yukon.ca', '一個都冇繞過', 'What We Heard', '2026 年 3 月 31 日屆滿', '可能已過時', '努納武特仍然冇列出'].every(x => I.zh.statusBody.includes(x)), 'STATUS body records step 12: the three walls, none got around, the Nunavut policy sunset and the cited report, Nunavut records still unlisted');
ok(/31 March 2026/.test(I.en.status) && /2026 年 3 月 31 日/.test(I.zh.status) && /Prince Edward Island/.test(I.en.status) && /New Brunswick/.test(I.en.status), 'STATUS pill: names the three still unlisted and the Nunavut policy sunset');
ok(/ten provinces and territories/.test(I.en.status) && /十個省份同地區/.test(I.zh.status) && /Yukon/.test(I.en.status) && /育空/.test(I.zh.status), 'STATUS pill: ten provinces and territories on the referral card, Yukon named as unlisted');
// step 13: the walls and Nunavut's revised policy checked again — still the same day, so the later-day retry is named as moved to step 14, not claimed
ok(/on a later day/.test(I.en.road[12]) && /own official page/.test(I.en.road[12]) && /still the same day/.test(I.en.road[12]) && /moves to step 14/.test(I.en.road[12]) && /all three still walled and still not listed/.test(I.en.road[12]) && /no revised Nunavut policy found/.test(I.en.road[12]) && /done 2026-12-10/.test(I.en.road[12]) && /隔日再試/.test(I.zh.road[12]) && /移去第 14 步/.test(I.zh.road[12]) && /三個仍然被擋，仍然冇列出/.test(I.zh.road[12]) && /搵唔到努納武特修訂政策/.test(I.zh.road[12]) && /2026-12-10 完成/.test(I.zh.road[12]), 'ROADMAP step 13 (walled pages on a later day, Nunavut revised policy) EN + 繁中, done, later-day retry moved to step 14');
ok(/Step 13 \(2026-12-10\)/.test(I.en.statusBody) && /第 13 步（2026-12-10）/.test(I.zh.statusBody) && ['still 2026-12-10', 'moves to step 14', 'Cloudflare 522', 'Radware', '403 bot check', 'did not get around any of them', 'No revised Nunavut medical travel policy could be found', 'byte for byte', 'may be out of date', 'Nunavut is still not listed on the records card', 'by 2027-12-10'].every(x => I.en.statusBody.includes(x)) && ['仍然係 2026-12-10', '移去第 14 步', 'Cloudflare 522', 'Radware', '一個都冇繞過', '搵唔到努納武特修訂後嘅醫療交通政策', '可能已過時', '努納武特仍然冇列出', '2027-12-10 之前'].every(x => I.zh.statusBody.includes(x)), 'STATUS body records step 13: same-day re-check, the three walls, no revised Nunavut policy, Nunavut records still unlisted, PEI records deadline');
// step 13: no revised Nunavut policy was read, so the "may be out of date" sentence and its sunset source must stay on the Nunavut line
ok(/could not read a newer one/.test(spLine('Nunavut')) && /讀唔到較新嘅版本/.test(nuZh) && !/revised (Medical Travel )?policy (took effect|came into force|replaced)/i.test(spLine('Nunavut')) && sp.sources.filter(s => onHost(s.url, 'assembly.nu.ca')).length === 2, 'specialist card: Nunavut — no revised policy claimed; the out-of-date warning and its source stay until one is read');
// step 14 (2026-12-24): a real later day; the walls stand, and the Nunavut line carries the Minister's 3 June 2026 "still under review", cited to Hansard
ok(/real later day/.test(I.en.road[13]) && /own official page/.test(I.en.road[13]) && /all three still walled and still not listed/.test(I.en.road[13]) && /under review on 3 June 2026/.test(I.en.road[13]) && /done 2026-12-24/.test(I.en.road[13]) && /真正隔日再試/.test(I.zh.road[13]) && /三個仍然被擋，仍然冇列出/.test(I.zh.road[13]) && /2026 年 6 月 3 日政策仍然檢討緊/.test(I.zh.road[13]) && /2026-12-24 完成/.test(I.zh.road[13]), 'ROADMAP step 14 (walled pages on a real later day, Nunavut policy review) EN + 繁中, done');
{ const b14 = (I.en.statusBody.split('Step 14 (2026-12-24)')[1] || ''), z14 = (I.zh.statusBody.split('第 14 步（2026-12-24）')[1] || '');
  ok(['Cloudflare 522', 'Radware', '403 bot check', 'did not get around any of them', 'all three stay unlisted', 'no revised Nunavut medical travel policy', 'under a comprehensive review', 'may be out of date', 'Nunavut is still not listed on the records card', 'by 2027-12-10'].every(x => b14.includes(x)) && ['Cloudflare 522', 'Radware', '403', '一個都冇繞過', '三個仍然冇列出', '搵唔到努納武特修訂後嘅醫療交通政策', '全面檢討緊', '可能已過時', '努納武特仍然冇列出', '2027-12-10 之前'].every(x => z14.includes(x)), 'STATUS body records step 14 in its own passage: the three walls, no revised policy, the review, records still unlisted, PEI deadline (EN + 繁中)'); }
ok(/on 3 June 2026 the Minister of Health told the Legislative Assembly the policy was still under review/.test(spLine('Nunavut')) && /2026 年 6 月 3 日，衞生廳長喺立法會表示政策仍然檢討緊/.test(nuZh) && sp.sources.some(s => s.url === 'https://assembly.nu.ca/sites/default/files/2026-06/20260603_Blues_English_0.pdf'), 'specialist card: Nunavut — the 3 June 2026 "still under review" statement is dated, attributed to the Minister and cited to that day\'s Hansard (EN + 繁中)');
ok(C.CARDS.find(c => c.id === 'ca-specialist-referral').en.know.length - 1 === 10, 'STATUS pill "ten" matches the specialist card\'s listed jurisdictions');
ok(/\(20 cards then\)/.test(I.en.statusBody) && /（當時共 20 張）/.test(I.zh.statusBody) && new RegExp('\\(' + PACK + ' cards now\\)').test(I.en.statusBody) && new RegExp('（而家共 ' + PACK + ' 張）').test(I.zh.statusBody), 'STATUS body: only the latest step says "now", and its count matches the pack');
ok(/no official 24-hour nurse line/.test(I.en.statusBody) && /冇官方 24 小時護士熱線/.test(I.zh.statusBody), 'STATUS body keeps the honest gap: no official HK 24-hour nurse line');
ok(/property="og:image" content="https:\/\/openhealth\.dawnstudio\.app\/og\.png"/.test(page) && fs.existsSync(path.join(__dirname, 'og.png')), 'media card (og.png) linked and present');
ok(/rel="canonical"/.test(page), 'canonical link present');
ok(!/class="kicker"|\.kicker\{/.test(page), 'no kicker labels above headings: each section heading speaks once (step 5 design decision)');
ok((page.match(/<h2 data-i18n="(whatH|goalH|roadH|statusH|guardH)"><\/h2>/g) || []).length === 5, 'the five section headings are still there');

// --- design lint T3 (conv-411): installable icons, artwork ~66% centred on black, a maskable one present
{ const man = JSON.parse(fs.readFileSync(path.join(__dirname, 'site.webmanifest'), 'utf8'));
  const png = f => { const b = fs.readFileSync(path.join(__dirname, f)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), type: b[25], md5: crypto.createHash('md5').update(b).digest('hex') }; };
  const mask = man.icons.filter(i => /\bmaskable\b/.test(i.purpose || ''));
  ok(mask.length === 1 && fs.existsSync(path.join(__dirname, mask[0].src.replace(/^\//, ''))), 'T3: site.webmanifest declares one maskable icon and the file exists');
  ok(man.icons.some(i => !i.purpose || /\bany\b/.test(i.purpose)), 'T3: a regular (any) icon is still declared');
  man.icons.forEach(i => { const f = png(i.src.replace(/^\//, '')); ok(i.sizes === f.w + 'x' + f.h && f.type === 2, 'T3: ' + i.src + ' is ' + i.sizes + ' opaque RGB (no transparent surround): ' + f.w + 'x' + f.h + ' type ' + f.type); });
  ok(mask.length && png(mask[0].src.replace(/^\//, '')).md5 !== png('icon-512.png').md5, 'T3: maskable icon is its own artwork (smaller, inside the safe zone), not a copy of icon-512');
  ok(fs.existsSync(path.join(__dirname, 'scripts/make-icons.mjs')), 'T3: icons are rebuildable from scripts/make-icons.mjs'); }

// --- design lint T7 (conv-427): explanations sit behind an ⓘ <details>; the surface keeps one short line
{ const W = t => [...t].reduce((n, ch) => n + (/[　-鿿豈-￯]/.test(ch) ? 2 : 1), 0);
  [['cards', 'cardsLead', 'cardsAboutS', 'cardsIntro'], ['space', 'spaceLead', 'spaceAboutS', 'spaceIntro']].forEach(([sec, lead, sum, body]) => {
    ok(page.includes('<p class="lead-line" data-i18n="' + lead + '"></p><details class="about"><summary data-i18n="' + sum + '"></summary><p data-i18n="' + body + '"></p></details>'), 'T7: #' + sec + ' intro sits inside details.about, only the short lead on the surface');
    ['en', 'zh'].forEach(l => {
      ok(typeof I[l][lead] === 'string' && W(I[l][lead]) < 80, 'T7: ' + l + ' ' + lead + ' stays short (<80 weighted chars): ' + W(I[l][lead] || ''));
      ok(typeof I[l][sum] === 'string' && I[l][sum].length > 0 && typeof I[l][body] === 'string' && W(I[l][body]) > 40, 'T7: ' + l + ' ' + sum + ' label and full ' + body + ' text kept');
    });
  });
  ok(/\.about:not\(\[open\]\)>:not\(summary\)\{display:none\}/.test(page), 'T7: closed details body is display:none (lint measures content-visibility-hidden text as visible)');
  ok(/^Information, not diagnosis\.$/.test(I.en.cardsLead) && /^係資訊，唔係診斷。$/.test(I.zh.cardsLead), 'T7: the medical disclaimer stays on the surface, not hidden in details (care guardrail)');
  ok(/source and the date it was checked/.test(I.en.cardsIntro) && /nothing is sent anywhere/.test(I.en.spaceIntro) && /只存喺呢部裝置/.test(I.zh.spaceIntro), 'T7: moved text kept in full (sources/dates promise, device-only privacy)'); }


// --- the shared Dawn Space module: load the exact pinned bytes, or fail loudly ---------------
// Storage rules come from https://dawnstudio.app/lib/dawn-space/v1/dawn-space.js (repo dawn-studio). This pin
// turns red the moment the shared copy changes, so every change there is re-read here before it is called fine.
// DAWN_SPACE_FILE=<path> tests against a local checkout; DAWN_SPACE_URL=<url> against a preview.
const SHARED_URL = 'https://dawnstudio.app/lib/dawn-space/v1/dawn-space.js';
const SHARED_MD5 = 'b8cab9dd3a1ec3bad361a68d1af46e52';
function loadShared() {
  let src;
  try {
    if (process.env.DAWN_SPACE_FILE) src = fs.readFileSync(process.env.DAWN_SPACE_FILE);
    else src = require('child_process').execFileSync(process.execPath, ['-e',
      'fetch(process.argv[1],{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.arrayBuffer()}).then(b=>process.stdout.write(Buffer.from(b))).catch(e=>{console.error(e.message);process.exit(1)})',
      (process.env.DAWN_SPACE_URL || SHARED_URL) + '?v=' + Date.now()]);
  } catch (e) { // nothing after this can run without it: say so, count it, stop
    ok(false, 'shared Dawn Space module not reachable; the tests after this point did not run (offline: set DAWN_SPACE_FILE)'); finish();
  }
  const md5 = require('crypto').createHash('md5').update(src).digest('hex');
  ok(md5 === SHARED_MD5, 'shared Dawn Space md5 ' + md5 + ' == pinned ' + SHARED_MD5);
  const m = { exports: {} };
  new Function('module', 'window', src.toString('utf8'))(m, undefined);
  return m.exports;
}
global.DawnSpace = loadShared();

// --- the Space (space.js) -----------------------------------------------------------
const S = require('./space.js');
const spaceSrc = fs.readFileSync(path.join(__dirname, 'space.js'), 'utf8');
const PUB = C.published(NOW);
ok(PUB.length === C.CARDS.length && PUB.every(c => C.cardProblems(c, NOW).length === 0), 'published() = every valid card (' + PUB.length + ')');
// one source: space.js holds no card text and no card id
C.CARDS.forEach(c => {
  ok(!spaceSrc.includes("'" + c.id + "'") && !spaceSrc.includes(c.en.title) && !spaceSrc.includes(c.zh.title), 'space.js holds no copy of card ' + c.id);
  c.en.ask.concat(c.zh.ask).forEach(q => ok(!spaceSrc.includes(q), 'space.js holds no copy of a question of ' + c.id));
});
// private: no network, no analytics
ok(!/fetch\(|sendBeacon|XMLHttpRequest|WebSocket|DA\.track|posthog|import\(/i.test(spaceSrc), 'space.js makes no network call and has no analytics');
// state transitions
let st = S.empty();
S.toggleCard(st, PUB[0]); S.togglePick(st, PUB[0].id, 1); S.togglePick(st, PUB[0].id, 0); S.setNote(st, PUB[0].id, '<b>x</b>');
ok(JSON.stringify(st.cards[PUB[0].id]) === JSON.stringify({ saved: PUB[0].checked, pick: [0, 1], note: '<b>x</b>' }), 'save card, tick two questions, note');
ok(JSON.stringify(S.parse(JSON.stringify(st))) === JSON.stringify(st), 'sheet round-trips through storage');
S.togglePick(st, PUB[0].id, 1); ok(st.cards[PUB[0].id].pick.join() === '0', 'untick a question');
S.setNote(st, PUB[0].id, 'x'.repeat(S.NOTE_MAX + 50)); ok(st.cards[PUB[0].id].note.length === S.NOTE_MAX, 'note is capped');
S.setNote(st, PUB[0].id, '<b>x</b>');
['en', 'zh'].forEach(l => {
  const h = S.renderHTML(st, PUB, l);
  ok(h.includes('&lt;b&gt;x&lt;/b&gt;') && !h.includes('<b>x</b>'), l + ': note is escaped');
  ok(h.includes('href="#card-' + PUB[0].id + '"'), l + ': saved card links to its card');
  ok(h.includes(PUB[0][l].ask[0]) && (h.match(/data-sp-pick=/g) || []).length === PUB[0][l].ask.length, l + ': questions come from cards.js');
  ok(!/<script/i.test(h), l + ': sheet contains no script');
  S.BRIDGES.forEach(b => ok(h.includes(b.url), l + ': bridge ' + b.id + ' shown'));
});
const toggled = S.toggleCard(JSON.parse(JSON.stringify(st)), PUB[0]);
ok(!toggled.cards[PUB[0].id], 'remove a saved card');
ok(/is empty/.test(S.renderHTML(S.empty(), PUB, 'en')) && /data-sp-print disabled/.test(S.renderHTML(S.empty(), PUB, 'en')), 'empty sheet says so and print is disabled');
// a card updated after it was saved is flagged
const st2 = JSON.parse(JSON.stringify(st)); st2.cards[PUB[0].id].saved = '2026-01-01';
ok(S.view(st2, PUB).rows[0].updated && /updated since you saved/.test(S.renderHTML(st2, PUB, 'en')), 'card updated since saved is flagged');
ok(!S.view(st, PUB).rows[0].updated, 'unchanged card is not flagged');
// orphans kept and counted
const st3 = JSON.parse(JSON.stringify(st)); st3.cards['gone-card'] = { saved: '2026-12-06', pick: [0], note: '' };
ok(S.view(st3, PUB).orphans.join() === 'gone-card' && /no longer published/.test(S.renderHTML(st3, PUB, 'en')) && !!st3.cards['gone-card'], 'orphan kept and counted');
// out-of-range ticks are ignored, not rendered
const st4 = JSON.parse(JSON.stringify(st)); st4.cards[PUB[0].id].pick = [0, 99];
ok(S.view(st4, PUB).rows[0].pick.join() === '0', 'out-of-range tick ignored');
// malformed storage refused whole
['{', '[]', '{"v":2,"cards":{}}', '{"v":1}', '{"v":1,"cards":[]}', '{"v":1,"cards":{"Bad Id":{"saved":"2026-12-06","pick":[],"note":""}}}',
 '{"v":1,"cards":{"x":{"saved":"yesterday","pick":[],"note":""}}}', '{"v":1,"cards":{"x":{"saved":"2026-12-06","pick":[-1],"note":""}}}',
 '{"v":1,"cards":{"x":{"saved":"2026-12-06","pick":[1.5],"note":""}}}', '{"v":1,"cards":{"x":{"saved":"2026-12-06","pick":[],"note":5}}}',
 '{"v":1,"cards":{"x":{"saved":"2026-12-06","pick":[],"note":"' + 'a'.repeat(S.NOTE_MAX + 1) + '"}}}'
].forEach((t, i) => { let threw = false; try { S.parse(t); } catch (e) { threw = true; } ok(threw, 'malformed sheet #' + i + ' refused'); });
ok(JSON.stringify(S.parse(null)) === JSON.stringify(S.empty()) && JSON.stringify(S.parse('')) === JSON.stringify(S.empty()), 'no stored sheet = empty sheet');
ok(Object.keys(S.UI.en).sort().join() === Object.keys(S.UI.zh).sort().join(), 'space EN / 繁中 strings match');
// mount in a fake DOM: blocked storage is detected and warned, bad storage is not overwritten
function fakeEnv(storage) {
  const body = { innerHTML: '' };
  const doc = { getElementById: id => id === 'space-body' ? body : null, querySelectorAll: () => [], querySelector: () => null, addEventListener() {} };
  return { doc, body, win: { localStorage: storage, print() {}, confirm: () => true } };
}
const blocked = { setItem() { throw new Error('blocked'); }, getItem() { throw new Error('blocked'); }, removeItem() {} };
const e1 = fakeEnv(blocked); S.mount(e1.doc, e1.win, () => 'en', () => PUB).draw();
ok(/blocking storage/.test(e1.body.innerHTML), 'blocked storage is detected and the reader warned');
const mem = { d: { [S.KEY]: '{broken' }, setItem(k, v) { this.d[k] = v; }, getItem(k) { return k in this.d ? this.d[k] : null; }, removeItem(k) { delete this.d[k]; } };
const e2 = fakeEnv(mem); S.mount(e2.doc, e2.win, () => 'zh', () => PUB).draw();
ok(/讀唔到/.test(e2.body.innerHTML) && mem.d[S.KEY] === '{broken', 'unreadable sheet is reported and left untouched');
ok(/data-sp-forget>/.test(e2.body.innerHTML), 'unreadable sheet: clear (the stated recovery) stays enabled');
ok(/data-sp-forget disabled/.test(S.renderHTML(S.empty(), PUB, 'en')), 'empty, readable sheet: nothing to clear');
// page wiring
ok(/<script src="\/space\.js"><\/script>/.test(page) && page.indexOf('/cards.js') < page.indexOf('/space.js'), 'page loads space.js after cards.js');
ok(page.includes('<script src="' + SHARED_URL + '"></script>') && page.indexOf(SHARED_URL) < page.indexOf('src="/space.js"'), 'page loads the one shared Dawn Space module (by URL, never a copy) before space.js');
ok(S.KEY === 'openhealth-space-v1', 'storage key unchanged since step 2: no reader loses their sheet');
ok(/DS\.openStore\(/.test(spaceSrc) && !/getItem\(KEY\)|setItem\(KEY/.test(spaceSrc), 'storage rules come from the shared module, not a private copy');
ok(/getElementById\('space-body'\)/.test(spaceSrc) && /could not load/.test(spaceSrc), 'if the shared module fails to load, the sheet says so');
ok(/id="space"/.test(page) && /id="space-body"/.test(page) && /href="#space"/.test(page), 'page has the #space section and a link to it');
ok(/OpenHealthSpace\.mount\(/.test(page) && /OpenHealthCards\.published\(/.test(page) && /SPACE\.draw\(\)/.test(page), 'page mounts the Space on published cards and redraws on language switch');
ok(/@media print/.test(page), 'sheet has a print layout');
['en', 'zh'].forEach(l => ok((C.renderHTML(l, NOW).match(/data-review="none"/g) || []).length === C.CARDS.length - reviewedCount && (C.renderHTML(l, NOW).match(/class="src review /g) || []).length === C.CARDS.length, l + ': every card carries a review line; unreviewed cards say so'));
['none', 'current', 'outdated'].forEach(st => ok(new RegExp('\\.hc \\.review-' + st + '\\{').test(page) && new RegExp('\\.hc \\.review-' + st + '::before\\{').test(page), 'review state ' + st + ' has its own colour and marker'));

// --- coverage burn 2026-12-14: paths that had no test ---------------------------------------
// A known bug is reported (KNOWN BUG …) but does not fail the suite; once product code is fixed the
// line prints "now passes" — promote it to ok() then. Product code is not changed by these tests.
function knownBug(cond, name) { if (cond) console.error('KNOWN BUG now passes, promote to ok(): ' + name); else { knownBugs++; console.error('KNOWN BUG ' + name); } }

// the Space's browser wiring: click / change / input handlers, the only path that writes a reader's sheet
function wiredEnv(storage, confirmAnswer) {
  const on = {}, body = { innerHTML: '' }, prints = [], countEl = { textContent: '' };
  const mkEl = () => ({ attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; } });
  const arts = PUB.slice(0, 2).map(c => Object.assign(mkEl(), { attrs: { 'data-card': c.id }, kids: [],
    querySelector() { return this.kids[0] || null; }, appendChild(b) { this.kids.push(b); } }));
  const doc = { getElementById: id => id === 'space-body' ? body : null,
    querySelectorAll: s => s === 'article.hc[data-card]' ? arts : [], querySelector: s => s === '.sp-count' ? countEl : null,
    createElement: () => mkEl(), addEventListener(t, f) { on[t] = f; } };
  const win = { localStorage: storage, print() { prints.push(1); }, confirm: () => confirmAnswer };
  return { doc, win, body, on, prints, arts, countEl };
}
const tgt = (attrs, extra) => Object.assign({ hasAttribute: k => k in attrs, getAttribute: k => attrs[k], closest: () => null }, extra);
const clickOn = (env, attrs) => { const t = tgt(attrs); t.closest = () => t; env.on.click({ target: t }); };
const stored = s => { try { return JSON.parse(s.d[S.KEY]); } catch (e) { return { cards: {} }; } };
const memStore = (init) => ({ d: Object.assign({}, init), setItem(k, v) { this.d[k] = String(v); }, getItem(k) { return k in this.d ? this.d[k] : null; }, removeItem(k) { delete this.d[k]; } });
{
  const m = memStore(), w = wiredEnv(m, false), sp = S.mount(w.doc, w.win, () => 'en', () => PUB); sp.draw();
  const id = PUB[0].id;
  ok(w.arts.every(a => a.kids.length === 1 && a.kids[0].attrs['aria-pressed'] === 'false' && a.kids[0].textContent === S.UI.en.add), 'mount: each card gets one "Add to my sheet" button, not pressed');
  clickOn(w, { 'data-sp-toggle': id });
  ok(!!stored(m).cards[id] && stored(m).cards[id].saved === PUB[0].checked, 'click add: card saved to storage with its checked date');
  ok(w.arts[0].kids.length === 1 && w.arts[0].kids[0].attrs['aria-pressed'] === 'true' && w.arts[0].kids[0].textContent === S.UI.en.added, 'click add: button flips to pressed, no duplicate button');
  ok(w.body.innerHTML.includes('href="#card-' + id + '"'), 'click add: the sheet redraws with the card');
  w.on.change({ target: tgt({ 'data-sp-pick': id, 'data-i': '1' }, { checked: true, closest: () => null }) });
  ok(stored(m).cards[id].pick.join() === '1', 'tick a question: saved to storage');
  ok(w.countEl.textContent === S.UI.en.count(1, 1), 'tick a question: the count line updates without a redraw');
  w.on.input({ target: tgt({ 'data-sp-note': id }, { value: 'y'.repeat(S.NOTE_MAX + 10) }) });
  ok(stored(m).cards[id].note.length === S.NOTE_MAX, 'type a note: saved to storage, capped at NOTE_MAX');
  w.on.input({ target: tgt({ 'data-sp-note': 'not-saved-card' }, { value: 'z' }) });
  ok(!stored(m).cards['not-saved-card'], 'a note for an unsaved card creates no entry');
  clickOn(w, { 'data-sp-print': '' }); ok(w.prints.length === 1, 'click print: window.print() called');
  const before = m.d[S.KEY];
  clickOn(w, { 'data-sp-forget': '' });
  ok(m.d[S.KEY] === before && !!sp.state().cards[id], 'clear, reader cancels the confirm: nothing removed');
  w.on.click({ target: tgt({}, { closest: () => null }) }); ok(m.d[S.KEY] === before, 'a click elsewhere on the page changes nothing');
  clickOn(w, { 'data-sp-toggle': id });
  ok(!stored(m).cards[id], 'click again: card removed from storage');
  // an orphan (card no longer published) is removed by its button, not resurrected
  const m2 = memStore({ [S.KEY]: JSON.stringify({ v: 1, cards: { 'gone-card': { saved: '2026-12-06', pick: [], note: '' } } }) });
  const w2 = wiredEnv(m2, true); S.mount(w2.doc, w2.win, () => 'en', () => PUB).draw();
  clickOn(w2, { 'data-sp-toggle': 'gone-card' });
  ok(!stored(m2).cards['gone-card'], 'click remove on an orphan: deleted from storage');
}
{
  // an unreadable sheet is never overwritten by later actions; only an explicit, confirmed clear replaces it
  const m = memStore({ [S.KEY]: '{broken' }), w = wiredEnv(m, true), sp = S.mount(w.doc, w.win, () => 'en', () => PUB); sp.draw();
  clickOn(w, { 'data-sp-toggle': PUB[0].id });
  w.on.input({ target: tgt({ 'data-sp-note': PUB[0].id }, { value: 'n' }) });
  ok(m.d[S.KEY] === '{broken', 'unreadable sheet: adding a card or typing does not overwrite the stored data');
  clickOn(w, { 'data-sp-forget': '' });
  ok(!(S.KEY in m.d) || m.d[S.KEY] !== '{broken', 'unreadable sheet: a confirmed clear removes it');
  ok(!/could not be read/.test(w.body.innerHTML) && Object.keys(sp.state().cards).length === 0, 'after a confirmed clear the warning goes and the sheet is empty');
  clickOn(w, { 'data-sp-toggle': PUB[0].id });
  ok(!!stored(m).cards[PUB[0].id], 'after a clear, saving works again');
}
{
  // storage that throws on write: the reader keeps working in memory and is warned, no exception escapes
  const m = memStore(); m.setItem = () => { throw new Error('quota'); };
  const w = wiredEnv(m, true), sp = S.mount(w.doc, w.win, () => 'zh', () => PUB); sp.draw();
  let threw = false; try { clickOn(w, { 'data-sp-toggle': PUB[0].id }); } catch (e) { threw = true; }
  ok(!threw && !!sp.state().cards[PUB[0].id], 'storage write fails: no exception, the card stays on the sheet for this visit');
  ok(/封鎖咗儲存/.test(w.body.innerHTML), 'storage write fails: the reader is warned the sheet will not be kept');
  // window.localStorage itself throws (Safari with storage disabled)
  const w3 = wiredEnv(null, true); Object.defineProperty(w3.win, 'localStorage', { get() { throw new Error('SecurityError'); } });
  let threw3 = false; try { S.mount(w3.doc, w3.win, () => 'en', () => PUB).draw(); } catch (e) { threw3 = true; }
  ok(!threw3 && /blocking storage/.test(w3.body.innerHTML), 'localStorage getter throws: mount survives and warns');
}

// cards.js rendering edges
ok(C.renderHTML('fr', NOW) === C.renderHTML('en', NOW), 'renderHTML: an unknown language falls back to English');
{
  const x = Object.assign(JSON.parse(JSON.stringify(good)), { id: 'esc-fixture' });
  x.en.title = 'A "quoted" <img src=x onerror=alert(1)> title'; x.en.know[0] = '<script>alert(1)</script>';
  x.sources[0] = { name: 'N"><b>', url: x.sources[0].url + '?a="><script>' };
  C.CARDS.push(x); const h = C.renderHTML('en', NOW); C.CARDS.pop();
  const art = h.slice(h.indexOf('id="card-esc-fixture"'), h.indexOf('</article>', h.indexOf('id="card-esc-fixture"')));
  ok(art.length > 0 && !/<script|<img|<b>/.test(art) && art.includes('&quot;quoted&quot;') && art.includes('&lt;script&gt;'), 'card text, source names and source URLs are HTML-escaped');
}
ok(C.renderHTML('en', new Date('2099-01-01')).indexOf('class="card hc"') < 0 && C.published(new Date('2099-01-01')).length === 0, 'every card goes stale and off the page once past its review cadence (no stale card is shown)');
ok(C.HALLS.every(h => C.renderHTML('en', new Date('2099-01-01')).includes('id="hall-' + h.id + '"')), 'with every card stale the four halls still render (empty), the page does not break');
ok(C.cardProblems(null).length > 0 && C.cardProblems('x').length > 0 && C.reviewProblems(null).length > 0, 'non-object card / review is rejected, not thrown on');
ok(!C.isAuthority('https://who.int@evil.example/') && !C.isAuthority('https://who.int:8443/x') && !C.isAuthority('javascript:alert(1)') && !C.isAuthority(undefined), 'authority: userinfo, port, javascript: and missing URLs are rejected');
ok(mut(c => { c.id = 'Bad Id'; }).some(p => /slug/.test(p)), 'non-slug id is rejected (ids become HTML ids and storage keys)');
ok(mut(c => { c.en.know.push('Take 5ml twice'); c.zh.know.push('x'); }).some(p => /dosing/.test(p)), 'dosing (ml, no space) is rejected');
// KNOWN BUG 1: the 繁中 dosing guard `\d\s*(mg|ml|毫克|毫升)\b` needs a word character after 毫克/毫升 (\b between two
// CJK characters / punctuation is no boundary), so ordinary Chinese dosing text passes the guardrail.
knownBug(mut(c => { c.zh.know.push('每次服 250毫克。'); c.en.know.push('x'); }).some(p => /dosing/.test(p)), 'cards.js cardProblems: 繁中 dosing "250毫克。" is not rejected');
knownBug(mut(c => { c.zh.know.push('每日 5 毫升'); c.en.know.push('x'); }).some(p => /dosing/.test(p)), 'cards.js cardProblems: 繁中 dosing "5 毫升" at end of text is not rejected');
// KNOWN BUG 2: validDate uses Date.parse, which rolls impossible days over (2026-02-30 → 2 March), so an impossible
// checked / review date is accepted.
knownBug(mut(c => { c.checked = '2026-02-30'; }).some(p => /checked/.test(p)), 'cards.js validDate: impossible date 2026-02-30 accepted as checked');

// --- coverage burn 2026-12-21: the two inline scripts of index.html, run in a fake browser ---------
// Until now only their text was matched; here they execute: what leaves the device (analytics) and page boot.
const vm = require('vm');
const inline = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const bootSrc = inline.find(s => s.includes('function setLang(')), daSrc = inline.find(s => s.includes('window.DA ='));
ok(!!bootSrc && !!daSrc, 'page has the boot script and the analytics script inline');

// a page with the analytics script loaded; `sent` = every event that left the device
function daEnv(o) {
  o = o || {};
  const m = o.store || memStore(), sent = [], on = {}, urls = [];
  const add = (t, f) => { (on[t] = on[t] || []).push(f); };
  const take = (url, body) => { urls.push(url); JSON.parse(body).batch.forEach(e => sent.push(e)); };
  const w = { localStorage: m, innerWidth: 400, addEventListener: add, URL, Date, JSON, Math, parseInt,
    crypto: { randomUUID: () => crypto.randomUUID() },
    location: { href: 'https://openhealth.dawnstudio.app/?q=secret#card-x', origin: 'https://openhealth.dawnstudio.app', host: 'openhealth.dawnstudio.app', pathname: '/' },
    document: { documentElement: { lang: 'en' }, visibilityState: 'visible', addEventListener: add },
    navigator: { doNotTrack: o.dnt ? '1' : null, sendBeacon: o.noBeacon ? () => false : (u, b) => { take(u, b.text0); return true; } },
    Blob: function (parts) { this.text0 = parts.join(''); },
    fetch: (u, i) => { take(u, i.body); return Promise.resolve(); },
    setInterval: () => 1, clearInterval() {} };
  w.window = w;
  vm.runInNewContext(daSrc, w);
  const fire = (t, e) => (on[t] || []).forEach(f => f(e || {}));
  return { w, m, sent, urls, on, fire, DA: w.DA, names: () => sent.map(e => e.event) };
}
{
  const e = daEnv(); e.DA.flush();
  ok(e.names().join() === 'session_start,pageview', 'analytics: a first visit sends session_start and pageview: ' + e.names());
  ok(e.urls.every(u => u === 'https://us.i.posthog.com/batch/'), 'analytics: events go only to the PostHog batch endpoint');
  ok(e.sent.every(x => x.properties.$ip === '0.0.0.0' && x.properties.$geoip_disable === true && x.properties.$process_person_profile === false), 'analytics: every event masks the IP, disables geo-IP and creates no person profile');
  ok(e.sent.every(x => x.distinct_id === e.m.d['dawn-anon-id'] && /^[0-9a-f-]{36}$/.test(x.distinct_id)), 'analytics: the only identifier is the random anonymous UUID');
  ok(!JSON.stringify(e.sent).includes('secret') && !JSON.stringify(e.sent).includes('card-x'), 'analytics: the URL query and #card hash (which health card is read) are not sent');
  e.DA.track('t', { $ip: '1.2.3.4', $set: { email: 'a@b.co' }, plain: 1 }); e.DA.flush();
  const p = e.sent[e.sent.length - 1].properties;
  ok(p.$ip === '0.0.0.0' && !('$set' in p) && p.plain === 1, 'analytics: $-prefixed caller props are dropped');
}
{ const e = daEnv({ dnt: true }); e.DA.track('x'); e.DA.flush(); e.fire('pagehide');
  ok(e.sent.length === 0 && !('dawn-anon-id' in e.m.d), 'analytics: Do-Not-Track sends nothing and stores no ID'); }
{ const e = daEnv({ store: memStore({ 'dawn-analytics-off': '1' }) }); e.DA.track('x'); e.DA.flush(); e.fire('pagehide');
  ok(e.sent.length === 0 && !('dawn-anon-id' in e.m.d), 'analytics: a stored opt-out sends nothing on the next visit'); }
{ const e = daEnv(); e.DA.setOptOut(true); const n = e.sent.length;
  e.DA.track('x'); e.DA.flush(); e.fire('error', { message: 'boom' }); e.fire('pagehide');
  ok(e.sent.length === n && e.m.d['dawn-analytics-off'] === '1' && !('dawn-anon-id' in e.m.d), 'analytics: after opting out nothing more is sent and the ID is deleted'); }
{ const e = daEnv(); const a = e.m.d['dawn-anon-id'], b = e.DA.resetId(); e.DA.track('x'); e.DA.flush();
  ok(a !== b && e.sent.filter(x => x.event === 'x')[0].distinct_id === b && e.sent[0].distinct_id === a, 'analytics: reset gives a new ID; pending events leave under the old one'); }
{ const e = daEnv(); e.fire('pagehide'); e.fire('pagehide');
  ok(e.names().filter(n => n === 'session_end').length === 1, 'analytics: leaving the page sends session_end once'); }
{ const e = daEnv({ noBeacon: true }); e.DA.flush(); ok(e.sent.length === 2, 'analytics: a refused beacon falls back to fetch'); }
{ const s = memStore(); s.getItem = s.setItem = s.removeItem = () => { throw new Error('blocked'); };
  let threw = false; try { daEnv({ store: s }).DA.flush(); } catch (x) { threw = true; }
  ok(!threw, 'analytics: blocked storage never breaks the page'); }
{
  const e = daEnv();
  e.fire('error', { message: 'Uncaught Error: bad "my chest pain" for jo@example.com 85212345678 at https://x.test/a?token=abc', filename: 'https://openhealth.dawnstudio.app/space.js?v=9#z', lineno: 3, colno: 4 });
  const p = (e.sent.find(x => x.event === 'error') || { properties: {} }).properties;
  ok(p.source === '/space.js' && p.line === 3 && !/chest|jo@|85212345678|token/.test(p.message || 'chest'), 'analytics: error text is scrubbed of quoted text, e-mail, long numbers and URL query: ' + p.message);
  const again = { message: 'same', lineno: 1 }; e.fire('error', again); e.fire('error', again);
  ok(e.sent.filter(x => x.properties.message === 'same').length === 1, 'analytics: the same error is sent once');
  for (let i = 0; i < 9; i++) e.fire('unhandledrejection', { reason: 'r' + i });
  ok(e.names().filter(n => n === 'error').length === 5, 'analytics: at most 5 errors per page load');
}
{
  const e = daEnv(), link = href => ({ href, getAttribute: () => null, parentNode: null, closest() { return this; } });
  e.fire('click', { target: link('https://www.ha.org.hk/page?Content_ID=10051') });
  e.fire('click', { target: link('https://openhealth.dawnstudio.app/#card-hk-palliative-services') });
  e.fire('click', { target: { getAttribute: k => k === 'data-cta' ? 'go' : null, closest: () => null } });
  e.DA.flush();
  const out = e.sent.filter(x => x.event === 'outbound');
  ok(out.length === 1 && out[0].properties.dest === 'www.ha.org.hk' && !JSON.stringify(e.sent).includes('10051'), 'analytics: an outbound click sends the host only, never the page; a card link sends nothing');
  ok(!JSON.stringify(e.sent).includes('palliative'), 'analytics: which card was opened is not sent');
  ok(e.sent.some(x => x.event === 'cta_click' && x.properties.cta_id === 'go'), 'analytics: a data-cta click is counted by its id');
}

// page boot: language choice, card rendering, deep links
function bootEnv(o) {
  o = o || {};
  const els = {}, on = {}, m = o.store || memStore(), replaced = [], halls = [];
  const el = id => els[id] = els[id] || { id, innerHTML: '', attrs: {}, on: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, addEventListener(t, f) { this.on[t] = f; } };
  ['what', 'road', 'halls', 'btn-en', 'btn-zh', 'space-body'].forEach(el);
  const label = { textContent: '', getAttribute: () => 'promise' };
  const det = { open: false, closest: () => ({ id: 'card-' + PUB[0].id }) };
  const card = els['card-' + PUB[0].id] = { matches: s => s === 'article.hc', querySelector: () => det, scrolled: 0, scrollIntoView() { this.scrolled++; } };
  // a redraw of the halls closes every card, as real innerHTML does
  Object.defineProperty(els.halls, 'innerHTML', { get: () => halls[halls.length - 1] || '', set(v) { halls.push(v); det.open = false; } });
  const w = { URL, URLSearchParams, Date, localStorage: m, CSS: { escape: s => s },
    location: { href: 'https://openhealth.dawnstudio.app/' + (o.search || '') + (o.hash || ''), search: o.search || '', hash: o.hash || '' },
    history: { replaceState(a, b, u) { replaced.push(String(u)); } }, addEventListener(t, f) { on[t] = f; },
    document: { documentElement: {}, getElementById: id => els[id] || null, addEventListener() {}, createElement: () => el('new'),
      querySelectorAll: s => s === '[data-i18n]' ? [label] : /\[open\]/.test(s) ? (det.open ? [det] : []) : [],
      querySelector: s => s === '#card-' + PUB[0].id + ' details.more' ? det : null },
    OpenHealthCards: o.noCards ? undefined : C, OpenHealthSpace: o.noSpace ? undefined : S };
  w.window = w;
  vm.runInNewContext(bootSrc, w);
  return { w, els, on, m, replaced, det, card, label, html: () => els.halls.innerHTML, lang: () => w.document.documentElement.lang };
}
{
  const e = bootEnv();
  ok(e.lang() === 'en' && e.html() === C.renderHTML('en', new Date()) && e.label.textContent === I.en.promise, 'boot: English by default, with every card rendered');
  ok(/is empty/.test(e.els['space-body'].innerHTML), 'boot: the Space is drawn');
  e.det.open = true; e.els['btn-zh'].on.click();
  ok(e.lang() === 'zh-Hant' && e.html() === C.renderHTML('zh', new Date()) && e.label.textContent === I.zh.promise, 'switch to 繁中: page language, text and cards all change');
  ok(e.els['space-body'].innerHTML.includes(S.UI.zh.empty), 'switch to 繁中: the Space follows');
  ok(e.els['btn-zh'].attrs['aria-pressed'] === 'true' && e.els['btn-en'].attrs['aria-pressed'] === 'false', 'switch to 繁中: buttons report the pressed state');
  ok(e.det.open, 'switch language: a card the reader had open stays open');
  ok(e.m.d['openhealth-lang'] === 'zh' && /\?lang=zh$/.test(e.replaced.pop()), 'switch to 繁中: remembered, and in the URL for sharing');
  e.els['btn-en'].on.click(); ok(!/lang=/.test(e.replaced.pop()), 'switch back to English: lang leaves the URL');
}
ok(bootEnv({ store: memStore({ 'openhealth-lang': 'zh' }) }).lang() === 'zh-Hant', 'boot: the remembered language is used');
ok(bootEnv({ search: '?lang=en', store: memStore({ 'openhealth-lang': 'zh' }) }).lang() === 'en', 'boot: ?lang= wins over the remembered language');
ok(bootEnv({ search: '?lang=xx' }).lang() === 'en', 'boot: an unknown ?lang= falls back to English');
{ const s = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() {} };
  let e = null; try { e = bootEnv({ store: s }); } catch (x) {}
  ok(!!e && e.html().includes('class="card hc"') && /blocking storage/.test(e.els['space-body'].innerHTML), 'boot: blocked storage still shows the cards and warns in the Space'); }
{ let e = null; try { e = bootEnv({ noSpace: true }); } catch (x) {}
  ok(!!e && e.html().includes('class="card hc"'), 'boot: space.js missing (shared module unreachable) still shows the health cards'); }
{ let e = null; try { e = bootEnv({ noCards: true }); } catch (x) {}
  ok(!!e && e.label.textContent === I.en.promise, 'boot: cards.js missing still shows the rest of the page'); }
{ const e = bootEnv({ hash: '#card-' + PUB[0].id });
  ok(e.det.open && e.card.scrolled === 1, 'deep link #card-<id>: opens the full card and scrolls to it');
  e.det.open = false; e.on.hashchange(); ok(e.det.open, 'hashchange (a Space link): opens the card'); }
{ let threw = false; try { bootEnv({ hash: '#%E0%A4%A' }); bootEnv({ hash: '#no-such-card' }); } catch (x) { threw = true; }
  ok(!threw, 'a malformed or unknown hash does not break the page'); }
{ // space.js without the shared module: the reader is told, nothing on the device is touched
  const body = { innerHTML: '' }, w = { document: { getElementById: id => id === 'space-body' ? body : null } };
  Object.defineProperty(w, 'localStorage', { get() { throw new Error('touched'); } });
  let threw = false; try { vm.runInNewContext(spaceSrc, w); } catch (x) { threw = true; }
  ok(!threw && !w.OpenHealthSpace && /could not load/.test(body.innerHTML) && /載入唔到/.test(body.innerHTML), 'shared module unreachable: space.js says so in both languages and touches no storage'); }
// KNOWN BUG 3: flush() and endSession() do not re-check the opt-out flag, so an opt-out made in another tab
// does not stop a tab that is already open from sending what it queued plus session_end.
{ const e = daEnv(); e.m.setItem('dawn-analytics-off', '1'); e.fire('pagehide');
  knownBug(e.sent.length === 0, 'index.html analytics: opt-out made in another tab, an open tab still sends ' + e.names().join('+') + ' on leaving'); }

// --- coverage burn 2026-12-21 (second pass): publish gate, two tabs, return visits, the CI chrome wrapper ---
// The publish gate, one defect at a time: each must keep a card off the page.
[['checked is not a date', c => { c.checked = 'last week'; }, /^checked must be/],
 ['checked is missing', c => { delete c.checked; }, /^checked must be/],
 ['id is missing', c => { delete c.id; }, /slug/],
 ['EN title is empty', c => { c.en.title = ''; }, /^en: needs title and gist/],
 ['繁中 gist is missing', c => { delete c.zh.gist; }, /^zh: needs title and gist/],
 ['繁中 "get help now" list is missing', c => { delete c.zh.flags; }, /^zh: flags must be/],
 ['EN questions list is missing', c => { delete c.en.ask; }, /^en: ask must be/],
 ['EN facts are text, not a list', c => { c.en.know = 'text'; }, /^en: know must be/]
].forEach(([name, f, re]) => {
  let p = null; try { p = mut(f); } catch (e) { p = ['threw ' + e.message]; }
  ok(p.some(x => re.test(x)), 'publish gate: ' + name + ' → rejected, not thrown on: ' + p.join('; '));
});
{
  const x = JSON.parse(JSON.stringify(good)); x.id = 'broken-fixture'; delete x.zh.flags;
  C.CARDS.push(x); const h = C.renderHTML('en', NOW) + C.renderHTML('zh', NOW), pub = C.published(NOW); C.CARDS.pop();
  ok(!h.includes('broken-fixture') && !pub.some(c => c.id === 'broken-fixture') && pub.length === PUB.length, 'a broken card is left off the page and the Space in both languages; the others still show');
}
// The gate misses 繁中 doses and impossible dates (known bugs above), so the shipped pack is checked here directly.
C.CARDS.forEach(c => {
  const t = JSON.stringify([c.en, c.zh]);
  ok(!/\d\s*(mg|mcg|µg|ml|IU)(?![a-z])/i.test(t) && !/[\d一二兩三四五六七八九十百]\s*(毫克|微克|毫升)/.test(t), 'shipped card ' + c.id + ': no dose in English or 繁中');
  const d = new Date(c.checked + 'T00:00:00Z');
  ok(!isNaN(d) && d.toISOString().slice(0, 10) === c.checked, 'shipped card ' + c.id + ': checked is a real calendar date');
});

// Space edges
ok(/2 saved cards are/.test(S.UI.en.orphan(2)) && /1 saved card is/.test(S.UI.en.orphan(1)) && /2 張/.test(S.UI.zh.orphan(2)), 'orphan notice: singular, plural and 繁中 carry the count');
{ let threw = false; try { S.parse('{"v":1,"cards":{"x":null}}'); } catch (e) { threw = true; } ok(threw, 'malformed sheet: a null entry is refused'); }
ok(JSON.stringify(S.togglePick(S.empty(), 'not-saved', 0)) === JSON.stringify(S.empty()), 'ticking a question of an unsaved card creates nothing');
{
  const id = PUB[0].id, m = memStore({ [S.KEY]: JSON.stringify({ v: 1, cards: { [id]: { saved: PUB[0].checked, pick: [0], note: 'since Monday' } } }) });
  const w = wiredEnv(m, true); S.mount(w.doc, w.win, () => 'en', () => PUB).draw();
  ok(w.body.innerHTML.includes('since Monday') && (w.body.innerHTML.match(/ checked>/g) || []).length === 1 && w.arts[0].kids[0].attrs['aria-pressed'] === 'true', 'coming back later: the saved card, tick and note are all restored');
  const cls = {}; w.on.change({ target: tgt({ 'data-sp-pick': id, 'data-i': '0' }, { checked: false, closest: () => ({ classList: { toggle(k, v) { cls[k] = v; } } }) }) });
  ok(cls.on === false && stored(m).cards[id].pick.length === 0 && stored(m).cards[id].note === 'since Monday', 'untick: the highlight goes, the tick leaves storage, the note stays');
}
// Two tabs open on the same sheet: tab B loaded before tab A saved, then B saves.
{
  const m = memStore(), a = wiredEnv(m, true), b = wiredEnv(m, true);
  S.mount(a.doc, a.win, () => 'en', () => PUB).draw(); S.mount(b.doc, b.win, () => 'en', () => PUB).draw();
  clickOn(a, { 'data-sp-toggle': PUB[0].id });
  a.on.input({ target: tgt({ 'data-sp-note': PUB[0].id }, { value: 'note from tab A' }) });
  clickOn(b, { 'data-sp-toggle': PUB[1].id });
  ok(!!stored(m).cards[PUB[1].id], 'two tabs: the last save is stored');
  // KNOWN BUG 4: each tab writes back the whole sheet it read at load, with no re-read and no `storage` listener.
  knownBug(!!stored(m).cards[PUB[0].id], 'space.js save: two tabs open, a save in the second tab erases the card and note saved in the first');
}

// Storage that opens fine but is full: the probe passes, the sheet itself cannot be written.
{
  const full = () => { const m = memStore(), set = m.setItem; m.setItem = function (k, v) { if (k === S.KEY && this.full) throw new Error('QuotaExceededError'); set.call(this, k, v); }; return m; };
  const m = full(), w = wiredEnv(m, true); S.mount(w.doc, w.win, () => 'en', () => PUB).draw(); m.full = true;
  ok(!/blocking storage/.test(w.body.innerHTML), 'storage full: no warning before anything is lost');
  clickOn(w, { 'data-sp-toggle': PUB[0].id });
  ok(/will not be kept/.test(w.body.innerHTML), 'storage full: adding a card that cannot be saved warns the reader');
  const m2 = full(), w2 = wiredEnv(m2, true); S.mount(w2.doc, w2.win, () => 'en', () => PUB).draw();
  clickOn(w2, { 'data-sp-toggle': PUB[0].id }); m2.full = true;
  w2.on.input({ target: tgt({ 'data-sp-note': PUB[0].id }, { value: 'pain since Monday' }) });
  ok(stored(m2).cards[PUB[0].id].note === '', 'storage full: the earlier saved sheet stays intact');
  // KNOWN BUG 5: the note handler saves but never redraws, so the failed save is not shown.
  knownBug(/will not be kept/.test(w2.body.innerHTML), 'space.js input handler: a note that cannot be saved (storage full) gives no warning');
}

// analytics: return visits, hidden tab, batching
{
  const s = memStore({ 'dawn-anon-id': 'old-id', 'dawn-last-visit': String(Date.now() - 3 * 86400000 - 1000) }), e = daEnv({ store: s }); e.DA.flush();
  const r = e.sent.find(x => x.event === 'return_visit');
  ok(!!r && r.properties.days_since_last === 3 && r.properties.is_returning === true && r.distinct_id === 'old-id', 'analytics: a return visit keeps the ID and reports whole days since the last one');
}
{ const e = daEnv(); e.fire('visibilitychange'); const before = e.sent.length;
  e.w.document.visibilityState = 'hidden'; e.fire('visibilitychange');
  ok(before === 0 && e.sent.length === 2, 'analytics: the queue is sent when the tab is hidden, not while it is visible'); }
{ const e = daEnv(); for (let i = 0; i < 8; i++) e.DA.track('t' + i);
  ok(e.sent.length === 10 && e.urls.length === 1, 'analytics: ten queued events leave as one batch'); }
{ const e = daEnv({ store: memStore({ 'dawn-analytics-off': '1', 'dawn-anon-id': 'old-id' }) });
  ok(e.DA.resetId() === '' && !('dawn-anon-id' in e.m.d) && e.sent.length === 0, 'analytics: reset while opted out deletes the old ID and makes no new one'); }

// scripts/dawn-chrome.mjs is a CI gate: it must never pass silently. Run it with fetch replaced (no network).
{
  const run = (status, component, cmd) => {
    const mock = 'globalThis.fetch=async()=>new Response(' + JSON.stringify(component) + ',{status:' + status + '})';
    return require('child_process').spawnSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(mock), path.join(__dirname, 'scripts/dawn-chrome.mjs')].concat(cmd || []), { encoding: 'utf8' });
  };
  const good1 = run(200, 'console.log("dawn-chrome: OK", process.argv[2], process.argv[3])');
  ok(good1.status === 0 && good1.stdout.trim() === 'dawn-chrome: OK check ' + __dirname, 'dawn-chrome wrapper: runs `check` on this repo by default and passes on OK: ' + good1.stdout + good1.stderr);
  const down = run(503, 'x'); ok(down.status === 1 && /HTTP 503/.test(down.stderr), 'dawn-chrome wrapper: component not reachable → fails and says why');
  const drift = run(200, 'console.error("drift"); process.exit(3)'); ok(drift.status === 3 && /drift/.test(drift.stderr), 'dawn-chrome wrapper: a failed check keeps its exit code and message');
  const silent = run(200, ''); ok(silent.status === 1 && /did not run/.test(silent.stderr), 'dawn-chrome wrapper: a component that says nothing is a failure, not a pass');
}

// --- coverage burn 2026-12-28: what the site publishes (functions/_middleware.js) and what the page needs ---
// The middleware is an ES module with JSON imports that only Cloudflare's bundler resolves, so its two imports are
// handed in and its own code runs unchanged.
const routes = JSON.parse(fs.readFileSync(path.join(__dirname, '_routes.json'), 'utf8'));
const mwSrc = fs.readFileSync(path.join(__dirname, 'functions/_middleware.js'), 'utf8');
function loadMiddleware(config) {
  const body = mwSrc.replace(/^import .*$/gm, '').replace(/^export (?=const|function|async)/gm, '');
  return new Function('routes', 'config', body + '\nreturn { isPublic, onRequest };')(routes, config);
}
const MW = loadMiddleware(JSON.parse(fs.readFileSync(path.join(__dirname, 'dawn-publish.json'), 'utf8')));
{
  const repoOnly = ['/test.js', '/README.md', '/README.en.md', '/_routes.json', '/dawn-publish.json', '/functions/_middleware.js', '/.smoke/check-site.py',
    '/.github/workflows/test.yml', '/scripts/e2e.cjs', '/scripts/recheck-walled.py', '/.planning/x.md', '/.git/config', '/.env'];
  repoOnly.forEach(p => ok(!MW.isPublic(p), 'publish: repo-only ' + p + ' is not public'));
  ['/test', '/README', '/test.js/', '/test.js.html', '/test.js/index.html', '/%74est.js', '//test.js', '/TEST.JS', '/cards.js/../test.js', '/cards.jsx', '/space.js.bak', '/no-such-page']
    .forEach(p => ok(!MW.isPublic(p), 'publish: ' + p + ' (another spelling / look-alike) is not public'));
  ['/', '/index', '/index.html', '/404', '/404.html'].concat(routes.exclude).forEach(p => ok(MW.isPublic(p), 'publish: ' + p + ' is public'));
  // the allowlist against the files: nothing listed is missing, everything the page asks for is listed
  const fileOf = p => p === '/' ? 'index.html' : p === '/404' ? '404.html' : p.slice(1);
  routes.exclude.forEach(p => ok(fs.existsSync(path.join(__dirname, fileOf(p))), 'publish: allowlisted ' + p + ' exists in the repo'));
  ok(routes.include.join() === '/*' && !routes.exclude.some(p => p.includes('*')), 'publish: every path goes through the gate, and no allowlist entry is a wildcard');
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'site.webmanifest'), 'utf8'));
  const markup = page.replace(/<script>[\s\S]*?<\/script>/g, '');
  const wanted = [...markup.matchAll(/\b(?:href|src)="(\/(?!\/)[^"#?]*)/g)].map(m => m[1])
    .concat([...markup.matchAll(/content="https:\/\/openhealth\.dawnstudio\.app(\/[^"]*)"/g)].map(m => m[1]), manifest.start_url, manifest.icons.map(i => i.src));
  ok(['/cards.js', '/space.js', '/og.png', '/site.webmanifest', '/icon-512.png'].every(p => wanted.includes(p)), 'publish: the scan sees the scripts, share image, manifest and icons');
  [...new Set(wanted)].forEach(p => ok(routes.exclude.includes(p), 'publish: ' + p + ', used by the page, is on the allowlist (else it answers 404 live)'));
}
async function publishTests() {
  const call = async (mw, p, method) => {
    const asked = [], r = { nexts: 0, asked };
    r.res = await mw.onRequest({ request: new Request('https://openhealth.dawnstudio.app' + p, { method: method || 'GET' }),
      env: { ASSETS: { fetch: async u => { asked.push(String(u)); return new Response('NOT FOUND PAGE', { status: 200, headers: { etag: 'x' } }); } } },
      next: async () => { r.nexts++; return new Response('FILE'); } });
    return r;
  };
  const priv = await call(MW, '/test.js?v=1');
  ok(priv.nexts === 0 && priv.res.status === 404 && await priv.res.text() === 'NOT FOUND PAGE', 'publish: a repo-only path answers 404 with the not-found page; the file is never fetched');
  ok(priv.asked.join() === 'https://openhealth.dawnstudio.app/404', 'publish: only /404 is read, whatever path was asked for: ' + priv.asked);
  ok(priv.res.headers.get('cache-control') === 'no-store' && priv.res.headers.get('x-content-type-options') === 'nosniff' && /text\/html/.test(priv.res.headers.get('content-type')), 'publish: the 404 is not cached and is served as HTML');
  const head = await call(MW, '/README.md', 'HEAD');
  ok(head.res.status === 404 && head.res.body === null, 'publish: HEAD on a repo-only path is a 404 with no body');
  const pub = await call(MW, '/index.html');
  ok(pub.nexts === 1 && pub.asked.length === 0 && await pub.res.text() === 'FILE', 'publish: a public path goes straight through');
  const fn = loadMiddleware({ functions: ['/api/*'] });
  ok((await call(fn, '/api/x')).nexts === 1 && (await call(fn, '/apix')).nexts === 0, 'publish: a declared function route passes, a look-alike does not');
}

// every button class the scripts write has a style in the page (the .sp-btn → .btn rename touched three files)
{
  const css = [...page.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
  const sheet = S.renderHTML(st3, PUB, 'en', { bad: true, noStore: true }) + spaceSrc.match(/b\.className = '[^']*'/)[0].replace(/b\.className = '([^']*)'/, '<button class="$1">');
  const used = [...new Set([...sheet.matchAll(/<button[^>]*class="([^"]*)"/g)].flatMap(m => m[1].split(' ')))];
  ok(used.includes('btn') && used.every(c => new RegExp('\\.' + c + '(?![\\w-])').test(css)), 'every Space button class is styled in the page: ' + used);
}

// search engines: robots.txt and the sitemap point at the one canonical page
{
  const robots = fs.readFileSync(path.join(__dirname, 'robots.txt'), 'utf8'), map = fs.readFileSync(path.join(__dirname, 'sitemap.xml'), 'utf8');
  const canonical = (page.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  ok([...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).join() === canonical, 'sitemap lists exactly the canonical URL');
  ok(robots.includes('Sitemap: ' + canonical + 'sitemap.xml') && !/^Disallow: \/\s*$/m.test(robots), 'robots.txt names the sitemap and does not block the site');
}

// scripts/recheck-walled.py decides whether a health card's source still says what the card rests on. No network: get() is replaced.
{
  const r = pyModule('scripts/recheck-walled.py', ['import hashlib',
    'def on(code, body): r.get = lambda u: (code, body)',
    'on("200", b"<title>Radware</title>"); print(r.wall("u"))', 'on("403", b"Just a moment..."); print(r.wall("u"))',
    'on("200", b"real page"); print(r.wall("u"))', 'on("522", b""); print(r.wall("u"))',
    'h = hashlib.md5(b"pdf").hexdigest()', 'on("200", b"pdf"); print(r.cited(("u", h)))', 'on("200", b"new pdf"); print(r.cited(("u", h)))', 'on("000", b""); print(r.cited(("u", h)))']);
  ok(r.status === 0 && r.stdout.trim().split('\n').join('|') === 'WALLED 200 u|WALLED 403 u|LOADED 200 u|DOWN 522 u|same 200 u|CHANGED 200 u|DOWN 000 u',
    'recheck-walled: a bot wall is never "LOADED", an edited source is "CHANGED", an unreachable one is "DOWN": ' + r.stdout + (r.stderr || r.error || ''));
}

// --- coverage pass 2026-12-29: the page's own text and links, the not-found page, and the monitors themselves ---
const markup = page.replace(/<script>[\s\S]*?<\/script>/g, '');
// WCAG contrast of two rrggbb colours
function contrast(a, b) {
  const lum = h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05);
}
const allCss = [...page.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
{
  // setLang skips a key it cannot find, so a missing string is an empty heading or paragraph, with no error
  const keys = [...new Set([...markup.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]))];
  ok(keys.length > 15, 'page text: the scan sees the data-i18n labels: ' + keys.length);
  ['en', 'zh'].forEach(l => {
    const blank = keys.filter(k => typeof I[l][k] !== 'string' || !I[l][k].trim());
    ok(blank.length === 0, 'page text: every label in the page has ' + l + ' text; missing: ' + blank);
    ok(I[l].what.length === I.en.what.length && I[l].what.every(x => x.length === 2 && x[0] && x[1]) && I[l].road.length === I.en.road.length && I[l].road.every(Boolean), 'page text: ' + l + ' "what it is" and roadmap have every entry');
  });
  // links inside the page: each #target exists once the cards and the Space are drawn, and no id is used twice
  ['en', 'zh'].forEach(l => {
    const html = markup + C.renderHTML(l, NOW) + S.renderHTML(st, PUB, l);
    const all = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]), links = [...html.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);
    ok(links.length >= PACK && links.every(x => all.includes(x)), 'links: ' + l + ' every in-page link has its target; dangling: ' + links.filter(x => !all.includes(x)));
    ok(new Set(all).size === all.length, 'links: ' + l + ' no id is used twice: ' + all.filter((x, i) => all.indexOf(x) !== i));
  });
  ok(C.HALLS.every(h => (markup.match(/<nav class="halls-nav"[\s\S]*?<\/nav>/) || [''])[0].includes('href="#hall-' + h.id + '"')), 'links: the hall menu reaches all four halls');
}
{ // the sheet survives a language switch: what the reader ticked and wrote is still there, and storage is unchanged
  const id = PUB[0].id, saved = JSON.stringify({ v: 1, cards: { [id]: { saved: PUB[0].checked, pick: [1], note: '發燒 since Monday' } } });
  const e = bootEnv({ store: memStore({ [S.KEY]: saved }) });
  e.els['btn-zh'].on.click(); const h = e.els['space-body'].innerHTML;
  ok(h.includes('發燒 since Monday') && h.includes(PUB[0].zh.title) && (h.match(/ checked>/g) || []).length === 1, 'switch to 繁中: the sheet keeps the card, the tick and the note');
  ok(e.m.d[S.KEY] === saved, 'switch to 繁中: the stored sheet is unchanged'); }
{ // 404.html answers for any path at any depth, so everything in it must be root-absolute or a full URL
  const nf = fs.readFileSync(path.join(__dirname, '404.html'), 'utf8');
  const refs = [...nf.matchAll(/\b(?:href|src)="([^"]*)"/g)].map(m => m[1]);
  ok(refs.includes('/') && refs.every(u => /^\/|^https:\/\//.test(u)), 'not-found page: links home, and no link depends on the path asked for: ' + refs);
  ok(/<meta name="robots" content="noindex">/.test(nf) && /This page is not here/.test(nf) && /找不到這一頁/.test(nf), 'not-found page: not indexed, and readable in both languages without its script'); }
{ // paper sheet: only the sheet, its ticked questions and the note
  const print = (allCss.match(/@media print\{([\s\S]*)$/m) || ['', ''])[1];
  const hidden = (print.match(/([^{}]*)\{display:none!important\}/) || ['', ''])[1].split(',');
  ok(['main>*:not(#space)', '.sp-actions', '.sp-bridges', '.btn'].every(s => hidden.includes(s)) && !hidden.some(s => /^(#space|\.sp-row|\.sp-note)/.test(s)), 'print: the rest of the page and the buttons are hidden, the sheet is not: ' + hidden);
  ok(/\.sp-q:not\(\.on\)\{display:none\}/.test(print), 'print: only the ticked questions are printed');
  // KNOWN BUG 6: the note prints as its 3-row textarea, so the lines past the box are cut off the paper
  // (Chromium, print media, 12-line note: 94 px shown of 318 px). Fixed by sizing the box to its text or printing the text itself.
  const outside = S.renderHTML(st, PUB, 'en').replace(/<textarea[\s\S]*?<\/textarea>/g, '').includes('&lt;b&gt;x&lt;/b&gt;');
  knownBug(/field-sizing:\s*content/.test(allCss) || outside, 'index.html print: a note longer than its box is cut off on the printed sheet'); }
{ // KNOWN BUG 7: an address too long for a 320 px phone cannot wrap (17 px sideways scroll in 繁中 with ca-health-records open)
  const long = C.CARDS.filter(c => ['en', 'zh'].some(l => c[l].know.concat(c[l].flags, c[l].ask).some(t => /[!-~]{28,}/.test(t)))).map(c => c.id);
  const wraps = /(?:^|\})\s*(?:body|\.card|\.hc|\.hc ul|\.hc li)\{[^}]*overflow-wrap:\s*(?:anywhere|break-word)/m.test(allCss);
  knownBug(!long.length || wraps, 'index.html .hc li: a long web address does not wrap, the page scrolls sideways at 320 px: ' + long); }

{ // a card id is a public address (#card-<id>, shared links) and the key of a reader's saved sheet: renaming one breaks both
  const shipped = 'baby-fever milestones hk-maternal-child-health-centre hk-childhood-immunisation hk-antenatal-postnatal falls memory hk-specialist-referral hk-family-medicine-clinic hk-elderly-health-voucher blood-pressure sleep-apnoea hk-ae-triage hk-night-before-ae ca-811-nurse-line ca-family-doctor ca-specialist-referral ca-health-records palliative-care advance-directive-hk hk-palliative-services';
  const gone = shipped.split(' ').filter(id => !C.CARDS.some(c => c.id === id));
  ok(gone.length === 0, 'card ids: every id ever published is still in the pack (add new ids to this list; a rename orphans saved sheets): ' + gone);
}
{ // what search results and shared links show, and safe links out
  const meta = (a, n) => (markup.match(new RegExp('<meta ' + a + '="' + n + '" content="([^"]*)"')) || [])[1] || '';
  const title = (markup.match(/<title>([^<]*)<\/title>/) || [])[1] || '', desc = meta('name', 'description');
  ok(/^OpenHealth — /.test(title) && [meta('property', 'og:title'), meta('name', 'twitter:title')].every(t => t === title), 'share text: page, og and twitter titles are the same: ' + title);
  ok(/^OpenHealth /.test(desc) && /never diagnosis/.test(desc) && [meta('property', 'og:description'), meta('name', 'twitter:description')].every(d => d === desc), 'share text: the three descriptions are the same and say "never diagnosis"');
  ['en', 'zh'].forEach(l => { const out = C.renderHTML(l, NOW).match(/<a [^>]*href="https:[^>]*>/g) || [];
    ok(out.length >= PACK && out.every(a => /rel="noopener"/.test(a) && /target="_blank"/.test(a)), 'links: ' + l + ' every source opens in a new tab with rel=noopener'); });
}
{ // text colours stay readable (WCAG AA, 4.5:1) on the page and on a card
  const col = n => (allCss.match(new RegExp('--' + n + ':#([0-9a-f]{6})')) || [])[1] || '000000';
  const ratio = (a, b) => contrast(col(a), col(b));
  ['text', 'muted', 'accent-soft'].forEach(f => ['bg', 'panel'].forEach(b => ok(ratio(f, b) >= 4.5, 'contrast: --' + f + ' on --' + b + ' is at least 4.5:1: ' + ratio(f, b).toFixed(1))));
}

// the monitors: each workflow still runs its check, on its schedule, and cannot go green on a failure
{
  const wf = n => fs.readFileSync(path.join(__dirname, '.github/workflows', n + '.yml'), 'utf8').replace(/(^|\s)#.*$/gm, '$1');
  const T = wf('test'), M = wf('smoke'), P = wf('dawn-publish');
  ok(/run: npm test$/m.test(T) && require('./package.json').scripts.test === 'node test.js' && /run: node scripts\/dawn-chrome\.mjs check$/m.test(T), 'monitor: test.yml runs this suite and the shared chrome check');
  ok(/cron: '0 6 \* \* 1'/.test(T), 'monitor: test.yml runs weekly without a push (a card past its review date turns it red)');
  ok(/run: python3 \.smoke\/check-site\.py$/m.test(M) && /cron: '17 6 \* \* \*'/.test(M), 'monitor: smoke.yml checks the live site every day');
  ok(/dawn-publish\.mjs" check \.$/m.test(P) && /dawn-publish\.mjs" live \. --wait=\d+$/m.test(P), 'monitor: dawn-publish.yml checks the allowlist, then the live site');
  [['test', T], ['smoke', M], ['dawn-publish', P]].forEach(([n, y]) => ok(/^  push:/m.test(y) && !/continue-on-error|\|\|\s*(true|:|exit 0)/.test(y), 'monitor: ' + n + '.yml runs on push and does not swallow a failure'));
  const pin = (fs.readFileSync(path.join(__dirname, '.smoke/RESULTS.md'), 'utf8').match(/MD5 `([0-9a-f]{32})`/) || [])[1];
  const got = crypto.createHash('md5').update(fs.readFileSync(path.join(__dirname, '.smoke/check-site.py'))).digest('hex');
  ok(got === pin, 'monitor: .smoke/check-site.py is the unedited shared copy named in .smoke/RESULTS.md: ' + got);
}
{ // the daily smoke check goes red for each way a landing breaks (a small fixture site, no browser, no network)
  const r = pyModule('.smoke/check-site.py', ['import json, os, shutil, tempfile',
    'good = \'<html lang="en"><head><link rel="canonical" href="https://x.test/"><meta property="og:image" content="https://x.test/og.png"></head><body><button>EN</button><button>繁中</button><h2>END GOAL</h2><h2>ROADMAP</h2><p>\' + "word " * 200 + \'</p><script src="/a.js"></script></body></html>\'',
    'cases = {"good": good, "text": good.replace("word " * 200, ""), "goal": good.replace("END GOAL", ""), "roadmap": good.replace("ROADMAP", ""), "lang": good.replace("繁中", ""), "og": good.replace("og.png", "gone.png"), "assets": good.replace("/a.js", "/gone.js")}',
    'out = {}', 'for name, html in cases.items():', '    d = tempfile.mkdtemp()', '    open(os.path.join(d, "index.html"), "w", encoding="utf-8").write(html); open(os.path.join(d, "a.js"), "w").close(); shutil.copy(sys.argv[2], os.path.join(d, "og.png"))',
    '    r.render = lambda *a: None', '    out[name] = [n for n, ok, _ in r.check_repo(d, 800, None)[0] if not ok]', '    shutil.rmtree(d)', 'print(json.dumps(out))'], [path.join(__dirname, 'og.png')]);
  let out = {}; try { out = JSON.parse(r.stdout); } catch (e) {}
  ok(!!out.good && out.good.length === 0, 'smoke check: a good landing passes: ' + JSON.stringify(out.good) + (r.stderr || ''));
  ['text', 'goal', 'roadmap', 'lang', 'og', 'assets'].forEach(k => ok(!!out[k] && out[k].join() === k, 'smoke check: a landing with broken ' + k + ' fails on exactly that: ' + out[k]));
}
{ // scripts/e2e.cjs exits non-zero on sideways scroll, a console error or a missing step (a stand-in browser replaces Playwright)
  const run = (result, err, args) => {
    const fake = "const r=" + JSON.stringify(result) + ",e=" + JSON.stringify(err || '') + ";const p={on(t,f){if(e&&t==='console')f({type:()=>'error',text:()=>e})},goto(){},waitForTimeout(){},evaluate:async()=>r,locator:()=>({filter:()=>({first:()=>({click(){}})})})};exports.chromium={launch:async()=>({newContext:async()=>({route(){},newPage:async()=>p}),close(){}})}";
    const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'oh-e2e-')), f = path.join(dir, 'pw.cjs'); fs.writeFileSync(f, fake);
    const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'scripts/e2e.cjs')].concat(args || ['https://x.test/', '14', '2026-12-24']), { encoding: 'utf8', env: Object.assign({}, process.env, { PLAYWRIGHT: f }) });
    fs.rmSync(dir, { recursive: true, force: true }); return r;
  };
  const all = { status: true, body: true, road: true, noOverflow: true };
  const good2 = run(all); ok(good2.status === 0 && (good2.stdout.match(/^ok /gm) || []).length === 4, 'e2e: two widths × two languages, all good → exit 0: ' + good2.stdout + good2.stderr);
  Object.keys(all).forEach(k => ok(run(Object.assign({}, all, { [k]: false })).status === 1, 'e2e: ' + k + ' false → exit 1'));
  ok(run(all, 'boom').status === 1, 'e2e: a console error → exit 1');
  ok(run(all, '', ['https://x.test/']).status === 64, 'e2e: missing arguments → exit 64, never a pass');
}
{ // recheck-walled.py Hansard part: an unreadable transcript is reported, a mention is quoted (pypdf and the network replaced)
  const r = pyModule('scripts/recheck-walled.py', ['import types',
    'r.get = lambda u: ("200", b"x"); page = types.SimpleNamespace(extract_text=lambda: "The Medical\\n Travel  Policy is under review.")',
    'sys.modules["pypdf"] = types.SimpleNamespace(PdfReader=lambda b: types.SimpleNamespace(pages=[page])); print(r.hansard("/f/a.pdf"))',
    'def bad(b): raise ValueError("not a pdf")', 'sys.modules["pypdf"].PdfReader = bad; print(r.hansard("/f/b.pdf"))']);
  const l = r.stdout.trim().split('\n');
  ok(r.status === 0 && /a\.pdf: …The Medical Travel Policy is under review/.test(l[0]) && /UNREAD \/f\/b\.pdf: not a pdf/.test(l[1]), 'recheck-walled: a policy mention is quoted, an unreadable transcript says UNREAD: ' + r.stdout + r.stderr);
}

// --- coverage burn 2027-01-01: the offline copy, the language hop, the theme switch, and the scripts nobody ran ---
{ // sw.js lists what the first visit saves. A file the page needs but the list lacks is a broken page without a network.
  const run = { self: {}, loaded: [], importScripts(u) { run.loaded.push(u); } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8'), run);
  const saved = [...run.self.DAWN_OFFLINE];
  ok(run.loaded.join() === 'https://dawnstudio.app/lib/dawn-offline/v1/dawn-offline-sw.js', 'offline: sw.js runs the one shared worker: ' + run.loaded);
  const scripts = [...markup.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map(m => m[1]);
  const icons = [...markup.matchAll(/<link rel="(?:icon|apple-touch-icon|manifest)" href="([^"]+)"/g)].map(m => m[1]);
  const manIcons = JSON.parse(fs.readFileSync(path.join(__dirname, 'site.webmanifest'), 'utf8')).icons.map(i => i.src);
  ok(scripts.length >= 5 && icons.length >= 5, 'offline: the scan sees the scripts and icons of the page: ' + scripts.length + ', ' + icons.length);
  [...new Set(['/'].concat(scripts, icons, manIcons))].forEach(u => ok(saved.includes(u), 'offline: ' + u + ', used by the page, is saved on the device'));
  ok(new Set(saved).size === saved.length && saved.every(u => u.startsWith('/') ? routes.exclude.includes(u) : u.startsWith('https://dawnstudio.app/lib/')),
    'offline: only published files and shared Dawn modules are saved, each once: ' + saved.filter(u => u.startsWith('/') && !routes.exclude.includes(u)));
  ok(routes.exclude.includes('/sw.js') && scripts.includes('https://dawnstudio.app/lib/dawn-offline/v1/dawn-offline.js'), 'offline: the page registers the worker, and /sw.js is published');
}
{ // dawn-lang.js carries the language between Dawn apps. It works only if its tag names this page's own key, codes and buttons.
  const tag = (markup.match(/<script [^>]*dawn-lang\/v1\/dawn-lang\.js"[^>]*>/) || [''])[0], at = n => (tag.match(new RegExp(n + '="([^"]*)"')) || [])[1] || '';
  const e = bootEnv(); e.els['btn-zh'].on.click();
  ok(at('data-key') in e.m.d, 'language hop: the tag fills the key the page really reads: ' + at('data-key'));
  ok(at('data-langs') === Object.keys(I).join(), 'language hop: the tag lists exactly the languages the page has: ' + at('data-langs'));
  at('data-langs').split(',').forEach(l => ok(markup.includes('id="' + at('data-click').replace('#', '').replace('{lang}', l) + '"'), 'language hop: the ' + l + ' button the tag presses exists'));
  ok(!!tag && !/\b(defer|async|type="module")/.test(tag) && page.indexOf(tag) < page.indexOf('</head>'), 'language hop: it runs in <head>, before the page chooses a language');
}
{ // the theme script, run in a fake page: first paint, the switch, and a phone that blocks storage
  const themeSrc = (page.match(/<script data-dawn-theme[^>]*>([\s\S]*?)<\/script>/) || ['', ''])[1];
  const themeEnv = store => {
    const attrs = {}, meta = {}, on = {}, el = a => ({ setAttribute(k, v) { a[k] = v; }, getAttribute: k => k in a ? a[k] : null, style: {} });
    const root = el(attrs), w = { localStorage: store, document: { documentElement: root, querySelector: s => /theme-color/.test(s) ? el(meta) : null, addEventListener(t, f) { on[t] = f; } } };
    w.window = w; vm.runInNewContext(themeSrc, w);
    return { now: () => [attrs['data-theme'], root.style.colorScheme, meta.content].join(' '), click: hit => on.click({ target: { closest: s => hit && s === '[data-theme-toggle]' ? {} : null } }) };
  };
  const bg = t => (allCss.match(t === 'light' ? /\[data-theme="light"\]\{--bg:(#\w+)/ : /:root\{--bg:(#\w+)/) || [])[1];
  const dark = 'dark dark ' + bg('dark'), light = 'light light ' + bg('light');
  const s = memStore(), e = themeEnv(s);
  ok(e.now() === dark, 'theme: dark on a first visit, and the browser bar takes the page colour: ' + e.now());
  e.click(false); ok(e.now() === dark && !('dawn-theme' in s.d), 'theme: a click elsewhere changes nothing');
  e.click(true); ok(e.now() === light && s.d['dawn-theme'] === 'light', 'theme: the switch turns the page light and remembers it: ' + e.now());
  ok(themeEnv(s).now() === light, 'theme: the next visit opens light');
  e.click(true); ok(e.now() === dark && s.d['dawn-theme'] === 'dark', 'theme: the switch goes back to dark');
  ok(themeEnv(memStore({ 'dawn-theme': 'pink' })).now() === dark, 'theme: an unknown stored value falls back to dark');
  const no = () => { throw new Error('blocked'); };
  let b = null; try { b = themeEnv({ getItem: no, setItem: no }); b.click(true); } catch (x) { b = null; }
  ok(!!b && / light /.test(' ' + b.now()), 'theme: with storage blocked the page still opens and the switch still works');
  ok((markup.match(/<button[^>]*data-theme-toggle[^>]*aria-label="[^"]+"/g) || []).length === 1, 'theme: one labelled switch on the page');
}
{ // text stays readable (WCAG AA, 4.5:1) in both themes, on every surface it is drawn on
  const vars = re => Object.fromEntries([...allCss.matchAll(re)].flatMap(m => [...m[1].matchAll(/--([\w-]+):(#[0-9a-f]{6})\b/g)].map(v => [v[1], v[2].slice(1)])));
  const dark = vars(/:root\{([^}]*)\}/g), light = Object.assign({}, dark, vars(/\[data-theme="light"\]\{(--[^}]*)\}/g));
  const pairs = { bg: 'text muted accent-soft text2 ink-gold', panel: 'text muted accent-soft text2 text2-2 ink-gold ink-gold-2', panel2: 'text text2-2', fill: 'ink-gold text2-3', text: 'bg', accent: 'on-fill' };
  ok(light.bg !== dark.bg && light.text !== dark.text, 'contrast: the scan reads both themes');
  [['dark', dark], ['light', light]].forEach(([n, t]) => Object.keys(pairs).forEach(b => pairs[b].split(' ').forEach(f => {
    const r = contrast(t[f] || t[b], t[b]); ok(r >= 4.5, 'contrast: ' + n + ' --' + f + ' on --' + b + ' is at least 4.5:1: ' + r.toFixed(2)); })));
}
tmpDir(d => { // scripts/make-icons.mjs, run on a copy so the real icons are not touched; a stand-in Chrome writes down what it was asked for
  fs.mkdirSync(path.join(d, 'scripts')); const mk = path.join(d, 'scripts/make-icons.mjs'), chrome = path.join(d, 'chrome');
  fs.copyFileSync(path.join(__dirname, 'scripts/make-icons.mjs'), mk);
  const fake = code => fs.writeFileSync(chrome, '#!' + process.execPath + '\n' + code, { mode: 0o755 });
  fake('const a=process.argv,g=k=>a.find(x=>x.startsWith(k)).slice(k.length);require("fs").writeFileSync(g("--screenshot="),JSON.stringify({size:g("--window-size="),page:a[a.length-1].slice(7),html:require("fs").readFileSync(a[a.length-1].slice(7),"utf8")}))');
  const r = child(process.execPath, [mk], { CHROME: chrome }), pngs = fs.readdirSync(d).filter(f => /\.png$/.test(f)).sort();
  ok(r.status === 0 && pngs.join() === 'apple-touch-icon.png,icon-192.png,icon-512.png,icon-maskable-512.png', 'make-icons: writes the four icons the page and the manifest use: ' + pngs + r.stderr);
  pngs.forEach(f => { const o = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')), real = fs.readFileSync(path.join(__dirname, f));
    ok(o.size === real.readUInt32BE(16) + ',' + real.readUInt32BE(20), 'make-icons: ' + f + ' is drawn at the size of the shipped file: ' + o.size);
    ok(o.html.includes('scale(' + (/maskable/.test(f) ? '0.58' : '0.66') + ')') && /<rect width="64" height="64" fill="#0a0a0b"\/>/.test(o.html), 'make-icons: ' + f + ' has its artwork scale on a full background');
    ok(!fs.existsSync(o.page), 'make-icons: ' + f + ' leaves no temporary page behind'); });
  fake('process.exit(1)'); ok(child(process.execPath, [mk], { CHROME: chrome }).status !== 0, 'make-icons: a browser that fails is a failure, not a pass');
});
{ // recheck-walled.py main part: which pages are asked for, and which transcripts --since keeps (curl and pypdf replaced)
  const run = args => child('python3', ['-c', ['import runpy, subprocess, sys, types', 'sys.dont_write_bytecode = True', 'F = "/sites/default/files/"',
    'pages = {"/tabled-documents": \'<a href="/a/TD-1-Medical%20Travel.pdf"><a href="/a/TD-2-Budget.pdf"><a href="/a/TD-2-Budget.pdf">\',',
    '  "/hansard": " ".join(\'"\' + F + p + \'"\' for p in ["2026-11/20261105_Blues_English.pdf", "2026-11/20261106_Blues_English.pdf", "2027-02/20270201_Blues_English_0.pdf", "2027-02/20270201_Blues_Inuktitut.pdf"])}',
    'def curl(a, **k): return types.SimpleNamespace(stdout=next((v for p, v in pages.items() if a[-1].endswith(p)), a[-1]).encode() + b"\\n200")', 'subprocess.run = curl',
    'sys.modules["pypdf"] = types.SimpleNamespace(PdfReader=lambda b: types.SimpleNamespace(pages=[types.SimpleNamespace(extract_text=lambda: "medical travel policy of " + b.read().decode())]))',
    'sys.argv = sys.argv[1:]; runpy.run_path(sys.argv[0], run_name="__main__")'].join('\n'), path.join(__dirname, 'scripts/recheck-walled.py')].concat(args));
  const a = run([]), b = run(['--since', '20270101']), quoted = r => [...r.stdout.matchAll(/^ {2}(\d{8})_/gm)].map(m => m[1]).join();
  ok(a.status === 0 && (a.stdout.match(/^LOADED 200 /gm) || []).length === 8 && (a.stdout.match(/^CHANGED 200 /gm) || []).length === 3, 'recheck-walled: reports all 8 unread pages and all 3 cited sources: ' + a.stderr);
  ok(/tabled documents listed: 2; naming medical travel: \['\/a\/TD-1-Medical%20Travel\.pdf'\]/.test(a.stdout), 'recheck-walled: each tabled document counted once, the medical travel one named');
  ok(quoted(a) === '20261106,20270201' && /2 English transcripts since 20261106/.test(a.stdout), 'recheck-walled: by default reads the English transcripts from 2026-11-06 on, that day included: ' + quoted(a));
  ok(quoted(b) === '20270201' && /1 English transcripts since 20270101/.test(b.stdout), 'recheck-walled: --since leaves older transcripts out: ' + quoted(b));
}
{ // with no network this suite must say what it could not run, count it as a failure, and still print its summary
  const r = child(process.execPath, [__filename], { DAWN_SPACE_FILE: path.join(__dirname, 'no-such-file.js') });
  ok(r.status === 1 && /FAIL shared Dawn Space module not reachable/.test(r.stderr) && /\d+ passed, 1 failed$/m.test(r.stdout), 'suite: shared module unreachable → one clear failure and a summary, not a crash: ' + r.stdout);
}

// --- live --------------------------------------------------------------------------------
async function live() {
  const md5 = b => crypto.createHash('md5').update(b).digest('hex');
  const base = process.env.OPENHEALTH_BASE || 'https://openhealth.dawnstudio.app/';
  for (const f of ['index.html', 'cards.js', 'space.js', 'site.webmanifest', 'icon-512.png', 'icon-192.png', 'icon-maskable-512.png', 'apple-touch-icon.png']) {
    const r = await fetch(base + (f === 'index.html' ? '' : f) + '?v=' + Date.now(), { cache: 'no-store' });
    const body = Buffer.from(await r.arrayBuffer());
    ok(r.status === 200, 'live ' + f + ' 200: ' + r.status);
    const local = md5(fs.readFileSync(path.join(__dirname, f)));
    ok(md5(body) === local, 'live ' + f + ' md5 ' + md5(body) + ' == repo ' + local);
  }
  { const r = await fetch(SHARED_URL + '?v=' + Date.now(), { cache: 'no-store' }); const b = Buffer.from(await r.arrayBuffer());
    ok(r.status === 200 && md5(b) === SHARED_MD5, 'live shared Dawn Space ' + r.status + ' md5 ' + md5(b) + ' == pinned ' + SHARED_MD5); }
  // bridges: each sibling page still has the anchor we link to
  for (const b of S.BRIDGES) {
    const u = new URL(b.url), anchor = u.hash.slice(1);
    const r = await fetch(u.origin + u.pathname + u.search, { cache: 'no-store' });
    const t = await r.text();
    ok(r.status === 200 && t.includes('id="' + anchor + '"'), 'bridge ' + b.id + ' live with #' + anchor);
  }
}

publishTests().then(() => process.argv.includes('--live') ? live() : undefined).catch(e => ok(false, 'async tests: ' + (e.stack || e.message))).then(finish);
