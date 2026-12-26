/* v7.78 信長的一生（引擎見 v7_saga.js）。史實骨架（年月查自公開年表），台詞與選項全部自寫。信長 1549 年是世子、之後都是當主，所以多數幕只要求「當主」。 */
(function () {
  'use strict';
  var DAD = 'sg_005', NO = 'sg_006', ICHI = 'sg_007', KATSU = 'sg_008', NIWA = 'sg_009', INU = 'sg_016', SARU = 'sg_019', RAN = 'sg_014', YASU = 'sg_018', IEY = 'sg_035', AKE = 'sg_114', DOSAN = 'sg_118', YOSHI = 'sg_121', NAGA = 'sg_123', SHOGUN = 'sg_127', KATSUYORI = 'sg_051', RIKYU = 'sg_144', IMAI = 'sg_145', BRO = 'sg_151', HIRATE = 'sg_152', LIN = 'sg_012', YANA = 'sg_288';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function lord(s) { return V7Kuni.myFac(s) === -1; }
  function lead(s) { return lord(s) ? '' : '要先成為織田家的當主。'; }
  function own(ks, name) { return function (s) { return lead(s) || (ks.some(function (k) { return V7Kuni.owner(s, k) === -1; }) ? '' : '要領有' + name + '。'); }; }
  function pay(a, n) { n = Math.min(n, a.s.gold); if (n) a.gold(-n); return n; }

  V7Saga.add('sg_001', [
    { id: 'n_kicho', t: '蝮蛇的女兒', y: [1549, 1, 1552, 6], k: 0, bg: 'bg_council_jp', past: function (a) { a.wed(NO); }, go: async function (a) {
      await a.say('', '美濃與尾張講和，條件是一場婚事。新娘從稻葉山來，行李裡有一把短刀。'); await a.say(NO, '父親說，如果夫君真是傳聞中的大傻瓜，就用這把刀刺下去。'); await a.say('me', '那妳父親有沒有說，如果不是呢？'); await a.say(NO, '他沒說。所以我想自己看看。');
      var i = await a.ask(['把腰上的瓢簞解下來，請她喝一口水', '帶她騎馬去看河邊的石頭仗', '「刀留著。哪天我變笨了，妳再用。」'], '她的眼睛一次也沒有眨。');
      await a.say(NO, ['……是井水。傳聞說您腰上掛的都是酒。', '您讓那群孩子拿長竿子站前排。……不是在玩吧？', '這把刀，說不定哪天會為了您，去刺我父親。'][i]); a.aff(NO, [15, 20, 25][i]); if (i === 1) a.skill('軍學', 6); a.wed(NO);
    } },
    { id: 'n_funeral', t: '一把抹香', y: [1551, 3, 1553, 12], k: 0, need: function (s) { return lord(s) ? '' : '父親信秀還在主持織田家。'; }, bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '萬松寺裡坐了三百個僧人。父親的牌位前，弟弟信行穿著整齊的肩衣，低頭合掌。'); await a.say(LIN, '殿下呢？喪主還沒到嗎？'); await a.say('', '你走進大殿時，頭髮用草繩綁著，腰上掛滿了袋子。誦經聲停了。');
      var i = await a.ask(['抓起一把抹香，朝牌位撒過去', '照規矩上香，然後在父親面前坐到天黑', '轉身問弟弟：「你想要這個位子嗎？」'], '香爐裡的煙，筆直地往上升。');
      if (i === 0) { await a.cg('sc_kou', '灰撒了一地。沒有人敢說話，只有角落裡一個從筑紫來的客僧抬起頭，說：那位才是能擁有一國的人。'); a.abil('統御', 2); a.fame(-3); a.v().ash = 1; } else if (i === 1) { await a.say(HIRATE, '……老臣，許久沒有看過您這個樣子了。'); a.abil('魅力', 2); a.aff(HIRATE, 10); } else { await a.say(BRO, '兄長……今天，是父親的喪禮。'); await a.say('', '他沒有說「不想」。你記住了。'); a.abil('智力', 2); a.aff(BRO, -10); }
      await a.say('me', '（四十二歲。父親，您走得太早了。）');
    } },
    { id: 'n_hirate', t: '平手的信', y: [1552, 12, 1554, 6], k: 0, need: lead, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '清晨，平手家的長子跪在門外，雙手捧著一封信。信紙上沒有淚痕，字寫得很工整。'); await a.say(HIRATE, '（信）老臣教了您讀書，教了您騎馬，唯獨沒能教會您讓別人看懂您。這是老臣的過失，請用這條老命抵。'); a.dead(HIRATE);
      await a.say('', '那天你一個人騎馬到河邊，待到很晚。');
      var i = await a.ask(['建一座寺，用他的名字命名（100 貫）', '從今天起，把衣冠穿好', '把獵到的第一隻鳥拋向天空：「爺，這個給你吃。」']);
      if (i === 0) { pay(a, 100); await a.say('', '寺名叫政秀寺。後來每次搬城，你都把它一起搬走。'); a.fame(5); a.abil('政治', 2); } else if (i === 1) { await a.say(NO, '……很合身。只是，看起來有點不像您。'); a.skill('禮法', 8); a.abil('外交', 2); } else { await a.say('', '羽毛落在水面上，慢慢漂遠了。'); a.abil('魅力', 3); }
    } },
    { id: 'n_shotoku', t: '正德寺的會面', y: [1553, 4, 1556, 3], k: 1, need: lead, dead: gone(DOSAN), hint: '岳父道三約在國境的寺院見面。', bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '道三躲在路邊的小屋裡，從門縫偷看你的隊伍。你知道他在看。'); var i = await a.ask(['還是平常那副打扮，但帶上五百挺鐵砲', '長槍全部換成三間半，走成一條線', '只帶十個人，慢慢騎過去'], '該讓他看見什麼？');
      await a.cg('sc_dosan', '到了寺裡，你把屏風一立，換上長袴，束好頭髮，才走進大堂。'); await a.say(DOSAN, '……這一位是？'); await a.say('me', '是您的女婿。'); await a.say(DOSAN, ['那麼多鐵砲，花了不少錢吧。', '你的槍，比我家的長了一截。', '十個人。你是算準了我不會動手，還是算準了我動不了手？'][i]);
      var j = await a.ask(['「都是用來保護令嬡的。」', '「您在小屋裡，看得清楚嗎？」', '一句話也不多說，泡飯吃完就告辭']);
      await a.say(DOSAN, ['嘴上工夫也不差。', '……哈！哈哈哈！', '跟傳聞裡一樣沒禮貌。……我喜歡。'][j]); a.aff(DOSAN, [15, 25, 18][j]); a.skill(i === 0 ? '鐵砲' : '軍學', 8); a.ally('齋藤家');
      await a.say(DOSAN, '（回程的路上，對身邊的人）真是遺憾。我的兒子們，將來都得去那個傻瓜門前拴馬。'); a.fame(8);
    } },
    { id: 'n_ino', t: '稻生原', y: [1556, 5, 1558, 11], k: 0, need: lead, dead: gone(BRO), bg: 'bg_council_jp', gap: 30, go: async function (a) {
      var v = a.v();
      if (!v.ino) {
        await a.say(LIN, '不是臣等不忠。是織田家的將來，不能交給一個沒人看得懂的人。'); await a.say(NIWA, '林大人和柴田大人，擁立了信行少爺。對方一千七百，我們……七百。'); var i = await a.ask(['站在最前面，大聲喊他們的名字', '先築一座小寨，逼他們過河來攻', '派人去找柴田，說你不恨他']);
        if (i === 0) await a.say('', '你的聲音很大。對面有些人是看著你長大的，聽到自己的名字，腳就停了下來。'); else if (i === 1) await a.say('', '河水漲了一夜。過河的人，隊形散了一半。'); else { await a.say(KATSU, '（使者帶回的話）……戰場上不談這個。打完再說。'); a.aff(KATSU, 10); }
        var w = await a.fight({ n: i === 1 ? 3 : 4, lv: 2, name: '信行方的兵', mates: [NIWA, INU] }); if (!w) { await a.say('', '你退回清洲，把門關上。沒關係，還有下一次。'); return 'wait'; }
        a.fame(6); await a.say('', '戰後，母親來求情。弟弟跪在地上，柴田剃光了頭。'); var j = await a.ask(['「回去吧。別再有下次。」原諒所有人', '原諒弟弟，但把他的兵收回來', '「母親請回。這件事，不在這裡談。」']); v.ino = j + 1; a.aff(KATSU, [25, 20, 5][j]); a.aff(BRO, [10, -5, -20][j]); return 'wait';
      }
      await a.say(KATSU, '……殿下。信行少爺又在召集人了。這一次，我不能再裝作沒看見。'); await a.say('', '你在房裡躺了三天，對外說是病重。弟弟來探病的腳步聲，在走廊上越來越近。');
      var k = await a.ask(['「進來吧。」讓藏在屏風後的人動手', '把他送進寺裡，終生不得出門', '坐起身來，把刀放在兩人中間']);
      if (k === 0) { a.dead(BRO); await a.say('', '房間很快就安靜了。你沒有看他的臉。'); a.abil('統御', 3); a.fame(-3); } else if (k === 1) { a.dead(BRO); await a.say(BRO, '兄長……你從小就是這樣，做什麼都不解釋。'); await a.say('', '往後每年春天，寺裡會送來一封信。你從來沒有回過，也從來沒有丟掉。'); a.abil('魅力', 3); } else { await a.say(BRO, '……我一直以為，只要我比你像樣，父親就會看我。'); await a.say('me', '父親看的，一直是你。'); await a.say('', '刀沒有出鞘。弟弟把它推回你面前，哭了。'); a.aff(BRO, 40); a.abil('魅力', 2); }
    } },
    { id: 'n_okeh', t: '桶狹間', y: [1560, 3, 1560, 12], k: 0, need: lead, dead: gone(YOSHI), bg: 'bg_council_jp', gap: 12, go: async function (a) {
      var v = a.v(); if (!v.okeN) {
        await a.say('', '今川的大軍進了尾張。丸根、鷲津兩座寨子，天亮前就會失守。'); await a.say(LIN, '請守城！城裡的米夠吃三個月！'); await a.say('me', '夜深了，都回去睡吧。'); await a.say('', '家臣們搖著頭走了。過了半夜，你忽然坐起來。'); await a.say('me', '人間五十年，與天相比，不過是一場夢。……拿我的甲冑來。');
        await a.say('', '出城時，跟上來的只有五個人。到熱田神社前，已經有兩百。天色越來越暗。'); await a.say(YANA, '今川本陣停在桶狹間。義元坐著塗輿，正在休息。');
      } else await a.say('', '今川軍還沒走。他們以為，已經打贏了。');
      var i = await a.ask(['等雨。雨一停就從正面衝下去', '留下旗幟引開注意，全軍繞過山後', '「不要首級！只要義元一個人！」'], '黑雲從西邊壓了過來。'); await a.cg('sc_oke', '雨大得像有人從天上潑水，連一人合抱的楠木都倒了。然後，雨停了。');
      var w = await a.fight({ n: v.okeN ? 3 : 4, lv: 3, name: '今川的旗本', mates: [INU, 'sg_289', 'sg_290'] }); if (!w) { v.okeN = 1; await a.say('', '撲進去的人馬被擋了回來。你抹掉臉上的泥水，還有一次機會。'); return 'wait'; }
      await a.say(YOSHI, '喧嘩什麼……是誰的家臣在鬧事？'); await a.say('', '等他看清楚旗上的木瓜紋，已經太遲了。'); var j = await a.ask(['把首級用十個僧人送回駿河，禮數做足', '頭功給查出本陣位置的梁田', '把他的刀留下，刻上今天的日子']);
      a.fame([12, 10, 14][j] + 6); if (j === 0) a.abil('外交', 3); else if (j === 1) { a.aff(YANA, 20); a.abil('智力', 3); } else a.abil('武力', 3); if (i === 2) a.abil('統御', 1);
      var e = V7Chron._dbg.E.filter(function (x) { return x[0] === 'okehazama'; })[0]; V7Chron._dbg.settle(a.s, e, false); a.dead(YOSHI); a.feat(['sg_n_oke', '雨中的一擊', '以寡擊眾，在大雨之後改寫了東海道。']);
    } },
    { id: 'n_kiyo', t: '清洲的客人', y: [1561, 1, 1564, 12], k: 0, need: function (s) { return lead(s) || (V7Kuni.lordFac(IEY) != null ? '' : '等三河的松平家獨立。'); }, dead: gone(IEY), bg: 'bg_council_jp', past: function (a) { a.ally('德川家'); }, go: async function (a) {
      await a.say('', '三河的年輕當主只帶了一百騎，走進清洲。城下的人擠到路邊看熱鬧。'); await a.say(IEY, '小時候，我在尾張住過兩年。有個穿得很奇怪的大哥哥，教我用瓜皮打水漂。'); await a.say('me', '你那時候老是哭。'); await a.say(IEY, '……我沒有哭。');
      var i = await a.ask(['「我往西，你往東。誰也別回頭看。」', '「你一輩子都要當人質嗎？跟我走。」', '切一個瓜，一人一半']); await a.say(IEY, ['那麼，背後就拜託您了。', '這一次，我是自己走來的。', '……好甜。'][i]); a.aff(IEY, [20, 15, 25][i]); a.ally('德川家'); await a.say('', '兩個人在紙上寫了一個「牛」字，撕成三片，和著水喝了下去。這張紙，你們守了二十年。'); a.fame(4);
    } },
    { id: 'n_ichi', t: '阿市出嫁', y: [1564, 1, 1569, 12], k: null, need: lead, dead: function (s) { return !alive(s, ICHI) || !alive(s, NAGA); }, bg: 'bg_council_jp', past: function (a) { a.v().ichi = 1; }, go: async function (a) {
      await a.say(NIWA, '往京都的路，要經過北近江。淺井家的長政年輕，有膽識，也還沒有正室。'); await a.say(ICHI, '兄長不用想那麼久。我知道自己的名字，總有一天會寫在盟約上。'); var i = await a.ask(['「去吧。他要是對妳不好，我就去接妳。」', '「妳不想去，就不用去。」', '先請長政到尾張來，讓她自己看']);
      if (i === 1) { await a.say(ICHI, '……您這個人，偶爾會說一些很狡猾的話。'); await a.say('', '婚事擱了下來。淺井家回了一封很客氣的信。'); a.aff(ICHI, 25); a.v().ichi = 0; return 2; }
      if (i === 2) { await a.say(NAGA, '在下淺井長政。那個……馬，要從哪裡下？'); await a.say(ICHI, '（噗哧一聲）兄長，就是他了。'); a.aff(NAGA, 20); } else { await a.say(ICHI, '一言為定。'); a.aff(NAGA, 10); } await a.cg('sc_ichi', '過關口的時候天還沒亮。轎簾掀開一條縫，她回頭看了一眼尾張的方向。'); a.aff(ICHI, 15); a.v().ichi = 1; a.ally('淺井家'); a.fame(3);
    } },
    { id: 'n_gifu', t: '天下布武', y: [1561, 1, 1577, 12], k: 1, need: own([1], '美濃'), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '從稻葉山的山頂往下看，長良川像一條銀線。岳父當年，就是從這裡看著尾張的吧。'); await a.say(NO, '……回來了。院子裡的那棵樹，長高了好多。'); await a.say('澤彥和尚', '岐山、岐陽、岐阜。周文王從岐山起家。三個名字，請挑一個。'); await a.say('me', '岐阜。……還有，我要一顆印。');
      var i = await a.ask(['「天下布武」：以武，止天下的戈', '「樂市樂座」：先讓人願意來', '「麟」：太平之世才會出現的獸'], '印上要刻什麼？'); a.v().seal = i;
      await a.say('澤彥和尚', ['七德之武。能不能擔得起，就看您了。', '……這是寫給商人看的印啊。', '那可是還沒有人見過的東西。'][i]); a.fame(8); a.abil(['統御', '政治', '魅力'][i], 4); if (i === 1) a.gold(400);
    } },
    { id: 'n_kubo', t: '沒有家的將軍', y: [1567, 1, 1573, 6], k: null, after: ['n_gifu'], need: own([11, 8], '近江或山城，打通上洛的路'), dead: gone(SHOGUN), bg: 'bg_council_jp', past: function (a) { a.aff(SHOGUN, 20); }, go: async function (a) {
      await a.say(AKE, '越前待不住了。公方大人說，天下還有一個人，做事從不拖延。'); await a.say(SHOGUN, '織田……我想回家。'); await a.say('', '六十天後，你把他送進了京都。他高興得當場寫信，稱你為「父親」。');
      await a.say(SHOGUN, '副將軍如何？管領也行！你想要什麼，我都給！'); var i = await a.ask(['「都不用。讓我在堺和大津放幾個人就好。」', '「那就恭敬不如從命。」', '「我只要一件事：寫信之前，先給我看過。」']);
      if (i === 0) { await a.say(IMAI, '……不要官位，要港口。這個人，比三好可怕多了。'); a.gold(600); a.skill('算術', 6); } else if (i === 1) { a.fame(12); await a.say('', '官位的俸祿是零。但寫信的時候，確實很好用。'); } else { await a.say(SHOGUN, '……父親大人，這是說笑吧？'); a.aff(SHOGUN, -30); a.abil('政治', 3); } a.v().kubo = i; a.fame(8);
    } },
    { id: 'n_kane', t: '兩頭綁起的豆袋', y: [1570, 4, 1573, 8], k: null, after: ['n_ichi'], need: lead, dead: function (s) { return !alive(s, NAGA) || ((s.flags.saga || {}).v || {}).ichi === 0; }, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('sc_kane', '越前的金崎。正要往前推進的時候，北近江送來一個陣中慰問的小袋子。'); await a.say('', '是阿市寄來的。裡面裝著紅豆，袋子的兩頭都用繩子綁死了。'); await a.say(SARU, '兩頭都綁起來？這樣豆子不就跑不出……啊。'); await a.say('me', '……長政。');
      var i = await a.ask(['「我先走。」只帶十騎，從朽木谷回京都', '「誰願意留下來殿後？」', '「不可能。再等一天。」']);
      if (i === 0) await a.say('', '你跑得比傳令還快。後來很多人笑過這件事，他們都沒有活到能笑第二次。'); else if (i === 1) { await a.say(SARU, '小人留下。小人跑得慢，追兵看到我就飽了。'); await a.say(AKE, '在下也留下。鐵砲在撤退的時候，比在進攻的時候好用。'); a.aff(SARU, 15); a.aff(AKE, 15); } else await a.say('', '一天之後，山的兩邊都升起了狼煙。');
      var w = await a.fight({ n: [3, 3, 5][i], lv: 3, name: '朝倉的追兵', mates: [SARU, AKE] }); await a.say('', w ? '回到京都時，你的馬倒在門口，再也沒有起來。你站著喝了三碗水。' : '回到京都時，身邊只剩下幾個人。每一個的名字，你都記下來了。'); a.abil(i === 0 ? '智力' : '統御', 3); a.fame(w ? 6 : -3); a.v().bean = 1;
      await a.say(NO, '市……她還好嗎？'); await a.say('me', '她把袋子綁得很緊。');
    } },
    { id: 'n_hiei', t: '山上的燈火', y: [1571, 9, 1574, 12], k: null, need: own([11, 8], '近江或山城'), bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '比叡山收留了朝倉和淺井的兵。山門在京都的鬼門上立了八百年，從來沒有人對它動過手。'); await a.say(AKE, '在下已經把山下的村子都談妥了。只等您一句話。'); await a.say('sg_011', '殿下，那可是傳教大師開的山啊！'); await a.say('me', '山上的人，現在有幾個在念經？');
      var i = await a.ask(['「放火。」', '封住山路，一粒米也不准上去', '「再送一次信。這是最後一次。」'], '燈火沿著山坡，一直亮到雲裡。'); a.v().hiei = i;
      if (i === 0) { await a.cg('sc_hiei', '火燒了三天。從京都看過去，夜裡的天是紅的。沒有人再敢說，有什麼地方是你不敢去的。'); a.fame(-8); a.abil('統御', 5); a.aff(AKE, 10); } else if (i === 1) { await a.say('', '入冬之後，僧兵們丟下長刀，一個一個走下山來。沒有燒掉的經卷，你讓人搬到了安土。'); a.abil('政治', 4); pay(a, 150); } else { await a.say('', '住持親自下山，在你面前坐了一夜。天亮時，朝倉的兵從後山離開了。'); a.abil('外交', 4); a.fame(8); }
    } },
    { id: 'n_naga', t: '設樂原的木柵', y: [1575, 4, 1577, 12], k: null, need: lead, dead: gone(KATSUYORI), bg: 'bg_council_jp', go: async function (a) {
      await a.say(IEY, '長篠城撐不了幾天了。武田的騎馬隊，我在三方原見過。……不想再見第二次。'); await a.say('me', '讓每個人扛一根木頭去。'); await a.say(IEY, '木頭？'); await a.say('', '三萬人，三萬根木頭。一夜之間，原野上多了一座沒有天守的城。');
      var i = await a.ask(['三千挺鐵砲輪流放，聲音不准斷', '假裝怯戰，引他們先衝過來', '另派一支兵，夜裡繞去燒他們的後寨']); await a.cg('sc_naga', '天亮了。赤色的甲冑一排排站在對岸，漂亮得讓人捨不得開槍。');
      var w = await a.fight({ n: 4, lv: 4, name: '武田的赤備', mates: [IEY, INU, 'sg_017'].filter(function (x) { return alive(a.s, x); }) });
      if (w) { await a.say('', ['煙散了以後，田裡只剩下馬在走。', '他們明知道是陷阱，還是衝了過來。', '後寨起火的時候，赤色的旗子第一次往後退。'][i]); a.fame(14); a.skill('鐵砲', 10); a.feat(['sg_n_naga', '一夜木柵', '讓天下最強的騎馬隊，停在一排木頭前面。']); } else { await a.say('', '柵欄倒了兩重，第三重撐住了。勝負沒有分，但武田也沒有力氣再來第二次。'); a.fame(4); a.skill('鐵砲', 6); }
    } },
    { id: 'n_azuchi', t: '安土', y: [1576, 1, 1582, 12], k: 11, need: own([11], '近江'), bg: 'bg_council_jp', go: async function (a) {
      await a.say(NIWA, '一塊叫蛇石的石頭，一萬人拉了三天三夜，才拉上山。'); await a.cg('sc_azuchi', '湖邊的山上，七重的高樓立了起來。最上面一層是金的，下面一層是八角的朱紅色。'); await a.say(RAN, '從這裡看得見整座湖。……晚上會不會很冷？');
      var i = await a.ask(['正月初一開放參觀，一人收一百文', '把家臣的家眷全部搬到城下來', '在天主裡掛滿燈籠，讓整座山亮起來（200 貫）']);
      if (i === 0) { await a.say('', '擠斷了一段石牆。你親自站在馬廄前收錢，把銅錢往背後丟。'); a.gold(500); a.aff(RAN, 10); } else if (i === 1) { await a.say('', '有人的家失了火，你才發現他把妻子留在老家。從此，再也沒有人敢只帶鍋子來上任。'); a.abil('統御', 4); } else { pay(a, 200); await a.say('傳教士', '在我的國家，國王也沒有這樣的夜晚。'); a.fame(12); a.abil('魅力', 2); }
    } },
    { id: 'n_uma', t: '京都的馬', y: [1581, 2, 1582, 5], k: 8, need: own([8], '山城'), bg: 'bg_council_jp', go: async function (a) {
      await a.cg('sc_uma', '內裏的東邊圍起了馬場。天皇坐在看臺上，全國最好的馬從他面前一匹一匹走過。'); await a.say(AKE, '一切都照您的吩咐安排好了。'); await a.say(YASU, '主人。人很多。都在看我。'); await a.say('me', '看吧。讓他們看清楚，世界有多大。');
      var i = await a.ask(['披上傳教士送的天鵝絨斗篷，最後一個出場', '把最好的位置讓給內藏助之妻買的那匹馬', '「光秀，你走在最前面。」']); await a.say('', ['沒有人記得那天的馬是什麼顏色，只記得你的斗篷。', '山內家的名字，一天之內傳遍了京都。', '光秀的背挺得很直。你忽然發現，他的頭髮白了不少。'][i]); a.fame([14, 8, 8][i]); if (i === 2) { a.aff(AKE, 30); a.v().ake = 1; } if (i === 1) a.abil('魅力', 3); a.aff(YASU, 10); a.skill('馬術', 8);
    } },
    { id: 'n_hon', t: '本能寺', y: [1582, 5, 1582, 12], k: 8, need: own([8], '山城'), dead: gone(AKE), hint: '京都的寺裡，備好了一場茶會。', bg: 'bg_teahouse_jp', go: async function (a) {
      var v = a.v(); await a.say('', '三十八件名物茶器從安土運到了京都。客人散去以後，寺裡只剩下小姓和守夜的燈。'); await a.say(RAN, '外面有點吵。大概是下人在打架吧。……不，那是馬蹄聲。'); await a.say(RAN, '旗上是桔梗。明智的兵。'); var i = await a.ask(['「……沒什麼好說的了。」拿起弓', '「彌助，帶女眷先走！」', v.ake ? '走到門口，叫他的名字：「光秀！」' : '「信忠呢？叫他快走，別進京！」'], '瓦片上，已經落滿了火把的光。');
      if (i === 1) { await a.say(YASU, '主人！我不走！'); await a.say('me', '這是命令。……把這把刀帶出去。'); a.aff(YASU, 20); }
      if (i === 2 && v.ake) { await a.say(AKE, '……您還記得嗎？馬揃那天，您讓我走在最前面。'); await a.say('me', '記得。所以我才問你，今天為什麼走到後面去了。'); await a.say('', '他握著韁繩的手，抖得很厲害。'); }
      var w = await a.fight({ n: i === 2 && v.ake ? 4 : 6, lv: 4, name: '桔梗紋的兵', mates: i === 1 ? [RAN] : [RAN, YASU], scene: 'castle' });
      if (w) {
        await a.say('', '天亮了。燒了一半的寺門前，你還站著。京都的人從門縫裡看著你，像在看一個不該出現的東西。'); await a.say(AKE, '……為什麼，您總是死不了。'); var j = await a.ask(['「把你的理由，全部說給我聽。」', '「走吧。別讓我再看見你。」', '「你砍下來的這一刀，我收下了。」了結他']);
        if (j === 0) { await a.say(AKE, '因為只要您還在，就沒有人能停下來。包括您自己。'); await a.say('', '你想了很久，說：那就停一天吧。'); a.aff(AKE, 30); a.abil('魅力', 5); } else if (j === 1) { a.dead(AKE); await a.say('', '很多年後，有人說在比叡山見過一個很像他的和尚。你沒有派人去查。'); a.abil('政治', 3); } else { a.dead(AKE); a.abil('武力', 3); a.fame(8); }
        ((a.s.flags.chr = a.s.flags.chr || {}).d = a.s.flags.chr.d || {}).honnoji = 'x'; a.fame(15); v.live = 1; a.feat(['sg_n_hon', '走出火場的人', '本能寺的那一夜，歷史拐了個彎。']); return;
      }
      await a.cg('sc_honno', '肩膀中了一箭。弓弦斷了，槍也折了。火已經燒到了走廊。'); var k = await a.ask(['關上裡間的門：「人間五十年……」', YASU && i !== 1 ? '抓住彌助的手，從後面的水道離開' : '推開後窗，跳進黑暗裡'], '再往前一步，就是火。');
      if (k === 0) { ((a.s.flags.chr = a.s.flags.chr || {}).d = a.s.flags.chr.d || {}).honnoji = 'h'; await a.say('', '你把扇子打開。外面的喊聲、火聲，都離得很遠了。'); await a.say('', '他們翻遍了灰燼，什麼也沒有找到。'); a.end(['end_honnoji', '是非無用', '在本能寺的火中，舞完了最後一段敦盛。']); return; }
      ((a.s.flags.chr = a.s.flags.chr || {}).d = a.s.flags.chr.d || {}).honnoji = 'x'; await a.say('', '三天後，安土的門房看見一個滿臉煤灰的人站在門口，問他要一碗水。'); await a.say(NO, '……您遲到了。'); pay(a, 800); a.fame(-5); v.live = 1; a.aff(NO, 20); a.dead(AKE);
    } },
    { id: 'n_umi', t: '海的另一邊', y: [1583, 3, 1599, 12], k: null, after: ['n_hon'], need: function (s) { return lead(s) || (Object.keys(s.flags.conq || {}).length >= 8 ? '' : '要領有八國以上。'); }, bg: 'bg_port_jp', go: async function (a) {
      await a.say('', '傳教士留下的地球儀，你轉了無數次。日本總是一下子就轉過去了。'); await a.say(NO, '您又在看那顆球。'); await a.say('me', '妳看，這麼小。我們為了這麼小的地方，打了三十年。'); await a.say(NO, '那麼，接下來呢？');
      var i = await a.ask(['「造船。我想親眼看看球的另一面。」', '「把天下交給信忠。我去釣魚。」', '「還有事情沒做完。讓種田的人，不用再怕馬蹄聲。」']); await a.say(NO, ['我暈船。……不過，我去。', '您釣不到的。您沒有那個耐性。', '這句話，父親要是聽到了，一定會笑您變笨了。'][i]);
      if (i === 2) { await a.say('me', '那把刀，妳還留著嗎？'); await a.say(NO, '早就拿去切瓜了。'); } a.fame(15); a.aff(NO, 15); a.feat(['sg_n_umi', ['遠渡重洋', '放下天下的人', '天下靜謐'][i], ['大傻瓜的船，駛出了誰也沒去過的海。', '把天下放在兒子手上，自己拿起了釣竿。', '讓刀回到鞘裡，讓馬回到田裡。'][i]]);
    } }
  ]);
})();
