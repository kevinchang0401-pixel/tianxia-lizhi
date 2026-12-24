/* v7.17：加上 v6 的領地事件（攻下的國每月可能發生豐收、一揆等，另有年貢）、攻城獲勝後該國改為主角領地、
 *   筑前・吳之間的遣明航路搭船到中原（中原 26 國另一張圖，船費依航路難度）。
 * v7.16 大地圖（CMD-239 第 2 項＋CMD-240 底圖，對照 v6 大地圖補齊）
 * 底圖：assets/art2/town/worldmap_full.webp（Gemini B 戰國大地圖 2048×1536），viewBox 用原圖像素。
 * 內容：日本 37 國（v6 K24 資料：地方、本城／支城、地形、特產、勢力顏色）、v6 的街道路網（有路名）、
 *   八道地方名、尾張 5 據點、3 座妖魔城、攻城目標（侍大將以上）、遊蕩妖魔（點了出陣格子戰）、主角旗幟。
 * 操作：滾輪／雙指縮放、拖曳平移、右側 ＋ － 尾張 近畿 天下 按鈕；點國看資訊，可沿街道遠行（花天數，滿 30 天進下個月）。
 * 座標：data/v7_worldmap.json（據點、妖魔城、攻城、視角）、data/v7_kuni.json（37 國、道路、勢力）。
 */
