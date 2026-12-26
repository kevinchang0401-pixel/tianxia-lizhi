/* v8.11 茶人與限定設施：窯場燒茶器、茶席牽線、職人宅掛軸屏風、南蠻商館、名醫宅、酒場保鏢。
 * 規則類別對照《太閤立志傳Ⅴ》的公開說明與攻略；文字、數值、程式皆自寫。CSS 沿用 v7_yoko 的 yo-m、yo-l。
 * 狀態：flags.chaki 追加自製品 {t,g,ok:true,k:1,p,me:1,nm 銘}、flags.kama 名物件數、flags.deco=[{n,g}] 家中擺設（最多四件）、flags.pax=[{a,b,m 到期月}] 兩家和睦、
 *       flags.nbn 有南蠻商館介紹信、flags.yoj={n,im,lv,m 到期月} 保鏢、flags.tkm={鍵:月} 每月一次的事。 */
(function () {
  'use strict';
  var G, R, msg = {}, keep = 0, on = 0, ui = { c: 0, f: 0 }, B2 = '../assets/art2/bg/', FK = '../assets/art2/town/folk/';
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function absM(s) { return s.year * 12 + s.month; }
  function K() { return V7Kuni.K; }
  function here(s) { var k = s.flags.kuni; return k == null || !K().by[k] ? 0 : k; }
  function cn(k) { return K().by[k].land === 'cn'; }
  function kn(k) { return K().by[k].n + (cn(k) ? '' : '國'); }
  function fn(f) { return (K().fac[f] || {}).n || '地方勢力'; }
  function sk(s, k) { return (s.skills && s.skills[k]) || 0; }
  function ab(s, k) { return (s.abil && s.abil[k]) || 40; }
  function up(s, k, n) { s.skills[k] = cl(sk(s, k) + n, 0, 100); }
  function fame(s, n) { s.stats.名望 = cl(s.stats.名望 + n, 0, 100); }
  function aff(s, id, n) { s.affinity[id] = cl((s.affinity[id] || 0) + n, 0, 100); }
  function hs(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 131 + t.charCodeAt(i)) % 1000003; return h; }
  function chr(id) { return G.getCharacterById(id); }
  function once(s, k) { return (s.flags.tkm || {})[k] === absM(s); }
  function mark(s, k) { (s.flags.tkm = s.flags.tkm || {})[k] = absM(s); }
  function pc(p) { return '（把握 ' + Math.round(p * 100) + '%）'; }
  function free() { var s = G.state; return s && !s.pendingEventId && !s.ending && !on; }
  function log(t) { G._pushLog(t); }
  function go(d) { V7Axis.T.spend(d); }
  function pic(n, h) { return '<img src="' + FK + n + '.webp" alt="" style="float:left;height:' + (h || 84) + 'px;width:' + Math.round((h || 84) * 0.7) + 'px;object-fit:cover;object-position:top;margin-right:9px;border-radius:6px">'; }
  function btn(a, t, no) { return '<button data-tk="' + a + '"' + (no || !free() ? ' disabled' : '') + '>' + t + '</button> '; }
  function put(id, h, f) { var b = $(id); if (!b) return; b.innerHTML = h + '<p class="yo-m">' + esc(msg[id] || '') + '</p>'; b.querySelectorAll('[data-tk]').forEach(function (e) { e.onclick = function () { if (!free()) return; var t = f(G.state, e.dataset.tk, b); if (t != null) { msg[id] = t; keep = 1; } R(); }; }); }

  /* ================= 窯場 ================= */
  var CLAY = [['附近的田土', 20, 0, '不吸水，燒久了就裂。'], ['細篩過的白土', 60, 1, '均勻、聽話，火候中等最漂亮。'], ['山裡的粗砂土', 150, 2, '帶著石粒，慢慢燒才會流下自然的釉。']], FIRE = [['短火急燒（5 日）', 5], ['中火（8 日）', 8], ['柴窯慢燒（12 日）', 12]], KD = ['茶碗', '茶入', '花入'];
  var NM = ['朝霧', '殘雪', '遠山', '夜雨', '松風', '初雁', '薄暮', '漣', '枯野', '曉月', '雲居', '深山'];
  function drawKama() {
    var s = G.state, L = (s.flags.chaki || []).length, h = '<p>自己揉土、自己看火。' + (cn(here(s)) ? '這裡的窯，一燒就是好幾代人。' : '燒出來的茶器可以在「茶器鑑定」賣掉，也能拿來待客。') + '</p><p><b>選土</b>　' + CLAY.map(function (c, i) { return btn('c' + i, (ui.c === i ? '● ' : '') + c[0] + '（' + c[1] + ' 貫）', ui.c === i); }).join('') + '<br><small>' + CLAY[ui.c][3] + '</small></p><p><b>火候</b>　' + FIRE.map(function (c, i) { return btn('f' + i, (ui.f === i ? '● ' : '') + c[0], ui.f === i); }).join('') + '</p><p><b>要做什麼？</b>　' + KD.map(function (n, i) { return btn('k' + i, n, s.gold < CLAY[ui.c][1] || L >= 12); }).join('') + '</p><p><small>茶道與鍛冶越高，成品越好。土和火候要配得上。' + (L >= 12 ? '手上的茶器太多了，先賣掉幾件。' : '') + (s.flags.kama ? '　你已燒出 ' + s.flags.kama + ' 件名物。' : '') + '</small></p>';
    put('kama-panel', h, function (s, a) {
      var i = +a[1]; if (a[0] === 'c') { ui.c = i; return ''; } if (a[0] === 'f') { ui.f = i; return ''; }
      var c = CLAY[ui.c], fit = 20 - Math.abs(ui.f - c[2]) * 18, q = sk(s, '茶道') * 0.42 + sk(s, '鍛冶') * 0.12 + ui.c * 8 + fit + Math.random() * 38, g = q >= 92 ? 3 : q >= 68 ? 2 : q >= 44 ? 1 : q >= 18 ? 0 : -1; s.gold -= c[1]; go(FIRE[ui.f][1]); s = G.state; up(s, '茶道', 2); up(s, '鍛冶', 1);
      if (g < 0) return '打開窯門，裡面只剩碎片。老窯工拍拍你的肩：「土會記得，手也會記得。」茶道 +2。';
      var x = { t: i, g: g, ok: true, k: 1, p: c[1], me: 1 }; if (g === 3) { s.flags.kama = (s.flags.kama || 0) + 1; x.nm = NM[(hs('nm' + absM(s)) + s.flags.kama) % NM.length]; fame(s, 4); if (s.flags.kama === 3) G.addFeat({ id: 'tk_kama', name: '一窯三名物', path: '茶人', summary: V7Hero.name() + '親手燒的三件茶器，後來各自有了名字和主人。' }); } (s.flags.chaki = s.flags.chaki || []).push(x);
      return ['一件日用的' + KD[i] + '，盛飯倒是不錯。', '良品！' + KD[i] + '的線條乾淨，釉也上得勻。', '上品！窯工們圍過來看了很久，沒有人說話。', '名物！灰釉在肩上流成一道，像是天快亮時的顏色。取銘「' + x.nm + '」，名望 +4。'][g] + '茶道 +2。';
    });
  }

  /* ================= 茶席牽線 ================= */
  function deco(s) { return (s.flags.deco || []).reduce(function (t, x) { return t + x.g; }, 0); }
  function guests(s) { return Object.keys(s.affinity || {}).filter(function (i) { return s.affinity[i] >= 20 && chr(i) && V7World.same(i) && i !== V7Hero.cid(); }).sort(function (a, b) { return s.affinity[b] - s.affinity[a]; }).slice(0, 40); }
  function kind(s, a, b) { // 兩位客人湊在一起能談什麼
    var x = V7Kuni.affil(chr(a)), y = V7Kuni.affil(chr(b)); if (a === b) return { t: '要請兩位不同的客人。' }; if (x == null && y == null) return { t: '兩位都沒有主家，只能聊聊風月。', k: 'chat' }; if (x === y) return { t: '兩位本來就是同一家的人，談談家常。', k: 'chat' };
    if (x == null || y == null) { var r = x == null ? a : b, l = x == null ? b : a; if (V7Kuni.taken(s, r)) return { t: chr(r).name + '已經是你的家臣。', k: 'chat' }; return { k: 'hire', r: r, l: l, f: V7Kuni.affil(chr(l)), t: '把沒有主家的' + chr(r).name + '，推舉給' + fn(V7Kuni.affil(chr(l))) + '的' + chr(l).name + '。' }; }
    if (x < 0 || y < 0) return { t: '其中一位是自己人，聊聊天就好。', k: 'chat' }; if ((s.flags.pax || []).some(function (p) { return (p.a === x && p.b === y || p.a === y && p.b === x) && p.m > absM(s); })) return { t: fn(x) + '與' + fn(y) + '正處在和睦期。', k: 'chat' };
    return { k: 'pax', a: x, b: y, t: '替' + fn(x) + '與' + fn(y) + '牽線，讓兩家一年內不動干戈。' };
  }
  function pH(s, a, b, k) { return cl((k === 'pax' ? 0.12 : 0.3) + sk(s, '茶道') / 260 + sk(s, '交涉') / 400 + ((s.affinity[a] || 0) + (s.affinity[b] || 0)) / 500 + deco(s) * 0.02, 0.1, 0.93); }
  function drawHashi() {
    var s = G.state, L = guests(s), h = '<p>一張茶席請兩位客人，讓本來沒有交集的人坐在一起。每月一次，5 日，茶點與場地 60 貫。家裡擺的掛軸、屏風越好，越容易談成。</p>';
    if (L.length < 2) return put('hashi-panel', h + '<p>要先有兩位好感 20 以上的朋友。</p>', function () { }); if (!ui.a || L.indexOf(ui.a) < 0) ui.a = L[0]; if (!ui.b || L.indexOf(ui.b) < 0) ui.b = L[1];
    var o = kind(s, ui.a, ui.b), p = o.k && o.k !== 'chat' ? pH(s, ui.a, ui.b, o.k) : 1; function sel(n, v) { return '<select data-g="' + n + '">' + L.map(function (i) { var f = V7Kuni.affil(chr(i)); return '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>' + esc(chr(i).name) + '（' + (f == null ? '無主' : f < 0 ? '自家' : fn(f)) + '，好感 ' + s.affinity[i] + '）</option>'; }).join('') + '</select> '; }
    h += '<div style="display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap;margin:6px 0">' + [ui.a, ui.b].map(function (i) { return V7Pic.face(V7Axis.face(i), 92, 106, { ch: esc(chr(i).name[0]) }); }).join('<b style="align-self:center">與</b>') + '</div><p>' + sel('a', ui.a) + sel('b', ui.b) + '</p><p>' + esc(o.t) + '</p><p>' + btn('go', '奉茶' + (p < 1 ? pc(p) : ''), !o.k || s.gold < 60 || once(s, 'hashi')) + (once(s, 'hashi') ? '<small>這個月已經辦過茶席。</small>' : '') + '</p>';
    put('hashi-panel', h, function (s) {
      var o = kind(s, ui.a, ui.b), A = chr(ui.a), B = chr(ui.b), p = pH(s, ui.a, ui.b, o.k), w = Math.random() < p; mark(s, 'hashi'); s.gold -= 60; go(5); s = G.state; up(s, '茶道', 2);
      if (o.k === 'chat') { aff(s, ui.a, 6); aff(s, ui.b, 6); return '爐上的水響了一整個下午。' + A.name + '與' + B.name + '都說，下次換他們請。好感各 +6、茶道 +2。'; }
      if (!w) { aff(s, ui.a, 2); aff(s, ui.b, 2); return '兩位客人都很有禮貌，有禮貌得像隔著一條河。這次沒談成，好感各 +2。'; } up(s, '交涉', 2); aff(s, ui.a, 10); aff(s, ui.b, 10);
      if (o.k === 'hire') { (s.flags.hire = s.flags.hire || {})[o.r] = o.f; fame(s, 2); s.gold += 120; s.flags.hashi = (s.flags.hashi || 0) + 1; log('【牽線】經你推舉，' + chr(o.r).name + '投入' + fn(o.f) + '。'); done(s); return chr(o.l).name + '放下茶碗：「明天就跟我走吧。」' + chr(o.r).name + '從此是' + fn(o.f) + '的人。謝禮 120 貫、名望 +2、好感各 +10。'; }
      (s.flags.pax = s.flags.pax || []).push({ a: o.a, b: o.b, m: absM(s) + 12 }); s.flags.arm = (s.flags.arm || []).filter(function (x) { var t = V7Kuni.owner(s, x.b); return x.siege || !(x.f === o.a && t === o.b || x.f === o.b && t === o.a); }); fame(s, 4); s.gold += 200; s.flags.hashi = (s.flags.hashi || 0) + 1; log('【牽線】在你的茶席上，' + fn(o.a) + '與' + fn(o.b) + '約定一年內不動干戈。'); done(s); return '兩人喝了同一碗茶。' + fn(o.a) + '與' + fn(o.b) + '約定，一年內不動干戈。謝禮 200 貫、名望 +4、好感各 +10。';
    });
    $('hashi-panel').querySelectorAll('[data-g]').forEach(function (e) { e.onchange = function () { ui[e.dataset.g] = e.value; msg['hashi-panel'] = ''; drawHashi(); }; });
  }
  function done(s) { if (s.flags.hashi === 5) G.addFeat({ id: 'tk_hashi', name: '茶中宰相', path: '茶人', summary: '五樁大事，都是在' + V7Hero.name() + '的茶席上談成的，沒有一樁見過血。' }); }
  function pax(s, a, b) { return (s.flags.pax || []).some(function (p) { return p.m > absM(s) && (p.a === a && p.b === b || p.a === b && p.b === a); }); }

  /* ================= 職人宅 ================= */
  var ART = [['水墨山水掛軸', 150, 1, '畫師三天只畫了一塊石頭，第四天一口氣畫完了整座山。'], ['名僧墨寶掛軸', 350, 2, '老和尚只寫了一個字，墨還沒乾，屋裡就安靜了。'], ['花鳥屏風', 500, 2, '六扇屏風打開，好像有鳥要飛出來。'], ['金碧松虎屏風', 1000, 3, '金箔一片一片貼了兩個月。虎的眼睛最後才點上去。']];
  function drawTakumi() {
    var s = G.state, D = s.flags.deco || [], L = guests(s).slice(0, 12), h = pic('scholar_m_mid') + '<p>「想在家裡掛點什麼？看主人掛什麼，客人就知道主人是誰。」</p><p>擺在自宅的作品會讓茶席更容易談成，來訪的人也會替你傳名聲。最多擺四件。</p><div style="clear:both"></div><div class="yo-l">' + ART.map(function (x, i) { return '<div><b>' + x[0] + '</b>　' + '★★★'.slice(0, x[2]) + '<br>' + btn('b' + i, '訂做（' + x[1] + ' 貫、' + (10 + x[2] * 5) + ' 日）', s.gold < x[1] || D.length >= 4) + '</div>'; }).join('') + '</div>';
    if (D.length) h += '<h3>家中擺設</h3>' + (L.length ? '<p>送給誰：<select id="tk-to">' + L.map(function (i) { return '<option value="' + i + '">' + esc(chr(i).name) + '（' + s.affinity[i] + '）</option>'; }).join('') + '</select></p>' : '') + D.map(function (x, i) { return '<p>' + esc(x.n) + '　' + '★★★'.slice(0, x.g) + '　' + btn('g' + i, '送人（好感 +' + (6 + x.g * 7) + '）', !L.length) + btn('s' + i, '賣掉（' + Math.round(x.g * x.g * 60 + 40) + ' 貫）') + '</p>'; }).join('');
    put('takumi-panel', h, function (s, a) {
      var i = +a[1], D = s.flags.deco || (s.flags.deco = []), x; if (a[0] === 'b') { x = ART[i]; s.gold -= x[1]; D.push({ n: x[0], g: x[2] }); go(10 + x[2] * 5); if (x[2] === 3) fame(G.state, 2); return x[3] + (x[2] === 3 ? '名望 +2。' : ''); } x = D[i]; if (!x) return '';
      if (a[0] === 's') { D.splice(i, 1); s.gold += Math.round(x.g * x.g * 60 + 40); return '買主親自來搬，臨走時又回頭看了那面空牆一眼。'; } var to = $('tk-to').value; D.splice(i, 1); aff(s, to, 6 + x.g * 7); return chr(to).name + '把它看了又看：「這……真的要給我？」好感 +' + (6 + x.g * 7) + '。';
    });
  }

  /* ================= 南蠻商館 ================= */
  var NB = { 42: 1, 43: 1, 10: 1, 5: 1, 62: 1, 59: 1 };
  function letter(s) { var p = V7Hyojo.pathOf(s); return s.flags.nbn || s.stats.名望 >= 60 || p && p.id === 'merchant' && p.lv >= 3; }
  function drawNb() {
    var s = G.state, k = here(s), h = '', p = cl(0.3 + sk(s, '交涉') / 180 + ab(s, '外交') / 300, 0.25, 0.95), A = s.flags.arms || { cannon: 0, gun: 0 }; if (!NB[k]) return put('nanban-panel', '<p>南蠻人的船只停在' + Object.keys(NB).filter(function (i) { return cn(+i) === cn(k); }).map(function (i) { return kn(+i); }).join('、') + '。那裡的商館才有大筒和海外的東西。</p>', function () { });
    if (!letter(s)) h = '<p>門口的通譯攔住你：「沒有介紹信，館長不見客。」</p><p><small>名望 60 以上，或身為番頭以上的商人，不用介紹信也能進門。</small></p><p>' + btn('ask', '請通譯喝酒，託他寫一封（80 貫、2 日）' + pc(p), s.gold < 80 || once(s, 'nb')) + '</p>';
    else h = '<p>紅頭髮的館長站起來，跟你握了握手。桌上擺著地球儀，沒有人告訴你那是什麼。</p><p>手上：大筒 ' + (A.cannon || 0) + ' 門、鐵砲 ' + (A.gun || 0) + ' 挺</p><div class="yo-l"><div><b>大筒</b><br><small>攻城時轟開城門</small><br>' + btn('can', '買 10 門（180 貫）', s.gold < 180) + '</div><div><b>洋式鐵砲</b><br><small>比國內的便宜一成</small><br>' + btn('gun', '買 20 挺（145 貫）', s.gold < 145) + '</div><div><b>望遠鏡</b><br><small>看得見三里外的旗號</small><br>' + btn('eye', s.flags.nbEye ? '已經有了' : '買下（300 貫）', s.flags.nbEye || s.gold < 300) + '</div><div><b>自鳴鐘</b>　★★★<br><small>擺在家裡，人人都來看</small><br>' + btn('clk', '買下（700 貫）', s.gold < 700 || (s.flags.deco || []).length >= 4) + '</div><div><b>葡萄酒</b><br><small>體力 +40</small><br>' + btn('win', '買一瓶（25 貫）', s.gold < 25) + '</div><div><b>聽館長說海外的事</b><br><small>每月一次，2 日</small><br>' + btn('talk', '坐下來聽', once(s, 'nbt')) + '</div></div>';
    put('nanban-panel', h, function (s, a) {
      var A = s.flags.arms || (s.flags.arms = { horse: 0, gun: 0, cannon: 0 }); if (a === 'ask') { mark(s, 'nb'); s.gold -= 80; var w = Math.random() < p; go(2); if (w) { G.state.flags.nbn = 1; return '他醉得字都寫歪了，印章倒是蓋得端端正正。拿到介紹信！'; } return '他喝光了你的酒，說明天再寫。明天他就不認得你了。'; }
      if (a === 'can') { s.gold -= 180; A.cannon = (A.cannon || 0) + 10; return '十門大筒裝上牛車，地面都沉了一截。'; } if (a === 'gun') { s.gold -= 145; A.gun = (A.gun || 0) + 20; return '館長當場試了一挺，屋樑上的灰掉了滿桌。'; }
      if (a === 'eye') { s.gold -= 300; s.flags.nbEye = 1; up(s, '兵法', 8); s.abil.智力 = cl(ab(s, '智力') + 1, 0, 100); return '你把它舉到眼前，對岸漁夫的鬍子都看得一清二楚。兵法 +8、智力 +1。'; } if (a === 'clk') { s.gold -= 700; (s.flags.deco = s.flags.deco || []).push({ n: '自鳴鐘', g: 3 }); return '它自己會響。抬回家的路上，跟了一群孩子。'; }
      if (a === 'win') { s.gold -= 25; V7Life.tire(s, -40); return '像血一樣紅，喝起來卻是甜的。體力 +40。'; } mark(s, 'nbt'); up(s, '交涉', 3); up(s, '水軍', 3); go(2); return ['他說有一片海，走三個月都看不到岸。', '他畫了一張圖，你們的國家只有指甲那麼大。', '他說他的國王從來沒見過雪。', '他問你，這裡的人為什麼進屋要脫鞋。'][rnd(4)] + '交涉、水軍 +3。';
    });
  }

  /* ================= 名醫宅 ================= */
  var DOC = { 8: ['曲直瀨道三', '京城的名醫。看病之前先看你怎麼走進來。'], 12: ['永田德本', '騎牛走遍各國，看一帖只收十六文。'], 52: ['華佗', '門口掛著一幅五禽圖，弟子們正學著鶴走路。'], 56: ['張機', '桌上堆滿寫了一半的醫書，每一頁都畫著人的脈。'] };
  function drawDoc() {
    var s = G.state, k = here(s), d = DOC[k]; if (!d) return put('ishi-panel', '<p>聽說' + Object.keys(DOC).filter(function (i) { return cn(+i) === cn(k); }).map(function (i) { return kn(+i) + '的' + DOC[i][0]; }).join('、') + '，什麼病都看得好。</p>', function () { });
    var c = (G.data.characters || []).filter(function (x) { return x.name === d[0]; })[0], f = c && V7Axis.face(c.id), h = '<div style="overflow:hidden">' + (f ? '<span style="float:left;margin-right:10px">' + V7Pic.face(f, 84, 98, { ch: d[0][0] }) + '</span>' : pic('herbalist_m_elder', 98)) + '<p><b>' + d[0] + '</b>　' + d[1] + '</p></div>';
    h += '<p>' + btn('cure', '請他把脈（100 貫、5 日，治好病、體力全滿）', s.gold < 100) + '</p><p>' + btn('teach', '求教醫術（60 貫、10 日，醫術 +8）', s.gold < 60 || once(s, 'doc')) + '</p><p>' + btn('med', '求他配藥（150 貫，得藥 8 帖）', s.gold < 150) + '</p>';
    put('ishi-panel', h, function (s, a) { if (a === 'cure') { s.gold -= 100; s.flags.sick = 0; go(5); s = G.state; s.flags.sick = 0; V7Life.tire(s, -100); return d[0] + '按著你的手腕，閉上眼睛。「你少睡了三年。」喝完藥，身子輕得像換了一副。'; } if (a === 'teach') { mark(s, 'doc'); s.gold -= 60; go(10); up(G.state, '醫術', 8); if (c) aff(G.state, c.id, 5); return '他把同一個病人的脈，讓你摸了整整一個下午。醫術 +8。'; } s.gold -= 150; s.flags.med = (s.flags.med || 0) + 8; return '八包藥，每一包都寫著不同的時辰。'; });
  }

  /* ================= 酒場保鏢 ================= */
  var YJ = [['無口的甚八', 'ronin_m_mid', 4, 90, '……有酒就行。'], ['女劍客阿綾', 'ronin_f_young', 5, 130, '先說好，我不替人擋箭，我替人拔刀。'], ['退役足輕權六', 'guard_m_mid', 3, 60, '腿有點瘸，槍還很穩。'], ['獵熊的五郎', 'hunter_m_mid', 4, 80, '人比熊好對付，人會怕。'], ['大塊頭岩松', 'dockworker_m_mid', 3, 50, '一頓三碗飯，別的不挑。']];
  function yoj(s) { var y = s.flags.yoj; return y && y.m > absM(s) ? y : null; }
  function drawYoj() {
    var s = G.state, y = yoj(s), k = here(s), o = hs('yj' + k + absM(s)), h = '<p>路上不太平，花錢請人同行三個月。遇上山賊、刺客或打鬥主命，他會一起上。</p>'; if (y) h += '<div style="overflow:hidden">' + pic(y.im) + '<b>' + y.n + '</b>　身手 ' + y.lv + '<br>還會跟著你 ' + (y.m - absM(s)) + ' 個月。<br>' + btn('bye', '請他先走') + '</div>';
    else h += '<div class="yo-l">' + [0, 1, 2].map(function (i) { var j = (o + i) % 5, x = YJ[j]; return '<div style="overflow:hidden">' + pic(x[1]) + '<b>' + x[0] + '</b>　身手 ' + x[2] + '<br><small>「' + x[4] + '」</small><br>' + btn('y' + j, '僱用（' + x[3] + ' 貫）', s.gold < x[3]) + '</div>'; }).join('') + '</div>';
    put('yoj-panel', h, function (s, a) { if (a === 'bye') { delete s.flags.yoj; return '他把最後一杯喝完，拿起刀，頭也不回地走了。'; } var x = YJ[+a[1]]; s.gold -= x[3]; s.flags.yoj = { n: x[0], im: x[1], lv: x[2], m: absM(s) + 3 }; return x[0] + '站了起來。「走吧，往哪邊？」'; });
  }

  function month(s) { if (s.flags.pax) { s.flags.pax = s.flags.pax.filter(function (p) { if (p.m > absM(s)) return true; log('【外交】' + fn(p.a) + '與' + fn(p.b) + '的約定到期了。'); return false; }); } if (s.flags.yoj && s.flags.yoj.m <= absM(s)) { log('【保鏢】' + s.flags.yoj.n + '約期已滿，拱手告辭。'); delete s.flags.yoj; } if (deco(s) >= 5 && Math.random() < 0.3) { fame(s, 1); log('【自宅】來看擺設的客人回去後逢人就說。名望 +1。'); } }
  var CARDS = [['kama-card', '窯場', 'kama-panel', drawKama], ['hashi-card', '茶席牽線', 'hashi-panel', drawHashi], ['takumi-card', '職人宅', 'takumi-panel', drawTakumi], ['nanban-card', '南蠻商館', 'nanban-panel', drawNb], ['ishi-card', '名醫宅', 'ishi-panel', drawDoc], ['yoj-card', '僱保鏢', 'yoj-panel', drawYoj]];
  function init(g, r) {
    G = g; R = r; var ref = $('siege-card'); CARDS.forEach(function (a) { var x = document.createElement('section'); x.className = 'card'; x.id = a[0]; x.style.gridColumn = '1/-1'; x.innerHTML = '<h2>' + a[1] + '</h2><div id="' + a[2] + '"></div>'; ref.parentNode.insertBefore(x, ref); });
    var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function () { var y = am.apply(this, arguments); try { if (K() && !this.state.ending) month(this.state); } catch (e) { console.error('v7 takumi', e); } return y; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    var where = null, prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); var s = G.state; if (!s || !K()) return; var w = here(s) + '_' + absM(s); if (w !== where) { where = w; if (!keep) msg = {}; } keep = 0; CARDS.forEach(function (a) { try { a[3](); } catch (e) { console.error('v7 takumi', e); } }); };
  }
  window.V7Takumi = { init: init, pax: pax, guard: function (s) { return yoj(s); }, nb: function (k) { return !!NB[k]; }, _dbg: { kind: kind, guests: guests, DOC: DOC } };
})();
