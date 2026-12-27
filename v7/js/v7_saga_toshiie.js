/* v7.97 利家的一生（引擎見 v7_saga.js）。史實骨架，台詞與選項全部自寫。笄之事、末森的銀袋、被褥下的刀等逸話照用。 */
(function () {
  'use strict';
  var NOBU = 'sg_001', KATSU = 'sg_008', NARI = 'sg_017', HIDE = 'sg_019', NENE = 'sg_020', MITSU = 'sg_027', KIYO = 'sg_028', IEY = 'sg_035', KEI = 'sg_068', MASA = 'sg_088', MATSU = 'sg_150', TOSHIH = '前田利久', TOSHIN = '前田利長', JUAMI = '拾阿彌', ADACHI = '足立六兵衛', MURAI = '村井長賴', OKU = '奧村永福', FUWA = '不破光治', HIDEYORI = '豐臣秀賴';
  function alive(s, id) { return !(s.flags.dead || {})[id]; }
  function gone(id) { return function (s) { return !alive(s, id); }; }
  function mates(s, L) { return L.filter(function (id) { return alive(s, id); }); }
  function pay(a, n) { n = Math.min(n, a.s.gold); if (n) a.gold(-n); return n; }

  V7Saga.add('sg_016', [
    { id: 't_ko', t: '一支笄', y: [1560, 1, 1560, 4], k: 0, dead: gone(NOBU), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '刀鞘上的笄不見了。那是阿松父親留下來的東西。偷走它的，是主公寵愛的茶坊主，拾阿彌。'); await a.say(JUAMI, '哎呀，又左衛門大人，您是說這個嗎？主公說，算了嘛。'); await a.say(NARI, '（在旁邊小聲）又左，別衝動。大家都在看。'); var i = await a.ask(['拔刀', '「還給我。那是我老婆的。」', '轉身走出去，在走廊上揍柱子'], '信長就在二樓的窗邊。');
      if (i === 0) { await a.say('', '一刀。整座城都安靜了。信長從窗口看著你，臉色白得像紙。'); await a.say(NOBU, '……滾出去。別再讓我看見你。'); await a.say(KATSU, '（擋在信長前面）主公！他還年輕！留他一條命！'); a.aff(KATSU, 35); a.aff(NOBU, -20); a.abil('武力', 5); a.fame(-3); a.v().ronin = 1; } else if (i === 1) { await a.say(NOBU, '（從二樓丟下來一支笄，正中拾阿彌的頭）還他！煩死了！'); a.aff(NOBU, 10); a.abil('魅力', 4); a.v().ko = 1; } else { await a.say(NARI, '那根柱子做錯了什麼？'); await a.say('me', '……它剛好站在那裡。'); a.aff(NARI, 20); a.abil('智力', 3); }
      await a.say(MATSU, i === 1 ? '……（把笄握在手心裡，很久沒有說話）你啊，真的去跟主公討回來了？' : i ? '回來了？手怎麼腫了？……柱子？' : '……笄呢？……你這個笨蛋。（抱住了你）');
    } },
    { id: 't_oke', t: '沒有名字的武士', y: [1560, 5, 1561, 4], k: 0, dead: gone(NOBU), bg: 'bg_council_jp', go: async function (a) {
      var r = a.v().ronin; await a.cg('sc_oke', r ? '大雨。沒有人叫你來。你自己扛著長槍，混在隊伍的最後面。' : '大雨。你扛著三間半的紅槍，跑在隊伍的最前面。'); var w = await a.fight({ n: 4, lv: 2, name: '今川的兵', mates: mates(a.s, [NARI]) }); await a.say('', w ? '你提著三顆首級，跪在主公面前。' : '你提著一顆首級，和半條命，跪在主公面前。'); await a.say(NOBU, r ? '……我不認識這個人。' : '又左。你又跑太前面了。');
      if (r) { var i = await a.ask(['把首級丟進泥田裡，走掉', '「那，下次再讓您看看。」', '什麼也不說，把頭低得更低']); await a.say(KATSU, ['喂！那可是首級啊！……算了。走，喝酒去。', '……這小子。真有你的。', '（拍了拍你的背）他剛剛，看了你三次。我數的。'][i]); a.aff(KATSU, 20); a.abil('武力', 4); } else a.aff(NOBU, 10); a.fame(w ? 10 : 4); a.skill('槍術', 10); a.merit(30);
    } },
    { id: 't_mori', t: '砍頭足立', y: [1561, 5, 1562, 12], k: 1, dead: gone(NOBU), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '美濃森部。齋藤家有個怪力的武士，專門砍人頭，大家叫他「砍頭足立」。'); await a.say(ADACHI, '又來一個？長得挺高的。頭，應該也很重。'); var i = await a.ask(['「你數錯了。今天要少一顆的，是你那邊。」', '不說話，把槍放低', '「等一下。我鞋帶掉了。」'], '你的臉頰上，插著一支箭。你沒有空拔。'); if (i === 2) await a.say(ADACHI, '……啊？'); var w = await a.fight({ n: i === 2 ? 2 : 3, lv: 3, name: '砍頭足立' });
      await a.say(NOBU, w ? '……頸取足立的首級？你的臉怎麼了？（停了很久）又左。這種人，一個就抵得過一座城。' : '你站都站不穩了，還要去？……夠了，又左。夠了。'); await a.say(NOBU, '從明天起，照常來上班。'); a.aff(NOBU, 30); a.fame(w ? 12 : 5); a.rank(3); a.merit(60); a.abil('武力', 4); await a.say('', '回到家，阿松替你把箭拔了出來。她哭著罵你，罵了一整個晚上。那是你這輩子，聽過最好聽的話。'); if (w) a.feat(['sg_t_mori', '槍之又左', '打敗了砍頭足立，回到了主公身邊。']);
    } },
    { id: 't_soro', t: '算盤', y: [1562, 1, 1569, 9], k: 0, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.cg('life_toshiie_abacus', '你買了一個算盤。整個織田家，會隨身帶算盤的武士，只有你一個。'); await a.say(HIDE, '（從隔壁的矮牆探出頭來）又左！借我一點味噌！……咦，那是什麼？'); await a.say(MATSU, '他說，沒有錢的時候，世上的人會變得很可怕。所以他要學會數錢。'); var i = await a.ask(['「不借。上個月的還沒有還。」', '「拿去。寧寧還好嗎？」', '「來，我教你打算盤。」']); await a.say(i === 1 ? NENE : HIDE, ['欸！我們是什麼交情！……好啦，我用魚還。昨天釣的。', '（也探出頭來）很好！他今天又把草鞋弄丟了！', '（學了三下）不行，我的頭開始痛了。這個，你幫我記著吧。一輩子。'][i]); a.aff(HIDE, 25); a.aff(NENE, 15); a.abil('政治', [6, 3, 5][i]); a.aff(MATSU, 10); if (i === 0) a.gold(80);
    } },
    { id: 't_ara', t: '荒子的門', y: [1569, 10, 1571, 12], k: 0, dead: gone(NOBU), bg: 'bg_council_jp', go: async function (a) {
      await a.say(NOBU, '荒子的家督，換又左來當。利久身體不好，又沒有親生的兒子。就這樣。'); await a.say('', '你從沒有開口要過。大哥利久打開城門，把鑰匙交給你。他的養子慶次，靠在門邊，咬著一根草。'); await a.say(TOSHIH, '又左，恭喜你。灶台的左邊有點漏水，要記得修。'); await a.say(KEI, '叔父。這扇門，你要好好關啊。'); var i = await a.ask(['「大哥，你留下來。我們一起住。」', '「慶次。你要恨，就恨我。」', '跪下來，對大哥磕了一個頭']); await a.say(i === 1 ? KEI : TOSHIH, ['……有客人的時候，總得有人先走。沒關係，我一直想去看看別的地方。', '恨？我最怕麻煩了。……不過，我會記得這扇門。', '傻瓜。起來。當家的人，不要隨便跪。'][i]); a.aff(KEI, [15, 10, 20][i]); a.abil(['魅力', '統御', '魅力'][i], 5); a.rank(4); a.v().ara = 1;
    } },
    { id: 't_fuchu', t: '三個人的府中', y: [1575, 8, 1578, 12], k: 31, need: function (s) { return V7Kuni.myFac(s) === -1 ? '你已經有自己的領地了。' : ''; }, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('sc_ikko', '越前的一揆，燒了一整年。等火熄了，街上安靜得可怕，連狗都不叫。'); await a.say(NOBU, '（信）越前交給權六。又左、內藏助、光治，你們三個在府中。幫他。也看著他。'); await a.say(NARI, '「也看著他」，是什麼意思？'); await a.say(FUWA, '意思是，也有人在看著我們。'); await a.say(KATSU, '（大步走進來）什麼看不看的！喝酒！'); var i = await a.ask(['「老爹，我先敬你。」', '「內藏助，我們比比，誰的領地先有米吃。」', '一個人去看田']);
      await a.say([KATSU, NARI, '村民'][i], ['（一口喝乾）你這小子。當年在主公面前擋刀，擋對了。', '好啊！輸的人，當眾叫對方大哥！', '……大人。您是第一個，走進田裡沒有騎馬的。'][i]); a.aff(i === 1 ? NARI : KATSU, 25); a.abil(['魅力', '政治', '政治'][i], 5); a.castle(31); a.fame(5);
    } },
    { id: 't_noto', t: '能登的海', y: [1581, 8, 1582, 5], k: 32, bg: 'bg_port_jp', go: async function (a) {
      await a.say('', '四十四歲，你得到了一整個國。站在小丸山上，海從三面圍過來，亮得刺眼。'); await a.say(MATSU, '以前我們住的房子，連下雨都要排著碗接水。……這裡，有好多屋頂喔。'); await a.say(MURAI, '主公，港口、鹽田、寺廟，先看哪一個？'); var i = await a.ask(['「鹽田。今年先借米給燒鹽的人。」', '「港口。讓船願意停下來。」', '「先吃飯。這裡的魚，看起來很好吃。」']); if (i === 0) pay(a, 100); await a.say(i === 2 ? MATSU : MURAI, ['……借米？不收利息？那，他們明年會把最好的鹽送來。', '那就別收停船的稅。……您的算盤，今天怎麼響得這麼小聲？', '你啊。一國之主了，還是先想到肚子。'][i]); a.gold([0, 200, 50][i]); a.abil(['政治', '政治', '魅力'][i], 6); a.fame(6); a.feat(['sg_t_noto', '一國之主', '從漏雨的長屋，走到了能登的海邊。']);
    } },
    { id: 't_shizu', t: '老爹與猴子', y: [1583, 3, 1583, 12], k: 11, dead: function (s) { return !alive(s, KATSU) || !alive(s, HIDE); }, bg: 'bg_council_jp', go: async function (a) {
      await a.cg('chr_shizu', '餘吳湖。你的陣，在柴田老爹的後面。對岸那一邊，是住在隔壁的猴子。'); await a.say('', '沒有人問你要站哪一邊。大家都以為，你已經決定了。'); var i = await a.ask(['收兵，回府中去', '「老爹。我留下來替你斷後。」', '騎馬到兩軍中間，坐下來'], '前面的喊殺聲，亂了。佐久間正在往後退。');
      if (i === 0) { await a.say('', '你的旗一動，後面的人全都動了。你沒有回頭。'); await a.say(KATSU, '（深夜，府中城門前）又左。借我一碗湯泡飯。'); await a.say('', '他吃得很快，像從前一樣。吃完，擦了擦嘴。'); await a.say(KATSU, '你跟猴子，從年輕時就要好。別管我了，去他那邊吧。……這個給你。（他把你女兒的人質文書，還給了你）'); a.aff(HIDE, 30); a.abil('智力', 5); a.v().shizu = 1; } else if (i === 1) { var w = await a.fight({ n: 6, lv: 4, name: '羽柴的追兵', mates: mates(a.s, [KATSU]) }); await a.say(KATSU, w ? '哈哈！老子這輩子，沒有看錯人！' : '夠了！又左！你還有老婆孩子！回去！'); a.fame(w ? 15 : 8); a.abil('武力', 5); a.v().shizu = 2; if (w) a.feat(['sg_t_shi', '不走的人', '在賤岳，留到了最後。']); } else { await a.say('', '戰場上忽然多了一個坐著的人。兩邊的前鋒都停下來看。'); await a.say(HIDE, '（遠遠地大喊）又左——！你在幹嘛——！'); await a.say('me', '（大喊）腿——痠——了——！'); await a.say('', '仗還是打了下去。但是那天，兩邊都少死了很多人。'); a.abil('魅力', 7); a.fame(10); a.v().shizu = 3; }
      await a.say(HIDE, '（單獨一個人，沒有帶刀，走到府中城下）阿松——！有飯嗎——！我餓了——！'); await a.say(MATSU, '……進來吧。鞋子脫好。'); a.move('豐臣家', 5); a.aff(HIDE, 10);
    } },
    { id: 't_sue', t: '末森的雪白銀子', y: [1584, 9, 1585, 8], k: 32, dead: gone(NARI), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '半夜。佐佐成政的一萬五千人，包圍了末森城。城裡只有五百，守將是奧村。'); await a.say(MATSU, '（把一個袋子丟在你面前，嘩啦一聲）平常叫你多養些兵，你說要存錢。現在好了。叫這些銀子拿槍去打仗吧！'); var i = await a.ask(['抓起槍就走', '「……我錯了。」跪著把銀子撿起來，分給士兵', '「妳先罵完。我穿鞋。」']); if (i === 1) { pay(a, 200); a.abil('統御', 4); } await a.say(MATSU, ['慢著！頭盔！頭盔沒戴！', '……（別過頭去）早一點這樣，多好。', '罵完了！快去！……活著回來！'][i]); await a.cg('sc_odaka', '兩千五百人，摸黑趕路。天還沒有亮，海風蓋過了腳步聲。');
      var w = await a.fight({ n: i === 1 ? 4 : 5, lv: 4, name: '佐佐的兵', mates: [] }); await a.say(OKU, w ? '……主公。您比我算的，早到了一個時辰。水缸，剛好見底了。' : '城還在！主公！城還在！'); await a.say(NARI, '（隔著戰場，舉起了槍）又左！這次，算你贏！'); a.fame(w ? 14 : 6); a.abil('武力', 3); a.merit(50); if (w) a.feat(['sg_t_sue', '銀子拿不動槍', '天亮以前，救下了末森城。']); await a.say('', '從那天起，你還是愛打算盤。只是每次打，都會看一下老婆的臉色。');
    } },
    { id: 't_oda', t: '山裡的年輕人', y: [1590, 5, 1590, 12], k: 14, dead: gone(MASA), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.cg('chr_ichijo', '你走上小田原的山路。山裡關著一個遲到了兩個月的年輕人，太閤要你去問罪。'); await a.say(MASA, '前田大人。問完了以後，可以請您幫我一個忙嗎？我想學茶。利休大人，不是也在嗎。'); await a.say('me', '……你可能明天就會死。'); await a.say(MASA, '所以，才要趕快。'); var i = await a.ask(['大笑，替他去說情', '「我年輕的時候，也差點被砍頭。」', '「你的隻眼，看得見我在生氣嗎？」']); await a.say(MASA, ['……（鬆了一口氣，手心全是汗）', '真的？……您做了什麼？……殺了主公的茶坊主？哈哈哈！', '看得見。也看得見，您在忍著笑。'][i]); a.aff(MASA, 30); a.abil('外交', 5); a.fame(5); await a.say('me', '（太閤殿下，這個年輕人，跟我們以前，好像啊。）');
    } },
    { id: 't_kei', t: '冷水澡', y: [1590, 8, 1592, 12], k: 32, dead: gone(KEI), bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say(KEI, '叔父。我以前太不懂事了，想請您喝茶賠罪。今天冷，我先給您燒了熱水，請洗個澡。'); await a.say('', '這孩子，終於長大了。你感動得差點掉眼淚，脫了衣服，跳進澡盆。'); await a.say('', '水，冰的。'); var i = await a.ask(['「慶次——！！」', '……坐著，泡完它', '光著身子追出去']); await a.say('', ['他早就騎上了你最好的那匹馬，松風，跑出了城門。遠遠地，還聽得見他的笑聲。', '你泡了一刻鐘。牙齒一直打顫。然後，你自己笑了起來，笑得停不下來。', '半個金澤的人，都看見了。這件事，傳了一百年。'][i]); await a.say(MATSU, i === 2 ? '……衣服。' : '他走了？……你其實，早就知道他會走吧。'); a.abil('魅力', 5); a.aff(KEI, i === 1 ? 30 : 15); a.fame(i === 2 ? 5 : 2);
    } },
    { id: 't_dai', t: '抱著秀賴的人', y: [1598, 8, 1599, 1], k: 10, bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '猴子死了。他最後一次見你的時候，把你的手握得很緊，說：又左，那孩子就交給你了。'); await a.cg('sc_shogun', '新年，大坂城。所有的大名都跪著。你坐在最前面，把六歲的秀賴抱在膝蓋上。你的背很痛，但是沒有人看得出來。'); await a.say(HIDEYORI, '……爺爺，你的手在抖。'); var i = await a.ask(['「因為爺爺太高興了。」', '「抓緊一點，爺爺就不抖了。」', '「來，爺爺教你打算盤。」']); await a.say(HIDEYORI, ['（咯咯地笑了）', '（兩隻小手，把你的手指抓住了）', '一、二、三……爺爺，三的後面是什麼？'][i]); a.abil(['魅力', '魅力', '政治'][i], 5); a.fame(8); var j = await a.ask(['把清正和三成，叫到同一間屋子裡', '「先把家康盯住。別的，再說。」'], '下面的人，已經分成了兩邊。誰也不看誰。');
      if (j === 0) { await a.say(MITSU, '……'); await a.say(KIYO, '……'); await a.say('me', '你們兩個，小時候在長濱，一起偷吃過我家的醬菜。阿松記得很清楚。'); await a.say(KIYO, '……那是石田帶頭的。'); await a.say(MITSU, '是你。'); a.aff(KIYO, 20); a.aff(MITSU, 20); a.abil('外交', 5); a.v().heal = 1; } else a.abil('統御', 4);
    } },
    { id: 't_fushi', t: '被子底下', y: [1599, 1, 1599, 8], k: 8, dead: gone(IEY), bg: 'bg_council_jp', go: async function (a) {
      await a.say('', '家康偷偷跟大名們結親家，違反了太閤的規矩。你撐著病去伏見找他理論，各自寫了誓書。現在，他來回訪了。'); await a.say(TOSHIN, '父親，都準備好了。'); await a.say('me', '（……準備什麼？你看懂我的意思了嗎，兒子？）'); await a.say(IEY, '大納言大人，您氣色好多了。'); var i = await a.ask(['「我死以後，肥前守就拜託你了。」', '把手伸進被子裡，摸到了刀', '「家康。你也老了。我們都老了。」'], '你的被子底下，藏著一把沒有鞘的刀。');
      if (i === 1) { await a.say(IEY, '……被子裡，很冷吧。'); await a.say('', '他坐得離你很近，近得只要一伸手就夠。他沒有往後退。你握著刀柄，握了很久。'); var j = await a.ask(['把手拿出來，空的', '拔刀']); if (j === 1) { var w = await a.duel(IEY); await a.say('', w ? '血濺在紙門上。你跪在地上喘氣，聽見外面，全日本都站了起來。' : '你的刀，掉在了榻榻米上。他把它撿起來，輕輕放回你的手裡。'); if (w) { a.dead(IEY); a.fame(-10); a.abil('武力', 5); a.feat(['sg_t_ie', '最後一槍', '在病床上，殺了德川家康。']); a.v().kill = 1; } else await a.say(IEY, '……今天的事，我沒有看見。請好好休息。'); return; } await a.say('', '他走了以後，你把刀拿出來，丟給利長。'); await a.say('me', '你剛才，要是看懂了我的眼色……算了。你是個好孩子。'); } else await a.say(IEY, i ? '……是啊。年輕的時候，我在三方原嚇得拉了一褲子。您呢？' : '……（低下頭，很久沒有抬起來）是。'); a.abil(i === 2 ? '魅力' : '外交', 5); a.aff(IEY, 10);
    } },
    { id: 't_end', t: '阿松縫的壽衣', y: [1599, 3, 1600, 6], k: null, bg: 'bg_teahouse_jp', go: async function (a) {
      await a.say(MATSU, '你年輕的時候，殺了很多人。我縫了一件經文的衣服給你，穿著去吧，別下地獄。'); var i = await a.ask(['「我殺的，沒有一個是沒道理的。我不穿。」', '「妳縫的？那，我穿。」', '「地獄啊。那裡有很多老朋友。」'], '桌上，算盤還擺著。最後一筆帳，是你自己算的。');
      await a.say(MATSU, ['……你就是這樣，嘴硬了一輩子。（還是把衣服，蓋在了你身上）', '……好看。比你穿鎧甲，好看多了。', '老爹、猴子、信長大人……你們可別，又打起來了。'][i]); await a.say('me', i === 2 ? '我會帶著先去的人，把閻王的牛頭馬面，好好整頓一下。' : a.v().ko ? '……欸，阿松。那年討回來的笄，還在嗎？' : '……欸，阿松。那年的笄，後來到底找到了沒有？'); if (i !== 2) await a.say(MATSU, '在我這裡。一直都在我這裡。'); a.aff(MATSU, 20); a.fame(12); a.feat(['sg_t_end', '百萬石的算盤', '帳，一文也沒有算錯。']); a.end(['end_toshiie', '百萬石', a.v().heal ? '前田利家走後，清正和三成一起來送他。兩個人站在門口，誰也沒有先走。後來的事，也許會有一點點不一樣。' : '前田利家走後的那個晚上，大坂城裡就有人穿上了鎧甲。大家這才發現，原來一直以來，是他一個人把門關著的。']);
    } }
  ]);
})();