(function () {
  'use strict';
  var G, R, host, D = null, K = null, sel = null, vb = null, busy = false, drag = null, yokai = null, view = null;
  var ME = { n: '主角領地', c: '#f1c40f', lord: '你', dip: '自家' };
  var CAST = { fox_castle: ['狐火城', null], oni_fort: ['大江鬼城', 'fox_castle'], eclipse_keep: ['蝕月魔城', 'oni_fort'] };
  var NS = 'http://www.w3.org/2000/svg';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function season(m) { return m >= 3 && m <= 5 ? '春' : m >= 6 && m <= 8 ? '夏' : m >= 9 && m <= 11 ? '秋' : '冬'; }
  var TINT = { 春: 'rgba(255,190,210,.08)', 夏: 'rgba(120,200,120,.06)', 秋: 'rgba(220,120,40,.10)', 冬: 'rgba(220,235,255,.22)' };

  function load() {
    if (D && K) return Promise.resolve();
    return Promise.all([fetch('./data/v7_worldmap.json').then(function (r) { return r.json(); }), V7Kuni.load()])
      .then(function (a) { D = a[0]; K = a[1];  });
  }
  function rankLv() { return V7Axis.cmdRank(G.state); }
  function tf(s) { if (!s.flags) s.flags = {}; return s.flags; }
  function curKuni(s) { var k = tf(s).kuni; return k == null || !K.by[k] ? 0 : k; }
  function conq(s) { var f = tf(s); if (!f.conq) f.conq = {}; return f.conq; }
  function owner(s, q) { var ov = tf(s).facOv; return conq(s)[q.i] ? ME : (K.fac[ov && ov[q.i] != null ? ov[q.i] : q.f] || {}); }
  function landOf(i) { return (K.by[i] || {}).land || 'jp'; }
  function seaLeg(seq) { for (var i = 1; i < seq.length; i++) if (landOf(seq[i]) !== landOf(seq[i - 1])) { var r = K.roads.find(function (r) { return (r[0] === seq[i] && r[1] === seq[i - 1]) || (r[1] === seq[i] && r[0] === seq[i - 1]); }); return r; } return null; }
  function fare(r) { return r ? r[3] * 30 : 0; }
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
  /* 勢力版圖：每國取離它最近的一塊地（沃羅諾伊），只在不同勢力的交界畫線 */
  var CELL = {}, showLand = true, mpos = null, stopReq = false;
  function cells() {
    if (CELL[view]) return CELL[view]; var L = K.kuni.filter(function (q) { return q.land === view; }), rad = view === 'cn' ? 210 : 190, out = {};
    L.forEach(function (q) {
      var P = []; for (var a = 0; a < 28; a++) P.push([q.x + Math.cos(a / 14 * Math.PI) * rad, q.y + Math.sin(a / 14 * Math.PI) * rad, -1]); // 第三個值＝這條邊的對面是誰
      L.forEach(function (o) {
        if (o === q || !P.length) return; var mx = (q.x + o.x) / 2, my = (q.y + o.y) / 2, nx = o.x - q.x, ny = o.y - q.y, N = [];
        function side(p) { return (p[0] - mx) * nx + (p[1] - my) * ny; }
        for (var i = 0; i < P.length; i++) { var A = P[i], B = P[(i + 1) % P.length], sa = side(A), sb = side(B), t = sa / (sa - sb), X = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; if (sa <= 0) { N.push(A); if (sb > 0) N.push([X[0], X[1], o.i]); } else if (sb <= 0) N.push([X[0], X[1], A[2]]); }
        P = N;
      }); out[q.i] = P;
    }); return CELL[view] = out;
  }
  function landLayer(s, u) {
    if (!showLand) return ''; var C = cells(), h = '', b = '', me = V7Kuni.myFac(s);
    Object.keys(C).forEach(function (i) {
      var P = C[i], o = V7Kuni.owner(s, +i), c = o === -1 ? ME.c : (K.fac[o] || {}).c || '#777', mine = o === -1 || o === me;
      h += '<path d="M' + P.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z" fill="' + c + '" fill-opacity="' + (mine ? 0.5 : 0.34) + '"/>';
      P.forEach(function (p, j) { var n = P[(j + 1) % P.length]; if (p[2] === -1 || V7Kuni.owner(s, p[2]) !== o) b += '<path d="M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + 'L' + n[0].toFixed(1) + ' ' + n[1].toFixed(1) + '" stroke="' + (p[2] === -1 ? c : '#3a2614') + '" stroke-opacity="' + (p[2] === -1 ? 0.35 : 0.8) + '" stroke-width="' + (p[2] === -1 ? 1.5 : 2.2) * u + '"/>'; });
    }); return '<g pointer-events="none"' + (view === 'jp' ? ' mask="url(#mp-land-mask)"' : '') + '>' + h + b + '</g>';
  }
  function armyLayer(s, u) {
    return V7Roads.arms(s).filter(function (x) { return landOf(x.b) === view; }).map(function (x) {
      var p = V7Roads.pos(x), c = (K.fac[x.f] || {}).c || '#777', q = K.by[x.b], on = x.d >= x.n, me = V7Kuni.myFac(s), hot = V7Kuni.owner(s, x.b) === -1 || V7Kuni.owner(s, x.b) === me;
      return '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q.x + '" y2="' + q.y + '" stroke="' + (hot ? '#e8402a' : c) + '" stroke-width="' + 4 * u + '" stroke-dasharray="' + 3 * u + ' ' + 5 * u + '" pointer-events="none"/>' + (on ? '<circle cx="' + q.x + '" cy="' + q.y + '" r="' + 22 * u + '" fill="none" stroke="#e8402a" stroke-width="' + 4 * u + '" pointer-events="none"><animate attributeName="r" values="' + 18 * u + ';' + 27 * u + ';' + 18 * u + '" dur="1.4s" repeatCount="indefinite"/></circle>' : '') +
        '<g class="mp-pt" data-k="army:' + x.id + '" style="cursor:pointer" transform="translate(' + p[0] + ' ' + (p[1] - 16 * u) + ') scale(' + u + ')"><rect x="-22" y="-34" width="44" height="46" fill="transparent"/><line x1="-12" y1="8" x2="-12" y2="-32" stroke="#2a1a10" stroke-width="2.5"/><path d="M-12 -32 h22 v20 h-22 Z" fill="' + c + '" stroke="#fff" stroke-width="1.5"/><text x="-1" y="-17" font-size="13" text-anchor="middle" fill="#fff" font-weight="bold">' + esc(((K.fac[x.f] || {}).n || '軍').charAt(0)) + '</text><path d="M-16 8 q4 -8 8 0 M-6 8 q4 -8 8 0 M4 8 q4 -8 8 0" fill="none" stroke="#2a1a10" stroke-width="3"/></g>';
    }).join('') + (window.V7Host ? V7Host.marks(s, view, u) : '');
  }
  function yokaiLayer(u) { return view !== 'jp' ? '' : (yokai || []).map(function (y, i) { return '<g class="mp-pt" data-k="yokai:' + i + '" style="cursor:pointer"><path d="M' + y[0] + ' ' + (y[1] - 12 * u) + ' L' + (y[0] + 10 * u) + ' ' + y[1] + ' L' + y[0] + ' ' + (y[1] + 12 * u) + ' L' + (y[0] - 10 * u) + ' ' + y[1] + ' Z" fill="#5a2a7a" stroke="#e8d0ff" stroke-width="' + 1.5 * u + '"><animate attributeName="opacity" values="1;.55;1" dur="1.6s" repeatCount="indefinite"/></path></g>'; }).join(''); }
  function castleLayer(s, u, far) { // 妖魔城畫在國的下面，兩者重疊時點到的一定是國
    var cl = (s.flags && s.flags.clearedCastles) || []; return view !== 'jp' ? '' : Object.keys(D.castles).map(function (k) { var p = D.castles[k], done = cl.indexOf(k) >= 0, r = 15 * u; return '<g class="mp-pt" data-k="castle:' + k + '" style="cursor:pointer"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" fill="' + (done ? '#d5c9e8' : '#6c3483') + '" stroke="#2c1245" stroke-width="' + 2.5 * u + '"/><text x="' + p[0] + '" y="' + (p[1] + 5 * u) + '" font-size="' + 14 * u + '" text-anchor="middle" fill="#fff">' + (done ? '✓' : '妖') + '</text>' + (far ? '' : T(p[0], p[1] + r + 15 * u, 13, u, CAST[k][0], '#2c1245')) + '</g>'; }).join('');
  }
  function drawLayer() {
    var g = $('mp-layer'); if (!g) return;
    var s = G.getState(), u = px(), far = u > 1.45, near = vb[2] < 760 && view === 'jp', h = landLayer(G.state, u), cur = curKuni(s), fac = K.fac;
    K.roads.forEach(function (r) {
      var a = K.by[r[0]], b = K.by[r[1]]; if (!a || !b) return;
      if (a.land !== b.land) { var pt = a.land === view ? a : b.land === view ? b : null, to = pt === a ? b : a; if (pt) h += '<g class="mp-pt" data-k="kuni:' + pt.i + '" style="cursor:pointer"><text x="' + (pt.x - 34 * u) + '" y="' + (pt.y + 8 * u) + '" font-size="' + 22 * u + '" text-anchor="middle">⛵</text>' + T(pt.x - 34 * u, pt.y + 26 * u, 11, u, esc(r[2]) + '→' + esc(to.n), '#1d4a6a') + '</g>'; return; }
      if (a.land !== view) return; h += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="#7a4a1c" stroke-opacity=".75" stroke-width="' + 3 * u + '" stroke-dasharray="' + 7 * u + ' ' + 5 * u + '" stroke-linecap="round"><title>' + esc(r[2]) + '</title></line>'; });
    var RG = view === 'cn' ? K.regionsCn : K.regions; if (far || view === 'cn') Object.keys(RG).forEach(function (n) { var p = RG[n]; h += '<text x="' + p[0] + '" y="' + (p[1] - 26 * u) + '" font-size="' + 22 * u + '" text-anchor="middle" fill="#5a2a0a" opacity=".55" font-weight="bold" pointer-events="none">' + esc(n) + '</text>'; });
    h += (window.V7Land ? V7Land.layer(G.state, u, view) : '') + yokaiLayer(u) + castleLayer(s, u, far) + armyLayer(G.state, u);
    K.kuni.forEach(function (q) {
      if (q.land !== view) return;
      if (near && q.i === 0) return; // 放大到尾張時改顯示 5 據點
      var c = owner(s, q).c || '#777', here = q.i === cur, r = (here ? 13 : 10) * u;
      h += '<g class="mp-pt" data-k="kuni:' + q.i + '" style="cursor:pointer">' +
        (here ? '<circle cx="' + q.x + '" cy="' + q.y + '" r="' + r * 1.9 + '" fill="none" stroke="#e8402a" stroke-width="' + 3 * u + '"/>' : '') +
        '<rect x="' + (q.x - r) + '" y="' + (q.y - r * 0.7) + '" width="' + 2 * r + '" height="' + 1.4 * r + '" fill="' + c + '" stroke="#2a1a10" stroke-width="' + 1.5 * u + '"/>' +
        '<path d="M' + (q.x - r * 1.35) + ' ' + (q.y - r * 0.7) + ' L' + q.x + ' ' + (q.y - r * 1.8) + ' L' + (q.x + r * 1.35) + ' ' + (q.y - r * 0.7) + ' Z" fill="#2a1a10"/>' +
        (u > 1.5 && !here ? '' : T(q.x, q.y + r + 15 * u, 14, u, (conq(s)[q.i] ? '★' : '') + esc(q.n) + (u < 1.12 ? '・' + esc(q.castle) : ''), '#2a1a08')) + '</g>';
    });
    if (view === 'cn') { var fp0 = flagPos(s); g.innerHTML = h + (landOf(cur) === 'cn' ? '<g id="mp-flag" style="transition:transform .45s linear;transform:translate(' + fp0[0] + 'px,' + fp0[1] + 'px);pointer-events:none"><g transform="scale(' + u + ')"><line x1="0" y1="-4" x2="0" y2="-46" stroke="#3a2614" stroke-width="3"/><path d="M0 -46 L32 -38 L0 -28 Z" fill="#c0392b" stroke="#6b1a12" stroke-width="2"/><text x="10" y="-34" font-size="11" fill="#fff" font-weight="bold">主</text></g></g>' : ''); return; }
    if (near) Object.keys(D.locations).forEach(function (id) { var p = D.locations[id], loc = G.getLocationById(id), on = cur === 0 && s.locationId === id, r = 13 * u; h += '<g class="mp-pt" data-k="loc:' + id + '" style="cursor:pointer"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" fill="' + (on ? '#f1c40f' : '#fff7e0') + '" stroke="#3a2614" stroke-width="' + 2.5 * u + '"/><text x="' + p[0] + '" y="' + (p[1] + 5 * u) + '" font-size="' + 13 * u + '" text-anchor="middle">' + (loc && loc.type === '商業港町' ? '⚓' : loc && loc.type === '山城' ? '⛰' : '🏯') + '</text>' + T(p[0], p[1] + r + 14 * u, 13, u, esc(loc ? loc.name : id), '#2a1a08') + '</g>'; });
    var fp = flagPos(s);
    h += '<g id="mp-flag" style="transition:transform .45s linear;transform:translate(' + fp[0] + 'px,' + fp[1] + 'px);pointer-events:none"><g transform="scale(' + u + ')"><line x1="0" y1="-4" x2="0" y2="-46" stroke="#3a2614" stroke-width="3"/><path d="M0 -46 L32 -38 L0 -28 Z" fill="#c0392b" stroke="#6b1a12" stroke-width="2"/><text x="10" y="-34" font-size="11" fill="#fff" font-weight="bold">主</text></g></g>';
    g.innerHTML = h;
  }
  function flagPos(s) { if (mpos) return mpos; if (tf(s).pos) return tf(s).pos; var k = curKuni(s); if (k === 0) return D.locations[s.locationId] || D.locations.loc_kiyosu; var q = K.by[k]; return [q.x, q.y]; }
  function mapName(k) { var n = { siege_01_hirajiro: '清洲平城', siege_02_yamajiro: '霞霧山城', siege_03_hirayama: '織錦平山城', siege_04_mizujiro: '潮汐水城', siege_05_renkaku: '金鱗巨城', siege_06_hulao: '虎哮雄關', siege_07_luoyang: '中都帝城', siege_08_jingzhou: '江漢水寨城', siege_09_jiange: '劍門棧道關', siege_10_border: '邊境石堡' }; return n[k] || k; }
  function spawnYokai(s) { // 在目前所在附近的國散布 4 隻（v6 大地圖的遊蕩妖魔）
    var c = K.by[curKuni(s)]; if (c.land !== 'jp') { yokai = []; return; } var nb = K.kuni.filter(function (q) { return q.land === 'jp'; }).sort(function (a, b) { return Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y); }).slice(1, 7);
    var ids = nb.map(function (q) { return q.i; }).concat(c.i), rd = K.roads.filter(function (r) { return ids.indexOf(r[0]) >= 0 && ids.indexOf(r[1]) >= 0; }); // 妖魔待在街道中段，走過那條路才會撞上，也不會擋住城
    yokai = rd.sort(function () { return Math.random() - 0.5; }).slice(0, 4).map(function (r) { var a = K.by[r[0]], b = K.by[r[1]]; return [(a.x + b.x) / 2, (a.y + b.y) / 2, r[0], r[1]]; });
  }

  function cnBg(W, H) { // 中原地圖：程式繪製的古地圖底（原創）
    return '<rect width="' + W + '" height="' + H + '" fill="#9fb8c4"/><path d="M60 80 L1990 80 L1990 1080 C1900 1200 1840 1300 1700 1420 L60 1460 Z" fill="#e4d4a8" stroke="#7a5f30" stroke-width="5"/>' +
      '<path d="M200 420 C500 380 700 520 900 470 C1100 420 1250 520 1400 560 C1550 600 1700 520 1900 600" fill="none" stroke="#c8a24a" stroke-width="16" stroke-linecap="round" opacity=".8"/>' +
      '<path d="M240 1000 C450 900 650 1000 850 980 C1050 960 1250 1060 1450 1000 C1650 940 1800 1000 1980 960" fill="none" stroke="#5f8fb0" stroke-width="20" stroke-linecap="round" opacity=".85"/>' +
      '<text x="1650" y="470" font-size="40" fill="#8a6a20" opacity=".7">黃河</text><text x="1300" y="1110" font-size="40" fill="#2f5a70" opacity=".8">長江</text><text x="120" y="150" font-size="56" fill="#4a3515" font-weight="bold" opacity=".75">中原</text>';
  }
  function rankBar(s) { // 天下大勢：領國最多的幾家
    var c = {}, me = V7Kuni.myFac(s); K.kuni.forEach(function (q) { if (q.land === view) { var o = V7Kuni.owner(s, q.i); c[o] = (c[o] || 0) + 1; } });
    var L = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 7), w = V7Roads.arms(G.state).filter(function (x) { return landOf(x.b) === view; });
    return '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;font-size:13px">' + L.map(function (o) { var f = +o === -1 ? ME : K.fac[o]; return '<span style="border:1px solid #c9b88a;border-radius:12px;padding:2px 9px;background:' + (+o === me || +o === -1 ? '#ffeeb5' : '#fff') + '"><i style="display:inline-block;width:10px;height:10px;background:' + f.c + ';margin-right:4px"></i>' + esc(f.n) + ' ' + c[o] + '</span>'; }).join('') +
      w.map(function (x) { return '<button data-arm="' + esc(x.id) + '" style="font-size:13px;padding:2px 9px;border-radius:12px;background:#fbe3dd;border:1px solid #c0392b">⚔ ' + esc((K.fac[x.f] || {}).n) + '→' + esc(K.by[x.b].n) + (x.d < x.n ? '（' + (x.n - x.d) + ' 日後到）' : '（圍城中）') + '</button>'; }).join('') + '</div>';
  }
  function render() {
    var s = G.getState(); if (!s || !host) return;
    var flags = tf(s), d = flags.travelDays || 0, se = season(s.month), ck = K.by[curKuni(s)];
    if (!view) view = ck.land || 'jp';
    if (!vb) vb = clampVb(curKuni(s) === 0 && view === 'jp' ? D.home : view !== ck.land ? [0, 0, D.viewBox[0]] : [ck.x - 380, ck.y - 260, 760]);
    if (!yokai) spawnYokai(s);
    var W = D.viewBox[0], H = D.viewBox[1];
    host.innerHTML = '<p style="margin:2px 0;font-size:13px;color:#665"><b>目前所在：' + esc(curKuni(s) === 0 && !flags.pos ? '尾張・' + ((G.getLocationById(s.locationId) || {}).name || '') : (flags.pos ? V7Land.place(G.state) + '（野外）' : ck.n + '・' + ck.castle)) + '</b>　' + se + '　本月已過 ' + d + ' 天。' + (view === 'cn' ? '<b>中原</b>：' : '') + '點國看資訊、沿街道遠行；點空地可以離開街道自由走；放大可看到支城、名所、忍里、海賊砦（⛵＝港口，可搭船往' + (view === 'cn' ? '日本' : '中原') + '）；★＝你的領地；紫圈＝妖魔城，紫菱＝遊蕩妖魔' + (rankLv() >= 4 ? '；點相鄰敵國可出兵' : '') + '。滾輪或雙指縮放、拖曳移動。</p>' +
      '<div style="position:relative"><svg id="mp-svg" viewBox="' + vb.join(' ') + '" style="width:100%;aspect-ratio:1000/680;display:block;border-radius:10px;border:2px solid #6b5630;background:#cfc2a0;touch-action:none;cursor:grab" xmlns="' + NS + '">' +
      (view === 'cn' ? cnBg(W, H) : '<defs><mask id="mp-land-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + H + '"><image href="../assets/art2/town/worldmap_land.webp" x="0" y="0" width="' + W + '" height="' + H + '"/></mask></defs><image href="' + D.image + '" x="0" y="0" width="' + W + '" height="' + H + '"/>') + '<rect width="' + W + '" height="' + H + '" fill="' + TINT[se] + '" pointer-events="none"/><g id="mp-layer"></g></svg>' +
      '<div style="position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px">' +
      '<button id="mp-zi" title="放大" style="min-width:44px">＋</button><button id="mp-zo" title="縮小" style="min-width:44px">－</button>' + (view === 'jp' ? '<button id="mp-home" title="回到尾張">尾張</button><button id="mp-kinai" title="畿內・東海">近畿</button><button id="mp-all" title="天下全圖">天下</button><button id="mp-cn" title="看中原地圖">中原</button>' : '<button id="mp-all" title="中原全圖">全圖</button><button id="mp-jp" title="看日本地圖">日本</button>') + '<button id="mp-land" title="顯示或隱藏勢力版圖">版圖</button></div><button id="mp-stop" class="btn-primary" style="display:none;position:absolute;left:50%;bottom:12px;transform:translateX(-50%)">在下一國停下</button></div>' + rankBar(s) +
      '<div id="mp-info" style="margin-top:8px"></div>';
    drawLayer(); bind(); info(); $('mp-land').onclick = function () { showLand = !showLand; drawLayer(); }; $('mp-stop').onclick = function () { stopReq = true; this.textContent = '到下一國就停'; };
  }
  function bind() {
    host.querySelectorAll('[data-arm]').forEach(function (e) { e.onclick = function () { sel = 'army:' + e.dataset.arm; info(); }; });
    var sv = $('mp-svg'), P = {};
    $('mp-zi').onclick = function () { zoomAt(1.6, vb[0] + vb[2] / 2, vb[1] + vb[3] / 2); };
    $('mp-zo').onclick = function () { zoomAt(1 / 1.6, vb[0] + vb[2] / 2, vb[1] + vb[3] / 2); };
    if ($('mp-home')) $('mp-home').onclick = function () { setVb(D.home); };
    if ($('mp-kinai')) $('mp-kinai').onclick = function () { setVb(D.kansai); };
    if ($('mp-cn')) $('mp-cn').onclick = function () { view = 'cn'; vb = null; render(); };
    if ($('mp-jp')) $('mp-jp').onclick = function () { view = 'jp'; vb = null; render(); };
    $('mp-all').onclick = function () { setVb(view === 'cn' ? [0, 0, D.viewBox[0]] : [0, D.viewBox[1] - D.viewBox[0] * 0.68, D.viewBox[0]]); };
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
      if (!drag.moved && !Object.keys(P).length) { var t = document.elementFromPoint(e.clientX, e.clientY), g = t && t.closest && t.closest('.mp-pt'); if (g) { sel = g.dataset.k; info(); } else if (view === landOf(curKuni(G.state))) { var m = toMap(e); sel = 'free:' + Math.round(m[0]) + ',' + Math.round(m[1]); drawLayer(); info(); } }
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
      var q = K.by[+k], f = owner(s, q), rt = route(cur, q.i), sl = seaLeg(rt[1]), via = rt[1].slice(1, -1).map(function (i) { return K.by[i].n; });
      h = '<b>' + esc(q.n) + '國</b>（' + esc(q.reg) + '）　本城：' + esc(q.castle) + '　支城：' + esc(q.sub) + '、' + esc(V7Land.subName(q.i, 2)) + '<br>地形：' + esc(q.ter) + '　特產：' + esc(q.sp) +
        '<br>勢力：<span style="display:inline-block;width:12px;height:12px;background:' + f.c + ';border:1px solid #333;vertical-align:-1px"></span> ' + esc(f.n || '無主') + (f === ME ? domLine(s, q.i) : f.lord ? '（家主 ' + esc((G.getCharacterById(V7Kuni.lordOf(V7Kuni.owner(s, q.i))) || { name: f.lord }).name) + '，' + esc(f.dip || '') + '）' : '') + (sl ? '<br>途中要搭船（' + esc(sl[2]) + '），船費 ' + fare(sl) + ' 貫' : '') +
        (q.i === cur ? (tf(s).pos ? '<br>你在' + esc(V7Land.place(G.state)) + '。' : '<br><b>你目前在這裡。</b>') : '<br>從' + esc(K.by[cur].n) + '出發：約 ' + rt[0] + ' 天' + (via.length ? '，經 ' + esc(via.join('、')) : '') + (rt[1].length > 1 ? '（走' + esc(roadName(rt[1][0], rt[1][1])) + '）' : '')) + '<br>';
      if (q.i === cur) h += (q.i === 0 ? '<button class="btn-primary" id="mp-zoomowari">看尾張 5 據點</button> ' : '') + '<button class="btn-primary" id="mp-enter">' + (tf(s).pos ? '走回城下町' : '進入城下町') + '</button>' + (tf(s).pos ? '' : V7Roads.market(G.state));
      else h += '<button class="btn-primary" id="mp-trip"' + (lock || rt[0] == null || s.gold < fare(sl) ? ' disabled' : '') + '>' + (sl ? '搭船＋' : '') + '沿街道遠行（約 ' + rt[0] + ' 天' + (sl ? '，船費 ' + fare(sl) + ' 貫' : '') + '）</button>' + (sl && s.gold < fare(sl) ? '　<small style="color:#a33">盤纏不足</small>' : '');
      var si = V7Axis.sortieInfo(s, q.i); if (si.ok) h += ' <button class="btn-primary" id="mp-war"' + (lock ? ' disabled' : '') + '>出兵攻打' + esc(q.castle) + '</button>'; else if (si.why) h += '<br><small style="color:#777">出兵：' + esc(si.why) + '</small>'; V7Roads.arms(G.state).forEach(function (x) { if (x.b === q.i) h += '<div style="margin-top:8px;padding:8px;border:1px solid #c0392b;border-radius:8px;background:#fdf1ed">' + V7Roads.info(G.state, x.id) + '</div>'; });
    } else if (t === 'loc') {
      var loc = G.getLocationById(k), here = cur === 0 && s.locationId === k, back = cur === 0 ? 0 : route(cur, 0)[0], n = back + pxDays(D.locations[cur === 0 ? s.locationId : 'loc_kiyosu'] || D.locations.loc_kiyosu, D.locations[k]);
      h = '<b>' + esc(loc.name) + '</b>（' + esc(loc.type) + '）　修行×' + loc.bonuses.修行 + '・經商×' + loc.bonuses.經商 + '・結緣×' + loc.bonuses.結緣 + '<br>' + esc(loc.description) + '<br>' +
        (here ? '<button class="btn-primary" id="mp-enter">進入城下町</button>' : '<button class="btn-primary" id="mp-go"' + (lock ? ' disabled' : '') + '>前往（約 ' + n + ' 天' + (back ? '，含回尾張的路' : '') + '）</button>');
    } else if (t === 'castle') {
      var cl = (s.flags && s.flags.clearedCastles) || [], need = CAST[k][1], ok = !need || cl.indexOf(need) >= 0;
      h = '<b>' + CAST[k][0] + '</b>（妖魔城）' + (cl.indexOf(k) >= 0 ? '　已攻陷' : '') + '<br>妖魔城受結界阻隔，軍隊無法攻打，只能由主角率少數人用格子戰突入。' + (ok ? '' : '需先攻下「' + CAST[need][0] + '」。') + '<br><button class="btn-primary" id="mp-castle"' + (ok ? '' : ' disabled') + '>前往寺社祈福・出陣</button>';
    } else if (t === 'siege') {
      var sk = D.siegeKuni && K.by[D.siegeKuni[k]]; h = '<b>' + esc(mapName(k)) + '</b>（攻城目標' + (sk ? '・' + esc(sk.n) + '國' : '') + '）' + (sk ? '<br>攻城（我軍攻方）獲勝後，' + esc(sk.n) + '國會成為你的領地，每月收年貢，也會發生領地事件。' : '') + '<br><button class="btn-primary" id="mp-atk">到城（評定間）準備攻城</button> <button id="mp-def">改為守城演練</button>';
    } else if (t === 'army') { h = V7Roads.info(G.state, k) || '這支軍隊已經散去。';
    } else if (t === 'sp' || t === 'free') { h = V7Land.info(sel, lock);
    } else if (t === 'yokai') {
      h = '<b>遊蕩妖魔</b><br>街道上有妖氣聚集，放著不管會擾民。<br><button class="btn-primary" id="mp-yk">討伐（格子戰）</button>';
    }
    box.innerHTML = h; if (t === 'sp' || t === 'free') V7Land.bind(box, sel);
    box.querySelectorAll('[data-war]').forEach(function (e) { e.onclick = function () { var v = e.dataset.war.split('|'); V7Roads.joinWar(v[0], v[1]); }; if (lock) e.disabled = true; });
    box.querySelectorAll('[data-buy],[data-sell]').forEach(function (e) { e.onclick = function () { V7Roads.trade(G.state, e.dataset.buy ? 'buy' : 'sell', e.dataset.buy || e.dataset.sell); }; if (lock) e.disabled = true; });
    var b;
    if ((b = $('mp-enter'))) b.onclick = function () { window.V7Town.show(); };
    if ((b = $('mp-war'))) b.onclick = function () { V7Axis.sortie(+k); };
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
    G.advanceDays(n); G._pushLog(msg); var ev = !G.state.pendingEventId && G._checkEventTrigger(); if (ev) G.state.pendingEventId = ev.id;
  }
  /* 遠行：一天一天走，路上會遇到人、關所、妖魔與行軍；抵達下一國時可以停 */
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function trip(to) {
    var s = G.getState(), rt = route(curKuni(s), to); if (rt[0] == null || busy) return; var seq = rt[1], sl = seaLeg(seq), st = G.state, tot = 0, at = seq[0], why = ''; if (sl) st.gold -= fare(sl);
    var st0 = flagPos(G.getState()); delete tf(st).pos; busy = true; stopReq = false; info(); var sb = $('mp-stop'); if (sb && seq.length > 2) { sb.style.display = ''; sb.textContent = '在下一國停下'; }
    async function days(n) { for (; n > 0 && !G.state.ending; n--) { G.advanceDays(1); tot++; } }
    try {
      for (var i = 1; i < seq.length && !G.state.ending; i++) {
        var a = K.by[seq[i - 1]], b = K.by[seq[i]], sea = a.land !== b.land, n = V7Roads.legDays(a.i, b.i), p0 = i === 1 ? st0 : [a.x, a.y], met = {};
        for (var d = 1; d <= n && !G.state.ending; d++) {
          var t = d / n; mpos = [p0[0] + (b.x - p0[0]) * t, p0[1] + (b.y - p0[1]) * t]; await days(1); if (!sea && landOf(a.i) === view) drawLayer(); await wait(70); if (sea) continue;
          var y = (yokai || []).findIndex(function (z) { return (z[2] === a.i && z[3] === b.i || z[2] === b.i && z[3] === a.i); });
          if (y >= 0 && d === Math.ceil(n / 2)) {
            yokai.splice(y, 1); var v = await V7Roads.ask({ t: '街道上的妖氣', d: '天還沒黑，路上卻一個人也沒有。前方的霧裡有東西在動。', img: '../assets/art2/hero/m_exorcist_sengoku.webp', o: [['拔刀討伐（在此停下，進入格子戰）', 'f'], ['繞開這段路（+2 日）', 'r']] });
            if (v === 'f') { why = 'yokai'; if (t >= 0.5) at = b.i; break; } await days(2); continue;
          }
          var A = V7Roads.arms(G.state).find(function (x) { return !met[x.id] && x.d < x.n && x.d > 0 && (x.a === b.i && x.b === a.i && x.d / x.n + t >= 1 || x.a === a.i && x.b === b.i && Math.abs(x.d / x.n - t) < 0.2); });
          if (A) { met[A.id] = 1; await days(await V7Roads.meetArmy(G.state, A)); continue; }
          if (d < n && Math.random() < 0.055) await days(await V7Roads.encounter(G.state, t < 0.5 ? a.i : b.i));
        }
        if (why) break; at = b.i; if (stopReq) break;
      }
    } catch (e) { console.error('v7 trip', e); }
    mpos = null; busy = false; tf(G.state).kuni = at; if (at === 0) G.moveTo('loc_kiyosu'); view = landOf(at); vb = null;
    spend(0, (sl ? '搭船（' + sl[2] + '，船費 ' + fare(sl) + ' 貫）並' : '') + '沿街道遠行 ' + tot + ' 天，抵達' + K.by[at].n + '・' + K.by[at].castle + '。'); yokai = null; sel = 'kuni:' + at; R();
    if (why) window.V7Town.openFac('jisha', 'grid2-card'); else window.V7Map.show(host, G, R, true);
  }
  function travelLoc(id) {
    var s = G.getState(), cur = curKuni(s), pts = [], n = 0;
    var slr = null; if (cur !== 0) { var rt = route(cur, 0); n += rt[0]; slr = seaLeg(rt[1]); if (slr && G.getState().gold < fare(slr)) { alert('盤纏不足，付不起回日本的船費（' + fare(slr) + ' 貫）。'); return; } pts = rt[1].slice(1).map(function (i) { return [K.by[i].x, K.by[i].y]; }); }
    var from = cur === 0 ? (D.locations[s.locationId] || D.locations.loc_kiyosu) : D.locations.loc_kiyosu; n += pxDays(from, D.locations[id]); pts.push(D.locations[id]);
    walk(pts, function () {
      delete tf(G.state).pos; var r = G.moveTo(id); if (!r.ok) { alert(r.message); render(); return; }
      tf(G.state).kuni = 0; view = 'jp'; if (slr) G.state.gold -= fare(slr); spend(n, '旅行 ' + n + ' 天抵達 ' + (G.getLocationById(id) || {}).name + '。'); sel = 'loc:' + id; R(); window.V7Map.show(host, G, R, true);
    });
  }
  // ---- 領地（v6 的領地事件與年貢，改成 v7 的貫、名望）----
  function dom(s, i) { var f = tf(s); if (!f.dom) f.dom = {}; if (!f.dom[i]) f.dom[i] = { a: 3, c: 3, o: 50 }; return f.dom[i]; }
  function domLine(s, i) { var d = dom(s, i); return '（農業 ' + d.a + '・商業 ' + d.c + '・治安 ' + d.o + '%，每月年貢約 ' + ((d.a + d.c) * 10) + ' 貫）'; }
  var R2 = Math.random;
  var DOM_EVT = [
    ['豐收祭', function (p) { return p.a >= 3 && R2() < .3; }, function (p, n, s) { var g = p.a * 30; s.gold += g; p.o = Math.min(100, p.o + 5); return n + '稻穗豐盈，百姓舉行豐收祭：貫 +' + g + '，治安 +5%。'; }],
    ['凶作', function (p, i) { return !(window.V7Nobu && V7Nobu.canal(G.state, i)) && R2() < .08; }, function (p, n) { p.a = Math.max(1, p.a - 1); return n + '遭逢凶作，田地荒蕪：農業 -1。'; }],
    ['行商隊來訪', function (p) { return p.c >= 3 && R2() < .3; }, function (p, n, s) { var g = p.c * 35; s.gold += g; return '一支行商隊在' + n + '停留交易：貫 +' + g + '。'; }],
    ['市集繁盛', function (p) { return p.c >= 5 && p.o >= 50 && R2() < .15; }, function (p, n) { p.c = Math.min(10, p.c + 1); return n + '的市集日益繁盛：商業 +1。'; }],
    ['一揆', function (p) { return p.o < 25 && p.a >= 3 && R2() < .5; }, function (p, n, s) { s.gold = Math.max(0, s.gold - 120); p.o = Math.min(100, p.o + 10); return n + '的百姓不堪重負揭竿而起，花了 120 貫安撫：治安 +10%。'; }],
    ['時疫', function () { return R2() < .05; }, function (p, n) { p.o = Math.max(10, p.o - 10); return n + '流行時疫，人心惶惶：治安 -10%。'; }],
    ['新田開發', function (p) { return p.a >= 3 && p.a < 10 && p.o >= 55 && R2() < .15; }, function (p, n) { p.a++; return n + '的農民自發開墾新田：農業 +1。'; }],
    ['盜賊出沒', function (p) { return p.o < 50 && R2() < .2; }, function (p, n, s) { s.gold = Math.max(0, s.gold - 80); p.o = Math.max(10, p.o - 3); return n + '的街道有盜賊出沒，商旅受害：貫 -80。'; }],
    ['寺社寄進', function (p) { return p.o >= 70 && R2() < .2; }, function (p, n, s) { s.stats.名望 = Math.min(100, s.stats.名望 + 2); return n + '的寺社感念你的善政，四方傳頌：名望 +2。'; }],
    ['流民歸鄉', function (p) { return p.o >= 60 && p.a < 10 && R2() < .12; }, function (p, n) { p.a++; return '戰亂中離鄉的流民回到' + n + '：農業 +1。'; }],
    ['商人罷市', function (p) { return p.c >= 6 && p.o < 40 && R2() < .4; }, function (p, n) { p.c = Math.max(1, p.c - 1); return n + '治安敗壞，商人集體罷市：商業 -1。'; }],
    ['善政', function (p) { return p.o < 80 && R2() < .25; }, function (p, n) { p.o = Math.min(100, p.o + 5); return '你在' + n + '施行善政：治安 +5%。'; }]
  ];
  function monthDomain(core) {
    var s = core.state, f = tf(s), ids = Object.keys(f.conq || {}); if (!ids.length || !K) return;
    var tax = 0, cnt = 0;
    ids.forEach(function (i) { var d = dom(s, i); tax += (d.a + d.c) * 10; });
    s.gold += tax; core._pushLog(s.year + '年' + s.month + '月：領地年貢收入 ' + tax + ' 貫（' + ids.map(function (i) { return K.by[i].n; }).join('、') + '）。');
    ids.sort(function () { return R2() - .5; }).forEach(function (i) {
      if (cnt >= 2) return; var d = dom(s, i), e = DOM_EVT.slice().sort(function () { return R2() - .5; }).find(function (e) { return e[1](d, i); });
      if (e) { cnt++; core._pushLog(s.year + '年' + s.month + '月：【' + e[0] + '】' + e[2](d, K.by[i].n + '國', s)); }
    });
  }
  (function hook() {
    if (!K) load().catch(function () {});
    var C = window.V7Core; if (!C || !C.prototype || !C.prototype._advanceMonth) { setTimeout(hook, 300); return; }
    if (C.prototype._advanceMonth._v7dom) return;
    var orig = C.prototype._advanceMonth;
    C.prototype._advanceMonth = function (months) { var r = orig.apply(this, arguments); try { if (!K) load(); for (var i = 0; i < (months || 1); i++) monthDomain(this); } catch (e) { console.error('v7 domain', e); } return r; };
    C.prototype._advanceMonth._v7dom = 1;
  })();
  window.addEventListener('v7siege', function (e) {
    var d = e.detail || {}; if (!d.won || d.role !== 'atk' || !d.core) return;
    load().then(function () {
      var ki = d.kuni != null ? d.kuni : D.siegeKuni && D.siegeKuni[d.mapId]; if (ki == null || !K.by[ki]) return;
      var s = d.core.state, c = conq(s); if (c[ki]) return; var give = V7Axis.spoils(s, ki);
      if (give) { c[ki] = 1; dom(s, ki); }
      d.core._pushLog(s.year + '年' + s.month + '月：攻下' + K.by[ki].n + '國・' + K.by[ki].castle + (give ? '，成為你的領地！每月可收年貢。' : '，納入主家版圖。'));
      if (R) R();
    });
  });
  window.V7Map = {
    view: function (l) { return l === 'cn' ? [200, 150, 1650, 1290] : [300, 520, 1420, 940]; }, bg: function (l) { var W = D.viewBox[0], H = D.viewBox[1]; return l === 'cn' ? cnBg(W, H) : '<image href="' + D.image + '" x="0" y="0" width="' + W + '" height="' + H + '"/>'; },
    show: function (container, game, renderFn, keepView) { G = game; R = renderFn; host = container; if (!keepView) { sel = null; vb = null; view = null; } load().then(function () { if (host) { host.innerHTML = ''; render(); } }); },
    hide: function () { host = null; }, flag: function () { return flagPos(G.getState()); }, loc: function (id) { return D.locations[id]; },
    open: function (k) { sel = k; if (host && $('mp-svg')) { drawLayer(); info(); } },
    walk: async function (f) { if (busy) return; busy = true; info(); try { await f(async function (p) { mpos = p; if (host) drawLayer(); await wait(90); }); } finally { mpos = null; busy = false; } }, // 逐日移動旗子
    refresh: function () { if (host && document.body.contains(host) && $('mp-svg') && vb && !busy) { drawLayer(); info(); } },
    bind: function (game) { G = game; return load(); }, days: function (a, b) { return route(a, b)[0]; }, _dbg: { trip: function (k) { trip(k); } },
    kuni: function () { var s = G && G.getState(); return s && K ? K.by[curKuni(s)] : null; }
  };
})();
