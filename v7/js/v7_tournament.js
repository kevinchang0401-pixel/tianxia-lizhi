/**
 * ============================================================================
 * 《天下立志傳》v7 御前武道大會模組 — v7/js/v7_tournament.js
 * ============================================================================
 * 任務單號：CMD-230 第10批（CMD-220 第7項：武道大會，接已有擂台背景與 idle/atk 動畫）
 * 依賴檔案：
 *   - v7/data/characters.json（抽取戰國參賽武將）
 *   - 可選配合：v7/js/v7_attack.js（出招時觸發 playAttack 動畫）
 *   - 可選配合：v7/data/art_map.json（讀取選手 repo 實際立繪路徑）
 *
 * 規範宣告：
 *   - 純原生 JavaScript，零外部套件，可單獨載入不報錯，完全不動 v6 任何檔案。
 *   - 核心功能：
 *     1. 建立 8 人單淘汰賽程（八強 → 四強 → 決賽），自動挑選戰國武力型對手。
 *     2. 回合制單挑結算（含普攻、架招防禦、招牌技必殺），回傳每回合動作紀錄供 UI 呼叫 V7Attack.playAttack()。
 *     3. 優勝發放貫高獎金（600 貫）、名望 +15、武藝 +8 與 tournamentChampion 旗標。
 *
 * 基本用法（瀏覽器）：
 *   const tour = new window.V7Tournament(charactersJson);
 *   const bracket = tour.createTournament(gameState);
 *   const matchRes = tour.runNextRound(gameState, bracket, { onAttack: (attackerId) => fx.playAttack(el, attackerId) });
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V7Tournament = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var ARENA_BG = '../assets/art2/bg/bg_dojo_jp.webp';

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function V7Tournament(charactersData) {
    var list = (charactersData && (charactersData.characters || charactersData.people)) || (Array.isArray(charactersData) ? charactersData : []);
    this.characters = list;
  }

  V7Tournament.prototype.getArenaBackground = function () {
    return ARENA_BG;
  };

  /**
   * 建立 8 人單淘汰賽程（玩家 + 7 名戰國好手）。
   */
  V7Tournament.prototype.createTournament = function (playerState, opts) {
    var options = opts || {};
    var pool = this.characters
      .filter(function (c) { return Number(c['武力'] || 0) >= 65; })
      .slice();

    // 依種子或固定步長挑 7 位代表對手（預設挑選不同武力段位形成循序漸進）
    pool.sort(function (a, b) { return Number(a['武力'] || 0) - Number(b['武力'] || 0); });
    var opponents = [];
    if (pool.length >= 7) {
      var step = Math.max(1, Math.floor(pool.length / 7));
      for (var i = 0; i < 7; i++) {
        opponents.push(pool[Math.min(pool.length - 1, i * step)]);
      }
    } else {
      opponents = pool.slice(0, 7);
    }

    var playerPower = Math.round(
      Number((playerState && playerState.stats && playerState.stats['武藝']) || 30) * 0.7 +
      Number((playerState && playerState.skills && playerState.skills['武藝']) || 20) * 0.4 +
      Number(options.equipBonus || 0) * 0.5
    );

    var fighters = [
      {
        id: 'player',
        name: (playerState && playerState.playerName) || '主角',
        isPlayer: true,
        power: clamp(playerPower, 20, 120),
        hp: 100 + Math.round(playerPower * 0.6),
        signature: (playerState && playerState.learnedSkills && playerState.learnedSkills[0]) || { name: '居合破空斬', rarity: 'R' }
      }
    ];

    opponents.forEach(function (op) {
      var opPow = Math.round(Number(op['武力'] || 60) * 0.65 + Number((op['技藝熟練'] && op['技藝熟練']['武藝']) || 50) * 0.3);
      fighters.push({
        id: op.id,
        name: op.name,
        isPlayer: false,
        power: clamp(opPow, 25, 115),
        hp: 100 + Math.round(opPow * 0.5),
        signature: op['招牌技'] || { name: '猛將一擊', rarity: 'R' }
      });
    });

    return {
      arenaBg: ARENA_BG,
      roundNames: ['八強賽', '準決賽', '決賽'],
      currentRound: 0,
      remaining: fighters,
      champion: null,
      finished: false,
      history: []
    };
  };

  /**
   * 執行單場 1v1 擂台比試（決定性計算，無隨機卡死），並觸發可選 onAttack 回呼接 V7Attack。
   */
  V7Tournament.prototype.resolveDuel = function (fA, fB, onAttack) {
    var hpA = fA.hp;
    var hpB = fB.hp;
    var turns = [];
    var round = 0;

    while (hpA > 0 && hpB > 0 && round < 12) {
      round++;
      // A 出招
      var isSigA = (round % 3 === 0);
      var dmgA = Math.max(8, Math.round(fA.power * (isSigA ? 0.42 : 0.26) - fB.power * 0.08));
      hpB = Math.max(0, hpB - dmgA);
      if (typeof onAttack === 'function') onAttack(fA.id, fB.id, isSigA);
      turns.push({
        turn: round,
        attackerId: fA.id,
        attackerName: fA.name,
        skill: isSigA ? fA.signature.name : '連擊',
        damage: dmgA,
        defenderHpLeft: hpB
      });
      if (hpB <= 0) break;

      // B 出招
      var isSigB = (round % 3 === 0);
      var dmgB = Math.max(8, Math.round(fB.power * (isSigB ? 0.40 : 0.25) - fA.power * 0.08));
      hpA = Math.max(0, hpA - dmgB);
      if (typeof onAttack === 'function') onAttack(fB.id, fA.id, isSigB);
      turns.push({
        turn: round,
        attackerId: fB.id,
        attackerName: fB.name,
        skill: isSigB ? fB.signature.name : '反擊',
        damage: dmgB,
        defenderHpLeft: hpA
      });
    }

    var winner = hpA >= hpB ? fA : fB;
    return {
      winner: winner,
      loser: winner === fA ? fB : fA,
      turns: turns
    };
  };

  /**
   * 推進武道大會一輪賽事（八強→四強→決賽），若玩家奪冠自動發放獎勵。
   */
  V7Tournament.prototype.runNextRound = function (playerState, bracket, options) {
    if (!bracket || bracket.finished) {
      return { ok: false, message: '本屆武道大會已結束。' };
    }
    var opts = options || {};
    var roundLabel = bracket.roundNames[bracket.currentRound] || ('第 ' + (bracket.currentRound + 1) + ' 輪');
    var nextWave = [];
    var matches = [];

    for (var i = 0; i < bracket.remaining.length; i += 2) {
      var a = bracket.remaining[i];
      var b = bracket.remaining[i + 1];
      if (!b) {
        nextWave.push(a);
        continue;
      }
      var res = this.resolveDuel(a, b, opts.onAttack);
      nextWave.push(res.winner);
      matches.push({
        round: roundLabel,
        fighterA: a.name,
        fighterB: b.name,
        winner: res.winner.name,
        turns: res.turns
      });
    }

    bracket.history.push({ round: roundLabel, matches: matches });
    bracket.remaining = nextWave;
    bracket.currentRound += 1;

    var reward = null;
    if (bracket.remaining.length <= 1) {
      bracket.finished = true;
      bracket.champion = bracket.remaining[0] || null;
      if (bracket.champion && bracket.champion.isPlayer && playerState) {
        playerState.gold = Number(playerState.gold || 0) + 600;
        if (playerState.stats) {
          playerState.stats['名望'] = clamp((playerState.stats['名望'] || 0) + 15, 0, 100);
          playerState.stats['武藝'] = clamp((playerState.stats['武藝'] || 0) + 8, 0, 100);
        }
        if (!playerState.flags) playerState.flags = {};
        playerState.flags.tournamentChampion = true;
        reward = { gold: 600, 名望: 15, 武藝: 8 };
        if (Array.isArray(playerState.logs)) {
          playerState.logs.unshift('★ 御前武道大會奪冠！獲得賞金 +600 貫、名望 +15、武名 +8！');
        }
      }
    }

    return {
      ok: true,
      round: roundLabel,
      matches: matches,
      finished: bracket.finished,
      champion: bracket.champion ? bracket.champion.name : null,
      reward: reward
    };
  };

  V7Tournament.ARENA_BG = ARENA_BG;
  return V7Tournament;
});
