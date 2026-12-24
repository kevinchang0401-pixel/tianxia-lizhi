/* v7.57 天下大事：歷史事件照年份發生（三國志10 的「歷史事件」與太閤類的史實合戰）。文字自寫，史實為公開常識。
 * 戰國用西元年；三國與戰國同在一個天下，三國的年份＝西元年 − 1360（本作 1560 年相當於建安五年，西元 200 年）。
 * 條件不合（一方已亡、勢力已改）就不發生；前一個月有風聲，趕到當地可以投入任一方，打贏就能改寫結果。
 * 狀態 flags.chr = { d:{事件:'h' 照史實｜'x' 改寫｜'n' 沒發生}, p:待決事件id } */
(function () {
  'use strict';
  var G, R, asking = 0, C0 = 1360;
  function $(i) { return document.getElementById(i); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function K() { return window.V7Kuni && V7Kuni.K; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  /* [id, 史實年, 月, 國, 勝方, 敗方, 事件名, 情勢, 照史實的結果, 勝方得到的國, 死去的敗方家主?] 國 45 以上與 16～23 屬三國 */
  var E = [
    ['okehazama', 1560, 5, 0, '織田家', '今川家', '桶狹間', '今川的大軍一路西進，城寨接連失火。清洲城裡，有人整夜沒睡。', '大雨掩住了馬蹄聲。織田軍直撲今川本陣，西進的大軍一哄而散。', [], 1],
    ['kawanaka', 1561, 9, 13, '上杉家', '武田家', '川中島', '霧從千曲川上升起，兩軍隔著白茫茫的一片，誰也不知道對方已經多近。', '霧散時兩軍幾乎撞在一起。血戰一整天，各自說自己贏了。', []],
    ['inaba', 1567, 8, 1, '織田家', '齋藤家', '稻葉山城', '美濃的老臣一個接一個往尾張送信。', '山城在火光裡易主，城下改了新的名字。', [1]],
    ['gassan', 1566, 11, 37, '毛利家', '尼子家', '月山富田城', '圍城進入第二年，城裡已經開始殺馬。', '尼子一門開城，山陰換了主人。', [37]],
    ['kakegawa', 1568, 12, 30, '德川家', '今川家', '掛川城', '今川的家臣各自找好了退路，只剩掛川城還亮著燈。', '掛川開城，遠江歸了三河的主人。', [30]],
    ['sunpu', 1568, 12, 15, '武田家', '今川家', '駿河侵攻', '山國的騎兵越過了隘口，直奔海邊。', '駿府在大火裡易主，武田第一次有了海。', [15]],
    ['anegawa', 1570, 6, 11, '織田家', '淺井家', '姊川', '兩軍在河的兩岸紮營，夏夜裡聽得見對岸的馬嘶。', '河水染成紅色，淺井與朝倉的聯軍退回北邊。', []],
    ['mikata', 1572, 12, 30, '武田家', '德川家', '三方原', '甲斐的赤旗出現在遠江的原野，濱松城的城門緊緊關著。', '德川軍敗回城裡，索性把城門大開，點起篝火。追兵疑心有詐，沒有進去。', [30]],
    ['ichijo', 1573, 8, 31, '織田家', '朝倉家', '一乘谷', '朝倉軍連夜撤退，山道上全是丟下的旗幟。', '一乘谷燒了三天三夜，百年的繁華化成灰。', [31]],
    ['odani', 1573, 9, 11, '織田家', '淺井家', '小谷城', '小谷城孤零零地立在山上，四面都是織田的旗。', '城破之前，一輛轎子載著母女下了山。', [11]],
    ['nagashino', 1575, 5, 2, '織田家', '武田家', '長篠', '設樂原上立起一排又一排木柵，柵後的人在擦砲。', '砲聲響了整個上午。天下最強的騎兵沒能越過最後一道柵。', []],
    ['ishiyama', 1580, 3, 10, '織田家', '本願寺', '石山開城', '十年的圍城，連海上的補給也斷了。', '本願寺開城退去，大火燒了一天一夜。', [10]],
    ['tenmoku', 1582, 3, 12, '織田家', '武田家', '天目山', '甲斐的譜代一個接一個不見了。', '武田一門在天目山下走到盡頭。', [12, 13, 15], 1],
    ['honnoji', 1582, 6, 8, '織田家', '織田家', '本能寺', '京都的夜裡，桔梗紋的旗幟出現在不該出現的地方。', '「是非に及ばず。」寺院在火中倒塌，天下在一夜之間換了方向。', [], 1],
    ['shikoku', 1585, 7, 41, '織田家', '長宗我部家', '四國平定', '三路大軍同時渡海，四國的每個港口都在燒烽火。', '長宗我部低頭稱臣，只保住土佐。', []],
    ['kyushu', 1587, 4, 5, '織田家', '島津家', '九州征伐', '二十萬人南下，道路被車輪壓成了泥。', '島津剃髮請降，退回薩摩。', [44]],
    ['odawara', 1590, 7, 14, '織田家', '北條家', '小田原', '城裡的評議開了一次又一次，始終沒有結論。', '北條開城。關東從此換了主人。', [14, 26], 1],
    ['sekigahara', 1600, 9, 1, '德川家', '織田家', '關原', '天下分成東西兩邊。大霧中，兩軍都在等山上那支軍隊動。', '山上的軍隊衝了下來，衝向自己人。不到一天，天下定了。', [1, 11]],
    ['osaka', 1615, 5, 10, '德川家', '織田家', '大坂夏之陣', '護城河已經被填平，城裡的人卻還在笑著喝酒。', '天守在夜裡燃燒，亂世最後一把火照亮了海面。', [10]],
    ['guandu', 200, 10, 51, '魏', null, '官渡', '北方的大軍連營數十里。曹營裡的糧只夠一個月。', '一夜之間烏巢的糧倉全部燒光，北方大軍不戰自潰。', []],
    ['chibi', 208, 11, 61, '吳', '魏', '赤壁', '北軍的船用鐵索連成一片。江面上，風向還是西北。', '東南風起。火船撞進連營，整條江都在燃燒。', []],
    ['weinan', 211, 8, 45, '魏', '蜀', '潼關', '西涼的騎兵出現在渭水邊，箭像雨一樣落在渡船上。', '一封塗改過的信讓西涼諸將互相猜疑，聯軍散了。', []],
    ['hefei', 215, 8, 58, '魏', '吳', '合肥', '城裡只有七千人，城外是十萬。', '天還沒亮，八百騎兵衝出城門，直殺到吳軍的帥旗底下。', [58]],
    ['dingjun', 219, 1, 18, '蜀', '魏', '定軍山', '老將軍望著對面的山頭，說：「先佔那裡。」', '老將居高臨下衝殺，魏軍的主將倒在鹿角旁邊。', []],
    ['fancheng', 219, 8, 54, '蜀', '魏', '水淹七軍', '秋雨下了十多天，漢水一尺一尺地漲。', '洪水灌進魏營，七支軍隊全成了水上的囚徒。', []],
    ['jingzhou', 219, 12, 55, '吳', '蜀', '白衣渡江', '江上來了幾艘商船，搖櫓的人都穿著白衣。', '烽火臺一座接一座失去聲息，江陵的城門開了。', [55]],
    ['yiling', 222, 6, 19, '吳', '蜀', '夷陵', '連營七百里，都紮在樹林裡。天氣越來越熱。', '一把火從東燒到西，四十座營寨同時起火。', []],
    ['jieting', 228, 3, 46, '魏', '蜀', '街亭', '守將把營寨紮在山上。山上沒有水。', '水道被斷，山上的軍隊不攻自亂，北伐只能退兵。', []],
    ['shiting', 228, 8, 58, '吳', '魏', '石亭', '一封降書送到魏營，寫得太誠懇了。', '魏軍走進了口袋，丟下的輜重綿延數十里。', []],
    ['wuzhang', 234, 8, 45, '魏', '蜀', '五丈原', '秋風吹過營帳。每天送到對面的戰書，都沒有回音。', '一顆星落在營中。蜀軍悄悄退走，追兵看見那座木像，竟不敢再追。', []],
    ['shuwang', 263, 10, 16, '魏', '蜀', '陰平', '有人裹著氈子，從沒有路的山上滾了下來。', '成都開城。四十年的蜀漢，在一個冬日裡結束。', [16, 17], 1]
  ];
  function isC(e) { return e[1] < 1000; }
  function yr(e) { return isC(e) ? e[1] + C0 : e[1]; }
  function fid(n) { var r = null; if (n) K().fac.forEach(function (f, i) { if (!f.hide && f.n === n) r = i; }); return r; }
  function st(s) { var c = s.flags.chr; if (!c) { c = s.flags.chr = { d: {}, p: null }; } return c; }
  function absM(s) { return s.year * 12 + s.month; }
  function at(e) { return yr(e) * 12 + e[2]; }
  function lands(s, f) { return f == null ? 0 : K().kuni.filter(function (k) { return V7Kuni.owner(s, k.i) === f; }).length; }
  function kn(k) { return K().by[k].n; }
  function get(id) { return E.filter(function (e) { return e[0] === id; })[0]; }
  function ok(s, e) { // 兩方都還在，且地方仍在當事人手上
    var a = fid(e[4]), b = fid(e[5]); if (a == null || !lands(s, a)) return false; if (e[5] && e[5] !== e[4] && (b == null || !lands(s, b))) return false;
    if (e[0] === 'honnoji') return V7Kuni.lordOf(a) === 'sg_001'; if (!e[5]) return true; var o = V7Kuni.owner(s, e[3]); if (o === -1) return false; if (e[9].length) return e[9].some(function (k) { return V7Kuni.owner(s, k) === b; });
    var A = K().kuni.filter(function (k) { return V7Kuni.owner(s, k.i) === a; }), near = o === a || o === b || V7Kuni.neighbors(e[3]).some(function (k) { var x = V7Kuni.owner(s, k); return x === a || x === b; }); return !!A.length && near;
  }
  function log(t) { G._pushLog(t); }
  function year(e) { return isC(e) ? '建安・章武之世（' + e[1] + ' 年）' : e[1] + ' 年'; }
  function tick(s) {
    var c = st(s), n = absM(s); if (s.year === 1621 && s.month === 12 && !c.end) c.end = 1; if (c.p) { settle(s, get(c.p), false); }
    E.forEach(function (e) {
      if (c.d[e[0]]) return; var t = at(e); if (t < n) { c.d[e[0]] = 'n'; return; }
      if (t === n + 1 && ok(s, e)) { log('【風聲】' + kn(e[3]) + '有大事將起：' + e[7]); V7Hyojo.toast('風聲：下個月' + kn(e[3]) + '恐有大事'); }
      if (t === n) { if (!ok(s, e)) { c.d[e[0]] = 'n'; return; } if (c.p) settle(s, e, false); else c.p = e[0]; }
    });
  }
  function weak(s, f, v) { if (window.V7Nobu) K().kuni.forEach(function (k) { if (V7Kuni.owner(s, k.i) === f) V7Nobu._x.weaken(s, k.i, v); }); }
  /* flip：玩家讓史實的敗方打贏 */
  function settle(s, e, flip) {
    var c = st(s), a = fid(e[4]), b = fid(e[5]), t; if (c.p === e[0]) c.p = null; c.d[e[0]] = flip ? 'x' : 'h'; if (a == null) return '';
    if (flip) { t = e[0] === 'honnoji' ? '叛軍被擊退，' + e[4] + '的家主走出了火場。這一夜，歷史拐了個彎。' : e[5] + '反敗為勝！' + e[4] + '倉皇退兵，往後的故事沒有人說得準。'; if (e[0] !== 'honnoji') weak(s, a, { cut: 0.18, mor: 12 }); log('【天下大事】' + e[6] + '：' + t); return t; }
    t = e[8]; if (b != null && b !== a) {
      e[9].forEach(function (k) { if (V7Kuni.owner(s, k) === b) { (s.flags.facOv = s.flags.facOv || {})[k] = a; } }); weak(s, b, { cut: 0.15, mor: 12 });
    }
    if (e[10] && b != null && lands(s, b) && window.V7House && V7House.fallen) V7House.fallen(s, b, e[6]); log('【天下大事】' + e[6] + '：' + t); return t;
  }
  async function ask() { if (asking) return; try { await ask0(); } finally { asking = 0; } }
  async function ask0() {
    var s = G.state, c = s && s.flags && s.flags.chr, e = c && c.p && get(c.p); if (c && c.end === 1 && !c.p && !s.pendingEventId && !s.ending && !V7Campaign.busy && !V7War.busy && !document.querySelector('#ax-ov,#sc-ov,#dlg-ov,#cp-ov,#zy-ov')) return era(s, c); if (!e || !K()) return; if (s.pendingEventId || s.ending || V7War.busy || V7Campaign.busy || V7Axis.open || V7Duel.busy || document.querySelector('#ax-ov,#sc-ov,#dlg-ov,#cp-ov,#zy-ov')) return; asking = 1;
    var a = fid(e[4]), b = fid(e[5]), me = V7Kuni.myFac(s), d = (s.flags.kuni || 0) === e[3] ? 0 : V7Map.days(s.flags.kuni || 0, e[3]) || 99, can = d <= 10 && !s.flags.sick, B = [], A = [], hon = e[0] === 'honnoji', o = V7Kuni.owner(s, e[3]);
    if (can && !hon && b != null) [[a, 'a'], [b, 'b']].forEach(function (x) { if (me != null && me >= 0 && (me === a || me === b) && me !== x[0]) return; B.push((me === x[0] ? '隨' : '投入') + e[x[1] === 'a' ? 4 : 5] + '軍出戰' + (d ? '（' + d + ' 日趕到）' : '')); A.push(x[1]); });
    if (can && hon) { B.push('衝進火場救人' + (d ? '（' + d + ' 日趕到）' : '')); A.push('hon'); } B.push(can ? '靜觀其變' : '離得太遠，只能聽消息'); A.push('');
    var face = [a, b].filter(function (f, i, L) { return f != null && L.indexOf(f) === i; }).map(function (f) { var u = V7Axis.face(V7Kuni.lordOf(f)); return u ? '<img src="' + u + '" alt="" style="width:110px;height:110px;object-fit:cover;object-position:top;border-radius:10px;margin:0 8px">' : ''; }).join('');
    var i = await V7SanCamp.card('<h2>' + esc(e[6]) + '</h2><p style="font-size:16px;opacity:.8">' + year(e) + '　' + kn(e[3]) + '</p><p>' + face + '</p><p>' + esc(e[7]) + '</p>', B), pick = A[i], flip = false, r = null; s = G.state; c = st(s); if (c.p !== e[0]) return;
    if (pick) {
      c.p = null; c.d[e[0]] = 'h'; s.flags.kuni = e[3]; if (d) G.advanceDays(d); if (G.state.ending) return R();
      if (pick === 'hon') r = await new Promise(function (go) { V7Grid2.brawl(G, R, { n: 6, lv: 3, name: '桔梗紋的兵', title: '本能寺', solo: true, cls: 'spear', scene: 'dojo', done: function (w) { go({ won: w, alive: w }); } }); });
      else { var f = pick === 'a' ? a : b, foe = pick === 'a' ? b : a; r = await V7Campaign.serve(e[3], o === f ? 'def' : 'atk', f, foe); }
      s = G.state; flip = !!(r && (pick === 'a' ? false : r.won)); if (r) reward(s, pick === 'hon' ? a : pick === 'a' ? a : b, r, e);
    }
    var t = settle(s, e, flip); if (r && pick !== 'a' && !hon && !r.won) t = '你們沒能擋住。' + t; if (flip) G.addFeat({ id: 'chr_' + e[0], name: '改寫・' + e[6], path: '武士', summary: V7Hero.name() + '在' + e[6] + '讓天下走上了另一條路。' });
    await V7SanCamp.card('<h2>' + esc(e[6]) + (flip ? '・改寫' : '') + '</h2><p>' + esc(t) + '</p>' + (r ? '<p style="font-size:17px;color:#ffe27a">' + esc(r.t || '') + '</p>' : ''), ['繼續']); if (pick) G.advanceDays(3); R();
  }
  async function era(s, c) { // 1621 年末：故事的期限。可以就此落幕，也可以接著活到最後
    asking = 1; var F = (s.flags.feats || []), n = Object.keys(s.flags.conq || {}).length, x = Object.keys(c.d).filter(function (k) { return c.d[k] === 'x'; }).length;
    var i = await V7SanCamp.card('<h2>元和偃武</h2><p>1621 年的冬天，已經很久沒有人聽見法螺了。' + esc(V7Hero.name()) + '回頭看這六十年。</p><p style="font-size:17px">功名 ' + F.length + ' 件' + (F.length ? '，最近的一件是「' + esc(F[F.length - 1].name) + '」' : '') + '<br>領有 ' + n + ' 國　名望 ' + s.stats.名望 + '<br>改寫過 ' + x + ' 段歷史</p>', ['在這裡落幕', '日子還長，繼續過下去']); c.end = 2; s = G.state;
    if (i === 0) s.ending = { id: 'end_1621', name: '元和偃武', path: '一生', summary: V7Hero.name() + '活過了整個亂世。' + (x ? '有 ' + x + ' 段歷史，因為這個人而走了另一條路。' : '史書上沒有幾行字寫到這個名字，但走過的人都記得。') }; R();
  }
  function reward(s, f, r, e) {
    var good = r.won || r.alive && r.kill > 250, l = V7Kuni.lordOf(f), me = V7Kuni.myFac(s); if (!good) { r.t = '你在亂軍中負傷退下。'; return; }
    s.stats.名望 = cl(s.stats.名望 + (r.won ? 6 : 3), 0, 100); if (l) s.affinity[l] = cl((s.affinity[l] || 0) + 12, 0, 100); if (me === f) V7Hyojo.addMerit(s, r.won ? 150 : 60, e[6] + '參戰'); else s.gold += r.won ? 200 : 80;
    r.t = '名望 +' + (r.won ? 6 : 3) + '、' + e[f === fid(e[4]) ? 4 : 5] + '家主好感 +12' + (me === f ? '、功勳 +' + (r.won ? 150 : 60) : '、謝禮 ' + (r.won ? 200 : 80) + ' 貫');
  }
  function draw() {
    var b = $('chron-panel'); if (!b || !K()) return; var s = G.state, c = st(s), n = absM(s), T = { h: '照史實', x: '改寫', n: '沒有發生' };
    var row = function (e) { var d = c.d[e[0]], soon = !d && at(e) - n <= 12; return '<tr style="opacity:' + (d === 'n' ? 0.5 : 1) + '"><td>' + yr(e) + ' 年 ' + e[2] + ' 月</td><td>' + (d || soon ? '<b>' + esc(e[6]) + '</b>' : '？？？') + '</td><td>' + (d || soon ? kn(e[3]) : '') + '</td><td>' + (d ? '<span style="color:' + (d === 'x' ? '#c7681a' : d === 'h' ? '#0f7a5a' : '#777') + '">' + T[d] + '</span>' : soon ? '風雨欲來' : '') + '</td></tr>'; };
    b.innerHTML = '<p>史上的大事會照年份發生。發生的前一個月會有風聲，當月人在十日路程內就能投入任一方。讓敗方打贏，歷史就會改寫。當事的勢力已經滅亡時，事情就不會發生。</p>' + [['戰國', false], ['三國（1560 年相當於西元 200 年）', true]].map(function (z) { return '<details' + (z[1] === (K().by[s.flags.kuni || 0].land === 'cn') ? ' open' : '') + '><summary><b>' + z[0] + '</b></summary><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;text-align:left"><tbody>' + E.filter(function (e) { return isC(e) === z[1]; }).sort(function (x, y) { return at(x) - at(y); }).map(row).join('') + '</tbody></table></div></details>'; }).join('');
  }
  window.V7Chron = {
    init: function (g, r) {
      G = g; R = r; var ref = $('dipl-card') || $('siege-card'), e = document.createElement('section'); e.className = 'card'; e.id = 'chron-card'; e.style.gridColumn = '1/-1'; e.innerHTML = '<h2>天下大事</h2><div id="chron-panel"></div>'; ref.parentNode.insertBefore(e, ref);
      var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { draw(); ask(); } catch (x) { console.error(x); } };
      var P = window.V7Core.prototype, o = P._advanceMonth; if (!o._chr) { P._advanceMonth = function () { var x = o.apply(this, arguments); try { if (K() && this.state && !this.state.ending) tick(this.state); } catch (er) { console.error('v7 chron', er); } return x; }; Object.keys(o).forEach(function (k) { P._advanceMonth[k] = o[k]; }); P._advanceMonth._chr = 1; }
    }, _dbg: { E: E, tick: tick, settle: settle, ok: ok, st: st, ask: ask, at: at }
  };
})();
