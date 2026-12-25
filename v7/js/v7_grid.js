/* v7.5 迷你格子戰（CMD-217 階段 5）：3 對 3、一種地形（草原）、普攻＋招牌技 1 招。
 * 依賴：v7_core.js、v7_abilities.js（六維能力）、v7_attack.js（招牌技特寫，可缺）。
 * 動畫：站立呼吸（CSS）、走動（位移＋上下晃）、普攻前衝、受擊閃紅、招牌技特寫（V7Attack）。
 * 我方：主角＋好感最高的 2 位名將（用 characters.json 六維）；敵方：3 名山賊。
 * 勝利：貫高＋名望＋武力／統御成長，推進 1 個月；敗北：損失貫高。
 */
(function () {
  'use strict';
  var COLS = 7, ROWS = 5, CELL = 64;
  var ROCKS = ['3,1', '3,3', '2,2'];
  var B = null, busy = false, fx = null, fxReady = null, artMap = null;
  var HERO = '../assets/art2/hero/m_samurai_sengoku.webp';

  function $(id) { return document.getElementById(id); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function key(x, y) { return x + ',' + y; }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function loadExtras() {
    if (fxReady) return fxReady;
    fxReady = (async function () {
      try { var r = await fetch('./data/art_map.json'); var j = await r.json(); artMap = j.map || j.characters || j; } catch (e) { artMap = {}; }
      try { if (window.V7Attack) { fx = new window.V7Attack(); await fx.loadManifest('./data/attack_manifest.json'); } } catch (e) { fx = null; }
    })();
    return fxReady;
  }

  function occupied(x, y, ex) {
    if (ROCKS.indexOf(key(x, y)) >= 0) return true;
    return B.units.some(function (u) { return u.hp > 0 && u !== ex && u.x === x && u.y === y; });
  }
  function reach(u) {
    var seen = {}, q = [{ x: u.x, y: u.y, d: 0 }], out = [];
    seen[key(u.x, u.y)] = 1;
    while (q.length) {
      var c = q.shift(); out.push(c);
      if (c.d >= u.mov) continue;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = c.x + d[0], ny = c.y + d[1];
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || seen[key(nx, ny)] || occupied(nx, ny, u)) return;
        seen[key(nx, ny)] = 1; q.push({ x: nx, y: ny, d: c.d + 1 });
      });
    }
    return out;
  }
  function foes(u) { return B.units.filter(function (v) { return v.hp > 0 && v.side !== u.side; }); }
  function inRange(u, range) { return foes(u).filter(function (v) { return dist(u, v) <= range; }); }

  function mkAlly(core, c, st) {
    var skill = c['招牌技'] || {};
    return { id: c.id, name: c.name, side: 'a', hp: Math.round(70 + c['統御'] * 0.5), atk: Math.round(12 + c['武力'] * 0.35), mov: 3,
      skill: skill.name || '必殺', cd: 0, img: artMap[c.id] ? '../' + artMap[c.id] : null };
  }
  var CASTLES = {
    fox_castle: { name: '狐火城', need: null, boss: '狐火城主', bimg: '../assets/art/boss_fox.jpg', gimg: '../assets/art/unit_fox.jpg', hp: 110, atk: 20, ghp: 85, gatk: 16, gold: 300, fame: 6, drop: 'R' },
    oni_fort: { name: '鬼哭砦', need: 'fox_castle', boss: '鬼哭砦主', bimg: '../assets/art/boss_oni.jpg', gimg: '../assets/art/unit_oni.jpg', hp: 150, atk: 25, ghp: 100, gatk: 20, gold: 500, fame: 8, drop: 'SR' },
    eclipse_keep: { name: '蝕月天守', need: 'oni_fort', boss: '蝕月大妖', bimg: '../assets/art2/p/boss_eclipse.webp', gimg: '../assets/art/unit_wraith.jpg', hp: 200, atk: 31, ghp: 120, gatk: 24, gold: 900, fame: 12, drop: 'UR' }
  };
  function build(core, scen) {
    var st = core.state, ab = st.abil || {};
    var units = [], i;
    var eqb = { atk: 0, def: 0, hp: 0, human: 0, yokai: 0 };
    try { if (window.V7Equipment) { var cb = new window.V7Equipment(core.data.items).calculateBonuses(st); eqb = { atk: Math.round(cb.baseValue * 0.25), def: Math.round(cb.baseValue * 0.08), hp: Math.round(cb.baseValue * 0.5), human: cb.humanBonusPct, yokai: cb.demonBonusPct }; } } catch (e) { }
    var sp = st.sp && st.sp.武藝 ? '無影一閃' : '重斬';
    units.push({ id: 'player', name: (window.V7Hero ? V7Hero.name() : '主角'), side: 'a', hp: Math.round(70 + (ab.統御 || 40) * 0.5) + eqb.hp, atk: Math.round(12 + (ab.武力 || 40) * 0.35) + eqb.atk, def: eqb.def, pH: eqb.human, pY: eqb.yokai, mov: 3, skill: sp, cd: 0, img: (window.V7Hero ? V7Hero.img() : HERO) });
    var ids = Object.keys(st.affinity).filter(function (k) { return core.getCharacterById(k) && (!window.V7World || window.V7World.same(k)); })
      .sort(function (a, b) { return st.affinity[b] - st.affinity[a]; }).slice(0, 2);
    ids.forEach(function (id) { units.push(mkAlly(core, core.getCharacterById(id), st)); });
    for (i = 0; i < units.length; i++) { units[i].x = 0; units[i].y = [1, 2, 3][i]; units[i].maxhp = units[i].hp; }
    var C = scen && CASTLES[scen];
    if (C) {
      units.push({ id: 'e1', name: C.boss, side: 'e', kind: 'yokai', hp: C.hp, atk: C.atk, mov: 3, skill: null, cd: 0, x: 6, y: 2, img: C.bimg });
      units.push({ id: 'e0', name: '妖兵1', side: 'e', kind: 'yokai', hp: C.ghp, atk: C.gatk, mov: 3, skill: null, cd: 0, x: 6, y: 1, img: C.gimg });
      units.push({ id: 'e2', name: '妖兵2', side: 'e', kind: 'yokai', hp: C.ghp, atk: C.gatk, mov: 3, skill: null, cd: 0, x: 6, y: 3, img: C.gimg });
    } else {
      var bandits = ['bandit_jp', 'bandit_sg', 'bandit_jp'];
      for (i = 0; i < 3; i++) units.push({ id: 'e' + i, name: '山賊' + (i + 1), side: 'e', kind: 'human', hp: 90, atk: 17, mov: 3, skill: null, cd: 0, x: 6, y: [1, 2, 3][i], img: '../assets/art2/p/' + bandits[i] + '.webp' });
    }
    units.forEach(function (u) { u.maxhp = u.hp; u.acted = false; u.moved = false; u.def = u.def || 0; u.pH = u.pH || 0; u.pY = u.pY || 0; });
    return { units: units, sel: null, mode: 'idle', log: [], turn: 1, over: null, phase: 'player', scen: scen || null };
  }

  function tokenHtml(u) {
    var pct = Math.max(0, Math.round(u.hp / u.maxhp * 100));
    return '<div class="gtok ' + u.side + (u.hp <= 0 ? ' dead' : '') + (B.sel === u ? ' sel' : '') + (u.acted && u.side === 'a' ? ' done' : '') + '" data-id="' + u.id + '" style="left:' + (u.x * CELL) + 'px;top:' + (u.y * CELL) + 'px">' +
      (u.img ? '<img class="gimg" src="' + esc(u.img) + '" alt="">' : '<span class="gimg g0">' + esc(u.name.slice(0, 1)) + '</span>') +
      '<div class="ghp"><i style="width:' + pct + '%"></i></div><span class="gnm">' + esc(u.name) + '</span></div>';
  }
  function cellsHtml() {
    var h = '', x, y, hl = {}, sel = B.sel;
    if (sel && B.phase === 'player') {
      if (B.mode === 'move') reach(sel).forEach(function (c) { hl[key(c.x, c.y)] = 'mv'; });
      if (B.mode === 'atk' || B.mode === 'skill') inRange(sel, B.mode === 'skill' ? 2 : 1).forEach(function (v) { hl[key(v.x, v.y)] = 'at'; });
    }
    for (y = 0; y < ROWS; y++) for (x = 0; x < COLS; x++) {
      var k = key(x, y);
      h += '<div class="gcell ' + (ROCKS.indexOf(k) >= 0 ? 'rock' : '') + ' ' + (hl[k] || '') + '" data-x="' + x + '" data-y="' + y + '" style="left:' + (x * CELL) + 'px;top:' + (y * CELL) + 'px"></div>';
    }
    return h;
  }
  function bar() {
    var s = B.sel;
    if (B.over) return '<b>' + (B.over === 'win' ? '勝利！' : '敗北…') + '</b>';
    if (B.phase !== 'player') return '敵方行動中…';
    if (!s) return '選一名我方角色（藍框）。全員行動完會自動換敵方。';
    var h = '<b>' + esc(s.name) + '</b>　HP ' + s.hp + '/' + s.maxhp + '　攻 ' + s.atk + '　';
    h += '<button data-g="move"' + (s.moved || s.acted ? ' disabled' : '') + '>移動</button>';
    h += '<button data-g="atk"' + (s.acted ? ' disabled' : '') + '>普攻</button>';
    h += '<button data-g="skill"' + (s.acted || s.cd > 0 || !s.skill ? ' disabled' : '') + '>' + esc(s.skill || '無') + (s.cd > 0 ? '（' + s.cd + '）' : '') + '</button>';
    h += '<button data-g="wait">待機</button>';
    return h;
  }
  function draw(core, render) {
    var box = $('grid-panel'); if (!box) return;
    var st = core.state;
    if (!B) {
      var locked = !st || st.pendingEventId || st.ending;
      var cl = {}; ((st && st.flags && st.flags.clearedCastles) || []).forEach(function (k) { cl[k] = true; });
      var h0 = '<p class="gnote">3 對 3 迷你格子戰：主角＋好感最高的 2 位名將。招牌技用該名將自己的招牌技名（主角領悟武藝特殊技後換成「無影一閃」）。裝備請在「更多系統→裝備」穿戴。勝利有獎勵，花 1 個月。妖魔城軍隊打不了，只能這支 3 人組進城。</p><button id="g-start" class="btn-primary"' + (locked ? ' disabled' : '') + '>討伐山賊（對人）</button> ';
      Object.keys(CASTLES).forEach(function (k) {
        var C = CASTLES[k], ok = !C.need || cl[C.need];
        h0 += '<button class="btn-primary" data-castle="' + k + '"' + (locked || !ok ? ' disabled' : '') + '>' + (cl[k] ? '✓ ' : '') + C.name + (ok ? '' : '（需先攻下' + CASTLES[C.need].name + '）') + '</button> ';
      });
      box.innerHTML = h0 + '<p id="g-result" class="gnote"></p>';
      var b = $('g-start'); if (b) b.onclick = function () { start(core, render); };
      box.querySelectorAll('button[data-castle]').forEach(function (cb) { cb.onclick = function () { start(core, render, cb.getAttribute('data-castle')); }; });
      return;
    }
    box.innerHTML = '<div class="gwrap"><div class="gboard" id="g-board" style="width:' + COLS * CELL + 'px;height:' + ROWS * CELL + 'px">' + cellsHtml() + B.units.map(tokenHtml).join('') + '<div class="gstage" id="g-stage"></div></div></div>' +
      '<div class="gbar" id="g-bar">' + bar() + '</div><div class="glog" id="g-log">' + B.log.slice(-4).map(esc).join('<br>') + '</div>' +
      (B.over ? '<button id="g-end" class="btn-primary">結算（推進 1 個月）</button>' : '');
    var board = $('g-board');
    board.onclick = function (e) { onBoard(e, core, render); };
    $('g-bar').onclick = function (e) {
      var btn = e.target.closest && e.target.closest('button[data-g]'); if (!btn || busy) return;
      var m = btn.getAttribute('data-g'), s = B.sel;
      if (m === 'wait') { s.acted = true; s.moved = true; B.mode = 'idle'; B.sel = null; afterPlayer(core, render); return; }
      B.mode = m; draw(core, render);
    };
    var end = $('g-end'); if (end) end.onclick = function () { finish(core, render); };
  }

  async function start(core, render, scen) {
    await loadExtras();
    B = build(core, scen); B.log.push(scen ? '進入' + CASTLES[scen].name + '！' : '山賊來襲！'); draw(core, render);
  }

  function onBoard(e, core, render) {
    if (busy || B.over || B.phase !== 'player') return;
    var tok = e.target.closest('.gtok'), cell = e.target.closest('.gcell');
    var s = B.sel;
    var tu = tok ? B.units.filter(function (u) { return u.id === tok.getAttribute('data-id'); })[0] : null;
    if (tu && tu.side === 'a' && tu.hp > 0 && !tu.acted) { B.sel = tu; B.mode = 'idle'; return draw(core, render); }
    if (!s) return;
    var x, y;
    if (tu) { x = tu.x; y = tu.y; } else if (cell) { x = +cell.getAttribute('data-x'); y = +cell.getAttribute('data-y'); } else return;
    if (B.mode === 'move' && !s.moved) {
      var ok = reach(s).some(function (c) { return c.x === x && c.y === y; });
      if (ok && !(x === s.x && y === s.y)) { doMove(s, x, y).then(function () { s.moved = true; B.mode = 'idle'; draw(core, render); }); }
    } else if ((B.mode === 'atk' || B.mode === 'skill') && tu && tu.side === 'e' && tu.hp > 0) {
      var rng = B.mode === 'skill' ? 2 : 1;
      if (dist(s, tu) <= rng) {
        var skill = B.mode === 'skill';
        doAttack(s, tu, skill).then(function () { s.acted = true; s.moved = true; if (skill) s.cd = 3; B.mode = 'idle'; B.sel = null; afterPlayer(core, render); });
      }
    }
  }

  function tokEl(u) { return document.querySelector('.gtok[data-id="' + u.id + '"]'); }
  async function doMove(u, x, y) {
    busy = true; var el = tokEl(u);
    u.x = x; u.y = y;
    if (el) { el.classList.add('walk'); el.style.left = x * CELL + 'px'; el.style.top = y * CELL + 'px'; }
    await sleep(340); if (el) el.classList.remove('walk'); busy = false;
  }
  async function stage(u, skill) {
    var st = $('g-stage'); if (!st || !u.img) return;
    st.innerHTML = '<div class="gsp"><img src="' + esc(u.img) + '" alt=""><b>' + esc(u.skill) + '</b></div>'; st.className = 'gstage on';
    var el = st.querySelector('.gsp');
    try { if (fx && u.id !== 'player' && u.side === 'a') await Promise.race([fx.playAttack(el, u.id, { direction: 'right', shakeTarget: $('g-board') }), sleep(2600)]); else await sleep(700); } catch (e) { await sleep(500); }
    st.className = 'gstage'; st.innerHTML = '';
  }
  async function doAttack(a, t, skill) {
    busy = true;
    if (skill && a.side === 'a') await stage(a, true);
    var el = tokEl(a), te = tokEl(t);
    if (el) { var dx = Math.sign(t.x - a.x) * 18, dy = Math.sign(t.y - a.y) * 18; el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.08)'; }
    await sleep(160);
    var pct = a.side === 'a' ? (t.kind === 'yokai' ? a.pY : a.pH) : 0;
    var dmg = Math.max(1, Math.round(a.atk * (skill ? 1.8 : 1) * (1 + pct / 100) * (0.85 + Math.random() * 0.3)) - (t.def || 0));
    t.hp = Math.max(0, t.hp - dmg);
    B.log.push(a.name + (skill ? '使出「' + a.skill + '」' : '攻擊') + ' → ' + t.name + ' -' + dmg + (pct ? '（裝備加成 +' + pct + '%）' : '') + (t.hp <= 0 ? '，擊倒！' : ''));
    if (te) { te.classList.add('hit'); var hp = te.querySelector('.ghp i'); if (hp) hp.style.width = Math.round(t.hp / t.maxhp * 100) + '%'; if (t.hp <= 0) te.classList.add('dead'); }
    await sleep(240);
    if (el) el.style.transform = '';
    if (te) te.classList.remove('hit');
    await sleep(120); busy = false;
  }
  function checkOver() {
    if (!B.units.some(function (u) { return u.side === 'e' && u.hp > 0; })) B.over = 'win';
    else if (!B.units.some(function (u) { return u.side === 'a' && u.hp > 0; })) B.over = 'lose';
    return B.over;
  }
  function afterPlayer(core, render) {
    if (checkOver()) { B.phase = 'end'; return draw(core, render); }
    var left = B.units.some(function (u) { return u.side === 'a' && u.hp > 0 && !u.acted; });
    if (left) return draw(core, render);
    enemyTurn(core, render);
  }
  async function enemyTurn(core, render) {
    B.phase = 'enemy'; B.sel = null; draw(core, render); await sleep(300);
    var es = B.units.filter(function (u) { return u.side === 'e' && u.hp > 0; });
    for (var i = 0; i < es.length; i++) {
      var e = es[i]; if (e.hp <= 0) continue;
      var tg = foes(e).sort(function (a, b) { return dist(e, a) - dist(e, b); })[0]; if (!tg) break;
      if (dist(e, tg) > 1) {
        var best = reach(e).sort(function (a, b) { return dist(a, tg) - dist(b, tg); })[0];
        if (best && (best.x !== e.x || best.y !== e.y)) await doMove(e, best.x, best.y);
      }
      if (dist(e, tg) <= 1) { await doAttack(e, tg, false); if (checkOver()) break; }
    }
    B.units.forEach(function (u) { u.acted = false; u.moved = false; if (u.cd > 0) u.cd--; });
    B.turn++; B.phase = checkOver() ? 'end' : 'player'; draw(core, render);
  }
  function finish(core, render) {
    var won = B.over === 'win', msg, scen = B.scen, C = scen && CASTLES[scen];
    core.runSystem(function (s) {
      if (won && C) {
        s.gold += C.gold; s.stats.名望 = Math.min(100, s.stats.名望 + C.fame);
        if (s.abil) { s.abil.武力 = Math.min(100, s.abil.武力 + 3); s.abil.統御 = Math.min(100, s.abil.統御 + 3); }
        s.flags.clearedCastles = s.flags.clearedCastles || []; if (s.flags.clearedCastles.indexOf(scen) < 0) s.flags.clearedCastles.push(scen);
        var pool = (core.data.items || []).filter(function (i) { return i.rarity === C.drop && (i['對妖加成%'] || 0) >= 8 && s.inventory.indexOf(i.id) < 0; });
        var drop = pool.length ? pool[rnd(pool.length)] : null;
        if (drop) s.inventory.push(drop.id);
        msg = C.name + '攻陷！貫高 +' + C.gold + '、名望 +' + C.fame + '、武力統御 +3' + (drop ? '，獲得「' + drop.name + '」（' + drop.rarity + '）' : '') + '。';
      } else if (won) {
        s.gold += 150; s.stats.名望 = Math.min(100, s.stats.名望 + 4);
        if (s.abil) { s.abil.武力 = Math.min(100, s.abil.武力 + 2); s.abil.統御 = Math.min(100, s.abil.統御 + 2); }
        msg = '討伐成功！貫高 +150、名望 +4、武力 +2、統御 +2。';
      } else { var l = Math.min(s.gold, 50); s.gold -= l; msg = '討伐失敗，損失 ' + l + ' 貫。'; }
      return { ok: true, message: msg };
    }, 1);
    B = null; render();
    var r = $('g-result'); if (r) r.textContent = msg;
  }

  window.V7Grid = { draw: draw };
})();
