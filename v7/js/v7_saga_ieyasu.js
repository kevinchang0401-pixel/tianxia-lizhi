/* v7.78 家康的一生（引擎見 v7_saga.js）。史實骨架（年月查自國立公文書館年表等公開資料），台詞與選項全部自寫。獨立（桶狹間後）由 v7_era 的「自立的時刻」處理。 */
(function () {
  'use strict';
  var NOB = 'sg_001', SARU = 'sg_019', TADA = 'sg_036', MASA = 'sg_037', SAKAI = 'sg_038', II = 'sg_040', HAN = 'sg_042', TORII = 'sg_043', NOBU = 'sg_045', HIDE = 'sg_046', SHIN = 'sg_050', KATSU = 'sg_051', YUKI = 'sg_055', YOSHI = 'sg_121', SESSAI = 'sg_122', SETSUNA = 'sg_365', KAZU = 'sg_160', UJI = 'sg_189', CHAYA = 'sg_253', SUNE = 'sg_335', MITSU = 'sg_027', CHACHA = 'sg_021', TENKAI = 'sg_329', KOBA = 'sg_250';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function lord(s) { return V7Kuni.myFac(s) === -1; }
  function lead(s) { return lord(s) ? '' : '要先獨立，成為松平（德川）家的當主。'; }
  function own(k, name) { return function (s) { return lead(s) || (V7Kuni.owner(s, k) === -1 ? '' : '要領有' + name + '。'); }; }
  function cnt(s) { return Object.keys(s.flags.conq || {}).length; }
  function chr(s, id) { return ((s.flags.chr || {}).d || {})[id]; }
  function mates(s, L) { return L.filter(function (x) { return alive(s, x); }); }

  V7Saga.add('sg_035', [
    { id: 'i_hito', t: '送錯地方的孩子', y: [1549, 1, 1554, 12], k: null, bg: 'bg_port_jp', go: async function (a) {
      await a.say('', '六歲那年，你坐上往駿河去的船。船靠岸時，看見的卻是尾張的海。有人把你賣了，價錢是一千貫。'); await a.say(NOB, '喂，三河的小鬼。會打水漂嗎？'); await a.say('me', '……不會。'); await a.say(NOB, '那就學。反正你也沒別的事好做。');
      var i = await a.ask(['蹲下來，挑一塊最扁的石頭', '「我想回家。」', '「你是壞人嗎？」']); await a.say(NOB, ['手腕放低。……噢，三下！第一次能跳三下，有前途。', '我也想。可是我就住在這裡。', '大家都這麼說。你呢，你覺得呢？'][i]); a.aff(NOB, [15, 10, 18][i]); a.abil(['武力', '統御', '智力'][i], 2);
      await a.cg('sc_hito', '兩年後，你被換回去，又送往駿府。故鄉的岡崎，只讓你停留了幾天。'); await a.say(TORII, '少主！等您長大，我們都還在！'); a.aff(TORII, 15);
    } },
    { id: 'i_sessai', t: '雪齋的棋盤', y: [1550, 1, 1555, 9], k: 15, dead: gone(SESSAI), bg: 'bg_academy_jp', go: async function (a) {
      await a.cg('sc_sessai', '雨天不練兵。老和尚搬出棋盤，讓你執白，自己先放下一顆黑子。'); await a.say(SESSAI, '兵、糧、信。三樣裡一定要捨掉一樣，你捨哪一樣？'); var i = await a.ask(['「捨兵。」', '「捨糧。」', '「捨信。」'], '老和尚的手停在棋盤上，等你回答。');
      await a.say(SESSAI, ['孔夫子也這麼說。那麼第二樣呢？……不急，用一輩子去想。', '哦？你餓過肚子吧。餓過的人，敢這樣答，就更難得了。', '……老實。可是，你這兩天瞞著廚房藏起來的那塊餅，是要給誰的？'][i]);
      if (i === 2) { await a.say('me', '……給元忠的。他說他不餓，可是他的肚子在叫。'); await a.say(SESSAI, '那你捨不掉信。你只是還不知道。'); } a.skill('軍學', 10); a.abil(['政治', '統御', '魅力'][i], 3); a.aff(SESSAI, 15);
    } },
    { id: 'i_setsuna', t: '元服與瀨名', y: [1555, 3, 1558, 1], k: 15, bg: 'bg_council_jp', past: function (a) { a.wed(SETSUNA); }, go: async function (a) {
      if (alive(a.s, YOSHI)) await a.say(YOSHI, '從今天起，你用我的「元」字。別讓我後悔給了你。'); await a.say('', '春天，你剪去額髮。隔了兩個春天，你在院子裡看見一位姑娘，正踮腳去搆枝頭的梅花。'); await a.say(SETSUNA, '三河來的那位？大家都說你走路沒有聲音。');
      var i = await a.ask(['替她把那枝梅花壓低', '「因為在這裡，沒有人想聽見我。」', '故意用力踏兩步給她聽']); await a.say(SETSUNA, ['……您沒有折斷它。剛才來的那一位，直接就折了。', '那我以後，仔細聽就是了。', '噗。您這個人，意外地有意思。'][i]); a.aff(SETSUNA, [20, 25, 20][i]); a.wed(SETSUNA);
    } },
    { id: 'i_terabe', t: '初陣', y: [1558, 2, 1559, 12], k: 2, bg: 'bg_council_jp', go: async function (a) {
      await a.say(SAKAI, '寺部城的鈴木投靠了織田。這是您的初陣。……岡崎的老臣們，全都來了。'); await a.say('', '他們的甲冑補了又補。這些年，年貢全送到了駿河，他們自己下田，把省下來的米藏著，等你回來。');
      var i = await a.ask(['先燒掉周圍的支城，不急著攻本城', '「我走前面。」', '先問老臣們：你們會怎麼打？']), w = await a.fight({ n: 3, lv: 2, name: '寺部的城兵', mates: mates(a.s, [SAKAI, TORII]), scene: 'castle' });
      await a.say(TORII, w ? '……跟清康公一模一樣。我這雙眼睛，等這一天等了十年。' : '平安回來就好！仗，往後多的是！'); a.merit(w ? 120 : 40); a.fame(w ? 6 : 2); a.abil(['智力', '武力', '魅力'][i], 3); a.aff(SAKAI, 10); a.aff(TORII, 10);
    } },
    { id: 'i_odaka', t: '大高城的米', y: [1560, 1, 1560, 4], k: null, need: function (s) { return lord(s) ? '你已經不是今川的先鋒了。' : ''; }, dead: function (s) { return !alive(s, YOSHI) || lord(s); }, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('sc_odaka', '大高城被織田的寨子圍住，城裡已經在啃樹皮。義元公把運糧的差事，交給了你。'); await a.say(TADA, '讓我去！我今年十三歲了！'); var i = await a.ask(['在別的寨子放火，引開敵軍再送米進去', '趁夜裡，把米分成小包讓人背進去', '四百五十匹馬，走大路，直接衝過去'], '一千二百俵米，怎麼送進去？'), w = i === 2 ? await a.fight({ n: 3, lv: 2, name: '織田的寨兵', mates: mates(a.s, [TADA, SAKAI]) }) : a.roll(0.5 + a.ab('智力') / 220);
      await a.say('', w ? '城門打開的時候，守將抱著一袋米，哭得說不出話。' : '一半的米掉進了河裡，另一半送到了。守將說，一半就夠活命了。'); a.merit(w ? 150 : 60); a.fame(w ? 8 : 3); a.aff(TADA, 15); a.abil('統御', 2);
    } },
    { id: 'i_daiju', t: '大樹寺', y: [1560, 5, 1562, 12], k: 2, need: function (s) { return chr(s, 'okehazama') === 'h' ? '' : '東海道的風雲未定。'; }, dead: function (s) { var d = chr(s, 'okehazama'); return d === 'x' || d === 'n'; }, bg: 'bg_shrine_jp', go: async function (a) {
      await a.cg('sc_daiju', '義元公死了。你逃到祖先的墓前，寺外全是落武者獵人的火把。你把短刀放在膝蓋上。'); await a.say('登譽上人', '您死在這裡，三河明天還是一樣苦。'); await a.say('', '老僧提筆，在白布上寫下八個字：厭離穢土，欣求淨土。');
      var i = await a.ask(['把白布綁上旗竿，推開寺門', '「……我怕。」把短刀交給上人', '在墓碑前磕頭：「我想把這裡，變成不用逃的地方。」']); if (i === 1) await a.say('登譽上人', '怕就對了。不怕的人，走不遠。'); var w = await a.fight({ n: 3, lv: 2, name: '追兵', mates: mates(a.s, [TADA, SAKAI]), ally: '寺裡的僧人' });
      await a.say('', w ? '七十幾個僧人，抱著門閂跟在你後面衝了出去。' : '門閂斷了，僧人們用身體擋住了門。天亮時，火把一支一支地遠去。'); await a.say('', '岡崎城空了。駿河的守軍已經走光。你說：「既然是別人丟下的城，那就撿起來吧。」'); a.fame(8); a.abil(['統御', '智力', '魅力'][i], 4); a.v().hata = 1; a.feat(['sg_i_hata', '厭離穢土', '在祖先的墓前，把短刀換成了旗。']);
    } },
    { id: 'i_domei', t: '清洲的盟約', y: [1561, 1, 1564, 12], k: 0, need: lead, dead: gone(NOB), bg: 'bg_council_jp', past: function (a) { a.ally('織田家'); }, go: async function (a) {
      await a.say(KAZU, '跟今川翻臉，駿府的夫人和孩子怎麼辦？'); await a.say('me', '所以要拜託你，一定把他們帶回來。'); await a.say(NOB, '喲，水漂小鬼。長大了嘛。'); var i = await a.ask(['「我來還那顆石頭。」把扁石頭放在桌上', '「往東，是我的。往西，我不看。」', '「你還欠我一個答案。你是壞人嗎？」']);
      await a.say(NOB, ['……你居然留著。', '痛快！', '哈！現在是了。怕嗎？'][i]); a.aff(NOB, [25, 15, 20][i]); a.ally('織田家'); a.fame(5); await a.say(KAZU, '（數月後）人質換回來了！夫人在轎子裡，少主坐在我的馬鞍前面！'); a.aff(KAZU, 15); a.aff(SETSUNA, 5);
    } },
    { id: 'i_ikko', t: '一向一揆', y: [1563, 9, 1566, 11], k: 2, need: lead, bg: 'bg_shrine_jp', gap: 20, go: async function (a) {
      var v = a.v(); if (!v.ik) { await a.cg('sc_ikko', '寺裡的米被徵走，門徒們敲起了鐘。第二天點名，你的家臣少了一半。'); await a.say(MASA, '主公。在下信佛在先，奉公在後。今天就此告辭。'); await a.say('me', '下次見面，就是在箭的另一頭了。'); await a.say(MASA, '……請您記得，把甲冑穿厚一點。'); v.ik = 1; }
      var i = await a.ask(['親自站到陣前，看著每一張認識的臉', '守住城，等他們自己吃完糧', '把老弱的門徒放過，只擋主力']), w = await a.fight({ n: 4, lv: 2, name: '一揆的門徒', mates: mates(a.s, [TADA, SAKAI]) });
      if (!w) { await a.say('', '兩顆子彈打在你身上，被厚甲擋住了。有人哭著喊：「打中主公了！快跑！」'); return 'wait'; }
      if (i === 0) await a.say('', '有些人看見你走過來，就把槍丟下，轉身跑了。他們不是怕死，是怕看見你的臉。'); var j = await a.ask(['「回來的人，一個也不問罪。」', '「人可以回來，寺要拆掉。」', '「帶頭的，請離開三河。」'], '門徒們跪在雪地裡。'); a.abil(['魅力', '政治', '統御'][j], 5); a.fame([10, 2, 5][j]);
      await a.say('', '三河武士從此有了一個名聲：比狗還忠心。'); if (j === 0) { await a.say(MASA, '（多年以後）……主公。那年的話，現在還算數嗎？'); await a.say('me', '你走得可真遠。茶都涼了。'); a.join(MASA, 95); } else a.aff(MASA, -10);
    } },
    { id: 'i_tokugawa', t: '新的姓氏', y: [1566, 12, 1569, 6], k: null, need: lead, bg: 'bg_shrine_jp', go: async function (a) {
      await a.say(SAKAI, '朝廷不肯授官，說松平這個姓，沒有前例。'); await a.say('', '京裡的公卿從舊書堆裡找到一張發黃的家譜，上面寫著「得川」。'); var i = await a.ask(['「就用這個。改成『德』字吧。」', '「……這張紙，墨是不是還沒乾？」']); if (i) { await a.say(SAKAI, '主公，看破不說破。'); a.abil('智力', 2); } else a.abil('政治', 2);
      await a.say('me', '姓是借來的。日子過得久了，就會變成自己的。'); a.fame(8); a.skill('禮法', 8); a.gold(-Math.min(100, a.s.gold));
    } },
    { id: 'i_hama', t: '濱松', y: [1569, 1, 1572, 9], k: 30, need: own(30, '遠江'), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '新的居城靠近天龍川，過了河就是武田的地界。這地方原本叫「曳馬」。'); await a.say(SAKAI, '曳馬……牽著馬走回來，那不是打敗仗的意思嗎？'); await a.say('me', '改掉。叫濱松。'); var i = await a.ask(['把岡崎交給兒子，自己站到最前線', '招撫今川的舊臣，讓他們繼續管原來的田', '請瀨名一起搬過來']);
      if (i === 0) { a.aff(NOBU, 15); a.abil('統御', 3); await a.say('', '你把家交給了信康。那時候覺得，這是對他的信任。'); } else if (i === 1) { a.aff(UJI, 10); a.abil('政治', 3); a.gold(200); await a.say(UJI, '……你收留了我的人，也收留了我。小時候一起玩過，果然不是白玩的。'); } else { await a.say(SETSUNA, '岡崎有信康在。我留下來吧。……您終於，學會問我了。'); a.aff(SETSUNA, 20); a.v().ask = 1; }
    } },
    { id: 'i_mikata', t: '三方原', y: [1572, 10, 1574, 6], k: null, need: lead, dead: gone(SHIN), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '信玄的大軍從濱松城前面走過去，連看都沒有看你一眼。'); await a.say(SAKAI, '他在等我們出城。求您忍一忍！'); await a.say('me', '有人踩過我家院子，我卻躲在被窩裡裝睡？'); var i = await a.ask(['「出城！」', '「守城。讓他過去。」', '等他們下坡的時候，從背後打']);
      if (i === 1) { await a.say('', '赤色的隊伍走遠了。那一夜，沒有人死，也沒有人說話。'); a.abil('智力', 4); a.fame(-6); return; } await a.say('', '翻過坡頂，你看見武田軍已經掉過頭來，排成了魚鱗的形狀。他們一直在等。');
      var w = await a.fight({ n: 6, lv: 4, name: '武田的赤備', mates: mates(a.s, [TADA, SAKAI]) });
      if (w) { await a.say(SHIN, '……三河有個好孩子。可惜，生在我的隔壁。'); a.fame(20); a.abil('武力', 4); a.feat(['sg_i_mika', '虎口拔牙', '在三方原，擊退了甲斐之虎。']); return; }
      await a.say('夏目吉信', '我才是家康！來啊！'); await a.cg('sc_mikata', '他戴著你的頭盔，往反方向衝了出去。你伏在馬背上，什麼也不敢回頭看。'); var j = await a.ask(['「把城門全部打開，點起火來。」', '「叫畫師來。把我現在的樣子畫下來。」', '先去看那些回不來的人的家']);
      await a.say('', ['追兵看見大開的城門，猶豫了很久，然後退走了。酒井在城樓上，把鼓打了一整夜。', '畫裡的你皺著臉，咬著牙，難看極了。你把它掛在每天醒來第一眼看得到的地方。', '夏目家的孩子才六歲。他問你：父親的頭盔，為什麼在您那裡？'][j]); a.abil(['智力', '統御', '魅力'][j], 5); a.v().shikami = j;
    } },
    { id: 'i_naga', t: '鳥居強右衛門', y: [1575, 4, 1577, 12], k: null, need: lead, dead: gone(KATSU), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '一個渾身濕透的足輕闖進岡崎。他從長篠城的水門游出來，跑了一整天。'); await a.say(SUNE, '城裡的糧只剩幾天了。求求您！……大軍會來？真的？那我得趕快回去告訴他們！'); await a.say('me', '你可以留下來，跟我們一起走。'); await a.say(SUNE, '他們還在等煙火呢。');
      await a.cg('sc_torii', '他在城前被抓住了。武田答應饒他一命，只要他對城裡喊：援軍不來了。'); await a.say(SUNE, '（大聲喊）援軍三天之內就到——！再撐一下——！'); a.dead(SUNE); var w = await a.fight({ n: 4, lv: 4, name: '武田的赤備', mates: mates(a.s, [TADA, SAKAI]) }); await a.cg('sc_naga', w ? '鐵砲的聲音，一直響到下午。長篠城守住了。' : '木柵守住了。你的隊伍折了一半，但長篠城的旗，還在。');
      var i = await a.ask(['厚待他的家人，世世代代', '把他的樣子畫在旗上', '「……我打的仗，都是這樣的人贏下來的。」']); a.fame(w ? 12 : 5); a.abil(['政治', '統御', '魅力'][i], 3);
    } },
    { id: 'i_nobuyasu', t: '二俁城的秋天', y: [1579, 7, 1580, 12], k: null, need: lead, dead: function (s) { return !alive(s, NOBU) || !alive(s, NOB); }, bg: 'bg_council_jp', go: async function (a) {
      await a.say(SAKAI, '……主公。織田殿下看過了兒媳寫的十二條信。上面說，夫人和少主私通武田。'); await a.say('', '沒有人知道是真是假。大家只是安靜地等你開口。'); if (a.v().ask) await a.say(SETSUNA, '您不用問我。我知道，您已經想過所有的辦法了。');
      var i = await a.ask(['為了德川家，把話嚥下去', '讓半藏送他們去遠方，從此沒有這兩個人', '親自去安土：「要問罪，先問我。」'], '岡崎的蟬，叫得很吵。');
      if (i === 0) { a.dead(NOBU); a.dead(SETSUNA); await a.say(HAN, '……屬下，下不了手。'); await a.say('me', '鬼半藏也會哭啊。'); await a.say('', '那年秋天之後，你再也沒有提起過他們的名字。只是到了很老的時候，打仗累了，會說一句：要是那孩子還在就好了。'); a.abil('政治', 4); a.fame(-5); }
      else if (i === 1) { a.dead(NOBU); a.dead(SETSUNA); await a.say(HAN, '遵命。……兩位都平安。只是，您再也不能見他們了。'); await a.say('', '每年都有人從很遠的山裡，送來一籃沒有署名的柿子。'); a.abil('智力', 4); a.aff(HAN, 20); a.v().kaki = 1; }
      else { await a.say(NOB, '你是第一個敢為了這種事，跑到我面前來的人。'); await a.say('me', '小時候你問過我，覺得你是不是壞人。'); await a.say(NOB, '……帶你兒子回去。這件事，我沒看過那封信。'); a.aff(NOB, a.ab('外交') > 50 ? 5 : -20); a.aff(NOBU, 40); a.aff(SETSUNA, 30); a.fame(5); a.abil('外交', 4); }
    } },
    { id: 'i_iga', t: '翻越伊賀', y: [1582, 5, 1582, 12], k: null, need: function (s) { return chr(s, 'honnoji') === 'h' ? '' : '六月，你正在堺的町裡遊覽。'; }, dead: function (s) { var d = chr(s, 'honnoji'); return d === 'x' || d === 'n'; }, bg: 'bg_port_jp', go: async function (a) {
      await a.say(CHAYA, '京都……本能寺燒了！明智的兵，正往這邊來！'); await a.say('', '你身邊只有三十幾個人。'); await a.say('me', '……我到知恩院去，追隨信長公。'); await a.say(TADA, '不行！要死，也等回到三河，把明智打敗了再死！'); await a.say(HAN, '往東是伊賀。那裡的人，家父認得一些。');
      var i = await a.ask(['把身上的銀子全分給沿路的人（200 貫）', '讓半藏先走一步，點起狼煙召集伊賀眾', '脫下好衣服，裝成行商']), n = 4; if (i === 0) { a.gold(-Math.min(200, a.s.gold)); n = 2; } else if (i === 1) { n = 3; a.aff(HAN, 15); a.join(HAN, 90); } else { n = a.roll(0.4 + a.ab('智力') / 200) ? 2 : 5; if (n === 5) await a.say('', '本多忠勝扛著六公尺的長槍裝行商。沒有人相信。'); }
      await a.cg('sc_iga', '山路窄得只容一個人走。前頭的伊賀人提著燈，誰也不說話。'); var w = await a.fight({ n: n, lv: 3, name: '落武者獵人', mates: mates(a.s, [TADA, HAN]) }); await a.say('', w ? '第三天，你們看見了伊勢的海。有人划來一條小船，船上只有一鍋冷飯。你從來沒吃過那麼香的東西。' : '你藏在一船柴薪底下，長槍從你臉旁刺了過去。第三天，你們看見了海。'); a.fame(6); a.abil('智力', 3); a.aff(TADA, 15); a.aff(CHAYA, 15);
    } },
    { id: 'i_komaki', t: '小牧・長久手', y: [1584, 3, 1585, 8], k: null, need: lead, dead: function (s) { return !alive(s, SARU) || chr(s, 'honnoji') === 'x'; }, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '信長公的次子來求援。對面是秀吉，兵力是你的好幾倍。'); await a.say(SAKAI, '敵人分了兩萬人，繞過我們往三河去了。'); await a.say('me', '……誰先動，誰就輸。'); var i = await a.ask(['半夜悄悄跟上去，在長久手截住他們', '留在小牧山，寫檄文罵他（要罵得狠一點）', '讓忠勝帶五百人，去拖住八萬人']);
      if (i === 1) await a.say(SARU, '（看完檄文）……「野人之子」？他說得沒錯啊。哈哈！……去把他給我抓來。'); if (i === 2) { await a.say(TADA, '五百對八萬。我讓馬在河邊喝了水，他們就都不敢動了。'); a.aff(TADA, 20); } var w = await a.fight({ n: i === 0 ? 4 : 5, lv: 4, name: '羽柴的別動隊', mates: mates(a.s, [II, TADA, 'sg_039']) });
      await a.say('', w ? '赤色的旗第一次插在你這一邊。武田的赤備，如今是井伊的赤備。' : '別動隊退了，你也退了。小牧山和犬山，隔著一片田，互相瞪了半年。'); a.fame(w ? 16 : 5); a.abil('統御', 3); a.v().koma = w ? 1 : 0; await a.say('', '可是信雄先生自己跑去談和了。你再也沒有打仗的理由。');
    } },
    { id: 'i_kazu', t: '空掉的岡崎城', y: [1585, 9, 1586, 9], k: null, after: ['i_komaki'], need: lead, dead: gone(KAZU), bg: 'bg_council_jp', go: async function (a) {
      await a.say(TORII, '石川數正……帶著全家，連夜去了大坂！'); await a.say('', '小時候在駿府，是他陪你一起挨餓。駿府的妻兒，是他抱在馬鞍前面帶回來的。'); await a.say('', '他知道你所有的陣法。'); var i = await a.ask(['一夜之間，把軍法全改成武田流', '寫一封信給他，只寫「保重」兩個字', '「他一定有他的理由。」不許任何人罵他']);
      if (i === 0) { await a.say(II, '武田的舊臣們說，等這一天很久了。'); a.skill('軍學', 12); a.aff(II, 10); } else { await a.say('', i === 1 ? '信沒有回來。只聽說，他把它縫在了衣服裡。' : '後來有人說，他是去替你們，把那扇講和的門撐開的。'); a.abil('魅力', 4); a.aff(KAZU, 20); }
    } },
    { id: 'i_oto', t: '大坂的夜客', y: [1586, 9, 1589, 12], k: 10, need: lead, dead: function (s) { return !alive(s, SARU) || chr(s, 'honnoji') === 'x'; }, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '秀吉先送來妹妹，再送來母親。到了這個地步，不去也不行了。你到大坂的當晚，有人偷偷來敲門。'); await a.say(SARU, '是我是我！別拔刀！……明天在大家面前，你給我磕個頭吧？拜託啦，一次就好！'); await a.say('me', '……您是天下人吧。'); await a.say(SARU, '就是因為是天下人，才沒有人肯告訴我該怎麼辦啊。');
      var i = await a.ask(['「頭可以低。但是您那件陣羽織，要給我。」', '「我不磕。除非您先告訴我，您怕什麼。」', '「喝酒吧。明天的事，明天再演。」']);
      if (i === 0) { await a.say('', '第二天，你當著所有人的面說：有我在，不會再讓您穿上這件陣羽織。秀吉的眼睛都亮了。'); a.fame(12); a.abil('外交', 4); } else if (i === 1) { await a.say(SARU, '……怕醒過來，手裡還握著賣針的籃子。'); a.aff(SARU, 25); a.abil('魅力', 3); } else { a.aff(SARU, 20); a.fame(6); await a.say(SARU, '你這個人，喝了酒也不說真話呢。'); } a.ally('豐臣家');
    } },
    { id: 'i_edo', t: '江戶', y: [1590, 7, 1593, 12], k: null, need: function (s) { return lead(s) || (V7Kuni.owner(s, 14) === V7Era.fid('北條家') ? '小田原的北條家還在。' : ''); }, dead: gone(SARU), bg: 'bg_port_jp', go: async function (a) {
      await a.say(SARU, '看，關東八州，全部給你！換你現在那幾國。划算吧？'); await a.say('', '也就是說，離開三河。離開祖墳、離開出生的城，去一片蘆葦長得比人還高的濕地。'); await a.say(II, '這是要把我們趕走！'); var L = [2, 30, 15, 12, 13].filter(function (k) { return a.own(k); }), al = V7Era.fid('豐臣家'), okk = al >= 0 && V7Kuni.K.kuni.some(function (q) { return V7Kuni.owner(a.s, q.i) === al; }) && L.length;
      var i = await a.ask([okk ? '「我去。」交出舊領，換關東三國' : '「我去。」開始經營江戶', '「三河的地，我一寸也不讓。」', '先一個人去看看那片濕地']);
      if (i === 2) { await a.say('', '海風很大。水不能喝，路不成路。你站了一下午，忽然笑了。'); await a.say('me', '什麼都沒有的地方，就什麼都可以有。'); a.abil('智力', 2); i = 0; }
      if (i === 1) { await a.say(SARU, '……是嗎。你頭一次對我說真話呢。'); a.aff(SARU, -30); a.fame(6); a.abil('統御', 3); return; } if (okk) { var T = [26, 14, 25].filter(function (k) { return !a.own(k); }); a.take(T); a.give(L, '豐臣家'); a.s.flags.seat = 26; a.s.flags.kuni = 26; }
      await a.cg('sc_edo', '填海、挖溝、把水從幾里外引過來。有人問你要蓋什麼樣的天守，你說：先蓋橋。'); a.abil('政治', 5); a.fame(8); a.v().edo = 1; if (alive(a.s, TENKAI)) a.aff(TENKAI, 20);
    } },
    { id: 'i_seki', t: '關原的霧', y: [1600, 6, 1602, 6], k: null, need: function (s) { return lead(s) || (alive(s, SARU) && V7Kuni.lordFac(SARU) != null ? '太閤還在，誰也不敢動。' : ''); }, dead: gone(MITSU), bg: 'bg_council_jp', go: async function (a) {
      if (alive(a.s, TORII)) { await a.say(TORII, '伏見城只要留給我就好。兵，您都帶走。'); await a.say('me', '元忠……從駿府的時候起，就一直是你把飯讓給我。'); await a.say(TORII, '哈哈，那時候我真的不餓。'); a.dead(TORII); }
      await a.cg('sc_seki', '九月十五日，關原起了大霧。西軍佔了四面的山，你的本陣在鍋底。'); await a.say(MASA, '松尾山上的那位，還沒有動。'); var i = await a.ask(['對著松尾山開槍：「問他到底要跟誰！」', '把本陣再往前推一里', '派人再送一封信，許他兩個國'], '霧散了。山上的旗，一面也沒有動。');
      await a.say(KOBA, ['咿……！殺、殺下去！往大谷的陣地殺！', '……那個老人，自己走到前面去了。', '兩、兩個國……。'][i]); var w = await a.fight({ n: i === 0 ? 4 : 5, lv: 5, name: '西軍的精兵', mates: mates(a.s, [TADA, II, 'sg_049']) });
      if (!w) { await a.say('', '仗打到了傍晚，誰也沒能把誰推下山去。天下，又要再等幾年。'); a.fame(3); a.abil('統御', 2); return; } await a.say(MITSU, '……您贏了。但您敢說，您心裡沒有想過今天嗎？'); var j = await a.ask(['「想過。想了四十年。」', '「把繩子解開。替他換件乾淨的衣服。」', '「我只是等得比較久。」']); a.fame(20); a.abil(['統御', '魅力', '智力'][j], 4); a.v().seki = 1; a.feat(['sg_i_seki', '霧散之後', '用半天的時間，結束了一百年的戰亂。']);
    } },
    { id: 'i_shogun', t: '征夷大將軍', y: [1603, 1, 1608, 12], k: null, need: function (s) { return lead(s) || (cnt(s) >= 8 ? '' : '要領有八國以上。'); }, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('sc_shogun', '伏見城裡，敕使展開了詔書。你跪在那裡，想起大樹寺的那塊白布。'); await a.say(MASA, '接下來呢，主公？'); var i = await a.ask(['兩年後就讓位給秀忠，讓大家知道這不是一代的事', '請學者和僧人來，把規矩一條一條寫下來', '開港，讓按針造一艘能出海的船']);
      if (i === 0) { await a.say(HIDE, '父親，我……關原遲到的事……'); await a.say('me', '開創的人要會打仗。守成的人，只要不遲到就好了。'); a.aff(HIDE, 30); a.abil('政治', 4); } else if (i === 1) { a.abil('政治', 6); await a.say('', '那些條文很無聊。無聊到往後兩百多年，沒有人想得起來打仗。'); } else { a.gold(1000); a.abil('外交', 4); await a.say('sg_049', '大人，海的另一邊，有很多跟我一樣回不了家的人。謝謝您收留我。'); a.aff('sg_049', 25); } a.fame(20); a.feat(['sg_i_shogun', '江戶開府', '等了一輩子，把天下等成了自己的。']);
    } },
    { id: 'i_osaka', t: '大坂的鐘', y: [1614, 7, 1616, 6], k: null, need: function (s) { return lead(s) || (cnt(s) >= 3 ? '' : '要領有三國以上。'); }, dead: gone(CHACHA), bg: 'bg_shrine_jp', go: async function (a) {
      await a.say(MASA, '方廣寺的鐘上刻著「國家安康」。把您的名字，切成了兩半。'); await a.say('me', '……你什麼時候變得這麼會看字了。'); var i = await a.ask(['拿這口鐘當理由，出兵', '寫信給茶茶：搬出大坂，就保豐臣家平安', '「一口鐘而已。讓它響吧。」']);
      if (i === 2) { await a.say(CHACHA, '……您老了呢。'); await a.say('me', '是啊。老到不想再看城燒起來了。'); a.abil('魅力', 6); a.fame(8); a.v().kane = 1; return; } if (i === 1) { await a.say(CHACHA, '我從三座燒掉的城裡走出來。這一座，我不走了。'); a.abil('外交', 2); }
      await a.cg('sc_osaka', '那年冬天，二十萬人圍住了大坂。雪落在護城河上，城裡的燈一盞也沒有少。'); await a.say(YUKI, '真田左衛門佐！前來取大御所的首級！'); await a.say('', '六文錢的旗像一把火，筆直地燒向你的本陣。馬印倒了。上一次倒，是在三方原。'); var w = await a.fight({ n: 5, lv: 5, name: '真田的赤備', mates: mates(a.s, [TADA, HIDE]) }); if (!w) await a.say('me', '……切腹吧。不，再跑一里看看。'); await a.say('', '夜裡，大坂的天紅了。你坐在茶臼山上，沒有喝酒。'); a.dead(YUKI); a.fame(w ? 12 : 4); a.abil('統御', 2);
    } },
    { id: 'i_yui', t: '重擔與長路', y: [1616, 1, 1620, 12], k: null, bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '駿府的春天。你吃了太多炸鯛魚，躺在床上，聽外面的孩子打水漂。'); await a.say(TENKAI, '您在笑什麼？'); await a.say('me', '在想，那塊扁石頭……跳了幾下。'); var i = await a.ask(['「不用急。慢慢走，路就會變短。」', '「把我葬在能看見三河的地方。」', a.v().kaki ? '「今年的柿子，送來了嗎？」' : '「要是他們還在，就好了。」'], '想留下什麼話？'); await a.say('', ['有人把這句話抄下來，後來越抄越長。你要是看見了，大概會嫌囉嗦。', '久能山的石階有一千多級。爬上去的人，都會回頭看一眼海。', '窗外的光，照在空空的榻榻米上。好像有誰，剛剛坐在那裡。'][i]); a.fame(10); a.feat(['sg_i_yui', '慢慢走的人', '從人質到天下人，用了七十五年。']);
    } }
  ]);
})();
