# 天下立志傳 v7 開發契約

本資料夾是全新、乾淨的 v7。上層 v6 的所有檔案一律不動，舊網址照樣可玩。

## 方向
- 網頁版（HTML／JS），不用 Godot。
- 玩法骨架採「太閤立志傳」5 式；劇本先做戰國篇，之後再開三劇本選一開始。
- 第一版不放戰鬥。三條出路結局：修行→劍聖、經商→豪商、結緣仕官→城主。

## 工作規則
1. 分階段開發。每個階段完成就停下，等 kevin 試玩點頭，才進下一階段。
2. 一次只加一個系統或一種素材。
3. 不自行增加計畫外的系統。
4. 素材直接引用 `../assets` 既有檔案，不複製大檔。
5. 資料放 `v7/data/`；存檔用 localStorage（鍵名以 `tx7_` 開頭）。
6. 回報用白話、先講結論。

## 結構
- `index.html`：進入點
- `css/`：樣式
- `js/`：程式
- `data/`：資料（JSON）

## 版本
- v7.0（階段 1）：骨架與契約，標題畫面與空白主畫面。
- v7.1（階段 2）：戰國素材清單 `data/asset_manifest.json`，主畫面「素材檢視」開發用頁面。
- v7.2（階段 3～4，Gemini 代做 CMD-230 第1～6批）：`play.html` 尾張風雲試玩（按月推進、修行／經商／結緣、10 則事件、三結局、存檔鍵 `tx7_save_v1`）；資料 `data/characters.json` 等 6 檔＋ CMD-218 `v7_sengoku_people.json`、`v7_equipment.json`；模組 `v7_attack.js`（含 `attack_manifest.json`）、`v7_data_importer.js`、`v7_master_training.js`、`v7_rank_promotion.js` 已載入但尚未接進畫面。
- v7.3（CMD-230 第7～10批＋art 修正）：play.html 新增「更多系統」面板（`js/v7_ui_systems.js`）：拜師、仕官晉升、店舖（特產買賣＋武具店）、結緣結婚、茶會、武道大會（播攻擊動作）、人物名鑑（人物匯入＋看招式）；立繪用 `data/art_map.json`（95 人），攻擊動作優先播 repo `assets/art2/anim/*_atk.webp` 序列圖，沒有就用 CSS 後仰前衝。核心 `runSystem(fn, months)` 讓模組改動狀態並推進月份；成長改為越高越難漲（係數 0.6），專心一條路約 20～32 個月達結局，能力不會滿。
- v7.4（kevin 12/20 指示，遊戲Claude 接手）：新增 `js/v7_abilities.js`。六維能力（統御、武力、智力、政治、外交、魅力）有天生值與現值，天生高者成長較快、越高越難漲；技藝 10 項（含弓術、馬術、砲術）有天生資質 A／B／C 與 Lv0～5，一般人上限 Lv4（熟練 89），閉關領悟「特殊技」後可到 Lv5；play.html 新增「能力與技藝」面板（專修、領悟）。資料寫在存檔 `abil/born/apt/sp`，舊存檔自動補。
- v7.5（階段 5）：新增 `js/v7_grid.js`，play.html「迷你格子戰（3 對 3）」：主角＋好感最高 2 位名將對 3 名山賊、一種地形（草原＋岩石）、移動／普攻／招牌技（用名將自己的招牌技名，主角領悟劍術特殊技後為「無影一閃」，招牌技特寫呼叫 V7Attack）、站立呼吸／走動／前衝／受擊閃紅等程式動畫；勝利得貫高、名望、武力、統御並推進 1 個月，敗北損失貫高。
- v7.6（CMD-230 第11～12批＋CMD-225/226）：「更多系統」加「裝備」（穿脫、一鍵最強、對人／對妖戰力）與「妖魔城」（狐火城等 3 關，主角＋好感最高 2 人，重播前幾招）。Gemini 攻擊影片 21 支轉 480p 放 `assets/art2/atkv/<id>.mp4`、三姿勢圖 7 人轉 webp 放 `assets/art2/atk/<id>_1..3.webp`，`data/attack_manifest.json` 已對上；武道大會、妖魔城、名鑑「看招式」先播影片，其次三姿勢，再其次 repo 序列圖，最後 CSS。
- v7.7（kevin 12/20「迷你遊戲取消，學習技能主要看原人物資值（相關）＋隨機值」）：`v7_abilities.js` 技藝資質不再隨機抽 A／B／C，改由相關天生能力算出（劍術看武力、兵法看統御與智力、交涉看外交與魅力…），所有技藝成長（修行、專修、拜師、茶會等）＝基本量×資質×運氣（0.7～1.3），日誌與訊息寫出資質與運氣倍率。v6 同步：新增 `js/taiko_nomini.js`，生活／修行卡牌活動改為直接結算（相關屬性＋運氣）。
- v7.8：格子戰加入妖魔城三關（狐火城→鬼哭砦→蝕月天守）可互動攻城，沿用 V7Equipment 裝備加成與 flags.clearedCastles，勝利掉落對妖裝備。
- v7.9（CMD-233 第1批、CMD-226 第8批）：20 位沒有立繪的人物暫用公有領域古畫／浮世繪（歌川國芳《太平記英勇傳》、室町～江戶肖像畫），檔案 `assets/art2/temp/<id>.webp`，對照與署名資料 `data/temp_art.json`（ui 只在 art_map 沒有時才用，名鑑標「暫用古畫」）；新增 `credits.html` 署名頁。Gemini 交的 32 張中剔除 12 張：作者欄不清（04、15、17）、重複（05）、畫面血腥（12、14）、只有落款沒有人物（28）、太暗看不清（18）、妖怪 4 張（29～32）先不用。加藤清正、福島正則、淺井長政攻擊影片放上（atkv 共 24 位）。
- v7.10（CMD-235）：新增 `js/v7_grid2.js`「格子戰 v2」：10×8 回合制戰棋、隊友數依身分與統御、敵人 1～2 倍、速度排行動順序、先移動再行動、地形（林／水／高地）、背擊側擊加成、敵方 AI 集火包圈；武器決定普攻與招式（太閣5 式招式卡，高亮射程與範圍，斬突射術打相剋），資料讀 `data/v7_weapon_types.json`／`v7_weapon_skills.json`（CMD-234），缺檔用內建原創招式；山賊、武道大會、妖魔城三關共用。
- v7.11（CMD-234 接入）：`data/v7_weapon_types.json`（24 種）＋`v7_weapon_skills.json`（120 招）放進 repo，格子戰 v2 改吃這兩檔（含治療、增益攻防移動、降速、定身、解除異常、回氣、對妖倍率、背擊加成等效果）；氣量上調為 56～60、每回合回 6。
- v7.11.1（素材，CMD-233 第2批、CMD-226 第9～12批）：再 9 位補上暫用立繪（共 29 位）：公有領域浮世繪 6 張（柿崎景家、出雲阿國、寧寧、朝倉義景、十河一存、豐臣秀次局部），濃姬、阿市、片倉景綱用自家攻擊影片首格；名鑑標示改「暫用立繪」。第2批 32 張中其餘剔除：多數是已有立繪的名將或三國人物、兩張書封、一張刻版太暗、妖怪、切腹圖、作者欄不清（46）。濃姬、阿市、服部半藏、雜賀孫市、今川義元、大谷吉繼、片倉景綱攻擊影片放上（atkv 共 31 位）。燈守 5 人不在 v7 名單，先不放。
- v7.12（CMD-238／CMD-237）：新增 `js/v7_siege.js`「攻城戰」：侍大將以上領軍（3／4／5 部隊），每部隊＝一位武將＋兵種（足輕、槍、騎、弓、鐵砲）＋可選攻城兵器（6 種）；每回合全部隊下指令（移動、攻擊／攻城、計略、單挑、待命）後同時結算；10 張地圖（`data/v7_siege_maps.json`）、16 種計略（`v7_siege_tactics.json`，成功率＝智力差×權重×運氣 0.7～1.3）、城門／城牆／箭櫓耐久與箭櫓射擊、佔領本丸勝、守 30 回合勝；每 3 個月出一次軍議任務（獎勵 ×1.5）；單挑呼叫格子戰 v2 的 1 對 1（`V7Grid2.startDuel`）；妖魔城仍只能格子戰。
- v7.12.1（素材，CMD-233 第3批）：再 24 位補上暫用立繪，暫用立繪共 53 位；v7 戰國 150 人只剩三浦按針、鶴姬沒有圖。第3批 26 張剔除 2 張：75（十九世紀照片、作者不詳的 CC BY-SA）、82（多人群像）。78、79 對調（光頭老者配安國寺惠瓊、武者配北條氏政）。CC BY 圖（彌助、細川伽羅奢）署名頁照列授權。燈守 8 人攻擊組（CMD-225/226 第11～14批）：燈守主角目前不在 v7 可玩名單，先收存不放。
- v7.13（CMD-239 第 1 項）：新增 `js/v7_town.js`「城下町」畫面，主畫面改成場景（舊介面可按「舊介面」切回）：橫向捲動街景（`assets/art2/town/town_day|night.webp`，CMD-223 B13，鏡像拼接；11～2 月夜、其他月晝）、點地面主角走過去（重用 v6 點擊走動做法）、9 間店舖招牌（酒場、道場、學問所、茶室、鍛冶屋、商家、醫館、寺社、城）點了走到門口進室內（室內背景＋掌櫃立繪＋功能；原「更多系統」各面板、行動、格子戰、攻城戰搬進對應店舖）、6 位路人走動可點對話、月份切換字卡；手機直立可玩。大地圖與對話演出為第 2、3 項。
- v7.14（CMD-239 第 2 項）：新增 `js/v7_map.js`＋`data/v7_worldmap.json`「大地圖」：程式繪製的尾張・東海地圖（隨季節換色，之後可換 CMD-240 的 `assets/art2/town/worldmap.webp`＋座標），5 個據點、3 座妖魔城（紫圈，通關打勾）、10 個攻城目標（紅旗，侍大將以上）、主角旗幟會沿路移動；點據點顯示「前往（約 N 天）」，累計滿 30 天自動進下個月並出季節字卡；點妖魔城進寺社格子戰、點紅旗進城的攻城戰（`V7Siege.preset`）。
- v7.15（CMD-239 第 3 項）：新增 `js/v7_dialogue.js`「對話演出」：事件改成全螢幕場景（背景依事件地點或主題），左主角、右事件人物立繪（取自該事件選項的好感對象），說話者亮、其他人暗，下方對話框逐字顯示（點字可跳過），選項按鈕；選擇後主角複述、再由人物回應結果；舊事件面板隱藏。CMD-239 三項全部完成。
- v7.16（CMD-240 美術＋kevin 12/20「之前地圖還比較完整」）：大地圖 `js/v7_map.js` 改寫：底圖換成 Gemini B 戰國大地圖全圖（`assets/art2/town/worldmap_full.webp`，2048×1536，viewBox 用原圖像素）；搬入 v6 的 37 國資料（地方、本城／支城、地形、特產、勢力顏色）與街道路網（含路名）到 `data/v7_kuni.json`（位置依史實居城經緯度、以 Gemini 13 個據點校正）；八道地方名、遊蕩妖魔（點了進格子戰）、滾輪／雙指縮放與拖曳、＋－／尾張／近畿／天下按鈕；點國看資訊，可沿街道最短路遠行（天數＝道路難度，`flags.kuni` 記目前所在國），放大到尾張才顯示 5 據點。城下町 `js/v7_town.js`：換成 3840×1080 晝夜長街景（`town_day_long|night_long.webp`，9 間店門位照 Gemini 的 x 座標）、主角與路人改用走路小人（`assets/art2/town/sprites/*.webp`，5 格動畫，路人依身分配農民、商人、武士、僧人、巫女、浪人、工匠、孩童）、四時段（朝／晝／黃昏／夜，依月份）、季節飄落（櫻、楓、雪、螢火）、遠行到他國時顯示「某國・某城 城下」。
- v7.16 素材（同一次推送）：CMD-225/226 第16～19批 v7 戰國兵種 8 種（長槍、鐵砲、弓、騎馬、浪人、忍眾、僧兵、大筒）攻擊影片放進 `assets/art2/atkv/troop_*.mp4`，影片首格當兵種立繪 `assets/art2/troop/troop_*.webp`，對照表 `data/troop_art.json`（key＝攻城兵種名，供攻城、格子戰之後接用）；淀殿、寧寧攻擊影片放上，暫用立繪改成影片首格（atkv 共 41 位）。v6：CMD-223 B20～B21 三國立繪 20 張放進 `assets/art2/p/`、manifest.art 與 `js/taiko_art2.js` 的 A2_NAME（廖化、馬謖、蔣琬、費禕、張翼、周倉、孫堅、周泰、凌統、魯肅、程普、韓當、徐盛、丁奉、大喬、小喬、張昭、諸葛瑾、陸抗、蔣欽），index.html 快取號 6970。
- v7.17（v6 地圖剩下三項＋兵種圖）：`js/v7_map.js` 加上 (1) 領地事件：攻下的國存在 `flags.conq`、農業／商業／治安存在 `flags.dom`，每月收年貢（(農+商)×10 貫）並抽最多 2 件 v6 式領地事件（豐收祭、一揆、行商隊、時疫…，改成貫與名望），做法是包住 `V7Core.prototype._advanceMonth`；(2) 攻下改勢力：`v7_siege.js` 的 finish() 發 `v7siege` 事件，攻方獲勝就把 `v7_worldmap.json` 的 `siegeKuni` 對應國改成主角領地（金色、★），該攻城紅旗不再出現；(3) 搭船到中原：`v7_kuni.json` 加入中原 26 國（land=cn，程式繪製的中原地圖，黃河長江、州名），遣明航路（筑前↔吳）⛵，遠行路線經過海路時收船費（難度×30 貫），右上按鈕切日本／中原。兵種圖：攻城部隊格右下角顯示兵種小圖（足輕、槍、騎、弓、鐵砲），格子戰的山賊改用浪人、忍眾兵種立繪。
- v7.18（指揮Claude 接手，2026-12-22）：CMD-225/226 第20～31批的 34 位戰國人物攻擊影片放進 `assets/art2/atkv/sg_*.mp4`（細川伽羅奢、立花誾千代、井伊直虎、小松姬、出雲阿國、甲斐姬、三浦按針、彌助、齋藤道三、松永久秀、立花道雪、上杉景勝、宮本武藏、武田勝賴、佐佐木小次郎、本願寺顯如、阿江、風魔小太郎、島津義久、小早川隆景、吉川元春、北條早雲、大友宗麟、龍造寺隆信、森蘭丸、山中鹿介、阿松、鶴姬、千利休、真田信之、山本勘助、榊原康政、柳生宗嚴、望月千代女），魔王級大妖九尾妖狐王、赤炎酒吞王當狐火城、鬼哭砦城主影片（`yokai_fox_boss`、`yokai_oni_boss`）；attack_manifest 共 77 筆。`js/v7_grid2.js` 新增出招特寫：有影片的隊友或妖魔城主用招式（非普攻）時，在棋盤上播約 1.9 秒（點一下跳過，自動快轉時不播）；城主用 `Arena.castles[*].vkey`。三國 32 位攻擊影片與攻擊三姿勢圖先不放（v7 沒有三國人物、播放以影片為主）。
- v6.97（同日）：CMD-223 B22～B28 三國缺立繪 49 張放進 `assets/art2/p/`、manifest.art（v696）與 `js/taiko_art2.js` A2_NAME，index.html 快取號 6980、manifest 讀取 ?v=718。另 13 張（呂玲綺、王允、蔡瑁、黃祖、張任、糜竺、孫乾、夏侯霸、孫峻、蔡邕、鮑三娘、楊修 v6 無此人物；張角已有立繪）先不放。
- v7.19（同日）：CMD-223 B33～B36 城下町居民立繪 40 張放進 `assets/art2/town/folk/*.webp`（320×480）。`js/v7_town.js` 的路人改成每次進城從 40 位居民（農夫、茶屋老闆娘、巫女、浪人、鐵匠、琵琶法師、卜者、公家…）隨機挑 6 位，各配合適的走路小人與一句原創台詞；點路人時對話泡泡左側顯示該居民立繪。人物胸像 40 張（B29～B32）先收下未接：v7 對話已用全身立繪，v6 三國人物也都有立繪，等有頭像欄位再用。
- v7.20（kevin 12/22「好，加三國」）：三國人物 150 位加進 `data/characters.json`（id `sk_001`～`sk_150`，`world:'三國'`，`v6id` 對回 v6 的 TK_PEOPLE／tk_people_ext），`初始據點` 用 v6 常駐地（就是 v7.17 中原 26 國的國名）。六維、技藝熟練是依 v6 的 pow／wis／所長換算的暫定值（標 `暫定:true`），`招牌技` 先空著，等 CMD-241（Gemini B）交正式資料後覆蓋。立繪：91 位接 v6 現有立繪（含 v6.97 新的 49 張）寫進 `art_map.json`，其中 10 位用攻擊影片首格（`assets/art2/sk/`）；59 位沒圖（CMD-241 第 2 部分補）。攻擊影片：CMD-226 三國 32 位轉成 `assets/art2/atkv/sk_*.mp4`，attack_manifest 共 109 筆；另 59 位有立繪無影片（CMD-242，Gemini A）。世界分流：`sameWorld(c)`——人在中原（`V7Map.kuni().land==='cn'`）時，城下町路人、格子戰補位隊友與敵將、攻城補位與敵將只用三國人物，在日本時只用戰國人物；城下町會優先挑常駐在這一國的人。點城下町的名人路人會「結識」（好感 5，之後可在結緣選單拜訪）。人物名鑑三國人物前加【三國】。`v7_data_importer.js` 保留 `world` 欄位。三國攻擊三姿勢圖仍未接（影片優先）。
- v7.21（CMD-241 第1部分，Gemini B）：三國 150 位的六維、技藝熟練、招牌技、初始據點換成 Gemini B 交的 `v7_sanguo_people.json`，另加 `勢力`（魏／蜀／吳／群雄／漢／黃巾／南蠻）、`性別`、`武器`（v7_weapon_types 的 id）、`台詞`，tag 改成「三國/勢力/所長」，拿掉 `暫定`。抽檢：150 筆 id 與名字全對、據點都在中原 26 國內、武器 id 都存在、17 項技藝鍵名齊全。`v7_grid2.js` 的 allyWeapon 先用人物自帶的 `武器`；城下町名人路人說自己的 `台詞`。CMD-241 第2部分立繪（魏國第1批 10 張）先不上，等累積多一點。
- v7.22（CMD-241 第2部分＋CMD-242，2026-12-23）：CMD-241 第2部分 59 張三國立繪（含魏國第1批 10 張）轉成 `assets/art2/sk/sk_*.webp`（512×768）寫進 `art_map.json`，三國 150 位全部有立繪。CMD-242 已交 68 支攻擊影片轉成 `assets/art2/atkv/sk_*.mp4`（56 位舊立繪＋曹丕、張郃、龐德等 12 位新立繪），attack_manifest 共 177 筆，三國有影片 100 位；其餘 50 位等 CMD-242 後續批次。
- v7.23（CMD-243，2026-12-23）：中原城下町長街景晝夜 2 張（ART_965/966，3840×1080，門位與日本版相同）存成 `assets/art2/town/town_day_long_cn.webp`、`town_night_long_cn.webp`；`v7_town.js` 人在中原（kuni land==='cn'）時改用 _cn 街景，招牌改漢代店名（酒肆、武館、書院、茶樓、鐵匠鋪、商號、藥鋪、道觀、郡府）。店內背景與店主仍用日本版。
- v7.24（kevin 12/23「太閤5DX 完整帶入」第一步：個人戰）：格子戰 v2（`js/v7_grid2.js`）貼近原作個人戰規則：新增「逃亡」＝平手（無損失無獎勵，單挑也適用）、玩家回合顯示勝利條件（擊倒全部敵人／主角倒下敗北／逃亡平手）、秘技量表式加氣（出手 +2、受擊 +3，原有回合 +6 不變）。差距表見專案檔案夾 game-sync/v7/taiko5dx_gap.md。
- v7.25（太閤5DX 主軸：評定與主命）：新增 `js/v7_hyojo.js`。仕官後每逢奇數月開評定，主君下達一件主命（籌軍資、鍛鍊武藝、揚名、結交人脈、討妖、攻城，依身分解鎖），限 2 個月內完成，完成得功勳、逾期扣功勳與主君好感；評定席可提案（智力＋政治決定採納率，採納加功勳）。城（評定間）新增「評定・主命」面板，功勳接到原有身分晉升。
- v7.26（CMD-242 收尾＋中原修正，2026-12-24）：CMD-242 第24～39批 47 支攻擊影片轉成 `assets/art2/atkv/sk_*.mp4`，attack_manifest 共 224 筆，三國 147/150 位有影片（缺 sk_136 管亥、sk_137 裴元紹、sk_138 張燕，這三位仍用兵種通用圖）。中原 26 國勢力改成新增的魏（曹操）、蜀（劉備）、吳（孫權）三家（`v7_kuni.json` fac 6～8，顏色沿用原本地圖色），不再顯示汐見海商眾等日本勢力。`v7_core.js` `_checkEventTrigger`：人在中原時只觸發標 `land:'cn'` 的事件（目前沒有），尾張事件等回日本再觸發。`v7_town.js`：人在中原進店時改用既有 `bg_*_cn`／`keeper_*_cn` 與中原店主台詞。路上町民仍是日本版（待 CMD-244）。
- v7.27（中原名單修正，2026-12-24）：`v7_core.js` 末尾新增 `window.V7World`（`inCn()`、`same(id|人物)`、`filterIds(ids)`；三國人物 id 一律 sk_ 開頭）。人在中原時只列三國人物、在日本只列戰國人物的名單：城下町酒肆／茶樓的結緣拜訪（`v7_town.js`，沒有對象時顯示提示）、舊介面「結緣拜訪對象」（`play.html`）、更多系統的茶會賓客與妖魔城同行（`v7_ui_systems.js`）、格子戰 v2 好感同行（`v7_grid2.js`）、迷你格子戰同行（`v7_grid.js`）。`performAction('act_bond')` 也擋下跨世界的對象。拜師名單未動（等 kevin 決定）；人物好感度總表與名鑑仍列全部。
- v7.28（太閤5DX 主軸：外交與勢力戰報）：新增 `js/v7_diplomacy.js`＋城的「外交・戰報」面板。各勢力有關係值（初始依 v7_kuni.json 的 dip）、可贈禮（100 貫）、提議同盟（足輕大將以上、關係≥30、聘禮 200 貫）、解盟；每月關係向初始值回歸，相鄰勢力可能開戰、依領國數決勝、輸家丟一國（最後一國不易手），結果寫進戰報；大地圖勢力顏色改讀 `flags.facOv`（`v7_map.js` owner()）。出兵理由：以攻方攻下敵城時，攻盟友＝背盟（關係 −60、名望 −8、惡名 +10），對方沒惹你＝無故出兵（惡名 +5、名望 −3），對方敵對＝有理由、無懲罰。
- v7.29（太閤5DX 主軸：野戰）：`data/v7_siege_maps.json` 新增 4 張野戰圖（尾張野原、木曾川渡河、桶狹間山道、關原高地；`field:true`、`castleType:"野戰"`、無門無櫓無本丸，12×10，20 回合）；`js/v7_siege.js` 野戰規則：雙方都朝最近敵軍推進，殲滅對方全部部隊即勝，撐過回合數則守方勝；結算文字與面板提示改成野戰版。軍團編制沿用攻城戰（侍大將 3、部將 4、家老以上 5 部隊，≈原作軍團長＋備隊大將）。
- v7.30（太閤5DX 主軸：職業路線）：`js/v7_hyojo.js` 加入商人（行商→店主→町年寄→豪商→大商人）、忍者（下忍→中忍→上忍→忍組頭→忍之頭領）、海賊（水手→船頭→海賊大將→海賊頭目→海賊王）三條生涯路線：酒場「生涯路線」加入（商人入會金 100 貫、需商才 20；忍者需武藝 20；海賊需武藝 20 或 300 貫），月收入＝階級×基數，奇數月各自的定期會議（寄合／密會／船議）下達主命，功勳達標自動晉升，最高階功勳 1400 觸發路線結局（商都之主／影之頭領／海上之王）。已仕官者不能再選。
- v7.31（信長之野望系玩法：領地內政與防衛）：新增 `js/v7_naisei.js` 與城的「領地內政」面板。攻下的國可下內政指令（開墾 150、振興商業 150、安民 80、徵兵 100、築城 300，不佔月份），每國有兵力（初始 300）與城防等級；每月約 12% 機率有不友好（關係<20、非同盟）的勢力來攻，比較防衛力（兵力＋城防×150＋治安×2）與敵軍戰力，擋住得名望 +2，守不住該國易主、名望 −3。
- v7.32（太閤5DX 主軸：合戰特技卡）：`js/v7_siege.js` 每場合戰（攻城、野戰）發我方 3 張特技卡（破門［只限攻城攻方］、潰走、鼓舞、火矢、伏兵），每張限用一次、每回合最多一張，在下令階段按卡片使用；面板顯示在指令欄下方。
- v7.33（太閤5DX 主軸：日曆式時間推進）：新增 `js/v7_calendar.js`。城下町 HUD 旁顯示「N月D日（上中下旬）」，奇數月 1～5 日標「評定日」；按鈕「過一日」「過一旬」推進日數（和大地圖旅行共用 `flags.travelDays`，滿 30 日自動進下個月並觸發當月評定、年貢、勢力戰報等）。
- v7.34（信長之野望／三國志10 重疊玩法：家臣登用與任命、兵種相剋）：新增 `js/v7_retainers.js` 與城的「家臣」面板。每月刷新 10 位在野武將名簿（在中原時為三國人物），花登用費（依六維，約 120～250 貫）登用，成功率看魅力、名望、好感、身分；家臣上限＝身分÷2×2＋領國數×2；每人每月俸祿 20 貫，付不出忠誠 −6，忠誠 <20 可能叛離；可賞賜（100 貫，忠誠 +15）、放逐；可任命為領國城主：每月依政治加農業、魅力加商業、統御加兵力、武力加城防，並把「統御×3＋武力」加到該國防衛力。兵種相剋：槍足輕＞騎馬＞弓／鐵砲＞槍／足輕（原有），新增足輕、槍足輕近身打弓／鐵砲 ×1.15。
- v7.35（降鬼一族：降鬼七家）：外交面板加上降鬼七家家紋（`assets/art2/crest/*.webp`，v6 同款 Gemini 圖）、家主、性格與家訓。
- v7.36（三國志10：舌戰）：新增 `js/v7_debate.js` 與茶室「舌戰」面板。選對手（8 位，在中原時為三國人物）與賭注（無／100／300 貫），3 回合各選理／情／利（理勝利、利勝情、情勝理），贏得氣勢差依雙方（智力＋外交）差距；對手偏好依其智力、魅力、政治，且有一半機率沿用上回合的主張。勝：賭注、名望 +2、好感 +8、智力 +1（有身分另加功勳 15）；敗：損失賭注、名望 −1。
- v7.37（降鬼一族系玩法＋兵糧＋中原身分）：新增 `v7_onigari.js`（世代交替傳承、交神、迷宮探索、限時討伐令；規則與文字皆自寫）；內政加兵糧（月產耗、買糧、斷糧兵力-10%）；中原領國顯示中原官名（兵卒/伍長/校尉/太守…）。
- v7.38（妖怪收服＋海戰）：新增 `v7_yokai_sea.js`；寺社「妖怪收服」8 種式神（供品收服、餵養升級、月入加成）；商家「船塢・海戰」造船、三級海賊、砲擊/接舷/迴避三角戰。自寫規則與文字。
- v7.39（三國志10：武將人際關係＋名將單挑）：新增 `v7_bonds.js`；家臣兩兩親愛/中立/厭惡關係表（每月影響忠誠）、結義（義兄弟忠誠≥90 不離去）；道場「名將單挑」每月 5 位名將，勝利名望+2/武力+1，可免費延攬。單挑本體沿用 v7_grid2 的 1 對 1 與攻城戰單挑。
- v7.40（主軸重做）：新增 `v7_world.js`（共用領國／勢力資料 `V7Kuni`、史實 28 家大名劇本 `flags.scen='sengoku'`、`garrison` 守將、`affil` 主家、`V7Hero` 主角名與立繪）與 `v7_axis.js`（選主角 300 人＋自創 8 職、以大名／家臣／浪人開局、評定全螢幕演出、主命三選一與 10 種主命、投效任一家、請辭、自立、隱退、年齡壽終）。計時改 `V7Core.advanceDays(日)`，一次活動 10 日；達成出路記為 `flags.feats`，不再強制結束。`runSystem(fn, 1)`＝10 日，不是 1 個月。攻下的國依身分歸主家或自己（`V7Axis.spoils`）。單挑面板不在畫面上時自動用覆蓋層顯示（修正攻城單挑卡死）。
- v7.41（大地圖）：新增 `v7_roads.js`（`flags.arm` 行軍與圍城、助攻助守、10 種路上遭遇、跨國行商 `flags.cargo`、大勢力內亂復國）。勢力戰爭改由行軍決定，`v7_diplomacy.js` 的瞬間易主與 `v7_naisei.js` 的每月來襲（會跨海、會由不相鄰勢力攻來）已移除；領地的兵力、城防、治安改用 `V7Naisei.power` 決定守城勝算。大地圖有勢力版圖（沃羅諾伊＋`assets/art2/town/worldmap_land.webp` 陸地遮罩），遠行改成逐日前進、可中途停下；妖魔移到街道中段，不再擋住城。守城戰的敵將取自來犯勢力（`V7Siege.preset` 第 4 參數 foe）。
- v7.42（合戰依原作規則重做）：`v7_campaign.js`（軍議編成、兵與糧的來源、偵察、策反、計策、兵臨城下、俘虜與論功；狀態 `flags.camp`，可存檔接續）＋`v7_war.js`（`V7War.battle` 野戰與攻城引擎，`auto:1` 可無畫面自動對打測平衡）。規則對照清單在 `docs/taiko5_check.md`，改規則要一起改清單。大地圖出兵、守城都走 `V7Campaign.open(國, 'atk'|'def', 來犯勢力, 軍隊id)`，結束時照舊發 `v7siege` 事件。`v7_siege.js` 降為「合戰演習」。被斬首的人記在 `flags.dead`，由 `V7Kuni.syncDead` 移出名冊。停戰記在 `flags.truce[勢力]`（到期的年×12＋月）。
- v7.43（個人戰依原作規則重做）：`v7_duel.js`（`V7Duel.fight({units,title,scene,flee,auto,weapons})`，`auto:true` 無畫面對打測平衡）；秘技卡表 `K`、武器表 `C` 都在檔頭。`v7_grid2.js` 只剩編隊（`toDuel`）、面板、獎懲；單挑、山賊、武道大會（三場淘汰）、妖魔城都走這裡，對外仍是 `V7Grid2.startDuel`。舊格子戰引擎已移除。
- v7.44（主軸與日常依原作說明書補齊）：`v7_life.js`（體力 `flags.vit`、生病 `flags.sick`、工作 `flags.job`、賭場、自宅 `flags.house`、流派與印可 `flags.ryu／inka`、忍里、名所冥想、朝廷 `flags.court／rinji`、御用商人 `flags.goyo`、各職業天下一）。主角秘技改成逐張學會，記在 `flags.cards`（`V7Life.cards(s)` 取用，舊存檔第一次讀時依技能等級補發）。忍術是獨立技能。`V7Grid2.brawl`＝打一群雜兵、`V7Grid2.tourney`＝連戰。評定改 1～5 日，6～10 日算遲到。身分功勳門檻照說明書。
- v7.45（合戰補齊）：特技卡搬到 `v7_warcards.js`（77 張，`V7WarCards(H)`；新卡加在那裡，名將獨門用 `who`）。`V7War.battle` 新選項：`ter:'海'`＝水上野戰（兵種關船／安宅船／鐵甲船）、`own:1`＝玩家只操作自己那隊、隊伍可帶 `n`（名）與 `ab`（能力）自訂雜兵將領。軍馬鐵砲庫存 `flags.arms`（`V7Campaign.arms/ARM`）。`V7Campaign.arena(標題)` 借全螢幕戰場、`V7Campaign.serve` 從軍助守。海戰（`v7_yokai_sea.js`）改用真的戰鬥。
- v7.46（群雄割據）：`v7_guild.js`（`flags.gd`：忍里 12、海域 16、商圈 15，中國另有一套；眾的名單在 `GR`、商圈在 `ZONE`）。出擊用 `V7War.battle`（忍里＝攻城、海域＝水上野戰，隨隊時 `own:1`）。路線第四、五級門檻改 4500／10000，第四級另看 `V7Guild.canTop`。達成改由 `tk_sato／tk_sea／tk_zone` 記功名，舊的 `end_path_*` 不再發。謀叛在 `v7_axis.js` 的 `plot`。
- v7.47（大地圖自由走）：`v7_land.js`（`flags.pos`＝人在野外的座標，null＝在城；`flags.sights` 名所紀錄、`flags.subs` 支城占領、`flags.herb／iron／med` 採集物）。地圖點編號 `sp:s|z|n|p:國` ＝支城／名所／忍里／海賊砦。支城戰＝`V7Campaign.open(...,sub)`，拿下後本城守軍 ×0.75 且無援軍。`C.rest`＝行軍途中遭遇戰後剩下的守軍。
- v7.48（領國經營）：`v7_nobu.js`（`flags.nb`：`c[國]` 郡 `d`／設施 `f`／上位集落 `up`，`pol` 政策、`task` 進行中工事與計略、`prop` 具申、`iss` 領內問題、`env／cr` 取次與信用、`vas` 臣從、`weak` 敵城弱化、`corps` 軍團、`goal` 目標）。家臣加 `mer／rk／dk`。兵力上限改用 `V7Nobu.cap(s,k)`，防衛力由 `V7Naisei.power` 統一加總；出征前 `V7Nobu.campaign` 套用弱化，野戰獲勝呼叫 `V7Nobu.ifu`（威風）。同盟一律有期限 `nb.at`。對照表 `docs/nobunaga_check.md`。
- v7.49（降鬼一族模式）：`v7_clan.js`（`flags.clan` 自有月曆 `t`，不動主遊戲時間；族人、交神、壽命、職業 `JOB`、奧義 `ART`、術 `SP`、神明 `GOD`）與 `v7_clanwar.js`（迷宮 `LOC`、回合戰、選考試合、大王）。入口在寺社。模擬用 `V7ClanWar._dbg.fast(true)`；自動遊玩約 8～14 年解咒。
- v7.50（三國志10 第一批）：`v7_sanduel.js`（`V7SanDuel.duel／debate` 全螢幕單挑與舌戰，`_dbg.fast(true)` 可自動模擬）、`v7_san.js`（`flags.san`：`xp` 經驗、`sk` 特技、`q` 依賴、`dm` 單挑方式）。`V7Grid2.startDuel` 在三國線預設改走三招對決；`V7San.warCards()` 把特技接到合戰卡。舊的 `v7_debate.js` 已無入口。
- v7.51（三國志10 第二批）：`v7_sancamp.js`（`V7SanCamp`：戰役 `flags.cw`，可存檔接續，`_dbg.fast(true)` 可自動模擬；三國名場面 `SC`，進度在 `flags.san.sc`）。兩者都掛在 `san-card` 的分頁。戰役攻下的城一律發 `v7siege` 事件結算。
- v7.52：`v7_house.js`（`V7House`，狀態 `flags.hs`）＝主君壽命與繼位＋直談、相性、主義、家寶、婚配、役職、14 項新政策。透過 `V7Nobu._x` 擴充領國經營的分頁／指令／政策；`V7Kuni.lordOf` 會先讀 `flags.hs.lord`，所以不要再寫死各家家主 id。
- v7.53：野戰要所與退路（`B.keys`／`B.back`）、運糧解圍（`V7Campaign.supply`，野戰選項 `cart:1`）、護衛戰（`V7Grid2.brawl` 的 `vip:1`）、第二特產（國號＋1000）與販路（`flags.routes`、`flags.rtry`）。
- v7.54：市街戰（`V7Campaign` 的 `fight(C,false,true)`，合戰選項 `town:1`，只在中國本城）；依賴增至 83 種。
- v7.55：每國第二座支城（地圖點型別 `u`，`flags.subs['國號u']`，`V7Land.subName(k,2)`），硝石 `flags.nit`、火藥 `flags.pow`。
- v7.56：`v7_guild.js` 據點攻防共用 `clash()`，敵襲存在 `flags.gd.hit`；忍者／海賊召集月在 `flags.callM`，判斷會議月一律用 `V7Hyojo.meetNow(s)`，不要再寫 `month % 2`。各模組 CSS 前綴與 style id 不可重複（`wr-` 只屬 v7_war，`zy-` 屬 v7_sancamp；撞名曾讓合戰畫面失去樣式）。
- v7.57：`v7_chron.js`（`V7Chron`，狀態 `flags.chr`）史實大事年表，三國年份 +1360 對應西元；軍團方針 `corps[].mode` 為 atk/join/dual/feint/guard/hold，會攻兵力記在 `camp.jc`。
- v7.58：`v7_clan.js` 新增造園 `clan.deco`、旅行、隱居 `m.ret`、結魂代碼（`codeOf`/`readCode`，匯入一律清洗名字並驗數值）；`v7_clanwar.js` 迷宮由樓層固定種子產生，已探明的格子存 `clan.maps`，`beat()` 每 1.1 秒讓妖物走一步。
- v7.59：町在 `v7_land.js`（點型別 `m`，`flags.mach`＝人在哪國的町，`V7Land.mach(s)`；`flags.mlv` 繁榮）。人在町裡時不開評定，`enter()` 會攔下城與自宅。1621 年末結局在 `v7_chron.js` 的 `era()`。
- v7.60：`v7_host.js` 都督 `flags.tt`、放浪軍 `flags.ban`、流亡勢力 `flags.wan`、積壓（`iss.m0`）。`V7Campaign` 的自帶兵由 `V7Host.men/out/back` 補進；`serve(k,role,f,foe,{men,mor})`。
- v7.61：`v7_clangear.js` 一族武具（`clan.box/seen/stk`、`m.eq`），戰鬥數值由 `V7ClanGear.stat(m)` 給 `ally()`；舊存檔的 `m.w/m.a` 階級在 `up()` 換成同階實物。
- v7.62：`v7_nobu.js` 的 `GUN` 每國 4～6 郡（`ca()` 自動替舊存檔補郡），`gunMap()` 領內圖，`kok`／`kokFight` 平定國眾；`V7War` 的備隊可用 `img` 指定頭像。
- v7.63：`v7_rtwar.js` 即時會戰。包在 `V7War.battle` 外層，野戰（非市街、海戰、運糧、auto）先問即時或回合；地形與部隊由 `V7War.ground(o)` 提供；`V7RtWar.sim(o)` 可無畫面模擬平衡。
- v7.64：`v7_rtwar.js` 加攻城（`Q.gates`、`siegeTick`、`thinkS`，12 秒算一日）與海戰；格子能不能走看 `cost(u,x,y)`。`V7War.ground` 支援城與海，`V7War.unit(o,m,team,i)` 建援軍備隊。市街、運糧仍走回合制。
- v7.65：`v7_life.js` 工作加 `treasure`、`merc`（用 `V7Campaign.serve`）。**對照表補齊某項時，要直接改原本那一列，不要只在文末附新表**；上次因此把已完成的項目誤報成缺少。
- v7.66：`v7_rtwar.js` 支援市街（`Q.town`，房舍 `h` 不能走，三處全佔即勝）與攻城議和 `parley()`（條件用 `V7War.TERM`，回傳 `soft/peace/terms` 同回合制）。`V7Guild.canTop` 改三座據點。運糧仍只有回合制。
- v7.67 戰鬥畫面重畫：新模組 `js/v7_look.js`（V7Look：戰場地形、樹、房舍、城牆天守、士兵小圖、騎馬、船，全部程式繪製，士兵取自 `assets/act`）。`v7_rtwar.js` 改全螢幕（手機畫布在上可左右捲、會自動跟隨交戰處），`v7_duel.js` 個人戰改用彩繪背景＋全身人物。數值與規則沒動。回合制合戰共用同一張地形。建築去背圖在 `assets/wm2/`。
- v7.68 大地圖重畫：底圖 `assets/wm3/`（{jp,cn}.webp 全圖、`_xy.webp` 放大圖磚、`_land.webp` 陸地遮罩，V7Land.land 與版圖都用它），街道座標 `data/v7_paths.json`（`V7Map.along(a,b,t)` 取路上的點），城町小圖 `assets/wm2/`，圖示由 `V7Land.icons` 提供。大地圖用 `body.mp-full` 讓 #scene-card 全螢幕。豐後等貼海的城座標往陸上移。重做底圖的程式在專案檔案 `game-sync/v7/map_tools/`；移動國的座標後要重跑 roads.py。
- v7.69 城下町、設施、自宅改全螢幕：場景模式一律帶 `body.mp-full`，設施內是 `#sc-view.in-fac`（左邊人物、右邊內容；手機上下排）。存檔、讀檔、重新開局、舊介面、回標題收進右上「選單」。
- v7.70 回合制合戰（`v7_war.js`）改全螢幕、跟即時合戰同一套畫法：HTML 只剩格子與城門牌（可點），部隊、名牌、傷害數字、特技橫幅都畫在 `#wr-cv`，由 `loop()` 每格重畫，`draw()` 重建 HTML 後動畫會接著走（位置存在 `u.gx/gy/dx/dy`，動作存在 `u.act/pop`、`B.cut`）。攻城底圖 `V7Look.keep(rings,gates)`，荷馱隊 `V7Look.cart`。

