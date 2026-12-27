/* v8.17 開局身家：主角開局就帶著合乎出身的武器與防具；名將帶著自己的名器。別人的名器不在店裡賣，交情深了本人會相贈。
 * 名器的主人寫在 data/items.json 的 owner；flags.kitG = { 裝備編號: 1 } 已經問過贈與的。 */
(function () {
  'use strict';
  var G, R;
  function items() { return G.data.items || []; }
  function it(id) { return items().filter(function (x) { return x.id === id; })[0]; }
  function cnHere(s) { var k = s.flags && s.flags.kuni; return !!(V7Kuni.K && k != null && (V7Kuni.K.by[k] || {}).land === 'cn'); }
  function put(s, id) { var x = it(id), sl; if (!x) return; sl = x['部位']; s.inventory = s.inventory || []; if (s.inventory.indexOf(id) < 0) s.inventory.push(id); s.equipped = s.equipped || {}; s.equipped[sl] = id; }
  function start(s, c) {
    var sk = s.skills || {}, cn = c ? c.world === '三國' : cnHere(s), b = [['武藝', sk.武藝 || 0], ['弓術', sk.弓術 || 0], ['砲術', cn ? 0 : sk.砲術 || 0], ['忍術', (sk.忍術 || 0) + 3]].sort(function (a, b) { return b[1] - a[1]; })[0][0], hi = c && c.武力 >= 75, own = c ? items().filter(function (x) { return x.owner === c.id; }) : [];
    var yr = c && V7Era.on(s) && c.world !== '三國' ? V7Era.age(s, c.id) : null, kid = yr != null && yr >= 3 && yr < 15, big = s.abil && s.abil.統御 > 50;
    put(s, b === '弓術' ? (cn ? 'eq_065' : 'eq_003') : b === '砲術' ? 'eq_004' : b === '忍術' ? 'eq_061' : hi && (cn || c.槍) ? (cn ? 'eq_064' : 'eq_002') : cn ? 'eq_063' : 'eq_001');
    put(s, cn ? (big ? 'eq_067' : 'eq_066') : big ? 'eq_028' : 'eq_027'); if (kid && own.length) s.flags.kitO = 1; else own.forEach(function (x) { put(s, x.id); });
  }
  /* 店裡賣不賣：名器不賣；中原的店賣中原的東西 */
  function sold(s, id) { var x = it(id); if (!x) return true; if (x.owner) return false; var cn = cnHere(s), n = +String(id).slice(3); if (x.land) return (x.land === 'cn') === cn; return !cn || n > 44 && n < 61; }
  function month(s) {
    if (s.flags.kitO && V7Hero.cid() && V7Era.age(s, V7Hero.cid()) >= 15) { delete s.flags.kitO; var O = items().filter(function (x) { return x.owner === V7Hero.cid(); }); O.forEach(function (x) { put(s, x.id); }); if (O[0]) { G._pushLog('【元服】得到「' + O[0].name + '」。'); setTimeout(function () { V7Roads.tell('元服', '前髮剃了，名字也換了大人的。長輩把「' + O[0].name + '」遞過來時，用的是雙手。', V7Hero.img()); }, 60); } }
    if (!V7Kuni.K || Math.random() > 0.35) return; var g = s.flags.kitG || (s.flags.kitG = {}), me = V7Hero.cid(), L = items().filter(function (x) { return x.owner && x.owner !== me && !g[x.id] && (s.affinity || {})[x.owner] >= 85 && (s.inventory || []).indexOf(x.id) < 0 && G.getCharacterById(x.owner); }), x = L[0]; if (!x) return; g[x.id] = 1; s.inventory.push(x.id); var n = G.getCharacterById(x.owner).name;
    G._pushLog('【贈物】' + n + '把「' + x.name + '」送給了你。'); setTimeout(function () { V7Roads.tell(n + '的禮物', n + '把一個長布包放在你面前，自己先別開了臉。「' + (x['部位'] === '武器' ? '掛在牆上，它會生鏽。給你用，它才高興。' : '放在我這裡，也只是占地方。拿去吧。') + '」得到「' + x.name + '」，可在自宅換上。', V7Axis.face(x.owner)); }, 60);
  }
  function init(g, r) {
    G = g; R = r; var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function (n) { var o = am.apply(this, arguments); try { if (this.state && this.state.flags) month(this.state); } catch (e) { console.error('v7 kit', e); } return o; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
  }
  window.V7Kit = { init: init, start: start, sold: sold, _dbg: { month: month } };
})();
