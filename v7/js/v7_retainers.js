/* v7.34 家臣登用與任命（信長之野望、三國志10 這類的「登用在野武將→任命城主」玩法；規則與文字皆自寫）。
 * 狀態 s.flags.ret = { list:[{id, loy, kuni}], pool:[人物id], poolM:'年:月' }。
 * 登用：每月刷新在野名簿；費用依能力；成功率看你的魅力、名望、對方好感。家臣上限＝(身分/2 取整)×2＋領國數×2；大名是 20＋領國數×4。
 * 任命：把家臣派去當領國城主，每月依政治（農業）、魅力（商業）、統御（兵力）、武力（城防）加成；忠誠度過低會叛離。 */
(function () {
  'use strict';
  var G, R, K = null, msg = '';
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function load() { if (K) return Promise.resolve(); return V7Kuni.load().then(function (j) { K = j;  }); }
  function chr(id) { return G.getCharacterById(id); }
  function rt(s) { var f = s.flags; if (!f.ret) f.ret = { list: [], pool: [], poolM: '' }; return f.ret; }
  function rank(s) { return (s.career && s.career.rankLevel) || 0; }
  function conqIds(s) { return Object.keys(s.flags.conq || {}); }
  function cap(s) { var n = conqIds(s).length, yo = rt(s).list.filter(function (m) { return m.yo; }).length; if (n && V7Kuni.myFac(s) === -1) return 20 + n * 4 + yo; return Math.floor(rank(s) / 2) * 2 + n * 2 + yo; } // 寄騎不佔名額；自立的大名廣納家臣
  function inCn(s) { var k = s.flags.kuni; return K && k != null && K.by[k] && K.by[k].land === 'cn'; }
  function cost(c) { return Math.round(((c.武力 || 40) + (c.智力 || 40) + (c.政治 || 40) + (c.統御 || 40) + (c.魅力 || 40) + (c.外交 || 40)) / 6 * 3); }
  function isMine(s, id) { return rt(s).list.some(function (x) { return x.id === id; }); }
  function refreshPool(s) {
    var r = rt(s), key = s.year + ':' + s.month + ':' + (inCn(s) ? 'cn' : 'jp'); if (r.poolM === key && r.pool.length) return;
    var world = inCn(s) ? '三國' : null;
    var all = (G.data.characters || []).filter(function (c) { return !V7Kuni.taken(s, c.id) && !(V7Kuni.K && V7Kuni.K.fac.some(function (x, f) { return !x.hide && V7Kuni.lordOf(f) === c.id; })) && (world ? c.world === '三國' : c.world !== '三國'); });
    if (!world && V7Era.on(s)) { var fr = all.filter(function (c) { return V7Kuni.affil(c) == null; }); if (fr.length >= 4) all = fr; } // 有主家的人不會出現在在野名簿
    r.pool = all.sort(function () { return Math.random() - 0.5; }).slice(0, 10).map(function (c) { return c.id; }); r.poolM = key;
  }
  function recruit(id) {
    var res = G.runSystem(function (s) {
      var r = rt(s), c = chr(id), ab = s.abil || {}; if (!c) return { ok: false, message: '找不到人物。' };
      if (r.list.length >= cap(s)) return { ok: false, message: '家臣名額已滿（上限 ' + cap(s) + '）。晉升身分或攻下領國可增加名額。' };
      var co = cost(c); if (s.gold < co) return { ok: false, message: '登用費需要 ' + co + ' 貫。' };
      s.gold -= co; var aff = (s.affinity && s.affinity[id]) || 0;
      var p = Math.max(0.1, Math.min(0.92, 0.25 + (ab.魅力 || 30) / 220 + s.stats.名望 / 250 + aff / 220 + rank(s) * 0.03));
      if (Math.random() < p) { r.list.push({ id: id, loy: 60, kuni: null }); r.pool = r.pool.filter(function (x) { return x !== id; }); return { ok: true, message: c.name + '接受登用，成為你的家臣！（−' + co + ' 貫）' }; }
      return { ok: true, message: c.name + '婉拒了登用（聘金 ' + co + ' 貫不退，成功率約 ' + Math.round(p * 100) + '%）。' };
    }, 0);
    msg = res && res.message || ''; R();
  }
  function assign(id, kid) {
    var res = G.runSystem(function (s) {
      var r = rt(s), m = r.list.filter(function (x) { return x.id === id; })[0]; if (!m) return { ok: false }; if (kid !== '' && V7Nobu.rk(m) < 2) return { ok: false, message: '城主要侍大將以上。' + chr(id).name + '還是' + V7Nobu.rkName(m) + '，先到「領國經營」派去當代官或領主累積勳功。' }; if (m.kuni !== (kid === '' ? null : +kid)) V7Nobu.vacate(s, m);
      r.list.forEach(function (x) { if (kid !== '' && x.kuni === +kid && x.id !== id) x.kuni = null; });
      m.kuni = kid === '' ? null : +kid; syncLord(s);
      return { ok: true, message: kid === '' ? chr(id).name + '解除城主任命。' : chr(id).name + '就任' + K.by[kid].n + '國城主。' };
    }, 0);
    msg = res && res.message || ''; R();
  }
  function ensureDom(s, k) { var f = s.flags; if (!f.dom) f.dom = {}; if (!f.dom[k]) f.dom[k] = { a: 3, c: 3, o: 50 }; var d = f.dom[k]; if (d.t == null) d.t = 300; if (d.w == null) d.w = 0; return d; }
  function syncLord(s) { // 把城主的防衛加成寫進領國（v7_naisei.js 的 power 會讀 d.lb）
    rt(s).list.forEach(function (m) { if (m.kuni != null) ensureDom(s, m.kuni); });
    var dm = s.flags.dom || {}; Object.keys(dm).forEach(function (k) { dm[k].lb = 0; });
    rt(s).list.forEach(function (m) { if (m.kuni != null && dm[m.kuni]) { var c = chr(m.id); dm[m.kuni].lb = Math.round((c.統御 || 40) * 3 + (c.武力 || 40)) + (m.fu ? 120 : 0); } });
  }
  function reward(id) {
    var res = G.runSystem(function (s) { var m = rt(s).list.filter(function (x) { return x.id === id; })[0]; if (!m) return { ok: false }; if (s.gold < 100) return { ok: false, message: '賞賜需要 100 貫。' }; s.gold -= 100; m.loy = Math.min(100, m.loy + 15); return { ok: true, message: '賞賜' + chr(id).name + '（−100 貫），忠誠 +15。' }; }, 0);
    msg = res && res.message || ''; R();
  }
  function dismiss(id) {
    var res = G.runSystem(function (s) { var r = rt(s); r.list = r.list.filter(function (x) { return x.id !== id; }); syncLord(s); return { ok: true, message: chr(id).name + '離開了你的麾下。' }; }, 0);
    msg = res && res.message || ''; R();
  }
  function monthTick(core) {
    var s = core.state, r = rt(s); if (!r.list.length) return; var pay = 0;
    r.list.slice().forEach(function (m) {
      var c = chr(m.id), sal = m.yo ? 0 : 5; if (s.gold >= sal) { s.gold -= sal; pay += sal; m.loy = Math.min(100, m.loy + (m.kuni != null ? 1 : 0)); } else m.loy -= 6;
      if (m.kuni != null) {
        var d = ensureDom(s, m.kuni);
        if (d) { if (d.a < 10 && Math.random() < (c.政治 || 40) / 260) d.a++; if (d.c < 10 && Math.random() < (c.魅力 || 40) / 260) d.c++; d.t = Math.min(V7Nobu.cap(s, m.kuni), (d.t || 0) + Math.round((c.統御 || 40) * 0.8)); if (d.o < 100 && Math.random() < 0.4) d.o++; if (d.w < 5 && Math.random() < (c.武力 || 40) / 900) d.w++; }
      }
      if (m.loy < 20 && Math.random() < 0.5) { r.list = r.list.filter(function (x) { return x !== m; }); core._pushLog('【家臣】' + c.name + '對你失望，離開了麾下！' + (m.kuni != null && K ? K.by[m.kuni].n + '國的城主之位出缺。' : '')); }
    });
    syncLord(s); if (pay) core._pushLog('【家臣】本月支付家臣俸祿 ' + pay + ' 貫。');
  }
  function draw() {
    var box = $('ret-panel'); if (!box || !K) return; var s = G.getState(), r = rt(s); refreshPoolLocal(s); var h = '', cp = cap(s), ids = conqIds(s);
    h += '<p>家臣 <b>' + r.list.length + '／' + cp + '</b>　每月俸祿 5 貫／人　（上限＝身分÷2×2＋領國數×2；身分 ' + rank(s) + '、領國 ' + ids.length + '）</p>';
    h += '<h3 style="margin:6px 0">家臣</h3>';
    if (!r.list.length) h += '<p style="color:#777">還沒有家臣。從下面的在野名簿登用人才。</p>';
    r.list.forEach(function (m) {
      var c = chr(m.id), opts = '<option value="">（未任命）</option>' + ids.map(function (i) { return '<option value="' + i + '"' + (m.kuni === +i ? ' selected' : '') + '>' + esc(K.by[i].n) + '國城主</option>'; }).join('');
      h += '<div style="border:1px solid #ccb;border-radius:8px;padding:6px 10px;margin:5px 0;overflow:hidden"><span style="float:left;margin-right:10px">' + V7Pic.face(V7Axis.face(c.id), 58, 66, { ch: esc(c.name[0]) }) + '</span><b>' + esc(c.name) + '</b>　武' + c.武力 + ' 智' + c.智力 + ' 政' + c.政治 + ' 魅' + c.魅力 + ' 統' + c.統御 + '　忠誠 <b>' + m.loy + '</b>' + (m.yo ? '　<span style="color:#0f5a7a">寄騎</span>' : '') + V7Fu.tag(m) + '<br><select data-as="' + m.id + '">' + opts + '</select> <button data-rw="' + m.id + '">賞賜 100 貫</button> <button data-ds="' + m.id + '">放逐</button></div>';
    });
    h += '<h3 style="margin:8px 0 4px">在野名簿（每月刷新' + (inCn(s) ? '，目前在中原：三國人物' : '') + '）</h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px">';
    r.pool.forEach(function (id) { var c = chr(id); if (!c) return; h += '<div style="border:1px solid #ddd;border-radius:8px;padding:5px 8px;font-size:14px;display:flex;gap:9px;align-items:center">' + V7Pic.face(V7Axis.face(c.id), 64, 76, { ch: esc(c.name[0]) }) + '<div><b>' + esc(c.name) + '</b>' + (c.初始據點 ? '（' + esc(c.初始據點) + '）' : '') + '<br>武' + c.武力 + ' 智' + c.智力 + ' 政' + c.政治 + ' 外' + c.外交 + ' 魅' + c.魅力 + ' 統' + c.統御 + '<br><button data-rc="' + id + '"' + (r.list.length >= cp ? ' disabled' : '') + '>登用 ' + cost(c) + ' 貫</button></div></div>'; });
    h += '</div><p style="color:#a33;min-height:1.3em">' + esc(msg) + '</p>'; box.innerHTML = h;
    box.querySelectorAll('button[data-rc]').forEach(function (b) { b.onclick = function () { recruit(b.dataset.rc); }; });
    box.querySelectorAll('button[data-rw]').forEach(function (b) { b.onclick = function () { reward(b.dataset.rw); }; });
    box.querySelectorAll('button[data-ds]').forEach(function (b) { b.onclick = function () { dismiss(b.dataset.ds); }; });
    box.querySelectorAll('select[data-as]').forEach(function (b) { b.onchange = function () { assign(b.dataset.as, b.value); }; });
  }
  function refreshPoolLocal(s) { // getState 是複本，名簿要寫回真正的 state
    var live = G.state; refreshPool(live); s.flags.ret = JSON.parse(JSON.stringify(live.flags.ret));
  }
  function build() {
    if ($('ret-card')) return;
    var sec = document.createElement('section'); sec.className = 'card'; sec.id = 'ret-card'; sec.style.gridColumn = '1/-1';
    sec.innerHTML = '<h2>家臣登用與任命</h2><div id="ret-panel"></div>';
    var ref = $('naisei-card') || $('hyojo-card') || $('siege-card'); if (ref && ref.parentNode) ref.parentNode.insertBefore(sec, ref); else document.body.appendChild(sec);
  }
  (function hook() {
    var C = window.V7Core; if (!C || !C.prototype || !C.prototype._advanceMonth) { setTimeout(hook, 300); return; }
    if (C.prototype._advanceMonth._ret) return;
    var orig = C.prototype._advanceMonth;
    C.prototype._advanceMonth = function (months) { var r = orig.apply(this, arguments); try { for (var i = 0; i < (months || 1); i++) monthTick(this); } catch (e) { console.error('v7 ret', e); } return r; };
    C.prototype._advanceMonth._ret = 1;
  })();
  window.V7Retainers = { cap: cap,
    cap: function (s) { return cap(s); }, sync: syncLord,
    init: function (game, render) { G = game; R = render; build(); load().then(function () { var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { draw(); } catch (e) { console.error(e); } }; draw(); }); },
    _dbg: { get G() { return G; }, rt: function () { return rt(G.state); }, tick: function () { monthTick(G); }, cap: function () { return cap(G.state); } }
  };
})();
