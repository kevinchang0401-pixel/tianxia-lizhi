/**
 * ============================================================================
 * 《天下立志傳》v7 裝備選單與對人／對妖加成模組 — v7/js/v7_equipment.js
 * ============================================================================
 * 任務單號：CMD-230 第11批（CMD-220 第8項：裝備選單與對人／對妖加成計算）
 * 依賴檔案：
 *   - v7/data/items.json（或 v7_equipment.json，共 60 件武器／防具／飾品）
 *   - 可選配合：v7/js/v7_core.js、v7/js/v7_ui_systems.js（v7.3 runSystem 面板接法）
 *
 * 規範宣告：
 *   - 純原生 JavaScript，零外部套件，可單獨載入不報錯，完全不動 v6 任何檔案。
 *   - 遵循 v7.3 面板契約：操作函式皆吃 state、回傳 { ok, message, ... }。
 *   - 核心功能：
 *     1. 管理「武器／防具／飾品」3 槽位穿戴、卸下與一鍵最佳裝備（綜合／對人／對妖）。
 *     2. 精準彙總裝備「基本值」、「對人加成%」、「對妖加成%」，換算玩家對人與對妖有效戰力。
 *     3. 提供靜態計算介面供武道大會（對人）與妖魔城討伐（對妖）直接調用。
 *
 * 基本用法（瀏覽器）：
 *   const eq = new window.V7Equipment(itemsJson);
 *   const res = eq.equipItem(gameState, 'eq_001'); // 回傳 { ok, message, summary }
 *   const bonus = eq.calculateBonuses(gameState);  // { baseValue, humanBonusPct, demonBonusPct, vsHumanPower, vsDemonPower }
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V7Equipment = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var SLOTS = ['武器', '防具', '飾品'];

  function extractItemList(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw.items)) return raw.items;
    if (Array.isArray(raw.equipment)) return raw.equipment;
    return [];
  }

  function normalizeItem(it) {
    if (!it || typeof it !== 'object') return null;
    return {
      id: String(it.id || ''),
      name: String(it.name || it.id || '無名裝備'),
      slot: it['部位'] || it.slot || '武器',
      rarity: it.rarity || 'N',
      baseValue: Number(it['基本值'] || it.baseValue || 0),
      humanBonusPct: Number(it['對人加成%'] || it.humanBonusPct || 0),
      demonBonusPct: Number(it['對妖加成%'] || it.demonBonusPct || 0),
      price: Number(it['價格'] || it.price || 0),
      obtain: it['取得方式'] || it.obtain || '',
      desc: it['說明'] || it.desc || ''
    };
  }

  function V7Equipment(itemsData) {
    var list = extractItemList(itemsData);
    this.catalog = [];
    this.byId = {};
    for (var i = 0; i < list.length; i++) {
      var norm = normalizeItem(list[i]);
      if (norm && norm.id) {
        this.catalog.push(norm);
        this.byId[norm.id] = norm;
      }
    }
  }

  V7Equipment.SLOTS = SLOTS;

  V7Equipment.prototype.ensureState = function (state) {
    if (!state) return null;
    if (!Array.isArray(state.inventory)) state.inventory = [];
    if (!state.equipped || typeof state.equipped !== 'object') {
      state.equipped = { '武器': null, '防具': null, '飾品': null };
    } else {
      for (var i = 0; i < SLOTS.length; i++) {
        if (typeof state.equipped[SLOTS[i]] === 'undefined') {
          state.equipped[SLOTS[i]] = null;
        }
      }
    }
    return state;
  };

  V7Equipment.prototype.resolveItem = function (itemOrId) {
    if (!itemOrId) return null;
    if (typeof itemOrId === 'string') {
      return this.byId[itemOrId] || null;
    }
    if (typeof itemOrId === 'object') {
      if (itemOrId.id && this.byId[itemOrId.id]) return this.byId[itemOrId.id];
      return normalizeItem(itemOrId);
    }
    return null;
  };

  V7Equipment.prototype.hasInInventory = function (state, itemId) {
    if (!state || !Array.isArray(state.inventory)) return false;
    for (var i = 0; i < state.inventory.length; i++) {
      var entry = state.inventory[i];
      var id = typeof entry === 'string' ? entry : (entry && entry.id);
      if (id === itemId) return true;
    }
    return false;
  };

  /**
   * 取得玩家持有裝備清單（可依部位篩選），附帶是否已裝備標記。
   */
  V7Equipment.prototype.getInventory = function (state, slotFilter) {
    this.ensureState(state);
    if (!state) return [];
    var seen = {};
    var out = [];
    for (var i = 0; i < state.inventory.length; i++) {
      var item = this.resolveItem(state.inventory[i]);
      if (!item || !item.id) continue;
      if (slotFilter && item.slot !== slotFilter) continue;
      if (!seen[item.id]) {
        seen[item.id] = {
          id: item.id,
          name: item.name,
          slot: item.slot,
          rarity: item.rarity,
          baseValue: item.baseValue,
          humanBonusPct: item.humanBonusPct,
          demonBonusPct: item.demonBonusPct,
          price: item.price,
          desc: item.desc,
          count: 1,
          isEquipped: state.equipped[item.slot] === item.id
        };
        out.push(seen[item.id]);
      } else {
        seen[item.id].count += 1;
      }
    }
    return out;
  };

  /**
   * 取得目前 3 槽位已穿戴的完整裝備物件。
   */
  V7Equipment.prototype.getEquipped = function (state) {
    this.ensureState(state);
    var res = { '武器': null, '防具': null, '飾品': null };
    if (!state) return res;
    for (var i = 0; i < SLOTS.length; i++) {
      var s = SLOTS[i];
      res[s] = this.resolveItem(state.equipped[s]);
    }
    return res;
  };

  /**
   * 彙總目前穿戴裝備的基本值、對人加成%、對妖加成%，以及有效戰力。
   */
  V7Equipment.prototype.calculateBonuses = function (state) {
    this.ensureState(state);
    var equipped = this.getEquipped(state);
    var totalBase = 0;
    var totalHumanPct = 0;
    var totalDemonPct = 0;
    var names = [];

    for (var i = 0; i < SLOTS.length; i++) {
      var it = equipped[SLOTS[i]];
      if (it) {
        totalBase += it.baseValue;
        totalHumanPct += it.humanBonusPct;
        totalDemonPct += it.demonBonusPct;
        names.push(SLOTS[i] + '：' + it.name);
      }
    }

    var martial = Number((state && state.stats && state.stats['武藝']) || 30);
    var rawPower = martial + totalBase;
    var vsHumanPower = Math.round(rawPower * (1 + totalHumanPct / 100));
    var vsDemonPower = Math.round(rawPower * (1 + totalDemonPct / 100));

    return {
      equipped: equipped,
      baseValue: totalBase,
      humanBonusPct: totalHumanPct,
      demonBonusPct: totalDemonPct,
      martial: martial,
      rawPower: rawPower,
      vsHumanPower: vsHumanPower,
      vsDemonPower: vsDemonPower,
      summaryText: (names.length ? names.join('／') : '尚未裝備') +
        '｜基本 +' + totalBase + '、對人 +' + totalHumanPct + '%（戰力 ' + vsHumanPower +
        '）、對妖 +' + totalDemonPct + '%（戰力 ' + vsDemonPower + '）'
    };
  };

  /**
   * 穿戴指定裝備（需已持有，或傳入 options.allowGrant=true 測試用）。
   */
  V7Equipment.prototype.equipItem = function (state, itemId, options) {
    if (!state) return { ok: false, message: '缺少玩家狀態物件' };
    this.ensureState(state);
    var opts = options || {};
    var item = this.resolveItem(itemId);
    if (!item) return { ok: false, message: '找不到裝備資料：' + itemId };

    if (!this.hasInInventory(state, item.id)) {
      if (opts.allowGrant) {
        state.inventory.push(item.id);
      } else {
        return { ok: false, message: '行囊中尚未持有「' + item.name + '」。' };
      }
    }

    var slot = SLOTS.indexOf(item.slot) >= 0 ? item.slot : '武器';
    state.equipped[slot] = item.id;
    var summary = this.calculateBonuses(state);
    var msg = '已裝備【' + slot + '】' + item.name + '（基本 +' + item.baseValue +
      '，對人 +' + item.humanBonusPct + '%，對妖 +' + item.demonBonusPct + '%）。';
    if (Array.isArray(state.logs)) state.logs.unshift(msg);

    return {
      ok: true,
      slot: slot,
      item: item,
      summary: summary,
      message: msg
    };
  };

  /**
   * 卸下指定部位裝備。
   */
  V7Equipment.prototype.unequipSlot = function (state, slot) {
    if (!state) return { ok: false, message: '缺少玩家狀態物件' };
    this.ensureState(state);
    if (SLOTS.indexOf(slot) < 0) {
      return { ok: false, message: '無效的裝備部位：' + slot };
    }
    var prevId = state.equipped[slot];
    if (!prevId) {
      return { ok: false, message: '【' + slot + '】目前未穿戴裝備。' };
    }
    var prev = this.resolveItem(prevId);
    state.equipped[slot] = null;
    var summary = this.calculateBonuses(state);
    var msg = '已卸下【' + slot + '】' + (prev ? prev.name : prevId) + '。';
    if (Array.isArray(state.logs)) state.logs.unshift(msg);

    return {
      ok: true,
      slot: slot,
      removed: prev,
      summary: summary,
      message: msg
    };
  };

  /**
   * 依戰場模式（balanced／human／demon）自動從行囊挑選各部位最強裝備。
   */
  V7Equipment.prototype.autoEquipBest = function (state, mode) {
    if (!state) return { ok: false, message: '缺少玩家狀態物件' };
    this.ensureState(state);
    var targetMode = mode || 'balanced';
    var owned = this.getInventory(state);
    if (owned.length === 0) {
      return { ok: false, message: '行囊中目前沒有任何可穿戴的裝備。' };
    }

    function score(it) {
      if (targetMode === 'human') return it.baseValue * (1 + it.humanBonusPct / 100) + it.humanBonusPct * 0.6;
      if (targetMode === 'demon') return it.baseValue * (1 + it.demonBonusPct / 100) + it.demonBonusPct * 0.6;
      return it.baseValue + (it.humanBonusPct + it.demonBonusPct) * 0.4;
    }

    var changed = [];
    for (var s = 0; s < SLOTS.length; s++) {
      var slot = SLOTS[s];
      var best = null;
      var bestScore = -1;
      for (var i = 0; i < owned.length; i++) {
        if (owned[i].slot !== slot) continue;
        var sc = score(owned[i]);
        if (sc > bestScore) {
          bestScore = sc;
          best = owned[i];
        }
      }
      if (best) {
        state.equipped[slot] = best.id;
        changed.push(slot + '：' + best.name);
      }
    }

    var summary = this.calculateBonuses(state);
    var modeLabel = targetMode === 'human' ? '對人特化' : (targetMode === 'demon' ? '對妖特化' : '綜合均衡');
    var msg = '已完成【' + modeLabel + '】一鍵換裝（' + changed.join('、') + '）；' +
      '對人戰力 ' + summary.vsHumanPower + '／對妖戰力 ' + summary.vsDemonPower + '。';
    if (Array.isArray(state.logs)) state.logs.unshift(msg);

    return {
      ok: true,
      mode: targetMode,
      equipped: summary.equipped,
      summary: summary,
      message: msg
    };
  };

  /**
   * 靜態便捷介面：供其他戰鬥模組直接取得玩家對人或對妖戰力。
   */
  V7Equipment.calcCombatPower = function (state, itemsData, targetType) {
    var helper = new V7Equipment(itemsData);
    var b = helper.calculateBonuses(state);
    return targetType === 'demon' ? b.vsDemonPower : b.vsHumanPower;
  };

  return V7Equipment;
});
