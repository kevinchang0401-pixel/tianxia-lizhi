/* v8.03 家族：成親後生兒育女、教養、元服、聯姻；一代人落幕時，成年的孩子可以接手，世界照舊往下走。另有寄騎與奪取主家。
 * 狀態：flags.kids=[{n 名,sx,b 出生(年×12+月),p 六項資質,e 六項教養加成,sk 技能,f 教養方向,bd 親近,ad 已元服,way 元服後的去處,wed 聯姻勢力,mo 這個月已陪過}]、flags.kidQ 待處理的事、flags.kidM 上次生產、
 *       flags.anc=[{n,y,age,t}] 歷代先人；家臣名單裡 yo:1 的是主君撥來的寄騎，flags.yoM 上次請撥的月。CSS 前綴 ie-。 */
(function () {
  'use strict';
  var G, R, msg = '', keep = 0, on = 0, AB = ['統御', '武力', '智力', '政治', '外交', '魅力'];
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function any(L) { return L[rnd(L.length)]; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function absM(s) { return s.year * 12 + s.month; }
  function K() { return V7Kuni.K; }
  function chr(id) { return G.getCharacterById(id); }
  function rank(s) { return (s.career && s.career.rankLevel) || 0; }
  function kids(s) { return s.flags.kids || (s.flags.kids = []); }
  function age(s, k) { return Math.floor((absM(s) - k.b) / 12); }
  function cnH(s) { var c = V7Hero.cid() && chr(V7Hero.cid()); return c ? c.world === '三國' : /sanguo/.test(V7Hero.img()) || s.flags.famCn === 1; }
  function free() { var s = G.state; return s && !s.pendingEventId && !s.ending && !on; }
  function log(t) { G._pushLog('【家族】' + t); }

  /* ================= 名字 ================= */
  var BOY = ['竹丸', '虎松', '龜千代', '鶴丸', '松若', '梅千代', '菊丸', '犬千代', '長丸', '熊若'], GIRL = ['阿初', '小夜', '千鶴', '阿菊', '阿綾', '小雪', '阿春', '琴', '阿楓', '志乃'], CBOY = ['阿虎', '阿奴', '虎兒', '阿平', '小寶', '阿安'], CGIRL = ['阿鸞', '婉兒', '阿蘭', '小玉', '阿昭', '青兒'];
  var MAN = ['忠次', '長政', '信高', '義直', '宗茂', '景綱', '正家', '秀久', '元信', '重長', '直政', '晴信'], CMAN = ['恢', '紹', '琮', '平', '毅', '瑾', '承', '延', '謙', '朗'], CWOM = ['昭', '蘭', '婉', '瑤', '儀', '淑'];
  var DBL = /^(諸葛|司馬|夏侯|太史|公孫|皇甫|令狐|上官|歐陽|鍾離)/;
  function surname(n, cn) { var m; if (cn) return (m = DBL.exec(n)) ? m[1] : n.slice(0, 1); if (n.length <= 3) return n.slice(0, n.length === 3 ? 1 : 2); if (n.length === 4) return n.slice(0, 2); if (/[郎衛門助兵丞]$/.test(n)) return n.slice(0, 2); return n.slice(0, n.length === 5 ? 3 : 4); }
  function full(s, k) { return k.ad ? (k.sx === 'f' && !cnH(s) ? k.n : surname(V7Hero.name(), cnH(s)) + k.n) : k.n; }
  function img(s, k) { var c = cnH(s), a = age(s, k); return a >= 15 ? '../assets/art2/hero/' + k.sx + '_' + (k.f === 2 ? 'tea' : 'samurai') + '_' + (c ? 'sanguo' : 'sengoku') + '.webp' : '../assets/art2/town/' + (c ? k.sx === 'm' ? 'folk_cn/boy' : 'folk_cn/girl' : k.sx === 'm' ? 'folk/child_boy' : 'folk/child_girl') + '.webp'; }

  /* ================= 資質與教養 ================= */
  var FO = [['武', '道場裡摔打', ['武力', '統御'], ['武藝', '馬術']], ['文', '跟先生讀書', ['智力', '政治'], ['兵法', '算術']], ['禮', '學禮法與茶', ['外交', '魅力'], ['禮法', '茶道']]];
  function val(s, k, i) { return cl(Math.round(k.p[i] * (0.35 + 0.65 * Math.min(1, age(s, k) / 17)) + (k.e[i] || 0)), 1, 100); }
  function born(s, sx) { var c = chr((s.relationships || {}).spouseId) || {}; return { n: '', sx: sx, b: absM(s), p: AB.map(function (a) { return cl(Math.round(((s.born && s.born[a]) || 50) * 0.5 + (c[a] || 50) * 0.5 - 10 + rnd(25)), 20, 96); }), e: [0, 0, 0, 0, 0, 0], sk: {}, f: null, bd: 40 }; }
  function lesson(k, n) { var F = FO[k.f == null ? rnd(3) : k.f]; F[2].forEach(function (a) { var i = AB.indexOf(a); k.e[i] = Math.min(18, (k.e[i] || 0) + n); }); F[3].forEach(function (t) { k.sk[t] = Math.min(60, (k.sk[t] || 0) + n * 4); }); return F; }

  /* ================= 每月 ================= */
  function month(s) {
    var L = kids(s), sp = (s.relationships || {}).spouseId, a = V7Axis.age(s), Q = s.flags.kidQ;
    if (!Q && sp && !(s.flags.dead || {})[sp] && a < 58 && L.length < 4 && absM(s) - (s.flags.kidM || -99) >= 18 && Math.random() < 0.07) { s.flags.kidQ = { t: 'birth', sx: Math.random() < 0.5 ? 'm' : 'f' }; s.flags.kidM = absM(s); return; }
    L.forEach(function (k, i) { var y = age(s, k); if (s.month === 1 && y >= 6 && y <= 16 && k.f != null) lesson(k, 1); if (s.flags.kidQ) return; if (y >= 6 && k.f == null) s.flags.kidQ = { t: 'school', i: i }; else if (y >= 15 && !k.ad) s.flags.kidQ = { t: 'adult', i: i }; });
    var g = L.filter(function (k) { return k.way === 'home'; }).length * 10; if (g) s.gold += g;
    yoClean(s);
  }
  async function event() {
    var s = G.state, q = s.flags.kidQ, cn = cnH(s), k; if (!q || on) return; on = 1; s.flags.kidQ = null;
    try {
      if (q.t === 'birth') {
        var sp = chr((s.relationships || {}).spouseId), N = (cn ? q.sx === 'm' ? CBOY : CGIRL : q.sx === 'm' ? BOY : GIRL).filter(function (n) { return !kids(s).some(function (x) { return x.n === n; }); }).sort(function () { return Math.random() - 0.5; }).slice(0, 4); k = born(s, q.sx);
        k.n = await V7Roads.ask({ t: q.sx === 'm' ? '是個男孩' : '是個女孩', d: '屋裡傳來響亮的哭聲。' + (sp ? sp.name + '抱著孩子，笑著看你。' : '') + '給孩子取什麼名字？', img: sp && V7Axis.face(sp.id), bg: '../assets/bg/dlg_tea.jpg', o: N.map(function (n) { return [n, n]; }) }); s = G.state; kids(s).push(k); log(k.n + '出生了。'); if (window.V7Hyojo) V7Hyojo.toast(k.n + '出生了');
      } else if (q.t === 'school') {
        k = kids(s)[q.i]; if (!k) return; k.f = await V7Roads.ask({ t: k.n + ' ' + age(s, k) + ' 歲了', d: '孩子每天在院子裡追雞，該開始學點東西了。', img: img(s, k), bg: '../assets/bg/dlg_tea.jpg', o: FO.map(function (f, i) { return [f[1] + '（' + f[2].join('、') + '）', i]; }) }); log('讓' + k.n + FO[k.f][1] + '。');
      } else if (q.t === 'adult') {
        k = kids(s)[q.i]; if (!k) return; var old = k.n, M = (cn ? k.sx === 'm' ? CMAN : CWOM : k.sx === 'm' ? MAN : [old]).slice().sort(function () { return Math.random() - 0.5; }).slice(0, 3);
        if (M.length > 1) k.n = await V7Roads.ask({ t: old + '的' + (cn ? '冠禮' : '元服'), d: '孩子跪在你面前，背挺得很直。替' + (k.sx === 'm' ? '他' : '她') + '取個大人的名字。', img: img(s, k), bg: '../assets/bg/dlg_hall.jpg', o: M.map(function (n) { return [surname(V7Hero.name(), cn) + n, n]; }) }); k.ad = 1; s = G.state;
        k.way = await V7Roads.ask({ t: full(s, k) + '成人了', d: '「請吩咐，我該往哪裡去？」', img: img(s, k), bg: '../assets/bg/dlg_hall.jpg', o: [['留在家裡幫忙（每月 +10 貫）', 'home'], rank(s) >= 1 ? ['送去主君身邊當近侍（主君好感 +12）', 'lord'] : ['託人介紹到大名家見世面（名望 +3）', 'see'], ['出門遊歷三年（武力、智力大進）', 'trip']] }); s = G.state;
        if (k.way === 'lord') s.affinity[s.career.lordId] = cl((s.affinity[s.career.lordId] || 0) + 12, 0, 100); if (k.way === 'see') s.stats.名望 = cl(s.stats.名望 + 3, 0, 100); if (k.way === 'trip') { k.e[1] += 6; k.e[2] += 6; k.sk.武藝 = Math.min(70, (k.sk.武藝 || 0) + 15); } else { k.e[3] += 3; k.e[4] += 3; } log(full(s, k) + '成人。');
      }
    } finally { on = 0; } R();
  }

  /* ================= 家族畫面（自宅） ================= */
  function facs(s) { // 可以聯姻的家：跟你同一塊土地、還有領國、不是自家
    var me = V7Kuni.myFac(s), l = K().by[s.flags.kuni || 0].land; return K().fac.map(function (f, i) { return i; }).filter(function (i) { return !K().fac[i].hide && i !== me && K().kuni.some(function (q) { return q.land === l && V7Kuni.owner(s, q.i) === i; }); });
  }
  function draw() {
    var b = $('ie-panel'); if (!b) return; var s = G.state, L = kids(s), sp = chr((s.relationships || {}).spouseId), A = s.flags.anc || [], big = V7Kuni.myFac(s) === -1 || rank(s) >= 5, h = '<p>' + (sp ? '配偶 <b>' + esc(sp.name) + '</b>。' : '還沒有成親。好感 85、名望 40 以上可以提親。') + (A.length ? '　第 ' + (A.length + 1) + ' 代當主' : '') + '</p>';
    var fig = function (src, n, ht) { return '<figure style="margin:0;display:flex;flex-direction:column;align-items:center;min-width:0;flex:0 1 96px"><img src="' + esc(V7Pic.cut(src || '')) + '" alt="" style="height:' + ht + 'px;width:100%;object-fit:contain;object-position:bottom"><figcaption style="font-size:14px;white-space:nowrap">' + esc(n) + '</figcaption></figure>'; }, me = V7Axis.face(V7Hero.cid()) || '../assets/art2/hero/m_samurai_sengoku.webp';
    h = '<div style="display:flex;align-items:flex-end;justify-content:center;gap:4px;padding:8px 4px 4px;border-radius:8px;background:linear-gradient(#efe2bd 0 72%,#b89a62 72%)">' + fig(me, V7Hero.name(), 150) + (sp ? fig(V7Axis.face(sp.id), sp.name, 140) : '') + L.slice(0, 4).map(function (k) { return fig(img(s, k), k.n, Math.round(60 + Math.min(18, age(s, k)) * 4.5)); }).join('') + '</div>' + h;
    h += L.length ? '<div class="yo-l">' + L.map(function (k, i) {
      var y = age(s, k); return '<div><img src="' + img(s, k) + '" alt="" style="float:left;width:74px;height:92px;object-fit:cover;object-position:50% 0;margin-right:9px;border-radius:6px"><b>' + esc(full(s, k)) + '</b>　' + y + ' 歲<br><small>' + AB.map(function (a, j) { return a + ' ' + val(s, k, j); }).join('　') + '<br>' + (k.f == null ? '還小' : FO[k.f][1]) + (k.wed != null ? '・與' + esc(K().fac[k.wed].n) + '聯姻' : k.ad ? '・' + { home: '在家幫忙', lord: '主君近侍', see: '在外見習', trip: '遊歷四方', war: '帶兵出征' }[k.way] : '') + '</small><br style="clear:both"><button data-ie="t' + i + '"' + (k.mo === absM(s) || y < 3 || !free() ? ' disabled' : '') + '>' + (y < 3 ? '還在學走路' : k.mo === absM(s) ? '這個月陪過了' : y < 15 ? '親自教他（5 日）'.replace('他', k.sx === 'f' ? '她' : '他') : '一起喝茶談心（3 日）') + '</button>' + (k.ad && k.wed == null && !k.cid && big ? ' <select data-iw="' + i + '"><option value="">談一門親事（150 貫）</option>' + facs(s).map(function (f) { return '<option value="' + f + '">' + esc(K().fac[f].n) + '</option>'; }).join('') + '</select>' : '') + '</div>';
    }).join('') + '</div>' : '<p>膝下還沒有孩子。' + (sp ? '日子久了，自然會有。' : '') + '</p>';
    if (V7Axis.age(s) >= 40 && L.length < 4 && !L.some(function (k) { return k.sx === 'm' || k.ad; })) h += '<p><button data-ie="ad"' + (s.gold < 200 || !free() ? ' disabled' : '') + '>收一名養子（200 貫）</button></p>';
    h += '<p>孩子滿 15 歲元服。這一代落幕時，成年的孩子可以接手，領地、家臣、錢財都留下來，世界照舊往前走。</p>' + (A.length ? '<p><b>先人</b>：' + A.map(function (x) { return esc(x.n) + '（' + x.y + ' 年，' + x.age + ' 歲，' + esc(x.t) + '）'; }).join('、') + '</p>' : '');
    b.innerHTML = h + '<p class="yo-m">' + msg + '</p>';
    b.querySelectorAll('[data-ie]').forEach(function (e) { e.onclick = function () { run(function (s) { if (e.dataset.ie === 'ad') { s.gold -= 200; var k = born(s, 'm'); k.b = absM(s) - (9 + rnd(4)) * 12; k.n = any(cnH(s) ? CBOY : BOY); kids(s).push(k); return '你從寺裡領回一個孩子，叫' + k.n + '。他不太說話，眼睛卻很亮。'; } k = kids(s)[+e.dataset.ie.slice(1)]; k.mo = absM(s); k.bd = cl(k.bd + 6, 0, 100); if (k.ad) { G.advanceDays(3); return full(s, k) + '說起外頭的見聞，你聽著聽著，發現孩子真的長大了。'; } G.advanceDays(5); var F = lesson(k, 1); return '你陪了' + k.n + '五天。' + F[2].join('、') + ' +1。'; }); }; });
    b.querySelectorAll('[data-iw]').forEach(function (e) { e.onchange = function () { if (e.value !== '') run(function (s) { if (s.gold < 150) return '聘禮不夠。'; var f = +e.value, k = kids(s)[+e.dataset.iw], D = s.flags.dipl, p = cl(0.35 + s.stats.名望 / 200 + ((D && D.rel[f]) || 0) / 200, 0.1, 0.95); s.gold -= 50; G.advanceDays(10); if (Math.random() > p) return K().fac[f].n + '婉謝了這門親事。（−50 貫）'; s.gold -= 100; k.wed = f; if (D) D.rel[f] = cl((D.rel[f] || 0) + 35, -100, 100); var l = V7Kuni.lordOf(f); if (l && chr(l)) s.affinity[l] = cl((s.affinity[l] || 0) + 20, 0, 100); return '花轎過了國境。' + full(s, k) + '與' + K().fac[f].n + '結親，兩家關係 +35。'; }); }; });
  }
  function run(fn) { if (!free()) return; on = 1; var t; try { t = fn(G.state); } catch (x) { console.error('v7 ie', x); } on = 0; msg = t || ''; keep = 1; if (t) G._pushLog(t); var ev = !G.state.pendingEventId && G._checkEventTrigger(); if (ev) G.state.pendingEventId = ev.id; else G.checkEnding(); R(); }

  /* ================= 下一代接手 ================= */
  function heirs(s) { return kids(s).filter(function (k) { return age(s, k) >= 15; }).sort(function (a, b) { return a.b - b.b; }); }
  function succeed(k) {
    var s = G.state, f = s.flags, cn = cnH(s), old = V7Hero.cid(), nm, i, c = s.career; if (!s.ending) return false; if (!k.ad) { k.ad = 1; k.n = any(cn ? CMAN : k.sx === 'm' ? MAN : [k.n]); } nm = k.sx === 'f' && !cn ? surname(V7Hero.name(), cn) + k.n : full(s, k); var a = age(s, k), pic = img(s, k), ab = AB.map(function (x, j) { return val(s, k, j); }), sk = {};
    (f.anc = f.anc || []).push({ n: V7Hero.name(), y: s.year, age: V7Axis.age(s), t: s.ending.name }); f.famCn = cn ? 1 : 0; if (old) { (f.dead = f.dead || {})[old] = 1; }
    Object.keys(s.skills).forEach(function (x) { sk[x] = Math.round(Math.max(k.sk[x] || 0, s.skills[x] * 0.3)); }); Object.keys(k.sk).forEach(function (x) { if (sk[x] == null) sk[x] = k.sk[x]; }); s.skills = sk; AB.forEach(function (x, j) { s.born[x] = cl(k.p[j] + (k.e[j] || 0), 1, 100); s.abil[x] = ab[j]; });
    s.hero = { cid: null, name: nm, img: pic, age: a - (s.year - (f.y0 || 1560)) }; s.gender = k.sx; s.playerName = nm; s.ending = null; ['edSeen', 'edWhy', 'featNew', 'ill', 'ageMsg', 'legacySaved', 'sick', 'meirei', 'job', 'peers', 'kidQ', 'kidM', 'isMarried', 'nuke'].forEach(function (x) { delete f[x]; }); f.feats = [];
    s.relationships = Object.assign({}, s.relationships, { bondedIds: [], spouseId: null, spouseName: null }); f.sworn = []; Object.keys(s.affinity).forEach(function (x) { s.affinity[x] = Math.round(s.affinity[x] * 0.5); }); s.stats.名望 = Math.round(s.stats.名望 * 0.55) + 5; s.stats.武藝 = Math.round(10 + s.abil.武力 * 0.25); s.stats.商才 = Math.max(Math.round(s.stats.商才 * 0.5), Math.round(8 + s.abil.智力 * 0.2)); V7Life.tire(s, -100);
    if (rank(s) >= 1) { var rp = new window.V7RankPromotion(), lv = Object.keys(f.conq || {}).length ? c.rankLevel : Math.max(1, c.rankLevel - 2), z = rp.getRankInfo(lv); c.rankLevel = lv; c.rankId = z.id; c.rankName = z.name; c.merit = z.minMerit; s.affinity[c.lordId] = Math.max(35, s.affinity[c.lordId] || 0); }
    if (f.path) { f.path.lv = Math.max(1, f.path.lv - 1); f.path.merit = V7Hyojo.PATHS[f.path.id].ladder[f.path.lv - 1][1]; } ((f.ret || {}).list || []).forEach(function (m) { m.loy = cl(m.loy - 12, 30, 100); }); if (k.cid && f.ret) f.ret.list = f.ret.list.filter(function (m) { return m.id !== k.cid; }); f.kids = []; V7Kuni.apply(); if (V7Kuni.syncDead) V7Kuni.syncDead(s);
    s.logs = [s.year + '年' + s.month + '月：' + nm + '（' + a + ' 歲）接下了家業。']; log(nm + '繼承家業，成為第 ' + (f.anc.length + 1) + ' 代當主。'); return true;
  }

  /* ================= 寄騎與奪取主家（城・仕官頁） ================= */
  function yo(s) { return ((s.flags.ret || {}).list || []).filter(function (m) { return m.yo; }); }
  function yoClean(s) { // 離開主家，或主家換人，寄騎就回去
    var r = s.flags.ret; if (!r) return; var f = rank(s) >= 1 ? s.career.fac || 0 : null, n = r.list.length; r.list = r.list.filter(function (m) { return !m.yo || m.yf === f; }); if (r.list.length < n) G._pushLog('【寄騎】主君撥來的寄騎各自回去了。');
  }
  function mates(s) { var f = s.career.fac || 0; return G.data.characters.filter(function (c) { return V7Kuni.affil(c) === f && c.id !== s.career.lordId && !V7Kuni.taken(s, c.id) && !(s.flags.dead || {})[c.id] && V7World.same(c.id); }); }
  function usurpP(s) { var M = mates(s), n = M.filter(function (c) { return (s.affinity[c.id] || 0) >= 50; }).length, t = Math.min(12, Math.max(3, M.length)); return { n: n, t: t, p: cl(0.05 + n / t * 0.6 + (((s.abil || {}).魅力 || 40) - 50) / 250 + (rank(s) - 6) * 0.08 + ((s.flags.ret || {}).list || []).length * 0.015, 0.03, 0.88) }; }
  function career(box, row, bt) { // 由 v7_axis 的仕官頁呼叫
    var s = G.state, r = rank(s), Y = yo(s), max = cl(r - 2, 0, 3); if (r < 1) return;
    if (r >= 3) box.appendChild(row('<b>寄騎</b>　' + (Y.length ? Y.map(function (m) { return esc(chr(m.id).name) + '（忠誠 ' + Math.round(m.loy) + '）'; }).join('、') : '還沒有') + '<br><span class="v7note">主君撥給你帶的人，會跟你上陣，俸祿由主家付。離開主家時會回去；忠誠 75 以上，可以請主君准他當你的直臣。上限 ' + max + ' 人。</span>', [bt('請主君撥一名寄騎', function () { act(function (s) {
      var L = mates(s).filter(function (c) { return !K().fac.some(function (x, i) { return V7Kuni.lordOf(i) === c.id; }); }).sort(function (a, b) { return a.統御 + a.武力 - b.統御 - b.武力; }), c = L[Math.floor(L.length * cl(0.2 + r * 0.08 + Math.random() * 0.3, 0, 0.95))]; s.flags.yoM = absM(s); G.advanceDays(3); if (!c) return '主君翻了翻名簿：「現在沒有人手可以撥給你。」'; s.flags.ret = s.flags.ret || { list: [], pool: [], poolM: '' }; s.flags.ret.list.push({ id: c.id, loy: 50, kuni: null, yo: 1, yf: s.career.fac || 0 }); return s.career.lordName + '點了頭：「' + c.name + '，你去跟著他。」' + c.name + '成為你的寄騎。'; }); }, Y.length >= max || (s.flags.yoM && absM(s) - s.flags.yoM < 3) || (s.affinity[s.career.lordId] || 0) < 40)].concat(Y.filter(function (m) { return m.loy >= 75; }).map(function (m) { return bt('請准' + chr(m.id).name + '為直臣（150 貫）', function () { act(function (s) { s.gold -= 150; var x = yo(s).filter(function (y) { return y.id === m.id; })[0]; delete x.yo; delete x.yf; x.loy = 85; return chr(m.id).name + '換上了你家的家紋：「往後，這條命就是您的。」'; }); }, s.gold < 150); }))));
    if (r >= 6) { var u = usurpP(s); box.appendChild(row('<b>奪取主家</b>　家中願意站在你這邊的重臣 <b>' + u.n + '</b>／' + u.t + '（好感 50 以上）<br><span class="v7note">不等主君過世，直接控制本城。成功就成為當主，惡名大增；失敗會被逐出，領地全數沒收。</span>', [bt('發動政變（把握 ' + Math.round(u.p * 100) + '%）', async function () {
      if (!free()) return; on = 1; var v; try { v = await V7Roads.ask({ t: '今夜，還是永遠不要', d: '城門的守衛已經換成自己人。' + s.career.lordName + '還在內殿喝茶，什麼都不知道。', img: V7Axis.face(s.career.lordId), bg: '../assets/art2/bg/bg_council_' + (cnH(s) ? 'cn' : 'jp') + '.webp', o: [['動手（把握 ' + Math.round(u.p * 100) + '%）', 'y'], ['收手，當作什麼都沒發生', 'n']] }); } finally { on = 0; }
      if (v === 'y') act(function (s) { var w = Math.random() < u.p, ln = s.career.lordName; V7House.usurp(w); if (!w) return '走廊盡頭亮起了火把。' + ln + '身邊的人比你想的還多。你被逐出家門，領地全數沒收。'; var D = s.flags.dipl; if (D) D.infamy = (D.infamy || 0) + 6; return ln + '交出家印，剃髮出家。從今天起，你就是當主。'; });
    }, u.n < 2)])); }
  }
  function act(fn) { run(fn); if (msg && window.V7Systems) V7Systems.say({ ok: true, message: msg }); }

  function init(g, r) {
    G = g; R = r; var ref = $('siege-card'), x = document.createElement('section'); x.className = 'card'; x.id = 'ie-card'; x.style.gridColumn = '1/-1'; x.innerHTML = '<h2>家族</h2><div id="ie-panel"></div>'; ref.parentNode.insertBefore(x, ref);
    var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function () { var y = am.apply(this, arguments); try { if (K() && !this.state.ending) month(this.state); } catch (e) { console.error('v7 ie', e); } return y; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    var where = null, prev = window.V7AfterRender; window.V7AfterRender = function () {
      if (prev) prev.apply(this, arguments); var s = G.state; if (!s || !V7Kuni.K) return; var w = absM(s); if (w !== where) { where = w; if (!keep) msg = ''; } keep = 0; try { draw(); } catch (e) { console.error('v7 ie', e); }
      if (s.flags.kidQ && ok()) setTimeout(function () { if (G.state.flags.kidQ && ok()) event(); }, 80);
    };
  }
  function ok() { return free() && !V7Roads.open && !(window.V7Tabi && V7Tabi.busy) && !V7Map.busy && !document.querySelector('#sc-ov,#ax-ov,#dlg-ov,#du-ov,#g2-ov,#ld-see,.sga-ov') && !(V7Task.on); }
  window.V7Ie = { val: val, img: img, init: init, heirs: function () { return heirs(G.state); }, name: function (k) { return full(G.state, k); }, age: function (k) { return age(G.state, k); }, succeed: succeed, career: career, get busy() { return !!on; }, _dbg: { month: month, event: event, surname: surname, born: born, usurpP: usurpP } };
})();
