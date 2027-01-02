/* v7.42 合戰：軍議 → 野戰 → 圍城 → 戰後。規則與文字皆自寫。
 * 好玩的核心：仗在開打前就贏了一半。兵從哪來、糧能撐幾天、先摸清敵情還是搶時間、策反誰、帶哪些人，都要錢和日子；
 *   野戰的傷亡會帶進攻城，圍城時拿自己的糧草賭對方先撐不住；打完之後怎麼處置俘虜、怎麼論功，決定下一仗有誰跟你。
 * 狀態：flags.camp（一場合戰的全部資料，可存檔）、flags.dead={人物id:1}（被斬首者，V7Kuni.syncDead 讓他們不再出現）。
 * 戰鬥由 v7_war.js（V7War.battle）進行，結果用原本的 v7siege 事件通知領地、外交、主命、行軍各模組。 */
(function () {
  'use strict';
  var G, R, ov = null, note = '';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function K() { return V7Kuni.K; }
  function chr(id) { return G.getCharacterById(id); }
  function ab(k) { var s = G.state; return (s.abil && s.abil[k]) || 40; }
  function sk(k) { var s = G.state; return ((s.skills && s.skills[k]) || 0) / 20; }
  function up(k, n) { var s = G.state; if (s.abil && s.abil[k] != null) s.abil[k] = clamp(s.abil[k] + n, 0, 100); }
  function fame(n) { G.state.stats.名望 = clamp(G.state.stats.名望 + n, 0, 100); }
  function aff(id, n) { var s = G.state; if (!s.affinity) s.affinity = {}; s.affinity[id] = clamp((s.affinity[id] || 0) + n, 0, 100); }
  function camp() { return G.state.flags.camp; }
  function nameOf(id) { return id === 'player' ? V7Hero.name() : (chr(id) || {}).name || '？'; }
  function face(id) { return id === 'player' ? V7Hero.img() : V7Axis.face(id); }
  function stat(id, k) { return id === 'player' ? ab(k) : ((chr(id) || {})[k] || 50) + (k === '武力' ? V7Hako.bu(id) : 0); }
  function lands(f) { return K().kuni.filter(function (q) { return V7Kuni.owner(G.state, q.i) === f; }).length; }
  function fn(f) { return f === -1 ? '你' : (K().fac[f] || {}).n || '敵軍'; }
  function sum(L) { return L.reduce(function (t, x) { return t + (x.sol || 0); }, 0); }
  function pct(p) { return '把握 ' + Math.round(p * 100) + '%'; }
  function say(C, t) { C.log.unshift(t); C.log.length = Math.min(C.log.length, 8); }
  function pass(n) { G.advanceDays(n); var C = camp(); if (C) C.day += n; }

  /* ================= 出陣準備 ================= */
  function lv(id, k) { var t = id === 'player' ? G.state.skills || {} : (chr(id) || {}).技藝熟練 || {}; return Math.floor((t[k] || 0) / 20); }
  function types(id) { return Object.keys(V7War.T).filter(function (t) { return V7War.T[t].ship ? false : t === '騎馬鐵砲' ? lv(id, '馬術') >= 3 && lv(id, '砲術') >= 3 : t === '忍者' ? lv(id, '忍術') >= 2 : true; }); }
  function open(k, role, foe, arm, cut, sub) {
    var s = G.state, C = s.flags.camp; if (C && !C.done) { show(); return; }
    var me = V7Kuni.myFac(s), own = V7Kuni.owner(s, k), ef = role === 'def' ? foe : own, lv = V7Axis.cmdRank(s), lord = (s.career && s.career.rankLevel >= 1);
    var lent = lord ? 300 + lv * 150 + (role === 'def' ? 200 : 0) : 0, eg = V7Kuni.troops(s, k, 8, ef);
    var n = clamp(2 + Math.floor(lands(ef) / 2) + (V7Kuni.capital(s, ef) === k ? 1 : 0), 2, 5); eg = eg.slice(0, n);
    var tot = 550 + eg.length * 230 + Math.min(900, lands(ef) * 70);
    C = s.flags.camp = { k: k, role: role, foe: ef, own: own, arm: arm || null, st: 'plan', cut: cut ? 1 : 0, sub: sub ? +sub : 0, flank: role === 'atk' && !sub ? V7Land.sub(s, k) : 0, day: 0, lent: lent, men: { own: 0, hire: 0 }, food: Math.ceil(((role === 'atk' ? V7Map.days(s.flags.kuni || 0, k) || 0 : 0) + 20) / 5) * 5, spy: 0, plan: 'none', log: [], cmd: [], n: V7Axis.cmdRank(s) >= 6 ? 5 : V7Axis.cmdRank(s) === 5 ? 4 : 3 , wall: 100, ef: 18 + rnd(20), tried: {},
      en: eg.map(function (c) { return { cid: c.id, w: 200 + (c.統御 || 50) * 4 }; }), taken: [] };
    if (role === 'atk' && window.V7Walk) tot = Math.round(tot * (1 + V7Walk.def(s, k))); // 敵方武將運糧、募兵、築城，或我方探敵的成果
    if (C.sub) { C.en = C.en.slice(-Math.max(1, Math.ceil(C.en.length / 2))); tot = Math.round(tot * 0.55); } if (C.flank) { if (C.en.length > 1) C.en.pop(); tot = Math.round(tot * (C.flank > 1 ? 0.6 : 0.75)); }
    var kp = C.sub && role === 'atk' && window.V7Honbun && V7Honbun.keeper(s, k, C.sub); if (kp) C.en = [{ cid: kp.id, w: 200 + (kp.統御 || 50) * 4 }].concat(C.en.filter(function (x) { return x.cid !== kp.id; }).slice(0, Math.max(0, C.en.length - 1))); // 支城由史實守將帶頭
    var w = C.en.reduce(function (t, x) { return t + x.w; }, 0); C.en.forEach(function (x) { x.sol = x.max = Math.round(tot * x.w / w); x.mor = 100; delete x.w; }); V7Nobu.campaign(s, C);
    C.cmd = [{ cid: 'player', type: bestType('player') }]; pool(C).slice(0, C.n - 1).forEach(function (id) { C.cmd.push({ cid: id, type: bestType(id) }); });
    C.men.own = ownMax(); if (window.V7Gun && (role === 'atk' || (s.flags.kuni || 0) === k)) V7Gun.camp(s, C); // 帶著軍團來的，就用軍團的兵與糧
    for (var i = C.cmd.length - 1; i >= 0 && cost(C).gold > s.gold * 0.5; i--) C.cmd[i].type = '足輕'; // 馬和砲買不起，就先當步兵
    note = ''; show(); if (window.V7Auto) V7Auto.force();
  }
  function bestType(id) { var m = { 騎馬: '馬術', 鐵砲: '砲術', 忍者: '忍術' }, b = '足輕', v = 1, L = types(id); Object.keys(m).forEach(function (t) { var x = lv(id, m[t]); if (x > v && L.indexOf(t) >= 0) { v = x; b = t; } }); return b; }
  function pool(C) { // 能帶的人：家臣 → 結義、深交（自己人或沒有主家的）→ 主家同僚。替別家做事的朋友不會來
    var s = G.state, out = [], me = V7Kuni.myFac(s); function add(id) { if (id && chr(id) && out.indexOf(id) < 0 && !C.en.some(function (e) { return e.cid === id; }) && id !== V7Hero.cid()) out.push(id); }
    (((s.flags.ret || {}).list) || []).forEach(function (m) { add(m.id); });
    Object.keys(s.affinity || {}).sort(function (a, b) { return s.affinity[b] - s.affinity[a]; }).forEach(function (id) { var c = chr(id); if (s.affinity[id] < 45 || !c) return; var f = V7Kuni.affil(c); if (f == null || f === me) add(id); });
    if (me != null && me >= 0) V7Kuni.garrison(s, V7Kuni.capital(s, me) || 0, 12, me).forEach(function (c) { if (V7Kuni.affil(c) === me && c.id !== V7Kuni.lordOf(me)) add(c.id); });
    if (out.length < C.n - 1) V7Kuni.garrison(s, C.role === 'def' ? C.k : (s.flags.kuni || 0), 12, me === -1 ? -1 : me).forEach(function (c) { if (V7Kuni.affil(c) == null) add(c.id); });
    return out.slice(0, 14);
  }
  function ownMax() { var s = G.state, t = 0; Object.keys(s.flags.conq || {}).forEach(function (i) { t += Math.max(0, V7Naisei.dom(s, i).t - 100); }); if (window.V7Host) t += V7Host.men(s); var C = s.flags.camp; ((C && C.jc) || []).forEach(function (j) { t -= j.n; }); return Math.max(0, t); }
  function capOf(id) { return 220 + stat(id, '統御') * 6; }
  function total(C) { return Math.min(C.lent + C.men.own + C.men.hire, C.cmd.reduce(function (t, c) { return t + capOf(c.cid); }, 0)); }
  function split(C) { var T = total(C), w = C.cmd.reduce(function (t, c) { return t + capOf(c.cid); }, 0); return C.cmd.map(function (c) { return Math.round(T * capOf(c.cid) / w); }); }
  function march(C) { return C.role === 'atk' ? V7Map.days(G.state.flags.kuni || 0, C.k) || 0 : 0; } // 走到敵城要幾天
  function eat(n) { return n / 200 * (window.V7Nobu ? V7Nobu.eat(G.state) : 1); } // 每日耗糧
  function cost(C) { var a = split(C), g = Math.round(C.men.hire * 0.5), f = Math.round(eat(total(C)) * C.food), have = G.state.flags.food == null ? 100 : G.state.flags.food, free = C.gun ? f : Math.round(eat(C.lent) * (15 + march(C))); C.cmd.forEach(function (c, i) { if (c.type === '忍者') g += Math.round(a[i] * V7War.T[c.type].c); }); var na = needArms(C); Object.keys(na).forEach(function (k) { g += Math.round(na[k].buy * ARM[k].p * 1.2); }); var need = Math.max(0, f - free), use = Math.min(have, need); return { gold: g + Math.round((need - use) / 2), food: use, f: f, free: free }; }
  /* 軍馬與鐵砲：一匹（挺）裝備十個兵，仗打完按陣亡比例折損；不夠的可以向商人急調（較貴） */
  var ARM = { horse: { n: '軍馬', p: 5, t: { 騎馬: 1, 騎馬鐵砲: 1 } }, gun: { n: '鐵砲', p: 8, t: { 鐵砲: 1, 騎馬鐵砲: 1 } }, cannon: { n: '大筒', p: 14, t: { 大筒: 1 } } };
  function arms(s) { return s.flags.arms || (s.flags.arms = { horse: 0, gun: 0, cannon: 0 }); }
  function lentArms(C, k) { var r = V7Axis.cmdRank(G.state); return !C.lent ? 0 : k === 'horse' ? 10 + r * 6 : k === 'gun' ? (r >= 3 ? 5 + r * 4 : 0) : r >= 5 ? 20 : 0; }
  function needArms(C) { var a = split(C), o = {}; Object.keys(ARM).forEach(function (k) { var n = 0; C.cmd.forEach(function (c, i) { if (ARM[k].t[c.type]) n += Math.ceil(a[i] / 10); }); var have = arms(G.state)[k] + lentArms(C, k); o[k] = { need: n, have: have, buy: Math.max(0, n - have) }; }); return o; }
  function wise(C) { return C.cmd.slice().sort(function (a, b) { return stat(b.cid, '智力') - stat(a.cid, '智力'); })[0].cid; }
  var PLAN = {
    none: { n: '堂堂正正', d: '不用計，照陣勢打。' },
    raid: { n: '拂曉奇襲', d: '成功：敵軍頭兩回合混亂；失敗：我軍士氣 −15。', p: function (C) { return clamp(0.42 + (stat(wise(C), '智力') - eInt(C)) / 120 + C.spy * 0.15, 0.1, 0.92); } },
    fire: { n: '火攻輜重', d: '成功：敵兵 −15%、存糧減半；失敗：我軍兵力 −6%。', p: function (C) { return clamp(0.36 + (stat(wise(C), '智力') - eInt(C)) / 130 + C.spy * 0.15 + (G.state.month >= 9 || G.state.month <= 2 ? 0.1 : 0), 0.1, 0.9); } },
    lure: { n: '佯敗誘敵', d: '成功：敵軍必定出城野戰，而且士氣 −20；失敗：敵軍士氣 +10。', p: function (C) { return clamp(0.4 + (stat(wise(C), '智力') - eInt(C)) / 110 + C.spy * 0.12, 0.1, 0.9); } }
  };
  function eInt(C) { return Math.max.apply(null, C.en.map(function (e) { return stat(e.cid, '智力'); })); }
  function advice(C) { // 軍師進言：智力越高越準
    var id = wise(C), i = stat(id, '智力'), mine = total(C), en = sum(C.en), t; if (Math.random() * 100 > i + 15) return [id, ['兵貴神速，今晚就出發吧！', '不如先看看天象……', '我軍士氣正旺，隨便打都能贏。'][C.day % 3]];
    if (!C.spy) t = '敵情不明。先派人摸清對方的將領與兵力，計策也會更有把握。'; else if (mine < en * 0.8) t = '我軍 ' + mine + '，敵軍約 ' + en + '，硬拚不利。多募些兵，或先策反一人。'; else if (C.food - march(C) < 15 && C.role === 'atk') t = '光是走到城下就要 ' + march(C) + ' 日，帶 ' + C.food + ' 日的糧怕是不夠圍城。'; else { var b = ['raid', 'fire', 'lure'].sort(function (x, y) { return PLAN[y].p(C) - PLAN[x].p(C); })[0]; t = '依我看，「' + PLAN[b].n + '」最有機會。'; } return [id, t];
  }

  /* ================= 畫面 ================= */
  function css() {
    if (document.getElementById('cp-css')) return; var e = document.createElement('style'); e.id = 'cp-css';
    e.textContent = '#cp-ov{position:fixed;inset:0;z-index:8600;background:#1a130ef2 center/cover;overflow:auto;font-family:"Microsoft JhengHei",sans-serif;color:#222}#cp-in{max-width:1120px;margin:0 auto;padding:10px}.cp-h{color:#ffe9b0;font-size:20px;font-weight:700;margin:4px 0 8px;display:flex;justify-content:space-between;align-items:center;gap:8px}.cp-g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.cp-p{background:#fbf5e6;border:2px solid #b8a273;border-radius:10px;padding:10px 12px;font-size:15px;line-height:1.6}.cp-p h3{margin:0 0 6px;color:#8a3b1e;font-size:16px}' +
      '.cp-c .cp-tp{float:right;margin:-26px 0 0 6px}.cp-c{display:flex;gap:8px;align-items:center;border-top:1px solid #e2d6b5;padding:5px 0}.cp-c img,.cp-c i{width:40px;height:48px;object-fit:cover;object-position:top;border-radius:5px;background:#e0d3b0;display:block;flex:none;font:700 22px/48px serif;text-align:center;color:#8a6d3b}.cp-c .cp-tp img{width:58px;height:50px;background:none;object-fit:contain}.cp-c>div{flex:1}.cp-bar{height:14px;border-radius:7px;overflow:hidden;background:#c0392b;display:flex;margin:4px 0}.cp-bar b{background:#1f6fb2;display:block}.cp-b{display:block;width:100%;text-align:left;margin-top:6px;padding:8px 12px;border-radius:8px;border:1px solid #8a3b1e;background:#fff;color:#4a1f0e;font:15px/1.45 inherit;cursor:pointer}.cp-b.go{background:#8a3b1e;color:#fff}.cp-b.on{background:#ffe7a8;box-shadow:0 0 0 2px #c98a1a}.cp-b:disabled{opacity:.45}.cp-b small{display:block;color:inherit;opacity:.8}.cp-log{font-size:14px;color:#5a4a30}.cp-r{display:flex;align-items:center;gap:8px}.cp-r input{flex:1;min-width:0}' +
      '#cp-bt{background:#fbf5e6;border-radius:10px;padding:8px}@media(max-width:900px){.cp-g{grid-template-columns:1fr}}@media(max-width:520px){.cp-c .cp-tp{margin:0 0 0 6px}}';
    document.head.appendChild(e);
  }
  function frame(html, bg) { css(); if (!ov) { ov = document.createElement('div'); ov.id = 'cp-ov'; document.body.appendChild(ov); } ov.style.backgroundImage = 'linear-gradient(#1a130ec0,#1a130ee8),url(../assets/art2/bg/' + (bg || 'bg_council_jp').replace('_jp', K().by[camp().k].land === 'cn' ? '_cn' : '_jp') + '.webp)'; ov.innerHTML = '<div id="cp-in">' + html + '</div>'; V7Term.fix(ov); }
  function close() { if (ov) { ov.remove(); ov = null; } }
  function on(q, f) { ov.querySelectorAll(q).forEach(function (e) { if (e.tagName === 'INPUT' || e.tagName === 'SELECT') e.onchange = function () { f(e.dataset, e.value); }; else e.onclick = function () { f(e.dataset); }; }); }
  function pic(id) { var i = face(id); return i ? '<img src="' + esc(i) + '" alt="">' : '<i>' + esc(nameOf(id).charAt(0)) + '</i>'; }
  function enemyList(C) { return C.en.map(function (e, i) { var show = C.spy || C.st !== 'plan'; return '<div class="cp-c">' + (show ? pic(e.cid) : '<i>？</i>') + '<div>' + (show ? '<b>' + esc(nameOf(e.cid)) + '</b>' + (i === 0 ? '（總大將）' : '') + '　統' + stat(e.cid, '統御') + ' 武' + stat(e.cid, '武力') + ' 智' + stat(e.cid, '智力') + '<br>兵 ' + (C.spy > 1 || C.st !== 'plan' ? e.sol : '約 ' + Math.round(e.sol / 100) * 100) + (C.traitor === e.cid ? '　<b style="color:#0f7a5a">已約定倒戈</b>' : '') + (e.sol <= 0 ? '（潰散）' : '') : '身分不明的將領') + '</div></div>'; }).join(''); }
  function bars(C, mine) { var a = mine, b = sum(C.en), t = a + b || 1; return '<div class="cp-bar"><b style="width:' + a / t * 100 + '%"></b></div><div style="display:flex;justify-content:space-between;font-size:14px"><span>我軍 ' + a + '</span><span>敵軍 ' + (C.spy || C.st !== 'plan' ? b : '約 ' + Math.round(b / 300) * 300 + '？') + '</span></div>'; }
  function title(C) { return (C.role === 'atk' ? '攻略 ' : '守衛 ') + K().by[C.k].n + '・' + (C.sub ? V7Land.subName(C.k, C.sub) : K().by[C.k].castle) + '　對 ' + fn(C.foe); }
  function show() { var C = camp(); if (!C) return; if (C.st === 'plan') planUI(C); else if (C.st === 'siege') siegeUI(C); else if (C.st === 'yard') yardUI(C); else if (C.st === 'after') after(); }
  function foodTip(C) { var m = march(C), r = C.food - m, dk = depotK(G.state, C), dt = dk.length ? '<div style="color:#0f7a5a">就近補給：' + dk.map(function (k) { return K().by[k].castle + '囤糧 ' + V7Naisei.dom(G.state, k).fs; }).join('、') + '</div>' : ''; if (!m) return dt; return dt + '<div style="margin:2px 0 6px;color:' + (r < 10 ? '#c0392b;font-weight:700' : '#5a4a30') + '">行軍 ' + m + ' 日，' + (r <= 0 ? '糧食在路上就會吃完，請多帶一些。' : '走到城下還剩 ' + r + ' 日的糧' + (r < 10 ? '，圍城撐不久。' : '。')) + '</div>'; }
  function tpic(t) { var k = (K().by[camp().k].land === 'cn' ? 'cn' : '') + t; return window.V7Troop && V7Troop.D[k] ? '<span class="cp-tp">' + V7Troop.html(k, 'p', 58) + '</span>' : ''; } // 兵種的樣子
  function jinU(c, L) { return { all: L || [c], cid: c.cid, n: c.n, 統: stat(c.cid, '統御'), 武: stat(c.cid, '武力'), 智: stat(c.cid, '智力'), tac: lv(c.cid, '兵法'), type: c.type }; }
  function planUI(C) {
    var sp = split(C), T = total(C), co = cost(C), s = G.state, om = ownMax(), A = advice(C), P = pool(C), capAll = C.cmd.reduce(function (t, c) { return t + capOf(c.cid); }, 0);
    var h = '<div class="cp-h"><span>軍議：' + esc(title(C)) + '</span><span style="font-size:15px">' + s.year + '年' + s.month + '月' + ((s.flags.travelDays || 0) + 1) + '日　' + s.gold + ' 貫</span></div><div class="cp-g"><div class="cp-p"><h3>我軍編成（最多 ' + C.n + ' 隊）</h3>';
    h += window.V7Raku ? V7Raku.button() : '';
    h += C.cmd.map(function (c, i) { return '<div class="cp-c">' + pic(c.cid) + '<div><b>' + esc(nameOf(c.cid)) + '</b>　統' + stat(c.cid, '統御') + ' 武' + stat(c.cid, '武力') + ' 智' + stat(c.cid, '智力') + '　兵 ' + sp[i] + '／' + capOf(c.cid) + '<br><select data-ty="' + i + '">' + types(c.cid).map(function (t) { return '<option' + (t === c.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>' + tpic(c.type) + ' <small>移動 ' + V7War.T[c.type].mov + '。' + V7War.T[c.type].n + '</small> ' + (i ? '<button data-rm="' + i + '">換下</button>' : '') + '</div></div>'; }).join('');
    var rest = P.filter(function (id) { return !C.cmd.some(function (c) { return c.cid === id; }); }); if (C.cmd.length < C.n && rest.length) h += '<div style="margin-top:6px">加入：<select data-add="1"><option value="">選一位武將…</option>' + rest.map(function (id) { return '<option value="' + id + '">' + esc(nameOf(id)) + '（統' + stat(id, '統御') + ' 武' + stat(id, '武力') + ' 智' + stat(id, '智力') + '）</option>'; }).join('') + '</select></div>';
    h += '<h3 style="margin-top:10px">兵與糧</h3>' + (C.lent ? (C.gun ? '你的軍團 ' : V7Kuni.myFac(G.state) === -1 ? '援兵 ' : '主家撥兵 ') + C.lent + ' 人<br>' : '') + (om ? '<div class="cp-r">領地兵 <input type="range" min="0" max="' + om + '" step="50" value="' + C.men.own + '" data-own="1"> ' + C.men.own + '</div>' : '') + '<div class="cp-r">募浪人兵 <input type="range" min="0" max="2000" step="100" value="' + C.men.hire + '" data-hire="1"> ' + C.men.hire + '</div><div class="cp-r">帶糧 <input type="range" min="10" max="' + Math.max(80, Math.ceil((march(C) + 60) / 5) * 5) + '" step="5" value="' + C.food + '" data-food="1"> ' + C.food + ' 日</div>' + foodTip(C) + (C.lent + C.men.own + C.men.hire > capAll ? '<small style="color:#a33">超過將領能統率的人數，多出來的兵會留守。</small><br>' : '') + (function () { var na = needArms(C); return Object.keys(na).filter(function (k) { return na[k].need || arms(s)[k]; }).map(function (k) { return ARM[k].n + ' 需 ' + na[k].need + '／有 ' + na[k].have + (na[k].buy ? '<span style="color:#a33">（急調 ' + na[k].buy + '，' + Math.round(na[k].buy * ARM[k].p * 1.2) + ' 貫）</span>' : ''); }).join('　') + (Object.keys(na).some(function (k) { return na[k].need; }) ? '<br>' : ''); })() + '合計 <b>' + T + ' 人</b>，軍費 <b style="color:' + (co.gold > s.gold ? '#c0392b' : '#0f7a5a') + '">' + co.gold + ' 貫</b>，用糧 ' + co.food + (co.free ? '（主家先供 ' + (15 + march(C)) + ' 日）' : '') + '</div>';
    h += '<div class="cp-p"><h3>敵情' + (C.spy ? '' : '（未偵察）') + '</h3>' + bars(C, T) + enemyList(C) + '<div class="cp-c">' + pic(A[0]) + '<div><b>' + esc(nameOf(A[0])) + '</b>：「' + esc(A[1]) + '」</div></div>';
    h += '<button class="cp-b" data-do="spy"' + (C.spy >= 2 ? ' disabled' : '') + '>派人偵察（5 日）<small>' + pct(spyP()) + '。摸清將領與兵力，計策成功率提高。</small></button>';
    var tg = C.en.filter(function (e) { return !isLord(e.cid); }); if (tg.length && !C.traitor) h += '<div class="cp-r" style="margin-top:6px"><select id="cp-tg">' + tg.map(function (e) { return '<option value="' + e.cid + '">' + (C.spy ? esc(nameOf(e.cid)) + (V7Fu.foe(G.state, e.cid, C.foe) ? '・譜代' : '') + '（' + pct(bribeP(C, e.cid)) + '）' : '不明將領') + '</option>'; }).join('') + '</select><button data-do="bribe" class="cp-b" style="margin:0"' + (!C.spy || G.state.gold < 200 || C.tried.bribe >= 2 ? ' disabled' : '') + '>策反（5 日、200 貫）</button></div>';
    var JU = jinU(C.cmd[0], C.cmd); if (K().by[C.k].ter !== '海') { if (!C.ejin) C.ejin = V7Jin.best(jinU(C.en[0], C.en), C.en, null); if (!C.jin || V7Jin.why(C.jin, JU)) C.jin = V7Jin.best(JU, C.cmd, C.spy ? C.ejin : null); }
    h += '<h3 style="margin-top:10px">作戰</h3>' + Object.keys(PLAN).map(function (p) { return '<button class="cp-b' + (C.plan === p ? ' on' : '') + '" data-plan="' + p + '">' + PLAN[p].n + (PLAN[p].p ? '（' + pct(PLAN[p].p(C)) + '）' : '') + '<small>' + PLAN[p].d + '</small></button>'; }).join('') + '</div></div><div class="cp-p" style="margin-top:10px">' + (K().by[C.k].ter === '海' ? '<small>海上作戰不列陣形。</small>' : V7Jin.plan(C.jin, JU, C.ejin, !!C.spy)) + '</div>';
    h += '<div class="cp-p" style="margin-top:10px"><div style="color:#a33">' + esc(note) + '</div>' + (C.nb ? '<div style="color:#0f7a5a">先前的布置奏效：' + esc(C.nb) + '</div>' : '') + (C.role === 'atk' ? '<button class="cp-b go" data-do="go"' + (co.gold > s.gold || T < 200 ? ' disabled' : '') + '>出陣！' + (T < 200 ? '（至少要 200 人）' : '') + '</button>' : '<button class="cp-b go" data-do="field"' + (co.gold > s.gold || T < 200 ? ' disabled' : '') + '>' + (C.cut ? '在半路迎擊，不讓敵軍靠近' : '出城野戰，把敵軍擋在城外') + '</button>' + (C.cut ? '' : '<button class="cp-b go" data-do="hold"' + (co.gold > s.gold || T < 200 ? ' disabled' : '') + '>閉門籠城，靠城牆消耗對方</button>')) + '<button class="cp-b" data-do="quit">' + (C.role === 'atk' ? '取消這次出兵' : '交給守將處理') + '</button><div class="cp-log">' + C.log.map(esc).join('<br>') + '</div></div>';
    frame(h); if (C.gun) ov.querySelectorAll('[data-own],[data-hire],[data-food]').forEach(function (e) { e.closest('.cp-r').style.display = 'none'; }); // 兵糧在領兵時就定好了
    var rb = ov.querySelector('.rk-best'); if (rb) rb.onclick = function () {
      if (!window.V7Raku) return;
      var ids = ['player'].concat(C.cmd.map(function (c) { return c.cid; }), P);
      var list = ids.filter(function (id, i) { return ids.indexOf(id) === i; }).map(function (id) {
        var q = chr(id) || {};
        return { id: id, '統御': stat(id, '統御'), '武力': stat(id, '武力'), '智力': stat(id, '智力'), types: types(id) };
      });
      var foe = C.en[0] ? bestType(C.en[0].cid) : '';
      var rec = V7Raku.best(list, C.n, { foe: foe, ter: K().by[C.k].ter });
      if (rec.length) C.cmd = rec.map(function (x) { return { cid: x.id, type: x.type || bestType(x.id) }; });
      show();
    };
    on('[data-ty]', function (d, v) { C.cmd[+d.ty].type = v; show(); }); on('[data-rm]', function (d) { C.cmd.splice(+d.rm, 1); show(); }); on('[data-add]', function (d, v) { if (v) C.cmd.push({ cid: v, type: bestType(v) }); show(); });
    on('[data-own]', function (d, v) { C.men.own = Math.min(+v, om); show(); }); on('[data-hire]', function (d, v) { C.men.hire = +v; show(); }); on('[data-food]', function (d, v) { C.food = +v; show(); }); on('[data-plan]', function (d) { C.plan = d.plan; show(); }); on('[data-jp]', function (d) { C.jin = d.jp; show(); }); on('[data-do]', function (d) { act(d.do); });
  }
  function isLord(id) { return K().fac.some(function (x, f) { return !x.hide && V7Kuni.lordOf(f) === id; }); }
  function spyP() { return clamp(0.45 + ab('智力') / 220 + sk('忍術') * 0.07, 0.2, 0.95); }
  function bribeP(C, id) { return clamp(0.12 + ab('外交') / 260 + sk('交涉') * 0.03 + ((G.state.affinity || {})[id] || 0) / 220 + C.spy * 0.05 - (stat(id, '統御') > 85 ? 0.08 : 0) - (V7Fu.foe(G.state, id, C.foe) ? 0.18 : 0), 0.05, 0.8); }
  function act(k) {
    var s = G.state, C = camp(); note = '';
    if (k === 'quit') { leave(false, '沒有出兵'); return; }
    if (k === 'spy') { if (Math.random() < spyP()) { C.spy++; note = C.spy === 1 ? '探子回報：敵將名單與大致兵力到手。' : '連兵糧和崗哨都摸清了：城中存糧約 ' + C.ef + ' 日。'; up('智力', Math.random() < 0.4 ? 1 : 0); } else { note = '探子空手而回，還折了兩個人。'; } pass(5); }
    else if (k === 'bribe') { var id = document.getElementById('cp-tg').value, p = bribeP(C, id); s.gold -= 200; C.tried.bribe = (C.tried.bribe || 0) + 1; if (Math.random() < p) { C.traitor = id; note = nameOf(id) + '收下密信，約定開戰後倒戈。'; up('外交', 1); } else note = nameOf(id) + '把使者趕了回來，錢也沒了。'; pass(5); }
    else if (k === 'go' || k === 'field' || k === 'hold') { depart(C, k); return; }
    if (gone()) return; show();
  }
  function gone() { // 等待期間戰局可能已經有變（城被別家拿走、軍隊撤退、主角壽終）
    var s = G.state, C = camp(); if (!C) return true; if (s.ending) { drop(); close(); R(); return true; } var o = V7Kuni.owner(s, C.k);
    if (o !== C.own) { V7Hyojo.toast(K().by[C.k].n + '的局勢變了，這一仗打不成了。'); refund(C); drop(); close(); R(); return true; } return false;
  }
  function depotK(s, C) { var O = s.flags.conq || {}; return (C.role === 'def' ? [C.k] : V7Kuni.neighbors(C.k)).filter(function (k) { return O[k] && (V7Naisei.dom(s, k).fs || 0) > 0; }); }
  function depot(s, C) { depotK(s, C).forEach(function (k) { var d = V7Naisei.dom(s, k), n = C.role === 'def' ? d.fs : Math.min(d.fs, 600); d.fs -= n; C.stock += n; say(C, K().by[k].castle + '囤的兵糧 ' + n + ' 撥給了你的部隊。'); }); }
  function depart(C, k) {
    var s = G.state, co = cost(C), sp = split(C); if (co.gold > s.gold) return; s.gold -= co.gold; V7Nobu.sent(s, C); s.flags.food = Math.max(0, (s.flags.food == null ? 100 : s.flags.food) - co.food);
    var na = needArms(C); C.arms = {}; Object.keys(na).forEach(function (k) { var A = arms(s); if (na[k].buy) A[k] += na[k].buy; C.arms[k] = na[k].need; });
    var left = C.men.own; Object.keys(s.flags.conq || {}).forEach(function (i) { var d = V7Naisei.dom(s, i), n = Math.min(left, Math.max(0, d.t - 100)); d.t -= n; left -= n; (C.from = C.from || {})[i] = n; }); if (left > 0 && window.V7Host) { C.from = C.from || {}; C.fromH = left; V7Host.out(s, left); }
    C.ownShare = C.men.own / Math.max(1, C.lent + C.men.own + C.men.hire); C.cmd.forEach(function (c, i) { c.sol = c.max = sp[i]; c.mor = Math.min(115, 100 + V7Nobu.my(s)); }); if (window.V7Rissin) { var rsx = V7Rissin.fx(s).shadow; if (rsx > 0 && C.cmd[0]) { C.cmd[0].sol += rsx; C.cmd[0].max += rsx; V7Rissin.spent(s); G._pushLog('影身之陣：' + rsx + ' 名影兵混入隊伍。'); } V7Rissin.note(s, 'gun'); } C.stock = co.f; depot(s, C); C.n0 = sum(C.cmd); C.en0 = sum(C.en);
    var P = PLAN[C.plan], res = ''; if (P.p) { var ok = Math.random() < P.p(C); C.fx = {};
      if (C.plan === 'raid') { if (ok) { C.fx.confuse = 2; res = '拂曉奇襲得手，敵營一片混亂！'; } else { C.cmd.forEach(function (c) { c.mor -= 15; }); res = '敵軍早有防備，奇襲撲了個空。我軍士氣 −15。'; } }
      if (C.plan === 'fire') { if (ok) { C.en.forEach(function (e) { e.sol = Math.round(e.sol * 0.85); }); C.ef = Math.ceil(C.ef / 2); res = '輜重燒了一整夜，敵兵 −15%，存糧減半！'; } else { C.cmd.forEach(function (c) { c.sol = Math.round(c.sol * 0.94); }); res = '放火的人被發現了，折損了一些人手。'; } }
      if (C.plan === 'lure') { if (ok) { C.sally = 1; C.en.forEach(function (e) { e.mor -= 20; }); res = '敵軍以為我軍潰退，爭先恐後追出城來！'; } else { C.en.forEach(function (e) { e.mor = Math.min(110, e.mor + 10); }); res = '敵將看穿了佯敗，城頭上傳來一陣哄笑。'; } } if (ok) up('智力', 1); }
    C.home = s.flags.kuni || 0; delete s.flags.pos; var sally = C.role === 'atk' ? !C.sub && (C.sally || sum(C.en) > sum(C.cmd) * 0.9 || Math.random() < 0.25) : k === 'field';
    if (C.role === 'atk') { var d = march(C); if (sally && d >= 4 && Math.random() < 0.6) { C.rest = Math.floor(d / 2); d -= C.rest; } if (d) { pass(d); C.stock = Math.max(0, C.stock - eat(sum(C.cmd)) * d); s = G.state; s.flags.kuni = C.k; if (C.k === 0) G.moveTo('loc_kiyosu'); } } if (gone()) return;
    (res ? V7Roads.tell(PLAN[C.plan].n, res, face(wise(C))) : Promise.resolve()).then(function () {
      if (sally) return V7Roads.tell(C.rest ? '行軍途中遭遇' : '兩軍對陣', (C.rest ? '前鋒翻過山坡，正好撞上' + fn(C.foe) + '的旗號。兩邊都來不及退。' : C.role === 'atk' ? fn(C.foe) + '不願困守，在城外擺開陣勢。' : '你打開城門，把陣勢擺在' + fn(C.foe) + '軍的去路上。') + '敵軍 ' + sum(C.en) + '，我軍 ' + sum(C.cmd) + '。擊潰總大將' + (C.spy || 1 ? '「' + nameOf(C.en[0].cid) + '」' : '') + '，敵軍就會動搖。', face(C.en[0].cid)).then(function () { return fight(C, true); });
      return fight(C, false);
    });
  }

  /* ================= 交戰 ================= */
  function month(s) { return s.year * 12 + s.month; }
  function unitsFrom(L, n) { return L.map(function (c) { return { cid: c.id, type: bestType(c.id), sol: n, max: n, mor: 95 }; }); }
  async function fight(C, isField, town) {
    var en = C.en.filter(function (e) { return e.sol > 0; }), mine = C.cmd.filter(function (c) { return c.sol > 0; }), me = V7Kuni.myFac(G.state), s = G.state; if (!en.length) { C.won = 1; C.st = 'after'; show(); return; }
    if (!mine.length) { C.won = 0; C.st = 'after'; show(); return; } C.st = C.role === 'atk' ? 'siege' : 'yard'; if (town) C.town = 1; // 中途關掉遊戲，重開時從這裡接回去
    frame('<div class="cp-h"><span>' + (town ? '市街戰：' : isField ? '野戰：' : C.role === 'atk' ? '攻城戰：' : '籠城戰：') + esc(title(C)) + '</span></div><div id="cp-bt"></div>', 'bg_dojo_jp');
    var size = C.sub ? 's' : V7Kuni.capital(s, C.own) === C.k ? (lands(C.own) >= 4 ? 'l' : 'm') : C.own === -1 && V7Naisei.dom(s, C.k).w >= 3 ? 'm' : 's', ally = Object.keys((s.flags.dipl || {}).ally || {}).map(Number).filter(function (f) { return lands(f) > 0; });
    var pw = (s.flags.pow || 0) > 0 && mine.some(function (c) { return /鐵砲|大筒|安宅|鐵甲/.test(c.type); }); if (pw) s.flags.pow--; var res = await V7War.battle({ mist: window.V7Rissin ? V7Rissin.fx(s).mist : 0, pow: pw ? 1 : 0, jin: C.jin, ejin: C.ejin, kind: isField || town ? 'field' : 'castle', town: town ? 1 : 0, k: C.k, ter: K().by[C.k].ter, role: C.role, foe: C.foe, rp: C.flank || C.sub ? 0 : 0.09, name: town ? K().by[C.k].castle + '市街' : isField ? K().by[C.k].n + '野戰' : (C.sub ? V7Land.subName(C.k, C.sub) : K().by[C.k].castle), box: document.getElementById('cp-bt'), mine: mine, en: en, typeOf: bestType, confuse: (C.fx || {}).confuse || 0, traitor: town ? null : C.traitor, wall: C.wall + (C.own === -1 ? V7Naisei.dom(s, C.k).w * 8 + V7Nobu.wall(s, C.k) : 0), size: size, stock: C.stock, estock: C.ef * eat(sum(en)),
      pass: function (n) { pass(n); }, aidCost: me != null && me >= 0 ? 0 : 200, aid: function () { var P = (me != null && me >= 0 ? [me] : []).concat(ally.filter(function (f) { return f !== me && f !== C.foe; })), f = P.filter(function (f) { return !(C.aid || []).includes(f); })[0]; if (f == null) f = P[0]; if (f == null) return []; (C.aid = C.aid || []).push(f); return unitsFrom(V7Kuni.garrison(G.state, C.k, 14, f).filter(function (c) { return V7Kuni.affil(c) === f && !C.cmd.some(function (x) { return x.cid === c.id; }); }).slice(0, 1 + rnd(2)), 420); },
      relief: function () { return lands(C.foe) > 1 && C.role === 'atk' ? unitsFrom(V7Kuni.garrison(G.state, C.k, 14, C.foe).filter(function (c) { return V7Kuni.affil(c) === C.foe && !C.en.some(function (x) { return x.cid === c.id; }); }).slice(0, 1 + rnd(2)), 380) : []; } });
    C = camp(); if (!C) return; if (res.mine.some(function (x) { return x.cid === 'player' && x.wound; })) C.hurtMe = 1; if (C.fx) C.fx.confuse = 0; s = G.state;
    if (res.turned) { C.en = C.en.filter(function (e) { return e.cid !== C.traitor; }); C.taken.push({ cid: C.traitor, t: 1 }); C.traitor = null; }
    function back(L, q) { L.forEach(function (x) { var y = q.filter(function (z) { return z.cid === x.cid; })[0]; if (y) { x.sol = y.out ? Math.round(y.sol * 0.6) : y.sol; x.mor = y.out ? 40 : clamp(y.mor, 30, 100); x.out = y.out; } }); }
    back(C.cmd, res.mine); back(C.en, res.en); if (isField) { pass(1); C = camp(); C.stock -= eat(sum(C.cmd)); } else if (res.stock != null) C.stock = res.stock; var won = res.won;
    if (!isField && !town && !res.soft && !res.peace && !res.quit && !C.sub && !C.town && K().by[C.k].land === 'cn') { // 城門被破：雙方都還有兵，就打進街巷
      var DF = C.role === 'atk' ? C.en : C.cmd, AT = C.role === 'atk' ? C.cmd : C.en, bk = C.role === 'atk' ? won : !won; DF.forEach(function (x) { if (x.sol > 60) x.mor = Math.max(x.mor, 60); });
      if (bk && sum(DF) >= 150 && sum(AT) >= 150) { await V7Roads.tell('城門已破', C.role === 'atk' ? '內門轟然倒下，守軍卻不肯散，據著市集、兵營、官署逐巷死戰。' : '內門倒了。你把剩下的人分到市集、兵營和官署，準備逐巷死守。', V7Hero.img()); C = camp(); if (C) return fight(C, false, true); return; }
    }
    if (town) { C.town = 0; if (C.role === 'atk' && !won) { C.st = 'siege'; C.wall = Math.max(40, Math.round(C.wall * 0.6)); say(C, '巷戰失利，你的人馬退出城外。守軍連夜堵上破掉的城門，但城牆已大不如前。'); C.stock -= eat(sum(C.cmd)); if (sum(C.cmd) < 100 || C.stock <= 0) { C.won = 0; C.st = 'after'; } show(); return; } }
    if (res.soft) { C.soft = 1; var D = s.flags.dipl || { rel: {} }; (res.terms || []).forEach(function (t) { if (t === 'gold') s.gold += 400; if (t === 'food') C.stock += 300; if (t === 'pay') s.gold -= 400; if (t === 'give') C.stock = Math.max(0, C.stock - 300); if (t === 'bow') fame(-5); if (t === 'spare') { C.spare = 1; aff(C.en[0] && C.en[0].cid, 12); }
      if (t === 'hostage') { (s.flags.truce = s.flags.truce || {})[C.foe] = month(s) + 24; D.rel[C.foe] = clamp((D.rel[C.foe] || 0) + 25, -100, 100); } if (t === 'vassal' && s.flags.dipl) { D.ally[C.foe] = 1; D.rel[C.foe] = Math.max(50, D.rel[C.foe] || 0); } if (t === 'truce') { (s.flags.truce = s.flags.truce || {})[C.foe] = month(s) + 12; D.rel[C.foe] = clamp((D.rel[C.foe] || 0) + 15, -100, 100); } if (t === 'sep' && C.en[0] && !isLord(C.en[0].cid)) { (s.flags.dead = s.flags.dead || {})[C.en[0].cid] = 1; C.en.shift(); V7Kuni.syncDead(s); } }); if (res.peace) { C.won = C.role === 'def' ? 1 : 0; C.peace = 1; C.quit = 1; C.st = 'after'; show(); return; } }
    if (res.quit) C.quit = 1; if (won) C.en.forEach(function (e) { if (e.out && Math.random() < 0.4 && !(isLord(e.cid) && lands(C.foe) > 1)) { e.cap = 1; C.taken.push({ cid: e.cid }); } }); C.en = C.en.filter(function (e) { return !e.cap; });
    if (isField && won && C.role === 'atk') { var IF = V7Nobu.ifu(G.state, C, C.en0 || 1, sum(C.en), en.length); if (IF) say(C, IF); C = camp(); if (!C) return; }
    if (isField && C.role === 'atk') { if (!won) { C.won = 0; C.st = 'after'; } else { C.en.forEach(function (e) { e.sol = Math.round(e.sol * 0.8); e.mor = clamp(e.mor - 10, 35, 85); }); if (sum(C.en) < 150) { C.won = 1; C.st = 'after'; } else { say(C, '野戰告捷，殘兵逃回城中。'); var rz = window.V7Rissin ? V7Rissin.fx(G.state).raze : 0; if (rz > 0) { C.wall = Math.round(C.wall * (1 - rz)); say(C, '裂壁流言在城中傳開，守備鬆動，城防 −' + Math.round(rz * 100) + '%。'); } if (C.rest) { pass(C.rest); C = camp(); if (!C) return; C.stock = Math.max(0, C.stock - eat(sum(C.cmd)) * C.rest); C.rest = 0; if (gone()) return; } } } }
    else if (isField) { if (won) { C.won = 1; C.st = 'after'; } else if (C.quit) { C.won = 0; C.st = 'after'; } else say(C, '野戰失利，你帶著殘部退回城裡。'); }
    else { C.won = won ? 1 : 0; C.st = 'after'; }
    show();
  }
  function siegeUI(C) { // 野戰之後、攻城之前的整備
    frame('<div class="cp-h"><span>兵臨城下：' + esc(title(C)) + '</span></div><div class="cp-g"><div class="cp-p"><h3>戰況</h3>' + bars(C, sum(C.cmd)) + '軍糧約 ' + Math.floor(C.stock / Math.max(0.1, eat(sum(C.cmd)))) + ' 日' + enemyList(C) + '</div><div class="cp-p"><div class="cp-log">' + C.log.map(esc).join('<br>') + '</div><button class="cp-b go" data-s="storm">包圍城池，開始攻城</button><button class="cp-b" data-s="rest">先整隊休養 3 日<small>我軍士氣 +20，傷兵歸隊一些；守軍也會喘口氣。</small></button><button class="cp-b" data-s="back">見好就收，撤兵</button></div></div>', 'bg_dojo_jp');
    on('[data-s]', function (d) { siegeAct(d.s); });
  }
  function siegeAct(k) { var C = camp(); if (k === 'storm') { fight(C, false); return; } if (k === 'rest') { pass(3); if (gone()) return; C = camp(); C.stock -= eat(sum(C.cmd)) * 3; C.cmd.forEach(function (c) { c.mor = Math.min(100, c.mor + 20); c.sol = Math.min(c.max, c.sol + Math.round((c.max - c.sol) * 0.15)); }); C.en.forEach(function (c) { c.mor = Math.min(100, c.mor + 12); }); show(); return; } C.won = 0; C.quit = 1; C.st = 'after'; show(); }
  function yardUI(C) { // 守方：野戰失利後退回城中
    frame('<div class="cp-h"><span>退守：' + esc(title(C)) + '</span></div><div class="cp-g"><div class="cp-p"><h3>戰況</h3>' + bars(C, sum(C.cmd)) + enemyList(C) + '</div><div class="cp-p"><div class="cp-log">' + C.log.map(esc).join('<br>') + '</div><button class="cp-b go" data-y="hold">重整隊伍，死守城池</button><button class="cp-b" data-y="quit">開城撤退，保住人命</button></div></div>'); on('[data-y]', function (d) { if (d.y === 'hold') fight(C, false); else { C.won = 0; C.quit = 1; C.st = 'after'; show(); } });
  }

  /* ================= 戰後 ================= */
  async function after() {
    var s = G.state, C = camp(); if (C.aft) return; C.aft = 1; if (ov) ov.innerHTML = ''; var i, cityName = (C.sub ? V7Land.subName(C.k, C.sub) : K().by[C.k].castle), merit = 0, won = !!C.won, kill = Math.max(0, (C.en0 || 0) - sum(C.en));
    try {
      if (window.V7Rissin) { var rsl = Math.max(0, (C.n0 || 0) - sum(C.cmd)), rsa = V7Rissin.after(s, { won: won, lost: rsl, foe: kill }), rsm = Math.min(rsa.men, rsl); if (rsm > 0 && C.cmd[0]) C.cmd[0].sol += rsm; if (rsa.gold > 0) s.gold += rsa.gold; if (rsm > 0 || rsa.gold > 0) G._pushLog('職業技發動：' + (rsa.gold > 0 ? '得糧錢 ' + rsa.gold + ' 貫' : '') + (rsa.gold > 0 && rsm > 0 ? '、' : '') + (rsm > 0 ? '兵力補回 ' + rsm + ' 人' : '') + '。'); if (won) { V7Rissin.note(s, 'win'); if (C.role === 'atk' && !C.sub) { V7Rissin.note(s, 'castle'); if (window.V7Jinya) V7Jinya.give(s, 1, '攻下' + cityName); } } }
      if (won) {
        if (C.role === 'atk') { fame(6); merit = 90 + Math.round(kill / 25) + (C.soft ? 40 : 0); up('統御', 2); if (C.soft) up('魅力', 1); } else { fame(5); merit = 30 + Math.round(kill / 40); up('統御', 2); }
        C.en.forEach(function (e) { if (Math.random() < (C.soft ? 0.7 : 0.45) && C.role === 'atk' && !(isLord(e.cid) && lands(C.foe) > 1)) C.taken.push({ cid: e.cid }); });
        await V7Roads.ask({ t: C.role === 'atk' ? (C.soft ? '開城' : '勝鬨') : '敵軍退了', d: C.role === 'atk' ? (C.soft ? '城門緩緩打開，守將獨自走出來，把刀放在地上。' + cityName + '沒有再多流一滴血。' : cityName + '的天守插上了我軍的旗幟。') : '敵軍丟下一地的旗子，' + cityName + '守住了。', img: V7Hero.img(), bg: null, o: [['清點戰果：折損 ' + Math.max(0, (C.n0 || 0) - sum(C.cmd)) + '，敵損 ' + kill + '，功勳 +' + merit, 1]] });
      } else { if (!C.quit) fame(-3); await V7Roads.ask({ t: C.peace ? '議和' : C.quit ? '撤退' : '敗戰', d: C.peace ? '雙方交換誓書，各自收兵。' : C.quit ? '你下令收兵。帶得回去的人，比帶不回去的城重要。' : '兵敗如山倒。你在亂軍中被部下硬拉上馬，回頭只看得見煙。', img: V7Hero.img(), o: [['重整旗鼓：帶回 ' + sum(C.cmd) + ' 人', 1]] }); }
      wear(C); refund(C); s = G.state; if (C.gun && window.V7Gun) V7Gun.after(s, C, C.lent - Math.max(0, (C.n0 || 0) - sum(C.cmd)), won);
      if (!won && C.role === 'atk') { // 沒拿下城：交惡，整軍走回出發的地方
        var DP = s.flags.dipl; if (DP && !C.peace && C.foe >= 0) { if (DP.ally && DP.ally[C.foe]) { delete DP.ally[C.foe]; DP.rel[C.foe] = -60; } else DP.rel[C.foe] = Math.max(-100, Math.min((DP.rel[C.foe] || 0) - 20, -30)); }
        if (C.home != null && s.flags.kuni !== C.home) { var bd = V7Map.days(C.k, C.home) || 1; G.advanceDays(bd); s = G.state; s.flags.kuni = C.home; if (C.home === 0) G.moveTo('loc_kiyosu'); G._pushLog('你帶著隊伍走了 ' + bd + ' 天，退回' + K().by[C.home].n + '。'); }
      }
      if (C.sub) merit = Math.round(merit * 0.5); if (merit && s.career && s.career.rankLevel >= 1) V7Hyojo.addMerit(s, merit, (C.role === 'atk' ? '攻下' : '守住') + cityName);
      s.flags.camp = null; if (C.sub) { if (won) { V7Land.takeSub(s, C.k, C.sub); G._pushLog('【合戰】占下支城' + cityName + '，' + K().by[C.k].castle + '失去屏障。'); } } else window.dispatchEvent(new CustomEvent('v7siege', { detail: { mapId: 'camp', kuni: C.k, from: C.own, role: C.role, won: won, core: G } }));
      if (won) for (i = 0; i < C.taken.length; i++) await captive(C, C.taken[i]);
      if (won) await reward(C);
    } catch (e) { console.error('v7 campaign', e); }
    G.state.flags.camp = null; close(); R(); if (V7Roads) V7Hyojo.toast(won ? cityName + '之戰，勝利！' : cityName + '之戰結束');
  }
  function wear(C) { var A = arms(G.state), dead = clamp(1 - sum(C.cmd) / Math.max(1, C.n0 || 1), 0, 1); Object.keys(C.arms || {}).forEach(function (k) { A[k] = Math.max(0, A[k] - Math.round(Math.max(0, C.arms[k] - lentArms(C, k)) * dead)); }); if (C.n0 && window.V7Life) V7Life.tire(G.state, C.hurtMe ? 35 : 15); }
  function refund(C) { // 領地兵依損耗比例歸隊，剩糧入庫
    var s = G.state; if (C.from === null) return; var live = sum(C.cmd) / Math.max(1, C.n0 || 1); Object.keys(C.from || {}).forEach(function (i) { if (s.flags.conq && s.flags.conq[i]) V7Naisei.dom(s, i).t += Math.round(C.from[i] * Math.min(1, live)); }); if (C.fromH) V7Host.back(s, Math.round(C.fromH * Math.min(1, live))); s.flags.food = Math.round((s.flags.food || 0) + Math.max(0, C.stock || 0) * 0.5); C.from = null;
  }
  async function captive(C, t) {
    var s = G.state, c = chr(t.cid); if (!c) return; var ret = s.flags.ret || (s.flags.ret = { list: [], pool: [], poolM: '' }), room = V7Retainers.cap(s) > ret.list.length, me = V7Kuni.myFac(s), a = (s.affinity || {})[c.id] || 0, lord = isLord(c.id), D = s.flags.dipl || { rel: {}, infamy: 0 };
    var p = clamp((t.t ? 0.7 : 0.18) + ab('魅力') / 260 + a / 200 + s.stats.名望 / 500 - (lord ? 0.25 : 0) - (D.infamy || 0) / 150, 0.05, 0.95), ran = 80 + Math.round(((c.統御 || 50) + (c.武力 || 50)) * 1.2), O = [];
    O.push(['勸他為你效力（' + pct(p) + (room ? '' : '，家臣已滿') + '）', 'join', !room]); if (me != null && me >= 0) O.push(['押解給主君發落（功勳 +20）', 'send']); O.push(['鬆綁放他回去（好感 +15、名望 +2）', 'free'], ['要一筆贖金（+' + ran + ' 貫）', 'gold']); if (!lord && !t.t) O.push(['斬首（惡名 +6，此人從此消失）', 'kill']);
    var v = await V7Roads.ask({ t: t.t ? nameOf(c.id) + '依約倒戈' : '俘虜：' + nameOf(c.id), d: t.t ? '「我把前程押在你身上了。」' + c.name + '單膝跪地，等著你的答覆。' : c.name + '被押到帳前，' + (c.武力 >= 80 ? '眼神沒有半點退讓。「要殺就殺。」' : '衣甲破碎，沉默不語。') + '（統' + c.統御 + ' 武' + c.武力 + ' 智' + c.智力 + ' 政' + c.政治 + '）', img: face(c.id), o: O }), m = '';
    if (v === 'join') { if (Math.random() < p) { ret.list.push({ id: c.id, loy: t.t ? 50 : 55 + Math.round(a / 5), kuni: null }); aff(c.id, 10); m = c.name + '低下頭：「這條命，暫且寄在你這裡。」成為你的家臣。'; } else { aff(c.id, 5); m = c.name + '搖頭不肯。你敬他是條漢子，放他走了。好感 +5。'; } }
    else if (v === 'send') { V7Hyojo.addMerit(s, 20, '獻俘' + c.name); m = '主君很滿意。' + c.name + '的去留就看主君的意思了。'; } else if (v === 'free') { aff(c.id, 15); fame(2); if (C.foe >= 0) D.rel[C.foe] = clamp((D.rel[C.foe] || 0) + 5, -100, 100); m = c.name + '走出幾步，回頭深深一揖。'; }
    else if (v === 'gold') { s.gold += ran; aff(c.id, -5); m = '三天後贖金送到，人也走了。'; } else { (s.flags.dead = s.flags.dead || {})[c.id] = 1; V7Kuni.syncDead(s); D.infamy = (D.infamy || 0) + 6; if (C.foe >= 0) D.rel[C.foe] = clamp((D.rel[C.foe] || 0) - 15, -100, 100); m = c.name + '至死沒有求饒。消息很快傳遍了' + fn(C.foe) + '。'; }
    G._pushLog('【戰後】' + m); await V7Roads.tell(c.name, m, face(c.id));
  }
  async function reward(C) { // 論功行賞
    var s = G.state, L = C.cmd.filter(function (c) { return c.cid !== 'player'; }); if (!L.length) return; var g = 40 * L.length;
    var v = await V7Roads.ask({ t: '論功行賞', d: L.map(function (c) { return nameOf(c.cid); }).join('、') + '都看著你。', img: face(L[0].cid), o: [['重賞（−' + g * 3 + ' 貫，忠誠與好感大增）', 3, s.gold < g * 3], ['照規矩賞（−' + g + ' 貫）', 1, s.gold < g], ['只說一句「辛苦了」', 0]] });
    s.gold -= g * v; L.forEach(function (c) { var m = ((s.flags.ret || {}).list || []).filter(function (x) { return x.id === c.cid; })[0]; if (m) m.loy = clamp(m.loy + [-4, 6, 14][v === 3 ? 2 : v], 0, 100); aff(c.cid, [0, 3, 7][v === 3 ? 2 : v]); });
  }
  function arena(t) { // 借用合戰的全螢幕戰場
    css(); if (!ov) { ov = document.createElement('div'); ov.id = 'cp-ov'; document.body.appendChild(ov); } ov.style.backgroundImage = 'linear-gradient(#1a130ec0,#1a130ee8),url(' + V7Term.img('../assets/art2/bg/bg_dojo_jp.webp') + ')'; ov.innerHTML = '<div id="cp-in"><div class="cp-h"><span>' + esc(V7Term.t(t)) + '</span></div><div id="cp-bt"></div></div>'; return { box: document.getElementById('cp-bt'), close: close };
  }
  /* 從軍／助守：在別人的軍團裡當備隊大將，只能指揮自己這一隊 */
  async function serve(k, role, f, foe, o) { // o：自己帶的兵、士氣與副將
    o = o || {};
    var s = G.state, G2 = function (g, n) { return V7Kuni.garrison(s, k, 14, g).filter(function (c) { return V7Kuni.affil(c) === g; }).slice(0, n); }, us = G2(f, 3), th = G2(foe, 3 + rnd(2)); if (!us.length) us = V7Kuni.troops(s, k, 2, f); if (!th.length) th = V7Kuni.troops(s, k, 2, foe);
    us = us.filter(function (c) { return !th.includes(c); }); if (!us.length || !th.length) return null; var field = Math.random() < 0.6, my = o.men || 250 + V7Axis.cmdRank(s) * 90;
var A = arena((role === 'atk' ? '從軍' : '助守') + '：' + K().by[k].castle + '　你只指揮自己的備隊，其他隊伍聽軍團長' + us[0].name + '的號令');
    var U = unitsFrom(us, 430); U.splice(1, 0, { cid: 'player', type: bestType('player'), sol: my, max: my, mor: o.mor || 100 });
    var r = await V7War.battle({ kind: field ? 'field' : 'castle', k: k, ter: K().by[k].ter, role: role, own: 1, foe: foe, name: K().by[k].n + (field ? '野戰' : '攻城戰'), box: A.box, mine: U, en: unitsFrom(th, role === 'atk' && !field ? 330 : 430), typeOf: bestType, wall: 100, size: 's', stock: 300, estock: 220, pass: function () {}, aid: function () { return []; }, relief: function () { return []; } }); A.close();
    var m = r.mine.filter(function (x) { return x.cid === 'player'; })[0]; if (window.V7Life) V7Life.tire(G.state, m && m.wound ? 35 : 15); r.alive = m && !m.out; r.kill = r.kill || 0; return r;
  }
  /* 運糧：護送荷馱隊穿過圍城軍，送進城就解圍 */
  async function supply(k, f, foe) {
    var s = G.state, me = V7Hero.cid(), us = V7Kuni.garrison(s, k, 14, f).filter(function (c) { return V7Kuni.affil(c) === f && c.id !== me; }).slice(0, 2), th = V7Kuni.garrison(s, k, 14, foe).filter(function (c) { return V7Kuni.affil(c) === foe; }).slice(0, 3); if (!th.length) th = V7Kuni.troops(s, k, 2, foe); us = us.filter(function (c) { return !th.includes(c); }); var my = 320 + V7Axis.cmdRank(s) * 90, A = arena('運糧：把兵糧送進' + K().by[k].castle);
    var U = [{ cid: 'player', type: bestType('player'), sol: my, max: my, mor: 100 }, { cid: 'player', n: '荷馱', cart: 1, type: '足輕', sol: 260, max: 260, mor: 100, ab: { 統: 50, 武: 40, 智: 40 } }].concat(unitsFrom(us, 360));
    var r = await V7War.battle({ kind: 'field', cart: 1, k: k, ter: K().by[k].ter, role: 'atk', foe: foe, name: K().by[k].n + '運糧', box: A.box, mine: U, en: unitsFrom(th, 360), typeOf: bestType, pass: function () {}, aid: function () { return []; }, relief: function () { return []; } }); A.close(); if (window.V7Life) V7Life.tire(G.state, 18); return r;
  }
  /* 商家：馬市與鐵砲舖。鐵砲、大筒只有名匠聚集之地有貨 */
  var GUNK = { 10: 1, 11: 1, 4: 1, 5: 1, 43: 1, 52: 1, 20: 1, 60: 1, 16: 1 }, amsg = '';
  function shop() {
    var c = document.getElementById('arms-card'); if (!c) { c = document.createElement('section'); c.className = 'card'; c.id = 'arms-card'; c.style.gridColumn = '1/-1'; c.innerHTML = '<h2>馬市與鐵砲舖</h2><div id="arms-panel"></div>'; var ref = document.getElementById('siege-card') || document.getElementById('hyojo-card'); if (!ref) return; ref.parentNode.insertBefore(c, ref); }
    var s = G.state, A = arms(s), k = s.flags.kuni || 0, q = K() && K().by[k]; if (!q) return;
    function price(a) { return Math.max(2, Math.round(ARM[a].p * (a === 'horse' ? (q.ter === '平原' || q.ter === '雪國' ? 0.8 : 1.1) : 1) * (1 - ab('外交') / 600))); }
    document.getElementById('arms-panel').innerHTML = '<p>一匹馬或一挺砲裝備十個兵。平時備齊，開戰就不必付急調的高價；仗打完會按陣亡折損。</p>' + Object.keys(ARM).map(function (a) { var ok = a === 'horse' || GUNK[k], p = price(a); return '<p><b>' + ARM[a].n + '</b>　庫存 <b>' + A[a] + '</b>　' + (ok ? '每' + (a === 'horse' ? '匹 ' : '門 ') + p + ' 貫　' + [10, 30, 60].map(function (n) { return '<button data-ar="' + a + ':' + n + ':' + p + '"' + (s.gold < n * p ? ' disabled' : '') + '>買 ' + n + '（' + n * p + ' 貫）</button>'; }).join(' ') + (A[a] >= 10 ? ' <button data-ar="' + a + ':-10:' + Math.floor(p * 0.6) + '">賣 10</button>' : '') : '<small>這裡沒有砲匠。近江、攝津、紀伊、薩摩、肥前才買得到。</small>') + '</p>'; }).join('') + '<p style="color:#a33;min-height:1.3em">' + amsg + '</p>';
    document.querySelectorAll('[data-ar]').forEach(function (e) { e.onclick = function () { var v = e.dataset.ar.split(':'), n = +v[1], g = n * +v[2]; if (G.state.gold < g) return; G.state.gold -= g; arms(G.state)[v[0]] += n; amsg = (n > 0 ? '買進 ' : '賣出 ') + Math.abs(n) + '，' + (n > 0 ? '−' : '+') + Math.abs(g) + ' 貫。'; R(); }; });
  }
  function drop() { G.state.flags.camp = null; }
  function leave(won, why) { var C = camp(), s = G.state; refund(C); if (C.arm) V7Roads.arms(s).forEach(function (x) { delete x.hold; }); drop(); close(); R(); if (window.V7Auto) V7Auto.force(); }
  window.V7Campaign = { supply: supply, best: bestType,
    init: function (game, render) { G = game; R = render; V7War.bind(game); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { shop(); V7Kuni.syncDead(G.state); if (camp() && !ov && !V7Axis.open && !G.state.ending) { var C = camp(); if (C.aft) G.state.flags.camp = null; else show(); } } catch (e) { console.error(e); } }; },
    open: open, serve: serve, arena: arena, arms: arms, ARM: ARM, get busy() { return !!ov; }, _dbg: { camp: camp, act: act, siegeAct: siegeAct, total: total, cost: cost, show: show, PLAN: PLAN, sum: sum }
  };
})();
