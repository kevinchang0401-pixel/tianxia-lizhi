/**
 * ============================================================================
 * 《天下立志傳》v7 戰國茶會模組 — v7/js/v7_tea_ceremony.js
 * ============================================================================
 * 任務單號：CMD-230 第9批（CMD-220 第6項：茶會）
 * 依賴檔案：
 *   - 無強制外部依賴，可單獨載入不報錯；可配合 v7/data/characters.json 與 v7/js/v7_core.js 使用。
 *
 * 規範宣告：
 *   - 純原生 JavaScript，零外部套件，完全不動 v6 任何檔案。
 *   - 核心功能：
 *     1. 茶會規格 3 檔：草庵小聚（60 貫、最多邀 1 人）、書院茶席（150 貫、最多邀 2 人）、大茶會（320 貫、最多邀 3 人）。
 *     2. 依玩家「茶道＋禮法」熟練度、是否擁有茶器飾品與茶會規格計算賓客滿意度（0～100）。
 *     3. 群體提升受邀賓客好感度與玩家名望、茶道熟練度，高滿意度（>= 75）額外獲得「茶席密報／商機賞賜」。
 *
 * 基本用法（瀏覽器）：
 *   const tea = new window.V7TeaCeremony();
 *   const res = tea.hostTeaParty(gameState, 'shoin', ['sg_001', 'sg_019'], { teaWareBonus: 15 });
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V7TeaCeremony = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var TIERS = {
    soan: {
      id: 'soan',
      name: '草庵小聚',
      cost: 60,
      maxGuests: 1,
      baseScore: 45,
      fameGain: 3,
      teaSkillGain: 4
    },
    shoin: {
      id: 'shoin',
      name: '書院茶席',
      cost: 150,
      maxGuests: 2,
      baseScore: 60,
      fameGain: 6,
      teaSkillGain: 6
    },
    grand: {
      id: 'grand',
      name: '北野大茶會',
      cost: 320,
      maxGuests: 3,
      baseScore: 75,
      fameGain: 12,
      teaSkillGain: 8
    }
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function V7TeaCeremony() {
    this.tiers = TIERS;
  }

  V7TeaCeremony.prototype.getTiers = function () {
    return Object.keys(TIERS).map(function (k) { return TIERS[k]; });
  };

  /**
   * 舉辦茶會並結算群體好感、名望、茶道成長與高滿意度紅利。
   */
  V7TeaCeremony.prototype.hostTeaParty = function (playerState, tierId, guestIds, options) {
    if (!playerState) return { ok: false, message: '缺少玩家狀態物件' };
    var tier = TIERS[tierId || 'soan'];
    if (!tier) return { ok: false, message: '無效的茶會規格：' + tierId };

    var guests = Array.isArray(guestIds) ? guestIds.slice(0, tier.maxGuests) : [];
    if (guests.length === 0) return { ok: false, message: '請至少邀請 1 位賓客。' };

    if (Number(playerState.gold || 0) < tier.cost) {
      return { ok: false, message: '貫高不足（舉辦「' + tier.name + '」需 ' + tier.cost + ' 貫）。' };
    }

    var opts = options || {};
    var skills = playerState.skills || {};
    var teaSkill = Number(skills['茶道'] || 0);
    var etiquette = Number(skills['禮法'] || 0);
    var teaWareBonus = Number(opts.teaWareBonus || 0);

    var satisfaction = clamp(
      Math.round(tier.baseScore + teaSkill * 0.28 + etiquette * 0.14 + teaWareBonus),
      10,
      100
    );

    playerState.gold -= tier.cost;
    if (!playerState.affinity) playerState.affinity = {};
    if (!playerState.skills) playerState.skills = {};
    if (!playerState.stats) playerState.stats = {};

    var affGain = Math.max(6, Math.round(satisfaction / 5));
    var guestResults = guests.map(function (gid) {
      playerState.affinity[gid] = clamp((playerState.affinity[gid] || 0) + affGain, 0, 100);
      return { id: gid, gain: affGain, affinity: playerState.affinity[gid] };
    });

    var fameGain = tier.fameGain + (satisfaction >= 80 ? 4 : 0);
    playerState.stats['名望'] = clamp((playerState.stats['名望'] || 0) + fameGain, 0, 100);
    playerState.skills['茶道'] = clamp(teaSkill + tier.teaSkillGain, 0, 100);

    var bonusNote = '';
    var bonusGold = 0;
    if (satisfaction >= 75) {
      bonusGold = Math.round(tier.cost * 0.6);
      playerState.gold += bonusGold;
      bonusNote = '；賓客大為讚賞，席間交換珍貴商情與謝禮（回饋 +' + bonusGold + ' 貫）！';
    }

    var msg = '舉辦【' + tier.name + '】（滿意度 ' + satisfaction + '/100），' + guests.length +
      ' 位賓客好感各 +' + affGain + '、名望 +' + fameGain + '、茶道 +' + tier.teaSkillGain + bonusNote;
    if (Array.isArray(playerState.logs)) playerState.logs.unshift(msg);

    return {
      ok: true,
      tier: tier.name,
      satisfaction: satisfaction,
      guestResults: guestResults,
      fameGain: fameGain,
      teaSkillGain: tier.teaSkillGain,
      bonusGold: bonusGold,
      message: msg
    };
  };

  V7TeaCeremony.TIERS = TIERS;
  return V7TeaCeremony;
});
