/* v7.96 政宗的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。母親下毒、白裝束、黃金十字架等通說照用。1582 年開局還是世子，繼承家督由「四十一歲的隱居」那一幕決定。 */
(function () {
  'use strict';
  var HIDE = 'sg_019', RIKYU = 'sg_144', MITSU = 'sg_027', IEY = 'sg_035', TERU = 'sg_089', KOJU = 'sg_090', SHIGE = 'sg_091', TSUNE = 'sg_092', MOGA = 'sg_093', SAGE = 'sg_187', RUSU = 'sg_188', NIHON = 'sg_403', MEGO = 'sg_406', YOSHI = 'sg_407', YUKI = 'sg_055', KOJI = '伊達小次郎', SOTELO = '索提洛神父';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function mine(s) { return V7Kuni.myFac(s) === -1; }
  function lead(s) { return mine(s) ? '' : '要是伊達家的當主。'; }
  function date(s) { var c = s.career; return mine(s) || c && c.rankLevel >= 1 && (c.fac || 0) === V7Era.fid('伊達家') ? '' : '要在伊達家。'; }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }
  function pay(a, n) { n = Math.min(n, a.s.gold); if (n) a.gold(-n); return n; }
  function heir(a) { var s = a.s, f = V7Era.fid('伊達家'); if (mine(s) || f < 0) return; V7House.inherit(s, f, 'heir'); a.got.push('★ 成為伊達家當主'); }

  V7Saga.add('sg_088', [
    { id: 'd_eye', t: '右眼', y: [1582, 1, 1584, 9], k: 29, need: date, bg: 'bg_dojo_jp', go: async function (a) {
      await a.say('', '小時候生了一場大病，你的右眼看不見了。你躲在柱子後面，不肯見人。是景綱找到你的。'); await a.say(KOJU, '少主還記得嗎？那天您把小刀遞給我，說：這隻眼睛很醜，幫我拿掉。'); await a.say('me', '你的手一點也沒有抖。'); await a.say(KOJU, '……回去以後，抖了三天。');
      var i = await a.ask(['「從那天起，你就是我的右眼。」', '「少一隻眼睛，瞄鐵砲反而方便。」', '「畫像上，要替我畫兩隻眼睛。」'], '院子裡，不動明王的石像瞪著一隻大大的眼睛。'); await a.say(KOJU, ['那，請您走路的時候，別老是從右邊撞我。', '哈哈。這句話，請務必在敵人面前說。', '這是為了讓令堂高興嗎？……好。臣會記得交代畫師。'][i]); a.aff(KOJU, 30); if (i === 1) a.skill('鐵砲', 8); else a.abil(i ? '魅力' : '統御', 3);
    } },
    { id: 'd_kato', t: '四十一歲的隱居', y: [1584, 10, 1585, 9], k: 29, need: date, dead: gone(TERU), bg: 'bg_council_jp', go: async function (a) {
      if (mine(a.s)) { await a.say(TERU, '這個家，你管得很好。我這個老人家，只管釣魚。'); a.aff(TERU, 10); return; } await a.say(TERU, '藤次郎。從今天起，伊達家是你的了。'); await a.say('me', '父親才四十一歲！我才十八！'); await a.say(TERU, '等我七十歲再給你，你也快五十了。五十歲的人，不會做夢。');
      var i = await a.ask(['「……是。我會讓這個夢，比奧州還大。」', '「可是母親和小次郎，會怎麼想？」', '「那父親要做什麼？」']); await a.say(i === 1 ? YOSHI : TERU, ['好。別忘了吃飯就行。', '（站在門邊）……恭喜你。小次郎，過來跟哥哥說恭喜。', '釣魚，寫信，還有在你闖禍的時候，出來替你道歉。'][i]); a.aff(TERU, 20); a.abil(['統御', '智力', '魅力'][i], 3); heir(a);
    } },
    { id: 'd_awa', t: '粟之巢', y: [1585, 10, 1586, 3], k: 28, need: date, dead: gone(TERU), hint: '二本松的畠山義繼前來求和。', bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '你正在打獵，有人騎著馬衝過來，話都說不清楚：二本松義繼來道謝，走的時候，抓住了老主公。'); await a.cg('chr_makishima', '你在阿武隈川邊追上了他們。義繼的刀，抵著父親的胸口。再過去，就是敵人的地盤。'); await a.say(NIHON, '別過來！再過來一步，就一起死！'); await a.say(TERU, '藤次郎！開槍！連我一起！別讓伊達家，因為我丟臉！');
      var i = await a.ask(['「……開槍。」', '「把二本松還給你！放了他！」', '舉起鐵砲，自己瞄準義繼'], '河水的聲音，忽然變得很大。');
      if (i === 2 && a.roll(0.15 + a.sk('鐵砲') / 130)) { await a.say('', '一聲槍響。義繼倒了下去。父親坐在地上，滿臉是別人的血，愣愣地看著你。'); await a.say(TERU, '……你啊。不是說，少一隻眼睛比較好瞄嗎。'); a.fame(12); a.abil('武力', 5); a.v().dad = 1; a.feat(['sg_d_awa', '一槍', '在粟之巢救回了父親。']); heir(a); a.dead(NIHON); return; }
      await a.say('', i === 1 ? '義繼笑了。他搖搖頭，像是在說：太遲了。刀落了下來。然後，所有的鐵砲都響了。' : '硝煙散去以後，河灘上沒有人站著。你走過去，扶起父親。他很輕。'); heir(a); a.dead(TERU); a.dead(NIHON); a.abil(i === 0 ? '統御' : '魅力', 5); a.v().dad = 2; await a.say('me', '（父親說過，五十歲的人不會做夢。……他自己，只活到四十二。）');
    } },
    { id: 'd_hito', t: '人取橋', y: [1585, 11, 1586, 6], k: 28, need: lead, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '佐竹和蘆名的聯軍有三萬。你有七千。雪，開始下了。'); await a.say(SAGE, '七十三歲啦，鎧甲穿不動了。老夫就戴這頂黃色的帽子去吧，顯眼。'); var i = await a.ask(['「左月，你留在後面。」', '「成實，右翼交給你。」', '衝到最前面去']); if (i === 0) await a.say(SAGE, '少主。後面，是留給還有明天的人的。'); else if (i === 1) { await a.say(SHIGE, '收到！我這頂頭盔上插的是毛毛蟲，毛毛蟲只會往前走！'); a.aff(SHIGE, 20); }
      var w = await a.fight({ n: 7, lv: 4, name: '佐竹蘆名聯軍', mates: mates(a.s, [KOJU, SHIGE]) }); await a.cg('sc_yama', '到處都是旗子和馬蹄聲。遠遠的橋上，那頂黃色的帽子一直沒有後退。'); if (w) { await a.say(SAGE, '哈……哈……老夫，還以為今天能去見老主公了呢。'); a.aff(SAGE, 30); a.fame(18); a.abil('統御', 5); a.feat(['sg_d_hito', '黃色的帽子', '以七千人頂住三萬大軍，帶著老臣一起回家。']); } else { a.dead(SAGE); await a.say(KOJU, '（穿上你的外袍，大喊）政宗在此！'); await a.say('', '你中了五支箭，活了下來。隔天早上，敵人不知道為什麼，退兵了。橋邊的雪，過了很久才又變白。'); a.fame(8); a.abil('武力', 4); a.aff(KOJU, 25); }
    } },
    { id: 'd_suri', t: '摺上原的風', y: [1589, 5, 1590, 4], k: 28, need: lead, bg: 'bg_council_jp', gap: 15, go: async function (a) {
      await a.say('', '磐梯山腳下，風往你們這邊吹，沙子打在臉上，誰也睜不開眼睛。'); await a.say(SHIGE, '這風，中午會轉向。村裡的老人說的。'); var i = await a.ask(['撐到中午', '「反正我只有一隻眼睛怕沙子。上！」', '先派人把日橋川的橋拆了']); await a.say('', ['中午，風轉了。這次輪到對面的人，用手擋著臉。', '大家都笑了。笑著往前衝的人，好像比較不怕。', '他們要是輸了，會發現沒有路可以回家。'][i]);
      var w = await a.fight({ n: i === 0 ? 4 : 5, lv: 4, name: '蘆名的兵', mates: mates(a.s, [KOJU, SHIGE]) }); if (!w) { await a.say('', '風又轉回來了。先退，改天再來。'); return 'wait'; } a.take([28]); a.fame(14); a.abil('統御', 4); await a.say('me', '二十三歲。奧州，有一半是我的了。'); await a.say(KOJU, '……主公。京都來了一封信。關白說，這場仗，沒有經過他同意。');
    } },
    { id: 'd_haha', t: '母親的飯菜', y: [1590, 3, 1591, 1], k: 29, need: lead, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '去小田原見秀吉的前一天，母親請你吃飯。她已經很多年，沒有親手做過菜給你。'); await a.say(YOSHI, '多吃一點。路很遠。'); await a.say('', '吃到第三口，你的舌頭開始發麻。母親看著自己的手。弟弟坐在旁邊，臉色跟你一樣白。'); await a.say(KOJI, '哥哥？……哥哥！');
      var i = await a.ask(['吞下解毒藥，走出去，把刀拿過來', '「……很好吃。」把整碗吃完', '「母親。您是怕，伊達家會因為我滅掉吧。」']);
      if (i === 0) { await a.say('', '那天晚上，你殺了弟弟。你說，母親我殺不了，所以只能是他。這句話，你一輩子只說過一次。'); a.fame(-6); a.abil('統御', 5); a.v().koji = 1; } else if (i === 1) { await a.say('', '你昏迷了三天。醒來時，枕邊有一個女人坐著睡著了，手裡還抓著濕布。沒有人問，那碗飯裡放了什麼。'); a.aff(YOSHI, 40); a.abil('魅力', 5); } else { await a.say(YOSHI, '……秀吉要是生氣了，這個家總得有個人能活下來。'); await a.say('me', '那就讓小次郎去當和尚。活得最久的，通常是和尚。'); a.aff(YOSHI, 20); a.abil('智力', 4); } await a.say('', '第二天早上，你還是出發了。');
    } },
    { id: 'd_shiro', t: '白裝束', y: [1590, 5, 1591, 6], k: 14, need: lead, dead: gone(HIDE), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '全天下的大名都來了，你遲到了兩個月。秀吉把你關在山裡，不肯見。你託人傳話：聽說利休大人也在，能不能教我泡茶？'); await a.say(RIKYU, '……命都快沒了的人，還想學茶。關白大人聽了，笑到咳嗽。'); await a.cg('chr_odawara', '召見的那天，你穿了一身白，像要去切腹的人。滿屋子的大名，沒有人敢出聲。'); await a.say(HIDE, '（用手杖敲了敲你的脖子）再晚一點來，這裡，就掉下來囉。');
      var i = await a.ask(['「還好我跑得快。」', '不說話，把脖子伸長一點', '「掉下來的話，請替我接住。上面還有一隻有用的眼睛。」']); await a.say(HIDE, ['哈哈哈！會跑的人，我也是啊！', '……有膽子。真討厭，像看見年輕時的自己。', '好！這張嘴，值會津五十萬石！'][i]); a.aff(HIDE, [15, 15, 25][i]); await a.say('', '會津還是被收走了。但是你的頭還在。'); a.abil('外交', 5); a.fame(8); if (a.own(28)) a.v().aizu = 1; a.ally('豐臣家'); a.feat(['sg_d_shiro', '遲到的人', '穿著白衣，從小田原活著回來。']);
    } },
    { id: 'd_seki', t: '鶺鴒的眼睛', y: [1591, 1, 1593, 12], k: 8, need: lead, dead: gone(HIDE), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '有人拿著你煽動農民起事的密信，告到了京都。信上的字是你的，花押也是你的。'); await a.cg('sc_uma', '你上京了。隊伍最前面，扛著一根貼滿金箔的十字架。整條街的人，都跑出來看。'); await a.say(MITSU, '這封信，伊達大人怎麼說？');
      var i = await a.ask(['「我的花押，鶺鴒的眼睛都會用針扎一個洞。這張沒有。」', '「寫得真像。這個人，我想請他來當祐筆。」', '「是我寫的。」'], '屋子裡，掉一根針都聽得見。'); if (i === 2) { await a.say(HIDE, '……你說什麼？'); await a.say('me', '我是說，這麼笨的信，要是我寫的，我早就羞愧而死了。'); }
      await a.say(HIDE, ['（把信舉到燈前）……真的沒有洞。那以前的每一封，都有？好。就當作，是這樣吧。', '哈！我也想要那個人！……三成，算了，別查了。', '你這個人，總有一天會害死自己。今天，先算了。'][i]); await a.say(KOJU, '（回去的路上，小聲問）主公。以前的信，真的都有扎洞嗎？'); await a.say('me', '……從今天開始，有。'); a.abil('智力', 6); a.fame(8); if (i === 1) a.aff(HIDE, 10); a.feat(['sg_d_seki', '針孔', '用一個小洞，保住了伊達家。']);
    } },
    { id: 'd_mego', t: '寫給愛姬的信', y: [1593, 1, 1599, 12], k: null, need: lead, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '她十二歲就嫁過來了，如今住在京都，當人質。你們一年見不到幾次。'); await a.say(MEGO, '（信）家裡都好。京都的消息，我另外寫在後面。有句話想先說：天下的事還沒有定，請您照著道理做，不必顧慮我。我的枕頭邊，一直放著短刀。'); var i = await a.ask(['「把刀收起來。我去接妳。」', '寄一箱仙台的味噌過去', '回信寫了三張，兩張都在講今天煮了什麼'], '你拿起筆，墨磨得太濃了。'); await a.say(MEGO, ['（信）騙人。……不過，我很高興。', '（信）鄰居問我這是什麼味道。我說，這是家的味道。', '（信）您放太多鹽了。下次，記得先泡水。'][i]); a.aff(MEGO, 40); a.abil('魅力', 4); if (i) { a.v().cook = 1; a.abil('政治', 2); }
    } },
    { id: 'd_hyaku', t: '百萬石的約定', y: [1600, 7, 1602, 3], k: null, need: lead, dead: gone(IEY), bg: 'bg_council_jp', go: async function (a) {
      await a.say(IEY, '（信）請您在北邊拖住上杉。事成之後，連舊領一起，給您百萬石。'); await a.say(RUSU, '主公！最上大人被上杉圍住了，來求援！……是您舅舅家啊。'); var i = await a.ask(['派兵去救舅舅', '「讓他們互相打一打，再去。」', '一邊救人，一邊叫鄰國的農民起來鬧事'], '那封信上的墨，還沒有全乾。');
      if (i === 0) { await a.say(MOGA, '……我當年那樣對你母親和你。你還來了。'); a.aff(MOGA, 40); a.fame(8); await a.fight({ n: 5, lv: 4, name: '上杉的追兵', mates: mates(a.s, [RUSU, SHIGE]) }); a.abil('統御', 3); } else if (i === 1) { await a.say(YOSHI, '（連夜送來的信）求求你。那是我的哥哥。'); await a.say('', '你還是派了兵，只是晚了三天。母親後來再也沒有提過那三天。'); a.abil('智力', 4); } else { await a.say('', '農民起事的事，被人查出來了。'); a.abil('智力', 3); a.v().ikki = 1; }
      await a.say(IEY, i === 2 ? '伊達大人。……我們之間，那張紙，就當作燒掉了吧？' : '辛苦了。至於百萬石嘛……（笑）您也知道，人老了，記性就差。'); await a.say('me', '（那封信我留著。我的孫子，會拿出來笑你的。）'); a.gold(300);
    } },
    { id: 'd_sen', t: '仙台', y: [1601, 1, 1606, 12], k: 28, need: lead, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('sc_edo', '山下是一片荒草，只有風。你說，這裡要有一座城，一百萬人。大家以為你在說笑。'); await a.say(KOJU, '地名，叫千代。'); await a.say('me', '改成仙台。仙人住的高臺。'); var i = await a.ask(['開運河，讓北上川的米能坐船到江戶（200 貫）', '先蓋市集，城牆慢慢來', '天守？不蓋了。幕府會睡不著']);
      if (i === 0) pay(a, 200); await a.cg('life_masamune_shiro', ['一百年後，江戶人吃的米，三碗裡有一碗是從這裡來的。', '第一年只有賣魚的。第三年，已經有人在吵架搶攤位了。', '你在本丸的崖邊蓋了一座懸空的房子。客人都說，站在那裡，像站在天上。'][i]); a.abil('政治', 6); a.fame(8); a.gold([400, 300, 0][i] || 100); if (a.v().cook) await a.say(MEGO, '聽說您又發明了新的菜，把打仗用的豆子磨成泥，配麻糬吃？'); a.feat(['sg_d_sen', '仙人的高臺', '在荒草地上，建起了仙台。']);
    } },
    { id: 'd_fune', t: '往世界的船', y: [1613, 6, 1615, 3], k: 28, need: lead, bg: 'bg_port_jp', go: async function (a) {
      await a.say(SOTELO, '大人，海的那一邊，有一個國王，和一位教皇。他們會很想認識您。'); await a.say(TSUNE, '……派在下去？在下只是個六百石的小武士，連江戶都只去過兩次。'); var i = await a.ask(['「就是因為你會回來。」', '「看到什麼，都寫下來。吃了什麼，也寫。」', '（小聲）「順便問問，他們的大砲賣不賣。」'], '船有五百噸，全用奧州的木頭造的。海面，亮得刺眼。');
      await a.say(TSUNE, ['……是。在下，一定會回來。', '是！……要是那裡的人，不吃米呢？', '……主公。在下什麼也沒有聽到。'][i]); a.aff(TSUNE, 30); a.abil(['魅力', '智力', '外交'][i], 5); a.fame(10); await a.say('', '他花了七年才回來。那時候，天下已經不准提那個教了。他把一幅畫像，悄悄放在你的桌上。畫裡的人，是他自己，手掌合著。'); a.feat(['sg_d_fune', '橫渡大海', '把使者送到了世界的另一邊。']);
    } },
    { id: 'd_osa', t: '道明寺的霧', y: [1615, 4, 1616, 6], k: 10, need: lead, dead: gone(YUKI), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '霧裡，紅色的隊伍擋在路上。他們只剩三千人，卻讓你的騎馬鐵砲停了下來。'); await a.say(YUKI, '關東的大軍有一百萬，裡頭，一個男子漢都沒有嗎！'); await a.say(SHIGE, '氣死人了！主公，追吧！'); var i = await a.ask(['追上去，分個勝負', '「……今天就到這裡。讓他走。」', '脫下頭盔，朝他揮了揮手']);
      if (i === 0) { var w = await a.fight({ n: 5, lv: 5, name: '真田的赤備', mates: mates(a.s, [SHIGE]) }); await a.say('', w ? '他退進了霧裡。臨走，還替倒下的人合上了眼睛。' : '騎馬鐵砲第一次吃了敗仗。你居然有點高興。'); a.fame(w ? 12 : 4); } else { await a.say('', i === 1 ? '他站在霧裡，看了你很久，然後深深行了一個禮。' : '他愣了一下，也脫下頭盔，笑了。你們差不多年紀。'); a.aff(YUKI, 30); a.abil('魅力', 4); }
      await a.say('', '那天晚上，有個小姑娘被人送到片倉家的陣前，頭上綁著白布條，上面寫著：真田。'); await a.say(KOJU, '主公。怎麼辦？藏起來，可是死罪。'); var j = await a.ask(['「什麼小姑娘？我只有一隻眼睛，沒看見。」', '「讓她在白石城長大。」']); await a.say('', j ? '她後來成了片倉家的媳婦。真田的血，就這樣留在了奧州。' : '景綱笑了。他說，跟著獨眼的主公，偶爾也有好處。'); a.fame(6); a.abil('魅力', 3); a.feat(['sg_d_ume', '沒看見', '替敵人留下了他的孩子。']);
    } },
    { id: 'd_uma', t: '馬上少年過', y: [1617, 1, 1636, 6], k: null, need: lead, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.cg('sc_tenshu', '太平了。你每天早起，想三道菜，讀一點書，晚上看月亮。年輕的武士總是圍著你，要你講打仗的事。'); await a.say('', '騎在馬上，少年的日子就過去了。如今天下太平，頭上的白髮也多了。這副身體，是老天留給我的。'); await a.say('', '最後一句，你停了很久。');
      var i = await a.ask(['「不好好享樂一番，怎麼對得起它？」', '「要是早生二十年，天下會是誰的呢？」', '「走吧。去看看，今天的魚新不新鮮。」'], '筆尖上的墨，快要滴下來了。'); await a.say(alive(a.s, MEGO) ? MEGO : '', ['字，還是跟年輕的時候一樣狂。', '您又來了。……不過，我也想過。', '您今天又要親自下廚嗎？廚房的人，會哭的。'][i]); a.fame(8); a.feat(['sg_d_uma', '馬上少年過', '沒有拿到天下，卻活成了自己喜歡的樣子。']);
      var j = await a.ask(['把筆放下，就停在這裡', '「日子還長。」']); if (j === 0) a.end(['end_masamune', '獨眼的龍', '伊達政宗活到了誰也不打仗的時代。他說，父母給的身體少了一隻眼睛，是不孝，所以畫像上，請畫兩隻。']);
    } }
  ]);
})();
