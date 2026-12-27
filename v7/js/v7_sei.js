/* v8.16 市井：南蠻寺、辻斬、助人報仇、天覽試合。
 * 規則類別對照《太閤立志傳Ⅴ DX》公開攻略的項目（南蠻寺、天覽試合、城下偶發的決鬥）；文字、數值、程式皆自寫。
 * 狀態 flags.sei = { m:{事:月}, tr:{tenran:上次的年}, bt:與神父的交情 } */
(function () {
  'use strict';
  var G, R, msg = '', keep = 0, where = null, busy = 0;
  function $(i) { return document.getElementById(i); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function absM(s) { return s.year * 12 + s.month; }
  function K() { return V7Kuni.K; }
  function here(s) { var k = s.flags.kuni; return k == null || !K().by[k] ? 0 : k; }
  function cn(k) { return K().by[k].land === 'cn'; }
  function F(s) { return s.flags.sei || (s.flags.sei = { m: {}, bt: 0 }); }
  function sk(s, k) { return (s.skills && s.skills[k]) || 0; }
  function up(s, k, n) { s.skills[k] = cl(sk(s, k) + n, 0, 100); }
  function ab(s, k, n) { if (s.abil) s.abil[k] = cl((s.abil[k] || 40) + n, 0, 100); }
  function fame(s, n) { s.stats.名望 = cl(s.stats.名望 + n, 0, 100); }
  function log(t) { G._pushLog(t); }
  function free() { var s = G.state; return s && s.hero && !s.pendingEventId && !s.ending && !busy; }

  /* ================= 南蠻寺：1549 年後陸續開堂；1587 年追放令後只剩肥前 ================= */
  var NJ = { 5: [1549, 1551], 39: [1551, 1557], 42: [1553, 1587], 43: [1562, 1614], 10: [1561, 1587], 8: [1576, 1587], 11: [1580, 1582] };
  function open(s, k) { var y = NJ[k]; return !!y && (!(window.V7Era && V7Era.on(s)) || s.year >= y[0] && s.year <= y[1]); }
  function draw() {
    var b = $('bateren-panel'); if (!b) return; var s = G.state, k = here(s), f = F(s), h; if (!open(s, k)) { var L = Object.keys(NJ).filter(function (i) { return open(s, +i); }).map(function (i) { return K().by[i].n; }); b.innerHTML = '<p>' + (cn(k) ? '這一帶沒有南蠻寺。' : L.length ? '聽說' + L.join('、') + '有南蠻人蓋的寺，屋頂上立著十字。' : s.year < 1549 ? '還沒有人見過南蠻的神父。只有船員說，南邊的海上有高鼻子的人。' : s.year < 1553 || s.year > 1587 ? '南蠻寺都關了門，神父不知去向。' : '最近沒聽說哪裡有南蠻寺。') + '</p>'; return; }
    var once = function (a) { return f.m[a] === absM(s); }, bt = function (a, t, d) { return '<button class="btn-primary" data-sei="' + a + '"' + (d || !free() ? ' disabled' : '') + '>' + t + '</button> '; };
    h = '<p>彩色的玻璃把地板照成一塊一塊的。神父的日本話帶著肥前口音，笑起來倒是不用翻譯。</p><p>與神父的交情 <b>' + f.bt + '</b></p><p>' + bt('hear', '聽講道（3 日，魅力 +1）', once('hear')) + bt('med', '學南蠻外科（40 貫、7 日，醫術 +6）', once('med') || s.gold < 40) + bt('star', '問天文與地理（交情 20，5 日，智力 +1、算術 +4）', once('star') || f.bt < 20) + '</p><p>' + bt('alms', '捐錢給孤兒院（50 貫，惡名 −3）', s.gold < 50 || once('alms')) + bt('cure', '請神父看病（30 貫）', s.gold < 30 || !s.flags.sick) + bt('let', '請他寫商館的介紹信（交情 40）', f.bt < 40 || s.flags.nbn) + '</p><p class="yo-m">' + msg + '</p>'; b.innerHTML = h;
    b.querySelectorAll('[data-sei]').forEach(function (e) { e.onclick = function () { act(e.dataset.sei); }; });
  }
  function act(a) {
    var s = G.state, f = F(s), t = ''; f.m[a] = absM(s); if (a === 'hear') { V7Axis.T.spend(3); s = G.state; ab(s, '魅力', 1); f = F(s); f.bt = cl(f.bt + 8, 0, 100); t = ['他說人死了之後，乞丐和大名排同一條隊。底下有人聽得直點頭。', '唱歌的時候，一個老婆婆把調子全唱錯了，沒有人笑她。', '他講一個人被打了左臉，又把右臉伸過去。後排的武士咳了一聲。'][rnd(3)] + '魅力 +1、交情 +8。'; } else if (a === 'med') { s.gold -= 40; V7Axis.T.spend(7); s = G.state; up(s, '醫術', 6); F(s).bt = cl(F(s).bt + 4, 0, 100); t = '傷口先用燒酒洗過，再用細線縫起來。你縫壞了三塊豬皮，第四塊終於平整。醫術 +6、交情 +4。'; } else if (a === 'star') { V7Axis.T.spend(5); s = G.state; ab(s, '智力', 1); up(s, '算術', 4); t = '他拿橘子當大地，拿蠟燭當太陽。你轉了一整晚的橘子。智力 +1、算術 +4。'; } else if (a === 'alms') { s.gold -= 50; f.bt = cl(f.bt + 10, 0, 100); var D = s.flags.dipl; if (D) D.infamy = Math.max(0, (D.infamy || 0) - 3); t = '孩子們排成一排跟你道謝，聲音有大有小。交情 +10、惡名 −3。'; } else if (a === 'cure') { s.gold -= 30; s.flags.sick = 0; V7Axis.T.spend(3); G.state.flags.sick = 0; t = '他給你喝了一種很苦的樹皮水。三天後，燒退了。'; } else if (a === 'let') { s.flags.nbn = 1; t = '他寫得很慢，字像一排小蟲。「拿給館長看，他欠我一個人情。」得到南蠻商館的介紹信。'; }
    msg = t; keep = 1; log('【南蠻寺】' + t); R();
  }

  /* ================= 城下偶發的決鬥 ================= */
  function lvl(s) { return cl(Math.round(((s.abil && s.abil.武力) || 40) / 14) + 1, 3, 8); } // 對手的身手跟著主角的武力走
  function fight(o) { return new Promise(function (ok) { V7Grid2.brawl(G, function () { }, Object.assign({ n: 1, lv: lvl(G.state), solo: true, scene: 'field', done: function (z, fl) { setTimeout(function () { ok(z ? 'win' : fl ? 'flee' : 'lose'); }, 30); } }, o)); }); }
  function tell(t, d, img) { return V7Roads.tell(t, d, img || null); }
  async function tsuji() { // 辻斬
    var s = G.state; busy = 1; try {
      var v = await V7Roads.ask({ t: '夜裡的試刀人', d: '這個月已經有三個人倒在橋邊，錢袋都還在身上。店家天一黑就上門板，巡夜的人走路專挑亮的地方。', bg: '../assets/art2/bg/bg_tavern_' + (cn(here(s)) ? 'cn' : 'jp') + '.webp', o: [['帶著刀，自己去橋邊等', 'go', !!s.flags.sick], ['畫下可疑的人，交給官府', 'tell'], ['早點睡，不關我的事', 'no']] }); s = G.state;
      if (v === 'go') { var r = await fight({ name: '試刀人', title: '橋邊的影子' }); s = G.state; if (r === 'win') { fame(s, 4); up(s, '武藝', 3); s.gold += 60; await tell('橋邊', '月光底下，那人把刀放在地上。「我只是想知道這把刀有多快。」天亮之前，消息傳遍了整條街。名望 +4、武藝 +3、賞金 60 貫。'); } else if (r === 'flee') await tell('橋邊', '你退進巷子裡，對方沒有追來。第二天，橋邊又空了。'); else { V7Life.tire(s, 35); up(s, '武藝', 1); await tell('橋邊', '你醒來的時候躺在醫館，刀還在手裡。體力 −35、武藝 +1。'); } }
      else if (v === 'tell') { fame(s, 1); await tell('官府', '差役把畫像貼在城門口，畫得不太像，但夜裡再也沒有出事。名望 +1。'); }
      log('【城下】試刀人的事，' + (v === 'go' ? '你去了橋邊。' : v === 'tell' ? '你報了官。' : '你沒有過問。'));
    } finally { busy = 0; R(); }
  }
  async function ada() { // 助人報仇
    var s = G.state, wn = cn(here(s)) ? '獨眼老七' : ['黑川彌平次', '鬼首甚內', '獨眼權藏'][rnd(3)]; busy = 1; try {
      var ch = cn(here(s)), v = await V7Roads.ask({ t: '找了七年的人', d: '一個十五六歲的少年攔住你，手裡的刀比他的手臂還長。「殺我父親的人就住在城西，名叫' + wn + '。我打不過他，但我不想再等一年了。」', img: '../assets/art2/town/' + (ch ? 'folk_cn/courier' : 'folk/courier_m_young') + '.webp', o: [['替他助陣', 'go', !!s.flags.sick], ['勸他放下刀，介紹去學手藝（20 貫）', 'calm', s.gold < 20], ['搖頭走開', 'no']] }); s = G.state;
      if (v === 'go') { var r = await fight({ name: wn, title: '少年的仇家' }); s = G.state; if (r === 'win') { fame(s, 5); ab(s, '魅力', 1); await tell('七年', wn + '跪在地上，把當年的事從頭說了一遍，沒有替自己辯解。少年舉起刀，又放了下來。「你去我父親墳前，自己跟他說。」名望 +5、魅力 +1。'); } else { V7Life.tire(s, 25); await tell('七年', '沒能打贏。少年扶著你走回客棧，一路上都在道歉。「明年，我自己來。」體力 −25。'); } }
      else if (v === 'calm') { s.gold -= 20; ab(s, '魅力', 1); await tell('七年', '他沒有答應，也沒有拒絕。一個月後，鍛冶屋多了一個話很少的學徒。魅力 +1。'); }
      log('【城下】少年報仇的事，' + (v === 'go' ? '你站到了他旁邊。' : v === 'calm' ? '你勸住了他。' : '你沒有插手。'));
    } finally { busy = 0; R(); }
  }

  /* ================= 天覽試合：御前試合優勝之後，天子想親眼看看 ================= */
  function canTen(s) { var f = F(s), won = (s.flags.feats || []).some(function (x) { return (x.id || x) === 'tk_gozen'; }); return won && s.month === 9 && s.stats.名望 >= 70 && !(f.ten && s.year - f.ten < 4); }
  async function tenran() {
    var s = G.state; F(s).ten = s.year; busy = 1; var v; try { v = await V7Roads.ask({ t: '天覽試合', d: '宮裡來的使者念完了整卷詔書，你只聽懂最後一句：天子想看天下最強的人比試。五場，一場都不能輸。', bg: '../assets/bg/dlg_hall.jpg', o: [['領旨，上殿比試', 'go', !!s.flags.sick], ['稱病辭謝（名望 −2）', 'no']] }); } finally { busy = 0; } s = G.state; if (v !== 'go') { fame(s, -2); log('【天覽】你稱病沒有上殿。'); return R(); }
    var c = cn(here(s)), P = G.data.characters.filter(function (x) { return (x.world === '三國') === c && x.id !== V7Hero.cid() && !V7Kuni.taken(s, x.id); }).sort(function (a, b) { return a.武力 - b.武力; }), n = P.length;
    V7Grid2.tourney(G, R, [0.85, 0.91, 0.95, 0.98, 0.998].map(function (q) { return P[Math.min(n - 1, Math.floor(n * q))].id; }).filter(function (x, i, L) { return L.indexOf(x) === i; }), '天覽試合', function (res, i) { var z = G.state; if (res === 'win') { fame(z, 20); z.gold += 1000; ab(z, '武力', 2); G.addFeat({ id: 'tk_tenran', name: '天覽無雙', path: '劍豪', summary: '天子面前連勝五場，史官把你的名字寫進了那一年的第一頁。' }); log('【天覽】五戰全勝！名望 +20、賞金 1000 貫、武力 +2。'); V7Hyojo.toast('天覽試合　全勝！'); } else { fame(z, i + 1); log('【天覽】止步第 ' + (i + 1) + ' 戰，名望 +' + (i + 1) + '。'); } R(); });
  }

  function month(s) { if (!free() || V7Axis.open || document.querySelector('#rd-ov,#dlg-ov,#sc-ov,#cp-ov')) return; if (canTen(s)) { setTimeout(tenran, 60); return; } var f = F(s), M = absM(s); if ((f.eM || 0) > M || s.flags.pos || Math.random() > 0.07) return; f.eM = M + 7; f.n = (f.n || rnd(2)) + 1; setTimeout(f.n % 2 ? tsuji : ada, 60); }
  function init(g, r) {
    G = g; R = r; var ref = $('siege-card'), x = document.createElement('section'); x.className = 'card'; x.id = 'bateren-card'; x.style.gridColumn = '1/-1'; x.innerHTML = '<h2>南蠻寺</h2><div id="bateren-panel"></div>'; ref.parentNode.insertBefore(x, ref);
    var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function () { var y = am.apply(this, arguments); try { if (K() && this.state && !this.state.ending && this.state.hero) month(this.state); } catch (e) { console.error('v7 sei', e); } return y; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); var s = G.state; if (!s || !K() || !s.hero) return; var w = here(s) + '_' + absM(s); if (w !== where) { where = w; if (!keep) msg = ''; } keep = 0; try { draw(); } catch (e) { console.error('v7 sei', e); } };
  }
  window.V7Sei = { init: init, _dbg: { tsuji: tsuji, ada: ada, tenran: tenran, open: open, canTen: canTen } };
})();
