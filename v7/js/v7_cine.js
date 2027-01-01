/* v8.51 合戰過場短片（CMD-304）、出陣與攻城的場面圖（CMD-302）、叫陣與單挑台詞（CMD-309）。
 * 短片與出陣畫面都可以點一下跳過；放不出來就直接略過，不擋遊戲。 */
(function () {
  'use strict';
  var G, CINE = { okehazama: 'okehazama', kawanaka: 'kawanakajima', nagashino: 'nagashino', sekigahara: 'sekigahara', guandu: 'guandu', chibi: 'chibi', yiling: 'yiling', wuzhang: 'wuzhang' };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function overlay(html, ms, setup) {
    return new Promise(function (ok) {
      var o = document.createElement('div'), tm, end = false; o.id = 'cp-ov'; o.className = 'cine-ov';
      o.style.cssText = 'position:fixed;inset:0;z-index:9500;background:#0b0708;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;cursor:pointer;font-family:"Microsoft JhengHei",sans-serif;color:#fbf3e2;padding:12px;box-sizing:border-box';
      o.innerHTML = html + '<div style="font-size:14px;color:#d9b45a">點一下略過 ≫</div>'; document.body.appendChild(o);
      function done() { if (end) return; end = true; clearTimeout(tm); o.remove(); ok(); }
      o.onclick = done; tm = setTimeout(done, ms); if (setup) setup(o, done);
    });
  }
  function play(id, title) {
    var f = CINE[id]; if (!f) return Promise.resolve();
    return overlay('<div style="font-size:22px;letter-spacing:4px;color:#ffe9b0">' + esc(title || '') + '</div><video muted playsinline autoplay preload="auto" src="../assets/art2/cine/cine_' + f + '.mp4" style="width:100%;max-width:1100px;max-height:70vh"></video>', 12000, function (o, done) {
      var v = o.querySelector('video'); v.muted = true; v.onended = done; v.onerror = done; var p = v.play(); if (p && p.catch) p.catch(done);
    });
  }
  /* 個性：看能力與出身，同一個人永遠是同一種講話方式 */
  function nature(c) { var w = c.武力 || 40, i = c.智力 || 40; if (/忠|四天王|五虎|譜代/.test(c.tag || '')) return '忠義'; if (w >= 85 || w > i + 20) return '剛猛'; if (i >= 85 && (c.魅力 || 0) < 80) return '狡黠'; if (i >= 70) return '沉著'; return ['剛猛', '沉著', '狡黠', '忠義'][String(c.id || c.name).length % 4]; }
  function who(id) { if (id === 'player') { var a = G.state.abil || {}; return { id: 'player', name: V7Hero.name(), 武力: a.武力, 智力: a.智力, 魅力: a.魅力 }; } return id && G.getCharacterById(id); }
  function cnLand() { var q = window.V7Kuni && V7Kuni.K.by[G.state.flags.kuni || 0]; return !!q && q.land === 'cn'; }
  var turn = 0;
  function cry(sit, c) {
    var D = window.V7Sg && V7Sg.data, L = D && D.lines && D.lines[cnLand() ? 'cn' : 'jp']; if (!L || !c || !L[sit]) return null;
    var A = L[sit][nature(c)] || []; return A.length ? A[(String(c.id || c.name).split('').reduce(function (n, x) { return n + x.charCodeAt(0); }, 0) + (turn += 1)) % A.length] : null;
  }
  /* 不擋操作的一句話：畫面上方浮出來，幾秒後消失 */
  function bubble(c, sit) {
    var t = cry(sit, c); if (!t) return; var old = document.getElementById('cry-b'); if (old) old.remove();
    var e = document.createElement('div'); e.id = 'cry-b'; e.style.cssText = 'position:fixed;left:50%;top:190px;transform:translateX(-50%);z-index:2147483000;pointer-events:none;width:min(92vw,560px);box-sizing:border-box;background:#150d10ee;border:1px solid #d9b45a;border-radius:10px;padding:10px 16px;color:#fbf3e2;font:17px/1.6 "Microsoft JhengHei",sans-serif';
    e.innerHTML = '<b style="color:#ffdf90">' + esc(c.name) + '</b><br>「' + esc(t) + '」'; document.body.appendChild(e); setTimeout(function () { e.remove(); }, 3500);
  }
  /* 出陣畫面：攻城看地形挑城的圖，野戰挑行軍的圖，兩邊大將各喊一句 */
  function intro(o) {
    var s = G.state, q = window.V7Kuni && V7Kuni.K.by[o.k != null ? o.k : s.flags.kuni || 0], ter = String(o.ter || q && q.ter || ''), land = cnLand() ? 'cn' : 'jp', img;
    if (o.kind === 'castle') img = 'siege_' + land + '_' + (/山/.test(ter) ? 'mount' : /海|水|湖|江/.test(ter) ? 'water' : /隘|關/.test(ter) ? 'pass' : 'plain');
    else img = 'march_' + land + '_' + (/海|水|江/.test(ter) ? 'river' : ['muster', 'column', 'river', 'camp'][((o.k || 0) + s.month) % 4]);
    var say = [[o.mine && o.mine[0], '#ffdf90'], [o.en && o.en[0], '#ff9c8a']].map(function (x) { var c = x[0] && who(x[0].cid), t = c && cry('開戰叫陣', c); return t ? '<div style="width:min(94vw,760px);font-size:17px;line-height:1.6"><b style="color:' + x[1] + '">' + esc(c.name) + '</b>「' + esc(t) + '」</div>' : ''; }).join('');
    return overlay('<div style="font-size:22px;letter-spacing:4px;color:#ffe9b0">' + esc(o.name || '出陣') + '</div><img alt="" src="../assets/art2/bg/' + img + '.webp" style="width:100%;max-width:960px;max-height:52vh;object-fit:cover;border-radius:10px">' + say, 5000);
  }
  var hooked = false;
  function hook() {
    if (hooked || !window.V7War || !window.V7Grid2) return; hooked = true;
    var battle = V7War.battle; V7War.battle = async function (o) {
      var show = o && !o.auto && o.box; if (show) await intro(o);
      var r = await battle.apply(this, arguments); if (show && r && o.mine && o.mine[0]) bubble(who(o.mine[0].cid), r.won ? '勝利' : '撤退'); return r;
    };
    var duel = V7Grid2.startDuel; V7Grid2.startDuel = function (core, render, o) {
      var a = who(o.aId || 'player'), b = o.foe ? { name: o.foe.n, 武力: o.foe.武 } : who(o.bId), done = o.done;
      var p = duel.call(this, core, render, Object.assign(o, { done: done && function (won, flee) { if (!flee) bubble(won ? a : b, '勝利'); return done.apply(this, arguments); } }));
      if (b) bubble(b, '單挑'); return p;
    };
  }
  window.V7Cine = { play: play, intro: intro, cry: cry, init: function (game) { G = game; setTimeout(hook, 0); } };
})();
