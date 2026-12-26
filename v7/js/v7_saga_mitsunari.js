/* v7.97 三成的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。三碗茶、柿子、同飲一碗茶等逸話照用。關原打贏可以改寫結局。 */
(function () {
  'use strict';
  var HIDE = 'sg_019', NENE = 'sg_020', YODO = 'sg_021', KIYO = 'sg_028', MASA = 'sg_029', TANI = 'sg_031', KONI = 'sg_032', ASANO = 'sg_033', NAGA = 'sg_026', IEY = 'sg_035', KANE = 'sg_064', SAKON = 'sg_214', UKITA = 'sg_224', KOBA = 'sg_250', TOSHI = 'sg_016', KAN = 'sg_025', HIDEYORI = '豐臣秀賴', YOSHIMASA = '田中吉政', NARITA = '成田長親';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function free(s) { return V7Kuni.myFac(s) === -1 ? '你已經有自己的領地了。' : ''; }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }
  function vv(s) { return (s.flags.saga || {}).v || {}; }
  function flag(s, k) { var c = s.flags.chr = s.flags.chr || {}; (c.d = c.d || {})[k] = 'h'; if (c.p === k) c.p = null; }

  V7Saga.add('sg_027', [
    { id: 'm_tea', t: '第三碗茶', y: [1575, 1, 1577, 12], k: 11, dead: gone(HIDE), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '寺裡來了一個滿頭大汗的武士，一進門就喊：茶！你把水燒到剛好不燙手，倒了滿滿一大碗。'); await a.say(HIDE, '（咕嚕咕嚕）啊——！再來一碗！'); await a.say('', '第二碗，你燒熱了一點，倒了半碗。他慢慢喝完，忽然抬頭看你。'); await a.say(HIDE, '有意思。再來。');
      var i = await a.ask(['第三碗用最小的杯子，燙得剛好能聞到香味', '「您已經不渴了。這一碗，是給您坐著聊天用的。」', '「三碗，本寺收三文錢。」'], '他在等第三碗。'); await a.say(HIDE, ['……小和尚。你看的不是茶，是我啊。', '哈哈哈！那就聊！你叫什麼名字？', '你還跟我算錢？好！我家的帳，就缺一個敢跟我算錢的人！'][i]); await a.say('me', '石田佐吉。'); await a.say(HIDE, '佐吉。跟我回長濱。茶，我請。'); a.aff(HIDE, 30); a.abil(i === 2 ? '政治' : '智力', 5); a.skill('茶道', 8);
    } },
    { id: 'm_tani', t: '算盤與將棋', y: [1577, 1, 1582, 12], k: 11, need: free, dead: gone(TANI), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '長濱城的小屋裡，擠著一群跟你差不多大的年輕人。福島和加藤在院子裡摔角，你在算這個月的米。'); await a.say(MASA, '佐吉！別算了！來摔角啊！'); await a.say('me', '你們上個月吃掉的米，比預定的多了三斗。'); await a.say(KIYO, '……你這個人，真的很掃興。'); await a.say(TANI, '（在你對面坐下，擺開棋盤）別理他們。陪我下一盤？你可以一邊算。');
      var i = await a.ask(['「你要讓我先手，還是讓我算完？」', '「他們為什麼不喜歡我？」', '放下算盤，去院子裡摔角']); if (i === 2) { await a.say('', '你在三個呼吸之內被摔了出去。大家笑得躺在地上。那是他們少數幾次，對著你笑。'); a.aff(MASA, 20); a.aff(KIYO, 20); a.abil('武力', 2); } else await a.say(TANI, i ? '因為你說的都對。對的話，要包一層糖。你沒有糖，下次，我借你。' : '（笑）兩個都讓。反正你最後，總會忘記輸贏，跑去算棋子少了幾顆。'); a.aff(TANI, 35); a.abil('智力', 3);
    } },
    { id: 'm_shizu', t: '湖邊的密探', y: [1583, 2, 1584, 6], k: 11, need: free, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('chr_shizu', '賤岳的對岸，一個接一個亮起篝火。你趴在草叢裡，數了一整夜。'); await a.say('me', '兩百三十一。……昨天是兩百四十。有人先走了。'); var i = await a.ask(['馬上回報：「佐久間深入太遠，後面空了。」', '沿路讓村子煮好飯、點好火把，等大軍回頭', '自己也拿起槍衝上去'], '主公的大軍，還在十三里外的大垣。');
      if (i === 2) { var w = await a.fight({ n: 3, lv: 2, name: '佐久間的兵', mates: mates(a.s, [TANI, MASA]) }); await a.say(MASA, w ? '佐吉！你居然會拿槍啊！' : '佐吉！你的槍，拿反了！'); a.fame(w ? 10 : 3); a.abil('武力', 4); a.aff(MASA, 15); } else { await a.say(HIDE, i ? '五個時辰跑了十三里！每到一個村子，就有熱飯塞進我手裡！是誰想出來的？' : '空了？哈！那就不用等天亮了！'); a.aff(HIDE, 15); a.abil(i ? '政治' : '智力', 5); a.fame(6); } a.merit(40);
      await a.say('', '後來，大家都在講七支槍的故事。沒有人講，那些飯是誰煮的。');
    } },
    { id: 'm_jibu', t: '治部少輔', y: [1585, 7, 1588, 12], k: 8, need: free, dead: gone(HIDE), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '秀吉當了關白，你也有了官名：治部少輔。你做的第一件事，是統一全日本的升和尺。'); await a.say(ASANO, '石田大人。每個地方量米的升都不一樣大，這已經幾百年了。'); await a.say('me', '所以，百姓已經被多收了幾百年。'); var i = await a.ask(['「一把尺，一個升。大名的地，也一樣量。」', '「先從我自己的領地量起。」', '「誰用大升收米，把那個升劈開，掛在他家門口。」'], '你桌上放著一根木尺，上面刻著兩個小小的叉。');
      await a.say(ASANO, ['會有很多人恨你的。……你好像，不太在意。', '……這樣，別人就沒有話說了。你偶爾，也挺會做人的。', '（苦笑）你知道有幾位大名，今天晚上會睡不著嗎？'][i]); a.abil('政治', 6); a.fame(i === 1 ? 8 : 4); if (i === 1) a.aff(ASANO, 15); a.merit(40); a.feat(['sg_m_jibu', '一把尺', '用同一把尺，量了整個天下。']);
    } },
    { id: 'm_sakon', t: '一半的俸祿', y: [1586, 1, 1592, 3], k: 11, need: free, dead: gone(SAKON), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '近江水口，四萬石。你騎了一天的馬，去找一個隱居的浪人。'); await a.say(SAKON, '在下已經推掉了很多人。您打算給多少？'); await a.say('me', '兩萬石。'); await a.say(SAKON, '……您的全部，不是才四萬石嗎？'); var i = await a.ask(['「所以，是一半。」', '「我不會打仗。我知道我不會。」', '「剩下的一半，用來付你的酒錢。」']);
      await a.say(SAKON, ['主君和家臣一樣多？我活了這麼大把年紀，第一次聽說這種事。', '（沉默了很久）……肯把這句話說出口的主公，在下沒有遇過第二個。', '哈！那，恐怕不夠。'][i]); if (V7Kuni.myFac(a.s) >= 0) a.join(SAKON, 95); a.aff(SAKON, 40); a.abil('統御', 4); await a.say(HIDE, '（聽說後大笑）兩個人領一樣的俸祿！佐吉，你真有意思！左近，好好照顧他！'); a.fame(8); a.feat(['sg_m_sakon', '過人之物', '用一半的俸祿，請來了島左近。']);
    } },
    { id: 'm_cha', t: '一碗濃茶', y: [1587, 1, 1590, 3], k: 10, need: free, dead: gone(TANI), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.cg('sc_gold', '大坂城的茶會。一碗濃茶，在每個人手裡傳過去。吉繼的臉上，已經纏了白布。'); await a.say('', '茶傳到他手上。他低下頭，有一滴膿水掉進了碗裡。他的手停在半空中。整間屋子，都安靜了。'); var i = await a.ask(['把碗接過來，一口氣喝完', '「好渴。這碗給我吧。」', '「再點一碗來。這碗，是我們兩個的。」'], '下一個，輪到你。'); await a.say(TANI, ['……', '……你從來，就不會說謊。……謝謝。', '……（布條下面，他好像笑了）'][i]); await a.say('', '沒有人說話。回去的路上，他走在你旁邊，走得很慢。'); await a.say(TANI, '佐吉。以後，不管你去哪裡，叫我一聲。'); a.aff(TANI, 60); a.abil('魅力', 6); a.v().cha = 1; a.feat(['sg_m_cha', '一碗茶', '喝下了沒有人敢喝的那碗茶。']);
    } },
    { id: 'm_oshi', t: '石田堤', y: [1590, 6, 1591, 6], k: 26, need: free, dead: gone(HIDE), bg: 'bg_council_jp', go: async function (a) {
      await a.say(HIDE, '（信）佐吉！忍城！用水淹！像我當年在高松那樣！大家都在看，要漂亮！'); await a.say(TANI, '這裡的地，比城還低。水灌進去，先淹的是我們。'); await a.cg('chr_makishima', '你還是築了二十八里的堤，用了五天。城浮在水中央，沒有要沉下去的意思。'); var i = await a.ask(['「命令就是命令。繼續灌。」', '寫信給秀吉：「這座城，不該用水攻。」', '划船到城下，去看看守城的人']);
      if (i === 0) { await a.say('', '第三天夜裡下了大雨。堤垮了，水沖回來，帶走了你兩百七十個人。'); a.fame(-6); a.abil('統御', 3); a.v().tei = 1; } else if (i === 1) { await a.say(HIDE, '（回信）知道了！但是已經說出去了！你就假裝很努力！'); await a.say('me', '……'); a.abil('政治', 4); a.aff(HIDE, 5); } else { await a.say(NARITA, '（站在船上，拿著扇子跳起舞來）喂——！那邊的大人！要不要一起跳——！'); await a.say('', '城裡的人和你的兵，全都笑了。你站在船頭，忽然不知道自己是來做什麼的。'); a.abil('魅力', 5); }
      await a.say('', '小田原先開城了。後來許多年，大家提到你打仗的本事，都先笑一聲：忍城。'); a.skill('軍學', 10);
    } },
    { id: 'm_kara', t: '海那邊的帳冊', y: [1592, 5, 1594, 12], k: 43, need: free, dead: gone(HIDE), bg: 'bg_port_jp', go: async function (a) {
      await a.say('', '名護屋的海邊，十幾萬人等著渡海。你先渡了過去。三個月後，你把漢城倉庫裡的米，數了三遍。'); await a.say('me', '五萬三千人。米，只夠吃到明年四月十一日。'); await a.say(KIYO, '你在後面數米，我們在前面死人！回去告訴太閤，我們要往前打！'); await a.say(KONI, '……再往前，就沒有人能回去了。石田大人，幫我談和吧。');
      var i = await a.ask(['照實寫報告，連清正違令的事也寫進去', '照實寫報告，但是不提清正', '「小西大人，我跟你一起去談。」'], '報告書上，墨還沒有乾。');
      if (i === 0) { await a.say(KIYO, '石田——！'); await a.say('', '他被叫回國蟄居了。地震那天，他第一個衝去保護太閤，被原諒了。但是他沒有原諒你。'); a.aff(KIYO, -30); a.abil('政治', 5); a.v().kiyo = 1; } else if (i === 1) { await a.say(TANI, '你有一行，寫了又塗掉。……這就是糖。學會了啊。'); a.aff(KIYO, 15); a.abil('外交', 5); a.v().sugar = 1; } else { await a.say(KONI, '……你知道嗎，我們寫給兩邊的信，內容不一樣。'); await a.say('me', '我知道。我算過了，這樣死的人最少。'); a.aff(KONI, 30); a.abil('外交', 5); } a.merit(40);
    } },
    { id: 'm_sawa', t: '佐和山', y: [1595, 7, 1598, 4], k: 11, need: free, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('sc_saka', '你成了佐和山的城主，十九萬四千石。湖上的風很大，從天守能看見每一個渡口。'); await a.say(SAKON, '主公。別人都以為您家裡堆滿了金子。結果牆是土牆，院子裡種的是茶樹，連窗紙都是用寫過的公文糊的。'); var i = await a.ask(['「領到的俸祿，沒有用完是偷。用過頭借錢，是笨。」', '「發大水了？把我天守的米俵扛去堵堤。」', '「秀次大人的家臣，沒有地方去的，都收下來。」']);
      await a.say('', ['左近記下了這句話。他說，將來有人要是攻進來搶，會很失望的。', '城裡的百姓看見城主自己扛著米俵走在最前面，也跟著來了。堤保住了，米俵被你送給了他們。', '關白秀次被逼死了，世上的人說是你害的。你一句也沒有辯解，只是把他的家臣一個一個找來，給了他們飯吃。後來他們在關原，沒有一個逃走。'][i]); if (i === 2) a.v().waka = 1; a.castle(11); a.abil(['政治', '魅力', '統御'][i], 5); a.fame(8);
    } },
    { id: 'm_taiko', t: '露水', y: [1598, 5, 1599, 2], k: 8, need: free, bg: 'bg_council_jp', go: async function (a) {
      if (alive(a.s, HIDE)) { await a.say('', '伏見城。太閤躺在被子裡，小得像一個孩子。'); await a.say(HIDE, '佐吉。……好渴。'); var i = await a.ask(['倒一大碗溫水', '倒一小杯熱茶', '不說話，握住他的手']); await a.say(HIDE, ['（喝了一口）哈……第一碗。你還記得啊。', '（聞了聞）……第三碗啊。我已經，不渴了嗎。', '你的手，好冷。你都沒有睡吧。帳，算完了沒有？'][i]); await a.say(HIDE, '秀賴，就拜託你了。拜託了。……拜託了。'); a.aff(HIDE, 20); }
      else { await a.say('', '伏見城空空的。太閤坐過的墊子，還凹著一個小小的印子。'); await a.say(NENE, '佐吉。你也該睡一下了。'); a.aff(NENE, 10); }
      await a.cg('chr_dainei', '海的那邊，還有十萬人沒有回來。你把死訊壓著，連夜寫了一百多封信，叫船。'); await a.say(KIYO, alive(a.s, KIYO) ? '（回到博多）七年。我只有稀粥可以請你喝。' : '……'); var j = await a.ask(['「辛苦了。明年上京，我請各位喝茶。」', '「稀粥，很好。大家，都活著回來就好。」']); await a.say(KIYO, j ? '……（瞪著你，把碗推了過來）喝。' : '茶？！我們在那邊吃土，你請我喝茶？'); a.aff(KIYO, j ? 25 : -25); a.abil(j ? '魅力' : '政治', 5); if (j) a.v().sugar = 1; a.merit(40);
    } },
    { id: 'm_nana', t: '七個人的夜襲', y: [1599, 3, 1600, 5], k: 10, need: free, dead: gone(IEY), bg: 'bg_council_jp', go: async function (a) {
      var v = a.v(); await a.say('', '前田利家死的那天晚上，有七個人穿上了鎧甲。清正、正則、長政……都是從前睡在同一間屋子裡的人。'); await a.say(SAKON, '主公，快走。轎子備好了，是女人坐的。委屈一下。');
      if (v.sugar) await a.say('', '走到橋邊，你看見清正站在那裡。他看著轎子，看了很久，然後轉過身，對後面的人說：這邊沒有。');
      var i = await a.ask(['「去伏見。去家康隔壁。」', '「不逃了。打開門，請他們進來。」', '「去佐竹那裡，走水路。」']); if (i === 1) { await a.say(MASA, '出來！……咦？門，開著？'); await a.say('me', '進來坐。上個月你們多吃的米，我還沒有算完。'); await a.say('', '有人笑了出來，又趕快憋住。那個晚上沒有流血。可是第二天，你還是得走。'); a.aff(MASA, 20); a.aff(KIYO, 15); a.abil('魅力', 6); a.fame(8); } else { await a.say(IEY, i === 0 ? '石田大人，這麼晚了。……你真是會挑地方。殺了你，他們就會散；留著你，他們就會一直需要我。' : '聽說石田大人的船，在淀川上繞了一夜。真辛苦。'); a.abil('智力', 5); }
      await a.say(IEY, '這樣吧。你回佐和山休息。政務，我來就好。'); await a.say('me', '（……這就是，你要的。）'); a.v().nana = i + 1;
    } },
    { id: 'm_mitsu', t: '蒙著臉的朋友', y: [1600, 6, 1600, 8], k: 11, need: free, dead: function (s) { return !alive(s, TANI) || !alive(s, IEY); }, bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '家康往東邊去打上杉了。大谷吉繼也要去，路過佐和山，你請他進來。'); await a.say(KANE, '（信）會津這邊，道路和橋都修好了。隨時歡迎。'); await a.say('me', '我要舉兵。'); await a.say(TANI, '別做了。你會輸。你有腦袋，有膽子，就是沒有人緣。');
      var i = await a.ask(['「我知道。」', '「可是，我答應過那個人。」', '「你把所有會輸的理由，都告訴我。」'], '他的眼睛已經看不見了，臉卻朝著你。'); await a.say(TANI, ['……（站起來，走到門口，又走回來）唉。', '那個人死了，佐吉。……唉。真拿你沒辦法。', '第一，別當總大將，請毛利去坐。第二，對人客氣一點。第三……第三，算了。'][i]); await a.say('', '他在垂井住了三天。第四天早上，他又回來了。'); await a.say(TANI, '那碗茶，我還沒有還你。'); a.aff(TANI, 30); a.v().tani = 1; a.abil(i === 2 ? '智力' : '魅力', 5); if (i === 2) a.v().sugar = 1;
    } },
    { id: 'm_seki', t: '笹尾山', y: [1600, 9, 1600, 12], k: 1, need: free, dead: gone(IEY), bg: 'bg_council_jp', go: async function (a) {
      var v = a.v(), lv = 5; flag(a.s, 'sekigahara'); await a.say(SAKON, '主公，昨晚的雨停了。霧這麼濃，看不見，也好。'); await a.say('', '你拉了一晚上的肚子。大一大萬大吉的旗，濕答答地貼在竿子上。一人為眾人，眾人為一人，天下大吉。');
      var i = await a.ask(['親自騎馬去松尾山，找小早川秀秋', '親自騎馬去找島津', '「哪裡也不去。我就站在這裡，讓大家都看得見。」'], '山上的旗，一面也沒有動。'); if (i === 0) { await a.say(KOBA, '……你為什麼要來？你只要派個人來催就好了啊。大家，都是派人來催的。'); await a.say('me', '你在那邊打得不好，太閤罵你，那份報告是我寫的。我寫得太硬了。對不起。'); await a.say(KOBA, '（十九歲的孩子，忽然哭了起來）'); lv = 4; a.aff(KOBA, 40); } else if (i === 1) await a.say('島津義弘', '今天，各打各的。……不過，你親自來，倒是第一次。'); else { await a.say(SAKON, '那就站直一點。……很好。'); a.abil('統御', 4); }
      await a.cg('sc_seki', '霧散了。整個盆地，都是人的聲音。'); var w1 = await a.fight({ n: 6, lv: lv, name: '黑田與細川的兵', mates: mates(a.s, [SAKON, TANI]) }); await a.say(SAKON, w1 ? '（渾身是血，笑著回來）推回去三次了！那邊的人說，晚上作夢都會聽見我喊衝啊！' : '……主公。在下的一半俸祿，今天，還給您。'); if (!w1) a.dead(SAKON);
      var turn = i === 0 && (v.sugar || w1) || i !== 0 && w1 && v.sugar && a.roll(0.35); await a.say('', turn ? '中午，松尾山動了。一萬五千人衝下山，朝著金色的扇子衝了過去。' : '中午，松尾山動了。一萬五千人衝下山，朝著吉繼的陣衝了過去。'); if (!turn) { await a.say(TANI, '……果然。佐吉，茶，很好喝。'); a.dead(TANI); }
      var w2 = await a.fight({ n: turn ? 5 : 8, lv: turn ? 4 : 5, name: '家康的本陣', mates: mates(a.s, [SAKON, UKITA]) });
      if (w2) { await a.say(IEY, '……我活到五十九歲，第一次，看錯了人。'); a.dead(IEY); v.seki = 1; a.fame(30); a.abil('統御', 8); a.feat(['sg_m_seki', '大一大萬大吉', '在關原，贏了。']); await a.say('', alive(a.s, TANI) ? '吉繼摸索著走過來，問你：贏了嗎？你說贏了。他說：那，明天開始，記得對人客氣一點。' : '你坐在吉繼的陣幕裡，倒了一碗茶，放在他坐過的地方。'); await a.say('me', '……戰死的人的名字，拿來給我。一個，也不能少。'); return; }
      v.seki = 2; a.fame(6); await a.say(SAKON, '走吧，主公！活著，才有下一次！'); await a.say('', '你脫下鎧甲，走進了伊吹山的雨裡。');
    } },
    { id: 'm_kaki', t: '柿子', y: [1600, 9, 1601, 6], k: null, after: ['m_seki'], dead: function (s) { return vv(s).seki === 1; }, bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '山裡的一個農夫，把你藏在岩洞裡，每天送韭菜粥來。追兵貼了告示：藏匿者，全村連坐。'); var i = await a.ask(['「去告發我吧。你的恩情，我用這條命還。」', '趁夜離開，不連累他', '「韭菜粥，很好吃。真的。」']); await a.say('', ['農夫跪在地上，怎麼也不肯去。你自己走了出去。', '走到第二個山口，田中吉政的人已經等在那裡。', '農夫哭了。你一直想著，明年的年貢，不能讓他們多收。'][i]); await a.say(YOSHIMASA, '石田大人。……還是叫您治部少輔吧。肚子，好些了嗎？'); await a.say(MASA, '你也有今天！'); await a.say('me', '沒能把你綁成這樣，是我的遺憾。'); await a.say('', '京都的街上，你坐在車子裡。你說口渴，警衛沒有水，遞過來一顆柿子。');
      var j = await a.ask(['「柿子生痰，對身體不好。」', '「謝謝。你自己吃吧，你也站了一天了。」', '接過來，放進懷裡']); await a.say('警衛', ['哈哈！等一下就要砍頭的人，還管身體？', '……（他把柿子收了起來，再也沒有笑）', '……不吃嗎？'][j]); await a.say('me', ['要做大事的人，到最後一刻，都會愛惜自己的命。', '太閤也是這樣。看見人渴了，就給水。', '以前，有人請我喝過茶。我帶去，跟他們一起吃。'][j]);
      a.fame(15); a.abil('魅力', 5); a.feat(['sg_m_kaki', '到最後一刻', '走到六條河原，也沒有低頭。']); a.end(['end_mitsunari', '最後一筆帳', '他們去抄佐和山城，準備搬走滿屋子的金子。城裡只有土牆、茶樹，和一堆寫過字的紙。上面算的，全是別人的米。']);
    } }
  ]);
})();
