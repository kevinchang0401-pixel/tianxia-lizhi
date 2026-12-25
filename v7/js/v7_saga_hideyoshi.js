/* v7.73 秀吉的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。選擇會留在 flags.saga.d / v，後面的幕會記得。 */
(function () {
  'use strict';
  var NOB = 'sg_001', NENE = 'sg_020', INU = 'sg_016', MATSU = 'sg_150', HACHI = 'sg_030', HAN = 'sg_024', KATSU = 'sg_008', NIWA = 'sg_009', AKE = 'sg_114', KAN = 'sg_025', NAGA = 'sg_022', IEY = 'sg_035', YOSHI = 'sg_127', MITSU = 'sg_027', SHIMI = 'sg_076', CHACHA = 'sg_021', RIKYU = 'sg_144';
  function oda(s) { var f = V7Era.fid('織田家'), c = s.career; return !!c && c.rankLevel >= 1 && f >= 0 && (c.fac || 0) === f; }
  function nobu(s) { return V7Kuni.lordOf(V7Era.fid('織田家')) === NOB; }
  function odaNeed(s) { return oda(s) && nobu(s) ? '' : '要在織田信長麾下仕官。'; }
  function rk(n, name) { return function (s) { return odaNeed(s) || (s.career.rankLevel >= n ? '' : '身分要到' + name + '。先完成主命、累積功勳。'); }; }
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function hon(s) { var d = ((s.flags.chr || {}).d || {}).honnoji; return d; }
  function has(s, id) { return ((s.flags.ret || {}).list || []).some(function (m) { return m.id === id; }); }

  V7Saga.add('sg_019', [
    { id: 'zori', t: '懷裡的草履', y: [1554, 1, 1561, 12], k: 0, need: odaNeed, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '天還沒亮，霜把石階凍得發白。你的差事是替主君看管草履。'); await a.say('me', '（這麼冷的天，腳一踩下去，整個人都要縮起來吧。）');
      var i = await a.ask(['把草履揣進懷裡，用體溫焐著', '在門邊生一小盆炭火，把草履烘暖', '照規矩擺好，不多做事'], '主君快要出門了。');
      if (i === 0) { await a.say(NOB, '……暖的？你這傢伙，是不是坐在我的草履上！'); await a.say('me', '小人不敢！小人是揣在懷裡焐的，您看，這兒還印著鞋帶的痕子。'); await a.say(NOB, '……哈！猴子。從明天起，你管所有的草履番。'); a.aff(NOB, 15); a.merit(30); }
      else if (i === 1) { await a.say(NOB, '炭是誰准你用的？'); await a.say('me', '是小人自己撿的枯枝。灶房剩下的灰，也一併拿來保溫了。'); await a.say(NOB, '會算。去管柴薪吧，看看你能替我省多少。'); a.aff(NOB, 8); a.merit(20); a.skill('算術', 6); }
      else { await a.say('', '主君穿上草履，一句話也沒說，走了。'); await a.say('me', '（……沒被罵，也沒被記住。）'); a.merit(5); }
    } },
    { id: 'okeeve', t: '桶狹間前夜', y: [1560, 2, 1560, 4], k: 0, need: odaNeed, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '今川的兩萬大軍已經過了三河。軍議開到半夜，主君只聊天氣，什麼也沒決定。'); await a.say(INU, '這下完了吧。你說，那位到底在想什麼？'); await a.say('me', '他一直在問雨。前天問，昨天問，剛才又問。'); await a.say(INU, '……雨？');
      var i = await a.ask(['去找村子裡的老人，問清楚明天的天氣', '混進沿路的百姓，查今川本陣停在哪裡', '把馬餵飽，刀磨利，守在主君門外'], '離天亮還有兩個時辰。');
      if (i === 0) { await a.say('', '老農捏了捏泥土，看看西邊：「過午有大雨，還夾著冰雹。」'); await a.say(NOB, '你去問過了？……猴子，今天的事一個字也不准說出去。'); a.aff(NOB, 10); a.merit(40); a.abil('智力', 2); }
      else if (i === 1) { var w = a.roll(0.4 + a.ab('智力') / 200); await a.say('', w ? '你扮成送酒的百姓，親眼看見塗輿停在窪地裡。那是大將才坐得起的轎子。' : '哨兵起了疑心。你丟下酒桶拔腿就跑，只記住了大概的方向。'); await a.say(NOB, w ? '在窪地？……好。今天的頭功，不是砍下首級的人。' : '方向對就夠了。'); a.aff(NOB, w ? 14 : 6); a.merit(w ? 80 : 30); }
      else { await a.say('', '四更天，門開了。主君唱完一段幸若舞，站著吃了一碗湯泡飯，提刀就走。'); await a.say(NOB, '只有你醒著？跟上來。'); a.aff(NOB, 10); a.merit(30); a.abil('武力', 2); }
      await a.cg('sc_oke', '那天過午，天空黑得像夜裡。'); a.v().oke = i;
    } },
    { id: 'nene', t: '寧寧', y: [1561, 1, 1566, 12], k: 0, need: odaNeed, bg: 'bg_teahouse_jp', gap: 25, past: function (a) { a.wed(NENE); }, go: async function (a) {
      var v = a.v(); v.ne = v.ne || 0;
      if (!v.ne) {
        await a.say('', '淺野家的院子裡，有個姑娘踮著腳，想把曬乾的蘿蔔從竹竿上取下來。'); await a.say('me', '我來我來！……哎呀。'); await a.say('', '整根竹竿倒下來，蘿蔔掉了滿地。'); await a.say(NENE, '你是來幫忙的，還是來偷蘿蔔的？'); await a.say('me', '都不是。我是來讓您笑一個的。'); await a.say(NENE, '……噗。');
        await a.say(INU, '喂，猴子。那是寧寧，她母親放過話，不嫁給沒有姓氏的人。你死心吧。'); var i = await a.ask(['「那我就掙一個姓氏回來。」', '「先把蘿蔔醃好再說。」']); if (i === 0) a.aff(NENE, 15); else { await a.say(NENE, '你還會醃蘿蔔？'); a.aff(NENE, 20); } v.ne = 1; await a.say('', '過些日子，再來看看她吧。'); return 'wait';
      }
      if (v.ne === 1) {
        await a.say(NENE, '又是你。今天不曬蘿蔔。'); var j = await a.ask(['送她一把梳子（30 貫）', '說說自己當賣針小販時走過的地方', '什麼都不說，把院子掃了']);
        if (j === 0) { if (a.s.gold >= 30) { a.gold(-30); await a.say(NENE, '這很貴吧？……下次別買了。買了就買了，我會用的。'); a.aff(NENE, 15); } else { await a.say('me', '（摸了摸錢袋，只摸到一個洞。）'); await a.say(NENE, '把袋子給我，我替你補。'); a.aff(NENE, 18); } }
        else if (j === 1) { await a.say('me', '一根針換一碗粥，走一天就有一天的飯。我在橋底下睡過，也在大名家的屋簷下躲過雨。'); await a.say(NENE, '你說這些的時候，怎麼都在笑？'); await a.say('me', '因為現在有人聽啊。'); a.aff(NENE, 20); }
        else { await a.say(NENE, '……你掃得比家裡的下人還乾淨。'); await a.say('me', '我本來就是下人嘛。'); await a.say(NENE, '不要這樣說自己。'); a.aff(NENE, 18); } v.ne = 2; return 'wait';
      }
      await a.say(MATSU, '寧寧家裡還是不肯點頭呢。我家那位說，他願意替你們做媒。'); await a.say(INU, '別看我。是她逼我來的。'); await a.say(NENE, '我不要很大的婚禮。我只要你答應我一件事。'); await a.say(NENE, '以後不管走到多高的地方，回家都要把今天的事，好好地說給我聽。');
      var k = await a.ask(['「我答應你。一輩子都說給你聽。」', '「我現在還給不起你什麼。再等等我。」']); if (k === 1) { await a.say(NENE, '……笨蛋。我又不是在問你有什麼。'); await a.say('', '她轉過身去，沒有再等你回答。'); a.aff(NENE, -10); return; }
      await a.cg('sc_wed', '屋裡鋪的是竹簀和薄席，酒是借來的。那天晚上，你們笑得連隔壁都來敲牆。'); a.wed(NENE); a.aff(INU, 15);
    } },
    { id: 'hachi', t: '木曾川的頭目', y: [1563, 1, 1567, 6], k: 1, need: rk(2, '足輕組頭'), dead: gone(HACHI), bg: 'bg_port_jp', hint: '去見川筋眾的頭目蜂須賀小六。', gap: 12, past: function (a) { a.join(HACHI, 90); }, go: async function (a) {
      await a.say('', '木曾川邊，幾十條漢子正在卸木材。帶頭的人抱著長槍，坐在貨堆上看你。'); await a.say(HACHI, '織田家的？上次來的那位穿得比你體面，被我扔進河裡了。'); await a.say('me', '那我先脫鞋。這雙是借的。');
      var i = await a.ask(['坐下來喝酒，從少年時在橋上相遇說起', '攤開美濃的地圖，直接談條件', '「不服氣的話，打一場！」'], '要怎麼說動他？'), w;
      if (i === 0) { w = a.roll(0.35 + a.ab('魅力') / 160); await a.say(HACHI, w ? '……橋上睡覺，還敢罵我踩到你腳的那個小鬼，是你？！' : '酒不錯。事情，下次再說。'); }
      else if (i === 1) { w = a.roll(0.35 + a.ab('智力') / 220 + a.sk('交涉') / 300); await a.say('me', '替織田做事，你們走川道不用再繳關錢。美濃到手，這條河就是你的。'); await a.say(HACHI, w ? '你說話不像武士，像個做買賣的。……我喜歡做買賣的。' : '好聽話誰都會講。回去叫你主君自己來。'); }
      else { w = await a.fight({ n: 1, lv: 1, name: '川筋的漢子' }); await a.say(HACHI, w ? '哈哈！好小子，瘦歸瘦，骨頭是硬的！' : '別躺在那裡，會著涼。傷好了再來。'); }
      if (!w) return 'wait'; await a.say(HACHI, '我不替織田賣命。我替你。這兩件事不一樣，你記著。'); a.join(HACHI, 90); a.merit(50);
    } },
    { id: 'suno', t: '一夜之城', y: [1565, 6, 1567, 7], k: 1, after: ['hachi'], need: rk(2, '足輕組頭'), bg: 'bg_council_jp', hint: '在墨俁築城。', gap: 20, go: async function (a) {
      var v = a.v(); await a.say(NOB, '墨俁。佐久間去過，燒了。權六也去過，也燒了。那塊爛泥地，誰能替我把城立起來？'); await a.say(KATSU, '敵人就在眼前，木頭還沒豎起來就被射成刺蝟。那裡根本不能築城！'); await a.say('me', '小人去。七天。'); await a.say(KATSU, '……瘋了嗎，猴子？');
      var i = await a.ask(['在上游先把木材裁好，編成木筏順流放下來', '夜裡點起假篝火引開敵軍，趁黑立柵', '召集三千人，正面頂著箭雨蓋'], '怎麼蓋這座城？'), w = a.roll([0.55 + a.ab('智力') / 250, 0.45 + a.ab('智力') / 220, 0.3 + a.ab('統御') / 200][i] + (v.sunoN || 0) * 0.15);
      await a.say(HACHI, ['兄弟們，放筏！碰到岸就釘，釘好就立！', '東邊的火點著了。齋藤的人全往那邊跑！', '頂住！一根一根地立！'][i]); await a.say('', '雨打在河面上。對岸的齋藤軍終於發現了，喊殺聲越來越近。');
      if (w) w = await a.fight({ n: v.sunoN ? 2 : 3, lv: 2, name: '齋藤的兵', mates: [HACHI], ally: '川筋的漢子' });
      if (!w) { v.sunoN = (v.sunoN || 0) + 1; await a.say('', '柵欄在火光裡一片片倒下。你從泥裡爬起來，數了數，人還在。'); await a.say(HACHI, '下次把木頭再裁短一尺。……怎麼，不會是想就這樣算了吧？'); return 'wait'; }
      await a.cg('sc_suno', '天亮時，霧散了。原本什麼都沒有的河口，立著一座城。'); await a.say(NOB, '……猴子。你真的把它蓋出來了。'); await a.say(KATSU, '哼。……木頭還沒乾透，小心漏雨。'); a.aff(NOB, 20); a.merit(260); a.fame(8); a.rank(3);
    } },
    { id: 'hanbei', t: '三顧栗原山', y: [1564, 6, 1570, 12], k: 1, need: rk(2, '足輕組頭'), dead: gone(HAN), bg: 'bg_academy_jp', hint: '到栗原山尋訪竹中半兵衛，要去三次。', gap: 15, past: function (a) { a.join(HAN, 90); }, go: async function (a) {
      var v = a.v(), n = v.han = (v.han || 0) + 1;
      if (n === 1) { await a.say('', '山裡的草庵只有書和咳嗽聲。十六個人就奪下稻葉山城的軍師，正在餵貓。'); await a.say(HAN, '織田家的使者？請回吧。我對當天下人的刀沒有興趣。'); await a.say('me', '那對天下人的飯有沒有興趣？我帶了年糕。'); await a.say(HAN, '……放著吧，貓會吃。'); a.aff(HAN, 10); return 'wait'; }
      if (n === 2) {
        await a.cg('sc_hanbei', '下雪了。草庵的門關著，裡面有燈。'); var i = await a.ask(['在門外站到雪停', '把帶來的藥材放下，悄悄離開', '敲門，說主君的命令不能違抗']);
        if (i === 0) { await a.say('', '兩個時辰後，門開了一條縫。'); await a.say(HAN, '您這樣站著，會害我睡不著的。'); a.aff(HAN, 20); } else if (i === 1) { await a.say('', '走到山腰，你回頭看，窗邊有個人影朝這裡低了低頭。'); a.aff(HAN, 25); } else { await a.say(HAN, '那就更不能開了。'); a.aff(HAN, -5); v.hanBad = 1; } return 'wait';
      }
      await a.say(HAN, '第' + ('三四五六七八九'[n - 3] || '不知道幾') + '次了。我想問您一件事。您想要的天下，是什麼樣子？');
      var j = await a.ask(['「讓種田的孩子也能吃飽，晚上敢開著門睡覺。」', '「我不知道。所以才需要先生。」', '「由織田來統一的天下。」']); if (j === 2 || v.hanBad && j !== 1 && n < 4) { await a.say(HAN, '那是信長公的答案，不是您的。……下次，請帶著自己的答案來。'); return 'wait'; }
      await a.say(HAN, '……我的身體大概撐不了太久。剩下的這些日子，就借給您吧。'); await a.say(HAN, '先說好，我侍奉的不是織田。是您。'); a.join(HAN, 95); a.abil('智力', 3); a.merit(60);
    } },
    { id: 'hyotan', t: '千成瓢簞', y: [1567, 6, 1568, 8], k: 1, need: rk(2, '足輕組頭'), bg: 'bg_dojo_jp', hint: '稻葉山城的後山有路。', go: async function (a) {
      await a.say('', '稻葉山城立在懸崖上，正面攻了三天，一步也上不去。'); await a.say('', '有個獵戶告訴你，後山有條只有鹿走的小路。'); var i = await a.ask(['帶六個人摸上去，從裡面打開城門', '把小路報告主君，由主力去走'], '');
      if (i === 1) { await a.say(NOB, '你把功勞讓出來？……不。你是怕失敗。'); a.merit(60); a.aff(NOB, 4); return; }
      await a.say('', '七個人，七個葫蘆。喝完水的葫蘆，就綁在槍尖上當信號。'); var w = await a.fight({ n: 3, lv: 1, name: '城兵', ally: '川筋的漢子', scene: 'castle' });
      if (w) { await a.cg('sc_inaba', '瓢簞在城頭晃了三下。山下的織田軍，像潮水一樣湧上來。'); await a.say(NOB, '那個葫蘆，以後就當你的馬印吧。'); a.merit(200); a.aff(NOB, 15); a.fame(8); a.rank(3); a.v().hyotan = 1; }
      else { await a.say('', '你們被逼回懸崖邊，但城裡已經亂了。正門就在那時候破了。'); a.merit(90); a.aff(NOB, 6); }
    } },
    { id: 'kyo', t: '京都的規矩', y: [1568, 10, 1570, 3], k: 8, need: rk(3, '足輕大將'), bg: 'bg_teahouse_jp', hint: '主君命你和明智光秀一起管理京都。', go: async function (a) {
      await a.say('', '公家們用扇子遮著嘴，打量你的手。那是一雙拿過鋤頭的手。'); await a.say(AKE, '木下閣下，這種場合，茶碗要先轉兩圈。'); await a.say('me', '轉兩圈會比較好喝嗎？'); await a.say(AKE, '……不會。但不轉，他們就不會聽您說話。');
      var i = await a.ask(['拜託光秀，從頭教自己禮法', '故意用鄉下話講笑話，讓滿座都笑出來', '不理公家，先把街上的盜賊抓乾淨']);
      if (i === 0) { await a.say(AKE, '您不覺得丟臉嗎？'); await a.say('me', '不懂裝懂才丟臉啊。'); await a.say(AKE, '……我開始明白，主公為什麼喜歡您了。'); a.skill('禮法', 12); a.aff(AKE, 20); } else if (i === 1) { await a.say('', '有人皺眉，更多的人笑彎了腰。第二天，三封請帖送到你門口。'); a.abil('魅力', 3); a.fame(5); } else { var w = await a.fight({ n: 3, lv: 2, name: '盜賊', mates: [AKE] }); await a.say('', w ? '那年冬天，京都的店家第一次敢開門到天黑。' : '盜賊散了，過幾天又回來。但百姓記住了你臉上的傷。'); a.fame(w ? 8 : 3); } a.merit(80);
    } },
    { id: 'kanegasaki', t: '金崎的殿軍', y: [1570, 4, 1571, 6], k: null, need: rk(3, '足輕大將'), bg: 'bg_tavern_jp', go: async function (a) {
      await a.cg('sc_kane', '攻入越前的織田軍，忽然收到一袋兩頭都綁緊的紅豆。淺井倒戈了。前後都是敵人。'); await a.say(NOB, '撤。……誰留下來擋？'); await a.say('', '沒有人說話。留下來的人，不會回來。');
      var i = await a.ask(['「我來。這種跑腿的事，我最在行。」', '低下頭，等別人開口']); if (i === 1) { await a.say(AKE, '那麼，由在下來。'); await a.say('', '回京的路上，你一次也沒有回頭。你知道有人看見了。'); a.fame(-3); return; }
      await a.say(NOB, '……猴子。活著回來。這是命令。'); await a.say(IEY, '德川也留一隊下來。怎麼能讓您一個人威風。'); var w = await a.fight({ n: 4, lv: 3, name: '朝倉的追兵', mates: [IEY, HACHI] });
      await a.say('', w ? '你們且戰且走，把追兵拖進山谷，天亮時才看見京都的屋頂。' : '隊伍打散了。你一個人在山裡走了兩天，渾身是泥地站在城門口。'); await a.say(NOB, '……這麼慢。'); await a.say('', '主君把自己的羽織脫下來，丟在你頭上。'); a.merit(w ? 320 : 180); a.aff(NOB, 20); a.aff(IEY, 12); a.fame(w ? 12 : 6); a.rank(4); a.v().kane = 1;
    } },
    { id: 'nagahama', t: '湖邊的城', y: [1573, 10, 1577, 9], k: null, need: function (s) { return rk(4, '侍大將')(s) || (((s.flags.chr || {}).d || {}).odani === 'n' && s.year < 1574 ? '等近江的局勢安定。' : ''); }, bg: 'bg_council_jp', go: async function (a) {
      await a.say(NOB, '淺井的舊地給你。從今天起，你是一城之主。'); await a.say('me', '……主公，小人是不是應該先捏一下自己的臉？'); await a.say(NOB, '我替你捏。'); await a.say('', '湖水就在城牆下面。你給它取了新名字，叫長濱。'); await a.say(NENE, '這裡以前是別人的家。你會好好待他們嗎？');
      var i = await a.ask(['免除城下三年的年貢', '開放市集，誰都可以來做生意', '先把城牆和船塢蓋好']); if (!a.castle(11)) a.gold(500); a.rank(5); a.merit(100);
      if (i === 0) { await a.say('', '附近的農民連夜搬進城下，熱鬧得像過年。'); a.fame(8); a.gold(-100); } else if (i === 1) { await a.say('', '第一天只來了三個攤子。第三十天，路上擠得走不動。'); a.gold(300); a.skill('算術', 6); } else { await a.say('', '船塢的槌聲從早響到晚。湖上的商船，開始向你的旗子打招呼。'); a.skill('兵法', 6); a.merit(60); }
      await a.say('me', '丹羽大人的「羽」，柴田大人的「柴」。……好，以後我就叫羽柴。'); await a.say(KATSU, '誰准你拿我的字！'); a.join(NAGA, 100); if (a.s.hero.name !== '羽柴秀吉') { a.s.hero.name = a.s.playerName = '羽柴秀吉'; V7Era.sync(a.s); a.got.push('改名羽柴秀吉'); }
    } },
    { id: 'tea3', t: '三碗茶', y: [1574, 1, 1580, 12], k: 11, after: ['nagahama'], dead: gone(MITSU), bg: 'bg_teahouse_jp', past: function (a) { a.join(MITSU, 95); }, go: async function (a) {
      await a.say('', '鷹狩回來，你渴得喉嚨冒煙，走進路邊的寺院討茶。'); await a.say('', '小和尚端來一大碗溫茶。你一口氣喝光，又要了一碗。第二碗小一點，也熱一點。第三碗，只有小小一杯，燙得剛剛好。'); await a.say('me', '……小傢伙，你是故意的？'); await a.say(MITSU, '口渴的人要的是水。不渴了，才喝得出是茶。');
      var i = await a.ask(['「跟我走吧。我的家裡，正缺一個會這樣想的人。」', '「好茶。」放下茶錢，道謝離開']); if (i === 1) { await a.say(MITSU, '……請慢走。'); a.gold(-5); return; } await a.say(MITSU, '先說好，我說話不太好聽。'); await a.say('me', '那正好，好聽話我自己會講。'); a.join(MITSU, 95);
    } },
    { id: 'kanbei', t: '播磨的客人', y: [1577, 6, 1580, 12], k: 34, need: rk(4, '侍大將'), dead: gone(KAN), bg: 'bg_council_jp', hint: '小寺家的家臣官兵衛想見你。', past: function (a) { a.join(KAN, 95); }, go: async function (a) {
      await a.say(KAN, '與其讓毛利來選播磨，不如由播磨來選主人。我選了織田。更準確地說，我選了您。'); await a.say('me', '你見過我幾次？'); await a.say(KAN, '一次也沒有。但您燒過的城少，談下來的城多。這種帳，我會算。');
      if (a.s.flags.ret && has(a.s, HAN)) { await a.say(HAN, '（輕聲）留下他。以後我不在了，您身邊要有一個敢把難聽話說完的人。'); }
      var i = await a.ask(['把自己的城讓給他當客房，促膝談到天亮', '交給他一支兵，讓他先立功', '「你太聰明了，我會怕。」']); await a.say(KAN, ['……從來沒有人這樣待過我。', '三天。請給我三天，西邊的兩座城會自己開門。', '那您最好把我放在看得見的地方。'][i]); a.join(KAN, [95, 85, 70][i]); a.merit([60, 140, 60][i]); if (i === 2) a.abil('智力', 2);
    } },
    { id: 'takamatsu', t: '水中之城', y: [1582, 3, 1582, 5], k: null, need: rk(4, '侍大將'), bg: 'bg_port_jp', go: async function (a) {
      await a.say('', '備中高松城四面都是沼澤，馬走不進去，人走不出來。'); await a.say(KAN, '既然怕水，就給他們更多的水。'); var i = await a.ask(['築一里長的堤，把河水引進來', '派人勸降，保證城兵的性命', '等天晴，填平沼澤強攻']);
      if (i === 0) { await a.say('', '十二天，一俵土換一百文。堤築好的那天，大雨下了起來。城變成了湖心的一座島。'); a.gold(-Math.min(200, a.s.gold)); a.merit(260); a.fame(10); a.v().mizu = 1; } else if (i === 1) { await a.say(SHIMI, '城兵可以走，城主不能走。這點道理，您應該懂。'); a.merit(140); a.fame(5); a.aff(SHIMI, 15); } else { var w = await a.fight({ n: 4, lv: 3, name: '高松的城兵', mates: [KAN, HACHI], scene: 'castle' }); a.merit(w ? 200 : 60); await a.say('', w ? '泥水裡豎起了你的瓢簞。' : '沼澤吞掉了雲梯。這座城，急不來。'); }
      await a.say('', '毛利的援軍到了對岸，誰也不敢先動。你寫信給主君，請他親自來收下這份功勞。');
    } },
    { id: 'ogaeshi', t: '一日二十里', y: [1582, 6, 1582, 12], k: null, need: function (s) { return hon(s) === 'h' ? '' : hon(s) ? '主君平安無事。' : '六月的京都，有不好的預感。'; }, dead: function (s) { var d = hon(s); return d === 'x' || d === 'n'; }, bg: 'bg_tavern_jp', go: async function (a) {
      await a.say('', '半夜，一個走錯營地的信使被帶到你面前。密信只有短短一行。'); await a.say('me', '……本能寺？……主公他？……'); await a.say('', '你不知道自己哭了多久。帳外，雨還在下。'); await a.say(KAN, '……大人。請節哀。'); await a.say(KAN, '您的運氣，開了。');
      var i = await a.ask(['擦乾眼淚。「議和，今晚就議和。全軍往回跑！」', '「住口！」先為主君守靈三日', '把消息告訴毛利，請他們一起討伐叛賊']);
      if (i === 0) { await a.cg('sc_march', '丟掉盔甲，丟掉鍋子，每跑五里就有人在路邊舉著飯糰。兩百里路，你們跑了七天。'); a.v().rush = 1; a.fame(6); } else if (i === 1) { await a.say('', '三天後，你才下令拔營。沿路的城主，有一半已經收到了光秀的信。'); a.v().rush = 0; a.abil('魅力', 2); } else { await a.say('', '對岸沉默了一整夜。天亮時，毛利的軍旗往後退了一里，還留下幾十面旗子，借給你壯聲勢。'); a.v().rush = 1; a.skill('交涉', 10); }
      await a.cg('sc_yama', '天王山下，桔梗的旗在雨裡低垂。'); await a.say(AKE, '……來得真快啊，羽柴閣下。當年教您轉茶碗的時候，可沒想過今天。'); var w = await a.fight({ n: a.v().rush ? 4 : 5, lv: 4, name: '明智的兵', mates: [KAN, NAGA, 'sg_028'] });
      if (w) { await a.say(AKE, '順逆本無二門……後面的，就拜託您了。'); (a.s.flags.dead = a.s.flags.dead || {})[AKE] = 1; V7Kuni.syncDead(a.s); a.merit(500); a.fame(20); a.rank(6); a.v().yama = 1; } else { await a.say('', '戰線幾度崩潰，最後是友軍從河邊繞了過去。明智軍敗走，但功勞簿上，你的名字不在第一行。'); a.merit(200); a.fame(6); a.rank(5); }
    } },
    { id: 'kiyosu', t: '清洲會議', y: [1582, 7, 1583, 3], k: null, after: ['ogaeshi'], need: function (s) { return oda(s) ? '' : '要在織田家中。'; }, bg: 'bg_council_jp', go: async function (a) {
      await a.say(KATSU, '織田家的繼承人，當然是已經成年的公子。這還用談嗎？'); await a.say('', '紙門拉開。你抱著一個三歲的孩子，坐上了最高的位子。孩子抓著你的鬍子不放。'); await a.say('me', '嫡孫在此。諸位，為何不低頭？'); await a.say(NIWA, '……筋目上，確實是這位。'); await a.say(KATSU, '猴子！！');
      var i = await a.ask(['寸步不讓，由自己輔佐幼主', '把長濱讓給柴田，換他點頭', '「織田的家督，我一個家臣不該插嘴。」']);
      if (i === 0) { a.aff(KATSU, -40); a.fame(10); a.abil('統御', 2); await a.say(KATSU, '等雪融了，我們戰場上見。'); } else if (i === 1) { a.aff(KATSU, -10); a.aff(NIWA, 15); a.fame(6); await a.say(KATSU, '……哼。你以為這樣就能買下我的眼睛嗎。'); } else { a.aff(KATSU, 15); a.fame(-5); await a.say(KAN, '……大人。您剛才，把天下推出門外了。'); await a.say('me', '那就讓它再自己走回來。'); }
      a.v().kiyosu = i; await a.say('', '北國的雪很深。所有人都知道，春天來的時候會發生什麼。');
    } },
    { id: 'osaka', t: '大坂築城', y: [1583, 6, 1586, 12], k: null, need: function (s) { return V7Kuni.myFac(s) === -1 && Object.keys(s.flags.conq || {}).length >= 3 ? '' : '要獨立，並領有三國以上。'; }, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '石山的焦土上，你讓人立起一根很高很高的柱子。'); await a.say(NAGA, '兄長，這城蓋下去，要花的錢可以再打三場仗。'); await a.say('me', '那就少打三場。城蓋得夠大，就有人連仗都不想打了。');
      var i = await a.ask(['黃金的茶室，讓天下人開開眼界（600 貫）', '寬闊的護城河和五層天守（600 貫）', '先蓋城下町，讓堺的商人搬過來（300 貫）']), g = [600, 600, 300][i]; if (a.s.gold < g) { await a.say(NAGA, '……金庫只剩這些了。先蓋一半吧。'); g = a.s.gold; } a.gold(-g);
      if (i === 0) { await a.cg('sc_gold', '牆是金的，天花板是金的，連茶釜也是金的。榻榻米的邊，用的是猩紅的布。'); if (alive(a.s, RIKYU)) await a.say(RIKYU, '……很亮。'); await a.say('me', '你不喜歡？'); a.fame(12); a.skill('茶道', 8); } else if (i === 1) { a.fame(8); a.abil('統御', 3); await a.cg('sc_tenshu', '有大名站在城下看了一整天，回去就寫了降書。'); } else { a.fame(6); a.abil('政治', 3); await a.say('', '從此，天下的米和錢都往這裡流。'); }
    } },
    { id: 'kampaku', t: '關白', y: [1585, 1, 1592, 12], k: null, after: ['osaka'], need: function (s) { return V7Kuni.myFac(s) === -1 && Object.keys(s.flags.conq || {}).length >= 8 ? '' : '要領有八國以上。'; }, bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '五攝家之外的人，從來沒有當過關白。更不用說，是一個連父親姓什麼都說不清楚的人。'); await a.say('me', '那就請朝廷，賜我一個新的姓。'); await a.say(NENE, '今天的事，也要好好說給我聽喔。'); var i = await a.ask(['「今天啊，我把草履換成了冠。」', '「今天，我想起了那竿蘿蔔。」']); await a.say(NENE, i ? '……我也常常想起來。' : '那草履還在嗎？在的話，留著吧。');
      a.s.hero.name = a.s.playerName = '豐臣秀吉'; V7Era.sync(a.s); a.got.push('賜姓豐臣'); a.fame(20); a.aff(NENE, 10); G().addFeat({ id: 'sg_kampaku', name: '從草履到冠冕', path: '一生', summary: '尾張中村的農家子弟，做了豐臣關白。' });
    } },
    { id: 'daigo', t: '醍醐的花', y: [1598, 3, 1599, 4], k: null, bg: 'bg_shrine_jp', go: async function (a) {
      await a.cg('sc_hana', '七百株櫻花，全是你叫人從各地移來的。你走得很慢，寧寧扶著你的手。'); await a.say(NENE, '累了嗎？'); await a.say('me', '不累。……就是在想，等這些花再開一次，還看不看得到。'); var i = await a.ask(['把年幼的孩子託付給諸位大名', '「以後的事，就交給以後的人吧。」']);
      if (i === 0) { await a.say(IEY, '請您放心。'); await a.say('', '他的手很穩。穩得讓人有點害怕。'); a.fame(5); a.aff(IEY, 10); } else { await a.say(NENE, '你年輕的時候可不會說這種話。'); await a.say('me', '年輕的時候，我以為天下是一座城。'); a.abil('魅力', 3); }
      await a.say('', '露水落下，露水消散。大坂的事，像夢中之夢。'); G().addFeat({ id: 'sg_daigo', name: '夢中之夢', path: '一生', summary: '從一雙草履開始的人生，在滿山的櫻花裡想起了回家的路。' });
    } }
  ]);
  function G() { return V7Axis._dbg.G; }
})();
