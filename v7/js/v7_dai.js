/* v8.09 城主以上的兩件事：主君交付的長期「大命」，以及自己開評定、把主命派給家臣。
 * 規則類別對照《太閤立志傳Ⅴ》的公開說明與攻略；文字、數值、程式皆自寫。
 * 狀態：flags.dai={k:'take' 攻下一國|'crush' 滅一家, kuni, f 對象勢力, due 期限月, t0, merit, st 空|'done'|'lost'|'late'}
 *       flags.ret.list[].job={k, kuni 自己的領國或敵國, f, end 完成月}；flags.daiRep=[{id,k,kuni,r 結果 0 失敗 1 成功 2 大成功,t}]；flags.daiM 上次自己開評定的月 */
(function () {
  'use strict';
  var G, R;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function absM(s) { return s.year * 12 + s.month; }
  function K() { return V7Kuni.K; }
  function here(s) { return V7Axis.T.here(s); }
  function kn(k) { return V7Axis.T.kn(k); }
  function fn(f) { return (K().fac[f] || {}).n || '地方勢力'; }
  function rank(s) { return (s.career && s.career.rankLevel) || 0; }
  function chr(id) { return G.getCharacterById(id); }
  function own(s) { return Object.keys(s.flags.conq || {}).map(Number); }
  function rets(s) { return ((s.flags.ret || {}).list || []).filter(function (m) { return chr(m.id); }); }
  function man(s, id) { return rets(s).filter(function (m) { return m.id === id; })[0]; }
  function log(t) { G._pushLog(t); }
  function lands(s, f) { return K().kuni.filter(function (q) { return V7Kuni.owner(s, q.i) === f; }).map(function (q) { return q.i; }); }
  function mon(n) { return n >= 12 ? (n % 12 ? n + ' 個月' : n / 12 + ' 年') : n + ' 個月'; }

  /* ================= 大命 ================= */
  function offers(s) { // 評定席上，部將以上可領的大命
    if (rank(s) < 5 || s.flags.dai) return []; var al = (s.flags.dipl || {}).ally || {}, L = V7Axis.foes(s).filter(function (k) { var o = V7Kuni.owner(s, k); return !al[o]; }), out = []; if (!L.length) return out;
    var k = L[(absM(s) * 7 + 3) % L.length]; out.push({ k: 'take', kuni: k, f: V7Kuni.owner(s, k), len: 12, merit: 300 + rank(s) * 20 });
    if (rank(s) >= 6) { var F = {}; L.forEach(function (i) { var o = V7Kuni.owner(s, i); if (o != null && o >= 0) F[o] = lands(s, o).length; }); var f = Object.keys(F).filter(function (x) { return F[x] <= 5; }).sort(function (a, b) { return F[a] - F[b]; })[0]; if (f != null) out.push({ k: 'crush', f: +f, len: 12 + F[f] * 6, merit: 450 + F[f] * 120 }); }
    return out;
  }
  function text(s, d) { return d.k === 'take' ? '攻下' + fn(d.f) + '的' + kn(d.kuni) : '滅掉' + fn(d.f) + (d.t0 == null || !d.st ? '（還有 ' + lands(s, d.f).length + ' 國）' : ''); }
  function accept(s, o) { s.flags.dai = { k: o.k, kuni: o.kuni, f: o.f, due: absM(s) + o.len, t0: absM(s), merit: o.merit }; s.flags.meirei = null; var g = o.k === 'crush' ? 600 : 300; s.gold += g; log('【大命】領命' + text(s, s.flags.dai) + '，期限 ' + mon(o.len) + '，得軍費 ' + g + ' 貫。'); return g; }
  function judge(s) { // 隨時檢查有沒有辦成
    var d = s.flags.dai; if (!d || d.st || !K()) return; var me = V7Kuni.myFac(s); if (me == null || me < 0 || rank(s) < 1) { delete s.flags.dai; return; }
    function mine(k) { var o = V7Kuni.owner(s, k); return o === -1 || o === me; }
    if (d.k === 'take') { if (mine(d.kuni)) d.st = 'done'; else if (V7Kuni.owner(s, d.kuni) !== d.f && V7Axis.foes(s).indexOf(d.kuni) < 0) d.st = 'lost'; }
    else if (!lands(s, d.f).length) d.st = 'done';
    if (!d.st && absM(s) > d.due) d.st = 'late'; if (d.st === 'done') { V7Hyojo.toast('大命達成！回評定席上覆命'); log('【大命】' + text(s, d) + '，已經達成。下次評定向主君覆命。'); }
  }
  function settle(s) { // 評定席上結算，回傳 {t 主君的話} 或 null
    judge(s); var d = s.flags.dai; if (!d || !d.st) return null; var id = s.career.lordId, a = s.affinity, r; delete s.flags.dai;
    if (d.st === 'done') { var g = d.k === 'crush' ? 800 : 400, fast = absM(s) - d.t0 <= (d.due - d.t0) / 2, me = Math.round(d.merit * (fast ? 1.3 : 1)); V7Hyojo.addMerit(s, me, '完成大命：' + text(s, d)); s.gold += g; s.stats.名望 = cl(s.stats.名望 + (d.k === 'crush' ? 8 : 5), 0, 100); a[id] = cl((a[id] || 0) + 12, 0, 100); s.flags.daiN = (s.flags.daiN || 0) + 1;
      r = '「' + (fast ? '不到一半的日子就辦成了！' : '') + V7Hero.name() + '，這件事放眼家中，只有你辦得到。」<br><b>' + esc(text(s, d)) + '，大命達成！</b><br><b>功勳 +' + me + '</b>、賞金 ' + g + ' 貫、名望 +' + (d.k === 'crush' ? 8 : 5) + '、好感 +12'; }
    else if (d.st === 'lost') r = '「' + esc(kn(d.kuni)) + '已經落到別家手裡，跟我們隔著一段路。這道命令，就當我沒說過。」<br>大命作罷，不追究。';
    else { V7Hyojo.addMerit(s, -80, '大命逾期：' + text(s, d)); a[id] = cl((a[id] || 0) - 10, 0, 100); r = '「給了你這麼久，敵旗還在那座城上飄著。」<br><b>大命逾期：功勳 −80、好感 −10</b>'; }
    return { t: r };
  }
  function line(s) { var d = s.flags.dai; return d && !d.st ? '大命：' + text(s, d) + '，剩 ' + mon(Math.max(0, d.due - absM(s))) : d ? '大命已有結果，回評定席上覆命' : ''; }

  /* ================= 派給家臣的主命 ================= */
  /* own 對自己領國；foe 對鄰近敵國；ok 為何派不出去；win(s,m,j,big) 回傳成果 */
  function dm(s, k) { return V7Naisei.dom(s, k); }
  var J = {
    farm: { n: '開墾新田', a: '政治', d: 2, c: 60, own: 1, t: '農業 +1', ok: function (x) { return x.a >= 10 ? '農業已滿' : ''; }, pick: function (x) { return x.a; }, win: function (s, j, b) { var x = dm(s, j.kuni), n = Math.min(10 - x.a, b ? 2 : 1); x.a += n; return kn(j.kuni) + '農業 +' + n; }, w: '田埂筆直，水也引進來了。', l: '一場大水，新田全泡在泥裡。' },
    shop: { n: '興辦市集', a: '魅力', d: 2, c: 60, own: 1, t: '商業 +1', ok: function (x) { return x.c >= 10 ? '商業已滿' : ''; }, pick: function (x) { return x.c; }, win: function (s, j, b) { var x = dm(s, j.kuni), n = Math.min(10 - x.c, b ? 2 : 1); x.c += n; return kn(j.kuni) + '商業 +' + n; }, w: '逢五逢十開市，外地的商人也來了。', l: '攤子擺出來，買的人比賣的還少。' },
    wall: { n: '修築城防', a: '統御', d: 3, c: 100, own: 1, t: '城防 +1 級', ok: function (x) { return x.w >= 5 ? '城防已滿' : ''; }, pick: function (x) { return x.w * 2; }, win: function (s, j, b) { var x = dm(s, j.kuni); x.w = Math.min(5, x.w + 1); if (b) x.t = Math.min(V7Nobu.cap(s, j.kuni), x.t + 150); return kn(j.kuni) + '城防 +1 級' + (b ? '、兵力 +150' : ''); }, w: '石牆又高了三尺，梯子搆不著了。', l: '石料運到一半，山路塌了。' },
    levy: { n: '徵募兵卒', a: '統御', d: 1, c: 60, own: 1, t: '兵力 +300', ok: function (x, k, s) { return x.t >= V7Nobu.cap(s, k) ? '兵營已滿' : ''; }, pick: function (x) { return x.t / 300; }, win: function (s, j, b) { var x = dm(s, j.kuni), n = Math.min(V7Nobu.cap(s, j.kuni) - x.t, b ? 500 : 300); x.t += Math.max(0, n); return kn(j.kuni) + '兵力 +' + Math.max(0, n); }, w: '新兵都編好了隊，等您檢閱。', l: '村裡的年輕人，一聽打仗都躲進山裡。' },
    calm: { n: '巡查治安', a: '武力', d: 1, c: 30, own: 1, t: '治安 +12', ok: function (x) { return x.o >= 100 ? '治安已滿' : ''; }, pick: function (x) { return x.o / 10; }, win: function (s, j, b) { var x = dm(s, j.kuni), n = b ? 20 : 12; x.o = Math.min(100, x.o + n); return kn(j.kuni) + '治安 +' + n; }, w: '盜賊的頭目自己來投案了。', l: '白天巡過的地方，晚上又被搶。' },
    earn: { n: '行商籌款', a: '智力', d: 2, c: 50, t: '賺回 130 貫以上', win: function (s, j, b) { var n = 130 + rnd(50) + (b ? 100 : 0); s.gold += n; return '帶回 ' + n + ' 貫'; }, w: '低買高賣，沒有一趟是空車。', l: '貨到的那天，價錢剛好跌了一半。' },
    scout: { n: '尋訪人才', a: '魅力', d: 2, c: 40, t: '帶回一位願意見你的人', ok: function () { return ''; }, win: function (s, j, b) { var c = find(s, b); if (!c) return '走遍四方，沒有遇到合適的人'; j.got = c.id; s.affinity[c.id] = cl((s.affinity[c.id] || 0) + (b ? 40 : 25), 0, 100); return '帶回' + c.name + '（好感 +' + (b ? 40 : 25) + '）'; }, w: '有個人，我想請您務必見一見。', l: '去過的地方不少，個個都說家裡走不開。' },
    envoy: { n: '出使鄰國', a: '外交', d: 2, c: 60, foe: 1, t: '兩家關係 +10', win: function (s, j, b) { var d = s.flags.dipl, n = b ? 18 : 10; if (d) { d.rel = d.rel || {}; d.rel[j.f] = cl((d.rel[j.f] || 0) + n, -100, 100); } return '與' + fn(j.f) + '關係 +' + n; }, w: '對方送我出城門，還回了禮。', l: '在門外等了三天，見到的只有看門的。' },
    rumor: { n: '散布流言', a: '智力', d: 2, c: 60, foe: 1, t: '敵城士氣下降四個月', win: function (s, j, b) { V7Nobu.weaken(s, j.kuni, { mor: b ? 20 : 12 }); return kn(j.kuni) + '守軍士氣低落'; }, w: '城裡的人，現在連自家的門衛都不信。', l: '話還沒傳開，就被人認了出來，連夜逃回。' },
    burn: { n: '燒毀兵糧', a: '武力', d: 2, c: 80, foe: 1, t: '敵城兵力、存糧受損', win: function (s, j, b) { V7Nobu.weaken(s, j.kuni, { food: b ? 0.4 : 0.25, cut: b ? 0.12 : 0.06 }); return kn(j.kuni) + '的糧倉燒掉了一片'; }, w: '火光在三里外都看得見。', l: '守倉的人比說好的多了一倍。' }
  };
  function find(s, b) { var cn = K().by[here(s)].land === 'cn', L = (G.data.characters || []).filter(function (c) { return (c.world === '三國') === cn && !V7Kuni.taken(s, c.id) && V7Kuni.affil(c) == null && V7Kuni.lordFac(c.id) == null; }).sort(function () { return Math.random() - 0.5; }).slice(0, b ? 8 : 3); function sum(c) { return (c.武力 || 0) + (c.智力 || 0) + (c.政治 || 0) + (c.統御 || 0); } return L.sort(function (x, y) { return sum(y) - sum(x); })[0]; }
  function busy(s, m) { if (m.job) return J[m.job.k].n + '，還要 ' + Math.max(1, m.job.end - absM(s)) + ' 個月'; if (((s.flags.nb || {}).task || []).some(function (t) { return t.who === m.id; })) return '正在辦具申的事'; return ''; }
  function odds(m, k) { var c = chr(m.id); return cl(0.1 + (c[J[k].a] || 40) / 130 + (m.loy - 50) / 400, 0.15, 0.95); }
  function where(s, k) { // 這件差事要派去哪裡：自己領國挑最缺的；對外挑相鄰的
    var j = J[k]; if (j.own) { var L = own(s).filter(function (i) { return !j.ok(dm(s, i), i, s) && !rets(s).some(function (m) { return m.job && m.job.k === k && m.job.kuni === i; }); }).sort(function (a, b) { return j.pick(dm(s, a)) - j.pick(dm(s, b)); }); return L; }
    if (j.foe) { var al = (s.flags.dipl || {}).ally || {}; return V7Axis.foes(s).filter(function (i) { var o = V7Kuni.owner(s, i); return o != null && o >= 0 && !(k !== 'envoy' && al[o]); }); } return [null];
  }
  function send(s, m, k, kuni) { s.gold -= J[k].c; m.job = { k: k, kuni: kuni, f: kuni == null ? null : V7Kuni.owner(s, kuni), end: absM(s) + J[k].d }; log('【派命】' + chr(m.id).name + '領命「' + J[k].n + '」' + (kuni == null ? '' : '，前往' + kn(kuni)) + '。'); }
  function month(s) {
    judge(s); var L = rets(s), rep = s.flags.daiRep = (s.flags.daiRep || []).filter(function (r) { return man(s, r.id); });
    L.forEach(function (m) {
      var j = m.job; if (!j || absM(s) < j.end) return; delete m.job; var d = J[j.k]; if (!d) return; var gone = d.own && own(s).indexOf(j.kuni) < 0 || d.foe && V7Kuni.owner(s, j.kuni) !== j.f, r = 0, t;
      if (gone) t = kn(j.kuni) + '已經換了主人，只好半路折返'; else { var p = odds(m, j.k), x = Math.random(); r = x < p * 0.25 ? 2 : x < p ? 1 : 0; t = r ? d.win(s, j, r === 2) : '沒有成果'; }
      if (r) V7Nobu._x.merit(s, m.id, r === 2 ? 70 : 40); rep.push({ id: m.id, k: j.k, r: r, t: t, got: j.got, gone: gone ? 1 : 0 }); log('【覆命】' + chr(m.id).name + '「' + d.n + '」' + (r === 2 ? '大獲成功：' : r ? '辦成：' : '沒辦成：') + t + '。');
    });
    if (rep.length > 12) rep.splice(0, rep.length - 12);
  }

  /* ================= 自己開的評定 ================= */
  function able(s) { return own(s).length > 0 && rets(s).length > 0; }
  function why(s) { if (!own(s).length) return '有了自己的領國，才能召集家臣開評定。主家的部將打下第一座城後就會有領地。'; if (!rets(s).length) return '還沒有家臣。先到「家臣」登用人才。'; if (own(s).indexOf(here(s)) < 0) return '要在自己的領國裡才能召集家臣（' + own(s).slice(0, 4).map(kn).join('、') + '）。'; if (s.flags.daiM === absM(s)) return '這個月已經開過評定，讓大家安心辦事吧。'; return ''; }
  function side(s, n) { return rets(s).filter(function (m) { return chr(m.id).name !== n; }).slice(0, 6).map(function (m) { return { u: V7Axis.face(m.id), n: chr(m.id).name, t: m.job ? J[m.job.k].n : '忠誠 ' + m.loy }; }); }
  function open(done) { // done：獨立大名的例行評定接著用
    var s = G.state, ttl = s.year + '年' + s.month + '月　' + (V7Kuni.myFac(s) === -1 ? '評定' : '家中評定') + '（你坐主位）', nw = 0; s.flags.daiM = absM(s);
    function st(o) { o.ttl = ttl; o.side = side(s, o.name); if (!o.img) o.img = V7Hero.img(); V7Axis.T.stage(o); }
    function face(id) { return V7Axis.face(id); }
    function report() {
      var L = s.flags.daiRep || [], r = L.shift(); if (!r) return list(''); var m = man(s, r.id), c = chr(r.id); if (!m) return report(); var d = J[r.k], g = r.got && chr(r.got), full = rets(s).length >= V7Retainers.cap(s), co = g ? 60 : 0, B = [];
      function say(t, dl, dg) { return function () { m.loy = cl(m.loy + dl, 0, 100); if (dg) s.gold -= dg; report(); }; }
      if (g && !V7Kuni.taken(s, r.got)) B.push(['收下' + esc(g.name) + '當家臣　<small>安家費 ' + co + ' 貫' + (full ? '・家臣名額已滿' : '') + '</small>', function () { s.gold -= co; s.flags.ret.list.push({ id: r.got, loy: 65, kuni: null }); m.loy = cl(m.loy + 5, 0, 100); log('【家臣】' + g.name + '經' + c.name + '引見，成為你的家臣。'); report(); }, full || s.gold < co]);
      if (r.r) B.push(['當眾褒獎，賜 50 貫　<small>忠誠 +8</small>', say('', 8, 50), s.gold < 50], ['「辛苦了，坐下吧。」　<small>忠誠 +2</small>', say('', 2)]);
      else if (r.gone) B.push(['「不怪你，世事難料。」', say('', 1)]);
      else B.push(['「勝敗常有，下次再來。」　<small>忠誠 +3</small>', say('', 3)], ['當眾斥責　<small>忠誠 −6，其他人更用心（忠誠 +1）</small>', function () { m.loy = cl(m.loy - 6, 0, 100); rets(s).forEach(function (x) { if (x !== m) x.loy = cl(x.loy + 1, 0, 100); }); report(); }]);
      st({ img: face(r.id), name: c.name, text: '「' + (r.gone ? '我到的時候，城上已經換了旗。' : r.r ? d.w : d.l) + '」<br><b>' + d.n + '・' + (r.r === 2 ? '大成功' : r.r ? '辦成了' : '沒辦成') + '</b>：' + esc(r.t), btns: B });
    }
    function list(t) {
      var L = rets(s), idle = L.filter(function (m) { return !busy(s, m); });
      st({ text: (t ? '<b>' + t + '</b><br>' : '') + (idle.length ? '要把差事交給誰？<small>（庫存 ' + s.gold + ' 貫）</small>' : '人人都有差事在身。'), btns: L.map(function (m) {
        var c = chr(m.id), b = busy(s, m), top = ['武力', '智力', '政治', '外交', '魅力', '統御'].sort(function (x, y) { return (c[y] || 0) - (c[x] || 0); }).slice(0, 2); return ['<b>' + esc(c.name) + '</b>　' + (b ? '<small>' + b + '</small>' : top.map(function (x) { return x + ' ' + (c[x] || 40); }).join('、') + '　<small>忠誠 ' + m.loy + '</small>'), function () { task(m); }, !!b];
      }).concat([['散會' + (nw ? '（派出 ' + nw + ' 人）' : ''), end]]) });
    }
    function task(m) {
      var c = chr(m.id), keys = Object.keys(J).map(function (k) { return [k, where(s, k), odds(m, k)]; }).filter(function (x) { return x[1].length; }).sort(function (a, b) { return b[2] - a[2]; });
      st({ img: face(m.id), name: c.name, text: '「請吩咐。」', btns: keys.map(function (x) { var d = J[x[0]]; return ['<b>' + d.n + '</b>　把握 ' + Math.round(x[2] * 100) + '%<br><small>靠' + d.a + ' ' + (c[d.a] || 40) + '・' + d.d + ' 個月・' + d.c + ' 貫・' + d.t + '</small>', function () { if (x[1].length < 2) go(m, x[0], x[1][0]); else place(m, x[0], x[1]); }, s.gold < d.c]; }).concat([['換一個人', function () { list(''); }]]) });
    }
    function place(m, k, L) {
      var d = J[k]; st({ img: face(m.id), name: chr(m.id).name, text: '「' + d.n + '，要去哪裡？」', btns: L.slice(0, 7).map(function (i) { var x = d.own ? dm(s, i) : null; return ['<b>' + kn(i) + '</b>　<small>' + (x ? '農 ' + x.a + '・商 ' + x.c + '・治安 ' + x.o + '・兵 ' + x.t + '・城防 ' + x.w : fn(V7Kuni.owner(s, i)) + (k === 'envoy' ? '・關係 ' + (((s.flags.dipl || {}).rel || {})[V7Kuni.owner(s, i)] || 0) : '')) + '</small>', function () { go(m, k, i); }]; }).concat([['換一件差事', function () { task(m); }]]) });
    }
    function go(m, k, i) { send(s, m, k, i); nw++; list(chr(m.id).name + '：「' + ['領命。', '交給我。', '必不負所託。'][rnd(3)] + '」' + J[k].n + (i == null ? '' : '（' + kn(i) + '）') + '，' + J[k].d + ' 個月後覆命。'); }
    function end() { V7Axis.T.shut(); if (nw) s.stats.名望 = cl(s.stats.名望 + 1, 0, 100); V7Axis.T.spend(1); R(); }
    report();
  }

  /* ================= 頁面 ================= */
  function draw() {
    var b = $('dai-panel'); if (!b || !K()) return; var s = G.state, w = why(s), d = s.flags.dai, h = '';
    if (rank(s) >= 1) h += '<h3 style="margin:4px 0">主君的大命</h3><p>' + (d ? '<b>' + esc(line(s)) + '</b>' + (d.st ? '' : '<br>達成時功勳 +' + d.merit + '；半期內辦成多三成。這段期間缺席評定不受罰。') : rank(s) >= 5 ? '目前沒有大命。評定席上，主君會提出要攻下的國。' : '升到部將後，主君會把攻下一國的重任交給你；家老以上還能受命滅掉一家。') + '</p>';
    h += '<h3 style="margin:8px 0 4px">家中評定</h3>' + (w ? '<p style="color:#a33">' + w + '</p>' : '<p>召集家臣，聽他們覆命，再派新的差事。每月一次，花 1 天。' + ((s.flags.daiRep || []).length ? '<b>有 ' + s.flags.daiRep.length + ' 人等著覆命。</b>' : '') + '</p>') + '<p><button class="btn-primary" id="dai-go"' + (w || s.pendingEventId || s.ending ? ' disabled' : '') + '>召集家臣開評定</button></p>';
    rets(s).forEach(function (m) { h += '<div style="display:flex;gap:9px;align-items:center;border:1px solid #ccb;border-radius:8px;padding:5px 9px;margin:5px 0">' + V7Pic.face(V7Axis.face(m.id), 48, 56, { ch: esc(chr(m.id).name[0]) }) + '<div><b>' + esc(chr(m.id).name) + '</b>　忠誠 ' + m.loy + '<br>' + (m.job ? '<b style="color:#0f5a7a">' + J[m.job.k].n + '</b>' + (m.job.kuni == null ? '' : '（' + kn(m.job.kuni) + '）') + '，還要 ' + Math.max(1, m.job.end - absM(s)) + ' 個月' : busy(s, m) || '待命中') + '</div></div>'; });
    b.innerHTML = h; var g = $('dai-go'); if (g) g.onclick = function () { var s = G.state; if (why(s) || s.pendingEventId || s.ending || V7Axis.open) return; open(); };
  }
  function init(g, r) {
    G = g; R = r; var ref = $('siege-card'), x = document.createElement('section'); x.className = 'card'; x.id = 'dai-card'; x.style.gridColumn = '1/-1'; x.innerHTML = '<h2>家中評定・大命</h2><div id="dai-panel"></div>'; ref.parentNode.insertBefore(x, ref);
    var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function () { var y = am.apply(this, arguments); try { if (K() && !this.state.ending) month(this.state); } catch (e) { console.error('v7 dai', e); } return y; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    window.addEventListener('v7siege', function () { setTimeout(function () { if (G.state) judge(G.state); }, 80); });
    var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { if (G.state) draw(); } catch (e) { console.error('v7 dai', e); } };
  }
  window.V7Dai = { init: init, offers: offers, text: text, accept: accept, settle: settle, line: line, mon: mon, able: able, open: open, active: function (s) { return !!s.flags.dai; }, _dbg: { J: J, month: month, judge: judge, why: why, odds: odds, where: where } };
})();
