/* v7.42 合戰引擎：野戰與攻城戰。規則依公開的官方說明書與攻略對照重做（清單見 docs/taiko5_check.md），程式、文字、數值公式自寫。
 * 野戰：各備隊依序行動；先移動（地形耗移動力、進入敵軍旁邊就得停）再下命令；兵數歸零潰散、士氣歸零敗走，軍團長倒下該軍即敗。
 *   地形同時影響攻與防；直接攻擊會被反擊；旁邊的友軍可能援護；不動待命可累積移動力；特技卡用特技點，每次行動完回 1 點。
 * 攻城：一回合一日，沿城門一道一道打；攻方強襲／射擊／砲擊，守方死守／射擊；隨時可開軍議交涉、請援、撤退；本丸城門破即落城，糧盡士氣崩。 */
(function () {
  'use strict';
  var G = null, B = null, box = null, W = 14, H = 9, CS = 50;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function rf(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  // 電腦指揮的部隊（敵軍、委任）行動時，上方寫出誰、做什麼、結果
  async function say(t, ms) { if (!B || B.fast || B.o.auto) return; B.say = t; draw(); await wait(ms); }
  function tagOf(u) { return (u.team === 'p' ? '我軍 ' : '敵軍 ') + u.n + '隊'; }
  function news(n0) { var n = Math.min((B.ln || 0) - n0, 3); return n > 0 ? B.log.slice(-n).join('　') : ''; }
  function wait(ms) { return B && B.fast ? Promise.resolve() : new Promise(function (r) { setTimeout(r, ms); }); }
  function pick(L) { return L[rnd(L.length)]; }
  /* ---------- 兵種（移動、射程、直接攻擊、射擊、防禦、每人裝備費） ---------- */
  var T = {
    足輕: { mov: 4, rng: 2, a: 1, s: 0.55, d: 1, c: 0, k: '兵法', img: 'troop_spear', n: '不需物資，也能放箭' },
    騎馬: { mov: 6, rng: 0, a: 1.35, s: 0, d: 1.15, c: 0.4, k: '馬術', img: 'troop_horse', n: '攻防都高，但不能射擊' },
    鐵砲: { mov: 3, rng: 3, a: 0.75, s: 1.25, d: 0.8, c: 0.6, k: '砲術', gun: 1, img: 'troop_gun', n: '射擊越近越痛，雨雪不能用' },
    大筒: { mov: 3, rng: 4, a: 0.5, s: 1.6, d: 0.6, c: 1.2, k: '砲術', gun: 1, big: 1, img: 'troop_cannon', n: '威力最大、最脆弱，能轟城門' },
    騎馬鐵砲: { mov: 6, rng: 2, a: 1.2, s: 1.05, d: 1.05, c: 1.1, k: '馬術', gun: 1, img: 'troop_horse', n: '馬術、砲術都要 Lv3 才能編成' },
    忍者: { mov: 5, rng: 2, a: 1.2, s: 0.65, d: 0.95, c: 0.3, k: '忍術', img: 'troop_ninja', n: '山林強，能配置在搦手門' }
  };
  T.關船 = { mov: 5, rng: 2, a: 1.1, s: 0.75, d: 1, c: 0, k: '水軍', ship: 1, img: 'troop_ship1', n: '快，擅長接舷戰' };
  T.安宅船 = { mov: 4, rng: 3, a: 1, s: 1.15, d: 1.25, c: 0, k: '水軍', gun: 1, ship: 1, img: 'troop_ship2', n: '高大堅固，能裝鐵砲' };
  T.鐵甲船 = { mov: 3, rng: 4, a: 0.8, s: 1.5, d: 1.5, c: 0, k: '水軍', gun: 1, big: 1, ship: 1, img: 'troop_ship3', n: '包著鐵板，大筒齊發' };
  var TR = { r: ['道', 1, 0.7, '#d8c79a'], p: ['平地', 1, 1, '#a9c47c'], f: ['森林', 2, 1.25, '#5f8f4a'], m: ['山', 3, 1.4, '#a08a63'], w: ['河', 3, 0.7, '#6fa3cf'], b: ['橋', 1, 0.7, '#b98f5a'], c: ['城', 1, 1.2, '#cfc6b4'], h: ['民家', 3, 1.25, '#b9a27a'] };
  var NIN = { p: 0.9, f: 1.4, m: 1.6, r: 0.6, w: 0.6 };
  var STY = { 晴: '☀', 陰: '☁', 雨: '🌧', 雪: '❄' };
  function rngOf(u) { return T[u.type].rng + (u.st.rng ? 1 : 0); }
  function movOf(u) { return T[u.type].mov + u.bonus + (B.kind === 'field' && B.round <= 3 && V7Jin.spd(u.team) >= 1.15 ? 1 : 0) - (B.kind === 'field' && V7Jin.spd(u.team) < 0.85 && T[u.type].mov > 3 ? 1 : 0) + (u.st.mv ? 1 : 0) + (u.st.mv2 ? 2 : 0) + (u.st.mv3 ? 3 : 0); }
  function gwet(u) { return T[u.type].gun && wet() && !u.st.rain; }
  function free(u, x, y) { return x >= 0 && y >= 0 && x < W && y < H && !at(x, y) && !fence(x, y) && costAt(u, x, y) < 90; }
  var WD = [[1, 0, '→'], [0, 1, '↓'], [-1, 0, '←'], [0, -1, '↑']];
  function windF(a, d, fire) { if (B.kind !== 'field') return 1; var w = WD[B.wind], dx = d.x - a.x, dy = d.y - a.y, p = dx * w[0] + dy * w[1], n = Math.abs(dx) + Math.abs(dy) || 1; return 1 + p / n * (fire ? 0.35 : 0.12); } // 順風遠射與火攻更強，逆風更弱
  function wet() { return B.wx === '雨' || B.wx === '雪'; }

  /* ---------- 部隊 ---------- */
  function who(id) { var s = G.state; if (id === 'player') { var ab = s.abil || {}, sk = s.skills || {}; var q = window.V7Life ? V7Life.sickF(s) * (V7Life.vit(s) < 30 ? 0.8 : 1) : 1; return { name: V7Hero.name(), img: V7Hero.img(), 統: Math.round((ab.統御 || 40) * q), 武: Math.round((ab.武力 || 40) * q), 智: Math.round((ab.智力 || 40) * q), 魅: ab.魅力 || 40, 政: ab.政治 || 40, sk: sk }; } var c = G.getCharacterById(id) || {}; return { name: c.name, img: V7Axis.face(id), 統: c.統御 || 50, 武: (c.武力 || 50) + V7Hako.bu(id), 智: c.智力 || 50, 魅: c.魅力 || 50, sk: c.技藝熟練 || {} }; }
  function lvOf(w, k) { return Math.floor(((w.sk || {})[k] || 0) / 20); }
  function mk(o, team, i) {
    var w = Object.assign(who(o.cid), o.ab || {}), t = T[o.type] ? o.type : '足輕', u = { id: team + i, cid: o.cid, n: o.n || w.name, img: o.img || w.img, team: team, type: t, sol: o.sol, max: Math.max(o.max || 0, o.sol, 1), mor: clamp(o.mor, 1, 120), 統: w.統, 武: w.武, 智: w.智, 魅: w.魅, 政: w.政 || 50, lead: i === 0, st: {}, bonus: 0, x: 0, y: 0 };
    u.lv = lvOf(w, T[t].k); u.tac = lvOf(w, '兵法'); u.nin = lvOf(w, '忍術'); u.gun = lvOf(w, '砲術'); u.bow = lvOf(w, '弓術'); u.gmax = 4 + Math.min(5, u.tac) + (u.智 >= 80 ? 1 : 0); u.g = Math.ceil(u.gmax / 2); u.cards = cardsOf(u); u.turn = o.cid === B.traitor; if (o.cart) { u.cart = 1; u.cards = []; u.img = '../assets/art2/town/folk/farmer_m_young.webp'; } return u;
  }
  function live(u) { return u.sol > 0 && u.mor > 0 && !u.gone; }
  function units(team) { return B.u.filter(function (u) { return live(u) && (!team || u.team === team); }); }
  function foesOf(u) { return B.u.filter(function (v) { return live(v) && v.team !== u.team; }); }
  function pals(u) { return B.u.filter(function (v) { return live(v) && v.team === u.team && v !== u; }); }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function at(x, y) { return B.u.filter(function (u) { return live(u) && u.x === x && u.y === y; })[0]; }
  function log(t) { B.ln = (B.ln || 0) + 1; B.log.push(t); if (B.log.length > 80) B.log.shift(); }
  function sum(team) { return units(team).reduce(function (t, u) { return t + u.sol; }, 0); }

  /* ---------- 傷害 ---------- */
  function terr(u) { if (B.kind !== 'field') return 1; var c = B.map[u.y][u.x]; if (T[u.type].ship) return 1; return u.type === '忍者' && NIN[c] ? NIN[c] : TR[c][2]; }
  function dmg(a, d, how, mult) { // how：hit 直接、shot 射擊
    var Ta = T[a.type], Td = T[d.type], A = (0.5 + (a.統 + a.武) / 200) * (0.85 + a.lv * 0.06) * (how === 'shot' ? Ta.s : Ta.a) * terr(a) * (a.st.atk ? 1.25 : 1) * (1 + keyN(a.team) * 0.05) * V7Ken.mul(a.team, a.type, how === 'shot' ? 's' : 'a') * V7Jin.mul(a.team, a.type, how === 'shot' ? 's' : 'a'), D = (0.5 + d.統 / 100) * Td.d * terr(d) * (d.st.def ? 1.35 : 1) * (d.st.fort ? 1.6 : 1) * V7Ken.mul(d.team, d.type, 'd') * V7Jin.mul(d.team, d.type, 'd');
    if (B.cm > 1 && a.team === B.cmT) A *= B.cm; if (how === 'shot') A *= windF(a, d); if (B.o.pow && Ta.gun && a.team === 'p') A *= 1.15; if (how === 'shot' && Ta.gun && B.kind === 'field') A *= [1.5, 1.5, 1.2, 1, 0.85][dist(a, d)] || 0.8; if (d.st.confuse || d.st.craze) D *= 0.75;
    return Math.max(1, Math.round(a.sol * 0.15 * (0.5 + a.mor / 200) * A / D * rf(0.9, 1.1) * (mult || 1)));
  }
  function hurt(d, n, a, mor) {
    if (B.o.mist && d.team === 'p' && B.round <= 2 && a) n = Math.round(n * (1 - B.o.mist)); n = Math.min(d.sol, n); var r = d.sol / d.max; d.sol -= n; d.mor -= Math.round(n / d.max * 75 * (1.35 - r * 0.35) * (cutOff(d.team) ? 1.25 : 1)) + (mor || 0); d.fx = '−' + n; d.pop = { n: n, t: now() }; if (d.st.hide) delete d.st.hide;
    if (a) a.kill = (a.kill || 0) + n; if (live(d)) return n; if (d.dead) return n; d.dead = 1; d.mor = Math.max(0, d.mor); log((d.sol <= 0 ? '★ ' + d.n + '隊潰滅！' : '★ ' + d.n + '隊士氣崩潰，敗走！')); pals(d).forEach(function (u) { u.mor -= d.lead ? 40 : 10; }); if (a) units(a.team).forEach(function (u) { u.mor = Math.min(120, u.mor + 6); }); if (d.lead) B.leadOut = d.team; return n;
  }
  function now() { return performance.now() / 1000; }
  function strike(a, d, how, mult, o) { // 一次攻擊：反擊與援護
    o = o || {}; a.act = { t: now(), how: how, d: d }; if (how === 'hit') d.act = { t: now(), how: 'hit', d: a }; var n = hurt(d, dmg(a, d, how, (mult || 1) * (o.fire ? windF(a, d, 1) : 1)), a, o.mor); log(a.n + '隊' + (o.n ? '「' + o.n + '」' : how === 'shot' ? (T[a.type].gun ? '開火' : '放箭') : '突擊') + '，' + d.n + '隊折損 ' + n + '。');
    if (live(d) && !o.noback && !d.st.confuse && (how === 'hit' ? true : T[d.type].s && dist(a, d) <= rngOf(d) && !(gwet(d)))) { var b = hurt(a, dmg(d, a, how === 'hit' ? 'hit' : 'shot', 0.5), d); log('　' + d.n + '隊反擊，' + a.n + '隊折損 ' + b + '。'); }
    if (o.nohelp || B.kind !== 'field') return; pals(a).forEach(function (p) { if (!live(d) || p.st.confuse || p.st.hide || Math.random() > 0.25 + p.tac * 0.05) return; var near = dist(p, d) === 1; if (near) { var q = hurt(d, dmg(p, d, 'hit', 0.45), p); log('　' + p.n + '隊援護，再折損 ' + q + '。'); } else if (dist(p, a) === 1 && T[p.type].s && dist(p, d) <= rngOf(p) && !(gwet(p))) { var q2 = hurt(d, dmg(p, d, 'shot', 0.45), p); log('　' + p.n + '隊援護射擊，再折損 ' + q2 + '。'); } });
  }

  /* ---------- 特技卡（內容在 v7_warcards.js） ---------- */
  var C = V7WarCards({ T: T, strike: strike, hurt: hurt, dmg: dmg, pals: pals, foesOf: foesOf, foesAt: foesAt, units: units, live: live, dist: dist, log: log, gateHit: gateHit, who: who, lvOf: lvOf, wet: wet, rng: rngOf, can: canShoot, windF: windF, free: free, gold: function () { return G.state.gold; }, pay: function (n) { G.state.gold -= n; }, get B() { return B; } });
  function hash(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973; return h; }
  function cardsOf(u) { // 會的特技：能力與技藝夠就會；名將獨門看本人；一般武將最多記 14 張
    var own = [], L = Object.keys(C).filter(function (k) { var w = C[k].who; if (w && w.split('|').indexOf(V7Era.orig(u.cid, u.n)) >= 0 && u.cid !== 'player') { own.push(k); return false; } return C[k].ok(u); });
    if (u.cid === 'player') { var h = V7Hero.cid && G.getCharacterById(V7Hero.cid()); Object.keys(C).forEach(function (k) { if (C[k].who && h && C[k].who.split('|').indexOf(V7Era.orig(h.id, h.name)) >= 0 && u.tac >= 3 && L.indexOf(k) < 0) L.push(k); }); if (window.V7San) V7San.warCards().forEach(function (k) { if (C[k] && L.indexOf(k) < 0) L.push(k); }); return L; }
    var base = L.filter(function (k) { return C[k].g <= 2; }), rest = L.filter(function (k) { return C[k].g > 2; }).sort(function (a, b) { return hash(u.cid + a) - hash(u.cid + b); }).slice(0, 10); return own.concat(base, rest);
  }
  function side(u) { return B.kind === 'field' ? 'f' : u.team === B.atk ? 'a' : 'd'; }
  function usable(u) { return u.cards.filter(function (k) { var c = C[k]; return c.w.indexOf(side(u)) >= 0 && (!c.lead || u.lead) && (!B.sea || c.sea !== 0); }); }
  function ready(u, k) { var c = C[k]; if (u.g < c.g || c.dry && wet() && !u.st.rain || c.need && !c.need(u)) return false; if (c.sea != null && B.kind === 'field' && (B.map[u.y][u.x] === 'w') !== !!c.sea) return false; if (T[u.type].gun && c.t === 'rng' && gwet(u) && !c.any) return false; if (c.t === 'self' || c.t === 'all') return true; return targets(u, k).length > 0; }
  function targets(u, k) {
    var c = C[k]; if (c.tg) return c.tg(u); if (c.t === 'gate') return u.at != null && B.gates[u.at].hp > 0 ? [B.gates[u.at]] : []; if (c.t === 'foes') return foesAt(u.at, u.team); if (B.kind !== 'field') return shotAt(u).filter(function (d) { return c.t === 'rng' ? T[u.type].s : d.at === u.at; });
    return foesOf(u).filter(function (d) { if (d.st.hide && dist(u, d) > 1) return false; var q = dist(u, d); return c.t === 'adj' ? q === 1 : c.t === 'near' ? q <= 3 : q <= rngOf(u); });
  }
  function rate(u, d, c) { return !c.chk ? 1 : clamp(0.55 + (u[c.chk] - (c.chk === '武' ? d.武 : d.智)) / 110 - (d.lead ? 0.08 : 0), 0.12, 0.95); }
  function cast(u, k, d) { var c = C[k]; u.g -= c.g; log('◆ ' + u.n + '隊使出「' + c.n + '」'); B.cut = { u: u, n: c.n, t: now() }; if (c.chk && Math.random() > rate(u, d, c)) { log('　' + d.n + '隊不為所動。'); B.lk = null; return; } link(u, c); c.run(u, d); if (d && d.sol != null && !live(d) && !d.gone && !d.dead) hurt(d, 0, u); B.cm = 1; follow(u, d); }
  /* 戰法連鎖：友軍接連使特技（中間隔不到三隊行動、敵軍沒有插進來），每段威力 +20%，最多 +60%；鄰近的友軍也可能自己跟上 */
  function chainN(u) { var c = B.lk; return c && c.team === u.team && c.u !== u && B.ac - c.a < 4 ? Math.min(4, c.n + 1) : 1; }
  function link(u, c) { B.cm = 1; if (c.t === 'self' || c.t === 'all') return; var n = chainN(u); B.lk = { team: u.team, u: u, a: B.ac, n: n }; B.cm = 1 + (n - 1) * 0.2; B.cmT = u.team; if (n > 1) { log('⚡ 連鎖 ' + n + ' 段！威力 +' + (n - 1) * 20 + '%'); B.cut.n = c.n + '・連鎖' + n; } }
  function follow(u, d) {
    if (!B.lk || !d || d.sol == null || !live(d) || d.team === u.team || B.lk.n > 3) return; var P = pals(u).filter(function (p) { return !p.cart && !p.st.confuse && !p.st.craze && !p.st.hide && p.g >= 3 && (B.kind !== 'field' || dist(p, u) <= 3) && !(p.team === 'p' && p.cid === 'player') && Math.random() < 0.12 + (p.統 + p.智) / 1000 + p.tac * 0.03; }).sort(function (a, b) { return b.g - a.g; });
    for (var i = 0; i < P.length; i++) { var p = P[i], S = usable(p).filter(function (k) { var c = C[k]; return c.g <= 3 && /^(adj|near|rng)$/.test(c.t) && !c.again && ready(p, k) && targets(p, k).indexOf(d) >= 0 && (!c.ai || c.ai(p, d)); }); if (S.length) { log('　' + p.n + '隊看準時機，跟了上去！'); return cast(p, S.sort(function (a, b) { return C[b].g - C[a].g; })[0], d); } }
  }
  function aiCards(u) { return usable(u).filter(function (k) { var c = C[k]; if (!ready(u, k)) return false; if (c.t === 'self' && Math.random() < 0.5) return false; return !c.ai || c.t !== 'self' && c.t !== 'all' ? true : c.ai(u); }); }
  function aiPick(u, k) { var c = C[k], L = targets(u, k).slice().sort(function (a, b) { return (a.mor || 0) - (b.mor || 0); }); return c.t === 'self' || c.t === 'all' || !c.ai ? L[0] : L.filter(function (d) { return c.ai(u, d); })[0]; }

  /* ================= 野戰 ================= */
  function genMap(ter) {
    var m = [], x, y, p = { 平原: [0.07, 0.03], 山地: [0.22, 0.2], 沿海: [0.1, 0.05], 雪國: [0.18, 0.12] }[ter] || [0.12, 0.08];
    for (y = 0; y < H; y++) { m.push([]); for (x = 0; x < W; x++) { var r = Math.random(); m[y].push(r < p[0] ? 'f' : r < p[0] + p[1] ? 'm' : 'p'); } }
    for (var i = 0; i < 2; i++) for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) { var n = [m[y - 1][x], m[y + 1][x], m[y][x - 1], m[y][x + 1]]; ['f', 'm'].forEach(function (k) { if (n.filter(function (c) { return c === k; }).length >= 2 && Math.random() < 0.5) m[y][x] = k; }); }
    var ry = 2 + rnd(H - 4); for (x = 0; x < W; x++) { m[ry][x] = 'r'; if (Math.random() < 0.3) { ry = clamp(ry + (Math.random() < 0.5 ? 1 : -1), 1, H - 2); m[ry][x] = 'r'; } }
    if (ter === '沿海' || Math.random() < 0.4) { var rx = 5 + rnd(4); for (y = 0; y < H; y++) { m[y][rx] = m[y][rx] === 'r' ? 'b' : 'w'; if (y < H - 1 && Math.random() < 0.35) { rx = clamp(rx + (Math.random() < 0.5 ? 1 : -1), 4, 9); m[y][rx] = m[y][rx] === 'r' ? 'b' : 'w'; } } if (!m.some(function (r) { return r.indexOf('b') >= 0; })) m[rnd(H)][rx] = 'b'; }
    return m;
  }
  /* 市街：三橫三縱的街道，其餘是民家；三座官廳是勝負關鍵 */
  function townMap() { var m = [], l = B.role === 'atk', x, y, C = l ? [2, 6, 10] : [3, 7, 11]; for (y = 0; y < H; y++) { m.push([]); for (x = 0; x < W; x++) m[y].push(y === 1 || y === 4 || y === 7 || C.indexOf(x) >= 0 ? 'r' : Math.random() < 0.12 ? 'p' : 'h'); } for (y = 0; y < H; y++) { m[y][0] = m[y][W - 1] = 'p'; } return m; }
  function seaMap() { var m = [], x, y; for (y = 0; y < H; y++) { m.push([]); for (x = 0; x < W; x++) m[y].push('w'); } for (var i = 0; i < 4; i++) { x = 4 + rnd(W - 8); y = rnd(H); [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (d) { if (m[y + d[1]] && Math.random() < 0.7) m[y + d[1]][x + d[0]] = Math.random() < 0.5 ? 'm' : 'f'; }); } return m; }
  function weather() { var m = G.state.month, r = Math.random(); return m === 12 || m <= 2 ? (r < 0.25 ? '雪' : r < 0.6 ? '陰' : '晴') : r < (m === 6 || m === 9 ? 0.4 : 0.18) ? '雨' : r < 0.5 ? '陰' : '晴'; }
  function fence(x, y) { return B.fence[x + ',' + y]; }
  function costAt(u, x, y) { var c = B.map[y][x]; if (T[u.type].ship) return c === 'w' ? 1 : 99; var w = c === 'w' ? Math.max(1, 5 - lvOf(who(u.cid), '水軍')) : TR[c][1]; return u.type === '忍者' && c !== 'w' ? Math.max(1, w - 1) : w; }
  function reach(u) { // 進入敵軍相鄰格就要停下
    var mv = u.st.fix ? 0 : movOf(u), best = {}, q = [[u.x, u.y, 0]], out = []; best[u.x + ',' + u.y] = 0; function zoc(x, y) { return foesOf(u).some(function (d) { return !d.st.hide && Math.abs(d.x - x) + Math.abs(d.y - y) === 1; }); }
    while (q.length) { q.sort(function (a, b) { return a[2] - b[2]; }); var c = q.shift(); if (c[2] > best[c[0] + ',' + c[1]]) continue; if (!at(c[0], c[1]) || at(c[0], c[1]) === u) out.push(c); if (c[2] > 0 && zoc(c[0], c[1])) continue;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var x = c[0] + d[0], y = c[1] + d[1]; if (x < 0 || y < 0 || x >= W || y >= H) return; var o = at(x, y); if (o && o.team !== u.team || fence(x, y)) return; var n = c[2] + costAt(u, x, y); if (n <= mv && (best[x + ',' + y] == null || n < best[x + ',' + y])) { best[x + ',' + y] = n; q.push([x, y, n, c]); } }); }
    return out;
  }
  function step(u, c) { // 沿路走過去，踩到敵方陷坑就停
    var P = [], q = c; while (q) { P.unshift(q); q = q[3]; } for (var i = 1; i < P.length; i++) { var k = P[i][0] + ',' + P[i][1], t = B.trap[k]; if (t && t.team !== u.team && !at(P[i][0], P[i][1])) { u.x = P[i][0]; u.y = P[i][1]; delete B.trap[k]; u.x0 = u.x; u.y0 = u.y; u.fell = 1; log('★ ' + u.n + '隊掉進' + t.n + '，折損 ' + hurt(u, Math.round(u.sol * t.m), null, 8) + '！'); return; } } u.x = c[0]; u.y = c[1];
  }
  function order() { return units().sort(function (a, b) { return (b.統 + b.武 + T[b.type].mov * 6) - (a.統 + a.武 + T[a.type].mov * 6); }); }
  function battle(o) { // {kind,k,mine,en,role,name,confuse,traitor,wall,…} → Promise
    V7Ken.begin(o); // 雙方的技術加成
    return new Promise(function (res) {
      B = { kind: o.kind, k: o.k, name: o.name, role: o.role, atk: o.role === 'atk' ? 'p' : 'e', o: o, log: [], u: [], fence: {}, round: 1, wx: o.wx || weather(), wind: rnd(4), traitor: o.traitor, res: res, over: null, turned: 0, cur: null, mode: 'move', npc: !!o.auto, fast: !!o.auto };
      B.u = o.mine.map(function (m, i) { return mk(m, 'p', i); }).concat(o.en.map(function (m, i) { m.type = m.type || o.typeOf(m.cid); return mk(m, 'e', i); })); if (o.confuse) B.u.forEach(function (u) { if (u.team === 'e') u.st.confuse = o.confuse; });
      B.trap = {}; B.sea = o.ter === '海'; V7Jin.begin(o, B.u); if (o.kind === 'field') { B.map = B.sea ? seaMap() : o.town ? townMap() : genMap(o.ter); place('p', o.role === 'atk' ? 0 : W - 1); place('e', o.role === 'atk' ? W - 1 : 0); keysInit(); log(B.name + '。天氣' + B.wx + '。' + (o.town ? (o.role === 'atk' ? '城門已破！攻佔市集、兵營、官署，或擊潰守將即勝。十二回合內拿不下就得退出城外。' : '敵軍湧入城中！守住任一官廳撐過十二回合，或擊潰敵將，就能把他們趕出去。') : o.cart ? '護送荷馱隊走到對面城下即勝，荷馱隊被毀就輸。' : '擊破敵軍團長即勝。')); if (V7Jin.E) log(V7Jin.text()); } else castleInit(o);
      css(); if (o.box) { B.cn = !!(window.V7Map && V7Map.kuni && (V7Map.kuni() || {}).land === 'cn'); if (window.V7Look) V7Look.preload(B.u.map(function (u) { return u.type; }), B.cn); box = o.box; box.innerHTML = ''; } if (o.kind === 'field' && !o.auto) B.pic = paint(); run();
    });
  }
  /* 要所：戰場中段三處，站上去就歸己方；每處攻擊 +5%、每回合全軍士氣 +2。退路：各軍背後一格，被敵軍踩住時士氣每回合 −4、受創掉的士氣多兩成半 */
  function keysInit() {
    B.keys = []; if (B.sea) return; if (B.o.town) { var la = B.role === 'atk', D = la ? 'e' : 'p'; B.keys = [[6, 1, '市集'], [6, 7, '兵營'], [10, 4, '官署']].map(function (q) { return { x: la ? q[0] : W - 1 - q[0], y: q[1], n: q[2], t: D }; }); return; } [[1, 3], [3, 6], [6, 8]].forEach(function (r, i) { var L = []; for (var y = r[0] - 1; y < r[1]; y++) for (var x = 5; x < W - 5; x++) { var c = B.map[y][x]; if (c !== 'w' && !at(x, y)) L.push([x, y, c]); } if (!L.length) return; var hi = L.filter(function (q) { return q[2] === (i === 1 ? 'b' : 'm') || q[2] === 'r'; }), q = pick(hi.length && Math.random() < 0.7 ? hi : L); if (!B.keys.some(function (k) { return k.x === q[0] && k.y === q[1]; })) B.keys.push({ x: q[0], y: q[1], n: { m: '高地', f: '林中砦', r: '街道口', b: '橋頭', p: '村落' }[q[2]] || '要地', t: null }); });
    var l = B.role === 'atk'; B.back = { p: { x: l ? 0 : W - 1, y: 4 }, e: { x: l ? W - 1 : 0, y: 4 } };
  }
  function keyN(t) { return B.keys ? B.keys.filter(function (k) { return k.t === t; }).length : 0; }
  function cutOff(t) { return !!(B.back && B.back[t].cut); }
  function keysTake(u) {
    if (!B.keys || !live(u) || u.cart) return; B.keys.forEach(function (k) { if (k.x === u.x && k.y === u.y && k.t !== u.team) { k.t = u.team; log('⚑ ' + u.n + '隊佔下要所「' + k.n + '」。'); } }); if (!B.back) return;
    ['p', 'e'].forEach(function (t) { var b = B.back[t], w = at(b.x, b.y), c = !!(w && w.team !== t); if (c && !b.cut) log('⚑ ' + w.n + '隊截斷' + (t === 'p' ? '我軍' : '敵軍') + '退路！'); if (!c && b.cut) log((t === 'p' ? '我軍' : '敵軍') + '退路恢復暢通。'); b.cut = c; });
  }
  function keysTick() { if (!B.keys) return; if (B.o.town && !B.over && keyN(B.atk) === B.keys.length) { B.over = B.atk === 'p' ? 'win' : 'lose'; log('市集、兵營、官署全數易手，' + (B.atk === 'p' ? '守軍' : '我軍') + '失去了立足之地。'); return; } ['p', 'e'].forEach(function (t) { var n = keyN(t) * 2 - (cutOff(t) ? 4 : 0); if (n) units(t).forEach(function (u) { u.mor = clamp(u.mor + n, 1, 120); }); }); }
  function cartGoal() { return B.role === 'atk' ? W - 1 : 0; }
  function place(team, ex) { var L = B.u.filter(function (u) { return u.team === team; }), d = ex ? -1 : 1, ys = [4, 2, 6, 1, 7], S = !B.o.cart && L.length <= 5 && V7Jin.slots(team); L.forEach(function (u, i) { u.y = S ? S[i][1] : ys[i]; u.x = ex + d * (S ? S[i][0] : u.lead ? 0 : 1 + (i % 2)); if (!B.sea && B.map[u.y][u.x] === 'w') B.map[u.y][u.x] = 'p'; }); }
  function check() {
    if (B.over) return true; var ct = B.o.cart && B.u.filter(function (u) { return u.cart; })[0]; if (ct) { if (!live(ct)) { B.over = 'lose'; log('荷馱隊被毀，兵糧盡失。'); } else if (ct.x === cartGoal()) { B.over = 'win'; B.sup = 1; log('荷馱隊進了城！守軍歡聲雷動。'); } } if (B.over) return true; if (B.leadOut || !units('p').length || !units('e').length) { var lose = B.leadOut || (units('p').length ? 'e' : 'p'); B.over = lose === 'e' ? 'win' : 'lose'; } if (B.kind === 'castle' && !B.over) castleCheck();
    if (B.over) log(B.over === 'win' ? '── 我軍勝利！' : B.over === 'peace' ? '── 雙方議和。' : '── 我軍敗退……'); return !!B.over;
  }
  async function run() {
    draw(); await wait(300); await deploy();
    while (B && !B.over && B.round <= 40) {
      if (B.kind === 'castle') { await dayStart(); if (check()) break; } else if (B.round > 1 && Math.random() < 0.12) { B.wx = weather(); B.wind = rnd(4); log('天氣轉為' + B.wx + '，風向 ' + WD[B.wind][2] + '。'); }
      var L = order(); if (B.round === 2) L.forEach(function (u) { if (u.turn) { u.turn = 0; u.team = u.team === 'e' ? 'p' : 'e'; B.turned = 1; units('e').forEach(function (d) { d.mor -= 12; }); log('★ ' + u.n + '隊臨陣倒戈！敵軍士氣 −12'); } });
      for (var i = 0; i < L.length; i++) {
        var u = L[i]; if (!live(u)) continue; if (check()) break; B.cur = u; B.ac = (B.ac || 0) + 1; u.moved = 0; u.acted = 0; u.x0 = u.x; u.y0 = u.y; delete u.st.fort;
        if (u.st.confuse) { log(u.n + '隊還在混亂。'); draw(); await wait(260); }
        else if (u.st.fix && u.team === 'p' && !u.fxs) { u.fxs = 1; log(u.n + '隊被纏住，這幾回合不能移動。'); }
        if (u.st.confuse || !live(u)) ; else if (u.st.craze) { var near = pals(u).filter(function (p) { return B.kind !== 'field' || dist(p, u) === 1; }); if (near.length) { log(u.n + '隊錯亂，攻擊自己人！'); strike(u, near[0], 'hit', 0.6, { nohelp: 1 }); } draw(); await wait(380); }
        else if (u.st.taunt || u.team === 'e' || B.npc || u.ai || B.o.own && u.cid !== 'player') { B.busy = 1; var n0 = B.ln || 0, x1 = u.x, y1 = u.y; await say('▶ ' + tagOf(u) + ' 行動', 600); if (B.kind === 'field') await aiField(u); else aiCastle(u); await say(tagOf(u) + '：' + (news(n0) || (u.x !== x1 || u.y !== y1 ? '移動完畢' : '原地待命')), 1100); B.busy = 0; B.say = ''; }
        else { B.busy = 0; B.mode = 'move'; B.card = null; draw(); await new Promise(function (r) { B.next = r; }); B.next = null; if (!B) return; }
        u.g = Math.min(u.gmax, u.g + 1); if (!u.moved && !u.acted) u.bonus = Math.min(10 - T[u.type].mov, u.bonus + 1); else if (u.moved) u.bonus = 0;
        Object.keys(u.st).forEach(function (k) { if (k !== 'fort' && --u.st[k] <= 0) delete u.st[k]; }); if (B.kind === 'field') keysTake(u); draw(); await wait(200); B.u.forEach(function (v) { v.fx = ''; }); if (check()) break;
      }
      if (B.over) break; B.round++; if (V7Jin.E) { V7Jin.tick(units); var jt = V7Jin.aiTurn('e', units('e'), B.round, 4, 4) || (B.npc || B.o.own ? V7Jin.aiTurn('p', units('p'), B.round, 4, 4) : ''); if (jt) log(jt); } if (B.kind === 'field') keysTick(); if (B.o.town && B.round > 12 && !B.over) { B.over = B.role === 'def' ? 'win' : 'lose'; log('巷戰拖到天黑，攻方退出城外。'); } if (B.kind === 'field' && B.round > 30) { B.over = B.role === 'def' ? 'win' : 'lose'; log('日落了三次，攻方只能收兵。'); }
    }
    if (B && !B.over) B.over = B.role === 'def' ? 'win' : 'lose'; if (B) { B.cur = null; B.fin = 1; if (B.o.auto) end(); else draw(); }
  }
  function end() { var b = B; B = null; if (box) box.innerHTML = ''; function pk(L) { return b.u.filter(function (u) { return u.id.charAt(0) === L; }).map(function (u) { return { cid: u.cid, sol: Math.max(0, u.sol), mor: Math.max(0, u.mor), out: !(u.sol > 0 && u.mor > 0), wound: u.wound, type: u.type }; }); } b.res({ won: b.over === 'win', peace: b.over === 'peace', soft: b.soft, terms: b.terms, quit: b.quit, sup: b.sup, turned: !!b.turned, mine: pk('p'), en: pk('e'), round: b.round, stock: b.stock, estock: b.estock, kill: (b.u.filter(function (u) { return u.cid === 'player'; })[0] || {}).kill || 0 }); }

  /* ---------- 野戰 AI：軍團長留在後方，直到其他備隊大多倒下；集中打一個 ---------- */
  /* 委任時的方針（v8.22，和即時會戰同一套說法）：[名, 說明, f 野戰 a 攻城 d 守城] */
  var POL = { free: ['自行判斷', '看戰況自己找敵人打', 'fad'], front: ['正面強攻', '朝最近的敵軍壓上去，不顧要所', 'f'], lead: ['直取敵將', '盯著敵方主將打', 'f'], key: ['搶佔要所', '優先佔住要所', 'f'], north: ['北側迂迴', '貼著上緣繞到敵軍後方', 'f'], south: ['南側迂迴', '貼著下緣繞到敵軍後方', 'f'], guard: ['護衛本陣', '不離開我方主將兩格', 'f'], hold: ['原地固守', '不移動，只打靠過來的敵人', 'f'], gate: ['猛攻城門', '不用計，每日都去撞城門', 'a'], fort: ['死守城門', '每日都死守眼前的城門', 'd'], shot: ['遠射牽制', '盡量用射擊，不靠近敵軍', 'fad'], back: ['後撤休整', '退到後面恢復士氣，恢復後再上陣', 'fad'] };
  function polOk(k, u) { return POL[k][2].indexOf(B.kind === 'field' ? 'f' : B.atk === 'p' ? 'a' : 'd') >= 0 && !(k === 'key' && !(B.keys && B.keys.length)) && !(k === 'shot' && !T[u.type].s) && !(k === 'guard' && u.lead); }
  function polField(u, c, F) { // 走到 c 這一格，照方針加減多少分
    var p = u.team === 'p' && u.ai ? u.pol : null, d = function (z) { return Math.abs(z.x - c[0]) + Math.abs(z.y - c[1]); }, nd = Math.min.apply(null, F.map(d)); if (!p || p === 'free') return 0;
    if (p === 'hold') return c[0] === u.x && c[1] === u.y ? 9999 : -9999; if (p === 'front') return -nd * 10; if (p === 'lead') { var E = F.filter(function (z) { return z.lead; })[0]; return E ? -d(E) * 24 + (d(E) === 1 ? 60 : 0) : 0; }
    if (p === 'key') { var K = B.keys.filter(function (k) { return k.t !== 'p' && !pals(u).some(function (v) { return d(k) > Math.abs(v.x - k.x) + Math.abs(v.y - k.y) && v.pol === 'key'; }); }); return K.length ? -Math.min.apply(null, K.map(d)) * 26 : 0; }
    if (p === 'guard') { var L = pals(u).filter(function (v) { return v.lead; })[0]; return L ? -Math.max(0, d(L) - 2) * 60 : 0; } if (p === 'shot') return nd <= 1 ? -160 : 0; if (p === 'back') return nd * 30 - Math.abs(c[0] - B.back.p.x) * 14;
    var y = p === 'north' ? 0 : H - 1, ex = B.back.e.x, far = Math.abs(ex - u.x) > 5; return far ? -Math.abs(c[1] - y) * 16 - Math.abs(ex - c[0]) * 22 : 0;
  }
  function polEnd(u) { if (u.team === 'p' && u.ai && u.pol === 'back' && !u.acted && live(u)) { u.mor = Math.min(100, u.mor + 8); if (u.mor >= 90) { u.pol = 'free'; log(u.n + '隊重整完畢，再度上陣。'); } } }
  async function aiField(u) { await aiField0(u); polEnd(u); }
  async function aiField0(u) {
    if (u.cart) { var gx = cartGoal(), Q = reach(u).map(function (c) { var nd = Math.min.apply(null, foesOf(u).map(function (d) { return Math.abs(d.x - c[0]) + Math.abs(d.y - c[1]); }).concat([9])); return [-Math.abs(gx - c[0]) * 10 + Math.min(nd, 3) * 9, c]; }).sort(function (a, b) { return b[0] - a[0]; }); if (Q.length && (Q[0][1][0] !== u.x || Q[0][1][1] !== u.y)) { step(u, Q[0][1]); u.moved = 1; draw(); await wait(300); } return; }
    var F = foesOf(u).filter(function (d) { return !d.st.hide || dist(u, d) <= 1; }); if (!F.length) return; var by = u.st.taunt && F.filter(function (d) { return d.id === u.by; })[0], back = u.lead && pals(u).length >= 2 && !by && !(u.ai && u.pol && u.pol !== 'free'), R = reach(u), best = null, bs = -1e9;
    R.forEach(function (c) { var ox = u.x, oy = u.y; u.x = c[0]; u.y = c[1]; u.x = ox; u.y = oy; var ps = polField(u, c, F); u.x = c[0]; u.y = c[1]; var sc = (TR[B.map[c[1]][c[0]]][2] - 1) * 40 + ps, t = null, tv = -1;
      F.forEach(function (d) { if (by && d !== by) return; var q = dist(u, d), can = q === 1 || T[u.type].s && q <= rngOf(u) && !(gwet(u)); if (!can) return; var how = q === 1 && T[u.type].a >= T[u.type].s ? 'hit' : T[u.type].s && !(gwet(u)) && q <= rngOf(u) ? 'shot' : 'hit'; if (how === 'hit' && q > 1) return; var est = u.sol * (how === 'hit' ? T[u.type].a : T[u.type].s) / terr(d), v = 60 + est * 0.05 + (1 - d.mor / 120) * 60 + (1 - d.sol / d.max) * 30 + (d.lead ? 35 : 0) + pals(u).filter(function (p) { return dist(p, d) === 1; }).length * 14; if (v > tv) { tv = v; t = [d, how]; } });
      if (B.keys && !back && !by) { B.keys.forEach(function (k) { var q = Math.abs(k.x - c[0]) + Math.abs(k.y - c[1]); if (k.t !== u.team) sc += q === 0 ? 30 : q <= 3 && !pals(u).some(function (p) { return Math.abs(p.x - k.x) + Math.abs(p.y - k.y) < q; }) ? 8 - q * 2 : 0; }); var bk = B.back && B.back[u.team === 'p' ? 'e' : 'p']; if (bk && bk.x === c[0] && bk.y === c[1]) sc += 36; } if (B.o.cart && u.team === 'e') { var cv0 = B.u.filter(function (z) { return z.cart; })[0]; if (cv0 && live(cv0)) sc -= Math.abs(cv0.x - c[0]) * 2 + Math.abs(cv0.y - c[1]) * 2; }
      sc += tv > 0 ? tv : 0; var nd = Math.min.apply(null, F.map(function (d) { return dist(u, d) + (d.lead ? 1 : 0); })); if (back) sc += nd <= 2 ? -90 : nd * 2; else sc -= (by ? dist(u, by) : nd) * 6; if (T[u.type].gun && nd === 1) sc -= 35; u.x = ox; u.y = oy; if (sc > bs) { bs = sc; best = [c, t]; } });
    if (best && (best[0][0] !== u.x || best[0][1] !== u.y)) { var far = Math.abs(best[0][0] - u.x) + Math.abs(best[0][1] - u.y); B.say = tagOf(u) + ' 移動'; step(u, best[0]); u.moved = 1; draw(); await wait(300 + far * 300); if (!live(u) || u.fell) { u.fell = 0; return; } }
    var ks = aiCards(u); if (ks.length && Math.random() < (chainN(u) > 1 ? 0.8 : 0.55)) { var k = pick(ks), d0 = aiPick(u, k); if (d0 || C[k].t === 'self' || C[k].t === 'all') { cast(u, k, d0); if (C[k].t !== 'self') delete u.st.hide; u.acted = 1; if (!C[k].again) return; } }
    if (best && best[1] && live(best[1][0])) { await say(tagOf(u) + (best[1][1] === 'hit' ? ' 攻擊 ' : ' 射擊 ') + best[1][0].n + '隊', 600); if (!B || !live(u) || !live(best[1][0])) return; strike(u, best[1][0], best[1][1], u.st.hide ? 1.6 : 1); u.acted = 1; draw(); }
  }

  /* ================= 攻城戰 ================= */
  var PLANS = { // 城門：[名稱, 通往, x, y, 起始可攻, 只准忍者]
    s: [['大手門', 1, 50, 80, 1], ['本丸門', -1, 50, 40]], m: [['大手門', 2, 42, 86, 1], ['搦手門', 2, 84, 44, 1, 1], ['二之丸門', 3, 46, 60], ['本丸門', -1, 50, 34]], l: [['大手門', 2, 36, 90, 1], ['搦手門', 3, 88, 40, 1, 1], ['三之丸門', 3, 58, 72], ['二之丸門', 4, 38, 52], ['本丸門', -1, 52, 30]]
  };
  function castleInit(o) {
    var L = PLANS[o.size || 's'], hp = 400 * (o.wall || 100) / 100; B.gates = L.map(function (g, i) { var h = Math.round(hp * (g[1] < 0 ? 1.25 : 1)); return { i: i, n: V7Term.t(g[0]), to: g[1], x: g[2], y: g[3], open: !!g[4], nin: !!g[5], hp: h, max: h }; });
    B.stock = o.stock; B.estock = o.estock; B.help = {}; B.day0 = 0; var A = B.u.filter(function (u) { return u.team === B.atk; }), D = B.u.filter(function (u) { return u.team !== B.atk; });
    A.forEach(function (u) { u.at = u.type === '忍者' && B.gates[1].nin ? 1 : 0; }); D.forEach(function (u, i) { u.at = u.lead && D.length > 1 ? L.length - 1 : B.gates[1].nin && A.some(function (a) { return a.at === 1; }) && i === D.length - 1 ? 1 : 0; });
    log(B.name + '攻城戰。一回合一日。' + (B.role === 'atk' ? '逐道攻破城門，打開本丸即勝。' : '守到敵軍糧盡或撤退。'));
  }
  function deploy() { // 開戰前：把自己的備隊配置到各城門
    if (B.kind !== 'castle' || B.o.auto || B.npc || B.o.own) return Promise.resolve(); return new Promise(function (go) {
      var h = document.createElement('div'); h.id = 'wr-cl'; box.appendChild(h); h.innerHTML = '<div class="wr-pp"><h3>布陣</h3>' + (B.role === 'atk' ? '各隊從哪道門進攻？搦手門在山側，只有忍者爬得過去。' : '各隊守哪道門？本丸裡的隊伍可以從高處射擊外門的敵軍。') + units('p').map(function (u) { return '<div style="margin:6px 0"><b>' + esc(u.n) + '</b>（' + u.type + ' ' + u.sol + '）　<select data-dp="' + u.id + '">' + avail(u).map(function (g) { return '<option value="' + g.i + '"' + (g.i === u.at ? ' selected' : '') + '>' + g.n + '</option>'; }).join('') + '</select></div>'; }).join('') + '<button class="go" id="wr-dep">開戰</button></div>';
      if (window.V7Term) V7Term.fix(h); document.getElementById('wr-dep').onclick = function () { h.querySelectorAll('[data-dp]').forEach(function (e) { B.u.filter(function (u) { return u.id === e.dataset.dp; })[0].at = +e.value; }); h.remove(); draw(); go(); };
    });
  }
  function foesAt(g, team) { return B.u.filter(function (u) { return live(u) && u.team !== team && u.at === g; }); }
  function shotAt(u) { var L = foesAt(u.at, u.team); return L.length || u.team === B.atk || u.at !== B.gates.length - 1 ? L : foesAt(attacked(), u.team); } // 本丸裡的守軍，可以從高處射擊正在攻打外門的敵軍
  function avail(u) { return B.gates.filter(function (g) { return g.hp > 0 && (u.team === B.atk ? g.open && (!g.nin || u.type === '忍者') : true); }); }
  function eat(team) { return units(team).reduce(function (t, u) { return t + u.sol; }, 0) / 200; }
  function dayLeft(team) { var s = team === 'p' ? B.stock : B.estock; return Math.max(0, Math.floor(s / Math.max(0.1, eat(team)))); }
  async function dayStart() {
    if (B.round > 1) { B.o.pass(1); B.talked = 0; B.asked = 0; if (Math.random() < 0.3) B.wx = weather(); }
    ['p', 'e'].forEach(function (t) { var k = t === 'p' ? 'stock' : 'estock'; B[k] -= eat(t); if (B[k] <= 0) { B[k] = 0; units(t).forEach(function (u) { u.mor -= 14; u.sol = Math.round(u.sol * 0.97); }); log((t === 'p' ? '我軍' : '敵軍') + '斷糧了！士氣大減。'); B.u.forEach(function (u) { if (u.team === t && u.lead && !live(u)) B.leadOut = t; }); } });
    if (B.rein && --B.rein.d <= 0) { var r = B.rein; B.rein = null; r.L.forEach(function (m, i) { var u = mk(m, r.t, 50 + i + B.round); u.id = r.t + 'r' + i + B.round; u.lead = false; u.at = r.t === B.atk ? avail({ team: B.atk, type: '' })[0].i : attacked(); u.aid = 1; B.u.push(u); }); log('★ ' + (r.t === 'p' ? '我方' : '敵方') + '援軍抵達！'); }
    if (B.role === 'def' || !B.o.relief || B.erein || Math.random() > (B.o.rp == null ? 0.05 : B.o.rp)) return; B.erein = 1; var R = B.o.relief(); if (R.length) { B.rein = { t: 'e', d: 3, L: R }; log('探馬來報：敵方援軍 3 日後抵達。'); }
  }
  function attacked() { var g = B.gates.filter(function (g) { return g.hp > 0 && g.open; }).sort(function (a, b) { return foesAt(b.i, B.atk === 'p' ? 'e' : 'p').length - foesAt(a.i, B.atk === 'p' ? 'e' : 'p').length; })[0]; return g ? g.i : B.gates.length - 1; }
  function gateHit(u, g, mult, n, under) {
    u.act = { t: now(), how: 'hit' }; g.hitT = now();
    var fort = foesAt(g.i, u.team).filter(function (d) { return d.st.fort; }), big = T[u.type].big ? 2 : 1, d = Math.round(u.sol * 0.13 * (0.5 + (u.統 + u.武) / 200) * (0.5 + u.mor / 200) * mult * big * (under ? 1 : [1, 0.45, 0.25, 0.15][Math.min(3, fort.length)]) * rf(0.9, 1.1)); g.hp = Math.max(0, g.hp - d); log(u.n + '隊' + (n ? '「' + n + '」' : '強襲') + g.n + '，耐久 −' + d + (fort.length && !under ? '（守軍死守）' : '') + '。');
    if (!under && fort[0]) { var f = fort[0], a = hurt(f, dmg(u, f, 'hit', 0.6), u), b = live(f) ? hurt(u, dmg(f, u, 'hit', 0.45), f) : 0; log('　門前肉搏：' + f.n + '隊折損 ' + a + '，' + u.n + '隊折損 ' + b + '。'); } else if (!under) hurt(u, Math.round(u.sol * 0.025));
    if (g.hp <= 0) breach(g);
  }
  function breach(g) { log('★★ ' + g.n + '被攻破！'); if (g.to < 0) return; B.gates[g.to].open = true; units().forEach(function (u) { if (u.at === g.i) u.at = u.team === B.atk && B.gates[g.to].hp > 0 ? g.to : u.team === B.atk ? attacked() : g.to; }); var D = B.atk === 'p' ? 'e' : 'p'; units(D).forEach(function (u) { u.mor -= 8; }); }
  function castleCheck() { var h = B.gates[B.gates.length - 1]; if (h.hp <= 0) B.over = B.atk === 'p' ? 'win' : 'lose'; else if (B.quitE) B.over = 'win'; }
  function aiCastle(u) {
    var F = foesAt(u.at, u.team), g = B.gates[u.at], att = u.team === B.atk, ks = aiCards(u);
    if (att && u.team === 'e' && u.lead && (u.mor < 22 || dayLeft('e') <= 0 || sum('e') < sum('p') * 0.35)) { B.quitE = 1; log(u.n + '見大勢已去，下令撤軍。'); return; }
    if (g.hp <= 0) { u.at = attacked(); u.moved = 1; F = foesAt(u.at, u.team); g = B.gates[u.at]; }
    if (!att) { if (u.mor < 32 && !u.lead && u.at !== B.gates.length - 1) { u.at = B.gates.length - 1; u.moved = 1; log(u.n + '隊退回本丸休整。'); return; } if (!F.length) { var a = attacked(); if (foesAt(a, u.team).length && u.at !== a && u.mor > 60 && (!u.lead || B.gates[a].to < 0)) { u.at = a; u.moved = 1; log(u.n + '隊趕往' + B.gates[a].n + '。'); return; } u.mor = Math.min(100, u.mor + 8); return; } }
    var pl = u.team === 'p' && u.ai ? u.pol : null; if (pl === 'back') { u.acted = 1; u.g = Math.min(u.gmax, u.g + 1); u.mor = Math.min(110, u.mor + 9); if (u.mor >= 90) { u.pol = 'free'; log(u.n + '隊重整完畢，再度上陣。'); } else log(u.n + '隊退下休整。'); return; }
    if (pl === 'gate' && att) { u.acted = 1; if (T[u.type].big && !gwet(u)) cannon(u); else gateHit(u, g, 1); return; } if (pl === 'fort' && !att && F.length) { u.acted = 1; u.st.fort = 1; log(u.n + '隊死守' + g.n + '。'); return; }
    if (pl === 'shot' && canShoot(u) && shotAt(u).length) { var sx = shotAt(u).sort(function (a, b) { return a.mor - b.mor; })[0]; u.acted = 1; strike(u, sx, 'shot', sx.at === u.at ? 1 : 0.6, { noback: 1 }); return; }
    if (ks.length && Math.random() < (chainN(u) > 1 ? 0.8 : 0.6)) { var k = pick(ks), d1 = aiPick(u, k); if (d1 || C[k].t === 'self' || C[k].t === 'all') { cast(u, k, d1); u.acted = 1; if (!C[k].again) return; } }
    var gun = gwet(u), t = F.slice().sort(function (a, b) { return a.mor - b.mor; })[0]; u.acted = 1;
    if (att) { if (T[u.type].big && !gun) return cannon(u); if (t && F.filter(function (d) { return d.st.fort; }).length >= 2 && T[u.type].s && !gun) return strike(u, t, 'shot', 1, { noback: 1 }); gateHit(u, g, 1); }
    else { if (u.mor > 45 && F.length && !(T[u.type].gun && !gun) && Math.random() < 0.65) { u.st.fort = 1; log(u.n + '隊死守' + g.n + '。'); } else if (T[u.type].s && !gun && t) strike(u, t, 'shot', 0.85, { noback: 1 }); else u.st.fort = 1; }
  }
  function cannon(u) { u.act = { t: now(), how: 'shot' }; var g = B.gates[u.at]; g.hitT = now(); var d = Math.round(u.sol * 0.13 * 2 * (0.5 + u.mor / 200) * (0.85 + u.lv * 0.06) * rf(0.9, 1.1)); g.hp = Math.max(0, g.hp - d); log(u.n + '隊砲擊' + g.n + '，耐久 −' + d + '。'); var f = foesAt(u.at, u.team)[0]; if (f) { var n = hurt(f, dmg(u, f, 'shot', 0.4), u); log('　碎木橫飛，' + f.n + '隊折損 ' + n + '。'); } if (g.hp <= 0) breach(g); }

  /* ---------- 戰中軍議：戰況條、交涉、請援、撤退、委任 ---------- */
  function bar() { function v(t) { return units(t).reduce(function (s, u) { return s + u.sol * (0.4 + u.mor / 160); }, 0) * (dayLeft(t) < 5 ? 0.7 : 1); } var g = B.gates.reduce(function (t, x) { return t + x.hp / x.max; }, 0) / B.gates.length, a = v('p'), b = v('e'); if (B.atk === 'p') b *= 0.75 + g * 0.7; else a *= 0.75 + g * 0.7; return clamp(a / Math.max(1, a + b), 0.02, 0.98); }
  /* 條件：[說明, 對方的為難程度（負數＝我方讓步）, 誰能提 a 攻 d 守] */
  var TERM = { open: ['開城投降', 46, 'a'], sep: ['守將切腹', 30, 'a'], vassal: ['對方臣從、結為同盟', 34, 'a'], hostage: ['送來人質，停戰 24 個月', 20, 'ad'], gold: ['對方獻上軍資金 400 貫', 14, 'ad'], food: ['對方獻上兵糧 300', 10, 'ad'], truce: ['停戰 12 個月', 12, 'ad'], spare: ['保證守軍全員性命', -8, 'a'], pay: ['我方付出 400 貫', -14, 'ad'], give: ['我方交出兵糧 300', -10, 'ad'], bow: ['我方低頭賠罪（名望 −5）', -8, 'd'] };
  function termOk(k) { return k === 'pay' ? G.state.gold >= 400 : k === 'give' ? B.stock >= 320 : k === 'vassal' || k === 'hostage' ? B.o.foe == null || B.o.foe >= 0 : true; }
  function council() {
    var atk = B.atk === 'p', sel = {}, envoy = units('p').slice().sort(function (a, b) { return b.智 - a.智; })[0]; if (!envoy) return;
    var host = document.createElement('div'); host.id = 'wr-cl'; box.appendChild(host);
    function val() { return Object.keys(sel).reduce(function (t, k) { return t + (sel[k] ? TERM[k][1] : 0); }, 34 - envoy.智 * 0.22 - ((G.state.skills || {}).交涉 || 0) * 0.08); } function pr() { return clamp(0.5 + (bar() * 100 - val() - 28) / 50, 0.02, 0.95); }
    function ui(msg) {
      var any = Object.keys(sel).some(function (k) { return sel[k] && TERM[k][1] > 0; });
      host.innerHTML = '<div class="wr-pp"><h3>軍議</h3>戰況<div class="wr-bar"><b style="width:' + bar() * 100 + '%"></b></div><div style="margin:6px 0"><b>' + esc(envoy.n) + '</b>：「' + advise() + '」</div><b>交涉</b>（一日一次，使者 ' + esc(envoy.n) + '・智 ' + envoy.智 + '）<br>' + Object.keys(TERM).filter(function (k) { return TERM[k][2].indexOf(atk ? 'a' : 'd') >= 0 && termOk(k); }).map(function (k) { return '<label style="display:inline-block;margin:3px 10px 3px 0"><input type="checkbox" data-t="' + k + '"' + (sel[k] ? ' checked' : '') + '> ' + TERM[k][0] + '</label>'; }).join('') + '<br><button data-c="talk"' + (!any || B.talked ? ' disabled' : '') + '>派出使者' + (any ? '（把握 ' + Math.round(pr() * 100) + '%）' : '') + '</button> <button data-c="aid"' + (B.asked || B.rein || (B.aids || 0) >= 3 ? ' disabled' : '') + '>請求援軍' + (B.rein && B.rein.t === 'p' ? '（' + B.rein.d + ' 日後到）' : B.o.aidCost ? '（謝禮 ' + B.o.aidCost + ' 貫）' : '') + '</button> <button data-c="quit">' + (atk ? '撤退' : '棄城') + '</button> <button data-c="auto">全部委任（逐隊演出，可快轉）</button> <button data-c="back">結束軍議，繼續戰鬥</button><div style="color:#a33;min-height:1.4em">' + (msg || '') + '</div></div>';
      if (window.V7Term) V7Term.fix(host);
      host.querySelectorAll('[data-t]').forEach(function (e) { e.onchange = function () { sel[e.dataset.t] = e.checked; ui(); }; });
      host.querySelectorAll('[data-c]').forEach(function (e) { e.onclick = function () { var k = e.dataset.c, s = G.state;
        if (k === 'talk') { B.talked = 1; if (Math.random() < pr()) { B.terms = Object.keys(sel).filter(function (x) { return sel[x]; }); B.over = sel.open || sel.sep && atk ? 'win' : 'peace'; B.soft = 1; log('使者帶回誓書：' + B.terms.map(function (x) { return TERM[x][0]; }).join('、')); host.remove(); fin(); } else ui('對方冷笑著把使者送了回來。'); }
        else if (k === 'aid') { if (B.o.aidCost && s.gold < B.o.aidCost) { ui('謝禮不夠。'); return; } B.asked = 1; var L = B.o.aid(); if (!L.length || Math.random() > 0.65) { ui('沒有人願意出兵。明天再問問看。'); return; } s.gold -= B.o.aidCost || 0; B.aids = (B.aids || 0) + 1; B.rein = { t: 'p', d: 3, L: L }; ui('援軍答應出兵，3 日後抵達。'); }
        else if (k === 'quit') { B.over = 'lose'; B.quit = 1; log('我軍撤退。'); host.remove(); fin(); } else if (k === 'auto') { host.remove(); auto(); } else host.remove(); }; });
    } ui();
  }
  function advise() { var b = bar(); return dayLeft('p') < 6 ? '糧草撐不過六天了，要嘛速戰，要嘛撤。' : b > 0.7 ? '勝勢已定。現在勸降，他們多半會答應，城也不必打爛。' : foesAt(attacked(), 'p').filter(function () { return 1; }).length >= 2 && B.atk === 'p' ? '門前守軍太厚。先用弓、砲把人射退，再打城門。' : b < 0.4 ? '情勢不妙，能請援軍就快請。' : '守軍少的時候，就是打城門的時候。'; }
  function fin() { check(); draw(); if (B.next) B.next(); }
  function auto() { B.npc = true; if (B.next) B.next(); } // 委任到底也一隊一隊演給玩家看，要快可以按快轉

  /* ================= 畫面 ================= */
  function paint() { // 戰場底圖：V7Look 依地形格子畫成一整片；沒有它才用下面的簡圖
    if (window.V7Look) return V7Look.ground(B.map, { wx: B.wx, town: B.o.town, sea: B.sea, seed: (B.o.name || '').length * 7, keys: B.keys && B.keys.map(function (k) { return { x: k.x * 50 + 25, y: k.y * 50 + 25 }; }) }).toDataURL('image/jpeg', 0.88);
    var cv = document.createElement('canvas'), z = 2; cv.width = W * CS * z; cv.height = H * CS * z; var c = cv.getContext('2d'); c.scale(z, z); var snow = B.wx === '雪', seed = 7; function rr() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    c.fillStyle = snow ? '#dfe6e2' : '#a8bd78'; c.fillRect(0, 0, W * CS, H * CS); for (var i = 0; i < 2600; i++) { c.fillStyle = rr() < 0.5 ? (snow ? '#cfd9d6' : '#98b069') : (snow ? '#f2f6f4' : '#b7ca8a'); c.fillRect(rr() * W * CS, rr() * H * CS, 1 + rr() * 3, 1.2); }
    function each(k, f) { for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (k.indexOf(B.map[y][x]) >= 0) f(x, y, x * CS + CS / 2, y * CS + CS / 2); }
    function lines(k, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; each(k, function (x, y, X, Y) { c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y + 0.1); [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (d) { var q = (B.map[y + d[1]] || [])[x + d[0]], ex = x + d[0] < 0 || x + d[0] >= W || y + d[1] < 0 || y + d[1] >= H; if (k.indexOf(q) >= 0 || ex && (k === 'rb' ? d[0] : d[1])) { c.moveTo(X, Y); c.lineTo(X + d[0] * CS, Y + d[1] * CS); } }); c.stroke(); }); }
    if (B.o.town) {
      c.fillStyle = snow ? '#dfe3e2' : '#cdb98c'; c.fillRect(0, 0, W * CS, H * CS); for (i = 0; i < 1500; i++) { c.fillStyle = rr() < 0.5 ? '#0000000d' : '#ffffff1f'; c.fillRect(rr() * W * CS, rr() * H * CS, 2 + rr() * 3, 1.4); } lines('r', CS * 0.8, snow ? '#c9cdcb' : '#b9a272'); lines('r', CS * 0.7, snow ? '#eef1f0' : '#ddcba0');
      each('h', function (x, y, X, Y) { for (var j = 0; j < 2; j++) { var px = X - 12 + j * 24, py = Y + 8 + rr() * 6, w = 11, r = ['#5a6068', '#6a5a4c', '#4d5a55'][Math.floor(rr() * 3)]; c.fillStyle = '#00000022'; c.fillRect(px - w + 2, py + 6, w * 2 + 2, 4); c.fillStyle = '#efe6d0'; c.fillRect(px - w + 1, py - 6, w * 2 - 2, 13); c.fillStyle = '#5b3f26'; c.fillRect(px - 3, py - 1, 6, 8); c.fillStyle = snow ? '#eef3f4' : r; c.beginPath(); c.moveTo(px - w - 3, py - 5); c.lineTo(px - w + 4, py - 17); c.lineTo(px + w - 4, py - 17); c.lineTo(px + w + 3, py - 5); c.fill(); c.fillStyle = '#00000022'; c.fillRect(px - w + 2, py - 11, w * 2 - 4, 1.5); } });
      B.keys.forEach(function (k) { var X = k.x * CS + CS / 2, Y = k.y * CS + CS / 2; c.fillStyle = '#8f8471'; c.fillRect(X - 22, Y + 8, 44, 9); c.fillStyle = '#f4ecd8'; c.fillRect(X - 18, Y - 8, 36, 17); c.fillStyle = '#9c2f22'; [-14, -5, 5, 14].forEach(function (d) { c.fillRect(X + d - 1.5, Y - 8, 3, 17); }); c.fillStyle = snow ? '#eef3f4' : '#3f4a52'; c.beginPath(); c.moveTo(X - 25, Y - 7); c.lineTo(X - 14, Y - 21); c.lineTo(X + 14, Y - 21); c.lineTo(X + 25, Y - 7); c.fill(); c.fillStyle = '#c9a24a'; c.fillRect(X - 15, Y - 22, 30, 2.5); }); return cv.toDataURL('image/jpeg', 0.86);
    }
    if (B.sea) { c.fillStyle = '#4f86b3'; c.fillRect(0, 0, W * CS, H * CS); c.lineWidth = 1.6; c.lineCap = 'round'; for (i = 0; i < 260; i++) { var wx = rr() * W * CS, wy = rr() * H * CS, ww = 6 + rr() * 12; c.strokeStyle = rr() < 0.5 ? '#74a9d1' : '#3f739e'; c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + ww / 2, wy - 5, wx + ww, wy); c.stroke(); }
      [['#8fc0dc', 33], ['#e2d3a0', 28], [snow ? '#dfe6e2' : '#a8bd78', 23]].forEach(function (q) { c.fillStyle = q[0]; each('mf', function (x, y, X, Y) { c.beginPath(); c.arc(X, Y, q[1], 0, 7); c.fill(); }); }); } else lines('wb', CS * 0.92, '#7a8f63'); if (!B.sea) { lines('wb', CS * 0.78, '#5b91bd'); lines('wb', CS * 0.45, '#74a9d1'); } lines('rb', CS * 0.44, '#a58b5c'); lines('rb', CS * 0.34, '#d9c596');
    each('b', function (x, y, X, Y) { c.fillStyle = '#7a532c'; c.fillRect(X - CS * 0.5, Y - 12, CS, 24); c.fillStyle = '#a8763f'; for (var i = 0; i < 7; i++) c.fillRect(X - CS * 0.5 + i * 7.2, Y - 10, 5.6, 20); });
    each('m', function (x, y, X, Y) { for (var i = 0; i < 3; i++) { var px = X + (i - 1) * 14 + rr() * 5, h = (i === 1 ? 38 : 26) + rr() * 6, by = Y + 19, w = 17; c.fillStyle = snow ? '#8f979c' : '#7d6a4a'; c.beginPath(); c.moveTo(px - w, by); c.lineTo(px, by - h); c.lineTo(px + w, by); c.fill(); c.fillStyle = snow ? '#f4f7f8' : '#a89468'; c.beginPath(); c.moveTo(px - w, by); c.lineTo(px, by - h); c.lineTo(px - 2, by); c.fill(); } });
    each('f', function (x, y, X, Y) { for (var i = 0; i < 8; i++) { var px = X - 18 + rr() * 36, py = Y - 14 + i * 4; c.fillStyle = '#4b3420'; c.fillRect(px - 1, py + 4, 2, 6); c.fillStyle = snow ? '#6d8a7c' : '#3f6b35'; c.beginPath(); c.moveTo(px - 8, py + 5); c.lineTo(px, py - 13); c.lineTo(px + 8, py + 5); c.fill(); c.fillStyle = snow ? '#e9f0ee' : '#5b8a48'; c.beginPath(); c.moveTo(px - 8, py + 5); c.lineTo(px, py - 13); c.lineTo(px, py + 5); c.fill(); } });
    return cv.toDataURL('image/jpeg', 0.86);
  }
  function css() {
    if (document.getElementById('wr-css')) return; var e = document.createElement('style'); e.id = 'wr-css';
    e.textContent = '.wr{position:fixed;inset:0;z-index:8640;display:grid;grid-template-columns:minmax(0,1fr) 320px;grid-template-rows:auto minmax(0,1fr);background:#17120d;font:15px/1.55 "Microsoft JhengHei",sans-serif;color:#f4ead6}.wr *{box-sizing:border-box}.wr-top{grid-column:1/3;display:flex;gap:4px 14px;flex-wrap:wrap;align-items:center;padding:8px 14px;background:linear-gradient(#3a2c1c,#221910);border-bottom:2px solid #8d6d34}.wr-top>b{font-size:17px;color:#ffe3a0}.wr-bar{height:14px;background:#b8331f;border-radius:7px;overflow:hidden;flex:1;min-width:110px;border:1px solid #000}.wr-bar b{display:block;height:100%;background:linear-gradient(#5aa9f5,#1f5fae);transition:width .4s}' +
      '.wr-sc{min-width:0;min-height:0;overflow:auto;display:flex;scrollbar-width:none;background:#0f0c09 center/cover}.wr-sc::-webkit-scrollbar{display:none}.wr-bd{position:relative;flex:none;margin:auto;user-select:none;-webkit-user-select:none}.wr-bg,.wr-cv{position:absolute;left:0;width:100%;pointer-events:none}.wr-c{position:absolute;border:1px solid #00000018;text-align:center}.wr-c.mv{background:#3a9bff4d;border:1px solid #b9dcffb0;cursor:pointer}.wr-c.at{background:#ff3a2466;border:2px solid #ffd0b8;cursor:pointer}' +
      '.wr-g{position:absolute;transform:translate(-50%,0);background:#1d140ce0;color:#ffe9b0;border:1.5px solid #a9843f;border-radius:5px;padding:0 7px 2px;font-size:12px;line-height:1.35;text-align:center;min-width:62px;z-index:3}.wr-g.can{border-color:#ffe04a;box-shadow:0 0 10px #ffd23a;cursor:pointer}.wr-gt{position:absolute;width:52px;height:56px;margin:-38px 0 0 -26px;border:2px solid #ffe04a;border-radius:6px;background:#ffd23a33;box-shadow:0 0 12px #ffd23a;cursor:pointer;z-index:2}.wr-g.br{color:#ff9a86}.wr-g div{height:4px;background:#000a;border-radius:2px;overflow:hidden}.wr-g div i{display:block;height:100%;background:#f0a020}' +
      '.wr-p{display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0;overflow:auto;padding:10px 12px;background:linear-gradient(#2c2218,#1c1510);border-left:2px solid #8d6d34}.wr-pp h3{margin:0 0 4px;color:#ffd98a;font-size:18px}.wr-pp+.wr-pp{border-top:1px solid #8d6d3480;padding-top:8px}.wr button,#wr-cl button{font:15px "Microsoft JhengHei",sans-serif;padding:7px 11px;margin:2px;border-radius:5px;border:1px solid #a9843f;background:linear-gradient(#54432e,#33281b);color:#f8eed8;cursor:pointer}.wr button:disabled,#wr-cl button:disabled{opacity:.4;cursor:default}.wr button.on{background:linear-gradient(#d6a43c,#9a6a1c);color:#201303}.wr button.go,#wr-cl button.go{background:linear-gradient(#a83a26,#6a1a10);border-color:#e0a850}.wr-lg{height:150px;flex:none;overflow:auto;font-size:14px;color:#e4d8c0}.wr-ls{font-size:14px}.wr-ls img{vertical-align:middle;margin-right:2px}.wr-ls .p{color:#8ec4ff}.wr-ls .e{color:#ff9c88}' +
      '#wr-cl{position:fixed;inset:0;background:#0009;display:flex;align-items:center;justify-content:center;z-index:8700}#wr-cl .wr-pp{max-width:640px;width:92vw;max-height:88vh;overflow:auto;font-size:16px;background:#2a2017;color:#f4ead6;border:2px solid #a9843f;border-radius:10px;padding:14px 18px}' +
      '@media(max-width:820px),(max-aspect-ratio:1/1){.wr{grid-template-columns:100%;grid-template-rows:auto minmax(0,1fr) auto}.wr-top{grid-column:1;padding:5px 8px;font-size:13px;gap:2px 9px}.wr-top>b{font-size:15px}.wr-p{border-left:0;border-top:2px solid #8d6d34;height:272px;padding:7px 10px}.wr-lg{height:90px}}';
    document.head.appendChild(e);
  }
  /* 部隊畫在一張透明畫布上：位置會慢慢走過去，交戰時有動作。HTML 每次重畫，畫布的動畫靠這個迴圈接著走 */
  var LOOP = 0;
  function spot(u, x, y) { u.gx = x; u.gy = y; if (u.dx == null) { u.dx = x; u.dy = y; } }
  function paintU(c, k) {
    var t = now(), dt = Math.min(0.05, t - (B.lt || t)), L = V7Look, U = units().filter(seen), W0 = B.kind === 'field' ? W * CS : 640; B.lt = t;
    U.forEach(function (u) { var ax = u.gx - u.dx, ay = u.gy - u.dy, d = Math.hypot(ax, ay), v = Math.max(170, d * 4) * dt; u.mvn = d > 1; if (d <= v || B.fast) { u.dx = u.gx; u.dy = u.gy; } else { u.dx += ax / d * v; u.dy += ay / d * v; } if (Math.abs(ax) > 2) u.fc = ax > 0 ? 1 : -1; else if (u.act && u.act.d && u.act.d.dx != null && Math.abs(u.act.d.dx - u.dx) > 4 && t - u.act.t < 1) u.fc = u.act.d.dx > u.dx ? 1 : -1; if (!u.fc) u.fc = (u.team === B.atk) ? 1 : -1; });
    if (B.kind === 'field') { if (B.back) ['p', 'e'].forEach(function (s) { var b = B.back[s]; if (!U.some(function (u) { return u.x === b.x && u.y === b.y; })) L.text(c, b.cut ? '退路被截' : s === 'p' ? '我軍退路' : '敵軍退路', b.x * CS + 25, b.y * CS + 9, 9, b.cut ? '#ff8a70' : '#ffe9b0'); }); (B.keys || []).forEach(function (q) { var x = q.x * CS + 25, y = q.y * CS + 28, o = q.t ? q.t === 'p' ? ['#3f8bea', '#17407f'] : ['#ea5a45', '#7d1c12'] : ['#b5a88c', '#6d6350']; c.strokeStyle = o[0]; c.lineWidth = 2; c.fillStyle = o[0] + '44'; c.beginPath(); c.ellipse(x, y, 23, 14, 0, 0, 7); c.fill(); c.stroke(); L.flag(c, x - 12, y + 4, 40, o, 1); L.text(c, q.n, x, y + 13, 10, '#ffe9b0'); }); }
    else B.gates.forEach(function (g) { if (g.hp > 0) return; var x = g.x / 100 * 640, y = g.y / 100 * 430; c.fillStyle = '#100a06'; c.fillRect(x - 11, y - 9, 22, 19); c.fillStyle = 'rgba(214,190,130,.55)'; c.beginPath(); c.moveTo(x - 7, y + 10); c.lineTo(x - 3, y - 2); c.lineTo(x + 3, y - 2); c.lineTo(x + 7, y + 10); c.fill(); c.strokeStyle = '#6b4526'; c.lineWidth = 3; for (var i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x - 13 + i * 6, y + 13); c.lineTo(x - 8 + i * 5, y + 8 + (i % 2) * 6); c.stroke(); } });
    U.sort(function (a, b) { return a.dy - b.dy; }).forEach(function (u) {
      var a = u.act && t - u.act.t < 0.75 ? u.act : null, X = u.dx + (u.pop && t - u.pop.t < 0.25 ? Math.sin(t * 70) * 1.6 : 0), Y = u.dy, sh = T[u.type].ship, hv = /騎馬|大筒/.test(u.type), n = sh ? cl(Math.ceil(u.sol / 260), 1, 2) : cl(Math.ceil(u.sol / (hv ? 200 : 110)), 1, hv ? 3 : 6), i; c.save(); if (u.st.hide) c.globalAlpha = 0.5;
      c.fillStyle = u.team === 'p' ? 'rgba(60,140,240,.24)' : 'rgba(235,70,50,.24)'; c.beginPath(); c.ellipse(X, Y + 14, 24, 11, 0, 0, 7); c.fill(); if (B.cur === u && !B.over) { c.strokeStyle = '#ffd84a'; c.lineWidth = 2.4; c.setLineDash([6, 4]); c.lineDashOffset = -t * 14; c.beginPath(); c.ellipse(X, Y + 14, 25, 12, 0, 0, 7); c.stroke(); c.setLineDash([]); }
      var o = { x: X, y: Y, n: n, t: t, type: u.type, team: u.team, face: u.fc, mv: u.mvn, eng: a && a.how === 'hit', shoot: a && a.how === 'shot', cn: B.cn, id: u.no || 0, mon: L.monOf(B.o, u.team) }; if (u.cart) L.cart(c, o); else if (sh) { c.translate(X, Y + 8); c.scale(0.66, 0.66); o.x = o.y = 0; L.fleet(c, o); } else L.squad(c, o); c.restore();
      if (a) { var q = (t - a.t) / 0.75; if (a.how === 'hit') { c.strokeStyle = 'rgba(255,248,215,' + (1 - q) + ')'; c.lineWidth = 3 * (1 - q); c.beginPath(); c.arc(X + u.fc * 12, Y, 10 + q * 13, u.fc > 0 ? -1 : 2.1, u.fc > 0 ? 1 : 4.2); c.stroke(); } else { var D = a.d && a.d.dx != null ? a.d : { dx: X, dy: Y - 60 }; if (T[u.type].gun) { for (i = 0; i < 4; i++) { var z = cl(q * 1.4 - i * 0.12, 0, 1), sx = X + u.fc * 18, sy = Y - 6 + i * 5; if (z > 0 && z < 0.3) { c.fillStyle = 'rgba(255,205,90,' + (1 - z * 3) + ')'; c.beginPath(); c.arc(sx, sy, 6, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,244,200,.9)'; c.lineWidth = 1; c.beginPath(); c.moveTo(sx, sy); c.lineTo(D.dx, D.dy); c.stroke(); } if (z > 0) { c.fillStyle = 'rgba(236,234,226,' + 0.55 * (1 - z) + ')'; c.beginPath(); c.arc(sx + u.fc * z * 14, sy - z * 14, 3 + z * 10, 0, 7); c.fill(); } } } else for (i = 0; i < 6; i++) { var w = cl(q * 1.3 - i * 0.05, 0, 1), p = function (w) { return [X + (D.dx - X) * w + (i % 3 - 1) * 6, Y - 8 + (D.dy - Y) * w - Math.sin(w * Math.PI) * 30 + (i % 2) * 6]; }, e1 = p(w), e2 = p(Math.max(0, w - 0.08)); if (w >= 1) continue; c.strokeStyle = '#2c1c0c'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(e1[0], e1[1]); c.lineTo(e2[0], e2[1]); c.stroke(); } } }
    });
    if (window.V7Fxb && !B.fast) U.forEach(function (u) { var a = u.act; if (!a) return; var gun = T[u.type].gun, sh = a.how === 'shot', kd = sh ? (/大筒/.test(u.type) ? 'cannon' : gun ? 'volley' : 'arrowrain') : a.d ? (/騎馬/.test(u.type) ? 'charge' : /槍/.test(u.type) ? 'thrust' : 'slash') : 'gate', q = (t - a.t) / V7Fxb.dur[kd], D = a.d && a.d.dx != null ? a.d : null; if (q < 0 || q > 1) return; var rain = kd === 'arrowrain' && D; V7Fxb.draw(c, kd, rain ? D.dx : u.dx + (sh ? 0 : u.fc * 16), rain ? D.dy : u.dy - 4, 0.5, q, Math.floor(a.t * 1000) % 99991, { dir: u.fc, tx: D ? D.dx : undefined, ty: D ? D.dy : undefined }); });
    U.forEach(function (u) { // 名牌
      var x = u.dx - 24, y = u.dy + 22, P = u.team === 'p', b = u.st.confuse ? '亂' : u.st.taunt ? '怒' : u.st.craze ? '狂' : u.st.fort ? '守' : ''; c.fillStyle = 'rgba(16,10,5,.8)'; c.fillRect(x, y, 48, 14); c.strokeStyle = P ? '#5fa8f5' : '#f0705c'; c.lineWidth = 1; c.strokeRect(x, y, 48, 14); c.font = 'bold ' + (k < 1.35 ? 9.6 : 8.6) + 'px "Microsoft JhengHei",sans-serif'; c.textAlign = 'left'; c.fillStyle = u.lead ? '#ffe04a' : '#fff4dc'; c.fillText((u.lead ? '★' : '') + (String(u.n).length > 3 ? String(u.n).slice(-2) : u.n), x + 2, y + 8.4, k < 1.35 ? 44 : 28); if (k >= 1.35) { c.textAlign = 'right'; c.fillStyle = '#ffdf8a'; c.fillText(u.sol, x + 46, y + 8.4, 18); } c.fillStyle = '#000b'; c.fillRect(x + 2, y + 9.6, 44, 3.6); c.fillStyle = P ? '#58b0ff' : '#ff6f58'; c.fillRect(x + 2, y + 9.6, 44 * cl(u.sol / u.max, 0, 1), 2.1); c.fillStyle = '#ffd046'; c.fillRect(x + 2, y + 11.9, 44 * cl(u.mor / 100, 0, 1), 1.3);
      if (b) L.text(c, b, u.dx + 19, u.dy - 17, 13, b === '守' ? '#9ad0ff' : '#dba6ff'); if (u.pop && t - u.pop.t < 1.1) { var q = (t - u.pop.t) / 1.1; c.globalAlpha = Math.min(1, (1 - q) * 2); L.text(c, '−' + u.pop.n, u.dx, u.dy - 14 - q * 18, 16, '#ffb09a'); c.globalAlpha = 1; }
    });
    (B.gates || []).forEach(function (g) { var q = (t - (g.hitT || -9)) / 0.8; if (B.kind === 'castle' && q < 1) for (var i = 0; i < 7; i++) { c.fillStyle = 'rgba(226,206,160,' + 0.6 * (1 - q) + ')'; c.beginPath(); c.arc(g.x / 100 * 640 + (i - 3) * 6 * (1 + q), g.y / 100 * 430 - q * 14 + i % 2 * 5, 4 + q * 9, 0, 7); c.fill(); } });
    if (B.wx === '雨' || B.wx === '雪') { var H0 = B.kind === 'field' ? H * CS : 430; c.strokeStyle = 'rgba(210,228,245,.45)'; c.fillStyle = 'rgba(255,255,255,.85)'; for (var i = 0; i < 80; i++) { var sn = B.wx === '雪', x = (i * 97 + t * (sn ? 14 : 60)) % W0, y = (i * 61 + t * (sn ? 40 : 420)) % H0; c.beginPath(); if (sn) { c.arc(x, y, 1.4, 0, 7); c.fill(); } else { c.moveTo(x, y); c.lineTo(x - 3, y + 12); c.stroke(); } } }
    var sc = box.querySelector('.wr-sc'), vx = sc ? cl(sc.scrollLeft / k, 0, W0) : 0, vw = sc ? Math.min(W0, sc.clientWidth / k) : W0; if (B.cut && !B.fast) { var q = (t - B.cut.t) / 1.1; if (q >= 1) B.cut = null; else L.banner(c, vx, vw, 24, { u: B.cut.u, n: B.cut.n, k: q }); }
    if (B.over) L.text(c, B.over === 'win' ? '勝 利' : B.over === 'peace' ? '議 和' : '敗 退', vx + vw / 2, 215, 58, B.over === 'win' ? '#ffe27a' : '#d8dce8');
  }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function loop() { var cv = document.getElementById('wr-cv'); if (!B || !cv) { LOOP = 0; return; } var c = cv.getContext('2d'), z = cv.width / cv.dataset.w; c.setTransform(z, 0, 0, z, 0, 26 * z); c.clearRect(0, -30, 760, 540); paintU(c, +cv.dataset.k || 1); LOOP = requestAnimationFrame(loop); }
  function fitB() { // 依可用空間放大戰場；手機可以左右捲
    var sc = box.querySelector('.wr-sc'), bd = box.querySelector('.wr-bd'), cv = document.getElementById('wr-cv'); if (!sc || !bd) return 1; var w = B.kind === 'field' ? W * CS : 640, h = (B.kind === 'field' ? H * CS : 430) + 26, a = sc.clientWidth, b = sc.clientHeight, nar = innerWidth <= 820 || innerWidth <= innerHeight, k = nar ? Math.max(a / w, Math.min(b / h, 1.5)) : Math.min(a / w, b / h); bd.style.zoom = k; cv.dataset.k = k; cv.dataset.w = w; var d = cl(k * Math.min(2, devicePixelRatio || 1), 1, 2.6); cv.width = Math.round(w * d); cv.height = Math.round(h * d); return k;
  }
  function board(w, h, inner) { return '<div class="wr-sc"><div class="wr-bd" style="width:' + w + 'px;height:' + (h + 26) + 'px"><img class="wr-bg" src="' + B.pic + '" alt="" style="top:26px;height:' + h + 'px"><div style="position:absolute;left:0;top:26px;width:' + w + 'px;height:' + h + 'px">' + inner + '</div><canvas class="wr-cv" id="wr-cv" style="top:0;height:' + (h + 26) + 'px"></canvas></div></div>'; }
  function rings() { var n = B.gates.length; return n === 2 ? [[14, 14, 72, 66], [34, 12, 32, 28]] : n === 4 ? [[8, 10, 78, 76], [24, 16, 48, 44], [36, 14, 28, 20]] : [[5, 8, 84, 82], [16, 12, 62, 60], [27, 14, 46, 38], [40, 13, 24, 17]]; }
  function paintCastle() { var k = '../assets/wm2/' + (B.cn ? 'cn_main' : 'jp_main') + '.webp'; if (!V7Look.im(k)) { var me = B, n = 0, tm = setInterval(function () { if (B !== me || ++n > 60) clearInterval(tm); else if (V7Look.im(k)) { clearInterval(tm); B.pic = null; draw(); } }, 150); } return V7Look.keep(rings(), B.gates, { wx: B.wx, cn: B.cn }).toDataURL('image/jpeg', 0.9); }
  var FN = '<svg viewBox="0 0 50 50" style="width:100%;height:100%"><path d="M8 44V10M18 46V8M28 44V10M38 46V8M3 18H46M3 34H46" stroke="#6b4320" stroke-width="4" stroke-linecap="round"/></svg>';
  function seen(u) { return !(u.st.hide && u.team === 'e'); }
  function fieldHtml() {
    var u = B.cur, my = u && u.team === 'p' && !B.busy && !B.over && !B.npc, mv = {}, h = '', x, y; if (my && B.mode === 'move' && !u.moved) reach(u).forEach(function (c) { mv[c[0] + ',' + c[1]] = 'mv'; }); if (my) atkList(u).forEach(function (d) { mv[d.x + ',' + d.y] = 'at'; }); if (my && B.mode === 'atk') Object.keys(B.fence).forEach(function (k) { var p = k.split(','); if (Math.abs(p[0] - u.x) + Math.abs(p[1] - u.y) === 1) mv[k] = 'at'; });
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var c = B.map[y][x]; h += '<div class="wr-c ' + (mv[x + ',' + y] || '') + '" data-x="' + x + '" data-y="' + y + '" title="' + TR[c][0] + '：移動 ' + TR[c][1] + '，攻防 ' + Math.round(TR[c][2] * 100) + '%" style="left:' + x * CS + 'px;top:' + y * CS + 'px;width:' + CS + 'px;height:' + CS + 'px'+ '">' + (fence(x, y) ? FN : (B.trap[x + ',' + y] || {}).team === 'p' ? '<i style="font:700 15px/44px serif;color:#7a1f1f;opacity:.75">坑</i>' : '') + '</div>'; }
    if (B.o.cart) { var gx = cartGoal(); h += '<div style="position:absolute;left:' + gx * CS + 'px;top:0;width:' + CS + 'px;height:100%;background:#f2c14e33;outline:2px dashed #f2c14e;pointer-events:none"></div>'; }
    units().forEach(function (v) { spot(v, v.x * CS + 25, v.y * CS + 14); });
    return board(W * CS, H * CS, h);
  }
  function castleHtml() {
    if (!B.pic) B.pic = paintCastle(); var h = '';
    var u = B.cur, my = u && u.team === 'p' && !B.busy && !B.over && !B.npc, mv = my ? avail(u).map(function (g) { return g.i; }) : [];
    B.gates.forEach(function (g) { var can = my && B.mode === 'gmove' && mv.indexOf(g.i) >= 0 && g.i !== u.at; if (can) h += '<div class="wr-gt" data-g="' + g.i + '" style="left:' + g.x + '%;top:' + g.y + '%"></div>'; h += '<div class="wr-g' + (can ? ' can' : '') + (g.hp <= 0 ? ' br' : '') + '" data-g="' + g.i + '" style="left:' + g.x + '%;top:calc(' + g.y + '% - ' + (g.nin ? 62 : 14) + 'px);transform:translate(' + (g.nin ? -50 : -142) + '%,0)">' + g.n + (g.hp <= 0 ? '（破）' : g.open ? '' : '') + '<div><i style="width:' + g.hp / g.max * 100 + '%"></i></div></div>'; });
    var cnt = {}; units().forEach(function (v) { var g = B.gates[v.at], out = v.team === B.atk, k = v.at + (out ? 'o' : 'i'), i = cnt[k] = (cnt[k] || 0) + 1, sx = g.x / 100 * 640, sy = g.y / 100 * 430, sideG = g.nin; spot(v, sideG ? sx + (out ? 52 : -52) : sx + (i - 1 - (Math.min(4, units().filter(function (w) { return w.at === v.at && (w.team === B.atk) === out; }).length) - 1) / 2) * 50, Math.min(393, sideG ? sy - 40 + i * 46 : sy + (out ? 48 : -52))); });
    return board(640, 430, h);
  }
  function atkList(u) { if (B.kind !== 'field') return []; if (B.mode === 'card') return targets(u, B.card); if (B.mode === 'shot') return canShoot(u) ? foesOf(u).filter(function (d) { return dist(u, d) <= rngOf(u) && !(d.st.hide && dist(u, d) > 1); }) : []; return foesOf(u).filter(function (d) { return dist(u, d) === 1 && (B.mode === 'atk' || B.mode === 'move'); }); }
  function canShoot(u) { return T[u.type].s > 0 && !gwet(u); }
  function draw() {
    if (!B || !box || B.o.auto) return; if (B.fast && B.npc && B.kind === 'castle' && B.round % 3 && !B.over) return; var u = B.cur, my = u && u.team === 'p' && !B.busy && !B.over && !B.npc && !u.st.confuse, ccl = document.getElementById('wr-cl'), a = sum('p'), b = sum('e');
    var h = '<div class="wr"><div class="wr-top"><b>' + esc(B.name) + '</b><span>第 ' + B.round + (B.kind === 'castle' ? ' 日' : ' 回合') + '</span><span>' + STY[B.wx] + B.wx + (wet() ? '（鐵砲、火攻不能用）' : '') + '</span>' + (B.kind === 'field' ? '<span title="順風的射擊與火攻較強，逆風較弱">風 <b>' + WD[B.wind][2] + '</b></span>' + (B.keys && B.keys.length ? '<span title="每處攻擊 +5%、每回合全軍士氣 +2">要所 我 ' + keyN('p') + '・敵 ' + keyN('e') + '</span>' : '') + V7Jin.tag() : '') + (B.kind === 'castle' ? '<span>軍糧 我 ' + dayLeft('p') + ' 日</span>' : '') + '<span>我 ' + a + '</span><div class="wr-bar"><b style="width:' + (B.kind === 'castle' ? bar() * 100 : a / Math.max(1, a + b) * 100) + '%"></b></div><span>敵 ' + b + '</span>' + (B.say ? '<div style="flex-basis:100%;background:#000a;border-radius:6px;padding:3px 8px;color:#ffe27a;font-weight:700">' + esc(B.say) + '</div>' : '') + (B.npc && !B.fin ? '<button id="wr-back">收回指揮</button><button id="wr-ff">' + (B.fast ? '一步步看' : '快轉') + '</button>' : '') + '</div>' + (B.kind === 'field' ? fieldHtml() : castleHtml()) + '<div class="wr-p"><div class="wr-pp">' + (B.fin ? '<h3>' + (B.over === 'win' ? '勝利' : B.over === 'peace' ? '議和' : '敗退') + '</h3><button class="go" id="wr-end">' + (B.over === 'win' ? '收兵' : '離開戰場') + '</button>' : u ? info(u, my) + (B.kind === 'field' && my && !B.o.own && u.team === 'p' ? V7Jin.pickHtml(B.u.filter(function (x) { return x.team === 'p' && x.lead && live(x); })[0], B.round, '回合') : '') : '') + '</div><div class="wr-pp wr-lg" id="wr-lg">' + B.log.slice(-22).map(esc).join('<br>') + '</div><div class="wr-pp wr-ls">' + B.u.filter(function (v) { return live(v) && seen(v); }).map(function (v) { var tk = (B.cn ? 'cn' : '') + v.type; return '<div class="' + v.team + '">' + (V7Troop.D[tk] ? V7Troop.html(tk, v.team, 40) : '') + (v.lead ? '★' : '') + esc(v.n) + '（' + v.type + '）兵 ' + v.sol + '・士氣 ' + Math.round(v.mor) + (v.team === 'p' && v.ai && !B.npc && !B.fin ? ' <button data-k="rc:' + v.id + '">' + POL[v.pol || 'free'][0] + '・收回</button>' : '') + '</div>'; }).join('') + '</div></div></div>';
    var o0 = box.querySelector('.wr-sc'), sl = o0 ? o0.scrollLeft : -1, keep = sl >= 0 && B.scu === u; B.scu = u; box.innerHTML = h; V7Term.fix(box); if (ccl) box.appendChild(ccl); var sc = box.querySelector('.wr-sc'), k = fitB(); sc.style.backgroundImage = 'linear-gradient(#000a,#000a),url(' + B.pic + ')'; sc.scrollLeft = keep ? sl : u ? u.gx * k - sc.clientWidth / 2 : sl < 0 ? (sc.scrollWidth - sc.clientWidth) / 2 : sl; if (!LOOP) LOOP = requestAnimationFrame(loop); var lg = document.getElementById('wr-lg'); lg.scrollTop = 1e5; var e = document.getElementById('wr-end'); if (e) e.onclick = end; var bk = document.getElementById('wr-back'); if (bk) bk.onclick = function () { B.npc = false; B.fast = false; draw(); }; var ff = document.getElementById('wr-ff'); if (ff) ff.onclick = function () { B.fast = !B.fast; draw(); };
    box.querySelectorAll('.wr-c.mv,.wr-c.at').forEach(function (c) { c.onclick = function () { cell(+c.dataset.x, +c.dataset.y); }; }); box.querySelectorAll('[data-g]').forEach(function (g) { g.onclick = function () { if (my && B.mode === 'gmove') { var i = +g.dataset.g; if (i !== u.at && avail(u).some(function (q) { return q.i === i; })) { u.at = i; u.moved = 1; log(u.n + '隊移往' + B.gates[i].n + '。'); done(); } } }; }); box.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () { cmd(b.dataset.k); }; }); box.querySelectorAll('[data-jin]').forEach(function (b) { b.onclick = function () { var le = B.u.filter(function (x) { return x.team === 'p' && x.lead && live(x); })[0]; if (V7Jin.change('p', b.dataset.jin, le, B.round, 3)) { units('p').forEach(function (x) { x.mor = Math.max(1, x.mor - 3); }); log('⚑ 我軍變陣！' + V7Jin.text()); draw(); } }; });
  }
  function info(u, my) {
    var h = '<h3>' + esc(u.n) + '隊' + (u.lead ? '（軍團長）' : '') + '</h3>' + u.type + ' ' + u.sol + '／' + u.max + '　士氣 ' + Math.round(u.mor) + '　特技點 <b>' + u.g + '</b>／' + u.gmax + (B.kind === 'field' ? '<br>移動 ' + (u.st.fix ? 0 : movOf(u)) + '　' + (B.sea ? '海' : TR[B.map[u.y][u.x]][0]) + ' 攻防 ' + Math.round(terr(u) * 100) + '%' : '<br>位置：' + B.gates[u.at].n) + '<br>'; if (!my) return h + '<span style="color:#cdbd9c">' + (u.team === 'e' ? '敵軍行動中…' : '行動中…') + '</span>';
    function bt(k, t, dis, on) { return '<button data-k="' + k + '"' + (dis ? ' disabled' : '') + (on ? ' class="on"' : '') + '>' + t + '</button>'; }
    if (B.kind === 'field') { var sh = canShoot(u) && foesOf(u).some(function (d) { return dist(u, d) <= rngOf(u) && !d.st.hide; }), edge = u.x === 0 || u.x === W - 1 || u.y === 0 || u.y === H - 1; h += (u.moved ? bt('undo', '收回移動') : '<small>點藍格移動，點紅格攻擊。</small><br>') + bt('atk', '攻擊', !foesOf(u).some(function (d) { return dist(u, d) === 1; }) && !nearFence(u), B.mode === 'atk') + bt('shot', T[u.type].gun ? '射擊' : '放箭', !sh, B.mode === 'shot') + (duelFoe(u) ? bt('duel', '向' + esc(duelFoe(u).n) + '單挑') : '') + (B.sea ? '' : bt('fence', '設馬防柵', !fenceSpot(u))) + bt('wait', u.moved ? '待命' : '待命（移動力 +1）') + bt('aiall', '全軍委任') + bt('ai', '委任', 0, B.mode === 'pol') + bt('out', '撤退', !edge); }
    else { var F = foesAt(u.at, 'p'), g = B.gates[u.at]; h += (B.atk === 'p' ? bt('storm', '強襲' + g.n, g.hp <= 0) + (T[u.type].big ? bt('can', '砲擊', gwet(u)) : '') : bt('fort', '死守' + g.n)) + bt('csh', T[u.type].gun ? '射擊' : '放箭', !shotAt(u).length || !canShoot(u)) + (duelFoe(u) ? bt('duel', '向' + esc(duelFoe(u).n) + '單挑') : '') + bt('gmove', '移動', avail(u).length < 2, B.mode === 'gmove') + bt('wait', '待命（回復）') + bt('ai', '委任', 0, B.mode === 'pol') + bt('aiall', '全軍委任') + (B.o.own ? '' : bt('cl', '召開軍議')); if (B.mode === 'gmove') h += '<br><small>點地圖上的城門。</small>'; }
    if (B.mode === 'pol') h += '<div style="margin:5px 0"><b>委任，照哪個方針？</b><br>' + Object.keys(POL).filter(function (k) { return polOk(k, u); }).map(function (k) { return '<button data-k="po:' + k + '" title="' + POL[k][1] + '">' + POL[k][0] + '</button>'; }).join('') + '<br><small>之後每回合自動行動，在下面的部隊名單可以收回或改方針。</small></div>';
    h += '<div style="margin-top:5px"><b>特技</b>' + (chainN(u) > 1 ? '　<b style="color:#ffd046">⚡ 現在使出可連鎖，威力 +' + (chainN(u) - 1) * 20 + '%</b>' : '') + '<br>' + usable(u).map(function (k) { var c = C[k]; return '<button data-k="card:' + k + '"' + (ready(u, k) ? '' : ' disabled') + (B.card === k && B.mode === 'card' ? ' class="on"' : '') + ' title="' + esc(c.d) + '">' + c.n + ' <small>' + c.g + '</small></button>'; }).join('') + '</div>' + (B.mode === 'card' ? '<small>' + C[B.card].d + '。選擇目標。</small>' + (B.kind === 'castle' ? targets(u, B.card).map(function (d, i) { return '<button data-k="tg:' + i + '">' + esc(d.n) + pc(u, d) + '</button>'; }).join('') : targets(u, B.card).map(function (d, i) { return '<button data-k="tg:' + i + '">' + esc(d.n) + pc(u, d) + '</button>'; }).join('')) : ''); if (B.mode === 'csh') h += '<br>目標：' + shotAt(u).map(function (d, i) { return '<button data-k="sh:' + i + '">' + esc(d.n) + ' ' + d.sol + '</button>'; }).join('');
    return h;
  }
  function pc(u, d) { var c = C[B.card]; return c.chk ? '（' + Math.round(rate(u, d, c) * 100) + '%）' : ''; }
  function nearFence(u) { return Object.keys(B.fence).some(function (k) { var p = k.split(','); return Math.abs(p[0] - u.x) + Math.abs(p[1] - u.y) === 1; }); }
  function fenceSpot(u) { if ((B.nf || 0) >= 6) return null; var d = B.role === 'atk' ? 1 : -1, L = [[u.x + d, u.y], [u.x, u.y - 1], [u.x, u.y + 1]]; return L.filter(function (p) { return p[0] >= 0 && p[1] >= 0 && p[0] < W && p[1] < H && !at(p[0], p[1]) && !fence(p[0], p[1]) && !/[wb]/.test(B.map[p[1]][p[0]]); })[0] || null; }
  /* 單挑：旁邊（或同一道城門）的敵將，用個人戰分勝負，一個對手一場只叫陣一次 */
  function duelFoe(u) { if (!window.V7Grid2 || u.cart || u.cid !== 'player' && !G.getCharacterById(u.cid)) return null; return (B.kind === 'castle' ? foesAt(u.at, u.team) : foesOf(u).filter(function (d) { return dist(u, d) === 1; })).filter(function (d) { return !d.cart && !d.st.hide && d.cid !== 'player' && G.getCharacterById(d.cid) && !(B.du || {})[u.id + d.id]; }).sort(function (a, b) { return (b.lead ? 1 : 0) - (a.lead ? 1 : 0) || b.武 - a.武; })[0] || null; }
  function duel(u) {
    var d = duelFoe(u), me = B; if (!d) return; (B.du = B.du || {})[u.id + d.id] = 1; u.acted = 1; B.busy = 1;
    if (Math.random() > clamp(0.55 + (d.武 - u.武) / 90 + (d.武 >= 85 ? 0.15 : 0), 0.2, 0.95)) { d.mor -= 7; log(u.n + '叫陣，' + d.n + '不敢應戰，敵兵議論紛紛。'); done(); return; }
    log('單挑！' + u.n + ' 對 ' + d.n); V7Grid2.startDuel(G, function () { }, { aId: u.cid, bId: d.cid, scene: B.kind === 'castle' ? 'castle' : 'field', done: function (won, flee) {
      if (B !== me) return; if (flee) { u.mor -= 6; log('兩人不分勝負，各自回陣。'); } else { var w = won ? u : d, l = won ? d : u; l.mor = Math.max(1, l.mor - (l.lead ? 32 : 45)); l.sol = Math.max(1, Math.round(l.sol * 0.88)); w.mor = Math.min(110, w.mor + 14); log('★ ' + w.n + '單挑勝過' + l.n + '，' + l.n + '隊士氣崩落！'); } done(); } });
  }
  function done() { B.busy = 1; draw(); if (B.next) B.next(); }
  function cell(x, y) {
    var u = B.cur, d = at(x, y); if (d && d.team === 'e' && atkList(u).indexOf(d) >= 0) { u.acted = 1; var hid = u.st.hide; if (B.mode === 'card') cast(u, B.card, d); else strike(u, d, B.mode === 'shot' ? 'shot' : 'hit', hid ? 1.6 : 1); delete u.st.hide; done(); return; }
    if (fence(x, y) && B.mode === 'atk') { if ((B.fence[x + ',' + y] -= u.sol * 0.2) <= 0) delete B.fence[x + ',' + y]; log(u.n + '隊砍倒馬防柵。'); u.acted = 1; done(); return; }
    var c = B.mode === 'move' && !u.moved && (x !== u.x || y !== u.y) && reach(u).filter(function (c) { return c[0] === x && c[1] === y; })[0]; if (c) { step(u, c); u.moved = 1; B.mode = 'move'; if (u.fell || !live(u)) { u.fell = 0; done(); return; } draw(); }
  }
  function cmd(k) {
    var u = B.cur, a = k.split(':'); if (a[0] === 'rc') { B.u.forEach(function (v) { if (v.id === a[1]) { v.ai = 0; v.pol = null; log(v.n + '隊下回合起由你指揮。'); } }); draw(); return; } if (!u || B.busy) return;
    if (k === 'duel') { duel(u); return; }
    if (k === 'undo') { u.x = u.x0; u.y = u.y0; u.moved = 0; B.mode = 'move'; draw(); } else if (k === 'atk' || k === 'shot' || k === 'gmove' || k === 'csh') { B.mode = B.mode === k ? 'move' : k; draw(); }
    else if (k === 'wait') { if (B.kind === 'castle') { u.g = Math.min(u.gmax, u.g + 1); u.mor = Math.min(110, u.mor + 5); } log(u.n + '隊待命。'); done(); } else if (k === 'fence') { var p = fenceSpot(u); B.fence[p[0] + ',' + p[1]] = 80; B.nf = (B.nf || 0) + 1; u.acted = 1; log(u.n + '隊立起馬防柵。'); done(); }
    else if (k === 'aiall') { units('p').forEach(function (x) { x.ai = 1; x.pol = x.pol || 'free'; }); cmd('po:free'); } // v8.44 一次全部交給部下
    else if (k === 'ai') { B.mode = B.mode === 'pol' ? 'move' : 'pol'; draw(); }
    else if (a[0] === 'po') { u.ai = 1; u.pol = a[1]; B.mode = 'move'; log(u.n + '隊：' + POL[a[1]][0] + '。'); B.busy = 1; var n0 = B.ln || 0, x1 = u.x, y1 = u.y; say('▶ ' + tagOf(u) + ' 行動', 600).then(function () { if (B) return B.kind === 'field' ? aiField(u) : aiCastle(u); }).then(function () { if (B) return say(tagOf(u) + '：' + (news(n0) || (u.x !== x1 || u.y !== y1 ? '移動完畢' : '原地待命')), 1100); }).then(function () { if (B) { B.say = ''; done(); } }); } else if (k === 'out') { u.gone = 1; log(u.n + '隊撤離戰場。'); if (u.lead) { B.leadOut = 'p'; B.quit = 1; } done(); }
    else if (k === 'storm') { u.acted = 1; gateHit(u, B.gates[u.at], 1); done(); } else if (k === 'can') { u.acted = 1; cannon(u); done(); } else if (k === 'fort') { u.acted = 1; u.st.fort = 1; log(u.n + '隊死守' + B.gates[u.at].n + '。'); done(); } else if (a[0] === 'sh') { u.acted = 1; var sd = shotAt(u)[+a[1]]; strike(u, sd, 'shot', sd.at === u.at ? 1 : 0.6, { noback: 1 }); done(); } else if (k === 'cl') council();
    else if (a[0] === 'card') { var c = C[a[1]]; if (c.t === 'self' || c.t === 'all' || c.t === 'gate' || c.t === 'foes') { cast(u, a[1], c.t === 'gate' ? B.gates[u.at] : null); if (c.again) { B.mode = 'move'; u.x0 = u.x; u.y0 = u.y; draw(); return; } u.acted = 1; done(); } else { B.mode = 'card'; B.card = a[1]; draw(); } }
    else if (a[0] === 'tg') { u.acted = 1; cast(u, B.card, targets(u, B.card)[+a[1]]); delete u.st.hide; done(); }
  }
  function ground(o) { // 給即時會戰用：同一套地形、部隊能力與底圖
    B = { kind: 'field', role: o.role, o: o, log: [], u: [], fence: {}, trap: {}, wx: o.wx || weather(), wind: 0 }; B.sea = o.kind === 'field' && o.ter === '海'; B.map = B.sea ? seaMap() : o.town ? townMap() : genMap(o.ter); if (o.kind === 'castle') B.map = B.map.map(function (r) { return r.map(function (c) { return /[wb]/.test(c) ? 'p' : c; }); }); var u = o.mine.map(function (m, i) { return mk(m, 'p', i); }).concat(o.en.map(function (m, i) { m.type = m.type || o.typeOf(m.cid); return mk(m, 'e', i); })); B.u = u; place('p', o.role === 'atk' ? 0 : W - 1); place('e', o.role === 'atk' ? W - 1 : 0); keysInit(); var r = { map: B.map, wx: B.wx, u: u, keys: o.kind === 'castle' ? [] : B.keys || [], src: null }; if (o.kind === 'castle') { B.keys = []; B.town = 0; } if (o.box && !window.V7Look) r.src = paint(); B = null; return r;
  }
  function unit(o, m, team, i) { B = { kind: 'field', role: o.role, o: o, log: [], u: [], map: [], fence: {}, trap: {}, wx: '晴', wind: 0 }; m.type = m.type || o.typeOf(m.cid); var u = mk(m, team, i); B = null; u.lead = false; return u; }
  window.V7War = { bind: function (g) { G = g; }, game: function () { return G; }, chr: function (id) { return G.getCharacterById(id); }, battle: battle, T: T, ground: ground, unit: unit, TERM: TERM, talkLv: function () { return (G.state.skills || {}).交涉 || 0; }, gold: function () { return function (n) { if (n) G.state.gold += n; return G.state.gold; }; }, get busy() { return !!B || !!(window.V7RtWar && V7RtWar.busy); }, _dbg: { get B() { return B; }, C: C, ready: ready, targets: targets, cast: cast, kill: function () { B = null; }, cmd: cmd, auto: auto, reach: reach } };
})();
