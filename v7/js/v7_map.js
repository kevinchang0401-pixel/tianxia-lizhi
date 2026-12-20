/* v7.14 大地圖（CMD-239 第 2 項）：據點、妖魔城、攻城目標畫在古地圖上；主角旗幟在地圖上移動，
 * 點據點才能移動並花天數（滿 30 天推進 1 個月）；月份推進時有季節字卡（由 v7_town.js 的字卡負責）。
 * 地圖底圖：有 assets/art2/town/worldmap.webp（CMD-240）就用它，否則用程式畫的古地圖（原創、無外部素材）。
 * 座標在 data/v7_worldmap.json，可由 Gemini 的大地圖座標覆蓋。
 */
(function () {
  'use strict';
  var G, R, host, D = null, sel = null, anim = null, imgOk = false;
  var CAST = { fox_castle: ['狐火城', null], oni_fort: ['鬼哭砦', 'fox_castle'], eclipse_keep: ['蝕月天守', 'oni_fort'] };
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function season(m) { return m >= 3 && m <= 5 ? '春' : m >= 6 && m <= 8 ? '夏' : m >= 9 && m <= 11 ? '秋' : '冬'; }
  var SEA = { 春: '#8fb8c4', 夏: '#7fb0c8', 秋: '#8aa9b6', 冬: '#9fb3c2' }, LAND = { 春: '#dfd0a2', 夏: '#d6cd92', 秋: '#dcc08c', 冬: '#e6e2d6' };

  function load() {
    if (D) return Promise.resolve();
    return fetch('./data/v7_worldmap.json').then(function (r) { return r.json(); }).then(function (j) { D = j; return new Promise(function (ok) { var im = new Image(); im.onload = function () { imgOk = true; ok(); }; im.onerror = function () { imgOk = false; ok(); }; im.src = D.image; }); });
  }
  function rankLv() { var s = G.getState(); return (s.career && s.career.rankLevel) || 0; }
  function days(a, b) { var dx = a[0] - b[0], dy = a[1] - b[1]; return Math.max(1, Math.round(Math.hypot(dx, dy) / 55)); }
  function tf(s) { if (!s.flags) s.flags = {}; return s.flags; }

  function mapSvg(s) {
    var se = season(s.month), W = D.viewBox[0], H = D.viewBox[1], h = '';
    h += '<svg id="mp-svg" viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;display:block;border-radius:10px;border:2px solid #6b5630;background:' + SEA[se] + '">';
    h += '<defs><filter id="mp-n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .4  0 0 0 0 .3  0 0 0 0 .15  0 0 0 .13 0"/></filter>' +
      '<radialGradient id="mp-v" cx="50%" cy="50%" r="75%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#3a2a10" stop-opacity=".45"/></radialGradient></defs>';
    if (imgOk) h += '<image href="' + D.image + '" x="0" y="0" width="' + W + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/>';
    else {
      h += '<path d="M30 30 L970 30 L970 650 L770 650 C715 615 650 585 610 570 C545 548 470 568 420 606 C375 640 300 648 240 606 C180 566 110 530 30 550 Z" fill="' + LAND[se] + '" stroke="#8a6d3b" stroke-width="3"/>';
      h += '<path d="M30 30 L970 30 L970 650 L770 650 C715 615 650 585 610 570 C545 548 470 568 420 606 C375 640 300 648 240 606 C180 566 110 530 30 550 Z" filter="url(#mp-n)" fill="#000"/>';
      h += '<path d="M560 160 C520 230 400 300 360 380 C335 425 325 480 340 590" fill="none" stroke="#6fa2c4" stroke-width="9" stroke-linecap="round" opacity=".85"/><text x="410" y="300" font-size="15" fill="#3a6a8a" transform="rotate(-38 410 300)">木曾川</text>';
      var mt = [[600, 90], [640, 70], [680, 100], [760, 150], [800, 190], [830, 300], [870, 340], [900, 480], [790, 480], [150, 200], [180, 160], [90, 300], [940, 180], [660, 250]];
      mt.forEach(function (p) { h += '<path d="M' + (p[0] - 20) + ' ' + (p[1] + 14) + ' L' + p[0] + ' ' + (p[1] - 16) + ' L' + (p[0] + 20) + ' ' + (p[1] + 14) + ' Z" fill="#9c8a62" stroke="#6b5630" stroke-width="1.5"/><path d="M' + (p[0] - 7) + ' ' + (p[1] - 2) + ' L' + p[0] + ' ' + (p[1] - 16) + ' L' + (p[0] + 7) + ' ' + (p[1] - 2) + ' Z" fill="#f4efe0" opacity=".9"/>'; });
      [[250, 330], [300, 220], [610, 360], [700, 330], [440, 480]].forEach(function (p) { h += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="13" fill="#6f9a4a" opacity=".75"/><circle cx="' + (p[0] + 15) + '" cy="' + (p[1] + 6) + '" r="10" fill="#6f9a4a" opacity=".75"/>'; });
      h += '<text x="460" y="636" font-size="22" fill="#2f5a70" letter-spacing="8">伊勢灣</text><text x="70" y="610" font-size="18" fill="#2f5a70" letter-spacing="6">海</text>';
    }
    // 道路
    var L = D.locations, ids = Object.keys(L), roads = [['loc_inuyama', 'loc_kiyosu'], ['loc_kiyosu', 'loc_nagoya'], ['loc_nagoya', 'loc_narumi'], ['loc_kiyosu', 'loc_tsushima'], ['loc_nagoya', 'loc_tsushima']];
    roads.forEach(function (r) { h += '<line x1="' + L[r[0]][0] + '" y1="' + L[r[0]][1] + '" x2="' + L[r[1]][0] + '" y2="' + L[r[1]][1] + '" stroke="#7a5a2c" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round"/>'; });
    // 攻城目標
    if (rankLv() >= 4) Object.keys(D.siege).forEach(function (k) { var p = D.siege[k]; h += '<g class="mp-pt" data-k="siege:' + k + '" style="cursor:pointer"><path d="M' + p[0] + ' ' + (p[1] + 14) + ' L' + p[0] + ' ' + (p[1] - 18) + ' L' + (p[0] + 22) + ' ' + (p[1] - 10) + ' L' + p[0] + ' ' + (p[1] - 2) + '" fill="#c0392b" stroke="#6b1a12" stroke-width="2"/><circle cx="' + p[0] + '" cy="' + (p[1] + 14) + '" r="4" fill="#3a2614"/><text x="' + p[0] + '" y="' + (p[1] + 32) + '" font-size="13" text-anchor="middle" fill="#5a1a12">' + esc(mapName(k)) + '</text></g>'; });
    // 妖魔城
    var cl = (s.flags && s.flags.clearedCastles) || [];
    Object.keys(D.castles).forEach(function (k) { var p = D.castles[k], done = cl.indexOf(k) >= 0; h += '<g class="mp-pt" data-k="castle:' + k + '" style="cursor:pointer"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="22" fill="' + (done ? '#d5c9e8' : '#6c3483') + '" stroke="#2c1245" stroke-width="3"/><text x="' + p[0] + '" y="' + (p[1] + 7) + '" font-size="20" text-anchor="middle" fill="#fff">' + (done ? '✓' : '妖') + '</text><text x="' + p[0] + '" y="' + (p[1] + 40) + '" font-size="15" text-anchor="middle" fill="#2c1245" font-weight="bold">' + CAST[k][0] + '</text></g>'; });
    // 據點
    ids.forEach(function (id) { var p = L[id], loc = G.getLocationById(id), cur = s.locationId === id; h += '<g class="mp-pt" data-k="loc:' + id + '" style="cursor:pointer"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="19" fill="' + (cur ? '#f1c40f' : '#fff7e0') + '" stroke="#3a2614" stroke-width="3"/><text x="' + p[0] + '" y="' + (p[1] + 7) + '" font-size="19" text-anchor="middle">' + (loc && loc.type === '商業港町' ? '⚓' : loc && loc.type === '山城' ? '⛰' : '🏯') + '</text><text x="' + p[0] + '" y="' + (p[1] + 38) + '" font-size="17" text-anchor="middle" fill="#2a1a08" font-weight="bold" stroke="#f6ecd0" stroke-width="3" paint-order="stroke">' + esc(loc ? loc.name : id) + '</text></g>'; });
    // 旗幟
    var cp = L[s.locationId] || L.loc_kiyosu;
    h += '<g id="mp-flag" style="transition:transform 1.3s ease-in-out;transform:translate(' + cp[0] + 'px,' + cp[1] + 'px);pointer-events:none"><line x1="0" y1="-8" x2="0" y2="-64" stroke="#3a2614" stroke-width="4"/><path d="M0 -64 L46 -52 L0 -38 Z" fill="#c0392b" stroke="#6b1a12" stroke-width="2"/><text x="14" y="-46" font-size="14" fill="#fff" font-weight="bold">主</text></g>';
    h += '<rect width="' + W + '" height="' + H + '" fill="url(#mp-v)" pointer-events="none"/>';
    h += '<text x="24" y="58" font-size="26" fill="#4a3515" font-weight="bold" opacity=".85">尾張・東海地圖（' + se + '）</text>';
    return h + '</svg>';
  }
  function mapName(k) { var n = { siege_01_hirajiro: '清洲平城', siege_02_yamajiro: '霞霧山城', siege_03_hirayama: '織錦平山城', siege_04_mizujiro: '潮汐水城', siege_05_renkaku: '金鱗巨城', siege_06_hulao: '虎哮雄關', siege_07_luoyang: '中都帝城', siege_08_jingzhou: '江漢水寨城', siege_09_jiange: '劍門棧道關', siege_10_border: '邊境石堡' }; return n[k] || k; }

  function render() {
    var s = G.getState(); if (!s || !host) return;
    var flags = tf(s), d = flags.travelDays || 0;
    host.innerHTML = '<p style="margin:2px 0;font-size:13px;color:#665">點據點移動（花天數，滿 30 天進入下個月）。<b>目前所在：' + esc((G.getLocationById(s.locationId) || {}).name || '') + '</b>　本月已過 ' + d + ' 天　' + (rankLv() >= 4 ? '紅旗＝攻城目標，紫圈＝妖魔城。' : '紫圈＝妖魔城（侍大將以上才有攻城目標）。') + '</p>' + mapSvg(s) + '<div id="mp-info" style="margin-top:8px"></div>';
    host.querySelectorAll('.mp-pt').forEach(function (g) { g.onclick = function () { sel = g.dataset.k; info(); }; });
    info();
  }
  function info() {
    var box = $('mp-info'); if (!box) return; var s = G.getState();
    if (!sel) { box.innerHTML = '<span style="color:#888">點選地圖上的據點、妖魔城或紅旗查看。</span>'; return; }
    var p = sel.split(':'), t = p[0], k = p.slice(1).join(':'), h = '';
    if (t === 'loc') {
      var loc = G.getLocationById(k), cur = s.locationId === k, n = days(D.locations[s.locationId] || D.locations.loc_kiyosu, D.locations[k]);
      h = '<b>' + esc(loc.name) + '</b>（' + esc(loc.type) + '）　修行×' + loc.bonuses.修行 + '・經商×' + loc.bonuses.經商 + '・結緣×' + loc.bonuses.結緣 + '<br>' + esc(loc.description) + '<br>' +
        (cur ? '<button class="btn-primary" id="mp-enter">進入城下町</button>' : '<button class="btn-primary" id="mp-go"' + (s.pendingEventId || s.ending ? ' disabled' : '') + '>前往（約 ' + n + ' 天）</button>');
    } else if (t === 'castle') {
      var cl = (s.flags && s.flags.clearedCastles) || [], need = CAST[k][1], ok = !need || cl.indexOf(need) >= 0;
      h = '<b>' + CAST[k][0] + '</b>（妖魔城）' + (cl.indexOf(k) >= 0 ? '　已攻陷' : '') + '<br>妖魔城受結界阻隔，軍隊無法攻打，只能由主角率少數人用格子戰突入。' + (ok ? '' : '需先攻下「' + CAST[need][0] + '」。') + '<br><button class="btn-primary" id="mp-castle"' + (ok ? '' : ' disabled') + '>前往寺社祈福・出陣</button>';
    } else if (t === 'siege') {
      h = '<b>' + esc(mapName(k)) + '</b>（攻城目標）<br><button class="btn-primary" id="mp-atk">到城（評定間）準備攻城</button> <button id="mp-def">改為守城演練</button>';
    }
    box.innerHTML = h;
    var b;
    if ((b = $('mp-enter'))) b.onclick = function () { window.V7Town.show(); };
    if ((b = $('mp-go'))) b.onclick = function () { travel(k); };
    if ((b = $('mp-castle'))) b.onclick = function () { window.V7Town.openFac('jisha', 'grid2-card'); };
    if ((b = $('mp-atk'))) b.onclick = function () { if (window.V7Siege) window.V7Siege.preset(k, 'atk'); window.V7Town.openFac('shiro', 'siege-card'); };
    if ((b = $('mp-def'))) b.onclick = function () { if (window.V7Siege) window.V7Siege.preset(k, 'def'); window.V7Town.openFac('shiro', 'siege-card'); };
  }
  function travel(id) {
    var s = G.getState(), a = D.locations[s.locationId] || D.locations.loc_kiyosu, bpos = D.locations[id], n = days(a, bpos), flag = $('mp-flag'), btn = $('mp-go');
    if (btn) btn.disabled = true;
    if (flag) flag.style.transform = 'translate(' + bpos[0] + 'px,' + bpos[1] + 'px)';
    setTimeout(function () {
      var r = G.moveTo(id); if (!r.ok) { alert(r.message); render(); return; }
      var fl = tf(G.state), tot = (fl.travelDays || 0) + n, months = Math.floor(tot / 30); fl.travelDays = tot % 30;
      if (months > 0) G.runSystem(function () { return { ok: true, message: '路上花了 ' + n + ' 天，月份推進。' }; }, months);
      var st = G.getState(); st.logs && st.logs.unshift('旅行 ' + n + ' 天抵達 ' + (G.getLocationById(id) || {}).name + '。');
      R(); window.V7Map.show(host, G, R);
    }, 1400);
  }
  window.V7Map = {
    show: function (container, game, renderFn) { G = game; R = renderFn; host = container; sel = null; load().then(function () { if (host) { host.innerHTML = ''; render(); } }); },
    hide: function () { host = null; },
    refresh: function () { if (host && document.body.contains(host) && host.querySelector('#mp-svg')) { var keep = sel; render(); sel = keep; info(); } }
  };
})();
