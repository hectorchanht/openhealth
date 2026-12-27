# OpenHealth

**[繁體中文](README.md) | [English](README.en.md)**

**生老病死，用最淺白的語言說明。**

OpenHealth 以最淺白的語言打開整個健康世界（生、老、病、死），適合 3 至 90 歲，並按每個人一生必經的四個階段編排。只作教育，絕不作診斷。

**網站：** https://openhealth.dawnstudio.app/

創始 brief：Dawn workspace 內的 `~/openhealth-idea-2026-11-21.md`（2026-11-21 存檔）。單一靜態頁面，沒有 tracker，可切換 EN / 繁中。

狀態：線上頁面的 STATUS 一節是唯一的公開狀態。截至 2026-12-10：roadmap 第 1 步（種子內容包，8 張起始卡，每個學堂兩張）、第 2 步（Space：私人覆診紙）及第 3 步（grilling：下文四項決定，另加第一張香港醫療系統卡及臨床醫生審閱記錄）已完成。第 4 步進行中：照顧者內容包已於 2026-12-10 推出（三張香港卡，供照顧父母的成年人使用：家庭醫學診所、長者醫療券、醫院管理局紓緩治療）；共 12 張卡。首位具名義務醫生審閱卡片後，第 4 步才算完成（由 Hector 物色醫生；未有醫生簽署之前，不存在任何審閱記錄）。第 5 步（下一批受眾，香港優先）已於 2026-12-10 推出：一張給新手父母的「生」卡，介紹衞生署母嬰健康院；一張給凌晨三時心慌的讀者的「病」卡，介紹醫院管理局急症室分流；共 14 張卡。重複各節標題的 kicker 標籤已移除（impeccable：標題只說一次）。第 6 步（2026-12-10），先加深內容包，再到加拿大：香港兒童免疫接種計劃及產前／產後護理（生）、在香港去急症室之前夜間可以怎樣做，以及加拿大各省的 811 護士熱線（病）；共 18 張卡。第 7 步（2026-12-10），加拿大擴展至四省以外，並加入轉介／輪候層：811 卡現涵蓋 10 個省及地區，另加緬尼托巴省的 Health Links 熱線；新的「老」卡說明如何加入各省的家庭醫生輪候名單；共 19 張卡。第 8 步（2026-12-10），加拿大的病歷層及仍未讀到的省份：新的「病」卡說明如何在各省查閱自己的檢驗結果及病歷；愛德華王子島省及努納武特加入 811 卡（全部 13 個省及地區）；亞伯達省及愛德華王子島省加入家庭醫生卡；共 20 張卡。第 9 步（2026-12-10），加拿大的專科轉介及病歷缺口：新的「老」卡說明安大略省、卑詩省、魁北克省、新斯科舍省及薩斯喀徹溫省的專科轉介及輪候如何運作；緬尼托巴省、愛德華王子島省、育空及西北地區加入病歷卡（努納武特仍未列出）；更新薩斯喀徹溫省和紐芬蘭與拉布拉多省的來源；共 21 張卡。第 10 步（2026-12-10），轉介層擴展至更多省份，並重新檢查缺口：亞伯達省、緬尼托巴省和紐芬蘭與拉布拉多省加入專科轉介卡（8 個省），以及魁北克省的 26 個 CRDS 專科；努納武特的病歷，以及紐賓士域省、愛德華王子島省和各地區的轉介仍未列出；共 21 張卡。第 11 步（2026-12-10），仍未讀到的轉介省份，並重新檢查被擋的來源：西北地區及努納武特加入專科轉介卡（10 個省及地區）；紐賓士域省（網站停機）、愛德華王子島省及育空（bot wall），以及努納武特的病歷仍未列出；共 21 張卡。第 12 步（2026-12-10）：再次嘗試被擋的頁面，並在努納武特一行寫明其政策於 2026 年 3 月 31 日屆滿。第 13 步（2026-12-10）：再次檢查同一批被擋頁面及努納武特的修訂政策，沒有任何變化，改日重試移至第 14 步；共 21 張卡。

## 決定（第 3 步 grilling，2026-12-10）
由 Hector 的 board 按推薦選項作出（board todo `germinate-openhealth-step3-grilling-2026-12-07`）。
1. **受眾次序：** 照顧年老父母的成年子女優先（「老」及「死」學堂）；其後是新手父母（生）及凌晨三時心慌的讀者（病）。
2. **臨床醫生審閱方式：** 每張卡由一位具名義務醫生審閱。卡上顯示審閱者姓名、香港醫務委員會註冊編號、審閱日期及所讀版本（即該卡的 `checked` 日期）。審閱後曾修改的卡會顯示「等待重新審閱」。由 Hector 物色醫生；未有醫生簽署之前，每張卡均註明尚未審閱，且不存在任何 `review` 記錄。
3. **香港與加拿大：** 先做香港的轉介／輪候／病歷層；加拿大稍後。
4. **Space 與單一 Dawn 帳戶：** 覆診紙只留在裝置上。待共用的 Dawn 帳戶層建成後，同步會成為自願選用、端對端加密的選項（與 OpenInsurance 第 3 步依賴同一項未完成工作）。

