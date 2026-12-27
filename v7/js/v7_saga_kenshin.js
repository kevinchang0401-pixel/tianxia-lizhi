/* v7.96 謙信的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。送鹽、單騎闖陣等通說照用。 */
(function () {
  'use strict';
  var SHIN = 'sg_050', KAGEKATSU = 'sg_063', KANE = 'sg_064', KAKI = 'sg_065', USAMI = 'sg_066', AMA = 'sg_067', UJI = 'sg_082', NORI = 'sg_170', SAITO = 'sg_173', HONJO = 'sg_174', NAOE = 'sg_175', TERU = 'sg_206', SAKI = 'sg_500', TORA = 'sg_355', KATSUIE = 'sg_008', MASAKAGE = '長尾政景', AYA = '仙桃院', KOIKU = '天室光育';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function lead(s) { return V7Kuni.myFac(s) === -1 ? '' : '要是越後的當主。'; }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }
  function flag(s, k) { var c = s.flags.chr = s.flags.chr || {}; (c.d = c.d || {})[k] = 'h'; if (c.p === k) c.p = null; }
  function pay(a, n) { n = Math.min(n, a.s.gold); if (n) a.gold(-n); return n; }

  V7Saga.add('sg_062', [
    { id: 'e_bi', t: '毘', y: [1549, 1, 1552, 12], k: 24, need: lead, bg: 'bg_shrine_jp', go: async function (a) {
      await a.cg('life_kenshin_bishamon', '十九歲，你從哥哥手裡接過了春日山城。哥哥說，他終於可以好好睡覺了。'); await a.say(KOIKU, '你七歲來寺裡的時候，最愛爬上屋頂看人打架。現在，輪到別人看你了。'); var i = await a.ask(['「旗上，寫一個毘字。毘沙門天的毘。」', '「我這輩子，不娶妻。」', '「師父，義是什麼？」'], '佛堂裡，毘沙門天踩著惡鬼，低頭看著你。');
      await a.say(KOIKU, ['那位天神站在北邊，替大家擋風。很冷的喔。', '……那你得學會喝酒。冬天很長。', '別人都覺得你虧了，你自己卻睡得著。大概就是那個。'][i]); a.abil(['統御', '武力', '魅力'][i], 4); a.fame(3); a.v().vow = i + 1;
    } },
    { id: 'e_kan', t: '丟了城的管領', y: [1552, 1, 1554, 12], k: 24, need: lead, dead: gone(NORI), bg: 'bg_council_jp', go: async function (a) {
      await a.cg('chr_hirai', '雪夜，有人敲城門。來的是關東管領上杉憲政，全日本武士裡最高的名號之一。他的鞋子，只剩一隻。'); await a.say(NORI, '……城沒了。兒子也沒了。我實在，沒有別的地方可以去。'); await a.say(NAOE, '主公，收留他，就等於和北條開戰。');
      var i = await a.ask(['「先拿熱水來。別的明天再說。」', '「您的城，我去拿回來。」', '「直江，你的鞋借他一下。」']); await a.say(i === 2 ? NAOE : NORI, ['……你不問我，能給你什麼嗎？', '你連條件都沒有說，就答應了？……越後的人，都是這樣嗎？', '……主公。臣只有這一雙。'][i]); a.aff(NORI, 30); a.abil(['魅力', '統御', '魅力'][i], 3); a.fame(6);
      await a.say('', '往後每年秋天，你都會翻過三國峠到關東去。雪一下，又得回來。別人說這叫傻。');
    } },
    { id: 'e_nige', t: '離家出走的當主', y: [1556, 3, 1558, 6], k: 24, need: lead, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '兩個家臣為了田界吵了三年。今天他們又吵到你面前。你忽然放下筷子，走出去，沒有再回來。'); await a.say(USAMI, '（追到路上）主公！您留的這封信……「我不幹了」是什麼意思？'); await a.say('me', '就是字面上的意思。我要去高野山。'); await a.say(MASAKAGE, '（氣喘吁吁，把誓書塞過來）大家都簽了！再也不吵了！求求您回來！');
      var i = await a.ask(['「……簽得真醜。」掉頭回去', '「給我三天。我去看一眼海。」', '「那兩個人，去把界石一起搬回來。」'], '三國峠的雪還沒有融。'); await a.say(USAMI, ['您哭了嗎？……沒有？那是融雪吧。', '好。三天。我們在這裡等，哪裡也不去。', '他們正在搬了。搬到一半又吵起來，不過，這次是一起罵石頭太重。'][i]); a.abil(['魅力', '智力', '政治'][i], 4); a.aff(USAMI, 15);
    } },
    { id: 'e_kyo', t: '兩個人的京都', y: [1559, 3, 1560, 12], k: 8, need: lead, dead: gone(TERU), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '你帶了五千人上京，一路上什麼也沒有搶。京都的人站在路邊，等了半天，才相信真的沒有事。'); await a.say(TERU, '你是第一個，沒有先開口要官位的人。'); await a.say(SAKI, '在下近衛前久，當關白的。聽說越後的雪有兩層樓高？真想去看看。'); var i = await a.ask(['「將軍，我們來比一場劍吧。」', '「關白大人，雪裡沒有歌會，只有酒。」', '「有我在的一天，您就能好好睡覺。」'], '三個年紀差不多的人，喝到了半夜。');
      if (i === 0) { var w = await a.duel(TERU); await a.say(TERU, w ? '……輸得真痛快。已經很久，沒有人肯贏我了。' : '你的劍很直。直得，讓人有點擔心。'); a.skill('劍術', 8); a.fame(w ? 6 : 2); } else await a.say(i === 1 ? SAKI : TERU, i === 1 ? '那就更要去了！歌會，我早就膩了！' : '……這句話，我會記很久。比誰的誓書都久。'); a.aff(TERU, 30); a.aff(SAKI, [10, 30, 10][i]); a.abil('外交', 4); a.fame(6);
    } },
    { id: 'e_oda', t: '小田原城下', y: [1561, 1, 1562, 12], k: 14, need: lead, dead: gone(UJI), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '關東的武士全都來了，十萬人，圍著小田原城。氏康關上城門，安靜得像沒有人住。'); await a.say(KAKI, '主公，城上的鐵砲一直打，您坐在這裡吃便當，會不會……太近了？'); var i = await a.ask(['「茶呢？」繼續坐著，喝完三碗', '「再近一點，才聽得見他們在說什麼。」', '「你們退後。我一個人就好。」']); await a.say('', ['子彈打穿了袖子，打掉了飯糰。你把飯糰撿起來，拍一拍，吃完了。', '城牆上有個老兵喊：喂！那位大人！危險啊！', '那天以後，雙方都有人相信，你真的是神仙。'][i]); a.fame(8); a.abil('武力', 3);
      await a.say('', '城沒有攻下來。你在鎌倉的神社前，接下了管領的職位和上杉的姓。繼承的，還有一大堆別人的麻煩。'); await a.say(NORI, '從今天起，你是我的兒子了。……雖然我們才差七歲。'); var j = await a.ask(['「父親大人。」', '「我去守。您去曬太陽吧。」', '有人在典禮上不肯下馬，用扇子敲了他的頭']); if (j === 2) { await a.say('', '那個人叫成田長泰。他的家從前連在源氏大將面前都不用下馬。當晚，他就帶著兵回家了，後面還跟走了好幾個。'); a.abil('武力', 2); a.fame(-3); } else { a.aff(NORI, 20); a.abil('魅力', 3); }
    } },
    { id: 'e_kawa', t: '妻女山的琵琶', y: [1561, 8, 1562, 12], k: 13, need: lead, dead: gone(SHIN), bg: 'bg_council_jp', go: async function (a) {
      flag(a.s, 'kawanaka'); await a.say('', '你在妻女山上坐了十天。糧道斷了，家臣們急得睡不著，你在彈琵琶。'); await a.say(USAMI, '主公。海津城的炊煙，今天特別多。'); await a.say('me', '……三餐份的飯糰。今天晚上，他們要出門。'); var i = await a.ask(['「把篝火留著，馬嘴綁起來，下山。」', '「甘粕，你留在渡口。」', '「酒。每個人一口。」'], '月亮很亮，河水的聲音很輕。'); if (i === 1) { await a.say(AMA, '一千人擋一萬人？……好啊。這樣，數起來比較方便。'); a.aff(AMA, 25); }
      await a.cg('sc_kawa', '霧散了。武田的本陣就在眼前，風林火山的旗，還沒有來得及轉過來。'); var w = await a.fight({ n: 6, lv: 4, name: '武田的本陣', mates: mates(a.s, [KAKI, AMA]) });
      var j = await a.ask(['一個人，朝那把軍配衝過去', '「柿崎！車懸！不要停！」', '「夠了。別動隊要到了，退。」']);
      if (j === 0) { await a.say('', '帳幕劈開了。那個人坐在折凳上，抬起頭看你，一點也不驚訝，像是等了很久的客人終於到了。'); var d = await a.duel(SHIN); await a.say(SHIN, d ? '……好快。你是，為了什麼這麼拼命？' : '下次，走正門吧。我讓人泡茶。'); await a.say('', d ? '你沒有砍下第二刀。你也不知道為什麼。' : '軍配上留下七道痕跡。你的刀，缺了一個口，從此沒有再磨。'); a.fame(d ? 20 : 12); a.v().sword = 1; } else if (j === 1) { await a.say(KAKI, '哈哈哈！像水車一樣！一圈一圈地打！'); a.aff(KAKI, 20); a.abil('統御', 4); a.fame(w ? 12 : 6); } else { await a.say('', '你退到犀川邊。回頭數人的時候，數了三次，每次都少。'); a.abil('智力', 4); a.fame(4); }
      a.feat(w ? ['sg_e_kawa', '越後之龍', '在川中島，讓武田的本陣動了。'] : ['sg_e_kawa2', '沒有贏家的早晨', '與甲斐之虎打了一整天，誰也沒有贏。']);
    } },
    { id: 'e_shio', t: '鹽', y: [1567, 6, 1570, 6], k: 24, need: lead, dead: gone(SHIN), bg: 'bg_merchant_jp', go: async function (a) {
      await a.say(NAOE, '今川和北條不賣鹽給武田了。甲斐在山裡，沒有海。聽說，已經有孩子生病了。'); await a.say(KAKI, '好機會啊！等他們沒力氣拿刀，我們就……主公？您那是什麼臉？'); var i = await a.ask(['「照平常的價錢，賣給他們。」', '「多送一成。別說是我送的。」', '寫信：「我跟你打的是仗，不是鹽。」'], '桌上放著一碟鹽，配你晚上的酒。');
      if (i === 1) pay(a, 100); await a.say('', ['鹽商的隊伍翻過了雪山。糸魚川的馬夫說，那年甲斐的人，付錢時手都在抖。', '瞞不住的。鹽袋上，有越後才有的草繩結法。', '甲斐回了一把刀。沒有信，只有刀。後來，它一直放在你枕頭旁邊。'][i]); a.aff(SHIN, 40); a.abil('魅力', 6); a.fame(12); a.feat(['sg_e_shio', '送鹽的人', '不在鹽上打仗。']);
    } },
    { id: 'e_tora', t: '小田原來的孩子', y: [1569, 6, 1572, 12], k: 24, need: lead, dead: gone(TORA), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '越後與北條講和了。送來的人質是氏康的兒子，十七歲，漂亮得讓整條走廊的人都忘了走路。'); await a.say(TORA, '……我被送過很多地方。請告訴我，這裡的規矩。'); await a.say(AYA, '弟弟。家裡還有我的兒子顯景。你想好，誰坐哪裡了嗎？');
      var i = await a.ask(['「我把我的舊名字給你。景虎。」', '「這裡的規矩只有一條：吃飯要等大家。」', '「顯景，帶他去看雪。」'], '那孩子站得筆直，手指卻緊緊抓著袖子。'); await a.say(i === 2 ? KAGEKATSU : TORA, ['……我第一次，不用再還回去的東西。', '等……大家？（他愣了一下，坐了下來）', '……（點頭）'][i]); if (i === 2) await a.say('', '他們倆回來時，頭上都是雪。顯景還是一句話也沒說，但把手爐遞了過去。'); a.aff(TORA, [35, 20, 20][i]); a.aff(KAGEKATSU, [0, 10, 30][i]); a.ally('北條家'); a.v().sons = i + 1; a.abil('魅力', 2);
      await a.say('', '那年冬天，你也換了名字。法號叫謙信。');
    } },
    { id: 'e_hashi', t: '放下筷子的晚上', y: [1573, 5, 1575, 12], k: 24, need: function (s) { return lead(s) || (alive(s, SHIN) ? '甲斐還沒有消息。' : ''); }, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '吃飯吃到一半，有人來報：信玄死了。大廳裡，有幾個年輕人歡呼了起來。'); await a.say('me', '……安靜。'); var i = await a.ask(['放下筷子，走到院子裡', '「三天之內，城裡不准奏樂。」', '「這時候打進甲斐的人，不配拿刀。」'], '湯還冒著熱氣。'); await a.say(NAOE, ['主公。……外面在下雨。是雨吧？', '連賣魚的都不吆喝了。大家好像，都有點寂寞。', '柿崎大人把已經穿上的鎧甲又脫下來了，還不好意思讓您知道。'][i]); a.fame(6); a.abil('魅力', 4); await a.say('me', '（關東這麼大。往後，還有誰配得上川中島的霧？）');
    } },
    { id: 'e_tedori', t: '手取川', y: [1577, 7, 1578, 2], k: 32, need: lead, bg: 'bg_council_jp', gap: 15, go: async function (a) {
      await a.say(SAITO, '織田軍渡過手取川了。帶頭的是柴田。他們還不知道，七尾城昨天已經是我們的了。'); await a.say('me', '下雨了。河水，什麼時候會漲？'); var i = await a.ask(['等到半夜，水最高的時候', '現在就打，不給他們回頭的時間', '點起所有的火把，讓他們知道我來了']); await a.cg('chr_mimikawa', ['他們聽說你到了，連夜想退。身後的河，已經不是白天那條河了。', '隊伍一半在岸上，一半在水裡。', '光是看見毘字旗，前排的馬就往後退了。'][i]);
      var w = await a.fight({ n: i === 0 ? 4 : 5, lv: 4, name: '織田的北陸軍', mates: mates(a.s, [SAITO, KAGEKATSU]) }); if (!w) { await a.say('', '雨太大，兩軍都退開了。河還在漲。'); return 'wait'; } await a.say(KATSUIE, '這就是……軍神嗎。退！快退！'); a.fame(14); a.take([32]); a.abil('統御', 5); await a.say('me', '織田，比想像的弱啊。……照這樣，往後的路說不定很好走。'); a.feat(['sg_e_te', '手取川的雨', '一夜之間，把織田的北陸軍推回了河裡。']);
    } },
    { id: 'e_yume', t: '四十九年', y: [1578, 2, 1583, 12], k: 24, need: lead, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.cg('chr_kakegawa', '出陣的日子定在六天後。雪快融了，你一個人在廊上喝酒，配一碟鹽。'); await a.say(KANE, '（還是個少年）主公，醫師說，請您少喝一點。'); await a.say('me', '四十九年，像睡了一覺。一輩子的風光，也不過就是這一杯。'); var i = await a.ask(['把這杯喝完', '「……好。今天，就聽你的。」把酒倒進雪裡', '把兩個兒子都叫來，寫下誰繼承這座城'], '月亮，剛好在杯子裡。');
      if (i === 1) { await a.say(KANE, '……真的嗎？您從來沒有聽過誰的話。'); await a.say('', '六天後，你照常出陣了。關東的櫻花，那一年開得特別早。'); a.abil('統御', 3); a.fame(5); a.feat(['sg_e_sake', '倒進雪裡的酒', '聽了一次勸，多看了好幾年的雪。']); return; }
      if (i === 2) { await a.say(TORA, '父親……您要寫誰？'); var j = await a.ask(['景勝', '景虎', '「你們兩個，一起。」']); await a.say(j === 1 ? TORA : KAGEKATSU, ['……（第一次，說出了很長的一句話）我會守住。也會，照顧他。', '……我以為，我遲早又要被送走。', '……好。'][j]); await a.say('', '因為這張紙，後來越後少流了很多血。沒有人知道，那本來會是什麼樣子。'); a.fame(10); a.feat(['sg_e_kaki', '一張紙', '親手寫下繼承人，越後沒有打那場內戰。']); } else await a.say('', '酒很冷，也很好喝。你站起身，覺得雪地忽然變得很近。');
      a.end(['end_kenshin', '一杯酒', '上杉謙信在出陣前六天倒下。春日山的雪慢慢融了，毘字旗還插在那裡，等著一個不會再遲到的早晨。']);
    } }
  ]);
})();
