/* v8.12 人脈與風聞：人物之間的關係（親子、師徒、宿敵…）、熟人引薦、親疏牽動、各國風聞、學問所的史書。
 * 資料 data/v7_ties.json 由 tools/ties_data.py 從公開史實資料產生：t 關係 [甲,乙,關係,起,迄,說明,可信度 0 史實 1 軍記 2 傳說]、n 後世稱號、e 大事年表。
 * 狀態：flags.en={i:{人:1} 已引薦過、r:{人:1} 已牽動過、m 主角人脈處理到哪個月、w:[國,倍率,到期月] 商機、b 讀史書的月份} */
(function () {
  'use strict';
  var G, R, D = null, BY = {}, ui = { y: 0, c: '' }, GOOD = { 親子: 1, 兄弟: 1, 兄妹: 1, 姊弟: 1, 姊妹: 1, 夫妻: 1, 養子: 1, 師徒: 1, 主從: 1, 盟友: 1, 知己: 1, 茶友: 1, 祖孫: 1, 叔姪: 1, 從兄弟: 1, 翁婿: 1, 舅甥: 1, 恩義: 1 };
  var OWN = { 夫妻: 65, 親子: 55, 養子: 50, 兄弟: 50, 兄妹: 50, 姊弟: 50, 姊妹: 50, 知己: 45, 師徒: 45, 茶友: 40, 主從: 30, 盟友: 25, 祖孫: 50, 叔姪: 45, 從兄弟: 40, 翁婿: 45, 舅甥: 45, 恩義: 50 }, FAITH = ['', '（軍記所載）', '（傳說）'];
  function $(i) { return document.getElementById(i); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function absM(s) { return s.year * 12 + s.month; }
  function F(s) { return s.flags.en || (s.flags.en = { i: {}, r: {} }); }
  function chr(id) { return G.getCharacterById(id); }
  function me() { return V7Hero.cid(); }
  function era(s) { return !!(window.V7Era && V7Era.on(s)); }
  function dead(s, id) { return !!(s.flags.dead || {})[id]; }
  function up(s, id, n) { s.affinity[id] = Math.max(0, Math.min(100, (s.affinity[id] || 0) + n)); }
  /* 這個人現在已經有的關係：沒開始的不說破；沒有年代的劇本全部列出 */
  function ties(s, id) {
    return (BY[id] || []).filter(function (t) { return !era(s) || !t[3] || t[3] <= s.year; }).map(function (t) {
      var a = t[0] === id, o = a ? t[1] : t[0], k = t[2]; return { id: o, c: chr(o), k: k === '親子' ? (a ? '子女' : '父母') : k === '養子' ? (a ? '養子' : '養父') : k === '師徒' ? '師徒' : k === '祖孫' ? (a ? '孫輩' : '祖輩') : k === '叔姪' ? (a ? '姪輩' : '叔伯') : k === '翁婿' ? (a ? '女婿' : '岳父') : k === '舅甥' ? (a ? '外甥' : '舅父') : k === '恩義' ? '撫育之恩' : k === '兄弟' ? '手足' : k, raw: k, d: t[5] + FAITH[t[6]] };
    }).filter(function (x) { return x.c && x.id !== id; });
  }
  function known(id) { return !!(D && (BY[id] || D.n[id])); }
  function css() {
    if ($('en-css')) return; var e = document.createElement('style'); e.id = 'en-css';
    e.textContent = '#en-ov{position:fixed;inset:0;z-index:8650;background:#000b;display:flex;align-items:center;justify-content:center;font-family:"Microsoft JhengHei",sans-serif}#en-bx{width:min(94vw,760px);max-height:90vh;overflow:auto;background:#f4ead2;color:#3a2a1a;border:3px solid #8a6a3a;border-radius:10px;padding:14px 16px}#en-bx h2{margin:0 0 4px;font-size:21px;color:#5a2a16}#en-bx .nk{margin:4px 0 10px;line-height:1.6;font-size:16px}#en-bx .gd{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:8px}#en-bx .rw{display:flex;gap:10px;background:#fff8e6;border:1px solid #cdb68a;border-radius:8px;padding:6px;font-size:15px;line-height:1.5;align-items:flex-start}#en-bx .rw>div{min-width:0}#en-bx .rw .nf{flex:none;width:58px;height:66px;display:flex;align-items:center;justify-content:center;background:#ddc9a0;border-radius:6px;font-size:24px}#en-bx .tg{display:inline-block;background:#6a4a2a;color:#fff3d8;border-radius:4px;padding:0 7px;margin-right:6px;font-size:14px}#en-bx .tg.b{background:#9a2f22}#en-bx .x{display:block;text-align:center;width:auto;margin:12px auto 0;padding:9px 34px;font-size:16px}@media(max-width:480px){#en-bx .gd{grid-template-columns:1fr}}#shi-panel details{border-bottom:1px solid #8884;padding:7px 2px}#shi-panel summary{cursor:pointer;line-height:1.6}#shi-panel select{font-size:16px;padding:6px;margin-right:8px}#shi-panel .wf{opacity:.8}';
    document.head.appendChild(e);
  }
  /* 人脈一覽 */
  function show(id) {
    css(); var s = G.state, c = chr(id), L = ties(s, id), nk = D.n[id] || [], o = document.createElement('div'); o.id = 'en-ov'; var old = $('en-ov'); if (old) old.remove();
    L.sort(function (a, b) { return (a.raw === '宿敵') - (b.raw === '宿敵') || (b.id === me()) - (a.id === me()) || (s.affinity[b.id] || 0) - (s.affinity[a.id] || 0); });
    o.innerHTML = '<div id="en-bx" role="dialog" aria-label="' + esc(c.name) + '的人脈"><h2>' + esc(c.name) + '的人脈</h2><p style="margin:0 0 8px;font-size:14px;opacity:.75">說明取自後世史書，往後的事不一定照著走。</p>' + (nk.length ? '<div class="nk">' + nk.map(function (n) { return '<b>後世稱「' + esc(n[0]) + '」</b>：' + esc(n[1]) + '。'; }).join('<br>') + '</div>' : '') + '<div class="gd">' + L.map(function (x) { var f = V7Axis.face(x.id), a = s.affinity[x.id]; return '<div class="rw">' + (f ? V7Pic.face(f, 58, 66, { ch: x.c.name[0] }) : '<span class="nf">' + esc(x.c.name[0]) + '</span>') + '<div><span class="tg' + (x.raw === '宿敵' ? ' b' : '') + '">' + x.k + '</span><b>' + esc(x.c.name) + '</b>' + (x.id === me() ? '（你）' : dead(s, x.id) ? '（已故）' : a != null ? '　好感 ' + a : '') + '<br>' + esc(x.d) + '。</div></div>'; }).join('') + '</div>' + (L.length ? '' : '<p>還沒聽說他跟誰有特別的往來。</p>') + '<button class="ax-b x">合上</button></div>';
    document.body.appendChild(o); if (window.V7Term) V7Term.fix(o); var z = function () { o.remove(); }; o.querySelector('.x').onclick = z; o.onclick = function (e) { if (e.target === o) z(); };
  }
  /* 請熟人引薦：好感 40 起，每位對象只能引薦一次 */
  function cand(s, id) { return ties(s, id).filter(function (x) { return GOOD[x.raw] && x.id !== me() && !dead(s, x.id) && !F(s).i[x.id] && (s.affinity[x.id] || 0) < 30 && V7Axis.face(x.id) && !(era(s) && V7Era.span && x.c.b > s.year); }).slice(0, 6); }
  function where(x) { var k = V7Kuni.kuniOf(x); return V7Kuni.K.by[k] ? V7Kuni.K.by[k].n : ''; }
  async function intro(id) {
    var s = G.state, c = chr(id), L = cand(s, id), n = s.affinity[id] >= 70 ? 28 : 20; if (!L.length) return;
    var v = await V7Roads.ask({ t: c.name, d: '「我替你寫封信。對方看我的面子，總會請你喝杯茶。想見誰？」（備禮 30 貫，對方好感 +' + n + '）', img: V7Axis.face(id), o: L.map(function (x) { var w = where(x.c); return [x.c.name + '（' + x.k + (w ? '，人在' + w : '') + '）', x.id, s.gold < 30]; }).concat([['改天再說', '']]) });
    if (!v) return; s = G.state; if (s.gold < 30) return; s.gold -= 30; F(s).i[v] = 1; up(s, v, n); var t = chr(v), w = where(t); G._pushLog('【引薦】' + c.name + '寫信把你介紹給' + t.name + '，好感 +' + n + '。' + (w ? t.name + '人在' + w + '。' : '')); V7People.msg = '收下引薦信：' + t.name + ' 好感 +' + n + (w ? '（人在' + w + '）' : ''); V7Hyojo.toast('引薦：' + t.name + ' 好感 +' + n); R();
  }
  /* 跟一個人成了知己，他的親友會把你當自己人，仇家會記上一筆；一個月最多傳開一位 */
  function ripple(s) {
    var f = F(s), id = Object.keys(s.affinity).filter(function (i) { return s.affinity[i] >= 60 && !f.r[i] && BY[i]; })[0]; if (!id) return; f.r[id] = 1;
    var c = chr(id), p = [], q = []; ties(s, id).forEach(function (x) { if (x.id === me() || dead(s, x.id)) return; if (x.raw === '宿敵') { if ((s.affinity[x.id] || 0) > 0) { up(s, x.id, -8); q.push(x.c.name); } } else if (p.length < 6) { up(s, x.id, /主從|盟友/.test(x.raw) ? 4 : 8); p.push(x.c.name); } });
    if (c && (p.length || q.length)) G._pushLog('【人脈】你和' + c.name + '交情深厚的事傳開了。' + (p.length ? p.join('、') + '對你多了幾分好感。' : '') + (q.length ? q.join('、') + '的臉色不太好看。' : ''));
  }
  /* 主角自己的親友：開局就認識，之後照年份結識 */
  function own(s) {
    var f = F(s), first = f.m == null, id = me(); if (!first && (f.m === s.year || !era(s))) return; var y0 = first ? 0 : f.m; f.m = s.year; if (!id || !BY[id]) return; var L = [];
    BY[id].forEach(function (t) { var o = t[0] === id ? t[1] : t[0], v = OWN[t[2]], c = chr(o); if (!v || !c || dead(s, o) || o === id || era(s) && (t[3] > s.year || t[3] <= y0 || t[4] && t[4] < s.year)) return; if ((s.affinity[o] || 0) < v) { s.affinity[o] = v; L.push(c.name + '（' + t[2] + '）'); } });
    if (L.length) G._pushLog('【人脈】' + (first ? '往來已久的人：' : '今年新添的緣分：') + L.slice(0, 8).join('、') + (L.length > 8 ? ' 等 ' + L.length + ' 人' : '') + '。');
  }
  /* 各國風聞：不動勢力版圖的史實照年月傳來；當事人已不在、或主角就是當事人則不發生 */
  var NEWS = { 文化: 1, 商業: 1, 南蠻人與傳教: 1, 天災: 1, 婚姻: 1 };
  function kid(n) { var x = V7Kuni.K.kuni ? V7Kuni.K.kuni.filter(function (k) { return k.n === n; })[0] : null; if (x) return x.i; var r = Object.keys(V7Kuni.K.by).filter(function (i) { return V7Kuni.K.by[i].n === n; })[0]; return r == null ? null : +r; }
  function news(s) {
    if (!era(s) || !D) return; var f = F(s); D.e.forEach(function (e) {
      if (e[0] !== s.year || (e[1] || 6) !== s.month || !NEWS[e[3]] || e[7].some(function (i) { return dead(s, i) || i === me(); })) return; var k = kid(e[2]), t = '';
      if (e[3] === '天災' && k != null) { var rx = s.flags.rx || (s.flags.rx = {}); rx[k] = Math.min(80, (rx[k] || 0) + 35); t = '當地米價飛漲。'; }
      else if (/商業|南蠻/.test(e[3]) && k != null) { f.w = [k, 1.2, absM(s) + 3]; t = '各地商人往那裡跑，賣價暫時多兩成。'; }
      G._pushLog('【風聞】' + e[2] + '：' + e[4] + '。' + t); V7Hyojo.toast('風聞：' + e[4]);
    });
  }
  /* 學問所・史書 */
  function draw() {
    var p = $('shi-panel'), s = G.state; if (!p || !D || !s) return; if (!era(s)) { p.innerHTML = '<p>書架上只有殘卷。（選有年代的劇本開局，這裡會照年份列出天下大事）</p>'; return; }
    var L = D.e.filter(function (e) { return e[0] < s.year || e[0] === s.year && (e[1] || 6) < s.month; }), ys = [], cs = []; L.forEach(function (e) { if (ys.indexOf(e[0]) < 0) ys.push(e[0]); if (cs.indexOf(e[3]) < 0) cs.push(e[3]); }); if (ui.y && ys.indexOf(ui.y) < 0) ui.y = 0;
    var V = L.filter(function (e) { return (!ui.y || e[0] === ui.y) && (!ui.c || e[3] === ui.c); }).reverse(), rd = F(s).b === absM(s);
    p.innerHTML = '<p>書上記的是照史實走的天下。你經歷過的那一個，也許已經不一樣了。</p><p><select data-y aria-label="年份"><option value="0">全部年份</option>' + ys.slice().reverse().map(function (y) { return '<option' + (y === ui.y ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select><select data-c aria-label="類別"><option value="">全部類別</option>' + cs.map(function (c) { return '<option' + (c === ui.c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select><button data-r' + (rd || !L.length ? ' disabled' : '') + '>讀史三日（兵法 +2，每月一次）</button></p>' + (V.length ? V.slice(0, 40).map(function (e) { return '<details><summary><b>' + e[0] + ' 年' + (e[1] ? e[1] + ' 月' : '') + '</b>　' + e[2] + '・' + e[3] + '　' + esc(e[4]) + '</summary><p>' + esc(e[5]) + '。</p><p class="wf">要是反過來：' + esc(e[6]) + '。</p></details>'; }).join('') + (V.length > 40 ? '<p>還有 ' + (V.length - 40) + ' 條，選年份可以看到更早的。</p>' : '') : '<p>這一段還沒有人寫。</p>');
    p.querySelector('[data-y]').onchange = function () { ui.y = +this.value; draw(); }; p.querySelector('[data-c]').onchange = function () { ui.c = this.value; draw(); };
    p.querySelector('[data-r]').onclick = function () { var s = G.state; F(s).b = absM(s); V7Axis.T.spend(3); s = G.state; s.skills.兵法 = Math.min(100, (s.skills.兵法 || 0) + 2); G._pushLog('在學問所讀了三天史書，兵法 +2。'); R(); };
  }
  function month(s) { own(s); ripple(s); news(s); if (F(s).w && F(s).w[2] <= absM(s)) delete F(s).w; }
  function init(g, r) {
    G = g; R = r; css(); var ref = $('siege-card'), x = document.createElement('section'); x.className = 'card'; x.id = 'shi-card'; x.style.gridColumn = '1/-1'; x.innerHTML = '<h2>史書・天下大事記</h2><div id="shi-panel"></div>'; ref.parentNode.insertBefore(x, ref);
    fetch('./data/v7_ties.json?v=831').then(function (q) { return q.json(); }).then(function (j) { j.t.forEach(function (t) { [t[0], t[1]].forEach(function (i) { (BY[i] = BY[i] || []).push(t); }); }); D = j; if (G.state && G.state.hero) { own(G.state); draw(); } }).catch(function (e) { console.error('v7 en', e); });
    var P = Object.getPrototypeOf(g), am = P._advanceMonth; P._advanceMonth = function () { var y = am.apply(this, arguments); try { if (D && V7Kuni.K && !this.state.ending) month(this.state); } catch (e) { console.error('v7 en', e); } return y; }; Object.keys(am).forEach(function (k) { P._advanceMonth[k] = am[k]; });
    var pr = V7Mise.price; V7Mise.price = function (s, q, at) { var w = s.flags.en && s.flags.en.w; return pr.apply(this, arguments) * (w && w[0] === at && w[2] > absM(s) ? w[1] : 1); };
    var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); var s = G.state; if (!D || !s || !s.hero) return; try { if (F(s).m == null) own(s); draw(); } catch (e) { console.error('v7 en', e); } };
  }
  window.V7En = { init: init, wed: function (id, y, dead) { return (BY[id] || []).filter(function (t) { var o = t[0] === id ? t[1] : t[0]; return t[2] === '夫妻' && t[3] <= y && (!t[4] || t[4] >= y) && !(dead || {})[o]; }).map(function (t) { return t[0] === id ? t[1] : t[0]; }); }, known: known, show: show, cand: function (id) { return D ? cand(G.state, id) : []; }, intro: intro, ties: function (id) { return ties(G.state, id); }, _dbg: { news: news, ripple: ripple, own: own, D: function () { return D; } } };
})();
