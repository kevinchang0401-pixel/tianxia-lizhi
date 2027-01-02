/* js/v7_ensei.js — 遠征：霧嶼與赤砂原（CSS 前綴 en-） */
(function () {
  'use strict';

  /* ===== 可調整數值 ===== */
  const COST = 300;              // 出發費用（貫）
  const FLOORS = 6;
  const HP_BASE = 80, HP_WU = 0.8, HP_TONG = 0.5;
  const ATK_BASE = 10, ATK_W = 0.3;   // 斬看武力、術看智力
  const MON_HP = 60, MON_ATK = 10;    // 以能力 60 走霧嶼勝率約六成為目標（估算值，未經大量模擬）
  const HP_STEP = 0.18, ATK_STEP = 0.14;
  const YR_MULT = 1.15;               // 赤砂原加成
  const BOSS_HP = 2.2, BIG_MULT = 2.4, BIG_EVERY = 3;
  const HIT_WEAK = 1.6, HIT_MISS = 0.7, GUARD_CUT = 0.6, GUARD_BUFF = 1.3;
  const MP_MAX = 6, MP_COST = 2, MP_REGEN = 1;
  const SPRING_HEAL = 0.35;
  const GEAR_RATE = 0.12, GEAR_MAX = 3, UP_MAX = 6, ABIL_MAX = 100;

  const ABILS = ['統御', '武力', '智力', '政治', '外交', '魅力'];
  const ELEMS = ['火', '水', '風', '土'];
  const WORLD = {
    ym: { n: '霧嶼', d: '終年大霧的群島，沉船擱淺於礁間，無人的鐘樓偶爾自鳴。', rite: 1 },
    yr: { n: '赤砂原', d: '紅砂旱地，風蝕石林如劍，枯井底下似有低語。妖物較霧嶼凶猛。', rite: 2 }
  };
  const KIND = { mon: '妖', tre: '寶', spr: '泉', rui: '遺', boss: '主' };
  const GEAR_NAMES = {
    統御: ['鎮陣銅鈴', '古帥令旗', '潮紋軍扇'],
    武力: ['斷浪古刃', '赤鐵護腕', '獸牙腰刀'],
    智力: ['霧隱算籌', '殘星羅盤', '蠹簡祕卷'],
    政治: ['青玉印紐', '治水古尺', '均田木契'],
    外交: ['海客信符', '雙魚盟珮', '駝鈴節杖'],
    魅力: ['月白珠串', '緋羽冠飾', '沉香佩囊']
  };

  /* 遺跡事件：o = [按鈕, 成功率, 成功結果, 失敗結果]；g=每層錢，hp=生命比例，gear=裝備機率 */
  const EVENTS = [
    { t: '青苔石碑', d: '碑上刻著半篇祝文，字縫裡隱隱透光。', o: [
      ['朗讀祝文', 0.65, { m: '文氣流轉，傷勢好轉。', hp: 0.25 }, { m: '讀錯一字，反噬胸口。', hp: -0.12 }],
      ['拓下碑文', 1, { m: '拓本日後可換得銀錢。', g: 30 }]] },
    { t: '封泥木箱', d: '朽屋角落有一口封泥未破的木箱。', o: [
      ['撬開箱蓋', 0.6, { m: '箱中藏著舊錢與器物。', g: 60, gear: 0.3 }, { m: '箱內毒塵撲面！', hp: -0.18 }],
      ['原樣封好', 1, { m: '心安神定，稍作調息。', hp: 0.08 }]] },
    { t: '無名香案', d: '殘破的香案上仍有一縷青煙。', o: [
      ['添香行禮', 1, { m: '清風拂面，精神一振。', hp: 0.15 }],
      ['取走供錢', 0.5, { m: '無事發生，錢入囊中。', g: 55 }, { m: '香煙化爪，抓傷肩頭。', hp: -0.2 }]] },
    { t: '擱淺的舵輪', d: '一具舵輪半埋土中，輪軸還能轉動。', o: [
      ['轉動舵輪', 0.5, { m: '暗格彈開，露出藏物。', g: 50, gear: 0.25 }, { m: '鐵鏽割破了手掌。', hp: -0.08 }],
      ['拆下銅件', 1, { m: '銅件可賣些錢。', g: 25 }]] },
    { t: '迷途老人', d: '一名老者坐在路旁，說自己忘了歸途。', o: [
      ['分他乾糧', 1, { m: '老人指點捷徑與藏錢處。', g: 35, hp: -0.05 }],
      ['與他對弈', 0.55, { m: '勝了一局，老人贈物相謝。', g: 20, gear: 0.4 }, { m: '久坐受寒，手腳僵冷。', hp: -0.1 }]] },
    { t: '倒懸銅鐘', d: '樑上倒掛著一口裂鐘，鐘舌猶在。', o: [
      ['敲鐘一響', 0.5, { m: '鐘聲滌盡疲憊。', hp: 0.35 }, { m: '鐘聲震得氣血翻湧。', hp: -0.15 }],
      ['悄然走過', 1, { m: '腳邊拾得幾枚舊錢。', g: 15 }]] },
    { t: '壁上古圖', d: '石壁畫著一群持火之人圍逐巨影。', o: [
      ['細摹陣式', 1, { m: '悟得吐納之法，傷勢稍復。', hp: 0.12 }],
      ['鑿取彩石', 0.65, { m: '彩石價值不菲。', g: 65 }, { m: '石壁崩落，砸傷腿腳。', hp: -0.16 }]] },
    { t: '井邊繩索', d: '一條舊繩垂入深井，另一端似繫著重物。', o: [
      ['奮力拉起', 0.55, { m: '拉起一只沉甸甸的皮囊。', g: 70, gear: 0.2 }, { m: '繩斷人跌，撞得不輕。', hp: -0.14 }],
      ['掬水解渴', 0.75, { m: '井水甘冽。', hp: 0.2 }, { m: '水味苦澀，腹痛如絞。', hp: -0.1 }]] },
    { t: '殘陣石人', d: '八尊石人圍成殘陣，中央插著斷矛。', o: [
      ['拔起斷矛', 0.45, { m: '石人退立，陣心現出寶物。', g: 40, gear: 0.6 }, { m: '石人揮臂，重重一擊。', hp: -0.22 }],
      ['繞陣而行', 1, { m: '平安通過。' }]] }
  ];

  let G = null, R = null;
  let DATA = [], loading = false, loaded = false;
  let root = null, tab = 'go', working = false, confirmBack = false, result = null;

  /* ===== 基本工具 ===== */
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = () => (G && G.state) || null;
  const abil = (s, k) => num(s && s.abil && s.abil[k], 50);
  const ended = s => !!(s && s.ending);
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);

  function toast(msg) {
    if (window.V7Hyojo && window.V7Hyojo.toast) {
      try { window.V7Hyojo.toast(msg); } catch (e) { /* 忽略通知錯誤 */ }
    }
  }
  function pushLog(msg) {
    if (G && G._pushLog) {
      try { G._pushLog(msg); } catch (e) { /* 忽略紀錄錯誤 */ }
    }
  }
  function rite(s) {
    const y = window.V7Yoi;
    if (!y || typeof y.rite !== 'function') return 9;
    try { return Number(y.rite(s)) || 0; } catch (e) { return 0; }
  }

  /* ===== 資料 ===== */
  function load() {
    if (loading || loaded) return;
    loading = true;
    const done = list => {
      DATA = list; loading = false; loaded = true;
      if (root) draw();
    };
    try {
      fetch('./data/v7_fudo.json')
        .then(r => (r.ok ? r.json() : null))
        .then(j => {
          const a = j && Array.isArray(j.mono) ? j.mono : [];
          done(a.filter(m => Array.isArray(m) && m.length >= 5 && /^y[mr]/.test(String(m[0]))));
        })
        .catch(() => done([]));
    } catch (e) { done([]); }
  }
  const listOf = w => DATA.filter(m => String(m[0]).indexOf(w) === 0);
  function mono(id) {
    const m = DATA.find(x => String(x[0]) === String(id));
    if (!m) return { id: String(id), n: '無名之妖', look: '', habit: '', weak: '火', last: '……' };
    return {
      id: String(m[0]), n: String(m[1] || '無名之妖'), look: String(m[2] || ''), habit: String(m[3] || ''),
      weak: ELEMS.indexOf(m[4]) >= 0 ? m[4] : '火', last: String(m[5] || '……')
    };
  }

  /* ===== 狀態 ===== */
  function validRun(r) {
    return isObj(r) && !!WORLD[r.w] && Array.isArray(r.map) && r.map.length === FLOORS &&
      r.map.every(f => Array.isArray(f) && f.length && f.every(n => isObj(n) && Array.isArray(n.next)));
  }
  function st() {
    const s = S();
    if (!s) return null;
    if (!isObj(s.flags)) s.flags = {};
    if (!isObj(s.flags.ens)) s.flags.ens = {};
    const e = s.flags.ens;
    if (!validRun(e.run)) e.run = null;
    if (!isObj(e.best)) e.best = {};
    e.best.ym = num(e.best.ym, 0);
    e.best.yr = num(e.best.yr, 0);
    if (!Array.isArray(e.book)) e.book = [];
    if (!isObj(e.kill)) e.kill = {};
    if (!Array.isArray(e.gear)) e.gear = [];
    e.gear = e.gear.filter(g => isObj(g) && ABILS.indexOf(g.ab) >= 0).slice(0, GEAR_MAX);
    if (!isObj(e.up)) e.up = {};
    e.tix = num(e.tix, 0);
    const r = e.run;
    if (r) {
      r.max = Math.max(1, num(r.max, 100));
      r.hp = Math.max(0, Math.min(r.max, num(r.hp, r.max)));
      r.d = num(r.d, 0);
      r.clear = num(r.clear, 0);
      if (!isObj(r.bag)) r.bag = {};
      r.bag.gold = Math.max(0, num(r.bag.gold, 0));
      r.bag.tix = Math.max(0, num(r.bag.tix, 0));
      if (!Array.isArray(r.log)) r.log = [];
      if (!Array.isArray(r.at) || r.at.length !== 2 ||
          !Number.isInteger(r.at[0]) || !Number.isInteger(r.at[1]) ||
          !r.map[r.at[0]] || !r.map[r.at[0]][r.at[1]]) r.at = null;
      if (!isObj(r.foe)) r.foe = null;
      if (typeof r.ev !== 'number' || !EVENTS[r.ev]) r.ev = null;
      if (r.over !== 'dead' && r.over !== 'clear') r.over = null;
      if (r.hp <= 0) { r.over = 'dead'; r.foe = null; r.ev = null; }
    }
    return e;
  }
  function note(r, msg) {
    r.log.push(msg);
    while (r.log.length > 8) r.log.shift();
  }

  /* ===== 地圖 ===== */
  function makeMap(w) {
    const list = listOf(w);
    const boss = pick(list);
    const others = list.length > 1 ? list.filter(m => m !== boss) : list;
    const map = [];
    for (let f = 0; f < FLOORS; f++) {
      const cnt = f === FLOORS - 1 ? 1 : rnd(2, 3);
      const row = [];
      for (let i = 0; i < cnt; i++) {
        let k = 'boss';
        if (f < FLOORS - 1) {
          const x = Math.random();
          k = x < 0.5 ? 'mon' : x < 0.69 ? 'tre' : x < 0.83 ? 'spr' : 'rui';
          if (f === 0 && k === 'spr') k = 'mon';
        }
        const node = { k: k, next: [] };
        if (k === 'mon') node.mid = String(pick(others)[0]);
        if (k === 'boss') node.mid = String(boss[0]);
        if (k === 'rui') node.ev = rnd(0, EVENTS.length - 1);
        row.push(node);
      }
      map.push(row);
    }
    for (let f = 0; f < FLOORS - 1; f++) {
      const a = map[f], b = map[f + 1];
      const near = (i, n, m) => Math.min(m - 1, Math.max(0, Math.floor((i + 0.5) / n * m)));
      a.forEach((node, i) => {
        const j = near(i, a.length, b.length);
        node.next.push(j);
        const o = j + (Math.random() < 0.5 ? -1 : 1);
        if (b[o] && Math.random() < 0.45) node.next.push(o);
      });
      b.forEach((node, j) => {
        if (!a.some(x => x.next.indexOf(j) >= 0)) a[near(j, b.length, a.length)].next.push(j);
      });
    }
    return map;
  }
  function canGo(r, f, i) {
    if (r.foe || r.ev != null || r.over || !r.map[f] || !r.map[f][i]) return false;
    if (!r.at) return f === 0;
    const cur = r.map[r.at[0]] && r.map[r.at[0]][r.at[1]];
    return !!cur && f === r.at[0] + 1 && cur.next.indexOf(i) >= 0;
  }

  /* ===== 出發與返航 ===== */
  function passMonth() {
    working = true;
    let p = null;
    const fin = () => { working = false; st(); if (root) draw(); };
    try {
      if (G && G.advanceDays) p = G.advanceDays(30);
    } catch (e) { p = null; }
    if (p && typeof p.then === 'function') { if (root) draw(); p.then(fin, fin); } else fin();
  }

  function depart(w) {
    const s = S(), e = st();
    if (!e || working || e.run || ended(s) || !WORLD[w]) return;
    if (!listOf(w).length || rite(s) < WORLD[w].rite) return;
    if (num(s.gold, 0) < COST) { toast('盤纏不足，需 ' + COST + ' 貫。'); return; }
    s.gold -= COST;
    const max = Math.round(HP_BASE + abil(s, '武力') * HP_WU + abil(s, '統御') * HP_TONG);
    e.gear = [];
    e.run = {
      w: w, d: 0, clear: 0, hp: max, max: max, bag: { gold: 0, tix: 0 },
      map: makeMap(w), at: null, foe: null, ev: null, over: null,
      log: ['船抵' + WORLD[w].n + '，遠征開始。']
    };
    result = null;
    pushLog('【遠征】支出 ' + COST + ' 貫，啟程前往' + WORLD[w].n + '。');
    passMonth();
  }

  function goHome() {
    const s = S(), e = st();
    if (!e || !e.run || working) return;
    const r = e.run, dead = r.over === 'dead';
    const gears = dead ? [] : e.gear.slice();
    e.run = null;           // 先清空，避免重複領取
    e.gear = [];
    confirmBack = false;

    const gold = dead ? Math.floor(r.bag.gold / 2) : Math.floor(r.bag.gold);
    s.gold = Math.max(0, num(s.gold, 0) + gold);
    if (!dead) e.tix += r.bag.tix;

    const lines = [(dead ? '力竭敗退，' : '平安返航，') + '帶回 ' + gold + ' 貫。'];
    gears.forEach(g => {
      if (!s.abil) return;
      const cur = abil(s, g.ab), used = num(e.up[g.ab], 0);
      const add = Math.max(0, Math.min(num(g.v, 0), UP_MAX - used, ABIL_MAX - cur));
      if (add > 0) {
        s.abil[g.ab] = cur + add;
        e.up[g.ab] = used + add;
        lines.push(g.n + '：' + g.ab + ' +' + add);
      } else {
        lines.push(g.n + '：' + g.ab + '已達上限，未再提升');
      }
    });
    e.best[r.w] = Math.max(e.best[r.w], r.clear);
    lines.push(WORLD[r.w].n + '最深紀錄：' + e.best[r.w] + ' 層');
    result = lines;
    pushLog('【遠征】' + WORLD[r.w].n + '：' + lines.join('；'));
    toast(lines[0]);
    if (ended(s)) draw(); else passMonth();
  }

  /* ===== 探索 ===== */
  function addGear(e, r) {
    const ab = pick(ABILS), x = Math.random();
    const g = { n: pick(GEAR_NAMES[ab]), ab: ab, v: x < 0.6 ? 1 : x < 0.9 ? 2 : 3 };
    const label = g.n + '（' + g.ab + '+' + g.v + '）';
    if (e.gear.length < GEAR_MAX) {
      e.gear.push(g);
      note(r, '得到裝備 ' + label);
      return;
    }
    let low = 0;
    e.gear.forEach((o, i) => { if (o.v < e.gear[low].v) low = i; });
    if (g.v > e.gear[low].v) {
      note(r, '捨棄 ' + e.gear[low].n + '，換上 ' + label);
      e.gear[low] = g;
    } else {
      note(r, '行囊已滿，未帶走 ' + label);
    }
  }

  function enter(i) {
    const s = S(), e = st();
    if (!e || !e.run || working || ended(s) || !DATA.length) return;
    const r = e.run, f = r.at ? r.at[0] + 1 : 0;
    if (!canGo(r, f, i)) return;
    const node = r.map[f][i];
    r.at = [f, i];
    r.d = f + 1;
    if (node.k === 'mon' || node.k === 'boss') {
      startFight(e, r, node);
      return;
    }
    if (node.k === 'rui' && EVENTS[node.ev]) {
      r.ev = node.ev;
      note(r, '第 ' + r.d + ' 層：發現' + EVENTS[node.ev].t + '。');
      return;
    }
    if (node.k === 'spr') {
      const heal = Math.round(r.max * SPRING_HEAL);
      r.hp = Math.min(r.max, r.hp + heal);
      note(r, '靈泉清冽，回復 ' + heal + ' 生命。');
    } else {
      const g = rnd(40, 90) * r.d;
      r.bag.gold += g;
      note(r, '掘得寶物，獲 ' + g + ' 貫。');
      if (Math.random() < GEAR_RATE) addGear(e, r);
    }
    r.clear = r.d;
  }

  function choose(c) {
    const s = S(), e = st();
    if (!e || !e.run || working || ended(s)) return;
    const r = e.run;
    if (r.ev == null) return;
    const opt = EVENTS[r.ev].o[c];
    if (!opt) return;
    r.ev = null;
    const out = Math.random() < opt[1] ? opt[2] : opt[3] || opt[2];
    const parts = [out.m];
    if (out.g) { const g = out.g * r.d; r.bag.gold += g; parts.push('（+' + g + ' 貫）'); }
    if (out.hp) {
      const before = r.hp;
      r.hp = Math.max(1, Math.min(r.max, r.hp + Math.round(r.max * out.hp)));
      const diff = r.hp - before;
      parts.push('（生命 ' + (diff >= 0 ? '+' : '') + diff + '）');
    }
    note(r, parts.join(''));
    if (out.gear && Math.random() < out.gear) addGear(e, r);
    r.clear = r.d;
  }

  /* ===== 戰鬥 ===== */
  function startFight(e, r, node) {
    const m = mono(node.mid), boss = node.k === 'boss';
    const wm = r.w === 'yr' ? YR_MULT : 1;
    const hp = Math.round(MON_HP * (1 + (r.d - 1) * HP_STEP) * wm * (boss ? BOSS_HP : 1));
    r.foe = {
      mid: m.id, boss: boss, hp: hp, max: hp,
      atk: MON_ATK * (1 + (r.d - 1) * ATK_STEP) * wm,
      t: 1, mp: MP_MAX, buff: false
    };
    if (e.book.indexOf(m.id) < 0) e.book.push(m.id);
    note(r, '第 ' + r.d + ' 層：' + (boss ? '主妖「' : '「') + m.n + '」現身！');
  }

  function act(a) {
    const s = S(), e = st();
    if (!e || !e.run || !e.run.foe || e.run.over || working || ended(s) || !DATA.length) return;
    const r = e.run, f = r.foe, m = mono(f.mid);
    const spell = ELEMS.indexOf(a) >= 0;
    if (spell && f.mp < MP_COST) return;
    const guard = a === '守';

    if (guard) {
      f.buff = true;
      note(r, '你凝神固守。');
    } else {
      let dmg = ATK_BASE + abil(s, spell ? '智力' : '武力') * ATK_W;
      let tag = '';
      if (spell) {
        f.mp -= MP_COST;
        const hit = a === m.weak;
        dmg *= hit ? HIT_WEAK : HIT_MISS;
        tag = hit ? '正中要害！' : '效果不彰。';
      }
      if (f.buff) dmg *= GUARD_BUFF;
      f.buff = false;
      dmg = Math.max(1, Math.round(dmg * (0.9 + Math.random() * 0.2)));
      f.hp -= dmg;
      note(r, (spell ? '你施展' + a + '術，' : '你揮刀一斬，') + tag + '造成 ' + dmg + ' 傷害。');
    }

    if (f.hp <= 0) { win(e, r, m); return; }

    const big = f.boss && f.t % BIG_EVERY === 0;
    let hurt = f.atk * (big ? BIG_MULT : 1) * (0.9 + Math.random() * 0.2);
    if (guard) hurt *= 1 - GUARD_CUT;
    hurt = Math.max(1, Math.round(hurt));
    r.hp = Math.max(0, r.hp - hurt);
    note(r, m.n + (big ? '放出大招，' : '反擊，') + '你受到 ' + hurt + ' 傷害。');

    if (r.hp <= 0) {
      r.foe = null;
      r.over = 'dead';
      note(r, '你力竭倒下，被同伴抬回船上。');
      return;
    }
    f.mp = Math.min(MP_MAX, f.mp + MP_REGEN);
    f.t += 1;
    if (f.boss && f.t % BIG_EVERY === 0) note(r, '⚠ ' + m.n + '氣勢暴漲，大招將至！');
  }

  function win(e, r, m) {
    const boss = r.foe.boss;
    r.foe = null;
    e.kill[m.id] = num(e.kill[m.id], 0) + 1;
    const g = rnd(20, 60) * r.d;
    r.bag.gold += g;
    r.clear = r.d;
    note(r, m.n + '消散前低語：「' + m.last + '」');
    note(r, '獲得 ' + g + ' 貫。');
    if (Math.random() < GEAR_RATE) addGear(e, r);
    if (boss) {
      r.over = 'clear';
      note(r, '主妖已伏，此行圓滿。');
    }
  }

  /* ===== 妖物圖（依編號固定生成） ===== */
  function seeded(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return function () {
      h = Math.imul(h ^ (h >>> 15), 2246822519);
      h = Math.imul(h ^ (h >>> 13), 3266489917);
      h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  }
  function monsterSvg(m, size) {
    const q = seeded(m.id);
    const tone = { 火: '#4f7891', 水: '#a65a36', 風: '#77703f', 土: '#6d528c' }[m.weak] || '#555555';
    const ink = '#1b1a1c';
    const p = v => v.toFixed(1);
    const shape = Math.floor(q() * 4);
    const rx = [30, 22, 38, 32][shape] + q() * 5;
    const ry = [30, 38, 23, 27][shape] + q() * 4;
    const cx = 60, cy = 64;
    const n = 8 + Math.floor(q() * 6);
    const jag = q() < 0.4;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 2 * i / n;
      const k = 0.8 + q() * 0.4 + (jag && i % 2 ? 0.14 : 0);
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const start = mid(pts[n - 1], pts[0]);
    let body = 'M' + p(start[0]) + ' ' + p(start[1]);
    pts.forEach((pt, i) => {
      const t = mid(pt, pts[(i + 1) % n]);
      body += 'Q' + p(pt[0]) + ' ' + p(pt[1]) + ' ' + p(t[0]) + ' ' + p(t[1]);
    });
    body += 'Z';
    const line = (d, w, col) => '<path d="' + d + '" fill="none" stroke="' + (col || ink) +
      '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
    let out = '';

    /* 尾 */
    const tail = Math.floor(q() * 4), dir = q() < 0.5 ? -1 : 1, bx = cx + dir * rx * 0.7;
    if (tail === 1) {
      out += line('M' + p(bx) + ' 74q' + dir * 34 + ' 12 ' + dir * 22 + ' -20q' + dir * -8 + ' -10 ' + dir * -12 + ' 1', 5, tone);
    } else if (tail === 2) {
      for (let i = 0; i < 3; i++) out += line('M' + p(bx) + ' 72q' + dir * 20 + ' ' + (i * 12 - 8) + ' ' + dir * 30 + ' ' + (i * 16 - 22), 4 - i * 0.6, tone);
    } else if (tail === 3) {
      out += line('M' + p(bx) + ' 78l' + dir * 12 + ' -2l' + dir * -2 + ' 12l' + dir * 14 + ' -4l' + dir * -1 + ' 13', 4);
    }

    /* 足 */
    const legs = [0, 2, 3, 4, 6][Math.floor(q() * 5)];
    for (let i = 0; i < legs; i++) {
      const x = cx - rx * 0.7 + rx * 1.4 * (legs === 1 ? 0.5 : i / (legs - 1));
      out += line('M' + p(x) + ' ' + p(cy + ry * 0.65) + 'q' + p((q() - 0.5) * 14) + ' 10 ' + p((q() - 0.5) * 12) + ' 22l5 1', 3.5);
    }

    /* 角 */
    const horn = Math.floor(q() * 5), top = cy - ry * 0.8;
    [-1, 1].forEach(d => {
      const x = cx + d * rx * 0.4;
      if (horn === 1) out += '<path d="M' + p(x - 6) + ' ' + p(top + 3) + 'L' + p(x + d * 11) + ' ' + p(top - 22) + 'L' + p(x + 6) + ' ' + p(top + 3) + 'Z" fill="' + ink + '"/>';
      if (horn === 2) out += line('M' + p(x) + ' ' + p(top) + 'q' + d * 24 + ' -6 ' + d * 14 + ' -24', 5);
      if (horn === 3) out += line('M' + p(x) + ' ' + p(top) + 'l' + d * 8 + ' -22m' + -d * 4 + ' 11l' + d * 13 + ' -4', 3);
    });
    if (horn === 4) out += '<path d="M54 ' + p(top + 2) + 'Q58 ' + p(top - 14) + ' 68 ' + p(top - 24) + 'Q62 ' + p(top - 8) + ' 67 ' + p(top + 2) + 'Z" fill="' + ink + '"/>';

    /* 身 */
    out += '<path d="' + body + '" fill="' + tone + '" fill-opacity="0.72" stroke="' + ink + '" stroke-width="3"/>';
    out += '<path d="' + body + '" fill="none" stroke="' + ink + '" stroke-width="1" opacity="0.4" transform="translate(2.5 1.5)"/>';
    const marks = Math.floor(q() * 4);
    for (let i = 0; i < marks; i++) out += line('M' + p(cx - rx * 0.6) + ' ' + p(cy + 6 + i * 7) + 'q' + p(rx * 0.6) + ' ' + p(q() * 12 - 6) + ' ' + p(rx * 1.2) + ' 0', 1.5);

    /* 眼 */
    const eyes = [1, 2, 2, 3, 4][Math.floor(q() * 5)], slit = q() < 0.45;
    const er = eyes === 1 ? 9 : 5.5, ey = cy - ry * 0.28;
    for (let i = 0; i < eyes; i++) {
      const x = cx + (i - (eyes - 1) / 2) * (er * 2 + 3);
      const y = ey + (eyes === 3 && i === 1 ? -8 : 0);
      out += '<ellipse cx="' + p(x) + '" cy="' + p(y) + '" rx="' + er + '" ry="' + (slit ? er * 0.65 : er) + '" fill="#f6efd8" stroke="' + ink + '" stroke-width="1.5"/>';
      out += '<ellipse cx="' + p(x) + '" cy="' + p(y) + '" rx="' + (slit ? 1.4 : er * 0.4) + '" ry="' + (slit ? er * 0.6 : er * 0.4) + '" fill="' + ink + '"/>';
    }

    /* 口 */
    const mouth = Math.floor(q() * 3), my = cy + ry * 0.3;
    if (mouth === 0) out += line('M44 ' + p(my) + 'l5 7l6 -6l5 7l5 -7l6 6l5 -7', 2);
    else if (mouth === 1) out += '<path d="M47 ' + p(my) + 'Q60 ' + p(my + 18) + ' 73 ' + p(my) + 'Z" fill="' + ink + '"/><path d="M52 ' + p(my) + 'l3 6l3 -6M62 ' + p(my) + 'l3 6l3 -6" fill="#f6efd8"/>';
    else out += line('M48 ' + p(my + 4) + 'q6 -6 12 0t12 0', 2.5);

    /* 墨點 */
    for (let i = 0; i < 7; i++) out += '<circle cx="' + p(10 + q() * 100) + '" cy="' + p(10 + q() * 100) + '" r="' + p(0.6 + q() * 2) + '" fill="' + ink + '" opacity="0.45"/>';

    return '<svg class="en-mon" viewBox="0 0 120 120" width="' + size + '" height="' + size +
      '" role="img" aria-label="' + esc(m.n) + '">' + out + '</svg>';
  }

  /* ===== 畫面 ===== */
  function css() {
    if (document.getElementById('en-style')) return;
    const el = document.createElement('style');
    el.id = 'en-style';
    el.textContent =
      '#en-ov{position:fixed;left:0;top:0;right:0;bottom:0;z-index:8400;background:#15161a;color:#eadfc8;overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:"Noto Serif TC","PMingLiU",serif;line-height:1.6}' +
      '#en-ov *{box-sizing:border-box}' +
      '.en-wrap{max-width:560px;margin:0 auto;padding:0 12px 40px}' +
      '.en-head{position:sticky;top:0;background:#15161a;display:flex;gap:6px;align-items:center;padding:8px 0;border-bottom:2px solid #8a6d3b;z-index:2}' +
      '.en-title{flex:1;font-size:20px;letter-spacing:4px;color:#e7c678}' +
      '.en-btn{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid #8a6d3b;border-radius:6px;background:#2a2620;color:#eadfc8;font:inherit;cursor:pointer}' +
      '.en-btn:disabled{opacity:.4;cursor:default}' +
      '.en-on{background:#8a6d3b;color:#fff}' +
      '.en-close{background:#8e2f27;border-color:#e08a7c;color:#fff;font-weight:bold}' +
      '.en-card{border:1px solid #5d4c2e;border-radius:8px;background:#1f2026;padding:12px;margin:10px 0}' +
      '.en-h{color:#e7c678;font-size:17px;margin:0 0 4px}' +
      '.en-sub{font-size:13px;color:#b9ac91}' +
      '.en-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}' +
      '.en-row .en-btn{flex:1}' +
      '.en-bar{height:10px;background:#3a2f2f;border-radius:5px;overflow:hidden}' +
      '.en-bar i{display:block;height:100%;background:#b9483a}' +
      '.en-map{display:block;width:100%;height:auto}' +
      '.en-node{cursor:pointer}' +
      '.en-paper{background:#e8ddc2;border-radius:8px;display:inline-block;line-height:0}' +
      '.en-center{text-align:center}' +
      '.en-warn{color:#ffb35c;font-weight:bold}' +
      '.en-log{font-size:13px;color:#c9bda2}' +
      '.en-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}' +
      '.en-cell{border:1px solid #5d4c2e;border-radius:8px;background:#1f2026;padding:8px;font-size:13px;min-height:150px}';
    document.head.appendChild(el);
  }

  function btn(label, act_, val, off, cls) {
    return '<button type="button" class="en-btn ' + (cls || '') + '" data-act="' + act_ + '" data-v="' + esc(val) + '"' +
      (off ? ' disabled' : '') + '>' + esc(label) + '</button>';
  }

  function viewDepart(s, e) {
    let h = '';
    if (result) h += '<div class="en-card"><div class="en-h">返航結算</div>' + result.map(x => '<div>' + esc(x) + '</div>').join('') + '</div>';
    h += '<div class="en-card en-sub">持有 ' + Math.floor(num(s.gold, 0)) + ' 貫。每趟 ' + COST + ' 貫，去程與回程各需一個月。</div>';
    Object.keys(WORLD).forEach(w => {
      const W = WORLD[w];
      let label = '啟程（' + COST + ' 貫）', off = true;
      if (!listOf(w).length) label = '準備中';
      else if (ended(s)) label = '大勢已定，不再遠征';
      else if (rite(s) < W.rite) label = '需先在萬燈鬼市（九月）取得祭具 ' + rite(s) + '／' + W.rite + ' 件';
      else if (num(s.gold, 0) < COST) label = '盤纏不足';
      else off = false;
      h += '<div class="en-card"><div class="en-h">' + W.n + '</div><div>' + W.d + '</div>' +
        '<div class="en-sub">最深紀錄：' + e.best[w] + ' 層</div><div class="en-row">' + btn(label, 'depart', w, off) + '</div></div>';
    });
    return h;
  }

  function viewMap(r) {
    const W = 340, H = 430;
    const pos = (f, i) => [W * (i + 0.5) / r.map[f].length, H - 35 - f * 72];
    let lines = '', nodes = '';
    r.map.forEach((row, f) => row.forEach((n, i) => {
      const a = pos(f, i);
      n.next.forEach(j => {
        if (!r.map[f + 1] || !r.map[f + 1][j]) return;
        const b = pos(f + 1, j);
        const lit = r.at && r.at[0] === f && r.at[1] === i;
        lines += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' +
          (lit ? '#e7c678' : '#57503f') + '" stroke-width="' + (lit ? 3 : 2) + '" stroke-dasharray="' + (lit ? '0' : '4 5') + '"/>';
      });
      const go = canGo(r, f, i), here = r.at && r.at[0] === f && r.at[1] === i;
      nodes += '<g class="' + (go ? 'en-node' : '') + '"' + (go ? ' data-act="node" data-v="' + i + '" role="button" tabindex="0"' : '') + '>' +
        '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="24" fill="' + (here ? '#8e2f27' : go ? '#8a6d3b' : '#26272d') +
        '" stroke="' + (go || here ? '#ffe3a0' : '#6b6250') + '" stroke-width="' + (go ? 3 : 1.5) + '"/>' +
        '<text x="' + a[0] + '" y="' + (a[1] + 6) + '" text-anchor="middle" font-size="18" fill="#fff3d6">' + (KIND[n.k] || '？') + '</text></g>';
    }));
    return '<div class="en-card"><div class="en-sub">由下往上前進，點亮起的節點（妖＝妖物、寶＝寶物、泉＝靈泉、遺＝遺跡、主＝主妖）</div>' +
      '<svg class="en-map" viewBox="0 0 ' + W + ' ' + H + '">' + lines + nodes + '</svg></div>';
  }

  function viewFight(e, r) {
    const f = r.foe, m = mono(f.mid);
    const known = num(e.kill[m.id], 0) > 0;
    const pct = Math.max(0, Math.min(100, num(f.hp, 0) / num(f.max, 1) * 100));
    let h = '<div class="en-card en-center"><div class="en-h">' + (f.boss ? '【主妖】' : '') + esc(m.n) + '</div>' +
      '<div class="en-paper">' + monsterSvg(m, 160) + '</div>' +
      '<div class="en-sub">' + esc(m.look) + '</div>' +
      '<div>弱點：' + (known ? m.weak : '？') + '　生命 ' + Math.max(0, f.hp) + ' / ' + f.max + '</div>' +
      '<div class="en-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div>靈力 ' + f.mp + ' / ' + MP_MAX + '（術耗 ' + MP_COST + '）' + (f.buff ? '　蓄勢中' : '') + '</div>';
    if (f.boss && f.t % BIG_EVERY === 0) h += '<div class="en-warn">⚠ 大招將在本回合發動，建議「守」！</div>';
    h += '<div class="en-row">' + btn('斬', 'fight', '斬') + btn('守', 'fight', '守') + '</div><div class="en-row">' +
      ELEMS.map(x => btn(x, 'fight', x, f.mp < MP_COST)).join('') + '</div></div>';
    return h;
  }

  function viewRun(s, e) {
    const r = e.run;
    let h = '<div class="en-card"><div class="en-h">' + WORLD[r.w].n + '・第 ' + r.d + ' / ' + FLOORS + ' 層</div>' +
      '<div>生命 ' + r.hp + ' / ' + r.max + '</div><div class="en-bar"><i style="width:' + Math.max(0, r.hp / r.max * 100) + '%"></i></div>' +
      '<div class="en-sub">收穫 ' + r.bag.gold + ' 貫；裝備：' +
      (e.gear.length ? e.gear.map(g => esc(g.n) + '（' + g.ab + '+' + num(g.v, 0) + '）').join('、') : '無') + '</div></div>';
    const logHtml = '<div class="en-card en-log">' + r.log.slice().reverse().map(x => '<div>' + esc(x) + '</div>').join('') + '</div>';

    if (ended(s)) {
      return h + '<div class="en-card">大勢已定，遠征隊就此歸航。<div class="en-row">' + btn('結束遠征並領取收穫', 'home', '') + '</div></div>' + logHtml;
    }
    if (r.over) {
      return h + '<div class="en-card"><div class="en-h">' + (r.over === 'dead' ? '力竭敗退' : '主妖伏誅') + '</div>' +
        '<div>' + (r.over === 'dead' ? '只能帶回一半錢財，裝備盡失。' : '帶著滿船收穫歸航吧。') + '</div>' +
        '<div class="en-row">' + btn('返航（一個月）', 'home', '') + '</div></div>' + logHtml;
    }
    if (!DATA.length) h += '<div class="en-card"><div class="en-row">' + btn('準備中', 'none', '', true) + '</div></div>';
    else if (r.foe) h += viewFight(e, r);
    else if (r.ev != null) {
      const v = EVENTS[r.ev];
      h += '<div class="en-card"><div class="en-h">' + v.t + '</div><div>' + v.d + '</div><div class="en-row">' +
        v.o.map((o, i) => btn(o[0], 'choose', i)).join('') + '</div></div>';
    } else h += viewMap(r);
    h += logHtml + '<div class="en-row">' + btn(confirmBack ? '再按一次確認返航' : '帶著收穫返航', 'back', '', false, confirmBack ? 'en-on' : '') + '</div>';
    return h;
  }

  function viewBook(e) {
    const list = listOf('ym').concat(listOf('yr')).slice(0, 40);
    if (!list.length) return '<div class="en-card en-center">圖鑑準備中</div>';
    let h = '<div class="en-card en-sub">已見 ' + list.filter(x => e.book.indexOf(String(x[0])) >= 0).length + ' / 40</div><div class="en-grid">';
    for (let i = 0; i < 40; i++) {
      const raw = list[i];
      if (!raw || e.book.indexOf(String(raw[0])) < 0) {
        h += '<div class="en-cell en-center"><div class="en-h">？</div><div class="en-sub">第 ' + (i + 1) + ' 格・未見</div></div>';
        continue;
      }
      const m = mono(raw[0]), k = num(e.kill[m.id], 0);
      h += '<div class="en-cell"><div class="en-center"><span class="en-paper">' + monsterSvg(m, 96) + '</span></div>' +
        '<div class="en-h">' + esc(m.n) + '</div><div>' + esc(m.look) + '</div><div class="en-sub">' + esc(m.habit) + '</div>' +
        '<div>弱點：' + (k > 0 ? m.weak : '？') + '</div><div>擊退：' + k + ' 次</div></div>';
    }
    return h + '</div>';
  }

  function draw() {
    if (!root) return;
    const s = S(), e = st();
    let body;
    if (!e) body = '<div class="en-card">目前沒有遊戲進度。</div>';
    else if (working) body = '<div class="en-card en-center">舟行海上，歲月流轉……</div>';
    else if (tab === 'book') body = viewBook(e);
    else if (!loaded && !e.run) body = '<div class="en-card en-center">準備中</div>';
    else body = e.run ? viewRun(s, e) : viewDepart(s, e);
    const top = root.scrollTop;
    root.innerHTML = '<div class="en-wrap"><div class="en-head"><span class="en-title">遠征</span>' +
      btn('探索', 'tab', 'go', false, tab === 'go' ? 'en-on' : '') +
      btn('妖物圖鑑', 'tab', 'book', false, tab === 'book' ? 'en-on' : '') +
      btn('✕ 關閉', 'close', '', false, 'en-close') + '</div>' + body + '</div>';
    root.scrollTop = top;
  }

  function onClick(ev) {
    const t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t || !root || !root.contains(t)) return;
    const a = t.getAttribute('data-act'), v = t.getAttribute('data-v');
    if (a === 'close') { close(); return; }
    if (a !== 'back') confirmBack = false;
    if (a === 'tab') { tab = v; root.scrollTop = 0; }
    else if (a === 'depart') depart(v);
    else if (a === 'node') enter(Number(v));
    else if (a === 'choose') choose(Number(v));
    else if (a === 'fight') act(v);
    else if (a === 'home') goHome();
    else if (a === 'back') {
      if (confirmBack) goHome(); else confirmBack = true;
    }
    draw();
  }

  function open() {
    if (!G) return;
    css();
    load();
    if (!root) {
      root = document.createElement('div');
      root.id = 'en-ov';
      root.addEventListener('click', onClick);
      root.addEventListener('keydown', ev => {
        if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.getAttribute('data-act') === 'node') {
          ev.preventDefault();
          onClick(ev);
        }
      });
      document.body.appendChild(root);
    }
    tab = 'go';
    confirmBack = false;
    draw();
  }

  function close() {
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = null;
    result = null;
    confirmBack = false;
  }

  function init(game, render) {
    G = game;
    R = render;
    load();
  }

  window.V7Ensei = {
    init: init,
    open: open,
    close: close,
    get busy() { return !!root || working; }
  };
})();
