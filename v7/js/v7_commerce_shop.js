/**
 * ============================================================================
 * 《天下立志傳》v7 經商與城下町店舖模組 — v7/js/v7_commerce_shop.js
 * ============================================================================
 * 任務單號：CMD-230 第7批（CMD-220 第4項：經商與城下町店舖）
 * 依賴檔案：
 *   - v7/data/items.json（60 件裝備資料庫，含部位、稀有度、價格）
 *   - v7/data/locations.json（尾張 5 據點）
 *   - 可選配合：v7/js/v7_core.js（傳入 playerState 即可直接讀寫貫高、背包與特產庫存）
 *
 * 規範宣告：
 *   - 純原生 JavaScript，零外部套件，可單獨載入不報錯，完全不動 v6 任何檔案。
 *   - 核心功能：
 *     1. 尾張 5 據點特產行情表（隨月份與據點波動，實現買低賣高行商循環）。
 *     2. 城下町店舖（武具店／防具店／飾品店）：依玩家「算術＋交涉」熟練度提供議價折扣（最高 15%）。
 *     3. 買入／賣出裝備與特產，自動更新貫高、背包與商才熟練度。
 *
 * 基本用法（瀏覽器）：
 *   const shop = new window.V7CommerceShop(itemsJson);
 *   const quotes = shop.getSpecialtyMarket('loc_tsushima', 3);
 *   shop.buySpecialty(gameState, 'loc_tsushima', 'sp_silk', 2, 3);
 *   shop.buyEquipment(gameState, 'eq_001');
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V7CommerceShop = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var SPECIALTIES = [
    { id: 'sp_rice',    name: '尾張上米',   basePrice: 40,  origin: 'loc_kiyosu',   highDemand: 'loc_tsushima' },
    { id: 'sp_timber',  name: '木曾良杉',   basePrice: 65,  origin: 'loc_inuyama',  highDemand: 'loc_nagoya' },
    { id: 'sp_salt',    name: '三河海鹽',   basePrice: 50,  origin: 'loc_narumi',   highDemand: 'loc_inuyama' },
    { id: 'sp_silk',    name: '南蠻生絲',   basePrice: 120, origin: 'loc_tsushima', highDemand: 'loc_kiyosu' },
    { id: 'sp_pottery', name: '瀨戶茶器',   basePrice: 95,  origin: 'loc_nagoya',   highDemand: 'loc_tsushima' }
  ];

  function ensureCargo(playerState) {
    if (!playerState.cargo) playerState.cargo = {};
    if (!Array.isArray(playerState.inventory)) playerState.inventory = [];
    return playerState;
  }

  function calcNegotiationDiscount(playerState) {
    var skills = (playerState && playerState.skills) || {};
    var avg = (Number(skills['算術'] || 0) + Number(skills['交涉'] || 0)) / 2;
    return Math.min(0.15, Math.floor(avg / 20) * 0.03);
  }

  function V7CommerceShop(itemsData) {
    this.items = [];
    this.itemsById = {};
    if (itemsData) this.setItems(itemsData);
  }

  V7CommerceShop.prototype.setItems = function (data) {
    var arr = (data && (data.items || data.equipment)) || (Array.isArray(data) ? data : []);
    this.items = arr;
    this.itemsById = {};
    arr.forEach(function (it) { this.itemsById[it.id] = it; }, this);
  };

  /**
   * 取得指定據點與月份之特產買賣報價（決定性波動公式，便於重現與測試）。
   */
  V7CommerceShop.prototype.getSpecialtyMarket = function (locationId, monthNum) {
    var m = Number(monthNum || 1);
    return SPECIALTIES.map(function (sp, idx) {
      var wave = 1 + 0.12 * Math.sin((m + idx) * 1.1);
      var locFactor = 1.0;
      if (sp.origin === locationId) locFactor = 0.78;
      else if (sp.highDemand === locationId) locFactor = 1.32;
      var buyPrice = Math.max(10, Math.round(sp.basePrice * locFactor * wave));
      var sellPrice = Math.max(8, Math.round(buyPrice * 0.92));
      return {
        id: sp.id,
        name: sp.name,
        buyPrice: buyPrice,
        sellPrice: sellPrice,
        isOrigin: sp.origin === locationId,
        isHighDemand: sp.highDemand === locationId
      };
    });
  };

  V7CommerceShop.prototype.buySpecialty = function (playerState, locationId, specialtyId, qty, monthNum) {
    ensureCargo(playerState);
    var count = Math.max(1, Math.floor(Number(qty || 1)));
    var market = this.getSpecialtyMarket(locationId, monthNum);
    var quote = market.find(function (q) { return q.id === specialtyId; });
    if (!quote) return { ok: false, message: '找不到特產品：' + specialtyId };

    var discount = calcNegotiationDiscount(playerState);
    var unitPrice = Math.max(5, Math.round(quote.buyPrice * (1 - discount)));
    var totalCost = unitPrice * count;
    if (Number(playerState.gold || 0) < totalCost) {
      return { ok: false, message: '貫高不足（需要 ' + totalCost + ' 貫）。' };
    }
    playerState.gold -= totalCost;
    playerState.cargo[specialtyId] = (playerState.cargo[specialtyId] || 0) + count;
    var msg = '購入特產「' + quote.name + '」×' + count + '（共 ' + totalCost + ' 貫，議價折扣 ' + Math.round(discount * 100) + '%）。';
    if (Array.isArray(playerState.logs)) playerState.logs.unshift(msg);
    return { ok: true, totalCost: totalCost, unitPrice: unitPrice, message: msg };
  };

  V7CommerceShop.prototype.sellSpecialty = function (playerState, locationId, specialtyId, qty, monthNum) {
    ensureCargo(playerState);
    var owned = Number(playerState.cargo[specialtyId] || 0);
    var count = Math.min(owned, Math.max(1, Math.floor(Number(qty || 1))));
    if (count <= 0) return { ok: false, message: '目前沒有該特產庫存。' };

    var market = this.getSpecialtyMarket(locationId, monthNum);
    var quote = market.find(function (q) { return q.id === specialtyId; });
    if (!quote) return { ok: false, message: '找不到特產品：' + specialtyId };

    var bonus = calcNegotiationDiscount(playerState);
    var unitPrice = Math.round(quote.sellPrice * (1 + bonus));
    var revenue = unitPrice * count;
    playerState.cargo[specialtyId] = owned - count;
    playerState.gold = Number(playerState.gold || 0) + revenue;
    if (playerState.stats) {
      playerState.stats['商才'] = Math.min(100, (playerState.stats['商才'] || 0) + (quote.isHighDemand ? 3 : 1));
    }
    var msg = '售出特產「' + quote.name + '」×' + count + '，進帳 +' + revenue + ' 貫。';
    if (Array.isArray(playerState.logs)) playerState.logs.unshift(msg);
    return { ok: true, revenue: revenue, unitPrice: unitPrice, message: msg };
  };

  /**
   * 取得城下町店舖裝備清單（可依部位：武器／防具／飾品篩選）。
   */
  V7CommerceShop.prototype.listShopEquipment = function (slot) {
    return this.items.filter(function (it) {
      return !slot || it['部位'] === slot;
    });
  };

  V7CommerceShop.prototype.buyEquipment = function (playerState, itemId) {
    ensureCargo(playerState);
    var item = this.itemsById[itemId];
    if (!item) return { ok: false, message: '找不到裝備：' + itemId };
    var discount = calcNegotiationDiscount(playerState);
    var finalPrice = Math.max(10, Math.round(Number(item['價格'] || 200) * (1 - discount)));
    if (Number(playerState.gold || 0) < finalPrice) {
      return { ok: false, message: '貫高不足（需要 ' + finalPrice + ' 貫）。' };
    }
    playerState.gold -= finalPrice;
    playerState.inventory.push(item.id);
    var msg = '於城下町店舖購入【' + item.name + '（' + item['部位'] + '/' + item.rarity + '）】，花費 ' + finalPrice + ' 貫。';
    if (Array.isArray(playerState.logs)) playerState.logs.unshift(msg);
    return { ok: true, item: item, finalPrice: finalPrice, message: msg };
  };

  V7CommerceShop.prototype.sellEquipment = function (playerState, itemId) {
    ensureCargo(playerState);
    var idx = playerState.inventory.indexOf(itemId);
    if (idx === -1) return { ok: false, message: '背包中沒有此裝備。' };
    var item = this.itemsById[itemId];
    var refund = Math.round(Number((item && item['價格']) || 200) * 0.6);
    playerState.inventory.splice(idx, 1);
    playerState.gold = Number(playerState.gold || 0) + refund;
    var msg = '售出裝備【' + (item ? item.name : itemId) + '】，獲得 ' + refund + ' 貫。';
    if (Array.isArray(playerState.logs)) playerState.logs.unshift(msg);
    return { ok: true, refund: refund, message: msg };
  };

  V7CommerceShop.SPECIALTIES = SPECIALTIES;
  return V7CommerceShop;
});
