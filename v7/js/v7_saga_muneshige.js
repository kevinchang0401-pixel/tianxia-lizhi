/* v8.04 宗茂的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。栗子刺、鎮西一、碧蹄館、柳川開城、雨漏的飯、舊領復歸等逸話照用。 */
(function () {
  'use strict';
  var GIN = 'sg_103', DOSETSU = 'sg_101', SHOUN = 'sg_106', ONO = 'sg_470', YUFU = 'sg_471', HIDE = 'sg_019', IEY = 'sg_035', HIDET = 'sg_046', TADA = 'sg_036', KIYO = 'sg_028', YOSHI = 'sg_097', KAGE = 'sg_073', AKI = 'sg_472', TOTOKI = '十時連貞', NOU = '柳川的農民';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }
  function chrd(s, k) { return ((s.flags.chr || {}).d || {})[k]; }
  function free(s) { return V7Kuni.myFac(s) === -1 ? '你已經有自己的領地了。' : ''; }
  function toku(s) { var c = s.career; return c && c.rankLevel >= 1 && (c.fac || 0) === V7Era.fid('德川家') ? '' : '要在德川家。'; }
  function west(s) { return chrd(s, 'sekigahara') === 'x' || V7Kuni.myFac(s) === -1; }
  function ronin(s) { var c = s.career, f = c && (c.fac || 0); Object.keys(s.flags.conq || {}).forEach(function (k) { delete s.flags.conq[k]; (s.flags.facOv = s.flags.facOv || {})[k] = f; }); delete s.flags.seat; s.career = null; s.flags.meirei = null; s.flags.peers = null; }

  V7Saga.add('sg_102', [
    { id: 't_kuri', t: '栗子的刺', y: [1581, 1, 1583, 6], k: 7, need: free, dead: gone(DOSETSU), bg: 'bg_dojo_jp', hint: '養父道雪在筑前。', go: async function (a) {
      await a.say('', '道雪公沒有兒子，向你的父親要了你。他年輕的時候被雷打中，腳不能走，打仗的時候坐在轎子上，叫人抬進敵陣。'); await a.say('', '山路上，一顆栗子的刺，扎穿了你的草鞋。'); await a.say('me', '好痛！誰、誰幫我拔一下！'); await a.say(YUFU, '（跑過來，抓住你的腳，把刺往裡面按得更深）'); await a.say(DOSETSU, '（在轎子上，看著這邊，眼睛像兩盞燈）'); var i = await a.ask(['咬著牙，繼續走', '「……拔不出來。所以，我不拔了。」', '「父親，您的腳，會痛嗎？」']); await a.say(DOSETSU, ['……嗯。今天晚上，給他多一碗飯。', '哼。嘴巴倒是很會。（嘴角動了一下）', '……不會。（沉默了很久）所以我，有時候很羨慕會痛的腳。'][i]); a.aff(DOSETSU, 30); a.aff(YUFU, 15); a.abil('武力', 6); a.fame(3); a.v().kuri = 1;
    } },
    { id: 't_gin', t: '城主是妻子', y: [1581, 6, 1584, 12], k: 7, need: free, dead: gone(GIN), after: ['t_kuri'], gap: 5, bg: 'bg_council_jp', go: async function (a) {
      await a.say(GIN, '（七歲的時候，就從父親手上接過了這座城）這座城，是我的。你，是來住的。'); await a.say(DOSETSU, '……嗯。說得沒錯。'); var i = await a.ask(['「那，請多關照，城主大人。」', '「我會讓你覺得，讓我住很划算。」', '「……鐵砲，可以借我看看嗎？」她的侍女，全都背著']);
      await a.say(GIN, ['……（愣了一下，把臉轉開）知道就好。', '哼。一年。一年後，我再決定。', '（眼睛亮了，馬上又板起臉）……只能看。不能摸。（最後，讓你打了十發）'][i]); await a.say('', '成親那天，兩個人比賽射箭。她贏了一支，高興了三天。'); a.wed(GIN); a.aff(GIN, 20); a.abil('魅力', 5); a.fame(3); a.v().gin = 1; a.feat(['sg_t_gin', '城主是妻子', '搬進了妻子的城。']);
    } },
    { id: 't_hatsu', t: '初陣', y: [1581, 9, 1584, 12], k: 7, need: free, bg: 'bg_council_jp', go: async function (a) {
      if (alive(a.s, SHOUN)) await a.say(SHOUN, '（親生父親，把一把刀交給你）從今天起，你是立花的兒子。要是哪一天，道雪公要打我，你就當先鋒，來取我的頭。不要用別的刀。'); await a.say(YUFU, '少主，秋月的人來了！請跟在我後面！'); var i = await a.ask(['「不要。你跟在我後面，大家會聽你的，不會聽我的。」', '跟著，但是一直從旁邊超過去', '「你往左，我往右。」']); var w = await a.fight({ n: 4, lv: 3, name: '秋月軍', mates: mates(a.s, [YUFU, ONO]) }); if (alive(a.s, AKI)) await a.say(AKI, ['那個孩子，才十五歲？……誰教出來的。', '喂，那個一直往前跑的，是誰！', '兩邊都有？！到底哪邊才是大將！'][i]); await a.say(DOSETSU, w ? '（聽完了報告，只說了一句）……轎子，抬我回去。今天，我可以睡了。' : '（把你從馬上接下來）……下次。活著，就有下次。'); a.merit(w ? 220 : 110); a.fame(w ? 8 : 4); a.abil('武力', 5); a.aff(DOSETSU, 20); a.aff(SHOUN, 20);
    } },
    { id: 't_raki', t: '轎子空了', y: [1584, 9, 1586, 3], k: 7, need: free, dead: gone(DOSETSU), bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '道雪公在筑後的陣中，病倒了。七十三歲，還在轎子上。'); await a.say(DOSETSU, '……我死了以後，讓我穿著甲冑，面朝柳川，埋在這裡。不照做，我就作祟。'); await a.say(GIN, '不要。父親要回家。'); await a.say('', '屋子裡的家臣，一個一個站起來，都說要切腹陪他。'); var i = await a.ask(['「作祟，就找我吧。我帶您回家。」', '「柳川，總有一天，我去拿來。」', '「死的人已經夠了。你們，都給我坐下。」']); a.dead(DOSETSU); await a.say(GIN, ['（一路走在轎子旁邊，沒有哭）……他要是作祟，我會罵他。', '（看著你）……你剛才說的話，父親，聽見了。', '（頭一次，站在你的後面）……照他說的，坐下。'][i]); a.aff(GIN, 25); a.abil('統御', 6); a.fame(4); a.v().rai = 1;
    } },
    { id: 't_iwaya', t: '岩屋城', y: [1586, 6, 1586, 12], k: 7, need: free, dead: gone(SHOUN), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '島津，五萬人。你的父親紹運，守在前面的岩屋城，七百六十三個人。'); await a.say(TOTOKI, '少主的意思是，請放棄岩屋，一起守這裡。'); await a.say(SHOUN, '（使者帶回來的話）兩個人都在一座城，一次就沒了。我在這裡擋十四天，死三千個敵人。等關白的軍隊到了，你就贏了。……飯，要好好吃。'); var i = await a.ask(['「我去接他！」拔刀上馬', '跪在城頭上，朝那個方向，磕頭', '「……飯，端上來。」']); await a.say(GIN, ['（攔在馬前面）你去了，他的十四天，就白費了！', '（在你旁邊，也跪了下來）', '（看著你，把三碗飯，一口一口吃完。眼淚，一直掉在碗裡）'][i]); await a.say('', '第十四天，煙升起來了。七百六十三個人，一個也沒有逃走。島津的將軍，在他的頭前面跪了下來。'); a.dead(SHOUN);
      var w = await a.fight({ n: 6, lv: 4, name: '島津軍', mates: mates(a.s, [ONO, YUFU]) }); await a.say('', w ? '敵人打不動了，開始後退。你追了出去，把父親的岩屋城，搶了回來。站在焦黑的地上，還有一個飯鍋。' : '你守住了立花山。敵人退的時候，已經沒有力氣再追。'); a.merit(w ? 400 : 200); a.fame(w ? 14 : 6); a.abil('武力', 6); a.v().iwa = 1; a.feat(['sg_t_iwaya', '十四天', '父親用十四天，換來了你的一輩子。']);
    } },
    { id: 't_chin', t: '東之本多，西之立花', y: [1587, 4, 1590, 12], k: 7, need: free, dead: function (s) { return !alive(s, HIDE); }, bg: 'bg_council_jp', go: async function (a) {
      await a.say(HIDE, '九州的一物！忠義，天下第一！剛勇，也是天下第一！……喂，給他柳川，十三萬石！'); await a.say(GIN, '……從立花山，搬走？那是父親給我的城。'); await a.say(HIDE, '來來來，忠勝也過來！東邊有本多忠勝，西邊有立花宗茂！你們兩個，都是天下無雙！'); await a.say(TADA, '（上上下下，看了你一遍）……身上，有幾個傷？'); var i = await a.ask(['「三個。都是栗子。」', '「您呢？」「沒有。」「……太狡猾了。」', '「我的，都在我父親那裡。」']); await a.say(TADA, ['……栗子？哈哈哈哈！', '哈哈！運氣好而已！來，喝酒！', '……（把酒，倒滿了）那，敬令尊。'][i]); a.aff(HIDE, 25); a.aff(TADA, 30); a.rank(6); a.gold(400); a.fame(14); a.aff(GIN, -10); a.v().yana = 1; a.feat(['sg_t_chin', '西國無雙', '東邊有本多，西邊有立花。']);
    } },
    { id: 't_heki', t: '碧蹄館', y: [1592, 4, 1593, 12], k: 7, need: free, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('life_muneshige_night', '隔著海的地方，冬天，雪比腰還高。飯糰凍得像石頭。前面，是看不到尾巴的大軍。'); await a.say(ONO, '三千人，要當先鋒？對面有幾萬。'); await a.say(KAGE, '（六十歲的小早川隆景，坐在火堆旁邊）立花的三千人，抵得上別家一萬。……飯糰，烤一下再吃吧。'); var i = await a.ask(['把飯糰和酒，分給大家，一起烤', '「旗子收起來。讓他們以為，人很少。」', '「太陽出來的時候，衝。他們的眼睛，會張不開。」']); var w = await a.fight({ n: 6, lv: 5, name: '騎兵大軍', mates: mates(a.s, [ONO, YUFU]) }); await a.say('', w ? '霧散了，你站在最前面，馬身上插了兩支箭。整個山谷，忽然安靜了下來。' : '你們擋了半天，擋到了後面的人來。下馬的時候，手指張不開，刀，黏在手上。'); await a.say(KAGE, ['飯糰，好吃吧？', '人很少，結果是真的很少啊。（笑）', '……眼睛張不開的，是我。老了。'][i]); a.aff(KAGE, 20); a.merit(w ? 400 : 200); a.fame(w ? 10 : 4); a.abil('統御', 6); if (w) a.feat(['sg_t_heki', '碧蹄館', '三千人，抵得上別家的一萬。']);
    } },
    { id: 't_otsu', t: '晚了一天', y: [1600, 8, 1600, 9], k: 11, need: free, dead: west, bg: 'bg_council_jp', hint: '西軍約在大津城會合。', go: async function (a) {
      await a.say('', '家康的信先到了：來我這邊，給你五十萬石。'); await a.say(GIN, '（已經分開住了，還是寫了信來）這一仗，西邊會輸。去東邊。'); var i = await a.ask(['「太閤的恩，比五十萬石重。」', '「我知道會輸。所以，更不能去東邊。」', '「……她說的，總是對的。」還是往西走']); await a.say(ONO, ['就知道您會這樣說。馬，已經準備好了。', '（嘆了口氣）屬下，跟您去輸。', '……下次，請把這句話寫在信裡。'][i]); await a.say('', '你被派去打大津城。早一天打下來，就趕得上關原。'); var w = await a.fight({ n: 6, lv: 4, name: '大津守軍', mates: mates(a.s, [ONO]) }); await a.say('', w ? '你的兵，把火藥綁成一小包一小包，掛在肩膀上，射得比別人快三倍。九月十五日的早上，大津開城了。' : '城，還是開了。九月十五日的早上。'); await a.say(TOTOKI, '（從東邊跑來，喘不過氣）關原……今天，半天就……結束了！'); await a.say('me', '……今天？'); a.fame(w ? 8 : 3); a.abil('統御', 4); a.v().otsu = 1;
    } },
    { id: 't_kai', t: '柳川開城', y: [1600, 10, 1601, 3], k: 7, need: free, after: ['t_otsu'], dead: west, gap: 5, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '你在回家的船上，遇見了島津義弘。身邊只剩八十個人。家臣都說：殺了他，替紹運公報仇！'); await a.say('me', '趁人家輸了報仇，不是武士。……我送他回家。'); a.aff(YOSHI, 40); await a.say('', '回到柳川，前面是加藤清正、鍋島直茂、黑田如水。三萬人。'); await a.say(GIN, '（紫色的鎧甲，後面兩百個女兵，全都拿著鐵砲，守在路中間）清正公的大軍，請繞路。'); await a.say(KIYO, '……繞路！那個女人，是真的會開槍！'); var w = await a.fight({ n: 6, lv: 5, name: '鍋島軍', mates: mates(a.s, [ONO]) }); await a.say(KIYO, (w ? '打得漂亮！' : '夠了！') + '宗茂！已經可以了！開城吧！你的家臣，我全部都養！'); var i = await a.ask(['「……把米倉打開，全部分給大家。」', '「我一個人切腹。放過他們。」', '「我去跟她說。」走到了妻子面前']); await a.say(i === 2 ? GIN : i === 1 ? KIYO : NOU, ['（擋在路上，跪了一地）殿下！不要開城！我們也可以打！「就是不想讓你們死，才要開啊。」', '誰准你死的！天下還有幾個立花宗茂！', '……（把鐵砲，慢慢放下來）我說過會輸的。「嗯。」……笨蛋。'][i]); a.aff(KIYO, 35); a.aff(GIN, 25); ronin(a.s); a.fame(12); a.abil('魅力', 7); a.v().ro = 1; a.feat(['sg_t_kai', '柳川開城', '城外跪滿了人，都在求他不要走。']);
    } },
    { id: 't_ame', t: '漏雨的飯', y: [1601, 4, 1603, 12], k: 8, need: null, after: ['t_kai'], bg: 'bg_teahouse_jp', hint: '去京都，等一個不知道會不會來的消息。', go: async function (a) {
      await a.say('', '京都的破屋子。二十幾個家臣，不肯走。他們白天出去做工，挑土，吹尺八討飯，晚上回來，說是「去散步」。'); await a.say('', '有一天，他們把討來的剩飯曬在門口，要做乾糧。忽然，下雨了。大家都不在。'); await a.say(TOTOKI, '（在外面做工，心裡很急）飯還曬著！……不對。殿下要是，會自己跑出來收那種飯，立花家，就真的完了。'); var i = await a.ask(['坐著，看雨。「雨下得真大。」', '「飯，淋濕了。」拿碗去接雨水', '跑出去收，然後，再假裝沒有收']);
      await a.say(TOTOKI, ['（渾身濕透跑回來，看見飯都泡爛了，殿下坐在裡面看書）……太好了。太好了！（抱在一起，又哭又笑）', '……您在做什麼？「粥。你們，不是會冷嗎？」（一屋子的人，都背過了臉去）', '……殿下，袖子是濕的。「漏雨。」……是。屋頂，真的漏得好厲害。'][i]); if (alive(a.s, KIYO)) await a.say(KIYO, '（信）來我這裡吧，一萬石。「多謝。但是，我還想自己，再走一下。」'); a.abil('魅力', 9); a.fame(6); a.v().ame = 1; a.feat(['sg_t_ame', '漏雨的飯', '什麼都沒有了的時候，還有二十幾個人不肯走。']);
    } },
    { id: 't_ginko', t: '信', y: [1601, 9, 1604, 6], k: null, need: null, after: ['t_kai'], dead: gone(GIN), bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '肥後的腹赤村，來了一封信。誾千代在那裡租了一間農家，每天，天還沒亮就起來打水，淋在身上，向稻荷神祈求。村裡的人說，她求的，是同一件事。'); var i = await a.ask(['馬上出發，走了十五天', '回信，寫了一整夜', '把信，貼在胸口']); if (i === 0) { await a.say(GIN, '（瘦了很多，躺在被子裡，還是板著臉）……誰叫你來的。京都那邊，怎麼辦？'); await a.say('me', '城主大人。一年，早就到了。你決定了嗎？'); await a.say(GIN, '（看著天花板，過了很久）……划算。'); await a.say('', '她才三十幾歲。那天早上，水桶裡的水，還是滿的。'); } else await a.say('', (i === 1 ? '回信還在路上的時候，另一封信到了。' : '沒多久，另一封信到了。') + '三十幾歲。她最後說的話是：讓那個人，回家。'); a.dead(GIN); a.abil('魅力', 5); a.v().ginko = i === 0 ? 1 : 2; a.feat(['sg_t_ginko', '誾千代', '她每天打一桶水，求神讓一個人回家。']);
    } },
    { id: 't_edo', t: '五千石，然後一萬石', y: [1604, 1, 1610, 12], k: 26, need: null, after: ['t_ame'], dead: function (s) { return !alive(s, IEY) || !V7Kuni.K.kuni.some(function (q) { return V7Kuni.owner(s, q.i) === V7Era.fid('德川家'); }); }, bg: 'sc_edo', go: async function (a) {
      await a.say(TADA, '（大聲）喂！西國無雙！你怎麼瘦成這樣！……主公！人，我帶來了！'); await a.say(IEY, '關原的時候，要是你早到一天，坐在這裡的，也許不是我。'); await a.say(HIDET, '（年輕的將軍，眼睛發亮）請您，跟我講打仗的事！每天！'); var i = await a.ask(['「我只會講，怎麼輸的。」', '「先從栗子講起吧。」', '「我的家臣，有二十幾個。他們，要一起吃飯。」']); await a.say(i === 2 ? IEY : HIDET, ['那個，比較重要。父親從來不講那個。（家康咳了一聲）', '……栗子？', '……知道了。（在紙上，把五千石，改成了一萬石）陸奧的棚倉。冷一點，不過，有飯。'][i]); a.move('德川家', 5); a.aff(HIDET, 40); a.aff(IEY, 25); a.fame(12); a.gold(200); a.v().edo = 1; a.feat(['sg_t_edo', '棚倉', '從一間漏雨的屋子，回到了大名的位子上。']);
    } },
    { id: 't_osaka', t: '那個人會怎麼走', y: [1614, 10, 1616, 6], k: 10, need: free, after: ['t_edo'], bg: 'sc_osaka', go: async function (a) {
      await a.say(HIDET, '宗茂！大野治房退了！現在，追上去嗎？'); await a.say('', '你看著遠處的旗子。你認得那種退的方法。從前，你也這樣退過。'); var i = await a.ask(['「不要動。他們，還會再來一次。」', '「將軍的本陣，往後退一點。」', '「我去前面。」四十九歲，還是站在最前面']); var w = await a.fight({ n: 6, lv: 5, name: '大坂方' }); await a.say(HIDET, w ? ['……真的又來了！你怎麼知道的！「因為，輸過。」', '（剛剛坐的地方，插滿了箭）……我，再也不會不聽你的話了。', '（遠遠看著那個背影）父親說得對。那樣的人，全天下只有一個。'][i] : '（扶起你）夠了！夠了！大家都看見了！'); a.merit(w ? 500 : 260); a.fame(w ? 12 : 5); a.aff(HIDET, 20); a.abil('智力', 5); if (w) a.feat(['sg_t_osaka', '因為，輸過', '敵人會怎麼走，只有輸過的人知道。']);
    } },
    { id: 't_kaeri', t: '回家', y: [1620, 11, 1625, 12], k: 7, need: toku, after: ['t_edo'], bg: 'bg_council_jp', go: async function (a) {
      await a.say(HIDET, '柳川，沒有人了。……你，回去吧。'); await a.say('', '關原輸了的大名裡面，只有你一個，回到了自己原來的城。整整二十年。'); await a.cg('life_muneshige_yanagawa', '路邊，站滿了人。有些人，當年跪在這裡，求你不要開城。他們的頭髮，都白了。'); await a.say(NOU, '（跪著，抬起頭來）殿下……好久，不見了。'); var i = await a.ask(['「我回來了。飯，吃了嗎？」', '「米倉，還是空的吧？」', '先去看，她住過的屋子']); await a.say(i === 2 ? '' : NOU, ['還沒！大家都在等您！從早上，就在等了！', '（笑著哭了）空的！您當年，全部分光了嘛！', '院子裡，水桶還在。你打了一桶水，淋在石頭上。「城主大人。我把城，拿回來了。……划算吧？」'][i]); (a.s.flags.facOv = a.s.flags.facOv || {})[7] = a.s.career.fac || 0; a.castle(7); a.rank(7); a.fame(20); a.abil('魅力', 8); a.gold(300); a.v().kaeri = 1; a.feat(['sg_t_kaeri', '回家', '二十年後，回到了同一座城。天下，只有這一個人。']);
    } },
    { id: 't_end', t: '那個時候', y: [1638, 1, 1645, 12], k: null, need: null, after: ['t_kaeri'], bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '七十幾歲了。島原打仗，將軍還是把你叫了去。你站在城下，看了看，說：今天晚上，他們會出來。晚上，他們真的出來了。年輕人都在說：武神，又來了。'); await a.say('年輕的家臣', '請您說一說，您打過最厲害的仗！'); var i = await a.ask(['「下雨的那天。飯，淋濕了。」', '「我輸給了妻子。射箭，差一支。」', '「我父親的。十四天。」']); await a.say('年輕的家臣', ['……飯？（老家臣們在後面，全都笑了起來，笑到擦眼淚）', '……您也會輸嗎？「每次都輸。」', '（端端正正地，坐直了）……請您，告訴我們。'][i]); a.fame(12); a.feat(['sg_t_end', '那個時候', '講了一輩子，最厲害的是一鍋淋濕的飯。']); var j = await a.ask(['「今天，就講到這裡。」', '「好。那，從栗子開始講起。」'], '院子裡，掉了一顆栗子。'); if (j === 0) a.end(['end_muneshige', '西國無雙', '立花宗茂七十六歲。他有三個父親：一個給了他命，一個給了他名字，一個給了他雨天的飯。輸得乾乾淨淨，又回到了原來的地方。柳川的水，到現在還是很清。']);
    } }
  ]);
})();