## 檔案
- `index.html`：頁面（EN / 繁中；`?lang=zh` 及 `#card-<id>` / `#hall-<id>` 是 URL state）。
- `cards.js`：種子內容包，即已發佈卡片的唯一來源，另包含規則及 renderer。不需 build，沒有 deps。
- `space.js`：Space，即「我的覆診紙」（`#space`）：儲存卡片、剔選要帶去問的問題、加上備註、列印。只儲存於此瀏覽器（`localStorage` key `openhealth-space-v1`）：卡片 id、問題 index、儲存當時該卡的 `checked` 日期，以及備註。不儲存卡片文字，沒有網絡呼叫，沒有 analytics。從 `OpenHealthCards.published()` 讀取卡片。其儲存規則（只限本機的 store、偵測儲存空間被封鎖、絕不覆寫無法讀取的資料、計算 orphan 數目）來自唯一共用的 Dawn Space module，`https://dawnstudio.app/lib/dawn-space/v1/dawn-space.js`（repo dawn-studio），以 URL 載入；`test.js` 固定其 MD5（`SHARED_MD5`），並下載它作測試（`DAWN_SPACE_FILE=<path>` 可改用本機副本）。
- `scripts/make-icons.mjs`：`node scripts/make-icons.mjs` 以 favicon 標誌重建 app icon（headless Chrome，沒有 deps）：圖案佔 66%，置中於黑底；另有佔 58% 的 `icon-maskable-512.png`，用於 `purpose: "maskable"`（design lint T3，conv-411）。
- `test.js`：`node test.js`（離線）／`node test.js --live`（另以 MD5 檢查已部署檔案與 repo 相符）。CI 在每次 push 及每週執行。

## 卡片規則（違反任何一項，test.js 即告失敗）
- 每張卡屬於一個學堂（生 sheng / 老 lao / 病 bing / 死 si），備有 EN 及繁中，兩者要點數目相同。
- 每張卡均有：須知、危險信號（「出現以下情況，立即求助」，附香港 999／加拿大 911），以及可向臨床醫生提出的問題。
- 每張卡均有來源（https，WHO / NHS / CDC / 香港醫務衞生局 / 醫院管理局 / 香港長者醫療券計劃 / 衞生署家庭健康服務 / 衞生防護中心 / 香港消防處；加拿大則為各省或地區自己的官方健康網頁：HealthLink BC、Alberta Health Services、quebec.ca、novascotia.ca、ontario.ca、saskatchewan.ca、gov.mb.ca、gnb.ca、gov.nl.ca、yukon.ca、gov.nt.ca、gov.bc.ca、alberta.ca、princeedwardisland.ca、gov.nu.ca，或省級健康機構：紐芬蘭與拉布拉多省的 nlhealthservices.ca、亞伯達省的 primarycarealberta.ca），並附 `checked` 日期。超過 365 日即為過期，不會 render，CI 亦會變紅。
- 卡片不列劑量。只作教育，絕不作診斷。
- 卡片預覽只顯示標題、要旨（收合時最多 8 行）及緊急求助一行；其餘內容（須知、危險信號、問題、來源、審閱一行）由一個原生 `<details class="more">`（「閱讀整張卡」）在原位展開。`#card-<id>` 連結（包括來自 Space 的連結）會把它打開。Fleet design lint T17（conv-463）：在 360px 下，預覽不可超過約 12 行。
- 只有完整的 `review` 記錄才會顯示臨床醫生審閱：`{ by, reg, date, version }`，即審閱者姓名、香港醫務委員會註冊編號（例如 `M12345`）、審閱日期（不可為未來日期），以及所讀的 `checked` 日期。記錄不完整的卡不會出現在頁面上。`review.version` ≠ `checked` 時，會 render 為「等待重新審閱」。STATUS 中「沒有臨床醫生審閱過」的聲明，會與內容包對照測試。

## Space 規則（違反任何一項，test.js 即告失敗）
- 單一來源：`space.js` 不含任何卡片 id、標題或問題；它讀取 `cards.js`。
- 私密：`space.js` 內沒有 `fetch`／beacon／analytics；瀏覽器 e2e 亦會檢查編輯期間沒有任何 request。
- 儲存後曾更新的卡會加上標示；已儲存但不再發佈的卡會保留並計算在內；格式錯誤的儲存資料會整份拒絕、作出報告，並保持原樣（清除後重新開始）。
- 通往其他 Dawn space 的橋樑（OpenLaw 遺囑、OpenInsurance 家庭筆記）由 `node test.js --live` 作線上檢查。
- 尚未建造：經單一 Dawn 帳戶同步。已決定（第 3 步）待共用帳戶層建成後，以自願選用、端對端加密的方式提供。每張卡均註明未經臨床醫生審閱。

## 來源沿革
初稿取自 OpenTeacher 內容包 v1（`openteacher/source/content-packs/openhealth/content-pack-v1.md`），其後於 2026-12-06 與線上來源重新核對。所作更正：紓緩治療現採用 WHO 的最新數字（每年有 5,680 萬人需要；約 14% 得到服務），取代較舊的 4,000 萬；記憶力衰退及睡眠窒息症兩張卡由 Mayo Clinic（無法以機器核實）改用 NHS 網頁；血壓的危險信號依照 NHS 的緊急清單，不再使用 180/120 界線。目前沒有任何臨床醫生審閱過這些卡（roadmap 第 4 步）。

