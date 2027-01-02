/* v7.76 橫町：城下町往左延伸的四間鋪子與茶器鑑定。
 * 米屋 rice-card（米價隨月份、地方、戰事起伏，低買高賣）、馬屋 stable-card（自己的坐騎，走路更快）、公家宅 kuge-card（山城；別國是湯屋 yuya）、民家 minka-card（幫忙、尋人、登門拜訪）、茶器 cw-card（鑑定、流行、買賣）。
 * 狀態：flags.rice={n,c 成本,q:{國:當月成交量},m}、flags.horse={id,n,spd,g 功,t 調教}、flags.chaki=[{t 類,g 品,ok 真假,k 已鑑定,p 買價}]、flags.yoko={鍵:月}（每月一次的事）。CSS 前綴 yo-。 */
(function () {
  'use strict';
  var G, R, msg = {}, keep = 0, find = '';
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function absM(s) { return s.year * 12 + s.month; }
  function here(s) { return s.flags.kuni || 0; }
  function q(k) { return V7Kuni.K.by[k]; }
  function cn(k) { return q(k).land === 'cn'; }
  function sk(s, k) { return (s.skills || {})[k] || 0; }
  function ab(s, k) { return (s.abil || {})[k] || 40; }
  function up(s, k, n) { s.skills[k] = cl(sk(s, k) + n, 0, 100); }
  function fame(s, n) { s.stats.名望 = cl(s.stats.名望 + n, 0, 100); }
  function hs(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 131 + t.charCodeAt(i)) % 1000003; return h; }
  function once(s, k) { return ((s.flags.yoko || {})[k] || 0) === absM(s); }
  function mark(s, k) { (s.flags.yoko = s.flags.yoko || {})[k] = absM(s); }
  function lock(s) { return !!(s.pendingEventId || s.ending); }
  function btn(a, t, dis) { return '<button data-y="' + a + '"' + (dis ? ' disabled' : '') + '>' + t + '</button>'; }
  function put(id, h, on) { var b = $(id); if (!b) return; b.innerHTML = h + '<p class="yo-m">' + (msg[id] || '') + '</p>'; b.querySelectorAll('[data-y]').forEach(function (e) { e.onclick = function () { var s = G.state; if (lock(s)) return; var r = on(s, e.dataset.y); if (r && r.then) r.then(fin); else fin(r); function fin(t) { if (t != null) { msg[id] = esc(t); keep = 1; } R(); } }; }); }

  /* ================= 米屋 ================= */
  var MF = [0, 1, 1.05, 1.12, 1.2, 1.28, 1.35, 1.42, 1.22, 0.86, 0.7, 0.78, 0.9];
  function rice(s) { var r = s.flags.rice || (s.flags.rice = { n: 0, c: 0, q: {}, m: 0 }); if (r.m !== absM(s)) { r.m = absM(s); r.q = {}; } return r; }
  function price(s, k, ahead) { var m = absM(s) + (ahead || 0), mo = (m - 1) % 12 + 1, y = Math.floor((m - 1) / 12), p = 10 * MF[mo] * (0.84 + hs('r' + k + 'y' + y) % 40 / 100) * (0.92 + hs('n' + k + 'm' + m) % 17 / 100); if (hs('bad' + y + (cn(k) ? 'c' : 'j')) % 6 === 0) p *= 1.3; if (!ahead && V7Roads.arms(s).some(function (a) { return a.b === k; })) p *= 1.35; return window.V7Kuwa ? p * V7Kuwa.riceF(s, k) : p; }
  function quote(s, k) { var v = rice(s).q[k] || 0; return Math.max(3, price(s, k) * (1 + v / 900)); }
  function deal(s, k, n) { var v = rice(s).q[k] || 0; return Math.abs(n) * Math.max(3, price(s, k) * (1 + (v + n / 2) / 900)) * (n < 0 ? 0.94 : 1); } // 成交愈多價格推得愈遠；n>0 買、n<0 賣
  function most(s, k, room) { var a = 0, b = Math.max(0, room); while (a < b) { var m = Math.ceil((a + b) / 2); if (deal(s, k, m) <= s.gold - 1) a = m; else b = m - 1; } return a; }
  function cap(s) { var p = V7Hyojo.pathOf(s); return 100 + Math.floor(sk(s, '算術')) * 3 + (p && p.id === 'merchant' ? p.lv * 60 : 0) + (s.flags.horse ? 40 : 0); }
  function drawRice() {
    var s = G.state, k = here(s), r = rice(s), p = quote(s, k), sell = p * 0.94, C = cap(s), room = C - r.n, max = most(s, k, room), A = sk(s, '算術'), nx = price(s, k, 1) / price(s, k), h = '<p>今日' + esc(q(k).castle) + '米價：買 <b>' + p.toFixed(1) + '</b>　賣 <b>' + sell.toFixed(1) + '</b> 貫／俵</p>' + (window.V7Kuwa ? V7Kuwa.riceNote(s, k) : '');
    var h1 = h; h = '';
    h += '<div style="display:flex;flex-wrap:wrap;gap:2px;justify-content:center;min-height:46px;background:#6b4a2a;border-radius:8px;padding:5px">' + (r.n ? new Array(Math.min(16, Math.ceil(r.n / 20)) + 1).join(V7Ico.svg('rice', 40)) : '<small style="color:#f4ead2;align-self:center">米倉是空的</small>') + '</div><p>你的米 <b>' + r.n + '／' + C + '</b> 俵' + (r.n ? '（每俵成本 ' + r.c.toFixed(1) + ' 貫）' : '') + '</p><p>' + btn('b20', '買 20 俵', max < 20) + btn('b100', '買 100 俵', max < 100) + btn('bm', '能買多少買多少（' + Math.max(0, max) + '）', max < 1) + '</p><p>' + btn('s20', '賣 20 俵', r.n < 20) + btn('sm', '全部賣出', !r.n) + btn('food', '撥 50 俵當兵糧', r.n < 50) + btn('give', '開倉賑濟 50 俵', r.n < 50 || once(s, 'give' + k)) + '</p>';
    var h2 = h; h = '';
    h += '<div class="yo-g">' + [9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8].map(function (m) { return '<i class="' + (m === s.month ? 'on' : '') + '" style="height:' + Math.round(MF[m] * 52) + 'px"><u>' + m + '</u></i>'; }).join('') + '</div><p>秋收後最便宜，青黃不接的初夏最貴。鄉里收成、鄰近戰事都會推高米價。' + (A >= 40 ? '<br><b>你的推算：</b>下個月這裡大概會' + (nx > 1.05 ? '漲' : nx < 0.95 ? '跌' : '持平') + '。' : '<br>算術 40 以上，就能推算下個月的漲跌。') + '</p>';
    var A2 = V7Kuni.K.kuni.filter(function (x) { return x.i !== k && x.land === q(k).land; }).map(function (x) { return [x, quote(s, x.i), V7Map.days(k, x.i)]; }).filter(function (x) { return x[2] && x[2] <= 40; }).sort(function (a, b) { return b[1] - a[1]; }); if (A >= 60 && A2.length) h += '<p>同行捎來的行情：' + esc(A2[0][0].n) + ' <b>' + A2[0][1].toFixed(1) + '</b> 最高，' + esc(A2[A2.length - 1][0].n) + ' <b>' + A2[A2.length - 1][1].toFixed(1) + '</b> 最低。</p>';
    var h3 = h;
    put('rice-panel', '', riceDo);
    function riceDo(s, a) {
      var r = rice(s), k = here(s), n; if (a[0] === 'b') { n = a === 'bm' ? most(s, k, cap(s) - r.n) : +a.slice(1); var c = Math.round(deal(s, k, n)); if (n < 1 || c > s.gold) return '錢不夠。'; s.gold -= c; r.c = (r.c * r.n + c) / (r.n + n); r.n += n; r.q[k] = (r.q[k] || 0) + n; up(s, '算術', 0.5); return '買進 ' + n + ' 俵，花了 ' + c + ' 貫。'; }
      if (a === 'food') { r.n -= 50; s.flags.food = (s.flags.food == null ? 100 : s.flags.food) + 100; return '米送進了軍倉，兵糧 +100。'; }
      if (a === 'give') { r.n -= 50; mark(s, 'give' + k); fame(s, 4); if (window.V7Kuwa) V7Kuwa.relief(s, k, 50); var d = (s.flags.conq || {})[k] && V7Naisei._dbg.dom(k); if (d) d.o = Math.min(100, d.o + 12); return '一整天都有人捧著碗來。有個老人對你磕頭，你趕緊把他扶起來。名望 +4' + (d ? '，治安 +12' : '') + '。'; }
      n = a === 'sm' ? r.n : +a.slice(1); if (r.n < n) return ''; var g = Math.round(deal(s, k, -n)), e = Math.round(g - n * r.c); r.n -= n; if (!r.n) r.c = 0; r.q[k] = (r.q[k] || 0) - n; s.gold += g; up(s, '算術', 0.5); var w = V7Hyojo.pathOf(s); if (e > 40 && w && w.id === 'merchant') V7Hyojo.addMerit(s, Math.min(120, Math.round(e / 12)), '米市'); return '賣出 ' + n + ' 俵，收 ' + g + ' 貫，' + (e >= 0 ? '賺了 ' + e : '賠了 ' + -e) + ' 貫。';
    }
    var bx = $('rice-panel'); if (!bx) return; var said = bx.querySelector('.yo-m'), t = said ? said.textContent : '';
    V7Hot.draw(bx, [{ id: 'kura', ic: 'rice', n: '米倉', sub: r.n + '／' + C + ' 俵', x: 18, y: 72 }, { id: 'price', ic: 'abacus', n: '今日米價', sub: '買 ' + p.toFixed(1) + '　賣 ' + sell.toFixed(1), x: 18, y: 22 }, { id: 'road', ic: 'scroll', n: '行情簿', x: 18, y: 47 }], [{ id: 'kura', title: '米倉　' + r.n + '／' + C + ' 俵', html: h2 }, { id: 'price', title: '今日米價', html: h1 }, { id: 'road', title: '行情簿', html: h3 }], (t ? '<span>' + esc(t) + '</span>' : '<span>點米倉買賣</span>'));
    [].forEach.call(bx.querySelectorAll('[data-y]'), function (e) { e.onclick = function () { var st = G.state; if (lock(st)) return; var res = riceDo(st, e.dataset.y); if (res != null) { msg['rice-panel'] = esc(res); keep = 1; } R(); }; });
  }

  /* ================= 馬屋 ================= */
  var HO = [['馱馬', 60, 6, '老實耐勞，走不快。'], ['木曾馬', 160, 10, '腿短胸寬，山路如平地。'], ['三春駒', 300, 14, '性子溫和，跑起來卻不含糊。'], ['甲斐黑駒', 520, 18, '山國養出來的蹄子，踩得碎石頭。'], ['南部馬', 760, 22, '北地大馬，肩高嚇人。'], ['名馬「鏡栗毛」', 1500, 28, '毛色亮得能照見人。整條街的人都停下來看。'], ['名馬「放生月」', 2200, 32, '據說只在滿月夜長嘶。沒有人騎著牠輸過。']];
  var HC = [['馱馬', 60, 6, '老實耐勞，走不快。'], ['巴蜀馬', 160, 10, '個頭小，棧道上不打滑。'], ['幽州馬', 300, 14, '邊地長大，不怕風雪。'], ['并州馬', 520, 18, '見過血，聽到戰鼓反而安靜。'], ['西涼大馬', 760, 22, '一步抵人家兩步。'], ['名馬「絕影」', 1500, 28, '跑起來連影子都追不上。'], ['名馬「赤兔」', 2200, 32, '渾身如炭火，日行千里。']];
  function stock(s, k) { var L = cn(k) ? HC : HO, h = hs('h' + k + absM(s)), o = [L[0], L[1 + h % 2]]; if (h % 3) o.push(L[3 + h % 2]); if (hs('meiba' + k + absM(s)) % 14 === 0) o.push(L[5 + h % 2]); return o; }
  function spd(s) { var h = s.flags.horse; return h ? (h.spd + (h.t || 0)) / 100 : 0; }
  function ride(n) { var s = G && G.state, v = s ? Math.min(0.5, spd(s) + (window.V7Jinya ? V7Jinya.speed(s) : 0)) : 0; return v ? Math.max(1, Math.round(n * (1 - v))) : n; }
  function drawStable() {
    var s = G.state, k = here(s), H = s.flags.horse, val = H ? Math.round(H.g * 0.55) : 0, L = stock(s, k), h = H ? '<p>你的坐騎：<b>' + esc(H.n) + '</b>　趕路縮短 <b>' + Math.round(spd(s) * 100) + '%</b>（調教 ' + (H.t || 0) + '／8）</p><p>' + btn('train', '調教（10 日，馬術 +2）', (H.t || 0) >= 8 && sk(s, '馬術') >= 100) + btn('name', '取個名字') + btn('show', '牽去給主君看', !(s.career && s.career.rankLevel >= 1) || H.spd < 18 || H.sh) + '</p>' : '<p>你還沒有自己的馬。有了坐騎，在大地圖趕路會快很多。</p>';
    h += '<div class="yo-l">' + L.map(function (x, i) { var c = Math.max(0, x[1] - val); return '<div><b>' + x[0] + '</b>　趕路 −' + x[2] + '%<br><small>' + x[3] + '</small><br>' + btn('buy' + i, x[1] + ' 貫買下' + (H ? '（舊馬折 ' + val + '）' : ''), s.gold < c || H && H.id === x[0]) + '</div>'; }).join('') + '</div><p>馬販每月換一批貨，偶爾會牽來名馬。軍馬在商家的「馬市與鐵砲舖」。</p>';
    put('stable-panel', h, function (s, a) {
      var H = s.flags.horse; if (a.indexOf('buy') === 0) { var x = stock(s, here(s))[+a.slice(3)], c = Math.max(0, x[1] - (H ? Math.round(H.g * 0.55) : 0)); if (s.gold < c) return '錢不夠。'; s.gold -= c; s.flags.horse = { id: x[0], n: x[0].replace(/^名馬「|」$/g, ''), spd: x[2], g: x[1], t: 0 }; if (x[2] >= 28) { fame(s, 5); G.addFeat({ id: 'yk_meiba', name: '得一名馬', path: '武士', summary: V7Hero.name() + '傾盡積蓄買下一匹名馬。此後城裡的人先認得馬，才認得人。' }); } return '你牽著' + x[0] + '走出馬屋。'; }
      if (a === 'train') { H.t = Math.min(8, (H.t || 0) + 1); up(s, '馬術', 2); V7Life.tire(s, 10); G.advanceDays(10); return '繞著河灘跑了十天，' + H.n + '開始聽得懂你膝蓋的意思。馬術 +2。'; }
      if (a === 'name') { var t = prompt('要叫牠什麼名字？（六個字以內）', H.n); if (t && t.trim()) H.n = t.trim().slice(0, 6); return '牠抖了抖耳朵，好像聽懂了。'; }
      if (a === 'show') { H.sh = 1; var l = s.career.lordId, m = Math.round(H.spd * 5); V7Hyojo.addMerit(s, m, '良馬'); s.affinity[l] = cl((s.affinity[l] || 0) + 8, 0, 100); fame(s, 2); return s.career.lordName + '繞著馬走了兩圈：「平日肯把錢花在這上頭，是個有心的人。」功勳 +' + m + '、好感 +8。'; }
    });
  }

  /* ================= 公家宅（山城、洛陽）／湯屋（其他國） ================= */
  function capital(k) { return k === 8 || k === 23; }
  function ct(s) { return s.flags.court || (s.flags.court = { a: 0, r: 0 }); }
  function drawKuge() {
    var s = G.state, k = here(s), c = cn(k), h;
    if (!capital(k)) { h = '<p>' + (c ? '浴堂裡熱氣蒸騰，南來北往的客商把一路的灰塵都留在這裡。' : '湯屋裡熱氣蒸騰，誰也看不出誰是武士、誰是賣菜的。') + '</p><p>體力 <b>' + V7Life.vit(s) + '</b>／100</p><p>' + btn('bath', '泡湯（5 貫，1 日，體力 +25）', s.gold < 5 || V7Life.vit(s) >= 100) + btn('talk', '和池裡的人閒聊', once(s, 'yu' + k)) + '</p>';
      return put('kuge-panel', h, function (s, a) { if (a === 'bath') { if (s.gold < 5 || V7Life.vit(s) >= 100) return ''; s.gold -= 5; V7Life.tire(s, -25); G.advanceDays(1); return '泡到指尖發皺。骨頭縫裡的累，好像都化在水裡了。'; } mark(s, 'yu' + k); if (rnd(3) === 0) { var L = G.data.characters.filter(function (x) { return V7Kuni.kuniOf(x) === k && x.id !== s.hero.cid && !(s.affinity[x.id] >= 30) && (x.world === '三國') === c; }); if (L.length) { var x = L[rnd(L.length)]; s.affinity[x.id] = (s.affinity[x.id] || 0) + 8; return '聊了半天才發現，對面那位竟是' + x.name + '。好感 +8。'; } } var W = V7Roads.arms(s)[0]; return W ? '有人壓低聲音：「' + V7Kuni.K.fac[W.f].n + '的兵往' + q(W.b).n + '去了。」' : ['「今年的米價啊，等到夏天一定翻。」', '「馬屋下個月聽說會來好貨。」', '「茶器這種東西，十件有七件是假的。」'][rnd(3)]; }); }
    var C = ct(s), sk0 = sk(s, '禮法') + sk(s, '茶道'), T = c ? '清談' : '連歌會'; h = '<p>' + (c ? '洛陽名士的宅院。門口沒有招牌，但來的都知道是哪一家。' : '公卿的宅邸，牆有些舊了，梅樹卻修得極好。') + '</p><p>公卿交情 <b>' + C.a + '</b>　禮法 ' + Math.floor(sk(s, '禮法')) + '　茶道 ' + Math.floor(sk(s, '茶道')) + '</p><p>' + btn('renga', '出席' + T + '（每月一次，30 貫，3 日）', s.gold < 30 || once(s, 'renga')) + btn('learn', '請教有職故實（80 貫，10 日，禮法 +6）', s.gold < 80 || sk(s, '禮法') >= 100) + btn('roof', '出錢修屋頂（200 貫）', s.gold < 200 || once(s, 'roof')) + '</p><p>交情夠了，就到城裡的「朝廷」求官位、請敕命。</p>';
    put('kuge-panel', h, function (s, a) {
      var C = ct(s); if (a === 'learn') { if (s.gold < 80 || sk(s, '禮法') >= 100) return ''; s.gold -= 80; up(s, '禮法', 6); G.advanceDays(10); return '怎麼走、怎麼坐、扇子放哪裡，原來每一樣都有來歷。禮法 +6。'; } if (a === 'roof') { if (s.gold < 200 || once(s, 'roof')) return ''; s.gold -= 200; mark(s, 'roof'); C.a = cl(C.a + 14, 0, 100); fame(s, 1); return '下雨那天，主人特地派人來說：一滴也沒有漏。交情 +14。'; }
      if (s.gold < 30 || once(s, 'renga')) return ''; s.gold -= 30; mark(s, 'renga'); G.advanceDays(3); var v = Math.random() * 80 + sk0 / 2 + ab(s, '智力') / 4; up(s, '禮法', 1); if (v > 95) { C.a = cl(C.a + 12, 0, 100); fame(s, 3); return '你接的那一句，讓滿座靜了片刻，接著是一聲長長的「妙」。交情 +12、名望 +3。'; } if (v > 55) { C.a = cl(C.a + 6, 0, 100); return '不出彩也不出錯。主人笑著替你添了茶。交情 +6。'; } C.a = cl(C.a + 1, 0, 100); return '輪到你時腦中一片空白。旁邊的人好心替你接了下去。交情 +1。';
    });
  }

  /* ================= 民家 ================= */
  var HELP = [
    ['稻子快倒了，家裡的男人卻還在陣中沒回來。', ['捲起袖子幫忙收割（10 日）', '留下 40 貫請人來收', '說聲保重就走'], [function (s) { G.advanceDays(10); up(s, '開墾', 5); fame(s, 1); V7Life.tire(s, 15); return '手掌磨出了泡，換來滿滿一碗新米飯。開墾 +5、名望 +1。'; }, function (s) { if (s.gold < 40) return '你翻了翻錢袋，只好苦笑。'; s.gold -= 40; fame(s, 2); return '婦人追出來好遠，硬把兩顆柿子塞進你手裡。名望 +2。'; }]],
    ['孩子發著高燒，家裡請不起大夫。', ['替孩子看病', '出 60 貫請大夫', '幫不上忙'], [function (s) { G.advanceDays(3); if (sk(s, '醫術') + Math.random() * 60 > 60) { up(s, '醫術', 4); fame(s, 3); return '第三天早上，孩子喊餓了。醫術 +4、名望 +3。'; } up(s, '醫術', 2); return '你守了三天，熱才慢慢退下去。你記住了這次的教訓。醫術 +2。'; }, function (s) { if (s.gold < 60) return '你翻了翻錢袋，只好苦笑。'; s.gold -= 60; fame(s, 3); return '大夫來得及時。孩子的父親說，這條命以後就是你的。名望 +3。'; }]],
    ['屋裡傳出爭吵聲，兩兄弟為了一塊水田動了手。', ['坐下來替他們評理', '先把兩人拉開再說', '清官難斷家務事'], [function (s) { G.advanceDays(1); if (sk(s, '交涉') + ab(s, '魅力') + Math.random() * 60 > 95) { up(s, '交涉', 4); fame(s, 2); return '田一人一半，水輪流放。兩兄弟當場喝了一碗。交涉 +4、名望 +2。'; } up(s, '交涉', 2); return '兩邊都嫌你偏心。至少，他們暫時同仇敵愾了。交涉 +2。'; }, function (s) { s.abil.武力 = Math.min(100, ab(s, '武力') + (Math.random() < 0.3 ? 1 : 0)); fame(s, 1); return '你一手拎一個。兩人瞪著你，忽然都笑了。名望 +1。'; }]],
    ['老人在門口編草鞋，說起年輕時跟過的一位大將。', ['坐下來聽完', '買下所有草鞋（15 貫）', '趕路要緊'], [function (s) { G.advanceDays(1); up(s, '兵法', 4); return '太陽下山時你才發現，剛剛聽的是一場敗仗裡怎麼把人活著帶回來。兵法 +4。'; }, function (s) { if (s.gold < 15) return '你翻了翻錢袋，只好苦笑。'; s.gold -= 15; V7Life.tire(s, -15); return '新草鞋輕得像沒穿。體力 +15。'; }]],
    ['夜裡有人摸進村子偷糧，村長想請人守一夜。', ['我來守', '教他們自己守', '婉拒'], [function (s) { return new Promise(function (ok) { V7Grid2.brawl(G, function () { }, { n: 3, lv: 1, solo: true, title: '守村', scene: 'field', done: function (w) { var s = G.state; if (w) { s.gold += 50; fame(s, 3); ok('天亮時，村口綁著三個垂頭喪氣的人。村裡湊了 50 貫給你，名望 +3。'); } else ok('你挨了一悶棍。糧少了兩袋，好在沒有人受傷。'); } }); }); }, function (s) { G.advanceDays(5); up(s, '兵法', 2); fame(s, 2); return '五天後，連孩子都會敲鑼示警了。兵法 +2、名望 +2。'; }]],
    ['織布的姑娘說，花樣舊了賣不掉。', ['畫個新花樣給她', '介紹商家收她的布', '布很好看，祝好運'], [function (s) { if (ab(s, '魅力') + sk(s, '茶道') / 2 + Math.random() * 50 > 85) { fame(s, 3); return '下個月起，半條街的人都穿著你畫的花樣。名望 +3。'; } return '她看了很久，說：「……很有精神。」'; }, function (s) { up(s, '算術', 2); up(s, '交涉', 2); s.gold += 20; return '兩邊都謝你，還塞了 20 貫。算術 +2、交涉 +2。'; }]]
  ];
  function residents(s, k) { return G.data.characters.filter(function (c) { return c.id !== s.hero.cid && V7Kuni.kuniOf(c) === k && (c.world === '三國') === cn(k) && V7Axis.face(c.id); }).sort(function (a, b) { return (s.affinity[b.id] || 0) - (s.affinity[a.id] || 0); }); }
  function drawMinka() {
    var s = G.state, k = here(s), c = HELP[hs('mk' + k + absM(s)) % HELP.length], dn = once(s, 'mk' + k), L = residents(s, k), vs = once(s, 'vis'), h = '<h3>這個月的人家</h3>' + (dn ? '<p>這戶人家遠遠看到你，就笑著揮手。</p>' : '<p>' + c[0] + '</p><p>' + c[1].map(function (t, i) { return btn('h' + i, t); }).join('') + '</p>');
    h += '<h3>住在' + esc(q(k).castle) + '的人</h3>' + (L.length ? '<div class="yo-p">' + L.slice(0, 12).map(function (c) { return '<div>' + V7Pic.face(V7Axis.face(c.id), 84, 84, { ch: esc(c.name[0]) }) + '<b>' + esc(c.name) + '</b><small>好感 ' + (s.affinity[c.id] || 0) + '</small>' + btn('v' + c.id, '登門拜訪', vs) + '</div>'; }).join('') + '</div><p>每月可以登門一次（2 日）。帶禮 30 貫，手頭不夠就空著手去。</p>' : '<p>沒有認識的人住在這裡。</p>');
    h += '<h3>尋人</h3><p><input id="yo-q" placeholder="想找誰？" value="' + esc(find) + '"> ' + btn('find', '打聽（10 貫）', s.gold < 10) + '</p>';
    put('minka-panel', h, function (s, a) {
      if (a[0] === 'h') { mark(s, 'mk' + k); var f = c[2][+a.slice(1)]; return f ? f(s) : '你點點頭，繼續往前走。'; }
      if (a === 'find') { find = ($('yo-q').value || '').trim(); if (!find) return '你想了半天，忘了要問誰。'; var x = G.data.characters.filter(function (c) { return c.id !== s.hero.cid && c.name.indexOf(find) >= 0; })[0]; if (!x) return '沒有人聽過這個名字。'; s.gold -= 10; var o = V7Kuni.kuniOf(x), d = V7Map.days(k, o), fa = V7Kuni.affil(x); return x.name + '現在住在' + q(o).n + '・' + q(o).castle + (fa != null && fa >= 0 ? '，' + V7Kuni.K.fac[fa].n + '的人' : '，沒有主家') + '。' + (o === k ? '就在這座城裡！' : d ? '從這裡走過去約 ' + d + ' 天。' : ''); }
      if (a[0] === 'v') { var id = a.slice(1), p = G.getCharacterById(id), g = s.gold >= 30 ? 30 : 0, n = 4 + Math.round(ab(s, '魅力') / 20) + (g ? 3 : 0) + (sk(s, '禮法') >= 40 ? 2 : 0); mark(s, 'vis'); s.gold -= g; s.affinity[id] = cl((s.affinity[id] || 0) + n, 0, 100); G.advanceDays(2); var v = s.affinity[id], t = v >= 80 ? '不等你敲門就先開了門：「聽腳步聲就知道是你。」' : v >= 50 ? '留你吃了晚飯，酒喝到燈油見底。' : v >= 25 ? '請你進屋坐，聊起最近城裡的事。' : '有些意外，還是客氣地奉了茶。'; return p.name + t + '好感 +' + n + '。'; }
    });
  }

  /* ================= 茶器 ================= */
  var KIND = ['茶碗', '茶入', '花入', '掛軸', '香木'], GR = [['日用', 20], ['良品', 90], ['上品', 220], ['名物', 520]], TK = { cha1: 1, cha2: 0, cha3: 3, cha5: 2, cha7: 1, cha8: 0, cha9: 4 };
  var LOOK = { 茶碗: ['釉色溫潤的茶碗', '缺了一角的老茶碗', '沉甸甸的黑茶碗'], 茶入: ['牙蓋發黃的茶入', '肩線很漂亮的茶入', '裝在舊袋裡的茶入'], 花入: ['青得發亮的花入', '竹筒削成的花入', '口沿歪斜的花入'], 掛軸: ['看不清落款的掛軸', '蟲蛀的山水掛軸', '寫著一個大字的掛軸'], 香木: ['一小截香木', '包了三層紙的香木', '聞不出味道的香木'] };
  function vogue(s) { var a = Math.floor(absM(s) / 4); return [hs('vg' + a) % 5, (hs('vg' + a) % 5 + 1 + hs('vb' + a) % 4) % 5]; } // [當紅, 退燒]
  function mul(s, t) { var v = vogue(s); return t === v[0] ? 1.6 : t === v[1] ? 0.65 : 1; }
  function shelf(s, k) { var o = []; for (var i = 0; i < 3; i++) { var h = hs('cw' + i + k + 'm' + absM(s)), t = h % 5, r = h % 97, g = r < 8 ? 3 : r < 28 ? 2 : r < 60 ? 1 : 0, ok = hs('ok' + h) % 100 < 45, ask = Math.round((g >= 2 || !ok ? 60 + hs('as' + h) % 160 : 30 + hs('as' + h) % 80) / 5) * 5; o.push({ t: t, g: ok ? g : 0, ok: ok, p: ask, l: LOOK[KIND[t]][h % 3], i: i }); } return o; }
  function eye(s) { return cl(0.25 + sk(s, '茶道') / 130 + ab(s, '智力') / 500, 0.3, 0.97); }
  function worth(s, x) { return Math.round((x.ok ? GR[x.g][1] : 8) * mul(s, x.t)); }
  function says(x) { return !x.k ? '真假不明' : x.k > 0 === x.ok ? x.ok ? GR[x.g][0] + '・' + KIND[x.t] + (x.nm ? '「' + x.nm + '」' : x.me ? '（自製）' : '') : '贗品' : x.ok ? '贗品？' : '像是真品'; }
  function drawCw() {
    var s = G.state, k = here(s), v = vogue(s), SL = shelf(s, k), B = s.flags.chaki || (s.flags.chaki = []), S = s.flags.chakiS && s.flags.chakiS.m === absM(s) && s.flags.chakiS.k === k ? s.flags.chakiS : { m: absM(s), k: k, a: {}, b: {} }, tre = ((s.flags.hs || {}).tre || []).filter(function (i) { return TK[i] != null; }), h = '<p>這一季人人在找：<b style="color:#a33">' + KIND[v[0]] + '</b>（行情 +60%）　沒人要：<b>' + KIND[v[1]] + '</b>（−35%）</p><p>你的眼力約 <b>' + Math.round(eye(s) * 100) + '%</b> 準，茶道越高越準。</p><h3>舊貨攤</h3><div class="yo-l">';
    h += SL.map(function (x) { x.k = S.a[x.i]; return '<div><b>' + x.l + '</b><br><small>開價 ' + x.p + ' 貫　' + (S.b[x.i] ? '已買走' : says(x)) + '</small><br>' + (S.b[x.i] ? '' : btn('a' + x.i, '仔細看看', !!x.k) + btn('b' + x.i, '買下', s.gold < x.p)) + '</div>'; }).join('') + '</div><h3>你的收藏</h3>' + (B.length || tre.length ? '<div class="yo-l">' + B.map(function (x, i) { return '<div><b>' + esc(x.l) + '</b><br><small>' + (x.sure ? x.ok ? GR[x.g][0] : '贗品' : says(x)) + '　' + x.p + ' 貫買的</small><br>' + btn('s' + i, x.sure ? '賣出 ' + worth(s, x) + ' 貫' : '拿去賣') + (x.sure ? '' : btn('m' + i, '請茶頭鑑定（15 貫）', s.gold < 15)) + '</div>'; }).join('') + tre.map(function (i) { var t = V7House.tre(i); return '<div><b>' + esc(t.n) + '</b><br><small>天下名物</small><br>' + btn('t' + i, '割愛 ' + Math.round(t.g * 0.85 * mul(s, TK[i])) + ' 貫') + '</div>'; }).join('') + '</div>' : '<p>還沒有。</p>');
    put('cw-panel', h, function (s, a) {
      var i = +a.slice(1), x; s.flags.chakiS = S; if (a[0] === 'a') { x = SL[i]; S.a[i] = Math.random() < eye(s) ? 1 : -1; if (!x.ok) S.a[i] = -S.a[i]; up(s, '茶道', 0.5); x.k = S.a[i]; return '你把它翻過來，對著光看了很久。看起來……' + says(x) + '。'; }
      if (a[0] === 'b') { x = SL[i]; if (s.gold < x.p) return '錢不夠。'; if (B.length >= 12) return '箱子塞不下了，先賣掉幾件。'; s.gold -= x.p; S.b[i] = 1; B.push({ t: x.t, g: x.g, ok: x.ok, k: S.a[i] || 0, p: x.p, l: x.l }); return '你把它包好，抱在懷裡走回去。'; }
      if (a[0] === 'm') { x = B[i]; s.gold -= 15; x.sure = 1; if (x.ok && x.g === 3) { fame(s, 2); return '茶頭的手停住了。「……這是名物。你在哪裡找到的？」名望 +2。'; } return x.ok ? '茶頭點點頭：「' + GR[x.g][0] + '，好好收著。」' : '茶頭把它輕輕放回桌上：「裝醬菜倒是不錯。」'; }
      if (a[0] === 's') { x = B[i]; var w = worth(s, x); B.splice(i, 1); s.gold += w; up(s, '茶道', x.ok ? 1 : 0); var e = w - x.p; s.flags.chakiN = (s.flags.chakiN || 0) + Math.max(0, e); if (s.flags.chakiN >= 3000) G.addFeat({ id: 'yk_mekiki', name: '天下一目利', path: '茶人', summary: '從舊貨攤的灰塵裡，' + V7Hero.name() + '一件一件把好東西認了出來。' }); return (x.ok ? '' : '買家笑了笑，當雜貨收下。') + '賣得 ' + w + ' 貫（' + (e >= 0 ? '賺 ' + e : '賠 ' + -e) + '）。'; }
      if (a[0] === 't') { var id = a.slice(1), hs0 = s.flags.hs || {}, L = hs0.tre || [], j = L.indexOf(id), T = j < 0 ? null : V7House.tre(id); if (!T || TK[id] == null) return ''; var g = Math.round(T.g * 0.85 * mul(s, TK[id])); L.splice(j, 1); s.gold += g; return T.n + '換了主人。你得了 ' + g + ' 貫，手上卻空落落的。'; }
    });
  }

  /* ================= 掛接 ================= */
  function init(g, r) {
    G = g; R = r; var e = document.createElement('style'); e.textContent = '.yo-m{color:#a33;min-height:1.4em;font-size:16px}.yo-g{display:flex;gap:5px;align-items:flex-end;height:104px;margin:6px 0 22px;max-width:520px}.yo-g i{flex:1;background:#d9c58d;border-radius:4px 4px 0 0;position:relative}.yo-g i.on{background:#a33a22}.yo-g u{position:absolute;bottom:-21px;left:0;right:0;text-align:center;font-size:13px;font-style:normal;text-decoration:none}.yo-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}.yo-l>div{border:1px solid #b08d4a88;border-radius:8px;padding:9px 11px;background:#fff8}.yo-l small,.yo-p small{font-size:14px;color:#5d4c38}.yo-p{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:9px}.yo-p>div{text-align:center;border:1px solid #b08d4a88;border-radius:8px;padding:6px;background:#fff8}.yo-p img{width:100%;height:96px;object-fit:cover;object-position:top;border-radius:5px}.yo-p b,.yo-p small{display:block}#yo-q{font:16px "Microsoft JhengHei",sans-serif;padding:7px 9px;border:1px solid #b08d4a;border-radius:6px;width:150px}'; document.head.appendChild(e);
    var ref = $('siege-card'); [['rice-card', '米市', 'rice-panel'], ['stable-card', '坐騎', 'stable-panel'], ['kuge-card', '往來', 'kuge-panel'], ['minka-card', '民家', 'minka-panel'], ['cw-card', '茶器鑑定', 'cw-panel']].forEach(function (a) { var x = document.createElement('section'); x.className = 'card'; x.id = a[0]; x.style.gridColumn = '1/-1'; x.innerHTML = '<h2>' + a[1] + '</h2><div id="' + a[2] + '"></div>'; ref.parentNode.insertBefore(x, ref); });
    var where = null, prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); var s = G.state; if (!s || !V7Kuni.K) return; var w = here(s) + '_' + absM(s); if (w !== where) { where = w; if (!keep) msg = {}; } keep = 0; [drawRice, drawStable, drawKuge, drawMinka, drawCw].forEach(function (f) { try { f(); } catch (x) { console.error('v7 yoko', x); } }); };
  }
  window.V7Yoko = { init: init, ride: ride, spd: function () { return G && G.state ? spd(G.state) : 0; }, capital: capital, _dbg: { price: price, quote: quote, shelf: shelf, stock: stock, HELP: HELP, worth: worth } };
})();
