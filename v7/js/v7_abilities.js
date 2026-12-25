/* v7.4 能力與技藝系統（v7.7：技藝資質改由相關天生能力決定，成長＝資質×隨機運氣）（kevin 2026-12-20 指示）
 * 六維能力：統御、武力、智力、政治、外交、魅力（1～100）。天生值決定起點與成長快慢，之後可訓練提高。
 * 技藝：每項有天生資質 A／B／C（成長快慢），以 Lv0～Lv5 顯示。
 *   一般人上限 Lv4（熟練 89）；領悟「特殊技」後可到 Lv5（熟練 100）。
 * 依賴：v7_core.js（V7Core）。純原生 JS，只包住 V7Core 原型，不改 v6。
 * 存檔：寫在 state.abil / state.apt / state.sp，一起存進 tx7_save_v1。
 */
(function () {
  'use strict';
  var Core = window.V7Core;
  if (!Core) return;

  var STATS = ['統御', '武力', '智力', '政治', '外交', '魅力'];
  var SKILLS = ['武藝', '弓術', '砲術', '忍術', '馬術', '兵法', '算術', '交涉', '禮法', '茶道'];
  var LVT = [10, 30, 50, 70, 90];            // Lv1～Lv5 的熟練門檻
  var CAP_NORMAL = 89, CAP_SPECIAL = 100;
  var APT = { A: 1.3, B: 1.0, C: 0.75 };
  // 技藝練到會一起帶動的能力
  var LINK = { 武藝: '武力', 弓術: '武力', 忍術: '智力', 馬術: '統御', 砲術: '智力', 兵法: '統御', 算術: '智力', 交涉: '外交', 禮法: '政治', 茶道: '魅力' };
  // 特殊技（原創命名）：領悟後該技藝上限提高到 Lv5
  var SPECIAL = { 武藝: '無影一閃', 忍術: '月影無痕', 弓術: '百步穿楊', 馬術: '人馬一體', 砲術: '連環齊射', 兵法: '神機妙算', 算術: '千金一算', 交涉: '舌戰群雄', 禮法: '天下典範', 茶道: '一期一會' };
  // 三條行動順便鍛鍊的能力
  var ACT = {
    act_train: { 武力: 5, 統御: 2, 智力: 1 },
    act_trade: { 智力: 3, 政治: 2, 魅力: 3 },
    act_bond: { 外交: 5, 魅力: 3, 政治: 2 }
  };

  // v7.7 kevin 12/20：學技能主要看人物相關的天生能力（原人物資質）＋隨機運氣，不玩迷你遊戲
  var REL = { 武藝: ['武力'], 忍術: ['智力', '武力'], 弓術: ['武力', '智力'], 馬術: ['統御', '武力'], 砲術: ['智力', '武力'],
    兵法: ['統御', '智力'], 算術: ['智力', '政治'], 交涉: ['外交', '魅力'], 禮法: ['政治', '魅力'], 茶道: ['魅力', '智力'],
    醫術: ['智力'], 鍛冶: ['武力', '智力'], 採礦: ['武力'], 採藥: ['智力'], 伐木: ['武力'], 漁獵: ['武力'], 開墾: ['政治'] };
  function aptF(st, sk) {
    var ks = REL[sk] || ['智力'], b = st.born || {}, a = st.abil || {};
    var rel = ks.reduce(function (t, k) { return t + ((b[k] || 40) * 0.7 + (a[k] || b[k] || 40) * 0.3); }, 0) / ks.length;
    return Math.max(0.6, Math.min(1.8, rel / 40));
  }
  function luck() { return 0.7 + Math.random() * 0.6; }
  function aptLetter(f) { return f >= 1.2 ? 'A' : (f >= 0.92 ? 'B' : 'C'); }
  function deriveApt(st) { st.apt = st.apt || {}; SKILLS.forEach(function (s) { st.apt[s] = aptLetter(aptF(st, s)); }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function lv(v) { var n = 0; for (var i = 0; i < LVT.length; i++) if (v >= LVT[i]) n = i + 1; return n; }
  function cap(st, sk) { return st.sp && st.sp[sk] ? CAP_SPECIAL : CAP_NORMAL; }

  // 能力成長：天生高者成長快；越高越難漲
  function statGain(st, k, base) {
    var born = st.born[k] || 40, cur = st.abil[k] || 0;
    var f = 0.6 + born / 100;
    var inc = Math.max(1, Math.round(base * (100 - cur) / 100 * f * 0.75));
    if (cur >= 85 && Math.random() > 0.3) inc = 0;
    st.abil[k] = clamp(cur + inc, 0, 100);
    return inc;
  }

  // v7.80 戰鬥技能與原作一樣是四種：舊存檔的劍術、槍術合併成武藝（取高者），沒有忍術的補上；足輕一級併入足輕組頭
  function migrate(st) {
    if (!st) return st;
    var k = st.skills || (st.skills = {}), p = st.sp || {};
    if (k.劍術 != null || k.槍術 != null) { k.武藝 = Math.max(k.武藝 || 0, k.劍術 || 0, k.槍術 || 0); delete k.劍術; delete k.槍術; }
    if (p.劍術 || p.槍術) p.武藝 = true; delete p.劍術; delete p.槍術;
    if (st.apt) { delete st.apt.劍術; delete st.apt.槍術; }
    if (k.忍術 == null) k.忍術 = Math.round((k.馬術 || 0) * 0.5);
    if (window.V7RankPromotion) V7RankPromotion.migrate(st);
    return st;
  }
  function ensure(st) {
    if (!st || st.abil) return st;
    // 舊存檔：以現有武藝／商才／名望推算六維，資質全部 B
    var m = st.stats || {};
    st.born = { 統御: 40, 武力: 35 + Math.round((m.武藝 || 15) / 3), 智力: 40, 政治: 40, 外交: 40, 魅力: 40 };
    st.abil = JSON.parse(JSON.stringify(st.born));
    deriveApt(st);
    st.sp = {};
    return st;
  }

  function roll(st) {
    var born = {}, pick = STATS[rnd(STATS.length)], weak = STATS[rnd(STATS.length)];
    STATS.forEach(function (k) { born[k] = 28 + rnd(23) + (k === pick ? 14 : 0) - (k === weak && k !== pick ? 6 : 0); });
    st.born = born; st.abil = JSON.parse(JSON.stringify(born));
    deriveApt(st);
    st.sp = {};
    st.talent = pick;
    SKILLS.forEach(function (s) { if (st.skills[s] == null) st.skills[s] = Math.round(4 * APT[st.apt[s]]); });
  }

  // 包住 newGame / loadFromStorage：確保有六維資料
  var _new = Core.prototype.newGame;
  Core.prototype.newGame = function (o) { var r = _new.call(this, o); roll(this.state); return this.getState() || r; };
  var _load = Core.prototype.loadFromStorage;
  Core.prototype.loadFromStorage = function (s) {
    var r = _load.call(this, s);
    if (r && r.ok) { migrate(this.state); ensure(this.state); deriveApt(this.state); SKILLS.forEach(function (k) { if (this.state.skills[k] == null) this.state.skills[k] = 0; }, this); }
    return r;
  };

  // 技藝成長：依資質倍率調整，並套上 Lv4／Lv5 上限
  function adjust(core, before) {
    var st = ensure(core.state); if (!st || core._abNoAdj) return '';
    var notes = [], seen = {};
    SKILLS.concat(Object.keys(st.skills)).forEach(function (k) {
      if (seen[k]) return; seen[k] = 1;
      if (before[k] == null || st.skills[k] == null) return;
      var inc = st.skills[k] - before[k], c = cap(st, k);
      if (inc > 0) {
        var f = aptF(st, k), l = luck(), a = f * l;
        st.skills[k] = before[k] + Math.max(1, Math.round(inc * a));
        notes.push(k + '實得 +' + (st.skills[k] - before[k]) + '（資質×' + f.toFixed(2) + '・運氣×' + l.toFixed(2) + '）');
        if (LINK[k]) statGain(st, LINK[k], Math.min(3, 1 + inc / 4));
      }
      if (st.skills[k] > c) st.skills[k] = Math.max(before[k], c);
    });
    return notes.length ? '技藝：' + notes.slice(0, 3).join('、') : '';
  }
  var _perf = Core.prototype.performAction;
  Core.prototype.performAction = function (id, npc) {
    if (!this.state) return _perf.call(this, id, npc);
    var before = JSON.parse(JSON.stringify(ensure(this.state).skills));
    var res = _perf.call(this, id, npc);
    if (res && res.ok) {
      var note = adjust(this, before);
      if (note && this.state.logs && this.state.logs.length) this.state.logs[0] += '　' + note;
      var g = ACT[id];
      if (g) for (var k in g) statGain(this.state, k, g[k]);
    }
    return res;
  };
  var _run = Core.prototype.runSystem;
  Core.prototype.runSystem = function (fn, months) {
    if (!this.state) return _run.call(this, fn, months);
    var before = JSON.parse(JSON.stringify(ensure(this.state).skills));
    var self = this;
    return _run.call(this, function (s) { var r = fn(s); var note = adjust(self, before); if (note && r && r.ok !== false) { r.message = (r.message || '') + '　' + note; if (s.logs) s.logs.unshift(note); } return r; }, months);
  };

  // ---- 專修與領悟特殊技（給面板用）----
  var API = {
    STATS: STATS, SKILLS: SKILLS, LINK: LINK, SPECIAL: SPECIAL, lv: lv, cap: cap,
    train: function (core, sk) {
      var out = core.runSystem(function (s) {
        ensure(s);
        if (s.gold < 20) return { ok: false, message: '貫高不足（專修需要 20 貫）。' };
        if (s.skills[sk] >= cap(s, sk)) return { ok: false, message: sk + '已到 Lv' + lv(cap(s, sk)) + ' 上限' + (SPECIAL[sk] ? '，領悟特殊技「' + SPECIAL[sk] + '」才能再提升。' : '。') };
        s.gold -= 20;
        var f = aptF(s, sk), l = luck(), cur = s.skills[sk] || 0, before = lv(cur);
        var inc = Math.max(1, Math.round(7 * (100 - cur) / 100 * f * l * 1.2));
        core._abNoAdj = true;
        s.skills[sk] = clamp(cur + inc, 0, cap(s, sk));
        var si = statGain(s, LINK[sk], 3);
        var lvUp = lv(s.skills[sk]) > before ? '，升到 Lv' + lv(s.skills[sk]) + '！' : '。';
        if (s.logs) s.logs.unshift('專修' + sk + '：熟練 +' + inc + '（資質×' + f.toFixed(2) + '・運氣×' + l.toFixed(2) + '）');
        return { ok: true, message: '專修' + sk + '：熟練 +' + inc + '（資質×' + f.toFixed(2) + '，看' + (REL[sk] || []).join('、') + '；運氣×' + l.toFixed(2) + '）、' + LINK[sk] + ' +' + si + lvUp };
      }, 1);
      core._abNoAdj = false;
      return out;
    },
    awaken: function (core, sk) {
      return core.runSystem(function (s) {
        ensure(s);
        if (s.sp[sk]) return { ok: false, message: '已領悟「' + SPECIAL[sk] + '」。' };
        if ((s.skills[sk] || 0) < 85) return { ok: false, message: sk + '需達熟練 85（接近 Lv4 滿）才能領悟。' };
        if ((s.abil[LINK[sk]] || 0) < 70) return { ok: false, message: LINK[sk] + '需達 70 以上。' };
        if (s.gold < 300) return { ok: false, message: '貫高不足（閉關領悟需要 300 貫）。' };
        s.gold -= 300; s.sp[sk] = true;
        return { ok: true, message: '閉關十日，領悟特殊技「' + SPECIAL[sk] + '」！' + sk + '上限提升到 Lv5。' };
      }, 1);
    },
    // 畫面
    draw: function (core, render) {
      var box = document.getElementById('abil-panel'); if (!box) return;
      var st = core.state; if (!st) return; ensure(st);
      var locked = !!(st.pendingEventId || st.ending);
      var h = '<div class="ab-sec">六維能力（天生 → 現在）' + (st.talent ? '　天賦特長：' + st.talent : '') + '</div><div class="ab-grid">';
      STATS.forEach(function (k) {
        var b = st.born[k], c = st.abil[k];
        h += '<div class="ab-stat"><b>' + k + '</b> ' + c + '<span class="ab-born">天生 ' + b + '</span><div class="ab-bar"><i style="width:' + c + '%"></i><u style="left:' + b + '%"></u></div></div>';
      });
      h += '</div><div class="ab-sec">技藝（Lv 上限：一般 4，領悟特殊技 5）</div>';
      SKILLS.forEach(function (k) {
        var v = st.skills[k] || 0, L = lv(v), c = cap(st, k), ap = st.apt[k] || 'B';
        var dots = ''; for (var i = 1; i <= 5; i++) dots += '<span class="ab-dot' + (i <= L ? ' on' : '') + (i === 5 && !st.sp[k] ? ' lock' : '') + '"></span>';
        h += '<div class="ab-row"><div class="ab-name"><b>' + k + '</b> <span class="ab-apt ab-' + ap + '">資質' + ap + '</span> ' + dots + ' <small>Lv' + L + '・' + v + '/' + c + (st.sp[k] ? '・特殊技「' + SPECIAL[k] + '」' : '') + '</small></div>' +
          '<div class="ab-btns"><button data-act="t" data-k="' + k + '"' + (locked ? ' disabled' : '') + '>專修（20貫）</button>' +
          (!st.sp[k] && v >= 85 ? '<button data-act="a" data-k="' + k + '"' + (locked ? ' disabled' : '') + '>領悟特殊技（300貫）</button>' : '') + '</div></div>';
      });
      h += '<p class="ab-note" id="ab-msg"></p>';
      box.innerHTML = h;
      box.onclick = function (e) {
        var b = e.target.closest && e.target.closest('button[data-act]'); if (!b || b.disabled) return;
        var r = b.getAttribute('data-act') === 't' ? API.train(core, b.getAttribute('data-k')) : API.awaken(core, b.getAttribute('data-k'));
        var m = r && r.message; render();
        var el = document.getElementById('ab-msg'); if (el && m) el.textContent = m;
      };
    }
  };
  window.V7Abil = API;
})();
