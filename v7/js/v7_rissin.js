(function(){
  'use strict';

  /*
   * 立身錄（js/v7_rissin.js）
   * fx(s) 單位：
   *   loot 貫、farm 每塊領地每月貫數、shadow 影兵人數
   *   absorb、heal、mist、raze、sell 皆為比例（0.08 代表 8%）
   * 影兵冷卻使用「絕對日」，外部呼叫 useShadow 時請用 V7Rissin.today(s) 取值，
   * 才會與面板內的使用鈕一致。
   */

  var G = null;
  var R = null;
  var ov = null;
  var bound = false;
  var msg = '';

  var KINDS = ['武士', '忍者', '商人'];
  var MAXCH = 8;
  var MAXLV = 3;
  var CD = 60;

  /* ───────── 基本工具 ───────── */
  function num(x){ x = Number(x); return isFinite(x) ? x : 0; }
  function obj(x){ return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function esc(t){
    return String(t === undefined || t === null ? '' : t)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function state(){ return G && G.state ? G.state : null; }
  function toast(t){
    var H = window.V7Hyojo;
    if (H && typeof H.toast === 'function') {
      try { H.toast(t); } catch (e) { /* 通知失敗不影響遊戲 */ }
    }
  }
  function log(t){
    if (G && typeof G._pushLog === 'function') {
      try { G._pushLog(t); } catch (e) { /* 紀錄失敗不影響遊戲 */ }
    }
  }

  function kind(s){
    if (!s) return '武士';
    var p = s.flags && s.flags.path;
    if (p && p.id === 'ninja') return '忍者';
    if (p && p.id === 'merchant') return '商人';
    return '武士';
  }

  /* ───────── 存檔 ───────── */
  function get(s){
    var holder = s && typeof s === 'object' ? s : {};
    if (!holder.flags || typeof holder.flags !== 'object') holder.flags = {};
    var r = obj(holder.flags.rs);
    holder.flags.rs = r;
    r.ch = obj(r.ch);
    r.base = obj(r.base);
    r.n = obj(r.n);
    r.sk = obj(r.sk);
    if (!Array.isArray(r.got)) r.got = [];
    if (!Array.isArray(r.told)) r.told = [];
    r.pt = Math.max(0, Math.floor(num(r.pt)));
    KINDS.forEach(function(k){
      var c = Math.floor(num(r.ch[k])) || 1;
      r.ch[k] = Math.min(MAXCH + 1, Math.max(1, c));
      r.base[k] = obj(r.base[k]);
    });
    return r;
  }

  function skill(r, id){
    var o = obj(r.sk[id]);
    r.sk[id] = o;
    o.lv = Math.min(MAXLV, Math.max(0, Math.floor(num(o.lv))));
    o.cd = num(o.cd);
    o.ready = !!o.ready;
    return o;
  }

  /* ───────── 目標取值 ───────── */
  function goal(t, n, v){ return { t: t, n: n, v: v }; }

  function cnt(k, name, n, t){
    return goal(t, n, function(s){
      var r = get(s);
      return Math.max(0, num(r.n[k + ':' + name]) - num(r.base[k][name]));
    });
  }
  function gold(n){
    return goal('手中金錢達 ' + n + ' 貫', n, function(s){ return num(s && s.gold); });
  }
  function stat(key, n){
    return goal(key + '達到 ' + n, n, function(s){ return num(s && s.stats && s.stats[key]); });
  }
  function abil(key, n){
    return goal(key + '能力達 ' + n, n, function(s){ return num(s && s.abil && s.abil[key]); });
  }
  function pathOf(s){ return s && s.flags && s.flags.path ? s.flags.path : null; }
  function rank(n){
    return goal('身分階級達第 ' + n + ' 階', n, function(s){
      var a = s && s.career ? num(s.career.rankLevel) : 0;
      var p = pathOf(s);
      var b = p && p.id === 'pirate' ? Math.ceil(num(p.lv) * 7 / 5) : 0;
      return Math.max(a, b);
    });
  }
  function merit(n){
    return goal('累積功勳 ' + n, n, function(s){
      var a = s && s.career ? num(s.career.merit) : 0;
      var p = pathOf(s);
      var b = p && p.id === 'pirate' ? num(p.merit) : 0;
      return Math.max(a, b);
    });
  }
  function pathLv(n){
    return goal('本行等級達 ' + n, n, function(s){ var p = pathOf(s); return p ? num(p.lv) : 0; });
  }
  function pathMerit(n){
    return goal('本行功績達 ' + n, n, function(s){ var p = pathOf(s); return p ? num(p.merit) : 0; });
  }
  function landCount(s){
    var c = obj(s && s.flags && s.flags.conq);
    return Object.keys(c).filter(function(k){ return !!c[k]; }).length;
  }
  function land(n){
    return goal('領有 ' + n + ' 塊領地', n, landCount);
  }
  function retList(s){
    var l = s && s.flags && s.flags.ret && s.flags.ret.list;
    return Array.isArray(l) ? l : [];
  }
  function ret(n){
    return goal('麾下家臣 ' + n + ' 人', n, function(s){ return retList(s).length; });
  }
  function loyal(n, min){
    return goal('忠誠 ' + min + ' 以上的家臣 ' + n + ' 人', n, function(s){
      return retList(s).filter(function(x){ return x && num(x.loy) >= min; }).length;
    });
  }

  function chap(t, d, g){ return { t: t, d: d, g: g }; }

  var W = '武士', N = '忍者', M = '商人';
  var CH = {
    '武士': [
      chap('草鞋踏霜', '身無長物，唯有一口不肯低頭的氣。', [
        cnt(W, 'npc', 1, '幫助路上武將 1 次'), gold(100), stat('名望', 5)]),
      chap('初執長槍', '槍尖未曾染塵，心已先赴沙場。', [
        cnt(W, 'gun', 2, '率軍出陣 2 次'), cnt(W, 'win', 1, '合戰取勝 1 次'), rank(2)]),
      chap('一番之槍', '亂軍之中，先聲奪人者得其名。', [
        cnt(W, 'win', 3, '合戰取勝 3 次'), cnt(W, 'duel', 1, '單挑取勝 1 次'), merit(100)]),
      chap('旗本之列', '主君的目光，終於停在你的背旗上。', [
        rank(3), ret(2), cnt(W, 'mission', 3, '完成主命 3 次')]),
      chap('一城之主', '昔日仰望的石垣，今夜由你點燈。', [
        cnt(W, 'castle', 2, '攻下城池 2 座'), land(1), merit(300)]),
      chap('帳下群英', '獨木難撐天守，眾志方成城郭。', [
        ret(6), loyal(3, 70), land(3)]),
      chap('鎮守一方', '諸國使者往來，皆先問你的喜怒。', [
        rank(6), land(8), stat('名望', 50)]),
      chap('天下布名', '風林火雷之後，世人只記得你的旗印。', [
        land(20), stat('名望', 80), cnt(W, 'win', 15, '合戰取勝 15 次')])
    ],
    '忍者': [
      chap('無名之影', '沒有人記得你的臉，這正是起點。', [
        cnt(N, 'npc', 1, '幫助路上武將 1 次'), gold(100), cnt(N, 'mission', 1, '完成主命 1 次')]),
      chap('夜行初試', '月黑風高，足音須比落葉更輕。', [
        cnt(N, 'mission', 2, '完成主命 2 次'), cnt(N, 'duel', 1, '單挑取勝 1 次'), stat('武藝', 25)]),
      chap('草間耳目', '一句市井閒話，勝過百騎斥候。', [
        pathLv(2), cnt(N, 'npc', 3, '幫助路上武將 3 次'), gold(500)]),
      chap('踏影諸國', '關所重重，攔得住人，攔不住影。', [
        cnt(N, 'mission', 5, '完成主命 5 次'), cnt(N, 'duel', 3, '單挑取勝 3 次'), stat('名望', 20)]),
      chap('結黨立眾', '孤影易散，眾影成夜。', [
        pathLv(3), ret(3), pathMerit(200)]),
      chap('城中無眠', '敵將擁兵千人，卻不敢闔眼。', [
        cnt(N, 'win', 5, '合戰取勝 5 次'), cnt(N, 'castle', 1, '攻下城池 1 座'), abil('智力', 60)]),
      chap('聞風色變', '只聞其名，燭火便已搖曳。', [
        pathLv(4), cnt(N, 'duel', 8, '單挑取勝 8 次'), stat('名望', 50)]),
      chap('天下無影', '日照六十餘州，皆有你藏身之處。', [
        pathLv(5), cnt(N, 'mission', 12, '完成主命 12 次'), stat('名望', 80)])
    ],
    '商人': [
      chap('一擔行腳', '扁擔兩頭，一頭是飢寒，一頭是指望。', [
        cnt(M, 'trade', 50, '買賣賺得 50 貫'), gold(200), cnt(M, 'npc', 1, '幫助路上武將 1 次')]),
      chap('市井立足', '秤上不欺人，回頭客自然來。', [
        cnt(M, 'trade', 300, '買賣賺得 300 貫'), gold(600), stat('商才', 25)]),
      chap('暖簾高懸', '一方布簾，便是自家的旗印。', [
        pathLv(2), cnt(M, 'trade', 1000, '買賣賺得 1000 貫'), gold(2000)]),
      chap('千里販運', '戰火封得住道路，封不住人的需求。', [
        cnt(M, 'trade', 2500, '買賣賺得 2500 貫'), cnt(M, 'mission', 3, '完成主命 3 次'), stat('名望', 20)]),
      chap('座中有席', '昔日站在門外，如今被請上首座。', [
        pathLv(3), gold(8000), ret(3)]),
      chap('富甲一方', '大名缺糧缺餉，先遣人叩你的門。', [
        cnt(M, 'trade', 8000, '買賣賺得 8000 貫'), land(1), abil('外交', 60)]),
      chap('黃金之藏', '庫中銅錢生青苔，帳上數字動諸侯。', [
        pathLv(4), gold(30000), land(3)]),
      chap('一諾動天下', '你撥一顆算珠，天下米價隨之起落。', [
        pathLv(5), cnt(M, 'trade', 30000, '買賣賺得 30000 貫'), stat('名望', 80)])
    ]
  };

  /* ───────── 職業技 ───────── */
  var SK = {
    '武士': [
      { id: 'w1', name: '兵糧先取', d: function(x){ return '攻下城或合戰勝利時，得糧錢 ' + (30 * x) + ' 貫。'; } },
      { id: 'w2', name: '降卒歸陣', d: function(x){ return '合戰勝利時，敵方損兵的 ' + (4 * x) + '% 編入我軍。'; } },
      { id: 'w3', name: '撫創安軍', d: function(x){ return '合戰勝利時，我方損失回復 ' + (5 * x) + '%。'; } }
    ],
    '忍者': [
      { id: 'n1', name: '霧隱之步', d: function(x){ return '開戰前 2 回合，我方受損減少 ' + (8 * x) + '%。'; } },
      { id: 'n2', name: '裂壁流言', d: function(x){ return '合戰勝利時，敵國城防下降 ' + (3 * x) + '%。'; } },
      { id: 'n3', name: '影身之陣', active: true, d: function(x){ return '主動技：開戰時多一隊影兵 ' + (120 * x) + ' 人，冷卻 ' + CD + ' 日。'; } }
    ],
    '商人': [
      { id: 'm1', name: '千里商路', d: function(x){ return '賣貨多賺 ' + (4 * x) + '%。'; } },
      { id: 'm2', name: '勸農屯田', d: function(x){ return '每月每塊領地得 ' + (8 * x) + ' 貫。'; } },
      { id: 'm3', name: '隨軍良醫', d: function(x){ return '合戰後，我方損失回復 ' + (6 * x) + '%。'; } }
    ]
  };

  /* ───────── 章節邏輯 ───────── */
  function progress(s, k){
    var r = get(s);
    var c = r.ch[k];
    var ch = CH[k][c - 1] || null;
    var list = [];
    var done = 0;
    if (ch) {
      list = ch.g.map(function(g){
        var cur = 0;
        try { cur = num(g.v(s)); } catch (e) { cur = 0; }
        var ok = cur >= g.n;
        if (ok) done++;
        return { t: g.t, n: g.n, cur: cur, ok: ok };
      });
    }
    return { no: c, ch: ch, list: list, done: done, all: !!ch && done === list.length, end: !ch };
  }

  function note(s, name, amount){
    if (!s || !name) return;
    var add = amount === undefined ? 1 : num(amount);
    if (add <= 0) return;
    var r = get(s);
    var key = kind(s) + ':' + name;
    r.n[key] = num(r.n[key]) + add;
  }

  function check(s){
    if (!s || s.ending) return false;
    var k = kind(s);
    var p = progress(s, k);
    if (!p.all) return false;
    var r = get(s);
    var key = k + '-' + p.no;
    if (r.told.indexOf(key) >= 0) return false;
    r.told.push(key);
    toast('立身錄：第' + p.no + '章「' + p.ch.t + '」目標全數達成，可前往領獎！');
    return true;
  }

  function claim(s){
    if (!s || s.ending) return false;
    var k = kind(s);
    var p = progress(s, k);
    if (!p.all) return false;
    var r = get(s);
    var key = k + '-' + p.no;
    if (r.got.indexOf(key) >= 0) return false;

    var money = 60 * p.no;
    var mer = 10 * p.no;
    r.got.push(key);
    r.pt += 1;
    r.ch[k] = p.no + 1;

    /* 下一章的計數從現在起算 */
    var base = {};
    Object.keys(r.n).forEach(function(nk){
      if (nk.indexOf(k + ':') === 0) base[nk.slice(k.length + 1)] = num(r.n[nk]);
    });
    r.base[k] = base;

    s.gold = num(s.gold) + money;
    if (!s.stats || typeof s.stats !== 'object') s.stats = {};
    s.stats['名望'] = num(s.stats['名望']) + 1;

    var H = window.V7Hyojo;
    var reason = '立身錄第' + p.no + '章';
    if (H && typeof H.addMerit === 'function') {
      try { H.addMerit(s, mer, reason); } catch (e) { /* 忽略 */ }
    } else if (s.career) {
      s.career.merit = num(s.career.merit) + mer;
    }

    var text = '立身錄第' + p.no + '章「' + p.ch.t + '」完成：得 ' + money + ' 貫、名望＋1、技能點＋1、功勳 ' + mer + '。';
    log(text);
    toast(text);
    if (window.V7Jinya) window.V7Jinya.give(s, 2, reason);
    return true;
  }

  /* ───────── 技能 ───────── */
  function today(s){
    if (!s) return 0;
    var m = Math.max(1, num(s.month));
    return num(s.year) * 360 + (m - 1) * 30 + (num(s.day) || 1);
  }

  function cdLeft(o, day){
    var left = o.cd - day;
    /* 超過冷卻上限代表日期基準不同，視為已冷卻 */
    if (left > CD) return 0;
    return Math.max(0, Math.ceil(left));
  }

  function upgrade(s, id){
    if (!s || s.ending) return false;
    var def = SK[kind(s)].filter(function(x){ return x.id === id; })[0];
    if (!def) return false;
    var r = get(s);
    var o = skill(r, id);
    if (r.pt < 1 || o.lv >= MAXLV) return false;
    r.pt -= 1;
    o.lv += 1;
    return true;
  }

  function fx(s){
    var out = { loot: 0, absorb: 0, heal: 0, mist: 0, raze: 0, shadow: 0, sell: 0, farm: 0 };
    if (!s) return out;
    var r = get(s);
    var k = kind(s);
    function lv(id){ return skill(r, id).lv; }
    if (k === '武士') {
      out.loot = 30 * lv('w1');
      out.absorb = 4 * lv('w2') / 100;
      out.heal = 5 * lv('w3') / 100;
    } else if (k === '忍者') {
      out.mist = 8 * lv('n1') / 100;
      out.raze = 3 * lv('n2') / 100;
      out.shadow = skill(r, 'n3').ready ? 120 * lv('n3') : 0;
    } else {
      out.sell = 4 * lv('m1') / 100;
      out.farm = 8 * lv('m2');
      out.heal = 6 * lv('m3') / 100;
    }
    return out;
  }

  function useShadow(s, absDay){
    if (!s || s.ending || kind(s) !== '忍者') return false;
    var o = skill(get(s), 'n3');
    var day = typeof absDay === 'number' && isFinite(absDay) ? absDay : today(s);
    if (o.lv < 1 || o.ready || cdLeft(o, day) > 0) return false;
    o.ready = true;
    o.cd = day + CD;
    return true;
  }

  function spent(s){
    if (!s) return;
    skill(get(s), 'n3').ready = false;
  }

  function after(s, o){
    var res = { gold: 0, men: 0, text: '' };
    if (!s || !o) return res;
    var f = fx(s);
    var lost = Math.max(0, num(o.lost));
    var foe = Math.max(0, num(o.foe));
    if (o.won) {
      res.gold = f.loot;
      res.men = Math.floor(foe * f.absorb + 1e-9) + Math.floor(lost * f.heal + 1e-9);
    } else if (kind(s) === '商人') {
      res.men = Math.floor(lost * f.heal + 1e-9);
    }
    var parts = [];
    if (res.gold > 0) parts.push('得糧錢 ' + res.gold + ' 貫');
    if (res.men > 0) parts.push('兵力補回 ' + res.men + ' 人');
    if (parts.length) res.text = '職業技發動：' + parts.join('、') + '。';
    return res;
  }

  function month(s){
    if (!s || s.ending) return 0;
    var per = fx(s).farm;
    var lands = landCount(s);
    var total = per * lands;
    if (total <= 0) return 0;
    s.gold = num(s.gold) + total;
    log('勸農屯田：' + lands + ' 塊領地共收得 ' + total + ' 貫。');
    return total;
  }

  /* ───────── 介面 ───────── */
  function css(){
    if (typeof document === 'undefined' || document.getElementById('rs-css')) return;
    var st = document.createElement('style');
    st.id = 'rs-css';
    st.textContent = [
      '#rs-chip{display:inline-block;padding:4px 10px;border:1px solid #b8893a;border-radius:14px;background:#2b2118;color:#f3ddab;font-size:13px;cursor:pointer;line-height:1.4}',
      '#rs-chip.rs-ready{background:#8a2f1f;color:#fff;border-color:#ffd36b}',
      '#rs-ov{position:fixed;left:0;top:0;right:0;bottom:0;z-index:8400;background:rgba(10,7,5,.94);overflow-y:auto;-webkit-overflow-scrolling:touch;color:#eee2c8;font-size:14px;line-height:1.6}',
      '#rs-ov *{box-sizing:border-box}',
      '#rs-ov .rs-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;background:#1d150f;border-bottom:2px solid #b8893a}',
      '#rs-ov .rs-who{display:flex;align-items:center;gap:8px;min-width:0}',
      '#rs-ov .rs-title{font-size:18px;font-weight:bold;color:#f3ddab}',
      '#rs-ov .rs-close{flex:none;padding:8px 16px;font-size:15px;font-weight:bold;background:#a8321f;color:#fff;border:1px solid #ffd9a0;border-radius:6px;cursor:pointer}',
      '#rs-ov .rs-msg{max-width:980px;margin:10px auto 0;padding:6px 14px;color:#ffd36b;text-align:center}',
      '#rs-ov .rs-body{display:flex;gap:14px;max-width:980px;margin:0 auto;padding:14px;align-items:flex-start}',
      '#rs-ov .rs-col{flex:1 1 0;min-width:0}',
      '#rs-ov .rs-scroll{background:#efe2c2;color:#3a2a17;border-radius:6px;border-top:8px solid #7a4b23;border-bottom:8px solid #7a4b23;padding:14px}',
      '#rs-ov .rs-chname{font-size:20px;font-weight:bold}',
      '#rs-ov .rs-lead{margin:4px 0 12px;color:#6b5432}',
      '#rs-ov .rs-goal{margin-bottom:10px}',
      '#rs-ov .rs-gtext{display:flex;justify-content:space-between;gap:8px}',
      '#rs-ov .rs-bar{height:9px;background:#cdbb92;border-radius:5px;overflow:hidden}',
      '#rs-ov .rs-fill{height:100%;background:#9a6a24}',
      '#rs-ov .rs-ok .rs-fill{background:#3f7a3a}',
      '#rs-ov .rs-old{margin-top:12px;border-top:1px dashed #9a815a;padding-top:8px;font-size:12px;color:#6b5432}',
      '#rs-ov .rs-card{background:#2b2118;border:1px solid #6d5530;border-radius:6px;padding:10px 12px;margin-bottom:10px}',
      '#rs-ov .rs-sname{display:flex;justify-content:space-between;font-weight:bold;color:#f3ddab}',
      '#rs-ov .rs-next{font-size:12px;color:#b7a787}',
      '#rs-ov .rs-btn{margin:8px 8px 0 0;padding:6px 14px;background:#7a4b23;color:#fff;border:1px solid #d6ab5c;border-radius:5px;cursor:pointer}',
      '#rs-ov .rs-btn:disabled{opacity:.45;cursor:default}',
      '#rs-ov .rs-claim{width:100%;margin-top:6px;padding:9px;font-size:15px;font-weight:bold}',
      '@media (max-width:640px){#rs-ov .rs-body{flex-direction:column;align-items:stretch}#rs-ov .rs-col{flex:none;width:100%}}'
    ].join('');
    (document.head || document.documentElement).appendChild(st);
  }

  function heroHTML(){
    var name = '';
    var face = '';
    try {
      var H = window.V7Hero;
      if (H && typeof H.name === 'function') name = H.name() || '';
      var P = window.V7Pic;
      if (H && typeof H.img === 'function' && P && typeof P.face === 'function') {
        var url = H.img();
        if (url) face = P.face(url, 36, 44) || '';
      }
    } catch (e) { face = ''; }
    return { name: name, face: face };
  }

  function scrollHTML(s, k){
    var p = progress(s, k);
    var html = '<div class="rs-scroll">';
    if (p.end) {
      html += '<div class="rs-chname">八章圓滿</div><div class="rs-lead">卷軸已盡，你的名字仍在天下流傳。</div>';
    } else {
      html += '<div class="rs-chname">第' + p.no + '章　' + esc(p.ch.t) + '</div>';
      html += '<div class="rs-lead">' + esc(p.ch.d) + '</div>';
      p.list.forEach(function(g){
        var shown = Math.max(0, Math.min(Math.floor(g.cur), g.n));
        var pct = Math.max(0, Math.min(100, Math.floor(g.cur / g.n * 100)));
        html += '<div class="rs-goal' + (g.ok ? ' rs-ok' : '') + '">' +
          '<div class="rs-gtext"><span>' + (g.ok ? '✅ ' : '') + esc(g.t) + '</span><span>' + shown + ' / ' + g.n + '</span></div>' +
          '<div class="rs-bar"><div class="rs-fill" style="width:' + pct + '%"></div></div></div>';
      });
      html += '<div>獎勵：' + (60 * p.no) + ' 貫、名望＋1、技能點＋1、功勳 ' + (10 * p.no) + '</div>';
      html += '<button type="button" class="rs-btn rs-claim" data-rs="claim"' +
        (p.all && !s.ending ? '' : ' disabled') + '>' + (p.all ? '領取本章獎賞' : '尚未達成') + '</button>';
    }
    var old = CH[k].slice(0, p.no - 1);
    if (old.length) {
      html += '<div class="rs-old">' + old.map(function(c, i){
        return '<div>✔ 第' + (i + 1) + '章　' + esc(c.t) + '</div>';
      }).join('') + '</div>';
    }
    return html + '</div>';
  }

  function skillHTML(s, k){
    var r = get(s);
    var day = today(s);
    var html = '<div class="rs-card"><div class="rs-sname"><span>' + esc(k) + '職業技</span><span>技能點 ' + r.pt + '</span></div></div>';
    SK[k].forEach(function(d){
      var o = skill(r, d.id);
      html += '<div class="rs-card"><div class="rs-sname"><span>' + esc(d.name) + '</span><span>Lv ' + o.lv + ' / ' + MAXLV + '</span></div>';
      html += '<div>' + esc(d.d(Math.max(1, o.lv))) + (o.lv ? '' : '（未習得）') + '</div>';
      if (o.lv > 0 && o.lv < MAXLV) {
        html += '<div class="rs-next">下一級：' + esc(d.d(o.lv + 1)) + '</div>';
      }
      html += '<button type="button" class="rs-btn" data-rs="up" data-id="' + d.id + '"' +
        (r.pt > 0 && o.lv < MAXLV && !s.ending ? '' : ' disabled') + '>' +
        (o.lv >= MAXLV ? '已至頂級' : (o.lv ? '升級（1 點）' : '習得（1 點）')) + '</button>';
      if (d.active && o.lv > 0) {
        var left = cdLeft(o, day);
        var label = o.ready ? '影兵待命中' : (left > 0 ? '冷卻中（' + left + ' 日）' : '使用');
        html += '<button type="button" class="rs-btn" data-rs="use"' +
          (!o.ready && left === 0 && !s.ending ? '' : ' disabled') + '>' + label + '</button>';
      }
      html += '</div>';
    });
    return html;
  }

  function draw(){
    var s = state();
    if (!ov || !s) return;
    var k = kind(s);
    var hero = heroHTML();
    var top = ov.scrollTop;
    ov.innerHTML =
      '<div class="rs-head"><div class="rs-who">' + hero.face +
      '<div><div class="rs-title">立身錄</div><div>' + esc(hero.name) + (hero.name ? '・' : '') + esc(k) + '之道</div></div></div>' +
      '<button type="button" class="rs-close" data-rs="close">✕ 關閉</button></div>' +
      (msg ? '<div class="rs-msg">' + esc(msg) + '</div>' : '') +
      '<div class="rs-body"><div class="rs-col">' + scrollHTML(s, k) + '</div>' +
      '<div class="rs-col">' + skillHTML(s, k) + '</div></div>';
    ov.scrollTop = top;
  }

  function close(){
    if (!ov) return;
    if (ov.parentNode) ov.parentNode.removeChild(ov);
    ov = null;
    msg = '';
    if (typeof R === 'function') {
      try { R(); } catch (e) { /* 忽略重繪錯誤 */ }
    }
  }

  function onPanelClick(e){
    var el = e.target;
    while (el && el !== ov && !(el.getAttribute && el.getAttribute('data-rs'))) el = el.parentNode;
    if (!el || el === ov) return;
    var act = el.getAttribute('data-rs');
    if (act === 'close') { close(); return; }
    var s = state();
    if (!s) return;
    if (act === 'claim') {
      msg = claim(s) ? '領獎完成，翻開下一章。' : '目前無法領獎。';
    } else if (act === 'up') {
      msg = upgrade(s, el.getAttribute('data-id')) ? '技藝精進！' : '無法升級。';
    } else if (act === 'use') {
      msg = useShadow(s, today(s)) ? '影兵已備妥，下次開戰時出陣。' : '影身之陣尚不能使用。';
    }
    draw();
  }

  function open(){
    if (typeof document === 'undefined' || !document.body || !state()) return;
    css();
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'rs-ov';
      ov.addEventListener('click', onPanelClick);
      document.body.appendChild(ov);
    }
    msg = '';
    draw();
  }

  function chip(s){
    if (!s) return '';
    css();
    var p = progress(s, kind(s));
    var text = p.end ? '立身錄・八章圓滿' : '立身錄・第' + p.no + '章 已達成 ' + p.done + '/3';
    return '<button type="button" id="rs-chip"' + (p.all ? ' class="rs-ready"' : '') + '>' + text + '</button>';
  }

  function init(game, render){
    G = game || null;
    R = render || null;
    if (typeof document === 'undefined') return;
    css();
    if (!bound) {
      bound = true;
      document.addEventListener('click', function(e){
        var el = e.target;
        while (el && el !== document) {
          if (el.id === 'rs-chip') { open(); return; }
          el = el.parentNode;
        }
      });
    }
  }

  window.V7Rissin = {
    init: init,
    kind: kind,
    CH: CH,
    SK: SK,
    note: note,
    check: check,
    claim: claim,
    open: open,
    close: close,
    upgrade: upgrade,
    fx: fx,
    today: today,
    useShadow: useShadow,
    spent: spent,
    after: after,
    month: month,
    chip: chip,
    get busy(){ return !!ov; }
  };
})();
