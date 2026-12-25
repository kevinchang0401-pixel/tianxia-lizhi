/* v7.13 城下町畫面（CMD-239 第 1 項）：橫向捲動街景、點地面走路、店舖入口進室內、路人可對話、晝夜依月份。
 * 重用 v6 的點擊走動做法（taiko_walk／taiko_click 的「點地面→走過去」），改寫成 v7 的 DOM 版。
 * 依賴：v7_core.js、v7_ui_systems.js（V7Systems.setTab）、v7_abilities／grid2／siege 的既有面板（進室內時搬進來）。
 * 素材：assets/art2/town/town_day|night.webp（CMD-223 B13）、bg/bg_*_jp.webp、keeper/keeper_*_jp.webp、hero、人物立繪。
 * 只用我們 repo 的程式與素材。
 */
(function () {
  'use strict';
  var G = null, R = null, artMap = {}, st = null;
  var FAC = [
    { id: 'sakaba', n: '酒場', ic: '🍶', bg: 'bg_tavern_jp', kp: 'keeper_tavern_jp', who: '酒場老闆娘', line: '喲，客官來啦！想打聽消息、結交朋友，坐下慢慢說。', items: [{ t: '生涯路線', node: 'path-card' }, { t: '接工作・投宿', node: 'job-card' }, { t: '賭場', node: 'bet-card' }, { t: '會議・主命', node: 'hyojo-card' }, { t: '依賴・酒宴', node: 'san-card', sn: 'req' }, { t: '名場面', node: 'san-card', sn: 'scene' }, { t: '群雄版圖', node: 'guild-card' }, { t: '結緣', act: 'act_bond' }, { t: '結緣・婚約', tab: 'bond' }, { t: '人物名鑑', tab: 'dex' }] },
    { id: 'dojo', n: '道場', ic: '⚔️', bg: 'bg_dojo_jp', kp: 'keeper_dojo_jp', who: '道場師範', line: '來得好。想練劍、拜師還是比試？', items: [{ t: '名將單挑', node: 'duel-card' }, { t: '切磋（三招對決）', node: 'san-card', sn: 'fun' }, { t: '流派・秘技', node: 'ryu-card' }, { t: '修行', act: 'act_train' }, { t: '忍里', node: 'sato-card' }, { t: '拜師', tab: 'train' }, { t: '個人戰（山賊、武道大會）', node: 'grid2-card' }] },
    { id: 'gaku', n: '學問所', ic: '📜', bg: 'bg_academy_jp', kp: 'keeper_academy_jp', who: '學問所先生', line: '學問與技藝，都要一步一步來。', items: [{ t: '能力與技藝', node: 'abil-card' }, { t: '特技・師事', node: 'san-card', sn: 'sk' }] },
    { id: 'cha', n: '茶室', ic: '🍵', bg: 'bg_teahouse_jp', kp: 'keeper_teahouse_jp', who: '茶頭', line: '一碗清茶，可結天下之緣。', items: [{ t: '舌戰', node: 'san-card', sn: 'fun' }, { t: '茶會', tab: 'tea' }, { t: '茶器鑑定', node: 'cw-card' }, { t: '結緣', act: 'act_bond' }] },
    { id: 'kaji', n: '鍛冶屋', ic: '🔨', bg: 'bg_smithy_jp', kp: 'keeper_smithy_jp', who: '鍛冶師傅', line: '好刀要配好手。看看你要換什麼？', items: [{ t: '裝備', tab: 'equip' }] },
    { id: 'shou', n: '商家', ic: '💰', bg: 'bg_merchant_jp', kp: 'keeper_merchant_jp', who: '大店掌櫃', line: '歡迎光臨！買賣行情天天不同，要看緊啊。', items: [{ t: '町之市', node: 'machi-card' }, { t: '船塢・海戰', node: 'sea-card' }, { t: '馬市與鐵砲舖', node: 'arms-card' }, { t: '座的工作', node: 'job-card' }, { t: '商圈・海域', node: 'guild-card' }, { t: '御用商人', node: 'goyo-card' }, { t: '經商', act: 'act_trade' }, { t: '店舖買賣', tab: 'shop' }] },
    { id: 'iyaku', n: '醫館', ic: '🌿', bg: 'bg_clinic_jp', kp: 'keeper_clinic_jp', who: '町醫者', line: '身子是本錢。靜養十日，補補氣血吧。', items: [{ t: '調養（30 貫）', act: 'rest' }, { t: '調藥', node: 'med-card' }] },
    { id: 'jisha', n: '寺社', ic: '⛩️', bg: 'bg_shrine_jp', kp: 'keeper_shrine_jp', who: '社殿巫女', line: '妖氣近來不安穩。要出陣的話，先在此祈福。', items: [{ t: '名所冥想', node: 'zen-card' }, { t: '降鬼一族', node: 'clan-card' }, { t: '降鬼之道', node: 'oni-card' }, { t: '妖怪收服', node: 'yk-card' }, { t: '妖魔城', tab: 'castle' }, { t: '個人戰', node: 'grid2-card' }] },
    { id: 'shiro', n: '城', ic: '🏯', bg: 'bg_council_jp', kp: 'keeper_council_jp', who: '評定奉行', line: '評定之間已備好，請說。', items: [{ t: '仕官・晉升', tab: 'career' }, { t: '評定・主命', node: 'hyojo-card' }, { t: '政廳政務', node: 'san-card', sn: 'gov' }, { t: '說客', node: 'san-card', sn: 'env' }, { t: '戰役', node: 'san-card', sn: 'camp' }, { t: '外交・戰報', node: 'dipl-card' }, { t: '天下大事', node: 'chron-card' }, { t: '都督・放浪軍', node: 'host-card' }, { t: '朝廷', node: 'court-card' }, { t: '領國經營', node: 'nobu-card' }, { t: '領地內政', node: 'naisei-card' }, { t: '家臣', node: 'ret-card' }, { t: '人際・結義', node: 'bond-card' }, { t: '合戰演習', node: 'siege-card' }] },
    { id: 'ie', hid: 1, n: '自宅', ic: '🏠', bg: 'bg_teahouse_jp', kp: 'keeper_teahouse_jp', who: '管家', line: '您回來了。熱水燒好了，先歇一歇吧。', items: [{ t: '自宅', node: 'home-card' }] },
    // v7.76 橫町：街景往左加長的四間
    { id: 'kome', n: '米屋', ic: '🌾', bg: 'bg_merchant_jp', kp: '../town/folk/brewer_m_elder', who: '米屋老闆', line: '米價一天一個樣，看準了再下手。', items: [{ t: '米市', node: 'rice-card' }] },
    { id: 'uma', n: '馬屋', ic: '🐎', bg: '../../bg/tac_town', kp: '../town/folk/hunter_m_mid', who: '馬販', line: '別站後面！要看馬，從前面來。', items: [{ t: '坐騎', node: 'stable-card' }, { t: '軍馬與鐵砲', node: 'arms-card' }] },
    { id: 'kuge', n: '公家宅', ic: '🎐', bg: '../../bg/dlg_hall', kp: '../town/folk/noble_m_mid', who: '公卿', line: '遠道而來，先聽一聽風鈴吧。', items: [{ t: '往來', node: 'kuge-card' }, { t: '朝廷', node: 'court-card' }] },
    { id: 'minka', n: '民家', ic: '🏡', bg: '../../bg/dlg_tea', kp: '../town/folk/elder_woman', who: '阿婆', line: '哎呀，是你啊。進來坐，鍋裡還有熱湯。', items: [{ t: '串門子', node: 'minka-card' }] },
    // v7.86 忍里（hz n）與海賊砦（hz p）的設施，只在里、砦的街上出現；img 為店主立繪，hd 為真人頭領
    { id: 'hn_head', hz: 'n', hd: 'ninja', n: '頭目屋敷', ic: '🌙', bg: '../../bg/ninja', img: 'hero/m_ninja_sengoku', who: '里的頭目', line: '你能走到這裡，路上的暗哨都看過你了。說吧。', items: [{ t: '會議・主命', node: 'hyojo-card' }, { t: '群雄版圖', node: 'guild-card' }, { t: '生涯路線', node: 'path-card' }, { t: '結緣', act: 'act_bond' }] },
    { id: 'hn_drill', hz: 'n', n: '修業場', ic: '🎯', bg: '../../bg/tac_bamboo', img: 'hero/f_ninja_sengoku', who: '上忍', line: '聲音太重。再走一遍，這次別讓竹葉動。', items: [{ t: '忍術修練', node: 'sato-card' }, { t: '修行', act: 'act_train' }, { t: '切磋（三招對決）', node: 'san-card', sn: 'fun' }] },
    { id: 'hn_kaji', hz: 'n', n: '忍具鍛冶', ic: '🔨', bg: 'bg_smithy_jp', kp: 'keeper_smithy_jp', who: '忍具匠', line: '苦無要輕，鎖鎌要沉。你用哪一隻手？', items: [{ t: '裝備', tab: 'equip' }] },
    { id: 'hn_yaku', hz: 'n', n: '藥草小屋', ic: '🌿', bg: 'bg_clinic_jp', kp: 'keeper_clinic_jp', who: '藥師', line: '救人的藥跟害人的藥，常常是同一把草。', items: [{ t: '調藥', node: 'med-card' }, { t: '調養（30 貫）', act: 'rest' }] },
    { id: 'hn_yado', hz: 'n', n: '忍宿', ic: '🏮', bg: 'bg_tavern_jp', kp: 'keeper_tavern_jp', who: '忍宿女將', line: '外頭的人都當這裡是普通的山家。要歇腳，還是要差事？', items: [{ t: '接工作・投宿', node: 'job-card' }, { t: '依賴・酒宴', node: 'san-card', sn: 'req' }, { t: '人物名鑑', tab: 'dex' }] },
    { id: 'hp_head', hz: 'p', hd: 'pirate', n: '大將館', ic: '🚩', bg: '../../bg/pirate', img: 'hero/m_pirate_sengoku', who: '海賊大將', line: '這片海上的船，掛什麼旗都得先問過我。', items: [{ t: '會議・主命', node: 'hyojo-card' }, { t: '群雄版圖', node: 'guild-card' }, { t: '生涯路線', node: 'path-card' }, { t: '結緣', act: 'act_bond' }] },
    { id: 'hp_dock', hz: 'p', n: '船塢', ic: '⛵', bg: 'bg_port_jp', kp: 'keeper_port_jp', who: '船大工', line: '龍骨昨天才上過油。你要造新的，還是現在就出海？', items: [{ t: '船塢・海戰', node: 'sea-card' }] },
    { id: 'hp_bar', hz: 'p', n: '砦酒場', ic: '🍶', bg: 'bg_tavern_jp', kp: 'keeper_tavern_jp', who: '砦酒場女將', line: '剛靠岸的都往這裡擠。先喝一碗，話慢慢講。', items: [{ t: '接工作・投宿', node: 'job-card' }, { t: '賭場', node: 'bet-card' }, { t: '依賴・酒宴', node: 'san-card', sn: 'req' }, { t: '人物名鑑', tab: 'dex' }] },
    { id: 'hp_shou', hz: 'p', n: '交易所', ic: '💰', bg: 'bg_merchant_jp', kp: 'keeper_merchant_jp', who: '荷主', line: '貨從哪裡來的，別問。價錢倒是可以談。', items: [{ t: '店舖買賣', tab: 'shop' }, { t: '經商', act: 'act_trade' }] },
    { id: 'hp_gun', hz: 'p', n: '鐵砲藏', ic: '💥', bg: 'bg_smithy_jp', kp: 'keeper_smithy_jp', who: '砲術頭', line: '火藥怕潮，人怕火藥。看可以，煙管先放下。', items: [{ t: '馬市與鐵砲舖', node: 'arms-card' }, { t: '裝備', tab: 'equip' }] },
    { id: 'h_out', hz: 'np', n: '望樓・出口', ic: '🗼', items: [] }
  ];
  var YUYA = { n: '湯屋', ic: '♨️', bg: '../../bg/dlg_tea', kp: '../town/folk/innmaid_f_young', who: '湯屋女將', line: '水正熱呢，先沖一沖再下去喔。', items: [{ t: '泡湯', node: 'kuge-card' }] };
  function hz() { return window.V7Land && G && G.state ? V7Land.hide(G.state) : null; }
  function fac(i) { var f = FAC[i], hd = f.hd && hz() && V7Guild.headOf(G.state, f.hd, hz().k); if (hd && hd.name === V7Hero.name()) return Object.assign({}, f, { who: f.hz === 'n' ? '里的老僕' : '老水夫', line: '您回來了。這幾日都平安，大家等您拿主意。', img: null, kp: '../town/folk/' + (f.hz === 'n' ? 'elder_man' : 'fisherman_m_mid') }); if (hd) return Object.assign({}, f, { who: hd.name, url: hd.id && V7Axis.face(hd.id) }); if (f.hz) return f; var k = G && G.state && G.state.flags.kuni || 0; return f.id === 'kuge' && !V7Yoko.capital(k) ? Object.assign({}, f, YUYA) : f; }
  var NPC_LINES = ['聽說道場最近來了位厲害的師範。', '商家的行情每月不同，早買早賺。', '茶室的茶會能結交不少名士。', '妖魔城夜裡有狐火，千萬別靠近。', '想升官，就得多立戰功啊。', '鍛冶屋的新刀，鋒利得很。', '學問所的先生說，智謀比刀劍更長久。', '清洲城的評定又要開了。', '醫館的藥膳很補，十來天就能恢復精神。'];
  // v7.16：CMD-240 長街景（3840×1080，晝夜門位對齊）＋走路小人（1280×256，5 格：站立＋走路 4 格，面向右，腳底 y=248）
  // [圖示, 店名, 店主稱呼, 台詞]；店內背景與店主改用既有 bg_*_cn／keeper_*_cn
  var CN_FAC = { sakaba: ['🍶', '酒肆', '酒肆老闆娘', '客官裡邊請！南來北往的消息，都在這壺酒裡。'], dojo: ['🥋', '武館', '武館教頭', '想練武、拜師還是切磋？先讓我看看你的底子。'], gaku: ['📜', '書院', '書院夫子', '讀書明理，學藝求精，都急不得。'], cha: ['🍵', '茶樓', '茶樓掌櫃', '坐下喝盞茶，天下英雄多半在這裡相識。'], kaji: ['🔨', '鐵匠鋪', '鐵匠師傅', '好兵器要配好手，看看要換什麼？'], shou: ['💰', '商號', '商號掌櫃', '歡迎！各州行情天天不同，可要看準了。'], iyaku: ['🌿', '藥鋪', '坐堂大夫', '身子是本錢，抓幾帖藥，靜養十日吧。'], jisha: ['☯️', '道觀', '觀中道長', '近來妖氣不寧，出行之前，先來上一炷香。'], shiro: ['🏛️', '郡府', '郡府主簿', '太守有令，請入堂議事。'], kome: ['🌾', '糧行', '糧行掌櫃', '米價一天一個樣，看準了再下手。', 'brewer'], uma: ['🐎', '馬市', '馬販', '別站後面！要看馬，從前面來。', 'ranger'], kuge: ['🎐', '名士宅', '名士', '遠道而來，先坐下聽一曲吧。', 'gentryman'], yuya: ['♨️', '浴堂', '浴堂老闆娘', '水正熱呢，先沖一沖再下去。', 'innkeeper'], minka: ['🏡', '民居', '阿婆', '哎呀，是你啊。進來坐，鍋裡還有熱湯。', 'oldwoman'] };
  var LONG = { w: 5440, h: 1080, doors: [1865, 2272, 2688, 3116, 3558, 3950, 4326, 4760, 5190, 0, 140, 540, 974, 1402], road: [875, 1010] };
  var SPR = '../assets/art2/town/sprites/', FOLK = '../assets/art2/town/folk/';
  // v7.19 城下町居民 40 位（CMD-223 B33～B36 立繪）：[立繪檔, 走路小人, 稱呼, 台詞]
  var FOLKS = [
    ['farmer_m_young', 'npc_farmer', '年輕農夫', '今年的稻子長得不錯，就怕又打仗。'], ['farmer_f_mid', 'npc_farmer', '農婦', '田裡的活一刻也停不得，孩子還等著吃飯。'], ['farmer_m_elder', 'npc_farmer', '老農', '我年輕時也扛過槍，後來還是回來種田。'],
    ['merchant_m_rich', 'npc_merchant', '豪商', '津島來的貨，價錢好商量。'], ['merchant_f_tea', 'npc_merchant', '茶屋老闆娘', '進來喝杯茶吧，今天的糰子剛蒸好。'], ['peddler_m_young', 'npc_merchant', '行腳商人', '從堺一路走來，腳都磨破了。'],
    ['monk_m_elder', 'npc_monk', '老僧', '世道再亂，心也要靜。'], ['monk_m_young', 'npc_monk', '小沙彌', '師父說夜裡別一個人走山路。'], ['miko_f_young', 'npc_miko', '巫女', '神社的燈籠最近總是自己熄滅……'], ['miko_f_elder', 'npc_miko', '老巫女', '妖氣一年比一年重，要小心啊。'],
    ['ronin_m_mid', 'npc_ronin', '浪人', '只要給飯吃，我這把刀就借你。'], ['ronin_f_young', 'npc_ronin', '女武者', '別看我是女子，劍可不比男人慢。'], ['blacksmith_m_mid', 'npc_artisan', '鐵匠', '好刀要打七天七夜，急不得。'], ['carpenter_m_young', 'npc_artisan', '木匠', '城裡到處在修，木工忙不過來。'],
    ['potter_m_elder', 'npc_artisan', '老陶匠', '茶碗的好壞，看的是窯火。'], ['weaver_f_young', 'npc_miko', '織女', '這匹布要送去城裡給奧方大人。'], ['herbalist_m_elder', 'npc_artisan', '採藥人', '山裡的草藥，十種有三種能救命。'], ['fisherman_m_mid', 'npc_artisan', '漁夫', '今早網到一條大鯛，可惜被貓叼走了。'],
    ['child_boy', 'npc_child', '男孩', '大哥哥，聽說妖怪晚上會出來喔！'], ['elder_woman', 'npc_miko', '老婆婆', '你這孩子長得真結實，多吃點。'], ['guard_m_mid', 'npc_ronin', '足輕', '輪班站崗，腿都站麻了。'], ['innkeeper_m_mid', 'npc_merchant', '旅籠老闆', '客人要住店嗎？今晚還有空房。'],
    ['innmaid_f_young', 'npc_miko', '旅籠女侍', '熱水已經燒好了，請慢用。'], ['brewer_m_elder', 'npc_merchant', '釀酒師', '今年的新酒，香得連狐狸都來偷喝。'], ['scholar_m_mid', 'npc_samurai', '儒者', '讀書明理，才不會被世道牽著走。'], ['biwa_m_elder', 'npc_monk', '琵琶法師', '我來唱一段平家物語給你聽吧。'],
    ['dancer_f_young', 'npc_miko', '舞者', '祭典那天，我要在神前跳扇舞。'], ['hunter_m_mid', 'npc_ronin', '獵人', '山裡最近有奇怪的腳印，不像熊。'], ['woodcutter_m_mid', 'npc_artisan', '樵夫', '北邊的林子砍不得，說是山神住的地方。'], ['courier_m_young', 'npc_artisan', '飛腳', '急件！讓一讓，讓一讓！'],
    ['cook_m_mid', 'npc_merchant', '廚子', '肚子餓了吧？我的饅頭一個三文。'], ['baker_f_young', 'npc_merchant', '糰子屋姑娘', '三色糰子，春天限定喔。'], ['fortuneteller_m_elder', 'npc_monk', '卜者', '讓老夫替你卜一卦，看看你的前程。'], ['noble_m_mid', 'npc_samurai', '公家', '京都的風雅，這裡可學不來。'],
    ['noble_f_mid', 'npc_miko', '公家夫人', '這把扇子是從京都帶來的。'], ['dockworker_m_mid', 'npc_artisan', '搬運工', '一袋米五十斤，一天扛一百袋。'], ['lanternmaker_m_elder', 'npc_artisan', '燈籠師傅', '燈籠點得亮，妖怪就不敢靠近。'], ['swordsmith_m_mid', 'npc_artisan', '刀工', '這把刀還差最後一次淬火。'],
    ['child_girl', 'npc_child', '女孩', '我的手鞠是奶奶做的，漂亮吧！'], ['elder_man', 'npc_farmer', '長老', '老夫活了七十年，什麼沒見過。']
  ];
  // v7.72 中原町民 40 位（CMD-244 立繪＋漢代走路小人）：[立繪檔, 走路小人, 稱呼, 台詞]
  var FOLK_CN = '../assets/art2/town/folk_cn/', FOLKS_CN = [["farmer", "npc_cn_farmer", "農夫", "今年雨水勻，麥穗長得比往年飽滿。"], ["farmwoman", "npc_cn_farmer", "農婦", "趁天未黑，還得把曬穀場的粟收完。"], ["oldfarmer", "npc_cn_farmer", "老農", "亂世裡有口安穩飯吃，便是福氣。"], ["richmerchant", "npc_cn_merchant", "豪商", "洛陽絲路一開，貨價一日三變。"], ["teahousemistress", "npc_cn_merchant", "茶樓老闆娘", "客官歇歇腳，剛沏好的雲霧茶。"], ["peddler", "npc_cn_merchant", "行腳商", "南來北往捎消息，也順帶賣些銅鏡。"], ["daoist", "npc_cn_daoist", "道士", "乾坤動盪，山中紫氣漸向東南聚。"], ["youngdaoist", "npc_cn_daoist", "小道童", "師父說符紙要晾乾才靈驗呢。"], ["ranger", "npc_cn_xia", "游俠", "路見不平拔刀助，何必問我姓名。"], ["swordswoman", "npc_cn_xia", "女俠", "城西黑夜常有盜匪，少走為妙。"], ["blacksmith", "npc_cn_artisan", "鐵匠", "官軍急催軍械，爐火三天沒熄了。"], ["carpenter", "npc_cn_artisan", "木匠", "這梁木用的是上好楠木，百年不朽。"], ["potter", "npc_cn_artisan", "陶匠", "剛出窯的青瓷盞，釉色像春水一樣。"], ["weaver", "npc_cn_artisan", "織女", "蜀錦織得細密，商隊都搶著收。"], ["herbalist", "npc_cn_farmer", "採藥人", "深山崖壁有靈芝，採時得繫牢麻繩。"], ["fisherman", "npc_cn_farmer", "漁夫", "江面起霧了，今日魚群游得特別淺。"], ["boy", "npc_cn_child", "男孩", "將軍！我也想學你拿長槍保家園！"], ["girl", "npc_cn_child", "女孩", "娘親說街口賣的糖葫蘆最甜了。"], ["oldwoman", "npc_cn_farmer", "老婆婆", "願蒼天保佑，今年別再起兵戈了。"], ["villageelder", "npc_cn_scholar", "鄉老", "守住鄉里井灶，百姓才算有個家。"], ["yellowturbanremnant", "npc_cn_soldier", "黃巾殘部", "俺們早放下刀了，只想種地養娃。"], ["commanderyguard", "npc_cn_soldier", "郡兵", "入城請先亮過路憑證，莫要喧嘩。"], ["innkeeper", "npc_cn_merchant", "客棧掌櫃", "天字號上房剛掃乾淨，您請上樓。"], ["waiter", "npc_cn_merchant", "店小二", "客官，醬牛肉與溫酒這就給您上來！"], ["brewer", "npc_cn_artisan", "釀酒師", "新開封的杜康老酒，隔巷都聞得到。"], ["confucianscholar", "npc_cn_scholar", "儒生", "書院明日開講春秋，歡迎旁聽。"], ["storyteller", "npc_cn_scholar", "說書人", "且聽下回分解，虎牢關前風雲起！"], ["dancer", "npc_cn_xia", "舞姬", "水袖一拂散去塵煙，願君展顏。"], ["hunter", "npc_cn_xia", "獵戶", "北山雪厚，昨日還看見野豬蹄印。"], ["woodcutter", "npc_cn_farmer", "樵夫", "斧刃磨快些，上山好砍一捆硬柴。"], ["courier", "npc_cn_soldier", "驛卒", "八百里急報！前面行人快讓道！"], ["cook", "npc_cn_artisan", "廚子", "火候差一分，肉湯就少一分鮮味。"], ["cakegirl", "npc_cn_merchant", "餅鋪姑娘", "剛出爐的胡麻燒餅，脆香又管飽。"], ["fortuneteller", "npc_cn_daoist", "算命先生", "閣下眉間帶英氣，近來必有奇遇。"], ["gentryman", "npc_cn_scholar", "士族", "亂世須重禮法，家族方可長存。"], ["gentrylady", "npc_cn_scholar", "士族夫人", "坊間新到的螺子黛，色澤頗雅緻。"], ["dockworker", "npc_cn_artisan", "碼頭力夫", "這艘糧船剛靠岸，大夥加把勁卸貨！"], ["lanternmaker", "npc_cn_artisan", "燈籠師傅", "竹骨繃緊些，夜市風大也吹不破。"], ["caster", "npc_cn_artisan", "鑄匠", "銅鼎講究紋理清晰，半分馬虎不得。"], ["shepherdboy", "npc_cn_child", "牧童", "牛兒慢點走，前面溪水涼快得很！"]];
  // v7.86 里與砦的人
  var NJ = '../../hero/m_ninja_sengoku', NF = '../../hero/f_ninja_sengoku', PI = '../../hero/m_pirate_sengoku', PF = '../../hero/f_pirate_sengoku', FOLKS_H = {
    n: [[NJ, 'npc_ninja', '下忍', '昨夜走了十二里，鞋底又磨穿了。'], [NF, 'npc_ninja', '女忍', '看見我了？那是我讓你看見的。'], [NJ, 'npc_ninja', '暗哨', '你一進竹林，我們就數過你的步子。'], ['herbalist_m_elder', 'npc_artisan', '採藥人', '附子要秋天挖，毒性才穩。'], ['farmer_f_mid', 'npc_farmer', '里人', '白天種田，夜裡的事你別問。'], ['child_boy', 'npc_child', '見習', '我能在水裡憋氣數到兩百了！'], ['elder_man', 'npc_farmer', '里的長老', '能活著回來的，才叫好忍者。'], ['hunter_m_mid', 'npc_ronin', '山民', '陷阱都插了草標，看仔細再踩。']],
    p: [[PI, 'npc_pirate', '水夫', '東風一轉，明早就能出港。'], [PF, 'npc_pirate', '女舵手', '這一帶的暗礁，我閉著眼都繞得過。'], [PI, 'npc_pirate', '船頭', '交過帆別錢的船，我們可是一路護送。'], ['fisherman_m_mid', 'npc_artisan', '漁夫', '今天的潮急，網撒下去就歪了。'], ['dockworker_m_mid', 'npc_artisan', '搬運工', '這箱是砂糖，那箱……你當沒看見。'], ['carpenter_m_young', 'npc_artisan', '船匠', '船底長了藤壺，得刮乾淨才跑得快。'], ['cook_m_mid', 'npc_merchant', '伙夫', '船上三天，砦裡一鍋魚湯就補回來了。'], ['child_girl', 'npc_child', '女孩', '爹說等我會打十種繩結，就帶我上船。']] };
  var NPC_LINES_CN = ['聽說武館新來的教頭，連郡兵都打不過他。', '各州行情天天在變，商號掌櫃最清楚。', '茶樓裡常有名士高談闊論。', '城外山中夜裡有妖光，千萬別靠近。', '想出人頭地，就得投靠明主、多立戰功。', '鐵匠鋪新鑄的環首刀，鋒利得很。', '書院夫子說，讀書明理才是長久之道。', '太守又要召人入郡府議事了。', '藥鋪的大夫醫術高明，靜養十來天就好。'];
  function sprCn(s) { return { npc_samurai: 'npc_cn_soldier', npc_ronin: 'npc_cn_xia', npc_monk: 'npc_cn_daoist', npc_merchant: 'npc_cn_merchant', npc_farmer: 'npc_cn_farmer', npc_artisan: 'npc_cn_artisan', npc_child: 'npc_cn_child' }[s] || s; }
  function sprOf(c) { var t = (c.tag || '') + (c.name || ''); return /僧|法主|寺|上人/.test(t) ? 'npc_monk' : /商|納屋/.test(t) ? 'npc_merchant' : /姬|正室|賢母|女|夫人|殿（|御前/.test(t) ? 'npc_miko' : /劍豪|浪人|忍|傭兵/.test(t) ? 'npc_ronin' : 'npc_samurai'; }
  var W = { H: 420, tile: 0, tiles: 4, w: 0 }, hero = { x: 300, y: 0, tx: 300, ty: 0, face: 1, moving: false, el: null }, npcs = [], facX = [], inFac = null, moved = [], lastMonth = null, raf = 0, hudSel = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tod() { var m = st ? st.month : 4; return ['朝', '晝', '黃昏', '夜'][m % 4]; } // v7.16：依月份輪替朝／晝／黃昏／夜（v6 城下町也有四個時段）
  function night() { return tod() === '夜'; }
  function sceneKey() { return tod() + season(); }
  function awayKuni() { var k = window.V7Map && window.V7Map.kuni && window.V7Map.kuni(); return k && k.i !== 0 ? k : null; }
  function season() { var m = st ? st.month : 4; return m >= 3 && m <= 5 ? '春' : m >= 6 && m <= 8 ? '夏' : m >= 9 && m <= 11 ? '秋' : '冬'; }

  function css() {
    var s = document.createElement('style');
    s.textContent = '.scene{grid-column:1/-1;padding:10px 12px;margin-bottom:16px}.sc-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}.sc-top .sc-hud{flex:1 1 240px;font-size:13px;color:#5a4a2e}' +
      '.sc-top button.on{background:#8a6d3b;color:#fff}body.scene-mode .grid{display:none}' +
      '.tw-vp{position:relative;height:420px;overflow-x:auto;overflow-y:hidden;border-radius:10px;border:2px solid #6b5630;background:#222;scrollbar-width:thin;-webkit-overflow-scrolling:touch}' +
      '.tw-world{position:relative;height:420px;cursor:pointer;user-select:none;-webkit-user-select:none}.tw-tile{position:absolute;top:0;height:420px;background-size:cover;background-position:center}' +
      '.tw-sign{position:absolute;transform:translateX(-50%);background:linear-gradient(#7a5632,#5a3d22);color:#ffe9b0;border:2px solid #3a2614;border-radius:6px;padding:2px 9px;font-size:15px;font-weight:bold;white-space:nowrap;box-shadow:0 3px 6px rgba(0,0,0,.5);z-index:3}' +
      '.tw-sign small{display:block;font-size:10px;font-weight:normal;color:#e6cf99;text-align:center}.tw-sign:before{content:"";position:absolute;left:50%;top:-12px;width:2px;height:12px;background:#3a2614}' +
      '.tw-door{position:absolute;transform:translateX(-50%);width:54px;height:26px;border-radius:50%;background:radial-gradient(rgba(255,220,120,.85),rgba(255,200,80,0) 70%);z-index:2;animation:twp 1.8s ease-in-out infinite}' +
      '.tw-fig{position:absolute;transform-origin:50% 100%;pointer-events:auto;z-index:4;transition:none}.tw-fig img{display:block;height:100%;width:auto;filter:drop-shadow(0 4px 3px rgba(0,0,0,.45))}.tw-fig.walk img{animation:twb .38s ease-in-out infinite}' +
      '.tw-fig.spr i{display:block;width:100%;height:100%;background-size:500% 100%;background-repeat:no-repeat;filter:drop-shadow(0 3px 2px rgba(0,0,0,.4))}.tw-fig.spr.walk i{animation:none}.tw-fig.hero{z-index:5}.tw-fig .tw-nm{position:absolute;left:50%;transform:translateX(-50%);top:-16px;font-size:11px;color:#fff;background:#0009;border-radius:8px;padding:0 6px;white-space:nowrap}' +
      '.tw-folk{float:left;width:60px;height:90px;object-fit:cover;object-position:top;margin:0 7px 2px 0;border-radius:6px;border:1px solid #b8a273;background:#f4ecd8}.tw-say{position:absolute;z-index:9;max-width:240px;background:#fffdf3;color:#333;border:2px solid #6b5630;border-radius:10px;padding:5px 9px;font-size:13px;line-height:1.5;box-shadow:0 3px 8px rgba(0,0,0,.4)}.tw-night{position:absolute;inset:0;pointer-events:none;background:rgba(20,30,80,.12);z-index:6}' +
      '.tw-int{position:relative;border-radius:10px;overflow:hidden;border:2px solid #6b5630;min-height:300px;background:#222 center/cover}.tw-int .kp{position:absolute;right:2%;bottom:0;height:92%;filter:drop-shadow(0 4px 6px rgba(0,0,0,.6))}.tw-int .kp img{height:100%;display:block}' +
      '.tw-int .dlg{position:absolute;left:3%;bottom:4%;width:min(60%,520px);background:rgba(255,250,235,.95);border:2px solid #6b5630;border-radius:10px;padding:8px 12px;font-size:15px;color:#333}.tw-int .dlg b{color:#8a3b1e}' +
      '.tw-intbody{margin-top:6px}#tw-msg{color:#a33;min-height:1.3em;font-size:14px;margin:4px 0}' +
      '.tw-banner{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);color:#fff;font-size:34px;letter-spacing:6px;animation:twf 1.4s ease forwards;pointer-events:none}' +
      '.tw-fx{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:7}.tw-fx span{position:absolute;top:-20px;animation:twfall linear infinite;opacity:.85}.tw-kuni{position:absolute;left:12px;top:10px;z-index:8;background:rgba(40,25,10,.75);color:#ffe9b0;padding:3px 12px;border-radius:8px;font-size:15px;font-weight:bold;pointer-events:none}' +
      '@keyframes twfall{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(60px,460px) rotate(300deg)}}@keyframes twfly{0%{top:70%;opacity:0}30%{opacity:1}100%{top:40%;transform:translateX(40px);opacity:0}}@keyframes twb{50%{transform:translateY(-5px)}}@keyframes twp{50%{opacity:.45}}@keyframes twf{0%{opacity:0}20%{opacity:1}80%{opacity:1}100%{opacity:0}}' +
      '#sc-loc{max-width:46vw}@media(max-width:700px){#sc-loc{font-size:12px;height:20px;padding:0 2px}.tw-vp,.tw-world,.tw-tile{height:360px}.tw-int .dlg{width:92%;bottom:2%;font-size:13px}.tw-int .kp{height:62%;opacity:.95}.tw-sign{font-size:13px}}';
    s.textContent += '.in-fac .sn-tb,.in-fac .tw-intbody .card>h2{display:none}.tw-fig.hero .tw-nm{background:#7a2a1a!important;color:#ffe9b0!important;border:1px solid #ffd97a}.tw-fig.hero{z-index:6}.st{position:absolute;inset:0;overflow:hidden;background:#d6c8aa}.st-wl{position:absolute;left:0;right:0;top:0;background-repeat:repeat-x}.st-bg,.st-rd{position:absolute;left:0;right:0;background-repeat:repeat-x}.st-bg{top:0}.st-s{position:absolute;display:block;pointer-events:none;max-width:none}.st.ni{filter:brightness(.46) saturate(.8)}.st-l{position:absolute;transform:translate(-50%,-50%);background:radial-gradient(closest-side,#ffb64d8c,#ff9a2e2e 55%,#0000);mix-blend-mode:screen;pointer-events:none}.sc-menu{position:relative}#sc-menu-b{white-space:nowrap}#sc-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:30;display:grid;gap:4px;min-width:130px;background:#1d140cf5;border:1px solid #a9843f;border-radius:8px;padding:8px}#sc-menu[hidden]{display:none}' +
      'body.mp-full .tw-vp{position:absolute;inset:0;height:auto;border:0;border-radius:0;scrollbar-width:none}body.mp-full .tw-vp::-webkit-scrollbar{display:none}body.mp-full .tw-world,body.mp-full .tw-tile{height:100%}body.mp-full .tw-kuni{position:fixed;top:auto;margin-top:0;z-index:12;font-size:16px;border:1px solid #a9843f}body.mp-full .tw-sign{font-size:17px;padding:4px 12px;border-color:#c9a24a}body.mp-full .tw-sign small{font-size:12px}body.mp-full .tw-fig .tw-nm{font-size:13px;top:-18px;padding:1px 8px}body.mp-full .tw-say{font-size:16px;max-width:320px}' +
      'body.mp-full #tw-log{position:absolute;left:10px;bottom:10px;z-index:8;max-width:min(640px,calc(100% - 20px));box-sizing:border-box;background:#1d140cd0;color:#f4ead6!important;border-radius:8px;padding:7px 12px;font-size:14px!important;line-height:1.55;pointer-events:none}body.mp-full #tw-log:empty,body.mp-full #tw-msg:empty{display:none}body.mp-full #tw-vp~#tw-msg{position:absolute;left:10px;bottom:100px;z-index:8;background:#fff8e8;border-radius:6px;padding:4px 10px;margin:0}' +
      'body.mp-full #sc-view.in-fac{display:grid;grid-template-columns:minmax(0,42%) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto;column-gap:0;background:#120c07}body.mp-full .in-fac .tw-int{position:absolute;inset:0;border:0;border-radius:0;min-height:0}body.mp-full .in-fac .tw-int:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0000 30%,#0009 60%)}body.mp-full .in-fac .tw-int .kp{left:1%;right:auto;height:min(78%,42vw);z-index:0}body.mp-full .in-fac .tw-int .dlg{left:14px;bottom:14px;width:calc(42% - 28px);z-index:2;box-sizing:border-box;background:#1d140ce8;color:#f7edd8;border-color:#a9843f;font-size:17px;line-height:1.6;padding:10px 16px}body.mp-full .in-fac .tw-int .dlg b{color:#ffd98a}' +
      'body.mp-full .in-fac>:not(.tw-int){grid-column:2;position:relative;z-index:2;margin:0 14px 0 0}body.mp-full .in-fac .fm{margin:12px 14px 8px 0;grid-row:1;display:flex;align-items:center;gap:12px}body.mp-full .in-fac.mn .fm{grid-row:1/4;display:block;align-self:center;max-height:100%;overflow:auto}body.mp-full .in-fac.mn .tw-intbody,body.mp-full .in-fac.mn #tw-msg{display:none}.fm h2{margin:0;color:#ffe3a0;font-size:24px;text-shadow:0 2px 5px #000}.mn .fm h2{margin:0 0 10px}.fm-g{display:grid;gap:8px;max-width:560px}.fm-g.two{grid-template-columns:1fr 1fr;max-width:none}.fm button{font-family:"Microsoft JhengHei",sans-serif;background:linear-gradient(90deg,#4b351cf2,#2c1f12e8);color:#fbf0d6;border:1px solid #b18a44;border-left:5px solid #d6a43c;border-radius:6px;padding:9px 16px;text-align:left;cursor:pointer;box-shadow:0 2px 6px #0008}.fm button:hover{background:linear-gradient(90deg,#7a5520,#4b351c)}.fm button b{display:block;font-size:19px}.fm button small{display:block;font-size:14px;color:#dccba4;line-height:1.45}.fm button.mr{border-left-color:#8a7a5a;background:#2a2016d9}#fm-b{margin-left:auto;font-size:16px;padding:7px 14px}body.mp-full .in-fac #tw-msg{grid-row:2}body.mp-full .in-fac .tw-intbody{grid-row:3}body.mp-full .in-fac>p{grid-row:4}body.mp-full .in-fac #tw-msg{color:#ffd9a0;font-size:16px;text-shadow:0 1px 3px #000}body.mp-full .in-fac .tw-intbody{overflow:auto;min-height:0;background:#fffaf0f7;color:#2a1f14;border:2px solid #a9843f;border-radius:10px;padding:12px 16px;font-size:16px;line-height:1.65;-webkit-overflow-scrolling:touch;align-self:start;max-height:100%;box-sizing:border-box}body.mp-full .in-fac .tw-intbody button:not([class]),body.mp-full .in-fac .tw-intbody select{font:15px "Microsoft JhengHei",sans-serif;padding:6px 11px;margin:2px;border:1px solid #b08d4a;border-radius:6px;background:linear-gradient(#fffdf6,#f1e4c4);color:#3a2412;cursor:pointer}body.mp-full .in-fac .tw-intbody button:disabled{opacity:.5;cursor:default}body.mp-full .in-fac .tw-intbody .card{border:0;box-shadow:none;padding:0;margin:0;background:none}body.mp-full .in-fac>p{padding:10px 0 12px}' +
      '@media(max-width:760px),(max-aspect-ratio:1/1){body.mp-full #sc-view.in-fac{grid-template-columns:100%;grid-template-rows:27dvh auto auto minmax(0,1fr) auto}body.mp-full .in-fac .tw-int{inset:0 0 auto 0;height:calc(27dvh + 20px)}body.mp-full .in-fac .tw-int:after{background:linear-gradient(#0000 60%,#120c07)}body.mp-full .in-fac .tw-int .kp{left:auto;right:2%;height:96%}body.mp-full .in-fac .tw-int .dlg{width:62%;left:8px;bottom:24px;font-size:14px;padding:6px 10px;line-height:1.45}body.mp-full .in-fac>:not(.tw-int){grid-column:1;margin:0 8px}body.mp-full .in-fac #tw-msg{grid-row:3}body.mp-full .in-fac .tw-intbody{grid-row:4}body.mp-full .in-fac>p{grid-row:5}body.mp-full .in-fac .fm{grid-row:2;margin:6px 8px}body.mp-full .in-fac.mn .fm{grid-row:2/5;align-self:start}.fm h2{font-size:20px}.fm-g.two{grid-template-columns:1fr 1fr}.fm button{padding:8px 11px}.fm button b{font-size:17px}.fm button small{font-size:13px}body.mp-full .in-fac .tw-intbody{padding:10px 11px;font-size:15px}body.mp-full .in-fac>p{padding:6px 0 8px}body.mp-full .tw-sign{font-size:15px}body.mp-full #tw-log{font-size:13px!important}}';
    document.head.appendChild(s);
  }
  /* v7.83 日本的街景：一棟棟店照各城自己的順序排，後面是當地的遠景。圖由 tools/street_data.py 產生。[圖, 寬, 門的位置, FAC 編號] */
  var SHOP = [['sakaba', 544, 265, 0], ['dojo', 444, 208, 1], ['gaku', 540, 292, 2], ['cha', 410, 200, 3], ['kaji', 460, 240, 4], ['shou', 410, 244, 5], ['iyaku', 424, 218, 6], ['jisha', 462, 262, 7], ['kome', 410, 166, 10], ['uma', 462, 202, 11], ['yuya', 410, 210, 12], ['minka', 540, 248, 13]], CASTLE = ['shiro', 520, 270, 8];
  var VIEW = { 5: 'volcano', 8: 'miyako', 9: 'miyako', 12: 'fuji', 14: 'fujisea', 15: 'fujisea' }, SEAT = { 3: 1, 4: 1, 6: 1, 7: 1, 10: 1, 26: 1, 27: 1, 31: 1, 32: 1, 33: 1, 35: 1, 39: 1, 40: 1, 41: 1, 42: 1, 43: 1 }, ST = null;
  /* v7.86 中原的店：同一套組法，圖由 tools/street_cn.py 產生；忍里、海賊砦的零件由 tools/street_hide.py 產生 */
  var SHOPC = [['cn_sakaba', 418, 193, 0], ['cn_dojo', 502, 249, 1], ['cn_gaku', 517, 258, 2], ['cn_cha', 404, 196, 3], ['cn_kaji', 422, 207, 4], ['cn_shou', 448, 224, 5], ['cn_iyaku', 424, 210, 6], ['cn_jisha', 396, 198, 7], ['cn_kome', 448, 224, 10], ['cn_uma', 414, 178, 11], ['cn_yuya', 404, 208, 12], ['cn_minka', 418, 225, 13]], CASTLEC = ['cn_shiro', 466, 232, 8];
  var VIEWC = { 20: 'palace', 23: 'palace', 45: 'palace', 52: 'palace', 46: 'loess', 47: 'loess', 48: 'loess', 53: 'loess', 17: 'karst', 19: 'karst', 56: 'karst', 51: 'plain', 57: 'plain', 58: 'plain' };
  var HID = { n: { L: [['dojo', 'hn_head'], ['hd_drill', 'hn_drill'], ['kaji', 'hn_kaji'], ['gaku', 'hn_yaku'], ['sakaba', 'hn_yado']], bg: 'take', rd: ['hd_road_n', 1400] }, p: { L: [['dojo', 'hp_head'], ['hd_fune', 'hp_dock'], ['sakaba', 'hp_bar'], ['shou', 'hp_shou'], ['kaji', 'hp_gun']], bg: 'ura', rd: ['hd_road_p', 1080] } }, SZ = { hd_drill: [460, 165], hd_fune: [760, 380], hd_yagura: [250, 125] };
  function hideStreet(h, cn, rnd) {
    var D = HID[h.t], L = D.L.slice(), ids = FAC.map(function (f) { return f.id; }), i, j, t, x = 20, o = [], X = {}, sz = function (n) { return SZ[n] || (cn ? SHOPC : SHOP).filter(function (b) { return b[0] === (cn ? 'cn_' : '') + n; })[0].slice(1); };
    for (i = L.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = L[i]; L[i] = L[j]; L[j] = t; } L.unshift(['hd_yagura', 'h_out']);
    L.forEach(function (b, n) { var z = sz(b[0]); if (n) { var g = 40 + Math.floor(rnd() * 120); if (h.t === 'n' && rnd() < 0.7) o.push(['tree', x + g / 2 - 110, 206, 0.9 + rnd() * 0.3, 't']); x += g; } o.push([(SZ[b[0]] || !cn ? '' : 'cn_') + b[0], x, z[0], 1]); X[ids.indexOf(b[1])] = x + z[1]; x += z[0]; });
    return { L: o, x: X, w: x + 40, bg: D.bg, rd: D.rd, wl: ['hd_wall', 480] };
  }
  function street() {
    var k = G.state.flags.kuni || 0, q = V7Kuni.K && V7Kuni.K.by[k]; if (!q) return null; var cn = q.land === 'cn', hh = hz(), mk = V7Land.mach(G.state), town = mk != null, sd = k * 7919 + (town ? 104729 : k === 0 ? String(G.state.locationId || '').length * 977 + String(G.state.locationId || '').charCodeAt(4) * 31 : 0) + 17;
    function rnd() { sd = (sd * 16807 + 11) % 2147483647; return sd / 2147483647; } for (var j = 0; j < 5; j++) rnd();
    if (hh) return hideStreet(hh, cn, rnd); var L = (cn ? SHOPC : SHOP).slice(), i, t, o = [], x = 20, X = {}; for (i = L.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = L[i]; L[i] = L[j]; L[j] = t; } if (!town) L.push(cn ? CASTLEC : CASTLE);
    L.forEach(function (b, n) { if (n) { var gap = 6 + Math.floor(rnd() * 70); if (rnd() < 0.62) { var ts = 0.74 + rnd() * 0.36, tn = cn ? (rnd() < 0.55 ? ['cn_willow', 214, 1.1] : ['cn_pine', 148, 1.2]) : ['tree', 206, 1]; ts *= tn[2]; o.push([tn[0], x + gap / 2 - tn[1] / 2 * ts + (rnd() - 0.5) * 60, tn[1], ts, 't']); } x += gap; } o.push([b[0], x, b[1], 1]); X[b[3]] = x + b[2]; x += b[1]; });
    var bg = cn && VIEWC[k] || VIEW[k] || (SEAT[k] || q.ter === '沿海' ? 'coast' : q.ter === '雪國' ? 'snow' : q.ter === '山地' ? 'mount' : cn ? 'cn_hill' : 'plain'); if (town && !cn && /^(plain|mount)$/.test(bg) && /湊|津|浦|港|泊|關|濱/.test(V7Land.machiName(mk))) bg = 'coast'; if (k === 0 && G.state.locationId === 'loc_tsushima') bg = 'coast'; if (k === 0 && G.state.locationId === 'loc_inuyama') bg = 'mount';
    return { L: o, x: X, w: x + (town || cn ? 20 : 0), bg: bg, rd: cn ? ['cn_road', 1200] : ['road', 1400], wl: cn ? ['cn_wall', 340] : ['wall', 480] };
  }
  function streetHtml() {
    var z = W.H / 1080, P = '../assets/art2/town/st/', n = night(), h = '<div class="st-bg" id="st-bg" style="height:' + 900 * z + 'px;background-image:url(' + P + 'bg_' + ST.bg + '.webp);background-size:' + 2400 * z + 'px ' + 900 * z + 'px"></div><div class="st-rd" style="top:' + 800 * z + 'px;height:' + 280 * z + 'px;background-image:url(' + P + ST.rd[0] + '.webp);background-size:' + ST.rd[1] * z + 'px ' + 280 * z + 'px"></div>';
    var wl = '<div class="st-wl" style="height:' + 900 * z + 'px;background-image:url(' + P + ST.wl[0] + '.webp);background-size:' + ST.wl[1] * z + 'px ' + 900 * z + 'px"></div>'; // 樹種在圍牆後面，只露出樹冠
    ST.L.slice().sort(function (a, b) { return (b[4] === 't') - (a[4] === 't'); }).forEach(function (b) { if (b[4] !== 't') { h += wl; wl = ''; } var H = 900 * z * b[3]; h += '<img class="st-s" alt="" draggable="false" src="' + P + b[0] + '.webp" style="left:' + b[1] * z + 'px;top:' + (b[4] === 't' ? 800 * z - H * 0.83 : 0) + 'px;height:' + H + 'px">'; });
    return '<div class="st' + (n ? ' ni' : '') + '">' + h + '</div>' + (n ? Object.keys(ST.x).map(function (i) { return '<i class="st-l" style="left:' + ST.x[i] * z + 'px;top:' + 700 * z + 'px;width:' + 460 * z + 'px;height:' + 420 * z + 'px"></i>'; }).join('') : '');
  }
  function layout() {
    var vp = $('tw-vp'); W.H = vp ? vp.clientHeight : 420; ST = street(); if (ST) { var z = W.H / 1080; W.tiles = 0; W.w = Math.round(ST.w * z); W.tile = W.w; facX = FAC.map(function (f, i) { return Math.round((ST.x[i] || 0) * z); }); return; } W.tiles = 1; W.tile = W.w = Math.round(W.H * LONG.w / LONG.h);
    facX = FAC.map(function (f, i) { return Math.round(LONG.doors[i] / LONG.w * W.w); });
  }
  function gy(y) { return W.H * (LONG.road[0] + (LONG.road[1] - LONG.road[0]) * y) / LONG.h; } // y: 0..1 ground depth
  function scaleAt(y) { return 0.9 + 0.2 * y; }

  function buildTown() {
    var host = $('sc-view'); host.classList.remove('in-fac'); host.innerHTML = '<div class="tw-vp" id="tw-vp"><div class="tw-world" id="tw-world"></div></div><p id="tw-msg"></p><div id="tw-log" style="font-size:12px;color:#665"></div>';
    layout();
    var wd = $('tw-world'); wd.style.width = W.w + 'px';
    // v7.23：CMD-243 中原長街景（門位與日本版相同），人在中原時改用 _cn 街景與漢代店名
    var akc = awayKuni(), cnT = !!(akc && akc.land === 'cn');
    var img = '../assets/art2/town/' + (night() ? 'town_night_xl' : 'town_day_xl') + (cnT ? '_cn' : '') + '.webp', h = '';
    if (ST) h += streetHtml(); for (var i = 0; i < W.tiles; i++) h += '<div class="tw-tile" style="left:' + i * W.tile + 'px;width:' + W.tile + 'px;background-image:url(' + img + ')"></div>';
    FAC.forEach(function (f, i) {
      f = fac(i); var cf = cnT && CN_FAC[f.n === '湯屋' ? 'yuya' : f.id]; if (f.hid || ST && ST.x[i] == null) return; h += '<div class="tw-sign" data-f="' + i + '" style="left:' + facX[i] + 'px;top:' + Math.round(W.H * 0.14) + 'px">' + (cf ? cf[0] + ' ' + cf[1] : f.ic + ' ' + f.n) + '<small>點此進入</small></div>';
      h += '<div class="tw-door" data-f="' + i + '" style="left:' + facX[i] + 'px;top:' + Math.round(gy(0.2) - 10) + 'px"></div>';
    });
    var TT = { 朝: 'rgba(255,236,190,.14)', 晝: 'rgba(0,0,0,0)', 黃昏: 'rgba(235,120,40,.26)', 夜: "rgba(16,28,96,.32)" }, se = season(), fx = '';
    var FX = { 春: ['#f7b6c8', '❀'], 秋: ['#d2691e', '❦'], 冬: ['#ffffff', '●'], 夏: night() ? ['#fff58a', '●'] : null }[se];
    if (FX) for (var q = 0; q < 22; q++) fx += '<span style="left:' + Math.round(Math.random() * 100) + '%;color:' + FX[0] + ';font-size:' + (se === '冬' || se === '夏' ? 5 + Math.random() * 5 : 10 + Math.random() * 8) + 'px;animation-duration:' + (6 + Math.random() * 7).toFixed(1) + 's;animation-delay:-' + (Math.random() * 12).toFixed(1) + 's' + (se === '夏' ? ';animation-name:twfly;text-shadow:0 0 6px #ff0' : '') + '">' + FX[1] + '</span>';
    var ak = awayKuni();
    wd.innerHTML = h + '<div class="tw-night" style="background:' + TT[tod()] + (tod() === '黃昏' ? ';mix-blend-mode:multiply' : '') + '"></div><div class="tw-fx">' + fx + '</div>' + (ak ? '<div class="tw-kuni">' + esc(ak.n) + '國・' + esc(ak.castle) + ' 城下</div>' : ''); var mk = window.V7Land && V7Land.mach(G.state); if (mk != null) { var tk = wd.querySelector('.tw-kuni') || document.createElement('div'); tk.className = 'tw-kuni'; tk.textContent = V7Kuni.K.by[mk].n + '國・' + V7Land.machiName(mk) + ' 町'; wd.appendChild(tk); } if (hz()) { var t2 = wd.querySelector('.tw-kuni') || document.createElement('div'); t2.className = 'tw-kuni'; t2.textContent = V7Kuni.K.by[hz().k].n + '國・' + V7Land.hideName(hz()); wd.appendChild(t2); }
    // 主角
    hero.y = hero.ty = 0.55; if (hero.x == null || hero.x > W.w) hero.x = hero.tx = facX[0] + 120;
    var hs = V7Hero.spr(); if (cnT && /^npc_/.test(hs)) hs = sprCn(hs); var HZ = hz(); hero.spr = 1; hero.el = fig('hero', SPR + hs + '.webp', window.V7Hero ? V7Hero.name() : '主角', 1); wd.appendChild(hero.el); place(hero);
    // 路人
    npcs = [];
    var ak = awayKuni(), cnL = !!(ak && ak.land === 'cn'), here = ak ? ak.n || ak.name : null;
    var chars0 = (G.data.characters || []).filter(function (c) { return artMap[c.id] && !(window.V7Hero && V7Hero.cid() === c.id) && (cnL ? c.world === '三國' : c.world !== '三國') && (cnL || !V7Era.on(G.state) || V7Kuni.kuniOf(c) === (G.state.flags.kuni || 0) || V7Kuni.affil(c) == null); }).sort(function (a, b) { var kk = G.state.flags.kuni || 0, eo = V7Era.on(G.state); return (eo && !cnL ? (V7Kuni.kuniOf(b) === kk) - (V7Kuni.kuniOf(a) === kk) : (here && b['初始據點'] === here) - (here && a['初始據點'] === here)) || (Math.random() - 0.5); }), chars = chars0.slice(0, 6);
    if (HZ) chars = chars0.filter(function (c) { return (HZ.t === 'n' ? /忍|伊賀|甲賀|風魔|透波/ : /水軍|海賊|九鬼/).test(c.tag || ''); }).slice(0, 4);
    chars.forEach(function (c, i) {
      var n = { c: c, x: W.w * (0.1 + 0.15 * i), y: 0.2 + Math.random() * 0.7, dir: i % 2 ? 1 : -1, lo: Math.max(80, W.w * (0.1 + 0.15 * i) - 300), hi: Math.min(W.w - 80, W.w * (0.1 + 0.15 * i) + 300), pause: 0, el: null };
      n.spr = 1; n.el = fig('npc', SPR + (HZ ? (HZ.t === 'n' ? 'npc_ninja' : 'npc_pirate') : cnL ? sprCn(sprOf(c)) : sprOf(c)) + '.webp', c.name, 1); n.el.dataset.n = i; wd.appendChild(n.el); npcs.push(n); place(n);
    });
    (HZ ? FOLKS_H[HZ.t] : cnL ? FOLKS_CN : FOLKS).slice().sort(function () { return Math.random() - 0.5; }).slice(0, 6).forEach(function (v, j) {
      var x0 = W.w * (0.08 + 0.16 * j), n = { c: { id: v[0], name: v[2], tag: HZ ? V7Land.hideName(HZ) : cnL ? '街坊' : '城下町', line: v[3], folk: (cnL && !HZ ? FOLK_CN : FOLK) + v[0] + '.webp' }, x: x0, y: 0.3 + Math.random() * 0.6, dir: j % 2 ? -1 : 1, lo: Math.max(80, x0 - 260), hi: Math.min(W.w - 80, x0 + 260), pause: 0, el: null, spr: 1 };
      n.el = fig('npc', SPR + v[1] + '.webp', v[2], 1); n.el.dataset.n = npcs.length; wd.appendChild(n.el); npcs.push(n); place(n);
    });
    wd.onclick = onWorld; if (ST) { var vp0 = $('tw-vp'), par = function () { var b = $('st-bg'); if (b) b.style.backgroundPositionX = Math.round(vp0.scrollLeft * 0.72) + 'px'; }; vp0.onscroll = par; par(); }
    $('tw-vp').scrollLeft = Math.max(0, hero.x - $('tw-vp').clientWidth / 2);
  }
  function fig(cls, src, name, spr) {
    var d = document.createElement('div'); d.className = 'tw-fig ' + cls + (spr ? ' spr' : ''); d.innerHTML = (spr ? '<i style="background-image:url(' + esc(src) + ')"></i>' : '<img src="' + esc(src) + '" alt="" draggable="false">') + '<span class="tw-nm">' + esc(name) + '</span>'; return d;
  }
  function place(o) {
    var s = scaleAt(o.y), el = o.el, hgt;
    if (o.spr) { // 256×256 格，腳底在 248
      hgt = Math.round(W.H * 0.24 * s); el.style.height = hgt + 'px'; el.style.width = hgt + 'px'; el.style.left = (o.x - hgt / 2) + 'px'; el.style.top = (gy(o.y) - hgt * 248 / 256) + 'px';
      var fr = o.walking ? 1 + Math.floor(performance.now() / 130) % 4 : 0; el.firstChild.style.backgroundPosition = (fr * 25) + '% 0';
    } else { hgt = Math.round(W.H * 0.36 * s); el.style.height = hgt + 'px'; el.style.width = Math.round(hgt * 2 / 3) + 'px'; el.style.left = (o.x - hgt / 3) + 'px'; el.style.top = (gy(o.y) - hgt) + 'px'; }
    el.firstChild.style.transform = 'scaleX(' + ((o.face || o.dir || 1) > 0 ? 1 : -1) + ')'; el.style.zIndex = 4 + Math.round(o.y * 10);
  }
  function say(x, y, text) {
    var wd = $('tw-world'); var old = wd.querySelector('.tw-say'); if (old) old.remove();
    var b = document.createElement('div'); b.className = 'tw-say'; b.innerHTML = text; b.style.left = Math.max(4, Math.min(W.w - 210, x - 100)) + 'px'; b.style.top = Math.max(4, y - (text.indexOf('tw-folk') >= 0 ? 120 : 90)) + 'px'; wd.appendChild(b);
    setTimeout(function () { if (b.parentNode) b.remove(); }, 4200);
  }
  function onWorld(e) {
    if (inFac != null) return;
    var wd = $('tw-world'), r = wd.getBoundingClientRect(), x = e.clientX - r.left, py = e.clientY - r.top;
    var sg = e.target.closest('.tw-sign,.tw-door'), nf = e.target.closest('.tw-fig.npc');
    if (sg) { var i = +sg.dataset.f; hero.tx = facX[i]; hero.ty = 0.2; hero.enter = i; hero.moving = true; return; }
    if (nf && nf.dataset.n != null) {
      var n = npcs[+nf.dataset.n], c = n.c, m = G.getState(); n.pause = 3.5;
      if (!c.folk && m && m.affinity && m.affinity[c.id] == null && G.getCharacterById && G.getCharacterById(c.id)) { m.affinity[c.id] = 5; try { G._pushLog && G._pushLog('在城下結識了' + c.name + '，可以在「結緣」拜訪。'); } catch (e) { } if (R) setTimeout(R, 0); }
      var tag = (c.tag || '').split('/').pop(), aw = awayKuni(), LL = aw && aw.land === 'cn' ? NPC_LINES_CN : NPC_LINES, l = LL[(c.id.length * 7 + (m ? m.month : 1) + +nf.dataset.n) % LL.length];
      say(n.x, gy(n.y) - W.H * 0.26, (c.folk ? '<img class="tw-folk" src="' + esc(c.folk) + '" alt="">' : '') + '<b>' + esc(c.name) + '</b>（' + esc(tag) + '）<br>「' + esc(c.line || c['台詞'] || l) + '」');
      return;
    }
    hero.enter = null; hero.tx = Math.max(60, Math.min(W.w - 60, x)); hero.ty = Math.max(0.05, Math.min(1, (py - gy(0)) / (gy(1) - gy(0)))); hero.moving = true;
  }
  function tick(t0) {
    var vp = $('tw-vp'); if (!vp || !vp.offsetParent) { raf = 0; return; }
    var dt = Math.min(0.05, (performance.now() - (tick.last || performance.now())) / 1000); tick.last = performance.now();
    if (inFac == null) {
      if (hero.moving) {
        var dx = hero.tx - hero.x, dy = (hero.ty - hero.y) * 180, d = Math.hypot(dx, dy), sp = (hero.sp = Math.max(hero.sp || 0, 380, d * 1.15)) * dt; if (d <= sp) hero.sp = 0; // 再遠也大約一秒就走到，不讓人等
        if (d <= sp) { hero.x = hero.tx; hero.y = hero.ty; hero.moving = false; hero.walking = false; hero.el.classList.remove('walk'); if (hero.enter != null) { var f = hero.enter; hero.enter = null; enter(f); } }
        else { hero.x += dx / d * sp; hero.y += (hero.ty - hero.y) / d * sp / 180 * 180 / 180 * (Math.abs(hero.ty - hero.y) > 0 ? 1 : 0); hero.y += ((hero.ty - hero.y) * Math.min(1, sp / Math.max(1, d)) * 0.9); hero.face = dx >= 0 ? 1 : -1; hero.walking = true; hero.el.classList.add('walk'); }
        place(hero);
      }
      npcs.forEach(function (n) {
        if (n.pause > 0) { n.pause -= dt; if (n.walking) { n.walking = false; place(n); } n.el.classList.remove('walk'); return; }
        n.x += n.dir * 34 * dt; if (n.x < n.lo || n.x > n.hi) { n.dir *= -1; n.pause = 0.6 + Math.random(); } n.walking = true; n.el.classList.add('walk'); place(n);
      });
      var tx = hero.x - vp.clientWidth / 2; vp.scrollLeft += (Math.max(0, tx) - vp.scrollLeft) * Math.min(1, dt * 4);
    }
    raf = requestAnimationFrame(tick);
  }
  function startLoop() { if (!raf) { tick.last = performance.now(); raf = requestAnimationFrame(tick); } }

  /* ---------- 室內 ---------- */
  function restoreNodes() { moved.forEach(function (m) { if (m.parent) m.parent.insertBefore(m.node, m.next && m.next.parentNode === m.parent ? m.next : null); }); moved = []; var sc = $('sys-tabs'); if (sc) sc.style.display = ''; }
  function takeNode(id, dest) { var n = $(id); if (!n) return false; moved.push({ node: n, parent: n.parentNode, next: n.nextSibling }); dest.appendChild(n); return true; }
  function enter(i, then) { // 人在町裡時沒有城與自宅，要先走回去
    var hd = hz(), out = FAC[i].id === 'h_out'; if (hd && (out || /^(shiro|ie)$/.test(FAC[i].id))) { var hq = V7Kuni.K.by[hd.k].castle; V7SanCamp.card('<h2>' + esc(V7Land.hideName(hd)) + '</h2><p>' + (out ? '望樓上的人朝你揮了揮手。要走了嗎？' : '這裡沒有城，也沒有你的宅子。') + '回' + esc(hq) + '要走 ' + V7Land.castleD(G.state) + ' 日。</p>', ['走回' + hq, '打開大地圖', '留在這裡']).then(function (a) { if (a === 0) { V7Land.toCastle(); showTown(); if (!out) { enter0(i); if (then) then(); } } else if (a === 1) $('sc-t-map').click(); }); return; }
    var k = window.V7Land && V7Land.mach(G.state); if (k != null && /^(shiro|ie)$/.test(FAC[i].id)) { V7SanCamp.card('<h2>' + esc(V7Land.machiName(k)) + '</h2><p>這裡是町，沒有城，也沒有你的宅子。回' + esc(V7Kuni.K.by[k].castle) + '要走 ' + V7Land.castleD(G.state) + ' 日。</p>', ['走回去', '留在町裡']).then(function (a) { if (a === 0) { V7Land.toCastle(); showTown(); enter0(i); if (then) then(); } }); return; }
    enter0(i); if (then) then();
  }
  function enter0(i) {
    inFac = i; var f = fac(i), host = $('sc-view');
    var ak = awayKuni(), cf = ak && ak.land === 'cn' && CN_FAC[f.n === '湯屋' ? 'yuya' : f.id]; if (f.hz && ak && ak.land === 'cn') f = Object.assign({}, f, { bg: f.bg.replace(/_jp$/, '_cn'), kp: f.kp && f.kp.replace(/_jp$/, '_cn'), img: f.img && f.img.replace('sengoku', 'sanguo') });
    if (cf) f = Object.assign({}, f, { n: cf[1], ic: cf[0], who: cf[2], line: cf[3], bg: f.bg.replace(/_jp$/, '_cn'), kp: cf[4] ? '../town/folk_cn/' + cf[4] : f.kp.replace(/_jp$/, '_cn') });
    host.classList.add('in-fac'); host.innerHTML = '<div class="tw-int" style="background-image:url(../assets/art2/bg/' + f.bg + (/^\.\.\/\.\./.test(f.bg) ? '.jpg' : '.webp') + ')"><div class="kp"><img src="' + V7Pic.cut(f.url || '../assets/art2/' + (f.img || 'keeper/' + f.kp) + '.webp') + '" alt=""></div><div class="dlg"><b>' + esc(f.who) + '</b><br><span id="fm-say"></span></div></div>' +
      '<div class="fm" id="fm"></div><div id="tw-msg"></div><div class="tw-intbody" id="tw-intbody"></div><p><button id="tw-leave" class="btn-primary">← 離開，回到街上</button></p>';
    $('tw-leave').onclick = leave; cur = f; more = false; if (f.items.length === 1) pick(f, f.items[0]); else menu();
  }
  /* v7.85 對店主下指令：先看到人與指令，選了才打開內容；少用的收在「其他」。CMD：指令說明、店主接的話 */
  var cur = null, more = false, CMD = {
    生涯路線: ['加入商人、忍者或海賊，看自己的階級', '想換個活法？門路我倒是知道幾條。'], '接工作・投宿': ['打零工賺錢，或睡一晚恢復體力', '房間乾淨得很。手頭緊的話，也有活可以做。'], 賭場: ['骰子、丁半，連贏可以加碼', '小聲點，後面那間。輸了可別怪我。'], '會議・主命': ['看目前的差事、功勳與下次開會的日子', '你們那邊的人，剛剛才來問過你呢。'], '依賴・酒宴': ['替人辦事，或擺酒請客結交朋友', '大家喝一杯，什麼話都好說。'], 名場面: ['重演三國的有名戰役與場面', '說書的今天講這一段，要不要聽？'], 群雄版圖: ['忍里、水軍、商圈的勢力分布', '哪條路歸誰管，喝酒的人最清楚。'], 結緣: ['拜訪結識的人，好感會上升', '那位客人昨天還提到你。'], '結緣・婚約': ['提親、結婚，看家人', '哎呀，看上哪家的人了？'], 人物名鑑: ['查各地人物的本事與下落', '來來往往的人，我這裡都記著。'],
    名將單挑: ['每月五位名將，贏了名望上升', '今天來了幾位有名的，敢不敢上？'], '切磋（三招對決）': ['點到為止，三招分勝負', '木刀在那邊，自己挑一把。'], '流派・秘技': ['入門流派，學秘技、拿印可', '劍不是練會的，是悟會的。'], 修行: ['閉門苦練十日，提升武名', '先揮一千下，再來跟我說話。'], 忍術修練: ['在修業場練身手，學或偷學忍術', '吊樁先走十趟。掉下來，重走。'], 忍里: ['找忍者學忍術，或入里修行', '那些人不走正門，我替你傳個話。'], 拜師: ['拜名人為師，學他的本事', '想跟誰學？要有誠意才行。'], '個人戰（山賊、武道大會）': ['討伐山賊、參加武道大會、挑戰妖魔城', '真刀真槍的地方，可沒有人喊停。'],
    能力與技藝: ['看六項能力與技藝，專修或領悟', '坐。先看看你到哪一步了。'], '特技・師事': ['學特技，跟先生請益', '這一門，我教過的人不多。'], 舌戰: ['與名士辯論，贏了名望與好感上升', '兩位慢慢說，茶我來添。'], 茶會: ['辦茶會招待名人，結交上流', '茶碗、掛軸、客人，缺一不可。'], 茶器鑑定: ['鑑定、買賣茶器，看時下流行', '這只碗有意思，你看看碗底。'],
    町之市: ['港町的特賣，也能投資這個町', '今天剛到的貨，外面還沒有。'], '船塢・海戰': ['造船、出海打海賊', '要快船還是要大船？'], 馬市與鐵砲舖: ['買軍馬、鐵砲，備戰用', '數量大的話，價錢好談。'], 座的工作: ['替商家算帳、送貨賺工錢', '缺一個手腳俐落的，你行嗎？'], '商圈・海域': ['看各地商圈與勢力', '這幾條街，現在是誰說了算？'], 御用商人: ['成為大名的御用商人', '能替大名辦貨，一輩子不愁。'], 經商: ['做十日買賣，賺錢並提升商才', '本錢先拿出來看看。'], 店舖買賣: ['買特產，帶到別國賣出賺差價', '這裡便宜的，到了別處就貴了。'],
    '調養（30 貫）': ['靜養十日，體力全滿、治好疾病', '把手伸出來，我先把個脈。'], 調藥: ['用採來的藥草配藥', '草藥帶來了嗎？磨細一點。'], 名所冥想: ['靜坐感悟，提升能力', '請先洗手，再上石階。'], 降鬼一族: ['另一段故事：帶領一族世代降鬼', '那一族的事，要從很久以前說起。'], 降鬼之道: ['傳承、交神、迷宮與討伐', '夜裡的事，白天別大聲說。'], 妖怪收服: ['用供品收服妖怪當幫手', '牠們也懂得感恩，別空著手去。'], 妖魔城: ['率隊攻打三座妖魔城', '那座城，入夜以後才看得見。'], 個人戰: ['討伐山賊與妖魔', '願諸神護你周全。'],
    '仕官・晉升': ['求仕官、拜謁主君、看升遷條件', '主公今日心情不錯，正是時候。'], '評定・主命': ['看目前的差事、功勳與評定日期', '您領的差事，我替您查一下簿子。'], 政廳政務: ['處理政務，累積政績', '案上這一疊，都等著人批。'], 說客: ['派說客動搖敵方', '一張嘴，有時勝過三千兵。'], 戰役: ['中原的大型戰役', '軍師已在帳中等候。'], '外交・戰報': ['看各家關係，贈禮、結盟', '各國的使者，昨夜又到了兩位。'], 天下大事: ['史實大事的動向，可以介入', '遠方來的急報，請過目。'], '都督・放浪軍': ['統領軍團，或帶人馬流浪四方', '這可不是小事，請想清楚。'], 朝廷: ['獻金朝廷，求官位', '宮裡的規矩多，我教您怎麼說。'], 領國經營: ['開發郡、建設施、定政策', '各郡的帳冊都在這裡。'], 領地內政: ['開墾、徵兵、修城', '百姓盼著您拿主意。'], 家臣: ['登用、賞賜、任命城主', '名簿在此，誰堪大用？'], '人際・結義': ['家臣之間的交情，結為義兄弟', '誰和誰不說話，我都看在眼裡。'], 合戰演習: ['不傷人的攻城、野戰演習', '校場空著，隨時可以開始。'],
    往來: ['與公卿往來，學禮法與風雅', '帶了什麼有趣的見聞來？'], 軍馬與鐵砲: ['買軍馬與鐵砲', '好馬不等人，看中就下手。'], 坐騎: ['買馬、換馬，趕路更快', '摸摸牠的脖子，牠會認人。'] },
    MAIN = { sakaba: ['接工作・投宿', '結緣', '賭場', '結緣・婚約', '依賴・酒宴'], shiro: ['仕官・晉升', '評定・主命', '外交・戰報', '領國經營', '家臣', '天下大事'], shou: ['店舖買賣', '經商', '座的工作', '船塢・海戰', '馬市與鐵砲舖'], dojo: ['修行', '名將單挑', '流派・秘技', '拜師', '個人戰（山賊、武道大會）'], jisha: ['名所冥想', '妖怪收服', '妖魔城', '降鬼一族'] };
  function usable(it) { // 現在用不到的指令先收起來
    var s = G.state, c = V7Hyojo.car(s), kin = awayKuni(), isCn = kin && kin.land === 'cn'; if (/^(名場面|戰役)$/.test(it.t)) return isCn; if (it.t === '町之市') return !!(window.V7Land && V7Land.mach(s) != null); return true;
  }
  function menu() {
    restoreNodes(); var f = cur, s = G.state, host = $('sc-view'), M = MAIN[f.id], c = V7Hyojo.car(s), L = f.items.filter(usable), A = M ? L.filter(function (x) { return M.indexOf(x.t) >= 0 || x.t === '生涯路線' && !c || x.t === '町之市' || x.sn === 'scene'; }) : L, B = L.filter(function (x) { return A.indexOf(x) < 0; }); if (M) A.sort(function (a, b) { return (M.indexOf(a.t) + 99) % 99 - (M.indexOf(b.t) + 99) % 99; });
    host.classList.add('mn'); $('tw-intbody').innerHTML = ''; $('tw-msg').textContent = ''; $('fm-say').textContent = f.line; if (more) A = A.concat(B);
    $('fm').innerHTML = '<h2>' + f.ic + ' ' + esc(f.n) + '</h2><div class="fm-g' + (A.length > 6 ? ' two' : '') + '">' + A.map(function (x) { var d = CMD[x.t]; return '<button data-i="' + f.items.indexOf(x) + '"><b>' + esc(x.t.replace(/（.*）/, '')) + '</b>' + (d ? '<small>' + d[0] + '</small>' : '') + '</button>'; }).join('') + (B.length && !more ? '<button data-i="m" class="mr"><b>其他…</b><small>' + B.slice(0, 4).map(function (x) { return x.t.split('・')[0].replace(/（.*）/, ''); }).join('、') + (B.length > 4 ? '等 ' + B.length + ' 項' : '') + '</small></button>' : '') + '</div>';
    [].forEach.call($('fm').querySelectorAll('[data-i]'), function (b) { b.onclick = function () { if (b.dataset.i === 'm') { more = true; menu(); } else pick(f, f.items[+b.dataset.i]); }; });
  }
  function leave() { restoreNodes(); inFac = null; hero.x += 0; buildTown(); startLoop(); }
  function pick(f, it) {
    restoreNodes(); cur = f; $('sc-view').classList.remove('mn'); var body = $('tw-intbody'), d = CMD[it.t]; body.innerHTML = ''; body.scrollTop = 0; var mm = $('tw-msg'); if (mm) mm.textContent = ''; $('fm-say').textContent = d ? d[1] : f.line;
    $('fm').innerHTML = '<h2>' + esc(it.t.replace(/（.*）/, '')) + '</h2>' + (f.items.length > 1 ? '<button id="fm-b">← 問別的事</button>' : ''); if ($('fm-b')) $('fm-b').onclick = menu;
    if (it.tab) { var sc = $('sys-card'); if (sc && window.V7Systems && window.V7Systems.setTab) { moved.push({ node: sc, parent: sc.parentNode, next: sc.nextSibling }); body.appendChild(sc); var tb = $('sys-tabs'); if (tb) tb.style.display = 'none'; var h2 = sc.querySelector('h2'); if (h2) h2.style.display = 'none'; window.V7Systems.setTab(it.tab); } }
    else if (it.node) { var nd = $(it.node); if (nd) { if (it.sn) V7San.tab(it.sn); takeNode(it.node, body); nd.style.gridColumn = ''; if (it.sn) V7San.draw(); } }
    else if (it.act) { body.innerHTML = actHtml(it.act); wireAct(body, it.act); }
  }
  function actHtml(a) {
    var s = G.getState(), h = '';
    if (a === 'rest') return '<p>在醫館靜養十日：花 30 貫，體力全滿、治好疾病，最弱的一項能力 +1。</p><button class="btn-primary" id="tw-do">調養（30 貫）</button>';
    var act = G.data.actions.filter(function (x) { return x.id === a; })[0]; if (!act) return '';
    h = '<p><b>' + esc(act.name) + '</b>：' + esc(act.description) + (act.goldCost ? '（-' + act.goldCost + ' 貫）' : '') + '</p>';
    if (a === 'act_bond') h += '<p>拜訪對象：<select id="tw-npc">' + (function (ids) { return ids.length ? ids.map(function (id) { var c = G.getCharacterById(id); return '<option value="' + id + '">' + esc(c ? c.name : id) + '（好感 ' + s.affinity[id] + '）</option>'; }).join('') : '<option value="">（這裡還沒結識的人）</option>'; })(window.V7World.filterIds(Object.keys(s.affinity))) + '</select></p>';
    return h + '<button class="btn-primary" id="tw-do"' + (s.pendingEventId || s.ending ? ' disabled' : '') + '>執行（10 日）</button>';
  }
  function wireAct(body, a) {
    var b = $('tw-do'); if (!b) return;
    b.onclick = function () {
      var mm = $('tw-msg'), r;
      if (a === 'rest') {
        r = G.runSystem(function (s) {
          if (s.gold < 30) return { ok: false, message: '貫高不足（需 30 貫）。' }; s.gold -= 30; var ab = s.abil || {}, k = ['統御', '武力', '智力', '政治', '外交', '魅力'].sort(function (x, y) { return (ab[x] || 0) - (ab[y] || 0); })[0];
          if (s.abil) s.abil[k] = Math.min(100, (s.abil[k] || 0) + 1); s.flags.vit = 100; s.flags.sick = 0; return { ok: true, message: '靜養十日，精神煥發。' + k + ' +1。' };
        }, 1);
      } else if (a === 'act_bond' && !($('tw-npc') && $('tw-npc').value)) { r = { ok: false, message: '這裡還沒有結識的人。先在城下町點名人搭話，結識後就能拜訪。' };
      } else { var sel = $('tw-npc'); r = G.performAction(a, sel ? sel.value : null); }
      if (mm && r) mm.textContent = r.message || r.summary || (r.log && (r.log.message || r.log)) || (r.ok ? '完成。' : ''); R();
    };
  }

  /* ---------- 殼層 ---------- */
  function hudText() {
    var s = G.getState(); if (!s) return '';
    var loc = G.getLocationById(s.locationId);
    return '<b>' + s.year + '年' + s.month + '月</b>（' + season() + '・' + tod() + '）　貫 <b>' + s.gold + '</b>　武名 ' + s.stats.武藝 + '・商才 ' + s.stats.商才 + '・名望 ' + s.stats.名望 + (window.V7Fuda && V7Fuda.title(s) ? '　<b style="color:#ffd97a">〈' + esc(V7Fuda.title(s)) + '〉</b>' : '') + (window.V7Life ? '　體力 <b>' + Math.round(V7Life.vit(s)) + '</b>' + (s.flags.sick ? ' <b style="color:#a33">生病</b>' : '') : '') +
      (hz() ? '　所在：<b>' + esc(V7Kuni.K.by[hz().k].n) + '・' + esc(V7Land.hideName(hz())) + '</b>' : window.V7Land && V7Land.mach(s) != null ? '　所在：<b>' + esc(V7Kuni.K.by[V7Land.mach(s)].n) + '・' + esc(V7Land.machiName(V7Land.mach(s))) + '（町）</b>' : awayKuni() ? '　所在：<b>' + esc(awayKuni().n) + '・' + esc(awayKuni().castle) + '</b>' : '　所在：<select id="sc-loc">' + G.data.locations.map(function (l) { return '<option value="' + l.id + '"' + (l.id === s.locationId ? ' selected' : '') + '>' + esc(l.name) + '</option>'; }).join('') + '</select>');
  }
  function refresh() {
    st = G.getState(); if (!st || !$('sc-hud')) return;
    var hud = $('sc-hud'); if (document.activeElement !== $('sc-loc')) { hud.innerHTML = hudText(); var sl = $('sc-loc'); if (sl) sl.onchange = function () { G.moveTo(sl.value); R(); }; }
    var lg = $('tw-log'); if (lg) lg.innerHTML = (st.logs || []).slice(0, 3).map(esc).join('<br>');
    if (lastMonth !== null && lastMonth !== st.month + ':' + st.year) { banner(); if (inFac == null && $('tw-world') && sceneKey() !== $('tw-world').dataset.night) buildTown(); }
    lastMonth = st.month + ':' + st.year; var w = $('tw-world'); if (w) w.dataset.night = sceneKey();
  }
  function banner() { var sc = $('scene-card'); if (!sc) return; sc.style.position = 'relative'; var b = document.createElement('div'); b.className = 'tw-banner'; b.style.borderRadius = '12px'; b.innerHTML = '<div style="text-align:center">' + st.year + '年　' + st.month + '月<br><span style="font-size:22px">' + season() + '・' + (night() ? '夜長' : '晝') + '</span></div>'; sc.appendChild(b); setTimeout(function () { b.remove(); }, 1500); }
  function init(game, render) {
    G = game; R = render; css(); st = G.getState();
    fetch('./data/art_map.json').then(function (r) { return r.json(); }).then(function (j) { artMap = j.map || j.characters || j; return fetch('./data/temp_art.json').then(function (r) { return r.json(); }).catch(function () { return null; }); })
      .then(function (t) { if (t && t.map) Object.keys(t.map).forEach(function (k) { if (!artMap[k]) artMap[k] = t.map[k]; }); build(); });
  }
  function build() {
    var sec = document.createElement('section'); sec.className = 'card scene'; sec.id = 'scene-card';
    sec.innerHTML = '<div class="sc-top"><button class="on" id="sc-t-town">城下町</button><button id="sc-t-map">大地圖</button><button id="sc-t-home">自宅</button><span class="sc-hud" id="sc-hud"></span><span class="sc-menu"><button id="sc-menu-b">選單</button><span id="sc-menu" hidden><button data-mn="btn-save">存檔</button><button data-mn="btn-load">讀檔</button><button data-mn="btn-new">重新開局</button><button data-mn="old">舊介面</button><button data-mn="title">回標題</button></span></span><button id="sc-classic">新介面</button></div><div id="sc-view"></div>';
    var gridEl = document.querySelector('.grid'); gridEl.parentNode.insertBefore(sec, gridEl); document.body.classList.add('scene-mode', 'mp-full'); if (window.V7Map && V7Map.css) V7Map.css();
    $('sc-classic').onclick = function () { document.body.classList.add('scene-mode', 'mp-full'); showTown(); };
    $('sc-menu-b').onclick = function (e) { e.stopPropagation(); $('sc-menu').hidden = !$('sc-menu').hidden; }; document.addEventListener('click', function () { if ($('sc-menu')) $('sc-menu').hidden = true; });
    $('sc-menu').querySelectorAll('[data-mn]').forEach(function (b) { b.onclick = function () { var k = b.dataset.mn; if (k === 'old') { if (window.V7Map) V7Map.hide(); showTown(); document.body.classList.remove('scene-mode', 'mp-full'); } else if (k === 'title') { var a = document.querySelector('header a'); if (a) location.href = a.href; } else $(k).click(); }; });
    $('sc-t-town').onclick = function () { if (window.V7Map && window.V7Map.hide) window.V7Map.hide(); showTown(); };
    $('sc-t-home').onclick = function () { if (window.V7Map && window.V7Map.hide) window.V7Map.hide(); openFac('ie', 'home-card'); };
    var mb = $('sc-t-map'); mb.onclick = function () { if (window.V7Map) { restoreNodes(); inFac = null; $('sc-view').classList.remove('in-fac'); var lv = window.V7Land && V7Land.leave(); window.V7Map.show($('sc-view'), G, R); if (lv) V7Map.open(lv); $('sc-t-town').classList.remove('on'); mb.classList.add('on'); } else alert('大地圖還在趕工中。'); };
    showTown(); refresh();
    var old = window.V7AfterRender; window.V7AfterRender = function () { if (old) old(); refresh(); };
    window.addEventListener('resize', function () { if (inFac == null && $('tw-vp')) { buildTown(); } });
  }
  function showTown() { if (!$('sc-t-town')) return; if (window.V7Land) V7Land.home(); restoreNodes(); inFac = null; $('sc-t-town').classList.add('on'); var mb = $('sc-t-map'); if (mb) mb.classList.remove('on'); buildTown(); startLoop(); refresh(); }
  function openFac(fid, nodeId) { showTown(); var i = FAC.map(function (f) { return f.id; }).indexOf(fid); if (i < 0) return; enter(i, function () { var it = cur && cur.items.filter(function (x) { return x.node === nodeId; })[0]; if (it) pick(cur, it); }); }
  window.V7Town = { init: init, refresh: refresh, show: showTown, openFac: openFac, _dbg: { enter: function (i) { enter(i); }, hero: hero, get inFac() { return inFac; } } };
})();
