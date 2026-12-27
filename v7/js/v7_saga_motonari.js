/* v8.04 元就的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。井上黨、借船一日、嚴島、三支箭、百萬一心等逸話照用。 */
(function () {
  'use strict';
  var TAKA = 'sg_071', TERU = 'sg_072', KAGE = 'sg_073', HARU = 'sg_074', SUE = 'sg_229', TAKE = 'sg_110', KURU = 'sg_272', KUCHI = 'sg_434', KATSURA = 'sg_439', FUKU = 'sg_231', KODAMA = 'sg_436', KUMA = 'sg_232', SHIKA = 'sg_078', INOUE = '井上元兼', SOUTAN = '曲直瀨道三';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }
  function chrd(s, k) { return ((s.flags.chr || {}).d || {})[k]; }
  function lead(s) { return V7Kuni.myFac(s) === -1 ? '' : '要是毛利家的當主。'; }

  V7Saga.add('sg_070', [
    { id: 'n_yome', t: '兩個兒子', y: [1549, 1, 1550, 6], k: 38, need: lead, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '兩封信放在桌上。一封來自吉川家，一封來自小早川家。兩家都要你的兒子去當繼承人。'); await a.say(HARU, '吉川家的人會打仗。我去。'); await a.say(KAGE, '……父親，兩家原本的當主呢？'); await a.say('me', '你問到了不該問的地方。所以，你適合去。'); await a.say(TAKA, '那我呢？'); await a.say('me', '你留下來。最難的，是留下來的那一個。');
      var i = await a.ask(['「姓可以換，毛利兩個字，不准忘。」', '「想家的時候，就寫信。我很會回信。」', '去亡妻的墓前，先問過她']); await a.say(i === 2 ? '' : i === 1 ? TAKA : KAGE, ['是。（元春已經走出去牽馬了）', '父親的信……上次那封，我讀了兩個時辰。', '妙玖的墓前，三個兒子排成一排。你說了很久。她一向很會聽。'][i]); [TAKA, HARU, KAGE].forEach(function (x) { a.aff(x, 25); }); a.abil('外交', 5); a.fame(5); a.v().ryo = 1; a.feat(['sg_n_yome', '兩條河', '把兩個兒子送進吉川與小早川，毛利家從此有了左右手。']);
    } },
    { id: 'n_inoue', t: '忍了四十年', y: [1550, 7, 1551, 6], k: 38, need: lead, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '你十歲那年，井上家的人搶走了你的城。這些年，他們評定不來，錢糧不交，在走廊上從來不讓路。'); await a.say(INOUE, '（盤腿坐著，沒有行禮）老殿下，今天又要講什麼？我午後還要去釣魚。'); await a.say(FUKU, '（低聲）殿下。大內家那邊，已經答應不過問了。'); var i = await a.ask(['點點頭。今天，一次了結', '只拿元兼一個人，其他人饒了', '「釣到魚，分我一條。」再忍一年']);
      if (i === 2) { await a.say('', '井上元兼笑著走了。福原貞俊看著你的手，扶手上，多了五個指甲印。'); await a.say(FUKU, '……殿下，屬下做不到您這樣。'); a.abil('智力', 5); a.aff(FUKU, 15); return; } var w = await a.fight({ n: i ? 3 : 5, lv: 3, name: '井上黨', mates: mates(a.s, [KATSURA, KODAMA]), scene: 'dojo' }); await a.say('', i ? '元兼倒下了，其餘的人跪了一地，額頭貼著地板，不敢抬起來。' : '一天之內，三十幾個人。你寫了一張很長的罪狀，寫到半夜，手還在抖。');
      await a.say(TAKA, '父親，不舒服嗎？'); await a.say('me', '……四十年。我以為，會更高興一點。'); a.abil('統御', w ? 8 : 5); a.fame(w ? 8 : 4); if (i) a.abil('魅力', 4); a.feat(['sg_n_inoue', '忍了四十年', '清掉了家中的井上黨，家臣二百多人重新立誓。']);
    } },
    { id: 'n_hyakuman', t: '百萬一心', y: [1551, 7, 1553, 12], k: 38, need: lead, bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '郡山城要擴建，石牆塌了三次。工頭說，照老規矩，要埋一個活人在下面。'); await a.say('巡禮的女孩', '（被綁著，沒有哭）……我沒有家。所以，我可以。'); var i = await a.ask(['解開繩子，寫四個字刻在石頭上埋下去', '「那先埋我。我最老。」', '「塌三次，是地基的錯。重挖。」']);
      await a.say(i === 1 ? '工頭' : '', ['百萬一心。拆開來念，就是「一日、一力、一心」。石頭埋下去以後，牆再也沒有塌過。', '（撲通跪下）不敢！小的重挖！馬上重挖！', '挖深了六尺，下面是一條暗流。改了位置，牆就站住了。工頭紅著臉，三天沒有說話。'][i]); await a.say('巡禮的女孩', '……那我，要去哪裡？'); await a.say('me', '廚房缺人。先吃飯。'); a.abil('政治', 6); a.abil('魅力', 6); a.fame(6); a.feat(['sg_n_hyaku', '百萬一心', '不埋人，埋了一塊石頭。']);
    } },
    { id: 'n_sue', t: '第一把火', y: [1554, 5, 1555, 3], k: 38, need: lead, dead: gone(SUE), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '陶隆房殺了大內的主君，立了一個新的。現在，他派使者來，叫毛利家出兵。'); await a.say(TAKA, '父親，不能去。去了就回不來。而且，他殺了自己的主君。這種人，跟他走到最後是什麼下場？'); await a.say('me', '……他有三萬人。我們，三千。'); await a.say(TAKA, '那就趁他還沒有把三萬人，都叫起來。'); var i = await a.ask(['「你長大了。照你說的。」', '先扣下使者，再一天拿下四座城', '「讓我算一算。」算了一整夜']); await a.say('', ['隆元愣住了。這是你第一次，照他的話做。', '使者還在喝茶，廣島灣邊的四座城，已經換了旗子。', '天亮的時候，算盤上的珠子都磨亮了。答案和隆元說的一樣。'][i]); var w = await a.fight({ n: 5, lv: 3, name: '陶軍先鋒', mates: mates(a.s, [HARU, KAGE]) });
      await a.say('', w ? '折敷畑山上，三個兒子從三個方向衝下來。敵將到最後，都不知道該看哪一邊。' : '打得很苦，總算把先鋒擋住了。敵人知道了一件事：這個老頭，真的敢打。'); a.aff(TAKA, 30); a.fame(w ? 10 : 5); a.abil('統御', 5); a.v().sue = 1;
    } },
    { id: 'n_uso', t: '三個謊', y: [1555, 2, 1555, 8], k: 38, need: lead, after: ['n_sue'], dead: gone(SUE), gap: 5, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say(KODAMA, '陶家最會打仗的，是江良房榮。有他在，我們贏不了。'); await a.say('me', '所以，讓他的主君去殺他。'); await a.say('', '第一個謊：到處有人說，江良拿了毛利的錢。第二個謊：你逢人就嘆氣，說在嚴島蓋城，是一輩子最大的失算。'); await a.say(KATSURA, '第三個，我來吧。我寫信給陶家，說只要他渡海，我就在背後反您。'); await a.say('me', '……他要你發毒誓呢？'); await a.say(KATSURA, '寫七張。神佛要罰，罰我一個老頭子，剛好。'); var i = await a.ask(['「神佛那邊，我陪你去道歉。」', '「信寫短一點，謊話越短越像真的。」', '「……再加一句，說我老糊塗了。」']);
      await a.say(KATSURA, ['（笑）那我就不怕了。', '是您的信太長，殿下。', '這句，不用裝就很像了。'][i]); var ok = a.roll(0.5 + a.ab('智力') / 250); await a.say('', ok ? '一個月後，江良房榮在岩國被自己人殺了。再過幾個月，陶軍的船，開向了嚴島。' : '江良還活著。可是陶軍的船，還是開向了嚴島。三個謊，中了兩個。'); a.abil('智力', 7); a.aff(KATSURA, 25); a.v().uso = ok ? 2 : 1;
    } },
    { id: 'n_fune', t: '借一天', y: [1555, 8, 1555, 10], k: 40, need: lead, after: ['n_uso'], dead: gone(TAKE), gap: 5, bg: 'bg_port_jp', hint: '村上家的船停在伊予的海上。', go: async function (a) {
      await a.say(KAGE, '父親，我們的船，不夠。村上水軍有三百艘。陶家也派人去借了。'); await a.say(TAKE, '（坐在船頭剝橘子）兩邊都要借船，兩邊都說會贏。老爺爺，你憑什麼？'); var i = await a.ask(['「借一天就好。打完，你就把船開回去。」', '「輸了，船錢算你的。贏了，海算你的。」', '「我的橘子，比他的甜。」']);
      await a.say(TAKE, ['一天？（停下手）……陶家的人說要借三個月。說一天的人，是真的打算贏。', '哈！這個價錢，我喜歡。', '（咬了一口）……還真的。喂！開船！'][i]); if (alive(a.s, KURU)) await a.say(KURU, '三百艘，都出來了。他們沒說要去哪一邊。岸上的人，看著船過來，腿都軟了。'); await a.say(KAGE, '……是我們這邊的！'); a.aff(TAKE, 35); a.abil('外交', 7); a.fame(5); a.v().fune = 1;
    } },
    { id: 'n_itsuku', t: '嚴島', y: [1555, 9, 1556, 6], k: 38, need: lead, after: ['n_sue'], dead: function (s) { return !alive(s, SUE) || chrd(s, 'itsuku') === 'x'; }, gap: 5, bg: 'bg_port_jp', go: async function (a) {
      a.hold('itsuku'); await a.cg('life_motonari_itsuku', '夜裡起了大風，浪打得比人高。船夫們都在搖頭。'); await a.say(HARU, '父親，今天不行。等風停吧。'); await a.say('me', '敵人也這樣想。'); var i = await a.ask(['「這是天神給的風。開船！」', '「每艘船，只點一盞燈。跟著我的燈。」', '「船到了就全部開回去。不留。」']); await a.cg('chr_itsuku', ['暴風雨裡，船隊從沒有人看守的那一面靠岸。', '海上一片漆黑，只有一盞燈在前面，忽高忽低。後面的人，什麼都不想，就跟著它。', '船都走了。士兵們回頭看看海，再看看山，把刀拔了出來。'][i]); await a.say('', '天亮了。兩萬人擠在一座小島上，連轉身的地方都沒有。');
      var w = await a.fight({ n: a.v().uso === 2 ? 5 : 6, lv: a.v().fune ? 3 : 4, name: '陶軍', mates: mates(a.s, [HARU, KAGE, KUMA]) }); if (w) { await a.say(SUE, '船……我的船呢？'); await a.say('', '沒有船了。他坐在沙灘上，寫了一首辭世的詩。'); a.dead(SUE); a.chron('itsuku', false); a.take([39]); await a.say('me', '把島上的血都洗乾淨。土，也換新的。這裡是神的地方，我們借用了一天。'); a.fame(20); a.abil('智力', 5); a.feat(['sg_n_itsuku', '嚴島', '三千人，一個風雨夜，贏了兩萬人。']); }
      else { a.chron('itsuku', true); await a.say(KAGE, '父親！這邊！村上的船，還在！'); await a.say('', '他們說好只借一天的。那一天，還沒有過完。'); a.fame(-3); a.aff(KAGE, 20); }
    } },
    { id: 'n_ya', t: '很長的一封信', y: [1557, 4, 1558, 12], k: 38, need: lead, dead: function (s) { return !alive(s, TAKA); }, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '隆元說太累，想辭掉當主。元春和隆景，也很久沒有來商量事情了。你鋪開紙，寫了十四條。'); await a.say(KAGE, '（攤開信，信一直滾到走廊上）……父親，這個要讀幾天？'); await a.say(HARU, '第三條和第七條，寫的是一樣的。'); await a.say('me', '因為你們只看了第一條，就會忘記。'); var i = await a.ask(['拿出三支箭，叫他們折', '「寫這麼長，是因為你們的母親不在了。」', '「不讀也可以。那三個人一起，跟我吃飯。」']);
      await a.cg('life_motonari_arrows', ['一支，斷了。三支綁在一起。元春漲紅了臉，臉越來越紅，「啪」。……斷了。四個人，都沒有說話。「……要更多支。」隆景說。你笑到流眼淚。', '沒有人再說話。隆元把信，一點一點捲好，收進了懷裡。', '四雙筷子。元春吃了五碗，隆景把魚刺挑出來，放到大哥碗裡。你忘了本來要講什麼。'][i]); await a.say(TAKA, '……我知道了。我繼續當。有他們兩個，我就當得下去。'); [TAKA, HARU, KAGE].forEach(function (x) { a.aff(x, 30); }); a.abil('魅力', 8); a.fame(6); a.v().ya = 1; a.feat(['sg_n_ya', '三支箭', '寫給三個兒子的信，後來一直被珍藏著。']);
    } },
    { id: 'n_gin', t: '銀山', y: [1558, 6, 1562, 12], k: 37, need: lead, bg: 'bg_merchant_jp', hint: '石見的銀山，就在出雲的邊上。', go: async function (a) {
      await a.say('', '石見的山裡，有銀。大內搶過，尼子搶過，你也搶過。每次搶到手，沒幾年又丟了。'); await a.say(KUCHI, '守山的本城常光，很能打。硬攻，恐怕要死很多人。'); var i = await a.ask(['開出高價，請他過來', '半夜親自上山，跟他談', '硬攻']); var ok = i < 2;
      if (i === 2) ok = await a.fight({ n: 5, lv: 4, name: '銀山守軍', mates: mates(a.s, [HARU]) }); else if (i === 0) a.gold(-200); await a.say('', [ '他來了，帶著整座山。你看著他的笑臉，想起了陶隆房年輕的時候。', '山路上，兩個老頭坐在石頭上，喝一壺冷酒。他說：我累了，想把山交給一個會算帳的人。', ok ? '打了三天，山頂換了旗。礦工們探出頭來看了看，又回去挖了。' : '打不下來。一條窄路，上面滾下來的全是石頭。'][i]); if (ok) { a.gold(i ? 500 : 700); await a.say(KUCHI, '殿下，這些銀子怎麼用？'); await a.say('me', '獻給朝廷。獻給幕府。剩下的，買米，買火藥。一兩也不准放進我的倉庫。'); a.abil('政治', 6); a.fame(6); } else a.fame(-2);
    } },
    { id: 'n_takamoto', t: '最老實的那一個', y: [1563, 1, 1564, 6], k: 38, need: lead, bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '隆元在趕來和你會合的路上，借宿了一夜。吃了晚飯，半夜，人就不行了。四十一歲。'); a.dead(TAKA); await a.say(FUKU, '……這是大少爺的帳本。他這些年，替您管錢糧，替您向商人低頭。他從來沒有跟您說過，有多難。'); await a.say('', '最後一頁，寫著一行字：「我沒有父親的本事。但是，父親活著的時候，我會撐住。」'); var i = await a.ask(['一個人，在屋子裡坐到天亮', '「把孫子抱來。」', '「……出兵。隆元的份，也一起打。」']);
      await a.say(i === 1 ? TERU : HARU, ['（在門外坐了一夜，天亮才開口）……父親，吃飯。', '爺爺，您的眼睛，怎麼紅紅的？', '父親。……今天，讓我走前面。'][i]); a.aff(HARU, 20); a.aff(KAGE, 20); a.aff(TERU, 30); a.abil('魅力', 5); a.days(5);
    } },
    { id: 'n_gassan', t: '不急', y: [1565, 4, 1567, 6], k: 37, need: lead, dead: function (s) { return chrd(s, 'gassan') === 'x'; }, bg: 'bg_council_jp', go: async function (a) {
      a.hold('gassan'); await a.say('', '月山富田城。二十年前你跟著大內來打過，差一點死在回去的路上。替你擋住追兵的七個人，都沒有回來。'); await a.say(KAGE, '這次，不硬攻？'); await a.say('me', '不急。先讓他們，一個都不能投降。投降的，全部殺掉。'); await a.say(HARU, '……父親？'); await a.say('me', '城裡的人越多，米吃得越快。等米吃完了，再放。'); await a.say('', '一年過去了。城門口，你叫人架起了大鍋，煮粥。風往城裡吹。'); await a.say(SHIKA, '（城牆上，抬頭看著月亮）……請給我，七難八苦。'); var i = await a.ask(['「粥煮稠一點。」', '「放他們出來。一個也不准殺。」', '去七個人的墓前，倒一杯酒']); var w = await a.fight({ n: 5, lv: 4, name: '尼子殘兵', mates: mates(a.s, [HARU, KAGE]) });
      if (w) { a.chron('gassan', false); a.take([37]); await a.cg('chr_gassan', ['粥還沒有涼，城門開了。', '走出來的人，一個一個接過碗。有人一邊喝，一邊哭。', '「我回來了。」你說。「這次，走得回去。」'][i]); await a.say('', '尼子三兄弟，你沒有殺。送到安藝的寺裡，給了吃穿。那個看月亮的年輕人，走的時候，回頭看了很久。'); a.fame(18); a.abil('統御', 6); a.abil(i === 1 ? '魅力' : '智力', 5); a.feat(['sg_n_gassan', '不急', '用一年的時間和一鍋粥，打開了月山富田城。']); } else { a.chron('gassan', true); await a.say('me', '……回去吧。這次，慢慢走。'); a.fame(-3); }
    } },
    { id: 'n_byo', t: '不要天下', y: [1567, 7, 1569, 12], k: 38, need: lead, bg: 'bg_clinic_jp', go: async function (a) {
      await a.say(SOUTAN, '（從京都來的名醫）脈象……您今年，七十幾？一定不喝酒吧。'); await a.say('me', '我父親，我大哥，都是喝酒喝死的。我只吃年糕。'); await a.say(TERU, '爺爺！信長公進了京都！我們也去！我們的兵，比他多！'); var i = await a.ask(['「毛利家，不可以想天下。」', '「你去過京都嗎？那裡的飯，很貴。」', '「你先把這塊年糕吃完，再講天下。」']); await a.say(i === 2 ? TERU : KAGE, ['是。……我會記住。他忘記的時候，我會提醒他。', '（忍著笑）輝元，爺爺的意思是，手伸得太長，家裡會冷。', '……唔。（鼓著臉，說不出話來了）'][i]); await a.say('me', '十個國，我用了六十年。我知道每一座橋，哪一塊木板是鬆的。天下，我不知道。'); a.aff(TERU, 25); a.aff(KAGE, 15); a.abil('政治', 6); a.fame(6); a.v().ten = 1;
    } },
    { id: 'n_end', t: '花開的時候', y: [1570, 3, 1573, 12], k: 38, need: lead, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '春天。郡山城裡的櫻花，今年開得特別慢。你坐在廊下，隆景扶著你，元春在院子裡追輝元。'); await a.say(KAGE, '父親，今天要寫什麼嗎？'); await a.say('me', '……不寫了。寫太長，你們又不看。'); await a.say(KAGE, '我都看了。每一封。'); var i = await a.ask(['「那你念一段，給我聽。」', '「你大哥，今天怎麼還沒有來？」', '「三支箭，還記得吧。」']); await a.say(i === 1 ? '' : HARU, ['（跑了過來）我也會背！「第三條，和第七條，一樣！」', '隆景低著頭，過了一會才說：「大哥在路上了。他說，這次不會再遲到。」', '記得。我折斷的那個。（笑）後來我又練了很多次。三支，再也沒有折斷過。'][i]); a.fame(12); a.abil('魅力', 6); a.feat(['sg_n_end', '花開的時候', '活到了七十幾歲，看完了那年的櫻花。']);
      var j = await a.ask(['閉上眼睛，聽他們說話', '「……再等一下。花，還沒有開完。」'], '有一片花瓣，掉在年糕上。'); if (j === 0) a.end(['end_motonari', '謀神', '毛利元就活了七十五年。從一座小城，走到了十個國。敵人說他一輩子都在騙人；兒子們說，他一輩子都在寫信。家訓只有一句：不可以想天下。那句話，讓毛利家一直活到了很久以後。']);
    } }
  ]);
})();
