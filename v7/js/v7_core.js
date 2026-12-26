/**
 * ============================================================================
 * 《天下立志傳》v7 核心引擎 — v7/js/v7_core.js
 * ============================================================================
 * 任務單號：CMD-230 第2批（CMD-217 階段4 最小可玩版核心）
 * 依賴檔案（同 repo 路徑，請置於 v7/data/）：
 *   1. v7/data/characters.json
 *   2. v7/data/locations.json
 *   3. v7/data/events.json
 *   4. v7/data/actions.json
 *   5. v7/data/endings.json
 *   6. v7/data/items.json
 *
 * 規範宣告：
 *   - 純原生 JavaScript（零外部套件），可於瀏覽器 (<script src="js/v7_core.js">)
 *     或 Node.js (require('./v7_core.js')) 單獨載入不報錯。
 *   - 絕不修改 v6 任何檔案或 v6 的 localStorage key（本檔使用 tx7_save_v1）。
 *
 * 基本用法（瀏覽器）：
 *   const game = new window.V7Core();
 *   await game.loadData('./data');
 *   game.newGame({ playerName: '織田家新參武士', startLocationId: 'loc_kiyosu' });
 *   const res = game.performAction('act_train');       // 修行（推進 1 個月）
 *   if (res.pendingEvent) game.resolveEvent(0);        // 處理觸發事件選項 0
 *   game.saveToStorage();                              // 存入 localStorage
 *   game.loadFromStorage();                            // 從 localStorage 讀檔
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V7Core = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var SAVE_KEY = 'tx7_save_v1';
  var SAVE_VERSION = 'v7.0';

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // v7.3 成長放慢：數值越高越難漲（約 27 個月專心才到 85），至少 +1
  function grow(cur, base) {
    if (base <= 0) return base;
    var v = base * 0.5 * (100 - cur) / 100, n = Math.floor(v); return n + (Math.random() < v - n ? 1 : 0); // v7.40：越接近頂點越常毫無寸進
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function V7Core() {
    this.data = {
      characters: [],
      locations: [],
      events: [],
      actions: [],
      endings: [],
      items: [],
      maxMonths: 36
    };
    this.state = null;
    this.loaded = false;
  }

  /**
   * 從指定路徑（預設 './data'）非同步載入第 1 批 6 份 JSON。
   */
  V7Core.prototype.loadData = async function (basePath) {
    var prefix = (basePath || './data').replace(/\/+$/, '');
    var files = [
      'characters.json',
      'locations.json',
      'events.json',
      'actions.json',
      'endings.json',
      'items.json'
    ];
    if (typeof fetch !== 'function') {
      throw new Error('目前環境不支援 fetch，請改用 initData(dataBundle) 載入資料。');
    }
    var responses = await Promise.all(
      files.map(function (name) {
        return fetch(prefix + '/' + name).then(function (r) {
          if (!r.ok) {
            throw new Error('載入失敗：' + prefix + '/' + name + ' (HTTP ' + r.status + ')');
          }
          return r.json();
        });
      })
    );
    return this.initData({
      characters: responses[0],
      locations: responses[1],
      events: responses[2],
      actions: responses[3],
      endings: responses[4],
      items: responses[5]
    });
  };

  /**
   * 直接注入預載的 6 份 JSON 物件（方便離線測試或 Node.js 環境）。
   */
  V7Core.prototype.initData = function (bundle) {
    if (!bundle) throw new Error('initData 需要傳入資料物件');
    this.data.characters = (bundle.characters && bundle.characters.characters) || bundle.characters || [];
    this.data.locations = (bundle.locations && bundle.locations.locations) || bundle.locations || [];
    this.data.events = (bundle.events && bundle.events.events) || bundle.events || [];
    this.data.actions = (bundle.actions && bundle.actions.actions) || bundle.actions || [];
    this.data.endings = (bundle.endings && bundle.endings.endings) || bundle.endings || [];
    this.data.maxMonths = (bundle.endings && bundle.endings.maxMonths) || 36;
    this.data.items = (bundle.items && bundle.items.items) || bundle.items || [];
    this.loaded = true;
    return this.data;
  };

  /**
   * 建立新遊戲存檔狀態：1 位主角、1 初始據點（預設清洲城）、5+ 名尾張周邊 NPC 好感度初始化。
   */
  V7Core.prototype.newGame = function (options) {
    if (!this.loaded) {
      throw new Error('請先呼叫 loadData() 或 initData() 再開始新遊戲。');
    }
    var opts = options || {};
    var startLoc = this.getLocationById(opts.startLocationId || 'loc_kiyosu') || this.data.locations[0];
    var starterNpcIds = ['sg_001', 'sg_019', 'sg_035', 'sg_008', 'sg_016', 'sg_024'];
    var affinity = {};
    starterNpcIds.forEach(function (id) {
      affinity[id] = 15;
    });

    this.state = {
      version: SAVE_VERSION,
      playerName: opts.playerName || '無名浪人',
      scenario: opts.scenario || '亂世',
      year: 1560,
      month: 1,
      turn: 1,
      locationId: startLoc ? startLoc.id : 'loc_kiyosu',
      gold: 300,
      stats: {
        武藝: 15,
        商才: 15,
        名望: 15
      },
      skills: {
        武藝: 20,
        兵法: 15,
        算術: 20,
        交涉: 15,
        禮法: 15,
        茶道: 10
      },
      affinity: affinity,
      inventory: [],
      flags: {},
      triggeredEvents: [],
      pendingEventId: null,
      ending: null,
      logs: ['1560年1月：' + (opts.playerName || '無名浪人') + '踏上了亂世之路。']
    };
    return this.getState();
  };

  V7Core.prototype.getState = function () {
    return this.state ? deepClone(this.state) : null;
  };

  V7Core.prototype.getLocationById = function (locId) {
    return this.data.locations.find(function (l) { return l.id === locId; }) || null;
  };

  V7Core.prototype.getCharacterById = function (charId) {
    return this.data.characters.find(function (c) { return c.id === charId; }) || null;
  };

  V7Core.prototype.getActionById = function (actionId) {
    return this.data.actions.find(function (a) { return a.id === actionId; }) || null;
  };

  /**
   * 移動至尾張其他據點（不消耗月份，方便玩家依加成規劃行動）。
   */
  V7Core.prototype.moveTo = function (locationId) {
    if (!this.state) throw new Error('尚未開局');
    if (this.state.ending) return { ok: false, message: '遊戲已達成結局，無法移動。' };
    var loc = this.getLocationById(locationId);
    if (!loc) return { ok: false, message: '找不到指定據點：' + locationId };
    this.state.locationId = loc.id;
    this._pushLog('移動至「' + loc.name + '」（' + loc.type + '）。');
    return { ok: true, location: loc, state: this.getState() };
  };

  /**
   * 執行核心三行動（act_train 修行 / act_trade 經商 / act_bond 結緣），
   * 自動套用據點加成、推進 1 個月、檢查事件觸發與結局判定。
   */
  V7Core.prototype.performAction = function (actionId, targetNpcId) {
    if (!this.state) throw new Error('尚未開局');
    if (this.state.ending) {
      return { ok: false, message: '已達成結局：' + this.state.ending.name, state: this.getState() };
    }
    if (this.state.pendingEventId) {
      return { ok: false, message: '尚有待處理事件，請先呼叫 resolveEvent(choiceIndex)。', state: this.getState() };
    }

    // v7.27：結緣對象要和所在世界一致（在中原只能拜訪三國人物，反之亦然）
    if (actionId === 'act_bond' && typeof window !== 'undefined' && window.V7World && (!targetNpcId || !window.V7World.same(targetNpcId)) && (targetNpcId || window.V7World.inCn())) {
      return { ok: false, message: '這裡還沒有可拜訪的人。先在城下町點名人搭話，結識後就能拜訪。', state: this.getState() };
    }
    var action = this.getActionById(actionId);
    if (!action) {
      return { ok: false, message: '無效行動：' + actionId };
    }
    if (this.state.gold < (action.goldCost || 0)) {
      return { ok: false, message: '貫高不足（需要 ' + action.goldCost + ' 貫）。' };
    }

    var loc = this.getLocationById(this.state.locationId);
    var mult = (loc && loc.bonuses && loc.bonuses[action.name]) ? loc.bonuses[action.name] : 1.0;

    // 扣除費用
    this.state.gold -= (action.goldCost || 0);

    // 套用 3 大屬性與金錢成長
    var gains = action.baseGains || {};
    var summaryParts = [];
    ['武藝', '商才', '名望'].forEach(function (key) {
      if (gains[key]) {
        var delta = grow(this.state.stats[key], gains[key] * mult * 0.5);
        this.state.stats[key] = clamp(this.state.stats[key] + delta, 0, 100);
        summaryParts.push((key === '武藝' ? '武名' : key) + ' +' + delta);
      }
    }, this);

    if (gains.gold) {
      var goldDelta = Math.round((gains.gold * mult + this.state.stats.商才 * 2) * 0.22);
      this.state.gold += goldDelta;
      summaryParts.push('金錢 +' + goldDelta + ' 貫');
    }

    // 技藝熟練成長
    var skillGrowth = action.skillGrowth || {};
    Object.keys(skillGrowth).forEach(function (sk) {
      var inc = grow(this.state.skills[sk] || 0, skillGrowth[sk] * mult);
      this.state.skills[sk] = clamp((this.state.skills[sk] || 0) + inc, 0, 100);
    }, this);

    // 結緣目標 NPC 好感度成長
    var bondedNpc = null;
    if (gains.affinity) {
      var npcId = targetNpcId || (loc && loc.npcs && loc.npcs[0]) || 'sg_001';
      var affDelta = Math.round(gains.affinity * mult * 0.6);
      this.state.affinity[npcId] = clamp((this.state.affinity[npcId] || 0) + affDelta, 0, 100);
      bondedNpc = this.getCharacterById(npcId);
      summaryParts.push((bondedNpc ? bondedNpc.name : npcId) + ' 好感 +' + affDelta);
    }

    var dateLabel = this.state.year + '年' + this.state.month + '月';
    this._pushLog(dateLabel + ' 於' + (loc ? loc.name : '') + '執行【' + action.name + '】：' + summaryParts.join('、') + '。');

    // 推進月份
    this.advanceDays(10 * (action.timeCostMonths || 1));

    // 檢查是否觸發戰國事件
    var evt = this._checkEventTrigger();
    if (evt) {
      this.state.pendingEventId = evt.id;
    }

    // 檢查結局（若無待處理事件則立即判定）
    var ending = null;
    if (!evt) {
      ending = this.checkEnding();
    }

    return {
      ok: true,
      action: action.name,
      summary: summaryParts.join('、'),
      pendingEvent: evt || null,
      ending: ending || null,
      state: this.getState()
    };
  };

  /**
   * 結算目前待處理事件的玩家選項。
   */
  V7Core.prototype.resolveEvent = function (choiceIndex) {
    if (!this.state || !this.state.pendingEventId) {
      return { ok: false, message: '目前沒有待處理事件。' };
    }
    var evtId = this.state.pendingEventId;
    var evt = this.data.events.find(function (e) { return e.id === evtId; });
    if (!evt) {
      this.state.pendingEventId = null;
      return { ok: false, message: '找不到事件資料：' + evtId };
    }
    var choice = evt.choices[choiceIndex];
    if (!choice) {
      return { ok: false, message: '無效的事件選項索引：' + choiceIndex };
    }

    var eff = choice.effects || {};
    ['武藝', '商才', '名望'].forEach(function (k) {
      if (typeof eff[k] === 'number') {
        var d = eff[k] > 0 ? grow(this.state.stats[k], eff[k]) : eff[k];
        this.state.stats[k] = clamp(this.state.stats[k] + d, 0, 100);
      }
    }, this);
    if (typeof eff.gold === 'number') {
      this.state.gold = Math.max(0, this.state.gold + eff.gold);
    }
    if (eff.affinity && typeof eff.affinity === 'object') {
      Object.keys(eff.affinity).forEach(function (npcId) {
        this.state.affinity[npcId] = clamp((this.state.affinity[npcId] || 0) + eff.affinity[npcId], 0, 100);
      }, this);
    }
    if (eff.flag) {
      this.state.flags[eff.flag] = true;
    }

    this.state.triggeredEvents.push(evt.id);
    this.state.pendingEventId = null;
    this._pushLog('【事件：' + evt.title + '】選擇「' + choice.label + '」→ ' + choice.resultText);

    var ending = this.checkEnding();
    return {
      ok: true,
      eventTitle: evt.title,
      resultText: choice.resultText,
      ending: ending || null,
      state: this.getState()
    };
  };

  /**
   * 判定是否達成劍聖／豪商／城主結局，或屆滿 36 個月觸發亂世浪人結局。
   */
  /**
   * v7.3：讓拜師、仕官、經商店舖、結緣、茶會、武道大會等模組直接改動目前狀態。
   * fn(state) 回傳模組結果；months>0 時推進月份並檢查事件與結局。
   */
  V7Core.prototype.runSystem = function (fn, months) {
    if (!this.state) throw new Error('尚未開局');
    if (this.state.ending) return { ok: false, message: '已達成結局：' + this.state.ending.name };
    if (this.state.pendingEventId) return { ok: false, message: '請先處理事件。' };
    var res = fn(this.state) || {};
    var st = this.state;
    Object.keys(st.stats).forEach(function (k) { st.stats[k] = clamp(Math.round(st.stats[k]), 0, 100); });
    Object.keys(st.skills).forEach(function (k) { st.skills[k] = clamp(Math.round(st.skills[k]), 0, 100); });
    Object.keys(st.affinity).forEach(function (k) { st.affinity[k] = clamp(Math.round(st.affinity[k]), 0, 100); });
    if (res.ok !== false && months > 0) {
      this.advanceDays(months * 10);
      var evt = this._checkEventTrigger();
      if (evt) st.pendingEventId = evt.id; else this.checkEnding();
    }
    return res;
  };

  V7Core.prototype.checkEnding = function () {
    if (!this.state) return null;
    if (this.state.ending) return this.state.ending;

    var sorted = this.data.endings.slice().sort(function (a, b) {
      return (a.priority || 99) - (b.priority || 99);
    });

    var s = this.state;
    var affVals = Object.keys(s.affinity).map(function (k) { return s.affinity[k]; });
    var maxAff = affVals.length ? Math.max.apply(null, affVals) : 0;
    var bondedCount = affVals.filter(function (v) { return v >= 60; }).length;

    for (var i = 0; i < sorted.length; i++) {
      var end = sorted[i];
      var req = end.requirements || {};
      var pass = true;
      if (req.武藝 && s.stats.武藝 < req.武藝) pass = false;
      if (req.商才 && s.stats.商才 < req.商才) pass = false;
      if (req.名望 && s.stats.名望 < req.名望) pass = false;
      if (req.gold && s.gold < req.gold) pass = false;
      if (req.minSwordSkill && (s.skills.武藝 || 0) < req.minSwordSkill) pass = false;
      if (req.maxAffinity && maxAff < req.maxAffinity) pass = false;
      if (req.bondedCount && bondedCount < req.bondedCount) pass = false;
      if (req.monthReached) pass = false; // v7.40：不再三年到期就結束

      if (pass) {
        this.addFeat(end);
      }
    }
    return null;
  };

  V7Core.prototype._advanceMonth = function (months) {
    var m = months || 1;
    this.state.turn += m;
    this.state.month += m;
    while (this.state.month > 12) {
      this.state.month -= 12;
      this.state.year += 1;
    }
  };

  /**
   * v7.40：以「日」計時。一次活動 10 日，滿 30 日才換月（日數和大地圖旅行共用 flags.travelDays）。
   */
  V7Core.prototype.advanceDays = function (days) {
    var f = this.state.flags, tot = (f.travelDays || 0) + Math.round(days || 0);
    f.travelDays = tot % 30;
    for (var m = Math.floor(tot / 30); m > 0; m--) this._advanceMonth(1);
  };

  /** v7.40：達成某條出路只是「功名」，可以繼續玩；要不要就此隱退由玩家決定（state.ending 只在隱退時寫入）。 */
  V7Core.prototype.addFeat = function (end) {
    var f = this.state.flags; f.feats = f.feats || [];
    if (f.feats.some(function (x) { return x.id === end.id; })) return false;
    f.feats.push({ id: end.id, name: end.name, path: end.path, summary: end.summary, y: this.state.year, m: this.state.month });
    f.featNew = end.id; this._pushLog('★ 功成名就【' + end.name + '】！' + end.summary); return true;
  };

  V7Core.prototype._checkEventTrigger = function () {
    var s = this.state;
    // v7.26：人在中原時不觸發日本（尾張）事件；事件可標 land:'cn' 才會在中原出現。回日本後照常觸發。
    var kq = (typeof window !== 'undefined' && window.V7Map && window.V7Map.kuni) ? window.V7Map.kuni() : null;
    var inCn = !!(kq && kq.land === 'cn');
    for (var i = 0; i < this.data.events.length; i++) {
      var evt = this.data.events[i];
      if (s.triggeredEvents.indexOf(evt.id) !== -1) continue;
      if ((evt.land === 'cn') !== inCn) continue;
      if (!inCn && kq && kq.i !== (evt.kuni || 0)) continue; // 事件都發生在尾張（或事件自己標的國），人在別國不觸發
      var c = evt.conditions || {};
      if (c.years && s.flags && s.flags.y0 && (s.year < c.years[0] || s.year > c.years[1])) continue; // 照年代開局時，過了那個年代就不會發生
      if (c.notHero && s.hero && c.notHero.indexOf(s.hero.cid) >= 0) continue; // 自己就是事件裡的對手戲，不能跟自己演
      if (c.minMonth && s.turn < c.minMonth) continue;
      if (c.locationId && s.locationId !== c.locationId) continue;
      if (c.minStats) {
        var ok = true;
        Object.keys(c.minStats).forEach(function (k) {
          if ((s.stats[k] || 0) < c.minStats[k]) ok = false;
        });
        if (!ok) continue;
      }
      return evt;
    }
    return null;
  };

  V7Core.prototype._pushLog = function (text) {
    this.state.logs.unshift(text);
    if (this.state.logs.length > 40) {
      this.state.logs.length = 40;
    }
  };

  /**
   * 存入 localStorage（可傳入自訂 storage 物件以利無頭測試）。
   */
  V7Core.prototype.saveToStorage = function (customStorage) {
    if (!this.state) return { ok: false, message: '無進行中進度可存檔。' };
    var store = customStorage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return { ok: false, message: '目前環境不支援 localStorage。' };
    try {
      var payload = JSON.stringify({
        savedAt: new Date().toISOString(),
        version: SAVE_VERSION,
        state: this.state
      });
      store.setItem(SAVE_KEY, payload);
      this._pushLog('已將進度儲存至本機存檔。');
      return { ok: true, key: SAVE_KEY };
    } catch (err) {
      return { ok: false, message: '存檔失敗：' + err.message };
    }
  };

  /**
   * 從 localStorage 讀取存檔。
   */
  V7Core.prototype.loadFromStorage = function (customStorage) {
    var store = customStorage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return { ok: false, message: '目前環境不支援 localStorage。' };
    try {
      var raw = store.getItem(SAVE_KEY);
      if (!raw) return { ok: false, message: '找不到 v7 存檔紀錄。' };
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.state) return { ok: false, message: '存檔格式損毀。' };
      this.state = parsed.state;
      return { ok: true, savedAt: parsed.savedAt, state: this.getState() };
    } catch (err) {
      return { ok: false, message: '讀檔失敗：' + err.message };
    }
  };

  V7Core.SAVE_KEY = SAVE_KEY;
  return V7Core;
});

/* v7.27：同一世界篩選（人在中原只列三國人物，在日本只列戰國人物）。給結緣、茶會、同行等名單共用。 */
(function () {
  if (typeof window === 'undefined') return;
  function inCn() { var k = window.V7Map && window.V7Map.kuni && window.V7Map.kuni(); return !!(k && k.land === 'cn'); }
  // 三國人物的 id 一律是 sk_ 開頭（v7.20 起），也接受人物物件（看 world 欄）
  function same(x) { if (window.V7Hero && V7Hero.cid() && V7Hero.cid() === ((x && x.id) || x)) return false; var sk = (x && typeof x === 'object') ? (x.world === '三國' || /^sk_/.test(x.id || '')) : /^sk_/.test(String(x)); return inCn() ? sk : !sk; }
  window.V7World = { inCn: inCn, same: same, filterIds: function (ids) { return (ids || []).filter(same); } };
})();
