/* v8.05 編輯武將：改任何人物的六項能力與技藝，也能自己造一名武將放進天下。跨存檔保存在 localStorage tx7_edit：
 *   {ed:{人物id:{ab:{能力:值},sk:{技藝:值}}}, cu:[{id:'cu_n',n 名,sx,w 'jp'|'cn',pic 立繪,k 出身國,sv 1＝仕官 0＝浪人,b 生年,ab,sk,del}], n:流水號}
 * 日本的自創武將登記進 V7Era 的人生資料（滿 15 歲登場，享年 65）；刪掉的人仍可查到名字，舊存檔不會壞。CSS 前綴 xe-。 */
(function () {
  'use strict';
  var G, R, KEY = 'tx7_edit', D = { ed: {}, cu: [], n: 0 }, org = {}, ghost = {}, ov = null, U = null, AB = ['統御', '武力', '智力', '政治', '外交', '魅力'], SK = null;
  var JOB = ['samurai', 'ninja', 'pirate', 'merchant', 'tea', 'doctor', 'smith', 'exorcist'];
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(v, a, b, d) { v = Math.round(+v); return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { V7Hyojo.toast('瀏覽器不讓存檔，關掉網頁後修改會消失。'); } }
  function own(id) { return D.cu.filter(function (c) { return c.id === id; })[0]; }
  function chr(id) { return G.getCharacterById(id); }

  /* ================= 套用 ================= */
  function patch(id) { // 先還原成原本的數值，再疊上修改
    var c = chr(id), e = D.ed[id]; if (!c) return; if (!org[id]) org[id] = { ab: AB.reduce(function (o, a) { o[a] = c[a]; return o; }, {}), sk: Object.assign({}, c.技藝熟練) };
    AB.forEach(function (a) { c[a] = e && e.ab[a] != null ? e.ab[a] : org[id].ab[a]; }); c.技藝熟練 = Object.assign({}, org[id].sk, e && e.sk);
  }
  function seat(u) { var K = V7Kuni.K; return K && K.by[u.k] ? K.by[u.k].n : ''; }
  function put(u) { // 自創武將放進名冊；已經在的就更新
    var L = G.data.characters, c = ghost[u.id] || { id: u.id }, cn = u.w === 'cn', q = V7Kuni.K.by[u.k], i = L.indexOf(c), E = V7Era.D; ghost[u.id] = c;
    c.name = u.n; c.tag = (cn ? '三國/' : '') + (u.sv ? '武將' : '浪人') + '/自創'; AB.forEach(function (a) { c[a] = u.ab[a]; }); c.技藝熟練 = Object.assign({}, u.sk); c.初始據點 = seat(u); c.性別 = u.sx === 'f' ? '女' : '男'; c._k = u.k; c.招牌技 = null; delete c.world; delete c.勢力;
    if (cn) { c.world = '三國'; if (u.sv) c.勢力 = { 6: '魏', 7: '蜀', 8: '吳' }[q && q.f0]; }
    if (u.del) { if (i >= 0) L.splice(i, 1); if (E) delete E.life[u.id]; delete V7Era._dbg.base[u.id]; return; }
    if (!cn && E) { E.life[u.id] = { b: u.b, d: u.b + 65, x: 0, n: [], a: [[u.b + 15, u.sv ? '當地' : '', u.k]] }; V7Era._dbg.base[u.id] = { c: c, n: c.name, t: c.tag, k: c._k }; } // 家名查不到就會跟著該國的領主
    if (i < 0 && !((G.state && G.state.flags && G.state.flags.dead) || {})[u.id]) L.push(c);
  }
  function boot(g) {
    G = g; try { var j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.ed && j.cu) D = j; } catch (e) { }
    var f = g.getCharacterById; g.getCharacterById = function (id) { var c = f.call(this, id) || ghost[id]; if (!c && String(id).indexOf('nb_') === 0 && G.state) { sync(G.state); c = ghost[id]; } return c || null; };
    var s = chr('sg_001'); SK = Object.keys((s && s.技藝熟練) || {}); D.cu.forEach(function (u) { try { put(u); } catch (e) { console.error('v7 edit', e); } }); Object.keys(D.ed).forEach(patch);
  }
  function newb() { return (G && G.state && G.state.flags && G.state.flags.newb) || []; }
  function pic(id) { var u = own(id) || String(id).indexOf('nb_') === 0 && newb().filter(function (x) { return x.id === id; })[0]; return u ? u.pic : null; }
  /* 只屬於這個存檔的人（一門初陣）：放進名冊；換了存檔就請別的存檔的人離開 */
  function sync(s) {
    if (!V7Kuni.K) return; var L = G.data.characters, N = (s.flags && s.flags.newb) || [], on = {}; N.forEach(function (u) { on[u.id] = 1; if (!ghost[u.id] || L.indexOf(ghost[u.id]) < 0) put(u); });
    Object.keys(ghost).forEach(function (id) { if (id.indexOf('nb_') || on[id]) return; var i = L.indexOf(ghost[id]); if (i >= 0) L.splice(i, 1); if (V7Era.D) delete V7Era.D.life[id]; delete V7Era._dbg.base[id]; delete ghost[id]; });
  }

  /* ================= 畫面 ================= */
  function css() {
    if ($('xe-css')) return; var e = document.createElement('style'); e.id = 'xe-css'; e.textContent = '#xe-ov{position:fixed;inset:0;z-index:9200;background:#000a;display:flex;align-items:center;justify-content:center;font-family:"Microsoft JhengHei",sans-serif;color:#2a2118}.xe-w{width:min(97vw,1040px);height:min(95vh,740px);background:#f6efdf;border:2px solid #b8923f;border-radius:12px;display:grid;grid-template:auto 1fr/280px 1fr;overflow:hidden}.xe-h{grid-column:1/3;display:flex;gap:10px;align-items:center;padding:10px 14px;background:#2b1712;color:#ffe2a0}.xe-h b{font-size:20px;letter-spacing:2px;flex:1}' +
      '.xe-w button,.xe-w input,.xe-w select{font:inherit;font-size:16px;padding:7px 10px;border:1px solid #b8923f;border-radius:7px;background:#fffaf0;color:#2a2118;box-sizing:border-box}.xe-w button{cursor:pointer}.xe-w button.go{background:#4a1712;color:#ffe9b8}.xe-l{overflow:auto;padding:10px;border-right:1px solid #cdb98a}.xe-l>input{width:100%;margin:8px 0}.xe-l .i{display:flex;justify-content:flex-start;gap:8px;align-items:center;width:100%;text-align:left;margin-bottom:5px;padding:4px 8px}.xe-l .i.on{background:#e8d3a0;border-width:2px}.xe-l .i i{font-style:normal;margin-left:auto;font-size:13px;color:#8a2a18}' +
      '.xe-f{overflow:auto;padding:12px 16px}.xe-f h3{margin:12px 0 6px;font-size:17px;border-left:4px solid #8a2a18;padding-left:8px}.xe-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px 16px}.xe-g label{display:flex;align-items:center;gap:8px}.xe-g span{width:44px}.xe-g input[type=range]{flex:1;min-width:0;padding:0;accent-color:#8a2a18}.xe-g b{width:30px;text-align:right}.xe-p{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px}.xe-p img{height:120px;width:86px;object-fit:cover;object-position:top;background:#fff;border:2px solid #cdb98a;border-radius:7px;cursor:pointer;flex:none}.xe-p img.on{border-color:#8a2a18;box-shadow:0 0 0 2px #8a2a18}.xe-r{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}.xe-m{color:#8a2a18;min-height:24px;margin:8px 0 0}' +
      '@media(max-width:760px){.xe-w{width:100vw;height:100%;border-radius:0;grid-template:auto 34% 1fr/1fr}.xe-h{grid-column:1}.xe-l{border-right:0;border-bottom:1px solid #cdb98a}}'; document.head.appendChild(e);
  }
  function open() { css(); close(); U = { id: null, q: '', m: '' }; ov = document.createElement('div'); ov.id = 'xe-ov'; document.body.appendChild(ov); draw(); }
  function close() { if (ov) ov.remove(); ov = null; }
  function list() {
    var S = {}, L = []; D.cu.forEach(function (u) { if (!u.del) { S[u.id] = 1; L.push(chr(u.id)); } }); G.data.characters.concat(Object.keys(D.ed).map(chr)).forEach(function (c) { if (c && !S[c.id] && (!U.q || c.name.indexOf(U.q) >= 0 || String(c.tag).split('/').some(function (t) { return t.indexOf(U.q) === 0; }))) { S[c.id] = 1; L.push(c); } }); return L;
  }
  function fresh() { return { id: null, n: '', sx: 'm', w: 'jp', pic: '../assets/art2/hero/m_samurai_sengoku.webp', k: 0, sv: 1, b: Math.max(1500, ((G.state && G.state.year) || 1560) - 18), ab: AB.reduce(function (o, a) { o[a] = 60; return o; }, {}), sk: SK.reduce(function (o, a) { o[a] = 30; return o; }, {}) }; }
  function draw(keep) {
    var old = ov.querySelector('.xe-l'), y = old ? old.scrollTop : 0, L = list(), h = '<div class="xe-w"><div class="xe-h"><b>編輯武將</b><button data-x="new" class="go">＋ 新武將</button><button data-x="no">關閉</button></div><div class="xe-l"><small>自創 ' + D.cu.filter(function (u) { return !u.del; }).length + ' 人・改過 ' + Object.keys(D.ed).length + ' 人</small><input id="xe-q" placeholder="找人（名字或家名）" value="' + esc(U.q) + '">' + L.map(function (c) { return '<button class="i' + (U.id === c.id ? ' on' : '') + '" data-c="' + c.id + '">' + V7Pic.face(V7Axis.face(c.id), 40, 42, { ch: esc(c.name[0]) }) + '<span>' + esc(c.name) + '</span><i>' + (own(c.id) ? '自創' : D.ed[c.id] ? '已改' : '') + '</i></button>'; }).join('') + '</div><div class="xe-f">' + form() + '</div></div>';
    ov.innerHTML = h; ov.querySelector('.xe-l').scrollTop = y; bind();
  }
  function sl(t, k, v) { return '<label><span>' + k + '</span><input type="range" min="1" max="100" data-' + t + '="' + k + '" value="' + v + '"><b>' + v + '</b></label>'; }
  function form() {
    var u = U.u, c = u ? null : U.id && chr(U.id), h; if (!u && !c) return '<p style="font-size:18px;line-height:1.9">從左邊選一個人，改他的能力和技藝；或按「＋ 新武將」，自己造一個人放進天下。</p><p style="line-height:1.9">改動在所有存檔都有效，隨時可以還原。日本的自創武將滿 15 歲才會登場，也可以選來當主角。</p>';
    if (u) {
      var land = u.w === 'cn' ? 'cn' : 'jp', PX = []; ['m', 'f'].forEach(function (x) { if (x === u.sx) JOB.forEach(function (j) { (u.w === 'cn' ? ['sanguo'] : ['sengoku', 'tomoshibi']).forEach(function (w) { PX.push('../assets/art2/hero/' + x + '_' + j + '_' + w + '.webp'); }); }); }); if (PX.indexOf(u.pic) < 0) u.pic = PX[0];
      h = '<div class="xe-r"><input id="xe-n" maxlength="8" placeholder="姓名" value="' + esc(u.n) + '" style="width:150px"><select id="xe-sx"><option value="m">男</option><option value="f"' + (u.sx === 'f' ? ' selected' : '') + '>女</option></select><select id="xe-w"' + (u.id ? ' disabled' : '') + '><option value="jp">日本</option><option value="cn"' + (u.w === 'cn' ? ' selected' : '') + '>中原</option></select><select id="xe-k">' + V7Kuni.K.kuni.filter(function (q) { return (q.land === 'cn') === (land === 'cn'); }).map(function (q) { return '<option value="' + q.i + '"' + (q.i === u.k ? ' selected' : '') + '>' + esc(q.n) + '</option>'; }).join('') + '</select><select id="xe-sv"><option value="1">仕官當地領主</option><option value="0"' + (u.sv ? '' : ' selected') + '>浪人</option></select>' + (land === 'jp' ? '<label>生年 <input id="xe-b" type="number" min="1480" max="1605" value="' + u.b + '" style="width:92px"></label>' : '') + '</div><h3>立繪</h3><div class="xe-p">' + PX.map(function (p) { return '<img data-p="' + p + '" src="' + p + '" alt=""' + (p === u.pic ? ' class="on"' : '') + '>'; }).join('') + '</div>';
    } else h = '<div class="xe-r"><b style="font-size:22px">' + esc(c.name) + '</b><span>' + esc(c.tag) + '</span></div>' + (V7Hero.cid() === c.id ? '<p>他是你現在的主角：改動要重新開局才會用上。</p>' : '');
    var A = u ? u.ab : c, S = u ? u.sk : c.技藝熟練 || {}; h += '<h3>能力</h3><div class="xe-g">' + AB.map(function (a) { return sl('a', a, A[a]); }).join('') + '</div><h3>技藝</h3><div class="xe-g">' + SK.map(function (a) { return sl('s', a, S[a] || 1); }).join('') + '</div>';
    return h + '<p class="xe-m">' + esc(U.m) + '</p><div class="xe-r"><button class="go" data-x="ok">' + (u && !u.id ? '放進天下' : '儲存修改') + '</button>' + (u && u.id ? '<button data-x="del">' + (U.sure ? '確定刪除' + esc(u.n) + '？' : '刪除這個人') + '</button>' : !u && D.ed[c.id] ? '<button data-x="back">還原成原本的數值</button>' : '') + '</div>';
  }
  function read(u) { // 把表單讀回草稿
    var v = function (i) { var e = $(i); return e && e.value; }; if (!$('xe-n')) return; u.n = v('xe-n').trim(); u.sx = v('xe-sx'); u.w = v('xe-w'); u.k = +v('xe-k'); u.sv = +v('xe-sv'); if ($('xe-b')) u.b = num(v('xe-b'), 1480, 1605, u.b);
    ov.querySelectorAll('[data-a]').forEach(function (e) { u.ab[e.dataset.a] = +e.value; }); ov.querySelectorAll('[data-s]').forEach(function (e) { u.sk[e.dataset.s] = +e.value; });
  }
  function bind() {
    ov.querySelectorAll('input[type=range]').forEach(function (e) { e.oninput = function () { e.nextSibling.textContent = e.value; }; });
    $('xe-q').onchange = function () { U.q = this.value.trim(); if (U.u) read(U.u); draw(); };
    ov.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { var u = own(b.dataset.c); U.id = b.dataset.c; U.u = u ? JSON.parse(JSON.stringify(u)) : null; U.m = ''; U.sure = 0; draw(); if (innerWidth <= 760) ov.querySelector('.xe-f').scrollTop = 0; }; });
    ov.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { U.u.pic = b.dataset.p; ov.querySelectorAll('[data-p]').forEach(function (x) { x.className = x === b ? 'on' : ''; }); }; });
    ['xe-sx', 'xe-w'].forEach(function (i) { var e = $(i); if (e) e.onchange = function () { var w = U.u.w; read(U.u); if (U.u.w !== w) U.u.k = U.u.w === 'cn' ? 52 : 0; draw(); }; });
    ov.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { act(b.dataset.x); }; });
  }
  function act(x) {
    var u = U.u, id = U.id, e; if (x === 'no') { close(); apply(); return; } if (x === 'new') { U.u = fresh(); U.id = null; U.m = ''; U.sure = 0; draw(); return; }
    if (x === 'ok' && u) { read(u); if (!u.n) { U.m = '先給他取個名字。'; draw(); return; } if (!u.id) { u.id = 'cu_' + (++D.n); D.cu.push(u); } else D.cu[D.cu.indexOf(own(u.id))] = u; put(u); U.id = u.id; U.u = JSON.parse(JSON.stringify(u)); U.m = u.n + '已經在這個天下了。' + (u.w === 'jp' && V7Era.on(G.state) && u.b + 15 > G.state.year ? '（' + (u.b + 15) + ' 年登場）' : ''); }
    else if (x === 'ok') { patch(id); e = { ab: {}, sk: {} }; ov.querySelectorAll('[data-a]').forEach(function (i) { if (+i.value !== org[id].ab[i.dataset.a]) e.ab[i.dataset.a] = +i.value; }); ov.querySelectorAll('[data-s]').forEach(function (i) { if (+i.value !== (org[id].sk[i.dataset.s] || 1)) e.sk[i.dataset.s] = +i.value; }); if (Object.keys(e.ab).length + Object.keys(e.sk).length) D.ed[id] = e; else delete D.ed[id]; patch(id); U.m = '改好了。'; }
    else if (x === 'back') { delete D.ed[id]; patch(id); U.m = '已還原。'; }
    else if (x === 'del') { if (!U.sure) { U.sure = 1; draw(); return; } e = own(id); e.del = 1; put(e); U.u = U.id = null; U.sure = 0; U.m = ''; }
    save(); apply(); draw();
  }
  function apply() { if (G.state) { V7Kuni.apply(); if (V7Axis.open) V7Axis.repage(); else R(); } }
  window.V7Edit = { sync: sync, boot: boot, pic: pic, open: open, init: function (g, r) { R = r; var prev = window.V7AfterRender; window.V7AfterRender = function () { try { if (G.state && G.state.hero) sync(G.state); } catch (e) { console.error('v7 edit', e); } if (prev) prev.apply(this, arguments); }; var b = $('btn-edit'); if (b) b.onclick = open; }, get on() { return !!ov; } };
})();
