/* v7.84 主命現場：接了主命，畫面上有主命牌；點了就到現場（全螢幕）辦事，每五天遇到一種狀況、選一個做法。
 * 種類：WORK 型（SIT 有狀況題，進度累積）、潛入型（INF：四重關卡＋警戒）、跑地方型（survey 探行情、ship 運貨、deal 招攬主顧、envoy、rice、gun、sea、siege）。
 * 主命本身存在 flags.meirei（由 v7_axis.js 建立與評價），現場狀態：m.sit 目前狀況、m.last 上一手的結果、m.st／m.al 潛入階段與警戒。
 * 選項格式 [說法, 能力, 技藝, 難度, 成功的話, 失敗的話]；能力寫 '$數字' 表示花錢，一定辦成。CSS 前綴 vt-。 */
(function () {
  'use strict';
  var G, R, T, ov = null, view = 0, IM = {}, tick = 0, A2 = '../assets/art2/', BG = '../assets/bg/';
  function $(i) { return document.getElementById(i); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function Q(k) { return T.K().by[k]; }
  function kn(k) { return T.kn(k); }
  function here(s) { return T.here(s); }
  function face(id) { return id && V7Axis.face(id); }

  /* ================= 工作型主命：狀況題 ================= */
  var W = {
    till: { n: '開墾新田', a: '政治', s: '開墾', who: ['老農', 'farmer_m_elder'], t: '把城外荒地開成水田', S: [
      ['掘到一半，土裡露出一塊牛一樣大的石頭。', ['帶頭用槓木把石頭撬開', '武力', '開墾', 55, '眾人齊聲一喊，大石滾下了坡。', '石頭紋絲不動，還斷了兩根槓木。'], ['把水路改個彎，繞過去', '智力', '算術', 60, '改過的水路反而更順，老農直點頭。', '彎拐得太急，水全漫到隔壁田裡。'], ['多雇十名石工', '$25', '', 0, '石工半天就把它敲成了石料。', '']],
      ['上游的村子不肯放水，兩村人拿著鋤頭對峙。', ['當場立下輪流用水的規矩', '政治', '交涉', 60, '兩村按了手印，水閘開了。', '誰先誰後吵到天黑，還是沒放水。'], ['請兩村村長喝酒', '魅力', '交涉', 55, '幾杯下肚，兩人原來是同一年當兵的。', '喝到一半又吵了起來。'], ['站到中間，誰動手先過我這關', '武力', '武藝', 65, '沒人敢先動，事情就這樣過去了。', '場面鎮住了，人心卻散了。']],
      ['連日大雨，剛築好的田埂開始滲水。', ['冒雨帶人堆土袋', '統御', '開墾', 55, '守了一夜，田埂保住了。', '塌了一段，得從頭來過。'], ['先挖洩水溝，把水引走', '智力', '開墾', 60, '水順著溝走了，田一點事也沒有。', '溝挖得太淺，水還是漫了出來。']],
      ['幾戶流民蹲在田邊，問能不能留下來做工。', ['分給田地，免第一年的租', '政治', '開墾', 50, '多了十幾雙手，進度一下快了。', '分得不清不楚，老住戶不高興了。'], ['先給一頓飽飯再說', '$20', '', 0, '吃飽的人幹起活來不要命。', '']],
      ['天氣正好，大家都等你發話。', ['分成兩班，比誰開得多', '統御', '開墾', 55, '兩班人較上了勁，天黑還不肯收工。', '為了搶快，田埂歪得像蛇。'], ['照老農教的，一塊一塊來', '政治', '開墾', 35, '不快，但每一塊都平整。', '老農搖頭，說這塊得重做。']]] },
    trade: { n: '振興市集', a: '智力', s: '算術', who: ['市集總管', 'merchant_m_rich'], t: '招商、定度量衡，讓市集熱鬧起來', S: [
      ['兩個攤商為了路口的位置大打出手。', ['重畫攤位，抽籤決定', '政治', '算術', 55, '抽籤公道，誰都沒話說。', '抽到角落的人把籤筒摔了。'], ['把兩人拉開，一人罰掃街三天', '武力', '武藝', 50, '街掃得乾乾淨淨，也沒人再鬧事。', '兩人不服，揪了各自的同鄉來。'], ['勸他們合成一家', '魅力', '交涉', 65, '兩攤併一攤，成了市集最大的店。', '兩人異口同聲說不可能。']],
      ['外地商隊抱怨這裡的斗比別處小。', ['當眾校正升斗，刻上官印', '智力', '算術', 55, '商隊放心了，說下個月還來。', '校到一半發現官斗也不準，鬧了笑話。'], ['免他們三天的攤錢賠不是', '$25', '', 0, '商隊當場把整車貨都卸了下來。', '']],
      ['有人在市集上賣假的京都絹布。', ['混進人群，當場人贓俱獲', '智力', '交涉', 60, '抓得漂亮，圍觀的人鼓起掌來。', '人跑了，只留下一筐假貨。'], ['貼出告示，教人怎麼分真假', '政治', '禮法', 50, '真貨反而賣得更好了。', '告示貼完，沒幾個人看得懂。']],
      ['下雨天，市集冷冷清清。', ['請傀儡戲班來搭棚', '魅力', '茶道', 55, '戲棚前擠滿了人，攤子跟著開張。', '戲班嫌錢少，唱了一段就走。'], ['蓋一排遮雨的長棚', '$30', '', 0, '從此雨天也有人來擺攤。', ''], ['挨家挨戶去請攤商回來', '外交', '交涉', 55, '走了一整天，請回來十幾家。', '門是敲開了，人沒請動。']]] },
    wall: { n: '修築城防', a: '統御', s: '鍛冶', who: ['石匠頭目', 'carpenter_m_young'], t: '加高石垣、疏浚城壕', S: [
      ['新運來的石頭大小不一，石匠問怎麼疊。', ['大石打底，小石塞縫', '智力', '鍛冶', 55, '咬得死緊，推都推不動。', '疊到第三層就歪了。'], ['照老法子，一塊塊鑿平', '統御', '鍛冶', 40, '慢歸慢，城牆筆直。', '鑿壞了一堆石料。']],
      ['一段石垣昨夜塌了，沒人敢靠近。', ['第一個走過去搬石頭', '武力', '鍛冶', 50, '看你動手，工人一個個跟了上來。', '又塌了一塊，差點砸到人。'], ['重算角度，底下多埋一層木樁', '智力', '算術', 60, '這次連石匠頭目都說穩。', '木樁埋淺了，還是往外傾。'], ['重金請近江的石工來', '$35', '', 0, '人家一看就知道毛病在哪。', '']],
      ['工人說工錢拖了三天，今天不幹了。', ['把話說開，約好日子發', '魅力', '交涉', 55, '眾人信你一回，拿起了傢伙。', '「上次也是這麼說的。」'], ['先掏自己的錢墊上', '$30', '', 0, '錢一到手，敲石頭的聲音又響了。', ''], ['分成六隊，先完工的先領', '統御', '兵法', 60, '六隊人搶著幹，一天抵三天。', '各隊搶石料，吵成一團。']],
      ['護城壕挖到一半，湧出了地下水。', ['順勢引河水進來，改成水壕', '智力', '開墾', 60, '因禍得福，多了一道水壕。', '水引過頭，淹了工寮。'], ['輪班舀水，搶在雨季前挖完', '統御', '開墾', 55, '三班人輪著來，趕上了。', '舀得沒有湧得快。']]] },
    drill: { n: '操練兵卒', a: '統御', s: '兵法', who: ['足輕小頭', 'guard_m_mid'], t: '把新募的兵練成能上陣的隊伍', S: [
      ['新兵的鐵砲舉得東倒西歪。', ['一個個糾正，練到手抬不起來', '統御', '武藝', 50, '太陽下山時，槍口成了一條線。', '倒了七、八個，剩下的在偷懶。'], ['親自下場，一人對十人', '武力', '武藝', 60, '十支槍全被你挑飛，再沒人敢鬆懈。', '你一時大意，被新兵絆了一跤。']],
      ['兩隊人在伙房為了飯打架。', ['罰全隊跑山，你跑在最前面', '統御', '武藝', 50, '跑完回來，兩隊人稱兄道弟。', '跑到一半散了一半。'], ['改了規矩，操練贏的先吃', '智力', '兵法', 55, '從此操練比打仗還認真。', '輸的那隊餓著肚子鬧事。'], ['加一頓肉', '$25', '', 0, '吃了肉，什麼仇都忘了。', '']],
      ['有人說隔壁國的騎馬隊像潮水一樣，兵卒聽得臉都白了。', ['教他們立槍衾，親身站在最前排', '統御', '兵法', 55, '馬衝到槍尖前停住了，眾人歡呼。', '馬一衝，隊伍就散了。'], ['講自己上陣的故事', '魅力', '兵法', 50, '故事說完，沒人怕了。', '說得太精彩，他們更怕了。']],
      ['夜裡下起大雪，要不要照常操練？', ['照常，雪夜行軍', '統御', '兵法', 60, '走完全程，這群人像換了個樣子。', '凍傷了好幾個。'], ['改在屋裡認旗號、學鼓點', '智力', '兵法', 45, '隔天一聽鼓聲，隊伍動得整整齊齊。', '一屋子人睡倒了一半。']]] },
    patrol: { n: '巡邏緝盜', a: '武力', s: '武藝', who: ['捕吏', 'hunter_m_mid'], t: '肅清領內盜賊，安定人心', S: [
      ['山道上有新的腳印，一路往竹林裡去。', ['沿著腳印追', '武力', '武藝', 55, '在溪邊追上三個賊，一個都沒跑掉。', '是個圈套，竹林裡飛出了石頭。'], ['繞到前面等他們出來', '智力', '兵法', 60, '賊人自己走進了口袋。', '等了一夜，什麼也沒等到。']],
      ['村民支支吾吾，像是知道些什麼。', ['坐下來喝碗粥，慢慢問', '魅力', '交涉', 50, '老人嘆口氣，說出了賊窩在哪。', '粥喝完了，話還是沒問出來。'], ['保證沒人敢報復', '統御', '禮法', 55, '第二天，有人在你門縫塞了張圖。', '「大人走了以後呢？」'], ['懸賞', '$30', '', 0, '賞格一貼，傍晚就有人來領。', '']],
      ['賊窩就在眼前，裡面有二十多人。', ['趁夜放煙，逮一個算一個', '智力', '兵法', 60, '煙一起，賊人自己跑出來投降。', '風向轉了，嗆到的是自己人。'], ['踹開大門', '武力', '武藝', 65, '頭目還沒拔刀就被你按在地上。', '對方人多，只好先退。']],
      ['抓到的賊原來是交不起年貢的農夫。', ['放他回去，欠的年貢你去說', '政治', '交涉', 55, '他帶著全村的人來幫你認路。', '上頭不肯，你兩面不是人。'], ['讓他當嚮導將功折罪', '統御', '兵法', 50, '他對每條小路都熟得很。', '走到半路，他溜了。']]] },
    shop: { n: '重整店面', a: '政治', s: '算術', who: ['番頭・宗右衛門', 'innkeeper_m_mid'], bg: A2 + 'bg/bg_merchant_jp.webp', t: '替商號照看分店，把帳面做起來', S: [
      ['帳本和庫房對不起來，少了二十匹布。', ['一筆一筆重算', '智力', '算術', 55, '原來是送貨時記錯了店名，布還在。', '算到天亮，還是差二十匹。'], ['把夥計一個個叫來聊聊', '魅力', '交涉', 60, '小學徒哭著說出是誰搬走的。', '沒人承認，店裡氣氛更差了。']],
      ['對面開了一家新店，賣得比我們便宜。', ['抬高品質，專做熟客', '政治', '茶道', 60, '講究的客人全留下了。', '熟客笑笑，走進了對面。'], ['找到同一個貨主，一次包下他的貨', '外交', '交涉', 60, '對面隔天就斷貨了。', '貨主兩邊抬價，誰也沒佔到便宜。'], ['跟著降價，撐過這個月', '$35', '', 0, '對面撐不住，先掛了休息的牌子。', '']],
      ['有位武家夫人嫌布料花色老氣。', ['連夜請染坊做出新花樣', '智力', '算術', 55, '這花樣三天就傳遍了城下。', '染出來的顏色像泥巴。'], ['陪她喝茶，聽她說京裡流行什麼', '魅力', '茶道', 50, '她帶了七、八位夫人再來。', '茶涼了，她也走了。']],
      ['年節將近，店裡堆滿了人。', ['分出隊伍，熟客另開一門', '統御', '算術', 50, '一天做了平常十天的生意。', '兩邊排錯隊，罵聲一片。'], ['自己站到櫃台前吆喝', '魅力', '交涉', 45, '聲音傳了三條街。', '喊啞了嗓子，客人反而被嚇跑。']]] },
    genin: { n: '教練下忍', a: '武力', s: '忍術', who: ['下忍・小夜', 'ronin_f_young'], bg: BG + 'ninja.jpg', night: 1, t: '帶里中的年輕人練身手，選出能出任務的人', S: [
      ['幾個孩子卡在崖壁一半，不敢再上。', ['爬到他們旁邊，一步一步教', '魅力', '忍術', 50, '最後一個上來的，笑得最大聲。', '有人腳滑，全隊只好退回去。'], ['在崖頂點一炷香，香盡就關門', '統御', '忍術', 60, '香還剩一截，人全到齊了。', '香盡了，一個也沒上來。']],
      ['水遁練習，有人撐不到二十下就冒頭。', ['教他們用竹管換氣的訣竅', '智力', '忍術', 55, '湖面上一整刻鐘沒有動靜。', '竹管進水，嗆成一片。'], ['自己先潛下去做給他們看', '武力', '忍術', 55, '你上來時，岸上的人都以為你沉了。', '憋過頭，被徒弟撈了上來。']],
      ['今晚的考題：從你身上偷走一枚鈴鐺。', ['全力閃避，不放水', '武力', '武藝', 60, '天亮前，終於有個孩子碰到了鈴鐺。', '全員掛彩，沒人學到東西。'], ['故意露一個破綻，看誰發現', '智力', '忍術', 55, '最安靜的那個孩子看出來了。', '破綻太明顯，大家以為是陷阱。']],
      ['有個孩子說他不想殺人。', ['告訴他，忍者最好的差事是沒人死的那種', '魅力', '交涉', 50, '他成了隊裡最會打探消息的人。', '他沒有說話，隔天沒來。'], ['讓他改學醫藥與火藥', '政治', '醫術', 55, '他配的藥救了三個同伴。', '他把藥房燒了個洞。']]] },
    escort: { n: '海上警固', a: '統御', s: '水軍', who: ['商船船主', 'merchant_m_rich'], bg: BG + 'pirate.jpg', t: '護送插著我方旗號的商船過海', S: [
      ['起霧了，前面聽得見浪打礁石的聲音。', ['落帆，拿長竿探著走', '統御', '水軍', 50, '船身擦著礁石過去，一塊板都沒掉。', '撞了一下，只好停下補漏。'], ['聽浪聲認路', '智力', '水軍', 60, '你指哪，舵手就往哪，霧散時已過了險處。', '聽錯了方向，繞了一大圈。']],
      ['三艘沒掛旗的快船從島後面轉出來。', ['迎上去，搶先跳幫', '武力', '武藝', 60, '對方頭目還沒站穩，就被你踢下海。', '對方散開繞過你，搶走了一艘船的貨。'], ['掛出大旗，擂鼓', '統御', '兵法', 55, '一看旗號，三艘船掉頭就走。', '對方笑了，照樣靠過來。'], ['丟幾箱酒給他們', '$30', '', 0, '對方收了酒，還順便指了條近路。', '']],
      ['風停了，船隊動不了，船主急得跳腳。', ['全員下槳', '統御', '水軍', 50, '號子一喊，船又走了起來。', '划到手起泡，也沒走多遠。'], ['找到外海的潮流', '智力', '水軍', 60, '潮水把整隊船送了出去。', '潮流往回走，白費一天。']],
      ['有條小船載著逃難的一家人，求你帶一程。', ['讓他們上船', '魅力', '交涉', 45, '那家的老爺子原來是老舵手。', '船主抱怨了一路。'], ['分他們水和米，指好方向', '政治', '禮法', 50, '後來沿岸都在傳你的名聲。', '他們走錯了方向，你又回頭去找。']]] },
    toll: { n: '收帆別錢', a: '外交', s: '交涉', who: ['水手・阿吉', 'dockworker_m_mid'], bg: BG + 'dlg_port.jpg', t: '在自家海口向過路的船收帆別錢，發給過所旗', S: [
      ['一艘大船說他們是替將軍家送貨的，不付錢。', ['請他把將軍家的文書拿出來看', '智力', '禮法', 55, '他翻了半天翻不出來，乖乖付了雙份。', '文書是真的，只好賠禮放行。'], ['把船橫在他前面', '武力', '水軍', 60, '他看看你的船，嘆口氣掏錢。', '他撞了過來，跑了。']],
      ['小漁船排了一長列，人人只有幾文錢。', ['漁船一律免錢，換他們當眼線', '政治', '交涉', 50, '從此哪來的船，你比誰都先知道。', '商船也換上漁網，裝成漁船。'], ['改收魚', '智力', '算術', 50, '今晚全寨加菜，剩下的還賣了錢。', '魚太多，臭了半個港。']],
      ['有船想趁夜偷偷溜過去。', ['在水道拉起繩索和鈴鐺', '智力', '水軍', 55, '鈴聲一響，抓個正著。', '網到的是自己人。'], ['帶小早船整夜巡著', '武力', '水軍', 55, '堵到兩艘，罰了三倍。', '跑了一整夜，跟丟了。']],
      ['老主顧說今年生意難做，想打個折。', ['一次付一年的，算他八成', '外交', '算術', 50, '他當場付清，還介紹了三家來。', '他說要回去想想，然後就沒消息了。'], ['陪他喝到天亮', '魅力', '交涉', 55, '他說交你這個朋友，錢照付。', '酒錢比帆別錢還多。']]] },
    seadrill: { n: '水軍操練', a: '統御', s: '水軍', who: ['老船頭', 'fisherman_m_mid'], bg: BG + 'pirate.jpg', t: '操練船隊，讓各船進退如一', S: [
      ['槳手快慢不一，船在原地打轉。', ['站在船頭敲鼓打拍子', '統御', '水軍', 50, '鼓點一穩，船像箭一樣出去。', '你自己先敲亂了。'], ['把會唱歌的排到最前面', '魅力', '水軍', 50, '號子一起，槳就齊了。', '唱得太好聽，大家都停下來聽。']],
      ['練習跳幫，有人在船舷邊發抖。', ['先跳給他們看', '武力', '武藝', 55, '你一落地，後面的人全跟上來。', '你掉進了海裡，笑聲一片。'], ['先在沙灘上架木板練', '智力', '兵法', 50, '練熟了再上船，沒一個落水。', '沙灘上人人會，上了船照樣抖。']],
      ['焙烙火矢老是丟不準。', ['教他們等船身抬到最高再出手', '智力', '砲術', 60, '十發中了八發。', '差點燒了自己的帆。'], ['贏的人今晚喝酒', '$25', '', 0, '為了酒，人人都成了神射手。', '']],
      ['天色變了，老船頭說晚上會有大風。', ['趁風練一次夜航', '統御', '水軍', 65, '敢在這種夜裡出海的，方圓百里只有你們。', '兩艘船撞在一起。'], ['收船入灣，檢查每一根繩子', '政治', '水軍', 45, '第二天，別家的船沉了，你們一艘沒少。', '漏看了一根，斷了桅杆。']]] }
  };

  /* ================= 潛入型主命 ================= */
  var STG = ['城外', '外郭', '二之丸', '本丸', '得手', '天守', '全身而退'];
  var INF = {
    spy: { n: '敵國偵察', aim: '摸清城防與兵力', got: '你把城裡的守備一一記在心裡。', deep: '再進天守，抄一份軍役帳' },
    steal: { n: '竊取密書', aim: '偷出家老櫃中的密書', got: '密書到手，封蠟還是熱的。', deep: '連天守裡的回函也一起拿' },
    burn: { n: '夜襲火計', aim: '燒掉城中的糧倉', got: '火舌竄上屋頂，半座城都亮了。', deep: '再去點火藥庫' },
    rumor: { n: '散布流言', aim: '讓守軍彼此猜疑', got: '第二天，每個人看旁邊的人都多看了一眼。', deep: '連重臣枕邊也放一封信' }
  };
  var SV = {}, EXT = {}; // v7_task2.js 登記：走訪三地型、自訂型（連場打鬥、登門勸人）
  var WAY = { climb: ['翻牆潛行', '武力', '忍術'], mask: ['喬裝混入', '魅力', '交涉'], lure: ['聲東擊西', '智力', '忍術'], force: ['無聲制伏', '武力', '武藝'] };
  var SEEN = [ // [關卡 0~2, 狀況, 最合適的做法]
    [0, '城門前排著一長列挑夫，門卒正一個個翻看籮筐。', 'mask'], [0, '今晚沒有月亮，東側的石垣長滿了藤蔓。', 'climb'], [0, '門卒只有兩個，一個在打盹。', 'force'], [0, '橋頭的守兵很警覺，河對岸堆著一垛乾草。', 'lure'],
    [1, '伙房的人進進出出，誰也沒注意誰的臉。', 'mask'], [1, '巡邏的火把每隔一會兒就經過一次，屋簷倒是連成一片。', 'climb'], [1, '一隊狗在院子裡走來走去。', 'lure'], [1, '轉角只有一名哨兵，背對著你。', 'force'],
    [2, '今夜有茶會，僧人與茶人陸續入內。', 'mask'], [2, '走廊的地板一踩就響，梁上卻很寬。', 'climb'], [2, '兩名近侍守在門口，不時往馬廄的方向張望。', 'lure'], [2, '走廊盡頭只剩一個佩刀的老武士。', 'force']];
  function infPick(m) { var L = SEEN.filter(function (x) { return x[0] === Math.min(2, m.st); }); m.sit = SEEN.indexOf(L[rnd(L.length)]); }
  function infP(s, w) { var x = WAY[w], m = s.flags.meirei; return clamp(0.2 + T.ab(s, x[1]) / 260 + T.sk(s, x[2]) / 260 + (SEEN[m.sit][2] === w ? 0.28 : 0) - m.al * 0.05 - (m.st >= 4 ? 0.1 : 0), 0.08, 0.95); }
  function infGo(w) {
    var s = G.state, m = s.flags.meirei; if (lock(s)) return;
    if (w === 'wait') { m.al = Math.max(0, m.al - 1); m.last = [1, '你在草叢裡趴了三天。巡邏的腳步慢慢鬆懈下來。警戒 −1']; infPick(m); step(3); return; }
    var ok = Math.random() < infP(s, w), nm = WAY[w][0]; if (WAY[w][2] && Math.random() < 0.6) T.up(s, WAY[w][2]); if (window.V7Life) V7Life.tire(s, 5);
    if (ok) { m.st++; if (w === 'force') m.al = Math.min(2, m.al + (Math.random() < 0.4 ? 1 : 0)); m.prog = m.st <= 4 ? m.st * 25 : 100 + (m.st - 4) * 25; m.last = [1, nm + '成功，' + (m.st === 4 ? INF[m.k].got : m.st >= 6 ? '你帶著所有收穫，消失在夜色裡。' : '你進到了' + STG[Math.min(5, m.st)] + '。')]; if (m.st === 4) effect(s, m, 1); if (m.st === 6) effect(s, m, 2); }
    else { m.al++; m.last = [0, { climb: '瓦片滑落，有人抬頭看了過來。', mask: '「站住，沒見過你。」你編了個理由才脫身。', lure: '沒有人上當，反而多了一隊巡邏。', force: '他倒下前喊了一聲。' }[w] + '警戒 +1']; }
    if (m.al >= 3) return caught(s, m); infPick(m); step(2);
  }
  function caught(s, m) {
    var L = V7Kuni.troops(s, m.kuni, 4), b = L[rnd(L.length)]; m.al = 1; infPick(m); if (!b) { m.st = 0; m.last = [0, '火把從四面圍上來，你跳進城壕才逃脫。']; if (m.prog < 100) m.prog = 0; step(3); return; }
    hide(); V7Grid2.startDuel(G, R, { bId: b.id, done: function (won, flee) {
      var x = G.state.flags.meirei; if (!x) return;
      if (won) x.last = [1, '行跡敗露！' + b.name + '拔刀追來，被你擊退。守軍一時不敢上前。']; else if (flee) { x.st = Math.max(x.st >= 4 ? 4 : 0, x.st - 1); x.last = [0, b.name + '追了三條街，你總算甩掉了他，退回前一處。']; } else { x.st = x.st >= 4 ? 4 : 0; G.state.gold = Math.max(0, G.state.gold - 40); x.last = [0, '你被' + b.name + '拿下，花了 40 貫才贖身，得從頭來過。']; }
      if (x.st <= 4) x.prog = x.st * 25; T.log(x, x.last[1]); T.spend(3); R(); open();
    } });
  }
  function effect(s, m, lv) { // 對那座城造成的影響：之後攻打它時守軍較弱
    if (lv === 2) { s.stats.名望 = clamp(s.stats.名望 + 2, 0, 100); }
    var N = window.V7Nobu && V7Nobu.weaken; if (N) N(s, m.kuni, { spy: { cut: 0.05 * lv }, steal: { mor: 8 * lv }, burn: { food: 0.25 * lv }, rumor: { mor: 12 * lv } }[m.k] || scale(INF[m.k].w, lv)); if (lv === 1 && INF[m.k].fx) m.last[1] += INF[m.k].fx(s, m);
  }
  function scale(w, n) { var o = {}; Object.keys(w || {}).forEach(function (k) { o[k] = w[k] * n; }); return o; }

  /* ================= 建立主命 ================= */
  function near(s, k, n, far) { // 從 k 出發，路程由近到遠
    var L = T.K().kuni.filter(function (q) { return q.i !== k && q.land === Q(k).land; }).map(function (q) { return [q.i, V7Map.days(k, q.i) || 99]; }).sort(function (a, b) { return a[1] - b[1]; }); if (far) L = L.filter(function (x) { return x[1] >= far[0] && x[1] <= far[1]; }); return L.slice(0, n);
  }
  // v8.42 走訪三地要趕得及：挑一圈（含回程）45 天內的，沒有就挑最短的
  function tour3(h, L) {
    var ids = L.map(function (x) { return x[0]; }), d = function (a, b) { return V7Map.days(a, b) || 99; }, C = [];
    for (var i = 0; i < ids.length; i++) for (var j = i + 1; j < ids.length; j++) for (var n = j + 1; n < ids.length; n++) {
      var a = ids[i], b = ids[j], c = ids[n], t = Math.min.apply(0, [[a, b, c], [a, c, b], [b, a, c]].map(function (o) { return d(h, o[0]) + d(o[0], o[1]) + d(o[1], o[2]) + d(o[2], h); })); C.push([t, [a, b, c]]);
    }
    C.sort(function (x, y) { return x[0] - y[0]; }); var ok = C.filter(function (x) { return x[0] <= 45; }); if (ok.length) return ok[rnd(ok.length)][1]; if (C[0][0] <= 55) return C[0][1];
    // 三處相距太遠（中原各城）就只走兩處
    var P = []; for (var u = 0; u < ids.length; u++) for (var v = u + 1; v < ids.length; v++) P.push([d(h, ids[u]) + d(ids[u], ids[v]) + d(ids[v], h), [ids[u], ids[v]]]); P.sort(function (x, y) { return x[0] - y[0]; }); return P[0][1];
  }
  function make(s, k, r) {
    var h = V7Axis.home(s), m = { k: k, prog: 0, goal: 100, merit: 0, log: [], last: null }, t, L;
    if (/^(escort|toll|seadrill)$/.test(k) && s.skills.水軍 == null) s.skills.水軍 = 10 + r * 10;
    if (EXT[k]) { m = EXT[k].make(s, m, r); if (m) m.merit = V7Task2.MER[k] + r * 6; return m; }
    if (W[k]) { m.goal = 90 + r * 20; m.merit = (window.V7Task2 && V7Task2.MER[k] || 50) + r * 6; if (W[k].away) { m.kuni = V7Task2.place(s, W[k].away); if (m.kuni == null) return null; m.text = W[k].n + '：到' + kn(m.kuni) + '，' + W[k].t + '。'; return m; } m.text = W[k].n + '：' + W[k].t + '。'; return m; }
    if (INF[k]) { t = V7Axis.foes(s); if (INF[k].coast) t = t.filter(function (x) { return Q(x).ter === '沿海'; }); var tn = t.filter(function (x) { return (V7Map.days(h, x) || 99) <= 20; }); if (tn.length) t = tn; else t = t.sort(function (x, y) { return (V7Map.days(h, x) || 99) - (V7Map.days(h, y) || 99); }).slice(0, 1); if (!t.length) t = near(s, h, INF[k].coast ? 60 : 8, INF[k].coast ? [2, 20] : [3, 12]).filter(function (x) { return !INF[k].coast || Q(x[0]).ter === '沿海'; }).map(function (x) { return x[0]; }); if (!t.length) return null; m.kuni = t[rnd(t.length)]; m.st = m.al = 0; infPick(m); m.merit = 80 + r * 9; m.text = '潛入' + kn(m.kuni) + '（' + Q(m.kuni).castle + '），' + INF[k].aim + '。'; return m; }
    if (k === 'survey' || SV[k]) { L = near(s, h, 6); if (L.length < 3) return null; m.ks = tour3(h, L); m.done = {}; m.merit = (SV[k] ? V7Task2.MER[k] : 70) + r * 8; m.text = SV[k] ? SV[k].t + '：走訪' + m.ks.map(kn).join('、') + '，' + SV[k].d + '。' : '探聽行情：走訪' + m.ks.map(kn).join('、') + '，把物價抄回來。'; return m; }
    if (k === 'ship') { L = near(s, h, 12, [4, 12]); if (!L.length) return null; m.kuni = L[rnd(L.length)][0]; m.gd = null; m.merit = 85 + r * 9; m.text = '押貨交割：把一批' + (['絹布', '木棉', '漆器', '乾鮑', '紙', '茶葉'][rnd(6)]) + '運到' + kn(m.kuni) + '，賣個好價錢。'; return m; }
    if (k === 'deal') { L = V7Axis.others(s).filter(function (f) { var c = V7Kuni.capital(s, f); return c !== h && (V7Map.days(h, c) || 99) <= 16; }); if (!L.length) return null; m.fac = L[rnd(L.length)]; m.kuni = V7Kuni.capital(s, m.fac); m.merit = 85 + r * 9; m.text = '招攬主顧：到' + kn(m.kuni) + '說動' + T.K().fac[m.fac].n + '，把採買交給我們商號。'; return m; }
    return null;
  }
  function name(k) { return W[k] ? W[k].n : INF[k] ? INF[k].n : SV[k] ? SV[k].n : EXT[k] ? EXT[k].n : { survey: '探聽行情', ship: '押貨交割', deal: '招攬主顧' }[k]; }

  /* ================= 現場畫面 ================= */
  function css() {
    if ($('vt-css')) return; var e = document.createElement('style'); e.id = 'vt-css';
    e.textContent = '#vt-ov{position:fixed;inset:0;z-index:8600;background:#17120c;overflow:hidden;font-family:"Microsoft JhengHei",sans-serif;color:#fff4dc}#vt-cv{position:absolute;left:0;top:0;width:100%;height:100%}#vt-ov:after{content:"";position:absolute;inset:0;background:linear-gradient(#0006,#0000 16% 55%,#000a);pointer-events:none;z-index:2}' +
      '.vt-hd{position:absolute;z-index:6;left:0;right:0;top:0;display:flex;gap:14px;align-items:center;padding:10px 16px;text-shadow:0 1px 3px #000}.vt-hd b{font-size:21px;color:#ffe9b0}.vt-hd span{font-size:16px}.vt-hd button{margin-left:auto;flex:none;background:#2a1c0ce6;color:#ffe9b0;border:1px solid #d9b45a;border-radius:8px;font:16px "Microsoft JhengHei",sans-serif;padding:7px 14px;cursor:pointer}' +
      '.vt-pg{position:absolute;z-index:6;left:16px;top:52px;width:max-content;min-width:min(420px,calc(100% - 32px));box-sizing:border-box;max-width:calc(100% - 32px);background:#120c08d9;border:1px solid #b8923f;border-radius:8px;padding:7px 11px 9px;font-size:15px}.vt-bar{position:relative;height:12px;border-radius:6px;background:#4a3a24;margin-top:5px;overflow:hidden}.vt-bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#ffd97a,#c98a2a);transition:width .5s}.vt-bar u{position:absolute;top:0;bottom:0;width:2px;background:#fff}' +
      '.vt-st{display:flex;align-items:center;margin-top:6px;gap:4px}.vt-st i{font-style:normal;font-size:14px;padding:3px 8px;border-radius:12px;background:#3a2d1c;color:#b9a67e;white-space:nowrap}.vt-st i.ok{background:#7a5a1a;color:#ffe9b0}.vt-st i.on{background:#c0392b;color:#fff;box-shadow:0 0 8px #ff9a5a}.vt-st em{flex:1;height:2px;background:#6a5432;min-width:4px}.vt-al{margin-top:6px}.vt-al s{text-decoration:none;display:inline-block;width:14px;height:18px;border-radius:6px;margin-left:6px;background:#4a3a24;border:1px solid #8a6a3a;vertical-align:middle}.vt-al s.on{background:#ff7a2a;box-shadow:0 0 10px #ff7a2a}' +
      '.vt-p{position:absolute;z-index:3;bottom:0;height:calc(76vh*var(--k,1));max-height:86vh;filter:drop-shadow(0 6px 8px #000a)}.vt-p.hf{bottom:15vh}.vt-p.l{left:2%}.vt-p.r{right:2%;transform:scaleX(-1)}' +
      '#vt-bx{position:absolute;z-index:7;left:50%;bottom:14px;transform:translateX(-50%);width:min(calc(100% - 24px),1000px);box-sizing:border-box;background:#161018f2;border:2px solid #d9b45a;border-radius:10px;padding:11px 16px 13px;max-height:56%;overflow:auto}#vt-bx b.n{color:#ffd97a;font-size:18px}.vt-x{font-size:18px;line-height:1.6;margin:0 0 8px}.vt-l{font-size:16px;line-height:1.5;margin:0 0 6px;padding-left:10px;border-left:4px solid #5fc08a;color:#cdeed9}.vt-l.no{border-color:#d9694a;color:#f3c3b4}.vt-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:8px}' +
      '.vt-b{text-align:left;background:#3a2a10;color:#ffe9b0;border:1px solid #d9b45a;border-radius:8px;padding:9px 12px;font:17px/1.45 "Microsoft JhengHei",sans-serif;cursor:pointer;min-height:44px}.vt-b:hover:not(:disabled){background:#5a4018}.vt-b:disabled{opacity:.45;cursor:default}.vt-b small{display:block;color:#d8c79a;font-size:14px}.vt-b small u{text-decoration:none;font-weight:700}.vt-b u.g{color:#8fe0a8}.vt-b u.m{color:#ffd97a}.vt-b u.b{color:#ff9a7a}' +
      'body.mp-going #vt-chip,body:has(#cp-ov) #vt-chip,body:has(#dlg-ov) #vt-chip,body:has(#ax-ov) #vt-chip,body:has(#sc-menu:not([hidden])) #vt-chip{display:none}#vt-chip{position:fixed;left:12px;top:86px;z-index:62;max-width:min(340px,74vw);text-align:left;font:15px/1.45 "Microsoft JhengHei",sans-serif;color:#fff4dc;background:#14304ae6;border:1px solid #8fc0e8;border-left:5px solid #8fc0e8;border-radius:8px;padding:6px 12px;cursor:pointer}#vt-chip b{color:#cfe8ff}#vt-chip small{display:block;font-size:14px}#vt-chip.go{border-color:#ffd97a;background:#5a3410e6;animation:vtp 1.6s infinite}#vt-chip.go b{color:#ffe08a}@keyframes vtp{50%{box-shadow:0 0 14px #ffd97a}}body:has(#mp-svg) #vt-chip{top:var(--mpt,134px)}body:has(#vt-chip) #sga-chip{top:158px}body:has(#mp-svg):has(#vt-chip) #sga-chip{top:calc(var(--mpt,134px) + 72px)}' +
      '@media(max-width:760px),(max-aspect-ratio:1/1){.vt-p,.vt-p.hf{height:calc(31vh*var(--k,1));bottom:36vh}.vt-g{grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr))}.vt-b{font-size:16px;padding:8px 9px}.vt-p.l{left:-3%}.vt-p.r{right:-3%}.vt-hd b{font-size:18px}.vt-hd span{font-size:14px}.vt-x{font-size:17px}#vt-chip{top:118px;font-size:14px}body:has(#mp-svg) #vt-chip{top:var(--mpt,178px)}body:has(#vt-chip) #sga-chip{top:190px}body:has(#mp-svg):has(#vt-chip) #sga-chip{top:calc(var(--mpt,178px) + 72px)}.vt-st i{font-size:12px;padding:2px 5px}#vt-bx{max-height:52%;padding:10px 12px}body:not(:has(#mp-svg)) #vt-chip,body:not(:has(#mp-svg)) #sga-chip{left:auto;right:8px;top:116px;padding:3px 9px;font-size:13.5px;max-width:56vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}body:not(:has(#mp-svg)) #vt-chip small,body:not(:has(#mp-svg)) #sga-chip small{display:none}body:has(#vt-chip):not(:has(#mp-svg)) #sga-chip{top:148px}}';
    document.head.appendChild(e);
  }
  function lock(s) { return !s || s.pendingEventId || s.ending || !s.flags.meirei; }
  function hide() { if (ov) { ov.remove(); ov = null; } cancelAnimationFrame(tick); tick = 0; }
  function left(s, m) { return Math.max(0, (m.due - T.absM(s)) * 30 - T.day(s) + 10); }
  function im(u) { if (!IM[u]) { IM[u] = new Image(); IM[u].src = u; } return IM[u].complete && IM[u].naturalWidth ? IM[u] : null; }
  function mark(p) { return p >= 0.68 ? '<u class="g">把握大</u>' : p >= 0.48 ? '<u class="m">有把握</u>' : '<u class="b">沒把握</u>'; }

  /* 在這裡能不能辦：回傳要去的國（null＝就在這裡辦） */
  function goal(s, m) {
    if (INF[m.k] && m.st == null) { m.st = clamp(Math.floor(m.prog / 25), 0, 4); m.al = 0; infPick(m); } // 舊存檔
    var k = here(s), h = V7Axis.home(s);
    if (m.k === 'siege') return null; if (m.k === 'rice') return null; if (m.k === 'gun') return T.GUNS[k] ? null : Object.keys(T.GUNS).map(Number).filter(function (j) { return Q(j).land === Q(k).land; }).sort(function (a, b) { return (V7Map.days(k, a) || 99) - (V7Map.days(k, b) || 99); })[0];
    if (T.prog(s, m) >= m.goal && !W[m.k] && !(INF[m.k] && k === m.kuni && m.st < 6)) return k === h ? null : h; if (W[m.k] && W[m.k].away) return k === m.kuni || k === h && T.prog(s, m) >= m.goal ? null : T.prog(s, m) >= m.goal ? h : m.kuni; if (W[m.k] || m.k === 'sea') return k === h ? null : h;
    if (EXT[m.k]) { var g = EXT[m.k].goal(s, m); return k === g ? null : g; }
    if (m.ks) return m.ks.indexOf(k) >= 0 && !m.done[k] ? null : m.ks.filter(function (i) { return !m.done[i]; }).sort(function (a, b) { return (V7Map.days(k, a) || 99) - (V7Map.days(k, b) || 99); })[0];
    if (m.k === 'ship' && m.gd == null) return k === h ? null : h; return k === m.kuni ? null : m.kuni;
  }
  function step(d) { var m = G.state.flags.meirei; if (m && m.last) T.log(m, m.last[1]); T.spend(d); R(); }

  function P(s, o) { return o[1].charAt(0) === '$' ? 1 : clamp(0.62 + (T.ab(s, o[1]) * 0.65 + T.sk(s, o[2]) * 0.45 - o[3]) / 110, 0.15, 0.93); }
  function act(i) {
    var s = G.state, m = s.flags.meirei; if (lock(s)) return; var w = W[m.k], o = w.S[m.sit][i], v = 14 + T.ab(s, w.a) * 0.16 + T.sk(s, w.s) * 0.12, pay = o[1].charAt(0) === '$' ? +o[1].slice(1) : 0, ok;
    if (pay) { if (s.gold < pay) return; s.gold -= pay; v *= 1.15; ok = 1; } else { ok = Math.random() < P(s, o); v *= ok ? 1.3 + Math.random() * 0.2 : 0.4; if (Math.random() < (ok ? 0.7 : 0.4)) T.up(s, o[2]); }
    v = Math.round(v); m.prog += v; if (m.k === 'toll' && ok && !pay) s.gold += 8 + rnd(10); if (window.V7Life) V7Life.tire(s, 5); m.last = [ok ? 1 : 0, o[ok ? 4 : 5] + '進度 +' + v]; if (w.fx && !m.fx && m.prog >= m.goal) { m.fx = 1; m.last[1] += w.fx(s, m); } pick(m); step(5);
  }
  function pick(m) { var n = W[m.k].S.length, i = rnd(n); if (i === m.sit) i = (i + 1) % n; m.sit = i; }

  function probe(i) { // 探行情
    var s = G.state, m = s.flags.meirei, k = here(s); if (lock(s)) return; var V = SV[m.k], o = (V ? V.o : PROBE)[i], pay = o[1].charAt(0) === '$' ? +o[1].slice(1) : 0; if (pay && s.gold < pay) return; if (pay) s.gold -= pay; var ok = Math.random() < P(s, o); if (ok && !pay) T.up(s, o[2]);
    m.done[k] = ok ? 2 : 1; var n = 0; var two = m.ks.length < 3, good = 0; Object.keys(m.done).forEach(function (x) { n += m.done[x] === 2 ? (two ? 60 : 42) : (two ? 30 : 20); if (m.done[x] === 2) good++; }); m.prog = n; if (good === m.ks.length) m.prog = 150; m.last = [ok ? 1 : 0, kn(k) + '：' + o[ok ? 4 : 5] + (V ? '' : '米每石 ' + T.ricePrice(s, k) + ' 貫')]; if (V && V.fx && n >= 100 && !m.fx) { m.fx = 1; m.last[1] += V.fx(s, m); } step(3);
  }
  var PROBE = [['在酒場請人喝一輪，聽他們發牢騷', '魅力', '交涉', 55, '哪家囤了貨、哪家缺錢，全聽到了。', '喝醉的是你。'], ['在市集比價，默默記帳', '智力', '算術', 55, '十二樣貨的價錢，一樣不差。', '抄到一半被當成稅吏趕了出來。'], ['塞點錢給問屋的帳房', '$20', '', 0, '帳本攤開讓你看個夠。', '']];
  function guard(n) { var s = G.state, m = s.flags.meirei, c = [0, 40, 90][n]; if (lock(s) || s.gold < c) return; s.gold -= c; m.gd = n; m.d0 = V7Map.days(here(s), m.kuni) || 5; m.last = [1, ['貨裝上了車，你自己押隊。', '四名浪人跟在車旁。', '十二名槍手前後護著，車隊浩浩蕩蕩出發。'][n]]; step(1); }
  function sell(i) {
    var s = G.state, m = s.flags.meirei; if (lock(s)) return; var o = SELL[i], ok = Math.random() < P(s, o), risk = clamp(0.08 + m.d0 * 0.04, 0, 0.5) * [1, 0.5, 0.15][m.gd], rob = Math.random() < risk, v = (ok ? [120, 165, 145][i] : [95, 60, 80][i]); if (ok) T.up(s, o[2]);
    if (rob) v = Math.round(v * 0.65); m.prog = v; if (v >= 150) s.gold += 60; m.last = [ok && !rob ? 1 : 0, (rob ? '路上遇過一次劫匪，丟了三成貨。' : '貨一件沒少。') + o[ok ? 4 : 5] + (v >= m.goal ? '' : '沒賺到，但貨款還是收回來了。') + (v >= 150 ? '主顧另外包了 60 貫紅包。' : '')]; step(2);
  }
  var SELL = [['照行情，一手交錢一手交貨', '智力', '算術', 35, '乾脆俐落，價錢公道。', '對方挑毛病，壓了一點價。'], ['先放話說只剩這一批', '外交', '交涉', 70, '三家搶著要，價錢翻了上去。', '人家早看到你車上還有。'], ['拜訪當地大戶，請他全包', '魅力', '禮法', 55, '大戶點頭，還約了下一批。', '在門口等了一天，只見到管家。']];
  var SAY = { envoy: [['利', '曉以利害', '智力'], ['情', '動以情義', '魅力'], ['威', '示以武威', '武力']], deal: [['利', '算給他看一年能省多少', '智力'], ['情', '送上茶器，只談風雅', '魅力'], ['威', '搬出商號背後的大靠山', '武力']] };

  function btn(h, f, dis) { return { h: h, f: f, d: dis }; }
  function optB(s, o, f) { var pay = o[1].charAt(0) === '$'; return btn(esc(o[0]) + '<small>' + (pay ? '花 ' + o[1].slice(1) + ' 貫，一定辦成' : o[1] + '・' + o[2] + '　' + mark(P(s, o))) + '</small>', f, pay && s.gold < +o[1].slice(1)); }
  function build(s, m) { // {bg|draw, who:[圖,名], text, btns}
    var k = here(s), h = V7Axis.home(s), p = T.prog(s, m), go = goal(s, m), X = { b: [] }, w = W[m.k], done = p >= m.goal;
    if (go != null || (done && w && w.away && k !== m.kuni) || (done && !w && !(INF[m.k] && k === m.kuni) && !/^(rice|gun)$/.test(m.k))) { X.bg = BG + 'tac_mountain.jpg'; X.t = go == null ? '事情辦妥了，等' + V7Hyojo.meetName(s) + '時覆命就好。' : (done ? '差事辦妥了，回' + kn(h) + '覆命吧。' : '這件差事要到<b>' + kn(go) + '</b>（' + esc(Q(go).castle) + '）才能辦。') + '路程約 ' + (V7Map.days(k, go) || '?') + ' 天，期限還剩 ' + left(s, m) + ' 天。'; if (go != null) X.b.push(btn('動身前往' + kn(go) + '<small>沿街道走，路上可以停下</small>', function () { travel(go); })); else { var q = rest(s, m); if (q) X.b.push(q); } return X; }
    if (w) {
      if (m.sit == null || !w.S[m.sit]) pick(m); X.bg = w.bg; X.draw = DRAW[m.k]; X.who = ['../assets/art2/town/folk/' + w.who[1] + '.webp', w.who[0]]; X.night = w.night; X.t = esc(w.S[m.sit][0]); if (done) X.t = (p >= m.goal * 1.5 ? '<b>做到了一倍半，這是大功！</b>' : '<b>已經達成。</b>再做到 ' + Math.ceil(m.goal * 1.5) + ' 就算大功。') + '<br>' + X.t;
      w.S[m.sit].slice(1).forEach(function (o, i) { X.b.push(optB(s, o, function () { act(i + 1); })); });
    } else if (INF[m.k]) {
      X.bg = m.st >= 4 ? BG + 'sanadamaru.jpg' : [BG + 'ninja.jpg', BG + 'town_bg.jpg', A2 + 'bg/bg_council_jp.webp', A2 + 'bg/bg_council_jp.webp'][m.st]; X.night = m.st < 1 ? 0 : 1; X.inf = 1;
      if (m.st >= 6) X.t = '該拿的都拿了。回' + kn(h) + '覆命吧。'; else { X.t = (m.st === 4 ? '<b>目的達成。</b>現在回去就能覆命；也可以' + INF[m.k].deep + '，成了就是大功。<br>' : '') + esc(SEEN[m.sit] ? SEEN[m.sit][1] : '');
        Object.keys(WAY).forEach(function (q) { var y = WAY[q]; X.b.push(btn(y[0] + '<small>靠' + y[1] + ' ' + T.ab(s, y[1]) + '、' + y[2] + ' ' + T.sk(s, y[2]) + '　' + mark(infP(s, q)) + (q === 'force' ? '　動了手，風聲可能走漏' : '') + '</small>', function () { infGo(q); })); }); if (m.al) X.b.push(btn('蟄伏三天<small>等風頭過去，警戒 −1</small>', function () { infGo('wait'); })); }
      if (m.st >= 4 && k !== h) X.b.push(btn('撤回' + kn(h) + '<small>約 ' + (V7Map.days(k, h) || '?') + ' 天</small>', function () { travel(h); }));
    } else if (EXT[m.k]) EXT[m.k].build(s, m, X);
    else if (m.ks) { var V = SV[m.k]; X.bg = V ? V.bg : A2 + 'bg/bg_merchant_jp.webp'; X.t = '到了' + kn(k) + '。' + (V ? V.q : '要怎麼打聽這裡的行情？'); (V ? V.o : PROBE).forEach(function (o, i) { X.b.push(optB(s, o, function () { probe(i); })); }); }
    else if (m.k === 'ship' && m.gd == null) { X.bg = BG + 'sakai.jpg'; X.t = '貨已經備齊。到' + kn(m.kuni) + '約 ' + (V7Map.days(k, m.kuni) || '?') + ' 天，路上不太平，要帶多少人護送？'; [['自己押隊', '省錢，遇劫的機會大', 0], ['雇四名浪人', '花 40 貫', 40], ['雇一隊槍手', '花 90 貫，幾乎沒人敢動', 90]].forEach(function (o, i) { X.b.push(btn(o[0] + '<small>' + o[1] + '</small>', function () { guard(i); }, s.gold < o[2])); }); }
    else if (m.k === 'ship') { X.bg = BG + 'sakai.jpg'; X.t = '車隊到了' + kn(k) + '，買家已經在看貨。怎麼賣？'; SELL.forEach(function (o, i) { X.b.push(optB(s, o, function () { sell(i); })); }); }
    else if (m.k === 'envoy' || m.k === 'deal') { var lid = V7Kuni.lordOf(m.fac), l = G.getCharacterById(lid) || {}; X.bg = A2 + 'bg/bg_council_' + (Q(k).land === 'cn' ? 'cn' : 'jp') + '.webp'; X.who = [face(lid), l.name]; X.t = esc(l.name || '家主') + (m.log.length ? '等著聽你往下說。' : m.k === 'deal' ? '打量著你：「商人來我這裡，圖的是什麼？」' : '在上座坐定：「遠道而來，有話直說。」'); SAY[m.k].forEach(function (o) { X.b.push(btn('「' + o[1] + '」<small>靠' + o[2] + ' ' + T.ab(s, o[2]) + '、交涉 ' + T.sk(s, '交涉') + '　' + mark(T.wayP(s, o[0], m.fac)) + '</small>', function () { T.persuade(o[0]); })); }); }
    else if (m.k === 'rice' || m.k === 'gun') {
      var ri = m.k === 'rice', st = T.stock(s, k, ri ? 'r' : 'g'), hg = (s.flags.hag || {})[m.k + k + ':' + T.absM(s)], pr = (ri ? T.ricePrice(s, k) : T.gunPrice(s, k)), u = ri ? '石' : '挺', cn = Q(k).land === 'cn' ? 'cn' : 'jp'; if (hg) pr = Math.round(pr * hg * 100) / 100; X.bg = A2 + 'bg/bg_' + (ri ? 'merchant_' : 'smithy_') + cn + '.webp'; X.who = ['../assets/art2/town/folk/' + (ri ? 'brewer_m_elder' : 'swordsmith_m_mid') + '.webp', ri ? '米商' : '鐵砲匠'];
      X.t = st > 0 ? '「' + kn(k) + '現在每' + u + ' <b>' + pr + '</b> 貫，這個月還有 <b>' + st + '</b> ' + u + '。」<br>公款剩 ' + Math.round(m.fund) + ' 貫，自己有 ' + s.gold + ' 貫。' : '「抱歉，這個月賣完了。」換個地方，或等下個月。'; if (done) X.t = '<b>數量已經湊齊。</b>省下的公款也算功勞。<br>' + X.t;
      if (st > 0) { var nd = Math.min(Math.ceil(m.goal - p), st, Math.floor((m.fund + s.gold) / pr)); if (!done && nd > 0) X.b.push(btn('一次買到足額（' + nd + ' ' + u + '）<small>約 ' + Math.ceil(pr * nd) + ' 貫' + (p + nd >= m.goal ? '，數量就湊齊了' : '，買完還差 ' + Math.ceil(m.goal - p - nd) + ' ' + u) + '</small>', function () { T.buy(nd); })); (ri ? [10, 50, 999] : [1, 5, 99]).forEach(function (n) { X.b.push(btn('買 ' + (n > 98 ? '全部（' + st + '）' : n) + ' ' + u + '<small>約 ' + Math.ceil(pr * Math.min(n, st)) + ' 貫</small>', function () { T.buy(n); })); }); if (!hg) X.b.push(btn('議價（1 天）<small>成功便宜兩成，失敗貴一成</small>', T.haggle)); }
      var shops = V7Kuni.neighbors(k).filter(function (j) { return ri || T.GUNS[j]; }); if (!ri && !shops.length) shops = Object.keys(T.GUNS).map(Number).filter(function (j) { return j !== k && Q(j).land === Q(k).land && V7Map.days(k, j); }).sort(function (a, b) { return V7Map.days(k, a) - V7Map.days(k, b); }).slice(0, 2);
      if (st <= 0 && !done) { var wd = 31 - T.day(s); if (T.absM(s) + 1 < m.due || (T.absM(s) + 1 === m.due && wd < 10)) X.b.push(btn('等到下個月再來<small>過 ' + wd + ' 天</small>', function () { hide(); T.spend(wd); R(); open(); })); }
      shops.map(function (j) { return [j, ri ? T.ricePrice(s, j) : T.gunPrice(s, j)]; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 2).forEach(function (x) { if (!done) X.b.push(btn('去' + kn(x[0]) + '買<small>每' + u + '約 ' + x[1] + ' 貫，路程 ' + (V7Map.days(k, x[0]) || '?') + ' 天</small>', function () { travel(x[0]); })); }); if (done && k !== h) X.b.unshift(btn('運回' + kn(h) + '<small>約 ' + (V7Map.days(k, h) || '?') + ' 天</small>', function () { travel(h); })); if (done && k === h && !w) X.b.unshift(rest(s, m));
    } else if (m.k === 'sea') { var f = s.flags.sea || { ships: [] }; X.bg = BG + 'pirate.jpg'; X.t = '瞭望的水手喊了起來：外海有敵船！' + (f.ships.length ? '我方有 ' + f.ships.length + ' 艘船可以出戰。' : '你還沒有船，頭領可以先借你兩艘。'); if (!f.ships.length) X.b.push(btn('向頭領借兩艘關船<small>功勳 −10</small>', function () { s.flags.sea = s.flags.sea || { ships: [], win: 0 }; s.flags.sea.ships.push(1, 1); V7Hyojo.addMerit(s, -10, '向頭領借船'); step(1); })); else ['海賊小隊（2 艘）', '海賊船團（3 艘）', '倭寇大艦隊（5 艘）'].forEach(function (t, i) { X.b.push(btn('迎戰' + t + '<small>' + ['勝算較大', '要有像樣的船隊', '拚命的一仗'][i] + '</small>', function () { hide(); V7YokaiSea._dbg.start(i); })); }); }
    else if (m.k === 'siege') { X.bg = BG + 'sanadamaru.jpg'; X.t = '目標是' + kn(m.kuni) + '的' + esc(Q(m.kuni).castle) + '。軍議編成之後就能出陣。'; X.b.push(btn('召開軍議，率軍出陣', function () { hide(); V7Axis.sortie(m.kuni); })); }
    if (!X.draw && DRAW[m.k]) X.draw = DRAW[m.k];
    if (w && done && k !== h) X.b.push(btn('回' + kn(h) + '覆命<small>約 ' + (V7Map.days(k, h) || '?') + ' 天</small>', function () { travel(h); }));
    if (w && done && k === h) X.b.push(rest(s, m)); X.b = X.b.filter(Boolean);
    return X;
  }
  function rest(s, m) { var ir = V7Hyojo.irreg(s), at = ir ? (s.flags.callM != null && s.flags.callM > T.absM(s) ? s.flags.callM : T.absM(s) + 1) : m.due, n = (at - T.absM(s)) * 30 - T.day(s) + 1, c = V7Hyojo.meetName(s); return n > 0 && n < 122 ? btn('收工，歇到' + c + '那天<small>過 ' + n + ' 天，直接去覆命</small>', function () { hide(); T.spend(n); R(); }) : null; }
  function travel(k) { hide(); var c = $('vt-chip'); if (c) c.remove(); var b = $('sc-t-map'); if (b) b.click(); setTimeout(function () { V7Map.open('kuni:' + k); V7Map._dbg.trip(k); }, 350); }

  function fighting() { return V7Grid2.busy || V7Duel.busy || V7War.busy || V7Campaign.busy || !!$('cp-ov'); }
  function open() {
    var s = G.state; if (lock(s) || V7Axis.open || V7Map.busy || fighting()) return; css(); view = 1; draw();
  }
  function draw() {
    var s = G.state, m = s.flags.meirei, X = build(s, m), p = T.prog(s, m), first = !ov; if (first) { ov = document.createElement('div'); ov.id = 'vt-ov'; ov.innerHTML = '<canvas id="vt-cv"></canvas><div id="vt-ui"></div>'; document.body.appendChild(ov); }
    var hi = V7Hero.img(), L = m.last, hr = '', st = '';
    if (X.inf) { hr = '<div class="vt-st">' + STG.slice(0, m.st >= 4 ? 7 : 5).map(function (n, i) { return (i ? '<em></em>' : '') + '<i class="' + (i < m.st ? 'ok' : i === m.st ? 'on' : '') + '">' + n + '</i>'; }).join('') + '</div><div class="vt-al">警戒' + [0, 1, 2].map(function (i) { return '<s class="' + (i < m.al ? 'on' : '') + '"></s>'; }).join('') + '　滿三盞就會被發現</div>'; }
    else if (m.goal > 1) hr = '進度 <b>' + p + '</b>／' + m.goal + (m.fund != null ? '　公款 ' + Math.round(m.fund) + ' 貫' : '') + (m.ks ? '　' + m.ks.map(function (i) { return (m.done[i] ? '✓' : '・') + kn(i); }).join(' ') : '') + '<div class="vt-bar"><i style="width:' + Math.min(100, p / m.goal / 1.5 * 100) + '%"></i><u style="left:66.6%"></u></div>'; else hr = '進度 <b>' + p + '</b>／' + m.goal;
    $('vt-ui').innerHTML = '<div class="vt-hd"><b>' + esc(T.kname(m.k)) + '</b><span>' + s.month + '月' + T.day(s) + '日・' + kn(here(s)) + '　剩 ' + left(s, m) + ' 天</span><button id="vt-x">先離開</button></div><div class="vt-pg">' + hr + '</div>' +
      (hi ? '<img class="vt-p l' + V7Pic.cls(hi) + '" style="--k:' + V7Pic.k(hi) + '" src="' + V7Pic.cut(hi) + '" alt="">' : '') + (X.who && X.who[0] ? '<img class="vt-p r' + V7Pic.cls(X.who[0]) + '" style="--k:' + V7Pic.k(X.who[0]) + '" src="' + V7Pic.cut(X.who[0]) + '" alt="">' : '') +
      '<div id="vt-bx">' + (L ? '<p class="vt-l' + (L[0] ? '' : ' no') + '">' + esc(L[1]) + '</p>' : '') + '<p class="vt-x">' + (X.who ? '<b class="n">' + esc(X.who[1] || '') + '</b>　' : '') + X.t + '</p><div class="vt-g"></div></div>';
    var g = ov.querySelector('.vt-g'); X.b.forEach(function (b) { var e = document.createElement('button'); e.className = 'vt-b'; e.innerHTML = b.h; e.disabled = !!b.d; e.onclick = function () { if (ov._busy) return; var y = V7Axis.open, run = function () { ov._busy = 0; b.f(); if (y) return; }; if (!X.who) return run(); // 先看到人動手，再出結果
      ov._busy = 1; [].forEach.call(g.children, function (x) { x.disabled = true; x.style.opacity = x === e ? 1 : 0.35; }); var me = ov.querySelector('.vt-p.l'), you = ov.querySelector('.vt-p.r'); if (me) me.classList.add('vt-go'); if (you) you.classList.add('vt-hear'); setTimeout(function () { if (ov) run(); }, 850); }; g.appendChild(e); });
    var key = m.k + m.t0, d = ov._pk === key ? Math.round(p - ov._pr) : 0; ov._pk = key; var bar = ov.querySelector('.vt-bar i');
    if (d) { var f = document.createElement('div'); f.className = 'vt-up' + (d < 0 ? ' dn' : ''); f.textContent = (d > 0 ? '＋' : '－') + Math.abs(d); ov.appendChild(f); setTimeout(function () { f.remove(); }, 1700);
      if (bar) { var to = bar.style.width; bar.style.width = Math.min(100, Math.max(0, ov._pr) / m.goal / 1.5 * 100) + '%'; void bar.offsetWidth; bar.style.transition = 'width .9s'; bar.style.width = to; } }
    ov._pr = p;
    ov.classList.toggle('vt-act', !!X.draw); $('vt-x').onclick = function () { view = 0; hide(); chip(); }; ov._x = X; ov._m = m; ov._p = m.goal > 1 ? p / m.goal : p; if (!tick) loop();
  }

  (function () { var e = document.createElement('style'); e.textContent = '@keyframes vtGo{25%{translate:14vw -10px}45%{translate:12vw 0}65%{translate:15vw -6px}100%{translate:0 0}}@keyframes vtHear{35%,75%{translate:0 0}45%{translate:8px -8px}55%{translate:-6px 0}65%{translate:4px -5px}}@keyframes vtUp{0%{opacity:0;transform:translate(-50%,24px) scale(.7)}20%{opacity:1;transform:translate(-50%,0) scale(1.15)}100%{opacity:0;transform:translate(-50%,-60px)}}.vt-p.vt-go{animation:vtGo .85s ease-in-out}.vt-p.vt-hear{animation:vtHear .85s}.vt-up{position:absolute;left:50%;top:30%;z-index:9;font-size:44px;font-weight:700;color:#ffe27a;text-shadow:0 3px 6px #000,0 0 12px #000;animation:vtUp 1.6s forwards;pointer-events:none}.vt-up.dn{color:#ff9a8a}#vt-ov.vt-act .vt-p{height:calc(23vh*var(--k,1));bottom:30vh}#vt-ov.vt-act .vt-p.l{left:-2%}#vt-ov.vt-act .vt-p.r{right:-2%}@media(orientation:landscape){#vt-ov.vt-act .vt-p{height:calc(42vh*var(--k,1));bottom:0}}'; document.head.appendChild(e); })();

  /* ---------- 會隨進度改變的現場 ---------- */
  function cover(c, i, w, h, y) { if (WB && i !== WB && /\/(tac|dlg)_/.test(i.src)) return; var r = Math.max(w / i.width, h / i.height), W0 = i.width * r, H0 = i.height * r; c.drawImage(i, (w - W0) / 2, (h - H0) * (y == null ? 0.5 : y), W0, H0); }
  function back(c, w, h) { if (WB) { cover(c, WB, w, h, 0.4); return; } var q = Q(here(G.state)), i = im(A2 + 'town/st/bg_' + ({ 山地: 'mount', 雪國: 'snow', 沿海: 'coast' }[q.ter] || 'plain') + '.webp'); c.fillStyle = '#f0e6cd'; c.fillRect(0, 0, w, h); if (i) { var r = h * 0.9 / 900; r = Math.max(r, w / 2400); c.drawImage(i, (w - 2400 * r) / 2, h * 0.52 - 640 * r, 2400 * r, 900 * r); } }
  function spr(c, n, x, y, z, fl, f) { var i = im(A2 + 'town/sprites/' + n + '.webp'); if (!i) return; c.save(); c.translate(x, y); if (fl) c.scale(-1, 1); c.drawImage(i, (f % 5) * 256, 0, 256, 256, -z / 2, -z, z, z); c.restore(); }
  function sd(n) { var x = Math.sin(n * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); }
  function ground(c, w, h, y, a, b) { if (WB) return; var g = c.createLinearGradient(0, y, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, y, w, h - y); for (var i = 0; i < 260; i++) { var t = sd(i), yy = y + (h - y) * t; c.fillStyle = 'rgba(90,70,40,' + (0.05 + sd(i + 9) * 0.1) + ')'; c.fillRect(sd(i + 500) * w, yy, 8 + 40 * t, 1 + 2 * t); } }
  var DRAW = {
    till: function (c, w, h, p, t) { // 水田一塊塊開出來：荒地→注水→插秧
      back(c, w, h); var y0 = h * 0.4, Rw = 5, Cl = 8, n = 0; ground(c, w, h, y0, '#a39a63', '#7d6a3e');
      for (var r = 0; r < Rw; r++) { var a = Math.pow(r / Rw, 1.35), b = Math.pow((r + 1) / Rw, 1.35), ya = y0 + 8 + (h * 0.98 - y0) * a, yb = y0 + (h * 0.98 - y0) * b - 6 * (r + 1) / Rw, za = 0.75 + a * 1.1, zb = 0.75 + b * 1.1;
        for (var q = 0; q < Cl; q++) { var o = (r % 2 ? q : Cl - 1 - q) + r * Cl, d = p * Rw * Cl * 0.72 - o, u = w / Cl, x = function (v, z) { return w / 2 + (v - Cl / 2) * u * z * 1.06; }; c.beginPath(); c.moveTo(x(q + 0.04, za), ya); c.lineTo(x(q + 0.96, za), ya); c.lineTo(x(q + 0.97, zb), yb); c.lineTo(x(q + 0.03, zb), yb); c.closePath();
          c.fillStyle = d > 3 ? '#7fa65a' : d > 0 ? '#9fc3c8' : '#8a6f45'; c.fill(); c.lineWidth = 2 + 4 * b; c.strokeStyle = d > 0 ? '#6b5430' : '#75603a'; c.stroke();
          for (var i = 0; i < 26; i++) { var v = Math.floor(i / 6.5) / 4 + 0.12, e = (i % 7) / 7 + 0.08, z = za + (zb - za) * v, X = x(q + e, z), Y = ya + (yb - ya) * v, H1 = 5 + 13 * b; if (d > 0) { c.strokeStyle = d > 3 ? '#3f6d2c' : 'rgba(70,120,60,.55)'; c.lineWidth = 1.2 + b; c.beginPath(); c.moveTo(X, Y + H1 * 0.4); c.lineTo(X + Math.sin(t / 700 + X) * 2 - 2, Y - H1 * 0.5); c.moveTo(X, Y + H1 * 0.4); c.lineTo(X + 4, Y - H1 * 0.35); c.stroke(); } else if (sd(o * 31 + i) > 0.6) { c.fillStyle = sd(i + o) > 0.5 ? '#6d5734' : '#9a8a58'; c.beginPath(); c.ellipse(X, Y, 4 + 8 * b, 2 + 4 * b, 0, 0, 7); c.fill(); } } } }
      for (n = 0; n < 6; n++) { var yy = y0 + (h - y0) * (0.16 + n * 0.09), D = 40 + n * 13; spr(c, n % 3 === 1 ? 'npc_child' : 'npc_farmer', w * (0.26 + sd(n + 3) * 0.48) + Math.sin(t / 2600 + n * 2) * 26, yy, D * 1.5, Math.cos(t / 2600 + n * 2) < 0, Math.floor(t / 170 + n)); }
    },
    wall: function (c, w, h, p, t) { // 石垣一層層疊上去
      back(c, w, h); var gy = h * 0.62; ground(c, w, h, gy, '#b7a57c', '#8a7550'); var x0 = w * 0.2, x1 = w * 0.8, N = 9, ch = h * 0.42 / N, k = Math.min(N, p * N * 0.95), r, i; c.fillStyle = 'rgba(40,30,15,.25)'; c.beginPath(); c.ellipse(w / 2, gy + 8, w * 0.36, 16, 0, 0, 7); c.fill();
      for (r = 0; r < N; r++) { if (r > k) break; var y = gy - r * ch, in0 = r * r * 0.8 + r * 5, a = x0 + in0, b = x1 - in0, x = a, part = r + 1 > k ? k - r : 1, m = 0, end = a + (b - a) * part; while (x < end - 4) { var sw = Math.min(b - x, ch * (0.9 + sd(r * 40 + m) * 0.9)); if (b - x - sw < 14) sw = b - x; if (x + sw > end + sw * 0.5) break; var l = 52 + sd(r * 71 + m * 3) * 20, j = function (q) { return (sd(r * 13 + m * 7 + q) - 0.5) * 5; }; c.beginPath(); c.moveTo(x + 2 + j(1), y - 1); c.lineTo(x + sw - 1 + j(2), y - 1 + j(3) * 0.3); c.lineTo(x + sw - 2 + j(4), y - ch + 2 + j(5) * 0.4); c.lineTo(x + 2 + j(6), y - ch + 1 + j(7) * 0.4); c.closePath(); c.fillStyle = 'hsl(40,' + (8 + sd(m + r) * 8) + '%,' + l + '%)'; c.fill(); c.strokeStyle = '#4a4034'; c.lineWidth = 1.6; c.stroke(); c.fillStyle = 'rgba(255,250,235,.22)'; c.fillRect(x + 5, y - ch + 4, sw * 0.6, 3); x += sw; m++; } }
      var ty = gy - N * ch, a0 = x0 + N * N * 0.8 + N * 5, b0 = x1 - (a0 - x0); if (p >= 1) { c.fillStyle = '#f3efe2'; c.fillRect(a0 + 4, ty - 44, b0 - a0 - 8, 46); c.fillStyle = '#3c444c'; c.beginPath(); c.moveTo(a0 - 14, ty - 42); c.lineTo(a0 + 8, ty - 62); c.lineTo(b0 - 8, ty - 62); c.lineTo(b0 + 14, ty - 42); c.fill(); c.strokeStyle = '#59636c'; for (i = a0; i < b0; i += 14) { c.beginPath(); c.moveTo(i, ty - 60); c.lineTo(i - 3, ty - 43); c.stroke(); } c.fillStyle = '#2a2118'; for (i = a0 + 40; i < b0 - 30; i += 64) c.fillRect(i, ty - 28, 9, 14); }
      else { c.strokeStyle = '#7a5a30'; c.lineWidth = 5; for (i = 0; i < 6; i++) { var sx = w * 0.26 + i * w * 0.096; c.beginPath(); c.moveTo(sx, gy + 6); c.lineTo(sx + 5, gy - h * 0.46); c.stroke(); } c.lineWidth = 4; for (i = 1; i < 4; i++) { c.beginPath(); c.moveTo(w * 0.25, gy - i * h * 0.13); c.lineTo(w * 0.75, gy - i * h * 0.13); c.stroke(); } }
      for (i = 0; i < 7; i++) spr(c, i % 2 ? 'npc_artisan' : 'npc_farmer', w * 0.24 + ((t / 42 + i * 137) % (w * 0.52)), gy + 26 + (i % 3) * 24, 112 + (i % 3) * 12, 0, Math.floor(t / 150 + i));
    },
    trade: function (c, w, h, p, t) { // 店一間間開張
      back(c, w, h); var r = h * 0.74 / 900 * 1.28, y = h * 0.74 - 712 * r, L = ['kome', 'shou', 'sakaba', 'cha', 'kaji', 'minka', 'yuya', 'uma'], x = -30, i, a = im(A2 + 'town/st/wall.webp'), k = im(A2 + 'town/st/road.webp'), n = 1 + Math.floor(p * 5.2); c.fillStyle = '#d8c8a0'; c.fillRect(0, h * 0.66, w, h);
      if (a) for (i = 0; i * 480 * r < w; i++) c.drawImage(a, i * 480 * r, y, 481 * r, 900 * r); for (i = 0; x < w && i < 8; i++) { var o = im(A2 + 'town/st/' + L[i] + '.webp'), W1 = (o ? o.width : 400) * r; if (o && [2, 1, 3, 0, 4, 5, 6, 7][i] < n) c.drawImage(o, x, y, W1, 900 * r); else { c.strokeStyle = '#8a6a3a'; c.lineWidth = 3; c.strokeRect(x + W1 * 0.2, y + 560 * r, W1 * 0.6, 150 * r); c.fillStyle = '#a98a55'; c.fillRect(x + W1 * 0.3, y + 660 * r, W1 * 0.22, 50 * r); } x += W1 + 12; }
      if (k) for (i = 0; i * 1400 * r < w; i++) c.drawImage(k, i * 1400 * r, y + 700 * r, 1401 * r, Math.max(280 * r, h - y - 700 * r)); var F = ['npc_merchant', 'npc_farmer', 'npc_miko', 'npc_child', 'npc_monk', 'npc_samurai', 'npc_ronin', 'npc_artisan']; for (i = 0; i < 2 + p * 9; i++) { var d = i % 2, z = w + 160, X = (t / (26 + i % 4 * 6) + i * 197) % z; spr(c, F[i % 8], d ? z - 80 - X : X - 80, h * 0.8 + (i % 4) * 16, 130 + (i % 4) * 8, d, Math.floor(t / 160 + i)); }
    },
    drill: function (c, w, h, p, t) { // 隊伍越來越整齊
      back(c, w, h); var gy = h * 0.5; ground(c, w, h, gy, '#c0ab7c', '#927a50'); var n = 0, b = (t % 1700) < 480; for (var r = 0; r < 4; r++) for (var q = 0; q < 9; q++) { var z = 0.72 + r * 0.16, bad = sd(r * 9 + q) > p + 0.12, x = w / 2 + (q - 4) * w * 0.066 * z + (bad ? (sd(q + r * 5) - 0.5) * 34 : 0), y = gy + 60 + r * h * 0.085 + (bad ? (sd(q * 3 + r) - 0.5) * 18 : 0), a = bad ? ((t + q * 531 + r * 877) % 1700) < 480 : b, i = im('../assets/act/sengoku_ashigaru_' + (a ? 'attack' : 'idle') + '.webp'), H = h * 0.24 * z; if (i) c.drawImage(i, x - H * 0.375, y - H, H * 0.75, H); n++; }
      [0.1, 0.9].forEach(function (f, i) { c.fillStyle = '#4a3520'; c.fillRect(w * f, gy - h * 0.2, 5, h * 0.3); c.fillStyle = '#0f4aa0'; c.beginPath(); c.moveTo(w * f + 5, gy - h * 0.2); for (var y = 0; y <= 10; y++) c.lineTo(w * f + 46 + Math.sin(t / 260 + y * 0.6 + i) * 5, gy - h * 0.2 + y * h * 0.017); c.lineTo(w * f + 5, gy - h * 0.03); c.fill(); });
    },
    patrol: function (c, w, h, p, t) { var i = im(BG + 'tac_bamboo.jpg'); if (i) cover(c, i, w, h, 0.4); for (var n = 0; n < 9; n++) { var gone = n < p * 9, x = w * (0.28 + (n % 5) * 0.11) + (n > 4 ? 46 : 0), y = h * (0.42 + (n > 4 ? 0.13 : 0)); if (gone) { c.strokeStyle = '#7a5a30'; c.lineWidth = 4; continue; } spr(c, 'npc_ronin', x + Math.sin(t / 900 + n) * 10, y, h * 0.2, n % 2, Math.floor(t / 260 + n)); } }
  };
  /* v8.35 每種主命演出事情本身：人排隊、城牆一段段蓋、船上架、貨堆高 */
  function tag(c, w, t) { c.font = 'bold 17px "Microsoft JhengHei",sans-serif'; var n = c.measureText(t).width + 26; c.fillStyle = '#1d140ce6'; c.fillRect(w - n - 14, 124, n, 30); c.fillStyle = '#ffe27a'; c.textBaseline = 'middle'; c.fillText(t, w - n - 1, 140); }
  function flag(c, x, y, h, col, t) { c.fillStyle = '#4a3520'; c.fillRect(x, y - h, 5, h); c.fillStyle = col; c.beginPath(); c.moveTo(x + 5, y - h); for (var i = 0; i <= 8; i++) c.lineTo(x + 46 + Math.sin(t / 260 + i * 0.7) * 5, y - h + i * h * 0.055); c.lineTo(x + 5, y - h * 0.5); c.fill(); }
  var FOLK = ['npc_farmer', 'npc_artisan', 'npc_ronin', 'npc_farmer', 'npc_merchant', 'npc_child', 'npc_monk', 'npc_farmer'];
  function file(c, w, h, y, p, t, L, tx) { // 人從右邊走來，到桌前排隊
    var n = Math.min(14, Math.floor(p * 9.4)), z = h * 0.2, i;
    for (i = n - 1; i >= 0; i--) { var x = tx + z * 0.55 + (i % 7) * z * 0.34, yy = y + (i >= 7 ? z * 0.42 : 0); spr(c, L[i % L.length], x + (i >= 7 ? z * 0.17 : 0), yy + Math.sin(t / 500 + i) * 1.5, z, true, 0); }
    for (i = 0; i < 3; i++) { var u = ((t / 4200 + i / 3) % 1), x2 = w + z / 2 - u * (w + z / 2 - tx - z * 0.55 - Math.min(n, 7) * z * 0.34); spr(c, L[(n + i) % L.length], x2, y + z * 0.82, z, true, Math.floor(t / 130 + i)); }
    return n;
  }
  function desk(c, x, y, z) { c.fillStyle = '#6b4a2a'; c.fillRect(x - z * 0.3, y - z * 0.28, z * 0.6, z * 0.08); c.fillRect(x - z * 0.27, y - z * 0.2, z * 0.06, z * 0.2); c.fillRect(x + z * 0.21, y - z * 0.2, z * 0.06, z * 0.2); c.fillStyle = '#f4ead2'; c.fillRect(x - z * 0.18, y - z * 0.34, z * 0.28, z * 0.06); }
  function crew(c, w, h, y, t, n, L) { for (var i = 0; i < n; i++) { var u = (t / 3600 + i / n) % 1, go = u < 0.5, x = w * 0.08 + (go ? u * 2 : 2 - u * 2) * w * 0.74; spr(c, L[i % L.length], x, y + (i % 3) * h * 0.028, h * 0.17, !go, Math.floor(t / 130 + i)); if (go) { var cy = y + (i % 3) * h * 0.028 - h * 0.15; c.fillStyle = '#c4a46a'; c.beginPath(); c.ellipse(x - 2, cy, 15, 9, -0.25, 0, 7); c.fill(); c.strokeStyle = '#6b4a2a'; c.lineWidth = 2; c.stroke(); } } }
  function crate(c, x, y, a, col) { c.fillStyle = col || '#a8773f'; c.fillRect(x, y - a, a, a); c.strokeStyle = '#4a3018'; c.lineWidth = 2; c.strokeRect(x, y - a, a, a); c.beginPath(); c.moveTo(x, y - a); c.lineTo(x + a, y); c.stroke(); }
  function pile(c, w, y, p, col, a) { var n = Math.floor(p * 26), i = 0; for (var r = 0; r < 5 && i < n; r++) for (var q = 0; q < 8 - r && i < n; q++, i++) crate(c, w * 0.5 - (8 - r) * a / 2 + q * a, y - r * a, a - 2, col); return n; }
  var FIG = '../assets/art2/troopfig/';
  function walls(c, w, h, y, p, fort) { var n = Math.min(6, Math.floor(p * 4.4)), W = w * 0.155, i = im(A2 + 'town/st/' + (fort ? 'hd_wall' : 'wall') + '.webp'); if (!i) return; var H = W * i.height / i.width, x0 = w * 0.04; for (var q = 0; q < 6; q++) { var x = x0 + q * W; if (q < n) c.drawImage(i, x, y - H, W + 1, H); else { c.setLineDash([7, 6]); c.strokeStyle = '#5a3c1c'; c.lineWidth = 2; c.strokeRect(x + 3, y - H * 0.27, W - 6, H * 0.27); c.setLineDash([]); if (q === n) { c.fillStyle = '#8a6a3a'; c.fillRect(x + W * 0.2, y - H * 0.34, 4, H * 0.34); c.fillRect(x + W * 0.75, y - H * 0.34, 4, H * 0.34); c.fillRect(x + W * 0.1, y - H * 0.2, W * 0.8, 4); } } }
    var g = im(A2 + 'town/st/hd_yagura.webp'); if (g && p >= 1) { var gw = w * 0.11; c.drawImage(g, w * 0.84, y - gw * g.height / g.width, gw, gw * g.height / g.width); } }
  function ship(c, x, y, z, k, iron, kind) { // k：0~1，船身由下往上造起來
    var i = im(FIG + 'ship_' + (kind || 'sekibune') + '.webp'); if (!i) return; var H = z * i.height / i.width, cut = Math.max(0.12, Math.min(1, k)); c.save(); if (cut < 1) { c.globalAlpha = 0.18; c.drawImage(i, x - z / 2, y - H, z, H); c.globalAlpha = 1; } c.beginPath(); c.rect(x - z / 2, y - H * cut, z, H * cut); c.clip(); if (iron) c.filter = 'grayscale(1) brightness(.72) contrast(1.15)'; c.drawImage(i, x - z / 2, y - H, z, H); c.restore(); if (cut < 1) { c.strokeStyle = '#6b4a2a'; c.lineWidth = 3; [-0.42, -0.14, 0.14, 0.42].forEach(function (f) { c.beginPath(); c.moveTo(x + z * f, y + 12); c.lineTo(x + z * f, y - H * cut - 14); c.stroke(); }); c.fillStyle = '#6b4a2a'; c.fillRect(x - z * 0.45, y - H * cut - 6, z * 0.9, 4); } }
  function sea(c, w, h, t) { var bm = WB || im(BG + 'dlg_port.jpg'), g = c.createLinearGradient(0, h * 0.34, 0, h); g.addColorStop(0, '#5f93a8'); g.addColorStop(1, '#1f4a63'); if (bm) { cover(c, bm, w, h, 0.5); c.fillStyle = 'rgba(120,170,200,.16)'; c.fillRect(0, 0, w, h); } else { c.fillStyle = g; c.fillRect(0, h * 0.46, w, h); } c.strokeStyle = '#ffffff55'; c.lineWidth = 2; for (var i = 0; i < 40; i++) { var x = (sd(i) * w + t / 40) % (w + 60) - 30, y = h * (0.48 + sd(i + 7) * 0.5); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10, y - 5, x + 22, y); c.stroke(); } }
  function land(c, w, h, scene) { if (WB) { cover(c, WB, w, h, 0.4); return; } var bm = im(BG + (scene || 'tac_town') + '.jpg'); if (bm) { cover(c, bm, w, h, 0.5); c.fillStyle = 'rgba(255,226,170,.14)'; c.fillRect(0, 0, w, h); } else { back(c, w, h); ground(c, w, h, h * 0.46, '#c3ad7e', '#8f784e'); } }
  (function () {
    function line(word, L) { return function (c, w, h, p, t) { land(c, w, h); var y = h * 0.66, z = h * 0.2, tx = w * 0.2; flag(c, tx - z * 0.7, y, h * 0.24, '#8a2a1a', t); desk(c, tx + z * 0.15, y + z * 0.4, z); var n = file(c, w, h, y, p, t, L || FOLK, tx); tag(c, w, word + ' ' + (n * 8 + (n ? 3 : 0)) + ' 人'); }; }
    DRAW.conscript = line('已募'); DRAW.genin = line('到場', ['npc_ninja', 'npc_ronin', 'npc_farmer']); DRAW.ad = line('客人', ['npc_merchant', 'npc_miko', 'npc_child', 'npc_samurai', 'npc_farmer']); DRAW.shop = DRAW.ad;
    function build(word) { return function (c, w, h, p, t) { land(c, w, h); walls(c, w, h, h * 0.62, p, word === '砦牆'); crew(c, w, h, h * 0.73, t, 3 + Math.floor(Math.min(1, p) * 3), ['npc_artisan', 'npc_farmer']); tag(c, w, word + ' ' + Math.min(100, Math.round(p * 67)) + '%'); }; }
    DRAW.extend = build('石垣'); DRAW.fort = build('砦牆');
    function dock(iron) { return function (c, w, h, p, t) { land(c, w, h, 'tac_coast'); ship(c, w * 0.5, h * 0.64, w * 0.82, Math.min(1, p * 0.85), iron, 'atakebune'); crew(c, w, h, h * 0.74, t, 4, ['npc_artisan', 'npc_pirate']); tag(c, w, '船身 ' + Math.min(100, Math.round(p * 67)) + '%'); }; }
    DRAW.shipyard = DRAW.bigship = dock(0); DRAW.iron = dock(1);
    function fleet(word, foe) { return function (c, w, h, p, t) { back(c, w, h); sea(c, w, h, t); var n = 1 + Math.floor(Math.min(1.5, p) * 3.4), i; for (i = 0; i < n; i++) ship(c, w * (0.16 + (i % 3) * 0.3) + Math.sin(t / 900 + i) * 8, h * (0.56 + Math.floor(i / 3) * 0.12) + Math.sin(t / 500 + i * 2) * 4, w * 0.3, 1, 0, i % 3 === 2 ? 'kobaya' : 'sekibune'); if (foe) { var fx = w * (0.8 + Math.min(1, p) * 0.3); ship(c, fx, h * 0.47, w * 0.22, 1, 1, 'kobaya'); } tag(c, w, word + ' ' + n + ' 艘'); }; }
    DRAW.escort = fleet('護住商船', 1); DRAW.toll = fleet('收過帆別錢', 0); DRAW.seadrill = fleet('成列', 0); DRAW.block = fleet('封住水道', 1);
    DRAW.mine = function (c, w, h, p, t) { back(c, w, h); var bm = im(BG + 'tac_mountain.jpg'); if (bm) cover(c, bm, w, h * 0.66, 0.3); if (!WB) { c.fillStyle = '#1c140c'; c.beginPath(); c.arc(w * 0.25, h * 0.58, w * 0.1, Math.PI, 0); c.fill(); } ground(c, w, h, h * 0.58, '#a89470', '#7a6644'); var n = Math.floor(Math.min(1.5, p) * 16); for (var i = 0; i < n; i++) { var x = w * 0.62 + (i % 6) * 26 - Math.floor(i / 6) * -12, y = h * 0.66 - Math.floor(i / 6) * 17; c.fillStyle = i % 3 ? '#b9bec6' : '#e6d37a'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 12, y - 18); c.lineTo(x + 26, y - 6); c.lineTo(x + 20, y + 3); c.fill(); } crew(c, w * 0.8, h, h * 0.72, t, 4, ['npc_artisan', 'npc_farmer']); tag(c, w, '出礦 ' + n * 5 + ' 貫目'); };
    DRAW.horse = function (c, w, h, p, t) { land(c, w, h, 'tac_mountain'); var n = Math.floor(Math.min(1.5, p) * 8), i; var k = im(FIG + 'kiba.webp'); for (i = 0; k && i < n; i++) { var z = w * 0.26, x = w * (0.02 + (i % 4) * 0.245) + Math.sin(t / 1100 + i * 2) * 14, yy = h * (0.58 + Math.floor(i / 4) * 0.08) + Math.sin(t / 220 + i) * 3; c.drawImage(k, x, yy - z * k.height / k.width, z, z * k.height / k.width); } c.fillStyle = '#6b4a2a'; for (i = 0; i < 9; i++) c.fillRect(w * i / 8 - 3, h * 0.71, 7, 34); c.fillRect(0, h * 0.72, w, 5); spr(c, 'npc_merchant', w * 0.86, h * 0.78, h * 0.17, true, 0); tag(c, w, '軍馬 ' + n * 5 + ' 匹'); };
    function goods(word, col, who) { return function (c, w, h, p, t) { land(c, w, h); var i = im(A2 + 'town/st/shiro.webp'); if (i && !WB) c.drawImage(i, w * 0.56, h * 0.5 - w * 0.42 * i.height / i.width, w * 0.42, w * 0.42 * i.height / i.width); var n = pile(c, w * 0.76, h * 0.68, Math.min(1, p / 1.2), col, w * 0.07); crew(c, w * 0.6, h, h * 0.7, t, 3, who); tag(c, w, word + ' ' + n + ' 箱'); }; }
    DRAW.court = goods('獻禮', '#8a2a3a', ['npc_samurai', 'npc_miko']); DRAW.loan = goods('收回本利', '#8a7a2a', ['npc_merchant']); DRAW.invest = goods('進貨', null, ['npc_merchant', 'npc_artisan']);
    /* v8.36 商人、忍者、海賊的差事也各演各的 */
    function convoy(word, foe) { return function (c, w, h, p, t) { land(c, w, h); var y = h * 0.68, z = h * 0.18, x0 = w * (0.12 + Math.min(1, p) * 0.22) + Math.sin(t / 1400) * 8, i; for (i = 0; i < 3; i++) { var x = x0 + i * w * 0.17; c.fillStyle = '#4a3018'; c.fillRect(x - 6, y - 12, 56, 6); [x + 6, x + 38].forEach(function (cx) { c.beginPath(); c.arc(cx, y, 9, 0, 7); c.fill(); }); crate(c, x, y - 12, 24); crate(c, x + 25, y - 12, 24, '#c4a46a'); spr(c, i === 1 ? 'npc_merchant' : 'npc_ronin', x + 62, y + h * 0.04, z, false, Math.floor(t / 150 + i)); } if (foe) { var k = Math.min(1, p); for (i = 0; i < 5; i++) spr(c, 'npc_ninja', -40 + (x0 + i * 40) * k * 0.9 + i * 12, h * (0.55 + (i % 2) * 0.24), z * 0.95, false, Math.floor(t / 120 + i)); } tag(c, w, word + ' ' + Math.min(100, Math.round(p * 67)) + '%'); }; }
    function night(word, who) { return function (c, w, h, p, t) { back(c, w, h); var bm = im(BG + 'tac_bamboo.jpg'); if (bm) cover(c, bm, w, h * 0.66, 0.4); ground(c, w, h, h * 0.56, '#3c4030', '#23261c'); c.fillStyle = WB ? 'rgba(6,10,32,.18)' : 'rgba(6,10,32,.55)'; c.fillRect(0, 0, w, h); var i, z = h * 0.19; for (i = 0; i < 3; i++) { var gx = w * (0.42 + i * 0.2) + Math.sin(t / 1600 + i * 2.4) * w * 0.07, gy = h * (0.6 + (i % 2) * 0.09), g = c.createRadialGradient(gx, gy - z * 0.4, 4, gx, gy - z * 0.4, z * 0.8); g.addColorStop(0, 'rgba(255,200,90,.55)'); g.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = g; c.fillRect(gx - z, gy - z * 1.4, z * 2, z * 2); spr(c, who || 'npc_samurai', gx, gy, z, Math.cos(t / 1600 + i * 2.4) < 0, Math.floor(t / 200 + i)); } var nx = w * (0.06 + Math.min(1.5, p) * 0.5); c.globalAlpha = 0.92; spr(c, 'npc_ninja', nx, h * 0.73 + Math.sin(t / 240) * 2, z * 1.1, false, Math.floor(t / 190)); c.globalAlpha = 1; tag(c, w, word + ' ' + Math.min(100, Math.round(p * 67)) + '%'); }; }
    DRAW.guard = convoy('護送路程', 0); DRAW.route = convoy('商路走完', 0); DRAW.raid = convoy('包圍', 1); DRAW.snatch = convoy('逼近糧隊', 1);
    DRAW.nuke = night('追近', 'npc_ninja'); DRAW.kill = night('接近目標'); DRAW.spy = night('潛入'); DRAW.steal = night('得手'); DRAW.burn = night('火種就位'); DRAW.rumor = line('聽到的人', ['npc_merchant', 'npc_farmer', 'npc_miko', 'npc_child', 'npc_monk']);
    DRAW.talent = line('打聽過', ['npc_ronin', 'npc_samurai', 'npc_monk', 'npc_artisan']); DRAW.trend = line('跟風', ['npc_merchant', 'npc_miko', 'npc_child', 'npc_farmer']); DRAW.treasure = goods('看過', '#5a3a7a', ['npc_merchant']); DRAW.debt = goods('討回', '#8a7a2a', ['npc_ronin', 'npc_merchant']);
    DRAW.boat = fleet('我方出船', 1); DRAW.coast = fleet('靠岸', 0); DRAW.harbor = fleet('港口巡防', 1);
  })();

  /* v8.45 Gemini 的主命底圖（CMD-281，中原版 CMD-283）：各種差事換上自己的現場；圖還沒載到時照舊用程式畫的 */
  var WB = null, WORKBG = { till: 'field', wall: 'castle', extend: 'castle', fort: 'fort', shipyard: 'shipyard', bigship: 'shipyard', iron: 'shipyard', trade: 'street', ad: 'street', shop: 'street', rumor: 'street', talent: 'street', trend: 'street', treasure: 'street', debt: 'street', loan: 'street', invest: 'street', conscript: 'village', drill: 'village', escort: 'sea', toll: 'sea', seadrill: 'sea', block: 'sea', boat: 'sea', coast: 'sea', harbor: 'sea', mine: 'mine', horse: 'ranch', court: 'court', patrol: 'highway', guard: 'highway', route: 'highway', raid: 'highway', snatch: 'highway', genin: 'night', nuke: 'night', kill: 'night', spy: 'night', steal: 'night', burn: 'night' };
  Object.keys(WORKBG).forEach(function (k) { var f = DRAW[k]; if (!f) return; DRAW[k] = function (c, w, h, p, t) { WB = im(A2 + 'bg/work_' + (Q(here(G.state)).land === 'cn' ? 'cn_' : '') + WORKBG[k] + '.webp'); if (WB) cover(c, WB, w, h, 0.4); try { f(c, w, h, p, t); } finally { WB = null; } }; });

  function loop() {
    tick = 0; if (!ov) return; var cv = $('vt-cv'), w = ov.clientWidth, h = ov.clientHeight, d = Math.min(2, window.devicePixelRatio || 1), X = ov._x, t = performance.now(); if (!w) return; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); ov._k = ''; }
    var still = !X.draw, key = still ? X.bg + w + 'x' + h + (X.night || 0) : Math.floor(t / 90); if (key !== ov._k) { var c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); var hh = w < h ? h * 0.66 : h; if (X.draw) { X.draw(c, w, hh, ov._p, t); ov._k = key; } else { var i = im(X.bg); if (i) { cover(c, i, w, hh, 0.4); ov._k = key; } if (X.night) { c.fillStyle = 'rgba(8,14,44,.42)'; c.fillRect(0, 0, w, hh); } } if (hh < h) { c.fillStyle = '#17120c'; c.fillRect(0, hh, w, h - hh); } }
    tick = requestAnimationFrame(loop);
  }

  /* ---------- 主命牌 ---------- */
  // v8.42 手上沒有主命時，主命牌改指向下一次評定
  function meetChip(s, e, big) {
    var h = s.career && s.career.rankLevel >= 1 ? V7Axis.home(s) : null; if (h == null || !big || ov || s.ending || s.pendingEventId || V7Map.busy || V7Axis.open || document.querySelector('.in-fac,#ax-ov,#dlg-ov')) return false; css();
    if (!e) { e = document.createElement('button'); e.id = 'vt-chip'; document.body.appendChild(e); e._t = ''; }
    var k = here(s), nx = s.month % 2 ? s.month + 2 : s.month + 1, n = (nx - s.month) * 30 - T.day(s) + 1;
    e.onclick = function () { var x = $('vt-chip'); if (x) x.remove(); if (here(G.state) !== h) return travel(h); T.spend(n); R(); };
    e.className = ''; var t = '<b>' + (k === h ? '歇到評定' : '回' + kn(h) + '評定') + '</b>　' + ((nx - 1) % 12 + 1) + ' 月上旬<small>' + (k === h ? '點這裡歇到那天（' + n + ' 天）' : '在' + kn(h) + '，點這裡回去') + '</small>'; if (e._t !== t) { e._t = t; e.innerHTML = t; } return true;
  }
  function chip() {
    var s = G.state, m = s && s.flags.meirei, e = $('vt-chip'), big = document.body.classList.contains('mp-full'); if (s && fighting()) { if (e) e.remove(); return; } if (!m && s && meetChip(s, e, big)) return; if (e) e.onclick = open; if (!m || !big || ov || s.ending || V7Map.busy || document.querySelector('.in-fac')) { if (e) e.remove(); return; } css();
    if (!e) { e = document.createElement('button'); e.id = 'vt-chip'; e.onclick = open; document.body.appendChild(e); } var go = goal(s, m), p = T.prog(s, m), ok = p >= m.goal; e.className = go == null && !ok ? 'go' : '';
    var t = '<b>主命・' + esc(T.kname(m.k)) + '</b>　剩 ' + left(s, m) + ' 天<small>' + (ok ? '✓ 已達成' + (go != null ? '，回' + kn(go) + '覆命' : '，點這裡歇到' + V7Hyojo.meetName(s)) : (m.goal > 1 ? '進度 ' + Math.floor(p / m.goal * 100) + '%　' : '') + (go == null ? '點這裡就地辦理' : '要去' + kn(go) + '，點這裡動身')) + '</small>'; if (e._t !== t) { e._t = t; e.innerHTML = t; }
  }
  function after() {
    var s = G && G.state; if (!s) return; if (ov || view) { if (lock(s) || ov && ov._m !== s.flags.meirei || V7Axis.open || V7Grid2.busy || V7Duel.busy || V7War.busy || V7Campaign.busy || $('dlg-ov')) { hide(); if (!s.flags.meirei) view = 0; } else if (ov) draw(); } chip();
  }
  window.V7Task = { make: make, name: name, has: function (k) { return !!(W[k] || INF[k] || SV[k] || EXT[k] || /^(survey|ship|deal)$/.test(k)); }, work: function (k) { return !!W[k]; }, inf: function (k) { return !!INF[k]; }, open: open, hide: hide, get on() { return !!ov; }, _dbg: { DRAW: DRAW, W: W, INF: INF, SV: SV, EXT: EXT, probe: probe, act: act, infGo: infGo, goal: goal, infP: infP, P: P },
    init: function (game, render) { G = game; R = render; T = V7Axis.T; css(); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { after(); } catch (e) { console.error('v7 task', e); } }; } };
})();
