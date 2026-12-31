/* v7.88 店裡有誰（kevin 12/25：進建築物後看人像，選要跟誰對話）。
 * at(店)：這一旬在場的人（武將＋町民），依身分分到合適的店，同一旬內不會變。cmds(人)：能對這個人做的事。
 * 街上原本的路人與武將都搬到這裡：第一次搭話就算結識。 */
(function () {
  'use strict';
  var G, R, A = null, KEY = '', MSG = '';
  function s0() { return G.state; }
  function absM(s) { return s.year * 12 + s.month; }
  function when(s) { return absM(s) * 3 + Math.min(2, Math.floor((s.flags.travelDays || 0) / 10)); }
  function hash(t) { var h = 2166136261, i; for (i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1540483477); return (h ^ h >>> 15) >>> 0; }
  function chr(id) { return G.getCharacterById(id); }
  /* 身分：僧、商、女、劍、忍、文、武 */
  function kind(c) {
    var t = (c.tag || '') + c.name; if (/僧|法主|寺|上人|道士|方士|仙/.test(t)) return '僧'; if (/商|納屋|茶聖|茶人/.test(t)) return '商'; if (/姬|正室|賢母|女|夫人|御前/.test(t)) return '女';
    if (/忍|伊賀|甲賀|風魔|透波/.test(t)) return '忍'; if (/劍豪|浪人|傭兵|槍豪|俠/.test(t)) return '劍'; return Math.max(c.智力 || 0, c.政治 || 0) > (c.武力 || 0) + 8 ? '文' : '武';
  }
  var GO = { 僧: ['jisha', 'cha', 'jisha'], 商: ['shou', 'cha', 'sakaba'], 女: ['cha', 'jisha', 'kuge'], 忍: ['sakaba', 'minka', 'iyaku'], 劍: ['dojo', 'sakaba', 'dojo'], 文: ['gaku', 'cha', 'kuge'], 武: ['dojo', 'uma', 'kaji', 'sakaba'] };
  // 町民各有常去的店（立繪檔名對照，日本與中原共用）
  var HAUNT = [[/monk|miko|daoist|lantern|fortune|caster/, ['jisha', 'jisha', 'cha']], [/ronin|swords(woman)|ranger/, ['dojo', 'sakaba']], [/blacksmith|swordsmith|carpenter/, ['kaji']], [/scholar|elder_man|villageelder|storyteller/, ['gaku', 'cha']], [/noble|gentry|biwa/, ['kuge', 'cha']], [/dancer|innkeeper|waiter|cook|brewer|fisher/, ['sakaba', 'kuge']], [/tea|baker|cakegirl|potter/, ['cha']], [/peddler|merchant|weaver|dock/, ['shou', 'kome']], [/farmer|farmwoman/, ['kome', 'minka', 'jisha']], [/courier|guard|hunter/, ['uma', 'shiro', 'iyaku']], [/herbalist|woodcutter|elder_woman|oldwoman/, ['iyaku']], [/child|boy|girl/, ['minka', 'jisha']]];
  var HZGO = { n: ['hn_yado', 'hn_drill', 'hn_kaji', 'hn_yaku', 'hn_head'], p: ['hp_bar', 'hp_dock', 'hp_shou', 'hp_gun', 'hp_head'] };
  /* o：{ids 這裡有的店, cn, hz, mach, folks, folkDir, hosts 店主用掉的立繪} */
  function build(o) {
    var s = s0(), k = s.flags.kuni || 0, w = when(s), place = [k, s.locationId, o.mach, o.hz ? o.hz.t + o.hz.k : ''].join(':'), key = place + ':' + w + ':' + V7Hero.cid(); if (key === KEY && A) return A; KEY = key; A = {}; o.ids.forEach(function (i) { A[i] = []; });
    function put(i, p, max) { if (!A[i] || A[i].length >= max) return false; A[i].push(p); return true; }
    var era = V7Era.on(s), used = {}, me = V7Hero.cid(), f = V7Kuni.owner(s, k);
    function person(c, role) { used[c.id] = 1; return { t: 'c', id: c.id, n: c.name, k: kind(c), img: V7Axis.face(c.id), role: role || (c.tag || '').split('/').pop() || '武將' }; }
    // 城裡：這一家的主公與留守的人
    if (A.shiro && !o.hz) {
      if (f >= 0) { var ld = chr(V7Kuni.lordOf(f)); if (ld && ld.id !== me && V7Kuni.capital(s, f) === k && V7Axis.face(ld.id)) { var pl = person(ld, V7Kuni.myFac(s) === f ? '主公' : V7Kuni.K.fac[f].n + '當主'); pl.lord = 1; put('shiro', pl, 4); }
        V7Kuni.garrison(s, k, 10).filter(function (c) { return V7Kuni.affil(c) === f && V7Kuni.kuniOf(c) === k && !used[c.id] && c.id !== me && V7Axis.face(c.id); }).sort(function (a, b) { return hash(a.id + w) - hash(b.id + w); }).slice(0, 2).forEach(function (c) { put('shiro', person(c), 3); }); }
      else if (f === -1) (((s.flags.ret || {}).list) || []).slice(0, 3).forEach(function (m) { var c = chr(m.id); if (c && V7Axis.face(c.id)) put('shiro', person(c, '家臣'), 3); });
    }
    var L = (G.data.characters || []).filter(function (c) { return !used[c.id] && c.id !== me && V7Axis.face(c.id) && !(s.relationships && s.relationships.spouseId === c.id) && (o.cn ? c.world === '三國' : c.world !== '三國') && (o.cn || !era || V7Kuni.kuniOf(c) === k || V7Kuni.affil(c) == null); });
    if (o.hz) L = L.filter(function (c) { return (o.hz.t === 'n' ? /忍|伊賀|甲賀|風魔|透波/ : /水軍|海賊|九鬼/).test(c.tag || ''); });
    L = L.map(function (c) { return [(V7Kuni.kuniOf(c) === k ? 0 : 1) + ((s.affinity || {})[c.id] ? -0.3 : 0) + hash(c.id + place + w) / 4294967296 * 0.9, c]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, o.hz ? 4 : 9).map(function (x) { return x[1]; });
    L.forEach(function (c, i) { var g = o.hz ? HZGO[o.hz.t] : GO[kind(c)], h = hash(c.id + 'at' + w), p = person(c), j; for (j = 0; j < g.length; j++) if (put(g[(h + j) % g.length], p, 2)) return; put(o.hz ? g[i % 4] : 'sakaba', p, 4); });
    // 町民：每間店一位，跟店主不同人
    var FK = o.folks.slice().sort(function (a, b) { return hash(a[2] + w + place) - hash(b[2] + w + place); }), fu = {};
    o.ids.forEach(function (i, n) {
      if (i === 'ie' || i === 'h_out') return; var v = FK.filter(function (x) { if (fu[x[2]] || o.hosts[i] && x[0].indexOf(o.hosts[i]) >= 0) return false; if (o.hz) return true; var h = HAUNT.filter(function (q) { return q[0].test(x[0]); })[0]; return h ? h[1].indexOf(i) >= 0 : i === 'sakaba'; })[0];
      if (v) { fu[v[2]] = 1; A[i].push({ t: 'f', id: 'f:' + v[2], key: v[0], n: v[2], img: o.folkDir + v[0] + '.webp', line: v[3], role: o.hz ? V7Land.hideName(o.hz) : o.cn ? '街坊' : '町民', shop: /merchant|peddler|dock|weaver/.test(v[0]) }); }
    });
    if (A.ie) { var sp = s.relationships && s.relationships.spouseId, sc = sp && chr(sp); if (sc) A.ie.push(person(sc, '配偶')); }
    return A;
  }
  var SAY = {
    僧: ['香灰落下來是什麼樣子，心就是什麼樣子。', '昨夜有人在山門前坐到天亮，今早不見了。', '寺裡的米分得出去，貧僧就睡得著。', '戰場回來的人，先洗手，再談別的。'],
    商: ['米往東走，鹽往西走，中間那一段才是我的飯碗。', '算盤不會騙人，拿算盤的人會。', '下個月海上風大，要進貨就趁現在。', '名聲也是本錢，花掉了可沒處借。'],
    女: ['城裡的消息，廚房總是比書房早知道。', '這條帶子是我自己織的，你倒是第一個問起的。', '別只顧著趕路，飯吃了沒有？', '寫信給遠方的人，墨總是磨得太濃。'],
    忍: ['你剛才進門，先看了窗。不錯。', '我今天沒來過這裡，你也沒看見我。', '南邊的橋下換了人守，走路留點神。', '腳步聲是會認人的。'],
    劍: ['刀鞘比刀更要緊，收得住才算本事。', '昨天那場不算，地上太滑。', '你握過長槍吧？虎口的繭騙不了人。', '找個寬敞的地方，隨時奉陪。'],
    文: ['地圖上一寸，走起來要三天。畫圖的人常忘了這件事。', '這一國的帳，我看了三晚，漏在堤防上。', '好計策說出來都很平常。', '書可以借你，角別折。'],
    武: ['馬要先餵，人再吃飯，這是規矩。', '下雨天野戰最磨人，泥會把草鞋吸走。', '城牆修得再高，也擋不住守城的人想回家。', '改天到營裡來，讓你看看我的槍。']
  }, OLD = ['你來啦，坐，位子給你留著。', '正想找人說話，偏偏就是你。', '上回說到一半的事，我後來想通了。', '有難處就直說，跟我不必繞彎。'], LORD = ['家裡的事，樣樣都要有人扛。你能扛哪一件？', '鄰國最近太安靜了，我反而睡不好。', '抬起頭來說話。', '功勞我都記著，不必急。'];
  function aff(id) { return (s0().affinity || {})[id]; }
  function hello(p) { var s = s0(), a = p.t === 'c' && aff(p.id), c = p.t === 'c' && chr(p.id), T = p.t === 'c' && window.V7Sg && V7Sg.talk(p.id), L = p.t === 'f' ? [p.line] : T && T[a >= 45 ? 2 : a >= 20 ? 1 : 0].length ? T[a >= 45 ? 2 : a >= 20 ? 1 : 0] : p.lord ? LORD : a >= 45 ? OLD : c.台詞 || c.line ? [c.台詞 || c.line].concat(SAY[p.k]) : SAY[p.k]; return L[hash(p.id + when(s) + (p.c || 0)) % L.length]; }
  /* 打聽：町裡誰在哪間店、這國歸誰管、當季的事 */
  function rumor(nameOf) {
    var s = s0(), L = []; Object.keys(A).forEach(function (i) { A[i].forEach(function (p) { if (p.t === 'c') L.push('找' + p.n + '嗎？這幾天常待在' + nameOf(i) + '。'); }); });
    var k = s.flags.kuni || 0, f = V7Kuni.owner(s, k), q = V7Kuni.neighbors(k), j = q[hash(when(s) + 'n') % (q.length || 1)]; if (f >= 0) L.push(V7Kuni.K.by[k].n + '現在歸' + V7Kuni.K.fac[f].n + '管，城裡的事問評定奉行最快。'); if (j != null) { var g = V7Kuni.owner(s, j); L.push('隔壁' + V7Kuni.K.by[j].n + '是' + (g === -1 ? '您自己的地盤' : V7Kuni.K.fac[g].n + '的地盤') + '，過路最好先打聽清楚。'); }
    rumor.i = (rumor.i || 0) + 1; var gs = window.V7Sg && V7Sg.gossip(s.flags.gs = (s.flags.gs || 0) + 1); if (gs && rumor.i % 3) return gs;
    return L[(hash(KEY) + rumor.i) % L.length];
  }
  function meet(p) { var s = s0(); if (p.t !== 'c') return; if (!s.affinity) s.affinity = {}; if (s.affinity[p.id] == null) { s.affinity[p.id] = 5; MSG = '結識了' + p.n + '。'; try { G._pushLog('結識了' + p.n + '。'); } catch (e) { } setTimeout(R, 0); } }
  function best(c) { var m = c['技藝熟練'] || {}, k = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; })[0]; return k && m[k] >= 50 ? k : null; }
  /* 能對這個人做的事：[名稱, 說明, 做法, 是否花日子]；做法回傳字串＝對方說的話 */
  function cmds(p, fid, T) {
    var s = s0(), o = []; o.push(['閒聊', p.t === 'c' ? '聽聽近況，每月一次好感會上升' : '聊兩句', function () { p.c = (p.c || 0) + 1; MSG = ''; if (p.t === 'c') { var t = s.flags.pt || (s.flags.pt = {}); if (t[p.id] !== absM(s)) { t[p.id] = absM(s); s.affinity[p.id] = Math.min(100, (s.affinity[p.id] || 0) + 1); MSG = '好感 +1'; R(); } } return hello(p); }]);
    var tl = p.t === 'f' && window.V7Sg && V7Sg.tale(); if (tl) o.push([tl.n, tl.d, function () { MSG = tl.f(); return ['您想聽這個？好，坐下說。', '這話老人家傳下來的。', '聽過就算，別太當真。'][hash(p.id + MSG) % 3]; }]);
    if (p.t === 'f') { o.push(['打聽消息', '誰在哪裡、附近的情況', function () { MSG = ''; return rumor(T.name); }]); if (p.shop && T.has('shou')) o.push(['看看貨', '到店裡看特產與武具', function () { T.goto('shou', '店舖買賣'); }]); return o; }
    var c = chr(p.id), a = aff(p.id) || 0, rel = s.relationships || {}, sk = best(c), sp = rel.spouseId === p.id;
    function sys(k, x) { return function () { var r = V7Systems.meet(k, p.id, x); MSG = r && (r.message || r.reason) || ''; return r && r.ok === false ? '心意我領了，這回就先算了吧。' : { gift: ['特地帶來的？那我就不客氣了。', '這東西難找，虧你還記得。', '下回空著手來也行。'][hash(p.id + MSG) % 3], train: '今天就到這裡，回去把剛才那一手再走一百遍。', bond: '從今天起，你的事就是我的事。', marry: '……往後，請多指教。' }[k]; }; }
    var sb = c.world === '三國' && window.V7Sg && V7Sg.bio(p.id); if (sb) o.push(['問來歷', '出身、經歷與親友', function () { MSG = sb; return a >= 45 ? '你我之間還問這個？好，從頭說給你聽。' : '說來話長，揀要緊的講吧。'; }]);
    var bo = c.world !== '三國' && window.V7Era && V7Era.bio(p.id, V7Era.on(s) ? s.year : 9999); if (bo && (bo.L.length || bo.f)) o.push(['問來歷', '出身、跟過哪些人家', function () { MSG = (bo.f ? '父 ' + bo.f + '\n' : '') + bo.L.slice(-6).join('\n'); return a >= 45 ? '你我之間還問這個？好，從頭說給你聽。' : ['說來話長，揀要緊的講吧。', '走過的地方多了，自己都快記不清。', '問這個做什麼？……也罷，不是什麼祕密。'][hash(p.id) % 3]; }]);
    if (window.V7En && V7En.known(p.id)) o.push(['人脈', '親友、主從與宿敵，後世的稱號', function () { V7En.show(p.id); return '我認識的人？說起來還真不少。'; }]);
    if (window.V7En && a >= 40 && V7En.cand(p.id).length) o.push(['請人引薦', '備禮 30 貫，請他寫信介紹親友', function () { V7En.intro(p.id); return '好說。紙筆拿來。'; }]);
    if (p.lord) o.push([p.role === '主公' ? '拜謁' : '求見', '仕官、晉升、領俸祿', function () { T.goto('shiro', '仕官・晉升'); }]);
    o.push(['送禮', '50 貫的土產，好感上升', sys('gift', 50)]); if (a >= 30) o.push(['送名物', '150 貫的好東西，好感大增', sys('gift', 150)]);
    if (V7San.free()) { o.push([/cha|jisha|gaku/.test(fid) ? '請喝茶' : '請喝酒', '50 貫，邊喝邊聊', function () { V7San.feast(p.id); MSG = V7San.msg; return MSG.indexOf('酒錢') >= 0 ? '改天吧，看你今天手頭緊。' : '好，再添一杯。'; }]); o.push(['比試', '進入個人戰，對方武力 ' + ((G.getCharacterById(p.id) || {}).武力 || 40), function () { V7San.spar('d', p.id); }]); o.push(['論辯', '比智力與魅力，勝算 ' + Math.round(V7SanDuel.odds('deb', p.id) * 100) + '%', function () { V7San.spar('t', p.id); }]); }
    if (sk) o.push(['請教' + sk, '跟著學十日', sys('train', sk), 1]);
    if (p.k === '商' && T.has('shou')) o.push(['看看貨', '到店裡看特產與武具', function () { T.goto('shou', '店舖買賣'); }]);
    if (a >= 60 && (rel.bondedIds || []).indexOf(p.id) < 0 && !sp) o.push(['結為知己', '情同手足，名望上升', sys('bond')]); if (a >= 85 && !rel.spouseId) o.push(['求婚', '名望 40、聘禮 200 貫', sys('marry')]);
    return o;
  }
  window.V7People = { init: function (g, r) { G = g; R = r; }, build: build, cmds: cmds, hello: hello, meet: meet, aff: aff, get msg() { return MSG; }, set msg(v) { MSG = v; }, _dbg: { kind: kind, rumor: rumor } };
})();
