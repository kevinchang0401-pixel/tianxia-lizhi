/* v7.39 武將人際關係與名將單挑（三國志10玩法的重疊部分）。規則與文字自寫。
 * 人際關係：每對家臣依 id 與能力決定「親愛／中立／厭惡」；親愛每月雙方忠誠 +1，厭惡每月較低者忠誠 −2。結義：忠誠≥80 的家臣可結為義兄弟（100 貫），忠誠固定不低於 90、不會離去。
 * 名將單挑：道場可挑戰名將（格子戰 1 對 1），勝利名望 +2、武力 +1，對手敬服；敬服的在野名將可免費延攬（每月一位）。 */
(function () {
  'use strict';
  var G, R, msg = '', duelMsg = '', ops = null;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function chr(id) { return G.getCharacterById(id); }
  function rt(s) { var f = s.flags; if (!f.ret) f.ret = { list: [], pool: [], poolM: '' }; return f.ret; }
  function hash(a, b) { var t = (a < b ? a + '|' + b : b + '|' + a), h = 7; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1009; return h; }
  function rel(a, b) {
    var h = hash(a, b), x = chr(a), y = chr(b); if (!x || !y) return 0;
    var d = Math.abs((x.智力 || 50) - (y.智力 || 50)) + Math.abs((x.政治 || 50) - (y.政治 || 50));
    var score = (h % 100) - Math.min(30, d / 3) + ((x.勢力 && x.勢力 === y.勢力) ? 25 : 0);
    return score >= 60 ? 1 : score < 25 ? -1 : 0;
  }
  var RN = { '1': '親愛', '0': '中立', '-1': '厭惡' };
  function brothers(s) { s.flags.sworn = s.flags.sworn || []; return s.flags.sworn; }
  function swear(id) {
    var res = G.runSystem(function (s) {
      var m = rt(s).list.filter(function (x) { return x.id === id; })[0]; if (!m) return { ok: false, message: '不是你的家臣。' };
      if (m.loy < 80) return { ok: false, message: '忠誠需達 80 才能結義。' }; if (s.gold < 100) return { ok: false, message: '結義酒席需要 100 貫。' }; if (brothers(s).indexOf(id) >= 0) return { ok: false, message: '已是義兄弟。' };
      s.gold -= 100; brothers(s).push(id); m.loy = 100; return { ok: true, message: chr(id).name + '與你桃園結義，永不背離！（−100 貫）' };
    }, 0); msg = res && res.message || ''; R();
  }
  function monthly(core) {
    var s = core.state, L = rt(s).list; if (L.length < 2) return; var sw = brothers(s), i, j, a, b, r, lo;
    for (i = 0; i < L.length; i++) for (j = i + 1; j < L.length; j++) {
      a = L[i]; b = L[j]; r = rel(a.id, b.id);
      if (r > 0) { a.loy = Math.min(100, a.loy + 1); b.loy = Math.min(100, b.loy + 1); }
      else if (r < 0) { lo = a.loy <= b.loy ? a : b; if (sw.indexOf(lo.id) < 0) lo.loy = Math.max(0, lo.loy - 2); }
    }
    sw.forEach(function (id) { var m = L.filter(function (x) { return x.id === id; })[0]; if (m && m.loy < 90) m.loy = 90; });
  }
  function drawBonds() {
    var box = $('bond-panel'); if (!box) return; var s = G.getState(), L = (s.flags.ret && s.flags.ret.list) || [], sw = s.flags.sworn || [], h = '';
    if (!L.length) h += '<p>還沒有家臣。先到城裡的「家臣」登用人才。</p>';
    else {
      h += '<table style="border-collapse:collapse;font-size:13px"><tr><th style="padding:3px 6px"></th>' + L.map(function (m) { return '<th style="padding:3px 6px">' + esc((chr(m.id) || {}).name) + '</th>'; }).join('') + '<th>結義</th></tr>';
      L.forEach(function (m) { h += '<tr><th style="text-align:right;padding:3px 6px">' + esc((chr(m.id) || {}).name) + '（忠' + m.loy + '）</th>' + L.map(function (n) { if (n.id === m.id) return '<td>—</td>'; var r = rel(m.id, n.id); return '<td style="text-align:center;color:' + (r > 0 ? '#0a7' : r < 0 ? '#c33' : '#888') + '">' + RN[r] + '</td>'; }).join('') + '<td>' + (sw.indexOf(m.id) >= 0 ? '義兄弟' : '<button data-sw="' + m.id + '">結義 100</button>') + '</td></tr>'; });
      h += '</table><p style="font-size:12px;color:#666">親愛：每月雙方忠誠 +1；厭惡：每月忠誠較低者 −2（義兄弟不受影響）。</p>';
    }
    h += '<p style="color:#a33;min-height:1.3em">' + esc(msg) + '</p>'; box.innerHTML = h;
    box.querySelectorAll('[data-sw]').forEach(function (b) { b.onclick = function () { swear(b.dataset.sw); }; });
  }
  /* 名將單挑 */
  function pickOps(s) {
    var key = s.year + ':' + s.month + ':' + (window.V7World && V7World.inCn()); if (ops && ops.k === key) return ops.l;
    var all = (G.data.characters || []).filter(function (c) { return (c.world === '三國') === !!(window.V7World && V7World.inCn()) && !V7Kuni.taken(s, c.id) && (c.武力 || 0) >= 70; }), mine = rt(s).list.map(function (x) { return x.id; }), l = [];
    all = all.filter(function (c) { return mine.indexOf(c.id) < 0; }); for (var i = 0; i < 5 && all.length; i++) l.push(all.splice(Math.floor(Math.random() * all.length), 1)[0].id);
    ops = { k: key, l: l }; return l;
  }
  function challenge(id) {
    var s = G.getState(); if (!window.V7Grid2) { duelMsg = '格子戰尚未載入。'; R(); return; }
    V7Grid2.startDuel(G, R, { bId: id, done: function (won) {
      var res = G.runSystem(function (st) {
        var c = chr(id), f = st.flags; f.duelWin = f.duelWin || {};
        if (won) { st.stats.名望 = Math.min(100, st.stats.名望 + 2); if (st.abil) st.abil.武力 = Math.min(100, (st.abil.武力 || 0) + 1); f.duelWin[id] = 1; return { ok: true, message: '單挑擊敗' + c.name + '！名望 +2、武力 +1，對方敬服，可免費延攬。' }; }
        st.stats.名望 = Math.max(0, st.stats.名望 - 1); return { ok: true, message: '敗給' + c.name + '，名望 −1。' };
      }, 0); duelMsg = res && res.message || ''; R();
    } });
  }
  function recruit(id) {
    var res = G.runSystem(function (s) {
      var r = rt(s), f = s.flags; if (!(f.duelWin || {})[id]) return { ok: false, message: '尚未在單挑中擊敗對方。' }; if (f.duelRecM === s.year + ':' + s.month) return { ok: false, message: '本月已延攬過一位。' };
      if (r.list.some(function (x) { return x.id === id; })) return { ok: false, message: '已是你的家臣。' };
      r.list.push({ id: id, loy: 70, kuni: null }); f.duelRecM = s.year + ':' + s.month; delete f.duelWin[id]; return { ok: true, message: chr(id).name + '敬服你的武勇，成為家臣（忠誠 70）。' };
    }, 0); duelMsg = res && res.message || ''; R();
  }
  function drawDuel() {
    var box = $('duel-panel'); if (!box) return; var s = G.getState(), w = s.flags.duelWin || {}, l = pickOps(s), h = '<p>本月挑戰名將（格子戰 1 對 1，可逃亡算平手）：</p>';
    h += l.map(function (id) { var c = chr(id); return '<div style="display:inline-block;border:1px solid #ccc;border-radius:8px;padding:6px 10px;margin:3px"><b>' + esc(c.name) + '</b> 武' + c.武力 + ' 統' + (c.統御 || '-') + '<br>' + (w[id] ? '<button data-dr="' + id + '">免費延攬</button>' : '<button data-dc="' + id + '">單挑</button>') + '</div>'; }).join('');
    Object.keys(w).filter(function (id) { return l.indexOf(id) < 0; }).forEach(function (id) { h += '<div style="display:inline-block;border:1px solid #0a7;border-radius:8px;padding:6px 10px;margin:3px"><b>' + esc(chr(id).name) + '</b>（已敗）<br><button data-dr="' + id + '">免費延攬</button></div>'; });
    h += '<p style="color:#a33;min-height:1.3em">' + esc(duelMsg) + '</p>'; box.innerHTML = h;
    box.querySelectorAll('[data-dc]').forEach(function (b) { b.onclick = function () { challenge(b.dataset.dc); }; });
    box.querySelectorAll('[data-dr]').forEach(function (b) { b.onclick = function () { recruit(b.dataset.dr); }; });
  }
  function build() {
    if ($('bond-card')) return; var ref = $('oni-card');
    [['bond-card', '武將人際關係・結義', 'bond-panel'], ['duel-card', '名將單挑', 'duel-panel']].forEach(function (a) { var sec = document.createElement('section'); sec.className = 'card'; sec.id = a[0]; sec.style.gridColumn = '1/-1'; sec.innerHTML = '<h2>' + a[1] + '</h2><div id="' + a[2] + '"></div>'; if (ref && ref.parentNode) ref.parentNode.insertBefore(sec, ref); else document.body.appendChild(sec); });
  }
  (function hook() {
    var C = window.V7Core; if (!C || !C.prototype || !C.prototype._advanceMonth) { setTimeout(hook, 300); return; }
    if (C.prototype._advanceMonth._bond) return; var orig = C.prototype._advanceMonth;
    C.prototype._advanceMonth = function (months) { var r = orig.apply(this, arguments); try { for (var i = 0; i < (months || 1); i++) monthly(this); } catch (e) { console.error('v7 bonds', e); } return r; };
    C.prototype._advanceMonth._bond = 1;
  })();
  window.V7Bonds = { init: function (game, render) { G = game; R = render; build(); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { drawBonds(); drawDuel(); } catch (e) { console.error(e); } }; drawBonds(); drawDuel(); }, _dbg: { get G() { return G; }, rel: rel, swear: swear, challenge: challenge, recruit: recruit, monthly: function () { monthly(G); } } };
})();
