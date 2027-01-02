/* 個人戰入口（v7.43）：編隊（主角、同伴、敵人）、面板、結算獎懲。戰鬥本身在 v7_duel.js。 */
(function () {
  'use strict';
  var COLS = 10, ROWS = 8, CELL = 56;
  var HERO = '../assets/art2/hero/m_samurai_sengoku.webp';
  var NEXT = { '斬': '突', '突': '射', '射': '術', '術': '打', '打': '斬' };
  var TCOL = { '斬': '#c0392b', '突': '#d68910', '射': '#1e8449', '術': '#7d3c98', '打': '#5d6d7e' };
  var B = null, busy = false, DATA = null, dataP = null, artMap = null, Arena = {};

  function $(id) { return document.getElementById(id); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function key(x, y) { return x + ',' + y; }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sgn(n) { return n > 0 ? 1 : n < 0 ? -1 : 0; }
  function sameWorld(c) { var k = window.V7Map && window.V7Map.kuni && window.V7Map.kuni(), cn = !!(k && k.land === 'cn'); return !(window.V7Hero && V7Hero.cid() === c.id) && (cn ? c.world === '三國' : c.world !== '三國'); }


  /* ---------- 武器資料（內建原創；CMD-234 交件後由 JSON 覆蓋） ---------- */
  function W(id, name, world, art, type, range, shape, coef, mov, h, y) {
    return { id: id, name: name, world: world, art: art, type: type, atk: { range: range, shape: shape, coef: coef }, mov: mov || 0, human: h || 0, yokai: y || 0 };
  }
  function S(id, name, wid, need, qi, range, shape, type, fx, desc) { return { id: id, name: name, wid: wid, need: need, qi: qi, range: range, shape: shape, type: type, fx: fx, desc: desc }; }
  var BW = [
    W('katana', '打刀', '戰國', '劍術', '斬', 1, '單體', 1.0, 0, 5, 0), W('tachi', '太刀', '戰國', '劍術', '斬', 1, '單體', 1.15, -0, 8, 0),
    W('yari', '片鬼槍', '戰國', '槍術', '突', 2, '直線2', 1.0, 0, 5, 0), W('naginata', '薙刀', '戰國', '槍術', '斬', 1, '扇形3', 0.85, 0, 0, 0),
    W('bow', '和弓', '戰國', '弓術', '射', 4, '單體', 0.9, 0, 0, 0), W('tepo', '鐵砲', '戰國', '砲術', '射', 5, '單體', 1.25, -1, 10, 0),
    W('gunbai', '軍配', '戰國', '兵法', '術', 3, '十字', 0.8, 0, 0, 5), W('jian', '劍', '三國', '劍術', '斬', 1, '單體', 1.05, 0, 5, 0),
    W('halberd', '方天戟', '三國', '槍術', '突', 2, '直線2', 1.15, -1, 8, 0), W('xbow', '連弩', '三國', '弓術', '射', 4, '直線3', 0.8, 0, 0, 0),
    W('fan', '羽扇', '三國', '兵法', '術', 3, '十字', 0.85, 0, 0, 5), W('exo', '退魔劍', '降鬼', '劍術', '斬', 1, '單體', 1.05, 0, 0, 25),
    W('fuda', '符紙', '降鬼', '禮法', '術', 3, '單體', 0.95, 0, 0, 30), W('staff', '錫杖', '降鬼', '禮法', '打', 1, '周圍8', 0.8, 0, 0, 18),
    W('claw', '妖爪', '妖魔', '劍術', '斬', 1, '單體', 1.0, 0, 0, 0)
  ];
  var BS = [
    S('k1', '一文字', 'katana', 1, 3, 1, '單體', '斬', { dmg: 1.4 }, '拔刀一閃，快斬單體。'), S('k2', '斷風', 'katana', 4, 6, 1, '單體', '斬', { dmg: 1.6, brk: 1 }, '削去敵方防備，令其破防。'), S('k3', '逆月', 'katana', 7, 9, 1, '周圍8', '斬', { dmg: 1.2 }, '旋身橫斬周圍八格。'),
    S('t1', '雪走', 'tachi', 1, 4, 1, '單體', '斬', { dmg: 1.5, bleed: 1 }, '長刃拖斬，令敵淺血。'), S('t2', '朧返', 'tachi', 5, 8, 1, '單體', '斬', { dmg: 1.9, kb: 1 }, '重斬並擊退一格。'),
    S('y1', '穿雲', 'yari', 1, 3, 2, '直線2', '突', { dmg: 1.3 }, '直刺前方兩格。'), S('y2', '破陣', 'yari', 4, 6, 3, '穿透', '突', { dmg: 1.4, kb: 1 }, '貫穿直線三格並擊退。'), S('y3', '鬼哭', 'yari', 7, 10, 2, '單體', '突', { dmg: 2.2, brk: 1 }, '全力一突，大破防禦。'),
    S('n1', '月弧', 'naginata', 1, 3, 1, '扇形3', '斬', { dmg: 1.2 }, '半月弧斬，掃過前方扇面。'), S('n2', '鐵壁', 'naginata', 5, 7, 1, '周圍8', '斬', { dmg: 1.1, kb: 1 }, '旋舞薙刀，逼退四周。'),
    S('b1', '燕返矢', 'bow', 1, 3, 4, '單體', '射', { dmg: 1.35 }, '遠射單體。'), S('b2', '連珠', 'bow', 4, 6, 4, '直線3', '射', { dmg: 1.1 }, '連射前方一線。'), S('b3', '鳴鏑', 'bow', 7, 9, 5, '單體', '射', { dmg: 1.8, stun: 1 }, '鳴鏑震耳，令敵暈眩。'),
    S('p1', '一發入魂', 'tepo', 1, 4, 5, '單體', '射', { dmg: 1.5 }, '精準一發。'), S('p2', '三段射', 'tepo', 5, 8, 5, '直線3', '射', { dmg: 1.3 }, '火繩連發，貫穿一線。'), S('p3', '轟雷', 'tepo', 8, 12, 4, '十字', '射', { dmg: 1.5, stun: 1 }, '轟聲四起，震暈範圍內敵人。'),
    S('g1', '鼓舞', 'gunbai', 1, 4, 3, '十字', '術', { buff: 1 }, '揮軍配鼓舞範圍內我方攻勢。'), S('g2', '詭道', 'gunbai', 4, 6, 3, '單體', '術', { dmg: 1.5, brk: 1 }, '擾亂敵陣，令其破防。'), S('g3', '火計', 'gunbai', 7, 10, 3, '十字', '術', { dmg: 1.4, bleed: 1 }, '火勢蔓延，範圍灼傷。'),
    S('j1', '回風', 'jian', 1, 3, 1, '單體', '斬', { dmg: 1.4 }, '回身一劍。'), S('j2', '雙影', 'jian', 5, 7, 1, '直線2', '斬', { dmg: 1.4, bleed: 1 }, '雙影劍氣，傷及兩格。'),
    S('h1', '裂地', 'halberd', 1, 4, 2, '直線2', '突', { dmg: 1.4 }, '戟鋒裂地。'), S('h2', '橫掃千軍', 'halberd', 6, 10, 1, '周圍8', '打', { dmg: 1.4, kb: 1 }, '大戟橫掃，擊退周圍。'),
    S('x1', '飛蝗', 'xbow', 1, 3, 4, '直線3', '射', { dmg: 1.0 }, '短矢如蝗，射穿一線。'), S('x2', '連環', 'xbow', 5, 7, 4, '單體', '射', { dmg: 1.7, bleed: 1 }, '連環弩箭，令敵淺血。'),
    S('f1', '借風', 'fan', 1, 4, 3, '十字', '術', { buff: 1 }, '羽扇借風，增益範圍內我方。'), S('f2', '連環計', 'fan', 5, 8, 3, '單體', '術', { dmg: 1.7, stun: 1 }, '令敵陷入混亂而暈眩。'),
    S('e1', '祓斬', 'exo', 1, 3, 1, '單體', '斬', { dmg: 1.4 }, '退魔之劍，專克妖物。'), S('e2', '破邪', 'exo', 5, 7, 1, '周圍8', '斬', { dmg: 1.3, seal: 1 }, '斬破邪氣並封印妖力。'),
    S('u1', '鎮符', 'fuda', 1, 3, 3, '單體', '術', { dmg: 1.3, seal: 1 }, '貼符鎮住妖力。'), S('u2', '清淨', 'fuda', 3, 5, 3, '十字', '術', { heal: 1.0 }, '淨化範圍內同伴的傷勢。'), S('u3', '雷符', 'fuda', 6, 9, 3, '十字', '術', { dmg: 1.4, stun: 1 }, '雷光炸裂，暈眩範圍敵人。'),
    S('s1', '鳴環', 'staff', 1, 3, 1, '周圍8', '打', { dmg: 1.1, kb: 1 }, '錫杖鳴環，逼退四周。'), S('s2', '加持', 'staff', 4, 6, 2, '十字', '術', { heal: 0.8, buff: 1 }, '加持同伴，療傷並增益。'),
    S('c1', '裂爪', 'claw', 1, 3, 1, '單體', '斬', { dmg: 1.4, bleed: 1 }, '妖爪撕裂。'), S('c2', '狐火', 'claw', 1, 4, 3, '十字', '術', { dmg: 1.2 }, '狐火燎原。'), S('c3', '妖氣衝', 'claw', 1, 6, 1, '周圍8', '打', { dmg: 1.2, kb: 1 }, '妖氣向外迸發。')
  ];

  var ALIAS = { katana: 'wp_uchigatana', tachi: 'wp_tachi', yari: 'wp_katakamayari', naginata: 'wp_naginata', bow: 'wp_yumi', tepo: 'wp_teppo', gunbai: 'wp_gunbai', jian: 'wp_jian', halberd: 'wp_fangtian', xbow: 'wp_liannu', fan: 'wp_yushan', exo: 'wp_taima_sword', fuda: 'wp_ofuda', staff: 'wp_shakujo' };
  function R(id) { return DATA.tm[id] ? id : (ALIAS[id] && DATA.tm[ALIAS[id]] ? ALIAS[id] : (DATA.tm.katana ? 'katana' : 'wp_uchigatana')); }
  function mulPct(v, d) { if (v == null) return d || 0; v = +v; return Math.abs(v) <= 3 ? Math.round((v - 1) * 100) : v; }
  function normType(w) {
    var a = w['普攻'] || {}, hm = w['對人對妖加成'] || {};
    return { id: w.id, name: w['名稱'] || w.name, world: w['世界'] || w.world || '', art: w['對應技藝'] || w.art || '劍術', type: w['類型'] || w.type || guessType(w),
      atk: { range: a['射程'] || (w.atk && w.atk.range) || 1, shape: a['範圍形狀'] || (w.atk && w.atk.shape) || '單體', coef: a['傷害係數'] || (w.atk && w.atk.coef) || 1 }, mov: w['移動修正'] || w.mov || 0,
      human: w['對人對妖加成'] ? mulPct(hm['對人']) : (w.human || 0), yokai: w['對妖加成'] != null || w['對人對妖加成'] ? mulPct(hm['對妖']) : (w.yokai || 0) };
  }
  function guessType(w) { var a = w['對應技藝'] || ''; return a === '弓術' || a === '砲術' ? '射' : a === '槍術' ? '突' : a === '兵法' || a === '符術' ? '術' : a === '打擊' ? '打' : '斬'; }
  function normSkill(s) {
    var e = s['效果'] != null ? s['效果'] : s.fx || {}, fx = {}, need = s['需要技藝等級'] || s.need || 1;
    if (typeof e === 'string') { e = {}; }
    if (s.fx && typeof s.fx === 'object' && s['效果'] == null) fx = s.fx;
    else {
      var d = e['傷害倍率'] != null ? e['傷害倍率'] : e['傷害'] != null ? e['傷害'] : null; if (d != null) fx.dmg = +d;
      if (e['對妖倍率']) fx.yk = +e['對妖倍率']; if (e['對妖傷害']) fx.ykdmg = +e['對妖傷害'];
      if (e['流血']) fx.bleed = +e['流血'] || 2; if (e['破防']) fx.brk = +e['破防'] || 2; if (e['擊退']) fx.kb = 1; if (e['暈眩']) fx.stun = 1; if (e['封印妖力']) fx.seal = +e['封印妖力'] || 2;
      if (e['增益攻擊']) fx.bA = +e['增益攻擊']; if (e['增益防禦']) fx.bD = +e['增益防禦']; if (e['增益移動']) fx.bM = +e['增益移動'];
      if (e['降速']) fx.slow = +e['降速'] || 2; if (e['定身']) fx.root = +e['定身'] || 1; if (e['解除異常']) fx.cleanse = 1; if (e['回氣']) fx.qiG = +e['回氣'];
      if (e['治療']) fx.heal = +e['治療']; if (e['拉近']) fx.pull = 1; if (e['背擊加成']) fx.back = +e['背擊加成']; if (e['免疫異常']) fx.immune = 1;
      if (e['增益閃避'] || e['增益士氣'] || e['反擊強化']) fx.bD = fx.bD || 2;
      if (typeof e === 'object' && !Object.keys(fx).length) fx.dmg = 1.15 + 0.08 * need;
    }
    return { id: s.id, name: s['招名'] || s.name, wid: s['武器種類'] || s.wid, need: need, qi: s['消耗氣'] != null ? s['消耗氣'] : s.qi || 0, range: s['射程'] != null ? s['射程'] : s.range || 1, shape: s['範圍形狀'] || s.shape || '單體', type: s['類型'] || s.type || '斬', fx: fx, desc: s['說明'] || s.desc || '' };
  }
  function loadData() {
    if (dataP) return dataP;
    dataP = (async function () {
      var types = BW.map(normType), skills = BS.map(normSkill), ext = 0;
      function arr(j, ks) { if (Array.isArray(j)) return j; for (var i = 0; i < ks.length; i++) if (j && Array.isArray(j[ks[i]])) return j[ks[i]]; return null; }
      try { var r = await fetch('./data/v7_weapon_types.json'); if (r.ok) { var a = arr(await r.json(), ['weapon_types', '武器', '武器種類', 'weapons', 'types', 'items']); if (a && a.length) { var m = { claw: types.filter(function (t) { return t.id === 'claw'; })[0] }; a.forEach(function (w) { var t = normType(w); m[t.id] = t; }); types = Object.keys(m).map(function (k) { return m[k]; }); ext++; } } } catch (e) { }
      try { var r2 = await fetch('./data/v7_weapon_skills.json'); if (r2.ok) { var b = arr(await r2.json(), ['weapon_skills', '招式', '武器技', 'skills', 'items']); if (b && b.length) { var ms = {}; skills.forEach(function (s) { if (s.wid === 'claw') ms[s.id] = s; }); b.forEach(function (s) { var n = normSkill(s); ms[n.id] = n; }); skills = Object.keys(ms).map(function (k) { return ms[k]; }); ext++; } } } catch (e) { }
      try { var r3 = await fetch('./data/art_map.json'); var j3 = await r3.json(); artMap = j3.map || j3.characters || j3; } catch (e) { artMap = {}; }
      var tm = {}, sm = {};
      types.forEach(function (t) { tm[t.id] = t; });
      skills.forEach(function (s) { (sm[s.wid] = sm[s.wid] || []).push(s); });
      Object.keys(sm).forEach(function (k) { sm[k].sort(function (a, b) { return a.need - b.need; }); });
      DATA = { types: types, tm: tm, sm: sm, ext: ext };
    })();
    return dataP;
  }

  /* ---------- 單位 ---------- */
  var ART_BAND = { p: '../assets/art2/p/' };
  function lvOf(skills, art) { var m = { '符術': '禮法', '劍術': '武藝', '槍術': '武藝', '打擊': '武藝' }; return skills[m[art] || art] || 0; }
  function mkUnit(o) {
    var w = DATA.tm[R(o.wid)];
    var u = { id: o.id, name: o.name, side: o.side, kind: o.kind || 'human', w: w, wid: w.id, img: o.img || null, hp: o.hp, maxhp: o.hp, atk: o.atk, def: o.def || 0, pH: o.pH || 0, pY: o.pY || 0,
      qi: o.qi != null ? o.qi : 40, maxqi: o.maxqi || 60, spd: o.spd || 10, mov: Math.max(2, 4 + (w.mov || 0) + (o.hv ? 1 : 0)), lv10: o.lv10, x: 0, y: 0, f: o.side === 'a' ? [1, 0] : [-1, 0],
      bleed: 0, stun: 0, brk: 0, buff: 0, seal: 0, dbuff: 0, mbuff: 0, slow: 0, root: 0, boss: !!o.boss, sig: o.sig || null };
    return u;
  }
  function weaponFromName(n) {
    n = n || '';
    if (/銃|砲|筒/.test(n)) return 'tepo'; if (/弩/.test(n)) return 'xbow'; if (/弓/.test(n)) return 'bow'; if (/薙|偃月/.test(n)) return 'naginata'; if (/戟/.test(n)) return 'halberd'; if (/槍|鑓|矛/.test(n)) return 'yari';
    if (/符|札/.test(n)) return 'fuda'; if (/杖|鈴/.test(n)) return 'staff'; if (/扇/.test(n)) return 'fan'; if (/配/.test(n)) return 'gunbai'; if (/太刀|大太刀/.test(n)) return 'tachi'; if (/退魔|祓/.test(n)) return 'exo'; if (/劍/.test(n)) return 'jian';
    return 'katana';
  }
  function allyWeapon(c, duel) {
    if (c['武器'] && DATA && DATA.tm && DATA.tm[c['武器']] && !(duel && c['武力'] >= 60 && DATA.tm[c['武器']].art === '兵法')) return c['武器'];
    var s = c['技藝熟練'] || {}, best = '武藝', bv = -1;
    (duel && c['武力'] >= 60 ? ['武藝', '弓術', '砲術'] : ['武藝', '弓術', '砲術', '兵法']).forEach(function (k) { if ((s[k] || 0) > bv) { bv = s[k] || 0; best = k; } });
    var h = 0; for (var i = 0; i < c.id.length; i++) h += c.id.charCodeAt(i);
    return { '武藝': c['槍'] ? (h % 3 ? 'yari' : 'naginata') : h % 2 ? 'tachi' : 'katana', '弓術': 'bow', '砲術': 'tepo', '兵法': 'gunbai' }[best];
  }
  function eqBonus(core) {
    var e = { atk: 0, def: 0, hp: 0, h: 0, y: 0, name: '' };
    try { if (window.V7Equipment) { var st = core.state, q = new window.V7Equipment(core.data.items), cb = q.calculateBonuses(st); e = { atk: Math.round(cb.baseValue * 0.25), def: Math.round(cb.baseValue * 0.08), hp: Math.round(cb.baseValue * 0.5), h: cb.humanBonusPct, y: cb.demonBonusPct, name: '' }; var eqw = st.equipped && st.equipped['武器']; if (eqw) { var it = (core.data.items || []).filter(function (i) { return i.id === eqw; })[0]; e.name = it ? it.name : ''; } } } catch (er) { }
    return e;
  }
  function rankAllies(core) {
    var st = core.state, r = (st.career && st.career.rankLevel) || 0, ab = st.abil || {};
    var n = [1, 1, 1, 1, 2, 3, 4, 5][Math.min(7, r)] + ((ab.統御 || 0) >= 80 ? 1 : 0);
    return Math.min(6, n);
  }
  function charUnit(core, id, side) {
    var c = core.getCharacterById(id), wid = allyWeapon(c, 1), w = DATA.tm[R(wid)], s = c['技藝熟練'] || {};
    var u = mkUnit({ id: side === 'a' ? id : 'e_' + id, name: c.name, side: side, wid: wid, img: artMap[id] ? '../' + artMap[id] : null, hp: Math.round(60 + c['統御'] * 0.5), atk: Math.round(10 + (w.type === '術' ? c['智力'] : c['武力']) * 0.34), qi: 40, maxqi: 56, spd: 8 + Math.round(c['武力'] / 12), hv: (s['馬術'] || 0) >= 70 });
    u.lv10 = Math.min(10, Math.max(1, Math.ceil((lvOf(s, w.art)) / 10))); u.sig = (c['招牌技'] || {}).name || null; return u;
  }
  function build(core, scen, heroW) {
    var st = core.state, ab = st.abil || {}, sk = st.skills || {}, eq = eqBonus(core), units = [], i;
    var hw = DATA.tm[heroW] ? heroW : R(weaponFromName(eq.name)), wt = DATA.tm[hw];
    var hl = Math.min(10, (window.V7Abil ? window.V7Abil.lv(lvOf(sk, wt.art)) : 1) * 2 ); if (hl < 1) hl = 1;
    var hero = mkUnit({ id: 'player', name: (window.V7Hero ? V7Hero.name() : '主角'), side: 'a', wid: hw, img: (window.V7Hero ? V7Hero.img() : HERO), hp: Math.round(75 + (ab.統御 || 40) * 0.55) + eq.hp, atk: Math.round(10 + (wt.type === '術' ? ab.智力 || 40 : ab.武力 || 40) * 0.36) + eq.atk, def: eq.def, pH: eq.h, pY: eq.y,
      qi: 40, maxqi: 56 + Math.round((ab.智力 || 40) / 8), spd: 10 + Math.round(((ab.武力 || 40) + (sk.馬術 || 0)) / 10), hv: (sk.馬術 || 0) >= 30 });
    hero.lv10 = hl; hero.sig = st.sp && st.sp.武藝 ? '無影一閃' : null;
    units.push(hero);
    var LD = {}; V7Kuni.K.fac.forEach(function (x, f) { LD[V7Kuni.lordOf(f)] = 1; }); if (st.career && st.career.lordId) LD[st.career.lordId] = 1; LD[V7Hero.cid()] = 1; // 各家當主不會陪你打山賊
    var myF = V7Kuni.myFac(st), nA = rankAllies(core), pool = Object.keys(st.affinity || {}).filter(function (k) { var c = core.getCharacterById(k), f = c && V7Kuni.affil(c); return c && sameWorld(c) && !LD[k] && (f == null || f === myF); }).sort(function (a, b) { return st.affinity[b] - st.affinity[a]; });
    // 同伴只會是自己人：家臣 → 有交情的同僚或自由身 → 主家同僚。不拿別國武將湊數
    pool = (((st.flags.ret || {}).list) || []).map(function (m) { return m.id; }).filter(function (k) { return core.getCharacterById(k) && !LD[k]; }).concat(pool); if (myF >= 0 && myF != null) V7Kuni.troops(st, V7Kuni.capital(st, myF) || 0, 12, myF).forEach(function (c) { if (!LD[c.id] && sameWorld(c) && V7Kuni.affil(c) === myF) pool.push(c.id); }); pool = pool.filter(function (k, j) { return pool.indexOf(k) === j; });
    pool.slice(0, nA).forEach(function (id) { units.push(charUnit(core, id, 'a')); });
    var C0 = Arena.castles[scen], mult = 1 + Math.random(), nE = Math.max(units.length > 1 || C0 ? 2 : 1, Math.min(12, Math.round(units.length * mult)));
    var C = Arena.castles[scen], gen = [];
    if (C) {
      gen.push({ name: C.boss, kind: 'yokai', wid: 'claw', img: C.bimg, hp: C.hp, atk: Math.round(C.atk * 0.95), boss: 1, lv: 8, def: 6, vkey: C.vkey });
      for (i = 1; i < nE; i++) gen.push({ name: '妖兵' + i, kind: 'yokai', wid: 'claw', img: C.gimg, hp: Math.round(C.ghp * 0.85), atk: Math.round(C.gatk * 0.85), lv: 3 + rnd(3), def: 2 });
    } else if (scen === 'arena') {
      var gens = (core.data.characters || []).filter(sameWorld).sort(function (a, b) { return (b['武力'] + b['統御']) - (a['武力'] + a['統御']); }).slice(0, 30).sort(function () { return Math.random() - 0.5; });
      nE = Math.max(2, Math.min(units.length + 1, nE));
      for (i = 0; i < nE; i++) { var c2 = gens[i % gens.length], wid2 = allyWeapon(c2); gen.push({ name: c2.name, kind: 'human', wid: wid2, img: artMap[c2.id] ? '../' + artMap[c2.id] : null, hp: Math.round(50 + c2['統御'] * 0.4), atk: Math.round(9 + c2['武力'] * 0.26), lv: Math.min(10, Math.ceil((lvOf(c2['技藝熟練'] || {}, DATA.tm[R(wid2)].art)) / 10)), def: 1 }); }
    } else {
      var bw = ['katana', 'katana', 'yari', 'bow', 'tachi'], bwid;
      for (i = 0; i < nE; i++) gen.push({ name: '山賊' + (i + 1), kind: 'human', wid: bwid = bw[rnd(bw.length)], img: foePic(bwid, i), hp: 74 + rnd(16), atk: 20 + rnd(5), lv: 1 + rnd(4), def: 1 });
    }
    gen.forEach(function (g, i) { var e = mkUnit({ id: 'e' + i, name: g.name, side: 'e', kind: g.kind, wid: g.wid, img: g.img, hp: g.hp, atk: g.atk, def: g.def, qi: 40, maxqi: 56, spd: 7 + rnd(6), boss: g.boss }); e.lv10 = g.lv; e.vkey = g.vkey || null; units.push(e); });
    return { units: units, over: null, scen: scen || null };
  }

  var CORE = null, RENDER = null;
  function draw(core, render) {
    if (core) { CORE = core; RENDER = render; } else { core = CORE; render = RENDER; }
    var box = $('grid2-panel'); if (!box || !core) return;
    if (!B) {
      if (!DATA) { box.innerHTML = '<p class="gnote">載入武器資料中…</p>'; loadData().then(function () { draw(core, render); }); return; }
      var st = core.state, locked = !st || st.pendingEventId || st.ending;
      var cl = {}; ((st && st.flags && st.flags.clearedCastles) || []).forEach(function (k) { cl[k] = true; });
      var eq = eqBonus(core), n = Math.min(3, rankAllies(core));
      var h0 = '<p class="gnote">白圈是你能走的範圍（武力越高越大），紅扇形是攻擊範圍，敵人踏進來就會挨打。每回合回 1 氣，攢夠了用秘技。同伴 ' + n + ' 人，各自行動。</p><p>現在的武器：' + esc(eq.name || '木刀') + '（開戰前可改用其他持有的武器）</p>';
      h0 += '<button id="g2-start" class="btn-primary"' + (locked ? ' disabled' : '') + '>討伐山賊（對人）</button> <button id="g2-arena" class="btn-primary"' + (locked ? ' disabled' : '') + '>武道大會</button> ';
      Object.keys(Arena.castles).forEach(function (k) { var C = Arena.castles[k], ok = !C.need || cl[C.need]; h0 += '<button class="btn-primary" data-castle="' + k + '"' + (locked || !ok ? ' disabled' : '') + '>' + (cl[k] ? '✓ ' : '') + C.name + (ok ? '' : '（需先攻下' + Arena.castles[C.need].name + '）') + '</button> '; });
      box.innerHTML = h0 + '<p id="g2-result" class="gnote">' + esc(Arena.msg || '') + '</p>';
      var go = function (scen) { return function () { start(core, render, scen); }; };
      $('g2-start').onclick = go(null); $('g2-arena').onclick = go('arena');
      box.querySelectorAll('button[data-castle]').forEach(function (b) { b.onclick = go(b.getAttribute('data-castle')); });
      return;
    }
  }
  /* v7.43 個人戰改由 V7Duel 進行（自由移動圈、朝向、氣力、秘技卡）；本檔只負責編隊與結算 */
  function lv5(v) { return window.V7Abil ? V7Abil.lv(v || 0) : Math.min(5, Math.floor((v || 0) / 20)); }
  function clsOf(w, name) {
    if (/鎌/.test(name || '')) return 'chain'; if (/苦無|手裡劍|忍刀/.test(name || '')) return 'kunai'; if (!w) return 'blade'; if (w.id === 'claw') return 'claw'; if (w.id === 'wp_shinobi') return 'kunai';
    return { 劍術: 'blade', 打擊: 'blade', 槍術: 'spear', 弓術: 'bow', 砲術: 'gun', 忍術: 'kunai', 兵法: 'talis', 符術: 'talis', 禮法: 'talis' }[w.art] || 'blade';
  }
  function skLv(sk, cls) { sk = sk || {}; return cls === 'talis' ? Math.max(lv5(sk.禮法), lv5(sk.兵法)) : cls === 'kunai' || cls === 'chain' ? lv5(sk.忍術) : lv5(sk[{ blade: '武藝', spear: '武藝', bow: '弓術', gun: '砲術', claw: '武藝' }[cls]]); }
  function toDuel(core, u) {
    var st = core.state, hero = u.id === 'player', c = hero ? null : core.getCharacterById(String(u.id).replace(/^e_/, '')) || (core.data.characters || []).filter(function (x) { return x.name === u.name; })[0];
    var cls = clsOf(u.w), sk = hero ? st.skills : c ? c['技藝熟練'] : null, name = '';
    if (c && cls === 'blade' && /忍|伊賀|甲賀|根來/.test((c.tag || '') + c.name)) cls = c.id.charCodeAt(c.id.length - 1) % 2 ? 'chain' : 'kunai';
    var d = { id: u.id, name: u.name, side: u.side, kind: u.kind, cls: cls, img: u.img, hp: u.hp, maxhp: u.maxhp, atk: u.atk, def: u.def, pH: u.pH, pY: u.pY, boss: u.boss, famous: !!c,
      str: u.str0 ? u.str0 : hero ? (st.abil || {}).武力 || 40 : c ? c['武力'] : u.boss ? Math.min(95, 45 + u.atk * 1.4) : u.kind === 'yokai' ? 52 : 40 + u.lv10 * 3, lv: sk ? skLv(sk, cls) : Math.min(4, Math.round(u.lv10 / 2)) };
    if (sk) { d.tac = lv5(sk.兵法); d.med = lv5(sk.醫術); d.calc = lv5(sk.算術); d.nego = lv5(sk.交涉); d.nin = cls === 'kunai' || cls === 'chain' ? d.lv : lv5(sk.忍術); }
    var t = c ? (c.tag || '') + c.name : ''; d.spr = hero ? (st.gender === 'f' ? 'hero_female' : 'hero_male') : /僧|法主|寺|上人|道士|仙/.test(t) ? 'npc_monk' : /姬|正室|賢母|女|夫人|御前/.test(t) ? 'npc_miko' : !c || /劍豪|浪人|忍|傭兵/.test(t) ? 'npc_ronin' : 'npc_samurai';
    if (/shutendoji|boss_eclipse|boss_oni/.test(u.img || '')) d.anim = 'demonlord';
    var bn = window.V7SanDuel && V7San.mine ? V7SanDuel.bonus(hero ? V7San.mine() : u.sk0 || (c ? V7San.skillsOf(c) : [])) : 0; if (bn) { d.hp += bn * 2; d.maxhp += bn * 2; u.atk = d.atk = d.atk * (1 + bn * 0.012); } // 武藝類特技
    if (hero) {
      if (window.V7Life) { d.known = V7Life.cards(st); var ill = !!st.flags.sick; d.hp = Math.max(1, Math.round(d.maxhp * (0.35 + 0.65 * V7Life.vit(st) / 100))); if (ill) { d.str = Math.round(d.str / 2); d.atk *= 0.6; } }
      var it = core.data.items || [], own = (st.inventory || []).slice(), eq = st.equipped && st.equipped['武器']; if (eq && own.indexOf(eq) < 0) own.unshift(eq);
      var cur = it.filter(function (i) { return i.id === eq; })[0], bv = cur ? +cur['基本值'] || 0 : 0;
      d.weapons = own.map(function (id) { return it.filter(function (i) { return i.id === id && i['部位'] === '武器'; })[0]; }).filter(Boolean).map(function (i) { var k = clsOf(DATA.tm[R(weaponFromName(i.name))], i.name); return { name: i.name, cls: k, lv: skLv(sk, k), atk: u.atk + ((+i['基本值'] || 0) - bv) * 0.25, on: i.id === eq }; });
      if (!d.weapons.length) d.weapons = [{ name: '木刀', cls: 'blade', lv: skLv(sk, 'blade'), atk: u.atk, on: 1 }];
      var w = d.weapons.filter(function (x) { return x.on; })[0] || d.weapons[0]; d.cls = w.cls; d.lv = w.lv; d.atk = w.atk;
    }
    return d;
  }
  function play(core, render, b, title, scene, auto) {
    if (window.V7Duel.busy) return Promise.resolve();
    var A = b.units.filter(function (u) { return u.side === 'a'; }).slice(0, 4), E = b.units.filter(function (u) { return u.side === 'e'; }).slice(0, 6), U = A.concat(E).map(function (u) { return toDuel(core, u); }); if (b.duel && b.duel.vip) U.forEach(function (u) { if (u.id === 'ally') { u.vip = 1; u.hp = u.maxhp = Math.round(u.maxhp * 1.3); } });
    var hp0 = U[0].hp / U[0].maxhp, mine = U[0].id === 'player';
    B = b; return V7Duel.fight({ units: U, title: title, scene: scene, month: core.state.month, cn: !!(window.V7Map && V7Map.kuni && (V7Map.kuni() || {}).land === 'cn'), flee: b.scen !== 'cup', say: b.duel && b.duel.say, auto: auto, weapons: U[0].weapons, pay: function (n) { core.state.gold = Math.max(0, core.state.gold - n); } }).then(function (r) { if (mine && window.V7Life) V7Life.tire(core.state, Math.max(3, (hp0 - Math.max(0, U[0].hp) / U[0].maxhp) * 45)); B.over = r; if (b.duel) b.duel.hp = Math.max(0, U[0].hp) / U[0].maxhp / Math.max(0.01, hp0); finish(core, render); return r; });
  }
  function start(core, render, scen) {
    if (B) return; if (scen === 'arena') return cup(core, render); loadData().then(function () { var C = Arena.castles[scen]; return play(core, render, build(core, scen, null), C ? C.name : scen === 'arena' ? '武道大會' : '討伐山賊', C ? 'castle' : scen === 'arena' ? 'dojo' : 'field'); });
  }
  function rest(s, v) { if (v != null) s.flags.vit = v; return window.V7Life ? V7Life.vit(s) : 100; }
  /* 武道大會：一對一淘汰賽三場，對手一場比一場強，每場之間體力回滿 */
  async function cup(core, render) {
    await loadData(); var P = (core.data.characters || []).filter(sameWorld).sort(function (a, b) { return a['武力'] - b['武力']; }), n = P.length, i, r = 'win';
    if (n < 6) return;
    var me = (core.state.abil || {}).武力 || 40, k = 0; while (k < n - 1 && P[k]['武力'] < me) k++;
    var pick = [k * 0.4, k + (n - k) * 0.2, n * 0.9].map(function (q) { return P[Math.min(n - 1, Math.floor(q) + rnd(Math.max(1, Math.floor(n * 0.08))))]; });
    var v0 = rest(core.state);
    for (i = 0; i < 3 && r === 'win'; i++) {
      rest(core.state, v0); // 每場之間體力回滿到開賽時
      var b = build(core, 'arena', null), e = charUnit(core, pick[i].id, 'e'); b.units = [b.units[0], e]; b.scen = 'cup';
      r = await play(core, render, b, '武道大會　' + ['首戰', '準決勝', '決勝'][i] + '：' + e.name, 'dojo');
    }
    B = { over: r, scen: 'arena', units: [] }; finish(core, render);
  }
  /* 連戰：依序打倒 ids，全勝才算贏 */
  async function tourney(core, render, ids, title, done) {
    if (B) return; await loadData(); var i, r = 'win', w = 0;
    var v0 = rest(core.state); for (i = 0; i < ids.length && r === 'win'; i++) { rest(core.state, v0); var b = build(core, 'arena', null), e = charUnit(core, ids[i], 'e'); b.units = [b.units[0], e]; b.scen = 'cup'; r = await play(core, render, b, title + '　第 ' + (i + 1) + ' 戰：' + e.name, 'dojo'); if (r === 'win') w++; }
    render(); done(r, w);
  }
  /* 無名對手的立繪照手上的兵器挑：拿弓的就畫拿弓的人（v8.19，原本浪人圖與忍者圖輪流用，兵器對不上） */
  function foePic(w, i) { var cn = !!(window.V7Map && V7Map.kuni && (V7Map.kuni() || {}).land === 'cn'); return '../assets/art2/' + (w === 'wp_shinobi' ? 'troop/troop_ninja' : cn ? (w === 'bow' || w === 'yari' || i % 2 ? 'p/bandit_sg' : 'hero/m_samurai_sanguo') : w === 'bow' ? 'troop/troop_bow' : w === 'yari' ? 'troop/troop_spear' : i % 2 ? 'p/bandit_jp' : 'troop/troop_ronin') + '.webp'; }
  /* 路邊的架：o = { n 人數, lv 1~10, name, title, solo 不帶同伴, ally 助拳者名字, scene, done(勝,逃) } */
  function brawl(core, render, o) {
    return loadData().then(function () {
      if (B) return; var b = build(core, null, null), a = b.units.filter(function (u) { return u.side === 'a'; }), i, L = o.solo ? [a[0]] : a.slice(0, 4), wp = ['katana', 'yari', 'katana', 'bow'], ew;
      if (o.ally) L.push(Object.assign(mkUnit({ id: 'ally', name: o.ally, side: 'a', wid: 'katana', img: '../assets/art2/troop/troop_ronin.webp', hp: 70, atk: 18, def: 0 }), { lv10: 3 }));
      (o.crew || []).forEach(function (n, i) { L.push(Object.assign(mkUnit({ id: 'crew' + i, name: n, side: 'a', wid: 'katana', img: '../assets/art2/troop/troop_ronin.webp', hp: 66, atk: 17, def: 0 }), { lv10: 3 })); });
      var yj = !o.solo && window.V7Takumi && V7Takumi.guard(core.state); if (yj) L.push(Object.assign(mkUnit({ id: 'yoj', name: yj.n, side: 'a', wid: 'katana', img: '../assets/art2/town/folk/' + yj.im + '.webp', hp: 60 + yj.lv * 7, atk: 14 + yj.lv * 2, def: 0 }), { lv10: yj.lv })); // 酒場請來的保鏢
      (o.mates || []).forEach(function (id) { if (core.getCharacterById(id) && !L.some(function (u) { return u.id === id; })) L.push(charUnit(core, id, 'a')); });
      for (i = 0; i < o.n; i++) L.push(Object.assign(mkUnit({ id: 'e' + i, name: o.name + (o.n > 1 ? i + 1 : ''), side: 'e', kind: 'human', wid: ew = o.cls === 'kunai' ? 'wp_shinobi' : wp[(i + rnd(3)) % 4], img: foePic(ew, i), hp: 62 + o.lv * 6 + rnd(12), atk: 15 + o.lv * 2.2, def: 0 }), { lv10: o.lv }));
      b.units = L; b.scen = 'duel'; b.duel = o; return play(core, render, b, o.title, o.scene || 'field', o.auto);
    });
  }
  /* 街道上的妖魔：帶同伴就地討伐，done(勝, 逃) */
  var HUNT = [['野狐', 'fox'], ['小鬼', 'oni'], ['怨靈', 'wraith'], ['竹精', 'bamboo'], ['天狗', 'tengu']];
  function hunt(core, render, done, kind) {
    return loadData().then(function () {
      if (B) return; var b = build(core, null, null), L = b.units.filter(function (u) { return u.side === 'a'; }).slice(0, 4), y = HUNT[kind != null ? kind % HUNT.length : rnd(HUNT.length)], n = Math.min(4, L.length + 1), i, img = '../assets/art/unit_' + y[1] + '.jpg';
      for (i = 0; i < n; i++) L.push(Object.assign(mkUnit({ id: 'e' + i, name: y[0] + (n > 1 ? i + 1 : ''), side: 'e', kind: 'yokai', wid: 'claw', img: img, hp: 72 + rnd(16), atk: 17 + rnd(4), def: 1 }), { lv10: 2 + rnd(3) }));
      b.units = L; b.scen = 'duel'; b.duel = { done: done }; return play(core, render, b, '街道討伐：' + y[0], 'field');
    });
  }
  function startDuel(core, render, o) {
    return loadData().then(function () {
      var b = build(core, 'arena', null), a = b.units[0];
      if (o.aId && o.aId !== 'player') a = charUnit(core, o.aId, 'a');
      var e; if (o.foe) { var z = o.foe, zw = /槍/.test(z.n) ? 'yari' : /刀|劍/.test(z.n) ? 'katana' : ['katana', 'yari', 'tachi'][z.n.length % 3]; e = mkUnit({ id: 'x_foe', name: z.n, side: 'e', kind: 'human', wid: zw, img: z.img || foePic(zw, 0), hp: Math.round(60 + z.武 * 0.5), atk: Math.round(10 + z.武 * 0.34) }); e.lv10 = Math.max(1, Math.min(10, Math.round((z.武 - 30) / 7))); e.str0 = z.武; e.sk0 = z.sk; }
      else e = charUnit(core, o.bId, 'e'); b.units = [a, e]; b.scen = 'duel'; b.duel = o; b.solo = a.id === 'player' ? 1 : 0;
      return play(core, render, b, o.title || a.name + ' 對 ' + e.name, o.scene || 'field', o.auto);
    });
  }
  /* ---------- 結算 ---------- */
  function finish(core, render) {
    var won = B.over === 'win', flee = B.over === 'flee', msg, scen = B.scen, C = Arena.castles[scen];
    if (scen === 'cup') { B = null; return; }
    if (scen === 'duel') { var dn = B.duel.done; if (won && B.solo && window.V7Rissin) V7Rissin.note(core.state, 'duel'); Arena.msg = won ? '單挑獲勝！' : flee ? '逃離單挑，平手。' : '單挑落敗…'; B = null; render(); if (dn) dn(won, flee); return; }
    core.runSystem(function (s) {
      if (won && C) {
        s.gold += C.gold; s.stats.名望 = Math.min(100, s.stats.名望 + C.fame);
        if (s.abil) { s.abil.武力 = Math.min(100, s.abil.武力 + 3); s.abil.統御 = Math.min(100, s.abil.統御 + 3); }
        s.flags.clearedCastles = s.flags.clearedCastles || []; if (s.flags.clearedCastles.indexOf(scen) < 0) s.flags.clearedCastles.push(scen);
        var pool = (core.data.items || []).filter(function (i) { return i.rarity === C.drop && (i['對妖加成%'] || 0) >= 8 && s.inventory.indexOf(i.id) < 0; });
        var drop = pool.length ? pool[rnd(pool.length)] : null; if (drop) s.inventory.push(drop.id);
        msg = C.name + '攻陷！貫高 +' + C.gold + '、名望 +' + C.fame + '、武力統御 +3' + (drop ? '，獲得「' + drop.name + '」（' + drop.rarity + '）' : '') + '。';
      } else if (won && scen === 'arena') {
        s.gold += 200; s.stats.名望 = Math.min(100, s.stats.名望 + 6); if (s.abil) { s.abil.武力 = Math.min(100, s.abil.武力 + 2); s.abil.魅力 = Math.min(100, s.abil.魅力 + 1); }
        msg = '武道大會勝出！貫高 +200、名望 +6、武力 +2、魅力 +1。';
      } else if (won) {
        s.gold += 150; s.stats.名望 = Math.min(100, s.stats.名望 + 4);
        if (s.abil) { s.abil.武力 = Math.min(100, s.abil.武力 + 2); s.abil.統御 = Math.min(100, s.abil.統御 + 2); }
        msg = '討伐成功！貫高 +150、名望 +4、武力 +2、統御 +2。';
      } else if (flee) { msg = '逃離戰場，平手：無損失、無獎勵。'; } else { var l = Math.min(s.gold, 50); s.gold -= l; msg = '戰敗，損失 ' + l + ' 貫。'; }
      return { ok: true, message: msg };
    }, 1);
    Arena.msg = msg; B = null; render();
  }

  Arena.castles = {
    fox_castle: { name: '狐火城', need: null, boss: '狐火城主', vkey: 'yokai_fox_boss', bimg: '../assets/art/boss_fox.jpg', gimg: '../assets/art/unit_fox.jpg', hp: 130, atk: 20, ghp: 85, gatk: 16, gold: 300, fame: 6, drop: 'R' },
    oni_fort: { name: '鬼哭砦', need: 'fox_castle', boss: '鬼哭砦主', vkey: 'yokai_oni_boss', bimg: '../assets/art/boss_oni.jpg', gimg: '../assets/art/unit_oni.jpg', hp: 170, atk: 25, ghp: 100, gatk: 20, gold: 500, fame: 8, drop: 'SR' },
    eclipse_keep: { name: '蝕月天守', need: 'oni_fort', boss: '蝕月大妖', bimg: '../assets/art2/p/boss_eclipse.webp', gimg: '../assets/art/unit_wraith.jpg', hp: 230, atk: 31, ghp: 120, gatk: 24, gold: 900, fame: 12, drop: 'UR' }
  };
  window.V7Grid2 = {
    get busy() { return !!B; },
    draw: draw, startDuel: startDuel, brawl: brawl, hunt: hunt, tourney: tourney,
    _dbg: { load: loadData, build: build, toDuel: toDuel, charUnit: charUnit, get DATA() { return DATA; } }
  };
})();
