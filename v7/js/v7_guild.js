/* v7.46 群雄割據：忍里、海域、商圈三張版圖。規則類別對照公開說明書與攻略（忍者與海賊攻佔據點、元締與船大將領一座據點、獨立或奪位當上頭領；商人投資當商人司），文字與數值自寫。
 * 狀態 flags.gd = { ninja:{own:{國:眾id}}, pirate:{own:{…}}, men 自己的人馬, mg 我的眾id, inv:{國:投資}, riv:{國:對手投資}, last 上次出擊日 }；眾 id 為 'me' 代表自立門戶。
 * 忍者眾佔里用攻城規則，海賊眾佔海域用水上野戰，商人比投資額。日本與中國各算各的版圖。 */
(function () {
  'use strict';
  var G, R, msg = '', tgt = null;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function K() { return V7Kuni.K; }
  function q(k) { return K().by[k]; }
  function hash(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973; return h; }
  /* 眾：[名, 頭領（有這個人物就由他領頭）, 顏色, 起始據點] */
  var GR = {
    ninja: { iga: ['伊賀眾', '百地丹波', '#7a4fb0', [3]], koga: ['甲賀眾', '望月出雲守', '#2f7fb8', [11, 32]], fuma: ['風魔黨', '風魔小太郎', '#b8372f', [14]], suppa: ['透波眾', '出浦盛清', '#c78a1a', [12, 13]], negoro: ['根來眾', '杉之坊', '#5c7d2e', [4]], kuro: ['黑脛巾組', '安部重定', '#444b57', [28]], hachi: ['鉢屋眾', '鉢屋賀麻', '#1f8f7a', [37]], zato: ['座頭眾', '杉原盛重', '#a3527f', [38]], nokiza: ['軒猿', '加藤段藏', '#3b5fc0', [24]], yama: ['山潛眾', '伊集院忠棟', '#8a5a2b', [5]],
      kuroyama: ['黑山眾', '張燕', '#444b57', [48]], xizuo: ['細作營', '郭嘉', '#3b5fc0', [57]], jiefan: ['解煩營', '陳武', '#b8372f', [59]], wudang: ['無當眾', '王平', '#1f8f7a', [16]], feiyan: ['飛燕眾', '貂蟬', '#a3527f', [45]] },
    pirate: { kuki: ['九鬼水軍', '九鬼嘉隆', '#c0392b', [3, 4]], murakami: ['村上水軍', '村上武吉', '#2f7fb8', [39, 40]], matsura: ['松浦黨', '松浦隆信', '#1f8f7a', [43, 7]], anan: ['阿波水軍', '森元村', '#c78a1a', [6, 10]], izu: ['伊豆水軍', '梶原景宗', '#5c7d2e', [14, 15]], sato: ['鹿島水軍', '里見義堯', '#7a4fb0', [27]], oki: ['隱岐水軍', '隱岐為清', '#444b57', [37, 35]], tosa: ['土佐水軍', '池賴和', '#a3527f', [41]], saiki: ['佐伯水軍', '佐伯惟教', '#8a5a2b', [42, 5]],
      jiao: ['巢湖水賊', '鄭寶', '#c0392b', [59]], jinfan: ['錦帆賊', '甘寧', '#2f7fb8', [55, 61]], haidao: ['海道眾', '管承', '#1f8f7a', [50]], wuyue: ['吳越水賊', '嚴白虎', '#c78a1a', [60]], jiaozhou: ['交州水軍', '士燮', '#7a4fb0', [62]] }
  };
  var ZONE = { 28: '奧州', 24: '北陸道', 26: '關東', 14: '相模灣', 15: '東海道', 0: '濃尾', 31: '越前', 3: '伊勢灣', 8: '京', 10: '堺', 34: '播磨灘', 38: '瀨戶內', 40: '伊予', 7: '博多', 5: '南九州', 16: '蜀中', 17: '巴郡', 20: '河北', 21: '幽燕', 23: '洛陽', 45: '關中', 52: '中原', 54: '荊襄', 59: '江東', 62: '嶺南' };
  var SEA = { 3: '志摩', 4: '熊野', 5: '坊津', 6: '鳴門', 7: '玄界灘', 10: '大坂灣', 14: '三浦', 15: '清水', 27: '鹿島灘', 35: '但馬沖', 37: '隱岐', 39: '屋代島', 40: '能島', 41: '浦戶', 42: '佐伯灣', 43: '平戶', 50: '渤海', 55: '江陵津', 59: '濡須口', 60: '吳淞', 61: '鄱陽湖', 62: '珠江口' };
  var SATO = window.V7Life && V7Life.SATO || {};
  var KD = { ninja: { n: '忍里', one: '里', cap: '元締', top: '頭目', all: ['tk_sato', '天下一忍者・諸里歸一', '所有忍里都聽你一人的號令。日光照不到的地方，全是你的天下。'] }, pirate: { n: '海域', one: '砦', cap: '船大將', top: '頭領', all: ['tk_sea', '天下一海賊・四海一家', '從北到南，每一片海都插著你的旗。往來的船，先向你低頭，再揚帆。'] } };

  function gd(s) { var g = s.flags.gd; if (!g) { g = s.flags.gd = { ninja: { own: {} }, pirate: { own: {} }, men: 0, inv: {}, riv: {}, last: 0 }; ['ninja', 'pirate'].forEach(function (t) { Object.keys(GR[t]).forEach(function (id) { GR[t][id][3].forEach(function (k) { g[t].own[k] = id; }); }); }); Object.keys(ZONE).forEach(function (k) { g.riv[k] = 2500 + hash('z' + k) % 3500; }); } return g; }
  function path(s) { var p = s.flags.path; return p && p.lv >= 1 && !(s.career && s.career.rankLevel >= 1) ? p : null; }
  function land(k) { return q(k).land; }
  function bases(s, t, id, l) { var o = gd(s)[t].own; return Object.keys(o).map(Number).filter(function (k) { return (!id || o[k] === id) && (!l || land(k) === l); }); }
  function here(s) { return s.flags.kuni || 0; }
  function mine(s, t) { // 我所屬的眾：加入時離得最近的那一家
    var g = gd(s), p = path(s); if (!p || p.id !== t) return null; if (g.mt === t && g.mg && (g.mg === 'me' || bases(s, t, g.mg).length)) return g.mg;
    var L = bases(s, t, null, land(p.home || 0)).filter(function (k) { return g[t].own[k] !== 'me'; }).sort(function (a, b) { return d2(a, p.home || 0) - d2(b, p.home || 0); }); g.mt = t; g.mg = L.length ? g[t].own[L[0]] : 'me'; return g.mg;
  }
  function d2(a, b) { var x = q(a), y = q(b); return Math.hypot(x.x - y.x, x.y - y.y); }
  function gname(t, id) { return id === 'me' ? V7Hero.name() + '眾' : (GR[t][id] || ['？'])[0]; }
  function gcol(t, id) { return id === 'me' ? '#e0a100' : (GR[t][id] || [0, 0, '#888'])[2]; }
  function head(t, id) { if (id === 'me') return null; var n = (GR[t][id] || [])[1], c = (G.data.characters || []).filter(function (c) { return c.name === n && c.id !== V7Hero.cid(); })[0]; return c || { name: n }; }
  function placeN(t, k) { return t === 'ninja' ? (SATO[k] || q(k).n) + '里' : SEA[k] || q(k).n; }
  function boss(s, t) { var p = path(s); return p && p.id === t && (p.lv >= 5 || mine(s, t) === 'me'); }
  function absD(s) { return (s.year * 12 + s.month) * 30 + (s.flags.travelDays || 0); }
  function sk(s, k) { return ((s.skills || {})[k] || 0) / 20; }
  function busy() { var s = G.state; return s.pendingEventId || s.ending || V7War.busy || V7Campaign.busy; }

  /* 升到元締／船大將要眾人已有三座以上據點 */
  function canTop(s, p) { return p.id === 'merchant' ? true : p.lv !== 3 || mine(s, p.id) === 'me' || bases(s, p.id, mine(s, p.id)).length >= 3; }

  /* ---------- 出擊 ---------- */
  function near(s, t, id) { // 離自家據點最近的敵對據點；沒有據點時，全部都能打
    var l = land((path(s) || {}).home || here(s)), M = bases(s, t, id, l), F = bases(s, t, null, l).filter(function (k) { return gd(s)[t].own[k] !== id; }); if (!M.length) return F;
    return F.filter(function (k) { return M.some(function (m) { return F.concat(M).filter(function (x) { return x !== m && d2(x, m) < d2(k, m); }).length < 4; }); });
  }
  function lent(s, t) { var p = path(s); return mine(s, t) === 'me' ? 0 : 100 + p.lv * 90; }
  /* 據點攻防：忍里是夜襲攻寨，海域是海戰。def＝我方守 */
  async function clash(t, k, foe, id, lead, def) {
    var s = G.state, g = gd(s), p = path(s), L = head(t, foe), size = bases(s, t, foe).length, nE = cl(2 + Math.floor(size / 2) + (hash(k) % 2), 2, 4), str = Math.round((200 + size * 35 + hash('b' + k) % 90) * (def ? 1.2 : 1) * (def && t === 'ninja' ? 1.25 : 1) + (def ? Math.min(1500, g.men) * (t === 'ninja' ? 0.34 : 0.18) : 0)), ty = t === 'ninja' ? ['忍者', '忍者', '足輕'] : ['安宅船', '關船', '關船'], en = [], me = [], i, base = 48 + size * 3;
    for (i = 0; i < nE; i++) en.push({ cid: i === 0 && L && L.id ? L.id : 'gf' + i, n: i === 0 ? L.name : (t === 'ninja' ? '上忍' : '船頭') + '甲乙丙丁'.charAt(i), ab: i === 0 && L && L.id ? null : { 統: base + rnd(12), 武: base + rnd(16), 智: base + rnd(16), 魅: 50, sk: { 忍術: 40 + rnd(50), 水軍: 40 + rnd(50), 兵法: 30 + rnd(40), 弓術: 40 } }, type: ty[i % 3], sol: str, max: str, mor: 100 });
    var ret = (((s.flags.ret || {}).list) || []).map(function (x) { return x.id; }), T0 = lead ? Math.min(1900, g.men + lent(s, t)) : 260 + 4 * 0, n = lead ? cl(Math.ceil(T0 / 450), 2, 4) : 4, each = lead ? Math.round(T0 / n) : 270, mt = t === 'ninja' ? '忍者' : p.lv >= 4 ? '安宅船' : '關船';
    for (i = 0; i < n; i++) { var my = lead ? i === 0 : i === 1, h = !lead && i === 0 ? head(t, id) : null, r = lead && i > 0 ? ret[i - 1] : null; me.push({ cid: my ? 'player' : h && h.id ? h.id : r || 'gm' + i, n: my || r ? null : h ? h.name : (t === 'ninja' ? '中忍' : '水夫頭') + '甲乙丙丁'.charAt(i), ab: my || r || h && h.id ? null : { 統: 55, 武: 58, 智: 55, 魅: 50, sk: { 忍術: 50, 水軍: 50, 兵法: 40, 弓術: 40 } }, type: my || i !== 2 ? mt : t === 'ninja' ? '足輕' : '關船', sol: each, max: each, mor: 100 }); }
    var A = V7Campaign.arena((t === 'ninja' ? (def ? '守寨 ' : '夜襲 ') : (def ? '迎擊 ' : '海戰 ')) + placeN(t, k) + '　對 ' + gname(t, foe) + (lead ? '' : '　你只指揮自己的一隊')), res;
    try { res = await V7War.battle({ kind: t === 'ninja' ? 'castle' : 'field', ter: '海', k: k, role: def ? 'def' : 'atk', own: lead ? 0 : 1, foe: -9, name: placeN(t, k), box: A.box, mine: me, en: en, wall: def ? 45 : 70, size: 's', stock: 200, estock: 160, typeOf: function () { return ty[0]; }, pass: function () { }, aid: function () { return []; }, relief: function () { return []; } }); } finally { A.close(); }
    return { res: res, each: each, n: n };
  }
  function lose(res, F, g) { var left = res.mine.reduce(function (a, x) { return a + x.sol; }, 0); g.men = Math.round(g.men * (0.25 + 0.75 * left / (F.each * F.n))); }
  /* 頭目派手下去攻：不必親自到場，成敗看人馬與對方家底 */
  function sendP(s, t, k) { var o = gd(s)[t].own[k]; return cl(0.3 + (gd(s).men - 450 - bases(s, t, o).length * 90) / 1800, 0.08, 0.75); }
  function send(t, k) {
    var s = G.state, g = gd(s), id = mine(s, t), foe = g[t].own[k]; if (busy()) return; if (absD(s) - (g.last || 0) < 20) { msg = '人馬還在休整。兩次出擊至少隔 20 日。'; return R(); } if (g.men < 200) { msg = '人手不到 200，先招人。'; return R(); }
    var ok = Math.random() < sendP(s, t, k); g.last = absD(s); g.men = Math.round(g.men * (ok ? 0.82 : 0.65)); if (ok) { g[t].own[k] = id; s.gold += 80; V7Hyojo.addMerit(s, 60, '手下攻下' + placeN(t, k)); } msg = ok ? '手下回報：' + placeN(t, k) + '到手了，戰利品 80 貫。' : '手下灰頭土臉地回來，' + placeN(t, k) + '沒能拿下。'; msg += '人馬剩 ' + g.men + '。'; G._pushLog('【' + KD[t].n + '】' + msg); if (ok && !bases(s, t, foe).length) msg += gname(t, foe) + '就此覆滅。'; chkAll(s, t); R();
  }
  /* 敵襲：自己當頭目或元締時，據點被攻可以親自迎戰 */
  function holdP(s, t, h) { return cl(0.45 + (gd(s).men - bases(s, t, h.o).length * 70 - 250) / 1600, 0.12, 0.85); }
  function fall(s, t, h, won) {
    var g = gd(s); g.hit = null; if (won) { V7Hyojo.addMerit(s, 80, '守住' + placeN(t, h.k)); msg = '擊退了' + gname(t, h.o) + '，' + placeN(t, h.k) + '守住了。'; } else { if (g[t].own[h.k] === mine(s, t)) g[t].own[h.k] = h.o; msg = placeN(t, h.k) + '被' + gname(t, h.o) + '奪走了。'; } G._pushLog('【' + KD[t].n + '】' + msg); V7Hyojo.toast(msg);
  }
  function auto(s, t, h) { var w = Math.random() < holdP(s, t, h); gd(s).men = Math.round(gd(s).men * (w ? 0.88 : 0.75)); fall(s, t, h, w); }
  var asking = 0;
  async function alarm() { if (asking) return; try { await alarm0(); } finally { asking = 0; } }
  async function alarm0() {
    var s = G.state, g = s && s.flags.gd, h = g && g.hit, p = s && path(s); if (!h) return; if (!p || p.id !== h.t || g[h.t].own[h.k] !== mine(s, h.t)) { g.hit = null; return; } if (busy() || document.querySelector('#ax-ov,#sc-ov,#dlg-ov,#cp-ov,.v7-ov')) return; asking = 1;
    var t = h.t, d = here(s) === h.k ? 0 : V7Map.days(here(s), h.k) || 1, L = head(t, h.o), im = L && L.id && V7Axis.face(L.id) || '', far = d > 12;
    var i = await V7SanCamp.card('<h3>敵襲！' + esc(placeN(t, h.k)) + '</h3>' + (im ? '<p><img src="' + esc(im) + '" alt="" style="height:150px;border-radius:8px"></p>' : '') + '<p>' + esc(gname(t, h.o)) + (L ? '的' + esc(L.name) : '') + (t === 'ninja' ? '趁夜摸進了山道，火光已經照到寨門。' : '的船隊出現在海口，帆影遮住了落日。') + '</p><p>自己的人馬 <b>' + g.men + '</b>。' + (far ? '你離得太遠（' + d + ' 日），來不及趕回去。' : d ? '趕回去要 ' + d + ' 日。' : '') + '</p>', (far ? [] : ['親自迎戰']).concat(['交給手下（守住機率 ' + Math.round(holdP(s, t, h) * 100) + '%）']));
    s = G.state; g = gd(s); if (far || i === 1) { auto(s, t, h); return R(); }
    s.flags.kuni = h.k; if (d) G.advanceDays(d); s = G.state; if (s.ending || !path(s)) { g.hit = null; return R(); } var F = await clash(t, h.k, h.o, mine(s, t), true, true); s = G.state; g = gd(s); lose(F.res, F, g); if (window.V7Life) V7Life.tire(s, 15); fall(s, t, h, F.res.won); R();
  }
  async function raid(t, k, lead) {
    var s = G.state, g = gd(s), id = mine(s, t), foe = g[t].own[k], p = path(s); if (busy()) return; if (absD(s) - (g.last || 0) < 20) { msg = '人馬還在休整。兩次出擊至少隔 20 日。'; return R(); } if (lead && g.men + lent(s, t) < 200) { msg = '人手不到 200，先招人。'; return R(); }
    var days = cl(V7Map.days(here(s), k) || 1, 1, 20); g.last = absD(s) + days; s.flags.kuni = k; G.advanceDays(days); s = G.state; if (s.ending) return R(); g = gd(s); if (g[t].own[k] !== foe) { msg = '趕到時，' + placeN(t, k) + '已經換了主人。'; return R(); }
    var F = await clash(t, k, foe, id, lead, false), res = F.res;
    s = G.state; g = gd(s); p = path(s); if (!p) return R(); if (lead) lose(res, F, g); if (window.V7Life) V7Life.tire(s, 15);
    var kk = t === 'ninja' ? '忍術' : '水軍'; if (s.skills && s.skills[kk] != null) s.skills[kk] = Math.min(100, s.skills[kk] + (res.won ? 4 : 2));
    if (res.won) { g[t].own[k] = id; V7Hyojo.addMerit(s, lead ? 180 : 90, '攻下' + placeN(t, k)); s.gold += 120; s.stats.名望 = cl(s.stats.名望 + 2, 0, 100); msg = '攻下' + placeN(t, k) + '！戰利品 120 貫、名望 +2。'; G._pushLog('【' + KD[t].n + '】' + msg); if (!bases(s, t, foe).length) { msg += gname(t, foe) + '就此覆滅。'; V7Hyojo.toast(gname(t, foe) + '覆滅了'); } chkAll(s, t); }
    else { if (Math.random() < 0.5) V7Hyojo.addMerit(s, lead ? -10 : 10, '進攻' + placeN(t, k) + '失利'); msg = '沒能拿下' + placeN(t, k) + (lead ? '，人馬剩 ' + g.men + '。' : '。'); }
    R();
  }
  function chkAll(s, t) { var id = mine(s, t), l = land((path(s) || {}).home || 0), all = bases(s, t, null, l); if (boss(s, t) && all.length && all.every(function (k) { return gd(s)[t].own[k] === id; })) { var a = KD[t].all; G.addFeat({ id: a[0], name: a[1], path: t === 'ninja' ? '忍者' : '海賊', summary: a[2] }); } }

  /* ---------- 奪位、自立、招人 ---------- */
  function whyNo(s, t) { // 逼退頭領的條件：身分、技藝、人心
    var p = path(s), key = t === 'ninja' ? '忍術' : '水軍'; if (p.lv < 3) return '要先升到' + V7Hyojo.PATHS[t].ladder[2][0]; if (sk(s, key) < 4) return key + '要 Lv4'; if (((s.abil || {}).武力 || 0) < 70) return '武力要 70'; if (((s.abil || {}).魅力 || 0) < 60) return '魅力要 60，夥伴才肯站在你這邊'; return '';
  }
  function oust(t) {
    var s = G.state, id = mine(s, t); if (busy()) return; if (!confirm('當眾要' + head(t, id).name + '讓位？談不攏就是一場惡鬥。')) return;
    V7Grid2.brawl(G, R, { n: 5, lv: 3, name: gname(t, id) + '親信', title: '逼位：' + gname(t, id), solo: true, cls: t === 'ninja' ? 'kunai' : 'blade', scene: 'dojo', done: function (win) { var s = G.state, p = path(s); if (!p) return R(); if (win) { p.lv = 5; msg = '五個親信倒在地上。' + head(t, id).name + '看了你很久，把印信放在桌上。你成為' + gname(t, id) + '的' + KD[t].top + '。'; V7Hyojo.toast('你成為' + gname(t, id) + '的' + KD[t].top); G._pushLog('【' + KD[t].n + '】' + msg); chkAll(s, t); } else { p.merit = Math.max(0, (p.merit || 0) - 200); s.stats.名望 = cl(s.stats.名望 - 5, 0, 100); msg = '你被打得站不起來。功勳 −200、名望 −5。'; } G.advanceDays(3); R(); } });
  }
  function split(t) { // 元締、船大將帶著自己那座據點另立門戶
    var s = G.state, g = gd(s), id = mine(s, t), M = bases(s, t, id), k = M.sort(function (a, b) { return d2(a, here(s)) - d2(b, here(s)); })[0]; if (!M.length || M.length < 2) { msg = '眾人只剩一座據點，離開就什麼都沒了。'; return R(); } if (!confirm('帶著' + placeN(t, k) + '脫離' + gname(t, id) + '？從此就是死敵。')) return;
    g[t].own[k] = 'me'; g.mg = 'me'; g.men += 300; s.flags.meirei = null; s.stats.名望 = cl(s.stats.名望 + 3, 0, 100); msg = '你在' + placeN(t, k) + '升起自己的旗號，三百人跟著你走。'; G._pushLog('【' + KD[t].n + '】' + msg); R();
  }
  function hire(n) { var r = G.runSystem(function (s) { var g = gd(s), c = n * 0.4; if (s.gold < c) return { ok: false, message: '錢不夠。' }; if (g.men + n > 1500) return { ok: false, message: '最多養 1500 人。' }; s.gold -= c; g.men += n; return { ok: true, message: '招到 ' + n + ' 人。' }; }, 0); msg = r && r.message || ''; G.advanceDays(3); R(); }

  /* ---------- 商圈 ---------- */
  function top1(s, k) { var g = gd(s); return (g.inv[k] || 0) > g.riv[k]; }
  function invest(k, n) {
    var r = G.runSystem(function (s) { if (s.gold < n) return { ok: false, message: '錢不夠。' }; var g = gd(s), was = top1(s, k); s.gold -= n; g.inv[k] = Math.round((g.inv[k] || 0) + n * (1 + sk(s, '算術') * 0.04 + sk(s, '交涉') * 0.04)); if (!was && top1(s, k)) { V7Hyojo.addMerit(s, 150, '當上' + ZONE[k] + '商人司'); s.stats.名望 = cl(s.stats.名望 + 2, 0, 100); chkZone(s); return { ok: true, message: ZONE[k] + '的座頭齊聚一堂，推你為<b>商人司</b>！' }; } return { ok: true, message: '在' + ZONE[k] + '投下 ' + n + ' 貫。' }; }, 0); msg = r && r.message || ''; if (r && r.ok !== false) G.advanceDays(2); R();
  }
  function chkZone(s) { var l = land((path(s) || {}).home || 0), Z = Object.keys(ZONE).filter(function (k) { return land(+k) === l; }), n = Z.filter(function (k) { return top1(s, k); }).length; if (n === Z.length) G.addFeat({ id: 'tk_zone', name: '天下一商人・商圈全制霸', path: '商人', summary: '每一座大市都由你定價。諸侯爭的是土地，你握的是土地上流動的一切。' }); }

  /* ---------- 每月：眾人之間也會互相攻打；商圈有對手追趕；收入 ---------- */
  function month(s) {
    var g = gd(s), p = path(s); if (g.hit && !asking) { if (p && p.id === g.hit.t && g[g.hit.t].own[g.hit.k] === mine(s, g.hit.t)) auto(s, g.hit.t, g.hit); else g.hit = null; } ['ninja', 'pirate'].forEach(function (t) {
      var id = p && p.id === t ? mine(s, t) : null; Object.keys(g[t].own).map(Number).forEach(function (k) {
        var o = g[t].own[k]; if (Math.random() > 0.02 || o === id && boss(s, t)) return; var F = Object.keys(g[t].own).map(Number).filter(function (x) { return land(x) === land(k) && g[t].own[x] !== o; }).sort(function (a, b) { return d2(a, k) - d2(b, k); }).slice(0, 3), x = F[rnd(F.length)]; if (x == null) return; var d = g[t].own[x], a = bases(s, t, o).length, b = bases(s, t, d).length, my = d === id && boss(s, t);
        if (d === id && (my || p.lv >= 4) && b > 1) { if (!g.hit && Math.random() < 0.7) { g.hit = { t: t, k: x, o: o }; G._pushLog('【' + KD[t].n + '】' + gname(t, o) + '來犯' + placeN(t, x) + '！'); } return; }
        if (Math.random() > cl(0.42 + (a - b) * 0.03 - Math.max(0, a - 4) * 0.08 - (my ? Math.min(0.35, g.men / 3000) : 0), 0.08, 0.8)) { if (my) G._pushLog('【' + KD[t].n + '】' + gname(t, o) + '來犯' + placeN(t, x) + '，被你的人打退。'); return; }
        if (my && b <= 1) return; g[t].own[x] = o; if (o === id || d === id) G._pushLog('【' + KD[t].n + '】' + gname(t, o) + '奪下' + gname(t, d) + '的' + placeN(t, x) + '。');
      });
      Object.keys(GR[t]).forEach(function (o) { // 樹大招風：據點太多的眾，舊主遺眾會奪回老家
        GR[t][o][3].forEach(function (k) { var d = g[t].own[k]; if (d === o || d === id && boss(s, t) && g.men > 400 || bases(s, t, d).length < 5 || Math.random() > 0.012) return; g[t].own[k] = o; if (d === id) G._pushLog('【' + KD[t].n + '】' + gname(t, o) + '舊部奪回了' + placeN(t, k) + '。'); });
      });
      if (id && p.lv >= 4) { var n = boss(s, t) ? bases(s, t, id).length : 1; s.gold += n * 35 - Math.round(g.men * 0.03); if (s.gold < 0) { s.gold = 0; g.men = Math.round(g.men * 0.8); G._pushLog('【' + KD[t].n + '】發不出餉，跑了兩成的人。'); } }
    });
    Object.keys(ZONE).forEach(function (k) { if (!g.inv[k]) return; if (top1(s, k)) { s.gold += 45; g.riv[k] += rnd(60); if (!top1(s, k)) G._pushLog('【商圈】' + ZONE[k] + '商人司的位子被人搶走了。'); } else g.riv[k] += rnd(25); });
  }

  /* ---------- 面板 ---------- */
  function map(s, L, col, lab) { var l = land(L[0]), M = V7Map.view(l), W = 640, H = Math.round(W * M[3] / M[2]); return '<div style="position:relative;max-width:' + W + 'px;margin:0 auto 8px"><svg viewBox="' + M.join(' ') + '" style="width:100%;aspect-ratio:' + M[2] + '/' + M[3] + ';display:block;border-radius:10px;border:2px solid #6b5630;background:#7fa9c0">' + V7Map.bg(l) + L.map(function (k) { return '<g data-gk="' + k + '" style="cursor:pointer"><circle cx="' + q(k).x + '" cy="' + q(k).y + '" r="' + (tgt === k ? 27 : 20) + '" fill="' + col(k) + '" stroke="' + (tgt === k ? '#ffd43b' : '#fff') + '" stroke-width="5"/><text x="' + q(k).x + '" y="' + (q(k).y + 48) + '" text-anchor="middle" font-size="30" font-weight="700" fill="#222" stroke="#fff" stroke-width="7" paint-order="stroke">' + esc(lab(k)) + '</text></g>'; }).join('') + '</svg></div>'; }
  function draw() {
    var b = $('guild-panel'); if (!b || !K()) return; var s = G.state, p = path(s), g = gd(s), h = '', t = p && p.id, off = busy() ? ' disabled' : ''; $('guild-card').querySelector('h2').textContent = t === 'merchant' ? '商圈版圖' : t === 'pirate' ? '海域版圖' : t === 'ninja' ? '忍里版圖' : '群雄版圖';
    if (!p) { b.innerHTML = '<p>忍者爭奪各地的里，海賊爭奪海域，商人爭奪商圈。先到酒場走上其中一條路，這裡就會攤開對應的版圖。</p>'; return; }
    var l = land(p.home || 0);
    if (t === 'merchant') {
      var Z = Object.keys(ZONE).map(Number).filter(function (k) { return land(k) === l; }), n = Z.filter(function (k) { return top1(s, k); }).length; if (Z.indexOf(tgt) < 0) tgt = Z.indexOf(here(s)) >= 0 ? here(s) : Z[0]; var at = here(s) === tgt;
      h = '<p>在一處商圈投下最多本錢的人，就是那裡的<b>商人司</b>，每月收 45 貫。對手也會加碼。目前 <b>' + n + '／' + Z.length + '</b> 處。</p>' + map(s, Z, function (k) { return top1(s, k) ? '#e0a100' : g.inv[k] ? '#7fb0d2' : '#8a8478'; }, function (k) { return ZONE[k]; });
      h += '<p><b>' + ZONE[tgt] + '</b>（' + q(tgt).n + '）　你投下 <b>' + (g.inv[tgt] || 0) + '</b>　領頭的' + (top1(s, tgt) ? '是你，第二名 ' : '商家 ') + g.riv[tgt] + '</p>' + (p.lv < 4 ? '<p>升到支配人，才有資格開拓販路。</p>' : !at ? '<p>要親自到' + q(tgt).n + '才能投資。</p>' : '<p>' + [200, 1000, 3000].map(function (n) { return '<button data-gv="' + n + '"' + (s.gold < n ? ' disabled' : off) + '>投資 ' + n + ' 貫（2 日）</button>'; }).join(' ') + '</p>');
    } else {
      var id = mine(s, t), A = bases(s, t, null, l), M = bases(s, t, id, l), N = near(s, t, id); if (A.indexOf(tgt) < 0) tgt = N[0] == null ? A[0] : N[0]; var o = g[t].own[tgt], top = boss(s, t), lead = p.lv >= 4 || id === 'me', w = top ? '' : whyNo(s, t);
      h = '<p>你屬於<b style="color:' + gcol(t, id) + '">' + esc(gname(t, id)) + '</b>' + (top ? '，你就是' + KD[t].top : '，' + KD[t].top + ' ' + esc(head(t, id).name)) + '　據點 <b>' + M.length + '／' + A.length + '</b>　自己的人馬 <b>' + g.men + '</b></p>' + map(s, A, function (k) { return gcol(t, g[t].own[k]); }, function (k) { return placeN(t, k); });
      h += '<p><b>' + esc(placeN(t, tgt)) + '</b>（' + q(tgt).n + '）　' + esc(gname(t, o)) + (o === id ? '（自家）' : '，頭領 ' + esc((head(t, o) || {}).name || '') + '，共 ' + bases(s, t, o).length + ' 座據點') + '</p>';
      if (o !== id) h += N.indexOf(tgt) < 0 ? '<p>離自家據點太遠，先打近的。</p>' : p.lv < 2 && !lead ? '<p>你還是新人，沒有資格出擊。</p>' : '<p>' + (lead ? '<button class="btn-primary" data-ga="lead"' + off + '>領隊出擊（路程 ' + (V7Map.days(here(s), tgt) || 1) + ' 日，人馬 ' + Math.min(1900, g.men + lent(s, t)) + '）</button> ' : '') + (top ? '<button data-ga="send"' + off + '>派手下去攻（' + Math.round(sendP(s, t, tgt) * 100) + '%）</button> ' : '') + (id !== 'me' ? '<button data-ga="join"' + off + '>隨隊出擊，只帶自己的一隊</button>' : '') + '</p>';
      h += '<p>' + (lead ? [100, 300].map(function (n) { return '<button data-gh="' + n + '"' + (s.gold < n * 0.4 ? ' disabled' : off) + '>招 ' + n + ' 人（' + n * 0.4 + ' 貫，3 日）</button>'; }).join(' ') + ' ' : '') + (!top ? '<button data-ga="oust"' + (w ? ' disabled' : off) + '>逼頭領讓位</button>' + (w ? '<small>（' + w + '）</small>' : '') : '') + (p.lv === 4 && !top ? ' <button data-ga="split"' + off + '>帶一座據點另立門戶</button>' : '') + '</p>';
    }
    b.innerHTML = h + '<p style="color:#a33;min-height:1.3em">' + msg + '</p>';
    b.querySelectorAll('[data-gk]').forEach(function (e) { e.onclick = function () { tgt = +e.dataset.gk; msg = ''; draw(); }; }); b.querySelectorAll('[data-gv]').forEach(function (e) { e.onclick = function () { invest(tgt, +e.dataset.gv); }; }); b.querySelectorAll('[data-gh]').forEach(function (e) { e.onclick = function () { hire(+e.dataset.gh); }; });
    b.querySelectorAll('[data-ga]').forEach(function (e) { e.onclick = function () { var a = e.dataset.ga; if (a === 'oust') oust(t); else if (a === 'split') split(t); else if (a === 'send') send(t, tgt); else raid(t, tgt, a === 'lead'); }; });
  }
  window.V7Guild = {
    mart: function (k) { return ZONE[k] || q(k).n; },
    crew: function (t, k) { var o = {}, l = land(k), B; Object.keys(GR[t]).forEach(function (id) { GR[t][id][3].forEach(function (x) { if (land(x) === l) o[x] = id; }); }); B = Object.keys(o).map(Number).sort(function (a, b) { return d2(a, k) - d2(b, k); }); return B.length ? gname(t, o[B[0]]) : '一方'; },
    headOf: function (s, t, k) { return head(t, gd(s)[t].own[k]); }, has: function (s, t, k) { return gd(s)[t].own[k] != null; },
    sea: function (k) { return SEA[k] || q(k).n; }, who: function (s, t, k) { var o = gd(s)[t].own[k]; return gname(t, o) + (o === 'me' ? '' : '，頭領 ' + (head(t, o) || {}).name); },
    init: function (g, r) {
      G = g; R = r; SATO = V7Life.SATO; var e = document.createElement('section'), ref = $('siege-card'); e.className = 'card'; e.id = 'guild-card'; e.style.gridColumn = '1/-1'; e.innerHTML = '<h2>群雄版圖</h2><div id="guild-panel"></div>'; ref.parentNode.insertBefore(e, ref);
      var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { draw(); alarm(); } catch (x) { console.error(x); } };
      var P = window.V7Core.prototype, o = P._advanceMonth; if (!o._gd) { P._advanceMonth = function (m) { var x = o.apply(this, arguments); try { if (K() && this.state && !this.state.ending) for (var i = 0; i < (m || 1); i++) month(this.state); } catch (er) { console.error('v7 guild', er); } return x; }; P._advanceMonth._gd = 1; }
    }, draw: draw, canTop: canTop, _dbg: { gd: gd, alarm: alarm, send: send, raid: raid, mine: mine, bases: bases, near: near, month: month, split: split, oust: oust, set tgt(v) { tgt = v; } }
  };
})();
