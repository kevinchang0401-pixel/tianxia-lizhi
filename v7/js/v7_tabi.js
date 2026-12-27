/* v8.00 旅路與營生：旅宿與投宿的客人、求籤與布施、未鑑定的舊物、渡海貿易、放貸與特產開發、出奔與追手、獻名物換城、家臣據城謀反。
 * 規則類別對照《太閤立志傳Ⅴ》的公開說明與攻略；文字、數值、程式皆自寫。CSS 前綴 tb-，清單沿用 v7_yoko 的 yo-l。
 * 狀態：flags.luck={v −2..2,m}、flags.mono=[{c 類,g 品,l 外觀,k 已鑑定,p 買價,t 上次看的月}]、flags.voy={港:次數}、flags.pass 船標到期月、
 *       flags.loan=[{n 誰,p 本金,r 利率,due,bad}]、flags.toku={國:級}、flags.nuke={t 路線,home,left 追手剩幾批,m}、flags.tbR 待處理的謀反[人物id]、flags.tb={鍵:月}（每月一次的事） */
(function () {
  'use strict';
  var G, R, msg = {}, keep = 0, sail = 0;
  var BG = '../assets/bg/', B2 = '../assets/art2/bg/', CH = '../assets/art2/hero/';
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hs(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 99991; return h; }
  function absM(s) { return s.year * 12 + s.month; }
  function K() { return V7Kuni.K; }
  function here(s) { var k = s.flags.kuni; return k == null || !K().by[k] ? 0 : k; }
  function cn(k) { return K().by[k].land === 'cn'; }
  function kn(k) { return K().by[k].n + (cn(k) ? '' : '國'); }
  function ab(s, k) { return (s.abil && s.abil[k]) || 40; }
  function sk(s, k) { return (s.skills && s.skills[k]) || 0; }
  function up(s, k, n) { s.skills[k] = cl(sk(s, k) + n, 0, 100); }
  function fame(s, n) { s.stats.名望 = cl(s.stats.名望 + n, 0, 100); }
  function aff(s, id, n) { s.affinity[id] = cl((s.affinity[id] || 0) + n, 0, 100); }
  function rank(s) { return (s.career && s.career.rankLevel) || 0; }
  function once(s, k) { return (s.flags.tb || {})[k] === absM(s); }
  function mark(s, k) { (s.flags.tb = s.flags.tb || {})[k] = absM(s); }
  function luck(s) { var l = s.flags.luck; return l && l.m === absM(s) ? l.v : 0; }
  function free() { var s = G.state; return s && !s.pendingEventId && !s.ending && !sail; }
  function ask(o) { return V7Roads.ask(o); }
  function tell(t, d, img, bg) { return V7Roads.tell(t, d, img, bg); }
  function pc(p) { return '（把握 ' + Math.round(p * 100) + '%）'; }
  function chr(id) { return G.getCharacterById(id); }
  function feat(id, n, path, t) { if (G.addFeat({ id: id, name: n, path: path, summary: t })) V7Hyojo.toast('功成名就：' + n); }
  function btn(a, t, no) { return '<button data-tb="' + a + '"' + (no || !free() ? ' disabled' : '') + '>' + t + '</button> '; }
  function brawl(o) { return new Promise(function (ok) { o.done = function (w) { setTimeout(function () { ok(!!w); }, 30); }; V7Grid2.brawl(G, function () { }, o); }); }
  function settle() { var ev = !G.state.pendingEventId && G._checkEventTrigger(); if (ev) G.state.pendingEventId = ev.id; else G.checkEnding(); }
  function put(id, h, fn) { // fn 回傳要顯示的話，可以是 Promise
    var b = $(id); if (!b) return; b.innerHTML = h + '<p class="yo-m">' + (msg[id] || '') + '</p>';
    b.querySelectorAll('[data-tb]').forEach(function (e) {
      e.onclick = async function () {
        if (!free()) return; sail = 1; var t; try { t = await fn(G.state, e.dataset.tb, b); } catch (x) { console.error('v7 tabi', x); } finally { sail = 0; }
        msg[id] = t || ''; keep = 1; if (t) G._pushLog(t.replace(/<[^>]+>/g, '')); settle(); R();
      };
    });
  }

  /* ================= 旅宿 ================= */
  function guests(s, k) { // 這個月同住的三位客人
    var L = G.data.characters.filter(function (c) { return (c.world === '三國') === cn(k) && c.id !== s.hero.cid && !V7Kuni.taken(s, c.id) && V7Axis.face(c.id) && V7Kuni.kuniOf(c) !== k && V7World.same(c.id); });
    return L.map(function (c) { return [hs(c.id + k + 'g' + absM(s)), c]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 3).map(function (x) { return x[1]; });
  }
  function drawYado() {
    var s = G.state, k = here(s), L = guests(s, k), h = '<p>體力 <b>' + Math.round(V7Life.vit(s)) + '</b>／100' + (s.flags.sick ? '　<b style="color:#a33">生病中</b>' : '') + '</p><p>' + btn('low', '大通鋪一晚（3 貫，體力 +8）', s.gold < 3) + btn('mid', '廂房三晚（12 貫，體力 +30）', s.gold < 12) + btn('high', '上房十晚（60 貫，體力全滿，養病）', s.gold < 60) + '</p><h3>今晚同住的客人</h3><div class="yo-p">';
    h += L.map(function (c) { var f = V7Kuni.affil(c); return '<div>' + V7Pic.face(V7Axis.face(c.id), 84, 84, { ch: esc(c.name[0]) }) + '<b>' + esc(c.name) + '</b><small>' + (f != null && f >= 0 ? esc(K().fac[f].n) : '沒有主家') + '・好感 ' + (s.affinity[c.id] || 0) + '</small>' + btn('g' + c.id, '請他喝一杯', s.gold < 10 || once(s, 'yg' + c.id)) + '</div>'; }).join('') + '</div><p>請喝酒 10 貫、1 日。每月換一批客人，名將也會投宿。</p>';
    put('yado-panel', h, async function (s, a) {
      if (a[0] === 'g') {
        var c = chr(a.slice(1)); if (!c) return ''; s.gold -= 10; mark(s, 'yg' + c.id); G.advanceDays(1);
        var img = V7Axis.face(c.id), v = await ask({ t: c.name, d: '兩杯下肚，' + c.name + '話多了起來。你要跟他聊什麼？', img: img, bg: B2 + 'bg_tavern_' + (cn(k) ? 'cn' : 'jp') + '.webp', o: [['聊他的經歷', 'a'], ['打聽天下的動靜', 'b'], ['請教他拿手的本事', 'c']] }); s = G.state;
        if (v === 'a') { aff(s, c.id, 9 + (luck(s) > 0 ? 2 : 0)); return '你聽' + c.name + '說到燈油見底。好感 +' + (9 + (luck(s) > 0 ? 2 : 0)) + '。'; }
        if (v === 'b') { aff(s, c.id, 4); var W = V7Roads.arms(s)[0], o = V7Kuni.kuniOf(c); return W ? c.name + '用筷子沾酒畫了張圖：' + K().fac[W.f].n + '的兵正往' + kn(W.b) + '去。好感 +4。' : c.name + '說' + (o != null && K().by[o] ? kn(o) + '那邊' : '最近') + '還算太平。好感 +4。'; }
        var T = [['武力', '武藝'], ['智力', '兵法'], ['政治', '開墾'], ['外交', '交涉'], ['魅力', '禮法'], ['統御', '馬術']].sort(function (x, y) { return (c[y[0]] || 0) - (c[x[0]] || 0); })[0]; aff(s, c.id, 5); up(s, T[1], 2); return c.name + '把訣竅說給你聽。' + T[1] + ' +2、好感 +5。';
      }
      var p = { low: [3, 1, 8], mid: [12, 3, 30], high: [60, 10, 100] }[a]; if (s.gold < p[0]) return '錢不夠住店。'; s.gold -= p[0]; G.advanceDays(p[1]); s = G.state; V7Life.tire(s, -p[2]);
      if (a === 'high') { var c2 = s.flags.sick && Math.random() < 0.7; if (c2) s.flags.sick = 0; return '每天有人送熱水和藥粥。體力全滿' + (c2 ? '，病也好了' : '') + '。'; } return a === 'low' ? '隔壁的鼾聲像打雷，總算睡著了。體力 +8。' : '熱水、熱飯、乾淨被褥。體力 +30。';
    });
  }

  /* ================= 求籤與布施 ================= */
  var LK = { '-2': '大凶', '-1': '凶', 0: '末吉', 1: '吉', 2: '大吉' };
  function drawFuse() {
    var s = G.state, l = s.flags.luck, on = l && l.m === absM(s), D = s.flags.dipl, inf = Math.round((D && D.infamy) || 0), h = '<p>本月籤運：<b style="color:#a33">' + (on ? LK[l.v] : '還沒求籤') + '</b><br><small>籤運會影響這個月鑑定舊物的眼力、海上的風浪和收帳的順利。</small></p><p>' + btn('kuji', '求一支籤（5 貫）', on || s.gold < 5) + btn('tie', '把凶籤綁在樹上（10 貫）', !on || l.v >= 0 || s.gold < 10) + '</p><h3>布施</h3><p>名望 <b>' + s.stats.名望 + '</b>　惡名 <b>' + inf + '</b></p><p>' + btn('f50', '布施 50 貫', s.gold < 50 || once(s, 'fuse')) + btn('f200', '布施 200 貫', s.gold < 200 || once(s, 'fuse')) + btn('f600', '捐建堂塔（600 貫）', s.gold < 600 || once(s, 'fuse')) + '</p><p>每月一次。有惡名先消惡名，沒有惡名就長名望。</p>';
    put('fuse-panel', h, function (s, a) {
      if (a === 'kuji') { s.gold -= 5; var r = Math.random(), v = r < 0.1 ? -2 : r < 0.3 ? -1 : r < 0.55 ? 0 : r < 0.87 ? 1 : 2; s.flags.luck = { v: v, m: absM(s) }; return '籤上寫著「' + LK[v] + '」。' + ['出門前先想好怎麼回來。', '凡事慢一步。', '不好也不壞，端看自己。', '順風，可以張帆。', '這個月，想做的事就去做。'][v + 2]; }
      if (a === 'tie') { s.gold -= 10; s.flags.luck.v = 0; return '你把籤打了個結，留在松枝上。心裡輕了些。'; }
      var n = +a.slice(1), d = { 50: 2, 200: 7, 600: 20 }[n], D = s.flags.dipl; s.gold -= n; mark(s, 'fuse'); var x = D ? Math.min(D.infamy || 0, d) : 0; if (x > 0) D.infamy -= x; var f = Math.round((d - x) / 2); fame(s, f); if (n === 600) feat('tb_to', '建塔施主', '武士', V7Hero.name() + '捐建的塔立在城外，旅人遠遠就看得見。');
      return '住持合掌還禮。' + (x > 0 ? '惡名 −' + Math.round(x) : '') + (x > 0 && f ? '、' : '') + (f ? '名望 +' + f : '') + '。';
    });
  }

  /* ================= 未鑑定的舊物 ================= */
  var CAT = [['刀劍', '鍛冶', ['鏽住拔不出鞘的刀', '刀銘被磨掉的短刀', '纏著舊布的長刀']], ['書畫', '禮法', ['受潮起皺的畫卷', '沒有落款的字', '缺了前半本的抄本']], ['茶器', '茶道', ['沾滿泥的茶碗', '裝在破袋裡的小壺', '口沿缺角的水指']], ['藥材', '醫術', ['一截黑褐色的根', '封著蠟的小罐', '聞起來發苦的木片']], ['南蠻物', '算術', ['會自己走針的盒子', '透明的杯子', '寫滿怪字的皮卷']], ['忍具', '忍術', ['夾層裡有東西的煙管', '折得很小的鐵鉤', '看不出用途的竹筒']]];
  var GN = ['雜物', '良品', '上品', '名物'], GV = [6, 55, 150, 420];
  function bag(s) { return s.flags.mono || (s.flags.mono = []); }
  function make(s, c, n) { var r = Math.random() - luck(s) * 0.05 - (n || 0); return { c: c == null ? rnd(6) : c, g: r < 0.07 ? 3 : r < 0.25 ? 2 : r < 0.6 ? 1 : 0, l: rnd(3), k: 0, p: 0 }; }
  function look(x) { return x.k ? GN[x.g] + '・' + CAT[x.c][0] : CAT[x.c][2][x.l]; }
  function eye(s, x) { var v = sk(s, CAT[x.c][1]); if (x.c === 0) v = Math.max(v, sk(s, '武藝') * 0.7); return cl(0.2 + v / 130 + ab(s, '智力') / 500 + luck(s) * 0.05, 0.08, 0.97); }
  function drawMono() {
    var s = G.state, L = bag(s), lord = rank(s) >= 1 && s.career.lordId, top = L.filter(function (x) { return x.k && x.g === 3; }).length, h = '<p>路上的行商人、渡海帶回來的東西，要認出來才值錢。每一類看不同的技藝，認不出來可以下個月再看，或付錢請人鑑定。</p>';
    h += L.length ? '<div class="yo-l">' + L.map(function (x, i) { return '<div><b>' + look(x) + '</b><br><small>' + (x.k ? '值 ' + GV[x.g] + ' 貫' : CAT[x.c][0] + '，看' + CAT[x.c][1] + '，把握 ' + Math.round(eye(s, x) * 100) + '%') + (x.p ? '　' + x.p + ' 貫買的' : '') + '</small><br>' + (x.k ? btn('s' + i, '賣掉') + (lord && x.g >= 2 ? btn('l' + i, '獻給主君') : '') : btn('e' + i, x.t === absM(s) ? '這個月看過了' : '仔細看看', x.t === absM(s)) + btn('m' + i, '請人鑑定（20 貫）', s.gold < 20) + btn('s' + i, '不看了，賣 5 貫')) + '</div>'; }).join('') + '</div>' : '<p>袋子是空的。走街道時，留意挑著擔子的行商人。</p>';
    if (lord) h += '<h3>以名物求一座城</h3><p>主君好感 70、部將以上、手上有兩件名物，就能開口。' + (top ? '現在有名物 ' + top + ' 件。' : '') + btn('castle', '獻上兩件名物，求封一城', top < 2 || rank(s) < 5 || (s.affinity[lord] || 0) < 70 || !castleFor(s)) + '</p>';
    put('mono-panel', h, function (s, a) {
      var L = bag(s), i = +a.slice(1), x = L[i], w;
      if (a === 'castle') { var k = castleFor(s), n = 2; s.flags.mono = L.filter(function (y) { return !(y.k && y.g === 3 && n-- > 0); }); grant(s, k); feat('tb_castle', '一碗換一城', '茶人', '兩件名物擺在主君面前，' + V7Hero.name() + '換回了' + K().by[k].castle + '。'); return s.career.lordName + '把兩件名物看了又看：「' + K().by[k].castle + '，就交給你了。」你成為' + kn(k) + '的城主。'; }
      if (!x) return ''; if (a[0] === 'e') { x.t = absM(s); up(s, CAT[x.c][1], 1); if (Math.random() < eye(s, x)) { x.k = 1; return x.g === 3 ? '你的手停住了。這是名物！' : x.g ? '看出來了：' + look(x) + '，值 ' + GV[x.g] + ' 貫。' : '擦乾淨一看，就是個普通東西。'; } return '翻來覆去看了一晚，還是說不準。下個月再看吧。'; }
      if (a[0] === 'm') { s.gold -= 20; x.k = 1; return '鑑定的人推了推鏡片：「' + look(x) + '，值 ' + GV[x.g] + ' 貫。」'; }
      L.splice(i, 1); if (a[0] === 'l') { w = x.g === 3 ? [70, 14] : [30, 7]; V7Hyojo.addMerit(s, w[0], '獻上' + look(x)); aff(s, s.career.lordId, w[1]); return s.career.lordName + '收下' + look(x) + '，一整天心情都很好。功勳 +' + w[0] + '、好感 +' + w[1] + '。'; }
      w = x.k ? GV[x.g] : 5; s.gold += w; s.flags.monoN = (s.flags.monoN || 0) + (x.k ? w : 0); if (s.flags.monoN >= 3000) feat('tb_eye', '慧眼', '商人', '別人當破爛的東西，' + V7Hero.name() + '一件件認了出來。'); return '賣得 ' + w + ' 貫。';
    });
  }
  function castleFor(s) { var f = s.career && (s.career.fac || 0), cap = V7Kuni.capital(s, f), L = K().kuni.filter(function (q) { return q.i !== cap && V7Kuni.owner(s, q.i) === f && !(s.flags.conq || {})[q.i]; }); return L.length > 1 ? L[0].i : null; }
  function grant(s, k) { s.flags.conq = s.flags.conq || {}; s.flags.conq[k] = 1; if (s.flags.seat == null) s.flags.seat = k; V7Naisei._dbg.dom(k).t = 400; }

  /* ================= 渡海貿易 ================= */
  function back(url) { // 航程中的整面底圖；傳空值收掉
    var e = $('tb-sea'); if (!url) { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.id = 'tb-sea'; document.body.appendChild(e); }
    e.style.cssText = 'position:fixed;inset:0;z-index:8650;background:#0b1420 url(' + url + ') center/cover'; e.hidden = false;
  }
  // 名稱, 單程日數, 風險, 最搶手的貨, 帶回來的東西, 倍率, 一句話
  var PJ = [['朝鮮・釜山', 12, 0.12, '銅', '人參', 1.5, '倭館外排著長長的隊，等通事點名。'], ['琉球・那霸', 20, 0.14, '刀劍', '蘇木', 1.6, '各國的船都在這裡換貨，碼頭上講六種話。'], ['明・寧波', 26, 0.2, '銀', '生絲', 2, '城牆比山還長。牙人撥著算盤走過來。'], ['呂宋・馬尼拉', 45, 0.26, '麵粉', '黃金', 2.4, '石砌的城，鐘聲一天響好幾次。'], ['安南・會安', 55, 0.28, '銅', '沉香', 2.6, '日本町的橋上，有人用鄉音跟你打招呼。'], ['暹羅・阿瑜陀耶', 72, 0.32, '刀劍', '鹿皮', 3, '金色的塔一座接一座。國王的衛隊裡有日本人。'], ['滿剌加', 88, 0.36, '銀', '胡椒', 3.4, '海峽窄得像門縫，天下的船都得從這裡過。']];
  var PC = [['帶方', 12, 0.12, '絹', '人參', 1.5, '樂浪故地，漢話還通。'], ['倭國', 24, 0.2, '銅鏡', '真珠', 1.9, '岸上的人穿著一整塊布，雙手合十向你行禮。'], ['夷洲', 26, 0.22, '鐵器', '鹿皮', 2, '山高得看不見頂，海邊有人敲著木鼓。'], ['交趾', 34, 0.22, '瓷器', '沉香', 2.2, '士家治下，街市比中原還安穩。'], ['林邑', 48, 0.28, '絹', '象牙', 2.6, '象群從林子裡走出來，背上坐著孩子。'], ['扶南', 66, 0.33, '銅鏡', '琉璃', 3.1, '水上的城，家家門口繫著船。']];
  var PORTS = [3, 4, 5, 6, 7, 10, 34, 36, 38, 39, 40, 41, 42, 43, 44, 50, 57, 59, 60, 62], HOLD = [80, 260, 520, 420], SN = ['小早船', '關船', '安宅船', '鐵甲船'], GD = { jp: ['銀', '銅', '刀劍', '麵粉'], cn: ['絹', '銅鏡', '鐵器', '瓷器'] };
  // 開局早的年代，港口還不是後來的樣子
  function seen(p) { var y = G.state.year; return p[0] === '呂宋・馬尼拉' && y < 1571 ? '河口圍著木寨，鼓聲傳得很遠。' : p[0] === '安南・會安' && y < 1595 ? '江邊的市集上，有人用漳州話跟你打招呼。' : p[0] === '暹羅・阿瑜陀耶' && y < 1590 ? '金色的塔一座接一座，街上各國人擠成一片。' : p[6]; }
  function ships(s) { return ((s.flags.sea || {}).ships) || []; }
  function drawVoy() {
    var s = G.state, k = here(s), c = cn(k), P = c ? PC : PJ, V = s.flags.voy || {}, S = ships(s), big = S.length ? Math.max.apply(null, S) : -1, ok = PORTS.indexOf(k) >= 0, pass = (s.flags.pass || 0) >= absM(s), C = s.flags.court || { a: 0 }, busy = s.flags.meirei || s.flags.job, h;
    h = '<p>' + (ok ? '大船泊在外港，水手等著你點頭。' : '<b>' + kn(k) + '沒有能出遠洋的港。</b>到靠西邊、南邊的海港去（' + (c ? '北海、下邳、建業、吳、番禺' : '伊勢、攝津、筑前、肥前、薩摩等') + '）。') + '</p><p>船隊：' + (S.length ? S.map(function (i) { return SN[i]; }).join('、') : '沒有船，要到船塢造關船以上') + '　船標：<b>' + (pass ? '有（剩 ' + (s.flags.pass - absM(s)) + ' 個月）' : '沒有') + '</b></p>';
    h += '<p>' + btn('pass', C.a >= 40 ? '請公家寫一張船標（80 貫，一年）' : rank(s) >= 1 && (s.affinity[s.career.lordId] || 0) >= 50 ? '向主君求一張船標（120 貫，一年）' : '向海商買一張船標（300 貫，一年）', pass || s.gold < passP(s)) + '<small>有船標，海上的賊會讓路，到港少抽一成稅。</small></p>';
    h += '<p>帶去的貨：<select id="tb-g">' + GD[c ? 'cn' : 'jp'].map(function (g) { return '<option>' + g + '</option>'; }).join('') + '</select>　本錢：<select id="tb-n">' + [100, 300, 600, 1200].map(function (n) { return '<option value="' + n + '"' + (n > s.gold || S.length && n > S.reduce(function (t, i) { return t + HOLD[i]; }, 0) ? ' disabled' : '') + '>' + n + ' 貫</option>'; }).join('') + '</select>　<small>船隊載得下 ' + S.reduce(function (t, i) { return t + HOLD[i]; }, 0) + ' 貫的貨</small></p>' + (busy ? '<p style="color:#a33">身上還有主命或差事，辦完才能出海。</p>' : '') + '<div class="yo-l">';
    h += P.map(function (p, i) { var n = V[p[0]] || 0; return '<div><b>' + p[0] + '</b>　單程 ' + p[1] + ' 日<br><small>去過 ' + n + ' 次　' + (n ? '搶手：' + p[3] + '，帶回：' + p[4] : '那裡缺什麼，去了才知道') + '<br>風浪 ' + '▲'.repeat(Math.ceil(p[2] * 10 - 0.5)) + '</small><br>' + btn('v' + i, '揚帆', !ok || big < 1 || busy || s.gold < 100) + '</div>'; }).join('') + '</div>';
    put('voy-panel', h, async function (s, a, b) {
      if (a === 'pass') { s.gold -= passP(s); s.flags.pass = absM(s) + 12; return '一張蓋了印的船標。水手們看了，走路都挺起胸來。'; }
      var g = b.querySelector('#tb-g').value, n = Math.min(+b.querySelector('#tb-n').value || 100, s.gold, ships(s).reduce(function (t, i) { return t + HOLD[i]; }, 0)); try { return await voyage(P[+a.slice(1)], g, n, c); } finally { back(); }
    });
  }
  function passP(s) { return ((s.flags.court || {}).a || 0) >= 40 ? 80 : rank(s) >= 1 && (s.affinity[s.career.lordId] || 0) >= 50 ? 120 : 300; }
  async function atSea(p, st) { // 海上的一段：回傳是否還撐得住
    var s = G.state, w = sk(s, '水軍'), r = Math.random() + luck(s) * 0.05, port = B2 + 'bg_port_' + (st.c ? 'cn' : 'jp') + '.webp', sea = BG + 'pirate.jpg', v, q;
    if (r < p[2] + 0.12) {
      q = cl(0.4 + w / 200 + ab(s, '統御') / 400 + luck(s) * 0.05, 0.3, 0.93); v = await ask({ t: '黑雲壓過來了', d: '桅杆吱嘎作響，浪頭比船還高。老水夫看著你，等你下令。', bg: sea, o: [['降帆，正面頂過去' + pc(q), 'a'], ['繞到島後避風（+8 日）', 'b'], ['丟掉三成的貨保船', 'c']] }); s = G.state;
      if (v === 'b') { G.advanceDays(8); return 1; } if (v === 'c') { st.v *= 0.7; await tell('船輕了', '箱子一個個沉下去。船頭總算抬了起來。', null, sea); return 1; }
      if (Math.random() < q) { up(s, '水軍', 3); await tell('天亮了', '帆破了兩面，人一個沒少。水軍 +3。', null, sea); return 1; }
      st.v *= 0.45; V7Life.tire(s, 25); var S = ships(s), t = ''; if (S.length > 1 && Math.random() < 0.4) { var j = S.indexOf(Math.min.apply(null, S)); t = '一艘' + SN[S[j]] + '沒有跟上來。'; S.splice(j, 1); } await tell('漂了三天', '貨泡了水，剩不到一半。' + t + '體力 −25。', null, sea); return 1;
    }
    if (r < p[2] + 0.3) {
      if (st.pass && Math.random() < 0.7) { await tell('三艘快船', '賊船靠過來，看見桅上的船標，轉舵走了。', null, sea); return 1; }
      var fee = Math.round(st.v * 0.25); v = await ask({ t: '三艘快船圍上來', d: '「留下過海錢！」刀子在日頭下閃個不停。', img: CH + 'm_pirate_sengoku.webp', bg: sea, o: [['拔刀迎戰', 'a'], ['交出四分之一的貨（約 ' + fee + ' 貫）', 'b']] });
      if (v === 'b') { st.v -= fee; return 1; } $('tb-sea') && ($('tb-sea').hidden = true); var win = await brawl({ n: 3, lv: 2, name: '海賊', title: '海上惡戰', solo: false, scene: 'field' }); s = G.state; back(sea);
      if (win) { var g = 60 + rnd(80); s.gold += g; fame(s, 2); up(s, '水軍', 3); await tell('賊船退了', '你從他們船上搬回 ' + g + ' 貫。名望 +2、水軍 +3。', null, sea); } else { st.v *= 0.5; V7Life.tire(s, 20); await tell('被搶了一半', '他們只搬走看得上眼的，把你綁在桅杆上。體力 −20。', null, sea); } return 1;
    }
    if (r < p[2] + 0.42) { v = await ask({ t: '海上有個人', d: '一塊破船板上趴著個人，嘴唇都裂了。水桶也只剩一半。', bg: sea, o: [['拉他上來，分他水喝', 'a'], ['水不夠了，別停船', 'b']] }); s = G.state; if (v === 'a') { fame(s, 2); up(s, '交涉', 3); st.guide = 1; await tell('他會說當地話', '原來是個通事。到了港口，他替你說了不少好話。名望 +2、交涉 +3。', null, sea); } return 1; }
    await tell('風平浪靜', ['飛魚跳上甲板，晚飯有著落了。', '夜裡的海發著光，像有人撒了一把星星。', '老水夫教你看雲認風。'][rnd(3)], null, port); return 1;
  }
  async function voyage(p, g, n, c) {
    var s = G.state, V = s.flags.voy || (s.flags.voy = {}), st = { v: n, c: c, pass: (s.flags.pass || 0) >= absM(s) }, port = B2 + 'bg_port_' + (c ? 'cn' : 'jp') + '.webp', home = here(s), first = !V[p[0]], mono = 0; s.gold -= n; back(port);
    await tell('揚帆・' + p[0], '帶著' + g + '，船隊離了' + kn(home) + '的港。岸上的人越來越小。', null, port);
    G.advanceDays(Math.round(p[1] / 2)); back(BG + 'pirate.jpg'); await atSea(p, st); back(port); G.advanceDays(Math.round(p[1] / 2)); if (G.state.ending) return ''; s = G.state;
    var hot = g === p[3], m = (hot ? 1.25 : 0.95) * (1 + Math.min(0.2, (V[p[0]] || 0) * 0.04)) * (st.pass ? 1 : 0.9), q = cl(0.35 + sk(s, '交涉') / 180 + ab(s, '外交') / 400 + (st.guide ? 0.15 : 0), 0.2, 0.95);
    var v = await ask({ t: p[0], d: seen(p) + (hot ? '你帶的' + g + '，正是這裡最缺的！' : '你帶的' + g + '，這裡的人看了看，不算太稀罕。這裡最想要的是' + p[3] + '。'), bg: port, o: [['照行情賣掉', 'a'], ['抬高價錢再談' + pc(q), 'b'], ['宴請當地的大商人（花掉一成貨款）', 'c']] }); s = G.state;
    if (v === 'b') { var w = Math.random() < q; m *= w ? 1.3 : 0.75; up(s, '交涉', 3); await tell(w ? '成交' : '僵住了', w ? '對方伸出手指比了個數，你點了頭。賣價多了三成。' : '拖了幾天，別家的船先到了，只好便宜賣。', null, port); } if (v === 'c') { m *= 0.9; V[p[0]] = (V[p[0]] || 0) + 2; await tell('酒過三巡', '他們記住了你的名字，下次來會更好談。', null, port); }
    var cash = Math.round(st.v * m), x = await ask({ t: '回程裝什麼？', d: '貨賣得 ' + cash + ' 貫。回去之前，總得把船艙裝滿。', bg: port, o: [['裝滿' + p[4] + '（回去賣約 ' + p[5] + ' 倍）', 'a'], ['一半' + p[4] + '，一半收些認不得的舊物', 'b'], ['帶錢回去就好', 'c']] });
    var ret = { v: x === 'c' ? 0 : x === 'b' ? cash * 0.5 : cash, c: c, pass: st.pass, guide: 0 }, coin = x === 'c' ? cash : 0; if (x === 'b') mono = cl(1 + Math.floor(cash / 220), 1, 4);
    G.advanceDays(Math.round(p[1] / 2)); back(BG + 'pirate.jpg'); await atSea(p, ret); back(port); G.advanceDays(Math.round(p[1] / 2)); if (G.state.ending) return ''; s = G.state; s.flags.kuni = home; s.flags.pos = null;
    var gain = Math.round(coin + ret.v * (p[5] * (0.9 + Math.random() * 0.2))), B = bag(s), i, got = 0; for (i = 0; i < mono && B.length < 14; i++) { B.push(make(s, Math.random() < 0.5 ? 4 : null, 0.08)); got++; } s.gold += gain; V[p[0]] = (V[p[0]] || 0) + 1; up(s, '水軍', 4); up(s, '算術', 3); fame(s, first ? 5 : 2);
    var pt = V7Hyojo.pathOf(s); if (pt && pt.id !== 'ninja' && gain > n) V7Hyojo.addMerit(s, Math.min(200, Math.round((gain - n) / 8)), '渡海貿易'); if (first) feat('tb_v1', '渡海之人', '商人', V7Hero.name() + '的船到過' + p[0] + '，又平安回來了。'); if ((c ? PC : PJ).every(function (y) { return V[y[0]]; })) feat('tb_v7', '七海通商', '商人', '從近海到南洋，每一個港口都認得' + V7Hero.name() + '的旗。');
    var t = '船隊平安回港。' + (x === 'c' ? '' : p[4] + '一上岸就被搶光。') + '收回 ' + gain + ' 貫（本錢 ' + n + '，' + (gain >= n ? '賺 ' + (gain - n) : '賠 ' + (n - gain)) + '）' + (got ? '，還有 ' + got + ' 件認不得的舊物，可以到「舊物鑑定」慢慢看' : '') + '。名望 +' + (first ? 5 : 2) + '。'; await tell('歸港', t, null, port); return t;
  }

  /* ================= 放貸與特產開發 ================= */
  var WHO = [['想翻修店面的布商', 80, 0.12, 0.05], ['女兒要出嫁的農家', 40, 0.1, 0.06], ['周轉不過來的米商', 200, 0.18, 0.12], ['修城缺錢的小領主', 400, 0.25, 0.18], ['跑船賠了本的船主', 260, 0.35, 0.3], ['賭輸了想翻本的浪人', 60, 0.6, 0.48], ['要買鐵砲的地侍', 320, 0.3, 0.22], ['要修本堂的寺院', 150, 0.08, 0.02]];
  function drawLoan() {
    var s = G.state, k = here(s), L = s.flags.loan || (s.flags.loan = []), O = [0, 1, 2].map(function (i) { return hs('ln' + k + absM(s)) + i * 3; }).map(function (i) { return i % 8; }), T = s.flags.toku || {}, tl = T[k] || 0, sp = String(K().by[k].sp).split('、')[0], tc = 150 * (tl + 1), q = tokuP(s, tl), h = '<h3>放貸</h3><p>借出三個月。利息越高越容易收不回來，算術好就看得出誰靠得住。</p><div class="yo-l">';
    h += O.map(function (i) { var w = WHO[i]; return '<div><b>' + w[0] + '</b><br><small>借 ' + w[1] + ' 貫，利息 ' + Math.round(w[2] * 100) + '%　' + (sk(s, '算術') >= 40 ? '收不回來的機會約 ' + Math.round(w[3] * 100) + '%' : '看不出靠不靠得住') + '</small><br>' + btn('o' + i, '借給他', s.gold < w[1] || L.length >= 6 || once(s, 'ln' + k + i)) + '</div>'; }).join('') + '</div>';
    h += L.length ? '<p><b>外面的帳</b></p>' + L.map(function (x, i) { var due = Math.round(x.p * (1 + x.r)); return '<p>' + esc(x.n) + '　' + due + ' 貫　' + (x.bad ? '<b style="color:#a33">賴帳</b> ' + btn('t' + i, '講道理（交涉）', once(s, 'dun' + i)) + btn('f' + i, '堵在門口（武力）', once(s, 'dun' + i)) + btn('x' + i, '當面撕掉借據') : '還有 ' + Math.max(0, x.due - absM(s)) + ' 個月') + '</p>'; }).join('') : '';
    h += '<h3>特產開發</h3><p>' + kn(k) + '的「' + esc(sp) + '」：<b>' + ['還是土產', '有了改良品', '做成了精細的工藝', '天下聞名'][tl] + '</b>' + (tl ? '，每月分紅 ' + inc(tl) + ' 貫' : '') + '</p>' + (tl < 3 ? '<p>' + btn('toku', '找工匠一起改良（' + tc + ' 貫、20 日）' + pc(q), s.gold < tc) + '<small>看算術、政治與開墾。</small></p>' : '');
    var own = Object.keys(T).filter(function (i) { return T[i]; }); if (own.length) h += '<p>各地合計每月分紅 ' + own.reduce(function (t, i) { return t + inc(T[i]); }, 0) + ' 貫：' + own.map(function (i) { return K().by[i].n; }).join('、') + '</p>';
    put('loan-panel', h, function (s, a) {
      var L = s.flags.loan, i = +a.slice(1), x = L[i], w; if (a === 'toku') { s.gold -= tc; G.advanceDays(20); s = G.state; up(s, '算術', 2); up(s, '開墾', 2); if (Math.random() >= q) return '試了幾十種做法，成品還是差一口氣。經驗倒是留下來了。算術、開墾 +2。'; var T = s.flags.toku || (s.flags.toku = {}); T[k] = tl + 1; fame(s, tl + 1); if (Object.keys(T).filter(function (j) { return T[j] >= 3; }).length >= 3) feat('tb_toku', '物產之祖', '商人', '三個地方的名產，都是' + V7Hero.name() + '帶著工匠做出來的。'); return ['改良過的' + sp + '一上架就賣光。', '城裡的大店開始指名要這裡的' + sp + '。', sp + '成了送禮的首選，連京裡都來訂。'][tl] + '每月分紅 ' + inc(tl + 1) + ' 貫、名望 +' + (tl + 1) + '。'; }
      if (a[0] === 'o') { w = WHO[i]; s.gold -= w[1]; mark(s, 'ln' + k + i); L.push({ n: w[0], p: w[1], r: w[2], q: w[3], due: absM(s) + 3 }); return '借據一式兩份，按了手印。三個月後收 ' + Math.round(w[1] * (1 + w[2])) + ' 貫。'; }
      if (a[0] === 'x') { L.splice(i, 1); fame(s, 3); return '你把借據撕成兩半。這件事很快就傳開了。名望 +3。'; }
      mark(s, 'dun' + i); var t = a[0] === 't', p = t ? 0.25 + sk(s, '交涉') / 160 + ab(s, '外交') / 400 : 0.3 + ab(s, '武力') / 170; w = Math.round(x.p * (1 + x.r)); if (Math.random() < p) { L.splice(i, 1); s.gold += w; if (t) up(s, '交涉', 2); else { V7Diplomacy_inf(s, 1); } return (t ? '你一條一條算給他聽，他低著頭去開了箱子。' : '你在門口坐了一天，鄰居都出來看。他把錢扔了出來。') + '收回 ' + w + ' 貫' + (t ? '、交涉 +2' : '、惡名 +1') + '。'; } return t ? '他哭窮哭了一下午，你一文也沒拿到。下個月再來。' : '他從後門溜了。下個月再來。';
    });
  }
  function V7Diplomacy_inf(s, n) { var D = s.flags.dipl; if (D) D.infamy = Math.max(0, (D.infamy || 0) + n); }
  function inc(l) { return [0, 10, 24, 45][l]; }
  function tokuP(s, l) { return cl(0.5 + sk(s, '算術') / 300 + sk(s, '開墾') / 400 + ab(s, '政治') / 500 - l * 0.15, 0.2, 0.92); }

  /* ================= 出奔與追手 ================= */
  function pathQuit() { // 生涯路線卡片下方加一個「離開」
    var b = $('path-panel'), s = G.state, p = V7Hyojo.pathOf(s); if (!b) return; var nk = s.flags.nuke, d = document.createElement('div'); if (nk) d.innerHTML = '<p style="color:#a33"><b>追手</b>：' + (nk.t === 'ninja' ? '里' : '海賊眾') + '還會派 ' + nk.left + ' 批人來。走在街道上要小心。</p>'; if (!p) { if (nk) b.appendChild(d); return; }
    var N = V7Hyojo.PATHS[p.id].n, no = !free() || s.flags.meirei, x = document.createElement('button'); x.textContent = p.id === 'merchant' ? '退出商號（名望 −3）' : p.id === 'ninja' ? '抽忍：連夜逃出忍里' : '離開海賊眾'; x.disabled = !!no; x.style.marginTop = '8px'; d.appendChild(x); if (no) { var m = document.createElement('small'); m.textContent = '　手上還有主命，辦完再說。'; d.appendChild(m); } b.appendChild(d);
    x.onclick = async function () {
      if (!free()) return; sail = 1; try {
        var o = p.id === 'merchant' ? [['收拾算盤，好好道別', 'y'], ['再想想', 'n']] : [['付 300 貫，請頭領放人', 'pay', s.gold < 300], ['趁夜離開，不告而別', 'y'], ['再想想', 'n']], v = await ask({ t: { merchant: '離開商號', ninja: '抽忍', pirate: '離開海賊眾' }[p.id], d: p.id === 'ninja' ? '知道太多的人，里不會輕易放走。逃出去，追手會跟你好一陣子。' : p.id === 'pirate' ? '上了船就是一家人。不說一聲就走，他們會當成背叛。' : '夥計們停下手邊的事，看著你。', bg: BG + (p.id === 'ninja' ? 'ninja.jpg' : p.id === 'pirate' ? 'pirate.jpg' : 'dlg_hall.jpg'), o: o }); if (v === 'n') return; s = G.state;
        s.flags.path = null; s.flags.peers = null; if (s.flags.gd && s.flags.gd.mg) s.flags.gd.mg = null; if (v === 'pay') s.gold -= 300; else if (p.id === 'merchant') fame(s, -3); else { fame(s, -2); s.flags.nuke = { t: p.id, left: p.id === 'ninja' ? 3 : 2, lv: Math.min(3, p.lv), m: absM(s) }; } G._pushLog('你離開了' + N + '，重新成為浪人。'); V7Hyojo.toast('你離開了' + N);
      } finally { sail = 0; } R();
    };
  }
  function roadEv() {
    var EV = V7Roads._dbg.EV; // 掛進路上遭遇
    EV.curio = { w: 3, ok: function (s) { return s.gold >= 20 && bag(s).length < 14; }, run: async function (s, c) {
      var L = [make(s), make(s), make(s)], P = L.map(function (x) { return 15 + rnd(8) * 5 + (x.g > 1 ? rnd(3) * 10 : 0); }), v = await ask({ t: '挑擔子的行商人', d: '他把擔子放在樹蔭下，掀開布。「都是老東西，我也說不出來歷，您自己看。」', img: CH + 'm_merchant_sengoku.webp', o: L.map(function (x, i) { return [CAT[x.c][2][x.l] + '（' + CAT[x.c][0] + '，' + P[i] + ' 貫）', i, s.gold < P[i]]; }).concat([['不買，只問問路', 'n']]) }); s = G.state;
      if (v === 'n') return 0; var x = L[v]; s.gold -= P[v]; x.p = P[v]; bag(s).push(x); await tell('買下了', '你把它包好收進行李。到城裡的「舊物鑑定」再慢慢看。'); return 0;
    } };
    EV.oite = { w: 14, ok: function (s) { var k = s.flags.nuke; return !!(k && k.left > 0 && k.m !== absM(s)); }, run: async function (s) {
      var k = s.flags.nuke, nin = k.t === 'ninja', p = cl(sk(s, '忍術') / 150 + ab(s, '智力') / 300, 0.1, 0.85); k.m = absM(s); var v = await ask({ t: nin ? '竹林裡沒有鳥叫' : '岔路口的熟面孔', d: nin ? '你停下腳步。前後左右，都是你認得的腳步聲。「里的規矩，你清楚。」' : '「不說一聲就走，當大家是什麼？」幾個曬得黝黑的漢子堵住了路。', img: CH + (nin ? 'm_ninja_sengoku.webp' : 'm_pirate_sengoku.webp'), bg: BG + (nin ? 'tac_bamboo.jpg' : 'tac_coast.jpg'), o: [['應戰', 'f'], ['甩開他們' + pc(p), 'r'], ['留下 150 貫買路', 'p', s.gold < 150]] }); s = G.state;
      if (v === 'p') { s.gold -= 150; k.left--; } else if (v === 'r') { if (Math.random() < p) { await tell('甩掉了', '你在溪水裡走了半天，腳印斷在對岸。他們還會再來。'); return 1; } V7Life.tire(s, 25); await tell('挨了一刀', '你帶著傷逃進農家，躺了三天。體力 −25。'); return 3; }
      else { var w = await brawl({ n: 2 + (k.left > 1 ? 1 : 2), lv: k.lv, name: nin ? '追忍' : '海賊', title: '追手', solo: false, cls: nin ? 'kunai' : 'blade', scene: 'field' }); s = G.state; if (!w) { V7Life.tire(s, 30); s.gold = Math.max(0, s.gold - 60); await tell('倒在路旁', '他們以為你死了。你醒來時，天已經黑了。體力 −30、−60 貫。'); return 4; } k.left--; fame(s, 2); }
      if (k.left <= 0) { s.flags.nuke = null; await tell('最後一批', nin ? '領頭的把刀插回鞘裡：「里當你死了。以後別回來。」' : '領頭的吐了口血沫，笑了：「行，你走吧。」', null, BG + (nin ? 'tac_bamboo.jpg' : 'tac_coast.jpg')); feat('tb_nuke', nin ? '抽忍' : '斷纜', nin ? '忍者' : '海賊', V7Hero.name() + '擺脫了所有追手，從此是自由之身。'); } return 0;
    } };
  }

  /* ================= 每月：收帳、分紅、謀反 ================= */
  function month(s) {
    var L = s.flags.loan || [], g = 0, T = s.flags.toku || {}, t = 0; s.flags.loan = L.filter(function (x) { if (x.bad || x.due > absM(s)) return true; if (Math.random() < x.q - luck(s) * 0.03) { x.bad = 1; G._pushLog('【放貸】' + x.n + '賴帳，借出去的 ' + x.p + ' 貫收不回來。'); return true; } g += Math.round(x.p * (1 + x.r)); return false; }); if (g) { s.gold += g; G._pushLog('【放貸】連本帶利收回 ' + g + ' 貫。'); }
    Object.keys(T).forEach(function (k) { t += inc(T[k]); }); if (t) { s.gold += t; G._pushLog('【特產】各地分紅 ' + t + ' 貫。'); }
    var R0 = ((s.flags.ret || {}).list || []).filter(function (m) { return m.kuni != null && m.loy < 35 && (s.flags.conq || {})[m.kuni]; }); if (!s.flags.tbR && Object.keys(s.flags.conq || {}).length >= 2 && R0.length && Math.random() < 0.18) s.flags.tbR = R0[rnd(R0.length)].id;
  }
  async function revolt() {
    var s = G.state, id = s.flags.tbR, m = ((s.flags.ret || {}).list || []).filter(function (x) { return x.id === id; })[0], c = chr(id); s.flags.tbR = null; if (!m || !c || m.kuni == null || !(s.flags.conq || {})[m.kuni]) return; sail = 1;
    try {
      var k = m.kuni, q = K().by[k], out = function () { var S = G.state; S.flags.ret.list = S.flags.ret.list.filter(function (x) { return x.id !== id; }); }, lose = function () { var S = G.state, me = V7Kuni.myFac(S), f = V7Kuni.neighbors(k).map(function (j) { return V7Kuni.owner(S, j); }).filter(function (o) { return o != null && o >= 0 && o !== me; })[0]; delete S.flags.conq[k]; if (S.flags.seat === k) delete S.flags.seat; if (f != null) { S.flags.facOv = S.flags.facOv || {}; S.flags.facOv[k] = f; } out(); return f; };
      var v = await ask({ t: c.name + '閉城不出', d: '快馬帶來消息：' + c.name + '關上了' + q.castle + '的城門，說從今天起不再聽你號令。他的忠誠早就只剩 ' + Math.round(m.loy) + ' 了。', img: V7Axis.face(id), bg: B2 + 'bg_council_' + (q.land === 'cn' ? 'cn' : 'jp') + '.webp', o: [['單騎到城下，要他出來說清楚', 'd'], ['送 300 貫去安撫', 'g', s.gold < 300], ['由他去吧', 'n']] }); s = G.state;
      if (v === 'g') { s.gold -= 300; m.loy = 60; await tell('城門開了', c.name + '親自出城迎接，跪在路中央。忠誠回到 60。', V7Axis.face(id)); }
      else if (v === 'd') { var w = await new Promise(function (ok) { V7Grid2.startDuel(G, function () { }, { bId: id, done: function (z) { setTimeout(function () { ok(!!z); }, 30); } }); }); if (w) { out(); fame(G.state, 4); await tell('兵變平息', c.name + '丟下刀，被人扶著走了。' + q.castle + '還是你的。名望 +4。', V7Axis.face(id)); } else { lose(); fame(G.state, -4); await tell('失了一城', '你敗在自己家臣手下。' + kn(k) + '不再是你的了。名望 −4。', V7Axis.face(id)); } }
      else { var f = lose(); await tell('少了一面旗', q.castle + '換了旗號' + (f != null ? '，投向' + K().fac[f].n : '') + '。', V7Axis.face(id)); }
      G._pushLog('【謀反】' + c.name + '在' + q.castle + '起事。');
    } finally { sail = 0; } R();
  }

  function init(g, r) {
    G = g; R = r; var ref = $('siege-card'); [['yado-card', '旅宿', 'yado-panel'], ['fuse-card', '求籤與布施', 'fuse-panel'], ['mono-card', '舊物鑑定', 'mono-panel'], ['voy-card', '渡海貿易', 'voy-panel'], ['loan-card', '放貸與特產開發', 'loan-panel']].forEach(function (a) { var x = document.createElement('section'); x.className = 'card'; x.id = a[0]; x.style.gridColumn = '1/-1'; x.innerHTML = '<h2>' + a[1] + '</h2><div id="' + a[2] + '"></div>'; ref.parentNode.insertBefore(x, ref); });
    roadEv(); var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function () { var x = am.apply(this, arguments); try { month(this.state); } catch (e) { console.error('v7 tabi', e); } return x; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    var where = null, prev = window.V7AfterRender; window.V7AfterRender = function () {
      if (prev) prev.apply(this, arguments); var s = G.state; if (!s || !V7Kuni.K) return; var w = here(s) + '_' + absM(s); if (w !== where) { where = w; if (!keep) msg = {}; } keep = 0; [drawYado, drawFuse, drawMono, drawVoy, drawLoan, pathQuit].forEach(function (f) { try { f(); } catch (x) { console.error('v7 tabi', x); } });
      if (s.flags.tbR && free() && !V7Roads.open && !document.querySelector('#sc-ov,#ax-ov,#dlg-ov,.sga-ov')) setTimeout(function () { if (G.state.flags.tbR && free() && !V7Roads.open) revolt(); }, 60);
    };
  }
  window.V7Tabi = { init: init, luck: luck, get busy() { return !!sail; }, _dbg: { make: make, bag: bag, voyage: voyage, PJ: PJ, PC: PC, month: month, revolt: revolt, guests: guests, castleFor: castleFor } };
})();
