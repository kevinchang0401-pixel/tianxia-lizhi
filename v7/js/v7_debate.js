/* v7.36 舌戰（三國志10 的「武將對論」玩法；規則與文字皆自寫）。
 * 流程：選對手與賭注 → 3 回合，每回合選「理（理詰）／情（情義）／利（利益）」。相剋：理勝利、利勝情、情勝理。
 * 每回合：贏＋氣勢（20＋雙方能力差÷4），輸－氣勢，平手雙方 +5。第 1 回合後會看出對手的偏好；對手偏好依其能力（智力高偏理、魅力高偏情、政治高偏利）。
 * 3 回合後氣勢高者勝：勝＋名望、好感、賭注；敗損賭注。 */
(function () {
  'use strict';
  var G, R, D = null, msg = '';
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  var MV = ['理', '情', '利'], BEATS = { '理': '利', '利': '情', '情': '理' }, DESC = { '理': '理詰：以道理與事實辯駁', '情': '情義：以人情與大義打動', '利': '利益：以得失與好處說服' };
  function chr(id) { return (G.data.characters || []).filter(function (c) { return c.id === id; })[0]; }
  var KB = null; function inCn(s) { var k = s.flags.kuni; return KB && k != null && KB[k] && KB[k].land === 'cn'; }
  function candidates() { var s = G.state, cn = inCn(s); return (G.data.characters || []).filter(function (c) { return c.id !== 'sg_001' && (cn ? c.world === '三國' : c.world !== '三國'); }).sort(function () { return Math.random() - 0.5; }).slice(0, 8); }
  var cand = null;
  function mine(s) { var a = s.abil || {}; return { int: a.智力 || 40, dip: a.外交 || 30, cha: a.魅力 || 30, pol: a.政治 || 30 }; }
  function pref(c) { var w = { '理': c.智力 || 40, '情': c.魅力 || 40, '利': c.政治 || 40 }, tot = w.理 + w.情 + w.利, r = Math.random() * tot; return r < w.理 ? '理' : r < w.理 + w.情 ? '情' : '利'; }
  function start(id, stake) {
    var s = G.state, c = chr(id); if (s.gold < stake) { msg = '賭注不足。'; R(); return; }
    var me = mine(s); D = { c: c, stake: stake, round: 1, me: 0, op: 0, log: [], seen: [], myP: (me.int + me.dip) / 2, opP: ((c.智力 || 40) + (c.外交 || 40)) / 2, done: null }; msg = ''; R();
  }
  function pick(mv) {
    if (!D || D.done) return; var om = pref(D.c); if (D.seen.length && Math.random() < 0.5) om = D.seen[0]; // 對手有一半機率沿用上次主張
    var gap = (D.myP - D.opP) / 4, res, t;
    if (mv === om) { D.me += 5; D.op += 5; res = '平手'; } else if (BEATS[mv] === om) { t = Math.round(20 + gap); D.me += t; D.op -= Math.round(t / 3); res = '你贏'; } else { t = Math.round(20 - gap); D.op += t; D.me -= Math.round(t / 3); res = '你輸'; }
    D.seen.unshift(om); D.log.push('第 ' + D.round + ' 回合：你用「' + mv + '」，' + D.c.name + '用「' + om + '」→ ' + res + '（氣勢 你 ' + D.me + '：' + D.op + ' 對手）');
    if (D.round >= 3) finish(); else D.round++; R();
  }
  function finish() {
    var win = D.me > D.op, tie = D.me === D.op, c = D.c, st = D.stake;
    G.runSystem(function (s) {
      if (win) { s.gold += st; s.stats.名望 = Math.min(100, s.stats.名望 + 2); s.affinity = s.affinity || {}; s.affinity[c.id] = Math.min(100, (s.affinity[c.id] || 0) + 8); if (s.abil) s.abil.智力 = Math.min(100, s.abil.智力 + 1); if (s.career && s.career.rankLevel >= 1) s.career.merit = (s.career.merit || 0) + 15; }
      else if (!tie) { s.gold = Math.max(0, s.gold - st); s.stats.名望 = Math.max(0, s.stats.名望 - 1); }
      return { ok: true };
    }, 0);
    D.done = win ? '舌戰獲勝！贏得賭注 ' + st + ' 貫、名望 +2、' + c.name + '好感 +8、智力 +1' + (G.state.career && G.state.career.rankLevel >= 1 ? '、功勳 +15' : '') + '。' : tie ? '勢均力敵，不分勝負。' : '舌戰落敗，損失賭注 ' + st + ' 貫、名望 −1。';
  }
  function draw() {
    var box = $('debate-panel'); if (!box) return; var s = G.getState(), h = '';
    if (!D) {
      if (!cand) cand = candidates();
      h += '<p>與武將舌戰，3 回合比氣勢。理勝利、利勝情、情勝理；對手的偏好依他的智力（偏理）、魅力（偏情）、政治（偏利）。</p><p>賭注：<select id="db-stake"><option value="0">無</option><option value="100">100 貫</option><option value="300">300 貫</option></select></p><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px">';
      cand.forEach(function (c) { h += '<div style="border:1px solid #ddd;border-radius:8px;padding:5px 8px;font-size:13px"><b>' + esc(c.name) + '</b>　智' + c.智力 + ' 外' + c.外交 + ' 魅' + c.魅力 + ' 政' + c.政治 + '<br><button data-db="' + c.id + '">挑戰舌戰</button></div>'; });
      h += '</div>' + (msg ? '<p style="color:#a33">' + esc(msg) + '</p>' : ''); box.innerHTML = h;
      box.querySelectorAll('button[data-db]').forEach(function (b) { b.onclick = function () { start(b.dataset.db, +$('db-stake').value); }; }); return;
    }
    h += '<p>對手：<b>' + esc(D.c.name) + '</b>　賭注 ' + D.stake + ' 貫　第 ' + Math.min(D.round, 3) + '／3 回合　氣勢 你 <b>' + D.me + '</b>：<b>' + D.op + '</b> 對手</p>';
    if (D.seen.length) h += '<p style="font-size:13px;color:#555">觀察：對手上回合用「' + D.seen[0] + '」，常會再用同一招。</p>';
    if (!D.done) h += '<p>' + MV.map(function (m) { return '<button class="btn-primary" data-mv="' + m + '" title="' + DESC[m] + '" style="margin:2px">' + m + '<br><small>' + DESC[m].split('：')[1] + '</small></button>'; }).join(' ') + '</p>';
    h += '<div style="font-size:13px;color:#444">' + D.log.map(esc).join('<br>') + '</div>';
    if (D.done) { h += '<p style="color:#a33"><b>' + esc(D.done) + '</b></p><button id="db-again" class="btn-primary">再來一場</button>'; }
    box.innerHTML = h; box.querySelectorAll('button[data-mv]').forEach(function (b) { b.onclick = function () { pick(b.dataset.mv); }; });
    var a = $('db-again'); if (a) a.onclick = function () { D = null; cand = null; R(); };
  }
  function build() {
    if ($('debate-card')) return;
    var sec = document.createElement('section'); sec.className = 'card'; sec.id = 'debate-card'; sec.style.gridColumn = '1/-1';
    sec.innerHTML = '<h2>舌戰（武將對論）</h2><div id="debate-panel"></div>';
    var ref = $('ret-card') || $('siege-card'); if (ref && ref.parentNode) ref.parentNode.insertBefore(sec, ref); else document.body.appendChild(sec);
  }
  window.V7Debate = { init: function (game, render) { G = game; R = render; build(); fetch('./data/v7_kuni.json?v=726').then(function (r) { return r.json(); }).then(function (j) { KB = {}; j.kuni.forEach(function (q) { KB[q.i] = q; }); cand = null; }); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { draw(); } catch (e) { console.error(e); } }; draw(); }, _dbg: { get D() { return D; }, start: start, pick: pick } };
})();
