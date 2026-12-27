/* v8.02 看診與鍛冶：醫者斷症開方（成敗看醫術與智力）、到外地出診；鍛冶師煉玉鋼、接名將的訂製。
 * 沒有自己的診療所、鍛冶場也能做（借醫館、鍛冶屋的地方，要付租金）。規則類別對照《太閤立志傳Ⅴ》的公開說明；文字、數值、程式皆自寫。
 * 狀態：flags.wz={ill:{d 病,n 已看出的病徵數,s 病徵順序}, call:{id,k,due,ill}, callM 上次有人來請的月, steel 玉鋼, ord:{id,t 種類,q 要求,pay,due}, ordM, cure 治好人數, made 打好件數} */
(function () {
  'use strict';
  var G, R, msg = {}, keep = 0, on = 0;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function absM(s) { return s.year * 12 + s.month; }
  function K() { return V7Kuni.K; }
  function here(s) { var k = s.flags.kuni; return k == null || !K().by[k] ? 0 : k; }
  function kn(k) { return K().by[k].n + (K().by[k].land === 'cn' ? '' : '國'); }
  function sk(s, k) { return (s.skills && s.skills[k]) || 0; }
  function up(s, k, n) { s.skills[k] = cl(sk(s, k) + n, 0, 100); }
  function fame(s, n) { s.stats.名望 = cl(s.stats.名望 + n, 0, 100); }
  function aff(s, id, n) { s.affinity[id] = cl((s.affinity[id] || 0) + n, 0, 100); }
  function chr(id) { return G.getCharacterById(id); }
  function wz(s) { return s.flags.wz || (s.flags.wz = { steel: 0, cure: 0, made: 0 }); }
  function own(s, w) { var H = s.flags.house; return H && H.w === w && H.k === here(s) ? H : null; }
  function free() { var s = G.state; return s && !s.pendingEventId && !s.ending && !on; }
  function feat(id, n, path, t) { if (G.addFeat({ id: id, name: n, path: path, summary: t })) V7Hyojo.toast('功成名就：' + n); }
  function btn(a, t, no) { return '<button data-wz="' + a + '"' + (no || !free() ? ' disabled' : '') + '>' + t + '</button> '; }
  function put(id, h, fn) {
    var b = $(id); if (!b) return; b.innerHTML = h + '<p class="yo-m">' + (msg[id] || '') + '</p>'; b.querySelectorAll('[data-wz]').forEach(function (e) { e.onclick = function () { if (!free()) return; on = 1; var t; try { t = fn(G.state, e.dataset.wz); } catch (x) { console.error('v7 waza', x); } on = 0; msg[id] = t || ''; keep = 1; if (t) G._pushLog(t.replace(/<[^>]+>/g, '')); var ev = !G.state.pendingEventId && G._checkEventTrigger(); if (ev) G.state.pendingEventId = ev.id; else G.checkEnding(); R(); }; });
  }
  function people(s, far) { // 會來請人的真實人物：同一塊土地、在世、有肖像
    var k = here(s), l = K().by[k].land; return G.data.characters.filter(function (c) { if ((c.world === '三國') !== (l === 'cn') || c.id === s.hero.cid || !V7World.same(c.id) || !V7Axis.face(c.id)) return false; var o = V7Kuni.kuniOf(c); if (o == null || !K().by[o]) return false; if (!far) return true; var d = V7Map.days(k, o); return o !== k && d && d <= 24; });
  }

  /* ================= 看診 ================= */
  var ILL = [['風寒', '桂枝湯', ['發燒', '怕冷', '流鼻水', '頭痛']], ['暑熱', '白虎湯', ['發燒', '口渴', '大量出汗', '頭痛']], ['食傷', '平胃散', ['腹痛', '嘔吐', '腹瀉', '沒胃口']], ['血虛', '四物湯', ['頭暈', '臉色蒼白', '沒力氣', '心悸']], ['肺燥', '麥門冬湯', ['咳嗽', '喉嚨痛', '口渴', '聲音沙啞']], ['水腫', '五苓散', ['腳腫', '沒力氣', '小便少', '氣喘']], ['氣鬱', '逍遙散', ['胸悶', '睡不著', '頭痛', '容易發怒']], ['腳氣', '雞鳴散', ['腳麻', '沒力氣', '心悸', '沒胃口']]];
  var WHO = ['挑水的婦人', '咳個不停的老人', '被同伴攙著的足輕', '抱著肚子的孩子', '趕了三天路的旅人', '一臉倦容的織工', '不肯承認有病的武士', '寺裡來的小和尚'];
  function fresh(o) { var d = rnd(ILL.length); return { d: d, n: o || 1, s: [0, 1, 2, 3].sort(function () { return Math.random() - 0.5; }), w: rnd(WHO.length) }; }
  function signs(x) { return x.s.slice(0, x.n).map(function (i) { return ILL[x.d][2][i]; }).join('、'); }
  function diag(s, x) { return cl(0.18 + sk(s, '醫術') / 130 + ((s.abil || {}).智力 || 40) / 330 + (x.n - 1) * 0.1, 0.1, 0.97); }
  function sick(x, tag, s) { return '<p>病徵：<b style="color:#a33">' + signs(x) + '</b></p><p>' + btn(tag + 'q', '再仔細問診、把脈（1 日）', x.n >= 4) + '</p><p>' + btn(tag + 'g', '斷症開方（把握 ' + Math.round(diag(s, x) * 100) + '%）', !(s.flags.herb > 0) && s.gold < 4) + '<small>看醫術與智力；多問診一次，把握再高一些。</small></p><details><summary style="cursor:pointer">翻開藥方帳</summary><p>' + ILL.map(function (y) { return '<b>' + y[1] + '</b>：治' + y[0] + '（' + y[2].join('、') + '）'; }).join('<br>') + '</p></details>'; }
  function herb(s) { if (s.flags.herb > 0) s.flags.herb--; else s.gold -= 4; }
  function drawCure() {
    var s = G.state, w = wz(s), k = here(s), ok = sk(s, '醫術') >= 20, H = own(s, 'clinic'), c = w.call, p = c && chr(c.id), h = '<p>醫術 <b>' + Math.floor(sk(s, '醫術')) + '</b>　治好過 <b>' + (w.cure || 0) + '</b> 人　藥草 ' + (s.flags.herb || 0) + ' 把（沒有就花 4 貫買）' + (H ? '　診療所名聲 ' + Math.floor(H.rep) + '／100' : '') + '</p>';
    if (!ok) return put('cure-panel', h + '<p>醫術 20 以上，才有人敢讓你看病。先跟懂醫術的人學。</p>', function () { });
    if (!w.ill) w.ill = fresh(sk(s, '醫術') >= 60 ? 2 : 1);
    if (p) { var here1 = k === c.k; h += '<h3>有人請你出診</h3><div style="display:flex;gap:12px;align-items:center">' + V7Pic.face(V7Axis.face(c.id), 84, 84, { ch: esc(p.name[0]) }) + '<p style="margin:0">' + esc(p.name) + '病倒了，人在<b>' + kn(c.k) + '</b>。謝禮 ' + c.pay + ' 貫，還有 ' + Math.max(0, c.due - absM(s)) + ' 個月。' + (c.on ? '' : '') + '</p></div>' + (!c.on ? '<p>' + btn('take', '答應前去') + btn('no', '婉拒') + '</p>' : here1 ? sick(c.ill, 'c', s) : '<p>走到' + kn(c.k) + '，再來醫館看他。</p>'); }
    h += '<h3>門外的病人</h3><p>' + WHO[w.ill.w] + '坐在你面前。</p>' + sick(w.ill, 'i', s) + '<p>' + (H ? '在自己的診療所看診，名聲會累積。' : '借用醫館的診間，診金要分一半出去。') + '</p>';
    put('cure-panel', h, function (s, a) {
      var w = wz(s), c = w.call, home = a[0] === 'i', x = home ? w.ill : c && c.ill; if (a === 'take') { c.on = 1; return '你把藥箱背上肩。' + chr(c.id).name + '在' + kn(c.k) + '等你。'; } if (a === 'no') { w.call = null; return '來人嘆了口氣，走了。'; }
      if (a[1] === 'q') { x.n++; G.advanceDays(1); up(s, '醫術', 0.5); return '你多問了幾句，又把了一次脈：還有「' + ILL[x.d][2][x.s[x.n - 1]] + '」。'; }
      herb(s); var good = Math.random() < diag(s, x), y = ILL[good ? x.d : (x.d + 1 + rnd(ILL.length - 1)) % ILL.length], H = own(s, 'clinic'); G.advanceDays(home ? 2 : 3); s = G.state;
      if (!good) { up(s, '醫術', 0.5); if (H && home) H.rep = Math.max(0, H.rep - 3); if (!home) { c.miss = (c.miss || 0) + 1; if (c.miss >= 2) { w.call = null; fame(s, -2); aff(s, c.id, -5); return '兩帖都沒有效。' + chr(c.id).name + '的家人客氣地送你出門，另請了大夫。名望 −2。'; } } if (x.n < 4) x.n++; return y[1] + '不對症，病人更難受了。再看一次：' + signs(x) + '。'; }
      w.cure = (w.cure || 0) + 1; up(s, '醫術', home ? 1.5 : 4); if (w.cure >= 100) feat('wz_100', '活人無數', '醫師', '從' + V7Hero.name() + '手上救回來的人，已經過百。');
      if (home) { var g = Math.round((14 + sk(s, '醫術') * 0.35) * (x.n <= 2 ? 1.4 : 1) * (H ? 1 : 0.5)); s.gold += g; w.ill = null; if (H) { H.rep = Math.min(100, H.rep + (x.n <= 2 ? 4 : 2)); if (H.rep >= 100) feat('tk_doc', '天下一名醫', '醫師', '求診的人從各國趕來，門前的隊伍從早排到晚。'); } return ILL[x.d][0] + '，一帖' + y[1] + '就見效' + (x.n <= 2 ? '，只看兩眼就斷準，病人直呼神醫' : '') + '。診金 ' + g + ' 貫' + (H ? '、名聲 +' + (x.n <= 2 ? 4 : 2) : '') + '。'; }
      s.gold += c.pay; aff(s, c.id, 22); fame(s, 3); w.call = null; return chr(c.id).name + '第三天就能下床了，握著你的手說不出話。謝禮 ' + c.pay + ' 貫、好感 +22、名望 +3。';
    });
  }

  /* ================= 鍛冶 ================= */
  var KIND = [['太刀', 2], ['長槍', 2], ['鐵砲', 3], ['當世具足', 4]], KINDC = [['環首刀', 2], ['長戟', 2], ['連弩', 3], ['鐵鎧', 4]];
  function kinds(s) { return K().by[here(s)].land === 'cn' ? KINDC : KIND; }
  function qual(s, m) { return [sk(s, '鍛冶') * 0.62 + (m ? 14 : 24), m ? 34 : 16]; } // [底, 浮動]
  function drawForge() {
    var s = G.state, w = wz(s), ok = sk(s, '鍛冶') >= 20, H = own(s, 'forge'), o = w.ord, p = o && chr(o.id), n = K().by[here(s)].land === 'cn' ? '百鍊鋼' : '玉鋼', h = '<p>鍛冶 <b>' + Math.floor(sk(s, '鍛冶')) + '</b>　砂鐵 <b>' + (s.flags.iron || 0) + '</b> 袋　' + n + ' <b>' + (w.steel || 0) + '</b> 塊　交過 <b>' + (w.made || 0) + '</b> 件</p>';
    if (!ok) return put('order-panel', h + '<p>鍛冶 20 以上，師傅才肯讓你碰爐子。</p>', function () { });
    h += '<p>' + btn('smelt', '開爐煉鋼（砂鐵 3 袋→' + n + ' 1 塊，5 日）', (s.flags.iron || 0) < 3) + btn('buy', '向師傅買一塊（55 貫）', s.gold < 55) + '<small>砂鐵可以在溪邊、山裡採。</small></p><h3>訂製</h3>';
    if (p) { var t = kinds(s)[o.t] || KIND[o.t], q0 = qual(s, 0), q1 = qual(s, 1), pr = function (q) { return Math.round(cl((q[0] + q[1] - o.q) / q[1], 0, 1) * 100); }; h += '<div style="display:flex;gap:12px;align-items:center">' + V7Pic.face(V7Axis.face(o.id), 84, 84, { ch: esc(p.name[0]) }) + '<p style="margin:0"><b>' + esc(p.name) + '</b>想要一件<b>' + t[0] + '</b>，品質至少 <b>' + o.q + '</b>。<br>工錢 ' + o.pay + ' 貫，還有 ' + Math.max(0, o.due - absM(s)) + ' 個月。要用 ' + t[1] + ' 塊' + n + '。</p></div><p>' + btn('w0', '照規矩穩穩地打（10 日，達標 ' + pr(q0) + '%）', w.steel < t[1]) + btn('w1', '多折幾回，賭一把（15 日，達標 ' + pr(q1) + '%）', w.steel < t[1]) + btn('drop', '推掉這件') + '</p>' + (H ? '' : '<p>借用鍛冶屋的爐子，每次 15 貫。</p>'); } else h += '<p>目前沒有人上門。名望與鍛冶越高，越有名的人會來訂。每月都可能有人來。</p>';
    put('order-panel', h, function (s, a) {
      var w = wz(s), o = w.ord; if (a === 'buy') { s.gold -= 55; w.steel++; return '師傅挑了半天，把最好的那塊留給自己，次好的給了你。'; } if (a === 'smelt') { s.flags.iron -= 3; G.advanceDays(5); s = G.state; V7Life.tire(s, 6); up(s, '鍛冶', 1.5); if (Math.random() < 0.55 + sk(s, '鍛冶') / 220) { w.steel++; return '敲開爐壁，裡面的鋼塊泛著銀光。' + n + ' +1。'; } return '火候差了一點，只煉出一堆渣。'; }
      if (a === 'drop') { w.ord = null; fame(s, -1); return '你把訂金退了回去。名望 −1。'; }
      var m = +a[1], t = KIND[o.t], H = own(s, 'forge'); if (!H) { if (s.gold < 15) return '付不起爐子的租錢。'; s.gold -= 15; } w.steel -= t[1]; G.advanceDays(m ? 15 : 10); s = G.state; V7Life.tire(s, 12); up(s, '鍛冶', 2); var q = qual(s, m), v = Math.round(q[0] + Math.random() * q[1]), nm = (kinds(s)[o.t] || t)[0], who = chr(o.id).name;
      if (v < o.q) return '打出來的' + nm + '品質 ' + v + '，還不到' + who + '要的 ' + o.q + '。你把它熔了，重新再來。'; var top = v >= 90; s.gold += o.pay; aff(s, o.id, top ? 24 : 14); fame(s, top ? 4 : 2); w.made = (w.made || 0) + 1; w.ord = null; if (H) { H.rep = Math.min(100, H.rep + (top ? 8 : 4)); if (top) H.fine = (H.fine || 0) + 1; } if (H && H.fine >= 3) feat('tk_smith', '天下一名匠', '鍛冶', '三件名品傳世，銘上都刻著你的名字。'); if (w.made >= 20) feat('wz_20', '武將的御用刀工', '鍛冶', '戰場兩邊的大將，用的都是' + V7Hero.name() + '打的兵器。');
      return who + '接過' + nm + '，品質 ' + v + '。' + (top ? '他盯著刃口看了很久：「這要傳給子孫。」' : '他點點頭：「好東西。」') + '工錢 ' + o.pay + ' 貫、好感 +' + (top ? 24 : 14) + '、名望 +' + (top ? 4 : 2) + '。';
    });
  }

  /* ================= 每月 ================= */
  function month(s) {
    var w = wz(s), c = w.call, o = w.ord, L, x; if (c && absM(s) > c.due) { G._pushLog('【出診】' + chr(c.id).name + '等不到你，另外請了大夫。' + (c.on ? '名望 −2。' : '')); if (c.on) fame(s, -2); w.call = null; } if (o && absM(s) > o.due) { G._pushLog('【訂製】' + chr(o.id).name + '的訂製過了期限，名望 −1。'); fame(s, -1); w.ord = null; }
    if (!w.call && sk(s, '醫術') >= 30 && Math.random() < 0.3 + (own(s, 'clinic') ? 0.2 : 0)) { L = people(s, 1); if (L.length) { x = L[rnd(L.length)]; w.call = { id: x.id, k: V7Kuni.kuniOf(x), due: absM(s) + 3, pay: 100 + Math.round(s.stats.名望) + rnd(80), ill: fresh(2) }; G._pushLog('【出診】' + x.name + '的家人來到醫館，想請你去' + kn(w.call.k) + '看病。'); V7Hyojo.toast(x.name + '病倒，請你出診'); } }
    if (!w.ord && sk(s, '鍛冶') >= 25 && Math.random() < 0.35 + (own(s, 'forge') ? 0.25 : 0)) { L = people(s).filter(function (c) { return (c.武力 || 0) >= 60; }); if (L.length) { x = L[rnd(L.length)]; var t = rnd(4), q = cl(Math.round(35 + sk(s, '鍛冶') * 0.45 + rnd(16)), 40, 92); w.ord = { id: x.id, t: t, q: q, pay: Math.round((60 + KIND[t][1] * 45) * (0.7 + q / 90)), due: absM(s) + 3 }; G._pushLog('【訂製】' + x.name + '派人到鍛冶屋，想訂一件' + (kinds(s)[t])[0] + '。'); V7Hyojo.toast(x.name + '來訂製兵器'); } }
  }

  function init(g, r) {
    G = g; R = r; var ref = $('siege-card'); [['cure-card', '看診', 'cure-panel'], ['order-card', '煉鋼與訂製', 'order-panel']].forEach(function (a) { var x = document.createElement('section'); x.className = 'card'; x.id = a[0]; x.style.gridColumn = '1/-1'; x.innerHTML = '<h2>' + a[1] + '</h2><div id="' + a[2] + '"></div>'; ref.parentNode.insertBefore(x, ref); });
    var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function () { var x = am.apply(this, arguments); try { if (K()) month(this.state); } catch (e) { console.error('v7 waza', e); } return x; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    var where = null, prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); var s = G.state; if (!s || !V7Kuni.K) return; var w = here(s) + '_' + absM(s); if (w !== where) { where = w; if (!keep) msg = {}; } keep = 0; [drawCure, drawForge].forEach(function (f) { try { f(); } catch (x) { console.error('v7 waza', x); } }); };
  }
  window.V7Waza = { init: init, _dbg: { month: month, ILL: ILL, qual: qual, wz: wz } };
})();
