/* v7.40 共用的天下資料：領國、勢力、城下武將。各模組都向這裡要同一份 K，換劇本時大家一起換。
 * 劇本：sengoku＝戰國群雄（依史實大名家分領國，武將用 characters.json），oni＝降鬼七家（v7_kuni.json 原有勢力）。
 * 舊存檔沒有 flags.scen，一律視為 oni，版圖不變。 */
(function () {
  'use strict';
  var K = null, P = null, G = null;
  /* 史實大名家：[家名, 顏色, 家主 id, 領國 id…]。織田固定是 0 號；魏蜀吳是 6、7、8 號；其餘從 9 號起。 */
  var HOUSES = [
    ['織田家', '#c9a227', 'sg_001', 0], ['齋藤家', '#7b5ea7', 'sg_119', 1], ['德川家', '#2e7d6b', 'sg_035', 2], ['九鬼水軍', '#3f7fb5', 'sg_111', 3], ['雜賀眾', '#444444', 'sg_130', 4],
    ['島津家', '#8a3b1e', 'sg_096', 5, 44], ['三好家', '#5c7a29', 'sg_112', 6], ['大友家', '#b5487a', 'sg_100', 7, 42], ['足利幕府', '#d8b46a', 'sg_127', 8], ['松永家', '#6b4f3a', 'sg_120', 9],
    ['本願寺', '#e07b39', 'sg_128', 10, 32], ['淺井家', '#4a90a4', 'sg_123', 11], ['武田家', '#b3202a', 'sg_050', 12, 13], ['北條家', '#4169a1', 'sg_082', 14, 26], ['今川家', '#9a6fb0', 'sg_121', 15, 30],
    ['上杉家', '#3a5a8c', 'sg_062', 24, 33], ['真田家', '#d14b3d', 'sg_054', 25], ['佐竹家', '#7f8c3a', 'sg_087', 27], ['伊達家', '#1f3a5f', 'sg_088', 28], ['最上家', '#8d6e63', 'sg_093', 29],
    ['朝倉家', '#a0843c', 'sg_124', 31], ['黑田家', '#2f4f4f', 'sg_025', 34], ['尼子家', '#a65e2e', 'sg_077', 35, 37], ['宇喜多家', '#5f6caf', 'sg_079', 36], ['毛利家', '#c0504d', 'sg_070', 38, 39],
    ['村上水軍', '#1e8a8a', 'sg_110', 40], ['長宗我部家', '#6e9b34', 'sg_107', 41], ['龍造寺家', '#875a7b', 'sg_104', 43]
  ];
  var CASTLE = { 清洲城: 0, 那古野城: 0, 鳴海城: 0, 犬山城: 0, 岐阜城: 1, 稻葉山城: 1, 墨俁城: 1, 吉田城: 2, 岡崎城: 2, 神戶城: 3, 長島城: 3, 鳥羽城: 3, 伊賀之里: 3, 雜賀城: 4, 內城: 5, 飯野城: 5, 祁答院城: 5, 佐土原城: 5, 勝瑞城: 6,
    福岡城: 7, 立花山城: 7, 柳川城: 7, 岩屋城: 7, 小倉城: 7, 聚樂第: 8, 伏見城: 8, 二條御所: 8, 京都: 8, 田邊城: 8, 郡山城: 9, 信貴山城: 9, 大和郡山城: 9, 奈良: 9, 柳生之里: 9, 大坂城: 10, 飯盛山城: 10, 石山本願寺: 10, 堺: 10,
    小谷城: 11, 佐和山城: 11, 宇佐山城: 11, 安土城: 11, 長濱城: 11, 彥根城: 11, 坂本城: 11, 甲府城: 12, 躑躅崎館: 12, 新府城: 12, 上田城: 13, 牧之島城: 13, 海津城: 13, 望月城: 13, 小田原城: 14, 浦賀港: 14, 玉繩城: 14, 伊豆: 14, 江尻城: 15, 駿府城: 15,
    春日山城: 24, 柿崎城: 24, 琵琶島城: 24, 三條城: 24, 坂戶城: 24, 館林城: 25, 沼田城: 25, 箕輪城: 25, 江戶城: 26, 忍城: 26, 大多喜城: 27, 太田城: 27, 鹿島神宮: 27, 仙台城: 28, 白石城: 28, 亘理城: 28, 月之浦港: 28, 三戶城: 28, 弘前城: 28, 米澤城: 29, 山形城: 29, 井伊谷城: 30,
    北之庄城: 31, 敦賀城: 31, 一乘谷城: 31, 金澤城: 32, 富山城: 33, 姬路城: 34, 松江城: 37, 月山富田城: 37, 備中高松城: 36, 岡山城: 36, 吉田郡山城: 38, 廣島城: 38, 三原城: 38, 日野山城: 38, 大三島: 40, 能島城: 40, 岡豐城: 41, 浦戶城: 41, 府內城: 42, 村中城: 43, 佐賀城: 43, 熊本城: 44, 宇土城: 44 };
  /* 家臣依家名歸隊（人在別國的城，仍算自家的人） */
  var CN_LORD = { 6: 'sk_006', 7: 'sk_001', 8: 'sk_007' };
  function load() {
    if (!P) P = Promise.all([fetch('./data/v7_kuni.json?v=768').then(function (r) { return r.json(); }), V7Era.load()]).then(function (a) { var j = a[0];
      K = j; K.by = {}; K.kuni.forEach(function (q) { q.f0 = q.f; K.by[q.i] = q; }); K.fac0 = K.fac.slice(); K.scen = 'oni'; if (G && G.state) apply(G.state); return K;
    });
    return P;
  }
  function apply(s) {
    if (!K || !s) return; var sc = (s.flags && s.flags.scen) || 'oni'; if (K.scen !== sc) build(s, sc); V7Era.sync(s);
  }
  function build(s, sc) {
    K.scen = sc;
    K.fac.length = 0; K.fac0.forEach(function (f) { K.fac.push(f); }); K.kuni.forEach(function (q) { q.f = q.f0; });
    if (V7Era.on(s)) V7Era.build(s, K); else if (sc !== 'sengoku') return; else
    HOUSES.forEach(function (h, i) {
      var c = chr(h[2]), idx = i === 0 ? 0 : 8 + i, ks = h.slice(3);
      K.fac[idx] = { n: h[0], c: h[1], lordId: h[2], lord: c ? c.name : '', per: c ? String(c.tag).split('/').slice(1).join('・') : '', dip: '中立', motto: '' };
      ks.forEach(function (k) { K.by[k].f = idx; });
    });
    [1, 2, 3, 4, 5].forEach(function (i) { K.fac[i] = Object.assign({}, K.fac0[i], { hide: 1 }); });
  }
  function chr(id) { return G ? G.getCharacterById(id) : null; }
  function owner(s, i) { var f = s.flags || {}; if (f.conq && f.conq[i]) return -1; return f.facOv && f.facOv[i] != null ? f.facOv[i] : K.by[i].f; } // -1＝主角自己的領地
  function lordOf(f) { if (!K || !K.fac[f]) return null; var hs = G && G.state && G.state.flags && G.state.flags.hs; if (hs && hs.lord[f]) return hs.lord[f]; if (CN_LORD[f]) return CN_LORD[f]; if (K.fac[f].lordId) return K.fac[f].lordId; return f === 0 ? 'sg_001' : 'lord_' + f; }
  function kuniOf(c) { if (!c) return 0; if (c._k != null) return c._k; if (CASTLE[c.初始據點] != null) return CASTLE[c.初始據點]; if (K) { var q = K.kuni.filter(function (k) { return k.n === c.初始據點; })[0]; if (q) return q.i; } return 0; }
  function heroId(s) { return s && s.hero && s.hero.cid; }
  /* 被斬首的人從名冊移到墓園，之後不會再出現；換存檔或重開時還原 */
  var grave = {};
  function syncDead(s) { var d = s && s.flags ? Object.assign({}, s.flags.dead, V7Era.off(s)) : {}, L = G && G.data && G.data.characters; if (!L) return; Object.keys(grave).forEach(function (id) { if (!d[id]) { L.push(grave[id]); delete grave[id]; } }); Object.keys(d).forEach(function (id) { var i = L.findIndex(function (c) { return c.id === id; }); if (i >= 0) { grave[id] = L[i]; L.splice(i, 1); } }); }
  function taken(s, id) { return id === heroId(s) || (((s.flags || {}).ret || {}).list || []).some(function (m) { return m.id === id; }); }
  function lordFac(id) { for (var i = 0; i < K.fac.length; i++) if (!K.fac[i].hide && lordOf(i) === id) return i; return null; }
  /* 人物的主家：家主本人→自家；三國看勢力欄；戰國看家名；劍豪、商人、茶人等是自由身（null） */
  function affil(c) {
    if (!c) return null; var hv = G && G.state && G.state.flags && G.state.flags.hire; if (hv && hv[c.id] != null && lordFac(c.id) == null) return hv[c.id]; if (c.world !== '三國' && G && G.state && V7Era.on(G.state)) return V7Era.affil(G.state, c); var f = lordFac(c.id); if (f != null) return f; if (c.world === '三國') return { 魏: 6, 蜀: 7, 吳: 8 }[c.勢力] || null;
    if (/劍豪|浪人|茶聖|豪商|名醫|藝能|槍豪|伊賀|大三島/.test(c.tag)) return null; var h = String(c.tag).split('/')[0], i = -1; K.fac.forEach(function (x, n) { if (!x.hide && x.n === h) i = n; });
    return i >= 0 ? i : /豐臣|織田|前田/.test(h) ? 0 : K.by[kuniOf(c)].f;
  }
  /* 一國的守將：住在該國的武將優先，再補同勢力的人 */
  function garrison(s, k, n, foe) { // foe：改找這一家的人（守城時的來犯者）
    if (!K) return []; var land = K.by[k].land, f = foe != null ? foe : owner(s, k), L = G.data.characters.filter(function (c) { return (land === 'cn') === (c.world === '三國') && !taken(s, c.id); });
    function near(c) { var h = kuniOf(c), a = affil(c); return a === f ? (h === k ? 0 : 1) : a == null && h === k ? 1 : a === myFac(s) && a !== f ? 9 : 2; }
    return L.map(function (c) { return [near(c), -((c.統御 || 0) + (c.武力 || 0)), c]; }).filter(function (x) { return x[0] < 9; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).slice(0, n || 5).map(function (x) { return x[2]; });
  }
  /* 一家能上戰場的人：只有這一家的武將；真的沒人，才找住在當地、沒有主家的人，最後由家主自己帶隊。
     別家的武將一律不會出現（v8.21：原本人數不夠時會拿別國的名將來補） */
  function troops(s, k, n, f) {
    if (!K) return []; if (f == null) f = owner(s, k); var all = garrison(s, k, 999, f), L = all.filter(function (c) { return affil(c) === f; }); if (!L.length) L = all.filter(function (c) { return affil(c) == null && kuniOf(c) === k; });
    if (!L.length && f >= 0 && K.fac[f]) { var c = chr(lordOf(f)); if (c && !taken(s, c.id)) L = [c]; } return L.slice(0, n || 5);
  }
  function capital(s, f) { // 本城：家主出身的國若還在手上就用它，否則用第一個領國
    var own = K.kuni.filter(function (q) { return owner(s, q.i) === f; }); if (!own.length) return null;
    var c = chr(lordOf(f)), h = c ? kuniOf(c) : own[0].i; return own.some(function (q) { return q.i === h; }) ? h : own[0].i;
  }
  function neighbors(i) { return K.roads.filter(function (r) { return r[0] === i || r[1] === i; }).map(function (r) { return r[0] === i ? r[1] : r[0]; }).filter(function (j) { return K.by[j]; }); }
  /* 我方勢力：仕官中＝主家（舊存檔預設 0 號），獨立且有領地＝-1，浪人＝null */
  function myFac(s) { var c = s.career; if (c && c.rankLevel >= 1) return c.fac != null ? c.fac : 0; return Object.keys((s.flags || {}).conq || {}).length ? -1 : null; }
  window.V7Kuni = {
    syncDead: syncDead, myFac: myFac, lordFac: lordFac, affil: affil,
    bind: function (game) { G = game; V7Era.attach(game); var _g = Object.getPrototypeOf(game).getCharacterById; game.getCharacterById = function (id) { var c = _g.call(this, id) || grave[id]; if (c || !/^lord_/.test(String(id))) return c; var f = +String(id).slice(5), x = K && K.fac0[f]; return x ? { id: id, name: x.lord, tag: x.n + '/家主', 統御: 82, 武力: 78, 智力: 80, 政治: 80, 外交: 76, 魅力: 80, 技藝熟練: { 武藝: 70, 兵法: 70 } } : null; }; },
    load: load, apply: function () { if (G && G.state) apply(G.state); }, get K() { return K; }, owner: owner, lordOf: lordOf, kuniOf: kuniOf, garrison: garrison, troops: troops, capital: capital, neighbors: neighbors, taken: taken, HOUSES: HOUSES, CASTLE: CASTLE
  };
  function cnSpr(c, lord) { var t = (c.tag || '') + c.name; return lord ? 'npc_cn_lord' : /道士|仙|方士|太平/.test(t) ? 'npc_cn_daoist' : Math.max(c.智力 || 0, c.政治 || 0) > (c.武力 || 0) + 8 ? 'npc_cn_scholar' : /俠|遊俠|刺客/.test(t) ? 'npc_cn_xia' : 'npc_cn_soldier'; }
  window.V7CnSpr = cnSpr;
  window.V7Hero = {
    get s() { return G && G.state && G.state.hero; },
    name: function () { return (this.s && this.s.name) || '主角'; }, img: function () { var u = this.cid() && window.V7Axis && V7Axis.face(this.cid()); if (u) return u; return (this.s && this.s.img) || '../assets/art2/hero/m_samurai_sengoku.webp'; }, cid: function () { return (this.s && this.s.cid) || null; },
    // 街上與大地圖的小人：依性別、行當、身分換樣子
    spr: function () {
      var s = G && G.state, c = s && this.cid() && G.getCharacterById(this.cid()), t = c ? (c.tag || '') + c.name : '', p = s && window.V7Hyojo && V7Hyojo.pathOf(s), k = s && s.career && s.career.rankLevel >= 1; if (c && c.world === '三國' && !p) return cnSpr(c, V7Kuni.lordFac(c.id) != null || Object.keys((s.flags || {}).conq || {}).length); if (s && s.gender === 'f' || /姬|正室|賢母|女|夫人|御前/.test(t)) return 'hero_female';
      if (/僧|法主|寺|上人/.test(t)) return 'npc_monk'; if (k) return 'npc_samurai'; if (p) return { merchant: 'npc_merchant', ninja: 'npc_ninja', pirate: 'npc_pirate' }[p.id]; return Object.keys((s && s.flags.conq) || {}).length ? 'npc_samurai' : 'hero_male';
    }
  };
})();