照顧者內容包（第 4 步，2026-12-10）：`hk-family-medicine-clinic`（老）、`hk-elderly-health-voucher`（老）、`hk-palliative-services`（死），每張均於當日以英文及繁中與線上官方網頁重新核對（醫管局 Content_ID 10052、10096、1038；hcv.gov.hk 的資格頁及使用者常見問題）。在來源中發現：醫管局於 2025 年 10 月 11 日把普通科門診診所改名為家庭醫學診所；由 2026 年 8 月 15 日起，診所電話預約熱線只接受顯示來電號碼的來電。`test.js` 固定每張卡的關鍵事實（改名日期、24 小時預約時段、HK$2,000 / HK$8,000、7 個聯網、標準轉介表格）。

第 5 步（2026-12-10），下一批受眾，香港優先：`hk-maternal-child-health-centre`（生；fhs.gov.hk 的兒童健康服務、時間表、登記及健康院網頁：對符合資格人士免費，包括 11 歲以下的香港居民兒童，否則收費 HK$365；於 1、2、4、6、12、18 個月接種疫苗；於 6、12、18 個月檢查發展；4 個月以下作聽力篩查；4 歲起檢查視力；須預約，初生嬰兒黃疸／餵哺問題會盡快處理；家庭健康服務 24 小時資訊熱線 2112 9900）及 `hk-ae-triage`（病；醫管局 Content_ID 10051、10045、235504：18 間醫管局醫院設有急症室，五個分流類別，目標為第 II 類病人 95% 於 15 分鐘內、第 III 類病人 90% 於 30 分鐘內獲處理；符合資格人士收費 HK$400，第 I 及第 II 類豁免，否則為 HK$2,100；若在見醫生前離開，可於 24 小時內經 HA Go 或登記處退款 HK$350 / HK$1,850）。每張均於當日以英文及繁中與線上網頁重新核對。`fhs.gov.hk` 已加入來源機構，並附 look-alike 測試。沒有採用：24 小時護士熱線，因為找不到香港官方來源；家庭健康服務熱線是資訊熱線，卡上亦如此描述。

第 6 步（2026-12-10），為新手父母及凌晨三時的讀者加深內容包，然後是第 3 項決定的後半部分（加拿大的系統層）。範圍直接取自第 5 步的跟進事項，因此沒有另作 grilling。每張卡均於當日與線上官方網頁重新核對（香港網頁以英文及繁中核對）：
- `hk-childhood-immunisation`（生）：fhs.gov.hk 的香港兒童免疫接種計劃網頁（由初生至小六的完整時間表；2018 年 7 月 1 日或之後出生的兒童於 18 個月接種 MMRV；在兒童平日居住的地方接種），以及 chp.gov.hk 的疫苗可預防疾病科學委員會網頁。嚴重過敏反應的危險信號採用 NHS。
- `hk-antenatal-postnatal`（生）：fhs.gov.hk 的產前及產後服務網頁。自 2026 年 7 月 6 日起，產前護理已由 15 間母嬰健康院轉到 9 間公立醫院：經 HA Go 內的 BookHA 或親身預約首次產檢。第二階段於 2027 年展開：威爾斯親王醫院，以及粉嶺、王少清及瀝源健康院。產後檢查包括產後抑鬱篩查及母乳餵哺指導。出血及胎動的危險信號採用 NHS。
- `hk-night-before-ae`（病）：hkfsd.gov.hk 關於致電 999 時應說甚麼；醫管局 Content_ID 10051（非緊急情況應到公營或私家診所）及 10052（部分家庭醫學診所於晚間、星期日及公眾假期開放，附 2026 年名單）；fhs.gov.hk 熱線（2112 9900 是「預先錄音資訊」）。找不到香港官方的 24 小時護士熱線，卡上已如實說明；有一項測試防止任何卡把家庭健康服務熱線稱為護士熱線。
- `ca-811-nurse-line`（病）：每省一個官方網頁：HealthLink BC（護士 24/7，藥劑師 5 pm–9 am，130 多種語言）、Alberta Health Services Health Link（註冊護士 24/7，240 多種語言）、quebec.ca 的 Info-Santé 811（免費，全日 24 小時／全年 365 日，提供英語服務，不適用於 Cree Territory of James Bay 或 Nunavik），以及 Nova Scotia 811（註冊護士，125 多種語言，包括廣東話，TTY 7-1-1）。安大略省的 Health811 網頁只以 JavaScript render，無法逐字讀取，因此沒有列出安大略省及其他省份；有一項測試防止未經核對的省份出現在卡上。
- 新來源 host，各附 look-alike 測試：chp.gov.hk、hkfsd.gov.hk、healthlinkbc.ca、albertahealthservices.ca、quebec.ca、novascotia.ca。

