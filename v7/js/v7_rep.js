/* v8.13 普請與布告：修路、築支城、輸送、朝敵、遺臣舉兵、小國來降。
 * 規則類別對照《信長之野望・烈風傳》的公開攻略（箱庭普請、輸送隊、威信、朝敵指定、遺臣舉兵、威信差招來降伏）；數值、文字、程式自寫。
 * 狀態 flags.rep = { rd:{'a-b':級}, ft:{國:座數}, en:{勢力:到期月}, me:到期月（你被指為朝敵）, eM:下次可奏請的月, qM:上次來降的月 }；工程與輸送隊放在 flags.nb.task（t:'road'／'fort'／'haul'）。 */
(function () {
  'use strict';
  var G, R, ui = {}, busyQ = 0;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function X() { return V7Nobu._x; }
  function K() { return V7Kuni.K; }
  function q(k) { return K().by[k]; }
  function chr(id) { return G.getCharacterById(id); }
  function nm(id) { return (chr(id) || {}).name || '普請奉行'; }
  function fn(f) { return f === -1 ? '你' : (K().fac[f] || {}).n || '地方勢力'; }
  function absM(s) { return s.year * 12 + s.month; }
  function absD(s) { return absM(s) * 30 + (s.flags.travelDays || 0); }
  function conq(s) { return Object.keys(s.flags.conq || {}).map(Number); }
  function lands(s, f) { return K().kuni.filter(function (x) { return V7Kuni.owner(s, x.i) === f; }).length; }
  function indep(s) { return V7Kuni.myFac(s) === -1; }
  function F(s) { return s.flags.rep || (s.flags.rep = { rd: {}, ft: {}, en: {} }); }
  function log(t) { G._pushLog(t); }
  function key(a, b) { return Math.min(a, b) + '-' + Math.max(a, b); }

  /* ---------- 給別的模組問的 ---------- */
  function road(a, b) { var s = G && G.state, r = s && s.flags.rep; return r ? r.rd[key(a, b)] || 0 : 0; }
  function roadF(a, b) { return [1, 0.75, 0.55][road(a, b)]; } // 路修好，走得快
  function fort(s, k) { var r = s.flags.rep; return r ? r.ft[k] || 0 : 0; }
  function enemy(s, f) { var r = s.flags.rep; return !!r && (f === -1 ? (r.me || 0) > absM(s) : (r.en[f] || 0) > absM(s)); }
  function warW(s, f, o) { return enemy(s, o) ? 2.4 : enemy(s, f) ? 0.7 : 1; } // 朝敵人人可討

  /* ---------- 普請 ---------- */
  function pairs(s) { var L = conq(s), o = []; K().roads.forEach(function (r) { if (L.indexOf(r[0]) >= 0 && L.indexOf(r[1]) >= 0 && q(r[0]).land === q(r[1]).land) o.push([r[0], r[1], r[2] || '街道', r[3]]); }); return o; }
  function tasks(s, t) { return X().nb(s).task.filter(function (x) { return x.t === t; }); }
  function men(s) { return X().rets(s).filter(function (m) { return !m.job && !X().busy(s, m.id) && chr(m.id); }).sort(function (a, b) { return (chr(b.id).政治 || 0) - (chr(a.id).政治 || 0); }); }
  function boss(s) { var L = men(s); return L.filter(function (m) { return m.id === ui.who; })[0] || L[0]; }
  function spd(m) { return m ? 1.3 - (chr(m.id).政治 || 40) / 190 : 1.5; }
  function cost(t, n) { return t === 'road' ? [[180, 45], [360, 75]][n] : [350 + n * 200, 80 + n * 20]; }
  function build(s, t, a, b) {
    var f = F(s), n = t === 'road' ? road(a, b) : fort(s, a), C = cost(t, n), m = boss(s); if (n >= (t === 'road' ? 2 : 4) || s.gold < C[0] || tasks(s, t).some(function (x) { return x.k === a && x.b === b; })) return;
    s.gold -= C[0]; var d = Math.round(C[1] * spd(m) * (t === 'fort' && V7Shu.has(s, a, 'kok') ? 0.7 : 1)); X().nb(s).task.push({ t: t, k: a, b: b, who: m ? m.id : null, due: absD(s) + d, len: d }); log('【普請】' + (m ? nm(m.id) : '普請奉行') + (t === 'road' ? '動工修' + q(a).n + '往' + q(b).n + '的路' : '在' + q(a).n + '選了山頭築支城') + '，約 ' + d + ' 日。');
  }
  function haul(s, a, b, n, w) { // 輸送隊：兵在路上，路上可能被劫
    a = +a; b = +b; n = +n; w = Math.min(+w || 0, s.flags.food == null ? 100 : s.flags.food); var d = V7Naisei.dom(s, a), D = V7Map.days(a, b); if (a === b || !n && !w || n && d.t - 100 < n || D == null || tasks(s, 'haul').length >= 3) return; var m = boss(s); d.t -= n; if (w) s.flags.food = Math.max(0, (s.flags.food == null ? 100 : s.flags.food) - w); X().nb(s).task.push({ t: 'haul', k: b, from: a, n: n, w: w, who: m ? m.id : null, due: absD(s) + D, len: D });
    log('【輸送】' + (m ? nm(m.id) + '押著' : '') + load(n, w) + '離開' + q(a).castle + '，' + D + ' 日後到' + q(b).castle + '。');
  }
  function load(n, w) { return (n ? n + ' 兵' : '') + (n && w ? '與' : '') + (w ? '兵糧 ' + w : ''); }
  function done(s, t) {
    var f = F(s), W = t.who ? nm(t.who) : '普請奉行', own = s.flags.conq || {};
    if (t.t === 'road') { var z = key(t.k, t.b); f.rd[z] = Math.min(2, (f.rd[z] || 0) + 1); if (t.who) X().merit(s, t.who, 35); log('【普請】' + W + '修好' + q(t.k).n + '往' + q(t.b).n + '的路，行程縮短 ' + Math.round((1 - roadF(t.k, t.b)) * 100) + '%。'); V7Hyojo.toast(q(t.k).n + '—' + q(t.b).n + ' 道路修好了'); return; }
    if (t.t === 'fort') { if (!own[t.k]) return; f.ft[t.k] = Math.min(4, (f.ft[t.k] || 0) + 1); if (t.who) X().merit(s, t.who, 45); log('【普請】' + q(t.k).n + '的第 ' + f.ft[t.k] + ' 座支城落成，全國防衛力 +160、兵力上限 +200。'); V7Hyojo.toast(q(t.k).n + '支城落成'); return; }
    if (t.t === 'haul') { var to = own[t.k] ? t.k : own[t.from] ? t.from : null; if (to == null) { log('【輸送】兩頭的城都換了旗，隊伍就地散了。'); return; } var d = V7Naisei.dom(s, to), n = t.n, w = t.w || 0; if (!V7Shu.any(s, 'nin') && Math.random() < (d.o < 45 ? 0.25 : 0.06)) { n = Math.round(n * 0.85); w = Math.round(w * 0.7); log('【輸送】隊伍在半路遇上山賊，折了一成半。'); } d.t = Math.max(d.t, Math.min(V7Nobu.cap(s, to), d.t + n)); if (w) d.fs = Math.min(1500, (d.fs || 0) + w); if (t.who) X().merit(s, t.who, 15); log('【輸送】' + load(n, w) + '抵達' + q(to).castle + '（現有兵 ' + d.t + (d.fs ? '、囤糧 ' + d.fs : '') + '）。'); }
  }

  /* ---------- 朝敵 ---------- */
  function askWhy(s, f) { var C = s.flags.court || { a: 0, r: 0 }; if ((F(s).eM || 0) > absM(s)) return (F(s).eM - absM(s)) + ' 個月後才能再奏'; if (C.r < 5) return '官位要從五位以上（求過五次官）'; if (C.a < 50) return '公卿交情要 50（現在 ' + C.a + '）'; if (s.gold < 800) return '獻金要 800 貫'; return ''; }
  function brand(s, f) {
    if (askWhy(s, f)) return; var C = s.flags.court, D = X().dip(s), p = cl(0.45 + C.a / 250 + ((s.abil || {}).外交 || 40) / 400 - lands(s, f) * 0.02, 0.2, 0.92); s.gold -= 800; C.a = Math.max(0, C.a - 25); F(s).eM = absM(s) + 6; D.rel[f] = cl((D.rel[f] || 0) - 40, -100, 100);
    if (Math.random() > p) { log('【朝廷】公卿們商議三日，把奏請壓了下來。' + fn(f) + '也聽到了風聲。'); V7Hyojo.toast('奏請沒有通過'); return; }
    F(s).en[f] = absM(s) + 12; delete (D.ally || {})[f]; s.stats.名望 = Math.min(100, s.stats.名望 + 2); log('【朝廷】敕令下：' + fn(f) + '為朝敵，天下共討。一年之內，各家會爭相出兵，它的守軍士氣低落。'); V7Roads.tell('討伐敕令', '「' + fn(f) + '目無朝廷，著諸國共討之。」一年內各家更常攻打' + fn(f) + '；你出兵時，守軍士氣 −12。', null, '../assets/bg/dlg_hall.jpg');
  }
  function sorry(s) { if (s.gold < 1000 || !enemy(s, -1)) return; s.gold -= 1000; F(s).me = 0; F(s).mM = absM(s) + 24; X().dip(s).infamy = Math.max(0, (X().dip(s).infamy || 0) - 15); log('【朝廷】你獻上一千貫修繕御所，敕使帶回了赦免的旨意。惡名 −15。'); V7Hyojo.toast('朝敵之名解除'); }

  /* ---------- 每月 ---------- */
  function month(s) {
    var f = F(s), M = absM(s); Object.keys(f.en).forEach(function (x) { if (f.en[x] <= M || !lands(s, +x)) { delete f.en[x]; log('【朝廷】' + fn(+x) + '的朝敵之名撤銷了。'); } });
    /* 天下最大的別家太過強橫，也會被指為朝敵 */ if (!Object.keys(f.en).length && Math.random() < 0.02) { var B = K().fac.map(function (x, i) { return i; }).filter(function (i) { return !K().fac[i].hide && i !== V7Kuni.myFac(s) && lands(s, i) >= 10 && !(V7Era.on(s) && s.year < 1565); }); if (B.length) { var z = B[rnd(B.length)]; f.en[z] = M + 12; log('【朝廷】' + fn(z) + '勢力太盛，觸怒公卿，被指為朝敵！'); V7Hyojo.toast(fn(z) + '成為朝敵'); } }
    var L = conq(s); if (!L.length) return; Object.keys(f.ft).forEach(function (k) { if (L.indexOf(+k) < 0) delete f.ft[k]; }); if (!indep(s)) return;
    var D = X().dip(s), inf = D.infamy || 0, C = s.flags.court || { a: 0 };
    if (!enemy(s, -1) && M > (f.mM || 0) && inf >= 40 && L.length >= 5 && C.a < 40 && Math.random() < inf / 900) { f.me = M + 12; Object.keys(D.ally || {}).forEach(function (x) { if (!X().nb(s).vas[x]) delete D.ally[x]; }); log('【朝廷】你惡名太重，朝廷下旨指你為朝敵！盟約盡毀，各家都有了討伐你的名分。'); V7Hyojo.toast('你被指為朝敵！'); }
    if (busyQ || (M - (f.qM || 0)) < 4) return; if (rebels(s, L)) { f.qM = M; return; } if (yields(s, L, D)) f.qM = M;
  }
  /* 遺臣舉兵：攻下的地治安差，舊主又已滅亡 */
  function rebels(s, L) {
    var C = L.filter(function (k) { var d = V7Naisei.dom(s, k), o = q(k).f; return d.o < (V7Shu.has(s, k, 'kok') ? 30 : 45) && o !== V7Kuni.lordFac(V7Hero.cid()) && K().fac[o] && !lands(s, o); }); if (!C.length || Math.random() > 0.18) return 0; var k = C[rnd(C.length)], o = q(k).f, d = V7Naisei.dom(s, k);
    var P = G.data.characters.filter(function (c) { return !V7Kuni.taken(s, c.id) && V7Kuni.affil(c) == null && String(c.tag || '').split('/')[0] !== '公家' && V7Kuni.kuniOf(c) === k && (c.world === '三國') === (q(k).land === 'cn'); }).sort(function (a, b) { return b.統御 - a.統御; })[0], who = P ? P.name : fn(o) + '舊臣', full = !P || X().rets(s).length >= V7Retainers.cap(s), n = 200 + rnd(250); busyQ = 1;
    V7Roads.ask({ t: '遺臣舉兵', d: who + '在' + q(k).n + '集結了 ' + n + ' 人，打出' + fn(o) + '的舊旗。城下的百姓關起了門，都在看你怎麼做。', img: P ? V7Axis.face(P.id) : null, o: [['派兵鎮壓（守軍 ' + d.t + '）', 'war', d.t < 200], ['免三年舊稅，安撫百姓（200 貫）', 'pay', s.gold < 200], [P ? '請' + P.name + '出來談，邀其效力' : '請為首的人來談', 'talk', full]] }).then(function (v) {
      busyQ = 0; var t, S = G.state, dm = V7Naisei.dom(S, k); if (v === 'war') { var w = Math.random() < cl(0.35 + (dm.t - n) / 1200 + ((S.abil || {}).統御 || 40) / 300, 0.15, 0.95); dm.t = Math.max(80, Math.round(dm.t - n * (w ? 0.4 : 0.9))); dm.o = cl(dm.o + (w ? 14 : -8), 5, 100); t = w ? '亂事平定，守軍折損 ' + Math.round(n * 0.4) + '，治安 +14。' : '官軍在巷子裡吃了虧，治安 −8，舊旗還在山上。'; }
      else if (v === 'talk') { if (Math.random() < cl(0.2 + ((S.abil || {}).魅力 || 40) / 160 + S.stats.名望 / 400, 0.15, 0.9)) { dm.o = cl(dm.o + 18, 5, 100); if (P) { var rt = S.flags.ret || (S.flags.ret = { list: [], pool: [], poolM: '' }); rt.list.push({ id: P.id, loy: 60, kuni: null }); } t = who + '捲起舊旗，' + (P ? '從此替你效力。' : '帶人回鄉種田去了。') + '治安 +18。'; } else { dm.o = cl(dm.o - 6, 5, 100); t = '談了一夜，對方仍然搖頭。治安 −6。'; } }
      else { if (S.gold >= 200) S.gold -= 200; dm.o = cl(dm.o + 12, 5, 100); t = '舊稅一免，跟著起事的人散了大半。治安 +12。'; } log('【遺臣】' + q(k).n + '：' + t); V7Hyojo.toast(t); R();
    }); return 1;
  }
  /* 威信差太大，鄰近的小國自己上門 */
  function yields(s, L, D) {
    var N = X().nb(s), a = V7Nobu.pres(s), T = []; if (enemy(s, -1)) return 0; L.forEach(function (k) { V7Kuni.neighbors(k).forEach(function (j) { var f = V7Kuni.owner(s, j); if (f >= 0 && T.indexOf(f) < 0 && !K().fac[f].hide && !N.vas[f] && lands(s, f) <= 2 && q(j).land === q(k).land && a >= V7Nobu.pres(s, f) * (enemy(s, f) ? 2 : 3) && (D.rel[f] || 0) > -60) T.push(f); }); });
    if (!T.length || Math.random() > 0.14) return 0; var f = T[rnd(T.length)], lo = V7Kuni.lordOf(f); busyQ = 1;
    V7Roads.ask({ t: fn(f) + '來使', d: '使者把刀放在門外，雙手奉上人質名單。「家主說，與其被人攻下，不如早些站到您這邊。」', img: lo ? V7Axis.face(lo) : null, o: [['收為臣從，每月納貢', 'vas'], ['要他們交出領地，全數納入版圖', 'all'], ['婉拒，請使者回去', 'no']] }).then(function (v) {
      busyQ = 0; var S = G.state, n = X().nb(S), d = X().dip(S), t; if (v === 'vas') { n.vas[f] = 1; d.ally[f] = 1; d.rel[f] = 60; if (n.at) delete n.at[f]; t = fn(f) + '臣從於你，每月按領國納貢。'; }
      else if (v === 'all') { if (Math.random() < 0.45) { K().kuni.forEach(function (x) { if (V7Kuni.owner(S, x.i) === f) { S.flags.conq[x.i] = 1; V7Naisei.dom(S, x.i); } }); t = fn(f) + '開城交印，領地全數歸你。'; } else { d.rel[f] = cl((d.rel[f] || 0) - 30, -100, 100); t = '使者臉色一變，拱手告辭。關係 −30。'; } } else { d.rel[f] = cl((d.rel[f] || 0) + 5, -100, 100); t = '使者悻悻而去。'; }
      log('【威信】' + t); V7Hyojo.toast(t); R();
    }); return 1;
  }

  /* ---------- 畫面 ---------- */
  function btn(a, t, dis) { return '<button class="btn-primary" data-rep="' + a + '"' + (dis ? ' disabled' : '') + '>' + t + '</button>'; }
  function bar(s, t) { return '<small>剩 ' + Math.max(0, t.due - absD(s)) + ' 日</small><div class="ax-pg"><i style="width:' + cl(100 - (t.due - absD(s)) / Math.max(1, t.len) * 100, 0, 100) + '%"></i></div>'; }
  function opt(L, v, f) { return L.map(function (x) { return '<option value="' + x + '"' + (String(x) === String(v) ? ' selected' : '') + '>' + esc(f(x)) + '</option>'; }).join(''); }
  function view(s) {
    var L = conq(s), m = boss(s), M = men(s), P = pairs(s), h = '<p>主事的人：' + (M.length ? '<select data-repw aria-label="主事的人">' + opt(M.map(function (x) { return x.id; }), m.id, function (i) { return nm(i) + '（政 ' + (chr(i).政治 || 0) + '）'; }) + '</select>' : '<b>沒有空閒的家臣</b>，工程會慢一些') + '　貫 <b>' + s.gold + '</b></p>';
    h += '<h3>修路</h3>' + (P.length ? '<div class="nb-g">' + P.map(function (r) { var n = road(r[0], r[1]), C = cost('road', n), J = tasks(s, 'road').filter(function (t) { return key(t.k, t.b) === key(r[0], r[1]); })[0]; return '<div class="nb-c' + (n > 1 ? ' on' : '') + '"><b>' + esc(q(r[0]).n + '—' + q(r[1]).n) + '</b>　<small>' + ['土路', '石板路', '大道'][n] + '，走 ' + Math.max(1, Math.round((r[3] * 4 + 2) * roadF(r[0], r[1]))) + ' 日</small><br>' + (J ? bar(s, J) : n > 1 ? '<small>已是大道</small>' : btn('road|' + r[0] + '|' + r[1], (n ? '拓成大道' : '鋪石板') + '（' + C[0] + ' 貫、約 ' + Math.round(C[1] * spd(m)) + ' 日）', s.gold < C[0])) + '</div>'; }).join('') + '</div>' : '<p>有兩個相鄰的領國，才能把路接起來。</p>') + '<p><small>路修好，旅行、行軍、輸送都變快；敵軍走這條路也一樣快。</small></p>';
    h += '<h3>築支城</h3><div class="nb-g">' + L.map(function (k) { var n = fort(s, k), C = cost('fort', n), J = tasks(s, 'fort').filter(function (t) { return t.k === k; })[0]; return '<div class="nb-c"><b>' + esc(q(k).n) + '</b>　' + '🏯'.repeat(n) + '<small>' + n + '／4 座　防衛力 ' + V7Naisei.power(s, k) + '</small><br>' + (J ? bar(s, J) : n > 3 ? '<small>山頭都用完了</small>' : btn('fort|' + k, '築支城（' + C[0] + ' 貫、約 ' + Math.round(C[1] * spd(m)) + ' 日）', s.gold < C[0])) + '</div>'; }).join('') + '</div><p><small>每座：防衛力 +160、兵力上限 +200。</small></p>';
    if (L.length > 1) { var a = L.indexOf(+ui.a) >= 0 && ui.a != null ? +ui.a : L[0], T = L.filter(function (k) { return k !== a; }), b = T.indexOf(+ui.b) >= 0 && ui.b != null ? +ui.b : T[0], mx = Math.max(0, Math.floor((V7Naisei.dom(s, a).t - 100) / 100) * 100), n = Math.min(mx, ui.n == null ? 200 : +ui.n), wx = Math.floor((s.flags.food == null ? 100 : s.flags.food) / 50) * 50, w = Math.min(wx, +ui.w || 0), day = V7Map.days(a, b); ui.a = a; ui.b = b; ui.n0 = n; ui.w0 = w; h += '<h3>輸送隊</h3><div class="nb-c">從 <select data-repa aria-label="出發">' + opt(L, a, function (k) { return q(k).n + '（兵 ' + V7Naisei.dom(s, k).t + '）'; }) + '</select> 到 <select data-repb aria-label="目的地">' + opt(T, b, function (k) { return q(k).n + '（兵 ' + V7Naisei.dom(s, k).t + '）'; }) + '</select><br>兵 <input type="range" data-repn min="0" max="' + mx + '" step="100" value="' + n + '" aria-label="兵數"> <b>' + n + '</b><br>糧 <input type="range" data-repw2 min="0" max="' + wx + '" step="50" value="' + w + '" aria-label="兵糧"> <b>' + w + '</b>　' + (day == null ? '路不通' : '約 ' + day + ' 日') + ' ' + btn('haul', '出發', !n && !w || day == null || tasks(s, 'haul').length >= 3) + tasks(s, 'haul').map(function (t) { return '<br>' + load(t.n, t.w) + '往' + esc(q(t.k).n) + ' ' + bar(s, t); }).join('') + '<br><small>運到的糧囤在城裡' + (L.some(function (k) { return V7Naisei.dom(s, k).fs; }) ? '（' + L.filter(function (k) { return V7Naisei.dom(s, k).fs; }).map(function (k) { return q(k).n + ' ' + V7Naisei.dom(s, k).fs; }).join('、') + '）' : '') + '：那座城被圍時先吃囤糧；攻打隔壁的敵城時，也會從那裡就近補給。</small></div>'; }
    h += '<h3>討伐敕令</h3>'; if (!indep(s)) return h + '<p>獨立當家之後，才能向朝廷奏請討伐。</p>'; if (enemy(s, -1)) return h + '<div class="nb-c"><b style="color:#a33">你被指為朝敵</b>，還有 ' + (F(s).me - absM(s)) + ' 個月。各家更常來攻，也沒有人敢與你結盟。<br>' + btn('sorry', '獻金一千貫謝罪', s.gold < 1000) + '</div>';
    var E = K().fac.map(function (x, i) { return i; }).filter(function (i) { return !K().fac[i].hide && lands(s, i) && !X().nb(s).vas[i] && q(V7Kuni.capital(s, i)).land === q(L[0]).land; }), now = E.filter(function (i) { return enemy(s, i); }), R0 = E.filter(function (i) { return now.indexOf(i) < 0; }), w = askWhy(s), tg = R0.indexOf(+ui.f) >= 0 ? +ui.f : R0[0];
    return h + '<div class="nb-c">' + (now.length ? '<b style="color:#a33">現在的朝敵：' + now.map(function (i) { return esc(fn(i)) + '（' + (F(s).en[i] - absM(s)) + ' 個月）'; }).join('、') + '</b><br>' : '') + '請朝廷指 <select data-repf aria-label="對象">' + opt(R0, tg, function (i) { return fn(i) + '（' + lands(s, i) + ' 國）'; }) + '</select> 為朝敵 ' + btn('brand', '奏請（800 貫、公卿交情 25）', w || !R0.length) + (w ? '<br><small class="kn-no">' + w + '</small>' : '') + '<br><small>一年內各家爭相攻打它；你出兵時，守軍士氣 −12。你惡名太重又不走動朝廷，也可能被指為朝敵。</small></div>';
  }
  function act(a) { var s = G.state; a = a.split('|'); if (a[0] === 'road') build(s, 'road', +a[1], +a[2]); else if (a[0] === 'fort') build(s, 'fort', +a[1]); else if (a[0] === 'haul') haul(s, ui.a, ui.b, ui.n0, ui.w0); else if (a[0] === 'brand') { var e = document.querySelector('[data-repf]'); if (e) brand(s, +e.value); } else if (a[0] === 'sorry') sorry(s); R(); }
  function init(g, r) {
    G = g; R = r; var x = X(), i = x.TAB.map(function (t) { return t[0]; }).indexOf('ken'); x.TAB.splice(i + 1, 0, ['rep', '普請布告']); x.V.rep = function (s) { return '<div class="kn-t">' + view(s) + '</div>'; };
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-rep]'); if (b && !b.disabled) act(b.dataset.rep); });
    document.addEventListener('change', function (e) { var d = e.target.dataset, v = e.target.value; if (!d) return; if (d.repw != null) ui.who = v; else if (d.repa != null) ui.a = v; else if (d.repb != null) ui.b = v; else if (d.repn != null) ui.n = v; else if (d.repw2 != null) ui.w = v; else if (d.repf != null) ui.f = v; else return; R(); });
    var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function () { var y = am.apply(this, arguments); try { if (K() && this.state && !this.state.ending && this.state.hero) month(this.state); } catch (e) { console.error('v7 rep', e); } return y; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
  }
  window.V7Rep = { init: init, road: road, roadF: roadF, fort: fort, enemy: enemy, warW: warW, done: done, _dbg: { month: month, rebels: rebels, yields: yields, brand: brand, F: function () { return F(G.state); } } };
})();
