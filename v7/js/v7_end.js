/* v7.75 結局：一段人生結束（隱退、病故、元和偃武）時的收場演出。
 * E＝結局名錄 [id, 名, 類, 條件 ok(s), 收場文字]，由上到下優先；符合兩個以上時由玩家挑後人記得哪一個。文字全部自寫。
 * 流程：任何地方寫入 s.ending → 重畫時 play()：挑結局 → 收場白 → 三位故人說話 → 一生年表 → 結局札。flags.edSeen＝演過了。CSS 前綴 ed-。 */
(function () {
  'use strict';
  var G, R, busy = false;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function chr(id) { return G.getCharacterById(id); }
  function K() { return V7Kuni.K; }

  /* ================= 判定用 ================= */
  function lv(s) { return (s.career || {}).rankLevel || 0; }
  function ind(s) { return V7Kuni.myFac(s) === -1; }
  function kn(s) { return Object.keys(s.flags.conq || {}).length; }
  function sk(s, k) { return (s.skills || {})[k] || 0; }
  function path(s, id, n) { var p = V7Hyojo.pathOf(s); return !!p && p.id === id && p.lv >= n; }
  function feat(s, r) { return (s.flags.feats || []).some(function (f) { return r.test(f.id); }); }
  function inf(s) { return (s.flags.dipl || {}).infamy || 0; }
  function aff(s, v) { var a = s.affinity || {}; return Object.keys(a).filter(function (k) { return a[k] >= v && chr(k); }).length; }
  function flip(s) { var d = (s.flags.chr || {}).d || {}; return Object.keys(d).filter(function (k) { return d[k] === 'x'; }).length; }
  function cnt(o) { return Object.keys(o || {}).length; }
  function ret(s) { return ((s.flags.ret || {}).list || []).length; }
  function mate(s) { var i = (s.relationships || {}).spouseId; return i && chr(i); }
  function own(s, land) { var f = V7Kuni.myFac(s); if (f == null) return 0; var L = K().kuni.filter(function (q) { return q.land === land; }); return L.filter(function (q) { return V7Kuni.owner(s, q.i) === f; }).length / (L.length || 1); }
  function castles(s) { return (s.flags.clearedCastles || []).length; }

  var E = [
    ['v_both', '兩岸同天', '霸業', function (s) { return feat(s, /^end_unify_jp/) && feat(s, /^end_unify_cn/); }, '海的這一邊和那一邊，點的是同一本曆書。使者在船上過年，兩頭的人都說，這是盤古以來沒有過的事。'],
    ['v_tenka', '天下人', '霸業', function (s) { return ind(s) && own(s, 'jp') >= 1; }, '六十餘州的使者排到城門外。有人問天下是什麼，{n}指了指城下炊煙：「就是那個。讓它明天還冒得起來。」'],
    ['v_kyushu', '九州歸一', '霸業', function (s) { return ind(s) && own(s, 'cn') >= 1; }, '最後一面敵旗降下時沒有歡呼，只有人坐在地上哭。{n}下馬，把第一碗酒倒在了路邊。'],
    ['v_pillar', '天下的另一半', '霸業', function (s) { return !ind(s) && lv(s) >= 1 && feat(s, /^end_unify/); }, '主君坐在正中，{n}坐在左手邊第一位。滿座的人都知道，中間那個位子有一半是這個人扛來的。'],
    ['v_haou', '半壁江山', '霸業', function (s) { return ind(s) && kn(s) >= 20; }, '天下還沒有統一，但半張地圖已經是同一種顏色。剩下的路，兒孫自己會走。'],
    ['v_maou', '第六天的魔王', '闇', function (s) { return inf(s) >= 50; }, '後世說書人講到{n}，會先把燈捻暗。孩子哭鬧時，母親只要說出這個名字，屋裡就靜了。'],
    ['v_gekoku', '下剋上', '闇', function (s) { return (s.flags.feats || []).some(function (f) { return f.name === '下剋上'; }); }, '曾經跪著的地方，如今坐著。只是夜裡偶爾會回頭看，自己身後是不是也跪著一個同樣的人。'],
    ['v_kyoyu', '亂世梟雄', '闇', function (s) { return ind(s) && inf(s) >= 25; }, '沒有人信{n}的話，卻也沒有人敢不聽。這樣的人生，倒也不算說謊。'],
    ['v_daimyo', '一代之雄', '大名', function (s) { return ind(s) && kn(s) >= 10; }, '從一座小城到十國之主，家譜的第一頁寫著{n}的名字。往後每一代元服，都要先向這一頁行禮。'],
    ['v_kunimochi', '國持大名', '大名', function (s) { return ind(s) && kn(s) >= 3; }, '領地不大不小，正好走一圈要一個月。{n}年年都走，走到每座村子的狗都不叫了。'],
    ['v_shiro', '一國一城', '大名', function (s) { return ind(s) && kn(s) >= 1; }, '城不高，石垣還有兩處是親手搬的。{n}說，夠了，站在上面看得見所有自己認識的人。'],
    ['v_exile', '沒有城的主公', '大名', function (s) { return ind(s) && !kn(s); }, '旗還在，人還在，只是城沒了。最後陪在身邊的那幾個人說，跟著{n}走，走到哪裡都是城。'],
    ['v_karo', '家中柱石', '仕官', function (s) { return lv(s) >= 7; }, '交還印信那天，主家的人從本丸一直送到大手門。門外的百姓不知道是誰，也跟著低了頭。'],
    ['v_bugyo', '名奉行', '仕官', function (s) { return lv(s) >= 4 && Math.max(sk(s, '算術'), sk(s, '開墾')) >= 80; }, '戰功簿上找不到幾行{n}的名字，但米倉、水路、橋墩上都有。那些東西比城還耐久。'],
    ['v_gunshi', '帷幄之人', '仕官', function (s) { return lv(s) >= 3 && sk(s, '兵法') >= 90; }, '{n}一生很少拔刀。敵人打輸了，往往要過三天才想明白，仗是在哪一步輸的。'],
    ['v_bushou', '百戰之將', '仕官', function (s) { return lv(s) >= 4; }, '身上的傷，{n}每一處都說得出地名。子孫夏夜乘涼，最愛點一處，聽一段。'],
    ['v_shonin', '天下一商人', '商', function (s) { return path(s, 'merchant', 5); }, '帳本最後一頁空著。{n}說，做買賣的人，最貴的一筆永遠是還沒做的那一筆。'],
    ['v_kage', '影中之主', '忍', function (s) { return path(s, 'ninja', 5); }, '葬禮上來了很多生面孔，香燒完就不見了。墓碑沒有名字，但每年都有人來換新的酒。'],
    ['v_umi', '海上之王', '海', function (s) { return path(s, 'pirate', 5); }, '{n}把舵交給年輕人，自己坐到船頭。海還是那片海，只是所有的船看見這面旗，都會先讓半個船身。'],
    ['v_kensei', '劍聖', '武', function (s) { return sk(s, '武藝') >= 100 || cnt(s.flags.duelWin) >= 20; }, '最後十年，{n}腰上只有一把木刀。來挑戰的人看了那把木刀很久，行了禮，回去了。'],
    ['v_yari', '一槍平天下', '武', function (s) { return sk(s, '武藝') >= 90 && V7Fuda.spear(s) >= 5; }, '那桿槍掛在道場樑上，槍尖朝下。弟子們說，師父在的時候，它是自己會響的。'],
    ['v_yumi', '落日之弓', '武', function (s) { return sk(s, '弓術') >= 100; }, '據說{n}最後一箭射向了夕陽。箭沒有找到，村裡的人就說，射中了。'],
    ['v_teppo', '雷鳴之人', '武', function (s) { return sk(s, '砲術') >= 100; }, '{n}耳朵早就聽不見了，卻總能說出哪一聲是好槍。'],
    ['v_oni', '降妖之人', '武', function (s) { return castles(s) >= 4; }, '城一座座熄了妖火。{n}把符紙和刀一起埋在山腳，此後那座山，夜裡只有蟲聲。'],
    ['v_chasei', '茶聖', '文', function (s) { return sk(s, '茶道') >= 100 || feat(s, /^tk_tea/); }, '最後一席只有一個客人、一朵花。客人走後{n}把碗洗淨、放回原處，說：「這次總算沒有多餘的動作。」'],
    ['v_isei', '醫聖', '文', function (s) { return sk(s, '醫術') >= 100 || feat(s, /^tk_med/); }, '不知道救過多少人。只知道那一天，四鄉八里的店都沒有開門，路上全是提著燈籠的人。'],
    ['v_kaji', '天下名工', '工', function (s) { return sk(s, '鍛冶') >= 100 || feat(s, /^tk_smith/); }, '打了一輩子刀，{n}留給家人的是一把菜刀。它到現在還在用。'],
    ['v_yama', '山海之人', '工', function (s) { return Math.max(sk(s, '採礦'), sk(s, '伐木'), sk(s, '漁獵'), sk(s, '採藥')) >= 100; }, '城裡的事，{n}多半不清楚。但哪一片雲會下雨、哪條溪今年有魚，問這個人就對了。'],
    ['v_shinden', '新田之父', '工', function (s) { return sk(s, '開墾') >= 100; }, '那片水田原本是沼澤。如今稻子熟的時候，風從這頭走到那頭，要走很久。'],
    ['v_bunbu', '無所不能', '文', function (s) { return Object.keys(s.skills || {}).filter(function (k) { return s.skills[k] >= 80; }).length >= 10; }, '鐵匠說{n}是鐵匠，醫者說{n}是醫者，茶人也來爭。最後大家同意，墓碑上只刻名字。'],
    ['v_gonin', '大富翁', '商', function (s) { return s.gold >= 30000; }, '庫房的鑰匙有七把，{n}全部送了人。「數錢數到今天，才發現剩下的日子不能用買的。」'],
    ['v_kaeru', '逆天改命', '人生', function (s) { return flip(s) >= 5; }, '有幾場該輸的仗贏了，有幾個該死的人老死在床上。史官寫到這裡，把筆擱下，想了很久。'],
    ['v_nakama', '四海之內', '人生', function (s) { return aff(s, 60) >= 20; }, '送別的隊伍太長，走在最後的人不知道前面在做什麼，只知道前面的人也是{n}的朋友。'],
    ['v_shu', '桃李滿門', '人生', function (s) { return ret(s) >= 10; }, '{n}沒有留下遺言。家臣們互相看了看，都說不必了，該說的平常都說過了。'],
    ['v_tabi', '行遍天下', '人生', function (s) { return cnt(s.flags.been) >= 40 || cnt(s.flags.sights) >= 30; }, '斗笠破了十一頂，草鞋不計其數。{n}在最後一處岬角坐下，說前面沒有路了，正好歇歇。'],
    ['v_kattari', '說書人口中的人', '人生', function (s) { return cnt((s.flags.saga || {}).d) >= 10 && !!s.hero.cid; }, '這一生發生過的事，後來都成了酒場裡的段子。真的部分，比說書人編的還離奇。'],
    ['v_jiyu', '自由的浪人', '人生', function (s) { return !lv(s) && !ind(s) && !V7Hyojo.pathOf(s) && s.stats.名望 >= 60; }, '好幾家來請過，{n}都笑著推掉了。沒有主君，沒有領地，卻走到哪裡都有人留一盞燈。'],
    ['v_enman', '白首偕老', '家', function (s) { return !!mate(s) && V7Axis.age(s) >= 55; }, '院子裡兩張椅子，並排放了很多年。{m}說{n}年輕時話很多，後來不說，也都知道了。'],
    ['v_kazoku', '家和', '家', function (s) { return !!mate(s); }, '亂世裡最難的事，不是得天下，是每天晚上一家人都回來吃飯。{n}和{m}做到了。'],
    ['v_chuto', '志在途中', '人生', function (s) { return lv(s) >= 1 || V7Hyojo.pathOf(s); }, '要做的事還有一半沒有做完。不過接手的人翻開{n}留下的東西，發現每一步都寫好了。'],
    ['v_heibon', '平凡的一生', '人生', function () { return true; }, '沒有城，沒有名號，史書上也找不到。只是村口那棵樹是{n}種的，夏天的時候，樹下總有人乘涼。']
  ];
  function list(s) { return E.filter(function (e) { try { return e[3](s); } catch (x) { return false; } }); }
  function fill(s, t) { var m = mate(s); return t.replace(/\{n\}/g, V7Hero.name()).replace(/\{m\}/g, m ? m.name : '家人'); }

  /* ================= 一生年表 ================= */
  function life(s) {
    var L = [], y0 = s.flags.y0 || 1560, a0 = (s.hero && s.hero.age) || 20; L.push([y0, a0 + ' 歲，踏上旅途']);
    (s.flags.feats || []).forEach(function (f) { if (f.y) L.push([f.y, '★ ' + f.name]); }); var T = s.flags.ttl || {}; V7Fuda.T.forEach(function (x) { if (T[x.id] && x.v >= 2) L.push([Math.floor((T[x.id] - 1) / 12), '稱號「' + x.n + '」']); });
    var c = (s.flags.chr || {}).d || {}; V7Chron._dbg.E.forEach(function (e) { if (c[e[0]] === 'x' && e[1] >= y0 && !feat(s, new RegExp('^chr_' + e[0] + '$'))) L.push([e[1], '改寫了' + e[6]]); });
    var B = (s.hero.cid && V7Saga._dbg.BOOK[s.hero.cid]) || [], d = (s.flags.saga || {}).d || {}; B.forEach(function (p) { if (d[p.id] && d[p.id] !== 'past') L.push([p.y[0], '人生的一幕：' + p.t]); });
    L.push([s.year, V7Axis.age(s) + ' 歲，' + ({ end_life: '安然闔眼', end_1621: '看見太平', end_fell: '倒在半路上，沒有回頭' }[s.flags.edWhy] || '功成身退')]); return L.sort(function (a, b) { return a[0] - b[0]; });
  }
  /* 故人說的話：配偶、主君、最要好的人、家臣 */
  var SAY = { m: ['這輩子，走的路夠長了。接下來慢慢走就好。', '下輩子換你在家等我。'], l: ['當年收你，是我這輩子最划算的一筆。', '你走了，評定席上那個位子，我就空著吧。'], r: ['主公吩咐的事，我都記著。一件也不會漏。', '跟著您，沒有一天後悔過。'], f: ['下次見面，酒還是我請。', '沒想到先說再見的人是你。', '有過你這個朋友，這亂世也不算太壞。', '別人說你變了，我看你還是第一次見面的樣子。'] };
  function folk(s) {
    var U = {}, L = [], n = 0, add = function (id, k) { if (!id || U[id] || !chr(id) || !V7Axis.face(id) || L.length >= 3 || id === (s.hero || {}).cid) return; if (!G.data.characters.some(function (c) { return c.id === id; })) return; U[id] = 1; L.push([id, SAY[k][n++ % SAY[k].length]]); };
    add((s.relationships || {}).spouseId, 'm'); if (s.career && (s.affinity[s.career.lordId] || 0) >= 50) add(s.career.lordId, 'l'); var r = ((s.flags.ret || {}).list || []).slice().sort(function (a, b) { return (b.loy || 0) - (a.loy || 0); })[0]; if (r) add(r.id, 'r');
    Object.keys(s.affinity || {}).filter(function (i) { return s.affinity[i] >= 50; }).sort(function (a, b) { return s.affinity[b] - s.affinity[a]; }).forEach(function (i) { add(i, 'f'); }); return L;
  }

  /* ================= 演出 ================= */
  function css() {
    if ($('ed-css')) return; var e = document.createElement('style'); e.id = 'ed-css'; e.textContent = '#ed-ov{position:fixed;inset:0;z-index:8700;background:#0c0708 center/cover;color:#fbf1dc;font-family:"Microsoft JhengHei",sans-serif;display:flex;align-items:center;justify-content:center;gap:4vw;padding:24px;box-sizing:border-box;overflow:auto}#ed-ov:before{content:"";position:fixed;inset:0;background:#120a0cc9}#ed-ov>*{position:relative}' +
      '.ed-p{width:min(30vw,360px);aspect-ratio:3/4;object-fit:cover;object-position:top;border:3px solid #d9b45a;border-radius:10px;background:#efe4cb;box-shadow:0 14px 50px #000c;animation:edin 1.2s both}.ed-m{width:min(92vw,600px)}.ed-m h2{margin:0 0 4px;font-size:42px;letter-spacing:6px;color:#ffe2a0;animation:edin 1.2s .2s both}.ed-m .k{color:#e0b86a;font-size:17px;letter-spacing:4px}.ed-m .t{font-size:19px;line-height:1.85;margin:12px 0;animation:edin 1.4s .5s both}' +
      '.ed-l{max-height:46vh;overflow:auto;border-left:3px solid #d9b45a;padding-left:18px;margin:12px 0}.ed-l div{padding:7px 0;font-size:17px;animation:edin .7s both}.ed-l i{font-style:normal;color:#ffd97a;display:inline-block;width:62px}.ed-s{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0}.ed-s div{background:#0007;border:1px solid #d9b45a66;border-radius:8px;text-align:center;padding:8px 4px;font-size:15px}.ed-s b{display:block;font-size:21px;color:#ffe2a0}' +
      '.ed-b{display:flex;gap:10px;flex-wrap:wrap}.ed-b button{font:inherit;font-size:17px;padding:11px 20px;border-radius:9px;border:1px solid #d9b45a;background:#4a1712;color:#ffe9b8;cursor:pointer}.ed-b button:hover{background:#6d261c}.ed-c{display:flex;flex-direction:column;gap:10px}.ed-c button{font:inherit;text-align:left;font-size:20px;font-weight:700;padding:13px 18px;border-radius:9px;border:1px solid #d9b45a;background:#2b1712;color:#ffe2a0;cursor:pointer}.ed-c button:hover{background:#5a2b1b}.ed-c small{display:block;font-size:15px;font-weight:400;color:#e9d9b8;margin-top:3px}@keyframes edin{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}' +
      '@media(max-width:760px),(max-aspect-ratio:1/1){#ed-ov{flex-direction:column;justify-content:flex-start;gap:14px;padding:16px}.ed-p{width:auto;height:30vh}.ed-m h2{font-size:32px}.ed-s{grid-template-columns:repeat(2,1fr)}.ed-l{max-height:40vh}}'; document.head.appendChild(e);
  }
  var BG = { 霸業: 'azuchi', 大名: 'azuchi', 仕官: 'council', 商: 'sakai', 忍: 'ninja', 海: 'pirate', 武: 'dojo', 文: 'tearoom', 工: 'dlg_village', 闇: 'tac_mountain', 家: 'dlg_village', 人生: 'world_bg' };
  function page(bg, h, pick) { // 一頁：html＋按鈕（data-i），回傳按了哪個
    css(); var o = $('ed-ov'); if (!o) { o = document.createElement('div'); o.id = 'ed-ov'; document.body.appendChild(o); } o.style.backgroundImage = 'url(../assets/bg/' + bg + '.jpg)'; o.innerHTML = '<img class="ed-p" src="' + V7Hero.img() + '" alt=""><div class="ed-m">' + h + '</div>'; o.scrollTop = 0;
    return pick === 0 ? 0 : new Promise(function (ok) { o.onclick = function (e) { var b = e.target.closest('[data-i]'); if (b) { o.onclick = null; ok(+b.dataset.i); } }; });
  }
  function apply(s, e) { s.ending.id = e[0]; s.ending.name = e[1]; s.ending.path = e[2]; s.ending.summary = fill(s, e[4]); }
  async function play() {
    var s = G.state; if (busy || !s || !s.ending || s.flags.edSeen || !K() || document.querySelector('#ax-ov,#dlg-ov,#sc-ov,#du-ov,#g2-ov')) return; busy = true;
    try {
      var why = s.flags.edWhy = s.flags.edWhy || s.ending.id, own = s.ending.own, L = own ? [[s.ending.id, s.ending.name, '一生', 0, s.ending.summary]] : list(s).slice(0, 4), i = 0, e, nm = V7Hero.name(); // own：人生劇情寫好的專屬結局，不再另外挑
      if (L.length > 1 && L[1][0] !== 'v_heibon') i = await page('world_bg', '<div class="k">一生的收場</div><h2>' + esc(nm) + '</h2><p class="t">後來的人，會記得哪一個' + esc(nm) + '？</p><div class="ed-c">' + L.filter(function (x) { return x[0] !== 'v_heibon'; }).map(function (x, j) { return '<button data-i="' + j + '">' + x[1] + (V7Fuda.own('e:' + x[0]) ? '' : '　<span style="color:#ff9d7a;font-size:15px">未收集</span>') + '<small>' + x[2] + '</small></button>'; }).join('') + '</div>');
      if (G.state !== s) return done(); e = L[i]; if (why === 'end_1621') s.ending.id = why; V7Fuda._dbg.scan(s); apply(s, e); var F = folk(s), A = V7Saga.stage({ t: e[1], bg: 'bg_council_jp' }); A.el.style.backgroundImage = 'url(../assets/bg/' + (BG[e[2]] || 'world_bg') + '.jpg)'; if ($('ed-ov')) $('ed-ov').remove();
      if (!own) await A.say('', s.year + ' 年' + ({ end_life: '的冬天特別長。' + nm + '躺在看得見院子的房間裡。', end_1621: '，天下已經很久沒有打仗了。', end_fell: '。' + nm + '的路，停在了這一夜。' }[why] || '，' + nm + ({ merchant: '把算盤擱回帳台，沒有再撥過。', ninja: '把忍具收進木匣，再沒有打開。', pirate: '把舵交給了年輕人，只在岸上看船。' }[((s.flags || {}).path || {}).id] || '把刀掛回牆上，沒有再取下來。'))); for (var j = 0; j < F.length; j++) await A.say(F[j][0], F[j][1]);
      await A.say('', s.ending.summary); A.close(); if (G.state !== s) return done(); s.flags.edSeen = 1; R(); card(s, e);
    } catch (x) { console.error('v7 end', x); s.flags.edSeen = 1; } done();
  }
  function done() { busy = false; if (G.state && !G.state.ending && $('ed-ov')) $('ed-ov').remove(); }
  function find(s) { return E.filter(function (x) { return s.ending && x[0] === s.ending.id; })[0]; }
  async function card(s, e) {
    e = e || find(s) || ['', s.ending.name, '人生', 0, s.ending.summary]; var bg = BG[e[2]] || 'world_bg', c = Object.keys(V7Fuda._dbg.store().c).filter(function (k) { return /^e:v_/.test(k); }).length;
    var i = await page(bg, '<div class="k">結局・' + esc(e[2]) + '</div><h2>' + esc(s.ending.name) + '</h2><p class="t">' + esc(s.ending.summary) + '</p><div class="ed-s">' + [['享年', V7Axis.age(s) + ' 歲'], ['名望', s.stats.名望], ['領國', V7Kuni.myFac(s) == null ? 0 : kn(s)], ['功名', (s.flags.feats || []).length + ' 件'], ['稱號', cnt(s.flags.ttl)], ['走過', cnt(s.flags.been) + ' 國'], ['知交', aff(s, 50) + ' 人'], ['結局', c + '／' + E.length]].map(function (x) { return '<div><b>' + x[1] + '</b>' + x[0] + '</div>'; }).join('') + '</div><div class="ed-b">' + V7Ie.heirs().slice(0, 3).map(function (k, j) { return '<button data-i="' + (10 + j) + '">由孩子' + esc(V7Ie.name(k)) + '接手（' + V7Ie.age(k) + ' 歲，世界照舊）</button>'; }).join('') + '<button data-i="0">從頭開始另一段人生</button><button data-i="1">回顧一生</button><button data-i="2">札帳</button></div>');
    if (G.state !== s) return; if (i >= 10) { $('ed-ov').remove(); if (V7Ie.succeed(V7Ie.heirs()[i - 10])) { R(); V7Town.show(); } return; } if (i === 0) { $('ed-ov').remove(); V7Axis.newGame(); return; } if (i === 2) { V7Fuda.open('e'); return card(s, e); }
    await page(bg, '<div class="k">回顧一生</div><h2>' + esc(V7Hero.name()) + '</h2><div class="ed-l">' + life(s).map(function (x, j) { return '<div style="animation-delay:' + Math.min(3, j * 0.09).toFixed(2) + 's"><i>' + x[0] + '</i>' + esc(x[1]) + '</div>'; }).join('') + '</div><div class="ed-b"><button data-i="0">返回</button></div>'); return card(s, e);
  }
  function retire(s) { if (!s || s.ending) return; s.ending = { id: 'end_retire', name: '功成身退', path: '人生', summary: '' }; s.flags.edWhy = 'end_retire'; delete s.flags.featNew; R(); }
  window.V7End = { retire: function () { retire(G.state); }, card: function () { card(G.state); }, E: E, get busy() { return busy; }, _dbg: { list: list, life: life, folk: folk, play: play },
    init: function (g, r) { G = g; R = r; css(); var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); var s = G.state; if (s && s.ending && !s.flags.edSeen) setTimeout(play, 60); }; } };
})();
