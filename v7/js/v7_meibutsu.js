/* v8.20 名物帳：150 件史實名物（資料 data/v7_meibutsu.json，由 tools/meibutsu_data.py 從 Gemini 的 CMD-262 整理）。
 * 每件在這一年歸誰，看歷代持有紀錄；原主過世或紀錄中斷就流到市面上，茶室每個月擺出兩件。
 * 拿到的名物存進 V7House 的寶庫（id 是 mb＋編號），可以自己收藏、賞給家臣，也可以賣掉。
 * 狀態：flags.mb = { h:{編號:月} 這個月已經問過, n 得手件數, got:{編號:1} }。CSS 前綴 mb-。 */
(function () {
  'use strict';
  var G, R, D = [], ui = { t: 0, p: 0, m: '' }, PER = 12, PIC = 135, TAB = ['茶器', '刀槍', '馬與其他'];
  // 遊戲裡已經有同名裝備或寶物的，名物帳只列資料，不重複發放
  var SAME = { 九十九髮茄子: 1, 古天明平蜘蛛: 1, '曜變天目茶碗': 1, '曜變天目「稻葉」': 1, '曜變天目「藤田」': 1, '曜變天目「龍光院」': 1, 童子切安綱: 1, 三日月宗近: 1, 大典太光世: 1, 鬼丸國綱: 1, 數珠丸恆次: 1, 蜻蛉切: 1, 日本號: 1, 御手杵: 1, 壓切長谷部: 1, 宗三左文字: 1, 皆朱槍: 1, 歌仙兼定: 1, 千子村正: 1, 長曾禰虎徹: 1 };
  function $(i) { return document.getElementById(i); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hash(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 99991; return h; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function absM(s) { return s.year * 12 + s.month; }
  function st(s) { return s.flags.mb || (s.flags.mb = { h: {}, n: 0, got: {} }); }
  function price(i) { var x = D[i], t = x[2] + x[3] + x[4] + x[5]; return (260 + hash('mb' + x[0]) % 14 * 60 + Math.min(4, x[6].filter(function (h) { return h[3]; }).length) * 90) * (/天下三|天下第一|天下五/.test(t) ? 4 : /大名物|國寶/.test(t) ? 2 : 1); }
  function tre(id) { var i = /^mb\d+$/.test(id) ? +id.slice(2) : -1; return D[i] ? { n: D[i][0], g: price(i), v: Math.round(12 + price(i) / 45) } : null; }
  function mine(s, i) { var h = V7House.hs(s), id = 'mb' + i; return h.tre.indexOf(id) >= 0 ? 1 : (s.retainers || []).some(function (m) { return (m.tre || []).indexOf(id) >= 0; }) ? 2 : 0; }
  function alive(s, id) { if ((s.flags.dead || {})[id]) return false; if (!V7Era.on(s)) return true; var c = G.getCharacterById(id); return !(c && c.d && c.d < s.year); }
  /* 這一年在誰手上：{ id 人物, t 說明, free 可在市面出現 } */
  function owner(s, i) {
    var L = D[i][6].filter(function (h) { return h[0] <= s.year; }), h = L[L.length - 1], me = V7Hero.cid();
    if (!h) return { t: '還沒有出現在世上' };
    if (h[3] && h[3] === me) return { t: '史書記載歸你所有，如今散在外頭', free: 1 };
    if (h[3] && G.getCharacterById(h[3]) && alive(s, h[3])) return { id: h[3], t: G.getCharacterById(h[3]).name };
    return { t: h[3] ? '原主過世後流入市面' : h[1] + '舊藏，下落不明', free: 1 };
  }
  function can(s, i) { return !SAME[D[i][0]] && !(st(s).got || {})[i]; }
  function stall(s) { // 這個月市面上的兩件：同一個月、同一個國固定
    var k = s.flags.kuni == null ? 0 : s.flags.kuni; if ((V7Kuni.K.by[k] || {}).land === 'cn') return [];
    return D.map(function (x, i) { return i; }).filter(function (i) { return can(s, i) && owner(s, i).free; }).sort(function (a, b) { return hash('s' + absM(s) + '_' + k + '_' + a) - hash('s' + absM(s) + '_' + k + '_' + b); }).slice(0, 2);
  }
  function odds(s, i) { // 開口求讓的把握：外交、魅力、交涉與交情
    var o = owner(s, i), a = s.affinity[o.id] || 0, ab = s.abil || {}; return cl(((ab.外交 || 40) * 0.4 + (ab.魅力 || 40) * 0.3 + ((s.skills || {}).交涉 || 0) * 0.3 + a * 0.6 - 62 - price(i) / 60) / 100 + 0.15, 0.03, 0.9);
  }
  function gain(s, i) {
    var f = st(s); V7House.hs(s).tre.push('mb' + i); f.got[i] = 1; f.n++; s.stats.名望 = Math.min(100, (s.stats.名望 || 0) + 3); if (D[i][1] === 0 && s.skills) s.skills.茶道 = Math.min(100, (s.skills.茶道 || 0) + 1);
    [[5, 'mb_5', '名物數寄'], [20, 'mb_20', '天下名物的主人'], [50, 'mb_50', '名物狩']].forEach(function (z) { if (f.n === z[0]) G.addFeat({ id: z[1], name: z[2], path: '茶人', summary: V7Hero.name() + '收齊了' + z[0] + '件天下名物。' }); });
    G._pushLog('【名物】得到「' + D[i][0] + '」。');
  }
  function btn(a, t, off) { return '<button data-mb="' + a + '"' + (off ? ' disabled' : '') + '>' + t + '</button>'; }
  function css() {
    if ($('mb-css')) return; var e = document.createElement('style'); e.id = 'mb-css';
    e.textContent = '.mb-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:8px;margin:8px 0}.mb-c{background:#fff8e6;color:#3a2a1a;border:1px solid #cdb68a;border-radius:8px;padding:9px 11px;font-size:15px;line-height:1.55}.mb-c b{font-size:17px}.mb-i{float:right;width:76px;height:76px;margin:0 0 6px 8px;border-radius:6px}.mb-c.on{border-color:#b8860b;box-shadow:0 0 0 2px #e8c55a}.mb-c small{opacity:.8}.mb-o{display:flex;gap:8px;align-items:center;margin:4px 0}.mb-c details{margin-top:4px}.mb-c ol{margin:4px 0;padding-left:20px}.mb-t button.on{background:#8a2a1a;color:#fff}.mb-c button{min-height:38px}';
    document.head.appendChild(e);
  }
  function cardOf(s, i, sale) {
    var x = D[i], o = owner(s, i), m = mine(s, i), c = o.id && G.getCharacterById(o.id), a = c ? s.affinity[o.id] || 0 : 0, p = price(i), asked = st(s).h[i] === absM(s), h = '<div class="mb-c' + (m ? ' on' : '') + '">' + (i < PIC ? '<img class="mb-i" loading="lazy" alt="" src="../assets/art2/mb/' + i + '.webp">' : '') + '<b>' + esc(x[0]) + '</b><br><small>' + esc(x[2]) + '</small><br>' + esc(x[3]) + '。';
    if (m) h += '<div class="mb-o">' + (m === 1 ? '<b>在你的寶庫裡</b>' + btn('s' + i, '賣掉（' + Math.round(p * 0.6) + ' 貫）') : '<b>賞給了家臣</b>') + '</div>';
    else if ((st(s).got || {})[i]) h += '<div class="mb-o">曾經是你的，後來轉手了。</div>';
    else if (sale) h += '<div class="mb-o">' + btn('b' + i, '買下（' + p + ' 貫）', s.gold < p) + '</div>';
    else {
      h += '<div class="mb-o">' + (c ? V7Pic.face(V7Axis.face(o.id), 44, 48, { ch: esc(c.name[0]) }) + '<span>' + esc(c.name) + '持有<br><small>好感 ' + a + '</small></span>' : '<span>' + esc(o.t) + '</span>') + '</div>';
      if (c && can(s, i)) h += btn('a' + i, asked ? '這個月問過了' : a < 40 ? '求讓（好感 40 起）' : '求讓（' + Math.round(p * 0.7) + ' 貫，把握 ' + Math.round(odds(s, i) * 100) + '%）', asked || a < 40 || s.gold < Math.round(p * 0.7));
      else if (SAME[x[0]]) h += '<small>這件可以從裝備或寶庫的管道得到。</small>';
    }
    return h + '<details><summary>來歷</summary><ol>' + x[6].filter(function (z) { return z[0] <= s.year; }).map(function (z) { return '<li>' + esc(z[1]) + '：' + esc(z[2]) + '</li>'; }).join('') + '</ol>' + (s.year >= 1600 ? esc(x[4]) + '。' : '') + '</details></div>';
  }
  function draw() {
    var e = $('mb-panel'), s = G.state; if (!e || !D.length || !s || !V7Kuni.K) return; css();
    var L = [], S = stall(s), f = st(s), n, M = D.map(function (x, i) { return i; }).filter(function (i) { return mine(s, i) === 1; }); D.forEach(function (x, i) { if (x[1] === ui.t && x[6].some(function (h) { return h[0] <= s.year; })) L.push(i); });
    L.sort(function (a, b) { return (mine(s, b) > 0) - (mine(s, a) > 0) || !!owner(s, b).id - !!owner(s, a).id || (s.affinity[owner(s, b).id] || 0) - (s.affinity[owner(s, a).id] || 0) || a - b; });
    n = Math.max(1, Math.ceil(L.length / PER)); ui.p = cl(ui.p, 0, n - 1);
    e.innerHTML = '<p>天下名物，各有主人。交情夠了可以開口求讓，靠的是外交、魅力與交涉。你經手過 <b>' + f.n + '</b> 件。</p>' + (ui.m ? '<p style="background:#fff3c4;color:#3a2a1a;padding:8px;border-radius:6px">' + ui.m + '</p>' : '') +
      (M.length ? '<h3>我的寶庫（' + M.length + ' 件）</h3><div class="mb-g">' + M.map(function (i) { return cardOf(s, i); }).join('') + '</div>' : '') +
      '<h3>這個月茶室收到的</h3>' + (S.length ? '<div class="mb-g">' + S.map(function (i) { return cardOf(s, i, 1); }).join('') + '</div>' : '<p>這個月沒有名物上門。</p>') +
      '<h3>名物帳</h3><div class="mb-t">' + TAB.map(function (t, i) { return '<button data-mb="t' + i + '"' + (ui.t === i ? ' class="on"' : '') + '>' + t + '</button>'; }).join('') + '</div><div class="mb-g">' + L.slice(ui.p * PER, ui.p * PER + PER).map(function (i) { return cardOf(s, i); }).join('') + '</div><p>' + btn('p-', '上一頁', !ui.p) + ' 第 ' + (ui.p + 1) + '／' + n + ' 頁 ' + btn('p+', '下一頁', ui.p >= n - 1) + '</p>';
    e.querySelectorAll('[data-mb]').forEach(function (b) { b.onclick = function () { act(b.dataset.mb); }; });
  }
  function act(a) {
    var s = G.state, k = a[0], i = +a.slice(1), o, p; ui.m = '';
    if (k === 't') { ui.t = i; ui.p = 0; return draw(); } if (k === 'p') { ui.p += a[1] === '+' ? 1 : -1; return draw(); }
    if (k === 'b') { p = price(i); if (s.gold < p || stall(s).indexOf(i) < 0) return; s.gold -= p; gain(s, i); ui.m = '你買下「' + esc(D[i][0]) + '」，收進寶庫。'; }
    if (k === 's') { var h = V7House.hs(s).tre, j = h.indexOf('mb' + i); if (j < 0) return; p = Math.round(price(i) * 0.6); h.splice(j, 1); s.gold += p; ui.m = '「' + esc(D[i][0]) + '」轉手賣掉了（+' + p + ' 貫）。'; G._pushLog('【名物】賣掉「' + D[i][0] + '」。'); }
    if (k === 'a') {
      o = owner(s, i); p = Math.round(price(i) * 0.7); if (!o.id || s.gold < p || st(s).h[i] === absM(s)) return; st(s).h[i] = absM(s); var w = Math.random() < odds(s, i), n = esc(G.getCharacterById(o.id).name);
      if (w) { s.gold -= p; gain(s, i); ui.m = n + '把盒子推了過來：「放在你那裡，我放心。」得到「' + esc(D[i][0]) + '」（−' + p + ' 貫）。'; } else { s.affinity[o.id] = Math.max(0, (s.affinity[o.id] || 0) - 2); ui.m = n + '搖搖頭：「別的都好說，這一件不行。」好感 −2。'; }
    }
    R();
  }
  function init(g, r) {
    G = g; R = r; var x = document.createElement('section'), ref = $('siege-card'); x.className = 'card'; x.id = 'mb-card'; x.style.gridColumn = '1/-1'; x.innerHTML = '<h2>名物帳</h2><div id="mb-panel"></div>'; ref.parentNode.insertBefore(x, ref);
    fetch('./data/v7_meibutsu.json?v=827').then(function (q) { return q.json(); }).then(function (j) { D = j; draw(); }).catch(function (e) { console.error('v7 meibutsu', e); });
    var prev = window.V7AfterRender, last = 0; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); var s = G.state; if (s && absM(s) !== last) { if (last) ui.m = ''; last = absM(s); } draw(); };
  }
  window.V7Meibutsu = { init: init, tre: tre, _dbg: { owner: owner, stall: stall, act: act, odds: odds, get D() { return D; } } };
})();
