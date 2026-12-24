/**
 * ============================================================================
 * 《天下立志傳》v7 身分晉升與仕官功勳模組 — v7/js/v7_rank_promotion.js
 * ============================================================================
 * 任務單號：CMD-230 第6批（CMD-220 第3項：身分晉升 足輕→侍大將→城主）
 * 依賴檔案：
 *   - 無強制外部依賴，可單獨載入不報錯；可選擇配合 v7/js/v7_core.js 傳入 playerState。
 *
 * 規範宣告：
 *   - 純原生 JavaScript，零外部套件，完全不動 v6 任何檔案。
 *   - 仕官階級樹（8 階）：
 *     0: 浪人 → 1: 足輕 → 2: 足輕組頭 → 3: 足輕大將 → 4: 侍大將 → 5: 部將 → 6: 家老 → 7: 城主
 *   - 核心功能：
 *     1. 仕官入仕（joinLord）：向大名（預設織田信長 sg_001）仕官取得「足輕」身分。
 *     2. 功勳累計（addMerit）：執行主命／戰功／評定時累加功勳並自動檢查是否達晉升門檻。
 *     3. 評定晉升（tryPromote）：檢核功勳、名望、主君好感，晉升後提高月俸、兵力上限與解鎖權限。
 *     4. 月俸發放（collectStipend）：每月結算依當前階級發放貫高俸祿。
 *
 * 基本用法（瀏覽器）：
 *   const rankSys = new window.V7RankPromotion();
 *   rankSys.joinLord(gameState, 'sg_001', '織田信長');
 *   rankSys.addMerit(gameState, 250, '清洲評定軍糧調度');
 *   const res = rankSys.tryPromote(gameState);
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V7RankPromotion = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var RANKS = [
    { level: 0, id: 'ronin',           name: '浪人',     minMerit: 0,    minFame: 0,  minLordAffinity: 0,  monthlyStipend: 0,   troopCap: 0,    perks: ['自由行動', '可投效大名仕官'] },
    { level: 1, id: 'ashigaru',        name: '足輕',     minMerit: 0,    minFame: 10, minLordAffinity: 15, monthlyStipend: 40,  troopCap: 100,  perks: ['承接基礎主命', '領取月俸'] },
    { level: 2, id: 'ashigaru_kumigashira', name: '足輕組頭', minMerit: 200,  minFame: 20, minLordAffinity: 25, monthlyStipend: 80,  troopCap: 300,  perks: ['帶隊巡邏', '主命報酬+15%'] },
    { level: 3, id: 'ashigaru_taisho', name: '足輕大將', minMerit: 550,  minFame: 35, minLordAffinity: 35, monthlyStipend: 140, troopCap: 600,  perks: ['參與軍議', '可申請配下武士'] },
    { level: 4, id: 'samurai_taisho',  name: '侍大將',   minMerit: 1100,  minFame: 50, minLordAffinity: 50, monthlyStipend: 240, troopCap: 1200, perks: ['率領騎鐵精銳', '可獨當一面執行攻略'] },
    { level: 5, id: 'busho',           name: '部將',     minMerit: 1900, minFame: 65, minLordAffinity: 60, monthlyStipend: 380, troopCap: 2000, perks: ['評定提案權', '軍費配給提升'] },
    { level: 6, id: 'karo',            name: '家老',     minMerit: 3000, minFame: 75, minLordAffinity: 70, monthlyStipend: 550, troopCap: 3000, perks: ['主家重臣', '可舉薦同僚與聯姻'] },
    { level: 7, id: 'castle_lord',     name: '城主',     minMerit: 4500, minFame: 85, minLordAffinity: 80, monthlyStipend: 800, troopCap: 5000, perks: ['獲封一國一城', '達成城主出路核心條件'] }
  ];

  function ensureCareer(playerState) {
    if (!playerState.career) {
      playerState.career = {
        lordId: null,
        lordName: null,
        rankLevel: 0,
        rankId: 'ronin',
        rankName: '浪人',
        merit: 0,
        castleName: null
      };
    }
    return playerState.career;
  }

  function V7RankPromotion() {
    this.ranks = RANKS;
  }

  V7RankPromotion.prototype.getRankInfo = function (level) {
    return this.ranks[level] || this.ranks[0];
  };

  V7RankPromotion.prototype.getNextRank = function (playerState) {
    var career = ensureCareer(playerState);
    if (career.rankLevel >= this.ranks.length - 1) return null;
    return this.ranks[career.rankLevel + 1];
  };

  /**
   * 投效指定大名仕官，由浪人晉為「足輕」。
   */
  V7RankPromotion.prototype.joinLord = function (playerState, lordId, lordName) {
    var career = ensureCareer(playerState);
    if (career.rankLevel > 0) {
      return { ok: false, message: '目前已在「' + career.lordName + '」麾下擔任' + career.rankName + '。' };
    }
    var targetId = lordId || 'sg_001';
    var targetName = lordName || '織田信長';
    var aff = Number((playerState.affinity && playerState.affinity[targetId]) || 0);
    var ashigaru = this.ranks[1];
    if (aff < ashigaru.minLordAffinity) {
      return {
        ok: false,
        message: '與 ' + targetName + ' 好感度不足（仕官需 >= ' + ashigaru.minLordAffinity + '，目前 ' + aff + '）。'
      };
    }
    career.lordId = targetId;
    career.lordName = targetName;
    career.rankLevel = ashigaru.level;
    career.rankId = ashigaru.id;
    career.rankName = ashigaru.name;
    var msg = '正式仕官於「' + targetName + '」麾下，獲封身分【足輕】（月俸 ' + ashigaru.monthlyStipend + ' 貫）。';
    if (Array.isArray(playerState.logs)) playerState.logs.unshift(msg);
    return { ok: true, rank: ashigaru, message: msg };
  };

  /**
   * 累積仕官功勳，並回傳是否已達下一階級晉升條件。
   */
  V7RankPromotion.prototype.addMerit = function (playerState, amount, reason) {
    var career = ensureCareer(playerState);
    var delta = Math.max(0, Math.round(Number(amount || 0)));
    career.merit += delta;
    var check = this.checkPromotionEligibility(playerState);
    if (Array.isArray(playerState.logs) && delta > 0) {
      playerState.logs.unshift('完成「' + (reason || '主命') + '」，獲得功勳 +' + delta + '（累計 ' + career.merit + '）。');
    }
    return { ok: true, merit: career.merit, eligibleForPromotion: check.eligible, nextRank: check.nextRank || null };
  };

  /**
   * 檢核是否符合下一階級晉升條件（功勳、名望、主君好感）。
   */
  V7RankPromotion.prototype.checkPromotionEligibility = function (playerState) {
    var career = ensureCareer(playerState);
    var next = this.getNextRank(playerState);
    if (!next) return { eligible: false, reason: '已達最高階級「城主」' };
    if (career.rankLevel === 0) return { eligible: false, reason: '尚未仕官，請先呼叫 joinLord()' };

    var fame = Number((playerState.stats && playerState.stats['名望']) || 0);
    var lordAff = Number((playerState.affinity && playerState.affinity[career.lordId]) || 0);
    var missing = [];
    if (career.merit < next.minMerit) missing.push('功勳需 ' + next.minMerit + '（目前 ' + career.merit + '）');
    if (fame < next.minFame) missing.push('名望需 ' + next.minFame + '（目前 ' + fame + '）');
    if (lordAff < next.minLordAffinity) missing.push('主君好感需 ' + next.minLordAffinity + '（目前 ' + lordAff + '）');

    return {
      eligible: missing.length === 0,
      nextRank: next,
      missing: missing
    };
  };

  /**
   * 執行晉升（若達標可一次連升至符合條件的最高階級，或單階晉升）。
   */
  V7RankPromotion.prototype.tryPromote = function (playerState, grantCastleName) {
    var check = this.checkPromotionEligibility(playerState);
    if (!check.eligible) {
      return { ok: false, message: '尚未達晉升門檻：' + (check.missing ? check.missing.join('、') : check.reason) };
    }
    var career = ensureCareer(playerState);
    var next = check.nextRank;
    career.rankLevel = next.level;
    career.rankId = next.id;
    career.rankName = next.name;
    if (next.id === 'castle_lord') {
      career.castleName = grantCastleName || '墨俁城';
      if (!playerState.flags) playerState.flags = {};
      playerState.flags.isCastleLord = true;
    }
    var msg = '★ 評定晉升！獲主君「' + career.lordName + '」拔擢為【' + next.name + '】（月俸 ' + next.monthlyStipend + ' 貫、可率兵力 ' + next.troopCap + '）' +
      (career.castleName ? '，並受封「' + career.castleName + '」城主！' : '。');
    if (Array.isArray(playerState.logs)) playerState.logs.unshift(msg);
    return { ok: true, rank: next, career: career, message: msg };
  };

  /**
   * 發放本月俸祿至玩家貫高。
   */
  V7RankPromotion.prototype.collectStipend = function (playerState) {
    var career = ensureCareer(playerState);
    var info = this.getRankInfo(career.rankLevel);
    if (info.monthlyStipend <= 0) return { ok: true, stipend: 0, gold: playerState.gold || 0 };
    playerState.gold = Number(playerState.gold || 0) + info.monthlyStipend;
    if (Array.isArray(playerState.logs)) {
      playerState.logs.unshift('領取【' + info.name + '】月俸 +' + info.monthlyStipend + ' 貫。');
    }
    return { ok: true, stipend: info.monthlyStipend, gold: playerState.gold };
  };

  V7RankPromotion.RANKS = RANKS;
  return V7RankPromotion;
});
