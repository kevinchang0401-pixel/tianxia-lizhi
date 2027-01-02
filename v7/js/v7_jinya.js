/*
 * js/v7_jinya.js：陣屋（玩家據點）與登用狀
 *
 * 引見只挑與玩家同一片土地的人：人物 world 為「三國」屬中國，其餘屬日本。
 */
(function () {
  'use strict';

  var G = null, R = null, landFn = function (c) { return c && c.world === '三國' ? 'cn' : 'jp'; };
  var ov = null, timer = null;
  var ui = { tab: 'tr', plot: 'nouka', who: 'player', ab: '統御', flip: null, msg: '', sig: '' };

  var HOUR = 3600000;
  var ABS = ['統御', '武力', '智力', '政治', '外交', '魅力'];
  var MINUTES = [1, 5, 15, 30, 60];
  var MAXLV = 5, MAXGUEST = 10, RUSH = 50;
  var TIER = [
    { n: '凡', c: '#8d8d8d' },
    { n: '良', c: '#3f8f4f' },
    { n: '名', c: '#2f6fd0' },
    { n: '傑', c: '#d99a12' }
  ];
  var ORDER = ['nouka', 'renpei', 'ichiba', 'shoin', 'baba', 'kyakusha'];
  var B = {
    nouka: { name: '農舍', roof: '#a8772f', ground: '#b9c77a', desc: '佃戶耕作，每月進帳 12 貫×級。' },
    renpei: { name: '練兵場', roof: '#8c3b32', ground: '#d2b48c', desc: '每月為當地領地添兵 20 人×級；當地非自領時改收 6 貫×級。' },
    ichiba: { name: '市集', roof: '#2f6f8f', ground: '#d8cfb4', desc: '商旅往來，每月進帳 15 貫×級。' },
    shoin: { name: '書院', roof: '#4b4f7a', ground: '#c3cfc0', desc: '靜心讀書，修業速度 +15%×級。' },
    baba: { name: '馬場', roof: '#6b5233', ground: '#c9b47f', desc: '馴養良駒，腳程加成 3%×級。' },
    kyakusha: { name: '客舍', roof: '#6d3d6d', ground: '#c9c3cf', desc: '款待旅人，每月有 20%×級 的機率得登用狀 1 張。' }
  };

  /* ---------- 通用工具 ---------- */
  function esc(v) {
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function int(v, lo, hi) {
    v = Math.floor(Number(v));
    if (!isFinite(v)) v = lo;
    return Math.max(lo, Math.min(hi, v));
  }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function gold(s) { return Number(s && s.gold) || 0; }
  function log(t) {
    try { if (G && G._pushLog) G._pushLog(t); } catch (e) { /* 紀錄失敗不影響遊戲 */ }
  }
  function toast(t) {
    ui.msg = t;
    if (ov) {
      var m = ov.querySelector('#jy-msg');
      if (m) m.innerHTML = t;
    }
    try { if (window.V7Hyojo && window.V7Hyojo.toast) window.V7Hyojo.toast(t); } catch (e) { /* 忽略 */ }
  }
  function redraw() {
    try { if (typeof R === 'function') R(); } catch (e) { /* 忽略 */ }
  }
  function getChar(id) {
    try { return (G && G.getCharacterById && G.getCharacterById(id)) || null; } catch (e) { return null; }
  }
  function heroName() {
    try { return (window.V7Hero && window.V7Hero.name && window.V7Hero.name()) || '自己'; } catch (e) { return '自己'; }
  }
  function charName(id) {
    var c = getChar(id);
    return c && c.name ? c.name : '無名之士';
  }
  function retList(s) {
    var r = s && s.flags && s.flags.ret;
    return r && Array.isArray(r.list) ? r.list : [];
  }
  function findRet(s, id) {
    return retList(s).filter(function (x) { return x && String(x.id) === String(id); })[0] || null;
  }

  /* ---------- 存檔狀態 ---------- */
  function st(s) {
    if (!s) s = {};
    if (!s.flags) s.flags = {};
    var j = s.flags.jy;
    if (!j || typeof j !== 'object') j = s.flags.jy = {};
    j.k = (j.k === null || j.k === undefined || !isFinite(Number(j.k))) ? null : Number(j.k);
    if (!j.b || typeof j.b !== 'object') j.b = {};
    ORDER.forEach(function (f) { j.b[f] = int(j.b[f], 0, MAXLV); });
    if (!j.job || !has(B, j.job.f) || !isFinite(j.job.end) || j.b[j.job.f] >= MAXLV) j.job = null;
    if (!j.tr || j.tr.who === undefined || j.tr.who === null || ABS.indexOf(j.tr.ab) < 0 || !isFinite(j.tr.t0)) j.tr = null;
    j.tix = int(j.tix, 0, 999999);
    j.pity = int(j.pity, 0, 999999);
    var seen = [];
    j.guest = (Array.isArray(j.guest) ? j.guest : []).filter(function (id) {
      if (id === null || id === undefined || seen.indexOf(String(id)) >= 0) return false;
      seen.push(String(id));
      return true;
    }).slice(0, MAXGUEST);
    return j;
  }

  /* ---------- 國與遷移 ---------- */
  function kuniInfo(k) {
    var V = window.V7Kuni;
    return (V && V.K && V.K.by && V.K.by[k]) || null;
  }
  function kuniName(k) {
    var i = kuniInfo(k);
    return i ? i.n + (i.castle ? '・' + i.castle : '') : '第 ' + k + ' 國';
  }
  function isMine(s, k) {
    if (s && s.flags && s.flags.conq && s.flags.conq[k]) return true;
    try {
      var V = window.V7Kuni;
      return !!(V && V.owner && V.owner(s, k) === -1);
    } catch (e) { return false; }
  }

  function can(s, k) {
    if (!s || k === null || k === undefined || !isFinite(Number(k))) return { ok: false, why: '查無此國' };
    k = Number(k);
    if (s.ending) return { ok: false, why: '故事已經落幕' };
    var V = window.V7Kuni;
    if (V && V.K && V.K.by && !V.K.by[k]) return { ok: false, why: '查無此國' };
    if (st(s).k === k) return { ok: false, why: '陣屋已在此地' };
    if (isMine(s, k)) return { ok: true, why: '自家領地' };
    var lordLand = false;
    try {
      if (V && V.myFac && V.owner) {
        var f = V.myFac(s);
        lordLand = typeof f === 'number' && f >= 0 && V.owner(s, k) === f;
      }
    } catch (e) { lordLand = false; }
    if (!lordLand) return { ok: false, why: '只能設在自家領地或主家領地' };
    if (Number((s.flags && s.flags.kuni) || 0) !== k) return { ok: false, why: '主家領地須親自到當地' };
    return { ok: true, why: '主家領地' };
  }

  function move(s, k) {
    var c = can(s, k);
    if (!c.ok) return c;
    var j = st(s);
    var first = j.k === null;
    var cost = first ? 200 : 300;
    if (gold(s) < cost) return { ok: false, why: '資金不足，需要 ' + cost + ' 貫' };
    s.gold = gold(s) - cost;
    j.k = Number(k);
    var t = (first ? '在' : '將陣屋遷至') + esc(kuniName(j.k)) + (first ? '設立陣屋' : '') + '，花費 ' + cost + ' 貫。';
    log(t);
    toast(t);
    if (first) give(s, 3, '開設陣屋');
    return { ok: true, why: t, cost: cost };
  }

  /* ---------- 建造 ---------- */
  function buildCost(lv) { return 80 * (lv + 1); }

  function build(s, f) {
    if (!s || s.ending || !has(B, f)) return false;
    var j = st(s);
    if (j.k === null) { toast('請先在「遷移」分頁設立陣屋。'); return false; }
    if (j.job) { toast('工匠正忙，一次只能蓋一項。'); return false; }
    var lv = j.b[f];
    if (lv >= MAXLV) { toast('此設施已是最高級。'); return false; }
    var cost = buildCost(lv);
    if (gold(s) < cost) { toast('資金不足，需要 ' + cost + ' 貫。'); return false; }
    s.gold = gold(s) - cost;
    j.job = { f: f, end: Date.now() + MINUTES[lv] * 60000 };
    log('陣屋動工：' + B[f].name + '（第 ' + (lv + 1) + ' 級），花費 ' + cost + ' 貫。');
    toast(B[f].name + '動工了，約 ' + MINUTES[lv] + ' 分鐘後完成。');
    return true;
  }

  function finishJob(j) {
    var f = j.job.f;
    j.b[f] = Math.min(MAXLV, j.b[f] + 1);
    j.job = null;
    var t = '陣屋的' + B[f].name + '完工，升為第 ' + j.b[f] + ' 級。';
    log(t);
    toast(t);
    return f;
  }

  function rush(s) {
    if (!s || s.ending) return false;
    var j = st(s);
    if (!j.job) return false;
    if (gold(s) < RUSH) { toast('資金不足，趕工需要 ' + RUSH + ' 貫。'); return false; }
    s.gold = gold(s) - RUSH;
    log('請工匠趕工，花費 ' + RUSH + ' 貫。');
    finishJob(j);
    return true;
  }

  function settle(s, now) {
    var out = { done: null };
    if (!s) return out;
    var j = st(s);
    now = isFinite(now) ? Number(now) : Date.now();
    if (j.job) {
      var dur = MINUTES[j.b[j.job.f]] * 60000;
      if (j.job.end - now > dur) j.job.end = now + dur; /* 時鐘倒退：已過時間視為 0 */
      if (now >= j.job.end) out.done = finishJob(j);
    }
    if (j.tr) {
      if (j.tr.t0 > now) j.tr.t0 = now;
      if (j.tr.who !== 'player' && !findRet(s, j.tr.who)) j.tr = null;
    }
    if (G && G.getCharacterById) {
      j.guest = j.guest.filter(function (id) { return !!getChar(id) && !findRet(s, id) && !isTaken(s, id); });
    }
    return out;
  }

  /* ---------- 修業 ---------- */
  function trainInfo(s, now) {
    var j = st(s);
    if (!j.tr) return null;
    var ms = Math.max(0, Math.min(now - j.tr.t0, 8 * HOUR));
    var pts = Math.floor(ms / HOUR * (1 + 0.15 * j.b.shoin));
    var gain = 0, before = 0, r;
    if (j.tr.who === 'player') {
      before = Number(s.abil && s.abil[j.tr.ab]) || 0;
      var v = before, left = pts;
      while (v < 100) {
        var need = v >= 90 ? 6 : 2;
        if (left < need) break;
        left -= need;
        v = Math.min(100, v + 1);
      }
      gain = s.abil ? v - before : 0;
    } else {
      r = findRet(s, j.tr.who);
      before = r ? Number(r.loy) || 0 : 0;
      gain = r ? Math.max(0, Math.min(100, before + pts) - before) : 0;
    }
    return { ms: ms, pts: pts, gain: gain, before: before };
  }

  function startTrain(s, who, ab) {
    if (!s || s.ending || ABS.indexOf(ab) < 0) return false;
    var j = st(s);
    if (j.k === null) { toast('請先設立陣屋。'); return false; }
    if (j.tr) { toast('已有人在修業中。'); return false; }
    var id = 'player';
    if (who !== 'player') {
      var r = findRet(s, who);
      if (!r) { toast('查無此家臣。'); return false; }
      id = r.id;
    }
    j.tr = { who: id, ab: ab, t0: Date.now() };
    toast(esc(id === 'player' ? heroName() : charName(id)) + '開始修業。');
    return true;
  }

  function durText(ms) {
    var m = Math.floor(ms / 60000);
    return Math.floor(m / 60) + ' 小時 ' + (m % 60) + ' 分';
  }

  function collect(s) {
    if (!s || s.ending) return false;
    settle(s, Date.now());
    var j = st(s);
    if (!j.tr) return false;
    var tr = j.tr, info = trainInfo(s, Date.now()), t;
    if (tr.who === 'player') {
      if (info.gain > 0) s.abil[tr.ab] = info.before + info.gain;
      t = esc(heroName()) + '修業了 ' + durText(info.ms) + '，' + tr.ab + ' +' + info.gain + '。';
    } else {
      var r = findRet(s, tr.who);
      if (r && info.gain > 0) r.loy = info.before + info.gain;
      t = esc(charName(tr.who)) + '修業了 ' + durText(info.ms) + '，忠誠 +' + info.gain + '。';
    }
    j.tr = null;
    log(t);
    toast(t);
    return true;
  }

  /* ---------- 每月收益 ---------- */
  function month(s) {
    if (!s || s.ending) return;
    settle(s, Date.now());
    var j = st(s);
    if (j.k === null) return;
    var money = j.b.nouka * 12 + j.b.ichiba * 15, men = 0;
    if (j.b.renpei > 0) {
      var dom = null;
      if (isMine(s, j.k)) {
        try { dom = window.V7Naisei && window.V7Naisei.dom ? window.V7Naisei.dom(s, j.k) : null; } catch (e) { dom = null; }
      }
      if (dom) {
        men = j.b.renpei * 20;
        dom.t = (Number(dom.t) || 0) + men;
      } else {
        money += j.b.renpei * 6;
      }
    }
    if (money > 0) s.gold = gold(s) + money;
    if (money > 0 || men > 0) {
      log('陣屋收益：' + (money > 0 ? money + ' 貫' : '') + (money > 0 && men > 0 ? '、' : '') + (men > 0 ? '新兵 ' + men + ' 人' : '') + '。');
    }
    if (j.b.kyakusha > 0 && Math.random() < 0.2 * j.b.kyakusha) give(s, 1, '客舍旅人相贈');
  }

  function speed(s) {
    if (!s) return 0;
    return Math.min(0.15, Math.max(0, st(s).b.baba * 0.03));
  }

  function give(s, n, why) {
    n = Math.floor(Number(n));
    if (!s || !isFinite(n) || n <= 0) return 0;
    var j = st(s);
    j.tix += n;
    var t = '獲得登用狀 ' + n + ' 張' + (why ? '（' + esc(why) + '）' : '') + '。';
    log(t);
    toast(t);
    return n;
  }

  /* ---------- 引見與延攬 ---------- */
  function isTaken(s, id) {
    try { return !!(window.V7Kuni && window.V7Kuni.taken && window.V7Kuni.taken(s, id)); } catch (e) { return false; }
  }
  function hasLord(c) {
    try {
      var f = window.V7Kuni && window.V7Kuni.affil ? window.V7Kuni.affil(c) : null;
      return f !== null && f !== undefined && f !== -1;
    } catch (e) { return false; }
  }
  function lordIds() {
    var m = {}, V = window.V7Kuni;
    if (!V || !V.lordOf) return m;
    for (var f = 0; f < 300; f++) {
      try {
        var id = V.lordOf(f);
        if (id !== null && id !== undefined) m[String(id)] = true;
      } catch (e) { /* 該勢力編號不存在 */ }
    }
    return m;
  }
  function normLand(v) {
    v = String(v || '');
    if (/^(cn|china)$|中國|三國/i.test(v)) return 'cn';
    if (/^(jp|japan)$|日本|戰國/i.test(v)) return 'jp';
    return null;
  }
  /* 回 'jp'、'cn' 或 null（無法確定） */
  function charLand(c) {
    var land = null;
    if (landFn) {
      try { land = normLand(landFn(c)); } catch (e) { land = null; }
    }
    land = land || normLand(c.land) || normLand(c.region) || normLand(c.nation) || normLand(c.country);
    if (land) return land;
    var m = /^(cn|jp)[_\-]/i.exec(String(c.id));
    return m ? m[1].toLowerCase() : null;
  }
  function setLand(fn) {
    landFn = typeof fn === 'function' ? fn : null;
  }
  function average(c) {
    var sum = 0, n = 0;
    ABS.forEach(function (a) {
      var v = Number(c && c[a]);
      if (c && c[a] !== undefined && c[a] !== null && isFinite(v)) { sum += v; n++; }
    });
    return n ? sum / n : 0;
  }
  function tierOf(c) {
    var a = average(c);
    return a >= 80 ? 3 : a >= 68 ? 2 : a >= 55 ? 1 : 0;
  }

  /* list：合格人選；unknown：其他條件合格、但土地無法確定的人數 */
  function candidates(s) {
    var out = { list: [], unknown: 0 };
    if (!s || !G || !G.data || !G.data.characters) return out;
    var j = st(s);
    var all = G.data.characters;
    if (!Array.isArray(all)) all = Object.keys(all).map(function (k) { return all[k]; });
    var info = kuniInfo(Number((s.flags && s.flags.kuni) || 0));
    var land = info ? normLand(info.land) : null;
    var lords = lordIds(), me = heroName(), seen = {};
    all.forEach(function (c) {
      if (!c || c.id === undefined || c.id === null) return;
      var key = String(c.id);
      if (has(seen, key)) return;
      seen[key] = true;
      if (key === 'player' || c.name === me || lords[key]) return;
      if (findRet(s, c.id) || j.guest.some(function (g) { return String(g) === key; })) return;
      if (isTaken(s, c.id) || hasLord(c)) return;
      var cl = charLand(c);
      if (!land || !cl) out.unknown++;
      else if (cl === land) out.list.push(c);
    });
    return out;
  }

  function pool(s) {
    return candidates(s).list;
  }

  function rollTier(pity) {
    if (pity >= 15) return Math.random() < 14 / 18 ? 2 : 3;
    var r = Math.random();
    return r < 0.50 ? 0 : r < 0.82 ? 1 : r < 0.96 ? 2 : 3;
  }

  /* 依序回傳第一個有人的等級，全空回 -1 */
  function pickTier(tiers, want, forced) {
    var order, t;
    if (forced) {
      /* 保底：名、傑兩池都空，才往下找 */
      order = [want, want === 2 ? 3 : 2, 1, 0];
    } else {
      order = [];
      for (t = want; t >= 0; t--) order.push(t);
      for (t = want + 1; t < 4; t++) order.push(t);
    }
    for (var i = 0; i < order.length; i++) {
      if (tiers[order[i]].length) return order[i];
    }
    return -1;
  }

  function draw(s, n) {
    var got = [];
    if (!s || s.ending || (n !== 1 && n !== 5)) return got;
    var j = st(s);
    if (j.tix < n) { toast('登用狀不足。'); return got; }
    if (j.guest.length + n > MAXGUEST) { toast('客人太多了，請先延攬或送客（最多 ' + MAXGUEST + ' 人）。'); return got; }
    var found = candidates(s);
    if (!found.list.length) {
      toast(found.unknown ? '人物所屬土地資料待確認，暫時無法引見。登用狀未扣除。' : '這片土地上暫時沒有可引見的人。');
      return got;
    }
    var tiers = [[], [], [], []];
    found.list.forEach(function (c) { tiers[tierOf(c)].push(c); });
    for (var i = 0; i < n; i++) {
      var forced = j.pity >= 15;
      var t = pickTier(tiers, rollTier(j.pity), forced);
      if (t < 0) break;
      var c = tiers[t].splice(Math.floor(Math.random() * tiers[t].length), 1)[0];
      j.tix -= 1;
      j.pity = t >= 2 ? 0 : j.pity + 1;
      j.guest.push(c.id);
      got.push(c.id);
    }
    if (got.length) {
      var text = '持登用狀請人引見，來訪者：' + got.map(function (id) { return esc(charName(id)); }).join('、') + '。';
      log(text);
      toast(text);
    }
    return got;
  }

  function hireCost(c) { return Math.round(average(c) * 1.5); }

  function dropGuest(j, id) {
    j.guest = j.guest.filter(function (g) { return String(g) !== String(id); });
  }
  function guestId(j, id) {
    var f = j.guest.filter(function (g) { return String(g) === String(id); });
    return f.length ? f[0] : null;
  }

  function invite(s, key) {
    if (!s || s.ending) return false;
    var j = st(s), id = guestId(j, key);
    if (id === null) return false;
    var c = getChar(id);
    if (!c || findRet(s, id) || isTaken(s, id) || hasLord(c)) {
      dropGuest(j, id);
      toast('此人已另有去處。');
      return false;
    }
    var cap = null;
    try { cap = window.V7Retainers && window.V7Retainers.cap ? Number(window.V7Retainers.cap(s)) : null; } catch (e) { cap = null; }
    if (cap === null || !isFinite(cap)) { toast('家臣名額待確認，暫時無法延攬。'); return false; }
    if (retList(s).length >= cap) { toast('家臣名額已滿（' + cap + ' 人）。'); return false; }
    var cost = hireCost(c);
    if (gold(s) < cost) { toast('資金不足，延攬需要 ' + cost + ' 貫。'); return false; }
    s.gold = gold(s) - cost;
    if (!s.flags.ret || typeof s.flags.ret !== 'object') s.flags.ret = { list: [] };
    if (!Array.isArray(s.flags.ret.list)) s.flags.ret.list = [];
    s.flags.ret.list.push({ id: id, loy: 65, kuni: null });
    dropGuest(j, id);
    var t = '延攬' + esc(c.name) + '為家臣，花費 ' + cost + ' 貫。';
    log(t);
    toast(t);
    return true;
  }

  function dismiss(s, key) {
    if (!s || s.ending) return false;
    var j = st(s), id = guestId(j, key);
    if (id === null) return false;
    dropGuest(j, id);
    s.gold = gold(s) + 20;
    var t = '送走' + esc(charName(id)) + '，退回 20 貫。';
    log(t);
    toast(t);
    return true;
  }

  /* ---------- 介面 ---------- */
  function css() {
    if (typeof document === 'undefined' || document.getElementById('jy-css')) return;
    var e = document.createElement('style');
    e.id = 'jy-css';
    e.textContent = [
      '#jy-ov{position:fixed;top:0;left:0;right:0;bottom:0;z-index:8400;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#1d1a16;color:#f1e9d8;font-size:15px;line-height:1.5;}',
      '#jy-ov *{box-sizing:border-box;}',
      '.jy-wrap{max-width:660px;margin:0 auto;padding:10px;}',
      '.jy-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;}',
      '.jy-title{font-size:20px;font-weight:bold;color:#e8c36a;}',
      '.jy-btn{background:#6e4b26;color:#fff;border:1px solid #c79a55;border-radius:6px;padding:7px 12px;margin:3px;font-size:14px;cursor:pointer;}',
      '.jy-btn:disabled{opacity:.4;cursor:default;}',
      '.jy-btn.jy-on{background:#b07c2e;}',
      '#jy-msg{min-height:22px;color:#9fd8a0;font-size:13px;}',
      '.jy-scene{display:block;width:100%;height:auto;border-radius:8px;}',
      '.jy-plot{cursor:pointer;}',
      '.jy-box{background:#2c2721;border:1px solid #54483a;border-radius:8px;padding:10px;margin-top:8px;}',
      '.jy-tabs{display:flex;margin-top:10px;}',
      '.jy-tabs .jy-btn{flex:1;}',
      '.jy-sel{background:#1d1a16;color:#fff;border:1px solid #c79a55;border-radius:6px;padding:7px;margin:3px;font-size:14px;max-width:100%;}',
      '.jy-cards{display:flex;flex-wrap:wrap;justify-content:center;}',
      '.jy-card{width:150px;margin:5px;perspective:700px;}',
      '.jy-in{position:relative;transform-style:preserve-3d;-webkit-transform-style:preserve-3d;}',
      '.jy-front{border:3px solid;border-radius:8px;padding:8px;text-align:center;background:#37302a;backface-visibility:hidden;-webkit-backface-visibility:hidden;}',
      '.jy-back{position:absolute;top:0;left:0;right:0;bottom:0;border:3px solid #c79a55;border-radius:8px;background:#5a2f25;display:flex;align-items:center;justify-content:center;font-size:30px;color:#e8c36a;transform:rotateY(180deg);backface-visibility:hidden;-webkit-backface-visibility:hidden;visibility:hidden;}',
      '.jy-flip .jy-back{visibility:visible;}',
      '.jy-flip .jy-in{animation:jy-turn .8s ease both;}',
      '@keyframes jy-turn{from{transform:rotateY(180deg);}to{transform:rotateY(0);}}',
      '.jy-face{display:flex;justify-content:center;align-items:center;height:84px;overflow:hidden;font-size:34px;}',
      '.jy-small{font-size:12px;color:#c9bda6;}',
      '.jy-row{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #45392d;padding:5px 0;}'
    ].join('');
    document.head.appendChild(e);
  }

  function clock(ms) {
    var t = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(t / 60), x = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x;
  }

  function house(x, y, w, roof) {
    var h = w * 0.5;
    return '<rect x="' + (x + 2) + '" y="' + (y + h) + '" width="' + (w - 4) + '" height="' + h + '" fill="#f0e4c8" stroke="#5a4630"/>' +
      '<polygon points="' + x + ',' + (y + h) + ' ' + (x + w / 2) + ',' + y + ' ' + (x + w) + ',' + (y + h) + '" fill="' + roof + '" stroke="#3c2b1c"/>' +
      '<rect x="' + (x + w / 2 - 2) + '" y="' + (y + w - h * 0.6) + '" width="4" height="' + (h * 0.6) + '" fill="#5a4630"/>';
  }

  function decor(f) {
    var o = '', i;
    if (f === 'nouka') {
      for (i = 0; i < 5; i++) o += '<line x1="6" y1="' + (18 + i * 17) + '" x2="102" y2="' + (18 + i * 17) + '" stroke="#7f9146" stroke-width="3" stroke-dasharray="4 3"/>';
    } else if (f === 'renpei') {
      for (i = 0; i < 5; i++) o += '<line x1="' + (16 + i * 19) + '" y1="6" x2="' + (16 + i * 19) + '" y2="18" stroke="#5a4630" stroke-width="2"/><polygon points="' + (16 + i * 19) + ',6 ' + (26 + i * 19) + ',9 ' + (16 + i * 19) + ',12" fill="#b03a2e"/>';
    } else if (f === 'ichiba') {
      for (i = 0; i < 6; i++) o += '<rect x="' + (9 + i * 15) + '" y="6" width="15" height="7" fill="' + (i % 2 ? '#fff' : '#c0453a') + '"/>';
    } else if (f === 'shoin') {
      o = '<ellipse cx="54" cy="84" rx="20" ry="7" fill="#7fb2c4"/><circle cx="12" cy="44" r="7" fill="#d98ca0"/><circle cx="96" cy="44" r="7" fill="#d98ca0"/>';
    } else if (f === 'baba') {
      o = '<rect x="5" y="8" width="98" height="84" rx="30" fill="none" stroke="#7a5a34" stroke-width="3" stroke-dasharray="7 4"/>';
    } else {
      o = '<circle cx="14" cy="47" r="4" fill="#d9503f"/><circle cx="94" cy="47" r="4" fill="#d9503f"/><line x1="54" y1="62" x2="54" y2="92" stroke="#9b8f7c" stroke-width="10" stroke-dasharray="6 3"/>';
    }
    return o;
  }

  function scene(s) {
    var j = st(s);
    var pos = [[40, 32], [6, 14], [74, 14], [10, 58], [70, 58]];
    var o = '<svg class="jy-scene" viewBox="0 0 360 244" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="360" height="244" fill="#6f8a4e"/><rect x="0" y="117" width="360" height="8" fill="#c7ad7c"/>';
    ORDER.forEach(function (f, i) {
      var x = 8 + (i % 3) * 118, y = i < 3 ? 4 : 126, lv = j.b[f], d = B[f];
      var busy = j.job && j.job.f === f;
      o += '<g class="jy-plot" data-act="plot" data-id="' + f + '" transform="translate(' + x + ',' + y + ')">' +
        '<rect width="108" height="112" rx="8" fill="' + (lv ? d.ground : '#8f9c6a') + '" stroke="' + (ui.plot === f ? '#ffd866' : '#4b5a33') + '" stroke-width="' + (ui.plot === f ? 3 : 1) + '"' + (lv ? '' : ' stroke-dasharray="5 3"') + '/>';
      if (lv) {
        o += decor(f);
        var w = 18 + lv * 2;
        pos.slice(0, lv).sort(function (a, b) { return a[1] - b[1]; }).forEach(function (p) { o += house(p[0], p[1], w, d.roof); });
      } else {
        o += '<text x="54" y="52" text-anchor="middle" font-size="13" fill="#2f3a20">空地</text>';
      }
      if (busy) {
        o += '<path d="M30 90V40M78 90V40M30 48H78M30 70H78M30 70L78 48" stroke="#5a3d1e" stroke-width="3" fill="none"/>' +
          '<rect x="28" y="52" width="52" height="18" rx="4" fill="#000" opacity="0.7"/>' +
          '<text data-jy-cd="1" x="54" y="65" text-anchor="middle" font-size="12" fill="#fff">' + clock(j.job.end - Date.now()) + '</text>';
      }
      o += '<rect x="14" y="94" width="80" height="16" rx="4" fill="#2c2721" opacity="0.85"/>' +
        '<text x="54" y="106" text-anchor="middle" font-size="11" fill="#fff">' + d.name + ' ' + (lv ? 'Lv' + lv : '未建') + '</text></g>';
    });
    return o + '</svg>';
  }

  function plotBox(s) {
    var j = st(s), f = has(B, ui.plot) ? ui.plot : 'nouka', d = B[f], lv = j.b[f];
    var o = '<div class="jy-box"><b>' + d.name + '</b>　第 ' + lv + ' / ' + MAXLV + ' 級<div class="jy-small">' + d.desc + '</div>';
    if (j.job) {
      o += '<div>施工中：' + B[j.job.f].name + '　剩餘 <span data-jy-cd="1">' + clock(j.job.end - Date.now()) + '</span></div>' +
        '<button class="jy-btn" data-act="rush"' + (s.ending || gold(s) < RUSH ? ' disabled' : '') + '>請工匠趕工（' + RUSH + ' 貫）</button>';
    }
    if (lv >= MAXLV) o += '<div class="jy-small">已達最高級。</div>';
    else if (!j.job) {
      o += '<button class="jy-btn" data-act="build" data-id="' + f + '"' + (s.ending || j.k === null || gold(s) < buildCost(lv) ? ' disabled' : '') + '>' +
        (lv ? '擴建' : '建造') + '（' + buildCost(lv) + ' 貫／' + MINUTES[lv] + ' 分鐘）</button>';
      if (j.k === null) o += '<div class="jy-small">請先到「遷移」分頁設立陣屋。</div>';
    }
    return o + '</div>';
  }

  function trText(s) {
    var j = st(s), i = trainInfo(s, Date.now());
    if (!i) return '';
    var self = j.tr.who === 'player';
    return '<div><b>' + esc(self ? heroName() : charName(j.tr.who)) + '</b> 正在修業' + (self ? '「' + j.tr.ab + '」' : '') + '</div>' +
      '<div>已修業 ' + durText(i.ms) + (i.ms >= 8 * HOUR ? '（已滿）' : '') + '，修業點 ' + i.pts + '</div>' +
      '<div>現在取回：' + (self ? j.tr.ab : '忠誠') + ' +' + i.gain + '</div>';
  }

  function trainTab(s) {
    var j = st(s);
    var o = '<div class="jy-box">';
    if (j.k === null) return o + '請先設立陣屋。</div>';
    if (j.tr) {
      o += '<div id="jy-trinfo">' + trText(s) + '</div>' +
        '<button class="jy-btn" data-act="collect"' + (s.ending ? ' disabled' : '') + '>取回</button>' +
        '<div class="jy-small">取回後本次修業即結束，未滿升級所需的修業點不保留。</div>';
    } else {
      if (ui.who !== 'player' && !findRet(s, ui.who)) ui.who = 'player';
      o += '<select class="jy-sel" id="jy-who"><option value="player">' + esc(heroName()) + '（自己）</option>';
      retList(s).forEach(function (r) {
        if (!r) return;
        o += '<option value="' + esc(r.id) + '"' + (String(r.id) === String(ui.who) ? ' selected' : '') + '>' +
          esc(charName(r.id)) + '（忠誠 ' + esc(r.loy) + '）</option>';
      });
      o += '</select><select class="jy-sel" id="jy-ab">';
      ABS.forEach(function (a) {
        o += '<option value="' + a + '"' + (a === ui.ab ? ' selected' : '') + '>' + a + '（' + esc((s.abil && s.abil[a]) || 0) + '）</option>';
      });
      o += '</select><button class="jy-btn" data-act="train"' + (s.ending ? ' disabled' : '') + '>開始修業</button>' +
        '<div class="jy-small">每小時 1 修業點，最多累積 8 小時；書院加成 ' + (j.b.shoin * 15) + '%。自己每 2 點能力 +1（90 以上每 6 點）；家臣則每點忠誠 +1，能力欄數值為自己的能力。</div>';
    }
    return o + '</div>';
  }

  function faceHtml(id, name) {
    try {
      var url = window.V7Axis && window.V7Axis.face ? window.V7Axis.face(id) : null;
      if (url && window.V7Pic && window.V7Pic.face) return window.V7Pic.face(url, 70, 84);
    } catch (e) { /* 無立繪時用文字 */ }
    return esc(String(name).charAt(0));
  }

  function ticketTab(s) {
    var j = st(s);
    var off = function (n) { return (s.ending || j.tix < n || j.guest.length + n > MAXGUEST) ? ' disabled' : ''; };
    var o = '<div class="jy-box"><div>登用狀：<b>' + j.tix + '</b> 張</div>' +
      '<button class="jy-btn" data-act="draw" data-id="1"' + off(1) + '>引見 1 人</button>' +
      '<button class="jy-btn" data-act="draw" data-id="5"' + off(5) + '>引見 5 人</button>' +
      '<div class="jy-small">凡 50%／良 32%／名 14%／傑 4%。連續 15 次未出名、傑，下一次必為名以上（目前 ' + Math.min(j.pity, 15) + ' 次）。某等無人時改由下一等引見；保底時先找名、傑，兩者皆無人才往下找。</div></div>' +
      '<div class="jy-box"><b>來訪的客人</b>（' + j.guest.length + ' / ' + MAXGUEST + '）<div class="jy-cards">';
    if (!j.guest.length) o += '<div class="jy-small">目前沒有客人。</div>';
    var order = 0;
    j.guest.forEach(function (id) {
      var c = getChar(id);
      if (!c) return;
      var t = tierOf(c);
      var fresh = ui.flip && ui.flip.indexOf(String(id)) >= 0;
      var delay = fresh ? ' style="animation-delay:' + (order++ * 0.25) + 's"' : '';
      o += '<div class="jy-card' + (fresh ? ' jy-flip' : '') + '"><div class="jy-in"' + delay + '>' +
        '<div class="jy-front" style="border-color:' + TIER[t].c + '">' +
        '<div style="color:' + TIER[t].c + ';font-weight:bold">' + TIER[t].n + '</div>' +
        '<div class="jy-face">' + faceHtml(id, c.name) + '</div>' +
        '<div><b>' + esc(c.name) + '</b></div><div class="jy-small">';
      ABS.forEach(function (a, i) { o += a + ' ' + esc(c[a] === undefined ? '－' : c[a]) + (i % 2 ? '<br>' : '　'); });
      o += '</div><button class="jy-btn" data-act="invite" data-id="' + esc(id) + '"' + (s.ending || gold(s) < hireCost(c) ? ' disabled' : '') + '>延攬 ' + hireCost(c) + ' 貫</button>' +
        '<button class="jy-btn" data-act="dismiss" data-id="' + esc(id) + '"' + (s.ending ? ' disabled' : '') + '>送客 +20 貫</button>' +
        '</div><div class="jy-back">狀</div></div></div>';
    });
    return o + '</div></div>';
  }

  function moveTab(s) {
    var j = st(s), cost = j.k === null ? 200 : 300;
    var o = '<div class="jy-box"><div>目前位置：' + (j.k === null ? '尚未設立' : esc(kuniName(j.k))) + '</div>' +
      '<div class="jy-small">' + (j.k === null ? '設立' : '遷移') + '費用 ' + cost + ' 貫，設施等級保留。可選自家領地，或本人所在的主家領地。</div>';
    var V = window.V7Kuni, n = 0;
    var keys = V && V.K && V.K.by ? Object.keys(V.K.by) : Object.keys((s.flags && s.flags.conq) || {});
    keys.forEach(function (key) {
      var k = Number(key);
      if (!can(s, k).ok) return;
      n++;
      o += '<div class="jy-row"><span>' + esc(kuniName(k)) + '</span><button class="jy-btn" data-act="move" data-id="' + k + '"' +
        (gold(s) < cost ? ' disabled' : '') + '>' + (j.k === null ? '設立' : '遷來') + '（' + cost + ' 貫）</button></div>';
    });
    if (!n) o += '<div class="jy-small">目前沒有可以前往的地方。</div>';
    return o + '</div>';
  }

  /* 畫面用到的狀態摘要，用來偵測面板外部造成的變動 */
  function signature(s) {
    var j = st(s);
    return JSON.stringify([j.k, j.b, j.job, j.tr, j.tix, j.pity, j.guest, gold(s), !!s.ending, s.abil || null, retList(s)]);
  }

  function paint() {
    if (!ov || !G || !G.state) return;
    var s = G.state, j = st(s);
    var top = ov.scrollTop;
    var tab = function (id, n) { return '<button class="jy-btn' + (ui.tab === id ? ' jy-on' : '') + '" data-act="tab" data-id="' + id + '">' + n + '</button>'; };
    ov.innerHTML = '<div class="jy-wrap"><div class="jy-head"><span class="jy-title">陣屋' + (j.k === null ? '' : '・' + esc(kuniName(j.k))) + '</span>' +
      '<span>資金 ' + gold(s) + ' 貫　<button class="jy-btn" data-act="close">關閉</button></span></div>' +
      '<div id="jy-msg">' + ui.msg + '</div>' +
      scene(s) + plotBox(s) +
      '<div class="jy-tabs">' + tab('tr', '修業') + tab('tix', '登用狀') + tab('mv', '遷移') + '</div>' +
      (ui.tab === 'tix' ? ticketTab(s) : ui.tab === 'mv' ? moveTab(s) : trainTab(s)) +
      '</div>';
    ov.scrollTop = top;
    ui.flip = null;
    ui.sig = signature(s);
  }

  function onClick(e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el || !G || !G.state || el.disabled) return;
    var act = el.getAttribute('data-act'), id = el.getAttribute('data-id'), s = G.state;
    var changed = false;
    if (act === 'close') { close(); redraw(); return; }
    if (act === 'plot') ui.plot = id;
    else if (act === 'tab') ui.tab = id;
    else if (act === 'build') changed = build(s, id);
    else if (act === 'rush') changed = rush(s);
    else if (act === 'train') changed = startTrain(s, ui.who, ui.ab);
    else if (act === 'collect') changed = collect(s);
    else if (act === 'move') changed = move(s, Number(id)).ok;
    else if (act === 'invite') changed = invite(s, id);
    else if (act === 'dismiss') changed = dismiss(s, id);
    else if (act === 'draw') {
      var got = draw(s, Number(id));
      if (got.length) {
        ui.flip = got.map(String);
        changed = true;
      }
    }
    if (changed) redraw();
    paint();
  }

  function onChange(e) {
    if (e.target.id === 'jy-who') ui.who = e.target.value;
    else if (e.target.id === 'jy-ab') ui.ab = e.target.value;
  }

  function tick() {
    if (!ov || !document.body.contains(ov) || !G || !G.state) { close(); return; }
    var s = G.state;
    if (settle(s, Date.now()).done) {
      redraw();
      paint();
      return;
    }
    if (signature(s) !== ui.sig) {
      paint();
      return;
    }
    var j = st(s);
    if (j.job) {
      var list = ov.querySelectorAll('[data-jy-cd]');
      for (var i = 0; i < list.length; i++) list[i].textContent = clock(j.job.end - Date.now());
    }
    var t = ov.querySelector('#jy-trinfo');
    if (t && j.tr) t.innerHTML = trText(s);
  }

  function close() {
    if (timer !== null) { clearInterval(timer); timer = null; }
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    ov = null;
    ui.flip = null;
  }

  function open() {
    if (!G || !G.state || typeof document === 'undefined') return;
    close();
    css();
    ui.msg = '';
    ov = document.createElement('div');
    ov.id = 'jy-ov';
    ov.addEventListener('click', onClick);
    ov.addEventListener('change', onChange);
    document.body.appendChild(ov);
    settle(G.state, Date.now());
    paint();
    timer = setInterval(tick, 1000);
  }

  function init(game, render) {
    G = game;
    R = render;
    css();
  }

  window.V7Jinya = {
    init: init,
    can: can,
    move: move,
    B: B,
    settle: settle,
    month: month,
    speed: speed,
    give: give,
    draw: draw,
    open: open,
    setLand: setLand,
    get busy() { return !!ov; },
    _dbg: { settle: settle, draw: draw, pool: pool }
  };
})();
