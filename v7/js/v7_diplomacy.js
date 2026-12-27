/* v7.28 外交與勢力戰報（對應太閤5DX 的勢力、外交關係、同盟、出兵理由；規則與文字皆自寫）。
 * 資料：data/v7_kuni.json 的 fac（勢力）與 kuni（國）、roads（街道）。狀態都放 s.flags：
 *   dipl = { rel:{勢力:-100..100}, ally:{勢力:1}, log:[…], infamy:n }；facOv = { 國id: 勢力 }（勢力戰爭造成的易主）。
 * 每月：關係向 0 緩和 1 點；兩勢力相鄰就可能開戰，依領國數決勝，輸家丟一國，寫進戰報。
 * 出兵理由：以攻方攻下敵城時，若對方是同盟→背盟（關係 −60、名望 −8、惡名 +10）；若關係 ≥ −20（對方沒有惹你）→無故出兵（惡名 +5、名望 −3）；敵對（< −20）則有正當理由。 */
(function () {
  'use strict';
  var G, R, K = null, W = null, lastMsg = '', CREST = { 1: 'crest_shiodou', 2: 'crest_sakuraho', 3: 'crest_endan', 4: 'crest_genfu', 5: 'crest_shimokage' }; /* 降鬼七家家紋（Gemini 圖，v6 同款） */
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function load() {
    if (K) return Promise.resolve();
    return Promise.all([V7Kuni.load(), fetch('./data/v7_worldmap.json').then(function (r) { return r.json(); })]).then(function (a) { K = a[0]; W = a[1];  });
  }
  function dp(s) {
    var f = s.flags, d = f.dipl;
    if (!d) { d = f.dipl = { rel: {}, base: {}, ally: {}, log: [], infamy: 0 }; if (K) K.fac.forEach(function (x, i) { if (i === 0) return; var t = x.dip || ''; d.rel[i] = d.base[i] = t.indexOf('友好') === 0 ? 35 : t.indexOf('敵') === 0 ? -45 : 0; }); }
    return d;
  }
  function ovr(s, q) { var o = s.flags.facOv; return o && o[q.i] != null ? o[q.i] : q.f; }
  function conqd(s, q) { return s.flags.conq && s.flags.conq[q.i]; }
  function owns(s, f) { return K.kuni.filter(function (q) { return !conqd(s, q) && ovr(s, q) === f; }); }
  function me(s) { return V7Kuni.myFac(s); }
  function relOf(s, f) { return dp(s).rel[f] || 0; }
  function attitude(r) { return r >= 60 ? '親密' : r >= 30 ? '友好' : r > -20 ? '中立' : r > -50 ? '疏遠' : '敵對'; }
  function logIt(s, t) { var L = dp(s).log; L.unshift(s.year + '年' + s.month + '月　' + t); if (L.length > 12) L.length = 12; }

  function warTick(core) {
    var s = core.state; if (!K) return; var d = dp(s);
    Object.keys(d.rel).forEach(function (f) { var v = d.rel[f], b = d.base[f] || 0; if (d.ally[f]) return; if (v > b) d.rel[f] = v - 1; else if (v < b) d.rel[f] = v + 1; });
    // v7.41：開戰與易主改由 v7_roads.js 的行軍、圍城決定
  }
  function ev(e) {
    var d = e.detail || {}; if (!d.won || d.role !== 'atk' || !d.core || !K) return;
    var s = d.core.state, ki = d.kuni != null ? d.kuni : W && W.siegeKuni && W.siegeKuni[d.mapId]; if (ki == null || !K.by[ki]) return;
    var q = K.by[ki], f = d.from != null ? d.from : ovr(s, q), D = dp(s), msg;
    if (f === me(s) || f < 0) return;
    if (D.ally[f]) { delete D.ally[f]; D.rel[f] = -60; s.stats.名望 = Math.max(0, s.stats.名望 - 8); D.infamy += 10; msg = '背棄與 ' + K.fac[f].n + ' 的同盟攻下 ' + q.n + '國！關係 −60、名望 −8、惡名 +10'; }
    else if (window.V7Life && V7Life.just(s, f)) { D.rel[f] = (D.rel[f] || 0) - 10; msg = '奉治罰綸旨攻下 ' + K.fac[f].n + ' 的 ' + q.n + '國，名正言順'; }
    else if ((D.rel[f] || 0) >= -20) { D.infamy += 5; s.stats.名望 = Math.max(0, s.stats.名望 - 3); D.rel[f] = (D.rel[f] || 0) - 15; msg = '無故出兵攻下 ' + K.fac[f].n + ' 的 ' + q.n + '國，惡名 +5、名望 −3、關係 −15'; }
    else { D.rel[f] -= 10; msg = '以對方敵對為由攻下 ' + K.fac[f].n + ' 的 ' + q.n + '國（出兵有理，無惡名）'; }
    logIt(s, msg); if (d.core._pushLog) d.core._pushLog('【外交】' + msg);
    if (R) R();
  }
  function act(kind, f) {
    var s0 = G.getState(), rank = (s0.career && s0.career.rankLevel) || 0, ab = s0.abil || {};
    var res = G.runSystem(function (s) {
      var d = dp(s), nm = K.fac[f].n;
      if (kind === 'gift') { if (s.gold < 100) return { ok: false, message: '貫高不足 100。' }; s.gold -= 100; d.rel[f] = Math.min(100, (d.rel[f] || 0) + 8 + Math.floor((ab.外交 || 30) / 25)); logIt(s, '贈禮給 ' + nm + '，關係提升。'); return { ok: true, message: '贈禮給 ' + nm + '（−100 貫），關係 +' + (8 + Math.floor((ab.外交 || 30) / 25)) + '。' }; }
      if (kind === 'ally') {
        if (rank < 3) return { ok: false, message: '身分至少要足輕大將才能談同盟。' }; if (d.ally[f]) return { ok: false, message: '已是同盟。' }; if ((d.rel[f] || 0) < 30) return { ok: false, message: '關係要先到 30 以上（友好）。' };
        if (s.gold < 200) return { ok: false, message: '同盟聘禮需要 200 貫。' }; s.gold -= 200;
        var p = Math.min(0.9, (d.rel[f] / 100) * 0.7 + (ab.外交 || 30) / 250 + 0.1);
        if (Math.random() < p) { d.ally[f] = 1; logIt(s, '與 ' + nm + ' 締結同盟！'); return { ok: true, message: '同盟成立！（出兵攻打盟友會被視為背盟）' }; }
        d.rel[f] -= 5; return { ok: true, message: nm + ' 婉拒了同盟（聘禮 200 貫不退）。' };
      }
      if (kind === 'break') { delete d.ally[f]; d.rel[f] = (d.rel[f] || 0) - 20; logIt(s, '解除與 ' + nm + ' 的同盟。'); return { ok: true, message: '同盟已解除，關係 −20。' }; }
      return { ok: false };
    }, 0);
    lastMsg = res && res.message || '';
    R(); if (res && res.ok) audience(f, lastMsg);
  }
  function audience(f, msg) { // v8.37 上門拜見：看得到兩邊的人和結果
    var old = $('dp-au'); if (old) old.remove(); var lid = V7Kuni.lordOf(f), l = lid && G.getCharacterById(lid), o = document.createElement('div'); o.id = 'dp-au';
    var fig = function (src, n, side) { return '<figure style="position:absolute;bottom:30%;' + side + ':4%;width:42%;margin:0;text-align:center"><img src="' + esc(V7Pic.cut(src || '../assets/art2/hero/m_samurai_sengoku.webp')) + '" alt="" style="width:100%;height:34vh;object-fit:contain;object-position:bottom"><figcaption style="font-size:17px;color:#f6e7b8">' + esc(n) + '</figcaption></figure>'; };
    o.style.cssText = 'position:fixed;inset:0;z-index:90;background:linear-gradient(rgba(20,12,6,.35),rgba(20,12,6,.85)),url(../assets/art2/bg/bg_council_jp.webp) center/cover';
    o.innerHTML = fig(V7Axis.face(V7Hero.cid()), V7Hero.name() + '（使者）', 'left') + fig(lid && V7Axis.face(lid), l && l.name || K.fac[f].n, 'right') + '<div style="position:absolute;left:5%;right:5%;bottom:8%;background:#fff8e6;color:#222;border:3px solid #8a5a2a;border-radius:10px;padding:14px;font-size:17px;text-align:center">' + esc(msg) + '<br><button style="margin-top:8px;padding:8px 28px;font-size:16px">告退</button></div>';
    o.querySelector('button').onclick = function () { o.remove(); }; document.body.appendChild(o);
  }
  var showFar = false;
  function draw() {
    var box = $('dipl-panel'); if (!box || !K) return; var s = G.state, d = dp(s), h = '', rank = (s.career && s.career.rankLevel) || 0;
    h += '<p>惡名 <b>' + d.infamy + '</b>　（無故出兵、背盟會累積惡名；身分晉升以名望與功勳為主）　同盟：' + (Object.keys(d.ally).map(function (f) { return esc(K.fac[f].n); }).join('、') || '無') + '</p>';
    h += '<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;font-size:14px"><tr style="background:#eee"><th>勢力</th><th>領國</th><th>關係</th><th>操作</th></tr>';
    var ld = (K.by[s.flags.kuni || 0] || {}).land, far = 0; K.fac.map(function (x, f) { return [x, f, owns(s, f).length]; }).sort(function (a, b) { return b[2] - a[2]; }).forEach(function (z) { // 只列同一片土地上的勢力，領國多的在前；隔海的收起來
      var x = z[0], f = z[1], n = z[2]; if (x.hide || f === me(s) || !n && !d.ally[f]) return; if (n && !owns(s, f).some(function (q) { return (K.by[q.i != null ? q.i : q] || {}).land === ld; })) { far++; if (V7Era.on(s) || !showFar) return; } var r = relOf(s, f), ally = d.ally[f];
      h += '<tr style="border-top:1px solid #ddd"><td style="min-width:220px">' + V7Mon.html(x, 34) + ' ' + '<b style="color:' + x.c + '">' + esc(x.n) + '</b>' + (n === 0 ? '（無領國）' : '') + '<br>' + (V7Axis.face(V7Kuni.lordOf(f)) ? '<span style="float:left;margin-right:8px">' + V7Pic.face(V7Axis.face(V7Kuni.lordOf(f)), 46) + '</span>' : '') + '<small>家主 ' + esc((V7Kuni.lordOf(f) && (G.getCharacterById(V7Kuni.lordOf(f)) || {}).name) || x.lord || '') + (x.per ? '・' + esc(x.per) : '') + (x.motto ? '<br>「' + esc(x.motto) + '」' : '') + '</small></td><td style="text-align:center">' + n + '</td><td style="text-align:center">' + attitude(r) + ' ' + r + (ally ? ' ★同盟' : '') + '</td><td>' +
        (n ? '<button data-dp="gift" data-f="' + f + '">贈禮 100 貫</button> ' + (ally ? '<button data-dp="break" data-f="' + f + '">解盟</button>' : '<button data-dp="ally" data-f="' + f + '"' + (rank >= 3 ? '' : ' disabled title="需足輕大將以上"') + '>提議同盟</button>') : '') + '</td></tr>';
    });
    h += '</table></div>' + (far && !V7Era.on(s) ? '<p><button id="dp-far">' + (showFar ? '收起' : '列出') + '海外的 ' + far + ' 家勢力</button></p>' : '') + '<div id="dp-msg" style="min-height:1.4em;color:#a33;margin:6px 0">' + esc(lastMsg) + '</div><h3 style="margin:6px 0">勢力戰報</h3><div style="font-size:13px;color:#444">' + (d.log.length ? d.log.map(esc).join('<br>') : '尚無戰事。每個月各勢力可能開戰、易主。') + '</div>';
    box.innerHTML = h; var fb = $('dp-far'); if (fb) fb.onclick = function () { showFar = !showFar; draw(); };
    box.querySelectorAll('button[data-dp]').forEach(function (b) { b.onclick = function () { act(b.dataset.dp, +b.dataset.f); }; });
  }
  function build() {
    if ($('dipl-card')) return;
    var sec = document.createElement('section'); sec.className = 'card'; sec.id = 'dipl-card'; sec.style.gridColumn = '1/-1';
    sec.innerHTML = '<h2>外交・情報（勢力與戰報）</h2><div id="dipl-panel"></div>';
    var ref = $('hyojo-card') || $('siege-card'); if (ref && ref.parentNode) ref.parentNode.insertBefore(sec, ref); else document.body.appendChild(sec);
  }
  (function hook() {
    var C = window.V7Core; if (!C || !C.prototype || !C.prototype._advanceMonth) { setTimeout(hook, 300); return; }
    if (C.prototype._advanceMonth._dipl) return;
    var orig = C.prototype._advanceMonth;
    C.prototype._advanceMonth = function (months) { var r = orig.apply(this, arguments); try { for (var i = 0; i < (months || 1); i++) warTick(this); } catch (e) { console.error('v7 dipl', e); } return r; };
    C.prototype._advanceMonth._dipl = 1;
  })();
  window.addEventListener('v7siege', ev);
  window.V7Diplomacy = {
    word: function (s, f, d0) { var D = s.flags.dipl; if (!D || !K || f < 1) return d0 || ''; if (D.ally[f]) return '同盟'; return D.rel[f] === D.base[f] && d0 ? d0 : attitude(D.rel[f] || 0); }, // 大地圖用：現在的關係，沒變過就照開局的說法
    init: function (game, render) { G = game; R = render; build(); load().then(function () { var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { draw(); } catch (e) { console.error(e); } }; draw(); }); },
    _dbg: { get G() { return G; }, get K() { return K; }, tick: function () { warTick(G); }, dp: function () { return dp(G.state); }, ev: ev }
  };
})();
