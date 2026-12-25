/* v7.40 主軸：選主角 → 投效或自立 → 每兩個月一次評定領主命 → 在期限內奔走 → 論功升遷 → 成家立業或逐鹿天下 → 隱退傳給下一代。
 * 核心取捨：60 天要分給主命、修行、人脈與賺錢；做到剛好就收手，還是超額拿大功；穩紮穩打，還是趕工冒險。
 * 規則與文字皆自寫。狀態：flags.meirei（主命）、flags.hyM（已出席的評定月）、flags.peers（同僚功勳）、career.fac（主家勢力）、s.hero（主角）。 */
(function () {
  'use strict';
  var G, R, art = {}, ov = null, rp = null, wmsg = '';
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function absM(s) { return s.year * 12 + s.month; }
  function day(s) { return (s.flags.travelDays || 0) + 1; }
  function K() { return V7Kuni.K; }
  function here(s) { var k = s.flags.kuni; return k == null || !K().by[k] ? 0 : k; }
  function chr(id) { return G.getCharacterById(id); }
  function img(id) { return art[id] ? '../' + art[id] : null; }
  function rank(s) { return (s.career && s.career.rankLevel) || 0; }
  function car(s) { return V7Hyojo.car(s); }
  function conqs(s) { return Object.keys(s.flags.conq || {}); }
  function indep(s) { return rank(s) < 1 && conqs(s).length > 0; }
  function cmdRank(s) { return indep(s) ? (conqs(s).length >= 3 ? 7 : 5) : rank(s); } // 領兵資格：獨立大名比照部將以上
  function home(s) { // 評定的地點
    if (rank(s) >= 1) return V7Kuni.capital(s, V7Kuni.myFac(s)); if (indep(s)) { var ids = conqs(s).map(Number), k0 = s.flags.seat; return ids.indexOf(k0) >= 0 ? k0 : ids[0]; }
    var p = V7Hyojo.pathOf(s); return p ? (p.home || 0) : null;
  }
  function cn(k) { return K().by[k] && K().by[k].land === 'cn'; }
  function kn(k) { return K().by[k].n + (cn(k) ? '' : '國'); }
  function log(s, t) { G._pushLog(t); }
  function ab(s, k) { return Math.round(((s.abil && s.abil[k]) || 40) * (window.V7Life ? V7Life.sickF(s) : 1)); }
  function sk(s, k) { return (s.skills && s.skills[k]) || 0; }
  function up(s, k, n) { if (s.abil && s.abil[k] != null) s.abil[k] = clamp(s.abil[k] + n, 0, 100); }

  /* ================= 主命 ================= */
  /* work：在本城一次做 5 天；[能力, 技藝, 說明, 順帶成長的能力] */
  var WORK = {
    till: { n: '開墾新田', a: '政治', s: '開墾', t: '把城外荒地開成水田', good: '老農指點了引水的訣竅', badt: '連日大雨沖垮田埂' },
    trade: { n: '振興市集', a: '智力', s: '算術', t: '招商、定度量衡，讓市集熱鬧起來', good: '外地商隊決定常駐', badt: '兩家商號為攤位大打出手' },
    wall: { n: '修築城防', a: '統御', s: '鍛冶', t: '加高石垣、疏浚城壕', good: '石匠頭目帶來一批好手', badt: '一段石垣塌了，得重砌' },
    drill: { n: '操練兵卒', a: '統御', s: '兵法', t: '把新募的兵練成能上陣的隊伍', good: '兵卒士氣大振，自願加練', badt: '操練太急，傷了不少人' },
    patrol: { n: '巡邏緝盜', a: '武力', s: '武藝', t: '肅清領內盜賊，安定人心', good: '村民主動通報賊窩', badt: '中了盜賊的埋伏' }
  };
  var POOL = { samurai: ['till', 'trade', 'wall', 'drill', 'patrol', 'rice', 'gun', 'spy', 'envoy', 'siege'], merchant: ['trade', 'rice', 'gun', 'envoy'], ninja: ['spy', 'spy', 'patrol', 'gun'], pirate: ['sea', 'sea', 'rice', 'patrol'] };
  var MIN = { gun: 2, spy: 2, envoy: 3, siege: 4 };
  var GUNS = { 10: 1, 11: 1, 4: 1, 5: 1, 43: 1, 52: 1, 20: 1, 60: 1, 16: 1 };
  function hash(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973; return h; }
  function ricePrice(s, k) { var q = K().by[k], b = { 平原: 0.8, 雪國: 1, 沿海: 1.1, 山地: 1.3 }[q.ter] || 1, m = s.month; return Math.round(100 * b * (0.85 + hash(k + ':' + absM(s)) % 36 / 100) * (m >= 9 && m <= 11 ? 0.8 : m >= 5 && m <= 7 ? 1.25 : 1)) / 100; }
  function stock(s, k, w) { var mk = s.flags.mk || {}, key = w + k + ':' + absM(s); return (w === 'r' ? 60 + hash('r' + key) % 70 : GUNS[k] ? 6 + hash('g' + key) % 8 : 0) - (mk[key] || 0); }
  function take(s, k, w, n) { var key = w + k + ':' + absM(s); if (!s.flags.mk || Object.keys(s.flags.mk).length > 30) s.flags.mk = {}; s.flags.mk[key] = (s.flags.mk[key] || 0) + n; }
  function gunPrice(s, k) { return 8 + hash('gp' + k + ':' + absM(s)) % 5; }
  function foes(s) { // 主家（或自己）領地旁的敵國
    var f = V7Kuni.myFac(s), out = {}, ally = (s.flags.dipl || {}).ally || {}; if (f == null) f = -9;
    K().kuni.forEach(function (q) { var o = V7Kuni.owner(s, q.i); if (o !== f && o !== -1) return; V7Kuni.neighbors(q.i).forEach(function (j) { var p = V7Kuni.owner(s, j); if (p !== f && p !== -1 && !ally[p] && K().by[j].land === q.land) out[j] = 1; }); });
    return Object.keys(out).map(Number);
  }
  function others(s) { var f = V7Kuni.myFac(s), hk = home(s), land = K().by[hk == null ? here(s) : hk].land, seen = {}; K().kuni.forEach(function (q) { var o = V7Kuni.owner(s, q.i); if (q.land === land && o >= 0 && o !== f && V7Kuni.capital(s, o) != null) seen[o] = 1; }); return Object.keys(seen).map(Number); }
  function make(s, k) {
    var r = Math.max(1, car(s).rankLevel), m = { k: k, prog: 0, t0: absM(s), due: absM(s) + 2, merit: 0, log: [] }, t, f;
    if (WORK[k]) { m.goal = 90 + r * 20; m.merit = 45 + r * 5; m.text = WORK[k].n + '：' + WORK[k].t + '。'; }
    else if (k === 'rice') { m.goal = 90 + r * 45; m.fund = Math.round(m.goal * 1.15); m.merit = 50 + r * 6; m.text = '採買軍糧：帶回 ' + m.goal + ' 石。各地米價與存量不同，省下的錢也算功勞。'; }
    else if (k === 'gun') { m.goal = 6 + r * 4; m.fund = m.goal * 11; m.merit = 60 + r * 8; m.text = '採買鐵砲：帶回 ' + m.goal + ' 挺。只有少數大匠聚集之地有貨。'; }
    else if (k === 'spy') { t = foes(s); if (!t.length) return null; m.kuni = t[rnd(t.length)]; m.goal = 100; m.merit = 70 + r * 6; m.text = '潛入' + kn(m.kuni) + '（' + K().by[m.kuni].castle + '），摸清城防與兵力。'; }
    else if (k === 'envoy') { f = others(s); if (!f.length) return null; m.fac = f[rnd(f.length)]; m.kuni = V7Kuni.capital(s, m.fac); m.goal = 100; m.merit = 65 + r * 6; m.text = '出使' + K().fac[m.fac].n + '（' + kn(m.kuni) + '），說動對方與我方交好。'; }
    else if (k === 'siege') { t = foes(s); if (!t.length) return null; m.kuni = t[rnd(t.length)]; m.goal = 1; m.merit = 160 + r * 20; m.text = '出兵攻取' + kn(m.kuni) + '（' + K().by[m.kuni].castle + '）。'; }
    else if (k === 'sea') { m.goal = 1 + (r >= 3 ? 1 : 0); m.base = (s.flags.sea || {}).win || 0; m.merit = 70 + r * 8; m.text = '掃蕩敵船：在海戰中取勝 ' + m.goal + ' 次。'; }
    return m;
  }
  function options(s) {
    var c = car(s), id = c === s.career ? 'samurai' : c.id, r = c.rankLevel, L = POOL[id].filter(function (k) { return r >= (MIN[k] || 1) || id !== 'samurai'; }).sort(function () { return Math.random() - 0.5; }), out = [], used = {};
    L.forEach(function (k) { if (out.length >= 3 || used[k]) return; var m = make(s, k); if (m) { used[k] = 1; out.push(m); } }); return out;
  }
  function kname(k) { return WORK[k] ? WORK[k].n : { rice: '採買軍糧', gun: '採買鐵砲', spy: '敵國偵察', envoy: '出使外交', siege: '攻城略地', sea: '掃蕩敵船' }[k] || k; }
  function prog(s, m) { return m.k === 'sea' ? ((s.flags.sea || {}).win || 0) - m.base : m.prog; }

  /* 做事：5 天一次。穩＝固定進度；趕＝六成機率近兩倍、四成幾乎白做 */
  function spend(days) { G.advanceDays(days); if (!G.state.pendingEventId) { var ev = G._checkEventTrigger(); if (ev) G.state.pendingEventId = ev.id; else G.checkEnding(); } }
  function stint(mode) {
    var s = G.state, m = s.flags.meirei; if (!m || s.pendingEventId || s.ending) return; var W = WORK[m.k], v, t = '';
    if (W) {
      v = 12 + ab(s, W.a) * 0.18 + sk(s, W.s) * 0.12; v *= 0.85 + Math.random() * 0.3;
      if (mode === 'rush') { if (Math.random() < 0.6) { v *= 1.9; t = '趕工奏效！'; } else { v *= 0.25; t = '趕得太急，' + W.badt + '。'; } }
      else if (Math.random() < 0.14) { v += 10; t = W.good + '。'; } else if (Math.random() < 0.08) { v *= 0.5; t = W.badt + '。'; }
      G.runSystem(function (st) { st.skills[W.s] = clamp((st.skills[W.s] || 0) + 1, 0, 100); if (Math.random() < 0.35) up(st, W.a, 1); return { ok: true }; }, 0);
    } else if (m.k === 'spy') {
      v = 14 + ab(s, '智力') * 0.2 + sk(s, '交涉') * 0.1; var risk = mode === 'rush' ? 0.38 : 0.12; risk *= 1.3 - ab(s, '智力') / 150;
      if (mode === 'rush') { v *= 1.9; t = '夜探城內，'; } else t = '在酒肆與市集打聽，';
      if (Math.random() < risk) { m.log.unshift('行跡敗露！守將拔刀追來。'); var g = V7Kuni.garrison(s, m.kuni, 4), b = g[rnd(g.length)]; if (b) { V7Grid2.startDuel(G, R, { bId: b.id, done: function (won, flee) { var mm = G.state.flags.meirei; if (!mm) return; if (won) { mm.prog += 35; mm.log.unshift('擊退' + b.name + '，還搶到一份布防圖（+35）。'); } else if (flee) { mm.prog = Math.max(0, mm.prog - 10); mm.log.unshift('趁亂脫身，線索斷了一些（−10）。'); } else { mm.prog = Math.floor(mm.prog / 2); G.state.gold = Math.max(0, G.state.gold - 40); mm.log.unshift('被' + b.name + '拿下，花 40 貫才贖身，情報去了一半。'); } spend(5); R(); } }); return; } }
    }
    v = Math.round(v); m.prog += v; if (window.V7Life) V7Life.tire(s, mode === 'rush' ? 9 : 4); m.log.unshift(s.month + '月' + day(s) + '日　' + t + '進度 +' + v); if (m.log.length > 6) m.log.length = 6; spend(5); R();
  }
  function buy(n) {
    var s = G.state, m = s.flags.meirei, k = here(s); if (!m) return; var r = m.k === 'rice', p = r ? ricePrice(s, k) : gunPrice(s, k), hg = (s.flags.hag || {})[m.k + k + ':' + absM(s)]; if (hg) p = Math.round(p * hg * 100) / 100;
    n = Math.min(n, stock(s, k, r ? 'r' : 'g')); if (n < 1) return; var c = Math.ceil(p * n); if (m.fund + s.gold < c) { wmsg = '公款加上自己的錢也不夠（需 ' + c + ' 貫）。'; R(); return; }
    var own = Math.max(0, c - m.fund); m.fund = Math.max(0, m.fund - c); s.gold -= own; m.prog += n; take(s, k, r ? 'r' : 'g', n); m.log.unshift('在' + kn(k) + '買進 ' + n + (r ? ' 石' : ' 挺') + '，每' + (r ? '石 ' : '挺 ') + p + ' 貫' + (own ? '（自掏腰包 ' + own + '）' : '') + '。'); if (m.log.length > 6) m.log.length = 6; wmsg = ''; R();
  }
  function haggle() {
    var s = G.state, m = s.flags.meirei, k = here(s), key = m.k + k + ':' + absM(s); s.flags.hag = s.flags.hag || {}; if (s.flags.hag[key]) return; if (Object.keys(s.flags.hag).length > 20) s.flags.hag = {};
    var p = clamp(0.25 + sk(s, '交涉') / 200 + ab(s, '外交') / 220, 0.2, 0.85), ok = Math.random() < p; s.flags.hag[key] = ok ? 0.8 : 1.1;
    m.log.unshift(ok ? '一番討價還價，掌櫃答應便宜兩成。' : '話說僵了，掌櫃反而漲了一成。'); G.runSystem(function (st) { st.skills.交涉 = clamp((st.skills.交涉 || 0) + 1, 0, 100); return { ok: true }; }, 0); spend(1); R();
  }
  function persuade(way) { // 出使：三種說法看對方家主脾氣
    var s = G.state, m = s.flags.meirei, l = chr(V7Kuni.lordOf(m.fac)) || {}, like = ['利', '情', '威'][hash('lk' + m.fac) % 3], a = way === '利' ? ab(s, '智力') : way === '情' ? ab(s, '魅力') : ab(s, '武力');
    var v = 12 + a * 0.2 + ab(s, '外交') * 0.15 + sk(s, '交涉') * 0.1, t; if (way === like) { v *= 1.8; t = (l.name || '家主') + '連連點頭。'; } else if (Math.random() < 0.35) { v = -8; t = (l.name || '家主') + '臉色一沉。'; } else t = (l.name || '家主') + '不置可否。';
    v = Math.round(v); m.prog = Math.max(0, m.prog + v); m.log.unshift('以「' + { 利: '利害', 情: '情義', 威: '武威' }[way] + '」相勸：' + t + (v >= 0 ? '+' : '') + v); if (m.log.length > 6) m.log.length = 6;
    if (m.prog >= 100 && !m.rel) { m.rel = 1; var d = s.flags.dipl; if (d) d.rel[m.fac] = clamp((d.rel[m.fac] || 0) + 25, -100, 100); m.log.unshift('雙方互換誓書，關係 +25。'); } spend(4); R();
  }

  /* ================= 評定 ================= */
  function css() {
    if ($('ax-css')) return; var e = document.createElement('style'); e.id = 'ax-css';
    e.textContent = '.ax-era{display:flex;gap:6px;overflow-x:auto;padding:2px 0 6px;-webkit-overflow-scrolling:touch}.ax-era button{flex:1 0 82px;border:1px solid #b8a273;border-radius:8px;background:#fffaf0;color:#3a2a12;padding:5px 4px;cursor:pointer;line-height:1.3}.ax-era small{display:block;font-size:13px;color:#8a6a3a}.ax-era b{font-size:16px;white-space:nowrap}.ax-era .on{background:#7a2a1a;border-color:#7a2a1a;color:#fff}.ax-era .on small{color:#ffe0a8}.ax-ed{margin:0 0 6px;font-size:15px;color:#5a4526}#ax-ov{position:fixed;inset:0;z-index:8800;background:#000c;display:flex;align-items:center;justify-content:center;font-family:"Microsoft JhengHei",sans-serif}#ax-st{position:relative;width:100%;height:100%;overflow:hidden;background:#2a2118 50% 30%/cover;color:#fff;display:flex;flex-direction:column}' +
      '#ax-st:before{content:"";position:absolute;inset:0;background:linear-gradient(#0003,#000b)}#ax-hd{position:relative;padding:10px 16px;font-size:18px;font-weight:700;color:#ffe9b0;text-shadow:0 1px 3px #000}#ax-mid{position:relative;flex:1;min-height:0;display:flex;gap:12px;align-items:flex-end;padding:0 14px}' +
      '#ax-hall{position:relative;flex:1;min-height:0;--x0:27%;--dx:12.5%}.hl-b{position:absolute;left:50%;bottom:12%;height:min(64%,62vw);transform:translateX(-50%);z-index:2}.hl-b,.hl-p{display:flex;align-items:flex-end;justify-content:center}.hl-p{width:15%}.hl-b img,.hl-p img{flex:none;height:calc(100%*var(--k));display:block;filter:drop-shadow(0 6px 5px #000a)}.hl-b span,.hl-p span{position:absolute;left:50%;bottom:-4px;transform:translateX(-50%);background:#120c08d9;border:1px solid #b8923f;border-radius:5px;padding:2px 9px;white-space:nowrap;font-size:14px;line-height:1.35;text-align:center;z-index:9}.hl-b span{font-weight:700;color:#ffe9b0;font-size:16px}' +
      '.hl-p{position:absolute;bottom:calc(5% - var(--d)*7%);height:calc(58% + var(--d)*9%)}.hl-p span i{font-style:normal;color:#ffd97a;margin-right:5px}.hl-p span small{display:block;color:#cdbb92;font-size:12px}.hl-p span{bottom:calc(var(--d)*7% + 2px)}.hl-p .fl{transform:scaleX(-1)}.hl-p.me span{border-color:#ffd97a;background:#5a3410e6;box-shadow:0 0 8px #ffd97a}.hl-p.me img{filter:drop-shadow(0 0 7px #ffd97a) drop-shadow(0 6px 5px #000a)}' +
      '#ax-box{position:relative;z-index:12;margin:0 auto 12px;width:min(calc(100% - 28px),1120px);box-sizing:border-box;background:#161018f2;border:2px solid #d9b45a;border-radius:10px;padding:10px 14px;max-height:52%;overflow:auto;display:grid;grid-template-columns:auto 1fr;gap:4px 16px;align-items:start}#ax-box .ax-f{grid-row:1/3;border:1px solid #b8923f}#ax-box .ax-t,#ax-bs{grid-column:2}#ax-box b.n{color:#ffd97a;font-size:18px}.ax-t{font-size:17px;line-height:1.6}#ax-bs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:7px}' +
      '.ax-b{display:block;width:100%;text-align:left;background:#3a2a10;color:#ffe9b0;border:1px solid #d9b45a;border-radius:8px;padding:8px 12px;font-family:inherit;font-size:16px;line-height:1.5;cursor:pointer}.ax-b:hover:not(:disabled){background:#5a4018}.ax-b:disabled{opacity:.45;cursor:default}.ax-b small{color:#d8c79a}' +
      '.ax-peer{display:flex;align-items:center;gap:8px;background:#0008;border-radius:8px;padding:4px 8px;margin:4px 0;font-size:14px}.ax-peer img{width:34px;height:42px;object-fit:cover;object-position:top;border-radius:5px}.ax-peer.me{outline:2px solid #ffd97a}' +
      '.ax-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}.ax-c{background:#fff8e6;color:#222;border:2px solid #b8a273;border-radius:8px;padding:4px;text-align:center;cursor:pointer;font-size:13px}.ax-c.on{border-color:#c0392b;box-shadow:0 0 0 2px #c0392b}.ax-c .pf{display:block;margin:0 auto}.ax-c img,.ax-c>i:not(.pf){width:100%;height:92px;object-fit:cover;object-position:top;border-radius:5px;display:block;background:#e8dcc4;font:700 34px/92px serif;color:#8a6d3b}' +
      '.ax-ng{width:min(97vw,1000px);height:min(94vh,720px);background:#f6efdf;color:#222;border-radius:12px;padding:12px 16px;display:flex;flex-direction:column}.ax-ng h2{margin:0 0 6px;color:#8a3b1e}.ax-ng .bd{flex:1;min-height:0;overflow:auto}.ax-tab{padding:6px 14px;border:1px solid #b8a273;background:#fff;border-radius:8px;margin-right:6px;cursor:pointer;font-size:15px}.ax-tab.on{background:#8a3b1e;color:#fff}' +
      '.ax-pg{height:12px;background:#e4d9bd;border-radius:6px;overflow:hidden;margin:6px 0;position:relative}.ax-pg i{display:block;height:100%;background:#0f7a5a}.ax-pg u{position:absolute;top:0;bottom:0;width:2px;background:#c0392b}@media(max-width:640px){#ax-hall{--x0:9%;--dx:9%}.hl-p{width:34%}.hl-p.far:not(.me){display:none}.hl-p.me{z-index:8!important}.hl-p[style*="--d:0"]:not(.me) span{display:none}.hl-p{height:calc(40% + var(--d)*7%)}.hl-b{height:min(50%,70vw);bottom:30%}.hl-p span,.hl-b span{font-size:13px;padding:1px 5px}#ax-box{max-height:60%;padding:9px 10px;gap:4px 10px}#ax-box .ax-f{grid-row:1;zoom:.72}#ax-bs{grid-column:1/3}.ax-t{font-size:16px}}';
    document.head.appendChild(e);
  }
  function close() { if (ov) { ov.remove(); ov = null; } }
  function stage(o) { // {ttl,img,side,name,text,btns:[[html,fn,disabled]]}
    css(); close(); ov = document.createElement('div'); ov.id = 'ax-ov'; var bg = o.bg || (cn(here(G.state)) ? 'bg_council_cn' : 'bg_council_jp');
    ov.innerHTML = '<div id="ax-st" style="background-image:url(../assets/art2/bg/' + bg + '.webp)"><div id="ax-hd">' + esc(o.ttl) + '</div><div id="ax-hall">' + seats(o.side, { u: o.img, n: o.name || V7Hero.name() }) + '</div><div id="ax-box">' + (o.img ? V7Pic.face(o.img, 104, 124, { cls: 'ax-f' }) : '') + '<div class="ax-t">' + (o.name ? '<b class="n">' + esc(o.name) + '</b><br>' : '') + o.text + '</div><div id="ax-bs"></div></div></div>';
    document.body.appendChild(ov); var bx = $('ax-bs'); (o.btns || []).forEach(function (b) { var e = document.createElement('button'); e.className = 'ax-b'; e.innerHTML = b[0]; e.disabled = !!b[2]; e.onclick = b[1]; bx.appendChild(e); });
  }
  function peersOf(s) { // 同僚與功勳
    var f = s.flags, hk = home(s); if (hk == null) return [];
    if (!f.peers || f.peersFac !== V7Kuni.myFac(s)) { f.peers = {}; f.peersFac = V7Kuni.myFac(s); V7Kuni.garrison(s, hk, 6).filter(function (c) { return c.id !== s.career.lordId; }).slice(0, 5).forEach(function (c, i) { f.peers[c.id] = Math.round((s.career.merit || 0) * (0.6 + i * 0.25) + rnd(60)); }); }
    return Object.keys(f.peers).map(function (id) { return { id: id, n: (chr(id) || {}).name || id, m: f.peers[id] }; }).concat([{ me: 1, n: V7Hero.name(), m: s.career.merit || 0 }]).sort(function (a, b) { return b.m - a.m; });
  }
  /* 行裡的同僚：同一行、離據點近的有名人物優先，其餘是沒有名字的夥伴 */
  var MATE = { merchant: [['手代・彌助', 'town/folk/peddler_m_young'], ['番頭・宗右衛門', 'town/folk/innkeeper_m_mid'], ['見習・三吉', 'town/folk/child_boy'], ['女將・阿菊', 'hero/f_merchant_sengoku']], ninja: [['中忍・霞', 'hero/f_ninja_sengoku'], ['下忍・藏', 'hero/m_ninja_sengoku'], ['下忍・疾風', 'hero/m_ninja_sanguo'], ['上忍・朧', 'hero/f_ninja_sanguo']], pirate: [['水夫頭・源太', 'hero/m_pirate_sengoku'], ['舵手・阿波', 'town/folk/fisherman_m_mid'], ['砲手・阿鐵', 'hero/f_pirate_sengoku'], ['水夫・八', 'hero/m_pirate_sanguo']] };
  function wayBoss(s, p) { var H = Object.keys(WAY).filter(function (id) { return WAY[id][0] === p.id && WAY[id][2] >= 4 && chr(id) && id !== V7Hero.cid() && (p.id !== 'merchant' ? V7Guild.crew(p.id, WAY[id][1]) === V7Guild.crew(p.id, p.home || 0) : WAY[id][1] === (p.home || 0)); }); return p.lv >= 5 ? null : H[0] || null; }
  function mates(s) {
    var f = s.flags, p = V7Hyojo.pathOf(s); if (!p) return []; var B = wayBoss(s, p), g = f.mates, hid = V7Hero.cid();
    if (!g || g.id !== p.id || g.home !== p.home) {
      var L = Object.keys(WAY).filter(function (id) { return WAY[id][0] === p.id && id !== hid && id !== B && chr(id) && (p.id === 'merchant' ? WAY[id][1] === p.home : V7Guild.crew(p.id, WAY[id][1]) === V7Guild.crew(p.id, p.home || 0)); }).slice(0, 3).map(function (id) { return { id: id }; });
      MATE[p.id].forEach(function (x) { if (L.length < 5) L.push({ n: x[0], i: x[1] }); }); g = f.mates = { id: p.id, home: p.home, L: L.map(function (x, i) { x.m = Math.round((p.merit || 0) * (0.55 + i * 0.12) + rnd(80)); return x; }) };
    }
    return g.L.filter(function (x) { return !x.id || chr(x.id) && x.id !== B; }).map(function (x) { return { id: x.id, n: x.id ? chr(x.id).name : x.n, img: x.id ? img(x.id) : '../assets/art2/' + x.i + '.webp', m: x.m }; }).concat([{ me: 1, n: V7Hero.name(), m: p.merit || 0 }]).sort(function (a, b) { return b.m - a.m; });
  }
  function peerHtml(s) { var L = rank(s) >= 1 ? peersOf(s) : mates(s); return L.map(function (p) { return { u: p.me ? V7Hero.img() : p.img || img(p.id), n: p.n, t: '功勳 ' + p.m, me: p.me }; }); }
  function seats(L, B) { // 主位在上，兩側依功勳由近到遠列座：左一、右一、左二……
    var h = B && (B.u || B.n) ? '<div class="hl-b"' + (B.u ? '' : ' hidden') + '><img class="' + V7Pic.cls(B.u) + '" style="--k:' + V7Pic.k(B.u) + '" src="' + esc(V7Pic.cut(B.u || '')) + '" alt=""><span>' + esc(B.n || '') + '</span></div>' : ''; L = (L || []).slice(0, 6);
    return h + L.map(function (p, i) { var d = Math.floor(i / 2), z = i % 2; return '<div class="hl-p' + (p.me ? ' me' : '') + (d > 1 ? ' far' : '') + '" style="--d:' + d + ';' + (z ? 'right' : 'left') + ':calc(var(--x0) - ' + d + '*var(--dx));z-index:' + (3 + d) + '"><img class="' + (z ? 'fl' : '') + V7Pic.cls(p.u) + '" style="--k:' + V7Pic.k(p.u) + '" src="' + esc(V7Pic.cut(p.u || '../assets/art2/hero/m_samurai_sengoku.webp')) + '" alt=""><span><i>' + (i + 1) + '</i>' + esc(p.n) + '<small>' + esc(p.t || '') + '</small></span></div>'; }).join('');
  }
  function boss(s) { var c = car(s); if (rank(s) >= 1) return { n: s.career.lordName, i: img(s.career.lordId) }; var p = V7Hyojo.pathOf(s), w = p && wayBoss(s, p); return w ? { n: chr(w).name, i: img(w) } : { n: p && p.lv >= 5 ? { merchant: '大番頭', ninja: '長老', pirate: '老船頭' }[p.id] : c.lordName, i: '../assets/art2/' + { merchant: 'town/folk/merchant_m_rich', ninja: 'town/folk/elder_man', pirate: 'town/folk/fisherman_m_mid' }[(p || {}).id || 'merchant'] + '.webp' }; }
  function council() {
    var s = G.state, c = car(s), B = boss(s), nm = V7Hyojo.meetName(s), ttl = s.year + '年' + s.month + '月　' + nm + '（' + kn(home(s)) + '）', m = s.flags.meirei;
    s.flags.hyM = absM(s); V7Hyojo.nextCall(s); if (day(s) > 5 && s.flags.joinM !== absM(s)) V7Hyojo.addMerit(s, -8, '評定遲到，被當眾責備'); if (rank(s) >= 1) { s.affinity[s.career.lordId] = clamp((s.affinity[s.career.lordId] || 0) + 2, 0, 100); Object.keys(peersOf(s) && s.flags.peers).forEach(function (id) { s.flags.peers[id] += 25 + rnd(45); }); } else { mates(s); s.flags.mates.L.forEach(function (x) { x.m += 20 + rnd(40); }); }
    function step1() { // 上次主命的評價
      if (!m) return stage({ ttl: ttl, img: B.i, side: peerHtml(s), name: B.n, text: '「諸位到齊了。' + (rank(s) < 1 && c.lv >= 5 ? '頭領，請您定奪。' : (s.flags.meireiDone ? '這兩個月各自辛苦，往後仍要勤勉。' : (c.rankLevel >= 3 ? '近來各地都不平靜，大家要多出力。' : V7Hero.name() + '，你是新面孔。先從小事做起，讓大家看看你的本事。'))) + '」', btns: [['聽候吩咐', promo]] });
      var r = prog(s, m) / m.goal, mer, t; m.fund = m.fund || 0; s.flags.meirei = null;
      if (r >= 1.5 && !/^(siege|envoy|sea)$/.test(m.k)) { mer = Math.round(m.merit * 1.5); t = '「做得比吩咐的還多！這份功勞，我記下了。」'; }
      else if (r >= 1) { mer = m.merit; t = '「好，交代的事都辦妥了。」'; } else if (r >= 0.5) { mer = Math.round(m.merit * 0.3); t = '「只做了一半？念你盡力，這次不追究。」'; } else { mer = -20; t = '「這點事都辦不好，叫我怎麼把重任交給你？」'; }
      if (r >= 1 && m.fund > 0) { mer += Math.round(m.fund / 15); t += '<br>省下的公款 ' + Math.round(m.fund) + ' 貫，主君另記一功。'; }
      if (r >= 1) { s.flags.meireiDone = (s.flags.meireiDone || 0) + 1; s.stats.名望 = clamp(s.stats.名望 + 2, 0, 100); s.gold += 20 * c.rankLevel; } if (c.lordId) s.affinity[c.lordId] = clamp((s.affinity[c.lordId] || 0) + (r >= 1 ? 6 : r >= 0.5 ? 0 : -5), 0, 100);
      V7Hyojo.addMerit(s, mer, (r >= 1 ? '完成' : r >= 0.5 ? '半途' : '未達成') + '主命「' + kname(m.k) + '」'); m = null;
      stage({ ttl: ttl, img: B.i, side: peerHtml(s), name: B.n, text: t + '<br><b>功勳 ' + (mer >= 0 ? '+' : '') + mer + '</b>' + (r >= 1 ? '、名望 +2、賞金 ' + 20 * c.rankLevel + ' 貫' : ''), btns: [['退回席上', promo]] });
    }
    function promo() {
      if (rank(s) >= 1) { var q = rp.tryPromote(s); if (q.ok) return stage({ ttl: ttl, img: B.i, side: peerHtml(s), name: B.n, text: '「' + V7Hero.name() + '屢立功勞，從今日起升為<b>' + esc(V7Hyojo.rankShow(s, q.rank.name)) + '</b>！」<br>月俸 ' + q.rank.monthlyStipend + ' 貫' + (q.rank.level === 4 ? '。<b>今後可以領軍出陣。</b>' : q.rank.level === 5 ? '。<b>攻下的第一座城可作為你的領地。</b>' : q.rank.level === 7 ? '。<b>可以擁有領國，也可以選擇自立。</b>' : ''), btns: [['叩謝主君', ask]] }); }
      ask();
    }
    function ask() { // 提案：猜主君現在想聽什麼
      var hot = ['內政', '軍事', '外交'][hash('h' + absM(s) + (c.lordId || c.id)) % 3], hint = { 內政: '「倉裡的米，今年總覺得少了些……」', 軍事: '「邊境的探子回報，鄰國又在集結。」', 外交: '「四面皆敵，睡也睡不安穩。」' }[hot];
      stage({ ttl: ttl, img: B.i, side: peerHtml(s), name: B.n, text: hint + '<br>' + esc(B.n) + '環視眾人。<b>要提出意見嗎？</b>（說中主君的心事更容易被採納，被駁回會扣一點好感）', btns: [['內政', '政治', '增產興業，充實倉廩'], ['軍事', '統御', '整軍經武，先發制人'], ['外交', '外交', '遠交近攻，結好鄰邦']].map(function (o) {
        return ['「' + o[2] + '」　<small>靠' + o[1] + ' ' + ab(s, o[1]) + '</small>', function () { var p = clamp(ab(s, o[1]) / 130 + (o[0] === hot ? 0.35 : -0.15), 0.05, 0.95), ok = Math.random() < p, n = 18 + c.rankLevel * 5; if (ok) V7Hyojo.addMerit(s, n, '意見獲採納'); else if (c.lordId) s.affinity[c.lordId] = clamp((s.affinity[c.lordId] || 0) - 2, 0, 100); stage({ ttl: ttl, img: B.i, side: peerHtml(s), name: B.n, text: ok ? '「說得好！就照你的意思辦。」<br><b>功勳 +' + n + '</b>' : '「此事容後再議。」<br>座上有人掩嘴偷笑。', btns: [['退回席上', orders]] }); }];
      }).concat([['保持沉默', orders]]) });
    }
    function orders() {
      if (!car(s)) return close(); var L = options(s); if (!L.length) L = [make(s, 'patrol')];
      stage({ ttl: ttl, img: B.i, side: peerHtml(s), name: B.n, text: '「接下來兩個月，誰願意擔下這些差事？」<br><small>完成得功勳；做到一倍半有大功；做不到一半會被責罰。</small>', btns: L.map(function (m) {
        return ['<b>' + esc(kname(m.k)) + '</b>　功勳 ' + m.merit + (m.fund ? '　公款 ' + m.fund + ' 貫' : '') + '<br><small>' + esc(m.text) + '</small>', function () { s.flags.meirei = m; s.flags.meirei.log = []; log(s, '【' + nm + '】領命「' + kname(m.k) + '」：' + m.text); stage({ ttl: ttl, img: B.i, side: peerHtml(s), name: B.n, text: '「好！就交給你。」<br>' + esc(m.text) + '<br><small>期限：' + (V7Hyojo.irreg(s) ? '下次召集之前，至少有兩個月' : '下次' + nm + '（' + ((s.month + 1) % 12 + 1) + '月上旬）之前') + '。在「城」或「酒場」的' + nm + '・主命辦理。</small>', btns: [['領命退下', end]] }); }];
      }).concat([['這次先不接（留時間給自己）', function () { log(s, '【' + nm + '】這次沒有接主命。'); end(); }]]) });
    }
    function end() { close(); spend(1); R(); }
    step1();
  }
  /* 獨立後由你主持評定：家臣各提一案，擇一或二施行 */
  function hostCouncil() {
    var s = G.state, ids = conqs(s), L = ((s.flags.ret || {}).list || []), ttl = s.year + '年' + s.month + '月　評定（你坐主位）', n = L.length >= 5 ? 2 : 1, seat = home(s); s.flags.hyM = absM(s);
    var who = L.map(function (m) { return chr(m.id); }).filter(Boolean); if (!who.length) who = [{ name: '老臣', 政治: 50, 統御: 50, 智力: 50, 外交: 50 }];
    function best(k) { return who.slice().sort(function (a, b) { return (b[k] || 0) - (a[k] || 0); })[0]; }
    function eff(c, k) { return (c[k] || 50) >= 80 ? 2 : 1; }
    var props = [['政治', '普請新田', function (c) { var e = eff(c, '政治'); ids.forEach(function (i) { var d = V7Naisei._dbg.dom(i); d.a = Math.min(10, d.a + e); }); return '各國農業 +' + e; }, 120], ['智力', '開設樂市', function (c) { var e = eff(c, '智力'); ids.forEach(function (i) { var d = V7Naisei._dbg.dom(i); d.c = Math.min(10, d.c + e); }); return '各國商業 +' + e; }, 120], ['統御', '徵召農兵', function (c) { var e = eff(c, '統御') * 200; ids.forEach(function (i) { var d = V7Naisei._dbg.dom(i); d.t = Math.min(V7Nobu.cap(s, i), d.t + e); d.o = Math.max(10, d.o - 4); }); return '各國兵力 +' + e + '、治安 −4%'; }, 150], ['外交', '遣使修好', function (c) { var d = s.flags.dipl, e = eff(c, '外交') * 8; if (d) others(s).forEach(function (f) { d.rel[f] = clamp((d.rel[f] || 0) + e, -100, 100); }); return '與各家關係 +' + e; }, 100]].sort(function () { return Math.random() - 0.5; }).slice(0, 3);
    function show(t) {
      stage({ ttl: ttl, img: V7Hero.img(), side: L.map(function (m) { return { u: img(m.id), n: chr(m.id).name, t: '忠誠 ' + m.loy }; }), text: (t ? '<b>' + t + '</b><br>' : '') + '家臣各自獻策，這次還能採納 <b>' + n + '</b> 案。提案者能力 80 以上，成效加倍。', btns: props.map(function (p, i) { var c = best(p[0]); return ['<b>' + esc(c.name) + '</b>：「請准許' + p[1] + '。」　<small>' + p[0] + ' ' + (c[p[0]] || 50) + '・費用 ' + p[3] + ' 貫</small>', function () { s.gold -= p[3]; var r = p[2](c); L.forEach(function (m) { if (m.id === c.id) m.loy = Math.min(100, m.loy + 5); }); log(s, '【評定】採納' + c.name + '的' + p[1] + '：' + r + '。'); props.splice(i, 1); n--; if (n > 0) show(r); else { stage({ ttl: ttl, img: V7Hero.img(), text: '眾人領命。<b>' + r + '</b>', btns: [['散會', function () { close(); spend(1); R(); }]] }); } }, s.gold < p[3]]; }).concat([['到此為止', function () { close(); spend(1); R(); }]]) });
    }
    if (seat == null) return; show('');
  }
  function busy() { return ov || (window.V7Siege && V7Siege.busy) || (window.V7Campaign && V7Campaign.busy) || (window.V7Roads && V7Roads.open) || (window.V7Grid2 && V7Grid2.busy) || $('dlg-ov'); }
  function dueNow(s) { return s && !s.ending && !s.pendingEventId && V7Hyojo.meetNow(s) && day(s) <= 10 && s.flags.hyM !== absM(s) && (car(s) || indep(s)) && home(s) != null; }
  function check() {
    var s = G.state; if (!s || !K() || busy()) return;
    if (rank(s) >= 1 && home(s) == null) { var ln = s.career.lordName; s.career = null; s.flags.meirei = null; s.flags.peers = null; log(s, '【主家滅亡】' + ln + '失去了所有領國。你又成了浪人。'); V7Hyojo.toast('主家滅亡，你成了浪人'); R(); return; }
    if (dueNow(s) && here(s) === home(s) && !(window.V7Land && V7Land.mach(s) != null)) { if (indep(s)) hostCouncil(); else council(); }
  }
  function miss(s) { // 上旬過了還沒出席
    if (s.flags.camp) return; // 出征在外不算缺席
    if (!V7Hyojo.meetNow(s) || day(s) <= 10 || s.flags.hyM === absM(s) || !car(s) || home(s) == null) return; s.flags.hyM = absM(s); V7Hyojo.nextCall(s);
    if (s.flags.joinM === absM(s)) return; var m = s.flags.meirei; s.flags.meirei = null; V7Hyojo.addMerit(s, m ? -30 : -15, '缺席' + V7Hyojo.meetName(s) + (m ? '，主命作廢' : '')); if (rank(s) >= 1) s.affinity[s.career.lordId] = clamp((s.affinity[s.career.lordId] || 0) - 4, 0, 100); V7Hyojo.toast('錯過了' + V7Hyojo.meetName(s) + '（功勳下降）');
  }

  /* ================= 主命面板 ================= */
  function draw() {
    var box = $('hyojo-panel'); if (!box || !K()) return; var s = G.state, c = car(s), m = s.flags.meirei, h = '', k = here(s), hk = home(s), nm = V7Hyojo.meetName(s);
    if (indep(s)) { box.innerHTML = '<p>你是一方之主，領有 ' + conqs(s).length + ' 國。奇數月 1～5 日在<b>' + kn(hk) + '</b>時，由你主持評定。</p>'; return; }
    if (!c) { box.innerHTML = '<p>你還沒有身分。到各國的「城」拜謁當地家主求仕官，或到「酒場」加入商人、忍者、海賊。評定與寄合在奇數月 1～5 日，忍者與海賊由頭領不定期召集。</p>'; return; }
    h += '<p><b>' + esc(V7Hyojo.rankShow(s, c.rankName || '')) + '</b>　功勳 <b>' + (c.merit || 0) + '</b>　' + esc(c.lordName || '') + '　' + nm + '地點：<b>' + kn(hk) + '</b>（' + V7Hyojo.meetWhen(s) + '）' + (k !== hk ? '　<span style="color:#a33">你現在在' + kn(k) + '，記得趕回去</span>' : '') + '</p>';
    if (m && m.k && make0(m)) {
      var left = (m.due - absM(s)) * 30 - day(s) + 10, p = prog(s, m), lock = s.pendingEventId || s.ending, r = p / m.goal;
      h += '<div style="border:2px solid #d9b45a;border-radius:10px;padding:10px;background:#fff8e6"><b style="font-size:17px">' + esc(kname(m.k)) + '</b>　功勳 ' + m.merit + '　<b>' + (V7Hyojo.irreg(s) && left <= 10 ? '隨時可能召集' : '剩 ' + Math.max(0, left) + ' 天') + '</b><br>' + esc(m.text) + '<div class="ax-pg"><i style="width:' + Math.min(100, r / 1.5 * 100) + '%"></i><u style="left:66.6%"></u></div>進度 <b>' + p + '／' + m.goal + '</b>' + (r >= 1.5 ? '　<b style="color:#0f7a5a">大功！</b>' : r >= 1 ? '　<b style="color:#0f7a5a">已達成</b>' + (/^(siege|envoy|sea)$/.test(m.k) ? '' : '，做到 ' + Math.ceil(m.goal * 1.5) + ' 算大功') : '');
      if (m.fund != null) h += '　公款剩 ' + Math.round(m.fund) + ' 貫'; h += '<br>';
      if (WORK[m.k]) h += k === hk ? '<p><button class="btn-primary" data-w="steady"' + (lock ? ' disabled' : '') + '>穩紮穩打（5 天）</button> <button class="btn-primary" data-w="rush"' + (lock ? ' disabled' : '') + '>趕工（5 天，六成機率近兩倍，否則幾乎白做）</button></p><small>靠' + WORK[m.k].a + ' ' + ab(s, WORK[m.k].a) + '、' + WORK[m.k].s + ' ' + sk(s, WORK[m.k].s) + '</small>' : '<p style="color:#a33">要回到' + kn(hk) + '才能辦理。</p>';
      else if (m.k === 'rice' || m.k === 'gun') {
        var ri = m.k === 'rice', st = stock(s, k, ri ? 'r' : 'g'), pr = ri ? ricePrice(s, k) : gunPrice(s, k), hg = (s.flags.hag || {})[m.k + k + ':' + absM(s)], u = ri ? '石' : '挺'; if (hg) pr = Math.round(pr * hg * 100) / 100;
        h += st > 0 ? '<p>' + kn(k) + '：每' + u + ' <b>' + pr + '</b> 貫，本月存量 <b>' + st + '</b> ' + u + '<br>' + (ri ? [10, 50, 999] : [1, 5, 99]).map(function (n) { return '<button data-by="' + n + '">買 ' + (n > 98 ? '全部' : n) + '</button> '; }).join('') + '<button data-hg="1"' + (hg ? ' disabled' : '') + '>議價（1 天，成功便宜兩成，失敗貴一成）</button></p>' : '<p>' + kn(k) + (ri ? '這個月的餘米已經買光，換個地方或等下個月。' : '沒有鐵砲可買。') + '</p>';
        h += ri ? '<small>平原米賤、山地米貴，秋收後便宜。隔壁：' + V7Kuni.neighbors(k).slice(0, 4).map(function (j) { return kn(j) + ' ' + ricePrice(s, j); }).join('、') + '</small>' : '<small>產地：' + Object.keys(GUNS).filter(function (j) { return cn(+j) === cn(k); }).map(function (j) { return kn(+j); }).join('、') + '</small>';
      } else if (m.k === 'spy') h += k === m.kuni ? '<p><button class="btn-primary" data-w="steady">市井打聽（5 天，較安全）</button> <button class="btn-primary" data-w="rush">夜探城內（5 天，快但容易被發現）</button></p><small>被發現就要和守將單挑</small>' : '<p>從大地圖前往<b>' + kn(m.kuni) + '</b>。</p>';
      else if (m.k === 'envoy') h += k === m.kuni ? (m.prog >= 100 ? '<p>談成了，回去覆命吧。</p>' : '<p>向' + esc((chr(V7Kuni.lordOf(m.fac)) || {}).name || '家主') + '進言（每次 4 天，猜中對方脾氣事半功倍）：<br><button data-pv="利">曉以利害（智力）</button> <button data-pv="情">動以情義（魅力）</button> <button data-pv="威">示以武威（武力）</button></p>') : '<p>從大地圖前往<b>' + kn(m.kuni) + '</b>。</p>';
      else if (m.k === 'siege') h += m.prog >= 1 ? '<p>城已攻下，回去覆命。</p>' : '<p><button class="btn-primary" id="ax-go">率軍攻打' + esc(K().by[m.kuni].castle) + '</button></p>';
      else if (m.k === 'sea') h += '<p>到「商家」的船塢出海迎戰。</p>';
      h += (m.log || []).length ? '<div style="font-size:13px;color:#444;margin-top:4px">' + m.log.map(esc).join('<br>') + '</div>' : ''; h += '</div>';
    } else h += '<p>目前沒有主命，時間都是自己的：修行、結緣、經商，或四處走走。' + (V7Hyojo.irreg(s) ? nm + '：' + V7Hyojo.meetWhen(s) + '。' : '下次' + nm + '在 ' + (s.month % 2 === 1 ? (s.month + 1) % 12 + 1 : s.month % 12 + 1) + ' 月 1～5 日。') + '</p>';
    h += '<p style="color:#a33;min-height:1.2em">' + esc(wmsg) + '</p><details><summary>近期紀錄（完成 ' + (s.flags.meireiDone || 0) + ' 件）</summary><small>' + (s.flags.hyojoLog || []).map(esc).join('<br>') + '</small></details>'; box.innerHTML = h; css();
    box.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { stint(b.dataset.w); }; }); box.querySelectorAll('[data-by]').forEach(function (b) { b.onclick = function () { buy(+b.dataset.by); }; }); box.querySelectorAll('[data-hg]').forEach(function (b) { b.onclick = haggle; }); box.querySelectorAll('[data-pv]').forEach(function (b) { b.onclick = function () { persuade(b.dataset.pv); }; });
    var g = $('ax-go'); if (g) g.onclick = function () { sortie(m.kuni); };
  }
  function make0(m) { return WORK[m.k] || /^(rice|gun|spy|envoy|siege|sea)$/.test(m.k); } // 舊版主命種類一律作廢

  /* ================= 出兵與戰果 ================= */
  function sortieInfo(s, k) {
    var f = V7Kuni.myFac(s), o = V7Kuni.owner(s, k); if (o === -1 || o === f) return { ok: false, why: '' }; var r = cmdRank(s), m = s.flags.meirei;
    if (f == null) return { ok: false, why: '沒有主家也沒有領地，無兵可出。' }; if (r < 4) return { ok: false, why: '侍大將以上才能領軍。' };
    if (((s.flags.dipl || {}).ally || {})[o]) return { ok: false, why: '對方是盟友，要先解除同盟。' }; if (foes(s).indexOf(k) < 0) return { ok: false, why: '沒有和我方領地相鄰，軍隊過不去。' };
    if (r === 4 && !(m && m.k === 'siege' && m.kuni === k)) return { ok: false, why: '侍大將要有主命才能出兵；部將以上可以自行請戰。' }; return { ok: true };
  }
  function siegeMap(k) { var q = K().by[k], cap = K().kuni.some(function (x) { return V7Kuni.capital(G.state, V7Kuni.owner(G.state, k)) === k; }); if (q.land === 'cn') return { 平原: 'siege_07_luoyang', 山地: 'siege_09_jiange', 沿海: 'siege_08_jingzhou', 雪國: 'siege_06_hulao' }[q.ter] || 'siege_10_border'; return cap && q.ter === '平原' ? 'siege_05_renkaku' : { 平原: 'siege_01_hirajiro', 山地: 'siege_02_yamajiro', 沿海: 'siege_04_mizujiro', 雪國: 'siege_03_hirayama' }[q.ter] || 'siege_10_border'; }
  function sortie(k) { var i = sortieInfo(G.state, k); if (!i.ok) { V7Hyojo.toast(i.why); return; } V7Campaign.open(k, 'atk'); }
  function spoils(s, k) { // 攻下的國歸誰：獨立＝自己；家臣依身分有領地上限，其餘歸主家
    var f = V7Kuni.myFac(s); if (f == null || f < 0) return true; var lim = { 5: 1, 6: 2, 7: 99 }[rank(s)] || 0; if (conqs(s).length < lim) return true;
    s.flags.facOv = s.flags.facOv || {}; s.flags.facOv[k] = f; return false;
  }
  window.addEventListener('v7siege', function (e) { var d = e.detail || {}, s = G && G.state, m = s && s.flags.meirei; if (d.won && d.role === 'atk' && m && m.k === 'siege' && m.kuni === d.kuni) { m.prog = 1; m.log.unshift('攻下' + K().by[d.kuni].castle + '！'); } setTimeout(function () { unify(G.state); R(); }, 50); });
  function unify(s) { if (!s || !K()) return; var f = V7Kuni.myFac(s); if (f == null) return; ['jp', 'cn'].forEach(function (l) { if (K().kuni.every(function (q) { if (q.land !== l) return true; var o = V7Kuni.owner(s, q.i); return o === -1 || o === f; })) G.addFeat({ id: 'end_unify_' + l, name: l === 'jp' ? '天下布武・一統日本' : '九州歸一・一統中原', path: '霸業', summary: f === -1 ? '群雄俯首，烽煙止息。你從一介無名之身，走到了天下的頂端。' : '主家終成霸業，而天下人都知道，這片江山有一半是你打下來的。' }); }); }

  /* ================= 仕官・自立 ================= */
  function join(f, cb) {
    var lid = V7Kuni.lordOf(f), l = chr(lid), r = G.runSystem(function (s) { if (V7Hyojo.pathOf(s)) return { ok: false, message: '你已走上' + V7Hyojo.PATHS[s.flags.path.id].n + '之路。' }; var q = rp.joinLord(s, lid, l ? l.name : '家主'); if (q.ok) { s.career.fac = f; s.flags.peers = null; s.flags.joinM = absM(s); } return q; }, 0); return r;
  }
  function careerView(box, row, btn, face, run) {
    var s = G.state, k = here(s), o = V7Kuni.owner(s, k), c = s.career;
    if (indep(s)) { box.appendChild(row('<b>獨立大名</b>　領國 ' + conqs(s).length + '：' + conqs(s).map(function (i) { return kn(i); }).join('、') + '<br><span class="v7note">在大地圖點相鄰敵國即可出兵。內政、外交、家臣都在這座城裡處理。</span>', [])); return feats(box, row, btn); }
    if (!c || !c.lordId) {
      if (o === -1) box.appendChild(row('這裡是你自己的領地。', [])); else {
        var lid = V7Kuni.lordOf(o), l = chr(lid) || { name: '家主' }, a = s.affinity[lid] || 0;
        box.appendChild(row(face(lid, 60) + '<b>' + esc(K().fac[o].n) + '</b>　家主 ' + esc(l.name) + '（好感 ' + a + '）<br><span class="v7note">仕官條件：家主好感 15 以上。想投效別家，就走到別家的領國去。</span>', [
          btn('拜謁（5 日）', function () { run(function (st) { var g = 4 + Math.round(ab(st, '魅力') / 12 + st.stats.名望 / 15); st.affinity[lid] = clamp((st.affinity[lid] || 0) + g, 0, 100); G.advanceDays(5); return { ok: true, message: l.name + '對你的印象不錯，好感 +' + g + '。' }; }, 0); }), btn('請求仕官', function () { var q = join(o); R(); V7Systems.say(q); }, a < 15)]));
      } return feats(box, row, btn);
    }
    var nx = rp.getNextRank(s), hk = home(s), info = rp.getRankInfo(c.rankLevel);
    box.appendChild(row(face(c.lordId, 60) + '主君 <b>' + esc(c.lordName) + '</b>（好感 ' + (s.affinity[c.lordId] || 0) + '）｜<b>' + esc(V7Hyojo.rankShow(s, c.rankName)) + '</b>｜功勳 ' + (c.merit || 0) + '｜月俸 ' + info.monthlyStipend + ' 貫' + (window.V7House ? '｜主君 ' + V7House.lordAge(s, c.fac || 0) + ' 歲' + (V7House.ill(s) ? '，<b style="color:#a33">臥病在床</b>' : '') : '') + '<br>' + (nx ? '<span class="v7note">下一階 ' + esc(nx.name) + '：功勳 ' + nx.minMerit + '、名望 ' + nx.minFame + '、主君好感 ' + nx.minLordAffinity + '。條件齊了，評定席上會宣布升遷。</span>' : ''), [
      btn('拜謁主君（5 日）', function () { run(function (st) { if (here(st) !== hk) return { ok: false, message: '主君在' + kn(hk) + '。' }; var g = 3 + Math.round(ab(st, '魅力') / 20); st.affinity[c.lordId] = clamp((st.affinity[c.lordId] || 0) + g, 0, 100); G.advanceDays(5); return { ok: true, message: '陪主君下棋閒談，好感 +' + g + '。' }; }, 0); }),
      btn('請辭（名望 −5）', function () { if (!confirm('確定離開' + c.lordName + '？功勳會歸零。')) return; run(function (st) { st.affinity[c.lordId] = clamp((st.affinity[c.lordId] || 0) - 25, 0, 100); st.stats.名望 = clamp(st.stats.名望 - 5, 0, 100); var f = c.fac || 0; Object.keys(st.flags.conq || {}).forEach(function (i) { delete st.flags.conq[i]; st.flags.facOv = st.flags.facOv || {}; st.flags.facOv[i] = f; }); st.career = null; st.flags.meirei = null; st.flags.peers = null; return { ok: true, message: '你交還領地與俸祿，重新成為浪人。' }; }, 0); })
    ].concat(window.V7House && V7House.ill(s) ? [btn('探病獻藥（60 貫、3 日）', V7House.heal)] : []).concat(c.rankLevel >= 7 && conqs(s).length ? [btn('謀叛自立', function () { if (!(((s.flags.ret || {}).list) || []).length) { V7Systems.say('一個人成不了事。先收至少一名家臣。'); return; } var W = plot(s), nm = W.map(function (w) { return kn(w[0]) + '的' + w[1].name; }).join('、'); if (!confirm('在評定間發難，背離' + c.lordName + '？你的領地會留下，主家會成為死敵。' + (nm ? '肯跟你走的城主：' + nm + '。' : '目前沒有別的城主肯跟你走（好感 60 以上才行）。'))) return; run(function (st) { var f = c.fac || 0; W.forEach(function (w) { st.flags.conq = st.flags.conq || {}; st.flags.conq[w[0]] = 1; if (st.flags.facOv) delete st.flags.facOv[w[0]]; }); st.career = null; st.flags.meirei = null; st.flags.peers = null; var d = st.flags.dipl; if (d) { d.rel[f] = -80; d.infamy = (d.infamy || 0) + 8; } st.affinity[c.lordId] = 0; return { ok: true, message: '你扯下主家的旗幟，升起了自己的家紋。天下多了一位大名！' }; }, 0); })] : [])));
    feats(box, row, btn);
  }
  function plot(s) { // 同志：主家非本城的領國裡，守將與你好感 60 以上的城主
    var f = V7Kuni.myFac(s), cap = V7Kuni.capital(s, f), mine = conqs(s).map(Number), used = {}; return K().kuni.filter(function (q) { return V7Kuni.owner(s, q.i) === f && q.i !== cap && mine.indexOf(q.i) < 0; }).map(function (q) { var c = V7Kuni.garrison(s, q.i, 6, f).filter(function (c) { return !used[c.id] && c.id !== V7Kuni.lordOf(f) && (s.affinity[c.id] || 0) >= 60; })[0]; if (c) used[c.id] = 1; return c && [q.i, c]; }).filter(Boolean);
  }
  function feats(box, row, btn) { var L = G.state.flags.feats || []; box.appendChild(row('<b>已達成的功名</b>　' + (L.map(function (x) { return esc(x.name) + '（' + x.y + '年）'; }).join('、') || '還沒有') + '<br><span class="v7note">隨時可以功成身退，把家業傳給下一代。</span>', [btn('隱退', function () { retire(); })])); }
  function retire() { if (confirm('就此隱退，由下一代繼承？這段人生會在這裡結束。')) V7End.retire(); }
  function age(s) { return ((s.hero && s.hero.age) || 20) + s.year - (s.flags.y0 || 1560); }
  function banner() {
    var p = $('ending-panel'), s = G.state; if (!p || s.ending) return; var id = s.flags.featNew, f = id && (s.flags.feats || []).filter(function (x) { return x.id === id; })[0]; if (!f) return;
    p.style.display = 'block'; p.innerHTML = '<h2>★ 功成名就：' + esc(f.name) + '</h2><p>' + esc(f.summary) + '</p><button class="btn-primary" id="ax-ct">志在四方，繼續遊歷</button> <button id="ax-rt">就此隱退，傳給下一代</button>'; $('ax-ct').onclick = function () { delete s.flags.featNew; R(); }; $('ax-rt').onclick = function () { retire(); };
  }

  /* ================= 選主角 ================= */
  var JOBS = { samurai: ['武士', { 統御: 8, 武力: 12 }, { 武藝: 15, 兵法: 10 }], merchant: ['商人', { 智力: 10, 外交: 8 }, { 算術: 18, 交涉: 12 }], ninja: ['忍者', { 武力: 8, 智力: 10 }, { 忍術: 16, 武藝: 6 }], pirate: ['海賊', { 武力: 10, 統御: 8 }, { 砲術: 14, 武藝: 8 }], exorcist: ['退魔師', { 智力: 10, 武力: 6 }, { 禮法: 16, 武藝: 6 }], doctor: ['醫者', { 智力: 12, 魅力: 6 }, { 醫術: 20 }], smith: ['鍛冶師', { 武力: 8, 政治: 6 }, { 鍛冶: 20 }], tea: ['茶人', { 魅力: 12, 外交: 6 }, { 茶道: 20, 禮法: 8 }] };
  var N = null;
  function newGame(first) {
    css(); close(); N = N || { tab: 'jp', cid: 'sg_019', scen: 'y1560', job: 'samurai', sex: 'm', w: 'sengoku', name: '', k: 0, serve: null, q: '' }; N.first = first === true; ov = document.createElement('div'); ov.id = 'ax-ov'; document.body.appendChild(ov); page();
  }
  /* 開局就在行裡的人：[行當, 據點國, 階級]。大商家、忍里頭領、海賊大將照身分開局 */
  var WAY = { sg_132: ['ninja', 3, 4], sg_133: ['ninja', 3, 4], sg_085: ['ninja', 14, 5], sg_061: ['ninja', 13, 3], sg_042: ['ninja', 3, 3], sg_267: ['ninja', 24, 3], sg_268: ['ninja', 3, 2], sg_517: ['ninja', 11, 2], sg_269: ['ninja', 11, 3], sg_380: ['ninja', 13, 2], sg_381: ['ninja', 3, 2], sg_382: ['ninja', 13, 2], sg_383: ['ninja', 13, 3], sg_384: ['ninja', 14, 2],
    sg_110: ['pirate', 40, 5], sg_111: ['pirate', 3, 5], sg_236: ['pirate', 40, 2], sg_272: ['pirate', 40, 4], sg_273: ['pirate', 40, 3], sg_210: ['pirate', 6, 4], sg_437: ['pirate', 39, 3], sk_079: ['pirate', 55, 4],
    sg_145: ['merchant', 10, 4], sg_146: ['merchant', 10, 4], sg_144: ['merchant', 10, 3], sg_147: ['merchant', 10, 2], sg_252: ['merchant', 10, 3], sg_253: ['merchant', 8, 3], sg_254: ['merchant', 7, 4], sg_255: ['merchant', 7, 4], sg_257: ['merchant', 10, 2], sg_508: ['merchant', 10, 3], sg_509: ['merchant', 8, 3], sg_510: ['merchant', 8, 3], sg_511: ['merchant', 10, 3], sg_512: ['merchant', 10, 4], sg_516: ['merchant', 10, 3] };
  var WORG = { ninja: '忍里', pirate: '水軍', merchant: '商家' }, WK = { sengoku: { ninja: 3, pirate: 3, merchant: 10 }, sanguo: { ninja: 57, pirate: 61, merchant: 52 } };
  function wayT(w) { return (w[0] === 'merchant' ? V7Guild.mart(w[1]) + WORG.merchant : V7Guild.crew(w[0], w[1])) + '【' + V7Hyojo.PATHS[w[0]].ladder[w[2] - 1][0] + '】'; }
  function sv(c, f) { return N.serve == null ? (WAY[c.id] && (f == null || WAY[c.id][2] >= 4) ? 2 : f != null ? 1 : 0) : N.serve === 2 && !WAY[c.id] || N.serve === 1 && f == null ? 0 : N.serve; }
  function enter(s, w) { // 直接入行：階級、功勳、手下與本錢照身分給
    var P = V7Hyojo.PATHS[w[0]], lv = w[2]; s.flags.path = { id: w[0], lv: lv, merit: P.ladder[lv - 1][1], home: w[1] }; s.flags.kuni = w[1];
    s.gold = Math.max(s.gold, w[0] === 'merchant' ? [300, 600, 1200, 2400, 4000][lv - 1] : [300, 400, 500, 700, 1000][lv - 1]); s.stats.名望 = Math.max(s.stats.名望, [10, 15, 25, 38, 50][lv - 1]); if (w[0] === 'merchant') s.stats.商才 = Math.max(s.stats.商才, 20 + lv * 6); else { s.stats.武藝 = Math.max(s.stats.武藝, 20 + lv * 5); V7Guild._dbg.gd(s).men = [0, 0, 80, 250, 500][lv - 1]; }
  }
  var lordFac = V7Kuni.lordFac, facOf = V7Kuni.affil;
  function eras() { // 開局年代：八個史實年，加上全員同世的夢幻與降鬼
    var D = V7Era.D.eras, L = Object.keys(D).map(function (y) { return ['y' + y, y + ' 年', D[y].t, D[y].d]; }).concat([['sengoku', '夢幻', '群雄同世', '不分年代，所有名將同時在世。人物不改名，歷史大事仍會發生。'], ['oni', '異聞', '降鬼七家', '妖幕府作亂，七個家族各守一方。']]), d = L.filter(function (x) { return x[0] === N.scen; })[0];
    return '<div class="ax-era">' + L.map(function (x) { var ok = V7Fuda.sc(x[0]); return '<button data-sc="' + x[0] + '" class="' + (x[0] === N.scen ? 'on' : '') + '"' + (ok ? '' : ' disabled style="opacity:.45"') + '><small>' + x[1] + '</small><b>' + (ok ? x[2] : '札 ' + V7Fuda.need(x[0]) + ' 張') + '</b></button>'; }).join('') + '</div><p class="ax-ed">' + esc(d[3]) + (/^y/.test(N.scen) ? '　<b>' + G.data.characters.filter(function (c) { return c.world !== '三國'; }).length + '</b> 位戰國人物在世' : '') + '</p>';
  }
  function page() {
    if (!V7Fuda.sc(N.scen)) N.scen = 'y1560'; if (N.tab !== 'me' && !V7Fuda.hero(N.cid)) N.cid = N.tab === 'cn' ? 'sk_001' : 'sg_019';
    var Y0 = +N.scen.slice(1) || 1560, st = { year: Y0, month: 1, flags: { scen: N.scen, y0: Y0 } }, c = N.tab === 'me' ? null : chr(N.cid), h = '<div class="ax-ng"><h2>選擇主角</h2><div style="margin-bottom:6px">' + [['jp', '戰國人物'], ['cn', '三國人物'], ['me', '自創主角']].map(function (t) { return '<button class="ax-tab' + (N.tab === t[0] ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '' + (N.tab !== 'me' ? '　<input id="ax-q" placeholder="找人" value="' + esc(N.q) + '" style="width:90px;padding:5px">' : '') + '　<button id="ax-fd" class="ax-tab">札帳 ' + V7Fuda.n() + ' 張</button></div>' + eras();
    var old = G.state; G.state = st; V7Kuni.apply(); if (N.tab === 'jp' && c && !G.data.characters.some(function (x) { return x.id === c.id; })) { N.cid = 'sg_001'; if (!G.data.characters.some(function (x) { return x.id === 'sg_001'; })) N.cid = 'sg_019'; c = chr(N.cid); }
    h += '<div class="bd">';
    if (N.tab === 'me') {
      h += '<p>姓名 <input id="ax-nm" value="' + esc(N.name) + '" placeholder="無名" maxlength="8" style="padding:6px;font-size:16px">　<label><input type="radio" name="sx" value="m"' + (N.sex === 'm' ? ' checked' : '') + '>男</label> <label><input type="radio" name="sx" value="f"' + (N.sex === 'f' ? ' checked' : '') + '>女</label>　起點 <select id="ax-k">' + K().kuni.filter(function (q) { return (q.land === 'cn') === (N.w === 'sanguo'); }).map(function (q) { return '<option value="' + q.i + '"' + (q.i === N.k ? ' selected' : '') + '>' + q.n + '（' + esc(K().fac[q.f].n) + '）</option>'; }).join('') + '</select>　<label><input type="radio" name="wd" value="sengoku"' + (N.w !== 'sanguo' ? ' checked' : '') + '>日本</label> <label><input type="radio" name="wd" value="sanguo"' + (N.w === 'sanguo' ? ' checked' : '') + '>中原</label></p><div class="ax-grid">' +
        Object.keys(JOBS).map(function (j) { return '<div class="ax-c' + (N.job === j ? ' on' : '') + '" data-j="' + j + '"><img src="../assets/art2/hero/' + N.sex + '_' + j + '_' + N.w + '.webp" alt=""><b>' + JOBS[j][0] + '</b><br><small>' + Object.keys(JOBS[j][1]).join('・') + '</small></div>'; }).join('') + '</div>' + meStart();
    } else h += '<div class="ax-grid">' + G.data.characters.filter(function (x) { return (x.world === '三國') === (N.tab === 'cn') && (!N.q || (x.name + x.tag).indexOf(N.q) >= 0); }).map(function (x) { if (!V7Fuda.hero(x.id)) return '<div class="ax-c" style="opacity:.4;cursor:default"><i>札</i><b>' + esc(x.name) + '</b></div>'; return '<div class="ax-c' + (N.cid === x.id ? ' on' : '') + '" data-c="' + x.id + '">' + V7Pic.face(img(x.id), 88, 92, { ch: esc(x.name[0]) }) + '<b>' + esc(x.name) + '</b></div>'; }).join('') + '</div>';
    h += '</div><div style="border-top:2px solid #b8a273;padding-top:8px;margin-top:6px">';
    if (c) { var f = facOf(c), lord = lordFac(c.id) != null; h += '<b style="font-size:18px">' + esc(c.name) + '</b>　' + (V7Era.on(st) && c.world !== '三國' ? (V7Era.about(c.id) ? '約 ' : '') + V7Era.age(st, c.id) + ' 歲　' : '') + esc(c.tag) + '<br>' + ['統御', '武力', '智力', '政治', '外交', '魅力'].map(function (k) { return k + ' ' + c[k]; }).join('　') + '<br>' + (lord ? '<b>以大名身分開局</b>，統領' + esc(K().fac[f].n) + '：' + K().kuni.filter(function (q) { return q.f === f; }).map(function (q) { return q.n; }).join('、') : (WAY[c.id] ? '<label><input type="radio" name="sv" value="2"' + (sv(c, f) === 2 ? ' checked' : '') + '>以' + esc(wayT(WAY[c.id])) + '起步</label>　' : '') + (f != null ? '<label><input type="radio" name="sv" value="1"' + (sv(c, f) === 1 ? ' checked' : '') + '>在' + esc(K().fac[f].n) + '仕官</label>　' : '') + '<label><input type="radio" name="sv" value="0"' + (sv(c, f) === 0 ? ' checked' : '') + '>以浪人之身起步</label>'); }
    G.state = old;
    h += '<div style="margin-top:8px"><button class="btn-primary" id="ax-ok" style="font-size:17px">開始這段人生</button> ' + (!N.first ? '<button id="ax-no" class="ax-tab">取消</button>' : '') + '</div></div></div>'; var sc = ov.querySelector('.bd'), y = sc ? sc.scrollTop : 0; ov.innerHTML = h; ov.querySelector('.bd').scrollTop = N.keep ? y : 0; N.keep = 1;
    ov.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { N.tab = b.dataset.t; N.keep = 0; N.q = ''; if (N.tab === 'cn') N.cid = 'sk_001'; if (N.tab === 'jp') N.cid = 'sg_019'; page(); }; }); ov.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { N.cid = b.dataset.c; N.serve = null; page(); }; }); ov.querySelectorAll('[data-j]').forEach(function (b) { b.onclick = function () { keepName(); N.job = b.dataset.j; if (WK.sengoku[N.job]) N.k = WK[N.w === 'sanguo' ? 'sanguo' : 'sengoku'][N.job]; page(); }; });
    ov.querySelectorAll('[data-sc]').forEach(function (b) { b.onclick = function () { keepName(); N.scen = b.dataset.sc; page(); }; }); var on = ov.querySelector('.ax-era .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 60; var q = $('ax-q'); if (q) q.onchange = function () { N.q = q.value.trim(); page(); }; ov.querySelectorAll('[name=sx]').forEach(function (b) { b.onchange = function () { keepName(); N.sex = b.value; page(); }; }); ov.querySelectorAll('[name=wd]').forEach(function (b) { b.onchange = function () { keepName(); N.w = b.value; N.k = N.w === 'sanguo' ? 52 : 0; page(); }; }); ov.querySelectorAll('[name=sv]').forEach(function (b) { b.onchange = function () { N.serve = +b.value; }; });
    if ($('ax-k')) $('ax-k').onchange = function () { keepName(); page(); };
    $('ax-fd').onclick = function () { keepName(); V7Fuda.open(); }; $('ax-ok').onclick = begin; if ($('ax-no')) $('ax-no').onclick = function () { close(); V7Kuni.apply(); R(); };
  }
  function meStart() { // 自創主角：武士可直接仕官，商人、忍者、海賊直接入行
    var w = WORG[N.job], on = N.serve !== 0, f = K().by[N.k] && K().by[N.k].f, t = w ? '入行，從' + (N.job === 'merchant' ? V7Guild.mart(N.k) + WORG.merchant : V7Guild.crew(N.job, N.k)) + '【' + V7Hyojo.PATHS[N.job].ladder[0][0] + '】做起' : N.job === 'samurai' && f != null ? '在' + esc(K().fac[f].n) + '仕官，從【足輕組頭】做起' : ''; if (!t) return '';
    return '<p><label><input type="radio" name="sv" value="1"' + (on ? ' checked' : '') + '>' + t + '</label>　<label><input type="radio" name="sv" value="0"' + (on ? '' : ' checked') + '>以浪人之身起步</label></p>';
  }
  function keepName() { var e = $('ax-nm'); if (e) N.name = e.value.trim(); var k = $('ax-k'); if (k) N.k = +k.value; }
  function begin() {
    keepName(); var c = N.tab === 'me' ? null : chr(N.cid), nm = c ? c.name : N.name || '無名', s, k, f, way = null, pick;
    G.newGame({ playerName: nm }); s = G.state; s.flags.scen = N.scen; s.year = +N.scen.slice(1) || 1560; s.flags.y0 = s.year; if (c) s.hero = { cid: c.id, name: nm }; V7Kuni.apply(); var era = V7Era.on(s) && c && c.world !== '三國'; var ST = ['統御', '武力', '智力', '政治', '外交', '魅力'];
    if (c) { s.hero = { cid: c.id, name: nm, img: img(c.id), age: era ? V7Era.age(s, c.id) : 20 + hash(c.id) % 9 }; ST.forEach(function (x) { s.born[x] = c[x]; s.abil[x] = Math.round(c[x] * 0.72); }); Object.keys(c.技藝熟練 || {}).forEach(function (x) { s.skills[x] = Math.round(c.技藝熟練[x] * 0.55); }); k = V7Kuni.kuniOf(c); f = facOf(c); pick = sv(c, f); if (pick === 2) way = WAY[c.id]; }
    else { var J = JOBS[N.job]; s.hero = { cid: null, name: nm, img: '../assets/art2/hero/' + N.sex + '_' + N.job + '_' + N.w + '.webp', age: 18 }; s.gender = N.sex; Object.keys(J[1]).forEach(function (x) { s.born[x] += J[1][x]; s.abil[x] += J[1][x]; }); Object.keys(J[2]).forEach(function (x) { s.skills[x] = (s.skills[x] || 0) + J[2][x]; }); k = N.k; f = N.job === 'samurai' && N.serve !== 0 ? K().by[k].f : null; if (WORG[N.job] && N.serve !== 0) way = [N.job, k, 1]; }
    s.stats.武藝 = Math.round(10 + s.abil.武力 * 0.25); s.stats.商才 = Math.round(8 + s.abil.智力 * 0.2); s.stats.名望 = c ? 15 : 10; s.flags.kuni = k; s.affinity = {}; V7Kuni.garrison(s, k, 4).forEach(function (x) { s.affinity[x.id] = 12; });
    var avg = ST.reduce(function (a, x) { return a + s.born[x]; }, 0) / 6;
    if (c && lordFac(c.id) != null) {
      var own = K().kuni.filter(function (q) { return q.f === f; }).map(function (q) { return q.i; }); s.flags.conq = {}; own.forEach(function (i) { s.flags.conq[i] = 1; }); if (own.indexOf(k) < 0) k = own[0]; s.flags.kuni = s.flags.seat = k; s.gold = 1500; s.stats.名望 = 45; s.flags.food = 400;
      s.flags.ret = { list: G.data.characters.filter(function (x) { return x.id !== c.id && facOf(x) === f && (x.world === '三國') === (c.world === '三國'); }).sort(function (a, b) { return b.統御 + b.武力 - a.統御 - a.武力; }).slice(0, era ? clamp(own.length * 2 + 2, 4, 10) : 4).map(function (x, i) { return { id: x.id, loy: 80, kuni: null, mer: [950, 750, 380, 320][i] || 200, m0: [950, 750, 380, 320][i] || 200, rk: i < 2 ? 3 : 2 }; }), pool: [], poolM: '' };
      own.forEach(function (i) { V7Naisei._dbg.dom(i).t = 700; });
    } else if (way) { enter(s, way); k = way[1]; } else if (f != null && (!c || pick === 1)) {
      var h = V7Kuni.capital(s, f), E = era ? V7Era.rankAt(s, c, f) : null, lv = c && avg >= 80 ? 3 : 2, l = V7Kuni.lordOf(f); if (!c) h = k; if (E) lv = E.lv; s.affinity[l] = 40; s.stats.名望 = [15, 20, 25, 38, 48, 58, 68][lv]; s.career = { lordId: l, lordName: chr(l).name, fac: f, rankLevel: lv, rankId: rp.getRankInfo(lv).id, rankName: rp.getRankInfo(lv).name, merit: rp.getRankInfo(lv).minMerit, castleName: null }; s.flags.kuni = h; k = h; if (E && E.k != null) { s.flags.conq = {}; s.flags.conq[E.k] = 1; s.flags.seat = s.flags.kuni = k = E.k; s.gold = 900; V7Naisei._dbg.dom(k).t = 500; }
    }
    s.logs = [s.year + '年1月：' + nm + '（' + age(s) + ' 歲）在' + kn(k) + (way ? '，以' + wayT(way) + '的身分' : '') + '展開了新的人生。']; if (N.tab === 'me') s.flags.joinM = 0; V7Fuda.start(s); N = null; close(); if (window.V7Map && V7Map.hide) V7Map.hide(); R(); V7Town.show(); check();
  }

  /* ================= 掛接 ================= */
  function month(s) {
    if (rank(s) >= 1) rp.collectStipend(s); unify(s);
    var a = age(s); if (s.month === 1) { s.flags.ageMsg = a; var L = V7Era.span(s); if (L != null ? s.year >= L - 1 : a >= 50 && Math.random() < (a - 48) * 0.03) { if (s.flags.ill) { s.ending = { id: 'end_life', name: '壽終正寢', path: '一生', summary: V7Hero.name() + '在 ' + a + ' 歲這年安然闔眼。' + ((s.flags.feats || []).length ? '世人記得的是「' + s.flags.feats[s.flags.feats.length - 1].name + '」這個名號。' : '未竟的志向，就託付給下一代。') }; } else { s.flags.ill = 1; up(s, '武力', -5); G._pushLog('【年歲】' + a + ' 歲的冬天大病一場，武力 −5。該想想身後事了。'); } } }
  }
  function init(game, render, first) {
    G = game; R = render; rp = new window.V7RankPromotion(); css();
    var P = Object.getPrototypeOf(game), adv = P.advanceDays, am = P._advanceMonth;
    P.advanceDays = function (n) { n = Math.round(n || 0); while (n > 0 && !this.state.ending) { var d = Math.min(5, n); adv.call(this, d); n -= d; miss(this.state); } };
    P._advanceMonth = function () { var r = am.apply(this, arguments); try { month(this.state); } catch (e) { console.error('v7 axis', e); } return r; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    if (game.state && game.state.ending && game.state.ending.id === 'end_wanderer') game.state.ending = null; // 舊版三年到期的存檔可以接著玩
    if (game.state && game.state.flags.meirei && !make0(game.state.flags.meirei)) game.state.flags.meirei = null;
    var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { draw(); banner(); setTimeout(check, 30); } catch (e) { console.error(e); } };
    Promise.all(['art_map', 'temp_art'].map(function (f) { return fetch('./data/' + f + '.json').then(function (r) { return r.json(); }).catch(function () { return {}; }); })).then(function (a) { art = Object.assign({}, a[1].map || {}, a[0].map || a[0].characters || a[0]); if (first) newGame(true); else R(); });
  }
  window.V7Axis = { init: init, face: function (id) { return img(id); }, newGame: newGame, redraw: function () { if (N && $('ax-ok')) page(); }, spoils: spoils, sortie: sortie, sortieInfo: sortieInfo, cmdRank: cmdRank, careerView: careerView, foes: foes, home: home, age: age, get open() { return !!ov; }, _dbg: { get G() { return G; }, council: council, host: hostCouncil, stint: stint, make: make, begin: begin, get N() { return N; }, check: check, facOf: facOf, siegeMap: siegeMap } };
})();
