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
  function img(id) { var u = window.V7Edit && V7Edit.pic(id); if (u) return u; var k = aged(id); return art[k] ? '../' + art[k] : null; }
  function aged(id) { // 主角年少與晚年各有一張立繪（CMD-272）
    if (!art[id + '_y'] && !art[id + '_o'] || !G || !G.state || !window.V7Era) return id; var a = V7Era.age(G.state, id); return a == null ? id : a <= 21 && art[id + '_y'] ? id + '_y' : a >= 45 && art[id + '_o'] ? id + '_o' : id; }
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
  // 水軍和技術研發頁同一套算法：學過的技藝，或由統御、智力推得的底子，取高的
  function sk(s, k) { var v = (s.skills && s.skills[k]) || 0, a = s.abil || {}; return k === '水軍' ? Math.max(v, Math.round(((a.統御 || 40) + (a.智力 || 40)) / 2.6)) : v; }
  function up(s, k, n) { if (s.abil && s.abil[k] != null) s.abil[k] = clamp(s.abil[k] + n, 0, 100); }

  /* ================= 主命 ================= */
  /* work：在本城一次做 5 天；[能力, 技藝, 說明, 順帶成長的能力] */
  var POOL = { // 每種差事要到第幾級才會派下來
    samurai: { till: 1, trade: 1, wall: 1, patrol: 1, rice: 1, horse: 1, talent: 1, drill: 2, gun: 2, spy: 2, ship: 2, conscript: 3, burn: 3, rumor: 3, envoy: 3, court: 4, mine: 4, siege: 4, recruit: 5, extend: 5 },
    merchant: { shop: 1, survey: 1, ship: 1, rice: 1, gun: 1, debt: 1, ad: 1, treasure: 1, talent: 1, deal: 2, loan: 2, invest: 2, fort: 2, recruit: 3 },
    ninja: { spy: 1, rumor: 1, genin: 1, guard: 1, nuke: 1, trend: 1, talent: 1, burn: 1, steal: 2, route: 2, raid: 2, kill: 2, snatch: 2, recruit: 2, fort: 3, envoy: 3 },
    pirate: { seadrill: 1, toll: 1, escort: 1, shipyard: 1, harbor: 1, spy: 1, sea: 1, bigship: 2, boat: 2, coast: 2, route: 2, recruit: 2, block: 3, iron: 3, envoy: 3 }
  };
  var GUNS = { 10: 1, 11: 1, 4: 1, 5: 1, 43: 1, 52: 1, 20: 1, 60: 1, 16: 1 };
  function hash(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973; return h; }
  function ricePrice(s, k) { var q = K().by[k], b = { 平原: 0.8, 雪國: 1, 沿海: 1.1, 山地: 1.3 }[q.ter] || 1, m = s.month; return Math.round(100 * b * (0.85 + hash(k + ':' + absM(s)) % 36 / 100) * (m >= 9 && m <= 11 ? 0.8 : m >= 5 && m <= 7 ? 1.25 : 1) * (window.V7Kuwa ? V7Kuwa.riceF(s, k) : 1)) / 100; }
  function stock(s, k, w) { var mk = s.flags.mk || {}, key = w + k + ':' + absM(s); return (w === 'r' ? 60 + hash('r' + key) % 70 : GUNS[k] ? 6 + hash('g' + key) % 8 : 0) - (mk[key] || 0); }
  function take(s, k, w, n) { var key = w + k + ':' + absM(s); s.flags.mk = s.flags.mk || {}; Object.keys(s.flags.mk).forEach(function (x) { if (x.slice(x.lastIndexOf(':') + 1) !== String(absM(s))) delete s.flags.mk[x]; }); s.flags.mk[key] = (s.flags.mk[key] || 0) + n; }
  function gunPrice(s, k) { return 8 + hash('gp' + k + ':' + absM(s)) % 5; }
  function foes(s) { // 主家（或自己）領地旁的敵國
    var f = V7Kuni.myFac(s), out = {}, ally = (s.flags.dipl || {}).ally || {}; if (f == null) f = -9;
    K().kuni.forEach(function (q) { var o = V7Kuni.owner(s, q.i); if (o !== f && o !== -1) return; V7Kuni.neighbors(q.i).forEach(function (j) { var p = V7Kuni.owner(s, j); if (p !== f && p !== -1 && !ally[p] && K().by[j].land === q.land) out[j] = 1; }); });
    return Object.keys(out).map(Number);
  }
  function others(s) { var f = V7Kuni.myFac(s), hk = home(s), land = K().by[hk == null ? here(s) : hk].land, seen = {}; K().kuni.forEach(function (q) { var o = V7Kuni.owner(s, q.i); if (q.land === land && o >= 0 && o !== f && V7Kuni.capital(s, o) != null) seen[o] = 1; }); return Object.keys(seen).map(Number); }
  // v8.44 出使要趕得回來：只挑單程 20 天內的勢力，沒有就挑最近的
  function nearby(s, L) { var h = home(s); if (h == null) h = here(s); var d = function (f) { return V7Map.days(h, V7Kuni.capital(s, f)) || 99; }, A = L.filter(function (f) { return d(+f) <= 20; }); return A.length ? A : L.slice().sort(function (a, b) { return d(+a) - d(+b); }).slice(0, 1); }
  // v8.42 身分越高，交下來的事功勞越大；不然侍大將要跑八趟才升一次
  function nearK(s, L) { var h = home(s); if (h == null) h = here(s); var d = function (i) { return V7Map.days(h, i) || 99; }, A = L.filter(function (i) { return d(i) <= 20; }); return A.length ? A : L.slice().sort(function (a, b) { return d(a) - d(b); }).slice(0, 1); }
  // v8.44 來回超過 50 天的遠差事給四個月，期中評定不收
  function span(s, m) { var h = home(s); if (h == null) h = here(s); var to = m.kuni != null ? m.kuni : null; return to != null && (V7Map.days(h, to) || 0) * 2 > 50 ? 4 : 2; }
  function make(s, k) { var m = makeBase(s, k), rk = car(s).rankLevel || 0; if (m && m.merit && rk > 2) m.merit = Math.round(m.merit * (1 + (rk - 2) * 0.3)); if (m && !V7Task.has(k)) m.due = absM(s) + span(s, m); return m; }
  function makeBase(s, k) {
    var r = Math.max(1, car(s).rankLevel); if (V7Task.has(k)) { var q = V7Task.make(s, k, r); if (q) { q.t0 = absM(s); q.due = absM(s) + span(s, q); } return q; }
    var m = { k: k, prog: 0, t0: absM(s), due: absM(s) + 2, merit: 0, log: [] }, t, f;
    if (k === 'rice') { m.goal = r <= 2 ? 90 : 90 + r * 45; m.fund = Math.round(m.goal * 1.15); m.merit = 50 + r * 6; m.text = '採買軍糧：帶回 ' + m.goal + ' 石。各地米價與存量不同，省下的錢也算功勞。'; }
    else if (k === 'gun') { m.goal = r <= 2 ? 8 : 6 + r * 4; m.fund = m.goal * 11; m.merit = 60 + r * 8; m.text = '採買鐵砲：帶回 ' + m.goal + ' 挺。只有少數大匠聚集之地有貨。'; }
    else if (k === 'spy') { t = nearK(s, foes(s)); if (!t.length) return null; m.kuni = t[rnd(t.length)]; m.goal = 100; m.merit = 70 + r * 6; m.text = '潛入' + kn(m.kuni) + '（' + K().by[m.kuni].castle + '），摸清城防與兵力。'; }
    else if (k === 'envoy') { f = nearby(s, others(s)); if (!f.length) return null; m.fac = f[rnd(f.length)]; m.kuni = V7Kuni.capital(s, m.fac); m.goal = 100; m.merit = 65 + r * 6; m.text = '出使' + K().fac[m.fac].n + '（' + kn(m.kuni) + '），說動對方與我方交好。'; }
    else if (k === 'siege') { t = foes(s); if (!t.length) return null; m.kuni = t[rnd(t.length)]; m.goal = 1; m.merit = 160 + r * 20; m.text = '出兵攻取' + kn(m.kuni) + '（' + K().by[m.kuni].castle + '）。'; }
    else if (k === 'sea') { m.goal = 1 + (r >= 3 ? 1 : 0); m.base = (s.flags.sea || {}).win || 0; m.merit = 70 + r * 8; m.text = '掃蕩敵船：在海戰中取勝 ' + m.goal + ' 次。'; }
    return m;
  }
  function options(s) {
    var c = car(s), id = c === s.career ? 'samurai' : c.id, r = c.rankLevel, U = POOL[id], z = {}, L = Object.keys(U).filter(function (k) { z[k] = Math.random() - (U[k] === Math.min(r, id === 'samurai' ? 5 : 3) ? 0.25 : 0) + ((s.flags.mrLast || []).indexOf(k) >= 0 ? 0.6 : 0); return r >= U[k]; }).sort(function (a, b) { return z[a] - z[b]; }), out = [], used = {};
    L.forEach(function (k) { if (out.length >= 4 || used[k]) return; var m = make(s, k); if (m) { used[k] = 1; out.push(m); } }); return out;
  }
  function opens(s) { var c = car(s); if (!c) return ''; var U = POOL[c === s.career ? 'samurai' : c.id], n = c.rankLevel, L; for (n++; n <= 5; n++) { L = Object.keys(U).filter(function (k) { return U[k] === n; }); if (L.length) return '再升' + (n - c.rankLevel > 1 ? ' ' + (n - c.rankLevel) + ' ' : '一') + '級，就能接：' + L.map(kname).join('、'); } return ''; }
  function kname(k) { return V7Task.name(k) || ({ rice: '採買軍糧', gun: '採買鐵砲', spy: '敵國偵察', envoy: '出使外交', siege: '攻城略地', sea: '掃蕩敵船' }[k] || k); }
  function prog(s, m) { return m.k === 'sea' ? ((s.flags.sea || {}).win || 0) - m.base : m.prog; }

  /* 辦主命的畫面在 v7_task.js；這裡留下買糧、買鐵砲、出使的規則 */
  function spend(days) { G.advanceDays(days); if (!G.state.pendingEventId) { var ev = G._checkEventTrigger(); if (ev) G.state.pendingEventId = ev.id; else G.checkEnding(); } }
  function buy(n) {
    var s = G.state, m = s.flags.meirei, k = here(s); if (!m) return; var r = m.k === 'rice', p = r ? ricePrice(s, k) : gunPrice(s, k), hg = (s.flags.hag || {})[m.k + k + ':' + absM(s)]; if (hg) p = Math.round(p * hg * 100) / 100;
    n = Math.min(n, stock(s, k, r ? 'r' : 'g')); if (n < 1) return; var c = Math.ceil(p * n); if (m.fund + s.gold < c) { wmsg = '公款加上自己的錢也不夠（需 ' + c + ' 貫）。'; R(); return; }
    var own = Math.max(0, c - m.fund); m.fund = Math.max(0, m.fund - c); s.gold -= own; m.prog += n; take(s, k, r ? 'r' : 'g', n); m.log.unshift('在' + kn(k) + '買進 ' + n + (r ? ' 石' : ' 挺') + '，每' + (r ? '石 ' : '挺 ') + p + ' 貫' + (own ? '（自掏腰包 ' + own + '）' : '') + '。'); if (m.log.length > 6) m.log.length = 6; wmsg = ''; R();
  }
  function haggle() {
    var s = G.state, m = s.flags.meirei, k = here(s), key = m.k + k + ':' + absM(s); s.flags.hag = s.flags.hag || {}; Object.keys(s.flags.hag).forEach(function (x) { if (x.slice(x.lastIndexOf(':') + 1) !== String(absM(s))) delete s.flags.hag[x]; }); if (s.flags.hag[key]) return;
    var p = clamp(0.25 + sk(s, '交涉') / 200 + ab(s, '外交') / 220, 0.2, 0.85), ok = Math.random() < p; s.flags.hag[key] = ok ? 0.8 : 1.1;
    m.log.unshift(ok ? '一番討價還價，掌櫃答應便宜兩成。' : '話說僵了，掌櫃反而漲了一成。'); G.runSystem(function (st) { st.skills.交涉 = clamp((st.skills.交涉 || 0) + 1, 0, 100); return { ok: true }; }, 0); spend(1); R();
  }
  function wayP(s, way, f) { // 說動的機會：能力為主；智力 60 以上看得出對方脾氣，順著說更有把握
    var a = ab(s, way === '利' ? '智力' : way === '情' ? '魅力' : '武力'); return clamp(0.12 + a / 230 + ab(s, '外交') / 330 + sk(s, '交涉') / 420 + (ab(s, '智力') >= 60 && way === taste(f) ? 0.15 : 0), 0.1, 0.95);
  }
  function taste(f) { return ['利', '情', '威'][hash('lk' + f) % 3]; }
  function persuade(way) { // 出使：成敗看人物素質
    var s = G.state, m = s.flags.meirei, l = chr(V7Kuni.lordOf(m.fac)) || {}, good = Math.random() < wayP(s, way, m.fac), a = way === '利' ? ab(s, '智力') : way === '情' ? ab(s, '魅力') : ab(s, '武力');
    var v = 12 + a * 0.2 + ab(s, '外交') * 0.15 + sk(s, '交涉') * 0.1, t; if (good) { v *= 1.8; t = (l.name || '家主') + '連連點頭。'; } else if (Math.random() < 0.25) { v = -8; t = (l.name || '家主') + '臉色一沉。'; } else t = (l.name || '家主') + '不置可否。';
    v = Math.round(v); m.prog = Math.max(0, m.prog + v); t = '以「' + { 利: '利害', 情: '情義', 威: '武威' }[way] + '」相勸：' + t + (v >= 0 ? '+' : '') + v; m.last = [good ? 1 : 0, t]; m.log.unshift(t); if (m.log.length > 6) m.log.length = 6;
    if (m.prog >= 100 && !m.rel) { m.rel = 1; var d = m.k === 'deal' ? null : s.flags.dipl; if (m.k === 'deal') { s.gold += 80; m.log.unshift('對方把這一季的採買全交給了你，先付訂金 80 貫。'); } if (d) d.rel[m.fac] = clamp((d.rel[m.fac] || 0) + 25, -100, 100); if (d) m.log.unshift('雙方互換誓書，關係 +25。'); } spend(4); R();
  }

  /* ================= 評定 ================= */
  function css() {
    if ($('ax-css')) return; var e = document.createElement('style'); e.id = 'ax-css';
    e.textContent = '.ax-hero{display:flex;gap:10px;align-items:flex-end;margin:4px 0}.ax-hero img{width:104px;height:120px;object-fit:contain;object-position:bottom;flex:none;animation:axin .35s}@keyframes axin{from{opacity:0;transform:translateX(-24px)}}.ax-hero>div{flex:1;min-width:0;max-width:340px}.ax-hero p{display:flex;align-items:center;gap:6px;margin:0;line-height:1.35;font-size:14px}.ax-hero i{flex:1;height:10px;background:#e2d5ac;border-radius:5px;overflow:hidden}.ax-hero i b{display:block;height:100%;background:#0047AB;border-radius:5px;transition:width .5s}.ax-hero em{font-style:normal;width:2em;text-align:right}.ax-era{display:flex;gap:6px;overflow-x:auto;padding:2px 0 6px;-webkit-overflow-scrolling:touch}.ax-era button{flex:1 0 82px;border:1px solid #b8a273;border-radius:8px;background:#fffaf0;color:#3a2a12;padding:5px 4px;cursor:pointer;line-height:1.3}.ax-era small{display:block;font-size:13px;color:#8a6a3a}.ax-era b{font-size:16px;white-space:nowrap}.ax-era .on{background:#7a2a1a;border-color:#7a2a1a;color:#fff}.ax-era .on small{color:#ffe0a8}.ax-bio{margin:6px 0;font-size:15px;color:#5a4526}.ax-bio summary{cursor:pointer;font-weight:700}.ax-ed{margin:0 0 6px;font-size:15px;color:#5a4526}#ax-ov{position:fixed;inset:0;z-index:8800;background:#000c;display:flex;align-items:center;justify-content:center;font-family:"Microsoft JhengHei",sans-serif}#ax-st{position:relative;width:100%;height:100%;overflow:hidden;background:#2a2118 50% 30%/cover;color:#fff;display:flex;flex-direction:column}' +
      '#ax-st:before{content:"";position:absolute;inset:0;background:linear-gradient(#0003,#000b)}#ax-hd{position:relative;padding:10px 16px;font-size:18px;font-weight:700;color:#ffe9b0;text-shadow:0 1px 3px #000}#ax-mid{position:relative;flex:1;min-height:0;display:flex;gap:12px;align-items:flex-end;padding:0 14px}' +
      '#ax-hall{position:relative;flex:1;min-height:0;--x0:27%;--dx:12.5%}.hl-b{position:absolute;left:50%;bottom:12%;height:min(64%,62vw);transform:translateX(-50%);z-index:2}.hl-b,.hl-p{display:flex;align-items:flex-end;justify-content:center}.hl-p{width:15%}.hl-b img,.hl-p img{flex:none;height:calc(100%*var(--k));display:block;filter:drop-shadow(0 6px 5px #000a)}.hl-b span,.hl-p span{position:absolute;left:50%;bottom:-4px;transform:translateX(-50%);background:#120c08d9;border:1px solid #b8923f;border-radius:5px;padding:2px 9px;white-space:nowrap;font-size:14px;line-height:1.35;text-align:center;z-index:9}.hl-b span{font-weight:700;color:#ffe9b0;font-size:16px}' +
      '.hl-p{position:absolute;bottom:calc(5% - var(--d)*7%);height:calc(58% + var(--d)*9%)}.hl-p span i{font-style:normal;color:#ffd97a;margin-right:5px}.hl-p span small{display:block;color:#cdbb92;font-size:12px}.hl-p span{bottom:calc(var(--d)*7% + 2px)}.hl-p .fl{transform:scaleX(-1)}.hl-p.me span{border-color:#ffd97a;background:#5a3410e6;box-shadow:0 0 8px #ffd97a}.hl-p.me img{filter:drop-shadow(0 0 7px #ffd97a) drop-shadow(0 6px 5px #000a)}' +
      '#ax-box{position:relative;z-index:12;margin:0 auto 12px;width:min(calc(100% - 28px),1120px);box-sizing:border-box;background:#161018f2;border:2px solid #d9b45a;border-radius:10px;padding:10px 14px;max-height:52%;overflow:auto;display:grid;grid-template-columns:auto 1fr;gap:4px 16px;align-items:start}#ax-box .ax-f{grid-row:1/3;border:1px solid #b8923f}#ax-box .ax-t,#ax-bs{grid-column:2}#ax-box b.n{color:#ffd97a;font-size:18px}.ax-t{font-size:17px;line-height:1.6}#ax-bs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:7px}' +
      '.ax-b{display:block;width:100%;text-align:left;background:#3a2a10;color:#ffe9b0;border:1px solid #d9b45a;border-radius:8px;padding:8px 12px;font-family:inherit;font-size:16px;line-height:1.5;cursor:pointer}.ax-b:hover:not(:disabled){background:#5a4018}.ax-b:disabled{opacity:.45;cursor:default}.ax-b small{color:#d8c79a}' +
      '.ax-peer{display:flex;align-items:center;gap:8px;background:#0008;border-radius:8px;padding:4px 8px;margin:4px 0;font-size:14px}.ax-peer img{width:34px;height:42px;object-fit:cover;object-position:top;border-radius:5px}.ax-peer.me{outline:2px solid #ffd97a}' +
      '.ax-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}.ax-c{background:#fff8e6;color:#222;border:2px solid #b8a273;border-radius:8px;padding:4px;text-align:center;cursor:pointer;font-size:13px}.ax-c.on{border-color:#c0392b;box-shadow:0 0 0 2px #c0392b}.ax-c .pf{display:block;margin:0 auto}.ax-c img,.ax-c>i:not(.pf){width:100%;height:92px;object-fit:cover;object-position:top;border-radius:5px;display:block;background:#e8dcc4;font:700 34px/92px serif;color:#8a6d3b}' +
      '.ax-ng{width:min(97vw,1000px);height:min(94vh,720px);background:#f6efdf;color:#222;border-radius:12px;padding:12px 16px;display:flex;flex-direction:column}.ax-ng h2{margin:0 0 6px;color:#8a3b1e}.ax-ng .bd{flex:1;min-height:0;overflow:auto}.ax-tab{padding:6px 14px;border:1px solid #b8a273;background:#fff;border-radius:8px;margin-right:6px;cursor:pointer;font-size:15px}.ax-tab.on{background:#8a3b1e;color:#fff}' +
      '.ax-pg{height:12px;background:#e4d9bd;border-radius:6px;overflow:hidden;margin:6px 0;position:relative}.ax-pg i{display:block;height:100%;background:#0f7a5a}.ax-pg u{position:absolute;top:0;bottom:0;width:2px;background:#c0392b}@media(max-width:640px){#ax-hall{--x0:9%;--dx:9%}.hl-p{width:34%}.hl-p.far:not(.me){display:none}.hl-p.me{left:50%!important;right:auto!important;transform:translateX(-50%);bottom:0!important;height:36%!important;z-index:8!important}.hl-p.me img{transform:none}.hl-p.me span{bottom:2px!important}.hl-p[style*="--d:0"]:not(.me) span{bottom:auto;top:0}.hl-p[style*="--d:0"]:not(.me) span small{display:none}.hl-p{height:calc(40% + var(--d)*7%)}.hl-b{height:min(46%,66vw);bottom:41%}.hl-p span,.hl-b span{font-size:13px;padding:1px 5px}#ax-box{max-height:60%;padding:9px 10px;gap:4px 10px}#ax-box .ax-f{grid-row:1;zoom:.72}#ax-bs{grid-column:1/3}.ax-t{font-size:16px}}';
    document.head.appendChild(e);
  }
  function close() { if (ov) { ov.remove(); ov = null; } }
  function stage(o) { // {ttl,img,side,name,text,btns:[[html,fn,disabled]]}
    css(); close(); ov = document.createElement('div'); ov.id = 'ax-ov'; var bg = o.bg || (cn(here(G.state)) ? 'bg_council_cn' : 'bg_council_jp');
    ov.innerHTML = '<div id="ax-st" style="background-image:url(../assets/art2/bg/' + bg + '.webp)"><div id="ax-hd">' + esc(o.ttl) + '</div><div id="ax-hall"' + (o.talk ? ' class="tk"' : '') + '>' + (o.talk ? bubbles(o.talk) : seats(o.side, { u: o.img, n: o.name || V7Hero.name() })) + '</div><div id="ax-box">' + (o.img ? V7Pic.face(o.img, 104, 124, { cls: 'ax-f' }) : '') + '<div class="ax-t">' + (o.name ? '<b class="n">' + esc(o.name) + '</b><br>' : '') + o.text + '</div><div id="ax-bs"></div></div></div>';
    document.body.appendChild(ov); (o.talk || []).forEach(function (x, i) { var e = ov.querySelectorAll('.ax-tk')[i]; if (e && x.fn) e.onclick = x.fn; }); if (o.fx) fx(o.fx); var bx = $('ax-bs'); (o.btns || []).forEach(function (b) { var e = document.createElement('button'); e.className = 'ax-b'; e.innerHTML = b[0]; e.disabled = !!b[2]; e.onclick = b[1]; bx.appendChild(e); }); V7Term.fix(ov);
  }
  /* 評定發言：大頭貼配對話框，左右輪流、一個接一個跳出來。{u:圖, n:名, t:話, k:主張, me, fn:點了採納, off:不能點} */
  function bubbles(L) {
    return L.map(function (x, i) { return '<' + (x.fn || x.off ? 'button' : 'div') + ' class="ax-tk' + (i % 2 ? ' r' : '') + (x.me ? ' me' : '') + (x.fn ? ' go' : '') + '"' + (x.off ? ' disabled' : '') + ' style="animation-delay:' + i * 0.22 + 's">' + V7Pic.face(x.u || '../assets/art2/hero/m_samurai_sengoku.webp', 76, 88, { cls: 'ax-tf' }) + '<span class="ax-tb"><b>' + esc(x.n) + (x.k ? '<em>' + esc(x.k) + '</em>' : '') + '</b><span>' + x.t + '</span></span></' + (x.fn || x.off ? 'button' : 'div') + '>'; }).join('');
  }
  (function () { var c = document.createElement('style'); c.textContent = '@keyframes axTalk{from{opacity:0;transform:translateY(14px) scale(.94)}to{opacity:1;transform:none}}#ax-hall.tk{display:grid;grid-template-columns:repeat(2,minmax(0,540px));justify-content:center;align-content:center;gap:12px 22px;padding:6px 14px;overflow-y:auto}.ax-tk{display:flex;align-items:center;gap:16px;min-width:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;animation:axTalk .32s both}.ax-tk.r{flex-direction:row-reverse}.ax-tf{flex:none;border:2px solid #d9b45a;border-radius:8px;box-shadow:0 3px 10px #000a}.ax-tb{position:relative;flex:1;min-width:0;background:#fff8e6;color:#2a1a0c;border:2px solid #b8923f;border-radius:12px;padding:8px 13px;font-size:16px;line-height:1.5;box-shadow:0 3px 10px #0008}.ax-tb:before{content:"";position:absolute;left:-9px;top:50%;width:14px;height:14px;margin-top:-8px;background:#fff8e6;border:solid #b8923f;border-width:0 0 2px 2px;transform:rotate(45deg)}.ax-tk.r .ax-tb:before{left:auto;right:-9px;border-width:2px 2px 0 0}.ax-tb b{display:block;color:#7a2a1a;font-size:15px}.ax-tb em{font-style:normal;font-weight:400;font-size:13px;background:#7a2a1a;color:#fff3d6;border-radius:9px;padding:1px 9px;margin-left:8px}.ax-tk.me .ax-tf{border-color:#ffe27a;box-shadow:0 0 10px #ffd97a}.ax-tk.go{cursor:pointer}.ax-tk.go:hover .ax-tb,.ax-tk.go:focus-visible .ax-tb{background:#ffe9b0;border-color:#c0392b}.ax-tk:disabled{filter:grayscale(.7) brightness(.7)}@media(max-width:700px){#ax-hall.tk{grid-template-columns:1fr;align-content:start;gap:7px;padding:4px 10px}.ax-tf{zoom:.62}.ax-tb{padding:5px 10px;font-size:14px;line-height:1.4}.ax-tk{gap:12px}}@media(prefers-reduced-motion:reduce){.ax-tk{animation:none}}'; document.head.appendChild(c); })();
  /* 同僚各自的主張：看他最擅長哪一項；沒有名字的夥伴按月輪替 */
  var SAY = {
    內政: ['田裡多收一成，比多養一百個兵實在。', '百姓吃得飽，才肯替我們守城。', '倉裡有米，說話才大聲。先顧農事吧。', '河堤再不修，秋天的收成就難說了。', '城下的市集該再開一區，商人自己會來。'],
    軍事: ['刀放久了會鏽，兵閒久了會散。該操練了。', '與其等人打上門，不如我們先動手。', '給我三百人，邊境那座砦我去拿。', '槍不夠長、馬不夠多，這才是眼前的急事。', '敵人正盯著我們。城牆再加高一層吧。'],
    外交: ['一封信能辦到的事，何必用人命去換？', '東邊穩住了，西邊才放得開手腳。', '先送份禮過去，探探對方的口氣。', '敵人的敵人，正好請來喝杯茶。', '多一個盟友，就少一面要守的牆。'],
    貨: ['倉庫還空著一半，現在不進貨要等什麼時候？', '我看過船單，下個月貨價一定漲。', '別貪多，挑好賣的囤就夠了。'], 客: ['大名家的帳雖然慢，可是從來不倒。', '熟客一句好話，勝過十塊招牌。', '我認得那家的管事，讓我去走一趟。'], 店: ['帳上少的每一文，都是從這裡漏掉的。', '夥計的工錢該調了，不然留不住人。', '先把賒出去的收回來，再談新生意。'],
    術: ['手腳慢的人，活不過第二趟。', '夜裡再加一個時辰的功課。', '新來的孩子還不能放出去，再等等。'], 情: ['茶屋那條線斷了，得有人補上。', '先知道的人，才有得選。', '城裡的米價，也是一種消息。'],
    船: ['船底都長滿藤壺了，怎麼追得上人？', '槳手要換一批年輕的。', '帆布補了又補，該做新的了。'], 路: ['初八的潮水最急，誰懂誰就贏。', '那道窄口守住，半個海都是我們的。', '礁石的位置，我閉著眼也畫得出來。']
  };
  var YES = ['說得有理，我也這麼想。', '好！算我一份。', '這主意可行。', '早該這麼辦了。'], NO = ['哼，說得倒輕巧。', '再想想吧，這樁事沒那麼簡單。', '時候還沒到。', '換作是我，不會這麼做。'];
  function views(s, PR) {
    var L = rank(s) >= 1 ? peersOf(s) : mates(s), sd = absM(s), used = {};
    return L.filter(function (p) { return !p.me; }).slice(0, 6).map(function (p, i) {
      var c = p.id && chr(p.id), h = hash(p.n + sd), o = c ? PR.slice().sort(function (a, b) { return (c[b[1]] || 0) - (c[a[1]] || 0); })[h % 4 ? 0 : 1] : PR[h % PR.length], S = SAY[o[0]], j = h % S.length, g = 0; while (used[o[0] + j] && g++ < S.length) j = (j + 1) % S.length; used[o[0] + j] = 1;
      return { u: p.img || (p.id ? img(p.id) : null), n: p.n, k: o[0], t: S[j] };
    });
  }
  function fx(o) { // 覆命與升遷：蓋章、功勳跳數
    var e = document.createElement('div'); e.className = 'ax-fx' + (o.bad ? ' bad' : ''); e.innerHTML = '<small>' + esc(o.sub) + '</small><b>' + o.k + '</b>' + (o.line ? '<span>' + esc(o.line) + '</span>' : '') + (o.num != null ? '<span>功勳 <i>0</i></span>' : ''); $('ax-st').appendChild(e);
    var n = e.querySelector('i'), t0 = Date.now(); if (n) (function up() { var u = Math.max(0, Math.min(1, (Date.now() - t0 - 500) / 900)); n.textContent = (o.num >= 0 ? '＋' : '－') + Math.round(Math.abs(o.num) * u); if (u < 1 && n.isConnected) setTimeout(up, 40); })();
  }
  (function () { var c = document.createElement('style'); c.textContent = '@keyframes axBand{from{opacity:0;transform:scaleX(.2)}to{opacity:1;transform:none}}@keyframes axStamp{0%{opacity:0;transform:scale(3) rotate(-12deg)}100%{opacity:1;transform:scale(1) rotate(-4deg)}}.ax-fx{position:absolute;left:0;right:0;top:9%;z-index:8;display:flex;flex-direction:column;align-items:center;padding:10px 0 12px;background:linear-gradient(90deg,#0000,#120a05ee 18%,#120a05ee 82%,#0000);border-block:2px solid #d9b45a;pointer-events:none;animation:axBand .3s both;color:#f7edd8}.ax-fx small{font-size:17px;color:#ffd98a}.ax-fx b{font-size:64px;line-height:1.25;color:#ffe27a;text-shadow:0 3px 0 #7a2a1a,0 0 14px #000;animation:axStamp .45s .25s both}.ax-fx.bad b{color:#c9c2b4;text-shadow:0 3px 0 #333}.ax-fx span{font-size:18px}.ax-fx i{font-style:normal;font-size:26px;font-weight:700;color:#ffe27a}'; document.head.appendChild(c); })();

  function peersOf(s) { // 同僚與功勳
    var f = s.flags, hk = home(s); if (hk == null) return [];
    if (!f.peers || f.peersFac !== V7Kuni.myFac(s)) { f.peers = {}; f.peersFac = V7Kuni.myFac(s); V7Kuni.garrison(s, hk, 6).filter(function (c) { return c.id !== s.career.lordId; }).slice(0, 5).forEach(function (c, i) { f.peers[c.id] = Math.round((s.career.merit || 0) * (0.6 + i * 0.25) + rnd(60)); }); }
    return Object.keys(f.peers).map(function (id) { return { id: id, n: (chr(id) || {}).name || id, m: f.peers[id] }; }).concat([{ me: 1, n: V7Hero.name(), m: s.career.merit || 0 }]).sort(function (a, b) { return b.m - a.m; });
  }
  /* 行裡的同僚：同一行、離據點近的有名人物優先，其餘是沒有名字的夥伴 */
  var MATE = { merchant: [['手代・彌助', 'town/folk/peddler_m_young'], ['番頭・宗右衛門', 'town/folk/innkeeper_m_mid'], ['見習・三吉', 'town/folk/child_boy'], ['女將・阿菊', 'hero/f_merchant_sengoku']], ninja: [['中忍・霞', 'hero/f_ninja_sengoku'], ['下忍・藏', 'hero/m_ninja_sengoku'], ['下忍・疾風', 'hero/m_ninja_sanguo'], ['上忍・朧', 'hero/f_ninja_sanguo']], pirate: [['水夫頭・源太', 'hero/m_pirate_sengoku'], ['舵手・阿波', 'town/folk/fisherman_m_mid'], ['砲手・阿鐵', 'hero/f_pirate_sengoku'], ['水夫・八', 'hero/m_pirate_sanguo']] };
  function grown(s, id) { var a = window.V7Era && V7Era.on(s) ? V7Era.age(s, id) : null; var h = V7Hero.cid() && chr(V7Hero.cid()), fc = V7Kuni.affil(chr(id)), out = WAY[id][0] !== 'merchant' && fc != null && fc !== (h ? V7Kuni.affil(h) : null); return !out && (a == null || a >= 18); } // 替別家大名做事的人，不出席本家的密會、船議
  function wayBoss(s, p) { var H = Object.keys(WAY).filter(function (id) { return WAY[id][0] === p.id && WAY[id][2] >= 4 && chr(id) && grown(s, id) && id !== V7Hero.cid() && (p.id !== 'merchant' ? V7Guild.crew(p.id, WAY[id][1]) === V7Guild.crew(p.id, p.home || 0) : WAY[id][1] === (p.home || 0)); }); return p.lv >= 5 ? null : H[0] || null; }
  function mates(s) {
    var f = s.flags, p = V7Hyojo.pathOf(s); if (!p) return []; var B = wayBoss(s, p), g = f.mates, hid = V7Hero.cid();
    if (!g || g.id !== p.id || g.home !== p.home) {
      var L = Object.keys(WAY).filter(function (id) { return WAY[id][0] === p.id && id !== hid && id !== B && chr(id) && grown(s, id) && (p.id === 'merchant' ? WAY[id][1] === p.home : V7Guild.crew(p.id, WAY[id][1]) === V7Guild.crew(p.id, p.home || 0)); }).slice(0, 3).map(function (id) { return { id: id }; });
      MATE[p.id].forEach(function (x) { if (L.length < 5) L.push({ n: x[0], i: x[1] }); }); g = f.mates = { id: p.id, home: p.home, L: L.map(function (x, i) { x.m = Math.round((p.merit || 0) * (0.55 + i * 0.12) + rnd(80)); return x; }) };
    }
    return g.L.filter(function (x) { return !x.id || chr(x.id) && x.id !== B && grown(s, x.id); }).map(function (x) { return { id: x.id, n: x.id ? chr(x.id).name : x.n, img: x.id ? img(x.id) : '../assets/art2/' + x.i + '.webp', m: x.m }; }).concat([{ me: 1, n: V7Hero.name(), m: p.merit || 0 }]).sort(function (a, b) { return p.id === 'ninja' && tier(b) - tier(a) || b.m - a.m; });
    function tier(x) { return x.me ? p.lv : x.id ? WAY[x.id][2] : { 上忍: 3, 中忍: 2 }[x.n.slice(0, 2)] || 1; } // 忍者先看位階，再看功勳
  }
  function peerHtml(s) { var L = rank(s) >= 1 ? peersOf(s) : mates(s); return L.map(function (p) { return { u: p.me ? V7Hero.img() : p.img || img(p.id), n: p.n, t: '功勳 ' + p.m, me: p.me }; }); }
  function seats(L, B) { // 主位在上，兩側依功勳由近到遠列座：左一、右一、左二……
    var h = B && (B.u || B.n) ? '<div class="hl-b"' + (B.u ? '' : ' hidden') + '><img class="' + V7Pic.cls(B.u) + '" style="--k:' + V7Pic.k(B.u) + '" src="' + esc(V7Pic.cut(B.u || '')) + '" alt=""><span>' + esc(B.n || '') + '</span></div>' : ''; L = (L || []).slice(0, 6);
    return h + L.map(function (p, i) { var d = Math.floor(i / 2), z = i % 2; return '<div class="hl-p' + (p.me ? ' me' : '') + (d > 1 ? ' far' : '') + '" style="--d:' + d + ';' + (z ? 'right' : 'left') + ':calc(var(--x0) - ' + d + '*var(--dx));z-index:' + (3 + d) + '"><img class="' + (z ? 'fl' : '') + V7Pic.cls(p.u) + '" style="--k:' + V7Pic.k(p.u) + '" src="' + esc(V7Pic.cut(p.u || '../assets/art2/hero/m_samurai_sengoku.webp')) + '" alt=""><span><i>' + (i + 1) + '</i>' + esc(p.n) + '<small>' + esc(p.t || '') + '</small></span></div>'; }).join('');
  }
  function boss(s) { var c = car(s); if (rank(s) >= 1) return { n: s.career.lordName, i: img(s.career.lordId) }; var p = V7Hyojo.pathOf(s), w = p && wayBoss(s, p); if (p && p.lv >= 5) return { n: V7Hero.name(), i: V7Hero.img(), self: 1 }; return w ? { n: chr(w).name, i: img(w) } : { n: p && p.lv >= 5 ? { merchant: '大番頭', ninja: '長老', pirate: '老船頭' }[p.id] : c.lordName, i: '../assets/art2/' + { merchant: 'town/folk/merchant_m_rich', ninja: 'town/folk/elder_man', pirate: 'town/folk/fisherman_m_mid' }[(p || {}).id || 'merchant'] + '.webp' }; }
  function council() {
    var s = G.state, c = car(s), B = boss(s), nm = V7Hyojo.meetName(s), ttl = s.year + '年' + s.month + '月　' + nm + '（' + kn(home(s)) + '）', m = s.flags.meirei;
    var head = !!B.self, side = function () { return peerHtml(s).filter(function (p) { return !head || !p.me; }); };
    if (c !== s.career && c.id === 'merchant' && !head && V7Hyojo.pathOf(s) && wayBoss(s, V7Hyojo.pathOf(s))) ttl += '　町眾合議・本月輪值主持：' + B.n;
    s.flags.hyM = absM(s); V7Hyojo.nextCall(s); if (day(s) > 5 && s.flags.hyWait !== absM(s) && s.flags.joinM !== absM(s)) V7Hyojo.addMerit(s, -8, '評定遲到，被當眾責備'); if (rank(s) >= 1) { s.affinity[s.career.lordId] = clamp((s.affinity[s.career.lordId] || 0) + 2, 0, 100); Object.keys(peersOf(s) && s.flags.peers).forEach(function (id) { s.flags.peers[id] += 25 + rnd(45); }); } else { mates(s); s.flags.mates.L.forEach(function (x) { x.m += 20 + rnd(40); }); }
    function step1() { // 上次主命的評價
      var dz = window.V7Dai && rank(s) >= 1 && V7Dai.settle(s); if (dz) return stage({ ttl: ttl, img: B.i, side: side(), name: B.n, text: dz.t, btns: [['叩首', m ? step1 : promo]] });
      if (!m) return stage({ ttl: ttl, img: B.i, side: side(), name: B.n, text: (head ? '你在主位坐下。「都到齊了。這兩個月的活，由我分派。」' : '「諸位到齊了。' + (s.flags.meireiDone ? '這兩個月各自辛苦，往後仍要勤勉。' : (c.rankLevel >= 3 ? '近來各地都不平靜，大家要多出力。' : V7Hero.name() + '，你是新面孔。先從小事做起，讓大家看看你的本事。')) + '」'), btns: [['聽候吩咐', promo]] });
      if (m.due > absM(s) && prog(s, m) < m.goal) return stage({ ttl: ttl, img: B.i, side: side(), name: B.n, text: '「' + esc(kname(m.k)) + '路途遠，期限還沒到。去辦吧。」', btns: [['領命退下', end]] });
      var r = prog(s, m) / m.goal, mer, t, done = prog(s, m); m.fund = m.fund || 0; s.flags.meirei = null;
      if (r >= 1.5 && !/^(siege|envoy|sea|deal)$/.test(m.k)) { mer = Math.round(m.merit * 1.5); t = '「做得比吩咐的還多！這份功勞，我記下了。」'; }
      else if (r >= 1) { mer = m.merit; t = '「好，交代的事都辦妥了。」'; } else if (r >= 0.5) { mer = Math.round(m.merit * 0.3); t = '「只做了一半？念你盡力，這次不追究。」'; } else { mer = -20; t = '「這點事都辦不好，叫我怎麼把重任交給你？」'; }
      if (r >= 1 && m.fund > 0) { mer += Math.round(m.fund / 15); t += '<br>省下的公款 ' + Math.round(m.fund) + ' 貫，主君另記一功。'; }
      if (r >= 1) { if (window.V7Rissin) V7Rissin.note(s, 'mission'); if (window.V7Jinya) V7Jinya.give(s, 1, '主命達成'); s.flags.meireiDone = (s.flags.meireiDone || 0) + 1; s.stats.名望 = clamp(s.stats.名望 + 2, 0, 100); s.gold += 20 * c.rankLevel; } if (c.lordId) s.affinity[c.lordId] = clamp((s.affinity[c.lordId] || 0) + (r >= 1 ? 6 : r >= 0.5 ? 0 : -5), 0, 100);
      V7Hyojo.addMerit(s, mer, (r >= 1 ? '完成' : r >= 0.5 ? '半途' : '未達成') + '主命「' + kname(m.k) + '」'); var card = { k: r >= 1.5 ? '大功' : r >= 1 ? '達成' : r >= 0.5 ? '半途' : '未成', bad: r < 1, sub: '覆命・' + kname(m.k), line: m.goal > 1 ? '成果 ' + Math.round(done) + '／' + m.goal : '', num: mer }; m = null;
      stage({ ttl: ttl, img: B.i, side: side(), name: B.n, text: t + '<br><b>功勳 ' + (mer >= 0 ? '+' : '') + mer + '</b>' + (r >= 1 ? '、名望 +2、賞金 ' + 20 * c.rankLevel + ' 貫' : ''), btns: [['退回席上', promo]], fx: card });
    }
    function promo() {
      if (rank(s) >= 1) { var old = V7Hyojo.rankShow(s, c.rankName), q = rp.tryPromote(s); if (q.ok) return stage({ fx: { k: '昇進', sub: old + ' → ' + V7Hyojo.rankShow(s, q.rank.name), line: '月俸 ' + q.rank.monthlyStipend + ' 貫' }, ttl: ttl, img: B.i, side: side(), name: B.n, text: '「' + V7Hero.name() + '屢立功勞，從今日起升為<b>' + esc(V7Hyojo.rankShow(s, q.rank.name)) + '</b>！」<br>月俸 ' + q.rank.monthlyStipend + ' 貫' + (q.rank.level === 4 ? '。<b>今後可以領軍出陣。</b>' : q.rank.level === 5 ? '。<b>攻下的第一座城可作為你的領地。</b>' : q.rank.level === 7 ? '。<b>可以擁有領國，也可以選擇自立。</b>' : ''), btns: [['叩謝主君', ask]] }); }
      ask();
    }
    function ask() { // 提案：看能力，合時宜的多一點把握
      if (head) return orders();
      var PR = {
        samurai: [['內政', '政治', '增產興業，充實倉廩', '「倉裡的米，今年總覺得少了些……」'], ['軍事', '統御', '整軍經武，先發制人', '「邊境的探子回報，鄰國又在集結。」'], ['外交', '外交', '遠交近攻，結好鄰邦', '「四面皆敵，睡也睡不安穩。」']],
        merchant: [['貨', '智力', '趁便宜先囤貨，等開春再賣', '「棉價一天三變，真教人頭疼。」'], ['客', '外交', '多跑幾家大名，拿下長年的生意', '「老主顧走了兩家，新面孔卻一個也沒有。」'], ['店', '政治', '把帳目理清，省下的就是賺的', '「分店報上來的帳，總差那麼一點。」']],
        ninja: [['術', '武力', '再練半年，寧可少接也不失手', '「上個月有兩個孩子沒回來。」'], ['情', '智力', '多布眼線，消息比刀值錢', '「山下的事，我們知道得越來越晚了。」'], ['客', '外交', '跟幾家大名同時往來，誰也不得罪', '「老雇主的賞錢，一次比一次少。」']],
        pirate: [['船', '統御', '修好舊船，操練槳手', '「上次追一條商船，竟然讓它跑了。」'], ['路', '智力', '摸清潮流，守住要道', '「聽說有船專挑半夜從我們眼前溜過去。」'], ['客', '外交', '跟商人談好過路錢，細水長流', '「商船都繞遠路了，再搶下去要喝海風。」']]
      }[c === s.career ? 'samurai' : c.id], hx = hash('h' + absM(s) + (c.lordId || c.id)) % 3, hot = PR[hx][0], hint = PR[hx][3], V = views(s, PR), al = function (o) { return V.filter(function (v) { return v.k === o[0]; }).length; }, pp = function (o) { return clamp(ab(s, o[1]) / 115 + (o[0] === hot ? 0.15 : -0.05) + Math.min(3, al(o)) * 0.03, 0.05, 0.95); };
      stage({ ttl: ttl, img: B.i, side: side(), talk: V.length ? V : null, name: B.n, text: hint + '<br>' + esc(B.n) + '環視眾人。<b>要提出意見嗎？</b>（採不採納，看你的能力與時機）', btns: PR.map(function (o) {
        return ['「' + o[2] + '」　<small>靠' + o[1] + ' ' + ab(s, o[1]) + '　把握 ' + Math.round(pp(o) * 100) + '%' + (al(o) ? '　同席有 ' + al(o) + ' 人同主張' : '') + '</small>', function () { var p = pp(o), ok = Math.random() < p, n = 18 + c.rankLevel * 5; if (ok) V7Hyojo.addMerit(s, n, '意見獲採納'); else if (c.lordId) s.affinity[c.lordId] = clamp((s.affinity[c.lordId] || 0) - 2, 0, 100); stage({ ttl: ttl, img: B.i, side: side(), talk: V.length ? [{ u: V7Hero.img(), n: V7Hero.name(), k: o[0], t: esc(o[2]) + '。', me: 1 }].concat(V.slice(0, 5).map(function (v, i) { var y = v.k === o[0] || ok && i % 2 === 0; return { u: v.u, n: v.n, t: (y ? YES : NO)[(hash(v.n) + i) % 4] }; })) : null, name: B.n, text: ok ? '「說得好！就照你的意思辦。」<br><b>功勳 +' + n + '</b>' : '「此事容後再議。」<br>座上有人掩嘴偷笑。', btns: [['退回席上', orders]] }); }];
      }).concat([['保持沉默', orders]]) });
    }
    function orders() {
      if (!car(s)) return close(); var L = options(s), D = window.V7Dai ? V7Dai.offers(s) : [], dl = window.V7Dai && V7Dai.line(s); if (!L.length) L = [make(s, 'patrol')]; if (D.length) L = L.slice(0, 5 - D.length);
      stage({ ttl: ttl, img: B.i, side: side(), name: B.n, text: '' + (dl ? '「你身上還有大事，小差事接不接隨你。」<br><b>' + esc(dl) + '</b>' : (head ? '「哪一件由我親自出馬？其餘交給弟兄們。」' : '「接下來兩個月，誰願意擔下這些差事？」')) + '<br><small>完成得功勳；做到一倍半有大功；做不到一半會被責罰。</small>', btns: D.map(function (o) {
        return ['<b>大命・' + esc(V7Dai.text(s, o)) + '</b>　功勳 ' + o.merit + '　期限 ' + V7Dai.mon(o.len) + '<br><small>長期任務：期間不必出席評定，領軍費 ' + (o.k === 'crush' ? 600 : 300) + ' 貫，兵馬由你調度。</small>', function () { var g = V7Dai.accept(s, o); stage({ ttl: ttl, img: B.i, side: side(), name: B.n, text: '席上忽然安靜了下來。「這件事，我想了很久，還是只能交給你。」<br><b>' + esc(V7Dai.text(s, s.flags.dai)) + '</b>，' + V7Dai.mon(o.len) + '內辦成。<br><small>軍費 ' + g + ' 貫已撥下。在大地圖點相鄰的敵國就能出兵。</small>', btns: [['領命退下', end]] }); }];
      }).concat(L.map(function (m) {
        return ['<b>' + esc(kname(m.k)) + '</b>　功勳 ' + m.merit + (m.fund ? '　公款 ' + m.fund + ' 貫' : '') + '<br><small>' + esc(m.text) + '</small>', function () { s.flags.meirei = m; s.flags.mrLast = [m.k].concat(s.flags.mrLast || []).slice(0, 3); s.flags.meirei.log = []; log(s, '【' + nm + '】領命' + (m.text.indexOf(kname(m.k)) === 0 ? '：' : '「' + kname(m.k) + '」：') + m.text); stage({ ttl: ttl, img: B.i, side: side(), name: B.n, text: '「好！就交給你。」<br>' + esc(m.text) + '<br><small>期限：' + (V7Hyojo.irreg(s) ? '下次召集之前，至少有兩個月' : '下次' + nm + '（' + ((s.month + 1) % 12 + 1) + '月上旬）之前') + '。散會後點畫面上的主命牌，就能去辦。</small>', btns: [[head ? '分派下去' : '領命退下', end]] }); }];
      })).concat(window.V7Gun && V7Gun.can(s).ok ? [['<b>請命領兵</b><br><small>帶一支軍團出陣，走到哪、打哪座城由你決定。</small>', function () { end(); V7Gun.marshal(); }]] : []).concat([['這次先不接（留時間給自己）', function () { log(s, '【' + nm + '】這次沒有接主命。'); end(); }]]) });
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
      var bt = props.map(function (p, i) { var c = best(p[0]); return ['', function () { s.gold -= p[3]; var r = p[2](c); L.forEach(function (m) { if (m.id === c.id) m.loy = Math.min(100, m.loy + 5); }); log(s, '【評定】採納' + c.name + '的' + p[1] + '：' + r + '。'); props.splice(i, 1); n--; if (n > 0) show(r); else { stage({ ttl: ttl, img: V7Hero.img(), text: '眾人領命。<b>' + r + '</b>', btns: (window.V7Dai && V7Dai.able(s) ? [['接著派差事給家臣', function () { V7Dai.open(); }]] : []).concat(window.V7Gun && V7Gun.can(s).ok ? [['領兵出陣', function () { close(); spend(1); R(); V7Gun.marshal(); }]] : []).concat([['散會', function () { close(); spend(1); R(); }]]) }); } }, s.gold < p[3]]; });
      stage({ ttl: ttl, img: V7Hero.img(), talk: props.map(function (p, i) { var c = best(p[0]); return { u: c.id ? img(c.id) : null, n: c.name, k: p[0] + ' ' + (c[p[0]] || 50), t: '請准許' + p[1] + '。<small>（費用 ' + p[3] + ' 貫' + (bt[i][2] ? '，金錢不足' : '，點這裡採納') + '）</small>', fn: bt[i][2] ? null : bt[i][1], off: bt[i][2] }; }), text: (t ? '<b>' + t + '</b><br>' : '') + '家臣各自獻策，這次還能採納 <b>' + n + '</b> 案。提案者能力 80 以上，成效加倍。', btns: [].concat(window.V7Dai && V7Dai.able(s) ? [['先聽家臣覆命，再派差事', function () { V7Dai.open(); }]] : []).concat([['到此為止', function () { close(); spend(1); R(); }]]) });
    }
    if (seat == null) return; show('');
  }
  function busy() { return ov || (window.V7Rissin && V7Rissin.busy) || (window.V7Jinya && V7Jinya.busy) || (window.V7Ensei && V7Ensei.busy) || (window.V7Yoi && V7Yoi.busy) || (window.V7Raku && V7Raku.busy) || (window.V7Tomo && V7Tomo.busy) || (window.V7Siege && V7Siege.busy) || (window.V7Campaign && V7Campaign.busy) || (window.V7Roads && V7Roads.open) || (window.V7Intel && V7Intel.busy) || (window.V7Hito && V7Hito.busy) || (window.V7Grid2 && V7Grid2.busy) || $('dlg-ov') || $('sc-ov'); }
  function dueNow(s) { return s && !s.ending && !s.pendingEventId && V7Hyojo.meetNow(s) && (day(s) <= 10 || s.flags.hyWait === absM(s)) && s.flags.hyM !== absM(s) && (car(s) || indep(s)) && home(s) != null; }
  function check() {
    var s = G.state; if (!s || !K() || busy() || !Object.keys(art).length) return; // 立繪對照還沒載完就開會，眾人會變成同一張臉
    if (rank(s) >= 1 && home(s) == null) { var ln = s.career.lordName; s.career = null; s.flags.meirei = null; s.flags.peers = null; log(s, '【主家滅亡】' + ln + '失去了所有領國。你又成了浪人。'); V7Hyojo.toast('主家滅亡，你成了浪人'); R(); return; }
    if (dueNow(s) && here(s) === home(s) && !(window.V7Land && V7Land.mach(s) != null)) { if (indep(s)) hostCouncil(); else council(); }
  }
  function miss(s) { // 上旬過了還沒出席
    if (s.flags.camp) return; // 出征在外不算缺席
    if (!V7Hyojo.meetNow(s) || day(s) <= 10 || s.flags.hyM === absM(s) || !car(s) || home(s) == null) return; if (here(s) === home(s) && !(window.V7Land && V7Land.mach(s) != null)) { s.flags.hyWait = absM(s); return; } // 人就在當地，不算缺席：等畫面空下來馬上開會
    s.flags.hyM = absM(s); V7Hyojo.nextCall(s);
    if (s.flags.joinM === absM(s) || (window.V7Dai && V7Dai.active(s) && !s.flags.meirei)) return; var m = s.flags.meirei; if (m && m.due > absM(s)) return; s.flags.meirei = null; V7Hyojo.addMerit(s, m ? -30 : -15, '缺席' + V7Hyojo.meetName(s) + (m ? '，主命作廢' : '')); if (rank(s) >= 1) s.affinity[s.career.lordId] = clamp((s.affinity[s.career.lordId] || 0) - 4, 0, 100); V7Hyojo.toast('錯過了' + V7Hyojo.meetName(s) + '（功勳下降）');
  }

  /* ================= 主命面板 ================= */
  function draw() {
    var box = $('hyojo-panel'); if (!box || !K()) return; var s = G.state, c = car(s), m = s.flags.meirei, h = '', k = here(s), hk = home(s), nm = V7Hyojo.meetName(s);
    if (indep(s)) { box.innerHTML = '<p>你是一方之主，領有 ' + conqs(s).length + ' 國。奇數月 1～5 日在<b>' + kn(hk) + '</b>時，由你主持評定。</p>' + gunBtn(s); gunOn(); return; }
    if (!c) { box.innerHTML = '<p>你還沒有身分。到各國的「城」拜謁當地家主求仕官，或到「酒場」加入商人、忍者、海賊。評定與寄合在奇數月 1～5 日，忍者與海賊由頭領不定期召集。</p>'; return; }
    h += '<p><b>' + esc(V7Hyojo.rankShow(s, c.rankName || '')) + '</b>　功勳 <b>' + (c.merit || 0) + '</b>　' + esc(c.lordName || '') + '　' + (hk == null ? '主家眼下沒有居城，' + nm + '暫停' : nm + '地點：<b>' + kn(hk) + '</b>（' + V7Hyojo.meetWhen(s) + '）') + (opens(s) ? '<br><small>' + opens(s) + '</small>' : '') + (hk != null && k !== hk ? '　<span style="color:#a33">你現在在' + kn(k) + '，記得趕回去</span>' : '') + '</p>';
    if (window.V7Dai && V7Dai.line(s)) h += '<p style="border:2px solid #a33;border-radius:8px;padding:7px 10px;background:#fff3e6"><b>' + esc(V7Dai.line(s)) + '</b></p>';
    if (m && m.k && make0(m)) {
      var left = (m.due - absM(s)) * 30 - day(s) + 10, p = prog(s, m), lock = s.pendingEventId || s.ending, r = p / m.goal;
      h += '<div style="border:2px solid #d9b45a;border-radius:10px;padding:10px;background:#fff8e6"><b style="font-size:17px">' + esc(kname(m.k)) + '</b>　功勳 ' + m.merit + '　<b>' + (V7Hyojo.irreg(s) && left <= 10 ? '隨時可能召集' : '剩 ' + Math.max(0, left) + ' 天') + '</b><br>' + esc(m.text) + '<div class="ax-pg"><i style="width:' + Math.min(100, r / 1.5 * 100) + '%"></i><u style="left:66.6%"></u></div>進度 <b>' + p + '／' + m.goal + '</b>' + (r >= 1.5 ? '　<b style="color:#0f7a5a">大功！</b>' : r >= 1 ? '　<b style="color:#0f7a5a">已達成</b>' + (/^(siege|envoy|sea|deal)$/.test(m.k) ? '' : '，做到 ' + Math.ceil(m.goal * 1.5) + ' 算大功') : '');
      if (m.fund != null) h += '　公款剩 ' + Math.round(m.fund) + ' 貫'; h += '<br>';
      h += '<p><button class="btn-primary" id="ax-task"' + (lock ? ' disabled' : '') + '>前往現場辦理</button>　<small>回到街上時，也可以點左上角的主命牌。</small></p>';
      h += (m.log || []).length ? '<div style="font-size:13px;color:#444;margin-top:4px">' + m.log.map(esc).join('<br>') + '</div>' : ''; h += '</div>';
    } else h += '<p>目前沒有主命，時間都是自己的：修行、結緣、經商，或四處走走。' + (V7Hyojo.irreg(s) ? nm + '：' + V7Hyojo.meetWhen(s) + '。' : '下次' + nm + '在 ' + (s.month % 2 === 1 ? (s.month + 1) % 12 + 1 : s.month % 12 + 1) + ' 月 1～5 日。') + '</p>';
    h += '<p style="color:#a33;min-height:1.2em">' + esc(wmsg) + '</p><details><summary>近期紀錄（完成 ' + (s.flags.meireiDone || 0) + ' 件）</summary><small>' + (s.flags.hyojoLog || []).map(esc).join('<br>') + '</small></details>'; box.innerHTML = h; css();
    box.insertAdjacentHTML('beforeend', gunBtn(s)); gunOn(); var g = $('ax-task'); if (g) g.onclick = V7Task.open;
  }
  function gunBtn(s) { // 平時也能到主城的評定間領兵，不必等評定日
    if (!window.V7Gun || rank(s) < 1 && !indep(s)) return ''; var c = V7Gun.can(s), L = V7Gun.lead(s);
    return '<p><button class="btn-primary" id="ax-gun"' + (c.ok ? '' : ' disabled') + '>評定領兵</button>　<small>' + (L ? '你正帶著 ' + L.men + ' 人。在大地圖點自己的軍團可下令。' : c.ok ? '帶一支軍團出陣，走到哪、打哪座城由你決定。' : esc(c.why) + '。') + '</small></p>';
  }
  function gunOn() { var g = $('ax-gun'); if (g) g.onclick = function () { V7Gun.marshal(); }; }
  function make0(m) { return V7Task.has(m.k) || /^(rice|gun|spy|envoy|siege|sea)$/.test(m.k); } // 舊版主命種類一律作廢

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
    if (indep(s)) { box.appendChild(row('<b>獨立大名</b>　領國 ' + conqs(s).length + '：' + conqs(s).map(function (i) { return kn(i); }).join('、') + '<br><span class="v7note">在大地圖點相鄰敵國即可出兵。內政、外交、家臣都在這座城裡處理。</span>', [])); if (window.V7Kuwa) V7Kuwa.career(box, row, btn); return feats(box, row, btn); }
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
    if (window.V7Ie) V7Ie.career(box, row, btn);
    feats(box, row, btn);
  }
  function plot(s) { // 同志：主家非本城的領國裡，守將與你好感 60 以上的城主
    var f = V7Kuni.myFac(s), cap = V7Kuni.capital(s, f), mine = conqs(s).map(Number), used = {}; return K().kuni.filter(function (q) { return V7Kuni.owner(s, q.i) === f && q.i !== cap && mine.indexOf(q.i) < 0; }).map(function (q) { var c = V7Kuni.garrison(s, q.i, 6, f).filter(function (c) { return !used[c.id] && c.id !== V7Kuni.lordOf(f) && (s.affinity[c.id] || 0) >= 60; })[0]; if (c) used[c.id] = 1; return c && [q.i, c]; }).filter(Boolean);
  }
  function feats(box, row, btn) { var L = G.state.flags.feats || []; box.appendChild(row('<b>已達成的功名</b>　' + (L.map(function (x) { return esc(x.name) + '（' + x.y + '年）'; }).join('、') || '還沒有') + '<br><span class="v7note">隨時可以功成身退，把家業傳給下一代。</span>', [btn('隱退', function () { retire(); })])); }
  function retire() { var h = window.V7Ie && V7Ie.heirs().length; if (confirm(h ? '就此隱退，由下一代繼承？這段人生會在這裡結束。' : '家中還沒有能接手的孩子（要滿 15 歲）。就此隱退，這段人生就此結束，之後要重新開始。仍要隱退嗎？')) V7End.retire(); }
  function age(s) { return ((s.hero && s.hero.age) || 20) + s.year - (s.flags.y0 || 1560); }
  function banner() {
    var p, s = G.state; if (s.ending || !s.flags.featNew) { if ($('ax-feat')) $('ax-feat').remove(); return; } var id = s.flags.featNew, f = id && (s.flags.feats || []).filter(function (x) { return x.id === id; })[0]; if (!f) return;
    p = $('ax-feat'); if (!p) { p = document.createElement('div'); p.id = 'ax-feat'; p.style.cssText = 'position:fixed;inset:0;z-index:9350;background:rgba(16,10,4,.78);display:flex;align-items:center;justify-content:center;padding:18px'; document.body.appendChild(p); }
    p.innerHTML = '<div style="max-width:520px;width:100%;background:#fff8e6;color:#3a2412;border-radius:12px;padding:18px 20px;line-height:1.7"><h2 style="margin:0 0 8px">★ 功成名就：' + esc(f.name) + '</h2><p>' + esc(f.summary) + '</p><button class="btn-primary" id="ax-ct" style="display:block;width:100%;margin:8px 0;padding:12px">志在四方，繼續遊歷</button><button id="ax-rt" style="display:block;width:100%;padding:12px">就此隱退，傳給下一代</button></div>'; $('ax-ct').onclick = function () { delete s.flags.featNew; p.remove(); R(); }; $('ax-rt').onclick = function () { p.remove(); retire(); };
  }

  /* ================= 選主角 ================= */
  var JOBS = { samurai: ['武士', { 統御: 8, 武力: 12 }, { 武藝: 15, 兵法: 10 }], merchant: ['商人', { 智力: 10, 外交: 8 }, { 算術: 18, 交涉: 12 }], ninja: ['忍者', { 武力: 8, 智力: 10 }, { 忍術: 16, 武藝: 6 }], pirate: ['海賊', { 武力: 10, 統御: 8 }, { 砲術: 14, 武藝: 8 }], exorcist: ['退魔師', { 智力: 10, 武力: 6 }, { 禮法: 16, 武藝: 6 }], doctor: ['醫者', { 智力: 12, 魅力: 6 }, { 醫術: 20 }], smith: ['鍛冶師', { 武力: 8, 政治: 6 }, { 鍛冶: 20 }], tea: ['茶人', { 魅力: 12, 外交: 6 }, { 茶道: 20, 禮法: 8 }], ken: ['劍豪', { 武力: 14, 魅力: 4 }, { 武藝: 24 }] };
  function jart(j) { return j === 'ken' ? 'samurai' : j; } // 劍豪暫借武士立繪
  var CRAFT = { sg_144: ['tea', '茶人'], sg_140: ['ken', '劍豪'] }; // 求道的史實人物：以本行開局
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
  function sv(c, f) { if (CRAFT[c.id] && (N.serve == null || N.serve === 3)) return 3; if (N.serve === 3) return 0; return N.serve == null ? (WAY[c.id] && (f == null || WAY[c.id][2] >= 4) ? 2 : f != null ? 1 : 0) : N.serve === 2 && !WAY[c.id] || N.serve === 1 && f == null ? 0 : N.serve; }
  function enter(s, w) { // 直接入行：階級、功勳、手下與本錢照身分給
    var P = V7Hyojo.PATHS[w[0]], lv = w[2]; s.flags.path = { id: w[0], lv: lv, merit: P.ladder[lv - 1][1], home: w[1] }; s.flags.kuni = w[1];
    s.gold = Math.max(s.gold, w[0] === 'merchant' ? [300, 600, 1200, 2400, 4000][lv - 1] : [300, 400, 500, 700, 1000][lv - 1]); s.stats.名望 = Math.max(s.stats.名望, [10, 15, 25, 38, 50][lv - 1]); if (w[0] === 'merchant') s.stats.商才 = Math.max(s.stats.商才, 20 + lv * 6); else { s.stats.武藝 = Math.max(s.stats.武藝, 20 + lv * 5); V7Guild._dbg.gd(s).men = [0, 0, 80, 250, 500][lv - 1]; atHide(s); }
  }
  function atHide(s) { var w = s.flags.path; if (w && /ninja|pirate/.test(w.id)) V7Land.goHide(s, w.id === 'ninja' ? 'n' : 'p', w.home); } // 忍者、海賊從自家的里、砦開局
  var lordFac = V7Kuni.lordFac, facOf = V7Kuni.affil;
  function eras() { // 開局年代：八個史實年，加上全員同世的夢幻與降鬼
    var D = V7Era.D.eras, L = Object.keys(D).map(function (y) { return ['y' + y, y + ' 年', D[y].t, D[y].d]; }).concat([['sengoku', '夢幻', '群雄同世', '不分年代，所有名將同時在世。人物不改名，歷史大事仍會發生。'], ['oni', '異聞', '降鬼七家', '妖幕府作亂，七個家族各守一方。']]), d = L.filter(function (x) { return x[0] === N.scen; })[0];
    return '<div class="ax-era">' + L.map(function (x) { var ok = V7Fuda.sc(x[0]); return '<button data-sc="' + x[0] + '" class="' + (x[0] === N.scen ? 'on' : '') + '"' + (ok ? '' : ' disabled style="opacity:.45"') + '><small>' + x[1] + '</small><b>' + (ok ? x[2] : '札 ' + V7Fuda.need(x[0]) + ' 張') + '</b></button>'; }).join('') + '</div><p class="ax-ed">' + esc(d[3]) + (/^y/.test(N.scen) ? '　<b>' + '@N@</b> 位戰國人物在世' : '') + '</p>';
  }
  function page() {
    if (!V7Fuda.sc(N.scen)) N.scen = 'y1560'; if (N.tab !== 'me' && !V7Fuda.hero(N.cid)) N.cid = N.tab === 'cn' ? 'sk_001' : 'sg_019';
    var Y0 = +N.scen.slice(1) || 1560, st = { year: Y0, month: 1, flags: { scen: N.scen, y0: Y0 } }, c = N.tab === 'me' ? null : chr(N.cid), h = '<div class="ax-ng"><h2>選擇主角</h2><div style="margin-bottom:6px">' + [['jp', '戰國人物'], ['cn', '三國人物'], ['me', '自創主角']].map(function (t) { return '<button class="ax-tab' + (N.tab === t[0] ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '' + (N.tab !== 'me' ? '　<input id="ax-q" placeholder="找人" value="' + esc(N.q) + '" style="width:90px;padding:5px">' : '') + '　<button id="ax-fd" class="ax-tab">札帳 ' + V7Fuda.n() + ' 張</button><button id="ax-ed" class="ax-tab">編輯武將</button></div>' + eras();
    var old = G.state; G.state = st; V7Kuni.apply(); if (N.tab === 'jp' && c && !G.data.characters.some(function (x) { return x.id === c.id; })) { N.cid = 'sg_001'; if (!G.data.characters.some(function (x) { return x.id === 'sg_001'; })) N.cid = 'sg_019'; c = chr(N.cid); }
    h = h.replace('@N@', G.data.characters.filter(function (x) { return x.world !== '三國'; }).length) + '<div class="bd">';
    if (N.tab === 'me') {
      h += '<p>姓名 <input id="ax-nm" value="' + esc(N.name) + '" placeholder="無名" maxlength="8" style="padding:6px;font-size:16px">　<label><input type="radio" name="sx" value="m"' + (N.sex === 'm' ? ' checked' : '') + '>男</label> <label><input type="radio" name="sx" value="f"' + (N.sex === 'f' ? ' checked' : '') + '>女</label>　起點 <select id="ax-k">' + K().kuni.filter(function (q) { return (q.land === 'cn') === (N.w === 'sanguo'); }).map(function (q) { return '<option value="' + q.i + '"' + (q.i === N.k ? ' selected' : '') + '>' + q.n + '（' + esc(K().fac[q.f].n) + '）</option>'; }).join('') + '</select>　<label><input type="radio" name="wd" value="sengoku"' + (N.w !== 'sanguo' ? ' checked' : '') + '>日本</label> <label><input type="radio" name="wd" value="sanguo"' + (N.w === 'sanguo' ? ' checked' : '') + '>中原</label></p><div class="ax-grid">' +
        Object.keys(JOBS).map(function (j) { return '<div class="ax-c' + (N.job === j ? ' on' : '') + '" data-j="' + j + '"><img src="../assets/art2/hero/' + N.sex + '_' + jart(j) + '_' + N.w + '.webp" alt=""><b>' + JOBS[j][0] + '</b><br><small>' + Object.keys(JOBS[j][1]).join('・') + '</small></div>'; }).join('') + '</div>' + meStart();
    } else h += '<div class="ax-grid">' + G.data.characters.filter(function (x) { return (x.world === '三國') === (N.tab === 'cn'); }).map(function (x) { if (!V7Fuda.hero(x.id)) return '<div class="ax-c" data-s="' + esc(x.name + (x.tag || '') + (V7Era.orig(x.id, '') || '')) + '" style="opacity:.4;cursor:default"><i>札</i><b>' + esc(x.name) + '</b></div>'; return '<div class="ax-c' + (N.cid === x.id ? ' on' : '') + '" data-s="' + esc(x.name + (x.tag || '') + (V7Era.orig(x.id, '') || '')) + '" data-c="' + x.id + '">' + V7Pic.face(img(x.id), 88, 92, { ch: esc(x.name[0]) }) + '<b>' + esc(x.name) + '</b></div>'; }).join('') + '</div>';
    h += '</div><div style="border-top:2px solid #b8a273;padding-top:8px;margin-top:6px">';
    if (c) { var f = facOf(c), lord = lordFac(c.id) != null; h += '<b style="font-size:18px">' + esc(c.name) + '</b>　' + (V7Era.on(st) && c.world !== '三國' ? (V7Era.about(c.id) ? '約 ' : '') + V7Era.age(st, c.id) + ' 歲　' : '') + esc(c.tag) + '<div class="ax-hero"><img class="' + V7Pic.cls(img(c.id)) + '" src="' + esc(V7Pic.cut(img(c.id) || '')) + '" alt="' + esc(c.name) + '"><div>' + ['統御', '武力', '智力', '政治', '外交', '魅力'].map(function (k) { return '<p><span>' + k + '</span><i><b style="width:' + Math.min(100, c[k]) + '%"></b></i><em>' + c[k] + '</em></p>'; }).join('') + '</div></div>' + (lord ? '<b>以大名身分開局</b>，統領' + esc(K().fac[f].n) + '：' + K().kuni.filter(function (q) { return q.f === f; }).map(function (q) { return q.n; }).join('、') : (CRAFT[c.id] ? '<label><input type="radio" name="sv" value="3"' + (sv(c, f) === 3 ? ' checked' : '') + '>以' + CRAFT[c.id][1] + '之身起步</label>　' : '') + (WAY[c.id] ? '<label><input type="radio" name="sv" value="2"' + (sv(c, f) === 2 ? ' checked' : '') + '>以' + esc(wayT(WAY[c.id])) + '起步</label>　' : '') + (f != null ? '<label><input type="radio" name="sv" value="1"' + (sv(c, f) === 1 ? ' checked' : '') + '>在' + esc(K().fac[f].n) + '仕官</label>　' : '') + '<label><input type="radio" name="sv" value="0"' + (sv(c, f) === 0 ? ' checked' : '') + '>以浪人之身起步</label>'); if (c.world !== '三國') { var bo = V7Era.bio(c.id, Y0); if (bo) h += '<details class="ax-bio"><summary>' + esc(bo.s) + '</summary>' + (bo.f ? '父 ' + esc(bo.f) + '<br>' : '') + (V7Era.on(st) ? bo.L.map(esc).join('<br>') || (WAY[c.id] ? '這一年是' + esc(wayT(WAY[c.id])) + '。' : '這一年還沒有出仕的紀錄。') : '') + '</details>'; } }
    G.state = old;
    h += '<div style="margin-top:8px"><button class="btn-primary" id="ax-ok" style="font-size:17px">開始這段人生</button> ' + (!N.first ? '<button id="ax-no" class="ax-tab">取消</button>' : '') + '</div></div></div>'; var sc = ov.querySelector('.bd'), y = sc ? sc.scrollTop : 0; ov.innerHTML = h; ov.querySelector('.bd').scrollTop = N.keep ? y : 0; N.keep = 1;
    ov.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { N.tab = b.dataset.t; N.keep = 0; N.q = ''; if (N.tab === 'cn') N.cid = 'sk_001'; if (N.tab === 'jp') N.cid = 'sg_019'; page(); }; }); ov.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { N.cid = b.dataset.c; N.serve = null; page(); }; }); ov.querySelectorAll('[data-j]').forEach(function (b) { b.onclick = function () { keepName(); N.job = b.dataset.j; if (WK.sengoku[N.job]) N.k = WK[N.w === 'sanguo' ? 'sanguo' : 'sengoku'][N.job]; page(); }; });
    ov.querySelectorAll('[data-sc]').forEach(function (b) { b.onclick = function () { keepName(); N.scen = b.dataset.sc; page(); }; }); var on = ov.querySelector('.ax-era .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 60; var q = $('ax-q'); if (q) { var flt = function () { N.q = q.value.trim(); var n = 0; ov.querySelectorAll('.ax-c[data-s]').forEach(function (c) { var ok = !N.q || c.dataset.s.indexOf(N.q) >= 0; c.style.display = ok ? '' : 'none'; if (ok) n++; }); var z = $('ax-q0'); if (!z) { z = document.createElement('p'); z.id = 'ax-q0'; z.textContent = '這個年代找不到這個人，可以換字或換上面的年代試試。'; ov.querySelector('.ax-grid').before(z); } z.hidden = n > 0; }; q.oninput = flt; flt(); } ov.querySelectorAll('[name=sx]').forEach(function (b) { b.onchange = function () { keepName(); N.sex = b.value; page(); }; }); ov.querySelectorAll('[name=wd]').forEach(function (b) { b.onchange = function () { keepName(); N.w = b.value; N.k = N.w === 'sanguo' ? 52 : 0; page(); }; }); ov.querySelectorAll('[name=sv]').forEach(function (b) { b.onchange = function () { N.serve = +b.value; }; });
    if ($('ax-k')) $('ax-k').onchange = function () { keepName(); page(); };
    $('ax-fd').onclick = function () { keepName(); V7Fuda.open(); }; $('ax-ed').onclick = function () { keepName(); V7Edit.open(); }; $('ax-ok').onclick = begin; if ($('ax-no')) $('ax-no').onclick = function () { close(); V7Kuni.apply(); R(); };
  }
  function meStart() { // 自創主角：武士可直接仕官，商人、忍者、海賊直接入行
    var w = WORG[N.job], on = N.serve !== 0, f = K().by[N.k] && K().by[N.k].f, t = w ? '入行，從' + (N.job === 'merchant' ? V7Guild.mart(N.k) + WORG.merchant : V7Guild.crew(N.job, N.k)) + '【' + V7Hyojo.PATHS[N.job].ladder[0][0] + '】做起' : N.job === 'samurai' && f != null ? '在' + esc(K().fac[f].n) + '仕官，從【足輕組頭】做起' : ''; if (!t) return '';
    return '<p><label><input type="radio" name="sv" value="1"' + (on ? ' checked' : '') + '>' + t + '</label>　<label><input type="radio" name="sv" value="0"' + (on ? '' : ' checked') + '>以浪人之身起步</label></p>';
  }
  function keepName() { var e = $('ax-nm'); if (e) N.name = e.value.trim(); var k = $('ax-k'); if (k) N.k = +k.value; }
  function begin() {
    keepName(); var c = N.tab === 'me' ? null : chr(N.cid), nm = c ? c.name : N.name || '無名', s, k, f, way = null, pick, craft = null;
    G.newGame({ playerName: nm }); s = G.state; s.flags.scen = N.scen; s.year = +N.scen.slice(1) || 1560; s.flags.y0 = s.year; if (c) s.hero = { cid: c.id, name: nm }; V7Kuni.apply(); var era = V7Era.on(s) && c && c.world !== '三國'; var ST = ['統御', '武力', '智力', '政治', '外交', '魅力'];
    if (c) { s.hero = { cid: c.id, name: nm, img: img(c.id), age: era ? V7Era.age(s, c.id) : 20 + hash(c.id) % 9 }; ST.forEach(function (x) { s.born[x] = c[x]; s.abil[x] = Math.round(c[x] * 0.72); }); Object.keys(c.技藝熟練 || {}).forEach(function (x) { s.skills[x] = Math.round(c.技藝熟練[x] * 0.55); }); k = V7Kuni.kuniOf(c); f = facOf(c); pick = sv(c, f); if (pick === 2) way = WAY[c.id]; if (pick === 3) craft = CRAFT[c.id][0]; }
    else { var J = JOBS[N.job]; s.hero = { cid: null, name: nm, img: '../assets/art2/hero/' + N.sex + '_' + jart(N.job) + '_' + N.w + '.webp', age: 18 }; s.gender = N.sex; Object.keys(J[1]).forEach(function (x) { s.born[x] += J[1][x]; s.abil[x] += J[1][x]; }); Object.keys(J[2]).forEach(function (x) { s.skills[x] = (s.skills[x] || 0) + J[2][x]; }); k = N.k; f = N.job === 'samurai' && N.serve !== 0 ? K().by[k].f : null; if (WORG[N.job] && N.serve !== 0) way = [N.job, k, 1]; if (N.job === 'ken') craft = 'ken'; }
    s.stats.武藝 = Math.round(10 + s.abil.武力 * 0.25); s.stats.商才 = Math.round(8 + s.abil.智力 * 0.2); s.stats.名望 = c ? 15 : 10; s.flags.kuni = k; s.affinity = {}; V7Kuni.garrison(s, k, 4).forEach(function (x) { s.affinity[x.id] = 12; });
    var avg = ST.reduce(function (a, x) { return a + s.born[x]; }, 0) / 6;
    if (c && lordFac(c.id) != null) {
      var own = K().kuni.filter(function (q) { return q.f === f; }).map(function (q) { return q.i; }); s.flags.conq = {}; own.forEach(function (i) { s.flags.conq[i] = 1; }); if (own.indexOf(k) < 0) k = own[0]; s.flags.kuni = s.flags.seat = k; s.gold = 1500; s.stats.名望 = 45; s.flags.food = 400;
      s.flags.ret = { list: G.data.characters.filter(function (x) { return x.id !== c.id && facOf(x) === f && (x.world === '三國') === (c.world === '三國'); }).sort(function (a, b) { return b.統御 + b.武力 - a.統御 - a.武力; }).slice(0, era ? clamp(own.length * 2 + 2, 4, 10) : 4).map(function (x, i) { return { id: x.id, loy: 80, kuni: null, mer: [950, 750, 380, 320][i] || 200, m0: [950, 750, 380, 320][i] || 200, rk: i < 2 ? 3 : 2 }; }), pool: [], poolM: '' };
      own.forEach(function (i) { V7Naisei._dbg.dom(i).t = 700; });
    } else if (way) { enter(s, way); k = way[1]; } else if (f != null && (!c || pick === 1)) {
      var h = V7Kuni.capital(s, f), E = era ? V7Era.rankAt(s, c, f) : null, lv = c && avg >= 80 ? 3 : 2, l = V7Kuni.lordOf(f); if (!c) h = k; if (E) lv = E.lv; s.affinity[l] = 40; s.stats.名望 = [15, 20, 25, 38, 48, 58, 68][lv]; s.career = { lordId: l, lordName: chr(l).name, fac: f, rankLevel: lv, rankId: rp.getRankInfo(lv).id, rankName: rp.getRankInfo(lv).name, merit: rp.getRankInfo(lv).minMerit, castleName: null }; s.flags.kuni = h; k = h; if (E && E.k != null) { s.flags.conq = {}; s.flags.conq[E.k] = 1; s.flags.seat = s.flags.kuni = k = E.k; s.gold = 900; V7Naisei._dbg.dom(k).t = 500; }
    }
    if (craft) michi(s, craft, k, c);
    s.logs = [s.year + '年1月：' + nm + '（' + age(s) + ' 歲）在' + kn(k) + (way ? '，以' + wayT(way) + '的身分' : craft ? '，以' + (craft === 'tea' ? '茶人' : '劍豪') + '的身分' : '') + '展開了新的人生。']; if (N.tab === 'me') s.flags.joinM = 0; V7Kit.start(s, c); V7Fuda.start(s); N = null; close(); if (window.V7Map && V7Map.hide) V7Map.hide(); R(); V7Town.show(); check();
  }

  function michi(s, m, k, c) { // 求道開局：不進評定，給本行的家當與委託
    s.flags.michi = m; var H = s.flags.house = { k: k, bank: 0, rep: 0 };
    if (m === 'tea') { H.w = 'tea'; s.gold = Math.max(s.gold, 600); s.stats.名望 = Math.max(s.stats.名望, 25); }
    else if (c) { H.w = 'dojo'; s.flags.fol = 300; s.stats.名望 = Math.max(s.stats.名望, 35); s.stats.武藝 = Math.max(s.stats.武藝, 60); }
  }

  /* ================= 掛接 ================= */
  function month(s) {
    if (rank(s) >= 1) rp.collectStipend(s); unify(s);
    var a = age(s); if (s.month === 1) { s.flags.ageMsg = a; var L = V7Era.span(s); if (L != null ? s.year >= L - 1 : a >= 50 && Math.random() < (a - 48) * 0.03) { if (s.flags.ill) { s.ending = { id: 'end_life', name: '壽終正寢', path: '一生', summary: V7Hero.name() + '在 ' + a + ' 歲這年安然闔眼。' + ((s.flags.feats || []).length ? '世人記得的是「' + s.flags.feats[s.flags.feats.length - 1].name + '」這個名號。' : '未竟的志向，就託付給下一代。') }; } else { s.flags.ill = 1; up(s, '武力', -5); G._pushLog('【年歲】' + a + ' 歲的冬天大病一場，武力 −5。該想想身後事了。'); } } }
  }
  function init(game, render, first) {
    G = game; R = render; rp = new window.V7RankPromotion(); css();
    var P = Object.getPrototypeOf(game), adv = P.advanceDays, am = P._advanceMonth;
    setInterval(function () { var s = G.state; if (s && s.flags && dueNow(s) && !busy() && !(window.V7Map && V7Map.busy) && !(window.V7Task && V7Task.on)) check(); }, 900); // 事件視窗關掉後補開會議
    P.advanceDays = function (n) { n = Math.round(n || 0); while (n > 0 && !this.state.ending) { var d = Math.min(5, n); adv.call(this, d); n -= d; miss(this.state); } };
    P._advanceMonth = function () { var r = am.apply(this, arguments); try { month(this.state); } catch (e) { console.error('v7 axis', e); } return r; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    if (game.state && game.state.ending && game.state.ending.id === 'end_wanderer') game.state.ending = null; // 舊版三年到期的存檔可以接著玩
    if (game.state && game.state.flags.meirei && !make0(game.state.flags.meirei)) game.state.flags.meirei = null;
    var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { draw(); banner(); setTimeout(check, 30); } catch (e) { console.error(e); } };
    Promise.all(['art_map', 'temp_art'].map(function (f) { return fetch('./data/' + f + '.json').then(function (r) { return r.json(); }).catch(function () { return {}; }); })).then(function (a) { art = Object.assign({}, a[1].map || {}, a[0].map || a[0].characters || a[0]); if (first) newGame(true); else R(); });
  }
  window.V7Axis = { repage: function () { if (N) page(); }, T: { K: K, kn: kn, here: here, day: day, absM: absM, ab: ab, sk: sk, spend: spend, prog: prog, kname: kname, buy: buy, haggle: haggle, persuade: persuade, wayP: wayP, stock: stock, ricePrice: ricePrice, gunPrice: gunPrice, GUNS: GUNS, stage: stage, shut: close, up: function (s, k) { s.skills[k] = clamp((s.skills[k] || 0) + 1, 0, 100); }, log: function (m, t) { m.log.unshift(t); if (m.log.length > 6) m.log.length = 6; } }, init: init, face: function (id) { return img(id); }, newGame: newGame, redraw: function () { if (N && $('ax-ok')) page(); }, spoils: spoils, sortie: sortie, sortieInfo: sortieInfo, cmdRank: cmdRank, careerView: careerView, foes: foes, others: others, home: home, age: age, get open() { return !!ov; }, _dbg: { get G() { return G; }, council: council, host: hostCouncil, make: make, begin: begin, get N() { return N; }, check: check, facOf: facOf, siegeMap: siegeMap } };
})();
