/* v8.04 半藏的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。槍半藏、信康介錯、伊賀越、半藏門等逸話照用。 */
(function () {
  'use strict';
  var IEY = 'sg_035', TADA = 'sg_036', MASA = 'sg_037', SAKAI = 'sg_038', YASU = 'sg_039', NAOM = 'sg_040', NOBUYASU = 'sg_045', MOMO = 'sg_132', HANZO2 = '渡邊守綱', CHAYA = '茶屋四郎次郎', DAD = '服部保長', CHIKU = '竹庵', IGA = '伊賀眾', SON = '服部正就', NUN = '守墓的老尼';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }
  function chrd(s, k) { return ((s.flags.chr || {}).d || {})[k]; }
  function toku(s) { var c = s.career; return c && c.rankLevel >= 1 && (c.fac || 0) === V7Era.fid('德川家') ? '' : '要在德川家。'; }

  V7Saga.add('sg_042', [
    { id: 'h_na', t: '不會隱身的人', y: [1560, 1, 1561, 12], k: 2, need: toku, bg: 'bg_dojo_jp', go: async function (a) {
      await a.say(TADA, '喂！你就是伊賀的服部？變不見一次來看看！'); await a.say('', '從小到大，你聽了一千次。父親是伊賀出來的忍者。你，生在三河，長在三河。'); await a.say('me', '……我不會。我會用槍。'); await a.say(HANZO2, '哦？我也叫半藏，我也用槍！來，看哪一個半藏厲害！'); var i = await a.ask(['「好。輸的人，請喝酒。」', '「你先變不見給我看。」', '一句話不說，把槍拿起來']); await a.say(HANZO2, ['（兩個人打到天黑，槍都斷了）……酒，一人一半！', '……哈哈哈！這個傢伙，會說笑話的嘛！', '（擋了三下，手麻了）……好。以後你叫「鬼半藏」，我叫「槍半藏」！'][i]); a.skill('槍術', 14); a.abil('武力', 5); a.aff(TADA, 20); a.fame(4); a.v().na = 1; a.feat(['sg_h_na', '兩個半藏', '一個叫槍半藏，一個叫鬼半藏。']);
    } },
    { id: 'h_kami', t: '上之鄉城的夜', y: [1562, 1, 1563, 6], k: 2, need: toku, dead: gone(IEY), bg: 'bg_council_jp', go: async function (a) {
      await a.say(IEY, '（二十歲的主君，聲音很小）我的妻子和兒子，還在駿府。今川家，隨時會殺了他們。……我要抓鵜殿的兒子，去換。要活的。'); await a.say(DAD, '（父親跪在旁邊）伊賀的老朋友，我叫得到八十個。……半藏，你帶路。'); await a.say('me', '父親，我只會用槍。'); await a.say(DAD, '所以叫你走前面。看得見的那個，也很重要。'); var i = await a.ask(['從正門衝，讓他們都看你', '跟著他們，爬牆', '穿今川兵的衣服，走進去']); var w = await a.fight({ n: 4, lv: 3, name: '上之鄉守兵', scene: 'dojo', mates: mates(a.s, [TADA]) });
      await a.say('', w ? ['所有的火把，都追著你跑。你一回頭，本丸已經燒起來了，兩個孩子，好好地坐在馬背上。', '爬到一半，你踩空了。上面的人伸手拉住你，誰都沒有笑。', '口令是什麼，你不知道。你說：「讓開，肚子痛。」他們讓開了。'][i] : '孩子抓到了一個，另一個跑了。你肩膀上，中了一箭。'); await a.say(IEY, '（抱著剛接回來的兒子，不停地眨眼）……半藏。謝謝。這孩子，叫竹千代。你，看著他長大吧。'); a.aff(IEY, 25); a.merit(w ? 260 : 150); a.fame(6); a.v().take = 1; if (alive(a.s, NOBUYASU)) a.aff(NOBUYASU, 30); a.feat(['sg_h_kami', '換回來的孩子', '夜襲上之鄉城，換回了主君的妻兒。']);
    } },
    { id: 'h_ikko', t: '同一尊佛', y: [1563, 9, 1564, 6], k: 2, need: toku, dead: gone(IEY), bg: 'sc_ikko', go: async function (a) {
      await a.say(HANZO2, '（站在寺的那一邊）半藏！你也是拜一向宗的啊！過來這邊！'); await a.say(MASA, '主君的恩，只有一輩子。佛祖的恩，永遠都在。我也，過去了。'); await a.say(IEY, '（自己穿上了甲冑，走到最前面。那些造反的人，一看到他，轉身就跑）'); var i = await a.ask(['「佛祖，沒有給過我飯吃。」', '「我回家，再跟佛祖道歉。」', '「等打完，我還要跟你喝酒。別死。」']); var w = await a.fight({ n: 4, lv: 3, name: '一揆眾', mates: mates(a.s, [TADA, SAKAI]) }); await a.say(HANZO2, ['……你這傢伙，嘴巴真毒。', '哈哈！那你幫我，也說一聲！', '（隔著人群，舉了一下槍）……你才是！'][i]); await a.say('', '半年後，主君說：回來的人，一個都不追究。渡邊半藏站在門口，不敢進來。你把酒瓶，丟給了他。'); a.merit(w ? 200 : 100); a.aff(IEY, 20); a.fame(4); a.abil('魅力', 4);
    } },
    { id: 'h_ane', t: '一番槍', y: [1569, 1, 1571, 6], k: 30, need: toku, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '姊川。河的對面，是朝倉的一萬人。水只到膝蓋，很冷。'); await a.say(YASU, '等命令！'); await a.say('', '有一個敵兵，從你旁邊跑過去，大概是認錯了旗子。他問你：「喂，我們的人在哪？」'); var i = await a.ask(['「這邊。」帶著他走，然後拔刀', '「你走錯了。回去吧，我數到十。」', '「我也在找。」一起走進敵陣']); await a.say('', ['他倒下去的時候，還是一臉不明白的樣子。', '他愣了一下，跑了。你真的數到十，才下水。', '等敵人發現的時候，你已經站在正中央了。'][i]); var w = await a.fight({ n: 5, lv: 4, name: '朝倉軍', mates: mates(a.s, [TADA, YASU]) }); await a.say(TADA, w ? '（全身都濕了）喂！一番槍，是半藏！……可惡！' : '（把你從水裡拖起來）還活著嗎！一番槍，等下次！'); a.merit(w ? 320 : 160); a.fame(w ? 8 : 3); a.abil('武力', 5); if (w) a.feat(['sg_h_ane', '一番槍', '姊川，第一個走過了河。']);
    } },
    { id: 'h_mikata', t: '三方原', y: [1572, 10, 1573, 6], k: 30, need: toku, dead: gone(IEY), bg: 'bg_council_jp', go: async function (a) {
      await a.cg('sc_mikata', '輸了。雪地上，什麼都是黑的。主君的馬，不知道往哪裡跑。'); await a.say(IEY, '我要回去！我要回頭，跟他們拼了！'); var i = await a.ask(['抓住韁繩，用槍柄打馬屁股', '「您的命，不是您的。是我們的。」', '「好，那我先去。您在後面，慢慢來。」']); var w = await a.fight({ n: 6, lv: 5, name: '武田騎兵', mates: mates(a.s, [TADA]) }); await a.say('', w ? '三個騎馬的，都下了馬。回到濱松的時候，你身上插著兩支斷箭，自己沒有發現。' : '你摔下馬，臉和膝蓋都爛了。爬起來，走路回到了濱松。'); await a.say(SAKAI, '城裡的人，都嚇呆了，坐在地上發抖。'); await a.say('me', '……（從走廊這一頭走到那一頭，大聲說）我剛才，一個人殺出去，跟敵人單挑，贏了才回來的！怕什麼！'); await a.say('', '全都是假的。可是，他們站了起來。'); a.aff(IEY, 25); a.merit(260); a.fame(6); a.abil('統御', 5); a.rank(4); a.v().mi = 1; a.feat(['sg_h_mikata', '全都是假的', '輸得最慘的那一夜，說了一個最大聲的謊。']);
    } },
    { id: 'h_iga', t: '一百五十個人', y: [1573, 1, 1576, 12], k: 30, need: toku, bg: 'bg_dojo_jp', go: async function (a) {
      await a.say(IEY, '伊賀的人，給你一百五十個。以後，你帶他們。'); await a.say(IGA, '（坐在地上，沒有站起來）……聽說頭領，不會爬牆？'); await a.say('me', '會踩空。'); await a.say(IGA, '不會隱身，不會毒，不會變裝。那，您會什麼？'); var i = await a.ask(['「我會走在最前面。也會，數到最後一個人回來。」', '「你們的俸祿，我會拿。一文不少。」', '「教我。」']); await a.say(IGA, ['……（一個，兩個，站了起來）那句話，我們會記得。', '（互相看了看）……從來沒有，拿足過。', '（愣住了，然後大笑）喂！頭領說要學爬牆！拿繩子來！'][i]); await a.say('', '裡面有個叫竹庵的，說是武田來投靠的，酒量很好。'); await a.say(CHIKU, '頭領，來，再喝一杯。'); var ok = a.roll(0.4 + a.ab('智力') / 250); if (ok) { await a.say('me', '你的草鞋。甲斐的人，繩子是往左邊綁的。'); await a.say(CHIKU, '（杯子停在半空中）'); a.merit(180); } else { await a.say('', '三天後他不見了，帶走了城的地圖。你跟主君說：是我的錯。主君只說：下次，一起喝酒的時候叫我。'); a.merit(60); } a.skill('忍術', 15); a.abil('統御', 6); a.v().iga = 1; a.feat(['sg_h_iga', '伊賀同心', '不會隱身的人，成了一百五十個忍者的頭領。']);
    } },
    { id: 'h_nobu', t: '介錯', y: [1579, 8, 1580, 6], k: 30, need: toku, dead: function (s) { return !alive(s, NOBUYASU) || !alive(s, IEY); }, bg: 'bg_council_jp', go: async function (a) {
      await a.say(IEY, '……信康，切腹。介錯，你去。'); await a.say('', '你看著他。他沒有眨眼。你明白了：因為是你，他才開得了口。那孩子三歲的時候，是你從駿府的馬背上，抱下來的。'); await a.say(NOBUYASU, '（二俣城。穿著白衣服，坐得很直）半藏。是你，太好了。……替我跟父親說，我沒有背叛他。'); var i = await a.ask(['舉起刀', '刀，掉在地上', '「少主，後門沒有人。跑吧。」'], '燭火，一動也不動。');
      if (i === 2) { await a.say(NOBUYASU, '（笑了）……我跑了，父親要怎麼辦？你要怎麼辦？'); var ok = a.roll(0.25 + a.sk('忍術') / 160 + a.ab('智力') / 400); if (ok) { await a.say('me', '死的，是一個和少主很像的人。這種事，伊賀的人，會做。'); await a.say('', '那天夜裡，天龍川上，有一條小船。回到濱松，你把一綹頭髮放在主君面前。他看了很久，用手，按住了臉。'); await a.say(IEY, '……你說過，你不會隱身。'); await a.say('me', '我不會。是他們會。'); a.aff(IEY, 40); a.aff(NOBUYASU, 60); a.v().ikiru = 1; a.fame(-4); a.feat(['sg_h_nobu', '天龍川的小船', '那天夜裡，有一個人從歷史上不見了。']); return; } await a.say(NOBUYASU, '（搖搖頭）不可以。坐下來，半藏。'); }
      else if (i === 0) await a.say('', '刀舉了很久。手在抖，眼睛，什麼都看不見。'); await a.say('me', '……三代的主君。我，下不了手。（跪倒在地上，哭得站不起來）'); await a.say(NOBUYASU, '……對不起。讓你做這種事。（看向旁邊的人）你來吧。'); a.dead(NOBUYASU); await a.say(IEY, '（聽完了報告）……鬼，也會哭嗎。'); await a.say('', '他說完以後，就沒有再說話了。那天晚上，整座城都沒有點燈。'); a.aff(IEY, 25); a.abil('魅力', 6); a.v().ikiru = 0; a.feat(['sg_h_nobu', '鬼也會哭', '那把刀，最後沒有落下來。']);
    } },
    { id: 'h_koe', t: '神君伊賀越', y: [1582, 6, 1582, 12], k: 3, need: toku, dead: function (s) { return !alive(s, IEY) || chrd(s, 'honnoji') === 'x'; }, bg: 'sc_iga', hint: '主君一行人在伊勢邊上的山裡。', go: async function (a) {
      await a.say(CHAYA, '（從京都一路跑來，摔下馬）信長公……在本能寺……！'); await a.say(IEY, '（三十幾個人，在堺玩。連盔甲都沒有）……我去知恩院，切腹。'); await a.say(TADA, '要死，回三河再死！'); await a.say('me', '……伊賀。翻過伊賀的山，就是海。'); await a.say(SAKAI, '去年，信長把伊賀燒光了！他們看見我們，會怎麼樣？！'); var i = await a.ask(['站在山頭上，喊：「我是服部保長的兒子！」', '把主君的銀子，一路分出去', '「逃到三河的伊賀人，主君一個都沒有交出去。告訴他們。」']); if (i === 1) a.gold(-100);
      await a.say(IGA, ['（草叢裡，站起來一個，兩個……一百九十個人）……保長爺的兒子。長這麼大了啊。', '（掂了掂銀子，還了一半）……路上，還有別的村子要給。', '……我妹妹，就在三河。她還活著。（把火把，舉了起來）這邊。'][i]); await a.cg('life_hanzo_iga', '火把一盞一盞亮起來，前後都是人。主君走在中間，誰也沒有說話。'); if (alive(a.s, MOMO)) await a.say(MOMO, '（靠在樹上）今天晚上，山裡什麼人也沒有。我，什麼也沒看見。'); var w = await a.fight({ n: 6, lv: 4, name: '落武者狩', mates: mates(a.s, [TADA, YASU, NAOM]) }); await a.say('', w ? '三天。加太的山口，白子的海。上船的時候，你數了一遍。一個，都沒有少。' : '三天。你受了傷，被人背著上船。你數了一遍，又數了一遍。少了四個。'); await a.say(IEY, '（坐在船底，抓著一碗冷飯）……半藏。這個，比駿府的鯛魚好吃。');
      a.aff(IEY, 40); a.merit(500); a.fame(14); a.rank(5); a.v().koe = 1; a.feat(['sg_h_koe', '神君伊賀越', '三天三夜，把主君送到了海邊。']);
    } },
    { id: 'h_nihyaku', t: '兩百個人', y: [1582, 9, 1584, 12], k: 12, need: toku, after: ['h_koe'], bg: 'bg_council_jp', hint: '甲斐現在沒有主人。', go: async function (a) {
      await a.say('', '那夜舉火把的一百九十個人，主君全都收了下來。交給你。'); await a.say(IGA, '頭領，北條的人說，我們是山賊，不是兵。'); await a.say('', '前面的山上，是北條的江草城。守兵，比你們多。'); var i = await a.ask(['「那就用山賊的方法。」半夜進去', '「那就讓他們看，什麼是兵。」天亮進攻', '「你們喜歡哪一種？」']); await a.say(IGA, ['（牙齒在黑暗裡，白了一下）嘻嘻。', '（頭一次，把旗子插在背上）……好重。可是，很好看。', '……沒有人，問過我們這個。（想了想）那，兩種都要！'][i]); var w = await a.fight({ n: 5, lv: 4, name: '江草守兵' }); await a.say('', w ? '天亮的時候，城頭上插著德川的旗。旁邊，還有一塊破布，上面寫著：伊賀。' : '沒有打下來，但是北條的人，再也不說山賊了。'); a.merit(w ? 380 : 180); a.fame(w ? 8 : 3); a.abil('統御', 5); a.skill('忍術', 8); if (w) a.feat(['sg_h_nihyaku', '伊賀的旗', '兩百個山賊，打下了江草城。']);
    } },
    { id: 'h_koma', t: '松島的城', y: [1584, 3, 1586, 12], k: 3, need: toku, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '羽柴的一萬人，圍住了伊勢的松島城。城裡，是你和伊賀、甲賀的一百個人，還有鐵砲。'); await a.say(IGA, '頭領，四十天了。火藥，剩一天。'); await a.say('me', '……你們先走。'); await a.say(IGA, '頭領說過，會數到最後一個人。那，誰來數頭領？'); var i = await a.ask(['「……好。那你數。」', '「把鐵砲，全部一次打完。聽起來，像一萬支。」', '「城外的米，看起來比較好吃。去借一點。」']); var w = await a.fight({ n: 6, lv: 4, name: '羽柴軍' }); await a.say(IGA, w ? ['一百零一。連您，都在。', '（耳朵嗡嗡響）他們退了三里！哈哈哈！', '借了八袋。還多借了一個廚子。'][i] : '頭領，和談了。我們可以，拿著鐵砲走出去。'); a.merit(w ? 380 : 200); a.fame(6); a.abil('智力', 4); a.skill('砲術', 12);
    } },
    { id: 'h_mon', t: '半藏門', y: [1590, 8, 1593, 12], k: 26, need: toku, dead: gone(IEY), bg: 'sc_edo', go: async function (a) {
      await a.say(IEY, '江戶。……到處都是蘆葦。這座城，要是哪天被攻破了，我會從西邊的門出去，往甲斐走。'); await a.say(IEY, '所以，那個門外面，住你的人。八千石。'); await a.say(TADA, '喂喂，你的門，連名字都有了。大家都叫它「半藏門」。'); var i = await a.ask(['「我的名字，太短了，不適合當門。」', '「那您這輩子，最好都不要走那個門。」', '（在門前，站了一整天）']); await a.say(IEY, ['哈哈！那就讓大家，記得短一點。', '……是啊。最好的守門人，就是一輩子都沒事做。', '（傍晚，遠遠看見了）……那個人，還是不會隱身。'][i]); a.merit(300); a.rank(6); a.gold(300); a.fame(10); a.v().mon = 1; a.feat(['sg_h_mon', '半藏門', '一扇為了逃走才開的門，用了一輩子不會逃的人的名字。']);
    } },
    { id: 'h_nen', t: '念佛', y: [1593, 1, 1595, 12], k: 26, need: toku, bg: 'bg_shrine_jp', go: async function (a) {
      if (a.v().ikiru) { await a.say('', '麴町的小庵裡，有一個不說自己名字的和尚。每年八月，你都帶一壺酒去。'); await a.say(NOBUYASU, '（剃了頭，曬得很黑）半藏，今年的瓜，長得很好。……父親，還咬指甲嗎？'); await a.say('me', '咬。越來越厲害了。'); await a.say('', '第二天早上，主君的桌子上，放了一顆瓜。沒有人說是誰送的。他一個人，把它吃完了。'); a.aff(IEY, 30); a.abil('魅力', 8); a.fame(4); a.feat(['sg_h_nen', '一顆瓜', '每年八月，有人送一顆瓜給將來的天下人。']); return; }
      await a.say('', '你在麴町，蓋了一座小小的庵，剃了頭，叫做西念。裡面，放著信康的一綹頭髮。'); await a.say(NUN, '大人，又來了。今天，也念到天亮嗎？'); var i = await a.ask(['「他三歲的時候，很怕馬。」', '「我這雙手，殺過很多人。只有一個，殺不了。」', '什麼也不說，把燈添上油']); await a.say(NUN, ['（笑）那您就跟他說，今天沒有騎馬來。', '……那麼，佛祖會先看那一個。', '（在旁邊坐下，一起念）'][i]); await a.say('', '有一天早上，墓前多了一束花。還有一個人的腳印，指甲屑掉在旁邊。你認得，那是誰。'); a.aff(IEY, 25); a.abil('魅力', 7); a.fame(5); a.feat(['sg_h_nen', '西念', '替一個孩子，念了一輩子的佛。']);
    } },
    { id: 'h_end', t: '最後一個人', y: [1596, 1, 1599, 12], k: 26, need: toku, bg: 'bg_clinic_jp', go: async function (a) {
      await a.say(SON, '父親，藥煎好了。'); await a.say('', '窗外很安靜。你知道，院子裡站了兩百個人，連一片葉子都沒有踩響。'); await a.say('me', '……你們，出來。站那麼多人，誰都看得見。'); await a.say(IGA, '（一個一個，從樹上、從牆後面走了出來，眼睛都紅紅的）'); var i = await a.ask(['「報數。」', '「我到最後，還是不會隱身。」', '「俸祿，這個月都拿到了吧？」']); await a.say(i === 1 ? TADA : IGA, ['一！二！三！……一百九十九！……（最後一個人，聲音發抖）兩百！到齊了！', '（不知道什麼時候來的，坐在門口）……誰要你隱身。這麼大一個人，不見了，很麻煩的。', '拿到了！一文都沒有少！從來都……（說不下去了）'][i]); a.fame(12); a.abil('統御', 5); a.feat(['sg_h_end', '到齊了', '數到最後一個人，一個都沒有少。']);
      var j = await a.ask(['「好。……解散。」', '「好。那明天，再點一次。」'], '月亮，照在院子裡。'); if (j === 0) a.end(['end_hanzo', '鬼半藏', '服部半藏活了五十五年。後來的人，都說他是天下第一的忍者，會隱身，會飛。他自己說過很多次：我不會，我只會用槍。沒有人要聽。那扇門，到現在，還叫做半藏門。']);
    } }
  ]);
})();
