/* v8.15 格子內政與劍術指南。
 * 規則類別對照《信長之野望・烈風傳》的公開攻略（箱庭內政：本城與支城周圍的地塊上開田、興町、蓋村；劍豪來訪指南武藝）；數值、文字、程式自寫。
 * 本城周圍 5×5（正中是城），每座新築的支城再加 3×3。地形由國與格子算出，不存檔。
 * 狀態 flags.hako = { g:{國:{'區-格':[種類,級]}}, bu:{國:{who:奉行, f:方針}}, ken:{who:劍豪, m:到期月}, kM:下次可來的月, tr:{武將:武力加成} }；工程放在 flags.nb.task（t:'hako'）。 */
(function () {
  'use strict';
  var G, R, ui = { k: null, c: null }, busyQ = 0;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function hash(t) { var h = 7; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 99991; return h; }
  function X() { return V7Nobu._x; }
  function K() { return V7Kuni.K; }
  function q(k) { return K().by[k]; }
  function chr(id) { return G.getCharacterById(id); }
  function nm(id) { return (chr(id) || {}).name || '普請奉行'; }
  function absM(s) { return s.year * 12 + s.month; }
  function absD(s) { return absM(s) * 30 + (s.flags.travelDays || 0); }
  function log(t) { G._pushLog(t); }
  function F(s) { return s.flags.hako || (s.flags.hako = { g: {}, bu: {}, tr: {} }); }

  /* ---------- 地塊 ---------- */
  var TE = { p: ['平地', '#b9cf86'], h: ['林地', '#7fa565'], m: ['山地', '#a99b82'], r: ['河川', '#7fb6d6'], c: ['城', '#d8c79c'] };
  /* 種類：[名, 能蓋的地形, 圖, 基價, 說明] */
  var B = {
    ta: ['田', 'p', 'hub_farm', 60, '每級兵糧 +7；鄰河、鄰堤再多三成'],
    ma: ['町', 'p', 'mkt', 80, '每級收入 +6 貫；每鄰一座村多兩成'],
    mu: ['村', 'ph', 'hub_merchant', 70, '每級兵力上限 +40、每月募兵 +6；鄰田再多三成'],
    uk: ['牧場', 'ph', null, 90, '每級每月軍馬 +1'],
    ko: ['礦坑', 'm', 'poi_mtn', 120, '每級收入 +9 貫，治安稍差'],
    te: ['堤防', 'r', null, 100, '一級就完工；擋住洪水，鄰田增產']
  };
  var FO = { bal: ['均衡', ['ta', 'ma', 'mu']], agr: ['重農', ['ta', 'te', 'mu']], com: ['重商', ['ma', 'ko', 'mu']], mil: ['養兵', ['mu', 'uk', 'ta']] };
  function size(z) { return z ? 3 : 5; }
  function zones(s, k) { var o = [0], n = V7Rep.fort(s, k); for (var i = 1; i <= n; i++) o.push(i); return o; }
  function terr(k, z, i) {
    var n = size(z), x = i % n, y = Math.floor(i / n), c = (n - 1) / 2, h = hash('hk' + k + '.' + z), sd; if (x === c && y === c) return 'c'; var rv = z ? h % 5 < 2 : h % 4 < 3, side = h % 2 ? 0 : n - 1, bend = 1 + h % (n - 1), rx = y < bend || z ? side : side === 0 ? 1 : n - 2; if (rv && x === rx) return 'r';
    sd = hash(k + 'c' + z + '_' + i * 7) % 100; var ter = q(k).ter || ''; var mt = /山/.test(ter) ? 34 : /平/.test(ter) ? 10 : 18; return sd < mt ? 'm' : sd < mt + 20 ? 'h' : 'p';
  }
  function near(z, i) { var n = size(z), x = i % n, y = Math.floor(i / n), o = []; if (x) o.push(i - 1); if (x < n - 1) o.push(i + 1); if (y) o.push(i - n); if (y < n - 1) o.push(i + n); return o; }
  function grid(s, k) { var g = F(s).g; return g[k] || (g[k] = {}); }
  function at(s, k, z, i) { var g = (s.flags.hako || { g: {} }).g[k]; return g && g[z + '-' + i] || null; }
  function cnt(s, k, z, i, t) { return near(z, i).filter(function (j) { var c = at(s, k, z, j); return t === 'r' ? terr(k, z, j) === 'r' : c && c[0] === t; }).length; }
  function yieldOf(s, k, z, i) {
    var c = at(s, k, z, i), o = { g: 0, f: 0, cap: 0, men: 0, horse: 0, o: 0 }; if (!c) return o; var l = c[1];
    if (c[0] === 'ta') o.f = l * 7 * (cnt(s, k, z, i, 'r') ? 1.3 : 1); else if (c[0] === 'ma') o.g = l * 6 * (1 + 0.2 * cnt(s, k, z, i, 'mu')); else if (c[0] === 'mu') { var m = cnt(s, k, z, i, 'ta') ? 1.3 : 1; o.cap = l * 40 * m; o.men = l * 6 * m; } else if (c[0] === 'uk') o.horse = l; else if (c[0] === 'ko') { o.g = l * 9; o.o = -0.3; }
    if (c[0] === 'ta' && cnt(s, k, z, i, 'te')) o.f *= 1.2; return o;
  }
  function sum(s, k) { var t = { g: 0, f: 0, cap: 0, men: 0, horse: 0, o: 0 }, g = (s.flags.hako || { g: {} }).g[k]; if (!g) return t; var Z = zones(s, k); Object.keys(g).forEach(function (a) { var p = a.split('-').map(Number); if (Z.indexOf(p[0]) < 0) return; var y = yieldOf(s, k, p[0], p[1]); Object.keys(t).forEach(function (x) { t[x] += y[x]; }); }); Object.keys(t).forEach(function (x) { t[x] = x === 'o' ? t[x] : Math.round(t[x]); }); return t; }
  function cap(s, k) { return s.flags.hako && s.flags.hako.g[k] ? sum(s, k).cap : 0; }

  /* ---------- 工程 ---------- */
  function tasks(s, k) { return s.flags.nb ? s.flags.nb.task.filter(function (t) { return t.t === 'hako' && (k == null || t.k === k); }) : []; }
  function men(s) { return X().rets(s).filter(function (m) { return !X().busy(s, m.id) && chr(m.id); }).sort(function (a, b) { return (chr(b.id).政治 || 0) - (chr(a.id).政治 || 0); }); }
  function cost(t, l) { return Math.round(B[t][3] * [1, 1.8, 3][l]); }
  function days(s, m, l) { return Math.round([18, 28, 40][l] * (m ? 1.3 - (chr(m).政治 || 40) / 190 : 1.4)); }
  function why(s, k, z, i, t) {
    var c = at(s, k, z, i), te = terr(k, z, i), l = c ? c[1] : 0; if (c && c[0] !== t) return '這塊地已有' + B[c[0]][0]; if (B[t][1].indexOf(te) < 0) return TE[te][0] + '蓋不了' + B[t][0]; if (l >= (t === 'te' ? 1 : 3)) return '已經開發到頂';
    if (!near(z, i).some(function (j) { return terr(k, z, j) === 'c' || at(s, k, z, j); })) return '要從城邊或已開發的地塊往外拓'; if (tasks(s, k).some(function (x) { return x.z === z && x.i === i; })) return '正在施工'; if (tasks(s, k).length >= 2) return '這一國同時只能動兩處工'; if (s.gold < cost(t, l)) return '貫不夠（' + cost(t, l) + '）'; return '';
  }
  function build(s, k, z, i, t, who) { if (why(s, k, z, i, t)) return false; var c = at(s, k, z, i), l = c ? c[1] : 0, d = days(s, who, l); s.gold -= cost(t, l); X().nb(s).task.push({ t: 'hako', k: k, z: z, i: i, b: t, who: who || null, due: absD(s) + d, len: d }); return d; }
  function done(s, t) {
    if (!(s.flags.conq || {})[t.k]) return; var g = grid(s, t.k), a = t.z + '-' + t.i, c = g[a]; if (c && c[0] !== t.b) return; if (c) c[1] = Math.min(3, c[1] + 1); else c = g[a] = [t.b, 1];
    if (t.who) X().merit(s, t.who, 10 + c[1] * 4); log('【開發】' + (t.who ? nm(t.who) : '普請奉行') + '在' + q(t.k).n + (c[1] > 1 ? '把' + B[t.b][0] + '擴到 ' + c[1] + ' 級' : '開出一塊' + B[t.b][0]) + '。');
  }
  function ruin(s, k, z, i) { delete grid(s, k)[z + '-' + i]; }
  function auto(s, k) { // 奉行照方針自己動工：先補級數低的，再往外拓
    var b = F(s).bu[k]; if (!b || !b.who || !X().man(s, b.who) || tasks(s, k).length >= 1 || s.gold < 300) return; var L = [], P = FO[b.f || 'bal'][1], n = {}; P.forEach(function (t) { n[t] = 0; }); var g = grid(s, k); Object.keys(g).forEach(function (a) { if (n[g[a][0]] != null) n[g[a][0]] += g[a][1]; });
    zones(s, k).forEach(function (z) { for (var i = 0; i < size(z) * size(z); i++) P.forEach(function (t, j) { if (!why(s, k, z, i, t)) { var c = at(s, k, z, i); L.push([n[t] * 2 + (c ? c[1] * 3 : 0) + j - (t === 'ta' && cnt(s, k, z, i, 'r') ? 3 : 0) + Math.random() * 2, z, i, t]); } }); });
    if (!L.length) return; L.sort(function (a, b) { return a[0] - b[0]; }); build(s, k, L[0][1], L[0][2], L[0][3], X().busy(s, b.who) ? null : b.who);
  }

  /* ---------- 每月 ---------- */
  function month(s) {
    var L = X().conq(s), f = s.flags.hako; if (!L.length) return; f = F(s); Object.keys(f.g).forEach(function (k) { if (L.indexOf(+k) < 0) { delete f.g[k]; delete f.bu[k]; } }); var A = V7Campaign.arms(s), g = 0, fo = 0;
    L.forEach(function (k) {
      auto(s, k); if (!f.g[k]) return; var y = sum(s, k), d = X().dom(s, k); g += y.g; fo += y.f; A.horse += y.horse; if (y.men) d.t = Math.max(d.t, Math.min(V7Nobu.cap(s, k), d.t + y.men)); d.o = cl(d.o + y.o, 0, 100);
      if (s.month >= 6 && s.month <= 9 && Math.random() < 0.07) { var W = []; zones(s, k).forEach(function (z) { for (var i = 0; i < size(z) * size(z); i++) { var c = at(s, k, z, i); if (c && c[0] === 'ta' && cnt(s, k, z, i, 'r') && !cnt(s, k, z, i, 'te')) W.push([z, i, c]); } }); if (W.length) { var w = W[rnd(W.length)]; if (w[2][1] > 1) w[2][1]--; else ruin(s, k, w[0], w[1]); d.o = Math.max(0, d.o - 2); log('【洪水】' + q(k).n + '河水漫過田埂，一塊田' + (at(s, k, w[0], w[1]) ? '退了一級' : '全毀了') + '。河邊修堤才擋得住。'); } }
    });
    if (g) s.gold += g; if (fo) s.flags.food = Math.min(X().foodMax(s), Math.max(s.flags.food == null ? 100 : s.flags.food, (s.flags.food == null ? 100 : s.flags.food) + fo)); kengo(s, L);
  }

  /* ---------- 劍術指南：雲遊的劍豪來到城下 ---------- */
  function bu(id) { var h = G && G.state && G.state.flags.hako; return h && h.tr && h.tr[id] || 0; }
  function bumu(id) { return (chr(id).武力 || 40) + bu(id); }
  function train(s, id, n) { var m = Math.min(n, Math.max(0, 100 - bumu(id)), Math.max(0, 8 - bu(id))); if (m > 0) F(s).tr[id] = bu(id) + m; return Math.max(0, m); }
  var KG = '塚原卜傳 上泉信綱 柳生宗嚴 富田勢源 丸目長惠 林崎甚助 神後宗治 疋田景兼 諸岡一羽 寶藏院胤榮 宮本武藏 佐佐木小次郎 伊藤一刀齋 柳生宗矩 吉岡直綱 富田重政 北畠具教 齋藤傳鬼坊 寶藏院胤舜'.split(' ');
  function pickKen(s, land) { var off = window.V7Era && V7Era.on(s) ? V7Era.off(s) : {}; return G.data.characters.filter(function (c) { var t = (c.技藝熟練 || {}); return !off[c.id] && !V7Kuni.taken(s, c.id) && c.id !== V7Hero.cid() && (land === 'cn' ? c.world === '三國' && V7Kuni.affil(c) == null && (t.武藝 || 0) >= 70 && (c.武力 || 0) >= 78 : KG.indexOf(c.name) >= 0); }); }
  function kengo(s, L) {
    var f = F(s), M = absM(s); if (f.ken) { if (f.ken.m <= M) { log('【指南】' + nm(f.ken.who) + '期滿，留下一卷劍譜，繼續雲遊去了。'); f.ken = null; f.kM = M + 6; } else { var T = X().rets(s), x = T[rnd(T.length)]; T.forEach(function (m) { X().merit(s, m.id, 3); }); if (x && Math.random() < 0.3) { var g0 = train(s, x.id, 1); if (g0) log('【指南】' + nm(x.id) + '在道場裡悟出一招，武力 +1（現 ' + bumu(x.id) + '）。'); } return; } }
    if (busyQ || (f.kM || 0) > M || Math.random() > 0.06) return; visit(s, L);
  }
  function visit(s, L) {
    var P = pickKen(s, q(L[0]).land); if (!P.length) return 0; var c = P[rnd(P.length)], f = F(s), M = X().rets(s).filter(function (m) { return !X().busy(s, m.id) && chr(m.id) && bumu(m.id) < 96 && bu(m.id) < 8; }).sort(function (a, b) { return bumu(b.id) - bumu(a.id); }), m = M[0], y = M.length > 1 ? M[rnd(M.length - 1) + 1] : null; busyQ = 1; f.kM = absM(s) + 6;
    V7Roads.ask({ t: '劍豪來訪・' + c.name, d: c.name + '雲遊到' + q(L[0]).castle + '城下，在河灘上練劍，圍觀的人把堤岸都站滿了。家臣把這位劍客請進城來。「聽說城主好武，可願切磋？」', img: V7Axis.face(c.id), o: [['親自向' + c.name + '討教（10 日）', 'me', !!s.flags.sick]].concat(m ? [['請指點' + nm(m.id) + '（武力 ' + bumu(m.id) + '）', 'a']] : [], y ? [['請指點' + nm(y.id) + '（武力 ' + bumu(y.id) + '）', 'b']] : [], [['聘為劍術指南，教導全家一年（400 貫）', 'hire', s.gold < 400 || !X().rets(s).length], ['設宴送行（名望 +1）', 'no']]) }).then(async function (v) {
      var w = v === 'me' ? await new Promise(function (ok) { V7Grid2.startDuel(G, function () { }, { bId: c.id, scene: 'dojo', say: c.name + '抱起木刀：「不必客氣，請。」', done: function (x) { setTimeout(function () { ok(!!x); }, 30); } }); }) : 0;
      busyQ = 0; var S = G.state, t, r; if (v === 'me') { if (w) S.stats.名望 = Math.min(100, S.stats.名望 + 3); G.advanceDays(10); if (S.abil) S.abil.武力 = Math.min(100, (S.abil.武力 || 0) + 2); S.skills = S.skills || {}; S.skills.武藝 = Math.min(100, (S.skills.武藝 || 0) + 6); S.affinity = S.affinity || {}; S.affinity[c.id] = Math.min(100, (S.affinity[c.id] || 0) + 10); t = (w ? '第一場就勝過' + c.name + '，名望 +3。' : '第一場輸得心服口服。') + '十日裡木刀斷了七把。武力 +2、武藝 +6，與' + c.name + '交情 +10。'; }
      else if (v === 'a' || v === 'b') { var z = v === 'a' ? m : y; r = train(S, z.id, 2 + rnd(2)); X().merit(S, z.id, 20); z.loy = Math.min(100, (z.loy || 50) + 4); t = nm(z.id) + '得了指點，武力 +' + r + '（現 ' + bumu(z.id) + '），對你更加忠心。'; }
      else if (v === 'hire' && S.gold >= 400) { S.gold -= 400; F(S).ken = { who: c.id, m: absM(S) + 12 }; t = c.name + '答應留下一年。家臣每月得勳功，也可能精進武力。'; } else { S.stats.名望 = Math.min(100, S.stats.名望 + 1); t = '酒過三巡，' + c.name + '舞了一套劍，隔天一早就走了。名望 +1。'; }
      log('【劍豪】' + t); V7Roads.tell('劍術指南', t, V7Axis.face(c.id)); R();
    }); return 1;
  }

  /* ---------- 畫面 ---------- */
  function btn(a, t, dis, ti) { return '<button class="btn-primary" data-hako="' + a + '"' + (dis ? ' disabled' : '') + (ti ? ' title="' + esc(ti) + '"' : '') + '>' + t + '</button>'; }
  function img(n) { return '<img src="../assets/wm2/' + n + '.webp" alt="">'; }
  function zone(s, k, z) {
    var n = size(z), cn = q(k).land === 'cn', h = '<div class="hk-z"><b>' + (z ? '支城 ' + z : esc(q(k).castle) + '周圍') + '</b><div class="hk-g z' + n + '">'; for (var i = 0; i < n * n; i++) {
      var t = terr(k, z, i), c = at(s, k, z, i), J = tasks(s, k).filter(function (x) { return x.z === z && x.i === i; })[0], on = ui.c === z + '-' + i, b = c && B[c[0]], ic = t === 'c' ? img(z ? 'jp_fort' : cn ? 'cn_main' : 'jp_main') : c ? c[0] === 'te' ? '<i class="hk-te"></i>' : c[0] === 'uk' ? '<em>🐎</em>' : img(c[0] === 'ma' ? cn ? 'mkt_cn' : 'mkt_jp' : b[2]) : '';
      h += t === 'c' ? '<div class="hk-c t-c">' + ic + '</div>' : '<button class="hk-c t-' + t + (on ? ' on' : '') + '" data-hako="sel|' + z + '|' + i + '" aria-label="' + TE[t][0] + (c ? '，' + b[0] + ' ' + c[1] + ' 級' : '') + (J ? '，施工中' : '') + '">' + ic + (c ? '<span>' + b[0] + (c[0] === 'te' ? '' : c[1]) + '</span>' : '') + (J ? '<u>🔨' + Math.max(0, J.due - absD(s)) + '日</u>' : '') + '</button>';
    } return h + '</div></div>';
  }
  function view(s) {
    var L = X().conq(s); if (!L.length) return '<p>有了自己的領國，才有地可以開發。</p>'; if (L.indexOf(ui.k) < 0) { ui.k = L.indexOf(s.flags.kuni) >= 0 ? s.flags.kuni : L[0]; ui.c = null; } var k = ui.k, y = sum(s, k), f = F(s), b = f.bu[k] || {}, M = men(s), w = M.filter(function (m) { return m.id === ui.who; })[0] || M[0];
    var h = '<div class="nb-ks">' + L.map(function (x) { return '<button data-hako="k|' + x + '"' + (x === k ? ' class="on"' : '') + '>' + esc(q(x).n) + '</button>'; }).join('') + '</div><p>每月：貫 <b>+' + y.g + '</b>　兵糧 <b>+' + y.f + '</b>　募兵 <b>+' + y.men + '</b>　軍馬 <b>+' + y.horse + '</b>　兵力上限 <b>+' + y.cap + '</b></p>';
    h += '<div class="hk-w"><div class="hk-zs">' + zones(s, k).map(function (z) { return zone(s, k, z); }).join('') + '</div><div class="nb-c hk-d">'; if (ui.c) { var a = ui.c.split('-').map(Number), z = a[0], i = a[1], te = terr(k, z, i), c = at(s, k, z, i), J = tasks(s, k).filter(function (x) { return x.z === z && x.i === i; })[0];
      h += '<b>' + TE[te][0] + (c ? '・' + B[c[0]][0] + (c[0] === 'te' ? '' : ' ' + c[1] + ' 級') : '・未開發') + '</b><br>'; if (J) h += '<small>' + (J.who ? nm(J.who) : '普請奉行') + '正在蓋' + B[J.b][0] + '，剩 ' + Math.max(0, J.due - absD(s)) + ' 日</small>'; else { h += '主事：' + (M.length ? '<select data-hkw aria-label="主事的人">' + M.map(function (m) { return '<option value="' + m.id + '"' + (m === w ? ' selected' : '') + '>' + esc(nm(m.id)) + '（政 ' + (chr(m.id).政治 || 0) + '）</option>'; }).join('') + '</select>' : '普請奉行（較慢）') + '<br>'; Object.keys(B).filter(function (t) { return c ? c[0] === t : B[t][1].indexOf(te) >= 0; }).forEach(function (t) { var l = c ? c[1] : 0, x = why(s, k, z, i, t), mx = l >= (t === 'te' ? 1 : 3); h += '<div style="margin:4px 0">' + (mx ? '<b>' + B[t][0] + '</b> 已到頂' : btn('b|' + z + '|' + i + '|' + t, (c ? '擴建' : '蓋') + B[t][0] + '（' + cost(t, l) + ' 貫、' + days(s, w && w.id, l) + ' 日）', x, x)) + '<br><small>' + B[t][4] + (x && !mx ? '。<span class="kn-no">' + x + '</span>' : '') + '</small></div>'; }); if (c) h += btn('ruin|' + z + '|' + i, ui.rm === ui.c ? '確定剷平？' : '剷平改建'); }
    } else h += '<p>點一塊地，就能決定要蓋什麼。從城邊開始，一格一格往外拓。</p><small>田鄰河增產、町鄰村更旺、村鄰田人丁更多。河邊的田要有堤，夏天才不怕洪水。每築一座支城，多九宮格的地可用。</small>'; h += '</div></div>';
    var RM = X().rets(s).filter(function (m) { return chr(m.id); }); h += '<div class="nb-c"><b>開發奉行</b>　<select data-hkb aria-label="開發奉行"><option value="">不任命，自己決定</option>' + RM.map(function (m) { return '<option value="' + m.id + '"' + (b.who === m.id ? ' selected' : '') + '>' + esc(nm(m.id)) + '（政 ' + (chr(m.id).政治 || 0) + '）</option>'; }).join('') + '</select> ' + Object.keys(FO).map(function (x) { return '<button data-hako="f|' + x + '" class="' + ((b.f || 'bal') === x ? 'on' : '') + '">' + FO[x][0] + '</button>'; }).join('') + '<br><small>奉行每月照方針動一處工，你手上要留 300 貫以上。</small></div>';
    h += '<div class="nb-c"><b>劍術指南</b>　' + (f.ken ? X().face(f.ken.who) + esc(nm(f.ken.who)) + '，還會待 ' + Math.max(0, f.ken.m - absM(s)) + ' 個月。家臣每月勳功 +3，也可能精進武力。' : '<small>雲遊的劍豪偶爾會來到城下，可以討教、請他指點家臣，或聘為指南。</small>') + (Object.keys(f.tr).length ? '<br><small>受過指點：' + Object.keys(f.tr).map(function (id) { return esc(nm(id)) + ' 武 +' + f.tr[id]; }).join('、') + '</small>' : '') + '</div>'; return h;
  }
  function act(a) {
    var s = G.state, k = ui.k; a = a.split('|'); if (a[0] !== 'ruin') ui.rm = null; if (a[0] === 'k') { ui.k = +a[1]; ui.c = null; } else if (a[0] === 'sel') ui.c = a[1] + '-' + a[2]; else if (a[0] === 'b') { var M = men(s), w = M.filter(function (m) { return m.id === ui.who; })[0] || M[0], d = build(s, k, +a[1], +a[2], a[3], w && w.id); if (d) log('【開發】' + (w ? nm(w.id) : '普請奉行') + '在' + q(k).n + '動工蓋' + B[a[3]][0] + '，約 ' + d + ' 日。'); }
    else if (a[0] === 'ruin') { if (ui.rm === ui.c) { ruin(s, k, +a[1], +a[2]); ui.rm = null; } else ui.rm = ui.c; } else if (a[0] === 'f') { (F(s).bu[k] = F(s).bu[k] || {}).f = a[1]; } R();
    if (a[0] === 'sel') setTimeout(function () { var d = document.querySelector('.hk-d'); if (d && innerWidth < 700) d.scrollIntoView({ block: 'nearest' }); }, 80); // 手機上選項在地塊下面，捲到看得見
  }

  /* ---------- 大地圖：新築的支城 ---------- */
  function spots(s, l) {
    var r = s.flags.rep, o = []; if (!r) return o; Object.keys(r.ft).forEach(function (k) { k = +k; if (!(s.flags.conq || {})[k] || q(k).land !== l) return; var n = r.ft[k], P = V7Land.free(k, n); P.forEach(function (p, i) { o.push({ k: k, i: i + 1, x: p[0], y: p[1], n: q(k).n + '新城' + (i + 1) }); }); }); return o;
  }
  function css() { var e = document.createElement('style'); e.textContent = '.hk-z{min-width:0;max-width:100%}@media(max-width:600px){.hk-z{width:100%}.hk-g{width:100%!important}.hk-g.z5{grid-template-columns:repeat(5,minmax(0,1fr))!important}.hk-g.z3{grid-template-columns:repeat(3,minmax(0,1fr))!important;width:62%!important}.hk-zs{flex-basis:100%!important}}.hk-w{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start}.hk-zs{display:flex;flex-wrap:wrap;gap:12px;flex:1 1 380px;min-width:0}.hk-d{flex:1 1 240px;min-width:0}.hk-g{display:grid;gap:2px;background:#6d5a35;padding:3px;border-radius:8px;margin-top:4px;width:max-content;max-width:100%}.hk-g.z5{grid-template-columns:repeat(5,minmax(0,78px))}.hk-g.z3{grid-template-columns:repeat(3,minmax(0,78px))}#nobu-card .hk-c{position:relative;aspect-ratio:1;width:100%;margin:0;padding:0;border:0;border-radius:3px;overflow:hidden;min-width:0;min-height:0;display:block;cursor:pointer;color:#2b1e10}.hk-c img{position:absolute;inset:4% 4% 12%;width:92%;height:84%;object-fit:contain;pointer-events:none}.hk-c em{position:absolute;inset:8% 0 0;font:normal 34px/1 sans-serif;text-align:center}.hk-c span{position:absolute;left:2px;bottom:2px;background:#fff8e6e6;border-radius:3px;font:700 12px/16px sans-serif;padding:0 4px}.hk-c u{position:absolute;right:2px;top:2px;background:#8a5a2a;color:#fff;text-decoration:none;font:700 11px/16px sans-serif;border-radius:3px;padding:0 3px}.hk-te{position:absolute;inset:0 38%;background:repeating-linear-gradient(0deg,#8d8a80 0 9px,#b3afa2 9px 18px);border:1px solid #5b574d}#nobu-card .t-p{background:radial-gradient(circle at 30% 30%,#cfe09c,#b0c97a)}#nobu-card .t-h{background:radial-gradient(circle at 25% 30%,#4f7f45 0 14%,transparent 15%),radial-gradient(circle at 68% 24%,#5a8a4c 0 16%,transparent 17%),radial-gradient(circle at 45% 70%,#477540 0 17%,transparent 18%),#8fb274}#nobu-card .t-m{background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 78 78%27%3E%3Cpath d=%27M2 66 26 20 50 66z%27 fill=%27%2387775c%27/%3E%3Cpath d=%27M26 20 34 36 26 32 19 34z%27 fill=%27%23efe9da%27/%3E%3Cpath d=%27M32 68 54 32 77 68z%27 fill=%27%23726349%27/%3E%3Cpath d=%27M54 32 61 44 54 41 47 43z%27 fill=%27%23e3dcc9%27/%3E%3C/svg%3E") center/cover,#b7a98d}#nobu-card .t-r{background:repeating-linear-gradient(8deg,#7fb9dc 0 7px,#93c8e6 7px 14px)}#nobu-card .t-c{background:#d9c796;cursor:default}#nobu-card .hk-c.on{outline:3px solid #c0392b;outline-offset:-3px}#nobu-card .hk-c:focus-visible{outline:3px solid #0047ab;outline-offset:-3px}.nb-c .on{background:#8a5a2a;color:#fff}'; document.head.appendChild(e); }
  function init(g, r) {
    G = g; R = r; css(); var x = X(), i = x.TAB.map(function (t) { return t[0]; }).indexOf('town'); x.TAB.splice(i + 1, 0, ['hako', '開發地塊']); x.V.hako = function (s) { return '<div class="kn-t">' + view(s) + '</div>'; };
    document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('button'); if (t && t.textContent.trim() === '開發地塊' && innerWidth < 700) setTimeout(function () { var w = document.querySelector('.hk-w'); if (w) w.scrollIntoView({ block: 'start' }); }, 120); var b = e.target.closest && e.target.closest('[data-hako]'); if (b && !b.disabled) act(b.dataset.hako); });
    document.addEventListener('change', function (e) { var d = e.target.dataset, v = e.target.value; if (!d) return; if (d.hkw != null) ui.who = v; else if (d.hkb != null) { var u = F(G.state).bu; u[ui.k] = u[ui.k] || {}; u[ui.k].who = v || null; } else return; R(); });
    var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function () { var y = am.apply(this, arguments); try { if (K() && this.state && !this.state.ending && this.state.hero) month(this.state); } catch (e) { console.error('v7 hako', e); } return y; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
  }
  window.V7Hako = { init: init, cap: cap, done: done, bu: bu, spots: spots, sum: sum, _dbg: { visit: visit, month: month, terr: terr, F: function () { return F(G.state); }, auto: auto, why: why, pickKen: pickKen } };
})();