第 7 步（2026-12-10），加拿大擴展至四省以外，以及加拿大的轉介／輪候層（第 3 項決定的後半部分）。第 6 步的跟進事項已列明範圍，因此沒有另作一輪 grilling：（1）只根據各省及地區自己的官方網頁，把它們加入 811 卡；（2）一張轉介／輪候卡，主題為尋找家庭醫生，並以「輪候期間由誰轉介我去看專科」作為其問題；（3）病歷層（BC Health Gateway、MyHealth Records 等）留待第 8 步。由於 health811.ontario.ca 只以 JavaScript render，而 ontario.ca 拒絕簡單 fetch，所有網頁均於 2026-12-10 以真正的瀏覽器（playwright，headless Chromium）讀取。
- `ca-811-nurse-line`（病），現有 11 個來源，每個司法管轄區一行：安大略省 Health811（日夜均有註冊護士，免費，811，TTY 711，網上對話）；薩斯喀徹溫省 HealthLine 811（24/7，RN / RPN / RSW，100 多種語言，811 未能接通時致電 1-877-800-0002）；緬尼托巴省在 gov.mb.ca/health/contact.html 列出的是 Health Links–Info Santé（204-788-8200 / 1-888-315-9257），不是 811；卡上只說明這一點，沒有寫「護士 24/7」，因為該網頁沒有這樣說；紐賓士域省 Tele-Care 811（免費，雙語，每位來電者均可與註冊護士通話，約 10 分鐘，不需 Medicare 卡）；紐芬蘭與拉布拉多省 HealthLine 811（護士 24/7，1-888-709-2929）；育空 HealthLine 811（隨時有註冊護士，非辦公時間藥劑師 5 pm–9 am，沒有免費長途電話）；西北地區 811（所有社區均有註冊護士 24/7，提供法語、西北地區原住民語言及其他 200 多種語言的傳譯，1-844-259-1793）。
- 刻意沒有列出：愛德華王子島省（princeedwardisland.ca 向瀏覽器顯示 Radware bot wall；我們沒有嘗試繞過）及努納武特（gov.nu.ca 的健康網頁沒有列出 811 或護士熱線，亦找不到說明有或沒有的官方網頁）。卡上只用一行提及兩者，說明未能讀到官方網頁；有一項測試防止該行出現任何號碼或服務聲明。
- `ca-family-doctor`（老，為自己或父母而設）：BC Health Connect Registry（HealthLink BC：PHN，不需五分鐘，8-1-1 提供 130 多種語言，可為家人或你照顧的人登記，診所輪候名單會保留原有日期）；安大略省 Health Care Connect（Care Connector，緊急需要優先，811 / TTY 711 24/7，須持有效健康卡，配對成功後會收到轉介信）；魁北克省 GAMF（保持資料更新；自 2024 年 4 月 15 日起，SNP 診所為名單上的人提供護理）；新斯科舍省 Need a Family Practice Registry（網上或致電 811，Mon–Fri 10–6；沒有健康卡的新來者必須致電；VirtualCareNS 可轉介專科）；緬尼托巴省 Family Doctor Finder（1-866-690-8260）。沒有列出亞伯達省：albertafindaprovider.ca 由亞伯達省的 Primary Care Networks 營運，不是省政府網頁。
- 新來源 host，各附 look-alike 測試：ontario.ca、saskatchewan.ca、gov.mb.ca、gnb.ca、gov.nl.ca、yukon.ca、gov.nt.ca。鑑於第 6 步在 375px 下出現斷行，電話號碼改用 non-breaking hyphen（已有測試）。

第 8 步（2026-12-10），加拿大的病歷層（第 3 項決定中「轉介／輪候／病歷」的第三部分）及仍未讀到的省份。範圍直接取自第 7 步的跟進事項，因此沒有另作一輪 grilling。所有網頁均於 2026-12-10 以真正的瀏覽器（playwright，headless Chromium）讀取。
- `ca-health-records`（病），每省一行，各取自該省自己的網頁：BC Health Gateway（gov.bc.ca：BC Services Card app 或 BC Token；化驗結果可追溯至 2020 年，大多於 2–3 日內提供，病理結果需數星期；自 2023 年 9 月起提供衞生局設施的造影結果，10–14 日）；Alberta MyHealth Alberta Account（myhealth.alberta.ca：Alberta.ca Account；My Personal Records 包括疫苗接種、藥物、化驗結果；MyChart 用於 Connect Care；家長／監護人可取用）；Québec Health Booklet（quebec.ca：14 歲以上，健康保險卡，可授權他人；quebec.ca 於 2026 年 12 月 1 日的新聞稿：化驗結果即時提供，病理／細胞學／造影結果於 7 日後提供）；安大略省（ontario.ca 的 OLIS 網頁：供醫護人員使用的化驗系統，附撤回同意的熱線，ServiceOntario 1-800-291-1405；該網頁沒有提及病人 portal，所以卡上只建議向醫院或化驗所查詢，不作其他聲明）；新斯科舍省 YourHealthNS（news.novascotia.ca，2026 年 6 月 25 日：部分化驗結果於 24 小時內提供，造影結果於核實後 14 日提供）；薩斯喀徹溫省 MySaskHealthRecord（saskatchewan.ca 新聞稿，2023 年 5 月 3 日）；紐賓士域省 MyHealthNB（myhealth.gnb.ca：在 Service New Brunswick，或於 Horizon / Vitalité 驗血或造影時取得登記碼）；紐芬蘭與拉布拉多省個人健康記錄（gov.nl.ca 新聞稿，2024 年 1 月 17 日：MyGovNL，16 歲以上，化驗結果、已配發藥物、放射報告、過敏、家人取用）。緬尼托巴省、愛德華王子島省、育空、西北地區及努納武特：找不到關於查閱自己病歷的官方網頁；卡上只註明它們未列出，並有一項測試防止該行出現任何聲明。
- `ca-811-nurse-line`：加入愛德華王子島省。princeedwardisland.ca 的 811 Telehealth 網頁仍顯示 Radware bot wall；Health PEI 的 Find Health Care 網頁（2026 年 6 月 18 日發佈）則在同一普通瀏覽器中載入，沒有用任何繞過方法，並說明 8-1-1 可 24/7 接通註冊護士，TTY 7-1-1。努納武特取自努納武特政府的 Health Care Service Delivery 網頁：該頁列出社區健康中心（基層護理及緊急治療），沒有 811 熱線，卡上如實照寫，不附號碼。全部 13 個省及地區現已在卡上。
- `ca-family-doctor`：亞伯達省取自 Alberta Health Services 自己的 Find a Primary Care Provider 網頁（根據 2026 年 2 月 20 日的新聞稿，Primary Care Alberta 於 2025 年接管該搜尋工具）；卡上說明這是搜尋工具，不是輪候名單，並有一項測試防止 PCN／搜尋網站本身成為來源。愛德華王子島省取自同一個 Health PEI 網頁：你必須加入 Provincial Patient Registry；輪候期間可用 Maple 虛擬診症。
- 加拿大的專科轉介：曾經考慮，沒有製成卡片。今日讀到的省級網頁，沒有一個像醫管局為香港所做的那樣，說明專科轉介及其輪候如何運作；ontario.ca 的 "Wait times to see a specialist and for surgery" 網頁是第 9 步的首個候選。
- 新來源 host，各附 look-alike 測試：gov.bc.ca、alberta.ca、princeedwardisland.ca、gov.nu.ca。

