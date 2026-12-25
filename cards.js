/* OpenHealth seed content pack v1 — the four halls (生老病死) × starter cards.
 * One source of truth for the published cards. test.js fails if any rule breaks:
 *  - every card is in one of the four halls, in both EN and 繁中, with the same shape in both;
 *  - every card has red flags ("get help now if") and questions to ask a clinician;
 *  - every card is sourced (https, from a listed health authority) and dated; a card whose
 *    `checked` date is older than REVIEW_DAYS is stale, and stale cards are defects;
 *  - no dosing: cards never tell a person how much of a medicine to take;
 *  - a clinician review is shown only from a complete record (name, MCHK reg. no., date, version read).
 * Drafted from OpenTeacher content pack v1 (openteacher/source/content-packs/openhealth/content-pack-v1.md),
 * re-checked against the live sources on 2026-12-06 (see README for corrections).
 * Plain script, no build, no dependencies. Exposes window.OpenHealthCards and module.exports.
 */
(function (root) {
  'use strict';

  var REVIEW_DAYS = 365;
  var EMERGENCY = { en: 'Emergency: Hong\u00a0Kong\u00a0999 · Canada\u00a0911', zh: '緊急求助：香港\u00a0999 · 加拿大\u00a0911' };

  // Hosts whose pages count as a source. Subdomains count too.
  // ha.org.hk = Hong Kong Hospital Authority (runs the public hospitals and clinics), added step 3 for system cards.
  // hcv.gov.hk = the Elderly Health Care Voucher Scheme (HK Department of Health), added step 4 for the caregiver pack.
  // fhs.gov.hk = the Family Health Service (HK Department of Health), runs the Maternal and Child Health Centres; added step 5.
  // chp.gov.hk = the Centre for Health Protection (HK Department of Health); its committee recommends the childhood vaccine programme; added step 6.
  // hkfsd.gov.hk = the Fire Services Department (HK), which runs the 999 emergency ambulance; added step 6.
  // Canada's system layer (step 6): each province's own official 811 page — healthlinkbc.ca (BC Ministry of Health),
  // albertahealthservices.ca (Alberta Health Services), quebec.ca (Gouvernement du Québec), novascotia.ca (Government of Nova Scotia).
  // Step 7: the other provinces' and territories' own official pages — ontario.ca (Government of Ontario, incl. health811.ontario.ca),
  // saskatchewan.ca, gov.mb.ca (Manitoba), gnb.ca (New Brunswick), gov.nl.ca (Newfoundland and Labrador), yukon.ca,
  // gov.nt.ca (Northwest Territories, incl. hss.gov.nt.ca). Each was read in a real browser on 2026-12-10.
  // Step 8 (records layer, PEI, Nunavut): gov.bc.ca (Government of British Columbia, Health Gateway), alberta.ca (Government of
  // Alberta, incl. myhealth.alberta.ca), princeedwardisland.ca (Government of PEI / Health PEI), gov.nu.ca (Government of Nunavut).
  // Step 9 (records gaps): nlhealthservices.ca (Newfoundland and Labrador Health Services, the province's one health authority, like
  // Alberta Health Services) — it runs MyHealthNL, which moved to MyChart on 29 April 2026, and no current gov.nl.ca page says so.
  // Step 10 (specialist referral, more provinces): primarycarealberta.ca (Primary Care Alberta, the provincial health agency that took
  // over primary care from Alberta Health Services in 2025; albertahealthservices.ca/aop/Page14114.aspx now redirects to its FAST page).
  // Step 12 (freshness of the Nunavut referral line): assembly.nu.ca (Legislative Assembly of Nunavut), which hosts the Department of
  // Health's own tabled "Medical Travel Policy Review: What We Heard" report (August 2025); gov.nu.ca returned 403 for the report's page.
  var SOURCE_HOSTS = ['who.int', 'nhs.uk', 'cdc.gov', 'healthbureau.gov.hk', 'ha.org.hk', 'hcv.gov.hk', 'fhs.gov.hk', 'chp.gov.hk',
    'hkfsd.gov.hk', 'healthlinkbc.ca', 'albertahealthservices.ca', 'quebec.ca', 'novascotia.ca',
    'ontario.ca', 'saskatchewan.ca', 'gov.mb.ca', 'gnb.ca', 'gov.nl.ca', 'yukon.ca', 'gov.nt.ca',
    'gov.bc.ca', 'alberta.ca', 'princeedwardisland.ca', 'gov.nu.ca', 'nlhealthservices.ca', 'primarycarealberta.ca', 'assembly.nu.ca'];

  // Clinician review (step 3 decision, 2026-12-10): a named volunteer doctor reviews a card; the page shows
  // who (name), their Medical Council of Hong Kong registration number, the date, and which version they read
  // (the card's `checked` date at review time). A card edited after review shows as awaiting re-review.
  // Until a real reviewer signs, no card carries `review`, and every card says it is not yet reviewed.
  // Shape: review: { by: 'Dr Chan Tai Man', reg: 'M12345', date: 'YYYY-MM-DD', version: '<checked date read>' }

  var HALLS = [
    { id: 'sheng', zh: '生', en: 'Birth' },
    { id: 'lao',   zh: '老', en: 'Aging' },
    { id: 'bing',  zh: '病', en: 'Illness' },
    { id: 'si',    zh: '死', en: 'End of life' }
  ];

  var CARDS = [
    {
      id: 'baby-fever', hall: 'sheng', checked: '2026-12-06',
      sources: [{ name: 'NHS — High temperature (fever) in children', url: 'https://www.nhs.uk/symptoms/fever-in-children/' }],
      en: {
        title: 'Fever in babies and children: when to watch at home, when to go now',
        gist: 'Most fevers in children are the body fighting a virus and pass on their own. A baby under 3 months with 38°C or more needs a doctor now — do not wait.',
        know: [
          'A high temperature is 38°C or more. Use a digital thermometer; touching the forehead is not accurate.',
          'Keep them drinking (breast or formula feeds as usual) and do not over-wrap them.',
          'Watch the whole child, not just the number: are they feeding, alert, breathing easily?',
          'Fever medicine makes a child comfortable; it does not treat the cause. Paracetamol is not for babies under 2 months, ibuprofen not for babies under 3 months or under 5kg — follow the packet or ask a pharmacist.'
        ],
        flags: [
          'Under 3 months old with 38°C or more',
          '3 to 6 months old with 39°C or more',
          'Stiff neck, bothered by light, or a rash that does not fade when you press a glass on it',
          'A fit (seizure) for the first time, or hard to wake / floppy',
          'Signs of dehydration: dry nappies, no tears, sunken eyes',
          'Fever lasting 5 days or more — or you feel something is badly wrong'
        ],
        ask: ['At this age, what temperature or how many days means come back?', 'Which signs mean go straight to the emergency department?']
      },
      zh: {
        title: '嬰兒同小朋友發燒：幾時喺屋企睇住，幾時要即刻去',
        gist: '小朋友發燒多數係身體打緊病毒，會自己好返。但三個月以下嘅 BB 燒到 38 度或以上，就要即刻睇醫生，唔好等。',
        know: [
          '38°C 或以上就係發燒。用電子探熱針，摸額頭唔準。',
          '畀足水份（人奶／奶粉照常餵），唔好焗住佢。',
          '睇成個人，唔好淨係睇個數字：肯唔肯食、醒唔醒神、呼吸順唔順。',
          '退燒藥係令佢舒服啲，唔係醫個病因。兩個月以下唔好畀撲熱息痛，三個月以下或者唔夠 5kg 唔好畀布洛芬——跟包裝指示，或者問藥劑師。'
        ],
        flags: [
          '未夠 3 個月大，燒到 38°C 或以上',
          '3 至 6 個月大，燒到 39°C 或以上',
          '條頸硬、怕光，或者出疹用玻璃杯壓住都唔退色',
          '第一次抽筋，或者叫唔醒、軟癩癩',
          '脫水跡象：尿片乾、喊冇眼淚、眼窩凹陷',
          '燒咗 5 日或以上——或者你覺得好唔對路'
        ],
        ask: ['佢呢個年紀，幾多度或者燒幾多日就要返嚟？', '有咩徵狀就要直接去急症室？']
      }
    },
    {
      id: 'milestones', hall: 'sheng', checked: '2026-12-06',
      sources: [{ name: 'CDC — Learn the Signs. Act Early. Milestones', url: 'https://www.cdc.gov/act-early/milestones/index.html' }],
      en: {
        title: 'Child development milestones: how to read them without scaring yourself',
        gist: 'A milestone is a skill most children (75% or more) can do by that age. It is a line for “talk to the doctor early”, not a test score.',
        know: [
          'Examples (CDC): 2 months — smiles when you talk, holds head up on tummy. 6 months — rolls from tummy to back. 1 year — pulls up to stand, waves bye-bye. 2 years — says two words together like “more milk”, kicks a ball, runs.',
          'Children move at their own pace; look at the trend, not one day.',
          'Doctors use standard screening tools; US paediatric advice is to screen at 9, 18 and 30 months. Screening is triage, not a diagnosis.'
        ],
        flags: [
          'Your child has lost a skill they used to have — always take this seriously',
          'A milestone for their age is still missing',
          'You keep feeling something is not right — that worry is reason enough to ask'
        ],
        ask: ['Which milestones are not there yet — do we watch, or screen now?', 'What can we do at home to help with this?']
      },
      zh: {
        title: '小朋友發展里程碑：點睇先唔會自己嚇自己',
        gist: '里程碑係「大多數小朋友（75% 或以上）去到呢個年紀識做」嘅技能。佢係一條「早啲同醫生傾」嘅線，唔係考試分數。',
        know: [
          '例子（CDC）：2 個月——你同佢講嘢會笑、趴住識抬頭；6 個月——識由趴轉身；1 歲——識扶住企起身、揮手拜拜；2 歲——識講兩個字埋一齊（例如「仲要奶」）、識踢波、識跑。',
          '每個小朋友速度唔同，睇趨勢，唔好睇單日表現。',
          '醫生會用標準篩查工具；美國兒科建議喺 9、18、30 個月做。篩查係分流，唔係診斷。'
        ],
        flags: [
          '本來識做嘅嘢唔識咗（退步）——一定要認真對待',
          '到咗年紀，仍然未做到該年紀嘅里程碑',
          '你一直覺得唔妥——擔心本身已經係去問嘅理由'
        ],
        ask: ['佢邊幾項未到？觀察多陣定而家做篩查？', '屋企可以做啲咩幫佢？']
      }
    },
    {
      // step 5, new parents (2026-12-10): re-checked against the live Family Health Service pages (EN + 繁中).
      id: 'hk-maternal-child-health-centre', hall: 'sheng', checked: '2026-12-10',
      sources: [
        { name: 'Family Health Service, Department of Health (HK) — Child Health Service', url: 'https://www.fhs.gov.hk/english/main_ser/child_health/child_health.html' },
        { name: 'Family Health Service — Schedule of the integrated child health programme', url: 'https://www.fhs.gov.hk/english/main_ser/child_health/child_health_schedule.html' },
        { name: 'Family Health Service — Registration for Child Health Service', url: 'https://www.fhs.gov.hk/english/doc_br/child_health_service.html' },
        { name: 'Family Health Service — Maternal and Child Health Centres', url: 'https://www.fhs.gov.hk/english/centre_det/maternal/maternal.html' }
      ],
      en: {
        title: 'Hong Kong Maternal and Child Health Centres: free check-ups and vaccines from birth to age 5',
        gist: 'The Department of Health’s Maternal and Child Health Centres (MCHCs) run one child health programme from birth to 5 years: parenting help, the vaccines of the Hong Kong Childhood Immunisation Programme, and growth, development, hearing and vision checks. Free for Eligible Persons.',
        know: [
          'Child health services are free for Eligible Persons — Hong Kong resident children under 11 count. Non-eligible persons pay HK$365 a visit (Family Health Service).',
          'The schedule: vaccines at 1, 2, 4, 6, 12 and 18 months; growth checks from newborn to 4 years; development checks at 6, 12 and 18 months (more if needed); a hearing screen offered under 4 months; vision screening from age 4 (Family Health Service).',
          'Every centre works by appointment. Book soon after birth: babies with problems such as newborn jaundice or breastfeeding difficulty should be seen without delay. Book in person during a child health session or by phone (Family Health Service).',
          'First visit: bring the birth certificate (or the parents’ Hong Kong identity cards if it is not ready), the newborn hospital discharge record, the Child Health Record and the filled-in First Registration Form. Questions between visits: the Family Health Service 24-hour Information Hotline, 2112 9900 (Family Health Service).'
        ],
        flags: [
          'Trouble breathing, a fit, or a baby who is floppy or hard to wake — call 999 now; this is not for the centre appointment',
          'Yellow skin or eyes in a newborn, or the baby is not feeding — contact the centre now for an early appointment, or see a doctor today; do not wait for the scheduled visit'
        ],
        ask: ['Which vaccines are due next, and when?', 'Is my child’s growth and development on track for this age, and what should I watch for before the next visit?']
      },
      zh: {
        title: '香港母嬰健康院：初生至五歲嘅免費檢查同疫苗',
        gist: '衞生署母嬰健康院為初生至五歲兒童提供「幼兒健康及發展綜合計劃」：親職教育、按「香港兒童免疫接種計劃」打針，同埋生長、發展、聽力、視力檢查。符合資格人士免費。',
        know: [
          '符合資格人士（包括 11 歲以下香港居民兒童）兒童健康服務全免；非符合資格人士每次 365 元（家庭健康服務）。',
          '時間表：一個月、兩個月、四個月、六個月、一歲同一歲半打針；初生至四歲監察生長；六個月、一歲、一歲半做發展監察（有需要會加）；四個月以下嬰兒有聽力普查；四歲或以上做學前視力普查（家庭健康服務）。',
          '所有母嬰健康院都要預約。BB 出世後盡早約：有初生嬰兒黃疸、餵母乳問題等情況要盡快睇。可以喺兒童健康服務時段親身去，或者打電話約（家庭健康服務）。',
          '首次登記帶：出世紙（未有就帶父母嘅香港身份證）、初生嬰兒出院記錄、兒童健康記錄，同填好嘅「兒童健康服務 – 首次登記表格」。兩次覆診之間有疑問，可以打家庭健康服務 24 小時資訊熱線 2112 9900（家庭健康服務）。'
        ],
        flags: [
          '呼吸困難、抽筋，或者 BB 軟晒、叫唔醒——即刻打 999，唔係等健康院預約',
          '初生 BB 皮膚或者眼白變黃，或者唔肯食奶——即刻聯絡健康院提早約，或者今日睇醫生；唔好等預定嗰次'
        ],
        ask: ['下一針係咩疫苗？幾時打？', '我個仔／女嘅生長同發展，以呢個年紀嚟講正唔正常？下次覆診前要留意咩？']
      }
    },
    {
      // step 6, new parents (2026-12-10): the vaccine schedule itself, re-checked against the live Family Health Service page (EN + 繁中).
      id: 'hk-childhood-immunisation', hall: 'sheng', checked: '2026-12-10',
      sources: [
        { name: 'Family Health Service, Department of Health (HK) — Hong Kong Childhood Immunisation Programme', url: 'https://www.fhs.gov.hk/english/main_ser/child_health/child_health_recommend.html' },
        { name: 'Centre for Health Protection (HK) — Scientific Committee on Vaccine Preventable Diseases', url: 'https://www.chp.gov.hk/en/static/24008.html' },
        { name: 'NHS — Anaphylaxis', url: 'https://www.nhs.uk/conditions/anaphylaxis/' }
      ],
      en: {
        title: 'Hong Kong Childhood Immunisation Programme: which vaccine at which age',
        gist: 'The Centre for Health Protection’s Scientific Committee on Vaccine Preventable Diseases recommends the Hong Kong Childhood Immunisation Programme. Maternal and Child Health Centres give its vaccines from birth to 5 years; in primary school, the Department of Health’s School Immunisation Teams give them at school.',
        know: [
          'Babies (Family Health Service): newborn — BCG and hepatitis B (1st dose); 1 month — hepatitis B (2nd); 2 months — DTaP-IPV (1st) and pneumococcal (1st); 4 months — DTaP-IPV (2nd) and pneumococcal (2nd); 6 months — DTaP-IPV (3rd) and hepatitis B (3rd).',
          'Toddlers (Family Health Service): 12 months — MMR (measles, mumps, rubella; 1st), pneumococcal booster and varicella (chickenpox; 1st); 18 months — DTaP-IPV booster and MMRV (2nd), for children born on or after 1 July 2018.',
          'At school (Family Health Service): Primary 1 — DTaP-IPV booster; Primary 5 — HPV vaccine (1st) for eligible girls; Primary 6 — dTap-IPV booster and HPV (2nd). DTaP-IPV protects against diphtheria, tetanus, whooping cough (pertussis) and polio.',
          'The Department of Health advises getting vaccines where your child usually lives, not while travelling. Leaving Hong Kong: arrange the next doses at your destination. Private clinics also offer vaccines outside the programme (such as influenza, rotavirus or hepatitis A); ask your family doctor about their benefits and risks (Family Health Service).'
        ],
        flags: [
          'Soon after a vaccine: swelling of the throat or tongue, trouble breathing, noisy breathing, or pale, floppy and hard to wake — call 999 now (NHS: anaphylaxis)',
          'A baby under 3 months with a temperature of 38°C or more, after a vaccine or not — see a doctor now'
        ],
        ask: ['Which vaccines are due at the next visit, and is my child up to date?', 'We missed a dose (or are moving abroad) — how do we catch up?']
      },
      zh: {
        title: '香港兒童免疫接種計劃：幾多歲打咩針',
        gist: '「香港兒童免疫接種計劃」由衞生防護中心轄下嘅「疫苗可預防疾病科學委員會」提出建議。初生至五歲由母嬰健康院打針；讀小學之後，由衞生署學童免疫注射小組到學校打。',
        know: [
          'BB（家庭健康服務）：初生——卡介苗、乙型肝炎疫苗（第一針）；一個月——乙型肝炎（第二針）；兩個月——白喉、破傷風、無細胞型百日咳及滅活小兒麻痺混合疫苗（DTaP-IPV，第一針）同肺炎球菌疫苗（第一針）；四個月——DTaP-IPV（第二針）同肺炎球菌（第二針）；六個月——DTaP-IPV（第三針）同乙型肝炎（第三針）。',
          '幼兒（家庭健康服務）：十二個月——麻疹、流行性腮腺炎及德國麻疹混合疫苗（MMR，第一針）、肺炎球菌加強劑、水痘疫苗（第一針）；十八個月——DTaP-IPV 加強劑同麻疹、流行性腮腺炎、德國麻疹及水痘混合疫苗（MMRV，第二針），適用於 2018 年 7 月 1 日或以後出生嘅小朋友。',
          '學校（家庭健康服務）：小一——DTaP-IPV 加強劑；小五——合資格女學童打人類乳頭瘤病毒疫苗（HPV，第一針）；小六——dTap-IPV 加強劑同 HPV（第二針）。DTaP-IPV 預防白喉、破傷風、百日咳同小兒麻痺。',
          '衞生署建議喺小朋友通常居住嘅地方打針，唔建議外遊期間打。要離開香港：記住喺當地安排之後嘅針。私家診所亦有計劃以外嘅疫苗（例如流感、輪狀病毒、甲型肝炎），打之前問家庭醫生有咩好處同風險（家庭健康服務）。'
        ],
        flags: [
          '打針後唔耐：喉嚨或者脷腫、呼吸困難、呼吸有雜音，或者面青、軟晒、叫唔醒——即刻打 999（NHS：嚴重過敏反應）',
          '三個月以下 BB 探熱 38°C 或以上，無論係咪啱啱打完針——即刻睇醫生'
        ],
        ask: ['下次覆診要打邊幾針？我個小朋友有冇漏針？', '我哋漏咗一針（或者就嚟移民）——點樣補返？']
      }
    },
    {
      // step 6, new parents (2026-12-10): antenatal care moving to the Hospital Authority, and postnatal care at the MCHCs; re-checked against the live Family Health Service pages (EN + 繁中).
      id: 'hk-antenatal-postnatal', hall: 'sheng', checked: '2026-12-10',
      sources: [
        { name: 'Family Health Service, Department of Health (HK) — Antenatal Service', url: 'https://www.fhs.gov.hk/english/main_ser/process.html' },
        { name: 'Family Health Service — Postnatal Service', url: 'https://www.fhs.gov.hk/english/main_ser/postnatal_service.html' },
        { name: 'NHS — Your baby’s movements', url: 'https://www.nhs.uk/pregnancy/keeping-well/your-babys-movements/' },
        { name: 'NHS — Vaginal bleeding in pregnancy', url: 'https://www.nhs.uk/pregnancy/related-conditions/common-symptoms/vaginal-bleeding/' }
      ],
      en: {
        title: 'Pregnancy check-ups in Hong Kong are moving to the hospitals — and the check-up for you after the birth',
        gist: 'Since 6 July 2026, the Department of Health is handing its Maternal and Child Health Centre antenatal service to the Hospital Authority in phases. Your first antenatal visit is now with the obstetrics department of the public hospital where you plan to give birth. After the birth, the centres still check on the mother.',
        know: [
          'Phase 1 (since 6 July 2026): antenatal care from 15 Maternal and Child Health Centres moved to 9 public hospitals. Book the first visit with that hospital’s obstetrics department through “BookHA” in the HA Go app, or apply in person. Phase 2, in 2027: Prince of Wales Hospital, with Fanling, Wong Siu Ching and Lek Yuen centres — until then, those three centres still see women who plan to give birth there (Family Health Service).',
          'Already booked at a centre for July 2026 or later: go to that appointment as planned; the staff explain where the next visits will be. Non-local expectant mothers book their first antenatal visit with a Hospital Authority obstetrics department (Family Health Service).',
          'The first antenatal visit covers your obstetric, personal and family medical history, an examination if needed, a urine test for sugar and protein, and antenatal blood tests. Bring your Hong Kong identity card, proof of address from the last 6 months, the pregnancy test result and a urine sample (Family Health Service).',
          'After the birth, the centres’ postnatal service checks the mother: a health assessment, weight and blood pressure, screening for postnatal depression, counselling for low mood, breastfeeding coaching and family planning advice. Some items, such as contraception, cost extra (Family Health Service).'
        ],
        flags: [
          'Pregnant and bleeding with severe tummy pain, shoulder pain, feeling faint or dizzy, or heavy bleeding (soaking a pad soon after putting it on) — call 999 now (NHS)',
          'Your baby is moving less than usual, has stopped moving, or the pattern has changed — call the hospital’s maternity ward now, even in the middle of the night; do not wait until morning (NHS)'
        ],
        ask: ['Which hospital am I booked to give birth in, and where is my next antenatal visit?', 'After the birth, when is my own check-up, and who can I talk to if my mood stays low?']
      },
      zh: {
        title: '香港產前檢查搬去公立醫院——同埋生完之後媽媽自己嘅檢查',
        gist: '由 2026 年 7 月 6 日起，衞生署母嬰健康院嘅產前服務分階段整合到醫管局。而家第一次產前檢查，要約你打算分娩嗰間公立醫院嘅產科。生完之後，母嬰健康院仍然會幫媽媽做檢查。',
        know: [
          '第一階段（2026 年 7 月 6 日起）：十五間母嬰健康院嘅產前服務整合到九間公立醫院。第一次產前檢查經「HA Go」嘅「預約通」向該醫院產科申請，或者親身申請。第二階段喺 2027 年：威爾斯親王醫院，同粉嶺、王少清、瀝源三間母嬰健康院——喺此之前，呢三間健康院繼續照顧打算喺威爾斯親王醫院分娩嘅孕婦（家庭健康服務）。',
          '已經約咗 2026 年 7 月或以後去母嬰健康院：照約好嘅時間去，職員會講清楚之後喺邊度覆診。非本地孕婦要向醫管局產科部門預約第一次產前檢查（家庭健康服務）。',
          '第一次產前檢查包括：婦產科、個人同家族病歷，有需要時做身體檢查，驗尿睇糖同蛋白，同產前驗血。要帶香港身份證、最近六個月嘅住址證明、驗孕結果同尿液樣本（家庭健康服務）。',
          '生完之後，母嬰健康院嘅產後服務會幫媽媽做：健康評估、量體重同血壓、產後抑鬱篩查、情緒問題輔導、餵哺母乳指導同家庭計劃建議。部分項目（例如避孕方法）要額外收費（家庭健康服務）。'
        ],
        flags: [
          '懷孕期間出血，同時肚好痛、膊頭痛、頭暈或者覺得就嚟暈，或者出血好多（啱啱換嘅衞生巾好快濕晒）——即刻打 999（NHS）',
          'BB 郁得少過平時、唔再郁，或者郁動規律變咗——即刻打電話去醫院產房，半夜都要打，唔好等到天光（NHS）'
        ],
        ask: ['我約咗喺邊間醫院分娩？下次產前檢查喺邊度？', '生完之後，我自己幾時做檢查？如果情緒一直好低落，可以搵邊個傾？']
      }
    },
    {
      id: 'falls', hall: 'lao', checked: '2026-12-06',
      sources: [{ name: 'WHO — Falls fact sheet', url: 'https://www.who.int/news-room/fact-sheets/detail/falls' }],
      en: {
        title: 'Falls in older people: how to prevent them, and what to do after one',
        gist: 'Falling is not an automatic part of growing old; much of it can be prevented. One fall is a signal to check the whole picture.',
        know: [
          'Falls are the second-leading cause of unintentional injury deaths worldwide; about 71% of fall deaths are in people aged 60 and over (WHO).',
          'Exercise for balance and strength cut the rate of falls by about 23% in trials; Tai Chi is one useful option (WHO).',
          'For people already at higher risk, checking and fixing home hazards (rails, non-slip floors, lighting) cut falls by about 38% (WHO).',
          'Ask a doctor or pharmacist to review medicines that can cause dizziness — do not stop any on your own.'
        ],
        flags: [
          'A knock to the head, then vomiting, growing drowsiness, confusion or slurred speech',
          'Fainted or blacked out — it may have been a faint, not a trip',
          'Cannot get up, or a limb looks deformed or cannot be moved',
          'Falls are becoming frequent — the pattern itself needs checking',
          'Takes blood thinners and hit their head — get checked the same day, even if they seem fine'
        ],
        ask: ['What most likely caused this fall?', 'Should they have a full falls-risk assessment, including medicines and eyesight?']
      },
      zh: {
        title: '長者跌倒：點預防，跌咗之後點跟進',
        gist: '跌倒唔係「老咗必然」，好多可以預防。跌過一次，就當係身體畀你嘅訊號，要成套咁查一次。',
        know: [
          '全球計，跌倒係意外受傷死亡嘅第二大原因；跌倒死亡約 71% 係 60 歲以上（WHO）。',
          '練平衡同腳力嘅運動，研究中減少約 23% 跌倒；太極係有效選項之一（WHO）。',
          '對本身高風險嘅人，家居評估同改裝（扶手、防滑、光線）減少約 38% 跌倒（WHO）。',
          '請醫生或藥劑師覆檢會令人頭暈嘅藥——唔好自己停藥。'
        ],
        flags: [
          '撞到頭，之後嘔、越嚟越眼瞓、混亂或者講嘢唔清',
          '跌嗰陣暈咗——可能係暈倒，唔係絆倒',
          '起唔返身，或者手腳變形、郁唔到',
          '跌倒越嚟越密——呢個模式本身就要查',
          '食緊薄血藥又撞到頭——就算睇落冇事，都要即日求醫檢查'
        ],
        ask: ['今次跌倒最可能係咩原因？', '使唔使做全面跌倒風險評估（包括藥物同視力）？']
      }
    },
    {
      id: 'memory', hall: 'lao', checked: '2026-12-06',
      sources: [
        { name: 'NHS — Memory loss (amnesia)', url: 'https://www.nhs.uk/conditions/memory-loss-amnesia/' },
        { name: 'NHS — Symptoms of dementia', url: 'https://www.nhs.uk/conditions/dementia/symptoms-and-diagnosis/symptoms/' }
      ],
      en: {
        title: 'Memory slips: normal aging, or something to check?',
        gist: 'Forgetting a name and remembering it later is common with age. Memory problems that start to get in the way of daily life should be checked by a doctor.',
        know: [
          'Memory loss can be a natural part of getting older, or come from common, treatable things: stress, anxiety, depression, poor sleep (NHS).',
          'Early signs of dementia include memory loss, trouble with familiar daily tasks (like getting the change wrong when shopping), losing the thread of a conversation or the right word, and confusion about time and place (NHS).',
          'Mild symptoms that are not yet dementia are called mild cognitive impairment (MCI) — worth following up, not a verdict.',
          'Do not self-diagnose. Bring someone who can describe the changes to the appointment.'
        ],
        flags: [
          'Confusion that comes on suddenly over hours or days — get urgent medical help',
          'Getting lost on a familiar route, or wandering',
          'Memory problems are affecting day-to-day life (money, medicines, cooking)'
        ],
        ask: ['Does this look like normal aging, or should we look further?', 'Could a medicine or another health problem be causing it?']
      },
      zh: {
        title: '記性差：係正常老化，定要去查？',
        gist: '間中唔記得人名、之後又諗返，老咗好常見。記性差到開始影響日常生活，就要睇醫生。',
        know: [
          '記性差可以係正常老化，亦可以係常見而醫得返嘅原因：壓力、焦慮、抑鬱、瞓得唔好（NHS）。',
          '認知障礙症早期徵狀包括：記性差、熟悉嘅日常事做唔到（例如買嘢找錯錢）、跟唔到對話或者諗唔到字、搞亂時間同地方（NHS）。',
          '徵狀輕微、未去到認知障礙症，叫輕度認知障礙（MCI）——值得跟進，唔係宣判。',
          '唔好自己診斷。覆診最好帶埋屋企人，佢哋嘅觀察好重要。'
        ],
        flags: [
          '幾個鐘或者幾日之內突然變得好混亂——要即刻求醫',
          '喺熟悉嘅路迷路，或者行失咗',
          '記性已經影響日常生活（錢銀、藥物、煮食）'
        ],
        ask: ['呢啲改變似正常老化，定要進一步查？', '會唔會係藥物或者其他身體問題引起？']
      }
    },
    {
      id: 'hk-specialist-referral', hall: 'lao', checked: '2026-12-10',
      sources: [
        { name: 'Hospital Authority (HK) — Specialist Out-patient Clinics', url: 'https://www.ha.org.hk/visitor/ha_visitor_index.asp?Content_ID=10053&Lang=ENG' },
        { name: 'Hospital Authority (HK) — Triage Arrangements of Specialist Out-patient Clinics', url: 'https://www.ha.org.hk/visitor/ha_visitor_index.asp?Content_ID=214169&Lang=ENG' }
      ],
      en: {
        title: 'Hong Kong public specialist clinics: how a referral and the wait work, for a parent you care for',
        gist: 'In Hong Kong, a public specialist (SOPC) appointment starts with a referral letter from a doctor. The clinic sorts each new referral by how urgent it looks, which sets how long the wait is.',
        know: [
          'Start with a Family Medicine Clinic or a private family doctor; they refer on if a specialist is needed. To book, bring the HK Identity Card (or other valid ID), a referral letter from a local registered doctor issued in the last three months, and the home address (Hospital Authority).',
          'Many specialties take new-case bookings in the HA Go app (“BookHA”). At the first visit, bring ID plus any test reports and X-ray films (Hospital Authority).',
          'A nurse, then a specialist, reads each referral and sorts it: urgent (Priority 1), semi-urgent (Priority 2) or stable (Routine). Urgent and semi-urgent cases are seen within about 2 weeks and 8 weeks, as far as possible; Routine waits longer (Hospital Authority).',
          'The category depends on what the referral letter and reports show, so a clear letter matters. Waiting times differ by clinic and are published on the Hospital Authority website.'
        ],
        flags: [
          'Their condition turns acute while waiting — go to an Accident and Emergency department now; do not wait for the appointment',
          'Their condition is getting worse but is not an emergency — call the specialist clinic and ask for an earlier appointment'
        ],
        ask: ['What does the referral letter say, and does it include the test results the specialist will need?', 'If things get worse while we wait, which signs mean call the clinic and which mean go to A&E?']
      },
      zh: {
        title: '香港公立專科門診：幫屋企長者轉介同輪候，點樣運作',
        gist: '喺香港，公立專科門診（SOPC）新症要由醫生轉介信開始。診所會按轉介睇落有幾急嚟分流，分流決定要等幾耐。',
        know: [
          '先睇家庭醫學診所或者私家／家庭醫生，有需要佢哋會轉介。預約要帶香港身份證（或有效身份證明文件）、本地註冊醫生最近三個月內簽發嘅轉介信，同住址資料（醫管局）。',
          '好多專科可以用「HA Go」入面嘅「預約通」申請新症。第一次覆診帶身份證明文件，有檢驗報告同 X 光片都一併帶埋（醫管局）。',
          '新症轉介先由護士、再由專科醫生睇，分做：緊急（第一優先類別）、半緊急（第二優先類別）、穩定（例行類別）。緊急同半緊急會盡量喺兩星期同八星期內安排睇；例行類別要等耐啲（醫管局）。',
          '分到邊類，睇轉介信同報告寫咗咩，所以轉介信寫得清楚好重要。各診所輪候時間唔同，醫管局網站有公佈。'
        ],
        flags: [
          '等緊期間病情變急——即刻去急症室，唔好等覆診',
          '病情轉差但未至於緊急——打去專科門診，要求提早約見'
        ],
        ask: ['轉介信寫咗啲咩？有冇附埋專科醫生需要嘅檢驗結果？', '等緊期間如果差咗，咩情況打去診所、咩情況去急症室？']
      }
    },
    {
      // step 4, caregiver pack (2026-12-10): re-checked against the live HA page (EN + 繁中, Content_ID 10052).
      id: 'hk-family-medicine-clinic', hall: 'lao', checked: '2026-12-10',
      sources: [{ name: 'Hospital Authority (HK) — Family Medicine Clinics (formerly General Out-patient Clinics)', url: 'https://www.ha.org.hk/visitor/ha_visitor_index.asp?Content_ID=10052&Lang=ENG' }],
      en: {
        title: 'Hong Kong Family Medicine Clinics: the everyday public doctor for a parent you care for',
        gist: 'Hospital Authority Family Medicine Clinics — called General Out-patient Clinics until October 2025 — mainly serve older people, people on low incomes and people with long-term illness. A stable long-term condition gets its next visit booked at the clinic; a short illness is booked for the next 24 hours.',
        know: [
          'Since 11 October 2025 the “General Out-patient Clinics” are called “Family Medicine Clinics”. Same public service, new name (Hospital Authority).',
          'Stable long-term conditions (for example diabetes or high blood pressure): after each visit, clinic staff book the next follow-up. You do not phone to book it (Hospital Authority).',
          'Short illnesses (for example flu or a cold): book a slot in the next 24 hours by the clinic telephone appointment system or “Book FMC” in the HA Go app. From 15 August 2026 the phone system only accepts calls that show caller ID (Hospital Authority).',
          'Bring an identity document to register. If they cannot make it, cancel early so the slot goes to someone else. Clinics also give injections and wound dressing, check diabetes and blood-pressure risk, and offer nurse, physiotherapist, occupational therapist and pharmacist help for high-risk long-term patients; some open evenings, Sundays and public holidays (Hospital Authority).'
        ],
        flags: [
          'Chest pain, trouble breathing, sudden weakness or confusion — call 999 or go to an Accident and Emergency department now; this is not a clinic booking',
          'Getting worse fast, or very unwell with no slot free — go to Accident and Emergency; do not wait for a booking',
          'A follow-up was missed and their regular medicines are running out — call the clinic now to rebook'
        ],
        ask: ['Will this clinic follow up this condition, and when is the next visit?', 'Can they have a diabetes or blood-pressure risk check, or help from a nurse or pharmacist with their medicines?']
      },
      zh: {
        title: '香港家庭醫學診所：照顧屋企長者嘅日常公營醫生',
        gist: '醫管局家庭醫學診所（2025 年 10 月前叫普通科門診）主要服務長者、低收入人士同長期病患者。病情穩定嘅長期病，覆診由診所約；突然唔舒服嘅小病，就預約未來 24 小時嘅診症時間。',
        know: [
          '2025 年 10 月 11 日起，「普通科門診診所」改名做「家庭醫學診所」。服務一樣，名唔同咗（醫管局）。',
          '病情穩定嘅長期病（例如糖尿病、高血壓）：每次覆診後，診所會按臨床需要約定下次覆診，唔使自己打電話約（醫管局）。',
          '偶發性小病（例如感冒、腸胃炎）：用家庭醫學診所電話預約系統，或者「HA Go」入面嘅「預約家庭醫學診所」，約未來 24 小時嘅時段。2026 年 8 月 15 日起，電話預約只接受有來電顯示嘅號碼（醫管局）。',
          '睇醫生要帶身份證明文件登記。去唔到請盡早取消，等其他人約得到。診所亦有打針、洗傷口、糖尿病同高血壓健康風險評估，仲有護士、物理治療師、職業治療師、藥劑師幫高危長期病患者；部份診所夜晚、星期日同公眾假期都開（醫管局）。'
        ],
        flags: [
          '心口痛、呼吸困難、突然手腳無力或者神智不清——即刻打 999 或者去急症室，唔係約門診',
          '病情急速轉差，或者好唔舒服但約唔到——去急症室，唔好等預約',
          '錯過咗覆診，長期藥就快食完——即刻打去診所重新約'
        ],
        ask: ['呢個病係咪由診所跟進？下次覆診幾時？', '可唔可以做糖尿病或者高血壓風險評估，或者搵護士、藥劑師幫手睇吓啲藥？']
      }
    },
    {
      // step 4, caregiver pack (2026-12-10): re-checked against the live voucher scheme pages (EN + 繁中).
      id: 'hk-elderly-health-voucher', hall: 'lao', checked: '2026-12-10',
      sources: [
        { name: 'Elderly Health Care Voucher Scheme (HK) — Eligible Elderly Persons and Annual Voucher Amount', url: 'https://www.hcv.gov.hk/en/hcvs/service_area.html' },
        { name: 'Elderly Health Care Voucher Scheme (HK) — FAQs for Voucher Recipients', url: 'https://www.hcv.gov.hk/en/faqs/faqs_vr.html' }
      ],
      en: {
        title: 'Hong Kong Elderly Health Care Vouchers: what a parent aged 65 or over can use them for',
        gist: 'People in Hong Kong aged 65 or over with a valid Hong Kong Identity Card get HK$2,000 of health care vouchers a year, for private primary care — not for public clinics, hospital stays, or simply buying products.',
        know: [
          'Who: aged 65 or over, holding a valid Hong Kong Identity Card or Certificate of Exemption. No need to register: the vouchers are put into their account on 1 January each year, from the year they become eligible (voucher scheme).',
          'How much: HK$2,000 a year. Unused vouchers carry forward, but the total on 1 January cannot go over the HK$8,000 limit; the amount over it is cancelled (voucher scheme).',
          'Where: at any private provider enrolled in the scheme, in person, for prevention or treatment. Not for public or government-subsidised services, not for in-patient stays, and not just to buy products such as medicines or glasses. They show the original identity card; a copy is not accepted, and providers should not charge a handling fee (voucher scheme).',
          'Balance: call 2838 0511, use the eHealth app, or read the voucher usage record the provider gives after each claim. Family or carers can help check (voucher scheme).'
        ],
        flags: [
          'An emergency — call 999 or go to an Accident and Emergency department now; the voucher balance never decides whether to get help',
          'Someone asks to keep their identity card, or to claim vouchers for a visit that did not happen — refuse, and call the scheme hotline 2838 2311'
        ],
        ask: ['Is this clinic enrolled in the voucher scheme, and how much of the vouchers will this visit use?', 'Can you explain the voucher usage record, so we can keep track of the balance?']
      },
      zh: {
        title: '香港長者醫療券：65 歲或以上嘅屋企長者可以點用',
        gist: '香港 65 歲或以上、持有效香港身份證嘅長者，每年有 2,000 元醫療券，用嚟睇私營基層醫療——唔可以用喺公營診所、住院，或者淨係買嘢。',
        know: [
          '邊個有：65 歲或以上，持有效香港身份證或入境處《豁免登記證明書》。唔使預先登記：由符合資格嗰年起，每年 1 月 1 日自動存入醫療券戶口（醫療券計劃）。',
          '幾多：每年 2,000 元。用唔晒可以留落嚟，但每年 1 月 1 日戶口總額唔可以超過 8,000 元上限，超出部份會被取消（醫療券計劃）。',
          '喺邊用：已登記參加計劃嘅私營醫療服務提供者，親身睇完先用，預防同治療都得。唔可以用喺公營或者政府資助服務、住院，亦唔可以淨係買藥、眼鏡等物品。要出示身份證正本，副本唔得；醫療服務提供者唔應該收手續費（醫療券計劃）。',
          '查餘額：打 2838 0511、用「醫健通」手機程式，或者睇每次用完醫生畀嘅「醫療券使用記錄」。親友或照顧者可以幫手查（醫療券計劃）。'
        ],
        flags: [
          '緊急情況——即刻打 999 或者去急症室；醫療券用剩幾多，永遠唔係決定求唔求醫嘅理由',
          '有人要求扣起長者張身份證，或者冇睇醫生都扣醫療券——拒絕，打計劃熱線 2838 2311'
        ],
        ask: ['呢間診所有冇登記參加醫療券計劃？今次會用幾多醫療券？', '可唔可以解釋吓張醫療券使用記錄，等我哋跟得到餘額？']
      }
    },
    {
      id: 'blood-pressure', hall: 'bing', checked: '2026-12-06',
      sources: [
        { name: 'WHO — First WHO report on hypertension (2023)', url: 'https://www.who.int/en/news/item/19-09-2023-first-who-report-details-devastating-impact-of-hypertension-and-ways-to-stop-it' },
        { name: 'NHS — High blood pressure', url: 'https://www.nhs.uk/conditions/high-blood-pressure-hypertension/' }
      ],
      en: {
        title: 'High blood pressure: why it is silent, and what the two numbers mean',
        gist: 'High blood pressure usually causes no symptoms while it damages blood vessels. The only way to know is to have it measured.',
        know: [
          'The top number is the pressure when the heart pumps; the bottom is when it rests. 140/90 or higher at a clinic, or 135/85 or higher at home, counts as high (NHS).',
          'It affects about 1 in 3 adults worldwide — about 1.3 billion people — and about half do not know they have it; only about 1 in 5 have it under control (WHO, 2023).',
          'Less salt, more fruit and vegetables, activity, not smoking and less alcohol all help. Many people also need medicine — feeling fine is not a reason to stop it on your own.'
        ],
        flags: [
          'Sudden chest pain or pressure that does not go away, or pain spreading to the arm, neck, jaw or back — call emergency services',
          'Chest pain with sweating, sickness, light-headedness or breathlessness',
          'Face drooping on one side, cannot lift an arm, or slurred speech (stroke signs) — call emergency services'
        ],
        ask: ['What should my target blood pressure be?', 'How should I record home readings so they are useful to you?']
      },
      zh: {
        title: '血壓高：點解叫「無聲殺手」，嗰兩個數字點理解',
        gist: '血壓高通常完全冇感覺，但一直喺度傷血管。唯一知道嘅方法，就係去量。',
        know: [
          '上面嗰個數係心臟泵血嗰陣嘅壓力，下面係放鬆嗰陣。診所量 140/90 或以上、屋企量 135/85 或以上，就算偏高（NHS）。',
          '全球約每 3 個成年人有 1 個——約 13 億人——而差唔多一半唔知自己有；控制得好嘅只有約五分之一（WHO，2023）。',
          '減鹽、多蔬果、多郁、戒煙、少飲酒都有幫助。好多人仲需要食藥——覺得冇事唔係自己停藥嘅理由。'
        ],
        flags: [
          '突然胸口痛或者壓住，唔消退，或者痛到手臂、頸、下巴、背——即刻打緊急電話',
          '胸口痛加出汗、作嘔、頭暈或者氣促',
          '一邊面歪、舉唔起手、講嘢唔清（中風徵狀）——即刻打緊急電話'
        ],
        ask: ['我嘅目標血壓應該係幾多？', '屋企量嘅數字點記錄先對你最有用？']
      }
    },
    {
      id: 'sleep-apnoea', hall: 'bing', checked: '2026-12-06',
      sources: [{ name: 'NHS — Sleep apnoea', url: 'https://www.nhs.uk/conditions/sleep-apnoea/' }],
      en: {
        title: 'Sleeping badly: the warning signs of sleep apnoea',
        gist: 'Loud snoring, breathing that stops and starts at night, and feeling exhausted all day can be sleep apnoea — worth getting checked.',
        know: [
          'In sleep apnoea the airway narrows during sleep, so breathing stops and starts. Signs at night: stopping and starting breathing, gasping, snorting or choking, waking a lot, loud snoring (NHS).',
          'During the day: feeling very tired, finding it hard to concentrate, mood swings, headaches on waking (NHS).',
          'You may not notice it yourself — a partner often does. Bring them to the appointment.',
          'Untreated, it is linked to high blood pressure, stroke, type 2 diabetes, heart disease and accidents caused by tiredness. A sleep test, often done at home, shows how severe it is (NHS).'
        ],
        flags: [
          'Someone has seen your breathing stop and start while you sleep',
          'So sleepy in the day that driving or using machines is risky — do not drive tired',
          'A child who snores loudly with pauses in breathing — see their doctor'
        ],
        ask: ['Do these symptoms sound like sleep apnoea — do I need a sleep test?', 'While I wait for the test, what should I do about driving?']
      },
      zh: {
        title: '瞓得唔好：睡眠窒息嘅警號',
        gist: '鼻鼾好大聲、瞓覺時呼吸停停下、日頭攰到死，可能係睡眠窒息——值得去查。',
        know: [
          '睡眠窒息即係瞓着時氣道收窄，呼吸停停下。夜晚徵狀：呼吸停咗又再開始、喘氣、扯鼻鼾聲或者好似啃親、成晚醒、大聲鼻鼾（NHS）。',
          '日頭：好攰、難集中、情緒起伏、起身頭痛（NHS）。',
          '自己未必知，枕邊人通常最先知。覆診可以帶埋佢去。',
          '唔處理，會同高血壓、中風、二型糖尿病、心臟病同埋因疲勞引致嘅意外有關。睡眠測試（多數可以喺屋企做）會睇嚴重程度（NHS）。'
        ],
        flags: [
          '有人見到你瞓覺時呼吸停停下',
          '日頭眼瞓到揸車或者操作機器有危險——攰就唔好揸車',
          '小朋友大聲鼻鼾加呼吸停頓——要睇醫生'
        ],
        ask: ['我呢啲徵狀似唔似睡眠窒息？使唔使做睡眠測試？', '等測試期間，揸車方面要點做？']
      }
    },
    {
      // step 5, the frightened 3am reader (2026-12-10): re-checked against the live Hospital Authority pages (EN + 繁中).
      id: 'hk-ae-triage', hall: 'bing', checked: '2026-12-10',
      sources: [
        { name: 'Hospital Authority (HK) — Accident & Emergency (A&E): triage system and service targets', url: 'https://www.ha.org.hk/visitor/ha_visitor_index.asp?Content_ID=10051&Lang=ENG' },
        { name: 'Hospital Authority (HK) — Fees and Charges', url: 'https://www.ha.org.hk/visitor/ha_visitor_index.asp?Content_ID=10045&Lang=ENG' },
        { name: 'Hospital Authority (HK) — Accident & Emergency Waiting Time', url: 'https://www.ha.org.hk/visitor/ha_visitor_index.asp?Content_ID=235504&Lang=ENG' }
      ],
      en: {
        title: 'Hong Kong public A&E at 3am: how triage decides who is seen first',
        gist: 'The Accident and Emergency departments of 18 Hospital Authority hospitals see people in order of how ill they are, not when they arrived. A triage nurse sorts every patient into five categories: critical, emergency, urgent, semi-urgent or non-urgent.',
        know: [
          'Critical (category I) is treated at once, without waiting. Targets: 95% of emergency (category II) patients within 15 minutes, 90% of urgent (category III) patients within 30 minutes. Semi-urgent and non-urgent patients should expect a longer wait (Hospital Authority).',
          'Fee for Eligible Persons: HK$400 per attendance; patients triaged critical or emergency do not pay it. Non-eligible persons: HK$2,100 (Hospital Authority).',
          'Leaving after triage but before seeing the doctor: apply within 24 hours of registering, through the HA Go app or the A&E registration office, for a refund — HK$350 for Eligible Persons, HK$1,850 for non-eligible persons (Hospital Authority).',
          'If it is not an emergency, the Hospital Authority asks you to see a public or private clinic instead. It publishes the current waiting time at each A&E department online (Hospital Authority).'
        ],
        flags: [
          'Chest pain, trouble breathing, heavy bleeding, sudden weakness or confusion, or someone you cannot wake — call 999 now',
          'Getting worse while you wait — tell the A&E staff at once; do not leave quietly'
        ],
        ask: ['What should make me come back, and how soon?', 'Who follows this up after A&E — a Family Medicine Clinic, a specialist clinic or my own doctor?']
      },
      zh: {
        title: '香港公立急症室，凌晨三點：分流點樣決定邊個先睇',
        gist: '醫管局 18 間公立醫院嘅急症室，係按病情輕重、唔係按登記先後睇症。分流護士會將每位病人分做五類：危殆、危急、緊急、次緊急、非緊急。',
        know: [
          '危殆（第 I 類）毋須等候，即時診治。服務目標：95% 危急（第 II 類）病人 15 分鐘內處理；90% 緊急（第 III 類）病人 30 分鐘內處理。次緊急同非緊急病人要等耐啲（醫管局）。',
          '符合資格人士每次 400 元；分流為危殆或危急嘅病人豁免收費。非符合資格人士每次 2,100 元（醫管局）。',
          '分流後、見醫生前離開：可以喺急症室登記後 24 小時內，經「HA Go」或者急症室登記處申請退款——符合資格人士退 350 元，非符合資格人士退 1,850 元（醫管局）。',
          '唔係緊急情況，醫管局請你去公立或者私家診所。醫管局網上有公布各急症室而家嘅等候時間（醫管局）。'
        ],
        flags: [
          '心口痛、呼吸困難、大量出血、突然手腳無力或者神智不清，或者叫唔醒——即刻打 999',
          '等緊嗰陣轉差——即刻話畀急症室職員知，唔好靜靜雞走'
        ],
        ask: ['有咩情況要返嚟？幾耐之內？', '急症室之後由邊個跟進——家庭醫學診所、專科門診，定係我自己嘅醫生？']
      }
    },
    {
      // step 6, the frightened 3am reader (2026-12-10): what to do before A&E at night; re-checked against the live Fire Services Department, Hospital Authority and Family Health Service pages (EN + 繁中).
      id: 'hk-night-before-ae', hall: 'bing', checked: '2026-12-10',
      sources: [
        { name: 'Fire Services Department (HK) — Information to be provided when making fire and ambulance calls', url: 'https://www.hkfsd.gov.hk/eng/fire_ambulance_services/fire_information.html' },
        { name: 'Hospital Authority (HK) — Accident & Emergency (A&E)', url: 'https://www.ha.org.hk/visitor/ha_visitor_index.asp?Content_ID=10051&Lang=ENG' },
        { name: 'Hospital Authority (HK) — Family Medicine Clinics (evening, Sunday and public holiday sessions)', url: 'https://www.ha.org.hk/visitor/ha_visitor_index.asp?Content_ID=10052&Lang=ENG' },
        { name: 'Family Health Service, Department of Health (HK) — Hotlines', url: 'https://www.fhs.gov.hk/english/hotlines/index.html' }
      ],
      en: {
        title: 'Hong Kong at night, before A&E: call 999, wait for a clinic, or go now?',
        gist: 'If it is an emergency, call 999. If it is not, the Hospital Authority asks you to see a public or private clinic rather than A&E, and some of its Family Medicine Clinics open in the evening, on Sundays and on public holidays. Hong Kong has no official 24-hour nurse phone line that we could find.',
        know: [
          'Calling 999 for an ambulance: stay calm; give the exact address (street, number, building, floor and room), your phone number, and what is wrong (for example, cardiac arrest or an injury); then answer the operator’s questions (Fire Services Department).',
          'A&E sees the sickest first, not whoever came first; patients who do not need emergency attendance should go to a public or private clinic (Hospital Authority).',
          'Some Hospital Authority Family Medicine Clinics open in the evening, on Sundays and on public holidays; the Hospital Authority publishes the list for 2026. Clinics generally open at 8:30 in the morning, and the HA Go app books a clinic slot in the next 24 hours (Hospital Authority).',
          'There is no official 24-hour nurse advice line in Hong Kong that we could find. The Family Health Service 24-hour hotline, 2112 9900, plays pre-recorded information; it cannot assess you. If you are unsure and frightened, treat it as an emergency (Family Health Service).'
        ],
        flags: [
          'Chest pain, trouble breathing, heavy bleeding, sudden weakness on one side, slurred speech or confusion, a fit, or someone you cannot wake — call 999 now',
          'Getting worse while you wait for a clinic to open — go to A&E or call 999; do not wait for the morning'
        ],
        ask: ['If this happens again at night, which signs mean A&E now, and which can wait for a clinic?', 'Which clinic near me opens in the evening or on Sundays?']
      },
      zh: {
        title: '香港深夜，去急症室之前：打 999、等診所，定即刻去？',
        gist: '緊急就打 999。唔緊急嘅話，醫管局請你去公立或者私家診所，唔好去急症室；部分家庭醫學診所喺夜間、星期日同公眾假期都有服務。我哋搵唔到香港有官方嘅 24 小時護士電話熱線。',
        know: [
          '打 999 叫救護車：保持冷靜；講清楚事發地址（街名、門牌號碼、大廈名稱、樓層同單位）、你嘅聯絡電話，同傷病者情況（例如心跳驟停、創傷）；跟住跟指引回答問題（消防處）。',
          '急症室按病情輕重、唔係按先到先得睇症；病人情況如果唔危急，應該去公立或者私家診所（醫管局）。',
          '部分醫管局家庭醫學診所喺夜間、星期日同公眾假期提供服務；醫管局有公布 2026 年度名單。診所一般上午 8 時 30 分開門，用「HA Go」可以預約未來 24 小時嘅診症時間（醫管局）。',
          '我哋搵唔到香港有官方嘅 24 小時護士諮詢熱線。家庭健康服務 24 小時資訊熱線 2112 9900 係預錄資訊，唔可以幫你評估病情。唔肯定又好驚嘅話，當緊急處理（家庭健康服務）。'
        ],
        flags: [
          '心口痛、呼吸困難、大量出血、突然一邊手腳無力、講嘢含糊或者神智不清、抽筋，或者叫唔醒——即刻打 999',
          '等診所開門期間轉差——去急症室或者打 999，唔好等到天光'
        ],
        ask: ['如果夜晚再發生，有咩徵狀要即刻去急症室？咩情況可以等診所？', '我附近邊間診所夜晚或者星期日有開？']
      }
    },
    {
      // step 6, decision 3's second half — Canada's system layer (2026-12-10): provincial 811 nurse lines, re-checked against each province's live official page.
      // step 7 (2026-12-10): Ontario, Saskatchewan, Manitoba, New Brunswick, Newfoundland and Labrador, Yukon and the NWT added, each read in a real
      // browser from its own official page. PEI (its site served a bot wall) and Nunavut (no official 811 page found) are not named.
      // step 8 (2026-12-10): PEI's Find Health Care page loaded in a plain browser that day (no workaround), so PEI 8-1-1 is added;
      // Nunavut is named from its own Department of Health page, which lists community health centres and no 811 line.
      id: 'ca-811-nurse-line', hall: 'bing', checked: '2026-12-10',
      sources: [
        { name: 'HealthLink BC (BC Ministry of Health) — 8-1-1 services', url: 'https://www.healthlinkbc.ca/find-care/healthlink-bc-8-1-1-services' },
        { name: 'Alberta Health Services — Health Link 811', url: 'https://www.albertahealthservices.ca/assets/healthinfo/link/phone/index.html' },
        { name: 'Gouvernement du Québec — Info-Santé 811', url: 'https://www.quebec.ca/en/health/finding-a-resource/info-sante-811' },
        { name: 'Nova Scotia 811', url: 'https://811.novascotia.ca/' },
        { name: 'Government of Ontario — Health811', url: 'https://health811.ontario.ca/static/guest/home' },
        { name: 'Government of Saskatchewan — HealthLine 811', url: 'https://www.saskatchewan.ca/residents/health/accessing-health-care-services/healthline' },
        { name: 'Manitoba Health — Contacts (Health Links–Info Santé)', url: 'https://www.gov.mb.ca/health/contact.html' },
        { name: 'Government of New Brunswick — Tele-Care 811', url: 'https://www.gnb.ca/en/topic/health-wellness/access-health-care/tele-care-811.html' },
        { name: 'Government of Newfoundland and Labrador — Help Lines (HealthLine 811)', url: 'https://www.gov.nl.ca/hcs/findhealthservices/helplines/' },
        { name: 'Government of Yukon — Access 24-hour health advice: 811', url: 'https://yukon.ca/en/811' },
        { name: 'NWT Health and Social Services — 811', url: 'https://www.hss.gov.nt.ca/en/services/811' },
        { name: 'Government of Prince Edward Island (Health PEI) — Find Health Care', url: 'https://www.princeedwardisland.ca/en/information/health-pei/find-health-care' },
        { name: 'Government of Nunavut, Department of Health — Health Care Service Delivery', url: 'https://www.gov.nu.ca/en/department-health/health-care-service-delivery' }
      ],
      en: {
        title: 'Canada at night: call 811 to talk to a nurse before the emergency department',
        gist: 'In much of Canada, dialling 811 reaches a nurse who can assess your symptoms and tell you whether to care for yourself at home, see a clinic, or go in now. Each province runs its own line, so the details differ. 811 is not for emergencies: call 911.',
        know: [
          'British Columbia — HealthLink BC 8‑1‑1, part of the Ministry of Health: free, for everyone in B.C. Nurses answer 24 hours a day, 7 days a week; pharmacists from 5 pm to 9 am; translation in over 130 languages (HealthLink BC).',
          'Alberta — Health Link 811: advice from a registered nurse 24/7, who asks questions, assesses symptoms and decides the best care for you; support in more than 240 languages (Alberta Health Services).',
          'Quebec — Info-Santé 811 (option 1): free and confidential, a nurse 24 hours a day, 365 days a year; service in English on request. Not available in the Cree Territory of James Bay or Nunavik (Gouvernement du Québec).',
          'Nova Scotia — 811: advice from a registered nurse, in over 125 languages including Cantonese; TTY 7‑1‑1 for people who are hearing impaired (Nova Scotia 811).',
          'Ontario — Health811: a registered nurse day or night, free, secure and confidential; call 811 (TTY 7‑1‑1) or chat online (Government of Ontario).',
          'Saskatchewan — HealthLine 811: free and confidential, open 24/7, with registered nurses, registered psychiatric nurses and registered social workers; translation in over 100 languages. If 811 does not connect, call 1‑877‑800‑0002 (Government of Saskatchewan).',
          'Manitoba — the province lists Health Links–Info Santé, not 811, for non-emergency questions: 204‑788‑8200 in Winnipeg, or toll-free 1‑888‑315‑9257 (Manitoba Health).',
          'New Brunswick — Tele-Care 811: free, bilingual and confidential, day or night; every caller can speak to a registered nurse, and the call usually takes about 10 minutes. You do not need a Medicare card to call (Government of New Brunswick).',
          'Newfoundland and Labrador — HealthLine 811: nurses 24/7 who listen, support you and connect you to health services in your area; also 1‑888‑709‑2929 (Government of Newfoundland and Labrador).',
          'Yukon — HealthLine 811: registered nurses any time of day, any day of the week, and an after-hours pharmacist from 5 pm to 9 am. There is no toll-free line, so airtime and long-distance charges may apply (Government of Yukon).',
          'Northwest Territories — 811: registered nurses 24/7 in every NWT community; English, with interpreters for French, NWT Indigenous languages and over 200 others; also 1‑844‑259‑1793 (NWT Health and Social Services).',
          'Prince Edward Island — 8‑1‑1: a registered nurse 24 hours a day, seven days a week, if you are unsure what to do about a health issue or need health information; TTY 7‑1‑1 (Government of Prince Edward Island).',
          'Nunavut — the territory’s health pages list no 811 nurse line. Community health centres in each community give primary care and emergency treatment, so contact the health centre in your community (Government of Nunavut).'
        ],
        flags: [
          'Chest pain, trouble breathing, heavy bleeding, sudden weakness on one side, slurred speech or confusion, a fit, or someone you cannot wake — call 911 now, not 811',
          'The nurse tells you to go to the emergency department — go now; do not wait to see if it passes'
        ],
        ask: ['Can 811 help with this tonight, or should I go in now?', 'Which walk-in or after-hours clinic near me is open now?']
      },
      zh: {
        title: '加拿大深夜：去急症室之前，打 811 搵護士',
        gist: '加拿大好多地方打 811 可以搵到護士，佢會評估你嘅徵狀，話你知可以喺屋企自己照顧、去診所，定係要即刻去急症室。每個省有自己嘅熱線，細節唔同。811 唔係緊急電話：緊急打 911。',
        know: [
          '卑詩省——HealthLink BC 8-1-1，屬省衞生廳：免費，卑詩省所有人都可以打。護士一星期 7 日、每日 24 小時接聽；藥劑師由下午 5 點到朝早 9 點；有超過 130 種語言傳譯（HealthLink BC）。',
          '亞省——Health Link 811：註冊護士 24/7 提供意見，會問問題、評估徵狀，決定你最適合嘅照顧；支援超過 240 種語言（亞省衞生服務局）。',
          '魁北克——Info-Santé 811（選項 1）：免費、保密，護士全年 365 日、每日 24 小時接聽；可以要求英文服務。James Bay 克里族地區同 Nunavik 冇呢個服務（魁北克政府）。',
          '新斯科舍省——811：註冊護士提供意見，有超過 125 種語言，包括廣東話；聽障人士可以打 TTY 7‑1‑1（Nova Scotia 811）。',
          '安大略省——Health811：註冊護士日夜提供免費、安全、保密嘅健康意見；打 811（TTY 7‑1‑1）或者網上傾偈（安省政府）。',
          '薩斯喀徹溫省——HealthLine 811：免費、保密，24/7 開放，由註冊護士、註冊精神科護士同註冊社工接聽；有超過 100 種語言傳譯。打 811 打唔通，可以打 1‑877‑800‑0002（薩省政府）。',
          '緬尼托巴省——省政府列出嘅非緊急健康查詢熱線係 Health Links–Info Santé，唔係 811：溫尼伯打 204‑788‑8200，免費長途打 1‑888‑315‑9257（緬省衞生廳）。',
          '紐賓士域省——Tele-Care 811：免費、英法雙語、保密，日夜都得；每位來電者都可以同註冊護士傾，通常大約 10 分鐘。打嚟唔使 Medicare 卡（紐賓士域省政府）。',
          '紐芬蘭與拉布拉多省——HealthLine 811：護士 24/7 聆聽、支援你，再幫你連繫你嗰區嘅醫療服務；亦可以打 1‑888‑709‑2929（紐芬蘭與拉布拉多省政府）。',
          '育空——HealthLine 811：註冊護士每日任何時間都接聽，下午 5 點到朝早 9 點有夜間藥劑師。冇免費直線，可能要付通話同長途費（育空政府）。',
          '西北地區——811：西北地區每個社區都有註冊護士 24/7 接聽；英文服務，另有法文、西北地區原住民語言同超過 200 種其他語言傳譯；亦可以打 1‑844‑259‑1793（西北地區衞生及社會服務部）。',
          '愛德華王子島——8‑1‑1：唔知點處理健康問題，或者想問健康資訊，註冊護士一星期 7 日、每日 24 小時接聽；TTY 7‑1‑1（愛德華王子島政府）。',
          '努納武特——地區政府嘅衞生網頁冇列出 811 護士熱線。每個社區都有社區健康中心，提供基層醫療同緊急治療，請聯絡你社區嘅健康中心（努納武特政府）。'
        ],
        flags: [
          '心口痛、呼吸困難、大量出血、突然一邊手腳無力、講嘢含糊或者神智不清、抽筋，或者叫唔醒——即刻打 911，唔係 811',
          '護士叫你去急症室——即刻去，唔好等睇下會唔會自己好'
        ],
        ask: ['今晚呢個情況 811 幫唔幫到？定係要即刻去？', '我附近邊間 walk-in 或者夜診診所而家有開？']
      }
    },
    {
      // step 7 (2026-12-10), Canada's referral / waitlist layer (decision 3's second half): finding a family doctor through each province's
      // central registry, read that day from each province's own official page. Alberta's finder (albertafindaprovider.ca) is run by the
      // Primary Care Networks, not a provincial government page, so Alberta is not named here.
      // step 8 (2026-12-10): Alberta added from Alberta Health Services' own Find a Primary Care Provider page (Primary Care Alberta took
      // the finder over in 2025) — a search, not a waiting list, and the card says so; PEI added from Health PEI's Find Health Care page.
      id: 'ca-family-doctor', hall: 'lao', checked: '2026-12-10',
      sources: [
        { name: 'HealthLink BC — Health Connect Registry', url: 'https://www.healthlinkbc.ca/find-care/health-connect-registry' },
        { name: 'Government of Ontario — Use Health Care Connect to find a family doctor or nurse practitioner', url: 'https://www.ontario.ca/page/health-care-connect-find-family-doctor-or-nurse-practitioner' },
        { name: 'Gouvernement du Québec — Registering with a family doctor or a specialized nurse practitioner in primary care', url: 'https://www.quebec.ca/en/health/finding-a-resource/registering-with-a-family-doctor' },
        { name: 'Government of Nova Scotia — Find a Family Physician or Other Primary Care Provider', url: 'https://novascotia.ca/dhw/physicians/' },
        { name: 'Manitoba Health — Contacts (Family Doctor Finder)', url: 'https://www.gov.mb.ca/health/contact.html' },
        { name: 'Alberta Health Services — Find a Primary Care Provider', url: 'https://www.albertahealthservices.ca/findhealth/service.aspx?Id=1068125' },
        { name: 'Government of Prince Edward Island (Health PEI) — Find Health Care', url: 'https://www.princeedwardisland.ca/en/information/health-pei/find-health-care' }
      ],
      en: {
        title: 'Canada: no family doctor? Join your province’s waiting list — for yourself or a parent',
        gist: 'Several provinces keep one central list of people who need a family doctor or nurse practitioner, and match people from it as places open in their community. You can often register a family member or someone in your care too. Being on the list is not care: while you wait, nurse lines and walk-in or virtual clinics are still there.',
        know: [
          'British Columbia — Health Connect Registry: register online in under five minutes with your Personal Health Number, home address, email and phone, or call 8‑1‑1 to register in another language (over 130). You can register yourself, your family or a person in your care. Clinic waitlists moved into the registry and keep their original date (HealthLink BC).',
          'Ontario — Health Care Connect: a Care Connector searches for a family doctor, nurse practitioner or primary care team taking new patients in your community, and people with urgent needs are matched first. Register online, or call 811 (TTY 7‑1‑1), 24/7; you need a valid Ontario health card. When you are matched, you get a referral letter (Government of Ontario).',
          'Quebec — Québec Family Doctor Finder (GAMF): a waiting list for a family doctor or a specialized nurse practitioner; keep your contact details and any change in your health up to date to keep your place. Since 15 April 2024, specialized nurse practitioners in SNP clinics can care for people on the list (Gouvernement du Québec).',
          'Nova Scotia — Need a Family Practice Registry: register online, or call 811 Monday to Friday, 10 am to 6 pm; you must call if you are new to Nova Scotia and have no Nova Scotia health card. While you wait, VirtualCareNS can prescribe, order tests and refer you to a specialist (Government of Nova Scotia).',
          'Manitoba — Family Doctor Finder: register online, or call 1‑866‑690‑8260 (Manitoba Health).',
          'Alberta — not a waiting list but a search: Find a Primary Care Provider shows which clinics, family doctors and nurse practitioners are taking patients in your area. If you need help, share your information and someone will contact you, or call Health Link 811 (Alberta Health Services).',
          'Prince Edward Island — to get a family doctor or nurse practitioner, you must join a waiting list, the Provincial Patient Registry. While you are on it, you may be able to see a doctor online through Maple, Health PEI’s virtual care provider (Government of Prince Edward Island).',
          'Other provinces and territories: check your own health ministry’s page.'
        ],
        flags: [
          'Chest pain, trouble breathing, heavy bleeding, sudden weakness on one side, slurred speech or confusion, or someone you cannot wake — call 911 now; do not wait for a family doctor',
          'New or worse symptoms while you wait to be matched — call your provincial nurse line (811 in most provinces) or go to a walk-in or virtual clinic; do not wait for the list'
        ],
        ask: ['While I have no family doctor, who can refer me to a specialist, and who follows up my test results?', 'What should I tell the registry about my health — or my parent’s — so the match fits our needs?']
      },
      zh: {
        title: '加拿大：冇家庭醫生？登記你所屬省份嘅輪候名單——為自己，或者為父母',
        gist: '幾個省份都有一張中央名單，記低需要家庭醫生或者執業護士嘅人，社區有位就配對。通常亦可以幫家人或者你照顧緊嘅人登記。登記咗唔等於有人睇：等候期間，護士熱線同 walk-in 或者網上診所照樣可以用。',
        know: [
          '卑詩省——Health Connect Registry：網上登記唔使五分鐘，要提供個人健康號碼（PHN）、住址、電郵同電話；或者打 8‑1‑1 用其他語言登記（超過 130 種）。可以幫自己、家人或者你照顧緊嘅人登記。診所輪候名單已經轉入登記冊，保留原本登記日期（HealthLink BC）。',
          '安大略省——Health Care Connect：Care Connector 會幫你喺你嘅社區搵接收新病人嘅家庭醫生、執業護士或者基層醫療團隊；有緊急需要嘅人先配對。可以網上登記，或者 24/7 打 811（TTY 7‑1‑1）；要有有效嘅安省健康卡。配對到之後，你會收到轉介信（安省政府）。',
          '魁北克——Québec Family Doctor Finder（GAMF）：輪候家庭醫生或者專科執業護士嘅名單；要保持聯絡資料同健康變化係最新，先保得住位。2024 年 4 月 15 日起，SNP 診所嘅專科執業護士可以照顧名單上嘅人（魁北克政府）。',
          '新斯科舍省——Need a Family Practice Registry：網上登記，或者星期一至五朝早 10 點至下晝 6 點打 811；新搬嚟、未有新斯科舍省健康卡嘅人一定要打電話登記。等候期間，VirtualCareNS 可以開藥、安排檢查同轉介專科（新斯科舍省政府）。',
          '緬尼托巴省——Family Doctor Finder：網上登記，或者打 1‑866‑690‑8260（緬省衞生廳）。',
          '亞省——唔係輪候名單，係搜尋工具：Find a Primary Care Provider 列出你嗰區邊間診所、邊位家庭醫生或者執業護士接收新病人。需要幫手可以留低資料等人聯絡你，或者打 Health Link 811（亞省衞生服務局）。',
          '愛德華王子島——想要家庭醫生或者執業護士，一定要登記輪候名單 Provincial Patient Registry。登記咗之後，可能可以透過 Health PEI 嘅網上診症服務 Maple 喺網上睇醫生（愛德華王子島政府）。',
          '其他省份同地區：睇你所屬衞生廳嘅官方網頁。'
        ],
        flags: [
          '心口痛、呼吸困難、大量出血、突然一邊手腳無力、講嘢含糊或者神智不清，或者叫唔醒——即刻打 911，唔好等家庭醫生',
          '等配對期間有新徵狀或者轉差——打你所屬省份嘅護士熱線（大部分省份係 811），或者去 walk-in 或網上診所；唔好等名單'
        ],
        ask: ['未有家庭醫生期間，邊個可以幫我轉介專科？檢查結果邊個跟進？', '我（或者我父母）嘅健康情況，應該同登記處講啲咩，配對先啱我哋需要？']
      }
    },
    {
      // step 9 (2026-12-10), Canada's specialist referral and its wait: carded only because at least two provinces' own pages explain it
      // (five did). Each page read that day in a real browser (playwright, headless Chromium): ontario.ca "Wait times to see a specialist
      // and for surgery"; BC's Surgical Wait Times site (swt.hlth.gov.bc.ca, Ministry of Health): steps to scheduled surgery and the
      // wait-time definitions; quebec.ca "Consulting a medical specialist" (CRDS); Nova Scotia's wait-times site (waittimes.novascotia.ca);
      // saskatchewan.ca "Navigating Surgical Care". Alberta's Path to Care page is written for providers and does not explain the wait to a
      // patient, so Alberta and the other provinces and territories were not named then.
      // step 10 (2026-12-10), three more, each read that day in a real browser from its own page: Alberta — Primary Care Alberta's FAST page
      // (central intake for some surgical referrals; its "Patients" tab: ask the referring doctor, referral status line 1-833-553-3278);
      // Manitoba — gov.mb.ca "Wait Times in Manitoba" (wait 1 / wait 2, the dashboard shows wait 2 only, emergencies not wait-listed);
      // Newfoundland and Labrador — NL Health Services' 26 August 2025 release (central intake for cataract and hip / knee replacement).
      // Not named: New Brunswick (its surgical wait-time site, www1.gnb.ca/0217/SurgicalWaitTimes, returned Cloudflare 522 all day),
      // Prince Edward Island (its wait-times page served the Radware bot wall; not got around), Yukon and the Northwest Territories
      // (only provider-facing referral forms found) and Nunavut (no page found; gov.nu.ca returned 403 to the browser).
      // Quebec re-checked: the page (still "Last update: March 28, 2023") lists 26 CRDS specialties, not three.
      // step 11 (2026-12-10), two territories, each only from its own patient-facing document: the Northwest Territories — HSS's
      // "Accessing Medical Travel Supports in the NWT" quick guide (PDF, April 2026; referral to the nearest place with the care, the
      // provider's Medical Travel Benefit Application Form for prior approval, each follow-up approved separately, 60-day appeal);
      // Nunavut — the Department of Health's Medical Travel Policy provisions for clients (PDF, January 2024; a valid referral from a
      // Nunavut practitioner, the nearest approved centre, Health as payer of last resort, the client travel agreement). Still not named:
      // New Brunswick (www1.gnb.ca/0217/SurgicalWaitTimes, Cloudflare 522 again), Prince Edward Island (Radware bot wall again) and
      // Yukon (yukon.ca's medical-travel pages served a Cloudflare bot check to the browser; not got around).
      // step 12 (2026-12-10), re-checked: New Brunswick (Cloudflare 522 again, incl. the Reports page; no patient-facing gnb.ca, Horizon or
      // Vitalité referral page found — Vitalité's local family health teams page is about primary care), PEI (Radware wall again) and Yukon
      // (yukon.ca and open.yukon.ca policy PDFs: 403 bot check) stay unnamed. Nunavut's freshness: the Department of Health's own August
      // 2025 What We Heard report says the Medical Travel Policy sunsets on 31 March 2026 and a revised policy is expected in 2026; no newer
      // policy could be found or read (gov.nu.ca 403), so the line keeps the January 2024 provisions and says plainly that they may be out
      // of date, citing the report.
      // step 14 (2026-12-24, the first retry on a later calendar day): New Brunswick (522), PEI (Radware) and Yukon (403) are still walled, so
      // still unnamed. No revised Nunavut policy found; the Minister of Health told the Legislative Assembly on 3 June 2026 that the policy
      // was still under review (Hansard, assembly.nu.ca), so the Nunavut line now says that too. Only the Nunavut sources were re-read, so
      // the card keeps its 2026-12-10 `checked` date.
      id: 'ca-specialist-referral', hall: 'lao', checked: '2026-12-10',
      sources: [
        { name: 'Government of Ontario — Wait times to see a specialist and for surgery', url: 'https://www.ontario.ca/page/wait-times-see-specialist-and-surgery' },
        { name: 'Government of British Columbia — Surgical Wait Times: Steps to Scheduled Surgery', url: 'https://swt.hlth.gov.bc.ca/StepsToScheduledSurgery.xhtml' },
        { name: 'Government of British Columbia — Surgical Wait Times: Wait Time Definitions', url: 'https://swt.hlth.gov.bc.ca/WaitTimeDefinitions.xhtml' },
        { name: 'Gouvernement du Québec — Consulting a medical specialist', url: 'https://www.quebec.ca/en/health/finding-a-resource/consulting-a-medical-specialist' },
        { name: 'Government of Nova Scotia — Wait Time Information: Reduce your wait time', url: 'https://waittimes.novascotia.ca/reduce-your-wait-time' },
        { name: 'Government of Nova Scotia — Wait Time Information: Talk to your primary care provider', url: 'https://waittimes.novascotia.ca/talk-your-primary-care-provider' },
        { name: 'Government of Saskatchewan — Navigating Surgical Care', url: 'https://www.saskatchewan.ca/residents/health/accessing-health-care-services/surgery/navigating-surgical-care' },
        { name: 'Primary Care Alberta — Facilitated Access to Specialized Treatment (FAST) Program', url: 'https://www.primarycarealberta.ca/page14225.aspx' },
        { name: 'Manitoba Health — Wait Times in Manitoba (wait time dashboard)', url: 'https://gov.mb.ca/health/dsrecovery/progress.html' },
        { name: 'NL Health Services — NL Health Services Expands Central Intake Model to Reduce Wait Times for Orthopedic and Cataract Surgeries (26 August 2025)', url: 'https://nlhealthservices.ca/news/nl-health-services-expands-central-intake-model-to-reduce-wait-times-for-orthopedic-and-cataract-surgeries/' },
        { name: 'Government of the Northwest Territories, Health and Social Services — Accessing Medical Travel Supports in the NWT: Quick Guide (April 2026)', url: 'https://www.hss.gov.nt.ca/sites/hss/files/resources/quick-guide-accessing-medical-travel-supports-nwt.pdf' },
        { name: 'Government of Nunavut, Department of Health — Medical Travel Policy: Medical Travel Clients (January 2024)', url: 'https://www.gov.nu.ca/sites/default/files/documents/2024-01/Medical%20Travel%20Clients%20-%20ENG.pdf' },
        { name: 'Government of Nunavut, Department of Health — Medical Travel Policy Review: What We Heard Report (August 2025, tabled in the Legislative Assembly of Nunavut)', url: 'https://assembly.nu.ca/sites/default/files/2025-09/TD-454-6%282%29-EN-Medical%20Travel%20Policy%20Review%20WWH.pdf' },
        { name: 'Legislative Assembly of Nunavut — Hansard, 3 June 2026, unedited transcript (the Minister of Health on the medical travel policy review)', url: 'https://assembly.nu.ca/sites/default/files/2026-06/20260603_Blues_English_0.pdf' }
      ],
      en: {
        title: 'Canada: referred to a specialist — how the referral and the wait work, for yourself or a parent',
        gist: 'In Canada a specialist appointment usually starts with a referral from a family doctor or nurse practitioner. Each referral is given a priority by how urgent it is, and that shapes the wait. While you wait, your family doctor still looks after you: tell them if anything changes, so the referral can be updated.',
        know: [
          'Ontario — the province tracks two waits: from the specialist getting your family doctor’s referral to your first appointment, and from the decision to have surgery to the surgery itself. Doctors give each patient a priority from 1 to 4; priority 1 is an emergency and is seen at once. To shorten a wait, ask about a specialist or hospital with a shorter wait, imaging on evenings or weekends, or a cancellation list (Government of Ontario).',
          'British Columbia — once a surgeon’s office gets your referral, it contacts you to book and gives you an estimate of the wait. If you need surgery, the surgeon sends a booking form to the health authority, which puts you on the surgeon’s waitlist. For adults, five provincial priority levels run from within 2 weeks to within 26 weeks. Tell your surgeon and the health authority about times you cannot have surgery (Government of British Columbia).',
          'Quebec — see a family doctor first. If they judge it urgent, they make the specialist appointment for you. If not, for the specialties the Service Request Management Centre (CRDS) covers, they send the request there, and the CRDS tells you the date, time, place and specialist; waits run from 3 days to 12 months. The page lists 26 specialties the CRDS covers, from cardiology and dermatology to geriatrics, psychiatry and urology, and says more will follow. For other specialties, the family doctor gives you a prescription and you book the appointment yourself. After a year of waiting, the CRDS may text or call (Axelle) to confirm you still need it; it never asks for personal information or sends links (Gouvernement du Québec).',
          'Nova Scotia — the province’s wait-times site shows where waits may be shorter; take the numbers to your doctor or nurse practitioner and talk about your referral options. Some specialists offer pooled referrals: you see the next available qualified specialist in the group. If you were referred and have not heard, contact the specialist or clinic. Cancel appointments you cannot keep at least 48 hours ahead (Government of Nova Scotia).',
          'Saskatchewan — your family doctor or nurse practitioner can refer you to any surgeon in the province, as long as you can arrange your own travel; the Specialist Directory shows surgeons’ estimated waits. A central wait list aims to put those who have waited longest first, with urgent cases given priority. If you are waiting for surgery, the surgical care co-ordinator where you will have it can confirm you are on the list and give an estimated wait (Government of Saskatchewan).',
          'Alberta — for some surgical specialties, such as general surgery, orthopedic surgery, urology and ear, nose and throat (otolaryngology), your family doctor’s referral goes to FAST, a central intake program run by Primary Care Alberta that aims to get you to the right specialist, in the right place, at the right time; in some areas it may direct you to a specialist outside where you live. Questions while you wait go to your family doctor or the doctor who referred you. To check the status of a referral already sent, call FAST at 1‑833‑553‑3278, Monday to Friday 7:30 a.m. to 3:45 p.m. (8 a.m. to 4:15 p.m. in the Central area) (Primary Care Alberta).',
          'Manitoba — the province names two waits: “wait 1”, for the specialist consultation, and “wait 2”, from the specialist’s assessment to the surgery or test. Its online dashboard shows wait 2 for select services — median weeks and how many are waiting, by site — but not wait 1. Emergencies are not put on a wait list. Waits vary from one specialist and facility to another; newer specialists, for example, may have shorter lists (Manitoba Health).',
          'Newfoundland and Labrador — for cataract surgery and hip and knee replacement, NL Health Services runs central intake: your primary care provider’s referral goes to one waitlist, where you are triaged by urgency and matched with the next available surgeon in your zone, instead of waiting on one surgeon’s list. Central intake began for eye surgery in February 2025 and for orthopedics in May 2025. For other specialties, ask the doctor who refers you (NL Health Services).',
          'Northwest Territories — if the care you need is not in your community, your health care provider refers you to the nearest place that offers it. First check which coverage applies to you (for example Non-Insured Health Benefits, Métis Health Benefits, Extended Health Benefits, your employer or private insurance). If the NTHSSA Medical Travel Office coordinates your travel, your provider sends it a Medical Travel Benefit Application Form for approval before you go, and each follow-up appointment needs its own approval. If a request is refused, you can appeal within 60 days (NWT Health and Social Services).',
          'Nunavut — care that is not available in your home community is reached by medical travel. It needs a valid referral from a Nunavut practitioner and you must be registered, or eligible to register, with the Nunavut Health Care Plan; it takes you to the nearest approved centre. The Department of Health pays last: insurance through your employer or another program is used first. You sign a client travel agreement before travel is arranged, and you are expected to attend all your appointments (Government of Nunavut). These rules are from the policy published in January 2024. In August 2025 the Department of Health said that policy ends on 31 March 2026 and a revised policy is expected in 2026; on 3 June 2026 the Minister of Health told the Legislative Assembly the policy was still under review. We could not read a newer one when we checked, so confirm the details with your community health centre (Department of Health, What We Heard report; Nunavut Hansard).',
          'Other provinces and territories: we did not find an official page explaining the referral and its wait when we checked, so they are not listed here. Ask the doctor who refers you.'
        ],
        flags: [
          'Chest pain, trouble breathing, heavy bleeding, sudden weakness on one side, slurred speech or confusion, or someone you cannot wake — call 911 now; do not wait for the specialist appointment',
          'Your condition changes or gets worse while you wait — tell your family doctor or nurse practitioner so the referral can be updated, or call your provincial nurse line (811 in most provinces)'
        ],
        ask: ['How urgent did you mark the referral, and roughly how long is the wait?', 'Is there a specialist or hospital with a shorter wait, and would it suit us?', 'Who looks after us while we wait, and what should make us call before the appointment?']
      },
      zh: {
        title: '加拿大：轉介去專科——轉介同輪候點樣運作，為自己，或者為父母',
        gist: '喺加拿大，睇專科通常要由家庭醫生或者執業護士轉介開始。每張轉介會按有幾急分優先次序，影響要等幾耐。等候期間，家庭醫生照樣跟進你：有任何變化要話畀佢知，等佢更新轉介。',
        know: [
          '安大略省——省政府追蹤兩段輪候：由專科收到家庭醫生轉介到第一次見專科，同由決定做手術到真係做手術。醫生會將每個病人分做第 1 至第 4 優先；第 1 優先係緊急情況，即刻處理。想縮短輪候，可以問有冇輪候較短嘅專科或醫院、晚上或週末做影像檢查，或者登記取消名單（安省政府）。',
          '卑詩省——外科醫生診所收到轉介之後，會聯絡你約時間，同話你知大約要等幾耐。如果要做手術，外科醫生會將預約表交畀衞生局，衞生局將你放入嗰位醫生嘅輪候名單。成人有五級省級優先次序，由兩星期內到 26 星期內。邊段時間唔可以做手術，要話畀外科醫生同衞生局知（卑詩省政府）。',
          '魁北克——先睇家庭醫生。佢判斷係急，會親自幫你約專科。唔急嘅話，屬於服務請求分配中心（CRDS）負責嘅專科，佢會將請求交去 CRDS，CRDS 會通知你日期、時間、地點同專科醫生名；輪候由 3 日到 12 個月。網頁列出 CRDS 負責嘅 26 個專科，由心臟科、皮膚科到老人科、精神科同泌尿科，並話之後會再加。其他專科，家庭醫生會開轉介紙畀你，你自己預約。等咗一年之後，CRDS 可能會用短訊或者自動電話（Axelle）確認你仲需要；佢唔會問個人資料，亦唔會傳連結（魁北克政府）。',
          '新斯科舍省——省政府嘅輪候時間網站列出邊度可能等得短啲；將數字帶去同醫生或者執業護士傾轉介選擇。有啲專科提供合併轉介：你會見到組內下一位有空、合資格嘅專科醫生。轉介咗但未有消息，可以聯絡專科或者診所。去唔到嘅預約，最少提早 48 小時取消（新斯科舍省政府）。',
          '薩斯喀徹溫省——家庭醫生或者執業護士可以轉介你去省內任何一位外科醫生，只要你自己安排交通；Specialist Directory 列出各外科醫生嘅預計輪候。中央輪候名單以等得最耐嘅人優先為目標，急症會優先處理。等緊手術嘅話，做手術嗰區嘅手術護理協調員可以確認你喺名單上，同話你知預計要等幾耐（薩省政府）。',
          '亞省——部分外科專科，例如普通外科、骨科、泌尿科同耳鼻喉科，家庭醫生嘅轉介會交去 FAST：Primary Care Alberta 營運嘅中央接收計劃，目標係令你喺啱嘅時間、啱嘅地方見到啱嘅專科；有啲地區可能會安排你去居住地以外嘅專科。等候期間有疑問，問家庭醫生或者幫你轉介嘅醫生。想查已經交出嘅轉介進度，打 FAST 1‑833‑553‑3278，星期一至五上午 7:30 至下午 3:45（中部地區上午 8 時至下午 4:15）（Primary Care Alberta）。',
          '緬尼托巴省——省政府講明有兩段輪候：「wait 1」係等見專科，「wait 2」係由專科評估到做手術或者檢查。網上儀表板顯示部分服務嘅 wait 2——按地點列出輪候週數中位數同輪候人數——但冇 wait 1。緊急病人唔會放入輪候名單。每位專科、每間設施嘅輪候都唔同，例如新執業嘅專科醫生輪候名單可能較短（緬省衞生廳）。',
          '紐芬蘭與拉布拉多省——白內障手術同髖關節、膝關節置換，NL Health Services 用中央接收：基層醫護人員嘅轉介交去同一張輪候名單，按緊急程度分流，再配對你所屬地區下一位有空嘅外科醫生，唔使困喺單一醫生嘅名單。眼科手術 2025 年 2 月、骨科 2025 年 5 月開始用中央接收。其他專科，問幫你轉介嘅醫生（NL Health Services）。',
          '西北地區——你需要嘅醫療喺你社區冇，醫護人員會轉介你去最近有呢項服務嘅地方。先確認你屬邊種保障（例如 Non-Insured Health Benefits、Métis Health Benefits、Extended Health Benefits、僱主或者私人保險）。如果由 NTHSSA Medical Travel Office 安排行程，醫護人員要喺出發前交 Medical Travel Benefit Application Form 畀佢批核；每次覆診都要另外批核。申請被拒，可以喺 60 日內上訴（西北地區衞生及社會服務部）。',
          '努納武特——你社區冇嘅醫療服務，要靠醫療交通（medical travel）去。條件係有努納武特醫護人員發出嘅有效轉介，同已經登記（或者合資格登記）努納武特醫療保健計劃；目的地係最近嘅認可中心。衞生廳最後先付錢：有僱主或者其他計劃嘅保障，要先用。安排行程之前要簽客戶旅程協議，亦要出席所有預約（努納武特政府）。以上係 2024 年 1 月公布嘅政策。衞生廳 2025 年 8 月表示，呢份政策 2026 年 3 月 31 日屆滿，修訂版預計 2026 年推出；2026 年 6 月 3 日，衞生廳長喺立法會表示政策仍然檢討緊。我哋核對嗰陣讀唔到較新嘅版本，所以細節請向你社區嘅健康中心確認（衞生廳諮詢報告；努納武特立法會會議紀錄）。',
          '其他省份同地區：我哋核對嗰陣搵唔到解釋轉介同輪候嘅官方網頁，所以呢度冇列出。請問幫你轉介嘅醫生。'
        ],
        flags: [
          '心口痛、呼吸困難、大量出血、突然一邊手腳無力、講嘢含糊或者神智不清，或者叫唔醒——即刻打 911，唔好等專科預約',
          '等候期間病情有變或者轉差——話畀家庭醫生或者執業護士知，等佢更新轉介；或者打你所屬省份嘅護士熱線（大部分省份係 811）'
        ],
        ask: ['轉介標咗幾急？大約要等幾耐？', '有冇輪候較短嘅專科或者醫院？適唔適合我哋？', '等候期間邊個跟進我哋？咩情況要喺預約之前打電話？']
      }
    },
    {
      // step 8 (2026-12-10), Canada's records layer (the third part of decision 3's "referral / waitlist / records"): how a person sees
      // their own test results and records, one line per province, each read that day in a real browser from the province's own page.
      // Ontario's page describes OLIS (for providers), not a patient portal, and the card says only that. Manitoba, PEI and the
      // territories: no official page on seeing your own records was found, so they are named only as not listed.
      id: 'ca-health-records', hall: 'bing', checked: '2026-12-10',
      sources: [
        { name: 'Government of British Columbia — Access your health records with Health Gateway', url: 'https://www2.gov.bc.ca/gov/content/health/managing-your-health/health-gateway' },
        { name: 'Government of Alberta — MyHealth Alberta Account', url: 'https://myhealth.alberta.ca/account' },
        { name: 'Gouvernement du Québec — Québec Health Booklet', url: 'https://www.quebec.ca/en/health/your-health-information/quebec-health-booklet' },
        { name: 'Gouvernement du Québec — Carnet santé Québec : délais d’accès aux résultats revus (1 December 2026)', url: 'https://www.quebec.ca/nouvelles/actualites/details/carnet-sante-quebecnbsp-delais-dacces-aux-resultats-de-tests-de-laboratoires-revus' },
        { name: 'Government of Ontario — Ontario Laboratories Information System (OLIS)', url: 'https://www.ontario.ca/page/ontario-laboratories-information-system-olis' },
        { name: 'Government of Nova Scotia — Lab Results Now Available Sooner Through YourHealthNS (25 June 2026)', url: 'https://news.novascotia.ca/en/2026/06/25/lab-results-now-available-sooner-through-yourhealthns' },
        { name: 'Government of Saskatchewan — Surgical Procedure Information Added to MySaskHealthRecord (26 March 2024)', url: 'https://www.saskatchewan.ca/government/news-and-media/2024/march/26/surgical-procedure-information-added-to-mysaskhealthrecord' },
        { name: 'Government of New Brunswick — MyHealthNB', url: 'https://myhealth.gnb.ca/s/?language=en_US' },
        { name: 'Government of Newfoundland and Labrador — Provincial Government Launches the Personal Health Record', url: 'https://www.gov.nl.ca/releases/2024/health/0117n03/' },
        { name: 'NL Health Services — NL Health Services Launches Enhanced MyHealthNL Web Portal (29 April 2026)', url: 'https://nlhealthservices.ca/news/nl-health-services-launches-enhanced-myhealthnl-web-portal/' },
        { name: 'Manitoba Health — The Personal Health Information Act: Information for the Public', url: 'https://www.gov.mb.ca/health/phia/public.html' },
        { name: 'Government of Prince Edward Island — Request to Access or Disclose Personal Health Information', url: 'https://services.princeedwardisland.ca/en/service/request-access-or-disclose-personal-health-information' },
        { name: 'Government of Yukon — Find out how we protect your health information (How to request your health information)', url: 'https://yukon.ca/en/healthprivacy' },
        { name: 'Government of the Northwest Territories (Health and Social Services) — Accessing or Correcting Personal Health Information', url: 'https://www.hss.gov.nt.ca/en/services/accessing-correcting-personal-health-information' }
      ],
      en: {
        title: 'Canada: see your own test results and health records online — province by province',
        gist: 'Most provinces run an official online record where you can see your own lab results and other records once you prove who you are. A result marked out of range is not a diagnosis: ranges differ between labs, and the clinician who ordered the test is the one to explain it. Where there is no online record, you still have a right to ask for a copy of your records. A portal is not a way to get help: if you feel unwell, do not wait for a result to appear.',
        know: [
          'British Columbia — Health Gateway (healthgateway.gov.bc.ca, or the app): log in with the BC Services Card app or a BC Token. Lab results for tests done in B.C. go back to 2020; most appear about 2 to 3 days after the test, and pathology such as a tissue biopsy within a few weeks, so your provider can review them first. Imaging reports from health authority facilities since September 2023 appear about 10 to 14 days after; medications, immunizations and visits are there too (Government of British Columbia).',
          'Alberta — MyHealth Alberta Account, signed in with your Alberta.ca Account: My Personal Records shows immunizations, medications and lab results; MyChart shows records and upcoming appointments at facilities using Connect Care. A parent or guardian can request access to a child’s record (Government of Alberta).',
          'Quebec — Québec Health Booklet (Carnet santé Québec): free, for people 14 or over with a health insurance card; children under 14 are in their parents’ record. It shows lab results, imaging reports, pharmacy medications and which health workers have consulted your information, and you can give someone you trust access. Since 1 December 2026, lab results show without delay; pathology, cytology and imaging after 7 days (Gouvernement du Québec).',
          'Ontario — the province’s page describes OLIS, which lets your health care providers see your lab results from hospitals and community labs; it does not describe a portal for patients, so ask the hospital or lab that did your test how to see your own results. You can withdraw consent for providers who did not order a test to see it through OLIS: ServiceOntario 1‑800‑291‑1405 (Government of Ontario).',
          'Nova Scotia — YourHealthNS app: since 25 June 2026, some lab results, mainly blood and urine tests, appear within 24 hours of processing; imaging reports 14 days after they are verified (Government of Nova Scotia).',
          'Saskatchewan — MySaskHealthRecord (website or app): lab test results, medical imaging reports, immunization, prescription and clinical visit history, and since March 2024 your upcoming surgeries and surgical procedures from 2018 on. To register you must be 14 or older, with a valid SGI driver’s licence or SGI photo ID, an active Saskatchewan health card and an email address; register at ehealthsask.ca/mysaskhealthrecord (Government of Saskatchewan).',
          'New Brunswick — MyHealthNB: lab results, medications, immunization records and imaging reports. To register, get a code at any Service New Brunswick centre, or at your next blood test or imaging appointment at a Horizon or Vitalité facility (Government of New Brunswick).',
          'Newfoundland and Labrador — MyHealthNL, the personal health record launched in 2024, has run on MyChart since 29 April 2026: MyHealthNL.ca, MyGovNL, or the MyChart app choosing NL Health Services. Lab results and imaging reports appear as they become available, sometimes before your provider has reviewed them, with clinic notes, referral information and dispensed medications. Sign in with MyGovNL or an activation code from an NL Health Services visit; people 16 and over can get proxy access to a family member’s record, with permission. Help: 1‑833‑961‑3750 (NL Health Services; Government of Newfoundland and Labrador).',
          'Manitoba — there is no central place where all your records are kept: each hospital, clinic or other trustee keeps its own, so ask the facility that cared for you. Under The Personal Health Information Act it must answer within 24 hours about a hospital in-patient’s current care, 72 hours about other current care, and 30 days otherwise. What Manitoba Health itself holds, such as prescription history, you request with its PHI Access Request Form (Manitoba Health).',
          'Prince Edward Island — ask for your records with the online Request to Access or Disclose Personal Health Information form (services.princeedwardisland.ca), choosing the Health PEI hospital or facility it relates to. Privacy questions: healthpei.ca/yourprivacy, or your health care provider (Government of Prince Edward Island).',
          'Yukon — you have a right to review or get a copy of your health information from Health and Social Services: send its records application to the Access to Information Office, in person by appointment or by mail. Questions: healthaccess@yukon.ca, 867‑667‑5919 (Government of Yukon).',
          'Northwest Territories — fill in the Request to Access or Correct Your Health Information form (also at hospitals, health clinics and health centres) with two pieces of government ID, one with your photo; no fee if the cost is under $100. Help: Office of Client Experience, 1‑855‑846‑9601 (Government of the Northwest Territories).',
          'Nunavut: we did not find an official page on seeing your own records when we checked, so it is not listed here. Ask your community health centre or the Department of Health.'
        ],
        flags: [
          'Chest pain, trouble breathing, heavy bleeding, sudden weakness on one side, slurred speech or confusion, or someone you cannot wake — call 911 now; do not wait for a result or a portal',
          'You feel worse while you wait for a result, or a result worries you and you cannot reach the clinician — call your provincial nurse line (811 in most provinces) or go to a clinic'
        ],
        ask: ['Which of my results are out of range, and what do they mean for me?', 'Who will contact me if a result needs action, and how soon?', 'Can I see my parent’s record to help with their care, and how do we set that up?']
      },
      zh: {
        title: '加拿大：網上睇自己嘅檢驗結果同健康紀錄——逐個省份講',
        gist: '大部分省份都有官方網上紀錄，證明咗身份之後，可以睇自己嘅化驗結果同其他紀錄。結果標住「超出範圍」唔等於診斷：每間化驗所嘅範圍唔同，要由安排檢驗嘅醫護人員解釋。冇網上紀錄嘅地方，你仍然有權申請自己紀錄嘅副本。網上紀錄唔係求助途徑：覺得唔舒服，唔好等結果出咗先算。',
        know: [
          '卑詩省——Health Gateway（healthgateway.gov.bc.ca 或者 app）：用 BC Services Card app 或者 BC Token 登入。喺卑詩省做嘅化驗結果最早去到 2020 年；大部分喺檢驗後大約 2 至 3 日出，組織活檢等病理結果要幾個星期，等醫護人員先睇過。2023 年 9 月起喺衞生局設施做嘅影像報告，大約 10 至 14 日後出；亦有藥物、疫苗同求診紀錄（卑詩省政府）。',
          '亞省——MyHealth Alberta Account，用 Alberta.ca Account 登入：My Personal Records 有疫苗、藥物同化驗結果；MyChart 有用 Connect Care 嘅設施嘅紀錄同預約。家長或者監護人可以申請睇子女嘅紀錄（亞省政府）。',
          '魁北克——Québec Health Booklet（Carnet santé Québec）：免費，14 歲或以上、有健康保險卡嘅人可以用；14 歲以下嘅紀錄喺父母嘅帳戶入面。有化驗結果、影像報告、藥房藥物，同邊啲醫護人員睇過你嘅資料；亦可以授權你信任嘅人睇。2026 年 12 月 1 日起，化驗結果即時睇到；病理、細胞學同影像報告要等 7 日（魁北克政府）。',
          '安大略省——省政府網頁講嘅係 OLIS，畀你嘅醫護人員睇到醫院同社區化驗所嘅化驗結果；網頁冇講病人用嘅網上平台，所以要問幫你做檢驗嘅醫院或者化驗所點樣睇自己嘅結果。你可以撤回同意，唔畀冇安排檢驗嘅醫護人員經 OLIS 睇：ServiceOntario 1‑800‑291‑1405（安省政府）。',
          '新斯科舍省——YourHealthNS app：2026 年 6 月 25 日起，部分化驗結果（主要係驗血同驗尿）處理後 24 小時內出；影像報告核實後 14 日出（新斯科舍省政府）。',
          '薩斯喀徹溫省——MySaskHealthRecord（網站或者 app）：化驗結果、醫學影像報告、疫苗、處方同求診紀錄；2024 年 3 月起亦有即將進行嘅手術，同 2018 年起做過嘅手術。登記要 14 歲或以上、有有效嘅 SGI 駕駛執照或 SGI 相片身份證、有效嘅薩省健康卡同電郵地址；喺 ehealthsask.ca/mysaskhealthrecord 登記（薩省政府）。',
          '紐賓士域省——MyHealthNB：化驗結果、藥物、疫苗紀錄同影像報告。登記要先攞登記碼：去任何一間 Service New Brunswick 中心，或者下次喺 Horizon 或 Vitalité 設施驗血、照影像嗰陣攞（紐賓士域省政府）。',
          '紐芬蘭與拉布拉多省——MyHealthNL，即 2024 年推出嘅個人健康紀錄，2026 年 4 月 29 日起改用 MyChart：經 MyHealthNL.ca、MyGovNL，或者喺 MyChart app 揀 NL Health Services。化驗結果同影像報告一出就睇到，有時醫護人員未睇過已經出；亦有診所筆記、轉介資料同已配藥物。用 MyGovNL 或者 NL Health Services 求診時收到嘅啟用碼登入；16 歲或以上，經同意可以代理睇家人嘅紀錄。查詢：1‑833‑961‑3750（NL Health Services；紐芬蘭與拉布拉多省政府）。',
          '緬尼托巴省——冇一個中央地方存放你所有紀錄：每間醫院、診所或者其他受託機構各自保存，所以要直接問照顧過你嘅機構。根據《個人健康資料法》（PHIA），關於醫院住院病人現時護理要 24 小時內回覆，其他現時護理 72 小時內，其餘 30 日內。緬省衞生廳自己持有嘅資料（例如處方紀錄），用佢嘅 PHI Access Request Form 申請（緬省衞生廳）。',
          '愛德華王子島——喺網上填 Request to Access or Disclose Personal Health Information 表格（services.princeedwardisland.ca），揀返相關嘅 Health PEI 醫院或者設施。私隱問題：healthpei.ca/yourprivacy，或者問你嘅醫護人員（愛德華王子島政府）。',
          '育空——你有權查閱或者索取衞生及社會服務部持有嘅健康資料副本：將紀錄申請表交去資訊查閱辦公室，親身（要預約）或者郵寄。查詢：healthaccess@yukon.ca、867‑667‑5919（育空政府）。',
          '西北地區——填 Request to Access or Correct Your Health Information 表格（醫院、診所同健康中心都有），附兩份政府身份證明文件，其中一份要有相；費用低於 100 元就唔收錢。查詢：Office of Client Experience，1‑855‑846‑9601（西北地區政府）。',
          '努納武特：我哋核對嗰陣搵唔到講點樣睇自己紀錄嘅官方網頁，所以呢度冇列出。請問你嘅社區健康中心，或者衞生部。'
        ],
        flags: [
          '心口痛、呼吸困難、大量出血、突然一邊手腳無力、講嘢含糊或者神智不清，或者叫唔醒——即刻打 911，唔好等結果或者網上紀錄',
          '等結果期間轉差，或者結果令你擔心但聯絡唔到醫護人員——打你所屬省份嘅護士熱線（大部分省份係 811），或者去診所'
        ],
        ask: ['我邊啲結果超出範圍？對我嚟講代表咩？', '如果結果要跟進，邊個會聯絡我？幾快？', '我可唔可以睇父母嘅紀錄，幫手照顧佢？要點樣設定？']
      }
    },
    {
      id: 'palliative-care', hall: 'si', checked: '2026-12-06',
      sources: [{ name: 'WHO — Palliative care fact sheet', url: 'https://www.who.int/news-room/fact-sheets/detail/palliative-care' }],
      en: {
        title: 'Palliative care: not giving up, but changing the goal of care',
        gist: 'Palliative care means treating pain and other suffering — physical, emotional, social, spiritual — for anyone with a life-threatening illness, and supporting their family too.',
        know: [
          'It is not only for the last days. It can start early and run alongside other treatment, such as cancer treatment.',
          'It neither hurries nor postpones death. A team — doctors, nurses, social workers and others — works on pain, breathlessness, sickness and sleep, and on what the person wants.',
          'Each year an estimated 56.8 million people need palliative care, yet only about 14% of those who need it receive it (WHO). Asking early keeps choices open.'
        ],
        flags: [
          'Pain, breathlessness or sleeplessness that is not controlled — ask now, do not wait for the end',
          'The family carer is close to breaking point — carer support is part of palliative care',
          'The family cannot agree on next steps — ask the care team for a family meeting'
        ],
        ask: ['Beyond treating the illness, what can be done for comfort now?', 'Can we be referred to a palliative care team?']
      },
      zh: {
        title: '紓緩治療：唔係放棄，係換一個照顧嘅目標',
        gist: '紓緩治療係為患上威脅生命疾病嘅人處理痛楚同其他困擾——身體、心理、社交、心靈——同時支援佢嘅家人。',
        know: [
          '佢唔限於最後幾日，可以好早開始，同其他治療（例如癌症治療）一齊行。',
          '佢既唔催促死亡，亦唔刻意拖延。成隊人——醫生、護士、社工等——處理痛、氣促、作嘔、失眠，同傾清楚病人想點。',
          'WHO 估計全球每年約 5,680 萬人需要紓緩治療，但只有約 14% 得到。早啲問，係幫屋企人留返選擇。'
        ],
        flags: [
          '痛、氣促或者瞓唔到，控制唔好——而家就問，唔使等到最後',
          '照顧者已經捱到崩潰邊緣——照顧者支援都係紓緩治療一部分',
          '一家人對下一步冇共識——請醫療團隊開家庭會議'
        ],
        ask: ['除咗醫個病，而家舒緩方面可以做啲咩？', '可唔可以轉介紓緩治療團隊？']
      }
    },
    {
      id: 'advance-directive-hk', hall: 'si', checked: '2026-12-06',
      sources: [{ name: 'Health Bureau (HK) — Advance Decision on Life-sustaining Treatment Ordinance', url: 'https://www.healthbureau.gov.hk/en/press_and_publications/otherinfo/241100_adlto/index.html' }],
      en: {
        title: 'Advance directives in Hong Kong: what they are, and how to start the conversation',
        gist: 'An advance medical directive lets an adult, while still mentally capable, say which life-sustaining treatments they would refuse if they later could not decide for themselves.',
        know: [
          'Hong Kong’s Advance Decision on Life-sustaining Treatment Ordinance was gazetted on 29 November 2024 and comes into operation on 31 July 2026.',
          'The maker signs in front of at least 2 witnesses who are not interested persons; one must be a registered medical practitioner, the other an adult.',
          'While still mentally capable, you can change or revoke it at any time — in writing, verbally, or by other means (“easy revoking”).',
          'A DNACPR order is different: it is issued by doctors, not made by the patient. Outside Hong Kong, local law and forms apply (Canada has its own systems).'
        ],
        flags: [
          'A directive can only be made while the person is still mentally capable — after a stroke or advanced dementia it may be too late',
          'An older relative with a serious diagnosis who is still clear-minded: this conversation belongs near the top of the list',
          'Your wishes have changed — say so and update it now'
        ],
        ask: ['I want to make an advance directive — how does the process work?', 'Given my health, which situations should I think through first?']
      },
      zh: {
        title: '香港預設醫療指示：係咩，點同屋企人開口',
        gist: '預設醫療指示即係成年人趁自己仲有精神能力，預先講明：第日如果冇能力自己決定，邊啲維持生命治療唔想要。',
        know: [
          '香港《維持生命治療的預作決定條例》2024 年 11 月 29 日刊憲，2026 年 7 月 31 日生效。',
          '訂立人要喺最少 2 名見證人面前簽署，見證人唔可以係利益攸關者；其中一名要係註冊醫生，另一名係成年人。',
          '只要仲有精神能力，可以隨時改或者撤銷——書面、口頭或者其他方式都得（「易出」原則）。',
          '「不作心肺復蘇術命令」（DNACPR）係醫生簽發，同病人自己訂立嘅指示係兩樣嘢。香港以外要跟當地法例同表格（加拿大有自己嘅制度）。'
        ],
        flags: [
          '指示只可以喺仲有精神能力時訂立——中風或者認知障礙去到後期，可能已經太遲',
          '屋企長者確診嚴重疾病但仲清醒：呢個對話值得排喺最前',
          '意願改變咗——即刻講出嚟同更新'
        ],
        ask: ['我想訂立預設醫療指示，程序點行？', '以我嘅健康狀況，邊啲情況最值得預先諗清楚？']
      }
    },
    {
      // step 4, caregiver pack (2026-12-10): re-checked against the live HA pages (EN + 繁中, Content_ID 10096, 1038).
      id: 'hk-palliative-services', hall: 'si', checked: '2026-12-10',
      sources: [
        { name: 'Hospital Authority (HK) — Palliative Care Service', url: 'https://www.ha.org.hk/visitor/ha_visitor_index.asp?Content_ID=10096&Lang=ENG' },
        { name: 'Hospital Authority (HK) — Referral for Different Types of Palliative Care Services', url: 'https://www.ha.org.hk/visitor/ha_visitor_index.asp?Content_ID=1038&Lang=ENG' }
      ],
      en: {
        title: 'Hong Kong public palliative care: what the Hospital Authority offers, and how a referral works',
        gist: 'Hospital Authority palliative care looks after people with life-threatening or life-limiting illness, and their families — in hospital, in clinics, at day centres and at home. It starts with a referral on a standard form.',
        know: [
          'It is run in all 7 Hospital Authority clusters by a team: doctors, nurses, medical social workers, clinical psychologists, physiotherapists and occupational therapists. It cares for body, mind, social and spiritual needs (Hospital Authority).',
          'Services: in-patient care (mainly for severe or complex symptoms), a palliative team that sees patients on other wards, out-patient clinics, day care, home care, psychosocial support, and bereavement support for the family (Hospital Authority).',
          'Out-patient, day and home care aim to cut unnecessary hospital stays and support the person at home (Hospital Authority).',
          'Each service has its own referral criteria, and referrals use the Standard Referral Form for Palliative Care. Some units take referrals from any hospital or clinic, private ones included; others mainly from their own hospital or cluster (Hospital Authority).'
        ],
        flags: [
          'Pain, breathlessness or distress that is not under control — call their palliative or home care team now; if it is severe or no one answers, call 999 or go to Accident and Emergency',
          'The carer cannot go on — ask the team’s medical social worker for help now; support for the family is part of palliative care'
        ],
        ask: ['Do they meet the referral criteria for palliative care, and which unit would take the referral?', 'Could home care or day care let them spend more time at home?']
      },
      zh: {
        title: '香港公營紓緩治療：醫管局有咩服務，轉介點行',
        gist: '醫管局紓緩治療照顧患有危疾重症嘅病人同佢哋嘅家人——喺醫院、門診、日間中心同屋企都有。要經「紓緩治療服務標準轉介表格」轉介開始。',
        know: [
          '醫管局七個聯網都有，由跨專業團隊提供：醫生、護士、醫務社工、臨床心理學家、物理治療師、職業治療師，照顧身體、心理、社交同靈性需要（醫管局）。',
          '服務：住院（主要照顧有嚴重或複雜徵狀嘅病人）、紓緩治療團隊到其他專科病房會診、門診、日間紓緩治療、家居護理、心理社交支援，同家屬哀傷輔導（醫管局）。',
          '門診、日間同家居服務，目的係減少唔必要嘅住院，喺社區好好支援病人（醫管局）。',
          '每類服務有自己嘅轉介準則，轉介要填「紓緩治療服務標準轉介表格」。有啲單位接受所有醫院同診所（包括私家）轉介，有啲主要接受本身醫院或者聯網內醫院轉介（醫管局）。'
        ],
        flags: [
          '痛、氣促或者辛苦得控制唔到——即刻打畀佢哋嘅紓緩治療或者家居護理團隊；情況嚴重或者冇人聽，打 999 或者去急症室',
          '照顧者頂唔順——即刻搵團隊嘅醫務社工幫手；支援家人本身就係紓緩治療一部分'
        ],
        ask: ['佢符唔符合紓緩治療嘅轉介準則？會轉介去邊個單位？', '家居護理或者日間服務，可唔可以令佢多啲時間留喺屋企？']
      }
    }
  ];

  var UI = {
    en: { know: 'What to know', flags: 'Get help now if', ask: 'Questions to ask', source: 'Source', checked: 'Checked', link: 'Link to this card', more: 'Read the full card', review: 'Not yet reviewed by a clinician. Each card will be reviewed by a named volunteer doctor, shown here with their Medical Council of Hong Kong registration number and the date; no reviewer has signed yet.',
      reviewed: 'Reviewed by {by} (Medical Council of Hong Kong reg. no. {reg}) on {date}, for the version checked {version}.',
      outdated: 'Reviewed by {by} (Medical Council of Hong Kong reg. no. {reg}) on {date}, for the version checked {version}. This card has changed since, and awaits re-review.' },
    zh: { know: '要知嘅嘢', flags: '有以下情況，即刻求醫', ask: '可以問醫生', source: '來源', checked: '核對日期', link: '連結到呢張卡', more: '睇成張卡', review: '暫時未經臨床醫生覆核。每張卡將由一位具名義務醫生覆核，呢度會列出佢嘅名、香港醫務委員會註冊編號同覆核日期；暫時未有醫生簽署。',
      reviewed: '由 {by}（香港醫務委員會註冊編號 {reg}）於 {date} 覆核，覆核版本為 {version} 核對版。',
      outdated: '由 {by}（香港醫務委員會註冊編號 {reg}）於 {date} 覆核 {version} 核對版；之後張卡改過，等緊再覆核。' }
  };

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function hostOf(u) {
    var m = /^https:\/\/([a-z0-9.-]+)(\/|$)/i.exec(u || '');
    return m ? m[1].toLowerCase().replace(/^www\./, '') : null;
  }

  function isAuthority(u) {
    var h = hostOf(u);
    if (!h) return false;
    return SOURCE_HOSTS.some(function (s) { return h === s || h.slice(-(s.length + 1)) === '.' + s; });
  }

  function validDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)); }

  // A review record must name a real, checkable reviewer: name, Medical Council of HK registration number
  // (letter prefix + digits, e.g. M12345), review date (not in the future) and the version read (a `checked` date
  // on or before the review date). A partial record is a defect, never shown as a review.
  function reviewProblems(r, now) {
    var p = [];
    if (!r || typeof r !== 'object') return ['must be an object'];
    if (typeof r.by !== 'string' || r.by.trim().length < 3) p.push('by must name the reviewer');
    if (typeof r.reg !== 'string' || !/^[A-Z]{1,2}\d{3,6}$/.test(r.reg)) p.push('reg must be a Medical Council of Hong Kong registration number, e.g. M12345');
    if (!validDate(r.date)) p.push('date must be YYYY-MM-DD');
    else if (now && Date.parse(r.date) > now.getTime()) p.push('date is in the future');
    if (!validDate(r.version)) p.push('version must be the checked date that was reviewed');
    else if (validDate(r.date) && Date.parse(r.version) > Date.parse(r.date)) p.push('version is newer than the review date');
    return p;
  }

  // 'none' (no record) | 'current' (the reviewed version is the live one) | 'outdated' (card changed since review).
  function reviewState(c) {
    if (!c.review) return 'none';
    return c.review.version === c.checked ? 'current' : 'outdated';
  }

  // Problems with one card; empty list = card may be published. `now` is a Date (for staleness).
  function cardProblems(c, now) {
    var p = [];
    if (!c || typeof c !== 'object') return ['not an object'];
    if (!/^[a-z0-9-]+$/.test(c.id || '')) p.push('id must be a lower-case slug');
    if (!HALLS.some(function (h) { return h.id === c.hall; })) p.push('hall must be one of sheng/lao/bing/si');
    if (!validDate(c.checked)) p.push('checked must be YYYY-MM-DD');
    else if (now && (now - Date.parse(c.checked)) / 86400000 > REVIEW_DAYS) p.push('stale: checked ' + c.checked + ', review every ' + REVIEW_DAYS + ' days');
    if (!Array.isArray(c.sources) || !c.sources.length) p.push('needs at least one source');
    else c.sources.forEach(function (s, i) { if (!s || !s.name || !isAuthority(s.url)) p.push('source ' + i + ' must be https on a listed health authority'); });
    ['en', 'zh'].forEach(function (l) {
      var t = c[l];
      if (!t) { p.push('missing ' + l); return; }
      if (!t.title || !t.gist) p.push(l + ': needs title and gist');
      ['know', 'flags', 'ask'].forEach(function (k) {
        if (!Array.isArray(t[k]) || !t[k].length) p.push(l + ': ' + k + ' must be a non-empty list');
      });
      var all = [t.title, t.gist].concat(t.know || [], t.flags || [], t.ask || []).join(' ');
      if (/\d\s*(mg|ml|毫克|毫升)\b/i.test(all)) p.push(l + ': no dosing (mg/ml) on cards');
    });
    if (c.review !== undefined) reviewProblems(c.review, now).forEach(function (x) { p.push('review: ' + x); });
    if (c.en && c.zh) ['know', 'flags', 'ask'].forEach(function (k) {
      if ((c.en[k] || []).length !== (c.zh[k] || []).length) p.push(k + ': EN and 繁中 must have the same number of points');
    });
    return p;
  }

  function cardHTML(c, l) {
    var t = c[l], u = UI[l];
    var li = function (a) { return a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join(''); };
    return '<article class="card hc" id="card-' + esc(c.id) + '" data-card="' + esc(c.id) + '">' +
      '<h4><a class="anchor" href="#card-' + esc(c.id) + '" aria-label="' + esc(u.link) + '">' + esc(t.title) + '</a></h4>' +
      '<p class="gist">' + esc(t.gist) + '</p>' +
      '<p class="sos">' + esc(EMERGENCY[l]) + '</p>' +
      // preview = title + gist + emergency line; the full card opens in place (T17, conv-463)
      '<details class="more"><summary>' + esc(u.more) + '</summary>' +
      '<h5>' + esc(u.know) + '</h5><ul>' + li(t.know) + '</ul>' +
      '<div class="flags" role="note"><h5>' + esc(u.flags) + '</h5><ul>' + li(t.flags) + '</ul></div>' +
      '<h5>' + esc(u.ask) + '</h5><ul>' + li(t.ask) + '</ul>' +
      '<p class="src">' + esc(u.source) + ': ' + c.sources.map(function (s) {
        return '<a href="' + esc(s.url) + '" rel="noopener" target="_blank">' + esc(s.name) + '</a>';
      }).join(' · ') + ' · ' + esc(u.checked) + ' <time datetime="' + esc(c.checked) + '">' + esc(c.checked) + '</time></p>' +
      reviewHTML(c, u) +
      '</details></article>';
  }

  function reviewHTML(c, u) {
    var st = reviewState(c), r = c.review || {};
    var text = st === 'none' ? u.review : u[st === 'current' ? 'reviewed' : 'outdated'].replace(/\{(by|reg|date|version)\}/g, function (_, k) { return r[k]; });
    return '<p class="src review review-' + st + '" data-review="' + st + '">' + esc(text) + '</p>';
  }

  // The cards that may be shown right now (valid and not stale), in pack order. The Space reads this.
  function published(now) {
    return CARDS.filter(function (c) { return cardProblems(c, now).length === 0; });
  }

  // Whole pack, grouped by hall, in hall order. Cards with problems are never rendered.
  function renderHTML(l, now) {
    l = l === 'zh' ? 'zh' : 'en';
    return HALLS.map(function (h) {
      var cs = CARDS.filter(function (c) { return c.hall === h.id && cardProblems(c, now).length === 0; });
      return '<section class="hall" id="hall-' + h.id + '" aria-labelledby="hall-' + h.id + '-h">' +
        '<h3 id="hall-' + h.id + '-h"><span class="glyph" lang="zh-Hant">' + h.zh + '</span> ' + (l === 'en' ? esc(h.en) : '') + '</h3>' +
        cs.map(function (c) { return cardHTML(c, l); }).join('') + '</section>';
    }).join('');
  }

  var api = { HALLS: HALLS, CARDS: CARDS, REVIEW_DAYS: REVIEW_DAYS, SOURCE_HOSTS: SOURCE_HOSTS,
    isAuthority: isAuthority, cardProblems: cardProblems, reviewProblems: reviewProblems, reviewState: reviewState, published: published, renderHTML: renderHTML };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OpenHealthCards = api;
})(this);
