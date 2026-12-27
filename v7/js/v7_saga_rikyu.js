/* v7.98 利休的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。朝顏、落葉、北野的紅傘等逸話照用。 */
(function () {
  'use strict';
  var NOBU = 'sg_001', HIDE = 'sg_019', NENE = 'sg_020', NAGA = 'sg_022', MITSU = 'sg_027', MITSUHIDE = 'sg_114', SANSAI = 'sg_116', ORI = 'sg_256', SOJI = 'sg_257', IEY = 'sg_035', TOSHI = 'sg_016', JO = '武野紹鷗', IMAI = '今井宗久', TSUDA = '津田宗及', RIKI = '宗恩', CHO = '長次郎', HECHI = '丿貫', KOKEI = '古溪宗陳', DOAN = '千道安';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function vv(s) { return (s.flags.saga || {}).v || {}; }

  V7Saga.add('sg_144', [
    { id: 'r_jo', t: '掃乾淨的院子', y: [1549, 1, 1555, 10], k: 10, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say(JO, '宗易。去把院子掃一掃。客人要來了。'); await a.say('', '你走到院子裡。已經有人掃過了，一片葉子也沒有，乾淨得像沒有人住。'); var i = await a.ask(['走到樹下，輕輕搖了搖樹', '再掃一遍', '回去說：「老師，已經掃好了。」'], '秋天的光，從樹葉中間落下來。'); await a.say(JO, ['……（看著地上那幾片紅葉，很久沒有說話）我沒有什麼可以教你的了。只剩，陪你喝茶。', '嗯。很乾淨。……太乾淨了。你明天，再去看看。', '是嗎。那，你覺得還少了什麼？'][i]); if (i) await a.say('', '第二天早上，風吹過，地上落了三片葉子。你站在門口，忽然明白了。'); a.skill('茶道', i ? 10 : 18); a.abil('智力', i ? 3 : 6); a.v().leaf = 1;
    } },
    { id: 'r_uo', t: '賣魚的帳', y: [1555, 1, 1567, 12], k: 10, bg: 'bg_merchant_jp', go: async function (a) {
      await a.say('', '你家在堺，做的是鹹魚的批發，出租倉庫。祖父的七回忌，你沒有錢辦，一個人在墳前掃地，哭了。'); await a.say(TSUDA, '千先生，聽說您又買了一個茶罐？您不是，連米都……'); var i = await a.ask(['「茶罐可以看一輩子。米，一天就吃完了。」', '「所以我今天，賣了三倉庫的魚。」', '「其實，是借錢買的。」']); await a.say(TSUDA, ['……您這句話，我要記下來，拿去騙我老婆。', '（聞了聞）……難怪您今天的茶，有點鹹。', '哈哈哈哈！堺的商人，就該這樣！'][i]); a.gold([0, 250, -100][i]); a.skill('茶道', 8); a.skill('算術', 6); a.abil(i === 1 ? '政治' : '魅力', 4);
    } },
    { id: 'r_nobu', t: '收名物的人', y: [1568, 10, 1573, 12], k: 10, dead: gone(NOBU), bg: 'bg_council_jp', go: async function (a) {
      await a.cg('chr_joraku', '織田信長上京了。他要堺的商人拿出兩萬貫，和所有有名字的茶器。'); await a.say(IMAI, '我把松島的茶壺，獻上去了。千先生，您呢？'); await a.say(NOBU, '你就是千宗易。點茶。'); var i = await a.ask(['用最普通的碗，點最好的茶', '用最名貴的碗，只點半碗', '「請您先把刀放下。」'], '他的眼睛很亮，什麼都想要。'); await a.say(NOBU, ['……（喝完，把碗翻過來看）這個，值多少？……三文？哈！你膽子真大。', '……怎麼只有一半？……哼。還想再喝，是嗎。被你看穿了。', '（整間屋子的人都嚇白了臉。他看著你，慢慢地，把刀推到一旁）……有意思。'][i]); a.aff(NOBU, 30); a.skill('茶道', 8); a.abil(['智力', '外交', '魅力'][i], 5); a.fame(8); await a.say('me', '（這個人，把茶當成了領地。一碗茶，可以換一座城。……這樣，好嗎？）');
    } },
    { id: 'r_taian', t: '兩張榻榻米', y: [1582, 6, 1584, 12], k: 8, dead: gone(HIDE), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '信長死在火裡。安土的名物，也都燒光了。秀吉在山崎打贏了仗，要你在旁邊蓋一間茶室。'); await a.say(HIDE, '要大！要讓全天下的人都看到！'); await a.cg('life_rikyu_taian', '你量了量。兩張榻榻米。牆是土的，裡頭混著稻草。'); var i = await a.ask(['把入口做得很低，不管是誰都要爬進去', '「刀，掛在外面的架子上。」', '開一扇小小的窗，只照到一朵花'], '他們說，再小就不能坐人了。');
      await a.say(HIDE, ['（從洞口爬進來，撞到了頭）好痛！……咦？裡面，好像比外面大。', '（空著手坐下來，有點不自在）……好久沒有，身上沒帶刀了。……好輕。', '（看著那朵花，看了很久）……我媽媽的田邊，也有這種花。'][i]); await a.say('', '在這裡，他不是將軍，你也不是賣魚的。兩個人，和一壺水。'); a.aff(HIDE, 35); a.skill('茶道', 12); a.abil('智力', 5); a.fame(10); a.feat(['sg_r_taian', '待庵', '蓋了一間天下最小的茶室。']);
    } },
    { id: 'r_asa', t: '牽牛花', y: [1583, 6, 1587, 9], k: 8, dead: gone(HIDE), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say(HIDE, '宗易！聽說你家的牽牛花，開得像一片海！明天早上，我要去看！'); await a.say('', '天還沒亮，你一個人站在院子裡。藍色的，紫色的，幾百朵。'); var i = await a.ask(['全部剪掉。只留一朵，插在茶室裡', '就讓它們開著', '全部剪掉。茶室裡，也什麼都不放']); if (i === 0) { await a.say(HIDE, '（走進院子，臉都綠了）花呢！我的花呢！'); await a.cg('life_rikyu_asagao', '他氣沖沖地爬進茶室，然後，不動了。昏暗的屋子裡，只有一朵，藍得像早晨。'); await a.say(HIDE, '……宗易。你這個人，真可怕。'); a.abil('智力', 7); a.fame(12); a.aff(HIDE, 5); a.v().asa = 1; } else if (i === 1) { await a.say(HIDE, '哇——！真的像海！（在院子裡跑來跑去，像個孩子）'); await a.say('', '那天，沒有喝到茶。他摘了一大把花，帶回去給寧寧。'); a.aff(HIDE, 30); a.abil('魅力', 6); } else { await a.say(HIDE, '……花呢？'); await a.say('me', '在您來的路上。您一直想著它。'); await a.say(HIDE, '……（他笑了。但是那個笑，慢慢地，不見了）'); a.abil('智力', 8); a.aff(HIDE, -10); a.v().asa = 1; } a.skill('茶道', 8); a.feat(['sg_r_asa', '一朵牽牛花', '請天下人，看了一朵花。']);
    } },
    { id: 'r_kin', t: '黃金與稻草', y: [1585, 7, 1586, 12], k: 8, dead: gone(HIDE), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '要在天皇面前點茶，商人不能進宮。所以，天皇賜了你一個居士的名字：利休。'); await a.say(KOKEI, '利，是鋒利。休，是到此為止。太鋒利的錐子，要懂得停。'); await a.cg('life_rikyu_kogane', '秀吉要一間金子做的茶室。牆、柱子、天花板，全是金的。你看著工匠，一片一片地貼上去。'); await a.say(HIDE, '怎麼樣？你心裡，一定在想：好俗氣！對吧！'); var i = await a.ask(['「晚上，只點一盞燈的時候，很美。」', '「是。」', '「金子和稻草，都是黃色的。」']); await a.say(HIDE, ['……（真的把燈都吹熄了，只留一盞）……哇。你怎麼會知道。', '哈哈哈！你是第一個敢說的！……（笑得有點久）', '……我小時候，睡在稻草上。……你是在說這個嗎？'][i]); a.aff(HIDE, [25, -5, 20][i]); a.abil(['智力', '武力', '魅力'][i], 5); a.fame(12); a.v().kin = i + 1; a.feat(['sg_r_koji', '利休居士', '賣魚人家的孩子，在天皇面前點了茶。']);
    } },
    { id: 'r_kuro', t: '黑色的碗', y: [1586, 1, 1589, 6], k: 8, bg: 'bg_smithy_jp', go: async function (a) {
      await a.say(CHO, '我是燒瓦的。您要我燒茶碗？……用手捏？不用轆轤？'); await a.say('', '他從火裡，用鉗子夾出一個紅通通的碗。冷下來以後，是黑的，像夜晚一樣。'); await a.say(CHO, '……好醜。歪的。'); var i = await a.ask(['「拿在手裡看看。」', '「再歪一點。」', '「不。這是我這輩子，一直在找的碗。」']); await a.say(CHO, ['……啊。它，剛好。像握著誰的手。', '再歪，就會倒了耶。……好吧。我試試看。', '……（低下頭，手上的泥，擦也擦不乾淨）'][i]); await a.say(HIDE, '我討厭黑的。黑色，陰沉沉的。換紅的！'); await a.say('me', '黑色，是古老的心。'); await a.say(HIDE, '……你剛剛，是在教訓我嗎？'); a.skill('茶道', 12); a.abil(i === 2 ? '魅力' : '智力', 5); a.aff(HIDE, -5); a.fame(5);
    } },
    { id: 'r_kita', t: '北野的紅傘', y: [1587, 9, 1588, 12], k: 8, dead: gone(HIDE), bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '告示貼滿了京都：十月一日，北野，誰都可以來喝茶。農民、商人、唐人，都可以。沒有茶的，帶炒米粉來也行。'); await a.cg('life_rikyu_kitano', '八百多個茶席，從天亮排到天黑。你、秀吉、宗及、宗久，抽到籤的人，由你們親手點茶。'); await a.say(HIDE, '下一個！下一個！哈哈哈！手好痠！'); var i = await a.ask(['替一個光著腳的老婆婆，點一碗跟天皇一樣的茶', '走到最邊邊，看那支很大的紅傘', '把茶杓，交給一個賣炭的小孩']);
      if (i === 1) { await a.say(HECHI, '（坐在一支七尺寬的紅傘下面，燒松葉煮水）哎呀，利休大人。您最近，很會討好貴人啊。'); await a.say('me', '……是啊。'); await a.say(HECHI, '年輕的時候，您不是這樣的。來，喝茶。'); a.abil('智力', 5); } else await a.say(i ? '賣炭的小孩' : '老婆婆', i ? '（手抖得灑了一半）……我、我點的茶，太閤喝了耶！' : '（雙手捧著，喝了很久）……原來，是這種味道啊。我一輩子都在幫別人採茶。'); if (i !== 1) a.abil('魅力', 6); a.fame(14); a.aff(HIDE, 15); a.skill('茶道', 8); a.feat(['sg_r_kita', '誰都可以來', '讓全京都的人，都喝了茶。']); await a.say('', '說好要辦十天。隔天，秀吉說不辦了。沒有人知道為什麼。');
    } },
    { id: 'r_soji', t: '宗二的耳朵', y: [1590, 4, 1590, 10], k: 14, dead: gone(SOJI), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '小田原的陣中。你的弟子宗二，從被圍的城裡跑出來了。他一輩子，最不會說好聽的話。'); await a.say(SOJI, '老師！您瘦了。……您，還在忍耐啊。'); await a.say(HIDE, '宗二！回來吧！我不生氣了！'); await a.say(SOJI, '（張開嘴）'); var i = await a.ask(['踩他的腳', '搶先一步，說：「他的意思是，謝謝您。」', '不說話。讓他說'], '你知道他要說什麼。你也知道，說了會怎麼樣。');
      if (i === 2) { await a.say(SOJI, '您的茶，是金子的味道。'); await a.say('', '他被拖了出去。先是耳朵，然後是鼻子。他到最後，都沒有道歉。那天晚上，你點了一碗茶，擺在他的位子上。'); a.dead(SOJI); a.aff(HIDE, -25); a.abil('武力', 6); a.v().soji = 1; } else { await a.say(SOJI, i ? '……（看著你，看了很久）……是。謝謝。' : '好痛！……啊。……是。謝謝您。'); await a.say(HIDE, '哈哈！你看！他也會說人話嘛！'); await a.say(SOJI, '（回去的路上）老師。我剛剛，說謊了。'); await a.say('me', '……活著，再說別的。把你知道的，都寫下來吧。'); a.aff(SOJI, 50); a.abil('外交', 6); a.v().soji = 2; a.feat(['sg_r_soji', '替他說了一句', '救下了不會說話的弟子。']); }
    } },
    { id: 'r_hide', t: '大和大納言', y: [1590, 10, 1591, 2], k: 9, dead: function (s) { return !alive(s, NAGA) && !!vv(s).nagaD; }, bg: 'bg_council_jp', go: async function (a) {
      if (alive(a.s, NAGA)) { await a.cg('chr_minowa', '郡山城。秀長躺著，臉像紙一樣白。家裡的事問利休，外面的事問秀長：這句話，大家說了很多年。'); await a.say(NAGA, '利休大人。我走了以後，沒有人，會站在您和哥哥的中間了。'); var i = await a.ask(['「我會，小心一點。」', '「您喝一口。溫的。」', '「我不需要人站在中間。」']); await a.say(NAGA, ['……您不會的。您做不到。所以我，才擔心。', '（喝了一小口，笑了）……好喝。哥哥他，以前也說好喝。後來，他就不說了。', '……是啊。您們兩個，都是這樣。都太像了。'][i]); a.aff(NAGA, 30); a.abil(['智力', '魅力', '武力'][i], 4); }
      else { await a.say('', '郡山城。秀長的位子，空了。家裡的事問利休，外面的事問秀長：這句話，只剩下一半。'); await a.say('me', '……往後，沒有人站在中間了。'); a.abil('智力', 4); } a.v().nagaD = 1;
    } },
    { id: 'r_moku', t: '山門上的木像', y: [1589, 12, 1591, 2], k: 8, dead: gone(HIDE), bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '你出錢，替大德寺修好了山門。寺裡為了感謝你，刻了一尊你的木像，穿著草鞋，放在門的二樓。'); await a.say(MITSU, '利休大人。太閤殿下每次去寺裡，都要從那扇門下面走過去。也就是說，從您的腳底下。'); await a.say(KOKEI, '是我們要放的。要罰，就罰貧僧。'); var i = await a.ask(['「那就拿下來。只是一塊木頭。」', '「我從來，沒有穿著草鞋踩在誰的頭上。」', '「石田大人。您是真的在意，那塊木頭嗎？」']); await a.say(i === 1 ? KOKEI : MITSU, ['……拿下來，也已經太遲了。', '（合掌）……南無。', '……（低下頭）不是。我也不知道，殿下到底在生什麼氣。他說不出來。'][i]); a.abil(['外交', '武力', '智力'][i], 5); if (i === 0) a.v().down = 1; await a.say('', '木像後來被綁在一條橋邊示眾，那座橋叫一條戻橋。據說，走過那座橋的死人，會回來。');
    } },
    { id: 'r_end', t: '最後一碗茶', y: [1591, 2, 1591, 12], k: null, dead: gone(HIDE), bg: 'bg_teahouse_jp', go: async function (a) {
      var v = a.v(); await a.cg('chr_tenjin', '命令來了：回堺去，閉門思過。只要道歉，就沒事。所有的人，都來勸你。'); await a.say(TOSHI, '去求北政所吧！她一說，猴子就聽了！'); await a.say('', '淀川的渡口，天很冷。大家都不敢來送你。岸上，只站著兩個人。'); await a.say(ORI, '老師。'); await a.say(SANSAI, '……老師。'); var i = await a.ask(['道歉', '不道歉', '寫一封信給秀吉：「想請您，再喝一碗茶。」'], '船，慢慢地離開了岸。');
      if (i === 2) { await a.say('', '他來了。一個人，沒有帶刀。從那個小小的洞口爬進來，又撞到了頭。'); await a.say(HIDE, '……好痛。'); await a.say('', '水開了。你點了一碗茶，黑色的碗。他看著它，看了很久，然後，雙手捧了起來。'); var ok = v.kin !== 2 && v.soji !== 1 || a.s.affinity[HIDE] >= 70; if (ok) { await a.say(HIDE, '……黑色的，好像，也沒有那麼討厭。'); await a.say(HIDE, '宗易。我現在，身邊的人都只會說好。……你別走。'); await a.say('me', '那麼，明天，我把院子裡的花都留著。'); a.aff(HIDE, 50); a.abil('魅力', 10); a.fame(20); a.feat(['sg_r_wa', '同一碗茶', '跟天下人，和好了。']); a.end(['end_rikyu2', '一期一會', '千利休回到了京都。後來他的茶室裡，常常有一個老頭從洞口爬進來，撞到頭，罵一句，然後，兩個人安安靜靜地坐到天黑。']); return; } await a.say(HIDE, '……好喝。……可是，太遲了，宗易。我是天下人。我說出去的話，不能收回來。'); await a.say('', '他走的時候，頭低得很低，沒有撞到。'); }
      else if (i === 0) { await a.say(HIDE, '（收到道歉的信，拿在手上翻來翻去）……這不是他寫的。……是他的字，但不是他。'); await a.say('', '你活了下來。在堺，種種菜，教隔壁的孩子點茶。再也沒有人，請你蓋茶室了。有一天，你發現自己把院子掃得乾乾淨淨，一片葉子也沒有。'); await a.say('', '你走到樹下，伸出了手。'); a.fame(-5); a.abil('政治', 5); a.end(['end_rikyu3', '賣魚的宗易', '千利休道了歉，回家當了一個賣魚的老先生。聽說他的鹹魚擺得特別好看。買魚的人，常常站在店門口，看得忘了付錢。']); return; }
      await a.say('', '三千個士兵，圍住了你的屋子。那天的天氣很奇怪，打雷，下著冰雹。'); await a.say('me', '辛苦了。茶，已經準備好了。'); await a.say('', '你把茶點得跟平常一樣好。然後，寫了一句話：人生七十，力圍希咄。這把寶劍，祖佛共殺。'); a.fame(25); a.skill('茶道', 20); a.feat(['sg_r_end', '寶劍', '到最後，也沒有低頭。']); a.end(['end_rikyu', '侘', '千利休走了以後，秀吉常常一個人發呆。有一次，他吃到一道好吃的菜，忽然說：這個，要拿去給利休吃。屋子裡，沒有一個人敢說話。']);
    } }
  ]);
})();
