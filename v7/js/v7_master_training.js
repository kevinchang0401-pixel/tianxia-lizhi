/**
 * ============================================================================
 * 《天下立志傳》v7 修行拜師模組 — v7/js/v7_master_training.js
 * ============================================================================
 * 任務單號：CMD-230 第5批（CMD-220 第2項：修行拜師，依技藝熟練度）
 * 依賴檔案：
 *   - v7/data/characters.json（150 位戰國人物與 17 項技藝熟練度）
 *   - 可選配合：v7/js/v7_core.js（傳入 playerState 即可直接寫入熟練度與已習得招牌技）
 *
 * 規範宣告：
 *   - 純原生 JavaScript，零外部套件，可單獨載入不報錯，完全不動 v6 任何檔案。
 *   - 核心規則：
 *     1. 自動從 characters.json 篩選指定技藝熟練度 >= 80 之名師清單。
 *     2. 依玩家目前該技藝熟練度劃分 4 階段門檻（入門 / 進階 / 免許皆傳 / 奧義傳授）：
 *        - 熟練度 < 40：好感 >= 10、學費 40 貫，修練 +12 熟練
 *        - 熟練度 40~69：好感 >= 30、學費 90 貫，修練 +10 熟練
 *        - 熟練度 70~89：好感 >= 55、學費 160 貫，修練 +8 熟練
 *        - 熟練度 >= 90 且好感 >= 75：可習得名師的「招牌技」（奧義傳授，學費 250 貫）
 *
 * 基本用法（瀏覽器）：
 *   const trainer = new window.V7MasterTraining(charactersJson);
 *   const masters = trainer.findMasters('武藝', 80);
 *   const res = trainer.trainWithMaster(gameState, masters[0].id, '武藝');
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V7MasterTraining = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var ALL_SKILLS = [
    '武藝', '弓術', '砲術', '忍術', '馬術',
    '兵法', '算術', '交涉', '禮法', '醫術',
    '茶道', '鍛冶', '採礦', '採藥', '伐木', '漁獵', '開墾'
  ];

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function V7MasterTraining(charactersData) {
    this.characters = [];
    this.byId = {};
    if (charactersData) this.setCharacters(charactersData);
  }

  V7MasterTraining.prototype.setCharacters = function (data) {
    var list = (data && (data.characters || data.people)) || (Array.isArray(data) ? data : []);
    this.characters = list;
    this.byId = {};
    list.forEach(function (c) { this.byId[c.id] = c; }, this);
  };

  /**
   * 篩選某項技藝熟練度達標的名師，依熟練度由高到低排序。
   */
  V7MasterTraining.prototype.findMasters = function (skillName, minMasterSkill) {
    var threshold = minMasterSkill !== undefined ? minMasterSkill : 80;
    return this.characters
      .filter(function (c) {
        return c['技藝熟練'] && Number(c['技藝熟練'][skillName] || 0) >= threshold;
      })
      .sort(function (a, b) {
        return Number(b['技藝熟練'][skillName] || 0) - Number(a['技藝熟練'][skillName] || 0);
      })
      .map(function (c) {
        return {
          id: c.id,
          name: c.name,
          location: c['初始據點'] || '待確認',
          skillLevel: Number(c['技藝熟練'][skillName] || 0),
          signatureSkill: c['招牌技'] || null
        };
      });
  };

  /**
   * 依玩家目前該技藝熟練度計算拜師階段、所需好感度、學費與預期增幅。
   */
  V7MasterTraining.prototype.getTrainingTier = function (currentSkillLevel) {
    var lv = Number(currentSkillLevel || 0);
    if (lv < 40) return { tier: '入門指導', minAffinity: 10, goldCost: 40, baseGain: 12, canLearnSignature: false };
    if (lv < 70) return { tier: '進階實戰', minAffinity: 30, goldCost: 90, baseGain: 10, canLearnSignature: false };
    if (lv < 90) return { tier: '免許皆傳', minAffinity: 55, goldCost: 160, baseGain: 8, canLearnSignature: false };
    return { tier: '奧義傳授', minAffinity: 75, goldCost: 250, baseGain: 5, canLearnSignature: true };
  };

  /**
   * 檢查玩家是否可向指定名師拜師修練該技藝。
   */
  V7MasterTraining.prototype.canTrain = function (playerState, masterId, skillName) {
    if (!playerState) return { ok: false, reason: '缺少玩家狀態物件' };
    var master = this.byId[masterId];
    if (!master) return { ok: false, reason: '找不到指定名師：' + masterId };

    var masterSkill = Number((master['技藝熟練'] && master['技藝熟練'][skillName]) || 0);
    if (masterSkill < 75) {
      return { ok: false, reason: master.name + ' 的「' + skillName + '」熟練度不足（需 >= 75）' };
    }

    var playerSkill = Number((playerState.skills && playerState.skills[skillName]) || 0);
    var tier = this.getTrainingTier(playerSkill);
    var aff = Number((playerState.affinity && playerState.affinity[masterId]) || 0);

    if (aff < tier.minAffinity) {
      return {
        ok: false,
        reason: '與 ' + master.name + ' 好感度不足（需要 ' + tier.minAffinity + '，目前 ' + aff + '）',
        tier: tier
      };
    }
    if (Number(playerState.gold || 0) < tier.goldCost) {
      return {
        ok: false,
        reason: '學費不足（需要 ' + tier.goldCost + ' 貫，目前 ' + (playerState.gold || 0) + ' 貫）',
        tier: tier
      };
    }
    return { ok: true, master: master, masterSkill: masterSkill, playerSkill: playerSkill, tier: tier };
  };

  /**
   * 執行一次拜師修練：扣學費、提升技藝與相關屬性、增加師徒好感，若達奧義階段則習得招牌技。
   */
  V7MasterTraining.prototype.trainWithMaster = function (playerState, masterId, skillName) {
    var check = this.canTrain(playerState, masterId, skillName);
    if (!check.ok) return check;

    var master = check.master;
    var tier = check.tier;
    if (!playerState.skills) playerState.skills = {};
    if (!playerState.affinity) playerState.affinity = {};
    if (!playerState.learnedSkills) playerState.learnedSkills = [];

    playerState.gold -= tier.goldCost;
    // 不可超過名師本身熟練度上限（若名師 95 則最多練到 95，奧義階段可至 100）
    var cap = tier.canLearnSignature ? 100 : Math.min(100, check.masterSkill);
    var bonus = check.masterSkill >= 90 ? 2 : 0;
    var newSkill = clamp(check.playerSkill + tier.baseGain + bonus, 0, cap);
    var actualGain = newSkill - check.playerSkill;
    playerState.skills[skillName] = newSkill;
    playerState.affinity[masterId] = clamp((playerState.affinity[masterId] || 0) + 5, 0, 100);

    // 同步微幅提升對應大屬性
    if (playerState.stats) {
      if (['武藝', '弓術', '砲術', '忍術', '馬術'].indexOf(skillName) !== -1) {
        playerState.stats['武藝'] = clamp((playerState.stats['武藝'] || 0) + 4, 0, 100);
      } else if (['算術', '交涉', '採礦', '鍛冶'].indexOf(skillName) !== -1) {
        playerState.stats['商才'] = clamp((playerState.stats['商才'] || 0) + 4, 0, 100);
      } else {
        playerState.stats['名望'] = clamp((playerState.stats['名望'] || 0) + 4, 0, 100);
      }
    }

    var learnedSignature = null;
    if (tier.canLearnSignature && master['招牌技'] && master['招牌技'].name) {
      var already = playerState.learnedSkills.some(function (s) { return s.name === master['招牌技'].name; });
      if (!already) {
        learnedSignature = {
          name: master['招牌技'].name,
          rarity: master['招牌技'].rarity || 'R',
          效果: master['招牌技']['效果'] || '',
          masterId: master.id,
          masterName: master.name
        };
        playerState.learnedSkills.push(learnedSignature);
      }
    }

    var msg = '向「' + master.name + '」拜師進行【' + tier.tier + '・' + skillName + '】，熟練度 +' + actualGain + '（目前 ' + newSkill + '）';
    if (learnedSignature) {
      msg += '，並獲傳授招牌奧義【' + learnedSignature.name + '（' + learnedSignature.rarity + '）】！';
    }
    if (Array.isArray(playerState.logs)) playerState.logs.unshift(msg);

    return {
      ok: true,
      tier: tier.tier,
      skillName: skillName,
      gain: actualGain,
      newSkillLevel: newSkill,
      learnedSignature: learnedSignature,
      message: msg
    };
  };

  V7MasterTraining.ALL_SKILLS = ALL_SKILLS;
  return V7MasterTraining;
});
