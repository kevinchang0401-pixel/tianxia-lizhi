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
