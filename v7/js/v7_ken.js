/* v8.13 技術研發：八類共通技術（足輕、騎馬、弓弩、鐵砲、兵器、水軍、築城、內政）各三階，加上各家的獨門技術。
 * 規則類別對照《信長之野望・革新》的公開攻略（學舍、適性、固有技術、同盟交換）；名稱取史實用語，數值、文字、程式自寫。
 * 獨門技術只有「原屬該國」的人能研究：看出身的主家，不看現在跟誰。鐵砲只有日本出身的人懂，連弩只有中原出身的人懂。
 * 狀態 flags.ken = { lv:{線:級}, u:{獨門:1}, x:{南蠻:1}, l:{勢力:{lv,u,p:{項目:進度}}}, sw:{勢力:下次可交換的月}, y0:起算年, home:自創主角的原屬 }；進行中的研究放在 flags.nb.task（t:'ken'）。 */
(function () {
  'use strict';
  var G, R, TAG = {}, E = null, ui = { who: {} };
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hash(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973; return h; }
  function chr(id) { return G.getCharacterById(id); }
  function K() { return V7Kuni.K; }
  function X() { return V7Nobu._x; }
  function absM(s) { return s.year * 12 + s.month; }
  function absD(s) { return absM(s) * 30 + (s.flags.travelDays || 0); }
  function fn(f) { return (K().fac[f] || {}).n || '地方勢力'; }
  function lands(s, f) { return K().kuni.filter(function (q) { return V7Kuni.owner(s, q.i) === f; }).length; }

  /* ---------- 技術 ---------- */
  /* 線：[名, 圖示, 適性技藝, 限哪一邊的人, 三階名稱, 每階效果, 說明] */
  var LN = {
    foot: ['足輕', '🔱', '兵法', '', ['長柄槍', '槍衾調練', '備隊編成'], { foot: { a: .05, d: .04 } }, '足輕攻擊 +5%、防禦 +4%'],
    horse: ['騎馬', '🐎', '馬術', '', ['良馬育成', '鞍鐙改良', '騎馬隊編成'], { horse: { a: .06, d: .03 } }, '騎馬攻擊 +6%、防禦 +3%'],
    bow: ['弓術', '🏹', '弓術', '', ['強弓', '黑鐵弓', '火矢'], { foot: { s: .1 }, ninja: { s: .1 } }, '放箭傷害 +10%'],
    gun: ['鐵砲', '🔥', '砲術', 'jp', ['鐵砲量產', '早合', '煙硝自給'], { gun: { s: .08 }, mgun: 3 }, '鐵砲射擊 +8%、每月鐵砲 +3'],
    nu: ['連弩', '🎯', '弓術', 'cn', ['弩機', '蹶張弩', '弩陣'], { foot: { s: .12 }, wall: 3 }, '放箭傷害 +12%、攻城敵牆 −3'],
    siege: ['兵器', '🪵', '鍛冶', '', ['衝車', '井闌', '投石與大筒'], { cannon: { s: .06 }, wall: 7 }, '攻城敵牆 −7、大筒 +6%'],
    ship: ['水軍', '⛵', '水軍', '', ['快船', '樓船', '龍骨'], { ship: { a: .06, s: .06, d: .05 } }, '船隊攻防各 +6%'],
    wall: ['築城', '🏯', '開墾', '', ['石垣', '角櫓', '三層天守'], { def: 90 }, '全領防衛力 +90'],
    farm: ['農政', '🌾', '開墾', '', ['灌溉', '二期作', '治水'], { food: .06 }, '全領兵糧 +6%'],
    coin: ['商政', '🪙', '算術', '', ['度量劃一', '六齋市', '撰錢令'], { gold: .05 }, '全領商業 +5%']
  };
  /* 獨門：[名, 原屬的家, 前提線, 前提階, 效果, 效果說明, 一句話] */
  var UQ = {
    sandan: ['三段擊', '織田家', 'gun', 3, { gun: { s: .22 } }, '鐵砲射擊 +22%', '三列輪放，煙還沒散，第二輪已經瞄好。'],
    ichiya: ['一夜城', '豐臣家', 'wall', 2, { wall: 18, eat: .1 }, '攻城敵牆 −18、出征耗糧 −10%', '木料先在上游鋸好，天一亮，城就在那裡了。'],
    mikawa: ['三河魂', '德川家', 'foot', 3, { foot: { d: .22 }, mor: 4 }, '足輕防禦 +22%、士氣 +4', '窮慣了的人，不知道什麼叫退。'],
    furin: ['風林火山', '武田家', 'horse', 3, { horse: { a: .22, d: .08 } }, '騎馬攻擊 +22%、防禦 +8%', '旗上四行字，每個騎兵都背得出來。'],
    gunshin: ['車懸', '上杉家', 'horse', 2, { horse: { a: .1 }, foot: { a: .12 }, mor: 6 }, '騎馬 +10%、足輕 +12%、士氣 +6', '前隊退下，後隊已經頂上，像輪子一樣停不下來。'],
    sogamae: ['總構', '北條家', 'wall', 3, { def: 380 }, '全領防衛力 +380', '把整座町都圈進城裡，圍多久都不怕。'],
    kana: ['海道檢地', '今川家', 'farm', 2, { food: .12, gold: .08 }, '兵糧 +12%、商業 +8%', '田有多大，簿子上就寫多大，誰也賴不掉。'],
    yoichi: ['與一之弓', '足利幕府', 'bow', 3, { foot: { s: .4 } }, '放箭傷害 +40%', '扇子在浪頭上晃，箭已經離弦。'],
    gusoku: ['一領具足', '長宗我部家', 'foot', 3, { cap: 600, men: 40, foot: { a: .06 } }, '兵力上限 +600、每月兵力 +40、足輕 +6%', '田埂上插著槍，槍上掛著草鞋和飯。'],
    ensha: ['遠射', '雜賀眾', 'gun', 2, { gun: { s: .18 } }, '鐵砲射擊 +18%', '他們說，看得見就打得中。'],
    tsuri: ['釣野伏', '島津家', 'gun', 1, { foot: { a: .14, d: .06 }, gun: { s: .1 }, mor: 4 }, '足輕 +14%、鐵砲 +10%、士氣 +4', '中間那一隊退得很狼狽。狼狽是練過的。'],
    kuni: ['國崩', '大友家', 'siege', 3, { cannon: { s: .3 }, wall: 14 }, '大筒 +30%、攻城敵牆 −14', '南蠻人說這東西叫砲，豐後人說它能崩掉一個國。'],
    horoku: ['焙烙火矢', '毛利家|村上水軍|小早川家', 'ship', 3, { ship: { a: .1, s: .24 } }, '船隊攻擊 +10%、射擊 +24%', '陶罐裡裝的不是味噌。'],
    tekko: ['鐵甲船', '九鬼水軍', 'ship', 3, { ship: { d: .28, s: .1 } }, '船隊防禦 +28%、射擊 +10%', '船身包鐵，火罐砸上去只留下一塊黑。'],
    maru: ['真田丸', '真田家', 'wall', 3, { def: 260, mor: 3 }, '全領防衛力 +260、士氣 +3', '城牆外再伸出一隻手，專等人來撞。'],
    ryuki: ['龍騎兵', '伊達家', 'gun', 2, { horse: { a: .1 }, gun: { s: .12 }, mhorse: 6 }, '騎馬 +10%、鐵砲 +12%、每月軍馬 +6', '馬不停，火繩也不停。'],
    ikko: ['講組', '本願寺', 'foot', 1, { men: 60, mor: 8 }, '每月兵力 +60、士氣 +8', '一村一講，鐘聲一響，全都到齊。'],
    tatara: ['玉鋼踏鞴', '尼子家', 'siege', 1, { foot: { a: .12 }, horse: { a: .06 } }, '足輕 +12%、騎馬 +6%', '三天三夜不能停火，出來的鋼才肯聽話。'],
    ayumi: ['濠渠普請', '龍造寺家', 'farm', 2, { food: .1, def: 160 }, '兵糧 +10%、防衛力 +160', '水路既能養田，也能擋人。'],
    kinzan: ['羽州金山', '佐竹家|最上家|蘆名家', 'coin', 2, { gold: .14 }, '商業 +14%', '山裡的東西，挖出來才算數。'],
    kokujin: ['越前奉行眾', '朝倉家|淺井家|六角家', 'coin', 1, { gold: .08, food: .06, mor: 2 }, '商業 +8%、兵糧 +6%、士氣 +2', '規矩寫成十七條，貼在每座倉庫門口。'],
    tonden: ['屯田制', '魏', 'farm', 2, { food: .2, men: 30 }, '兵糧 +20%、每月兵力 +30', '不打仗的時候，兵就是農夫。'],
    kohyo: ['虎豹騎', '魏', 'horse', 3, { horse: { a: .24, d: .06 } }, '騎馬攻擊 +24%、防禦 +6%', '百人將才夠格在裡面當一個小卒。'],
    renno: ['元戎連弩', '蜀', 'nu', 2, { foot: { s: .4 } }, '放箭傷害 +40%', '一弩十矢俱發，隘口前沒有人站得住。'],
    mokugyu: ['木牛流馬', '蜀', 'siege', 2, { eat: .25 }, '出征耗糧 −25%', '不吃草，不喊累，就是下坡要小心。'],
    kasen: ['火船', '吳', 'ship', 2, { ship: { a: .12, s: .22 } }, '船隊攻擊 +12%、射擊 +22%', '東南風一起，江面就亮了。'],
    tanyo: ['丹陽精兵', '吳', 'foot', 2, { foot: { a: .16, d: .08 } }, '足輕攻擊 +16%、防禦 +8%', '山裡長大的孩子，爬城牆像爬樹。'],
    seiryo: ['西涼鐵騎', '群雄', 'horse', 2, { horse: { a: .16, d: .12 } }, '騎馬攻擊 +16%、防禦 +12%', '人和馬都披著鐵，雪地裡遠遠就聽得見。'],
    kinei: ['禁軍操典', '漢', 'foot', 1, { mor: 6, foot: { d: .08 } }, '士氣 +6、足輕防禦 +8%', '宮裡的規矩，搬到校場上一樣管用。'],
    taiping: ['太平符水', '黃巾', 'farm', 1, { men: 70, mor: 6 }, '每月兵力 +70、士氣 +6', '喝下去有沒有用不知道，來的人是真的多。'],
    toko: ['藤甲', '南蠻', 'foot', 1, { foot: { d: .2 } }, '足輕防禦 +20%', '桐油浸過九遍，刀砍上去會彈開。']
  };
  /* 南蠻技術：[名, 效果, 說明, 錢, 商館要的交情, 前提線, 前提階, 一句話] */
  var NB = {
    saddle: ['西洋馬具', { horse: { d: .06 } }, '騎馬防禦 +6%', 300, 50, '', 0, '鞍上多了一個角，腳下多了一對鐵環。'],
    lens: ['遠眼鏡', { foot: { s: .06 }, gun: { s: .06 }, mor: 2 }, '放箭與鐵砲 +6%、士氣 +2', 350, 80, '', 0, '對面旗上破了幾個洞，都數得出來。'],
    press: ['活字印書', { gold: .04 }, '研發日數 −12%、商業 +4%', 400, 100, 'coin', 1, '一天印的字，比三個抄經僧一年寫的還多。'],
    sail: ['南蠻帆', { ship: { a: .06, s: .06, d: .06 } }, '船隊攻防各 +6%', 450, 120, 'ship', 1, '逆著風，船居然也能往前走。'],
    star: ['稜堡', { def: 160 }, '全領防衛力 +160', 600, 150, 'wall', 2, '牆角像星星一樣伸出去，沒有一處是死角。'],
    culv: ['紅夷大砲', { cannon: { s: .16 }, wall: 6 }, '大筒 +16%、攻城敵牆 −6', 700, 200, 'siege', 2, '試放那天，三里外的狗都不叫了。']
  };
  /* 南蠻船每季想收的貨：[名, 認哪些特產] */
  var WANT = [['布帛', /絹|織|綾|錦|繡|紈|絣|布|友禪|木棉|藍|苧|象牙/], ['陶瓷', /燒|瓷|陶/], ['工藝', /刀|漆|塗|象嵌|勾玉|杓|冶|石|紙|墨/], ['金鐵', /金|鐵|砲|馬|皮/], ['茶酒與藥', /茶|酒|藥|參|糖|柑|橘|香|米/]];
  var NEED = [null, { g: 150, d: 60, l: 1, k: 1 }, { g: 320, d: 100, l: 2, k: 2 }, { g: 650, d: 150, l: 4, k: 3 }], UN = { g: 900, d: 200, l: 5, k: 3 };
  var ALIAS = { 織田: '織田家', 豐臣: '豐臣家', 羽柴家: '豐臣家', 德川: '德川家', 松平家: '德川家', 井伊家: '德川家', 真田: '真田家', 長尾家: '上杉家', 足利家: '足利幕府', 幕府: '足利幕府', 九鬼: '九鬼水軍', 大友: '大友家', 立花家: '大友家', 立花: '大友家', 龍造寺: '龍造寺家', 鍋島: '龍造寺家', 大三島: '村上水軍', 前田家: '織田家', 明智: '織田家', 淺井: '淺井家', 黑田家: '豐臣家', 黑田: '豐臣家', 能島: '村上水軍', 吉川家: '毛利家' };
  function norm(n) { return ALIAS[n] || n; }

  /* ---------- 原屬：出身的主家。看原本的頭銜，再看最早出仕的那一家 ---------- */
  function homes(id) {
    var s = G.state, c, o = []; if (id === 'player') { id = V7Hero.cid(); if (!id || !chr(id)) { var h = F(s).home; return h ? [h] : []; } } c = chr(id); if (!c) return o;
    if (c.world === '三國') return [c.勢力 || '群雄']; var t = V7Era.tag0(id) || TAG[id] || c.tag || '', L = V7Era.D && V7Era.D.life[id];
    String(t).split('/')[0].split('・').forEach(function (n) { n = norm(n); if (/家$|幕府$|水軍$|眾$|本願寺/.test(n) && o.indexOf(n) < 0) o.push(n); });
    if (L && L.a.length) { var a = L.a.filter(function (x) { return x[1]; })[0]; if (a && o.indexOf(norm(a[1])) < 0) o.push(norm(a[1])); } return o;
  }
  function oldName(n) { var y = G.state.year; return n === '上杉家' && y < 1561 ? '長尾家' : n === '德川家' && y < 1567 ? '松平家' : n === '豐臣家' && y < 1585 ? '羽柴家' : n; }
  function side(id) { if (id === 'player') { var h = V7Hero.cid() && chr(V7Hero.cid()); if (h) return h.world === '三國' ? 'cn' : 'jp'; return G.state.world === '三國' || (G.state.hero || {}).world === '三國' ? 'cn' : 'jp'; } return (chr(id) || {}).world === '三國' ? 'cn' : 'jp'; }
  function own(id, u) { var H = homes(id); return UQ[u][1].split('|').some(function (n) { return H.indexOf(n) >= 0; }); }
  function ownT(u) { return UQ[u][1].split('|').join('、'); }
  function sideT(w) { return w === 'cn' ? '中原' : '日本'; }
  function sk(id, k) { var s = G.state, t = id === 'player' ? s.skills || {} : (chr(id) || {}).技藝熟練 || {}; if (k === '水軍') return Math.max(t.水軍 || 0, Math.round((ab(id, '統御') + ab(id, '智力')) / 2.6)); if (k === '鍛冶' || k === '開墾') return Math.max(t[k] || 0, Math.round(ab(id, k === '開墾' ? '政治' : '智力') * 0.72)); return Math.max(t[k] || 0, 0); }
  function ab(id, k) { return id === 'player' ? (G.state.abil || {})[k] || 40 : (chr(id) || {})[k] || 40; }
  function apt(id, k) { return cl(Math.floor(sk(id, k) / 20), 0, 4); }
  function aptN(n) { return ['—', 'C', 'B', 'A', 'S'][n]; }

  /* ---------- 狀態 ---------- */
  function F(s) { var f = s.flags; if (!f.ken) f.ken = { lv: {}, u: {}, x: {}, l: {}, sw: {}, y0: s.year }; return f.ken; }
  function mine(s) { return Object.keys(s.flags.conq || {}).length > 0; }
  function L(s, f) { var o = F(s).l; return o[f] || (o[f] = { lv: {}, u: {}, p: {} }); }
  function facSide(s, f) { return f === 6 || f === 7 || f === 8 ? 'cn' : 'jp'; }
  function facName(f) { var x = K().fac[f] || {}; return norm(x.al || x.n); }
  /* 別家的技術：領國越多、年代越晚，底子越好；獨門要先有那個底子 */
  function lvOf(s, f, l) { if (f === -1) return F(s).lv[l] || 0; if (LN[l][3] && LN[l][3] !== facSide(s, f)) return 0; var n = lands(s, f); return cl(Math.floor(n / 4 + (V7Era.on(s) ? (s.year - 1545) / 14 : 0.6) + hash(f + l) % 100 / 100) + ((F(s).l[f] || {}).lv || {})[l] || 0, 0, 3); }
  function hasU(s, f, u) { if (f === -1) return !!F(s).u[u]; if (((F(s).l[f] || {}).u || {})[u]) return true; return UQ[u][1].split('|').indexOf(facName(f)) >= 0 && (lands(s, f) >= 4 || s.year - F(s).y0 >= 3 + hash(u) % 8); }
  function add(o, e, m) { Object.keys(e).forEach(function (k) { if (typeof e[k] === 'object') { o[k] = o[k] || {}; Object.keys(e[k]).forEach(function (j) { o[k][j] = (o[k][j] || 0) + e[k][j] * m; }); } else o[k] = (o[k] || 0) + e[k] * m; }); }
  function eff(s, f) { var o = {}; if (f == null || f < -1 || f >= 0 && !K().fac[f]) return o; Object.keys(LN).forEach(function (l) { var n = lvOf(s, f, l); if (n) add(o, LN[l][5], n); }); Object.keys(UQ).forEach(function (u) { if (hasU(s, f, u)) add(o, UQ[u][4], 1); }); if (f === -1) Object.keys(F(s).x).forEach(function (x) { add(o, NB[x][1], 1); }); return o; }
  var memo = {}; function get(s, k) { if (!mine(s)) return 0; var n = JSON.stringify([F(s).lv, F(s).u, F(s).x]); if (memo.n !== n) memo = { n: n, e: eff(s, -1) }; return memo.e[k] || 0; } // 自己領地的加成

  /* ---------- 戰鬥加成：開打時記下雙方，戰鬥程式每次算傷害都來問 ---------- */
  function begin(o) { var s = G.state; E = null; if (!K() || !o || o.foe != null && o.foe < -1) return; var a = V7Kuni.myFac(s); E = { p: eff(s, a), e: eff(s, o.foe) }; }
  var TY = { 足輕: ['foot'], 騎馬: ['horse'], 鐵砲: ['gun'], 大筒: ['cannon'], 騎馬鐵砲: ['horse', 'gun'], 忍者: ['ninja'], 關船: ['ship'], 安宅船: ['ship'], 鐵甲船: ['ship'] };
  function mul(team, type, k) { var e = E && E[team], v = 0; if (!e) return 1; (TY[type] || []).forEach(function (t) { if (e[t]) v += e[t][k] || 0; }); return 1 + v; }

  /* ---------- 研究 ---------- */
  function acad(s) { return X().conq(s).reduce(function (t, k) { return t + X().ca(s, k).f.reduce(function (n, x) { return n + (x.t === 'gaku' ? x.lv : 0); }, 0); }, 0); }
  function jobs(s) { return s.flags.nb ? s.flags.nb.task.filter(function (t) { return t.t === 'ken'; }) : []; }
  function slots(s) { return cl(1 + Math.floor(acad(s) / 4), 1, 3); }
  function spec(s, f, id) { // 這一項的門檻：k 適性、l 學舍、g 錢、d 日
    if (UQ[id]) { var u = UQ[id]; return { id: id, u: 1, n: u[0], ln: u[2], sk: LN[u[2]][2], g: UN.g, d: UN.d, l: UN.l, k: UN.k, got: hasU(s, f, id), pre: lvOf(s, f, u[2]) >= u[3] ? '' : '要先有「' + LN[u[2]][4][u[3] - 1] + '」' }; }
    var n = lvOf(s, f, id) + 1, q = NEED[Math.min(3, n)]; return { id: id, n: LN[id][4][Math.min(3, n) - 1], lv: n, ln: id, sk: LN[id][2], g: q.g, d: q.d, l: q.l, k: q.k, got: n > 3, pre: '' };
  }
  function fit(s, S, id) { // 這個人能不能主持；回傳不能的理由
    if (S.u && !own(id, S.id)) return '不是' + ownT(S.id) + '出身'; var w = LN[S.ln][3]; if (!S.u && w && side(id) !== w) return '不是' + sideT(w) + '出身'; if (apt(id, S.sk) < S.k) return S.sk + '適性不到 ' + aptN(S.k); return '';
  }
  function staff(s) { return ['player'].concat(X().rets(s).filter(function (m) { return !m.job && chr(m.id); }).map(function (m) { return m.id; })); }
  function idle(s, id) { return id === 'player' ? !jobs(s).some(function (t) { return t.lead === 'player'; }) : !X().busy(s, id); }
  function can(s, S) { return staff(s).filter(function (id) { return idle(s, id) && !fit(s, S, id); }).sort(function (a, b) { return sk(b, S.sk) + ab(b, '智力') - sk(a, S.sk) - ab(a, '智力'); }); }
  function help(s, S, lead) { return staff(s).filter(function (id) { return id !== lead && id !== 'player' && idle(s, id) && (!S.u || own(id, S.id)) && apt(id, S.sk) >= 1; }).slice(0, 2); }
  function days(s, S, lead) { return Math.max(20, Math.round(S.d * (1.35 - (sk(lead, S.sk) + ab(lead, '智力')) / 300) * (1 - help(s, S, lead).length * 0.1) * (1 - Math.min(0.3, acad(s) * 0.03)) * (V7Shu.any(s, 'ter') ? 0.85 : 1) * (F(s).x.press ? 0.88 : 1))); }
  function why(s, S) { var J = jobs(s); if (S.got) return '已完成'; if (J.some(function (t) { return t.id === S.id; })) return '研究中'; if (S.pre) return S.pre; if (acad(s) < S.l) return '學舍合計要 ' + S.l + ' 級（現在 ' + acad(s) + '）'; if (!can(s, S).length) return S.u ? '要有' + ownT(S.id) + '出身、' + S.sk + ' ' + aptN(S.k) + ' 的人' : '要有' + (LN[S.ln][3] ? sideT(LN[S.ln][3]) + '出身、' : '') + S.sk + ' ' + aptN(S.k) + ' 的人'; if (J.length >= slots(s)) return '人手都在忙（同時最多 ' + slots(s) + ' 項）'; if (s.gold < S.g) return '錢不夠（' + S.g + ' 貫）'; return ''; }
  function start(s, id, lead) {
    var S = spec(s, -1, id); if (why(s, S)) return; var C = can(s, S); if (C.indexOf(lead) < 0) lead = C[0]; var H = help(s, S, lead), d = days(s, S, lead); s.gold -= S.g;
    X().nb(s).task.push({ t: 'ken', id: id, lead: lead, who: lead === 'player' ? null : lead, with: H, due: absD(s) + d, len: d });
    G._pushLog('【研發】' + nm(lead) + (H.length ? '帶著' + H.map(nm).join('、') : '') + '進學舍研究「' + S.n + '」，約 ' + d + ' 日。'); V7Hyojo.toast('開始研究「' + S.n + '」');
  }
  function nm(id) { return id === 'player' ? V7Hero.name() : (chr(id) || {}).name || '？'; }
  function done(s, t) {
    var f = F(s), S = spec(s, -1, t.id); if (S.got) return; if (S.u) f.u[t.id] = 1; else f.lv[t.id] = (f.lv[t.id] || 0) + 1; [t.who].concat(t.with || []).forEach(function (id) { if (id) X().merit(s, id, S.u ? 120 : 30 + S.lv * 20); }); if (t.lead === 'player') s.skills[S.sk] = Math.min(100, (s.skills[S.sk] || 0) + (S.u ? 6 : 3));
    G._pushLog('【研發】' + nm(t.lead || t.who) + '研成「' + S.n + '」：' + (S.u ? UQ[t.id][5] : LN[t.id][6]) + '。'); V7Hyojo.toast((S.u ? '獨門技術「' : '技術「') + S.n + '」研成！');
    if (S.u) { s.stats.名望 = Math.min(100, s.stats.名望 + 3); G.addFeat({ id: 'ken_' + t.id, name: S.n, path: '武士', summary: ownT(t.id) + '的獨門技術在你手上成形。' + UQ[t.id][6] }); setTimeout(function () { V7Roads.tell(S.n, UQ[t.id][6] + '（' + UQ[t.id][5] + '）', t.lead === 'player' ? V7Hero.img() : V7Axis.face(t.lead)); }, 50); }
  }

  /* ---------- 在主家的學舍幫忙 ---------- */
  function aid(s, id) {
    var f = V7Kuni.myFac(s), S = spec(s, f, id), o = L(s, f); if (S.got || S.pre || fit(s, S, 'player')) return; o.p[id] = (o.p[id] || 0) + Math.round((14 + (sk('player', S.sk) + ab('player', '智力')) / 7) / (S.u ? 2 : (S.lv + 1) / 2)); V7Axis.T.spend(10); s = G.state; o = L(s, f); s.skills[S.sk] = Math.min(100, (s.skills[S.sk] || 0) + 1);
    if (o.p[id] < 100) { V7Hyojo.addMerit(s, 8, '在學舍研究「' + S.n + '」'); V7Hyojo.toast('「' + S.n + '」進度 ' + o.p[id] + '%'); return; }
    delete o.p[id]; if (S.u) o.u[id] = 1; else o.lv[id] = (o.lv[id] || 0) + 1; V7Hyojo.addMerit(s, S.u ? 160 : 40 + S.lv * 25, '替主家研成「' + S.n + '」'); s.stats.名望 = Math.min(100, s.stats.名望 + (S.u ? 3 : 1)); G._pushLog('【研發】' + fn(f) + '的學舍研成「' + S.n + '」，' + V7Hero.name() + '出力最多。'); V7Hyojo.toast('主家研成「' + S.n + '」！');
  }
  /* ---------- 同盟交換、南蠻傳授 ---------- */
  function swapL(s, f) { var give = [], take = []; Object.keys(LN).forEach(function (l) { var a = F(s).lv[l] || 0, b = lvOf(s, f, l); if (a > b) give.push(l); else if (b > a) take.push(l); }); return { give: give, take: take }; }
  function swap(s, f, l) { var W = swapL(s, f); if (W.take.indexOf(l) < 0 || !W.give.length || (F(s).sw[f] || 0) > absM(s)) return; F(s).lv[l] = (F(s).lv[l] || 0) + 1; var g = W.give[0], o = L(s, f); o.lv[g] = (o.lv[g] || 0) + 1; F(s).sw[f] = absM(s) + 6; var r = X().dip(s).rel; r[f] = cl((r[f] || 0) + 4, -100, 100); G._pushLog('【研發】與' + fn(f) + '交換技術：得到「' + LN[l][4][F(s).lv[l] - 1] + '」，教給對方「' + LN[g][0] + '」。'); V7Hyojo.toast('得到「' + LN[l][4][F(s).lv[l] - 1] + '」'); }
  function south(s) { return X().conq(s).some(function (k) { return [42, 43, 5, 39, 44].indexOf(k) >= 0; }) || V7Nobu.pol(s, 'nan') > 0; }

  function qt(s) { return s.year * 4 + Math.floor((s.month - 1) / 3); }
  function wantN(s) { return WANT[hash('nb' + qt(s)) % WANT.length]; }
  function sail(s) { return V7Era.on(s) && s.year < 1543 ? 0 : 1; }
  function goods(s, k) { var g = String(K().by[k].sp || '').split('、'), w = wantN(s), hit = g.filter(function (x) { return w[1].test(x); })[0], tl = (s.flags.toku || {})[k] || 0; return { n: hit || g[0], w: !!hit, p: 12 + tl * 6 + (hit ? 10 : 0), g: 45 + tl * 35 + (hit ? 40 : 0) }; }
  function sold(s, k) { return ((F(s).ns || {})[k] || 0) === qt(s); }
  function sell(s, k) { if (!south(s) || !sail(s) || sold(s, k) || s.gold < 50 || X().conq(s).indexOf(k) < 0) return 0; var o = goods(s, k), f = F(s); s.gold += o.g - 50; (f.ns = f.ns || {})[k] = qt(s); f.np = (f.np || 0) + o.p; G._pushLog('【南蠻船】' + K().by[k].n + '的' + o.n + '裝上船，進帳 ' + o.g + ' 貫，商館交情 +' + o.p + '。'); return 1; }
  function nbWhy(s, x) { var n = NB[x]; return n[5] && lvOf(s, -1, n[5]) < n[6] ? '要先有「' + LN[n[5]][4][n[6] - 1] + '」' : (F(s).np || 0) < n[4] ? '商館交情要 ' + n[4] : s.gold < n[3] ? '錢不夠' : ''; }
  function nbView(s) {
    if (!sail(s)) return '<p>海的那一頭還沒有南蠻船來。</p>'; if (!south(s)) return '<p>領地裡有南蠻船靠岸的國（豐後、肥前、薩摩、長門、肥後），或施行「南蠻交易」，才做得成南蠻生意。</p>'; var C = X().conq(s), w = wantN(s), L = C.filter(function (k) { return !sold(s, k); });
    return '<p>商館交情 <b>' + (F(s).np || 0) + '</b>　這一季船長想收 <b>' + w[0] + '</b><br><small>每國每季可以賣一船特產，備貨 50 貫。特產改良過、或正好是船長想要的，交情漲得多。</small></p><p>' + (L.length ? L.slice(0, 8).map(function (k) { var o = goods(s, k); return btn('ship|' + k, K().by[k].n + '的' + o.n + (o.w ? '★' : '') + '（賣 ' + o.g + ' 貫、交情 +' + o.p + '）', s.gold < 50); }).join(' ') + (L.length > 1 ? ' ' + btn('ship|all', '全部裝船（' + L.length + ' 國）', s.gold < 50 * L.length) : '') : '這一季的貨都上船了，下一季再來。') + '</p><div class="nb-g">' +
      Object.keys(NB).map(function (x) { var n = NB[x], y = nbWhy(s, x); return '<div class="nb-c' + (F(s).x[x] ? ' on' : '') + '"><b>' + n[0] + '</b><br><small>' + n[2] + '</small><br>' + (F(s).x[x] ? '<span class="kn-ok">已學會</span>' : btn('nb|' + x, '請商館傳授（' + n[3] + ' 貫）', y) + (y ? '<br><small class="kn-no">' + y + '</small>' : '')) + '</div>'; }).join('') + '</div>';
  }

  /* ---------- 畫面 ---------- */
  function face(id) { var u = id === 'player' ? V7Hero.img() : V7Axis.face(id); return u ? V7Pic.face(u, 46, 46, { cls: 'nb-pf' }) : '<span class="nb-fc">' + esc(nm(id).slice(0, 1)) + '</span>'; }
  function star(n) { return '<span class="kn-s">' + '●'.repeat(n) + '○'.repeat(3 - n) + '</span>'; }
  function btn(a, t, dis) { return '<button class="btn-primary" data-ken="' + a + '"' + (dis ? ' disabled' : '') + '>' + t + '</button>'; }
  function seek(s, u) { // 獨門技術缺人時，告訴玩家去找誰
    var k = LN[UQ[u][2]][2]; return G.data.characters.filter(function (c) { return own(c.id, u) && apt(c.id, k) >= UN.k && !V7Kuni.taken(s, c.id) && V7Kuni.lordFac(c.id) == null; }).sort(function (a, b) { var x = V7Kuni.affil(a) == null, y = V7Kuni.affil(b) == null; return y - x || sk(b.id, k) - sk(a.id, k); }).slice(0, 3).map(function (c) { var f = V7Kuni.affil(c); return c.name + '（' + (f == null ? '在野' : f === -1 ? '你的人' : fn(f)) + '）'; });
  }
  function cell(s, id, mode, f) {
    var S = spec(s, f, id), u = S.u && UQ[id], w, h = '<div class="nb-c kn' + (S.got ? ' on' : '') + (u ? ' uq' : '') + '"><b>' + (u ? '★ ' + u[0] : LN[id][1] + ' ' + LN[id][0]) + '</b> ' + (u ? '<small>' + ownT(id) + '</small>' : star(lvOf(s, f, id))) + '<br><small>' + (u ? u[5] : '每階：' + LN[id][6] + (LN[id][3] ? '。限' + sideT(LN[id][3]) + '出身' : '')) + '</small><br>';
    if (S.got) return h + '<span class="kn-ok">' + (u ? '已研成' : '三階全部研成') + '</span></div>';
    if (!u) h += '下一階：<b>' + S.n + '</b><br>';
    if (mode === 'lord') { w = S.pre || fit(s, S, 'player'); var p = (L(s, f).p || {})[id] || 0; return h + (p ? '<div class="ax-pg"><i style="width:' + p + '%"></i></div>' : '') + btn('aid|' + id, '研究十日' + (p ? '（' + p + '%）' : ''), w) + (w ? '<br><small class="kn-no">' + w + '</small>' : '') + '</div>'; }
    var J = jobs(s).filter(function (t) { return t.id === id; })[0]; if (J) return h + face(J.lead || J.who) + esc(nm(J.lead || J.who)) + '研究中，剩 ' + Math.max(0, J.due - absD(s)) + ' 日<div class="ax-pg"><i style="width:' + cl(100 - (J.due - absD(s)) / J.len * 100, 0, 100) + '%"></i></div></div>';
    w = why(s, S); var C = can(s, S), ld = C.indexOf(ui.who[id]) >= 0 ? ui.who[id] : C[0]; if (C.length && !S.pre) h += face(ld) + '<select data-kenw="' + id + '" aria-label="主持研究的人">' + C.map(function (c) { return '<option value="' + c + '"' + (c === ld ? ' selected' : '') + '>' + esc(nm(c)) + '（' + S.sk + ' ' + aptN(apt(c, S.sk)) + '）</option>'; }).join('') + '</select><br>';
    h += btn('go|' + id, '研究（' + S.g + ' 貫' + (ld ? '、約 ' + days(s, S, ld) + ' 日' : '') + '）', w) + (w ? '<br><small class="kn-no">' + w + '</small>' : ''); if (u && !C.length) { var Z = seek(s, id); if (Z.length) h += '<br><small>可以延攬：' + esc(Z.join('、')) + '</small>'; } return h + '</div>';
  }
  function view(s) {
    var m = mine(s), f = m ? -1 : V7Kuni.myFac(s), h; if (!m && (f == null || f < 0)) return '<p>學舍的門關著。仕官之後可以在主家的學舍幫忙研究；有了自己的領地，就能蓋學舍、派家臣研發。</p>';
    var sd = m ? null : facSide(s, f), Ls = Object.keys(LN).filter(function (l) { return !sd || !LN[l][3] || LN[l][3] === sd; }), H = homes('player');
    h = '<p>' + (m ? '學舍合計 <b>' + acad(s) + '</b> 級　進行中 <b>' + jobs(s).length + '</b>／' + slots(s) + '　貫 <b>' + s.gold + '</b>' : '<b>' + esc(fn(f)) + '</b>的學舍。出一份力，研成了記功勳。') + '<br><small>★ 獨門技術只有<b>原屬該國的人</b>能研究，看出身，不看現在跟誰。' + (H.length ? '你原屬' + esc(H.map(oldName).join('、')) + '。' : '你沒有原屬的國。') + (m ? '學舍在「領國經營・城下設施」興建。' : '') + '</small></p>';
    h += '<h3>共通技術</h3><div class="nb-g">' + Ls.map(function (l) { return cell(s, l, m ? '' : 'lord', f); }).join('') + '</div>';
    var U = Object.keys(UQ), me = facName(f), O = {}; if (m) { staff(s).forEach(function (id) { homes(id).forEach(function (n) { O[n] = 1; }); }); } else O[me] = 1; var A = U.filter(function (u) { return hasU(s, f, u) || UQ[u][1].split('|').some(function (n) { return O[n]; }); }), B = m ? U.filter(function (u) { return A.indexOf(u) < 0; }) : [];
    h += '<h3>獨門技術</h3>' + (A.length ? '<div class="nb-g">' + A.map(function (u) { return cell(s, u, m ? '' : 'lord', f); }).join('') + '</div>' : '<p>' + (m ? '家中還沒有出身各國名門的人。' : '這一家沒有獨門技術。') + '</p>');
    if (B.length) h += '<details' + (ui.all ? ' open' : '') + '><summary data-ken="all">家中沒有原屬的人（' + B.length + ' 項）</summary><div class="nb-g">' + B.map(function (u) { return cell(s, u, '', -1); }).join('') + '</div></details>';
    if (m) {
      var D = X().dip(s), al = Object.keys(D.ally || {}).map(Number).filter(function (x) { return D.ally[x] && lands(s, x); }); h += '<h3>同盟交換</h3>' + (al.length ? al.map(function (x) { var W = swapL(s, x), t = (F(s).sw[x] || 0) - absM(s); return '<div class="nb-c"><b>' + esc(fn(x)) + '</b>　' + (t > 0 ? '剛交換過，' + t + ' 個月後再談' : !W.take.length ? '對方沒有你缺的技術' : !W.give.length ? '你沒有對方想要的技術' : '想學：' + W.take.map(function (l) { return btn('sw|' + x + '|' + l, LN[l][4][F(s).lv[l] || 0]); }).join(' ')) + '</div>'; }).join('') : '<p>和別家同盟後，可以拿共通技術互換。獨門技術不外傳。</p>');
      h += '<h3>南蠻貿易</h3>' + nbView(s);
    }
    return h;
  }
  function draw() { var p = $('ken-panel'); if (p && K() && G.state && G.state.hero) { p.innerHTML = view(G.state); var v = $('sc-view'); if (v && v.classList.contains('scn') && v.contains(p)) room(p); } }
  /* v8.38 學舍：每一門技術是屋裡一件東西，點了才看內容 */
  function room(p) {
    V7Hot.css();
    if (!$('kn-room')) { var c = document.createElement('style'); c.id = 'kn-room'; c.textContent = '.knr{position:absolute;inset:0;display:flex;flex-direction:column}.knr-g{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 6px;align-content:start;justify-items:center;padding-top:8px}.knr-g .hot{position:static;transform:none}.knr-g .hot i{width:62px;height:62px;font-size:32px;font-style:normal}.knr-g .hot b{font-size:14px;white-space:normal}.knr-h{background:#1d140cd9;color:#f4ead6;border-radius:8px;padding:4px 10px;font-size:14px;text-align:center}.knr .hot-sh .nb-c{margin:0}'; document.head.appendChild(c); }
    var w = document.createElement('div'), g = document.createElement('div'), cells = [].slice.call(p.querySelectorAll('.nb-c.kn')), head = p.querySelector('p'), sheets = []; w.className = 'knr'; g.className = 'knr-g';
    var h = document.createElement('div'); h.className = 'knr-h'; h.innerHTML = head ? head.innerHTML.split('<br>')[0] : ''; w.appendChild(h); w.appendChild(g);
    cells.forEach(function (cell, i) { var t = (cell.querySelector('b') || {}).textContent || '', m = t.match(/^(\S+)\s+(.*)$/), ic = m ? m[1] : '★', n = m ? m[2] : t, stars = (cell.querySelector('small') || {}).textContent || '', on = cell.classList.contains('uq'), btn = document.createElement('button'), sh = document.createElement('div');
      btn.className = 'hot'; btn.innerHTML = '<i>' + (ic === '★' && window.V7Ico ? V7Ico.svg('scroll', 40) : ic) + '</i><b>' + n + '</b>' + (!on && /[●○]/.test(stars) ? '<small>' + stars.trim() + '</small>' : ''); g.appendChild(btn);
      sh.className = 'hot-sh' + (p.dataset.open === String(i) ? ' on' : ''); sh.innerHTML = '<button class="hot-x" aria-label="關閉">✕</button>'; sh.appendChild(cell); w.appendChild(sh); sheets.push(sh);
      btn.onclick = function () { p.dataset.open = String(i); sheets.forEach(function (x) { x.classList.toggle('on', x === sh); }); }; sh.querySelector('.hot-x').onclick = function () { p.dataset.open = ''; sh.classList.remove('on'); }; });
    if (!cells.length) return; p.innerHTML = ''; p.appendChild(w);
  }
  function act(a) {
    var s = G.state; a = a.split('|'); if (a[0] === 'all') { ui.all = !ui.all; return; }
    if (a[0] === 'go') start(s, a[1], ui.who[a[1]]); else if (a[0] === 'aid') aid(s, a[1]); else if (a[0] === 'sw') swap(s, +a[1], a[2]);
    else if (a[0] === 'ship') { var g0 = s.gold, p0 = F(s).np || 0, n0 = (a[1] === 'all' ? X().conq(s) : [+a[1]]).reduce(function (t, k) { return t + (sell(s, k) || 0); }, 0); if (n0) V7Hyojo.toast(n0 + ' 船貨出海：' + (s.gold >= g0 ? '+' : '') + (s.gold - g0) + ' 貫、交情 +' + (F(s).np - p0)); }
    else if (a[0] === 'nb') { var n = NB[a[1]]; if (F(s).x[a[1]] || nbWhy(s, a[1]) || !south(s) || !sail(s)) return; s.gold -= n[3]; F(s).np -= n[4]; F(s).x[a[1]] = 1; setTimeout(function () { V7Roads.tell(n[0], n[7] + '（' + n[2] + '）'); }, 50); G._pushLog('【研發】南蠻工匠留下圖紙，學會「' + n[0] + '」：' + n[2] + '。'); V7Hyojo.toast('學會「' + n[0] + '」'); } R();
  }
  /* 第一次有領地：若主角本來就是當主，家裡原有的底子先算進來 */
  function seed(s) {
    var f = F(s); if (!f.home && !V7Hero.cid()) { var c = V7Kuni.myFac(s); if (c != null && c >= 0) f.home = facName(c); } if (f.sd || !mine(s)) return; f.sd = 1; var n = X().conq(s).length, id = V7Hero.cid(), H = homes('player'), sd = side('player');
    if (id && H.length && n >= 1) Object.keys(LN).forEach(function (l) { if (!LN[l][3] || LN[l][3] === sd) f.lv[l] = Math.max(f.lv[l] || 0, cl(Math.floor(n / 4 + (V7Era.on(s) ? (s.year - 1550) / 16 : 0.4) + hash(id + l) % 100 / 100), 0, 2)); });
  }
  function init(g, r) {
    G = g; R = r; var st = document.createElement('style'); st.textContent = '.kn .kn-s{color:#b5541c;letter-spacing:1px}.kn.uq{border-color:#b5541c!important}.kn-ok{color:#1c6b46;font-weight:700}.kn-no{color:#a33}.kn select{max-width:70%}#ken-panel h3,.kn-t h3{margin:12px 0 4px;font-size:16px;color:#7a3b1a}#ken-panel details,.kn-t details{margin-top:8px}#ken-panel summary,.kn-t summary{cursor:pointer;padding:8px 0;font-weight:700}#ken-panel .nb-c,.kn-t .nb-c{line-height:1.6}'; document.head.appendChild(st);
    var ref = $('siege-card'), x = document.createElement('section'); x.className = 'card'; x.id = 'ken-card'; x.style.gridColumn = '1/-1'; x.innerHTML = '<h2>技術研發</h2><div id="ken-panel"></div>'; ref.parentNode.insertBefore(x, ref); (G.data.characters || []).forEach(function (c) { TAG[c.id] = c.tag; });
    var T = X().TAB, i = T.map(function (t) { return t[0]; }).indexOf('pol'); T.splice(i + 1, 0, ['ken', '研發']); X().V.ken = function (s) { return '<div class="kn-t">' + view(s) + '</div>'; };
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-ken]'); if (b && !b.disabled) act(b.dataset.ken); }); document.addEventListener('change', function (e) { var d = e.target.dataset; if (d && d.kenw) { ui.who[d.kenw] = e.target.value; R(); } });
    var prev = window.V7AfterRender; window.V7AfterRender = function () { try { if (K() && G.state && G.state.hero) seed(G.state); } catch (e) { console.error('v7 ken', e); } if (prev) prev.apply(this, arguments); try { draw(); } catch (e) { console.error('v7 ken', e); } };
  }
  window.V7Ken = { init: init, begin: begin, mul: mul, get: get, done: done, eff: eff, homes: homes, facName: facName, _dbg: { F: function () { return F(G.state); }, homes: homes, UQ: UQ, LN: LN, spec: spec, why: why, acad: acad, hasU: hasU, lvOf: lvOf, own: own, get E() { return E; } } };
})();
