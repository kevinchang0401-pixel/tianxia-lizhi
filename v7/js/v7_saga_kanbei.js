/* v7.97 官兵衛的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。土牢的藤花、「哪隻手」等逸話照用。 */
(function () {
  'use strict';
  var NOBU = 'sg_001', HIDE = 'sg_019', NAGA = 'sg_026', MITSU = 'sg_027', IEY = 'sg_035', HAN = 'sg_024', TAKA = 'sg_073', EKEI = 'sg_075', MUNE = 'sg_076', UJIM = 'sg_083', UJIN = 'sg_388', ARAKI = 'sg_215', KODERA = 'sg_219', DAD = 'sg_220', OTOMO = 'sg_244', MURA = 'sg_102', MORI = 'sg_453', KURI = 'sg_454', INO = 'sg_455', MATA = 'sg_452', WIFE = '光姬', KII = '城井鎮房';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function free(s) { return V7Kuni.myFac(s) === -1 ? '你已經有自己的領地了。' : ''; }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }
  function vv(s) { return (s.flags.saga || {}).v || {}; }
  function pay(a, n) { n = Math.min(n, a.s.gold); if (n) a.gold(-n); return n; }

  V7Saga.add('sg_025', [
    { id: 'q_ao', t: '三百人的早晨', y: [1569, 4, 1571, 12], k: 34, need: free, bg: 'bg_council_jp', go: async function (a) {
      await a.say(DAD, '赤松的三千人，已經到青山了。我們有三百。官兵衛，你說怎麼辦？'); await a.say(MORI, '喝酒！喝完了再去打！'); await a.say(KURI, '你每天都這樣說。'); var i = await a.ask(['「天還沒亮就打。他們不會相信，我們敢出來。」', '「先輸一場。輸了，他們晚上就會喝酒。」', '「母里，今天准你喝。但要跑第一個。」']); if (i === 1) { await a.say('', '白天那一仗，你們輸得很難看。晚上，赤松的營地裡飄來了酒香。'); a.abil('智力', 3); }
      var w = await a.fight({ n: i === 1 ? 4 : 5, lv: 3, name: '赤松的兵', mates: mates(a.s, [KURI, MORI, INO]) }); await a.say('', w ? '三千人退走了。姬路的農民從樹林裡走出來，看著你們，像看見一群瘋子。' : '你們退回了姬路。但是赤松也不敢再往前走了，他們數不清楚你到底有多少人。'); a.fame(w ? 12 : 4); a.skill('軍學', 8); a.aff(MORI, 15); a.aff(KURI, 15); if (w) a.feat(['sg_q_ao', '三百對三千', '帶著三百人，守住了姬路。']);
    } },
    { id: 'q_gifu', t: '壓切', y: [1575, 1, 1577, 9], k: 1, need: free, dead: gone(NOBU), hint: '小寺家要決定跟織田，還是跟毛利。', bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '播磨的人都說毛利好，近，又大。你一個人騎馬到了岐阜。'); await a.say(NOBU, '播磨的小寺，派來的人就是你？說。'); var i = await a.ask(['「請派一位大將來播磨。我把路，全畫好了。」', '「毛利守家，您在往前走。我只會跟往前走的人。」', '「您不怕我是來騙您的？」'], '他一邊聽，一邊用手指敲著刀架。');
      await a.say(NOBU, ['……（看了地圖很久）連每座橋能過幾匹馬，都寫了。', '哼。說得好聽。', '騙我的人，不會先問這句話。'][i]); await a.say('', '他從架上取下一把刀，丟了過來。據說這把刀曾經連著櫥櫃，把躲在後面的人一起壓斷。'); await a.say(NOBU, '拿去。到了播磨，去找一隻猴子。'); a.aff(NOBU, 25); a.abil(i === 0 ? '智力' : '外交', 5); a.fame(6); a.v().heshi = 1;
    } },
    { id: 'q_hime', t: '兩個兵衛', y: [1577, 10, 1578, 9], k: 34, need: free, dead: gone(HIDE), bg: 'bg_council_jp', go: async function (a) {
      await a.say(HIDE, '你就是官兵衛！聽說了聽說了！欸，你的城好漂亮！'); await a.say('me', '送給您。'); await a.say(HIDE, '……啊？'); await a.say('me', '姬路在播磨的正中央，您用得到。我搬到國府山去住。'); await a.say(HAN, '（咳嗽著，笑了）主公，別客氣，收下吧。這個人，跟我是同一種病。'); var i = await a.ask(['「什麼病？」', '「半兵衛大人，您的咳嗽，要緊嗎？」', '拿出秀吉寫的誓書，請半兵衛看']);
      if (i === 2) { await a.say('', '半兵衛看完那張「待你如兄弟」的誓書，把它撕成兩半，丟進火盆裡。'); await a.say(HAN, '留著它，你會開始計較他有沒有做到。那樣，就糟了。'); } else await a.say(HAN, i ? '要緊。所以我在找一個，能接著下棋的人。' : '看見一盤棋，就忍不住想把它下完的病。'); a.aff(HAN, 35); a.aff(HIDE, 25); a.abil('智力', 5); a.move('織田家', 3); a.v().han = 1;
      await a.say('', '那年冬天，你把十歲的兒子松壽丸，送到了長濱當人質。他沒有哭。你也沒有。');
    } },
    { id: 'q_ari', t: '土牢的藤花', y: [1578, 10, 1580, 6], k: 10, need: free, dead: gone(ARAKI), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '荒木村重反叛了。他是你的老朋友。你一個人走進了有岡城。'); await a.say(ARAKI, '官兵衛。你來做什麼？……你不該來的。'); await a.say('', '門在你身後關上了。那是一間水池邊的土牢，太矮，站不直；太窄，躺不平。');
      var i = await a.ask(['數日子，每天在牆上刻一道', '「荒木大人。要喝茶的時候，叫我一聲。」', '在腦子裡，把天下的棋下完一遍'], '第一個月，你還聽得見外面的鳥叫聲。'); a.days(5); await a.cg('chr_miki', '冬天過去了。外面在打仗，沒有人告訴你誰贏了。信長以為你也反叛了，下令殺掉你的兒子。'); await a.say('', ['刻到第一百七十道的時候，窗外垂下了一根藤蔓。', '荒木從來沒有來過。但是有一天，窗外垂下了一根藤蔓。', '下到第三遍的時候，窗外垂下了一根藤蔓。'][i]); await a.cg('life_kanbei_dungeon', '它長出一個小小的芽。後來，開了花。紫色的。你看著它，決定再活一天。');
      await a.say(KURI, '（一年後，撞開了門）主公！……主公？您在哪裡？……啊。'); await a.say('', '他背著你走出來。你的頭髮掉了一半，一條腿再也伸不直了。你輕得像一捆柴。'); a.abil('武力', -6); a.abil('智力', 10); a.aff(KURI, 40); a.fame(12); a.v().fuji = 1;
      await a.say(NOBU, alive(a.s, NOBU) ? '……（用袖子遮住臉）我，沒有臉見他。' : '……'); await a.say(NAGA, '父親。'); await a.say('', '兒子站在門口，長高了好多。半兵衛把他藏了起來，對誰都沒有說。然後，半兵衛死了。他沒有等到你。'); var j = await a.ask(['從此，把那紫藤花當作家紋', '到半兵衛的墓前，把他的軍配接過來', '「松壽。過來，讓我看看你。」']); a.abil(['魅力', '智力', '魅力'][j], 4); a.aff(NAGA, 30); a.feat(['sg_q_fuji', '藤花', '在土牢裡活過了一年，沒有背叛任何人。']);
    } },
    { id: 'q_taka', t: '主公的運氣', y: [1582, 5, 1583, 3], k: 36, need: free, dead: gone(HIDE), bg: 'bg_council_jp', go: async function (a) {
      await a.cg('chr_makishima', '備中高松城泡在水裡。夜裡，有個走錯路的信差被抓了進來。信上寫著：信長，死在本能寺。'); await a.say(HIDE, '……（坐在地上，哭得像個孩子）主公……主公啊……'); var i = await a.ask(['在他耳邊說：「您的運氣，來了。」', '等他哭完，把紙筆放到他面前', '「我去跟毛利談。天亮以前，會有結果。」'], '所有的人都低著頭，只有你在算路程。');
      if (i === 0) { await a.say(HIDE, '（哭聲停了。他慢慢抬起頭，看著你。那個眼神，你一輩子都忘不掉）……官兵衛。你，真可怕啊。'); a.v().fear = 1; a.abil('智力', 5); } else { await a.say(HIDE, i === 1 ? '……你什麼都沒有說。謝謝你，什麼都沒有說。' : '……去吧。告訴他們，什麼都可以談，只要快。'); a.aff(HIDE, 25); a.abil('外交', 5); }
      await a.say(EKEI, '宗治大人說，只要能救城裡的人，他願意。'); await a.say(MUNE, '（在小船上，跳完一支舞）好月亮。各位，先走一步。'); a.dead(MUNE); await a.cg('sc_march', '然後，兩萬人開始跑。你讓人先到前面的每一個村子，點上火把，放好飯糰。最前面的旗，是跟毛利借來的。'); await a.say(HIDE, '毛利的旗？……讓光秀以為，連毛利都跟我們一起來了？'); await a.say('me', '看起來熱鬧一點。'); a.fame(10); a.merit(60); a.feat(['sg_q_taka', '借來的旗', '安排了那一場，誰也不相信的急行軍。']);
    } },
    { id: 'q_kyu', t: '豐前的城', y: [1587, 3, 1589, 4], k: 42, need: free, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('chr_kyushu', '二十萬人走進了九州。你走在最前面，不是去打仗，是去敲門。一座城，一座城，敲過去。'); await a.say(TAKA, '黑田大人。你決定得太快，偶爾會後悔。我決定得太慢，所以，很少後悔。'); await a.say('', '打完了仗，秀吉給了你豐前十二萬石。大家都覺得太少。'); await a.say(NAGA, '父親，城井鎮房不肯交出城，還在山裡打敗了我。……我剃了頭。對不起。');
      var i = await a.ask(['「請他來吃飯。」然後，讓長政去殺了他', '「把他女兒接過來。好好對待她。然後，慢慢談。」', '「頭髮會長回來的。去，再試一次。」']); if (i === 0) { await a.say(KII, '（酒杯還在手上）……鶴。活下去。'); await a.say('', '中津城的牆，怎麼刷都有血的顏色。最後，乾脆漆成了紅色。'); a.fame(-8); a.abil('智力', 4); a.v().kii = 1; } else if (i === 1) { await a.say('', '那個山裡的老頭，花了兩年，終於下山來喝了一杯。他說，你的茶太淡了。'); a.abil('外交', 6); a.fame(6); } else { var w = await a.fight({ n: 5, lv: 4, name: '城井的兵', mates: mates(a.s, [NAGA, MATA]) }); await a.say(NAGA, w ? '……贏了。父親，您一句話也沒有罵我。' : '……又輸了。您怎麼在笑？'); a.aff(NAGA, 20); a.abil('統御', 4); if (w) a.fame(6); }
      a.castle(42); a.merit(40);
    } },
    { id: 'q_in', t: '下一個天下人', y: [1589, 4, 1590, 5], k: 10, need: free, dead: gone(HIDE), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '有一天晚上，秀吉喝多了，問身邊的人：我死了以後，誰能拿到天下？大家猜家康，猜前田。'); await a.say(HIDE, '不對不對。是那個瘸腿的。只要他想，我還活著，他就能拿走。'); await a.say(WIFE, '（把這話聽回來，臉色發白）……怎麼辦？'); var i = await a.ask(['第二天就隱居，把家交給長政', '去見秀吉：「您過獎了。我只會下棋。」', '哈哈大笑，倒了一杯酒'], '你那條伸不直的腿，今晚特別痛。');
      await a.say(HIDE, ['隱居？你才四十四歲啊！……（笑著，眼睛沒有笑）好吧。別走太遠。', '哈哈！我開玩笑的！……你的臉，怎麼這麼白？', '（聽說後）他笑了？……嗯。他笑了啊。'][i]); if (i === 0) { a.abil('智力', 4); a.aff(HIDE, 15); } else a.abil(i === 1 ? '外交' : '魅力', 4); await a.say('me', '（太閤大人。您怕的不是我。是年輕時的，您自己。）'); a.v().inkyo = 1;
    } },
    { id: 'q_oda', t: '兩桶酒', y: [1590, 6, 1591, 3], k: 14, need: free, dead: function (s) { return !alive(s, UJIM) && !alive(s, UJIN); }, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '小田原城被圍了三個月。你沒有穿鎧甲，沒有帶刀，叫人扛著兩桶酒、十條魚，一瘸一瘸地走進了城門。'); await a.cg('chr_odawara', '北條家的人圍坐在燭光裡，這場會，已經開了一個月。'); await a.say(UJIM, '你一個人來？不怕，我們把你關起來？'); var i = await a.ask(['「關過了。一年。沒什麼意思。」', '「先喝酒。喝完，我再告訴你外面有多少人。」', '「外面的人，很快就要回家了。您這邊的呢？」']); await a.say(i === 0 ? UJIN : UJIM, ['……（看著你的腿，慢慢把刀放下了）', '……這酒，是京都的。唉。好久沒有喝到了。', '……（看向窗外。城下，有孩子在哭）'][i]);
      await a.say(UJIN, '……我去。用我一個人，換所有的人。'); await a.say('', '城門打開了。氏直送來一把刀和一部書。他說，你是這三個月來，第一個從大門走進來的人。'); a.abil('外交', 7); a.fame(14); a.skill('軍學', 8); a.merit(50); a.feat(['sg_q_oda', '從正門進去', '帶著兩桶酒，打開了小田原的城門。']);
    } },
    { id: 'q_josui', t: '如水', y: [1592, 6, 1594, 12], k: 43, need: free, dead: gone(HIDE), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '你在屋裡下圍棋，下到一半，三成和幾個奉行來了。你說：等一下，這塊就要死了。'); await a.say('', '等你下完，他們已經走了。後來太閤收到一封信，說你怠慢。'); await a.say(MITSU, '……我只寫了事實。'); var i = await a.ask(['剃掉頭髮，改名叫如水', '「石田大人，那盤棋，你其實看得很入神吧？」', '寫好遺書，等太閤的命令']); if (i === 1) { await a.say(MITSU, '……右上角。你應該，先走右上角。'); await a.say('me', '哈哈哈哈！'); a.aff(MITSU, 35); a.v().mitsu = 1; a.abil('魅力', 4); } else await a.say('', i === 0 ? '像水一樣。倒進什麼碗裡，就是什麼樣子。碗破了，它就流走。' : '命令沒有來。太閤看了你的遺書，說：字真醜。然後，就沒有下文了。');
      await a.say('me', '身上褒貶，都隨它去。心裡，很乾淨。'); a.abil('智力', 4); a.v().josui = 1;
    } },
    { id: 'q_ishi', t: '石垣原', y: [1600, 8, 1600, 12], k: 42, need: free, dead: gone(IEY), gap: 10, bg: 'bg_council_jp', go: async function (a) {
      await a.say(INO, '主公，長政大人帶走了所有能打的人。城裡只有老人和孩子。'); await a.say('me', '把庫房打開。'); await a.say('', '你存了一輩子的錢。家臣們一直說你小氣，連瓜皮都要醃起來吃。金子銀子，在大廳裡堆成了山。'); await a.say('me', '會拿槍的，一人一把。騎馬的，拿三把。'); var i = await a.ask(['「領兩次的人？讓他領。今天，不算帳。」', '「老人也收。我就是老人。」', '「告訴他們，我要去拿天下。」'], '門外，排了九千個人。'); pay(a, 300);
      await a.say(MORI, ['主公……您，發燒了嗎？', '哈哈！平均六十歲的大軍！', '（全場安靜，然後，爆出了一陣吼聲）'][i]); var w = await a.fight({ n: 6, lv: 4, name: '大友的兵', mates: mates(a.s, [INO, MORI, KURI]) }); if (!w) { await a.say('', '老人們退得很慢，但是沒有散。再來一次。'); return 'wait'; }
      await a.say(OTOMO, '（剃了頭，走過來）……我輸了。母里大人，謝謝你來勸我。'); await a.say('', '豐後，筑前，筑後。一個月，你拿下了半個九州。你坐在轎子上，腿也不痛了。'); await a.say(KURI, '（跑過來，氣喘吁吁）關原的消息！東軍，贏了！'); await a.say('me', '打了多久？一百天？'); await a.say(KURI, '……一天。'); a.fame(20); a.abil('統御', 7); a.v().ishi = 1; a.feat(['sg_q_ishi', '最後一盤棋', '用一輩子的積蓄，打下了半個九州。']);
      var j = await a.ask(['「……收兵。把佔到的地，都還給家康。」', '「繼續打。往島津去。」', '笑了。笑得停不下來'], '風吹過來，稻子已經熟了。'); if (j === 1) { await a.say(MURA, '黑田大人。可以了。……再走下去，就回不來了。'); await a.say('', '在柳川城外，那個從不打敗仗的年輕人，一個人走過來，對你行了禮。你看了看他，把軍配放下了。'); a.aff(MURA, 30); } else await a.say('', j ? '家臣們以為你瘋了。你擦了擦眼淚，說：我那個兒子，太能幹了。' : '家康收到信，看了很久，對旁邊的人說：……幸好，只有一天。'); a.abil(['政治', '武力', '魅力'][j], 4);
    } },
    { id: 'q_te', t: '另一隻手', y: [1600, 12, 1602, 12], k: 7, need: free, dead: gone(NAGA), bg: 'bg_council_jp', go: async function (a) {
      await a.say(NAGA, '父親！五十二萬石！家康公握住我的手，說全是我的功勞！'); await a.say('me', '哪一隻手？'); await a.say(NAGA, '……右手。'); await a.say('me', '那時候，你的左手在做什麼？'); await a.say('', '燈火跳了一下。兒子的臉，慢慢地白了。'); var i = await a.ask(['「……說笑的。你做得很好。」', '不再說話，把那盤棋收起來', '「蓋城吧。叫福岡。那是我們老家的名字。」']); await a.say(NAGA, ['……父親。您剛剛，不是在說笑吧。', '（坐了很久才走。走之前，替你把被子拉好）', '福岡。……好。我去畫圖。您來當監工。'][i]); a.aff(NAGA, 20); a.abil(['魅力', '智力', '政治'][i], 5);
      await a.cg('sc_edo', '城一點一點蓋起來了。你住在太宰府的小屋裡，每天有孩子跑進來偷吃柿子。你裝作沒有看見。'); a.gold(300);
    } },
    { id: 'q_owari', t: '草鞋和木屐', y: [1603, 6, 1605, 6], k: 8, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '伏見的屋子裡，你躺著，開始罵人。每個來看你的家臣，都被罵了一頓。'); await a.say(NAGA, '父親，大家都很怕您。是不是病得……'); await a.say('me', '（小聲）笨蛋。我是為了你。讓他們覺得，早點換你當家，真好。'); var i = await a.ask(['給他一隻草鞋、一隻木屐', '給他一個用舊了的飯盒', '「把窗子打開。藤花，開了沒有？」'], '你還有一樣東西，要留給他。');
      await a.say(NAGA, ['……這是什麼意思？草鞋和木屐，湊不成一雙啊。', '……飯盒？', '……父親。現在是三月。還早呢。'][i]); await a.say('me', ['打仗的時候，沒有時間等湊成一雙。穿上就跑。……沒有別的意思了，你別想太多。', '百姓有飯吃，你就有國。就這樣。別的，都是我在賣弄。', '……是嗎。我怎麼，看見了呢。'][i]); a.aff(NAGA, 30); a.fame(10); a.abil('魅力', 5); a.feat(['sg_q_end', '如水', '一輩子的棋，下完了。']); a.end(['end_kanbei', '如水', '黑田如水說好了自己會死的日子和時辰，也真的在那個時辰走了。他只留下一句話：別說留下什麼話了。該走的路，別再迷路就好。']);
    } }
  ]);
})();
