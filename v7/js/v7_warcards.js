/* v7.45 合戰特技卡（76 張）。規則類別對照公開攻略逐項重做，名稱（除通用兵法語）、文字、數值自寫。由 v7_war.js 以 V7WarCards(H) 取用。
 * 欄位：n 名、g 特技點、w 場合（f 野戰 a 攻城方 d 守城方）、t 目標、dry 雨雪不能用、sea 1 只能在水上／0 不能在水上、lead 軍團長限定、who 專屬人物、
 *   chk 用哪項能力和對方智力比、ok 會不會、need 能不能用、ai 委任時要不要用、again 用完還能再動、run 效果。
 * 目標 t：self／all 不選目標，adj 相鄰，rng 射程內，near 三格內，line 直線四格，gate 城門，foes 門前全部；tg(u) 可自訂。 */
(function () {
  'use strict';
  window.V7WarCards = function (H) {
    var T = H.T, C, strike = H.strike, hurt = H.hurt, dmg = H.dmg, pals = H.pals, foesOf = H.foesOf, live = H.live, dist = H.dist, log = H.log, gateHit = H.gateHit, foesAt = H.foesAt, units = H.units;
    function b() { return H.B; }
    function field() { return b().kind === 'field'; }
    function sk(u, k) { return H.lvOf(H.who(u.cid), k); }
    function gun(u) { return T[u.type].gun; }
    function bow(u) { return !T[u.type].gun && T[u.type].s > 0; }
    function horse(u) { return /騎馬/.test(u.type); }
    function mor(u, n) { u.mor = Math.max(1, Math.min(120, u.mor + n)); }
    function near(u, d) { return !field() || dist(u, d) === 1; }
    function clump(d) { return [d].concat(pals(d).filter(function (p) { return field() ? dist(p, d) === 1 : p.at === d.at; })); }
    function inRange(u) { return field() ? foesOf(u).filter(function (d) { return !d.st.hide && dist(u, d) <= H.rng(u); }) : foesAt(u.at, u.team); }
    function onW(u) { return field() && b().map[u.y][u.x] === 'w'; }
    function shots(u, d, n, m, o) { for (var i = 0; i < n && live(d); i++) strike(u, d, 'shot', m, Object.assign({ noback: 1, nohelp: 1 }, o)); }
    function wound(u, d, p) { if (live(d) && Math.random() < p) { d.wound = 1; ['統', '武'].forEach(function (k) { d[k] = Math.round(d[k] * 0.8); }); mor(d, -15); log('　' + d.n + '負傷！統御與武力下降。'); } }
    function through(u, d) { // 衝過敵隊，停在它背後
      if (!field()) return; var x = d.x * 2 - u.x, y = d.y * 2 - u.y; if (Math.abs(d.x - u.x) + Math.abs(d.y - u.y) === 1 && H.free(u, x, y)) { u.x = x; u.y = y; log('　' + u.n + '隊穿過敵陣！'); }
    }
    function lineOf(u, d) { // 從 u 朝 d 的方向四格
      var dx = Math.sign(d.x - u.x), dy = Math.sign(d.y - u.y); return foesOf(u).filter(function (f) { for (var i = 1; i <= 4; i++) if (f.x === u.x + dx * i && f.y === u.y + dy * i) return true; return false; });
    }
    function lineT(u) { return field() ? foesOf(u).filter(function (d) { return !d.st.hide && (d.x === u.x || d.y === u.y) && dist(u, d) <= 4; }) : foesAt(u.at, u.team); }
    function trap(u, p, big, n) { b().trap[p[0] + ',' + p[1]] = { team: u.team, m: big, n: n, seen: u.team === 'p' }; }
    function trapAt(u) { // 自己與最近敵人之間、相鄰的空地
      var f = foesOf(u).sort(function (a, c) { return dist(u, a) - dist(u, c); })[0]; if (!f) return null;
      return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(function (d) { return [u.x + d[0], u.y + d[1]]; }).filter(function (p) { return H.free(u, p[0], p[1]) && b().map[p[1]][p[0]] !== 'w' && !b().trap[p[0] + ',' + p[1]]; }).sort(function (p, q) { return Math.abs(p[0] - f.x) + Math.abs(p[1] - f.y) - Math.abs(q[0] - f.x) - Math.abs(q[1] - f.y); })[0] || null;
    }
    function legion(u, n) { units(u.team).forEach(function (p) { p.st.atk = n; p.st.def = n; p.st.mv = Math.max(p.st.mv || 0, n); }); }
    function ace(u, stat, v) { return u.cid === 'player' && u.lv + u.tac >= 8 && u[stat] >= v; } // 主角把兵法與本業練到頂，也能領悟名將的獨門特技
    function calm(p) { return p.st.confuse || p.st.craze || p.st.taunt || p.st.fix; }
    C = {
      /* 統率 */
      seigo: { n: '整軍', g: 1, w: 'fad', t: 'self', d: '重整隊伍，特技點 +3', ok: function (u) { return u.tac >= 1; }, ai: function (u) { return u.g <= 2; }, run: function (u) { u.g = Math.min(u.gmax, u.g + 3); } },
      guard: { n: '堅守', g: 2, w: 'fad', t: 'self', d: '防禦大增，2 回合', ok: function (u) { return u.統 >= 60; }, run: function (u) { u.st.def = 3; } },
      cheer: { n: '鼓舞', g: 3, w: 'fad', t: 'self', d: '本隊士氣 +20', ok: function (u) { return u.魅 >= 65; }, ai: function (u) { return u.mor < 85; }, run: function (u) { mor(u, 20); } },
      rally: { n: '激勵全軍', g: 6, w: 'fad', t: 'self', lead: 1, d: '軍團長限定：全軍士氣 +15', ok: function (u) { return u.統 >= 75 && u.魅 >= 60; }, run: function (u) { units(u.team).forEach(function (p) { mor(p, 15); }); } },
      fierce: { n: '奮戰', g: 3, w: 'fad', t: 'self', d: '本隊攻擊 +25%，3 回合', ok: function (u) { return u.武 >= 65; }, run: function (u) { u.st.atk = 4; } },
      heal: { n: '鎮定', g: 3, w: 'f', t: 'self', d: '解除相鄰友軍的混亂、錯亂、激怒、定身', ok: function (u) { return u.tac >= 2; }, need: function (u) { return pals(u).some(function (p) { return dist(p, u) === 1 && calm(p); }); }, run: function (u) { pals(u).forEach(function (p) { if (dist(p, u) === 1) ['confuse', 'craze', 'taunt', 'fix'].forEach(function (k) { delete p.st[k]; }); }); } },
      swift: { n: '神速', g: 4, w: 'f', t: 'self', again: 1, d: '移動力 +2，持續 3 回合，並可再移動一次', ok: function (u) { return u.統 >= 75 && u.tac >= 2; }, ai: function () { return false; }, run: function (u) { u.st.mv2 = 4; u.moved = 0; } },
      all: { n: '疾風之陣', g: 8, w: 'fad', t: 'self', lead: 1, d: '軍團長限定：全軍攻防提升、移動 +1，3 回合', ok: function (u) { return u.統 >= 85 && u.tac >= 3; }, run: function (u) { legion(u, 4); } },
      double: { n: '影武者', g: 5, w: 'f', t: 'self', lead: 1, d: '軍團長限定：讓兵最多的友軍得到軍團長的能力', ok: function (u) { return u.統 >= 80 && u.智 >= 70; }, need: function (u) { return pals(u).some(function (p) { return !p.dbl; }); }, run: function (u) { var p = pals(u).filter(function (p) { return !p.dbl; }).sort(function (a, c) { return c.sol - a.sol; })[0]; p.dbl = 1; ['統', '武', '智'].forEach(function (k) { p[k] = Math.max(p[k], u[k]); }); log('　' + p.n + '隊打起了' + u.n + '的旗號。'); } },
      feast: { n: '陣中宴', g: 3, w: 'ad', t: 'self', lead: 1, d: '軍團長限定：花 300 貫辦酒宴，全軍士氣 +20', ok: function (u) { return u.魅 >= 60; }, need: function (u) { return u.team === 'e' || H.gold() >= 300; }, ai: function (u) { return u.team === 'e' && u.mor < 70; }, run: function (u) { if (u.team === 'p') H.pay(300); units(u.team).forEach(function (p) { mor(p, 20); }); } },
      refill: { n: '補充兵員', g: 4, w: 'ad', t: 'self', d: '收攏傷兵，補回折損的兩成', ok: function (u) { return u.統 >= 65; }, ai: function (u) { return u.sol < u.max * 0.6; }, run: function (u) { u.sol += Math.round((u.max - u.sol) * 0.2); } },
      /* 近戰 */
      charge: { n: '騎馬突擊', g: 3, w: 'f', t: 'adj', sea: 0, d: '×1.8，衝過敵陣，不受反擊', ok: function (u) { return horse(u) && u.lv >= 1; }, run: function (u, d) { strike(u, d, 'hit', 1.8, { n: '騎馬突擊', noback: 1 }); through(u, d); } },
      redc: { n: '赤甲突擊', g: 4, w: 'f', t: 'adj', sea: 0, d: '×2.3，衝過敵陣，不受反擊', ok: function (u) { return horse(u) && u.lv >= 4 && u.武 >= 80; }, run: function (u, d) { strike(u, d, 'hit', 2.3, { n: '赤甲突擊', noback: 1 }); through(u, d); } },
      ridef: { n: '騎射突擊', g: 5, w: 'f', t: 'adj', sea: 0, dry: 1, d: '先開火，再衝殺兩次', ok: function (u) { return u.type === '騎馬鐵砲'; }, run: function (u, d) { shots(u, d, 1, 1, { n: '騎射突擊' }); for (var i = 0; i < 2 && live(d); i++) strike(u, d, 'hit', 1, { n: '騎射突擊', noback: 1, nohelp: 1 }); through(u, d); } },
      breakt: { n: '強行突破', g: 5, w: 'f', t: 'adj', d: '連攻三次後穿過敵陣', ok: function (u) { return u.武 >= 80 && u.tac >= 3; }, run: function (u, d) { for (var i = 0; i < 3 && live(d); i++) strike(u, d, 'hit', 0.85, { n: '強行突破', noback: 1, nohelp: 1 }); through(u, d); } },
      link: { n: '連攜', g: 4, w: 'f', t: 'adj', d: '和一支貼著同一敵軍的友軍一起進攻', ok: function (u) { return u.tac >= 2; }, run: function (u, d) { strike(u, d, 'hit', 1.2, { n: '連攜', nohelp: 1 }); var p = pals(u).filter(function (p) { return dist(p, d) === 1 && !p.st.confuse; })[0]; if (p && live(d)) strike(p, d, 'hit', 1.2, { n: '連攜', noback: 1, nohelp: 1 }); } },
      swarm: { n: '全軍圍攻', g: 6, w: 'f', t: 'adj', d: '貼著目標的友軍全部一起進攻', ok: function (u) { return u.統 >= 75 && u.tac >= 3; }, ai: function (u, d) { return pals(u).filter(function (p) { return dist(p, d) === 1; }).length >= 2; }, run: function (u, d) { [u].concat(pals(u)).forEach(function (p) { if (live(d) && dist(p, d) === 1 && !p.st.confuse) strike(p, d, 'hit', 1.1, { n: '圍攻', noback: 1, nohelp: 1 }); }); } },
      wheel: { n: '車懸', g: 5, w: 'f', t: 'adj', d: '和前面的友軍換位，奇襲敵隊 ×2.5', tg: function (u) { return foesOf(u).filter(function (d) { return !d.st.hide && pals(u).some(function (p) { return dist(p, u) === 1 && dist(p, d) === 1; }); }); }, ok: function (u) { return u.tac >= 4 && u.武 >= 70; }, run: function (u, d) { var p = pals(u).filter(function (p) { return dist(p, u) === 1 && dist(p, d) === 1; })[0], x = u.x, y = u.y; u.x = p.x; u.y = p.y; p.x = x; p.y = y; strike(u, d, 'hit', 2.5, { n: '車懸', noback: 1 }); } },
      lure: { n: '釣野伏', g: 5, w: 'f', t: 'adj', d: '打一下就退兩步，把敵隊引進包圍', ok: function (u) { return u.智 >= 70 && u.tac >= 3; }, need: function (u) { return foesOf(u).some(function (d) { return back(u, d); }); }, tg: function (u) { return foesOf(u).filter(function (d) { return dist(u, d) === 1 && back(u, d); }); }, run: function (u, d) { var q = back(u, d), ox = u.x, oy = u.y; strike(u, d, 'hit', 0.8, { n: '釣野伏', noback: 1, nohelp: 1 }); u.x = q[0]; u.y = q[1]; if (!live(d)) return; d.x = ox; d.y = oy; log('　' + d.n + '隊追了上來！'); pals(u).concat([u]).forEach(function (p) { if (live(d) && (dist(p, d) === 1)) strike(p, d, 'hit', 0.9, { n: '伏擊', noback: 1, nohelp: 1 }); }); } },
      hero: { n: '豪傑一擊', g: 3, w: 'f', t: 'adj', who: '前田慶次', d: '武力越高越痛，可能擊傷敵將', ok: function (u) { return ace(u, '武', 95); }, run: function (u, d) { strike(u, d, 'hit', 1.1 + u.武 / 100, { n: '豪傑一擊', noback: 1 }); wound(u, d, 0.35); } },
      /* 射擊 */
      fireb: { n: '火矢', g: 2, w: 'fad', t: 'rng', dry: 1, fire: 1, d: '弓箭 ×1.5，額外打擊士氣', ok: function (u) { return bow(u) && u.bow >= 1; }, run: function (u, d) { strike(u, d, 'shot', 1.5, { n: '火矢', mor: 5, fire: 1 }); } },
      strong: { n: '強弓', g: 3, w: 'fad', t: 'rng', d: '弓箭 ×2', ok: function (u) { return bow(u) && u.bow >= 2; }, run: function (u, d) { strike(u, d, 'shot', 2, { n: '強弓', noback: 1 }); } },
      rainb: { n: '連珠箭', g: 4, w: 'fad', t: 'rng', d: '連續放箭 3 次', ok: function (u) { return bow(u) && u.bow >= 3; }, run: function (u, d) { shots(u, d, 3, 0.95, { n: '連珠箭' }); } },
      bowall: { n: '亂箭', g: 5, w: 'fad', t: 'all', d: '野戰射遍射程內敵軍；攻城連射 4 次', ok: function (u) { return bow(u) && u.bow >= 4; }, need: function (u) { return inRange(u).length; }, run: function (u) { var L = inRange(u); if (field()) L.forEach(function (d) { shots(u, d, 1, 1.2, { n: '亂箭' }); }); else for (var i = 0; i < 4; i++) { var d = L.filter(live)[0]; if (d) shots(u, d, 1, 0.85, { n: '亂箭' }); } } },
      quick: { n: '早合', g: 2, w: 'fad', t: 'rng', dry: 1, d: '連續射擊 2 次', ok: function (u) { return gun(u) && u.gun >= 1; }, run: function (u, d) { shots(u, d, 2, 0.8, { n: '早合' }); } },
      three: { n: '三段擊', g: 4, w: 'fad', t: 'rng', dry: 1, d: '輪番射擊 3 次', ok: function (u) { return gun(u) && u.gun >= 2; }, run: function (u, d) { shots(u, d, 3, 0.8, { n: '三段擊' }); } },
      longg: { n: '組擊', g: 3, w: 'f', t: 'self', again: 1, dry: 1, d: '兩人一組架槍：射程 +1，持續數回合', ok: function (u) { return gun(u) && u.gun >= 2 && u.tac >= 1; }, ai: function (u) { return !u.st.rng; }, run: function (u) { u.st.rng = 2 + u.tac; } },
      snipe: { n: '狙擊', g: 5, w: 'fad', t: 'rng', dry: 1, d: '瞄準大將：士氣 −20，可能擊傷', ok: function (u) { return gun(u) && u.gun >= 3; }, run: function (u, d) { strike(u, d, 'shot', 0.8, { n: '狙擊', mor: 20, noback: 1, nohelp: 1 }); wound(u, d, 0.3 + u.gun * 0.05); } },
      spray: { n: '鐵砲亂射', g: 5, w: 'f', t: 'all', dry: 1, d: '射遍射程內全部敵軍', ok: function (u) { return gun(u) && u.gun >= 4; }, need: function (u) { return inRange(u).length; }, ai: function (u) { return inRange(u).length > 1; }, run: function (u) { inRange(u).forEach(function (d) { shots(u, d, 1, 1.2, { n: '亂射' }); }); } },
      four: { n: '釣瓶擊', g: 5, w: 'ad', t: 'rng', dry: 1, d: '毫不停歇連射 4 次', ok: function (u) { return gun(u) && u.gun >= 4; }, run: function (u, d) { shots(u, d, 4, 0.8, { n: '釣瓶擊' }); } },
      volley: { n: '齊射號令', g: 6, w: 'f', t: 'rng', d: '射得到目標的友軍全部一起開火放箭', ok: function (u) { return T[u.type].s && u.統 >= 75 && Math.max(u.gun, u.bow) >= 3; }, ai: function (u, d) { return pals(u).some(function (p) { return H.can(p) && dist(p, d) <= H.rng(p); }); }, run: function (u, d) { [u].concat(pals(u)).forEach(function (p) { if (live(d) && H.can(p) && !p.st.confuse && dist(p, d) <= H.rng(p)) shots(p, d, 1, 1.1, { n: '齊射' }); }); } },
      rainy: { n: '雨覆', g: 4, w: 'fad', t: 'self', again: 1, d: '蓋住火門：雨雪中也能開火，數回合', ok: function (u) { return gun(u) && u.gun >= 3; }, need: function (u) { return H.wet() && !u.st.rain; }, run: function (u) { u.st.rain = 3 + u.gun; } },
      mark: { n: '百步穿楊', g: 4, w: 'fad', t: 'rng', who: '雜賀孫市', d: '野戰 ×2.2；攻城連射 5 次。雨雪無阻', ok: function (u) { return ace(u, '武', 85) && T[u.type].s && Math.max(u.gun, u.bow) >= 5; }, any: 1, run: function (u, d) { if (field()) strike(u, d, 'shot', 2.2, { n: '百步穿楊', noback: 1 }); else shots(u, d, 5, 0.75, { n: '百步穿楊' }); } },
      /* 心戰與計略 */
      jeer: { n: '罵陣', g: 2, w: 'fad', t: 'adj', chk: '魅', d: '敵隊士氣 −12', ok: function (u) { return u.武 >= 50 && u.智 < 75; }, run: function (u, d) { mor(d, -12); } },
      taunt: { n: '挑釁', g: 3, w: 'fa', t: 'near', chk: '魅', d: '讓敵隊失去理智，追著自己打', ok: function (u) { return u.魅 >= 55 || u.智 >= 70; }, run: function (u, d) { d.st.taunt = 2; d.by = u.id; delete d.st.fort; } },
      scare: { n: '恫嚇', g: 4, w: 'fad', t: 'adj', chk: '武', d: '敵隊士氣 −20', ok: function (u) { return u.武 >= 80; }, run: function (u, d) { mor(d, -20); } },
      fear: { n: '威壓', g: 5, w: 'fad', t: 'near', d: '目標和它旁邊的敵軍士氣 −15', ok: function (u) { return u.統 >= 85; }, run: function (u, d) { clump(d).forEach(function (e) { mor(e, -15); }); } },
      plot: { n: '鬼謀', g: 5, w: 'fad', t: 'near', chk: '智', d: '看穿弱點，敵隊士氣 −28', ok: function (u) { return u.智 >= 85; }, run: function (u, d) { mor(d, -28); } },
      confuse: { n: '擾亂', g: 4, w: 'fad', t: 'near', chk: '智', d: '敵隊混亂，2 回合不能行動', ok: function (u) { return u.智 >= 70; }, run: function (u, d) { d.st.confuse = 2; delete d.st.fort; } },
      fakenews: { n: '假情報', g: 4, w: 'ad', t: 'foe1', chk: '智', d: '讓敵隊誤信軍令，離開城門', ok: function (u) { return u.智 >= 65; }, run: function (u, d) { delete d.st.fort; if (d.team !== b().atk && d.at !== b().gates.length - 1) { d.at = b().gates.length - 1; log('　' + d.n + '隊匆匆撤回本丸。'); } else d.st.confuse = 2; } },
      buy: { n: '收買', g: 4, w: 'f', t: 'adj', chk: '魅', d: '花 200 貫，把同兵種敵隊的四分之一拉過來', tg: function (u) { return foesOf(u).filter(function (d) { return dist(u, d) === 1 && d.type === u.type && !d.st.hide; }); }, ok: function (u) { return u.魅 >= 65 && u.智 >= 60; }, need: function (u) { return u.team === 'e' || H.gold() >= 200; }, ai: function (u) { return u.team === 'e'; }, run: function (u, d) { if (u.team === 'p') H.pay(200); var n = Math.round(d.sol * 0.25); d.sol -= n; u.sol += n; u.max = Math.max(u.max, u.sol); mor(d, -8); log('　' + n + ' 人投了過來。'); } },
      hide: { n: '伏兵', g: 2, w: 'f', t: 'self', d: '在森林或山中隱身，下一擊 ×1.6', need: function (u) { return /[fm]/.test(b().map[u.y][u.x]) && !foesOf(u).some(function (d) { return dist(u, d) <= 1; }); }, ok: function (u) { return /足輕|忍者/.test(u.type) && u.tac >= 1; }, ai: function () { return Math.random() < 0.2; }, run: function (u) { u.st.hide = 9; } },
      /* 忍術 */
      mist: { n: '霧隱', g: 5, w: 'f', t: 'self', d: '到處都能隱身，移動 +1，出手才現形', ok: function (u) { return u.nin >= 3; }, ai: function () { return Math.random() < 0.2; }, run: function (u) { u.st.hide = 9; u.st.mv = 5; } },
      ghostf: { n: '飛腳', g: 5, w: 'f', t: 'self', again: 1, d: '移動力 +3，持續 3 回合，並可再移動一次', ok: function (u) { return u.nin >= 4; }, ai: function () { return false; }, run: function (u) { u.st.mv3 = 4; u.moved = 0; } },
      pit: { n: '陷坑', g: 3, w: 'f', t: 'self', sea: 0, d: '在身旁挖坑，敵軍踩到就受傷停下', ok: function (u) { return u.nin >= 1 || u.智 >= 75; }, need: trapAt, run: function (u) { trap(u, trapAt(u), 0.14, '陷坑'); } },
      abyss: { n: '奈落', g: 5, w: 'f', t: 'self', sea: 0, d: '更深、底下插著竹槍的陷坑', ok: function (u) { return u.nin >= 4; }, need: trapAt, run: function (u) { trap(u, trapAt(u), 0.28, '奈落'); } },
      eye: { n: '千里眼', g: 4, w: 'f', t: 'self', again: 1, d: '看破全場的伏兵與陷坑', ok: function (u) { return u.nin >= 2 || u.智 >= 85; }, need: function (u) { return foesOf(u).some(function (d) { return d.st.hide; }) || Object.keys(b().trap).some(function (k) { return b().trap[k].team !== u.team; }); }, run: function (u) { foesOf(u).forEach(function (d) { delete d.st.hide; }); Object.keys(b().trap).forEach(function (k) { if (b().trap[k].team !== u.team) delete b().trap[k]; }); } },
      nullc: { n: '破招', g: 5, w: 'f', t: 'near', chk: '智', d: '消掉敵隊身上的強化，特技點歸零', ok: function (u) { return u.nin >= 3 || u.智 >= 90; }, run: function (u, d) { ['atk', 'def', 'mv', 'mv2', 'mv3', 'rng', 'rain', 'hide'].forEach(function (k) { delete d.st[k]; }); d.g = 0; } },
      craze: { n: '離間', g: 5, w: 'f', t: 'near', chk: '智', d: '敵隊錯亂，可能攻擊自己人', ok: function (u) { return u.智 >= 85 || u.nin >= 3; }, run: function (u, d) { d.st.craze = 2; } },
      infight: { n: '同士討', g: 5, w: 'f', t: 'near', chk: '智', d: '讓兩支相鄰的敵隊互相廝殺', tg: function (u) { return foesOf(u).filter(function (d) { return dist(u, d) <= 3 && !d.st.hide && pals(d).some(function (p) { return dist(p, d) === 1; }); }); }, ok: function (u) { return u.nin >= 4 || u.智 >= 92; }, run: function (u, d) { var p = pals(d).filter(function (p) { return dist(p, d) === 1; })[0]; strike(d, p, 'hit', 1, { n: '同士討', nohelp: 1, noback: 1 }); if (live(p) && live(d)) strike(p, d, 'hit', 1, { n: '同士討', nohelp: 1, noback: 1 }); } },
      maze: { n: '幻惑', g: 5, w: 'f', t: 'near', chk: '智', d: '目標和旁邊的敵軍一起混亂', ok: function (u) { return u.nin >= 5 || u.智 >= 94; }, run: function (u, d) { clump(d).forEach(function (e) { e.st.confuse = 2; }); } },
      kill: { n: '暗刺', g: 5, w: 'fad', t: 'near', chk: '武', d: '派刺客擊傷敵將，統御武力下降', ok: function (u) { return u.nin >= 3; }, run: function (u, d) { wound(u, d, 1); } },
      bomb: { n: '雷火', g: 5, w: 'fad', t: 'near', dry: 1, fire: 1, d: '炸目標 ×1.6，波及旁邊的敵軍', ok: function (u) { return u.nin >= 4 || u.gun >= 5; }, run: function (u, d) { blast(u, d, 1.6, '雷火'); } },
      blaze: { n: '紅蓮', g: 5, w: 'f', t: 'line', sea: 0, dry: 1, fire: 1, tg: lineT, d: '直線四格燒過去', ok: function (u) { return u.nin >= 5 || u.智 >= 90; }, run: function (u, d) { lineOf(u, d).forEach(function (e) { log('　火舌捲向' + e.n + '隊，折損 ' + hurt(e, dmg(u, e, 'hit', 1.3 * H.windF(u, e, 1)), u, 6) + '。'); }); } },
      /* 水戰 */
      fastship: { n: '順風帆', g: 3, w: 'f', t: 'self', sea: 1, again: 1, d: '移動力 +1，數回合', ok: function (u) { return sk(u, '水軍') >= 1; }, ai: function (u) { return !u.st.mv; }, run: function (u) { u.st.mv = 5; } },
      lotus: { n: '群帆之陣', g: 8, w: 'f', t: 'self', lead: 1, sea: 1, d: '軍團長限定：全軍攻防提升、移動 +1', ok: function (u) { return sk(u, '水軍') >= 4; }, run: function (u) { legion(u, 4); } },
      anchor: { n: '纏索', g: 5, w: 'f', t: 'near', chk: '智', d: '水上的敵隊動彈不得，2 回合', tg: function (u) { return foesOf(u).filter(function (d) { return onW(d) && dist(u, d) <= 3; }); }, ok: function (u) { return sk(u, '水軍') >= 2 || u.nin >= 3; }, run: function (u, d) { d.st.fix = 3; } },
      ramship: { n: '撞船', g: 5, w: 'f', t: 'adj', sea: 1, d: '先射再撞，穿過敵船', tg: function (u) { return foesOf(u).filter(function (d) { return onW(d) && dist(u, d) === 1; }); }, ok: function (u) { return sk(u, '水軍') >= 3; }, run: function (u, d) { if (H.can(u)) shots(u, d, 1, 0.8, { n: '撞船' }); if (live(d)) strike(u, d, 'hit', 1.4, { n: '撞船', noback: 1 }); through(u, d); } },
      leak: { n: '鑿船', g: 5, w: 'f', t: 'adj', d: '讓水上的敵隊進水，士氣 −25', tg: function (u) { return foesOf(u).filter(function (d) { return onW(d) && dist(u, d) === 1; }); }, ok: function (u) { return sk(u, '水軍') >= 2 || u.nin >= 4; }, run: function (u, d) { mor(d, -25); log('　' + d.n + '隊的船艙進水了！'); } },
      pot: { n: '焙烙', g: 5, w: 'fad', t: 'adj', dry: 1, fire: 1, d: '擲出火藥壺 ×2.5', ok: function (u) { return sk(u, '水軍') >= 3 || u.nin >= 5; }, run: function (u, d) { strike(u, d, 'hit', 2.5, { n: '焙烙', noback: 1, fire: 1 }); } },
      /* 攻城 */
      ram: { n: '力攻', g: 2, w: 'a', t: 'gate', d: '城門傷害 ×1.5', ok: function () { return true; }, run: function (u, g) { gateHit(u, g, 1.5, '力攻'); } },
      burn: { n: '火攻', g: 3, w: 'a', t: 'gate', dry: 1, d: '城門傷害 ×2', ok: function (u) { return u.智 >= 55; }, run: function (u, g) { gateHit(u, g, 2, '火攻'); } },
      dig: { n: '掘地道', g: 5, w: 'a', t: 'gate', d: '從地下挖過去：城門傷害 ×3.5，不受死守影響', ok: function (u) { return u.智 >= 72 || sk(u, '開墾') >= 3; }, run: function (u, g) { gateHit(u, g, 3.5, '掘地道', 1); } },
      boom: { n: '爆破城門', g: 5, w: 'a', t: 'gate', dry: 1, d: '城門傷害 ×4', ok: function (u) { return u.gun >= 3 || u.nin >= 3; }, run: function (u, g) { gateHit(u, g, 4, '爆破', 1); } },
      oil: { n: '熱湯', g: 2, w: 'd', t: 'foes', d: '潑向門前全部敵軍', ok: function () { return true; }, run: function (u) { foesAt(u.at, u.team).forEach(function (d) { log('　' + d.n + '隊被燙得哇哇叫，折損 ' + hurt(d, dmg(u, d, 'hit', 0.42), u) + '。'); }); } },
      rock: { n: '落石', g: 4, w: 'd', t: 'foes', d: '重創門前全部敵軍', ok: function (u) { return u.統 >= 60; }, run: function (u) { foesAt(u.at, u.team).forEach(function (d) { log('　落石砸進' + d.n + '隊，折損 ' + hurt(d, dmg(u, d, 'hit', 0.85), u) + '。'); }); } },
      mend: { n: '緊急修繕', g: 5, w: 'd', t: 'self', d: '城門耐久回復三成', ok: function (u) { return u.智 >= 60; }, need: gateHurt, ai: function (u) { var g = b().gates[u.at]; return g.hp < g.max * 0.7; }, run: function (u) { fix(u, 0.3); } },
      /* 名將獨門（主角練到頂也能領悟） */
      vaisr: { n: '軍神之旗', g: 7, w: 'fad', t: 'self', lead: 1, who: '上杉謙信', d: '全軍攻擊提升 3 回合、士氣 +15', ok: function (u) { return ace(u, '統', 97); }, run: function (u) { units(u.team).forEach(function (p) { p.st.atk = 4; mor(p, 15); }); } },
      gourd: { n: '金葫蘆', g: 1, w: 'fad', t: 'self', who: '豐臣秀吉', d: '特技點全滿（一戰一次）', ok: function (u) { return ace(u, '魅', 97); }, need: function (u) { return !u.gourd; }, ai: function (u) { return u.g <= 2; }, run: function (u) { u.gourd = 1; u.g = u.gmax; } },
      coins: { n: '六連錢', g: 4, w: 'd', t: 'self', who: '真田昌幸', d: '守城時補回兵員並修繕城門', ok: function (u) { return ace(u, '智', 96); }, run: function (u) { u.sol += Math.round((u.max - u.sol) * 0.25); fix(u, 0.2); } },
      mikawa: { n: '三河魂', g: 6, w: 'fad', t: 'self', lead: 1, who: '德川家康', d: '本隊士氣 +30，敵軍全體士氣 −8', ok: function (u) { return ace(u, '政', 97); }, run: function (u) { mor(u, 30); foesOf(u).forEach(function (d) { mor(d, -8); }); } },
      lion: { n: '獅子奮迅', g: 7, w: 'a', t: 'gate', dry: 1, who: '真田幸村', d: '城門傷害 ×7，有機會一擊破門', ok: function (u) { return ace(u, '武', 97); }, run: function (u, g) { gateHit(u, g, Math.random() < 0.15 ? 99 : 7, '獅子奮迅', 1); } },
      arrows: { n: '同心三矢', g: 3, w: 'fad', t: 'self', who: '毛利元就', d: '攻防提升；連用三次，移動力或射擊再加強', ok: function (u) { return ace(u, '智', 98); }, run: function (u) { u.st.atk = 5; u.st.def = 5; u.one = (u.one || 0) + 1; if (u.one >= 2) { u.st.mv2 = 5; u.st.rng = 5; } } },
      thunder: { n: '雷神', g: 3, w: 'fad', t: 'line', who: '立花道雪', tg: lineT, d: '直線四格落雷；雨雪中加倍', ok: function (u) { return ace(u, '統', 95) && u.武 >= 90; }, run: function (u, d) { (field() ? lineOf(u, d) : foesAt(u.at, u.team)).forEach(function (e) { log('　雷光劈進' + e.n + '隊，折損 ' + hurt(e, dmg(u, e, 'hit', H.wet() ? 1.8 : 0.9), u) + '。'); }); } },
      awe: { n: '威風堂堂', g: 3, w: 'f', t: 'adj', who: '本多忠勝', d: '敵兵望風來投：拉走同兵種敵隊兩成', tg: function (u) { return foesOf(u).filter(function (d) { return dist(u, d) === 1 && d.type === u.type && !d.st.hide; }); }, ok: function (u) { return ace(u, '魅', 95); }, run: function (u, d) { var n = Math.round(d.sol * 0.2); d.sol -= n; u.sol += n; u.max = Math.max(u.max, u.sol); log('　' + n + ' 人倒戈來投。'); } },
      schemer: { n: '算無遺策', g: 8, w: 'fad', t: 'all', who: '黑田官兵衛|竹中半兵衛', d: '射程與三格內全部敵軍受重創', ok: function (u) { return ace(u, '智', 99); }, need: function (u) { return wide(u).length; }, run: function (u) { wide(u).forEach(function (d) { log('　' + d.n + '隊落入算計，折損 ' + hurt(d, dmg(u, d, 'hit', 1.6), u, 8) + '。'); }); } },
      bless: { n: '加護', g: 3, w: 'fad', t: 'self', who: '織田信長|武田信玄', d: '友軍的特技點 +4', ok: function (u) { return ace(u, '統', 99); }, need: function (u) { return pals(u).length; }, run: function (u) { pals(u).forEach(function (p) { p.g = Math.min(p.gmax, p.g + 4); }); } }
    };
    function wide(u) { return field() ? foesOf(u).filter(function (d) { return dist(u, d) <= Math.max(3, H.rng(u)); }) : foesAt(u.at, u.team); }
    function gateHurt(u) { var g = b().gates[u.at]; return g.hp > 0 && g.hp < g.max; }
    function fix(u, p) { var g = b().gates[u.at]; if (g.hp > 0) g.hp = Math.min(g.max, g.hp + Math.round(g.max * p)); }
    function back(u, d) { var x = u.x - d.x, y = u.y - d.y; if (Math.abs(x) + Math.abs(y) !== 1) return null; var a = [u.x + x, u.y + y], c = [u.x + 2 * x, u.y + 2 * y]; return H.free(u, a[0], a[1]) ? (H.free(u, c[0], c[1]) ? c : a) : null; }
    function blast(u, d, m, n) { var L = clump(d); L.forEach(function (e, i) { log('　' + n + '炸開，' + e.n + '隊折損 ' + hurt(e, dmg(u, e, 'hit', (i ? 0.5 : 1) * m * (field() ? H.windF(u, e, 1) : 1)), u, 4) + '。'); }); }
    return C;
  };
})();
