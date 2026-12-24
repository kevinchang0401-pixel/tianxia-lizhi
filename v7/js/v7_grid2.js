/* v7.10 格子戰 v2（CMD-235）：約 10×8 回合制戰棋。
 * 依賴：v7_core.js、v7_abilities.js（六維、技藝 Lv）、v7_equipment.js（裝備加成，可缺）、
 *       data/v7_weapon_types.json＋v7_weapon_skills.json（CMD-234，缺檔時用內建原創招式）。
 * 特色：隊友數依身分與統御、敵人 1.0～2.0 倍、速度排行動順序、先移動再行動、地形（平地／林／水／高地）、
 *       背後／側面加成、敵方 AI 包圈與集火、武器決定普攻與技能（太閣5 式招式卡，高亮射程與範圍）、
 *       斬突射術打相剋、妖魔怕符術／退魔。山賊、妖魔城、武道大會共用同一套。
 * 不含需要手動操作的小遊戲動作；所有招名原創。
 */
(function () {
  'use strict';
  var COLS = 10, ROWS = 8, CELL = 56;
  var HERO = '../assets/art2/hero/m_samurai_sengoku.webp';
  var NEXT = { '斬': '突', '突': '射', '射': '術', '術': '打', '打': '斬' };
  var TCOL = { '斬': '#c0392b', '突': '#d68910', '射': '#1e8449', '術': '#7d3c98', '打': '#5d6d7e' };
  var B = null, busy = false, DATA = null, dataP = null, artMap = null, Arena = {};

  function $(id) { return document.getElementById(id); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function key(x, y) { return x + ',' + y; }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sgn(n) { return n > 0 ? 1 : n < 0 ? -1 : 0; }
  function sameWorld(c) { var k = window.V7Map && window.V7Map.kuni && window.V7Map.kuni(), cn = !!(k && k.land === 'cn'); return !(window.V7Hero && V7Hero.cid() === c.id) && (cn ? c.world === '三國' : c.world !== '三國'); }


  /* ---------- 武器資料（內建原創；CMD-234 交件後由 JSON 覆蓋） ---------- */
  function W(id, name, world, art, type, range, shape, coef, mov, h, y) {
    return { id: id, name: name, world: world, art: art, type: type, atk: { range: range, shape: shape, coef: coef }, mov: mov || 0, human: h || 0, yokai: y || 0 };
  }
  function S(id, name, wid, need, qi, range, shape, type, fx, desc) { return { id: id, name: name, wid: wid, need: need, qi: qi, range: range, shape: shape, type: type, fx: fx, desc: desc }; }
  var BW = [
    W('katana', '打刀', '戰國', '劍術', '斬', 1, '單體', 1.0, 0, 5, 0), W('tachi', '太刀', '戰國', '劍術', '斬', 1, '單體', 1.15, -0, 8, 0),
    W('yari', '片鬼槍', '戰國', '槍術', '突', 2, '直線2', 1.0, 0, 5, 0), W('naginata', '薙刀', '戰國', '槍術', '斬', 1, '扇形3', 0.85, 0, 0, 0),
    W('bow', '和弓', '戰國', '弓術', '射', 4, '單體', 0.9, 0, 0, 0), W('tepo', '鐵砲', '戰國', '砲術', '射', 5, '單體', 1.25, -1, 10, 0),
    W('gunbai', '軍配', '戰國', '兵法', '術', 3, '十字', 0.8, 0, 0, 5), W('jian', '劍', '三國', '劍術', '斬', 1, '單體', 1.05, 0, 5, 0),
    W('halberd', '方天戟', '三國', '槍術', '突', 2, '直線2', 1.15, -1, 8, 0), W('xbow', '連弩', '三國', '弓術', '射', 4, '直線3', 0.8, 0, 0, 0),
    W('fan', '羽扇', '三國', '兵法', '術', 3, '十字', 0.85, 0, 0, 5), W('exo', '退魔劍', '降鬼', '劍術', '斬', 1, '單體', 1.05, 0, 0, 25),
    W('fuda', '符紙', '降鬼', '禮法', '術', 3, '單體', 0.95, 0, 0, 30), W('staff', '錫杖', '降鬼', '禮法', '打', 1, '周圍8', 0.8, 0, 0, 18),
    W('claw', '妖爪', '妖魔', '劍術', '斬', 1, '單體', 1.0, 0, 0, 0)
  ];
  var BS = [
    S('k1', '一文字', 'katana', 1, 3, 1, '單體', '斬', { dmg: 1.4 }, '拔刀一閃，快斬單體。'), S('k2', '斷風', 'katana', 4, 6, 1, '單體', '斬', { dmg: 1.6, brk: 1 }, '削去敵方防備，令其破防。'), S('k3', '逆月', 'katana', 7, 9, 1, '周圍8', '斬', { dmg: 1.2 }, '旋身橫斬周圍八格。'),
    S('t1', '雪走', 'tachi', 1, 4, 1, '單體', '斬', { dmg: 1.5, bleed: 1 }, '長刃拖斬，令敵淺血。'), S('t2', '朧返', 'tachi', 5, 8, 1, '單體', '斬', { dmg: 1.9, kb: 1 }, '重斬並擊退一格。'),
    S('y1', '穿雲', 'yari', 1, 3, 2, '直線2', '突', { dmg: 1.3 }, '直刺前方兩格。'), S('y2', '破陣', 'yari', 4, 6, 3, '穿透', '突', { dmg: 1.4, kb: 1 }, '貫穿直線三格並擊退。'), S('y3', '鬼哭', 'yari', 7, 10, 2, '單體', '突', { dmg: 2.2, brk: 1 }, '全力一突，大破防禦。'),
    S('n1', '月弧', 'naginata', 1, 3, 1, '扇形3', '斬', { dmg: 1.2 }, '半月弧斬，掃過前方扇面。'), S('n2', '鐵壁', 'naginata', 5, 7, 1, '周圍8', '斬', { dmg: 1.1, kb: 1 }, '旋舞薙刀，逼退四周。'),
    S('b1', '燕返矢', 'bow', 1, 3, 4, '單體', '射', { dmg: 1.35 }, '遠射單體。'), S('b2', '連珠', 'bow', 4, 6, 4, '直線3', '射', { dmg: 1.1 }, '連射前方一線。'), S('b3', '鳴鏑', 'bow', 7, 9, 5, '單體', '射', { dmg: 1.8, stun: 1 }, '鳴鏑震耳，令敵暈眩。'),
    S('p1', '一發入魂', 'tepo', 1, 4, 5, '單體', '射', { dmg: 1.5 }, '精準一發。'), S('p2', '三段射', 'tepo', 5, 8, 5, '直線3', '射', { dmg: 1.3 }, '火繩連發，貫穿一線。'), S('p3', '轟雷', 'tepo', 8, 12, 4, '十字', '射', { dmg: 1.5, stun: 1 }, '轟聲四起，震暈範圍內敵人。'),
    S('g1', '鼓舞', 'gunbai', 1, 4, 3, '十字', '術', { buff: 1 }, '揮軍配鼓舞範圍內我方攻勢。'), S('g2', '詭道', 'gunbai', 4, 6, 3, '單體', '術', { dmg: 1.5, brk: 1 }, '擾亂敵陣，令其破防。'), S('g3', '火計', 'gunbai', 7, 10, 3, '十字', '術', { dmg: 1.4, bleed: 1 }, '火勢蔓延，範圍灼傷。'),
    S('j1', '回風', 'jian', 1, 3, 1, '單體', '斬', { dmg: 1.4 }, '回身一劍。'), S('j2', '雙影', 'jian', 5, 7, 1, '直線2', '斬', { dmg: 1.4, bleed: 1 }, '雙影劍氣，傷及兩格。'),
    S('h1', '裂地', 'halberd', 1, 4, 2, '直線2', '突', { dmg: 1.4 }, '戟鋒裂地。'), S('h2', '橫掃千軍', 'halberd', 6, 10, 1, '周圍8', '打', { dmg: 1.4, kb: 1 }, '大戟橫掃，擊退周圍。'),
    S('x1', '飛蝗', 'xbow', 1, 3, 4, '直線3', '射', { dmg: 1.0 }, '短矢如蝗，射穿一線。'), S('x2', '連環', 'xbow', 5, 7, 4, '單體', '射', { dmg: 1.7, bleed: 1 }, '連環弩箭，令敵淺血。'),
    S('f1', '借風', 'fan', 1, 4, 3, '十字', '術', { buff: 1 }, '羽扇借風，增益範圍內我方。'), S('f2', '連環計', 'fan', 5, 8, 3, '單體', '術', { dmg: 1.7, stun: 1 }, '令敵陷入混亂而暈眩。'),
    S('e1', '祓斬', 'exo', 1, 3, 1, '單體', '斬', { dmg: 1.4 }, '退魔之劍，專克妖物。'), S('e2', '破邪', 'exo', 5, 7, 1, '周圍8', '斬', { dmg: 1.3, seal: 1 }, '斬破邪氣並封印妖力。'),
    S('u1', '鎮符', 'fuda', 1, 3, 3, '單體', '術', { dmg: 1.3, seal: 1 }, '貼符鎮住妖力。'), S('u2', '清淨', 'fuda', 3, 5, 3, '十字', '術', { heal: 1.0 }, '淨化範圍內同伴的傷勢。'), S('u3', '雷符', 'fuda', 6, 9, 3, '十字', '術', { dmg: 1.4, stun: 1 }, '雷光炸裂，暈眩範圍敵人。'),
    S('s1', '鳴環', 'staff', 1, 3, 1, '周圍8', '打', { dmg: 1.1, kb: 1 }, '錫杖鳴環，逼退四周。'), S('s2', '加持', 'staff', 4, 6, 2, '十字', '術', { heal: 0.8, buff: 1 }, '加持同伴，療傷並增益。'),
    S('c1', '裂爪', 'claw', 1, 3, 1, '單體', '斬', { dmg: 1.4, bleed: 1 }, '妖爪撕裂。'), S('c2', '狐火', 'claw', 1, 4, 3, '十字', '術', { dmg: 1.2 }, '狐火燎原。'), S('c3', '妖氣衝', 'claw', 1, 6, 1, '周圍8', '打', { dmg: 1.2, kb: 1 }, '妖氣向外迸發。')
  ];

  var ALIAS = { katana: 'wp_uchigatana', tachi: 'wp_tachi', yari: 'wp_katakamayari', naginata: 'wp_naginata', bow: 'wp_yumi', tepo: 'wp_teppo', gunbai: 'wp_gunbai', jian: 'wp_jian', halberd: 'wp_fangtian', xbow: 'wp_liannu', fan: 'wp_yushan', exo: 'wp_taima_sword', fuda: 'wp_ofuda', staff: 'wp_shakujo' };
  function R(id) { return DATA.tm[id] ? id : (ALIAS[id] && DATA.tm[ALIAS[id]] ? ALIAS[id] : (DATA.tm.katana ? 'katana' : 'wp_uchigatana')); }
  function mulPct(v, d) { if (v == null) return d || 0; v = +v; return Math.abs(v) <= 3 ? Math.round((v - 1) * 100) : v; }
  function normType(w) {
    var a = w['普攻'] || {}, hm = w['對人對妖加成'] || {};
    return { id: w.id, name: w['名稱'] || w.name, world: w['世界'] || w.world || '', art: w['對應技藝'] || w.art || '劍術', type: w['類型'] || w.type || guessType(w),
      atk: { range: a['射程'] || (w.atk && w.atk.range) || 1, shape: a['範圍形狀'] || (w.atk && w.atk.shape) || '單體', coef: a['傷害係數'] || (w.atk && w.atk.coef) || 1 }, mov: w['移動修正'] || w.mov || 0,
      human: w['對人對妖加成'] ? mulPct(hm['對人']) : (w.human || 0), yokai: w['對妖加成'] != null || w['對人對妖加成'] ? mulPct(hm['對妖']) : (w.yokai || 0) };
  }
  function guessType(w) { var a = w['對應技藝'] || ''; return a === '弓術' || a === '砲術' ? '射' : a === '槍術' ? '突' : a === '兵法' || a === '符術' ? '術' : a === '打擊' ? '打' : '斬'; }
  function normSkill(s) {
    var e = s['效果'] != null ? s['效果'] : s.fx || {}, fx = {}, need = s['需要技藝等級'] || s.need || 1;
    if (typeof e === 'string') { e = {}; }
    if (s.fx && typeof s.fx === 'object' && s['效果'] == null) fx = s.fx;
    else {
      var d = e['傷害倍率'] != null ? e['傷害倍率'] : e['傷害'] != null ? e['傷害'] : null; if (d != null) fx.dmg = +d;
      if (e['對妖倍率']) fx.yk = +e['對妖倍率']; if (e['對妖傷害']) fx.ykdmg = +e['對妖傷害'];
      if (e['流血']) fx.bleed = +e['流血'] || 2; if (e['破防']) fx.brk = +e['破防'] || 2; if (e['擊退']) fx.kb = 1; if (e['暈眩']) fx.stun = 1; if (e['封印妖力']) fx.seal = +e['封印妖力'] || 2;
      if (e['增益攻擊']) fx.bA = +e['增益攻擊']; if (e['增益防禦']) fx.bD = +e['增益防禦']; if (e['增益移動']) fx.bM = +e['增益移動'];
      if (e['降速']) fx.slow = +e['降速'] || 2; if (e['定身']) fx.root = +e['定身'] || 1; if (e['解除異常']) fx.cleanse = 1; if (e['回氣']) fx.qiG = +e['回氣'];
      if (e['治療']) fx.heal = +e['治療']; if (e['拉近']) fx.pull = 1; if (e['背擊加成']) fx.back = +e['背擊加成']; if (e['免疫異常']) fx.immune = 1;
      if (e['增益閃避'] || e['增益士氣'] || e['反擊強化']) fx.bD = fx.bD || 2;
      if (typeof e === 'object' && !Object.keys(fx).length) fx.dmg = 1.15 + 0.08 * need;
    }
    return { id: s.id, name: s['招名'] || s.name, wid: s['武器種類'] || s.wid, need: need, qi: s['消耗氣'] != null ? s['消耗氣'] : s.qi || 0, range: s['射程'] != null ? s['射程'] : s.range || 1, shape: s['範圍形狀'] || s.shape || '單體', type: s['類型'] || s.type || '斬', fx: fx, desc: s['說明'] || s.desc || '' };
  }
  function loadData() {
    if (dataP) return dataP;
    dataP = (async function () {
      var types = BW.map(normType), skills = BS.map(normSkill), ext = 0;
      function arr(j, ks) { if (Array.isArray(j)) return j; for (var i = 0; i < ks.length; i++) if (j && Array.isArray(j[ks[i]])) return j[ks[i]]; return null; }
      try { var r = await fetch('./data/v7_weapon_types.json'); if (r.ok) { var a = arr(await r.json(), ['weapon_types', '武器', '武器種類', 'weapons', 'types', 'items']); if (a && a.length) { var m = { claw: types.filter(function (t) { return t.id === 'claw'; })[0] }; a.forEach(function (w) { var t = normType(w); m[t.id] = t; }); types = Object.keys(m).map(function (k) { return m[k]; }); ext++; } } } catch (e) { }
      try { var r2 = await fetch('./data/v7_weapon_skills.json'); if (r2.ok) { var b = arr(await r2.json(), ['weapon_skills', '招式', '武器技', 'skills', 'items']); if (b && b.length) { var ms = {}; skills.forEach(function (s) { if (s.wid === 'claw') ms[s.id] = s; }); b.forEach(function (s) { var n = normSkill(s); ms[n.id] = n; }); skills = Object.keys(ms).map(function (k) { return ms[k]; }); ext++; } } } catch (e) { }
      try { var r3 = await fetch('./data/art_map.json'); var j3 = await r3.json(); artMap = j3.map || j3.characters || j3; } catch (e) { artMap = {}; }
      var tm = {}, sm = {};
      types.forEach(function (t) { tm[t.id] = t; });
      skills.forEach(function (s) { (sm[s.wid] = sm[s.wid] || []).push(s); });
      Object.keys(sm).forEach(function (k) { sm[k].sort(function (a, b) { return a.need - b.need; }); });
      DATA = { types: types, tm: tm, sm: sm, ext: ext };
    })();
    return dataP;
  }

  /* ---------- 地形與棋盤 ---------- */
  function genMap(seed) {
    var m = [], x, y, i, n;
    for (y = 0; y < ROWS; y++) { m.push([]); for (x = 0; x < COLS; x++) m[y].push('p'); }
    function blob(t, cx, cy, r) { for (var yy = 0; yy < ROWS; yy++) for (var xx = 0; xx < COLS; xx++) if (xx >= 2 && xx <= COLS - 3 && Math.abs(xx - cx) + Math.abs(yy - cy) <= r && Math.random() < 0.85) m[yy][xx] = t; }
    n = 2 + rnd(2); for (i = 0; i < n; i++) blob('f', 2 + rnd(6), rnd(ROWS), 1 + rnd(2));
    blob('h', 3 + rnd(4), rnd(ROWS), 1);
    if (seed !== 'nowater') { var wx = 4 + rnd(2), gap = rnd(ROWS); for (y = 0; y < ROWS; y++) if (Math.abs(y - gap) > 1 && Math.random() < 0.7) m[y][wx] = 'w'; }
    return m;
  }
  function terr(x, y) { return B.map[y] && B.map[y][x]; }
  function unitAt(x, y) { for (var i = 0; i < B.units.length; i++) { var u = B.units[i]; if (u.hp > 0 && u.x === x && u.y === y) return u; } return null; }
  function foesOf(u) { return B.units.filter(function (v) { return v.hp > 0 && v.side !== u.side; }); }
  function allyOf(u) { return B.units.filter(function (v) { return v.hp > 0 && v.side === u.side; }); }
  function reach(u) {
    var best = {}, q = [{ x: u.x, y: u.y, c: 0 }], out = [];
    best[key(u.x, u.y)] = 0;
    while (q.length) {
      q.sort(function (a, b) { return a.c - b.c; });
      var c = q.shift(); out.push(c);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = c.x + d[0], ny = c.y + d[1];
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return;
        var t = terr(nx, ny); if (t === 'w') return;
        var o = unitAt(nx, ny); if (o && o !== u) return;
        var cost = c.c + (t === 'f' || t === 'h' ? 2 : 1);
        if (cost > effMov(u) || (best[key(nx, ny)] != null && best[key(nx, ny)] <= cost)) return;
        best[key(nx, ny)] = cost; q.push({ x: nx, y: ny, c: cost });
      });
    }
    return out;
  }

  /* ---------- 招式範圍 ---------- */
  function hasSup(fx) { return !!(fx && (fx.heal || fx.bA || fx.bD || fx.bM || fx.cleanse || fx.qiG || fx.immune)); }
  function hasDmg(fx) { return !!(fx && (fx.dmg != null || fx.ykdmg)); }
  function effMov(u) { if (u.root > 0) return 0; return Math.max(1, u.mov + (u.mbuff > 0 ? 1 : 0) - (u.slow > 0 ? 1 : 0)); }
  function shapeOf(sk) {
    var s = sk.shape || '單體', n = parseInt((s.match(/\d+/) || [0])[0], 10);
    if (/穿透/.test(s)) return { k: 'line', n: sk.range };
    if (/直線/.test(s)) return { k: 'line', n: n || sk.range };
    if (/十字/.test(s)) return { k: 'cross' };
    if (/扇/.test(s)) return { k: 'fan' };
    if (/周圍|8/.test(s)) return { k: 'around' };
    if (/自身/.test(s)) return { k: 'self' };
    if (/全體/.test(s)) return { k: 'all' };
    return { k: 'single' };
  }
  function dirTo(u, tx, ty) { var dx = tx - u.x, dy = ty - u.y; return Math.abs(dx) >= Math.abs(dy) ? [sgn(dx) || 1, 0] : [0, sgn(dy)]; }
  function targetCells(u, sk) {
    var sh = shapeOf(sk), out = [], x, y;
    if (sh.k === 'around' || sh.k === 'self' || sh.k === 'all') return [[u.x, u.y]];
    var heal = hasSup(sk.fx) && !hasDmg(sk.fx);
    for (y = 0; y < ROWS; y++) for (x = 0; x < COLS; x++) { var d = Math.abs(x - u.x) + Math.abs(y - u.y); if ((d >= 1 || (heal && sh.k !== 'line')) && d <= sk.range) out.push([x, y]); }
    return out;
  }
  function areaCells(u, sk, tx, ty) {
    var sh = shapeOf(sk), out = [], i, d, x, y;
    function add(x, y) { if (x >= 0 && y >= 0 && x < COLS && y < ROWS) out.push([x, y]); }
    switch (sh.k) {
      case 'single': add(tx, ty); break;
      case 'line': d = dirTo(u, tx, ty); for (i = 1; i <= sh.n; i++) add(u.x + d[0] * i, u.y + d[1] * i); break;
      case 'cross': add(tx, ty); add(tx + 1, ty); add(tx - 1, ty); add(tx, ty + 1); add(tx, ty - 1); break;
      case 'fan': d = dirTo(u, tx, ty); var p = [d[1], d[0]]; add(u.x + d[0], u.y + d[1]); for (i = -1; i <= 1; i++) add(u.x + d[0] * 2 + p[0] * i, u.y + d[1] * 2 + p[1] * i); break;
      case 'around': for (x = -1; x <= 1; x++) for (y = -1; y <= 1; y++) if (x || y) add(u.x + x, u.y + y); break;
      case 'self': var rr = Math.max(1, sk.range || 1); for (x = -rr; x <= rr; x++) for (y = -rr; y <= rr; y++) if (Math.abs(x) + Math.abs(y) <= rr) add(u.x + x, u.y + y); break;
      case 'all': for (x = 0; x < COLS; x++) for (y = 0; y < ROWS; y++) add(x, y); break;
    }
    return out;
  }
  function hitsOf(u, sk, cells) {
    var fx = sk.fx || {}, list = [], sup = hasSup(fx), dm = hasDmg(fx), seen = {}, sk0 = shapeOf(sk).k, allyOk = sup && (!dm || fx.heal || sk0 === 'all' || sk0 === 'self');
    cells.concat(sup && !dm ? [[u.x, u.y]] : []).forEach(function (c) { var v = unitAt(c[0], c[1]); if (!v || seen[v.id]) return; seen[v.id] = 1;
      if (v.side !== u.side ? dm : allyOk) list.push(v); });
    return list;
  }

  /* ---------- 傷害 ---------- */
  function facingMult(att, def) {
    var v = [att.x - def.x, att.y - def.y], f = def.f || [1, 0];
    var dot = sgn(v[0]) * f[0] + sgn(v[1]) * f[1];
    if (Math.abs(v[0]) === Math.abs(v[1]) && dot === 0) dot = 0;
    return dot < 0 ? 1.3 : dot === 0 ? 1.12 : 1;
  }
  function calc(att, def, sk, fromCell) {
    var a = fromCell ? { x: fromCell.x, y: fromCell.y } : att;
    var fx0 = sk.fx || {}, coef = (fx0.dmg != null ? fx0.dmg : fx0.ykdmg && def.kind === 'yokai' ? fx0.ykdmg : sk.coef || 1) * (sk.wcoef || 1);
    if (fx0.yk && def.kind === 'yokai') coef *= fx0.yk; if (fx0.ykdmg && fx0.dmg != null && def.kind === 'yokai') coef += fx0.ykdmg * 0.5;
    var w = att.w || {};
    var m = coef * att.atk * (1 + (att.buff > 0 ? 0.25 : 0)) * (att.slow > 0 ? 1 : 1);
    m *= def.kind === 'yokai' ? 1 + ((att.pY || 0) + (w.yokai || 0)) / 100 : 1 + ((att.pH || 0) + (w.human || 0)) / 100;
    if (def.kind === 'yokai' && att.kind !== 'yokai' && !w.yokai && !att.pY) m *= 0.92;
    if (NEXT[sk.type] === (def.w && def.w.type)) m *= 1.2; else if (def.w && NEXT[def.w.type] === sk.type) m *= 0.88;
    var fm = facingMult(a, def); m *= fm; if (fx0.back && fm >= 1.3) m *= fx0.back;
    if (def.dbuff > 0) m *= 0.8;
    var ta = terr(a.x, a.y), td = terr(def.x, def.y);
    if (ta === 'h') m *= 1.12; if (td === 'f') m *= 0.85; if (td === 'h') m *= 0.92;
    if (att.seal > 0 && att.kind === 'yokai') m *= 0.7;
    var dd = def.brk > 0 ? 0 : def.def;
    return Math.max(1, Math.round(m - dd * 0.5));
  }

  /* ---------- 單位 ---------- */
  var ART_BAND = { p: '../assets/art2/p/' };
  function lvOf(skills, art) { var m = { '符術': '禮法', '忍術': '馬術', '打擊': '槍術' }; var v = skills[art] != null ? skills[art] : skills[m[art]] || 0; return v; }
  function mkUnit(o) {
    var w = DATA.tm[R(o.wid)];
    var u = { id: o.id, name: o.name, side: o.side, kind: o.kind || 'human', w: w, wid: w.id, img: o.img || null, hp: o.hp, maxhp: o.hp, atk: o.atk, def: o.def || 0, pH: o.pH || 0, pY: o.pY || 0,
      qi: o.qi != null ? o.qi : 40, maxqi: o.maxqi || 60, spd: o.spd || 10, mov: Math.max(2, 4 + (w.mov || 0) + (o.hv ? 1 : 0)), lv10: o.lv10, x: 0, y: 0, f: o.side === 'a' ? [1, 0] : [-1, 0],
      bleed: 0, stun: 0, brk: 0, buff: 0, seal: 0, dbuff: 0, mbuff: 0, slow: 0, root: 0, boss: !!o.boss, sig: o.sig || null };
    return u;
  }
  function unitSkills(u) { return (DATA.sm[u.wid] || []).filter(function (s) { return s.need <= u.lv10; }); }
  function weaponFromName(n) {
    n = n || '';
    if (/銃|砲|筒/.test(n)) return 'tepo'; if (/弩/.test(n)) return 'xbow'; if (/弓/.test(n)) return 'bow'; if (/薙/.test(n)) return 'naginata'; if (/戟/.test(n)) return 'halberd'; if (/槍|鑓|矛/.test(n)) return 'yari';
    if (/符|札/.test(n)) return 'fuda'; if (/杖|鈴/.test(n)) return 'staff'; if (/扇/.test(n)) return 'fan'; if (/配/.test(n)) return 'gunbai'; if (/太刀|大太刀/.test(n)) return 'tachi'; if (/退魔|祓/.test(n)) return 'exo'; if (/劍/.test(n)) return 'jian';
    return 'katana';
  }
  function allyWeapon(c) {
    if (c['武器'] && DATA && DATA.tm && DATA.tm[c['武器']]) return c['武器'];
    var s = c['技藝熟練'] || {}, best = '劍術', bv = -1;
    ['劍術', '槍術', '弓術', '砲術', '兵法'].forEach(function (k) { if ((s[k] || 0) > bv) { bv = s[k] || 0; best = k; } });
    var h = 0; for (var i = 0; i < c.id.length; i++) h += c.id.charCodeAt(i);
    return { '劍術': h % 2 ? 'tachi' : 'katana', '槍術': h % 3 ? 'yari' : 'naginata', '弓術': 'bow', '砲術': 'tepo', '兵法': 'gunbai' }[best];
  }
  function eqBonus(core) {
    var e = { atk: 0, def: 0, hp: 0, h: 0, y: 0, name: '' };
    try { if (window.V7Equipment) { var st = core.state, q = new window.V7Equipment(core.data.items), cb = q.calculateBonuses(st); e = { atk: Math.round(cb.baseValue * 0.25), def: Math.round(cb.baseValue * 0.08), hp: Math.round(cb.baseValue * 0.5), h: cb.humanBonusPct, y: cb.demonBonusPct, name: '' }; var eqw = st.equipped && st.equipped['武器']; if (eqw) { var it = (core.data.items || []).filter(function (i) { return i.id === eqw; })[0]; e.name = it ? it.name : ''; } } } catch (er) { }
    return e;
  }
  function rankAllies(core) {
    var st = core.state, r = (st.career && st.career.rankLevel) || 0, ab = st.abil || {};
    var n = [1, 1, 1, 1, 2, 3, 4, 5][Math.min(7, r)] + ((ab.統御 || 0) >= 80 ? 1 : 0);
    return Math.min(6, n);
  }
  function charUnit(core, id, side) {
    var c = core.getCharacterById(id), wid = allyWeapon(c), w = DATA.tm[R(wid)], s = c['技藝熟練'] || {};
    var u = mkUnit({ id: side === 'a' ? id : 'e_' + id, name: c.name, side: side, wid: wid, img: artMap[id] ? '../' + artMap[id] : null, hp: Math.round(60 + c['統御'] * 0.5), atk: Math.round(10 + (w.type === '術' ? c['智力'] : c['武力']) * 0.34), qi: 40, maxqi: 56, spd: 8 + Math.round(c['武力'] / 12), hv: (s['馬術'] || 0) >= 70 });
    u.lv10 = Math.min(10, Math.max(1, Math.ceil((lvOf(s, w.art)) / 10))); u.sig = (c['招牌技'] || {}).name || null; return u;
  }
  function build(core, scen, heroW) {
    var st = core.state, ab = st.abil || {}, sk = st.skills || {}, eq = eqBonus(core), units = [], i;
    var hw = DATA.tm[heroW] ? heroW : R(weaponFromName(eq.name)), wt = DATA.tm[hw];
    var hl = Math.min(10, (window.V7Abil ? window.V7Abil.lv(lvOf(sk, wt.art)) : 1) * 2 + (st.sp && st.sp[wt.art] ? 0 : 0)); if (hl < 1) hl = 1;
    var hero = mkUnit({ id: 'player', name: (window.V7Hero ? V7Hero.name() : '主角'), side: 'a', wid: hw, img: (window.V7Hero ? V7Hero.img() : HERO), hp: Math.round(75 + (ab.統御 || 40) * 0.55) + eq.hp, atk: Math.round(10 + (wt.type === '術' ? ab.智力 || 40 : ab.武力 || 40) * 0.36) + eq.atk, def: eq.def, pH: eq.h, pY: eq.y,
      qi: 40, maxqi: 56 + Math.round((ab.智力 || 40) / 8), spd: 10 + Math.round(((ab.武力 || 40) + (sk.馬術 || 0)) / 10), hv: (sk.馬術 || 0) >= 30 });
    hero.lv10 = hl; hero.sig = st.sp && st.sp.劍術 ? '無影一閃' : null;
    units.push(hero);
    var nA = rankAllies(core), pool = Object.keys(st.affinity || {}).filter(function (k) { var c = core.getCharacterById(k); return c && sameWorld(c); }).sort(function (a, b) { return st.affinity[b] - st.affinity[a]; });
    var all = (core.data.characters || []).filter(sameWorld).sort(function () { return Math.random() - 0.5; });
    for (i = 0; i < all.length && pool.length < nA; i++) if (pool.indexOf(all[i].id) < 0) pool.push(all[i].id);
    pool.slice(0, nA).forEach(function (id) { units.push(charUnit(core, id, 'a')); });
    var mult = 1 + Math.random(), nE = Math.max(2, Math.min(12, Math.round(units.length * mult)));
    var C = Arena.castles[scen], gen = [];
    if (C) {
      gen.push({ name: C.boss, kind: 'yokai', wid: 'claw', img: C.bimg, hp: C.hp, atk: Math.round(C.atk * 0.95), boss: 1, lv: 8, def: 6, vkey: C.vkey });
      for (i = 1; i < nE; i++) gen.push({ name: '妖兵' + i, kind: 'yokai', wid: 'claw', img: C.gimg, hp: Math.round(C.ghp * 0.85), atk: Math.round(C.gatk * 0.85), lv: 3 + rnd(3), def: 2 });
    } else if (scen === 'arena') {
      var gens = (core.data.characters || []).filter(sameWorld).sort(function (a, b) { return (b['武力'] + b['統御']) - (a['武力'] + a['統御']); }).slice(0, 30).sort(function () { return Math.random() - 0.5; });
      nE = Math.max(2, Math.min(units.length + 1, nE));
      for (i = 0; i < nE; i++) { var c2 = gens[i % gens.length], wid2 = allyWeapon(c2); gen.push({ name: c2.name, kind: 'human', wid: wid2, img: artMap[c2.id] ? '../' + artMap[c2.id] : null, hp: Math.round(50 + c2['統御'] * 0.4), atk: Math.round(9 + c2['武力'] * 0.26), lv: Math.min(10, Math.ceil((lvOf(c2['技藝熟練'] || {}, DATA.tm[R(wid2)].art)) / 10)), def: 1 }); }
    } else {
      var bw = ['katana', 'katana', 'yari', 'bow', 'tachi'], bi = ['troop_ronin', 'troop_ninja', 'troop_ronin'];
      for (i = 0; i < nE; i++) gen.push({ name: '山賊' + (i + 1), kind: 'human', wid: bw[rnd(bw.length)], img: '../assets/art2/troop/' + bi[i % 3] + '.webp', hp: 68 + rnd(16), atk: 15 + rnd(3), lv: 1 + rnd(4), def: 1 });
    }
    gen.forEach(function (g, i) { var e = mkUnit({ id: 'e' + i, name: g.name, side: 'e', kind: g.kind, wid: g.wid, img: g.img, hp: g.hp, atk: g.atk, def: g.def, qi: 40, maxqi: 56, spd: 7 + rnd(6), boss: g.boss }); e.lv10 = g.lv; e.vkey = g.vkey || null; units.push(e); });
    var map = genMap(), ys = [3, 4, 2, 5, 1, 6, 0, 7, 3, 4, 2, 5], ai = 0, ei = 0;
    units.forEach(function (u) {
      var col = u.side === 'a' ? (ai < 8 ? 0 : 1) : (ei < 8 ? COLS - 1 : COLS - 2), idx = u.side === 'a' ? ai++ : ei++;
      u.x = col; u.y = ys[idx % ys.length]; if (idx >= 8) u.y = ys[(idx - 8) % ys.length];
      map[u.y][u.x] = 'p';
    });
    return { units: units, map: map, queue: [], cur: null, round: 0, mode: 'idle', sk: null, tgt: null, moved: false, acted: false, log: ['戰鬥開始！我方 ' + units.filter(function (u) { return u.side === 'a'; }).length + ' 人對敵方 ' + gen.length + ' 人。'], over: null, scen: scen || null, potion: 3, heroW: hw };
  }

  /* ---------- 招式清單（普攻＋技能＋招牌） ---------- */
  function optionsOf(u) {
    var w = u.w, opts = [{ id: 'basic', name: '普攻', wid: w.id, qi: 0, range: w.atk.range, shape: w.atk.shape, type: w.type, fx: { dmg: 1 }, coef: w.atk.coef, need: 0, desc: w.name + '的基本攻擊。', basic: true }];
    unitSkills(u).forEach(function (s) { if (u.seal > 0 && u.side === 'a') { } opts.push(s); });
    if (u.sig && u.lv10 >= 8) opts.push({ id: 'sig', name: u.sig, wid: w.id, qi: 14, range: w.atk.range + 1, shape: '十字', type: w.type, fx: { dmg: 2.0, stun: 1 }, need: 8, desc: '招牌技。威力 ×2.0 並使目標暈眩。' });
    return opts;
  }
  function usable(u, o) { return u.qi >= o.qi && !(u.seal > 0 && u.kind === 'yokai' && !o.basic); }

  /* ---------- 結算一次出招 ---------- */
  async function cast(u, o, tx, ty) {
    var cells = areaCells(u, o, tx, ty), hits = hitsOf(u, o, cells), d = dirTo(u, tx, ty);
    u.f = d; u.qi = Math.min(u.maxqi, u.qi - o.qi + 2); u.act = true; /* 出手 +2 氣（原作秘技量表：行動加量） */
    B.fxCells = cells; draw(); await sleep(260);
    var el = tokenEl(u); if (el) { el.classList.add('lunge'); }
    if (!o.basic && !B.fast) await cutin(u);
    log(u.name + '使出「' + o.name + '」' + (hits.length ? '' : '，但沒有命中'));
    await sleep(240);
    var fx = o.fx || {};
    if (hasSup(fx) && hasDmg(fx) && !fx.heal) { // 攻擊兼自身強化
      if (fx.bA) { u.buff = Math.max(u.buff, fx.bA + 1); pop(u, '攻↑', 'buff'); } if (fx.bD) { u.dbuff = fx.bD + 1; pop(u, '防↑', 'buff'); } if (fx.bM) { u.mbuff = fx.bM + 1; pop(u, '速↑', 'buff'); }
    }
    for (var i = 0; i < hits.length; i++) {
      var v = hits[i];
      if (v.side === u.side) {
        if (fx.heal) { var hv = Math.round(v.maxhp * fx.heal / 100); v.hp = Math.min(v.maxhp, v.hp + hv); pop(v, '+' + hv, 'heal'); log('　' + v.name + '回復 ' + hv); }
        if (fx.bA) { v.buff = fx.bA + 1; pop(v, '攻↑', 'buff'); } if (fx.bD) { v.dbuff = fx.bD + 1; pop(v, '防↑', 'buff'); } if (fx.bM) { v.mbuff = fx.bM + 1; pop(v, '速↑', 'buff'); }
        if (fx.cleanse) { v.bleed = v.stun = v.brk = v.slow = v.root = v.seal = 0; pop(v, '淨', 'heal'); } if (fx.qiG) { v.qi = Math.min(v.maxqi, v.qi + fx.qiG); pop(v, '氣+' + fx.qiG, 'buff'); }
        continue;
      }
      if (hasDmg(fx) && (fx.dmg != null || v.kind === 'yokai')) {
        var dm = calc(u, v, o); if (u.side === 'a' && Math.random() < 0.08) { dm = Math.round(dm * 1.5); pop(v, '會心', 'crit'); }
        v.hp -= dm; v.qi = Math.min(v.maxqi, v.qi + 3); pop(v, '-' + dm, 'dmg'); hitFlash(v);
        var bk = facingMult(u, v); log('　' + v.name + ' 受 ' + dm + (bk >= 1.3 ? '（背擊）' : bk > 1 ? '（側擊）' : ''));
        if (v.hp > 0) {
          if (fx.bleed) v.bleed = Math.max(v.bleed, fx.bleed + 1); if (fx.stun && Math.random() < 0.85) { v.stun = 1; pop(v, '暈', 'buff'); } if (fx.brk) v.brk = fx.brk + 1;
          if (fx.seal && v.kind === 'yokai') { v.seal = fx.seal + 1; pop(v, '封', 'buff'); } if (fx.slow) { v.slow = fx.slow + 1; pop(v, '緩', 'buff'); } if (fx.root) { v.root = fx.root + 1; pop(v, '定', 'buff'); }
          if (fx.pull) { var px = v.x - sgn(v.x - u.x), py = v.y - sgn(v.y - u.y); if (dist({ x: px, y: py }, u) >= 1 && px >= 0 && py >= 0 && px < COLS && py < ROWS && terr(px, py) !== 'w' && !unitAt(px, py)) { v.x = px; v.y = py; } }
          if (fx.kb) {
            var kx = v.x + sgn(v.x - u.x), ky = v.y + sgn(v.y - u.y);
            if (kx >= 0 && ky >= 0 && kx < COLS && ky < ROWS && terr(kx, ky) !== 'w' && !unitAt(kx, ky)) { v.x = kx; v.y = ky; }
            else { var ex = Math.round(dm * 0.12); v.hp -= ex; pop(v, '-' + ex, 'dmg'); }
          }
        }
        if (v.hp <= 0) { v.hp = 0; log('　' + v.name + ' 倒下了。'); }
      }
    }
    B.fxCells = null; draw(); await sleep(260);
  }
  /* v7.18 出招特寫：有攻擊影片的隊友或妖魔城主，用招式時播放約 1.8 秒，點一下可跳過 */
  var VID = null, vidP = null;
  function loadVid() { if (!vidP) vidP = fetch('./data/attack_manifest.json').then(function (r) { return r.json(); }).then(function (j) { VID = {}; var e = j.entries || {}; Object.keys(e).forEach(function (k) { var v = e[k].video; if (v && /\.mp4$/.test(v)) VID[k] = (j.basePaths && j.basePaths.video || '../assets/art2/') + v; }); }).catch(function () { VID = {}; }); return vidP; }
  async function cutin(u) {
    try {
      await loadVid(); var k = u.side === 'a' ? u.id : u.vkey, src = k && VID[k]; var b = $('g2-board'); if (!src || !b) return;
      var w = document.createElement('div'); w.className = 'g2cut'; w.innerHTML = '<video muted playsinline autoplay preload="auto"></video><b>' + esc(u.name) + '</b>';
      var v = w.firstChild; v.src = src; b.appendChild(w);
      await new Promise(function (ok) { var t = setTimeout(ok, 1900); w.onclick = function () { clearTimeout(t); ok(); }; v.onerror = function () { clearTimeout(t); ok(); }; try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () { }); } catch (e) { } });
      w.remove();
    } catch (e) { }
  }
  function tokenEl(u) { var b = $('g2-board'); return b && b.querySelector('.g2tok[data-id="' + u.id + '"]'); }
  function hitFlash(u) { var el = tokenEl(u); if (el) { el.classList.add('hit'); setTimeout(function () { el.classList.remove('hit'); }, 300); } }
  function pop(u, t, cls) { var b = $('g2-board'); if (!b) return; var e = document.createElement('div'); e.className = 'g2pop ' + (cls || ''); e.textContent = t; e.style.left = (u.x * CELL + 14) + 'px'; e.style.top = (u.y * CELL - 6) + 'px'; b.appendChild(e); setTimeout(function () { e.remove(); }, 1100); }
  function log(s) { B.log.push(s); if (B.log.length > 30) B.log.shift(); var l = $('g2-log'); if (l) { l.innerHTML = B.log.slice(-6).map(esc).join('<br>'); } }

  /* ---------- 流程 ---------- */
  function alive(side) { return B.units.some(function (u) { return u.hp > 0 && u.side === side; }); }
  function check() { if (!alive('e')) B.over = 'win'; else if (!alive('a')) B.over = 'lose'; return !!B.over; }
  function startRound() {
    B.round++;
    B.queue = B.units.filter(function (u) { return u.hp > 0; }).sort(function (a, b) { return b.spd - a.spd || (a.side === 'a' ? -1 : 1); });
    if (B.round > 40) { B.over = 'lose'; }
  }
  async function nextTurn(core, render) {
    if (check()) { B.cur = null; draw(); return; }
    var u = null;
    while (!u) {
      if (!B.queue.length) { startRound(); if (B.over) { draw(); return; } }
      u = B.queue.shift(); if (u.hp <= 0) u = null;
    }
    B.cur = u; B.mode = 'idle'; B.sk = null; B.tgt = null; B.moved = false; B.acted = false;
    u.qi = Math.min(u.maxqi, u.qi + 6);
    if (u.bleed > 0) { var bd = Math.max(2, Math.round(u.maxhp * 0.06)); u.hp -= bd; u.bleed--; pop(u, '-' + bd, 'dmg'); log(u.name + '流血 -' + bd); if (u.hp <= 0) { u.hp = 0; log(u.name + '倒下了。'); draw(); await sleep(300); return nextTurn(core, render); } }
    ['brk', 'buff', 'seal', 'dbuff', 'mbuff', 'slow', 'root'].forEach(function (k) { if (u[k] > 0) u[k]--; });
    if (u.stun > 0) { u.stun = 0; log(u.name + '暈眩，本回合無法行動。'); draw(); await sleep(450); return nextTurn(core, render); }
    draw();
    if (u.side === 'e' || B.auto) { busy = true; await sleep(B.fast ? 0 : 380); await aiAct(u); busy = false; await endTurn(core, render); }
  }
  async function endTurn(core, render) { B.cur = null; await nextTurn(core, render || B.render); }

  /* ---------- 敵方 AI（也供測試時代打我方） ---------- */
  function estimate(u, o, tx, ty, from) {
    var cells = areaCells(from, o, tx, ty), hits = hitsOf(from, o, cells), sc = 0, n = 0;
    hits.forEach(function (v) {
      var fx = o.fx || {};
      if (v.side === u.side) { var g = 0; if (fx.heal) g += Math.min(v.maxhp - v.hp, v.maxhp * fx.heal / 100) * 0.9; if (fx.bA && !v.buff) g += 7; if (fx.bD && !v.dbuff) g += 4; if (fx.bM) g += 1; if (fx.cleanse && (v.bleed || v.stun || v.brk)) g += 8; if (fx.qiG) g += 2; sc += g; return; }

      if (!(fx.dmg != null || v.kind === 'yokai')) return;
      var dm = calc(from, v, o), kill = dm >= v.hp, low = 1 - v.hp / v.maxhp;
      sc += Math.min(dm, v.hp) * (1 + low * 0.8) + (kill ? 18 : 0) + (v.boss ? 4 : 0) + (o.fx && (o.fx.stun || o.fx.brk) ? 4 : 0); n++;
    });
    cells.forEach(function (c) { var v = unitAt(c[0], c[1]); if (v && v.side === u.side && v !== u && hasDmg(o.fx) && !hasSup(o.fx)) sc -= calc(from, v, o) * 1.1; });
    if (sc <= 0) return sc - 1;
    return sc - o.qi * 0.25 + (terr(from.x, from.y) === 'h' ? 3 : terr(from.x, from.y) === 'f' ? 1.5 : 0);
  }
  function bestPlan(u) {
    var opts = optionsOf(u).filter(function (o) { return usable(u, o); }), rs = reach(u), best = null, fs = foesOf(u);
    rs.forEach(function (c) {
      var from = { x: c.x, y: c.y, side: u.side, kind: u.kind, atk: u.atk, pH: u.pH, pY: u.pY, w: u.w, buff: u.buff, seal: u.seal, f: u.f, name: u.name, hp: u.hp, maxhp: u.maxhp };
      var occ = unitAt(c.x, c.y); if (occ && occ !== u) return;
      var savedX = u.x, savedY = u.y; u.x = c.x; u.y = c.y;
      opts.forEach(function (o) {
        var sh = shapeOf(o), tcs = targetCells(u, o), seen = {};
        tcs.forEach(function (t) {
          var cells = areaCells(u, o, t[0], t[1]), ck = o.id + ':' + cells.map(function (q) { return q[0] + ',' + q[1]; }).join('|');
          if (seen[ck]) return; seen[ck] = 1;
          var s = estimate(u, o, t[0], t[1], u);
          if (!best || s > best.s + 0.001 || (Math.abs(s - best.s) < 0.001 && c.c < best.c)) best = { s: s, c: c.c, x: c.x, y: c.y, o: o, tx: t[0], ty: t[1] };
        });
      });
      u.x = savedX; u.y = savedY;
    });
    if (best && best.s > 0) return best;
    var tg = fs.sort(function (a, b) { return dist(u, a) - dist(u, b) || a.hp - b.hp; })[0];
    if (!tg) return null;
    var mv = rs.sort(function (a, b) { return (Math.abs(a.x - tg.x) + Math.abs(a.y - tg.y)) - (Math.abs(b.x - tg.x) + Math.abs(b.y - tg.y)); })[0];
    return { s: 0, x: mv.x, y: mv.y, o: null };
  }
  async function aiAct(u) {
    var p = bestPlan(u); if (!p) return;
    if (p.x !== u.x || p.y !== u.y) { await doMove(u, p.x, p.y); }
    if (p.o) { await cast(u, p.o, p.tx, p.ty); }
  }
  async function doMove(u, x, y) {
    u.f = dirTo(u, x, y); var el = tokenEl(u); if (el) el.classList.add('walk');
    u.x = x; u.y = y; positionTokens(); await sleep(B.fast ? 0 : 340); var el2 = tokenEl(u); if (el2) el2.classList.remove('walk');
  }
  function positionTokens() { B.units.forEach(function (u) { var el = tokenEl(u); if (el) { el.style.left = (u.x * CELL) + 'px'; el.style.top = (u.y * CELL) + 'px'; } }); }

  /* ---------- 玩家操作 ---------- */
  async function onBoard(e, core, render) {
    if (busy || B.over || !B.cur || B.cur.side !== 'a') return;
    var cell = e.target.closest('.g2cell'); if (!cell) return;
    var x = +cell.dataset.x, y = +cell.dataset.y, u = B.cur;
    if (B.mode === 'target') {
      var ok = targetCells(u, B.sk).some(function (c) { return c[0] === x && c[1] === y; });
      if (!ok) { B.mode = 'idle'; B.sk = null; B.tgt = null; draw(); return; }
      if (B.tgt && B.tgt[0] === x && B.tgt[1] === y) return confirmCast(core, render);
      B.tgt = [x, y]; draw(); return;
    }
    if (!B.moved && reach(u).some(function (c) { return c.x === x && c.y === y && (c.x !== u.x || c.y !== u.y); })) {
      busy = true; await doMove(u, x, y); B.moved = true; busy = false; draw();
    }
  }
  async function confirmCast(core, render) {
    var u = B.cur, o = B.sk; if (!o || !B.tgt) return;
    var cells = areaCells(u, o, B.tgt[0], B.tgt[1]); if (!hitsOf(u, o, cells).length) { log('範圍內沒有目標，換個位置。'); draw(); return; }
    busy = true; B.mode = 'idle'; var t = B.tgt; B.sk = null; B.tgt = null;
    await cast(u, o, t[0], t[1]); busy = false; B.acted = true; if (check()) { draw(); return; } await endTurn(core, render);
  }
  function enterTarget(o) { B.mode = 'target'; B.sk = o; B.tgt = null; draw(); }

  function terrCls(t) { return t === 'f' ? 'forest' : t === 'w' ? 'water' : t === 'h' ? 'high' : ''; }
  function boardHtml() {
    var h = '', x, y, hl = {}, u = B.cur, i;
    if (u && u.side === 'a' && !B.over) {
      if (B.mode === 'target' && B.sk) {
        targetCells(u, B.sk).forEach(function (c) { hl[key(c[0], c[1])] = 'rng'; });
        if (B.tgt) areaCells(u, B.sk, B.tgt[0], B.tgt[1]).forEach(function (c) { hl[key(c[0], c[1])] = 'area'; });
      } else if (!B.moved) reach(u).forEach(function (c) { if (c.x !== u.x || c.y !== u.y) hl[key(c.x, c.y)] = 'mv'; });
    }
    if (B.fxCells) B.fxCells.forEach(function (c) { hl[key(c[0], c[1])] = 'fx'; });
    for (y = 0; y < ROWS; y++) for (x = 0; x < COLS; x++) {
      var t = terr(x, y); h += '<div class="g2cell ' + terrCls(t) + ' ' + (hl[key(x, y)] || '') + '" data-x="' + x + '" data-y="' + y + '" style="left:' + x * CELL + 'px;top:' + y * CELL + 'px">' + (t === 'f' ? '<i>🌲</i>' : t === 'w' ? '<i>≈</i>' : t === 'h' ? '<i>▲</i>' : '') + '</div>';
    }
    B.units.forEach(function (v) {
      if (v.hp <= 0) return;
      var pct = Math.max(0, Math.round(v.hp / v.maxhp * 100)), st = (v.bleed ? '血' : '') + (v.stun ? '暈' : '') + (v.brk ? '破' : '') + (v.buff ? '↑' : '') + (v.seal ? '封' : '');
      var ang = v.f && v.f[0] > 0 ? 'f-r' : v.f && v.f[0] < 0 ? 'f-l' : v.f && v.f[1] > 0 ? 'f-d' : 'f-u';
      h += '<div class="g2tok ' + v.side + (v === u ? ' cur' : '') + (v.boss ? ' boss' : '') + '" data-id="' + esc(v.id) + '" style="left:' + v.x * CELL + 'px;top:' + v.y * CELL + 'px">' +
        (v.img ? '<img class="g2img" src="' + esc(v.img) + '" alt="">' : '<span class="g2img g0">' + esc(v.name.slice(0, 1)) + '</span>') + '<b class="g2face ' + ang + '"></b>' +
        '<div class="g2hp"><i style="width:' + pct + '%"></i></div><span class="g2nm">' + esc(v.name) + '</span>' + (st ? '<em class="g2st">' + st + '</em>' : '') + '</div>';
    });
    return h;
  }
  function orderHtml() {
    var q = [B.cur].concat(B.queue).filter(function (u) { return u && u.hp > 0; }).slice(0, 12);
    return '<div class="g2ord"><span>行動順序（速度）</span>' + q.map(function (u, i) { return '<b class="' + u.side + (i === 0 ? ' now' : '') + '" title="' + esc(u.name) + ' 速' + u.spd + '">' + esc(u.name.slice(0, 2)) + '</b>'; }).join('') + '</div>';
  }
  function cardsHtml() {
    var u = B.cur; if (!u || u.side !== 'a' || B.over) return '';
    var opts = optionsOf(u), lock = (DATA.sm[u.wid] || []).filter(function (s) { return s.need > u.lv10; });
    var h = '<div class="g2cards">';
    opts.forEach(function (o, i) {
      var ok = usable(u, o) && !B.acted && !busy, sel = B.sk && B.sk.id === o.id;
      h += '<button class="g2card' + (sel ? ' sel' : '') + '" data-o="' + i + '"' + (ok ? '' : ' disabled') + ' style="border-top-color:' + TCOL[o.type] + '">' +
        '<span class="g2c-img">' + (u.img ? '<img src="' + esc(u.img) + '" alt="">' : '') + '</span><b>' + esc(o.name) + '</b><small><u style="background:' + TCOL[o.type] + '">' + esc(o.type) + '</u> 氣' + o.qi + '　射程' + o.range + '・' + esc(o.shape) + '</small><i>' + esc(o.desc) + '</i></button>';
    });
    lock.forEach(function (s) { h += '<button class="g2card" disabled style="border-top-color:#999"><b>🔒 ' + esc(s.name) + '</b><small>需技藝 Lv' + s.need + '（現 ' + u.lv10 + '）</small></button>'; });
    return h + '</div>';
  }
  function barHtml() {
    var u = B.cur;
    if (B.over) return '<b>' + (B.over === 'win' ? '勝利！' : B.over === 'flee' ? '逃離戰場（平手）' : '敗北…') + '</b>';
    if (!u) return '準備中…';
    if (u.side === 'e') return '敵方行動中：' + esc(u.name) + '…';
    var h = '<small style="color:#6a5a3a">勝利條件：擊倒全部敵人　敗北：主角倒下　逃亡＝平手（出手氣+2、受擊氣+3）</small><br><b>' + esc(u.name) + '</b>　' + esc(u.w.name) + '　HP ' + u.hp + '/' + u.maxhp + '　氣 ' + u.qi + '/' + u.maxqi + '　攻 ' + u.atk + '　移動 ' + u.mov + '　';
    if (B.mode === 'target') h += B.tgt ? '再點一次同一格，或按「確認」出招。' : '點擊紅框內的格子選擇目標（會顯示範圍）。';
    else h += B.moved ? '已移動。選招式出招，或待機。' : '先點藍格移動（可省略），再選招式。';
    h += ' <button data-g="flee"' + (busy ? ' disabled' : '') + '>逃亡（平手）</button> <button data-g="confirm"' + (B.mode === 'target' && B.tgt ? '' : ' disabled') + '>確認</button> <button data-g="cancel"' + (B.mode === 'target' ? '' : ' disabled') + '>取消</button> <button data-g="potion"' + (B.potion > 0 && !B.acted && !busy ? '' : ' disabled') + '>傷藥×' + B.potion + '</button> <button data-g="wait"' + (busy ? ' disabled' : '') + '>待機</button>';
    return h;
  }
  function css() {
    if ($('g2-css')) return;
    var s = document.createElement('style'); s.id = 'g2-css';
    s.textContent = '.g2wrap{overflow-x:auto;padding-bottom:6px}.g2board{position:relative;background:#a9c27a;border:2px solid #6d7f45;border-radius:6px;margin:0 auto;user-select:none}' +
      '.g2cell{position:absolute;width:56px;height:56px;box-shadow:inset 0 0 0 1px rgba(60,80,30,.22);text-align:center;font-size:20px;line-height:56px;cursor:default}.g2cell i{font-style:normal;opacity:.75}' +
      '.g2cell.forest{background:#6f9a4a}.g2cell.water{background:#5b8fc7;color:#dff}.g2cell.high{background:#c9b27a}' +
      '.g2cell.mv{background:rgba(60,120,220,.4)!important;cursor:pointer}.g2cell.rng{background:rgba(230,150,40,.30)!important;cursor:pointer}.g2cell.area{background:rgba(220,50,50,.5)!important;cursor:pointer}.g2cell.fx{background:rgba(255,240,120,.6)!important}' +
      '.g2cut{position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(250,246,236,.92);pointer-events:auto;cursor:pointer;animation:g2cutin .18s ease-out}.g2cut video{height:96%;max-width:96%;mix-blend-mode:multiply}.g2cut b{position:absolute;left:10px;bottom:8px;font-size:20px;color:#8a1c1c;text-shadow:0 0 4px #fff}@keyframes g2cutin{from{opacity:0;transform:scale(1.06)}to{opacity:1;transform:none}}' +
      '.g2tok{position:absolute;width:56px;height:56px;transition:left .3s linear,top .3s linear;text-align:center;pointer-events:none}.g2tok .g2img{width:42px;height:50px;object-fit:cover;object-position:top;border-radius:7px;border:2px solid #fff;margin-top:2px;background:#e8dcc4;display:inline-block;transform-origin:bottom;animation:g2b 2.2s ease-in-out infinite}' +
      '.g2tok.a .g2img{border-color:#2e86c1}.g2tok.e .g2img{border-color:#c0392b}.g2tok.cur .g2img{box-shadow:0 0 0 3px #f1c40f}.g2tok.boss .g2img{width:50px;height:54px}' +
      '.g2tok.walk .g2img{animation:g2w .25s ease-in-out infinite}.g2tok.lunge .g2img{animation:g2l .4s ease-out}.g2tok.hit .g2img{filter:brightness(1.7) sepia(1) saturate(6) hue-rotate(-30deg)}' +
      '.g2hp{position:absolute;left:6px;right:6px;bottom:9px;height:4px;background:#0006;border-radius:2px}.g2hp i{display:block;height:100%;background:#2ecc71;border-radius:2px}.g2tok.e .g2hp i{background:#e74c3c}' +
      '.g2nm{position:absolute;left:-4px;right:-4px;bottom:-3px;font-size:10px;color:#222;text-shadow:0 0 3px #fff}.g2st{position:absolute;right:0;top:0;font-size:10px;background:#000a;color:#fff;border-radius:6px;padding:0 3px;font-style:normal}' +
      '.g2face{position:absolute;width:8px;height:8px;border-radius:50%;background:#f1c40f;border:1px solid #333}.g2face.f-r{right:0;top:22px}.g2face.f-l{left:0;top:22px}.g2face.f-d{left:24px;bottom:12px}.g2face.f-u{left:24px;top:0}' +
      '.g2pop{position:absolute;font-weight:bold;font-size:16px;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000;animation:g2p 1s ease-out forwards;pointer-events:none;z-index:9}.g2pop.heal{color:#7dffa0}.g2pop.buff{color:#ffe27a}.g2pop.crit{color:#ff9c3a;font-size:19px}' +
      '.g2ord{display:flex;gap:4px;align-items:center;margin:6px 0;font-size:12px;flex-wrap:wrap}.g2ord b{padding:2px 6px;border-radius:10px;background:#2e86c1;color:#fff;font-weight:normal}.g2ord b.e{background:#c0392b}.g2ord b.now{outline:2px solid #f1c40f}' +
      '.g2bar{margin:6px 0;font-size:14px}.g2bar button{margin:0 2px}.g2cards{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 8px}' +
      '.g2card{flex:0 0 132px;text-align:left;border:1px solid #bbb;border-top:5px solid #999;border-radius:8px;background:#fffdf6;padding:5px;display:flex;flex-direction:column;gap:2px;cursor:pointer;font-size:12px;color:#222}' +
      '.g2card:disabled{opacity:.45;cursor:not-allowed}.g2card.sel{box-shadow:0 0 0 3px #f1c40f}.g2card b{font-size:14px}.g2card small u{color:#fff;text-decoration:none;padding:0 4px;border-radius:4px}.g2card i{font-style:normal;color:#555;line-height:1.3}' +
      '.g2c-img{height:44px;overflow:hidden;border-radius:5px;background:#e8dcc4}.g2c-img img{width:100%;height:100%;object-fit:cover;object-position:top}.g2log{font-size:12px;color:#444;min-height:70px;background:#faf6ec;border-radius:6px;padding:4px 6px}' +
      '@keyframes g2b{50%{transform:scaleY(1.03)}}@keyframes g2w{50%{transform:translateY(-4px)}}@keyframes g2l{40%{transform:scale(1.25) translateY(-5px)}}@keyframes g2p{to{transform:translateY(-26px);opacity:0}}';
    document.head.appendChild(s);
  }

  var CORE = null, RENDER = null;
  function draw(core, render) {
    if (core) { CORE = core; RENDER = render; } else { core = CORE; render = RENDER; }
    var box = $('grid2-panel'); if (!box || !core) return;
    css();
    if (!B) {
      if (!DATA) { box.innerHTML = '<p class="gnote">載入武器資料中…</p>'; loadData().then(function () { draw(core, render); }); return; }
      var st = core.state, locked = !st || st.pendingEventId || st.ending;
      var cl = {}; ((st && st.flags && st.flags.clearedCastles) || []).forEach(function (k) { cl[k] = true; });
      var eq = eqBonus(core), dw = R(weaponFromName(eq.name)), n = rankAllies(core);
      var sel = '<select id="g2-w">' + DATA.types.filter(function (t) { return t.id !== 'claw'; }).map(function (t) { return '<option value="' + t.id + '"' + (t.id === dw ? ' selected' : '') + '>' + esc(t.world + '・' + t.name + '（' + t.art + '・' + t.type + '）') + '</option>'; }).join('') + '</select>';
      var h0 = '<p class="gnote">回合制戰棋 10×8。隊友 ' + n + ' 人（依身分與統御），敵人是我方的 1～2 倍。速度決定行動順序；每人先移動、再用「武器」的招式出手。背後攻擊 ×1.3、側面 ×1.12；林地減傷、高地增傷、水不能走。招式相剋：斬→突→射→術→打→斬（剋制 ×1.2）。符術與退魔武器剋妖魔。' + (DATA.ext ? '（已載入 CMD-234 武器資料）' : '') + '</p>' +
        '<p>主角武器：' + sel + '　<small>（已穿戴：' + esc(eq.name || '無') + '，技藝 Lv 決定可用招式）</small></p>';
      h0 += '<button id="g2-start" class="btn-primary"' + (locked ? ' disabled' : '') + '>討伐山賊（對人）</button> <button id="g2-arena" class="btn-primary"' + (locked ? ' disabled' : '') + '>武道大會（格子戰）</button> ';
      Object.keys(Arena.castles).forEach(function (k) { var C = Arena.castles[k], ok = !C.need || cl[C.need]; h0 += '<button class="btn-primary" data-castle="' + k + '"' + (locked || !ok ? ' disabled' : '') + '>' + (cl[k] ? '✓ ' : '') + C.name + (ok ? '' : '（需先攻下' + Arena.castles[C.need].name + '）') + '</button> '; });
      box.innerHTML = h0 + '<p id="g2-result" class="gnote">' + esc(Arena.msg || '') + '</p>';
      var go = function (scen) { return function () { start(core, render, scen, $('g2-w').value); }; };
      $('g2-start').onclick = go(null); $('g2-arena').onclick = go('arena');
      box.querySelectorAll('button[data-castle]').forEach(function (b) { b.onclick = go(b.getAttribute('data-castle')); });
      return;
    }
    B.render = render;
    box.innerHTML = orderHtml() + '<div class="g2wrap"><div class="g2board" id="g2-board" style="width:' + COLS * CELL + 'px;height:' + ROWS * CELL + 'px">' + boardHtml() + '</div></div><div class="g2bar" id="g2-bar">' + barHtml() + '</div>' + cardsHtml() +
      '<div class="g2log" id="g2-log">' + B.log.slice(-6).map(esc).join('<br>') + '</div>' + (B.over ? '<button id="g2-end" class="btn-primary">' + (B.scen === 'duel' ? '單挑結束' : '結算（10 日）') + '</button>' : '');
    $('g2-board').onclick = function (e) { onBoard(e, core, render); };
    var bar = $('g2-bar'); if (bar) bar.onclick = function (e) {
      var b = e.target.closest('button[data-g]'); if (!b || b.disabled || busy) return; var g = b.dataset.g; if (g === 'flee') { B.over = 'flee'; log('你選擇逃亡，雙方罷戰（平手）。'); draw(); return; }
      if (g === 'cancel') { B.mode = 'idle'; B.sk = null; B.tgt = null; draw(); }
      else if (g === 'confirm') confirmCast(core, render);
      else if (g === 'wait') { endTurn(core, render); }
      else if (g === 'potion' && B.potion > 0 && !B.acted) { var u = B.cur, hv = Math.round(u.maxhp * 0.4); u.hp = Math.min(u.maxhp, u.hp + hv); B.potion--; B.acted = true; pop(u, '+' + hv, 'heal'); log(u.name + '服下傷藥，回復 ' + hv); draw(); setTimeout(function () { endTurn(core, render); }, 400); }
    };
    box.querySelectorAll('.g2card').forEach(function (c) { c.onclick = function () { if (c.disabled || busy) return; enterTarget(optionsOf(B.cur)[+c.dataset.o]); }; });
    var en = $('g2-end'); if (en) en.onclick = function () { finish(core, render); };
  }
  function start(core, render, scen, wid) {
    loadData().then(function () {
      B = build(core, scen, wid); busy = false; draw(core, render); nextTurn(core, render);
    });
  }


  function startDuel(core, render, o) {
    return loadData().then(function () {
      var b = build(core, 'arena', null), hero = b.units[0], a = hero;
      if (o.aId && o.aId !== 'player') a = charUnit(core, o.aId, 'a');
      var e = charUnit(core, o.bId, 'e'); e.hp = e.maxhp = Math.round(e.maxhp * 1.1);
      a.x = 1; a.y = 3; e.x = COLS - 2; e.y = 4;
      b.units = [a, e]; b.scen = 'duel'; b.duel = o; b.log = ['陣前單挑！' + a.name + ' 對 ' + e.name + '。']; b.potion = 1;
      B = b; busy = false; showOverlay(); draw(core, render); nextTurn(core, render);
    });
  }
  /* ---------- 結算 ---------- */
  function finish(core, render) {
    var won = B.over === 'win', flee = B.over === 'flee', msg, scen = B.scen, C = Arena.castles[scen];
    if (scen === 'duel') { var dn = B.duel.done; Arena.msg = won ? '單挑獲勝！' : flee ? '逃離單挑，平手。' : '單挑落敗…'; B = null; hideOverlay(); render(); if (dn) dn(won, flee); return; }
    core.runSystem(function (s) {
      if (won && C) {
        s.gold += C.gold; s.stats.名望 = Math.min(100, s.stats.名望 + C.fame);
        if (s.abil) { s.abil.武力 = Math.min(100, s.abil.武力 + 3); s.abil.統御 = Math.min(100, s.abil.統御 + 3); }
        s.flags.clearedCastles = s.flags.clearedCastles || []; if (s.flags.clearedCastles.indexOf(scen) < 0) s.flags.clearedCastles.push(scen);
        var pool = (core.data.items || []).filter(function (i) { return i.rarity === C.drop && (i['對妖加成%'] || 0) >= 8 && s.inventory.indexOf(i.id) < 0; });
        var drop = pool.length ? pool[rnd(pool.length)] : null; if (drop) s.inventory.push(drop.id);
        msg = C.name + '攻陷！貫高 +' + C.gold + '、名望 +' + C.fame + '、武力統御 +3' + (drop ? '，獲得「' + drop.name + '」（' + drop.rarity + '）' : '') + '。';
      } else if (won && scen === 'arena') {
        s.gold += 200; s.stats.名望 = Math.min(100, s.stats.名望 + 6); if (s.abil) { s.abil.武力 = Math.min(100, s.abil.武力 + 2); s.abil.魅力 = Math.min(100, s.abil.魅力 + 1); }
        msg = '武道大會勝出！貫高 +200、名望 +6、武力 +2、魅力 +1。';
      } else if (won) {
        s.gold += 150; s.stats.名望 = Math.min(100, s.stats.名望 + 4);
        if (s.abil) { s.abil.武力 = Math.min(100, s.abil.武力 + 2); s.abil.統御 = Math.min(100, s.abil.統御 + 2); }
        msg = '討伐成功！貫高 +150、名望 +4、武力 +2、統御 +2。';
      } else if (flee) { msg = '逃離戰場，平手：無損失、無獎勵。'; } else { var l = Math.min(s.gold, 50); s.gold -= l; msg = '戰敗，損失 ' + l + ' 貫。'; }
      return { ok: true, message: msg };
    }, 1);
    Arena.msg = msg; B = null; render();
  }

  Arena.castles = {
    fox_castle: { name: '狐火城', need: null, boss: '狐火城主', vkey: 'yokai_fox_boss', bimg: '../assets/art/boss_fox.jpg', gimg: '../assets/art/unit_fox.jpg', hp: 130, atk: 20, ghp: 85, gatk: 16, gold: 300, fame: 6, drop: 'R' },
    oni_fort: { name: '鬼哭砦', need: 'fox_castle', boss: '鬼哭砦主', vkey: 'yokai_oni_boss', bimg: '../assets/art/boss_oni.jpg', gimg: '../assets/art/unit_oni.jpg', hp: 170, atk: 25, ghp: 100, gatk: 20, gold: 500, fame: 8, drop: 'SR' },
    eclipse_keep: { name: '蝕月天守', need: 'oni_fort', boss: '蝕月大妖', bimg: '../assets/art2/p/boss_eclipse.webp', gimg: '../assets/art/unit_wraith.jpg', hp: 230, atk: 31, ghp: 120, gatk: 24, gold: 900, fame: 12, drop: 'UR' }
  };
  /* v7.40：單挑可能從任何畫面觸發。面板不在畫面上時，用全螢幕覆蓋層打，打完歸位（先前在攻城戰單挑會看不到戰場而卡住） */
  var OV = null;
  function showOverlay() {
    var c = $('grid2-card'); if (OV || !c || c.offsetParent) return;
    OV = { p: c.parentNode, n: c.nextSibling, d: document.createElement('div') }; OV.d.style.cssText = 'position:fixed;inset:0;z-index:8500;background:#000b;overflow:auto;padding:10px';
    c.style.maxWidth = '960px'; c.style.margin = '0 auto'; OV.d.appendChild(c); document.body.appendChild(OV.d);
  }
  function hideOverlay() { if (!OV) return; var c = $('grid2-card'); if (c) { c.style.maxWidth = c.style.margin = ''; OV.p.insertBefore(c, OV.n && OV.n.parentNode === OV.p ? OV.n : null); } OV.d.remove(); OV = null; }
  window.V7Grid2 = {
    get busy() { return !!B; },
    draw: draw, startDuel: startDuel,
    _dbg: { get B() { return B; }, calc: calc, areaCells: areaCells, shapeOf: shapeOf, optionsOf: optionsOf, load: loadData, aiAct: aiAct, nextTurn: nextTurn, cast: cast, build: function (c, s, w) { return loadData().then(function () { return build(c, s, w); }); }, setB: function (b) { B = b; }, kick: function () { if (B && B.cur && B.cur.side === 'a' && !busy) { B.auto = B.fast = true; busy = true; var u = B.cur; return aiAct(u).then(function () { busy = false; return endTurn(CORE, RENDER); }); } return null; }, run: function (scen) { return loadData().then(function () { B = build(CORE, scen, null); B.auto = B.fast = true; busy = false; draw(); return nextTurn(CORE, RENDER); }); }, auto: function (v) { if (B) { B.auto = v; B.fast = v; } } }
  };
})();