第 9 步（2026-12-10），加拿大的專科轉介及病歷缺口。範圍直接取自第 8 步的跟進事項，因此沒有另作一輪 grilling。所有網頁均於 2026-12-10 以真正的瀏覽器（playwright，headless Chromium）讀取。
- `ca-specialist-referral`（老，為自己或父母而設，緊接提出「由誰轉介我去看專科」的家庭醫生卡）。規則是：至少有兩個省自己的網頁說明轉介及其輪候，才製作卡片。結果有五個：ontario.ca 的 "Wait times to see a specialist and for surgery"（分開統計兩段輪候：轉介 → 首次應診，以及決定 → 手術；優先次序 1 至 4，第 1 級屬緊急，即時診治；縮短輪候的方法，包括取消名額候補名單）；卑詩省的 Surgical Wait Times 網站，swt.hlth.gov.bc.ca（外科醫生的診所會聯絡你並提供估計時間；預約表格送交衞生局，由其把你列入該外科醫生的輪候名單；成人共有五個優先級別，由 2 星期內至 26 星期內）；quebec.ca 的 "Consulting a medical specialist"（緊急：由家庭醫生預約；CRDS 專科的非緊急個案：由 Service Request Management Centre 預約，輪候 3 日至 12 個月；其他情況則取得處方後自行預約；一年後 CRDS 的 Axelle 系統可能以短訊或電話聯絡你，但絕不會索取個人資料或傳送連結）；新斯科舍省的輪候時間網站，waittimes.novascotia.ca（與醫生一起比較輪候時間、合併轉介、須於 48 小時前取消）；saskatchewan.ca 的 "Navigating Surgical Care"（如你能夠出行，可轉介至省內任何外科醫生；Specialist Directory；手術護理統籌員）。沒有列出：亞伯達省（其 Path to Care 網頁為醫護人員而寫，沒有向病人解釋輪候）以及其他省和地區；有一項測試防止卡上出現關於它們的任何聲明。
- `ca-health-records`：填補四個缺口，各取自其關於查閱或索取自己病歷的官方網頁。緬尼托巴省（gov.mb.ca 的 PHIA 網頁：沒有集中查閱點，須向有關機構查詢；於 24 小時／72 小時／30 日內答覆；Manitoba Health 的 PHI Access Request Form）；愛德華王子島省（services.princeedwardisland.ca 上的網上表格 Request to Access or Disclose Personal Health Information，按 Health PEI 機構提交；當日曾在普通瀏覽器載入一次，其後重新核對時遇到 Radware bot wall；我們沒有嘗試繞過）；育空（yukon.ca/healthprivacy：向 Health and Social Services Access to Information Office 提交病歷申請）；西北地區（hss.gov.nt.ca：Request to Access or Correct Your Health Information 表格，兩份身份證明文件，低於 $100 不收費，Office of Client Experience）。努納武特：努納武特政府的公開資料網頁完全沒有提及病歷，部分網頁傳回 403，所以仍只註明未列出。
- 較新的來源：薩斯喀徹溫省現引用其 2024 年 3 月 26 日新聞稿（14 歲以上，SGI ID，2018 年起的手術），取代 2023 年版本。現時沒有 gov.nl.ca 網頁涵蓋轉用 MyChart 一事，因此紐芬蘭與拉布拉多省一行加入 NL Health Services 自己於 2026 年 4 月 29 日發出的新聞稿（MyHealthNL 建於 MyChart；結果可能在醫護人員審閱前已顯示；啟動碼；16 歲以上可設代理取用）；該省的單一衞生局 nlhealthservices.ca 已加入為來源 host，並附 look-alike 測試。
- 延續事項：卡片於 `checked` 後 365 日過期（8 張於 2027-12-06，13 張於 2027-12-10）；產前服務第二階段日期仍待公佈；第 4 步的醫生審閱仍須由真人完成；仍沒有香港官方的 24 小時護士熱線；Space 同步等待共用的 Dawn 帳戶層。

