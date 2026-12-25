/**
 * ============================================================================
 * 《天下立志傳》v7 妖魔城 3 人組隊格子戰討伐模組 — v7/js/v7_demon_castle.js
 * ============================================================================
 * 任務單號：CMD-230 第12批（CMD-220 第9項：妖魔城 3 人組隊格子戰討伐）
 * 依賴檔案：
 *   - v7/data/characters.json（抽取戰國同行隊友）
 *   - 可選配合：v7/data/items.json 與 v7/js/v7_equipment.js（計算對妖加成%）
 *   - 可選配合：v7/js/v7_attack.js（出招時透過 onAttack 回呼觸發 playAttack 動畫）
 *   - 可選配合：v7/js/v7_ui_systems.js（v7.3 runSystem 面板接法）
 *
 * 規範宣告：
 *   - 純原生 JavaScript，零外部套件，可單獨載入不報錯，完全不動 v6 任何檔案。
 *   - 遵循 v7.3 面板契約：討伐函式吃 state、回傳 { ok, message, ... }。
 *   - 核心功能：
 *     1. 三座妖魔城關卡：狐火城（初階）、鬼哭砦（中階）、蝕月天守（終極），背景預設使用 repo 已存在之神社圖並附 B13 妖魔城對應鍵。
 *     2. 3 人組隊（主角＋最多 2 名戰國名將隊友），自動套用玩家穿戴裝備之「對妖加成%」。
 *     3. 5×3 戰術格子戰（移動逼近、普攻、每 3 回合施放招牌技），決定性結算無卡死，並提供單回合推進與一鍵討伐介面。
 *
 * 基本用法（瀏覽器）：
 *   const dc = new window.V7DemonCastle(charactersJson, itemsJson);
 *   const res = dc.raidCastle(gameState, 'fox_castle', { onAttack: (aid) => fx.playAttack(el, aid) });
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V7DemonCastle = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var GRID_COLS = 5;
  var GRID_ROWS = 3;
  var FALLBACK_BG = '../assets/art2/bg/bg_shrine_jp.webp';

  var CASTLES = {
    fox_castle: {
      id: 'fox_castle',
      name: '妖魔城：狐火城',
      difficulty: 1,
      recommendedPower: 70,
      bg: FALLBACK_BG,
      b13BgRef: 'cmd223_b13_06_妖魔城_狐火城_1920x1080.jpg',
      reward: { gold: 350, fame: 10, martial: 6 },
      enemies: [
        { id: 'yokai_fox_1', name: '狐火侍女', power: 52, hp: 110, range: 2, y: 0, skill: '鬼火連彈' },
        { id: 'yokai_fox_boss', name: '九尾幻影・玉藻', power: 68, hp: 175, range: 2, y: 1, skill: '九尾業火陣', isBoss: true },
        { id: 'yokai_fox_2', name: '妖狐幻武者', power: 55, hp: 120, range: 1, y: 2, skill: '妖刃急襲' }
      ]
    },
    oni_fort: {
      id: 'oni_fort',
      name: '妖魔城：鬼哭砦',
      difficulty: 2,
      recommendedPower: 105,
      bg: FALLBACK_BG,
      b13BgRef: 'cmd223_b13_07_妖魔城_鬼哭砦_1920x1080.jpg',
      reward: { gold: 650, fame: 16, martial: 10 },
      enemies: [
        { id: 'yokai_oni_1', name: '鐵棒赤鬼', power: 78, hp: 165, range: 1, y: 0, skill: '碎岩重擊' },
        { id: 'yokai_oni_boss', name: '酒吞童子・赤鬼大將', power: 96, hp: 245, range: 1, y: 1, skill: '鬼神亂舞', isBoss: true },
        { id: 'yokai_oni_2', name: '黑霧天狗', power: 82, hp: 155, range: 2, y: 2, skill: '裂空旋風' }
      ]
    },
    eclipse_keep: {
      id: 'eclipse_keep',
      name: '妖魔城：蝕月天守',
      difficulty: 3,
      recommendedPower: 140,
      bg: FALLBACK_BG,
      b13BgRef: 'cmd223_b13_08_妖魔城_蝕月天守_1920x1080.jpg',
      reward: { gold: 1200, fame: 25, martial: 15 },
      enemies: [
        { id: 'yokai_ecl_1', name: '蝕月魔武者', power: 102, hp: 210, range: 1, y: 0, skill: '闇月連斬' },
        { id: 'yokai_ecl_boss', name: '第六天魔・蝕月幻王', power: 128, hp: 330, range: 2, y: 1, skill: '蝕月破天滅', isBoss: true },
        { id: 'yokai_ecl_2', name: '黃泉陰陽師', power: 105, hp: 195, range: 2, y: 2, skill: '百鬼夜行符' }
      ]
    }
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function manhattan(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  function extractChars(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw.characters)) return raw.characters;
    if (Array.isArray(raw.people)) return raw.people;
    return [];
  }

  function extractItems(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw.items)) return raw.items;
    if (Array.isArray(raw.equipment)) return raw.equipment;
    return [];
  }

  function V7DemonCastle(charactersData, itemsData) {
    this.characters = extractChars(charactersData);
    this.items = extractItems(itemsData);
    this.itemsById = {};
    for (var i = 0; i < this.items.length; i++) {
      if (this.items[i] && this.items[i].id) {
        this.itemsById[this.items[i].id] = this.items[i];
      }
    }
  }

  V7DemonCastle.CASTLES = CASTLES;
  V7DemonCastle.GRID_SIZE = { cols: GRID_COLS, rows: GRID_ROWS };

  V7DemonCastle.prototype.getCastles = function () {
    return Object.keys(CASTLES).map(function (k) { return CASTLES[k]; });
  };

  V7DemonCastle.prototype._calcPlayerDemonBonus = function (state) {
    var baseVal = 0;
    var demonPct = 0;
    var eq = state && state.equipped;
    if (eq && typeof eq === 'object') {
      var slots = ['武器', '防具', '飾品'];
      for (var i = 0; i < slots.length; i++) {
        var id = eq[slots[i]];
        var it = id ? this.itemsById[id] : null;
        if (it) {
          baseVal += Number(it['基本值'] || it.baseValue || 0);
          demonPct += Number(it['對妖加成%'] || it.demonBonusPct || 0);
        }
      }
    }
    return { baseValue: baseVal, demonBonusPct: demonPct };
  };

  /**
   * 組成 3 人討伐隊伍（主角＋最多 2 名戰國名將；未指定時依好感度與武力自動挑選）。
   */
  V7DemonCastle.prototype.buildParty = function (state, allyIds) {
    var eqBonus = this._calcPlayerDemonBonus(state);
    var baseMartial = Number((state && state.stats && state.stats['武藝']) || 40);
    var playerRaw = baseMartial + eqBonus.baseValue;
    var playerDemonPower = Math.round(playerRaw * (1 + eqBonus.demonBonusPct / 100));

    var party = [
      {
        id: 'player',
        name: (state && state.playerName) || '主角',
        side: 'party',
        isPlayer: true,
        power: clamp(playerDemonPower, 25, 220),
        demonBonusPct: eqBonus.demonBonusPct,
        hp: 150 + Math.round(playerDemonPower * 0.7),
        maxHp: 150 + Math.round(playerDemonPower * 0.7),
        range: 1,
        x: 0,
        y: 1,
        skill: (state && state.learnedSkills && state.learnedSkills[0] && state.learnedSkills[0].name) || '破魔居合斬'
      }
    ];

    var chosen = [];
    if (Array.isArray(allyIds) && allyIds.length > 0) {
      for (var i = 0; i < allyIds.length && chosen.length < 2; i++) {
        var found = this.characters.find(function (c) { return c.id === allyIds[i]; });
        if (found) chosen.push(found);
      }
    }

    if (chosen.length < 2 && this.characters.length > 0) {
      var aff = (state && state.affinity) || {};
      var ranked = this.characters.slice().sort(function (a, b) {
        var scoreA = Number(aff[a.id] || 0) * 1.5 + Number(a['武力'] || 0);
        var scoreB = Number(aff[b.id] || 0) * 1.5 + Number(b['武力'] || 0);
        return scoreB - scoreA;
      });
      for (var j = 0; j < ranked.length && chosen.length < 2; j++) {
        if (chosen.indexOf(ranked[j]) < 0) chosen.push(ranked[j]);
      }
    }

    var allyRows = [0, 2];
    for (var k = 0; k < chosen.length; k++) {
      var ch = chosen[k];
      var allyPow = Math.round(Number(ch['武力'] || 65) * 0.75 + Number(ch['統御'] || 60) * 0.25);
      // 隊友共享主角 30% 對妖靈氣加成
      var effPow = Math.round(allyPow * (1 + (eqBonus.demonBonusPct * 0.3) / 100));
      var allyHp = 135 + Math.round(effPow * 0.65);
      party.push({
        id: ch.id,
        name: ch.name,
        side: 'party',
        isPlayer: false,
        power: clamp(effPow, 30, 180),
        hp: allyHp,
        maxHp: allyHp,
        range: Number((ch['技藝熟練'] && ch['技藝熟練']['弓術']) || 0) >= 75 ? 2 : 1,
        x: 0,
        y: allyRows[k] || 0,
        skill: (ch['招牌技'] && ch['招牌技'].name) || '合擊破陣'
      });
    }

    return party;
  };

  /**
   * 初始化一場 5×3 妖魔城格子戰。
   */
  V7DemonCastle.prototype.createBattle = function (state, castleId, options) {
    var castle = CASTLES[castleId || 'fox_castle'];
    if (!castle) return null;
    var opts = options || {};
    var party = this.buildParty(state, opts.allyIds);
    var enemies = castle.enemies.map(function (e) {
      return {
        id: e.id,
        name: e.name,
        side: 'enemy',
        isBoss: !!e.isBoss,
        power: e.power,
        hp: e.hp,
        maxHp: e.hp,
        range: e.range || 1,
        x: GRID_COLS - 1,
        y: clamp(e.y, 0, GRID_ROWS - 1),
        skill: e.skill || '妖氣衝擊'
      };
    });

    return {
      castle: castle,
      cols: GRID_COLS,
      rows: GRID_ROWS,
      turn: 0,
      finished: false,
      victory: false,
      party: party,
      enemies: enemies,
      log: []
    };
  };

  /**
   * 推進格子戰 1 回合（移動逼近＋範圍內出招＋觸發 onAttack）。
   */
  V7DemonCastle.prototype.stepTurn = function (battle, onAttack) {
    if (!battle || battle.finished) return { ok: false, message: '戰鬥已結束。' };
    battle.turn += 1;
    var turnEvents = [];
    var allUnits = battle.party.concat(battle.enemies);

    function isOccupied(x, y, self) {
      for (var i = 0; i < allUnits.length; i++) {
        var u = allUnits[i];
        if (u !== self && u.hp > 0 && u.x === x && u.y === y) return true;
      }
      return false;
    }

    for (var i = 0; i < allUnits.length; i++) {
      var unit = allUnits[i];
      if (unit.hp <= 0) continue;

      var foes = (unit.side === 'party' ? battle.enemies : battle.party).filter(function (f) { return f.hp > 0; });
      if (foes.length === 0) break;

      // 鎖定最近目標（同距優先打非 Boss 或血量較低者）
      foes.sort(function (a, b) {
        var da = manhattan(unit, a);
        var db = manhattan(unit, b);
        if (da !== db) return da - db;
        return a.hp - b.hp;
      });
      var target = foes[0];
      var dist = manhattan(unit, target);

      // 若超出射程，於 5×3 格子向目標移動 1 格
      if (dist > unit.range) {
        var dx = target.x > unit.x ? 1 : (target.x < unit.x ? -1 : 0);
        var dy = target.y > unit.y ? 1 : (target.y < unit.y ? -1 : 0);
        var nx = unit.x;
        var ny = unit.y;
        if (dx !== 0 && !isOccupied(unit.x + dx, unit.y, unit)) {
          nx = clamp(unit.x + dx, 0, battle.cols - 1);
        } else if (dy !== 0 && !isOccupied(unit.x, unit.y + dy, unit)) {
          ny = clamp(unit.y + dy, 0, battle.rows - 1);
        }
        if (nx !== unit.x || ny !== unit.y) {
          unit.x = nx;
          unit.y = ny;
          turnEvents.push({ type: 'move', unitId: unit.id, unitName: unit.name, to: { x: nx, y: ny } });
        }
        dist = manhattan(unit, target);
      }

      // 射程內發動攻擊（每 3 回合施放招牌技）
      if (dist <= unit.range) {
        var isSig = (battle.turn % 3 === 0);
        var mult = isSig ? 0.52 : 0.34;
        var dmg = Math.max(10, Math.round(unit.power * mult - target.power * 0.08));
        target.hp = Math.max(0, target.hp - dmg);
        if (typeof onAttack === 'function') onAttack(unit.id, target.id, isSig);
        turnEvents.push({
          type: 'attack',
          attackerId: unit.id,
          attackerName: unit.name,
          targetId: target.id,
          targetName: target.name,
          skill: isSig ? unit.skill : '攻擊',
          damage: dmg,
          targetHpLeft: target.hp
        });
      }
    }

    battle.log.push({ turn: battle.turn, events: turnEvents });

    var partyAlive = battle.party.some(function (u) { return u.hp > 0; });
    var enemyAlive = battle.enemies.some(function (u) { return u.hp > 0; });
    if (!partyAlive || !enemyAlive || battle.turn >= 18) {
      battle.finished = true;
      battle.victory = partyAlive && !enemyAlive;
    }

    return {
      ok: true,
      turn: battle.turn,
      events: turnEvents,
      finished: battle.finished,
      victory: battle.victory
    };
  };

  /**
   * 一鍵執行妖魔城 3 人組隊格子戰討伐（v7.3 runSystem 面板直接呼叫介面）。
   */
  V7DemonCastle.prototype.raidCastle = function (state, castleId, options) {
    if (!state) return { ok: false, message: '缺少玩家狀態物件' };
    var battle = this.createBattle(state, castleId || 'fox_castle', options);
    if (!battle) return { ok: false, message: '無效的妖魔城關卡：' + castleId };

    var opts = options || {};
    while (!battle.finished) {
      this.stepTurn(battle, opts.onAttack);
    }

    var partyNames = battle.party.map(function (u) { return u.name; }).join('、');
    var reward = null;
    var msg = '';

    if (battle.victory) {
      var rw = battle.castle.reward;
      state.gold = Number(state.gold || 0) + rw.gold;
      if (!state.stats) state.stats = {};
      state.stats['名望'] = clamp((state.stats['名望'] || 0) + rw.fame, 0, 100);
      state.stats['武藝'] = clamp((state.stats['武藝'] || 0) + rw.martial, 0, 100);
      if (!state.flags) state.flags = {};
      if (!Array.isArray(state.flags.clearedCastles)) state.flags.clearedCastles = [];
      if (state.flags.clearedCastles.indexOf(battle.castle.id) < 0) {
        state.flags.clearedCastles.push(battle.castle.id);
      }
      if (battle.castle.id === 'eclipse_keep') {
        state.flags.demonCastleCleared = true;
      }
      reward = rw;
      msg = '★ 率領【' + partyNames + '】於 ' + battle.turn + ' 回合攻克《' + battle.castle.name +
        '》！獲得賞金 +' + rw.gold + ' 貫、名望 +' + rw.fame + '、武名 +' + rw.martial + '！';
    } else {
      msg = '率領【' + partyNames + '】挑戰《' + battle.castle.name + '》苦戰 ' + battle.turn +
        ' 回合仍不敵撤退，建議先強化「對妖加成」裝備或提升武名後再戰。';
    }

    if (Array.isArray(state.logs)) state.logs.unshift(msg);

    return {
      ok: true,
      victory: battle.victory,
      castle: battle.castle.name,
      turns: battle.turn,
      party: battle.party.map(function (u) { return { id: u.id, name: u.name, hp: u.hp, maxHp: u.maxHp }; }),
      reward: reward,
      battleLog: battle.log,
      message: msg
    };
  };

  return V7DemonCastle;
});
