/* v7.33 日曆式時間推進（太閤5DX 以「日」為單位推進；v7 本來以月為單位，這裡補上「日」與「過一旬」）。
 * 日數存在 s.flags.travelDays（0～29，和大地圖旅行共用，≥30 自動進下個月）。
 * 介面：城下町 HUD 後面顯示「N 日・上中下旬」與按鈕「過一旬（10 日）」「過一日」。奇數月上旬（1～5 日）標示「評定日」。 */
/* v7.95 自動存檔：另存一格 tx7_auto_v1，不動手動存檔。換旬、評定後、離開網頁時各存一次；打仗、劇情、選主角途中不存。開網頁時讀比較新的那一格。 */
(function () {
  'use strict';
  var KEY = 'tx7_auto_v1', G, last = '';
  function at(k) { try { var x = JSON.parse(localStorage.getItem(k)); return x && x.state ? x : null; } catch (e) { return null; } }
  function busy(s) { return !s || !s.hero || s.ending || V7Map.busy || V7War.busy || V7Siege.busy || V7Campaign.busy || V7Grid2.busy || V7Duel.busy || (window.V7Tabi && V7Tabi.busy) || document.querySelector('#ax-ov,#sc-ov,#dlg-ov,#cp-ov,#zy-ov'); } // 主命現場（#vt-ov）每選完一步狀態就是完整的，可以存
  function save() { var s = G && G.state; if (busy(s)) return false; try { localStorage.setItem(KEY, JSON.stringify({ savedAt: new Date().toISOString(), version: 'auto', state: s })); return true; } catch (e) { return false; } }
  function tick() { var s = G.state, k = s && [s.year, s.month, Math.floor((s.flags.travelDays || 0) / 10), s.flags.hyM].join(); if (k && k !== last && save()) last = k; }
  window.V7Auto = {
    save: save,
    force: function () { try { localStorage.setItem(KEY, JSON.stringify({ savedAt: new Date().toISOString(), version: 'auto', state: G.state })); return true; } catch (e) { return false; } }, // 出陣前：軍議畫面開著也要存
    boot: function (g) { var a = at(KEY), m = at(window.V7Core.SAVE_KEY); if (!a || m && m.savedAt >= a.savedAt) return g.loadFromStorage(); return g.loadFromStorage({ getItem: function () { return localStorage.getItem(KEY); } }); },
    init: function (g) { G = g; var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { tick(); } catch (e) { console.error('v7 auto', e); } }; window.addEventListener('pagehide', save); document.addEventListener('visibilitychange', function () { if (document.hidden) save(); }); }
  };
})();
(function () {
  'use strict';
  var G, R;
  function $(i) { return document.getElementById(i); }
  function xun(d) { return d <= 10 ? '上旬' : d <= 20 ? '中旬' : '下旬'; }
  function pass(n) {
    if (G.state.pendingEventId || G.state.ending) { R(); return; }
    G.advanceDays(n); var ev = G._checkEventTrigger(); if (ev && !G.state.pendingEventId) G.state.pendingEventId = ev.id; else G.checkEnding();
    R();
  }
  function chip() {
    var hud = $('sc-hud'); if (!hud || !G.state) return; var old = $('cal-chip'); if (old) old.remove();  /* 放在 HUD 旁邊（HUD 內容會被城下町重寫） */
    var s = G.state, d = (s.flags.travelDays || 0) + 1, odd = V7Hyojo.meetNow(s), hy = d <= 5 && odd;
    var sp = document.createElement('span'); sp.id = 'cal-chip'; sp.dataset.k = s.month + ':' + (s.flags.travelDays || 0); sp.style.cssText = 'margin-left:8px;white-space:nowrap';
    sp.innerHTML = '<b>' + s.month + '月' + d + '日</b>（' + xun(d) + (hy ? '・' + V7Hyojo.meetName(s) + '日' : '') + '）<button id="cal-1" style="margin-left:4px">過一日</button><button id="cal-10" style="margin-left:2px">過一旬</button>';
    hud.parentNode.insertBefore(sp, hud.nextSibling); /* HUD 收進選單時跟著進去 */
    $('cal-1').onclick = function () { pass(1); }; $('cal-10').onclick = function () { pass(10); };
  }
  window.V7Calendar = { init: function (game, render) { G = game; R = render; var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { chip(); } catch (e) { console.error(e); } }; chip(); setInterval(function () { try { var s = G.state; if (s && $('sc-hud') && (!$('cal-chip') || $('cal-chip').dataset.k !== s.month + ':' + (s.flags.travelDays || 0))) chip(); } catch (e) { } }, 400); }, _dbg: { pass: pass } };
})();
