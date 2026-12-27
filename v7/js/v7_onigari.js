/* v7.37 降鬼一族系玩法：世代交替（傳承）、交神、迷宮探索、限時討伐。規則與文字皆自寫（只借「玩法」這個概念）。
 * 傳承：結局達成時把成績存成「傳承點」（localStorage tx7_legacy），下一輪新開局自動繼承（能力與貫高加成），代數 +1。
 * 交神：向三位守護神祈願（150 貫），累積神緣，神緣滿 3 得永久加成。
 * 迷宮探索：妖魔城地下迷宮，逐層選門（戰鬥／寶箱／泉／陷阱／奇遇），生命耗盡就撤退失去戰利品；通關後可挑戰城主。
 * 限時討伐：每 3 個月（1、4、7、10 月）發一張討伐令，限 3 個月內攻陷指定妖魔城，成功重賞，逾期罰名望與貫高。 */
(function () {
  'use strict';
  var G, R, msg = '';
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function absM(s) { return s.year * 12 + s.month; }
  var CASTLES = { fox_castle: { n: '狐火城', fl: 3, lv: 1 }, oni_fort: { n: '鬼哭砦', fl: 4, lv: 2 }, eclipse_keep: { n: '蝕月天守', fl: 5, lv: 3 } };
  var GODS = { fire: { n: '燈火神', st: '武藝', d: '守護武勇的燈火之神' }, tide: { n: '潮津神', st: '商才', d: '守護航路與買賣的潮水之神' }, moon: { n: '月華神', st: '名望', d: '守護名聲與緣分的月之神' } };
  function legacy() { try { return JSON.parse(localStorage.getItem('tx7_legacy') || 'null'); } catch (e) { return null; } }
  function saveLegacy(o) { try { localStorage.setItem('tx7_legacy', JSON.stringify(o)); } catch (e) { } }
  function lpOf(s) { var c = s.career || {}; return Math.round((s.stats.武藝 + s.stats.商才 + s.stats.名望) / 10 + (c.merit || 0) / 50 + Object.keys(s.flags.conq || {}).length * 5 + ((s.flags.ret || { list: [] }).list.length) * 2 + ((s.flags.clearedCastles || []).length) * 4 + 10); }
  function legacyTick() {
    var s = G.state; if (!s) return;
    if (s.ending && !s.flags.legacySaved) { var L = legacy() || { gen: 1, lp: 0 }, add = lpOf(s); saveLegacy({ gen: L.gen + 1, lp: Math.min(120, Math.round(L.lp * 0.5 + add)), last: s.ending.name }); s.flags.legacySaved = 1; s.flags.legacyGain = add; }
    if (!s.flags.legacyApplied && s.turn <= 1) {
      var L2 = legacy(); s.flags.legacyApplied = 1;
      if (L2 && L2.lp > 0) { var b = Math.min(10, Math.floor(L2.lp / 8)); ['武藝', '商才', '名望'].forEach(function (k) { s.stats[k] = Math.min(100, s.stats[k] + b); }); s.gold += L2.lp * 10; s.flags.gen = L2.gen; if (G._pushLog) G._pushLog('【傳承】第 ' + L2.gen + ' 代開始。繼承前代（' + (L2.last || '') + '）的聲望：三項能力 +' + b + '、貫高 +' + L2.lp * 10 + '。'); }
    }
  }
  /* 限時討伐 */
  function bounty(core) {
    var s = core.state, f = s.flags; if (f.bounty) { var b = f.bounty; if ((f.clearedCastles || []).indexOf(b.id) >= 0) { s.gold += 400; s.stats.名望 = Math.min(100, s.stats.名望 + 6); if (s.career && s.career.rankLevel >= 1) s.career.merit = (s.career.merit || 0) + 40; core._pushLog('【討伐令】完成「攻陷' + CASTLES[b.id].n + '」！賞金 400 貫、名望 +6' + (s.career && s.career.rankLevel >= 1 ? '、功勳 +40' : '') + '。'); f.bounty = null; f.bountyDone = (f.bountyDone || 0) + 1; } else if (absM(s) > b.due && !b.ok) f.bounty = null; else if (absM(s) > b.due) { s.gold = Math.max(0, s.gold - 100); s.stats.名望 = Math.max(0, s.stats.名望 - 5); core._pushLog('【討伐令】逾期未能攻陷' + CASTLES[b.id].n + '：貫高 −100、名望 −5。'); f.bounty = null; } }
    if (!f.bounty && [1, 4, 7, 10].indexOf(s.month) >= 0) { var left = Object.keys(CASTLES).filter(function (k) { return (f.clearedCastles || []).indexOf(k) < 0 && (!(window.V7Grid2 && 0)); }); if (left.length) { var id = left[0]; f.bounty = { id: id, due: absM(s) + 3 }; core._pushLog('【討伐令】朝廷徵求勇士，三個月內攻陷' + CASTLES[id].n + '。（賞金 400 貫、名望 +6；到寺社「降鬼之道」揭榜，揭了榜才有逾期罰則）'); } }
  }
  /* 交神 */
  function pray(k) {
    var res = G.runSystem(function (s) {
      if (s.gold < 150) return { ok: false, message: '祈願需要 150 貫。' }; s.gold -= 150; var g = GODS[k], f = s.flags; f.gods = f.gods || {}; f.gods[k] = (f.gods[k] || 0) + 1; s.stats[g.st] = Math.min(100, s.stats[g.st] + 2);
      if (f.gods[k] >= 3) { f.gods[k] = 0; s.stats[g.st] = Math.min(100, s.stats[g.st] + 5); if (s.abil) { var ak = g.st === '武藝' ? '武力' : g.st === '商才' ? '政治' : '魅力'; s.abil[ak] = Math.min(100, (s.abil[ak] || 0) + 2); } return { ok: true, message: g.n + '賜下神賜！' + g.st + ' 永久 +5（連同祈願 +2）。' }; }
      return { ok: true, message: '向' + g.n + '祈願，' + (g.st === '武藝' ? '武名' : g.st) + ' +2，神緣 ' + f.gods[k] + '／3。' };
    }, 0); msg = res && res.message || ''; R();
  }
  /* 迷宮 */
  function enter(id) {
    var res = G.runSystem(function (s) {
      var C = CASTLES[id]; if (s.flags.dun) return { ok: false, message: '已在迷宮中。' }; if (s.gold < 100) return { ok: false, message: '探索補給需要 100 貫。' }; s.gold -= 100;
      var hp = Math.round(s.stats.武藝 * 2 + 70 + (s.abil ? (s.abil.統御 || 0) : 0)); s.flags.dun = { id: id, floor: 1, hp: hp, max: hp, loot: 0, log: ['進入' + C.n + '的地下迷宮（−100 貫補給）。'] }; return { ok: true };
    }, 0); msg = res && res.message || ''; R();
  }
  function door(kind) {
    var res = G.runSystem(function (s) {
      var d = s.flags.dun; if (!d) return { ok: false }; var C = CASTLES[d.id], t = kind, L = d.log, p, dm, g;
      if (t === 'fight') { p = Math.max(0.2, Math.min(0.9, 0.35 + s.stats.武藝 / 220 + d.hp / d.max * 0.2 - C.lv * 0.05 - d.floor * 0.02)); if (Math.random() < p) { g = 40 + d.floor * 25 + rnd(40); d.loot += g; L.push('第 ' + d.floor + ' 層：擊退妖物，得戰利品 ' + g + ' 貫。'); } else { dm = 20 + C.lv * 8 + d.floor * 4 + rnd(14); d.hp -= dm; L.push('第 ' + d.floor + ' 層：戰鬥吃虧，生命 −' + dm + '。'); } }
      else if (t === 'chest') { if (Math.random() < 0.55) { g = 70 + d.floor * 30 + rnd(60); d.loot += g; L.push('第 ' + d.floor + ' 層：寶箱！得 ' + g + ' 貫。'); } else { dm = 15 + C.lv * 6; d.hp -= dm; L.push('第 ' + d.floor + ' 層：寶箱有機關，生命 −' + dm + '。'); } }
      else if (t === 'spring') { var hv = Math.round(d.max * 0.3); d.hp = Math.min(d.max, d.hp + hv); L.push('第 ' + d.floor + ' 層：找到靈泉，生命 +' + hv + '。'); }
      else { var r = rnd(3); if (r === 0) { s.stats.名望 = Math.min(100, s.stats.名望 + 1); L.push('第 ' + d.floor + ' 層：奇遇——救出被困的旅人，名望 +1。'); } else if (r === 1) { s.stats.武藝 = Math.min(100, s.stats.武藝 + 1); L.push('第 ' + d.floor + ' 層：奇遇——古壁刻著劍譜，武名 +1。'); } else { dm = 12 + C.lv * 5; d.hp -= dm; L.push('第 ' + d.floor + ' 層：奇遇——踩到毒霧，生命 −' + dm + '。'); } }
      if (d.hp <= 0) { L.push('生命耗盡，被迫撤退，戰利品全失。'); s.flags.dunLast = L.slice(-4); s.flags.dun = null; return { ok: true, message: '撤退！戰利品全失。' }; }
      d.floor++; if (d.floor > C.fl) { d.cleared = true; L.push('地下迷宮通關！可帶著戰利品離開，或直接挑戰城主。'); }
      return { ok: true };
    }, 0); if (res && res.message) msg = res.message; R();
  }
  function leave() { G.runSystem(function (s) { var d = s.flags.dun; if (!d) return { ok: false }; s.gold += d.loot; s.flags.dunLast = d.log.slice(-4).concat(['帶著戰利品 ' + d.loot + ' 貫離開。']); s.flags.dun = null; msg = '帶回戰利品 ' + d.loot + ' 貫。'; return { ok: true }; }, 0); R(); }
  function draw() {
    var box = $('oni-panel'); if (!box) return; var s = G.getState(), f = s.flags, h = '', L = legacy();
    h += '<h3 style="margin:4px 0">世代交替（傳承）</h3><p>目前第 <b>' + (f.gen || 1) + '</b> 代。' + (L ? '下一代將繼承傳承點 <b>' + L.lp + '</b>（新開局自動加成）。' : '達成結局後，成績會化成傳承點，讓下一代的主角起點更高。') + (f.legacyGain ? '　本代成績 +' + f.legacyGain + ' 傳承點。' : '') + '</p>';
    var bt = f.bounty; h += '<h3 style="margin:8px 0 4px">限時討伐令</h3><p>' + (bt ? '朝廷下令：<b>' + esc(CASTLES[bt.id].n) + '</b>，限 ' + Math.max(0, bt.due - absM(s) + 1) + ' 個月內攻陷（賞金 400 貫、名望 +6；逾期罰 100 貫、名望 −5）。' + (bt.ok ? '<b>已揭榜</b>' : '<button class="btn-primary" id="oni-bt">揭榜接令</button>') : '目前沒有討伐令（1、4、7、10 月發布）。') + '　已完成 ' + (f.bountyDone || 0) + ' 件。</p>';
    h += '<h3 style="margin:8px 0 4px">交神</h3><div>' + Object.keys(GODS).map(function (k) { var g = GODS[k]; return '<button data-god="' + k + '" title="' + esc(g.d) + '">' + g.n + '（' + (g.st === '武藝' ? '武名' : g.st) + '）神緣 ' + ((f.gods || {})[k] || 0) + '／3　祈願 150 貫</button> '; }).join('') + '</div>';
    h += '<h3 style="margin:8px 0 4px">迷宮探索</h3>';
    var d = f.dun;
    if (!d) { h += '<p>探索妖魔城地下迷宮（補給 100 貫）：逐層選門，生命耗盡就撤退、戰利品全失。</p>' + Object.keys(CASTLES).map(function (k) { var C = CASTLES[k]; return '<button data-en="' + k + '">' + C.n + '（' + C.fl + ' 層）</button> '; }).join('') + (f.dunLast ? '<div style="font-size:13px;color:#555;margin-top:4px">上次：' + f.dunLast.map(esc).join('／') + '</div>' : ''); }
    else {
      var C = CASTLES[d.id]; h += '<p><b>' + C.n + '地下迷宮</b>　第 ' + Math.min(d.floor, C.fl) + '／' + C.fl + ' 層　生命 <b>' + d.hp + '／' + d.max + '</b>　戰利品 ' + d.loot + ' 貫</p>';
      if (!d.cleared) h += '<p>選一道門：<button data-dr="fight">⚔ 戰鬥之門</button> <button data-dr="chest">🎁 寶箱之門</button> <button data-dr="spring">♨ 靈泉之門</button> <button data-dr="event">❓ 奇遇之門</button></p>';
      else h += '<p>通關！<button class="btn-primary" id="dn-boss">挑戰城主（格子戰）</button> <button id="dn-leave">帶戰利品離開</button></p>';
      if (!d.cleared) h += '<p><button id="dn-leave">放棄並帶戰利品離開</button></p>';
      h += '<div style="font-size:13px;color:#444">' + d.log.slice(-6).map(esc).join('<br>') + '</div>';
    }
    h += '<p style="color:#a33;min-height:1.3em">' + esc(msg) + '</p>'; box.innerHTML = h;
    box.querySelectorAll('button[data-god]').forEach(function (b) { b.onclick = function () { pray(b.dataset.god); }; });
    box.querySelectorAll('button[data-en]').forEach(function (b) { b.onclick = function () { enter(b.dataset.en); }; });
    box.querySelectorAll('button[data-dr]').forEach(function (b) { b.onclick = function () { door(b.dataset.dr); }; });
    var ab = $('oni-bt'); if (ab) ab.onclick = function () { G.state.flags.bounty.ok = 1; G._pushLog('【討伐令】你揭下了榜文。'); draw(); };
    var lv = $('dn-leave'); if (lv) lv.onclick = leave; var bs = $('dn-boss'); if (bs) bs.onclick = function () { leave(); if (window.V7Town) V7Town.openFac('jisha', 'grid2-card'); };
  }
  function build() {
    if ($('oni-card')) return;
    var sec = document.createElement('section'); sec.className = 'card'; sec.id = 'oni-card'; sec.style.gridColumn = '1/-1';
    sec.innerHTML = '<h2>降鬼之道：傳承・交神・迷宮・討伐令</h2><div id="oni-panel"></div>';
    var ref = $('siege-card'); if (ref && ref.parentNode) ref.parentNode.insertBefore(sec, ref); else document.body.appendChild(sec);
  }
  (function hook() {
    var C = window.V7Core; if (!C || !C.prototype || !C.prototype._advanceMonth) { setTimeout(hook, 300); return; }
    if (C.prototype._advanceMonth._oni) return; var orig = C.prototype._advanceMonth;
    C.prototype._advanceMonth = function (months) { var r = orig.apply(this, arguments); try { for (var i = 0; i < (months || 1); i++) bounty(this); } catch (e) { console.error('v7 oni', e); } return r; };
    C.prototype._advanceMonth._oni = 1;
  })();
  window.V7Onigari = { init: function (game, render) { G = game; R = render; build(); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { legacyTick(); draw(); } catch (e) { console.error(e); } }; legacyTick(); draw(); }, _dbg: { get G() { return G; }, bounty: function () { bounty(G); }, legacyTick: legacyTick, CASTLES: CASTLES } };
})();
