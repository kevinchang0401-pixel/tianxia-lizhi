/* v7.78 光秀的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。前半生史料很少，明智城到越前的部分取通行說法。本能寺不走天下大事，由這裡決定。 */
(function () {
  'use strict';
  var NOB = 'sg_001', SON = 'sg_002', RAN = 'sg_014', SARU = 'sg_019', KAN = 'sg_025', IEY = 'sg_035', FUJI = 'sg_115', OKI = 'sg_116', TAMA = 'sg_117', DOSAN = 'sg_118', TATSU = 'sg_119', KAGE = 'sg_124', TSUTSU = 'sg_126', YOSHI = 'sg_127', NO = 'sg_006', HATANO = 'sg_428', AKAI = 'sg_429', JOHA = 'sg_499', WIFE = '熙子', TOSHI = '齋藤利三', SAMA = '明智秀滿';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function oda(s) { var c = s.career; return !!c && c.rankLevel >= 1 && (c.fac || 0) === V7Era.fid('織田家') && V7Kuni.lordOf(V7Era.fid('織田家')) === NOB ? '' : '要在織田信長麾下仕官。'; }
  function rk(n, name) { return function (s) { return oda(s) || (s.career.rankLevel >= n ? '' : '身分要到' + name + '。先完成主命、累積功勳。'); }; }
  function free(s) { return V7Kuni.myFac(s) === -1; }
  function v(s) { return ((s.flags.saga || {}).v || {}); }
  function flag(s, x) { var c = s.flags.chr = s.flags.chr || {}; (c.d = c.d || {}).honnoji = x; }

  V7Saga.add('sg_114', [
    { id: 'm_ake', t: '桔梗的家', y: [1549, 1, 1556, 2], k: 1, dead: gone(DOSAN), bg: 'bg_dojo_jp', go: async function (a) {
      await a.say('', '明智城很小，站在瞭望臺上，喊一聲全城都聽得見。你在院子裡練鐵砲，打落了一片葉子。'); await a.say(DOSAN, '你瞄的是葉子，還是樹枝？'); var i = await a.ask(['「瞄的是葉子掉下來的地方。」', '「樹枝。……打歪了。」', '「您要不要試試？」']); await a.say(DOSAN, ['想得真遠。想太遠的人，容易看不見腳邊。', '哈哈！這年頭，肯說實話的都是笨蛋。我喜歡笨蛋。', '賣油的手，拿這個太重了。你留著吧。'][i]); a.aff(DOSAN, 15); a.skill('鐵砲', 10);
      await a.say('', '那年你成了親。妻子出嫁前生了天花，臉上留下了痕跡。岳家很過意不去，想改送妹妹過來。'); var j = await a.ask(['「我要娶的是熙子。」', '不說話，自己走去把她接回來']); await a.say(WIFE, j ? '……您走錯轎子了嗎？' : '……您不看看我的臉嗎？'); await a.say('me', j ? '沒有錯。我認得妳的手。' : '看過了。跟寫信的字一樣，很端正。'); a.abil('魅力', 3); a.v().wife = 1;
    } },
    { id: 'm_naga', t: '明智城的最後一夜', y: [1556, 3, 1557, 6], k: 1, need: function (s) { return alive(s, DOSAN) ? '道三與義龍父子，正要決裂。' : ''; }, dead: function (s) { var c = s.career; return !c || !c.rankLevel || (c.fac || 0) !== V7Era.fid('齋藤家'); }, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '道三公敗死在長良川。明智一族站在他那一邊，所以，今晚輪到你們了。'); await a.say('明智光安', '十兵衛。城由我來守。你帶著秀滿走。桔梗的家，不能斷在這裡。'); var i = await a.ask(['「叔父，恕我不孝。」背起懷孕的熙子出城', '「一起守！能擋多久是多久！」', '向義龍低頭，保住全城的人']);
      if (i === 2) { await a.say(TATSU, '……有用的人，我不殺。留下來。'); await a.say('', '明智的旗降了下來。叔父沒有說話，只是把酒倒在了地上。'); a.aff(TATSU, 20); a.abil('政治', 3); a.v().stay = 1; return; }
      await a.fight({ n: i ? 5 : 3, lv: 2, name: '義龍的兵', mates: [], ally: '明智的家人', scene: 'castle' }); await a.cg('sc_akechi', '翻過油坂的山口，你回頭看了一眼。山谷裡只剩下一點紅光，慢慢熄了。'); await a.say(WIFE, '冷嗎？'); await a.say('me', '……應該是我問妳吧。'); a.abil('統御', 2); a.abil('武力', 2); a.move('朝倉家', 1); a.s.flags.kuni = 31;
    } },
    { id: 'm_kami', t: '黑髮', y: [1557, 1, 1566, 8], k: 31, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '越前，寺院門前的一間小屋。你教附近的孩子寫字，換一點米。這個月，輪到你做東請客，可是米缸是空的。'); await a.say(WIFE, '客人都請來了吧？酒菜已經準備好了。'); await a.cg('sc_kami', '那天的菜很豐盛。客人走了以後，你才發現她一直包著頭巾。'); await a.say('me', '……妳的頭髮呢？'); await a.say(WIFE, '會再長的。');
      var i = await a.ask(['「有一天，我要讓妳坐在城裡梳頭。」', '什麼也說不出來，握住她的手', '「這輩子，我只要妳一個人。」']); await a.say(WIFE, ['城裡啊。那要很多梳子呢。', '您的手，都是墨。', '……那您可要說話算話。'][i]); a.abil(['統御', '魅力', '魅力'][i], 4); a.v().kami = i + 1;
    } },
    { id: 'm_teppo', t: '百步穿的', y: [1558, 1, 1566, 8], k: 31, dead: gone(KAGE), bg: 'bg_smithy_jp', go: async function (a) {
      await a.say(KAGE, '聽說你會用鐵砲。讓我看看吧。喝茶的時候，也需要一點熱鬧。'); await a.say('', '百步以外，掛著一塊一尺見方的木板。'); var n = 0, i; for (i = 0; i < 3; i++) if (a.roll(0.35 + a.sk('鐵砲') / 140 + a.ab('武力') / 400)) n++;
      await a.say('', ['三發都打進了後面的土堆。旁邊有人笑出聲來。', '中了一發，正好打斷了掛板子的繩子。', '中了兩發。家臣們放下了酒杯。', '三發都在正中央，疊成了一個洞。'][n]); await a.say(KAGE, n > 1 ? '了不起！賞！……對了，下個月的歌會，你也來吧。' : '哦，挺響的。'); a.merit(30 + n * 40); a.skill('鐵砲', 8); if (n > 1) a.aff(KAGE, 15); await a.say('me', '（這個人，看得懂槍法，卻看不懂槍要拿來做什麼。）');
    } },
    { id: 'm_kubo', t: '越前的公方', y: [1566, 9, 1568, 8], k: 31, dead: gone(YOSHI), bg: 'bg_council_jp', go: async function (a) {
      await a.cg('sc_kubo', '越前的雪還沒有停。寺院的走廊上，有個人每天都站在同一根柱子旁邊，望著京都的方向。'); await a.say(FUJI, '在下細川藤孝。這位，是先代將軍的弟弟。我們走了三年，還沒有找到肯送他回京都的人。'); await a.say(YOSHI, '義景大人今天也說，等雪融了再談。已經融了兩次了。'); var i = await a.ask(['「有一個人，不等雪融。」', '陪藤孝喝酒，聊一整夜的和歌', '「您想當將軍，還是只想回家？」']);
      if (i === 0) await a.say(FUJI, '織田？……聽說他把和尚的臉都嚇白了。好，就是他。'); else if (i === 1) { await a.say(FUJI, '跟您說話真痛快。哪天天下太平了，我們就只聊這個吧。'); a.skill('茶道', 8); } else { await a.say(YOSHI, '……以前沒有人問過我這個。'); a.aff(YOSHI, 15); } a.aff(FUJI, [15, 25, 15][i]); a.aff(YOSHI, 15); a.abil('外交', 4);
    } },
    { id: 'm_gifu', t: '岐阜的主君', y: [1567, 9, 1569, 12], k: 1, need: function (s) { return free(s) ? '你已經有自己的領地了。' : V7Kuni.lordOf(V7Era.fid('織田家')) !== NOB ? '信長還不是織田家的當主。' : ''; }, dead: gone(NOB), bg: 'bg_council_jp', go: async function (a) {
      await a.say(NO, '……十兵衛？真的是你。上次見面，你還在院子裡打葉子呢。'); await a.say(NOB, '你就是光秀。幾歲了？會什麼？'); var i = await a.ask(['「鐵砲、築城，還有朝廷的規矩。」', '「四十。會挨餓。」', '「您想知道的事，我大概都會先查好。」']); await a.say(NOB, ['三樣都缺人。明天就來。', '哈！這個本事，我的家臣裡沒幾個有。', '那你查過我了？……說來聽聽。不，算了，直接上工。'][i]); a.aff(NOB, [15, 20, 18][i]); a.move('織田家', 3); a.fame(5); await a.say('', '他說話像射箭，不等你回答，下一支就來了。奇怪的是，你覺得很舒服。');
    } },
    { id: 'm_honko', t: '本國寺', y: [1569, 1, 1570, 3], k: 8, need: oda, bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '正月五日，三好的兵包圍了將軍住的寺院。信長公在岐阜，路上全是大雪。'); await a.say(YOSHI, '光秀！光秀！他們放火了嗎？'); var i = await a.ask(['把鐵砲排在圍牆的破口', '把榻榻米全部立起來當盾牌', '「請您坐著。您一站起來，大家就慌了。」']), w = await a.fight({ n: 4, lv: 3, name: '三好的兵', mates: [FUJI], scene: 'castle' });
      await a.say('', w ? '撐過了一夜。兩天後，信長公踩著雪衝進來，身後只跟著十個人。' : '山門破了，但本堂守住了。天亮時，援軍的旗出現在雪地裡。'); await a.say(NOB, '……還活著啊。好。'); a.merit(w ? 160 : 70); a.fame(w ? 8 : 3); a.aff(YOSHI, 15); a.aff(NOB, 8); if (i === 2) a.abil('魅力', 2);
    } },
    { id: 'm_kane', t: '金崎的殿軍', y: [1570, 4, 1571, 8], k: null, need: oda, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('sc_kane', '越前是你住過十年的地方。你知道每一條路，也知道現在哪一條都走不通了。淺井從背後動了手。'); await a.say(SARU, '光秀大人，您也留下？您明明可以走的啊。'); var i = await a.ask(['「我認得路。你比較需要認得路的人。」', '「鐵砲撤退時輪流放，能多活一半的人。」', '「我也想問你同樣的問題。」']); await a.say(SARU, ['那就拜託啦！我只認得廁所在哪裡！', '還有這種打法？教我教我！', '我？我在想，要是活著回去，薪水會不會加倍。'][i]);
      var w = await a.fight({ n: 4, lv: 3, name: '朝倉的追兵', mates: [SARU] }); await a.say('', w ? '回到京都時，你們兩個人滿臉都是黑灰，指著對方笑到坐在地上。' : '最後一段路，是秀吉背著你走的。他一路都在講笑話，講到嗓子都啞了。'); a.aff(SARU, 20); a.merit(w ? 200 : 90); a.skill('鐵砲', 6); a.fame(5);
    } },
    { id: 'm_hiei', t: '山門', y: [1571, 9, 1573, 1], k: null, need: oda, bg: 'bg_shrine_jp', go: async function (a) {
      await a.say(NOB, '山上的，一個不留。山下的村子，你去談。'); await a.say('', '你比誰都懂那座山的歷史。你也比誰都清楚，山上藏了多少朝倉的兵。'); var i = await a.ask(['照命令，仔細地、完整地做完', '夜裡先放出風聲，讓該走的人走', '「請再給我十天。我能把他們談下來。」']); a.v().hiei = i;
      if (i === 0) { await a.say(NOB, '你做事，從來不用我說第二次。'); a.merit(300); a.aff(NOB, 20); a.abil('統御', 4); a.fame(-6); await a.say('', '那天晚上你洗了很久的手。熙子沒有問。'); } else if (i === 1) { await a.say('', '火起來的時候，山路上有一條長長的隊伍，正往北走。沒有人舉燈。'); await a.say(NOB, '……人比我想的少。算了。'); a.merit(180); a.abil('魅力', 4); } else { await a.say(NOB, '三天。'); var w = a.roll(0.25 + a.ab('外交') / 180); await a[w ? 'say' : 'cg'](w ? '' : 'sc_hiei', w ? '第三天早上，朝倉的兵從後山退走，山門開了。信長公看了你很久。' : '第三天的太陽下山了。信長公只說了兩個字：「放火。」'); a.merit(w ? 260 : 100); a.fame(w ? 10 : 0); a.aff(NOB, w ? 5 : -5); a.abil('外交', 3); }
    } },
    { id: 'm_saka', t: '坂本城', y: [1571, 10, 1576, 5], k: 11, after: ['m_hiei'], need: rk(4, '侍大將'), bg: 'bg_port_jp', past: function (a) { a.castle(11); }, go: async function (a) {
      await a.say(NOB, '志賀郡給你。在湖邊蓋一座城。'); await a.cg('sc_saka', '織田家的家臣裡，你是第一個有自己城的人。城牆直接從湖水裡長出來，船可以划進房間底下。'); await a.say(WIFE, '……好多梳子。'); await a.say('me', '我說過的。'); a.rank(5); a.castle(11); var i = await a.ask(['在最好的房間，留一扇看得見湖的窗', '把戰死的部下名字寫下來，一人供一斗米', '替湖邊的村子減一年的年貢']); a.abil(['魅力', '統御', '政治'][i], 5); if (i === 1) await a.say(TOSHI, '連足輕的名字都有。……這種主人，我跟定了。'); a.fame(6);
    } },
    { id: 'm_maki', t: '兩個主人', y: [1573, 2, 1574, 6], k: 8, need: oda, dead: gone(YOSHI), bg: 'bg_council_jp', go: async function (a) {
      await a.say(YOSHI, '光秀！你是我的人啊！是你帶我找到織田的！現在他要把我趕出去，你站哪一邊？'); await a.say('', '你領著兩份俸祿。紙上寫得清清楚楚，心裡從來沒有清楚過。'); var i = await a.ask(['「我送您最後一程。」護送他離開京都', '跪下來，求他向信長公低頭', '一句話也不說，把將軍家的俸祿退回去']); await a.say(YOSHI, ['……你這個人，連背叛都這麼有禮貌。', '我是將軍！……將軍，是不低頭的。', '你早就選好了吧。只是不敢告訴我。'][i]); await a.say(FUJI, '走吧，光秀。室町的夢，做得夠久了。'); a.aff(YOSHI, [10, 5, -25][i]); a.aff(NOB, [5, 0, 15][i]); a.aff(FUJI, 15); a.merit(140); a.abil('外交', 3);
    } },
    { id: 'm_tanba', t: '丹波的鬼', y: [1575, 6, 1578, 7], k: 8, need: rk(4, '侍大將'), dead: gone(AKAI), hint: '丹波就在京都的背後。', bg: 'bg_council_jp', go: async function (a) {
      await a.say(NOB, '丹波。山多、人兇、誰也不服誰。你去。'); await a.say(HATANO, '明智大人，波多野家願為前鋒。黑井城的赤井，就在前面了。'); var i = await a.ask(['相信他，全軍圍住黑井城', '把波多野的兵，放在自己看得見的地方', '先不攻城，一個村子一個村子地談']); await a.say('', '正月，雪停的那天早上，背後響起了戰鼓。旗上是波多野的家紋。'); await a.say(AKAI, '這裡叫丹波！連雪都不聽京都的話！');
      var w = await a.fight({ n: [6, 4, 4][i], lv: 4, name: '赤井的赤鬼眾', ally: '秀滿的手兵' }); await a.say('', w ? '你撕開一個口子，把人一個不少地帶了出去。但丹波，得從頭再來。' : '你在雪裡走了兩天。鞋掉了一隻，後來另一隻也扔了。'); a.merit(w ? 160 : 60); a.skill('軍學', 8); a.abil('智力', 3); await a.say('me', '……急不得。這裡，要用好幾年。'); a.v().tan = 1;
    } },
    { id: 'm_hiro', t: '湖上的雪', y: [1576, 6, 1579, 5], k: 11, need: oda, bg: 'bg_clinic_jp', go: async function (a) {
      await a.say('', '你病倒了，高燒不退，連信長公都派人來問。醒來的時候，熙子靠在枕邊睡著了，手裡還抓著濕布。'); await a.say(WIFE, '醒了？……太好了。那就換我，睡一會兒。'); await a.say('', '她把自己的病瞞了整整一個夏天。'); var i = await a.ask(['打開那扇窗，讓她看湖', '替她梳頭，一直梳到天黑', '「頭髮，都長回來了呢。」']); await a.say(WIFE, ['從這裡看過去，像不像越前的海？', '您的手，還是都是墨。', '我說過，會再長的嘛。'][i]); await a.say('', '那年入冬，坂本城下了第一場雪。你送她到西教寺，走在隊伍的最前面。按規矩，丈夫是不送葬的。'); a.abil('魅力', 5); a.v().hiro = 1; await a.say(TAMA, '父親……往後，我替母親吃飯給您看。'); a.aff(TAMA, 20);
    } },
    { id: 'm_tama', t: '玉的婚事', y: [1578, 8, 1580, 12], k: null, need: oda, dead: function (s) { return !alive(s, TAMA) || !alive(s, OKI) || s.relationships && s.relationships.spouseId === TAMA; }, bg: 'bg_council_jp', go: async function (a) {
      await a.say(NOB, '你的女兒，和藤孝的兒子。我做的媒，錯不了。'); await a.say(FUJI, '我們兩個，終於要變成親家了。那年在越前喝酒的時候，可沒想到這個。'); await a.say(TAMA, '父親，忠興大人是個什麼樣的人？'); var i = await a.ask(['「脾氣大，手很巧。妳別讓著他。」', '「要是受了委屈，坂本的門永遠開著。」', '「像一把沒有鞘的刀。妳可以當他的鞘。」']); await a.say(TAMA, ['那我也有脾氣。', '……這句話，我會記一輩子。', '刀鞘可是會先裂開的喔，父親。'][i]); a.aff(TAMA, 20); a.aff(OKI, 15); a.aff(FUJI, 25); a.v().tama = i; a.fame(4);
    } },
    { id: 'm_yakami', t: '丹波平定', y: [1579, 2, 1581, 1], k: 8, need: rk(5, '部將'), bg: 'bg_council_jp', go: async function (a) {
      await a.cg('sc_tanba', '八上城圍了一年多。你在城外挖溝、立柵、養魚，像在那裡過日子一樣。城裡，已經開始吃草了。'); await a.say(HATANO, '（城上）……條件是什麼？'); var i = await a.ask(['「開城，性命我擔保。」親自寫信向主君求情', '等到最後一粒米吃完', '入夜攻城，早一天結束就少餓死一個人']), w = true;
      if (i === 0) { w = a.roll(0.2 + a.ab('外交') / 200 + (a.s.affinity[NOB] || 0) / 400); await a.say(NOB, w ? '你擔保？……好。這個人情，你要還。' : '我沒有答應過這種事。'); await a.say('', w ? '波多野兄弟剃了頭，活著走出了丹波。城裡的人跪在路邊，頭一直沒有抬起來。' : '兄弟倆被送往安土，再也沒有回來。你寫的那封保證書，被人丟還給你。'); if (!w) { a.aff(NOB, -20); a.v().grudge = 1; } else a.fame(12); } else if (i === 1) { await a.say('', '城門打開的時候，沒有人有力氣投降。你讓人先煮粥，粥要煮稀一點。'); a.abil('智力', 4); } else { w = await a.fight({ n: 5, lv: 4, name: '八上的城兵', ally: '秀滿的手兵', scene: 'castle' }); a.fame(w ? 8 : 0); }
      await a.say(NOB, '丹波一國，天下最大的功勞。拿去。'); a.merit(500); a.rank(6); a.gold(600); a.dead(HATANO); a.abil('政治', 3); await a.say('', '你在龜山和福知山築城、修堤、免了地租。很多年後，那裡的人還在為你唱歌跳舞。');
    } },
    { id: 'm_uma', t: '瓦礫之中', y: [1581, 2, 1582, 2], k: null, need: rk(5, '部將'), bg: 'bg_council_jp', go: async function (a) {
      await a.cg('sc_uma', '京都馬揃的大小事，全由你一個人安排。二十萬人來看，沒有出一點差錯。'); await a.say(NOB, '光秀做的，我不用看。'); await a.say('', '那年六月，你替家中寫了十八條軍法。寫到最後一條，筆停住了。'); var i = await a.ask(['「我本是沉在瓦礫裡的人，是主公把我撿了起來。」', '「……我今年五十四了。還能跑幾年？」', '把最後一條空著，沒有寫']); await a.say(TOSHI, ['大人，這句寫在軍法裡，有點奇怪。……不過，就留著吧。', '您說這種話，下面的人會不安的。', '空著的那條，是什麼？'][i]); a.v().garaku = i; if (i === 0) a.aff(NOB, 20); else a.abil('智力', 3); a.skill('禮法', 8); a.merit(150);
    } },
    { id: 'm_kyoo', t: '安土的宴席', y: [1582, 3, 1582, 5], k: 11, need: oda, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '德川大人要到安土作客。三天的宴席，由你操辦。你從堺和京都調來了最好的魚。'); await a.say(IEY, '這道鯛魚，真是好滋味。明智大人費心了。'); await a.say(RAN, '主公說，魚有味道。'); await a.say(NOB, '光秀。宴席不用你了。去備中，幫猴子。'); var i = await a.ask(['「遵命。」把魚收好，退下', '「魚是今早才到的。請您親口嘗嘗。」', '（四國的事，也是這樣一句話就變了。）']);
      if (i === 1) { await a.say('', '他沒有嘗。盤子掉在地上的聲音，很久才停。'); a.aff(NOB, -25); a.v().grudge = (a.v().grudge || 0) + 1; } else if (i === 2) { a.v().grudge = (a.v().grudge || 0) + 1; await a.say(TOSHI, '長宗我部那邊，我妹妹還在等回音。……我該怎麼寫？'); } else { a.aff(NOB, 5); await a.say(IEY, '（輕聲）……您辛苦了。真的。'); a.aff(IEY, 15); }
    } },
    { id: 'm_hon', t: '敵人在哪裡', y: [1582, 5, 1582, 12], k: 8, need: oda, dead: gone(NOB), hint: '軍勢在龜山集結，路在京都分岔。', bg: 'bg_shrine_jp', go: async function (a) {
      await a.cg('sc_renga', '愛宕山上，你抽了籤。一次、兩次、三次。沒有告訴任何人抽到了什麼。'); await a.say(JOHA, '那麼，請您起句。'); await a.say('me', '時節到了，天正下著五月的雨。'); await a.cg('sc_march', '六月一日的夜裡，一萬三千人舉著火把走到了老坂。往右，是備中。往左，是京都。'); await a.say(SAMA, '大人。右邊，還是左邊？');
      var g = a.v().grudge, i = await a.ask([g ? '「……敵人，就在本能寺。」' : '「敵在本能寺。」', '「往右。去備中。」', '一個人騎馬進京，去敲寺門'], '這一步走下去，就再也沒有回頭路。');
      if (i === 1) { flag(a.s, 'x'); await a.say('', '火把轉向了西邊。京都那一夜很安靜，什麼事也沒有發生。'); await a.say(SARU, '光秀大人！您來啦！我還以為您不會來了呢。'); await a.say('me', '……我也是。'); a.merit(300); a.aff(NOB, 15); a.aff(SARU, 20); a.v().hon = 0; a.feat(['sg_m_right', '往右走的人', '在老坂的岔路口，選了誰也不會記得的那一邊。']); return; }
      if (i === 2) { flag(a.s, 'x'); await a.say(RAN, '明智大人？都這麼晚了……'); await a.say(NOB, '光秀。你帶了一萬三千人來敲我的門？'); await a.say('me', '他們在老坂等我。我有話想說，說完就走。'); var j = await a.ask(['「您累了。我們都累了。」', '「四國的事，您欠利三一個交代。」', '「我怕您。從第一天起，就很怕。」']); await a.say(NOB, ['……坐吧。蘭丸，拿酒來。', '哼。你就為了別人的妹妹，半夜來罵我？……知道了。', '我知道。可是，只有你每次都還是來。'][j]); a.aff(NOB, 40); a.merit(200); a.abil('魅力', 5); a.v().hon = 0; a.feat(['sg_m_knock', '夜半敲門', '一萬三千人在岔路口等著，你一個人去敲了寺門。']); return; }
      await a.say('', '桂川的水很涼。你命令全軍換上新草鞋，點燃火繩。'); var w = await a.fight({ n: 3, lv: 4, name: '本能寺的小姓', ally: '秀滿的手兵', scene: 'castle' }); await a.say(NOB, '是誰？……桔梗。光秀啊。'); await a.say(NOB, '那就，沒什麼好說的了。'); await a.cg('sc_honno', w ? '門在你面前關上。火從裡面燒了出來。' : '你沒能走進那扇門。但火，已經從裡面燒了出來。');
      var s = a.s, e = V7Chron._dbg.E.filter(function (x) { return x[0] === 'honnoji'; })[0], L = [8, 11].filter(function (k) { return V7Kuni.owner(s, k) === V7Era.fid('織田家') || V7Kuni.owner(s, k) === -1; }); if (!L.length) L = [8]; s.career = null; s.flags.meirei = null; s.flags.peers = null; a.take(L); s.flags.seat = L[0]; s.flags.kuni = L[0]; s.flags.ret = s.flags.ret || { list: [], pool: [], poolM: '' }; s.gold += 1000; V7Chron._dbg.settle(s, e, false); a.dead(NOB); a.dead(SON); a.v().hon = 1; a.got.push('★ 自立為主'); a.fame(-10); a.feat(['sg_m_hon', '本能寺之變', '一夜之間，把天下翻了過來。']);
      await a.say('', '天亮了。他們翻遍了灰燼，什麼也沒有找到。你忽然想起，那年在岐阜，他問你會什麼。');
    } },
    { id: 'm_yama', t: '天王山', y: [1582, 5, 1583, 6], k: null, after: ['m_hon'], need: function (s) { return free(s) ? '' : '要守住自己的領地。'; }, dead: function (s) { return v(s).hon === 0 || !alive(s, SARU); }, bg: 'bg_council_jp', go: async function (a) {
      await a.say(FUJI, '（信）我剃了頭，為信長公守喪。……請不要再寫信來了。'); await a.say(TSUTSU, '（使者）筒井家的兵，還在洞峠上看天氣。'); await a.say(SAMA, '羽柴的軍勢……已經到了山崎！怎麼可能這麼快！'); var i = await a.ask(['搶先佔住天王山', '把銀子全分給京都的寺院和百姓（500 貫）', '再寫一封信給藤孝：「天下，我一百天就還給年輕人。」']), n = 6; await a.cg('sc_yama', '山崎的竹林起了風。對岸的旗，一面接著一面從霧裡走出來。'); if (i === 0) n = 5; else if (i === 1) { a.gold(-Math.min(500, a.s.gold)); a.fame(12); } else { n = a.s.affinity[FUJI] >= 60 ? 4 : 6; await a.say('', n === 4 ? '信沒有回來。但是開戰的早晨，一隊沒有旗幟的兵，默默站到了你的左翼。' : '信沒有回來。'); }
      await a.say(SARU, '光秀大人……為什麼啊。那時候在金崎，我們不是一起笑過嗎！'); var w = await a.fight({ n: n, lv: 4, name: '羽柴的先鋒', ally: '秀滿的手兵' });
      if (w) { await a.say('', '雨停的時候，瓢簞的旗往西退了。沒有人歡呼。你站在河邊，忽然覺得，身邊少了很多可以說話的人。'); a.fame(20); a.v().yama = 1; a.feat(['sg_m_yama', '不只三天', '在山崎擋住了羽柴軍，天下還在手裡。']); return; }
      await a.cg('sc_take', '入夜，你帶著幾個人往坂本去。小栗栖的竹林很黑，風一吹，全是沙沙的聲音。'); var j = await a.ask(['繼續往前走。坂本有一扇看得見湖的窗', '下馬，把甲冑脫在路邊，走進竹林深處']);
      if (j === 0) { await a.say('', '一根削尖的竹槍，從籬笆的縫隙裡刺了出來。'); await a.say(WIFE, '……您回來了。冷嗎？'); a.end(['end_ogurusu', '順逆無二門', '在小栗栖的竹林裡，停下了腳步。離坂本，只差一點點。']); return; }
      Object.keys(a.s.flags.conq || {}).forEach(function (k) { a.give([+k], '織田家'); }); a.s.flags.seat = null; await a.say('', '第二天，有人撿到了一具穿著桔梗紋甲冑的屍體，臉已經認不出來了。'); await a.say('', '從那天起，世上沒有明智光秀這個人了。'); a.v().monk = 1; a.abil('智力', 4);
    } },
    { id: 'm_after', t: '往後的日子', y: [1583, 7, 1600, 12], k: null, after: ['m_hon'], bg: 'bg_shrine_jp', go: async function (a) {
      var x = a.v(); if (x.monk) { await a.say('', '比叡山上來了一個不肯說來歷的老僧。他熟悉兵法、築城和朝廷的規矩，卻最喜歡掃地。'); await a.say(IEY, '老師父，我們是不是在哪裡見過？……比如說，一條很好吃的鯛魚。'); await a.say('me', '貧僧只吃素。'); a.aff(IEY, 40); a.feat(['sg_m_monk', '山門的掃地僧', '燒過山的人，後來在山上掃了一輩子的地。']); }
      else if (x.hon === 1) { await a.say('', '有人說你是逆賊，有人說你是英雄。你在坂本城，替每一個死去的人寫名字。這一次，連他的名字也寫了。'); await a.say(TAMA, '父親。湖上又下雪了。'); a.aff(TAMA, 20); a.abil('魅力', 4); a.feat(['sg_m_ten', '桔梗的天下', '拿到了天下，才知道它有多重。']); }
      else { await a.say(NOB, '光秀，天下差不多了。你想要什麼？'); var i = await a.ask(['「一間小屋，教附近的孩子寫字。」', '「請您親口嘗嘗我選的魚。」']); await a.say(NOB, i ? '……好吃。早知道那時候就吃了。' : '就這樣？……你真是個奇怪的傢伙。我也去。你教我什麼？'); a.aff(NOB, 20); a.fame(12); a.feat(['sg_m_peace', '瓦礫中的花', '沒有背叛的那一世，有人終於吃了一口魚。']); }
    } }
  ]);
})();
