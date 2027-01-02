/* v7.43 個人戰（規則依原作說明書整理，程式、招名、文字皆自製；對照清單見 docs/taiko5_check.md）
 * 一回合：① 選指令 → ② 秘技依武力高低先發 → ③ 依移動力輪流移動（踏進對方攻擊範圍就會挨打）→ ④ 尚未出手的人攻擊範圍內的敵人 → ⑤ 回氣
 * 用法：V7Duel.fight({ units:[u…], title, scene:'field'|'dojo'|'castle', flee:bool, auto:bool }) → Promise<'win'|'lose'|'flee'>
 *   u = { id,name,side:'a'|'e',cls,img,str 武力,lv 0~5,hp,maxhp,atk,def,pH,pY,kind,boss,tac,med,calc,nego,nin（皆 Lv 0~5）}；第一個 a 由玩家操作
 */
(function () {
  'use strict';
  var WW = 1000, HH = 560, TOP = 150, DH = 680, SQ = 0.86, D2R = Math.PI / 180;
  function Y(y) { return 270 + (y - TOP) * SQ; } function iY(v) { return (v - 270) / SQ + TOP; }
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
  var SPD = [['標準', 0.62], ['快', 0.34], ['最快', 0.14]], si = 1; try { si = cl(+(localStorage.getItem('duSpd') || 1), 0, 2); } catch (e) { }
  function sp() { return B.auto && si < 2 ? SPD[0][1] : SPD[si][1]; } // 演出速度，記住上次選的
  function wait(ms) { if (B.o.auto) return Promise.resolve(); return new Promise(function (r) { setTimeout(r, ms * sp()); }); }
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
    v.hp = Math.max(0, v.hp - d); v.hitT = now(); v.hitA = ang(u, v); if (!B.o.auto) { B.shake = { t: now(), p: m > 1 || o.skill ? 9 : 4 }; fx('spark', v.x, v.y, o.skill ? 3 : m > 1 ? 2 : 1, { a: v.hitA }); if (!o.skill && C[u.cls].b < 170) fx('cut', v.x, v.y, 1, { a: v.hitA }); } v.qi = Math.min(qmax(v), v.qi + 1);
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
    await tellAuto(u, (C[u.cls].b > 170 ? '射向 ' : '攻向 ') + v.name, 600); u.used = 1; u.atkT = now(); if (C[u.cls].b > 170) shot(u, v); await wait(200); await strike(u, v, 1); await tellAuto(u, '→ ' + B.log[B.log.length - 1], 800); if (C[u.cls].cd) u.lock = C[u.cls].cd + 1;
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
    u.qi -= k.q; u.used = 1; u.castT = now(); u.atkT = now() + 470 * sp(); if (t) u.f = ang(u, t); else if (DIR[k.t]) u.f = dir; B.banner = { n: k.n, u: u, t: now() }; cam(t ? (u.x + t.x) / 2 : u.x); await wait(520);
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
  function blocked(u, p) { return B.U.some(function (v) { return v !== u && v.hp > 0 && D(v, p) < 86; }); } // 全身立繪比小兵寬，站太近會疊在一起
  function place(u, x, y) { for (var i = 0; i < 40; i++) { var p = clampP(x + (i ? (Math.random() - 0.5) * i * 9 : 0), y + (i ? (Math.random() - 0.5) * i * 9 : 0)); if (!blocked(u, p)) { u.x = p.x; u.y = p.y; return; } } var q = clampP(x, y); u.x = q.x; u.y = q.y; }
  function tick() { return new Promise(function (z) { var o = 0, f = function () { if (!o) { o = 1; z(); } }; requestAnimationFrame(f); setTimeout(f, 60); }); } // 跟著畫面更新走，不會一格一格跳
  async function walk(u, m) {
    var x0 = u.x, y0 = u.y, d = Math.hypot(m.x - x0, m.y - y0), R = mvR(u); if (d > R) { m.x = x0 + (m.x - x0) * R / d; m.y = y0 + (m.y - y0) * R / d; d = R; }
    for (var g = 1; g > 0 && blocked(u, m); g -= 0.05) { m.x = x0 + (m.x - x0) * g; m.y = y0 + (m.y - y0) * g; } d = Math.hypot(m.x - x0, m.y - y0); // 走到人面前就停
    if (d > 6) { if (B.o.auto) place(u, m.x, m.y); else { cam((x0 + m.x) / 2); u.f = Math.atan2(m.y - y0, m.x - x0); u.walk = 1; var T = (180 + d * 2) * sp(), t0 = now(); while (now() - t0 < T) { var r = (now() - t0) / T; u.x = x0 + (m.x - x0) * r; u.y = y0 + (m.y - y0) * r; await tick(); } u.walk = 0; place(u, m.x, m.y); } }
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
    for (i = 0; i < S.length; i++) { if (S[i].hp > 0) await tellAuto(S[i], '使出「' + S[i].plan.k.n + '」'); var l0 = B.log.length && B.log[B.log.length - 1]; await cast(S[i], S[i].plan.k, S[i].plan.a); if (B.log[B.log.length - 1] !== l0) await tellAuto(S[i], '→ ' + B.log[B.log.length - 1], 900); if (over()) return; }
    var M = B.U.filter(function (u) { return u.hp > 0 && (u.cmd === 'move' || u.lure) && !stuck(u); }).sort(function (a, b) { return mvR(b) + b.jit - mvR(a) - a.jit; });
    var run = []; // 走完也碰不到人的，跟別人一起走，不必一個一個等
    for (i = 0; i < M.length; i++) {
      var u = M[i]; if (u.hp <= 0 || u.stun > 0) continue; if (u === h) { await Promise.all(run); run = []; } var m = u.lure ? { x: u.lure.x, y: u.lure.y } : u.plan && u.plan.x != null ? u.plan : planMove(u); u.lure = null; if (!m) continue;
      if (u !== h && !B.o.auto && !B.auto && !foes(u).some(function (v) { return !v.used && inArc(v, m) || inArc(u, v, m.x, m.y, m.f == null ? u.f : m.f); })) { run.push(walk(u, m)); await wait(90); continue; }
      await Promise.all(run); run = []; await tellAuto(u, '移動', 450); await walk(u, m);
      var W = foes(u).filter(function (v) { return !v.used && inArc(v, u); }); for (var j = 0; j < W.length; j++) { W[j].prefer = u; await normal(W[j]); if (over()) return; }
      await normal(u); if (over()) return;
    }
    await Promise.all(run); var E = B.U.slice().sort(function (a, b) { return b.str + b.jit - a.str - a.jit; }); for (i = 0; i < E.length; i++) { await normal(E[i]); if (over()) return; }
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
      B.commit = function (cmd, plan) { h.cmd = cmd; h.plan = plan || null; if (plan && plan.t) h.prefer = plan.t; B.phase = 'run'; B.commit = null; B.sel = null; res(); };
      menu();
    });
  }
  /* 手機版畫面比戰場窄：鏡頭跟著行動的人 */
  function cam(x, now) { // 手機畫面比戰場窄：把 x 移到中間，但自己一定要看得到
    var w = $('.du-cw'); if (!w || w.scrollWidth <= w.clientWidth + 4) return; var v = w.clientWidth * WW / cv.clientWidth, h = B.hero;
    if (h && B.phase === 'cmd') x = cl(x, h.x - v * 0.36, h.x + v * 0.36); w.scrollTo({ left: (x - v / 2) * cv.clientWidth / WW, behavior: now ? 'auto' : 'smooth' });
  }
  function bar(h) { var b = $('#du-bar'); if (b) b.innerHTML = h; }
  /* 委任時一步一步報給玩家看：誰、做什麼、結果如何 */
  async function tellAuto(u, t, ms) { if (!B.auto || B.o.auto) return; if (u) cam(u.x); bar('<div class="du-h" style="font-size:19px">委任中　<b style="color:' + (u && u.side === 'a' ? '#8ec4ff' : '#ff9c88') + '">' + esc(u ? u.name : '') + '</b> ' + esc(t) + '</div><button data-c="stopauto">收回指揮</button>'); if (u) pop(u, '▼', '#ffe27a', 26); await wait(ms || 700); }
  function menu() {
    B.phase = 'cmd'; B.sel = null; var h = B.hero, pv = prey(h), L = cardsOf(h), nf = foes(h).sort(function (a, b) { return D(h, a) - D(h, b); })[0]; cam(nf ? h.x * 0.6 + nf.x * 0.4 : h.x);
    bar('<div class="du-h"><b>點敵人</b>就走過去攻擊；點地面只移動，會自動面向最近的敵人。</div><div class="du-b"><button data-c="atk" class="du-go">攻擊' + (pv ? '　' + esc(pv.v.name) + (pv.m.ok ? '' : '（先靠近）') : '') + '</button><button data-c="stay">自選方向</button><button data-c="guard">防禦</button>' + (B.o.flee ? '<button data-c="flee">逃亡</button>' : '') + '<button data-c="auto">委任</button><button data-c="fast">速度：' + SPD[si][0] + '</button></div>' +
      '<div class="du-k">' + L.slice().sort(function (a, b) { return a.q - b.q; }).map(function (k) { return '<button class="du-card' + (k.cls === 'any' ? ' any' : '') + '" data-k="' + k.id + '"' + (okCard(h, k) ? '' : ' disabled') + '><b>' + k.n + '</b><i>' + k.q + '</i><small>' + k.d + '</small></button>'; }).join('') + (L.length ? '' : '<small>還不會這種武器的秘技。到道場拜師，或到名所冥想。</small>') + '</div>');
  }
  function onBar(e) {
    var b = e.target.closest('button'); if (!b || b.disabled || !B) return; var h = B.hero, c = b.dataset.c, k = b.dataset.k;
    if (c === 'stopauto') { B.auto = false; bar('<span>下回合起由你操作</span>'); return; }
    if (!B.commit) return;
    if (c === 'back') return menu(); if (c === 'guard') return B.commit('guard'); if (c === 'flee') return B.commit('flee');
    if (c === 'auto') { B.auto = true; bar('<span>委任中</span> <button data-c="stopauto">收回指揮</button>'); B.commit(null); return; }
    if (c === 'atk') return strikeBest(); if (c === 'fast') { si = (si + 1) % 3; try { localStorage.setItem('duSpd', si); } catch (e) { } return menu(); }
    if (c === 'stay') { B.sel = { x: h.x, y: h.y }; B.phase = 'face'; return hint('點一下要面對的方向'); }
    if (k) {
      var K0 = K.filter(function (x) { return x.id === k; })[0]; if (!okCard(h, K0)) return; B.card = K0; var T0 = ONE[K0.t] ? targets(h, K0) : null;
      if (T0 && T0.length === 1) return B.commit('skill', { k: K0, a: { t: T0[0] } });
      if (T0) { B.phase = 'target'; return hint('「' + K0.n + '」：點選對象'); } if (DIR[K0.t]) { B.phase = 'dir'; B.aim = bestDir(h, K0).a; return hint('「' + K0.n + '」：點選方向'); }
      if (PT[K0.t]) { B.phase = 'point'; return hint('「' + K0.n + '」：點選地點'); } B.commit('skill', { k: K0, a: {} });
    }
  }
  /* 點敵人＝走過去打他：在移動圈裡挑一個打得到、離自己最近的落腳處；打不到就盡量靠近 */
  function near2(h, v) {
    var c = C[h.cls], R = mvR(h), best = null, i, j, L = [{ x: h.x, y: h.y }]; for (j = 1; j <= 5; j++) for (i = 0; i < 24; i++) L.push(clampP(h.x + Math.cos(i * Math.PI / 12) * R * j / 5, h.y + Math.sin(i * Math.PI / 12) * R * j / 5));
    L.forEach(function (p, n) { if (n && blocked(h, p)) return; var d = D(p, v), ok = d >= c.a + 6 && d <= c.b - 6, s = ok ? D(p, h) : 5000 + Math.abs(d - (c.a + c.b) / 2); if (!best || s < best.s) best = { x: p.x, y: p.y, s: s, ok: ok }; });
    best.f = ang(best, v); best.t = v; return best;
  }
  function prey(h) { return foes(h).map(function (v) { var m = near2(h, v); return { v: v, m: m, s: (m.ok ? 0 : 9999) + (m.ok ? v.hp / power(h, v, 1) * 60 : 0) + D(h, v) * 0.4 + (v.clone ? 300 : 0) }; }).sort(function (a, b) { return a.s - b.s; })[0]; }
  function strikeBest() { var h = B.hero, p = prey(h); if (p) B.commit('move', p.m); }
  function onKey(e) { if (!B || !B.commit || B.phase !== 'cmd' && B.phase !== 'face' || /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); strikeBest(); } }
  function foeAt(h, p) { return foes(h).filter(function (v) { return D(v, p) < 46 || Math.abs(v.x - p.x) < 40 && p.sy < Y(v.y) + 16 && p.sy > Y(v.y) - 140; }).sort(function (a, b) { return D(a, p) - D(b, p); })[0]; }
  function faceTo(h, q) { var c = C[h.cls], n = foes(h).sort(function (a, b) { var f = function (v) { var d = D(q, v); return (d >= c.a && d <= c.b ? 0 : 1000) + d; }; return f(a) - f(b); })[0]; return n ? ang(q, n) : h.f; }
  function hint(t) { bar('<div class="du-h"><b>' + t + '</b></div><div class="du-b"><button data-c="back">返回</button></div>'); }
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * WW / r.width, y: iY((e.clientY - r.top) * DH / r.height), sy: (e.clientY - r.top) * DH / r.height }; }
  function onCv(e) {
    if (!B || !B.commit) return; var p = pt(e), h = B.hero, q = clampP(p.x, p.y);
    if (B.phase === 'cmd') { var v0 = foeAt(h, p); if (v0) return B.commit('move', near2(h, v0)); var dq = D(h, q), R0 = mvR(h); if (dq > R0) q = clampP(h.x + (q.x - h.x) * R0 / dq, h.y + (q.y - h.y) * R0 / dq); return B.commit('move', { x: q.x, y: q.y, f: faceTo(h, q) }); }
    if (B.phase === 'face') { var f = D(B.sel, p) < 12 ? B.aim : ang(B.sel, p); return B.commit('move', { x: B.sel.x, y: B.sel.y, f: f }); }
    if (B.phase === 'target') { var t = targets(h, B.card).filter(function (v) { return D(v, p) < 60 || Math.abs(v.x - p.x) < 40 && p.sy < Y(v.y) + 16 && p.sy > Y(v.y) - 150; }).sort(function (a, b) { return D(a, p) - D(b, p); })[0]; if (t) B.commit('skill', { k: B.card, a: { t: t } }); return; }
    if (B.phase === 'dir') return B.commit('skill', { k: B.card, a: { dir: ang(h, p) } });
    if (B.phase === 'point') return B.commit('skill', { k: B.card, a: { x: q.x, y: q.y } });
  }
  function onMove(e) { if (!B || !B.commit) return; var p = pt(e); B.mouse = p; if (B.phase === 'cmd') B.over1 = foeAt(B.hero, p); if (B.phase === 'face') B.aim = ang(B.sel, p); else if (B.phase === 'dir') B.aim = ang(B.hero, p); }

  /* ---------- 畫面 ---------- */
  function now() { return performance.now(); }
  function log(s) { (B.tr = B.tr || []).push(B.round + ' ' + s); B.log.push(s); if (B.log.length > 60) B.log.shift(); var l = $('#du-log'); if (l) l.innerHTML = B.log.slice(-4).map(esc).join('<br>'); }
  function pop(u, t, c, s) { if (B.o.auto) return; B.pops.push({ x: u.x, y: Y(u.y) - 138 - (B.pops.filter(function (p) { return p.u === u && now() - p.t < 350; }).length) * 26, s: t, c: c, z: s || 19, t: now(), u: u }); hud(); }
  function fx(t, x, y, p, o) { if (!B.o.auto) B.fx.push(Object.assign({ k: t, x: x, y: y, p: p, t: now() }, o || {})); }
  function smoke(x, y) { fx('smoke', x, y, 2); }
  function shot(u, v) { fx('shot', u.x, u.y - 45, 1, { x2: v.x, y2: v.y - 45, gun: u.cls === 'gun' }); }
  function hud() {
    var b = $('#du-hud'); if (!b) return;
    b.innerHTML = ['a', 'e'].map(function (s) { return '<div class="du-side ' + s + '">' + B.U.filter(function (u) { return (u.side0 || u.side) === s && !u.clone; }).slice(0, 7).map(function (u) { var q = ''; for (var i = 0; i < qmax(u); i++) q += '<u class="' + (i < u.qi ? 'on' : '') + '"></u>'; return '<div class="du-u' + (u.hp <= 0 ? ' dead' : '') + '">' + (u.img ? '<img src="' + esc(u.img) + '" alt="">' : '') + '<div><b>' + esc(u.name) + '</b><small>' + C[u.cls].n + '</small><div class="du-hp"><i style="width:' + Math.round(u.hp / u.maxhp * 100) + '%"></i></div><div class="du-q">' + q + '<span>' + Math.ceil(u.hp) + '</span></div></div></div>'; }).join('') + '</div>'; }).join('');
  }
  /* 戰場底圖：用自家的戰術背景，上層再加光影。位置的邏輯座標（y 150～560）投影到畫面 Y() */
  function bgSrc() {
    var sc = B.o.scene || 'field', s = window.V7Hero && V7Hero.G ? V7Hero.G() : null, cn = !!B.o.cn, M = B.o.month || 5; if (B.o.bg) return B.o.bg;
    /* v8.47 Gemini 的個人戰背景（CMD-284 戰國日本、CMD-290 中原 duel_cn_*） */
    var D = '../assets/art2/bg/duel_' + (cn ? 'cn_' : ''), n = B.o.title || '', snow = (M === 12 || M < 3) && !/海|賊船/.test(n);
    if (sc === 'dojo') return !cn && /武道大會|御前/.test(n) ? '../assets/art2/bg/' + (M === 12 || M < 3 ? 'budo_owari' : 'budo_yamashiro') + '.webp' : cn && /武道大會|御前/.test(n) ? '../assets/art2/bg/budo_luoyang.webp' : D + 'dojo.webp';
    if (sc === 'castle') return D + (/偷學|忍/.test(n) ? 'street_night' : /城/.test(n) ? 'gate' : 'yard') + '.webp';
    if (snow) return D + 'snow.webp'; if (/海|船|港|賊船/.test(n)) return D + 'coast.webp'; if (/討債|用心棒|酒/.test(n)) return D + 'street_night.webp'; if (/陣|戰役|合戰/.test(n)) return D + 'camp.webp';
    var L = ['field', 'bamboo', 'mountain', 'bridge', 'shrine'], h = 0; for (var i = 0; i < n.length; i++) h += n.charCodeAt(i); return D + L[(h + M) % L.length] + '.webp';
  }
  function paintBg() {
    var g = document.createElement('canvas'), S = B.rs, src = bgSrc(), wall = $('.du-l');  if (wall && !B.sm) wall.style.setProperty('--bg', 'url(' + new URL(src, location.href).href + ')'); var i = im(src), c, q; g.width = WW * S; g.height = DH * S; c = g.getContext('2d'); c.scale(S, S); c.fillStyle = '#2c2a22'; c.fillRect(0, 0, WW, DH); if (!i) return g; g.ok = 1;
    if (/\/tac_/.test(src)) c.drawImage(i, 0, -52, WW, 750); else if (/\/(duel_|work_)/.test(src)) { var iw0 = i.width, ih0 = i.height; c.drawImage(i, 0, ih0 * 0.1, iw0, ih0 * 0.36, 0, -110, WW, 350); c.drawImage(i, 0, ih0 * 0.46, iw0, ih0 * 0.54, 0, 240, WW, DH - 240); } else { var k = /dojo/.test(src) ? 0.6 : 0.52, iw = i.width, ih = i.height; c.drawImage(i, 0, 0, iw, ih * k, 0, -110, WW, 350); c.drawImage(i, 0, ih * k, iw, ih * (1 - k), 0, 240, WW, DH - 240); }
    q = c.createRadialGradient(500, 420, 180, 500, 400, 640); q.addColorStop(0, 'rgba(255,236,190,.13)'); q.addColorStop(0.55, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(8,5,12,.62)'); c.fillStyle = q; c.fillRect(0, 0, WW, DH); return g;
  }
  function sheet(u) { var m = /([a-z_]+)\.webp$/.exec(u.img || ''), n = u.anim || (m && m[1]); if (n && ANIM.indexOf(n) >= 0) return n; return null; }
  /* 人物：每種身手六個姿勢（站、走、攻、使技、中招、倒下），圖向右，朝左時翻面 */
  function body(u) {
    if (u.body) return u.body; var cn = B.o.cn, n = u.name + (u.img || ''), w = /[女姬尼局]|千代|阿市|寧寧|akane|aoi|miko/.test(n), b;
    if (u.cls === 'gun') b = 'sengoku_ashigaru'; else if (u.cls === 'bow') b = 'sanguo_archer'; else if (u.cls === 'chain' || u.cls === 'kunai' || /忍/.test(u.name)) b = 'sengoku_ninja'; else if (u.cls === 'talis') b = w ? 'tomoshibi_miko' : cn ? 'sanguo_strategist' : 'tomoshibi_exorcist';
    else if (u.cls === 'spear') b = cn ? 'sanguo_general' : 'sengoku_sohei'; else b = /賊|海|浪人|打手|匪/.test(u.name) ? 'tomoshibi_pirate' : cn ? 'sanguo_swordsman' : u.id === 'player' || u.famous || u.side === 'a' || u.img && !/troop_/.test(u.img) ? 'sengoku_samurai' : 'sanguo_swordsman'; return (u.body = b);
  }
  var DYE = {}, TINT = [null, '#c0502f', '#3f80c0', '#6d9a45', '#c48a32', '#8a62b8', '#cfc3a4'];
  function dye(i, c, p) { // 換色＋亮邊，算一次就存起來
    var k = i.src + c + (p || ''), g = DYE[k]; if (g) return g; g = DYE[k] = document.createElement('canvas'); g.width = i.width; g.height = i.height; var x = g.getContext('2d'); x.shadowColor = 'rgba(255,238,200,.95)'; x.shadowBlur = 7; x.drawImage(i, 0, 0); x.shadowBlur = 0; x.shadowColor = 'transparent'; x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1; x.drawImage(i, 0, 0); if (c) { x.globalAlpha = c === '#fff' ? 0.75 : c === '#8d93a0' ? 0.55 : p || 0.2; x.fillStyle = c; x.fillRect(0, 0, g.width, g.height); }
    x.globalCompositeOperation = 'lighter'; var m = document.createElement('canvas'); m.width = g.width; m.height = g.height; var y = m.getContext('2d'); y.drawImage(i, 0, 0); x.globalAlpha = 0.32; x.drawImage(m, 0, 0); return g;
  }
  function disc(img, x, y, r, col) { var i = im(img); cx.save(); cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fillStyle = '#1b1712'; cx.fill(); if (i) { cx.clip(); var s = i.width * 0.62; cx.drawImage(i, i.width * 0.19, i.height * 0.03, s, s, x - r, y - r, r * 2, r * 2); } cx.restore(); cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.lineWidth = 2.5; cx.strokeStyle = col; cx.stroke(); }
  /* v8.52 有去背立繪的人用自己的樣子上場：把圖切成橫條，越上面位移越大，做出呼吸、蓄力、前衝、後仰 */
  function own(u) { if (u.own == null) { var c = u.img && u.kind !== 'yokai' && window.V7Pic ? V7Pic.cut(u.img) : ''; u.own = c && /\/cut\//.test(c) && !/hf/.test(V7Pic.cls(u.img)) ? c : ''; } return u.own; }
  function ease(x) { return x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x); }
  function puppet(u, i, H, t, at, ct, ht, dead, tone) {
    var g = dye(i, tone, 0), h = H * 1.16 * (window.V7Pic ? V7Pic.k(u.img) : 1), w = h * i.width / i.height, N = 30, k, lean = 0, sway = Math.sin(t / 520 + u.x) * 1.6, sq = 1 + Math.sin(t / 420 + u.x) * 0.012, lift = 0;
    if (at >= 0 && at < 460) lean = at < 130 ? -ease(at / 130) * 20 : at < 230 ? -20 + ease((at - 130) / 100) * 66 : 46 * (1 - ease((at - 230) / 230)); // 後仰蓄力、猛然前傾、收勢
    else if (ht < 300) { lean = -Math.sin(ht / 300 * Math.PI) * 30; sway = Math.sin(t / 14) * 2; }
    else if (ct < 470) { lift = Math.sin(ct / 470 * Math.PI) * 9; lean = -7; }
    else if (u.cmd === 'guard' && B.phase === 'run') { lean = -10; sq = 0.965; }
    else if (u.walk) { lean = 11; sway = Math.sin(t / 95) * 2.4; }
    if (dead) { var d = ease((t - u.dieT) / 520); cx.rotate(-d * 1.42); cx.translate(-h * 0.12 * d, h * 0.04 * d); sway = 0; sq = 1; lean = -18 * d; }
    h *= sq; for (k = 0; k < N; k++) { var v = 1 - (k + 0.5) / N, x = lean * Math.pow(v, 1.5) + sway * v * v; cx.drawImage(g, 0, i.height * k / N, i.width, i.height / N + 1, -w / 2 + x, -h + h * k / N - lift + 4, w, h / N + 0.9); }
  }
  function drawU(u, t) {
    var dead = u.hp <= 0; if (dead && (u.gone || t - u.dieT > 2600)) return; var a = dead ? cl(1 - (t - u.dieT - 1800) / 800, 0, 1) : u.clone ? 0.55 : 1, s = sheet(u), at = t - (u.atkT || -1e4), ct = t - (u.castT || -1e4), ht = t - (u.hitT || -1e4), L = Math.cos(u.f) < 0, sy = Y(u.y), z = 0.86 + (u.y - TOP) / 410 * 0.26, col = u.side === 'a' ? '#4aa3ff' : '#ff5a48', H = (u.boss ? 215 : 172) * z, i, fr, atk = at >= 0 && at < 420;
    cx.save(); cx.globalAlpha = a; cx.translate(u.x, sy); cx.save(); cx.scale(1, 0.36); var g = cx.createRadialGradient(0, 0, 4, 0, 0, 46 * z); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, 46 * z, 0, 7); cx.fill();
    if (!dead) { cx.lineWidth = 5; cx.strokeStyle = col; cx.globalAlpha = a * (u.hero ? 0.95 : 0.6); cx.beginPath(); cx.arc(0, 0, 36 * z, 0, 7); cx.stroke(); if (u.hero && B.phase !== 'run') { cx.globalAlpha = a * (0.4 + 0.3 * Math.sin(t / 200)); cx.beginPath(); cx.arc(0, 0, 45 * z, 0, 7); cx.stroke(); } } cx.restore(); cx.globalAlpha = a;
    var lx = atk ? Math.sin(Math.min(1, at / 300) * Math.PI) * 24 : 0, dx = Math.cos(u.f) * lx, dy = Math.sin(u.f) * lx * SQ; if (ht < 240 && u.hitA != null) { var kb = Math.sin(ht / 240 * Math.PI) * 13; dx += Math.cos(u.hitA) * kb; dy += Math.sin(u.hitA) * kb * SQ; } if (u.walk) dy -= Math.abs(Math.sin(t / 95)) * 5; cx.translate(dx, dy);
    if (u.atkB > 1 || u.defB && u.defB < 1 || u.immune) { cx.save(); cx.globalCompositeOperation = 'lighter'; var ag = cx.createRadialGradient(0, -H * 0.42, 8, 0, -H * 0.42, H * 0.5); ag.addColorStop(0, 'rgba(255,190,70,' + (0.28 + 0.1 * Math.sin(t / 130)) + ')'); ag.addColorStop(1, 'rgba(255,120,30,0)'); cx.fillStyle = ag; cx.fillRect(-H / 2, -H, H, H * 1.1); cx.restore(); }
    if (L) cx.scale(-1, 1); if (ct < 470 && !atk && !dead) { cx.translate(Math.sin(t / 22) * 1.2, 0); } var br = u.walk || dead ? 1 : 1 + Math.sin(t / 420 + u.x) * 0.008; cx.scale(1, br);
    var tone = ht < 90 ? '#fff' : u.stun > 0 ? '#8d93a0' : null;
    var oi = own(u) && im(u.own); if (oi) puppet(u, oi, H, t, at, ct, ht, dead, tone);
    else if (s) { var A = at >= 0 && at < 700 && im('../assets/art2/anim/' + s + '_atk.webp'); i = A || im('../assets/art2/anim/' + s + '_idle.webp'); fr = A ? Math.min(19, Math.floor(at / 35)) : Math.floor(t / 110) % 16; if (dead) cx.rotate(-Math.min(1.4, (t - u.dieT) / 300)); if (i) { cx.drawImage(i, fr * 134, 0, 134, 200, -H * 0.37, -H * 1.06, H * 0.74, H * 1.1); if (ht < 90) { cx.globalCompositeOperation = 'lighter'; cx.drawImage(i, fr * 134, 0, 134, 200, -H * 0.37, -H * 1.06, H * 0.74, H * 1.1); cx.globalCompositeOperation = 'source-over'; } } }
    else if (u.kind === 'yokai') { i = im(u.img); var w = H * (u.boss ? 0.86 : 0.62), h = w * 1.25; if (dead) cx.globalAlpha = a * cl(1 - (t - u.dieT) / 700, 0, 1); cx.save(); cx.globalCompositeOperation = 'lighter'; var yg = cx.createRadialGradient(0, -h * 0.5, 10, 0, -h * 0.5, h * 0.85); yg.addColorStop(0, 'rgba(150,50,220,.55)'); yg.addColorStop(1, 'rgba(90,10,160,0)'); cx.fillStyle = yg; cx.fillRect(-h, -h * 1.4, h * 2, h * 1.7); cx.restore(); if (i) { var ym = ghost(i), fy = Math.sin(t / 380 + u.x) * 5 - 8; cx.scale(L ? -1 : 1, 1); cx.drawImage(ym, -w / 2, -h + fy, w, h); if (ht < 90) { cx.globalCompositeOperation = 'lighter'; cx.drawImage(ym, -w / 2, -h + fy, w, h); cx.globalCompositeOperation = 'source-over'; } } }
    else {
      var P = dead ? 'down' : ht < 260 ? 'hit' : atk ? 'attack' : ct < 470 || u.cmd === 'guard' && B.phase === 'run' ? 'cast' : u.walk ? (Math.floor(t / 150) % 2 ? 'move' : 'idle') : 'idle', b = body(u); if (u.tn == null) { u.tn = 0; for (var q0 = 0; q0 < u.name.length; q0++) u.tn += u.name.charCodeAt(q0); u.tn = u.hero ? 0 : 1 + u.tn % (TINT.length - 1); }
      i = im('../assets/act/' + b + '_' + P + '.webp') || im('../assets/act/' + b + '_idle.webp'); if (i) { if (ct < 120 && !atk) cx.scale(1.03, 0.97); cx.drawImage(dye(i, tone || TINT[u.tn], !tone && u.side === 'e' && B.U[0] && body(B.U[0]) === b ? 0.32 : 0), -H * 0.375 * 1.08, -H * 1.05, H * 0.81, H * 1.08); }
    }
    cx.restore(); if (dead) return;
    var top = sy - H * (oi ? 1.16 * V7Pic.k(u.img) : 1) - 8; cx.save(); cx.globalAlpha = a; cx.font = 'bold ' + (B.sm ? 19 : 15) + 'px "Microsoft JhengHei",sans-serif'; cx.textAlign = 'left'; var st = (u.cmd === 'guard' ? '防' : '') + (u.lock > 0 ? '裝' : '') + (u.stun > 0 ? '定' : '') + (u.poison > 0 ? '毒' : '') + (u.silence > 0 ? '封' : ''), nw = cx.measureText(u.name).width, bw = Math.max(76, nw + 6), x0 = u.x - bw / 2 + (u.img ? 13 : 0);
    if (!u.clone) { cx.fillStyle = 'rgba(16,12,8,.72)'; cx.beginPath(); cx.moveTo(x0 - 16, top - 16); cx.lineTo(x0 + bw + 8, top - 16); cx.lineTo(x0 + bw, top + 14); cx.lineTo(x0 - 16, top + 14); cx.fill(); cx.fillStyle = '#fff6e0'; cx.fillText(u.name, x0 + 2, top); cx.fillStyle = '#000a'; cx.fillRect(x0 + 2, top + 5, bw - 6, 6); var hr = u.hp / u.maxhp; u.lag = u.lag == null ? hr : u.lag > hr ? Math.max(hr, u.lag - 0.012) : hr; cx.fillStyle = '#ffe9a0'; cx.fillRect(x0 + 2, top + 5, (bw - 6) * u.lag, 6); cx.fillStyle = u.side === 'a' ? '#57d07a' : hr < 0.3 ? '#ff3a24' : '#e8604f'; cx.fillRect(x0 + 2, top + 5, (bw - 6) * hr, 6); if (u.img) disc(u.img, x0 - 14, top - 1, 17, col); if (st) { cx.font = 'bold 15px "Microsoft JhengHei",sans-serif'; for (var k = 0; k < st.length; k++) { cx.fillStyle = '#7d2bb0'; cx.fillRect(x0 + bw + 10 + k * 21, top - 13, 19, 19); cx.fillStyle = '#fff'; cx.fillText(st[k], x0 + bw + 12 + k * 21, top + 2); } } }
    cx.restore();
  }
  var GH = {}; function ghost(i) { if (GH[i.src]) return GH[i.src]; var g = GH[i.src] = document.createElement('canvas'), sr = Math.min(i.width, i.height / 1.25); g.width = 280; g.height = 350; var x = g.getContext('2d'); x.drawImage(i, (i.width - sr) / 2, 0, sr, sr * 1.25, 0, 0, 280, 350); var d = x.getImageData(0, 0, 280, 350), p = d.data, k; if (p[0] > 225 && p[1] > 225 && p[2] > 225) { for (k = 0; k < p.length; k += 4) p[k + 3] = Math.min(255, (250 - Math.min(p[k], p[k + 1], p[k + 2])) * 7); x.putImageData(d, 0, 0); } x.globalCompositeOperation = 'destination-in'; var q = x.createRadialGradient(140, 160, 70, 140, 175, 178); q.addColorStop(0, '#000'); q.addColorStop(0.7, 'rgba(0,0,0,.92)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.scale(0.86, 1); x.translate(22, 0); x.fillStyle = q; x.fillRect(-40, 0, 420, 350); x.restore(); return g; }
  /* 地面上的圖形（移動圈、扇形）在壓扁過的地面座標裡畫 */
  function ground(fn) { cx.save(); cx.translate(0, Y(0)); cx.scale(1, SQ); fn(); cx.restore(); }
  function arc(u, x, y, f, col, soft) { var c = C[u.cls], w = c.arc * D2R, g = cx.createRadialGradient(x, y, c.a || 6, x, y, c.b); g.addColorStop(0, col.replace(/[\d.]+\)$/, soft ? '.02)' : '.12)')); g.addColorStop(1, col); cx.beginPath(); cx.arc(x, y, c.b, f - w, f + w); if (c.a) cx.arc(x, y, c.a, f + w, f - w, true); else cx.lineTo(x, y); cx.closePath(); cx.fillStyle = g; cx.fill(); if (!soft) { cx.lineWidth = 2; cx.strokeStyle = col.replace(/[\d.]+\)$/, '.85)'); cx.stroke(); } }
  function crescent(x, y, a, R, r, w, c) { // 刀光：一彎由粗到細的月牙
    cx.save(); cx.translate(x, y); cx.rotate(a); cx.globalCompositeOperation = 'lighter'; var e = 1 - Math.pow(1 - Math.min(1, r * 2.2), 3), s0 = -2.4, s1 = s0 + 3.6 * e, n = 18, i, q; cx.globalAlpha = cl(1.5 - r * 1.6, 0, 1); cx.shadowColor = 'rgba(' + c + ',1)'; cx.shadowBlur = 22; w *= 0.8;
    [[w, c, 0.55], [w * 0.45, '255,255,255', 0.95]].forEach(function (z) { cx.fillStyle = 'rgba(' + z[1] + ',' + z[2] + ')'; cx.beginPath(); for (i = 0; i <= n; i++) { q = s0 + (s1 - s0) * i / n; cx.lineTo(Math.cos(q) * R, Math.sin(q) * R * 0.62); } for (i = n; i >= 0; i--) { q = s0 + (s1 - s0) * i / n; var rr = R - z[0] * Math.sin(i / n * Math.PI * 0.86 + 0.1); cx.lineTo(Math.cos(q) * rr, Math.sin(q) * rr * 0.62); } cx.fill(); }); cx.restore();
  }
  function drawFx(f, t) {
    var T = f.k === 'spark' ? 420 : 620, r = (t - f.t) / T, c = f.c || '255,196,96', sy = Y(f.y), i, j; if (r >= 1) return; cx.save(); cx.lineCap = 'round';
    if (f.k === 'slash') { for (i = 0; i < Math.min(4, f.p); i++) { var rr = r * 1.35 - i * 0.11; if (rr > 0 && rr < 1) crescent(f.x, sy - 78, [-0.6, 0.7, 0.05, -1.3][i], 92 + f.p * 9, rr, 26 + f.p * 5, c); } }
    else if (f.k === 'cut') crescent(f.x, sy - 74, (f.x * 7 % 2) - 1, 74, r, 20, '170,215,255');
    else if (f.k === 'spark') { cx.globalCompositeOperation = 'lighter'; var n = 8 + f.p * 6; for (i = 0; i < n; i++) { var a = f.a + ((i * 37 % 100) / 100 - 0.5) * 2.4, v = 50 + (i * 53 % 100) * (0.6 + f.p * 0.35), x = f.x + Math.cos(a) * v * r, y = sy - 78 + Math.sin(a) * v * r * 0.7 + r * r * 60; cx.strokeStyle = 'rgba(255,' + (150 + i * 29 % 100) + ',90,' + (1 - r) + ')'; cx.lineWidth = 3 * (1 - r) + 0.5; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - Math.cos(a) * 14, y - Math.sin(a) * 10); cx.stroke(); } if (r < 0.3) { var g = cx.createRadialGradient(f.x, sy - 78, 2, f.x, sy - 78, 50 + f.p * 16); g.addColorStop(0, 'rgba(255,255,235,' + (0.9 - r * 3) + ')'); g.addColorStop(1, 'rgba(255,170,60,0)'); cx.fillStyle = g; cx.fillRect(f.x - 110, sy - 190, 220, 220); } }
    else if (f.k === 'ring' || f.k === 'aura') { cx.globalCompositeOperation = 'lighter'; var q = (f.r || 70) * (0.2 + 0.8 * (1 - Math.pow(1 - r, 3))); for (i = 0; i < 3; i++) { cx.globalAlpha = (1 - r) * (1 - i * 0.28); cx.lineWidth = (16 - i * 5) * (1 - r) + 1; cx.strokeStyle = i ? 'rgba(255,255,255,.9)' : 'rgba(' + c + ',.9)'; cx.beginPath(); cx.ellipse(f.x, sy - (f.k === 'aura' ? r * 120 - i * 26 : 0), q, q * (f.k === 'aura' ? 0.34 : SQ), 0, 0, 7); cx.stroke(); } if (f.k === 'ring') crescent(f.x, sy - 40, r * 5, q, Math.min(0.9, r), 34, c); }
    else if (f.k === 'all') { cx.globalCompositeOperation = 'lighter'; for (i = 0; i < 14; i++) { var x1 = (i * 173 + 60) % WW, y1 = 280 + i * 97 % 350, z = r * 2 - i * 0.07; if (z > 0 && z < 1) crescent(x1, y1 - 40, i * 1.7, 120, z, 28, c); } cx.fillStyle = 'rgba(255,240,200,' + 0.28 * (1 - r) + ')'; cx.fillRect(0, 0, WW, DH); }
    else if (f.k === 'line' || f.k === 'dirs') { cx.globalCompositeOperation = 'lighter'; var m = f.k === 'line' ? 1 : f.n; for (j = 0; j < m; j++) { var b = f.dir + (m > 1 ? (j - (m % 2 ? (m - 1) / 2 : 0)) * f.w * D2R : 0), e = f.r * Math.min(1, r * 2.6), s = f.r * Math.max(0, r * 1.7 - 0.7), X0 = f.x + Math.cos(b) * s, Y0 = Y(f.y + Math.sin(b) * s) - 55, X1 = f.x + Math.cos(b) * e, Y1 = Y(f.y + Math.sin(b) * e) - 55; [[34, 'rgba(' + c + ',.35)'], [16, 'rgba(' + c + ',.75)'], [6, 'rgba(255,255,255,.95)']].forEach(function (l) { cx.strokeStyle = l[1]; cx.lineWidth = l[0] * (1 - r); cx.beginPath(); cx.moveTo(X0, Y0); cx.lineTo(X1, Y1); cx.stroke(); }); } }
    else if (f.k === 'shot') { var y0 = Y(f.y + 45) - (f.gun ? 108 : 118), y2 = Y(f.y2 + 45) - 80, z1 = Math.min(1, r * 3.2), z0 = Math.max(0, z1 - (f.gun ? 0.45 : 0.16)); if (z1 < 1 || f.gun) { cx.globalAlpha = z1 < 1 ? 1 : 1 - r; cx.strokeStyle = f.gun ? 'rgba(255,240,180,.95)' : '#f2e6c8'; cx.lineWidth = f.gun ? 4 : 3; var up = function (z) { return y0 + (y2 - y0) * z - (f.gun ? 0 : Math.sin(z * Math.PI) * 26); }; cx.beginPath(); cx.moveTo(f.x + (f.x2 - f.x) * z0, up(z0)); cx.lineTo(f.x + (f.x2 - f.x) * z1, up(z1)); cx.stroke(); } if (f.gun) { var d = f.x2 > f.x ? 1 : -1; if (r < 0.2) { cx.globalCompositeOperation = 'lighter'; var gg = cx.createRadialGradient(f.x + d * 72, y0, 2, f.x + d * 72, y0, 46); gg.addColorStop(0, 'rgba(255,250,210,1)'); gg.addColorStop(1, 'rgba(255,120,20,0)'); cx.fillStyle = gg; cx.fillRect(f.x + d * 72 - 50, y0 - 50, 100, 100); cx.globalCompositeOperation = 'source-over'; } for (i = 0; i < 6; i++) { cx.globalAlpha = 0.34 * (1 - r); cx.fillStyle = '#e9e6de'; cx.beginPath(); cx.arc(f.x + d * (70 + i * 11 + r * 30), y0 - r * 34 - i * 4 % 9, 9 + r * 26, 0, 7); cx.fill(); } } }
    else if (f.k === 'smoke') { for (i = 0; i < 12; i++) { cx.globalAlpha = 0.5 * (1 - r); cx.fillStyle = i % 3 ? '#d9d8de' : '#a9a6b4'; cx.beginPath(); cx.arc(f.x + Math.cos(i * 1.9) * 58 * r, sy - 62 + Math.sin(i * 2.7) * 56 * r, 20 + r * 30, 0, 7); cx.fill(); } }
    cx.restore();
  }
  function air(t) { // 空中的落葉、雪、火星
    var M = B.o.month || 5, k = /shrine|town/.test(bgSrc()) ? 2 : M === 12 || M < 3 ? 1 : 0; if (/dojo/.test(bgSrc())) return; for (var i = 0; i < 26; i++) { var v = 16 + i % 7 * 6, y = (i * 91 + t / 1000 * v) % (DH + 40) - 20, x = (i * 157 + Math.sin(t / 900 + i) * 30 + t / 1000 * v * 0.7) % (WW + 40) - 20; if (k === 2) y = DH - y; cx.globalAlpha = k === 2 ? 0.5 + 0.4 * Math.sin(t / 150 + i) : 0.75; cx.fillStyle = k === 1 ? '#fff' : k === 2 ? '#ffb347' : M < 6 ? '#ffc9d6' : M < 9 ? '#8fae5a' : '#cf6a2c'; if (k) { cx.beginPath(); cx.arc(x, y, k === 1 ? 1.5 + i % 3 : 1.6, 0, 7); cx.fill(); } else { cx.save(); cx.translate(x, y); cx.rotate(t / 500 + i); cx.beginPath(); cx.ellipse(0, 0, 6, 2.8, 0, 0, 7); cx.fill(); cx.restore(); } } cx.globalAlpha = 1;
  }
  function frame() {
    if (!B || !cv) return; raf = requestAnimationFrame(frame); var t = now(), h = B.hero; if (!B.bg || !B.bg.ok) B.bg = paintBg(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(B.bg, 0, 0); cx.setTransform(B.rs, 0, 0, B.rs, 0, 0); var sk = B.shake && t - B.shake.t < 200 ? B.shake.p * (1 - (t - B.shake.t) / 200) : 0; if (sk) { cx.translate(Math.sin(t / 11) * sk, Math.cos(t / 13) * sk * 0.6); }
    ground(function () {
      if (B.phase !== 'run' && B.phase !== 'end') B.U.forEach(function (u) { if (u.hp > 0 && u !== h && u.side === 'e' && !(u.stun > 0) && !(u.lock > 0)) arc(u, u.x, u.y, u.f, 'rgba(235,60,40,.2)', 1); });
      if (B.phase === 'cmd' || B.phase === 'face') { var R = mvR(h), g = cx.createRadialGradient(h.x, h.y, R * 0.4, h.x, h.y, R); g.addColorStop(0, 'rgba(140,205,255,.04)'); g.addColorStop(1, 'rgba(140,205,255,.30)'); cx.beginPath(); cx.arc(h.x, h.y, R, 0, 7); cx.fillStyle = g; cx.fill(); cx.strokeStyle = 'rgba(225,243,255,.95)'; cx.lineWidth = 3; cx.setLineDash([16, 9]); cx.lineDashOffset = -t / 40; cx.stroke(); cx.setLineDash([]); }
      if (B.phase === 'cmd') { // 打得到的敵人腳下亮圈；滑鼠指到哪，就先畫出會站在哪、打到哪
        foes(h).forEach(function (v) { if (D(h, v) > mvR(h) + C[h.cls].b) return; cx.beginPath(); cx.arc(v.x, v.y, 40 + Math.sin(t / 160) * 3, 0, 7); cx.strokeStyle = v === B.over1 ? '#fff3b0' : 'rgba(255,190,60,.85)'; cx.lineWidth = v === B.over1 ? 7 : 4; cx.stroke(); });
        var q0 = B.over1 && B.over1.hp > 0 ? near2(h, B.over1) : B.mouse && D(h, B.mouse) <= mvR(h) ? { x: B.mouse.x, y: B.mouse.y, f: faceTo(h, B.mouse) } : null; if (q0) { arc(h, q0.x, q0.y, q0.f, 'rgba(255,170,40,.5)'); cx.beginPath(); cx.arc(q0.x, q0.y, 22, 0, 7); cx.strokeStyle = '#ffe27a'; cx.lineWidth = 4; cx.stroke(); } else arc(h, h.x, h.y, h.f, 'rgba(255,196,60,.34)'); } else if (B.phase === 'face') { arc(h, B.sel.x, B.sel.y, B.aim == null ? h.f : B.aim, 'rgba(255,170,40,.55)'); cx.beginPath(); cx.arc(B.sel.x, B.sel.y, 24, 0, 7); cx.strokeStyle = '#ffe27a'; cx.lineWidth = 4; cx.stroke(); }
      else if (B.phase === 'target') targets(h, B.card).forEach(function (v) { cx.beginPath(); cx.arc(v.x, v.y, 46 + Math.sin(t / 120) * 5, 0, 7); cx.strokeStyle = '#ffe27a'; cx.lineWidth = 6; cx.stroke(); });
      else if (B.phase === 'dir') { var p0 = B.card.p, nn = B.card.t === 'line' ? 1 : p0.n, rr = B.card.t === 'line' ? p0.r : C[h.cls].b + p0.r; for (var i = 0; i < nn; i++) { var aa = B.aim + (nn > 1 ? (i - (nn % 2 ? (nn - 1) / 2 : 0)) * p0.w * D2R : 0); cx.save(); cx.translate(h.x, h.y); cx.rotate(aa); var lg = cx.createLinearGradient(0, 0, rr, 0); lg.addColorStop(0, 'rgba(255,190,60,.6)'); lg.addColorStop(1, 'rgba(255,190,60,.08)'); cx.fillStyle = lg; cx.fillRect(0, -28, rr, 56); cx.restore(); } }
    });
    if (B.banner && t - B.banner.t < 520) { cx.fillStyle = 'rgba(6,4,14,.34)'; cx.fillRect(-20, -20, WW + 40, DH + 40); }
    B.U.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (u) { drawU(u, t); });
    B.fx = B.fx.filter(function (f) { return t - f.t < 620; }); B.fx.forEach(function (f) { drawFx(f, t); if (!window.V7Fxb) return; var kd = f.k === 'cut' ? 'slash' : f.k === 'slash' ? 'slash3' : f.k === 'smoke' ? 'smokebomb' : f.k === 'aura' ? 'rally' : ''; if (!kd) return; var q = (t - f.t) / 1000 / V7Fxb.dur[kd]; if (q >= 0 && q <= 1) V7Fxb.draw(cx, kd, f.x, Y(f.y) - (kd === 'rally' ? 0 : 76), 1.25, q, Math.floor(f.t) % 99991, { dir: Math.cos(f.a || 0) < 0 ? -1 : 1 }); }); air(t);
    B.pops = B.pops.filter(function (p) { return t - p.t < 1000; }); B.pops.forEach(function (p) { var r = (t - p.t) / 1000, z = (r < 0.12 ? 1.9 - r * 7.5 : 1) * (/^[-+]\d/.test(p.s) ? 1.5 : 1.1); cx.save(); cx.globalAlpha = r > 0.7 ? (1 - r) / 0.3 : 1; cx.font = '900 ' + p.z * z + 'px "Microsoft JhengHei",serif'; cx.textAlign = 'center'; cx.lineWidth = 7; cx.lineJoin = 'round'; cx.strokeStyle = 'rgba(40,8,4,.92)'; cx.strokeText(p.s, p.x, p.y + 40 - r * 44); cx.fillStyle = p.c; cx.fillText(p.s, p.x, p.y + 40 - r * 44); cx.restore(); });
    if (B.banner && B.phase !== 'end' && t - B.banner.t < 900) { // 秘技特寫：斜切一刀的橫幅
      var b = B.banner, k = (t - b.t) / 900, cw = ov.querySelector('.du-cw'), sc = WW / cv.clientWidth, vl = Math.max(0, cw.scrollLeft * sc), vw = Math.min(WW, cw.clientWidth * sc), A = b.u.side === 'a', inn = Math.min(1, k * 7), o = k > 0.72 ? (k - 0.72) / 0.28 : 0, yy = 478; cx.save(); cx.globalAlpha = 1 - o; cx.translate(vl + (A ? -1 : 1) * vw * (1 - inn) + (A ? 1 : -1) * o * 160, 0);
      cx.beginPath(); cx.moveTo(-60, yy + 34); cx.lineTo(vw + 60, yy - 34); cx.lineTo(vw + 60, yy + 122); cx.lineTo(-60, yy + 190); cx.closePath(); var bg = cx.createLinearGradient(0, 0, vw, 0); bg.addColorStop(A ? 0 : 1, A ? '#0d2747' : '#4a0f0c'); bg.addColorStop(A ? 1 : 0, A ? '#2f78c4' : '#c4382a'); cx.fillStyle = bg; cx.fill(); cx.strokeStyle = '#ffe3a0'; cx.lineWidth = 3; cx.stroke(); cx.save(); cx.clip(); cx.globalCompositeOperation = 'lighter'; for (var q = 0; q < 22; q++) { cx.fillStyle = 'rgba(255,255,255,' + (0.05 + q % 4 * 0.03) + ')'; cx.fillRect((q * 211 + t * (A ? 1.6 : -1.6)) % (vw + 400) - 200, yy - 40 + q * 11, 190, 2 + q % 3); } cx.globalCompositeOperation = 'source-over';
      var pi = im(b.u.img); if (pi) { var pw = 230, ph = pw * pi.height / pi.width; if (/troop_/.test(b.u.img)) cx.globalCompositeOperation = 'multiply'; cx.drawImage(pi, A ? 10 : vw - pw - 10, yy - 30, pw, ph); } cx.restore(); cx.font = '900 ' + Math.min(66, (vw - 270) / b.n.length) + 'px "Yu Mincho","Songti TC","Microsoft JhengHei",serif'; cx.textAlign = 'center'; cx.lineJoin = 'round'; cx.lineWidth = 10; cx.strokeStyle = '#1b0a06'; var tx = A ? 120 + vw / 2 : vw / 2 - 120; cx.strokeText(b.n, tx, yy + 100); cx.fillStyle = '#ffe9b0'; cx.fillText(b.n, tx, yy + 100); cx.restore();
    }
    if (B.phase === 'end') { cx.fillStyle = 'rgba(8,5,3,.55)'; cx.fillRect(-20, 250, WW + 40, 130); cx.font = '900 84px "Yu Mincho","Songti TC","Microsoft JhengHei",serif'; cx.textAlign = 'center'; cx.lineWidth = 10; cx.strokeStyle = '#2a0c06'; var e0 = B.over === 'win' ? '勝　利' : B.over === 'lose' ? '落　敗' : '平　手', cw2 = ov.querySelector('.du-cw'), mx = (cw2.scrollLeft + Math.min(cw2.clientWidth, cv.clientWidth) / 2) * WW / cv.clientWidth; cx.strokeText(e0, mx, 345); cx.fillStyle = B.over === 'win' ? '#ffd76a' : '#c9c4bb'; cx.fillText(e0, mx, 345); }
  }
  function css() {
    if (document.getElementById('du-css')) return; var s = document.createElement('style'); s.id = 'du-css';
    s.textContent = '#du-ov{position:fixed;inset:0;z-index:9600;background:#0d0b09;overflow:hidden;color:#f4ead6;font-family:"Microsoft JhengHei",sans-serif}#du-ov *{box-sizing:border-box}.du-w{height:100%;display:grid;grid-template-columns:minmax(0,1fr) 330px;grid-template-rows:100%}.du-l{position:relative;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;background:#0d0b09}.du-l::before{content:"";position:absolute;inset:-20px;background:var(--bg) center/cover;filter:blur(14px) brightness(.55)}.du-l{overflow:hidden}.du-cw{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden}#du-cv{display:block;max-width:100%;max-height:100%;touch-action:manipulation;cursor:pointer}.du-t{position:absolute;left:50%;top:0;transform:translateX(-50%);z-index:2;font-size:17px;font-weight:bold;padding:4px 26px 6px;background:linear-gradient(#5a1f16,#33110c);border:1px solid #c79a4a;border-top:0;border-radius:0 0 12px 12px;white-space:nowrap}.du-r{min-height:0;display:flex;flex-direction:column;background:linear-gradient(#2b2219,#17120d);border-left:2px solid #8d6d34;padding:10px;gap:8px;overflow:auto}' +
      '#du-hud{position:absolute;left:6px;right:6px;top:6px;z-index:1;display:flex;justify-content:space-between;gap:8px;pointer-events:none}.du-side{display:flex;flex-direction:column;gap:4px}.du-side.e{align-items:flex-end}.du-u{display:flex;gap:7px;background:linear-gradient(90deg,#120e0be6,#120e0b88);border:1px solid #8d6d3499;border-left:4px solid #4aa3ff;border-radius:4px;padding:3px 9px 3px 3px;width:186px}.e .du-u{border-left-color:#ff5a48}.du-u.dead{opacity:.32;filter:grayscale(1)}.du-u img{width:40px;height:44px;object-fit:cover;object-position:top;border-radius:3px}.du-u>div{flex:1;min-width:0}.du-u b{font-size:14px;white-space:nowrap}.du-u small{opacity:.8;margin-left:5px;font-size:12px}.du-hp{height:7px;background:#000a;border-radius:2px;margin:2px 0;overflow:hidden}.du-hp i{display:block;height:100%;background:linear-gradient(#8bf0a0,#2f9e50);transition:width .3s}.e .du-hp i{background:linear-gradient(#ff9a86,#c4301f)}.du-q{display:flex;gap:2px;align-items:center;font-size:12px}.du-q u{width:9px;height:9px;transform:rotate(45deg) scale(.8);background:#0009;border:1px solid #a98a4a}.du-q u.on{background:#ffd23a;box-shadow:0 0 5px #ffb400}.du-q span{margin-left:auto}' +
      '#du-bar{flex:1;min-height:0}.du-h{font-size:16px;margin-bottom:8px;line-height:1.5}.du-b{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}#du-ov button{font:inherit;font-size:16px;color:#f8eed8;background:linear-gradient(#54432e,#33281b);border:1px solid #a9843f;border-radius:5px;padding:8px 13px;cursor:pointer;box-shadow:inset 0 1px #ffffff26}#du-ov button.du-go{background:linear-gradient(#c8452c,#7a1d12);border-color:#ffd27a;font-weight:bold}#du-ov button:hover{filter:brightness(1.2)}#du-ov button:disabled{opacity:.4;cursor:default}.du-k{display:grid;grid-template-columns:1fr 1fr;gap:7px}#du-ov .du-card{position:relative;text-align:left;padding:7px 9px;background:linear-gradient(150deg,#8a2a1f,#401210);border-color:#d6a552}#du-ov .du-card.any{background:linear-gradient(150deg,#2a567d,#142a40);border-color:#7fb1d6}.du-card b{display:block;font-size:17px}.du-card i{position:absolute;right:7px;top:6px;font-style:normal;background:#ffd23a;color:#2a1c00;border-radius:50%;width:22px;height:22px;line-height:22px;text-align:center;font-weight:bold;font-size:14px}.du-card small{display:block;font-size:12.5px;line-height:1.35;opacity:.94}#du-log{font-size:14px;line-height:1.5;min-height:92px;background:#0006;border:1px solid #8d6d3455;border-radius:5px;padding:6px 9px}' +
      '.du-m{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;background:#0006}.du-m>div{background:linear-gradient(#2f261bf2,#1a140ef2);border:2px solid #a9843f;border-radius:8px;padding:18px 22px;max-width:480px;width:92%;max-height:92%;overflow:auto;box-shadow:0 10px 40px #000}.du-m h3{margin:0 0 10px;font-size:24px;color:#ffe3a0}.du-wp{display:grid;gap:6px;margin:10px 0}#du-ov .du-wp button{text-align:left}#du-ov .du-wp button.on{border-color:#ffd23a;background:#6a5426}' +
      '@media(min-width:821px) and (min-aspect-ratio:1/1) and (max-aspect-ratio:9/5){.du-cw{justify-content:flex-start;overflow-x:auto;scrollbar-width:none}.du-cw::-webkit-scrollbar{display:none}#du-cv{height:100%;width:auto;min-width:100%;max-width:none;flex:none;object-fit:cover}}@media(max-width:820px),(max-aspect-ratio:1/1){.du-w{grid-template-columns:100%;grid-template-rows:minmax(0,1fr) auto}.du-cw{justify-content:flex-start;overflow-x:auto;scrollbar-width:none}.du-cw::-webkit-scrollbar{display:none}#du-cv{height:100%;width:auto;max-width:none;flex:none}.du-r{border-left:0;border-top:2px solid #8d6d34;max-height:44dvh;height:262px;padding:8px}#du-hud{top:32px}.du-u b{font-size:13px}.du-q span{font-size:11px}.e .du-q u{display:none}.du-side{gap:3px;width:46%}.du-u{width:auto;min-width:112px;padding:2px 6px}.du-side.a .du-u{align-self:flex-start}.du-u img,.du-u small{display:none}.du-t{font-size:15px;padding:3px 18px 5px}.du-k{display:flex;overflow-x:auto;padding-bottom:4px}#du-ov .du-card{flex:0 0 138px}#du-log{min-height:0;font-size:13px;height:48px;overflow:hidden;padding:4px 8px}.du-h{margin-bottom:5px;font-size:15px}#du-ov .du-b button{padding:8px 10px;font-size:15px}#du-ov .du-b{flex-wrap:nowrap;overflow-x:auto;white-space:nowrap}#du-ov .du-b button{flex:none}}';
    document.head.appendChild(s);
  }
  function prep() {
    return new Promise(function (res) {
      var h = B.hero, W = B.o.weapons || [], i = Math.max(0, W.findIndex(function (w) { return w.on; })), d = document.createElement('div'); d.className = 'du-m'; ov.appendChild(d); cam(h.x, 1);
      function draw() {
        d.innerHTML = '<div><h3>' + esc(B.o.title || '個人戰') + '</h3>' + (B.o.say ? '<div style="margin-bottom:8px">' + esc(B.o.say) + '</div>' : '') + '<div>對手：' + B.U.filter(function (u) { return u.side === 'e'; }).map(function (u) { return esc(u.name) + '（' + C[u.cls].n + '）'; }).join('、') + '</div>' + (W.length ? '<div class="du-wp">' + W.map(function (w, j) { return '<button data-w="' + j + '" class="' + (j === i ? 'on' : '') + '">' + esc(w.name) + '　' + C[w.cls].n + '　' + C[w.cls].art + ' Lv' + w.lv + '</button>'; }).join('') + '</div><div>開戰後不能換武器。</div>' : '') + '<div class="du-b" style="margin:12px 0 0"><button data-go="1" class="du-go" style="flex:1;padding:12px;font-size:19px">開戰</button></div></div>';
      }
      draw(); d.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.w) { i = +b.dataset.w; draw(); return; } var w = W[i]; if (w) { h.cls = w.cls; h.lv = w.lv; h.atk = w.atk; h.qi = Math.ceil(qmax(h) / 2); } d.remove(); hud(); res(); };
    });
  }
  var LAST = null;
  function fight(o) {
    if (B) return Promise.resolve('flee');
    var U = o.units; B = { o: o, U: U, hero: U.filter(function (u) { return u.side === 'a'; })[0], round: 0, log: [], pops: [], fx: [], phase: 'run' }; B.hero.hero = 1;
    ['a', 'e'].forEach(function (s) { var L = U.filter(function (u) { return u.side === s; }); L.forEach(function (u, i) { u.side0 = s; u.f = s === 'a' ? 0 : Math.PI; u.qi = Math.ceil(qmax(u) / 2); var col = Math.floor(i / 4), n = Math.min(4, L.length - col * 4), off = col * 95 + (i % 2) * 62, one = U.length === 2, x = s === 'a' ? (one ? 345 : 235) - off : (one ? 655 : 765) + off, y = 355 + (i % 4 - (n - 1) / 2) * (n > 3 ? 88 : 105); u.x = x; u.y = y; place(u, x, y); }); });
    var done;
    return (async function () {
      if (!o.auto) {
        css(); ov = document.createElement('div'); ov.id = 'du-ov'; ov.innerHTML = '<div class="du-w"><div class="du-l"><div class="du-t">' + esc(o.title || '個人戰') + '</div><div id="du-hud"></div><div class="du-cw"><canvas id="du-cv"></canvas></div></div><div class="du-r"><div id="du-bar"></div><div id="du-log"></div></div></div>'; document.body.appendChild(ov); B.sm = innerWidth < 821 || innerWidth <= innerHeight; B.rs = cl((window.devicePixelRatio || 1) * (B.sm ? 0.72 : 1.15), 1, 2); $('#du-cv').width = Math.round(WW * B.rs); $('#du-cv').height = Math.round(DH * B.rs); ['idle', 'move', 'attack', 'cast', 'hit', 'down'].forEach(function (p) { U.forEach(function (u) { if (u.kind !== 'yokai' && !sheet(u)) im('../assets/act/' + body(u) + '_' + p + '.webp'); }); });
        cv = $('#du-cv'); cx = cv.getContext('2d'); B.bg = paintBg(); cv.onclick = onCv; cv.onpointermove = onMove; document.addEventListener('keydown', onKey); $('#du-bar').onclick = onBar; hud(); frame(); await prep();
      }
      while (!B.over && B.round < 60) await round(); if (!B.over) B.over = 'flee';
      var r = B.over, n = B.round; hud();
      if (!o.auto) { await wait(700); B.phase = 'end'; bar('<div class="du-h"><b>' + (r === 'win' ? '勝利' : r === 'lose' ? '落敗' : '平手') + '</b></div><div class="du-b"><button id="du-end">' + (r === 'win' ? '收刀' : '離開') + '</button></div>'); await new Promise(function (z) { done = z; $('#du-end').onclick = function (e) { e.stopPropagation(); z(); }; }); cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); ov.remove(); ov = cv = cx = null; }
      LAST = B.tr; o.hero = B.hero; B = null; o.rounds = n; return r;
    })();
  }
  window.V7Duel = { fight: fight, C: C, K: K, get busy() { return !!B; }, _dbg: { get B() { return B; }, targets: targets, okCard: okCard, cardsOf: cardsOf, get last() { return LAST; } } };
})();
