/* v7.50 三國志10 類的「單挑」與「舌戰」。規則類別對照公開評測與說明：單挑一回合同時下三個指令、湊成順序就使出武技；
 * 舌戰以手牌比大小（盤面註記大勝或小勝），勝者把牌放進九宮盤，連成一線推動心理條。文字、數值、程式皆自寫。
 * V7SanDuel.duel({b, done, title}) → done(won, flee)；V7SanDuel.debate({b, title, hard, done}) → done(won)。b＝人物 id 或 {n, img, 武, 智, 魅, sk:[]}。 */
(function () {
  'use strict';
  var G, ov, B = null, FAST = 0;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function any(a) { return a[rnd(a.length)]; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wait(ms) { return FAST ? Promise.resolve() : new Promise(function (r) { setTimeout(r, ms); }); }
  function who(b) {
    if (b && typeof b === 'object') return { id: null, n: b.n, img: b.img != null ? b.img : '../assets/art2/hero/m_samurai_' + (b.cn ? 'sanguo' : 'sengoku') + '.webp', 武: b.武 || 50, 智: b.智 || 50, 魅: b.魅 || 50, sk: b.sk || [] };
    var c = G.getCharacterById(b); return { id: b, n: c.name, img: V7Axis.face(b) || '', 武: c.武力 || 40, 智: c.智力 || 40, 魅: Math.round(((c.魅力 || 40) + (c.外交 || 40)) / 2), sk: V7San.skillsOf(c) };
  }
  function me() { var a = G.state.abil || {}; return { me: 1, n: V7Hero.name(), img: V7Hero.img(), 武: a.武力 || 40, 智: a.智力 || 40, 魅: Math.round(((a.魅力 || 40) + (a.外交 || 40)) / 2), sk: V7San.mine() }; }
  function open(bg) { css(); if (ov) ov.remove(); ov = document.createElement('div'); ov.id = 'sd-ov'; ov.style.backgroundImage = 'linear-gradient(rgba(20,12,6,.35),rgba(20,12,6,.6)),url(' + bg + ')'; ov.innerHTML = '<div id="sd-in"></div>'; document.body.appendChild(ov); }
  function close() { if (ov) ov.remove(); ov = null; B = null; }
  function face(u, s) { return '<div class="sd-f' + (u.sh ? ' sh' : '') + (u.stun ? ' st' : '') + '">' + (u.img ? '<img src="' + u.img + '" alt="">' : '<span>' + esc(u.n[0]) + '</span>') + (u.pop ? '<em>' + u.pop + '</em>' : '') + '<b>' + esc(u.n) + '</b>' + s + '</div>'; }

  /* ================= 單挑 ================= */
  var CM = { 突: ['突刺', '#b3202a', '最強，怕閃避'], 斬: ['揮斬', '#c7681a', '勝格擊，怕閃避'], 払: ['格擊', '#2f7fb8', '傷害低，閃不掉'], 避: ['閃避', '#1e8449', '躲開突刺與揮斬，對手失衡'], 防: ['招架', '#6b5630', '傷害減七成'] };
  var RK = { 突: 3, 斬: 2, 払: 1 }, DM = { 突: 17, 斬: 12, 払: 8 };
  /* 武技：順序湊齊就在第三擊後使出 [名, 順序, 所需特技, 效果說明] */
  var WZ = [['追風擊', '払払斬', null, '追加一擊'], ['神速擊', '払斬突', null, '追加重擊'], ['三段突', '突突突', '三段', '連刺三槍'], ['螺旋突', '斬突突', '螺旋', '貫穿招架的一槍'], ['調息', '避防避', '回復', '體力回復'], ['提氣', '避払払', '氣合', '下一回合威力大增'], ['氣炎斬', '斬斬斬', '氣炎', '最強的一刀']];
  function can(u, w) { return !w[2] || u.sk.indexOf(w[2]) >= 0; }
  function deal(u, n) { while (u.hand.length < n) { var r = Math.random(); u.hand.push(r < 0.24 ? '突' : r < 0.52 ? '斬' : r < 0.76 ? '払' : r < 0.9 ? '避' : '防'); } }
  function has(h, seq) { var c = h.slice(); return seq.split('').every(function (x) { var i = c.indexOf(x); if (i < 0) return false; c.splice(i, 1); return true; }); }
  function aiPick(u) { // 能湊武技就湊；體力低時先調息；其餘挑強的
    var W = WZ.filter(function (w) { return can(u, w) && has(u.hand, w[1]) && (w[0] !== '調息' || u.hp < u.max * 0.55); }); if (W.length && Math.random() < 0.45 + u.智 / 300) return W[W.length - 1][1].split('');
    var h = u.hand.slice().sort(function () { return Math.random() - 0.5; }), o = []; while (o.length < 3) o.push(h.pop()); return o;
  }
  function duel(o) {
    if (B) return; open(o.bg || '../assets/bg/battle.jpg'); var a = me(), b = who(o.b); [a, b].forEach(function (u) { u.max = u.hp = Math.round(70 + u.武 * 0.9); u.hand = []; u.pw = 1; deal(u, 7); }); if (G.state.flags.sick) a.hp = Math.round(a.hp * 0.8);
    B = { t: 'duel', a: a, b: b, o: o, q: [], rd: 1, log: [o.title || b.n + '策馬上前：「來將通名！」'], busy: 0 }; plan(); draw();
  }
  function plan() { var B0 = B; B0.eq = aiPick(B0.b); B0.see = B0.a.智 >= B0.b.智 ? rnd(3) : B0.a.智 >= B0.b.智 - 20 && B0.rd % 2 ? rnd(3) : -1; }
  function hurt(u, v, t, n) { v = Math.max(1, Math.round(v * (0.78 + u.武 / 300) * (1 + (u.武 - t.武) / 300) * u.pw * (0.88 + Math.random() * 0.24))); t.hp = Math.max(0, t.hp - v); t.pop = '−' + v; t.sh = 1; B.log.unshift(u.n + n + '，' + t.n + '受傷 ' + v + '。'); }
  function swing(x, y, A, D) { // x 出 A，y 出 D（x 為攻擊方）
    var N = CM[A][0]; if (D === '避' && !y.stun) { if (A === '払') { hurt(x, DM.払, y, '的格擊追上了閃身的對手'); return; } y.pop = '閃'; x.stun = 1; B.log.unshift(y.n + '閃過' + x.n + '的' + N + '，' + x.n + '一時失衡！'); return; }
    if (D === '防' && !y.stun) { if (A === '突' ? y.sk.indexOf('彈返') >= 0 : y.sk.indexOf('受返') >= 0) { hurt(y, DM[A] * 0.9, x, A === '突' ? '彈開槍尖順勢反擊' : '架住兵刃回了一刀'); if (A === '突') x.stun = 1; return; } hurt(x, DM[A] * 0.3, y, '的' + N + '被架住'); return; }
    hurt(x, DM[A] * (y.stun ? 1.3 : 1), y, (y.stun ? '趁對手失衡' : '') + N);
  }
  async function go() {
    var a = B.a, b = B.b, P = B.q.map(function (i) { return a.hand[i]; }), Q = B.eq, B0 = B; B.busy = 1; B.log = []; B.sa = P; a.pw0 = a.pw; b.pw0 = b.pw;
    for (var i = 0; i < 3; i++) {
      B.i = i; a.pop = b.pop = null; a.sh = b.sh = 0; var sa = a.stun, sb = b.stun, x = P[i], y = Q[i], ra = sa ? 0 : RK[x] || 0, rb = sb ? 0 : RK[y] || 0;
      if (sa && RK[y] && !sb) swing(b, a, y, x); else if (sb && RK[x] && !sa) swing(a, b, x, y); else if (ra && rb) { if (ra > rb) swing(a, b, x, y); else if (rb > ra) swing(b, a, y, x); else { var w = Math.random() < 0.5 + (a.武 - b.武) / 90; B.log.unshift('兩人同時' + CM[x][0] + '，兵刃相交！'); hurt(w ? a : b, DM[x] * 0.55, w ? b : a, '力道更勝一籌'); } } else if (ra) swing(a, b, x, y); else if (rb) swing(b, a, y, x); else B.log.unshift('兩人繞著圈子，誰也沒有出手。');
      if (sa) a.stun = 0; if (sb) b.stun = 0; draw(); await wait(620); if (B !== B0) return; if (!a.hp || !b.hp) break;
    }
    a.pw = b.pw = 1; var W = [[a, b, P], [b, a, Q]].map(function (z) { var w = WZ.filter(function (w) { return can(z[0], w) && z[2].join('') === w[1]; })[0]; return w && [z[0], z[1], w]; }).filter(Boolean).sort(function (p, q) { return (q[2][0] === '調息') - (p[2][0] === '調息') || p[0].武 < q[0].武 ? 1 : -1; });
    for (var j = 0; j < W.length && a.hp && b.hp; j++) { var u = W[j][0], t = W[j][1], n = W[j][2][0]; a.pop = b.pop = null; a.sh = b.sh = 0; B.big = n; B.log.unshift('◆ ' + u.n + '使出「' + n + '」！'); if (n === '調息') { var h = Math.round(u.max * 0.22); u.hp = Math.min(u.max, u.hp + h); u.pop = '+' + h; } else if (n === '提氣') { u.pw = 1.6; u.pop = '氣'; } else hurt(u, { 追風擊: 13, 神速擊: 20, 三段突: 28, 螺旋突: 34, 氣炎斬: 40 }[n], t, '的「' + n + '」命中'); draw(); await wait(900); if (B !== B0) return; }
    B.big = null; if (!a.hp || !b.hp) return fin(b.hp <= 0 && a.hp > 0);
    B.q.slice().sort(function (p, q) { return q - p; }).forEach(function (k) { a.hand.splice(k, 1); }); Q.forEach(function (k) { var z = b.hand.indexOf(k); if (z >= 0) b.hand.splice(z, 1); }); deal(a, 7); deal(b, 7); B.q = []; B.sa = null; B.rd++; B.busy = 0; B.i = null; a.pop = b.pop = null; a.sh = b.sh = 0;
    if (B.rd > 12) { B.log.unshift('兩人鬥到日頭偏西，仍分不出高下，各自勒馬。'); return fin(a.hp / a.max > b.hp / b.max); } plan(); draw();
  }
  function fin(won, flee) { var o = B.o, t = B.t, b = B.b, u = B.a; B.over = 1; B.busy = 1; V7San.after(t, won, flee, u.hp === u.max); if (FAST) { close(); return o.done && o.done(won, flee); } var T = t === 'duel' ? flee ? '你撥馬而走，' + b.n + '沒有追來。' : won ? b.n + '滾鞍落馬，再也舉不起兵器。' : '你被挑落馬下，只能撐著地喘氣。' : won ? b.n + '低下頭，再也說不出一句話。' : '你張口結舌，滿座的人都看著你。'; draw('<div class="sd-end"><h2>' + (flee ? '平手' : won ? '勝' : '敗') + '</h2><p>' + esc(T) + '</p><button id="sd-ok">繼續</button></div>'); $('sd-ok').onclick = function () { close(); if (o.done) o.done(won, !!flee); }; }
  function flee() { if (B.busy) return; if (Math.random() < cl(0.5 + (B.a.武 - B.b.武) / 150, 0.25, 0.85)) return fin(false, true); B.log.unshift('你剛撥轉馬頭，就被' + B.b.n + '截住！'); hurt(B.b, 14, B.a, '從背後揮來一刀'); if (!B.a.hp) return fin(false); draw(); }
  function bar(u) { return '<div class="sd-hp"><i style="width:' + u.hp / u.max * 100 + '%"></i></div><small>體力 ' + u.hp + '／' + u.max + '　武力 ' + u.武 + (u.pw > 1 ? '　<b style="color:#ffb347">氣勢高漲</b>' : '') + '</small>'; }
  function card(k, at) { return '<button class="sd-c" ' + (at || 'disabled') + ' style="background:' + CM[k][1] + '"><b>' + k + '</b><small>' + CM[k][0] + '</small></button>'; }
  function drawDuel(end) {
    var a = B.a, b = B.b, hid = '<span class="sd-c hid"><b>？</b></span>', h = '<div class="sd-top"><b>單挑　第 ' + B.rd + ' 回合</b><button data-x="flee"' + (B.busy ? ' disabled' : '') + '>撥馬而走</button></div>' + (B.big ? '<div class="sd-big">' + B.big + '</div>' : '') + '<div class="sd-v">' + face(a, bar(a)) + '<div class="sd-mid">' + [0, 1, 2].map(function (i) { var x = B.sa ? B.sa[i] : B.q[i] != null ? a.hand[B.q[i]] : null, y = B.sa && i <= B.i || i === B.see ? B.eq[i] : null; return '<div class="sd-r' + (B.i === i ? ' on' : '') + '">' + (x ? card(x) : '<span class="sd-c emp"></span>') + '<i>' + (i + 1) + '</i>' + (y ? card(y) : hid) + '</div>'; }).join('') + '</div>' + face(b, bar(b)) + '</div>';
    if (!B.busy) h += '<div class="sd-h">' + a.hand.map(function (k, i) { return B.q.indexOf(i) >= 0 ? '<span class="sd-c emp"></span>' : card(k, 'data-c="' + i + '"'); }).join('') + '</div><div class="sd-b"><button data-x="undo"' + (B.q.length ? '' : ' disabled') + '>重選</button><button class="go" data-x="go"' + (B.q.length === 3 ? '' : ' disabled') + '>出招</button><button data-x="auto">代我出招</button></div><p class="sd-w">' + WZ.filter(function (w) { return can(a, w); }).map(function (w) { return '<button data-w="' + w[1] + '"' + (has(a.hand, w[1]) ? '' : ' disabled') + '>' + w[0] + '　' + w[1].split('').join('→') + '<small>' + w[3] + '</small></button>'; }).join('') + '</p>' + (B.see >= 0 ? '<p class="sd-n">你看出對手第 ' + (B.see + 1) + ' 手的架勢。</p>' : '');
    return h + '<div class="sd-l">' + B.log.slice(0, 6).map(esc).join('<br>') + '</div><details class="sd-n"><summary>規則</summary>突刺勝揮斬、揮斬勝格擊。閃避能躲開突刺與揮斬，讓對手下一手失衡；格擊閃不掉。三手的順序湊齊，就會在最後使出武技。智力高過對手時能看穿一手。</details>' + (end || '');
  }

  /* ================= 舌戰 ================= */
  var BT = { 道理: '#2f7fb8', 利害: '#c78a1a', 情義: '#b8372f' }, KD = { 集中: ['aux', '#1e8449', '放上盤後，之後每次說中都更有力'], 威壓: ['aux', '#444b57', '放上盤後，每回合壓迫對手'], 揚足: ['atk', '#7a4fb0', '抓語病，勝過一般論點', 1, 24], 論破: ['atk', '#7a4fb0', '駁倒對方，並拿掉盤上一張牌', 2, 32], 挑發: ['atk', '#a3527f', '激怒對手，令他下回合說不出話', 3, 22], 面罵: ['atk', '#8a1a1a', '破口大罵，最強的攻擊', 4, 44], 抗弁: ['auto', '#5c7d2e', '備著，自動擋下一次攻擊牌'], 反論: ['auto', '#3a7d2e', '備著，自動把攻擊牌彈回去'], 惑亂: ['sp', '#6b5630', '把盤面全部打亂'], 再考: ['sp', '#6b5630', '手牌全部換新'] };
  function kd(c) { return BT[c.t] ? 'base' : KD[c.t][0]; }
  function drawC(u) { var L = ['集中', '集中', '惑亂', '再考'].concat(u.sk.filter(function (k) { return KD[k]; })), r = Math.random(), t = r < 0.7 ? any(Object.keys(BT)) : any(L), c = { t: t }; if (BT[t] || KD[t][0] === 'aux') c.n = cl(1 + rnd(9), 1, 9); return c; }
  function fill(u) { while (u.hand.length < 5) u.hand.push(drawC(u)); if (!u.hand.some(function (c) { return BT[c.t]; })) u.hand[0] = { t: any(Object.keys(BT)), n: 1 + rnd(9) }; }
  function debate(o) {
    if (B) return; open(o.bg || '../assets/bg/dlg_hall.jpg'); var a = me(), b = who(o.b); [a, b].forEach(function (u) { u.hand = []; fill(u); }); B = { t: 'deb', a: a, b: b, o: o, v: cl(Math.round((a.智 + a.魅 - b.智 - b.魅) / 5 - (o.hard || 0)), -45, 45), cell: Array(9).fill(null), hi: Math.random() < 0.5, rd: 1, log: [o.title || b.n + '：「願聞高見。」'], busy: 0 }; draw();
  }
  var LN = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  function lines(cell) { return LN.map(function (l) { var T = l.map(function (i) { return cell[i] && BT[cell[i].t] ? cell[i].t : null; }); if (T.indexOf(null) >= 0) return null; if (T[0] === T[1] && T[1] === T[2]) return [l, 50, T[0] + '一氣貫通']; if (T[0] !== T[1] && T[1] !== T[2] && T[0] !== T[2]) return [l, 28, '情理兼備']; return null; }).filter(Boolean); }
  function bestCell(cell, c) { var F = cell.map(function (x, i) { return x ? -1 : i; }).filter(function (i) { return i >= 0; }), best = [-1, F[0]]; F.forEach(function (i) { var z = cell.slice(); z[i] = c; var s = lines(z).reduce(function (t, l) { return t + l[1]; }, 0) + Math.random() * 3 + (i === 4 ? 2 : 0); if (s > best[0]) best = [s, i]; }); return best[1]; }
  function push(u, n) { B.v = cl(Math.round(B.v + (u.me ? n : -n)), -100, 100); u.pop = '▲' + Math.round(n); }
  function aiCard(u, foe) { // 對手的盤算：缺盾先備，壓低勝算時換牌，否則挑最有利的數字
    var hi = B.hi, S = u.hand.map(function (c, i) { var k = kd(c), s = 0; if (k === 'base') s = (hi ? c.n : 10 - c.n) * 2 + 4; else if (k === 'aux') s = (hi ? c.n : 10 - c.n) * 1.7 + 2; else if (k === 'atk') s = foe.sh ? 4 : 13 + KD[c.t][3] * 3; else if (k === 'auto') s = u.sh ? 0 : 9; else s = c.t === '再考' ? 6 : 3; return [s + Math.random() * (14 - u.智 / 10), i]; }).sort(function (p, q) { return q[0] - p[0]; }); return S[0][1];
  }
  async function say(i) {
    if (B.busy) return; var B0 = B, a = B.a, b = B.b, x = a.mute ? null : a.hand[i], j = b.mute ? -1 : aiCard(b, a), y = j < 0 ? null : b.hand[j]; B.busy = 1; B.log = []; a.pop = b.pop = null; B.px = x; B.py = y; if (x) a.hand.splice(i, 1); if (y) b.hand.splice(j, 1); a.mute = b.mute = 0; draw(); await wait(550); if (B !== B0) return;
    var kx = x ? kd(x) : 'none', ky = y ? kd(y) : 'none', win = null;
    [[a, x, kx], [b, y, ky]].forEach(function (z) { if (z[2] === 'auto') { z[0].sh = z[1].t; B.log.unshift(z[0].n + '不動聲色，備好了' + z[1].t + '。'); var t = z[0] === a ? b : a; if (t.sh && t !== z[0]) { t.sh = null; } } if (z[2] === 'sp') { if (z[1].t === '再考') { z[0].hand = []; B.log.unshift(z[0].n + '沉吟片刻，重新整理思路。'); } else { B.cell.sort(function () { return Math.random() - 0.5; }); B.log.unshift(z[0].n + '東拉西扯，把話題攪得一團亂。'); } } });
    function strike(u, t, c) { var d = KD[c.t]; if (t.sh) { B.log.unshift(t.n + (t.sh === '反論' ? '早有準備，把話原封不動還了回去！' : '從容擋下這番攻擊。')); if (t.sh === '反論') push(t, d[4]); t.sh = null; return; } push(u, d[4]); B.log.unshift(u.n + { 揚足: '抓住語病：「閣下方才所言，豈非自相矛盾？」', 論破: '一句話駁倒了對方的立論！', 挑發: '冷笑一聲，' + t.n + '氣得臉色發青。', 面罵: '拍案而起，罵得' + t.n + '抬不起頭！' }[c.t]); if (c.t === '挑發') t.mute = 1; if (c.t === '論破') { var F = B.cell.map(function (q, k) { return q && q.o !== !!u.me ? k : -1; }).filter(function (k) { return k >= 0; }); if (F.length) B.cell[any(F)] = null; } }
    if (kx === 'atk' && ky === 'atk') { var d = KD[x.t][3] - KD[y.t][3]; if (d > 0) strike(a, b, x); else if (d < 0) strike(b, a, y); else B.log.unshift('兩人互不相讓，吵成一團。'); }
    else if (kx === 'atk') strike(a, b, x); else if (ky === 'atk') strike(b, a, y);
    else { var nx = x && x.n, ny = y && y.n; if (nx && ny) win = nx === ny ? null : (nx > ny) === B.hi ? a : b; else win = nx ? a : ny ? b : null; if (nx && ny && nx === ny) B.log.unshift('兩人說到同一處，誰也沒佔上風。'); }
    if (win) {
      var c = win === a ? x : y, f = win === a ? y : x, foc = B.cell.filter(function (q) { return q && q.t === '集中' && q.o === !!win.me; }).length; if (BT[c.t]) { push(win, cl(11 + (f && f.n ? Math.abs(c.n - f.n) * 1.8 : 8) + foc * 8 + (win.智 - (win === a ? b : a).智) / 5, 4, 60)); B.log.unshift(win.n + '說之以' + c.t + '，' + (win === a ? b : a).n + '一時無言。'); } else B.log.unshift(win.n + (c.t === '集中' ? '凝神靜氣，思路越來越清楚。' : '目光如炬，滿座為之一靜。'));
      if (!B.cell.some(function (q) { return !q; })) { var old = B.cell.map(function (q, k) { return k; }).sort(function (p, q) { return B.cell[p].at - B.cell[q].at; }).slice(0, 3); old.forEach(function (k) { B.cell[k] = null; }); }
      var put = { t: c.t, n: c.n, o: !!win.me, at: B.rd }, at; if (win.me && !FAST && !B.auto) { B.pick = put; draw(); at = await new Promise(function (r) { B.res = r; }); if (B !== B0) return; B.pick = null; } else at = bestCell(B.cell, put); B.cell[at] = put; draw(); await wait(300); if (B !== B0) return;
      var L = lines(B.cell); if (L.length) { var sum = 0; L.forEach(function (l) { sum += l[1]; l[0].forEach(function (k) { if (B.cell[k]) B.cell[k].hit = 1; }); B.log.unshift('◆ ' + win.n + '「' + l[2] + '」，滿堂動容！'); }); push(win, sum); B.big = L[0][2]; draw(); await wait(900); if (B !== B0) return; B.big = null; B.cell = B.cell.map(function (q) { return q && q.hit ? null : q; }); }
    }
    [a, b].forEach(function (u) { var n = B.cell.filter(function (q) { return q && q.t === '威壓' && q.o === !!u.me; }).length; if (n) { push(u, 4 * n * (n + 1) / 2); B.log.unshift(u.n + '的威壓仍籠罩全場。'); } fill(u); });
    if (Math.abs(B.v) >= 100) return fin(B.v > 0); B.rd++; if (B.rd > 40) return fin(B.v > 0); B.hi = Math.random() < 0.5; draw(); await wait(500); if (B !== B0) return; B.px = B.py = null; B.busy = 0; if (a.mute) { B.log.unshift('你氣得說不出話來……'); return say(-1); } draw(); if (B.auto) say(aiCard(a, b));
  }
  function tcard(c, at) { var b = BT[c.t]; return '<button class="sd-c t" ' + (at || 'disabled') + ' style="background:' + (b || KD[c.t][1]) + '" title="' + (b ? '' : KD[c.t][2]) + '"><b>' + (c.n || '◆') + '</b><small>' + c.t + '</small></button>'; }
  function drawDeb(end) {
    var a = B.a, b = B.b, inf = function (u) { return '<small>智力 ' + u.智 + '　魅力 ' + u.魅 + (u.sh ? '<br><b style="color:#9be07a">備有' + u.sh + '</b>' : '') + (u.mute ? '<br>氣結' : '') + '</small>'; }, best = B.pick ? bestCell(B.cell, B.pick) : -1;
    var h = '<div class="sd-top"><b>舌戰　第 ' + B.rd + ' 回合</b><span class="sd-hi" style="background:' + (B.hi ? '#b3202a' : '#1f5fa8') + '">' + (B.hi ? '大' : '小') + '者勝</span><button data-x="auto"' + (B.over ? ' disabled' : '') + '>' + (B.auto ? '自己來' : '代我開口') + '</button></div><div class="sd-psy"><i style="width:' + (50 + B.v / 2) + '%"></i></div>' + (B.big ? '<div class="sd-big">' + B.big + '</div>' : '') + '<div class="sd-v">' + face(a, inf(a) + (B.px ? tcard(B.px) : '')) + '<div class="sd-g">' + B.cell.map(function (c, i) { return c ? '<div class="sd-q" style="background:' + (BT[c.t] || KD[c.t][1]) + ';border-color:' + (c.o ? '#6fb7ff' : '#ff8a7a') + (c.hit ? ';box-shadow:0 0 14px #ffe27a' : '') + '">' + c.t + '</div>' : '<div class="sd-q' + (B.pick ? ' ok' + (i === best ? ' bs' : '') : '') + '"' + (B.pick ? ' data-g="' + i + '"' : '') + '></div>'; }).join('') + '</div>' + face(b, inf(b) + (B.py ? tcard(B.py) : '')) + '</div>';
    h += B.pick ? '<p class="sd-n"><b>選一格放下「' + B.pick.t + '」。</b>同一種論點連成一線威力最大，三種各一也算。</p>' : ''; h += '<div class="sd-h">' + a.hand.map(function (c, i) { return tcard(c, B.busy ? '' : 'data-t="' + i + '"'); }).join('') + '</div>';
    return h + '<div class="sd-l">' + B.log.slice(0, 5).map(esc).join('<br>') + '</div><details class="sd-n"><summary>規則</summary>每回合雙方各出一張，看牌面註記是大者勝還是小者勝。贏的人推動心理條，並把牌放上九宮盤，道理、利害、情義三張同類或三類各一連成一線就能猛推。攻擊牌勝過一般論點，但會被抗弁擋下、被反論彈回。把條推到底就贏。</details>' + (end || '');
  }

  function draw(end) {
    if (!ov || FAST) return; var b = $('sd-in'); b.innerHTML = B.t === 'duel' ? drawDuel(end) : drawDeb(end); if (end) return;
    b.querySelectorAll('[data-c]').forEach(function (e) { e.onclick = function () { if (B.q.length < 3) { B.q.push(+e.dataset.c); draw(); } }; });
    b.querySelectorAll('[data-w]').forEach(function (e) { e.onclick = function () { lay(e.dataset.w); draw(); }; });
    b.querySelectorAll('[data-t]').forEach(function (e) { e.onclick = function () { say(+e.dataset.t); }; });
    b.querySelectorAll('[data-g]').forEach(function (e) { e.onclick = function () { if (B.res) { var r = B.res; B.res = null; r(+e.dataset.g); } }; });
    b.querySelectorAll('[data-x]').forEach(function (e) { e.onclick = function () { var k = e.dataset.x; if (k === 'undo') { B.q = []; draw(); } else if (k === 'go') go(); else if (k === 'flee') flee(); else if (B.t === 'duel') { lay(aiPick(B.a).join('')); go(); } else { B.auto = !B.auto; if (B.auto && B.res) { var r = B.res; B.res = null; r(bestCell(B.cell, B.pick)); } else if (B.auto && !B.busy) say(aiCard(B.a, B.b)); else draw(); } }; });
  }
  function lay(seq) { B.q = []; seq.split('').forEach(function (k) { var i = B.a.hand.findIndex(function (x, n) { return x === k && B.q.indexOf(n) < 0; }); if (i >= 0) B.q.push(i); }); }
  function css() {
    if ($('sd-css')) return; var s = document.createElement('style'); s.id = 'sd-css';
    s.textContent = '#sd-ov{position:fixed;inset:0;z-index:9500;background:#1a120c center/cover;overflow:auto;color:#ffefd6}#sd-in{max-width:980px;margin:0 auto;padding:12px;position:relative;min-height:100%;box-sizing:border-box}.sd-top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-size:18px}.sd-hi{padding:4px 18px;border-radius:20px;font-weight:700;color:#fff}.sd-v{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center}.sd-f{position:relative;text-align:center;background:rgba(20,12,6,.72);border:2px solid #8a6d3b;border-radius:10px;padding:8px;min-width:0}.sd-f img,.sd-f>span{display:block;width:100%;height:clamp(110px,30vh,260px);object-fit:cover;object-position:top;border-radius:6px;background:linear-gradient(#cbb68a,#8d7446)}.sd-f>span{font-size:70px;line-height:2}.sd-f>b{display:block;font-size:18px;margin-top:4px}.sd-f small{font-size:13px}.sd-f.sh{animation:sdsh .3s}.sd-f.st{border-color:#e8d23a}.sd-f em{position:absolute;left:0;right:0;top:26%;font:900 34px sans-serif;color:#ff5a3a;text-shadow:0 0 5px #fff,0 0 5px #fff;animation:sdup .7s}.sd-hp{height:12px;background:#3a2a22;border-radius:6px;overflow:hidden;margin:5px 0}.sd-hp i{display:block;height:100%;background:linear-gradient(#e8a33a,#c0392b);transition:width .3s}' +
      '.sd-mid{display:flex;flex-direction:column;gap:6px}.sd-r{display:flex;gap:6px;align-items:center;padding:3px;border-radius:8px}.sd-r.on{background:rgba(255,210,100,.35)}.sd-r i{font-style:normal;width:16px;text-align:center}.sd-c{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;width:62px;height:66px;border:2px solid #f0dcae;border-radius:8px;color:#fff;padding:0;box-sizing:border-box;opacity:1!important}.sd-c b{font-size:25px;line-height:1.1}.sd-c small{font-size:12px}.sd-c.hid{background:#3a2a22}.sd-c.emp{border-style:dashed;border-color:#8a7a5a}.sd-h{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:12px 0 8px}.sd-h .sd-c{height:78px}.sd-h button.sd-c:not([disabled]){cursor:pointer}.sd-h button.sd-c:not([disabled]):hover{transform:translateY(-6px)}.sd-b{text-align:center}.sd-b button,.sd-top button,#sd-ok{padding:9px 20px;margin:0 4px;border-radius:8px;border:1px solid #c9ae7a;background:#fff8e6;color:#3a2412;font-size:16px}.sd-b .go,#sd-ok{background:#8a2a1a;color:#fff}.sd-ov button[disabled]{opacity:.45}.sd-b button[disabled]{opacity:.45}.sd-w{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin:8px 0}.sd-w button{background:rgba(255,248,230,.92);border:1px solid #c9ae7a;border-radius:7px;padding:4px 10px;color:#3a2412;font-size:14px}.sd-w button[disabled]{opacity:.4}.sd-w small{display:block;color:#7a5a2a}.sd-l{background:rgba(20,12,6,.75);border-radius:8px;padding:8px 12px;min-height:90px;font-size:15px;line-height:1.6;margin-top:8px}.sd-n{font-size:14px;margin:6px 2px;text-align:center;color:#ffe9b0}' +
      '.sd-psy{height:20px;background:#a83226;border-radius:10px;overflow:hidden;border:2px solid #f0dcae;margin-bottom:10px}.sd-psy i{display:block;height:100%;background:#2a68b0;transition:width .4s}.sd-g{display:grid;grid-template-columns:repeat(3,74px);gap:5px}.sd-q{height:62px;border:3px solid #8a7a5a;border-radius:8px;display:flex;align-items:center;justify-content:center;background:rgba(20,12,6,.6);font-weight:700;font-size:16px;color:#fff}.sd-q.ok{cursor:pointer;border-color:#ffe27a;border-style:dashed}.sd-q.bs{background:rgba(255,226,122,.4)}.sd-f .sd-c{display:flex;margin:5px auto 0;height:54px}.sd-big{position:absolute;left:0;right:0;top:34%;text-align:center;font:900 54px serif;color:#ffe27a;text-shadow:0 0 12px #a02000,0 0 4px #000;z-index:5;pointer-events:none;animation:sdup .9s}.sd-end{position:fixed;inset:0;background:rgba(0,0,0,.65);display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:9;padding:20px;text-align:center}.sd-end h2{font-size:60px;margin:0;color:#ffe27a}.sd-end p{font-size:19px}@keyframes sdsh{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}@keyframes sdup{from{transform:translateY(16px);opacity:.2}}' +
      '@media(max-width:640px){.sd-v{gap:5px}.sd-f{padding:4px}.sd-f img{height:110px}.sd-c{width:42px;height:50px}.sd-c b{font-size:19px}.sd-c small{font-size:10px}.sd-h .sd-c{width:46px;height:62px}.sd-g{grid-template-columns:repeat(3,48px);gap:3px}.sd-q{height:46px;font-size:12px;border-width:2px}.sd-r{gap:3px}.sd-r i{width:9px}.sd-f small{font-size:11px}.sd-big{font-size:36px}.sd-b button{padding:9px 13px}}'; document.head.appendChild(s);
  }
  window.V7SanDuel = { bind: function (g) { G = g; }, duel: duel, debate: debate, get busy() { return !!B; }, WZ: WZ, KD: KD, _dbg: { get B() { return B; }, fast: function (v) { FAST = v; }, say: say, go: go, lay: lay, aiPick: aiPick, aiCard: aiCard, close: close } };
})();
