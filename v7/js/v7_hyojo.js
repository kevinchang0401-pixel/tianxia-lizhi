/* v7.25 評定與主命（對應太閤5DX 的「評定→主命→功勳→晉升」主軸；規則與文字皆自寫）。
 * 仕官後（career.rankLevel>=1）：奇數月開評定，主君下達一件主命，限 2 個月內完成；完成得功勳，逾期扣功勳與好感。
 * 評定席上可「提案」（智力＋政治決定採納率，採納加功勳）。城（評定間）有「評定・主命」面板。
 * 狀態：s.flags.meirei = {id, text, t0, due, base, merit, kind}；s.flags.hyojoLog 近期紀錄；s.flags.propM 該次評定已提案的月份。 */
(function () {
  'use strict';
  var G, R;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function car(s) { return s.career && s.career.rankLevel >= 1 ? s.career : null; }
  function affSum(s) { var t = 0; Object.keys(s.affinity || {}).forEach(function (k) { t += s.affinity[k] || 0; }); return t; }
  function nConq(s) { return Object.keys((s.flags && s.flags.conq) || {}).length; }
  function nCastle(s) { return ((s.flags && s.flags.clearedCastles) || []).length; }
  /* 主命種類：base 為發令當下的基準值，ok 判斷是否達成 */
  var KINDS = [
    { k: 'gold', min: 1, text: function (m) { return '籌措軍資：兩個月內，手上貫高比現在多 ' + m.goal + ' 貫。'; }, goal: function (s, r) { return 120 + r * 60; }, base: function (s) { return s.gold; }, ok: function (s, m) { return s.gold >= m.base + m.goal; }, merit: 45 },
    { k: 'train', min: 1, text: function (m) { return '鍛鍊武藝：兩個月內，武藝提高 ' + m.goal + ' 點。'; }, goal: function (s, r) { return 3; }, base: function (s) { return s.stats.武藝; }, ok: function (s, m) { return s.stats.武藝 >= m.base + m.goal; }, merit: 50 },
    { k: 'fame', min: 1, text: function (m) { return '揚名：兩個月內，名望提高 ' + m.goal + ' 點。'; }, goal: function (s, r) { return 4; }, base: function (s) { return s.stats.名望; }, ok: function (s, m) { return s.stats.名望 >= m.base + m.goal; }, merit: 50 },
    { k: 'bond', min: 2, text: function (m) { return '結交人脈：兩個月內，與人們的好感合計提高 ' + m.goal + '。'; }, goal: function (s, r) { return 12; }, base: affSum, ok: function (s, m) { return affSum(s) >= m.base + m.goal; }, merit: 55 },
    { k: 'castle', min: 3, text: function (m) { return '討妖：兩個月內，攻陷一座妖魔城。'; }, goal: function () { return 1; }, base: nCastle, ok: function (s, m) { return nCastle(s) >= m.base + 1; }, merit: 90 },
    { k: 'siege', min: 4, text: function (m) { return '攻城略地：兩個月內，以攻方身分攻下一座敵城。'; }, goal: function () { return 1; }, base: nConq, ok: function (s, m) { return nConq(s) >= m.base + 1; }, merit: 140 }
  ];
  function kindOf(k) { return KINDS.filter(function (x) { return x.k === k; })[0]; }
  function addMerit(s, n, why) {
    var c = car(s); if (!c) return; c.merit = Math.max(0, (c.merit || 0) + n);
    note(s, (n >= 0 ? '功勳 +' : '功勳 ') + n + '：' + why);
  }
  function note(s, t) { var L = s.flags.hyojoLog = s.flags.hyojoLog || []; L.unshift(s.year + '年' + s.month + '月　' + t); if (L.length > 8) L.length = 8; if (G && G._pushLog) G._pushLog('【評定】' + t); }
  function absM(s) { return s.year * 12 + s.month; }

  function issue(s) {
    var c = car(s), r = c.rankLevel, pool = KINDS.filter(function (k) { return r >= k.min; }), k = pool[rnd(pool.length)];
    var m = { k: k.k, goal: k.goal(s, r), t0: absM(s), due: absM(s) + 2, base: k.base(s), merit: Math.round(k.merit * (1 + (r - 1) * 0.12)) };
    m.text = k.text(m); s.flags.meirei = m; s.flags.propM = null;
    note(s, '評定開席。主君「' + (c.lordName || '主君') + '」下達主命：' + m.text + '（完成＋' + m.merit + ' 功勳，限 ' + (s.month + 2 > 12 ? s.month - 10 : s.month + 2) + ' 月底前）');
    toast('評定：新主命\n' + m.text);
  }
  function judge(s) {
    var m = s.flags.meirei; if (!m) return; var k = kindOf(m.k);
    if (k.ok(s, m)) { addMerit(s, m.merit, '完成主命「' + m.text.split('：')[0] + '」'); s.flags.meireiDone = (s.flags.meireiDone || 0) + 1; s.flags.meirei = null; toast('主命完成！功勳 +' + m.merit); }
    else if (absM(s) > m.due) { var c = car(s); addMerit(s, -15, '主命逾期「' + m.text.split('：')[0] + '」'); if (c.lordId && s.affinity) s.affinity[c.lordId] = Math.max(0, (s.affinity[c.lordId] || 0) - 3); s.flags.meirei = null; toast('主命逾期：功勳 −15、主君好感 −3'); }
  }
  function monthTick(core) {
    var s = core.state; if (!car(s)) return;
    judge(s);
    if (s.month % 2 === 1 && !s.flags.meirei) issue(s);
  }
  function toast(t) {
    var sc = $('scene-card') || document.body, d = document.createElement('div');
    d.className = 'hj-toast'; d.style.cssText = 'position:fixed;left:50%;top:' + (18 + document.querySelectorAll('.hj-toast').length * 11) + '%;transform:translateX(-50%);z-index:8000;background:#2a1c05f0;color:#ffe9b0;border:2px solid #d9b45a;border-radius:10px;padding:10px 20px;font:700 16px "Microsoft JhengHei",sans-serif;white-space:pre-line;text-align:center;max-width:90vw;transition:opacity .6s';
    d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.style.opacity = 0; }, 2600); setTimeout(function () { d.remove(); }, 3300);
  }
  function propose() {
    var s = G.getState(), c = car(s); if (!c) return; if (s.flags.propM === absM(s)) return;
    var ab = s.abil || {}, p = Math.min(0.9, ((ab.智力 || 40) + (ab.政治 || 40)) / 200 + 0.05);
    G.runSystem(function (st) {
      st.flags.propM = st.year * 12 + st.month;
      if (Math.random() < p) { var n = 20 + c.rankLevel * 4; addMerit(st, n, '評定席提案被主君採納'); return { ok: true, message: '提案被採納！功勳 +' + n + '。' }; }
      return { ok: true, message: '提案未被採納，主君沒有表態。' };
    }, 0);
    R();
  }
  function draw() {
    var box = $('hyojo-panel'); if (!box) return; var s = G.getState(), c = car(s);
    if (!c) { box.innerHTML = '<p>你還沒有仕官，評定只對家臣開放。先到「仕官・晉升」投效大名，成為足輕後，每逢奇數月會有評定與主命。</p>'; return; }
    var m = s.flags.meirei, h = '<p>身分：<b>' + esc(c.rankName || '') + '</b>　功勳 <b>' + (c.merit || 0) + '</b>　主君：' + esc(c.lordName || '') + '　（奇數月評定）</p>';
    if (m) { var left = m.due - absM(s); h += '<div style="border:2px solid #d9b45a;border-radius:8px;padding:8px;background:#fff8e6"><b>現任主命</b>：' + esc(m.text) + '<br>報酬：功勳 +' + m.merit + '　剩餘 ' + Math.max(0, left + 1) + ' 個月（逾期功勳 −15）</div>'; }
    else h += '<p>目前沒有主命。下個奇數月的評定會下達新主命。</p>';
    var did = s.flags.propM === absM(s);
    h += '<p><button class="btn-primary" id="hj-prop"' + (did ? ' disabled' : '') + '>在評定席提案（智力＋政治決定採納率）</button> ' + (did ? '本月已提案。' : '') + '</p>';
    h += '<p style="font-size:13px;color:#555">已完成主命 ' + (s.flags.meireiDone || 0) + ' 件。' + ((s.flags.hyojoLog || []).length ? '<br>' + (s.flags.hyojoLog || []).map(esc).join('<br>') : '') + '</p>';
    box.innerHTML = h; var b = $('hj-prop'); if (b) b.onclick = propose;
  }
  function build() {
    if ($('hyojo-card')) return;
    var sec = document.createElement('section'); sec.className = 'card'; sec.id = 'hyojo-card'; sec.style.gridColumn = '1/-1';
    sec.innerHTML = '<h2>評定與主命</h2><div id="hyojo-panel"></div>';
    var ref = $('siege-card'); if (ref && ref.parentNode) ref.parentNode.insertBefore(sec, ref); else document.body.appendChild(sec);
  }
  (function hook() {
    var C = window.V7Core; if (!C || !C.prototype || !C.prototype._advanceMonth) { setTimeout(hook, 300); return; }
    if (C.prototype._advanceMonth._hyojo) return;
    var orig = C.prototype._advanceMonth;
    C.prototype._advanceMonth = function (months) { var r = orig.apply(this, arguments); try { for (var i = 0; i < (months || 1); i++) monthTick(this); } catch (e) { console.error('v7 hyojo', e); } return r; };
    C.prototype._advanceMonth._hyojo = 1;
  })();
  window.V7Hyojo = {
    init: function (game, render) { G = game; R = render; build(); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { var s = G.state; if (s && car(s) && s.flags.meirei) { var k = kindOf(s.flags.meirei.k); if (k && k.ok(s, s.flags.meirei)) { judge(s); } } draw(); } catch (e) { console.error(e); } }; draw(); },
    _dbg: { get G() { return G; }, issue: function () { issue(G.state); }, tick: function () { monthTick(G); }, KINDS: KINDS }
  };
})();
