/* v7.98 兼續的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。愛字頭盔、伊達的金幣、給閻王的信等逸話照用。 */
(function () {
  'use strict';
  var HIDE = 'sg_019', MITSU = 'sg_027', IEY = 'sg_035', TANI = 'sg_031', KAGE = 'sg_063', KEI = 'sg_068', AYA = 'sg_069', MASA = 'sg_088', MOGA = 'sg_093', HONJO = 'sg_174', YUKI = 'sg_055', AMA = 'sg_067', FUNE = '阿船', SHIBA = '新發田重家', SHO = '西笑承兌', SUGI = '杉原親憲', KIKU = '菊姬';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function free(s) { return V7Kuni.myFac(s) === -1 ? '你已經有自己的領地了。' : ''; }
  function uesugi(s) { return free(s) || (V7Kuni.myFac(s) === V7Era.fid('上杉家') ? '' : '要在上杉家。'); }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }

  V7Saga.add('sg_064', [
    { id: 'n_fune', t: '阿船', y: [1582, 1, 1583, 12], k: 24, need: uesugi, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '直江家的主人，在城裡被人殺了。主公要你娶他的寡婦，繼承直江的名字。她比你大三歲。'); await a.say(FUNE, '你就是與六？……比我想的，還要小一點。'); await a.say('me', '……我二十三歲了。'); var i = await a.ask(['「我不會取代他。我只會，把這個家守好。」', '「請問，廚房在哪裡？我餓了。」', '「您要是不願意，我去跟主公說。」']); await a.say(FUNE, ['……好。那，我們先從院子的雪開始掃吧。', '（愣了一下，笑了出來）……這是，這個月我第一次笑。', '……你要去跟景勝大人說？他又不會回答你。（笑了）算了。進來吧，外面冷。'][i]); a.abil(['統御', '魅力', '外交'][i], 4); a.fame(4); a.v().fune = 1; await a.say('', '往後三十八年，你們沒有分開過。她也從不准你，娶別的妻子。你也沒有想過。');
    } },
    { id: 'n_uo', t: '最靠近的時候', y: [1582, 3, 1582, 12], k: 24, need: uesugi, dead: gone(KAGE), bg: 'bg_council_jp', go: async function (a) {
      await a.cg('chr_itsuku', '魚津城被圍了八十天。織田的四個方面，一起往越後走來。上杉家，只剩下三天了。'); await a.say(KAGE, '……'); await a.say('me', '主公說：六十幾州的大軍，和越後一國打一仗，然後死，這是天下最好的運氣。'); var i = await a.ask(['「主公，我陪您。」', '「還沒有完。三天，可以發生很多事。」', '「先去吃飯。吃飽了再死。」']); await a.say(KAGE, ['……（點頭）', '……（看著你，很久，點頭）', '……（拿起了碗）'][i]); a.aff(KAGE, 25); a.abil(['武力', '智力', '魅力'][i], 4); await a.say('', '第三天，敵人忽然走了。全部。連鍋子都沒有帶走。後來才知道，京都有一座寺燒起來了。'); await a.say(KAGE, '……'); await a.say('me', '主公說：……什麼？'); await a.say(KAGE, '……我說，好險。');
    } },
    { id: 'n_shiba', t: '愛', y: [1583, 1, 1588, 6], k: 24, need: uesugi, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '新發田重家立了大功，卻沒有得到獎賞，所以反叛了。已經五年。他是個好武士，這你也知道。'); await a.say(HONJO, '直江，你頭盔上那個字，是什麼意思？「愛」？……你要去跟敵人談戀愛嗎？'); var i = await a.ask(['「愛宕權現的愛。是打仗的神。」', '「愛護百姓的愛。」', '「……好看。」']); await a.say(HONJO, ['哼。早說嘛。害我擔心了一下。', '哈！那，今天別踩到人家的田。', '……你這個人，偶爾，還滿老實的。'][i]); var w = await a.fight({ n: 5, lv: 4, name: '新發田的兵', mates: mates(a.s, [HONJO, AMA]) }); await a.say(SHIBA, w ? '（最後一次，打開了城門，自己一個人）……上杉家，欠我一句話。' : '（在城頭）直江！回去告訴景勝！我等的，只是一句話！'); await a.say('me', '……對不起。那時候，沒有人聽見你。'); a.fame(w ? 12 : 5); a.merit(50); a.abil(i === 1 ? '魅力' : '統御', 5); if (w) a.feat(['sg_n_ai', '愛字頭盔', '結束了越後五年的內亂。']);
    } },
    { id: 'n_ochi', t: '不帶兵的客人', y: [1585, 7, 1586, 12], k: 24, need: uesugi, dead: function (s) { return !alive(s, HIDE) || !alive(s, KAGE); }, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say('', '國境的小城。守將慌慌張張地來報：有三十幾個人，說是秀吉的使者，要見主公。其中一個，長得很像……'); await a.say(HIDE, '哈囉——！我就是秀吉！我想跟你們做朋友，所以自己來了！'); await a.say('', '守將小聲說：現在殺了他，天下就是我們的。'); var i = await a.ask(['「一個人來的客人，用刀招待，是上杉的恥辱。」', '「主公，您說呢？」', '「石田大人，您的手，在發抖。」']); await a.say([KAGE, KAGE, MITSU][i], ['……（點頭）', '……酒。', '……沒有。是冷。（停了一下）……你們越後，真的很冷。'][i]); await a.say('', '四個人，談了一整夜。秀吉說了一大半，景勝說了三個字。你和三成，發現彼此同年。'); a.aff(MITSU, 45); a.aff(HIDE, 20); a.abil(['魅力', '外交', '外交'][i], 5); a.fame(6); a.v().mitsu = 1;
    } },
    { id: 'n_kane', t: '髒東西', y: [1588, 1, 1594, 12], k: 8, need: uesugi, dead: gone(MASA), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '聚樂第的休息室。伊達政宗拿出一枚剛鑄好的金幣，給大名們傳著看。輪到你了。你打開扇子，接住了它。'); await a.say(MASA, '哈哈，直江大人，別客氣，用手拿起來看啊！'); var i = await a.ask(['「這隻手，是替謙信公拿軍配的手。不碰，這種髒東西。」', '翻了翻：「伊達大人，您的臉，刻得不太像。」', '「謝謝。真漂亮。」把它還給他']); await a.say(MASA, ['………………（整個休息室，沒有人敢呼吸）', '……哪裡不像？……眼睛？你說眼睛畫了兩隻？……嘖！那是我故意的！', '……就這樣？你這個人，真沒意思。'][i]); a.aff(MASA, [-15, 20, 5][i]); a.fame([12, 6, 2][i]); a.abil(['武力', '智力', '外交'][i], 4);
      await a.say(HIDE, '（後來）直江。你來我這裡吧，三十萬石。'); var j = await a.ask(['「我的主公，只有一位。」', '「我家主公，沒有我，連話都沒有人幫他說。」']); await a.say(HIDE, j ? '噗！……說得也是！' : '……好羨慕景勝啊。真的，好羨慕。'); a.aff(KAGE, 25); a.aff(HIDE, 10); a.feat(['sg_n_kane', '一位主公', '拒絕了三十萬石。']);
    } },
    { id: 'n_enma', t: '給閻王的信', y: [1598, 1, 1600, 3], k: 28, need: uesugi, bg: 'bg_merchant_jp', go: async function (a) {
      await a.say('', '一個家臣，因為小事殺了自己的下人。下人的家屬不肯收賠償金，一直喊：把人還給我！'); await a.say('家屬', '錢我們不要！還給我們！把人還給我們！'); var i = await a.ask(['「知道了。我寫一封信給閻王，請他還人。你們三位，當使者送去吧。」', '「他說得對。人，還不了。那個殺人的，交出來。」', '在他們面前，坐下來，陪他們坐了一整天'], '已經鬧了三個月了。');
      await a.say('', ['信上寫著：「還沒有見過面，冒昧寫信給您。」這件事，傳遍了天下。有人說你痛快，有人半夜睡不著。你自己，屬於後面那種。', '那個家臣跪了下來。家屬哭了，然後把錢退了回去。從此會津的武士，喝酒前都會先把刀交給老婆。', '太陽下山的時候，老母親說：他小時候，最愛吃柿子。你叫人，在他的墳邊種了一棵。'][i]); a.fame([6, 6, 4][i]); a.abil(['武力', '政治', '魅力'][i], 6);
    } },
    { id: 'n_aizu', t: '會津的春天', y: [1598, 1, 1600, 3], k: 28, need: uesugi, dead: gone(KAGE), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '太閤把上杉家搬到了會津，一百二十萬石。你一個人，就分到了三十萬。離開越後的那天，你們挖出了謙信公的棺木，扛著一起走。'); await a.say(KAGE, '……'); await a.say('me', '主公說：雪，好像比家裡的少。'); var i = await a.ask(['修路，架橋，蓋新的城', '收留從各國來的浪人', '「先種菜吧。」']); await a.say(alive(a.s, KEI) ? KEI : HONJO, ['你修這麼多路，鄰居會以為你要去打他喔。', '怪人越來越多了。……我也算一個？', '欸，直江。那我那三根蘿蔔，可以拿來當種子嗎？'][i]); a.abil(['政治', '統御', '政治'][i], 6); a.fame(6); a.merit(50); a.castle(28); a.v().aizu = i + 1;
    } },
    { id: 'n_jo', t: '一封很長的信', y: [1600, 4, 1600, 6], k: 28, need: uesugi, dead: gone(IEY), bg: 'bg_council_jp', go: async function (a) {
      await a.say(SHO, '（信）修路、造橋、買鐵砲，內府大人很懷疑。請寫誓書，然後上京來解釋。'); await a.say(KAGE, '……'); await a.say('me', '……主公說，他不去。那，由我來回信。'); await a.cg('life_kanetsugu_letter', '你磨好了墨。窗外，會津的櫻花才剛開。'); var i = await a.ask(['「鄉下武士買槍，就像京都人買茶碗。各有各的興趣。」', '「誓書？去年寫了那麼多張，都被誰當成廢紙了？」', '「修路，是為了走路。想打仗的人，才會把路挖斷。」'], '寫什麼，天下都會知道。');
      await a.say(IEY, ['……（讀著信，嘴角抽了一下）', '……我活到五十九歲。這麼沒有禮貌的信，第一次看到。', '……說得對。（停了很久）所以，才生氣啊。'][i]); await a.say('', '信有十六條那麼長。最後，你加了一句：要來的話，我們隨時奉陪。'); a.fame(18); a.abil('智力', 7); a.aff(IEY, -30); a.aff(KAGE, 20); a.feat(['sg_n_jo', '直江狀', '用一封信，惹火了天下最有權力的人。']);
    } },
    { id: 'n_oi', t: '白河的背影', y: [1600, 7, 1600, 8], k: 28, need: uesugi, dead: function (s) { return !alive(s, IEY) || !alive(s, KAGE); }, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('chr_tenmoku', '你在白河挖了溝，築了牆，等了一個夏天。然後，家康忽然掉頭了。往西。三成，舉兵了。'); await a.say('me', '主公！追！現在追，他的背是空的！'); await a.say(KAGE, '不。'); await a.say('', '他很少，一口氣說這麼多話。'); await a.say(KAGE, '敵人背對著我們。謙信公，沒有打過這種仗。……而且，最上和伊達，在後面。'); var i = await a.ask(['「……是。」', '跪下來，求他', '自己帶兵去追'], '你一輩子，沒有違背過他。');
      if (i === 2) { var w = await a.fight({ n: 7, lv: 5, name: '家康的後隊', mates: mates(a.s, [AMA]) }); await a.say(KAGE, '……（在城門口，等你回來。他一個字都沒有罵你，只是把自己的披風，披在你身上）'); await a.say('', w ? '你燒掉了他們的糧車。家康到關原的時候，晚了兩天。' : '三百個人，沒有回來。'); a.fame(w ? 15 : -5); a.abil('武力', 5); a.v().oi = w ? 1 : 2; } else { await a.say(KAGE, i ? '……兼續。起來。地上，冷。' : '……對不起。'); a.aff(KAGE, 40); a.abil('統御', 5); } if (i !== 2) await a.say('me', '（三成。……你要，撐久一點啊。）');
    } },
    { id: 'n_hase', t: '長谷堂', y: [1600, 9, 1601, 3], k: 29, need: uesugi, dead: gone(MOGA), bg: 'bg_council_jp', go: async function (a) {
      await a.cg('chr_gassan', '長谷堂城，只有一千個人。你帶了兩萬，打了十五天，打不下來。然後，關原的消息到了。'); await a.say('', '一天。他只撐了一天。你想起那個怕冷的人。'); var i = await a.ask(['「是我的錯。我切腹，換大家回去。」', '「撤退。我走最後面。」', '「再給我一天。我要打下這座城。」']); if (i === 0) await a.say(alive(a.s, KEI) ? KEI : SUGI, '（一把搶過你的短刀）笨蛋！大將死了，這兩萬人要怎麼回家！'); if (i === 2) await a.say(SUGI, '……直江大人。您在哭。您自己，不知道嗎？'); var w = await a.fight({ n: 7, lv: 4, name: '最上的追兵', mates: mates(a.s, [KEI]) }); await a.say(MOGA, w ? '（摸著頭盔上的彈孔）……直江。輸了還能這樣走，真是，不像敗軍。' : '追得上……追不上。唉，那個愛字，越來越遠了。'); await a.cg('life_kanetsugu_hasedo', '鐵砲隊打一輪，退一段，再打一輪。山路上，兩萬個人，慢慢地走回了家。'); a.fame(w ? 18 : 8); a.abil('統御', 8); a.skill('鐵砲', 10); a.merit(60); a.feat(['sg_n_hase', '敗軍的走法', '從長谷堂，把兩萬人帶回了米澤。']);
    } },
    { id: 'n_yone', t: '四分之一', y: [1601, 8, 1606, 12], k: 29, need: uesugi, bg: 'bg_merchant_jp', go: async function (a) {
      await a.say('', '上杉家只剩下三十萬石，一百二十萬的四分之一。米澤的小城裡，擠進了六千個武士和他們的家人。'); await a.say(HONJO, '裁掉一半的人吧。沒有別的辦法了。'); await a.say(KAGE, '……一個，也不裁。'); await a.say('me', '……是。'); var i = await a.ask(['「我的六萬石，留五千。其他的，大家分。」', '「籬笆，全部種五加木。葉子可以吃。」', '「最上川會淹水。先去搬石頭。」'], '三個人住一間房。冬天，就要來了。');
      await a.say(i === 2 ? '村民' : FUNE, ['……五千？那我們家的醬油，也要兌水了。（笑了）好啊。', '所以，敵人來了可以擋，肚子餓了可以吃？……你是天才，還是只是很窮？', '直江大人？！您、您怎麼自己在搬石頭！'][i]); await a.say('', '石頭的堤，後來叫作直江堤。紅花、青苧、漆樹，種滿了山坡。過了很久，三十萬石的地方，收了五十萬石的米。'); a.abil('政治', 9); a.fame(10); a.aff(KAGE, 30); a.gold(i === 0 ? -200 : 200); a.feat(['sg_n_yone', '一個也不裁', '把四分之一的家，養活了所有的人。']);
    } },
    { id: 'n_osa', t: '鴫野的雪', y: [1614, 10, 1615, 3], k: 10, need: uesugi, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('sc_osaka', '這一次，上杉站在德川這邊，圍著大坂城。城裡，有很多你認識的人的兒子。'); await a.say(SUGI, '（穿著破破爛爛的外套，上面寫著奇怪的字）直江大人，冷吧？'); await a.say('', '家康的使者來了：前鋒太累了，換別人上吧。'); var i = await a.ask(['「站在這裡，是用刀換來的。不是上面命令，就能讓的。」', '「主公，您說。」', '「讓他們上。我們的孩子，也想過年。」']); await a.say(i === 2 ? SUGI : KAGE, ['……（兩手放在膝蓋上，盯著大坂城，動也不動。三百個人站在他後面，沒有一個人出聲）', '……不讓。', '……您變了。……不。您，一直是這樣。'][i]); var w = await a.fight({ n: 6, lv: 4, name: '大坂的兵', mates: mates(a.s, [KAGE]) }); await a.say('', w ? '幕府的將軍發了感狀。杉原打開來看了看，說：川中島的時候比這嚇人多了，也沒有人發感狀啊。' : '你扶著主公，走回陣地。雪，一直下。'); if (alive(a.s, YUKI)) await a.say('', '遠遠的，有一面六文錢的旗子。那個十幾歲來當人質的孩子，現在，也有白頭髮了。'); a.fame(w ? 12 : 5); a.abil('統御', 4); a.merit(40);
    } },
    { id: 'n_end', t: '主公說', y: [1617, 1, 1621, 12], k: null, need: free, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.cg('chr_kakegawa', '江戶的屋子，下雪了。兒子和女兒都比你先走。你沒有再收養子。直江家，就到你為止。'); await a.say(FUNE, '這樣，俸祿就可以還給上杉家了。你從一開始，就是這樣想的吧。'); var i = await a.ask(['「……被妳看穿了。」', '「這三十幾年，謝謝妳。」', '「書。那些書，送給學堂。讓誰都能看。」']); await a.say(FUNE, ['你的事情，我什麼都知道。只有你自己，以為我不知道。', '……（把手，放在你的手上）院子的雪，還沒有掃呢。', '宋版的史記，也要？……好。你最寶貝那一套了。'][i]); if (alive(a.s, KAGE)) { await a.say(KAGE, '（坐在你的枕頭邊，坐了很久）……兼續。'); await a.say('', '他說了很多話。關於雪，關於那年的三天，關於謙信公。他這輩子，沒有說過這麼多。'); await a.say('me', '……主公說。……主公說，什麼來著？'); await a.say(KAGE, '我說。謝謝。'); }
      a.fame(12); a.abil('魅力', 5); a.feat(['sg_n_end', '主公說', '替一個不說話的人，說了一輩子的話。']); a.end(['end_kanetsugu', '愛', '直江兼續走了以後，上杉景勝有好長一段時間，每次要說話，都會先看一眼旁邊。然後，才想起來。']);
    } }
  ]);
})();