第 10 步（2026-12-10），加拿大的轉介層擴展至更多省份，並重新檢查缺口。範圍直接取自第 9 步的跟進事項，因此沒有另作一輪 grilling。所有網頁均於 2026-12-10 以真正的瀏覽器（playwright，headless Chromium）讀取；沒有繞過任何 bot wall 或 403。
- `ca-specialist-referral` 現列出 8 個省。亞伯達省：Primary Care Alberta 的 FAST 網頁（primarycarealberta.ca/page14225.aspx；舊的 albertahealthservices.ca FAST 網頁會重新導向至此）：部分外科轉介設有中央收件（普通外科、骨科、泌尿科、耳鼻喉科等），其 Patients 分頁說明：輪候期間的問題向轉介醫生提出，轉介狀態查詢 1-833-553-3278，Mon–Fri 7:30–3:45（Central 區 8–4:15）。緬尼托巴省：gov.mb.ca 的 "Wait Times in Manitoba"：第 1 段輪候（至專科會診）及第 2 段輪候（由評估至手術或檢查）；dashboard 只顯示第 2 段；緊急個案不列入輪候名單；輪候時間因專科醫生及機構而異。紐芬蘭與拉布拉多省：NL Health Services 於 2025 年 8 月 26 日的新聞稿：白內障及髖／膝關節置換設有中央收件（單一輪候名單，按緊急程度分流，由你所屬區域下一位有空的外科醫生負責；眼科手術自 2025 年 2 月起，骨科自 2025 年 5 月起）。亦讀過 gov.nl.ca 的輪候時間網頁，但該頁仍列出已併入 NL Health Services 的四個地區衞生局，因此沒有引用。`primarycarealberta.ca` 已加入為來源 host，並附 look-alike 測試。
- 刻意沒有列出：紐賓士域省（其手術輪候時間網站 www1.gnb.ca/0217/SurgicalWaitTimes 當日每次嘗試均傳回 Cloudflare 522）、愛德華王子島省（Health PEI 的輪候時間網頁顯示 Radware bot wall）、育空及西北地區（只找到供醫護人員使用的轉介表格）、努納武特（沒有網頁）。
- 重新核對魁北克省的 CRDS 清單："Consulting a medical specialist" 網頁（仍註明 "Last update: March 28, 2023"）列出 26 個 CRDS 專科，由心臟科醫生到血管外科醫生，並說會陸續增加；第 9 步註明只列出三個，並不成立。卡上現寫 26 個。
- 努納武特病歷：讀過 gov.nu.ca 的 Health 選單及 Office of Patient Relations 網頁（後者協助病人使用醫療系統並處理關注事項；沒有提及查閱或索取自己的病歷）；其他 gov.nu.ca 網頁傳回 Cloudflare 403 challenge。努納武特仍只註明未列出；`rcLast` 不變。
- 愛德華王子島省的 bot wall：重新核對時，services.princeedwardisland.ca 的病歷申請表格再次顯示 Radware wall。保留：該行只陳述該網頁於 2026-12-10（即該卡的 `checked` 日期）載入時的內容。下次重新核對時（2027-12-10 或之前）必須再次讀取，否則刪去該行。

第 11 步（2026-12-10），仍未讀到的轉介省份，以及持續被擋的病歷來源。範圍直接取自第 10 步的跟進事項（每點列明要重試的網頁及使用規則），因此沒有另作一輪 grilling。網頁以 curl 讀取；curl 遇到 challenge 時，改用 headless Chromium（playwright）；PDF 以 pypdf 讀取。沒有繞過任何 bot wall、challenge 或 403。
- `ca-specialist-referral` 現列出 10 個省及地區。西北地區：HSS 的 "Accessing Medical Travel Supports in the NWT" 簡明指南（hss.gov.nt.ca PDF，2026 年 3 月 31 日建立，2026 年 4 月 17 日修改）：由你的醫護人員轉介至提供所需護理的最近地點；先確認你的保障（NIHB、Métis Health Benefits、Extended Health Benefits、NWT Medical Travel Policy、僱主、私人）；醫護人員經 NTHSSA Medical Travel Office 提交 Medical Travel Benefit Application Form 以取得事先批准；每次覆診均須另行批准；60 日內可上訴。HTML 網頁（hss.gov.nt.ca/en/services/medical-travel）逾時，所以卡上引用該指南。努納武特：衞生廳 Medical Travel Policy 的 "Medical Travel Clients" 一節（gov.nu.ca PDF，2024 年 1 月）：須有努納武特醫護人員的有效轉介，並已登記 Nunavut Health Care Plan；前往最近的核准中心；衞生廳是最後付款人；病人旅程協議；須出席所有預約。努納武特 2013 年的常見問題及聯絡表亦能載入，但已有 13 年歷史，因此沒有採用其共付額及電話號碼。兩個 host 本已是來源機構；新的 seam 測試要求每個地區的一行（EN + 繁中）及其面向病人的文件，而不是供醫護人員使用的轉介表格。
- 刻意沒有列出：紐賓士域省（www1.gnb.ca/0217/SurgicalWaitTimes 及 BeInformed/02-e.aspx：以 curl 及瀏覽器讀取均為 Cloudflare 522）、愛德華王子島省（Health PEI 的輪候時間網頁及病歷表格：同樣是 Radware wall）、育空（yukon.ca 的醫療旅程網頁：以 curl 及瀏覽器讀取均遇 Cloudflare bot check）。
- 紐芬蘭與拉布拉多省：讀過 NL Health Services 的 Care Coordination Centre 網頁（nlhealthservices.ca/patient-resources/c3/，2026 年 4 月 25 日與 CorCare 一同推出）。C3 是由註冊護士主導的 24/7 服務，處理醫院之間的住院及緊急轉院；它不是門診專科轉介，所以卡上沒有引用。社區醫生的轉介經 CorCare Link 或傳真（只有供醫護人員使用的網頁）。該省一行不變。
- 努納武特病歷：找不到衞生廳關於查閱或索取自己病歷的網頁；gov.nu.ca 的 ATIPP 網頁傳回 Cloudflare 403，而一般 ATIPP 申請表格並非專為健康資料而設。努納武特仍只註明未列出；`rcLast` 不變。
- 愛德華王子島省病歷一行：決定保留。該行只陳述表格於 2026-12-10（即該卡的 `checked` 日期）載入時的內容；該日期滿 365 日時（2027-12-10），每週 CI 會變紅：須在此之前再次讀取，否則刪去該行。
- 延續事項：卡片於 `checked` 後 365 日過期（8 張於 2027-12-06，13 張於 2027-12-10）；產前服務第二階段日期仍待公佈；第 4 步的醫生審閱仍須由真人完成；仍沒有香港官方的 24 小時護士熱線；Space 同步等待共用的 Dawn 帳戶層。

