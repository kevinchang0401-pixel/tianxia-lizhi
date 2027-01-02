/* v8.53 大地圖行人：行商、商隊、浪人、僧人、藝人與旅人。 */
(function () {
  'use strict';
  var G, R, busy = false, opened = false;
  var NAMES = ['阿久','甚助','小春','彌七','宗庵','お松','源藏','喜兵衛','阿竹','新九郎','文藏','千代','宗吉','彌兵衛','阿梅','清次','道圓','利助','小夜','彌太郎','阿菊','宗八','又兵衛','阿福','敬一','春吉','瑞雲','玄策','季安','文若'];
  var KINDS = ['行商','商隊','浪人','雲遊僧','藝人','農民','信使'];
  var SPR = { 行商:'npc_merchant', 商隊:'ashigaru', 浪人:'npc_samurai', 雲遊僧:'npc_monk', 藝人:'npc_samurai', 農民:'npc_samurai', 信使:'npc_samurai' };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  function state(s) { if (!s.flags) s.flags = {}; return s.flags.hito || (s.flags.hito = { n:1, L:[] }); }
  function node(k) { return window.V7Kuni && V7Kuni.K && V7Kuni.K.by[k]; }
  function name(k) { return node(k) ? node(k).n : '不知名之地'; }
  function route(a,b) { return window.V7Map && V7Map.route ? V7Map.route(a,b) : []; }
  function leg(a,b) { return window.V7Roads ? V7Roads.legDays(a,b) : 5; }
  function near(x,s) { var h = (s.flags || {}).kuni || 0; return h === x.a || h === x.b || x.seq.indexOf(h) >= 0; }
  function make(s,a,b,k) {
    var N = state(s), seq = route(a,b); if (seq.length < 2) return null;
    var i = N.n++, kind = KINDS[k], goods = node(a) && node(a).sp ? String(node(a).sp).split('、')[i % String(node(a).sp).split('、').length] : '山產';
    var x = { id:'t' + i, k:kind, nm:NAMES[i % NAMES.length], a:a, b:b, seq:seq, i:0, d:0, n:leg(seq[0],seq[1]), t:0, traded:0, heard:0, goods:goods };
    N.L.push(x); return x;
  }
  function landCount(s, land) { return state(s).L.filter(function (x) { return node(x.a) && node(x.a).land === land; }).length; }
  function seed(s) {
    if (!window.V7Kuni || !V7Kuni.K || !window.V7Map) return;
    var h = (s.flags || {}).kuni || 0, q = node(h); if (!q) return;
    var target = q.land === 'cn' ? 10 : 16, list = V7Kuni.K.kuni.filter(function (x) { return x.land === q.land; }), tries = 0;
    while (landCount(s,q.land) < target && tries++ < target * 5) {
      var a = list[Math.floor(Math.random()*list.length)], b = list[Math.floor(Math.random()*list.length)];
      if (a.i !== b.i) make(s,a.i,b.i,Math.floor(Math.random()*KINDS.length));
    }
    var count = state(s).L.filter(function (x) { return near(x,s); }).length;
    while (count < 4 && tries++ < 100) {
      var a2 = list[Math.floor(Math.random()*list.length)], b2 = list[Math.floor(Math.random()*list.length)];
      if (a2.i !== b2.i && make(s,a2.i,b2.i,Math.floor(Math.random()*KINDS.length))) count++;
    }
  }
  function position(x) {
    var a = x.seq[x.i], b = x.seq[Math.min(x.i+1,x.seq.length-1)];
    return window.V7Map.along(a,b,Math.max(0.03,Math.min(1,x.d/Math.max(1,x.n))));
  }
  function tick(s) {
    if (!s || !window.V7Kuni || !V7Kuni.K) return;
    var N = state(s); way(s);
    N.L.slice().forEach(function (x) {
      if (x.esc || ++x.d < x.n) return;
      x.i++; x.d = 0;
      if (x.i >= x.seq.length-1) { N.L = N.L.filter(function (y) { return y.id !== x.id; }); return; }
      x.n = leg(x.seq[x.i],x.seq[x.i+1]);
    });
    var key = s.year + ':' + s.month;
    if (N.fm !== key && N.L.some(function (x) { return x.k === '藝人' && near(x,s); })) { N.fm = key; s.stats.名望 = Math.min(100,(s.stats.名望||0)+1); V7Hyojo.toast('路上的藝人把你的事編進曲子，名望 +1。'); }
    seed(s);
  }
  function info(s,id) {
    var x = state(s).L.filter(function (y) { return y.id === id; })[0];
    if (!x) return '這位行人已經離開。';
    var left = x.n-x.d; for (var i=x.i+1;i<x.seq.length-1;i++) left += leg(x.seq[i],x.seq[i+1]);
    var text = x.k === '行商' ? '帶著「'+esc(x.goods)+'」往來兩地。' : x.k === '商隊' ? '幾位商旅結伴同行。' : x.k === '浪人' ? '在各地閒晃，尋人切磋。' : x.k === '雲遊僧' ? '行腳四方，收集各地傳聞。' : x.k === '藝人' ? '沿路獻藝，博人一笑。' : x.k === '信使' ? '正趕著送信。' : '離家出門，沿路歇腳。';
    return '<div style="display:flex;gap:10px;align-items:center"><span style="font-size:32px">🧍</span><div><b>'+esc(x.nm)+'</b>（'+esc(x.k)+'）<br>'+text+'<br>'+esc(name(x.a))+' → '+esc(name(x.b))+'，約 '+left+' 日</div></div><div style="margin-top:8px"><button class="btn-primary" data-tb="talk"'+(x.t?' disabled':'')+'>攀談</button>'+
      (x.k==='行商' ? '<button class="btn-primary" data-tb="trade"'+(x.traded?' disabled':'')+'>交易一次</button> <button class="btn-primary" data-tb="price">打聽行情</button>' : '')+
      (x.k==='商隊' ? '<button class="btn-primary" data-tb="escort">護送</button>' : '')+
      (x.k==='浪人' ? '<button class="btn-primary" data-tb="spar">切磋</button> <button class="btn-primary" data-tb="invite">邀談</button>' : '')+'</div>';
  }
  function bind(box,id) { if (!box) return; box.querySelectorAll('[data-tb]').forEach(function (b) { b.onclick = function () { act(id,b.getAttribute('data-tb')); }; }); }
  var ICON = { 行商:'商', 商隊:'隊', 浪人:'浪', 雲遊僧:'僧', 藝人:'藝', 農民:'農', 信使:'信' };
  var SAY = {
    行商:['「這一擔是剛收的，到下一站就能翻個價。」','「路上稅關多了兩處，生意難做啊。」'], 商隊:['「人多好壯膽，前頭那段山路不太平。」','「貨要趕在月底前送到，晚了要賠錢。」'],
    浪人:['「主家沒了，刀還在。走到哪算哪。」','「聽說這一帶有位高手，不知在不在家。」'], 雲遊僧:['「施主眉間有風塵，歇一歇再走吧。」','「昨夜宿在破廟，聽見有人半夜運糧。」'],
    藝人:['「下一場在城下，客官可要來捧個場！」','「我這曲子，是跟一位盲眼婆婆學的。」'], 農民:['「今年的水還算夠，就怕打仗踩壞了田。」','「家裡老母病了，進城抓副藥。」'], 信使:['「急件在身，恕不久留！」','「這匹馬再跑一站就該換了。」'] };
  function pay(x, s, days, then) { x.done = 1; if (days) G.advanceDays(days); then(G.state); }
  async function escort(x) {
    busy = true; try { x.esc = 1; await V7Map.trip(x.b); var s = G.state; state(s).L = state(s).L.filter(function (y) { return y.id !== x.id; });
      if ((s.flags.kuni || 0) === x.b) { var g = 30 + 20 * x.seq.length; s.gold += g; s.stats.名望 = Math.min(100, (s.stats.名望 || 0) + 1); V7Hyojo.toast('商隊平安抵達' + name(x.b) + '，謝禮 ' + g + ' 貫、名望 +1。'); } else V7Hyojo.toast('中途分道，商隊自行上路了。');
    } finally { busy = false; if (R) R(); V7Map.open(null); }
  }
  function act(id,what) {
    var s=G&&G.state, x=s&&state(s).L.filter(function(y){return y.id===id;})[0]; if(!x||busy)return;
    if (!near(x,s)) { V7Hyojo.toast('離得太遠，走到同一條路上才碰得到。'); return; }
    if (x.done && (what==='spar'||what==='invite'||what==='escort')) { V7Hyojo.toast('對方已經準備上路了。'); return; }
    if (what==='escort') { escort(x); return; }
    if (what==='talk') { x.t=1; V7Hyojo.toast(x.nm+word(x)); if (x.k==='雲遊僧'&&window.V7Intel&&V7Intel.learn) V7Intel.learn(s,x.b); }
    else if (what==='price') { x.heard=1; V7Hyojo.toast(name(x.a)+'的「'+x.goods+'」行情約 '+(12+(x.a*7%19))+' 貫。'); }
    else if (what==='trade'&&!x.traded) { var cost=18+(x.a*7%19); if(s.gold<cost){V7Hyojo.toast('盤纏不足，買不起這批貨。');return;} s.gold-=cost; s.flags.cargo=s.flags.cargo||{}; var c=s.flags.cargo, o=c[x.a]||{n:0,p:0}; c[x.a]={n:o.n+1,p:(o.n*o.p+cost)/(o.n+1)}; x.traded=1; V7Hyojo.toast('買下「'+x.goods+'」一擔，花 '+cost+' 貫。'); }
    else if (what==='spar') pay(x,s,1,function(z){ var w=Math.random()*100<45+(z.stats.武藝||0)/2; if(w)z.stats.武藝=Math.min(100,(z.stats.武藝||0)+1); V7Hyojo.toast(w?'切磋一日，略勝半招，武名 +1。':'切磋一日，輸了半招，對方抱拳而去。'); });
    else if (what==='invite') pay(x,s,1,function(z){ var w=Math.random()*100<30+(z.stats.名望||0)/2; if(w)z.stats.名望=Math.min(100,(z.stats.名望||0)+1); V7Hyojo.toast(w?'對飲一日，相談甚歡，名望 +1。':'話不投機，各自散了。'); });
    if(R)R(); if(window.V7Map)V7Map.open(null);
  }
  function tokens(s,on) {
    if(!window.V7Map||!window.V7Kuni||!V7Kuni.K)return [];
    var land=V7Map.land, center=V7Map.flag(), L=[];
    state(s).L.forEach(function(x){ if(x.esc||!node(x.seq[x.i])||node(x.seq[x.i]).land!==land)return; var p=position(x); L.push({id:x.id,d:'hito:'+x.id,x:p[0],y:p[1],spr:SPR[x.k]||'npc_samurai',person:1,n:x.nm,col:'#d7b878',ic:ICON[x.k]||'人'}); });
    if(window.innerWidth<=600 && L.length>30) L=L.slice().sort(function(a,b){return Math.hypot(a.x-center[0],a.y-center[1])-Math.hypot(b.x-center[0],b.y-center[1]);}).slice(0,30);
    return L;
  }
  function panel() {
    var old=document.getElementById('ht-ov'); if(old)old.remove();
    var e=document.createElement('div'); e.id='ht-ov'; e.style.cssText='position:fixed;inset:0;z-index:8800;background:#0009;display:flex;align-items:center;justify-content:center;padding:10px;box-sizing:border-box';
    var L=G&&G.state?state(G.state).L:[];
    e.innerHTML='<div style="width:min(94vw,560px);max-height:88vh;overflow:auto;background:#241d16;color:#f4ead6;border:2px solid #a9843f;border-radius:10px;padding:14px;box-sizing:border-box"><button data-close style="float:right">關閉</button><h3>路上行人</h3>'+L.filter(function(x){return near(x,G.state);}).map(function(x){return '<p>'+esc(x.nm)+'（'+esc(x.k)+'）：'+esc(name(x.a))+' → '+esc(name(x.b))+'</p>';}).join('')+'</div>';
    document.body.appendChild(e); e.querySelector('[data-close]').onclick=close;
  }
  function open(){opened=true;panel();}
  function close(){opened=false;var e=document.getElementById('ht-ov');if(e)e.remove();}
  var FD = {};
  function word(x) { var L = (FD.say || {})[x.k], n = +x.id.slice(1) || 0; if (!L || !L.length) return SAY[x.k][n % 2]; var e = L[n % L.length], w = e[(n >> 3) % e.length]; return /^「/.test(w) ? w : '「' + w + '」'; }
  function way(s) { // 走進另一國時閃過一句當地見聞
    var N = state(s), k = (s.flags || {}).kuni || 0; if (N.at === k) return; var first = N.at == null; N.at = k; var e = (FD.way || {})[k]; if (first || !e) return;
    V7Hyojo.toast(name(k) + '　' + e[s.month >= 3 && s.month <= 8 ? 0 : s.month >= 9 && s.month <= 11 ? 1 : 2]);
  }
  function init(game,render){G=game;R=render; fetch('./data/v7_fudo.json').then(function (r) { return r.json(); }).then(function (j) { FD = j || {}; }).catch(function () {});if(G&&G.state)seed(G.state);}
  window.V7Hito={init:init,tokens:tokens,info:info,bind:bind,tick:tick,open:open,close:close,get busy(){return busy||opened;}};
})();
