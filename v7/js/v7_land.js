/* v7.47 大地圖的野外：離開街道自由走、支城、名所、忍里與海賊砦的位置、採藥採砂鐵、野宿。規則類別對照公開說明書，文字自寫，名所取真實地名。
 * 狀態：flags.pos=[x,y]（人在野外時的位置；在城下町時沒有）、flags.sights 走過的名所、flags.herb 藥草、flags.iron 砂鐵、flags.med 藥、flags.brew 調藥次數、flags.subs 我方占下的支城。
 * 人在野外時 flags.kuni 是最近的那一國；按「城下町」會先花日子走回去（home()）。 */
(function () {
  'use strict';
  var G, R, PT = {}, SITE = {}, MASK = null, msg = '', SP = 10; // 野外一天走 10 單位，街道約 13
  /* 名所：[名, 類]。山、瀑、寺可以冥想；湖、景可以養神 */
  var SEE = { 0: ['熱田神宮', '寺'], 1: ['養老瀑布', '瀑'], 2: ['鳳來寺山', '山'], 3: ['伊勢神宮', '寺'], 4: ['那智瀑布', '瀑'], 5: ['櫻島', '山'], 6: ['鳴門漩渦', '景'], 7: ['太宰府天滿宮', '寺'], 8: ['清水寺', '寺'], 9: ['東大寺', '寺'], 10: ['有馬溫泉', '景'], 11: ['琵琶湖', '湖'], 12: ['河口湖', '湖'], 13: ['諏訪湖', '湖'], 14: ['蘆之湖', '湖'], 15: ['富士山', '山'], 24: ['彌彥山', '山'], 25: ['榛名湖', '湖'], 26: ['淺草寺', '寺'], 27: ['袋田瀑布', '瀑'], 28: ['松島', '景'], 29: ['羽黑山', '山'], 30: ['濱名湖', '湖'], 31: ['東尋坊', '景'], 32: ['白山', '山'], 33: ['立山', '山'], 34: ['書寫山圓教寺', '寺'], 35: ['鳥取砂丘', '景'], 36: ['吉備津彥神社', '寺'], 37: ['出雲大社', '寺'], 38: ['嚴島神社', '寺'], 39: ['大島海峽', '景'], 40: ['石鎚山', '山'], 41: ['桂濱', '景'], 42: ['由布岳', '山'], 43: ['雲仙岳', '山'], 44: ['阿蘇山', '山'],
    16: ['青城山', '山'], 17: ['縉雲山', '山'], 18: ['褒斜棧道', '景'], 19: ['瞿塘峽', '景'], 20: ['漳水', '景'], 21: ['碣石', '景'], 22: ['千山', '山'], 23: ['白馬寺', '寺'], 45: ['終南山', '山'], 46: ['麥積山', '山'], 47: ['祁連山', '山'], 48: ['晉祠', '寺'], 49: ['渤海灘', '景'], 50: ['蓬萊', '景'], 51: ['雷澤', '湖'], 52: ['嵩山', '山'], 53: ['伏牛山', '山'], 54: ['隆中', '景'], 55: ['雲夢澤', '湖'], 56: ['洞庭湖', '湖'], 57: ['泗水', '景'], 58: ['八公山', '山'], 59: ['玄武湖', '湖'], 60: ['太湖', '湖'], 61: ['廬山瀑布', '瀑'], 62: ['羅浮山', '山'] };
  /* 第二座支城（真實城砦名） */
  var SUB2 = { 0: '犬山城', 1: '岩村城', 2: '長篠城', 3: '龜山城', 4: '新宮城', 5: '加治木城', 6: '海部城', 7: '秋月城', 8: '伏見城', 9: '郡山城', 10: '高槻城', 11: '佐和山城', 12: '岩殿城', 13: '上田城', 14: '韮山城', 15: '田中城', 24: '坂戶城', 25: '沼田城', 26: '忍城', 27: '水戶城', 28: '白河城', 29: '久保田城', 30: '掛川城', 31: '府中城', 32: '七尾城', 33: '增山城', 34: '龍野城', 35: '羽衣石城', 36: '備中高松城', 37: '三刀屋城', 38: '三原城', 39: '勝山城', 40: '宇和島城', 41: '中村城', 42: '岡城', 43: '唐津城', 44: '八代城',
    16: '劍閣', 17: '江陽', 18: '定軍山', 19: '巫縣', 20: '邯鄲', 21: '漁陽', 22: '玄菟', 23: '孟津', 45: '郿塢', 46: '祁山', 47: '張掖', 48: '雁門關', 49: '勃海', 50: '東萊', 51: '官渡', 52: '潁陰', 53: '博望坡', 54: '麥城', 55: '夷陵', 56: '桂陽', 57: '彭城', 58: '居巢', 59: '丹徒', 60: '曲阿', 61: '夏口', 62: '合浦' };
  /* v7.59 獨立於城的町（真實的港町、市鎮）：有店、有市，沒有城 */
  var MACHI = { 0: '津島', 1: '大垣', 2: '吉田湊', 3: '桑名', 4: '和歌浦', 5: '坊津', 6: '撫養', 7: '博多', 8: '伏見', 9: '今井', 10: '堺', 11: '大津', 12: '鰍澤', 13: '松本', 14: '鎌倉', 15: '江尻', 24: '直江津', 25: '高崎', 26: '品川', 27: '那珂湊', 28: '石卷', 29: '酒田', 30: '見付', 31: '敦賀', 32: '金石', 33: '放生津', 34: '室津', 35: '賀露', 36: '牛窗', 37: '美保關', 38: '尾道', 39: '下關', 40: '三津濱', 41: '下田浦', 42: '臼杵', 43: '平戶', 44: '高瀨', 16: '錦官市', 17: '巴渡', 18: '沔陽', 19: '魚復津', 20: '鄴南市', 21: '薊市', 22: '遼口', 23: '金市', 45: '東市', 46: '上邽', 47: '胡市', 48: '平陽', 49: '渤海津', 50: '即墨', 51: '定陶', 52: '陽翟', 53: '宛市', 54: '漢津', 55: '江津', 56: '臨湘', 57: '蕭縣', 58: '皖口', 59: '石頭津', 60: '婁縣', 61: '湓口', 62: '番禺港' };
  function isS(p) { return p.t === 's' || p.t === 'u'; }
  function subName(k, n) { return n === 2 ? SUB2[k] : by(k).sub; }
  var TX = { 山: '山路越走越窄，雲從腳邊流過去。', 瀑: '水聲蓋過了一切，連自己的呼吸都聽不見。', 寺: '老杉樹排到山門前，石階上有昨夜的雨。', 湖: '湖面平得像一面鏡子，偶爾有魚跳出來。', 景: '走到這裡的人都會停下來，忘了自己原本要去哪裡。' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function K() { return V7Kuni.K; }
  function by(k) { return K().by[k]; }
  function lv(s, k) { return Math.floor(((s.skills || {})[k] || 0) / 20); }
  function up(s, k, n) { if (s.skills && s.skills[k] != null) s.skills[k] = Math.min(100, s.skills[k] + n); }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }

  /* ---------- 陸地判定與地點位置 ---------- */
  function loadMask() { return fetch('./data/v7_sites.json?v=782').then(function (r) { return r.json(); }).then(function (j) { SITE = j; }).catch(function () { }).then(function () { return loadMask0(); }); }
  function loadMask0() { return Promise.all(['jp', 'cn'].map(function (l) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { var c = document.createElement('canvas'); c.width = 512; c.height = 384; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 512, 384); (MASK = MASK || {})[l] = x.getImageData(0, 0, 512, 384).data; ok(); }; im.onerror = function () { ok(); }; im.src = '../assets/wm3/' + l + '_land.webp'; }); })); }
  function land(l, x, y) { var M = MASK && MASK[l]; if (!M) return true; var a = Math.floor(x / 4), b = Math.floor(y / 4); return a >= 2 && b >= 2 && a < 510 && b < 382 && M[(b * 512 + a) * 4] > 128; }
  function near(l, x, y) { var best = null, bd = 1e9; K().kuni.forEach(function (q) { if (q.land !== l) return; var d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q.i; } }); return best; }
  function points(l) { // 每國：s、u 支城、z 名所、n 忍里、p 海賊砦。繞著本城找一塊陸地放
    if (PT[l]) return PT[l]; var out = [], used = K().kuni.filter(function (q) { return q.land === l; }).map(function (q) { return [q.x, q.y]; }).concat(l === 'jp' ? Object.keys(SITE).map(function (k) { return SITE[k]; }) : []), g = V7Guild._dbg.gd(G.state);
    K().kuni.forEach(function (q) {
      if (q.land !== l) return; var T = ['s', 'z', 'u']; if (g.ninja.own[q.i]) T.push('n'); if (g.pirate.own[q.i]) T.push('p'); T.push('m');
      T.forEach(function (t, j) { var fx = SITE[t + ':' + q.i]; if (fx) { out.push({ id: t + ':' + q.i, t: t, k: q.i, x: fx[0], y: fx[1] }); return; } var best = null, bs = -1e9; for (var r = 30; r <= 62; r += 8) for (var i = 0; i < 16; i++) { var a = (i / 16 + j * 0.23 + q.i * 0.37) * Math.PI * 2, x = q.x + Math.cos(a) * r, y = q.y + Math.sin(a) * r; if (!land(l, x, y)) continue; var m = Math.min.apply(null, used.map(function (u) { return dist(u, [x, y]); })), sc = Math.min(m, 34) - (near(l, x, y) === q.i ? 0 : 14) - r * 0.12 + (t === 'p' ? [0, 1, 2, 3].filter(function (d) { return !land(l, x + [18, -18, 0, 0][d], y + [0, 0, 18, -18][d]); }).length * 6 : 0); if (sc > bs) { bs = sc; best = [Math.round(x), Math.round(y)]; } } if (!best) { var fa = (j * 0.23 + q.i * 0.37) * Math.PI * 2; best = [Math.round(q.x + Math.cos(fa) * 34), Math.round(q.y - Math.abs(Math.sin(fa)) * 34)]; } used.push(best); out.push({ id: t + ':' + q.i, t: t, k: q.i, x: best[0], y: best[1] }); });
    }); if (MASK && MASK[l]) PT[l] = out; return out;
  }
  function free(k, n) { // 給新築的支城找空地：避開本城與既有的小地點
    var q = by(k), L = points(q.land).filter(function (p) { return p.k === k; }).map(function (p) { return [p.x, p.y]; }).concat([[q.x, q.y]]), o = []; for (var c = 0; c < n; c++) { var b = null, bs = -1; for (var r = 26; r <= 58; r += 8) for (var i = 0; i < 16; i++) { var a = (i + c * 0.5) / 16 * Math.PI * 2, x = Math.round(q.x + Math.cos(a) * r), y = Math.round(q.y + Math.sin(a) * r); if (!land(q.land, x, y) || near(q.land, x, y) !== k) continue; var m = Math.min.apply(null, L.map(function (u) { return dist(u, [x, y]); })); if (Math.min(m, 30) - r * 0.05 > bs) { bs = Math.min(m, 30) - r * 0.05; b = [x, y]; } } if (b) { o.push(b); L.push(b); } } return o;
  }
  function pt(id) { var k = +id.split(':')[1]; return points(by(k).land).filter(function (p) { return p.id === id; })[0]; }
  function name(p) { return p.t === 'm' ? MACHI[p.k] : isS(p) ? subName(p.k, p.t === 'u' ? 2 : 1) : p.t === 'z' ? SEE[p.k][0] : p.t === 'n' ? (V7Life.SATO[p.k] || by(p.k).n) + '里' : V7Guild.sea(p.k) + '砦'; }
  function pos(s) { return s.flags.pos || null; }
  function at(s, p) { var a = pos(s); return a && dist(a, [p.x, p.y]) < 6; }

  /* ---------- 圖層 ---------- */
  function icons(s, l) { // 大地圖上的小圖：給 V7Map 排前後順序用
    var seen = s.flags.sights || {}, cn = l === 'cn'; return points(l).map(function (p) { var o = { id: p.id, x: p.x, y: p.y, n: name(p), c: '#c9a24a' }, z = p.t === 'z' && SEE[p.k][1]; if (isS(p)) { o.img = cn ? 'cn_branch' : p.t === 'u' ? 'jp_fort' : 'jp_branch'; o.w = 0.56; o.col = sub(s, p.k, p.t === 'u' ? 2 : 1) ? '#ffc81e' : (K().fac[V7Kuni.owner(s, p.k)] || {}).c || '#f1c40f'; } else if (z) { o.img = z === '寺' ? 'hub_temple' : /山|瀑/.test(z) ? 'poi_mtn' : cn ? 'hub_school' : 'port_jp'; o.c = '#46c07a'; o.w = 0.46; o.seen = seen[p.k]; } else if (p.t === 'n') { o.img = 'hub_ninja'; o.c = '#8a7ad0'; o.w = 0.5; } else if (p.t === 'p') { o.img = 'poi_pirate'; o.c = '#3a8fd0'; o.w = 0.54; } else { o.img = cn ? 'mkt_cn' : 'mkt_jp'; o.c = '#f0913a'; o.w = 0.52; } return o; });
  }

  /* ---------- 走路：在陸地格子上找路，海過不去 ---------- */
  function path(l, a, b) {
    var S = 14, W = Math.ceil(2048 / S), key = function (x, y) { return y * W + x; }, sx = Math.round(a[0] / S), sy = Math.round(a[1] / S), ex = Math.round(b[0] / S), ey = Math.round(b[1] / S), best = {}, prev = {}, Q = [[0, sx, sy]], end = key(ex, ey), n = 0; best[key(sx, sy)] = 0;
    if (!land(l, b[0], b[1])) return null;
    while (Q.length && n++ < 9000) { var mi = 0; for (var i = 1; i < Q.length; i++) if (Q[i][0] < Q[mi][0]) mi = i; var c = Q.splice(mi, 1)[0], k = key(c[1], c[2]); if (k === end) break; if (c[3] > best[k] + 1e-6) continue;
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) { if (!dx && !dy) continue; var x = c[1] + dx, y = c[2] + dy, kk = key(x, y); if (x < 0 || y < 0 || x >= W || y > 110 || kk !== end && !land(l, x * S, y * S) && !(Math.abs(x - sx) < 2 && Math.abs(y - sy) < 2)) continue; var g = best[k] + Math.hypot(dx, dy) * S; if (best[kk] == null || g < best[kk] - 1e-6) { best[kk] = g; prev[kk] = k; Q.push([g + Math.hypot(x - ex, y - ey) * S, x, y, g]); } } }
    if (best[end] == null) return null; var P = [b], q = prev[end]; while (q != null && q !== key(sx, sy)) { P.unshift([q % W * S, Math.floor(q / W) * S]); q = prev[q]; } P.unshift(a); return { p: P, d: Math.max(1, V7Yoko.ride(Math.round(len(P) / SP))) };
  }
  function len(P) { var t = 0; for (var i = 1; i < P.length; i++) t += dist(P[i - 1], P[i]); return t; }
  function along(P, m) { for (var i = 1; i < P.length; i++) { var d = dist(P[i - 1], P[i]); if (m <= d) { var t = d ? m / d : 0; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; } m -= d; } return P[P.length - 1]; }
  function reach(id) { // 觸發的目的地：sp:… 或 free:x,y
    var a = V7Map.flag(), l = by(G.state.flags.kuni || 0).land, b = id.indexOf('free:') === 0 ? id.slice(5).split(',').map(Number) : (function (p) { return [p.x, p.y, by(p.k).land]; })(pt(id.slice(3))); if (b[2] && b[2] !== l) return null; return path(l, a, b);
  }
  async function go(id) {
    var r = reach(id), s = G.state, l = by(s.flags.kuni || 0).land; if (!r) return; var L = len(r.p), i, stop = '';
    await V7Map.walk(async function (move) { for (i = 1; i <= r.d && !G.state.ending; i++) { var p = along(r.p, Math.min(L, L * i / r.d)); G.advanceDays(1); s = G.state; s.flags.pos = [Math.round(p[0]), Math.round(p[1])]; s.flags.kuni = near(l, p[0], p[1]); await move(p); if (i < r.d && Math.random() < 0.05) { var x = await V7Roads.encounter(s, s.flags.kuni); if (x) G.advanceDays(x); } else if (i < r.d && Math.random() < 0.03) find(s); } });
    s = G.state; msg = stop; var fst = 0, zk = +id.slice(5); if (id.indexOf('sp:z:') === 0) { fst = !(s.flags.sights || {})[zk]; visit(s, zk); } if (s.flags.kuni === 0 && !s.locationId) G.moveTo('loc_kiyosu'); G._pushLog('離開街道走了 ' + r.d + ' 天，來到' + place(s) + '。'); R(); V7Map.open(id); if (fst && !s.pendingEventId) scenery(zk);
  }
  function find(s) { var t = rnd(3); if (t === 0) { s.flags.herb = (s.flags.herb || 0) + 2; V7Hyojo.toast('路邊長著藥草，順手採了 2 把'); } else if (t === 1) { var g = 10 + rnd(40); s.gold += g; V7Hyojo.toast('在荒祠旁撿到一袋錢：' + g + ' 貫'); } else { s.flags.iron = (s.flags.iron || 0) + 2; V7Hyojo.toast('溪床的黑砂裡有鐵，裝了 2 袋'); } }
  function visit(s, k) { s.flags.sights = s.flags.sights || {}; if (s.flags.sights[k]) return; s.flags.sights[k] = 1; s.stats.名望 = Math.min(100, s.stats.名望 + 1); msg = '第一次來到' + SEE[k][0] + '。名望 +1。'; var l = by(k).land, A = K().kuni.filter(function (q) { return q.land === l; }); if (A.every(function (q) { return s.flags.sights[q.i]; })) G.addFeat({ id: 'tk_sight_' + l, name: l === 'jp' ? '六十餘州踏遍' : '九州行腳', path: '旅人', summary: '走過每一處名山大川之後，你終於明白，路本身就是要去的地方。' }); }
  function place(s) { var a = pos(s); if (!a) return by(s.flags.kuni || 0).castle; var l = by(s.flags.kuni || 0).land, p = points(l).filter(function (p) { return dist(a, [p.x, p.y]) < 6; })[0]; return p ? name(p) : by(s.flags.kuni || 0).n + '的野外'; }
  /* 町：flags.mach＝人在哪一國的町裡。開大地圖時換回野外座標 */
  function mach(s) { var m = s && s.flags && s.flags.mach; return m != null && !s.flags.pos && (s.flags.kuni || 0) === m ? m : null; }
  /* v7.86 忍里與海賊砦：flags.hide＝{t:'n'|'p', k:國}，跟町一樣可以走進去 */
  function hide(s) { var h = s && s.flags && s.flags.hide; return h && !s.flags.pos && (s.flags.kuni || 0) === h.k ? h : null; }
  function goHide(s, t, k) { if (!V7Guild.has(s, t === 'n' ? 'ninja' : 'pirate', k)) return false; delete s.flags.pos; delete s.flags.mach; s.flags.kuni = k; s.flags.hide = { t: t, k: k }; return true; }
  function mp(k) { return pt('m:' + k); }
  function leave() { var s = G.state, hd = hide(s), hp = hd && pt(hd.t + ':' + hd.k), m = mach(s); delete s.flags.hide; if (hp) { s.flags.pos = [hp.x, hp.y]; return 'sp:' + hd.t + ':' + hd.k; } if (m == null) { delete s.flags.mach; return null; } var p = mp(m); delete s.flags.mach; if (!p) return null; s.flags.pos = [p.x, p.y]; return 'sp:m:' + m; }
  function castleD(s) { var hd = hide(s), p = hd ? pt(hd.t + ':' + hd.k) : mp(s.flags.kuni || 0), q = by(s.flags.kuni || 0); return p ? Math.max(1, Math.round(dist([p.x, p.y], [q.x, q.y]) / SP)) : 1; }
  function toCastle() { leave(); home(false, true); }
  function home(free, force) { // 回城下町：人在野外就先走回去；人在町的位置就直接進町
    var s = G && G.state; if (!s || !s.flags || !s.flags.pos) return; var hm = mp(s.flags.kuni || 0); if (!force && !free && hm && at(s, hm)) { delete s.flags.pos; s.flags.mach = hm.k; return; } var q = by(s.flags.kuni || 0), a = s.flags.pos, tgt = q.i === 0 && s.locationId ? V7Map.loc(s.locationId) || [q.x, q.y] : [q.x, q.y], d = free ? 0 : Math.max(1, Math.round(dist(a, tgt) / SP)); delete s.flags.pos; if (d && !s.ending) { G.advanceDays(d); V7Hyojo.toast('走了 ' + d + ' 天，回到' + q.castle + '的城下町'); } R();
  }

  /* ---------- v8.01 名所與町的史料（data/v7_places.json，整理自 CMD-258；圖 CMD-255） ---------- */
  var PL = null;
  function picOf(k) { return PL && PL.pic.indexOf(k) >= 0 ? '../assets/art2/sight/z' + k + '.webp' : null; }
  function scenery(k) { // 整面風景：先看圖與旅人的話，史料要點開才看
    var z = PL && PL.z[k], u = picOf(k); if (!z) return Promise.resolve();
    return new Promise(function (ok) {
      var e = document.createElement('div'); e.id = 'ld-see'; e.style.cssText = 'position:fixed;inset:0;z-index:8690;background:#120d08;color:#fff4dc;font-family:"Microsoft JhengHei",sans-serif;overflow:auto;display:flex;flex-direction:column;justify-content:flex-end';
      e.innerHTML = (u ? '<div style="position:fixed;inset:0;background:url(' + u + ') center/cover;filter:blur(14px) brightness(.45)"></div><img src="' + u + '" alt="" style="position:fixed;left:0;top:0;width:100%;height:100%;object-fit:' + (innerWidth > innerHeight ? 'cover' : 'contain;object-position:50% 12%') + '">' : '') +
        '<div style="position:relative;background:linear-gradient(#120d0800,#120d08d9 22%,#120d08f2);padding:46px 20px 18px"><div style="max-width:860px;margin:0 auto"><b style="font-size:26px;color:#ffe9b0">' + esc(z.n) + '</b>　<span style="font-size:16px">' + esc(by(k).n) + '</span><p style="font-size:18px;line-height:1.7;margin:8px 0">' + z.q.map(function (t) { return '「' + esc(t) + '」'; }).join('<br>') + '</p><details style="font-size:16px;line-height:1.7;margin:6px 0 12px"><summary style="cursor:pointer;color:#ffd97a">這個地方的來歷</summary>' + esc(z.o) + '<br>' + esc(z.s) + '<br>最好的季節：' + esc(z.b) + '</details><button class="btn-primary" style="font-size:17px;padding:8px 22px">繼續旅程</button></div></div>';
      document.body.appendChild(e); e.querySelector('button').onclick = function () { e.remove(); ok(); };
    });
  }

  /* ---------- 支城 ---------- */
  function sub(s, k, n) { if (!n) return (sub(s, k, 1) ? 1 : 0) + (sub(s, k, 2) ? 1 : 0); var S = s.flags.subs || {}, f = V7Kuni.myFac(s), o = V7Kuni.owner(s, k); k = n === 2 ? k + 'u' : k; if (S[k] == null) return false; if (S[k] !== o || o === f || o === -1) { delete S[k]; return false; } return true; } // 記的是當時的敵方勢力，換主人就失效
  function takeSub(s, k, n) { s.flags.subs = s.flags.subs || {}; s.flags.subs[n === 2 ? k + 'u' : k] = V7Kuni.owner(s, k); }

  /* ---------- 地圖資訊欄 ---------- */
  function info(sel, lock) {
    var s = G.state, dis = lock ? ' disabled' : '', h, free = sel.indexOf('free:') === 0, p = free ? null : pt(sel.slice(3)), here = p ? at(s, p) : pos(s) && dist(pos(s), sel.slice(5).split(',').map(Number)) < 8, r = here ? null : reach(sel), way = here ? '<br><b>你在這裡。</b>' : r ? '<br>離開街道走過去約 ' + r.d + ' 天' : '<br>中間隔著海，走不過去。先沿街道到對岸。', gob = here || !r ? '' : ' <button class="btn-primary" data-ld="go"' + dis + '>走過去（約 ' + r.d + ' 天）</button>';
    if (free) h = '<b>' + esc(by(near(by(s.flags.kuni || 0).land, +sel.slice(5).split(',')[0], +sel.split(',')[1])).n) + '的野外</b>' + way + '<br>' + gob;
    else if (isS(p)) { var o = V7Kuni.owner(s, p.k), f = o === -1 ? '你的領地' : (K().fac[o] || {}).n, si = V7Axis.sortieInfo(s, p.k), t = sub(s, p.k, p.t === 'u' ? 2 : 1), kp = window.V7Honbun && V7Honbun.keeper(s, p.k, p.t === 'u' ? 2 : 1); h = '<b>' + esc(name(p)) + '</b>（' + by(p.k).n + '的支城）　' + (t ? '<b>已被我軍占下</b>' : esc(f) + (kp ? '　守將：' + esc(kp.name) : '')) + '<br>' + (t ? '本城失去了側面的屏障：守軍較少，也不會有援軍。' : '先拿下支城，再攻本城' + esc(by(p.k).castle) + '會輕鬆得多：守軍減少四分之一（兩座都占下減四成），敵方援軍也來不了。') + way + '<br>' + gob + (si.ok && !t ? ' <button class="btn-primary" data-ld="sub"' + dis + '>出兵攻打支城</button>' : si.why && !t ? '<small style="color:#777">出兵：' + esc(si.why) + '</small>' : ''); }
    else if (p.t === 'z') { var z = SEE[p.k], pu = picOf(p.k); h = (pu ? '<img src="' + pu + '" alt="" style="display:block;width:100%;height:120px;object-fit:cover;border-radius:6px;margin-bottom:7px">' : '') + '<b>' + z[0] + '</b>（名所・' + { 山: '山', 瀑: '瀑布', 寺: '寺社', 湖: '湖', 景: '絕景' }[z[1]] + '）　' + ((s.flags.sights || {})[p.k] ? '來過' : '還沒來過') + '　已走訪 ' + Object.keys(s.flags.sights || {}).filter(function (k) { return by(k).land === by(p.k).land; }).length + '／' + K().kuni.filter(function (q) { return q.land === by(p.k).land; }).length + '<br>' + TX[z[1]] + way + '<br>' + gob + (here && PL ? '<button data-ld="see">看看風景</button> ' : '') + (here ? (/[山瀑寺]/.test(z[1]) ? '<button class="btn-primary" data-ld="zen"' + dis + '>冥想（10 日）</button> ' : '<button class="btn-primary" data-ld="rest"' + dis + '>坐看風景（3 日，體力 +25）</button> ') : ''); }
    else if (p.t === 'm') { h = '<b>' + esc(name(p)) + '</b>（' + by(p.k).n + '的町）　繁榮 ' + mlv(s, p.k) + '／5<br>' + (PL && PL.m[p.k] ? '特產：' + esc(PL.m[p.k].g.join('、')) : '往來的船和馱馬都停在這裡。有店有市，沒有城。') + way + '<br>' + gob + (here ? '<button class="btn-primary" data-ld="machi"' + dis + '>進入町</button> ' : ''); }
    else { var ty = p.t === 'n' ? 'ninja' : 'pirate'; h = '<b>' + esc(name(p)) + '</b>　' + esc(V7Guild.who(s, ty, p.k)) + way + '<br>' + gob + (here ? '<button class="btn-primary" data-ld="in">' + (p.t === 'n' ? '進入忍里' : '進入海賊砦') + '</button> ' : ''); }
    if (here) h += '<button data-ld="herb"' + dis + '>採藥（3 日）</button> <button data-ld="iron"' + dis + '>採砂鐵（3 日）</button> <button data-ld="camp"' + dis + '>野宿（1 日）</button> <button data-ld="town">回城下町</button><br><small>藥草 ' + (s.flags.herb || 0) + '　砂鐵 ' + (s.flags.iron || 0) + '　藥 ' + (s.flags.med || 0) + '　體力 ' + Math.round(V7Life.vit(s)) + '</small>'; return h + (msg && here ? '<br><span style="color:#a33">' + msg + '</span>' : '');
  }
  function bind(box, sel) {
    box.querySelectorAll('[data-ld]').forEach(function (e) { e.onclick = function () {
      var a = e.dataset.ld, s = G.state; msg = ''; if (a === 'go') return go(sel); if (a === 'see') return scenery(+sel.split(':')[2]); if (a === 'town') { home(false, true); return V7Town.show(); } if (a === 'machi') return $('sc-t-town').click(); if (a === 'sub') return V7Campaign.open(+sel.split(':')[2], 'atk', null, null, false, sel.split(':')[1] === 'u' ? 2 : 1); if (a === 'in') { goHide(s, sel.split(':')[1], +sel.split(':')[2]); return $('sc-t-town').click(); }
      if (a === 'zen') { msg = V7Life.zen(); V7Map.open(sel); return; }
      var res = G.runSystem(function (s) { if (a === 'rest') { V7Life.tire(s, -25); return { ok: true, message: '看著看著，日子就過去了。體力 +25。' }; } if (a === 'camp') { V7Life.tire(s, -4); return { ok: true, message: '在樹下睡了一夜。' }; } if (V7Life.vit(s) < 10) return { ok: false, message: '累得走不動了。' }; V7Life.tire(s, 5); var k = a === 'herb' ? '醫術' : '鍛冶', n = 1 + rnd(3) + lv(s, k) + (a === 'herb' && s.month >= 3 && s.month <= 10 ? 1 : 0); s.flags[a] = (s.flags[a] || 0) + n; up(s, k, 0.5); return { ok: true, message: a === 'herb' ? '採到 ' + n + ' 把藥草。' : '淘出 ' + n + ' 袋砂鐵。' }; }, 0);
      msg = res && res.message || ''; if (res && res.ok) G.advanceDays(a === 'camp' ? 1 : 3); R(); V7Map.open(sel);
    }; });
  }

  /* ---------- 町之市：每月一樣特賣；投資町的繁榮，按月分紅 ---------- */
  var cm = '', SALE = { herb: ['藥草 10 把', 45], iron: ['砂鐵 10 袋', 50], med: ['藥 3 帖', 80], nit: ['硝石 10 斤', 45], pow: ['火藥 2 桶', 70], horse: ['馬 20 匹', 90], gun: ['鐵砲 10 挺', 75], food: ['兵糧 40', 40] };
  function $(i) { return document.getElementById(i); }
  function hs(t) { var h = 7; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 99991; return h; }
  function absM(s) { return s.year * 12 + s.month; }
  function mlv(s, k) { return (s.flags.mlv || {})[k] || 0; }
  function sale(s, k) { var K0 = Object.keys(SALE), t = K0[hs(k + 'm' + absM(s)) % K0.length], n = hs('p' + k + absM(s)) % 30; return { t: t, n: SALE[t][0], p: Math.round(SALE[t][1] * (0.6 + n / 100) * (1 - mlv(s, k) * 0.04)), done: (s.flags.msale || {})[k] === absM(s) }; }
  function icost(l) { return 200 * (l + 1) * (l + 1); }
  function machi() {
    var b = $('machi-panel'); if (!b) return; var s = G.state, k = mach(s), T = Object.keys(s.flags.mlv || {}); if (k == null) { b.innerHTML = '<p>這裡是城下。獨立的町要從大地圖走過去：每一國都有一座，標著「町」。</p>' + (T.length ? '<p>你投資過的町：' + T.map(function (i) { return MACHI[i] + '（' + s.flags.mlv[i] + ' 級）'; }).join('、') + '，每月分紅 ' + income(s) + ' 貫。</p>' : ''); return; }
    var o = sale(s, k), l = mlv(s, k), lock = s.pendingEventId || s.ending ? ' disabled' : ''; var M = PL && PL.m[k]; b.innerHTML = '<p><b>' + MACHI[k] + '</b>（' + by(k).n + '）　繁榮 <b>' + l + '／5</b></p>' + (M ? '<p>路人說：「' + esc(M.t[hs('t' + k + absM(s)) % M.t.length]) + '」</p>' : '') + '<p>本月特賣：<b>' + o.n + '</b>　' + o.p + ' 貫　<button data-mc="buy"' + (o.done || s.gold < o.p ? ' disabled' : lock) + '>' + (o.done ? '已買走' : '買下') + '</button></p><p>出錢修碼頭、蓋倉庫，町越繁榮，特賣越便宜，每月分紅 ' + (l + 1) * 14 + ' 貫。<button data-mc="inv"' + (l >= 5 || s.gold < icost(l) ? ' disabled' : lock) + '>' + (l >= 5 ? '已是大町' : '投資 ' + icost(l) + ' 貫（5 日）') + '</button></p><p><button data-mc="out"' + lock + '>離開町，走回' + esc(by(k).castle) + '（' + castleD(s) + ' 日）</button></p>' + (M ? '<details><summary style="cursor:pointer">這個町的來歷</summary><p>' + esc(M.d) + '</p><p>營生：' + esc(M.i) + '<br>特產：' + esc(M.g.join('、')) + '<br>有名的人與店：' + esc(M.f) + '<br>祭典：' + esc(M.e) + '<br>歷代管轄：' + esc(M.r) + '</p></details>' : '') + '<p style="color:#a33;min-height:1.3em">' + cm + '</p>';
    b.querySelectorAll('[data-mc]').forEach(function (e) { e.onclick = function () { var a = e.dataset.mc; if (a === 'out') { cm = ''; toCastle(); return V7Town.show(); } var r = G.runSystem(function (s) { var f = s.flags; if (a === 'inv') { var c = icost(mlv(s, k)); if (s.gold < c) return { ok: false, message: '錢不夠。' }; s.gold -= c; f.mlv = f.mlv || {}; f.mlv[k] = mlv(s, k) + 1; s.stats.名望 = Math.min(100, s.stats.名望 + 1); return { ok: true, message: MACHI[k] + '更熱鬧了，繁榮 ' + f.mlv[k] + '。名望 +1。' }; }
        var o = sale(s, k); if (o.done || s.gold < o.p) return { ok: false, message: '買不成。' }; s.gold -= o.p; (f.msale = f.msale || {})[k] = absM(s); var A = V7Campaign.arms(s), add = { herb: 10, iron: 10, med: 3, nit: 10, pow: 2 }; if (add[o.t]) f[o.t] = (f[o.t] || 0) + add[o.t]; else if (o.t === 'food') f.food = (f.food == null ? 100 : f.food) + 40; else A[o.t] += o.t === 'horse' ? 20 : 10; return { ok: true, message: '買下' + o.n + '。' }; }, 0); cm = r && r.message || ''; if (r && r.ok && a === 'inv') { G.advanceDays(5); if (Object.keys(MACHI).filter(function (i) { return by(+i).land === by(k).land; }).every(function (i) { return mlv(G.state, +i) >= 1; })) G.addFeat({ id: 'machi_' + by(k).land, name: '百町繁昌', path: '商人', summary: '每一座町都有你修的碼頭。船靠岸時，人們先說你的名字。' }); } R(); }; });
  }
  function income(s) { var t = 0, m = s.flags.mlv || {}; Object.keys(m).forEach(function (k) { t += m[k] * 14; }); return t; }

  /* ---------- 醫館：調藥 ---------- */
  var mm = '', NITK = { 10: 1, 11: 1, 4: 1, 5: 1, 43: 1, 42: 1, 52: 1, 20: 1, 60: 1, 16: 1 };
  function nitP(s) { return NITK[s.flags.kuni || 0] ? 5 : 9; } function powLv(s) { return Math.max(lv(s, '醫術'), lv(s, '砲術')); }
  function med() {
    var b = document.getElementById('med-panel'); if (!b) return; var s = G.state, f = s.flags, L = lv(s, '醫術'); b.innerHTML = '<p>藥草 <b>' + (f.herb || 0) + '</b> 把　藥 <b>' + (f.med || 0) + '</b> 帖　調藥 ' + (f.brew || 0) + ' 次</p><p><button data-mx="brew"' + ((f.herb || 0) < 5 || L < 1 ? ' disabled' : '') + '>調藥（藥草 5，3 日）</button> <button data-mx="eat"' + (f.med ? '' : ' disabled') + '>服藥（治病、體力 +30）</button> <button data-mx="sell"' + (f.med ? '' : ' disabled') + '>賣 1 帖（' + (30 + L * 6) + ' 貫）</button></p><p>' + (L < 1 ? '醫術要 Lv1 才會調藥。' : '藥草在野外採。手藝越好，一次能調出越多。') + '</p><h3>火藥</h3><p>硝石 <b>' + (f.nit || 0) + '</b> 斤　火藥 <b>' + (f.pow || 0) + '</b> 桶</p><p><button data-mx="nit"' + (s.gold < nitP(s) * 5 ? ' disabled' : '') + '>買硝石 5 斤（' + nitP(s) * 5 + ' 貫）</button> <button data-mx="pow"' + ((f.nit || 0) < 5 || !powLv(s) ? ' disabled' : '') + '>調火藥（硝石 5，3 日）</button> <button data-mx="psell"' + (f.pow ? '' : ' disabled') + '>賣 1 桶（' + (45 + powLv(s) * 6) + ' 貫）</button></p><p>' + (powLv(s) ? '出兵時每場合戰用掉 1 桶，鐵砲與大筒威力 +15%。' : '醫術或砲術要 Lv1 才會調火藥。') + '近江、攝津、紀伊、薩摩、肥前等鐵砲產地的硝石較便宜。</p><p style="color:#a33;min-height:1.3em">' + mm + '</p>';
    b.querySelectorAll('[data-mx]').forEach(function (e) { e.onclick = function () { var a = e.dataset.mx, r = G.runSystem(function (s) { var f = s.flags, L = lv(s, '醫術'); if (a === 'nit') { s.gold -= nitP(s) * 5; f.nit = (f.nit || 0) + 5; return { ok: true, message: '買進硝石 5 斤。' }; } if (a === 'pow') { f.nit -= 5; var q = powLv(s); if (Math.random() < 0.18 - q * 0.03) { V7Life.tire(s, 15); return { ok: true, message: '轟的一聲，眉毛燒掉半邊。這批全毀了。' }; } var m = 1 + (Math.random() < q * 0.2 ? 1 : 0); f.pow = (f.pow || 0) + m; up(s, '砲術', 1); return { ok: true, message: '硝石、硫磺、木炭磨勻，裝成 ' + m + ' 桶火藥。' }; } if (a === 'psell') { f.pow--; s.gold += 45 + powLv(s) * 6; return { ok: true, message: '鐵砲舖搶著收。' }; } if (a === 'brew') { f.herb -= 5; var n = 1 + (Math.random() < L * 0.2 ? 1 : 0) + (L >= 5 ? 1 : 0); f.med = (f.med || 0) + n; f.brew = (f.brew || 0) + 1; up(s, '醫術', 1.5); if (f.brew >= 60 && L >= 5) G.addFeat({ id: 'tk_med', name: '天下一醫師・萬能藥', path: '醫師', summary: '試過幾百種草根樹皮之後，你調出了一帖什麼病都能救一救的藥，並把方子抄給了每一個來問的人。' }); return { ok: true, message: '調出 ' + n + ' 帖藥。' }; } f.med--; if (a === 'sell') { s.gold += 30 + L * 6; return { ok: true, message: '藥舖收下了。' }; } delete f.sick; V7Life.tire(s, -30); return { ok: true, message: '藥很苦，但身子暖了起來。' }; }, 0); mm = r && r.message || ''; if (a === 'brew' || a === 'pow') G.advanceDays(3); R(); }; });
  }
  window.V7Land = { free: free,
    init: function (g, r) { G = g; R = r; loadMask().then(function () { PT = {}; }); fetch('data/v7_places.json?v=807').then(function (x) { return x.json(); }).then(function (x) { PL = x; }).catch(function (x) { console.error('v7 places', x); }); var e = document.createElement('section'), ref = document.getElementById('siege-card'); e.className = 'card'; e.id = 'med-card'; e.style.gridColumn = '1/-1'; e.innerHTML = '<h2>調藥・火藥</h2><div id="med-panel"></div>'; ref.parentNode.insertBefore(e, ref); var c = document.createElement('section'); c.className = 'card'; c.id = 'machi-card'; c.style.gridColumn = '1/-1'; c.innerHTML = '<h2>町之市</h2><div id="machi-panel"></div>'; ref.parentNode.insertBefore(c, ref); var P = window.V7Core.prototype, am = P._advanceMonth; P._advanceMonth = function () { var x = am.apply(this, arguments); try { if (this.state && !this.state.ending) this.state.gold += income(this.state); } catch (er) { console.error(er); } return x; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; }); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { med(); machi(); } catch (x) { console.error(x); } }; },
    hide: hide, goHide: goHide, hideName: function (h) { return name({ t: h.t, k: h.k }); }, mach: mach, machiName: function (k) { return MACHI[k]; }, leave: leave, toCastle: toCastle, castleD: castleD, icons: icons, land: land, info: info, bind: bind, pos: pos, place: place, home: home, sub: sub, subName: subName, takeSub: takeSub, SEE: SEE, scenery: scenery, get seeing() { return !!$('ld-see'); }, find: function (k) { return 'sp:z:' + k; }, _dbg: { points: points, land: land, path: path, go: go, name: name }
  };
})();
