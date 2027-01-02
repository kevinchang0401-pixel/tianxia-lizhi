/* v8.52 支城守將與求道本行事件。資料由 tools/honbun_data.py 產生：
 * data/v7_shijo.json { 國號（第二座加 u）: [[起年, 迄年, 人物 id]…] }；data/v7_craft.json [[行當, 名, 地點, 內文, [[選項, {效果}, 結果]…], 要靠海]…]。
 * 守將：那一年史實守這座城、而且現在還活著、還跟著城主那一家的人；歷史走偏了，就由最近一任留守，都不符合才照原本的規則找人。
 * 本行事件：劍豪、茶人開局，或技藝練到一定程度的人，在日本的町裡走動時遇上，最快兩個月一件，不重來。狀態 flags.hb = { m:上次的月, u:{編號:1} }。 */
(function () {
  'use strict';
  var G, R, S = {}, E = [], busy = false;
  function get(f, ok) { fetch('./data/' + f).then(function (r) { return r.json(); }).then(ok).catch(function (e) { console.warn('v7 honbun', f, e); }); }
  get('v7_shijo.json', function (j) { S = j; }); get('v7_craft.json', function (j) { E = j; });
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- 支城守將 ---------- */
  function keeper(s, k, n) {
    var L = S[k + (+n === 2 ? 'u' : '')], f = V7Kuni.owner(s, k), i, c; if (!L || f == null || f < 0) return null;
    for (i = L.length - 1; i >= 0; i--) {
      if (L[i][0] > s.year) continue; c = G.getCharacterById(L[i][2]);
      if (!c || (s.flags.dead || {})[c.id] || V7Era.off(s)[c.id] || V7Kuni.taken(s, c.id) || V7Kuni.affil(c) !== f) continue;
      if (V7Kuni.lordFac(c.id) != null) continue; // 家主不守支城：在這裡被擒會牽動整家存亡
      return c;
    }
    return null;
  }

  /* ---------- 本行事件 ---------- */
  var JOB = { ken: '劍豪', tea: '茶人', med: '醫者', smith: '鍛冶' };
  function jobs(s) { // 現在算哪些行當；有主家或走別的生涯的人，要那門技藝夠深才會被找上
    var k = s.skills || {}, o = {}, free = !(s.career && s.career.rankLevel >= 1), m = s.flags.michi;
    if (m === 'ken' || (k.武藝 || 0) >= (free ? 50 : 75)) o.ken = 1; if (m === 'tea' || (k.茶道 || 0) >= (free ? 35 : 60)) o.tea = 1;
    if ((k.醫術 || 0) >= (free ? 20 : 45)) o.med = 1; if ((k.鍛冶 || 0) >= (free ? 20 : 45)) o.smith = 1; return o;
  }
  function pick(s) {
    var q = V7Kuni.K.by[s.flags.kuni || 0], J = jobs(s), u = (s.flags.hb || {}).u || {}; if (!q || q.land === 'cn') return -1;
    var sea = V7Map.coast ? V7Map.coast(q.i) : !/山地/.test(q.ter) && [8, 11].indexOf(q.i) < 0, L = []; E.forEach(function (e, i) { if (J[e[0]] && !u[i] && (!e[5] || sea)) L.push(i); });
    var own = L.filter(function (i) { return E[i][0] === s.flags.michi; }); if (own.length) L = own; return L.length ? L[Math.floor(Math.random() * L.length)] : -1;
  }
  function sign(n) { return (n > 0 ? '+' : '') + n; }
  function apply(s, g) { // 回傳實際變化的文字
    var t = []; Object.keys(g).forEach(function (z) {
      var a = z.split(':'), v = g[z], k = a[1], b;
      if (a[0] === 'sk') { s.skills = s.skills || {}; b = s.skills[k] || 0; s.skills[k] = cl(b + v, 0, 100); if (s.skills[k] !== b) t.push(k + ' ' + sign(s.skills[k] - b)); }
      else if (a[0] === 'ab') { if (!s.abil || s.abil[k] == null) return; b = s.abil[k]; s.abil[k] = cl(b + v, 0, 100); if (s.abil[k] !== b) t.push(k + ' ' + sign(s.abil[k] - b)); }
      else if (a[0] === 'gold') { v = Math.max(v, -s.gold); s.gold += v; if (v) t.push('金錢 ' + sign(v) + ' 貫'); }
      else if (a[0] === 'vit') { b = V7Life.vit(s); V7Life.tire(s, -v); v = V7Life.vit(s) - b; if (v) t.push('體力 ' + sign(v)); }
      else if (a[0] === 'fame') { b = s.stats.名望 || 0; s.stats.名望 = cl(b + v, 0, 100); if (s.stats.名望 !== b) t.push('名望 ' + sign(s.stats.名望 - b)); }
      else if (a[0] === 'inf') { var D = s.flags.dipl; if (D) { b = D.infamy || 0; D.infamy = Math.max(0, b + v); if (D.infamy !== b) t.push('惡名 ' + sign(D.infamy - b)); } }
      else if (a[0] === 'aff') { // 人脈：先算這一國裡認識的人，一個都不認識就結識一位
        var L = V7Kuni.garrison(s, s.flags.kuni || 0, 12).filter(function (c) { return V7Kuni.kuniOf(c) === (s.flags.kuni || 0) && c.id !== V7Hero.cid(); }), c = L.filter(function (x) { return (s.affinity || {})[x.id] > 0; })[0] || L[0]; if (!c) return;
        s.affinity = s.affinity || {}; b = s.affinity[c.id] || 0; s.affinity[c.id] = cl(b + v, 0, 100); if (s.affinity[c.id] !== b) t.push(c.name + '好感 ' + sign(s.affinity[c.id] - b)); }
    }); return t.join('　');
  }
  var PIC = { ken: 'bg_dojo_jp', tea: 'bg_teahouse_jp', med: 'ev_jp_farm', smith: 'ev_jp_workshop' }, AT = { 港町: 'ev_jp_port', 渡口: 'ev_jp_port', 農村: 'ev_jp_farm', 市集: 'ev_jp_market', 神社: 'ev_jp_temple', 山寺: 'ev_jp_temple', 酒肆: 'ev_jp_teahouse', 宿場: 'ev_jp_teahouse' };
  function happen(force) { // 由 v7_sg.js 在町裡空閒時呼叫，傳回 true 表示這次由本行事件出場
    var s = G && G.state; if (busy || !s || !E.length || !window.V7SanCamp) return false; var h = s.flags.hb || (s.flags.hb = { m: s.year * 12 + s.month, u: {} }), m = s.year * 12 + s.month; if (!force && m - h.m < 2) return false;
    var i = pick(s); if (i < 0) return false; var e = E[i], pic = '<img src="../assets/art2/bg/' + (AT[e[2]] || PIC[e[0]]) + '.webp" alt="" style="display:block;width:100%;max-height:34vh;object-fit:cover;border-radius:8px;margin:6px 0">', hd = '<h2>' + esc(e[1]) + '</h2>'; busy = true; h.m = m; h.u[i] = 1;
    V7SanCamp.card(hd + '<small>' + JOB[e[0]] + '的本行・' + esc(e[2]) + '</small>' + pic + '<p style="font-size:18px;line-height:1.9">' + esc(e[3]) + '</p>', e[4].map(function (o) { return o[0] + (o[1].gold < 0 ? '（' + Math.min(-o[1].gold, s.gold) + ' 貫）' : ''); })).then(function (c) {
      var o = e[4][c], got = apply(s, o[1]); G._pushLog('【本行】' + e[1] + '：' + o[0] + (got ? '（' + got + '）' : ''));
      return V7SanCamp.card(hd + '<p style="font-size:18px;line-height:1.9">' + esc(o[2] || '你照自己的想法做了，旁人都看在眼裡。') + '</p><p>' + esc(got) + '</p>', ['繼續']);
    }).then(function () { busy = false; R(); }, function (x) { busy = false; console.error('v7 honbun', x); });
    return true;
  }
  window.V7Honbun = { keeper: keeper, happen: happen, get busy() { return busy; }, init: function (g, r) { G = g; R = r; }, _dbg: { get G() { return G; }, jobs: jobs, pick: pick, apply: apply, get E() { return E; }, get S() { return S; } } };
})();
