/* v7.96 信玄的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。啄木鳥之計、三條河原的傳聞等通說照用；放逐父親在開局之前，只在回憶裡提到。 */
(function () {
  'use strict';
  var KANSUKE = 'sg_052', YUKI = 'sg_053', MASAKAGE = 'sg_057', BABA = 'sg_058', KOSAKA = 'sg_059', KEN = 'sg_062', UJI = 'sg_082', YOSHI = 'sg_121', SESSAI = 'sg_122', NOBUSHIGE = 'sg_164', MURAKAMI = 'sg_169', YOSHINOBU = 'sg_336', TORA = 'sg_341', KATSU = 'sg_051', IEY = 'sg_035', KAISEN = 'sg_504', SANJO = '三條夫人';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function lead(s) { return V7Kuni.myFac(s) === -1 ? '' : '要是武田家的當主。'; }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }
  function flag(s, k) { var c = s.flags.chr = s.flags.chr || {}; (c.d = c.d || {})[k] = 'h'; if (c.p === k) c.p = null; }
  function pay(a, n) { n = Math.min(n, a.s.gold); if (n) a.gold(-n); return n; }

  V7Saga.add('sg_050', [
    { id: 'k_kan', t: '獨眼的浪人', y: [1549, 1, 1552, 12], k: 12, need: lead, dead: gone(KANSUKE), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '有人推薦了一個浪人。他瞎了一隻眼，瘸了一條腿，走進大廳時，有幾個年輕武士低頭忍著笑。'); await a.say(KANSUKE, '在下山本勘助。走遍諸國，看過一百二十座城。沒有打下過任何一座。');
      var i = await a.ask(['「那你看我這座館，怎麼打？」', '「說好一百貫。看到你以後，我改變主意了，兩百貫。」', '不說話，先把笑的人趕出去'], '他沒有低頭，用剩下的那隻眼睛看著你。');
      await a.say(KANSUKE, ['不用打。這座館沒有石牆，也沒有深溝。您是在告訴鄰國，您靠的是別的東西。', '……長成這副樣子還能有名聲，必定有真本事。您是這麼想的吧。', '讓他們笑吧。戰場上，敵人笑的時候最好打。'][i]); pay(a, i === 1 ? 200 : 100); a.aff(KANSUKE, [20, 25, 20][i]); a.skill('軍學', 10); if (i === 2) a.abil('魅力', 2);
      await a.say('me', '（人就是城，人就是石牆，人就是溝。……得找個時候，把這句話寫下來。）');
    } },
    { id: 'k_toishi', t: '砥石崩', y: [1550, 8, 1552, 6], k: 13, need: lead, dead: gone(MURAKAMI), bg: 'bg_council_jp', go: async function (a) {
      await a.cg('chr_katsurao', '砥石城立在崖上，像一塊磨刀石。守兵只有五百，你帶了七千。'); await a.say(NOBUSHIGE, '兄長，攻了二十天了。城裡的女人站在牆上，對我們唱歌。'); var i = await a.ask(['再攻一次', '今晚就撤', '派人去問問真田，他好像從來不急'], '村上義清的援軍，已經過了河。');
      if (i === 1) { await a.say('', '撤退走了一夜。後隊死了三百人，前隊的人沒有一個肯說話。'); a.fame(-3); a.abil('智力', 3); } else if (i === 0) {
        var w = await a.fight({ n: 6, lv: 4, name: '村上的兵', mates: mates(a.s, [NOBUSHIGE, BABA]), scene: 'castle' });
        if (w) { await a.say(MURAKAMI, '……甲斐的小子，居然站住了。'); a.fame(12); a.abil('統御', 4); a.feat(['sg_k_toi', '磨刀石', '在砥石城下，沒有輸給村上義清。']); return; } await a.say('', '崖下躺了一千個人。橫田老將軍也沒有回來。這是你這輩子，輸得最慘的一次。'); a.fame(-6); a.abil('統御', 2);
      }
      await a.say(YUKI, '主公。那座城，借在下半年，一個兵也不要。'); var j = await a.ask(['「你要什麼？」', '「你打算怎麼做？」', '「……去吧。我不問。」']); await a.say(YUKI, ['我的老家就在山下。打下來以後，讓我回家。', '城裡的人，也有親戚、有債、有想念的老家。我去跟他們聊聊天。', '哈。您這樣信人，會讓人不好意思偷懶的。'][j]);
      await a.say('', '第二年春天，砥石城在一個晚上換了旗。沒有人聽到打鬥的聲音。'); a.aff(YUKI, [30, 20, 25][j]); a.abil('智力', 3);
    } },
    { id: 'k_tei', t: '信玄堤', y: [1552, 1, 1558, 12], k: 12, need: lead, bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '釜無川每隔幾年就要沖走一個村子。你站在泥水裡，看一個老農用樹枝在地上畫線。'); await a.say('老農', '大人，水是牛。您在前面擋牠，牠就撞您。要讓牠自己轉彎。');
      var i = await a.ask(['照他說的，斜著築一段一段的短堤（200 貫）', '「你來當工頭。」', '在堤上辦祭典，讓大家年年來踩'], '幕僚們說，堵死就好，便宜又快。');
      if (i === 0) { pay(a, 200); await a.say('', '洪水來了，從堤的縫隙退回去，又慢慢流走。村子還在。'); a.abil('政治', 5); } else if (i === 1) { await a.say('老農', '我？……我連字都不會寫啊。'); await a.say('me', '河也不會。'); a.abil('政治', 3); a.abil('魅力', 2); } else { await a.say('', '每年春天，抬神轎的人從堤上走過。幾千雙腳，把土踩得比石頭還硬。'); a.abil('政治', 3); a.abil('智力', 2); }
      await a.say(NOBUSHIGE, '打下一座城，別人會怕您。這條堤，別人會記得您。'); a.fame(6);
    } },
    { id: 'k_zen', t: '三家的婚事', y: [1554, 1, 1556, 6], k: 15, need: lead, dead: function (s) { return !alive(s, YOSHI) || !alive(s, UJI); }, hint: '今川家的師僧約了三家的當主。', bg: 'bg_shrine_jp', go: async function (a) {
      await a.say(alive(a.s, SESSAI) ? SESSAI : '老僧', '三位都是忙人，貧僧就直說了。甲斐想往北，相模想往東，駿河想往西。背靠著背，誰也不吃虧。'); await a.say(UJI, '……和尚說得對。只是，嫁女兒的是我們，不是您。'); await a.say(YOSHI, '武田殿下，令郎會是我的好女婿。');
      var i = await a.ask(['「背靠著背，就看不見對方的臉了。」', '「好。我女兒怕冷，相模暖和。」', '「這個約，能撐多久？」']); await a.say(['', UJI, YOSHI][i] || YOSHI, ['義元笑了。氏康沒有。', '……我會讓人在她房裡，多放一個火盆。', '撐到我們其中一個，不在了為止吧。'][i]);
      await a.say('', '三個人喝了同一壺酒。回程的路上，你看見了遠處的海。你讓隊伍停了很久。'); a.ally('今川家'); a.ally('北條家'); a.abil('外交', 4); a.v().sea = 1;
    } },
    { id: 'k_name', t: '信玄', y: [1559, 1, 1560, 12], k: 12, need: lead, bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '這一年，雨下得太久，田裡的稻子都爛了。你走進寺裡，剃掉了頭髮。'); await a.say(SANJO, '……沒想到您的頭，這麼圓。'); await a.say(KAISEN, '法名是信玄。信字留給家裡，玄字，是黑得看不見底的意思。');
      var i = await a.ask(['「我把年貢減了，菩薩能少下一點雨嗎？」', '「看不見底，也包括我自己？」', '「父親還活著。我這樣的人，也能念經嗎？」'], '還有什麼想問的？'); await a.say(KAISEN, ['雨，貧僧管不了。但減了年貢，明年就有人種田。', '看得見的話，您就不會坐在這裡了。', '……能不能，是佛決定的。要不要，是您決定的。'][i]); a.abil(['政治', '智力', '魅力'][i], 4); a.fame(i === 0 ? 6 : 3);
    } },
    { id: 'k_kawa', t: '川中島', y: [1561, 8, 1562, 6], k: 13, need: lead, dead: gone(KEN), bg: 'bg_council_jp', go: async function (a) {
      flag(a.s, 'kawanaka'); await a.say('', '上杉的兵在妻女山上坐了十天，一動也不動。聽說晚上還有人在彈琵琶。'); await a.say(KANSUKE, '像啄木鳥那樣。派一隊人繞到山後敲一敲，蟲就會自己跑到我們嘴邊來。');
      var i = await a.ask(['「就照你說的。」讓別動隊連夜上山', '「他也在看我們煮飯的煙。」把煙分成三天的量', '「信繁，你怎麼看？」'], '山下的霧，一點一點濃起來了。'); if (i === 2) { await a.say(NOBUSHIGE, '勘助說得對。只是……我想把鎧甲擦亮一點。明天，會有很多人看著。'); a.aff(NOBUSHIGE, 20); }
      await a.cg('sc_kawa', '天亮時霧散了。他們就在你面前，整支大軍，排得整整齊齊。山上，已經沒有人了。'); await a.say(KANSUKE, '……是在下的錯。主公，請坐著別動。在下去把時間買回來。');
      var w = await a.fight({ n: i === 1 ? 5 : 6, lv: 4, name: '越後的先鋒', mates: mates(a.s, [NOBUSHIGE, MASAKAGE]) }); await a.cg('life_shingen_kawanakajima', '陣幕忽然被劈開。一匹白馬衝了進來，馬上的人裹著白頭巾，三尺長的刀直直砍下來。');
      var j = await a.ask(['坐著不動，用軍配接下來', '拔刀站起來', '「……你長得，跟我想的不一樣。」']), d = false; if (j === 1) { d = await a.duel(KEN); await a.say('', d ? '他的刀飛了出去。他看著你，竟然笑了，掉轉馬頭消失在煙塵裡。' : '你的刀斷了。旗本撲上來，他才勒馬離去。'); } else await a.say(j ? KEN : '', j ? '你也是。我以為你會更老一點。' : '一刀，兩刀，三刀。後來數軍配上的痕跡，有七道。'); a.fame(d ? 18 : 10);
      if (w) await a.say('', '別動隊從山上趕到，越後軍退了。勘助滿身是血，被人扶了回來，正在罵扶他的人走得太慢。'); else { a.dead(NOBUSHIGE); a.dead(KANSUKE); await a.say('', '別動隊終於趕到了。有人把信繁送了回來。他的鎧甲，擦得很亮。勘助沒有回來。'); await a.say('me', '……信繁。今天有很多人，看見你了。'); }
      a.abil(w ? '統御' : '魅力', 5); a.v().kawa = w ? 1 : 2; a.feat(w ? ['sg_k_kawa', '霧中的勝者', '在川中島保住了弟弟與軍師。'] : ['sg_k_kawa2', '八幡原', '與越後之龍打了一整天，誰也沒有贏。']);
    } },
    { id: 'k_yu', t: '溫泉與戰報', y: [1562, 7, 1565, 9], k: 12, need: lead, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '山裡有一處溫泉，地圖上沒有畫。你手臂上的傷，泡進去的時候還會痛。'); await a.say(KOSAKA, '主公。這是您今年第三次說「再泡一下」了。'); await a.say(MASAKAGE, '讓他泡。出去以後，又要罵我們報告寫得太長。');
      var i = await a.ask(['「年輕人，下來一起泡。」', '「把戰報念給我聽。慢慢念。」', '「你們說，那傢伙也有溫泉嗎？」'], '蒸氣後面，兩個人的臉都模模糊糊的。'); await a.say(i === 1 ? KOSAKA : MASAKAGE, ['……臣的身上，只有一道疤是在背後。那是小時候從樹上掉下來的。', '「越後，無事。越後，無事。越後，還是無事。」……主公，您很失望？', '聽說他只喝酒。配鹽巴。'][i]); a.aff(KOSAKA, 15); a.aff(MASAKAGE, 15); a.abil('魅力', 2);
    } },
    { id: 'k_yoshi', t: '父與子', y: [1565, 7, 1566, 12], k: 12, need: lead, dead: gone(YOSHINOBU), bg: 'bg_council_jp', go: async function (a) {
      var v = a.v();
      await a.say(MASAKAGE, '（把一封信放在你面前，手在發抖）……這是兄長的字。飯富虎昌的字。少主他，想把您送走。就像您當年，送走老主公那樣。'); await a.say('', '義信的妻子是今川家的女兒。你想要海，而海，是她娘家的。'); var i = await a.ask(['把義信關進東光寺，等他想清楚', '「叫他來。只有我們兩個人。」', '「那封信，燒掉。」']);
      if (i === 0) { await a.say(TORA, '全是老臣一個人的主意。少主什麼也不知道。……請您，就當作是這樣吧。'); a.dead(TORA); a.aff(MASAKAGE, 15); await a.say('', '飯富的名字從此沒有人再用。他的弟弟改姓山縣，把紅色的鎧甲接了過去。'); a.abil('統御', 2); } else if (i === 1) { await a.say(YOSHINOBU, '父親。您說這個國要靠海。可是那片海，是我答應過要守住的。'); await a.say('me', '……我二十一歲那年，也有一套很有道理的話。'); a.aff(YOSHINOBU, 25); a.abil('魅力', 3); } else { await a.say(MASAKAGE, '……是。'); await a.say('', '信燒掉了。可是第二天早上，每個人走路都比平常安靜。'); a.aff(MASAKAGE, 25); }
      v.yoshi = i + 1;
    } },
    { id: 'k_yoshi2', t: '東光寺的門', y: [1567, 3, 1568, 10], k: 12, after: ['k_yoshi'], need: lead, dead: gone(YOSHINOBU), bg: 'bg_shrine_jp', go: async function (a) {
      var v = a.v();
      if (v.yoshi === 1) { await a.say('', '兩年了。每個月都有人去問他：想清楚了嗎？每個月他都回答：想清楚了，沒有變。'); await a.say(SANJO, '您去看看他吧。哪怕只是站在門外。'); } else await a.say(YOSHINOBU, '父親。我又想了很久。我還是一樣的答案。但是，我不會舉兵。');
      var j = await a.ask(['「往南走的事，我不會停。」', '「好。今川家的海，我不要了。」', '「你去當和尚吧。活著就好。」']);
      if (j === 0) { a.dead(YOSHINOBU); await a.say('', '秋天，東光寺傳來消息。你在佛堂坐了一整天，出來時對人說：往南的路，修好了沒有？'); a.abil('統御', 4); a.fame(-6); a.v().south = 1; } else if (j === 1) { await a.say(YOSHINOBU, '……真的嗎？'); await a.say('', '他哭得像七歲那年從馬上摔下來的時候。甲斐依舊沒有海。但是家裡吃飯的人，一個也沒有少。'); a.aff(YOSHINOBU, 40); a.abil('魅力', 5); a.ally('今川家'); a.v().stay = 1; a.feat(['sg_k_yoshi', '沒有海的國', '為了兒子，放棄了通往海的路。']); } else { a.dead(YOSHINOBU); await a.say('', '他走的時候，回頭行了一個很深的禮。後來有個雲遊僧常常寄鹽來，沒有寫名字。'); a.abil('智力', 3); }
    } },
    { id: 'k_umi', t: '山國的海', y: [1568, 11, 1570, 12], k: 15, need: lead, dead: function (s) { return !!((s.flags.saga || {}).v || {}).stay; }, gap: 20, bg: 'bg_port_jp', go: async function (a) {
      flag(a.s, 'sunpu'); await a.cg('chr_sunpu', '翻過最後一座山，風忽然變了味道。有個年輕的足輕問：這是什麼味道？沒有人回答得出來。'); var w = await a.fight({ n: 5, lv: 4, name: '今川的守兵', mates: mates(a.s, [MASAKAGE, BABA]) }); if (!w) { await a.say('', '隘口還沒有打通。你們退回山裡，衣服上還留著一點鹹味。'); return 'wait'; } a.take([15]);
      await a.say(BABA, '主公。今川家的寶物都在火裡，搶救出來的，要送到哪裡？'); await a.say('me', '燒了吧。'); await a.say(BABA, '……是。省得後世的人說，武田是為了搶東西才來的。'); var i = await a.ask(['脫了鞋，走進海裡', '「把鹽田的人找來。年貢減半。」', '「要是義信也在，就好了。」']);
      await a.say('', ['水比你想的還冷。五萬個在山裡長大的人，站在岸上看著你，然後一個接一個，也脫了鞋。', '甲斐的孩子，從此不用再舔醃菜的石頭了。', '浪把這句話帶走了。旁邊的人，都裝作沒有聽見。'][i]); a.abil(['魅力', '政治', '統御'][i], 5); a.fame(8);
    } },
    { id: 'k_mika', t: '三方原', y: [1572, 10, 1573, 12], k: 30, need: lead, dead: gone(IEY), bg: 'bg_council_jp', go: async function (a) {
      flag(a.s, 'mikata'); await a.say('', '上洛的路上有一座濱松城。你沒有攻它，只是從它前面，慢慢走了過去。'); await a.say(KATSU, '父親，他們會出來嗎？'); await a.say('me', '三十一歲。我三十一歲的時候，會出來。'); var i = await a.ask(['翻過坡頂就掉頭，排成魚鱗之陣', '繼續走，留一支輕騎當誘餌', '「勝賴，今天你走在前面。」']);
      if (i === 2) { await a.say(KATSU, '……是！'); a.aff(KATSU, 25); } var w = await a.fight({ n: i === 0 ? 5 : 6, lv: 4, name: '德川的兵', mates: mates(a.s, [MASAKAGE, KATSU]) });
      await a.cg('sc_mikata', w ? '那個年輕人騎著馬，一個人逃回了濱松城。雪地上倒下的三河武士，全都面朝著你們。' : '三河的兵比你想的更硬。天黑了，你決定不追。'); await a.say(MASAKAGE, '濱松城的城門大開著，還點了篝火。要衝進去嗎？'); var j = await a.ask(['「不了。那孩子，讓我想起一個人。」', '「有詐。繞過去。」', '（咳嗽了很久，才說得出話）「……走吧。」']);
      a.fame(w ? 16 : 6); a.abil(['魅力', '智力', '統御'][j], 4); a.v().cough = 1; if (w) a.feat(['sg_k_mika', '風林火山', '在三方原，教了德川家康一輩子忘不掉的一課。']);
    } },
    { id: 'k_koma', t: '駒場的星', y: [1573, 2, 1575, 12], k: null, need: lead, bg: 'bg_shrine_jp', go: async function (a) {
      await a.cg('chr_tenmoku', '你咳出來的血，用袖子已經遮不住了。隊伍停在山裡，離京都還有很遠。'); await a.say(KATSU, '父親，我們回甲斐。溫泉還熱著。'); await a.say(MASAKAGE, '主公。請下令吧。往前，還是往回？');
      var i = await a.ask(['「往前。明天，把旗插在瀨田的橋上。」', '「回去。我想再泡一次溫泉。」', '「我死的事，瞞三年。」'], '夜空很清楚，每一顆星都看得見。');
      if (i === 1) { await a.say('', '你在溫泉裡泡了一整個夏天。居然，慢慢好了。醫師說這沒有道理，你說甲斐的水從來不講道理。'); a.abil('統御', 2); a.fame(5); a.feat(['sg_k_yu', '回頭的老虎', '在京都的路上掉了頭，換回了幾年日子。']); return; }
      if (i === 2) { await a.say(KATSU, '……三年。我連三天都瞞不住。'); await a.say('me', '那就別瞞你自己。遇到難事，去找越後那個人。他不會趁人之危。'); a.aff(KATSU, 20); a.aff(KEN, 20); } else await a.say(MASAKAGE, '……是。明天，臣走在最前面。');
      await a.say('', '有人說，那天晚上越後的城裡，正在吃飯的主人放下了筷子，三天沒有讓人奏樂。'); a.fame(12); a.feat(['sg_k_end', '甲斐之虎', '走在上洛的路上，直到最後一夜。']); a.end(['end_shingen', '風林火山', '武田信玄的旗，停在了信濃的山裡。後來的人經過駒場，還會抬頭看看，那天晚上的星。']);
    } }
  ]);
})();
