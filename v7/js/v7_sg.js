/* v8.46 三國生平、人物關係、說書，各國傳說與歷史天候。資料由 tools/sg_data.py 產生（data/v7_sg.json）。 */
(function () {
  'use strict';
  var D = null, G, R;
  fetch('./data/v7_sg.json?v=846').then(function (r) { return r.json(); }).then(function (j) { D = j; }).catch(function (e) { console.warn('v7 sg', e); });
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
  window.V7Sg = { bio: bio, tale: tale, get data() { return D; }, init: function (game, render) { G = game; R = render; var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { weather(); } catch (e) { console.error('v7 sg', e); } }; } };
})();