- v7.71 開局年代：`js/v7_era.js`＋`data/v7_era.json`。八個史實開局（flags.scen='y1549'…'y1598'），另留 sengoku（夢幻，全員同世）與 oni。280 位戰國人物有生卒、元服、改名、歷年主家；`V7Era.sync(s)` 每月改寫人物的 name/tag/_k（住處），沒登場或已過世的由 `V7Era.off` 進墓園。人物原名用 `V7Era.orig(id)`（特技卡比對用）。K.fac 的 `al` 是固定家名、`n` 是隨年份顯示的名字，`wait` 的家要等 v7_chron 的事件才起。年代劇本裡，`V7Chron.guard` 不讓 AI 混戰搶走史實大事所爭的國。新人物加在 v7_era.json 的 people＋life，立繪寫進 art_map.json。

- v7.72（指揮Claude）中原街道：CMD-244 町民立繪 40 張 `assets/art2/town/folk_cn/<名>.webp`（320×480）、漢代走路小人 8 種 `town/sprites/npc_cn_*.webp`；`v7_town.js` 的 `FOLKS_CN`／`NPC_LINES_CN`／`sprCn()` 在中原（awayKuni().land==='cn'）取代日本版，名人走路小人也換漢代版（女性仍用 npc_miko，缺中原女性小人）。CMD-244/245：sk_136 管亥、sk_137 裴元紹、sk_138 張燕立繪 `sk/` 與攻擊影片 `atkv/`，三國攻擊影片 150/150。
- v7.73 人生劇情：引擎 `js/v7_saga.js`，劇本 `js/v7_saga_hideyoshi.js`（18 幕）。加新主角：`V7Saga.add('sg_xxx',[步驟])`，欄位說明在引擎檔頭。只在年代劇本、主角是該人物時出現；進度在 `flags.saga`。畫面左上 `#sga-chip` 顯示下一幕與條件，條件到了、人在指定的國就自動開演。CSS 前綴 `sga-`（`sg-` 是攻城戰的）。`V7Grid2.brawl` 新增 `mates:[人物id]` 同伴與 `auto`。
- v7.74 札與稱號：`js/v7_fuda.js`。札存瀏覽器 localStorage `tx_fuda`，跨越每一段人生（人物 428、秘技 94、稱號 128、合戰 54、名所 189、人生 18、結局不限）；`scan(s)` 每次重畫時對照存檔補札，新來源加在這裡。稱號表 `T`，取得時加能力，存 `flags.ttl`，掛名 `flags.ttlOn`。「照原味玩」打開後，開局年代與主角要收札才解鎖（預設關，全部開放）。結局札 1/3/7/12/20 張可帶 1～5 式秘技到下一世。上方按鈕「札帳」。CSS 前綴 `fd-`。
- v7.75 結局：`js/v7_end.js`。寫入 `s.ending` 後由 `play()` 接手：從 41 種結局名錄 `E`（由上到下優先）挑符合的，兩種以上由玩家選→收場白、最多三位故人說話（用 `V7Saga.stage`）→結局札、年表。`flags.edSeen` 演過、`flags.edWhy` 起因（end_retire／end_life／end_1621）。身分頁現在隨時可隱退。CSS 前綴 `ed-`。
- v7.76 橫町：街景改用 `town_*_xl*.webp`（5440 寬，左邊 1600 是同一張圖鏡射加馬廄，`LONG.doors` 後四個是米屋、馬屋、公家宅、民家；kuni 8／23 以外公家宅顯示為湯屋，見 `fac(i)`）。`js/v7_yoko.js`：米價 `price/deal`（成交會推價，買賣來回必賠）、坐騎 `V7Yoko.ride(天數)` 縮短大地圖天數、尋人、登門、茶器鑑定與流行。狀態 flags.rice／horse／chaki／yoko（注意 flags.cw 是戰役、flags.yk 是妖怪）。
- v7.77 人物：戰國 280 → 525 位（sg_281～sg_525）。資料寫在 `tools/era_data.py` 的 NEW，改完跑一次就會更新 `v7_era.json` 和 `art_map.json`（只補沒有圖的人）。立繪用 pool2 共用圖，w 女性、x 女武者。生卒年是公開常識整理，冷門人物為約略值，等 CMD-246 核對。
- v7.78：人生劇情加三人——`js/v7_saga_nobunaga.js`（17 幕）、`v7_saga_ieyasu.js`（22 幕）、`v7_saga_mitsuhide.js`（20 幕）。史實年月查公開年表，台詞自寫。劇本工具新增 `ally move take give own dead feat end`（`end` 讓人生停在這一幕）。主角是信長或光秀時，本能寺不走天下大事，由劇情決定。`dead(s)` 每次都會檢查（窗口還沒開也會），尚未成立的條件要寫在 `need`。測試：逐幕各選項勝負全跑過。待查：1549 光秀長跑偶見一次 `reading n`，重跑 13 次未重現。
- v7.79：新增 375 人的生卒年開始對公開資料（日文維基），73 人兩個年份都對上（其中 7 人改正），其餘 `life[id].c=1`、畫面顯示「約 N 歲」。WebFetch 每小時約 100 次；接著查時把確認過的編號加進 `tools/era_data.py` 的 `SEEN` 再跑一次工具。sg_001～150 尚未逐一核對。
- v7.80：戰鬥技能四種 `武藝 弓術 砲術 忍術`（武器的 `art` 仍寫劍術／槍術，只表示武器種類，由 `v7_grid2.js lvOf` 對到武藝；人物 `槍:1` 表示慣用長槍）。資料轉換在 `tools/skills4.py`，`era_data.py` 會自動套用。`stats.武藝` 內部鍵不變，畫面叫「武名」。身分沒有 1 級：`RANKS[1]` 指向足輕組頭。舊存檔在 `v7_abilities.js migrate()` 轉換。即時會戰支援 `o.cart`（荷馱），回傳 `sup`。`play.html` 載入資料後要先 `V7Era.attach(game)` 再讀檔，否則有年代的存檔重開會失敗。Gemini 的工作清單在 `docs/gemini/`。
- v7.81：開局直接入行——`v7_axis.js WAY` 是歷史人物的行當（商人、忍者、海賊：據點國、階級），`enter()` 給身分、本錢、手下；自創主角選武士直接仕官，選商人、忍者、海賊從最低階做起。`N.serve`：null 自動、0 浪人、1 仕官、2 本行。
- v7.82：①`js/v7_pic.js` 人物圖共用工具：`V7Pic.cut(url)` 去背立繪（`assets/art2/cut/` 同名路徑）、`V7Pic.face(url,w,h)` 臉部特寫、`V7Pic.k/cls` 身材倍率與淡出樣式；資料 `data/v7_face.json` 由 `tools/face_data.py` 產生。新增立繪要補臉部位置與去背圖，沒有的話會退回原圖。②評定大廳在 `v7_axis.js stage()/seats()`；商人、忍者、海賊的同僚在 `mates()`（存 `flags.mates`）。③大地圖地點座標 `data/v7_sites.json`，由 `tools/site_data.py` 照經緯度算；每個點離得最近的居城必須是自己那一國。`v7_map.js drawLayer` 會把擠在一起的小地點改成圓點、疊住的地名不寫。④`temp_art.json` 改用畫風一致的共用圖，古畫不再使用。
- v7.83：日本街景改為分層組合（`v7_town.js street()/streetHtml()`）：遠景 `town/st/bg_*.webp` 依 `VIEW`（富士、櫻島、京都塔影）→`SEAT`／地形選，店家順序由國別亂數種子固定，町沒有城。圖由 `tools/street_data.py` 從 `town_day_xl.webp` 拆出並畫遠景；夜晚用 CSS 濾鏡加燈光。中原仍用原本長圖。
- v7.84：主命現場 `js/v7_task.js`（`V7Task.open()`，左上主命牌 `#vt-chip`）。工作型差事的狀況題在 `W[種類].S`，選項格式見檔頭；隨進度變化的畫面在 `DRAW`；潛入型在 `INF/SEEN`（四關＋警戒，第五、六關算大功，成果經 `V7Nobu.weaken` 削弱該城）。商人：shop survey ship deal rice gun；忍者：spy steal burn rumor genin；海賊：sea escort toll seadrill（`v7_axis.js POOL`）。買糧、議價、出使的規則仍在 `v7_axis.js`，經 `V7Axis.T` 給現場用。`play.html` 開頭包了 `fetch`，`./data/` 的檔一律帶版號，改版時 `v=` 要一起換。
- v7.85：店內改成指令選單（`v7_town.js` `menu()/pick()`，說明與店主接話在 `CMD`，主要指令在 `MAIN`，其餘收進「其他」；新增 `FAC[].items` 時要補 `CMD`）。`openFac(店,節點)` 直接打開該項。街景店家改用手描多邊形＋GrabCut 去背（`tools/street_data.py`，需 opencv），換圖要同步 `SHOP` 的寬與門。主角小人樣子統一由 `V7Hero.spr()` 決定（街上與大地圖）。彈窗頭像一律用 `V7Pic.face()`。
- v7.86：忍里／海賊砦是可走的街：`flags.hide={t:'n'|'p',k}`（`V7Land.hide/goHide/leave`，跟 `flags.mach` 同一套進出），設施是 `FAC` 裡帶 `hz` 的項目，街景在 `hideStreet()`，零件圖由 `tools/street_hide.py` 產生。忍者、海賊從自家據點開局（`V7Axis atHide`）。中原街景改用 `SHOPC/VIEWC` 組合，圖由 `tools/street_cn.py` 產生。會議：人在當地時 `miss()` 不再算缺席，改記 `flags.hyWait` 等畫面空下來補開。
- v7.87：`js/v7_pass.js` 過日子畫面：店內按鈕按下前後各記一次狀態，過了日子就演日曆與長進（不必逐一接線；有別的視窗或戰鬥接手時不出場）。人物卡片 class 用 `pfc`，`.pf` 是 `V7Pic.face` 專用。外交只列同一片土地的勢力；史實年代的在野名簿只抽沒有主家的人。
- v7.88（kevin 12/25：村莊只要選建築物，進去選人像對話）：`v7_town.js` 拿掉走路與捲動，`plan()` 自動排成幾排並填滿畫面，建築物圖的裁切範圍在 `BOX`（換圖要更新）。進店先到 `people()` 選人，店主走 `menu()`、其他人走 `chat()`。`js/v7_people.js`：`build()` 每旬決定誰在哪間店（`GO` 依身分、`HAUNT` 依町民職業），`cmds()` 是對人能做的事；街上原有的搭話與結識都在這裡。`js/v7_ico.js`：貨品、武具、委託的手繪小圖。`V7Hero.spr()` 只剩大地圖在用。
- v7.89（R785 試玩 A 級三項）：`v7_town.js` 的短 class 會蓋到別的畫面，現在建築物用 `.tw-bd`、內層用 `.tb-*`，店內樣式一律掛在 `.in-fac` 底下；模組不要再寫沒有前綴的短 class。遠征：`march(C)` 是行軍日數，預設糧＝行軍＋20 日，軍議會寫走到城下還剩幾日，`C.stock` 不會變負。
- v7.90（R785 其餘 16 項、CMD-254 人像）：`js/v7_term.js` 是中原用語表，內部鍵值不變，只在顯示時換字；新的戰場或對話畫面 innerHTML 之後要呼叫 `V7Term.fix(el)`。`V7Grid2.hunt()` 路上討伐妖魔，回傳後行程接著走。遠征敗退由 `C.home` 走回出發地。設施店主 20 張在 `keeper/keeper_*_{jp,cn}.webp`（600×900，有去背與臉部資料）；忍里、海賊砦店主沒有中原版，`CN_HZ` 指定替代。主命期限一律算到到期月 10 日（`v7_task.js left()`）。
- v7.91：Gemini 立繪入庫（CMD-249 兩張、CMD-250 序 1～40）放 `assets/art2/p/jp/sg_NNN.webp`，同名去背版在 `cut/`，`art_map.json` 蓋過 `temp_art.json` 的暫代圖；之後各批照同樣路徑加。
- v7.92：歷史場面圖 16 張（CMD-249）在 `assets/art2/bg/sc_*.webp`（1600×900）。劇本裡用 `a.cg('sc_名', 字幕)` 亮整張圖，之後留作背景；天下大事卡片的對應在 `v7_chron.js` 的 `CG`。`V7SanCamp.card` 的按鈕會放進卡片裡第一個 div，傳入的 HTML 不要用 div 開頭。
- v7.93：第 2 輯場面圖 24 張（CMD-251）也在 `bg/sc_*.webp`，三方原的天下大事卡片一併換圖。
- v7.94：`data/v7_bio.json`（428 人來歷，由 `tools/bio_data.py` 從 Gemini 年表產生）＋ `V7Era.bio(id, 年)`；選主角畫面與人物對話「問來歷」。跑過 `era_data.py` 之後要再跑一次 `bio_data.py`，確認過的生卒年才會寫回。
- v7.95：CMD-250/252 立繪 145 張（`assets/art2/p/jp/sg_*.webp`＋去背＋臉部資料）；CMD-265 場面圖 30 張（`bg/chr_*.webp`，`v7_chron.js` 的 `CH`）；自動存檔 `V7Auto`（`v7_calendar.js` 開頭，另存 `tx7_auto_v1`，開網頁讀較新的一格）；事件條件多了 `years`、`notHero`，且人不在尾張不觸發。
- v7.96：人生劇情加四人——`js/v7_saga_shingen.js`（12 幕）、`_kenshin.js`（11 幕）、`_masamune.js`（14 幕）、`_yukimura.js`（13 幕）。年代參考 CMD-257，避開總表第 863 列列出的錯誤。`a.move` 遇到沒有領地的勢力回 false；`a.duel` 首次使用（川中島一騎討）。隔好幾年的兩段要拆成兩步，別用 `gap`。
- v7.97：人生劇情再加四人——`js/v7_saga_mitsunari.js`（14 幕）、`_kanbei.js`（12 幕）、`_toshiie.js`（14 幕）、`_keiji.js`（11 幕）。劇本裡的技能名（軍學、鐵砲、劍術、槍術）在 `v7_saga.js` 的 `SK` 對應到遊戲的兵法、砲術、武藝；舊存檔會自動併回。
- v7.98：人生劇情再加四人——`js/v7_saga_musashi.js`（13 幕）、`_rikyu.js`（12 幕）、`_kanetsugu.js`（13 幕）、`_yoshihiro.js`（12 幕）。劇本工具新增 `a.hold(大事id)`（先佔住，免得大事卡片同時跳出）與 `a.chron(大事id, flip)`（照輸贏結算那件天下大事）。`a.end` 的結局帶 `own:1`，`v7_end.js` 直接演它，不再套通用結局。武藏在 `era_data.py` 改為 1598 年登場。
- v7.99：Gemini 立繪 CMD-252／253 共 190 張、CMD-265 後 16 張場面圖、CMD-266 城的建築圖（`st/shiro2.webp`、`cn_shiro2.webp`）。修試玩問題：主命畫面 `#vt-ov` 開著也自動存檔；開選單時藏主命牌；地圖勢力清單跟著更新；送禮同一人每月兩份、已有家室的人不能提親（`v7_relationship.js` 的 `WED`）；忍者密會先看位階；押貨雇的護衛會擋路上盜賊。生卒年以 `v7_era.json` 為準，`bio_data.py` 會把 `v7_bio.json` 對齊。待重畫的 86 人清單在 `docs/gemini/redraw.json`（CMD-267）。
- v8.00：`js/v7_tabi.js`「旅路與營生」：旅宿（yado-card）、求籤布施（fuse-card）、舊物鑑定（mono-card，含獻名物求封一城）、渡海貿易（voy-card，日本 7 港、中原 6 港）、放貸與特產開發（loan-card）、離開生涯路線與追手（掛在 path-panel、路上遭遇 `EV.oite`）、行商人（`EV.curio`）、家臣據城謀反（忠誠 35 以下的城主，`flags.tbR`）。航行中 `V7Tabi.busy` 為真，不自動存檔。戰鬥標題含「海」時用海岸背景。
- v8.01：名所與町的史料 `data/v7_places.json`（CMD-258，`tools/places_data.py` 匯入）；名所風景圖 40 張在 `assets/art2/sight/z國號.webp`（CMD-255 前 5 批）。`V7Land.scenery(k)` 開整面風景，沒圖的名所只有文字。新圖放進資料夾後重跑匯入，`pic` 會更新，記得改 `v7_land.js` 裡 json 的 `?v=`。
- v8.02：`js/v7_waza.js` 看診（cure-card，8 種病各 4 個病徵、8 帖藥、出診）與煉鋼訂製（order-card，砂鐵→玉鋼→名將訂製）。狀態 `flags.wz`。原本自宅診療所的三選一已移除，改到醫館；有自己的診療所、鍛冶場時名聲累積到 `flags.house.rep`。
- v8.03：`js/v7_ie.js` 家族（ie-card，自宅）：生子、教養、元服、聯姻、養子、結局頁「由孩子接手」（`V7Ie.succeed`，`s.hero.cid=null`，先人存 `flags.anc`）；寄騎（家臣名單 `yo:1`，不佔名額、不領俸）與奪取主家（`V7House.usurp`），兩者的按鈕在城・仕官頁。
- v8.04：六位主角人生劇情 `js/v7_saga_{motonari,ujiyasu,motochika,hanzo,muneshige,munenori}.js`（81 幕，共 22 位主角有劇情）。寫法注意：`dead` 從開局就會判斷，前一幕的結果要用 `after` 不要寫在 `dead`；自然死亡的人在卒年任一月過世，演他臨終的幕要提早開窗。
- v8.05：`js/v7_edit.js` 編輯武將（localStorage `tx7_edit`，跨存檔）：修改人物數值可還原；自創武將 id `cu_n`，登記進 `V7Era.D.life` 與名冊，刪除後 `getCharacterById` 仍查得到。`V7Edit.boot` 要在 `V7Era.attach` 之後、讀檔之前。
- v8.06：`js/v7_kuwa.js` 時局：時疫（`flags.eki`，沿 `V7Kuni.neighbors` 傳播，染病機會由 `v7_life.daily` 讀 `V7Kuwa.sickP`）、囤米（上月成交量在月底換成 `flags.rx` 漲跌，兩處米價都乘 `V7Kuwa.riceF`）、遷都（獨立大名仕官頁，`flags.seat`）、暗殺（`kage-card`；家主走 `V7House.fallen`，其他人寫 `flags.dead` 再 `syncDead`；仇家 `flags.venge` 走 `EV.kataki`）。單行程式碼裡不要用 `//` 註解：v8.03 因此讓政變失敗的後果沒有執行。
- v8.07：名所圖補齊（63/63），`assets/art2/sight/z國號.webp`。
- v8.08：`js/v7_task2.js` 主命擴充 26 種（工事 13、走訪 3、潛入 2、連場打鬥 8、登門勸誘），登記進 `V7Task._dbg`；`v7_axis.js` 的 POOL 改成「主命→最低身分」；`flags.hire` 記錄被說動來投的人。
- v8.09：`js/v7_dai.js` 大命（flags.dai）與家中評定（家臣的 `job`、flags.daiRep 覆命）；評定席上的銜接在 `v7_axis.js` 的 council／hostCouncil。
- v8.10：`js/v7_mise.js` 支店・工坊（flags.mise、flags.fad）；貨號＋2000 是上等貨，行情仍由 `v7_roads.js` 計算，流行與改良加成走 `V7Mise.price`。
- v8.11：`js/v7_takumi.js` 六張卡（窯場、茶席牽線、職人宅、南蠻商館、名醫宅、保鏢）；`flags.pax` 會擋住 `V7Roads` 的出兵，保鏢在 `V7Grid2.brawl` 加入我方。
- v8.12：`js/v7_en.js`（人脈 `V7En.show(id)`、引薦、牽動、風聞、史書 `shi-card`；狀態 `flags.en`），資料 `data/v7_ties.json` 由 `tools/ties_data.py` 從 Gemini 的 CMD-259/260/261 產生。立繪重畫 90 張（CMD-267，`p/jp/sg_*.webp`、`p/cn/sk_133～135.webp`＋去背＋臉部），場面圖 `bg/life_*.webp`（CMD-268）接在各主角劇情的 `a.cg`。
- v8.13：`js/v7_ken.js` 技術研發（flags.ken；獨門技術看 `homes(id)` 出身，不看現在主家；戰鬥加成走 `V7Ken.begin/mul`，領地加成走 `V7Ken.get`）；`js/v7_rep.js` 普請布告（flags.rep；修路影響 V7Map.days 與 legDays）。兩者的工期都放 flags.nb.task。
- v8.14：CMD-268 場面圖 30 張全數接入劇情（`assets/art2/bg/life_*.webp`）。
- v8.15：`js/v7_jin.js` 野戰陣形（回合制、即時共用；`V7Jin.begin/mul/spd/slots/aiTurn`，軍議選的陣在 `flags.camp.jin`）；`js/v7_hako.js` 地塊開發與劍術指南（`flags.hako`，工程放 `flags.nb.task` 的 `t:'hako'`；`bu(id)` 是家臣武力加成）。
- v8.16：`js/v7_shu.js` 諸勢力、文化人、一門初陣（`flags.shu`、`flags.newb`；`V7Shu.has(s,k,t)`；新人 id `nb_…` 由 `V7Edit.sync` 補進名冊）；`js/v7_sei.js` 南蠻寺、試刀人、報仇、天覽試合（`flags.sei`）；囤糧在 `V7Naisei.dom(s,k).fs`；連鎖在 `v7_rtwar.js` 的 `link`；討伐令 `flags.bounty.ok` 才會罰。
- v8.17：`js/v7_fu.js` 譜代（`m.fu`、`m.sm` 出仕月；`V7Fu.foe(s,id,f)` 判別家譜代）；南蠻貿易在 `v7_ken.js`（`flags.ken.np` 商館交情、`ns` 每季已賣）；回合制連鎖在 `v7_war.js` 的 `link/follow`（`B.lk/B.cm`）；`js/v7_kit.js` 開局身家與名器相贈（`data/items.json` 的 `owner`、`land`）；通知 `V7Hyojo.toast` 改成佇列。
- v8.18：`js/v7_town.js` 的 `lock(it)` 看卡片有沒有可按的東西，沒有就變淡、收進「其他」，條件寫在 `WHY`。新增會鎖的設施時要補一條。
- v8.19：js/v7_jin.js 的 SP＝名將專屬陣形 14 種；js/v7_mon.js 家徽（自繪 SVG）；js/v7_troop.js 兵種（canvas 自繪，V7Troop.get）；小遊戲全部取消，比試／論辯在 js/v7_sanduel.js 依素質判定，js/v7_debate.js 不再載入；data/temp_art.json 中 `_t.webp` 是同畫風調色的暫代立繪，等 Gemini 換。
- v8.20：js/v7_meibutsu.js 名物帳（資料由 tools/meibutsu_data.py 產生，寶物 id 為 mb＋編號，走 V7House 寶庫）；人脈更正在 tools/ties_fix.py，重跑 ties_data.py 後要再跑；V7Hero.img 一律依人物 id 取圖。
- v8.21：js/v7_rtwar.js 攻城卡住修正（inX 站位、路徑容許誤差、行進中少互推）、指揮方針 POL／thinkP／idle、叫陣單挑 dare；js/v7_war.js duel；V7Kuni.troops() 只回傳該家的人，作戰用途一律用它，不要用 garrison()；js/v7_duel.js 點敵人就走過去打、速度三段（localStorage duSpd）、碰不到人的一起走。
- v8.22：js/v7_war.js 委任改成先選方針（POL／polField），部隊名單可收回（data-k rc:）。
- v8.23：js/v7_sanduel.js 的 duel 改呼叫 V7Grid2.startDuel（所有武鬥一律進個人戰，不可文字結算）；startDuel 支援 o.foe、o.title。論辯仍看素質。
- v8.24：js/v7_sancamp.js fight() 改 async，主角的陣前單挑進個人戰；v7_grid2.js rest() 讓 cup／tourney 每場前體力回到開賽時；v7_kit.js 開局配槍要有「槍」標記；v7_duel.js 對手與主角同體型時染色加重。
- v8.25：立繪 34、年齡立繪 44（V7Axis.img 依年齡換）、兵種圖 assets/art2/troopfig（V7Troop 染色）、名物圖 assets/art2/mb/<編號>.webp、data/v7_lords.json、tools/meibutsu_hands.py。
- v8.26：名物圖 assets/art2/mb 補到 0-59（茶器全部有圖）。
- v8.27：名物價格依名氣加倍；曜變天目分稻葉、藤田、龍光院；忍商海主位與同僚滿 18 歲才出場。
- v8.28：V7Auto.force() 在軍議開啟與撤回時存檔；V7Axis.T.sk 的水軍與研發頁同算法；自立大名家臣上限 20＋領國×4。
- v8.29：窄螢幕開指令時收起店主立繪（v7_town.js）；開發地塊自動 scrollIntoView。
- v8.30：委任不可瞬間跑完。個人戰 tellAuto、回合會戰 say()/快轉/收回指揮、即時會戰部隊頭上標動作。
- v8.31：忍者海賊不混入別家角色；沿海海賊可坐船；阿市類關係改兄妹姊弟；三段擊要有鐵砲隊；劍豪／茶人開局（flags.michi）有本行委託。
- v8.32：名物圖 0～74（PIC=75），序號＝index+1。
- v8.33：名物圖 0～89（PIC=90）。
- v8.34（kevin：不要像文字遊戲）：設施人物用立繪站在房間裡；對話指令有飄字和逐字台詞；主命現場按了先演再出結果；覆命、升遷蓋章。新畫面照這個做法，不要卡片清單。
- v8.35：主命現場依任務種類演出（募兵排隊、築城疊牆、船塢、船隊、礦坑、馬場…）；店主指令是櫃台上的物件，買賣時掌櫃留在畫面、錢的進出飄字；遠行時收起地名面板。
- v8.36：自宅是屋裡點物件、休養看日子過去；經商出門十日有動畫；選主角有全身立繪與能力長條；札帳收到的排前面；忍者／海賊／商人差事各有現場演出（DRAW 表）。
- v8.37：流派稽古是兩人對練動畫；家族頁先看全家立繪；贈禮、提議同盟後跳出拜見場景。
- v8.38：自宅、米市、領國經營、研發用 V7Hot／場景物件（#sc-view.scn）；上方列只留城下町、大地圖、日期、錢、選單；遠行時地圖上的按鈕全收；主命與經商背景用 assets/bg 場景圖（Gemini CMD-281 到貨後替換）。
- v8.39：城下町是全景（城在後、街道、河與橋、建築遠小近大），格位表在 v7_town.js 的 SLOT_P／SLOT_L；CMD-282 全景底圖到貨後換掉程式畫的地面。室內物件放左側，郡地圖與研發不顯示人物。
- v8.40：秘技是掛軸格（wz）；領國經營抽屜兩欄圖卡，長說明點卡片才展開；接下的委託有圖示和期限長條。
- v8.41：名物圖做到序 135/150（CMD-273 第7～9批），剩第10批。
- v8.42：試玩修正。採買可一次買足；遠方大事一張卡看完、另一個天下的事不再傳來；身分高的主命功勳加乘；三國走訪差事路太遠就改兩處；町的名牌不再被房子擋住；鐵砲賣完會給等下個月或別處買；沒主命時主命牌指向下次評定。
- v8.43：戰鬥選擇與對話時主命牌收起（原本會蓋住並卡住）；身分 2 以下採買米 90 石、鐵砲 8 挺。
- v8.44：戰場「全軍委任」；趕路「快轉」；出使與潛入挑 20 天內的目標（沒有就最近的），來回超過 50 天給四個月；忍者海賊可從主命現場歇到召集月；趕路時主命牌收起。
- v8.45：直式町全景改用 assets/art2/bg/town_*.webp（landscape 仍用程式畫）；主命現場底圖 work_*.webp（v7_task.js WORKBG）；人生劇情開場圖 36 張（v7_saga.js LIFE）；名物圖到序 150。
- v8.46：data/v7_sg.json（tools/sg_data.py 產生）＋js/v7_sg.js：三國人物「問來歷」、中原町民「聽說書」、日本町民「聽傳說」、走到該年月寫天候紀錄。
- v8.47：三國 8 位主角人生劇情各 12 幕（v7_sg.js sagas）；町民閒話（gossip，中原以 1560＝184 年）；中原主命底圖 work_cn_*；個人戰背景 duel_*（v7_duel.js bgSrc）；秋冬町景 town_*_autumn/winter。
- v8.48：町突發事件（v7_sg.js happen，在町裡最快兩個月一件）；三國劇情共 16 人 192 幕，有圖的幕用 assets/art2/bg/life_sk_{id}_{序}.webp（sg_data.py 產生時判斷）；個人戰中原用 duel_cn_*。
- v8.49：戰國 6 人劇情（data/v7_sg.json 的 jstory，v7_sg.js sagasJp；島左近、藤堂高虎沒有人物資料未收）；閒聊台詞依好感分三階段（talk）；町事卡依地點配 assets/art2/bg/ev_{jp,cn}_*.webp。場面圖新批次到貨後重跑 tools/sg_data.py 就接上。
- v8.50：Gemini 的史實查核（CMD-306）回件在 sg_data.py 的 fix() 套用，新批次到貨照加。
- v8.51：v7_cine.js（天下大事前播 assets/art2/cine/cine_*.mp4；會戰前出陣畫面用 siege_*/march_*；單挑與勝敗浮出台詞 data/v7_sg.json 的 lines）。sg_data.py 併入查核：劇情 _v2 檔改名 zz_*.json 蓋掉原檔，text_audit 自動套用。
