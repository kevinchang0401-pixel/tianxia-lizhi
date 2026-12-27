/* v8.15 野戰陣形：魚鱗、鶴翼、鋒矢、長蛇、衡軛、偃月、雁行、方圓。回合合戰與即時會戰共用。
 * 規則類別對照《信長之野望・烈風傳》的公開攻略（野戰八種陣形、相剋、依大將能力可用）；數值、文字、程式自寫。
 * 陣形只在陸上野戰有效；攻城、巷戰、海戰不列陣。軍議時選的陣放在 flags.camp.jin，對手的陣放在 flags.camp.ejin。 */
(function () {
  'use strict';
  /* [名, 說明, 需要, 能力門檻, 攻, 射, 防, 速, 各兵種加成, 站位（前後, 上下；第一個是大將）] */
  var J = {
    gyo: ['魚鱗', '層層相疊，中央突破', '', null, 1.08, 1, 1.02, 1, { 足輕: 1.05 }, [[0, 4], [2, 4], [1, 3], [1, 5], [1, 4]]],
    kaku: ['鶴翼', '張開兩翼，包圍來敵', '', null, 1.03, 1.08, 1, 1, { 鐵砲: 1.05 }, [[0, 4], [1, 3], [1, 5], [2, 1], [2, 7]]],
    hoshi: ['鋒矢', '一點直刺，有去無回', '武 70', function (u) { return u.武 >= 70; }, 1.17, 0.96, 0.95, 1.15, { 騎馬: 1.06 }, [[0, 4], [3, 4], [2, 3], [2, 5], [1, 4]]],
    hebi: ['長蛇', '首尾相應，行進最快', '統 60', function (u) { return u.統 >= 60; }, 1, 1, 1, 1.25, { 騎馬: 1.05, 忍者: 1.08 }, [[1, 4], [3, 4], [2, 4], [0, 4], [0, 3]]],
    kou: ['衡軛', '前後錯列，互相掩護', '統 70 或兵法 2', function (u) { return u.統 >= 70 || u.tac >= 2; }, 1.05, 1.03, 1.08, 0.97, { 足輕: 1.04 }, [[0, 4], [2, 3], [2, 5], [1, 2], [1, 6]]],
    en: ['偃月', '大將當先，背水死戰', '統 75、武 65', function (u) { return u.統 >= 75 && u.武 >= 65; }, 1.13, 0.98, 0.98, 1.05, { 騎馬: 1.05 }, [[2, 4], [1, 3], [1, 5], [0, 2], [0, 6]]],
    gan: ['雁行', '斜列齊射，步步輪放', '智 60', function (u) { return u.智 >= 60; }, 0.97, 1.18, 1, 1, { 鐵砲: 1.05, 大筒: 1.06 }, [[1, 4], [3, 2], [2, 3], [0, 5], [1, 6]]],
    hou: ['方圓', '四面設防，穩如磐石', '', null, 0.95, 1, 1.15, 0.88, { 足輕: 1.04 }, [[1, 4], [2, 4], [1, 3], [1, 5], [0, 4]]]
  };
  /* v8.19 名將專屬陣形：本人是大將、或本人在陣中，才擺得出來（kevin 2026-12-27）。陣名取自史書與演義，效果自訂。
   * 第 11 欄：who 誰會（用本名比對）、win 剋哪些陣、lose 怕哪些陣、own 每回合我軍士氣、foe 每回合敵軍士氣、slow 敵軍速度 */
  var SP = {
    kuruma: ['車懸', '隊伍如車輪輪番撞上，前隊退、後隊進', '', null, 1.16, 1, 1.02, 1.12, { 騎馬: 1.08 }, [[1, 4], [3, 4], [2, 2], [2, 6], [0, 4]], { who: '上杉謙信', win: ['kaku', 'gyo', 'hou', 'kitsu'], lose: ['tamon', 'kagi'], own: 2 }],
    kitsu: ['啄木鳥', '別働隊繞到背後，把敵人趕進主陣', '', null, 1.12, 1.04, 1.02, 1.08, { 騎馬: 1.06 }, [[0, 4], [1, 3], [1, 5], [3, 1], [3, 7]], { who: '武田信玄、山本勘助', win: ['hou', 'gan', 'kou', 'gyo'], lose: ['kuruma', 'hebi'], foe: -1 }],
    akazo: ['赤備突擊', '全軍赤甲，一口氣鑿穿敵陣', '', null, 1.22, 0.94, 0.96, 1.18, { 騎馬: 1.1, 足輕: 1.04 }, [[2, 4], [3, 3], [3, 5], [1, 4], [0, 4]], { who: '真田幸村、山縣昌景、井伊直政', win: ['gan', 'kaku', 'hebi', 'gyo'], lose: ['tamon', 'kinsa'] }],
    tamon: ['三段擊', '鐵砲三隊輪流放，槍聲不斷', '', null, 0.98, 1.26, 1.04, 0.9, { 鐵砲: 1.1, 騎馬鐵砲: 1.05 }, [[0, 4], [2, 2], [2, 4], [2, 6], [1, 4]], { who: '織田信長', win: ['hoshi', 'en', 'akazo', 'kuruma', 'hakuba', 'sairyo'], lose: ['hou', 'hakka', 'tsuri'], foe: -1 }],
    tsuri: ['釣野伏', '佯退誘敵，兩側伏兵齊起', '', null, 1.12, 1.12, 1.04, 1.04, { 鐵砲: 1.06, 足輕: 1.04 }, [[0, 4], [2, 4], [1, 1], [1, 7], [1, 4]], { who: '島津義久、島津義弘、島津家久', win: ['hoshi', 'gyo', 'en', 'tamon', 'akazo'], lose: ['hou', 'hakka'], foe: -2 }],
    saika: ['雜賀輪射', '四人一組，一人射、三人裝填', '', null, 0.95, 1.28, 0.98, 1, { 鐵砲: 1.14 }, [[0, 4], [1, 2], [1, 6], [2, 3], [2, 5]], { who: '雜賀孫市', win: ['hoshi', 'gyo', 'akazo'], lose: ['hebi', 'kinsa'] }],
    kiteppo: ['騎鐵陣', '馬上齊射，硝煙裡直接衝進去', '', null, 1.12, 1.16, 0.96, 1.18, { 騎馬鐵砲: 1.14, 騎馬: 1.06 }, [[1, 4], [3, 3], [3, 5], [2, 2], [2, 6]], { who: '伊達政宗', win: ['kaku', 'gan', 'kou'], lose: ['hou', 'tamon'] }],
    hakka: ['八卦陣', '八門變化，進得來、出不去', '', null, 1.04, 1.08, 1.18, 0.95, { 鐵砲: 1.05, 足輕: 1.05 }, [[1, 4], [2, 2], [2, 6], [0, 2], [0, 6]], { who: '諸葛亮、姜維', win: ['gyo', 'hoshi', 'hebi', 'en', 'kinsa', 'kongen', 'tamon'], lose: [], foe: -2, slow: 0.82 }],
    kinsa: ['金鎖陣', '八門金鎖，環環相扣，困住來敵', '', null, 1.02, 1.04, 1.2, 0.9, { 足輕: 1.08 }, [[1, 4], [2, 3], [2, 5], [1, 2], [1, 6]], { who: '曹仁', win: ['hoshi', 'gyo', 'en', 'akazo', 'hakuba', 'sairyo'], lose: ['hakka', 'kou'], foe: -1, slow: 0.82 }],
    kongen: ['混元一氣陣', '前後左右渾然一體，看不出破綻', '', null, 1.06, 1.06, 1.12, 1, {}, [[1, 4], [2, 4], [1, 3], [1, 5], [0, 4]], { who: '司馬懿', win: ['kaku', 'gan', 'hebi'], lose: ['hakka'], own: 2 }],
    hakuba: ['白馬義從', '一色白馬，左右馳射', '', null, 1.1, 1.14, 0.95, 1.25, { 騎馬: 1.1 }, [[1, 4], [3, 2], [3, 6], [2, 3], [2, 5]], { who: '公孫瓚、趙雲', win: ['hou', 'gan', 'kaku'], lose: ['kinsa', 'tamon', 'kanjin'] }],
    kanjin: ['陷陣營', '七百甲士，所擊無不破', '', null, 1.18, 0.96, 1.1, 0.95, { 足輕: 1.1 }, [[1, 4], [3, 4], [2, 3], [2, 5], [2, 4]], { who: '高順', win: ['kou', 'gyo', 'hakuba', 'kinsa'], lose: ['gan', 'hakka'] }],
    sairyo: ['西涼鐵騎', '長矛鐵騎排山倒海而來', '', null, 1.2, 0.95, 0.98, 1.2, { 騎馬: 1.12 }, [[2, 4], [3, 2], [3, 3], [3, 5], [3, 6]], { who: '馬超', win: ['gyo', 'gan', 'kaku', 'hou'], lose: ['kinsa', 'tamon', 'hakka'] }],
    kagi: ['虎豹騎', '百人選一的精騎，忽聚忽散', '', null, 1.15, 1, 1.05, 1.16, { 騎馬: 1.1 }, [[1, 4], [2, 3], [2, 5], [3, 3], [3, 5]], { who: '曹操', win: ['hebi', 'kaku', 'gan', 'kuruma'], lose: ['hakka', 'tsuri'], own: 1 }]
  };
  var RS = Object.keys(SP), OWN = {}; RS.forEach(function (k) { J[k] = SP[k]; SP[k][10].who.split('、').forEach(function (n) { (OWN[n] = OWN[n] || []).push(k); }); });
  function nm(u) { var c = u.cid || u.id; if (c === 'player') c = window.V7Hero && V7Hero.cid && V7Hero.cid() || c; return (window.V7Era && V7Era.orig && V7Era.orig(c, u.n)) || u.n || ''; }
  function has(j, L) { return (L || []).some(function (u) { return SP[j][10].who.split('、').indexOf(nm(u)) >= 0; }); }
  function sig(L) { return RS.filter(function (j) { return has(j, L); }); }
  function of(id, n) { return (OWN[(window.V7Era && V7Era.orig && V7Era.orig(id, n)) || n] || []).map(function (k) { return { k: k, n: J[k][0], d: J[k][1], e: eff(k) }; }); }
  var R = ['gyo', 'kaku', 'hoshi', 'hebi', 'kou', 'en', 'gan', 'hou'], E = null;
  function beats(a, b) { if (SP[a] || SP[b]) return !!(SP[a] && SP[a][10].win.indexOf(b) >= 0 || SP[b] && SP[b][10].lose.indexOf(a) >= 0); var d = (R.indexOf(b) - R.indexOf(a) + 8) % 8; return d === 1 || d === 3; }
  function why(j, u, L) { if (j === 'tamon' && !(L || u && u.all || (u ? [u] : [])).some(function (x) { return /鐵砲/.test(x.type || ''); })) return '要有鐵砲隊才打得出三段擊'; if (SP[j]) return has(j, L || u && u.all || (u ? [u] : [])) ? '' : '要有' + SP[j][10].who + '在陣中'; return !j || !J[j] || !J[j][3] || !u || J[j][3](u) ? '' : '大將要' + J[j][2]; }
  function list(u, L) { return R.concat(RS).filter(function (j) { return !why(j, u, L); }); }
  function against(j) { return R.filter(function (x) { return beats(x, j); }); }
  function names(L) { return L.map(function (j) { return J[j][0]; }).join('、'); }
  function best(u, U, foe) { // 將領自己挑：看兵種，看得懂對方的陣就去剋它
    var L = list(u, u.all || U), sc = function (j) { var q = J[j], s = 0; U.forEach(function (x) { s += (T(x.type) ? q[5] : q[4]) * q[6] * ((q[8] || {})[x.type] || 1); }); s /= Math.max(1, U.length); if (foe) s += beats(j, foe) ? 0.16 : beats(foe, j) ? -0.16 : 0; return s + Math.random() * 0.12; };
    return L.map(function (j) { return [j, sc(j)]; }).sort(function (a, b) { return b[1] - a[1]; })[0][0];
  }
  function T(t) { return t === '鐵砲' || t === '大筒'; }
  function lead(L) { return L.filter(function (u) { return u.lead; })[0] || L[0]; }

  /* 開戰：o 是戰鬥設定，U 是全部部隊 */
  function begin(o, U) {
    E = null; if (o.kind !== 'field' || o.town || o.ter === '海') return null; var P = U.filter(function (u) { return u.team === 'p'; }), N = U.filter(function (u) { return u.team === 'e'; }); if (!P.length || !N.length) return null;
    var lp = lead(P), le = lead(N), e = o.ejin && !why(o.ejin, le, N) ? o.ejin : best(le, N, null), p = o.jin && !why(o.jin, lp, P) ? o.jin : best(lp, P, null); if (!o.ejin && le.智 >= 80 && Math.random() < 0.4) e = best(le, N, p); if (!o.jin && lp.智 >= 80 && Math.random() < 0.4) p = best(lp, P, e); E = { p: p, e: e, U: U, cd: { p: 0, e: 0 }, n: { p: 0, e: 0 } }; return E;
  }
  function mul(t, type, how) { if (!E) return 1; var q = J[E[t]], foe = t === 'p' ? 'e' : 'p', v = how === 'd' ? q[6] : (how === 's' ? q[5] : q[4]) * (q[8][type] || 1); return how !== 'd' && beats(E[t], E[foe]) ? v * 1.15 : v; }
  function spd(t) { return E ? J[E[t]][7] * ((J[E[t === 'p' ? 'e' : 'p']][10] || {}).slow || 1) : 1; }
  function tick(live) { // 專屬陣形每回合的效果：我軍士氣回升、敵軍士氣下降；live(隊) 取還在場的部隊
    if (!E) return; ['p', 'e'].forEach(function (t) { var q = J[E[t]][10]; if (!q) return; if (q.own) live(t).forEach(function (u) { u.mor = Math.min(u.mmax || 100, u.mor + q.own); }); if (q.foe) live(t === 'p' ? 'e' : 'p').forEach(function (u) { u.mor = Math.max(5, u.mor + q.foe); }); });
  }
  function mates(t) { return E && E.U ? E.U.filter(function (u) { return u.team === t; }) : []; }
  function slots(t) { return E ? J[E[t]][9] : null; }
  function text() { if (!E) return ''; return '我軍列「' + J[E.p][0] + '」，敵軍列「' + J[E.e][0] + '」' + (beats(E.p, E.e) ? '。我陣剋制敵陣，攻擊 +15%！' : beats(E.e, E.p) ? '。敵陣剋制我陣，敵軍攻擊 +15%。' : '。'); }
  function tag() { if (!E) return ''; var a = beats(E.p, E.e), b = beats(E.e, E.p); return '<span title="' + J[E.p][1] + '；對方：' + J[E.e][1] + '">陣 我 <b>' + J[E.p][0] + '</b>' + (a ? '▲' : '') + '・敵 <b>' + J[E.e][0] + '</b>' + (b ? '▲' : '') + '</span>'; }
  function change(t, j, u, now, cd) { if (!E || E[t] === j || why(j, u, mates(t)) || now < E.cd[t]) return false; E[t] = j; E.cd[t] = now + cd; return true; }
  /* 被剋的一方自己變陣：一場最多一次，要等開打一陣子，還得看大將的智力；換陣時全軍士氣 −3 */
  function aiTurn(t, U, now, from, cd) { var f = t === 'p' ? 'e' : 'p', u = lead(U); if (!E || !u || E.n[t] || now < from || now < E.cd[t] || !beats(E[f], E[t]) || u.智 < 55 || Math.random() > u.智 / 400) return ''; var j = best(u, U, E[f]); if (!change(t, j, u, now, cd)) return ''; E.n[t] = 1; U.forEach(function (x) { x.mor = Math.max(1, x.mor - 3); }); return '⚑ ' + (t === 'p' ? '我軍' : '敵軍') + '變陣，改列「' + J[j][0] + '」！'; }
  function pickHtml(u, now, unit) { // 戰場上變陣的按鈕
    if (!E || !u) return ''; var w = Math.ceil(E.cd.p - now); var S0 = sig(mates('p')); return '<h3>陣形</h3><div class="jn-p">' + S0.concat(R).map(function (j) { var y = why(j, u, mates('p')); return '<button data-jin="' + j + '"' + (E.p === j ? ' class="on' + (SP[j] ? ' sp' : '') + '"' : SP[j] ? ' class="sp"' : '') + (y || w > 0 && E.p !== j ? ' disabled' : '') + ' title="' + J[j][1] + (y ? '（' + y + '）' : '') + '">' + J[j][0] + (beats(j, E.e) ? '▲' : beats(E.e, j) ? '▽' : '') + '</button>'; }).join('') + '</div><small>敵軍「' + J[E.e][0] + '」。▲剋敵、▽被剋。變陣時全軍士氣 −3' + (w > 0 ? '；再等 ' + w + ' ' + unit : '') + '</small>';
  }

  /* 軍議畫面 */
  function fig(j, flip) { var q = J[j][9]; return '<svg viewBox="0 0 76 64" width="76" height="64" aria-hidden="true">' + q.map(function (p, i) { var x = 14 + p[0] * 16, y = 32 + (p[1] - 4) * 8; if (flip) x = 76 - x; return '<rect x="' + (x - 6) + '" y="' + (y - 3.5) + '" width="12" height="7" rx="1.5" fill="' + (i ? flip ? '#b8331f' : '#1f5fae' : '#e0a21a') + '" stroke="#2a1c10" stroke-width=".8"/>'; }).join('') + '</svg>'; }
  function eff(j) { var q = J[j], o = [], f = function (n, v) { if (Math.abs(v - 1) > 0.001) o.push(n + (v > 1 ? '+' : '−') + Math.round(Math.abs(v - 1) * 100) + '%'); }; f('攻', q[4]); f('射', q[5]); f('防', q[6]); f('速', q[7]); if (q[10]) { if (q[10].own) o.push('每回合士氣+' + q[10].own); if (q[10].foe) o.push('敵士氣−' + -q[10].foe); if (q[10].slow) o.push('敵速−' + Math.round((1 - q[10].slow) * 100) + '%'); } Object.keys(q[8]).forEach(function (t) { f(t, q[8][t]); }); return o.join(' '); }
  function plan(cur, u, foe, known) {
    css(); return '<h3 style="margin-top:10px">野戰陣形</h3><div class="jn-e">' + (known ? fig(foe, 1) + '<div>探得敵軍慣用「<b>' + J[foe][0] + '</b>」：' + J[foe][1] + '。<br>剋它的是 <b>' + names(against(foe)) + '</b>。</div>' : '<div>先派人偵察，才知道敵軍慣用什麼陣。</div>') + '</div><div class="jn-g">' + sig(u.all || [u]).concat(R).map(function (j) { var y = why(j, u), a = known && beats(j, foe), b = known && beats(foe, j); return '<button data-jp="' + j + '" class="' + (cur === j ? 'on ' : '') + (SP[j] ? 'sp' : '') + '"' + (y ? ' disabled' : '') + '>' + fig(j) + '<span><b>' + J[j][0] + (SP[j] ? ' <i class="s">專屬</i>' : '') + (a ? ' <i class="g">剋敵</i>' : b ? ' <i class="r">被剋</i>' : '') + '</b><small>' + (y || J[j][1]) + (SP[j] ? '（' + SP[j][10].who + '）' : '') + '<br>' + eff(j) + '</small></span></button>'; }).join('') + '</div><small>攻城時不列陣；野戰、出城迎擊、敵軍出城時生效。</small>';
  }
  function css() { if (document.getElementById('jn-css')) return; var e = document.createElement('style'); e.id = 'jn-css'; e.textContent = '.jn-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px}.jn-g button{display:flex;gap:6px;align-items:center;text-align:left;padding:4px 6px;border:1px solid #b89a5a;border-radius:6px;background:#fffaf0;color:#33261a;font:inherit;cursor:pointer;min-width:0}.jn-g button.on{outline:3px solid #b8331f;background:#ffeccc}.jn-g button:disabled{opacity:.5;cursor:default}.jn-g svg{flex:none}.jn-g small{display:block;line-height:1.35}.jn-g i{font-style:normal;font-size:12px;border-radius:3px;padding:0 4px;color:#fff}.jn-g i.g{background:#0f7a5a}.jn-g i.r{background:#b8331f}.jn-g i.s{background:#8a5a00}.jn-g button.sp{border:2px solid #c99a1c;background:#fff3cf}.jn-g button.sp.on{background:#ffe3a0}.jn-p button.sp:not(.on){background:#fff0c2!important;color:#6a4300!important;font-weight:700}.jn-e{display:flex;gap:8px;align-items:center;margin:0 0 6px}.jn-p{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.jn-p button{padding:4px 2px!important;margin:0!important;min-width:0}'; document.head.appendChild(e); }
  window.V7Jin = { J: J, R: R, SP: SP, sig: sig, of: of, tick: tick, begin: begin, mul: mul, spd: spd, slots: slots, text: text, tag: tag, change: change, aiTurn: aiTurn, pickHtml: pickHtml, plan: plan, best: best, why: why, list: list, beats: beats, css: css, fig: fig, end: function () { E = null; }, get E() { return E; } };
})();
