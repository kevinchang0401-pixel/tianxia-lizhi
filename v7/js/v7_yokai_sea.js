/* v7.38 妖怪收服（式神）與海戰。規則與文字皆自寫。 */
(function () {
  'use strict';
  var G, R, msg = '', smsg = '', sb = null;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  var YK = [
    { id: 'kitsune', n: '小狐火', r: 1, eff: '月入 +15 貫', gold: 15 },
    { id: 'tanuki', n: '化狸', r: 1, eff: '每月 10%×等級 機率商才 +1', st: '商才' },
    { id: 'kappa', n: '河童', r: 2, eff: '海戰火力 +2／級', sea: 1 },
    { id: 'tengu', n: '小天狗', r: 2, eff: '每月 10%×等級 機率武藝 +1', st: '武藝' },
    { id: 'yukionna', n: '雪女', r: 3, eff: '月入 +30 貫', gold: 30 },
    { id: 'oni', n: '赤鬼', r: 3, eff: '每月 15%×等級 機率武藝 +1', st: '武藝', p: 0.15 },
    { id: 'nue', n: '鵺', r: 4, eff: '每月 10%×等級 機率名望 +1、月入 +20', st: '名望', gold: 20 },
    { id: 'ryu', n: '小龍神', r: 5, eff: '海戰火力 +4／級、月入 +40', sea: 2, gold: 40 }
  ];
  function Y(id) { return YK.filter(function (y) { return y.id === id; })[0]; }
  function ykF(s) { s.flags.yk = s.flags.yk || { own: {}, seen: {} }; return s.flags.yk; }
  function bonus(s, kind) { var o = ykF(s).own, t = 0; Object.keys(o).forEach(function (k) { var y = Y(k); if (y && y[kind]) t += (kind === 'sea' ? y.sea * 2 * o[k] : y.gold); }); return t; }
  function tame(id) {
    var res = G.runSystem(function (s) {
      var y = Y(id), f = ykF(s), cost = 60 + y.r * 40; if (f.own[id]) return { ok: false, message: y.n + '已是你的式神。' }; if (s.gold < cost) return { ok: false, message: '供品需要 ' + cost + ' 貫。' };
      if (Object.keys(f.own).length >= 3 + Math.floor((((s.career || {}).rankLevel) || 0) / 2)) return { ok: false, message: '式神已滿，請先放生。' };
      s.gold -= cost; var ch = Math.max(0.1, Math.min(0.9, 0.55 + ((s.abil || {}).魅力 || 30) / 300 + s.stats.名望 / 300 + s.stats.武藝 / 400 - y.r * 0.12));
      if (Math.random() < ch) { f.own[id] = 1; return { ok: true, message: '收服成功！' + y.n + '成為式神（−' + cost + ' 貫）。' }; } return { ok: true, message: y.n + '收下供品，卻不肯跟隨（−' + cost + ' 貫，成功率 ' + Math.round(ch * 100) + '%）。' };
    }, 0); msg = res && res.message || ''; R();
  }
  function feed(id) { var res = G.runSystem(function (s) { var f = ykF(s); if (s.gold < 50) return { ok: false, message: '餵養需要 50 貫。' }; if ((f.own[id] || 0) >= 5) return { ok: false, message: '已達 Lv5。' }; s.gold -= 50; f.own[id]++; return { ok: true, message: Y(id).n + '升到 Lv' + f.own[id] + '。' }; }, 0); msg = res && res.message || ''; R(); }
  function free(id) { G.runSystem(function (s) { delete ykF(s).own[id]; return { ok: true }; }, 0); msg = Y(id).n + '已放生。'; R(); }
  function drawY() {
    var box = $('yk-panel'); if (!box) return; var s = G.getState(), f = (s.flags.yk || { own: {} }), h = '';
    h += '<p>式神 ' + Object.keys(f.own).length + '／' + (3 + Math.floor((((s.career || {}).rankLevel) || 0) / 2)) + '　每月加成：月入 +' + bonus(s, 'gold') + ' 貫</p><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px">';
    YK.forEach(function (y) { var lv = f.own[y.id]; h += '<div style="border:1px solid #ccc;border-radius:8px;padding:8px"><b>' + y.n + '</b> ' + '★'.repeat(y.r) + '<br><span style="font-size:13px;color:#555">' + y.eff + '</span><br>' + (lv ? 'Lv' + lv + ' <button data-yf="' + y.id + '">餵養 50</button> <button data-yr="' + y.id + '">放生</button>' : '<button data-yt="' + y.id + '">收服（供品 ' + (60 + y.r * 40) + '）</button>') + '</div>'; });
    h += '</div><p style="color:#a33;min-height:1.3em">' + esc(msg) + '</p>'; box.innerHTML = h;
    box.querySelectorAll('[data-yt]').forEach(function (b) { b.onclick = function () { tame(b.dataset.yt); }; });
    box.querySelectorAll('[data-yf]').forEach(function (b) { b.onclick = function () { feed(b.dataset.yf); }; });
    box.querySelectorAll('[data-yr]').forEach(function (b) { b.onclick = function () { free(b.dataset.yr); }; });
  }
  /* 海戰 */
  var SHIPS = [{ n: '小早船', cost: 120, hp: 60, atk: 12 }, { n: '關船', cost: 300, hp: 110, atk: 22 }, { n: '安宅船', cost: 600, hp: 180, atk: 34 }, { n: '鐵甲船', cost: 1200, hp: 240, atk: 50 }];
  function seaF(s) { s.flags.sea = s.flags.sea || { ships: [], win: 0 }; return s.flags.sea; }
  function buyShip(i) { var res = G.runSystem(function (s) { var sh = SHIPS[i], f = seaF(s); if (f.ships.length >= 4) return { ok: false, message: '船塢最多 4 艘。' }; if (s.gold < sh.cost) return { ok: false, message: '造船需要 ' + sh.cost + ' 貫。' }; s.gold -= sh.cost; f.ships.push(i); return { ok: true, message: '造好一艘' + sh.n + '。' }; }, 0); smsg = res && res.message || ''; R(); }
  function fleet(s) { var f = seaF(s), hp = 0, atk = 0; f.ships.forEach(function (i) { hp += SHIPS[i].hp; atk += SHIPS[i].atk; }); atk += bonus(s, 'sea') + Math.round(s.stats.武藝 / 10); return { hp: hp, atk: atk }; }
  /* v7.45：海戰改成真的打一場——每艘船是一隊，在海上棋盤移動、射擊、接舷 */
  var FOES = [['海賊小隊', 2, 170, 45], ['海賊船團', 3, 270, 60], ['倭寇大艦隊', 5, 340, 72]], KIND = ['關船', '關船', '安宅船', '鐵甲船'], MEN = [190, 300, 400, 450];
  async function start(lv) {
    var s = G.state, f = seaF(s), F = FOES[lv]; if (sb) return; if (!f.ships.length) { smsg = '沒有船，先去船塢造船。'; R(); return; }
    var order = f.ships.map(function (t, i) { return [t, i]; }).sort(function (a, b) { return b[0] - a[0]; }), ret = (((s.flags.ret || {}).list) || []).slice(), up = 1 + bonus(s, 'sea') / 100;
    var mine = order.map(function (o, i) { var c = i ? ret[i - 1] : null, n = Math.round(MEN[o[0]] * up); return { cid: i ? (c ? c.id : 'mate' + i) : 'player', n: i && !c ? '船頭' + '二三四'.charAt(i - 1) : null, type: KIND[o[0]], sol: n, max: n, mor: 100 }; });
    var en = [], i; for (i = 0; i < F[1]; i++) en.push({ cid: 'foe' + i, n: i ? '賊船' + '一二三四'.charAt(i - 1) : F[0] + '頭目', ab: { 統: F[3] + rnd(12), 武: F[3] + rnd(16), 智: F[3] - 5 + rnd(10), 魅: 40, sk: { 水軍: lv * 20 + 40, 兵法: lv * 20 + 20, 砲術: lv * 20 } }, type: i === 0 && lv === 2 ? '安宅船' : i % 3 === 2 ? '安宅船' : '關船', sol: F[2], max: F[2], mor: 95 });
    sb = 1; var A = V7Campaign.arena('海戰：' + F[0]), r; try { r = await V7War.battle({ kind: 'field', ter: '海', role: 'atk', name: F[0], k: s.flags.kuni || 0, box: A.box, mine: mine, en: en, typeOf: function () { return '關船'; }, pass: function () {}, aid: function () { return []; }, relief: function () { return []; } }); } finally { A.close(); sb = null; }
    var res = G.runSystem(function (s) {
      var f = seaF(s), keep = [], sunk = 0; r.mine.forEach(function (m, i) { if (m.out && !(r.won ? Math.random() < 0.6 : Math.random() < 0.3)) sunk++; else keep.push(order[i][0]); }); f.ships = keep; if (window.V7Life) V7Life.tire(s, 12);
      var sk = s.skills || {}; if (sk.水軍 != null) sk.水軍 = Math.min(100, sk.水軍 + (r.won ? 4 : 2)); var t = sunk ? '沉了 ' + sunk + ' 艘船。' : '';
      if (!r.won) return { ok: true, message: '海戰失利，' + (r.quit ? '你掉頭就走。' : '船隊被打散了。') + t };
      var g = [150, 320, 600][lv]; s.gold += g; s.stats.名望 = Math.min(100, s.stats.名望 + [1, 2, 4][lv]); f.win++; if (s.career && s.career.rankLevel >= 1) s.career.merit = (s.career.merit || 0) + [10, 25, 50][lv];
      return { ok: true, message: '海戰大勝！戰利品 ' + g + ' 貫、名望 +' + [1, 2, 4][lv] + '。' + t };
    }, 0); smsg = res && res.message || ''; R();
  }
  function drawS() {
    var box = $('sea-panel'); if (!box) return; var s = G.getState(), f = s.flags.sea || { ships: [], win: 0 }, h = '', fl = fleet(s);
    h += '<p>船隊：' + (f.ships.length ? f.ships.map(function (i) { return SHIPS[i].n; }).join('、') : '無') + '　總耐久 ' + fl.hp + '、火力 ' + fl.atk + '　海戰勝利 ' + f.win + ' 次</p><p>造船：' + SHIPS.map(function (x, i) { return '<button data-bs="' + i + '">' + x.n + ' ' + x.cost + '貫</button>'; }).join(' ') + '</p><p>出海迎戰：' + ['海賊小隊', '海賊船團', '倭寇大艦隊'].map(function (n, i) { return '<button data-sl="' + i + '">' + n + '</button>'; }).join(' ') + '</p>';
    h += '<p style="color:#a33;min-height:1.3em">' + esc(smsg) + '</p>'; box.innerHTML = h;
    box.querySelectorAll('[data-bs]').forEach(function (b) { b.onclick = function () { buyShip(+b.dataset.bs); }; });
    box.querySelectorAll('[data-sl]').forEach(function (b) { b.onclick = function () { start(+b.dataset.sl); }; });
  }
  function build() {
    if ($('yk-card')) return; var ref = $('oni-card');
    [['yk-card', '妖怪收服（式神）', 'yk-panel'], ['sea-card', '船塢・海戰', 'sea-panel']].forEach(function (a) { var sec = document.createElement('section'); sec.className = 'card'; sec.id = a[0]; sec.style.gridColumn = '1/-1'; sec.innerHTML = '<h2>' + a[1] + '</h2><div id="' + a[2] + '"></div>'; if (ref && ref.parentNode) ref.parentNode.insertBefore(sec, ref); else document.body.appendChild(sec); });
  }
  (function hook() {
    var C = window.V7Core; if (!C || !C.prototype || !C.prototype._advanceMonth) { setTimeout(hook, 300); return; }
    if (C.prototype._advanceMonth._yk) return; var orig = C.prototype._advanceMonth;
    C.prototype._advanceMonth = function (months) { var r = orig.apply(this, arguments); try { var s = this.state, g = bonus(s, 'gold'); if (g) { s.gold += g * (months || 1); } var f = ykF(s); Object.keys(f.own).forEach(function (k) { var y = Y(k); if (y && y.st) for (var i = 0; i < (months || 1); i++) if (Math.random() < (y.p || 0.1) * f.own[k]) s.stats[y.st] = Math.min(100, s.stats[y.st] + 1); }); } catch (e) { console.error('v7 yk', e); } return r; };
    C.prototype._advanceMonth._yk = 1;
  })();
  window.V7YokaiSea = { init: function (game, render) { G = game; R = render; build(); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { drawY(); drawS(); } catch (e) { console.error(e); } }; drawY(); drawS(); }, _dbg: { get G() { return G; }, tame: tame, start: start, buyShip: buyShip } };
})();
