# assets/art2 美術 v2（v6.94 起）

遊戲啟動時讀 `manifest.json`，有新圖就自動取代舊圖，沒有就沿用舊圖。新交件照下列命名放進對應資料夾、再把檔名加進 manifest.json 即可接上。

| 資料夾 | 檔名 | 用途 | 規格 |
|---|---|---|---|
| p/ | `<人物鍵>.webp` | 人物全身立繪（人物頁、名冊、對話、評定、攻城） | 寬 512 高 768，可透明 |
| p/ | `<人物鍵>_bust.webp` | 胸像（小圓框、頭像） | 384×384 |
| hero/ | `<m或f>_<路線>_<世界>.webp` | 主角服裝；路線 samurai/merchant/smith/tea/ninja/pirate/doctor/exorcist；世界 sengoku/sanguo/tomoshibi | 512×768 透明 |
| bg/ | `bg_<設施>_<jp或cn>.webp`、`budo_<會場>.webp` | 城下町設施室內、武道大會擂台 | 1280×720 |
| keeper/ | `keeper_<設施>_<jp或cn>.webp` | 設施掌櫃 | 512×512 透明 |
| anim/ | `<人物鍵>_idle.webp`、`<人物鍵>_atk.webp` | 格子戰待機、攻擊；影格橫排一列 | 每格高 200，待機 16 格、攻擊 20 格 |
| fx/ | `<名稱>.webp` | 黑底特效序列 | 每格高 240 |
| p/sg/ | `<檔名>.webp` | 戰國立身錄動漫立繪（manifest.sg 清單，manifest.people 指定給哪位人物） | 300×400 |
| unit/ | `u_<兵種>.webp` | 兵種卡（武道大會雜兵、黃巾、山賊） | 約 300×400 |
| crest/ | `crest_<家>.webp` | 降鬼七家家紋（hidou、shiodou、sakuraho、endan、genfu、shimokage、tsukisuzu） | 透明底 |
| ../act/ | `<組>_<idle/move/attack/cast/hit/down>.webp` | 職業動作立牌 | 288×384 透明 |

設施代號：tavern 酒場、merchant 商家、dojo 道場、clinic 醫館、shrine 寺社、teahouse 茶室、smithy 鍛冶屋、academy 學問所、port 港、council 評定間。
人物鍵與中文名對照見 `js/taiko_art2.js` 的 A2_NAME。
轉檔工具：MP4 白底影片用 ffmpeg 取格、ImageMagick 由四角去白底，橫排合成一張 webp。

manifest.people：立志錄人物 id → 立繪鍵（v6.95 起，建置時配好，遊戲不隨機）。
