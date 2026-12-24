/* v7.50 三國志10 類玩法（規則類別對照公開評測與說明；數值、文字、程式皆自寫）：42 種特技（做過事累積經驗，再向精通者師事）、政廳政務、酒肆依賴、說客、酒宴。
 * 狀態 flags.san = { xp:{項目:值}, sk:[特技], mt:{人物id:1 指導中不重複}, q:{key,L} 本月依賴, dm:'san'|'card' 單挑方式, st 舌戰連勝, ds 單挑連勝, tk:{勢力:下次可說服月} }。單挑與舌戰畫面在 v7_sanduel.js。 */
(function () {
  'use strict';
  var G, R, tab = 'gov', msg = '';
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function any(a) { return a[rnd(a.length)]; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function K() { return V7Kuni.K; }
  function here(s) { return s.flags.kuni || 0; }
  function cn(k) { return K() && K().by[k] && K().by[k].land === 'cn'; }
  function chr(id) { return G.getCharacterById(id); }
  function hash(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 131 + t.charCodeAt(i)) % 99991; return h; }
  function absM(s) { return s.year * 12 + s.month; }
  function F(s) { return s.flags.san || (s.flags.san = { xp: {}, sk: [], st: 0, ds: 0, tk: {} }); }
  function aff(s, id) { return (s.affinity || {})[id] || 0; }
  function addAff(s, id, n) { s.affinity = s.affinity || {}; s.affinity[id] = cl(aff(s, id) + Math.round(n * (has('名士') ? 1.5 : 1)), 0, 100); }

  /* ---------- 特技：[類, 看哪項能力, 需要的經驗 {項目:值}, 效果] ---------- */
  var XN = { agri: '農業', com: '商業', tech: '技術', rep: '改修', ord: '治安', foot: '步兵', horse: '騎兵', bow: '弓兵', war: '會戰', warw: '會戰勝利', plot: '計略', spy: '諜報', duel: '單挑', duelw: '單挑勝利', ds: '單挑連勝', deb: '舌戰', debw: '舌戰勝利', st: '舌戰連勝', sea: '水戰', drink: '酒宴' };
  var SK = {
    農業: ['政務', '政治', { agri: 60 }, '開墾效果與功勳 +50%'], 商業: ['政務', '政治', { com: 60 }, '商事效果與功勳 +50%'], 技術: ['政務', '政治', { tech: 60 }, '匠作效果與功勳 +50%'], 改修: ['政務', '政治', { rep: 60 }, '修城效果與功勳 +50%'], 治安: ['政務', '政治', { ord: 60 }, '巡察效果與功勳 +50%'], 徵兵: ['政務', '政治', { foot: 20, horse: 20, bow: 20 }, '募兵效果與功勳 +50%'], 訓練: ['政務', '政治', { foot: 40, horse: 40, bow: 40 }, '操練效果與功勳 +50%'],
    突擊: ['統率', '統御', { horse: 60 }, '會戰可用「騎馬突擊」'], 火矢: ['統率', '統御', { bow: 60 }, '會戰可用「火矢」'], 一齊: ['統率', '統御', { foot: 60 }, '會戰可用「連攜」'], 鎮靜: ['統率', '統御', { war: 3 }, '會戰可用「鎮定」'], 鼓舞: ['統率', '統御', { war: 8 }, '會戰可用「鼓舞」「激勵全軍」'], 奇襲: ['統率', '統御', { warw: 3 }, '會戰可用「釣野伏」'], 隱密: ['統率', '統御', { warw: 8 }, '會戰可用「伏兵」'],
    同討: ['智略', '智力', { plot: 30 }, '會戰可用「同士討」'], 足止: ['智略', '智力', { plot: 30 }, '會戰可用「陷坑」'], 誘引: ['智略', '智力', { plot: 60 }, '會戰可用「挑釁」'], 混亂: ['智略', '智力', { plot: 60 }, '會戰可用「擾亂」「假情報」'], 天文: ['智略', '智力', { plot: 100, tech: 40 }, '會戰可用「火攻」「雷火」'], 地理: ['智略', '智力', { plot: 100, spy: 30 }, '會戰可用「千里眼」「落石」'], 石陣: ['智略', '智力', { plot: 100, rep: 40 }, '會戰可用「幻惑」'],
    回復: ['武藝', '武力', { duel: 3 }, '單挑武技「調息」'], 氣合: ['武藝', '武力', { duel: 7 }, '單挑武技「提氣」'], 氣炎: ['武藝', '武力', { duel: 15 }, '單挑武技「氣炎斬」'], 受返: ['武藝', '武力', { ds: 3 }, '招架揮斬、格擊時反擊'], 彈返: ['武藝', '武力', { ds: 6 }, '招架突刺時反擊並使對手失衡'], 三段: ['武藝', '武力', { duelw: 4 }, '單挑武技「三段突」'], 螺旋: ['武藝', '武力', { duelw: 10 }, '單挑武技「螺旋突」'],
    揚足: ['辯舌', '魅力', { deb: 3 }, '舌戰攻擊牌「揚足」'], 論破: ['辯舌', '魅力', { deb: 12 }, '舌戰攻擊牌「論破」'], 挑發: ['辯舌', '魅力', { st: 3 }, '舌戰攻擊牌「挑發」'], 面罵: ['辯舌', '魅力', { st: 6 }, '舌戰攻擊牌「面罵」'], 威壓: ['辯舌', '魅力', { deb: 7 }, '舌戰牌「威壓」'], 抗弁: ['辯舌', '魅力', { debw: 4 }, '舌戰牌「抗弁」'], 反論: ['辯舌', '魅力', { debw: 10 }, '舌戰牌「反論」'],
    軍師: ['其他', '', '智力 85 以上、計略 100，自己領悟', '說客勝算提高；家臣的計略成功率 +10%'], 提督: ['其他', '', '水戰 5，自己領悟', '會戰可用「順風帆」「撞船」'], 間諜: ['其他', '', '諜報 80，自己領悟', '說客不會被扣關係；依賴酬勞 +20%'], 酒豪: ['其他', '', '酒宴 6，自己領悟', '酒宴可以請全城的人'], 名士: ['其他', '', '名望 80 時請卜者看相', '結交好感 +50%'], 醫者: ['其他', '', '醫術 60，自己領悟', '每月替自己與家臣調養，生病一個月內痊癒'], 仙人: ['其他', '', '在名山冥想 12 次，自己領悟', '每月體力全滿']
  };
  var WC = { 突擊: ['charge'], 火矢: ['fireb'], 一齊: ['link'], 鎮靜: ['heal'], 鼓舞: ['cheer', 'rally'], 奇襲: ['lure'], 隱密: ['hide'], 同討: ['infight'], 足止: ['pit'], 誘引: ['taunt'], 混亂: ['confuse', 'fakenews'], 天文: ['burn', 'bomb'], 地理: ['eye', 'rock'], 石陣: ['maze'], 提督: ['fastship', 'ramship'] };
  /* 一般武將會什麼：看能力與個人差異（同一人永遠一樣） */
  var NEED = { 農業: 62, 商業: 66, 技術: 70, 改修: 64, 治安: 62, 徵兵: 64, 訓練: 66, 突擊: 78, 火矢: 72, 一齊: 72, 鎮靜: 66, 鼓舞: 76, 奇襲: 78, 隱密: 84, 同討: 74, 足止: 70, 誘引: 76, 混亂: 78, 天文: 90, 地理: 86, 石陣: 94, 回復: 64, 氣合: 74, 氣炎: 88, 受返: 76, 彈返: 90, 三段: 80, 螺旋: 92, 揚足: 64, 論破: 82, 挑發: 72, 面罵: 88, 威壓: 78, 抗弁: 72, 反論: 88 };
  function skillsOf(c) { if (!c) return []; return Object.keys(NEED).filter(function (k) { var v = SK[k][1] === '魅力' ? ((c.魅力 || 40) + (c.外交 || 40) + (c.智力 || 40)) / 3 : c[SK[k][1]] || 40; return v + hash(c.id + k) % 17 - 8 >= NEED[k]; }); }
  function mine() { var s = G.state, f = F(s); if (!f.ini) { f.ini = 1; var c = V7Hero.cid() && chr(V7Hero.cid()); if (c) skillsOf(c).forEach(function (k) { if (f.sk.indexOf(k) < 0) f.sk.push(k); }); } return f.sk; }
  function has(k) { return !!G.state && mine().indexOf(k) >= 0; }
  function xpOf(s, k) { return k === 'st' || k === 'ds' ? F(s)['b' + k] || 0 : F(s).xp[k] || 0; }
  function xp(k, n) { var s = G.state, f = F(s), b = ready(); f.xp[k] = Math.round(((f.xp[k] || 0) + n) * 10) / 10; var a = ready().filter(function (x) { return b.indexOf(x) < 0; }); if (a.length) V7Hyojo.toast('可以向人師事「' + a.join('、') + '」了'); self(); }
  function okX(s, k) { var n = SK[k][2]; return typeof n === 'object' && Object.keys(n).every(function (x) { return xpOf(s, x) >= n[x]; }); }
  function ready() { var s = G.state; return Object.keys(SK).filter(function (k) { return mine().indexOf(k) < 0 && okX(s, k); }); }
  function gain(k, how) { var f = F(G.state); if (mine().indexOf(k) >= 0) return; f.sk.push(k); V7Hyojo.toast('學會特技「' + k + '」'); G._pushLog('【特技】' + how + '，學會「' + k + '」：' + SK[k][3] + '。'); if (f.sk.length >= 42) G.addFeat({ id: 'san_all', name: '文武全才・四十二技', path: '通用', summary: '天下所有的特技，你都一一學會了。' }); }
  function self() { // 自己領悟的特技
    var s = G.state, f = F(s), a = s.abil || {}, z = 0; Object.keys(s.flags.zen || {}).forEach(function (k) { z += s.flags.zen[k]; });
    if (a.智力 >= 85 && xpOf(s, 'plot') >= 100) gain('軍師', '智謀已成'); if (xpOf(s, 'sea') >= 5) gain('提督', '久經風浪'); if (xpOf(s, 'spy') >= 80) gain('間諜', '耳目遍佈四方'); if (xpOf(s, 'drink') >= 6) gain('酒豪', '千杯不倒'); if (((s.skills || {}).醫術 || 0) >= 60) gain('醫者', '醫術純熟'); if (z >= 12) gain('仙人', '坐忘山林'); return f;
  }
  function after(t, won, flee, clean) { // 單挑、舌戰結束後記經驗
    var f = F(G.state); if (t === 'duel') { if (flee) return; f.ds = won ? (f.ds || 0) + 1 : 0; f.bds = Math.max(f.bds || 0, f.ds); xp('duel', 1); if (won) xp('duelw', 1); if (won && clean) V7Hyojo.toast('毫髮無傷！名望 +1'), G.state.stats.名望 = cl(G.state.stats.名望 + 1, 0, 100); }
    else { f.st = won ? (f.st || 0) + 1 : 0; f.bst = Math.max(f.bst || 0, f.st); xp('deb', 1); if (won) xp('debw', 1); }
  }

  /* ---------- 共用 ---------- */
  function free() { var s = G.state; return s && !s.pendingEventId && !s.ending && !V7SanDuel.busy && !V7SanCamp.busy; }
  function run(fn, days) { if (!free()) { msg = '請先處理眼前的事。'; return R(); } var r = G.runSystem(fn, 0) || {}; msg = r.message || ''; if (r.ok !== false && days) G.advanceDays(days); R(); return r; }
  function no(t) { return { ok: false, message: t }; }
  function yes(t) { return { ok: true, message: t }; }
  function serving(s) { return s.career && s.career.rankLevel >= 1; }
  function local(s, n) { var k = here(s); return V7Kuni.garrison(s, k, 40).filter(function (c) { return V7Kuni.kuniOf(c) === k; }).concat(V7Kuni.garrison(s, k, n || 6).filter(function (c) { return V7Kuni.affil(c) === V7Kuni.owner(s, k); })).filter(function (c, i, L) { return L.findIndex(function (x) { return x.id === c.id; }) === i; }).slice(0, n || 6); }

  /* ---------- 政廳政務：[名, 能力, 經驗, 特技, 說明, 對自己領地的效果] ---------- */
  var GOV = {
    agri: ['開墾', '政治', ['agri'], '農業', '下鄉丈量田畝、疏通溝渠', function (d, g) { d.a = Math.min(10, d.a + (g > 1.2 ? 2 : 1)); return '農業提升'; }], com: ['商事', '政治', ['com'], '商業', '整頓市集、招徠商旅', function (d, g) { d.c = Math.min(10, d.c + (g > 1.2 ? 2 : 1)); return '商業提升'; }],
    tech: ['匠作', '智力', ['tech'], '技術', '督造器械、傳授新法', function (d, g) { d.t += Math.round(30 * g); var s = G.state; s.flags.arms = s.flags.arms || {}; d.lb = (d.lb || 0) + Math.round(6 * g); return '守城器械更精良'; }], rep: ['修城', '統御', ['rep'], '改修', '加固城牆、清理壕溝', function (d, g) { if (d.w < 5 && Math.random() < 0.35 * g) { d.w++; return '城防 +1 級'; } return '城牆又厚了幾分'; }],
    ord: ['巡察', '武力', ['ord', 'spy'], '治安', '帶人巡街緝盜、訪查民情', function (d, g) { d.o = Math.min(100, d.o + Math.round(8 * g)); return '治安提升'; }], levy: ['募兵', '魅力', ['foot', 'horse', 'bow'], '徵兵', '張榜募集鄉勇', function (d, g, s, k) { d.t = Math.min(V7Nobu.cap(s, k), d.t + Math.round(120 * g)); return '兵力增加'; }],
    drill: ['操練', '統御', ['foot', 'horse', 'bow'], '訓練', '在校場操演陣法', function (d, g, s, k) { d.t = Math.min(V7Nobu.cap(s, k), d.t + Math.round(50 * g)); d.lb = (d.lb || 0) + Math.round(6 * g); return '士卒更精練'; }], plan: ['獻策', '智力', ['plot', 'spy'], '軍師', '研判敵情、草擬計略', function () { return '謀略更周全'; }]
  };
  var ARM = { levy: 0, drill: 0 };
  function gov(k, arm) {
    run(function (s) {
      var g = GOV[k], h = here(s), own = s.flags.conq && s.flags.conq[h], me = V7Kuni.myFac(s), at = V7Kuni.owner(s, h) === me; if (!own && !(serving(s) && at)) return no(serving(s) ? '要在自家的城裡才能辦公。' : '要先仕官，或有自己的領地。');
      var ab = (s.abil || {})[g[1]] || 40, e = (0.6 + ab / 140) * (has(g[3]) ? 1.5 : 1) * (0.85 + Math.random() * 0.3), n = Math.round(9 + ab / 9), t = g[0] + '十日：'; var X = arm ? [arm] : g[2]; X.forEach(function (x, i) { xp(x, i ? n / 2 : n); });
      if (own) t += g[5](V7Naisei.dom(s, h), e, s, h) + '。'; if (serving(s)) { var m = Math.round(14 * e); V7Hyojo.addMerit(s, m, g[0]); t += '功勳 +' + m + '。'; if (at && Math.random() < 0.3) { s.gold += 15; t += '主家賞了 15 貫。'; } } if (Math.random() < 0.12 && s.abil[g[1]] < 100) { s.abil[g[1]]++; t += g[1] + ' +1！'; } if (window.V7Life) V7Life.tire(s, 6); return yes(t + '（' + X.map(function (x, i) { return XN[x] + '經驗 +' + Math.round(i ? n / 2 : n); }).join('、') + '）');
    }, 10);
  }

  /* ---------- 依賴：[標題, 委託人, 類型, 名望門檻, 日數, 酬勞, 看的能力或對手, 難度, 經驗, 過關文字, 失敗文字] ---------- */
  var RQ = [
    ['替人送一封家書', '老兵', 'chk', 0, 4, 40, '魅力', 35, 'spy', '老母親聽你念完信，拉著你的手不放。', '那戶人家早已搬走，問了一整天也沒下落。'], ['看守渡口的糧船', '船家', 'chk', 0, 6, 60, '武力', 40, 'ord', '夜裡幾條黑影摸上船，被你一腳一個踢下水。', '你打了個盹，醒來少了三袋米。'], ['教村童識字', '里正', 'chk', 0, 8, 45, '智力', 40, 'tech', '孩子們學會寫自己的名字，追著你喊先生。', '孩子們把竹簡拿去當劍耍了。'], ['追回被偷的耕牛', '農人', 'chk', 0, 5, 55, '武力', 42, 'spy', '你順著蹄印找到山坳，牛還在吃草。', '蹄印在河邊斷了。'],
    ['修補漏水的堤', '鄉老', 'chk', 5, 9, 80, '統御', 48, 'rep', '你指揮鄉人連夜堵上缺口，天亮時水退了。', '土石還沒夯實就又塌了。'], ['替商隊寫契約', '行商', 'chk', 5, 4, 70, '政治', 50, 'com', '條目分明，兩邊都沒話說。', '契約漏了一條，兩邊又吵起來。'], ['尋訪失散的兄弟', '寡婦', 'chk', 10, 10, 90, '魅力', 52, 'spy', '你在鄰縣的酒坊找到他，兩人抱頭痛哭。', '線索到驛站就沒了。'], ['酒肆鬧事的壯漢', '酒肆老闆', 'duel', 0, 3, 70, { n: '鬧事壯漢', 武: 45 }, 0, 'ord', '壯漢爬起來，竟幫老闆把桌椅扶好。', '你被扔到街上，滿身酒氣。'],
    ['比試槍法', '武館少主', 'duel', 5, 4, 90, { n: '武館少主', 武: 58 }, 0, 'foot', '少主抱拳：「受教了。」', '少主收槍：「承讓。」'], ['攔路的刀客', '鏢行', 'duel', 10, 6, 140, { n: '獨眼刀客', 武: 68 }, 0, 'ord', '刀客扔下刀，頭也不回地走進林子。', '刀客收了過路錢，放你們回去。'], ['山寨頭領下的戰書', '縣尉', 'duel', 25, 8, 240, { n: '山寨頭領', 武: 78 }, 0, 'ord', '頭領一倒，寨子不戰而散。', '縣尉帶人把你搶了回來。'], ['無人能勝的擂主', '城中富戶', 'duel', 45, 6, 420, { n: '鐵臂擂主', 武: 90 }, 0, 'foot', '滿城的人把你抬起來繞街一圈。', '擂主朝你點點頭：「再練三年。」'],
    ['兩村爭水', '里正', 'deb', 0, 4, 70, { n: '鄰村鄉紳', 智: 42, 魅: 45 }, 0, 'agri', '兩村約好輪日放水，還殺了一頭豬慶賀。', '兩村的人越吵越兇，鋤頭都舉起來了。'], ['說動吝嗇的大戶捐糧', '粥棚主人', 'deb', 5, 5, 110, { n: '守財大戶', 智: 55, 魅: 40 }, 0, 'com', '大戶咬著牙開了一座倉。', '大戶連茶都沒請你喝。'], ['太學生的挑戰', '書院夫子', 'deb', 15, 4, 150, { n: '狂放書生', 智: 72, 魅: 60 }, 0, 'plot', '書生長揖到地，請你收他為友。', '書生大笑出門，滿街都在傳這件事。'], ['勸降一夥流寇', '太守府', 'deb', 30, 8, 280, { n: '流寇軍師', 智: 80, 魅: 70 }, 0, 'ord', '流寇放下兵器，領了田地回鄉。', '流寇把你客客氣氣請下山。'], ['名士清談之會', '名門家主', 'deb', 50, 5, 380, { n: '清談名士', 智: 92, 魅: 84 }, 0, 'plot', '席間鴉雀無聲，隨後掌聲如雷。', '名士拂袖笑道：「可惜，可惜。」'],
    ['採一味罕見的藥', '醫者', 'chk', 10, 12, 120, '智力', 58, 'agri', '懸崖上那株草，正是書裡畫的樣子。', '採回來的是野蔥。'], ['替軍營相馬', '馬監', 'chk', 15, 7, 130, '統御', 60, 'horse', '你挑中的那匹瘦馬，跑起來像一陣風。', '你挑的馬半路就跛了。'], ['校正連弩', '軍器監', 'chk', 20, 8, 160, '智力', 66, 'bow', '十矢連發，靶心只剩一個洞。', '弩機卡死，監造搖了搖頭。'], ['夜探可疑商隊', '縣尉', 'chk', 25, 6, 190, '智力', 70, 'spy', '麻袋底下全是兵器，縣尉連夜抓人。', '你踢翻了水桶，他們一哄而散。'], ['主持豐年祭', '鄉老', 'chk', 35, 6, 200, '魅力', 72, 'drink', '鼓聲響到天亮，鄉人說十年沒這麼痛快過。', '一場大雨，祭典草草收場。'], ['整頓潰散的鄉勇', '都尉', 'chk', 40, 14, 300, '統御', 76, 'foot', '半個月後，這群人已能列陣而行。', '第三天就跑了一半。'], ['重訂稅冊', '郡丞', 'chk', 45, 14, 320, '政治', 80, 'com', '隱田查出三百頃，百姓的稅反而輕了。', '帳目越理越亂。'],
    ['巡夜打更', '里正', 'chk', 0, 5, 40, '統御', 38, 'ord', '一整夜平安無事，里正請你喝了碗熱粥。', '你把三更敲成了五更，全村提早起床。'], ['搬運城磚', '工頭', 'chk', 0, 6, 50, '武力', 38, 'rep', '你一個人頂三個人用，工頭看得合不攏嘴。', '城磚砸了腳，工頭叫你回家休養。'], ['照料病馬', '驛丞', 'chk', 0, 6, 50, '智力', 42, 'horse', '馬在第四天站起來吃了草。', '馬還是沒能撐過去。'], ['幫忙收割', '老農', 'chk', 0, 7, 45, '武力', 36, 'agri', '趕在大雨前，最後一捆稻也進了倉。', '大雨先來了一步。'],
    ['寫一塊招牌', '酒肆老闆', 'chk', 5, 2, 55, '魅力', 46, 'com', '招牌掛上去，當天就多了三桌客人。', '老闆把招牌翻過來當砧板。'], ['清點義倉', '縣丞', 'chk', 10, 6, 85, '政治', 52, 'agri', '帳實相符，縣丞鬆了一口氣。', '數到一半打翻油燈，差點把倉燒了。'], ['護送新娘過江', '船家', 'duel', 8, 5, 120, { n: '江上水匪', 武: 60 }, 0, 'sea2', '紅轎子平安靠岸，新娘塞給你一把喜糖。', '嫁妝被搶走一半，新娘倒是沒事。'], ['獵捕食人虎', '獵戶', 'duel', 15, 9, 200, { n: '吊睛白額虎', 武: 74, 虎: 1 }, 0, 'bow', '你扛著虎皮下山，孩子們跟在後面跑。', '你在樹上待了一整夜。'],
    ['討回欠餉', '老卒', 'deb', 8, 4, 100, { n: '軍需官', 智: 58, 魅: 45 }, 0, 'foot', '軍需官打開錢箱，手還在抖。', '軍需官翻開一本更厚的帳簿。'], ['替書生提親', '害羞書生', 'deb', 10, 4, 105, { n: '未來岳丈', 智: 60, 魅: 62 }, 0, 'drink', '岳丈終於點頭，書生躲在門後哭了。', '岳丈把聘禮原封退回。'], ['說服工匠留下', '郡丞', 'deb', 20, 5, 170, { n: '老匠頭', 智: 66, 魅: 72 }, 0, 'tech', '匠頭放下包袱：「那就再待三年。」', '匠頭帶著徒弟連夜出城。'], ['駁倒妖言惑眾的術士', '縣令', 'deb', 25, 5, 220, { n: '符水術士', 智: 74, 魅: 80 }, 0, 'ord', '圍觀的人漸漸散了，術士的旗子倒在泥裡。', '你也被人潑了一身符水。'],
    ['勘測新渠', '河工', 'chk', 12, 10, 125, '智力', 56, 'agri', '水順著你畫的線，一路流進旱田。', '水往回流了。'], ['設計攻城梯', '軍器監', 'chk', 28, 10, 210, '智力', 72, 'tech', '梯子收起來只有一人高，展開能上四丈的牆。', '試梯的士兵掛在半空下不來。'], ['追查內應', '太守府', 'chk', 32, 9, 230, '智力', 74, 'spy', '你在一封家書的折痕裡找到了暗號。', '內應比你先一步出城。'], ['調教新弓手', '都尉', 'chk', 22, 12, 185, '統御', 64, 'bow', '十二天後，一百張弓同時放箭只有一個聲音。', '誤射了都尉的馬。'],
    ['籌措軍糧', '糧官', 'chk', 30, 12, 240, '政治', 72, 'com', '你跑遍三縣，糧車排了兩里長。', '糧商們像約好似的，一起漲了價。'], ['安撫流民', '郡守', 'chk', 38, 14, 280, '魅力', 76, 'ord', '流民在城外搭起屋子，第二年成了一個村。', '粥棚前打成一團。'], ['重修棧道', '工曹', 'chk', 42, 18, 340, '統御', 74, 'rep', '最後一塊木板釘上時，兩邊山頭同時響起歡呼。', '山洪一夜沖掉了半個月的工。'], ['馴服烈馬', '馬商', 'chk', 18, 5, 150, '武力', 66, 'horse', '牠甩了你七次，第八次低下了頭。', '第九次你沒能爬起來。'],
    ['破一局殘棋', '隱士', 'deb', 35, 4, 260, { n: '山中隱士', 智: 86, 魅: 70 }, 0, 'plot', '隱士推開棋盤：「後生可畏。」', '隱士替你把棋子一顆顆收好。'], ['對陣西域力士', '鴻臚寺', 'duel', 38, 5, 330, { n: '西域力士', 武: 86 }, 0, 'horse', '力士倒地，使節團的人先鼓起掌來。', '力士單手把你舉過頭頂。'], ['替太守擬檄文', '太守府', 'chk', 48, 6, 330, '智力', 82, 'plot', '檄文傳到敵營，據說對方主將出了一身汗。', '太守讀到第三句就擱下了。'], ['守城三夜', '校尉', 'chk', 50, 10, 420, '統御', 84, 'war2', '第四天清晨，敵軍的營火全滅了。', '援軍趕到時，城門已經只剩半扇。']
  ];
  function reqs(s) { var f = F(s), key = here(s) + ':' + absM(s); if (!f.q || f.q.key !== key) { var L = RQ.map(function (_, i) { return i; }).filter(function (i) { return RQ[i][3] <= s.stats.名望; }).sort(function () { return Math.random() - 0.5; }); L.sort(function (a, b) { return Math.random() * 40 - 20 + RQ[b][3] - RQ[a][3]; }); f.q = { key: key, L: L.slice(0, 5) }; } return f.q.L; }
  function pct(s, r) { return cl(0.5 + (((s.abil || {})[r[6]] || 40) - r[7]) / 60, 0.1, 0.97); }
  function req(i) {
    var s = G.state, f = F(s), r = RQ[i]; if (!free() || !f.q || f.q.L.indexOf(i) < 0) return; f.q.L.splice(f.q.L.indexOf(i), 1);
    var end = function (w) { run(function (s) { var p = Math.round(r[5] * (has('間諜') ? 1.2 : 1) * (0.9 + Math.random() * 0.2)); var XK = { sea2: ['sea', 1], war2: ['war', 1] }[r[8]]; if (XK) { if (w) xp(XK[0], XK[1]); } else if (r[8]) xp(r[8], w ? 8 + r[3] / 5 : 3); if (r[8] !== 'spy') xp('spy', 2); var fm = r[3] >= 25 ? 2 : 1; if (w) { s.gold += p; s.stats.名望 = cl(s.stats.名望 + fm, 0, 100); f.rq = (f.rq || 0) + 1; if (f.rq === 30) G.addFeat({ id: 'san_req', name: '有求必應', path: '通用', summary: '三十件大小委託，你一件一件辦得妥妥當當。' }); return yes(r[9] + '酬勞 ' + p + ' 貫、名望 +' + fm + '。'); } return yes(r[10] + '這回沒有酬勞。'); }, r[4]); };
    if (r[2] === 'chk') return end(Math.random() < pct(s, r)); var o = Object.assign({ cn: cn(here(s)) }, r[6]); o.sk = r[2] === 'duel' ? (o.武 >= 78 ? ['回復', '三段'] : o.武 >= 65 ? ['回復'] : []).concat(o.武 >= 90 ? ['受返', '氣炎'] : []) : (o.智 >= 70 ? ['揚足', '抗弁'] : []).concat(o.智 >= 80 ? ['論破', '威壓'] : []);
    var P = r[2] === 'duel' ? any(['m_exorcist', 'm_samurai', 'm_pirate']) : any(['m_merchant', 'm_tea']); o.img = '../assets/art2/hero/' + P + (o.cn ? '_sanguo' : '_sengoku') + '.webp'; if (o.虎) o.img = ''; V7SanDuel[r[2] === 'duel' ? 'duel' : 'debate']({ b: o, bg: '../assets/bg/' + (r[2] === 'duel' ? 'battle' : 'dlg_tea') + '.jpg', done: function (w) { end(w); } });
  }

  /* ---------- 師事 ---------- */
  function teach(id, k) { run(function (s) { var c = chr(id); if (aff(s, id) < 50) return no(c.name + '：「你我還沒熟到這個份上。」（好感要 50）'); gain(k, '向' + c.name + '師事三十日'); addAff(s, id, 4); return yes(c.name + '傾囊相授，你學會了「' + k + '」。'); }, 30); }

  /* ---------- 酒宴 ---------- */
  function feast(id) { run(function (s) { var all = id === '*', L = all ? local(s, 8) : [chr(id)], g = all ? 160 : 50; if (s.gold < g) return no('酒錢要 ' + g + ' 貫。'); s.gold -= g; xp('drink', 1); var n = 5 + rnd(4); L.forEach(function (c) { addAff(s, c.id, all ? n - 1 : n); }); if (window.V7Life) V7Life.tire(s, 4); return yes((all ? '滿城豪傑' : L[0].name) + '與你喝到三更，好感 +' + Math.round((all ? n - 1 : n) * (has('名士') ? 1.5 : 1)) + '。'); }, 2); }
  function fate() { run(function (s) { if (s.gold < 100) return no('卦金要 100 貫。'); s.gold -= 100; if (s.stats.名望 >= 80) { gain('名士', '卜者見你氣度不凡'); return yes('卜者起身長揖：「閣下之名，已在天下人口中。」'); } return yes('卜者看了半晌：「貴不可言，只是時候未到。」（名望要 80）'); }, 1); }

  /* ---------- 說客：到敵國朝堂與重臣舌戰 ---------- */
  var AIM = { gift: ['修好', 0, '關係 +25'], truce: ['停戰', 6, '停戰六個月'], ally: ['結盟', 18, '同盟十二個月（關係 0 以上）'], yield: ['勸降', 40, '勸一座孤立的城開門歸順（那家只剩三國以下，或領國不到你的三分之一）'] };
  function facs(s) { var me = V7Kuni.myFac(s), l = cn(here(s)); return K().fac.map(function (x, i) { return i; }).filter(function (i) { return i !== me && !K().fac[i].hide && V7Kuni.capital(s, i) != null && cn(V7Kuni.capital(s, i)) === l; }); }
  function lands(s, f) { return K().kuni.filter(function (q) { return V7Kuni.owner(s, q.i) === f; }).map(function (q) { return q.i; }); }
  function spoke(s, f) { var L = V7Kuni.garrison(s, V7Kuni.capital(s, f), 12, f); return L.sort(function (a, b) { return (b.智力 + (b.外交 || 0)) - (a.智力 + (a.外交 || 0)); })[0]; }
  function why(s, a, f) { var me = V7Kuni.myFac(s), D = s.flags.dipl || { rel: {}, ally: {} }; if (me == null) return '要先仕官或有領地'; if (serving(s) && V7Axis.cmdRank(s) < 3 && a !== 'gift') return '身分還不夠代表主家談判'; if ((F(s).tk[f] || 0) > absM(s)) return '剛去過，' + (F(s).tk[f] - absM(s)) + ' 個月後再說'; if (a === 'ally' && (D.rel[f] || 0) < 0) return '關係要 0 以上'; if (a === 'ally' && D.ally[f]) return '已是同盟'; if (a === 'yield') { var n = lands(s, f).length; if (n > 3 && n * 3 > lands(s, me).length) return '對方還沒走到那一步'; if (!target(s, f)) return '沒有與我方相鄰的城'; } return ''; }
  function target(s, f) { var me = V7Kuni.myFac(s), L = lands(s, f).filter(function (k) { return V7Kuni.neighbors(k).some(function (j) { return V7Kuni.owner(s, j) === me; }); }); return L.length ? L.sort(function (a, b) { return V7Kuni.capital(s, f) === a ? 1 : -1; })[0] : null; }
  function envoy(a, f) {
    var s = G.state, w = why(s, a, f); if (!free()) return; if (w) { msg = w + '。'; return R(); } var c = spoke(s, f), cap = V7Kuni.capital(s, f), d = cl((V7Map.days(here(s), cap) || 5) * 2, 4, 30); if (!c) { msg = '朝堂上沒有人出來應對。'; return R(); }
    V7SanDuel.debate({ b: c.id, hard: AIM[a][1] - (has('軍師') ? 10 : 0), title: c.name + '出班問道：「貴使遠來，欲以何言說我主？」', done: function (won) { run(function (s) {
      var D = s.flags.dipl || (s.flags.dipl = { rel: {}, base: {}, ally: {}, log: [], infamy: 0 }), N = K().fac[f].n, t; F(s).tk[f] = absM(s) + 4; xp('spy', 5); addAff(s, c.id, won ? 6 : 1);
      if (!won) { if (!has('間諜')) D.rel[f] = cl((D.rel[f] || 0) - 6, -100, 100); return yes(c.name + '一席話，說得你無功而返。' + (has('間諜') ? '' : '與' + N + '的關係 −6。')); }
      D.rel[f] = cl((D.rel[f] || 0) + 25, -100, 100); if (a === 'truce') { (s.flags.truce = s.flags.truce || {})[f] = absM(s) + 6; t = N + '答應停戰六個月。'; } else if (a === 'ally') { D.ally[f] = 1; if (V7Kuni.myFac(s) === -1 && window.V7Nobu) { var nb = V7Nobu._dbg.nb(); nb.at[f] = Math.max(absM(s), nb.at[f] || 0) + 12; } t = N + '願結同盟，共禦外敵。'; } else if (a === 'yield') { var k = target(s, f), me = V7Kuni.myFac(s); if (k == null) return yes('局勢已變，勸降的事不了了之。'); if (me === -1) { s.flags.conq[k] = 1; if (s.flags.facOv) delete s.flags.facOv[k]; V7Naisei.dom(s, k); } else (s.flags.facOv = s.flags.facOv || {})[k] = me; t = K().by[k].castle + '開城歸順，兵不血刃！'; s.stats.名望 = cl(s.stats.名望 + 5, 0, 100); G.addFeat({ id: 'san_yield', name: '三寸之舌', path: '通用', summary: '單憑一場舌戰，就讓一座城打開城門。' }); D.rel[f] -= 35; } else t = '與' + N + '的關係 +25。';
      if (serving(s)) V7Hyojo.addMerit(s, { gift: 25, truce: 45, ally: 80, yield: 160 }[a], '出使' + N); s.stats.名望 = cl(s.stats.名望 + 1, 0, 100); return yes('你在朝堂上說服了' + c.name + '。' + t);
    }, d); } });
  }

  /* ---------- 每月 ---------- */
  function month() { var s = G.state; if (!s || s.ending) return; self(); if (has('仙人') && window.V7Life) V7Life.tire(s, -100); if (has('醫者')) { if (s.flags.sick) { s.flags.sick = null; G._pushLog('【特技】你替自己開了方子，病好了。'); } if (window.V7Life) V7Life.tire(s, -15); } }

  /* ---------- 畫面 ---------- */
  var TAB = [['gov', '政廳政務'], ['req', '酒肆依賴'], ['sk', '特技・師事'], ['env', '說客'], ['fun', '切磋・酒宴'], ['camp', '戰役'], ['scene', '名場面']];
  function face(c) { var u = V7Axis.face(c.id); return u ? '<img src="' + u + '" alt="">' : ''; }
  var V = {
    camp: function (s) { return V7SanCamp.tabCamp(s); }, scene: function (s) { return V7SanCamp.tabScene(s); },
    gov: function (s) { var h = here(s), own = s.flags.conq && s.flags.conq[h], ok = own || serving(s) && V7Kuni.owner(s, h) === V7Kuni.myFac(s); return '<p>' + (ok ? '每件公務十日，累積經驗、功勳' + (own ? '，也直接改善這座城' : '') + '。' : '在主家或自己的城裡，才能到政廳辦公。') + '</p><div class="sn-g">' + Object.keys(GOV).map(function (k) { var g = GOV[k], d = ok && free() ? '' : ' disabled'; return '<div class="sn-c"><b>' + g[0] + '</b>' + (has(g[3]) ? ' <span class="sn-t">特技</span>' : '') + '<br><small>' + g[4] + '（看' + g[1] + '）<br>' + g[2].map(function (x) { return XN[x] + ' ' + xpOf(s, x); }).join('、') + '</small><br>' + (ARM[k] != null ? g[2].map(function (x) { return '<button data-gv="' + k + ':' + x + '"' + d + '>' + XN[x] + '</button> '; }).join('') : '<button data-gv="' + k + '"' + d + '>辦理</button>') + '</div>'; }).join('') + '</div>'; },
    req: function (s) { var L = reqs(s); return '<p>名望越高，找上門的事越大。已辦妥 ' + (F(s).rq || 0) + ' 件。</p>' + (L.length ? '' : '<p>這個月的委託都辦完了。</p>') + '<div class="sn-g">' + L.map(function (i) { var r = RQ[i]; return '<div class="sn-c"><b>' + r[0] + '</b><br><small>' + r[1] + '・' + r[4] + ' 日・酬勞約 ' + r[5] + ' 貫<br>' + (r[2] === 'chk' ? '看' + r[6] + '，把握 ' + Math.round(pct(s, r) * 100) + '%' : r[2] === 'duel' ? '單挑' + r[6].n + '（武力 ' + r[6].武 + '）' : '舌戰' + r[6].n + '（智力 ' + r[6].智 + '）') + '</small><br><button data-rq="' + i + '"' + (free() ? '' : ' disabled') + '>接下</button></div>'; }).join('') + '</div>'; },
    sk: function (s) { var M = mine(), Rd = ready(), L = local(s, 12), h = '<p>已學會 <b>' + M.length + '</b>／42。經驗夠了，就向好感 50 以上、會這門特技的人師事三十日。</p>'; ['政務', '統率', '智略', '武藝', '辯舌', '其他'].forEach(function (g) { h += '<h4>' + g + '</h4><div class="sn-g">' + Object.keys(SK).filter(function (k) { return SK[k][0] === g; }).map(function (k) { var z = SK[k], own = M.indexOf(k) >= 0, rd = Rd.indexOf(k) >= 0, T = rd ? L.filter(function (c) { return skillsOf(c).indexOf(k) >= 0; }).slice(0, 3) : []; return '<div class="sn-c' + (own ? ' own' : rd ? ' rd' : '') + '"><b>' + k + '</b>' + (own ? ' ✓' : '') + '<br><small>' + z[3] + (own ? '' : '<br>' + (typeof z[2] === 'string' ? z[2] : Object.keys(z[2]).map(function (x) { return XN[x] + ' ' + Math.min(z[2][x], Math.floor(xpOf(s, x))) + '／' + z[2][x]; }).join('、'))) + '</small>' + (rd ? '<br>' + (T.length ? T.map(function (c) { return '<button data-tc="' + c.id + ':' + k + '"' + (aff(s, c.id) >= 50 && free() ? '' : ' disabled') + '>' + esc(c.name) + '（好感 ' + aff(s, c.id) + '）</button> '; }).join('') : '<small>城裡沒有人會，到別處找找。</small>') : '') + '</div>'; }).join('') + '</div>'; }); return h; },
    env: function (s) { var L = facs(s), D = s.flags.dipl || { rel: {}, ally: {} }; return '<p>單身前往敵國朝堂，與對方最善辯的臣子舌戰。說贏了就算數，說輸了白跑一趟。</p><div class="sn-g">' + L.map(function (f) { var c = spoke(s, f); return '<div class="sn-c"><b style="color:' + K().fac[f].c + '">' + esc(K().fac[f].n) + '</b>　領 ' + lands(s, f).length + ' 國・關係 ' + Math.round(D.rel[f] || 0) + (D.ally[f] ? '・同盟' : '') + '<br><small>應對的人：' + (c ? esc(c.name) + '（智 ' + c.智力 + '）' : '無') + '</small><br>' + Object.keys(AIM).map(function (a) { var w = why(s, a, f); return '<button data-ev="' + a + ':' + f + '"' + (w || !free() ? ' disabled' : '') + ' title="' + (w || AIM[a][2]) + '">' + AIM[a][0] + '</button> '; }).join('') + '</div>'; }).join('') + '</div><p><small>' + Object.keys(AIM).map(function (a) { return AIM[a][0] + '：' + AIM[a][2]; }).join('；') + '。</small></p>'; },
    fun: function (s) { var f = F(s), L = local(s, 8), d = free() ? '' : ' disabled'; return '<p>單挑 ' + xpOf(s, 'duel') + ' 場 ' + xpOf(s, 'duelw') + ' 勝（最多連勝 ' + (f.bds || 0) + '）　舌戰 ' + xpOf(s, 'deb') + ' 場 ' + xpOf(s, 'debw') + ' 勝（最多連勝 ' + (f.bst || 0) + '）</p><p>劇情中的單挑使用：<button data-dm="san"' + (useSan() ? ' class="on"' : '') + '>三招對決</button> <button data-dm="card"' + (useSan() ? '' : ' class="on"') + '>秘技卡對決</button></p><div class="sn-g">' + L.map(function (c) { return '<div class="sn-c pf">' + face(c) + '<b>' + esc(c.name) + '</b>　好感 ' + aff(s, c.id) + '<br><small>武 ' + c.武力 + '　智 ' + c.智力 + '　魅 ' + (c.魅力 || 0) + '</small><br><button data-sp="d:' + c.id + '"' + d + '>切磋</button> <button data-sp="t:' + c.id + '"' + d + '>論戰</button> <button data-ft="' + c.id + '"' + d + '>請喝酒（50）</button></div>'; }).join('') + '</div><p>' + (has('酒豪') ? '<button data-ft="*"' + d + '>大宴全城（160 貫）</button> ' : '') + '<button data-fa="1"' + d + '>請卜者看相（100 貫）</button></p>'; }
  };
  function spar(t, id) { if (!free()) return; var c = chr(id), S = t === 'd'; V7SanDuel[S ? 'duel' : 'debate']({ b: id, bg: '../assets/bg/' + (S ? 'dojo' : 'dlg_tea') + '.jpg', title: c.name + (S ? '擺開架勢：「點到為止，請。」' : '斟了一盞茶：「今日不談公事，只論天下。」'), done: function (w, fl) { run(function (s) { addAff(s, id, w ? 5 : 3); if (w && Math.random() < 0.35) { var a = S ? '武力' : '智力'; if (s.abil[a] < 100) { s.abil[a]++; return yes('勝過' + c.name + '，' + a + ' +1、好感 +5。'); } } return yes(w ? '勝過' + c.name + '，好感 +5。' : '敗給' + c.name + '，彼此倒更熟了，好感 +3。'); }, 5); } }); }
  function useSan() { var s = G.state, m = F(s).dm; return m ? m === 'san' : cn(here(s)); }
  function draw() {
    var b = $('san-panel'); if (!b || !K() || !G.state || !G.state.flags) return; if ($('san-card').offsetParent === null && b.innerHTML) return; var s = G.state; b.innerHTML = '<p class="sn-tb">' + TAB.map(function (t) { return '<button data-st="' + t[0] + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</p>' + (msg ? '<p class="sn-m">' + esc(msg) + '</p>' : '') + V[tab](s);
    function on(a, f) { b.querySelectorAll('[data-' + a + ']').forEach(function (e) { e.onclick = function () { f.apply(null, e.dataset[a].split(':')); }; }); }
    on('st', function (t) { tab = t; msg = ''; draw(); }); on('gv', gov); on('rq', function (i) { req(+i); }); on('tc', teach); on('ev', function (a, f) { envoy(a, +f); }); on('sp', spar); on('ft', feast); on('fa', fate); on('dm', function (m) { F(G.state).dm = m; draw(); }); V7SanCamp.bind(b);
  }
  window.V7San = {
    skillsOf: skillsOf, mine: mine, has: has, after: after, xp: xp, SK: SK, draw: draw, tab: function (t) { tab = t; msg = ''; },
    warCards: function () { var o = []; mine().forEach(function (k) { (WC[k] || []).forEach(function (c) { o.push(c); }); }); return o; },
    init: function (g, r) {
      G = g; R = r; V7SanDuel.bind(g); V7SanCamp.bindGame(g, r); var st = document.createElement('style'); st.textContent = '.sn-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:7px}.sn-c{border:1px solid #d8c79a;border-radius:8px;padding:7px 9px;background:#fffdf5;line-height:1.55}.sn-c.own{background:#eaf5e6;border-color:#8fbf7a}.sn-c.rd{background:#fff3cf;border-color:#e0a100}.sn-c.pf{min-height:84px}.sn-c.pf img{float:left;width:58px;height:74px;object-fit:cover;object-position:top;border-radius:6px;margin-right:8px}.sn-c button{margin-top:3px}.sn-t{background:#8a2a1a;color:#fff;border-radius:4px;padding:0 5px;font-size:12px}.sn-tb button{margin:0 4px 4px 0;padding:7px 12px}#san-panel .on{background:#8a2a1a;color:#fff}.sn-m{background:#fff3cf;border-radius:6px;padding:6px 10px;color:#7a2a10}'; document.head.appendChild(st);
      var e = document.createElement('section'), ref = $('siege-card'); e.className = 'card'; e.id = 'san-card'; e.style.gridColumn = '1/-1'; e.innerHTML = '<h2>政廳・依賴・特技</h2><div id="san-panel"></div>'; ref.parentNode.insertBefore(e, ref);
      var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { draw(); } catch (x) { console.error(x); } };
      var P = window.V7Core.prototype, o = P._advanceMonth; if (!o._sn) { P._advanceMonth = function (m) { var x = o.apply(this, arguments); try { if (K() && this.state && !this.state.ending) for (var i = 0; i < (m || 1); i++) month(); } catch (er) { console.error('v7 san', er); } return x; }; P._advanceMonth._sn = 1; }
      var sd = V7Grid2.startDuel; V7Grid2.startDuel = function (core, render, q) { if ((!q.aId || q.aId === 'player') && !q.auto && chr(q.bId) && useSan()) { V7SanDuel.duel({ b: q.bId, bg: q.scene === 'dojo' ? '../assets/bg/dojo.jpg' : null, done: function (w, f) { if (q.done) q.done(w, f); render(); } }); return Promise.resolve(); } return sd.apply(this, arguments).then(function (r) { return r; }); };
      var wb = V7War.battle; V7War.battle = async function (o) { var r = await wb.apply(this, arguments); try { if (o && o.mine) { xp('war', 1); if (r && r.won) xp('warw', 1); if (o.ter === '海') xp('sea', 1); } } catch (x) { console.error(x); } return r; };
      draw();
    }, _dbg: { gov: gov, req: req, RQ: RQ, envoy: envoy, why: why, spoke: spoke, facs: facs, F: function () { return F(G.state); }, teach: teach, feast: feast, month: month, GOV: GOV }
  };
})();
