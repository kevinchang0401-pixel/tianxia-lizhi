/* v8.04 氏康的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。向疵、地黃八幡、汁掛飯、三國同盟等逸話照用。 */
(function () {
  'use strict';
  var MASA = 'sg_083', TSUNA = 'sg_084', FUMA = 'sg_085', SHIN = 'sg_050', KEN = 'sg_062', YOSHI = 'sg_121', NORI = 'sg_170', GEN = 'sg_178', TERU = 'sg_179', KUNI = 'sg_180', OTA = 'sg_181', TAKA = 'sg_389', SATO = 'sg_394', SABU = 'sg_355', SESSAI = 'sg_122', WIFE = '瑞溪院', NOU = '村長';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }
  function chrd(s, k) { return ((s.flags.chr || {}).d || {})[k]; }
  function lead(s) { return V7Kuni.myFac(s) === -1 ? '' : '要是北條家的當主。'; }

  V7Saga.add('sg_082', [
    { id: 'u_nige', t: '空掉的村子', y: [1549, 1, 1551, 6], k: 14, need: lead, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '春天才地震過。你騎馬去看田，走了三個村子，一個人也沒有。灶是冷的，鋤頭還靠在牆上。'); await a.say(NOU, '（從草叢裡爬出來）殿下……大家都逃了。段錢、棟別錢、夫役，還有一堆小的，算不清。逃了，就不用算了。'); await a.say(GEN, '祖父早雲公當年，收四成。現在，加上零零碎碎的，也許六成了。'); var i = await a.ask(['雜稅全部廢掉，只收一種', '「逃走的人，回來就免他的債。」', '「欠的帳，拿來。」當場燒掉']); a.gold([-150, -100, -200][i]);
      await a.say(i === 2 ? NOU : GEN, ['一種？那些收小稅的代官，會恨您的。……好。恨的人少，活的人多。', '那借錢給他們的人呢？……由我們還？（嘆氣，笑了）好吧。', '（看著火，坐在地上，哭了出來）'][i]); await a.say('', '秋天，灶裡又有煙了。'); a.abil('政治', 9); a.fame(8); a.v().zei = 1; a.feat(['sg_u_zei', '四公六民', '雜稅一次廢掉，逃走的村民都回來了。']);
    } },
    { id: 'u_hako', t: '門口的箱子', y: [1550, 1, 1553, 12], k: 14, need: lead, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '你在城門口放了一個箱子。誰都可以投信，告誰都可以。第一天，箱子裡只有一隻青蛙。第二天，有一封信。'); await a.say(TSUNA, '（念信）「代官量米的斗，比別人的大。」……這個代官，是我的部下。'); var i = await a.ask(['把斗拿來，當著大家的面量', '「你自己去問他。」', '「青蛙是誰放的？」先查這個']); await a.say(i === 2 ? '小孩' : TSUNA, ['……大了一成。（臉都青了）我來處理。用我的俸祿，賠給他們。', '（一個時辰後回來）他承認了。斗，我用腳踩爛了。', '（被帶來，發著抖）……牠說，田裡的水，太少了。我幫牠投的。'][i]); if (i === 2) await a.say('me', '……查一下水路。青蛙說的，也要受理。'); await a.say('', '第三天，箱子滿了。'); a.abil('政治', 5); a.abil('魅力', 5); a.aff(TSUNA, 15); a.fame(5);
    } },
    { id: 'u_hirai', t: '關東管領', y: [1551, 9, 1553, 6], k: 25, need: lead, dead: function (s) { return !alive(s, NORI) || chrd(s, 'hirai') === 'x'; }, bg: 'bg_council_jp', hint: '山內上杉的平井城在上野。', go: async function (a) {
      a.hold('hirai'); await a.cg('life_ujiyasu_kawagoe', '五年前的那個夜裡，你們脫了盔甲，披上白布，衝進八萬人的營。'); await a.say(TSUNA, '（扛著黃色的大旗）河越那一夜，八萬人都給我們打跑了。平井城，今天早上吃飯前就可以。'); await a.say(FUMA, '（不知道什麼時候，站在後面）城裡的人，一半想跑。另一半，已經跑了。'); var i = await a.ask(['「跑的人不要追。留一條路。」', '「地黃八幡，走前面！」', '「派風魔的人，去城裡唱歌。」']); var w = await a.fight({ n: 5, lv: 3, name: '上杉兵', mates: mates(a.s, [TSUNA, TAKA]) });
      if (w) { a.chron('hirai', false); a.take([25]); await a.cg('chr_hirai', '管領丟下了城，往北邊的雪山走去。'); await a.say(NORI, '（回頭看）……越後有一條龍。我會帶他回來的。'); await a.say('me', ['……好走。山上冷。', '（綱成的旗子插在城頭上，黃得刺眼）', '（城裡還有人，在哼那首歌）'][i]); a.fame(12); a.abil('統御', 5); a.feat(['sg_u_hirai', '關東管領', '把關東管領趕出了上野。']); } else { a.chron('hirai', true); await a.say(TSUNA, '……早飯，還是先吃好了。'); a.fame(-3); }
    } },
    { id: 'u_san', t: '三家人', y: [1554, 2, 1555, 12], k: 15, need: lead, dead: function (s) { return !alive(s, YOSHI) || !alive(s, SHIN); }, bg: 'bg_shrine_jp', hint: '駿河的寺裡，有人在等三個人。', go: async function (a) {
      await a.say(SESSAI, '三位都有女兒，都有兒子，後面都有一個敵人。今天只要說一句「好」，就都不用回頭看了。'); await a.say(YOSHI, '本公要往西走。'); await a.say(SHIN, '我要往北。那裡有個人，很煩。'); await a.say('me', '……我要往東。所以，他也會來煩我。'); var i = await a.ask(['「好。」', '「我的女兒怕冷。駿河，冬天有魚吧？」', '看信玄，看了很久，才點頭']); await a.say(i === 1 ? YOSHI : i === 2 ? SHIN : SESSAI, ['（合掌）善哉。貧僧今晚，可以喝一杯了。', '有。鯛魚。我每天叫人，挑一條最大的給她。', '……你在看什麼？……知道了。十年之內，我不會背叛你。'][i]);
      a.ally('今川家'); a.ally('武田家'); a.aff(YOSHI, 20); a.aff(SHIN, 20); a.abil('外交', 8); a.fame(8); a.v().san = 1; a.feat(['sg_u_san', '三國同盟', '三家結成親家，背後從此不用回頭看。']);
    } },
    { id: 'u_shiru', t: '兩次湯', y: [1555, 1, 1559, 6], k: 14, need: lead, dead: gone(MASA), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '一家人吃飯。氏政往飯上澆了一次湯，看了看，又澆了一次。'); await a.say('me', '（放下筷子）……唉。'); await a.say(MASA, '父親？'); var i = await a.ask(['「每天都在吃的飯，還量不準要多少湯。北條家，到我為止了。」', '什麼也不說，自己也澆了兩次', '「量不準沒關係。你要知道，自己量不準。」']);
      await a.say(MASA, ['（臉紅到耳朵）……是。', '（看著你的碗）……父親也？（你說：今天的湯，比較好喝。）', '……那，我以後，先問人。'][i]); await a.say(WIFE, ['您說得太重了。那孩子，晚上都沒有睡。', '（低頭笑，什麼也沒說）', '（點點頭，給你多盛了一碗）'][i]); a.aff(MASA, [-5, 25, 20][i]); a.abil(i ? '魅力' : '智力', 5); a.v().shiru = i;
    } },
    { id: 'u_yuzu', t: '讓位', y: [1559, 10, 1561, 1], k: 14, need: lead, dead: gone(MASA), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '連著兩年歉收，又有瘟疫。路邊，倒著人。'); await a.say(GEN, '老百姓在說，要換一個當主，天才會高興。'); await a.say('me', '……那就換。'); await a.say(MASA, '父親！您才四十五歲！'); var i = await a.ask(['「第一件事，發德政令。用你的名字發。」', '「好事你做，壞事說是我做的。」', '「我不走，就坐在隔壁房間。」']); await a.say(MASA, ['我的名字？……大家會記得，這是新的當主做的。（低下頭）父親……', '……我不會那樣說的。', '（鬆了一口氣，又挺起胸）那我會，常常敲門。'][i]); await a.say('', '你把印章交給他。印上刻著一隻老虎，四個字：祿壽應穩。讓大家都活得久，過得穩。'); a.aff(MASA, 30); a.abil('政治', 5); a.fame(6); a.gold(-100); a.v().yuzu = 1; a.feat(['sg_u_yuzu', '祿壽應穩', '在饑荒的那一年，把當主的印章交給了兒子。']);
    } },
    { id: 'u_ken', t: '十萬人', y: [1561, 2, 1562, 6], k: 14, need: lead, dead: gone(KEN), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '管領說到做到。越後的龍來了，一路上關東的城主全部倒過去，走到小田原的時候，是十萬人。'); await a.say(TERU, '父親，出去打吧！'); await a.say('me', '不出去。他的米，要從雪山那邊背過來。我們的，在後面的倉庫。'); await a.say('', '一個穿白頭巾的人，在城門前面坐下來，開始喝茶。城上的鐵砲響了十幾次，他連袖子都沒有動。'); await a.say(KEN, '……這茶，不錯。'); var i = await a.ask(['「送一點點心給他。」', '「風魔，去燒他的米。」', '在城牆上，也坐下來喝茶']); var ok = true; if (i === 1) ok = await a.fight({ n: 4, lv: 4, name: '運糧隊', mates: mates(a.s, [FUMA, TSUNA]) });
      await a.say(i === 1 ? FUMA : KEN, ['（打開，是蒲燒的魚板）……替我說聲謝謝。', ok ? '燒掉了。火光，連相模灣的漁夫都看見了。' : '只燒了一半。……夠他們吵架了。', '（抬頭，舉了一下杯子）'][i]); await a.cg('life_ujiyasu_odawara', '一個月後，十萬人開始吵架，然後就散了。城裡的魚販，那天照樣開張。'); a.aff(KEN, i === 1 ? -5 : 20); a.fame(14); a.abil('統御', 7); a.v().shiro = 1; a.feat(['sg_u_ken', '小田原不開門', '十萬大軍圍城一個月，一片瓦也沒有少。']);
    } },
    { id: 'u_kizu', t: '正面的傷', y: [1562, 7, 1563, 12], k: 14, need: lead, bg: 'bg_dojo_jp', go: async function (a) {
      await a.say(KUNI, '父親！我第一次上陣，嚇得……躲到馬後面。大哥們都在笑我。'); await a.say('', '你把衣服解開。身上七處，臉上兩處，都是刀傷。沒有一處，在背後。家裡的人叫它「氏康疵」。'); var i = await a.ask(['「我十二歲的時候，聽到鐵砲聲就哭。」', '「怕的時候，臉朝前面就好。」', '「這一處，是跌倒的。」指著眉毛']); await a.say(KUNI, ['父親……哭？（眼睛睜得很大）「哭完，我拿刀要切腹。家老說：會嚇一跳的人，才會準備。」', '朝前面……就算腳在抖？「腳在抖，臉也朝前面。」', '（噗哧笑了出來，肩膀，終於放鬆了）'][i]); a.aff(KUNI, 30); a.aff(TERU, 15); a.abil('魅力', 5); a.abil('武力', 4);
    } },
    { id: 'u_kono', t: '國府台', y: [1564, 1, 1565, 6], k: 26, need: lead, dead: gone(SATO), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '里見和太田，在江戶的對岸集結。大霧，河的那一邊，什麼都看不見。'); await a.say(TAKA, '先鋒讓我去！……（回來的時候，少了一半的人）中計了。他們，假裝退的。'); await a.say(OTA, '（對岸傳來笑聲）北條的老虎，今天是貓啊！'); var i = await a.ask(['「他們現在，一定在喝酒。今晚過河。」', '綱成繞到後面，兩邊夾', '「先把受傷的人，都背回來。」']); await a.say(TSUNA, ['我去聞過了。是酒味，沒錯。', '勝了！勝了！——我先喊，再打。習慣了。', '（背了三個人回來，喘著氣）……好。這下，大家都不想輸了。'][i]); var w = await a.fight({ n: 6, lv: 4, name: '里見軍', mates: mates(a.s, [TSUNA, MASA]) });
      await a.say(w ? SATO : TSUNA, w ? '（馬被射倒了，換了家臣的馬才逃走）……北條，連酒都不讓人喝完！' : '……撤。霧還在，他們追不上。'); a.fame(w ? 12 : -3); if (w) { a.abil('統御', 5); a.merit(200); a.feat(['sg_u_kono', '國府台', '在敵人喝酒慶祝的那個晚上，渡過了河。']); }
    } },
    { id: 'u_shin', t: '破約的人', y: [1568, 12, 1569, 12], k: 14, need: lead, after: ['u_san'], dead: gone(SHIN), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '十四年。信玄打進了駿河。你的女兒沒有轎子可以坐，光著腳，走著逃了出來。'); await a.say('me', '……光著腳？'); await a.say('', '沒有人敢接話。那是你一輩子最生氣的一次。'); await a.say(TERU, '武田軍，已經到城外了！他們在燒房子！'); var i = await a.ask(['不出城。「讓他燒，等他回頭的時候打。」', '「送一雙草鞋給信玄。」', '自己走上城頭，讓他看見']); await a.say(SHIN, ['（看著緊閉的城門）……還是老樣子。走吧，回家。', '……（接過草鞋，看了很久，沒有說話）', '（隔著護城河，互相看著。誰也沒有開口）'][i]); var w = await a.fight({ n: 6, lv: 5, name: '武田軍', mates: mates(a.s, [TERU, KUNI, TSUNA]) });
      await a.say('', w ? '三增的山路上，武田的隊伍斷成了兩截。他們過了河，沒有再回頭。' : '三增的山路上，追兵中了埋伏。氏照和氏邦，拖著殘兵回來，跪著不敢起來。「起來。人回來，就好。」'); a.aff(SHIN, -20); a.fame(w ? 12 : 2); a.abil('統御', 4); a.v().hada = 1;
    } },
    { id: 'u_etsu', t: '昨天的敵人', y: [1569, 3, 1570, 12], k: 14, need: lead, after: ['u_ken'], dead: gone(KEN), bg: 'bg_shrine_jp', go: async function (a) {
      await a.say(GEN, '和越後談和？我們打了十幾年啊。'); await a.say('me', '他在城門口喝茶的那天，我就在想，這個人，說話會算話。'); await a.say(SABU, '（七男，十七歲，坐得很直）人質，我去。'); var i = await a.ask(['「不是人質。是去當他的兒子。」', '「冷的話，寫信。我寄棉衣。」', '「……不想去，可以說。」']); await a.say(SABU, ['……是。那我，會有兩個父親。', '（笑）父親，越後的棉衣，一定比我們的厚。', '（搖搖頭）我想看雪。我，還沒有看過雪。'][i]); await a.say('', '後來聽說，那個人把自己從前的名字給了他：景虎。'); a.ally('上杉家'); a.aff(KEN, 30); a.aff(SABU, 30); a.abil('外交', 8); a.fame(6); a.feat(['sg_u_etsu', '昨天的敵人', '和打了十幾年的越後，結成了親家。']);
    } },
    { id: 'u_end', t: '湯，量對了', y: [1570, 10, 1573, 12], k: 14, need: lead, dead: gone(MASA), bg: 'bg_clinic_jp', go: async function (a) {
      await a.say('', '中風以後，你說話不太清楚了，有時候，也認不得人。那天早上，忽然都很清楚。'); await a.say(MASA, '父親，早飯。'); await a.say('', '他往你的飯上，澆了一次湯。剛剛好。'); var i = await a.ask(['「……剛剛好。」', '「和武田，重新和好吧。」', '「箱子，今天看了嗎？」']); await a.say(MASA, ['（拿著湯勺，手停在半空中，眼淚掉進了碗裡）', '武田？……姊姊的事，您不生氣了嗎？「生氣。但是，那是我的事。國，是大家的事。」', '看了。今天有十一封。……還有一隻青蛙。'][i]); await a.say(TSUNA, '（黃色的旗子，靠在牆邊）我們同一年生的。你，走慢一點。'); a.aff(MASA, 30); a.fame(12); a.abil('政治', 5); a.feat(['sg_u_end', '湯，量對了', '最後一頓早飯，湯剛剛好。']);
      var j = await a.ask(['慢慢地，把飯吃完', '「再一碗。我還要看著你們。」'], '窗外，小田原的魚市開張了。'); if (j === 0) a.end(['end_ujiyasu', '相模之獅', '北條氏康活了五十七年。出殯那天，路邊站滿了種田的人，沒有誰叫他們來。他的城，後來還擋住了很多人。只是到了最後，再也沒有一個人，坐在隔壁房間。']);
    } }
  ]);
})();
