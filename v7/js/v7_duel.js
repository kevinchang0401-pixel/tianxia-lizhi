/* v7.43 個人戰（規則依原作說明書整理，程式、招名、文字皆自製；對照清單見 docs/taiko5_check.md）
 * 一回合：① 選指令 → ② 秘技依武力高低先發 → ③ 依移動力輪流移動（踏進對方攻擊範圍就會挨打）→ ④ 尚未出手的人攻擊範圍內的敵人 → ⑤ 回氣
 * 用法：V7Duel.fight({ units:[u…], title, scene:'field'|'dojo'|'castle', flee:bool, auto:bool }) → Promise<'win'|'lose'|'flee'>
 *   u = { id,name,side:'a'|'e',cls,img,str 武力,lv 0~5,hp,maxhp,atk,def,pH,pY,kind,boss,tac,med,calc,nego,nin（皆 Lv 0~5）}；第一個 a 由玩家操作
 */
(function () {
  'use strict';
  var WW = 1000, HH = 560, TOP = 150, D2R = Math.PI / 180;
  /* 近身遠近、扇形半角、傷害係數、射擊後不能行動的回合數 */
  var C = {
    blade: { n: '刀劍', a: 0, b: 100, arc: 50, k: 1, cd: 0, art: '劍術' }, spear: { n: '長槍', a: 58, b: 155, arc: 32, k: 1.2, cd: 0, art: '槍術' },
    bow: { n: '弓', a: 110, b: 340, arc: 14, k: 1.15, cd: 1, art: '弓術' }, gun: { n: '火繩銃', a: 120, b: 400, arc: 9, k: 1.55, cd: 2, art: '砲術' },
    chain: { n: '鎖鎌', a: 0, b: 140, arc: 36, k: 0.98, cd: 0, art: '忍術' }, kunai: { n: '苦無', a: 0, b: 240, arc: 18, k: 0.78, cd: 0, art: '忍術' },
    talis: { n: '符術', a: 0, b: 210, arc: 24, k: 0.8, cd: 0, art: '禮法' }, claw: { n: '爪牙', a: 0, b: 100, arc: 60, k: 1, cd: 0, art: '劍術' }
  };
  /* 秘技卡：[id, 名稱, 武器類（any＝不限）, 需要 Lv, 氣力, 型, 參數, 說明]。any 類以 st 指定看哪項技能 */
  var K = [
    ['b1', '踏斬', 'blade', 1, 2, 'hit', { k: 1.5 }, '踏步重斬一人'], ['b2', '連刃', 'blade', 2, 3, 'hit', { k: 1.85 }, '連續兩刀，勝過踏斬'], ['b3', '拔刀閃', 'blade', 2, 4, 'hit', { k: 2.1, r: 60 }, '收刀蓄勢，瞬間拔斬'],
    ['b4', '劈頂', 'blade', 3, 4, 'hit', { k: 2.25 }, '由上而下的重斬'], ['b5', '淬毒刃', 'blade', 1, 2, 'hit', { k: 1.1, poison: 4 }, '傷口中毒，體力逐回合減少'], ['b6', '三方斬', 'blade', 3, 6, 'dirs', { k: 1.8, n: 3, w: 40, r: 60 }, '前方三個方向的敵人'],
    ['b7', '輪斬', 'blade', 3, 6, 'ring', { k: 1.7, r: 150 }, '身旁一圈的所有敵人'], ['b8', '飛影', 'blade', 4, 5, 'dirs', { k: 1.5, n: 3, w: 40, r: 170 }, '三道斬擊，可及遠處'], ['b9', '朧刃', 'blade', 3, 4, 'hit', { k: 1.4, stun: 1 }, '命中者暫時不能行動'],
    ['b10', '斷魂', 'blade', 4, 6, 'hit', { k: 2.1, stun: 2 }, '重創並使其不能行動'], ['b11', '必中之太刀', 'blade', 4, 6, 'hit', { k: 2.3, sure: 1 }, '無法抵銷、無法閃避'], ['b12', '直破', 'blade', 3, 5, 'line', { k: 1.6, r: 330 }, '直線上的所有敵人'],
    ['b13', '鳳翔', 'blade', 5, 8, 'line', { k: 2.5, r: 480 }, '直線上的所有敵人，威力極大'], ['b14', '千刃亂舞', 'blade', 5, 8, 'all', { k: 1.8 }, '場上所有敵人'], ['b15', '反手一寸', 'blade', 1, 1, 'counter', { k: 0.8 }, '本回合被打就反擊'],
    ['b16', '回燕', 'blade', 3, 3, 'counter', { k: 1.4 }, '本回合被打就強力反擊'], ['b17', '無念', 'blade', 5, 5, 'counter', { k: 2.1 }, '最強的反擊架勢'], ['b18', '空手奪刃', 'blade', 2, 2, 'null', { v: 'blade' }, '抵銷刀劍的攻擊'],
    ['b19', '剛刃氣', 'blade', 3, 3, 'buff', { atk: 1.4 }, '刀劍攻擊力大幅上升'], ['b20', '雲構', 'blade', 4, 3, 'buff', { def: 0.6 }, '防禦力大幅上升'],
    ['s1', '撥槍', 'spear', 1, 2, 'null', { v: 'spear' }, '抵銷長槍的攻擊'], ['s2', '穿刺', 'spear', 2, 4, 'hit', { k: 2.1 }, '全力一突'], ['s3', '石突返', 'spear', 2, 3, 'counter', { k: 1.4 }, '以槍尾反擊'], ['s4', '纏槍', 'spear', 3, 5, 'ring', { k: 1.45, r: 170 }, '掃過身旁一圈'],
    ['s5', '鎖喉', 'spear', 4, 6, 'hit', { k: 2, stun: 2 }, '命中者不能行動'], ['s6', '貫甲', 'spear', 4, 6, 'line', { k: 1.9, r: 380 }, '貫穿直線上的敵人'], ['s7', '百鳥', 'spear', 5, 8, 'ring', { k: 2.4, r: 210 }, '槍影覆蓋四周'], ['s8', '風捲', 'spear', 5, 8, 'all', { k: 1.75 }, '場上所有敵人'],
    ['w1', '強弦', 'bow', 1, 2, 'hit', { k: 1.5 }, '拉滿的一箭'], ['w2', '弦音', 'bow', 2, 4, 'buff', { atk: 1.45 }, '弓的攻擊力大幅上升'], ['w3', '四方箭', 'bow', 2, 4, 'dirs', { k: 1.3, n: 4, w: 90, r: 40 }, '四面八方齊射'], ['w4', '穿雲箭', 'bow', 3, 5, 'line', { k: 1.75, r: 620 }, '直線上的所有敵人'],
    ['w5', '蝕骨箭', 'bow', 4, 6, 'hit', { k: 1.9, poison: 5 }, '中箭後體力逐漸減少'], ['w6', '龍鳴箭', 'bow', 5, 7, 'hit', { k: 2.6, sure: 1 }, '無法抵銷、無法閃避'],
    ['g1', '瞄隙', 'gun', 1, 2, 'hit', { k: 1.15, poison: 3 }, '打中要害，持續失血'], ['g2', '點穴彈', 'gun', 2, 4, 'hit', { k: 1.4, stun: 1 }, '命中者不能行動'], ['g3', '雙管', 'gun', 3, 6, 'hit', { k: 1.85 }, '兩把銃接連射擊'], ['g4', '貫列彈', 'gun', 3, 6, 'line', { k: 1.4, r: 700 }, '直線上的所有敵人'],
    ['g5', '八方彈', 'gun', 4, 6, 'dirs', { k: 1.15, n: 8, w: 45, r: 0 }, '向八方連射'], ['g6', '破曉一發', 'gun', 5, 7, 'hit', { k: 2.4, sure: 1 }, '無法抵銷、無法閃避'],
    ['k1', '雙鏢', 'kunai', 1, 2, 'hit', { k: 1.8 }, '接連兩鏢'], ['k2', '迎鏢', 'kunai', 1, 2, 'counter', { k: 1.5 }, '被打就擲鏢還擊'], ['k3', '毒鏢', 'kunai', 2, 4, 'hit', { k: 1.7, poison: 4 }, '中鏢後體力逐漸減少'], ['k4', '碎岩鏢', 'kunai', 3, 5, 'hit', { k: 2.6, sure: 1 }, '無法抵銷、無法閃避'],
    ['k5', '定身鏢', 'kunai', 3, 6, 'hit', { k: 2, stun: 2 }, '命中者不能行動'], ['k6', '劇毒鏢', 'kunai', 4, 6, 'hit', { k: 2, poison: 8 }, '毒性持續更久'], ['k7', '亂雨', 'kunai', 4, 7, 'ring', { k: 2.1, r: 240 }, '四面八方撒出苦無'], ['k8', '十文字鏢', 'kunai', 5, 8, 'dirs', { k: 3, n: 4, w: 90, r: 60 }, '四個方向的敵人'],
    ['h1', '弦月', 'chain', 1, 2, 'hit', { k: 1.6 }, '甩鐮重擊'], ['h2', '縛鎖', 'chain', 2, 3, 'hit', { k: 1.2, stun: 1 }, '鎖住一人，不能行動'], ['h3', '蛇牙', 'chain', 3, 4, 'hit', { k: 1.7, poison: 4 }, '帶毒的一擊'], ['h4', '收車', 'chain', 3, 5, 'hit', { k: 2.6 }, '拉回鎖鏈再斬'],
    ['h5', '斷鐵鎖', 'chain', 4, 5, 'line', { k: 1.9, r: 330 }, '直線上的所有敵人'], ['h6', '旋鎖', 'chain', 4, 7, 'ring', { k: 2.3, r: 190 }, '旋鎖掃過四周'],
    ['t1', '鎮符', 'talis', 1, 2, 'hit', { k: 1.7, yk: 1.3 }, '對妖魔特別有效'], ['t2', '淨化', 'talis', 2, 3, 'heal', { v: 0.2 }, '回復自己或身旁同伴的體力'], ['t3', '雷符', 'talis', 2, 5, 'hit', { k: 1.5, stun: 1 }, '麻痺一人'], ['t4', '封妖符', 'talis', 3, 4, 'silence', { n: 4, r: 260 }, '使一人不能用秘技'],
    ['t5', '火輪符', 'talis', 3, 6, 'ring', { k: 1.8, r: 190 }, '四周燃起火輪'], ['t6', '百鬼調伏', 'talis', 5, 8, 'all', { k: 2, yk: 1.4 }, '場上所有敵人，剋妖魔'],
    ['w7', '釘影箭', 'bow', 3, 4, 'hit', { k: 1.5, stun: 1 }, '釘住衣角，命中者不能行動'], ['w8', '漫天箭雨', 'bow', 5, 8, 'all', { k: 1.6 }, '場上所有敵人'],
    ['g7', '硝煙障', 'gun', 2, 3, 'silence', { n: 3, r: 320 }, '濃煙嗆喉，使一人不能用秘技'], ['g8', '輪番三射', 'gun', 5, 8, 'dirs', { k: 1.9, n: 3, w: 20, r: 80 }, '前方三個方向的敵人'],
    ['h7', '奪息鎖', 'chain', 2, 3, 'drain', { n: 4, r: 220 }, '勒住一人，削去氣力'], ['h8', '天羅鎖', 'chain', 5, 8, 'all', { k: 1.5, stun: 1 }, '場上所有敵人，命中者不能行動'],
    ['t7', '護身咒', 'talis', 3, 4, 'buff', { def: 0.65 }, '防禦力大幅上升'], ['t8', '破魔光', 'talis', 4, 6, 'line', { k: 1.8, yk: 1.4, r: 420 }, '直線上的所有敵人，剋妖魔'], ['k9', '袖裡三鏢', 'kunai', 2, 3, 'dirs', { k: 1.4, n: 3, w: 25, r: 40 }, '前方三個方向的敵人'],
    ['c1', '裂爪', 'claw', 1, 2, 'hit', { k: 1.5, poison: 2 }, '撕裂傷口'], ['c2', '狐火', 'claw', 2, 4, 'dirs', { k: 1.4, n: 3, w: 35, r: 190 }, '三道妖火'], ['c3', '妖氣衝', 'claw', 3, 6, 'ring', { k: 1.7, r: 180 }, '妖氣向外迸發'], ['c4', '魔震', 'claw', 4, 8, 'all', { k: 1.5 }, '震動整個戰場'],
    ['n1', '蓄力', 'any', 1, 2, 'buff', { atk: 1.2 }, '攻擊力小幅上升', 'lv'], ['n2', '鐵身', 'any', 1, 2, 'buff', { def: 0.82 }, '防禦力小幅上升', 'lv'], ['n3', '捨身', 'any', 2, 1, 'rasetsu', {}, '損失 20 體力，氣力回滿', 'lv'], ['n4', '超越', 'any', 5, 5, 'buff', { atk: 1.25, def: 0.8, acc: 0.12, mv: 1.2 }, '全部能力上升', 'lv'],
    ['n5', '明鏡', 'any', 2, 4, 'buff', { acc: 0.2 }, '更容易命中與閃避', 'tac'], ['n6', '喝止', 'any', 1, 2, 'stun', { n: 1, r: 230 }, '使一人暫時不能行動', 'tac'], ['n7', '震喝', 'any', 2, 2, 'dispel', {}, '消除所有敵人的強化', 'tac'], ['n8', '驚掌', 'any', 3, 4, 'drain', { n: 4, r: 200 }, '削去一人的氣力', 'tac'],
    ['n9', '忘我', 'any', 3, 2, 'immune', {}, '不受定身、中毒、封技影響', 'tac'], ['n10', '破幻', 'any', 2, 3, 'reveal', {}, '消除敵方所有分身', 'tac'],
    ['n11', '激罵', 'any', 1, 2, 'silence', { n: 3, r: 320 }, '使一人不能用秘技或逃亡', 'nego'], ['n12', '許利', 'any', 3, 2, 'convert', { r: 200 }, '說動一名雜兵倒戈', 'nego'],
    ['n13', '擲錢', 'any', 1, 2, 'lure', { r: 330 }, '以錢引一人走到指定處（花 10 貫）', 'calc'], ['n14', '大撒錢', 'any', 3, 4, 'lure', { all: 1 }, '引所有雜兵走到指定處（花 50 貫）', 'calc'],
    ['n15', '傷藥', 'any', 1, 2, 'heal', { v: 30, flat: 1 }, '回復自己或身旁同伴 30', 'med'], ['n16', '止血', 'any', 3, 4, 'heal', { v: 60, flat: 1 }, '回復自己或身旁同伴 60', 'med'], ['n17', '乾糧', 'any', 2, 3, 'regen', { n: 5 }, '五回合內逐漸回復', 'med'],
    ['n18', '疾走', 'any', 1, 3, 'buff', { mv: 1.4 }, '一次能走得更遠', 'nin'], ['n19', '掀疊', 'any', 2, 3, 'null', { v: '*' }, '抵銷任何一次攻擊', 'nin'], ['n20', '脫殼', 'any', 2, 3, 'null', { v: '*', hop: 1 }, '抵銷攻擊並移到別處', 'nin'], ['n21', '煙遁', 'any', 2, 4, 'escape', {}, '趁煙霧脫身，戰鬥結束', 'nin'],
    ['n22', '縛影', 'any', 3, 4, 'stun', { n: 4, r: 280, soft: 1 }, '長時間不能行動，挨打就解開', 'nin'], ['n23', '影分', 'any', 3, 6, 'clone', { n: 2 }, '出現兩個分身', 'nin'], ['n24', '霧隱', 'any', 4, 6, 'blink', {}, '瞬間移到指定處', 'nin'], ['n25', '三影', 'any', 5, 8, 'clone', { n: 3 }, '出現三個分身', 'nin']
  ].map(function (a) { return { id: a[0], n: a[1], cls: a[2], lv: a[3], q: a[4], t: a[5], p: a[6], d: a[7], st: a[8] || 'lv' }; });

  var B = null, ov = null, cv = null, cx = null, raf = 0, imgs = {};
  var ANIM = 'caocao demonlord dianwei diaochan ganning guanyu guojia huangzhong jiangwei liubei lubu luxun machao nobunaga simayi sunquan tomoshibi_f weiyan xiahoudun xuchu yukimura zhangfei zhangliao zhaoyun zhouyu zhuge'.split(' ');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(q) { return ov && ov.querySelector(q); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function D(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function ang(a, b) { return Math.atan2(b.y - a.y, b.x - a.x); }
  function dA(a, b) { var d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; }
  function wait(ms) { if (B.o.auto) return Promise.resolve(); return new Promise(function (r) { setTimeout(r, B.fast ? ms * 0.3 : ms); }); }
  function im(src) { if (!src) return null; if (!imgs[src]) { imgs[src] = new Image(); imgs[src].onerror = function () { imgs[src].bad = 1; }; imgs[src].src = src; } var i = imgs[src]; return i.complete && !i.bad && i.naturalWidth ? i : null; }
  function qmax(u) { return [2, 2, 4, 6, 8, 8][cl(u.lv, 0, 5)]; }
  function mvR(u) { return (u.str + 80) * (u.mvB || 1); }
  function foes(u) { return B.U.filter(function (v) { return v.hp > 0 && v.side !== u.side; }); }
  function pals(u) { return B.U.filter(function (v) { return v.hp > 0 && v.side === u.side; }); }
  function inArc(u, v, x, y, f) { var c = C[u.cls], p = { x: x == null ? u.x : x, y: y == null ? u.y : y }, d = D(p, v); return d >= c.a && d <= c.b + 14 && (d < 30 || dA(f == null ? u.f : f, ang(p, v)) <= c.arc * D2R); }
  function cardsOf(u) { return K.filter(function (k) { return (k.cls === u.cls || k.cls === 'any' && u.kind !== 'yokai') && (u[k.st] || 0) >= k.lv && (!u.known || u.known[k.id]) && !(k.t === 'escape' && !B.o.flee); }); }

  /* ---------- 傷害 ---------- */
  function power(u, v, k) {
    var m = (u.atk * 0.42 + 4) * C[u.cls].k * k * (1 + (u.lv - v.lv) * 0.05) * (1 + ((v.kind === 'yokai' ? u.pY : u.pH) || 0) / 100) * (u.atkB || 1) * (v.defB || 1) * (u.clone ? 0.4 : 1);
    if (v.cmd === 'guard') m *= 0.5;
    return Math.max(1, m - (v.def || 0) * 0.35);
  }
  function hitP(u, v) { return cl(0.88 + (u.lv - v.lv) * 0.05 + (u.accB || 0) - (v.accB || 0), 0.5, 0.98); }
  async function strike(u, v, k, o) {
    o = o || {}; if (v.hp <= 0 || u.hp <= 0) return;
    var st = v.stance;
    if (!o.sure && st && st.t === 'null' && (st.v === '*' || st.v === u.cls)) { pop(v, '無效', '#bfe3ff'); v.qi = Math.min(qmax(v), v.qi + 1); if (st.v === '*') v.stance = null; if (st.hop) { smoke(v.x, v.y); place(v, v.x + (Math.random() - 0.5) * 400, v.y + (Math.random() - 0.5) * 260); } await wait(220); return; }
    var stuck = v.stun > 0 || v.lock > 0;
    if (!o.skill && !stuck && Math.random() > hitP(u, v)) { pop(v, '閃開', '#fff'); v.qi = Math.min(qmax(v), v.qi + 1); await wait(180); return; }
    var m = 1; if (!o.skill) { var r = Math.random(), e = 0.08 + Math.max(0, u.lv - v.lv) * 0.05; m = r < e * 0.4 ? 2 : r < e * 1.6 ? 1.33 : 1; }
    var d = Math.round(power(u, v, k * m) * (0.92 + Math.random() * 0.16));
    v.hp = Math.max(0, v.hp - d); v.hitT = now(); v.qi = Math.min(qmax(v), v.qi + 1);
    pop(v, '-' + d, m === 2 ? '#ff9c3a' : m > 1 ? '#ffd23a' : '#fff', m > 1 ? 30 : 24); if (v.soft) { v.soft = 0; v.stun = 0; }
    log(u.name + (o.n ? '「' + o.n + '」' : '') + '擊中 ' + v.name + '，' + d + (m === 2 ? '（要害）' : ''));
    if (v.clone && v.hp > 0) v.hp = 0;
    if (v.hp > 0 && !v.immune) {
      if (o.poison) { v.poison = Math.max(v.poison || 0, o.poison); pop(v, '中毒', '#c58bff'); }
      if (o.stun && !(v.boss && Math.random() < 0.5)) { v.stun = Math.max(v.stun || 0, o.stun + 1); v.soft = 0; pop(v, '不能行動', '#ffe27a'); }
    }
    if (v.hp <= 0) { v.dieT = now(); log(v.clone ? '分身散去。' : v.name + '倒下了。'); }
    await wait(o.quick ? 90 : 260);
    if (v.hp > 0 && u.hp > 0 && st && st.t === 'counter' && !stuck && !o.counter && D(u, v) <= C[v.cls].b + 40) { v.f = ang(v, u); v.atkT = now(); pop(v, '反擊', '#9fe8ff'); await wait(160); await strike(v, u, st.k, { counter: 1, skill: 1, n: '反擊' }); }
  }
  async function normal(u) {
    if (u.hp <= 0 || u.used || u.stun > 0 || u.lock > 0 || u.cmd === 'guard') return;
    var t = foes(u).filter(function (v) { return inArc(u, v); }); if (!t.length) return;
    t.sort(function (a, b) { return a.hp / power(u, a, 1) - b.hp / power(u, b, 1); }); var v = t.indexOf(u.prefer) >= 0 ? u.prefer : t[0];
    u.used = 1; u.atkT = now(); if (C[u.cls].b > 170) shot(u, v); await wait(200); await strike(u, v, 1); if (C[u.cls].cd) u.lock = C[u.cls].cd + 1;
  }

  /* ---------- 秘技 ---------- */
  function hitR(u, k) { return C[u.cls].b + (k.p.r || 0); }
  function targets(u, k, dir) {
    var p = k.p, R0 = k.t === 'hit' ? hitR(u, k) : p.r || 999;
    if (k.t === 'ring') return foes(u).filter(function (v) { return D(u, v) <= p.r; });
    if (k.t === 'all') return foes(u);
    if (k.t === 'line') return foes(u).filter(function (v) { var d = D(u, v), a = dA(dir, ang(u, v)); return d <= p.r && a < 1.5 && Math.sin(a) * d <= 34; });
    if (k.t === 'dirs') return foes(u).filter(function (v) { var d = D(u, v); if (d > C[u.cls].b + p.r) return false; for (var i = 0; i < p.n; i++) { var a = dir + (i - (p.n % 2 ? (p.n - 1) / 2 : 0)) * p.w * D2R; if (dA(a, ang(u, v)) < 13 * D2R || Math.sin(Math.min(1.5, dA(a, ang(u, v)))) * d < 26 && dA(a, ang(u, v)) < 1.5) return true; } return false; });
    return foes(u).filter(function (v) { return D(u, v) <= R0; });
  }
  var ONE = { hit: 1, stun: 1, silence: 1, drain: 1, convert: 1 }, DIR = { line: 1, dirs: 1 }, PT = { blink: 1, lure: 1 };
  function bestDir(u, k) { var b = null; foes(u).forEach(function (v) { var a = ang(u, v), n = targets(u, k, a).length; if (n && (!b || n > b.n)) b = { a: a, n: n }; }); return b; }
  function okCard(u, k) {
    if (u.qi < k.q || u.silence > 0) return false;
    if (k.t === 'convert') return targets(u, k).some(function (v) { return !v.boss && !v.famous; });
    if (k.t === 'lure') return targets(u, k).some(function (v) { return !v.boss && !v.famous; });
    if (ONE[k.t]) return targets(u, k).length > 0; if (DIR[k.t]) return !!bestDir(u, k);
    if (k.t === 'ring') return targets(u, k).length > 0; if (k.t === 'reveal') return foes(u).some(function (v) { return v.clone; });
    return true;
  }
  async function cast(u, k, a) {
    a = a || {}; if (u.hp <= 0 || u.stun > 0 || u.qi < k.q || u.silence > 0) return;
    var p = k.p, t = a.t && a.t.hp > 0 ? a.t : null, dir = a.dir != null ? a.dir : u.f, pw = cl(k.lv, 1, 5);
    if (ONE[k.t] && !(t && targets(u, k).indexOf(t) >= 0)) { t = targets(u, k)[0]; if (!t) { log(u.name + '的「' + k.n + '」沒有對象。'); return; } }
    u.qi -= k.q; u.used = 1; u.atkT = now(); if (t) u.f = ang(u, t); else if (DIR[k.t]) u.f = dir; B.banner = { n: k.n, u: u, t: now() }; cam(t ? (u.x + t.x) / 2 : u.x); await wait(520);
    var op = { skill: 1, sure: p.sure, stun: p.stun, poison: p.poison, n: k.n }, km = function (v) { return p.k * (p.yk && v.kind === 'yokai' ? p.yk : 1); };
    if (k.t === 'hit') { fx('slash', t.x, t.y, pw); if (C[u.cls].b > 170) shot(u, t); await strike(u, t, km(t), op); if (C[u.cls].cd) u.lock = C[u.cls].cd + 1; }
    else if (k.t === 'ring' || k.t === 'all' || DIR[k.t]) {
      var L = targets(u, k, dir); fx(k.t, u.x, u.y, pw, { dir: dir, r: k.t === 'dirs' ? C[u.cls].b + p.r : p.r, n: p.n, w: p.w }); await wait(260); op.quick = 1;
      for (var i = 0; i < L.length; i++) await strike(u, L[i], km(L[i]), op); if (C[u.cls].cd) u.lock = C[u.cls].cd + 1; await wait(200);
    } else if (k.t === 'counter') u.stance = { t: 'counter', k: p.k }; else if (k.t === 'null') u.stance = { t: 'null', v: p.v, hop: p.hop };
    else if (k.t === 'buff') { if (p.atk) u.atkB = Math.max(u.atkB || 1, p.atk); if (p.def) u.defB = Math.min(u.defB || 1, p.def); if (p.acc) u.accB = Math.max(u.accB || 0, p.acc); if (p.mv) u.mvB = Math.max(u.mvB || 1, p.mv); fx('aura', u.x, u.y, pw); pop(u, '強化', '#ffe27a'); }
    else if (k.t === 'heal') { var w = pals(u).filter(function (v) { return D(u, v) < 130 && !v.clone; }).sort(function (x, y) { return x.hp / x.maxhp - y.hp / y.maxhp; })[0] || u, h = Math.min(w.maxhp - w.hp, Math.round(p.flat ? p.v : w.maxhp * p.v)); w.hp += h; fx('aura', w.x, w.y, 1, { c: '120,240,150' }); pop(w, '+' + h, '#8dffa6'); }
    else if (k.t === 'regen') { u.regen = p.n; pop(u, '回復', '#8dffa6'); }
    else if (k.t === 'rasetsu') { var c0 = Math.min(20, u.hp - 1); u.hp -= c0; u.qi = qmax(u); pop(u, '氣力全滿', '#ffb0a0'); }
    else if (k.t === 'immune') { u.immune = 1; u.poison = 0; u.silence = 0; pop(u, '忘我', '#ffe27a'); }
    else if (k.t === 'stun') { if (t.immune || t.boss && Math.random() < 0.6) pop(t, '沒有效果', '#ccc'); else { t.stun = p.n + 1; t.soft = p.soft || 0; pop(t, '不能行動', '#ffe27a'); } }
    else if (k.t === 'silence') { if (t.immune) pop(t, '沒有效果', '#ccc'); else { t.silence = p.n; pop(t, '封技', '#c58bff'); } }
    else if (k.t === 'drain') { t.qi = Math.max(0, t.qi - p.n); pop(t, '氣力 -' + p.n, '#c58bff'); }
    else if (k.t === 'dispel') foes(u).forEach(function (v) { if (v.atkB || v.defB || v.accB || v.mvB) pop(v, '強化消失', '#ccc'); v.atkB = v.defB = v.accB = v.mvB = 0; });
    else if (k.t === 'reveal') foes(u).forEach(function (v) { if (v.clone) { v.hp = 0; v.dieT = now(); } });
    else if (k.t === 'convert') { var ok = !t.boss && !t.famous && Math.random() < 0.4 + (u.nego || 0) * 0.08; if (ok) { t.side = u.side; t.cmd = null; pop(t, '倒戈', '#9fe8ff'); log(t.name + '收下好處，倒戈了。'); } else pop(t, '不為所動', '#ccc'); }
    else if (k.t === 'lure') { var LL = targets(u, k).filter(function (v) { return !v.boss && !v.famous; }); if (!p.all) LL = LL.slice(0, 1); if (B.o.pay && u.hero) B.o.pay(p.all ? 50 : 10); LL.forEach(function (v) { v.lure = { x: a.x + (Math.random() - 0.5) * 50, y: a.y + (Math.random() - 0.5) * 40 }; pop(v, '錢！', '#ffd23a'); }); }
    else if (k.t === 'clone') { smoke(u.x, u.y); for (var j = 0; j < p.n; j++) { var q = Object.assign({}, u, { id: u.id + '_c' + j + B.round, hero: 0, clone: 1, hp: 1, qi: 0, stance: null, cmd: null, dieT: 0 }); place(q, u.x + (j ? j % 2 ? 70 : -70 : 40), u.y + (j - 1) * 60 + 20); B.U.push(q); } }
    else if (k.t === 'blink') { smoke(u.x, u.y); place(u, a.x, a.y); smoke(u.x, u.y); }
    else if (k.t === 'escape') { smoke(u.x, u.y); if (Math.random() < 0.75 || !u.hero) { if (u.hero) B.over = 'flee'; else { u.hp = 0; u.gone = 1; } } else pop(u, '沒能脫身', '#ccc'); }
    log(u.name + '使出「' + k.n + '」。'); await wait(260);
  }

  /* ---------- 敵我自動判斷 ---------- */
  function pickCard(u) {
    if (u.clone || u.silence > 0) return null;
    var best = null, can = foes(u).filter(function (v) { return !(v.stun > 0) && !(v.lock > 0) && D(u, v) < C[v.cls].b + mvR(v) * 0.7; }), near = can.length, melee = can.filter(function (v) { return C[v.cls].b <= C[u.cls].b + 45; }).length, hr = u.hp / u.maxhp;
    cardsOf(u).forEach(function (k) {
      if (!okCard(u, k)) return; var p = k.p, s = 0, a = {}, val = function (v) { var d = power(u, v, p.k * (p.yk && v.kind === 'yokai' ? p.yk : 1)); return (d >= v.hp ? 34 : Math.min(d, v.hp)) * (v.clone ? 0.2 : 1) + (p.stun ? 9 : 0) + (p.poison ? 6 : 0); };
      if (k.t === 'hit') { targets(u, k).forEach(function (v) { var x = val(v); if (x > s) { s = x; a.t = v; } }); } else if (k.t === 'ring' || k.t === 'all') targets(u, k).forEach(function (v) { s += val(v); });
      else if (DIR[k.t]) { var b = bestDir(u, k); a.dir = b.a; targets(u, k, b.a).forEach(function (v) { s += val(v); }); }
      else if (k.t === 'counter') s = melee ? 6 + 10 * p.k * Math.min(2, melee) * 0.8 : 0; else if (k.t === 'null') s = near && (p.v === '*' || can.some(function (v) { return v.cls === p.v; })) ? 16 : 0;
      else if (k.t === 'buff') s = (p.atk && !(u.atkB > 1) || p.def && !(u.defB && u.defB < 1) ? 20 : 0) * (hr > 0.5 ? 1 : 0.4); else if (k.t === 'heal') { var w = pals(u).filter(function (v) { return D(u, v) < 130 && !v.clone; }).map(function (v) { return v.maxhp - v.hp; }).sort(function (x, y) { return y - x; })[0]; s = Math.min(w, p.flat ? p.v : u.maxhp * p.v) * 0.9; }
      else if (k.t === 'regen') s = hr < 0.7 && !u.regen ? 18 : 0; else if (k.t === 'rasetsu') s = hr > 0.7 && u.qi <= 1 && qmax(u) >= 6 ? 20 : 0; else if (k.t === 'stun') { a.t = targets(u, k)[0]; s = a.t.stun > 0 ? 0 : 9 * p.n; } else if (k.t === 'silence' || k.t === 'drain') { a.t = targets(u, k).sort(function (x, y) { return y.qi - x.qi; })[0]; s = a.t.qi >= 4 && !(a.t.silence > 0) ? 14 : 0; } else if (k.t === 'clone') s = B.U.some(function (v) { return v.clone && v.hp > 0 && v.side === u.side; }) ? 0 : 24; else if (k.t === 'reveal') s = 18;
      s -= k.q * 3.2; if (s > 0 && (!best || s > best.s)) best = { k: k, a: a, s: s };
    });
    var base = 0; foes(u).forEach(function (v) { if (D(u, v) < mvR(u) + C[u.cls].b) base = Math.max(base, power(u, v, 1) * 0.85); });
    return best && best.s > base * (0.7 + Math.random() * 0.5) ? best : null;
  }
  function planMove(u) {
    var F = foes(u); if (!F.length) return null; var c = C[u.cls], best = null, R = mvR(u), pts = [{ x: u.x, y: u.y }], i, j;
    for (j = 1; j <= 3; j++) for (i = 0; i < 16; i++) pts.push(clampP(u.x + Math.cos(i * Math.PI / 8) * R * j / 3, u.y + Math.sin(i * Math.PI / 8) * R * j / 3));
    var want = (c.a + c.b) / 2 + (c.b > 170 ? c.b * 0.2 : 0);
    pts.forEach(function (p) {
      if (blocked(u, p)) return; var s = 0, hit = 0;
      F.forEach(function (v) { var d = D(p, v); if (d >= c.a + 6 && d <= c.b) { var w = power(u, v, 1), z = w * (w >= v.hp ? 1.8 : 1) * (v.clone ? 0.3 : 1) * (v.vip ? 1.35 : 1) + (1 - v.hp / v.maxhp) * 6; if (z > hit) hit = z; }
        if (!v.used && !(v.stun > 0) && !(v.lock > 0) && inArc(v, p)) s -= power(v, u, 1) * (C[v.cls].b > 170 ? 0.15 : 0.6); if (c.b > 170 && d < 105) s -= 7; });
      var nd = Math.min.apply(null, F.map(function (v) { return Math.abs(D(p, v) - want); })); s += hit * 1.3 - nd * 0.07 - D(p, u) * 0.004 + Math.random() * 3; if (!best || s > best.s) best = { x: p.x, y: p.y, s: s };
    });
    best = best || { x: u.x, y: u.y }; var t = F.slice().sort(function (a, b) { var f = function (v) { var d = D(best, v); return (d >= c.a && d <= c.b ? 0 : 1000) + d + v.hp * 0.3; }; return f(a) - f(b); })[0]; best.f = ang(best, t); return best;
  }
  function clampP(x, y) { return { x: cl(x, 34, WW - 34), y: cl(y, TOP + 26, HH - 22) }; }
  function blocked(u, p) { return B.U.some(function (v) { return v !== u && v.hp > 0 && D(v, p) < 40; }); }
  function place(u, x, y) { for (var i = 0; i < 40; i++) { var p = clampP(x + (i ? (Math.random() - 0.5) * i * 9 : 0), y + (i ? (Math.random() - 0.5) * i * 9 : 0)); if (!blocked(u, p)) { u.x = p.x; u.y = p.y; return; } } var q = clampP(x, y); u.x = q.x; u.y = q.y; }
  async function walk(u, m) {
    var x0 = u.x, y0 = u.y, d = Math.hypot(m.x - x0, m.y - y0), R = mvR(u); if (d > R) { m.x = x0 + (m.x - x0) * R / d; m.y = y0 + (m.y - y0) * R / d; d = R; }
    if (d > 6) { if (B.o.auto) place(u, m.x, m.y); else { cam((x0 + m.x) / 2); u.f = Math.atan2(m.y - y0, m.x - x0); u.walk = 1; var T = (180 + d * 2) * (B.fast ? 0.35 : 1), t0 = now(); while (now() - t0 < T) { var r = (now() - t0) / T; u.x = x0 + (m.x - x0) * r; u.y = y0 + (m.y - y0) * r; await new Promise(function (z) { setTimeout(z, 16); }); } u.walk = 0; place(u, m.x, m.y); } }
    u.f = m.f != null ? m.f : u.f;
  }

  /* ---------- 回合 ---------- */
  function over() {
    if (B.over) return true; var h = B.hero;
    if (h.hp <= 0) B.over = 'lose'; else if (B.U.some(function (u) { return u.vip && u.hp <= 0; })) { B.over = 'lose'; log('要保護的人倒下了……'); } else if (!B.U.some(function (u) { return u.side === 'e' && u.hp > 0 && !u.clone; })) B.over = 'win'; return !!B.over;
  }
  async function round() {
    B.round++; B.U = B.U.filter(function (u) { return u.hp > 0 || !u.clone; });
    B.U.forEach(function (u) { u.used = 0; u.stance = null; u.cmd = null; u.plan = null; u.prefer = null; u.jit = Math.random() * 12; });
    var h = B.hero, stuck = function (u) { return u.stun > 0 || u.lock > 0; };
    if (h.hp > 0 && !stuck(h) && !B.auto && !B.o.auto) await ask(); else if (h.hp > 0 && !B.auto && !B.o.auto) { bar('<b>' + (h.lock > 0 ? C[h.cls].n + '裝填中，這回合不能行動' : '不能行動') + '</b>'); await wait(500); }
    if (over()) return;
    B.phase = 'run'; if (!B.auto) bar('<span>行動中…</span>');
    B.U.forEach(function (u) { if (u.hp <= 0 || stuck(u) || (u === h && u.cmd)) return; var c = pickCard(u); if (c) { u.cmd = 'skill'; u.plan = c; } else if (!u.clone && u.hp / u.maxhp < 0.3 && u.qi < qmax(u) && Math.random() < 0.35) u.cmd = 'guard'; else u.cmd = 'move'; });
    if (h.cmd === 'flee') { var nf = foes(h).filter(function (v) { return !stuck(v); }), nd = Math.min.apply(null, nf.map(function (v) { return D(h, v); }).concat([700])), pr = cl(0.15 + h.str / 250 + nd / 900 - (h.silence > 0 ? 1 : 0), 0, 0.95); if (Math.random() < pr) { log(h.name + '抽身離開。'); B.over = 'flee'; return; } pop(h, '逃不掉', '#ccc'); await wait(400); }
    var S = B.U.filter(function (u) { return u.cmd === 'skill' && u.hp > 0; }).sort(function (a, b) { return b.str + b.jit - a.str - a.jit; }), i;
    for (i = 0; i < S.length; i++) { await cast(S[i], S[i].plan.k, S[i].plan.a); if (over()) return; }
    var M = B.U.filter(function (u) { return u.hp > 0 && (u.cmd === 'move' || u.lure) && !stuck(u); }).sort(function (a, b) { return mvR(b) + b.jit - mvR(a) - a.jit; });
    for (i = 0; i < M.length; i++) {
      var u = M[i]; if (u.hp <= 0 || u.stun > 0) continue; var m = u.lure ? { x: u.lure.x, y: u.lure.y } : u.plan && u.plan.x != null ? u.plan : planMove(u); u.lure = null; if (!m) continue; await walk(u, m);
      var W = foes(u).filter(function (v) { return !v.used && inArc(v, u); }); for (var j = 0; j < W.length; j++) { W[j].prefer = u; await normal(W[j]); if (over()) return; }
      await normal(u); if (over()) return;
    }
    var E = B.U.slice().sort(function (a, b) { return b.str + b.jit - a.str - a.jit; }); for (i = 0; i < E.length; i++) { await normal(E[i]); if (over()) return; }
    B.U.forEach(function (u) {
      if (u.hp <= 0) return; if (!u.clone) u.qi = Math.min(qmax(u), u.qi + 1 + (u.cmd === 'guard' ? 1 : 0));
      if (u.poison > 0) { var d = Math.max(2, Math.round(u.maxhp * 0.05)); u.hp = Math.max(0, u.hp - d); u.poison--; pop(u, '-' + d, '#c58bff'); if (u.hp <= 0) u.dieT = now(); } if (u.regen > 0) { var g = Math.round(u.maxhp * 0.07); u.hp = Math.min(u.maxhp, u.hp + g); u.regen--; pop(u, '+' + g, '#8dffa6'); }
      if (u.stun > 0 && !--u.stun) u.soft = 0; if (u.lock > 0) u.lock--; if (u.silence > 0) u.silence--;
    });
    hud(); over(); await wait(150);
  }

  /* ---------- 玩家指令 ---------- */
  function ask() {
    return new Promise(function (res) {
      var h = B.hero; B.phase = 'cmd'; B.sel = null; hud();
      B.commit = function (cmd, plan) { h.cmd = cmd; h.plan = plan || null; B.phase = 'run'; B.commit = null; B.sel = null; res(); };
      menu();
    });
  }
  /* 手機版畫面比戰場窄：鏡頭跟著行動的人 */
  function cam(x) { var w = $('.du-cw'); if (w && w.scrollWidth > w.clientWidth + 4) w.scrollTo({ left: x * cv.clientWidth / WW - w.clientWidth / 2, behavior: 'smooth' }); }
  function bar(h) { var b = $('#du-bar'); if (b) b.innerHTML = h; }
  function menu() {
    B.phase = 'cmd'; B.sel = null; var h = B.hero, L = cardsOf(h), nf = foes(h).sort(function (a, b) { return D(h, a) - D(h, b); })[0]; cam(nf ? h.x * 0.6 + nf.x * 0.4 : h.x);
    bar('<div class="du-h"><b>點白圈內移動</b>，再點攻擊方向。</div><div class="du-b"><button data-c="stay">原地轉向</button><button data-c="guard">防禦（傷害減半、多回 1 氣）</button>' + (B.o.flee ? '<button data-c="flee">逃亡</button>' : '') + '<button data-c="auto">委任</button><button data-c="fast">' + (B.fast ? '一般速度' : '加快') + '</button></div>' +
      '<div class="du-k">' + L.slice().sort(function (a, b) { return a.q - b.q; }).map(function (k) { return '<button class="du-card' + (k.cls === 'any' ? ' any' : '') + '" data-k="' + k.id + '"' + (okCard(h, k) ? '' : ' disabled') + '><b>' + k.n + '</b><i>' + k.q + '</i><small>' + k.d + '</small></button>'; }).join('') + (L.length ? '' : '<small>還不會這種武器的秘技。到道場拜師，或到名所冥想。</small>') + '</div>');
  }
  function onBar(e) {
    var b = e.target.closest('button'); if (!b || b.disabled || !B) return; var h = B.hero, c = b.dataset.c, k = b.dataset.k;
    if (c === 'stopauto') { B.auto = false; B.fast = false; bar('<span>下回合起由你操作</span>'); return; }
    if (!B.commit) return;
    if (c === 'back') return menu(); if (c === 'guard') return B.commit('guard'); if (c === 'flee') return B.commit('flee');
    if (c === 'auto') { B.auto = B.fast = true; B.commit(null); bar('<span>委任中</span> <button data-c="stopauto">收回指揮</button>'); return; }
    if (c === 'fast') { B.fast = !B.fast; return menu(); }
    if (c === 'stay') { B.sel = { x: h.x, y: h.y }; B.phase = 'face'; return hint('點一下要面對的方向'); }
    if (k) {
      var K0 = K.filter(function (x) { return x.id === k; })[0]; if (!okCard(h, K0)) return; B.card = K0; var T0 = ONE[K0.t] ? targets(h, K0) : null;
      if (T0 && T0.length === 1) return B.commit('skill', { k: K0, a: { t: T0[0] } });
      if (T0) { B.phase = 'target'; return hint('「' + K0.n + '」：點選對象'); } if (DIR[K0.t]) { B.phase = 'dir'; B.aim = bestDir(h, K0).a; return hint('「' + K0.n + '」：點選方向'); }
      if (PT[K0.t]) { B.phase = 'point'; return hint('「' + K0.n + '」：點選地點'); } B.commit('skill', { k: K0, a: {} });
    }
  }
  function hint(t) { bar('<div class="du-h"><b>' + t + '</b></div><div class="du-b"><button data-c="back">返回</button></div>'); }
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * WW / r.width, y: (e.clientY - r.top) * HH / r.height }; }
  function onCv(e) {
    if (!B || !B.commit) return; var p = pt(e), h = B.hero, q = clampP(p.x, p.y);
    if (B.phase === 'cmd') { if (D(h, q) > mvR(h) + 4) return; if (D(h, q) > 14 && blocked(h, q)) { pop({ x: q.x, y: q.y }, '有人站著', '#ccc'); return; } B.sel = D(h, q) <= 14 ? { x: h.x, y: h.y } : q; B.phase = 'face'; var n = foes(h).sort(function (a, b) { return D(B.sel, a) - D(B.sel, b); })[0]; B.aim = n ? ang(B.sel, n) : h.f; return hint('點一下要面對的方向'); }
    if (B.phase === 'face') { var f = D(B.sel, p) < 12 ? B.aim : ang(B.sel, p); return B.commit('move', { x: B.sel.x, y: B.sel.y, f: f }); }
    if (B.phase === 'target') { var t = targets(h, B.card).filter(function (v) { return D(v, p) < 60 || Math.abs(v.x - p.x) < 40 && p.y < v.y + 20 && p.y > v.y - 110; }).sort(function (a, b) { return D(a, p) - D(b, p); })[0]; if (t) B.commit('skill', { k: B.card, a: { t: t } }); return; }
    if (B.phase === 'dir') return B.commit('skill', { k: B.card, a: { dir: ang(h, p) } });
    if (B.phase === 'point') return B.commit('skill', { k: B.card, a: { x: q.x, y: q.y } });
  }
  function onMove(e) { if (!B || !B.commit) return; var p = pt(e); B.mouse = p; if (B.phase === 'face') B.aim = ang(B.sel, p); else if (B.phase === 'dir') B.aim = ang(B.hero, p); }

  /* ---------- 畫面 ---------- */
  function now() { return performance.now(); }
  function log(s) { (B.tr = B.tr || []).push(B.round + ' ' + s); B.log.push(s); if (B.log.length > 60) B.log.shift(); var l = $('#du-log'); if (l) l.innerHTML = B.log.slice(-4).map(esc).join('<br>'); }
  function pop(u, t, c, s) { if (B.o.auto) return; B.pops.push({ x: u.x, y: u.y - 96 - (B.pops.filter(function (p) { return p.u === u && now() - p.t < 350; }).length) * 22, s: t, c: c, z: s || 19, t: now(), u: u }); hud(); }
  function fx(t, x, y, p, o) { if (!B.o.auto) B.fx.push(Object.assign({ k: t, x: x, y: y, p: p, t: now() }, o || {})); }
  function smoke(x, y) { fx('smoke', x, y, 2); }
  function shot(u, v) { fx('shot', u.x, u.y - 45, 1, { x2: v.x, y2: v.y - 45, gun: u.cls === 'gun' }); }
  function hud() {
    var b = $('#du-hud'); if (!b) return;
    b.innerHTML = ['a', 'e'].map(function (s) { return '<div class="du-side ' + s + '">' + B.U.filter(function (u) { return (u.side0 || u.side) === s && !u.clone; }).slice(0, 7).map(function (u) { var q = ''; for (var i = 0; i < qmax(u); i++) q += '<u class="' + (i < u.qi ? 'on' : '') + '"></u>'; return '<div class="du-u' + (u.hp <= 0 ? ' dead' : '') + '">' + (u.img ? '<img src="' + esc(u.img) + '" alt="">' : '') + '<div><b>' + esc(u.name) + '</b><small>' + C[u.cls].n + '</small><div class="du-hp"><i style="width:' + Math.round(u.hp / u.maxhp * 100) + '%"></i></div><div class="du-q">' + q + '<span>' + Math.ceil(u.hp) + '</span></div></div></div>'; }).join('') + '</div>'; }).join('');
  }
  function paintBg() {
    var g = document.createElement('canvas'); g.width = WW; g.height = HH; var c = g.getContext('2d'), i, sc = B.o.scene || 'field', r;
    var seed = 7; function R() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    if (sc === 'dojo') {
      c.fillStyle = '#3a2a1c'; c.fillRect(0, 0, WW, TOP); for (i = 0; i < 10; i++) { c.fillStyle = i % 5 === 2 ? '#8a6b3f' : '#efe5cb'; c.fillRect(20 + i * 98, 26, 84, TOP - 40); c.strokeStyle = '#4b3522'; c.lineWidth = 3; for (r = 1; r < 4; r++) { c.beginPath(); c.moveTo(20 + i * 98 + r * 21, 26); c.lineTo(20 + i * 98 + r * 21, TOP - 14); c.stroke(); } for (r = 1; r < 3; r++) { c.beginPath(); c.moveTo(20 + i * 98, 26 + r * 36); c.lineTo(104 + i * 98, 26 + r * 36); c.stroke(); } }
      r = c.createLinearGradient(0, TOP, 0, HH); r.addColorStop(0, '#8f6236'); r.addColorStop(1, '#bd8a52'); c.fillStyle = r; c.fillRect(0, TOP, WW, HH - TOP); c.strokeStyle = 'rgba(60,34,14,.35)'; c.lineWidth = 2; for (i = 0; i < 12; i++) { var y = TOP + 8 + i * i * 2.6 + i * 6; c.beginPath(); c.moveTo(0, y); c.lineTo(WW, y); c.stroke(); for (r = 0; r < 5; r++) { var x = R() * WW; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 14 + i * 5); c.stroke(); } }
    } else {
      var nt = sc === 'castle'; r = c.createLinearGradient(0, 0, 0, TOP); r.addColorStop(0, nt ? '#1b1833' : '#a9c4cf'); r.addColorStop(1, nt ? '#5a3550' : '#f0e3c4'); c.fillStyle = r; c.fillRect(0, 0, WW, TOP);
      if (nt) { c.fillStyle = '#f3e3c0'; c.beginPath(); c.arc(800, 50, 26, 0, 7); c.fill(); c.fillStyle = '#17142b'; for (i = 0; i < 3; i++) { c.fillRect(380 + i * 22, 30 + i * 36, 240 - i * 44 + i * 0, 36); c.beginPath(); c.moveTo(340 + i * 4, 66 + i * 28); c.lineTo(500, 14 + i * 28); c.lineTo(660 - i * 4, 66 + i * 28); c.fill(); } }
      for (var k = 0; k < 3; k++) { c.fillStyle = nt ? ['#2a2340', '#221c35', '#1a162a'][k] : ['#9fb3a8', '#7d9a84', '#5f8263'][k]; c.beginPath(); c.moveTo(0, TOP); for (i = 0; i <= 20; i++) c.lineTo(i * 50, TOP - 78 + k * 24 + Math.sin(i * 0.9 + k * 2) * 14 + R() * 16); c.lineTo(WW, TOP); c.fill(); }
      r = c.createLinearGradient(0, TOP, 0, HH); r.addColorStop(0, nt ? '#4b4556' : '#93a15f'); r.addColorStop(1, nt ? '#6d6472' : '#b9b06e'); c.fillStyle = r; c.fillRect(0, TOP, WW, HH - TOP);
      c.fillStyle = nt ? 'rgba(20,14,30,.18)' : 'rgba(186,150,96,.5)'; c.beginPath(); c.ellipse(500, 370, 430, 130, 0, 0, 7); c.fill();
      for (i = 0; i < 420; i++) { var gx = R() * WW, gy = TOP + R() * (HH - TOP), z = 2 + (gy - TOP) / 90; if (nt) { c.strokeStyle = 'rgba(20,14,30,.16)'; c.strokeRect(gx, gy, z * 7, z * 3); } else { c.strokeStyle = R() < 0.5 ? 'rgba(70,95,40,.45)' : 'rgba(210,205,130,.5)'; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - z, gy - z * 2.4); c.moveTo(gx, gy); c.lineTo(gx + z, gy - z * 2.6); c.stroke(); } }
      if (!nt) for (i = 0; i < 7; i++) { var tx = i < 4 ? 30 + i * 46 : 780 + (i - 4) * 78, ty = TOP + 4 + R() * 8; c.fillStyle = '#5b452c'; c.fillRect(tx - 4, ty - 40, 8, 42); c.fillStyle = ['#4f7346', '#5d8250', '#42653d'][i % 3]; for (k = 0; k < 4; k++) { c.beginPath(); c.arc(tx + (R() - 0.5) * 34, ty - 52 - R() * 26, 17 + R() * 8, 0, 7); c.fill(); } }
    }
    return g;
  }
  function sheet(u) { var m = /([a-z_]+)\.webp$/.exec(u.img || ''), n = u.anim || (m && m[1]); if (n && ANIM.indexOf(n) >= 0) return n; return null; }
  function drawU(u, t) {
    if (u.hp <= 0 && (u.gone || t - u.dieT > 700)) return; var a = u.hp <= 0 ? 1 - (t - u.dieT) / 700 : u.clone ? 0.6 : 1, s = sheet(u), at = (t - (u.atkT || -1e4)), L = Math.cos(u.f) < 0;
    cx.save(); cx.globalAlpha = a * 0.35; cx.fillStyle = '#000'; cx.beginPath(); cx.ellipse(u.x, u.y, 25, 9, 0, 0, 7); cx.fill(); cx.globalAlpha = a;
    cx.strokeStyle = u.side === 'a' ? '#3f8fe0' : '#d9463b'; cx.lineWidth = 3; cx.beginPath(); cx.ellipse(u.x, u.y, 27, 11, 0, 0, 7); cx.stroke();
    var lx = at < 260 ? Math.sin(at / 260 * Math.PI) * 16 : 0; cx.translate(u.x + Math.cos(u.f) * lx, u.y + Math.sin(u.f) * lx + (u.walk ? -Math.abs(Math.sin(t / 90)) * 4 : 0)); if (u.hp <= 0) cx.rotate((L ? 1 : -1) * Math.min(1.4, (t - u.dieT) / 300)); if (L) cx.scale(-1, 1);
    if (t - (u.hitT || -1e4) < 160) cx.filter = 'brightness(1.8) saturate(2)'; else if (u.stun > 0) cx.filter = 'grayscale(.8)'; else if (!s && !u.hero && u.kind !== 'yokai') { if (u.hue == null) { u.hue = 0; for (var q0 = 0; q0 < u.name.length; q0++) u.hue += u.name.charCodeAt(q0) * 7; u.hue = ['none', 'brightness(.78)', 'saturate(.35) brightness(1.1)', 'hue-rotate(-22deg) brightness(1.12)', 'sepia(.55)'][u.hue % 5]; } cx.filter = u.hue; }
    var i, H = u.boss ? 150 : 118, fr;
    if (s) { var A = at < 700 && im('../assets/art2/anim/' + s + '_atk.webp'); i = A || im('../assets/art2/anim/' + s + '_idle.webp'); fr = A ? Math.min(19, Math.floor(at / 35)) : Math.floor(t / 110) % 16; if (i) cx.drawImage(i, fr * 134, 0, 134, 200, -H * 0.335, -H + 6, H * 0.67, H); }
    else if (u.kind === 'yokai') { i = im(u.img); if (i) { var w = u.boss ? 104 : 72, h = w * 1.25, sr = Math.min(i.width, i.height / 1.25); cx.beginPath(); cx.moveTo(-w / 2, -h); cx.lineTo(w / 2, -h); cx.lineTo(w / 2, -14); cx.lineTo(0, 0); cx.lineTo(-w / 2, -14); cx.closePath(); cx.save(); cx.clip(); cx.scale(L ? -1 : 1, 1); cx.drawImage(i, (i.width - sr) / 2, 0, sr, sr * 1.25, -w / 2, -h, w, h); cx.restore(); cx.strokeStyle = '#7b2fa0'; cx.lineWidth = 3; cx.stroke(); } }
    else { i = im('../assets/art2/town/sprites/' + (u.spr || 'npc_samurai') + '.webp'); fr = u.walk ? 1 + Math.floor(t / 110) % 4 : 0; if (i) cx.drawImage(i, fr * 256, 0, 256, 256, -H * 0.52, -H * 1.02 + 6, H * 1.04, H * 1.04); }
    cx.restore(); cx.save(); cx.globalAlpha = a; cx.filter = 'none';
    var top = u.y - (u.boss ? 162 : 126); cx.font = '14px "Microsoft JhengHei",sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 3; cx.strokeStyle = 'rgba(0,0,0,.75)'; var nm = u.name + (u.cmd === 'guard' ? '［防］' : '') + (u.lock > 0 ? '［裝填］' : '') + (u.stun > 0 ? '［定］' : '') + (u.poison > 0 ? '［毒］' : '') + (u.silence > 0 ? '［封］' : ''); cx.strokeText(nm, u.x, top); cx.fillStyle = '#fff'; cx.fillText(nm, u.x, top);
    if (!u.clone) { cx.fillStyle = 'rgba(0,0,0,.6)'; cx.fillRect(u.x - 28, top + 5, 56, 6); cx.fillStyle = u.side === 'a' ? '#4fc36b' : '#e0584a'; cx.fillRect(u.x - 27, top + 6, 54 * u.hp / u.maxhp, 4); }
    cx.restore();
  }
  function arc(u, x, y, f, col) { var c = C[u.cls], w = c.arc * D2R; cx.beginPath(); cx.arc(x, y, c.b, f - w, f + w); if (c.a) cx.arc(x, y, c.a, f + w, f - w, true); else cx.lineTo(x, y); cx.closePath(); cx.fillStyle = col; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = col.replace(/[\d.]+\)$/, '.8)'); cx.stroke(); }
  function frame() {
    if (!B || !cv) return; raf = requestAnimationFrame(frame); var t = now(), h = B.hero; cx.drawImage(B.bg, 0, 0);
    B.U.forEach(function (u) { if (u.hp > 0 && u !== h && !(u.stun > 0) && !(u.lock > 0)) arc(u, u.x, u.y, u.f, u.side === 'e' ? 'rgba(214,60,48,.13)' : 'rgba(70,140,220,.10)'); });
    if (B.phase === 'cmd' || B.phase === 'face') { cx.beginPath(); cx.arc(h.x, h.y, mvR(h), 0, 7); cx.fillStyle = 'rgba(255,255,255,.10)'; cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.stroke(); }
    if (B.phase === 'cmd') arc(h, h.x, h.y, h.f, 'rgba(230,50,40,.22)'); else if (B.phase === 'face') { arc(h, B.sel.x, B.sel.y, B.aim == null ? h.f : B.aim, 'rgba(230,50,40,.36)'); cx.beginPath(); cx.ellipse(B.sel.x, B.sel.y, 26, 10, 0, 0, 7); cx.strokeStyle = '#ffe27a'; cx.lineWidth = 3; cx.stroke(); }
    else if (B.phase === 'target') targets(h, B.card).forEach(function (v) { cx.beginPath(); cx.ellipse(v.x, v.y, 36 + Math.sin(t / 120) * 4, 15, 0, 0, 7); cx.strokeStyle = '#ffe27a'; cx.lineWidth = 4; cx.stroke(); });
    else if (B.phase === 'dir') { var p0 = B.card.p, nn = B.card.t === 'line' ? 1 : p0.n, rr = B.card.t === 'line' ? p0.r : C[h.cls].b + p0.r; for (var i = 0; i < nn; i++) { var aa = B.aim + (nn > 1 ? (i - (nn % 2 ? (nn - 1) / 2 : 0)) * p0.w * D2R : 0); cx.save(); cx.translate(h.x, h.y); cx.rotate(aa); cx.fillStyle = 'rgba(255,190,60,.35)'; cx.fillRect(0, -28, rr, 56); cx.restore(); } }
    B.U.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (u) { drawU(u, t); });
    B.fx = B.fx.filter(function (f) { return t - f.t < 620; }); B.fx.forEach(function (f) {
      var r = (t - f.t) / 620, c = f.c || '255,214,120'; cx.save(); cx.globalAlpha = 1 - r; cx.strokeStyle = 'rgba(' + c + ',1)'; cx.lineCap = 'round';
      if (f.k === 'slash') { cx.translate(f.x, f.y - 50); cx.rotate(-0.7); cx.lineWidth = (7 + f.p * 2) * (1 - r); for (var i = 0; i < Math.min(3, f.p); i++) { cx.beginPath(); cx.arc(0, i * 12, 46 + f.p * 5, -2.6 + r * 1.2, -0.6 + r * 1.6); cx.stroke(); } }
      else if (f.k === 'ring' || f.k === 'aura') { cx.lineWidth = 9 * (1 - r) + 2; cx.beginPath(); var q = (f.r || 60) * (0.25 + r * 0.75); cx.ellipse(f.x, f.y - (f.k === 'aura' ? r * 70 : 0), q, f.k === 'aura' ? q * 0.4 : q, 0, 0, 7); cx.stroke(); }
      else if (f.k === 'all') { cx.fillStyle = 'rgba(' + c + ',.45)'; cx.fillRect(0, 0, WW, HH); }
      else if (f.k === 'line' || f.k === 'dirs') { var n = f.k === 'line' ? 1 : f.n; for (var j = 0; j < n; j++) { cx.save(); cx.translate(f.x, f.y); cx.rotate(f.dir + (n > 1 ? (j - (n % 2 ? (n - 1) / 2 : 0)) * f.w * D2R : 0)); cx.lineWidth = 26 * (1 - r) + 3; cx.beginPath(); cx.moveTo(24, 0); cx.lineTo(f.r * Math.min(1, r * 3), 0); cx.stroke(); cx.restore(); } }
      else if (f.k === 'shot') { var z = Math.min(1, r * 3.4); cx.lineWidth = f.gun ? 5 : 3; cx.strokeStyle = f.gun ? '#fff2b0' : '#f7f2e4'; cx.beginPath(); cx.moveTo(f.x + (f.x2 - f.x) * Math.max(0, z - 0.25), f.y + (f.y2 - f.y) * Math.max(0, z - 0.25)); cx.lineTo(f.x + (f.x2 - f.x) * z, f.y + (f.y2 - f.y) * z); cx.stroke(); if (f.gun) { cx.fillStyle = 'rgba(230,230,230,.6)'; cx.beginPath(); cx.arc(f.x, f.y, 10 + r * 30, 0, 7); cx.fill(); } }
      else if (f.k === 'smoke') { cx.fillStyle = 'rgba(235,235,240,.8)'; for (var s = 0; s < 6; s++) { cx.beginPath(); cx.arc(f.x + Math.cos(s) * 34 * r, f.y - 40 + Math.sin(s * 2) * 30 * r, 14 + r * 26, 0, 7); cx.fill(); } }
      cx.restore();
    });
    B.pops = B.pops.filter(function (p) { return t - p.t < 1000; }); B.pops.forEach(function (p) { var r = (t - p.t) / 1000; cx.save(); cx.globalAlpha = r > 0.7 ? (1 - r) / 0.3 : 1; cx.font = 'bold ' + p.z + 'px "Microsoft JhengHei",sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = 'rgba(0,0,0,.8)'; cx.strokeText(p.s, p.x, p.y - r * 30); cx.fillStyle = p.c; cx.fillText(p.s, p.x, p.y - r * 30); cx.restore(); });
    if (B.banner && t - B.banner.t < 800) { var b = B.banner, r2 = (t - b.t) / 800, y = 78, cw = ov.querySelector('.du-cw'), sc = WW / cv.clientWidth, vl = cw.scrollLeft * sc, vw = Math.min(WW, cw.clientWidth * sc); cx.save(); cx.globalAlpha = r2 > 0.75 ? (1 - r2) * 4 : 1; cx.fillStyle = b.u.side === 'a' ? 'rgba(20,50,95,.86)' : 'rgba(95,24,20,.86)'; cx.fillRect(0, y - 38, WW, 70); var pi = im(b.u.img); if (pi) { var sw = pi.width, sh = sw * 0.44; cx.drawImage(pi, 0, pi.height * 0.06, sw, sh, b.u.side === 'a' ? vl + vw * 0.05 : vl + vw * 0.95 - 160, y - 38, 160, 70); } cx.font = 'bold 34px "Microsoft JhengHei",sans-serif'; cx.textAlign = 'center'; cx.fillStyle = '#ffe9b0'; cx.fillText(b.n, vl + vw / 2, y + 9); cx.restore(); }
  }
  function css() {
    if (document.getElementById('du-css')) return; var s = document.createElement('style'); s.id = 'du-css';
    s.textContent = '#du-ov{position:fixed;inset:0;z-index:8660;background:#17130f;overflow:auto;color:#f4ead6;font-family:"Microsoft JhengHei",sans-serif}#du-ov *{box-sizing:border-box}.du-w{max-width:min(1100px,max(700px,98vh));margin:0 auto;padding:8px}.du-t{display:flex;justify-content:space-between;font-size:18px;font-weight:bold;padding:2px 4px 6px}#du-cv{width:100%;display:block;border-radius:6px;touch-action:manipulation;cursor:pointer}' +
      '#du-hud{display:flex;justify-content:space-between;gap:8px;margin-bottom:6px}.du-side{display:flex;flex-wrap:wrap;gap:5px;flex:1}.du-side.e{justify-content:flex-end}.du-u{display:flex;gap:6px;background:#2a231b;border-left:3px solid #3f8fe0;border-radius:4px;padding:3px 7px 3px 3px;min-width:128px}.e .du-u{border-color:#d9463b}.du-u.dead{opacity:.35}.du-u img{width:34px;height:42px;object-fit:cover;object-position:top;border-radius:3px}.du-u b{font-size:14px}.du-u small{opacity:.75;margin-left:5px;font-size:12px}.du-hp{height:6px;background:#0008;border-radius:3px;margin:3px 0}.du-hp i{display:block;height:100%;background:#4fc36b;border-radius:3px}.e .du-hp i{background:#e0584a}.du-q{display:flex;gap:2px;align-items:center;font-size:12px}.du-q u{width:8px;height:8px;border-radius:50%;background:#0009;border:1px solid #a98a4a}.du-q u.on{background:#ffd23a}.du-q span{margin-left:auto}' +
      '#du-bar{min-height:150px;padding:8px 2px}.du-h{font-size:16px;margin-bottom:6px}.du-b{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}#du-ov button{font:inherit;font-size:16px;color:#f4ead6;background:#3b3024;border:1px solid #8d7443;border-radius:5px;padding:8px 13px;cursor:pointer}#du-ov button:hover{background:#524330}#du-ov button:disabled{opacity:.42;cursor:default}.du-k{display:flex;flex-wrap:wrap;gap:6px}#du-ov .du-card{position:relative;width:150px;text-align:left;padding:6px 8px;background:#5a2420;border-color:#c98a5a}#du-ov .du-card.any{background:#24405a;border-color:#6fa3c9}.du-card b{display:block;font-size:17px}.du-card i{position:absolute;right:7px;top:6px;font-style:normal;background:#ffd23a;color:#2a1c00;border-radius:50%;width:22px;height:22px;line-height:22px;text-align:center;font-weight:bold;font-size:14px}.du-card small{display:block;font-size:12.5px;line-height:1.35;opacity:.92}#du-log{font-size:14px;line-height:1.5;min-height:84px;background:#0005;border-radius:5px;padding:6px 9px}' +
      '.du-m{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#000a}.du-m>div{background:#2a231b;border:1px solid #8d7443;border-radius:8px;padding:18px 22px;max-width:560px;width:92%;max-height:92%;overflow:auto}.du-m h3{margin:0 0 10px;font-size:22px}.du-wp{display:grid;gap:6px;margin:10px 0}#du-ov .du-wp button{text-align:left}#du-ov .du-wp button.on{border-color:#ffd23a;background:#5a4a24}' +
      '@media(max-width:700px){.du-w{padding:4px}.du-cw{overflow-x:auto}#du-cv{width:640px;max-width:none}#du-ov .du-card{width:calc(50% - 3px)}.du-u{min-width:0}.du-u img{display:none}.du-m{position:fixed}}';
    document.head.appendChild(s);
  }
  function prep() {
    return new Promise(function (res) {
      var h = B.hero, W = B.o.weapons || [], i = Math.max(0, W.findIndex(function (w) { return w.on; })), d = document.createElement('div'); d.className = 'du-m'; $('.du-w').appendChild(d);
      function draw() {
        d.innerHTML = '<div><h3>' + esc(B.o.title || '個人戰') + '</h3><div>對手：' + B.U.filter(function (u) { return u.side === 'e'; }).map(function (u) { return esc(u.name) + '（' + C[u.cls].n + '）'; }).join('、') + '</div>' + (W.length ? '<div class="du-wp">' + W.map(function (w, j) { return '<button data-w="' + j + '" class="' + (j === i ? 'on' : '') + '">' + esc(w.name) + '　' + C[w.cls].n + '　' + C[w.cls].art + ' Lv' + w.lv + '</button>'; }).join('') + '</div><div>開戰後不能換武器。</div>' : '') + '<div class="du-b" style="margin:12px 0 0"><button data-go="1"><b>開戰</b></button></div></div>';
      }
      draw(); d.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.w) { i = +b.dataset.w; draw(); return; } var w = W[i]; if (w) { h.cls = w.cls; h.lv = w.lv; h.atk = w.atk; h.qi = Math.ceil(qmax(h) / 2); } d.remove(); hud(); res(); };
    });
  }
  var LAST = null;
  function fight(o) {
    if (B) return Promise.resolve('flee');
    var U = o.units; B = { o: o, U: U, hero: U.filter(function (u) { return u.side === 'a'; })[0], round: 0, log: [], pops: [], fx: [], phase: 'run' }; B.hero.hero = 1;
    ['a', 'e'].forEach(function (s) { var L = U.filter(function (u) { return u.side === s; }); L.forEach(function (u, i) { u.side0 = s; u.f = s === 'a' ? 0 : Math.PI; u.qi = Math.ceil(qmax(u) / 2); var col = Math.floor(i / 4), n = Math.min(4, L.length - col * 4), off = col * 95 + (i % 2) * 62, x = s === 'a' ? 235 - off : 765 + off, y = 355 + (i % 4 - (n - 1) / 2) * (n > 3 ? 88 : 105); u.x = x; u.y = y; place(u, x, y); }); });
    var done;
    return (async function () {
      if (!o.auto) {
        css(); ov = document.createElement('div'); ov.id = 'du-ov'; ov.innerHTML = '<div class="du-w" style="position:relative"><div class="du-t"><span>' + esc(o.title || '個人戰') + '</span></div><div id="du-hud"></div><div class="du-cw"><canvas id="du-cv" width="' + WW + '" height="' + HH + '"></canvas></div><div id="du-bar"></div><div id="du-log"></div></div>'; document.body.appendChild(ov);
        cv = $('#du-cv'); cx = cv.getContext('2d'); B.bg = paintBg(); cv.onclick = onCv; cv.onpointermove = onMove; $('#du-bar').onclick = onBar; hud(); frame(); await prep();
      }
      while (!B.over && B.round < 60) await round(); if (!B.over) B.over = 'flee';
      var r = B.over, n = B.round; hud();
      if (!o.auto) { await wait(700); B.phase = 'end'; bar('<div class="du-h"><b>' + (r === 'win' ? '勝利' : r === 'lose' ? '落敗' : '平手') + '</b></div><div class="du-b"><button id="du-end">' + (r === 'win' ? '收刀' : '離開') + '</button></div>'); await new Promise(function (z) { done = z; $('#du-end').onclick = function (e) { e.stopPropagation(); z(); }; }); cancelAnimationFrame(raf); ov.remove(); ov = cv = cx = null; }
      LAST = B.tr; o.hero = B.hero; B = null; o.rounds = n; return r;
    })();
  }
  window.V7Duel = { fight: fight, C: C, K: K, get busy() { return !!B; }, _dbg: { get B() { return B; }, targets: targets, okCard: okCard, cardsOf: cardsOf, get last() { return LAST; } } };
})();
