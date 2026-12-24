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
  var SHIPS = [{ n: '小早船', cost: 120, hp: 60, atk: 12 }, { n: '關船', cost: 300, hp: 110, atk: 22 }, { n: '安宅船', cost: 600, hp: 180, atk: 34 }];
  function seaF(s) { s.flags.sea = s.flags.sea || { ships: [], win: 0 }; return s.flags.sea; }
  function buyShip(i) { var res = G.runSystem(function (s) { var sh = SHIPS[i], f = seaF(s); if (f.ships.length >= 4) return { ok: false, message: '船塢最多 4 艘。' }; if (s.gold < sh.cost) return { ok: false, message: '造船需要 ' + sh.cost + ' 貫。' }; s.gold -= sh.cost; f.ships.push(i); return { ok: true, message: '造好一艘' + sh.n + '。' }; }, 0); smsg = res && res.message || ''; R(); }
  function fleet(s) { var f = seaF(s), hp = 0, atk = 0; f.ships.forEach(function (i) { hp += SHIPS[i].hp; atk += SHIPS[i].atk; }); atk += bonus(s, 'sea') + Math.round(s.stats.武藝 / 10); return { hp: hp, atk: atk }; }
  function start(lv) {
    var s = G.getState(), fl = fleet(s); if (!fl.hp) { smsg = '沒有船，先去船塢造船。'; R(); return; }
    sb = { lv: lv, me: fl.hp, max: fl.hp, atk: fl.atk, en: 60 + lv * 70, emax: 60 + lv * 70, eatk: 12 + lv * 10, round: 1, last: null, log: ['與' + ['海賊小隊', '海賊船團', '倭寇大艦隊'][lv] + '遭遇！'] }; R();
  }
  var MOVE = { c: '砲擊', b: '接舷', d: '迴避' }, BEAT = { c: 'd', b: 'c', d: 'b' }; /* 砲擊勝迴避、接舷勝砲擊、迴避勝接舷 */
  function seaMove(m) {
    var o = ['c', 'b', 'd'][rnd(3)]; if (sb.last && Math.random() < 0.4) o = sb.last; sb.last = m;
    var win = BEAT[m] === o, lose = BEAT[o] === m, d;
    if (win) { d = Math.round(sb.atk * (1.4 + Math.random() * 0.4)); sb.en -= d; sb.log.push('第 ' + sb.round + ' 輪：我' + MOVE[m] + '、敵' + MOVE[o] + '，壓制成功，敵船 −' + d + '。'); }
    else if (lose) { d = Math.round(sb.eatk * (1.2 + Math.random() * 0.4)); sb.me -= d; sb.log.push('第 ' + sb.round + ' 輪：我' + MOVE[m] + '、敵' + MOVE[o] + '，被壓制，我船 −' + d + '。'); }
    else { d = Math.round(sb.atk * 0.5); sb.en -= d; var e = Math.round(sb.eatk * 0.5); sb.me -= e; sb.log.push('第 ' + sb.round + ' 輪：雙方同招互有損傷（敵 −' + d + '、我 −' + e + '）。'); }
    sb.round++; if (sb.en <= 0 || sb.me <= 0 || sb.round > 8) finish(sb.en <= 0 ? 'win' : sb.me <= 0 ? 'lose' : (sb.en / sb.emax < sb.me / sb.max ? 'win' : 'lose')); else R();
  }
  function finish(r) {
    var lv = sb.lv, res = G.runSystem(function (s) {
      var f = seaF(s); if (r === 'win') { var g = [150, 320, 600][lv]; s.gold += g; s.stats.名望 = Math.min(100, s.stats.名望 + [1, 2, 4][lv]); f.win++; if (s.career && s.career.rankLevel >= 1) s.career.merit = (s.career.merit || 0) + [10, 25, 50][lv]; f.ships = f.ships.map(function () { return arguments[0]; }); return { ok: true, message: '海戰大勝！戰利品 ' + g + ' 貫、名望 +' + [1, 2, 4][lv] + '。' }; }
      if (f.ships.length) f.ships.shift(); return { ok: true, message: '戰敗，旗艦沉沒（失去最舊的一艘船）。' };
    }, 0); smsg = res && res.message || ''; sb = null; R();
  }
  function drawS() {
    var box = $('sea-panel'); if (!box) return; var s = G.getState(), f = s.flags.sea || { ships: [], win: 0 }, h = '', fl = fleet(s);
    if (sb) { h += '<p><b>海戰</b>　第 ' + Math.min(sb.round, 8) + '／8 輪　我方 <b>' + Math.max(0, sb.me) + '／' + sb.max + '</b>　敵方 <b>' + Math.max(0, sb.en) + '／' + sb.emax + '</b></p><p>砲擊勝迴避、接舷勝砲擊、迴避勝接舷：<button data-sm="c">砲擊</button> <button data-sm="b">接舷</button> <button data-sm="d">迴避</button> <button id="sea-fl">撤退（算戰敗）</button></p><div style="font-size:13px">' + sb.log.slice(-5).map(esc).join('<br>') + '</div>'; }
    else {
      h += '<p>船隊：' + (f.ships.length ? f.ships.map(function (i) { return SHIPS[i].n; }).join('、') : '無') + '　總耐久 ' + fl.hp + '、火力 ' + fl.atk + '　海戰勝利 ' + f.win + ' 次</p><p>造船：' + SHIPS.map(function (x, i) { return '<button data-bs="' + i + '">' + x.n + ' ' + x.cost + '貫</button>'; }).join(' ') + '</p><p>出海迎戰：' + ['海賊小隊', '海賊船團', '倭寇大艦隊'].map(function (n, i) { return '<button data-sl="' + i + '">' + n + '</button>'; }).join(' ') + '</p>';
    }
    h += '<p style="color:#a33;min-height:1.3em">' + esc(smsg) + '</p>'; box.innerHTML = h;
    box.querySelectorAll('[data-bs]').forEach(function (b) { b.onclick = function () { buyShip(+b.dataset.bs); }; });
    box.querySelectorAll('[data-sl]').forEach(function (b) { b.onclick = function () { start(+b.dataset.sl); }; });
    box.querySelectorAll('[data-sm]').forEach(function (b) { b.onclick = function () { seaMove(b.dataset.sm); }; });
    var x = $('sea-fl'); if (x) x.onclick = function () { finish('lose'); };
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
  window.V7YokaiSea = { init: function (game, render) { G = game; R = render; build(); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { drawY(); drawS(); } catch (e) { console.error(e); } }; drawY(); drawS(); }, _dbg: { get G() { return G; }, tame: tame, start: start, seaMove: seaMove, buyShip: buyShip } };
})();
