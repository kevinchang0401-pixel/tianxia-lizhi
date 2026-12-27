/* v7.98 義弘的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。木崎原、報時的貓、敵中突破、老來聽戰鼓吃飯等逸話照用。 */
(function () {
  'use strict';
  var HIDE = 'sg_019', MITSU = 'sg_027', IEY = 'sg_035', TADA = 'sg_036', NAOM = 'sg_040', YOSHIHISA = 'sg_096', TOSHI = 'sg_098', IEHISA = 'sg_099', TOYO = 'sg_487', CHOJU = 'sg_491', NIIRO = 'sg_246', YAMADA = 'sg_490', SORIN = 'sg_100', DAD = 'sg_245', GRAN = '島津忠良', WIFE = '宰相殿', HISAYASU = '島津久保', TADATSUNE = '島津忠恒', ITO = '伊東祐安', TORII = '鳥居元忠', MURA = 'sg_102', NEKO = '貓';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function free(s) { return V7Kuni.myFac(s) === -1 ? '你已經有自己的領地了。' : ''; }
  function shima(s) { return V7Kuni.myFac(s) === -1 || V7Kuni.myFac(s) === V7Era.fid('島津家') ? '' : '要在島津家。'; }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }
  function chrd(s, k) { return ((s.flags.chr || {}).d || {})[k]; }

  V7Saga.add('sg_097', [
    { id: 'z_iwa', t: '四個兄弟', y: [1554, 9, 1556, 12], k: 5, need: shima, bg: 'bg_dojo_jp', go: async function (a) {
      await a.say(GRAN, '（祖父坐在廊上，看著四個孫子）義久，有當大將的德。義弘，勇猛，而且會想。歲久，懂得算輸贏。家久，會打仗，像個妖怪。'); await a.say(IEHISA, '爺爺，妖怪是稱讚嗎？'); await a.say(TOSHI, '是。'); var i = await a.ask(['「我會站在大哥的前面。」', '「我們四個，誰最會吃？」', '「會想？我現在在想，晚飯吃什麼。」'], '櫻島，冒著煙。'); await a.say(YOSHIHISA, ['……那，我會站在你後面。一輩子。', '（舉手）……我。', '……爺爺，您確定嗎？'][i]); await a.say('', '那年秋天，岩劍城。你第一次上戰場，砍下了一個首級，也中了五支箭。'); var w = await a.fight({ n: 3, lv: 2, name: '岩劍城的兵', mates: mates(a.s, [YOSHIHISA]) }); a.fame(w ? 8 : 3); a.abil('武力', 4); [YOSHIHISA, TOSHI, IEHISA].forEach(function (x) { a.aff(x, 20); });
    } },
    { id: 'z_tsuma', t: '園田的姑娘', y: [1560, 1, 1570, 12], k: 5, need: shima, bg: 'bg_tavern_jp', go: async function (a) {
      await a.say('', '你騎馬經過一個村子。有個姑娘在河邊洗白蘿蔔。你口渴了，跟她要一根。'); await a.say(WIFE, '（把蘿蔔放在籃子上，遞過來）請。……我的手是濕的，不好意思直接給您。'); var i = await a.ask(['第二天，又去要了一根', '「妳叫什麼名字？」', '「……蘿蔔，很甜。」']); await a.say(WIFE, ['大人。您昨天的，已經吃完了？', '……大人。您臉上，有泥巴。', '……那是，還沒有煮過的。很辣才對。'][i]); await a.say('', '家臣們都反對：她是鄉下武士的女兒。你說，那又怎麼樣。'); a.abil('魅力', 6); a.fame(3); a.v().tsuma = 1; await a.say('', '後來你一生出門打仗，寄了幾十封信回家，開頭都是同一句：妳還好嗎？我夢見妳了。');
    } },
    { id: 'z_kizaki', t: '木崎原', y: [1572, 5, 1574, 6], k: 5, need: shima, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '伊東的三千人，半夜過了國境。你的城裡，有三百個人。'); await a.say(WIFE, '（穿著鎧甲，抱著孩子）裡面有我。你去吧。'); var i = await a.ask(['把兵分成三隊，藏在路的兩邊', '在山上插滿旗子，讓農民敲鍋子', '「去泡個水。天氣太熱了，他們一定也會想洗澡。」']); await a.say('', ['你自己帶著最少的一隊，走在大路的正中間。', '老人和小孩，在山上敲得很開心。', '他們真的，在河邊脫了鎧甲。'][i]); var w = await a.fight({ n: 6, lv: i === 2 ? 3 : 4, name: '伊東的兵', mates: [] }); await a.say(ITO, w ? '三百人？……不可能。山上還有，路上還有，到處都有……！' : '嘖！那個人，是鬼嗎！再退！再退！'); if (w) await a.say('', '你的馬，在最後跪了下來，讓你躲過了一槍。那匹馬後來活到八十三歲，大家說那是馬的歲數，換算過的。你替牠立了一座墳。'); a.fame(w ? 18 : 6); a.abil('統御', 6); a.merit(60); a.skill('軍學', 10); if (w) a.feat(['sg_z_kizaki', '三百對三千', '在木崎原，贏了十倍的敵人。']);
    } },
    { id: 'z_mimi', t: '耳川', y: [1578, 10, 1579, 6], k: 44, need: shima, dead: function (s) { return !!chrd(s, 'mimikawa') && chrd(s, 'mimikawa') !== 'h'; }, bg: 'bg_council_jp', go: async function (a) {
      a.hold('mimikawa'); await a.say('', '大友宗麟帶了四萬人南下，扛著十字架，說要在這裡，蓋一座神的城。家久守著高城，只有三千人。'); await a.say(YOSHIHISA, '釣魚，要先有餌。'); await a.say(IEHISA, '（在城裡）我就是那個餌，對吧？我知道。沒關係。'); var i = await a.ask(['「我去當餌。讓家久，當魚鉤。」', '假裝逃走，逃得很難看', '「大哥，這場打完，一起去泡溫泉。」']); await a.cg('chr_mimikawa', '退到河邊，你們忽然全部轉過身來。左邊，右邊，後面，都是島津的旗。'); var w = await a.fight({ n: 6, lv: 4, name: '大友的兵', mates: mates(a.s, [YOSHIHISA, IEHISA]) });
      a.chron('mimikawa', !w); await a.say('', w ? '大友的軍隊，一路被追到耳川。河水漲了。那天以後，九州換了主人。' : '他們守住了河邊。大家都沒有力氣了，坐在河的兩岸，互相看著。'); await a.say('', '你在河邊，替兩邊的人，各立了一塊碑。'); a.fame(w ? 15 : 5); a.merit(60); a.abil('統御', 5); [YOSHIHISA, IEHISA].forEach(function (x) { a.aff(x, 15); }); if (w) a.feat(['sg_z_mimi', '釣野伏', '四兄弟，在耳川釣起了一條大魚。']);
    } },
    { id: 'z_kyu', t: '二十萬人', y: [1587, 4, 1587, 12], k: 5, need: shima, dead: gone(HIDE), bg: 'bg_council_jp', go: async function (a) {
      await a.cg('chr_kyushu', '九州，差一點就是你們的了。然後，秀吉來了。二十萬人，從海的那一邊，走了一整個月，還沒有走完。'); await a.say(YOSHIHISA, '……我已經剃頭了。我去道歉。'); await a.say(TOSHI, '當初我說過，那個人從農民爬到關白，不是普通人。你們都不聽。現在你們要投降，換我不聽了。'); var i = await a.ask(['「再打一次。讓他記住島津。」', '「大哥，我陪你去。」', '坐在歲久旁邊，喝酒']);
      if (i === 0) { var w = await a.fight({ n: 7, lv: 5, name: '秀長的兵', mates: mates(a.s, [IEHISA]) }); await a.say('', w ? '根白坂的柵欄，被你一個人推倒了三段。秀吉後來一直問：那個人，叫什麼名字？' : '柵欄後面，全是鐵砲。你的家臣，把你從地上拖了回來。'); a.fame(w ? 15 : 5); a.abil('武力', 5); } else if (i === 1) { await a.say(HIDE, '（把自己的刀，遞給跪著的義久）腰上空空的，很冷吧？拿去。'); await a.say('me', '（……這個人，不怕我們殺了他嗎。……輸了。）'); a.aff(HIDE, 15); a.abil('外交', 6); } else { await a.say(TOSHI, '二哥。你什麼都不說，反而比較吵。'); a.aff(TOSHI, 40); a.abil('魅力', 5); } await a.say('', '薩摩、大隅、日向的一部分，留了下來。你們輸得，剛剛好。');
    } },
    { id: 'z_neko', t: '七隻貓', y: [1592, 4, 1593, 12], k: 43, need: shima, bg: 'bg_port_jp', go: async function (a) {
      await a.say('', '要渡海去朝鮮了。國內沒有船，沒有錢，你是最後一個到的。日本第一的，大遲到。'); await a.say(HISAYASU, '父親，為什麼要帶貓？'); await a.say('me', '看牠們的眼睛，就知道現在是幾點。早上圓圓的，中午像一根針。'); await a.say(NEKO, '喵。'); var i = await a.ask(['給兒子的那隻，取名叫安', '「還有，晚上很冷。貓，很暖。」', '自己抱一隻，塞進鎧甲裡']); await a.say(HISAYASU, ['好像我的名字喔。……父親，您該不會，是先幫貓取的吧？', '……您其實，只是喜歡貓吧。', '（憋著笑）父親，您的鎧甲，在喵喵叫。'][i]); a.abil('魅力', 5);
      await a.say('', '第二年的秋天，久保病死在巨濟島上。二十一歲。那隻叫安的貓，活著回了家。'); await a.say('me', '……中午了嗎。牠的眼睛，怎麼看，都是圓的。'); a.v().hisa = 1; a.fame(3); a.feat(['sg_z_neko', '報時的貓', '七隻貓渡了海，兩隻回來了。']);
    } },
    { id: 'z_shi', t: '鬼石曼子', y: [1598, 9, 1599, 6], k: 43, need: shima, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('chr_miki', '泗川的冬天。太閤已經死了，可是沒有人能說。你們七千人，外面，是好幾萬的明軍。'); await a.say('', '晚上，大家圍著同一堆火睡覺。別家的陣裡，每天都有人凍死。島津家，沒有。因為大將跟足輕，擠在一起睡。'); await a.say('足輕', '大、大人，您的腳，壓到我了……'); var i = await a.ask(['「忍耐一下。這樣比較暖。」', '「明天，把米倉燒掉。讓他們以為我們完了。」', '「等他們走到城門底下，再開槍。」']); var w = await a.fight({ n: 7, lv: 4, name: '明軍', mates: [] }); await a.say('', w ? '敵人的火藥桶爆炸了，煙把天都遮住了。你們，從煙裡面衝了出去。後來，那邊的媽媽哄小孩都說：再哭，石曼子就來了喔。' : '城牆只剩一半。但是火，還在燒。大家，都還在。'); await a.say('me', '走吧。回家。'); a.fame(w ? 20 : 8); a.abil('統御', [5, 7, 7][i]); a.skill('鐵砲', 12); a.merit(80); if (w) a.feat(['sg_z_oni', '鬼石曼子', '用七千人，換來了回家的路。']);
    } },
    { id: 'z_fushi', t: '走路來的薩摩人', y: [1600, 6, 1600, 8], k: 8, need: free, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '六十六歲，你在京都，身邊只有兩百個人。家康請你幫忙守伏見城。你去了。'); await a.say(TORII, '島津？沒聽說過這件事。請回。'); await a.say('', '你在城門外站了一會兒。城裡的人，舉起了槍。'); await a.say('me', '……這下，沒有地方可以站了。只好，站到另一邊去。'); await a.say(YOSHIHISA, '（信）國內不能派兵。不是不肯，是真的沒有。'); var i = await a.ask(['寫信回家：「能來的人，就來吧。用走的也好。」', '「兩百人，也夠了。」', '抱著貓，等']); await a.say('', '七月。路的那一頭，有人在跑。光著腳，扛著槍，從薩摩一路跑過來的。一個，兩個。有一個，把田裡的鋤頭丟下，就來了。'); await a.say(CHOJU, '殿下——！我來了！第、第一名！'); await a.say(TOYO, '伯父！我也來了！'); await a.say('', '數一數，一千五百人。你把臉，轉到了旁邊去。'); a.abil('魅力', 9); a.aff(TOYO, 40); a.aff(CHOJU, 40); a.fame(6); a.v().hashi = 1;
    } },
    { id: 'z_nuke', t: '往前面撤退', y: [1600, 9, 1600, 12], k: 1, need: free, dead: function (s) { return chrd(s, 'sekigahara') === 'x' || !alive(s, IEY); }, bg: 'bg_council_jp', go: async function (a) {
      a.hold('sekigahara'); a.chron('sekigahara', false); await a.say(MITSU, '（渾身是泥）島津大人！請進攻！現在！'); await a.say(TOYO, '今天，各打各的。請回吧。'); await a.cg('sc_seki', '中午過後，西軍全都垮了。整個戰場上，只剩下你們，像海裡的一塊石頭。一千五百人，四面都是敵人。'); await a.say(TOYO, '伯父。往哪裡逃？'); await a.say('me', '……敵人最多的，是哪一邊？'); await a.say(TOYO, '前面。家康的本陣。'); var i = await a.ask(['「那就，往前面。」', '「把旗子都丟掉。頭盔也丟掉。」', '「我就死在這裡。你們走。」']);
      if (i === 2) await a.say(TOYO, '伯父死在這裡，我們一千五百人，是為了什麼用跑的來的？！'); var w = await a.fight({ n: 7, lv: 5, name: '東軍', mates: mates(a.s, [TOYO, CHOJU]) }); await a.say(IEY, '……（看著那群人，從自己的本陣前面衝過去）……那是什麼？'); await a.cg('life_yoshihiro_sekigahara', '然後，是捨奸。每跑一段，就有幾個人坐下來，舉起槍，等。打完一槍，就衝回去。沒有人，是被命令的。'); await a.say(CHOJU, '（披上你的陣羽織）我是島津兵庫頭！今天，就到這裡啦！'); a.dead(CHOJU);
      if (w) { await a.say(TOYO, '（全身都是血，追了上來，還在笑）伯父！井伊的手，被我打中了！'); await a.say('me', '……你這個，笨蛋。（抓著他的領子，抓了很久）'); a.aff(TOYO, 50); } else { a.dead(TOYO); await a.say('', '豐久沒有追上來。後來，有人撿到了他的鎧甲，上面全是洞。'); } await a.say('', '翻過了山，數一數。八十個人。'); a.fame(28); a.abil('武力', 6); a.abil('統御', 6); a.v().nuke = w ? 1 : 2; a.feat(['sg_z_nuke', '往前面撤退', w ? '從關原的正中央，衝了出去，還帶回了豐久。' : '從關原的正中央，衝了出去。']);
    } },
    { id: 'z_fune', t: '住吉的船', y: [1600, 10, 1601, 6], k: 10, need: free, after: ['z_nuke'], bg: 'bg_port_jp', go: async function (a) {
      await a.say('', '你們吃了馬，走過了伊賀，走到了堺。你的妻子，還在大坂城裡當人質。'); await a.say('家臣', '殿下！船準備好了！追兵就在後面！請快上船！'); var i = await a.ask(['「她不上船，我就不上船。」', '自己剃了頭，扮成和尚去接她', '「派人去。告訴她：蘿蔔，很甜。」']); await a.say(WIFE, ['……你啊。六十六歲了，還這麼任性。', '……（看著你的光頭，看了很久）……大人。您臉上，有泥巴。', '（聽了口信，笑著哭了出來，站起來就走）'][i]); await a.cg('life_yoshihiro_sea', '船開了。經過瀨戶內海的時候，遠遠地，有一支船隊靠了過來。是立花宗茂，他也打輸了，要回家。'); await a.say(MURA, '島津大人。……您殺了我的父親。現在您身邊，只有八十個人。'); await a.say('家臣', '立花大人！快動手啊！'); await a.say(MURA, '趁人家輸了報仇，不是武士。……我護送您，到薩摩。'); a.aff(MURA, 50); a.abil('魅力', 8); a.fame(8); a.v().fune = 1; a.feat(['sg_z_fune', '一起回家', '帶著妻子，和從前的敵人一起回了家。']);
    } },
    { id: 'z_kaji', t: '一寸也不讓', y: [1601, 1, 1602, 12], k: 5, need: shima, after: ['z_nuke'], bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '家康派了三萬人，停在國境外面。大哥一句話也沒有讓：不去道歉，不交地，要打就來。一邊說，一邊寫了非常客氣的信。'); await a.say(YOSHIHISA, '你惹的麻煩，真大。'); await a.say('me', '……對不起，大哥。'); await a.say(YOSHIHISA, '我說過了。我會站在你後面，一輩子。'); var i = await a.ask(['在櫻島蟄居，每天釣魚', '「把我的頭送去吧。」', '「我們，再釣一次大魚？」']); await a.say(i === 1 ? NIIRO : YOSHIHISA, ['……釣到了記得分我。', '不准！您的頭，是一千五百個人換回來的！', '（難得，笑了出來）……好啊。這次，換我當餌。'][i]); await a.say(IEY, '……算了。那個國，太遠了。而且，那個老頭的部下，每一個都會坐下來等我。'); await a.say('', '關原輸了的大名裡面，一寸地都沒有少的，只有島津。'); a.aff(YOSHIHISA, 40); a.abil('外交', 8); a.fame(12); a.feat(['sg_z_kaji', '一寸也不讓', '打輸了關原，一寸地也沒有少。']);
    } },
    { id: 'z_end', t: '戰鼓', y: [1611, 1, 1619, 12], k: 5, need: shima, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '八十幾歲了。加治木的屋子裡，你坐在被子上，不吃飯，也不說話。兄弟們，都走了。妻子，也走了。'); await a.say(TADATSUNE, '父親，請吃一點吧。'); await a.say('', '沒有反應。家臣們互相看了看，點點頭，然後，走到院子裡。'); await a.say('家臣們', '哇啊啊啊啊——！殿下！敵人來了——！出陣啦——！'); await a.say('', '你的眼睛，亮了。'); var i = await a.ask(['「……飯！」', '「人數？」', '「豐久呢？叫他，不要跑太前面。」']); await a.say('家臣們', ['（哭著，把飯端了上來。你吃了三碗）', '一、一千五百人！全都到齊了！', a.v().nuke === 1 ? '（豐久跑了進來，滿頭白髮）在！伯父！我在這裡！' : '……是！豐久大人說，他先到前面去，等您了！'][i]); a.fame(12); a.abil('魅力', 6); a.feat(['sg_z_end', '戰鼓', '聽見戰鼓，就會吃飯的老人。']);
      var j = await a.ask(['站起來，走到前面去', '「……好吃。明天，也這樣叫我。」'], '院子裡的喊聲，還沒有停。'); if (j === 0) a.end(['end_yoshihiro', '鬼島津', '島津義弘八十五歲。他走了以後，十三個家臣，違反禁令，也跟著走了。後來每年秋天，薩摩的人都會穿上鎧甲，走很遠的夜路，去看他。一邊走，一邊喊：別忘了關原。']);
    } }
  ]);
})();
