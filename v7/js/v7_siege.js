/* v7.12 攻城戰（CMD-238／CMD-236 規格，只參考三國志10 的玩法，全原創）。
 * 依賴：v7_core.js、v7_abilities.js、v7_rank_promotion.js（身分）、v7_grid2.js（單挑）、
 *       data/v7_siege_maps.json、data/v7_siege_tactics.json（CMD-237）。
 * 規則：侍大將以上才能領軍；每部隊＝一位武將＋一種兵，我方最多 5 部隊；
 *       即時回合制：每回合全部隊下指令（移動、攻擊、攻城、計略、單挑、待機）後同時結算；
 *       攻方打破城門／城牆並佔領本丸即勝，守方守滿 30 回合或擊退全部攻方即勝；
 *       計略成功率 ＝ clamp((基礎＋智力差×權重)×(0.7～1.3)，10，95)；單挑進入格子戰 v2 的 1 對 1。
 * 妖魔城不能用軍隊攻，只能格子戰；沒有任何需要手動操作的小遊戲。
 */
(function () {
  'use strict';
  var CELL = 48, GW = 12, GH = 10;
  var DATA = null, dataP = null, artMap = {}, S = null, busy = false, CORE = null, RENDER = null, UI = { sel: null, mode: 'idle', pick: null, tac: null };
  var HERO = '../assets/art2/hero/m_samurai_sengoku.webp';
  var TTYPE = {
    '足輕': { mov: 4, range: 1, sd: 60, k: 'foot' }, '槍足輕': { mov: 4, range: 1, sd: 60, k: 'spear' },
    '騎馬': { mov: 6, range: 1, sd: 40, k: 'horse' }, '弓足輕': { mov: 4, range: 3, sd: 50, k: 'bow' }, '鐵砲': { mov: 3, range: 3, sd: 110, k: 'gun' }
  };
  var TERR = { '.': ['平地', 1, 0], R: ['官道', 1, 0], F: ['林地', 2, 15], H: ['高地', 2, 20], M: ['護城河', 3, -10], C: ['城內', 1, 10], K: ['本丸', 1, 30], x: ['殘骸', 1, 0], W: ['城牆', 99, 35], G: ['城門', 99, 25], T: ['箭櫓', 99, 30] };
  var TCOLOR = { '.': '#b6cf8a', R: '#d9c79a', F: '#6f9a4a', H: '#c9b27a', M: '#5b8fc7', C: '#e6dcc0', K: '#e8c66a', x: '#b9a98c', W: '#7b756a', G: '#8b5a2b', T: '#5d6d7e' };

  function $(id) { return document.getElementById(id); }
  function sleep(ms) { return S && S.fast ? Promise.resolve() : new Promise(function (r) { setTimeout(r, ms); }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function key(x, y) { return x + ',' + y; }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function rf(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function log(t) { S.log.push(t); if (S.log.length > 60) S.log.shift(); var l = $('sg-log'); if (l) { l.innerHTML = S.log.slice(-9).map(esc).join('<br>'); l.scrollTop = l.scrollHeight; } }

  function loadData() {
    if (dataP) return dataP;
    dataP = (async function () {
      DATA = { maps: [], tacs: [], sws: [] };
      try { var r = await fetch('./data/v7_siege_maps.json'); DATA.maps = (await r.json()).maps || []; } catch (e) { }
      try { var r2 = await fetch('./data/v7_siege_tactics.json'); var j = await r2.json(); DATA.tacs = j.tactics || []; DATA.sws = j.siegeWeapons || []; } catch (e) { }
      try { var r3 = await fetch('./data/art_map.json'); var j3 = await r3.json(); artMap = j3.map || j3.characters || j3; } catch (e) { }
    })();
    return dataP;
  }
  function rankLv(core) { return window.V7Axis ? V7Axis.cmdRank(core.state) : (core.state.career && core.state.career.rankLevel) || 0; }
  function maxTeams(core) { var r = rankLv(core); return r >= 6 ? 5 : r === 5 ? 4 : r === 4 ? 3 : 0; }

  /* ---------- 建立戰場 ---------- */
  // v7.17：兵種小圖（v8.19 起用 v7_troop.js 自己畫的兵）
  var TROOP_IMG = { '足輕': '足輕', '槍足輕': '足輕', '騎馬': '騎馬', '弓足輕': '弓', '鐵砲': '鐵砲' };
  function mkTroop(o) {
    var T = TTYPE[o.type] || TTYPE['足輕'], sw = o.sw || null;
    var t = { id: o.id, cid: o.cid, name: o.name, team: o.team, img: o.img, x: 0, y: 0, soldiers: o.soldiers, max: o.soldiers, morale: 100, atk: o.atk, def: o.def, int: o.int, spd: o.spd,
      type: o.type, sw: sw, mov: sw ? sw.move : T.mov, range: sw ? sw.range : T.range, sd: sw ? sw.structureDmg : T.sd, swDef: sw ? sw.defBonus : 0, k: T.k,
      spirit: 40 + Math.round(o.int / 2), maxSpirit: 40 + Math.round(o.int / 2), st: { burn: 0, confuse: 0, atkMul: 1, atkT: 0, defMul: 1, defT: 0, movPen: 0, movT: 0, arrowRes: 0, arrT: 0, towerRed: 0, towT: 0 }, cd: {} };
    return t;
  }
  function typeFromChar(c) {
    var s = c['技藝熟練'] || {}, best = '足輕', bv = 45, m = { '馬術': '騎馬', '弓術': '弓足輕', '砲術': '鐵砲' };
    if (c['槍'] && s['武藝'] > bv) { best = '槍足輕'; bv = s['武藝']; }
    Object.keys(m).forEach(function (k) { if ((s[k] || 0) > bv) { bv = s[k]; best = m[k]; } });
    return best;
  }
  function charTroop(core, id, team, scale, idx) {
    var c = core.getCharacterById(id);
    return mkTroop({ id: team + '_' + id, cid: id, name: c.name, team: team, img: artMap[id] ? '../' + artMap[id] : null, soldiers: Math.round((200 + c['統御'] * 4) * scale), atk: c['武力'], def: c['統御'], int: c['智力'], spd: 8 + Math.round(c['武力'] / 12), type: typeFromChar(c) });
  }
  function heroTroop(core) {
    var ab = core.state.abil || {}, sk = core.state.skills || {};
    var type = (sk.馬術 || 0) >= 60 ? '騎馬' : (sk.砲術 || 0) >= 60 ? '鐵砲' : (sk.弓術 || 0) >= 60 ? '弓足輕' : (sk.武藝 || 0) >= 60 ? '槍足輕' : '足輕';
    return mkTroop({ id: 'p_player', cid: 'player', name: (window.V7Hero ? V7Hero.name() : '主角'), team: 'p', img: (window.V7Hero ? V7Hero.img() : HERO), soldiers: Math.round(250 + (ab.統御 || 40) * 5), atk: ab.武力 || 40, def: ab.統御 || 40, int: ab.智力 || 40, spd: 10, type: type });
  }
  function terrainAt(x, y) { return S.cells[y] && S.cells[y][x]; }
  function structAt(x, y) { return S.structs[key(x, y)] || null; }
  function troopAt(x, y) { for (var i = 0; i < S.troops.length; i++) { var t = S.troops[i]; if (t.soldiers > 0 && t.morale > 0 && t.x === x && t.y === y) return t; } return null; }
  function alive(team) { return S.troops.filter(function (t) { return t.team === team && t.soldiers > 0 && t.morale > 0; }); }
  function foes(t) { return S.troops.filter(function (u) { return u.team !== t.team && u.soldiers > 0 && u.morale > 0; }); }
  function friends(t) { return S.troops.filter(function (u) { return u.team === t.team && u.soldiers > 0 && u.morale > 0; }); }
  function roleOf(t) { return t.team === S.playerTeam ? S.role : (S.role === 'atk' ? 'def' : 'atk'); }

  function newBattle(core, mapId, role, setup, mission) {
    var map = DATA.maps.filter(function (m) { return m.id === mapId; })[0] || DATA.maps[0];
    var cells = map.terrainRows.map(function (r) { return r.split(''); }), structs = {};
    map.gates.forEach(function (g) { structs[key(g.x, g.y)] = { type: 'G', hp: g.hp, max: g.maxHp || g.hp }; });
    map.towers.forEach(function (t) { structs[key(t.x, t.y)] = { type: 'T', hp: t.hp, max: t.maxHp || t.hp, atk: t.atk, range: t.range }; });
    cells.forEach(function (row, y) { row.forEach(function (c, x) { if (c === 'W') structs[key(x, y)] = { type: 'W', hp: map.wallHp, max: map.wallHp }; }); });
    var st = core.state, n = Math.max(1, setup.length), diff = map.difficulty || 1, troops = [], i;
    var mine = setup.map(function (s, i) {
      var t = s.cid === 'player' ? heroTroop(core) : charTroop(core, s.cid, 'p', 1);
      t.type = s.type; var T = TTYPE[t.type]; t.sw = s.sw ? DATA.sws.filter(function (w) { return w.id === s.sw; })[0] || null : null;
      t.mov = t.sw ? t.sw.move : T.mov; t.range = t.sw ? t.sw.range : T.range; t.sd = t.sw ? t.sw.structureDmg : T.sd; t.swDef = t.sw ? t.sw.defBonus : 0; t.k = T.k; return t;
    });
    var all = (core.data.characters || []).filter(sameWorld).sort(function () { return Math.random() - 0.5; }).filter(function (c) { return !setup.some(function (s) { return s.cid === c.id; }); });
    var en = [], ne = Math.min(5, n + (diff >= 3 ? 1 : 0));
    if (MENU.kuni != null && window.V7Kuni && V7Kuni.K) { var gs0 = V7Kuni.troops(st, MENU.kuni, 5, role === 'def' ? MENU.foe : null).filter(function (c) { return !setup.some(function (s) { return s.cid === c.id; }); }); if (gs0.length) { all = gs0; ne = Math.min(ne, all.length); } map = Object.assign({}, map, { name: V7Kuni.K.by[MENU.kuni].castle }); }
    else if (window.V7Kuni && V7Kuni.K) { var fs0 = {}; all.forEach(function (c) { var f = V7Kuni.affil(c); if (f != null && f !== V7Kuni.myFac(st)) (fs0[f] = fs0[f] || []).push(c); }); var big = Object.keys(fs0).filter(function (f) { return fs0[f].length >= ne; }); if (big.length) all = fs0[big[Math.floor(Math.random() * big.length)]]; } // 演練：對手出自同一家
    for (i = 0; i < ne; i++) {
      var t2 = charTroop(core, all[i].id, 'e', (role === 'def' ? 0.85 + diff * 0.14 : 0.6 + diff * 0.1)); t2.team = 'e'; t2.id = 'e_' + all[i].id;
      if (role === 'def') { var wsel = ['sw_01_ram', 'sw_04_trebuchet', 'sw_03_siege_tower', 'sw_02_ladder', 'sw_06_fire_cannon'][i]; t2.sw = DATA.sws.filter(function (w) { return w.id === wsel; })[0] || null; if (t2.sw) { t2.mov = t2.sw.move; t2.range = t2.sw.range; t2.sd = t2.sw.structureDmg; t2.swDef = t2.sw.defBonus; } }
      en.push(t2);
    }
    var mySp = role === 'atk' ? map.attackerSpawns : map.defenderSpawns, enSp = role === 'atk' ? map.defenderSpawns : map.attackerSpawns;
    mine.forEach(function (t, i) { var sp = mySp[i % mySp.length]; t.x = sp.x; t.y = sp.y; });
    en.forEach(function (t, i) { var sp = enSp[i % enSp.length]; t.x = sp.x; t.y = sp.y; });
    return { map: map, kuni: MENU.kuni, from: MENU.kuni != null ? V7Kuni.owner(st, MENU.kuni) : null, cells: cells, structs: structs, troops: mine.concat(en), role: role, cards: dealCards(role, map), cardRound: 0, playerTeam: 'p', round: 1, maxRounds: map.maxTurns || 30, orders: {}, log: ['【' + map.name + '】' + (role === 'atk' ? '我軍攻城！' : '我軍守城！') + '我方 ' + mine.length + ' 部隊，敵方 ' + en.length + ' 部隊。' + (map.specialRule ? '特殊規則：' + map.specialRule : '')], over: null, mission: !!mission, phase: 'plan', diff: diff, fast: false };
  }

  /* ---------- 移動 ---------- */
  /* ---------- 合戰特技卡（原作「合戰卡」玩法：每場發 3 張、每張限用一次、每回合最多一張） ---------- */
  var CARDS = [
    { id: 'breach', n: '破門', d: '所有城門耐久 −45%（只限攻城戰攻方）', ok: function (role, m) { return role === 'atk' && !m.field; }, run: function () { var n = 0; Object.keys(S.structs).forEach(function (k) { var sc = S.structs[k]; if (sc.type === 'G' && sc.hp > 0) { hurtStruct(sc, k, Math.round(sc.max * 0.45)); n++; } }); log('【特技卡・破門】' + n + ' 座城門受到重創！'); } },
    { id: 'rout', n: '潰走', d: '敵方士氣最低的部隊士氣 −35', ok: function () { return true; }, run: function () { var f = S.troops.filter(function (t) { return t.team !== 'p' && t.soldiers > 0 && t.morale > 0; }).sort(function (a, b) { return a.morale - b.morale; })[0]; if (f) { f.morale -= 35; log('【特技卡・潰走】' + f.name + '隊陣腳大亂，士氣 −35' + (f.morale <= 0 ? '，潰散！' : '。')); } } },
    { id: 'rally', n: '鼓舞', d: '我方全部部隊士氣 +25、攻擊 ×1.15（2 回合）', ok: function () { return true; }, run: function () { S.troops.filter(function (t) { return t.team === 'p' && t.soldiers > 0; }).forEach(function (t) { t.morale = Math.min(100, t.morale + 25); t.st.atkMul = Math.max(t.st.atkMul, 1.15); t.st.atkT = Math.max(t.st.atkT, 2); }); log('【特技卡・鼓舞】全軍士氣高昂！'); } },
    { id: 'fire', n: '火矢', d: '敵方全部部隊兵力 −8%', ok: function () { return true; }, run: function () { S.troops.filter(function (t) { return t.team !== 'p' && t.soldiers > 0 && t.morale > 0; }).forEach(function (t) { hurt(t, Math.round(t.max * 0.08), null); }); log('【特技卡・火矢】火矢如雨落在敵陣！'); } },
    { id: 'ambush', n: '伏兵', d: '敵方兵力最多的部隊兵力 −20%、士氣 −10', ok: function () { return true; }, run: function () { var f = S.troops.filter(function (t) { return t.team !== 'p' && t.soldiers > 0 && t.morale > 0; }).sort(function (a, b) { return b.soldiers - a.soldiers; })[0]; if (f) { hurt(f, Math.round(f.max * 0.2), null); f.morale -= 10; log('【特技卡・伏兵】伏兵突起，' + f.name + '隊遭到重擊！'); } } }
  ];
  function dealCards(role, map) { var pool = CARDS.filter(function (c) { return c.ok(role, map); }).sort(function () { return Math.random() - 0.5; }); return pool.slice(0, 3).map(function (c) { return { id: c.id, used: false }; }); }
  function cardOf(id) { return CARDS.filter(function (c) { return c.id === id; })[0]; }
  function playCard(i) {
    if (!S || S.over || S.phase !== 'plan' || busy) return; var cd = S.cards[i]; if (!cd || cd.used) return; if (S.cardRound === S.round) return;
    cd.used = true; S.cardRound = S.round; cardOf(cd.id).run(); check(false); draw(CORE, RENDER);
  }
  function effMov(t) { return Math.max(1, t.mov - (t.st.movT > 0 ? t.st.movPen : 0) - (S.map.castleType === '水城' && t.sw ? 1 : 0)); }
  function passCost(t, x, y) {
    var c = terrainAt(x, y); if (!c) return 99;
    var sc = structAt(x, y); if (sc && sc.hp > 0) { if (c === 'W' && t.sw && t.sw.id === 'sw_02_ladder') return 3; return 99; }
    if (c === 'W' || c === 'G' || c === 'T') return 1;
    return TERR[c] ? TERR[c][1] : 1;
  }
  function reach(t, from) {
    var best = {}, q = [{ x: from.x, y: from.y, c: 0 }], out = [], mov = effMov(t);
    best[key(from.x, from.y)] = 0;
    while (q.length) {
      q.sort(function (a, b) { return a.c - b.c; }); var c = q.shift(); out.push(c);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = c.x + d[0], ny = c.y + d[1]; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) return;
        var pc = passCost(t, nx, ny); if (pc >= 99) return; var o = troopAt(nx, ny); if (o && o !== t) return;
        var cost = c.c + pc; if (cost > mov || (best[key(nx, ny)] != null && best[key(nx, ny)] <= cost)) return; best[key(nx, ny)] = cost; q.push({ x: nx, y: ny, c: cost });
      });
    }
    return out;
  }
  function defCell(t) { var c = terrainAt(t.x, t.y); return TERR[c] ? TERR[c][2] : 0; }

  /* ---------- 傷害 ---------- */
  function adv(a, d) {
    if (a.k === 'spear' && d.k === 'horse') return 1.3; if (a.k === 'horse' && (d.k === 'bow' || d.k === 'gun')) return 1.3; if ((a.k === 'bow' || a.k === 'gun') && (d.k === 'spear' || d.k === 'foot')) return 1.15; if ((a.k === 'foot' || a.k === 'spear') && (d.k === 'bow' || d.k === 'gun')) return 1.15;
    if (d.k === 'spear' && a.k === 'horse') return 0.8; if ((d.k === 'bow' || d.k === 'gun') && a.k === 'horse') return 0.9; return 1;
  }
  function flank(a, d) { return Math.min(3, friends(a).filter(function (u) { return u !== a && dist(u, d) === 1; }).length); } // 挾擊：旁邊每多一隊友軍，傷害 +15%
  function troopDmg(a, d, mult, ranged) {
    var atkE = a.atk * a.st.atkMul, red = Math.min(0.6, d.def * d.st.defMul / 300 + (defCell(d) + d.swDef) / 100);
    var m = a.soldiers * 0.10 * (0.6 + atkE / 100) * adv(a, d) * (0.5 + a.morale / 200) * (mult || 1) * (1 + 0.15 * flank(a, d)) * (1 - red) * rf(0.9, 1.1);
    if (ranged && d.st.arrT > 0) m *= 1 - d.st.arrowRes / 100;
    return Math.max(1, Math.round(m));
  }
  function hurt(d, n, src) {
    var before = d.soldiers; d.soldiers = Math.max(0, d.soldiers - n); var lost = before - d.soldiers;
    d.morale -= Math.round(lost / d.max * 55 + 2);
    if (d.soldiers <= 0 || d.morale <= 0) { log('　' + d.name + '隊潰滅！'); if (d.lead && !d.fell) { d.fell = 1; S.troops.forEach(function (u) { if (u.team === d.team && u !== d) u.morale -= 25; }); log('　★ ' + (d.team === 'p' ? '我軍' : '敵軍') + '總大將敗走，全軍動搖！士氣 −25'); } if (src) src.morale = Math.min(100, src.morale + 8); }
  }
  function hurtStruct(sc, key0, n) {
    if (!sc || sc.hp <= 0) return; sc.hp = Math.max(0, sc.hp - n);
    if (sc.hp <= 0) { var p = key0.split(','); S.cells[+p[1]][+p[0]] = 'x'; log('　' + { G: '城門', W: '城牆', T: '箭櫓' }[sc.type] + '（' + key0 + '）被攻破！'); }
  }

  /* ---------- 計略 ---------- */
  function tacList(t) { var role = roleOf(t); return DATA.tacs.filter(function (c) { return c.side === 'both' || (c.side === 'attacker' && role === 'atk') || (c.side === 'defender' && role === 'def'); }); }
  function tacReady(t, c) { return t.spirit >= c.costSpirit && !(t.cd[c.id] > 0) && t.soldiers > 0; }
  function tacCells(c, from, tx, ty) {
    var out = [], x, y, a = c.aoe;
    function add(x, y) { if (x >= 0 && y >= 0 && x < GW && y < GH) out.push([x, y]); }
    if (a === 'cross1') { add(tx, ty); add(tx + 1, ty); add(tx - 1, ty); add(tx, ty + 1); add(tx, ty - 1); }
    else if (a === 'radius2') { for (x = -2; x <= 2; x++) for (y = -2; y <= 2; y++) if (Math.abs(x) + Math.abs(y) <= 2) add(tx + x, ty + y); }
    else if (a === 'line2') { var dx = tx - from.x, dy = ty - from.y, d = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy)]; add(from.x + d[0], from.y + d[1]); add(from.x + d[0] * 2, from.y + d[1] * 2); }
    else if (a === 'ally_radius2' || a === 'enemy_radius2') { for (x = -2; x <= 2; x++) for (y = -2; y <= 2; y++) if (Math.abs(x) + Math.abs(y) <= 2) add(from.x + x, from.y + y); }
    else if (a === 'ally_radius1' || a === 'adjacent_enemies') { for (x = -1; x <= 1; x++) for (y = -1; y <= 1; y++) if (Math.abs(x) + Math.abs(y) <= 1 || a === 'adjacent_enemies') add(from.x + x, from.y + y); }
    else if (a === 'self') add(from.x, from.y);
    else add(tx, ty);
    return out;
  }
  function tacTargetsOk(t, c, tx, ty) {
    var from = { x: t.x, y: t.y }; if (c.range > 0 && dist(from, { x: tx, y: ty }) > c.range) return false;
    var cells = tacCells(c, from, tx, ty), ef = c.effects || {};
    var enemy = cells.some(function (p) { var u = troopAt(p[0], p[1]); return u && u.team !== t.team; });
    var ally = cells.some(function (p) { var u = troopAt(p[0], p[1]); return u && u.team === t.team; });
    var strc = cells.some(function (p) { var s = structAt(p[0], p[1]); return s && s.hp > 0; });
    var wantAlly = c.aoe === 'self' || /^ally_/.test(c.aoe);
    if (c.aoe === 'gate') { var g = structAt(tx, ty); return !!(g && g.hp > 0 && g.type === 'G' && roleOf(t) === 'atk'); }
    if (c.aoe === 'structure') { var s2 = structAt(tx, ty); return !!(s2 && s2.hp > 0 && s2.hp < s2.max); }
    if (wantAlly) return true;
    if (ef.structureDmg && roleOf(t) === 'atk' && strc) return true;
    return enemy;
  }
  async function castTac(t, c, tx, ty) {
    t.spirit -= c.costSpirit; t.cd[c.id] = c.cooldown; var ef = c.effects || {}, from = { x: t.x, y: t.y }, cells = tacCells(c, from, tx, ty);
    var tgts = [], i;
    var tgtInt = 50;
    cells.forEach(function (p) { var u = troopAt(p[0], p[1]); if (u && tgts.indexOf(u) < 0) tgts.push(u); });
    var wantAlly = c.aoe === 'self' || /^ally_/.test(c.aoe);
    tgts = tgts.filter(function (u) { return wantAlly ? u.team === t.team : u.team !== t.team; });
    if (c.aoe === 'self') tgts = [t];
    if (tgts.length) tgtInt = tgts.reduce(function (a, u) { return a + u.int; }, 0) / tgts.length;
    var rate = clamp((c.baseSuccess + (t.int - tgtInt) * (c.intDiffWeight || 0.5)) * rf((c.luckRange || [0.7, 1.3])[0], (c.luckRange || [0.7, 1.3])[1]), 10, 95);
    if (c.category === '水計' && S.map.castleType === '水城') rate = Math.min(95, rate + 20);
    log(t.name + '使出計略「' + c.name + '」（成功率約 ' + Math.round(rate) + '%）');
    if (Math.random() * 100 >= rate) { log('　計略失敗。'); return; }
    var dur = (ef.duration || 2) + 1;
    tgts.forEach(function (u) {
      if (ef.troopDmgPct) { var n = Math.round(u.soldiers * ef.troopDmgPct / 100); hurt(u, n, t); log('　' + u.name + '隊損兵 ' + n); }
      if (ef.burnTurns) u.st.burn = ef.burnTurns + 1; if (ef.confuseTurns || ef.skipActionTurns) u.st.confuse = (ef.confuseTurns || ef.skipActionTurns) + 1; if (ef.tauntTurns) u.st.confuse = 1;
      if (ef.moraleDrop) u.morale -= ef.moraleDrop; if (ef.moraleGain) u.morale = Math.min(100, u.morale + ef.moraleGain);
      if (ef.movePenalty) { u.st.movPen = ef.movePenalty; u.st.movT = 3; }
      if (ef.atkDropPct) { u.st.atkMul = 1 - ef.atkDropPct / 100; u.st.atkT = dur; } if (ef.atkUpPct) { u.st.atkMul = 1 + ef.atkUpPct / 100; u.st.atkT = dur; }
      if (ef.defUpPct) { u.st.defMul = 1 + ef.defUpPct / 100; u.st.defT = dur; } if (ef.defDropPct) { u.st.defMul = 1 - ef.defDropPct / 100; u.st.defT = dur; }
      if (ef.arrowResistPct) { u.st.arrowRes = ef.arrowResistPct; u.st.arrT = dur; } if (ef.towerDmgReducePct) { u.st.towerRed = ef.towerDmgReducePct; u.st.towT = dur; }
      if (ef.evadeUpPct) { u.st.defMul = Math.max(u.st.defMul, 1 + ef.evadeUpPct / 100); u.st.defT = dur; }
      if (ef.knockback) { var kx = u.x + Math.sign(u.x - t.x), ky = u.y + Math.sign(u.y - t.y); if (passCost(u, kx, ky) < 99 && !troopAt(kx, ky)) { u.x = kx; u.y = ky; } }
    });
    if (ef.structureDmg && roleOf(t) === 'atk') cells.forEach(function (p) { var sc = structAt(p[0], p[1]); if (sc && sc.hp > 0) hurtStruct(sc, key(p[0], p[1]), ef.structureDmg); });
    if (ef.structureHeal) { var sc2 = structAt(tx, ty); if (sc2 && sc2.hp > 0) { sc2.hp = Math.min(sc2.max, sc2.hp + ef.structureHeal); log('　修補 +' + ef.structureHeal); } }
    if (ef.triggerGridDuel1v1) { var f = troopAt(tx, ty); if (f && f.team !== t.team) await doDuel(t, f, ef.loserMoraleDrop || 30); }
  }
  async function doDuel(a, b, drop) {
    var pa = a.team === 'p' ? a : b, pb = a.team === 'p' ? b : a;
    if (!window.V7Grid2 || S.auto || S.fast || !pa || pa.team !== 'p') { var w0 = a.atk + a.int * 0.3 + Math.random() * 30 > b.atk + b.int * 0.3 + Math.random() * 30; applyDuel(w0 ? a : b, w0 ? b : a, drop); return; }
    log('單挑！' + pa.name + ' 對 ' + pb.name); S.phase = 'duel'; draw();
    var panel = $('grid2-card'); if (panel && panel.scrollIntoView && !S.fast) panel.scrollIntoView({ block: 'center' });
    var won = await new Promise(function (res) { window.V7Grid2.startDuel(CORE, RENDER_G2(), { aId: pa.cid, bId: pb.cid, done: res }); });
    S.phase = 'resolve'; if (won) applyDuel(pa, pb, drop); else applyDuel(pb, pa, drop);
  }
  function RENDER_G2() { return function () { try { RENDER && RENDER(); } catch (e) { } }; }
  function applyDuel(w, l, drop) { l.morale -= drop; w.morale = Math.min(100, w.morale + 10); hurt(l, Math.round(l.soldiers * 0.1)); log('　單挑結果：' + w.name + ' 勝，' + l.name + ' 士氣大降。'); }

  /* ---------- 敵方（及自動）AI ---------- */
  function bestFoeIn(t, from, rng) {
    var best = null, bs = -1;
    foes(t).forEach(function (u) { var d = dist(from, u); if (d > rng) return; var sc = (1 - u.soldiers / u.max) * 40 + adv(t, u) * 20 - d; if (sc > bs) { bs = sc; best = u; } });
    return best;
  }
  function structIn(t, from, rng) {
    var best = null, bd = 99, role = roleOf(t);
    if (role !== 'atk') return null;
    Object.keys(S.structs).forEach(function (k) { var sc = S.structs[k]; if (sc.hp <= 0) return; var p = k.split(','), c = { x: +p[0], y: +p[1] }, d = dist(from, c); if (d > rng) return; var pr = d + (sc.type === 'G' ? -3 : sc.type === 'T' ? 0 : 2); if (pr < bd) { bd = pr; best = { x: c.x, y: c.y, sc: sc }; } });
    return best;
  }
  function goalCell(t) {
    var role = roleOf(t), m = S.map;
    if (m.field) { var nr = foes(t).sort(function (a, b) { return dist(t, a) - dist(t, b); })[0]; return nr ? { x: nr.x, y: nr.y } : { x: t.x, y: t.y }; } // 野戰：雙方都朝最近的敵軍推進
    if (role === 'atk') {
      var gates = Object.keys(S.structs).filter(function (k) { return S.structs[k].type === 'G' && S.structs[k].hp > 0; });
      if (gates.length) { var gs = gates.map(function (k) { var p = k.split(','); return { x: +p[0], y: +p[1] }; }).sort(function (a, b) { return dist(t, a) - dist(t, b); })[0]; return { x: gs.x, y: gs.y - 0 }; }
      var breached = S.cells.some(function (r, y) { return r.some(function (c, x) { return c === 'x'; }); });
      return m.honmaru;
    }
    var near = foes(t).sort(function (a, b) { return dist(t, a) - dist(t, b); })[0];
    return near && dist(t, near) <= 6 ? { x: near.x, y: near.y } : { x: t.x, y: t.y };
  }
  function aiPlan(t) {
    var role = roleOf(t), o = { act: 'wait' }, rs = reach(t, t), best = { x: t.x, y: t.y }, bs = -1e9;
    var g = goalCell(t);
    rs.forEach(function (c) {
      var sc = 0, f = bestFoeIn(t, c, t.range), st = structIn(t, c, t.range);
      if (f) sc += 100 + (1 - f.soldiers / f.max) * 40 + adv(t, f) * 10; if (st) sc += 60 + (st.sc.type === 'G' ? 40 : 0);
      sc -= dist(c, g) * (role === 'atk' && g === S.map.honmaru ? 5 : 3) + (TERR[terrainAt(c.x, c.y)] ? TERR[terrainAt(c.x, c.y)][1] - 1 : 0); sc += (TERR[terrainAt(c.x, c.y)] ? TERR[terrainAt(c.x, c.y)][2] : 0) * 0.2;
      if (role === 'def' && !f && dist(g, t) === 0) sc += 5;
      if (!S.map.field && (role === 'def' && c.x !== t.x || role === 'def' && c.y !== t.y)) { var nf = foes(t).some(function (u) { return dist(c, u) <= t.range + 1; }); if (!nf) sc -= 30; }
      if (sc > bs) { bs = sc; best = c; }
    });
    o.mx = best.x; o.my = best.y;
    var ts = tacList(t).filter(function (c) { return tacReady(t, c); }), picked = null;
    if (ts.length && Math.random() < 0.7) {
      ts.sort(function () { return Math.random() - 0.5; });
      var at = { x: best.x, y: best.y, team: t.team };
      ts.some(function (c) {
        var cand = []; for (var x = 0; x < GW; x++) for (var y = 0; y < GH; y++) if (c.range === 0 || dist(at, { x: x, y: y }) <= c.range) cand.push([x, y]);
        var tmp = { x: best.x, y: best.y, team: t.team, int: t.int, spirit: t.spirit, soldiers: t.soldiers }, old = { x: t.x, y: t.y }; t.x = best.x; t.y = best.y; var okc = null;
        for (var i = 0; i < cand.length && !okc; i++) if (tacTargetsOk(t, c, cand[i][0], cand[i][1]) && c.aoe !== 'self' ? tacTargetsOk(t, c, cand[i][0], cand[i][1]) : tacTargetsOk(t, c, cand[i][0], cand[i][1])) { if (c.triggerGridDuel1v1 || (c.effects && c.effects.triggerGridDuel1v1)) { if (t.team !== 'p') continue; } okc = cand[i]; }
        t.x = old.x; t.y = old.y;
        if (okc && !(/^ally_|^self$/.test(c.aoe) && friends(t).every(function (u) { return u.morale > 85 && u.st.atkT > 0; }))) { picked = { c: c, x: okc[0], y: okc[1] }; return true; }
        return false;
      });
    }
    if (picked) { o.act = 'tac'; o.tac = picked.c.id; o.tx = picked.x; o.ty = picked.y; return o; }
    var f2 = bestFoeIn(t, best, t.range), s2 = structIn(t, best, t.range);
    if (f2 && (!s2 || Math.random() < 0.55)) { o.act = 'atk'; o.tid = f2.id; } else if (s2) { o.act = 'atk'; o.tx = s2.x; o.ty = s2.y; }
    return o;
  }

  /* ---------- 結算一回合 ---------- */
  function fixMove(t, o) {
    if (o.mx == null || (o.mx === t.x && o.my === t.y)) return;
    var rs = reach(t, t), dst = rs.filter(function (c) { return c.x === o.mx && c.y === o.my; })[0];
    if (!dst) { dst = rs.slice().sort(function (a, b) { return (Math.abs(a.x - o.mx) + Math.abs(a.y - o.my)) - (Math.abs(b.x - o.mx) + Math.abs(b.y - o.my)); })[0]; }
    if (dst && !troopAt(dst.x, dst.y)) { t.x = dst.x; t.y = dst.y; }
  }
  async function act(t, o) {
    if (t.soldiers <= 0 || t.morale <= 0) return;
    if (t.st.confuse > 0) { log(t.name + '隊陷入混亂，無法行動。'); return; }
    if (o.act === 'atk') {
      if (o.tid) {
        var d = S.troops.filter(function (u) { return u.id === o.tid; })[0];
        if (!d || d.soldiers <= 0 || d.morale <= 0) { var nf = bestFoeIn(t, t, t.range); if (!nf) return; d = nf; }
        if (dist(t, d) > t.range) { var nf2 = bestFoeIn(t, t, t.range); if (!nf2) { log(t.name + '隊攻擊落空（目標脫離射程）。'); return; } d = nf2; }
        var ranged = t.range > 1, n = troopDmg(t, d, t.sw ? t.sw.troopDmg / 60 : 1, ranged); hurt(d, n, t); log(t.name + '隊攻擊' + d.name + '隊，損兵 ' + n + '。');
        if (!ranged && d.soldiers > 0 && d.range >= 1 && dist(t, d) <= 1) { var cn = Math.round(troopDmg(d, t, 0.5, false)); hurt(t, cn, d); log('　' + d.name + '隊反擊，損兵 ' + cn + '。'); }
      } else if (o.tx != null) {
        var sc = structAt(o.tx, o.ty); if (!sc || sc.hp <= 0) return;
        if (dist(t, { x: o.tx, y: o.ty }) > t.range) { log(t.name + '隊攻城落空（距離不足）。'); return; }
        var sd = Math.round(t.sd * clamp(t.soldiers / t.max, 0.4, 1.4) * rf(0.9, 1.1) * (sc.type === 'T' && t.sw && t.sw.role === '遠程破城' ? 1.1 : 1)); hurtStruct(sc, key(o.tx, o.ty), sd); log(t.name + '隊攻' + { G: '城門', W: '城牆', T: '箭櫓' }[sc.type] + '，耐久 -' + sd + '（剩 ' + sc.hp + '）。');
      }
    } else if (o.act === 'tac') {
      var c = DATA.tacs.filter(function (x) { return x.id === o.tac; })[0]; if (!c || !tacReady(t, c)) return;
      if (!tacTargetsOk(t, c, o.tx, o.ty)) { log(t.name + '的計略「' + c.name + '」找不到目標。'); return; }
      await castTac(t, c, o.tx, o.ty);
    } else if (o.act === 'duel') {
      var tg = S.troops.filter(function (u) { return u.id === o.tid; })[0];
      if (tg && tg.soldiers > 0 && dist(t, tg) <= 1) await doDuel(t, tg, 30); else log(t.name + '隊的單挑對象不在身旁。');
    }
  }
  async function resolveRound(core, render) {
    if (busy || S.over) return; busy = true; S.phase = 'resolve';
    S.troops.forEach(function (t) { if (t.team !== S.playerTeam || S.auto) S.orders[t.id] = aiPlan(t); });
    var order = S.troops.filter(function (t) { return t.soldiers > 0 && t.morale > 0; }).sort(function (a, b) { return b.spd - a.spd; });
    log('── 第 ' + S.round + ' 回合 ──');
    order.forEach(function (t) { fixMove(t, S.orders[t.id] || {}); });
    draw(); await sleep(500);
    for (var i = 0; i < order.length; i++) { await act(order[i], S.orders[order[i].id] || {}); draw(); await sleep(S.auto ? 900 : 260); if (check()) break; }
    if (!S.over) {
      var towers = Object.keys(S.structs).filter(function (k) { return S.structs[k].type === 'T' && S.structs[k].hp > 0; });
      towers.forEach(function (k) {
        var p = k.split(','), pos = { x: +p[0], y: +p[1] }, tw = S.structs[k], tgt = S.troops.filter(function (u) { return u.soldiers > 0 && u.morale > 0 && roleOf(u) === 'atk' && dist(pos, u) <= tw.range; }).sort(function (a, b) { return dist(pos, a) - dist(pos, b); })[0];
        if (tgt) { var red = tgt.st.towT > 0 ? tgt.st.towerRed : 0, n = Math.round(tw.atk * 1.3 * (1 - red / 100) * (1 - Math.min(0.5, tgt.def / 400)) * rf(0.9, 1.1)); hurt(tgt, n); log('箭櫓射擊' + tgt.name + '隊，損兵 ' + n + '。'); }
      });
      S.troops.forEach(function (t) {
        if (t.soldiers <= 0 || t.morale <= 0) return;
        if (t.st.burn > 0) { var b = Math.round(t.soldiers * 0.05); hurt(t, b); t.st.burn--; log(t.name + '隊灼傷，損兵 ' + b + '。'); }
        if (t.st.confuse > 0) t.st.confuse--; ['atkT', 'defT', 'movT', 'arrT', 'towT'].forEach(function (k) { if (t.st[k] > 0) t.st[k]--; });
        if (t.st.atkT <= 0) t.st.atkMul = 1; if (t.st.defT <= 0) t.st.defMul = 1;
        Object.keys(t.cd).forEach(function (k) { if (t.cd[k] > 0) t.cd[k]--; }); t.spirit = Math.min(t.maxSpirit, t.spirit + 3); t.morale = Math.min(100, t.morale + 2);
      });
      check(true);
    }
    if (!S.over) { S.round++; S.orders = {}; UI.sel = null; UI.mode = 'idle'; } S.phase = S.over ? 'over' : 'plan'; busy = false; draw();
  }
  function check(endRound) {
    if (S.over) return true;
    var A = S.troops.filter(function (t) { return roleOf(t) === 'atk' && t.soldiers > 0 && t.morale > 0; }), D = S.troops.filter(function (t) { return roleOf(t) === 'def' && t.soldiers > 0 && t.morale > 0; });
    var onK = A.some(function (t) { return terrainAt(t.x, t.y) === 'K'; });
    var atkWin = onK && endRound || !D.length, defWin = !A.length || (endRound && S.round >= S.maxRounds);
    if (atkWin) S.over = S.role === 'atk' ? 'win' : 'lose'; else if (defWin) S.over = S.role === 'def' ? 'win' : 'lose';
    if (S.over) log(S.over === 'win' ? '我軍獲勝！' : '我軍敗北…');
    return !!S.over;
  }

  /* ---------- 畫面 ---------- */
  function css() {
    if ($('sg-css')) return; var s = document.createElement('style'); s.id = 'sg-css';
    s.textContent = '.sgwrap{overflow-x:auto;padding-bottom:6px}.sgboard{position:relative;margin:0 auto;border:2px solid #555;border-radius:4px;user-select:none}.sgc{position:absolute;width:48px;height:48px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12);font-size:11px;color:#fff;text-align:center;line-height:48px}' +
      '.sgc.mv{outline:2px solid rgba(40,110,230,.9);outline-offset:-2px;background-image:linear-gradient(rgba(60,120,230,.35),rgba(60,120,230,.35))}.sgc.at{background-image:linear-gradient(rgba(230,50,50,.5),rgba(230,50,50,.5));cursor:pointer}.sgc.pl{background-image:linear-gradient(rgba(255,230,0,.45),rgba(255,230,0,.45))}' +
      '.sgc i{position:absolute;left:3px;right:3px;bottom:2px;height:4px;background:#0007;border-radius:2px}.sgc i b{display:block;height:100%;background:#f39c12}.sgt{position:absolute;width:48px;height:48px;pointer-events:none;transition:left .35s,top .35s;text-align:center}' +
      '.sgt img,.sgt .g0{width:36px;height:42px;object-fit:cover;object-position:top;border-radius:6px;border:2px solid #fff;margin-top:3px;background:#e8dcc4;display:inline-block}.sgt.p img,.sgt.p .g0{border-color:#2e86c1}.sgt.e img,.sgt.e .g0{border-color:#c0392b}.sgt.sel img{box-shadow:0 0 0 3px #f1c40f}' +
      '.sgty{position:absolute;left:-2px;bottom:-2px;width:30px;height:26px;overflow:visible;pointer-events:none}.sgty img{width:30px!important;height:26px!important;border:0!important;background:none!important;border-radius:0!important;filter:drop-shadow(0 0 1px #fff)}' +
      '.sgt em{position:absolute;right:0;bottom:0;font-size:10px;font-style:normal;background:#000b;color:#fff;border-radius:6px;padding:0 3px}.sgt u{position:absolute;left:0;top:0;font-size:10px;text-decoration:none;background:#2e86c1;color:#fff;border-radius:6px;padding:0 3px}.sgt.e u{background:#c0392b}' +
      '.sgside{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0}.sgbox{flex:1 1 260px;background:#faf6ec;border-radius:8px;padding:6px 8px;font-size:13px}.sglog{font-size:12px;height:130px;overflow:auto;background:#faf6ec;border-radius:6px;padding:4px 6px;color:#333}' +
      '.sgtac{display:inline-block;margin:2px;padding:3px 6px;border:1px solid #aaa;border-radius:6px;background:#fffdf6;font-size:12px;cursor:pointer}.sgtac[disabled]{opacity:.4}.sgtac.sel{outline:2px solid #f1c40f}.sgtac small{display:block;color:#666}';
    document.head.appendChild(s);
  }
  function cellHtml(x, y, hl) {
    var c = S.cells[y][x], sc = structAt(x, y), col = TCOLOR[c] || '#b6cf8a', lab = '';
    if (sc && sc.hp > 0) lab = { G: '門', W: '牆', T: '櫓' }[sc.type]; else if (c === 'K') lab = '丸'; else if (c === 'M') lab = '≈';
    return '<div class="sgc ' + (hl || '') + '" data-x="' + x + '" data-y="' + y + '" style="left:' + x * CELL + 'px;top:' + y * CELL + 'px;background-color:' + col + '">' + lab + (sc && sc.hp > 0 ? '<i><b style="width:' + Math.round(sc.hp / sc.max * 100) + '%"></b></i>' : '') + '</div>';
  }
  function plannedPos(t) { var o = S.orders[t.id]; return o && o.mx != null ? { x: o.mx, y: o.my } : { x: t.x, y: t.y }; }
  function orderText(t) {
    var o = S.orders[t.id]; if (!o) return '待命'; var h = [];
    if (o.mx != null && (o.mx !== t.x || o.my !== t.y)) h.push('移動(' + o.mx + ',' + o.my + ')');
    if (o.act === 'atk') { if (o.tid) { var d = S.troops.filter(function (u) { return u.id === o.tid; })[0]; h.push('攻擊' + (d ? d.name : '')); } else h.push('攻(' + o.tx + ',' + o.ty + ')'); }
    else if (o.act === 'tac') { var c = DATA.tacs.filter(function (x) { return x.id === o.tac; })[0]; h.push('計略「' + (c ? c.name : '') + '」'); } else if (o.act === 'duel') h.push('單挑');
    return h.join('、') || '待命';
  }
  function boardHtml() {
    var hl = {}, sel = UI.sel, x, y, h = '';
    if (sel && S.phase === 'plan' && !S.over) {
      var pp = plannedPos(sel), from = pp;
      if (UI.mode === 'move') reach(sel, sel).forEach(function (c) { if (c.x !== sel.x || c.y !== sel.y) hl[key(c.x, c.y)] = 'mv'; });
      else if (UI.mode === 'atk') { foes(sel).forEach(function (u) { if (dist(from, u) <= sel.range) hl[key(u.x, u.y)] = 'at'; }); if (roleOf(sel) === 'atk') Object.keys(S.structs).forEach(function (k) { var sc = S.structs[k]; if (sc.hp <= 0) return; var p = k.split(','); if (dist(from, { x: +p[0], y: +p[1] }) <= sel.range) hl[k] = 'at'; }); }
      else if (UI.mode === 'tac' && UI.tac) { for (x = 0; x < GW; x++) for (y = 0; y < GH; y++) if ((UI.tac.range === 0 ? (x === from.x && y === from.y) : dist(from, { x: x, y: y }) <= UI.tac.range) && tacOkAt(sel, UI.tac, x, y)) hl[key(x, y)] = 'at'; }
      else if (UI.mode === 'duel') { foes(sel).forEach(function (u) { if (dist(from, u) <= 1) hl[key(u.x, u.y)] = 'at'; }); }
    }
    if (sel) { var pq = plannedPos(sel); hl[key(pq.x, pq.y)] = (hl[key(pq.x, pq.y)] || '') + ' pl'; }
    for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) h += cellHtml(x, y, hl[key(x, y)]);
    S.troops.forEach(function (t) {
      if (t.soldiers <= 0 || t.morale <= 0) return;
      h += '<div class="sgt ' + t.team + (sel === t ? ' sel' : '') + '" data-id="' + esc(t.id) + '" style="left:' + t.x * CELL + 'px;top:' + t.y * CELL + 'px">' + (t.img ? '<img src="' + esc(t.img) + '" alt="">' : '<span class="g0">' + esc(t.name.slice(0, 1)) + '</span>') + (TROOP_IMG[t.type] ? '<i class="sgty" title="' + esc(t.type) + '">' + V7Troop.html(TROOP_IMG[t.type], t.team === 'p' ? 'p' : 'e', 30) + '</i>' : '') + '<em>' + t.soldiers + '</em><u>' + (t.lead ? '★' : '') + esc(t.name.slice(0, 2)) + '</u></div>';
    });
    return h;
  }
  function tacOkAt(t, c, x, y) {
    var old = { x: t.x, y: t.y }, p = plannedPos(t); t.x = p.x; t.y = p.y; var ok = tacTargetsOk(t, c, x, y); t.x = old.x; t.y = old.y; return ok;
  }
  function draw(core, render) {
    if (core) { CORE = core; RENDER = render; } else core = CORE;
    var box = $('siege-panel'); if (!box || !core) return; css();
    if (!S) { menu(box, core); return; }
    var sel = UI.sel, h = '';
    h += '<div class="sgside"><div class="sgbox"><b>' + esc(S.map.name) + '</b>（' + esc(S.map.castleType) + '・難度 ' + S.diff + '）第 ' + S.round + '／' + S.maxRounds + ' 回合・我軍' + (S.map.field ? (S.role === 'atk' ? '主攻' : '迎擊') : (S.role === 'atk' ? '攻城' : '守城')) + '<br><small>' + (S.map.field ? (S.role === 'atk' ? '殲滅敵軍全部部隊即勝；撐過 ' + S.maxRounds + ' 回合未能殲滅則敗。' : '撐過 ' + S.maxRounds + ' 回合，或擊潰敵軍全部部隊。') : S.role === 'atk' ? '破門或破牆後佔領本丸（金色格）；全滅守軍也算勝。' : '守滿 ' + S.maxRounds + ' 回合，或擊退全部攻城部隊。') + '</small></div></div>';
    h += '<div class="sgwrap"><div class="sgboard" id="sg-board" style="width:' + GW * CELL + 'px;height:' + GH * CELL + 'px">' + boardHtml() + '</div></div>';
    h += '<div class="sgside"><div class="sgbox" id="sg-info">' + infoHtml() + '</div><div class="sgbox"><b>本回合指令</b><br>' + S.troops.filter(function (t) { return t.team === 'p' && t.soldiers > 0 && t.morale > 0; }).map(function (t) { return '<div>' + esc(t.name) + '隊（兵' + t.soldiers + '・氣' + t.morale + '）：' + esc(orderText(t)) + '</div>'; }).join('') +
      (S.over ? '<button id="sg-end" class="btn-primary">結算（10 日）</button>' : '<button id="sg-go" class="btn-primary"' + (busy || S.phase !== 'plan' ? ' disabled' : '') + '>全部下令完畢・開始結算</button> <button id="sg-auto" ' + (busy ? 'disabled' : '') + '>全軍自動指揮本回合</button>' + ' <button id="sg-all" ' + (busy ? 'disabled' : '') + '>委任部將打到底</button>') + '</div></div>';
    h += '<div class="sgbox"><b>特技卡</b>（每場限用一次、每回合最多一張）<br>' + (S.cards || []).map(function (cd, i) { var c = cardOf(cd.id); return '<button data-card="' + i + '"' + (cd.used || S.cardRound === S.round || S.over || busy || S.phase !== 'plan' ? ' disabled' : '') + ' title="' + esc(c.d) + '" style="margin:2px;' + (cd.used ? 'opacity:.4' : '') + '">🃏 ' + esc(c.n) + (cd.used ? '（已用）' : '') + '<br><small>' + esc(c.d) + '</small></button>'; }).join('') + '</div>';
    h += '<div class="sglog" id="sg-log">' + S.log.slice(-9).map(esc).join('<br>') + '</div>';
    box.innerHTML = h;
    var bd = $('sg-board'); bd.onclick = function (e) { onBoard(e); };
    box.querySelectorAll('button[data-card]').forEach(function (b) { b.onclick = function () { playCard(+b.dataset.card); }; });
    var go = $('sg-go'); if (go) go.onclick = function () { resolveRound(core, RENDER); };
    var au = $('sg-auto'); if (au) au.onclick = function () { S.auto = true; resolveRound(core, RENDER).then(function () { S.auto = false; }); };
    var al = $('sg-all'); if (al) al.onclick = async function () { var me = S; S.auto = true; var stop = document.createElement('button'); stop.textContent = '收回指揮'; stop.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:9999;font-size:18px;padding:10px 16px'; stop.onclick = function () { me.auto = false; stop.remove(); }; document.body.appendChild(stop); while (S === me && !S.over && S.auto) await resolveRound(core, RENDER); stop.remove(); if (S === me) { S.auto = false; draw(); } };
    var en = $('sg-end'); if (en) en.onclick = function () { finish(core); };
    var inf = $('sg-info'); if (inf) inf.onclick = function (e) { onInfo(e); };
    var lg = $('sg-log'); if (lg) lg.scrollTop = lg.scrollHeight;
  }
  function infoHtml() {
    var t = UI.sel;
    if (!t || S.over) return '點選我方部隊（藍框）下指令：先點「移動」再點藍格，之後選攻擊／計略／單挑。未下令的部隊本回合待命。';
    var h = '<b>' + esc(t.name) + '隊</b>　' + esc(t.type) + (t.sw ? '＋' + esc(t.sw.name) : '') + '　兵 ' + t.soldiers + '/' + t.max + '　士氣 ' + t.morale + '　計略點 ' + t.spirit + '/' + t.maxSpirit + '　移動 ' + effMov(t) + '　射程 ' + t.range + '<br>';
    h += '<button data-a="move"' + (S.phase !== 'plan' ? ' disabled' : '') + '>移動</button> <button data-a="atk">攻擊／攻城</button> <button data-a="duel">單挑</button> <button data-a="wait">待命（取消指令）</button><div>';
    tacList(t).forEach(function (c) { var ok = tacReady(t, c); h += '<button class="sgtac' + (UI.tac && UI.tac.id === c.id ? ' sel' : '') + '" data-tac="' + c.id + '"' + (ok ? '' : ' disabled') + '>' + esc(c.name) + '<small>點' + c.costSpirit + '・射程' + c.range + '・成功 ' + c.baseSuccess + '%' + (t.cd[c.id] > 0 ? '・冷卻' + t.cd[c.id] : '') + '</small></button>'; });
    return h + '</div>' + (UI.tac ? '<small>' + esc(UI.tac.desc) + '　（點紅格選目標）</small>' : '');
  }
  function onInfo(e) {
    var b = e.target.closest('button'); if (!b || b.disabled || busy || !UI.sel) return; var t = UI.sel;
    if (b.dataset.a === 'move') UI.mode = 'move'; else if (b.dataset.a === 'atk') UI.mode = 'atk'; else if (b.dataset.a === 'duel') UI.mode = 'duel';
    else if (b.dataset.a === 'wait') { delete S.orders[t.id]; UI.mode = 'idle'; }
    else if (b.dataset.tac) { UI.tac = DATA.tacs.filter(function (c) { return c.id === b.dataset.tac; })[0]; UI.mode = 'tac'; }
    draw();
  }
  function onBoard(e) {
    if (busy || S.over || S.phase !== 'plan') return;
    var tk = e.target.closest('.sgt'), cell = e.target.closest('.sgc');
    var x, y; if (cell) { x = +cell.dataset.x; y = +cell.dataset.y; }
    if (!cell) { var r = $('sg-board').getBoundingClientRect(); x = Math.floor((e.clientX - r.left) / CELL); y = Math.floor((e.clientY - r.top) / CELL); }
    var tAt = troopAt(x, y), sel = UI.sel;
    if (tAt && tAt.team === 'p' && !(UI.mode === 'tac' || UI.mode === 'atk') ) { UI.sel = tAt; UI.mode = 'idle'; UI.tac = null; draw(); return; }
    if (!sel) return;
    var o = S.orders[sel.id] = S.orders[sel.id] || { act: 'wait' };
    if (UI.mode === 'move') { if (reach(sel, sel).some(function (c) { return c.x === x && c.y === y; })) { o.mx = x; o.my = y; UI.mode = 'idle'; } }
    else if (UI.mode === 'atk') {
      var from = plannedPos(sel);
      if (tAt && tAt.team !== sel.team && dist(from, tAt) <= sel.range) { o.act = 'atk'; o.tid = tAt.id; delete o.tx; UI.mode = 'idle'; }
      else { var sc = structAt(x, y); if (sc && sc.hp > 0 && roleOf(sel) === 'atk' && dist(from, { x: x, y: y }) <= sel.range) { o.act = 'atk'; o.tx = x; o.ty = y; delete o.tid; UI.mode = 'idle'; } }
    } else if (UI.mode === 'tac' && UI.tac) {
      var p = plannedPos(sel); if ((UI.tac.range === 0 ? (x === p.x && y === p.y) : dist(p, { x: x, y: y }) <= UI.tac.range) && tacOkAt(sel, UI.tac, x, y)) { o.act = 'tac'; o.tac = UI.tac.id; o.tx = x; o.ty = y; UI.mode = 'idle'; UI.tac = null; }
    } else if (UI.mode === 'duel') { var p2 = plannedPos(sel); if (tAt && tAt.team !== sel.team && dist(p2, tAt) <= 1) { o.act = 'duel'; o.tid = tAt.id; UI.mode = 'idle'; } }
    draw();
  }

  /* ---------- 選單 ---------- */
  var MENU = { mapId: null, role: 'atk', setup: null };
  function sameWorld(c) { var k = window.V7Map && window.V7Map.kuni && window.V7Map.kuni(), cn = !!(k && k.land === 'cn'); return !(window.V7Hero && V7Hero.cid() === c.id) && (cn ? c.world === '三國' : c.world !== '三國'); }
  function setupDefault(core) {
    var st = core.state, n = maxTeams(core), ids = Object.keys(st.affinity || {}).filter(function (k) { return core.getCharacterById(k); }).sort(function (a, b) { return st.affinity[b] - st.affinity[a]; });
    var all = (core.data.characters || []).filter(sameWorld).sort(function (a, b) { return (b['統御'] + b['武力']) - (a['統御'] + a['武力']); });
    for (var i = 0; ids.length < n && i < all.length; i++) if (ids.indexOf(all[i].id) < 0) ids.push(all[i].id);
    var list = [{ cid: 'player', type: heroTroop(core).type, sw: role0('atk') ? 'sw_01_ram' : '' }];
    ids.slice(0, n - 1).forEach(function (id, i) { list.push({ cid: id, type: typeFromChar(core.getCharacterById(id)), sw: i === 0 ? 'sw_04_trebuchet' : '' }); });
    return list;
  }
  function role0() { return true; }
  function menu(box, core) {
    if (!DATA) { box.innerHTML = '<p class="gnote">載入攻城資料中…</p>'; loadData().then(function () { draw(core, RENDER); }); return; }
    var st = core.state, rk = rankLv(core), nt = maxTeams(core), locked = !st || st.pendingEventId || st.ending;
    if (rk < 4) { box.innerHTML = '<p class="gnote">合戰演習需要身分達「侍大將」以上才能領軍（目前：' + esc((V7Hyojo.car(st) || {}).rankName || '浪人') + '）。到城裡仕官，立功晉升後開放。妖魔城不能用軍隊，請從寺社的「妖魔城」帶人進去。</p>'; return; }
    if (!MENU.mapId) MENU.mapId = DATA.maps[0].id; if (!MENU.setup || MENU.setup.length !== nt) MENU.setup = setupDefault(core, nt);
    var mission = missionOf(core);
    var h = '<p class="gnote"><b>合戰演習</b>：不佔領土地的練習場。真正的出兵請在大地圖點相鄰敵國「出兵攻打」。</p><p class="gnote">身分可領 <b>' + nt + '</b> 部隊（侍大將 3、部將 4、家老／城主 5）。每回合全部隊下指令後同時結算，攻城／守城最多 30 回合；計略看智力差與運氣；兩隊相鄰可單挑。</p>';
    if (mission) h += '<p><b>本月軍議任務：</b>' + (mission.role === 'atk' ? '攻打' : '防守') + '「' + esc(mapName(mission.mapId)) + '」（完成獎勵 ×1.5）　<button id="sg-m" class="btn-primary"' + (locked ? ' disabled' : '') + '>接下任務</button></p>';
    h += '<p>戰場：<select id="sg-map">' + DATA.maps.map(function (m) { return '<option value="' + m.id + '"' + (m.id === MENU.mapId ? ' selected' : '') + '>' + esc(m.name + '（' + m.castleType + '・難度' + m.difficulty + '）') + '</option>'; }).join('') + '</select>　立場：<select id="sg-role"><option value="atk"' + (MENU.role === 'atk' ? ' selected' : '') + '>攻城</option><option value="def"' + (MENU.role === 'def' ? ' selected' : '') + '>守城</option></select></p>';
    h += '<div>' + MENU.setup.map(function (s, i) {
      var nm = s.cid === 'player' ? (window.V7Hero ? V7Hero.name() : '主角') : core.getCharacterById(s.cid).name;
      return '<div>部隊' + (i + 1) + '：<b>' + esc(nm) + '</b>　兵種 <select data-i="' + i + '" data-f="type">' + Object.keys(TTYPE).map(function (k) { return '<option' + (k === s.type ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>' +
        (MENU.role === 'atk' ? '　攻城兵器 <select data-i="' + i + '" data-f="sw"><option value="">（無）</option>' + DATA.sws.map(function (w) { return '<option value="' + w.id + '"' + (w.id === s.sw ? ' selected' : '') + '>' + esc(w.name + '・' + w.role) + '</option>'; }).join('') + '</select>' : '') + '</div>';
    }).join('') + '</div>';
    h += '<p><button id="sg-start" class="btn-primary"' + (locked ? ' disabled' : '') + '>開始演習</button></p><p id="sg-result" class="gnote">' + esc(MENU.msg || '') + '</p>';
    box.innerHTML = h;
    $('sg-map').onchange = function () { MENU.mapId = this.value; }; $('sg-role').onchange = function () { MENU.role = this.value; draw(); };
    box.querySelectorAll('select[data-i]').forEach(function (sl) { sl.onchange = function () { MENU.setup[+sl.dataset.i][sl.dataset.f] = sl.value; }; });
    $('sg-start').onclick = function () { launch(core, MENU.mapId, MENU.role, false); };
    var m = $('sg-m'); if (m) m.onclick = function () { MENU.mapId = mission.mapId; MENU.role = mission.role; launch(core, mission.mapId, mission.role, true); };
  }
  function mapName(id) { var m = DATA.maps.filter(function (x) { return x.id === id; })[0]; return m ? m.name : id; }
  function missionOf(core) {
    var st = core.state; if (!st) return null; var k = (st.year || 0) * 12 + (st.month || 0); if (k % 3 !== 0) return null;
    var h = 0, s = String(k); for (var i = 0; i < s.length; i++) h += s.charCodeAt(i) * (i + 3);
    return { mapId: DATA.maps[h % DATA.maps.length].id, role: h % 2 ? 'def' : 'atk', k: k };
  }
  function launch(core, mapId, role, mission) {
    var setup = MENU.setup.map(function (s) { return { cid: s.cid, type: s.type, sw: role === 'atk' ? s.sw : '' }; });
    S = newBattle(core, mapId, role, setup, mission); UI = { sel: null, mode: 'idle', pick: null, tac: null }; busy = false; draw(core, RENDER);
  }

  /* ---------- 結算 ---------- */
  function finish(core) {
    var won = S.over === 'win', m = S.map, d = m.difficulty || 1, mult = S.mission ? 1.5 : 1, msg;
    core.runSystem(function (s) {
      if (won) {
        var g = S.mission ? 60 * d : 0, f = S.mission ? 1 + d : 0, mr = Math.round((S.mission ? 20 : 8) * d); // v7.42：這裡只剩演習，真正的合戰在 v7_campaign.js
        s.gold += g; s.stats.名望 = Math.min(100, s.stats.名望 + f); if (s.abil) { s.abil.統御 = Math.min(100, s.abil.統御 + 1); s.abil.智力 = Math.min(100, s.abil.智力 + 1); }
        if (s.career) s.career.merit = (s.career.merit || 0) + mr;
        msg = (m.field ? (S.role === 'atk' ? '野戰大勝：' : '野戰擊退來犯：') : (S.role === 'atk' ? '攻下' : '守住')) + m.name + '！貫高 +' + g + '、名望 +' + f + '、功勳 +' + mr + '、統御 +1。' + (S.mission ? '（軍議任務加成）' : '');
      } else { var l = Math.min(s.gold, 80); s.gold -= l; s.stats.名望 = Math.max(0, s.stats.名望 - 3); msg = (m.field ? '野戰敗北' : S.role === 'atk' ? '攻城失敗' : '守城失敗') + '，損失 ' + l + ' 貫、名望 -3。'; }
      return { ok: true, message: msg };
    }, 1);
    try { window.dispatchEvent(new CustomEvent('v7siege', { detail: { mapId: m.id, kuni: S.kuni, from: S.from, role: S.role, won: won, core: core } })); } catch (e) { }
    MENU.msg = msg; MENU.kuni = null; S = null; if (RENDER) RENDER();
  }

  window.V7Siege = {
    draw: draw, get busy() { return !!S; }, preset: function (mapId, role, kuni, foe) { MENU.foe = foe == null ? null : foe; MENU.mapId = mapId; MENU.role = role; MENU.kuni = kuni == null ? null : kuni; if (!S && CORE) draw(CORE, RENDER); },
    _dbg: { get S() { return S; }, load: loadData, maxTeams: maxTeams,
      run: function (mapId, role) { return loadData().then(function () { MENU.setup = setupDefault(CORE); launch(CORE, mapId, role, false); S.fast = true; return null; }); },
      step: function () { S.auto = true; return resolveRound(CORE, RENDER).then(function () { S && (S.auto = false); }); },
      finish: function () { finish(CORE); } }
  };
})();
