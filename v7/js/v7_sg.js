/* v8.46 三國生平、人物關係、說書、人生劇情，各國傳說、町民閒話、町突發事件與歷史天候。資料由 tools/sg_data.py 產生（data/v7_sg.json）。 */
(function () {
  'use strict';
  var D = null, G, R;
  fetch('./data/v7_sg.json?v=851').then(function (r) { return r.json(); }).then(function (j) { D = j; sagas(); }).catch(function (e) { console.warn('v7 sg', e); });
  /* 三國八位主角的一生（CMD-286）：原年代的間隔照搬到遊戲年上，從 1560 年起算 */
  function bgOf(t) { return /夜/.test(t) ? 'work_cn_night' : /江|水|舟|赤壁|津/.test(t) ? 'work_cn_sea' : /朝|帝|王|詔|拜|相/.test(t) ? 'work_cn_court' : /戰|破|攻|圍|伐|征/.test(t) ? 'work_cn_fort' : /城|都/.test(t) ? 'work_cn_street' : 'work_cn_village'; }
  function sagas() {
    if (!window.V7Saga) return;
    sagasJp();
    Object.keys(D.story || {}).forEach(function (id) {
      var L = D.story[id].slice().sort(function (a, b) { return a[0] - b[0]; }), first = L[0][0];
      V7Saga.add(id, L.map(function (x, i) {
        var y = 1560 + x[0] - first;
        return { id: id + '_' + i, t: x[1], y: [y, 1, y + 8, 12], k: null, bg: bgOf(x[1]), go: async function (a) {
          if (x[6]) await a.cg(x[6], '— ' + x[1] + ' —'); await a.say('', x[2] + '。' + x[3]); var c = await a.ask(x[4]); await a.say('', x[5][c]); a.fame(3); return c === 0 ? 'a' : c;
        } };
      }));
    });
  }
  /* v8.49 戰國主角的一生（CMD-300）：用史實年份；底圖用日本的室內與港口 */
  function bgJp(t) { return /寺|僧|神/.test(t) ? 'bg_shrine_jp' : /海|港|川|舟|水/.test(t) ? 'bg_port_jp' : /茶|歌/.test(t) ? 'bg_teahouse_jp' : /劍|槍|銃|陣|戰|攻|破/.test(t) ? 'bg_dojo_jp' : 'bg_council_jp'; }
  function sagasJp() {
    Object.keys(D.jstory || {}).forEach(function (id) {
      if (V7Saga._dbg.BOOK[id]) return;
      V7Saga.add(id, D.jstory[id].slice().sort(function (a, b) { return a[0] - b[0]; }).map(function (x, i) {
        return { id: id + '_j' + i, t: x[1], y: [x[0], (D.jmon || {})[id + '_' + i] || 1, x[0] + 8, 12], k: null, bg: bgJp(x[1]), go: async function (a) {
          if (x[6]) await a.cg(x[6], '— ' + x[1] + ' —'); await a.say('', x[2] + '。' + x[3]); var c = await a.ask(x[4]); await a.say('', x[5][c]); a.fame(3); return c === 0 ? 'a' : c;
        } };
      }));
    });
  }
  /* 町民閒話（CMD-287、288）：挑這個地方、這幾年的事。中原以遊戲 1560 年對應 184 年 */
  var ZHOU = { 成都: '益州', 江州: '益州', 漢中: '益州', 永安: '益州', 鄴: '冀州', 南皮: '冀州', 北平: '幽州', 襄平: '幽州', 洛陽: '司隸', 長安: '司隸', 天水: '涼州', 武威: '涼州', 晉陽: '并州', 北海: '青州', 濮陽: '兗州', 許昌: '豫州', 宛: '荊州', 襄陽: '荊州', 江陵: '荊州', 長沙: '荊州', 下邳: '徐州', 壽春: '揚州', 建業: '揚州', 吳: '揚州', 柴桑: '揚州', 番禺: '交州' };
  function gossip(n) {
    var s = G.state, q = kuni(); if (!D || !q) return null;
    var cn = q.land === 'cn', yr = cn ? 184 + s.year - 1560 : s.year, z = cn ? ZHOU[q.n] : null;
    var now = (cn ? D.gc : D.gj).filter(function (g) { return yr >= g[0] - 1 && yr <= g[1] + 1; });
    var here = now.filter(function (g) { return g[2].indexOf(q.n) >= 0 || (z && g[2].indexOf(z) === 0); });
    var L = here.concat(now.filter(function (g) { return g[2] === '全國' || g[2] === '天下'; })); if (!L.length) L = now;
    return L.length ? L[n % L.length][3] : null;
  }
  /* 町突發事件（CMD-293、294）：在町裡走動時偶爾遇上，兩個選擇影響金錢與名望。最快兩個月一件，同一件不重來 */
  var teBusy = false;
  function inTown() { var w = document.getElementById('tw-world'); if (!w || !w.offsetParent) return false; var r = w.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(e && w.contains(e)); }
  function idle(s) { return s && s.flags && !s.pendingEventId && !s.ending && !teBusy && !(window.V7Saga && V7Saga.busy) && !(window.V7Axis && V7Axis.open) && !(window.V7Map && V7Map.busy) && !(s.flags.era && s.flags.era.ask) && !document.querySelector('#ax-ov,#sc-ov,#dlg-ov,#cp-ov,#zy-ov,#du-ov,#vt-ov,#g2-ov,.v7g2,.in-fac') && inTown(); }
  function pick(s) {
    var q = kuni(); if (!D || !q) return -1; var cn = q.land === 'cn', yr = cn ? 184 + s.year - 1560 : s.year, z = cn ? ZHOU[q.n] : null, L = cn ? D.tec : D.tej, used = s.flags.teu || (s.flags.teu = {}), key = cn ? 'c' : 'j';
    function ok(e, i) { return !used[key + i] && (!e[9] || e[9] === s.month) && yr >= e[2] - 1 && yr <= e[3] + 1; }
    var A = [], B = []; L.forEach(function (e, i) { if (!ok(e, i)) return; if (e[1].indexOf(q.n) >= 0 || (z && e[1].indexOf(z) === 0)) A.push(i); else if (e[1] === '全國' || e[1] === '天下') B.push(i); });
    var P = A.concat(B); return P.length ? P[(s.year * 12 + s.month) % P.length] : -1;
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* v8.49 町事插圖（CMD-296）：看事情發生在哪種地方 */
  var EVK = [['school', /塾|書院|學|讀書|儒|講經/], ['temple', /寺|僧|神社|廟|祈|道觀|佛/], ['port', /港|船|舟|津|渡口|海上|海邊|海岸|漁/], ['farm', /田|農|稻|麥|收成|堤|渠|旱|蝗/], ['workshop', /匠|鍛|鐵|爐|工坊|窯/], ['night', /夜|盜|賊|宵|火災|失火/], ['teahouse', /茶|酒|客棧|旅籠|店家/], ['market', /./]];
  function evPic(e, cn) { var t = e[0], k = EVK.filter(function (q) { return q[1].test(t); })[0]; if (k[0] === 'market') k = EVK.filter(function (q) { return q[1].test(e[5]); })[0]; return '<img src="../assets/art2/bg/ev_' + (cn ? 'cn' : 'jp') + '_' + k[0] + '.webp" alt="" style="display:block;width:100%;max-height:34vh;object-fit:cover;border-radius:8px;margin:6px 0">'; }
  /* 名城探訪（手遊元素）：第一次走進各國主城，看一眼城、聽一句傳聞，得一份見識 */
  var MJ = { 農業: ['軍糧 +30', function (s) { s.flags.food = (s.flags.food || 0) + 30; }], 商業: ['金錢 +40 貫', function (s) { s.gold += 40; }], 治安: ['魅力 +1', function (s) { up(s, '魅力'); }], 兵力: ['武力 +1', function (s) { up(s, '武力'); }], 城防: ['統御 +1', function (s) { up(s, '統御'); }], 名望: ['名望 +1', function (s) { s.stats.名望 = Math.min(100, (s.stats.名望 || 0) + 1); }] };
  function up(s, k) { if (s.abil) s.abil[k] = Math.min(100, (s.abil[k] || 0) + 1); }
  function meijo() {
    var s = G.state, k = s.flags.kuni || 0, q = kuni(), c = D.castle && D.castle[k], f = s.flags.mj || (s.flags.mj = {}), r = c && MJ[c[1]]; if (!q || !r || f[k] || s.flags.pos) return false;
    f[k] = 1; teBusy = true; r[1](s); var n = Object.keys(f).length, all = Object.keys(D.castle).length; G._pushLog('【名城】初訪' + q.castle + '：' + r[0] + '（' + n + '／' + all + '）');
    V7SanCamp.card('<h2>名城探訪　' + esc(q.castle) + '</h2><p style="font-size:18px;line-height:1.9">' + esc(c[0]) + '</p><p style="line-height:1.8">當地人說：「' + esc(c[2].replace(/^[「『]|[」』]$/g, '')) + '」</p><p>' + r[0] + '　已訪 ' + n + '／' + all + ' 城</p>', ['記在心裡']).then(function () { teBusy = false; R(); }, function () { teBusy = false; });
    return true;
  }
  function happen(force) {
    var s = G && G.state; if (!D || !window.V7SanCamp || !idle(s) || window.V7Honbun && V7Honbun.busy) return false; if (!force && meijo()) return true; if (!force && window.V7Honbun && V7Honbun.happen()) return true;
    var m = s.year * 12 + s.month; if (s.flags.tem == null || m < s.flags.tem) { s.flags.tem = m; if (!force) return false; }
    if (!force && m - s.flags.tem < 2) return false;
    var i = pick(s); if (i < 0) return false; var cn = kuni().land === 'cn', e = (cn ? D.tec : D.tej)[i];
    teBusy = true; s.flags.tem = m; s.flags.teu[(cn ? 'c' : 'j') + i] = 1;
    function sign(n) { return (n > 0 ? '+' : '') + n; }
    V7SanCamp.card('<h2>' + esc(e[0]) + '</h2>' + evPic(e, cn) + '<p style="font-size:18px;line-height:1.9">' + esc(e[5]) + '</p>', e[6]).then(function (c) {
      var g = Math.max(e[8][c][0], -s.gold), f = e[8][c][1], st = s.stats || (s.stats = {}); s.gold += g; st.名望 = Math.max(0, Math.min(100, (st.名望 || 0) + f));
      var got = [g ? '金錢 ' + sign(g) + ' 貫' : '', f ? '名望 ' + sign(f) : ''].filter(Boolean).join('　');
      G._pushLog('【町事】' + e[0] + (got ? '：' + got : ''));
      return V7SanCamp.card('<h2>' + esc(e[0]) + '</h2><p style="font-size:18px;line-height:1.9">' + esc(e[7][c]) + '</p><p>' + got + '</p>', ['繼續']);
    }).then(function () { teBusy = false; R(); }, function (x) { teBusy = false; console.error('v7 sg', x); });
    return true;
  }
  function name(id) { return (G.getCharacterById(id) || {}).name || id; }
  function bio(id) {
    var b = D && D.bio[id]; if (!b) return null; var L = [b.t];
    var kin = [['父', b.f], ['母', b.m], ['配偶', b.s]].filter(function (k) { return k[1]; }).map(function (k) { return k[0] + ' ' + k[1]; }); if (kin.length) L.push(kin.join('　'));
    b.r.forEach(function (h) { L.push(h[0] + ' 年　' + h[1] + '・' + h[2] + '（' + h[3] + '）'); });
    var rel = D.rel.filter(function (r) { return r[0] === id || r[1] === id; }).slice(0, 4).map(function (r) { return r[2] + '・' + name(r[0] === id ? r[1] : r[0]) + '：' + r[3]; });
    return L.concat(rel).join('\n');
  }
  function kuni() { var s = G.state, q = window.V7Kuni && V7Kuni.K.by[s.flags.kuni || 0]; return q || null; }
  /* 町民的話：日本的町講當地傳說，中原的町說三國舊事（依年代一段段往下說） */
  function tale() {
    var s = G.state, q = kuni(); if (!D || !q) return null;
    if (q.land === 'cn') { if (!D.ev.length) return null; return { n: '聽說書', d: '說書人講三國舊事', f: function () { var i = (s.flags.shuo || 0) % D.ev.length, e = D.ev[i]; s.flags.shuo = i + 1; return '話說 ' + e[0] + ' 年，' + e[1] + '。' + e[3] + (e[4] === '演義' ? '（這一段是演義）' : ''); } }; }
    var L = D.folk[q.n]; if (!L) return null;
    return { n: '聽傳說', d: q.n + '自古流傳的故事', f: function () { var i = (s.flags.densetsu || 0) % L.length; s.flags.densetsu = i + 1; return '【' + L[i][0] + '】' + L[i][1]; } };
  }
  /* 歷史天候：走到那年那月、人又在那一國，記一筆 */
  function weather() {
    var s = G && G.state, q = s && D && kuni(); if (!q) return;
    D.clim.forEach(function (c, i) {
      if (c[0] !== s.year || c[1] !== s.month || c[2] !== q.n) return; var f = s.flags.clim || (s.flags.clim = {}); if (f[i]) return; f[i] = 1;
      G._pushLog('【天候】' + c[0] + ' 年 ' + c[1] + ' 月，' + c[2] + '：' + c[4]);
    });
  }
  function talk(id) { return D && D.talk && D.talk[id] || null; }
  window.V7Sg = { talk: talk, happen: happen, bio: bio, tale: tale, gossip: gossip, get data() { return D; }, init: function (game, render) { G = game; R = render; if (D) sagas(); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { weather(); setTimeout(function () { try { happen(); } catch (e) { console.error('v7 sg', e); } }, 1200); } catch (e) { console.error('v7 sg', e); } }; } };
})();
