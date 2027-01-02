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
  /* 生涯路線（商人／忍者／海賊）：和仕官同一套「定期會議→主命→功勳→晉升」，各有階級、月收入與結局 */
  var PATHS = {
    merchant: { n: '商人', meet: '寄合', boss: '商會頭', ladder: [['見習', 0], ['手代', 300], ['番頭', 1500], ['支配人', 4500], ['當主', 10000]], inc: 20, endName: '商都之主', endText: '你的商船與倉庫遍布東海道，大名也要向你借糧借錢。世人稱你為「商都之主」，一紙手形便可左右戰局。', need: function (s) { return s.stats.商才 >= 20 ? '' : '商才需 20 以上（目前 ' + s.stats.商才 + '）'; } },
    ninja: { n: '忍者', meet: '密會', boss: '忍頭', ladder: [['下忍', 0], ['中忍', 300], ['上忍', 1500], ['元締', 4500], ['頭目', 10000]], inc: 12, endName: '影之頭領', endText: '各國的情報都在你手上流轉，連大名也不知道自己的家臣有誰是你的眼線。你成為忍眾的頭領，影子裡的天下之主。', need: function (s) { return s.stats.武藝 >= 20 ? '' : '武名需 20 以上（目前 ' + s.stats.武藝 + '）'; } },
    pirate: { n: '海賊', meet: '船議', boss: '船頭', ladder: [['水夫', 0], ['水夫頭', 300], ['船頭', 1500], ['船大將', 4500], ['頭領', 10000]], inc: 15, endName: '海上之王', endText: '伊勢灣到瀨戶內的航路都插著你的旗，往來商船都要向你繳「帆別錢」。你成了海上之王。', need: function (s) { return s.stats.武藝 >= 20 || s.gold >= 300 ? '' : '武名需 20 以上，或貫高 300 以上'; } }
  };
  function pathOf(s) { var p = s.flags && s.flags.path; return p && p.lv >= 1 ? p : null; }
  function car(s) {
    if (s.career && s.career.rankLevel >= 1) return s.career;
    var p = pathOf(s); if (!p) return null; var P = PATHS[p.id]; p.rankLevel = p.lv; p.rankName = P.ladder[p.lv - 1][0]; p.lordName = P.boss; p.lordId = null; return p;
  }
  var CN_RANK = { '足輕組頭': '伍長', '足輕大將': '都伯', '侍大將': '校尉', '部將': '中郎將', '家老': '長史', '城主': '太守', '浪人': '遊俠' };
  var KL = null; V7Kuni.load().then(function (j) { KL = {}; j.kuni.forEach(function (q) { KL[q.i] = q.land; }); }).catch(function () { });
  function rankShow(s, n) { var k = s.flags && s.flags.kuni; return KL && k != null && KL[k] === 'cn' && CN_RANK[n] ? CN_RANK[n] + '（' + n + '）' : n; }
  function meetName(s) { var p = pathOf(s); return p && !(s.career && s.career.rankLevel >= 1) ? PATHS[p.id].meet : '評定'; }
  /* 忍者與海賊沒有固定會期：頭領隔兩到三個月召集一次，前一個月派人送信。其餘身分逢奇數月 */
  function irreg(s) { var p = pathOf(s); return !!p && p.id !== 'merchant' && !(s.career && s.career.rankLevel >= 1); }
  function callAt(s) { var f = s.flags, n = s.year * 12 + s.month; if (f.callM == null || f.callM < n) f.callM = f.callM == null && s.month % 2 === 1 && !f.hyM ? n : n + 1; return f.callM; }
  function meetNow(s) { return irreg(s) ? callAt(s) === absM(s) : s.month % 2 === 1; }
  function nextCall(s) { if (irreg(s)) s.flags.callM = absM(s) + 2 + Math.floor(Math.random() * 2); }
  function meetWhen(s) { if (!irreg(s)) return '奇數月 1～5 日'; var d = callAt(s) - absM(s); return d <= 0 ? '本月上旬' : d === 1 ? '已送信召集，' + (s.month % 12 + 1) + ' 月 1～5 日' : '不定期，等頭領送信'; }
  function callTick(s) { if (!irreg(s)) return; if (callAt(s) - absM(s) === 1) { var t = '有人在門縫塞了一封短箋：' + PATHS[pathOf(s).id].boss + '召集，' + (s.month % 12 + 1) + ' 月上旬' + meetName(s) + '。'; note(s, t); toast(meetName(s) + '召集：' + (s.month % 12 + 1) + ' 月上旬'); } }
  function pathPromote(s) {
    var p = pathOf(s); if (!p || (s.career && s.career.rankLevel >= 1)) return; var P = PATHS[p.id];
    while (p.lv < P.ladder.length && (p.merit || 0) >= P.ladder[p.lv][1] && (!window.V7Guild || V7Guild.canTop(s, p))) { p.lv++; note(s, '晉升！你成為【' + P.ladder[p.lv - 1][0] + '】（月收入 ' + p.lv * P.inc + ' 貫）'); toast('晉升：' + P.ladder[p.lv - 1][0]); }
  }
  function affSum(s) { var t = 0; Object.keys(s.affinity || {}).forEach(function (k) { t += s.affinity[k] || 0; }); return t; }
  function nConq(s) { return Object.keys((s.flags && s.flags.conq) || {}).length; }
  function nCastle(s) { return ((s.flags && s.flags.clearedCastles) || []).length; }
  /* 主命種類：base 為發令當下的基準值，ok 判斷是否達成 */
  var KINDS = [
    { k: 'gold', min: 1, text: function (m) { return '籌措軍資：兩個月內，手上貫高比現在多 ' + m.goal + ' 貫。'; }, goal: function (s, r) { return 120 + r * 60; }, base: function (s) { return s.gold; }, ok: function (s, m) { return s.gold >= m.base + m.goal; }, merit: 45 },
    { k: 'train', min: 1, text: function (m) { return '鍛鍊武藝：兩個月內，武名提高 ' + m.goal + ' 點。'; }, goal: function (s, r) { return 3; }, base: function (s) { return s.stats.武藝; }, ok: function (s, m) { return s.stats.武藝 >= m.base + m.goal; }, merit: 50 },
    { k: 'fame', min: 1, text: function (m) { return '揚名：兩個月內，名望提高 ' + m.goal + ' 點。'; }, goal: function (s, r) { return 4; }, base: function (s) { return s.stats.名望; }, ok: function (s, m) { return s.stats.名望 >= m.base + m.goal; }, merit: 50 },
    { k: 'bond', min: 2, text: function (m) { return '結交人脈：兩個月內，與人們的好感合計提高 ' + m.goal + '。'; }, goal: function (s, r) { return 12; }, base: affSum, ok: function (s, m) { return affSum(s) >= m.base + m.goal; }, merit: 55 },
    { k: 'castle', min: 3, p: ['samurai', 'pirate'], text: function (m) { return '討妖：兩個月內，攻陷一座妖魔城。'; }, goal: function () { return 1; }, base: nCastle, ok: function (s, m) { return nCastle(s) >= m.base + 1; }, merit: 90 },
    { k: 'siege', min: 4, p: ['samurai'], text: function (m) { return '攻城略地：兩個月內，以攻方身分攻下一座敵城。'; }, goal: function () { return 1; }, base: nConq, ok: function (s, m) { return nConq(s) >= m.base + 1; }, merit: 140 }
  ];
  function kindOf(k) { return KINDS.filter(function (x) { return x.k === k; })[0]; }
  function addMerit(s, n, why) {
    var c = car(s); if (!c) return; c.merit = Math.max(0, (c.merit || 0) + n);
    note(s, (n >= 0 ? '功勳 +' : '功勳 ') + n + '：' + why); pathPromote(s);
  }
  function note(s, t) { var L = s.flags.hyojoLog = s.flags.hyojoLog || []; L.unshift(s.year + '年' + s.month + '月　' + t); if (L.length > 8) L.length = 8; if (G && G._pushLog) G._pushLog('【' + (s.career || pathOf(s) ? meetName(s) : '評定') + '】' + t); }
  function absM(s) { return s.year * 12 + s.month; }

  function issue(s) {
    var c = car(s), r = c.rankLevel, pid = (c === s.career) ? 'samurai' : c.id, pool = KINDS.filter(function (k) { return r >= k.min && (!k.p || k.p.indexOf(pid) >= 0); }), k = pool[rnd(pool.length)];
    var m = { k: k.k, goal: k.goal(s, r), t0: absM(s), due: absM(s) + 2, base: k.base(s), merit: Math.round(k.merit * (1 + (r - 1) * 0.12)) };
    m.text = k.text(m); s.flags.meirei = m; s.flags.propM = null;
    note(s, meetName(s) + '開席。' + (c === s.career ? '主君「' + (c.lordName || '主君') + '」' : PATHS[c.id].boss) + '下達主命：' + m.text + '（完成＋' + m.merit + ' 功勳，限 ' + (s.month + 2 > 12 ? s.month - 10 : s.month + 2) + ' 月底前）');
    toast(meetName(s) + '：新主命\n' + m.text);
  }
  function judge(s) {
    var m = s.flags.meirei; if (!m) return; var k = kindOf(m.k);
    if (k.ok(s, m)) { if (window.V7Rissin) V7Rissin.note(s, 'mission'); if (window.V7Jinya) V7Jinya.give(s, 1, '主命達成'); addMerit(s, m.merit, '完成主命「' + m.text.split('：')[0] + '」'); s.flags.meireiDone = (s.flags.meireiDone || 0) + 1; s.flags.meirei = null; toast('主命完成！功勳 +' + m.merit); }
    else if (absM(s) > m.due) { var c = car(s); addMerit(s, -15, '主命逾期「' + m.text.split('：')[0] + '」'); if (c.lordId && s.affinity) s.affinity[c.lordId] = Math.max(0, (s.affinity[c.lordId] || 0) - 3); s.flags.meirei = null; toast('主命逾期：功勳 −15、主君好感 −3'); }
  }
  function monthTick(core) {
    var s = core.state; if (!car(s)) return;
    var pp = pathOf(s); if (pp && !(s.career && s.career.rankLevel >= 1)) { var inc = pp.lv * PATHS[pp.id].inc; s.gold += inc; note(s, '本月收入 +' + inc + ' 貫'); }
    /* v7.40：會議與主命改由 v7_axis.js 進行 */
  }
  /* 通知：最多同時三則，其餘排隊；疊在畫面上方一小欄，不擋按鈕 */
  var TQ = [];
  function toast(t) { if (TQ[TQ.length - 1] !== t) TQ.push(t); if (TQ.length > 12) TQ.splice(0, TQ.length - 12); pump(); }
  function pump() {
    var box = $('hj-tb'); if (!box) { box = document.createElement('div'); box.id = 'hj-tb'; box.style.cssText = 'position:fixed;left:50%;' + (innerWidth < 700 ? 'bottom:72px;' : 'top:64px;') + 'transform:translateX(-50%);z-index:8000;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;width:max-content;max-width:88vw'; document.body.appendChild(box); }
    while (TQ.length && box.children.length < 3) { var d = document.createElement('div'); d.className = 'hj-toast'; d.style.cssText = 'background:#2a1c05f0;color:#ffe9b0;border:1px solid #d9b45a;border-radius:8px;padding:6px 16px;font:700 15px/1.45 "Microsoft JhengHei",sans-serif;white-space:pre-line;text-align:center;transition:opacity .4s'; d.textContent = TQ.shift(); box.appendChild(d); (function (d) { var ms = TQ.length > 2 ? 1500 : 2400; setTimeout(function () { d.style.opacity = 0; }, ms); setTimeout(function () { d.remove(); pump(); }, ms + 420); })(d); }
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
    if (!c) { box.innerHTML = '<p>你還沒有身分。到「城」仕官成為家臣，或到「酒場」加入商人、忍者、海賊的路線，之後會有會議與主命：評定、寄合在奇數月，密會、船議由頭領不定期召集。</p>'; return; }
    var m = s.flags.meirei, h = '<p>身分：<b>' + esc(rankShow(s, c.rankName || '')) + '</b>　功勳 <b>' + (c.merit || 0) + '</b>　主君：' + esc(c.lordName || '') + '　（' + meetName(s) + '：' + meetWhen(s) + '）</p>';
    if (m) { var left = m.due - absM(s); h += '<div style="border:2px solid #d9b45a;border-radius:8px;padding:8px;background:#fff8e6"><b>現任主命</b>：' + esc(m.text) + '<br>報酬：功勳 +' + m.merit + '　剩餘 ' + Math.max(0, left + 1) + ' 個月（逾期功勳 −15）</div>'; }
    else h += '<p>目前沒有主命。下次' + meetName(s) + '會下達新主命。</p>';
    var did = s.flags.propM === absM(s);
    h += '<p><button class="btn-primary" id="hj-prop"' + (did ? ' disabled' : '') + '>在' + meetName(s) + '提案（智力＋政治決定採納率）</button> ' + (did ? '本月已提案。' : '') + '</p>';
    h += '<p style="font-size:13px;color:#555">已完成主命 ' + (s.flags.meireiDone || 0) + ' 件。' + ((s.flags.hyojoLog || []).length ? '<br>' + (s.flags.hyojoLog || []).map(esc).join('<br>') : '') + '</p>';
    box.innerHTML = h; var b = $('hj-prop'); if (b) b.onclick = propose;
  }
  function joinPath(id) {
    var P = PATHS[id], res = G.runSystem(function (st) {
      if (st.career && st.career.rankLevel >= 1) return { ok: false, message: '你已經仕官，不能再走別的路線。' };
      if (st.flags.path && st.flags.path.lv >= 1) return { ok: false, message: '你已經選了路線。' };
      var why = P.need(st); if (why) return { ok: false, message: '條件不足：' + why };
      if (id === 'merchant') { if (st.gold < 100) return { ok: false, message: '入會金需要 100 貫。' }; st.gold -= 100; }
      st.flags.path = { id: id, lv: 1, merit: 0, home: st.flags.kuni || 0 }; note(st, '加入' + P.n + '路線，成為【' + P.ladder[0][0] + '】'); return { ok: true, message: '你成為' + P.ladder[0][0] + '，每月有收入，' + (id === 'merchant' ? '奇數月' : '頭領不定期召集') + P.meet + '，下達主命。' };
    }, 0);
    pathMsg = res && res.message || ''; R();
  }
  var pathMsg = '';
  function drawPath() {
    var box = $('path-panel'); if (!box) return; var s = G.getState(), p = pathOf(s), sam = s.career && s.career.rankLevel >= 1, h = '';
    if (sam) h = '<p>你已仕官為【' + esc(s.career.rankName) + '】，走武士（仕官）路線。</p>';
    else if (p) { var P = PATHS[p.id]; h = '<p>目前路線：<b>' + P.n + '</b>　階級：<b>' + esc(P.ladder[p.lv - 1][0]) + '</b>　功勳 ' + (p.merit || 0) + (p.lv < P.ladder.length ? '（下一階【' + esc(P.ladder[p.lv][0]) + '】需 ' + P.ladder[p.lv][1] + '）' : '（最高階；功勳 1400 達成結局）') + '　月收入 ' + p.lv * P.inc + ' 貫</p><p>階級：' + P.ladder.map(function (x, i) { return (i + 1 === p.lv ? '<b>' : '') + esc(x[0]) + (i + 1 === p.lv ? '</b>' : ''); }).join(' → ') + '</p>'; }
    else {
      h = '<p>選一條生涯路線（只能選一條；仕官武士請到「城」）。每條路線有自己的階級、月收入、定期會議與結局。</p>';
      Object.keys(PATHS).forEach(function (id) { var P = PATHS[id], why = P.need(s); h += '<div style="border:1px solid #ccb;border-radius:8px;padding:6px 10px;margin:6px 0"><b>' + P.n + '</b>　' + P.ladder.map(function (x) { return esc(x[0]); }).join(' → ') + '<br><small>月收入 ' + P.inc + '×階級；' + P.meet + (id === 'merchant' ? '在奇數月' : '不定期召集') + '；結局「' + esc(P.endName) + '」' + (id === 'merchant' ? '；入會金 100 貫' : '') + '</small><br><button class="btn-primary" data-pj="' + id + '"' + (why ? ' disabled' : '') + '>加入' + P.n + '</button> ' + (why ? '<small style="color:#a33">' + esc(why) + '</small>' : '') + '</div>'; });
    }
    h += '<p style="color:#a33;min-height:1.3em">' + esc(pathMsg) + '</p>'; box.innerHTML = h;
    box.querySelectorAll('button[data-pj]').forEach(function (b) { b.onclick = function () { joinPath(b.dataset.pj); }; });
  }
  function build() {
    if (!$('path-card')) { var sc = document.createElement('section'); sc.className = 'card'; sc.id = 'path-card'; sc.style.gridColumn = '1/-1'; sc.innerHTML = '<h2>生涯路線（商人・忍者・海賊）</h2><div id="path-panel"></div>'; var rf = $('siege-card'); if (rf && rf.parentNode) rf.parentNode.insertBefore(sc, rf); else document.body.appendChild(sc); }
    if ($('hyojo-card')) return;
    var sec = document.createElement('section'); sec.className = 'card'; sec.id = 'hyojo-card'; sec.style.gridColumn = '1/-1';
    sec.innerHTML = '<h2>評定與主命</h2><div id="hyojo-panel"></div>';
    var ref = $('siege-card'); if (ref && ref.parentNode) ref.parentNode.insertBefore(sec, ref); else document.body.appendChild(sec);
  }
  (function hook() {
    var C = window.V7Core; if (!C || !C.prototype || !C.prototype._advanceMonth) { setTimeout(hook, 300); return; }
    if (C.prototype._advanceMonth._hyojo) return;
    var orig = C.prototype._advanceMonth;
    C.prototype._advanceMonth = function (months) { var r = orig.apply(this, arguments); try { for (var i = 0; i < (months || 1); i++) monthTick(this); callTick(this.state); } catch (e) { console.error('v7 hyojo', e); } return r; };
    C.prototype._advanceMonth._hyojo = 1;
  })();
  window.V7Hyojo = { PATHS: PATHS,
    init: function (game, render) { G = game; R = render; build(); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { var s = G.state; drawPath(); } catch (e) { console.error(e); } }; drawPath(); },
    car: function (s) { return car(s); }, irreg: irreg, meetNow: meetNow, nextCall: nextCall, meetWhen: meetWhen, pathOf: function (s) { return pathOf(s); }, meetName: function (s) { return meetName(s); }, addMerit: function (s, n, w) { addMerit(s, n, w); }, rankShow: function (s, n) { return rankShow(s, n); }, toast: function (t) { toast(t); }, PATHS: PATHS,
    _dbg: { get G() { return G; }, issue: function () { issue(G.state); }, tick: function () { monthTick(G); }, KINDS: KINDS }
  };
})();
