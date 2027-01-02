/* v7.68 大地圖重畫：底圖 assets/wm3/{jp,cn}.webp（2048×1536，放大時換 12 塊兩倍解析度的圖磚），由真實地形高程資料上色而成，
 *   經緯度以各國居城為控制點扭到遊戲座標。街道是沿谷地找出來的路（data/v7_paths.json）。城、町、里用 assets/wm2 的立體小圖。地圖是全螢幕（body.mp-full）。
 * v7.17：加上 v6 的領地事件（攻下的國每月可能發生豐收、一揆等，另有年貢）、攻城獲勝後該國改為主角領地、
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
  var G, R, host, D = null, K = null, sel = null, vb = null, busy = false, W3 = {}, drag = null, yokai = null, view = null;
  var ME = { n: '主角領地', c: '#f1c40f', lord: '你', dip: '自家' };
  var CAST = { fox_castle: ['狐火城', null], oni_fort: ['大江鬼城', 'fox_castle'], eclipse_keep: ['蝕月魔城', 'oni_fort'] };
  var NS = 'http://www.w3.org/2000/svg';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function season(m) { return m >= 3 && m <= 5 ? '春' : m >= 6 && m <= 8 ? '夏' : m >= 9 && m <= 11 ? '秋' : '冬'; }
  var TINT = { 春: 'rgba(255,190,210,.08)', 夏: 'rgba(120,200,120,.06)', 秋: 'rgba(220,120,40,.10)', 冬: 'rgba(220,235,255,.12)' };

  function load() {
    if (D && K) return Promise.resolve();
    return Promise.all([fetch('./data/v7_worldmap.json?v=768').then(function (r) { return r.json(); }), V7Kuni.load(), fetch('./data/v7_paths.json?v=768').then(function (r) { return r.json(); })])
      .then(function (a) { D = a[0]; K = a[1]; W3 = a[2]; });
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
  // 海賊有自家的船：兩國都靠海就走水路，比翻山快就搭船
  function sail(a, b) { var s = G && G.state, p = s && window.V7Hyojo && V7Hyojo.pathOf(s), x = K.by[a], y = K.by[b]; return p && p.id === 'pirate' && x.ter === '沿海' && y.ter === '沿海' && x.land === y.land ? Math.max(2, Math.round(pxDays([x.x, x.y], [y.x, y.y]) * 0.8) + 1) : 0; }
  function route(a, b) { var r = road(a, b), n = a === b ? 0 : sail(a, b); return n && (r[0] == null || n < r[0]) ? [n, [a, b], 1] : r; }
  function road(a, b) {
    if (a === b) return [0, [a]];
    var dist = {}, prev = {}, Q = K.kuni.map(function (q) { return q.i; }); dist[a] = 0;
    while (Q.length) {
      Q.sort(function (x, y) { return (dist[x] == null ? 1e9 : dist[x]) - (dist[y] == null ? 1e9 : dist[y]); });
      var u = Q.shift(); if (dist[u] == null || u === b) break;
      K.roads.forEach(function (r) {
        var v = r[0] === u ? r[1] : r[1] === u ? r[0] : -1; if (v < 0 || !K.by[v]) return;
        var d = dist[u] + Math.max(1, Math.round((r[3] * 4 + 2) * V7Rep.roadF(u, v))); if (dist[v] == null || d < dist[v]) { dist[v] = d; prev[v] = u; }
      });
    }
    if (dist[b] == null) return [null, []];
    var seq = [], c = b; while (c !== undefined) { seq.unshift(c); c = prev[c]; } return [dist[b], seq];
  }
  function roadName(a, b) { var r = K.roads.find(function (r) { return (r[0] === a && r[1] === b) || (r[0] === b && r[1] === a); }); return r ? r[2] : ''; }

  // ---- 視角 ----
  function px() { var sv = $('mp-svg'); return sv && sv.clientWidth ? vb[2] / sv.clientWidth : vb[2] / 900; } // 1 螢幕像素＝幾個地圖單位
  function ratio() { var sv = $('mp-svg'); return sv && sv.clientWidth ? sv.clientHeight / sv.clientWidth : innerHeight / innerWidth; }
  function clampVb(v) {
    var W = D.viewBox[0], H = D.viewBox[1], r = ratio(), w = Math.max(170, Math.min(W, H / r, v[2])), h = w * r;
    return [Math.max(0, Math.min(W - w, v[0])), Math.max(0, Math.min(H - h, v[1])), w, h];
  }
  function around(x, y, w) { var r = ratio(); return [x - w / 2, y - w * r / 2, w]; }
  function fitW(n) { return Math.max(300, Math.min(n, ($('mp-svg') ? $('mp-svg').clientWidth : innerWidth) * 0.8)); }
  var drawn = null, raf = 0;
  function setVb(v) { // 平移一小段時只搬視窗，移遠了或縮放了才重畫圖示
    vb = clampVb(v); var sv = $('mp-svg'); if (!sv) return; sv.setAttribute('viewBox', vb.join(' ')); if (drawn && Math.abs(drawn[2] - vb[2]) < 0.5 && Math.abs(drawn[0] - vb[0]) < vb[2] * 0.2 && Math.abs(drawn[1] - vb[1]) < vb[3] * 0.2) return; if (!raf) raf = requestAnimationFrame(function () { raf = 0; if ($('mp-svg')) drawLayer(); });
  }
  function zoomAt(f, cx, cy) { setVb([cx - (cx - vb[0]) / f, cy - (cy - vb[1]) / f, vb[2] / f]); }
  function toMap(e) { var sv = $('mp-svg'), r = sv.getBoundingClientRect(); return [vb[0] + (e.clientX - r.left) / r.width * vb[2], vb[1] + (e.clientY - r.top) / r.height * vb[3]]; }

  // ---- 圖層（縮放後重畫，圖示保持螢幕大小）----
  function T(x, y, size, u, txt, fill, extra) { return '<text x="' + x + '" y="' + y + '" font-size="' + size * u + '" text-anchor="middle" fill="' + fill + '" font-weight="bold" stroke="#1c1208" stroke-width="' + 3 * u + '" stroke-linejoin="round" paint-order="stroke" ' + (extra || '') + '>' + txt + '</text>'; }
  function tw(t, z) { var n = 0; for (var i = 0; i < t.length; i++) n += t.charCodeAt(i) > 255 ? 1 : 0.58; return n * z; }
  function plate(x, y, u, z, t, col, on) { var w = tw(t, z) + 16, h = z + 8; return '<g transform="translate(' + x + ' ' + y + ') scale(' + u + ')"><rect x="' + -w / 2 + '" y="0" width="' + w + '" height="' + h + '" rx="4" fill="' + (on ? '#5a1c10' : '#1d140c') + '" fill-opacity=".84" stroke="' + (on ? '#ffd23a' : '#c9a24a') + '" stroke-opacity=".8" stroke-width="1"/><rect x="' + (-w / 2 + 1) + '" y="1" width="5" height="' + (h - 2) + '" rx="2" fill="' + col + '"/><text x="3" y="' + (z + 1.5) + '" font-size="' + z + '" text-anchor="middle" fill="#fff4dc" font-weight="bold">' + t + '</text></g>'; }
  function pic(n, x, y, w, extra) { return '<ellipse cx="' + (x + w * 0.06) + '" cy="' + (y + w * 0.17) + '" rx="' + w * 0.47 + '" ry="' + w * 0.2 + '" fill="#0a1204" opacity=".34"/><image href="../assets/wm2/' + n + '.webp" x="' + (x - w / 2) + '" y="' + (y - w * 0.56) + '" width="' + w + '" height="' + w + '" preserveAspectRatio="xMidYMid meet"' + (extra || '') + '/>'; }
  /* 街道：v7_paths.json 沿谷地找好的路；t 從 0 到 1 */
  function way(a, b) { var p = W3[a + '-' + b]; if (p) return p; p = W3[b + '-' + a]; return p ? p.slice().reverse() : [[K.by[a].x, K.by[a].y], [K.by[b].x, K.by[b].y]]; }
  function along(P, t) { var L = 0, i, d = []; for (i = 1; i < P.length; i++) { d[i] = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L += d[i]; } t *= L; for (i = 1; i < P.length; i++) { if (t <= d[i] || i === P.length - 1) { var k = d[i] ? Math.min(1, t / d[i]) : 0; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; } t -= d[i]; } return P[0].slice(0, 2); }
  function roadD(P) { var a = '', b = '', i; for (i = 1; i < P.length; i++) { var sea = P[i].length > 2 || P[i - 1].length > 2, q = 'M' + P[i - 1][0] + ' ' + P[i - 1][1] + 'L' + P[i][0] + ' ' + P[i][1]; if (sea) b += q; else a += (a && a.slice(-String(P[i - 1][0] + ' ' + P[i - 1][1]).length) === P[i - 1][0] + ' ' + P[i - 1][1]) ? 'L' + P[i][0] + ' ' + P[i][1] : q; } return [a, b]; }
  /* 勢力版圖：每國取離它最近的一塊地（沃羅諾伊），只在不同勢力的交界畫線 */
  function wob(x, y) { return [Math.sin(y * 0.071 + x * 0.013) * 7 + Math.sin(y * 0.19 + x * 0.07) * 3.4, Math.sin(x * 0.067 - y * 0.017) * 7 + Math.sin(x * 0.17 + y * 0.09 + 2) * 3.4]; } // 讓國界彎彎曲曲；位移只看座標，相鄰兩國才會貼合
  function wavy(A, B) { var n = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 9)), o = ''; for (var i = 0; i <= n; i++) { var x = A[0] + (B[0] - A[0]) * i / n, y = A[1] + (B[1] - A[1]) * i / n, w = wob(x, y); o += (i ? 'L' : '') + (x + w[0]).toFixed(1) + ' ' + (y + w[1]).toFixed(1); } return o; }
  var CELL = {}, showLand = true, strong = false, mpos = null, stopReq = false;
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
      var P = C[i], o = V7Kuni.owner(s, +i), c = o === -1 ? ME.c : (K.fac[o] || {}).c || '#777', mine = o === -1 || o === me; if (!P.length) return;
      if (!P.d) P.d = P.map(function (p, j) { return wavy(p, P[(j + 1) % P.length]); }); // 每邊的彎線只算一次
      h += '<path d="M' + P.d.join('L') + 'Z" fill="' + c + '" fill-opacity="' + (strong ? 0.52 : mine ? 0.24 : 0.13) + '"/>';
      P.forEach(function (p, j) { if (p[2] !== -1 && V7Kuni.owner(s, p[2]) !== o) b += '<path d="M' + P.d[j] + '" stroke="' + c + '" stroke-opacity=".55" stroke-width="' + 7 * u + '" stroke-linejoin="round"/><path d="M' + P.d[j] + '" stroke="#fff6dc" stroke-opacity=".75" stroke-width="' + 1.5 * u + '" stroke-dasharray="' + 6 * u + ' ' + 3 * u + '"/>'; });
    }); return '<g pointer-events="none" fill="none" mask="url(#mp-land-mask)">' + h + b + '</g>';
  }
  function armyLayer(s, u) {
    return V7Roads.arms(s).filter(function (x) { return landOf(x.b) === view; }).map(function (x) {
      var p = V7Roads.pos(x), c = (K.fac[x.f] || {}).c || '#777', q = K.by[x.b], on = x.d >= x.n, me = V7Kuni.myFac(s), hot = V7Kuni.owner(s, x.b) === -1 || V7Kuni.owner(s, x.b) === me;
      return '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q.x + '" y2="' + q.y + '" stroke="' + (hot ? '#e8402a' : c) + '" stroke-width="' + 4 * u + '" stroke-opacity=".8" stroke-dasharray="' + 3 * u + ' ' + 5 * u + '" pointer-events="none"/>' + (on ? '<circle cx="' + q.x + '" cy="' + q.y + '" r="' + 22 * u + '" fill="none" stroke="#e8402a" stroke-width="' + 4 * u + '" pointer-events="none"><animate attributeName="r" values="' + 18 * u + ';' + 27 * u + ';' + 18 * u + '" dur="1.4s" repeatCount="indefinite"/></circle>' : '');
    }).join('') + (window.V7Host ? V7Host.marks(s, view, u) : '');
  }
  function drawLayer() {
    var g = $('mp-layer'); if (!g) return; drawn = vb.slice(); tiles();
    var s = G.getState(), u = px(), far = u > 1.45, near = u < 0.62 && view === 'jp', h = landLayer(G.state, u), cur = curKuni(s), I = [], mx = vb[2] * 0.25 + 60 * u, my = vb[3] * 0.25 + 60 * u, big = Math.max(far ? 34 : 46, Math.min(104, 62 / Math.pow(u, 0.62))) * u;
    function inn(x, y) { return x > vb[0] - mx && x < vb[0] + vb[2] + mx && y > vb[1] - my && y < vb[1] + vb[3] + my; }
    var rd = '', rs = '', rg = '', ty = ''; K.roads.forEach(function (r) {
      var a = K.by[r[0]], b = K.by[r[1]]; if (!a || !b) return;
      if (a.land !== b.land) { var pt = a.land === view ? a : b.land === view ? b : null, to = pt === a ? b : a; if (pt) I.push([pt.y - 12 * u, '<g class="mp-pt" data-k="kuni:' + pt.i + '" style="cursor:pointer">' + pic(view === 'cn' ? 'port_cn' : 'port_jp', pt.x + (view === 'cn' ? 58 : -58) * u, pt.y - 34 * u, 52 * u) + plate(pt.x + (view === 'cn' ? 58 : -58) * u, pt.y - 18 * u, u, 12, '往' + esc(to.n), '#3a8fd0') + '</g>']); return; }
      if (a.land !== view) return; var d = roadD(way(a.i, b.i)); rd += d[0]; rs += d[1]; if (V7Rep.road(a.i, b.i)) rg += d[0]; });
    h += '<g fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"><path d="' + rd + '" stroke="#3a2410" stroke-opacity=".55" stroke-width="' + 5.4 * u + '"/><path d="' + rd + '" stroke="#f0dca8" stroke-opacity=".95" stroke-width="' + 2.8 * u + '"/>' + (rg ? '<path d="' + rg + '" stroke="#6b4a1c" stroke-width="' + 7.4 * u + '"/><path d="' + rg + '" stroke="#fff6da" stroke-width="' + 4.4 * u + '"/>' : '') + '<path d="' + rs + '" stroke="#fff" stroke-opacity=".8" stroke-width="' + 2.4 * u + '" stroke-dasharray="' + 2 * u + ' ' + 7 * u + '"/></g>';
    /* 小地點：依重要程度排隊，擠在一起的改成一個小圓點，放大就會展開；地名也一樣，會疊住的先不寫 */
    var spots = [], LB = []; K.kuni.forEach(function (q) { if (q.land === view) spots.push([q.x, q.y, big * 0.5]); }); if (view === 'jp') Object.keys(D.castles).forEach(function (k) { spots.push([D.castles[k][0], D.castles[k][1], big * 0.36]); }); if (near) Object.keys(D.locations).forEach(function (k) { spots.push([D.locations[k][0], D.locations[k][1], big * 0.36]); });
    function lab(x, y, z, txt, col, on, pri, dk) { LB.push([pri, x, y, z, txt, col, on, dk]); }
    var RANKP = { m: 1, s: 2, u: 3, n: 4, p: 4, z: 5 };
    if (window.V7Land && u <= 0.98) V7Land.icons(G.state, view).filter(function (p) { return inn(p.x, p.y) && !(near && /^[sum]:0$/.test(p.id)); }).sort(function (a, b) { return RANKP[a.id[0]] - RANKP[b.id[0]]; }).forEach(function (p) {
      var w = big * (p.w || 0.52), on = sel === 'sp:' + p.id, hit = !on && spots.some(function (o) { return Math.abs(o[0] - p.x) < (o[2] + w * 0.36) * 0.86 && Math.abs(o[1] - p.y) < (o[2] + w * 0.36) * 0.62; });
      if (hit) { I.push([p.y - 2, '<g class="mp-pt" data-k="sp:' + p.id + '" style="cursor:pointer"><circle cx="' + p.x + '" cy="' + p.y + '" r="' + 11 * u + '" fill="transparent"/><circle cx="' + p.x + '" cy="' + p.y + '" r="' + 4.5 * u + '" fill="' + (p.col || p.c) + '" stroke="#1d140c" stroke-width="' + 1.6 * u + '"/></g>']); return; }
      spots.push([p.x, p.y, w * 0.36]); I.push([p.y, '<g class="mp-pt" data-k="sp:' + p.id + '" style="cursor:pointer">' + pic(p.img, p.x, p.y, w, p.dim ? ' opacity=".86"' : '') + (p.col ? '<path d="M' + (p.x + w * 0.3) + ' ' + (p.y - w * 0.1) + 'v' + -w * 0.55 + 'h' + w * 0.3 + 'v' + w * 0.24 + 'h' + -w * 0.3 + '" fill="' + p.col + '" stroke="#fff" stroke-width="' + u + '"/>' : '') + '</g>']);
      if (u < 0.8 || on) lab(p.x, p.y + w * 0.24, 12, (p.seen ? '✓' : '') + esc(p.n), p.col || p.c, on, on ? 0 : 2 + RANKP[p.id[0]], null);
    });
    if (u <= 0.98) V7Hako.spots(G.state, view).forEach(function (p) { if (!inn(p.x, p.y)) return; var w = big * 0.5; spots.push([p.x, p.y, w * 0.36]); I.push([p.y, '<g class="mp-pt" data-k="kuni:' + p.k + '" style="cursor:pointer">' + pic(view === 'cn' ? 'cn_branch' : 'jp_fort', p.x, p.y, w) + '<path d="M' + (p.x + w * 0.3) + ' ' + (p.y - w * 0.1) + 'v' + -w * 0.55 + 'h' + w * 0.3 + 'v' + w * 0.24 + 'h' + -w * 0.3 + '" fill="#ffc81e" stroke="#fff" stroke-width="' + u + '"/></g>']); if (u < 0.8) lab(p.x, p.y + w * 0.24, 12, esc(p.n), '#ffc81e', 0, 5, null); });
    if (view === 'jp') { var cl = (s.flags && s.flags.clearedCastles) || []; Object.keys(D.castles).forEach(function (k) { var p = D.castles[k], done = cl.indexOf(k) >= 0; if (!inn(p[0], p[1])) return; I.push([p[1] - 1, '<g class="mp-pt" data-k="castle:' + k + '" style="cursor:pointer"><circle cx="' + p[0] + '" cy="' + (p[1] - 4 * u) + '" r="' + big * 0.42 + '" fill="' + (done ? '#d8c8f0' : '#7a2fb0') + '" opacity=".42">' + (done ? '' : '<animate attributeName="opacity" values=".25;.6;.25" dur="2.2s" repeatCount="indefinite"/>') + '</circle>' + pic('poi_hj', p[0], p[1], big * 0.62) + '</g>']); if (!far) lab(p[0], p[1] + big * 0.15, 12, (done ? '✓' : '') + CAST[k][0], '#a04fe0', 0, 2, 'castle:' + k); });
      (yokai || []).forEach(function (y, i) { I.push([y[1] + 1, '<g class="mp-pt" data-k="yokai:' + i + '" style="cursor:pointer" transform="translate(' + y[0] + ' ' + y[1] + ') scale(' + u + ')"><circle r="19" fill="transparent"/><g><animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur="1.8s" repeatCount="indefinite"/><path d="M0 -20 C13 -9 14 3 8 10 C3 15 -5 15 -9 9 C-14 2 -7 -4 -6 -10 C-2 -8 0 -13 0 -20Z" fill="#8a3fe0" stroke="#f0dcff" stroke-width="1.8"/><circle cx="-3" cy="3" r="2" fill="#fff"/><circle cx="4" cy="3" r="2" fill="#fff"/></g></g>']); }); }
    var LN = {}; K.kuni.forEach(function (q) { var o = V7Kuni.owner(G.state, q.i); LN[o] = (LN[o] || 0) + 1; }); function rankZ(i) { var o = V7Kuni.owner(G.state, i); return V7Kuni.capital(G.state, o) !== i ? 0.8 : LN[o] >= 4 ? 1.3 : LN[o] >= 2 ? 1.12 : 0.96; } // 大勢力的本城畫大一點
    K.kuni.forEach(function (q) {
      if (q.land !== view || !inn(q.x, q.y) || near && q.i === 0) return; // 放大到尾張時改顯示 5 據點
      var c = owner(s, q).c || '#777', here = q.i === cur, m = !!conq(s)[q.i];
      I.push([q.y, '<g class="mp-pt" data-k="kuni:' + q.i + '" style="cursor:pointer">' + (sel === 'kuni:' + q.i ? '<ellipse cx="' + q.x + '" cy="' + (q.y + big * 0.08) + '" rx="' + big * 0.6 + '" ry="' + big * 0.3 + '" fill="#ffd84a" fill-opacity=".25" stroke="#ffd84a" stroke-width="' + 2.5 * u + '"/>' : '') + pic(view + '_main', q.x, q.y, big * rankZ(q.i)) +
        '<g transform="translate(' + q.x + ' ' + (q.y - big * 0.56) + ') scale(' + u * (far ? 0.2 : 0.27) + ') translate(-50 -50)">' + V7Mon.badge(owner(s, q)) + '</g>' + (window.V7Kuwa && V7Kuwa.sick(G.state, q.i) ? '<g transform="translate(' + (q.x - big * 0.36) + ' ' + (q.y - big * 0.2) + ') scale(' + u * (far ? 0.8 : 1) + ')"><circle r="12" fill="#5a2d73" stroke="#f0dcff" stroke-width="1.8"/><text y="5" font-size="14" text-anchor="middle" fill="#fff" font-weight="bold">疫</text></g>' : '') + '</g>']);
      if (u <= 2.1 || here || m) lab(q.x, q.y + big * 0.26, far ? 12 : 14, (m ? '★' : '') + esc(q.n) + (u < 1 ? '・' + esc(q.castle) : ''), c, here, here ? 0 : 1, 'kuni:' + q.i);
    });
    if (near) Object.keys(D.locations).forEach(function (id) { var p = D.locations[id], loc = G.getLocationById(id), on = cur === 0 && s.locationId === id, t = loc && loc.type; I.push([p[1], '<g class="mp-pt" data-k="loc:' + id + '" style="cursor:pointer">' + pic(t === '商業港町' ? 'port_jp' : t === '山城' ? 'jp_branch' : 'jp_main', p[0], p[1], big * 0.62) + '</g>']); lab(p[0], p[1] + big * 0.16, 13, esc(loc ? loc.name : id), '#ffd23a', on, 1, 'loc:' + id); });
    I.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (x) { h += x[1]; });
    var put = []; LB.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (l) { // 地名依重要程度貼上，疊到別人的就不貼
      var W = (tw(l[4], l[3]) + 16) * u, H = (l[3] + 8) * u, x0 = l[1] - W / 2, y0 = l[2]; if (l[0] > (far ? 1 : 0) && put.some(function (o) { return x0 < o[0] + o[2] && x0 + W > o[0] && y0 < o[1] + o[3] && y0 + H > o[1]; })) return;
      put.push([x0, y0, W, H]); ty += (l[7] ? '<g class="mp-pt" data-k="' + l[7] + '" style="cursor:pointer">' : '<g pointer-events="none">') + plate(l[1], l[2], u, l[3], l[4], l[5], l[6]) + '</g>';
    }); h += ty;
    var RG = view === 'cn' ? K.regionsCn : K.regions; if (far) Object.keys(RG).forEach(function (n) { var p = RG[n]; h += '<text x="' + p[0] + '" y="' + (p[1] - 30 * u) + '" font-size="' + 21 * u + '" letter-spacing="' + 5 * u + '" text-anchor="middle" fill="#fff7dc" stroke="#2a1a08" stroke-width="' + 4 * u + '" paint-order="stroke" opacity=".82" font-weight="bold" pointer-events="none">' + esc(n) + '</text>'; });
    h += armyLayer(G.state, u); if (sel && sel.indexOf('free:') === 0) { var fp = sel.slice(5).split(','); h += '<g transform="translate(' + fp[0] + ' ' + fp[1] + ') scale(' + u + ')" pointer-events="none"><ellipse rx="14" ry="7" fill="none" stroke="#fff" stroke-width="3"/><path d="M0 0V-26M0 -26L16 -20L0 -14" stroke="#fff" stroke-width="2.4" fill="#e8402a"/></g>'; }
    g.innerHTML = h; // 主角、武將、軍隊由 v7_walk.js 另畫一層
  }
  function tiles() { // 放大時補上兩倍解析度的圖磚，載過的留著
    var g = $('mp-tiles'); if (!g || px() * (window.devicePixelRatio > 1 ? 0.75 : 1) > 0.95) return; for (var y = 0; y < 3; y++) for (var x = 0; x < 4; x++) { var X = x * 512, Y = y * 512, id = 'mp-t' + x + y; if ($(id) || X > vb[0] + vb[2] || X + 512 < vb[0] || Y > vb[1] + vb[3] || Y + 512 < vb[1]) continue; var i = document.createElementNS(NS, 'image'); i.id = id; i.setAttribute('href', '../assets/wm3/' + view + '_' + x + y + '.webp'); i.setAttribute('x', X); i.setAttribute('y', Y); i.setAttribute('width', 512.6); i.setAttribute('height', 512.6); g.appendChild(i); }
  }
  function flagPos(s) { if (mpos) return mpos; if (tf(s).pos) return tf(s).pos; var k = curKuni(s); if (k === 0) return D.locations[s.locationId] || D.locations.loc_kiyosu; var q = K.by[k]; return [q.x, q.y]; }
  function mapName(k) { var n = { siege_01_hirajiro: '清洲平城', siege_02_yamajiro: '霞霧山城', siege_03_hirayama: '織錦平山城', siege_04_mizujiro: '潮汐水城', siege_05_renkaku: '金鱗巨城', siege_06_hulao: '虎哮雄關', siege_07_luoyang: '中都帝城', siege_08_jingzhou: '江漢水寨城', siege_09_jiange: '劍門棧道關', siege_10_border: '邊境石堡' }; return n[k] || k; }
  function spawnYokai(s) { // 在目前所在附近的國散布 4 隻（v6 大地圖的遊蕩妖魔）
    var c = K.by[curKuni(s)]; if (c.land !== 'jp') { yokai = []; return; } var nb = K.kuni.filter(function (q) { return q.land === 'jp'; }).sort(function (a, b) { return Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y); }).slice(1, 7);
    var ids = nb.map(function (q) { return q.i; }).concat(c.i), rd = K.roads.filter(function (r) { return ids.indexOf(r[0]) >= 0 && ids.indexOf(r[1]) >= 0; }); // 妖魔待在街道中段，走過那條路才會撞上，也不會擋住城
    yokai = rd.sort(function () { return Math.random() - 0.5; }).slice(0, 4).map(function (r) { var a = K.by[r[0]], b = K.by[r[1]]; return [(a.x + b.x) / 2, (a.y + b.y) / 2, r[0], r[1]]; });
  }

  function bg(l) { return '<image href="../assets/wm3/' + l + '.webp" x="0" y="0" width="' + D.viewBox[0] + '" height="' + D.viewBox[1] + '"/>'; }
  function rankBar(s) { // 天下大勢：領國最多的幾家
    var c = {}, me = V7Kuni.myFac(s); K.kuni.forEach(function (q) { if (q.land === view) { var o = V7Kuni.owner(s, q.i); c[o] = (c[o] || 0) + 1; } });
    var L = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 7), w = V7Roads.arms(G.state).filter(function (x) { return landOf(x.b) === view; });
    return '<div class="mp-rk">' + L.map(function (o) { var f = +o === -1 ? ME : K.fac[o]; return '<span' + (+o === me || +o === -1 ? ' class="me"' : '') + '><i style="background:' + f.c + '"></i>' + esc(f.n) + ' ' + c[o] + '</span>'; }).join('') +
      w.map(function (x) { return '<button data-arm="' + esc(x.id) + '">⚔ ' + esc((K.fac[x.f] || {}).n) + '→' + esc(K.by[x.b].n) + (x.d < x.n ? '（' + (x.n - x.d) + ' 日後到）' : '（圍城中）') + '</button>'; }).join('') + '</div>';
  }
  function fitTop() { var t = host && host.querySelector('.mp-top'); if (t) document.body.style.setProperty('--mpt', Math.round(t.getBoundingClientRect().bottom + 8) + 'px'); } // 勢力與出兵通知換行時，左側的主命牌、人生牌跟著往下讓
  function css() {
    if ($('mp-css')) return; var e = document.createElement('style'); e.id = 'mp-css'; e.textContent = 'body.scene-mode.mp-full{overflow:hidden}body.scene-mode.mp-full #scene-card{position:fixed!important;inset:0;z-index:60;margin:0;padding:0;border:0;border-radius:0;display:flex;flex-direction:column;background:#14304a;max-width:none}' +
      'body.mp-full #scene-card .sc-top{margin:0;padding:6px 10px;background:linear-gradient(#3a2c1c,#221910);border-bottom:2px solid #8d6d34;color:#f4ead6;gap:6px 8px}body.mp-full #scene-card .sc-top button{font:15px "Microsoft JhengHei",sans-serif;background:linear-gradient(#54432e,#33281b);color:#f8eed8;border:1px solid #a9843f;border-radius:5px;padding:6px 11px;cursor:pointer}body.mp-full #scene-card .sc-top button.on{background:linear-gradient(#d6a43c,#9a6a1c);color:#201303}body.mp-full #scene-card .sc-hud,body.mp-full #cal-chip,body.mp-full #cal-chip *{color:#f4ead6}body.mp-full #sc-classic{display:none}body.mp-full #sc-view{flex:1;min-height:0;position:relative}' +
      '#mp-svg{position:absolute;inset:0;width:100%;height:100%;display:block;background:#2a6a98;touch-action:none;cursor:grab;font-family:"Microsoft JhengHei",sans-serif;user-select:none;-webkit-user-select:none}.mp-btn{position:absolute;right:10px;top:10px;display:flex;flex-direction:column;gap:6px;z-index:2}.mp-w button{font:15px "Microsoft JhengHei",sans-serif;background:linear-gradient(#54432ef0,#33281bf0);color:#f8eed8;border:1px solid #a9843f;border-radius:6px;padding:8px 10px;min-width:46px;cursor:pointer;box-shadow:0 2px 6px #0006}.mp-w button.on{background:#d6a43c;color:#201303}.mp-w button:disabled{opacity:.45}.mp-w button.btn-primary{background:linear-gradient(#a83a26,#6a1a10);border-color:#e0a850;color:#fff;margin:3px 2px}' +
      '.mp-top{position:absolute;left:10px;top:10px;right:80px;z-index:1;pointer-events:none}.mp-top>*{pointer-events:auto}.mp-at{display:inline-block;background:#1d140ce0;color:#fff4dc;border:1px solid #a9843f;border-radius:6px;padding:5px 12px;font-size:15px}.mp-at b{color:#ffe08a}.mp-rk{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;font-size:13px}.mp-rk span{background:#1d140cc8;color:#fff4dc;border-radius:11px;padding:2px 10px}.mp-rk span.me{outline:1px solid #ffd23a}.mp-rk i{display:inline-block;width:10px;height:10px;margin-right:5px;border-radius:2px}.mp-w .mp-rk button{font-size:13px;padding:2px 10px;background:#8a2a1c;box-shadow:none}' +
      '#mp-info{position:absolute;left:10px;bottom:10px;width:min(460px,calc(100% - 20px));max-height:56%;overflow:auto;z-index:3;box-sizing:border-box;background:linear-gradient(#2c2218f5,#1a130df5);border:2px solid #a9843f;border-radius:10px;padding:12px 40px 12px 16px;color:#f4ead6;font-size:15px;line-height:1.65;box-shadow:0 6px 24px #0008}#mp-info:empty{display:none}#mp-info b{color:#ffe08a}#mp-info small{color:#cdbd9c!important}#mp-info div{color:inherit;background:#0003!important}#mp-info .mp-x{position:absolute;right:8px;top:8px;min-width:0;padding:2px 9px}#mp-stop{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);z-index:4}#mp-fast{position:absolute;right:10px;bottom:72px;z-index:4}.mp-help{max-width:520px;margin-top:6px;background:#1d140cf0;color:#fff4dc;border:1px solid #a9843f;border-radius:8px;padding:10px 14px;font-size:14px;line-height:1.7}' +
      '@media(max-width:700px){body.mp-full #scene-card .sc-top{padding:4px 6px;font-size:12px}body.mp-full #scene-card .sc-top button{font-size:14px;padding:5px 9px}body.mp-full .sc-top .sc-hud{flex:1 1 100%;order:5;font-size:12px;line-height:1.35;max-height:3.6em;overflow:hidden}.mp-rk{flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;scrollbar-width:none;font-size:12px}.mp-at{font-size:13px;padding:4px 9px}.mp-top{right:66px;left:6px;top:6px}.mp-btn{right:6px;top:6px;gap:5px}.mp-w button{font-size:14px;padding:7px 8px}#mp-info{left:0;bottom:0;width:100%;max-height:46%;border-width:2px 0 0;border-radius:12px 12px 0 0}}'; document.head.appendChild(e);
  }
  function atLine() { // 左上角：人在哪、第幾天
    var s = G.getState(), f = tf(s), k = K.by[curKuni(s)];
    return '<b>' + esc(k.i === 0 && !f.pos ? '尾張・' + ((G.getLocationById(s.locationId) || {}).name || '') : (f.pos ? V7Land.place(G.state) + '（野外）' : k.n + '・' + k.castle)) + '</b>　' + season(s.month) + '　' + s.month + ' 月 ' + ((f.travelDays || 0) + 1) + ' 日';
  }
  function render() {
    var s = G.getState(); if (!s || !host) return;
    var flags = tf(s), d = flags.travelDays || 0, se = season(s.month), ck = K.by[curKuni(s)];
    if (!view) view = ck.land || 'jp';
    if (!vb) { var p0 = flagPos(s), w0 = view !== ck.land ? 1500 : fitW(430); vb = clampVb(view !== ck.land ? around(1000, 760, w0) : around(p0[0], p0[1], w0)); }
    if (!yokai) spawnYokai(s);
    var W = D.viewBox[0], H = D.viewBox[1]; css(); drawn = null;
    host.innerHTML = '<div class="mp-w"><svg id="mp-svg" viewBox="' + vb.join(' ') + '" xmlns="' + NS + '"><defs><mask id="mp-land-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + H + '"><image href="../assets/wm3/' + view + '_land.webp" x="0" y="0" width="' + W + '" height="' + H + '"/></mask></defs>' + bg(view) + '<g id="mp-tiles"></g><rect width="' + W + '" height="' + H + '" fill="' + TINT[se] + '" pointer-events="none"/><g id="mp-layer"></g></svg>' +
      '<div class="mp-top"><span class="mp-at" id="mp-at">' + atLine() + '</span>' + rankBar(s) + '<div class="mp-help" id="mp-help" hidden>點城看這一國的資訊、沿街道遠行；點空地可以離開街道自由走。放大可看到支城、町、名所、忍里、海賊砦。港口可搭船往' + (view === 'cn' ? '日本' : '中原') + '。★＝你的領地，紫色光圈＝妖魔城，紫火＝遊蕩妖魔' + (rankLv() >= 4 ? '；點相鄰敵國可出兵' : '') + '。滾輪或雙指縮放、拖曳移動。</div></div>' +
      '<div class="mp-btn"><button id="mp-zi" title="放大">＋</button><button id="mp-zo" title="縮小">－</button><button id="mp-me" title="回到主角">主角</button>' + (view === 'jp' ? '<button id="mp-home" title="回到尾張">尾張</button><button id="mp-kinai" title="畿內・東海">近畿</button><button id="mp-all" title="天下全圖">天下</button><button id="mp-cn" title="看中原地圖">中原</button>' : '<button id="mp-all" title="中原全圖">全圖</button><button id="mp-jp" title="看日本地圖">日本</button>') + '<button id="mp-land" title="勢力版圖：淡色、濃色、不顯示">版圖</button><button id="mp-q" title="說明">？</button></div><button id="mp-stop" class="btn-primary" style="display:none">在下一國停下</button><button id="mp-fast" class="btn-primary" style="display:none">快轉 ▶▶</button><div id="mp-info"></div></div>';
    vb = clampVb(vb); $('mp-svg').setAttribute('viewBox', vb.join(' ')); $('mp-q').onclick = function () { $('mp-help').hidden = !$('mp-help').hidden; }; $('mp-me').onclick = function () { if (landOf(curKuni(G.state)) !== view) { view = null; vb = null; return render(); } var p = flagPos(G.getState()); setVb(around(p[0], p[1], Math.min(vb[2], fitW(620)))); };
    fitTop(); drawLayer(); bind(); info(); $('mp-land').onclick = function () { if (!showLand) { showLand = true; strong = false; } else if (!strong) strong = true; else showLand = false; drawLayer(); }; $('mp-fast').onclick = function () { fast = !fast; this.textContent = fast ? '一般速度' : '快轉 ▶▶'; }; if (fast) $('mp-fast').textContent = '一般速度'; $('mp-stop').onclick = function () { stopReq = true; this.textContent = '到下一國就停'; };
  }
  function bind() {
    host.querySelectorAll('[data-arm]').forEach(function (e) { e.onclick = function () { sel = 'army:' + e.dataset.arm; info(); }; });
    var sv = $('mp-svg'), P = {};
    $('mp-zi').onclick = function () { zoomAt(1.6, vb[0] + vb[2] / 2, vb[1] + vb[3] / 2); };
    $('mp-zo').onclick = function () { zoomAt(1 / 1.6, vb[0] + vb[2] / 2, vb[1] + vb[3] / 2); };
    if ($('mp-home')) $('mp-home').onclick = function () { setVb(around(1205, 1010, fitW(300))); };
    if ($('mp-kinai')) $('mp-kinai').onclick = function () { setVb(around(1130, 985, fitW(640))); };
    if ($('mp-cn')) $('mp-cn').onclick = function () { view = 'cn'; vb = null; sel = null; render(); };
    if ($('mp-jp')) $('mp-jp').onclick = function () { view = 'jp'; vb = null; sel = null; render(); };
    $('mp-all').onclick = function () { var hp = flagPos(G.getState()), nar = ratio() > 1 && landOf(curKuni(G.state)) === view; setVb(around(nar ? hp[0] : view === 'cn' ? 1020 : 1000, view === 'cn' ? 760 : 930, 1560)); };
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
      if (!drag.moved && !Object.keys(P).length) { var t = document.elementFromPoint(e.clientX, e.clientY), g = t && t.closest && t.closest('.mp-pt'); if (g) { sel = g.dataset.k; drawLayer(); info(); } else if (sel) { sel = null; drawLayer(); info(); } else if (view === landOf(curKuni(G.state))) { var m = toMap(e); sel = 'free:' + Math.round(m[0]) + ',' + Math.round(m[1]); drawLayer(); info(); } }
      if (!Object.keys(P).length) drag = null; else { var k0 = Object.keys(P)[0]; drag = { x: P[k0][0], y: P[k0][1], vb: vb.slice(), moved: true, pinch: null }; }
    }
    sv.addEventListener('pointerup', up); sv.addEventListener('pointercancel', up);
  }
  function dist2(P) { var k = Object.keys(P), a = P[k[0]], b = P[k[1]]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; }

  function info() { info0(); var b = $('mp-info'); if (!b || !b.innerHTML || b.querySelector('.mp-x')) return; var x = document.createElement('button'); x.className = 'mp-x'; x.textContent = '✕'; x.onclick = function () { sel = null; drawLayer(); info(); }; b.appendChild(x); }
  var LORDS = {};
  fetch('./data/v7_lords.json?v=825').then(function (r) { return r.json(); }).then(function (j) { LORDS = j; }).catch(function () {});
  function lords(c, y) { // 史書上的歷代城主（CMD-276）；只列到遊戲目前這一年
    var L = (LORDS[c] || []).filter(function (h) { return h[0] <= y; }); if (!L.length) return '';
    return '<details style="margin-top:6px"><summary>' + esc(c) + '歷代城主</summary><ol style="margin:4px 0;padding-left:20px">' + L.map(function (h) { return '<li>' + h[0] + '年　' + esc(h[2]) + (h[3] ? '（' + esc(h[3]) + '）' : '') + '・' + esc(h[4]) + '</li>'; }).join('') + '</ol></details>';
  }
  function info0() {
    var box = $('mp-info'); if (!box) return; var s = G.getState(), cur = curKuni(s), lock = s.pendingEventId || s.ending || busy;
    if (!sel) { box.innerHTML = ''; return; }
    var p = sel.split(':'), t = p[0], k = p.slice(1).join(':'), h = '';
    if (t === 'kuni') {
      var q = K.by[+k], f = owner(s, q), rt = route(cur, q.i), sl = seaLeg(rt[1]), via = rt[1].slice(1, -1).map(function (i) { return K.by[i].n; });
      h = '<b>' + esc(q.n) + '國</b>（' + esc(q.reg) + '）　本城：' + esc(q.castle) + '　支城：' + esc(q.sub) + '、' + esc(V7Land.subName(q.i, 2)) + '<br>地形：' + esc(q.ter) + '　特產：' + esc(q.sp) + (window.V7Kuwa && V7Kuwa.sick(s, q.i) ? '<br><b style="color:#a33">時疫' + V7Kuwa.LV[V7Kuwa.sick(s, q.i)] + '：停留容易染病</b>' : '') +
        '<br>勢力：' + V7Mon.html(f, 30) + ' ' + esc(f.n || '無主') + (f === ME ? domLine(s, q.i) : f.lord ? '（家主 ' + esc((G.getCharacterById(V7Kuni.lordOf(V7Kuni.owner(s, q.i))) || { name: f.lord }).name) + '，' + esc(V7Diplomacy.word(s, V7Kuni.owner(s, q.i), f.dip)) + '）' : '') + (sl ? '<br>途中要搭船（' + esc(sl[2]) + '），船費 ' + fare(sl) + ' 貫' : '') +
        (q.i === cur ? (tf(s).pos ? '<br>你在' + esc(V7Land.place(G.state)) + '。' : '<br><b>你目前在這裡。</b>') : '<br>從' + esc(K.by[cur].n) + '出發：約 ' + V7Yoko.ride(rt[0]) + ' 天' + (V7Yoko.spd() ? '（騎馬）' : '') + (via.length ? '，經 ' + esc(via.join('、')) : '') + (rt[1].length > 1 ? '（走' + esc(roadName(rt[1][0], rt[1][1])) + '）' : '')) + '<br>';
      if (q.i === cur) h += (q.i === 0 ? '<button class="btn-primary" id="mp-zoomowari">看尾張 5 據點</button> ' : '') + '<button class="btn-primary" id="mp-enter">' + (tf(s).pos ? '走回城下町' : '進入城下町') + '</button>' + (window.V7Gun && !tf(s).pos && V7Axis.home(G.state) === q.i && V7Axis.cmdRank(G.state) >= 1 ? ' <button class="btn-primary" id="mp-gun"' + (V7Gun.can(G.state).ok && !lock ? '' : ' disabled title="' + esc(V7Gun.can(G.state).why) + '"') + '>評定領兵</button>' : '') + (tf(s).pos ? '' : V7Roads.market(G.state));
      else h += '<button class="btn-primary" id="mp-trip"' + (lock || rt[0] == null || s.gold < fare(sl) ? ' disabled' : '') + '>' + (rt[2] ? '搭自家的船前往（約 ' : (sl ? '搭船＋' : '') + '沿街道遠行（約 ') + (rt[2] ? rt[0] : V7Yoko.ride(rt[0])) + ' 天' + (sl ? '，船費 ' + fare(sl) + ' 貫' : '') + '）</button>' + (sl && s.gold < fare(sl) ? '　<small style="color:#a33">盤纏不足</small>' : '') + tripWarn(s, rt[2] ? rt[0] : V7Yoko.ride(rt[0]));
      var si = V7Axis.sortieInfo(s, q.i); if (window.V7Gun && V7Gun.lead(G.state) && V7Gun.canAtk(G.state, q.i)) h += ' <button class="btn-primary" id="mp-gatk"' + (lock ? ' disabled' : '') + '>率軍團攻打' + esc(q.castle) + '</button>'; else if (si.ok) h += ' <button class="btn-primary" id="mp-war"' + (lock ? ' disabled' : '') + '>出兵攻打' + esc(q.castle) + '</button>'; else if (si.why) h += '<br><small style="color:#777">出兵：' + esc(si.why) + '</small>'; h += lords(q.castle, s.year); V7Roads.arms(G.state).forEach(function (x) { if (x.b === q.i) h += '<div style="margin-top:8px;padding:8px;border:1px solid #c0392b;border-radius:8px;background:#fdf1ed">' + V7Roads.info(G.state, x.id) + '</div>'; });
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
    } else if (t === 'npc') { h = V7Walk.info(G.state, k);
    } else if (t === 'hito' && window.V7Hito) { h = V7Hito.info(G.state, k);
    } else if (t === 'corps') { h = window.V7Gun ? V7Gun.info(G.state, k) : '';
    } else if (t === 'sp' || t === 'free') { h = V7Land.info(sel, lock);
    } else if (t === 'yokai') {
      h = '<b>遊蕩妖魔</b><br>街道上有妖氣聚集，放著不管會擾民。<br><button class="btn-primary" id="mp-yk"' + (lock ? ' disabled' : '') + '>出城討伐（來回約 ' + ykDays(yokai[+k]) + ' 天）</button>';
    }
    if (window.V7Intel && (t === 'kuni' || t === 'yokai' || t === 'sp')) h += V7Intel.html(s, sel);
    box.innerHTML = h; if (window.V7Intel && (t === 'kuni' || t === 'yokai' || t === 'sp')) V7Intel.bind(box, sel); if (t === 'kuni' && q.land === 'cn' || t !== 'kuni' && view === 'cn') V7Term.fix(box, 1); if (t === 'sp' || t === 'free') V7Land.bind(box, sel); if (t === 'npc') V7Walk.bind(box, k); if (t === 'hito' && window.V7Hito) V7Hito.bind(box, k); if (t === 'corps' && window.V7Gun) V7Gun.bind(box, k);
    box.querySelectorAll('[data-war]').forEach(function (e) { e.onclick = function () { var v = e.dataset.war.split('|'); V7Roads.joinWar(v[0], v[1]); }; if (lock) e.disabled = true; });
    box.querySelectorAll('[data-buy],[data-sell]').forEach(function (e) { e.onclick = function () { V7Roads.trade(G.state, e.dataset.buy ? 'buy' : 'sell', e.dataset.buy || e.dataset.sell); }; if (lock) e.disabled = true; });
    var b;
    if ((b = $('mp-enter'))) b.onclick = function () { window.V7Town.show(); };
    if ((b = $('mp-gun'))) b.onclick = function () { V7Gun.marshal(); };
    if ((b = $('mp-gatk'))) b.onclick = async function () { var L = V7Gun.lead(G.state), c = curKuni(G.state), r = road(c, +k)[1] || []; if (!L) return; if (c !== +k && r.length > 2) { await trip(r[r.length - 2]); if (curKuni(G.state) !== r[r.length - 2]) return; } V7Gun.order(G.state, L.id, +k); };
    if ((b = $('mp-war'))) b.onclick = function () { V7Axis.sortie(+k); };
    if ((b = $('mp-zoomowari'))) b.onclick = function () { setVb(around(1205, 1010, fitW(300))); };
    if ((b = $('mp-go'))) b.onclick = function () { travelLoc(k); };
    if ((b = $('mp-trip'))) b.onclick = function () { trip(+k); };
    if ((b = $('mp-castle'))) b.onclick = function () { window.V7Town.openFac('jisha', 'grid2-card'); };
    if ((b = $('mp-yk'))) b.onclick = function () { var z = yokai[+k], n = ykDays(z); if (busy || !z) return; yokai.splice(+k, 1); sel = null; hunt(z).then(function (x) { G.advanceDays(n + x); R(); window.V7Map.show(host, G, R, true); }); };
    if ((b = $('mp-atk'))) b.onclick = function () { if (window.V7Siege) window.V7Siege.preset(k, 'atk'); window.V7Town.openFac('shiro', 'siege-card'); };
    if ((b = $('mp-def'))) b.onclick = function () { if (window.V7Siege) window.V7Siege.preset(k, 'def'); window.V7Town.openFac('shiro', 'siege-card'); };
  }
  function walk(points, done) { // 旗幟沿路徑一段段走
    var i = 0; busy = true; info();
    (function step() { if (i >= points.length) { mpos = null; busy = false; done(); return; } mpos = points[i++]; setTimeout(step, 480); })();
  }
  function spend(n, msg) {
    G.advanceDays(n); G._pushLog(msg); var ev = !G.state.pendingEventId && G._checkEventTrigger(); if (ev) G.state.pendingEventId = ev.id;
  }
  /* 遠行：一天一天走，路上會遇到人、關所、妖魔與行軍；抵達下一國時可以停 */
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  var lastP = null, fast = false; // 趕路快轉
  function hunt(z) { // 討伐妖魔，打完才往下走
    return new Promise(function (ok) { V7Grid2.hunt(G, R, function (won, flee) {
      var s = G.state; if (won) { s.gold += 60; s.stats.名望 = Math.min(100, s.stats.名望 + 3); G._pushLog('在街道上討伐了妖魔，沿路村子送來謝禮 60 貫。名望 +3。'); } else if (!flee) { var l = Math.min(s.gold, 50); s.gold -= l; G._pushLog('討伐妖魔失利，丟了 ' + l + ' 貫，養傷 3 日。'); }
      V7Hyojo.toast(won ? '討伐成功！貫 +60、名望 +3' : flee ? '甩開了妖魔' : '討伐失利，養傷 3 日'); ok(won ? 0 : flee ? 1 : 3);
    }, z && window.V7Intel ? V7Intel.kind(z) : null); });;
  }
  function tripWarn(s, n) { // 出遠門前提醒主命期限與評定
    var m = s.flags.meirei, d = (s.flags.travelDays || 0) + 1, a = s.year * 12 + s.month, o = [], c = s.career && s.career.rankLevel >= 1;
    if (m && m.due != null) { var left = (m.due - a) * 30 + 10 - d; if (n > left) o.push('主命只剩 ' + Math.max(0, left) + ' 天，走到那裡就過期了'); else if (n * 2 > left) o.push('主命剩 ' + left + ' 天，去了再回來會超過期限'); }
    if ((c || m) && !V7Hyojo.irreg(s)) { var k = s.month % 2 ? (d <= 5 ? 0 : 2) : 1, t = k * 30 + 5 - d; if (k && n * 2 > t) o.push('來回約 ' + n * 2 + ' 天，趕不上 ' + ((s.month + k - 1) % 12 + 1) + ' 月的' + V7Hyojo.meetName(s)); }
    return o.length ? '<br><small style="color:#b03a1a;font-weight:700">' + o.join('；') + '。</small>' : '';
  }
  async function glide() { // 主角從上一天的位置走到今天的位置；快走出畫面時鏡頭跟上
    var to = mpos, fr = lastP && Math.hypot(lastP[0] - to[0], lastP[1] - to[1]) < 90 ? lastP : to, n = fast ? 1 : 8; for (var i = 1; i <= n; i++) { mpos = [fr[0] + (to[0] - fr[0]) * i / n, fr[1] + (to[1] - fr[1]) * i / n]; if (i === n) drawLayer(); if (host && vb && $('mp-svg')) { var dx = mpos[0] - vb[0] - vb[2] / 2, dy = mpos[1] - vb[1] - vb[3] / 2; if (Math.abs(dx) > vb[2] * 0.22 || Math.abs(dy) > vb[3] * 0.2) setVb([vb[0] + dx * 0.16, vb[1] + dy * 0.16, vb[2]]); } await wait(fast ? 12 : 26); }
    mpos = to; lastP = to;
  }
  function ykDays(z) { if (!z) return 0; var c = curKuni(G.getState()), o = [z[2], z[3]].map(function (i) { return i === c ? 0 : route(c, i)[0] || 0; }); return Math.max(2, 2 * V7Yoko.ride(Math.min(o[0], o[1])) + V7Yoko.ride(V7Roads.legDays(z[2], z[3]))); }
  function goingCss() { if ($('mp-going-css')) return; var c = document.createElement('style'); c.id = 'mp-going-css'; c.textContent = 'body.mp-going #mp-info,body.mp-going .mp-top>:not(.mp-at),body.mp-going .mp-rk,body.mp-going #sga-chip,body.mp-going .mp-btn,body.mp-going #mp-q,body.mp-going .mp-help{display:none!important}body.mp-going #mp-fast,body.mp-going #mp-stop,body.mp-going .mp-at{display:inline-block!important}'; document.head.appendChild(c); } // 趕路時把地名面板收起來，整張地圖看人走
  async function trip(to) {
    var s = G.getState(), rt = route(curKuni(s), to); if (rt[0] == null || busy) return; var seq = rt[1], sl = seaLeg(seq), st = G.state, tot = 0, at = seq[0]; if (sl) st.gold -= fare(sl);
    var st0 = flagPos(G.getState()); lastP = st0; delete tf(st).pos; busy = true; stopReq = false; info(); goingCss(); document.body.classList.add('mp-going'); var sb = $('mp-stop'); if (sb && seq.length > 2) { sb.style.display = ''; sb.textContent = '在下一國停下'; }
    async function days(n) { for (; n > 0 && !G.state.ending; n--) { G.advanceDays(1); tot++; } V7Town.refresh(); var e = $('mp-at'); if (e) { e._t = atLine().replace(/<b>.*?<\/b>/, '<b>往' + K.by[to].n + '的路上</b>'); e.innerHTML = e._t; } }
    try {
      for (var i = 1; i < seq.length && !G.state.ending; i++) {
        var a = K.by[seq[i - 1]], b = K.by[seq[i]], sea = a.land !== b.land || !!rt[2], n = rt[2] ? rt[0] : V7Yoko.ride(V7Roads.legDays(a.i, b.i)), p0 = i === 1 ? st0 : [a.x, a.y], met = {};
        for (var d = 1; d <= n && !G.state.ending; d++) {
          var t = d / n; mpos = i === 1 && Math.hypot(p0[0] - a.x, p0[1] - a.y) > 8 || sea ? [p0[0] + (b.x - p0[0]) * t, p0[1] + (b.y - p0[1]) * t] : along(way(a.i, b.i), t); await days(1); if (!sea && landOf(a.i) === view) await glide(); else await wait(70); if (sea) continue;
          var y = (yokai || []).findIndex(function (z) { return (z[2] === a.i && z[3] === b.i || z[2] === b.i && z[3] === a.i); });
          if (y >= 0 && d === Math.ceil(n / 2)) {
            yokai.splice(y, 1); var v = await V7Roads.ask({ t: '街道上的妖氣', d: '天還沒黑，路上卻一個人也沒有。前方的霧裡有東西在動。', img: '../assets/art2/hero/m_exorcist_sengoku.webp', o: [['拔刀討伐', 'f'], ['繞開這段路（+2 日）', 'r']] });
            await days(v === 'f' ? await hunt() : 2); continue;
          }
          var A = V7Roads.arms(G.state).find(function (x) { return !met[x.id] && x.d < x.n && x.d > 0 && (x.a === b.i && x.b === a.i && x.d / x.n + t >= 1 || x.a === a.i && x.b === b.i && Math.abs(x.d / x.n - t) < 0.2); });
          if (A) { met[A.id] = 1; await days(await V7Roads.meetArmy(G.state, A)); continue; }
          if (d < n && Math.random() < 0.055) await days(await V7Roads.encounter(G.state, t < 0.5 ? a.i : b.i));
        }
        at = b.i; if (stopReq) break;
      }
    } catch (e) { console.error('v7 trip', e); }
    mpos = null; busy = false; document.body.classList.remove('mp-going'); tf(G.state).kuni = at; if (at === 0) G.moveTo('loc_kiyosu'); view = landOf(at); vb = null;
    spend(0, (sl ? '搭船（' + sl[2] + '，船費 ' + fare(sl) + ' 貫）並' : '') + (rt[2] ? '坐船航行 ' : '沿街道遠行 ') + tot + ' 天，抵達' + K.by[at].n + '・' + K.by[at].castle + '。'); yokai = null; sel = 'kuni:' + at; R();
    window.V7Map.show(host, G, R, true); V7Town.refresh();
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
    ['風寒', function () { return R2() < .05; }, function (p, n) { p.o = Math.max(10, p.o - 10); return n + '接連有人受寒病倒，人心惶惶：治安 -10%。'; }],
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
    get busy() { return busy; }, get land() { return view; }, get yokai() { return yokai; }, px: function () { return vb && $('mp-svg') ? px() : 1; }, trip: trip, route: function (a, b) { var r = road(a, b); return r[0] == null ? [] : r[1]; },
    view: function (l) { return l === 'cn' ? [200, 150, 1650, 1290] : [300, 520, 1420, 940]; }, bg: bg, along: function (a, b, t) { return along(way(a, b), t); }, zoom: function (v) { setVb(v); },
    show: function (container, game, renderFn, keepView) { G = game; R = renderFn; host = container; if (!keepView) { sel = null; vb = null; view = null; } load().then(function () { if (host) { host.innerHTML = ''; render(); } }); },
    hide: function () { host = null; }, css: css, flag: function () { return flagPos(G.getState()); }, loc: function (id) { return D.locations[id]; },
    open: function (k) { sel = k; if (host && $('mp-svg')) { drawLayer(); info(); } },
    walk: async function (f) { if (busy) return; busy = true; lastP = flagPos(G.getState()); info(); try { await f(async function (p) { mpos = p; if (host) await glide(); else await wait(90); }); } finally { mpos = null; busy = false; } }, // 逐日移動旗子
    refresh: function () { if (host && document.body.contains(host) && $('mp-svg') && vb && !busy) { var e = $('mp-at'), t = atLine(); if (e && e._t !== t) { e._t = t; e.innerHTML = t; } var rk = host.querySelector('.mp-rk'), rb = rankBar(G.state); if (rk && rk._h !== rb) { rk.outerHTML = rb; host.querySelector('.mp-rk')._h = rb; } fitTop(); drawLayer(); info(); } },
    bind: function (game) { G = game; return load(); }, days: function (a, b) { var r = route(a, b), n = r[0]; return n && !r[2] ? V7Yoko.ride(n) : n; }, _dbg: { trip: function (k) { trip(k); } },
    state: function () { return G && G.state; },
    kuni: function () { var s = G && G.getState(); return s && K ? K.by[curKuni(s)] : null; }
  };
})();
