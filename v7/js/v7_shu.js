/* v8.16 諸勢力、文化人來訪、一門初陣（姬武將）。
 * 規則類別對照《信長之野望・革新》的公開介紹（五種諸勢力、協定三年、討伐屈服五年、相鄰兩類互相嫌惡、季節之初文化人來訪、未嫁公主可當武將）；數值、文字、程式自寫。
 * 狀態 flags.shu = { g:{編號:{a:交情, m:到期月, w:'pact'|'sub', f:投靠的別家}}, vM:上次來客的月, hy:上次問過初陣的年 }；初陣的人存在 flags.newb，由 V7Edit 放進名冊。 */
(function () {
  'use strict';
  var G, R, busyQ = 0, msg = '';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function any(L) { return L[rnd(L.length)]; }
  function X() { return V7Nobu._x; }
  function K() { return V7Kuni.K; }
  function q(k) { return K().by[k]; }
  function chr(id) { return G.getCharacterById(id); }
  function nm(id) { return (chr(id) || {}).name || ''; }
  function fn(f) { return (K().fac[f] || {}).n || '地方勢力'; }
  function absM(s) { return s.year * 12 + s.month; }
  function conq(s) { return Object.keys(s.flags.conq || {}).map(Number); }
  function log(t) { G._pushLog(t); }
  function ab(s, k) { return (s.abil || {})[k] || 40; }
  function food(s, n) { var v = s.flags.food == null ? 100 : s.flags.food; s.flags.food = n > 0 ? Math.max(v, Math.min(X().foodMax(s), v + n)) : Math.max(0, v + n); }

  /* ================= 諸勢力 ================= */
  /* 種類：[名, 圖示, 協定的好處, 協定時要的東西] */
  var T = {
    nin: ['忍者眾', '🥷', '家臣謀略成功率 +10%；輸送隊不會遇劫；每月可能擾亂鄰近敵城', { gold: 350 }],
    kok: ['國人眾', '🏹', '築支城快三成；當地防衛力 +200；遺臣較難起事', { food: 300 }],
    ter: ['寺社眾', '🛕', '研發快一成半；當地兵糧 +20%、治安每月 +1', { gold: 250, food: 150 }],
    sho: ['商人眾', '💰', '當地商業收入 +25%', { gold: 450 }],
    sui: ['水軍眾', '⛵', '當地每月兵糧 +40；沿海防衛力 +150', { gold: 250, gun: 15 }]
  };
  var CH = ['nin', 'kok', 'ter', 'sho', 'sui'];
  /* [種類, 名稱, 所在國, 兵數] */
  var L0 = [['nin', '伊賀眾', 3, 520], ['nin', '甲賀眾', 11, 520], ['nin', '風魔黨', 14, 480], ['nin', '軒猿', 24, 420], ['nin', '戶隱眾', 13, 400], ['nin', '世鬼一族', 38, 400], ['nin', '黑脛巾組', 28, 420], ['nin', '山潛者', 5, 420], ['nin', '細作營', 57, 460], ['nin', '黑山眾', 48, 520],
    ['kok', '雜賀眾', 4, 760], ['kok', '三河國人眾', 2, 520], ['kok', '東美濃遠山黨', 1, 500], ['kok', '箕輪眾', 25, 560], ['kok', '最上八楯', 29, 560], ['kok', '備前國人眾', 36, 520], ['kok', '肥後國人眾', 44, 640], ['kok', '土佐七雄', 41, 560], ['kok', '武藏七黨', 26, 560], ['kok', '武陵蠻', 56, 680], ['kok', '南中夷人', 17, 680], ['kok', '涼州羌人', 47, 720], ['kok', '烏桓', 21, 720], ['kok', '丹陽山越', 60, 640],
    ['ter', '石山本願寺', 10, 980], ['ter', '比叡山延曆寺', 8, 760], ['ter', '加賀一向眾', 32, 900], ['ter', '平泉寺', 31, 560], ['ter', '奈良興福寺', 9, 680], ['ter', '英彥山', 7, 560], ['ter', '身延山', 12, 460], ['ter', '鹿島神宮', 27, 460], ['ter', '太平道', 20, 900], ['ter', '五斗米道', 18, 820], ['ter', '白馬寺', 23, 480], ['ter', '瑯琊方士', 50, 460],
    ['sho', '津島眾', 0, 380], ['sho', '堺會合眾', 10, 460], ['sho', '博多年寄', 7, 400], ['sho', '駿府豪商', 15, 380], ['sho', '府內商人眾', 42, 400], ['sho', '敦賀舟座', 31, 380], ['sho', '播磨網干屋', 34, 380], ['sho', '成都錦官', 16, 420], ['sho', '宛市商賈', 53, 420], ['sho', '番禺海商', 62, 420], ['sho', '長安西市', 45, 420],
    ['sui', '村上水軍', 40, 700], ['sui', '九鬼水軍', 3, 560], ['sui', '安宅水軍', 6, 560], ['sui', '三浦水軍', 14, 500], ['sui', '松浦黨', 43, 600], ['sui', '奈佐水軍', 35, 440], ['sui', '錦帆賊', 55, 560], ['sui', '濡須水寨', 58, 600], ['sui', '柴桑水師', 61, 600], ['sui', '遼東船幫', 22, 420]];
  function F(s) { return s.flags.shu || (s.flags.shu = { g: {} }); }
  function st(s, i) { var g = F(s).g; return g[i] || (g[i] = { a: 15 + (i * 17) % 20 }); }
  function hops(k) { return [k].concat(V7Kuni.neighbors(k)); }
  function mine(s, i) { var g = (s.flags.shu || { g: {} }).g[i]; return !!g && !!g.w && g.m > absM(s); }
  function has(s, k, t) { if (!s.flags.shu) return false; var H = hops(k); return L0.some(function (z, i) { return (t === z[0]) && H.indexOf(z[2]) >= 0 && mine(s, i); }); }
  function any1(s, t) { return !!s.flags.shu && L0.some(function (z, i) { return z[0] === t && mine(s, i); }); }
  function def(s, k) { return (has(s, k, 'kok') ? 200 : 0) + (q(k).ter === '沿海' && has(s, k, 'sui') ? 150 : 0); }
  function near(s) { var C = conq(s), o = []; L0.forEach(function (z, i) { if (hops(z[2]).some(function (k) { return C.indexOf(k) >= 0; })) o.push(i); }); return o; }
  function clash(s, i) { // 同一帶裡，相鄰兩類彼此嫌惡；伊賀與甲賀也不和
    var z = L0[i], c = CH.indexOf(z[0]), H = hops(z[2]); return L0.map(function (y, j) { return j; }).filter(function (j) { var y = L0[j]; return j !== i && mine(s, j) && H.indexOf(y[2]) >= 0 && (Math.abs(CH.indexOf(y[0]) - c) === 1 || i + j === 1); })[0];
  }
  function need(i) { return T[L0[i][0]][3]; }
  function needT(i) { var n = need(i); return [n.gold ? n.gold + ' 貫' : '', n.food ? '兵糧 ' + n.food : '', n.gun ? '鐵砲 ' + n.gun : ''].filter(Boolean).join('、'); }
  function pactWhy(s, i) { var g = st(s, i), n = need(i), c = clash(s, i), A = V7Campaign.arms(s); if (c != null) return '你已和' + L0[c][1] + '往來，他們不願同席'; if (g.f != null && g.m > absM(s)) return '他們正替' + fn(g.f) + '辦事'; if (g.a < 50) return '交情要 50'; if (s.gold < (n.gold || 0) || (s.flags.food == null ? 100 : s.flags.food) < (n.food || 0) || A.gun < (n.gun || 0)) return '他們要的東西還沒備齊'; return ''; }
  function from(s, i) { var C = conq(s); return hops(L0[i][2]).filter(function (k) { return C.indexOf(k) >= 0; }).sort(function (a, b) { return X().dom(s, b).t - X().dom(s, a).t; })[0]; }
  function hitWhy(s, i) { var c = clash(s, i), k = from(s, i); if (c != null) return '會惹惱正與你往來的' + L0[c][1]; if (k == null) return '離你的領地太遠'; if (X().dom(s, k).t < 400) return q(k).castle + '兵力要 400（現 ' + X().dom(s, k).t + '）'; if (s.flags.sick) return '病著不能領兵'; return ''; }
  function gift(i) { msg = ''; var t = '', ok = pay(100); if (!ok) return; G.advanceDays(5); var s = G.state, g = st(s, i), n = 7 + Math.round(ab(s, '外交') / 14) + rnd(5); g.a = cl(g.a + n, 0, 100); t = L0[i][1] + '收下禮物，留使者喝了一夜酒。交情 +' + n + '（' + g.a + '）。'; msg = t; log('【諸勢力】' + t); R(); }
  function pay(n) { var s = G.state; if (s.gold < n) return false; s.gold -= n; return true; }
  function pact(i) { var s = G.state; if (pactWhy(s, i)) return; var n = need(i), g = st(s, i), A = V7Campaign.arms(s); s.gold -= n.gold || 0; if (n.food) food(s, -n.food); A.gun -= n.gun || 0; g.w = 'pact'; g.m = absM(s) + 36; delete g.f; msg = '與' + L0[i][1] + '立下誓紙，三年為期。' + T[L0[i][0]][2] + '。'; log('【諸勢力】' + msg); V7Hyojo.toast(L0[i][1] + '願為你效力'); R(); }
  async function hit(i) {
    var s = G.state; if (hitWhy(s, i)) return; var z = L0[i], k = from(s, i), cn = q(z[2]).land === 'cn', A = V7Campaign.arena('討伐' + z[1]), my = Math.min(1000, X().dom(s, k).t - 150), M = X().rets(s).filter(function (m) { return !X().busy(s, m.id) && chr(m.id); }).sort(function (a, b) { return (chr(b.id).統御 || 0) - (chr(a.id).統御 || 0); }).slice(0, 3), one = Math.round(my / (M.length + 1));
    var ty = { nin: ['忍者', '忍者', '足輕'], kok: ['足輕', '鐵砲', '足輕'], ter: ['足輕', '足輕', '鐵砲'], sho: ['足輕', '鐵砲', '足輕'], sui: ['足輕', '足輕', '鐵砲'] }[z[0]].map(function (t) { return cn && t === '鐵砲' ? '足輕' : t; }), im = { nin: '../assets/art2/hero/m_ninja_', kok: '../assets/art2/hero/m_samurai_', ter: '../assets/art2/hero/m_exorcist_', sho: '../assets/art2/hero/m_merchant_', sui: '../assets/art2/hero/m_pirate_' }[z[0]] + (cn ? 'sanguo' : 'sengoku') + '.webp';
    var v = { nin: [68, 66, 80], kok: [66, 76, 48], ter: [70, 68, 74], sho: [56, 54, 72], sui: [70, 74, 60] }[z[0]], en = ['首領', '副頭目', '精銳'].map(function (n, j) { var sol = Math.round(z[3] * [0.42, 0.32, 0.26][j]); return { cid: 'player', n: z[1] + n, img: im, type: ty[j], sol: sol, max: sol, mor: 95, ab: { 統: v[0] - j * 5, 武: v[1] - j * 4, 智: v[2] - j * 5, sk: { 兵法: 40, 忍術: z[0] === 'nin' ? 70 : 10, 砲術: 50 } } }; });
    var r = await V7War.battle({ kind: 'field', k: z[2], ter: q(z[2]).ter === '沿海' ? '平原' : q(z[2]).ter, role: 'atk', own: 0, name: z[1] + '討伐戰', box: A.box, mine: [{ cid: 'player', type: V7Campaign.best('player'), sol: one, max: one, mor: 100 }].concat(M.map(function (m) { return { cid: m.id, type: V7Campaign.best(m.id), sol: one, max: one, mor: 100 }; })), en: en, typeOf: V7Campaign.best, pass: function () {}, aid: function () { return []; }, relief: function () { return []; } }); A.close();
    s = G.state; var left = r.mine.reduce(function (t, m) { return t + m.sol; }, 0), dead = Math.max(0, Math.round((one * (M.length + 1) - left) * 0.7)), D = X().dom(s, k), g = st(s, i); D.t = Math.max(100, D.t - dead); M.forEach(function (m) { X().merit(s, m.id, r.won ? 40 : 10); });
    if (r.won) { g.w = 'sub'; g.m = absM(s) + 60; g.a = Math.max(20, g.a - 15); delete g.f; msg = z[1] + '放下武器，答應聽你差遣五年。折兵 ' + dead + '。'; if (z[0] === 'ter') { var P = X().dip(s); P.infamy = (P.infamy || 0) + 8; msg += '對寺社動刀，惡名 +8。'; } } else { g.a = Math.max(0, g.a - 20); msg = '討伐' + z[1] + '失利，折兵 ' + dead + '，交情 −20。'; }
    log('【諸勢力】' + msg); G.advanceDays(5); R();
  }
  function shuMonth(s) {
    var M = absM(s), C = conq(s), f = F(s), D = X().dip(s); if (!C.length) return; var N = near(s);
    Object.keys(f.g).forEach(function (i) { var g = f.g[i]; if (g.m && g.m <= M) { if (g.w) { log('【諸勢力】' + L0[i][1] + '的約定期滿了，要再談一次。'); if (g.w === 'pact') g.a = Math.max(g.a, 45); else g.a = Math.min(g.a, 30); } delete g.w; delete g.m; delete g.f; } });
    N.forEach(function (i) {
      var g = st(s, i), z = L0[i], nk = hops(z[2]); if (g.w) return; if (g.f == null) { if (Math.random() < 0.012) { var E = nk.map(function (k) { return V7Kuni.owner(s, k); }).filter(function (o) { return o >= 0 && o !== V7Kuni.myFac(s) && !K().fac[o].hide; }); if (E.length) { g.f = any(E); g.m = M + 36; log('【諸勢力】' + z[1] + '收了' + fn(g.f) + '的禮，三年內替他們辦事。'); } } return; }
      if ((D.ally || {})[g.f] || Math.random() > 0.08) return; var T0 = nk.filter(function (k) { return C.indexOf(k) >= 0; }), k = any(T0), d = X().dom(s, k), n; if (!d) return;
      if (z[0] === 'nin' || z[0] === 'sui') { n = 40 + rnd(50); food(s, -n); log('【諸勢力】' + z[1] + '替' + fn(g.f) + '劫了' + q(k).n + '的糧，兵糧 −' + n + '。'); } else if (z[0] === 'kok') { n = 50 + rnd(60); d.t = Math.max(80, d.t - n); log('【諸勢力】' + z[1] + '夜襲' + q(k).castle + '的哨所，兵 −' + n + '。'); } else if (z[0] === 'ter') { d.o = cl(d.o - 7, 0, 100); log('【諸勢力】' + z[1] + '的僧眾在' + q(k).n + '鼓動百姓，治安 −7。'); } else { n = Math.min(s.gold, 60 + rnd(60)); s.gold -= n; log('【諸勢力】' + z[1] + '不讓貨進' + q(k).n + '，少收 ' + n + ' 貫。'); }
    });
    C.forEach(function (k) { if (has(s, k, 'ter')) { var d = X().dom(s, k); d.o = Math.min(100, d.o + 1); } if (has(s, k, 'sui')) food(s, 40); });
    if (any1(s, 'nin') && Math.random() < 0.25) { var E2 = X().foesNear(s).filter(function (k) { return has(s, k, 'nin'); }); if (E2.length) { var e = any(E2); X().weaken(s, e, { mor: 10 }); log('【諸勢力】忍者眾潛進' + q(e).castle + '散布謠言，守軍士氣低落。'); } }
  }

  /* ================= 文化人：季節之初登門 ================= */
  var VI = {
    cha: ['茶人來訪', '一位雲遊的茶人在城下掛單，托人遞來一只空茶盒。「城主若有閒，可借一爐炭火。」', 'tea'],
    sou: ['高僧來訪', '一位高僧帶著兩名弟子進城，說是要去鄰國講經，路過此地。', 'exorcist'],
    kug: ['公卿來訪', '京裡來的公卿下了牛車，先誇了一遍庭園，才慢慢說起近來手頭緊。', 'tea'],
    nan: ['海商來訪', '一船海商卸了貨，把箱子一只只打開擺在廊下，說先請城主挑。', 'merchant']
  };
  function guests(s) { var C = conq(s), o = [], c = function (t) { return X().cnt(s, t); }, up = function (re) { return C.some(function (k) { return re.test(q(k).ter); }); }; if (c('shop') >= 2) o.push('cha'); if (any1(s, 'ter') || C.some(function (k) { return [8, 9, 10, 32, 31, 23, 58].indexOf(k) >= 0; })) o.push('sou'); if (C.indexOf(8) >= 0 || C.indexOf(23) >= 0 || (s.flags.court || {}).r >= 3) o.push('kug'); if (V7Nobu.pol(s, 'nan') || C.some(function (k) { return [5, 7, 10, 42, 43, 60, 62].indexOf(k) >= 0; }) || any1(s, 'sho') && up(/沿海/)) o.push('nan'); return o; }
  function visit(s, t) {
    var v = VI[t], C = conq(s), cn = q(C[0]).land === 'cn', hs = V7House.hs(s), own = hs.tre.concat.apply(hs.tre, X().rets(s).map(function (m) { return m.tre || []; })), P = ['cha1', 'cha2', 'cha3', 'cha5', 'cha7', 'cha10'].filter(function (x) { return own.indexOf(x) < 0; }), tr = t === 'nan' ? (own.indexOf('cha4') < 0 ? 'cha4' : null) : any(P), tz = tr && V7House.tre(tr), pr = tz && Math.round(tz.g * 0.8), foe = X().foesNear(s).map(function (k) { return V7Kuni.owner(s, k); }).filter(function (f) { return f >= 0 && !(((s.flags.truce || {})[f] || 0) > absM(s)); }).sort(function (a, b) { return ((X().dip(s).rel || {})[a] || 0) - ((X().dip(s).rel || {})[b] || 0); })[0], J = X().nb(s).task.filter(function (x) { return x.t === 'ken'; });
    var O = t === 'cha' ? [tz ? ['買下' + tz.n.replace('「', '『').replace('」', '』') + '（' + pr + ' 貫）', 'tre', s.gold < pr] : 0, ['請他主持茶會，招待家臣（120 貫，全員忠誠 +4）', 'tea', s.gold < 120]] : t === 'sou' ? [foe != null ? ['請他出面，與' + fn(foe) + '停戰一年（300 貫）', 'peace', s.gold < 300] : 0, ['請他講經三日（80 貫，全領治安 +6）', 'sutra', s.gold < 80], J.length ? ['借閱典籍（研發提早 20 日）', 'book'] : 0] : t === 'kug' ? [['送上家用（200 貫，公卿交情 +18）', 'court', s.gold < 200], ['請他在御前美言（300 貫，惡名 −15）', 'inf', s.gold < 300]] : [['買大筒三門（420 貫）', 'can', s.gold < 420], cn ? ['買良馬二十匹（160 貫）', 'horse', s.gold < 160] : ['買鐵砲二十挺（240 貫）', 'gun', s.gold < 240], tz ? ['買下' + tz.n.replace('「', '『').replace('」', '』') + '（' + pr + ' 貫）', 'tre', s.gold < pr] : 0];
    O = O.filter(Boolean); O.push(['奉茶送客', 'no']); busyQ = 1; F(s).vM = absM(s);
    V7Roads.ask({ t: v[0], d: v[1], img: '../assets/art2/hero/m_' + v[2] + '_' + (cn ? 'sanguo' : 'sengoku') + '.webp', bg: '../assets/bg/dlg_tea.jpg', o: O }).then(function (a) {
      busyQ = 0; var S = G.state, A = V7Campaign.arms(S), r = '客人喝完茶，道謝離去。', D = X().dip(S), go = function (n) { return pay(n); }; if (a === 'tre' && go(pr)) { V7House.hs(S).tre.push(tr); r = tz.n + '收進了寶庫，可以自己留著，也能賞給家臣。'; } else if (a === 'tea' && go(120)) { X().rets(S).forEach(function (m) { m.loy = Math.min(100, (m.loy || 50) + 4); }); r = '一爐炭、一碗茶，平日不說話的人也聊了起來。家臣忠誠 +4。'; } else if (a === 'peace' && go(300)) { (S.flags.truce = S.flags.truce || {})[foe] = absM(S) + 12; r = '高僧走了一趟' + fn(foe) + '，帶回停戰一年的誓紙。'; } else if (a === 'sutra' && go(80)) { conq(S).forEach(function (k) { var d = X().dom(S, k); d.o = Math.min(100, d.o + 6); }); r = '三日講經，城下連吵架的人都少了。全領治安 +6。'; } else if (a === 'book') { X().nb(S).task.forEach(function (x) { if (x.t === 'ken') x.due -= 20; }); r = '書裡夾著幾張前人的圖紙，工匠們圍著看了一夜。研發提早 20 日。'; } else if (a === 'court' && go(200)) { var c = S.flags.court || (S.flags.court = { a: 0, r: 0 }); c.a = Math.min(100, c.a + 18); r = '公卿笑著收下，說回京後一定多提你的名字。公卿交情 +18。'; } else if (a === 'inf' && go(300)) { D.infamy = Math.max(0, (D.infamy || 0) - 15); r = '御前有人替你說了話。惡名 −15。'; } else if (a === 'can' && go(420)) { A.cannon += 3; r = '三門大筒卸在碼頭，震得棧板直響。'; } else if (a === 'gun' && go(240)) { A.gun += 20; r = '鐵砲二十挺，逐挺試射過，收進武庫。'; } else if (a === 'horse' && go(160)) { A.horse += 20; r = '二十匹良馬牽進廄舍。'; }
      log('【來客】' + r); if (a !== 'no') V7Roads.tell(v[0], r); R();
    }); return 1;
  }

  /* ================= 一門初陣：女兒、族中的姬、元服的兒子，都可以帶兵 ================= */
  var ST = [['馬背上長大，箭射得比家裡的侍衛還準', [66, 82, 52, 40, 42, 60], { 武藝: 62, 弓術: 66, 馬術: 60, 兵法: 40 }], ['自小在帳邊聽人論戰，兵書翻爛了三部', [76, 54, 78, 58, 54, 62], { 兵法: 66, 忍術: 30, 弓術: 40, 武藝: 34 }], ['城裡的帳目與人情，都逃不過她的眼睛', [52, 42, 72, 80, 76, 74], { 算術: 66, 交涉: 64, 禮法: 60, 開墾: 44 }]];
  function newYear(s) { // 正月拜年時，由未嫁的姬或成年的孩子自己開口
    var f = F(s), C = conq(s); if (busyQ || f.hy === s.year || !C.length || X().rets(s).length >= V7Retainers.cap(s)) return 0; var L = [], cn = q(C[0]).land === 'cn';
    (s.flags.kids || []).forEach(function (k, i) { if (V7Ie.age(k) >= 15 && k.ad && !k.cid && k.wed == null && k.way !== 'lord') L.push({ t: 'kid', k: k, sx: k.sx, n: V7Ie.name(k) }); }); if (!cn) V7House.hs(s).hime.forEach(function (g) { L.push({ t: 'hime', g: g, sx: 'f', n: g.n + '姬' }); }); if (!L.length) return 0; f.hy = s.year;
    var z = any(L), S = any(ST), img = z.t === 'kid' ? V7Ie.img(s, z.k) : '../assets/art2/hero/f_samurai_' + (cn ? 'sanguo' : 'sengoku') + '.webp'; busyQ = 1;
    V7Roads.ask({ t: '正月・' + z.n + '請求初陣', d: '拜年的人散了，' + z.n + '還跪在廊下，身上穿著一套連夜改小的胴丸。' + (z.t === 'hime' ? S[0] + '，家中老臣都知道。' : '') + '「不想只在城裡等消息。請讓我帶一隊人。」', img: img, bg: '../assets/bg/dlg_hall.jpg', o: [['准。賜馬一匹、兵一隊（收為武將）', 'yes'], ['再等一年', 'no']] }).then(function (v) {
      busyQ = 0; var s2 = G.state; if (v !== 'yes') { log('【一門】' + z.n + '低頭退下，胴丸沒有收起來。'); return R(); } var AB = ['統御', '武力', '智力', '政治', '外交', '魅力'], a = {}, sk = {}; if (z.t === 'kid') { AB.forEach(function (x, i) { a[x] = V7Ie.val(s2, z.k, i); }); Object.keys(z.k.sk || {}).forEach(function (x) { sk[x] = Math.max(20, z.k.sk[x]); }); } else { AB.forEach(function (x, i) { a[x] = cl(S[1][i] - 6 + rnd(13), 20, 95); }); Object.keys(S[2]).forEach(function (x) { sk[x] = S[2][x] - 6 + rnd(13); }); }
      var id = 'nb_' + absM(s2) + '_' + rnd(1e5), u = { id: id, n: z.n, sx: z.sx, w: cn ? 'cn' : 'jp', pic: img, k: conq(s2)[0], sv: 0, b: s2.year - (z.t === 'kid' ? V7Ie.age(z.k) : 17), ab: a, sk: sk }; (s2.flags.newb = s2.flags.newb || []).push(u); V7Edit.sync(s2); var r = s2.flags.ret || (s2.flags.ret = { list: [], pool: [], poolM: '', offers: [] }); r.list.push({ id: id, loy: 95, kuni: null }); if (z.t === 'kid') { var k2 = (s2.flags.kids || []).filter(function (x) { return x.b === z.k.b && x.n === z.k.n; })[0]; if (k2) { k2.cid = id; k2.way = 'war'; } } else { var h = V7House.hs(s2).hime; h.splice(h.findIndex(function (g) { return g.n === z.g.n; }), 1); }
      var t = z.n + '編入家臣團。統御 ' + a.統御 + '、武力 ' + a.武力 + '、智力 ' + a.智力 + '、政治 ' + a.政治 + '。'; log('【一門】' + t); V7Roads.tell(z.sx === 'f' ? '姬武將登場' : '一門初陣', t, img); R();
    }); return 1;
  }

  function month(s) { shuMonth(s); if (busyQ || !conq(s).length) return; if (s.month === 1 && newYear(s)) return; if (s.month % 3 === 0 && F(s).vM !== absM(s) && Math.random() < 0.45) { var L = guests(s); if (L.length) visit(s, any(L)); } }

  /* ================= 畫面 ================= */
  function btn(a, t, why) { return '<button class="btn-primary" data-shu="' + a + '"' + (why ? ' disabled title="' + esc(why) + '"' : '') + '>' + t + '</button>'; }
  function view(s) {
    var N = near(s), M = absM(s); if (!N.length) return '<p>領地附近沒有可以往來的諸勢力。</p>'; var h = '<p>協定三年，討伐屈服五年。同一帶裡，<b>忍者－國人－寺社－商人－水軍</b>相鄰的兩類互相嫌惡，只能擇一往來。</p>' + (msg ? '<p style="color:#0f7a5a"><b>' + esc(msg) + '</b></p>' : '') + '<div class="nb-g">';
    N.sort(function (a, b) { return (mine(s, b) ? 1 : 0) - (mine(s, a) ? 1 : 0) || CH.indexOf(L0[a][0]) - CH.indexOf(L0[b][0]); }).forEach(function (i) {
      var z = L0[i], t = T[z[0]], g = st(s, i), my = mine(s, i), pw = pactWhy(s, i), hw = hitWhy(s, i), ot = g.f != null && g.m > M; h += '<div class="nb-c' + (my ? ' on' : '') + '"><span style="font-size:24px">' + t[1] + '</span> <b>' + z[1] + '</b>　<small>' + t[0] + '・' + esc(q(z[2]).n) + '・兵 ' + z[3] + '</small><br><small>' + t[2] + '</small><br>' + (my ? '<b style="color:#0f7a5a">' + (g.w === 'pact' ? '協定中' : '已屈服') + '，還有 ' + (g.m - M) + ' 個月</b>' : (ot ? '<b style="color:#a33">替' + esc(fn(g.f)) + '辦事，還有 ' + (g.m - M) + ' 個月</b><br>' : '') + '交情 ' + g.a + '<div class="ax-pg"><i style="width:' + g.a + '%"></i></div>' + btn('gift|' + i, '送禮（100 貫、5 日）', s.gold < 100 ? '錢不夠' : g.a >= 100 ? '交情已滿' : '') + btn('pact|' + i, '訂協定（' + needT(i) + '）', pw) + btn('hit|' + i, '出兵討伐', hw) + (pw ? '<br><small class="kn-no">協定：' + esc(pw) + '</small>' : '') + (hw ? '<br><small class="kn-no">討伐：' + esc(hw) + '</small>' : '')) + '</div>';
    }); return h + '</div>';
  }
  function init(g, r) {
    G = g; R = r; var x = X(), i = x.TAB.map(function (t) { return t[0]; }).indexOf('dip'); x.TAB.splice(i + 1, 0, ['shu', '諸勢力']); x.V.shu = function (s) { return '<div class="kn-t">' + view(s) + '</div>'; };
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-shu]'); if (!b || b.disabled) return; var a = b.dataset.shu.split('|'), n = +a[1]; if (a[0] === 'gift') gift(n); else if (a[0] === 'pact') pact(n); else hit(n); });
    var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function () { var y = am.apply(this, arguments); try { if (K() && this.state && !this.state.ending && this.state.hero) month(this.state); } catch (e) { console.error('v7 shu', e); } return y; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
  }
  window.V7Shu = { init: init, has: has, any: any1, def: def, _dbg: { L0: L0, visit: visit, guests: guests, newYear: newYear, month: shuMonth, st: st, near: near, clash: clash } };
})();