第 12 步（2026-12-10），再次嘗試被擋的轉介省份，以及地區來源的時效。範圍直接取自第 11 步的跟進事項（每點列明要重試的網頁及使用規則），因此沒有另作一輪 grilling。網頁以 curl 讀取（桌面瀏覽器 user agent）；PDF 以 pypdf 讀取。沒有繞過任何 bot wall、challenge 或 403。
- 仍刻意沒有列出：紐賓士域省（www1.gnb.ca/0217/SurgicalWaitTimes、BeInformed/02-e.aspx 及 Reports/Index-e.aspx：Cloudflare 522；hpspub.gnb.ca 的 eReferral 試行網頁逾時，而且為醫護人員而寫；找不到面向病人、關於專科轉介的 gnb.ca、Horizon 或 Vitalité 網頁；Vitalité 的 "Local family health teams" 網頁能夠載入，但內容是基層護理及其收件中心，不是專科轉介）、愛德華王子島省（Health PEI 的輪候時間網頁："Radware Page — Verifying your browser"；services.princeedwardisland.ca：Radware captcha）、育空（yukon.ca 的 "Medical Travel with Yukon Insured Health: A simple guide" 及 "Learn about coverage for medical travel costs"，以及 open.yukon.ca 的醫療旅程政策 PDF MT010 / MT011：403 bot check）。
- 努納武特轉介一行的時效：衞生廳的 "Medical Travel Policy Review: What We Heard" 報告（2025 年 8 月，以 TD 454-6(2) 提交立法議會；assembly.nu.ca PDF，MD5 a196d2dcee31917706864c414fd87abd）指出，現行 Medical Travel Policy "sunsets on March 31, 2026"，而修訂政策 "is expected to be operational in 2026"。找不到更新的政策（曾作搜尋；gov.nu.ca 傳回 403，news.gov.nu.ca 傳回 502）。2024 年 1 月的 "Medical Travel Clients" 條文（gov.nu.ca PDF，MD5 50c0c0ea596aebff19ba03097b79615a）內容仍然相同，因此該行保留這些條文，說明它們來自 2024 年 1 月、可能已被取代，並請讀者向社區健康中心確認。`assembly.nu.ca` 已加入為來源 host，並附 look-alike 測試；若政策屆滿一句（EN + 繁中）或其來源消失，或努納武特一行出現電話號碼，新的 seam 測試即告失敗。
- 努納武特病歷：衞生廳仍沒有關於自己病歷的網頁；努納武特仍只註明未列出；`rcLast` 不變。
- 延續事項：卡片於 `checked` 後 365 日過期（8 張於 2027-12-06，13 張於 2027-12-10）；愛德華王子島省病歷一行須於 2027-12-10 或之前再次讀取，否則刪去；產前服務第二階段日期仍待公佈；第 4 步的醫生審閱仍須由真人完成；仍沒有香港官方的 24 小時護士熱線；Space 同步等待共用的 Dawn 帳戶層；待努納武特公佈修訂後的 Medical Travel Policy，須以其重新核對努納武特一行。

