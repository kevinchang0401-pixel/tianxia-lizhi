/**
 * ============================================================================
 * 《天下立志傳》v7 好感、結緣與結婚模組 — v7/js/v7_relationship.js
 * ============================================================================
 * 任務單號：CMD-230 第8批（CMD-220 第5項：好感、結緣、結婚）
 * 依賴檔案：
 *   - 無強制外部依賴，可單獨載入不報錯；可配合 v7/data/characters.json 與 v7/js/v7_core.js 使用。
 *
 * 規範宣告：
 *   - 純原生 JavaScript，零外部套件，完全不動 v6 任何檔案。
 *   - 關係階段（0～100 好感度）：
 *     0~19 陌生 → 20~39 相識 → 40~59 友善 → 60~79 知己（可結義／結緣）→ 80~100 摯友／可求婚成親
 *   - 核心功能：
 *     1. 送禮（giveGift）：依禮品價值與角色標籤偏好增加好感。
 *     2. 談心切磋（talk）：免費互動微幅增進好感與名望。
 *     3. 結緣結義（formBond）：好感 >= 60 可締結「莫逆之交／結緣」取得協力加成（最多 5 位）。
 *     4. 求婚成親（proposeMarriage）：好感 >= 85 且名望 >= 40 可結為連理（唯一配偶），獲得每月名望與士氣庇護。
 *
 * 基本用法（瀏覽器）：
 *   const rel = new window.V7Relationship();
 *   rel.giveGift(gameState, 'sg_006', { name: '南蠻玻璃瓶', value: 180 });
 *   rel.formBond(gameState, 'sg_006', '濃姬');
 *   rel.proposeMarriage(gameState, 'sg_006', '濃姬');
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V7Relationship = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // 已有家室的人：[配偶, 成親那年]。配偶過世，或玩家就是那位配偶，才能提親
  var WED = { sg_020: ['sg_019', 1561], sg_150: ['sg_016', 1558], sg_047: ['sg_056', 1589], sg_117: ['sg_116', 1578], sg_406: ['sg_088', 1579], sg_407: ['sg_089', 1564], sg_103: ['sg_102', 1581], sk_129: ['sk_128', 0], sk_073: ['sk_004', 0] };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function ensureRelState(playerState) {
    if (!playerState.affinity) playerState.affinity = {};
    if (!playerState.relationships) {
      playerState.relationships = {
        bondedIds: [],
        spouseId: null,
        spouseName: null
      };
    }
    return playerState.relationships;
  }

  function V7Relationship() {}

  V7Relationship.prototype.getAffinityStage = function (score) {
    var s = Number(score || 0);
    if (s >= 85) return '生死至交（可成親）';
    if (s >= 60) return '知己（可結緣）';
    if (s >= 40) return '友善';
    if (s >= 20) return '相識';
    return '陌生';
  };

  /**
   * 贈送禮品提升指定 NPC 好感度。
   */
  V7Relationship.prototype.giveGift = function (playerState, npcId, gift, npcName) {
    ensureRelState(playerState);
    var g = gift || { name: '名茶禮盒', value: 80 };
    var cost = Math.max(10, Number(g.value || 80));
    if (Number(playerState.gold || 0) < cost) {
      return { ok: false, message: '貫高不足，無法購置禮品（需要 ' + cost + ' 貫）。' };
    }
    // 同一個人一個月收兩份禮就好，再多是負擔
    playerState.flags = playerState.flags || {};
    var gm = playerState.flags.giftM = playerState.flags.giftM || {}, now = playerState.year * 12 + playerState.month, got = gm[npcId];
    if (!got || got[0] !== now) got = gm[npcId] = [now, 0];
    if (got[1] >= 2) return { ok: false, message: (npcName || npcId) + '連忙搖手：「這個月已經收了您兩份禮，再收就說不過去了。」（下個月再來）' };
    got[1]++;
    playerState.gold -= cost;
    var gain = clamp(Math.round(cost / 15) + 4, 5, 22);
    playerState.affinity[npcId] = clamp((playerState.affinity[npcId] || 0) + gain, 0, 100);
    var label = npcName || npcId;
    var msg = '贈送「' + g.name + '」予 ' + label + '，好感度 +' + gain + '（目前 ' + playerState.affinity[npcId] + '・' + this.getAffinityStage(playerState.affinity[npcId]) + '）。';
    if (Array.isArray(playerState.logs)) playerState.logs.unshift(msg);
    return { ok: true, gain: gain, affinity: playerState.affinity[npcId], stage: this.getAffinityStage(playerState.affinity[npcId]), message: msg };
  };

  /**
   * 談心互動（免費用，依禮法與交涉微幅提升好感）。
   */
  V7Relationship.prototype.talk = function (playerState, npcId, npcName) {
    ensureRelState(playerState);
    var skills = playerState.skills || {};
    var bonus = Math.floor(((skills['禮法'] || 0) + (skills['交涉'] || 0)) / 40);
    var gain = 6 + bonus;
    playerState.affinity[npcId] = clamp((playerState.affinity[npcId] || 0) + gain, 0, 100);
    var msg = '與 ' + (npcName || npcId) + ' 把酒言歡，好感度 +' + gain + '（目前 ' + playerState.affinity[npcId] + '）。';
    if (Array.isArray(playerState.logs)) playerState.logs.unshift(msg);
    return { ok: true, gain: gain, affinity: playerState.affinity[npcId], message: msg };
  };

  /**
   * 締結莫逆之交（好感 >= 60，最多 5 位）。
   */
  V7Relationship.prototype.formBond = function (playerState, npcId, npcName) {
    var rel = ensureRelState(playerState);
    if (rel.bondedIds.indexOf(npcId) !== -1) {
      return { ok: false, message: '已與 ' + (npcName || npcId) + ' 結緣。' };
    }
    if (rel.bondedIds.length >= 5) {
      return { ok: false, message: '結緣摯友已達上限（5 位）。' };
    }
    var aff = Number(playerState.affinity[npcId] || 0);
    if (aff < 60) {
      return { ok: false, message: '好感度不足（結緣需 >= 60，目前 ' + aff + '）。' };
    }
    rel.bondedIds.push(npcId);
    if (playerState.stats) {
      playerState.stats['名望'] = clamp((playerState.stats['名望'] || 0) + 5, 0, 100);
    }
    var msg = '★ 與 ' + (npcName || npcId) + ' 正式結緣為知己！（名望 +5，目前結緣 ' + rel.bondedIds.length + ' 人）';
    if (Array.isArray(playerState.logs)) playerState.logs.unshift(msg);
    return { ok: true, bondedIds: rel.bondedIds.slice(), message: msg };
  };

  /**
   * 求婚成親（好感 >= 85、名望 >= 40、聘禮 200 貫，唯一配偶）。
   */
  V7Relationship.prototype.proposeMarriage = function (playerState, npcId, npcName) {
    var rel = ensureRelState(playerState);
    if (rel.spouseId) {
      return { ok: false, message: '已與 ' + rel.spouseName + ' 成親，不可重婚。' };
    }
    var wed = WED[npcId], dead = (playerState.flags && playerState.flags.dead) || {};
    if (wed && !dead[wed[0]] && playerState.year >= wed[1] && (playerState.hero || {}).cid !== wed[0]) return { ok: false, message: (npcName || npcId) + '已經有家室了。' };
    var tw = window.V7En && V7En.wed ? V7En.wed(npcId, playerState.year, dead) : [];
    if (tw.length && tw.indexOf((playerState.hero || {}).cid) < 0) return { ok: false, message: (npcName || npcId) + '已經有家室了。' };
    var aff = Number(playerState.affinity[npcId] || 0);
    var fame = Number((playerState.stats && playerState.stats['名望']) || 0);
    if (aff < 85) return { ok: false, message: '好感度不足（成親需 >= 85，目前 ' + aff + '）。' };
    if (fame < 40) return { ok: false, message: '名望不足（成親需 >= 40，目前 ' + fame + '）。' };
    if (Number(playerState.gold || 0) < 200) return { ok: false, message: '聘禮不足（需 200 貫）。' };

    playerState.gold -= 200;
    rel.spouseId = npcId;
    rel.spouseName = npcName || npcId;
    if (rel.bondedIds.indexOf(npcId) === -1 && rel.bondedIds.length < 5) {
      rel.bondedIds.push(npcId);
    }
    if (playerState.stats) {
      playerState.stats['名望'] = clamp(fame + 10, 0, 100);
    }
    if (!playerState.flags) playerState.flags = {};
    playerState.flags.isMarried = true;

    var msg = '★ 喜結良緣！你與 ' + rel.spouseName + ' 正式成親，親友和同僚都來祝賀（名望 +10）！';
    if (Array.isArray(playerState.logs)) playerState.logs.unshift(msg);
    return { ok: true, spouseId: rel.spouseId, spouseName: rel.spouseName, message: msg };
  };

  return V7Relationship;
});
