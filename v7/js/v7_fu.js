/* v8.17 譜代家臣：與主君同鄉同家、或跟了多年的人，成為譜代。譜代不出奔、不被引拔，忠誠不會低於六十，守城更賣力。
 * 規則類別對照《信長之野望・革新》的公開介紹（譜代不會離開）；條件、數值、文字、程式自寫。
 * 狀態：家臣記錄 m.sm 出仕的月、m.fu 譜代、m.owe 連續欠俸的月數；flags.fuY 上次授譜代的年。 */
(function () {
  'use strict';
  var G, R, FLOOR = 60, OLD = 60, NEAR = 12;
  function X() { return V7Nobu._x; }
  function absM(s) { return s.year * 12 + s.month; }
  function chr(id) { return G.getCharacterById(id); }
  function rets(s) { return X().rets(s); }
  /* 同家：出身的主家與主角相同 */
  function kin(m) { var a = V7Ken.homes('player'); return !!m.wed || /^nb_/.test(m.id) || V7Ken.homes(m.id).some(function (h) { return h !== '群雄' && a.indexOf(h) >= 0; }); }
  function yrs(s, m) { return Math.max(0, absM(s) - (m.sm == null ? absM(s) : m.sm)); }
  function is(s, id) { var m = rets(s).filter(function (x) { return x.id === id; })[0]; return !!(m && m.fu); }
  /* 別家的譜代：本來就是那一家出身的人，策反與引拔都難得多 */
  function foe(s, id, f) { return f != null && f >= 0 && V7Ken.homes(id).indexOf(V7Ken.facName(f)) >= 0; }
  function sync(s) { rets(s).forEach(function (m) { if (m.sm == null) m.sm = absM(s) - (m.rk || 0) * 12; if (m.fu && !m.yo && m.loy < FLOOR) m.loy = FLOOR; }); }
  function make(s, m, t) { m.fu = 1; m.loy = Math.max(m.loy, 80); G._pushLog('【家臣】' + chr(m.id).name + t); V7Hyojo.toast(chr(m.id).name + '列為譜代'); }
  function month(s) {
    sync(s); var broke = s.gold < 5; rets(s).forEach(function (m) {
      if (m.yo || !chr(m.id)) return;
      if (m.fu) { m.owe = broke ? (m.owe || 0) + 1 : 0; if (m.owe >= 6) { m.fu = 0; m.owe = 0; m.loy = 40; G._pushLog('【家臣】半年領不到俸祿，' + chr(m.id).name + '交還了譜代的名分。'); } return; }
      var y = yrs(s, m); if (m.loy >= 80 && (y >= OLD || kin(m) && y >= NEAR)) make(s, m, kin(m) ? '與你同出一家，從此列為譜代。' : '跟了你' + Math.floor(y / 12) + '年，從此列為譜代。');
    });
  }
  function why(s, m) { if (m.yo) return '寄騎是主家的人'; if (yrs(s, m) < NEAR) return '出仕要滿一年'; if (X().rk(m) < 2) return '身分要侍大將以上'; if (m.loy < 85) return '忠誠要 85'; if (s.flags.fuY === s.year) return '今年已經授過'; if (s.gold < 200) return '錢不夠（200 貫）'; return ''; }
  function tag(m) { return m.fu ? ' <span class="fu-t">譜代</span>' : ''; }
  function row(s, m) { // 家臣團頁：譜代的進度與授與
    if (m.fu) return '<br><small class="fu-g">譜代：不出奔、不被引拔，忠誠不低於 ' + FLOOR + '；任城主時防衛力 +120</small>'; if (m.yo) return ''; var y = yrs(s, m), n = kin(m) ? NEAR : OLD, w = why(s, m);
    return '<br><small>' + (kin(m) ? '同家出身，' : '') + '再' + (y >= n ? '把忠誠提到 80' : '跟 ' + (n - y) + ' 個月、忠誠 80') + '就成為譜代</small> <button class="btn-primary" data-fu="' + m.id + '"' + (w ? ' disabled' : '') + '>授譜代之列（200 貫）</button>' + (w ? ' <small>' + w + '</small>' : '');
  }
  function give(id) {
    var s = G.state, m = rets(s).filter(function (x) { return x.id === id; })[0]; if (!m || m.fu || why(s, m)) return; s.gold -= 200; s.flags.fuY = s.year; make(s, m, '在眾人面前接過酒盞，列為譜代。');
    rets(s).forEach(function (o) { if (o !== m && !o.fu && !o.yo && X().rk(o) >= X().rk(m)) o.loy = Math.max(0, o.loy - 3); }); V7Retainers.sync(s); R();
    V7Roads.tell('列為譜代', chr(id).name + '把酒喝乾，盞子收進懷裡，沒有還給侍童。「這個，要傳給孩子。」忠誠不會再低於 ' + FLOOR + '。同輩裡還沒列名的人，忠誠 −3。', V7Axis.face(id));
  }
  function init(g, r) {
    G = g; R = r; var st = document.createElement('style'); st.textContent = '.fu-t{display:inline-block;padding:0 6px;border-radius:4px;background:#7a3b1a;color:#fff4dc;font-size:12px;font-weight:700}.fu-g{color:#1c6b46}'; document.head.appendChild(st);
    var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function (n) { var o = am.apply(this, arguments); try { for (var i = 0; i < (n || 1); i++) if (this.state && this.state.flags) month(this.state); } catch (e) { console.error('v7 fu', e); } return o; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-fu]'); if (b && !b.disabled) give(b.dataset.fu); });
    var prev = window.V7AfterRender; window.V7AfterRender = function () { try { if (G.state && G.state.flags) sync(G.state); } catch (e) { console.error('v7 fu', e); } if (prev) prev.apply(this, arguments); };
  }
  window.V7Fu = { init: init, is: is, foe: foe, tag: tag, row: row, _dbg: { kin: kin, why: why, month: month, give: give } };
})();
