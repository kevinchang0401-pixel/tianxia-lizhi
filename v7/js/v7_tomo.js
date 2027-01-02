/* js/v7_tomo.js：引魂女・燈織（降鬼線的輪迴夥伴）
 * 資料檔 ./data/v7_fudo.json：任務未指定本模組使用的欄位（待總教練確認），
 * 故以「讀取成功且至少有一個非空欄位」視為就緒；未就緒時功能按鈕顯示「準備中」。
 * 告別：t.bye 記錄本世告別是否已演完；未演者由 month()、open()、reborn() 補演。
 */
(function () {
  'use strict';

  var G = null;
  var R = null;
  var panel = null;
  var view = 'main';
  var msg = '';
  var flow = 0;
  var bound = false;
  var fetched = false;
  var ready = false;

  var NAME = '燈織';
  var LIFE = 30;
  var OLD_AT = 24;
  var WAIT = '準備中';
  var ELS = ['火', '水', '風', '土'];
  var EL_COLOR = { '火': '#d9623b', '水': '#4a8fc2', '風': '#6fb58a', '土': '#b99657' };
  var LOOK_N = { face: 4, eye: 5, brow: 4, skin: 4, hair: 6, mark: 6 };
  var PETS = {
    karasu: { n: '紙鴉', el: '風', d: '摺紙成鴉，替她探路傳信。' },
    kame: { n: '苔龜', el: '土', d: '背上生苔，走得慢，守得牢。' },
    itachi: { n: '燐鼬', el: '火', d: '尾尖帶磷火，夜裡最愛亂竄。' },
    hebi: { n: '霧蛇', el: '水', d: '身如薄霧，常纏在燈柄上打盹。' }
  };
  var PET_IDS = ['karasu', 'kame', 'itachi', 'hebi'];
  var GODS = {
    hi: { n: '燈火神', d: '偏火，性烈而明', v: { '火': 90, '水': 30, '風': 55, '土': 45 } },
    shio: { n: '潮津神', d: '偏水，性柔而深', v: { '火': 30, '水': 90, '風': 40, '土': 60 } },
    tsuki: { n: '月華神', d: '偏風，性清而遠', v: { '火': 35, '水': 55, '風': 80, '土': 50 } }
  };
  var GOD_IDS = ['hi', 'shio', 'tsuki'];

  var TALK = {
    young: [
      '{n}大人，走慢些嘛。這一世的腳還短，追不上您。',
      '糖人！……我只是看看。看看又不花錢。',
      '紙鴉說前面有隻很大的狗。我們繞路好不好？',
      '我昨晚把燈芯剪歪了，火苗看起來像在打瞌睡。',
      '上輩子的事我記得一點點。比如您怕苦藥。',
      '要是下雨，燈給您拿，傘給我撐。啊，說反了。',
      '河裡有月亮！撈起來的話，能掛在燈裡嗎？',
      '我今天學會打繩結了。解不開這件事，明天再學。',
      '大人皺眉的時候，像寺門口的石獅子。',
      '鬼有什麼好怕的，牠們多半只是迷了路。……那一隻除外。',
      '回家路上您要叫我的名字，叫了我就不會走丟。'
    ],
    adult: [
      '今夜風向偏北，河灘那邊的亡魂會多些，我們早點點燈。',
      '您最近睡得少。別瞞我，燈影騙不了人。',
      '降鬼靠的不只是刀。聽清楚牠為何而哭，刀可以輕一半。',
      '市上的燈油又漲價了。我討價還價的本事，可是歷了幾世的。',
      '陪您走這一段，比唸十卷經文安心。',
      '若有一天您不想打仗了，就在屋簷下掛一盞燈，我認得。',
      '式神們最近很乖。燐鼬只燒掉了半條手巾。',
      '功名是給活人看的，您回家的腳步聲是給我聽的。',
      '我替亡者引路，偶爾也想有人替我引一回。……說笑的。',
      '您看那戶人家，窗紙透著光。我們做的事，就是讓它一直亮著。',
      '別總走在前頭。並肩走，燈才照得到兩個人。'
    ],
    old: [
      '走慢一點吧。這回，是我追不上您了。',
      '頭髮白了也好，夜裡不點燈您也找得到我。',
      '針線眼看不清了。您的衣角，下一世的我再補。',
      '那條河堤，第一次並肩走時，柳樹還沒這麼高。',
      '藥我喝。您別在旁邊盯著，盯著更苦。',
      '式神的脾氣我都寫在冊子裡了，燐鼬那頁最厚。',
      '不必露出那種表情。燈滅了，還能再點。',
      '下一世若我不記得您，您就多叫幾聲我的名字。',
      '今天的夕陽很好。我們多坐一會兒，不趕路。',
      '人老了才明白，尋常的晚飯最捨不得。',
      '大人要按時添衣。這句話，我大概說過幾百回了。'
    ]
  };

  var MEET = [
    '<h3>夜半的燈</h3><p>歸途起了霧。橋頭有一點橘光，忽明忽滅。</p><p>走近一看，是個提燈的少女，正蹲著同一團看不清的影子低聲說話。影子點了點頭，化作輕煙，順著河水去了。</p>',
    '<h3>引魂女</h3><p>「嚇著您了？」少女起身行禮。「我叫燈織，替迷路的亡魂引路。」</p><p>她看著你的佩刀，又看看你的臉。「您身上沾了不少名聲，也沾了不少跟在後頭的東西。一個人走夜路，可不太妥當。」</p>',
    '<h3>一盞燈的約定</h3><p>「我的身子老得快，一世不過兩年半。可只要家裡有人肯替我點燈，我就回得來。」</p><p>她把燈舉高，照亮回家的路。「往後降鬼的夜裡，讓我同行吧。」</p>'
  ];

  var BYE = [
    {
      hi: ['清晨，燈織靠在廊柱上看院子。她要你坐近一點，說這樣暖。', '「這一世過得真好。燈油我添滿了，別捨不得點。我認得那個光，一定回來。」話音落下，燈火輕輕一晃，熄了。'],
      lo: ['清晨，燈織獨自坐在廊下，見你來了，稍稍欠身。', '「承蒙照顧。若您願意，燈就留著吧。下一回，盼能多說幾句話。」她閉上眼，燈火熄了。']
    },
    {
      hi: ['雨下了一夜。燈織聽著簷水，一件件數起這些年同行的地方，數到一半忘了，笑了出來。', '「剩下的您替我記著。等我回來，慢慢講給我聽。」雨停時，她的手已鬆開了燈柄。'],
      lo: ['雨下了一夜。燈織把燈擦得很亮，端端正正放在門邊。', '「路還長，您多保重。燈擱在這裡，點不點都由您。」天亮時，屋裡只剩雨後的涼意。']
    },
    {
      hi: ['燈織說想吃一碗熱粥。你端來時，她只嚐了一口，卻捧著碗很久。', '「味道記住了。下一世舌頭忘了，心裡也忘不了。」她靠上你的肩，像睡著一般。'],
      lo: ['燈織婉謝了晚飯，只要了一盞清水。', '「給您添麻煩了。」她想再說些什麼，終究只是笑了笑。水面映著的燈影，慢慢散去。']
    },
    {
      hi: ['月色很亮。燈織喚來式神，一隻隻摸過，交代牠們要聽你的話。', '「最後一個要交代的是您：少逞強，早回家。」她吹熄了自己的燈，唇邊還帶著笑。'],
      lo: ['月色很亮。燈織把式神喚到身邊，低聲同牠們道別。', '「牠們會等著的。我也許……也會。」她向你點了點頭，提著燈走進月光裡。']
    },
    {
      hi: ['院裡的花謝了。燈織把一截紅繩繫在你腕上，手抖，繫了三回。', '「認人用的。下一世的我若是怕生，您就亮給她看。」風過花落，她安靜地睡去了。'],
      lo: ['院裡的花謝了。燈織收拾好不多的行李，在門前行了一禮。', '「這一程就到這裡。」她沒有回頭，燈光沿著小路越走越遠。']
    }
  ];

  var AGING = [
    '燈織起身時扶了扶牆，說只是坐久了。',
    '燈織的鬢邊添了幾縷銀絲。',
    '燈織穿針穿了好幾回，悄悄把針線收了起來。',
    '燈織走路慢了，燈卻提得比從前更穩。',
    '燈織把式神的習性一一寫進冊子，似在預作交代。',
    '燈織常望著院子出神。相聚的時日恐怕不多了。'
  ];

  /* ---------- 基本工具 ---------- */
  function esc(v) {
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function num(v, d) {
    var n = Number(v);
    return (v === null || v === undefined || v === '' || !isFinite(n)) ? d : n;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function state() { return G && G.state ? G.state : null; }
  function nowM(s) { return num(s && s.year, 0) * 12 + num(s && s.month, 1); }
  function yearOf(m) { return Math.floor((m - 1) / 12); }
  function ended(s) { return !!(s && s.ending); }
  function atTemple(s) {
    if (!s || !G || typeof G.getLocationById !== 'function') return false;
    var loc = G.getLocationById(s.locationId);
    var place = loc ? [loc.name, loc.id, loc.description].join(' ') : '';
    return /寺|社/.test(place);
  }
  function heroName() {
    try {
      if (window.V7Hero && typeof window.V7Hero.name === 'function') return window.V7Hero.name() || '主公';
    } catch (e) { /* 忽略 */ }
    return '主公';
  }
  function toast(t) {
    try {
      if (window.V7Hyojo && typeof window.V7Hyojo.toast === 'function') window.V7Hyojo.toast(t);
    } catch (e) { /* 忽略 */ }
  }
  function log(t) {
    try {
      if (G && typeof G._pushLog === 'function') G._pushLog(t);
    } catch (e) { /* 忽略 */ }
  }
  function refresh() {
    try {
      if (typeof R === 'function') R();
      else if (R && typeof R.render === 'function') R.render();
    } catch (e) { /* 忽略 */ }
  }

  /* ---------- 狀態 ---------- */
  function normLook(l) {
    var out = {};
    l = l || {};
    Object.keys(LOOK_N).forEach(function (k) {
      var n = LOOK_N[k];
      out[k] = ((Math.floor(num(l[k], 0)) % n) + n) % n;
    });
    return out;
  }
  function randomLook() {
    var out = {};
    Object.keys(LOOK_N).forEach(function (k) { out[k] = rnd(LOOK_N[k]); });
    return out;
  }
  function grantPets(t) {
    var want = Math.min(4, 1 + Math.floor(t.bond / 25));
    var got = [];
    while (t.pet.length < want) {
      var have = t.pet.map(function (p) { return p.id; });
      var left = PET_IDS.filter(function (id) { return have.indexOf(id) < 0; });
      if (!left.length) break;
      var id = left[rnd(left.length)];
      t.pet.push({ id: id, lv: 1 });
      got.push(PETS[id].n);
    }
    return got;
  }
  /* 讀取一律補齊欄位 */
  function get(s) {
    if (!s || !s.flags) return null;
    var t = s.flags.tomo;
    if (!t || typeof t !== 'object') return null;
    var now = nowM(s);
    var el = t.el || {};
    var seenIds = {};
    t.gen = Math.max(1, Math.floor(num(t.gen, 1)));
    t.born = Math.floor(num(t.born, now));
    t.el = {};
    ELS.forEach(function (k) { t.el[k] = clamp(Math.round(num(el[k], 35)), 0, 100); });
    t.look = normLook(t.look);
    t.bond = clamp(Math.floor(num(t.bond, 0)), 0, 100);
    t.pet = (Array.isArray(t.pet) ? t.pet : []).filter(function (p) {
      if (!p || PET_IDS.indexOf(p.id) < 0 || seenIds[p.id]) return false;
      seenIds[p.id] = true;
      return true;
    }).map(function (p) {
      return { id: p.id, lv: clamp(Math.floor(num(p.lv, 0)), 0, 8) };
    });
    t.dead = t.dead ? 1 : 0;
    t.bye = t.bye ? 1 : 0;
    t.um = Math.floor(num(t.um, t.use ? now : -1));
    t.use = (t.use && t.um === now) ? 1 : 0;
    t.tm = Math.floor(num(t.tm, -1));
    t.seen = Math.floor(num(t.seen, -1));
    t.past = (Array.isArray(t.past) ? t.past : []).filter(function (p) {
      return p && typeof p === 'object';
    });
    if (!t.pet.length) grantPets(t);
    return t;
  }
  function ageOf(s, t) { return Math.max(0, nowM(s) - t.born); }
  function stageOf(age) { return age < 10 ? 'young' : (age < OLD_AT ? 'adult' : 'old'); }
  function gone(s, t) { return !!t.dead || ageOf(s, t) >= LIFE; }
  /* 滿一世時結算；只會成功一次 */
  function settle(s, t) {
    if (t.dead || ageOf(s, t) < LIFE) return false;
    t.dead = 1;
    t.bye = 0;
    t.past.push({ gen: t.gen, y0: yearOf(t.born), y1: yearOf(t.born + LIFE), bond: t.bond });
    log('引魂女' + NAME + '（第' + t.gen + '世）壽盡離世。可在家中為她引燈。');
    return true;
  }
  function costOf(t) { return 300 + 150 * (t.gen - 1); }

  /* ---------- 劇情卡 ---------- */
  function card(html, btns) {
    var C = window.V7SanCamp;
    if (C && typeof C.card === 'function') {
      try {
        return Promise.resolve(C.card(html, btns)).catch(function () { return 0; });
      } catch (e) { /* 改用通知 */ }
    }
    toast(String(html).replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').trim());
    return Promise.resolve(0);
  }
  function play(pages, after) {
    flow += 1;
    function done() {
      flow -= 1;
      try { if (after) after(); } catch (e) { /* 忽略 */ }
      refresh();
    }
    pages.reduce(function (p, pg) {
      return p.then(function () { return card(pg.html, pg.btns); });
    }, Promise.resolve()).then(done, done);
  }
  /* 演出本世告別；演完才記 bye，流程中不重複啟動 */
  function playBye(s, t, after) {
    if (!t.dead || t.bye || flow > 0 || ended(s)) return false;
    var v = BYE[(t.gen - 1) % BYE.length];
    var lines = t.bond >= 60 ? v.hi : v.lo;
    var pic = '<div style="text-align:center">' + portrait(t.look, 1, 150, 195) + '</div>';
    play([
      { html: pic + '<h3>燈將盡</h3><p>' + esc(lines[0]) + '</p>', btns: ['陪著她'] },
      { html: '<h3>送別・第' + t.gen + '世</h3><p>' + esc(lines[1]) + '</p>', btns: ['收好那盞燈'] }
    ], function () {
      t.bye = 1;
      if (after) after();
    });
    close();
    return true;
  }

  function meet(s, here) {
    s = s || state();
    if (!s || ended(s) || flow > 0 || panel) return false;
    if (!s.flags) s.flags = {};
    if (s.flags.tomo || num(s.stats && s.stats['名望'], 0) < 20 || !(here || atTemple(s))) return false;
    var look = randomLook();
    var pic = '<div style="text-align:center">' + portrait(look, 0, 150, 195) + '</div>';
    var btns = [['上前看看'], ['聽她說'], ['一同回家']];
    play(MEET.map(function (html, i) {
      return { html: (i ? pic : '') + html, btns: btns[i] };
    }), function () {
      if (s.flags.tomo) return;
      var el = {};
      ELS.forEach(function (k) { el[k] = 20 + rnd(36); });
      s.flags.tomo = {
        gen: 1, born: nowM(s), el: el, look: look, bond: 0, pet: [],
        use: 0, um: -1, tm: -1, seen: nowM(s), dead: 0, bye: 0, past: []
      };
      var t = get(s);
      var first = t.pet.length ? PETS[t.pet[0].id].n : '';
      log('引魂女' + NAME + '住進了家中' + (first ? '，帶來式神' + first : '') + '。');
      toast(NAME + '成為你的夥伴');
    });
    return true;
  }

  /* 回傳 true 表示本次開始演出告別 */
  function month(s) {
    s = s || state();
    if (!s || ended(s)) return false;
    var t = get(s);
    if (!t) return false;
    var now = nowM(s);
    var fresh = t.seen !== now;
    t.seen = now;
    if (!t.dead) settle(s, t);
    if (t.dead) return playBye(s, t);
    var age = ageOf(s, t);
    if (fresh && age >= OLD_AT) {
      var hint = AGING[clamp(age - OLD_AT, 0, AGING.length - 1)];
      log(hint);
      toast(hint);
    }
    return false;
  }

  /* ---------- 轉生、同行、教導 ---------- */
  function godKey(god) {
    if (typeof god === 'number') return GOD_IDS[god] || null;
    if (Object.prototype.hasOwnProperty.call(GODS, god)) return god;
    var hit = GOD_IDS.filter(function (k) { return GODS[k].n === god; });
    return hit.length ? hit[0] : null;
  }
  function reborn(s, god) {
    s = s || state();
    if (!s || ended(s) || flow > 0) return false;
    var t = get(s);
    var key = godKey(god);
    if (!t || !key) return false;
    settle(s, t);
    if (!t.dead) return false;
    /* 告別未演：先補演，本次不扣款、不轉生 */
    if (!t.bye) {
      playBye(s, t, open);
      return false;
    }
    var cost = costOf(t);
    var gold = num(s.gold, 0);
    if (gold < cost) { toast('貫數不足，引燈需 ' + cost + ' 貫'); return false; }
    s.gold = gold - cost;
    var bias = GODS[key].v;
    ELS.forEach(function (k) { t.el[k] = clamp(Math.round(t.el[k] * 0.7 + bias[k] * 0.3), 0, 100); });
    Object.keys(LOOK_N).forEach(function (k) {
      if (Math.random() >= 0.7) t.look[k] = rnd(LOOK_N[k]);
    });
    t.pet.forEach(function (p) { p.lv = Math.floor(p.lv / 2); });
    t.bond = Math.floor(t.bond / 2);
    t.gen += 1;
    t.born = nowM(s);
    t.seen = t.born;
    t.dead = 0;
    t.bye = 0;
    t.use = 0;
    t.um = -1;
    t.tm = -1;
    grantPets(t);
    log('花費 ' + cost + ' 貫向' + GODS[key].n + '引燈，' + NAME + '第' + t.gen + '世歸來。');
    toast(NAME + '回來了');
    return true;
  }
  function walk(s) {
    var t = get(s);
    if (!t || ended(s) || gone(s, t) || t.use) return false;
    var list = TALK[stageOf(ageOf(s, t))];
    var line = list[rnd(list.length)].split('{n}').join(heroName());
    t.use = 1;
    t.um = nowM(s);
    t.bond = clamp(t.bond + 6, 0, 100);
    var got = grantPets(t);
    msg = '「' + line + '」' + (got.length ? '（新式神到來：' + got.join('、') + '）' : '');
    if (got.length) toast('新式神：' + got.join('、'));
    return true;
  }
  function teach(s, id) {
    var t = get(s);
    if (!t || ended(s) || gone(s, t) || t.tm === nowM(s)) return false;
    var p = t.pet.filter(function (x) { return x.id === id; })[0];
    if (!p || p.lv >= 8) return false;
    var gold = num(s.gold, 0);
    if (gold < 60) { msg = '貫數不足，教式神需 60 貫。'; return false; }
    s.gold = gold - 60;
    p.lv += 1;
    t.tm = nowM(s);
    msg = PETS[p.id].n + '學得很認真，升為 ' + p.lv + ' 級。';
    log('花費 60 貫教導式神' + PETS[p.id].n + '，升至 ' + p.lv + ' 級。');
    return true;
  }

  function aid(s) {
    s = s || state();
    var t = get(s);
    if (!t || gone(s, t)) return null;
    var avg = ELS.reduce(function (a, k) { return a + t.el[k]; }, 0) / 4 / 100;
    var lv = t.pet.reduce(function (a, p) { return a + p.lv; }, 0) / 32;
    return {
      atk: clamp(Math.round((avg * 0.09 + lv * 0.06) * 1000) / 1000, 0, 0.15),
      hp: clamp(Math.round(avg * 18 + lv * 12), 0, 30),
      name: NAME
    };
  }

  /* ---------- 立繪（相同輸入必得相同輸出） ---------- */
  function mix(a, b, r) {
    var out = '#';
    for (var i = 1; i < 7; i += 2) {
      var x = parseInt(a.substr(i, 2), 16);
      var y = parseInt(b.substr(i, 2), 16);
      out += ('0' + Math.round(x + (y - x) * r).toString(16)).slice(-2);
    }
    return out;
  }
  function portrait(look, ageRatio, w, h) {
    var l = normLook(look);
    var age = clamp(num(ageRatio, 0), 0, 1);
    var width = Math.max(1, num(w, 200));
    var height = Math.max(1, num(h, 260));
    var gid = 'to-g-' + [l.face, l.eye, l.brow, l.skin, l.hair, l.mark].join('') +
      '-' + Math.round(age * 100) + '-' + Math.round(width) + 'x' + Math.round(height);
    var skin = ['#f7e0cc', '#efcfb2', '#e2b896', '#c99a78'][l.skin];
    var hairBase = ['#1c1a24', '#3b2a22', '#6e3f28', '#24324e', '#55293c', '#4a4a44'][l.hair];
    var fade = clamp((age - 0.5) * 2, 0, 1) * 0.85;
    var hair = mix(hairBase, '#dcd9d2', fade);
    var shine = mix(hair, '#ffffff', 0.22);
    var line = '#3a2420';
    var faces = [
      'M62 104C62 70 80 54 100 54C120 54 138 70 138 104C138 139 118 168 100 170C82 168 62 139 62 104Z',
      'M60 108C60 70 78 55 100 55C122 55 140 70 140 108C140 145 122 164 100 165C78 164 60 145 60 108Z',
      'M63 102C63 70 80 54 100 54C120 54 137 70 137 102C137 132 113 165 100 173C87 165 63 132 63 102Z',
      'M63 100C63 68 80 54 100 54C120 54 137 68 137 100L135 136C131 154 115 167 100 167C85 167 69 154 65 136Z'
    ];
    function stroke(d, c, sw) {
      return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + sw + '" stroke-linecap="round"/>';
    }
    function iris(x, y, r) {
      return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#3a2530"/>' +
        '<circle cx="' + (x - 1.4) + '" cy="' + (y - 1.4) + '" r="1.3" fill="#fff"/>';
    }
    var eyes = [
      '<path d="M72 114Q82 103 92 113Q82 120 72 114Z" fill="#fff"/>' + iris(83, 112.5, 4.3) + stroke('M71 114Q82 102 93 113', line, 2.4),
      '<path d="M72 116Q79 106 92 111Q85 120 72 116Z" fill="#fff"/>' + iris(83, 113, 4.1) + stroke('M71 118Q78 105 93 111', line, 2.4),
      '<path d="M71 109Q84 106 93 115Q81 118 71 109Z" fill="#fff"/>' + iris(83, 112.5, 3.8) + stroke('M68 106Q83 105 93 115', line, 2.4),
      '<ellipse cx="82" cy="113" rx="9" ry="7.5" fill="#fff"/>' + iris(83, 113.5, 5.2) + stroke('M72 111Q82 101 92 111', line, 2.6),
      stroke('M72 115Q82 105 92 115', line, 2.8) + stroke('M73 114L70 112', line, 1.6)
    ][l.eye];
    var browColor = mix(hair, '#3a2420', 0.35);
    var brows = [
      stroke('M71 99Q82 91 93 97', browColor, 2),
      stroke('M72 97L93 97', browColor, 3),
      stroke('M72 100Q80 93 93 92', browColor, 2.6),
      '<ellipse cx="85" cy="94" rx="5.5" ry="3" fill="' + browColor + '" opacity=".75"/>'
    ][l.brow];
    var mirror = ' transform="translate(200 0) scale(-1 1)"';
    var red = '#c0392f';
    var marks = [
      '<circle cx="100" cy="78" r="3.6" fill="' + red + '"/>',
      '<g fill="' + red + '"><ellipse cx="100" cy="73" rx="2.4" ry="4.5"/><ellipse cx="95.5" cy="80" rx="2.4" ry="4.5" transform="rotate(-125 95.5 80)"/><ellipse cx="104.5" cy="80" rx="2.4" ry="4.5" transform="rotate(125 104.5 80)"/></g>',
      '<path d="M93 74Q100 86 107 74Q100 80 93 74Z" fill="' + red + '"/>',
      '<path d="M100 68C106 76 106 84 100 85C94 84 95 78 98 76C98 79 100 79 101 78C102 75 101 72 100 68Z" fill="#d9622f"/>',
      stroke('M92 75Q96 71 100 75T108 75', '#3f78a8', 1.8) + stroke('M92 81Q96 77 100 81T108 81', '#3f78a8', 1.8),
      '<path d="M100 70L105 78L100 86L95 78Z" fill="none" stroke="' + red + '" stroke-width="1.8"/><circle cx="100" cy="78" r="1.6" fill="' + red + '"/>'
    ][l.mark];

    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 260" width="' + width + '" height="' + height +
      '" role="img" aria-label="' + NAME + '" style="max-width:100%">';
    s += '<defs><radialGradient id="' + gid + '"><stop offset="0" stop-color="#ffd98a" stop-opacity=".95"/>' +
      '<stop offset=".45" stop-color="#ff9d45" stop-opacity=".35"/><stop offset="1" stop-color="#ff9d45" stop-opacity="0"/></radialGradient></defs>';
    /* 後髮 */
    s += '<path d="M100 34C62 34 47 68 50 114C52 160 38 204 48 236Q70 222 78 190L122 190Q130 222 152 236C162 204 148 160 150 114C153 68 138 34 100 34Z" fill="' + hair + '"/>';
    /* 衣裳 */
    s += '<path d="M34 260C40 210 66 184 100 184C134 184 160 210 166 260Z" fill="#2d3558"/>';
    s += '<path d="M88 150L112 150L113 188L100 206L87 188Z" fill="' + skin + '"/>';
    s += '<path d="M88 156Q100 172 112 156L112 164Q100 178 88 164Z" fill="#000" opacity=".1"/>';
    s += '<path d="M83 186L100 208L117 186L126 190L92 246L80 240L100 212L76 192Z" fill="#efe6d2"/>';
    s += '<path d="M62 238Q100 248 138 238L142 260L58 260Z" fill="#8e2f33"/>';
    /* 臉 */
    s += '<path d="' + faces[l.face] + '" fill="' + skin + '"/>';
    if (age < 0.8) {
      s += '<g fill="#e4766c" opacity=".28"><ellipse cx="76" cy="132" rx="8" ry="4.5"/><ellipse cx="124" cy="132" rx="8" ry="4.5"/></g>';
    }
    s += '<g>' + brows + eyes + '</g><g' + mirror + '>' + brows + eyes + '</g>';
    s += stroke('M100 122Q98 132 101 134', mix(skin, '#6a3a2a', 0.4), 1.5);
    s += '<path d="M92 147Q96 144 100 146Q104 144 108 147Q100 155 92 147Z" fill="#b8464a"/>';
    if (age >= 0.75) {
      var wr = mix(skin, '#6a3a2a', 0.38);
      s += '<g opacity=".8">' + stroke('M74 123Q82 126 90 123', wr, 1) + stroke('M110 123Q118 126 126 123', wr, 1) +
        stroke('M88 142Q85 148 86 153', wr, 1) + stroke('M112 142Q115 148 114 153', wr, 1) + '</g>';
    }
    /* 前髮 */
    s += '<path d="M100 58C84 62 70 76 66 100C64 114 65 134 70 150C55 130 52 92 60 70C68 48 84 42 100 42C116 42 132 48 140 70C148 92 145 130 130 150C135 134 136 114 134 100C130 76 116 62 100 58Z" fill="' + hair + '"/>';
    s += stroke('M100 44Q78 50 68 78', shine, 2) + stroke('M100 44Q122 50 132 78', shine, 2);
    s += marks;
    s += '<g fill="#c0392f"><circle cx="135" cy="66" r="6"/><circle cx="135" cy="66" r="2" fill="#f0c66a"/></g>';
    s += stroke('M136 70Q142 84 139 96', '#c0392f', 2);
    /* 提燈 */
    s += '<circle cx="170" cy="204" r="30" fill="url(#' + gid + ')"><animate attributeName="opacity" values=".55;1;.55" dur="4s" repeatCount="indefinite"/>' +
      '<animate attributeName="r" values="27;33;27" dur="4s" repeatCount="indefinite"/></circle>';
    s += stroke('M136 226L170 174', '#6b4a2e', 3.5) + stroke('M170 174L170 188', '#2a1c14', 1.2);
    s += '<rect x="162" y="187" width="16" height="4" rx="1" fill="#2a1c14"/>';
    s += '<ellipse cx="170" cy="205" rx="13" ry="16" fill="#f7b654"/>';
    s += '<ellipse cx="170" cy="205" rx="6" ry="11" fill="#ffe8ad"><animate attributeName="opacity" values=".6;1;.6" dur="4s" repeatCount="indefinite"/></ellipse>';
    s += stroke('M159 198Q170 201 181 198', '#a8652a', 1) + stroke('M157 206Q170 209 183 206', '#a8652a', 1) + stroke('M160 214Q170 217 180 214', '#a8652a', 1);
    s += '<rect x="163" y="220" width="14" height="4" rx="1" fill="#2a1c14"/>';
    s += '<ellipse cx="143" cy="216" rx="8" ry="6" fill="' + skin + '"/>';
    return s + '</svg>';
  }

  function petIcon(id) {
    var body = {
      karasu: '<path d="M4 22L17 18L22 6L27 18L37 14L29 27L19 29Z" fill="#e9e4d6"/><path d="M4 22L17 18L19 29Z" fill="#b9b2a0"/><circle cx="13" cy="21" r="1.3" fill="#222"/>',
      kame: '<path d="M7 27Q10 11 22 11Q34 11 34 27Z" fill="#5d7f45"/><path d="M13 20l5-4 5 4 5-3" fill="none" stroke="#a9c47a" stroke-width="2"/><circle cx="6" cy="26" r="4" fill="#8a7a50"/><path d="M12 27v5M28 27v5" stroke="#8a7a50" stroke-width="4"/>',
      itachi: '<path d="M7 25Q10 16 19 22Q29 30 31 16" fill="none" stroke="#d98a42" stroke-width="7" stroke-linecap="round"/><path d="M31 15Q27 9 33 4Q38 11 31 15Z" fill="#8fe6d0"/><circle cx="8" cy="23" r="1.4" fill="#222"/>',
      hebi: '<path d="M8 31Q36 32 28 23Q10 18 17 12Q22 7 29 10" fill="none" stroke="#9fc4e0" stroke-width="5" stroke-linecap="round" opacity=".9"/><circle cx="29" cy="10" r="4" fill="#c6def0"/><circle cx="30" cy="9" r="1" fill="#222"/>'
    }[id] || '';
    return '<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">' + body + '</svg>';
  }

  /* ---------- 面板 ---------- */
  function ensureCss() {
    if (typeof document === 'undefined' || !document.head || document.getElementById('to-css')) return;
    var st = document.createElement('style');
    st.id = 'to-css';
    st.textContent = [
      '#to-ov{position:fixed;left:0;top:0;right:0;bottom:0;z-index:8400;overflow-y:auto;-webkit-overflow-scrolling:touch;background:radial-gradient(circle at 20% 20%,#33283a,#110f17 70%);color:#f1e8d6;font-family:"Noto Serif TC","PMingLiU",serif;line-height:1.6}',
      '#to-ov *{box-sizing:border-box}',
      '.to-head{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;background:#17131f;border-bottom:2px solid #8a6a3a}',
      '.to-title{font-size:18px;font-weight:bold;letter-spacing:2px;color:#f0cf8a}',
      '.to-body{display:flex;flex-wrap:wrap;gap:12px;max-width:880px;margin:0 auto;padding:12px}',
      '.to-left{flex:1 1 260px;min-width:0;text-align:center}',
      '.to-right{flex:2 1 320px;min-width:0}',
      '.to-box{border:1px solid #6d5734;border-radius:6px;background:rgba(255,245,220,.05);padding:10px;margin-bottom:10px}',
      '.to-box h4{margin:0 0 6px;color:#f0cf8a;font-size:16px}',
      '.to-btn{min-height:44px;min-width:44px;padding:8px 14px;border:1px solid #b08d52;border-radius:4px;background:#4a2a2c;color:#fbefd5;font:inherit;font-size:15px;cursor:pointer}',
      '.to-btn:disabled{opacity:.45;cursor:default}',
      '.to-close{background:#a2332d;border-color:#f0cf8a;font-weight:bold}',
      '.to-acts{display:flex;flex-wrap:wrap;gap:8px}',
      '.to-acts .to-btn{flex:1 1 130px}',
      '.to-row{display:flex;align-items:center;gap:8px;margin:5px 0}',
      '.to-lab{flex:0 0 2em}',
      '.to-bar{flex:1;height:12px;border:1px solid #6d5734;border-radius:6px;background:#0c0a11;overflow:hidden}',
      '.to-bar i{display:block;height:100%}',
      '.to-val{flex:0 0 3em;text-align:right}',
      '.to-pname{flex:1;min-width:0}',
      '.to-small{font-size:13px;color:#c3b69c}',
      '.to-say{border-left:3px solid #f0a64c;background:rgba(240,166,76,.1);padding:10px;margin-bottom:10px}',
      '.to-gone{filter:grayscale(1);opacity:.55}',
      '.to-chip{min-height:44px;padding:6px 12px;border:1px solid #b08d52;border-radius:22px;background:#2a2033;color:#f5dfae;font:inherit;cursor:pointer}'
    ].join('');
    document.head.appendChild(st);
  }

  function btn(act, label, disabled, arg, cls) {
    return '<button type="button" class="to-btn' + (cls ? ' ' + cls : '') + '" data-to="' + act + '"' +
      (arg ? ' data-arg="' + esc(arg) + '"' : '') + (disabled ? ' disabled' : '') + '>' + esc(label) + '</button>';
  }
  /* 功能按鈕：資料未就緒時顯示「準備中」並停用 */
  function fbtn(act, label, disabled, arg) {
    return btn(act, ready ? label : label + '・' + WAIT, !ready || disabled, arg);
  }
  function bar(label, v, color) {
    return '<div class="to-row"><span class="to-lab">' + esc(label) + '</span><span class="to-bar"><i style="width:' +
      clamp(v, 0, 100) + '%;background:' + color + '"></i></span><span class="to-val">' + v + '</span></div>';
  }
  function pastHtml(t) {
    var rows = t.past.map(function (p) {
      return '<div class="to-box">第 ' + esc(num(p.gen, 1)) + ' 世｜' + esc(num(p.y0, 0)) + ' 年～' + esc(num(p.y1, 0)) +
        ' 年｜離世時親密 ' + esc(num(p.bond, 0)) + '</div>';
    }).join('');
    return '<div class="to-box"><h4>家族燈譜</h4>' + (rows || '<div class="to-small">這是她在這個家的第一世，燈譜尚無記載。</div>') +
      '</div>' + btn('back', '返回');
  }
  function paint() {
    if (!panel) return;
    var s = state();
    var t = get(s);
    if (!t) { close(); return; }
    var now = nowM(s);
    var age = ageOf(s, t);
    var dead = gone(s, t);
    var stageName = { young: '少年', adult: '盛年', old: '暮年' }[stageOf(age)];
    var gold = num(s.gold, 0);
    var svg = portrait(t.look, dead ? 1 : age / LIFE, 260, 338);
    if (dead) svg = svg.replace(/<animate [^>]*\/>/g, '');
    var left = '<div class="to-left"><div class="' + (dead ? 'to-gone' : '') + '">' + svg +
      '</div><div>第 ' + t.gen + ' 世・' + (dead ? '燈已熄' : stageName + '（齡 ' + age + ' 月）') + '</div>';
    var a = aid(s);
    if (a) left += '<div class="to-small">同行助力：攻擊 +' + Math.round(a.atk * 1000) / 10 + '%、體力 +' + a.hp + '</div>';
    left += '</div>';

    var right = '<div class="to-right">';
    if (msg) right += '<div class="to-say">' + esc(msg) + '</div>';
    if (view === 'past') {
      right += pastHtml(t);
    } else {
      right += '<div class="to-box"><h4>資質</h4>' + ELS.map(function (k) { return bar(k, t.el[k], EL_COLOR[k]); }).join('') + '</div>';
      right += '<div class="to-box"><h4>親密</h4>' + bar('情', t.bond, '#d77f94') +
        '<div class="to-small">每滿 25 可迎來一隻新式神。</div></div>';
      right += '<div class="to-box"><h4>式神</h4>' + t.pet.map(function (p) {
        var info = PETS[p.id];
        var label = p.lv >= 8 ? '已圓滿' : '教（60貫）';
        return '<div class="to-row">' + petIcon(p.id) + '<div class="to-pname">' + info.n + '（' + info.el + '）' + p.lv + ' 級' +
          '<div class="to-small">' + info.d + '</div></div>' +
          fbtn('teach', label, dead || ended(s) || t.tm === now || p.lv >= 8 || gold < 60, p.id) + '</div>';
      }).join('') + '<div class="to-small">教式神：每月一次，限指定一隻。持有 ' + esc(gold) + ' 貫。</div></div>';
      if (dead) {
        var cost = costOf(t);
        right += '<div class="to-box"><h4>引燈</h4><div>向哪一位神明借火？費用 ' + cost + ' 貫' +
          (gold < cost ? '（貫數不足）' : '') + '</div><div class="to-acts">' + GOD_IDS.map(function (k) {
            return fbtn('reborn', GODS[k].n + '｜' + GODS[k].d, ended(s) || gold < cost, k);
          }).join('') + '</div></div>';
      }
      right += '<div class="to-acts">';
      if (!dead) right += fbtn('walk', t.use ? '本月已同行' : '一起走走', ended(s) || !!t.use);
      right += fbtn('past', '家族燈譜') + '</div>';
    }
    right += '</div>';
    panel.innerHTML = '<div class="to-head"><span class="to-title">引魂女・' + NAME + '</span>' +
      btn('close', '✕ 關閉', false, '', 'to-close') + '</div><div class="to-body">' + left + right + '</div>';
  }

  function onPanel(e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-to]') : null;
    if (!el || el.disabled) return;
    var act = el.getAttribute('data-to');
    var arg = el.getAttribute('data-arg');
    var s = state();
    var changed = false;
    if (act === 'close') { close(); return; }
    if (act === 'past') { view = 'past'; msg = ''; }
    else if (act === 'back') { view = 'main'; }
    else if (act === 'walk') { changed = walk(s); }
    else if (act === 'teach') { changed = teach(s, arg); }
    else if (act === 'reborn') {
      changed = reborn(s, arg);
      if (changed) msg = '燈芯重新亮起。「……這個味道，是家。」';
    }
    if (changed) refresh();
    paint();
  }

  function open() {
    load();
    var s = state();
    if (typeof document === 'undefined' || !document.body || flow > 0) return false;
    var t = get(s);
    if (!t) { toast('尚未遇見引魂女'); return false; }
    if (!ended(s)) {
      settle(s, t);
      /* 告別未演：先演完再開面板 */
      if (playBye(s, t, open)) return true;
    }
    ensureCss();
    view = 'main';
    msg = t.dead ? '燈靜靜放在家中，等著有人把它點亮。' : '';
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'to-ov';
      panel.addEventListener('click', onPanel);
      document.body.appendChild(panel);
    }
    paint();
    return true;
  }
  function close() {
    if (!panel) return;
    if (panel.parentNode) panel.parentNode.removeChild(panel);
    panel = null;
    msg = '';
    refresh();
  }

  function chip(s) {
    s = s || state();
    var t = get(s);
    if (!t) return '';
    ensureCss();
    bind();
    var tail = gone(s, t) ? '待引燈' : '第' + t.gen + '世';
    return '<button type="button" id="to-chip" class="to-chip">🏮 ' + NAME + '・' + tail + '</button>';
  }
  function bind() {
    if (bound || typeof document === 'undefined') return;
    bound = true;
    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('#to-chip')) open();
    });
  }

  /* ---------- 資料檔 ---------- */
  function filled(v) {
    if (v === null || v === undefined) return false;
    if (typeof v === 'string') return v.trim() !== '';
    if (typeof v === 'object') {
      return Object.keys(v).some(function (k) { return filled(v[k]); });
    }
    return true;
  }
  function load() {
    if (fetched || typeof fetch !== 'function') return;
    fetched = true;
    function settleData(d) {
      ready = !!d && typeof d === 'object' && filled(d);
      if (!ready) fetched = false;
      if (panel) paint();
    }
    try {
      fetch('./data/v7_fudo.json')
        .then(function (r) { return r && r.ok ? r.json() : null; })
        .then(settleData)
        .catch(function () { settleData(null); });
    } catch (e) { settleData(null); }
  }

  function init(game, render) {
    G = game || null;
    R = render || null;
    ensureCss();
    bind();
    load();
  }

  window.V7Tomo = {
    init: init,
    meet: meet,
    month: month,
    reborn: reborn,
    open: open,
    close: close,
    aid: aid,
    portrait: portrait,
    chip: chip,
    get busy() { return !!panel || flow > 0; }
  };
})();
