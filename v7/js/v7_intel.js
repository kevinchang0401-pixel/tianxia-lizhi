(function () {
  'use strict';
  var G, R, busy = false, openBox = null, mono = null;
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function flags(s) { if (!s.flags) s.flags = {}; return s.flags; }
  function state(s) { var f = flags(s); if (!f.intel) f.intel = { K: {}, go: [] }; if (!f.intel.K) f.intel.K = {}; if (!f.intel.go) f.intel.go = []; return f.intel; }
  function month(s) { return s.year * 12 + s.month; }
  function K() { return window.V7Kuni && V7Kuni.K; }
  function node(k) { return K() && K().by[k]; }
  function name(k) { var q = node(k); return q ? q.n : String(k); }
  function owner(s, k) { try { return V7Kuni.owner(s, +k); } catch (e) { return null; } }
  function mine(s, k) { var o = owner(s, k), f = V7Kuni.myFac(s); return o === -1 || f != null && o === f; }
  /* 鍵：'kuni:國號' 或 'yokai:國-國'（妖魔以牠盤據的街道為準，清單重排也不會認錯） */
  function yk(z) { return 'yokai:' + Math.min(z[2], z[3]) + '-' + Math.max(z[2], z[3]); }
  function yokaiAt(i) { return ((window.V7Map && V7Map.yokai) || [])[+i]; }
  function kind(z) { return hash(yk(z)) % 5; }
  function keyOf(sel) { var p = String(sel).split(':'); if (p[0] === 'yokai') { var z = yokaiAt(p[1]); return z ? yk(z) : null; } return p[0] === 'sp' ? 'kuni:' + p[2] : 'kuni:' + p[1]; }
  function places(key) { return key.split(':')[1].split('-').map(Number); }
  function title(key) { return key.indexOf('yokai:') === 0 ? places(key).map(name).join('、') + '之間的妖魔' : name(places(key)[0]); }
  function known(s, key) {
    if ((state(s).K[key] || 0) > month(s)) return true; if (key.indexOf('yokai:') === 0) return false;
    var k = places(key)[0], ally = (s.flags.dipl || {}).ally || {}; return mine(s, k) || !!ally[owner(s, k)] || (+s.flags.kuni || 0) === k;
  }
  function put(s, key) { state(s).K[key] = month(s) + 3; }
  function learn(s, k) { if (s && k != null) put(s, 'kuni:' + k); }
  function hash(t) { var h = 17, i; t = String(t); for (i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1000003; return h; }
  function estimate(s, k, label, lo, hi) { return lo + hash(k + ':' + month(s) + ':' + label) % (hi - lo + 1); } // 他國的錢糧：同一個月內不變
  function near(s, key) { var h = +s.flags.kuni || 0; return places(key).some(function (k) { return h === k || V7Kuni.neighbors(h).indexOf(k) >= 0; }); }
  function domOf(s, k) { return owner(s, k) === -1 ? (s.flags.dom || {})[k] : null; }
  function men(s, k) { // 與出兵時的敵兵同一條算式（v7_campaign.js）；自己的領地看實際兵數
    var f = owner(s, k), d = domOf(s, k); if (d) return Math.round(d.t || 0);
    var lands = K().kuni.filter(function (q) { return owner(s, q.i) === f; }).length, n = Math.max(2, Math.min(5, 2 + Math.floor(lands / 2) + (V7Kuni.capital(s, f) === k ? 1 : 0)));
    return Math.round((550 + Math.min(n, V7Kuni.troops(s, k, 8, f).length) * 230 + Math.min(900, lands * 70)) * (1 + (window.V7Walk ? V7Walk.def(s, k) : 0)) / 10) * 10;
  }
  function rough(n) { return n < 1000 ? '數百' : n < 3000 ? '千餘' : n < 10000 ? '數千' : '上萬'; }
  function people(s, k) { return V7Kuni.garrison(s, k, 99, owner(s, k)).filter(function (c) { return V7Kuni.kuniOf(c) === k && V7Kuni.affil(c) === owner(s, k); }); }
  function detail(s, k) {
    var q = node(k), f = owner(s, k), L = people(s, k), lordId = V7Kuni.lordOf(f), head = L.filter(function (c) { return c.id === lordId; })[0] || L.slice().sort(function (a, b) { return (b.統御 || 0) - (a.統御 || 0); })[0], d = domOf(s, k), n = men(s, k), def = window.V7Walk ? Math.round(V7Walk.def(s, k) * 100) : 0;
    var bes = V7Roads.arms(s).some(function (a) { return +a.b === k && a.d >= a.n; }), h = '<div>';
    if (head) h += '<b>' + (head.id === lordId ? '城主' : '城代') + '：</b>' + esc(head.name) + '<br>';
    h += '<b>兵力：</b>' + n + ' 人　守備 ' + (def >= 0 ? '+' : '') + def + '%' + (bes ? '　<b style="color:#ff8d7a">正被圍攻</b>' : '') + '<br>';
    h += d ? '農業 ' + d.a + '・商業 ' + d.c + '・治安 ' + d.o + '%<br>' : '<b>兵糧：</b>約 ' + estimate(s, k, 'food', 20, 90) + ' 日　<b>金錢：</b>約 ' + estimate(s, k, 'gold', 300, 2400) + ' 貫<br>';
    h += '<b>物價：</b>' + [k, k + 1000].map(function (g) { return esc(V7Roads.goods(g)) + ' ' + V7Roads._dbg.buyP(s, g) + ' 貫'; }).join('、') + '（每擔）</div>';
    h += '<div style="margin-top:6px"><b>在城人物</b>（' + L.length + ' 人）</div><div style="display:flex;flex-wrap:wrap;gap:6px">' + L.slice(0, 12).map(function (c) {
      return '<details style="width:76px;text-align:center"><summary style="list-style:none;cursor:pointer">' + V7Pic.face(V7Axis.face(c.id), 52, 60) + '<br>' + esc(c.name) + '</summary><small>' + ['統御', '武力', '智力', '政治', '外交', '魅力'].map(function (a) { return a + ' ' + (c[a] || 0); }).join('<br>') + '</small></details>'; }).join('') + (L.length ? '' : '<small>只有無名的守兵。</small>') + '</div>';
    return h;
  }
  var YN = ['野狐', '小鬼', '怨靈', '竹精', '天狗'];
  function html(s, sel) {
    var key = s && sel && keyOf(sel); if (!key) return ''; var t = String(sel).split(':')[0], k = places(key)[0], ok = known(s, key), h = '<div style="margin-top:8px;padding-top:6px;border-top:1px solid #a9843f">';
    if (t === 'yokai') { var z = yokaiAt(String(sel).split(':')[1]), m = (mono || [])[hash(key) % Math.max(1, (mono || []).length)];
      h += ok ? '<b>' + YN[kind(z)] + '</b>，成群 2～4 隻<br>每隻體力約 80、攻擊約 18' + (m ? '<br>習性：' + esc(m[3]) : '') + '<br>盤據：' + esc(title(key)) + '<br>討伐可得：謝禮 60 貫、名望 +3' : '妖氣，來歷不明。須探查才知道是什麼。';
    } else if (t === 'sp') h += ok ? '<b>' + esc(name(k)) + '</b>的守兵約 ' + men(s, k) + ' 人，在地人物 ' + people(s, k).length + ' 人。<br>物價：' + [k, k + 1000].map(function (g) { return esc(V7Roads.goods(g)) + ' ' + V7Roads._dbg.buyP(s, g) + ' 貫'; }).join('、') : '這一帶的底細不明，須探查' + esc(name(k)) + '。';
    else h += ok ? detail(s, k) : '兵力：' + rough(men(s, k)) + '　在城人物：' + (people(s, k).length > 9 ? '十人以上' : people(s, k).length ? '似有數人' : '沒聽說有名將') + '<br>兵糧、金錢、物價、人物：不明，須探查。';
    if (!ok) { var go = state(s).go.filter(function (x) { return x.k === key; })[0], lock = s.pendingEventId || s.ending || busy, w1 = !near(s, key) ? '須在當地或相鄰的國' : '', w2 = go ? '已派人探查，還要 ' + go.d + ' 天' : s.gold < 30 ? '金錢不足' : !retainer(s) ? '沒有可派的家臣' : !days(s, k) ? '到不了那裡' : '';
      h += '<br><button class="btn-primary" data-vi="self"' + (lock || w1 ? ' disabled' : '') + '>親自探查（3 天）</button> <button class="btn-primary" data-vi="send"' + (lock || w2 ? ' disabled' : '') + '>派人探查（30 貫）</button>' + (w1 || w2 ? '<br><small>' + [w1 && '親自：' + w1, w2 && '派人：' + w2].filter(Boolean).map(esc).join('　') + '</small>' : ''); }
    return h + '</div>';
  }
  function days(s, k) { var h = +s.flags.kuni || 0, r = V7Map.route(h, k), n = 0, i; if (h === k) return 2; for (i = 1; i < r.length; i++) n += V7Roads.legDays(r[i - 1], r[i]); return n * 2; }
  function retainer(s) {
    var L = ((s.flags.ret || {}).list || []).filter(function (x) { return G.getCharacterById(x.id) && !state(s).go.some(function (g) { return g.c === x.id; }); });
    return L.sort(function (a, b) { return (G.getCharacterById(b.id).智力 || 0) - (G.getCharacterById(a.id).智力 || 0); })[0];
  }
  function fail(s, key) { var f = key.indexOf('kuni:') === 0 ? owner(s, places(key)[0]) : null, d = s.flags.dipl; if (d && d.rel && f != null && f >= 0) d.rel[f] = Math.max(-100, (d.rel[f] || 0) - 2); return f != null && f >= 0; }
  function report(s, key, who, wit) { var ok = Math.random() * 100 < 35 + wit * 0.6; if (ok) put(s, key); V7Hyojo.toast(ok ? who + '摸清了' + title(key) + '的底細。' : who + '沒探到要緊的事' + (fail(s, key) ? '，還驚動了對方，關係 −2。' : '。')); }
  function act(s, sel, a) {
    var key = keyOf(sel); if (!key || busy || known(s, key)) return;
    if (a === 'send') { var r = retainer(s), n = days(s, places(key)[0]); if (!r || !n || s.gold < 30 || state(s).go.some(function (x) { return x.k === key; })) return; s.gold -= 30; state(s).go.push({ c: r.id, k: key, d: n }); V7Hyojo.toast(G.getCharacterById(r.id).name + '出發探查，約 ' + n + ' 天後回報。'); }
    else if (near(s, key)) { busy = true; try { G.advanceDays(3); } finally { busy = false; } s = G.state; report(s, key, '你', (s.abil || {}).智力 || 40); } else return;
    R(); V7Map.open(a === 'self' && key.indexOf('yokai:') === 0 && !yokaiAt(String(sel).split(':')[1]) ? null : sel);
  }
  function bind(box, sel) { if (!box) return; box.querySelectorAll('[data-vi]').forEach(function (b) { b.onclick = function () { act(G.state, sel, b.dataset.vi); }; }); }
  function tick(s) {
    if (!s || !s.flags || !s.flags.intel) return; var I = state(s), back = [];
    I.go = I.go.filter(function (x) { if (--x.d > 0) return true; back.push(x); return false; });
    back.forEach(function (x) { var c = G.getCharacterById(x.c); report(s, x.k, c ? c.name : '家臣', c ? c.智力 || 40 : 40); });
  }
  function open() {
    var s = G && G.state; if (!s) return;
    close(); var ov = document.createElement('div'); ov.id = 'vi-ov'; ov.style.cssText = 'position:fixed;inset:0;z-index:8800;background:#000b;overflow:auto;padding:12px;box-sizing:border-box;color:#f4ead6';
    var I = state(s), rows = Object.keys(I.K).filter(function (k) { return I.K[k] > month(s); }).map(function (k) { return '<button class="btn-primary" style="margin:3px" data-vik="' + esc(k) + '">' + esc(title(k)) + '（已探查）</button>'; });
    I.go.forEach(function (x) { rows.push('<div>' + esc(title(x.k)) + ' 探查中，還有 ' + x.d + ' 天</div>'); });
    ov.innerHTML = '<div style="max-width:520px;margin:auto;background:#241d16;border:2px solid #a9843f;border-radius:10px;padding:14px;overflow-wrap:anywhere"><button data-vic style="float:right">關閉</button><h2>情報帳</h2>' + (rows.length ? rows.join('') : '<p>尚無情報。</p>') + '</div>';
    document.body.appendChild(ov); openBox = ov; ov.querySelector('[data-vic]').onclick = close;
    ov.querySelectorAll('[data-vik]').forEach(function (b) { b.onclick = function () { close(); if (window.V7Town) { var m = document.getElementById('sc-t-map'); if (m) m.click(); setTimeout(function () { V7Map.open(/^yokai:/.test(b.dataset.vik) ? null : b.dataset.vik); }, 200); } }; });
  }
  function close() { if (openBox && openBox.parentNode) openBox.parentNode.removeChild(openBox); openBox = null; }
  function init(game, render) {
    G = game; R = render || function () {};
    if (!mono) fetch('./data/v7_fudo.json').then(function (r) { return r.json(); }).then(function (j) { mono = j.mono || []; }).catch(function () {});
  }
  window.V7Intel = { init: init, html: html, bind: bind, open: open, close: close, learn: learn, kind: kind, tick: tick, get busy() { return busy || !!openBox; } };
})();