第 13 步（2026-12-10），改日再試被擋的網頁，以及努納武特修訂後的 Medical Travel Policy。範圍直接取自第 12 步的跟進事項（每點列明要重試的網頁及使用規則），因此沒有另作一輪 grilling。網頁於 2026-12-10 約 12:47 CST 以 curl 讀取（桌面瀏覽器 user agent）；PDF 以 pypdf 讀取。沒有繞過任何 bot wall、challenge 或 403。
- 同日，而非改日：此步要求在 2026-12-10 之後的日子重試，但實際於 2026-12-10 執行。重新核對仍然完成（522 故障可在數小時內消失），但真正的改日重試移至第 14 步。
- 仍刻意沒有列出：紐賓士域省（www1.gnb.ca/0217/SurgicalWaitTimes 及 BeInformed/02-e.aspx：Cloudflare 522）、愛德華王子島省（Health PEI 的輪候時間網頁："Radware Page — Verifying your browser"；services.princeedwardisland.ca：Radware captcha）、育空（yukon.ca 的兩個醫療旅程網頁及 open.yukon.ca：403 bot check）。`SP_JUR` 及未能讀取一行不變。
- 努納武特修訂政策：找不到。立法議會的提交文件清單（assembly.nu.ca，於 2026-12-10 讀取）顯示衞生廳 2026 年的文件至 TD 090-7(2) 為止，即 2025-26 年度 Medical Care Plan 年報（2026 年 11 月 4 日）；當中沒有修訂後的 Medical Travel Policy，而該年報只以開支形式提及醫療旅程（2025/26 年度 $38.6M）。gov.nu.ca 的政策及健康網頁傳回 403；news.gov.nu.ca 傳回 502。搜尋只找到 2022-2024 年的政策及 2025 年 8 月的 What We Heard 報告。兩個努納武特來源的 hash 仍然相同（Medical Travel Clients，MD5 50c0c0ea596aebff19ba03097b79615a；What We Heard，MD5 a196d2dcee31917706864c414fd87abd），因此努納武特一行及其「可能已被取代」一句保留；若該行聲稱有修訂政策，或刪去該提示或其來源，新的 seam 測試即告失敗。
- 努納武特病歷：衞生廳仍沒有關於自己病歷的網頁（搜尋只找到 ATIPP 覆核報告及 Office of Patient Relations 投訴表格，後者並非病歷申請）；`rcLast` 不變。
- 愛德華王子島省病歷一行：表格仍顯示 Radware captcha，因此無法再次讀取。保留 2026-12-10 所讀的內容；須於 2027-12-10 或之前讀取，否則移除。
- 延續事項：卡片於 `checked` 後 365 日過期（8 張於 2027-12-06，13 張於 2027-12-10）；愛德華王子島省病歷一行須於 2027-12-10 或之前再次讀取，否則刪去；產前服務第二階段日期仍待公佈；第 4 步的醫生審閱仍須由真人完成；仍沒有香港官方的 24 小時護士熱線；Space 同步等待共用的 Dawn 帳戶層；待努納武特公佈修訂後的 Medical Travel Policy，須以其重新核對努納武特一行。

第 14 步（2026-12-24），真正改日再試被擋的網頁，以及努納武特的政策檢討。範圍直接取自第 13 步的跟進事項，因此沒有另作一輪 grilling。網頁於 2026-12-24 約 17:57 CST 以 curl 讀取（桌面瀏覽器 user agent）；PDF 以 pypdf 讀取。沒有繞過任何 bot wall、challenge 或 403。
- 與日子無關：首次嘗試兩星期後，同樣三個地方仍然被擋，因此繼續不列出。紐賓士域省（www1.gnb.ca/0217/SurgicalWaitTimes、BeInformed/02-e.aspx 及 Reports/Index-e.aspx：522）、愛德華王子島省（Health PEI 的輪候時間網頁："Quick security check"；services.princeedwardisland.ca：Radware captcha）、育空（yukon.ca 的兩個醫療旅程網頁及 open.yukon.ca：403 bot check）。`SP_JUR` 及未能讀取一行不變。
- 努納武特修訂政策：仍找不到。gov.nu.ca 網頁傳回 403，news.gov.nu.ca 傳回 502 或沒有回應；立法議會的提交文件清單沒有任何 2026 年 11 月 5 日之後的項目，亦沒有修訂政策。新發現：可以讀取立法議會的 Hansard。已搜尋 assembly.nu.ca/hansard 上以英文連結的 2026 年會議記錄，另加 3 月 16 日及 11 月 2 日（該處沒有英文連結，但可以讀取），範圍為 2026 年 3 月 16 日至 11 月 5 日。3 月 16 日，衞生廳長表示衞生廳 "is currently undertaking a comprehensive review of the Medical Travel Policy"；6 月 3 日被問及陪同人員時，答覆相同（20260603_Blues_English_0.pdf，未經編輯的謄本，第 22 頁，MD5 e4b252b6503e788c839e49f21e55fcde）。其後找不到關於該檢討的任何內容。努納武特一行現陳述 6 月 3 日的事實並引用該謄本；「讀不到更新版本」的提示保留。
- 兩個較舊的努納武特來源 hash 仍然相同（Medical Travel Clients，MD5 50c0c0ea596aebff19ba03097b79615a；What We Heard，MD5 a196d2dcee31917706864c414fd87abd）。該卡的 `checked` 日期維持 2026-12-10，因為只重新讀取了其努納武特來源。
- 努納武特病歷：仍沒有關於病歷的網頁。努納武特政府的 Request for Access to Information 表格（gov.nu.ca，2024 年 3 月 PDF）能夠載入，並涵蓋 "my own personal information"，但它是一般取用表格，沒有提及病歷，因此 `rcLast` 不變。
- 愛德華王子島省病歷一行：表格仍顯示 Radware captcha。須於 2027-12-10 或之前讀取，否則移除。
- 延續事項：與第 13 步相同；待努納武特公佈修訂後的 Medical Travel Policy，須以其重新核對努納武特一行。
- 下次重新核對所用的 script：`python3 scripts/recheck-walled.py --since <yyyymmdd>`（被擋的網頁、所引用努納武特檔案的 MD5、提交文件、新的 Hansard；需要 pypdf）及 `PLAYWRIGHT=<playwright module> node scripts/e2e.cjs <base-url> <step> <yyyy-mm-dd>`（375px 及 1280px，EN 及繁中）。
