/* v8.10 商人後段：開支店、年末上納、特產二次加工、委託忍者造流行。
 * 規則類別對照《太閤立志傳Ⅴ》的公開說明與攻略；文字、數值、程式皆自寫。CSS 沿用 v7_yoko 的 yo-m、yo-l。
 * 狀態：flags.mise={ s:{國:{lv 1~3,m 店長編號,pol 0 薄利 1 照行情 2 抬價,rep 客源 0~100,sum 累計,last 上月,seen 看過帳}}, y 今年進帳, due:{y,n} 待交的上納, paid 最近交過的年 }
 *       flags.fad={k 地方,g 貨色,a 開始月,b 結束月,ok}；加工品的貨號＝原貨號＋2000，走 v7_roads 的載貨與行情。 */
(function () {
  'use strict';
  var G, R, msg = '', keep = 0, on = 0, B2 = '../assets/art2/bg/', FK = '../assets/art2/town/folk/';
  var COST = [0, 400, 600, 900], BASE = [0, 30, 58, 100], LV = ['', '小店', '中店', '大店'], POL = [['薄利多銷', 0.85, 3], ['照行情賣', 1, 1], ['抬高價錢', 1.35, -4]];
  /* 店長：名字、圖、本事、老實、一句話 */
  var MGR = [['彌助', 'peddler_m_young', 55, 88, '我嘴笨，但一文錢都不會少您的。'], ['阿菊', 'merchant_f_tea', 82, 74, '客人想要什麼，看他先摸哪一樣就知道。'], ['宗右衛門', 'innkeeper_m_mid', 70, 66, '這行我做了二十年，什麼風浪沒見過。'], ['善七', 'merchant_m_rich', 95, 38, '交給我，保證賺得比別家多。……細節您就別問了。'], ['源助', 'elder_man', 62, 95, '老闆怎麼交代，我就怎麼做。'], ['阿玉', 'weaver_f_young', 74, 80, '布和人一樣，要用手摸過才知道好壞。'], ['半兵衛', 'courier_m_young', 78, 52, '跑腿出身，哪條路上缺什麼，我最清楚。'], ['與吉', 'cook_m_mid', 48, 70, '我人緣好，街坊都會來捧場。']];
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function absM(s) { return s.year * 12 + s.month; }
  function K() { return V7Kuni.K; }
  function here(s) { var k = s.flags.kuni; return k == null || !K().by[k] ? 0 : k; }
  function kn(k) { return K().by[k].n + (K().by[k].land === 'cn' ? '' : '國'); }
  function sk(s, k) { return (s.skills && s.skills[k]) || 0; }
  function ab(s, k) { return (s.abil && s.abil[k]) || 40; }
  function up(s, k, n) { s.skills[k] = cl(sk(s, k) + n, 0, 100); }
  function fame(s, n) { s.stats.名望 = cl(s.stats.名望 + n, 0, 100); }
  function hs(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 131 + t.charCodeAt(i)) % 1000003; return h; }
  function log(t) { G._pushLog(t); }
  function pc(p) { return '（把握 ' + Math.round(p * 100) + '%）'; }
  function free() { var s = G.state; return s && !s.pendingEventId && !s.ending && !on; }
  function lv(s) { var p = V7Hyojo.pathOf(s); return p && p.id === 'merchant' && !(s.career && s.career.rankLevel >= 1) ? p.lv : 0; }
  function M(s) { return s.flags.mise || (s.flags.mise = { s: {}, y: 0 }); }
  function max(s) { return [0, 0, 0, 1, 3, 6][lv(s)] || 0; }
  function shops(s) { return Object.keys(M(s).s).map(Number); }
  function town(s, k) { return (s.flags.conq || {})[k] ? V7Naisei.dom(s, k).c : 3 + hs('mi' + k) % 6; } // 這座町的商業繁榮
  function fad(s) { var f = s.flags.fad; return f && f.ok && absM(s) >= f.a && absM(s) <= f.b ? f : null; }
  function gain(s, k) { var x = M(s).s[k], war = V7Roads.arms(s).some(function (a) { return a.b === k; }), f = fad(s); return Math.round(BASE[x.lv] * (0.6 + town(s, k) * 0.08) * POL[x.pol][1] * (0.6 + MGR[x.m][2] / 170) * (0.6 + x.rep / 125) * (war ? 0.3 : 1) * (f && f.k === k ? 1.3 : 1)); }
  function price(s, g, at) { var f = fad(s), m = 1; if (f && f.k === at && f.g === g % 2000) m *= 1.7; if (g >= 2000) m *= 1 + 0.1 * ((s.flags.toku || {})[g % 1000] || 0); return m; } // v7_roads 的賣價倍率

  function month(s) {
    var O = shops(s), t = 0, m = M(s); O.forEach(function (k) {
      var x = m.s[k], g = Math.round(gain(s, k) * (0.85 + Math.random() * 0.3)); x.rep = cl(x.rep + POL[x.pol][2], 0, 100);
      if (Math.random() < Math.max(0, 62 - MGR[x.m][3]) / 220) { var y = Math.round(g * 0.7); g -= y; x.bad = (x.bad || 0) + y; if (sk(s, '算術') >= 40) log('【支店】' + kn(k) + '店的帳少了 ' + y + ' 貫，數目怎麼算都對不上。'); }
      x.last = g; x.sum = (x.sum || 0) + g; t += g;
    });
    if (t) { s.gold += t; m.y += t; log('【支店】' + O.length + ' 間店送來 ' + t + ' 貫。'); }
    var f = s.flags.fad; if (f && absM(s) === f.a) { if (f.ok) { log('【流行】' + kn(f.k) + '忽然人人都在找「' + name(f.g) + '」，價錢漲了七成！'); V7Hyojo.toast(kn(f.k) + '流行起「' + name(f.g) + '」'); } else { fame(s, -1); log('【流行】有人認出散布消息的是忍者，' + kn(f.k) + '的人只當笑話看。名望 −1。'); } } if (f && absM(s) > f.b) { if (f.ok) log('【流行】' + kn(f.k) + '的人又換了新花樣，「' + name(f.g) + '」退燒了。'); delete s.flags.fad; }
    if (s.month === 12 && lv(s) >= 3 && m.paid !== s.year && !m.due) m.due = { y: s.year, n: Math.round(40 * lv(s) + m.y * 0.15) };
  }
  function name(g) { return V7Roads.goods(g); }

  /* ================= 年末上納 ================= */
  async function levy() {
    var s = G.state, m = M(s), d = m.due; if (!d) return; on = 1; try {
      var bg = B2 + 'bg_merchant_' + (K().by[here(s)].land === 'cn' ? 'cn' : 'jp') + '.webp', im = FK + 'merchant_m_rich.webp';
      if (lv(s) >= 5) {
        var g = 200 + shops(s).length * 90, v = await V7Roads.ask({ t: '年末・各店來上繳', d: '各地的店長冒著雪趕來，一個一個把帳簿和錢袋放在你面前，合計 ' + g + ' 貫。「頭家，明年也請多關照。」', img: im, bg: bg, o: [['照數收下（+' + g + ' 貫）', 'a'], ['分一半給大家過年（名望 +2、各店客源 +8）', 'b']] }); s = G.state; m = M(s); s.gold += v === 'b' ? Math.round(g / 2) : g; if (v === 'b') { fame(s, 2); shops(s).forEach(function (k) { m.s[k].rep = cl(m.s[k].rep + 8, 0, 100); }); } log('【年末】各店上繳，你' + (v === 'b' ? '分了一半給大家' : '收下 ' + g + ' 貫') + '。');
      } else if (lv(s) >= 3) {
        var x = await V7Roads.ask({ t: '年末・上納', d: '大掌櫃攤開帳簿：「今年你的店號進帳 ' + m.y + ' 貫，照規矩該上納 ' + d.n + ' 貫。」算盤撥得很響，誰都聽得見。', img: im, bg: bg, o: [['照數上納 ' + d.n + ' 貫（功勳 +50）', 'a', s.gold < d.n], ['加倍上納 ' + d.n * 2 + ' 貫（功勳 +130、名望 +1）', 'b', s.gold < d.n * 2], ['只拿得出一半 ' + Math.round(d.n / 2) + ' 貫（功勳 −20）', 'c', s.gold < d.n / 2], ['今年實在沒辦法（功勳 −80）', 'e']] }); s = G.state; m = M(s);
        s.gold -= x === 'a' ? d.n : x === 'b' ? d.n * 2 : x === 'c' ? Math.round(d.n / 2) : 0; if (x === 'b') fame(s, 1); V7Hyojo.addMerit(s, { a: 50, b: 130, c: -20, e: -80 }[x], '年末上納' + { a: '', b: '加倍', c: '只交一半', e: '拖欠' }[x]); await V7Roads.tell('年末・上納', { a: '「數目對得上。明年也照這樣做。」', b: '「這……是兩份？」大掌櫃抬起頭，第一次正眼看你。', c: '「一半也是心意。剩下的，記在帳上。」', e: '大掌櫃把帳簿合上，什麼也沒說。那比罵人還難受。' }[x], im, bg);
      }
      m.paid = d.y; m.y = 0; delete m.due;
    } finally { on = 0; } R();
  }

  /* ================= 頁面 ================= */
  function B(a, t, no) { return '<button data-mi="' + a + '"' + (no || !free() ? ' disabled' : '') + '>' + t + '</button> '; }
  function pick3(s, k) { var u = shops(s).map(function (i) { return M(s).s[i].m; }), L = MGR.map(function (x, i) { return i; }).filter(function (i) { return u.indexOf(i) < 0; }), o = hs('mg' + k + absM(s)) % Math.max(1, L.length); return L.slice(o).concat(L.slice(0, o)).slice(0, 3); }
  function raws(s) { var c = s.flags.cargo || {}; return Object.keys(c).map(Number).filter(function (g) { return g < 2000 && c[g].n >= 2; }); }
  function rate(s) { return cl(0.45 + sk(s, '算術') / 250 + ab(s, '政治') / 400, 0.4, 0.95); }
  function card(x) { return '<img src="' + FK + x[1] + '.webp" alt="" style="float:left;height:84px;width:60px;object-fit:cover;object-position:top;margin-right:8px;border-radius:6px"><b>' + x[0] + '</b>　本事 ' + x[2]; }
  function draw() {
    var b = $('mise-panel'); if (!b || !K()) return; var s = G.state, m = M(s), k = here(s), x = m.s[k], L = lv(s), O = shops(s), n = max(s), h = '<h3>支店</h3>', c;
    if (L < 3) h += '<p>' + (L ? '升到' + rk(3) + '，才准掛自己的店號開支店。' : '加入商號、升到' + rk(3) + '以後，才能開支店。') + '</p>';
    h += L >= 3 || O.length ? '<p>已開 <b>' + O.length + '／' + n + '</b> 間　今年進帳 ' + m.y + ' 貫' + (L >= 3 && L < 5 ? '　年末要上納約 ' + Math.round(40 * L + m.y * 0.15) + ' 貫' : '') + '</p>' : '';
    if (x) {
      c = MGR[x.m]; h += '<div style="border:2px solid #d9b45a;border-radius:10px;padding:9px;overflow:hidden">' + card(c) + '　' + (x.seen ? '老實 ' + c[3] : '<small>老不老實，看過帳才知道</small>') + '<br><b>' + kn(k) + LV[x.lv] + '</b>　客源 ' + x.rep + '　上月 ' + (x.last || 0) + ' 貫　累計 ' + (x.sum || 0) + ' 貫<br><small>這座町的商業 ' + town(s, k) + '，照現在的做法每月約 ' + gain(s, k) + ' 貫</small><br>' +
        POL.map(function (p, i) { return B('p' + i, (x.pol === i ? '● ' : '') + p[0], x.pol === i); }).join('') + '<br><small>薄利招來客人；抬價賺得快，客人走得也快。</small><br>' + B('see', '坐下來對帳（3 日）') + (x.lv < 3 ? B('up', '擴建成' + LV[x.lv + 1] + '（' + COST[x.lv + 1] + ' 貫）', s.gold < COST[x.lv + 1]) : '') + B('chg', '換店長') + B('shut', '收掉這間店') + '</div>';
      if (m.ch === k) h += '<p><b>誰來接手？</b></p>' + cand(s, k);
    } else if (L >= 3) h += O.length >= n ? '<p>名額已滿。' + (L < 5 ? '再升一級可以多開幾間。' : '') + '</p>' : '<p>' + kn(k) + '的商業是 ' + town(s, k) + '。頂下一間店面要 ' + COST[1] + ' 貫，先挑一位店長：</p>' + cand(s, k);
    if (O.length) h += '<p><small>' + O.map(function (i) { return kn(i) + LV[m.s[i].lv] + '（' + MGR[m.s[i].m][0] + '，上月 ' + (m.s[i].last || 0) + '）'; }).join('、') + '</small></p>';
    /* 工坊 */
    var W = x && x.lv >= 2 || ((s.flags.toku || {})[k] || 0) >= 1, q = rate(s), r = raws(s); h += '<h3>工坊加工</h3><p>兩擔原料做成一擔上等貨，車子載得一樣多，價錢高得多。' + (W ? '工錢每擔 4 貫，成品率約 ' + Math.round(q * 100) + '%。' : '在有中店以上支店、或改良過特產的地方才有工坊。') + '</p>';
    if (W) h += r.length ? r.map(function (g) { var N = Math.floor(s.flags.cargo[g].n / 2); return '<p>「' + esc(name(g)) + '」' + s.flags.cargo[g].n + ' 擔 → 上等貨最多 ' + N + ' 擔　' + B('w' + g, '開工（' + N * 4 + ' 貫、5 日）', s.gold < N * 4) + '</p>'; }).join('') : '<p>車上沒有可以加工的貨。先到大地圖的市集買幾擔物產。</p>';
    /* 流行 */
    var f = s.flags.fad; h += '<h3>委託忍者造流行</h3>' + (f ? '<p>' + (absM(s) < f.a ? '忍者已經往' + kn(f.k) + '去了，下個月見分曉。' : f.ok ? '<b>' + kn(f.k) + '正流行「' + esc(name(f.g)) + '」</b>，賣價多七成，還有 ' + (f.b - absM(s) + 1) + ' 個月。' : '這次沒有成功。') + '</p>' : '<p>花 150 貫請忍者到別的町放話、送樣品，讓那裡搶著買你的貨，流行三個月。</p><p>' + B('fad', '挑一樣貨去造流行' + pc(fp(s)), s.gold < 150) + '</p>');
    b.innerHTML = h + '<p class="yo-m">' + esc(msg) + '</p>'; b.querySelectorAll('[data-mi]').forEach(function (e) { e.onclick = function () { if (!free()) return; var r = act(G.state, e.dataset.mi); if (r && r.then) r.then(fin); else fin(r); }; });
    function fin(t) { if (t != null) { msg = t; keep = 1; } R(); }
  }
  function rk(n) { return V7Hyojo.PATHS.merchant.ladder[n - 1][0]; }
  function cand(s, k) { return '<div class="yo-l">' + pick3(s, k).map(function (i) { return '<div style="overflow:hidden">' + card(MGR[i]) + '<br><small>「' + MGR[i][4] + '」</small><br>' + B('m' + i, '就是你了', !M(s).s[k] && s.gold < COST[1]) + '</div>'; }).join('') + '</div>'; }
  function fp(s) { return cl(0.4 + sk(s, '交涉') / 220 + sk(s, '忍術') / 300 + ab(s, '魅力') / 500, 0.3, 0.92); }
  function act(s, a) {
    var m = M(s), k = here(s), x = m.s[k], i = +a.slice(1);
    if (a[0] === 'm') { if (x) { x.m = i; x.seen = 0; x.bad = 0; delete m.ch; return MGR[i][0] + '接過了鑰匙。「' + MGR[i][4] + '」'; } if (s.gold < COST[1] || shops(s).length >= max(s)) return '現在還開不成。'; s.gold -= COST[1]; m.s[k] = { lv: 1, m: i, pol: 1, rep: 35, sum: 0, last: 0 }; V7Axis.T.spend(5); fame(G.state, 2); V7Hyojo.addMerit(G.state, 60, kn(k) + '支店開張'); if (shops(G.state).length === 5) G.addFeat({ id: 'mi_five', name: '五店之主', path: '商人', summary: '五座城下町，都掛著' + V7Hero.name() + '的暖簾。' }); log('【支店】' + kn(k) + '店開張，店長是' + MGR[i][0] + '。'); return '暖簾掛上去的那一刻，街坊都圍過來看。名望 +2。'; }
    if (/^p\d/.test(a)) { x.pol = i; return MGR[x.m][0] + '點頭：「從明天起，' + POL[i][0] + '。」'; }
    if (a === 'up') { s.gold -= COST[x.lv + 1]; x.lv++; x.rep = cl(x.rep + 10, 0, 100); V7Axis.T.spend(10); return '隔壁的屋子也打通了，現在是' + LV[x.lv] + '。' + (x.lv === 2 ? '後院多了一間工坊。' : ''); }
    if (a === 'chg') { m.ch = m.ch === k ? -1 : k; return ''; }
    if (a === 'shut') { if (!confirm('收掉' + kn(k) + '的店？可拿回 ' + Math.round(COST[1] * 0.4 * x.lv) + ' 貫。')) return null; s.gold += Math.round(COST[1] * 0.4 * x.lv); delete m.s[k]; return '暖簾收了下來。對門的老闆特地過來道別。'; }
    if (a === 'see') { V7Axis.T.spend(3); x.seen = 1; x.rep = cl(x.rep + 4, 0, 100); up(G.state, '算術', 2); if (x.bad) { var y = x.bad; x.bad = 0; G.state.gold += Math.round(y * 0.6); return '你一頁一頁翻過去，停在某一行。' + MGR[x.m][0] + '的額頭開始冒汗。追回 ' + Math.round(y * 0.6) + ' 貫。'; } return '帳目清清楚楚，連一根針都記著。算術 +2、客源 +4。'; }
    if (a[0] === 'w') { var g = i, c = s.flags.cargo[g], N = Math.floor(c.n / 2), q = rate(s), ok = 0, z; for (z = 0; z < N; z++) if (Math.random() < q) ok++; s.gold -= N * 4; var o = s.flags.cargo[g + 2000] || { n: 0, p: 0 }, cost = N * 2 * c.p + N * 4; c.n -= N * 2; if (c.n <= 0) delete s.flags.cargo[g]; if (ok) s.flags.cargo[g + 2000] = { n: o.n + ok, p: (o.n * o.p + cost) / (o.n + ok) }; V7Axis.T.spend(5); up(G.state, '算術', 1); return '做成「' + name(g + 2000) + '」' + ok + ' 擔' + (N - ok ? '，做壞了 ' + (N - ok) + ' 擔' : '，沒有一件做壞') + '。越遠的地方，出價越高。'; }
    if (a === 'fad') return craze();
  }
  async function craze() {
    var s = G.state, k = here(s), c = Object.keys(s.flags.cargo || {}).map(function (g) { return +g % 2000; }), L = c.concat([k, k + 1000]).filter(function (g, i, A) { return A.indexOf(g) === i; }).slice(0, 5), im = '../assets/art2/hero/m_ninja_sengoku.webp', bg = B2 + 'bg_tavern_' + (K().by[k].land === 'cn' ? 'cn' : 'jp') + '.webp'; on = 1;
    try {
      var g = await V7Roads.ask({ t: '角落的客人', d: '「要讓一樣東西紅起來，比讓一個人消失還費工夫。您想捧哪一樣？」', img: im, bg: bg, o: L.map(function (g) { return ['「' + name(g) + '」（' + kn(g % 1000) + '的物產）', g]; }).concat([['再想想', -1]]) }); if (g < 0) return '';
      var T = K().kuni.filter(function (q) { return q.land === K().by[k].land && q.i !== g % 1000; }).map(function (q) { return [q.i, q.i === k ? 0 : V7Map.days(k, q.i) || 99]; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 5), t = await V7Roads.ask({ t: '往哪裡放話？', d: '產地的人看慣了，不會稀罕。離得遠一些，本來就賣得好，再加上流行就更不得了。', img: im, bg: bg, o: T.map(function (x) { return [kn(x[0]) + (x[1] ? '（' + x[1] + ' 日路程）' : '（就在這裡）'), x[0]]; }).concat([['再想想', -1]]) }); if (t < 0) return '';
      s = G.state; if (s.gold < 150) return '錢不夠。'; s.gold -= 150; s.flags.fad = { k: t, g: g, a: absM(s) + 1, b: absM(s) + 3, ok: Math.random() < fp(s) ? 1 : 0 }; log('【流行】委託忍者到' + kn(t) + '替「' + name(g) + '」造勢。'); return '他收下錢，椅子還是溫的，人已經不在了。下個月見分曉，記得先把貨備好。';
    } finally { on = 0; }
  }
  function ok() { return free() && !V7Roads.open && !V7Axis.open && !(window.V7Grid2 && V7Grid2.busy) && !document.querySelector('#sc-ov,#ax-ov,#dlg-ov,.sga-ov'); }
  function init(g, r) {
    G = g; R = r; var ref = $('siege-card'), x = document.createElement('section'); x.className = 'card'; x.id = 'mise-card'; x.style.gridColumn = '1/-1'; x.innerHTML = '<h2>支店・工坊</h2><div id="mise-panel"></div>'; ref.parentNode.insertBefore(x, ref);
    var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function () { var y = am.apply(this, arguments); try { if (K() && !this.state.ending) month(this.state); } catch (e) { console.error('v7 mise', e); } return y; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    var where = null, prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); var s = G.state; if (!s || !K()) return; var w = here(s) + '_' + absM(s); if (w !== where) { where = w; if (!keep) msg = ''; } keep = 0; try { draw(); } catch (e) { console.error('v7 mise', e); } if (s.flags.mise && s.flags.mise.due && ok()) setTimeout(function () { if (G.state.flags.mise && G.state.flags.mise.due && ok()) levy(); }, 90); };
  }
  window.V7Mise = { init: init, price: price, get busy() { return !!on; }, _dbg: { month: month, act: act, MGR: MGR, gain: gain, M: M } };
})();
