/* v7.73 人生劇情：主角專屬的事件鏈（歷史人物的一生，文字全部自寫）。引擎在這裡，劇本由 V7Saga.add(人物id, [步驟]) 登記（見 v7_saga_hideyoshi.js）。
 * 步驟：{ id, t:篇名, y:[起年,起月,迄年,迄月], k:國（null＝不限地點）, need(s) 回傳 '' 或還缺什麼, hint:給玩家的提示, bg:背景, must:1 走過才算錯過, go: async function(a) }。
 * a.cg(圖,字) 亮出整張場面圖（人物退場、字幕在下，之後留作背景）；圖在 assets/art2/bg/sc_*.webp。
 * a.say(誰,話)（誰＝人物 id、'me'、''旁白）、a.ask([選項])→索引、a.bg(圖)、a.fight(設定)→勝負、a.duel(人物id)→勝負，其餘見 api()。
 * 狀態 flags.saga = { d:{步驟:選擇或 1}, x:{步驟:1 錯過}, v:{自訂}, t:上一幕的日數 } */
(function () {
  'use strict';
  var G, R, BOOK = {}, busy = false, skip = false;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function chr(id) { return G.getCharacterById(id); }
  function absM(s) { return s.year * 12 + s.month; }
  function absD(s) { return absM(s) * 30 + (s.flags.travelDays || 0); }
  function sg(s) { return s.flags.saga || (s.flags.saga = { d: {}, x: {}, v: {}, t: 0 }); }
  function steps(s) { return s && s.hero && s.hero.cid && V7Era.on(s) && BOOK[s.hero.cid] || null; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- 進度 ---------- */
  function open(s, p) { var n = absM(s); return n >= p.y[0] * 12 + p.y[1] && n <= p.y[2] * 12 + p.y[3]; }
  function late(s, p) { return absM(s) > p.y[2] * 12 + p.y[3]; }
  function current(s) { // 現在該做的一幕：第一個還開著、沒做過的
    var L = steps(s), S; if (!L) return null; S = sg(s); L.forEach(function (p) { if (!S.d[p.id] && !S.x[p.id] && p.y[2] * 12 + p.y[3] < (s.flags.y0 || 1560) * 12 + 1) { S.d[p.id] = 'past'; if (p.past) p.past(tools(s, [], p)); } if (!S.d[p.id] && !S.x[p.id] && (late(s, p) || p.dead && p.dead(s))) S.x[p.id] = 1; });
    var A = L.filter(function (p) { return !S.d[p.id] && !S.x[p.id] && open(s, p) && !(p.after && p.after.some(function (q) { return !S.d[q]; })); }); return A.filter(function (p) { return !p.need || !p.need(s); })[0] || A[0] || null;
  }
  function next(s) { var L = steps(s), S = sg(s); return L.filter(function (p) { return !S.d[p.id] && !S.x[p.id] && !open(s, p) && !late(s, p) && !(p.after && p.after.some(function (q) { return S.x[q]; })); })[0] || null; }

  /* ---------- 演出 ---------- */
  function css() {
    if ($('sga-css')) return; var e = document.createElement('style'); e.id = 'sga-css';
    e.textContent = '#dlg-ov.sga-ov{display:block;position:fixed;inset:0;z-index:9000;background-color:#0b0708;background-position:center;background-size:cover;font-family:"Microsoft JhengHei",sans-serif;overflow:hidden;cursor:pointer}#dlg-ov.sga-ov:before{content:"";position:absolute;inset:0;background:linear-gradient(#0005,#0000 25%,#0000 55%,#000b)}' +
      '.sga-t{position:absolute;left:50%;top:22px;transform:translateX(-50%);color:#ffe9b0;font-size:19px;letter-spacing:4px;border-bottom:1px solid #d9b45a;padding:0 18px 6px;white-space:nowrap;text-shadow:0 2px 6px #000;z-index:3}' +
      '.sga-f{position:absolute;bottom:0;width:42vw;height:calc(88vh*var(--k,1));object-fit:contain;object-position:50% 100%;transform-origin:50% 100%;transition:filter .3s,transform .3s;filter:brightness(.42) saturate(.7);transform:scale(.95)}.sga-f.hf{bottom:120px}.sga-f.l{left:2%}.sga-f.r{right:2%}.sga-f.on{filter:drop-shadow(0 8px 10px #000a);transform:none;z-index:2}' +
      '.sga-b{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);width:min(94vw,980px);box-sizing:border-box;background:#150d10ee;border:1px solid #d9b45a;border-radius:12px;padding:16px 22px 18px;color:#fbf3e2;min-height:150px;z-index:4}.sga-n{display:inline-block;background:#d9b45a;color:#2a1c05;font-weight:700;border-radius:6px;padding:2px 14px;margin:-32px 0 6px;position:relative;font-size:16px}.sga-n:empty{display:none}.sga-x{font-size:20px;line-height:1.75;min-height:3.5em}' +
      '.sga-c{display:flex;flex-direction:column;gap:8px;margin-top:8px}.sga-c button{font:inherit;font-size:17px;text-align:left;padding:11px 16px;border-radius:9px;border:1px solid #d9b45a;background:#3a2410;color:#ffe9b0;cursor:pointer}.sga-c button:hover{background:#5c3a18}.sga-g{position:absolute;right:18px;bottom:10px;color:#d9b45a;font-size:14px}.sga-k{position:absolute;right:14px;top:16px;z-index:5;font:inherit;font-size:15px;color:#ffe9b0;background:#0009;border:1px solid #d9b45a88;border-radius:8px;padding:6px 12px;cursor:pointer}' +
      '.sga-w{position:absolute;inset:0;z-index:1;overflow:hidden;background:#0b0708 center/cover;animation:sgaIn .7s}.sga-w:before{content:"";position:absolute;inset:-50px;background:inherit;filter:blur(18px) brightness(.35)}.sga-w i{position:absolute;inset:0;background:center/cover;background-image:inherit;transform:scale(1.07);animation:sgaPan 14s ease-out both}.sga-w:after{content:"";position:absolute;inset:0;background:linear-gradient(#0004,#0000 18%,#0000 66%,#0009)}@keyframes sgaIn{from{opacity:0}}@keyframes sgaPan{from{transform:scale(1.16)}}.sga-ov.cg .sga-b{min-height:0;background:#150d10cc}.sga-ov.cg .sga-t{background:#150d10b8;border:1px solid #d9b45a88;border-radius:8px;padding:5px 20px;top:16px}.sga-ov.cg .sga-x{min-height:1.75em;text-align:center}@media(max-aspect-ratio:1/1){.sga-ov.cg .sga-t{top:58px}.sga-w i{inset:auto 0;top:17vh;height:80vw;overflow:hidden;transform:none;animation:none;box-shadow:0 0 0 1px #d9b45a88,0 10px 40px #000}}@media(prefers-reduced-motion:reduce){.sga-w,.sga-w i{animation:none}}' +
      '#sga-chip{position:fixed;left:12px;top:86px;z-index:62;max-width:min(330px,70vw);text-align:left;font:15px/1.45 "Microsoft JhengHei",sans-serif;color:#fff4dc;background:#4a1712e6;border:1px solid #e0b65c;border-left:5px solid #e0b65c;border-radius:8px;padding:6px 12px;cursor:pointer}body:has(#mp-svg) #sga-chip{top:var(--mpt,134px)}#sga-chip b{color:#ffdf90}#sga-chip small{display:block;font-size:13.5px;opacity:.92}' +
      '.sga-l{text-align:left;max-height:56vh;overflow:auto;padding:0 4px}.sga-l div{padding:7px 0;border-bottom:1px solid #fff2;font-size:16px}.sga-l i{font-style:normal;display:inline-block;width:62px;color:#ffdf90}' +
      '@media(max-width:760px),(max-aspect-ratio:1/1){.sga-f{width:62vw;height:calc(66vh*var(--k,1));bottom:16vh}.sga-f.hf{bottom:20vh}.sga-f.l{left:-6%}.sga-f.r{right:-6%}.sga-b{bottom:10px;padding:14px 16px}.sga-x{font-size:18px}.sga-t{font-size:17px;top:56px}#sga-chip{top:118px;font-size:14px}body:has(#mp-svg) #sga-chip{top:var(--mpt,178px)}}';
    document.head.appendChild(e);
  }
  function img(id) { return id === 'me' ? V7Hero.img() : V7Axis.face(id); }
  /* v8.45 Gemini 的人生場面圖（CMD-274）：這幾幕開場先亮一張整幅的圖 */
  var LIFE = { n_kicho: 'nobunaga_utsuke', n_okeh: 'nobunaga_atsumori', n_azuchi: 'nobunaga_azuchi', zori: 'hideyoshi_zori', takamatsu: 'hideyoshi_mizuzeme', daigo: 'hideyoshi_hanami', i_hito: 'ieyasu_hitojichi', i_mikata: 'ieyasu_shikami', i_edo: 'ieyasu_edo', m_hon: 'mitsuhide_renga mitsuhide_oinosaka', k_tei: 'shingen_tsutsumi', k_yu: 'shingen_onsen', e_hashi: 'kenshin_sake', e_kyo: 'kenshin_kyoto', d_fune: 'masamune_ship', d_uma: 'masamune_kitchen', y_kudo: 'yukimura_kudo', y_ten: 'yukimura_tenno', m_oshi: 'mitsunari_dike', m_kaki: 'mitsunari_kaki', q_taka: 'kanbei_takamatsu', q_josui: 'kanbei_josui', t_mori: 'toshiie_inabayama', t_sue: 'toshiie_matsu', j_mizu: 'keiji_bath', j_hase: 'keiji_hasedo', n_yone: 'kanetsugu_yonezawa', z_neko: 'yoshihiro_cats', z_kizaki: 'yoshihiro_kizaki', t_ame: 'muneshige_beggar', c_ato: 'motochika_tomb', n_byo: 'motonari_mori', u_kizu: 'ujiyasu_scar', h_mon: 'hanzo_gate', y_iemi: 'munenori_shuriken' };
  function stage(p) {
    css(); var o = document.createElement('div'); o.className = 'sga-ov'; o.id = 'dlg-ov'; o.innerHTML = '<div class="sga-t">' + esc(p.t) + '</div><button class="sga-k">略過 ≫</button><div class="sga-b"><span class="sga-n"></span><div class="sga-x"></div><div class="sga-c"></div><span class="sga-g">▼</span></div>'; document.body.appendChild(o);
    var q = function (c) { return o.querySelector(c); }, who = { l: null, r: null }, A = { el: o };
    A.bg = function (b) { o.style.backgroundImage = 'url(../assets/art2/bg/' + b + '.webp)'; }; A.bg(p.bg || 'bg_council_jp'); skip = false; q('.sga-k').onclick = function (e) { e.stopPropagation(); skip = true; if (A.fin) A.fin(); };
    function figs(id) {
      if (id && id !== 'me') who.r = id; who.l = 'me'; var h = ''; ['l', 'r'].forEach(function (z) { var u = who[z] && img(who[z]); if (u) h += '<img class="sga-f ' + z + (id === who[z] ? ' on' : '') + V7Pic.cls(u) + '" style="--k:' + V7Pic.k(u) + '" src="' + V7Pic.cut(u) + '" alt="">'; });
      o.querySelectorAll('.sga-f').forEach(function (e) { e.remove(); }); o.insertAdjacentHTML('afterbegin', h);
    }
    A.say = function (id, t) { return new Promise(function (ok) {
      if (skip) return ok(); if (id !== null) figs(id); else o.querySelectorAll('.sga-f').forEach(function (e) { e.remove(); }); q('.sga-n').textContent = !id ? '' : id === 'me' ? V7Hero.name() : (chr(id) || { name: id }).name; q('.sga-c').innerHTML = ''; q('.sga-g').style.display = ''; var x = q('.sga-x'), i = 0, tm = setInterval(function () { i += 1; x.textContent = t.slice(0, i); if (i >= t.length) { clearInterval(tm); tm = 0; } }, 24);
      A.fin = function () { clearInterval(tm); o.onclick = null; A.fin = null; ok(); }; o.onclick = function () { if (tm) { clearInterval(tm); tm = 0; x.textContent = t; } else A.fin(); };
    }); };
    A.cg = async function (b, t) { A.bg(b); if (skip) return; var w = document.createElement('div'); w.className = 'sga-w'; w.style.backgroundImage = o.style.backgroundImage; w.innerHTML = '<i></i>'; o.insertBefore(w, o.firstChild); o.classList.add('cg'); await A.say(null, t); o.classList.remove('cg'); w.remove(); };
    A.ask = function (L, t) { skip = false; return new Promise(function (ok) { figs('me'); q('.sga-n').textContent = V7Hero.name(); q('.sga-x').textContent = t || '該怎麼做？'; q('.sga-g').style.display = 'none'; o.onclick = null; q('.sga-c').innerHTML = L.map(function (b, i) { return '<button data-i="' + i + '">' + esc(b) + '</button>'; }).join(''); q('.sga-c').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; e.stopPropagation(); q('.sga-c').onclick = null; q('.sga-c').innerHTML = ''; ok(+b.dataset.i); }; }); };
    A.hide = function (v) { o.style.setProperty('display', v ? 'none' : 'block', 'important'); }; A.close = function () { o.remove(); }; return A;
  }
  /* 劇本用習慣的叫法寫，存檔裡是遊戲的技能名 */
  var SK = { 軍學: '兵法', 鐵砲: '砲術', 劍術: '武藝', 槍術: '武藝' };
  function fixSk(s) { Object.keys(SK).forEach(function (k) { var S = s.skills; if (!S || S[k] == null) return; S[SK[k]] = cl((S[SK[k]] || 0) + S[k], 0, 100); delete S[k]; }); } // 舊存檔：以前記在別名下的熟練度併回來
  function tools(S0, got, p) {
    function s() { return S0 || G.state; }
    return {
      v: function () { return sg(s()).v; }, got: got, ab: function (k) { return (s().abil || {})[k] || 40; }, sk: function (k) { fixSk(s()); return (s().skills || {})[SK[k] || k] || 0; },
      roll: function (p) { return Math.random() < cl(p, 0.1, 0.95); },
      aff: function (id, n) { s().affinity[id] = cl((s().affinity[id] || 0) + n, 0, 100); got.push((chr(id) || {}).name + '好感 ' + (n > 0 ? '+' : '') + n); },
      merit: function (n) { if (s().career && s().career.rankLevel >= 1) { V7Hyojo.addMerit(s(), n, p.t); got.push('功勳 +' + n); } else s().stats.名望 = cl(s().stats.名望 + 3, 0, 100); }, fame: function (n) { s().stats.名望 = cl(s().stats.名望 + n, 0, 100); got.push('名望 ' + (n > 0 ? '+' : '') + n); }, gold: function (n) { s().gold = Math.max(0, s().gold + n); got.push('金錢 ' + (n > 0 ? '+' : '') + n + ' 貫'); },
      skill: function (k, n) { fixSk(s()); k = SK[k] || k; s().skills[k] = cl((s().skills[k] || 0) + n, 0, 100); got.push(k + ' +' + n); }, abil: function (k, n) { s().abil[k] = cl((s().abil[k] || 40) + n, 0, 100); got.push(k + ' +' + n); }, days: function (n) { G.advanceDays(n); },
      rank: function (lv) { var c = s().career; if (!c || c.rankLevel >= lv || !c.rankLevel) return; var r = new window.V7RankPromotion().getRankInfo(lv); c.rankLevel = lv; c.rankId = r.id; c.rankName = r.name; c.merit = Math.max(c.merit || 0, r.minMerit); s().stats.名望 = Math.max(s().stats.名望, r.minFame); got.push('升任' + V7Hyojo.rankShow(s(), r.name)); },
      join: function (id, loy) { var r = s().flags.ret = s().flags.ret || { list: [], pool: [], poolM: '' }; if (!G.data.characters.some(function (c) { return c.id === id; }) || r.list.some(function (m) { return m.id === id; })) return; r.list.push({ id: id, loy: loy || 80, kuni: null }); s().affinity[id] = Math.max(60, s().affinity[id] || 0); got.push('★ ' + chr(id).name + '成為家臣'); },
      castle: function (k) { var S = s(), f = S.career && (S.career.fac || 0), cap; if (!S.career) return false; cap = V7Kuni.capital(S, f); if (V7Kuni.owner(S, k) !== f || k === cap) k = V7Kuni.K.kuni.map(function (q) { return q.i; }).filter(function (i) { return i !== cap && V7Kuni.owner(S, i) === f; })[0]; if (k == null) return false; S.flags.conq = S.flags.conq || {}; S.flags.conq[k] = 1; S.flags.seat = k; V7Naisei._dbg.dom(k).t = 500; got.push('★ 成為' + V7Kuni.K.by[k].n + '的城主'); return true; },
      ally: function (al) { var S = s(), f = V7Era.fid(al), D = S.flags.dipl; if (f < 0 || f === V7Kuni.myFac(S) || !V7Kuni.K.kuni.some(function (q) { return V7Kuni.owner(S, q.i) === f; })) return false; D = D || (S.flags.dipl = { rel: {}, base: {}, ally: {}, log: [], infamy: 0 }); D.ally[f] = 1; D.rel[f] = Math.max(60, D.rel[f] || 0); got.push('★ 與' + V7Kuni.K.fac[f].n + '結盟'); return true; },
      move: function (al, lv) { // 改投別家：身分至少 lv
        var S = s(), f = V7Era.fid(al), id = f >= 0 && V7Kuni.lordOf(f), x = id && chr(id), c = S.career, r; if (!x || V7Kuni.myFac(S) === -1 || !V7Kuni.K.kuni.some(function (q) { return V7Kuni.owner(S, q.i) === f; })) return false; S.affinity[id] = Math.max(40, S.affinity[id] || 0); if (!c || !c.rankLevel) new window.V7RankPromotion().joinLord(S, id, x.name); c = S.career;
        S.flags.facOv = S.flags.facOv || {}; if ((c.fac || 0) !== f) Object.keys(S.flags.conq || {}).forEach(function (k) { S.flags.facOv[k] = c.fac || 0; delete S.flags.conq[k]; }); c.fac = f; c.lordId = id; c.lordName = x.name; lv = Math.max(lv || 2, 2, Math.min(c.rankLevel || 2, 4)); r = new window.V7RankPromotion().getRankInfo(lv); c.rankLevel = lv; c.rankId = r.id; c.rankName = r.name; c.merit = Math.max(c.merit || 0, r.minMerit); S.affinity[id] = Math.max(40, S.affinity[id] || 0); S.flags.meirei = null; S.flags.peers = null; got.push('仕官' + V7Kuni.K.fac[f].n); return true;
      },
      take: function (ks) { var S = s(), C = S.flags.conq = S.flags.conq || {}; ks = ks.filter(function (k) { return !C[k]; }); ks.forEach(function (k) { C[k] = 1; if (S.flags.facOv) delete S.flags.facOv[k]; V7Naisei.dom(S, k); }); if (ks.length) got.push('★ 領有' + ks.map(function (k) { return V7Kuni.K.by[k].n; }).join('、')); },
      give: function (ks, al) { var S = s(), f = V7Era.fid(al), C = S.flags.conq || {}; ks = ks.filter(function (k) { return C[k]; }); S.flags.facOv = S.flags.facOv || {}; ks.forEach(function (k) { delete C[k]; S.flags.facOv[k] = f; }); if (ks.length) got.push('讓出' + ks.map(function (k) { return V7Kuni.K.by[k].n; }).join('、')); },
      chron: function (id, flip) { var S = s(), C = V7Chron._dbg, e = C.E.filter(function (x) { return x[0] === id; })[0]; if (e && (!C.st(S).d[id] || C.st(S).d[id] === 'h' && p._held === id)) C.settle(S, e, !!flip); }, // 這一幕演的就是那件天下大事：照輸贏結算領地；flip＝史實的敗方贏了
      hold: function (id) { var C = V7Chron._dbg.st(s()); if (!C.d[id]) { p._held = id; C.d[id] = 'h'; if (C.p === id) C.p = null; } }, // 先佔住，免得大事卡片同時跳出來
      own: function (k) { return V7Kuni.owner(s(), k) === -1; }, dead: function (id) { var S = s(); (S.flags.dead = S.flags.dead || {})[id] = 1; V7Kuni.syncDead(S); },
      feat: function (o) { G.addFeat({ id: o[0], name: o[1], path: '一生', summary: o[2] }); }, end: function (o) { p._end = o; }, // end：這一幕演完，人生就到此為止
      wed: function (id) { var S = s(), rel = S.relationships || (S.relationships = { bondedIds: [], spouseId: null, spouseName: null }); if (rel.spouseId) return false; rel.spouseId = id; rel.spouseName = chr(id).name; S.affinity[id] = 100; S.stats.名望 = cl(S.stats.名望 + 5, 0, 100); got.push('名望 +5'); got.push('♥ 與' + chr(id).name + '成親'); return true; }
    };
  }
  /* 給劇本用的工具：數值、身分、人、戰鬥 */
  function api(p) {
    var A = stage(p), got = [];
    Object.defineProperty(A, 's', { get: function () { return G.state; } });
    return Object.assign(A, tools(null, got, p), {
      fight: function (o) { A.hide(1); return new Promise(function (ok) { V7Grid2.brawl(G, function () {}, Object.assign({ n: 4, lv: 2, solo: true, title: p.t, scene: 'field' }, o, { done: function (w) { A.hide(0); ok(!!w); } })); }); },
      duel: function (id) { A.hide(1); return new Promise(function (ok) { V7Grid2.startDuel(G, function () {}, { aId: 'player', bId: id, scene: 'field', done: function (w) { A.hide(0); ok(!!w); } }); }); }
    });
  }
  function idle(s) { return !busy && !s.pendingEventId && !s.ending && !V7War.busy && !V7Campaign.busy && !V7Axis.open && !V7Duel.busy && !(s.flags.era && s.flags.era.ask) && !document.querySelector('#ax-ov,#sc-ov,#dlg-ov,#cp-ov,#zy-ov,.in-fac,#g2-ov,.v7g2'); }
  async function play(p) {
    busy = true; p._end = null; var a = api(p), r = 1; try { var cgs = (LIFE[p.id] || '').split(' '); for (var ci = 0; ci < cgs.length; ci++) if (cgs[ci]) await a.cg('life_' + cgs[ci], '— ' + p.t + ' —'); r = await p.go(a); } catch (e) { console.error('v7 saga', e); } a.close(); var s = G.state, S = sg(s); busy = false; delete S.x[p.id]; if (r === 'wait') { S.t = absD(s) + (p.gap || 8); R(); return; }
    S.d[p.id] = r == null ? 1 : r === 0 ? 'a' : r; S.t = absD(s) + 1; G._pushLog('【人生】' + p.t + (a.got.length ? '：' + a.got.join('、') : '')); busy = true; await V7SanCamp.card('<h2>' + esc(p.t) + '</h2><p style="font-size:18px;line-height:1.9">' + (a.got.length ? a.got.map(esc).join('<br>') : '這一天，你會記得很久。') + '</p>', ['繼續']); busy = false; if (p._end && !G.state.ending) { var e = p._end; p._end = null; G.state.ending = { own: 1, id: e[0], name: e[1], path: '一生', summary: e[2] }; G.state.flags.edWhy = 'end_fell'; delete G.state.flags.featNew; } R();
  }
  function hintOf(s, p) { var w = p.need && p.need(s); return w || p.k != null && s.flags.kuni !== p.k && '前往' + V7Kuni.K.by[p.k].n + '。' + (p.hint || '') || p.hint || ''; }
  function chip(s) {
    var e = $('sga-chip'), L = steps(s), p = L && current(s), q = L && !p && next(s), big = document.body.classList.contains('mp-full'); if (!L || !big || !(p || q) || document.querySelector('.in-fac')) { if (e) e.remove(); return; } css();
    if (!e) { e = document.createElement('button'); e.id = 'sga-chip'; document.body.appendChild(e); e.onclick = list; } var t = $('tw-place'), y = 0; e.innerHTML = p ? '<b>人生・' + esc(p.t) + '</b><small>' + esc(hintOf(s, p)) + '</small>' : '<b>人生</b><small>下一幕約在 ' + q.y[0] + ' 年 ' + q.y[1] + ' 月以後</small>';
  }
  function list() {
    var s = G.state, L = steps(s), S = sg(s), c = current(s); if (!L || !idle(s)) return;
    V7SanCamp.card('<h2>' + esc(V7Hero.name()) + '的人生</h2><div class="sga-l">' + L.slice().sort(function (x, y) { return x.y[0] - y.y[0]; }).map(function (p) { var d = S.d[p.id], x = S.x[p.id]; return '<div' + (x ? ' style="opacity:.45"' : '') + '><i>' + (d || p === c || p.y[2] === p.y[0] ? p.y[0] : p.y[0] + '～' + p.y[2]) + '</i>' + (d || p === c ? '<b>' + esc(p.t) + '</b>' : x ? esc(p.t) : '？？？') + '　' + (d === 'past' ? '往事' : d ? '✓' : x ? '錯過了' : p === c ? '<small>' + esc(hintOf(s, p)) + '</small>' : '') + '</div>'; }).join('') + '</div>', ['關閉']);
  }
  function check() { var s = G && G.state; if (!s || !V7Kuni.K) return; chip(s); if (!steps(s) || !idle(s)) return; var p = current(s), S = sg(s); if (!p || absD(s) < S.t || p.need && p.need(s) || p.k != null && s.flags.kuni !== p.k) return; play(p); }
  window.V7Saga = { stage: stage,
    add: function (cid, L) { BOOK[cid] = L; }, check: check, list: list, done: function (id) { var s = G.state; return !!(s.flags.saga && s.flags.saga.d[id]); }, get busy() { return busy; }, _dbg: { play: play, current: current, BOOK: BOOK, sg: sg },
    init: function (g, r) { G = g; R = r; css(); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { fixSk(G.state || {}); chip(G.state || {}); setTimeout(check, 350); } catch (e) { console.error(e); } }; }
  };
})();
