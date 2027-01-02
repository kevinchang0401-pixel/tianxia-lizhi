/* v8.52 大地圖上的人與軍隊：獨立的動畫層（走路、騎馬、行軍縱隊），以及各家武將帶著任務上路。文字、規則、程式自寫。
 * 狀態 flags.npc = { n:流水號, L:[{ id, c:人物id, f:勢力, k:任務, seq:[國…], i:第幾段, d:這段走了幾天, n:這段幾天, t:攀談過 }], log:[最近的結果], q:[等玩家處理的戰書] }
 *      flags.nk = { 國:守備加成 -0.2～0.2 }（運糧、募兵、築城會加，探敵會減；出兵勝算與合戰敵兵都看它）
 * 任務走到目的地才生效；半路被攔下就不算數。 */
(function () {
  'use strict';
  var G, R, NS = 'http://www.w3.org/2000/svg', NODE = {}, last = 0, A2 = '../assets/art2/', busy = false;
  function $(i) { return document.getElementById(i); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function K() { return window.V7Kuni && V7Kuni.K; }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function any(L) { return L[rnd(L.length)]; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function absM(s) { return s.year * 12 + s.month; }
  function chr(id) { return id && G.getCharacterById(id); }
  function kn(k) { return K().by[k].n; }
  function ct(k) { return K().by[k].castle; }
  function fn(f) { return f === -1 ? '你' : (K().fac[f] || {}).n || '無主'; }
  function st(s) { return s.flags.npc || (s.flags.npc = { n: 1, L: [], log: [], q: [] }); }
  function def(s, k) { return (s.flags.nk || {})[k] || 0; }
  function addDef(s, k, v) { var d = s.flags.nk || (s.flags.nk = {}); d[k] = cl(Math.round(((d[k] || 0) + v) * 1000) / 1000, -0.2, 0.2); }
  function rel(s, f, n) { var d = s.flags.dipl; if (d && f >= 0) d.rel[f] = cl((d.rel[f] || 0) + n, -100, 100); }
  function mine(s, f) { var me = V7Kuni.myFac(s); return f === -1 || me != null && f === me; }

  /* ================= 任務 ================= */
  var KIND = {
    envoy: { n: '出使', i: '使', a: '外交', w: 1.6, to: 'other', go: function (x) { return '帶著國書，前往' + fn(x.o) + '議和。'; }, fx: '送到後，兩家三個月內不動干戈', end: function (s, x, c) {
      if (mine(s, x.o)) { rel(s, x.f, 8); return fn(x.f) + '的使者' + c.name + '到了' + ct(x.b) + '，兩家關係 +8。'; }
      if (Math.random() * 130 > (c.外交 || 50)) return c.name + '在' + ct(x.b) + '碰了釘子，' + fn(x.o) + '不肯談和。';
      (s.flags.pax = s.flags.pax || []).push({ a: x.f, b: x.o, m: absM(s) + 3 }); return c.name + '說動了' + fn(x.o) + '，' + fn(x.f) + '與' + fn(x.o) + '三個月內不動干戈。'; } },
    grain: { n: '運糧', i: '糧', a: '政治', w: 3, to: 'own', go: function (x) { return '押著糧車，要送進' + ct(x.b) + '。'; }, fx: '送到後，該城守備 +5%；正被圍攻的話更管用', end: function (s, x, c) {
      addDef(s, x.b, 0.05); V7Roads.arms(s).forEach(function (a) { if (a.b === x.b) a.help = cl((a.help || 0) - 0.12, -0.5, 0.5); }); return c.name + '把兵糧送進' + ct(x.b) + '，守備 +5%。'; } },
    levy: { n: '募兵', i: '募', a: '魅力', w: 2.5, to: 'own', go: function (x) { return '奉命到' + kn(x.b) + '招募兵丁。'; }, fx: '完成後，該城守備 +6%', end: function (s, x, c) {
      if (V7Kuni.owner(s, x.b) === -1) { V7Naisei.dom(s, x.b).t += 80; return c.name + '替你在' + kn(x.b) + '募得 80 人。'; } addDef(s, x.b, 0.06); return c.name + '在' + kn(x.b) + '募足了兵，守備 +6%。'; } },
    build: { n: '築城', i: '築', a: '統御', w: 2, to: 'own', go: function (x) { return '帶著工匠，要去加固' + ct(x.b) + '。'; }, fx: '完成後，該城守備 +8%', end: function (s, x, c) { addDef(s, x.b, 0.08); return c.name + '加固了' + ct(x.b) + '的城牆，守備 +8%。'; } },
    spy: { n: '探敵', i: '探', a: '智力', w: 2.5, to: 'foe', hide: 1, go: function (x) { return '行色匆匆，說是去' + kn(x.b) + '訪友。'; }, fx: '得手後，該城守備 −8%', end: function (s, x, c) {
      if (Math.random() * 120 > (c.智力 || 50)) return c.name + '潛入' + ct(x.b) + '時被發現，空手逃了回去。'; addDef(s, x.b, -0.08); if (V7Kuni.owner(s, x.b) === -1) { var d = V7Naisei.dom(s, x.b); d.o = Math.max(10, d.o - 3); } return ct(x.b) + '的虛實被' + fn(x.f) + '的' + c.name + '摸清了，守備 −8%。'; } },
    hunt: { n: '討妖', i: '討', a: '武力', w: 1.5, to: 'yokai', go: function (x) { return '聽說' + kn(x.b) + '的街道有妖魔，要去討伐。'; }, fx: '完成後，那條路上的妖魔就除掉了', end: function (s, x, c) {
      var Y = V7Map.yokai || [], j = Y.findIndex(function (y) { return y[2] === x.b || y[3] === x.b; }); if (j < 0) return c.name + '趕到' + kn(x.b) + '時，妖魔已經不見蹤影。'; if (Math.random() * 110 > (c.武力 || 50)) return c.name + '在' + kn(x.b) + '與妖魔惡戰，負傷而回。'; Y.splice(j, 1); return c.name + '在' + kn(x.b) + '的街道上斬了妖魔，行人又敢走夜路了。'; } },
    dare: { n: '下戰書', i: '戰', a: '武力', w: 1, to: 'hero', go: function () { return '「我在找一個人，想跟他比劃比劃。」眼睛一直看著你。'; }, fx: '走到你所在的地方，就會當面挑戰', end: function (s, x, c) {
      if ((s.flags.kuni || 0) !== x.b) return c.name + '趕到' + kn(x.b) + '，你已經離開了。'; st(s).q.push(x.c); return c.name + '找上門來，要與你一決高下。'; } }
  };
  function busyIds(s) { var o = {}; st(s).L.forEach(function (x) { o[x.c] = 1; }); V7Roads.arms(s).forEach(function (x) { if (x.c) o[x.c] = 1; }); if (window.V7Gun) V7Gun.ids(s).forEach(function (id) { o[id] = 1; }); return o; }
  function spawn(s, land) {
    var L = K().kuni.filter(function (q) { return q.land === land; }), q = any(L); if (!q) return null; var f = V7Kuni.owner(s, q.i); if (f == null || f < 0 || !K().fac[f] || K().fac[f].hide) return null;
    var ks = Object.keys(KIND), sum = ks.reduce(function (t, k) { return t + KIND[k].w; }, 0), r = Math.random() * sum, k = ks[0]; ks.some(function (z) { k = z; return (r -= KIND[z].w) <= 0; });
    var T = KIND[k], near = V7Kuni.neighbors(q.i).filter(function (j) { return K().by[j].land === land; }), b = null, here = s.flags.kuni || 0, two = near.concat([].concat.apply([], near.map(V7Kuni.neighbors))).filter(function (j) { return j !== q.i && K().by[j].land === land; });
    function own(j) { return V7Kuni.owner(s, j); }
    if (T.to === 'own') b = any(two.filter(function (j) { return own(j) === f; })); else if (T.to === 'foe') b = any(near.filter(function (j) { return own(j) !== f; })); else if (T.to === 'other') b = any(two.filter(function (j) { return own(j) !== f && own(j) != null; }));
    else if (T.to === 'yokai') { var y = any(V7Map.yokai || []); b = y && two.indexOf(y[2]) >= 0 ? y[2] : null; } else if (K().by[here].land === land && here !== q.i) { if (st(s).L.some(function (x) { return x.k === 'dare'; }) || (s.stats.名望 || 0) < 10) return null; b = here; } if (b == null || st(s).L.some(function (x) { return x.k === k && x.b === b && x.f === f; })) return null;
    var used = busyIds(s), C = V7Kuni.garrison(s, q.i, 30, f).filter(function (c) { return V7Kuni.affil(c) === f && !used[c.id] && c.id !== V7Kuni.lordOf(f); }).sort(function (a, c) { return (c[T.a] || 0) - (a[T.a] || 0); }), c = C[rnd(Math.min(4, C.length))]; if (!c) return null;
    var seq = V7Map.route(q.i, b); if (seq.length < 2 || seq.length > 7) return null; var N = st(s), x = { id: 'n' + N.n++, c: c.id, f: f, k: k, a: q.i, b: b, o: own(b), seq: seq, i: 0, d: 0, n: V7Roads.legDays(seq[0], seq[1]) }; N.L.push(x); return x;
  }
  function news(s, x, t) { var N = st(s), B = V7Kuni.K.by, q = B[x.b], h = B[s.flags.kuni || 0]; if (q && h && q.land !== h.land) return; /* 隔著海的消息傳不到 */ N.log.unshift(s.month + '月' + ((s.flags.travelDays || 0) + 1) + '日　' + t); N.log.length = Math.min(8, N.log.length); var me = V7Kuni.owner(s, x.b); if (mine(s, x.f) || me === -1 || x.k === 'dare') G._pushLog('【天下動靜】' + t); }
  function drop(s, x) { var N = st(s); N.L = N.L.filter(function (y) { return y.id !== x.id; }); }
  function finish(s, x, sure) { var c = chr(x.c); drop(s, x); if (!c) return ''; var r = Math.random, t; if (sure) Math.random = function () { return 0; }; try { t = KIND[x.k].end(s, x, c); } finally { Math.random = r; } news(s, x, t); return t; }
  function tick(s) { // 過一天：每個人往前走一天
    if (!K()) return; var N = st(s); N.L.slice().forEach(function (x) {
      if (x.esc) return; if (!chr(x.c)) { drop(s, x); return; } if (++x.d < x.n) return; x.i++; x.d = 0; if (x.i >= x.seq.length - 1) { finish(s, x); return; } x.n = V7Roads.legDays(x.seq[x.i], x.seq[x.i + 1]);
    });
    ['jp', 'cn'].forEach(function (l) { var n = N.L.filter(function (x) { return K().by[x.a].land === l; }).length, m = l === 'jp' ? 12 : 8; if (n < m && Math.random() < 0.6) spawn(s, l); });
  }
  function month(s) { var d = s.flags.nk || {}; Object.keys(d).forEach(function (k) { d[k] = Math.round(d[k] * 800) / 1000; if (Math.abs(d[k]) < 0.01) delete d[k]; }); }
  function fill(s) { if (!K() || st(s).L.length) return; ['jp', 'cn'].forEach(function (l) { for (var i = 0; i < 40 && st(s).L.filter(function (x) { return K().by[x.a].land === l; }).length < (l === 'jp' ? 10 : 6); i++) { var x = spawn(s, l); if (x) x.d = rnd(x.n); } }); } // 開局先讓路上有人
  function pos(x) { var a = x.seq[x.i], b = x.seq[Math.min(x.i + 1, x.seq.length - 1)]; return V7Map.along(a, b, cl(x.d / Math.max(1, x.n), 0.04, 1)); }
  function left(x) { var n = x.n - x.d; for (var i = x.i + 1; i < x.seq.length - 1; i++) n += V7Roads.legDays(x.seq[i], x.seq[i + 1]); return n; }
  function near(s, x) { var h = s.flags.kuni || 0, p = pos(x), m = V7Map.flag(); return h === x.seq[x.i] || h === x.seq[x.i + 1] || Math.hypot(p[0] - m[0], p[1] - m[1]) < 60; }

  /* 點到路上的人 */
  function info(s, id) {
    var x = st(s).L.find(function (y) { return y.id === id; }), c = x && chr(x.c); if (!c) return '這個人已經走遠了。'; var T = KIND[x.k], ok = near(s, x), known = !T.hide || mine(s, x.f) || x.t, ally = mine(s, x.f) || ((s.flags.dipl || {}).ally || {})[x.f];
    return '<div style="display:flex;gap:12px;background:none!important">' + V7Pic.face(V7Axis.face(x.c), 84, 98) + '<div style="flex:1;background:none!important"><b>' + esc(c.name) + '</b>（' + esc(fn(x.f)) + '）　' + (known ? '任務：<b>' + T.n + '</b>' : '目的不明') + '<br>「' + esc(T.go(x)) + '」<br>' + esc(kn(x.a)) + ' → ' + esc(kn(x.b)) + '，還要 ' + left(x) + ' 天' + (known ? '<br><small>' + T.fx + '。</small>' : '') + '</div></div>' +
      '<button class="btn-primary" data-np="talk"' + (ok && !x.t ? '' : ' disabled') + '>' + (x.t ? '聊過了' : '上前攀談') + '</button>' + (x.k !== 'dare' && x.k !== 'spy' ? '<button class="btn-primary" data-np="esc"' + (ok ? '' : ' disabled') + '>護送到' + esc(kn(x.b)) + '</button>' : '') + (x.k === 'dare' ? '<button class="btn-primary" data-np="duel"' + (ok ? '' : ' disabled') + '>現在就比</button>' : ally ? '' : '<button class="btn-primary" data-np="stop"' + (ok ? '' : ' disabled') + '>攔下他（單挑）</button>') + (ok ? '' : '<br><small>離得太遠。走到' + esc(kn(x.seq[x.i])) + '或' + esc(kn(x.seq[x.i + 1])) + '就碰得到。</small>');
  }
  function duel(id, t) { return new Promise(function (ok) { V7Grid2.startDuel(G, R, { bId: id, title: t, done: function (w, f) { setTimeout(function () { ok(w ? 'win' : f ? 'flee' : 'lose'); }, 30); } }); }); }
  function like(s, id, n) { s.affinity = s.affinity || {}; s.affinity[id] = cl((s.affinity[id] || 0) + n, 0, 100); }
  function fame(s, n) { s.stats.名望 = cl(s.stats.名望 + n, 0, 100); }
  async function act(id, k) {
    var s = G.state, x = st(s).L.find(function (y) { return y.id === id; }), c = x && chr(x.c); if (!c || busy) return; busy = true;
    try {
      if (k === 'talk') { x.t = 1; like(s, x.c, 3); await V7Roads.tell(c.name, KIND[x.k].hide && !mine(s, x.f) ? '你隨口問了幾句，' + c.name + '答得滴水不漏，鞋底卻沾著' + kn(x.b) + '才有的紅土。看來是去打探' + ct(x.b) + '的。好感 +3。' : '「' + KIND[x.k].go(x).replace(/[「」]/g, '') + '路上小心，最近不太平。」好感 +3。', V7Axis.face(x.c)); }
      else if (k === 'esc') { x.esc = 1; await V7Map.trip(x.b); s = G.state; x = st(s).L.find(function (y) { return y.id === id; }); if (!x) return; delete x.esc; if ((s.flags.kuni || 0) !== x.b) { x.seq = V7Map.route(s.flags.kuni || 0, x.b); x.i = 0; x.d = 0; if (x.seq.length < 2) return; x.n = V7Roads.legDays(x.seq[0], x.seq[1]); return; }
        var t = finish(s, x, 1), g = 40 + 25 * x.seq.length; s.gold += g; like(s, x.c, 8); rel(s, x.f, 5); if (window.V7Rissin) V7Rissin.note(s, 'npc'); if (mine(s, x.f) && s.career && s.career.rankLevel >= 1) V7Hyojo.addMerit(s, 20, '護送' + c.name); fame(s, 1); await V7Roads.tell('平安抵達', t + c.name + '向你深深一揖。謝禮 ' + g + ' 貫、好感 +8、名望 +1。', V7Axis.face(x.c)); }
      else { var r = await duel(x.c, k === 'duel' ? '路上比武' : '攔路'); s = G.state; x = st(s).L.find(function (y) { return y.id === id; }) || x; if (k === 'duel') { drop(s, x); dareEnd(s, c, r); }
        else if (r === 'win') { drop(s, x); var lo = { grain: 140, envoy: 60, build: 80, levy: 70 }[x.k] || 30; s.gold += lo; rel(s, x.f, -12); like(s, x.c, -10); if (s.flags.dipl) s.flags.dipl.infamy = (s.flags.dipl.infamy || 0) + 2; news(s, x, c.name + '的' + KIND[x.k].n + '任務被' + V7Hero.name() + '半路攔下。'); await V7Roads.tell('攔下了', c.name + '丟下行李退走，這趟' + KIND[x.k].n + '作廢。奪得 ' + lo + ' 貫，' + fn(x.f) + '與你的關係 −12。', V7Axis.face(x.c)); }
        else if (r === 'lose') { var p = Math.min(s.gold, 50); s.gold -= p; rel(s, x.f, -6); await V7Roads.tell('沒攔住', c.name + '頭也不回地走了。你丟了 ' + p + ' 貫，還得罪了' + fn(x.f) + '。', V7Axis.face(x.c)); } }
    } finally { busy = false; R(); V7Map.open(null); }
  }
  function dareEnd(s, c, r) { if (r === 'win') { fame(s, 3); like(s, c.id, 6); s.stats.武藝 = cl(s.stats.武藝 + 1, 0, 100); V7Hyojo.toast('勝過' + c.name + '：名望 +3、武名 +1'); } else if (r === 'lose') { like(s, c.id, 3); fame(s, -1); V7Hyojo.toast('敗給' + c.name + '：名望 −1'); } }
  async function dares() { // 找上門的挑戰者：等畫面空下來才問
    var s = G.state, q = s && s.flags.npc && s.flags.npc.q; if (!q || !q.length || busy || s.ending || s.pendingEventId || V7Map.busy || V7Axis.open || V7Roads.open || V7Grid2.busy || V7Campaign.busy || (window.V7Saga && V7Saga.busy) || document.querySelector('#dlg-ov,#sc-ov,#cp-ov,#vt-ov,#zy-ov')) return;
    busy = true; var c = chr(q.shift()); try { if (!c) return; var v = await V7Roads.ask({ t: '下戰書', d: c.name + '（武力 ' + c.武力 + '）站在門口，把木刀往地上一插。「久仰大名。敢不敢比一場？」', img: V7Axis.face(c.id), o: [['接受挑戰', 'y'], ['今天不方便（名望 −1）', 'n']] }); if (v === 'y') dareEnd(G.state, c, await duel(c.id, '比武')); else fame(G.state, -1); } finally { busy = false; R(); }
  }

  /* ================= 動畫層 ================= */
  function spr(c) { if (!c) return 'npc_samurai'; var t = (c.tag || '') + c.name; if (c.world === '三國') return window.V7CnSpr ? V7CnSpr(c, false) : 'npc_cn_soldier'; return /姬|正室|女|夫人|御前/.test(t) ? 'hero_female' : /僧|法主|上人/.test(t) ? 'npc_monk' : /忍/.test(t) ? 'npc_ninja' : 'npc_samurai'; }
  function tokens(s) { // 現在畫面上要有哪些人與軍隊
    var land = V7Map.land, L = [], f = s.flags, K0 = K(); function on(k) { return K0.by[k] && K0.by[k].land === land; }
    st(s).L.forEach(function (x) { if (!x.esc && on(x.seq[x.i])) { var c = chr(x.c), p = pos(x); if (c) L.push({ id: x.id, d: 'npc:' + x.id, x: p[0], y: p[1], spr: spr(c), face: V7Axis.face(x.c), n: c.name, col: (K0.fac[x.f] || {}).c || '#777', ic: KIND[x.k].hide && !x.t && !mine(s, x.f) ? '？' : KIND[x.k].i, ex: K0.by[x.seq[x.i + 1]].x }); } });
    V7Roads.arms(s).forEach(function (x) { if (on(x.b)) { var p = V7Roads.pos(x), c = chr(x.c); L.push({ id: 'a' + x.id, d: 'army:' + x.id, x: p[0], y: p[1], army: 3, cn: land === 'cn', face: c && V7Axis.face(x.c), n: (c ? c.name : fn(x.f)) + '隊', col: (K0.fac[x.f] || {}).c || '#d6a43c', ic: x.d >= x.n ? '圍' : '軍', ex: K0.by[x.b].x }); } });
    if (window.V7Gun) V7Gun.tokens(s, on).forEach(function (t) { L.push(t); });
    if (window.V7Hito) V7Hito.tokens(s, on).forEach(function (t) { L.push(t); });
    if (on(f.kuni || 0) || V7Map.busy) { var h = V7Map.flag(), g = window.V7Gun && V7Gun.lead(s); L.push({ id: 'hero', hero: 1, x: h[0], y: h[1], spr: V7Hero.spr(), ride: !g && f.horse, army: g ? cl(Math.ceil(g.men / 400), 2, 4) : 0, cn: land === 'cn', face: V7Hero.img(), n: V7Hero.name() + (g ? '軍 ' + g.men : ''), col: '#ffd23a', d: g ? 'corps:' + g.id : '' }); }
    return L;
  }
  function el(t) { // 造一個人或一隊兵（圖朝右）
    var g = document.createElementNS(NS, 'g'), T = A2 + 'troopfig/', ho = t.cn ? 'cn_qibing' : 'kiba', ft = t.cn ? 'cn_buzu' : 'ashigaru', h = '<ellipse cx="0" cy="1" rx="' + (t.army ? 34 : 15) + '" ry="' + (t.army ? 9 : 5) + '" fill="#000" opacity=".38"/>' + (t.hero ? '<ellipse class="wk-ring" cx="0" cy="1" rx="21" ry="8" fill="none" stroke="#ffd84a" stroke-width="3"/>' : '') + '<g class="wk-b"' + (t.army || t.hero ? ' style="filter:drop-shadow(0 0 1.5px #fff6d8) drop-shadow(0 2px 2px #000a)"' : '') + '>';
    if (t.army) { for (var i = 0; i < t.army; i++) h += '<image class="wk-f" href="' + T + ft + '.webp" x="' + (-34 - i * 15 + (i % 2) * 5) + '" y="' + (-36 + (i % 2) * 8) + '" width="30" height="38" preserveAspectRatio="xMidYMax meet"/>'; h += '<line x1="-13" y1="2" x2="-13" y2="-62" stroke="#2a1a10" stroke-width="2.4"/><path d="M-13 -62h19v27h-19z" fill="' + t.col + '" stroke="#fff6da" stroke-width="1.4"/><image class="wk-h" href="' + T + ho + '.webp" x="-26" y="-46" width="70" height="48" preserveAspectRatio="xMidYMax meet"/>'; }
    else if (t.ride) h += '<image class="wk-h" href="' + T + 'kiba.webp" x="-38" y="-51" width="78" height="54" preserveAspectRatio="xMidYMax meet"/>';
    else h += '<svg class="wk-s" x="-33" y="-62" width="66" height="66" viewBox="0 0 256 256"><image href="' + A2 + 'town/sprites/' + t.spr + '.webp" width="1280" height="256"/></svg>';
    h += '</g>'; var y = t.army ? -100 : -98;
    h += '<g class="wk-p">' + (!t.face ? '' : '<foreignObject x="-17" y="' + y + '" width="34" height="38" style="overflow:visible"><div style="width:30px;height:34px;border:2px solid ' + t.col + ';border-radius:8px;overflow:hidden;box-shadow:0 2px 5px #000a;background:#3a2c1c">' + (t.face ? V7Pic.face(t.face, 30, 34) : '') + '</div></foreignObject>') + (t.ic ? '<g transform="translate(17 ' + (y + 5) + ')"><circle r="9" fill="#7a1f12" stroke="#ffe9b0" stroke-width="1.5"/><text y="4" font-size="11" text-anchor="middle" fill="#fff" font-weight="bold">' + t.ic + '</text></g>' : '') + '</g><text class="wk-n" y="17" font-size="12" text-anchor="middle" fill="#fff8e0" font-weight="bold" stroke="#1c1208" stroke-width="3.4" stroke-linejoin="round" paint-order="stroke">' + esc(t.n) + '</text>';
    g.innerHTML = h; if (t.d) { g.setAttribute('class', 'mp-pt'); g.dataset.k = t.d; g.style.cursor = 'pointer'; } else g.style.pointerEvents = 'none'; return g;
  }
  function sig(t) { return [t.army, t.n, t.ic, t.spr, t.ride ? 1 : 0, t.face, t.col, t.cn].join('|'); }
  function loop(now) {
    requestAnimationFrame(loop); if (now - last < 30) return; var dt = Math.min(0.1, (now - last) / 1000), sv = $('mp-svg'), s = G && G.state; last = now; if (!sv || !s || !K() || !V7Map.land || document.hidden) return;
    var w = $('mp-walk'); if (!w) { w = document.createElementNS(NS, 'g'); w.id = 'mp-walk'; sv.appendChild(w); NODE = {}; } var L = tokens(s), seen = {}, u = V7Map.px(), far = u > 1.45, pile = {};
    L.sort(function (a, b) { return a.y - b.y || (a.hero ? 1 : -1); }).forEach(function (t) {
      seen[t.id] = 1; var o = NODE[t.id], g = sig(t); if (!o || o.g !== g) { var e = el(t); if (o) { o.e.replaceWith(e); o.e = e; o.g = g; } else { o = NODE[t.id] = { e: e, g: g, x: t.x, y: t.y, r: (t.ex || t.x) >= t.x }; w.appendChild(e); } o.b = e.querySelector('.wk-b'); o.s = e.querySelector('.wk-s'); o.p = e.querySelector('.wk-p'); o.t = e.querySelector('.wk-n'); o.b2 = null; }
      var q = Math.round(t.x / 14) + ',' + Math.round(t.y / 14), n = pile[q] = (pile[q] || 0) + 1, ox = t.hero ? 0 : n > 1 ? ((n % 2 ? -1 : 1) * Math.ceil((n - 1) / 2) * 30) * u : 0;
      var dx = t.x - o.x, dy = t.y - o.y, d = Math.hypot(dx, dy); if (d > 160) { o.x = t.x; o.y = t.y; d = 0; } else { var m = Math.min(1, dt * (t.hero ? 14 : 3.2)); o.x += dx * m; o.y += dy * m; } var mv = d > 0.6; if (mv) { o.w = now; if (Math.abs(dx) > 0.25) o.r = dx > 0; } mv = now - (o.w || -999) < 140;
      var k = u * (far ? (t.hero || t.army ? 0.72 : 0.5) : t.hero ? 1.12 : 0.92); o.e.setAttribute('transform', 'translate(' + (o.x + ox).toFixed(2) + ' ' + o.y.toFixed(2) + ') scale(' + k.toFixed(3) + ')');
      var ph = now / 1000 + t.id.length * 0.7, bob = mv ? -Math.abs(Math.sin(ph * (t.army || t.ride ? 9 : 8))) * (t.army || t.ride ? 4 : 2) : Math.sin(ph * 2) * 0.6, ro = (t.army || t.ride) && mv ? Math.sin(ph * 9) * 2.5 : 0;
      o.b.setAttribute('transform', 'scale(' + (o.r ? 1 : -1) + ' 1) translate(0 ' + bob.toFixed(2) + ') rotate(' + ro.toFixed(2) + ')'); if (o.s) o.s.setAttribute('viewBox', (mv ? Math.floor(now / 115) % 5 : 0) * 256 + ' 0 256 256'); o.t.style.display = far && !t.hero || u > 0.95 && !t.hero && !t.army ? 'none' : ''; if (o.b2 !== far) { o.b2 = far; if (!t.hero && !t.army && !t.person) o.b.style.display = far ? 'none' : ''; }
    });
    Object.keys(NODE).forEach(function (id) { if (!seen[id]) { NODE[id].e.remove(); delete NODE[id]; } }); ticker(s); fx(s, L, now / 1000, sv);
  }
  function fx(s, L, t, sv) { // 特效層：揚塵、圍城煙火與箭雨、雲影、季節飄落（v7_fx.js）
    if (!window.V7Fx || matchMedia('(prefers-reduced-motion:reduce)').matches) return; var c = $('wk-fx'), w = sv.parentNode, W = sv.clientWidth, H = sv.clientHeight, m = sv.getScreenCTM(), r = sv.getBoundingClientRect(), i; if (!m || !W) return;
    if (!c) { c = document.createElement('canvas'); c.id = 'wk-fx'; c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; w.insertBefore(c, sv.nextSibling); } if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } var x = c.getContext('2d'); x.clearRect(0, 0, W, H);
    function at(a, b) { return [m.a * a + m.e - r.left, m.d * b + m.f - r.top]; } function d(k, a, b, z, n, o) { try { V7Fx.draw(x, k, a, b, z, t, n, o); } catch (e) { window.V7Fx = null; console.error('v7 fx', e); } }
    L.forEach(function (q, j) { var o = NODE[q.id]; if (!o || !(q.army || q.ride) || t * 1000 - (o.w || -999) > 260) return; var p = at(o.x, o.y); d('dust', p[0] - (o.r ? 26 : -26), p[1], q.army ? 1.3 : 0.9, j + 3, { dir: o.r ? 1 : -1 }); });
    V7Roads.arms(s).forEach(function (a, j) { if (a.d < a.n || K().by[a.b].land !== V7Map.land) return; var q = K().by[a.b], p = at(q.x, q.y); d('smoke', p[0] - 10, p[1] - 14, 1.1, j + 11, { dir: 1 }); d('smoke', p[0] + 20, p[1] - 8, 0.8, j + 17, { dir: 1 }); d('fire', p[0] + 16, p[1] - 4, 0.8, j + 23); d('arrows', p[0], p[1] - 6, 1, j + 29, { dir: 1 }); });
    for (i = 0; i < 2; i++) { var cx = (t * (7 + i * 4) + i * W * 0.6) % (W + 700) - 350; d('clouds', cx, H * (0.3 + i * 0.4), 1.2, i + 41); } var se = { 3: 'petals', 4: 'petals', 10: 'leaves', 11: 'leaves', 12: 'snow', 1: 'snow', 2: 'snow' }[s.month]; if (se) for (i = 0; i < 6; i++) d(se, W * ((i % 3) + 0.5) / 3, H * (i < 3 ? 0.3 : 0.75), 1.6, i + 51); d('birds', (t * 22) % (W + 400) - 200, H * 0.2, 1, 61);
  }
  function ticker(s) { // 左下角：最近誰辦成了什麼
    var b = $('mp-info'), w = b && b.parentNode, e = $('wk-tick'), L = st(s).log.slice(0, 3), k = L.join('|'); if (!w) return; if (!e || !w.contains(e)) { if (e) e.remove(); e = document.createElement('div'); e.id = 'wk-tick'; e.style.cssText = 'position:absolute;left:10px;bottom:10px;z-index:1;max-width:min(520px,70%);pointer-events:none;color:#fff4dc;font-size:14px;line-height:1.55;text-shadow:0 1px 3px #000,0 0 6px #000'; w.appendChild(e); }
    var hid = !!b.innerHTML; if (e._h !== hid) { e._h = hid; e.style.display = hid ? 'none' : ''; } if (e._k !== k) { e._k = k; e.innerHTML = L.map(function (t, i) { return '<div style="opacity:' + (1 - i * 0.28) + ';background:linear-gradient(90deg,#1a110ab0,#0000);padding:1px 10px;margin-top:2px;border-left:3px solid #d9b45a">' + esc(t) + '</div>'; }).join(''); }
  }

  function init(game, render) {
    G = game; R = render; var P = Object.getPrototypeOf(game), adv = P.advanceDays, am = P._advanceMonth;
    P.advanceDays = function (n) { n = Math.round(n || 0); while (n > 0 && !this.state.ending) { adv.call(this, 1); n--; try { tick(this.state); if (window.V7Gun) V7Gun.tick(this.state); if (window.V7Hito) V7Hito.tick(this.state); if (window.V7Intel) V7Intel.tick(this.state); } catch (e) { console.error('v7 walk', e); } } };
    P._advanceMonth = function () { var r = am.apply(this, arguments); try { month(this.state); if (window.V7Rissin) V7Rissin.month(this.state); if (window.V7Jinya) V7Jinya.month(this.state); if (window.V7Tomo) V7Tomo.month(this.state); if (window.V7Yoi) V7Yoi.month(this.state); } catch (e) { console.error(e); } return r; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { if (G.state && K()) { fill(G.state); setTimeout(dares, 400); if (window.V7Jinya) V7Jinya.settle(G.state); if (window.V7Rissin) V7Rissin.check(G.state); if (window.V7Tomo) V7Tomo.meet(G.state); } } catch (e) { console.error(e); } }; requestAnimationFrame(loop);
  }
  window.V7Walk = { init: init, def: def, info: info, act: act, bind: function (box, id) { box.querySelectorAll('[data-np]').forEach(function (b) { b.onclick = function () { act(id, b.dataset.np); }; }); }, get busy() { return busy; }, _dbg: { spawn: spawn, tick: tick, finish: finish, KIND: KIND, st: st, pos: pos, tokens: tokens } };
})();
