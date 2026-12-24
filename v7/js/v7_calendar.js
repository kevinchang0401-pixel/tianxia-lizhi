/* v7.33 日曆式時間推進（太閤5DX 以「日」為單位推進；v7 本來以月為單位，這裡補上「日」與「過一旬」）。
 * 日數存在 s.flags.travelDays（0～29，和大地圖旅行共用，≥30 自動進下個月）。
 * 介面：城下町 HUD 後面顯示「N 日・上中下旬」與按鈕「過一旬（10 日）」「過一日」。奇數月上旬（1～5 日）標示「評定日」。 */
(function () {
  'use strict';
  var G, R;
  function $(i) { return document.getElementById(i); }
  function xun(d) { return d <= 10 ? '上旬' : d <= 20 ? '中旬' : '下旬'; }
  function pass(n) {
    var res = G.runSystem(function (s) {
      var f = s.flags, tot = (f.travelDays || 0) + n; f.travelDays = tot % 30; s._calMonths = Math.floor(tot / 30); return { ok: true };
    }, 0);
    if (res && res.ok === false) { R(); return; }
    var s2 = G.state, m = s2._calMonths || 0; delete s2._calMonths;
    if (m > 0) G.runSystem(function () { return { ok: true }; }, m);
    R();
  }
  function chip() {
    var hud = $('sc-hud'); if (!hud || !G.state) return; var old = $('cal-chip'); if (old) old.remove();  /* 放在 HUD 旁邊（HUD 內容會被城下町重寫） */
    var s = G.state, d = (s.flags.travelDays || 0) + 1, odd = s.month % 2 === 1, hy = d <= 5 && odd;
    var sp = document.createElement('span'); sp.id = 'cal-chip'; sp.dataset.k = s.month + ':' + (s.flags.travelDays || 0); sp.style.cssText = 'margin-left:8px;white-space:nowrap';
    sp.innerHTML = '<b>' + s.month + '月' + d + '日</b>（' + xun(d) + (hy ? '・評定日' : '') + '）<button id="cal-1" style="margin-left:4px">過一日</button><button id="cal-10" style="margin-left:2px">過一旬</button>';
    hud.parentNode.insertBefore(sp, hud.nextSibling);
    $('cal-1').onclick = function () { pass(1); }; $('cal-10').onclick = function () { pass(10); };
  }
  window.V7Calendar = { init: function (game, render) { G = game; R = render; var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { chip(); } catch (e) { console.error(e); } }; chip(); setInterval(function () { try { var s = G.state; if (s && $('sc-hud') && (!$('cal-chip') || $('cal-chip').dataset.k !== s.month + ':' + (s.flags.travelDays || 0))) chip(); } catch (e) { } }, 400); }, _dbg: { pass: pass } };
})();
