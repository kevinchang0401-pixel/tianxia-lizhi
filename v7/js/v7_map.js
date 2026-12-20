/* v7.16 大地圖（CMD-239 第 2 項＋CMD-240 底圖，對照 v6 大地圖補齊）
 * 底圖：assets/art2/town/worldmap_full.webp（Gemini B 戰國大地圖 2048×1536），viewBox 用原圖像素。
 * 內容：日本 37 國（v6 K24 資料：地方、本城／支城、地形、特產、勢力顏色）、v6 的街道路網（有路名）、
 *   八道地方名、尾張 5 據點、3 座妖魔城、攻城目標（侍大將以上）、遊蕩妖魔（點了出陣格子戰）、主角旗幟。
 * 操作：滾輪／雙指縮放、拖曳平移、右側 ＋ － 尾張 近畿 天下 按鈕；點國看資訊，可沿街道遠行（花天數，滿 30 天進下個月）。
 * 座標：data/v7_worldmap.json（據點、妖魔城、攻城、視角）、data/v7_kuni.json（37 國、道路、勢力）。
 */
(function () {
  'use strict';
  var G, R, host, D = null, K = null, sel = null, vb = null, busy = false, drag = null, yokai = null;
  var CAST = { fox_castle: ['狐火城', null], oni_fort: ['大江鬼城', 'fox_castle'], eclipse_keep: ['蝕月魔城', 'oni_fort'] };
  var NS = 'http://www.w3.org/2000/svg';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function season(m) { return m >= 3 && m <= 5 ? '春' : m >= 6 && m <= 8 ? '夏' : m >= 9 && m <= 11 ? '秋' : '冬'; }
  var TINT = { 春: 'rgba(255,190,210,.08)', 夏: 'rgba(120,200,120,.06)', 秋: 'rgba(220,120,40,.10)', 冬: 'rgba(220,235,255,.22)' };

  function load() {
    if (D && K) return Promise.resolve();
    return Promise.all([fetch('./data/v7_worldmap.json').then(function (r) { return r.json(); }), fetch('./data/v7_kuni.json').then(function (r) { return r.json(); })])
      .then(function (a) { D = a[0]; K = a[1]; K.by = {}; K.kuni.forEach(function (q) { K.by[q.i] = q; }); });
  }
  function rankLv() { var s = G.getState(); return (s.career && s.career.rankLevel) || 0; }
  function tf(s) { if (!s.flags) s.flags = {}; return s.flags; }
  function curKuni(s) { var k = tf(s).kuni; return k == null || !K.by[k] ? 0 : k; }
  function pxDays(a, b) { return Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 12)); }
  // 街道最短路（權重＝v6 道路難度），回傳 [天數, 經過的國]
  function route(a, b) {
    if (a === b) return [0, [a]];
    var dist = {}, prev = {}, Q = K.kuni.map(function (q) { return q.i; }); dist[a] = 0;
    while (Q.length) {
      Q.sort(function (x, y) { return (dist[x] == null ? 1e9 : dist[x]) - (dist[y] == null ? 1e9 : dist[y]); });
      var u = Q.shift(); if (dist[u] == null || u === b) break;
      K.roads.forEach(function (r) {
        var v = r[0] === u ? r[1] : r[1] === u ? r[0] : -1; if (v < 0 || !K.by[v]) return;
        var d = dist[u] + r[3] * 4 + 2; if (dist[v] == null || d < dist[v]) { dist[v] = d; prev[v] = u; }
      });
    }
    if (dist[b] == null) return [null, []];
    var seq = [], c = b; while (c !== undefined) { seq.unshift(c); c = prev[c]; } return [dist[b], seq];
  }
  function roadName(a, b) { var r = K.roads.find(function (r) { return (r[0] === a && r[1] === b) || (r[0] === b && r[1] === a); }); return r ? r[2] : ''; }

  // ---- 視角 ----
  function px() { var sv = $('mp-svg'); return sv && sv.clientWidth ? vb[2] / sv.clientWidth : vb[2] / 900; } // 1 螢幕像素＝幾個地圖單位
  function clampVb(v) {
    var W = D.viewBox[0], H = D.viewBox[1], w = Math.max(240, Math.min(W, v[2])), h = w * 0.68;
    return [Math.max(0, Math.min(W - w, v[0])), Math.max(0, Math.min(H - h, v[1])), w, h];
  }
  function setVb(v) { vb = clampVb(v); var sv = $('mp-svg'); if (sv) { sv.setAttribute('viewBox', vb.join(' ')); drawLayer(); } }
  function zoomAt(f, cx, cy) { setVb([cx - (cx - vb[0]) / f, cy - (cy - vb[1]) / f, vb[2] / f]); }
  function toMap(e) { var sv = $('mp-svg'), r = sv.getBoundingClientRect(); return [vb[0] + (e.clientX - r.left) / r.width * vb[2], vb[1] + (e.clientY - r.top) / r.height * vb[3]]; }

  // ---- 圖層（縮放後重畫，圖示保持螢幕大小）----
  function T(x, y, size, u, txt, fill, extra) { return '<text x="' + x + '" y="' + y + '" font-size="' + size * u + '" text-anchor="middle" fill="' + fill + '" font-weight="bold" stroke="#f6ecd0" stroke-width="' + 3 * u + '" paint-order="stroke" ' + (extra || '') + '>' + txt + '</text>'; }
  function drawLayer() {
    var g = $('mp-layer'); if (!g) return;
    var s = G.getState(), u = px(), far = vb[2] > 1300, near = vb[2] < 760, h = '', cur = curKuni(s), fac = K.fac;
    K.roads.forEach(function (r) { var a = K.by[r[0]], b = K.by[r[1]]; h += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="#7a4a1c" stroke-opacity=".75" stroke-width="' + 3 * u + '" stroke-dasharray="' + 7 * u + ' ' + 5 * u + '" stroke-linecap="round"><title>' + esc(r[2]) + '</title></line>'; });
    if (far) Object.keys(K.regions).forEach(function (n) { var p = K.regions[n]; h += '<text x="' + p[0] + '" y="' + (p[1] - 26 * u) + '" font-size="' + 22 * u + '" text-anchor="middle" fill="#5a2a0a" opacity=".55" font-weight="bold" pointer-events="none">' + esc(n) + '</text>'; });
    K.kuni.forEach(function (q) {
      if (near && q.i === 0) return; // 放大到尾張時改顯示 5 據點
      var c = (fac[q.f] || {}).c || '#777', here = q.i === cur, r = (here ? 13 : 10) * u;
      h += '<g class="mp-pt" data-k="kuni:' + q.i + '" style="cursor:pointer">' +
        (here ? '<circle cx="' + q.x + '" cy="' + q.y + '" r="' + r * 1.9 + '" fill="none" stroke="#e8402a" stroke-width="' + 3 * u + '"/>' : '') +
        '<rect x="' + (q.x - r) + '" y="' + (q.y - r * 0.7) + '" width="' + 2 * r + '" height="' + 1.4 * r + '" fill="' + c + '" stroke="#2a1a10" stroke-width="' + 1.5 * u + '"/>' +
        '<path d="M' + (q.x - r * 1.35) + ' ' + (q.y - r * 0.7) + ' L' + q.x + ' ' + (q.y - r * 1.8) + ' L' + (q.x + r * 1.35) + ' ' + (q.y - r * 0.7) + ' Z" fill="#2a1a10"/>' +
        (far ? '' : T(q.x, q.y + r + 15 * u, 14, u, esc(q.n) + (vb[2] < 1000 ? '・' + esc(q.castle) : ''), '#2a1a08')) + '</g>';
    });
    if (rankLv() >= 4 && vb[2] < 1300) Object.keys(D.siege).forEach(function (k) {
      var p = [D.siege[k][0] + 16 * u, D.siege[k][1] + 10 * u];
      h += '<g class="mp-pt" data-k="siege:' + k + '" style="cursor:pointer"><path d="M' + p[0] + ' ' + (p[1] + 10 * u) + ' L' + p[0] + ' ' + (p[1] - 16 * u) + ' L' + (p[0] + 18 * u) + ' ' + (p[1] - 9 * u) + ' L' + p[0] + ' ' + (p[1] - 2 * u) + '" fill="#c0392b" stroke="#6b1a12" stroke-width="' + 1.5 * u + '"/>' + (near ? T(p[0], p[1] + 24 * u, 12, u, esc(mapName(k)), '#5a1a12') : '') + '</g>';
    });
    (yokai || []).forEach(function (y, i) { h += '<g class="mp-pt" data-k="yokai:' + i + '" style="cursor:pointer"><path d="M' + y[0] + ' ' + (y[1] - 12 * u) + ' L' + (y[0] + 10 * u) + ' ' + y[1] + ' L' + y[0] + ' ' + (y[1] + 12 * u) + ' L' + (y[0] - 10 * u) + ' ' + y[1] + ' Z" fill="#5a2a7a" stroke="#e8d0ff" stroke-width="' + 1.5 * u + '"><animate attributeName="opacity" values="1;.55;1" dur="1.6s" repeatCount="indefinite"/></path></g>'; });
    var cl = (s.flags && s.flags.clearedCastles) || [];
    Object.keys(D.castles).forEach(function (k) { var p = D.castles[k], done = cl.indexOf(k) >= 0, r = 15 * u; h += '<g class="mp-pt" data-k="castle:' + k + '" style="cursor:pointer"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" fill="' + (done ? '#d5c9e8' : '#6c3483') + '" stroke="#2c1245" stroke-width="' + 2.5 * u + '"/><text x="' + p[0] + '" y="' + (p[1] + 5 * u) + '" font-size="' + 14 * u + '" text-anchor="middle" fill="#fff">' + (done ? '✓' : '妖') + '</text>' + (far ? '' : T(p[0], p[1] + r + 15 * u, 13, u, CAST[k][0], '#2c1245')) + '</g>'; });
    if (near) Object.keys(D.locations).forEach(function (id) { var p = D.locations[id], loc = G.getLocationById(id), on = cur === 0 && s.locationId === id, r = 13 * u; h += '<g class="mp-pt" data-k="loc:' + id + '" style="cursor:pointer"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" fill="' + (on ? '#f1c40f' : '#fff7e0') + '" stroke="#3a2614" stroke-width="' + 2.5 * u + '"/><text x="' + p[0] + '" y="' + (p[1] + 5 * u) + '" font-size="' + 13 * u + '" text-anchor="middle">' + (loc && loc.type === '商業港町' ? '⚓' : loc && loc.type === '山城' ? '⛰' : '🏯') + '</text>' + T(p[0], p[1] + r + 14 * u, 13, u, esc(loc ? loc.name : id), '#2a1a08') + '</g>'; });
    var fp = flagPos(s);
    h += '<g id="mp-flag" style="transition:transform .45s linear;transform:translate(' + fp[0] + 'px,' + fp[1] + 'px);pointer-events:none"><g transform="scale(' + u + ')"><line x1="0" y1="-4" x2="0" y2="-46" stroke="#3a2614" stroke-width="3"/><path d="M0 -46 L32 -38 L0 -28 Z" fill="#c0392b" stroke="#6b1a12" stroke-width="2"/><text x="10" y="-34" font-size="11" fill="#fff" font-weight="bold">主</text></g></g>';
    g.innerHTML = h;
  }
  function flagPos(s) { var k = curKuni(s); if (k === 0) return D.locations[s.locationId] || D.locations.loc_kiyosu; var q = K.by[k]; return [q.x, q.y]; }
  function mapName(k) { var n = { siege_01_hirajiro: '清洲平城', siege_02_yamajiro: '霞霧山城', siege_03_hirayama: '織錦平山城', siege_04_mizujiro: '潮汐水城', siege_05_renkaku: '金鱗巨城', siege_06_hulao: '虎哮雄關', siege_07_luoyang: '中都帝城', siege_08_jingzhou: '江漢水寨城', siege_09_jiange: '劍門棧道關', siege_10_border: '邊境石堡' }; return n[k] || k; }
  function spawnYokai(s) { // 在目前所在附近的國散布 4 隻（v6 大地圖的遊蕩妖魔）
    var c = K.by[curKuni(s)], nb = K.kuni.slice().sort(function (a, b) { return Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y); }).slice(1, 7);
    yokai = nb.sort(function () { return Math.random() - 0.5; }).slice(0, 4).map(function (q) { return [q.x + (Math.random() * 24 - 12), q.y + 18 + Math.random() * 10]; });
  }

  function render() {
    var s = G.getState(); if (!s || !host) return;
    var flags = tf(s), d = flags.travelDays || 0, se = season(s.month), ck = K.by[curKuni(s)];
    if (!vb) vb = clampVb(curKuni(s) === 0 ? D.home : [ck.x - 380, ck.y - 260, 760]);
    if (!yokai) spawnYokai(s);
    var W = D.viewBox[0], H = D.viewBox[1];
    host.innerHTML = '<p style="margin:2px 0;font-size:13px;color:#665"><b>目前所在：' + esc(curKuni(s) === 0 ? '尾張・' + ((G.getLocationById(s.locationId) || {}).name || '') : ck.n + '・' + ck.castle + '（遠行中）') + '</b>　' + se + '　本月已過 ' + d + ' 天。點國看資訊、沿街道遠行；紫圈＝妖魔城，紫菱＝遊蕩妖魔' + (rankLv() >= 4 ? '，紅旗＝攻城目標' : '') + '。滾輪或雙指縮放、拖曳移動。</p>' +
      '<div style="position:relative"><svg id="mp-svg" viewBox="' + vb.join(' ') + '" style="width:100%;aspect-ratio:1000/680;display:block;border-radius:10px;border:2px solid #6b5630;background:#cfc2a0;touch-action:none;cursor:grab" xmlns="' + NS + '">' +
      '<image href="' + D.image + '" x="0" y="0" width="' + W + '" height="' + H + '"/><rect width="' + W + '" height="' + H + '" fill="' + TINT[se] + '" pointer-events="none"/><g id="mp-layer"></g></svg>' +
      '<div style="position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px">' +
      '<button id="mp-zi" title="放大" style="min-width:44px">＋</button><button id="mp-zo" title="縮小" style="min-width:44px">－</button><button id="mp-home" title="回到尾張">尾張</button><button id="mp-kinai" title="畿內・東海">近畿</button><button id="mp-all" title="天下全圖">天下</button></div></div>' +
      '<div id="mp-info" style="margin-top:8px"></div>';
    drawLayer(); bind(); info();
  }
  function bind() {
    var sv = $('mp-svg'), P = {};
    $('mp-zi').onclick = function () { zoomAt(1.6, vb[0] + vb[2] / 2, vb[1] + vb[3] / 2); };
    $('mp-zo').onclick = function () { zoomAt(1 / 1.6, vb[0] + vb[2] / 2, vb[1] + vb[3] / 2); };
    $('mp-home').onclick = function () { setVb(D.home); };
    $('mp-kinai').onclick = function () { setVb(D.kansai); };
    $('mp-all').onclick = function () { setVb([0, D.viewBox[1] - D.viewBox[0] * 0.68, D.viewBox[0]]); };
    sv.addEventListener('wheel', function (e) { e.preventDefault(); var m = toMap(e); zoomAt(e.deltaY < 0 ? 1.25 : 0.8, m[0], m[1]); }, { passive: false });
    sv.addEventListener('pointerdown', function (e) { try { sv.setPointerCapture(e.pointerId); } catch (x) {} P[e.pointerId] = [e.clientX, e.clientY]; if (!drag) drag = { x: e.clientX, y: e.clientY, vb: vb.slice(), moved: false, pinch: null }; else { drag.moved = true; drag.pinch = { d: dist2(P), vb: vb.slice() }; } });
    sv.addEventListener('pointermove', function (e) {
      if (!drag || !P[e.pointerId]) return; P[e.pointerId] = [e.clientX, e.clientY];
      var r = sv.getBoundingClientRect(), ids = Object.keys(P);
      if (ids.length > 1 && drag.pinch) { var f = dist2(P) / drag.pinch.d, a = P[ids[0]], b = P[ids[1]], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, v = drag.pinch.vb, mx = v[0] + (cx - r.left) / r.width * v[2], my = v[1] + (cy - r.top) / r.height * v[3]; setVb([mx - (mx - v[0]) / f, my - (my - v[1]) / f, v[2] / f]); return; }
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
      if (drag.moved) setVb([drag.vb[0] - dx / r.width * drag.vb[2], drag.vb[1] - dy / r.height * drag.vb[3], drag.vb[2]]);
    });
    function up(e) {
      delete P[e.pointerId]; if (!drag) return;
      if (!drag.moved && !Object.keys(P).length) { var t = document.elementFromPoint(e.clientX, e.clientY), g = t && t.closest && t.closest('.mp-pt'); if (g) { sel = g.dataset.k; info(); } }
      if (!Object.keys(P).length) drag = null; else { var k0 = Object.keys(P)[0]; drag = { x: P[k0][0], y: P[k0][1], vb: vb.slice(), moved: true, pinch: null }; }
    }
    sv.addEventListener('pointerup', up); sv.addEventListener('pointercancel', up);
  }
  function dist2(P) { var k = Object.keys(P), a = P[k[0]], b = P[k[1]]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; }

  function info() {
    var box = $('mp-info'); if (!box) return; var s = G.getState(), cur = curKuni(s), lock = s.pendingEventId || s.ending || busy;
    if (!sel) { box.innerHTML = '<span style="color:#888">點選地圖上的國、據點、妖魔城或紅旗查看。</span>'; return; }
    var p = sel.split(':'), t = p[0], k = p.slice(1).join(':'), h = '';
    if (t === 'kuni') {
      var q = K.by[+k], f = K.fac[q.f] || {}, rt = route(cur, q.i), via = rt[1].slice(1, -1).map(function (i) { return K.by[i].n; });
      h = '<b>' + esc(q.n) + '國</b>（' + esc(q.reg) + '）　本城：' + esc(q.castle) + '　支城：' + esc(q.sub) + '<br>地形：' + esc(q.ter) + '　特產：' + esc(q.sp) +
        '<br>勢力：<span style="display:inline-block;width:12px;height:12px;background:' + f.c + ';border:1px solid #333;vertical-align:-1px"></span> ' + esc(f.n || '無主') + (f.lord ? '（家主 ' + esc(f.lord) + '，' + esc(f.dip || '') + '）' : '') +
        (q.i === cur ? '<br><b>你目前在這裡。</b>' : '<br>從' + esc(K.by[cur].n) + '出發：約 ' + rt[0] + ' 天' + (via.length ? '，經 ' + esc(via.join('、')) : '') + (rt[1].length > 1 ? '（走' + esc(roadName(rt[1][0], rt[1][1])) + '）' : '')) + '<br>';
      if (q.i === cur) h += (q.i === 0 ? '<button class="btn-primary" id="mp-zoomowari">看尾張 5 據點</button> ' : '') + '<button class="btn-primary" id="mp-enter">進入城下町</button>';
      else h += '<button class="btn-primary" id="mp-trip"' + (lock || rt[0] == null ? ' disabled' : '') + '>沿街道遠行（約 ' + rt[0] + ' 天）</button>';
    } else if (t === 'loc') {
      var loc = G.getLocationById(k), here = cur === 0 && s.locationId === k, back = cur === 0 ? 0 : route(cur, 0)[0], n = back + pxDays(D.locations[cur === 0 ? s.locationId : 'loc_kiyosu'] || D.locations.loc_kiyosu, D.locations[k]);
      h = '<b>' + esc(loc.name) + '</b>（' + esc(loc.type) + '）　修行×' + loc.bonuses.修行 + '・經商×' + loc.bonuses.經商 + '・結緣×' + loc.bonuses.結緣 + '<br>' + esc(loc.description) + '<br>' +
        (here ? '<button class="btn-primary" id="mp-enter">進入城下町</button>' : '<button class="btn-primary" id="mp-go"' + (lock ? ' disabled' : '') + '>前往（約 ' + n + ' 天' + (back ? '，含回尾張的路' : '') + '）</button>');
    } else if (t === 'castle') {
      var cl = (s.flags && s.flags.clearedCastles) || [], need = CAST[k][1], ok = !need || cl.indexOf(need) >= 0;
      h = '<b>' + CAST[k][0] + '</b>（妖魔城）' + (cl.indexOf(k) >= 0 ? '　已攻陷' : '') + '<br>妖魔城受結界阻隔，軍隊無法攻打，只能由主角率少數人用格子戰突入。' + (ok ? '' : '需先攻下「' + CAST[need][0] + '」。') + '<br><button class="btn-primary" id="mp-castle"' + (ok ? '' : ' disabled') + '>前往寺社祈福・出陣</button>';
    } else if (t === 'siege') {
      h = '<b>' + esc(mapName(k)) + '</b>（攻城目標）<br><button class="btn-primary" id="mp-atk">到城（評定間）準備攻城</button> <button id="mp-def">改為守城演練</button>';
    } else if (t === 'yokai') {
      h = '<b>遊蕩妖魔</b><br>街道上有妖氣聚集，放著不管會擾民。<br><button class="btn-primary" id="mp-yk">討伐（格子戰）</button>';
    }
    box.innerHTML = h;
    var b;
    if ((b = $('mp-enter'))) b.onclick = function () { window.V7Town.show(); };
    if ((b = $('mp-zoomowari'))) b.onclick = function () { setVb(D.home); };
    if ((b = $('mp-go'))) b.onclick = function () { travelLoc(k); };
    if ((b = $('mp-trip'))) b.onclick = function () { trip(+k); };
    if ((b = $('mp-castle'))) b.onclick = function () { window.V7Town.openFac('jisha', 'grid2-card'); };
    if ((b = $('mp-yk'))) b.onclick = function () { yokai.splice(+k, 1); sel = null; window.V7Town.openFac('jisha', 'grid2-card'); };
    if ((b = $('mp-atk'))) b.onclick = function () { if (window.V7Siege) window.V7Siege.preset(k, 'atk'); window.V7Town.openFac('shiro', 'siege-card'); };
    if ((b = $('mp-def'))) b.onclick = function () { if (window.V7Siege) window.V7Siege.preset(k, 'def'); window.V7Town.openFac('shiro', 'siege-card'); };
  }
  function walk(points, done) { // 旗幟沿路徑一段段走
    var i = 0; busy = true; info();
    (function step() { var fl = $('mp-flag'); if (i >= points.length || !fl) { busy = false; done(); return; } fl.style.transform = 'translate(' + points[i][0] + 'px,' + points[i][1] + 'px)'; i++; setTimeout(step, 480); })();
  }
  function spend(n, msg) {
    var fl = tf(G.state), tot = (fl.travelDays || 0) + n, months = Math.floor(tot / 30); fl.travelDays = tot % 30;
    if (months > 0) G.runSystem(function () { return { ok: true, message: '路上花了 ' + n + ' 天，月份推進。' }; }, months);
    var st = G.getState(); if (st.logs) st.logs.unshift(msg);
  }
  function trip(to) {
    var s = G.getState(), rt = route(curKuni(s), to); if (rt[0] == null) return;
    walk(rt[1].slice(1).map(function (i) { return [K.by[i].x, K.by[i].y]; }), function () {
      tf(G.state).kuni = to; if (to === 0) G.moveTo('loc_kiyosu');
      spend(rt[0], '沿街道遠行 ' + rt[0] + ' 天，抵達' + K.by[to].n + '・' + K.by[to].castle + '。'); yokai = null; sel = 'kuni:' + to; R(); window.V7Map.show(host, G, R, true);
    });
  }
  function travelLoc(id) {
    var s = G.getState(), cur = curKuni(s), pts = [], n = 0;
    if (cur !== 0) { var rt = route(cur, 0); n += rt[0]; pts = rt[1].slice(1).map(function (i) { return [K.by[i].x, K.by[i].y]; }); }
    var from = cur === 0 ? (D.locations[s.locationId] || D.locations.loc_kiyosu) : D.locations.loc_kiyosu; n += pxDays(from, D.locations[id]); pts.push(D.locations[id]);
    walk(pts, function () {
      var r = G.moveTo(id); if (!r.ok) { alert(r.message); render(); return; }
      tf(G.state).kuni = 0; spend(n, '旅行 ' + n + ' 天抵達 ' + (G.getLocationById(id) || {}).name + '。'); sel = 'loc:' + id; R(); window.V7Map.show(host, G, R, true);
    });
  }
  window.V7Map = {
    show: function (container, game, renderFn, keepView) { G = game; R = renderFn; host = container; if (!keepView) { sel = null; vb = null; } load().then(function () { if (host) { host.innerHTML = ''; render(); } }); },
    hide: function () { host = null; },
    refresh: function () { if (host && document.body.contains(host) && $('mp-svg') && !busy) { drawLayer(); info(); } },
    kuni: function () { var s = G && G.getState(); return s && K ? K.by[curKuni(s)] : null; }
  };
})();
