/* v7.52 主君繼位＋主從之情（對照《太閤立志傳Ⅴ》的主家更迭與《信長之野望・新生》的直談、相性、主義、家寶、婚配、役職；規則類別相同，文字、數值、程式皆自寫）。
 * 狀態 flags.hs = { age:{勢力:年齡}, lord:{勢力:人物id}, ill:{勢力:剩餘月}, pend:{f,old,c:[候選]}, sale:寶物, tre:[寶物id], hime:[{n,y}], ask:[求見], tm:{家臣id:月} }
 * 家臣另加 tre:[寶物id]、wed:1 一門、off:役職。經由 V7Nobu._x 擴充「領國經營」的分頁、指令與政策。 */
(function () {
  'use strict';
  var G, R, X, open = false;
  function rnd(n) { return Math.floor(Math.random() * n); }
  function any(L) { return L[rnd(L.length)]; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hash(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 99991; return h; }
  function K() { return V7Kuni.K; }
  function chr(id) { return G.getCharacterById(id); }
  function nm(id) { var c = chr(id); return c ? c.name : '無名之士'; }
  function absM(s) { return s.year * 12 + s.month; }
  function hs(s) { var f = s.flags; if (!f.hs) f.hs = { age: {}, lord: {}, ill: {}, pend: null, sale: null, tre: [], hime: [], ask: [], tm: {} }; return f.hs; }
  function log(t) { G._pushLog(t); }
  function toast(t) { V7Hyojo.toast(t); }
  function face(id) { return V7Axis.face(id); }

  /* ================= 主君的壽命與繼位 ================= */
  var AGE = { sg_001: 27, sg_050: 40, sg_062: 31, sg_082: 46, sg_070: 64, sg_121: 42, sg_096: 28, sg_100: 31, sg_035: 19, sg_088: 24, sg_107: 22, sg_104: 32, sg_118: 63, sg_112: 39, sg_123: 21, sg_124: 28, sg_077: 66, sg_080: 62, sk_006: 46, sk_001: 41, sk_007: 24, sg_019: 30 };
  var HEIR = { sg_001: ['sg_002', 'sg_003', 'sg_004'], sg_050: ['sg_051'], sg_062: ['sg_063'], sg_070: ['sg_071', 'sg_072'], sg_080: ['sg_081'], sg_081: ['sg_082'], sg_082: ['sg_083', 'sg_084'], sg_118: ['sg_119'], sg_089: ['sg_088'], sg_035: ['sg_045', 'sg_046'], sg_096: ['sg_097', 'sg_098', 'sg_099'], sg_107: ['sg_108'], sg_101: ['sg_103', 'sg_102'], sg_104: ['sg_105'], sg_019: ['sg_022', 'sg_023'], sk_006: ['sk_009', 'sk_010'], sk_009: ['sk_010', 'sk_013'], sg_005: ['sg_001'] };
  function lands(s, f) { return K().kuni.filter(function (x) { return V7Kuni.owner(s, x.i) === f; }); }
  function kin(a, b) { return a && b && a.world === b.world && a.name.slice(0, 2) === b.name.slice(0, 2); }
  function score(c) { return (c.統御 || 0) + (c.政治 || 0) + (c.魅力 || 0) * 0.7 + (c.智力 || 0) * 0.5; }
  function heirs(s, f, old) { // 嫡系優先，其次同族，再其次家中最有能力的人
    var o = chr(old), my = V7Hero.cid(), H = V7Era.on(s) && V7Era.heir(old) || HEIR[old] || [], ret = ((s.flags.ret || {}).list || []).map(function (m) { return m.id; });
    return G.data.characters.filter(function (c) { return c.id !== old && ret.indexOf(c.id) < 0 && (V7Kuni.affil(c) === f || H.indexOf(c.id) >= 0) && (V7Kuni.lordFac(c.id) == null) && !(s.flags.dead || {})[c.id]; }).map(function (c) { var i = H.indexOf(c.id); return [i >= 0 ? 1000 - i * 50 : kin(c, o) ? 500 + score(c) / 10 : score(c) / 4, c.id]; }).sort(function (a, b) { return b[0] - a[0]; }).map(function (x) { return x[1]; }).filter(function (id) { return id !== my || V7Kuni.myFac(s) === f; });
  }
  function setLord(s, f, id) {
    var h = hs(s), c = s.career; h.lord[f] = id; h.age[f] = V7Era.on(s) && V7Era.age(s, id) != null ? V7Era.age(s, id) : AGE[id] && AGE[id] < 45 ? AGE[id] : 20 + hash(id) % 16; if (s.flags.dead) delete s.flags.dead[id];
    if (c && c.rankLevel >= 1 && (c.fac || 0) === f) { c.lordId = id; c.lordName = nm(id); if (s.affinity[id] == null) s.affinity[id] = 0; s.affinity[id] = Math.max(20, s.affinity[id]); }
  }
  function die(s, f, why) {
    var h = hs(s), old = V7Kuni.lordOf(f); V7Era.child(s, old); var H = heirs(s, f, old), me = V7Kuni.myFac(s), n = K().fac[f].n; delete h.ill[f]; if (!H.length) { h.age[f] = 50; return false; }
    var mine = me === f && V7Hero.cid() && H[0] === V7Hero.cid(), c = H.filter(function (id) { return id !== V7Hero.cid(); }); (s.flags.dead = s.flags.dead || {})[old] = 1;
    if (!mine && !c.length) { mine = me === f; if (!mine) return false; }
    log('【訃報】' + n + '家主' + nm(old) + (why ? '於' + why + '身故' : '病逝') + '，享年' + (V7Era.on(s) && V7Era.about(old) ? '約 ' : ' ') + Math.floor(h.age[f]) + '。'); if (c.length) setLord(s, f, c[0]); V7Kuni.syncDead(s);
    if (me === f) { h.pend = { f: f, old: old, c: c.slice(0, 2), self: mine ? 1 : 0, why: why || '' }; return true; }
    log('【家督】' + nm(c[0]) + '繼任' + n + '當主。'); toast(n + '家主' + nm(old) + (why ? '身故，' : '病逝，') + nm(c[0]) + '繼位');
    var D = s.flags.dipl; if (D && me != null) { if ((D.ally || {})[f] && Math.random() < 0.4) { delete D.ally[f]; if (s.flags.nb && s.flags.nb.at) delete s.flags.nb.at[f]; log('【外交】' + n + '新主不認舊約，同盟作廢。'); } D.rel[f] = Math.round((D.rel[f] || 0) * 0.6); }
    if (s.flags.nb) lands(s, f).forEach(function (q) { var W = s.flags.nb.weak, w = W[q.i] || {}; w.mor = Math.max(w.mor || 0, 15); w.t = absM(s) * 30 + 120; W[q.i] = w; });
    if (c[1] && lands(s, f).length >= 3 && Math.random() < 0.3) { // 家督之爭：一國趁亂倒向鄰家
      var T = []; lands(s, f).forEach(function (q) { if (q.i === V7Kuni.capital(s, f)) return; V7Kuni.neighbors(q.i).forEach(function (j) { var o = V7Kuni.owner(s, j); if (o != null && o >= 0 && o !== f) T.push([q.i, o]); }); }); if (T.length) { var t = any(T); (s.flags.facOv = s.flags.facOv || {})[t[0]] = t[1]; log('【家督】' + nm(c[1]) + '不服，' + K().by[t[0]].n + '趁亂倒向' + K().fac[t[1]].n + '。'); }
    }
    return true;
  }
  function inherit(s, f, how) { // 主角成為當主，全家領地歸於名下
    var C = s.flags.conq = s.flags.conq || {}, n = 0; lands(s, f).forEach(function (q) { C[q.i] = 1; if (s.flags.facOv) delete s.flags.facOv[q.i]; V7Naisei.dom(s, q.i); n++; });
    var mates = V7Kuni.garrison(s, +Object.keys(C)[0], 14, f).filter(function (c) { return V7Kuni.affil(c) === f && c.id !== V7Hero.cid(); }), r = s.flags.ret = s.flags.ret || { list: [], pool: [], poolM: '' }, room = Math.min(8, n * 2 + 2);
    mates.forEach(function (c) { if (r.list.length < room && !r.list.some(function (m) { return m.id === c.id; }) && (how !== 'usurp' || (s.affinity[c.id] || 0) >= 20 || Math.random() < 0.4)) r.list.push({ id: c.id, loy: how === 'usurp' ? 45 : 65, kuni: null }); });
    s.career = null; s.flags.meirei = null; s.flags.peers = null; s.stats.名望 = Math.min(100, s.stats.名望 + (how === 'usurp' ? 3 : 12)); if (how === 'usurp') { var D = s.flags.dipl = s.flags.dipl || { rel: {}, base: {}, ally: {}, log: [], infamy: 0 }; D.infamy = (D.infamy || 0) + 12; }
    G.addFeat(how === 'rise' ? { id: 'rise', name: '自立門戶', path: '武士', summary: V7Hero.name() + '舉起自己的旗，成為一方大名。' } : { id: 'katoku', name: how === 'usurp' ? '下剋上' : '繼承家督', path: '武士', summary: V7Hero.name() + (how === 'usurp' ? '在主君身故後奪下家督，成為一國之主。' : '在眾臣擁戴下繼承家督。') }); log('【家督】' + V7Hero.name() + '成為' + K().fac[f].n + '當主，領有 ' + n + ' 國！'); toast('你成為' + K().fac[f].n + '當主！');
  }
  function uP(s) { var r = (s.career || {}).rankLevel || 0; return cl(0.1 + ((s.abil || {}).魅力 || 40) / 300 + s.stats.名望 / 300 + (r - 6) * 0.1 + ((s.flags.ret || {}).list || []).length * 0.02, 0.05, 0.85); }
  function pend() { // 主家喪主：依身分決定你能做什麼
    var s = G.state, h = s && s.flags && s.flags.hs, p = h && h.pend; if (!p || open || !window.V7SanCamp || document.getElementById('sc-ov') || document.getElementById('ax-ov') || document.getElementById('dlg-ov') || s.pendingEventId || s.ending || V7Duel.busy || V7Kuni.myFac(s) !== p.f) { if (p && V7Kuni.myFac(s) !== p.f) h.pend = null; return; }
    open = true; var lv = s.career.rankLevel, B = [], A = [], u = face(p.old), n = K().fac[p.f].n, t = '<h3>' + esc(n) + '・家督相續</h3><p style="text-align:center">' + (u ? '<span style="filter:grayscale(1);display:inline-block">' + V7Pic.face(u, 120) + '</span>' : '') + '</p><p>主君 <b>' + esc(nm(p.old)) + '</b> ' + (p.why ? '於' + p.why + '身故' : '病逝') + '，家中掛起白幡。</p>';
    if (p.self) { t += '<p>遺命指定由<b>你</b>繼承家督。眾臣伏地，等你一句話。</p>'; B = ['接下家督，成為當主']; A = ['self']; if (p.c.length) { B.push('讓給' + nm(p.c[0]) + '，繼續當家臣'); A.push('no'); } }
    else {
      t += '<p>' + esc(nm(p.c[0])) + '以嫡系身分繼位。' + (p.c[1] ? '但也有人屬意 <b>' + esc(nm(p.c[1])) + '</b>。' : '') + '</p>';
      if (lv >= 4 && p.c[1]) { t += '<p>你身居要職，你的表態會左右結果。</p>'; B.push('擁立' + nm(p.c[0]) + '（嫡系）', '擁立' + nm(p.c[1])); A.push('a', 'b'); } B.push(lv >= 4 && p.c[1] ? '不表態' : '向新主君宣誓效忠'); A.push('no'); if (lv >= 6) { B.push('取而代之（成功率約 ' + Math.round(uP(s) * 100) + '%，失敗會被逐出）'); A.push('usurp'); }
    }
    V7SanCamp.card(t, B).then(function (i) { open = false; G.runSystem(function (st) { return choose(st, A[i]); }, 0); R(); });
  }
  function choose(s, a) {
    var h = hs(s), p = h.pend, m = ''; if (!p) return { ok: false, message: '' }; h.pend = null; var f = p.f, x = p.c[0], y = p.c[1];
    if (a === 'self') { inherit(s, f, 'heir'); return { ok: true, message: '你繼承了家督。' }; }
    if (a === 'usurp') { if (Math.random() < uP(s)) { inherit(s, f, 'usurp'); return { ok: true, message: '你控制了本城，眾臣俯首。從今天起，你就是當主。' }; } Object.keys(s.flags.conq || {}).forEach(function (i) { delete s.flags.conq[i]; (s.flags.facOv = s.flags.facOv || {})[i] = f; }); s.affinity[x] = 0; s.career = null; s.flags.meirei = null; s.flags.peers = null; s.stats.名望 = Math.max(0, s.stats.名望 - 15); m = '事情敗露，你被逐出' + K().fac[f].n + '，領地全數沒收。'; }
    else if (a === 'a' || a === 'b') {
      var w = a === 'a' ? x : y, l = a === 'a' ? y : x, pw = cl(0.5 + (score(chr(w)) - score(chr(l))) / 400 + (a === 'a' ? 0.15 : -0.1) + ((s.abil || {}).魅力 || 40) / 500 + (s.career.rankLevel - 4) * 0.06, 0.1, 0.92), ok = Math.random() < pw, win = ok ? w : l; if (win !== V7Kuni.lordOf(f)) setLord(s, f, win);
      s.affinity[win] = cl((s.affinity[win] || 0) + (ok ? 25 : -20), 5, 100); s.affinity[l === win ? w : l] = cl((s.affinity[l === win ? w : l] || 0) + (ok ? -25 : 20), 0, 100); if (ok) V7Hyojo.addMerit(s, 200, '擁立有功'); m = nm(win) + '繼承家督。' + (ok ? '你擁立有功，功勳 +200、新主好感 +25。' : '你押錯了人，新主君對你心存芥蒂。');
    } else m = '你向' + nm(V7Kuni.lordOf(f)) + '獻上誓書，繼續為' + K().fac[f].n + '效力。';
    log('【家督】' + m); toast(m); return { ok: true, message: m };
  }
  function usurp(ok) { // v8.03 政變（v7_ie.js 算好成敗）
    var s = G.state, f = s.career.fac || 0, l = V7Kuni.lordOf(f); if (ok) { inherit(s, f, 'usurp'); s.flags.ret.list = s.flags.ret.list.filter(function (m) { return m.id !== l; }); return; } /* 舊主出家，不會留下來當家臣 */ Object.keys(s.flags.conq || {}).forEach(function (i) { delete s.flags.conq[i]; (s.flags.facOv = s.flags.facOv || {})[i] = f; }); delete s.flags.seat; s.affinity[l] = 0; s.career = null; s.flags.meirei = null; s.flags.peers = null; s.stats.名望 = Math.max(0, s.stats.名望 - 15); log('【家督】' + V7Hero.name() + '圖謀' + K().fac[f].n + '家督失敗，被逐出家門。');
  }
  function lordMonth(s) {
    var h = hs(s), hero = V7Hero.cid(); K().fac.forEach(function (x, f) {
      var id = V7Kuni.lordOf(f); if (x.hide || !id || id === hero || !lands(s, f).length || (h.pend && h.pend.f === f)) return; if (h.age[f] == null) h.age[f] = AGE[id] || 24 + hash(id) % 28; h.age[f] += 1 / 12; var a = h.age[f], era = V7Era.on(s) && V7Era.age(s, id) != null; if (era) a = h.age[f] = V7Era.age(s, id);
      if (h.ill[f] != null) { h.ill[f]--; if (h.ill[f] <= 0) die(s, f); return; }
      if (era ? V7Era.due(s, id) : Math.random() < (a < 45 ? 0.0003 : (a - 44) * 0.0011)) { if (era) V7Era.child(s, id); if (!heirs(s, f, id).length) { h.age[f] = Math.min(a, 50); return; } if (V7Kuni.myFac(s) === f) { h.ill[f] = 2 + rnd(5); log('【主君】' + nm(id) + '臥病在床，家中人心浮動。可到「仕官・晉升」探病獻藥。'); toast('主君' + nm(id) + '病倒了'); } else die(s, f); }
    });
  }
  function heal() { // 探病獻藥
    var r = G.runSystem(function (s) { var f = V7Kuni.myFac(s), h = hs(s), id = V7Kuni.lordOf(f); if (h.ill[f] == null) return { ok: false, message: '主君身體無恙。' }; if (V7Axis.home(s) !== s.flags.kuni) return { ok: false, message: '要回本城才能探病。' }; if (s.gold < 60) return { ok: false, message: '好藥材要 60 貫。' }; if (h.vis === absM(s)) return { ok: false, message: '這個月已經探過病了。' }; h.vis = absM(s); s.gold -= 60; s.affinity[id] = cl((s.affinity[id] || 0) + 8, 0, 100); if (Math.random() < 0.15 + ((s.skills || {}).醫術 || (s.skills || {}).醫療 || (s.skills || {}).醫 || 0) / 130) { delete h.ill[f]; return { ok: true, message: nm(id) + '服藥後漸漸能下床了。好感 +8。' }; } h.ill[f]++; return { ok: true, message: '病勢稍緩，但未見根治。好感 +8。' }; }, 0); toast(r.message); if (r.ok) { log('【主君】' + r.message); G.advanceDays(3); } R();
  }

  /* ================= 主義與相性 ================= */
  var ISM = ['保守', '中道', '創新'], ISMC = ['#6a4a1a', '#666', '#0f5a9a'], FIX = { sg_001: 2, sg_019: 2, sg_114: 0, sg_008: 0, sg_035: 1, sg_070: 1, sg_062: 0, sg_100: 2, sg_118: 2, sg_120: 2, sg_088: 2, sg_124: 0, sg_121: 0, sk_006: 2, sk_029: 0, sk_001: 0, sk_004: 1 };
  function ism(id) { return FIX[id] != null ? FIX[id] : hash('ism' + id) % 3; }
  var LEAN = { seido: 1, raku: 1, gun: 1, nan: 1, kenchi: 1, seki: 1, tenma: 1, katana: 1, horo: -1, tera: -1, wall: -1, hatto: -1, hito: -1, gunyaku: -1, bujutsu: -1 };
  function lean(s) { var P = (s.flags.nb || {}).pol || {}, t = 0; Object.keys(P).forEach(function (p) { if (P[p]) t += (LEAN[p] || 0) * P[p]; }); return t; }
  function myIsm(s) { var l = lean(s); return l >= 3 ? 2 : l <= -3 ? 0 : 1; }
  function aff(s, id) { var a = hash('ai' + (V7Hero.cid() || V7Hero.name())) * 7919 % 150, b = hash('ai' + id) * 7919 % 150, d = Math.abs(a - b); d = Math.min(d, 150 - d); var me = chr(V7Hero.cid()); return kin(me, chr(id)) ? 0 : d; } // 0 最合，75 最不合
  function affN(d) { return d <= 20 ? '投緣' : d <= 50 ? '尚可' : '話不投機'; }

  /* ================= 家寶、公主、役職、直談 ================= */
  var TEA = { cha1: ['唐物茄子茶入', 260, 14], cha2: ['井戶茶碗', 380, 18], cha3: ['芙蓉掛軸', 450, 20], cha4: ['南蠻自鳴鐘', 620, 25], cha5: ['青瓷花入', 540, 22], cha6: ['葉茶壺「松風」', 760, 29], cha7: ['肩衝茶入「初霜」', 980, 35], cha8: ['曜變天目', 1500, 48], cha9: ['蘭香木', 700, 27], cha10: ['唐馬圖屏風', 860, 32] };
  var RV = { N: 6, R: 14, SR: 24, SSR: 34, UR: 45 }, EQ = null;
  function tre(id) { var mb = window.V7Meibutsu && V7Meibutsu.tre(id); if (mb) return mb; if (TEA[id]) return { n: TEA[id][0], g: TEA[id][1], v: TEA[id][2] }; var e = (EQ || []).filter(function (x) { return x.id === id; })[0]; return e ? { n: e.name, g: e.價格 || 200, v: RV[e.rarity] || 10 } : null; }
  function bag(s) { var L = hs(s).tre.slice(); (s.inventory || []).forEach(function (x) { var id = typeof x === 'string' ? x : x && x.id; if (id && tre(id)) L.push(id); }); return L; }
  function drop(s, id) { var h = hs(s), i = h.tre.indexOf(id); if (i >= 0) { h.tre.splice(i, 1); return; } i = (s.inventory || []).findIndex(function (x) { return (typeof x === 'string' ? x : x && x.id) === id; }); if (i >= 0) s.inventory.splice(i, 1); }
  var HN = ['阿初', '千代', '小夜', '菊', '綾', '雪', '阿春', '琴', '楓', '志乃'];
  var OFF = {
    karo: ['筆頭家老', '統御', '家臣忠誠每月 +1'], gun: ['軍師', '智力', '所有家臣勳功每月 +6'], kan: ['勘定奉行', '政治', '每月多收 40～100 貫'], fu: ['普請奉行', '政治', '每月勞力 +1'], yari: ['槍奉行', '武力', '各城每月兵力 +20～50'], tep: ['鐵砲奉行', '智力', '每月鐵砲 +3～8'], uma: ['馬廻頭', '武力', '每月軍馬 +3～8'], tera: ['寺社奉行', '魅力', '各城治安每月 +1、惡名 −1'], sou: ['奏者番', '外交', '對各家關係每月 +1']
  };
  function offMax(s) { return Math.min(9, 1 + Math.floor(V7Nobu.pres(s) / 18)); }
  var ASK = {
    war: ['請戰', '「在下閒得骨頭發癢，請讓我去前線！」', [['讚許他的志氣', function (s, m) { X.merit(s, m.id, 30); m.loy = cl(m.loy + 4, 0, 100); return '他鬥志高昂，勳功 +30、忠誠 +4。'; }], ['勸他沉住氣', function (s, m) { var ok = ism(m.id) !== 2; m.loy = cl(m.loy + (ok ? 6 : -5), 0, 100); return ok ? '他覺得你考慮周到，忠誠 +6。' : '他悻悻然退下，忠誠 −5。'; }]]],
    quit: ['請辭', '「在下年歲漸長，想回鄉種田。」', [['懇切挽留', function (s, m) { var ok = Math.random() < 0.35 + ((s.abil || {}).魅力 || 40) / 170; m.loy = cl(m.loy + (ok ? 15 : -10), 0, 100); return ok ? '他眼眶泛紅，決定留下。忠誠 +15。' : '他勉強留下，心卻不在這裡。忠誠 −10。'; }], ['加封 80 貫挽留', function (s, m) { if (s.gold < 80) { m.loy = cl(m.loy - 10, 0, 100); return '金庫拿不出錢，場面尷尬。忠誠 −10。'; } s.gold -= 80; m.loy = cl(m.loy + 18, 0, 100); return '他收下厚賞，忠誠 +18。'; }]]],
    feud: ['同僚不和', '「那個人處處跟我作對，請主公評評理。」', [['替他撐腰', function (s, m) { m.loy = cl(m.loy + 10, 0, 100); var o = any(X.rets(s).filter(function (x) { return x !== m; })); if (o) o.loy = cl(o.loy - 8, 0, 100); return '忠誠 +10' + (o ? '；' + nm(o.id) + '覺得不公，忠誠 −8。' : '。'); }], ['設宴讓兩人和解（50 貫）', function (s, m) { if (s.gold < 50) return '沒有錢擺宴，這事不了了之。'; s.gold -= 50; X.rets(s).forEach(function (x) { x.loy = cl(x.loy + 3, 0, 100); }); return '酒過三巡，前嫌盡釋。家臣忠誠都 +3。'; }]]],
    friend: ['引薦友人', '「我有一位舊識，正四處尋找明主。」', [['請他帶來見見', function (s, m) { var L = G.data.characters.filter(function (x) { return !V7Kuni.taken(s, x.id) && V7Kuni.affil(x) == null && x.world === chr(m.id).world; }); if (!L.length || X.rets(s).length >= V7Retainers.cap(s)) return '可惜緣分未到，那人已另有去處。'; var c = any(L); X.rets(s).push({ id: c.id, loy: 65, kuni: null }); m.loy = cl(m.loy + 5, 0, 100); return c.name + '前來投效！'; }], ['婉拒', function (s, m) { return '他點點頭，沒有多說。'; }]]],
    ism: ['論政', null, [['虛心採納', function (s, m) { m.loy = cl(m.loy + 8, 0, 100); X.nb(s).lab = Math.min(X.nb(s).lab + 1, 99); return '他獻上一套條陳。忠誠 +8、勞力 +1。'; }], ['說明你的難處', function (s, m) { var ok = aff(s, m.id) <= 50; m.loy = cl(m.loy + (ok ? 5 : -4), 0, 100); return ok ? '他聽完深表理解，忠誠 +5。' : '他搖頭嘆氣，忠誠 −4。'; }]]]
  };
  var TK = { dream: ['談抱負', '看魅力與相性'], train: ['指點軍略', '勳功 +20～40'], idea: ['問計', '讓他立刻獻一策'], heart: ['問心事', '得知他想要什麼'] };
  function want(id) { return hash('w' + id) % 4; } var WANT = ['想要一塊自己的封地', '嗜好名物茶器與寶刀', '希望與你結為一門', '盼望受命要職'];
  function bonus(id, w) { return want(id) === w ? 10 : 0; }
  function msgOk(t) { return { ok: true, message: t }; } function no(t) { return { ok: false, message: t }; }
  var CMD = {
    talk: function (s, a) {
      var m = X.man(s, a[1]), h = hs(s), c = chr(a[1]), d = aff(s, a[1]), ch = (s.abil || {}).魅力 || 40, g; if (!m) return no(''); if (h.tm[m.id] === absM(s)) return no('這個月已經跟' + c.name + '談過了。'); if (X.nb(s).lab < 1) return no('勞力不足。'); X.nb(s).lab--; h.tm[m.id] = absM(s);
      if (a[0] === 'dream') { g = Math.round(3 + ch / 14 - d / 12 + rnd(4)) + (ism(m.id) === myIsm(s) ? 3 : 0); m.loy = cl(m.loy + g, 0, 100); return msgOk('你與' + c.name + '談到夜深。' + (g >= 8 ? '「主公的志向，在下願誓死相隨！」' : g > 2 ? '「主公的想法，在下記住了。」' : '「……是。」兩人話不投機。') + '忠誠 ' + (g < 0 ? '' : '+') + g + '。'); }
      if (a[0] === 'train') { g = 20 + rnd(21); X.merit(s, m.id, g); m.loy = cl(m.loy + 1, 0, 100); return msgOk('你與' + c.name + '推演攻守，他獲益良多。勳功 +' + g + '。'); }
      if (a[0] === 'idea') { var p = X.makeProp(s, m); if (!p) return no('他一時沒有對策。'); X.nb(s).prop.push(p); return msgOk('「有一計，請主公過目。」新的提案已送到「具申」。'); }
      m.kn = 1; m.loy = cl(m.loy + 2, 0, 100); return msgOk(c.name + '猶豫片刻才開口：他' + WANT[want(m.id)] + '。投其所好時，忠誠會多加 10。');
    },
    ask: function (s, a) { var h = hs(s), i = +a[0], x = h.ask[i], m = x && X.man(s, x.id); if (!x) return no(''); h.ask.splice(i, 1); if (!m) return no('他已不在家中。'); return msgOk(nm(m.id) + '：' + ASK[x.t][2][+a[1]][1](s, m)); },
    tre: function (s, a, v) { var m = X.man(s, a[0]), t = tre(v); if (!m || !t || bag(s).indexOf(v) < 0) return no(''); drop(s, v); (m.tre = m.tre || []).push(v); var g = t.v + bonus(m.id, 1); m.loy = cl(m.loy + g, 0, 100); return msgOk(nm(m.id) + '雙手捧過「' + t.n + '」，忠誠 +' + g + '。'); },
    untre: function (s, a) { var m = X.man(s, a[0]), id = a[1], t = tre(id); m.tre.splice(m.tre.indexOf(id), 1); hs(s).tre.push(id); m.loy = cl(m.loy - t.v - 10, 0, 100); return msgOk('你收回「' + t.n + '」，' + nm(m.id) + '忠誠 −' + (t.v + 10) + '。'); },
    buy: function (s) { var h = hs(s), t = tre(h.sale); if (!t) return no(''); if (s.gold < t.g) return no('要 ' + t.g + ' 貫。'); s.gold -= t.g; h.tre.push(h.sale); h.sale = null; return msgOk('買下「' + t.n + '」（−' + t.g + ' 貫），收入寶庫。'); },
    wed: function (s, a, v) { var h = hs(s), i = +a[0], g = h.hime[i], m = X.man(s, v); if (!g || !m) return no(''); if (m.wed) return no(nm(v) + '已是一門。'); if (s.gold < 150) return no('婚禮要 150 貫。'); s.gold -= 150; h.hime.splice(i, 1); m.wed = g.n; var b = 25 + bonus(v, 2); m.loy = cl(m.loy + b, 0, 100); return msgOk(g.n + '姬嫁入' + nm(v) + '家。他成為一門眾，忠誠 +' + b + '，今後不會低於 60。'); },
    off: function (s, a, v) { var o = X.rets(s).filter(function (m) { return m.off === a[0]; })[0]; if (o && o.id === v) return no(''); if (!v) { if (o) { o.off = null; o.loy = cl(o.loy - 8, 0, 100); return msgOk(nm(o.id) + '卸下' + OFF[a[0]][0] + '，忠誠 −8。'); } return no(''); } var m = X.man(s, v); if (X.rk(m) < 1) return no('役職要足輕大將以上。'); if (!o && X.rets(s).filter(function (x) { return x.off; }).length >= offMax(s) && !m.off) return no('威信只夠設 ' + offMax(s) + ' 個役職。'); if (o) { o.off = null; o.loy = cl(o.loy - 8, 0, 100); } m.off = a[0]; var b = 6 + bonus(v, 3); m.loy = cl(m.loy + b, 0, 100); return msgOk(nm(v) + '就任' + OFF[a[0]][0] + '，忠誠 +' + b + '。'); }
  };
  function view(s) {
    var h = hs(s), L = X.rets(s), my = myIsm(s), B = bag(s), T = h.sale && tre(h.sale), H = '<p>你目前的施政傾向：<b style="color:' + ISMC[my] + '">' + ISM[my] + '</b>（由推行的政策決定）。主義相同的家臣每月忠誠 +1，相反的 −1。直談一次用勞力 1，每人每月一次。</p>';
    h.ask.forEach(function (x, i) { if (!X.man(s, x.id)) return; var A = ASK[x.t]; H += '<div class="nb-p" style="border:2px solid #c98a1a">' + X.face(x.id) + '<div><b>' + esc(nm(x.id)) + ' 求見：' + A[0] + '</b><br>' + (A[1] || '「主公施政' + (my === 2 ? '太急，祖宗之法不可輕廢' : '太慢，該有新氣象') + '。」') + '<br>' + A[2].map(function (o, j) { return X.btn('hask|' + i + '|' + j, o[0]); }).join(' ') + '</div></div>'; });
    H += L.map(function (m) { var d = aff(s, m.id), i = ism(m.id), tk = h.tm[m.id] === absM(s); return '<div class="nb-p">' + X.face(m.id) + '<div style="flex:1;min-width:0"><b>' + esc(nm(m.id)) + '</b>　忠誠 <b>' + m.loy + '</b>　<span style="color:' + ISMC[i] + '">' + ISM[i] + '</span>・' + affN(d) + (m.wed ? '　<span style="color:#a0306a">一門</span>' : '') + (m.off ? '　' + OFF[m.off][0] : '') + (m.kn ? '<br><small>' + WANT[want(m.id)] + '</small>' : '') + '<br>' + Object.keys(TK).map(function (t) { return X.btn('htalk|' + t + '|' + m.id, TK[t][0], tk ? '這個月談過了' : ''); }).join('') + (B.length ? X.pick('htre|' + m.id, B.map(function (id) { var t = tre(id); return [id, t.n + '（忠誠 +' + t.v + '）']; }), '', '賜家寶…') : '') + (m.tre || []).map(function (id) { return ' <small>🏺' + esc(tre(id).n) + '</small>' + X.btn('huntre|' + m.id + '|' + id, '收回'); }).join('') + '</div></div>'; }).join('') || '<p>還沒有家臣。</p>';
    H += '<h3>役職（' + L.filter(function (m) { return m.off; }).length + '／' + offMax(s) + '，威信越高越多）</h3><div class="nb-g">' + Object.keys(OFF).map(function (o) { var w = L.filter(function (m) { return m.off === o; })[0]; return '<div class="nb-c' + (w ? ' on' : '') + '"><b>' + OFF[o][0] + '</b>（看' + OFF[o][1] + '）<br><small>' + OFF[o][2] + '</small><br>' + X.pick('hoff|' + o, L.filter(function (m) { return X.rk(m) >= 1 && (!m.off || m.off === o); }).map(function (m) { return [m.id, nm(m.id) + '（' + (chr(m.id)[OFF[o][1]] || 0) + '）']; }), w && w.id, '（空缺）') + '</div>'; }).join('') + '</div>';
    H += '<h3>寶庫與姻緣</h3><div class="nb-g"><div class="nb-c"><b>寶庫</b><br>' + (B.length ? B.map(function (id) { return esc(tre(id).n); }).join('、') : '空無一物。攻城、購買或商人兜售可得寶物。') + '</div><div class="nb-c"><b>商人兜售</b><br>' + (T ? '「' + esc(T.n) + '，只要 ' + T.g + ' 貫。」<br>' + X.btn('hbuy|0', '買下', s.gold < T.g ? '錢不夠' : '') : '這個月沒有商人上門。') + '</div><div class="nb-c"><b>待嫁的公主</b><br>' + (h.hime.map(function (g, i) { return esc(g.n) + '姬　' + X.pick('hwed|' + i, L.filter(function (m) { return !m.wed; }).map(function (m) { return [m.id, nm(m.id)]; }), '', '許配給…（150 貫）'); }).join('<br>') || '目前沒有。名望高時，每隔一兩年會有族中女子成年。') + '</div></div>'; return H;
  }

  /* ================= 政策（共 14 項，每月結算） ================= */
  var POL = {
    kenchi: ['檢地', 5, [20, 45, 80, 130, 200], 25, '每級每國多收 8 貫'], hatto: ['分國法', 3, [15, 40, 90], 20, '每級各城治安每月 +1、家臣少生事端'], katana: ['刀狩', 3, [20, 50, 100], 35, '每級各城治安每月 +2，城兵上限不變'], seki: ['關所廢止', 3, [30, 70, 130], 30, '每級每座城下商人町多收 12 貫'],
    tenma: ['傳馬制', 3, [20, 50, 100], 25, '每級勞力每月 +1'], meyasu: ['目安箱', 3, [15, 40, 80], 20, '每級各城治安 +1，偶爾名望 +1'], gaku: ['獎勵學問', 3, [20, 50, 90], 25, '每級所有家臣勳功每月 +5'], renga: ['連歌茶會', 3, [25, 60, 110], 25, '每級與各家關係每月 +1'],
    nagaya: ['足輕長屋', 5, [20, 45, 80, 130, 190], 20, '每級各城兵力每月 +25'], tsutsumi: ['治水堤防', 5, [20, 45, 80, 130, 190], 20, '每級每國兵糧 +12'], hito: ['人質制度', 3, [10, 30, 60], 25, '忠誠低於 50 的家臣每級每月 +2'], gunyaku: ['軍役帳', 3, [20, 50, 100], 30, '每級每月軍馬 +3、鐵砲 +2'],
    bujutsu: ['御前武藝', 3, [20, 50, 90], 20, '每級各城兵力 +15、武將勳功 +4'], kancho: ['間諜網', 3, [30, 70, 130], 35, '每級每月一成半機會讓一座鄰國敵城軍心動搖']
  };
  function month(s) {
    lordMonth(s); if (!X || !X.conq(s).length) return; var h = hs(s), L = X.rets(s), C = X.conq(s), N = X.nb(s), my = myIsm(s), A = V7Campaign.arms(s), p = function (k) { return N.pol[k] || 0; }, each = function (n, k) { C.forEach(function (i) { var d = X.dom(s, i); if (k === 't') d.t = Math.max(d.t, Math.min(V7Nobu.cap(s, i), d.t + n)); else d[k] = cl(d[k] + n, 0, 100); }); };
    s.gold += p('kenchi') * 8 * C.length + p('seki') * 12 * X.cnt(s, 'shop'); if (p('hatto') + p('katana') + p('meyasu')) each(p('hatto') + p('katana') * 2 + p('meyasu'), 'o'); if (p('meyasu') && Math.random() < p('meyasu') * 0.12) s.stats.名望 = Math.min(100, s.stats.名望 + 1); N.lab = Math.min(X.labMax(s), N.lab + p('tenma')); if (p('nagaya') + p('bujutsu')) each(p('nagaya') * 25 + p('bujutsu') * 15, 't'); s.flags.food = Math.min(X.foodMax(s), (s.flags.food == null ? 100 : s.flags.food) + p('tsutsumi') * 12 * C.length); A.horse += p('gunyaku') * 3; A.gun += p('gunyaku') * 2;
    var D = X.dip(s); if (p('renga')) Object.keys(D.rel).forEach(function (f) { D.rel[f] = cl(D.rel[f] + p('renga'), -100, 100); }); if (p('kancho') && Math.random() < p('kancho') * 0.15) { var E = X.foesNear(s); if (E.length) { var k = any(E); X.weaken(s, k, { mor: 12 }); log('【間諜】' + K().by[k].castle + '流言四起，守軍軍心動搖。'); } }
    L.forEach(function (m) { var i = ism(m.id), d = aff(s, m.id); if (p('gaku')) X.merit(s, m.id, p('gaku') * 5); if (p('bujutsu') && chr(m.id).武力 >= 70) X.merit(s, m.id, p('bujutsu') * 4); if (p('hito') && m.loy < 50) m.loy += p('hito') * 2; if (my !== 1 && i !== 1) m.loy = cl(m.loy + (i === my ? 1 : -1), 0, 100); if (d > 50 && Math.random() < 0.4) m.loy = Math.max(0, m.loy - 1); else if (d <= 20) m.loy = Math.min(100, m.loy + 1); if (m.wed) m.loy = Math.max(60, m.loy); });
    L.forEach(function (m) { if (!m.off) return; var v = chr(m.id)[OFF[m.off][1]] || 40; X.merit(s, m.id, 6); if (m.off === 'karo') L.forEach(function (x) { if (v >= 60 || Math.random() < 0.5) x.loy = Math.min(100, x.loy + 1); }); else if (m.off === 'gun') L.forEach(function (x) { X.merit(s, x.id, 6); }); else if (m.off === 'kan') s.gold += 40 + Math.round(v * 0.6); else if (m.off === 'fu') N.lab = Math.min(X.labMax(s), N.lab + 1); else if (m.off === 'yari') each(20 + Math.round(v * 0.3), 't'); else if (m.off === 'tep') A.gun += 3 + Math.round(v / 20); else if (m.off === 'uma') A.horse += 3 + Math.round(v / 20); else if (m.off === 'tera') { each(1, 'o'); D.infamy = Math.max(0, (D.infamy || 0) - 1); } else if (m.off === 'sou') Object.keys(D.rel).forEach(function (f) { D.rel[f] = cl(D.rel[f] + 1, -100, 100); }); });
    h.ask = h.ask.filter(function (x) { return X.man(s, x.id) && absM(s) - x.m < 3; }); if (L.length && h.ask.length < 2 && Math.random() < 0.3 - p('hatto') * 0.03) { var m = any(L), T = ['war', 'friend', 'ism']; if (L.length > 1) T.push('feud'); if (m.loy < 60) T.push('quit', 'quit'); if (ism(m.id) === my) T = T.filter(function (t) { return t !== 'ism'; }); if (!h.ask.some(function (x) { return x.id === m.id; })) { h.ask.push({ id: m.id, t: any(T), m: absM(s) }); log('【求見】' + nm(m.id) + '求見，到「領國經營・主從」聽他說。'); } }
    if (Math.random() < 0.3) { var own = h.tre.concat.apply(h.tre, L.map(function (x) { return x.tre || []; })), S = Object.keys(TEA).filter(function (t) { return own.indexOf(t) < 0; }); h.sale = S.length ? any(S) : null; } else if (Math.random() < 0.5) h.sale = null;
    if (h.hime.length < 2 && s.stats.名望 >= 30 && Math.random() < 0.06) { var g = any(HN); h.hime.push({ n: g, y: s.year }); log('【一門】族中的' + g + '姬成年了。可在「領國經營・主從」許配給家臣。'); }
  }

  function init(game, render) {
    G = game; R = render; fetch('./data/items.json').then(function (r) { return r.json(); }).then(function (j) { EQ = j.items || []; }).catch(function () { EQ = []; });
    X = V7Nobu._x; X.TAB.splice(6, 0, ['house', '主從']); X.V.house = view; Object.keys(CMD).forEach(function (k) { X.ACT['h' + k] = CMD[k]; }); Object.keys(POL).forEach(function (k) { X.POL[k] = POL[k]; });
    ['dl', 'lord'].forEach(function (k) { var f0 = X.ACT[k]; X.ACT[k] = function (s, a, v) { var m = v && X.man(s, v), had = m && (m.kuni != null || m.dk), r = f0(s, a, v); if (r && r.ok && m && !had && want(v) === 0 && !m.fief && (m.kuni != null || X.rk(m) >= 1)) { m.fief = 1; m.loy = cl(m.loy + 10, 0, 100); r.message += '他夢寐以求的封地終於到手，忠誠再 +10。'; } return r; }; });
    var P = Object.getPrototypeOf(game), am = P._advanceMonth; P._advanceMonth = function (n) { var r = am.apply(this, arguments); try { if (K()) for (var i = 0; i < (n || 1); i++) month(this.state); } catch (e) { console.error('v7 house', e); } return r; };
    var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); setTimeout(function () { try { if (K()) pend(); } catch (e) { console.error(e); } }, 60); };
  }
  window.V7House = { hs: hs, tre: function (id) { return tre(id); },
    fallen: function (s, f, why) { var h = hs(s); if (!(h.age[f] > 0)) h.age[f] = V7House.lordAge(s, f); return V7Kuni.lordOf(f) !== V7Hero.cid() && die(s, f, why); }, init: init, inherit: inherit, heal: heal, badge: function (s) { return hs(s).ask.length; }, ism: ism, aff: aff, ill: function (s) { var f = V7Kuni.myFac(s); return f != null && f >= 0 && hs(s).ill[f] != null; }, lordAge: function (s, f) { var h = hs(s), id = V7Kuni.lordOf(f); return V7Era.on(s) && V7Era.age(s, id) != null ? V7Era.age(s, id) : Math.floor(h.age[f] || AGE[id] || 24 + hash(id) % 28); },
    usurp: usurp,
    _dbg: { die: function (f) { return die(G.state, f); }, pend: pend, choose: function (a) { return choose(G.state, a); }, hs: function () { return hs(G.state); }, heirs: function (f) { return heirs(G.state, f, V7Kuni.lordOf(f)); }, month: function () { month(G.state); }, CMD: CMD, ASK: ASK, POL: POL }
  };
})();
