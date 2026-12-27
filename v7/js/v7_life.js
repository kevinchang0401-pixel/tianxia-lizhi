/* v7.44 日常與求道（規則依原作官方說明書整理；程式、文字、數值皆自製）
 * 體力與生病、座與酒場的工作、自宅（休養、金庫、工作場所）、流派與道場挑戰、忍里、名所冥想、朝廷官位、御用商人、各職業的天下一條件。
 * 狀態都在 flags：vit 體力、sick 生病、job 工作、jobs 本月告示、cards 已會的秘技、ryu 各流派交情、inka 印可、fol 門弟、deshi 弟子、house 自宅、court 朝廷、rinji 綸旨、goyo 御用、shinan 兵法指南役 */
(function () {
  'use strict';
  var G, R, msg = {}, ui = {};
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hash(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973; return h; }
  function absM(s) { return s.year * 12 + s.month; }
  function absD(s) { return absM(s) * 30 + (s.flags.travelDays || 0); }
  function K() { return V7Kuni.K; }
  function here(s) { var k = s.flags.kuni; return k == null || !K().by[k] ? 0 : k; }
  function cn(k) { return K().by[k].land === 'cn'; }
  function fcn(f) { return (K().fac[f] || {}).n || '地方勢力'; }
  function kn(k) { return K().by[k].n + (cn(k) ? '' : '國'); }
  function ab(s, k) { return (s.abil && s.abil[k]) || 40; }
  function sk(s, k) { return (s.skills && s.skills[k]) || 0; }
  function lv(s, k) { return Math.min(5, Math.floor(sk(s, k) / 20)); }
  function up(s, k, n) { s.skills[k] = cl(sk(s, k) + n, 0, 100); }
  function fame(s, n) { s.stats.名望 = cl(s.stats.名望 + n, 0, 100); }
  function feat(id, name, path, sum) { if (G.addFeat({ id: id, name: name, path: path, summary: sum }) && window.V7Hyojo) V7Hyojo.toast('功成名就：' + name); }
  function free() { var s = G.state; return s && !s.pendingEventId && !s.ending; }
  function act(tag, fn, days) { if (!free()) { msg[tag] = '請先處理眼前的事件。'; return R(); } var r = G.runSystem(fn, 0) || {}; msg[tag] = r.message || ''; if (r.ok !== false && days) pass(days); if (r.ok !== false && r.message) G._pushLog(r.message.replace(/<[^>]+>/g, '')); R(); return r; }
  function pass(n) { G.advanceDays(n); var ev = !G.state.pendingEventId && G._checkEventTrigger(); if (ev) G.state.pendingEventId = ev.id; else G.checkEnding(); }
  function hops(a, b) { var seen = {}, q = [[a, 0]]; seen[a] = 1; while (q.length) { var c = q.shift(); if (c[0] === b) return c[1]; V7Kuni.neighbors(c[0]).forEach(function (j) { if (!seen[j]) { seen[j] = 1; q.push([j, c[1] + 1]); } }); } return 99; }
  function near(s, k, lo, hi) { var L = K().kuni.filter(function (q) { if (q.land !== K().by[k].land || q.i === k) return false; var h = hops(k, q.i); return h >= lo && h <= hi; }); return L.length ? L[rnd(L.length)].i : null; }

  /* ================= 體力與生病 ================= */
  function vit(s) { return s.flags.vit == null ? 100 : s.flags.vit; }
  function tire(s, n) { s.flags.vit = cl(Math.round(vit(s) - n), 1, 100); }
  function sickF(s) { return s.flags.sick ? 0.5 : 1; }
  function daily(s, d) {
    var f = s.flags; f.vit = cl(vit(s) + d * 0.5, 1, 100);
    if (f.sick) { if (Math.random() < d * (0.006 + lv(s, '醫術') * 0.003)) { f.sick = 0; G._pushLog('【病癒】身子總算輕快起來。'); } }
    else if (window.V7Kuwa && Math.random() < d * V7Kuwa.sickP(s)) { f.sick = 1; G._pushLog('【生病】你在疫區染上了病。能力減半，不能修行；到醫館治療。'); if (window.V7Hyojo) V7Hyojo.toast('你染上了疫病，快到醫館治療'); }
    else if (Math.random() < d * Math.pow((100 - f.vit) / 100, 2) * 0.018 * (1 - lv(s, '醫術') * 0.14)) { f.sick = 1; G._pushLog('【生病】積勞成疾，發起高燒。能力減半，不能修行；到醫館治療。'); if (window.V7Hyojo) V7Hyojo.toast('你生病了：能力減半，快到醫館治療'); }
  }

  /* ================= 秘技的取得 ================= */
  function all() { return V7Duel.K.filter(function (k) { return k.cls !== 'claw'; }); }
  var CK = { blade: '武藝', spear: '武藝', bow: '弓術', gun: '砲術', chain: '忍術', kunai: '忍術', talis: '禮法' }, SK = { tac: '兵法', med: '醫術', calc: '算術', nego: '交涉', nin: '忍術' };
  function skillOf(k) { return k.cls !== 'any' ? CK[k.cls] : SK[k.st] || '武藝'; }
  function lvFor(s, k) { return k.cls === 'talis' ? Math.max(lv(s, '禮法'), lv(s, '兵法')) : k.cls === 'any' && k.st === 'lv' ? Math.max(lv(s, '武藝'), lv(s, '弓術'), lv(s, '砲術'), lv(s, '忍術')) : lv(s, skillOf(k)); }
  function cards(s) {
    var f = s.flags; if (s.skills.忍術 == null) s.skills.忍術 = Math.round((s.skills.馬術 || 0) * 0.5);
    if (!f.cards) { f.cards = {}; all().forEach(function (k) { if (lvFor(s, k) >= k.lv + (k.lv > 1 ? 1 : 0)) f.cards[k.id] = 1; }); } return f.cards;
  }
  function cardHtml(k, have) { // v8.40 秘技是一張掛軸：招名直寫、氣用圓點
    if (!$('wz-css')) { var c = document.createElement('style'); c.id = 'wz-css'; c.textContent = '.wz-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:6px 0}.wz-g>div{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}.wz{width:100%;box-sizing:border-box;border-top:7px solid #5a3b1e;border-bottom:7px solid #5a3b1e;background:#f3ead0;border-radius:3px;text-align:center;padding:6px 3px;color:#2c2116;opacity:.72}.wz.have{opacity:1;background:#fff3d6;box-shadow:0 0 0 2px #a33}.wz b{display:block;font-size:18px;margin:8px 0}.wz i{display:block;font-style:normal;color:#0047AB;font-size:12px;letter-spacing:1px}.wz small{display:block;font-size:12px;line-height:1.3;color:#6d5a35}.wz-g button{font-size:13px!important;line-height:1.3}'; document.head.appendChild(c); }
    return '<div class="wz' + (have ? ' have' : '') + '"><i>' + Array(Math.min(8, k.q) + 1).join('●') + '</i><b>' + k.n + '</b><small>' + k.d + '</small></div>'; }
  function learn(s, k) { cards(s)[k.id] = 1; if (window.V7Hyojo) V7Hyojo.toast('習得秘技「' + k.n + '」'); if (V7Duel.K.filter(function (x) { return x.cls === 'blade'; }).every(function (x) { return f0(s)[x.id]; })) feat('tk_blade', '天下一劍豪・萬劍歸宗', '劍豪', '刀劍的每一式秘技都已了然於胸，再無一人能教你什麼。'); }
  function f0(s) { return s.flags.cards || {}; }

  /* 流派：[流派名, 武器類, 第幾組] */
  var RYU = { 0: ['新陰流', 'blade', 0], 1: ['稻葉砲術', 'gun', 0], 4: ['根來砲術', 'gun', 0], 8: ['京八流', 'blade', 1], 9: ['寶藏院流槍術', 'spear', 0], 10: ['雜賀砲術', 'gun', 0], 11: ['日置流弓術', 'bow', 0], 14: ['小田原弓術', 'bow', 0], 15: ['今川流槍術', 'spear', 0], 24: ['越後長槍', 'spear', 0], 25: ['新當流', 'blade', 2], 26: ['馬庭念流', 'blade', 0], 27: ['香取神道流', 'blade', 1], 31: ['中條流', 'blade', 2], 38: ['安藝流弓術', 'bow', 0], 44: ['肥後派', 'blade', 1], 5: ['薩摩野太刀', 'blade', 2], 41: ['土佐一領槍', 'spear', 0], 43: ['南蠻砲術', 'gun', 0] };
  var SATO = { 11: '甲賀', 3: '伊賀', 14: '風魔', 12: '透波', 13: '戶隱', 4: '根來', 28: '黑脛巾', 37: '鉢屋', 38: '座頭', 24: '軒猿', 48: '黑山', 57: '細作營', 59: '解煩營', 16: '無當', 45: '飛燕', 5: '山潛', 32: '偷組' };
  function school(k) {
    var r = RYU[k]; if (r) return { n: r[0], cls: r[1], g: r[2] }; var c = ['blade', 'spear', 'bow', 'blade', cn(k) ? 'talis' : 'gun'][hash('ry' + k) % 5];
    return { n: K().by[k].n + { blade: cn(k) ? '劍館' : '劍術', spear: '槍術', bow: '弓術', gun: '砲術', talis: '道法' }[c], cls: c, g: hash('g' + k) % 3 };
  }
  function teach(o, k) { return all().filter(function (c, i) { return c.cls === o.cls && (o.cls !== 'blade' || (+c.id.slice(1)) % 3 === o.g) || c.cls === 'any' && c.st === 'lv' && (+c.id.slice(1)) % 4 === (k % 4); }); }
  function master(s, k) { var a = CK[school(k).cls], L = (G.data.characters || []).filter(function (c) { return (c.world === '三國') === cn(k) && V7Hero.cid() !== c.id && !V7Kuni.taken(s, c.id); }).sort(function (x, y) { var f = function (c) { return ((c.技藝熟練 || {})[a] || 0) + (c.武力 || 0) * 0.5 + (c.初始據點 === K().by[k].n ? 40 : 0); }; return f(y) - f(x); }); return L[hash('ms' + k) % Math.min(18, L.length)]; }
  function ry(s, k) { var f = s.flags; f.ryu = f.ryu || {}; return f.ryu[k] = f.ryu[k] || { a: 0 }; }
  function drawRyu() {
    var b = $('ryu-panel'); if (!b) return; var s = G.state, k = here(s), o = school(k), m = master(s, k), r = ry(s, k), T = teach(o, k), have = cards(s), inka = s.flags.inka || {}, dis = free() ? '' : ' disabled', h = '';
    h += '<p><b>' + esc(o.n) + '</b>（' + V7Duel.C[o.cls].n + '）　師範 <b>' + esc(m.name) + '</b>　交情 <b>' + r.a + '</b>' + (r.in ? '　已入門' : '') + (inka[k] ? '　<b style="color:#a33">印可</b>' : '') + '　體力 ' + Math.round(vit(s)) + '</p>';
    if (r.ban) h += '<p>你曾踢破這家的門板，師範不願再見你。</p>';
    else h += '<p><button class="btn-primary" data-y="spar"' + dis + '>一起稽古（5 日，' + CK[o.cls] + ' 上升）</button> ' + (r.in ? '' : '<button class="btn-primary" data-y="enter"' + (r.a >= 25 && free() ? '' : ' disabled') + '>請求入門（交情 25）</button> ') + '<button class="btn-primary" data-y="break"' + dis + '>踢館：與師範決勝負</button></p>';
    h += '<p>這裡教的秘技：</p><div class="wz-g">' + T.map(function (c) { var ok = r.in && !have[c.id] && lvFor(s, c) >= c.lv && r.a >= 20 + c.lv * 10; return '<div>' + cardHtml(c, have[c.id]) + (have[c.id] ? '<em>已會</em>' : r.in ? '<button data-lc="' + c.id + '"' + (ok && free() ? '' : ' disabled') + '>傳授<br>交情' + (20 + c.lv * 10) + '・' + skillOf(c) + c.lv + '</button>' : '') + '</div>'; }).join('') + '</div>';
    h += '<p><small>學會這裡六成以上的秘技，師範會授予印可。有了印可，才能在自宅開道場、當兵法指南役。</small></p>';
    var hk = V7Kuni.owner(s, k); if (Object.keys(inka).length && s.stats.名望 >= 60 && hk >= 0 && V7Kuni.capital(s, hk) === k) h += '<p>' + (s.flags.shinan === hk ? '你是' + K().fac[hk].n + '的兵法指南役，每月 20 貫。' : '<button data-y="shinan"' + dis + '>向' + K().fac[hk].n + '自薦為兵法指南役</button>') + '</p>';
    var gk = cn(k) ? 23 : 8; h += '<p><b>御前試合</b>：每年三月在' + kn(gk) + '，四戰全勝者天下無雙。' + (k === gk && s.month === 3 && s.flags.gozen !== s.year ? ' <button class="btn-primary" data-y="gozen"' + (s.stats.名望 >= 40 && free() ? '' : ' disabled') + '>報名（名望 40）</button>' : '') + '</p>';
    h += '<p>門弟 <b>' + (s.flags.fol || 0) + '</b>　弟子 <b>' + (s.flags.deshi || []).length + '</b>　已會秘技 <b>' + Object.keys(have).length + '</b>／' + all().length + '</p><p class="lf-m">' + (msg.ryu || '') + '</p>';
    b.innerHTML = h; b.querySelectorAll('[data-lc]').forEach(function (e) { e.onclick = function () { var c = all().filter(function (x) { return x.id === e.dataset.lc; })[0]; act('ryu', function (st) { learn(st, c); var T2 = teach(o, k), n = T2.filter(function (x) { return cards(st)[x.id]; }).length, t = '師範傳下「' + c.n + '」。'; if (n >= T2.length * 0.6 && !(st.flags.inka || {})[k]) { st.flags.inka = st.flags.inka || {}; st.flags.inka[k] = 1; fame(st, 5); t += '並授予' + o.n + '印可狀！名望 +5。'; } return { ok: true, message: t }; }, 10); }; });
    b.querySelectorAll('[data-y]').forEach(function (e) { e.onclick = function () { ryAct(e.dataset.y, k, o, m, r); }; });
  }
  function sparShow(master, then) { // v8.37 稽古：兩人在道場一招一招對練
    if ($('hm-ov')) return; var o = document.createElement('div'); o.id = 'hm-ov'; homeCss(); o.style.cssText = 'background:linear-gradient(#0004,#0008),url(../assets/bg/dojo.jpg) center/cover;overflow:hidden';
    var P = function (a) { return '../assets/act/sengoku_samurai_' + a + '.webp'; }, fig = function (side, n) { return '<figure style="position:absolute;bottom:26%;' + side + ':6%;width:44%;margin:0;text-align:center;font-size:18px;transition:transform .18s"><img src="' + P('idle') + '" alt="" style="width:100%;' + (side === 'right' ? 'transform:scaleX(-1)' : '') + '"><figcaption>' + esc(n) + '</figcaption></figure>'; };
    o.innerHTML = '<b style="position:absolute;top:12%"></b>' + fig('left', V7Hero.name()) + fig('right', master); document.body.appendChild(o); var F = o.querySelectorAll('figure'), n = 0;
    ['attack', 'hit'].forEach(function (a) { new Image().src = P(a); });
    var t = setInterval(function () { n++; var who = n % 2; [0, 1].forEach(function (i) { var hit = i !== who; F[i].querySelector('img').src = P(hit ? (n % 3 ? 'idle' : 'hit') : 'attack'); F[i].style.transform = hit ? 'none' : 'translateX(' + (i ? -16 : 16) + '%)'; }); o.firstChild.textContent = '稽古　第 ' + Math.ceil(n / 2) + ' 日'; if (n >= 10) { clearInterval(t); setTimeout(function () { o.remove(); then(); }, 300); } }, 360);
  }
  function ryAct(y, k, o, m, r) {
    if (y === 'spar' && free() && !G.state.flags.sick && vit(G.state) >= 15) return sparShow(m.name, function () { ryDo(y, k, o, m, r); });
    ryDo(y, k, o, m, r);
  }
  function ryDo(y, k, o, m, r) {
    if (y === 'spar') return act('ryu', function (s) { if (s.flags.sick) return { ok: false, message: '病著呢，師範要你回去躺好。' }; if (vit(s) < 15) return { ok: false, message: '累得抬不起手，先休養。' }; tire(s, 10); var q = ry(s, k), g = 5 + Math.round(ab(s, '魅力') / 20); q.a = cl(q.a + g, 0, 100); up(s, CK[o.cls], 2); if (s.abil && Math.random() < 0.3) s.abil.武力 = cl(s.abil.武力 + 1, 0, 100); return { ok: true, message: '與' + m.name + '對練五日。' + CK[o.cls] + ' +2、交情 +' + g + '、體力 −10。' }; }, 5);
    if (y === 'enter') return act('ryu', function (s) { ry(s, k).in = 1; return { ok: true, message: m.name + '點頭：「從今天起，你是' + o.n + '的弟子。」' }; }, 1);
    if (y === 'shinan') return act('ryu', function (s) { var f = V7Kuni.owner(s, k); if (Math.random() < 0.3 + s.stats.名望 / 200) { s.flags.shinan = f; return { ok: true, message: K().fac[f].n + '聘你為兵法指南役，每月 20 貫。' }; } return { ok: true, message: '對方說要再想想。' }; }, 5);
    if (!free()) return;
    if (y === 'break') { if (G.state.flags.sick) { msg.ryu = '病著不能踢館。'; return R(); } return V7Grid2.startDuel(G, R, { bId: m.id, scene: 'dojo', done: function (won, fl) { act('ryu', function (s) { var q = ry(s, k); if (won) { q.ban = 1; q.in = 0; var n = 60 + rnd(80) + s.stats.名望; s.flags.fol = (s.flags.fol || 0) + n; fame(s, 4); var t = '擊敗' + m.name + '！名望 +4，門弟 +' + n + '。'; if (Math.random() < 0.35) t += addDeshi(s, m); chkFol(s); return { ok: true, message: t }; } if (fl) return { ok: true, message: '見好就收，兩邊都沒丟臉。' }; q.a = cl(q.a + 5, 0, 100); fame(s, -2); return { ok: true, message: '敗給' + m.name + '，名望 −2。師範倒是記住了你（交情 +5）。' }; }, 3); } }); }
    if (y === 'gozen') { G.state.flags.gozen = G.state.year; var w = cn(k), P = (G.data.characters || []).filter(function (c) { return (c.world === '三國') === w && c.id !== V7Hero.cid() && !V7Kuni.taken(G.state, c.id); }).sort(function (a, b) { return a.武力 - b.武力; }), n = P.length; return V7Grid2.tourney(G, R, [0.6, 0.78, 0.9, 0.985].map(function (q) { return P[Math.min(n - 1, Math.floor(n * q) + rnd(3))].id; }), '御前試合', function (res, i) { act('ryu', function (s) { if (res === 'win') { fame(s, 15); s.gold += 500; feat('tk_gozen', '天下無雙・御前試合優勝', '劍豪', '在天子御前連勝四場，當世再無敵手。'); return { ok: true, message: '御前試合優勝！名望 +15、賞金 500 貫。' }; } fame(s, i); return { ok: true, message: '御前試合止步第 ' + (i + 1) + ' 戰' + (i ? '，名望 +' + i : '') + '。' }; }, 5); }); }
  }
  function addDeshi(s, m) { s.flags.deshi = s.flags.deshi || []; if (s.flags.deshi.indexOf(m.id) >= 0) return ''; s.flags.deshi.push(m.id); s.affinity[m.id] = cl((s.affinity[m.id] || 0) + 20, 0, 100); if (s.flags.deshi.length >= 20) feat('tk_deshi', '天下一劍豪・桃李滿天下', '劍豪', '二十位名手尊你為師，你的劍路傳遍諸國。'); return m.name + '心服口服，拜你為師。'; }
  function chkFol(s) { if ((s.flags.fol || 0) >= 10000) feat('tk_fol', '天下一劍豪・萬人之師', '劍豪', '門弟破萬，各國道場都掛著你的名牌。'); }

  /* 忍里 */
  function drawSato() {
    var b = $('sato-panel'); if (!b) return; var s = G.state, k = here(s), n = SATO[k], have = cards(s), h; if (!n) { b.innerHTML = '<p>' + kn(k) + '沒有忍里。聽說' + Object.keys(SATO).filter(function (i) { return cn(+i) === cn(k); }).map(function (i) { return kn(+i) + '的' + SATO[i]; }).join('、') + '有忍者聚居。</p>'; return; }
    var T = all().filter(function (c) { return (c.cls === 'kunai' || c.cls === 'chain' || c.cls === 'any' && c.st === 'nin') && hash(c.id) % 4 !== k % 4; }), p = (s.flags.path || {}).id === 'ninja', dis = free() ? '' : ' disabled';
    h = '<p><b>' + n + '之里</b>　忍術 Lv' + lv(s, '忍術') + (p ? '　同道中人，肯教你。' : '　外人只能偷學：被發現就得打出去。') + '</p><p><button class="btn-primary" data-n="train"' + dis + '>修業場修練（5 日' + (p ? '' : '，30 貫') + '）</button></p>' + T.map(function (c) { return '<div>' + cardHtml(c, have[c.id]) + (have[c.id] ? ' 已會' : ' <button data-ns="' + c.id + '"' + (lvFor(s, c) >= c.lv && free() ? '' : ' disabled') + '>' + (p ? '學習（10 日）' : '潛入偷學（5 日）') + '（忍術 Lv' + c.lv + '）</button>') + '</div>'; }).join('') + '<p class="lf-m">' + (msg.sato || '') + '</p>';
    b.innerHTML = h; var tr = b.querySelector('[data-n]'); tr.onclick = function () { act('sato', function (s) { if (s.flags.sick) return { ok: false, message: '病著不能修行。' }; if (!p && s.gold < 30) return { ok: false, message: '錢不夠。' }; if (!p) s.gold -= 30; tire(s, 10); up(s, '忍術', 3); return { ok: true, message: '走梁、潛水、擲鏢，五日下來渾身是傷。忍術 +3、體力 −10。' }; }, 5); };
    b.querySelectorAll('[data-ns]').forEach(function (e) { e.onclick = function () { var c = all().filter(function (x) { return x.id === e.dataset.ns; })[0], got = function (st) { learn(st, c); if (all().filter(function (x) { return x.cls === 'kunai' || x.cls === 'chain' || x.cls === 'any' && x.st === 'nin'; }).every(function (x) { return cards(st)[x.id]; })) feat('tk_ninja', '天下一忍者・百術皆通', '忍者', '各里秘傳的忍術，你一個人全都會了。'); }; if (!free()) return; if (p) return act('sato', function (st) { got(st); return { ok: true, message: '學會「' + c.n + '」。' }; }, 10);
      if (Math.random() < 0.3 + lv(G.state, '忍術') * 0.11) return act('sato', function (st) { got(st); return { ok: true, message: '伏在梁上看了三夜，偷學到「' + c.n + '」。' }; }, 5);
      V7Grid2.brawl(G, R, { n: 2, lv: 5, name: n + '忍者', title: '偷學被發現', cls: 'kunai', scene: 'castle', solo: 1, done: function (w) { act('sato', function (st) { if (w) { got(st); return { ok: true, message: '打倒守衛，帶著「' + c.n + '」的要訣脫身。' }; } return { ok: true, message: '狼狽逃出忍里。' }; }, 5); } }); }; });
  }

  /* ================= 工作與賭博 ================= */
  function board(s) {
    var k = here(s), key = k + ':' + absM(s); if (s.flags.jobs && s.flags.jobs.key === key) return s.flags.jobs; var L = [], t, h, r = (s.career && s.career.rankLevel) || 0, base = 30 + s.stats.名望 * 0.5;
    t = near(s, k, 2, 5); if (t != null) { h = hops(k, t); L.push({ g: '座', k: 'carry', to: t, days: 12 + h * 9, pay: Math.round(35 + h * 24 + base * 0.3), t: '交易品輸送：把貨送到' + kn(t) }); }
    t = near(s, k, 1, 3); if (t != null) { h = hops(k, t); L.push({ g: '座', k: 'survey', to: t, days: 20 + h * 14, pay: Math.round(35 + h * 30), t: '特產調查：看看' + kn(t) + '的市面，再回來報告' }); }
    L.push({ g: '座', k: 'debt', days: 20, pay: Math.round(45 + base * 0.5), hot: rnd(3), t: '討債：城裡有人欠錢不還' });
    L.push({ g: '酒場', k: 'bandit', days: 25, n: 2 + rnd(2), pay: Math.round(80 + base), t: '山賊退治：近郊有賊窩' }); L.push({ g: '酒場', k: 'guard', days: 25, pay: Math.round(55 + base * 0.6), t: '用心棒：替店家守十天場子' });
    t = near(s, k, 2, 4); if (t != null) { h = hops(k, t); L.push({ g: '酒場', k: 'escort', to: t, days: 14 + h * 9, pay: Math.round(75 + h * 32 + base * 0.4), t: '商人護衛：護送商隊到' + kn(t) }); }
    L.push({ g: '酒場', k: 'revenge', days: 25, n: 1, pay: Math.round(90 + base), t: '助太刀：幫人報仇，對手武藝不低' });
    t = near(s, k, 1, 3); if (t != null) { h = hops(k, t); L.push({ g: '座', k: 'treasure', to: t, days: 30 + h * 14, pay: Math.round(110 + h * 34 + base * 0.6), n: 0, t: '尋寶：聽說' + kn(t) + '有件失落的' + ['茶入', '名刀', '古鏡', '經卷', '香爐'][rnd(5)] }); }
    var W = warNear(s, k); if (W) { h = hops(k, W.to); L.push({ g: '酒場', k: 'merc', to: W.to, f: W.f, foe: W.foe, days: 25 + h * 10, pay: Math.round(130 + h * 26 + base), t: '助陣：到' + kn(W.to) + '替' + fcn(W.f) + '打' + fcn(W.foe) }); }
    if (s.flags.michi === 'tea') L.unshift({ g: '座', k: 'chakai', days: 20, pay: Math.round(60 + base), t: '茶會委託：城下富商想請你主持一席茶' });
    if (s.flags.michi === 'ken') L.unshift({ g: '座', k: 'shinan', days: 20, pay: Math.round(70 + base), t: '指南委託：有劍士上門求教，當場較量' });
    return s.flags.jobs = { key: key, L: L };
  }
  function warNear(s, k) { // 附近兩家相鄰的勢力：替攻方出陣。不碰自己的主家與領地
    var me = V7Kuni.myFac(s), L = []; K().kuni.forEach(function (q) { if (q.land !== K().by[k].land) return; var o = V7Kuni.owner(s, q.i), h = hops(k, q.i); if (o == null || o < 0 || o === me || h > 3) return; V7Kuni.neighbors(q.i).forEach(function (j) { var f = V7Kuni.owner(s, j); if (f != null && f >= 0 && f !== o && f !== me) L.push({ to: q.i, f: f, foe: o }); }); }); return L.length ? L[rnd(L.length)] : null;
  }
  function endJob(s, ok, t) { var j = s.flags.job; s.flags.job = null; if (ok) { s.gold += j.pay; fame(s, 1); s.flags.jobN = (s.flags.jobN || 0) + 1; return { ok: true, message: t + '酬勞 ' + j.pay + ' 貫、名望 +1。' }; } fame(s, -1); return { ok: true, message: t + '這份差事砸了，名望 −1。' }; }
  (function () { var e = document.createElement('style'); e.textContent = '.jb{background:linear-gradient(#7a5532,#5f3f22);border:3px solid #3f2813;border-radius:8px;padding:8px 12px 14px;margin:0 0 12px;box-shadow:inset 0 2px 12px #0007}.jb h4{margin:0 0 9px;color:#ffe3a0;font-size:17px}.jb-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}#job-panel .jb-n{position:relative;background:#fdf4de;border:1px solid #cbb081;border-radius:2px;box-shadow:0 4px 9px #0008;padding:15px 9px 9px;margin:0;text-align:center;color:#3a2412;transform:rotate(var(--r));font-family:inherit;cursor:pointer;transition:transform .12s;display:flex;flex-direction:column;align-items:center;gap:2px}#job-panel .jb-n:before{content:"";position:absolute;top:4px;left:50%;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:#b8342a;box-shadow:1px 2px 2px #0006}#job-panel .jb-n:hover{transform:scale(1.04)}.jb-n b{font-size:17px}.jb-n small{font-size:14px;line-height:1.4;color:#5d4a30}.jb-n span{margin-top:auto;padding-top:5px;font-size:14px;color:#7a6038}.jb-n em{font-style:normal;font-weight:700;color:#a5342b;margin-right:7px;font-size:16px}'; document.head.appendChild(e); })();
  function drawJob() {
    var b = $('job-panel'); if (!b) return; var s = G.state, k = here(s), B = board(s), j = s.flags.job, dis = free() ? '' : ' disabled', h = '';
    if (j) {
      var left = j.due - absD(s), all2 = j.days || Math.max(left, 1); h += '<div style="border:2px solid #d9b45a;border-radius:10px;padding:8px 12px;background:#fff8e6"><div style="text-align:center">' + (window.V7Ico ? V7Ico.svg({ carry: 'crate', survey: 'scope', debt: 'abacus', treasure: 'jar', bandit: 'sword', guard: 'spear', escort: 'compass', merc: 'helmet' }[j.k] || 'scroll', 58) : '') + '<div style="height:10px;background:#e2d5ac;border-radius:5px;overflow:hidden;margin:4px 0"><div style="height:100%;background:#0047AB;width:' + Math.max(4, Math.min(100, left / all2 * 100)) + '%"></div></div></div><b>' + esc(j.t) + '</b>　酬勞 ' + j.pay + ' 貫　剩 <b>' + left + '</b> 日<br>'; var B1 = function (d, t) { return '<button class="btn-primary" data-j="' + d + '"' + dis + '>' + t + '</button> '; };
      if (j.k === 'carry' || j.k === 'escort') h += k === j.to ? B1('arrive', '交差') : '到' + kn(j.to) + '交差。'; else if (j.k === 'survey') h += !j.seen ? (k === j.to ? B1('look', '走訪市集（3 日）') : '先去' + kn(j.to) + '。') : k === j.from ? B1('report', '回報') : '回' + kn(j.from) + '報告。';
      else if (j.k === 'treasure') h += j.got ? (k === j.from ? B1('deal', '交貨') : '東西到手了，回' + kn(j.from) + '交給座頭。') : k === j.to ? B1('ask', '向耆老打聽（3 日）') + B1('dig', '去找（5 日）') + '　線索 ' + j.n + '／3' : '先去' + kn(j.to) + '。';
      else if (j.k === 'merc') h += k === j.to ? B1('war', '披掛上陣') : '到' + kn(j.to) + '的軍營報到。'; else if (k !== j.from) h += '得回到' + kn(j.from) + '才能動手。'; else if (j.k === 'debt') h += '對方是個' + ['吃軟不吃硬的老實人', '欺善怕惡的無賴', '滿口歪理的算盤精'][j.hot] + '。<br>' + B1('d0', '好言相勸（交涉）') + B1('d1', '拍桌威嚇（武力）') + B1('d2', '把帳一筆筆算清（算術）'); else h += B1('fight', j.k === 'guard' ? '開始守夜（10 日）' : j.k === 'chakai' ? '點茶（5 日）' : j.k === 'shinan' ? '下場較量' : '動身');
      h += '<br><button data-j="quit"' + dis + '>推掉（名望 −1）</button></div>';
    } else h += ['座', '酒場'].map(function (g) { var M = B.L.filter(function (x) { return x.g === g; }); return M.length ? '<div class="jb"><h4>' + g + '的委託</h4><div class="jb-g">' + M.map(function (x, i) { var a = x.t.split('：'); return '<button class="jb-n" style="--r:' + [-1.4, 0.9, -0.5, 1.5, -1][i % 5] + 'deg" data-tk="' + B.L.indexOf(x) + '"' + dis + '>' + V7Ico.svg({ carry: 'crate', survey: 'scroll', debt: 'abacus', treasure: 'jar', bandit: 'club', guard: 'lamp', escort: 'cart', revenge: 'duel', merc: 'flag', chakai: 'jar', shinan: 'duel' }[x.k], 54) + '<b>' + esc(a[0]) + '</b><small>' + esc(a.slice(1).join('：')) + '</small><span><em>' + x.pay + ' 貫</em>' + x.days + ' 日內</span></button>'; }).join('') + '</div></div>' : ''; }).join('');
    h += '<p class="lf-m">' + (msg.job || '') + '</p><p>體力 <b>' + Math.round(vit(s)) + '</b>' + (s.flags.sick ? '　<b style="color:#a33">生病中</b>' : '') + '　<button data-inn="1"' + dis + '>投宿三晚（12 貫，體力 +30）</button></p>';
    b.innerHTML = h; b.querySelectorAll('[data-tk]').forEach(function (e) { e.onclick = function () { act('job', function (st) { var x = board(st).L.splice(+e.dataset.tk, 1)[0]; x.due = absD(st) + x.days; x.from = here(st); st.flags.job = x; return { ok: true, message: '接下「' + x.t + '」。' }; }, 0); }; });
    var inn = b.querySelector('[data-inn]'); inn.onclick = function () { act('job', function (st) { if (st.gold < 12) return { ok: false, message: '錢不夠住店。' }; st.gold -= 12; tire(st, -30); return { ok: true, message: '熱水、熱飯、乾淨被褥。體力 +30。' }; }, 3); };
    b.querySelectorAll('[data-j]').forEach(function (e) { e.onclick = function () { jobAct(e.dataset.j); }; });
  }
  function jobAct(a) {
    var s = G.state, j = s.flags.job; if (!j || !free()) return;
    if (a === 'quit') return act('job', function (st) { return endJob(st, false, '你推掉了差事。'); }, 0);
    if (a === 'look') return act('job', function (st) { st.flags.job.seen = 1; up(st, '算術', 1); return { ok: true, message: '記下了' + K().by[j.to].sp + '的行情。回去報告吧。' }; }, 3);
    if (a === 'report') return act('job', function (st) { return endJob(st, true, '座頭連連點頭。'); }, 0);
    if (a === 'deal') return act('job', function (st) { return endJob(st, true, '座頭捧著看了半天，捨不得放下。'); }, 0);
    if (a === 'ask') return act('job', function (st) { var x = st.flags.job, ok = Math.random() < cl(0.35 + (sk(st, '交涉') + ab(st, '智力')) / 260, 0.35, 0.95); if (ok) { x.n = Math.min(3, x.n + 1); up(st, '交涉', 1); } return { ok: true, message: ok ? ['老僧說，寺裡的舊帳冊提過它。', '賣茶婆婆記得那戶人家搬去了山腳。', '樵夫指了指谷底：「就在那棵歪松下面。」'][x.n - 1] : '問了一圈，各說各話。' }; }, 3);
    if (a === 'dig') { if (Math.random() < 0.12 + j.n * 0.24) { var got = function (st) { st.flags.job.got = 1; return { ok: true, message: '東西到手了！' }; }; return Math.random() < 0.4 ? V7Grid2.brawl(G, R, { n: 2, lv: 3, name: '盜墓賊', title: '有人搶先一步', solo: 1, done: function (w) { act('job', w ? got : function (st) { return endJob(st, false, '東西被搶走了。'); }, 5); } }) : act('job', got, 5); } return act('job', function (st) { tire(st, 6); return { ok: true, message: '挖了半天，只有石頭。先多打聽線索比較好。' }; }, 5); }
    if (a === 'war') { if (V7Kuni.owner(s, j.to) !== j.foe) return act('job', function (st) { st.flags.job = null; st.gold += 30; return { ok: true, message: '這座城已經易主，仗不用打了。對方付了路費 30 貫。' }; }, 0);
      return V7Campaign.serve(j.to, 'atk', j.f, j.foe).then(function (r) { act('job', function (st) { if (!r) { st.flags.job = null; return { ok: true, message: '兩軍對望了幾日，各自收兵。這趟白跑了。' }; } up(st, '兵法', r.won ? 2 : 1); if (r.won && r.kill > 150) st.flags.job.pay = Math.round(st.flags.job.pay * 1.3); return endJob(st, r.won, r.won ? (r.kill > 150 ? '你的備隊殺得最兇，軍奉行多添了三成賞錢。' : '打贏了，軍奉行當場發錢。') : '這一仗打輸了。'); }, 5); }); }
    if (a === 'arrive') { if (j.k === 'escort' && !j.amb) { j.amb = 1; return V7Grid2.brawl(G, R, { n: 2 + rnd(2), lv: 3, name: '劫匪', title: '商隊遇襲：保護商隊主人', ally: '商隊主人', vip: 1, done: function (w) { act('job', function (st) { return endJob(st, w, w ? '擊退埋伏，商隊平安進城。' : '商隊主人受了重傷，貨也被搶走了。'); }, 1); } }); } return act('job', function (st) { return endJob(st, true, '貨物點交完畢。'); }, 0); }
    if (a[0] === 'd') { var w = +a[1], sc = [sk(s, '交涉') * 0.6 + ab(s, '外交') * 0.4, ab(s, '武力'), sk(s, '算術') * 0.6 + ab(s, '智力') * 0.4][w], p = cl(0.12 + sc / 160 + (w === j.hot ? 0.35 : 0), 0.1, 0.95); if (Math.random() < p) return act('job', function (st) { up(st, ['交涉', '武藝', '算術'][w], 1); return endJob(st, true, '對方乖乖還錢。'); }, 3); if (w !== 1) { j.hot = rnd(3); return act('job', function () { return { ok: true, message: '白費唇舌，改天再來。' }; }, 3); } return V7Grid2.brawl(G, R, { n: 2, lv: 2, name: '打手', title: '討債惹出麻煩', solo: 1, done: function (x) { act('job', function (st) { return endJob(st, x, x ? '打手全躺下，欠債的當場還錢。' : '反被打了出來。'); }, 3); } }); }
    if (j.k === 'chakai') return act('job', function (st) { var ok = Math.random() < cl(0.3 + sk(st, '茶道') / 140, 0.3, 0.95); up(st, '茶道', 2); tire(st, 5); return endJob(st, ok, ok ? '一席茶下來，滿座安靜了好一會兒。' : '火候沒顧好，客人客氣地告辭了。'); }, 5);
    if (j.k === 'shinan') return V7SanDuel.duel({ b: { n: '求教的劍士', 武: 45 + rnd(30) }, title: '指南較量', bg: 'dojo', done: function (w) { act('job', function (st) { up(st, '武藝', w ? 2 : 1); return endJob(st, w, w ? '對方收劍行禮，心服口服。' : '這一場是對方贏了。'); }, 3); } });
    if (j.k === 'guard' && Math.random() < 0.35) return act('job', function (st) { return endJob(st, true, '十天平安無事。'); }, 10);
    V7Grid2.brawl(G, R, { n: j.k === 'guard' ? 2 : j.n, lv: j.k === 'revenge' ? 7 : 3, name: j.k === 'revenge' ? '仇家' : j.k === 'guard' ? '鬧事浪人' : '山賊', title: j.t.split('：')[0] + (j.k === 'revenge' ? '：別讓苦主倒下' : ''), vip: j.k === 'revenge', solo: j.k !== 'bandit', ally: j.k === 'revenge' ? '苦主' : null, done: function (w, fl) { act('job', function (st) { return endJob(st, w, w ? '事情辦妥了。' : fl ? '你抽身離開。' : '你被打倒在地。'); }, j.k === 'guard' ? 10 : 4); } });
  }

  /* ================= 自宅 ================= */
  var WORKS = { dojo: ['道場', 1000, '武藝', function (s) { return Object.keys(s.flags.inka || {}).length ? '' : '要先在某個流派拿到印可'; }], tea: ['茶室', 600, '茶道', function (s) { return lv(s, '茶道') >= 3 ? '' : '茶道要 Lv3'; }], clinic: ['診療所', 500, '醫術', function (s) { return lv(s, '醫術') >= 3 ? '' : '醫術要 Lv3'; }], forge: ['鍛冶場', 700, '鍛冶', function (s) { return lv(s, '鍛冶') >= 3 ? '' : '鍛冶要 Lv3'; }] };
  function hs(s) { var f = s.flags; return f.house || (f.house = { k: here(s), bank: 0, rep: 0 }); }
  /* v8.36 自宅：屋裡的東西用點的；休養、閉關先看日子過去 */
  function homeCss() { if ($('hm-css')) return; var c = document.createElement('style'); c.id = 'hm-css'; c.textContent = '.hm-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:6px 0}.hm-g button{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:2px;min-width:0;padding:8px 2px;background:#fff8e6;border:2px solid #b8a273;border-radius:8px;color:#222;font-size:16px}.hm-g button svg,.hm-g button img{width:46px;height:46px}.hm-g button small{font-size:13px;color:#6d5a35;white-space:normal}.hm-g button[disabled]{opacity:.45}#hm-ov{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#f6e7b8;font-size:30px;transition:background .5s}#hm-ov .d{width:70%;height:10px;background:#3a3426;border-radius:5px;overflow:hidden}#hm-ov .d i{display:block;height:100%;width:0;background:#e0b23c}'; document.head.appendChild(c); }
  function obj(k, n, t, attr, off) { return '<button ' + attr + (off ? ' disabled' : '') + '>' + (window.V7Ico ? V7Ico.svg(k, 46) : '') + '<b>' + n + '</b><small>' + t + '</small></button>'; }
  function passDays(title, days, then) { if ($('hm-ov')) return; var o = document.createElement('div'); o.id = 'hm-ov'; o.innerHTML = '<b></b><div class="d"><i></i></div>'; document.body.appendChild(o); var n = 0, t = setInterval(function () { n++; o.style.background = n % 2 ? 'rgba(8,10,30,.93)' : 'rgba(60,48,30,.9)'; o.firstChild.textContent = title + '　第 ' + n + ' 日'; o.querySelector('i').style.width = (n / days * 100) + '%'; if (n >= days) { clearInterval(t); setTimeout(function () { o.remove(); then(); }, 260); } }, 230); }
  function drawHome() {
    var b = $('home-panel'); if (!b) return; var s = G.state, k = here(s), H = hs(s), dis = free() ? '' : ' disabled', off = !free(), spots = [], sheets = []; homeCss();
    var btn = function (a, t, no) { return '<button class="btn-primary" data-h="' + a + '"' + (no || off ? ' disabled' : '') + '>' + t + '</button> '; };
    if (k !== H.k) { spots.push({ id: 'move', ic: 'compass', n: '搬家', sub: '到' + kn(k), x: 50, y: 45 }); sheets.push({ id: 'move', title: '搬到' + kn(k), html: '<p>現在的自宅在' + kn(H.k) + '。搬家 100 貫' + (H.w ? '，工房要重蓋' : '') + '。</p>' + btn('move', '搬過來（100 貫）', s.gold < 100) }); }
    else {
      spots.push({ id: 'bed', ic: 'cloth', n: '寢具', x: 17, y: 80 }, { id: 'bank', ic: 'gold', n: '金庫', sub: H.bank + ' 貫', x: 17, y: 57 }, { id: 'desk', ic: 'brush', n: '書案', x: 17, y: 34 }, { id: 'yard', ic: H.w ? { dojo: 'sword', tea: 'tea', clinic: 'herb', forge: 'dagger' }[H.w] : 'wood', n: H.w ? WORKS[H.w][0] : '屋後空地', x: 17, y: 11 });
      sheets.push({ id: 'bed', title: '寢具', html: '<p>休養 10 日，體力 +60。</p>' + btn('rest', '躺下休息') });
      sheets.push({ id: 'bank', title: '金庫　' + H.bank + ' 貫', html: '<p>身上的錢會被山賊搶，金庫裡的不會。</p>' + btn('in', '存入一半（' + Math.floor(s.gold / 2) + ' 貫）', s.gold < 2) + btn('out', '全部領出', !H.bank) });
      sheets.push({ id: 'desk', title: '書案', html: '<p>閉門 10 日鍛鍊能力（部將以上）。</p>' + btn('hone', '閉門鍛鍊') });
      var h = '';
      if (!H.w) h = '<div class="hm-g">' + Object.keys(WORKS).map(function (w) { var W = WORKS[w], no = W[3](s) || (s.gold < W[1] ? '錢不夠' : ''); return obj({ dojo: 'sword', tea: 'tea', clinic: 'herb', forge: 'dagger' }[w] || 'wood', W[0], W[1] + ' 貫' + (no ? '<br>' + no : ''), 'data-hw="' + w + '"', !!no || off); }).join('') + '</div>';
      else {
        h += '<p><b>' + WORKS[H.w][0] + '</b>　' + (H.w === 'dojo' ? '門弟 ' + (s.flags.fol || 0) + ' 人，每月束脩 ' + Math.round((s.flags.fol || 0) * 0.1) + ' 貫' : '名聲 ' + Math.floor(H.rep) + '／100') + '</p>';
        if (H.w === 'dojo') h += '<button class="btn-primary" data-h="teach"' + dis + '>親自教劍（10 日）</button>';
        if (H.w === 'tea') { var A = Object.keys(s.affinity).filter(function (i) { return G.getCharacterById(i) && V7World.same(i); }).sort(function (x, y) { return s.affinity[y] - s.affinity[x]; }).slice(0, 30), opt = function (n) { return '<select id="lf-g' + n + '">' + A.map(function (i, q) { return '<option value="' + i + '"' + (q === n ? ' selected' : '') + '>' + esc(G.getCharacterById(i).name) + '（' + s.affinity[i] + '）</option>'; }).join('') + '</select>'; }; h += A.length >= 2 ? '邀請 ' + opt(0) + ' 與 ' + opt(1) + ' <button class="btn-primary" data-h="party"' + dis + '>辦茶會（5 日，20 貫）</button>' : '<p>先結識至少兩個人。</p>'; }
        if (H.w === 'clinic') h += '<p>到町裡的<b>醫館</b>選「看診・出診」，就在自己的診療所替人看病，名聲會累積。</p>';
        if (H.w === 'forge') h += ['細心打一把（10 日，材料 40 貫）', '用上等玉鋼打（15 日，材料 120 貫；有 6 袋砂鐵只要 40 貫，品質更好）'].map(function (t, i) { return '<button class="btn-primary" data-fg="' + i + '"' + dis + '>' + t + '</button> '; }).join('') + '<p>名刀 ' + (H.fine || 0) + ' 把。名將的訂製在町裡的<b>鍛冶屋</b>接，用自家爐子不必付租金。</p>';
      }
      sheets.push({ id: 'yard', title: H.w ? WORKS[H.w][0] : '蓋一間工房', html: h });
    }
    V7Hot.draw(b, spots, sheets, '<span>' + kn(H.k) + '自宅</span><span>體力 ' + Math.round(vit(s)) + (s.flags.sick ? '・生病中' : '') + '</span>' + (msg.home ? '<span>' + msg.home + '</span>' : ''));
    b.querySelectorAll('[data-h]').forEach(function (e) { e.onclick = function () { var a = e.dataset.h; if (a === 'rest') passDays('歇息', 10, function () { homeAct(a); }); else if (a === 'hone' && V7Axis.cmdRank(G.state) >= 5 && !G.state.flags.sick && vit(G.state) >= 20) passDays('閉門鍛鍊', 10, function () { homeAct(a); }); else if (a === 'teach') passDays('道場教劍', 10, function () { homeAct(a); }); else homeAct(a); }; }); b.querySelectorAll('[data-hw]').forEach(function (e) { e.onclick = function () { act('home', function (st) { var w = WORKS[e.dataset.hw]; st.gold -= w[1]; H.w = e.dataset.hw; H.rep = 0; if (H.w === 'dojo' && !st.flags.fol) st.flags.fol = 20; return { ok: true, message: '自宅旁蓋起了' + w[0] + '。' }; }, 10); }; });
    b.querySelectorAll('[data-fg]').forEach(function (e) { e.onclick = function () { var i = +e.dataset.fg; act('home', function (st) { var c = [40, 120][i], fe = i && (st.flags.iron || 0) >= 6; if (fe) { st.flags.iron -= 6; c = 40; } if (st.gold < c) return { ok: false, message: '材料錢不夠。' }; st.gold -= c; tire(st, 12); up(st, '鍛冶', 1); var q = Math.round(sk(st, '鍛冶') * 0.6 + Math.random() * 40 + i * 12 + (fe ? 5 : 0)), v = Math.round([40, 120][i] * (0.6 + q / 45)); st.gold += v; H.rep = Math.min(100, H.rep + (q > 60 ? 3 : 1)); var t = '打出一把刀，品質 ' + q + '，賣得 ' + v + ' 貫。'; if (q >= 92) { H.fine = (H.fine || 0) + 1; fame(st, 3); t += '這是能傳世的名刀！名望 +3。'; if (H.fine >= 3) feat('tk_smith', '天下一名匠', '鍛冶', '三把名刀傳世，刀銘上都刻著你的名字。'); } return { ok: true, message: t }; }, i ? 15 : 10); }; });
  }
  function homeAct(a) {
    act('home', function (s) {
      var H = hs(s);
      if (a === 'move') { if (s.gold < 100) return { ok: false, message: '搬家要 100 貫。' }; s.gold -= 100; H.k = here(s); H.w = null; return { ok: true, message: '在' + kn(H.k) + '安了家。' }; }
      if (a === 'rest') { tire(s, -60); var c = s.flags.sick && Math.random() < 0.45; if (c) s.flags.sick = 0; return { ok: true, message: '在家靜養十日，體力 +60。' + (c ? '病也好了。' : '') }; }
      if (a === 'in') { var n = Math.floor(s.gold / 2); s.gold -= n; H.bank += n; return { ok: true, message: '存入 ' + n + ' 貫。' }; } if (a === 'out') { var m = H.bank; s.gold += m; H.bank = 0; return { ok: true, message: '領出 ' + m + ' 貫。' }; }
      if (a === 'hone') { if (V7Axis.cmdRank(s) < 5) return { ok: false, message: '部將以上才有這樣的宅邸。' }; if (s.flags.sick || vit(s) < 20) return { ok: false, message: '身子撐不住，先休養。' }; tire(s, 15); var L = ['統御', '武力', '智力', '政治', '外交', '魅力'].sort(function (x, y) { return ab(s, x) - ab(s, y); }), t = L[rnd(3)]; s.abil[t] = cl(s.abil[t] + 1, 0, 100); return { ok: true, message: '閉門十日，' + t + ' +1、體力 −15。' }; }
      if (a === 'teach') { if (s.flags.sick) return { ok: false, message: '病著不能教劍。' }; tire(s, 12); var g = Math.round(15 + lv(s, '武藝') * 8 + s.stats.名望 * 0.5 + (s.flags.fol || 0) * 0.05); s.flags.fol = (s.flags.fol || 0) + g; up(s, '武藝', 1); chkFol(s); return { ok: true, message: '慕名而來的人擠滿道場，門弟 +' + g + '、體力 −12。' }; }
      if (a === 'party') { var x = $('lf-g0').value, y = $('lf-g1').value; if (x === y) return { ok: false, message: '要請兩位不同的客人。' }; if (s.gold < 20) return { ok: false, message: '茶點錢不夠。' }; s.gold -= 20; var v = 4 + lv(s, '茶道') * 2; [x, y].forEach(function (i) { s.affinity[i] = cl(s.affinity[i] + v, 0, 100); }); up(s, '茶道', 1); H.rep = Math.min(100, H.rep + 2 + lv(s, '茶道') * 0.5); if (H.rep >= 100) feat('tk_tea', '天下一茶人', '茶人', '大名爭相求你一席茶，小小茶室裡定過幾國的和戰。'); return { ok: true, message: '兩位客人在茶室裡聊得投機。好感各 +' + v + '。' }; }
    }, { move: 5, rest: 10, hone: 10, teach: 10, party: 5 }[a] || 0);
  }

  /* ================= 名所冥想 ================= */
  function drawZen() { // 名所在大地圖上，要親自走到那裡才能冥想
    var b = $('zen-panel'); if (!b) return; var s = G.state, q0 = K().by[here(s)], k = K().kuni.filter(function (q) { return q.land === q0.land && /[山瀑寺]/.test(V7Land.SEE[q.i][1]); }).sort(function (a, c) { return Math.hypot(a.x - q0.x, a.y - q0.y) - Math.hypot(c.x - q0.x, c.y - q0.y); })[0].i, S = V7Land.SEE[k], z = (s.flags.zen || {})[k] || 0; b.innerHTML = '<p>山、瀑布、寺社最適合獨自靜坐，常有人在那裡悟出新招。離這裡最近的是<b>' + kn(k) + '的' + S[0] + '</b>（坐過 ' + z + ' 次，同一處坐久了領悟會變少）。</p><button class="btn-primary" id="lf-zen">打開大地圖，看看怎麼走</button><p class="lf-m">' + (msg.zen || '') + '</p>';
    $('lf-zen').onclick = function () { $('sc-t-map').click(); setTimeout(function () { V7Map.open('sp:z:' + k); }, 300); };
  }
  function zen() { // 由 V7Land 在名所呼叫，回傳訊息
    var k = here(G.state), z = (G.state.flags.zen || {})[k] || 0; if (!free()) return '請先處理眼前的事件。';
    act('zen', function (st) { if (st.flags.sick) return { ok: false, message: '病著，坐不住。' }; st.flags.zen = st.flags.zen || {}; st.flags.zen[k] = z + 1; tire(st, 5); var C = all().filter(function (c) { return !cards(st)[c.id] && lvFor(st, c) >= c.lv && c.st !== 'nin'; }), p = cl(0.22 + ab(st, '智力') / 400 - z * 0.07, 0.05, 0.5); if (C.length && Math.random() < p) { var c = C[rnd(C.length)]; learn(st, c); return { ok: true, message: '水聲忽然靜了。你睜開眼，手已自己動了起來——悟出「' + c.n + '」！' }; } if (st.abil && Math.random() < 0.3) { st.abil.智力 = cl(st.abil.智力 + 1, 0, 100); return { ok: true, message: '心緒澄明，智力 +1。' }; } return { ok: true, message: C.length ? '坐了十日，似有所悟，又說不上來。' : '以你現在的技能，暫時悟不出新招。先把技能等級練上去。' }; }, 10); return msg.zen;
  }

  /* ================= 朝廷 ================= */
  var RK = ['正六位下', '正六位上', '從五位下', '從五位上', '正五位下', '正五位上', '從四位下', '從四位上', '正四位下', '正四位上', '從三位', '正三位', '從二位', '正二位', '從一位', '正一位'], RC = ['九品', '八品', '七品', '六品', '五品', '四品', '三品', '二品', '一品'], NEED = [1, 1, 1, 2, 2, 3, 4, 5, 6, 7, 9, 11, 13, 16, 20, 25];
  function ct(s) { return s.flags.court || (s.flags.court = { a: 0, r: 0 }); }
  function drawCourt() {
    var b = $('court-panel'); if (!b) return; var s = G.state, k = here(s), c = cn(k), gk = c ? 23 : 8, C = ct(s), N = c ? RC : RK, n = Object.keys(s.flags.conq || {}).length, dis = free() ? '' : ' disabled', h; if (k !== gk) { b.innerHTML = '<p>朝廷在' + kn(gk) + '。到那裡拜訪公卿，才能求官位、請和議。' + (C.r ? '<br>你現在的官位：<b>' + N[Math.min(N.length, C.r) - 1] + '</b>' : '') + '</p>'; return; }
    var need = NEED[Math.round(C.r * (15 / (N.length - 1)))] || 25, cost = 150 * (C.r + 1), D = s.flags.dipl || { rel: {}, ally: {} }, me = V7Kuni.myFac(s), F = K().fac.map(function (x, i) { return i; }).filter(function (i) { return i !== me && V7Kuni.capital(s, i) != null && cn(V7Kuni.capital(s, i)) === c && !(D.ally || {})[i]; });
    h = '<p>官位 <b>' + (C.r ? N[C.r - 1] : '無') + '</b>　公卿交情 <b>' + C.a + '</b>　領地 ' + n + ' 國</p><p><button class="btn-primary" data-ct="gift"' + (C.m === absM(s) || !free() ? ' disabled' : '') + '>拜訪公卿送禮（每月一次，100 貫）</button> ' + (C.r < N.length ? '<button class="btn-primary" data-ct="rank"' + dis + '>獻金求官：' + N[C.r] + '（' + cost + ' 貫、交情 30、領地 ' + need + ' 國）</button>' : '') + '</p>';
    h += '<p>對象 <select id="lf-f">' + F.map(function (i) { return '<option value="' + i + '">' + esc(K().fac[i].n) + '（關係 ' + Math.round((D.rel || {})[i] || 0) + '）</option>'; }).join('') + '</select> <button data-ct="peace"' + dis + '>請敕命講和（500 貫、交情 50，停戰一年）</button> <button data-ct="rinji"' + dis + '>請治罰綸旨（300 貫、交情 40，一年內出兵有名分）</button></p><p class="lf-m">' + (msg.court || '') + '</p>'; b.innerHTML = h;
    b.querySelectorAll('[data-ct]').forEach(function (e) { e.onclick = function () { var a = e.dataset.ct, f = $('lf-f') && +$('lf-f').value; act('court', function (st) {
      var c0 = ct(st), no = function (g, m) { return st.gold < g ? '獻金不足，要 ' + g + ' 貫。' : c0.a < m ? '公卿交情要 ' + m + '。' : ''; }, w;
      if (a === 'gift') { if ((w = no(100, 0))) return { ok: false, message: w }; st.gold -= 100; c0.m = absM(st); var g = 6 + Math.round(ab(st, '魅力') / 14) + lv(st, '禮法') * 2; c0.a = cl(c0.a + g, 0, 100); return { ok: true, message: '公卿收下厚禮，交情 +' + g + '。' }; }
      if (a === 'rank') { if (!n) return { ok: false, message: '要有自己的領地，朝廷才會授官。' }; if ((w = no(cost, 30))) return { ok: false, message: w }; if (n < need) return { ok: false, message: '「以閣下目前的實力，還不足以服眾。」領地要 ' + need + ' 國。' }; st.gold -= cost; c0.a -= 12; c0.r++; fame(st, 4); if (c0.r >= N.length) feat('tk_court', '位極人臣・' + N[N.length - 1], '武士', '朝廷授你' + N[N.length - 1] + '，天下諸侯無不俯首。'); return { ok: true, message: '敕使宣旨：授你' + N[c0.r - 1] + '！名望 +4。' }; }
      if (!n && V7Axis.cmdRank(st) < 6) return { ok: false, message: '這等大事，要家老以上或一方之主才能開口。' };
      if (a === 'peace') { if ((w = no(500, 50))) return { ok: false, message: w }; st.gold -= 500; c0.a -= 20; st.flags.truce = st.flags.truce || {}; st.flags.truce[f] = absM(st) + 12; if (st.flags.dipl) st.flags.dipl.rel[f] = cl((st.flags.dipl.rel[f] || 0) + 25, -100, 100); return { ok: true, message: '敕命已下，' + K().fac[f].n + '與你停戰一年，關係 +25。' }; }
      if ((w = no(300, 40))) return { ok: false, message: w }; st.gold -= 300; c0.a -= 15; st.flags.rinji = st.flags.rinji || {}; st.flags.rinji[f] = absM(st) + 12; return { ok: true, message: '治罰綸旨到手，一年內討伐' + K().fac[f].n + '名正言順。' };
    }, 5); }; });
  }

  /* ================= 御用商人 ================= */
  function drawGoyo() {
    var b = $('goyo-panel'); if (!b) return; var s = G.state, k = here(s), p = s.flags.path || {}, g = s.flags.goyo || {}, f = V7Kuni.owner(s, k), cap = f >= 0 && V7Kuni.capital(s, f) === k, L = K().fac.map(function (x, i) { return i; }).filter(function (i) { return V7Kuni.capital(s, i) != null && cn(V7Kuni.capital(s, i)) === cn(k); });
    var h = '<p>當上各家大名的御用商人，貨走到哪裡都不愁銷路。每家每月 25 貫。</p><p>已是御用：' + (L.filter(function (i) { return g[i]; }).map(function (i) { return esc(K().fac[i].n); }).join('、') || '還沒有') + '（' + L.filter(function (i) { return g[i]; }).length + '／' + L.length + '）</p>';
    h += p.id !== 'merchant' ? '<p>要先走商人的路。</p>' : p.lv < 4 ? '<p>支配人以上才談得上御用。</p>' : !cap ? '<p>到大名的本城才能談。</p>' : g[f] ? '<p>你已是' + esc(K().fac[f].n) + '的御用商人。</p>' : '<button class="btn-primary" id="lf-gy"' + (free() ? '' : ' disabled') + '>向' + esc(K().fac[f].n) + '獻禮請求御用（300 貫，5 日）</button>';
    b.innerHTML = h + '<p class="lf-m">' + (msg.goyo || '') + '</p>'; var e = $('lf-gy'); if (e) e.onclick = function () { act('goyo', function (st) { if (st.gold < 300) return { ok: false, message: '禮金要 300 貫。' }; st.gold -= 300; if (Math.random() > 0.2 + sk(st, '交涉') / 200 + ab(st, '魅力') / 300) return { ok: true, message: '對方收了禮，卻只說「再看看」。' }; st.flags.goyo = g; g[f] = 1; if (L.every(function (i) { return g[i]; })) feat('tk_goyo', '天下一商人・諸侯御用', '商人', '天下大名的帳本，都有一頁寫著你的商號。'); return { ok: true, message: '成為' + K().fac[f].n + '的御用商人。' }; }, 5); };
  }

  /* ================= 每月 ================= */
  function month(s) {
    var f = s.flags, H = f.house, n = 0; if (H && H.w === 'dojo') { f.fol = Math.round((f.fol || 0) * 1.03); n += Math.round(f.fol * 0.1); chkFol(s); } if (H && (H.w === 'tea' || H.w === 'forge' || H.w === 'clinic')) n += Math.round(H.rep * 0.8);
    var dead = function (i) { return V7Kuni.capital(s, +i) == null; }; if (f.shinan != null) { if (dead(f.shinan)) f.shinan = null; else n += 20; } if (f.goyo) Object.keys(f.goyo).forEach(function (i) { if (dead(i)) delete f.goyo[i]; else n += 25; }); if (n) s.gold += n;
    if (f.job && f.job.due < absD(s)) { G._pushLog('【差事】' + f.job.t + '逾期作廢，名望 −1。'); f.job = null; fame(s, -1); }
    var L = {}, land = K().by[here(s)].land, me = V7Kuni.myFac(s), al = (f.dipl || {}).ally || {}, tot = 0, mine = 0, big = 0; K().kuni.forEach(function (q) { if (q.land !== land) return; var o = V7Kuni.owner(s, q.i); tot++; L[o] = (L[o] || 0) + 1; if (o === me && me != null || o === -1 || al[o]) mine++; }); Object.keys(L).forEach(function (o) { if (L[o] > big) { big = L[o]; f.topF = +o; } });
    if (mine === tot && tot) feat('tk_unify', '天下統一', '武士', '諸國再無敵旗。你與盟友攜手，結束了漫長的亂世。'); if (big === tot && f.shinan != null && f.shinan === f.topF) feat('tk_shinan', '天下人之師', '劍豪', '你教劍的那一家統一了天下，你的流派成為天下第一。');
  }

  function init(g, r) {
    G = g; R = r; var ref = $('siege-card'), st = document.createElement('style'); st.textContent = '.lf-m{color:#a33;min-height:1.3em}'; document.head.appendChild(st);
    [['job-card', '座與酒場的工作', 'job-panel'], ['ryu-card', '流派與道場', 'ryu-panel'], ['sato-card', '忍里', 'sato-panel'], ['home-card', '自宅', 'home-panel'], ['zen-card', '名所冥想', 'zen-panel'], ['court-card', '朝廷', 'court-panel'], ['goyo-card', '御用商人', 'goyo-panel']].forEach(function (a) { var e = document.createElement('section'); e.className = 'card'; e.id = a[0]; e.style.gridColumn = '1/-1'; e.innerHTML = '<h2>' + a[1] + '</h2><div id="' + a[2] + '"></div>'; ref.parentNode.insertBefore(e, ref); });
    var P = Object.getPrototypeOf(g), adv = P.advanceDays, am = P._advanceMonth, pa = P.performAction;
    P.advanceDays = function (n) { var x = adv.apply(this, arguments); try { if (this.state && !this.state.ending) daily(this.state, Math.max(0, Math.round(n || 0))); } catch (e) { console.error('v7 life', e); } return x; }; Object.keys(adv).forEach(function (k) { P.advanceDays[k] = adv[k]; });
    P._advanceMonth = function () { var x = am.apply(this, arguments); try { month(this.state); } catch (e) { console.error('v7 life', e); } return x; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    P.performAction = function (a) { var s = this.state; if (a === 'act_train' && s) { if (s.flags.sick) return { ok: false, message: '生病了，不能修行。先到醫館治療。' }; if (vit(s) < 15) return { ok: false, message: '體力見底，先休養。' }; } var x = pa.apply(this, arguments); if (a === 'act_train' && x && x.ok) tire(this.state, 12); return x; }; Object.keys(pa).forEach(function (k) { P.performAction[k] = pa[k]; });
    var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); if (!G.state || !K()) return; [drawJob, drawRyu, drawSato, drawHome, drawZen, drawCourt, drawGoyo].forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); };
  }
  window.V7Life = { SATO: SATO, zen: zen, init: init, vit: vit, tire: tire, sickF: sickF, cards: cards, just: function (s, f) { return ((s.flags.rinji || {})[f] || 0) >= absM(s); }, _dbg: { learn: learn, school: school, teach: teach, all: all, month: month, daily: daily, board: board } };
})();
