/* v7.96 幸村的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。真田十勇士是後世小說人物，只當配角出場。 */
(function () {
  'use strict';
  var HIDE = 'sg_019', YODO = 'sg_021', MITSU = 'sg_027', TANI = 'sg_031', IEY = 'sg_035', HIDETADA = 'sg_046', KOMATSU = 'sg_047', DAD = 'sg_054', BRO = 'sg_056', KAGEKATSU = 'sg_063', KANE = 'sg_064', ONO = 'sg_309', SHIGENARI = 'sg_310', KATSUNAGA = 'sg_313', TADATOMO = 'sg_333', SASUKE = 'sg_380', SAIZO = 'sg_381', MATA = 'sg_452', WIFE = '竹林院', DAISUKE = '真田大助', HIDEYORI = '豐臣秀賴';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function toyo(s) { var f = V7Era.fid('豐臣家'); return f >= 0 && V7Kuni.K.kuni.some(function (q) { return V7Kuni.owner(s, q.i) === f; }); }
  function free(s) { return V7Kuni.myFac(s) === -1 ? '你已經有自己的領地了。' : ''; }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }
  function flag(s, k) { var c = s.flags.chr = s.flags.chr || {}; (c.d = c.d || {})[k] = 'h'; if (c.p === k) c.p = null; }

  V7Saga.add('sg_055', [
    { id: 'y_roku', t: '六文錢', y: [1582, 3, 1584, 12], k: 13, dead: gone(DAD), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '武田家滅亡了。真田是山裡的小家，四面都是大老虎。父親在地圖上擺石子，擺好了又打亂。'); await a.say(DAD, '織田、北條、德川、上杉。今年，我換了四個主子。源二郎，你覺得丟臉嗎？'); var i = await a.ask(['「小石頭要過河，本來就得跳來跳去。」', '「丟臉。但是大家都還活著。」', '「父親，您根本在享受吧。」'], '旗上畫著六枚銅錢，是渡過三途川的船費。'); await a.say(DAD, ['哈！說得好。那，下一顆石頭在哪裡？', '……這句話，別讓別人聽到。會害你變成好人的。', '被看出來啦？別告訴你哥，他會胃痛。'][i]); a.aff(DAD, 25); a.abil(['智力', '魅力', '智力'][i], 4); a.v().six = 1;
      await a.say(BRO, '父親，那六枚錢為什麼要一直帶著？'); await a.say(DAD, '船費都帶在身上了，還有什麼好怕的？');
    } },
    { id: 'y_echi', t: '越後的人質', y: [1585, 5, 1586, 6], k: 24, need: free, dead: gone(KAGEKATSU), hint: '父親要你去上杉家當人質。', bg: 'bg_council_jp', go: async function (a) {
      await a.say(KANE, '你就是真田家的老二？……我以為人質會哭。'); await a.say('me', '哭了會有飯吃嗎？'); await a.say(KAGEKATSU, '……'); await a.say(KANE, '主公說，歡迎你。他今天話比較多。'); var i = await a.ask(['「我可以看你們練兵嗎？」', '「這裡的人，為什麼連吃虧的事都肯做？」', '試著逗景勝笑'], '春日山的雪還沒有融，屋簷下掛著很長的冰柱。');
      await a.say(i === 2 ? KAGEKATSU : KANE, ['看吧。看完了告訴我，哪裡不好。……不用客氣，真的。', '因為以前有個人，總是這樣做。大家習慣了。', '……（嘴角動了一下。旁邊的老臣後來說，那是十年來第三次）'][i]); a.aff(KANE, 30); a.aff(KAGEKATSU, i === 2 ? 35 : 20); a.skill('軍學', 10); a.abil(['統御', '魅力', '魅力'][i], 4); a.v().gi = 1;
    } },
    { id: 'y_ueda', t: '上田城的紙門', y: [1585, 9, 1587, 6], k: 13, dead: gone(DAD), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '德川七千人打過來了。你趕回上田時，城裡只有兩千，父親正在下棋。'); await a.say(DAD, '來得正好。這盤棋，三步以後他們就進到二之丸了。'); await a.say('me', '……那不是很糟嗎？'); await a.say(DAD, '二之丸的門，我開著。'); var i = await a.ask(['在巷子裡堆滿柵欄，讓他們進得來、跑不掉', '「我去當那個，逃得很難看的人。」', '「等他們到了，我把神川的堰打開。」']); await a.say(DAD, ['乖兒子。那是我昨天做好的。', '記得跌倒兩次。三次就太假了。', '……你去越後才幾個月，學壞了啊。'][i]);
      var w = await a.fight({ n: 5, lv: 3, name: '德川的兵', mates: mates(a.s, [DAD, BRO]), scene: 'castle' }); await a.say('', w ? '德川軍丟下一千三百人，在河裡漂了好遠。父親把最後一顆棋子放下，說：吃飯吧。' : '你們守住了本丸。德川軍怎麼想都不明白，只好回去了。'); a.fame(w ? 14 : 6); a.abil('統御', 4); a.aff(DAD, 15); a.aff(BRO, 15); if (w) a.feat(['sg_y_ueda', '敞開的城門', '跟父親和哥哥一起，在上田擋住了德川大軍。']);
    } },
    { id: 'y_osa', t: '大坂的朋友', y: [1587, 1, 1594, 12], k: 10, need: free, dead: gone(HIDE), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say(HIDE, '你就是那個老狐狸的兒子？好！留在我身邊！想吃什麼就說！'); a.move('豐臣家', 3); await a.say(TANI, '別被他嚇到。他對每個人都這樣，可怕的是，他每次都是真心的。'); await a.say(MITSU, '你走路不要擋到那堆帳冊。……坐吧。茶，自己倒。'); var i = await a.ask(['陪大谷吉繼下棋', '幫三成搬帳冊', '「你們兩個，怎麼會是朋友？」'], '一個用布蒙著臉，一個誰都得罪過。'); await a.say(i === 1 ? MITSU : TANI, ['你讓我了。……下次不必。我只是看不清楚，又不是看不懂。', '……放那邊。不，左邊。謝謝。（停了一下）我剛剛有說謝謝吧？', '有一次喝茶，我臉上的膿掉進碗裡，沒有人敢喝。他接過去，一口喝完了，說：好渴。'][i]); a.aff(TANI, 30); a.aff(MITSU, i === 1 ? 35 : 20); a.abil(['智力', '政治', '魅力'][i], 3);
      await a.say(TANI, '對了。我有個女兒。她說，想嫁給一個不會騙人的人。真田家，有嗎？'); await a.say('me', '……有一個。只有一個。'); await a.say(WIFE, '（在門後）我都聽見了喔。'); a.v().wife = 1; a.abil('魅力', 2);
    } },
    { id: 'y_oshi', t: '淹不掉的城', y: [1590, 6, 1591, 6], k: 26, need: free, dead: gone(MITSU), bg: 'bg_council_jp', go: async function (a) {
      await a.cg('chr_makishima', '忍城浮在水上，像一片葉子。三成築了二十八里的堤，想把它淹掉。水越高，它看起來越像在笑。'); await a.say(MITSU, '計算沒有錯。是城，不照計算來。'); var i = await a.ask(['「堤的北邊在滲水。今晚會垮。」', '「我去跟城裡的人聊聊。」', '「石田大人，您吃飯了嗎？」']); await a.say(MITSU, ['……你怎麼知道？（趴在地上聽了很久）全部的人，都退到高處！快！', '城裡有農民、女人、小孩。他們問你什麼？……他們問，什麼時候可以回去插秧？', '……兩天沒吃了。（接過飯糰，看了很久）你這個人，很奇怪。'][i]); a.aff(MITSU, 25); a.abil(['智力', '外交', '魅力'][i], 4); await a.say('', '小田原先投降了，這座城才打開門。走出來的人，抬著頭。你忽然很想記住，他們是怎麼守的。'); a.skill('軍學', 10); a.v().oshi = 1;
    } },
    { id: 'y_inu', t: '犬伏的夜', y: [1600, 7, 1601, 2], k: null, need: free, dead: function (s) { return !alive(s, DAD) || !alive(s, BRO); }, bg: 'bg_shrine_jp', go: async function (a) {
      await a.say('', '下野，犬伏的一座小佛堂。三成的密使剛走。油燈下，只有父親、哥哥和你。'); await a.say(DAD, '西邊。這麼大的亂子，不攪一下太可惜了。'); await a.say(BRO, '我的岳父是本多忠勝。我去東邊。父親，這不是賭氣。這樣，不管誰贏，真田家都還在。'); await a.say('', '三個人，誰都沒有再說話。燈芯爆了一下。'); var i = await a.ask(['「哥，你去吧。家就拜託你了。」', '「我岳父和石田大人都在那邊。我得去。」', '「三個人一起留在上田，關上門，誰也不理。」']); await a.say(BRO, ['……你從小就是這樣。好的都給我，危險的都自己拿走。', '我知道。你要是不去，就不是你了。', '（笑了，眼睛卻是紅的）要是可以，該有多好。'][i]); a.aff(BRO, 40); a.aff(DAD, 20); a.abil('魅力', 4);
      await a.say(KOMATSU, '（沼田城上，全副武裝）公公、小叔，請回。夫君不在，這扇門，誰也不開。'); await a.say(DAD, '哈哈哈！看見沒有？真田家，不會斷了。'); await a.say('', '那天晚上，她帶著孩子出城，讓父親看了一眼孫子。'); a.v().split = 1; a.move('真田家', 4);
    } },
    { id: 'y_ueda2', t: '讓將軍遲到', y: [1600, 8, 1601, 6], k: 13, need: free, dead: gone(DAD), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '德川秀忠帶了三萬八千人，要去關原。他路過上田，覺得順便打下來也不錯。'); await a.say(DAD, '跟他說，我們投降。給我三天收拾行李。'); await a.say('', '三天後。'); await a.say(HIDETADA, '行李呢？'); await a.say(DAD, '收好了。糧食和火藥，都收進城裡了。請吧。'); var i = await a.ask(['到城外去割他們的稻子', '在城牆上唱謠曲給他們聽', '帶五十個人，到他們本陣前面散步']); await a.say('', ['秀忠的兵追著你跑進巷子，然後發現，巷子是自己會關起來的。', '唱到第二段，對面有人忍不住跟著打拍子，被罵了。', '他們的老將軍拼命喊：別追！那是真田！沒有人聽他的。'][i]);
      var w = await a.fight({ n: 6, lv: 4, name: '秀忠的大軍', mates: mates(a.s, [DAD]), scene: 'castle' }); await a.say('', w ? '秀忠趕到關原時，仗已經打完了。他的父親三天不肯見他。' : '城外都丟了，本丸還在。秀忠看了看日子，臉都白了。'); a.fame(w ? 18 : 8); a.abil('智力', 4); await a.say(DAD, '……可是，西邊一天就輸了。一天啊。我都還沒玩夠呢。'); if (w) a.feat(['sg_y_ueda2', '遲到的三萬八千人', '讓德川秀忠錯過了關原。']);
    } },
    { id: 'y_kudo', t: '九度山', y: [1601, 1, 1606, 12], k: 4, need: free, hint: '哥哥求情，保住了你和父親的命。', dead: gone(DAD), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '山裡的小村子。早上砍柴，下午釣魚。領主每個月派人來看你們，還在不在。'); await a.say(WIFE, '米不夠了。我把帶子編得密一點，拿去賣，好不好？'); var i = await a.ask(['「我來編。這種結，綁刀柄也不會鬆。」', '寫信給哥哥：「能不能再寄兩壺燒酒？蓋子請封緊一點。」', '「教村裡的孩子下棋吧。」']); await a.say('', ['後來，天下到處都有人賣「真田紐」。沒有人知道，編它的人在等什麼。', '哥哥每次都寄了。封口的紙上，總是多寫一行小字：身體呢？', '有個孩子問你：這顆棋子為什麼不動？你說，它在等。'][i]); a.gold([150, 30, 60][i]); a.abil(['政治', '魅力', '智力'][i], 3); a.aff(BRO, 10);
    } },
    { id: 'y_chichi', t: '父親的最後一計', y: [1610, 6, 1612, 12], k: 4, need: free, dead: gone(DAD), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '十年過去了。父親躺在床上，瘦得只剩下眼睛。那雙眼睛還是亮的。'); await a.say(DAD, '源二郎。大坂和江戶，遲早還要打一場。我想了一個法子，能拖到天下人都來不及……咳。可惜，你去說，沒有人會聽。你沒有名氣。'); var j = await a.ask(['「您教我。我記得住。」', '「那我就去弄一點名氣。」', '「父親。您這輩子，開心嗎？」']); await a.say(DAD, ['先在瀨田橋……不。不對。你自己想。你想的，會比我的好。', '哈。真田家的人，就是愛打沒有勝算的仗。', '……開心得很。下輩子，還要當真田。'][j]); a.dead(DAD); await a.say('', '枕頭底下，放著六枚銅錢，已經磨得發亮。'); a.abil(['統御', '武力', '魅力'][j], 6);
    } },
    { id: 'y_iri', t: '白髮的老人', y: [1614, 9, 1614, 12], k: 10, need: function (s) { return free(s) || (toyo(s) ? '' : '豐臣家已經不在了。'); }, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '你在村裡大擺酒席，把監視你的人全都灌醉了，然後帶著家人下了山。大坂的城門前，守衛攔住一個牙齒掉了、鬍子全白的老和尚。'); await a.say('守衛', '喂！賣藥的，你找誰？'); var i = await a.ask(['「真田左衛門佐。來赴約的。」', '「請告訴大野大人，賣藥的來了。治一種叫德川的病。」', '讓他們看你的刀']); await a.say(ONO, ['（跪著衝出來）失禮了！真田大人！請、請進！', '哈……哈哈！請進！我們都病很久了！', '……貞宗的短刀。正宗的長刀。（全場安靜了）'][i]); await a.say(HIDEYORI, '你來了。他們說，你父親兩次打敗過德川。'); await a.say('me', '是。我父親打敗過。我還沒有。'); a.move('豐臣家', 5); a.fame(8);
      await a.say(MATA, '後藤又兵衛。丟了一萬六千石，來找死的。'); await a.say(KATSUNAGA, '毛利勝永。丟了老婆孩子，偷跑出來的。'); await a.say(SHIGENARI, '木村重成。還沒打過仗，請多指教。'); var j = await a.ask(['「好極了。都是沒有退路的人。」', '「先喝酒吧。」', '「我們出城打。守著，一定會輸。」']); if (j === 2) { await a.say(YODO, '出城？不行。這座城，是太閤留下來的。'); await a.say(MATA, '（出了門）……嘖。跟我想的一樣。'); a.abil('智力', 3); } else a.abil('魅力', 4); a.aff(MATA, 25); a.aff(KATSUNAGA, 25); a.aff(SHIGENARI, 25);
    } },
    { id: 'y_maru', t: '真田丸', y: [1614, 11, 1615, 3], k: 10, need: function (s) { return free(s) || (((s.flags.saga || {}).d || {}).y_iri ? '' : '要先進大坂城。'); }, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('life_yukimura_maru', '大坂城的南邊，是唯一沒有河的地方。二十萬人，把那裡圍得像一片森林。'); await a.say('me', '我要在那外面，再蓋一座小城。我自己守。'); await a.say(ONO, '……有人說，您哥哥在對面，您蓋在外面，是想方便投降。'); var i = await a.ask(['「那更好。讓他們都以為我會投降。」', '「給我五千人，全穿紅的。」', '「圍牆做矮一點。讓他們覺得爬得上來。」']); await a.say('', ['連德川那邊都信了，真的派人來勸你。', '紅得像一片火。這輩子，沒有打算再躲了。', '矮牆後面，有三排鐵砲。'][i]); await a.say(DAISUKE, '父親。他們的人在罵我們膽小。'); await a.say('me', '罵回去。罵得難聽一點。');
      var w = await a.fight({ n: 7, lv: 4, name: '前田與井伊的兵', mates: mates(a.s, [SHIGENARI, SASUKE]), scene: 'castle' }); await a.say('', w ? '空溝裡堆滿了人，一萬還不止。那天以後，再也沒有人說，你沒有名氣。' : '矮牆破了一角，你帶人補了一整夜。天亮時，紅旗還在。'); a.fame(w ? 25 : 12); a.abil('統御', 6); a.v().maru = w ? 1 : 2; if (w) a.feat(['sg_y_maru', '真田丸', '用一座土做的小城，擋下了天下的大軍。']); await a.say(IEY, '（遠遠看著）……那是昌幸嗎？……不，是兒子。唉。真田啊。');
    } },
    { id: 'y_wabi', t: '被填平的溝', y: [1615, 1, 1615, 5], k: 10, need: function (s) { return free(s) || (((s.flags.saga || {}).d || {}).y_maru ? '' : '要先守住真田丸。'); }, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '講和了。條件是拆掉外面的溝。結果德川的人連裡面的溝也一起填平了，還說是聽錯了。你的小城，第一個被推倒。'); await a.say('使者', '家康公說，信濃十萬石，如何？……不？那，信濃一國。整個信濃！'); var i = await a.ask(['「十萬石不夠，所以改成一國？那我更不能去了。」', '「請替我謝謝他。也替我問候我哥。」', '「信濃的柿子，熟了嗎？」'], '一輩子的家鄉，就在他的手上。');
      await a.say('使者', ['……在下，失禮了。', '您哥哥他……一直在門外。他說，他不進來。', '……熟了。今年，結得很好。'][i]); a.abil(['武力', '魅力', '魅力'][i], 4); a.aff(BRO, 15); a.fame(8); await a.say('', '你寫信給姊夫：世事無常，過一天算一天，請別當作我還在這世上。寫完，跟大助去看了花。花開得正好。'); if (a.v().wife) await a.say(WIFE, '帶子，我又編了一條新的。這次，綁得很緊。');
    } },
    { id: 'y_ten', t: '天王寺', y: [1615, 5, 1615, 12], k: 10, need: function (s) { return free(s) || (((s.flags.saga || {}).d || {}).y_maru ? '' : '要先守住真田丸。'); }, dead: gone(IEY), bg: 'bg_council_jp', go: async function (a) {
      flag(a.s, 'osaka'); await a.cg('chr_osaka', '出城前一夜，城裡的人把最後的酒喝完了。溝已經填平，遠處全是敵人的火光。'); await a.say('', '又兵衛昨天死在霧裡。重成也死了，頭髮裡還薰了香。今天，輪到你了。'); await a.say(KATSUNAGA, '我從中間打開一條路。你一直往前，別回頭。'); await a.say('me', '大助，你回城裡去。陪著秀賴大人。'); await a.say(DAISUKE, '不要。我要跟父親一起。'); var i = await a.ask(['「有人得在那邊，等我把好消息送回去。」', '把六枚銅錢，分一半給他', '「……讓我好好看看你。」'], '他今年十六歲，個子已經跟你一樣高了。'); await a.say(DAISUKE, ['……那，您一定要送來喔。', '（握緊了）……嗯。', '父親，您怎麼老是在笑啊。'][i]);
      await a.say('', '紅色的隊伍，朝著金色的扇子馬標衝了過去。一次。兩次。'); var w1 = await a.fight({ n: 6, lv: 4, name: '越前的兵', mates: mates(a.s, [KATSUNAGA, SAIZO]) }); await a.say('', w1 ? '越前的陣像紙一樣破開了。前面，是家康的本陣。' : '身邊的人越來越少。但是，前面已經看得見家康的本陣了。'); await a.say(IEY, '馬標倒了？……三方原以來，第一次啊。'); var j = await a.ask(['第三次，朝他衝過去', '「夠了。」停下馬，看著那座城']);
      if (j === 0) { var w2 = await a.fight({ n: w1 ? 6 : 7, lv: 5, name: '家康的旗本', mates: mates(a.s, [SAIZO]) }); if (w2) { await a.say(IEY, '……是你啊。你父親，知道了會很高興吧。'); a.dead(IEY); a.fame(30); a.feat(['sg_y_ten', '六文錢的盡頭', '在天王寺，改寫了天下最後一頁。']); await a.say('', '戰場忽然安靜了。金色的扇子躺在泥裡。你回頭看，城上的旗，還在。'); await a.say(DAISUKE, '（從城裡一路跑過來）父親——！好消息呢！'); await a.say('me', '……這就來了。'); return; } }
      await a.say('', '你坐在安居神社的松樹下，解開頭盔，喝了一口水。一個越前的武士走過來，手在抖。'); await a.say('me', '別怕。拿去吧，這是你的功勞。'); a.fame(20); a.feat(['sg_y_end', '日本第一兵', '衝到了家康面前。連敵人，都替他寫下了這個名字。']); a.end(['end_yukimura', '日本第一兵', '有人從薩摩寫信回家：真田是日本第一的武士，從前的故事裡，也沒有這樣的人。而在信濃，他的哥哥活到了九十三歲，把弟弟的信，一直收在箱底。']);
    } }
  ]);
})();
