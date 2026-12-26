/* v8.06 時局：時疫蔓延、囤米推高米價、遷都、暗殺要人。
 * 規則類別對照《太閤立志傳Ⅴ》的公開說明與攻略；文字、數值、程式皆自寫。CSS 沿用 v7_yoko 的 yo-m、yo-l。
 * 狀態：flags.eki={國:{l 輕重 1~3,m 起始月,q 已封關}}、flags.ekiX={國:免疫到期月}、flags.rx={國:米價漲跌 %}、flags.rxE 待處理的米騷動[國]、
 *       flags.seatM 上次遷都月、flags.ans={n 得手次數,m 上次動手月,job:{id,by,pay,m},jobM}、flags.venge={f 勢力,n 剩幾批,lv,m}、flags.shiM 上次遇刺月 */
(function () {
  'use strict';
  var G, R, msg = {}, keep = 0, on = 0, BG = '../assets/bg/', B2 = '../assets/art2/bg/', CH = '../assets/art2/hero/', LV = ['', '零星', '蔓延', '猖獗'];
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function absM(s) { return s.year * 12 + s.month; }
  function K() { return V7Kuni.K; }
  function here(s) { var k = s.flags.kuni; return k == null || !K().by[k] ? 0 : k; }
  function cn(k) { return K().by[k].land === 'cn'; }
  function kn(k) { return K().by[k].n + (cn(k) ? '' : '國'); }
  function fn(f) { return (K().fac[f] || {}).n || '地方勢力'; }
  function sk(s, k) { return (s.skills && s.skills[k]) || 0; }
  function ab(s, k) { return (s.abil && s.abil[k]) || 40; }
  function up(s, k, n) { s.skills[k] = cl(sk(s, k) + n, 0, 100); }
  function fame(s, n) { s.stats.名望 = cl(s.stats.名望 + n, 0, 100); }
  function rank(s) { return (s.career && s.career.rankLevel) || 0; }
  function chr(id) { return G.getCharacterById(id); }
  function own(s) { return Object.keys(s.flags.conq || {}).map(Number); }
  function indep(s) { return rank(s) < 1 && own(s).length > 0; }
  function dom(s, k) { return (s.flags.conq || {})[k] ? V7Naisei.dom(s, k) : null; }
  function free() { var s = G.state; return s && !s.pendingEventId && !s.ending && !on; }
  function log(t) { G._pushLog(t); }
  function toast(t) { if (window.V7Hyojo) V7Hyojo.toast(t); }
  function feat(id, n, path, t) { if (G.addFeat({ id: id, name: n, path: path, summary: t })) toast('功成名就：' + n); }
  function pc(p) { return '（把握 ' + Math.round(p * 100) + '%）'; }
  function btn(a, t, no) { return '<button data-kw="' + a + '"' + (no || !free() ? ' disabled' : '') + '>' + t + '</button> '; }
  function settle() { var ev = !G.state.pendingEventId && G._checkEventTrigger(); if (ev) G.state.pendingEventId = ev.id; else G.checkEnding(); }
  function ask(o) { return V7Roads.ask(o); }
  function tell(t, d, img, bg) { return V7Roads.tell(t, d, img, bg); }
  function brawl(o) { return new Promise(function (ok) { o.done = function (w) { setTimeout(function () { ok(!!w); }, 30); }; V7Grid2.brawl(G, function () { }, o); }); }
  function duel(id, scene) { return new Promise(function (ok) { V7Grid2.startDuel(G, function () { }, { bId: id, scene: scene, done: function (w) { setTimeout(function () { ok(!!w); }, 30); } }); }); }
  function put(id, h, f) {
    var b = $(id); if (!b) return; b.innerHTML = h + '<p class="yo-m">' + (msg[id] || '') + '</p>';
    b.querySelectorAll('[data-kw]').forEach(function (e) { e.onclick = function () { go(id, function () { return f(G.state, e.dataset.kw); }); }; });
  }
  async function go(id, f) { if (!free()) return ''; on = 1; var t; try { t = await f(); } catch (x) { console.error('v7 kuwa', x); } finally { on = 0; } msg[id] = esc(t || ''); keep = 1; if (t) log(t); settle(); R(); return t; }

  /* ================= 時疫 ================= */
  function eki(s) { return s.flags.eki || (s.flags.eki = {}); }
  function sick(s, k) { var e = (s.flags.eki || {})[k]; return e ? e.l : 0; }
  function sickP(s) { return sick(s, here(s)) * 0.004 * (1 - Math.min(5, Math.floor(sk(s, '醫術') / 20)) * 0.14); } // 每日染病機會，給 v7_life 用
  function cured(s, k, why) { delete eki(s)[k]; (s.flags.ekiX = s.flags.ekiX || {})[k] = absM(s) + 24; if (why) log('【時疫】' + kn(k) + why); }
  function hit(s, k, from) {
    eki(s)[k] = { l: 1, m: absM(s) }; var mine = (s.flags.conq || {})[k], t = '【時疫】' + (from == null ? kn(k) + '傳出疫病。' : '疫病從' + kn(from) + '傳進' + kn(k) + '。');
    if (mine || k === here(s)) { log(t); toast(kn(k) + '出現疫病'); } else if (from == null && cn(k) === cn(here(s))) log(t);
  }
  function ekiMonth(s) {
    var E = eki(s), X = s.flags.ekiX || {}, L = Object.keys(E).map(Number), M = absM(s), i;
    if (!L.length && Math.random() < 0.03) { var Q = K().kuni.filter(function (q) { return cn(q.i) === cn(here(s)) && !(X[q.i] > M); }); if (Q.length) hit(s, Q[rnd(Q.length)].i, null); return; }
    L.forEach(function (k) {
      var e = E[k], d = dom(s, k), age = M - e.m, r = Math.random(); if (!e) return;
      if (d) { d.o = Math.max(5, d.o - 3 * e.l); if (Math.random() < 0.08 * e.l) { if (d.a > 1 && rnd(2)) d.a--; else if (d.c > 1) d.c--; log('【時疫】' + kn(k) + '病倒的人太多，田沒人種，店也關了。'); } }
      if (s.flags.nb && s.flags.nb.weak && V7Kuni.owner(s, k) >= 0) { var W = s.flags.nb.weak, w = W[k] || {}; w.mor = Math.max(w.mor || 0, 5 * e.l); w.t = Math.max(w.t || 0, M * 30 + 30); W[k] = w; } // 疫區守軍士氣低落
      if (!e.q && Object.keys(E).length < 12) V7Kuni.neighbors(k).forEach(function (j) { if (!E[j] && !(X[j] > M) && cn(j) === cn(k) && Math.random() < 0.05 * e.l) hit(s, j, k); });
      if (age < 3 ? r < 0.35 : r < 0.1) e.l = Math.min(3, e.l + 1); else if (age >= 3 && r > (e.q ? 0.45 : 0.6)) { e.l--; if (e.l < 1) cured(s, k, (d || k === here(s)) ? '的疫病總算過去了。' : ''); }
    });
  }
  function drawEki() {
    var s = G.state, k = here(s), E = eki(s), e = E[k], d = dom(s, k), L = Object.keys(E).map(Number).filter(function (j) { return cn(j) === cn(k); }), m = sk(s, '醫術'), h = '';
    if (!L.length) return put('eki-panel', '<p>這一帶眼下平安，沒有聽說哪裡鬧疫病。</p>', function () { });
    h = '<p>' + (e ? '<b style="color:#a33">' + esc(kn(k)) + '正有疫病：' + LV[e.l] + '</b>' + (e.q ? '（已封關）' : '') + '。待在這裡容易染病。' : esc(kn(k)) + '目前平安。') + '</p><p>疫區：' + L.map(function (j) { return '<b>' + esc(kn(j)) + '</b>（' + LV[E[j].l] + '）'; }).join('、') + '</p>';
    if (e) {
      h += '<p>' + btn('heal', '義診十日' + (m >= 20 ? pc(healP(s, e)) : '（醫術要 20）'), m < 20) + btn('fund', '出錢施藥（' + 80 * e.l + ' 貫）', s.gold < 80 * e.l) + (d ? btn('lock', e.q ? '重開關口' : '封鎖關口（商業 −1）', !e.q && d.c < 2) : '') + '</p><p>義診可能讓自己也病倒。施藥能壓下一級疫情' + (d ? '；封關後不會再傳到鄰國，也好得快一些' : '') + '。</p>';
    } else h += '<p>疫病會沿著街道傳到鄰國。要幫忙，得到疫區去。</p>';
    put('eki-panel', h, function (s, a) {
      var k = here(s), e = eki(s)[k], d = dom(s, k); if (!e) return '這裡的疫病已經過去了。';
      if (a === 'lock') { if (e.q) { delete e.q; return '關口重新打開，等在外頭的商人一擁而入。'; } e.q = 1; d.c--; return '關口落了柵，外頭的人進不來，裡頭的人也出不去。商業 −1。'; }
      if (a === 'fund') { s.gold -= 80 * e.l; e.l--; fame(s, 2); if (d) d.o = Math.min(100, d.o + 6); if (e.l < 1) { cured(s, k); fame(s, 2); return '街口架起大鍋熬藥，一連十天。病人一個個站了起來，疫病過去了。名望 +4。'; } return '街口架起大鍋熬藥，領藥的人排到橋頭。疫情減輕，名望 +2。'; }
      var p = healP(s, e), w = Math.random() < p, bad = Math.random() < 0.12 * e.l * (1 - m / 160); G.advanceDays(10); V7Life.tire(s, 15); up(s, '醫術', 3); e = eki(s)[k]; if (bad) s.flags.sick = 1; fame(s, 2); var t = '你守在病人身邊十天，';
      if (!e) return t + '疫病正好退了。名望 +2，醫術 +3。'; if (w) { e.l--; if (e.l < 1) { cured(s, k); fame(s, 4); if (d) d.o = Math.min(100, d.o + 10); feat('kw_eki', '疫中之人', '醫師', V7Hero.name() + '留在' + kn(k) + '的疫區，直到最後一個病人下床。'); t += '最後一個病人也下了床。名望 +6，醫術 +3。'; } else t += '病倒的人少了。名望 +2，醫術 +3。'; } else t += '救回了幾個，卻擋不住新的病人。名望 +2，醫術 +3。'; return t + (bad ? '你自己也發起燒來。' : '');
    });
  }
  function healP(s, e) { return cl(0.25 + sk(s, '醫術') / 130 - e.l * 0.1, 0.1, 0.92); }

  /* ================= 囤米與米價 ================= */
  function riceF(s, k) { return 1 + ((s.flags.rx || {})[k] || 0) / 100 + sick(s, k) * 0.05; }
  function riceMonth(s, q) { // q＝上個月各國的成交量（買為正），月底才反映，當月轉手賺不到這一段
    var X = s.flags.rx || (s.flags.rx = {}), add = {}; Object.keys(q || {}).forEach(function (k) { k = +k; if (!K().by[k]) return; var v = q[k] / (q[k] > 0 ? 12 : 16); add[k] = (add[k] || 0) + v; V7Kuni.neighbors(k).forEach(function (j) { add[j] = (add[j] || 0) + v * 0.25; }); });
    Object.keys(Object.assign({}, X, add)).forEach(function (k) { var v = cl((X[k] || 0) * 0.75 + (add[k] || 0), -40, 90); if (Math.abs(v) < 2) delete X[k]; else X[k] = Math.round(v * 10) / 10; });
    own(s).forEach(function (k) { var v = X[k] || 0, d; if (v >= 20) { d = dom(s, k); d.o = Math.max(5, d.o - Math.round(v / 12)); } });
    var h = here(s), v = X[h] || 0, n = (s.flags.rice || {}).n || 0; if (v >= 25 && n >= 60 && Math.random() < v / 130) s.flags.rxE = h;
  }
  function riceNote(s, k) { var v = (s.flags.rx || {})[k] || 0; return Math.abs(v) < 5 ? '' : v > 0 ? '<p><b style="color:#a33">市面缺米，比平常貴 ' + Math.round(v) + '%。</b>' + (v >= 20 ? '百姓怨聲四起' + ((s.flags.conq || {})[k] ? '，治安每月下滑' : '') + '，手上囤著米的人要當心。' : '') + '</p>' : '<p>市面上米多，比平常便宜 ' + Math.round(-v) + '%。</p>'; }
  function relief(s, k, n) { var X = s.flags.rx || {}; if (X[k] > 0) { X[k] = Math.max(0, X[k] - n / 5); if (!X[k]) delete X[k]; } }
  async function riot() {
    var s = G.state, k = s.flags.rxE, r = s.flags.rice || { n: 0 }; delete s.flags.rxE; if (k !== here(s) || r.n < 60) return; on = 1; var p = cl(0.2 + ab(s, '魅力') / 200 + sk(s, '交涉') / 250, 0.1, 0.9), g = Math.min(r.n, 100), t = '';
    try {
      var v = await ask({ t: '倉門外的火把', d: '半夜裡有人砸門。「米都在你倉裡！孩子三天沒吃了！」街上黑壓壓的，全是拿著空袋子的人。', img: '../assets/art2/keeper/keeper_minka_' + (cn(k) ? 'cn' : 'jp') + '.webp', bg: BG + 'tac_town.jpg', o: [['開倉放糧 ' + g + ' 俵', 'g'], ['平價賣給他們', 's'], ['好言相勸' + pc(p), 't'], ['叫護院趕人', 'f']] }); s = G.state; r = s.flags.rice;
      if (v === 'g') { r.n -= g; if (!r.n) r.c = 0; relief(s, k, 100); fame(s, 6); t = '倉門大開。天亮時，街上的人朝你的屋子拜了拜才散去。名望 +6。'; }
      else if (v === 's') { var m = Math.round(g * 9); r.n -= g; if (!r.n) r.c = 0; s.gold += m; relief(s, k, 100); fame(s, 1); t = '你照平常的價錢賣了 ' + g + ' 俵，收回 ' + m + ' 貫。人群安靜地排起了隊。'; }
      else if (v === 't' && Math.random() < p) { t = '你站上米袋，說新米下月就到。人群半信半疑地散了。'; }
      else { var w = await brawl({ n: 3, lv: 2, name: '暴民', title: '米騷動', solo: false, cls: '', scene: 'field' }); s = G.state; r = s.flags.rice; fame(s, -5); if (w) t = '人被趕走了，罵聲卻留了下來。名望 −5。'; else { var c = Math.round(r.n * 0.6); r.n -= c; relief(s, k, c); V7Life.tire(s, 20); t = '倉門被撞開，搬走了 ' + c + ' 俵。名望 −5，體力 −20。'; } }
      await tell('米騷動', t);
    } finally { on = 0; } log('【米騷動】' + t); settle(); R();
  }

  /* ================= 遷都（獨立大名的仕官頁，由 v7_axis 呼叫） ================= */
  function seat(s) { return V7Axis.home(s); }
  function seatCost(s, k) { return 200 + V7Map.days(seat(s), k) * 15; }
  function career(box, row, bt) {
    var s = G.state, k0 = seat(s), L = own(s).filter(function (k) { return k !== k0; }), left = s.flags.seatM ? s.flags.seatM + 12 - absM(s) : 0; if (!indep(s)) return;
    var t = '<b>本城</b>　' + esc(kn(k0)) + ' ' + esc(K().by[k0].castle) + '<br><span class="v7note">本城每月多收「商業 × 12 貫」，治安也會慢慢上升。遷都要二十日，舊城治安 −12、商業 −1，新城治安 +10、商業 +1。' + (left > 0 ? '剛遷過都，再等 ' + left + ' 個月。' : '') + '</span>';
    box.appendChild(row(t, L.sort(function (a, b) { return dom(s, b).c - dom(s, a).c; }).slice(0, 6).map(function (k) { var c = seatCost(s, k), d = dom(s, k); return bt('遷往' + K().by[k].n + '（商業 ' + d.c + '，' + c + ' 貫）', function () { move(k); }, left > 0 || s.gold < c); })));
  }
  function move(k) {
    go('seat', async function () {
      var s = G.state, k0 = seat(s), c = seatCost(s, k), foe = V7Kuni.neighbors(k).filter(function (j) { return V7Kuni.owner(s, j) >= 0; }).length; if (!dom(s, k) || k === k0 || s.gold < c) return '';
      var v = await ask({ t: '遷都' + K().by[k].castle, d: '老臣攤開地圖，久久沒有說話。' + kn(k) + '四面有 ' + foe + ' 處與別家相鄰。「主公要搬，屬下就去備車。只是這座城的人，會覺得被丟下了。」', img: null, bg: B2 + 'bg_council_' + (cn(k) ? 'cn' : 'jp') + '.webp', o: [['決定了，搬', 'y'], ['再想想', 'n']] }); s = G.state; if (v !== 'y') return '';
      var a = dom(s, k0), b = dom(s, k); s.gold -= c; a.o = Math.max(10, a.o - 12); a.c = Math.max(1, a.c - 1); b.o = Math.min(100, b.o + 10); b.c = Math.min(10, b.c + 1); s.flags.seat = k; s.flags.seatM = absM(s); s.flags.kuni = k; s.flags.pos = null; feat('kw_seat', '遷都', '武士', V7Hero.name() + '把本城遷到' + K().by[k].castle + '，天下的目光也跟著移了過去。'); G.advanceDays(20); return '【遷都】本城從' + K().by[k0].castle + '遷到' + K().by[k].castle + '。';
    }).then(function (t) { if (t && window.V7Systems) V7Systems.say({ ok: true, message: t.replace('【遷都】', '') }); });
  }

  /* ================= 暗殺要人 ================= */
  function ans(s) { return s.flags.ans || (s.flags.ans = { n: 0 }); }
  function isLord(s, id) { return K().fac.findIndex(function (x, f) { return !x.hide && V7Kuni.lordOf(f) === id && K().kuni.some(function (q) { return V7Kuni.owner(s, q.i) === f; }); }); }
  function able(s) { var p = s.flags.path; return sk(s, '忍術') >= 40 || !!(p && p.id === 'ninja' && p.lv >= 3) || rank(s) >= 6 || indep(s); }
  function canKill(s, c) { // 自家人、親友、沒有人能接位的家主，都不列
    var f = V7Kuni.affil(c), L = isLord(s, c.id), me = V7Kuni.myFac(s), rel = s.relationships || {}; if (c.id === V7Hero.cid() || V7Kuni.taken(s, c.id) || (s.flags.dead || {})[c.id] || !V7World.same(c.id)) return false;
    if ((L < 0 ? f : L) === me && me != null || (rel.bondedIds || []).indexOf(c.id) >= 0 || rel.spouseId === c.id || (s.flags.sworn || []).indexOf(c.id) >= 0) return false; return L < 0 ? f != null && f >= 0 : V7House._dbg.heirs(L).filter(function (x) { return x !== V7Hero.cid(); }).length > 0;
  }
  function marks(s) {
    var k = here(s), o = V7Kuni.owner(s, k), l = o >= 0 && V7Kuni.capital(s, o) === k ? V7Kuni.lordOf(o) : null;
    return G.data.characters.filter(function (c) { return (c.id === l || V7Kuni.kuniOf(c) === k && isLord(s, c.id) < 0) && canKill(s, c); }).sort(function (a, b) { return (b.id === l) - (a.id === l) || b.統御 + b.武力 + b.智力 - a.統御 - a.武力 - a.智力; }).slice(0, 5);
  }
  function odds(s, c, way) { var lord = isLord(s, c.id) >= 0; return cl(0.2 + sk(s, '忍術') / 170 + (ab(s, '智力') - (c.智力 || 60)) / 260 - (lord ? 0.15 : 0) + (way === 'in' ? 0.2 : 0) + (way === 'drug' ? sk(s, '醫術') / 250 - 0.1 : 0), 0.05, 0.9); }
  function job(s) { // 每月一次，有人暗中出價
    var A = ans(s), M = absM(s); if (A.job && A.job.m < M || A.job && !chr(A.job.id)) delete A.job; if (A.jobM === M || A.job) return A.job; A.jobM = M; if (Math.random() > 0.5) return null;
    var by = K().fac.map(function (x, f) { return f; }).filter(function (f) { return !K().fac[f].hide && f !== V7Kuni.myFac(s) && K().kuni.some(function (q) { return cn(q.i) === cn(here(s)) && V7Kuni.owner(s, q.i) === f; }); }), L = G.data.characters.filter(function (c) { return cn(V7Kuni.kuniOf(c)) === cn(here(s)) && canKill(s, c) && isLord(s, c.id) < 0; }), c = L[rnd(L.length)], b = by.filter(function (f) { return c && f !== V7Kuni.affil(c); }); if (!c || !b.length) return null;
    return A.job = { id: c.id, by: b[rnd(b.length)], pay: 200 + Math.round(((c.統御 || 50) + (c.武力 || 50) + (c.智力 || 50)) * 1.6), m: M + 2 };
  }
  function drawKage() {
    var s = G.state; if (!able(s)) return put('kage-panel', '<p>這種事，只有忍術 40 以上、在忍者之路當上上忍，或身居重臣、獨立大名的人，才會有人找你談。</p>', function () { });
    var A = ans(s), j = job(s), L = marks(s), wait = A.m === absM(s), h = '<p>得手 <b>' + A.n + '</b> 次。一個月只能動手一次。被認出來，惡名大增，對方會派人追殺；沒有得手也一樣。</p>';
    if (j) { var c = chr(j.id); h += '<p><b>暗中的委託</b>：' + esc(fn(j.by)) + '有人出 <b>' + j.pay + '</b> 貫，要' + esc(fn(V7Kuni.affil(c))) + '的<b>' + esc(c.name) + '</b>消失。人在' + esc(kn(V7Kuni.kuniOf(c))) + '，剩 ' + (j.m - absM(s) + 1) + ' 個月。</p>'; }
    h += '<h3>在' + esc(kn(here(s))) + '的要人</h3>' + (L.length ? '<div class="yo-p">' + L.map(function (c) { var f = isLord(s, c.id); return '<div>' + V7Pic.face(V7Axis.face(c.id), 84, 84, { ch: esc(c.name[0]) }) + '<b>' + esc(c.name) + '</b><small>' + esc(fn(f >= 0 ? f : V7Kuni.affil(c))) + (f >= 0 ? '家主' : '') + '・武力 ' + c.武力 + '</small>' + btn('k' + c.id, '下手' + pc(odds(s, c)), wait) + '</div>'; }).join('') + '</div>' : '<p>這裡沒有可以下手的對象。家主都待在本城。</p>');
    put('kage-panel', h, function (s, a) { return strike(a.slice(1)); });
  }
  async function strike(id) {
    var s = G.state, c = chr(id), LF = isLord(s, id), f = LF >= 0 ? LF : V7Kuni.affil(c), k = here(s), bgN = BG + (cn(k) ? 'council' : 'ninja') + '.jpg', A = ans(s), nm = c.name, img = V7Axis.face(id); if (!canKill(s, c)) return '';
    var v = await ask({ t: '三更', d: nm + '的宅子在城東，今晚月亮要到四更才出來。守衛換班的空檔，只有一盞茶的工夫。', img: img, bg: bgN, o: [['翻牆潛入' + pc(odds(s, c)), 'go'], ['買通下人帶路（200 貫）' + pc(odds(s, c, 'in')), 'in', s.gold < 200], ['在茶裡下藥' + pc(odds(s, c, 'drug')), 'drug', !(s.flags.herb > 0)], ['今晚不動手', 'no']] }); s = G.state; if (!v || v === 'no') return '你在屋頂上坐到天亮，什麼也沒做。';
    A.m = absM(s); if (v === 'in') s.gold -= 200; if (v === 'drug') s.flags.herb--; var in0 = Math.random() < odds(s, c, v), seen = Math.random() > 0.35 + sk(s, '忍術') / 180, w = true, n = LF >= 0 ? 3 : 2, lv = cl(3 + Math.round(((c.統御 || 50) - 40) / 10), 3, 8); G.advanceDays(3); up(s, '忍術', 2);
    if (!in0) { seen = true; w = await brawl({ n: n, lv: lv, name: '護衛', title: '驚動了護衛', solo: true, cls: 'kunai', scene: 'dojo' }); s = G.state; if (w) { v = await ask({ t: '燈一盞盞亮起來', d: '護衛倒了一地。' + nm + '已經拔刀站在廊下，看著你。', img: img, bg: bgN, o: [['上前決一勝負', 'y'], ['趁亂退走', 'n']] }); s = G.state; if (v !== 'y') w = false; else w = await duel(id, 'dojo'); s = G.state; } else { V7Life.tire(s, 35); } }
    else if (v !== 'drug' && (c.武力 || 0) >= 70) { v = await ask({ t: '枕邊的刀', d: '你拉開紙門。被褥是空的。「等你很久了。」' + nm + '的聲音從背後傳來。', img: img, bg: bgN, o: [['拔刀', 'y'], ['退走', 'n']] }); s = G.state; w = v === 'y' && await duel(id, 'dojo'); s = G.state; if (!w) seen = true; }
    if (s.ending) return ''; var pay = '', t; c = chr(id) || c;
    if (w) {
      var ok = LF >= 0 ? V7House.fallen(s, LF, '刺客之手') : true; if (LF < 0) { (s.flags.dead = s.flags.dead || {})[id] = 1; V7Kuni.syncDead(s); log('【訃報】' + fn(f) + '的' + nm + '夜裡遇刺身亡。'); }
      if (ok) { A.n++; if (A.job && A.job.id === id) { s.gold += A.job.pay; pay = '委託人留下 ' + A.job.pay + ' 貫。'; var P = V7Hyojo.pathOf(s); if (P && P.id === 'ninja') V7Hyojo.addMerit(s, 80, '暗殺'); delete A.job; } else if (rank(s) >= 1 && f !== V7Kuni.myFac(s)) V7Hyojo.addMerit(s, LF >= 0 ? 250 : 90, '暗殺' + nm); feat('kw_kill', '一夜無聲', '忍者', V7Hero.name() + '出手之後，' + fn(f) + '再也沒有' + nm + '這個人。'); }
      t = '【暗殺】' + nm + '倒下了。' + pay;
    } else t = '【暗殺】沒能取下' + nm + '的性命。';
    if (seen) { var D = s.flags.dipl; if (D) { D.infamy = (D.infamy || 0) + (LF >= 0 ? 8 : 5); if (D.ally) delete D.ally[f]; D.rel[f] = cl((D.rel[f] || 0) - 45, -100, 100); } fame(s, -6); G.data.characters.forEach(function (x) { if (V7Kuni.affil(x) === f && s.affinity[x.id]) s.affinity[x.id] = Math.max(0, s.affinity[x.id] - 20); }); s.flags.venge = { f: f, n: LF >= 0 ? 3 : 2, lv: lv, m: absM(s) }; t += '你的臉被看見了：惡名上升，' + fn(f) + '派人追殺你。'; } else t += '沒有人知道是誰做的。';
    await tell(w ? '天亮以前' : '功敗垂成', t.replace('【暗殺】', ''), null, bgN); return t;
  }
  function roadEv() {
    var EV = V7Roads._dbg.EV; EV.kataki = { w: 14, ok: function (s) { var v = s.flags.venge; return !!(v && v.n > 0 && v.m !== absM(s)); }, run: async function (s) {
      var v = s.flags.venge, p = cl(sk(s, '忍術') / 150 + ab(s, '智力') / 300, 0.1, 0.85); v.m = absM(s); var a = await ask({ t: '認得這張臉嗎', d: '路旁站起幾個人，胸前別著' + fn(v.f) + '的家紋。為首的展開一張畫像，畫的是你。', img: CH + 'm_samurai_' + (cn(here(s)) ? 'sanguo' : 'sengoku') + '.webp', bg: BG + 'tac_mountain.jpg', o: [['應戰', 'f'], ['甩開他們' + pc(p), 'r']] }); s = G.state;
      if (a === 'r') { if (Math.random() < p) { await tell('甩掉了', '你混進趕集的人群，再回頭，畫像已經被踩在泥裡。他們還會再來。'); return 1; } V7Life.tire(s, 25); await tell('中了一箭', '你跳進河裡才脫身。體力 −25。'); return 2; }
      var w = await brawl({ n: 3, lv: v.lv, name: '追討使', title: '為主報仇', solo: false, cls: '', scene: 'field' }); s = G.state; if (!w) { V7Life.tire(s, 35); s.gold = Math.max(0, s.gold - 100); await tell('撿回一命', '他們以為你死了。體力 −35、−100 貫。'); return 4; } v = s.flags.venge; if (v && --v.n <= 0) { delete s.flags.venge; await tell('最後一個人', '他坐在地上，把畫像撕成兩半。「夠了，死的人夠多了。」從此沒有人再追來。'); } return 0;
    } };
  }
  async function night() { // 樹敵太多的一方之主，夜裡也有人來
    var s = G.state; delete s.flags.shi; on = 1; var t; try {
      await tell('梁上的灰塵', '夜裡你醒來，一撮灰正好落在枕邊。上頭有人。', null, BG + 'ninja.jpg'); var w = await brawl({ n: 2, lv: 5, name: '刺客', title: '夜襲', solo: false, cls: 'kunai', scene: 'dojo' }); s = G.state; if (w) { fame(s, 2); t = '刺客倒在廊下，至死沒有說出是誰派來的。名望 +2。'; } else { V7Life.tire(s, 50); if (Math.random() < 0.5) s.flags.sick = 1; t = '護衛趕到時，你已經倒在血泊裡，總算保住性命。體力 −50。'; } await tell('天亮了', t);
    } finally { on = 0; } log('【夜襲】' + t); settle(); R();
  }

  /* ================= 每月 ================= */
  function month(s, q) {
    ekiMonth(s); riceMonth(s, q); if (indep(s)) { var k = seat(s), d = dom(s, k); if (d) { s.gold += d.c * 12; d.o = Math.min(100, d.o + 1); } }
    var inf = (s.flags.dipl || {}).infamy || 0; if ((indep(s) || rank(s) >= 7) && inf >= 5 && absM(s) - (s.flags.shiM || 0) >= 12 && Math.random() < Math.min(0.08, 0.02 + inf / 400)) { s.flags.shiM = absM(s); s.flags.shi = 1; }
  }
  function ok() { return free() && !V7Roads.open && !(window.V7Tabi && V7Tabi.busy) && !(window.V7Ie && V7Ie.busy) && !V7Map.busy && !document.querySelector('#sc-ov,#ax-ov,#dlg-ov,#du-ov,#g2-ov,#ld-see,.sga-ov') && !V7Task.on && !G.state.flags.kidQ; }
  function init(g, r) {
    G = g; R = r; var ref = $('siege-card'); [['eki-card', '時疫', 'eki-panel'], ['kage-card', '暗殺', 'kage-panel']].forEach(function (a) { var x = document.createElement('section'); x.className = 'card'; x.id = a[0]; x.style.gridColumn = '1/-1'; x.innerHTML = '<h2>' + a[1] + '</h2><div id="' + a[2] + '"></div>'; ref.parentNode.insertBefore(x, ref); }); roadEv();
    var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function () { var q = Object.assign({}, (this.state.flags.rice || {}).q), m = (this.state.flags.rice || {}).m, old = m === absM(this.state), y = am.apply(this, arguments); try { if (K() && !this.state.ending) month(this.state, old ? q : null); } catch (e) { console.error('v7 kuwa', e); } return y; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    var where = null, prev = window.V7AfterRender; window.V7AfterRender = function () {
      if (prev) prev.apply(this, arguments); var s = G.state; if (!s || !K()) return; var w = here(s) + ':' + absM(s); if (w !== where) { where = w; if (!keep) msg = {}; } keep = 0; try { drawEki(); drawKage(); } catch (e) { console.error('v7 kuwa', e); }
      if ((s.flags.rxE != null || s.flags.shi) && ok()) setTimeout(function () { if (!ok()) return; if (G.state.flags.shi) night(); else if (G.state.flags.rxE != null) riot(); }, 120);
    };
  }
  window.V7Kuwa = { init: init, sick: function (s, k) { return sick(s, k); }, sickP: sickP, LV: LV, riceF: riceF, riceNote: riceNote, relief: relief, career: career, able: function () { return able(G.state); }, get busy() { return !!on; }, _dbg: { month: month, hit: hit, strike: strike, marks: marks, riot: riot, night: night, move: move, odds: odds, job: job } };
})();
