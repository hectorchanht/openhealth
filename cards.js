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
  var EMERGENCY = { en: 'Emergency: Hong Kong 999 · Canada 911', zh: '緊急求助：香港 999 · 加拿大 911' };

  // Hosts whose pages count as a source. Subdomains count too.
  // ha.org.hk = Hong Kong Hospital Authority (runs the public hospitals and clinics), added step 3 for system cards.
  var SOURCE_HOSTS = ['who.int', 'nhs.uk', 'cdc.gov', 'healthbureau.gov.hk', 'ha.org.hk'];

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
    }
  ];

  var UI = {
    en: { know: 'What to know', flags: 'Get help now if', ask: 'Questions to ask', source: 'Source', checked: 'Checked', link: 'Link to this card', review: 'Not yet reviewed by a clinician. Each card will be reviewed by a named volunteer doctor, shown here with their Medical Council of Hong Kong registration number and the date; no reviewer has signed yet.',
      reviewed: 'Reviewed by {by} (Medical Council of Hong Kong reg. no. {reg}) on {date}, for the version checked {version}.',
      outdated: 'Reviewed by {by} (Medical Council of Hong Kong reg. no. {reg}) on {date}, for the version checked {version}. This card has changed since, and awaits re-review.' },
    zh: { know: '要知嘅嘢', flags: '有以下情況，即刻求醫', ask: '可以問醫生', source: '來源', checked: '核對日期', link: '連結到呢張卡', review: '暫時未經臨床醫生覆核。每張卡將由一位具名義務醫生覆核，呢度會列出佢嘅名、香港醫務委員會註冊編號同覆核日期；暫時未有醫生簽署。',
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
      '<h5>' + esc(u.know) + '</h5><ul>' + li(t.know) + '</ul>' +
      '<div class="flags" role="note"><h5>' + esc(u.flags) + '</h5><ul>' + li(t.flags) + '</ul><p class="sos">' + esc(EMERGENCY[l]) + '</p></div>' +
      '<h5>' + esc(u.ask) + '</h5><ul>' + li(t.ask) + '</ul>' +
      '<p class="src">' + esc(u.source) + ': ' + c.sources.map(function (s) {
        return '<a href="' + esc(s.url) + '" rel="noopener" target="_blank">' + esc(s.name) + '</a>';
      }).join(' · ') + ' · ' + esc(u.checked) + ' <time datetime="' + esc(c.checked) + '">' + esc(c.checked) + '</time></p>' +
      reviewHTML(c, u) +
      '</article>';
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
