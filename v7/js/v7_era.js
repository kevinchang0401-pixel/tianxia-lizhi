/* v7.71 開局年代與人物的一生：八個開局年、525 位戰國人物的出生、元服、改名、出仕、死亡。資料在 data/v7_era.json（史實為公開常識，由 tools/era_data.py 轉出（重跑後要再補招牌技與 art_map），欄位見下）。
 * life[id] = { b:生年, d:卒年, x:1 橫死（躲過當年的事件就能活到老）, n:[[年,名]], a:[[年,主家('' 為自由身),國]] }；eras[年] = { t,d, h:[[家,家主id,國…]] }，沒有國的家是「待起」，要等事件給它領地。
 * flags.scen = 'y1560' 這種格式才算年代劇本；sengoku（夢幻）與 oni 不受影響。狀態 flags.era = { up:{勢力:1 已起}, early:{id:1 幼主}, ask:{t,f,ks,from} } */
(function () {
  'use strict';
  var D = null, G = null, base = {}, cache = { t: -1e9 }, open = false;
  var HEIR = { sg_005: ['sg_001'], sg_001: ['sg_002', 'sg_003', 'sg_004'], sg_118: ['sg_119'], sg_119: ['sg_198'], sg_163: ['sg_035'], sg_035: ['sg_045', 'sg_046'], sg_194: ['sg_193'], sg_270: ['sg_130'], sg_130: ['sg_131'], sg_245: ['sg_096', 'sg_097'], sg_096: ['sg_097'], sg_112: ['sg_208', 'sg_211'], sg_208: ['sg_211'], sg_241: ['sg_100'], sg_100: ['sg_244'], sg_228: ['sg_230'], sg_206: ['sg_127'], sg_212: ['sg_213', 'sg_126'], sg_213: ['sg_126'], sg_217: ['sg_128'], sg_199: ['sg_200'], sg_200: ['sg_201'], sg_123: [], sg_202: ['sg_123'], sg_050: ['sg_051'], sg_082: ['sg_083'], sg_083: ['sg_084'], sg_121: ['sg_189'], sg_062: ['sg_063'], sg_171: ['sg_172'], sg_182: ['sg_087'], sg_087: ['sg_183'], sg_184: ['sg_185'], sg_186: ['sg_089'], sg_089: ['sg_088'], sg_226: ['sg_227'], sg_070: ['sg_072', 'sg_071'], sg_234: ['sg_235'], sg_237: ['sg_107'], sg_107: ['sg_240', 'sg_108'], sg_104: ['sg_105'], sg_079: ['sg_224', 'sg_225'], sg_019: ['sg_023', 'sg_022'], sg_054: ['sg_056', 'sg_055'], sg_016: [], sg_166: [] };
  function hash(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 99991; return h; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function K() { return V7Kuni.K; }
  function yr0(s) { var m = /^y(\d{4})$/.exec((s && s.flags && s.flags.scen) || ''); return D && m && D.eras[m[1]] ? +m[1] : 0; }
  function on(s) { return !!yr0(s || (G && G.state)); }
  function st(s) { return s.flags.era || (s.flags.era = { up: {}, early: {}, ask: null }); }
  function log(t) { G._pushLog(t); }
  function chr(id) { return G.getCharacterById(id); }
  function hero(s) { return s.hero && s.hero.cid; }
  function last(L, y) { var r = null; L.forEach(function (x) { if (x[0] <= y) r = x; }); return r; }

  var BIO = {};
  function load() {
    fetch('./data/v7_bio.json?v=825').then(function (r) { return r.json(); }).then(function (j) { BIO = j; }).catch(function () { }); // 來歷只是補充，讀不到也能玩
    return fetch('./data/v7_era.json?v=825').then(function (r) { return r.json(); }).then(function (j) { D = j; });
  }
  /* 人物來歷：只講到 y 年為止，之後的事玩家自己會遇到；沒有紀錄回傳 null */
  function bio(id, y) {
    var b = BIO[id]; if (!b) return null; var L = b.r.filter(function (x) { return x[0] <= y; }).map(function (x) { return x[0] + ' 年　' + [x[1], x[2], x[3] && x[3] !== x[1] && x[2].indexOf(x[3]) < 0 ? '居' + x[3] : ''].filter(Boolean).join('，'); });
    return { s: b.s, f: b.f || '', L: L };
  }
  function attach(game) { // 把新增人物併進名冊，並記下每個人的原名
    G = game || G; var L = G && G.data && G.data.characters; if (!D || !L || !L.length || base.sg_001) return; D.people.forEach(function (p) { if (!L.some(function (c) { return c.id === p.id; })) L.push(p); });
    L.forEach(function (c) { if (D.life[c.id]) base[c.id] = { c: c, n: c.name, t: c.tag, k: c.k }; });
  }
  /* 卒年：善終的人照史實；橫死的人若沒死在那個事件裡，會活到六、七十歲 */
  function dy(id) { var l = D.life[id]; return l.x ? Math.max(l.d + 1, l.b + 60 + hash(id) % 15) : l.d; }
  function dm(id) { return 1 + hash('m' + id) % 12; }
  function due(s, id) { return !!D.life[id] && (dy(id) < s.year || dy(id) === s.year && s.month >= dm(id)); }
  function off(s) { // 還沒元服，或開局前就已過世
    var y0 = yr0(s), o = {}; if (!y0) return o; var e = st(s), me = hero(s);
    Object.keys(D.life).forEach(function (id) { var l = D.life[id]; if (id !== me && (!l.a.length || l.d < y0 || s.year < l.a[0][0] && !e.early[id])) o[id] = 1; }); return o;
  }
  function nameOf(id, y) { var l = D.life[id], n = last(l.n, y); return n ? n[1] : l.n.length ? l.n[0][1] : base[id].n; }
  function facName(al, y) { var a = (D.alias || {})[al]; return a ? last(a, y)[1] : al; }
  function fid(al) { var r = -1; K().fac.forEach(function (f, i) { if (f.al === al) r = i; }); return r; }

  /* ---------- 版圖 ---------- */
  function build(s, K) {
    var y0 = yr0(s); D.eras[y0].h.forEach(function (h, i) {
      var idx = i === 0 ? 0 : 8 + i, b = base[h[1]], ks = h.slice(2);
      K.fac[idx] = { n: facName(h[0], y0), al: h[0], c: D.color[h[0]], lordId: h[1], lord: nameOf(h[1], y0), per: b ? String(b.t).split('/').slice(1).join('・') : '', dip: '中立', motto: '', wait: ks.length ? 0 : 1 }; ks.forEach(function (k) { K.by[k].f = idx; });
    });
  }
  function landed(s) { var t = performance.now(); if (cache.s !== s || t - cache.t > 80) { cache = { s: s, t: t, m: {} }; K().kuni.forEach(function (q) { cache.m[V7Kuni.owner(s, q.i)] = 1; }); } return cache.m; }
  function alive(s, f) { return f >= 0 && !K().fac[f].hide && (!!landed(s)[f] || !!hero(s) && V7Kuni.lordOf(f) === hero(s)); }
  /* 這個人現在跟誰：從最近的一段出仕往回找，找到還在的主家；都不在了就跟住處的領主 */
  function serve(s, id) {
    var a = D.life[id].a, y = s.year, i, f, L = a.filter(function (x) { return x[0] <= y; }); if (!L.length) L = a.slice(0, 1); if (!L.length) return { f: null, k: 0 };
    for (i = L.length - 1; i >= 0; i--) {
      if (!L[i][1]) { var p = i > 0 && L[i - 1][1] ? fid(L[i - 1][1]) : -1; if (i > 0 && p >= 0 && alive(s, p)) continue; return { f: null, k: L[i][2] }; }
      f = fid(L[i][1]); if (f >= 0 && alive(s, f)) return { f: f, k: L[i][2], al: L[i][1] };
    }
    var z = L[L.length - 1], o = V7Kuni.owner(s, z[2]); return { f: o >= 0 ? o : null, k: z[2] };
  }
  function affil(s, c) { var f = V7Kuni.lordFac(c.id), h = (s.flags.hire || {})[c.id]; return f != null ? f : h != null ? h : base[c.id] ? serve(s, c.id).f : null; }

  /* ---------- 名字、住處、在世名單跟著年份走 ---------- */
  var HOLD = { 羽柴秀吉: function (s) { return !s.career || s.career.rankLevel >= 5; }, 豐臣秀吉: function (s) { return Object.keys(s.flags.conq || {}).length >= 8; }, 德川家康: function (s) { return V7Kuni.myFac(s) === -1; } };
  function sync(s) {
    attach(); if (!D || !s) return; var y0 = yr0(s), me = hero(s); cache.t = -1e9;
    if (y0) K().fac.forEach(function (f, i) { if (!f.al) return; f.n = facName(f.al, s.year); if (f.wait) f.hide = st(s).up[i] ? 0 : 1; });
    var sur = ''; Object.keys(base).sort(function (x, y) { return (y === 'sg_019') - (x === 'sg_019'); }).forEach(function (id) { // 秀吉排第一：一門的姓跟著秀吉走
      var b = base[id], c = b.c; if (!y0) { c.name = b.n; c.tag = b.t; if (b.k != null) c._k = b.k; else delete c._k; return; }
      var a = serve(s, id), n = nameOf(id, s.year); c._k = a.k; if (id === 'sg_019' && id !== me && /^豐臣/.test(n) && K().fac[fid('豐臣家')].hide) n = '羽柴秀吉'; if (id !== 'sg_019' && /^(羽柴|豐臣)/.test(n)) n = sur + n.slice(2);
      if (id === me && s.hero.name !== n) { if (n === s.hero.was || HOLD[n] && !HOLD[n](s)) n = s.hero.name; else { log('【改名】' + s.hero.name + '從此改稱' + n + '。'); s.hero.name = s.playerName = n; } } c.name = n; if (id === 'sg_019') sur = n.slice(0, 2);
      var own = V7Kuni.lordFac(id), f = own != null ? own : a.f, h = String(b.t).split('/'); c.tag = (f != null ? K().fac[f].n : /劍豪|茶聖|豪商|名醫|藝能|槍豪|伊賀|大三島|刀匠/.test(h[0]) ? h[0] : '浪人') + h.slice(1).filter(function (x) { return own != null || !/大名|當主|家主|天下人|城主$/.test(x); }).map(function (x) { return '/' + x; }).join('');
    });
    var q = s.career; if (y0 && q && q.lordId && base[q.lordId]) q.lordName = base[q.lordId].c.name;
    V7Kuni.syncDead(s);
  }

  /* ---------- 每個月 ---------- */
  function month(s) {
    if (!on(s)) return; var mine = V7Kuni.myFac(s), me = hero(s), dead = s.flags.dead = s.flags.dead || {}, ret = (s.flags.ret || {}).list || [], n = 0;
    Object.keys(D.life).forEach(function (id) {
      if (id === me || dead[id] || dy(id) !== s.year || dm(id) !== s.month || !base[id] || s.year < (D.life[id].a[0] || [9999])[0] && !st(s).early[id]) return; var lf = V7Kuni.lordFac(id); if (lf != null && (alive(s, lf) || V7House.fallen(s, lf, ''))) return; // 家主的死由 v7_house 處理
      var c = base[id].c, a = affil(s, c), r = ret.some(function (m) { return m.id === id; }), big = c.統御 + c.武力 + c.智力 + c.政治 >= 300; dead[id] = 1; if (r) { s.flags.ret.list = s.flags.ret.list.filter(function (m) { return m.id !== id; }); ret = s.flags.ret.list; }
      if (r || a != null && a === mine || (s.affinity[id] || 0) >= 25 || big) log('【訃報】' + c.name + '過世，享年' + (D.life[id].c ? '約 ' : ' ') + (s.year - D.life[id].b) + '。' + (r ? '你少了一位家臣。' : '')); if (r || (s.affinity[id] || 0) >= 50) V7Hyojo.toast(c.name + '過世了');
    });
    if (s.month === 1) {
      var was = {}; Object.keys(base).forEach(function (id) { was[id] = base[id].c.name; }); sync(s);
      Object.keys(D.life).forEach(function (id) {
        var l = D.life[id]; if (id === me || dead[id] || !l.a.length || !base[id]) return; var c = base[id].c, big = c.統御 + c.武力 + c.智力 + c.政治 >= 300, a = affil(s, c), near = a != null && a === mine;
        if (l.a[0][0] === s.year && (near || big) && n++ < 5) log('【登場】' + c.name + '（' + (s.year - l.b) + ' 歲）' + (a != null ? '出仕' + K().fac[a].n : '在' + K().by[c._k].n + '嶄露頭角') + '。');
        else if (was[id] !== c.name && l.a[0][0] < s.year && (near || big)) log('【改名】' + was[id] + '改稱' + c.name + '。');
      });
    } else sync(s);
  }
  function child(s, id) { // 家主死時，若嫡子都還沒元服，就由幼主繼位
    if (!on(s)) return; var L = (HEIR[id] || []).filter(function (h) { return D.life[h] && !(s.flags.dead || {})[h] && D.life[h].b < s.year && D.life[h].d >= yr0(s); }); if (!L.length || L.some(function (h) { return D.life[h].a[0][0] <= s.year; })) return; st(s).early[L[0]] = 1; sync(s);
  }

  /* ---------- 待起的家：事件給它領地，它就獨立 ---------- */
  function can(s, al) { var f = fid(al); if (f < 0 || !K().fac[f].wait || st(s).up[f]) return false; var id = V7Kuni.lordOf(f); if ((s.flags.dead || {})[id]) return false; return id !== hero(s) || !!s.career && s.career.rankLevel >= 1; }
  function rise(s, al, ks) {
    var f = fid(al), from = null; ks = ks.filter(function (k) { return V7Kuni.owner(s, k) >= 0; }); if (f < 0 || !ks.length) return false; from = V7Kuni.owner(s, ks[0]); if (!st(s).up[f] && !can(s, al)) return false;
    if (V7Kuni.lordOf(f) === hero(s)) { if (V7Kuni.myFac(s) !== -1) st(s).ask = { t: 'lord', f: f, ks: ks, from: from }; return true; }
    grant(s, f, ks); log('【獨立】' + V7Kuni.K.fac[f].lord + '自立門戶，' + K().fac[f].n + '領有' + ks.map(function (k) { return K().by[k].n; }).join('、') + '。'); if (s.career && s.career.rankLevel >= 1 && (s.career.fac || 0) === from) st(s).ask = { t: 'side', f: f, from: from }; return true;
  }
  function grant(s, f, ks) { st(s).up[f] = 1; s.flags.facOv = s.flags.facOv || {}; ks.forEach(function (k) { s.flags.facOv[k] = f; }); K().fac[f].lord = (chr(V7Kuni.lordOf(f)) || {}).name || ''; sync(s); }
  function ask(R) {
    var s = G.state, e = s && s.flags && s.flags.era, q = e && e.ask; if (!q || open || !window.V7SanCamp || s.pendingEventId || s.ending || V7Duel.busy || V7War.busy || V7Campaign.busy || V7Axis.open || document.querySelector('#ax-ov,#sc-ov,#dlg-ov,#cp-ov,#zy-ov')) return;
    var F = K().fac[q.f], from = K().fac[q.from].n, lid = V7Kuni.lordOf(q.f), u = V7Axis.face(q.t === 'lord' ? hero(s) : lid), pic = u ? '<p>' + V7Pic.face(u, 130) + '</p>' : '', nm = q.ks ? q.ks.map(function (k) { return K().by[k].n; }).join('、') : ''; open = true;
    var h = q.t === 'lord' ? '<h2>自立的時刻</h2>' + pic + '<p>' + esc(from) + '亂了方寸，' + esc(nm) + '的舊臣們聚到你面前，沒有人先開口。</p><p>「主公，我們等這一天很久了。」</p>' : '<h2>' + esc(F.n) + '獨立</h2>' + pic + '<p>' + esc((chr(lid) || {}).name) + '與' + esc(from) + '分道揚鑣，派人送來一封信。</p><p>「願不願意，跟我一起看看後面的天下？」</p>';
    V7SanCamp.card(h, q.t === 'lord' ? ['舉旗獨立，成為' + F.n + '當主（' + nm + '）', '時機未到，繼續侍奉' + from] : ['留在' + from, '轉投' + F.n]).then(function (i) {
      open = false; G.runSystem(function (s) {
        s.flags.era.ask = null; if (q.t === 'lord') { if (i !== 0) return { ok: true, message: '你按下了眾人的手，把旗子收回箱底。' }; var L = q.ks.filter(function (k) { return V7Kuni.owner(s, k) >= 0; }); if (!L.length) return { ok: false, message: '領地已經易主，錯過了時機。' }; grant(s, q.f, L); V7House.inherit(s, q.f, 'rise'); sync(s); return { ok: true, message: F.n + '從今天起獨立！' }; }
        if (i === 1 && s.career) { var c = s.career, x = chr(lid); Object.keys(s.flags.conq || {}).forEach(function (k) { s.flags.facOv[k] = q.f; delete s.flags.conq[k]; }); c.fac = q.f; c.lordId = lid; c.lordName = x.name; c.rankLevel = Math.max(2, Math.min(c.rankLevel, 4)); var r = new window.V7RankPromotion().getRankInfo(c.rankLevel); c.rankId = r.id; c.rankName = r.name; s.affinity[lid] = Math.max(40, s.affinity[lid] || 0); s.flags.meirei = null; s.flags.peers = null; return { ok: true, message: '你帶著家人搬到新主君的城下。' }; }
        return { ok: true, message: '你把信收進抽屜，照常登城。' };
      }, 0); R();
    });
  }

  /* ---------- 開局：身分照資歷給 ---------- */
  function rankAt(s, c, f) { // 回傳 { lv, k:自己的城所在國（城主以上才有）}
    var l = D.life[c.id], y0 = s.year, al = K().fac[f].al, first = y0, avg = (c.統御 + c.武力 + c.智力 + c.政治 + c.外交 + c.魅力) / 6, a = serve(s, c.id), cap = V7Kuni.capital(s, f); l.a.forEach(function (x) { if (x[0] <= y0 && (x[1] === al || al === '豐臣家' && x[1] === '織田家') && x[0] < first) first = x[0]; });
    var n = y0 - first, lv = Math.min(avg >= 80 ? 4 : avg >= 70 ? 3 : 2, Math.max(2, Math.floor(n / 5))); if (n >= 25 && avg >= 64) lv = Math.max(lv, 4); if (n >= 7 && avg >= 78) lv = Math.max(lv, 4);
    if (n >= 8 && a.k !== cap && (last(l.a, y0) || [y0])[0] !== first && V7Kuni.owner(s, a.k) === f) { var top = G.data.characters.filter(function (x) { return base[x.id] && x._k === a.k && affil(s, x) === f; }).sort(function (x, z) { return z.統御 + z.政治 - x.統御 - x.政治; })[0]; if (top && top.id === c.id) return { lv: avg >= 78 ? 6 : 5, k: a.k }; }
    return { lv: lv, k: null };
  }
  function init(R) {
    var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { ask(R); } catch (e) { console.error(e); } };
    var P = Object.getPrototypeOf(G), o = P._advanceMonth; P._advanceMonth = function () { var x = o.apply(this, arguments); try { if (this.state && !this.state.ending) month(this.state); } catch (e) { console.error('v7 era', e); } return x; }; Object.keys(o).forEach(function (k) { P._advanceMonth[k] = o[k]; });
  }
  window.V7Era = {
    load: load, attach: attach, init: init, on: on, year: yr0, build: build, sync: sync, off: off, affil: affil, due: due, child: child, can: can, rise: rise, rankAt: rankAt, alive: alive, fid: fid, heir: function (id) { return HEIR[id]; },
    span: function (s) { var id = hero(s); return on(s) && D.life[id] ? Math.max(dy(id), D.life[id].b + 55) : null; }, // 主角的大限：史實卒年，但至少活到 55 歲
    bio: bio, about: function (id) { return !!(D && D.life[id] && D.life[id].c); }, // 生卒年還沒對到公開資料
    age: function (s, id) { return D && D.life[id] ? s.year - D.life[id].b : null; }, tag0: function (id) { return base[id] ? base[id].t : ''; }, orig: function (id, n) { return base[id] ? base[id].n : n; }, get D() { return D; }, _dbg: { serve: serve, month: month, dy: dy, base: base }
  };
})();
