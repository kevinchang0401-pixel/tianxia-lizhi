/**
 * ============================================================================
 * 《天下立志傳》v7 戰國人物與裝備匯入整合模組 — v7/js/v7_data_importer.js
 * ============================================================================
 * 任務單號：CMD-230 第4批（CMD-220 第1項：匯入 CMD-218 戰國人物能力與裝備 JSON）
 * 依賴檔案：
 *   - v7/data/characters.json（或 CMD-218 v7_sengoku_people.json）
 *   - v7/data/items.json（或 CMD-218 v7_equipment.json）
 *
 * 規範宣告：
 *   - 純原生 JavaScript，零外部套件，可單獨載入不報錯，完全不動 v6 任何檔案。
 *   - 提供：
 *     1. 統一匯入 characters.json / v7_sengoku_people.json 與 items.json / v7_equipment.json。
 *     2. 舊版 1～10 能力自動換算為 v7 1～100（缺少外交時以政治與魅力平均推算）。
 *     3. 17 項技藝四大分類（武藝／學識／雅藝／生活採集）查詢與平均計算。
 *     4. 裝備依部位（武器／防具／飾品）、稀有度（N/R/SR/UR）篩選與對人／對妖加成計算。
 *
 * 基本用法（瀏覽器）：
 *   const db = new window.V7DataImporter();
 *   await db.loadAll('./data');
 *   const nobunaga = db.getCharacter('sg_001');
 *   const weapons = db.filterItems({ slot: '武器', rarity: 'UR' });
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V7DataImporter = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var SKILL_GROUPS = {
    武藝: ['武藝', '弓術', '砲術', '忍術', '馬術'],
    學識: ['兵法', '算術', '交涉', '禮法', '醫術'],
    雅藝: ['茶道', '鍛冶'],
    生活採集: ['採礦', '採藥', '伐木', '漁獵', '開墾']
  };

  function clamp100(n) {
    var v = Number(n);
    if (!isFinite(v)) return 50;
    return Math.max(1, Math.min(100, Math.round(v)));
  }

  /**
   * 規格相容轉換：若來源為舊版 1～10 分制則自動乘 10；缺少外交則以 (政治+魅力)/2 推算。
   */
  function normalizeCharacter(raw) {
    var coreKeys = ['統御', '武力', '智力', '政治', '魅力'];
    var maxCore = 0;
    coreKeys.forEach(function (k) {
      if (Number(raw[k]) > maxCore) maxCore = Number(raw[k]);
    });
    var scale = maxCore > 0 && maxCore <= 10 ? 10 : 1;

    var pol = clamp100((raw['政治'] !== undefined ? raw['政治'] : 50) * scale);
    var cha = clamp100((raw['魅力'] !== undefined ? raw['魅力'] : 50) * scale);
    var dip = raw['外交'] !== undefined
      ? clamp100(raw['外交'] * scale)
      : Math.round((pol + cha) / 2);

    return {
      id: raw.id,
      name: raw.name,
      tag: raw.tag || '待確認',
      統御: clamp100((raw['統御'] !== undefined ? raw['統御'] : 50) * scale),
      武力: clamp100((raw['武力'] !== undefined ? raw['武力'] : 50) * scale),
      智力: clamp100((raw['智力'] !== undefined ? raw['智力'] : 50) * scale),
      政治: pol,
      外交: dip,
      魅力: cha,
      技藝熟練: raw['技藝熟練'] || {},
      招牌技: raw['招牌技'] || { name: '待確認', rarity: 'N', 效果: '待確認' },
      初始據點: raw['初始據點'] || '待確認',
      art: raw.art || '待確認',
      world: raw.world || '戰國'
    };
  }

  function normalizeItem(raw) {
    return {
      id: raw.id,
      name: raw.name,
      部位: raw['部位'] || '飾品',
      rarity: raw.rarity || 'N',
      基本值: Number(raw['基本值'] || 0),
      '對人加成%': Number(raw['對人加成%'] || 0),
      '對妖加成%': Number(raw['對妖加成%'] || 0),
      取得方式: raw['取得方式'] || '待確認',
      說明: raw['說明'] || '',
      價格: Number(raw['價格'] || 200)
    };
  }

  function V7DataImporter() {
    this.characters = [];
    this.charactersById = {};
    this.items = [];
    this.itemsById = {};
  }

  V7DataImporter.prototype.importBundle = function (charsJson, itemsJson) {
    var charArr = (charsJson && (charsJson.characters || charsJson.people)) || (Array.isArray(charsJson) ? charsJson : []);
    var itemArr = (itemsJson && (itemsJson.items || itemsJson.equipment)) || (Array.isArray(itemsJson) ? itemsJson : []);

    this.characters = charArr.map(normalizeCharacter);
    this.charactersById = {};
    this.characters.forEach(function (c) { this.charactersById[c.id] = c; }, this);

    this.items = itemArr.map(normalizeItem);
    this.itemsById = {};
    this.items.forEach(function (it) { this.itemsById[it.id] = it; }, this);

    return {
      characterCount: this.characters.length,
      itemCount: this.items.length
    };
  };

  V7DataImporter.prototype.loadAll = async function (basePath) {
    var prefix = (basePath || './data').replace(/\/+$/, '');
    if (typeof fetch !== 'function') {
      throw new Error('目前環境不支援 fetch，請改用 importBundle(charsJson, itemsJson)。');
    }
    var pair = await Promise.all([
      fetch(prefix + '/characters.json').then(function (r) { return r.json(); }),
      fetch(prefix + '/items.json').then(function (r) { return r.json(); })
    ]);
    return this.importBundle(pair[0], pair[1]);
  };

  V7DataImporter.prototype.getCharacter = function (idOrName) {
    if (this.charactersById[idOrName]) return this.charactersById[idOrName];
    return this.characters.find(function (c) { return c.name === idOrName; }) || null;
  };

  V7DataImporter.prototype.getCharactersByLocation = function (locationName) {
    return this.characters.filter(function (c) { return c['初始據點'] === locationName; });
  };

  V7DataImporter.prototype.getSkillGroupSummary = function (charIdOrName) {
    var ch = this.getCharacter(charIdOrName);
    if (!ch) return null;
    var skills = ch['技藝熟練'] || {};
    var out = {};
    Object.keys(SKILL_GROUPS).forEach(function (groupName) {
      var list = SKILL_GROUPS[groupName];
      var sum = 0;
      list.forEach(function (sk) { sum += Number(skills[sk] || 0); });
      out[groupName] = Math.round(sum / list.length);
    });
    return out;
  };

  V7DataImporter.prototype.filterItems = function (criteria) {
    var c = criteria || {};
    return this.items.filter(function (it) {
      if (c.slot && it['部位'] !== c.slot) return false;
      if (c.rarity && it.rarity !== c.rarity) return false;
      if (c.maxPrice !== undefined && it['價格'] > c.maxPrice) return false;
      return true;
    });
  };

  /**
   * 計算多件裝備對「人」或「妖」的總有效數值（依 CMD-217/220 裝備公式）。
   */
  V7DataImporter.prototype.calcEquipmentPower = function (itemIds, targetType) {
    var mode = targetType === 'yokai' ? '對妖加成%' : '對人加成%';
    var baseTotal = 0;
    var bonusPct = 0;
    (itemIds || []).forEach(function (id) {
      var it = this.itemsById[id];
      if (!it) return;
      baseTotal += it['基本值'];
      bonusPct += it[mode];
    }, this);
    return {
      targetType: targetType === 'yokai' ? '對妖' : '對人',
      baseTotal: baseTotal,
      bonusPct: bonusPct,
      effectivePower: Math.round(baseTotal * (1 + bonusPct / 100))
    };
  };

  V7DataImporter.SKILL_GROUPS = SKILL_GROUPS;
  return V7DataImporter;
});
