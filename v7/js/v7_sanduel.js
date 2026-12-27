/* v8.23 起「比試」一律進個人戰（V7Grid2.startDuel → V7Duel，有場景、走位、出招），這裡只留論辯用素質結算；特技的「個人戰實力」由 bonus() 換成體力與攻擊。
 * v8.19 比試與論辯：勝負只看雙方素質（kevin 2026-12-27：小遊戲取消，看人物素質）。取代 v7.50 的三招對決與手牌舌戰。
 * 比試看武力、武藝與武藝類特技；論辯看智力、魅力外交與辯舌類特技。先算勝算，再演三段過程，玩家不必操作。
 * V7SanDuel.duel({b, done, title, bg}) → done(won, flee)；V7SanDuel.debate({b, title, hard, done, bg}) → done(won)。b＝人物 id 或 {n, img, 武, 智, 魅, sk:[]}。
 * V7SanDuel.odds('duel'|'deb', b, hard) → 0.05～0.95，列表上先給玩家看。 */
(function () {
  'use strict';
  var G, ov, B = null, FAST = 0;
  var PW = { duel: { 回復: 2, 氣合: 2, 受返: 2, 三段: 2, 彈返: 4, 螺旋: 4, 氣炎: 4 }, deb: { 揚足: 2, 挑發: 2, 威壓: 2, 抗弁: 2, 論破: 4, 面罵: 4, 反論: 4 } };
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function any(a) { return a[Math.floor(Math.random() * a.length)]; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wait(ms) { return FAST ? Promise.resolve() : new Promise(function (r) { setTimeout(r, ms); }); }
  function who(b) {
    if (b && typeof b === 'object') return { id: null, n: b.n, img: b.img != null ? b.img : '../assets/art2/hero/m_samurai_' + (b.cn ? 'sanguo' : 'sengoku') + '.webp', 武: b.武 || 50, 智: b.智 || 50, 魅: b.魅 || 50, sk: b.sk || [] };
    var c = G.getCharacterById(b); return { id: b, n: c.name, img: V7Axis.face(b) || '', 武: c.武力 || 40, 智: c.智力 || 40, 魅: Math.round(((c.魅力 || 40) + (c.外交 || 40)) / 2), sk: V7San.skillsOf(c) };
  }
  function me() { var s = G.state, a = s.abil || {}; return { me: 1, n: V7Hero.name(), img: V7Hero.img(), 武: a.武力 || 40, 智: a.智力 || 40, 魅: Math.round(((a.魅力 || 40) + (a.外交 || 40)) / 2), sk: V7San.mine(), art: (s.skills || {}).武藝 || 0, talk: (s.skills || {}).交涉 || 0, sick: s.flags.sick ? 1 : 0 }; }
  function parts(t, u) { // [名目, 分數]，加起來就是這個人的實力
    var L = t === 'duel' ? [['武力', u.武]] : [['智力', Math.round(u.智 * 0.55)], ['魅力・外交', Math.round(u.魅 * 0.45)]], n = 0; u.sk.forEach(function (k) { n += PW[t][k] || 0; }); if (n) L.push(['特技', n]);
    if (u.me) { var v = Math.round((t === 'duel' ? u.art : u.talk) / 12); if (v) L.push([t === 'duel' ? '武藝' : '交涉', v]); if (u.sick) L.push(['抱病', -8]); } return L;
  }
  function sum(L) { return L.reduce(function (n, x) { return n + x[1]; }, 0); }
  function chance(d) { return cl(1 / (1 + Math.exp(-d / 9)), 0.05, 0.95); }
  function odds(t, b, hard) { return chance(sum(parts(t, me())) - sum(parts(t, who(b))) - (hard || 0) * 0.5); }

  /* 過程文字：a 佔上風的一方，b 落下風的一方 */
  var TX = {
    duel: [['{a}搶先一步，刀鋒逼得{b}連退三步。', '兩人兵刃相交，{a}的力道更沉。', '{b}剛擺好架勢，{a}已經到了眼前。'], ['{a}虛晃一招，{b}果然上當。', '{b}咬牙硬接，虎口震得發麻。', '塵土揚起，{a}從側面繞了進來。'], ['{a}看準空隙，一擊定勝負。', '{b}的兵器脫手，插進了旁邊的土裡。', '{a}的刀停在{b}的喉前，沒有再進一寸。']],
    deb: [['{a}開口第一句，滿座就靜了下來。', '{b}引經據典，{a}只問了一句，他便答不上來。', '{a}先稱讚對方，再輕輕點出一處漏洞。'], ['{b}想把話題帶開，又被{a}拉了回來。', '{a}說得不急不徐，座中有人開始點頭。', '{a}把利害一條條攤開，{b}的臉色變了。'], ['{a}最後一句話落下，{b}再也接不上。', '{b}沉默許久，朝{a}拱了拱手。', '滿座的人都看向{b}，他只能苦笑。']]
  };
  function clash(t, o) {
    if (B) return; var a = me(), b = who(o.b), L = [parts(t, a), parts(t, b)], d = sum(L[0]) - sum(L[1]) - (o.hard || 0) * 0.5, p = chance(d), won = Math.random() < p, end = Math.round(won ? 62 + p * 30 : 38 - (1 - p) * 30), mid = [50 + cl(d / 2, -14, 14), 50 + (end - 50) * 0.35 + (Math.random() - 0.5) * 10];
    css(); if (ov) ov.remove(); ov = document.createElement('div'); ov.id = 'sd-ov'; ov.style.backgroundImage = 'linear-gradient(rgba(20,12,6,.35),rgba(20,12,6,.7)),url(' + (o.bg || '../assets/bg/' + (t === 'duel' ? 'battle' : 'dlg_hall') + '.jpg') + ')'; ov.innerHTML = '<div id="sd-in"></div>'; document.body.appendChild(ov);
    B = { t: t, a: a, b: b, o: o, L: L, p: p, won: won, v: 50, log: [o.title || b.n + (t === 'duel' ? '上前一步：「請指教。」' : '：「願聞高見。」')], clean: won && d > 18 }; draw(); run(B, [mid[0], mid[1], end]);
  }
  async function run(B0, V) {
    for (var i = 0; i < 3; i++) { await wait(i ? 850 : 1000); if (B !== B0) return; var up = i === 2 ? B.won : V[i] >= B.v; B.v = V[i]; B.log.push(any(TX[B.t][i]).replace(/\{a\}/g, up ? B.a.n : B.b.n).replace(/\{b\}/g, up ? B.b.n : B.a.n)); B.hit = up ? 'b' : 'a'; draw(); }
    await wait(500); if (B !== B0) return; B.over = 1; V7San.after(B.t, B.won, false, B.clean); if (FAST) return close(); draw();
  }
  function close() { var o = B.o, w = B.won; ov.remove(); ov = null; B = null; if (o.done) o.done(w, false); }
  /* 比試：真的上場打。o.b 是人物 id 或臨時對手 {n, img, 武, sk} */
  function fight(o) {
    if (B || !window.V7Grid2 || V7Grid2.busy) return; var P = { grid: 1 }; B = P;
    var d = { title: typeof o.b === 'object' ? V7Hero.name() + ' 對 ' + o.b.n : null, say: o.title, scene: /dojo/.test(o.bg || '') ? 'dojo' : 'field', auto: !!FAST, done: function (won, flee) { B = null; V7San.after('duel', won, flee, won && d.hp >= 1); if (o.done) o.done(won, !!flee); } };
    if (typeof o.b === 'object') d.foe = who(o.b); else d.bId = o.b; Promise.resolve(V7Grid2.startDuel(G, function () { }, d)).catch(function (e) { if (B === P) B = null; console.error(e); });
  }
  function bonus(L) { return (L || []).reduce(function (n, k) { return n + (PW.duel[k] || 0); }, 0); }
  function fw() { return innerWidth < 520 ? Math.max(90, Math.min(132, Math.floor((innerWidth - 80) / 2 - 20))) : 180; } // 小螢幕依實際寬度縮，不超出邊框
  function side(u, L, k) { return '<div class="sd-f' + (B.hit === k ? ' sh' : '') + '">' + (u.img ? V7Pic.face(u.img, fw(), Math.round(fw() * 1.167), { ch: esc(u.n[0]) }) : '<span>' + esc(u.n[0]) + '</span>') + '<b>' + esc(u.n) + '</b><div class="sd-n"><strong>' + sum(L) + '</strong><small>' + L.map(function (x) { return x[0] + ' ' + (x[1] < 0 ? '−' + -x[1] : x[1]); }).join('　') + '</small></div></div>'; }
  function draw() {
    if (FAST || !ov) return; var T = B.t === 'duel' ? '比試' : '論辯', h = '<div class="sd-top"><b>' + T + '</b><span>雙方素質決定勝負　勝算 <b>' + Math.round(B.p * 100) + '%</b>' + (B.o.hard > 0 ? '　<small>要求難度 −' + Math.round(B.o.hard * 0.5) + '</small>' : '') + '</span></div><div class="sd-v">' + side(B.a, B.L[0], 'a') + '<div class="sd-vs">對</div>' + side(B.b, B.L[1], 'b') + '</div><div class="sd-psy"><i style="width:' + B.v + '%"></i></div><div class="sd-l">' + B.log.map(esc).join('<br>') + '</div>';
    if (B.over) h += '<div class="sd-end"><b class="' + (B.won ? 'w' : 'l') + '">' + (B.won ? '勝' : '敗') + '</b><button id="sd-ok">繼續</button></div>'; $('sd-in').innerHTML = h; if (B.over) $('sd-ok').onclick = close;
  }
  function css() {
    if ($('sd-css')) return; var s = document.createElement('style'); s.id = 'sd-css';
    s.textContent = '#sd-ov{position:fixed;inset:0;z-index:9500;background:#1a120c center/cover;overflow:auto;color:#ffefd6}#sd-in{max-width:860px;margin:0 auto;padding:14px;box-sizing:border-box;min-height:100%;display:flex;flex-direction:column;justify-content:center;gap:10px}.sd-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;font-size:17px}.sd-top>b{font-size:26px;color:#ffe27a}.sd-top span b{color:#ffe27a;font-size:22px}' +
      '.sd-v{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:12px;align-items:center}.sd-vs{font:900 34px serif;color:#ffe27a}.sd-f{text-align:center;background:rgba(20,12,6,.78);border:2px solid #8a6d3b;border-radius:10px;padding:10px;min-width:0}.sd-f>span{display:inline-block;max-width:100%}.sd-f>b{display:block;font-size:19px;margin-top:4px}.sd-n strong{font-size:28px;color:#ffe27a;display:block;line-height:1.2}.sd-n small{font-size:14px;color:#e8d6b0}.sd-f.sh{animation:sdsh .35s}@keyframes sdsh{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}' +
      '.sd-psy{height:18px;background:#a83226;border-radius:9px;overflow:hidden;border:2px solid #f0dcae}.sd-psy i{display:block;height:100%;background:#2a68b0;transition:width .6s}.sd-l{background:rgba(20,12,6,.8);border-radius:8px;padding:10px 14px;min-height:108px;font-size:17px;line-height:1.7}.sd-end{display:flex;align-items:center;justify-content:center;gap:20px}.sd-end b{font:900 52px serif;color:#ffe27a}.sd-end b.l{color:#b9c4d0}#sd-ok{padding:11px 44px;border-radius:8px;border:1px solid #c9ae7a;background:#8a2a1a;color:#fff;font-size:18px;cursor:pointer}@media(max-width:640px){.sd-v{gap:6px}.sd-f{padding:6px}.sd-vs{font-size:22px}.sd-l{font-size:16px}}'; document.head.appendChild(s);
  }
  window.V7SanDuel = { bind: function (g) { G = g; }, duel: fight, bonus: bonus, debate: function (o) { clash('deb', o); }, odds: odds, get busy() { return !!B; }, _dbg: { get B() { return B; }, fast: function (v) { FAST = v; }, chance: chance, parts: parts } };
})();
