/* v8.04 元親的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。姬若子、一領具足、無鳥島的蝙蝠、鍋蓋與水桶、戶次川等逸話照用。 */
(function () {
  'use strict';
  var NOBU = 'sg_001', HIDE = 'sg_019', MITSU = 'sg_114', DAD = 'sg_237', KOSO = 'sg_238', KIRA = 'sg_239', SON = 'sg_240', MORI = 'sg_108', TANI = 'sg_459', FUKU = 'sg_458', HISA = 'sg_456', HISA2 = 'sg_457', MOTO = 'sg_460', AKI = 'sg_461', ICHI = 'sg_462', SOGO = 'sg_211', SEN = 'sg_296', SHIMA = 'sg_099', WIFE = '齋藤夫人', MONK = '雲邊寺住持', NOU = '一領具足';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }
  function chrd(s, k) { return ((s.flags.chr || {}).d || {})[k]; }
  function lead(s) { return V7Kuni.myFac(s) === -1 ? '' : '要是長宗我部家的當主。'; }

  V7Saga.add('sg_107', [
    { id: 'c_hime', t: '姬若子', y: [1560, 1, 1561, 6], k: 41, need: lead, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('life_motochika_sea', '二十二歲，還沒有上過戰場。你又白又高，不太說話，喜歡待在屋子裡。家臣在背後，叫你「姬若子」。'); await a.say('家臣', '長濱要開戰了。少主，還是在後面看著吧。'); await a.say('me', '……槍，要怎麼用？'); await a.say('家臣', '現在才問？！……眼睛看敵人的眼睛，一直往前刺就對了！'); await a.say('me', '那大將，應該站前面，還是後面？'); await a.say('家臣', '不要先跑，也不要先逃！'); var i = await a.ask(['「知道了。」走到最前面', '「眼睛嗎。」盯著敵人的眼睛', '「我有點怕。所以，我先去。」']);
      var w = await a.fight({ n: 3, lv: 2, name: '本山兵', mates: mates(a.s, [FUKU, KIRA]) }); await a.say('家臣', w ? ['……喂。那是，姬若子？', '他真的，一直看著眼睛，一直刺。沒有停下來。', '怕的人先衝進去了。我們，還站著幹什麼！'][i] : '少主！回來！……可是，他真的沒有先逃。'); await a.say('', '那天以後，他們改叫你「鬼若子」。你還是，不太說話。'); a.abil('武力', 7); a.skill('槍術', 12); a.fame(w ? 12 : 6); a.v().hime = 1; a.feat(['sg_c_hime', '姬若子', '問完槍要怎麼用，就走到了最前面。']);
    } },
    { id: 'c_chichi', t: '不穿喪服', y: [1560, 6, 1562, 6], k: 41, need: lead, bg: 'bg_shrine_jp', go: async function (a) {
      if (alive(a.s, DAD)) { await a.say(DAD, '（躺著）替我辦喪事，辦七天就好。然後，把本山的頭，拿來給我看。那才是喪事。'); a.dead(DAD); } else await a.say('', '父親臨走前交代過：喪事七天就好，然後，去打本山。'); await a.say('', '父親小的時候，岡豐城破了，他是被人藏在箱子裡逃出來的。他花了一輩子，把城拿了回來。'); var i = await a.ask(['第八天，就穿上了甲冑', '在箱子前面，坐了一夜', '「七天，太短了。我要用一輩子。」']); await a.say(KOSO, ['大哥，我跟你去。', '……那個箱子，好小啊。父親，在裡面多久？', '（香宗我部親泰擦擦臉）那我們，兄弟四個人，一起用。'][i]); a.aff(KOSO, 30); a.aff(KIRA, 25); a.abil('統御', 5); a.fame(4);
    } },
    { id: 'c_wife', t: '遠方來的新娘', y: [1563, 1, 1564, 12], k: 41, need: lead, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say(KIRA, '大哥，美濃齋藤家的女兒？隔著海，隔著山，連臉都沒見過。'); await a.say('me', '聽說她家的男人，每一個都很能打。生下來的孩子，不會差。'); await a.say(WIFE, '（下了船，臉色發青，第一句話）……聽說，您要娶的是我娘家的男人？'); var i = await a.ask(['「……是我說錯話了。」', '「暈船嗎？先坐下。」', '（說不出話來，臉紅了）']); await a.say(WIFE, ['（愣了一下，笑了）道歉的時候，倒是很快嘛。', '……（坐下來）謝謝。您沒有他們說的，那麼可怕。', '（看了很久）……鬼若子？我看，是前面那個名字比較像。'][i]); a.abil('魅力', 5); a.fame(3); a.aff(MITSU, 15); a.v().wife = 1;
    } },
    { id: 'c_ryo', t: '一領具足', y: [1564, 1, 1568, 12], k: 41, need: lead, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '田埂上，插著一支槍。槍上綁著草鞋和飯糰。旁邊有個人，正彎著腰插秧。'); await a.say(NOU, '（聽到號角聲，丟下鋤頭，拔起槍就跑，一邊跑一邊穿草鞋）'); await a.say(HISA, '他們一個人，只有一副盔甲，一匹馬。沒有得換。所以叫「一領具足」。'); var i = await a.ask(['「不用交年貢。打完仗，田就是他們的。」', '下田，跟他們一起插秧', '「每個人，再發一副盔甲。」']); if (i === 2) a.gold(-200); await a.say(NOU, ['我的？……寫上我的名字嗎？（握著槍，手在抖）那，我每天都插在田埂上！', '殿、殿下！您插歪了！', '（抱著新的盔甲，捨不得穿）……這個，給我兒子留著。'][i]); a.abil('統御', 6); a.abil('政治', 5); a.fame(6); a.v().ryo = 1; a.feat(['sg_c_ryo', '一領具足', '田埂上插著槍的農夫，後來打下了整個四國。']);
    } },
    { id: 'c_moto', t: '土佐七雄', y: [1568, 1, 1571, 12], k: 41, need: lead, bg: 'bg_council_jp', go: async function (a) {
      await a.say(FUKU, '安藝國虎，還有五千人守在東邊。……還有，本山的城裡，已經沒有鹽了。'); await a.say(KIRA, '本山夫人，是我們的姊姊。'); var i = await a.ask(['「送鹽過去。」', '「等他們來投降。外甥，一個都不准傷。」', '「先打安藝。」']); if (alive(a.s, MOTO)) await a.say(MOTO, ['……（看著鹽，把刀放在地上）打不下去了。', '（帶著孩子，走出了城門）請你們，善待他們。', '……趁這時候來打，你就贏了。你沒有來。'][i]); var w = await a.fight({ n: 5, lv: 3, name: '安藝軍', mates: mates(a.s, [FUKU, HISA, KOSO]) });
      if (w) { if (alive(a.s, AKI)) { await a.say(AKI, '城裡的人，都放過他們吧。我一個人，就夠了。'); a.dead(AKI); } await a.say('', '井水被人下了毒，城就這樣開了。你站在那口井旁邊，站了很久。'); a.fame(12); a.gold(200); a.feat(['sg_c_moto', '土佐七雄', '七家豪族，最後只剩下長宗我部一家。']); } else { await a.say('', '安藝的城，很硬。你退回田裡，等下一次收割。'); a.fame(-2); }
    } },
    { id: 'c_ichi', t: '恩人的兒子', y: [1574, 1, 1576, 6], k: 41, need: lead, dead: gone(ICHI), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '父親躲在箱子裡逃出去，是一條家收留了他。現在一條家的當主，天天喝酒打獵，殺了勸他的家老。他的家臣，跑來求你。'); await a.say(TANI, '一條家的恩，要怎麼算？'); var i = await a.ask(['「把他送去豐後，他的岳父家。船上，多放點酒。」', '「恩，還給他的兒子。」立幼主', '「我親自，去跟他說。」']); await a.say(ICHI, ['……酒？（看了看你）你父親，從前也這樣，一直看著我父親。', '兒子？……也好。那孩子，比我聰明。', '你來了。……我在等，誰會第一個來罵我。沒想到是你。'][i]); await a.say('', '隔年他帶著兵回來了，在四萬十川的對岸。水很清，看得見河底的石頭。'); var w = await a.fight({ n: 5, lv: 3, name: '一條軍', mates: mates(a.s, [FUKU, KIRA]) });
      await a.say('', w ? '你派一隊人往上游走，對岸的人跟著往上游跑。你從下游，走了過去。' : '河水太急。過了幾天，對岸的人自己散了。'); a.fame(w ? 10 : 3); a.abil('智力', 5); if (w) a.feat(['sg_c_ichi', '四萬十川', '土佐一國，在清澈的河邊統一了。']);
    } },
    { id: 'c_nobu', t: '無鳥島的蝙蝠', y: [1575, 1, 1578, 6], k: 8, need: lead, dead: gone(NOBU), bg: 'bg_council_jp', hint: '信長在畿內。', go: async function (a) {
      await a.say(MITSU, '我家的利三，是元親公夫人的哥哥。所以這件事，由我來引見。'); await a.say(NOBU, '元親？聽說過。不過，是無鳥之島的蝙蝠吧。'); await a.say('', '沒有鳥的地方，蝙蝠才能稱王。滿屋子的人，都看著你。'); var i = await a.ask(['「是。蓬萊宮裡，沒有寒冷的冬天。」', '「蝙蝠，是晚上飛的。」', '「我的孩子，請您賜一個字。」']); await a.say(NOBU, ['哦？（笑了）鄉下人，也懂得這種話。', '……（看了你一眼）有意思。那你晚上，小心飛。', '……信。信長的信。拿去。'][i]); await a.say(NOBU, '四國，打下多少，都是你的。'); await a.say(MITSU, '（送到門口，低聲）……這句話，請寫下來留著。'); a.aff(NOBU, 20); a.aff(MITSU, 30); if (alive(a.s, SON)) a.aff(SON, 20); a.abil('外交', 6); a.fame(5); a.v().bat = 1;
    } },
    { id: 'c_futa', t: '水桶的蓋子', y: [1578, 2, 1581, 12], k: 6, need: lead, bg: 'bg_shrine_jp', hint: '阿波的山上，有一座寺。', go: async function (a) {
      await a.cg('life_motochika_oko', '白地，四國的正中央。站在山上的寺裡，四個國都看得見。'); await a.say(MONK, '您想用土佐的蓋子，蓋住整個四國。那就像拿茶壺的蓋子，去蓋水桶。'); var i = await a.ask(['「我的蓋子，是名匠做的。總有一天蓋得住。」', '「……那，請和尚教我，蓋子怎麼變大？」', '「我只是，想讓他們不用再打仗。」']); await a.say(MONK, ['（嘆氣，倒茶）名匠，也有做壞的時候啊。', '……不會變大。不過，可以借別人的蓋子。', '（看了你很久）那句話，請你到最後都不要忘記。'][i]); var w = await a.fight({ n: 6, lv: 4, name: '三好軍', mates: mates(a.s, [TANI, HISA, KOSO]) }); a.abil(i === 0 ? '統御' : '智力', 5);
      if (w) { a.take([6]); await a.say(TANI, '阿波，拿下來了。……殿下，您在看什麼？'); await a.say('me', '水桶。'); a.fame(14); a.feat(['sg_c_futa', '水桶的蓋子', '從四國正中央的山上，走下了阿波。']); } else { await a.say(TANI, '三好那邊，還有人。……慢慢來吧。'); a.fame(-2); }
    } },
    { id: 'c_honno', t: '差一天', y: [1582, 7, 1582, 12], k: 41, need: lead, after: ['c_nobu'], bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '信長的使者來了：四國，只留土佐給你，其他的，還回來。'); await a.say(KOSO, '說好打下多少都是我們的！'); await a.say('', '六月初，大坂的港口，織田的船都已經裝好了米。你的妻子，每天都在寫信給美濃的哥哥。'); var i = await a.ask(['「還給他。我寫信。」', '「沒有一塊地，是他給我的。」', '「把槍，插回田埂上。」']); if (chrd(a.s, 'honnoji') === 'h' || !alive(a.s, NOBU)) { await a.say(TANI, '殿下！京都……信長公，死了！是明智！'); await a.say(WIFE, '……哥哥，也在裡面嗎？'); await a.say('', '船，就停在開船的前一天。你走到海邊，海上，什麼都沒有。'); a.v().kaze = 1; } else await a.say('', '海上來的風，一天比一天緊。'); a.abil('外交', i ? 3 : 6); a.abil('統御', i ? 6 : 3); a.fame(4);
    } },
    { id: 'c_naka', t: '中富川', y: [1582, 8, 1584, 12], k: 6, need: lead, dead: gone(SOGO), bg: 'bg_council_jp', go: async function (a) {
      await a.say(SON, '父親！現在就是機會！讓我當先鋒！'); await a.say('me', '（看著比自己還高的兒子）……槍，會用嗎？'); await a.say(SON, '看著敵人的眼睛，一直往前刺。您說過一百次了。'); await a.say('', '大雨下了五天。勝瑞城泡在水裡，敵兵爬到屋頂上，士兵們划著小船，在屋頂之間打仗。'); var i = await a.ask(['「爬上來的人，用船接走。」', '「信親，走前面。」', '「等水退。青蛙都沒在急。」']); await a.say(SOGO, ['……（渾身濕透，坐在小船上）你們土佐的人，真奇怪。', '那個大個子，是你兒子？……真好。', '（站在屋頂上）……米，已經泡爛了。'][i]); var w = await a.fight({ n: 6, lv: 4, name: '十河軍', mates: mates(a.s, [SON, FUKU, KOSO]) });
      if (w) { a.take([6, 40]); a.fame(16); a.aff(SON, 25); await a.say(TANI, '殿下……四國，都是您的了。蓋子，蓋住了。'); a.feat(['sg_c_naka', '四國', '姬若子，蓋住了整個水桶。']); a.v().yon = 1; } else { a.fame(-2); a.aff(SON, 15); await a.say(SON, '……對不起。下次，我會刺更快。'); }
    } },
    { id: 'c_shi', t: '低頭', y: [1585, 6, 1586, 6], k: 41, need: lead, dead: function (s) { return chrd(s, 'shikoku') === 'x' || !alive(s, HIDE); }, bg: 'bg_council_jp', go: async function (a) {
      a.hold('shikoku'); await a.cg('chr_shikoku', '十萬人，從三個方向，同時上了岸。'); await a.say(TANI, '（剛從前線回來）請投降吧。他們的馬，又高又大，馬鞍閃閃發亮。我們的馬，像狗一樣，鞍是木頭的。他們的米，吃三年也吃不完。我們的人，穿著綁了繩子的破盔甲。十個裡面，贏不了一個。'); await a.say('me', '……你要我，還沒有打就低頭？'); await a.say(TANI, '（跪著，不動）要切腹，我來切。您，不可以。'); var i = await a.ask(['「……木頭的馬鞍，也走到了這裡。」低下頭', '「只打一次。打完再說。」', '「你去跟秀吉說。土佐，不能少。」']); if (i === 1) { var w = await a.fight({ n: 7, lv: 5, name: '羽柴軍', mates: mates(a.s, [SON, FUKU, KOSO]) }); await a.say(HIDE, w ? '哦？那群拿鋤頭的，打贏了？……算了算了！土佐給他！別再打了！' : '打得不錯嘛！土佐給你。你，來大坂玩吧！'); a.fame(w ? 12 : 4); } else await a.say(HIDE, '好好好！元親公！土佐，還是你的！來來來，喝酒！');
      a.chron('shikoku', false); a.give([6, 40], '羽柴家'); a.aff(HIDE, 25); a.aff(TANI, 25); a.abil('外交', 6); a.v().shi = 1; a.feat(['sg_c_shi', '低頭', '為了讓那些綁著繩子的盔甲，都能回家。']);
    } },
    { id: 'c_betsu', t: '戶次川', y: [1586, 12, 1587, 6], k: 42, need: lead, after: ['c_shi'], dead: function (s) { return !alive(s, SON); }, bg: 'bg_council_jp', hint: '去九州，要先到豐後。', go: async function (a) {
      await a.say(SEN, '我是軍監！現在就過河！島津那種鄉下人，一衝就散了！'); await a.say('me', '這條河，人一下去就回不來。等援軍。'); await a.say(SON, '（二十二歲，信長給的名字，比誰都高）父親。那個人，會自己一個人過去的。然後，死掉的都是別人。'); await a.say('', '仙石秀久的兵，已經開始下水了。'); var i = await a.ask(['「信親，你留在岸上。」', '「一起過去。你，不准離開我三步。」', '「……我們家的人，一個都不准動。」'], '十二月，水冷得像刀。');
      var w = await a.fight({ n: 7, lv: 5, name: '島津家久軍', mates: mates(a.s, [SON, TANI]) }); if (alive(a.s, SEN)) await a.say(SEN, '（第一個跑掉了，一路跑回了讚岐）'); if (w) { await a.say(SON, '（全身是血，走了過來）父親。……我一直看著他們的眼睛。'); await a.say('', '你抓住他的手臂，抓得太用力，他叫了出來。你還是，沒有放開。'); a.aff(SON, 50); a.fame(16); a.v().son = 1; a.feat(['sg_c_betsu', '戶次川', '那一天，把信親帶回了家。']); }
      else { a.dead(SON); await a.say('', i === 0 ? '他沒有留在岸上。他看到你被圍住，自己下了水。' : '四面都是釣野伏的人。他站在河灘上，揮著四尺多的長刀，一步也沒有退。'); await a.say(SHIMA, '（把他的盔甲，親自擦乾淨，送了回來）令郎……我們的兵，哭了。'); await a.say('me', '……讓我，也過河。'); await a.say(TANI, '（死死抱住你的腰）殿下！殿下！'); a.abil('魅力', -4); a.v().son = 2; a.fame(3); }
    } },
    { id: 'c_ato', t: '空著的位子', y: [1588, 1, 1590, 12], k: 41, need: lead, after: ['c_betsu'], bg: 'bg_council_jp', go: async function (a) {
      if (a.v().son === 1) { await a.say(SON, '父親，該我來坐這裡了嗎？'); await a.say('me', '坐坐看。會硌屁股。'); await a.say(SON, '……真的。'); await a.say('', '你在旁邊看著他，看了一整個下午。後來你常常一個人笑，家臣們都說，殿下變了。'); a.aff(SON, 30); a.abil('魅力', 8); a.fame(6); return; }
      await a.say('', '信親走了以後，你變了。家臣說一句，你就拍桌子。該讓誰繼承，沒有人敢開口。'); await a.say(HISA2, '最小的盛親，最好控……最好。反對的人，都讓他們切腹吧。'); await a.say(TANI, '殿下。三年前，您會先問那個住持的。'); var i = await a.ask(['「盛親。反對的，殺。」', '「……把大家叫來。我想聽聽看。」', '「信親的女兒，還好嗎？」']); await a.say(i === 0 ? '' : TANI, ['你下了令。有幾個從小一起打仗的人，從此不再出現了。那個位子，還是空的。', '（擦著眼睛）……是。是！我現在就去，叫大家！', '……很好。她長得，跟少主一模一樣，又高又白。昨天她問，槍要怎麼用。'][i]); a.aff(MORI, 25); if (i === 0) { a.fame(-10); a.abil('魅力', -5); a.abil('統御', 4); } else { a.abil('魅力', 6); a.fame(4); }
    } },
    { id: 'c_kuji', t: '鯨魚', y: [1591, 1, 1597, 12], k: 41, need: lead, dead: gone(HIDE), bg: 'bg_port_jp', go: async function (a) {
      await a.say('', '浦戶的海上，漁夫捕到了一隻九尋長的大鯨魚。你說：整隻送去大坂。'); await a.say(TANI, '整、整隻？！'); await a.say('', '七十個人，扛著一隻鯨魚，走進了大坂城。整個城的人，都跑出來看。'); await a.say(HIDE, '哇哈哈哈！整隻的！我活到現在，第一次看見整隻的！'); var i = await a.ask(['「土佐的蓋子，也許蓋不住水桶。但是蓋得住這個。」', '「我們那裡，每年都有。」', '（一句話也沒說，嘴角動了一下）']); await a.say(HIDE, ['……你在記仇啊？哈哈！給他米！八百石！', '每年？！那明年，再來一隻！', '你們看！那個元親，笑了！他笑了！'][i]); a.gold(300); a.aff(HIDE, 25); a.fame(8); a.abil('外交', 5); a.feat(['sg_c_kuji', '鯨魚', '把一整隻鯨魚，扛進了大坂城。']);
    } },
    { id: 'c_end', t: '田埂上的槍', y: [1598, 9, 1601, 12], k: 8, need: null, bg: 'bg_clinic_jp', hint: '元親在京都的伏見養病。', go: async function (a) {
      await a.say('', '伏見的屋子裡，聽不見海的聲音。'); await a.say(MORI, '父親，藥。'); await a.say('me', '……田埂上的槍，還在嗎？'); await a.say(MORI, '在。每一支都在。他們說，號角一響，隨時可以走。'); var i = await a.ask(['「告訴他們，可以拔起來了。去種田吧。」', '「信親，是不是比我高？」', '「槍，怎麼用？……你說說看。」']); await a.say(a.v().son === 1 && i === 1 && alive(a.s, SON) ? SON : MORI, ['……他們，不會拔的。父親。您知道的。', a.v().son === 1 ? '（彎下腰來）高一個頭，父親。' : '……高很多。大哥，走到哪裡都看得見。', '看著敵人的眼睛，一直往前刺。……不要先跑，也不要先逃。'][i]); a.fame(12); a.abil('魅力', 5); a.feat(['sg_c_end', '田埂上的槍', '號角沒有響，槍一直插在那裡。']);
      var j = await a.ask(['閉上眼睛，聽海', '「……藥，拿來。我還要回土佐。」'], '好像有人，在插秧。'); if (j === 0) a.end(['end_motochika', '土佐的出來人', '長宗我部元親活了六十一年。從前大家叫他姬若子，後來叫他鬼若子，最後叫他四國之主。他自己，只喜歡聽人叫他父親。後來國主換了人，田埂上的那些槍，還是沒有拔起來。']);
    } }
  ]);
})();
