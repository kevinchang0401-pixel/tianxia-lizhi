/* v7.48 領國經營（對照《信長之野望・新生》公開說明書的規則類別：知行封郡、代官與領主、城下設施、政策、家臣具申、國眾、威風、威信、取次與信用、軍團、論功行賞；文字、數值、程式皆自寫）。
 * 狀態 flags.nb = { c:{國:{d:[郡],f:[設施],up,dir}}, pol:{政策:級}, lab 勞力, task:[進行中], prop:[具申], iss:[領內問題], env:{勢力:取次}, cr:{勢力:信用}, at:{勢力:同盟到期月}, vas:{勢力:1}, weak:{國:{cut,mor,food,wall,t}}, corps:[軍團], goal }
 * 郡 = {o:1 屬我／0 國眾, a 國眾交情, v 控制集落 0–3, p 進度, b 開發地建物, l 領主或代官}。家臣（flags.ret.list）另加 mer 勳功、rk 身分、dk 'k:郡' 領有的郡。 */
(function () {
  'use strict';
  var G, R, tab = 'castle', sel = null, msg = '';
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function K() { return V7Kuni.K; }
  function q(k) { return K().by[k]; }
  function chr(id) { return G.getCharacterById(id); }
  function nm(id) { var c = chr(id); return c ? c.name : '無名之士'; }
  function fn(f) { return f === -1 ? '你' : (K().fac[f] || {}).n || '地方勢力'; }
  function absM(s) { return s.year * 12 + s.month; }
  function absD(s) { return absM(s) * 30 + (s.flags.travelDays || 0); }
  function conq(s) { return Object.keys(s.flags.conq || {}).map(Number); }
  function rets(s) { return ((s.flags.ret || {}).list) || []; }
  function man(s, id) { return rets(s).filter(function (m) { return m.id === id; })[0]; }
  function indep(s) { return V7Kuni.myFac(s) === -1; }
  function lands(s, f) { return K().kuni.filter(function (x) { return V7Kuni.owner(s, x.i) === f; }).length; }
  function dom(s, k) { return V7Naisei.dom(s, k); }
  function dip(s) { return s.flags.dipl || (s.flags.dipl = { rel: {}, base: {}, ally: {}, log: [], infamy: 0 }); }
  function log(t) { G._pushLog(t); }
  function toast(t) { V7Hyojo.toast(t); }

  /* ---------- 郡（史實郡縣名） ---------- */
  var GUN = '0愛知,春日井,海東;1厚見,安八,武儀;2額田,渥美,加茂;3安濃,桑名,度會;4名草,那賀,牟婁;5鹿兒島,出水,日置;6板野,名東,美馬;7糟屋,那珂,御笠;8愛宕,乙訓,宇治;9平群,添上,吉野;10東成,川邊,島上;11蒲生,淺井,甲賀;12山梨,巨摩,都留;13筑摩,埴科,諏訪;14足柄,鎌倉,三浦;15安倍,富士,志太;16郫縣,綿竹,廣漢;17墊江,枳縣,閬中;18沔陽,褒中,城固;19魚復,巫縣,朐忍;20武安,安陽,元城;21土垠,無終,漁陽;22遼陽,新昌,安市;23偃師,鞏縣,新安;24頸城,魚沼,蒲原;25群馬,吾妻,勢多;26豐島,入間,多摩;27久慈,筑波,鹿島;28會津,安達,信夫;29置賜,村山,田川;30敷知,榛原,城東;31足羽,敦賀,坂井;32石川,河北,能美;33新川,礪波,射水;34飾磨,美囊,赤穗;35邑美,氣多,八上;36和氣,御野,邑久;37能義,島根,飯石;38高田,佐伯,賀茂;39吉敷,都濃,佐波;40溫泉,喜多,宇和;41長岡,幡多,安藝;42大分,海部,日田;43佐嘉,松浦,彼杵;44飽田,球磨,天草;45藍田,新豐,杜陵;46冀縣,略陽,隴西;47姑臧,張掖,金城;48祁縣,榆次,上黨;49東光,平原,樂陵;50劇縣,營陵,東萊;51鄄城,東阿,陳留;52潁陰,陽翟,汝南;53新野,博望,穰縣;54宜城,中廬,鄧縣;55當陽,枝江,公安;56臨湘,醴陵,零陵;57彭城,廣陵,琅邪;58合肥,成德,陰陵;59丹徒,句容,蕪湖;60餘杭,會稽,無錫;61鄱陽,廬陵,豫章;62南海,蒼梧,合浦'.split(';').reduce(function (o, t) { var m = t.match(/^(\d+)(.*)$/); o[m[1]] = m[2].split(','); return o; }, {});
  /* 上位集落：依當地歷史物產 */
  var UP = { port: ['交易港', '⚓', '商業 +40 貫，可行「海上輸送」'], gold: ['金山町', '🪙', '商業 +60 貫，可建鑄造所、行「金掘技術」'], silver: ['銀山町', '⛏️', '商業 +50 貫，可建鑄造所、行「銀交易」'], rice: ['大農村', '🌾', '兵糧 +50'], mart: ['大市', '🏮', '商業 +45 貫'], horse: ['馬牧場', '🐎', '可建廄舍，每月軍馬 +10'], smith: ['鍛冶町', '⚒️', '可建射擊場，每月鐵砲 +5'], temple: ['大寺', '🛕', '治安每月 +2，可行「寺社寄進」'], south: ['南蠻寺', '⛪', '商業 +40 貫，可行「南蠻交易」'], spa: ['溫泉鄉', '♨️', '每月傷兵回復 +60，可行「湯治療法」'] };
  var UPK = { port: [3, 27, 50, 55, 59, 60, 61, 62, 41, 6], gold: [12, 15, 24, 28, 56], silver: [35, 37, 38], horse: [13, 25, 26, 21, 46, 47, 48, 22], smith: [1, 4, 11, 36, 20, 53, 16], temple: [8, 32, 33, 31, 23, 58], south: [42, 43, 5, 39, 44], spa: [14, 29, 40, 45], mart: [0, 7, 10, 34, 52, 57, 54, 2] };
  function upOf(k) { for (var t in UPK) if (UPK[t].indexOf(k) >= 0) return t; return k === 9 ? 'temple' : 'rice'; }
  var DEV = [['兵糧庫', '兵糧 +10'], ['砦', '防衛力 +80'], ['三齋市', '商業 +15 貫'], ['入會地', '兵糧 +15'], ['庭園', '領主勳功 +25%']];
  /* 城下設施：[名, 圖示, 上限, 效果說明, 需要的上位集落] */
  var FAC = {
    canal: ['灌溉水路', '🌊', 5, '每級兵糧 +25、凶作時不減農業'], shop: ['商人町', '🏪', 5, '每級商業 +25 貫'], tower: ['櫓', '🏯', 3, '每級防衛力 +120，守城時城牆更厚'], gunt: ['鐵砲櫓', '🔥', 3, '每級防衛力 +180（要「砲術指南」政策）'],
    drill: ['練兵場', '⚔️', 5, '每級兵力上限 +300、每月兵力 +40'], rice: ['米問屋', '🍚', 3, '每級兵糧 +35、存糧上限 +1500、買糧多給'], cart: ['荷馱詰所', '🛒', 3, '出征耗糧每級 −6%'], stable: ['廄舍', '🐎', 3, '每級每月軍馬 +8（要馬牧場或「馬術指南」）'], range: ['射擊場', '🎯', 3, '每級每月鐵砲 +4（要鍛冶町或「砲術指南」）'], mint: ['鑄造所', '🪙', 1, '商業 +120 貫（要金山町或銀山町）']
  };
  var PLOT = { 平原: 6, 沿海: 5, 山地: 4, 雪國: 4 };
  /* 政策：[名, 級數, 每級每月費用, 第一級所需威信, 說明, 額外條件] */
  var POL = {
    seido: ['制度改新', 3, [15, 30, 60], 15, '一級：城主自動建城下設施；二級：更換領主不傷忠誠；三級：更換城主不傷忠誠'], horo: ['結成母衣眾', 5, [15, 40, 75, 100, 150], 15, '代官與組頭勳功大增，每月自動累積'], canal: ['灌溉整備', 5, [25, 60, 110, 170, 250], 20, '全領兵糧每級 +8%'],
    raku: ['樂市樂座', 5, [20, 45, 90, 160, 260], 25, '全領商業每級 +7%（要有 3 座商人町）', function (s) { return cnt(s, 'shop') >= 3 ? '' : '要有 3 座商人町'; }], ryo: ['裁量權委讓', 3, [25, 60, 120], 30, '城下建設不耗勞力，每級工期 −15%'], sea: ['海上輸送', 3, [20, 60, 120], 25, '每級兵糧 +60', needUp('port')],
    horse: ['馬術指南', 3, [20, 50, 90], 25, '任何城都能建廄舍，每級每月軍馬 +8'], gun: ['砲術指南', 3, [20, 50, 90], 25, '任何城都能建射擊場與鐵砲櫓，每級每月鐵砲 +4'], wall: ['城郭普請', 5, [15, 40, 75, 100, 150], 20, '全領防衛力每級 +60'], yu: ['湯治療法', 3, [20, 60, 120], 20, '每級各城每月兵力 +30', needUp('spa')],
    kin: ['金掘技術', 3, [20, 50, 100], 30, '攻城時敵城城牆每級 −8', needUp('gold')], gin: ['銀交易', 3, [20, 50, 100], 30, '每級每月鐵砲 +4、商業 +30 貫', needUp('silver')], jobi: ['常備兵制', 3, [40, 90, 160], 40, '每級兵力上限 +300、徵兵不減治安'], koni: ['小荷馱隊', 5, [20, 50, 90, 140, 200], 25, '出征耗糧每級 −6%'],
    tera: ['寺社寄進', 3, [20, 50, 100], 20, '每級各城治安每月 +2、一揆減少', needUp('temple')], nan: ['南蠻交易', 3, [20, 50, 100], 25, '每級商業 +50 貫', needUp('south')]
  };
  /* 家風政策：由當家主角的家世決定 [名, 說明, 效果] */
  var OWN = [[/^織田/, '天下布武', '出征時敵軍士氣每級 −4、家臣勳功 +10%', { mor: 4, mer: 0.1 }], [/^上杉|^長尾/, '毘沙門天信仰', '我方野戰士氣每級 +4、耗糧 −4%', { my: 4, eat: 0.04 }], [/^武田/, '甲州法度', '每級每月軍馬 +10、全領防衛力 +40', { horse: 10, def: 40 }], [/^德川|^松平/, '旗本先手役', '全領防衛力每級 +90', { def: 90 }], [/^豐臣|^羽柴|^木下/, '檢地刀狩', '兵糧每級 +8%、治安每月 +2', { food: 0.08, ord: 2 }], [/^北條/, '五箇條訓誡', '全領防衛力每級 +70、集落開發加快', { def: 70, dev: 6 }], [/^毛利|^小早川|^吉川/, '百萬一心', '家臣忠誠每月 +1、國眾援兵加倍', { loy: 1, kok: 1 }], [/^島津/, '薩摩軍法', '我方野戰士氣每級 +5', { my: 5 }], [/^伊達/, '龍騎兵編成', '每級每月軍馬 +6、鐵砲 +3', { horse: 6, gun: 3 }], [/^長宗我部/, '一領具足', '每級兵力上限 +300、每月兵力 +40', { cap: 300, men: 40 }], [/^今川/, '今川假名目錄', '商業、兵糧每級 +6%', { gold: 0.06, food: 0.06 }], [/^大友/, '南蠻保護', '商業每級 +9%', { gold: 0.09 }], [/^真田/, '六文錢之誓', '守城時防衛力每級 +110', { def: 110 }], [/^鈴木|^雜賀/, '雜賀眾', '每級每月鐵砲 +8', { gun: 8 }], [/^曹|^司馬|^夏侯|^荀/, '屯田制', '兵糧每級 +12%', { food: 0.12 }], [/^劉|^關|^張飛|^諸葛|^趙/, '仁德之政', '家臣忠誠每月 +1、治安每月 +2', { loy: 1, ord: 2 }], [/^孫|^周瑜|^陸|^呂/, '江東水寨', '全領防衛力每級 +60、商業 +5%', { def: 60, gold: 0.05 }], [/./, '自家家訓', '商業、兵糧每級 +4%、忠誠穩定', { gold: 0.04, food: 0.04 }]];
  POL.own = ['家風', 3, [15, 60, 150], 20, ''];
  function own() { var n = V7Hero.name(), c = V7Hero.cid() && chr(V7Hero.cid()); return OWN.filter(function (o) { return o[0].test((c && c.name) || n); })[0]; }
  function polName(p) { return p === 'own' ? own()[1] : POL[p][0]; }
  function needUp(t) { return function (s) { return hasUp(s, t) ? '' : '要有' + UP[t][0]; }; }
  function hasUp(s, t) { return conq(s).some(function (k) { return upOf(k) === t && ca(s, k).up; }); }
  function pol(s, p) { return (nb(s).pol || {})[p] || 0; }
  function ownE(s, k) { return (own()[3][k] || 0) * pol(s, 'own'); }

  /* ---------- 身分 ---------- */
  var RK = ['組頭', '足輕大將', '侍大將', '部將', '家老', '宿老'], RKC = ['伍長', '都伯', '牙門將', '裨將軍', '中郎將', '上將'], RT = [0, 100, 300, 700, 1400, 2500];
  function rkName(m) { return (/^sk/.test(m.id) ? RKC : RK)[rk(m)]; }
  function fresh(m) { if (m.mer == null) { var c = chr(m.id) || {}, a = Math.max(0, ((c.統御 || 40) + (c.武力 || 40) + (c.智力 || 40) + (c.政治 || 40)) / 4 - 52); m.mer = Math.round(a * 13); m.rk = 0; for (var i = 5; i > 0; i--) if (m.mer >= RT[i]) { m.rk = Math.min(3, i); break; } m.m0 = m.mer; } return m; }
  function rk(m) { return fresh(m).rk || 0; }
  function merit(s, id, n) { var m = man(s, id); if (!m) return; fresh(m); m.mer += Math.round(n * (1 + (ownE(s, 'mer') || 0))); }
  function busy(s, id) { return nb(s).task.some(function (t) { return t.who === id; }) || Object.keys(nb(s).env).some(function (f) { return nb(s).env[f] === id; }); }
  function post(m) { if (m.kuni != null) return q(m.kuni).n + '城主'; if (m.dk) { var a = m.dk.split(':'); return GUN[a[0]][a[1]] + '郡' + (rk(m) >= 1 ? '領主' : '代官'); } return '無職'; }

  /* ---------- 狀態 ---------- */
  function nb(s) { var f = s.flags; if (!f.nb) f.nb = { c: {}, pol: {}, lab: 5, task: [], prop: [], iss: [], env: {}, cr: {}, at: {}, vas: {}, weak: {}, corps: [], goal: null }; return f.nb; }
  function ca(s, k) { var N = nb(s), c = N.c[k]; if (!c) c = N.c[k] = { d: [{ o: 1, a: 0, v: 1, p: 0, b: null, l: null }, { o: 1, a: 0, v: 0, p: 0, b: null, l: null }, { o: 0, a: 25 + (k * 7) % 25, v: 1, p: 0, b: null, l: null }], f: [], up: 0, dir: 'auto' }; return c; }
  function vsum(c) { return c.d.reduce(function (t, d) { return t + (d.o ? d.v : 0); }, 0); }
  function flv(c, t) { return c.f.reduce(function (n, x) { return n + (x.t === t ? x.lv : 0); }, 0); }
  function cnt(s, t) { return conq(s).reduce(function (n, k) { return n + ca(s, k).f.filter(function (x) { return x.t === t; }).length; }, 0); }
  function tot(s, t) { return conq(s).reduce(function (n, k) { return n + flv(ca(s, k), t); }, 0); }
  function lord(s, k) { return rets(s).filter(function (m) { return m.kuni === +k; })[0]; }
  function plots(k) { return PLOT[q(k).ter] || 5; }
  function cap(s, k) { var c = ca(s, k); return 2000 + flv(c, 'drill') * 300 + vsum(c) * 60 + pol(s, 'jobi') * 300 + ownE(s, 'cap'); }
  function def(s, k) { var c = ca(s, k); return flv(c, 'tower') * 120 + flv(c, 'gunt') * 180 + c.d.filter(function (d) { return d.o && d.b === 1; }).length * 80 + pol(s, 'wall') * 60 + ownE(s, 'def') + guardDef(s, k); }
  function income(s, k) { // 城每月多出的收入
    var c = ca(s, k), g = 0, f = 0; c.d.forEach(function (d) { if (!d.o) return; var r = d.l && rk(man(s, d.l) || { rk: 0, mer: 0, id: '' }) >= 1 ? 0.7 : 1; g += (d.v * 7 + (d.b === 2 ? 15 : 0)) * r; f += (d.v * 7 + (d.b === 0 ? 10 : d.b === 3 ? 15 : 0)) * r; if (d.v >= 3) { g += 6; f += 6; } });
    g += flv(c, 'shop') * 25 + flv(c, 'mint') * 120; f += flv(c, 'canal') * 25 + flv(c, 'rice') * 35;
    if (c.up) { var u = upOf(k); g += { port: 40, gold: 60, silver: 50, mart: 45, south: 40 }[u] || 0; f += u === 'rice' ? 50 : 0; }
    g *= 1 + pol(s, 'raku') * 0.07 + ownE(s, 'gold'); f *= 1 + pol(s, 'canal') * 0.08 + ownE(s, 'food'); return { g: Math.round(g), f: Math.round(f) };
  }
  function upkeep(s) { var P = nb(s).pol, t = 0; Object.keys(P).forEach(function (p) { if (P[p]) t += POL[p][2][P[p] - 1]; }); return t + Object.keys(nb(s).env).length * 20; }
  function pres(s, f) { if (f != null && f !== -1) return 12 + lands(s, f) * 9; return Math.round(conq(s).length * 9 + ((s.flags.court || {}).r || 0) * 10 + (s.stats.名望 || 0) / 5 + Object.keys(nb(s).vas).length * 8); } // 威信
  function foodMax(s) { return 3000 + conq(s).length * 1000 + tot(s, 'rice') * 1500; }
  function labMax(s) { return 8 + conq(s).length * 2; }

  /* ---------- 工事與計略：逐日到期 ---------- */
  function speed(s, k) { var L = lord(s, k), p = L ? chr(L.id).政治 || 40 : ((s.abil || {}).政治 || 30); return (1.25 - p / 200) * (1 - pol(s, 'ryo') * 0.15); }
  function facCost(t, lv) { return { g: 60 + lv * 60 + (t === 'mint' ? 120 : 0), d: 20 + lv * 10 }; }
  function facWhy(s, k, t) { // 能不能蓋／增築
    var c = ca(s, k), x = c.f.filter(function (y) { return y.t === t; })[0], lv = x ? x.lv : 0, v = vsum(c);
    if (nb(s).task.some(function (y) { return y.t === 'fac' && y.k === k; })) return '城下正在施工'; if (lv >= FAC[t][2]) return '已是最高級'; if (!x && c.f.length >= plots(k)) return '區劃已滿'; if (lv >= 1 && v < lv * 2) return '要控制 ' + lv * 2 + ' 個集落';
    if (t === 'gunt' && !pol(s, 'gun')) return '要「砲術指南」'; if (t === 'stable' && !pol(s, 'horse') && !(c.up && upOf(k) === 'horse')) return '要馬牧場或「馬術指南」'; if (t === 'range' && !pol(s, 'gun') && !(c.up && upOf(k) === 'smith')) return '要鍛冶町或「砲術指南」'; if (t === 'mint' && !(c.up && /gold|silver/.test(upOf(k)))) return '要金山町或銀山町'; return '';
  }
  function settle(s) {
    if (!s || !s.flags.nb) return; var N = nb(s), now = absD(s);
    N.task.filter(function (t) { return t.due <= now; }).forEach(function (t) { N.task.splice(N.task.indexOf(t), 1); try { done(s, t); } catch (e) { console.error('nobu task', e); } });
    Object.keys(N.weak).forEach(function (k) { if (N.weak[k].t < now) delete N.weak[k]; });
  }
  function done(s, t) {
    var N = nb(s), W = t.who ? nm(t.who) : '普請奉行', c;
    if (t.t === 'fac') { if (!(s.flags.conq || {})[t.k]) return; c = ca(s, t.k); var x = c.f.filter(function (y) { return y.t === t.f; })[0]; if (x) x.lv++; else c.f.push(x = { t: t.f, lv: 1 }); if (t.who) merit(s, t.who, 20 + x.lv * 5); log('【普請】' + q(t.k).castle + '的' + FAC[t.f][0] + '完工（' + x.lv + ' 級）。'); return; }
    if (t.t === 'pol') { N.pol[t.p] = t.lv; merit(s, t.who, 40 + t.lv * 15); log('【政策】' + W + '頒行「' + polName(t.p) + '」' + t.lv + ' 級。'); toast('政策「' + polName(t.p) + '」開始施行'); return; }
    if (t.t === 'up') { if (!(s.flags.conq || {})[t.k]) return; ca(s, t.k).up = 1; if (t.who) merit(s, t.who, 40); log('【普請】' + q(t.k).n + '建成' + UP[upOf(t.k)][0] + '。'); toast(q(t.k).n + '建成' + UP[upOf(t.k)][0]); return; }
    if (t.t === 'plot') return plotDone(s, t, W);
  }

  /* ---------- 家臣具申 ---------- */
  var PLOTS = {
    hire: ['登用', '政治', 100, 1, 30, '請准我去請一位在野之士來投效'], pull: ['引拔', '智力', 180, 1, 45, '我與那邊的人有舊，可以勸他過來'], rumor: ['流言', '智力', 150, 1, 45, '在敵城散布流言，動搖守軍士氣'], riot: ['煽動', '智力', 160, 1, 30, '煽動敵領百姓鬧事，守軍會少兩成'],
    burn: ['燒討', '武力', 140, 1, 45, '夜裡燒掉敵城的糧倉'], wreck: ['破壞', '武力', 140, 1, 45, '派人鑿壞敵城石垣，攻城會輕鬆些'], calm: ['國眾懷柔', '魅力', 80, 1, 30, '帶些禮物去見國眾，先談談交情'], join: ['國眾取込', '魅力', 180, 1, 60, '時機成熟，讓國眾正式歸附']
  };
  function foesNear(s) { var D = dip(s), o = [], me = V7Kuni.myFac(s); K().kuni.forEach(function (x) { if (V7Kuni.owner(s, x.i) !== me && !(s.flags.conq || {})[x.i]) return; V7Kuni.neighbors(x.i).forEach(function (j) { var f = V7Kuni.owner(s, j); if (f !== -1 && f !== me && f != null && !(D.ally || {})[f] && o.indexOf(j) < 0) o.push(j); }); }); return o; }
  function odds(c, a, t) { return cl((window.V7San && V7San.has('軍師') ? 0.3 : 0.2) + (c[a] || 40) / 135 + (t === 'pull' ? -0.25 : t === 'join' ? 0.1 : 0), 0.15, 0.92); }
  function makeProp(s, m, not) {
    var c = chr(m.id), near = foesNear(s), kok = []; if (!c) return null; conq(s).forEach(function (k) { ca(s, k).d.forEach(function (d, j) { if (!d.o) kok.push([k, j, d.a]); }); });
    var L = Object.keys(PLOTS).filter(function (t) { return t !== not && (/rumor|riot|burn|wreck|pull/.test(t) ? near.length : /calm|join/.test(t) ? kok.some(function (x) { return t === 'join' ? x[2] >= 60 : x[2] < 100; }) : 1); }), w = L.map(function (t) { return Math.pow((c[PLOTS[t][1]] || 40) / 50, 3) * (t === 'hire' ? 0.6 : 1); }), r = Math.random() * w.reduce(function (a, b) { return a + b; }, 0), i = 0; while (i < L.length - 1 && (r -= w[i]) > 0) i++;
    var t = L[i], P = PLOTS[t], o = { who: m.id, t: t, g: Math.round(P[2] * (0.85 + Math.random() * 0.3)), l: P[3], d: P[4], p: odds(c, P[1], t), m: absM(s) };
    if (/calm|join/.test(t)) { var z = kok.filter(function (x) { return t === 'join' ? x[2] >= 60 : x[2] < 100; }); z = z[rnd(z.length)]; o.k = z[0]; o.j = z[1]; }
    else if (t !== 'hire') { o.k = near[rnd(near.length)]; if (t === 'pull') { var g = V7Kuni.garrison(s, o.k, 6).filter(function (x) { return !/^lord_/.test(x.id) && V7Kuni.lordOf(V7Kuni.owner(s, o.k)) !== x.id && V7Kuni.affil(x) === V7Kuni.owner(s, o.k); }); if (!g.length) return makeProp(s, m, 'pull'); o.c = g[rnd(g.length)].id; } else if (P[2] >= 140 && lands(s, V7Kuni.owner(s, o.k)) >= 4 && Math.random() < 0.3) { o.wide = 1; o.g *= 3; o.l = 4; o.p -= 0.05; } }
    return o;
  }
  function propTxt(s, p) { var P = PLOTS[p.t], a = p.k == null ? '' : /calm|join/.test(p.t) ? q(p.k).n + '・' + GUN[p.k][p.j] + '郡國眾' : p.wide ? fn(V7Kuni.owner(s, p.k)) + '全領' : q(p.k).n + '・' + q(p.k).castle; return '<b>' + (p.wide ? '廣域' : '') + P[0] + '</b>' + (a ? '　' + esc(a) : '') + (p.c ? '・' + esc(nm(p.c)) : ''); }
  function weaken(s, k, w) { var N = nb(s), o = N.weak[k] || {}; Object.keys(w).forEach(function (x) { o[x] = Math.max(o[x] || 0, w[x]); }); o.t = absD(s) + 120; N.weak[k] = o; }
  function plotDone(s, t, W) {
    var p = t.x, P = PLOTS[p.t], ok = Math.random() < p.p, N = nb(s), f = p.k != null ? V7Kuni.owner(s, p.k) : null, T = p.wide ? K().kuni.filter(function (x) { return V7Kuni.owner(s, x.i) === f; }).map(function (x) { return x.i; }) : [p.k], r = '';
    if (/rumor|riot|burn|wreck|pull/.test(p.t) && (f === -1 || f === V7Kuni.myFac(s))) { log('【具申】' + W + '回報：那裡已不是敵領，計畫作罷。'); return; }
    merit(s, t.who, ok ? 35 + p.g / 10 : 10);
    if (ok) {
      if (p.t === 'hire' || p.t === 'pull') { var L = rets(s), c = p.t === 'pull' ? chr(p.c) : G.data.characters.filter(function (x) { return !V7Kuni.taken(s, x.id) && V7Kuni.affil(x) == null && (x.world === '三國') === (q(conq(s)[0] || 0).land === 'cn'); }).sort(function () { return Math.random() - 0.5; })[0]; if (!c || V7Kuni.taken(s, c.id)) r = '可惜人已經去了別處。'; else if (L.length >= V7Retainers.cap(s)) r = c.name + '願意來，但家中已沒有空缺。'; else { L.push(fresh({ id: c.id, loy: 65, kuni: null })); r = c.name + '前來投效！'; } }
      else if (p.t === 'calm' || p.t === 'join') { var d = ca(s, p.k).d[p.j]; if (p.t === 'calm') { d.a = Math.min(100, d.a + 25); r = GUN[p.k][p.j] + '郡國眾交情 +25（' + d.a + '）' + (d.a >= 60 ? '，出征時願意派兵相助。' : '。'); } else { d.o = 1; r = GUN[p.k][p.j] + '郡國眾歸附，整個郡併入領內！'; } }
      else { T.forEach(function (k) { weaken(s, k, p.t === 'rumor' ? { mor: 20 } : p.t === 'riot' ? { cut: 0.2 } : p.t === 'burn' ? { food: 0.4 } : { wall: 20 }); }); r = { rumor: '守軍人心惶惶，士氣 −20', riot: '百姓鬧事，守軍 −20%', burn: '糧倉燒掉大半，存糧 −40%', wreck: '石垣鬆動，城牆 −20' }[p.t] + '（120 日內出兵有效）。'; }
    } else { r = '沒有成功。'; if (/rumor|riot|burn|wreck|pull/.test(p.t)) dip(s).rel[f] = cl((dip(s).rel[f] || 0) - 6, -100, 100); }
    log('【具申】' + W + '的' + P[0] + '：' + r); toast(W + '：' + r);
  }

  /* ---------- 威風：野戰大勝後，鄰近的人心跟著動 ---------- */
  function ifu(s, C, before, after, n) {
    var kill = 1 - after / Math.max(1, before), T = n >= 4 && kill > 0.55 ? 2 : n >= 3 && kill > 0.4 ? 1 : 0, f = C.foe, me = V7Kuni.myFac(s), t = [], N = nb(s); if (f < 0) return '';
    V7Kuni.neighbors(C.k).concat([C.k]).forEach(function (k) { if (V7Kuni.owner(s, k) !== f) return; weaken(s, k, { cut: [0.08, 0.14, 0.22][T], mor: [6, 12, 18][T] }); });
    t.push('鄰近的' + fn(f) + '守軍動搖'); if (T >= 1 && !V7Land.sub(s, C.k, 1) && Math.random() < 0.6) { V7Land.takeSub(s, C.k); t.push(q(C.k).sub + '開門歸順'); }
    if (T === 2 && me != null) { var L = V7Kuni.neighbors(C.k).filter(function (k) { return V7Kuni.owner(s, k) === f && V7Kuni.capital(s, f) !== k; }); if (L.length && Math.random() < 0.45) { var k = L[rnd(L.length)]; if (me === -1) { s.flags.conq[k] = 1; dom(s, k); } else { s.flags.facOv = s.flags.facOv || {}; s.flags.facOv[k] = me; } t.push(q(k).castle + '不戰而降，歸入' + (me === -1 ? '你的麾下' : '主家')); } if (!(s.flags.feats || {}).x) G.addFeat({ id: 'nb_ifu', name: '威風堂堂', path: '武士', summary: '一場大勝，鄰近的城池望風而動。' }); }
    conq(s).forEach(function (k) { ca(s, k).d.forEach(function (d) { if (!d.o) d.a = Math.min(100, d.a + 5 * (T + 1)); }); });
    var m = '威風「' + '小中大'[T] + '」：' + t.join('、') + '。'; log('【威風】' + m); toast('威風「' + '小中大'[T] + '」！'); return m;
  }
  /* 出征前套用：計略弱化、威信畏縮、國眾援兵 */
  function campaign(s, C) {
    var w = nb(s).weak[C.k], out = [], f = C.foe; if (C.role !== 'atk') return;
    if (w) { if (w.cut) { C.en.forEach(function (e) { e.sol = e.max = Math.round(e.sol * (1 - w.cut)); }); out.push('守軍 −' + Math.round(w.cut * 100) + '%'); } if (w.mor) { C.en.forEach(function (e) { e.mor = Math.max(40, e.mor - w.mor); }); out.push('士氣 −' + w.mor); } if (w.food) { C.ef = Math.ceil(C.ef * (1 - w.food)); out.push('存糧 −' + Math.round(w.food * 100) + '%'); } if (w.wall) { C.wall -= w.wall; out.push('城牆 −' + w.wall); } delete nb(s).weak[C.k]; }
    if (indep(s)) { var a = pres(s), b = pres(s, f); if (a > b * 1.4) { C.en.forEach(function (e) { e.mor = Math.max(40, e.mor - 8); }); out.push('懾於你的威信，士氣 −8'); } if (pol(s, 'kin')) { C.wall -= pol(s, 'kin') * 8; } if (ownE(s, 'mor')) C.en.forEach(function (e) { e.mor = Math.max(40, e.mor - ownE(s, 'mor')); }); var n = aid(s); if (n) { C.lent += n; out.push('國眾援兵 ' + n); } var jn = joinUp(s, C); if (jn) { C.lent += jn; out.push(C.jc.map(function (j) { return nm(j.who); }).join('、') + '軍團會攻 ' + jn + ' 人'); } }
    if (out.length) C.nb = out.join('、');
  }
  function aid(s) { return conq(s).reduce(function (t, k) { return t + ca(s, k).d.filter(function (d) { return !d.o && d.a >= 60; }).length * (120 + (ownE(s, 'kok') ? 120 : 0)); }, 0); }
  function eat(s) { return indep(s) ? cl(1 - pol(s, 'koni') * 0.06 - ownE(s, 'eat') - Math.min(3, conq(s).reduce(function (m, k) { return Math.max(m, flv(ca(s, k), 'cart')); }, 0)) * 0.06, 0.45, 1) : 1; }

  /* ---------- 領內問題 ---------- */
  var ISS = [
    ['水爭', '兩個村子為了一條水圳吵到城下，都帶著鋤頭來了。', [['親自調停（治安 +8）', 0, function (s, d) { d.o = Math.min(100, d.o + 8); }], ['出錢另開一條水路（60 貫，農業 +1）', 60, function (s, d) { d.a = Math.min(10, d.a + 1); }]]],
    ['盜賊窩', '山裡來了一夥盜賊，商人不敢走夜路。', [['派兵清剿（兵力 −60，治安 +12）', 0, function (s, d) { d.t = Math.max(100, d.t - 60); d.o = Math.min(100, d.o + 12); }], ['招安編入軍中（80 貫，兵力 +150）', 80, function (s, d, k) { d.t = Math.min(cap(s, k), d.t + 150); }]]],
    ['連日大雨', '河堤撐不了幾天了。', [['徵調人手搶修（勞力 −2）', 0, function (s) { nb(s).lab = Math.max(0, nb(s).lab - 2); }], ['先顧城下，放棄下游（農業 −1、治安 −6）', 0, function (s, d) { d.a = Math.max(1, d.a - 1); d.o = Math.max(5, d.o - 6); }]]],
    ['豪商求見', '一位外地豪商想在城下開店，但要你免他三年的稅。', [['答應（商業 +1，80 貫的稅沒了）', 80, function (s, d) { d.c = Math.min(10, d.c + 1); }], ['照規矩來（治安 +4）', 0, function (s, d) { d.o = Math.min(100, d.o + 4); }]]],
    ['國眾不滿', '國眾抱怨你的人越界砍柴，頭人親自上門討公道。', [['賠禮（50 貫，交情 +20）', 50, function (s, d, k) { ca(s, k).d.forEach(function (x) { if (!x.o) x.a = Math.min(100, x.a + 20); }); }], ['不理會（交情 −15）', 0, function (s, d, k) { ca(s, k).d.forEach(function (x) { if (!x.o) x.a = Math.max(0, x.a - 15); }); }]]]
  ];
  function addIss(s, o) { var N = nb(s); if (N.iss.length < 4) N.iss.push(o); }

  /* ---------- 每月結算 ---------- */
  var GOAL = { fac: ['建成 2 座城下設施', function (s) { return conq(s).reduce(function (t, k) { return t + ca(s, k).f.reduce(function (a, x) { return a + x.lv; }, 0); }, 0); }, 2], vil: ['多控制 3 個集落', function (s) { return conq(s).reduce(function (t, k) { return t + vsum(ca(s, k)); }, 0); }, 3], land: ['攻下 1 國', function (s) { return conq(s).length; }, 1], ret: ['多收 1 名家臣', function (s) { return rets(s).length; }, 1], pol: ['推行 1 級政策', function (s) { return Object.keys(nb(s).pol).reduce(function (t, p) { return t + nb(s).pol[p]; }, 0); }, 1] };
  function month(s) {
    var L = conq(s), D = dip(s), N; if (!L.length) { if (s.flags.nb) { s.flags.nb.pol = {}; s.flags.nb.env = {}; s.flags.nb.task = []; s.flags.nb.corps = []; } return; } N = nb(s); var g = 0, f = 0, A = V7Campaign.arms(s), M = absM(s), ind = indep(s);
    Object.keys(N.c).forEach(function (k) { if (L.indexOf(+k) < 0) delete N.c[k]; }); rets(s).forEach(fresh); rets(s).forEach(function (m) { if (m.dk && L.indexOf(+m.dk.split(':')[0]) < 0) m.dk = null; });
    N.task = N.task.filter(function (t) { return (!t.who || man(s, t.who)) && (t.t !== 'fac' && t.t !== 'up' || L.indexOf(t.k) >= 0); }); N.prop = N.prop.filter(function (p) { return M - p.m < 2 && man(s, p.who); }); N.iss = N.iss.filter(function (i) { return i.k == null || L.indexOf(i.k) >= 0; }); Object.keys(N.env).forEach(function (x) { if (!man(s, N.env[x]) || !lands(s, +x)) delete N.env[x]; });
    N.lab = Math.min(labMax(s), N.lab + 1 + Math.ceil(L.length / 2));
    L.forEach(function (k) {
      var c = ca(s, k), d = dom(s, k), I = income(s, k), co = N.corps.some(function (x) { return x.ks.indexOf(k) >= 0; }) ? 0.6 : 1, ld = lord(s, k), up = c.up && upOf(k); g += I.g * co; f += I.f * co;
      d.t = Math.min(cap(s, k), d.t + flv(c, 'drill') * 40 + pol(s, 'yu') * 30 + (up === 'spa' ? 60 : 0) + ownE(s, 'men')); d.o = Math.min(100, d.o + (up === 'temple' ? 2 : 0) + pol(s, 'tera') * 2 + ownE(s, 'ord'));
      A.horse += flv(c, 'stable') * 8 + (up === 'horse' ? 10 : 0); A.gun += flv(c, 'range') * 4 + (up === 'smith' ? 5 : 0);
      c.d.forEach(function (x, j) { if (!x.o) return; if (x.l && !man(s, x.l)) x.l = null; var m = x.l && man(s, x.l), h = m ? chr(m.id) : null, over = !h && ld && rk(ld) >= 3 && j <= rk(ld) - 2 ? chr(ld.id) : null, w = h || over; x.p += (w ? 10 + (w.政治 || 40) / 5 + (w.統御 || 40) / 10 : 5) + ownE(s, 'dev');
        if (x.p >= 100) { x.p = 0; if (x.v < 3) x.v++; else if (x.b == null) x.b = w ? ((w.武力 || 0) > (w.政治 || 0) ? 1 : (w.智力 || 0) > 75 ? 4 : 2 + rnd(2)) : rnd(4); if (w) merit(s, w.id, 12); }
        if (m) merit(s, m.id, 5 * (x.b === 4 ? 1.25 : 1) * (rk(m) === 0 ? 1 + pol(s, 'horo') * 0.15 : 1)); });
      if (ld) merit(s, ld.id, 8);
      if (ld && pol(s, 'seido') >= 1 && !N.task.some(function (t) { return t.t === 'fac' && t.k === k; }) && Math.random() < 0.5) { var P = { auto: Object.keys(FAC), def: ['tower', 'gunt'], atk: ['drill', 'stable', 'range'], mar: ['cart', 'rice'], eco: ['shop', 'mint', 'canal'] }[c.dir || 'auto'].filter(function (t) { return !facWhy(s, k, t); }); if (P.length) { var t = P[rnd(P.length)], x0 = c.f.filter(function (y) { return y.t === t; })[0]; N.task.push({ t: 'fac', k: k, f: t, who: ld.id, due: absD(s) + Math.round(facCost(t, x0 ? x0.lv : 0).d * speed(s, k) * 1.4) }); } }
      if (!c.up && vsum(c) >= 5 && !N.iss.some(function (i) { return i.t === 'up' && i.k === k; }) && !N.task.some(function (t) { return t.t === 'up' && t.k === k; })) addIss(s, { t: 'up', k: k });
    });
    f += pol(s, 'sea') * 60; g += pol(s, 'nan') * 50 + pol(s, 'gin') * 30; A.horse += pol(s, 'horse') * 8 + ownE(s, 'horse'); A.gun += pol(s, 'gun') * 4 + pol(s, 'gin') * 4 + ownE(s, 'gun');
    if (pol(s, 'horo')) rets(s).forEach(function (m) { if (rk(m) === 0) merit(s, m.id, 10 + pol(s, 'horo') * 10); }); if (ownE(s, 'loy')) rets(s).forEach(function (m) { m.loy = Math.min(100, m.loy + 1); });
    var pay = L.reduce(function (t, k) { return t + Math.round(Math.max(0, dom(s, k).t - 500) / 50); }, 0); g = Math.round(g) - pay; var u = upkeep(s), fm = foodMax(s); if (s.gold + g < u) { N.pol = {}; N.env = {}; log('【政策】金庫見底，所有政策與取次都停擺了！'); toast('金庫見底，政策全部中止'); u = 0; } s.gold += g - u; s.flags.food = Math.round((s.flags.food == null ? 100 : s.flags.food) + f); if (s.flags.food > fm) s.flags.food = fm; log('【領國】郡與城下進帳 ' + g + ' 貫' + (pay ? '（已扣兵餉 ' + pay + '）' : '') + '、兵糧 ' + Math.round(f) + (u ? '；政策與取次支出 ' + u + ' 貫' : '') + '。');
    if (N.iss.length < 3 && Math.random() < 0.35) { var i = rnd(ISS.length); addIss(s, { t: i, k: L[rnd(L.length)] }); }
    fill(s);
    /* 論功行賞 */ if (s.month % 3 === 0) review(s);
    /* 取次與信用 */ Object.keys(N.env).forEach(function (x) { var c = chr(N.env[x]), r = D.rel[x] || 0, a = pres(s), b = pres(s, +x), v = (4 + (c.外交 || 40) / 14 + (c.政治 || 40) / 25) * (r >= 30 ? 1.2 : r < -20 ? 0.7 : 1) * (a > b ? 1.25 : 0.9); N.cr[x] = Math.min(100, Math.round((N.cr[x] || 0) + v)); D.rel[x] = cl(r + 2, -100, 100); merit(s, c.id, 8); });
    /* 同盟期限、臣從 */ Object.keys(D.ally || {}).forEach(function (x) { if (N.vas[x]) { var n = lands(s, +x); if (!n) { delete N.vas[x]; delete D.ally[x]; return; } s.gold += n * 30; return; } if (!N.at[x]) N.at[x] = M + 12; if (N.at[x] - M === 1) { log('【外交】與' + fn(+x) + '的同盟下個月到期。'); toast('與' + fn(+x) + '的同盟快到期了'); } if (N.at[x] <= M) { delete D.ally[x]; delete N.at[x]; (s.flags.truce = s.flags.truce || {})[x] = M + 3; log('【外交】與' + fn(+x) + '的同盟期滿，雙方停戰三個月。'); } }); Object.keys(N.at).forEach(function (x) { if (!D.ally[x]) delete N.at[x]; });
    if (ind && Math.random() < 0.08) { var F = K().fac.map(function (x, i) { return i; }).filter(function (i) { return !K().fac[i].hide && lands(s, i) && !D.ally[i] && (D.rel[i] || 0) > 5 && q(V7Kuni.capital(s, i)).land === q(L[0]).land; }); if (F.length) addIss(s, { t: 'ally', f: F[rnd(F.length)], m: M }); }
    /* 軍團 */ if (ind) N.corps = N.corps.filter(function (c) { c.ks = c.ks.filter(function (k) { return L.indexOf(k) >= 0; }); var m = man(s, c.who); return m && c.ks.length && rk(m) >= 4; }), N.corps.forEach(function (c) { corpsTurn(s, c); }); else N.corps = [];
    /* 勢力目標 */ if (N.goal) { var Q = GOAL[N.goal.t]; if (Q[1](s) >= N.goal.n) { s.gold += 150; N.lab = Math.min(labMax(s), N.lab + 3); s.stats.名望 = Math.min(100, s.stats.名望 + 1); rets(s).forEach(function (m) { merit(s, m.id, 10); }); log('【勢力目標】達成「' + Q[0] + '」：150 貫、勞力 +3、名望 +1。'); toast('勢力目標達成！'); N.goal = null; } else if (M > N.goal.due) N.goal = null; } if (!N.goal) { var ks = Object.keys(GOAL).filter(function (t) { return ind || t !== 'pol' && t !== 'land'; }), t = ks[rnd(ks.length)]; N.goal = { t: t, n: GOAL[t][1](s) + GOAL[t][2], due: M + 6 }; }
  }
  function fill(s) { var N = nb(s), free = rets(s).filter(function (m) { return !busy(s, m.id) && !N.prop.some(function (p) { return p.who === m.id; }); }).sort(function () { return Math.random() - 0.5; }), p; while (N.prop.length < 3 && free.length) { p = makeProp(s, free.pop()); if (p) N.prop.push(p); } }
  function review(s) {
    var U = [], B = [], N = nb(s); rets(s).forEach(function (m) { fresh(m); var r = m.rk; while (m.rk < 5 && m.mer >= RT[m.rk + 1]) m.rk++; if (m.rk > r) { m.loy = Math.min(100, m.loy + 10); U.push(nm(m.id) + '升為' + rkName(m)); if (m.dk && m.rk >= 1 && r === 0) U[U.length - 1] += '（代官轉為領主）'; } else if (m.mer - (m.m0 || 0) >= 60) { B.push(nm(m.id)); m.want = 1; } m.m0 = m.mer; });
    var t = '【論功行賞】' + (U.length ? U.join('、') + '。' : '本季無人升遷。') + (B.length ? B.join('、') + '立了功，正等著恩賞。' : ''); log(t); N.rev = t; if (U.length) toast(U[0] + (U.length > 1 ? '等 ' + U.length + ' 人' : ''));
  }
  /* 軍團聯合作戰：join 會攻（跟我一起打）、dual 夾擊（兩軍團合打一城）、feint 牽制（拖住敵軍）、guard 馳援（守鄰城） */
  var CM = { atk: ['攻略敵城', '自己挑目標出兵'], join: ['會攻', '你出兵打軍團鄰近的城時，軍團撥一半兵力會合'], dual: ['夾擊', '與另一個同樣選夾擊的軍團合兵，攻打兩邊都接壤的敵城'], feint: ['牽制', '每月騷擾鄰近敵城，守軍 −15%、士氣 −8，自己折損少量兵力'], guard: ['馳援', '不出擊，軍團與鄰近領國的防衛力提高'], hold: ['守住領地', '只顧經營'] };
  function spare(s, c) { return c.ks.reduce(function (t, a) { return t + Math.max(0, dom(s, a).t - 200); }, 0); }
  function drain(s, c, m) { c.ks.forEach(function (a) { var d = dom(s, a); d.t = Math.round(200 + Math.max(0, d.t - 200) * m); if (d.t < 0) d.t = 0; }); }
  function reach(s, c) { var D = dip(s), T = []; c.ks.forEach(function (a) { V7Kuni.neighbors(a).forEach(function (b) { var f = V7Kuni.owner(s, b); if (f >= 0 && !D.ally[f] && !(((s.flags.truce || {})[f] || 0) > absM(s)) && T.indexOf(b) < 0) T.push(b); }); }); return T; }
  function guardDef(s, k) { var N = s.flags.nb, t = 0; if (!N || !N.corps) return 0; N.corps.forEach(function (c) { if (c.mode === 'guard' && (c.ks.indexOf(k) >= 0 || c.ks.some(function (a) { return V7Kuni.neighbors(a).indexOf(k) >= 0; }))) t += Math.round(spare(s, c) * 0.25); }); return Math.min(900, t); }
  function joinUp(s, C) { var t = 0; C.jc = []; nb(s).corps.forEach(function (c, i) { if (c.mode !== 'join' || !c.ks.some(function (a) { return V7Kuni.neighbors(a).indexOf(C.k) >= 0; })) return; var n = Math.floor(spare(s, c) * 0.5 / 50) * 50; if (n < 100) return; t += n; C.jc.push({ who: c.who, n: n }); }); return t; }
  function sent(s, C) { (C.jc || []).forEach(function (j) { var c = nb(s).corps.filter(function (x) { return x.who === j.who; })[0]; if (!c) return; drain(s, c, 0.72); merit(s, c.who, 25); log('【會攻】' + nm(c.who) + '軍團 ' + j.n + ' 人與你會合。'); }); C.jc = null; }
  function feint(s, c) {
    var T = reach(s, c), w = chr(c.who); if (c.tgt != null && T.indexOf(c.tgt) >= 0) T = [c.tgt]; if (!T.length || spare(s, c) < 300) return; var k = T[rnd(T.length)], g = (w.智力 || 50) + (w.統御 || 50); drain(s, c, 0.95);
    if (Math.random() < 0.45 + g / 400) { weaken(s, k, { cut: 0.15, mor: 8 }); merit(s, c.who, 12); log('【牽制】' + w.name + '軍團在' + q(k).n + '邊境日夜鼓譟，' + fn(V7Kuni.owner(s, k)) + '守軍疲於奔命。'); } else log('【牽制】' + w.name + '軍團的佯攻被' + q(k).n + '守軍識破。');
  }
  function dual(s, c) {
    var o = nb(s).corps.filter(function (x) { return x !== c && x.mode === 'dual' && !((x.rest || 0) > absM(s)); })[0]; if (!o || (c.rest || 0) > absM(s)) return; var A = reach(s, c), T = reach(s, o).filter(function (k) { return A.indexOf(k) >= 0; }); if (c.tgt != null && T.indexOf(c.tgt) >= 0) T = [c.tgt]; if (!T.length || Math.random() > 0.5) return;
    var men = spare(s, c) + spare(s, o); if (men < 1000) return; T.sort(function (a, b) { return lands(s, V7Kuni.owner(s, a)) - lands(s, V7Kuni.owner(s, b)); }); strike(s, c, T[0], men, 0.1, o);
  }
  function corpsTurn(s, c) {
    if (c.mode === 'feint') return feint(s, c); if (c.mode === 'dual') return dual(s, c); if (c.mode !== 'atk' || (c.rest || 0) > absM(s) || Math.random() > 0.35) return;
    var T = reach(s, c); if (c.tgt != null && T.indexOf(c.tgt) >= 0) T = [c.tgt]; if (!T.length) return; var men = spare(s, c); if (men < 700) return; strike(s, c, T[rnd(T.length)], men, 0, null);
  }
  function strike(s, c, k, men, plus, o) {
    var D = dip(s), w = chr(c.who), p, who = w.name + (o ? '、' + nm(o.who) + '兩' : ''), f = V7Kuni.owner(s, k), W = nb(s).weak[k] || {}, en = (700 + lands(s, f) * 90) * (1 - (W.cut || 0));

    p = cl(0.24 + (men - en) / 5000 + ((w.統御 || 50) - 70) / 200 + (V7Land.sub(s, k) ? 0.12 : 0) + (W.mor || 0) / 100 + plus, 0.08, 0.85);
    var ok = Math.random() < p; [c, o].forEach(function (x) { if (!x) return; x.rest = absM(s) + 3; drain(s, x, ok ? 0.75 : 0.6); if (x === o) merit(s, x.who, ok ? 60 : 10); }); D.rel[f] = cl((D.rel[f] || 0) - 15, -100, 100); if ((D.rel[f] || 0) >= -20) D.infamy += 2;
    if (ok) { s.flags.conq[k] = 1; dom(s, k); ca(s, k); if (c.ks.length < 5) c.ks.push(k); merit(s, c.who, 90); log('【' + (o ? '夾擊' : '軍團') + '】' + who + '軍團攻下' + fn(f) + '的' + q(k).n + '・' + q(k).castle + '！'); toast(w.name + '軍團攻下' + q(k).castle); } else { merit(s, c.who, 15); log('【' + (o ? '夾擊' : '軍團') + '】' + who + '軍團攻打' + q(k).castle + '，沒能拿下。'); }
  }

  /* ---------- 指令 ---------- */
  function act(f, days) { var r; try { r = G.runSystem(f, 0); } catch (e) { r = { message: e.message }; } msg = r && r.message || ''; if (r && r.ok && days) G.advanceDays(days); R(); }
  function ok(t) { return { ok: true, message: t }; } function no(t) { return { ok: false, message: t }; }
  function vacate(s, m, why) { var lk = m.kuni != null ? pol(s, 'seido') < 3 : m.dk && rk(m) >= 1 ? pol(s, 'seido') < 2 : false; if (m.dk) { var a = m.dk.split(':'), c = ca(s, +a[0]); if (c.d[a[1]].l === m.id) c.d[a[1]].l = null; m.dk = null; } if (lk) m.loy = Math.max(0, m.loy - 15); return lk ? nm(m.id) + '失去封地，忠誠 −15。' : ''; }
  var ACT = {
    dl: function (s, a, v) { // 封郡
      var k = +a[0], j = +a[1], c = ca(s, k), d = c.d[j], t = ''; if (d.l && man(s, d.l)) t += vacate(s, man(s, d.l)); d.l = null; if (!v) return ok(t || '收回直轄。'); var m = man(s, v); fresh(m); if (m.kuni != null && m.kuni !== k) return no(nm(v) + '已是別城城主。'); if (m.dk) t += vacate(s, m);
      if (m.kuni == null) m.dk = k + ':' + j; d.l = v; return ok(t + (rk(m) >= 1 ? '把' + GUN[k][j] + '郡封給' + nm(v) + '。忠誠 +5。' : nm(v) + '出任' + GUN[k][j] + '郡代官。') + ((m.loy = Math.min(100, m.loy + (rk(m) >= 1 ? 5 : 1))) ? '' : '')); },
    lord: function (s, a, v) { var k = +a[0], o = lord(s, k), t = ''; if (o && o.id !== v) { t += vacate(s, o); o.kuni = null; } if (v) { var m = man(s, v); if (rk(m) < 2) return no('城主要侍大將以上。'); if (m.dk) t += vacate(s, m); if (m.kuni != null && m.kuni !== k) t += vacate(s, m); m.kuni = k; if (!o || o.id !== v) m.loy = Math.min(100, m.loy + 8); t += nm(v) + '就任' + q(k).castle + '城主，忠誠 +8。'; } V7Retainers.sync(s); return ok(t || '城主之位空出來了。'); },
    fac: function (s, a) { var k = +a[0], t = a[1], w = facWhy(s, k, t), c = ca(s, k), x = c.f.filter(function (y) { return y.t === t; })[0], C = facCost(t, x ? x.lv : 0), l = pol(s, 'ryo') ? 0 : 1, ld = lord(s, k); if (w) return no(w); if (s.gold < C.g) return no('要 ' + C.g + ' 貫。'); if (nb(s).lab < l) return no('勞力不足。'); s.gold -= C.g; nb(s).lab -= l; var d = Math.round(C.d * speed(s, k)); nb(s).task.push({ t: 'fac', k: k, f: t, who: ld ? ld.id : null, due: absD(s) + d }); return ok(FAC[t][0] + '動工，約 ' + d + ' 日完成（−' + C.g + ' 貫）。'); },
    rmf: function (s, a) { var c = ca(s, +a[0]); c.f.splice(+a[1], 1); return ok('拆除完畢，空出一塊區劃。'); },
    dir: function (s, a, v) { ca(s, +a[0]).dir = v; return ok('城下方針已改。'); },
    pol: function (s, a) { var p = a[0], P = POL[p], lv = pol(s, p) + 1, w = polWhy(s, p), who = steward(s); if (w) return no(w); var d = Math.max(10, 40 - Math.round((chr(who.id).政治 || 40) / 3)); nb(s).task.push({ t: 'pol', p: p, lv: lv, who: who.id, due: absD(s) + d }); return ok(nm(who.id) + '著手推行「' + polName(p) + '」' + lv + ' 級，約 ' + d + ' 日生效，每月 ' + P[2][lv - 1] + ' 貫。'); },
    polx: function (s, a) { var P = nb(s).pol; P[a[0]]--; if (P[a[0]] <= 0) delete P[a[0]]; return ok('「' + polName(a[0]) + '」降了一級。'); },
    ok: function (s, a) { var N = nb(s), p = N.prop[+a[0]]; if (!p) return no(''); if (s.gold < p.g) return no('要 ' + p.g + ' 貫。'); if (N.lab < p.l) return no('勞力不足。'); if (busy(s, p.who)) return no(nm(p.who) + '正忙著別的差事。'); s.gold -= p.g; N.lab -= p.l; N.prop.splice(+a[0], 1); N.task.push({ t: 'plot', x: p, who: p.who, due: absD(s) + p.d }); var m = man(s, p.who); m.loy = Math.min(100, m.loy + 3); return ok('「遵命！」' + nm(p.who) + '領命而去，' + p.d + ' 日後回報。'); },
    alt: function (s, a) { var N = nb(s), p = N.prop[+a[0]], L = rets(s).filter(function (m) { return m.id !== p.who && !busy(s, m.id) && !N.prop.some(function (x) { return x.who === m.id; }); }); if (!L.length) return no('沒有別人能提代案。'); var m = L[rnd(L.length)], c = chr(m.id); N.prop[+a[0]] = Object.assign({}, p, { who: m.id, g: Math.round(p.g * 0.7), p: cl(odds(c, PLOTS[p.t][1], p.t) - 0.08, 0.1, 0.9), alt: 1 }); return ok(c.name + '：「不必花那麼多錢，我有別的辦法。」'); },
    nope: function (s, a) { nb(s).prop.splice(+a[0], 1); return ok('這個提案先擱下。'); },
    iss: function (s, a) { var N = nb(s), i = N.iss[+a[0]], n = +a[1]; if (!i) return no(''); if (i.t === 'up') { if (n === 1) { N.iss.splice(+a[0], 1); return ok('先不急。'); } if (s.gold < 200 || N.lab < 3) return no('要 200 貫與勞力 3。'); s.gold -= 200; N.lab -= 3; var ld = lord(s, i.k); N.iss.splice(+a[0], 1); N.task.push({ t: 'up', k: i.k, who: ld ? ld.id : null, due: absD(s) + 60 }); return ok(UP[upOf(i.k)][0] + '動工，60 日後完成。'); }
      if (i.t === 'ally') { N.iss.splice(+a[0], 1); if (n === 0) { dip(s).ally[i.f] = 1; N.at[i.f] = absM(s) + 12; dip(s).rel[i.f] = cl((dip(s).rel[i.f] || 0) + 15, -100, 100); return ok('與' + fn(i.f) + '結盟十二個月。'); } dip(s).rel[i.f] = cl((dip(s).rel[i.f] || 0) - 10, -100, 100); return ok('婉拒了。關係 −10。'); }
      var O = ISS[i.t][2][n], d = dom(s, i.k); if (n === 2) { var l = lord(s, i.k); N.iss.splice(+a[0], 1); merit(s, l.id, 20); if (Math.random() < 0.4 + (chr(l.id).政治 || 40) / 200) { ISS[i.t][2][0][2](s, d, i.k); return ok(nm(l.id) + '把事情辦妥了。'); } d.o = Math.max(5, d.o - 4); return ok(nm(l.id) + '沒處理好，治安 −4。'); } if (s.gold < O[1]) return no('要 ' + O[1] + ' 貫。'); s.gold -= O[1]; O[2](s, d, i.k); N.iss.splice(+a[0], 1); return ok('處理完畢：' + O[0] + '。'); },
    env: function (s, a, v) { var f = a[0], N = nb(s); if (!v) { delete N.env[f]; return ok('撤回取次。'); } if (busy(s, v)) return no(nm(v) + '正忙著別的差事。'); if (rk(man(s, v)) < 2) return no('取次要侍大將以上。'); N.env[f] = v; return ok(nm(v) + '出任對' + fn(+f) + '的取次，每月 20 貫。'); },
    neg: function (s, a) { return negotiate(s, a[0], +a[1]); },
    mk: function (s, a, v) { var N = nb(s), m = man(s, v); if (!m) return no('要家老以上的城主。'); var k = m.kuni, ks = [k], L = conq(s), seat = s.flags.seat != null ? s.flags.seat : L[0]; V7Kuni.neighbors(k).forEach(function (x) { if (L.indexOf(x) >= 0 && x !== seat && ks.length < 4 && !N.corps.some(function (c) { return c.ks.indexOf(x) >= 0; })) ks.push(x); }); N.corps.push({ who: v, ks: ks, mode: 'atk', tgt: null }); return ok(nm(v) + '出任軍團長，轄 ' + ks.map(function (x) { return q(x).n; }).join('、') + '。'); },
    mode: function (s, a, v) { nb(s).corps[+a[0]].mode = v; return ok('軍團方針已改。'); }, tgt: function (s, a, v) { nb(s).corps[+a[0]].tgt = v === '' ? null : +v; return ok('攻略目標已定。'); }, rmc: function (s, a) { nb(s).corps.splice(+a[0], 1); return ok('軍團解散，領地收回直轄。'); },
    gift: function (s, a) { var m = man(s, a[0]); if (s.gold < 60) return no('要 60 貫。'); s.gold -= 60; m.loy = Math.min(100, m.loy + 18); m.want = 0; return ok(nm(m.id) + '叩首領賞，忠誠 +18。'); }
  };
  function steward(s) { return rets(s).filter(function (m) { return rk(m) >= 3 && !busy(s, m.id); }).sort(function (a, b) { return (chr(b.id).政治 || 0) - (chr(a.id).政治 || 0); })[0]; }
  function polWhy(s, p) { var P = POL[p], lv = pol(s, p); if (!indep(s)) return '要獨立當家才能定政策'; if (lv >= P[1]) return '已是最高級'; if (nb(s).task.some(function (t) { return t.t === 'pol' && t.p === p; })) return '推行中'; if (pres(s) < P[3] + lv * 15) return '威信要 ' + (P[3] + lv * 15); if (P[5] && P[5](s)) return P[5](s); if (!steward(s)) return '要有空閒的部將以上家臣當奉行'; if (s.gold < P[2][lv] * 2) return '金庫要 ' + P[2][lv] * 2 + ' 貫以上'; return ''; }
  var NEG = { ally: ['結盟 12 個月', 40], wed: ['聯姻同盟 36 個月', 75], truce: ['停戰 6 個月', 20], joint: ['請盟友出兵', 30], med: ['請盟友仲介停戰', 35], vas: ['勸對方臣從', 60], absorb: ['吸收為家臣團', 100] };
  function negWhy(s, t, f) { var N = nb(s), D = dip(s), c = N.cr[f] || 0, al = D.ally[f], a = pres(s), b = pres(s, f); if (c < NEG[t][1]) return '信用要 ' + NEG[t][1]; if (/^(joint|med)$/.test(t) && !al) return '要先結盟'; if (t === 'vas') return N.vas[f] ? '已臣從' : a < b * 2 ? '威信要到對方的兩倍（' + Math.round(b * 2) + '）' : lands(s, f) > conq(s).length ? '對方領國比你多' : ''; if (t === 'absorb') return N.vas[f] ? '' : '要先臣從'; if (N.vas[f]) return '已臣從'; if (t === 'truce' && al) return '已是盟友'; if (t === 'joint' && !raidT(s, f)) return '對方鄰近沒有你的敵人'; if (t === 'med' && !medT(s, f)) return '沒有需要停戰的對手'; return ''; }
  function raidT(s, f) { var me = V7Kuni.myFac(s), D = dip(s), r = null; K().kuni.forEach(function (x) { if (V7Kuni.owner(s, x.i) !== f) return; V7Kuni.neighbors(x.i).forEach(function (b) { var o = V7Kuni.owner(s, b); if (o >= 0 && o !== f && o !== me && !D.ally[o] && (!r || (D.rel[o] || 0) < (D.rel[r[2]] || 0))) r = [x.i, b, o]; }); }); return r; }
  function medT(s, f) { var D = dip(s), L = foesNear(s).map(function (k) { return V7Kuni.owner(s, k); }).filter(function (o) { return o >= 0 && o !== f && !(((s.flags.truce || {})[o] || 0) > absM(s)) && pres(s, o) < pres(s, f) * 1.6; }).sort(function (a, b) { return (D.rel[a] || 0) - (D.rel[b] || 0); }); return L.length ? { f: L[0] } : null; }
  function negotiate(s, t, f) {
    var w = negWhy(s, t, f), N = nb(s), D = dip(s), M = absM(s); if (w) return no(w); N.cr[f] -= NEG[t][1]; if (N.env[f]) merit(s, N.env[f], 30);
    if (t === 'ally' || t === 'wed') { D.ally[f] = 1; N.at[f] = Math.max(M, N.at[f] || 0) + (t === 'wed' ? 36 : 12); D.rel[f] = cl((D.rel[f] || 0) + (t === 'wed' ? 40 : 20), -100, 100); return ok('與' + fn(f) + (t === 'wed' ? '結為姻親' : '締結同盟') + '，到期前雙方互不侵犯，出征時可請援軍。'); }
    if (t === 'truce') { (s.flags.truce = s.flags.truce || {})[f] = M + 6; return ok('與' + fn(f) + '停戰六個月。'); }
    if (t === 'joint') { var r = raidT(s, f), x = V7Roads._dbg.raise(s, f, r[0], r[1]); if (!x) { N.cr[f] += 30; return no('各路軍隊都在路上，這次談不成。'); } x.help = (x.help || 0) + 0.12; return ok(fn(f) + '答應出兵，從' + q(r[0]).n + '攻向' + fn(r[2]) + '的' + q(r[1]).n + '。'); }
    if (t === 'med') { var m = medT(s, f); (s.flags.truce = s.flags.truce || {})[m.f] = M + 6; return ok(fn(f) + '出面仲介，' + fn(m.f) + '答應停戰六個月。'); }
    if (t === 'vas') { N.vas[f] = 1; D.ally[f] = 1; D.rel[f] = 60; delete N.at[f]; return ok(fn(f) + '向你低頭臣從，每月按領國納貢。'); }
    var n = 0; K().kuni.forEach(function (x) { if (V7Kuni.owner(s, x.i) === f) { s.flags.conq[x.i] = 1; dom(s, x.i); n++; } }); delete N.vas[f]; delete D.ally[f]; delete N.env[f]; return ok(fn(f) + '解散家名，' + n + ' 國併入你的版圖！');
  }

  /* ---------- 畫面 ---------- */
  function btn(a, t, why, cls) { return '<button data-nb="' + a + '"' + (why ? ' disabled title="' + esc(why) + '"' : '') + ' class="' + (cls || '') + '">' + t + '</button>'; }
  function pick(a, L, cur, zero) { return '<select data-nbs="' + a + '"><option value="">' + zero + '</option>' + L.map(function (m) { return '<option value="' + m[0] + '"' + (m[0] === cur ? ' selected' : '') + '>' + esc(m[1]) + '</option>'; }).join('') + '</select>'; }
  function face(id) { var u = V7Axis.face(id); return u ? '<img class="nb-fc" src="' + u + '" alt="">' : '<span class="nb-fc">' + esc(nm(id).slice(0, 1)) + '</span>'; }
  function left(s, t) { return Math.max(0, t.due - absD(s)) + ' 日'; }
  var TAB = [['castle', '城與郡'], ['town', '城下設施'], ['pol', '政策'], ['prop', '具申'], ['iss', '領內問題'], ['men', '家臣團'], ['dip', '取次外交'], ['corps', '軍團']];
  var V = {
    castle: function (s, k) { var c = ca(s, k), d = dom(s, k), I = income(s, k), L = lord(s, k), M = rets(s), U = UP[upOf(k)];
      return '<div class="nb-sc" style="background-image:linear-gradient(90deg,rgba(255,252,240,.94) 45%,rgba(255,252,240,.35)),url(../assets/art2/town/town_day_long' + (q(k).land === 'cn' ? '_cn' : '') + '.webp)"><b class="nb-t">' + esc(q(k).n + '・' + q(k).castle) + '</b><br>農業 ' + d.a + '　商業 ' + d.c + '　治安 ' + d.o + '<br>兵力 <b>' + d.t + '</b>／' + cap(s, k) + '　防衛力 <b>' + V7Naisei.power(s, k) + '</b><br>郡與城下每月 <b>' + I.g + '</b> 貫、兵糧 <b>' + I.f + '</b>（另有基本年貢 ' + (d.a + d.c) * 10 + ' 貫）<br>城主 ' + (L ? face(L.id) : '') + pick('lord|' + k, M.filter(function (m) { return rk(m) >= 2; }).map(function (m) { return [m.id, nm(m.id) + '（' + rkName(m) + '・政' + (chr(m.id).政治 || 0) + '・統' + (chr(m.id).統御 || 0) + '）' + (m.kuni != null && m.kuni !== k ? ' 現' + q(m.kuni).n : '')]; }), L && L.id, '（未任命，要侍大將以上）') + '</div>' +
        '<div class="nb-g">' + c.d.map(function (x, j) { var who = x.l && man(s, x.l); return '<div class="nb-c' + (x.o ? '' : ' kok') + '"><b>' + GUN[k][j] + (q(k).land === 'cn' ? '' : '郡') + '</b>' + (x.o ? '　' + ['□□□', '🏠□□', '🏠🏠□', '🏠🏠🏠'][x.v] + (x.b != null ? '　' + DEV[x.b][0] : '') + '<div class="ax-pg"><i style="width:' + Math.min(100, x.p) + '%"></i></div><small>' + (x.v < 3 ? '控制集落' : x.b == null ? '開發地施工' : '已開發完成：' + DEV[x.b][1]) + (who ? '' : '（沒人管，進展很慢）') + '</small><br>' + (who ? face(x.l) : '') + pick('dl|' + k + '|' + j, M.filter(function (m) { return (m.kuni == null || m.kuni === k && rk(m) >= 3) && (!m.dk || m.id === x.l) && !busy(s, m.id); }).map(function (m) { return [m.id, nm(m.id) + '（' + rkName(m) + '・政' + (chr(m.id).政治 || 0) + '）']; }), x.l, '（直轄，未派人）') : '　<span style="color:#a33">國眾</span><br>交情 ' + x.a + '<div class="ax-pg"><i style="width:' + x.a + '%"></i></div><small>' + (x.a >= 60 ? '出征時會派兵 120。可由家臣具申「國眾取込」併入。' : '交情 60 以上才肯出兵相助。由家臣具申「國眾懷柔」拉攏。') + '</small>') + '</div>'; }).join('') + '<div class="nb-c"><b>上位集落</b><br><span style="font-size:24px">' + U[1] + '</span> ' + U[0] + (c.up ? '　<b style="color:#0f7a5a">已建成</b>' : '') + '<br><small>' + U[2] + '</small>' + (c.up ? '' : '<br><small>控制 5 個集落後（現 ' + vsum(c) + '），會在「領內問題」提出興建。</small>') + '</div></div>'; },
    town: function (s, k) { var c = ca(s, k), n = plots(k), T = nb(s).task.filter(function (t) { return t.t === 'fac' && t.k === k; })[0], h = '<p>' + esc(q(k).castle) + '是' + q(k).ter + '的城，有 <b>' + n + '</b> 塊區劃。' + (T ? '　施工中：<b>' + FAC[T.f][0] + '</b>，剩 ' + left(s, T) : '') + '</p><div class="nb-town" style="background-image:url(../assets/art2/town/town_day_long' + (q(k).land === 'cn' ? '_cn' : '') + '.webp)">';
      for (var i = 0; i < n; i++) { var f = c.f[i], w = !f && T && i === c.f.length && !c.f.some(function (y) { return y.t === T.f; }); h += '<div class="nb-pl' + (f ? '' : ' e') + '">' + (f ? '<span>' + FAC[f.t][1] + '</span><b>' + FAC[f.t][0] + '</b><small>' + f.lv + ' 級</small>' + btn('rmf|' + k + '|' + i, '拆', '', 'x') : w ? '<span>🔨</span><b>施工中</b>' : '<span>＋</span><small>空地</small>') + '</div>'; }
      h += '</div><div class="nb-g">' + Object.keys(FAC).map(function (t) { var x = c.f.filter(function (y) { return y.t === t; })[0], lv = x ? x.lv : 0, w = facWhy(s, k, t), C = facCost(t, lv); return '<div class="nb-c"><b>' + FAC[t][1] + ' ' + FAC[t][0] + '</b>' + (lv ? '　' + lv + ' 級' : '') + '<br><small>' + FAC[t][3] + '</small><br>' + btn('fac|' + k + '|' + t, (lv ? '增築' : '興建') + '（' + C.g + ' 貫、約 ' + Math.round(C.d * speed(s, k)) + ' 日）', w || (s.gold < C.g ? '錢不夠' : '')) + (w ? '<br><small style="color:#a33">' + w + '</small>' : '') + '</div>'; }).join('') + '</div>';
      if (pol(s, 'seido') && lord(s, k)) h += '<p>城下方針（城主自動興建，不花錢但較慢）：<select data-nbs="dir|' + k + '">' + [['auto', '交給城主'], ['def', '防衛：櫓'], ['atk', '攻擊：練兵場'], ['mar', '進軍：荷馱、米問屋'], ['eco', '內政：商人町']].map(function (o) { return '<option value="' + o[0] + '"' + (c.dir === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></p>'; return h; },
    pol: function (s) { var w = steward(s); return '<p>威信 <b>' + pres(s) + '</b>（領國、官位、名望、臣從的勢力）　每月支出 <b>' + upkeep(s) + '</b> 貫　奉行：' + (w ? '<b>' + esc(nm(w.id)) + '</b>（政 ' + (chr(w.id).政治 || 0) + '）' : '沒有空閒的部將') + '<br><small>金庫見底時，所有政策會一次中止。</small></p><div class="nb-g">' + ['own'].concat(Object.keys(POL).filter(function (p) { return p !== 'own'; })).map(function (p) { var P = POL[p], lv = pol(s, p), y = polWhy(s, p); return '<div class="nb-c' + (lv ? ' on' : '') + '"><b>' + polName(p) + '</b>' + (p === 'own' ? '（家風）' : '') + '　' + '★'.repeat(lv) + '☆'.repeat(P[1] - lv) + '<br><small>' + (p === 'own' ? own()[2] : P[4]) + '</small><br>' + (lv < P[1] ? btn('pol|' + p, (lv ? '升到 ' + (lv + 1) + ' 級' : '施行') + '（每月 ' + P[2][lv] + ' 貫）', y) : '') + (lv ? btn('polx|' + p, '降級') : '') + (y && lv < P[1] ? '<br><small style="color:#a33">' + y + '</small>' : '') + '</div>'; }).join('') + '</div>'; },
    prop: function (s) { var N = nb(s), T = N.task.filter(function (t) { return t.t === 'plot'; }); return '<p>家臣每個月會主動獻策。准了就花錢與勞力去辦，辦成的人有勳功；放著不理，兩個月後自動撤回。</p>' + (N.prop.map(function (p, i) { return '<div class="nb-p">' + face(p.who) + '<div><b>' + esc(nm(p.who)) + '</b>（' + rkName(man(s, p.who)) + '）' + (p.alt ? '　<span style="color:#8a5a00">代案</span>' : '') + '<br>「' + PLOTS[p.t][5] + '。」<br>' + propTxt(s, p) + '　' + p.g + ' 貫・勞力 ' + p.l + '・' + p.d + ' 日・成功率 <b>' + Math.round(p.p * 100) + '%</b><br>' + btn('ok|' + i, '准', s.gold < p.g ? '錢不夠' : N.lab < p.l ? '勞力不足' : '', 'btn-primary') + ' ' + (p.alt ? '' : btn('alt|' + i, '誰有代案？')) + ' ' + btn('nope|' + i, '擱下') + '</div></div>'; }).join('') || '<p>這個月還沒有人獻策。家臣沒有差事在身時，月初會來提案。</p>') + (T.length ? '<h3>執行中</h3>' + T.map(function (t) { return '<div>' + esc(nm(t.who)) + '：' + propTxt(s, t.x) + '　剩 ' + left(s, t) + '</div>'; }).join('') : ''); },
    iss: function (s) { var N = nb(s); return N.iss.map(function (i, n) { if (i.t === 'up') return '<div class="nb-c"><b>' + esc(q(i.k).n) + '：請求興建' + UP[upOf(i.k)][0] + '</b><br><small>' + UP[upOf(i.k)][2] + '</small><br>' + btn('iss|' + n + '|0', '准許（200 貫、勞力 3、60 日）', s.gold < 200 || N.lab < 3 ? '錢或勞力不足' : '', 'btn-primary') + ' ' + btn('iss|' + n + '|1', '再等等') + '</div>'; if (i.t === 'ally') return '<div class="nb-c"><b>' + esc(fn(i.f)) + '遣使求盟</b><br>使者帶來國書，願與你結盟十二個月。<br>' + btn('iss|' + n + '|0', '答應', '', 'btn-primary') + ' ' + btn('iss|' + n + '|1', '婉拒（關係 −10）') + '</div>'; var I = ISS[i.t]; return '<div class="nb-c"><b>' + esc(q(i.k).n) + '：' + I[0] + '</b><br>' + I[1] + '<br>' + I[2].map(function (o, m) { return btn('iss|' + n + '|' + m, o[0], s.gold < o[1] ? '錢不夠' : ''); }).join(' ') + (lord(s, i.k) ? ' ' + btn('iss|' + n + '|2', '交給城主' + esc(nm(lord(s, i.k).id))) : '') + '</div>'; }).join('') || '<p>領內平靜，沒有需要你裁決的事。</p>'; },
    men: function (s) { return '<p>每年三、六、九、十二月初論功行賞，勳功夠了就升身分。組頭只能當代官；足輕大將可封郡；侍大將可當城主、取次；部將可當政策奉行、兼管多郡；家老可當軍團長。</p>' + (nb(s).rev ? '<p class="nb-c">' + esc(nb(s).rev) + '</p>' : '') + (rets(s).map(function (m) { var r = rk(m), n = RT[r + 1]; return '<div class="nb-p">' + face(m.id) + '<div style="flex:1"><b>' + esc(nm(m.id)) + '</b>　' + rkName(m) + '　' + esc(post(m)) + (busy(s, m.id) ? '・執行差事中' : '') + '　忠誠 ' + m.loy + '<div class="ax-pg"><i style="width:' + (n ? Math.min(100, (m.mer - RT[r]) / (n - RT[r]) * 100) : 100) + '%"></i></div><small>勳功 ' + m.mer + (n ? '，' + n + ' 可升' + (/^sk/.test(m.id) ? RKC : RK)[r + 1] : '') + '</small>' + (m.want ? ' ' + btn('gift|' + m.id, '論功恩賞（60 貫，忠誠 +18）', s.gold < 60 ? '錢不夠' : '') : '') + '</div></div>'; }).join('') || '<p>還沒有家臣。到「家臣」登用人才。</p>'); },
    dip: function (s) { var N = nb(s), D = dip(s), M = absM(s), me = V7Kuni.myFac(s), ld = q(conq(s)[0]).land, F = K().fac.map(function (x, i) { return i; }).filter(function (i) { return i !== me && !K().fac[i].hide && lands(s, i) && q(V7Kuni.capital(s, i)).land === ld; }).sort(function (a, b) { return !!N.env[b] - !!N.env[a] || lands(s, b) - lands(s, a); }); if (!indep(s)) return '<p>你還在主家麾下，對外交涉由主君決定。獨立之後才能派取次。</p>';
      return '<p>派家臣當取次，每月累積信用；談判會消耗信用。你的威信 <b>' + pres(s) + '</b>，比對方高時信用漲得快。</p>' + F.map(function (f) { var c = N.cr[f] || 0, tr = ((s.flags.truce || {})[f] || 0) - M, st = N.vas[f] ? '臣從' : D.ally[f] ? '同盟（剩 ' + Math.max(0, (N.at[f] || M + 12) - M) + ' 個月）' : tr > 0 ? '停戰（剩 ' + tr + ' 個月）' : ''; return '<div class="nb-c"><b style="color:' + K().fac[f].c + '">' + esc(fn(f)) + '</b>　' + lands(s, f) + ' 國・威信 ' + pres(s, f) + '・關係 ' + Math.round(D.rel[f] || 0) + (st ? '　<b>' + st + '</b>' : '') + '<br>信用 <b>' + c + '</b><div class="ax-pg"><i style="width:' + c + '%"></i></div>取次 ' + (N.env[f] ? face(N.env[f]) : '') + pick('env|' + f, rets(s).filter(function (m) { return rk(m) >= 2 && (!busy(s, m.id) || N.env[f] === m.id); }).map(function (m) { return [m.id, nm(m.id) + '（外' + (chr(m.id).外交 || 0) + '・政' + (chr(m.id).政治 || 0) + '）']; }), N.env[f], '（未派）') + '<br>' + (c >= 15 || D.ally[f] ? Object.keys(NEG).map(function (t) { var w = negWhy(s, t, f); return t === 'absorb' && !N.vas[f] ? '' : btn('neg|' + t + '|' + f, NEG[t][0] + '（' + NEG[t][1] + '）', w); }).join(' ') : '<small>信用 15 以上才談得上話。</small>') + '</div>'; }).join(''); },
    corps: function (s) { var N = nb(s), L = conq(s), seat = s.flags.seat != null ? s.flags.seat : L[0]; if (!indep(s)) return '<p>獨立當家之後，才能把領地交給軍團長。</p>'; var C = rets(s).filter(function (m) { return rk(m) >= 4 && m.kuni != null && m.kuni !== seat && !N.corps.some(function (c) { return c.ks.indexOf(m.kuni) >= 0; }); });
      return '<p>領國 4 個以上時，可讓家老以上的城主當軍團長。軍團會自己經營、自己出兵，上繳六成收入。</p>' + N.corps.map(function (c, i) { var T = []; c.ks.forEach(function (a) { V7Kuni.neighbors(a).forEach(function (b) { if (V7Kuni.owner(s, b) >= 0 && T.indexOf(b) < 0) T.push(b); }); }); return '<div class="nb-p">' + face(c.who) + '<div><b>' + esc(nm(c.who)) + '軍團</b>　' + c.ks.map(function (k) { return esc(q(k).n); }).join('、') + '　兵力 ' + c.ks.reduce(function (t, k) { return t + dom(s, k).t; }, 0) + '<br>方針 <select data-nbs="mode|' + i + '">' + Object.keys(CM).map(function (m) { return '<option value="' + m + '"' + (c.mode === m ? ' selected' : '') + '>' + CM[m][0] + '</option>'; }).join('') + '</select>　目標 ' + pick('tgt|' + i, T.map(function (k) { return [String(k), q(k).n + '（' + fn(V7Kuni.owner(s, k)) + '）']; }), c.tgt == null ? '' : String(c.tgt), '交給軍團長判斷') + ' ' + btn('rmc|' + i, '解散') + '<br><small>' + CM[c.mode][1] + (c.mode === 'dual' && !N.corps.some(function (x) { return x !== c && x.mode === 'dual'; }) ? '。<b style="color:#a33">還缺另一個夾擊的軍團</b>' : c.mode === 'guard' ? '（目前 +' + Math.min(900, Math.round(spare(s, c) * 0.25)) + '）' : '') + '</small></div></div>'; }).join('') + (L.length >= 4 ? (C.length ? '<p>新設軍團：' + pick('mk|0', C.map(function (m) { return [m.id, nm(m.id) + '（' + rkName(m) + '・' + q(m.kuni).n + '城主）']; }), '', '選一位軍團長') + '</p>' : '<p>目前沒有符合資格的人（家老以上、且是本城以外的城主）。</p>') : '<p>現有 ' + L.length + ' 國，還不需要軍團。</p>'); }
  };
  function draw() {
    var b = $('nobu-panel'); if (!b || !K()) return; var s = G.state, L = conq(s), N, h; if (!L.length) { b.innerHTML = '<p>你還沒有領地。立功受封或獨立攻下一國之後，就能在這裡封郡、建城下、定政策。</p>'; return; }
    N = nb(s); rets(s).forEach(fresh); if (sel == null || L.indexOf(sel) < 0) sel = L.indexOf(s.flags.kuni) >= 0 ? s.flags.kuni : L[0]; L.forEach(function (k) { ca(s, k); }); if (!N.seed) { N.seed = 1; fill(s); }
    h = '<p>威信 <b>' + pres(s) + '</b>　貫 <b>' + s.gold + '</b>　兵糧 <b>' + (s.flags.food == null ? 100 : s.flags.food) + '</b>／' + foodMax(s) + '　勞力 <b>' + N.lab + '</b>／' + labMax(s) + (N.goal ? '　<span class="nb-goal">勢力目標：' + GOAL[N.goal.t][0] + '（剩 ' + Math.max(0, N.goal.due - absM(s)) + ' 個月）</span>' : '') + '</p><div class="nb-tabs">' + TAB.map(function (t) { var n = t[0] === 'prop' ? N.prop.length : t[0] === 'iss' ? N.iss.length : t[0] === 'house' && window.V7House ? V7House.badge(s) : 0; return '<button data-nbt="' + t[0] + '"' + (tab === t[0] ? ' class="on"' : '') + '>' + t[1] + (n ? '<i>' + n + '</i>' : '') + '</button>'; }).join('') + '</div>';
    if (/castle|town/.test(tab)) h += '<div class="nb-ks">' + L.map(function (k) { return '<button data-nbk="' + k + '"' + (k === sel ? ' class="on"' : '') + '>' + esc(q(k).n) + '</button>'; }).join('') + '</div>';
    b.innerHTML = h + '<p class="nb-m">' + esc(msg) + '</p>' + V[tab](s, sel);
    b.querySelectorAll('[data-nbt]').forEach(function (e) { e.onclick = function () { tab = e.dataset.nbt; msg = ''; draw(); }; }); b.querySelectorAll('[data-nbk]').forEach(function (e) { e.onclick = function () { sel = +e.dataset.nbk; msg = ''; draw(); }; });
    b.querySelectorAll('[data-nb]').forEach(function (e) { e.onclick = function () { var a = e.dataset.nb.split('|'); act(function (st) { return ACT[a[0]](st, a.slice(1)); }); }; });
    b.querySelectorAll('[data-nbs]').forEach(function (e) { e.onchange = function () { var a = e.dataset.nbs.split('|'), v = e.value; act(function (st) { return ACT[a[0]](st, a.slice(1), v); }); }; });
  }
  function init(game, render) {
    G = game; R = render; var st = document.createElement('style'); st.textContent = '#nobu-card button{margin:3px 2px}.nb-tabs,.nb-ks{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}.nb-tabs button{padding:7px 12px;border:1px solid #b99b62;background:#fff8e6;border-radius:8px 8px 0 0;position:relative;color:#3a2a14}.nb-tabs .on,.nb-ks .on{background:#8a5a2a!important;color:#fff!important}.nb-tabs i{position:absolute;top:-7px;right:-5px;background:#c0392b;color:#fff;border-radius:9px;font:700 11px/17px sans-serif;min-width:17px;text-align:center}.nb-ks button{padding:4px 10px;border:1px solid #b99b62;background:#fff;border-radius:14px;color:#3a2a14}.nb-sc{border:1px solid #b99b62;border-radius:10px;padding:12px;background-size:cover;background-position:center;line-height:1.9}.nb-t{font-size:19px}.nb-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px;margin:8px 0}.nb-c{border:1px solid #d8c79c;border-radius:10px;padding:8px 10px;background:#fffdf6;margin:6px 0;line-height:1.6}.nb-g .nb-c{margin:0}.nb-c.on{border-color:#0f7a5a;background:#effaf3}.nb-c.kok{background:#fbf1ee}.nb-c select,.nb-sc select,.nb-p select{max-width:100%;min-width:0}.nb-p{display:flex;gap:10px;border:1px solid #d8c79c;border-radius:10px;padding:8px 10px;margin:6px 0;background:#fffdf6;line-height:1.7}.nb-fc{width:46px;height:46px;border-radius:8px;object-fit:cover;object-position:top;flex:none;background:#8a5a2a;color:#fff;display:inline-block;text-align:center;line-height:46px;font-weight:700;vertical-align:middle;margin-right:4px}.nb-sc .nb-fc,.nb-c .nb-fc{width:32px;height:32px;line-height:32px}.nb-town{display:flex;flex-wrap:wrap;gap:8px;padding:46px 12px 12px;border:1px solid #b99b62;border-radius:10px;background-size:cover;background-position:center top}.nb-pl{position:relative;width:104px;min-height:92px;background:rgba(255,252,240,.95);border:2px solid #8a5a2a;border-radius:8px;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center}.nb-pl span{font-size:30px;line-height:1.2}.nb-pl.e{border-style:dashed;background:rgba(255,252,240,.7)}.nb-pl .x{position:absolute;top:-4px;right:-2px;font-size:11px;padding:1px 5px}.nb-goal{background:#fff3cf;border:1px solid #d9b45a;border-radius:12px;padding:2px 10px}.nb-m{color:#a33;min-height:1.3em;margin:4px 0}'; document.head.appendChild(st);
    var c = document.createElement('section'); c.className = 'card'; c.id = 'nobu-card'; c.style.gridColumn = '1/-1'; c.innerHTML = '<h2>領國經營</h2><div id="nobu-panel"></div>'; var r = $('naisei-card') || $('hyojo-card'); r.parentNode.insertBefore(c, r);
    var P = Object.getPrototypeOf(game), am = P._advanceMonth, ad = P.advanceDays; P._advanceMonth = function (n) { var r = am.apply(this, arguments); try { if (K()) for (var i = 0; i < (n || 1); i++) month(this.state); } catch (e) { console.error('v7 nobu', e); } return r; }; P.advanceDays = function () { var r = ad.apply(this, arguments); try { if (K()) settle(this.state); } catch (e) { console.error('v7 nobu', e); } return r; };
    V7Kuni.load().then(function () { var prev = window.V7AfterRender; window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); try { draw(); } catch (e) { console.error(e); } }; draw(); });
  }
  window.V7Nobu = { sent: sent, _x: { TAB: TAB, V: V, ACT: ACT, POL: POL, rets: rets, man: man, conq: conq, nb: nb, dom: dom, dip: dip, merit: merit, rk: rk, cnt: cnt, labMax: labMax, foodMax: foodMax, foesNear: foesNear, weaken: weaken, makeProp: makeProp, btn: btn, pick: pick, face: face }, init: init, cap: cap, def: def, eat: eat, ifu: ifu, campaign: campaign, my: function (s) { return indep(s) ? ownE(s, 'my') : 0; }, rice: function (s) { return tot(s, 'rice'); }, wall: function (s, k) { return s.flags.nb && s.flags.nb.c[k] ? (flv(ca(s, k), 'tower') + flv(ca(s, k), 'gunt') * 1.5) * 8 : 0; }, rk: rk, rkName: rkName, pres: pres, vacate: vacate, pol: pol, GUN: GUN, canal: function (s, k) { return flv(ca(s, k), 'canal') > 0; }, _dbg: { nb: function () { return nb(G.state); }, month: function () { month(G.state); }, settle: function () { settle(G.state); }, ca: function (k) { return ca(G.state, k); }, tab: function (t, k) { tab = t; if (k != null) sel = k; draw(); }, ACT: ACT, act: act, review: function () { review(G.state); }, corps: function (c) { corpsTurn(G.state, c); }, makeProp: function (m) { return makeProp(G.state, m); }, plotDone: function (t) { plotDone(G.state, t, '測試'); }, negWhy: function (t, f) { return negWhy(G.state, t, f); }, POL: POL, FAC: FAC } };
})();
