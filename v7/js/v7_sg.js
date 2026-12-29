/* v8.46 三國生平、人物關係、說書、人生劇情，各國傳說、町民閒話與歷史天候。資料由 tools/sg_data.py 產生（data/v7_sg.json）。 */
(function () {
  'use strict';
  var D = null, G, R;
  fetch('./data/v7_sg.json?v=847').then(function (r) { return r.json(); }).then(function (j) { D = j; sagas(); }).catch(function (e) { console.warn('v7 sg', e); });
  /* 三國八位主角的一生（CMD-286）：原年代的間隔照搬到遊戲年上，從 1560 年起算 */
  function bgOf(t) { return /夜/.test(t) ? 'work_cn_night' : /江|水|舟|赤壁|津/.test(t) ? 'work_cn_sea' : /朝|帝|王|詔|拜|相/.test(t) ? 'work_cn_court' : /戰|破|攻|圍|伐|征/.test(t) ? 'work_cn_fort' : /城|都/.test(t) ? 'work_cn_street' : 'work_cn_village'; }
  function sagas() {
    if (!window.V7Saga) return;
    Object.keys(D.story || {}).forEach(function (id) {
      var L = D.story[id].slice().sort(function (a, b) { return a[0] - b[0]; }), first = L[0][0];
      V7Saga.add(id, L.map(function (x, i) {
        var y = 1560 + x[0] - first;
        return { id: id + '_' + i, t: x[1], y: [y, 1, y + 8, 12], k: null, bg: bgOf(x[1]), go: async function (a) {
          await a.say('', x[2] + '。' + x[3]); var c = await a.ask(x[4]); await a.say('', x[5][c]); a.fame(3); return c === 0 ? 'a' : c;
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
  window.V7Sg = { bio: bio, tale: tale, gossip: gossip, get data() { return D; }, init: function (game, render) { G = game; R = render; if (D) sagas(); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { weather(); } catch (e) { console.error('v7 sg', e); } }; } };
})();
