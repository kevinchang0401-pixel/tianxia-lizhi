/* v7.31 領地內政與防衛（對應信長之野望一類的「內政指令＋兵力＋被攻擊」玩法；規則與文字皆自寫）。
 * 用到的資料：s.flags.conq（攻下的國）、s.flags.dom[國]={a農業,c商業,o治安}（v7_map.js 定義）；本檔另加 d.t 兵力、d.w 城防等級。
 * 指令（一次花一筆錢，不佔月份）：開墾、振興商業、安民、徵兵、築城。
 * 防衛：每月有機率被不友好的勢力來攻；比較防衛力（兵力＋城防×150＋治安×2）與敵軍戰力，擋住得名望，守不住該國易主。 */
(function () {
  'use strict';
  var G, R, K = null, msg = '';
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function load() { if (K) return Promise.resolve(); return fetch('./data/v7_kuni.json?v=726').then(function (r) { return r.json(); }).then(function (j) { K = j; K.by = {}; K.kuni.forEach(function (q) { K.by[q.i] = q; }); }); }
  function dom(s, i) { var f = s.flags; if (!f.dom) f.dom = {}; var d = f.dom[i]; if (!d) d = f.dom[i] = { a: 3, c: 3, o: 50 }; if (d.t == null) d.t = 300; if (d.w == null) d.w = 0; return d; }
  var CMD = {
    till: { n: '開墾', cost: 150, ok: function (d) { return d.a < 10 ? '' : '農業已達上限 10'; }, run: function (d) { d.a++; return '農業 +1'; } },
    trade: { n: '振興商業', cost: 150, ok: function (d) { return d.c < 10 ? '' : '商業已達上限 10'; }, run: function (d) { d.c++; return '商業 +1'; } },
    calm: { n: '安民', cost: 80, ok: function (d) { return d.o < 100 ? '' : '治安已滿'; }, run: function (d) { d.o = Math.min(100, d.o + 10); return '治安 +10%'; } },
    levy: { n: '徵兵', cost: 100, ok: function (d) { return d.t < 2000 ? '' : '兵力已達上限 2000'; }, run: function (d) { d.t += 200; d.o = Math.max(10, d.o - 2); return '兵力 +200（治安 −2%）'; } },
    wall: { n: '築城', cost: 300, ok: function (d) { return d.w < 5 ? '' : '城防已達 5 級'; }, run: function (d) { d.w++; return '城防 +1 級'; } }
  };
  function doCmd(k, i) {
    var res = G.runSystem(function (s) {
      var d = dom(s, i), c = CMD[k], why = c.ok(d); if (why) return { ok: false, message: why };
      if (s.gold < c.cost) return { ok: false, message: '貫高不足（需 ' + c.cost + ' 貫）。' };
      s.gold -= c.cost; return { ok: true, message: K.by[i].n + '國：' + c.n + '，' + c.run(d) + '（−' + c.cost + ' 貫）' };
    }, 0);
    msg = res && res.message || ''; R();
  }
  /* 兵糧：領國每月產糧（農業×8）、家臣每人吃 3、兵力每百人吃 1；糧不足時兵力 −10%、家臣忠誠 −3。1 貫買 2 糧。 */
  function foodOf(s) { return s.flags.food == null ? 100 : s.flags.food; }
  function foodTick(core) {
    var s = core.state, ids = Object.keys((s.flags && s.flags.conq) || {}), ret = (s.flags.ret && s.flags.ret.list) || []; if (!ids.length && !ret.length) return;
    var inc = 0, use = ret.length * 3; ids.forEach(function (i) { var d = dom(s, i); inc += d.a * 8; use += Math.round(d.t / 100); });
    var f = foodOf(s) + inc - use; s.flags.food = Math.max(0, f);
    if (f < 0) { ids.forEach(function (i) { var d = dom(s, i); d.t = Math.round(d.t * 0.9); }); ret.forEach(function (m) { m.loy = Math.max(0, m.loy - 3); }); core._pushLog('【兵糧】糧食不足！兵力 −10%、家臣忠誠 −3。'); }
  }
  function buyFood() { var res = G.runSystem(function (s) { if (s.gold < 100) return { ok: false, message: '貫高不足（200 糧需 100 貫）。' }; s.gold -= 100; s.flags.food = foodOf(s) + 200; return { ok: true, message: '買進 200 糧（−100 貫）。' }; }, 0); msg = res && res.message || ''; R(); }
  function power(d) { return (d.t || 0) + (d.w || 0) * 150 + d.o * 2 + (d.lb || 0); }
  function invade(core) {
    var s = core.state, ids = Object.keys((s.flags && s.flags.conq) || {}); if (!ids.length || !K) return;
    if (Math.random() > 0.12) return;
    var i = ids[rnd(ids.length)], q = K.by[i]; if (!q) return;
    var D = s.flags.dipl || { rel: {}, ally: {} }, cand = []; K.fac.forEach(function (x, f) { if (f === 0 || D.ally[f]) return; var own = K.kuni.filter(function (k) { return ((s.flags.facOv || {})[k.i] != null ? s.flags.facOv[k.i] : k.f) === f && !(s.flags.conq || {})[k.i]; }).length; if (own > 0 && (D.rel[f] || 0) < 20) cand.push([f, own]); });
    if (!cand.length) return; var c = cand[rnd(cand.length)], f = c[0], atk = 250 + c[1] * 45 + rnd(250), d = dom(s, i), df = power(d) + rnd(120);
    var nm = K.fac[f].n, t0 = s.year + '年' + s.month + '月：';
    if (df >= atk) { d.t = Math.max(100, Math.round(d.t * 0.8)); s.stats.名望 = Math.min(100, s.stats.名望 + 2); core._pushLog(t0 + '【防衛】' + nm + '來攻' + q.n + '國，守軍擊退來犯（防衛 ' + df + '／敵 ' + atk + '），名望 +2，兵力損耗兩成。'); }
    else { delete s.flags.conq[i]; delete s.flags.dom[i]; s.flags.facOv = s.flags.facOv || {}; s.flags.facOv[i] = f; s.stats.名望 = Math.max(0, s.stats.名望 - 3); core._pushLog(t0 + '【防衛】' + nm + '攻陷了你的' + q.n + '國（防衛 ' + df + '／敵 ' + atk + '），領地失守，名望 −3。'); }
  }
  function draw() {
    var box = $('naisei-panel'); if (!box || !K) return; var s = G.getState(), ids = Object.keys((s.flags && s.flags.conq) || {}), h = '';
    if (!ids.length) { box.innerHTML = '<p>你還沒有領地。攻城戰（以攻方）攻下敵國後，該國會成為你的領地，這裡可以下內政指令。領地會受到不友好勢力來攻，要記得徵兵、築城、安民。</p>'; return; }
    var inc0 = 0, use0 = (((s.flags.ret || {}).list) || []).length * 3; ids.forEach(function (i) { var d = dom(s, i); inc0 += d.a * 8; use0 += Math.round(d.t / 100); });
    h += '<p><b>兵糧 ' + (s.flags.food == null ? 100 : s.flags.food) + '</b>　每月產 ' + inc0 + '、耗 ' + use0 + '（家臣每人 3、兵每百人 1）　<button id="nc-food">買糧 200（100 貫）</button></p>';
    h += '<p style="font-size:13px;color:#555">每個指令花一筆錢、不佔月份。防衛力＝兵力＋城防×150＋治安×2；每月約 12% 機率有不友好的勢力來攻。</p>';
    ids.forEach(function (i) {
      var d = dom(s, i), q = K.by[i];
      h += '<div style="border:1px solid #ccb;border-radius:8px;padding:6px 10px;margin:6px 0"><b>' + esc(q.n) + '國・' + esc(q.castle) + '</b>　農業 ' + d.a + '　商業 ' + d.c + '　治安 ' + d.o + '%　兵力 ' + d.t + '　城防 ' + d.w + ' 級　<b>防衛力 ' + power(d) + '</b>' + (d.lb ? '（含城主加成 ' + d.lb + '）' : '') + '　年貢約 ' + (d.a + d.c) * 10 + ' 貫<br>' +
        Object.keys(CMD).map(function (k) { var why = CMD[k].ok(d); return '<button data-nc="' + k + '" data-i="' + i + '"' + (why || s.gold < CMD[k].cost ? ' disabled title="' + esc(why) + '"' : '') + '>' + CMD[k].n + '（' + CMD[k].cost + '）</button>'; }).join(' ') + '</div>';
    });
    h += '<p style="color:#a33;min-height:1.3em">' + esc(msg) + '</p>'; box.innerHTML = h;
    var bf = $('nc-food'); if (bf) bf.onclick = buyFood;
    box.querySelectorAll('button[data-nc]').forEach(function (b) { b.onclick = function () { doCmd(b.dataset.nc, +b.dataset.i); }; });
  }
  function build() {
    if ($('naisei-card')) return;
    var sec = document.createElement('section'); sec.className = 'card'; sec.id = 'naisei-card'; sec.style.gridColumn = '1/-1';
    sec.innerHTML = '<h2>領地內政與防衛</h2><div id="naisei-panel"></div>';
    var ref = $('hyojo-card') || $('siege-card'); if (ref && ref.parentNode) ref.parentNode.insertBefore(sec, ref); else document.body.appendChild(sec);
  }
  (function hook() {
    var C = window.V7Core; if (!C || !C.prototype || !C.prototype._advanceMonth) { setTimeout(hook, 300); return; }
    if (C.prototype._advanceMonth._nai) return;
    var orig = C.prototype._advanceMonth;
    C.prototype._advanceMonth = function (months) { var r = orig.apply(this, arguments); try { for (var i = 0; i < (months || 1); i++) { foodTick(this); invade(this); } } catch (e) { console.error('v7 naisei', e); } return r; };
    C.prototype._advanceMonth._nai = 1;
  })();
  window.V7Naisei = {
    init: function (game, render) { G = game; R = render; build(); load().then(function () { var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { draw(); } catch (e) { console.error(e); } }; draw(); }); },
    _dbg: { get G() { return G; }, invade: function () { invade(G); }, dom: function (i) { return dom(G.state, i); } }
  };
})();
