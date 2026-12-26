/* v7.90 中原用語：遊戲內部的兵種、城門一律用同一組鍵值，畫面在中原時才換成三國說法。
 * V7Term.on() 現在是否在中原；V7Term.t(字串)；V7Term.fix(元素) 把元素裡的文字換掉（<select> 的值不變）；V7Term.img(路徑) 換成中原版背景與人物。 */
(function () {
  'use strict';
  var L = [['劉備隊', '劉備隊'], ['普請新田', '開墾新田'], ['開設樂市', '開設市集'], ['樂市', '市集'], ['守將切腹', '守將自盡'], ['騎馬鐵砲', '弓騎'], ['鐵砲隊', '連弩隊'], ['鐵砲舖', '弩坊'], ['鐵砲', '連弩'], ['大筒', '霹靂車'], ['砲擊', '投石'], ['砲轟', '投石'], ['三段擊', '連弩齊發'], ['砲匠', '弩匠'], ['足輕大將', '校尉'], ['足輕', '步卒'], ['騎馬突擊', '鐵騎突擊'], ['槍衾', '長槍陣'],
    ['忍者', '斥候'], ['影縫', '夜襲'], ['浪人兵', '鄉勇'], ['浪人', '游俠'], ['大手門', '外城門'], ['搦手門', '側門'], ['三之丸門', '羅城門'], ['二之丸門', '甕城門'], ['本丸門', '內城門'], ['本丸', '內城'], ['城下町', '城內'], ['備隊', '部曲'], ['軍團長', '主將'], ['天守', '城樓'],
    ['荷馱隊', '輜重隊'], ['荷馱', '輜重'], ['采配', '號令'], ['要所', '要地'], ['關船', '艨艟'], ['安宅船', '樓船'], ['鐵甲船', '鬥艦'], ['道祖神石像', '界石'], ['木札', '符傳'], ['村役', '亭長'], ['總大將', '主帥']];
  var RE = new RegExp(L.map(function (x) { return x[0]; }).join('|'), 'g'), M = {}; L.forEach(function (x) { M[x[0]] = x[1]; });
  function on() { var K = window.V7Kuni && V7Kuni.K, s = window.V7Map && V7Map.state && V7Map.state(), C = s && s.flags && s.flags.camp, q = C && K && K.by[C.k] || window.V7Map && V7Map.kuni && V7Map.kuni(); return !!(q && q.land === 'cn'); }
  function t(x, force) { return x && (force || on()) ? String(x).replace(RE, function (k) { return M[k]; }) : x; }
  function fix(el, force) {
    if (!el || !(force || on())) return el; var w = document.createTreeWalker(el, 4), n;
    while ((n = w.nextNode())) { var v = n.nodeValue.replace(RE, function (k) { return M[k]; }); if (v === n.nodeValue) continue; var p = n.parentNode; if (p && p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', p.value); n.nodeValue = v; }
    return el;
  }
  function img(u) { return u && on() ? String(u).replace(/_jp(\.webp)/, '_cn$1').replace(/_sengoku(\.webp)/, '_sanguo$1') : u; }
  window.V7Term = { on: on, t: t, fix: fix, img: img };
})();
