/* v7.41 天下行路：大地圖上的軍隊、路上遭遇、跨國行商。規則與文字皆自寫。
 * 好玩的核心：天下自己會動。各家的軍隊真的在街道上行軍、圍城，你看得見、來得及反應，也能選邊；
 *   趕路時一天一天過，路上會撞見人與事，每次都是「花時間、花錢、還是冒險」的取捨；
 *   各國物產價格不同，跑商要盤算路程、載貨量與行情。
 * 狀態：flags.arm=[{id,f 攻方,a 出發國,b 目標國,d 已走天數,n 路程天數,c 主將id,siege 已圍天數,help 助攻(+)/助守(-),hold 主角正在打}]
 *       flags.cargo={國id:{n 數量,p 成本}}；flags.roadSeen 最近遇過的事。 */
(function () {
  'use strict';
  var G, R, SIEGE = 12, box = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function K() { return V7Kuni.K; }
  function here(s) { var k = s.flags.kuni; return k == null || !K().by[k] ? 0 : k; }
  function kn(k) { return K().by[k].n + (K().by[k].land === 'cn' ? '' : '國'); }
  function fn(f) { return f === -1 ? '你' : (K().fac[f] || {}).n || '無主'; }
  function ab(s, k) { return (s.abil && s.abil[k]) || 40; }
  function sk(s, k) { return ((s.skills && s.skills[k]) || 0) / 20; } // 熟練 0~100 → 等級 0~5
  function up(s, k, n) { if (s.abil && s.abil[k] != null) s.abil[k] = clamp(s.abil[k] + n, 0, 100); }
  function fame(s, n) { s.stats.名望 = clamp(s.stats.名望 + n, 0, 100); }
  function pay(s, n) { s.gold = Math.max(0, s.gold + n); }
  function rank(s) { return (s.career && s.career.rankLevel) || 0; }
  function legDays(a, b) { var r = K().roads.find(function (r) { return (r[0] === a && r[1] === b) || (r[0] === b && r[1] === a); }); return r ? Math.max(1, Math.round((r[3] * 4 + 2) * V7Rep.roadF(a, b))) : 10; }
  function arms(s) { return s.flags.arm || (s.flags.arm = []); }
  function lands(s, f) { return K().kuni.filter(function (q) { return V7Kuni.owner(s, q.i) === f; }).length; }
  function news(s, t) { var d = s.flags.dipl; if (d && d.log) { d.log.unshift(s.year + '年' + s.month + '月　' + t); if (d.log.length > 12) d.log.length = 12; } }
  function toast(t) { if (window.V7Hyojo && V7Hyojo.toast) V7Hyojo.toast(t); }

  /* ================= 軍隊 ================= */
  function raise(s, f, a, b) { // f 從 a 國出兵打 b 國
    var L = arms(s); if (L.length >= 5 || L.some(function (x) { return x.b === b || (x.a === b && x.b === a); })) return null;
    var g = V7Kuni.garrison(s, a, 6).filter(function (c) { return V7Kuni.affil(c) === f && !L.some(function (x) { return x.c === c.id; }); })[0], o = V7Kuni.owner(s, b), me = V7Kuni.myFac(s); if (window.V7Takumi && V7Takumi.pax(s, f, o)) return null; // 茶席上約好的和睦
    var x = { id: absD(s) + '_' + b, f: f, a: a, b: b, d: 0, n: legDays(a, b), c: g ? g.id : null, siege: 0, help: 0 }; L.push(x);
    if (me != null && o === me || o === -1) { G._pushLog('【軍情】' + fn(f) + (g ? '以' + g.name + '為將，' : '') + '從' + kn(a) + '出兵，' + x.n + ' 日內將兵臨' + K().by[b].castle + '！'); toast('敵襲！' + fn(f) + '正往' + kn(b) + '進軍'); }
    else if (me != null && f === me) G._pushLog('【軍情】主家出兵攻打' + fn(o) + '的' + kn(b) + '，' + x.n + ' 日後抵達。');
    return x;
  }
  function absD(s) { return (s.year * 12 + s.month) * 30 + (s.flags.travelDays || 0); }
  function odds(s, x) { // 攻方勝算
    var o = V7Kuni.owner(s, x.b), p;
    if (o === -1) p = 0.5 + (700 + lands(s, x.f) * 60 - V7Naisei.power(s, x.b)) / 900; // 領地內政的兵力、城防、治安在這裡見真章
    else p = 0.5 + clamp((lands(s, x.f) - lands(s, o)) * 0.025, -0.15, 0.15);
    return clamp(p + (x.help || 0) - (window.V7Host ? V7Host.guard(s, x.b) : 0) - (window.V7Walk ? V7Walk.def(s, x.b) : 0), 0.08, 0.92);
  }
  function drop(s, x) { s.flags.arm = arms(s).filter(function (y) { return y !== x && y.id !== x.id; }); }
  function fall(s, x) { // 城破
    var o = V7Kuni.owner(s, x.b), left = lands(s, o), me = V7Kuni.myFac(s);
    var hist = K().scen === 'sengoku' || V7Era.on(s), last = left <= 1, cap = me != null && o === me && V7Kuni.capital(s, o) === x.b;
    if (V7Era.on(s) && o !== -1 && o !== me && x.f !== me && !x.help && (V7Chron.guard(s, x.b) || Math.random() < 0.75)) return hold(s, x);
    if (cap && !x.lost || last && (!hist && o !== -1 || o === -1 && !x.lost || s.year < (s.flags.y0 || 1560) + 3 && o !== -1 || o === me && o !== -1)) return hold(s, x, '死守成功');
    if (o === -1) { delete s.flags.conq[x.b]; if (s.flags.dom) delete s.flags.dom[x.b]; fame(s, -3); if (s.flags.seat === x.b) delete s.flags.seat; }
    s.flags.facOv = s.flags.facOv || {}; s.flags.facOv[x.b] = x.f; drop(s, x);
    var t = fn(x.f) + ' 攻下 ' + fn(o) + ' 的 ' + kn(x.b) + '（' + K().by[x.b].castle + '）' + (last && o !== -1 ? '，' + fn(o) + ' 滅亡' : ''); news(s, t);
    if (o === -1 || o === me) { G._pushLog('【軍情】' + t + '。'); toast(kn(x.b) + '失守了…'); }
  }
  function hold(s, x, why) { var o = V7Kuni.owner(s, x.b); drop(s, x); if (o === -1) { var dm = V7Naisei.dom(s, x.b); dm.t = Math.max(100, Math.round(dm.t * 0.8)); fame(s, 2); } var t = fn(o) + ' 在 ' + kn(x.b) + ' 擊退 ' + fn(x.f) + (why ? '（' + why + '）' : ''); news(s, t); if (o === -1 || o === V7Kuni.myFac(s)) G._pushLog('【軍情】' + t + '。'); }
  function tick(s) { // 過一天
    arms(s).slice().forEach(function (x) {
      if (x.hold && !s.flags.camp && !serving) delete x.hold; if (x.hold || s.flags.camp && s.flags.camp.k === x.b) return; var o = V7Kuni.owner(s, x.b); if (o === x.f || V7Kuni.owner(s, x.a) !== x.f && !x.siege) { drop(s, x); return; } // 目標已是自己的，或出發地失守就撤兵
      if (x.d < x.n) { x.d++; if (x.d >= x.n && (o === -1 || o === V7Kuni.myFac(s))) { G._pushLog('【軍情】' + fn(x.f) + '圍住了' + K().by[x.b].castle + '，' + SIEGE + ' 日內見分曉。'); } return; }
      if (++x.siege >= SIEGE) { if (Math.random() < odds(s, x)) fall(s, x); else hold(s, x); }
    });
  }
  function truce(s, f) { return ((s.flags.truce || {})[f] || 0) > s.year * 12 + s.month; }
  function war(s) { // 每月：誰對誰出兵（取代 v7.28 的瞬間易主）
    var n = (Math.random() < 0.5 ? 1 : 0) + (Math.random() < 0.2 ? 1 : 0), me = V7Kuni.myFac(s), dip = s.flags.dipl || { rel: {}, ally: {}, infamy: 0 }, P = [];
    K().roads.forEach(function (r) {
      [[r[0], r[1]], [r[1], r[0]]].forEach(function (p) {
        var a = K().by[p[0]], b = K().by[p[1]]; if (!a || !b || a.land !== b.land) return; var f = V7Kuni.owner(s, a.i), o = V7Kuni.owner(s, b.i); if (f === o || f < 0) return;
        if (f === me && o === -1 || (o === -1 || o === me) && (dip.ally[f] || truce(s, f))) return; var w = 1;
        if (o === -1) w = clamp(0.35 - (dip.rel[f] || 0) / 80 + dip.infamy / 60, 0, 1.4); else if (o === me || f === me) w = 0.45; if (o === me && V7Kuni.capital(s, o) === b.i) w = 0.12;
        P.push([w * V7Rep.warW(s, f, o) * Math.sqrt(lands(s, f) + 1), f, a.i, b.i]);
      });
    });
    while (n-- > 0 && P.length) { var sum = P.reduce(function (t, x) { return t + x[0]; }, 0), t = Math.random() * sum, i = 0; while (i < P.length - 1 && (t -= P[i][0]) > 0) i++; raise(s, P[i][1], P[i][2], P[i][3]); }
  }
  function revolt(s) { // 盛極必亂：領國太多的大勢力，舊主遺臣會起兵復國
    var me = V7Kuni.myFac(s), c = {}; K().kuni.forEach(function (q) { var o = V7Kuni.owner(s, q.i); if (o >= 0 && o !== me) (c[o] = c[o] || []).push(q); });
    Object.keys(c).forEach(function (f) { var n = c[f].length; if (n < 8 || Math.random() > (n - 6) * 0.012) return; var L = c[f].filter(function (q) { return q.f !== +f && V7Kuni.capital(s, +f) !== q.i; }), q = L[rnd(L.length)]; if (!q || q.f === me || V7Era.on(s) && (V7Chron.guard(s, q.i) || !lands(s, q.f) || Math.random() < 0.7)) return; s.flags.facOv[q.i] = q.f; news(s, fn(q.f) + ' 舊臣在 ' + kn(q.i) + ' 起兵，脫離 ' + fn(+f)); });
  }
  function pos(x) { var a = K().by[x.a], b = K().by[x.b], t = Math.min(0.72, x.d / x.n * 0.72); if (window.V7Map && V7Map.along && a.land === b.land) return V7Map.along(x.a, x.b, t); return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]; }

  /* 參戰：領軍打一場真的合戰，或以個人身分助陣 */
  function roles(s, x) {
    var me = V7Kuni.myFac(s), o = V7Kuni.owner(s, x.b), L = [], lv = V7Axis.cmdRank(s), at = here(s) === x.b || here(s) === x.a, on = x.d >= x.n;
    var mineDef = o === -1 || me != null && o === me, mineAtk = me != null && x.f === me;
    if (mineDef && lv >= 3) L.push(['def', '入城領軍，守住' + K().by[x.b].castle, here(s) === x.b, '要先趕到' + kn(x.b)]);
    if (mineDef && lv >= 3 && !on) L.push(['cut', '率軍出境，半路迎擊', at, '要先趕到' + kn(x.a) + '或' + kn(x.b)]);
    if (mineAtk && lv >= 4 && o !== -1) L.push(['atk', '以先鋒身分領軍攻城', on && at, on ? '要先趕到' + kn(x.a) + '或' + kn(x.b) : '軍隊還在路上，圍城後才能攻打']);
    if (!mineAtk && !(o === -1 && !me)) L.push(['hd', (mineDef ? '親自' : '陣借：') + '上城頭助守（5 日）', on && here(s) === x.b, on ? '要先趕到' + kn(x.b) : '敵軍未到']);
    if (!mineAtk && on && lv >= 1 && o != null) L.push(['sup', '護送兵糧入城解圍（籌糧 80 貫）', at && s.gold >= 80, s.gold < 80 ? '錢不夠籌糧' : '要先趕到' + kn(x.a) + '或' + kn(x.b)]);
    if (!mineDef) L.push(['ha', (mineAtk ? '從軍' : '陣借：投' + fn(x.f) + '陣中') + '助攻（5 日）', on && at, on ? '要先趕到戰場附近' : '軍隊還在路上，圍城後才能參陣']);
    return L;
  }
  var serving = 0;
  async function joinWar(id, k) {
    var s = G.state, x = arms(s).find(function (y) { return y.id === id; }); if (!x) return;
    if (k === 'def' || k === 'atk' || k === 'cut') { arms(s).forEach(function (y) { delete y.hold; }); x.hold = 1; V7Campaign.open(x.b, k === 'cut' ? 'def' : k, k === 'atk' ? null : x.f, x.id, k === 'cut'); return; }
    if (k === 'sup') {
      if (serving || s.gold < 80) return; serving = 1; x.hold = 1; s.gold -= 80; var o0 = V7Kuni.owner(s, x.b), z = null; try { z = await V7Campaign.supply(x.b, o0, x.f); } finally { serving = 0; delete x.hold; } s = G.state; var y0 = arms(s).find(function (y) { return y.id === id; }); if (!z || !y0) { R(); return; }
      var m0 = V7Kuni.myFac(s), tx; if (z.won) { hold(s, y0, V7Hero.name() + (z.sup ? '運糧入城' : '擊退圍軍')); fame(s, 3); if (o0 === m0 && rank(s) >= 1) V7Hyojo.addMerit(s, 60, '運糧解' + kn(y0.b) + '之圍'); else if (o0 >= 0 && o0 !== m0) pay(s, 150); var l0 = o0 >= 0 ? V7Kuni.lordOf(o0) : null; if (l0 && s.affinity) s.affinity[l0] = clamp((s.affinity[l0] || 0) + 10, 0, 100); tx = '兵糧送到，' + K().by[y0.b].castle + '解圍！名望 +3' + (o0 === m0 ? '' : '、謝禮 150 貫'); } else { y0.help = clamp((y0.help || 0) + 0.12, -0.5, 0.5); tx = '荷馱隊沒能進城，守軍更危急了'; }
      G._pushLog('【運糧】' + kn(y0.b) + '：' + tx + '。'); G.advanceDays(4); toast(tx); R(); return;
    }
    var f = k === 'ha' ? x.f : V7Kuni.owner(s, x.b), me = V7Kuni.myFac(s), foe0 = k === 'ha' ? V7Kuni.owner(s, x.b) : x.f; x.hold = 1; if (serving) return; serving = 1; var r = null; try { r = await V7Campaign.serve(x.b, k === 'ha' ? 'atk' : 'def', f, foe0); } finally { serving = 0; delete x.hold; } s = G.state; if (!r || arms(s).indexOf(x) < 0 && !arms(s).some(function (y) { return y.id === x.id; })) { R(); return; } x = arms(s).find(function (y) { return y.id === id; }); var lord = f >= 0 ? V7Kuni.lordOf(f) : null, nm = fn(f), good = r.won || r.alive && r.kill > 250, t;
    x.help = clamp((x.help || 0) + (k === 'ha' ? 1 : -1) * (r.won ? 0.4 : good ? 0.1 : -0.08), -0.5, 0.5);
    if (good) { up(s, '武力', 1); fame(s, 2); if (f !== me && f !== -1) { var g = 60 + rnd(60); pay(s, g); t = (r.won ? '打了勝仗，' : '') + '你的備隊殺敵 ' + r.kill + '！' + nm + '賞 ' + g + ' 貫，名望 +2'; } else { t = (r.won ? '打了勝仗，' : '') + '你的備隊殺敵 ' + r.kill + '！名望 +2'; if (rank(s) >= 1) { V7Hyojo.addMerit(s, r.won ? 45 : 18, '參陣' + kn(x.b) + '立功'); t += '、功勳 +' + (r.won ? 45 : 18); } } if (lord && s.affinity) { s.affinity[lord] = clamp((s.affinity[lord] || 0) + 5, 0, 100); t += '，家主好感 +5'; } }
    else { t = '混戰中負傷退下，沒撈到什麼功勞。武名 −1'; s.stats.武藝 = Math.max(0, s.stats.武藝 - 1); }
    var foe = k === 'ha' ? V7Kuni.owner(s, x.b) : x.f; if (foe >= 0 && foe !== me && s.flags.dipl) s.flags.dipl.rel[foe] = clamp((s.flags.dipl.rel[foe] || 0) - 4, -100, 100);
    G._pushLog('【參陣】' + kn(x.b) + '：' + t + '。'); G.advanceDays(5); toast(t); R();
  }
  function onSiege(e) {
    var d = e.detail || {}, s = G && G.state; if (!s) return; arms(s).slice().forEach(function (x) {
      if (!x.hold) return; delete x.hold; if (d.kuni !== x.b) return;
      if (d.role === 'def') { if (d.won) { hold(s, x, V7Hero.name() + '領軍'); if (rank(s) >= 1) V7Hyojo.addMerit(s, 60, '守住' + kn(x.b)); toast('守住了' + K().by[x.b].castle + '！'); } else { x.lost = 1; if (V7Kuni.owner(s, x.b) === -1 || Math.random() < 0.8) fall(s, x); else hold(s, x, '援軍趕到'); } }
      else if (d.won) drop(s, x); else x.help = clamp((x.help || 0) - 0.15, -0.5, 0.5);
    }); setTimeout(R, 60);
  }
  function armInfo(s, id) { // 給大地圖的資訊欄
    var x = arms(s).find(function (y) { return y.id === id; }); if (!x) return ''; var c = x.c && G.getCharacterById(x.c), o = V7Kuni.owner(s, x.b), p = Math.round(odds(s, x) * 100);
    var h = '<b style="color:' + (K().fac[x.f] || {}).c + '">' + esc(fn(x.f)) + '軍</b>' + (c ? '　主將 ' + esc(c.name) : '') + '<br>' + (x.d < x.n ? '從' + kn(x.a) + '開往' + esc(fn(o)) + (o === -1 ? '的領地' : '的') + kn(x.b) + '，還有 ' + (x.n - x.d) + ' 日抵達' : '正在圍攻' + esc(K().by[x.b].castle) + '，' + (SIEGE - x.siege) + ' 日內分出勝負') + '。攻方勝算約 ' + p + '%' + (x.help ? '（你的助陣 ' + (x.help > 0 ? '+' : '') + Math.round(x.help * 100) + '）' : '') + '<br>';
    roles(s, x).forEach(function (r) { h += '<button class="btn-primary" data-war="' + esc(x.id) + '|' + r[0] + '"' + (r[2] ? '' : ' disabled title="' + esc(r[3]) + '"') + ' style="margin:4px 6px 0 0">' + esc(r[1]) + '</button>' + (r[2] ? '' : '<small style="color:#777;margin-right:8px">' + esc(r[3]) + '</small>'); });
    return h;
  }

  /* ================= 行商 ================= */
  function hash(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973; return h; }
  /* 物產編號：國號＝第一項特產，國號＋1000＝第二項 */
  function gk(g) { return +g % 1000; }
  function goods(g) { var L = String(K().by[gk(g)].sp).split('、'); return (+g >= 2000 ? '上等' : '') + (L[Math.floor(+g / 1000) % 2] || L[0]); } // ＋2000＝工坊做的上等貨
  function cap(s) { return 10 + Math.floor(s.stats.商才 / 5) + Math.floor(sk(s, '算術') * 4); }
  function load(s) { var c = s.flags.cargo || {}, n = 0; Object.keys(c).forEach(function (k) { n += c[k].n; }); return n; }
  function base(k) { if (+k >= 2000) return Math.round(base(+k - 2000) * 2.7); return (+k >= 1000 ? 14 : 8) + hash('g' + k) % 9; }
  function buyP(s, k) { return Math.max(4, Math.round(base(k) * (0.85 + hash('b' + k + ':' + (s.year * 12 + s.month)) % 31 / 100) * (1 - Math.min(0.15, ab(s, '外交') / 700)))); }
  function sellP(s, k, at) { // 走得越遠越值錢；每月各國的喜好不同；同一處賣多了會跌
    if (gk(k) === at) return Math.round(base(k) * 0.7); var d = V7Map.days(gk(k), at) || 10, w = 0.75 + hash('s' + k + '>' + at + ':' + (s.year * 12 + s.month)) % 61 / 100, sold = (s.flags.sold || {})[at + ':' + k + ':' + (s.year * 12 + s.month)] || 0;
    return Math.max(2, Math.round(base(k) * (1 + Math.min(1.3, d / 32)) * w * (1 - Math.min(0.5, sold / 60)) * (window.V7Mise ? V7Mise.price(s, +k, at) : 1)));
  }
  function market(s) {
    var k = here(s), c = s.flags.cargo || {}, room = cap(s) - load(s), h = '<div style="margin-top:8px;padding:8px;border:1px solid #c9b88a;border-radius:8px;background:#fffaf0"><b>' + kn(k) + '市集</b>　載貨 ' + load(s) + '／' + cap(s) + ' 擔';
    [k, k + 1000].forEach(function (g) { var p = buyP(s, g), n = Math.min(room, Math.floor(s.gold / p)); h += '<br>物產「' + esc(goods(g)) + '」每擔 ' + p + ' 貫　<button data-buy="' + g + ':5"' + (n >= 5 ? '' : ' disabled') + '>買 5 擔</button> <button data-buy="' + g + ':' + n + '"' + (n > 0 ? '' : ' disabled') + '>買滿（' + n + ' 擔 ' + n * p + ' 貫）</button>'; });
    Object.keys(c).forEach(function (g) { var q = sellP(s, +g, k), up1 = q - c[g].p; h += '<br>車上的「' + esc(goods(+g)) + '」' + c[g].n + ' 擔（成本 ' + Math.round(c[g].p) + '），這裡收 <b>' + q + '</b> 貫 <span style="color:' + (up1 >= 0 ? '#0f7a5a' : '#c0392b') + '">' + (up1 >= 0 ? '賺 ' : '賠 ') + Math.abs(Math.round(up1)) + '</span>　<button data-sell="' + g + '">全賣（' + q * c[g].n + ' 貫）</button>'; });
    h += routeHtml(s, k); return h + '<br><small style="color:#777">越遠的地方越稀罕，但各國每月想要的東西不同；商才與算術提高載貨量。</small></div>';
  }
  /* 販路：同一條線賺過三次就能談下固定買賣，每月自動進帳；兩端開戰或太久沒走動就會中斷 */
  function routeMax(s) { return 1 + Math.floor(s.stats.商才 / 25) + (sk(s, '算術') >= 2 ? 1 : 0); }
  function routeInc(s, r) { return Math.round(base(r.g) * (3 + Math.min(8, (V7Map.days(gk(r.g), r.to) || 10) / 5)) * (0.7 + s.stats.商才 / 200) * r.lv); }
  function routeCost(r) { return 120 * r.lv; }
  function routeHtml(s, k) {
    var L = s.flags.routes || [], P = s.flags.rtry || {}, h = '<div style="margin-top:8px;border-top:1px dashed #c9b88a;padding-top:6px"><b>販路</b>　' + L.length + '／' + routeMax(s) + ' 條，每月共 ' + L.reduce(function (t, r) { return t + (r.off ? 0 : routeInc(s, r)); }, 0) + ' 貫'; L.forEach(function (r, i) { h += '<br>「' + esc(goods(r.g)) + '」' + kn(gk(r.g)) + ' → ' + kn(r.to) + '　' + r.lv + ' 級' + (r.off ? '　<span style="color:#c0392b">戰亂中斷</span>' : '　每月 ' + routeInc(s, r) + ' 貫') + (k === r.to || k === gk(r.g) ? '　<button data-sell="up:' + i + '"' + (r.lv < 3 && s.gold >= routeCost({ lv: r.lv + 1 }) ? '' : ' disabled') + '>' + (r.lv < 3 ? '擴大（' + routeCost({ lv: r.lv + 1 }) + ' 貫）' : '已最大') + '</button>' : ''); });
    Object.keys(P).forEach(function (x) { var a = x.split('>'); if (+a[1] !== k || L.some(function (r) { return r.g === +a[0] && r.to === k; })) return; h += '<br>「' + esc(goods(+a[0])) + '」已在這裡賣出好價 ' + P[x] + '／3 次' + (P[x] >= 3 ? '　<button data-sell="open:' + a[0] + '"' + (L.length < routeMax(s) && s.gold >= 120 ? '' : ' disabled') + '>開拓販路（120 貫）</button>' : ''); }); return h + '</div>';
  }
  function routeMonth(s) {
    var L = s.flags.routes || [], t = 0, me = V7Kuni.myFac(s); L.forEach(function (r) { var war = arms(s).some(function (x) { return x.b === gk(r.g) || x.b === r.to; }); if (war && !r.off) G._pushLog('【販路】' + kn(gk(r.g)) + '到' + kn(r.to) + '的商路被戰火截斷。'); r.off = war ? 1 : 0; if (!r.off) t += routeInc(s, r); }); void me; if (t) { s.gold += t; G._pushLog('【販路】各地商路送來 ' + t + ' 貫。'); }
  }
  function trade(s, kind, v) {
    var k = here(s), c = s.flags.cargo || (s.flags.cargo = {});
    var va = String(v).split(':'); if (va[0] === 'open') { var g0 = +va[1]; if (s.gold < 120) return; s.gold -= 120; (s.flags.routes = s.flags.routes || []).push({ g: g0, to: k, lv: 1 }); G._pushLog('【販路】開通「' + goods(g0) + '」' + kn(gk(g0)) + '到' + kn(k) + '的商路。'); toast('販路開通！每月自動進帳'); return R(); } if (va[0] === 'up') { var r0 = s.flags.routes[+va[1]], c0 = routeCost({ lv: r0.lv + 1 }); if (s.gold < c0 || r0.lv >= 3) return; s.gold -= c0; r0.lv++; return R(); }
    if (kind === 'buy') { if (va.length > 1) { k = +va[0]; v = va[1]; } var p = buyP(s, k), n = Math.min(+v, cap(s) - load(s), Math.floor(s.gold / p)); if (n <= 0) return; s.gold -= n * p; var o = c[k] || { n: 0, p: 0 }; c[k] = { n: o.n + n, p: (o.n * o.p + n * p) / (o.n + n) }; }
    else { var g = c[v]; if (!g) return; var q = sellP(s, +v, k), tot = Math.round(q * g.n * (1 + (window.V7Rissin ? V7Rissin.fx(s).sell : 0))), m = s.year * 12 + s.month, key = k + ':' + v + ':' + m; s.gold += tot; var old = s.flags.sold || {}, keep = {}; Object.keys(old).forEach(function (x) { if (+x.split(':')[2] === m) keep[x] = old[x]; }); keep[key] = (keep[key] || 0) + g.n; s.flags.sold = keep; if (tot > g.n * g.p) { if (window.V7Rissin) V7Rissin.note(s, 'trade', Math.round(tot - g.n * g.p)); if (g.n >= 5 && +v < 2000) { var ky = v + '>' + k; (s.flags.rtry = s.flags.rtry || {})[ky] = Math.min(3, (s.flags.rtry[ky] || 0) + 1); } s.stats.商才 = clamp(s.stats.商才 + (Math.random() < 0.6 ? 1 : 0), 0, 100); } G._pushLog('在' + kn(k) + '賣出「' + goods(+v) + '」' + g.n + ' 擔，得 ' + tot + ' 貫（' + (tot >= g.n * g.p ? '賺 ' : '賠 ') + Math.abs(Math.round(tot - g.n * g.p)) + '）。'); delete c[v]; }
    R();
  }

  /* ================= 路上遭遇 ================= */
  function ask(o) { // {t 標題,d 內文,img,o:[[字,值,停用]]} → Promise(值)
    return new Promise(function (res) {
      if (V7Term.on()) o = Object.assign({}, o, { img: V7Term.img(o.img), bg: V7Term.img(o.bg) }); if (box) box.remove(); box = document.createElement('div'); box.id = 'rd-ov'; box.style.cssText = 'position:fixed;inset:0;z-index:8700;background:#0009;display:flex;align-items:center;justify-content:center;font-family:"Microsoft JhengHei",sans-serif';
      box.innerHTML = '<div style="width:min(94vw,640px);max-height:92vh;overflow:auto;background:#161018 ' + (o.bg ? 'url(' + o.bg + ') center/cover' : '') + ';border:2px solid #d9b45a;border-radius:12px;color:#ffe9b0"><div style="background:linear-gradient(#0004,#000d 55%);padding:16px 18px"><div style="display:flex;gap:14px;align-items:flex-end;min-height:150px">' + (o.img ? '<img src="' + o.img + '" alt="" style="height:170px;max-width:36%;object-fit:cover;object-position:top;border-radius:8px">' : '') + '<div style="flex:1"><div style="font-size:19px;font-weight:700;color:#ffd97a">' + esc(o.t) + '</div><div style="font-size:16px;line-height:1.7;margin-top:6px">' + esc(o.d) + '</div></div></div>' + o.o.map(function (b, i) { return '<button class="ax-b" data-i="' + i + '"' + (b[2] ? ' disabled' : '') + '>' + esc(b[0]) + '</button>'; }).join('') + '</div></div>';
      V7Term.fix(box); document.body.appendChild(box); box.querySelectorAll('[data-i]').forEach(function (b) { b.onclick = function () { box.remove(); box = null; res(o.o[+b.dataset.i][1]); }; });
    });
  }
  function tell(t, d, img, bg) { return ask({ t: t, d: d, img: img, bg: bg, o: [['知道了', 1]] }); }
  function duel(id) { return new Promise(function (res) { V7Grid2.startDuel(G, R, { bId: id, done: function (w, f) { setTimeout(function () { res(w ? 'win' : f ? 'flee' : 'lose'); }, 30); } }); }); }
  function pc(p) { return '（把握 ' + Math.round(p * 100) + '%）'; }
  function someone(s, k, t) { // 附近國裡的一位真人物
    var cnL = K().by[k].land === 'cn', me = V7Hero.cid(), L = G.data.characters.filter(function (c) { return (c.world === '三國') === cnL && c.id !== me && !V7Kuni.taken(s, c.id) && (!t || t(c)); }), near = L.filter(function (c) { return V7Kuni.kuniOf(c) === k; }); L = near.length ? near : L; return L[rnd(L.length)];
  }
  function face(c) { return c && window.V7Axis.face ? V7Axis.face(c.id) : null; }
  var CH = '../assets/art2/hero/';
  /* 每件事：w 權重、ok 條件、run(s,情境) 回傳多花的天數 */
  var EV = {
    bandit: { w: 3, run: async function (s, c) {
      var n = 3 + rnd(5), toll = Math.min(s.gold, 30 + rnd(50)), pt = clamp(ab(s, '魅力') / 160 + ab(s, '外交') / 300, 0.1, 0.8), mt = s.flags.meirei, gd = mt && mt.k === 'ship' && mt.gd || 0; // 押貨時雇的護衛：槍手嚇得退，浪人擋得住五人以下的小股
      if (gd === 2 || gd === 1 && n <= 5) { await tell('山道上的盜賊', gd === 2 ? n + ' 個漢子從林子裡探出頭，看見一整排槍尖，又縮了回去。車隊照走不誤。' : n + ' 個漢子堵住去路。四名浪人一言不發地拔了刀，對方罵了幾句，自己散了。', CH + 'm_pirate_sengoku.webp'); return 0; }
      var v = await ask({ t: '山道上的盜賊', d: n + ' 個漢子堵住去路，領頭的拍著刀鞘：「留下 ' + toll + ' 貫，人可以走。」', img: CH + 'm_pirate_sengoku.webp', o: [['拔刀硬闖（個人戰，打輸會被搶光）', 'f'], ['給錢了事（−' + toll + ' 貫）', 'p'], ['勸他們散了' + pc(pt), 't'], ['掉頭繞遠路（+2 日）', 'r']] });
      if (v === 'p') { pay(s, -toll); return 0; } if (v === 'r') return 2;
      if (v === 'f') {
        var w = await new Promise(function (res) { V7Grid2.brawl(G, R, { n: Math.min(3, n - 1), lv: 2 + rnd(3), name: '盜賊', title: '山道遇賊', done: function (x, fl) { setTimeout(function () { res(x ? 1 : fl ? 2 : 0); }, 30); } }); }); s = G.state;
        if (w === 1) { var g = 40 + rnd(50); pay(s, g); fame(s, 2); up(s, '武力', 1); await tell('賊人四散', '你從賊窩搜出 ' + g + ' 貫。沿途村子都聽說了這件事。名望 +2、武力 +1。'); return 0; }
        if (w === 2) return 1; var lost = s.gold; pay(s, -lost); if (s.flags.cargo) s.flags.cargo = null; await tell('寡不敵眾', '身上的 ' + lost + ' 貫和貨物全被搶走，養傷 2 日。（存在自宅金庫的錢沒事）'); return 2;
      }
      if (Math.random() < pt) { fame(s, 1); up(s, '魅力', 1); await tell('放下刀子', '你說起附近正在招人開墾，幾個人面面相覷，最後把路讓開。魅力 +1、名望 +1。'); return 0; } pay(s, -toll); await tell('話不投機', '他們笑完照樣搜走了 ' + toll + ' 貫。'); return 0;
    } },
    rival: { w: 2, ok: function (s, c) { return !!(c.who = someone(s, c.k, function (x) { return (x.武力 || 0) >= 70; })); }, run: async function (s, c) {
      var p = c.who, v = await ask({ t: '路口的武者', d: '「看你的步法，練過。」' + p.name + '（武力 ' + p.武力 + '）攔在路中央，手已經搭上刀柄。「比一場如何？」', img: face(p), o: [['接受單挑', 'y'], ['請教招式，陪他喝一杯（1 日、−20 貫）', 'd', s.gold < 20], ['婉拒，趕路要緊', 'n']] });
      s.affinity = s.affinity || {};
      if (v === 'y') { var r = await duel(p.id); s = G.state; if (r === 'win') { fame(s, 4); s.affinity[p.id] = clamp((s.affinity[p.id] || 0) + 8, 0, 100); s.stats.武藝 = clamp(s.stats.武藝 + 2, 0, 100); await tell('勝負已分', p.name + '收刀行禮：「記住你了。」名望 +4、武名 +2、好感 +8。', face(p)); } else if (r === 'lose') { s.affinity[p.id] = clamp((s.affinity[p.id] || 0) + 4, 0, 100); s.stats.武藝 = clamp(s.stats.武藝 + 1, 0, 100); await tell('技不如人', p.name + '把你拉起來，指點了兩句。武名 +1、好感 +4，養傷 2 日。', face(p)); return 2; } return 0; }
      if (v === 'd') { pay(s, -20); s.affinity[p.id] = clamp((s.affinity[p.id] || 0) + 6, 0, 100); if (Math.random() < 0.5) s.stats.武藝 = clamp(s.stats.武藝 + 1, 0, 100); await tell('路邊小酌', p.name + '聊起各家劍術的長短，比想像中健談。好感 +6。', face(p)); return 1; } fame(s, -1); return 0;
    } },
    meet: { w: 3, ok: function (s, c) { return !!(c.who = someone(s, c.k)); }, run: async function (s, c) {
      var p = c.who, a = (s.affinity || {})[p.id] || 0, f = V7Kuni.affil(p), pt = clamp(0.35 + ab(s, '魅力') / 200 + a / 300, 0.3, 0.95);
      var v = await ask({ t: '茶棚裡的' + p.name, d: (f != null && f >= 0 ? fn(f) + '的' : '') + p.name + '正在茶棚歇腳，見你風塵僕僕，挪了挪位子。', img: face(p), o: [['坐下攀談' + pc(pt), 't'], ['結伴走一段（1 日）', 'w'], ['點頭致意，繼續趕路', 'n']] }); s.affinity = s.affinity || {};
      if (v === 'n') return 0; if (v === 'w') { s.affinity[p.id] = clamp(a + 7, 0, 100); await tell('同行一段', '走著走著，話也多了起來。與' + p.name + '好感 +7。', face(p)); return 1; }
      if (Math.random() < pt) { s.affinity[p.id] = clamp(a + 6, 0, 100); var x = arms(s)[0]; await tell('相談甚歡', x ? p.name + '壓低聲音：「' + fn(x.f) + '的兵往' + kn(x.b) + '去了，那條路最近別走。」好感 +6。' : p.name + '說了幾件家鄉的趣事。好感 +6。', face(p)); } else await tell('話不投機', '對方喝完茶就起身告辭了。', face(p)); return 0;
    } },
    hurt: { w: 2, run: async function (s) {
      var h = sk(s, '醫術') >= 1, v = await ask({ t: '倒在路旁的旅人', d: '一個行商靠在道祖神石像邊，腿上的傷口已經發黑。貨擔翻倒，東西散了一地。', img: CH + 'm_merchant_sengoku.webp', o: [[h ? '用醫術替他處理（1 日）' : '背他到下個村子（2 日）', 'h'], ['留下藥錢 30 貫', 'g', s.gold < 30], ['撿走散落的貨物', 's'], ['裝作沒看見', 'n']] });
      if (v === 'h') { fame(s, 2); up(s, '魅力', 1); var g = 20 + rnd(80), t = Math.random() < 0.6; if (t) pay(s, g); await tell('一路平安', '他千恩萬謝' + (t ? '，硬塞給你 ' + g + ' 貫' : '，記下了你的名字') + '。名望 +2、魅力 +1。'); return h ? 1 : 2; }
      if (v === 'g') { pay(s, -30); fame(s, 1); return 0; } if (v === 's') { var m = 40 + rnd(60); pay(s, m); if (Math.random() < 0.55) { fame(s, -4); await tell('有人看見了', '你把貨賣了 ' + m + ' 貫，但村裡很快傳開了。名望 −4。'); } else await tell('沒人看見', '貨賣了 ' + m + ' 貫。那雙眼睛你大概會記得一陣子。'); } return 0;
    } },
    gate: { w: 2.5, ok: function (s, c) { var o = V7Kuni.owner(s, c.k), me = V7Kuni.myFac(s); c.o = o; c.r = ((s.flags.dipl || {}).rel || {})[o] || 0; return o >= 0 && o !== me; }, run: async function (s, c) {
      var foe = c.r < -20, fee = (foe ? 40 : 15) + load(s), pt = clamp(ab(s, '外交') / 130 + s.stats.名望 / 400 - (foe ? 0.2 : 0), 0.08, 0.9), pn = clamp(ab(s, '智力') / 200 + sk(s, '忍術') * 0.08 + 0.1, 0.1, 0.9);
      var v = await ask({ t: fn(c.o) + '的關所', d: (foe ? '守兵橫過長槍：「你家主子跟我們不對盤，這路可不白走。」' : '守兵翻看著通行的木札：「過路錢 ' + fee + ' 貫。」') + (load(s) ? '他們的眼睛盯著你的貨車。' : ''), img: CH + 'm_samurai_sengoku.webp', o: [['付過路錢（−' + fee + ' 貫）', 'p', s.gold < fee], ['報上名號交涉' + pc(pt), 't'], ['夜裡摸黑翻山' + pc(pn), 'n'], ['繞開關所（+3 日）', 'r']] });
      if (v === 'p') { pay(s, -fee); return 0; } if (v === 'r') return 3; if (v === 't') { if (Math.random() < pt) { up(s, '外交', 1); await tell('放行', '守將聽過你的名字，揮手讓路，還叫人餵了馬。外交 +1。'); return 0; } pay(s, -fee * 2); await tell('碰了釘子', '折騰半天，反而被多收了一倍（−' + fee * 2 + ' 貫），耽擱 1 日。'); return 1; }
      if (Math.random() < pn) { up(s, '智力', 1); await tell('天亮前翻過山頭', '身後的火把越來越遠。智力 +1。'); return 0; } var lost = Math.min(s.gold, fee * 3); pay(s, -lost); fame(s, -2); await tell('被逮個正著', '關了兩天，罰了 ' + lost + ' 貫才放人。名望 −2。'); return 2;
    } },
    rain: { w: 2, run: async function (s) {
      var sn = s.month === 12 || s.month <= 2, p = clamp(0.35 + s.stats.武藝 / 250, 0.35, 0.8), v = await ask({ t: sn ? '封山大雪' : '連日大雨', d: sn ? '雪已經沒過膝蓋，前面的山口白茫茫一片。' : '溪水漲過了渡石，橋板在水裡打轉。', bg: '../assets/art2/bg/bg_shrine_jp.webp', o: [['冒險趕路' + pc(p), 'g'], ['找間破廟等天氣好轉（2 日）', 'w'], ['借宿農家，幫忙修屋頂（3 日）', 'h']] });
      if (v === 'w') return 2; if (v === 'h') { up(s, '政治', 1); fame(s, 1); await tell('屋頂不漏了', '老農說起這一帶的田怎麼引水，比書上講得清楚。政治 +1、名望 +1。'); return 3; } if (Math.random() < p) return 0; pay(s, -30); await tell('失足', '你滑下山坡，行李掉了一半（−30 貫），躺了 3 日。'); return 3;
    } },
    shrine: { w: 1.5, run: async function (s) {
      var v = await ask({ t: '荒廢的小祠', d: '祠裡的燈已經滅了很久。供桌下壓著一卷發黃的紙，外面隱約有什麼在走動。', img: CH + 'f_exorcist_sengoku.webp', o: [['重新點燈，守一夜（1 日）', 'l'], ['拿走那卷紙', 't'], ['合掌一拜就走', 'n']] });
      if (v === 'l') { var k = ['武力', '智力', '魅力', '統御'][rnd(4)]; up(s, k, 2); await tell('燈亮了一夜', '天亮時，門外只剩一圈腳印。你覺得心裡比昨天踏實。' + k + ' +2。'); return 1; }
      if (v === 't') { if (Math.random() < 0.5) { up(s, '智力', 2); await tell('前人的筆記', '是一份行軍地形的抄本。智力 +2。'); } else { up(s, '武力', -2); await tell('惹上晦氣', '紙上的字在夜裡會動。你發了兩天高燒。武力 −2。'); return 2; } } return 0;
    } },
    peddler: { w: 2, ok: function (s, c) { c.g = K().kuni[rnd(K().kuni.length)]; return c.g.land === K().by[c.k].land && load(s) < cap(s) && s.gold >= 60; }, run: async function (s, c) {
      var n = Math.min(8, cap(s) - load(s)), p = Math.max(3, Math.round(base(c.g.i) * 0.6)), v = await ask({ t: '急著脫手的行商', d: '「' + c.g.n + '的' + goods(c.g.i) + '，一擔 ' + p + ' 貫，便宜賣。別問為什麼。」他一直回頭看來時的路。', img: CH + 'm_merchant_sengoku.webp', o: [['買 ' + n + ' 擔（−' + n * p + ' 貫）', 'b', s.gold < n * p], ['追問來歷（看智力 ' + ab(s, '智力') + '）', 'q'], ['不沾這種貨', 'n']] });
      if (v === 'n') return 0; var hot = Math.random() < 0.35; if (v === 'q') { if (Math.random() * 100 > ab(s, '智力')) { await tell('問不出所以然', '他挑起擔子就走了。'); return 0; } if (hot) { fame(s, 2); await tell('贓物', '你一眼看出那是官倉的封繩，把人送交村役。名望 +2。'); return 0; } v = await ask({ t: '來歷清楚', d: '原來是老家出事，急著回去。貨沒問題。', o: [['買 ' + n + ' 擔（−' + n * p + ' 貫）', 'b', s.gold < n * p], ['算了', 'n']] }); if (v !== 'b') return 0; hot = false; }
      s = G.state; if (hot) { pay(s, -n * p); await tell('是贓物', '走不到半天就被追上，貨被沒收，錢也沒了（−' + n * p + ' 貫）。'); return 0; } pay(s, -n * p); var C = s.flags.cargo || (s.flags.cargo = {}), o = C[c.g.i] || { n: 0, p: 0 }; C[c.g.i] = { n: o.n + n, p: (o.n * o.p + n * p) / (o.n + n) }; return 0;
    } }
  };
  async function encounter(s, k) { // 回傳多花的天數
    var seen = s.flags.roadSeen || [], c = { k: k }, L = Object.keys(EV).filter(function (e) { return seen.indexOf(e) < 0 && (!EV[e].ok || EV[e].ok(s, c)); }); if (!L.length) return 0;
    var sum = L.reduce(function (t, e) { return t + EV[e].w; }, 0), t = Math.random() * sum, i = 0; while (i < L.length - 1 && (t -= EV[L[i]].w) > 0) i++;
    seen.push(L[i]); s.flags.roadSeen = seen.slice(-3); if (EV[L[i]].ok) EV[L[i]].ok(s, c); return (await EV[L[i]].run(s, c)) || 0;
  }
  async function meetArmy(s, x) { // 迎面撞上行軍中的軍隊
    var me = V7Kuni.myFac(s), rel = ((s.flags.dipl || {}).rel || {})[x.f] || 0, foe = V7Kuni.owner(s, x.b) === me && me != null || V7Kuni.owner(s, x.b) === -1 || rel < -30, c = x.c && G.getCharacterById(x.c), pn = clamp(ab(s, '智力') / 150 + sk(s, '忍術') * 0.08, 0.15, 0.92);
    if (!foe) { await tell(fn(x.f) + '的行軍', (c ? c.name + '的旗號' : '旗海') + '從你身邊過去，往' + kn(x.b) + '的方向。你讓到路旁等了半天。', face(c)); return 0; }
    var v = await ask({ t: fn(x.f) + '的大軍', d: '前方塵土飛揚，' + (c ? c.name + '的旗號' : '敵軍的旗號') + '越來越近。他們正要去打' + kn(x.b) + '。', img: face(c), o: [['躲進林子數人頭' + pc(pn), 's'], c ? ['單騎叫陣，挑戰' + c.name + '（武力 ' + c.武力 + '）', 'd'] : ['', 'x', 1], ['繞開（+2 日）', 'r']].filter(function (o) { return o[0]; }) });
    if (v === 'r') return 2; if (v === 'd') { var r = await duel(c.id); s = G.state; if (r === 'win') { x.help = clamp((x.help || 0) - 0.25, -0.5, 0.5); fame(s, 6); if (rank(s) >= 1) V7Hyojo.addMerit(s, 25, '陣前擊敗' + c.name); await tell('敵軍動搖', '主將落馬，隊伍亂成一團。攻方勝算 −25%、名望 +6。', face(c)); return 0; } if (r === 'flee') return 1; pay(s, -Math.min(s.gold, 80)); await tell('被俘', '關了 4 日，交了 80 貫贖金才脫身。'); return 4; }
    if (Math.random() < pn) { x.help = clamp((x.help || 0) - 0.12, -0.5, 0.5); if (rank(s) >= 1) V7Hyojo.addMerit(s, 12, '通報敵情'); await tell('軍情在手', '你把兵力與輜重的位置送回守軍手中。攻方勝算 −12%。'); return 0; } pay(s, -Math.min(s.gold, 50)); await tell('被斥候發現', '跑是跑掉了，行李沒了（−50 貫），耽擱 2 日。'); return 2;
  }

  function init(game, render) {
    G = game; R = render; var P = Object.getPrototypeOf(game), adv = P.advanceDays, am = P._advanceMonth;
    P.advanceDays = function (n) { n = Math.round(n || 0); while (n > 0 && !this.state.ending) { var d = Math.min(5, n); adv.call(this, d); n -= d; if (K()) for (var i = 0; i < d; i++) tick(this.state); } };
    P._advanceMonth = function () { var r = am.apply(this, arguments); try { if (K()) { revolt(this.state); war(this.state); routeMonth(this.state); } } catch (e) { console.error('v7 roads', e); } return r; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { V7Map.refresh(); } catch (e) { console.error(e); } };
    window.addEventListener('v7siege', onSiege); if (G.state) arms(G.state).forEach(function (x) { if (!G.state.flags.camp) delete x.hold; });
  }
  window.V7Roads = { init: init, arms: function (s) { return arms(s); }, pos: pos, info: armInfo, joinWar: joinWar, market: market, trade: trade, goods: goods, encounter: encounter, meetArmy: meetArmy, get open() { return !!box; }, legDays: legDays, ask: ask, tell: tell, _dbg: { raise: raise, tick: tick, war: war, EV: EV, odds: odds, sellP: sellP, buyP: buyP, cap: cap } };
})();
