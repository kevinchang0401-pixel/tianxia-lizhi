/* v7.60 軍旅：都督（鎮守數國、批公文、出兵）、放浪軍（沒有城的勢力）、公文積壓的後果。
 * 規則類別對照三國志10 的公開說明，文字、數值、程式皆自寫。
 * 狀態 flags.tt（都督府）、flags.ban（我的放浪軍）、flags.wan（其他流亡勢力）、flags.hold（上個月的領國數） */
(function () {
  'use strict';
  var G, R, note = '', busy = 0;
  function $(i) { return document.getElementById(i); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function K() { return window.V7Kuni && V7Kuni.K; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function any(L) { return L[rnd(L.length)]; }
  function absM(s) { return s.year * 12 + s.month; }
  function chr(id) { return G.getCharacterById(id); }
  function nm(id) { var c = chr(id); return c ? c.name : '無名'; }
  function kn(k) { return K().by[k].n; }
  function ct(k) { return K().by[k].castle; }
  function fn(f) { return f === -1 ? '你' : K().fac[f] ? K().fac[f].n : '無主'; }
  function lands(s, f) { return K().kuni.filter(function (q) { return V7Kuni.owner(s, q.i) === f; }).map(function (q) { return q.i; }); }
  function rank(s) { return (s.career && s.career.rankLevel) || 0; }
  function rets(s) { return ((s.flags.ret || {}).list) || []; }
  function conqs(s) { return Object.keys(s.flags.conq || {}).map(Number); }
  function dip(s) { return s.flags.dipl = s.flags.dipl || { rel: {}, base: {}, ally: {}, log: [], infamy: 0 }; }
  function log(t) { G._pushLog(t); }
  function toast(t) { if (window.V7Hyojo) V7Hyojo.toast(t); }
  function fame(s, n) { s.stats.名望 = cl(s.stats.名望 + n, 0, 100); }
  function likes(s, id, n) { s.affinity[id] = cl((s.affinity[id] || 0) + n, 0, 100); }
  function abil(s, a) { return (s.abil || {})[a] || 40; }
  function yes(t) { note = t; return { ok: true, message: t }; }
  function no(t) { note = t; return { ok: false, message: t }; }
  function run(f, d) { if (busy) return; var r = G.runSystem(f, 0); if (r && r.ok && d) G.advanceDays(d); R(); return r; }

  /* ================= 都督 ================= */
  var ORD = { gov: ['治民', '民心 +5，每月替主家多收糧'], men: ['徵兵', '每月多得兵 120，民心 −2'], def: ['固守', '來犯的敵軍勝算大減'] };
  function tt(s) { var t = s.flags.tt; if (!t) return null; if (rank(s) < 6 || t.f !== V7Kuni.myFac(s)) { s.flags.tt = null; return null; } t.ks = t.ks.filter(function (k) { return V7Kuni.owner(s, k) === t.f; }); t.ks.forEach(function (k) { if (!t.d[k]) t.d[k] = { t: 400, o: 60, m: 'gov' }; }); return t; }
  function gov(s, t, k) { var used = [V7Kuni.lordOf(t.f), V7Hero.cid()], out = null; t.ks.some(function (j) { var c = V7Kuni.garrison(s, j, 12, t.f).filter(function (c) { return V7Kuni.affil(c) === t.f && used.indexOf(c.id) < 0; })[0]; if (c) used.push(c.id); if (j === k) { out = c || null; return true; } return false; }); return out; } // 一人只守一國，家主留在本城
  function ttMen(t) { return t.ks.reduce(function (a, k) { return a + Math.max(0, t.d[k].t - 100); }, 0); }
  function ttWhy(s) { var f = V7Kuni.myFac(s); if (rank(s) < 6) return '家老以上的身分才能出任'; if (s.flags.tt) return '你已經是都督'; if (lands(s, f).length < 3) return '主家至少要有三國'; if ((s.affinity[V7Kuni.lordOf(f)] || 0) < 40) return '主君好感要 40'; if ((s.flags.ttNo || 0) > absM(s)) return '剛被免職，還要等 ' + (s.flags.ttNo - absM(s)) + ' 個月'; return ''; }
  function fronts(s, f) { return lands(s, f).filter(function (k) { return V7Kuni.neighbors(k).some(function (j) { var o = V7Kuni.owner(s, j); return o !== f && o !== -1 && !dip(s).ally[o]; }); }); }
  function area(s, f, k) { return [k].concat(V7Kuni.neighbors(k).filter(function (j) { return V7Kuni.owner(s, j) === f; }).slice(0, 3)); }
  function goal(s, t) { var T = targets(s, t); t.goal = T.length ? { k: any(T), due: absM(s) + 10 } : null; if (t.goal) log('【都督】主君下令：' + 10 + ' 個月內攻下' + kn(t.goal.k) + '的' + ct(t.goal.k) + '。'); }
  function targets(s, t) { var T = []; t.ks.forEach(function (k) { V7Kuni.neighbors(k).forEach(function (j) { var o = V7Kuni.owner(s, j); if (o !== t.f && o !== -1 && o != null && !dip(s).ally[o] && K().by[j].land === K().by[k].land && T.indexOf(j) < 0) T.push(j); }); }); return T; }
  function take(s, k) { var w = ttWhy(s), f = V7Kuni.myFac(s); if (w) return no(w); var t = s.flags.tt = { f: f, ks: area(s, f, k), d: {}, doc: [], food: 300, miss: 0, war: null }; tt(s); goal(s, t); docs(s, t, 2); log('【都督】你受命為都督，鎮守' + t.ks.map(kn).join('、') + '。'); G.addFeat({ id: 'totoku', name: '一方都督', path: '武士', summary: V7Hero.name() + '受命鎮守' + t.ks.map(kn).join('、') + '，數國兵馬都聽一人號令。' }); return yes('主君把軍配交到你手上：「' + t.ks.map(kn).join('、') + '，都交給你了。」'); }
  function wOdds(s, t, k, who) { var o = V7Kuni.owner(s, k), c = who ? chr(who) : null, L = c ? c.統御 || 50 : abil(s, '統御'); return cl(0.3 + (ttMen(t) - 700 - lands(s, o).length * 90) / 4500 + (L - 70) / 200 + (window.V7Land && V7Land.sub(s, k) ? 0.12 : 0), 0.08, 0.85); }
  function war(s, k, who) { var t = tt(s); if (!t || t.war) return no('已有一支軍隊在外。'); if (ttMen(t) < 600) return no('能調動的兵不滿六百。'); var fd = Math.round(ttMen(t) / 6); if (t.food < fd) return no('軍糧不夠，要 ' + fd + ' 石。'); t.food -= fd; t.war = { k: k, who: who, p: wOdds(s, t, k, who), at: absM(s) + 1 }; return yes((who ? nm(who) : '副將') + '領命出兵' + ct(k) + '，下個月就有結果。'); }
  function warEnd(s, t) {
    var w = t.war, o = V7Kuni.owner(s, w.k), ok = Math.random() < w.p; t.war = null; if (o === t.f || o === -1) return; t.ks.forEach(function (k) { t.d[k].t = Math.max(100, Math.round(t.d[k].t * (ok ? 0.78 : 0.62))); }); dip(s).rel[o] = cl((dip(s).rel[o] || 0) - 15, -100, 100);
    if (ok) won(s, t, w.k, o); else { V7Hyojo.addMerit(s, -10, '攻打' + ct(w.k) + '失利'); log('【都督】' + (w.who ? nm(w.who) : '副將') + '攻打' + ct(w.k) + '失利，退回境內。'); }
  }
  function won(s, t, k, o) { (s.flags.facOv = s.flags.facOv || {})[k] = t.f; join(s, t, k); V7Hyojo.addMerit(s, 90, '麾下攻下' + ct(k)); log('【都督】麾下攻下' + fn(o) + '的' + kn(k) + '・' + ct(k) + '！'); toast('都督府攻下' + ct(k)); }
  function join(s, t, k) { if (t.ks.indexOf(k) < 0 && t.ks.length < 6 && t.ks.some(function (j) { return V7Kuni.neighbors(j).indexOf(k) >= 0; })) { t.ks.push(k); tt(s); } }
  /* 公文：各地送到都督案上的事。放著不批會出事 */
  var DOC = {
    help: ['請求援兵', '邊境不安，請撥兵 200。', function (s, t, d) { var r = t.ks.filter(function (k) { return k !== d.k; }).sort(function (a, b) { return t.d[b].t - t.d[a].t; })[0]; if (r == null || t.d[r].t < 350) return '各地都抽不出兵。'; t.d[r].t -= 200; t.d[d.k].t += 200; t.d[d.k].o = cl(t.d[d.k].o + 6, 0, 100); }],
    food: ['請求開倉', '收成不好，請放糧 60 石。', function (s, t, d) { if (t.food < 60) return '軍糧不夠。'; t.food -= 60; t.d[d.k].o = cl(t.d[d.k].o + 14, 0, 100); }],
    thief: ['山賊出沒', '山賊截了年貢。請准我帶兵清剿，折損難免。', function (s, t, d) { t.d[d.k].t = Math.max(100, t.d[d.k].t - 50); t.d[d.k].o = cl(t.d[d.k].o + 10, 0, 100); t.food += 40; }],
    tax: ['請求減賦', '百姓吃緊，請免一季的糧。', function (s, t, d) { t.d[d.k].o = cl(t.d[d.k].o + 18, 0, 100); t.food = Math.max(0, t.food - 40); }],
    war: ['請戰', '', function (s, t, d) { var r = war(s, d.g, d.who); return r.ok ? '' : r.message; }]
  };
  function docs(s, t, n) { while (n-- > 0 && t.doc.length < 8) { if (!t.ks.length) return; var k = any(t.ks), T = targets(s, t).filter(function (j) { return V7Kuni.neighbors(k).indexOf(j) >= 0; }), c = gov(s, t, k), id = any(['help', 'food', 'thief', 'tax', 'war', 'war']); if (id === 'war' && (!T.length || !c)) id = 'thief'; t.doc.push({ t: id, k: k, who: c ? c.id : null, g: id === 'war' ? any(T) : null, m: absM(s) }); } }
  function answer(s, i, y) { var t = tt(s), d = t && t.doc[i]; if (!d) return no(''); if (y) { var e = DOC[d.t][2](s, t, d); if (e) return no(e); V7Hyojo.addMerit(s, 6, '批示公文'); } else t.d[d.k].o = cl(t.d[d.k].o - (d.t === 'war' ? 0 : 4), 0, 100); t.doc.splice(i, 1); return yes(y ? kn(d.k) + '的「' + DOC[d.t][0] + '」批准了。' : '你駁回了' + kn(d.k) + '的「' + DOC[d.t][0] + '」。'); }
  function ttMonth(s) {
    var t = tt(s), M = absM(s), n = 0; if (!t) return; if (!t.ks.length) { fire(s, '轄下諸國盡失'); return; }
    t.ks.forEach(function (k) { var d = t.d[k], c = gov(s, t, k), z = c ? (c.政治 || 50) : 45; d.t = Math.min(1500, Math.round(d.t + 30 + (d.m === 'men' ? 120 : 0))); d.o = cl(d.o + (d.m === 'gov' ? 5 : d.m === 'men' ? -2 : 0), 0, 100); t.food += Math.round((d.m === 'gov' ? 26 : 12) * z / 60 * d.o / 60 - d.t / 40); });
    if (t.food < 0) { t.food = 0; t.ks.forEach(function (k) { t.d[k].t = Math.max(100, Math.round(t.d[k].t * 0.85)); }); log('【都督】軍糧見底，兵士成群逃走。'); }
    var fm = 300 * t.ks.length, ex = t.food - fm; if (ex > 0) { t.food = fm; V7Hyojo.addMerit(s, Math.min(20, Math.ceil(ex / 12)), '餘糧上繳'); }
    t.doc.forEach(function (d) { if (t.ks.indexOf(d.k) < 0) d.m = -99; else if (M - d.m >= 2) { n++; t.d[d.k].o = cl(t.d[d.k].o - 8, 0, 100); } }); t.doc = t.doc.filter(function (d) { return d.m > 0 && M - d.m < 5; });
    if (n) { V7Hyojo.addMerit(s, -8 * n, '公文積壓'); log('【公文】有 ' + n + ' 件公文壓了兩個月以上，各地民心下滑，你的功勳也受影響。'); toast(n + ' 件公文積壓'); }
    t.ks.forEach(function (k) { var d = t.d[k]; if (d.o < 25 && Math.random() < 0.4) { d.t = Math.max(100, Math.round(d.t * 0.7)); d.o = 40; V7Hyojo.addMerit(s, -30, kn(k) + '民變'); log('【都督】' + kn(k) + '爆發民變，兵力折損三成。'); toast(kn(k) + '民變'); } });
    if (t.war && t.war.at <= M) warEnd(s, t);
    if (t.goal) { var o = V7Kuni.owner(s, t.goal.k); if (o === t.f || o === -1) { V7Hyojo.addMerit(s, 260, '達成都督軍令'); likes(s, V7Kuni.lordOf(t.f), 8); fame(s, 3); log('【都督】軍令達成，主君大悅。功勳 +260。'); t.miss = 0; if (o === t.f) join(s, t, t.goal.k); goal(s, t); } else if (t.goal.due <= M) { t.miss++; V7Hyojo.addMerit(s, -80, '都督軍令逾期'); log('【都督】軍令逾期，主君不悅。'); if (t.miss >= 2) { fire(s, '兩度貽誤軍機'); return; } goal(s, t); } } else goal(s, t);
    docs(s, t, 1 + rnd(2)); V7Hyojo.addMerit(s, 12, '鎮守一方');
  }
  function fire(s, why) { s.flags.tt = null; s.flags.ttNo = absM(s) + 12; likes(s, V7Kuni.lordOf(V7Kuni.myFac(s)), -10); log('【都督】' + why + '，你被免去都督之職。'); toast('被免去都督'); }

  /* ================= 放浪軍 ================= */
  function band(s) { return s.flags.ban || null; }
  function banWhy(s) { if (rank(s)) return '有主家的人不能自立旗號'; if (conqs(s).length) return '你已經有領地'; if (band(s)) return ''; if (s.stats.名望 < 15) return '名望要 15，才有人肯跟'; if (s.gold < 150) return '要 150 貫的軍資'; return ''; }
  function up(s, n, why) { s.flags.ban = { n: n, f: 60, mo: 70, at: null, tr: 0, req: null }; G.addFeat({ id: 'horo', name: '放浪之軍', path: '武士', summary: V7Hero.name() + why + '，帶著' + n + ' 人走上沒有城的路。' }); }
  function raise(s) { var w = banWhy(s); if (w || band(s)) return no(w || '已經舉旗'); s.gold -= 150; var n = 120 + Math.round(s.stats.名望 * 3 + abil(s, '魅力') * 2 + rets(s).length * 40); up(s, n, '舉旗募兵'); log('【放浪軍】你舉起旗號，' + n + ' 人聚到旗下。'); return yes('旗子升起來了。' + n + ' 人願意跟著你走。'); }
  var ACT = {
    hire: ['募兵', '80 貫、10 日', 10, function (s, b) { if (s.gold < 80) return no('要 80 貫。'); s.gold -= 80; var n = 60 + Math.round(abil(s, '魅力') * 1.2 + s.stats.名望); b.n += n; b.mo = cl(b.mo - 3, 0, 100); return yes('又有 ' + n + ' 人投到旗下。'); }],
    beg: ['向村莊借糧', '看魅力，5 日', 5, function (s, b) { var g = 15 + Math.round(abil(s, '魅力') / 2 + s.stats.名望 / 4); b.f += g; return yes('村長打開了倉門，借給你 ' + g + ' 石。'); }],
    rob: ['劫糧', '糧多，名望 −4，5 日', 5, function (s, b) { var g = 90 + rnd(60), o = V7Kuni.owner(s, s.flags.kuni || 0); b.f += g; fame(s, -4); if (o >= 0) { dip(s).rel[o] = cl((dip(s).rel[o] || 0) - 12, -100, 100); if (b.at === o) { b.tr -= 25; } } return yes('搶到 ' + g + ' 石糧。村裡的人躲在門後看著你們離開。'); }],
    buy: ['買糧', '60 貫換 80 石', 0, function (s, b) { if (s.gold < 60) return no('要 60 貫。'); s.gold -= 60; b.f += 80; return yes('糧車裝滿了，多了 80 石。'); }],
    drill: ['操練', '看統御，10 日', 10, function (s, b) { var g = 8 + Math.round(abil(s, '統御') / 10); b.mo = cl(b.mo + g, 0, 100); s.abil.統御 = cl(abil(s, '統御') + (Math.random() < 0.3 ? 1 : 0), 0, 100); return yes('隊伍走得整齊多了，士氣 +' + g + '。'); }]
  };
  function hostWhy(s, f) { var b = band(s); if (!b || b.at != null) return '已有寄身之處'; if (f == null || f < 0) return '這裡沒有主人'; if ((dip(s).rel[f] || 0) < -20) return '對方不歡迎你'; if ((s.affinity[V7Kuni.lordOf(f)] || 0) + s.stats.名望 + b.n / 40 < 35) return '名望、好感或兵力不足，對方看不上'; return ''; }
  function lodge(s) { var f = V7Kuni.owner(s, s.flags.kuni || 0), w = hostWhy(s, f), b = band(s); if (w) return no(w); b.at = f; b.tr = 20; b.req = null; log('【放浪軍】你帶著隊伍寄身' + fn(f) + '，以客將相待。'); return yes(nm(V7Kuni.lordOf(f)) + '撥出一處營地：「軍糧由我供應，有事時請借你的刀一用。」'); }
  function leave(s) { var b = band(s); if (!b || b.at == null) return no(''); var f = b.at; b.at = null; b.req = null; likes(s, V7Kuni.lordOf(f), -3); return yes('你向' + fn(f) + '辭行，再度上路。'); }
  function lose(b, r) { b.n = Math.max(0, Math.round(b.n * r)); }
  async function fight(k, role, f, foe) { // 真的打一場
    var s = G.state, b = band(s), my = cl(b.n, 100, 2200); busy = 1; var r = null; try { r = await V7Campaign.serve(k, role, f, foe, { men: my, mor: 60 + b.mo * 0.5 }); } finally { busy = 0; }
    b = band(G.state); if (r && b) { var m = r.mine.filter(function (x) { return x.cid === 'player'; }), a = m.reduce(function (t, x) { return t + (x.out ? x.sol * 0.6 : x.sol); }, 0), z = m.reduce(function (t, x) { return t + x.max; }, 0); lose(b, cl((z ? a / z : 1) + 0.05, 0.25, 1)); b.mo = cl(b.mo + (r.won ? 12 : -15), 0, 100); } return r;
  }
  async function answerReq() { // 客將：替主人出陣
    var s = G.state, b = band(s), q = b && b.req; if (!q || busy) return; b.req = null; var f = b.at, foe = V7Kuni.owner(s, q.k); if (foe === f || foe < 0) { note = '戰事已經結束。'; return R(); }
    var d = V7Map.days(s.flags.kuni || 0, q.k); s.flags.kuni = q.k; G.advanceDays(Math.min(20, d || 0)); if (G.state.ending) return R(); var r = await fight(q.k, 'atk', f, foe); s = G.state; b = band(s); if (!r || !b) return R();
    G.runSystem(function (s) { b = band(s); if (r.won) { b.tr += 22; likes(s, V7Kuni.lordOf(f), 10); s.gold += 120; fame(s, 3); if (V7Kuni.owner(s, q.k) === foe && lands(s, foe).length > 1) (s.flags.facOv = s.flags.facOv || {})[q.k] = f; log('【放浪軍】你替' + fn(f) + '攻下' + ct(q.k) + '，得賞 120 貫。'); return yes('攻下' + ct(q.k) + '。' + fn(f) + '賞了 120 貫，對你更加信任。'); } b.tr += 4; return yes('沒能攻下' + ct(q.k) + '，你帶著剩下的人退了回來。'); }, 0); G.advanceDays(3); R();
  }
  function grantWhy(s) { var b = band(s); if (!b || b.at == null) return '要先寄身於人'; if (b.tr < 60) return '信任要 60（現在 ' + b.tr + '）'; if (lands(s, b.at).length < 3) return '對方自己的城也不多'; return ''; }
  function grant(s) { var w = grantWhy(s), b = band(s); if (w) return no(w); var f = b.at, L = lands(s, f).filter(function (k) { return k !== V7Kuni.capital(s, f); }), k = L.filter(function (k) { return fronts(s, f).indexOf(k) >= 0; })[0] || L[0]; settle(s, k); var D = dip(s); D.ally[f] = 1; if (s.flags.nb) s.flags.nb.at[f] = absM(s) + 12; D.rel[f] = cl((D.rel[f] || 0) + 30, -100, 100); log('【放浪軍】' + fn(f) + '把' + kn(k) + '的' + ct(k) + '借給你安身，結盟十二個月。'); return yes('「' + ct(k) + '先借你安身。」你終於又有了一座城。'); }
  function settle(s, k) { var b = band(s); (s.flags.conq = s.flags.conq || {})[k] = 1; if (s.flags.facOv) delete s.flags.facOv[k]; V7Naisei.dom(s, k); s.flags.seat = k; if (b) absorb(s); G.addFeat({ id: 'horo_shiro', name: '落地生根', path: '武士', summary: V7Hero.name() + '的隊伍有了自己的城：' + ct(k) + '。' }); }
  function absorb(s) { var b = band(s), C = conqs(s); if (!b) return; if (C.length) { var d = V7Naisei.dom(s, C[0]); d.t += b.n; s.flags.food = (s.flags.food == null ? 100 : s.flags.food) + b.f; s.flags.ban = null; log('【放浪軍】旗下 ' + b.n + ' 人入駐' + ct(C[0]) + '，放浪的日子結束了。'); } else if (rank(s)) { V7Hyojo.addMerit(s, Math.round(b.n / 8), '帶兵投效'); s.flags.ban = null; log('【放浪軍】旗下 ' + b.n + ' 人編入主家的軍隊。'); } }
  function seizeWhy(s, k) { var b = band(s), o = V7Kuni.owner(s, k); if (!b) return '要先舉旗'; if (b.n < 300) return '兵不滿三百'; if (o == null || o < 0) return '這座城無主可攻'; return ''; }
  function seize() { var s = G.state, k = s.flags.kuni || 0, w = seizeWhy(s, k), b = band(s); if (w) { note = w; return R(); } if (b.at != null && b.at === V7Kuni.owner(s, k)) { var f = b.at; b.at = null; b.req = null; dip(s).infamy = (dip(s).infamy || 0) + 15; dip(s).rel[f] = -80; s.affinity[V7Kuni.lordOf(f)] = 0; fame(s, -6); log('【放浪軍】你趁夜對收留你的' + fn(f) + '舉兵。天下人都在議論這件事。'); s.flags.betr = 1; } V7Campaign.open(k, 'atk'); }
  function banMonth(s) {
    var b = band(s), h = s.flags.kuni || 0; if (!b) return; if (rank(s) || conqs(s).length) return absorb(s); var eat = Math.ceil(b.n / 12);
    if (b.at != null) { if (!lands(s, b.at).length) { log('【放浪軍】收留你的' + fn(b.at) + '滅亡了，你們又得上路。'); b.at = null; b.req = null; } else { b.tr += 3; if (b.req && b.req.due <= absM(s)) { b.req = null; b.tr -= 15; log('【放浪軍】你沒有回應' + fn(b.at) + '的請求，信任 −15。'); } if (b.tr < 0) { log('【放浪軍】' + fn(b.at) + '請你們離開。'); b.at = null; } else if (!b.req && Math.random() < 0.4) { var T = []; lands(s, b.at).forEach(function (k) { V7Kuni.neighbors(k).forEach(function (j) { var o = V7Kuni.owner(s, j); if (o >= 0 && o !== b.at && K().by[j].land === K().by[k].land) T.push(j); }); }); if (T.length) { b.req = { k: any(T), due: absM(s) + 3 }; log('【放浪軍】' + fn(b.at) + '請你出陣，攻打' + ct(b.req.k) + '。'); toast(fn(b.at) + '請你出陣'); } } } eat = 0; }
    b.f -= eat; if (b.f < 0) { b.f = 0; b.mo = cl(b.mo - 22, 0, 100); lose(b, 0.82); log('【放浪軍】糧盡，兵士離散，剩 ' + b.n + ' 人。'); toast('軍糧見底'); }
    if (b.mo < 25) lose(b, 0.85); if (b.n < 40) { s.flags.ban = null; log('【放浪軍】人都走光了，只剩一面旗。'); toast('放浪軍解散'); return; }
    var o = V7Kuni.owner(s, h); if (b.at == null && b.n >= 600 && o >= 0 && Math.random() < 0.2) { b.mo = cl(b.mo - 8, 0, 100); lose(b, 0.92); dip(s).rel[o] = cl((dip(s).rel[o] || 0) - 8, -100, 100); log('【放浪軍】' + fn(o) + '不願大軍久留境內，派兵驅趕，你折了一成人馬。寄身於人或換個地方落腳比較安全。'); }
  }
  /* 其他流亡勢力：亡國之主帶著殘部在外遊走，等機會東山再起 */
  function wan(s) { return s.flags.wan = s.flags.wan || {}; }
  function okLord(s, f) { var id = V7Kuni.lordOf(f); return id && id !== V7Hero.cid() && chr(id) && !rets(s).some(function (m) { return m.id === id; }) ? id : null; }
  function wanMonth(s) {
    var W = wan(s), me = V7Kuni.myFac(s); K().fac.forEach(function (x, f) { if (x.hide) return; var n = lands(s, f).length; if (n) { delete W[f]; return; } var H = K().kuni.filter(function (q) { return q.f === f; }); if (!H.length || f === me || !okLord(s, f)) { delete W[f]; return; } if (W[f]) return; if (W[f] === 0) return; W[f] = { k: any(H).i, n: 300 + rnd(300), t: absM(s) }; log('【天下】' + fn(f) + '失去所有城池，' + nm(V7Kuni.lordOf(f)) + '帶著殘部流亡在外。'); });
    Object.keys(W).forEach(function (f) { var w = W[f]; if (!w) return; if (absM(s) - w.t > 180) { W[f] = 0; return; } if (Math.random() < 0.4) { var N = V7Kuni.neighbors(w.k).filter(function (j) { return K().by[j].land === K().by[w.k].land; }); if (N.length) w.k = any(N); } w.n += 8; var o = V7Kuni.owner(s, w.k); if (o >= 0 && o !== me && lands(s, o).length >= 3 && V7Kuni.capital(s, o) !== w.k && Math.random() < 0.025 + w.n / 40000) { (s.flags.facOv = s.flags.facOv || {})[w.k] = +f; delete W[f]; log('【天下】' + fn(f) + '的' + nm(V7Kuni.lordOf(+f)) + '奪下' + kn(w.k) + '的' + ct(w.k) + '，重新舉起家旗！'); toast(fn(f) + '東山再起'); } });
  }
  function near(s) { var W = wan(s); return Object.keys(W).filter(function (f) { return W[f] && W[f].k === (s.flags.kuni || 0) && okLord(s, +f); }).map(Number); }
  function wanAct(s, a, f) {
    var w = wan(s)[f], id = okLord(s, f), b = band(s); if (!w || !id) return no('他們已經離開了。');
    if (a === 'aid') { if (s.gold < 100) return no('要 100 貫。'); s.gold -= 100; w.n += 200; likes(s, id, 15); return yes(nm(id) + '深深低頭：「這份恩情，不會忘。」好感 +15。'); }
    if ((s.affinity[id] || 0) < 50) return no('好感要 50。'); if (rets(s).some(function (m) { return m.id === id; })) return no(''); if (!b && !conqs(s).length) return no('要有領地或自己的隊伍。'); if (rets(s).length >= 12) return no('家臣已滿。');
    var r = s.flags.ret = s.flags.ret || { list: [], pool: [], poolM: '' }; r.list.push({ id: id, loy: 70, kuni: null }); if (b) b.n += w.n; else V7Naisei.dom(s, conqs(s)[0]).t += w.n; wan(s)[f] = 0; log('【放浪軍】' + nm(id) + '率 ' + w.n + ' 人與你合流。'); return yes(nm(id) + '把家旗收進箱底：「從今天起，看你的旗。」');
  }

  /* ================= 領地公文積壓 ================= */
  function stale(s) { var N = s.flags.nb, M = absM(s); return N ? N.iss.filter(function (i) { return i.m0 && M - i.m0 >= 2; }).length : 0; }
  function heap(s) {
    var N = s.flags.nb, M = absM(s), n = 0, L = conqs(s); if (!N || !L.length) return; N.iss.forEach(function (i) { if (!i.m0) i.m0 = M; else if (M - i.m0 >= 2) { n++; var d = V7Naisei.dom(s, i.k != null && L.indexOf(i.k) >= 0 ? i.k : L[0]); d.o = Math.max(5, d.o - 5); } });
    if (n) { log('【公文】' + n + ' 件領內問題放了兩個月以上，治安下滑。到「領國經營」批示。'); toast(n + ' 件公文積壓'); } N.prop.forEach(function (p) { if (M - p.m === 1 && !p.nag) { p.nag = 1; var m = rets(s).filter(function (x) { return x.id === p.who; })[0]; if (m) { m.loy = Math.max(0, m.loy - 3); log('【公文】' + nm(p.who) + '的具申等了一個月沒有回音，忠誠 −3。'); } } });
  }

  function month(s) {
    var n = conqs(s).length; if (!n && s.flags.hold && !rank(s) && !band(s) && V7Kuni.myFac(s) == null) { up(s, 200 + rets(s).length * 60, '失去最後一座城'); log('【放浪軍】最後一座城也丟了。' + s.flags.ban.n + ' 人跟著你殺出重圍，從今天起四處為家。'); toast('你成了放浪軍'); } s.flags.hold = n;
    ttMonth(s); banMonth(s); wanMonth(s); heap(s);
  }

  /* ================= 畫面 ================= */
  function btn(a, t, off, c) { return '<button data-ho="' + a + '"' + (off ? ' disabled title="' + esc(off) + '"' : '') + (c ? ' class="' + c + '"' : '') + '>' + esc(t) + '</button> '; }
  function face(id) { var u = id && V7Axis.face(id); return u ? '<img src="' + u + '" alt="">' : ''; }
  function meter(v, c) { return '<span class="ho-b"><i style="width:' + cl(v, 0, 100) + '%;background:' + c + '"></i></span>'; }
  function ttView(s) {
    var t = tt(s), w = ttWhy(s), f = V7Kuni.myFac(s); if (!t) return '<h3>都督</h3><p>主家把相鄰的數國交給一個人鎮守。你要替每一國定方針、批各地送來的公文、在期限內完成軍令。</p>' + (w ? '<p><b>' + w + '。</b></p>' : '<p>選一處當都督府，相鄰的主家領國一起歸你調度：</p>' + (fronts(s, f).length ? fronts(s, f) : lands(s, f)).slice(0, 8).map(function (k) { return btn('take|' + k, kn(k) + '（' + area(s, f, k).length + ' 國）'); }).join(''));
    var M = absM(s), T = targets(s, t);
    return '<h3>' + esc(fn(t.f)) + '都督府</h3><p>可調兵力 <b>' + ttMen(t) + '</b>　軍糧 <b>' + t.food + '</b> 石' + (t.goal ? '<br>軍令：攻下 <b>' + kn(t.goal.k) + '・' + ct(t.goal.k) + '</b>（剩 ' + Math.max(0, t.goal.due - M) + ' 個月' + (t.miss ? '，已逾期一次，再逾期就免職' : '') + '）' : '') + (t.war ? '<br>出征中：' + esc(t.war.who ? nm(t.war.who) : '副將') + '攻 ' + ct(t.war.k) + '（勝算 ' + Math.round(t.war.p * 100) + '%）' : '') + '</p><div class="ho-g">' + t.ks.map(function (k) { var d = t.d[k], c = gov(s, t, k); return '<div class="ho-c">' + face(c && c.id) + '<b>' + esc(kn(k)) + '</b>　太守 ' + esc(c ? c.name : '城代') + '<br>兵 ' + d.t + '　民心 ' + d.o + meter(d.o, d.o < 35 ? '#b5382a' : '#3b7d4f') + '<br>' + Object.keys(ORD).map(function (m) { return '<button data-ho="ord|' + k + '|' + m + '"' + (d.m === m ? ' class="on"' : '') + ' title="' + ORD[m][1] + '">' + ORD[m][0] + '</button>'; }).join(' ') + '</div>'; }).join('') + '</div><h3>案上的公文（' + t.doc.length + '）</h3>' + (t.doc.length ? '<div class="ho-g">' + t.doc.map(function (d, i) { var a = M - d.m; return '<div class="ho-c' + (a >= 2 ? ' late' : '') + '">' + face(d.who) + '<b>' + esc(kn(d.k)) + '：' + DOC[d.t][0] + '</b>' + (a ? '　<small>壓了 ' + a + ' 個月</small>' : '') + '<br><small>' + (d.t === 'war' ? esc(nm(d.who)) + '願領兵攻打' + kn(d.g) + '的' + ct(d.g) + '。勝算 ' + Math.round(wOdds(s, t, d.g, d.who) * 100) + '%，用糧 ' + Math.round(ttMen(t) / 6) + ' 石。' : DOC[d.t][1]) + '</small><br>' + btn('ok|' + i, '准') + btn('ng|' + i, '駁回') + '</div>'; }).join('') + '</div>' : '<p>沒有等你批示的公文。</p>') + '<h3>出兵</h3><p>親征要到大地圖上開戰，都督府的兵可以全部帶上；派副將則下個月有結果。</p>' + T.map(function (k) { return btn('war|' + k, '派兵攻 ' + kn(k) + '（' + Math.round(wOdds(s, t, k) * 100) + '%）', t.war ? '已有軍隊在外' : '') + btn('self|' + k, '親征 ' + kn(k)); }).join('') + '<p>' + btn('quit', '請辭都督') + '</p>';
  }
  function banView(s) {
    var b = band(s), k = s.flags.kuni || 0, o = V7Kuni.owner(s, k), w = banWhy(s); if (!b) return '<h3>放浪軍</h3><p>沒有城，也可以有軍隊。舉旗之後帶著人四處走，替人打仗、寄身他家，或等機會奪一座城。失去最後一座城時，殘部也會跟著你流浪。</p>' + (w ? '<p><b>' + w + '。</b></p>' : btn('raise', '舉旗（150 貫）', '', 'btn-primary'));
    var hw = hostWhy(s, o), sw = seizeWhy(s, k), gw = grantWhy(s);
    return '<h3>你的放浪軍</h3><p>兵 <b>' + b.n + '</b>　糧 <b>' + b.f + '</b> 石（每月吃 ' + (b.at == null ? Math.ceil(b.n / 12) : '0，由' + esc(fn(b.at)) + '供應') + '）　士氣 ' + b.mo + meter(b.mo, b.mo < 35 ? '#b5382a' : '#3b7d4f') + (b.at != null ? '<br>寄身 <b>' + esc(fn(b.at)) + '</b>　信任 ' + b.tr + meter(b.tr, '#0f5a9a') : '') + '</p>' + (b.req ? '<div class="ho-c late"><b>' + esc(fn(b.at)) + '請你出陣</b><br>攻打 ' + kn(b.req.k) + '・' + ct(b.req.k) + '，剩 ' + Math.max(0, b.req.due - absM(s)) + ' 個月<br>' + btn('req', '出陣', '', 'btn-primary') + '</div>' : '') + '<p>' + Object.keys(ACT).map(function (a) { return btn('act|' + a, ACT[a][0] + '（' + ACT[a][1] + '）'); }).join('') + '</p><p>現在在 <b>' + kn(k) + '</b>，' + (o >= 0 ? esc(fn(o)) + '的領地。' : '無主之地。') + '</p><p>' + (b.at == null ? btn('lodge', '寄身' + (o >= 0 ? fn(o) : ''), hw) : btn('leave', '辭行') + btn('grant', '請求借城', gw)) + btn('seize', (b.at != null && b.at === o ? '反噬恩主，奪取' : '攻打') + ct(k), sw) + '</p>' + (hw && b.at == null ? '<small>寄身：' + hw + '。</small> ' : '') + (sw ? '<small>攻城：' + sw + '。</small> ' : '') + (b.at != null && gw ? '<small>借城：' + gw + '。</small>' : '');
  }
  function wanView(s) { var W = wan(s), L = Object.keys(W).filter(function (f) { return W[f] && okLord(s, +f); }), N = near(s); return '<h3>流亡的勢力</h3>' + (L.length ? '<div class="ho-g">' + L.map(function (f) { f = +f; var id = okLord(s, f), at = N.indexOf(f) >= 0; return '<div class="ho-c">' + face(id) + '<b>' + esc(nm(id)) + '</b>（' + esc(fn(f)) + '）<br>' + W[f].n + ' 人，在 ' + kn(W[f].k) + '<br><small>好感 ' + (s.affinity[id] || 0) + '</small><br>' + (at ? btn('wan|aid|' + f, '資助（100 貫）') + btn('wan|join|' + f, '邀他合流', (s.affinity[id] || 0) < 50 ? '好感要 50' : '') : '<small>到當地才能見面。</small>') + '</div>'; }).join('') + '</div>' : '<p>目前沒有亡國之主在外流浪。</p>'); }
  function draw() {
    var b = $('host-panel'); if (!b || !K() || !G.state || !G.state.flags) return; var s = G.state;
    b.innerHTML = (note ? '<p class="ho-m">' + esc(note) + '</p>' : '') + (rank(s) ? ttView(s) + (band(s) ? banView(s) : '') : banView(s)) + wanView(s);
    b.querySelectorAll('[data-ho]').forEach(function (e) { e.onclick = function () { act(e.dataset.ho.split('|')); }; });
  }
  function act(a) {
    var c = a[0]; note = ''; if (busy) return; if (c === 'req') return answerReq(); if (c === 'seize') return seize(); if (c === 'self') return V7Campaign.open(+a[1], 'atk');
    if (c === 'act') return run(function (s) { return ACT[a[1]][3](s, band(s)); }, ACT[a[1]][2]);
    run(function (s) { var t; switch (c) {
      case 'take': return take(s, +a[1]); case 'ord': t = tt(s); t.d[a[1]].m = a[2]; return yes(kn(+a[1]) + '改為「' + ORD[a[2]][0] + '」：' + ORD[a[2]][1] + '。'); case 'ok': return answer(s, +a[1], 1); case 'ng': return answer(s, +a[1], 0); case 'war': return war(s, +a[1], null);
      case 'quit': s.flags.tt = null; s.flags.ttNo = absM(s) + 6; return yes('你交還軍配，卸下都督之職。'); case 'raise': return raise(s); case 'lodge': return lodge(s); case 'leave': return leave(s); case 'grant': return grant(s); case 'wan': return wanAct(s, a[1], +a[2]); } return no(''); }, 0);
  }

  window.V7Host = {
    men: function (s) { var b = band(s), t = s.flags.tt ? tt(s) : null; return b ? b.n : t ? ttMen(t) : 0; }, // 出陣時可另外帶的兵
    out: function (s, n) { var b = band(s), t = tt(s); if (b) { b.n -= n; return; } if (t) t.ks.forEach(function (k) { var d = t.d[k], x = Math.min(n, Math.max(0, d.t - 100)); d.t -= x; n -= x; }); },
    back: function (s, n) { var b = band(s), t = tt(s), C = conqs(s); if (b) { b.n += n; if (C.length) absorb(s); } else if (t && t.ks.length) t.d[t.ks[0]].t += n; else if (C.length) V7Naisei.dom(s, C[0]).t += n; },
    guard: function (s, k) { var t = s.flags.tt ? tt(s) : null; return t && t.ks.indexOf(k) >= 0 ? (t.d[k].m === 'def' ? 0.25 : 0.05) + t.d[k].t / 8000 : 0; }, stale: stale,
    marks: function (s, land, u) { var W = wan(s), o = Object.keys(W).filter(function (f) { return W[f] && okLord(s, +f) && K().by[W[f].k].land === land; }).map(function (f) { var q = K().by[W[f].k], c = K().fac[f].c || '#777'; return '<g transform="translate(' + (q.x + 24 * u) + ' ' + (q.y - 16 * u) + ') scale(' + u + ')" pointer-events="none"><path d="M0 14V-14H16L12 -8L16 -2H0" fill="' + c + '" stroke="#fff" stroke-width="1.5"/><title>' + esc(fn(+f)) + '殘部</title></g>'; }).join(''); return o; },
    init: function (g, r) {
      G = g; R = r; var st = document.createElement('style'); st.id = 'ho-css'; st.textContent = '.ho-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}.ho-c{border:1px solid #d8c79a;border-radius:8px;padding:8px 10px;background:#fffdf5;line-height:1.6;min-height:84px;overflow:hidden}.ho-c.late{border-color:#b5382a;background:#fdf1ed}.ho-c img{float:left;width:56px;height:72px;object-fit:cover;object-position:top;border-radius:6px;margin-right:8px}#host-panel button{margin:3px 0}#host-panel .on{background:#8a2a1a;color:#fff}.ho-b{display:inline-block;width:72px;height:8px;border-radius:4px;background:#ddd3b8;margin-left:6px;overflow:hidden;vertical-align:middle}.ho-b i{display:block;height:100%}.ho-m{background:#fff3cf;border-radius:6px;padding:6px 10px;color:#7a2a10}'; document.head.appendChild(st);
      var ref = $('dipl-card') || $('siege-card'), e = document.createElement('section'); e.className = 'card'; e.id = 'host-card'; e.style.gridColumn = '1/-1'; e.innerHTML = '<h2>都督・放浪軍</h2><div id="host-panel"></div>'; ref.parentNode.insertBefore(e, ref);
      var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { var s = G.state; if (s && s.flags && K() && band(s) && !s.flags.camp && (conqs(s).length || rank(s))) absorb(s); draw(); } catch (x) { console.error(x); } };
      var X = window.V7Nobu && V7Nobu._x && V7Nobu._x.V, vi = X && X.iss; if (vi) X.iss = function (s) { var n = stale(s); return (n ? '<p style="color:#b5382a"><b>有 ' + n + ' 件放了兩個月以上，每拖一個月，當地治安 −5。</b></p>' : '') + vi.apply(this, arguments); };
      var P = window.V7Core.prototype, o = P._advanceMonth; if (!o._ho) { P._advanceMonth = function (m) { var x = o.apply(this, arguments); try { if (K() && this.state && !this.state.ending) for (var i = 0; i < (m || 1); i++) month(this.state); } catch (er) { console.error('v7 host', er); } return x; }; Object.keys(o).forEach(function (k) { P._advanceMonth[k] = o[k]; }); P._advanceMonth._ho = 1; }
    }, _dbg: { month: month, tt: tt, take: take, raise: raise, band: band, wan: wan, act: act, answer: answer, war: war, lodge: lodge, grant: grant, heap: heap, fronts: fronts, targets: targets, answerReq: answerReq, wanAct: wanAct } };
})();
