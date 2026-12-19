// ===== v6.55 CMD-171：移動不被打斷／結算改小提示／事件改點擊開啟／抵達行動選單 =====
const SETK='tms_settle';
const settleToast=()=>{try{return localStorage.getItem(SETK)!=='full';}catch(e){return true;}};
let GLOG=[];try{GLOG=JSON.parse(localStorage.getItem('tms_log')||'[]');if(!Array.isArray(GLOG))GLOG=[];}catch(e){GLOG=[];}
function logAdd(lines){const t=(typeof calStr==='function')?calStr():'';for(const l of lines)GLOG.push(t+'　'+l);if(GLOG.length>300)GLOG=GLOG.slice(-300);try{localStorage.setItem('tms_log',JSON.stringify(GLOG));}catch(e){}}
function settleFold(){if(!settleToast()||!G.monthMsgs)return;const m=G.monthMsgs;G.monthMsgs=null;logAdd(m);toast((m[0]||'月結算')+(m[1]?'：'+m[1]:''),2800);}
// ---- 事件／劇情佇列：先擱置，顯示小提示，點了才開（一次一則）----
function holdCount(){const h=G.hq;return h?h.s.length+h.c.length+h.e.length+(h.m?1:0):0;}
function holdQ(){if(!G.hq)G.hq={s:[],c:[],e:[],m:null};const h=G.hq;
 const empty=!(G.storyQ&&G.storyQ.length)&&!(G.choiceQ&&G.choiceQ.length)&&!(G.evQ&&G.evQ.length)&&!G.monPend;
 if(G.noticeOpen){if(empty&&!G.dialog&&!G.trans&&(!G.overlay||G.overlay.type==='wmap'||G.overlay.type==='visit'))G.noticeOpen=false;return;}
 if(G.storyQ&&G.storyQ.length)h.s.push(...G.storyQ.splice(0));
 if(G.choiceQ&&G.choiceQ.length)h.c.push(...G.choiceQ.splice(0));
 if(G.evQ&&G.evQ.length)h.e.push(...G.evQ.splice(0));
 if(G.monPend){h.m=G.monPend;G.monPend=null;}}
function holdOpen(){const h=G.hq;if(!h)return;G.noticeOpen=true;SFX.ok();
 if(h.s.length){G.storyQ=(G.storyQ||[]).concat([h.s.shift()]);}
 else if(h.c.length){G.choiceQ=(G.choiceQ||[]).concat([h.c.shift()]);}
 else if(h.e.length){G.evQ=(G.evQ||[]);G.evQ.push(h.e.shift());}
 else if(h.m){G.monPend=h.m;h.m=null;}}
function holdLabel(){const h=G.hq;if(!h)return '';let name='';if(h.e.length&&typeof EVT_ALL!=='undefined'){const e=EVT_ALL.find(x=>x.id===h.e[0]);if(e)name=e.text[0];}
 const n=holdCount();return name?`📣 有事件：${name}`+(n>1?` +${n-1}`:''):`📣 有消息 ×${n}`;}
function noticeChip(){if(G.dialog||G.noticeOpen||!holdCount())return;const lab=holdLabel();button('notice',W/2-170,H-148,340,46,lab,()=>holdOpen(),{size:18,sel:true});}
// ---- 路人／妖魔：靠近只提示，點它才開 ----
{const _wu=wmUpdate;wmUpdate=function(w,L,dt){w.near2=null;
  const P=G.wmPtr;
  if(P&&P.new&&!G.dialog&&!G.trans){const[px,py]=L.U(w.nx,w.ny);let best=null,bd=32;
   for(const n of (w.np||[])){const[x,y]=L.U(n.nx,n.ny);const d=Math.hypot(x-P.x,y-6-P.y);if(d<bd&&Math.hypot(x-px,y-py)<120){bd=d;best={type:'npcmeet',n};}}
   for(const m of (w.mo||[]).concat(w.bo?[w.bo]:[])){if(m.dead)continue;const[x,y]=L.U(m.nx,m.ny);const d=Math.hypot(x-P.x,y-6-P.y);if(d<bd&&Math.hypot(x-px,y-py)<120){bd=d;best={type:'monmeet',m};}}
   if(!best)for(const mk of (w.mk||[])){if(!mk.alive)continue;const[x,y]=L.U(mk.nx,mk.ny);if(Math.hypot(x-P.x,y-P.y)<30&&Math.hypot(x-px,y-py)<130){G.wmPtr=null;w.path=[];wmFight(w,mk);return;}}
   if(best){G.wmPtr=null;w.path=[];w.nav=false;w.enc=false;G.overlay=best;SFX.ok();return;}}
  {const[sx,sy]=L.U(w.nx,w.ny);const sk=w.sk||(w.sk={x:sx,y:sy,t:0});
   if(w.path&&w.path.length&&!G.dialog&&!G.trans){if(Math.hypot(sx-sk.x,sy-sk.y)<1.5)sk.t+=dt;else{sk.x=sx;sk.y=sy;sk.t=0;}
    if(sk.t>.35){sk.t=0;const f=w.path.shift();if(f){[w.nx,w.ny]=L.N(f[0],f[1]);}}}
   else{sk.x=sx;sk.y=sy;sk.t=0;}}
  const r=_wu.apply(this,arguments);
  if(G.overlay&&G.overlay.type==='wmap'&&w.near2&&pressed.pgdn){const q=w.near2;G.overlay=q.k==='n'?{type:'npcmeet',n:q.n}:{type:'monmeet',m:q.m};SFX.ok();}
  return r;};}
// ---- 抵達：行動選單 ----
const _wmArr=wmArrive;
wmArrive=function(w,i){if(w.nav||w.enc||G.autoB)return _wmArr.apply(this,arguments);
 const K=kuniInit(),k=K[i];if(k.si>0&&G.beaten<k.si-1)return _wmArr.apply(this,arguments);
 if(k.si<0&&canTravel(i))return _wmArr.apply(this,arguments);
 w.blk[i]=1;w.path=[];w.gk='';w.nav=false;G.overlay={type:'arrmenu',i,back:{type:'wmap'}};SFX.ok();};
function drawArrMenu(o){const w=G.wm,K=kuniInit(),k=K[o.i],rows=[];if(!w){G.overlay=null;return;}
 rows.push({label:'進入'+k.n,sub:k.si>=0?'進入城鎮／迷宮':'逛街、商店、酒館招募、拜訪城主、接任務',btn:[{t:'進入',fn:()=>{G.overlay={type:'wmap'};delete w.blk[o.i];_wmArr.call(null,w,o.i);}}]});
 if(k.si>=1&&k.si<=7&&typeof FAM!=='undefined'){const f=FAM[k.si-1];
  rows.push({label:'拜訪家主：'+f.head,sub:'家主立繪・家族任務・好感度',btn:[{t:'拜訪',fn:()=>{openFamily(k.si-1);}}]});
  rows.push({label:'轉職：'+f.job,sub:'在家族頁選擇隊員轉成家傳職業',btn:[{t:'轉職',fn:()=>{openFamily(k.si-1);}}]});}
 if(holdCount())rows.push({label:'事件：'+holdLabel().replace('📣 ',''),sub:'這裡有劇情等著你',btn:[{t:'開啟',fn:()=>{G.overlay={type:'wmap'};holdOpen();}}]});
 if(typeof poiRows==='function')for(const rr3 of poiRows(o.i))rows.push(rr3);
 {const pi=portInfo(o.i);if(pi){for(const rr2 of shipRows())rows.push(rr2);const K2=kuniInit(),fare=fareOf(pi.r);rows.push({label:'搭船：前往'+K2[pi.to].n+'（'+(K2[pi.to].land==='jp'?'日本':'中原')+'）',sub:`${pi.r[2]}　航行 ${pi.r[3]} 日　船費 ${fare?fare+' 文':'免費（有自己的船）'}`,btn:[{t:fare?'搭船 '+fare:'搭船',dis:G.gold<fare,why:'船費不足',fn:()=>{G.overlay={type:'wmap'};sailTo(w,o.i);}}]});}}
 rows.push({label:'休息',sub:'全隊體力技力回復，過 1 日',btn:[{t:'休息',fn:()=>{healParty(1,1);advanceDay();SFX.heal();toast('休息一日，全隊回復',1600);}}]});
 rows.push({label:'離開',sub:'回到大地圖繼續走',btn:[{t:'離開',fn:()=>{G.overlay={type:'wmap'};}}]});
 drawList(o,`抵達${k.n}：要做什麼？`,rows,`${calStr()}　文錢 ${G.gold}`);}
// ---- 大地圖：提示、預計天數 ----
{const _dw=drawWmap;drawWmap=function(o){settleFold();holdQ();const r=_dw.apply(this,arguments);
  try{const w=G.wm;if(!w||G.overlay!==o)return r;const L=wmLay(),t=performance.now()/1000;
   if(w.path&&w.path.length){let len=0,[ax,ay]=L.U(w.nx,w.ny);for(const p of w.path){len+=Math.hypot(p[0]-ax,p[1]-ay);ax=p[0];ay=p[1];}
    const d=Math.max(1,Math.round(len/(.018*L.mw)));const e=w.path[w.path.length-1];otxt(`約 ${d} 日`,e[0],e[1]-18,15,'#ffe678','#2a1a10',4);}
   noticeChip();}catch(e){console.error('MOVDRAW '+e.message);}
  return r;};}
// ---- 總分派 ----
{const _od=overlayDraw;overlayDraw=function(){settleFold();holdQ();const o=G.overlay;
  if(o&&o.type==='arrmenu'){drawArrMenu(o);return;}
  if(o&&o.type==='logpage'){drawLogPage(o);return;}
  return _od.apply(this,arguments);};
 const _fu=fieldUpdate;fieldUpdate=function(dt){settleFold();holdQ();return _fu.apply(this,arguments);};
 const _fh=fieldHUD;fieldHUD=function(){const r=_fh.apply(this,arguments);if(!G.overlay&&!G.dialog)noticeChip();return r;};}
// ---- 戰後結算：1.6 秒自動收起 ----
{const _bu=battleUpdate;battleUpdate=function(dt){if(settleToast()&&B&&B.state==='win'&&B.t>1.6)pressed.ok=true;return _bu.apply(this,arguments);};}
// ---- 對話視窗：✕／ESC／點視窗外 都能關 ----
{const _dd=dialogDraw;dialogDraw=function(){const r=_dd.apply(this,arguments);const d=G.dialog;if(!d)return r;
  const skip=()=>{const f=d.onEnd;if(G.dialog===d)G.dialog=null;SFX.sel();if(f)f();};
  zone('dout',0,0,W,H-262,()=>{if((d.c||0)>8)skip();});
  button('dx',W-104,H-240,48,48,'✕',skip,{size:24});return r;};
 const _du=dialogUpdate;dialogUpdate=function(dt){const d=G.dialog;if(d&&pressed.back){pressed.back=false;const f=d.onEnd;G.dialog=null;SFX.sel();if(f)f();return;}return _du.apply(this,arguments);};}
// ---- 紀錄頁＋系統頁開關 ----
function drawLogPage(o){const x=150,y=56,w=W-300,h=H-112;panel(x,y,w,h,'紀錄（結算・戰後・事件）');
 o.off=o.off||0;const per=15,total=GLOG.length,maxOff=Math.max(0,total-per);o.off=clamp(o.off,0,maxOff);
 const rows=GLOG.slice().reverse().slice(o.off,o.off+per);
 if(!rows.length)txt('目前沒有紀錄。',x+40,y+110,20,'#f3e6c8');
 rows.forEach((l,i)=>fitTxt(l,x+36,y+92+i*30,w-72,17,'#f3e6c8'));
 button('logup',x+w-330,y+h-62,100,46,'▲',()=>{o.off=Math.max(0,o.off-per);SFX.sel();},{size:20});
 button('logdn',x+w-220,y+h-62,100,46,'▼',()=>{o.off=Math.min(maxOff,o.off+per);SFX.sel();},{size:20});
 button('logx',x+w-110,y+h-62,90,46,'離開',()=>{G.overlay=o.back||null;SFX.sel();},{size:20});
 if(pressed.back)G.overlay=o.back||null;}
{const _dm=drawMenu;drawMenu=function(o){const r=_dm.apply(this,arguments);if(o&&o.tab===4){const x=60,y=40,cy=y+78;
  button('settog',x+470,cy+450,390,56,settleToast()?'結算：角落小提示（點擊切換）':'結算：完整視窗（點擊切換）',()=>{try{localStorage.setItem(SETK,settleToast()?'full':'toast');}catch(e){}SFX.ok();},{size:18,sel:settleToast()});
  button('logbtn',x+880,cy+450,200,56,'📜 紀錄頁',()=>{G.overlay={type:'logpage',off:0,back:o};SFX.ok();},{size:19});}return r;};}

// ---- 對話背景＋說話者亮／聽者暗 ----
function dlgBGKey(d){const w=d.who||'';
 if(/^(劉備|關羽|趙雲|諸葛亮|曹操|周瑜|孫權|呂布)/.test(w)||/三國|蜀|魏|吳/.test(w))return 'dlg_tent';
 if(/織田|豐臣|秀吉|信長|德川|家康|武田|上杉|真田|伊達|本多/.test(w))return 'dlg_hall';
 if(/千利休|茶/.test(w))return 'dlg_tea';
 if(/港|船|渡|水手/.test(w))return 'dlg_port';
 if(/蝕月|大妖|頭目|影月/.test(w))return 'dlg_temple';
 return 'dlg_village';}
{const _dd=dialogDraw;dialogDraw=function(){const d=G.dialog;if(!d)return _dd.apply(this,arguments);
  const quick=G.autoB||G.dnav||G.grind||(G.wm&&(G.wm.nav||G.wm.enc));
  if(!quick&&!/結算|系統|提示/.test(d.who||'')){const k=dlgBGKey(d);if(bgCover(k,1,.38)){}}
  const r=_dd.apply(this,arguments);
  try{if(!quick&&G.party&&G.party[0]){const sp=speakerArt(d.who),hk=heroArtKey(G.party[0]),im=artImg(hk);
   if(im&&hk&&sp!==hk){const w=250,h=333,x=W-128-w,y=H-214-h-6;ctx.save();rr(ctx,x,y,w,h,10);ctx.clip();ctx.drawImage(im,x,y,w,h);ctx.fillStyle='rgba(8,5,14,.58)';ctx.fillRect(x,y,w,h);ctx.restore();rr(ctx,x,y,w,h,10);ctx.lineWidth=3;ctx.strokeStyle='rgba(240,180,76,.4)';ctx.stroke();}}}catch(e){}
  return r;};}

// ===== v6.57 CMD-172：路人只在點擊時互動、首頁列行動、行商稀有寶物、類別圖示 =====
function rareOf(n){if(!n||n.kind!=='merchant')return -1;if(n.rareJ===undefined)n.rareJ=(rnd()<.6)?Math.floor(rnd()*ELITE_EQ.length):-1;if(n.rareJ<0)return -1;if(G.flags&&G.flags['RARE_'+n.rareJ])return -1;return n.rareJ;}
const rarePrice=j=>Math.round(ELITE_EQ[j][4]*45);
function npcIcon(n){if(n.kind==='merchant')return '💰';if(n.kind==='general'||n.kind==='ronin')return '⚔';if(n.kind==='envoy'||n.kind==='ninja')return '❗';return '💬';}
drawNpcMeet=function(o){const n=o.n,k=NPCK[n.kind];const rows=[];const close=()=>{G.overlay={type:'wmap'};};
 const WHO={merchant:'行商。能買藥膏，偶爾帶著稀有寶物。',army:'行軍的友軍。能替隊伍補給。',envoy:'往來各國的使者。能打聽情報。',monk:'雲遊的僧人。能為隊伍祈福。',doctor:'遊方醫者。能診治傷勢。',ronin:'尋主的浪人。想與強者切磋。',ninja:'來歷不明的密探。會賣情報。',general:'一方名將。條件足夠可登用為家臣。'}[n.kind]||'路過的旅人。';
 const lines=n.kind==='general'?[`「${n.R[11]}」`]:[pick(k.lines)];
 rows.push({label:'這個人是誰',sub:WHO,btn:[]});
 const rj=rareOf(n);
 if(rj>=0){const r=ELITE_EQ[rj],pr=rarePrice(rj);rows.push({label:`★稀有：${r[0]}`,sub:`${r[1]}・${r[10]}　售價 ${pr} 文`,btn:[{t:'買 '+pr,dis:G.gold<pr,why:'文錢不足',fn:()=>{G.gold-=pr;const it=eliteEq(rj);addInv(it.n);G.flags=G.flags||{};G.flags['RARE_'+rj]=1;SFX.lvl();toast(`購入稀有「${it.n}」！`,2400);}}]});}
 if(n.kind==='merchant'){const it=itemKeyByName('清露藥膏');rows.push({label:'購買清露藥膏',sub:'行商特價 70 文',btn:[{t:'買 70',dis:G.gold<70||!it,why:'文錢不足',fn:()=>{G.gold-=70;G.items[it]=(G.items[it]||0)+1;SFX.ok();toast('購入清露藥膏 ×1');}}]});}
 if(n.kind==='general'){const R=n.R,has=G.ret&&G.ret.includes(R[0]),av=retAvail(R);rows.push({label:has?'已是家臣':'招募：登用',sub:`${R[1]}　統${R[3]} 武${R[4]} 智${R[5]}　特技「${R[8]}」${av?'':'（該國尚非我方領地）'}`,btn:has?[]:[{t:`登用 ${R[10]}`,dis:!av||(G.fame||0)<R[9]||G.gold<R[10],why:!av?'非我方領地':(G.fame||0)<R[9]?`名聲需 ${R[9]}`:'文錢不足',fn:()=>{G.gold-=R[10];G.ret=G.ret||[];G.ret.push(R[0]);SFX.lvl();close();say(R[0],[`「${R[11]}」`,`${R[0]}成為家臣！`]);}}]});}
 if(n.kind==='army')rows.push({label:'友軍補給',sub:'全隊回復 30% 體力',btn:[{t:'接受',fn:()=>{healParty(.3,.2);SFX.heal();close();say(n.name,['路上辛苦了，這些補給請收下。']);}}]});
 if(n.kind==='monk')rows.push({label:'祈福',sub:'全隊回復 15% 體力與技力',btn:[{t:'祈福',fn:()=>{healParty(.15,.15);SFX.heal();close();say(n.name,['願佛燈守護施主。']);}}]});
 if(n.kind==='doctor')rows.push({label:'診治',sub:'40 文：全隊體力全滿',btn:[{t:'診治 40',dis:G.gold<40,why:'文錢不足',fn:()=>{G.gold-=40;healParty(1,.3);SFX.heal();close();say(n.name,['好了，這幾天少動刀劍。']);}}]});
 if(n.kind==='ronin')rows.push({label:'切磋',sub:'全隊經驗 +40，體力 -10%',btn:[{t:'切磋',fn:()=>{for(const h of G.roster)if(h.joined)h.exp+=40;applyFx({hp:-10});SFX.ok();close();say(n.name,['好身手！下次再來較量。']);}}]});
 if(n.kind==='envoy'||n.kind==='ninja')rows.push({label:'打聽情報',sub:'名聲 +12、文錢 +60',btn:[{t:'打聽',fn:()=>{applyFx({fame:12,gold:60});SFX.ok();close();say(n.name,['天下大勢，我告訴你一二。']);}}]});
 rows.push({label:'交談',sub:'聽聽對方怎麼說',btn:[{t:'交談',fn:()=>{close();say(n.name,lines);}}]});
 rows.push({label:'送禮',sub:'100 文：名聲 +3',btn:[{t:'送禮 100',dis:G.gold<100,why:'文錢不足',fn:()=>{G.gold-=100;applyFx({fame:3});SFX.ok();toast(n.name+'收下了禮物，很高興');}}]});
 rows.push({label:'離開',sub:'繼續趕路',btn:[{t:'離開',fn:close}]});
 drawList(o,`${n.name}（${n.kind==='general'?n.title:k.n}）`,rows,`正在${n.task||'趕路'}`);};
// 大地圖：路人類別圖示＋行商稀有寶物角落提示（不停下、不擋路）
{const _dw=drawWmap;drawWmap=function(o){const r=_dw.apply(this,arguments);
  try{const w=G.wm;if(!w||G.overlay!==o||!w.np)return r;const L=wmLay(),t=performance.now()/1000,[px,py]=L.U(w.nx,w.ny);let near=null;
   for(const n of w.np){const[x,y]=L.U(n.nx,n.ny);const ic=npcIcon(n),rj=rareOf(n);
    if(rj>=0){ctx.fillStyle='#e8b030';ctx.fillRect(x-7,y-36+Math.sin(t*4+n.seed)*1.5,14,10);ctx.strokeStyle='#5a3a10';ctx.lineWidth=1.5;ctx.strokeRect(x-7,y-36+Math.sin(t*4+n.seed)*1.5,14,10);ctx.fillStyle='#fff3b0';ctx.fillRect(x-2,y-33+Math.sin(t*4+n.seed)*1.5,4,4);if(Math.hypot(x-px,y-py)<80&&(!near||true))near=[n,rj];}
    else txt(ic,x+13,y-20,15,'#fff','center',900);}
   if(near){const[n,rj]=near;button('merchchip',W-440,76,420,44,`💰 行商人帶著「${ELITE_EQ[rj][0]}」（稀有）`,()=>{G.overlay={type:'npcmeet',n};SFX.ok();},{size:17,sel:true});}}catch(e){console.error('NPCICON '+e.message);}
  return r;};}

// ===== v6.58 CMD-173：坐船（港口搭船／自動走到港口搭船）=====
function portInfo(i){const K=kuniInit();for(const r of ROADS){if(K[r[0]].land!==K[r[1]].land){if(r[0]===i)return{to:r[1],r};if(r[1]===i)return{to:r[0],r};}}return null;}
function hasShip(){return G.origin==='pirate'||!!(G.biz&&G.biz.kaisen>0)||!!(G.party&&G.party.some(h=>h.job==='pirate'));}
function fareOf(r){return hasShip()?0:r[3]*40;}
function sailTo(w,i,quiet){const p=portInfo(i),K=kuniInit();if(!p)return false;const to=p.to,fare=fareOf(p.r);
 const why=canTravel(to);if(why){SFX.no();toast(why,2600);w.nav=false;return false;}
 if(G.gold<fare){SFX.no();toast(`船費不足（需 ${fare} 文），停在港口`,2800);w.nav=false;return false;}
 G.gold-=fare;for(let d=0;d<p.r[3];d++)advanceDay();lifeInit().st.vis[to]=1;G.kuni=to;
 toast(`搭船前往${K[to].n}（${K[to].land==='jp'?'日本':'中原'}），${fare?`船費 ${fare} 文`:'自有船隻免船費'}，航行 ${p.r[3]} 日`,3600);
 SFX.ok();G.overlay=null;openWmap();const w2=G.wm;if(w2){w2.blk[to]=1;w2.path=[];if(!quiet&&!w.nav){G.overlay={type:'arrmenu',i:to,back:{type:'wmap'}};}}return true;}
{const _wa=wmArrive;wmArrive=function(w,i){if(w.seaQ&&portInfo(i)&&(w.nav||w.enc)){w.seaQ=false;sailTo(w,i,true);return;}return _wa.apply(this,arguments);};
 const _wu=wmUpdate;wmUpdate=function(w,L,dt){
  if(w.nav&&!w.path.length&&!G.dialog&&!G.trans&&!(G.overlay&&G.overlay.type!=='wmap')){const q=wmQuest(),K=kuniInit();
   if(q>=0&&K[q].land!==w.land){const pi=w.nodes.find(i=>portInfo(i));
    if(pi!=null){if(wmNear(w,L)===pi){w.seaQ=true;delete w.blk[pi];wmArrive(w,pi);return;}
     w.path=wmPath(w,L,L.pos[pi][0],L.pos[pi][1]);w.seaQ=true;toast('前往港口，準備搭船',1600);}}}
  return _wu.apply(this,arguments);};
 const _dw=drawWmap;drawWmap=function(o){const r=_dw.apply(this,arguments);
  try{const w=G.wm;if(!w||G.overlay!==o)return r;const L=wmLay();wmSetup(w,L);const t=performance.now()/1000;
   for(const i of w.nodes){const p=portInfo(i);if(!p)continue;const pp=L.pos[i];if(!pp)continue;const[x,y]=pp,b=Math.sin(t*2.2)*2;
    ctx.save();ctx.translate(x+(x>W/2?-30:30),y-26+b);ctx.fillStyle='#2a6ac8';ctx.beginPath();ctx.moveTo(-14,4);ctx.lineTo(14,4);ctx.lineTo(9,12);ctx.lineTo(-9,12);ctx.closePath();ctx.fill();ctx.fillStyle='#fff3d0';ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(11,2);ctx.lineTo(0,2);ctx.closePath();ctx.fill();ctx.strokeStyle='#1a1020';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
    otxt('港',x+(x>W/2?-30:30),y+22+b,13,'#cfe8ff','#10243a',4);}}catch(e){console.error('SEADRAW '+e.message);}
  return r;};}

// ===== v6.59 CMD-174：海上航行（有船可自行開船）＋海賊寨＋巡航海賊船 =====
const SEABASE=[
 {id:'jp_seto',land:'jp',name:'瀨戶內・村上寨',box:[32,56,44,68],boss:'村上寨主',art:'boss_oni',desc:'瀨戶內海的島嶼水寨，專收過路的買路錢。',rec:['村上武吉','能島水寨頭目','伊予',70,88,62,50,72,'突擊']},
 {id:'jp_gen',land:'jp',name:'玄界灘・松浦寨',box:[0,38,9,52],boss:'松浦寨主',art:'boss_kaji',desc:'玄界灘的浪人水寨，劫的多是遠渡的商船。',rec:['松浦水夫頭','玄界灘浪人頭','筑前',64,84,48,40,60,'突擊']},
 {id:'jp_coral',land:'jp',name:'珊瑚外海・潮鳴寨',box:[14,86,30,98],boss:'潮鳴寨主',art:'boss_umibozu',desc:'珊瑚潮窟外海的礁上寨，據說與潮燈家有舊怨。',rec:['潮鳴舵手','珊瑚外海舵手','薩摩',60,80,55,44,62,'撫民']},
 {id:'cn_river',land:'cn',name:'長江・錦帆寨',box:[62,62,78,70],boss:'錦帆寨主',art:'boss_oni',desc:'長江上的江賊水寨，帆船皆繫錦緞，出手闊綽。',rec:['甘寧','錦帆賊首領','建業',74,96,58,38,70,'突擊']},
 {id:'cn_east',land:'cn',name:'東海島・蓬萊寨',box:[88,48,100,64],boss:'蓬萊寨主',art:'boss_onmyoji',desc:'東海孤島上的海寨，島主通曉風浪與海圖。',rec:['蓬萊海圖師','東海島航海士','吳',58,70,80,60,64,'算策']},
 {id:'cn_south',land:'cn',name:'南海・珠崖寨',box:[66,86,84,98],boss:'珠崖寨主',art:'boss_fox',desc:'南海珠崖外的水寨，專劫珠貨與香料商船。',rec:['珠崖水老大','南海水寨頭目','番禺',62,82,52,44,60,'突擊']}];
{const have=new Set(RET.map(r=>r[0]));for(const b of SEABASE){const r=b.rec;if(have.has(r[0]))continue;RET.push([r[0],r[1],r[2],r[3],r[4],r[5],r[6],r[7],r[8],0,200,'海上討生活，跟著大人混口飯吃也不錯。']);}}
function seaFl(){G.flags=G.flags||{};return G.flags;}
function ownedBase(){return SEABASE.some(b=>seaFl()['BASE_'+b.id]);}
// 擴充 hasShip：租船、買船、自己的寨
{const _hs=hasShip;hasShip=function(){const f=seaFl();return _hs.apply(this,arguments)||!!f.OWNSHIP||(f.RENT_UNTIL||0)>G.day||ownedBase();};}
function seaDist(w,L,x,y){let nd=1e9,rd=1e9;for(const i of w.nodes){const p=L.pos[i];if(p)nd=Math.min(nd,Math.hypot(p[0]-x,p[1]-y));}
 for(const[a,b]of w.rd){const A=L.pos[a],B=L.pos[b];if(!A||!B)continue;const dx=B[0]-A[0],dy=B[1]-A[1],l2=dx*dx+dy*dy||1;let t=((x-A[0])*dx+(y-A[1])*dy)/l2;t=t<0?0:t>1?1:t;rd=Math.min(rd,Math.hypot(x-A[0]-t*dx,y-A[1]-t*dy));}return[nd,rd];}
function isSea(w,L,x,y){if(x<L.mx+6||x>L.mx+L.mw-6||y<L.my+6||y>L.my+L.mh-6)return false;const[nd,rd]=seaDist(w,L,x,y);return nd>78&&rd>52;}
const SEASPOT={};
function baseSpot(b,w,L){if(SEASPOT[b.id])return SEASPOT[b.id];let best=null,bc=-1;const[x0,y0,x1,y1]=b.box;
 for(let nx=x0;nx<=x1;nx+=1)for(let ny=y0;ny<=y1;ny+=1){const[px,py]=L.U(nx,ny);const[nd,rd]=seaDist(w,L,px,py);const c=Math.min(nd,rd*1.4);if(c>bc){bc=c;best=[nx,ny];}}
 SEASPOT[b.id]=best||[(x0+x1)/2,(y0+y1)/2];return SEASPOT[b.id];}
function seaSetup(w,L){if(w._seaLand===w.land&&w.ps)return;w._seaLand=w.land;const bs=SEABASE.filter(b=>b.land===w.land);w.ps=[];
 bs.forEach((b,i)=>{const[nx,ny]=baseSpot(b,w,L);w.ps.push({nx:nx,ny:ny,tx:nx,ty:ny,seed:i*2.1,id:'ps'+i,alive:true,cd:0,from:b.id});});}
// ---- 海賊船巡航 ----
function seaStep(w,L,dt){if(!w.ps)return;const bs=SEABASE.filter(b=>b.land===w.land);
 for(const s of w.ps){if(!s.alive){s.rc=(s.rc||0)-dt;if(s.rc<=0){s.alive=true;const b=bs[Math.floor(rnd()*bs.length)];const sp=baseSpot(b,w,L);s.nx=sp[0];s.ny=sp[1];s.tx=sp[0];s.ty=sp[1];}continue;}
  s.cd=Math.max(0,(s.cd||0)-dt);const d=Math.hypot(s.tx-s.nx,s.ty-s.ny);
  if(d<.4){const b=bs[Math.floor(rnd()*bs.length)];const sp=baseSpot(b,w,L);s.tx=sp[0]+(rnd()-.5)*6;s.ty=sp[1]+(rnd()-.5)*6;
   const[px,py]=L.U(s.tx,s.ty);if(!isSea(w,L,px,py)){s.tx=sp[0];s.ty=sp[1];}}
  else{const v=3.2*dt/Math.max(d,.01);s.nx+=(s.tx-s.nx)*Math.min(1,v);s.ny+=(s.ty-s.ny)*Math.min(1,v);}}}
// ---- 戰鬥：海賊船／海賊寨 ----
function seaFight(w,opt){const A=Math.max(2,Math.min(7,G.beaten+1));G._areaBak=G.area;G.area=A;G.bossOver=opt.boss?{name:opt.name,art:opt.art,base:opt.base,ship:opt.ship}:{ship:opt.ship};G.wmBack=true;G.overlay=null;G.safeT=1.2;w.path=[];
 startBattle({kind:pick(AREAS[1].pool),area:A},!!opt.boss);if(B)B.theme='coral';}
{const _eb=endBattle;endBattle=function(){const win=B&&B.state==='win',bo=G.bossOver;const r=_eb.apply(this,arguments);
  if(bo){try{if(win){if(bo.base){const bb=SEABASE.find(x=>x.id===bo.base);seaFl()['BASE_'+bo.base]=1;const g=400+120*G.beaten;G.gold+=g;addFame(15);toast(`攻下「${bb.name}」！文錢 +${g}，名聲 +15，寨成為自己的港口`,3600);}
    else if(bo.ship){const g=120+40*G.beaten;G.gold+=g;toast(`擊沉海賊船，繳獲 ${g} 文`,2400);}}}catch(e){console.error(e);}
   G.bossOver=null;if(G._areaBak!=null){G.area=G._areaBak;G._areaBak=null;}}return r;};}
// ---- 寨選單 ----
function drawBaseMenu(o){const b=SEABASE.find(x=>x.id===o.id),w=G.wm,rows=[];if(!b||!w){G.overlay={type:'wmap'};return;}
 const own=!!seaFl()['BASE_'+b.id],pirate=G.origin==='pirate'||G.party.some(h=>h.job==='pirate');
 const close=()=>{G.overlay={type:'wmap'};};
 rows.push({label:own?'這是你的寨':'寨主：'+b.boss,sub:b.desc,btn:[]});
 rows.push({label:'進寨：交易贓品',sub:'清露藥膏 ×3　120 文',btn:[{t:'買 120',dis:G.gold<120,why:'文錢不足',fn:()=>{const it=itemKeyByName('清露藥膏');if(!it)return;G.gold-=120;G.items[it]=(G.items[it]||0)+3;SFX.ok();toast('購入清露藥膏 ×3');}}]});
 rows.push({label:'進寨：賭贓品箱',sub:'200 文，開出 50～600 文不等',btn:[{t:'賭 200',dis:G.gold<200,why:'文錢不足',fn:()=>{G.gold-=200;const g=Math.round(50+rnd()*550);G.gold+=g;SFX.ok();toast(`贓品箱開出 ${g} 文`,2200);}}]});
 const has=G.ret&&G.ret.includes(b.rec[0]);
 rows.push({label:'進寨：招募海賊',sub:`${b.rec[0]}（${b.rec[1]}）　統${b.rec[3]} 武${b.rec[4]} 智${b.rec[5]}　200 文`,btn:has?[]:[{t:'招募 200',dis:G.gold<200,why:'文錢不足',fn:()=>{G.gold-=200;G.ret=G.ret||[];G.ret.push(b.rec[0]);SFX.lvl();toast(`${b.rec[0]}加入了`,2400);}}]});
 if(own)rows.push({label:'補給休息',sub:'自己的港口：全隊回復，過 1 日',btn:[{t:'休息',fn:()=>{healParty(1,1);advanceDay();SFX.heal();toast('在自己的港口休息，全隊回復',1800);}}]});
 else{rows.push({label:'攻寨',sub:'格子戰棋，海岸戰場，寨主當頭目；打下後成為自己的港口',btn:[{t:'攻寨',fn:()=>{close();seaFight(w,{boss:true,name:b.boss,art:b.art,base:b.id});}}]});
  if(pirate)rows.push({label:'接管寨',sub:'海賊出身／職業：不戰而接管，名聲 -3',btn:[{t:'接管',fn:()=>{seaFl()['BASE_'+b.id]=1;G.fame=(G.fame||0)-3;SFX.lvl();toast(`接管了「${b.name}」，成為自己的港口`,3000);}}]});}
 rows.push({label:'接委託：劫掠商船',sub:'航行 5 日，獲得 250～500 文，名聲 -3',btn:[{t:'接委託',fn:()=>{for(let i=0;i<5;i++)advanceDay();const g=Math.round(250+rnd()*250);G.gold+=g;G.fame=(G.fame||0)-3;SFX.ok();toast(`劫掠得手，獲得 ${g} 文`,2400);}}]});
 rows.push({label:'離開',sub:'回到海上',btn:[{t:'離開',fn:close}]});
 drawList(o,b.name,rows,`${calStr()}　文錢 ${G.gold}`);}
// ---- 租船／買船列（港口選單用）----
function shipRows(){const f=seaFl(),rows=[];if(hasShip())rows.push({label:'你有船',sub:'點海上任一點可自行航行（點寨、點港口也可）',btn:[]});
 else{rows.push({label:'租船',sub:'300 文，30 日內可自行開船',btn:[{t:'租 300',dis:G.gold<300,why:'文錢不足',fn:()=>{G.gold-=300;f.RENT_UNTIL=G.day+30;SFX.ok();toast('租到船了，30 日內可在海上自行航行',2600);}}]});
  rows.push({label:'買船',sub:'2500 文，永久有船',btn:[{t:'買 2500',dis:G.gold<2500,why:'文錢不足',fn:()=>{G.gold-=2500;f.OWNSHIP=1;SFX.lvl();toast('買下了自己的船！',2600);}}]});}return rows;}
// ---- 大地圖整合 ----
{const _ww=wmWalk;wmWalk=function(w,L,x,y){if(w&&w.boat)return 2;return _ww.apply(this,arguments);};
 const _wu=wmUpdate;wmUpdate=function(w,L,dt){seaSetup(w,L);seaStep(w,L,dt);const P=G.wmPtr;
  if(P&&P.new&&!G.dialog&&!G.trans&&G.overlay&&G.overlay.type==='wmap'){const[px,py]=L.U(w.nx,w.ny);
   // 點海賊船
   let tgt=null;for(const s of (w.ps||[])){if(!s.alive)continue;const[x,y]=L.U(s.nx,s.ny);if(Math.hypot(x-P.x,y-6-P.y)<30)tgt={k:'ship',s,x,y};}
   const bs=SEABASE.filter(b=>b.land===w.land);if(!tgt)for(const b of bs){const sp=baseSpot(b,w,L),[x,y]=L.U(sp[0],sp[1]);if(Math.hypot(x-P.x,y-P.y)<34)tgt={k:'base',b,x,y};}
   const sea=!tgt&&isSea(w,L,P.x,P.y);
   if(tgt||sea){if(!hasShip()){if(!w._noShipT||performance.now()-w._noShipT>2500){w._noShipT=performance.now();toast('沒有船：到港口租船／買船，或當海賊',2600);}G.wmPtr=null;}
    else{const near=w.nodes.some(i=>{const p=L.pos[i];return p&&Math.hypot(p[0]-px,p[1]-py)<50;});
     if(!w.boat&&!near){toast('請先到港口或海岸城登船',2000);G.wmPtr=null;}
     else{w.boat=true;w.nav=false;w.enc=false;w.gk='';const[tx,ty]=tgt?[tgt.x,tgt.y]:[P.x,P.y];w.path=[[tx,ty]];G.wmPtr=null;w.seaTgt=tgt;w.baseCd=0;SFX.sel();}}}
   else if(w.boat){ // 乘船時點城池／節點：直線航向
    let bn=null,bd=34;for(const i of w.nodes){const p=L.pos[i];if(!p)continue;const d=Math.hypot(p[0]-P.x,p[1]-P.y);if(d<bd){bd=d;bn=i;}}
    if(bn!=null){w.path=[[L.pos[bn][0],L.pos[bn][1]]];w.nav=false;w.enc=false;G.wmPtr=null;SFX.sel();}}}
  const r=_wu.apply(this,arguments);
  try{if(w.boat&&G.overlay&&G.overlay.type==='wmap'){const[px,py]=L.U(w.nx,w.ny);
   // 靠岸：到達節點即下船
   if(!w.path.length)for(const i of w.nodes){const p=L.pos[i];if(p&&Math.hypot(p[0]-px,p[1]-py)<16){w.boat=false;break;}}
   // 撞上海賊船
   for(const s of (w.ps||[])){if(!s.alive||s.cd>0)continue;const[x,y]=L.U(s.nx,s.ny);if(Math.hypot(x-px,y-py)<18){s.alive=false;s.rc=40;seaFight(w,{ship:1});return r;}}
   // 抵達寨
   if(!w.path.length&&!(w.baseCd>0)){for(const b of SEABASE.filter(b=>b.land===w.land)){const sp=baseSpot(b,w,L),[x,y]=L.U(sp[0],sp[1]);if(Math.hypot(x-px,y-py)<26){w.baseCd=5;G.overlay={type:'basemenu',id:b.id};SFX.ok();break;}}}}
  }catch(e){console.error('SEAUPD '+e.message);}
  return r;};
 const _od=overlayDraw;overlayDraw=function(){const o=G.overlay;if(o&&o.type==='basemenu'){drawBaseMenu(o);return;}return _od.apply(this,arguments);};
 const _dw=drawWmap;drawWmap=function(o){const r=_dw.apply(this,arguments);
  try{const w=G.wm;if(!w||G.overlay!==o)return r;const L=wmLay(),t=performance.now()/1000;
   for(const b of SEABASE.filter(b=>b.land===w.land)){const sp=baseSpot(b,w,L),[x,y]=L.U(sp[0],sp[1]),own=!!seaFl()['BASE_'+b.id];
    if(poiMed('poi_pirate',x,y,own?'#5ad0ff':'#c03030',own)){otxt(b.name,x,y+30,13,own?'#cfe8ff':'#ffd0c0','#1a0a0a',4);continue;}
    ctx.save();ctx.translate(x,y);ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(0,12,26,8,0,0,7);ctx.fill();ctx.fillStyle='#6a5a44';ctx.beginPath();ctx.ellipse(0,6,22,10,0,0,7);ctx.fill();ctx.strokeStyle='#2a2014';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#4a3a2a';ctx.fillRect(-10,-6,20,10);ctx.fillStyle=own?'#2a6ac8':'#7a1a1a';ctx.beginPath();ctx.moveTo(-13,-6);ctx.lineTo(0,-17);ctx.lineTo(13,-6);ctx.closePath();ctx.fill();
    ctx.fillStyle='#1a1a1a';ctx.fillRect(10,-26+Math.sin(t*3+x)*1,2,20);ctx.fillStyle=own?'#5ad0ff':'#111';ctx.fillRect(12,-26,12,8);if(!own)txt('☠',18,-22,9,'#fff','center',900);ctx.restore();
    otxt(b.name,x,y+26,13,own?'#cfe8ff':'#ffd0c0','#1a0a0a',4);}
   for(const s of (w.ps||[])){if(!s.alive)continue;const[x,y]=L.U(s.nx,s.ny),b=Math.sin(t*3+s.seed)*1.5;ctx.save();ctx.translate(x,y+b);ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(0,9,12,3,0,0,7);ctx.fill();
    ctx.fillStyle='#3a1a1a';ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(14,0);ctx.lineTo(9,9);ctx.lineTo(-9,9);ctx.closePath();ctx.fill();ctx.fillStyle='#e8d8c0';ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(11,-2);ctx.lineTo(0,-2);ctx.closePath();ctx.fill();ctx.fillStyle='#111';ctx.fillRect(-1,-18,2,18);ctx.fillRect(1,-18,8,5);ctx.restore();}
   const[px,py]=L.U(w.nx,w.ny);
   if(w.boat){ctx.save();ctx.translate(px,py+2+Math.sin(t*4)*1.5);ctx.fillStyle='#5a3a20';ctx.beginPath();ctx.moveTo(-18,0);ctx.lineTo(18,0);ctx.lineTo(12,11);ctx.lineTo(-12,11);ctx.closePath();ctx.fill();ctx.strokeStyle='#2a1a0a';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#f3ead0';ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(13,-3);ctx.lineTo(0,-3);ctx.closePath();ctx.fill();ctx.fillStyle='#2a1a0a';ctx.fillRect(-1,-22,2,22);ctx.restore();
    otxt('航行中　點海面或港口',W/2,H-100,15,'#cfe8ff','#10243a',4);}
   // 海賊船接近提示（角落，可繞開）
   const nearS=(w.ps||[]).find(s=>s.alive&&Math.hypot(L.U(s.nx,s.ny)[0]-px,L.U(s.nx,s.ny)[1]-py)<110);
   if(nearS&&w.boat)button('pshipchip',W-440,126,420,44,'⚠ 海賊船接近（點它迎戰，或改航線繞開）',()=>{const[x,y]=L.U(nearS.nx,nearS.ny);w.path=[[x,y]];SFX.sel();},{size:17,sel:true});
  }catch(e){console.error('SEADRAW2 '+e.message);}
  return r;};}

// ===== v6.60 CMD-175：水軍（海軍）＋山賊山寨＋黃巾軍 =====
// ---- 資料：水軍基地（海上，與海賊寨同法）----
const NAVYBASE=[
 {id:'jp_kuki',land:'jp',name:'九鬼水軍・鳥羽基地',box:[68,74,86,92],boss:'九鬼嘉隆',art:'boss_umibozu',desc:'志摩鳥羽的水軍本營，鐵甲大船列陣，專剿海賊。',rec:['九鬼嘉隆','志摩水軍大將','伊勢',78,86,76,66,74,'算策']},
 {id:'jp_mouri',land:'jp',name:'毛利水軍・嚴島基地',box:[22,56,34,64],boss:'毛利水軍大將',art:'boss_kaji',desc:'安藝嚴島外海的水軍基地，扼守瀨戶內海西口。',rec:['毛利水軍使','嚴島水軍使','安藝',70,80,70,60,66,'算策']},
 {id:'cn_wu',land:'cn',name:'東吳水軍・柴桑水寨',box:[70,76,86,88],boss:'東吳水軍都督',art:'boss_onmyoji',desc:'柴桑江上的水寨，樓船蒙衝連營數里。',rec:['東吳樓船將','柴桑水軍將','柴桑',74,82,78,62,72,'算策']},
 {id:'cn_jing',land:'cn',name:'荊州水軍・江陵水寨',box:[52,76,66,86],boss:'荊州水軍都督',art:'boss_fox',desc:'江陵城外的水寨，蒙衝鬥艦循漢水巡航。',rec:['荊州水軍副將','江陵水軍副將','江陵',70,78,66,58,64,'撫民']}];
// ---- 資料：山賊山寨、黃巾寨（掛在國節點旁，抵達該國選單可進）----
const LANDPOI=[
 {id:'m_ibuki',type:'mtn',land:'jp',node:'近江',off:[34,-26],name:'伊吹山寨',boss:'伊吹山賊頭',art:'boss_oni',desc:'伊吹山腰的木柵山寨，專劫北國街道的商隊。',rec:['伊吹野武士','山寨副頭目','近江',60,80,42,30,58,'突擊']},
 {id:'m_suzuka',type:'mtn',land:'jp',node:'伊勢',off:[-36,-26],name:'鈴鹿山寨',boss:'鈴鹿山賊頭',art:'boss_kaji',desc:'鈴鹿峠上的山寨，過關要先付買路錢。',rec:['鈴鹿關守','鈴鹿山賊','伊勢',58,76,44,32,56,'突擊']},
 {id:'m_kiso',type:'mtn',land:'jp',node:'信濃',off:[-38,26],name:'木曾黑嵐寨',boss:'木曾黑嵐',art:'boss_oni',desc:'木曾谷深處的山寨，霧起時連官軍都不敢進。',rec:['木曾獵頭','木曾獵頭目','信濃',62,82,40,30,55,'突擊']},
 {id:'m_katsu',type:'mtn',land:'jp',node:'大和',off:[36,24],name:'葛城山寨',boss:'石川五右衛門',art:'boss_fox',desc:'葛城山的大盜巢穴，據說專偷大名的寶物。',rec:['石川五右衛門','傳說大盜','大和',60,86,64,30,80,'突擊']},
 {id:'m_aso',type:'mtn',land:'jp',node:'肥後',off:[-34,-24],name:'阿蘇火口寨',boss:'阿蘇山賊王',art:'boss_kaji',desc:'阿蘇火山口邊的山寨，硫煙瀰漫易守難攻。',rec:['阿蘇火口守','火口山賊','肥後',58,78,36,30,52,'突擊']},
 {id:'m_taihang',type:'mtn',land:'cn',node:'晉陽',off:[-36,-24],name:'太行黑山寨',boss:'黑山張燕',art:'boss_oni',desc:'太行山中的黑山賊眾，號稱百萬，輕捷如飛。',rec:['張燕','黑山軍首領','晉陽',72,88,60,40,76,'突擊']},
 {id:'m_wo',type:'mtn',land:'cn',node:'宛',off:[34,24],name:'臥牛山寨',boss:'臥牛山寨主',art:'boss_kaji',desc:'臥牛山上的山寨，山勢如臥牛，寨主講義氣。',rec:['周倉','臥牛山壯士','宛',60,88,38,30,72,'突擊']},
 {id:'m_ba',type:'mtn',land:'cn',node:'漢中',off:[-36,22],name:'巴山寨',boss:'巴山寨主',art:'boss_fox',desc:'巴山深處的山寨，居高臨下專劫入蜀棧道。',rec:['巴山獵手','巴山獵手頭','漢中',56,76,40,30,54,'突擊']},
 {id:'m_wushan',type:'mtn',land:'cn',node:'江州',off:[36,-22],name:'巫山寨',boss:'巫山寨主',art:'boss_onmyoji',desc:'巫山十二峰間的山寨，煙雲出沒，行蹤難測。',rec:['巫山嚮導','巫山寨嚮導','江州',54,70,62,44,58,'算策']},
 {id:'m_long',type:'mtn',land:'cn',node:'天水',off:[-34,24],name:'隴山寨',boss:'隴山寨主',art:'boss_oni',desc:'隴山險道上的山寨，專劫西涼來的良馬。',rec:['隴山馬賊','隴山馬賊頭','天水',60,82,36,28,52,'突擊']},
 {id:'h_julu',type:'hj',land:'cn',node:'鄴',off:[34,24],name:'鉅鹿・太平道總壇',boss:'張角',art:'boss_onmyoji',desc:'「蒼天已死，黃天當立」，黃巾之亂的起點，大賢良師張角坐鎮。',last:1},
 {id:'h_guangzong',type:'hj',land:'cn',node:'南皮',off:[34,-22],name:'廣宗黃巾寨',boss:'張梁',art:'boss_kaji',desc:'人公將軍張梁的營寨，黃巾軍在冀州的主力。'},
 {id:'h_quyang',type:'hj',land:'cn',node:'濮陽',off:[-34,24],name:'曲陽黃巾寨',boss:'張寶',art:'boss_fox',desc:'地公將軍張寶的營寨，擅以妖術迷惑官軍。'},
 {id:'h_beihai',type:'hj',land:'cn',node:'北海',off:[-36,-22],name:'青州黃巾寨',boss:'管亥',art:'boss_oni',desc:'青州黃巾渠帥管亥的營寨，兵多勢眾。',rec:['管亥','青州黃巾渠帥','北海',64,90,36,24,60,'突擊']},
 {id:'h_yingchuan',type:'hj',land:'cn',node:'許昌',off:[36,22],name:'潁川黃巾寨',boss:'波才',art:'boss_kaji',desc:'潁川黃巾大帥波才的營寨，曾大敗官軍。',rec:['波才','潁川黃巾大帥','許昌',68,80,48,30,58,'突擊']}];
{const have=new Set(RET.map(r=>r[0]));for(const b of NAVYBASE.concat(LANDPOI)){const r=b.rec;if(!r||have.has(r[0]))continue;have.add(r[0]);RET.push([r[0],r[1],r[2],r[3],r[4],r[5],r[6],r[7],r[8],0,250,'跟著大人，總比在外頭討生活好。']);}}
function s3f(){G.flags=G.flags||{};return G.flags;}
function poiDone(p){return !!s3f()['POI_'+p.id];}
function hjActive(){return !s3f().HJ_DONE;}
function poiNode(p){const K=kuniInit();return K.findIndex(k=>k.n===p.node);}
function poiList(land){return LANDPOI.filter(p=>p.land===land&&(p.type!=='hj'||hjActive()||poiDone(p)));}
function poiAt(i){return LANDPOI.filter(p=>poiNode(p)===i&&(p.type!=='hj'||hjActive()||poiDone(p)));}
function hjLeft(){return LANDPOI.filter(p=>p.type==='hj'&&!poiDone(p)).length;}
function navyJoined(){return !!s3f().NAVYJOIN;}
function isPirate(){return G.origin==='pirate'||G.party.some(h=>h.job==='pirate')||ownedBase();}
function hostileNavy(){return isPirate()&&!navyJoined();}
// 水軍客將也算有船
{const _hs=hasShip;hasShip=function(){return _hs.apply(this,arguments)||navyJoined();};}
// ---- 水軍巡航船 ----
function nsSetup(w,L){if(w._nsLand===w.land&&w.ns)return;w._nsLand=w.land;w.ns=[];const bs=NAVYBASE.filter(b=>b.land===w.land);
 bs.forEach((b,i)=>{const sp=baseSpot(b,w,L);for(let k=0;k<2;k++)w.ns.push({nx:sp[0]+k*2,ny:sp[1]+k,tx:sp[0],ty:sp[1],seed:i*1.7+k,alive:true,cd:0,rc:0,home:b.id});});}
function nsStep(w,L,dt){if(!w.ns)return;const bs=NAVYBASE.filter(b=>b.land===w.land);
 for(const s of w.ns){if(!s.alive){s.rc-=dt;if(s.rc<=0){s.alive=true;const b=bs.find(x=>x.id===s.home)||bs[0],sp=baseSpot(b,w,L);s.nx=sp[0];s.ny=sp[1];s.tx=sp[0];s.ty=sp[1];}continue;}
  s.cd=Math.max(0,s.cd-dt);const d=Math.hypot(s.tx-s.nx,s.ty-s.ny);
  if(d<.4){const b=bs.find(x=>x.id===s.home)||bs[0],sp=baseSpot(b,w,L);s.tx=sp[0]+(rnd()-.5)*12;s.ty=sp[1]+(rnd()-.5)*12;const[px,py]=L.U(s.tx,s.ty);if(!isSea(w,L,px,py)){s.tx=sp[0];s.ty=sp[1];}}
  else{const v=2.8*dt/Math.max(d,.01);s.nx+=(s.tx-s.nx)*Math.min(1,v);s.ny+=(s.ty-s.ny)*Math.min(1,v);}}}
// ---- 戰鬥（山寨／黃巾寨／水軍）----
function s3Fight(w,opt){const A=Math.max(2,Math.min(7,G.beaten+1));G._areaBak=G.area;G.area=A;G.bossOver=opt;G.wmBack=true;G.overlay=null;G.safeT=1.2;w.path=[];
 startBattle({kind:pick(AREAS[opt.theme==='lava'?3:1].pool),area:A},!!opt.boss);if(B)B.theme=opt.theme||'coral';}
function poiWin(bo){const p=LANDPOI.find(x=>x.id===bo.poi);if(!p)return;const f=s3f();f['POI_'+p.id]=1;
 const g=(p.type==='hj'?500:350)+110*G.beaten;G.gold+=g;let fm=p.type==='hj'?18:10;
 if(f['Q_'+p.id]){G.gold+=500;fm+=10;f['Q_'+p.id]=0;toast(`討伐委託完成，額外賞金 500 文`,2800);}
 addFame(fm);toast(`攻下「${p.name}」！文錢 +${g}，名聲 +${fm}`,3600);
 if(p.type==='hj'){const left=hjLeft();if(left===0){f.HJ_DONE=1;G.gold+=2000;addFame(40);setTimeout(()=>toast('黃巾之亂平定！朝廷賞賜 2000 文，名聲 +40',4200),3800);}
  else setTimeout(()=>toast(`黃巾軍勢漸衰，尚餘 ${left} 座營寨`,3000),3800);}}
function navyWin(bo){const f=s3f();if(bo.ship){const g=110+35*G.beaten;G.gold+=g;if(isPirate()){addFame(4);}else G.fame=(G.fame||0)-6;toast(`擊退水軍巡邏艦，繳獲 ${g} 文`,2400);}
 else if(bo.nb){const g=300+100*G.beaten;G.gold+=g;if(isPirate())addFame(8);else G.fame=(G.fame||0)-10;toast(`擊敗水軍基地守將，文錢 +${g}`,3000);}}
{const _eb=endBattle;endBattle=function(){const bo=G.bossOver,win=B&&B.state==='win';const r=_eb.apply(this,arguments);
  try{if(bo&&win){if(bo.poi)poiWin(bo);else if(bo.nb||bo.navyShip)navyWin(bo.navyShip?{ship:1}:bo);
   else if(bo.base&&s3f().NQ===bo.base){const f=s3f();f.NQ=null;G.gold+=600;addFame(20);setTimeout(()=>toast('水軍討伐委託完成：賞金 600 文，名聲 +20',3200),3700);}
   else if(bo.ship&&navyJoined()){addFame(3);}}}catch(e){console.error('S3WIN '+e.message);}
  return r;};}
// ---- 水軍基地選單 ----
function drawNavyMenu(o){const b=NAVYBASE.find(x=>x.id===o.id),w=G.wm,rows=[],f=s3f();if(!b||!w){G.overlay={type:'wmap'};return;}
 const close=()=>{G.overlay={type:'wmap'};},joined=navyJoined(),pir=isPirate();
 rows.push({label:'基地長官：'+b.boss,sub:b.desc+(joined?'　（你是客將）':pir?'　（水軍視你為海賊）':''),btn:[]});
 const price=joined?90:150;
 rows.push({label:'補給：清露藥膏 ×3',sub:(joined?'客將價 ':'一般價 ')+price+' 文',btn:[{t:'買 '+price,dis:G.gold<price,why:'文錢不足',fn:()=>{const it=itemKeyByName('清露藥膏');if(!it)return;G.gold-=price;G.items[it]=(G.items[it]||0)+3;SFX.ok();toast('購入清露藥膏 ×3');}}]});
 const has=G.ret&&G.ret.includes(b.rec[0]);
 rows.push({label:'招募水軍將領：'+b.rec[0],sub:`${b.rec[1]}　統${b.rec[3]} 武${b.rec[4]} 智${b.rec[5]}　250 文`,btn:has?[]:[{t:'招募 250',dis:G.gold<250||pir&&!joined,why:pir&&!joined?'水軍不接納海賊':'文錢不足',fn:()=>{G.gold-=250;G.ret=G.ret||[];G.ret.push(b.rec[0]);SFX.lvl();toast(`${b.rec[0]}加入了`,2400);}}]});
 if(!joined)rows.push({label:'投效水軍',sub:pir?'你是海賊身分，水軍不收':'成為客將：免費乘船、討伐海賊有賞，名聲 +5',btn:pir?[]:[{t:'投效',fn:()=>{f.NAVYJOIN=1;addFame(5);SFX.lvl();toast(`你成為「${b.name}」的客將，可免費乘船`,3000);}}]});
 else{const tg=SEABASE.filter(x=>x.land===b.land&&!f['BASE_'+x.id]);const cur=f.NQ&&SEABASE.find(x=>x.id===f.NQ);
  if(cur)rows.push({label:'委託進行中：討伐'+cur.name,sub:'攻下該寨回來領賞（賞金 600 文，名聲 +20）',btn:[]});
  else if(tg.length)rows.push({label:'接委託：討伐海賊',sub:'目標：'+tg[0].name+'　賞金 600 文，名聲 +20',btn:[{t:'接委託',fn:()=>{f.NQ=tg[0].id;SFX.ok();toast(`委託：討伐「${tg[0].name}」`,2800);}}]});
  else rows.push({label:'海賊已肅清',sub:'這一帶的海賊寨都已被攻下',btn:[]});
  rows.push({label:'退出水軍',sub:'交還客將身分',btn:[{t:'退出',fn:()=>{f.NAVYJOIN=0;f.NQ=null;toast('已退出水軍',1800);}}]});}
 if(!joined)rows.push({label:'攻擊基地',sub:'與守將交戰（海岸戰場）'+(pir?'，名聲 +8':'，名聲 -10'),btn:[{t:'交戰',fn:()=>{close();s3Fight(w,{boss:true,name:b.boss,art:b.art,nb:b.id,theme:'coral'});}}]});
 rows.push({label:'離開',sub:'回到海上',btn:[{t:'離開',fn:close}]});
 drawList(o,b.name,rows,`${calStr()}　文錢 ${G.gold}`);}
// ---- 山寨／黃巾寨選單 ----
function drawPoiMenu(o){const p=LANDPOI.find(x=>x.id===o.id),w=G.wm,rows=[],f=s3f();if(!p||!w){G.overlay={type:'wmap'};return;}
 const close=()=>{G.overlay={type:'wmap'};},done=poiDone(p),hj=p.type==='hj';
 const others=LANDPOI.filter(x=>x.type==='hj'&&!x.last&&!poiDone(x)).length,locked=p.last&&others>0;
 rows.push({label:(done?'已討伐：':hj?'黃巾渠帥：':'寨主：')+p.boss,sub:p.desc,btn:[]});
 if(done){rows.push({label:'留下的營寨',sub:'營寨已空，可在此歇腳，全隊回復，過 1 日',btn:[{t:'休息',fn:()=>{healParty(1,1);advanceDay();SFX.heal();toast('在營寨歇腳，全隊回復',1800);}}]});
  if(p.rec){const has=G.ret&&G.ret.includes(p.rec[0]);if(!has)rows.push({label:'收編：'+p.rec[0],sub:`${p.rec[1]}　統${p.rec[3]} 武${p.rec[4]} 智${p.rec[5]}　250 文`,btn:[{t:'收編 250',dis:G.gold<250,why:'文錢不足',fn:()=>{G.gold-=250;G.ret=G.ret||[];G.ret.push(p.rec[0]);SFX.lvl();toast(`${p.rec[0]}加入了`,2400);}}]});}}
 else{
  if(!hj){rows.push({label:'進寨：黑市',sub:'清露藥膏 ×3　100 文（贓物價）',btn:[{t:'買 100',dis:G.gold<100,why:'文錢不足',fn:()=>{const it=itemKeyByName('清露藥膏');if(!it)return;G.gold-=100;G.items[it]=(G.items[it]||0)+3;SFX.ok();toast('購入清露藥膏 ×3');}}]});
   const has=G.ret&&G.ret.includes(p.rec[0]);rows.push({label:'進寨：招募山賊',sub:`${p.rec[0]}（${p.rec[1]}）　統${p.rec[3]} 武${p.rec[4]} 智${p.rec[5]}　250 文`,btn:has?[]:[{t:'招募 250',dis:G.gold<250,why:'文錢不足',fn:()=>{G.gold-=250;G.ret=G.ret||[];G.ret.push(p.rec[0]);SFX.lvl();toast(`${p.rec[0]}加入了`,2400);}}]});}
  rows.push({label:locked?'攻寨（需先破外圍 '+others+' 寨）':'攻寨',sub:hj?'黃巾軍營寨：格子戰棋，山道戰場，打下後黃巾軍勢衰':'格子戰棋，山道戰場，寨主當頭目',btn:locked?[]:[{t:'攻寨',fn:()=>{close();s3Fight(w,{boss:true,name:p.boss,art:p.art,poi:p.id,theme:'lava'});}}]});
  if(hj&&!locked)rows.push({label:'率軍野戰',sub:`以軍備兵力與黃巾軍野戰（部隊戰棋，需兵力 500）　目前 ${armyTotal()} 兵`,btn:[{t:'出陣',fn:()=>{close();hjFieldFight(p);}}]});
  rows.push({label:f['Q_'+p.id]?'討伐委託進行中':'接討伐委託',sub:f['Q_'+p.id]?'攻下此寨即可領額外賞金 500 文':'接下委託，攻下此寨額外賞金 500 文，名聲 +10',btn:f['Q_'+p.id]?[]:[{t:'接委託',fn:()=>{f['Q_'+p.id]=1;SFX.ok();toast(`委託：討伐「${p.name}」`,2400);}}]});}
 rows.push({label:'離開',sub:'回到大地圖',btn:[{t:'離開',fn:close}]});
 drawList(o,p.name,rows,`${calStr()}　文錢 ${G.gold}${hj?'　黃巾寨剩 '+hjLeft():''}`);}
// ---- 抵達選單：本國有山寨／黃巾寨時加一列 ----
function poiRows(i){const rows=[];for(const p of poiAt(i)){const d=poiDone(p);rows.push({label:(p.type==='hj'?'黃巾寨：':'山寨：')+p.name+(d?'（已討伐）':''),sub:d?'營寨已空，可歇腳':p.type==='hj'?'黃巾軍營寨，攻下可獲名聲':'山賊盤據，可攻寨或接討伐委託',btn:[{t:'前往',fn:()=>{G.overlay={type:'poimenu',id:p.id};}}]});}return rows;}
// ---- 繪製 ----
function drawCamp(x,y,hj,done,t,own){ctx.save();ctx.translate(x,y);ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(0,10,24,7,0,0,7);ctx.fill();
 const tc=done?'#6a6a6a':hj?'#d8b020':'#6a4a2a';ctx.fillStyle=tc;ctx.strokeStyle='#241a10';ctx.lineWidth=2;
 for(const dx of[-11,11]){ctx.beginPath();ctx.moveTo(dx-10,8);ctx.lineTo(dx,-8);ctx.lineTo(dx+10,8);ctx.closePath();ctx.fill();ctx.stroke();}
 ctx.fillStyle='#3a2a1a';for(let k=-3;k<=3;k++)ctx.fillRect(k*6-1,8,2,6);
 ctx.fillStyle='#1a1a1a';ctx.fillRect(-1,-24+Math.sin(t*3+x)*0.8,2,20);ctx.fillStyle=done?'#5a8a5a':hj?'#f0c820':'#7a1a1a';ctx.fillRect(1,-24,13,8);
 if(hj&&!done)txt('黃',7,-18,8,'#4a2a00','center',900);ctx.restore();}
function drawNavyBase(x,y,t,joined){ctx.save();ctx.translate(x,y);ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(0,12,28,8,0,0,7);ctx.fill();ctx.fillStyle='#5a6a7a';ctx.beginPath();ctx.ellipse(0,6,24,10,0,0,7);ctx.fill();ctx.strokeStyle='#1a2430';ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle='#d8dfe8';ctx.fillRect(-12,-7,24,12);ctx.fillStyle='#2a5a9a';ctx.beginPath();ctx.moveTo(-15,-7);ctx.lineTo(0,-19);ctx.lineTo(15,-7);ctx.closePath();ctx.fill();
 ctx.fillStyle='#1a1a1a';ctx.fillRect(12,-28+Math.sin(t*3+x),2,22);ctx.fillStyle=joined?'#5ad0ff':'#2a6ad8';ctx.fillRect(14,-28,13,9);txt('⚓',20,-22,8,'#fff','center',900);ctx.restore();}
function drawNavyShip(x,y,t,seed,hostile){const b=Math.sin(t*3+seed)*1.5;ctx.save();ctx.translate(x,y+b);ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(0,9,13,3,0,0,7);ctx.fill();
 ctx.fillStyle='#2a3a5a';ctx.beginPath();ctx.moveTo(-15,0);ctx.lineTo(15,0);ctx.lineTo(10,9);ctx.lineTo(-10,9);ctx.closePath();ctx.fill();ctx.fillStyle='#f4f8ff';ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(12,-2);ctx.lineTo(0,-2);ctx.closePath();ctx.fill();
 ctx.fillStyle='#111';ctx.fillRect(-1,-19,2,19);ctx.fillStyle=hostile?'#d83a2a':'#2a6ad8';ctx.fillRect(1,-19,9,5);ctx.restore();}
{const _wu=wmUpdate;wmUpdate=function(w,L,dt){nsSetup(w,L);nsStep(w,L,dt);w.nbCd=Math.max(0,(w.nbCd||0)-dt);const P=G.wmPtr;
  if(w.land==='cn'&&!s3f().HJ_SEEN&&hjActive()&&G.overlay&&G.overlay.type==='wmap'){s3f().HJ_SEEN=1;toast('黃巾之亂：冀州、青州、豫州出現黃巾寨！',4200);}
  // 點山寨／黃巾寨圖示：走到該國，選單有進寨列
  if(P&&P.new&&!G.dialog&&!G.trans&&G.overlay&&G.overlay.type==='wmap'&&!w.boat){for(const p of poiList(w.land)){const i=poiNode(p),pp=L.pos[i];if(!pp)continue;
    if(Math.hypot(pp[0]+p.off[0]-P.x,pp[1]+p.off[1]-P.y)<28){G.wmPtr=null;if(wmNear(w,L)===i){delete w.blk[i];wmArrive(w,i);}else{w.path=wmPath(w,L,pp[0],pp[1]);w.nav=false;w.enc=false;toast('前往'+p.name,1600);}break;}}}
  const r=_wu.apply(this,arguments);
  try{if(w.boat&&G.overlay&&G.overlay.type==='wmap'){const[px,py]=L.U(w.nx,w.ny);
   for(const s of (w.ns||[])){if(!s.alive||s.cd>0)continue;const[x,y]=L.U(s.nx,s.ny);if(hostileNavy()&&Math.hypot(x-px,y-py)<18){s.alive=false;s.rc=50;s3Fight(w,{navyShip:1,theme:'coral'});return r;}}
   if(!w.path.length&&!(w.nbCd>0)){for(const b of NAVYBASE.filter(b=>b.land===w.land)){const sp=baseSpot(b,w,L),[x,y]=L.U(sp[0],sp[1]);if(Math.hypot(x-px,y-py)<44){w.nbCd=5;G.overlay={type:'navymenu',id:b.id};SFX.ok();break;}}}}
  }catch(e){console.error('S3UPD '+e.message);}
  return r;};
 const _od=overlayDraw;overlayDraw=function(){const o=G.overlay;if(o&&o.type==='navymenu'){drawNavyMenu(o);return;}if(o&&o.type==='poimenu'){drawPoiMenu(o);return;}return _od.apply(this,arguments);};
 const _dw=drawWmap;drawWmap=function(o){const r=_dw.apply(this,arguments);
  try{const w=G.wm;if(!w||G.overlay!==o)return r;const L=wmLay();wmSetup(w,L);const t=performance.now()/1000,jn=navyJoined();
   for(const p of poiList(w.land)){const pp=L.pos[poiNode(p)];if(!pp)continue;const x=pp[0]+p.off[0],y=pp[1]+p.off[1],d=poiDone(p);
    if(p.type==='hj'&&!d){ctx.save();ctx.strokeStyle='rgba(240,200,32,'+(0.35+0.25*Math.sin(t*3))+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(pp[0],pp[1],30,0,7);ctx.stroke();ctx.restore();}
    drawCamp(x,y,p.type==='hj',d,t);otxt(p.name,x,y+26,12,d?'#c0e0c0':p.type==='hj'?'#fff0a0':'#ffd0c0','#1a0a0a',4);}
   for(const b of NAVYBASE.filter(b=>b.land===w.land)){const sp=baseSpot(b,w,L),[x,y]=L.U(sp[0],sp[1]);drawNavyBase(x,y,t,jn);otxt(b.name,x,y+28,13,'#d8ecff','#0a1424',4);}
   const hos=hostileNavy();for(const s of (w.ns||[])){if(!s.alive)continue;const[x,y]=L.U(s.nx,s.ny);drawNavyShip(x,y,t,s.seed,hos);}
   if(w.boat&&hos){const[px,py]=L.U(w.nx,w.ny);const nearS=(w.ns||[]).find(s=>s.alive&&Math.hypot(L.U(s.nx,s.ny)[0]-px,L.U(s.nx,s.ny)[1]-py)<110);
    if(nearS)button('nshipchip',W-440,176,420,44,'⚠ 水軍巡邏艦接近（點它迎戰，或改航線繞開）',()=>{const[x,y]=L.U(nearS.nx,nearS.ny);w.path=[[x,y]];SFX.sel();},{size:17,sel:true});}
   if(w.land==='cn'&&hjActive())otxt('黃巾之亂：剩 '+hjLeft()+' 座黃巾寨',18,H-54,15,'#ffe070','#3a2a00',4);
  }catch(e){console.error('S3DRAW '+e.message);}
  return r;};}

// ===== v6.62 CMD-189：城鎮 3D 人偶改 2D 寫實立牌（面向鏡頭、有影子、走路輕晃）=====
const T2={tex:{}};
function t2Tex(k){if(T2.tex[k])return T2.tex[k];const T=R.T;const tx=new T.TextureLoader().load(`assets/act/${k}.webp`);tx.anisotropy=4;return T2.tex[k]=tx;}
function t2Set(d,opt){const h=opt&&opt.hero?G.party.find(x=>x.def===d):null;
 if(h){const j=h.job;if(j==='ninja')return 'sengoku_ninja';if(j==='samurai')return 'sengoku_samurai';if(['exorcist','fushi','miko','doctor','pirate'].includes(j))return 'tomoshibi_exorcist';
  const w=d.w||'';if(w==='三國')return 'sanguo_general';if(w==='戰國')return 'sengoku_samurai';return 'tomoshibi_exorcist';}
 const st=d.style||'',nm=(d.name||d.n||'')+'';if(/ninja|shinobi/.test(st))return 'sengoku_ninja';if(/guard|soldier|samurai|bushi/.test(st))return 'sengoku_samurai';if(/general/.test(st))return 'sanguo_general';
 if(/elder|monk|priest|miko|merchant|doctor|medic/.test(st))return 'tomoshibi_exorcist';
 let s=0;for(const c of nm)s+=c.charCodeAt(0);return ['tomoshibi_exorcist','sengoku_samurai','sanguo_general','sengoku_ninja'][s%4];}
{const _ch=chibi;chibi=function(d,opt){const g=_ch.apply(this,arguments);
  try{if(!R||!R.T||!g.userData.body)return g;const set=t2Set(d,opt||{}),T=R.T;g.userData.body.visible=false;
   const sm=new T.SpriteMaterial({map:t2Tex(set+'_idle'),transparent:true,depthWrite:false,depthTest:false});const sp=new T.Sprite(sm);sp.center.set(.5,.036);const H=(opt&&opt.hero)?104:96;sp.scale.set(H*.75,H,1);sp.renderOrder=50;
   {const nm=(d.name||d.n||'')+'';let hs=0;for(const c of nm)hs=(hs*31+c.charCodeAt(0))>>>0;const lead=opt&&opt.hero&&G.party[0]&&G.party[0].def===d;
    if(!lead)sm.color.setHSL((hs%360)/360,.42,.8);
    if(/孩童|童|小蓮|小結/.test(nm))g.userData.sk=.82;
    if(nm&&nm.length<14){const cv2=document.createElement('canvas');cv2.width=256;cv2.height=48;const c2=cv2.getContext('2d');c2.font='700 26px "Microsoft JhengHei",sans-serif';c2.textAlign='center';const tw=Math.min(240,c2.measureText(nm).width+22);c2.fillStyle='rgba(20,14,28,.72)';c2.beginPath();c2.roundRect?c2.roundRect(128-tw/2,4,tw,38,10):c2.rect(128-tw/2,4,tw,38);c2.fill();c2.fillStyle=lead?'#ffd24c':'#f3e6c8';c2.fillText(nm,128,32,230);
     const tt=new T.CanvasTexture(cv2),tm=new T.SpriteMaterial({map:tt,transparent:true,depthWrite:false,depthTest:false}),ts=new T.Sprite(tm);ts.center.set(.5,0);ts.position.y=H*(/孩童|童|小蓮|小結/.test(nm)?.82:1)+6;ts.scale.set(112,21,1);ts.renderOrder=60;g.add(ts);}}
   g.add(sp);g.userData.spr=sp;g.userData.set=set;g.userData.sH=H;}
  catch(e){console.error('T2D '+e.message);}return g;};
 const _an=animChibi;animChibi=function(g,t,moving){_an.apply(this,arguments);const u=g.userData,sp=u.spr;if(!sp)return;
  const a=moving?'move':'idle';if(u.act!==a){u.act=a;sp.material.map=t2Tex(u.set+'_'+a);sp.material.needsUpdate=true;}
  const s=Math.sin(g.rotation.y);if(s>.2)u.fl=1;else if(s<-.2)u.fl=-1;sp.scale.x=u.sH*.75*(u.fl||1)*(u.sk||1);sp.scale.y=u.sH*(u.sk||1);
  sp.position.y=moving?Math.abs(Math.sin(t*12))*3:Math.sin(t*2.4)*.8;};}

// ===== v6.63 CMD-179：部隊戰棋（攻城／野戰）12×10 格，一格一隊，地形／兵種相剋／夾擊／主將單挑 =====
const ABC={TC:12,TR:10,CW:58,BX:34,BY:96};
const ATER={g:{n:'平原',mv:1,df:1,c:'#46563a'},f:{n:'森林',mv:2,df:1.2,c:'#2c5230'},m:{n:'山地',mv:3,df:1.3,c:'#7a6a52'},r:{n:'河',mv:99,df:1,c:'#2a5a8c'},s:{n:'淺灘',mv:2,df:.9,c:'#3f82a8'},b:{n:'橋',mv:1,df:1,c:'#8a6a3a'},v:{n:'村莊',mv:1,df:1.1,c:'#7a5a34'},p:{n:'沼澤',mv:3,df:.9,c:'#43553d'},w:{n:'城牆',mv:99,df:1.5,c:'#8e8e98'},G:{n:'城門',mv:99,df:1.5,c:'#7a4a2a'},t:{n:'箭樓',mv:1,df:1.4,c:'#a0a0ac'},k:{n:'雪地',mv:2,df:1,c:'#cfd9e4'}};
const ABIMG={};function abImg(k){let e=ABIMG[k];if(!e){e=ABIMG[k]=new Image();e.src=`assets/act/${k}.webp`;e.onerror=()=>{e.bad=1;};}return e.complete&&e.naturalWidth&&!e.bad?e:null;}
const ABICON=['槍','騎','弓','砲','僧','式'];
function armyGridOn(){try{return localStorage.getItem('tms_army')!=='0';}catch(e){return true;}}
// ---- 地圖 ----
function abMap(kind,ter,siege){const TC=ABC.TC,TR=ABC.TR,M=[];for(let r=0;r<TR;r++){M.push([]);for(let c=0;c<TC;c++)M[r].push('g');}
 const put=(c,r,t)=>{if(c>=0&&c<TC&&r>=0&&r<TR)M[r][c]=t;};const blob=(t,n,sz)=>{for(let i=0;i<n;i++){const cc=ri(2,TC-3),rr0=ri(0,TR-1),s=ri(1,sz);for(let a=-s;a<=s;a++)for(let b=-s;b<=s;b++)if(Math.abs(a)+Math.abs(b)<=s&&rnd()<.75)put(cc+a,rr0+b,t);}};
 if(ter==='山地'){blob('f',5,2);blob('m',4,1);}else if(ter==='雪國'){blob('k',6,2);blob('f',3,2);}else if(ter==='沿海'){blob('p',2,1);blob('f',2,2);}else{blob('f',3,2);blob('m',1,1);}
 if(ter==='沿海'||(!siege&&rnd()<.5)){const rc=ri(5,6);for(let r=0;r<TR;r++)put(rc,r,'r');put(rc,ri(1,2),'b');put(rc,ri(5,6),'b');put(rc,ri(8,8),'s');put(rc+1,ri(8,8),'s');}
 put(ri(3,4),ri(1,8),'v');if(!siege)put(ri(7,8),ri(1,8),'v');
 for(let r=0;r<TR;r++){for(const c of[0,1,10,11])if(M[r][c]==='r'||M[r][c]==='m')M[r][c]='g';}
 if(siege){for(let r=0;r<TR;r++){put(7,r,'w');put(8,r,'g');put(9,r,'g');put(10,r,'g');put(11,r,'g');}put(7,4,'G');put(7,5,'G');put(7,0,'t');put(7,9,'t');put(11,0,'v');}
 return M;}
// ---- 部隊 ----
function abTeams(arr,side,F,cmdName){const tot=arr.reduce((a,v)=>a+v,0),cap=Math.max(6,Math.ceil(tot/9)),U=[];arr.forEach((c,t)=>{while(c>0.2){const take=Math.min(c,cap);U.push({side,t,n:take,n0:take,mor:100,face:side==='p'?1:-1,hp:0});c-=take;}});
 if(!U.length)return U;let best=U[0];for(const u of U)if(u.n*UNITS[u.t][1]>best.n*UNITS[best.t][1])best=u;best.cmd=true;best.name=cmdName;best.n0=best.n=best.n*1.0;return U;}
function abStart(opt){armyInit();const K=kuniInit(),k=opt.k!=null?K[opt.k]:null,f=opt.f!=null?opt.f:0,F=FACTIONS[f]||FACTIONS[0];const siege=!!opt.siege;
 const enArr=opt.en,my=abTeams(G.army,'p',FACTIONS[0],(G.party[0]&&G.party[0].name)||'燈守後裔'),en=abTeams(enArr,'e',F,opt.lord||F.lord||'敵將');
 const ter=(k&&k.ter)||opt.ter||'平原',M=abMap(opt.kind,ter,siege),TC=ABC.TC,TR=ABC.TR;
 const free=(c,r)=>M[r][c]!=='r'&&M[r][c]!=='w'&&M[r][c]!=='G'&&M[r][c]!=='m'&&!my.concat(en).some(u=>u.c===c&&u.r===r);
 const place=(list,c0,c1)=>{let i=0;const slots=[];for(let c=c0;c!==c1+(c1>c0?1:-1);c+=(c1>c0?1:-1))for(let r=0;r<TR;r++)slots.push([c,r]);const order=[4,5,3,6,2,7,1,8,0,9];const s2=[];for(let ci=0;ci<4;ci++){for(const r of order)s2.push([c0+(c1>c0?ci:-ci),r]);}
  for(const u of list){let p=s2.find(q=>free(q[0],q[1]));if(!p)p=slots.find(q=>free(q[0],q[1]));if(!p)break;u.c=p[0];u.r=p[1];}};
 place(my,0,1);place(en,siege?11:11,siege?9:10);
 const alive=[...my,...en].filter(u=>u.c!=null);
 const gate={};if(siege){gate['7_4']=5;gate['7_5']=5;}
 const A={type:'abattle',kind:opt.kind,siege,k:opt.k,f,F,M,my:my.filter(u=>u.c!=null),en:en.filter(u=>u.c!=null),gate,turn:1,phase:'p',sel:null,mv:null,log:[`${siege?'攻城':'野戰'}開始！擊破敵主將或全滅敵軍即勝，${20} 回合內分勝負。`],fx:[],busy:false,done:0,back:opt.back||null,title:opt.title||(k?`${k.n}・${k.castle}`:'野戰'),onEnd:opt.onEnd,log0:[],my0:G.army.slice(),opt};
 A.my.forEach((u,i)=>{u.id='p'+i;u.dx=0;u.dy=0;});A.en.forEach((u,i)=>{u.id='e'+i;u.dx=0;u.dy=0;});
 G.overlay=A;return A;}
function abAt(A,c,r){return A.my.concat(A.en).find(u=>u.n>0&&u.c===c&&u.r===r);}
function abReach(A,u){const TC=ABC.TC,TR=ABC.TR,res=new Map(),st=[[u.c,u.r,0]];res.set(u.r*TC+u.c,0);const mv=UNITS[u.t][3];
 while(st.length){const[c,r,d]=st.shift();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dx,nr=r+dy;if(nc<0||nr<0||nc>=TC||nr>=TR)continue;const ter=A.M[nr][nc];let cost=ATER[ter].mv;if(cost>=99)continue;
   if(u.t===1){if(ter==='m')continue;if(ter==='f'||ter==='p'||ter==='s')cost+=1;}
   const nd=d+cost;if(nd>mv)continue;if(abAt(A,nc,nr))continue;const k=nr*TC+nc;if(res.has(k)&&res.get(k)<=nd)continue;res.set(k,nd);st.push([nc,nr,nd]);}}
 return res;}
function abTargets(A,u,c,r){const rg=UNITS[u.t][4],out=[],foes=u.side==='p'?A.en:A.my;for(const e of foes)if(e.n>0&&Math.abs(e.c-c)+Math.abs(e.r-r)<=rg)out.push({k:'u',u:e});
 if(u.side==='p'&&A.siege)for(const key of Object.keys(A.gate)){const[gc,gr]=key.split('_').map(Number);if(A.gate[key]>0&&Math.abs(gc-c)+Math.abs(gr-r)<=Math.max(1,rg))out.push({k:'g',key,c:gc,r:gr});}return out;}
function abDmg(A,a,d){const U=UNITS[a.t],D=UNITS[d.t],ter=A.M[d.r][d.c];let atk=U[1]*(.6+.4*a.mor/100)*(a.side==='p'?kLead():1),df=D[2]*ATER[ter].df*(d.side==='p'?1:1);let m=a.n*atk/(atk+df)*.55*(.9+rnd()*.2);let note='';
 if(UBEAT[a.t].includes(d.t)){m*=1.35;note='克制';}else if(UBEAT[d.t].includes(a.t)){m*=.8;note='被克';}
 const foes=a.side==='p'?A.my:A.en;const dx=Math.sign(d.c-a.c),dy=Math.sign(d.r-a.r);if(Math.abs(d.c-a.c)+Math.abs(d.r-a.r)===1){const bk=foes.find(x=>x!==a&&x.n>0&&x.c===d.c+dx&&x.r===d.r+dy);if(bk){m*=1.25;note+=' 夾擊';}}
 if(d.face&&dx&&Math.sign(dx)===d.face){m*=1.15;note+=' 背擊';}
 if(a.cmd&&d.cmd&&Math.abs(d.c-a.c)+Math.abs(d.r-a.r)===1){m*=2;note='單挑';}
 if(a.t===3&&A.rain)m*=.5;return{m,note:note.trim()};}
function abFx(A,u,txt,col){A.fx.push({c:u.c,r:u.r,t:performance.now(),txt,col:col||'#fff'});}
function abSlide(u,c,r,ms){return new Promise(res=>{const sx=u.c*ABC.CW,sy=u.r*ABC.CW,tx=c*ABC.CW,ty=r*ABC.CW,st=performance.now(),G0=G.bspd||1;ms/=G0;u.dx=0;u.dy=0;u.mx=sx;u.my=sy;const f=()=>{const k=Math.min(1,(performance.now()-st)/ms);u.dx=(tx-sx)*k-(tx-sx);u.dy=(ty-sy)*k-(ty-sy);if(k<1)requestAnimationFrame(f);else{u.dx=0;u.dy=0;res();}};u.c=c;u.r=r;f();});}
function abSleep(ms){return new Promise(r=>setTimeout(r,ms/(G.bspd||1)));}
async function abAttack(A,a,t){if(t.k==='g'){const dmg=Math.max(1,Math.round(a.n*UNITS[a.t][1]/110));A.gate[t.key]-=dmg;abFx(A,{c:t.c,r:t.r},'-'+dmg,'#ffd080');SFX.hit();A.log.push(`${UNITS[a.t][0]}攻打城門（耐久 ${Math.max(0,A.gate[t.key])}）`);
  if(A.gate[t.key]<=0){A.M[t.r][t.c]='g';delete A.gate[t.key];A.log.push('城門被攻破！');toast('城門被攻破！',1800);SFX.lvl();}return;}
 const d=t.u,o=abDmg(A,a,d);a.face=Math.sign(d.c-a.c)||a.face;const dm=o.m;d.n=Math.max(0,d.n-dm);d.mor-=100*dm/Math.max(.5,d.n0)*.8+(/夾擊|背擊/.test(o.note)?10:0)+(o.note==='單挑'?30:0);
 abFx(A,d,'-'+Math.max(1,Math.round(dm*100))+(o.note?' '+o.note:''),o.note==='克制'||o.note==='單挑'?'#ffd060':'#ffffff');SFX.slash&&SFX.slash();
 A.log.push(`${a.cmd?a.name+'隊':UNITS[a.t][0]}攻擊${d.cmd?d.name+'隊':UNITS[d.t][0]}：損 ${Math.round(dm*100)} 兵${o.note?'（'+o.note+'）':''}`);
 const old={x:a.c,y:a.r};const sx=(d.c-a.c)*10,sy=(d.r-a.r)*10;a.ax=sx;a.ay=sy;await abSleep(120);a.ax=0;a.ay=0;
 if(d.n<=0.2||d.mor<=0){abRout(A,d);}
 else if(UNITS[d.t][4]>=Math.abs(d.c-a.c)+Math.abs(d.r-a.r)&&UNITS[d.t][4]===1&&UNITS[a.t][4]===1){const o2=abDmg(A,d,a);const dm2=o2.m*.5;a.n=Math.max(0,a.n-dm2);a.mor-=100*dm2/Math.max(.5,a.n0)*.6;abFx(A,a,'反擊 -'+Math.round(dm2*100),'#ffb0a0');if(a.n<=0.2||a.mor<=0)abRout(A,a);}}
function abRout(A,u){u.n=Math.min(u.n,0);u.gone=1;abFx(A,u,u.cmd?'主將陣亡！':'潰散','#ff9090');A.log.push(`${u.cmd?u.name+'隊':UNITS[u.t][0]}潰散${u.cmd?'（主將陣亡）':''}`);if(u.cmd)A.cmdDown=u.side;}
function abCheck(A){const pa=A.my.some(u=>u.n>0),ea=A.en.some(u=>u.n>0);if(A.cmdDown==='e'||!ea)return 1;if(A.cmdDown==='p'||!pa)return 2;if(A.turn>20)return 2;return 0;}
async function abEnemyPhase(A){A.phase='e';A.busy=true;A.sel=null;A.mv=null;await abSleep(300);
 const order=A.en.filter(u=>u.n>0).sort((a,b)=>(a.cmd?1:0)-(b.cmd?1:0));
 for(const u of order){if(u.n<=0||A.done)continue;const reach=abReach(A,u);reach.set(u.r*ABC.TC+u.c,0);let best=null;
  const defender=A.siege&&u.c>=8;
  for(const[k,d]of reach){const c=k%ABC.TC,r=Math.floor(k/ABC.TC);const tg=abTargets(A,u,c,r);
   for(const t of tg){const e=t.u;const sv={c:u.c,r:u.r};u.c=c;u.r=r;const o=abDmg(A,u,e);u.c=sv.c;u.r=sv.r;let sc=o.m*10+(e.cmd?18:0)+(e.n<o.m*1.2?15:0)-d*.4+(ATER[A.M[r][c]].df-1)*8;if(defender&&d>0&&UNITS[u.t][4]===1)sc-=14;if(!best||sc>best.sc)best={sc,c,r,e};}}
  if(best){if(best.c!==u.c||best.r!==u.r){u.face=Math.sign(best.c-u.c)||u.face;await abSlide(u,best.c,best.r,170);}await abAttack(A,u,{k:'u',u:best.e});await abSleep(140);}
  else if(!defender||A.my.some(p=>p.n>0&&Math.abs(p.c-u.c)+Math.abs(p.r-u.r)<=UNITS[u.t][3]+UNITS[u.t][4]+3)){let tgt=null,bd=1e9;for(const p of A.my){if(p.n<=0)continue;const d=Math.abs(p.c-u.c)+Math.abs(p.r-u.r);if(d<bd){bd=d;tgt=p;}}
   if(tgt){let bc=null,bs=1e9;for(const[k,d]of reach){const c=k%ABC.TC,r=Math.floor(k/ABC.TC);const dd=Math.abs(tgt.c-c)+Math.abs(tgt.r-r)-(ATER[A.M[r][c]].df-1)*2;if(dd<bs){bs=dd;bc={c,r};}}
    if(bc&&(bc.c!==u.c||bc.r!==u.r)){u.face=Math.sign(bc.c-u.c)||u.face;await abSlide(u,bc.c,bc.r,170);}}}
  if(abCheck(A)){break;}}
 for(const u of A.en)if(u.n>0&&A.M[u.r][u.c]==='v')u.n=Math.min(u.n0,u.n+u.n0*.1);
 A.busy=false;const ch=abCheck(A);if(ch){abFinish(A,ch);return;}A.turn++;A.phase='p';A.my.forEach(u=>{u.acted=false;u.moved=false;if(u.n>0&&A.M[u.r][u.c]==='v')u.n=Math.min(u.n0,u.n+u.n0*.1);u.mor=Math.min(100,u.mor+6);});A.log.push(`—— 第 ${A.turn} 回合 ——`);if(A.turn>20){abFinish(A,2);}}
function abFinish(A,res){if(A.done)return;A.done=res;const arr=[0,0,0,0,0,0];for(const u of A.my)arr[u.t]+=u.n>0?u.n:(u.gone?u.n0*.35:0);const my=arr.map(v=>Math.round(v*10)/10);
 if(A.onEnd){A.res=A.onEnd(res===1,my,A)||[];}else{const o={k:A.k,f:A.f,my,log:[],done:0};kassenEnd(o,res===1,res===2&&A.turn>20);A.res=o.res||[];}}
// ---- 繪製與操作 ----
function abUnitDraw(A,u,t,x,y){const CW=ABC.CW,pl=u.side==='p',col=pl?'#d8483a':(A.opt.hj?'#e0b820':(A.F&&A.F.c)||'#3a78d8');
 ctx.save();ctx.translate(x+CW/2+(u.ax||0),y+CW/2+(u.ay||0));
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,18,24,8,0,0,7);ctx.fill();
 const cnt=u.n>=4?3:u.n>=1.8?2:1,im=abImg(pl?'sanguo_general_idle':'sengoku_samurai_idle'),pos=[[-14,8],[14,8],[0,-2]].slice(0,cnt===1?1:cnt),bob=Math.sin(t*3+u.id.length+u.c)*1;
 if(cnt===1)pos[0]=[0,4];if(cnt===2){pos[0]=[-12,6];pos[1]=[12,6];}
 for(const p of pos){if(im){ctx.save();ctx.translate(p[0],p[1]+bob);ctx.scale(u.face||1,1);const h=42,w=h*im.naturalWidth/im.naturalHeight;ctx.drawImage(im,-w/2,-h*.96,w,h);ctx.restore();}else{ctx.fillStyle=col;ctx.beginPath();ctx.arc(p[0],p[1]-12,8,0,7);ctx.fill();}}
 // 兵種旗
 ctx.fillStyle='#222';ctx.fillRect(-CW/2+4,-CW/2+3,2,24);ctx.fillStyle=col;ctx.fillRect(-CW/2+6,-CW/2+3,16,15);txt(ABICON[u.t],-CW/2+14,-CW/2+16,13,'#fff','center',900);
 if(u.cmd){ctx.strokeStyle='#ffd060';ctx.lineWidth=2.5;rr(ctx,-CW/2+2,-CW/2+2,CW-4,CW-4,7);ctx.stroke();txt('帥',CW/2-12,-CW/2+16,14,'#ffd060','center',900);}
 // 兵力與士氣
 const k=clamp(u.n/Math.max(.5,u.n0),0,1);ctx.fillStyle='rgba(0,0,0,.75)';ctx.fillRect(-CW/2+3,CW/2-12,CW-6,9);ctx.fillStyle=k>.5?'#5ee07a':k>.25?'#f0c040':'#ff5050';ctx.fillRect(-CW/2+4,CW/2-11,(CW-8)*k,4);ctx.fillStyle='#7ec8ff';ctx.fillRect(-CW/2+4,CW/2-6,(CW-8)*clamp(u.mor/100,0,1),2);
 txt(String(Math.max(1,Math.round(u.n*100))),CW/2-4,CW/2-14,11,'#fff','right',900);
 if(u.acted&&pl){ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-CW/2,-CW/2,CW,CW);}
 ctx.restore();}
function drawTileA(A,c,r,t){const CW=ABC.CW,x=ABC.BX+c*CW,y=ABC.BY+r*CW,tt=A.M[r][c],T=ATER[tt];ctx.fillStyle=T.c;ctx.fillRect(x,y,CW,CW);
 ctx.fillStyle='rgba(0,0,0,.12)';ctx.fillRect(x,y,CW,1);ctx.fillRect(x,y,1,CW);
 if(tt==='f'){ctx.fillStyle='#1f4a26';for(const[dx,dy]of[[14,38],[30,26],[44,40]]){ctx.beginPath();ctx.moveTo(x+dx,y+dy-20);ctx.lineTo(x+dx-9,y+dy);ctx.lineTo(x+dx+9,y+dy);ctx.fill();}}
 else if(tt==='m'){ctx.fillStyle='#5a4a38';ctx.beginPath();ctx.moveTo(x+6,y+46);ctx.lineTo(x+22,y+14);ctx.lineTo(x+36,y+46);ctx.fill();ctx.fillStyle='#6a5a46';ctx.beginPath();ctx.moveTo(x+26,y+48);ctx.lineTo(x+42,y+22);ctx.lineTo(x+54,y+48);ctx.fill();}
 else if(tt==='r'||tt==='s'){ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(x+6,y+14+i*16+Math.sin(t*2+i+c)*2);ctx.quadraticCurveTo(x+CW/2,y+8+i*16,x+CW-6,y+14+i*16+Math.sin(t*2+i)*2);ctx.stroke();}}
 else if(tt==='b'){ctx.fillStyle='#8a6a3a';ctx.fillRect(x,y+12,CW,CW-24);ctx.strokeStyle='#3a2a14';ctx.lineWidth=2;for(let i=1;i<5;i++){ctx.beginPath();ctx.moveTo(x+i*CW/5,y+12);ctx.lineTo(x+i*CW/5,y+CW-12);ctx.stroke();}}
 else if(tt==='v'){ctx.fillStyle='#5a3a20';ctx.fillRect(x+10,y+24,20,16);ctx.fillRect(x+34,y+30,14,12);ctx.fillStyle='#a0502a';ctx.beginPath();ctx.moveTo(x+6,y+26);ctx.lineTo(x+20,y+12);ctx.lineTo(x+34,y+26);ctx.fill();}
 else if(tt==='w'){ctx.fillStyle='#a0a0aa';ctx.fillRect(x+6,y,CW-12,CW);ctx.strokeStyle='#5a5a64';ctx.lineWidth=1.5;for(let i=1;i<5;i++){ctx.beginPath();ctx.moveTo(x+6,y+i*CW/5);ctx.lineTo(x+CW-6,y+i*CW/5);ctx.stroke();}}
 else if(tt==='G'){const hp=A.gate[c+'_'+r]||0;ctx.fillStyle='#5a3418';ctx.fillRect(x+6,y+4,CW-12,CW-8);ctx.strokeStyle='#d0b060';ctx.lineWidth=2;ctx.strokeRect(x+8,y+6,CW-16,CW-12);txt('門 '+hp,x+CW/2,y+CW/2+5,13,'#ffe8a0','center',900);}
 else if(tt==='t'){ctx.fillStyle='#b0b0bc';ctx.fillRect(x+12,y+10,CW-24,CW-14);ctx.fillStyle='#7a2a2a';ctx.beginPath();ctx.moveTo(x+6,y+14);ctx.lineTo(x+CW/2,y+0);ctx.lineTo(x+CW-6,y+14);ctx.fill();}
 else if(tt==='k'){ctx.fillStyle='rgba(255,255,255,.4)';ctx.beginPath();ctx.arc(x+16,y+20,3,0,7);ctx.arc(x+40,y+36,3,0,7);ctx.fill();}
 else if(tt==='p'){ctx.fillStyle='rgba(30,60,40,.5)';ctx.beginPath();ctx.ellipse(x+20,y+34,12,5,0,0,7);ctx.ellipse(x+40,y+20,10,4,0,0,7);ctx.fill();}}
function drawABattle(A){const t=G.t,CW=ABC.CW,TC=ABC.TC,TR=ABC.TR;if(!bgCover('tac_mountain',1,false)){ctx.fillStyle='#1a1620';ctx.fillRect(0,0,W,H);}ctx.fillStyle='rgba(8,5,14,.55)';ctx.fillRect(0,0,W,H);
 txt(`${A.siege?'攻城':'野戰'}　${A.title}`,30,38,24,'#ffe9b0','left',900);txt(`第 ${Math.min(A.turn,20)}／20 回合　${A.phase==='p'?'我軍行動':'敵軍行動'}`,34+TC*CW,38,17,'#c8d8f0','right');
 for(let r=0;r<TR;r++)for(let c=0;c<TC;c++)drawTileA(A,c,r,t);
 // 高亮
 if(A.mv&&A.phase==='p'&&!A.busy){for(const[k]of A.mv.reach){const c=k%TC,r=Math.floor(k/TC);ctx.fillStyle='rgba(90,170,255,.30)';ctx.fillRect(ABC.BX+c*CW+1,ABC.BY+r*CW+1,CW-2,CW-2);}
  for(const tg of A.mv.tg){const c=tg.k==='u'?tg.u.c:tg.c,r=tg.k==='u'?tg.u.r:tg.r;ctx.fillStyle='rgba(255,70,70,'+(.28+.1*Math.sin(t*6))+')';ctx.fillRect(ABC.BX+c*CW+1,ABC.BY+r*CW+1,CW-2,CW-2);ctx.strokeStyle='#ff6a6a';ctx.lineWidth=2;ctx.strokeRect(ABC.BX+c*CW+2,ABC.BY+r*CW+2,CW-4,CW-4);}}
 if(A.sel&&A.sel.n>0){ctx.strokeStyle='rgba(255,224,128,.95)';ctx.lineWidth=3;ctx.strokeRect(ABC.BX+A.sel.c*CW+2,ABC.BY+A.sel.r*CW+2,CW-4,CW-4);}
 const us=A.my.concat(A.en).filter(u=>u.n>0).sort((a,b)=>a.r-b.r);for(const u of us)abUnitDraw(A,u,t,ABC.BX+u.c*CW+(u.dx||0),ABC.BY+u.r*CW+(u.dy||0));
 const now=performance.now();A.fx=A.fx.filter(f=>now-f.t<1100);for(const f of A.fx){const k=(now-f.t)/1100;ctx.globalAlpha=1-k;otxt(f.txt,ABC.BX+f.c*CW+CW/2,ABC.BY+f.r*CW+10-k*30,17,f.col,'#140a10',4,'center');ctx.globalAlpha=1;}
 // 點格
 if(A.phase==='p'&&!A.busy&&!A.done)for(let r=0;r<TR;r++)for(let c=0;c<TC;c++)zone('ab'+r+'_'+c,ABC.BX+c*CW,ABC.BY+r*CW,CW,CW,()=>abClick(A,c,r));
 // 右側面板
 const PX=ABC.BX+TC*CW+20,PW=W-PX-24;rr(ctx,PX,90,PW,150,12);ctx.fillStyle='rgba(18,12,26,.88)';ctx.fill();
 const s=A.sel&&A.sel.n>0?A.sel:null;if(s){const U=UNITS[s.t];txt((s.cmd?'【主將】'+s.name+'隊':U[0]),PX+14,118,19,s.side==='p'?'#ffd0b0':'#c0d8ff','left',900);txt(`兵力 ${Math.round(s.n*100)}／${Math.round(s.n0*100)}　士氣 ${Math.round(s.mor)}`,PX+14,144,15,'#e8e0d0');txt(`攻${U[1]} 防${U[2]} 移${U[3]} 射程${U[4]}　${ATER[A.M[s.r][s.c]].n}（防×${ATER[A.M[s.r][s.c]].df}）`,PX+14,168,14,'#b8c0d0');fitTxt('克制：'+UBEAT[s.t].map(v=>UNITS[v][0]).join('、'),PX+14,192,PW-28,14,'#a8e0a8');fitTxt(`被剋：${UBEAT.map((l,i)=>l.includes(s.t)?UNITS[i][0]:null).filter(Boolean).join('、')||'無'}`,PX+14,214,PW-28,14,'#e0a8a8');}
 else{fitTxt('點選我軍部隊：藍格可移動，紅格可攻擊',PX+14,130,PW-28,15,'#c8c0b0');fitTxt('森林防+20%、山地防+30%、騎兵不入山；夾擊+25%、背擊+15%',PX+14,160,PW-28,14,'#a0a0b0');fitTxt('槍剋騎、騎剋弓、弓剋槍；鐵砲雨天減半；村莊回兵',PX+14,184,PW-28,14,'#a0a0b0');}
 rr(ctx,PX,252,PW,200,12);ctx.fillStyle='rgba(10,6,16,.7)';ctx.fill();const lg=A.log.slice(-8);lg.forEach((l,i)=>fitTxt(l,PX+12,278+i*23,PW-24,14,i===lg.length-1?'#fff3d0':'#b8a890'));
 const myN=Math.round(A.my.reduce((a,u)=>a+Math.max(0,u.n),0)*100),enN=Math.round(A.en.reduce((a,u)=>a+Math.max(0,u.n),0)*100);txt(`我軍 ${myN} 兵`,PX,476,17,'#ffb0a0','left',900);txt(`敵軍 ${enN} 兵`,PX+PW,476,17,'#a8c8ff','right',900);
 if(!A.done){const dis=A.phase!=='p'||A.busy;button('abwait',PX,500,PW/2-6,48,'待機',()=>{if(A.sel&&A.sel.side==='p'){A.sel.acted=true;A.sel=null;A.mv=null;SFX.sel();}},{size:18,disabled:dis||!A.sel});button('abend',PX+PW/2+6,500,PW/2-6,48,'結束回合',()=>{if(dis)return;SFX.ok();abEnemyPhase(A);},{size:18,disabled:dis});
  button('abauto',PX,556,PW/2-6,44,G.autoB?'自動：開':'自動：關',()=>{G.autoB=!G.autoB;SFX.sel();},{size:16,sel:!!G.autoB});button('abret',PX+PW/2+6,556,PW/2-6,44,'撤退',()=>{if(!A.busy&&!A.done)abFinish(A,2);},{size:16});
  if(G.autoB&&A.phase==='p'&&!A.busy){A.busy=true;abAutoPlayer(A);}}
 else{rr(ctx,0,300,W,110,0);ctx.fillStyle='rgba(18,10,20,.9)';ctx.fill();txt(A.done===1?'大勝！':'敗退……',W/2,352,44,A.done===1?'#ffd878':'#c8a0a0','center',900);fitTxt((A.res||[]).join('　'),W/2-520,392,1040,17,'#e8e0d0');
  button('abx',W/2-90,440,180,54,'結束',()=>{const bk=A.back;G.overlay=bk||null;SFX.ok();},{size:20});if(pressed.ok||pressed.back){G.overlay=A.back||null;}}}
async function abAutoPlayer(A){const pr=A.my.filter(u=>u.n>0&&!u.acted);for(const u of pr){if(A.done)break;const reach=abReach(A,u);reach.set(u.r*ABC.TC+u.c,0);let best=null;
  for(const[k,d]of reach){const c=k%ABC.TC,r=Math.floor(k/ABC.TC);for(const t of abTargets(A,u,c,r)){let sc=0;if(t.k==='u'){const sv={c:u.c,r:u.r};u.c=c;u.r=r;sc=abDmg(A,u,t.u).m*10+(t.u.cmd?18:0);u.c=sv.c;u.r=sv.r;}else sc=12;sc-=d*.3;if(!best||sc>best.sc)best={sc,c,r,t};}}
  if(best){if(best.c!==u.c||best.r!==u.r){u.face=Math.sign(best.c-u.c)||u.face;await abSlide(u,best.c,best.r,160);}await abAttack(A,u,best.t);u.acted=true;await abSleep(120);}
  else{const foes=A.en.filter(e=>e.n>0);let tg=null,bd=1e9;for(const e of foes){const d=Math.abs(e.c-u.c)+Math.abs(e.r-u.r);if(d<bd){bd=d;tg=e;}}let bc=null,bs=1e9;for(const[k]of reach){const c=k%ABC.TC,r=Math.floor(k/ABC.TC);const dd=tg?Math.abs(tg.c-c)+Math.abs(tg.r-r):0;if(dd<bs){bs=dd;bc={c,r};}}if(bc&&(bc.c!==u.c||bc.r!==u.r))await abSlide(u,bc.c,bc.r,160);u.acted=true;}
  const ch=abCheck(A);if(ch){A.busy=false;abFinish(A,ch);return;}}
 A.busy=false;if(!A.done)abEnemyPhase(A);}
function abClick(A,c,r){if(A.busy||A.done||A.phase!=='p')return;const u=abAt(A,c,r);
 if(A.sel&&A.sel.side==='p'&&A.mv&&!A.sel.acted){const tg=A.mv.tg.find(t=>t.k==='u'?(t.u.c===c&&t.u.r===r):(t.c===c&&t.r===r));if(tg){abDo(A,A.sel,null,tg);return;}
  if(A.mv.reach.has(r*ABC.TC+c)&&!u&&!A.sel.moved){abDo(A,A.sel,{c,r},null);return;}}
 if(u&&u.side==='p'){A.sel=u;A.mv=null;if(!u.acted)abPrep(A,u);SFX.sel();}else if(u){A.sel=u;A.mv=null;SFX.sel();}else{A.sel=null;A.mv=null;}}
function abPrep(A,u){const reach=u.moved?new Map([[u.r*ABC.TC+u.c,0]]):abReach(A,u);reach.set(u.r*ABC.TC+u.c,0);const tgs=new Map();for(const[k]of reach){const c=k%ABC.TC,r=Math.floor(k/ABC.TC);}
 A.mv={reach:new Map([...reach].filter(([k])=>!u.moved&&!(k===u.r*ABC.TC+u.c))),tg:abTargets(A,u,u.c,u.r)};
 // 移動後可攻擊：標出所有「走到某格後才能打到」的敵人較麻煩，採兩步：先移動、再選目標
}
async function abDo(A,u,mv,tg){A.busy=true;try{if(mv){u.face=Math.sign(mv.c-u.c)||u.face;await abSlide(u,mv.c,mv.r,170);u.moved=true;SFX.sel();abPrep(A,u);A.mv.reach=new Map();if(!A.mv.tg.length){u.acted=true;A.sel=null;A.mv=null;}}
  if(tg){await abAttack(A,u,tg);u.acted=true;A.sel=null;A.mv=null;}
  const ch=abCheck(A);if(ch){A.busy=false;abFinish(A,ch);return;}
  if(A.my.every(x=>x.n<=0||x.acted)){A.busy=false;abEnemyPhase(A);return;}}catch(e){console.error('ABDO '+e.message);}A.busy=false;}
// ---- 整合：攻城（startKassen）改為部隊戰 ----
{const _sk=startKassen;startKassen=function(i,back){if(!armyGridOn())return _sk.apply(this,arguments);armyInit();frInit();const K=kuniInit(),k=K[i],f=kuniOwner(i);
  const en=enemyArmy(i);const A=abStart({kind:'siege',siege:true,k:i,f,en,back:back||null,title:`${k.n}・${k.castle}`});A.log=A.log||[];A.rain=false;A.log.push(`我軍 ${armyTotal()} 兵 對 ${FACTIONS[f].n}守軍 ${Math.round(armySum(en)*100)} 兵。先破城門，或以弓、砲隔牆壓制。`);return A;};}
// ---- 野戰：黃巾寨（兩軍交鋒）----
function hjFieldFight(p){armyInit();if(armyTotal()<500){toast('兵力不足 500，請先到領地經營「軍備」徵兵',2600);return false;}
 const n=10+(G.beaten||0)*2,mix=[3,1,2,0,0,0],ms=6,en=mix.map(v=>Math.round(n*v/ms*10)/10);
 const A=abStart({kind:'field',siege:false,ter:'平原',en,hj:true,lord:p.boss,f:5,title:p.name+'（野戰）',back:{type:'wmap'},onEnd:(win,my)=>{G.army=my;const res=[];if(win){const f=s3f();f['POI_'+p.id]=1;const g=500+110*G.beaten;G.gold+=g;addFame(18);res.push(`擊潰「${p.name}」！文錢 +${g}，名聲 +18`);if(hjLeft()===0){f.HJ_DONE=1;G.gold+=2000;addFame(40);res.push('黃巾之亂平定！賞 2000 文，名聲 +40');}}else{addFame(-8);res.push(`討伐失敗，殘存兵力 ${armyTotal()} 兵，名聲 -8`);}return res;}});
 A.F={n:'黃巾軍',c:'#e0b820',lord:p.boss};return true;}
{const _od=overlayDraw;overlayDraw=function(){const o=G.overlay;if(o&&o.type==='abattle'){drawABattle(o);return;}return _od.apply(this,arguments);};}

// ===== v6.64 CMD-182：天下全圖（中原｜燈守群島｜日本 一張圖，點城池自動走／搭船）=====
const WISL=[[0,590,236],[1,690,214],[2,572,352],[3,704,372],[4,636,468],[5,574,566],[6,700,560]];
function wPos(i){const k=kuniInit()[i];return k.land==='cn'?[44+k.x*4.4,96+k.y*5.5]:[800+k.x*4.4,96+k.y*5.5];}
function drawWorldAll(o){const K=kuniInit(),t=G.t;
 const gr=ctx.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#0f2a44');gr.addColorStop(1,'#16456a');ctx.fillStyle=gr;ctx.fillRect(0,0,W,H);
 ctx.globalAlpha=.12;ctx.strokeStyle='#bfe4ff';ctx.lineWidth=2;for(let i=0;i<14;i++){ctx.beginPath();const y=60+i*48;ctx.moveTo(0,y);for(let x=0;x<=W;x+=40)ctx.lineTo(x,y+Math.sin(x/70+t*.8+i)*4);ctx.stroke();}ctx.globalAlpha=1;
 // 陸地
 const lands=[['cn','#c9ab6e','#7a6234'],['jp','#92b472','#47663a']];
 for(const[ld,fc,sc]of lands){ctx.fillStyle=sc;K.forEach((k,i)=>{if(k.land!==ld)return;const[x,y]=wPos(i);ctx.beginPath();ctx.arc(x,y,50,0,7);ctx.fill();});ctx.fillStyle=fc;K.forEach((k,i)=>{if(k.land!==ld)return;const[x,y]=wPos(i);ctx.beginPath();ctx.arc(x,y,45,0,7);ctx.fill();});}
 for(const[fi,x,y]of WISL){ctx.fillStyle='#4a6a4a';ctx.beginPath();ctx.arc(x,y,44,0,7);ctx.fill();ctx.fillStyle='#7ea06a';ctx.beginPath();ctx.arc(x,y,39,0,7);ctx.fill();}
 // 道路
 ctx.lineWidth=2;for(const r of ROADS){const a=K[r[0]],b=K[r[1]];if(a.land!==b.land)continue;const[x1,y1]=wPos(r[0]),[x2,y2]=wPos(r[1]);ctx.strokeStyle='rgba(60,40,20,.55)';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
 // 海路
 ctx.setLineDash([8,8]);ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=2.5;for(const r of ROADS){const a=K[r[0]],b=K[r[1]];if(a.land===b.land)continue;const[x1,y1]=wPos(r[0]),[x2,y2]=wPos(r[1]);ctx.beginPath();ctx.moveTo(x1,y1);ctx.quadraticCurveTo(640,300,x2,y2);ctx.stroke();
  const mx=.25*x1+.5*640+.25*x2,my=.25*y1+.5*300+.25*y2;otxt('遣明航路　'+r[3]+' 日',mx,my-10,14,'#e8f4ff','#0a1a2a',4,'center');}
 ctx.setLineDash([]);
 // 燈守群島
 otxt('燈守群島',640,92,22,'#ffe9b0','#2a1a0a',5,'center');
 for(const[fi,x,y]of WISL){const im=artImg('castle_'+fi);ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.arc(0,0,30,0,7);ctx.save();ctx.clip();if(im)ctx.drawImage(im,-30,-30,60,60);else{ctx.fillStyle='#3a2a1a';ctx.fillRect(-30,-30,60,60);}ctx.restore();ctx.strokeStyle='#ffd878';ctx.lineWidth=3;ctx.stroke();ctx.restore();
  const nm=['緋燈家','潮燈家','櫻穗家','焰鍛家','玄符家','霜影家','月鈴家'][fi];otxt(nm,x,y+50,13,'#fff3d0','#1a0a0a',4,'center');zone('wi'+fi,x-32,y-32,64,64,()=>{G.overlay={type:'worldall'};openFamily(fi);G.overlay.back={type:'worldall'};});}
 // 城池
 const hj=hjActive?hjActive():false;
 K.forEach((k,i)=>{const[x,y]=wPos(i),ow=kuniOwner(i),col=(ow>=0&&FACTIONS[ow])?FACTIONS[ow].c:'#bbb';ctx.fillStyle='#1a1008';ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.fill();ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,7,0,7);ctx.fill();
  if(portInfo(i)){txt('⚓',x+12,y-8,13,'#fff','left',900);}
  if(hj&&typeof poiAt==='function'&&poiAt(i).some(p=>p.type==='hj'&&!poiDone(p))){ctx.strokeStyle='rgba(240,200,32,'+(.5+.4*Math.sin(t*3))+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,13,0,7);ctx.stroke();}
  otxt(k.n,x,y+22,12,'#fff6e0','#1a1008',3,'center');zone('wn'+i,x-16,y-16,32,32,()=>{if(G.kuni===i){toast('你已在'+k.n,1400);return;}G.overlay={type:'wmap'};G.travelTo=i;SFX.ok();toast('前往'+k.n+(k.land!==K[Math.max(0,G.kuni||0)].land?'（跨海，自動搭船）':''),2200);});});
 // 玩家位置
 {const i=Math.max(0,kuniHere());const[x,y]=wPos(i);ctx.strokeStyle='rgba(255,230,120,'+(.6+.4*Math.sin(t*5))+')';ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,17+Math.sin(t*5)*2,0,7);ctx.stroke();otxt('你',x,y-20,15,'#ffe070','#1a1008',4,'center');}
 otxt('中原（三國）',250,84,24,'#fff0c8','#3a2a10',5,'center');otxt('日本（戰國）',1020,84,24,'#e8ffd0','#1a3a10',5,'center');
 txt('點城池自動前往（跨海會自動走到港口搭船）　點群島可拜訪降鬼七家　Esc 離開',W/2,H-18,15,'#cfe4ff','center');
 button('wax',W-170,16,150,46,'離開',()=>{G.overlay={type:'wmap'};SFX.ok();},{size:18});if(pressed.back)G.overlay={type:'wmap'};}
{const _od=overlayDraw;overlayDraw=function(){const o=G.overlay;if(o&&o.type==='worldall'){drawWorldAll(o);return;}return _od.apply(this,arguments);};
 const _dw=drawWmap;drawWmap=function(o){const r=_dw.apply(this,arguments);try{if(G.overlay===o)button('worldallbtn',24,H-126,150,44,'🌏 天下全圖',()=>{G.overlay={type:'worldall'};SFX.ok();},{size:17});}catch(e){console.error('WORLDBTN '+e.message);}return r;};
 const _wu=wmUpdate;wmUpdate=function(w,L,dt){
  if(G.travelTo!=null){if(G.wmPtr&&G.wmPtr.new)G.travelTo=null;}
  if(G.travelTo!=null&&!w.boat&&!w.path.length&&!G.dialog&&!G.trans&&G.overlay&&G.overlay.type==='wmap'){const K=kuniInit(),d=G.travelTo;
   if(K[d].land===w.land){if(wmNear(w,L)===d){G.travelTo=null;delete w.blk[d];wmArrive(w,d);return;}if(L.pos[d])w.path=wmPath(w,L,L.pos[d][0],L.pos[d][1]);if(!w.path.length)G.travelTo=null;}
   else{const pi=w.nodes.find(i=>portInfo(i));if(pi==null)G.travelTo=null;else if(wmNear(w,L)===pi){if(!sailTo(w,pi,true))G.travelTo=null;return;}else{w.path=wmPath(w,L,L.pos[pi][0],L.pos[pi][1]);if(!w.path.length)G.travelTo=null;}}}
  return _wu.apply(this,arguments);};}

// ===== v6.65 CMD-186：身分晉升與謀反（仕官→升階→城主→謀反／獨立／投敵；在野頭銜）=====
const RK3=['白身','都尉','校尉','中郎將','太守','州牧','刺史長','君主'];
function careerInit(){if(!G.career)G.career={lord:null,fav:0,dis:0,city:null,owned:false,daimyo:false,mon:-1,cmd:0,hist:[]};return G.career;}
function rkSync(){const w=(G.party&&G.party[0]&&G.party[0].def&&G.party[0].def.w)||'';if(w==='三國'&&!RANKS._s3){RANKS._s3=RANKS.map(r=>r[1]);RANKS.forEach((r,i)=>{r[1]=RK3[i];});}}
function careerTitle(){const c=careerInit(),w=(G.party&&G.party[0]&&G.party[0].def&&G.party[0].def.w)||'';
 if(c.daimyo)return w==='三國'?'君主':'大名';if(typeof ownedBase==='function'&&ownedBase())return '海賊寨主';if(G.biz&&G.biz.kaisen>0)return '商人頭';
 if(G.party&&G.party.some(h=>h.job==='ninja')&&rankIdx()>=4)return '上忍';if(G.prov&&typeof ownedCount==='function'&&ownedCount()>=1&&(G.party[0].def.id||'').match(/^(akane|souma|aoi|gen|tetsu|gou|lamp)/))return '降鬼家主';
 return RANKS[rankIdx()][1];}
function careerCity(){const c=careerInit(),K=kuniInit();if(c.lord==null||c.city!=null||rankIdx()<4)return;const here=Math.max(0,kuniHere());let bi=-1,bd=1e9;K.forEach((k,i)=>{if(kuniOwner(i)!==c.lord)return;const d=Math.abs(k.x-K[here].x)+Math.abs(k.y-K[here].y)+(k.land!==K[here].land?80:0);if(d<bd){bd=d;bi=i;}});
 if(bi>=0){c.city=bi;c.dev=1;toast(`受封為「${K[bi].n}・${K[bi].castle}」城主！可在該城行內政`,4200);c.hist.push('受封'+K[bi].n);}}
function careerMonth(){const c=careerInit();c.cmd=0;if(c.lord!=null){c.dis=clamp(c.dis+(c.fav<40?3:c.fav>=60?-3:0),0,100);}if(c.city!=null&&(c.lord!=null||c.owned)){const st=c.st||{};const inc=Math.max(0,Math.round((60+(c.dev||1)*45+((st.農業||0)+(st.商業||0))*1.2)*(1+((c.incPct||0)+(c.incMonth||0))/100)));c.incMonth=0;G.gold+=inc;if(c.owned||c.daimyo)G.gold+=0;toast(`城主月收：${kuniInit()[c.city].n} 上繳 ${inc} 文`,2200);}}
// ---- 身分頁 ----
function drawCareer(o){const c=careerInit(),K=kuniInit(),rows=[];const ri0=rankIdx(),nxt=RANKS[ri0+1];
 rows.push({label:`現任身分：${careerTitle()}`,sub:`名聲 ${G.fame||0}${nxt?`　下一階「${nxt[1]}」需 ${nxt[0]}`:'　已達最高階'}　${c.lord!=null?'主君：'+FACTIONS[c.lord].n+'（'+FACTIONS[c.lord].lord+'）':'目前在野，沒有主君'}`,btn:[]});
 if(c.lord==null&&!c.daimyo){for(const f of [1,2,3,4]){rows.push({label:`仕官於 ${FACTIONS[f].n}`,sub:`主君 ${FACTIONS[f].lord}　${FACTIONS[f].per}`,btn:[{t:'仕官',dis:(G.fame||0)<50,why:'名聲需 50 以上',fn:()=>{c.lord=f;c.fav=30;c.dis=10;addFame(10);c.hist.push('仕官'+FACTIONS[f].n);toast(`投入${FACTIONS[f].n}麾下，名聲 +10`,2600);SFX.lvl();}}]});}}
 else if(c.lord!=null){
  rows.push({label:`主君好感 ${c.fav}／100　不滿 ${c.dis}／100`,sub:'戰鬥獲勝與獻上戰功可提高好感；好感低則不滿會逐月上升',btn:[{t:'獻上戰功 200文',dis:G.gold<200||c.fav>=100,why:G.gold<200?'文錢不足':'好感已滿',fn:()=>{G.gold-=200;c.fav=Math.min(100,c.fav+8);c.dis=Math.max(0,c.dis-5);SFX.ok();toast('主君龍心大悅，好感 +8',1800);}}]});
  if(c.city!=null){const k=K[c.city];
   rows.push({label:`城主：${k.n}・${k.castle}（開發 Lv${c.dev||1}）`,sub:`每月上繳 ${60+(c.dev||1)*45} 文　本月內政指令：${c.cmd?'已用':'可用'}`,btn:[{t:'開墾 150文',dis:c.cmd||G.gold<150,why:c.cmd?'本月已下令':'文錢不足',fn:()=>{G.gold-=150;c.dev=Math.min(9,(c.dev||1)+1);c.cmd=1;SFX.ok();toast('開墾完成，開發 +1',1800);}},{t:'徵兵 200文',dis:c.cmd||G.gold<200,why:c.cmd?'本月已下令':'文錢不足',fn:()=>{armyInit();G.gold-=200;G.army[0]=Math.round((G.army[0]+2)*10)/10;c.cmd=1;SFX.coin();toast('徵得長槍足輕 200 人',1800);}}]});
   rows.push({label:'任命部下／安撫領民',sub:'本月指令：安撫領民，不滿 -8',btn:[{t:'安撫 100文',dis:c.cmd||G.gold<100,why:c.cmd?'本月已下令':'文錢不足',fn:()=>{G.gold-=100;c.dis=Math.max(0,c.dis-8);c.cmd=1;SFX.ok();toast('領民安心，不滿 -8',1800);}}]});
   const ok1=c.dis>=40,ok2=armyTotal()>=1500,ok3=(G.ret||[]).length>=2;
   rows.push({label:'謀反：奪取此城',sub:`條件：不滿≥40（${c.dis}）${ok1?'✓':'✗'}　兵力≥1500（${armyTotal()}）${ok2?'✓':'✗'}　同心武將≥2（${(G.ret||[]).length}）${ok3?'✓':'✗'}　代價：名聲-40、與舊主敵對`,btn:[{t:'起兵',dis:!(ok1&&ok2&&ok3),why:'條件未達成',fn:()=>{careerRebel(c);}}]});
   const tg=[1,2,3,4].filter(f=>f!==c.lord);for(const f of tg.slice(0,2))rows.push({label:`投敵：帶城投靠 ${FACTIONS[f].n}`,sub:'名聲-10，隨從有武將離去；新主君好感從 20 起算',btn:[{t:'投靠',fn:()=>{c.lord=f;c.fav=20;c.dis=20;G.fame=Math.max(0,(G.fame||0)-10);if(G.ret&&G.ret.length)G.ret.pop();c.hist.push('投靠'+FACTIONS[f].n);toast(`帶城投靠${FACTIONS[f].n}`,2600);SFX.ok();}}]});}
  rows.push({label:'辭官',sub:'離開主君回到在野（城主之位交還）',btn:[{t:'辭官',fn:()=>{c.lord=null;c.city=null;c.fav=0;c.dis=0;toast('辭官而去',1800);SFX.ok();}}]});}
 if(c.owned&&!c.daimyo){rows.push({label:'獨立：自立為'+((G.party[0].def.w==='三國')?'君主':'大名'),sub:'需握有自己的城與兵力 1000：全國承認你的勢力，名聲 +25',btn:[{t:'自立',dis:armyTotal()<1000,why:'兵力不足 1000',fn:()=>{c.daimyo=true;addFame(25);c.hist.push('自立');toast('你自立為一方霸主！',3200);SFX.lvl();}}]});}
 if(c.hist.length)rows.push({label:'仕途紀錄',sub:c.hist.slice(-6).join(' → '),btn:[]});
 rows.push({label:'離開',sub:'回到大地圖',btn:[{t:'離開',fn:()=>{G.overlay={type:'wmap'};}}]});
 drawList(o,'身分與仕途',rows,`${calStr()}　文錢 ${G.gold}`);}
function careerRebel(c){const K=kuniInit(),city=c.city,lord=c.lord;G.fame=Math.max(0,(G.fame||0)-40);frInit();frAdd(lord,-40);
 const en=enemyArmy(city);const A=abStart({kind:'siege',siege:true,k:city,f:lord,en,lord:FACTIONS[lord].lord,title:'謀反：'+K[city].n,back:{type:'career'},onEnd:(win,my)=>{G.army=my;const res=[];if(win){c.owned=true;c.lord=null;c.dis=0;c.hist.push('謀反奪取'+K[city].n);if(K[city].si<0){G.conq=G.conq||{};G.conq[city]=0;}res.push(`謀反成功！奪下${K[city].n}，成為獨立勢力。可到身分頁「自立」。`);}else{c.dis=Math.min(100,c.dis+10);res.push('謀反失敗，兵力折損，不滿上升。');}return res;}});return A;}
{const _od=overlayDraw;overlayDraw=function(){const o=G.overlay;if(o&&o.type==='career'){drawCareer(o);return;}return _od.apply(this,arguments);};
 const _dw=drawWmap;drawWmap=function(o){const r=_dw.apply(this,arguments);try{if(G.overlay===o){button('careerbtn',24,H-176,150,44,'📜 身分仕途',()=>{G.overlay={type:'career'};SFX.ok();},{size:17});}}catch(e){console.error('CAREERBTN '+e.message);}return r;};
 const _wu=wmUpdate;wmUpdate=function(w,L,dt){rkSync();const c=careerInit();const m=monthOf(G.day);if(c.mon<0)c.mon=m;else if(m!==c.mon){c.mon=m;try{careerMonth();}catch(e){console.error(e);}}
  if(c.lord!=null&&c.city==null&&rankIdx()>=4&&(G.t%1<.05))careerCity();return _wu.apply(this,arguments);};
 const _eb=endBattle;endBattle=function(){const win=B&&B.state==='win';const r=_eb.apply(this,arguments);try{const c=careerInit();if(win&&c.lord!=null){c.fav=Math.min(100,c.fav+2);}}catch(e){}return r;};
 const _ar=drawArrMenu;drawArrMenu=function(o){const c=careerInit();if(c.city!=null&&o&&o.i===c.city&&!o._cr){o._cr=1;}return _ar.apply(this,arguments);};}

// ===== v6.66 CMD-195 外部內容載入（assets/data/index.json → EVT_ALL）=====
const EXT_INFO={events:0,files:[],bad:[]};
(function(){try{const x=new XMLHttpRequest();x.open('GET','assets/data/charmap.json?v=673',false);x.send();const d=JSON.parse(x.responseText);let n=0;for(const k in d.map){const id='p_'+d.map[k];if(PDEF[id]){EVID[k]=id;n++;}}EXT_INFO.chars=n;}catch(err){console.error('CHARMAP '+err.message);}})();
(function(){try{const x=new XMLHttpRequest();x.open('GET','assets/data/index.json?v='+(window.__BUILD||666),false);x.send();if(x.status!==200&&x.status!==0)return;const idx=JSON.parse(x.responseText);
 const seen=new Set(EVT_ALL.map(e=>e.id));
 for(const f of (idx.events||[])){try{const y=new XMLHttpRequest();y.open('GET','assets/data/events_ext/'+f+'?v='+(idx.rev||1),false);y.send();const a=JSON.parse(y.responseText);let n=0;
  for(const e of a){if(!e||!e.id||seen.has(e.id)||!e.trigger||!Array.isArray(e.text)||!Array.isArray(e.choices)||!e.choices.length){EXT_INFO.bad.push(f+':'+(e&&e.id));continue;}
   if(e.choices.some(c=>!c||typeof c.t!=='string')){EXT_INFO.bad.push(f+':'+e.id);continue;}
   for(const c of e.choices){if(c.unlock&&!EVID[c.unlock]){c.result=Object.assign({},c.result);c.result.fame=(c.result.fame||0)+20;(c.job)&&delete c.job;delete c.unlock;}}
   seen.add(e.id);EVT_ALL.push(e);n++;}
  EXT_INFO.events+=n;EXT_INFO.files.push(f+'('+n+')');}catch(err){EXT_INFO.bad.push(f+':load');}}
 }catch(err){}})();

// ===== v6.67 CMD-188 技能卡系統（交涉／內政／生活；資料 assets/data/skillcards.json）=====
const CARDS={list:[],by:{},decks:{},ok:false};
(function(){try{const x=new XMLHttpRequest();x.open('GET','assets/data/skillcards.json?v=667',false);x.send();const d=JSON.parse(x.responseText);CARDS.list=d.cards;d.cards.forEach(c=>CARDS.by[c.id]=c);CARDS.decks=d.meta.starter_decks;CARDS.ok=true;}catch(e){console.error('CARDS '+e.message);}})();
const CSUB_G={茶道:'雅趣',鍛冶:'品質',醫術:'傷病回復',鑑定:'真偽點數',書畫:'作品評價',修行:'修行經驗'};
const CBASIC=['N001','N002','N003','N004','N009','N021','N022','D001','D005','D009','D011','D013','D017','L001','L005','L009','L010','L013','L016','L018','L019'];
const CDECK_OF={武士:'武將',商人:'商人',忍者:'忍者',醫者:'醫者',除魔師:'降鬼術士',海賊:'海賊',陰陽符師:'降鬼術士',祭祀巫女:'降鬼術士',退魔劍士:'武將',潮巫:'降鬼術士',田神守:'武將',影巫:'忍者',靈具匠:'茶人',靈藥師:'醫者'};
const CNEGO=[{n:'行商人',t:'貪財'},{n:'老將',t:'重義'},{n:'學者',t:'好學'},{n:'名門武士',t:'好名'},{n:'怯懦官吏',t:'膽小'},{n:'倔強匠人',t:'頑固'},{n:'疑心諸侯',t:'多疑'}];
const CRAR={N:'#b8b8b8',R:'#4aa8ff',SR:'#c070ff',UR:'#ffb030'},CTYP={戰法:'#4a2a2a',交涉:'#2a3a52',內政:'#2a4a36',生活:'#4a3a24'};
function cardInit(){if(!CARDS.ok)return false;if(!G.cards){G.cards={};G.cdk={};let jn='';try{const h=G.party&&G.party[0];const j=JOBS.find(j=>j.id===(h&&h.job));jn=j?j.n:'';}catch(e){}
  for(const id of (CARDS.decks[CDECK_OF[jn]||'武將']||[])){if(!CARDS.by[id])continue;G.cards[id]=1;G.cdk[id]=Math.min(3,(G.cdk[id]||0)+1);}
  for(const id of CBASIC)if(!G.cards[id]){G.cards[id]=1;G.cdk[id]=1;}}return true;}
function cardLv(id){return (G.cards&&G.cards[id])||0;}
function cardGain(id){cardInit();const c=CARDS.by[id];if(!c)return;if(G.cards[id]){if(G.cards[id]<3){G.cards[id]++;toast(`技能卡「${c.name}」升為 Lv${G.cards[id]}`,2400);}else{G.gold+=50;toast(`「${c.name}」已滿級，折金 50 文`,2000);}}else{G.cards[id]=1;G.cdk[id]=1;toast(`獲得技能卡「${c.name}」（${c.type}・${c.rarity}）`,2600);}}
function cardDrop(types){cardInit();const w={N:60,R:30,SR:9};const pool=CARDS.list.filter(c=>c.rarity!=='UR'&&(!types||types.includes(c.type)));const tot=pool.reduce((s,c)=>s+(w[c.rarity]||1),0);let r=Math.random()*tot;for(const c of pool){r-=(w[c.rarity]||1);if(r<=0){cardGain(c.id);return c;}}}
function cEff(c,lv){const L=c.levels[Math.min(lv,c.levels.length)-1]||c.levels[0],t=L.text,e={g:{},gold:0,draw:0,ap:0,nm:1,cond:/若|時|曾|同出身|在市集|對.*者|成交|完成時|每|看出|持有/.test(t)};
 const re=/(心證|警戒|農業|商業|城防|兵力|訓練|治安|民忠|雅趣|品質|傷病回復|真偽點數|作品評價)(?:產量)?\s*([+＋−\-])\s*(\d+)(%?)/g;let m;while((m=re.exec(t))){if(m[4])continue;const n=(m[2]==='+'||m[2]==='＋'?1:-1)*(+m[3]);e.g[m[1]]=(e.g[m[1]]||0)+n;}
 if((m=/經驗\s*\+\s*(\d+)/.exec(t)))e.g['修行經驗']=+m[1];if((m=/抽\s*(\d+)\s*張/.exec(t)))e.draw=+m[1];if((m=/行動點\s*\+\s*(\d+)/.exec(t)))e.ap=+m[1];
 if((m=/獲得金\s*(\d+)/.exec(t)))e.gold+=+m[1];if((m=/(?:消耗金|金\s*[−-])\s*(\d+)/.exec(t)))e.gold-=+m[1];if((m=/下一張.{0,4}卡.{0,3}效果\s*\+\s*(\d+)%/.exec(t)))e.nm=1+m[1]/100;
 return e;}
function heroLv(){return (G.party&&G.party[0]&&G.party[0].lv)||1;}
function cStat(n){return Math.min(95,50+heroLv()*2+(G.fame||0)/100);}
function cardStart(mode,opt){if(!cardInit())return;opt=opt||{};const type=mode==='nego'?'交涉':mode==='dom'?'內政':'生活';const ids=[];
 for(const id in G.cards){const c=CARDS.by[id];if(!c||c.type!==type)continue;if(mode==='life'&&c.sub!==opt.sub)continue;for(let i=0;i<(G.cdk[id]||1);i++)ids.push(id);}
 if(mode==='life'&&opt.sub==='修行'){}
 if(!ids.length){toast('這個玩法還沒有可用的技能卡');return;}
 const S=Object.assign({type:'cplay',mode,back:G.overlay&&(G.overlay.type==='cards'||G.overlay.type==='market')?G.overlay:{type:'wmap'},deck:ids.sort(()=>Math.random()-.5),hand:[],disc:[],ap:3,turn:1,max:mode==='nego'?5:mode==='life'?3:1,g:{},log:[],mul:1,nm:1,last:null,over:null,rev:false},opt);
 if(mode==='nego')S.g={心證:10,警戒:10};else if(mode==='life')S.g={[CSUB_G[opt.sub]]:0};else{const c=careerInit();S.city=c.city;S.g=null;}
 cDraw(S,5);G.overlay=S;SFX.ok();}
function cDraw(S,n){while(n-->0&&S.hand.length<7){if(!S.deck.length){S.deck=S.disc.sort(()=>Math.random()-.5);S.disc=[];}if(!S.deck.length)break;S.hand.push(S.deck.pop());}}
function cPlay(S,i){const id=S.hand[i],c=CARDS.by[id],lv=cardLv(id)||1,e=cEff(c,lv);if(S.over)return;if(c.cost>S.ap){SFX.no();toast('行動點不足');return;}
 if(e.gold<0&&G.gold<-e.gold){SFX.no();toast('文錢不足');return;}
 let mul=S.nm*(S.mode==='dom'?S.mul:1);S.nm=1;if(c.stat)mul*=1+(cStat(c.stat)-50)/100;if(c.combo&&S.last&&(S.last===c.combo.after||(CARDS.by[S.last]&&(CARDS.by[S.last].tags||[]).includes(c.combo.after)))){mul*=1.2;S.log.push('連攜加成 ×1.2');}
 if(e.cond&&!/N017|N020|N024/.test(id))mul*=.6;
 if(S.mode==='nego'){const tr=c.trait&&(c.trait[S.trait]!=null?c.trait[S.trait]:(id==='N024'?1:undefined));if(tr!=null)mul*=tr;
  if(id==='N017'){e.g.心證=Math.max(4,Math.floor((G.fame||0)/100)*4);}
  if(id==='N020'){mul=(c.trait[S.trait]?1:-.25)*mul;}
  if(id==='N011'){S.pend=1.5;e.g={};}
  if(id==='N009')S.rev=true;
  if(e.g.心證>0){let gm=mul;if(S.pend&&id!=='N011'){gm*=S.pend;S.pend=0;}S.g.心證=Math.min(100,S.g.心證+Math.round(e.g.心證*gm));}
  if(e.g.警戒)S.g.警戒=clamp(S.g.警戒+e.g.警戒,0,100);
  if(id==='N010')S.max++;}
 else if(S.mode==='life'){mul*=1.5;const k=CSUB_G[S.sub];if(e.g[k]!=null)S.g[k]=Math.min(100,S.g[k]+Math.round(e.g[k]*mul));if(e.g['修行經驗'])S.g[k]=Math.min(100,S.g[k]+Math.round(e.g['修行經驗']*mul*2));if(/疲勞/.test(c.levels[0].text))S.g[k]=Math.min(100,S.g[k]+3);if(!Object.keys(e.g).length&&!e.nm)S.g[k]=Math.min(100,S.g[k]+4);}
 else{const cc=careerInit();cc.st=cc.st||{農業:30,商業:30,城防:20,兵力:0,訓練:20,治安:30,民忠:50};for(const k in e.g){if(cc.st[k]==null)continue;cc.st[k]=Math.max(0,cc.st[k]+Math.round(e.g[k]*(e.g[k]>0?mul:1)));if(k!=='兵力')cc.st[k]=Math.min(100,cc.st[k]);}
  if(id==='D022')S.mul=1.3;if(id==='D007'){cc.incPct=(cc.incPct||0)+8;}if(id==='D018'){cc.incMonth=(cc.incMonth||0)-20;}}
 if(e.gold)G.gold=Math.max(0,G.gold+e.gold);if(e.nm>1)S.nm=e.nm;
 S.ap-=c.cost+0;S.ap+=e.ap;S.last=id;S.disc.push(id);S.hand.splice(i,1);if(e.draw)cDraw(S,e.draw);S.log.push(`${c.name}Lv${lv}：${c.levels[Math.min(lv,c.levels.length)-1].text}`);if(S.log.length>6)S.log.shift();SFX.ok();
 if(S.mode==='nego'){if(S.g.心證>=100)cFinish(S,true);else if(S.g.警戒>=100)cFinish(S,false);}
 else if(S.mode==='life'&&S.g[CSUB_G[S.sub]]>=100)cFinish(S,true);}
function cEnd(S){if(S.over)return;S.disc.push(...S.hand.splice(2));S.turn++;if(S.mode==='nego'){S.g.警戒=Math.min(100,S.g.警戒+6+(S.trait==='多疑'?4:0));S.log.push('對方戒心上升');if(S.g.警戒>=100){cFinish(S,false);return;}}
 if(S.turn>S.max){cFinish(S,S.mode==='dom'?true:S.mode==='life'?true:false);return;}S.ap=3;cDraw(S,5);}
function cFinish(S,win){if(S.over)return;let msg='';
 if(S.mode==='nego'){if(win){const g=120+Math.floor(Math.random()*180);G.gold+=g;addFame(3);msg=`交涉成功！獲得 ${g} 文，名聲 +3。`;const c=cardDrop();if(c)msg+=`　習得「${c.name}」`;}else msg='交涉破裂……對方不再理會你。';}
 else if(S.mode==='dom'){const cc=careerInit();cc.domMon=monthOf(G.day);msg=`本月內政完成。${cc.city!=null?kuniInit()[cc.city].n+' 各項數值已更新':''}`;}
 else{const k=CSUB_G[S.sub],g=S.g[k];msg=`${S.sub}完成：${k} ${g}。`;let gold=g>=100?300:g>=70?150:g>=40?60:0;if(S.sub==='修行'){try{evGive({exp:g*2});}catch(e){}msg+=` 全隊經驗 +${g*2}`;}else if(gold){G.gold+=gold;msg+=` 獲得 ${gold} 文`;}
  if(g>=100){const c=cardDrop();if(c)msg+=`　習得「${c.name}」`;}if(g>=40)addFame(Math.floor(g/25));}
 S.over={win,msg};SFX.lvl();}
function cCardDraw(id,lv,x,y,w,h,btnId,cb,dis){const c=CARDS.by[id];button(btnId,x,y,w,h,'',cb,{disabled:false,bg:CTYP[c.type]||'#222',border:CRAR[c.rarity],r:12});
 ctx.save();ctx.globalAlpha=dis?.55:1;rr(ctx,x+8,y+8,28,28,14);ctx.fillStyle='#f0b44c';ctx.fill();txt(String(c.cost),x+22,y+23,18,'#2a1a10','center');
 fitTxt(c.name,x+42,y+23,w-50,19,'#fff3d0');txt(`${c.type}・${c.sub}　Lv${lv}`,x+10,y+52,13,CRAR[c.rarity]);
 const t=c.levels[Math.min(lv,c.levels.length)-1].text;wrapText(t,x+10,y+78,w-20,14,4,'#f3e6c8');if(c.req)txt('需：'+c.req,x+10,y+h-14,12,'#f0a0a0');ctx.restore();}
function drawCPlay(o){const S=o;panel(30,24,W-60,H-48,S.mode==='nego'?'交涉':S.mode==='dom'?'內政':'生活：'+S.sub);
 const nm=S.mode==='nego'?`對象：${S.opp}　個性：${S.rev||S.turn>=3?S.trait:'？（用「傾聽」看穿）'}`:S.mode==='dom'?`主持 ${S.city!=null?kuniInit()[S.city].n:''} 內政（每月一次）`:`${S.sub}`;
 txt(nm,60,92,20,'#c8e8ff');txt(`回合 ${Math.min(S.turn,S.max)}／${S.max}　行動點`,60,124,18,'#f3e6c8');for(let i=0;i<Math.max(3,S.ap);i++){ctx.beginPath();ctx.arc(250+i*30,124,11,0,7);ctx.fillStyle=i<S.ap?'#f0b44c':'#403848';ctx.fill();}
 const bar=(l,v,y,col)=>{txt(`${l} ${v}`,60,y,17,'#f3e6c8');rr(ctx,200,y-10,300,20,10);ctx.fillStyle='rgba(255,255,255,.1)';ctx.fill();if(v>0){rr(ctx,200,y-10,Math.max(20,300*clamp(v,0,100)/100),20,10);ctx.fillStyle=col;ctx.fill();}};
 if(S.g){let yy=170;for(const k in S.g){bar(k,S.g[k],yy,k==='警戒'?'#e05050':'#4aa8ff');yy+=36;}}else{const cc=careerInit();let yy=170;for(const k of ['農業','商業','城防','訓練','治安','民忠']){bar(k,(cc.st||{})[k]||0,yy,'#4aa8ff');yy+=30;}txt(`兵力 ${(cc.st||{}).兵力||0}`,60,yy+4,17,'#f3e6c8');}
 txt('出牌紀錄',560,92,18,'#f0c878');S.log.slice(-6).forEach((l,i)=>fitTxt(l,560,126+i*30,640,16,'#c8b8a0'));
 txt(`牌庫 ${S.deck.length}　棄牌 ${S.disc.length}`,60,H-300,15,'#a89880');
 const n=S.hand.length,cw=162,ch=236,gap=6,x0=(W-(n*cw+(n-1)*gap))/2;S.hand.forEach((id,i)=>{const c=CARDS.by[id];cCardDraw(id,cardLv(id)||1,x0+i*(cw+gap),H-ch-44,cw,ch,'cp'+i,()=>{if(S.over)return;cPlay(S,i);},c.cost>S.ap);});
 if(!S.over){button('cpend',W-250,H-ch-96,190,46,'結束回合',()=>cEnd(S),{size:20});button('cpquit',W-250,H-ch-148,190,40,'放棄',()=>{G.overlay=S.back||null;},{size:16});}
 if(S.over){rr(ctx,240,200,W-480,240,16);ctx.fillStyle='rgba(8,5,12,.94)';ctx.fill();ctx.strokeStyle='#f0b44c';ctx.lineWidth=2;ctx.stroke();txt(S.over.win?'成功':'結束',W/2,250,34,S.over.win?'#f0b44c':'#e08080','center');wrapText(S.over.msg,280,310,W-560,20,6,'#f3e6c8');button('cpdone',W/2-90,370,180,50,'完成',()=>{G.overlay=S.back||null;SFX.ok();},{size:22});}}
function drawCardMenu(o){if(!cardInit()){G.overlay=null;return;}const cc=careerInit(),cnt=t=>Object.keys(G.cards).filter(k=>CARDS.by[k]&&CARDS.by[k].type===t).length;const rows=[];
 for(const q of CNEGO)rows.push({label:`交涉：${q.n}`,sub:'心證 0→100 成功，警戒 100 失敗，5 回合。每個對象有個性，卡牌倍率不同',btn:[{t:'交涉',fn:()=>cardStart('nego',{opp:q.n,trait:q.t})}]});
 const dm=cc.city!=null&&cc.domMon!==monthOf(G.day);rows.push({label:'內政：主持領城',sub:cc.city==null?'需先在「身分仕途」成為城主（部將以上授城）':(cc.domMon===monthOf(G.day)?'本月已主持過':'每月一次，內政卡效果直接加在城的數值上'),btn:[{t:'主持',dis:!dm,why:cc.city==null?'尚未擔任城主':'本月已主持',fn:()=>cardStart('dom')}]});
 for(const s of Object.keys(CSUB_G))rows.push({label:`生活：${s}`,sub:`3 回合，目標 ${CSUB_G[s]} 達 100。獎勵依完成度；滿分有機會習得新卡`,btn:[{t:'開始',fn:()=>cardStart('life',{sub:s})}]});
 for(const t of ['戰法','交涉','內政','生活'])rows.push({label:`卡冊：${t}（${cnt(t)}／${CARDS.list.filter(c=>c.type===t).length} 張）`,sub:t==='戰法'?'戰法卡已可收藏，戰鬥中使用將於後續版本開放':'瀏覽持有的卡與等級',btn:[{t:'瀏覽',fn:()=>{G.overlay={type:'cbook',tp:t,back:o,cur:0};}}]});
 drawList(o,'🃏 技能卡',rows,'每個玩法的牌組＝該類全部持有卡（同名最多 3 張）。重複取得同名卡會升級（最高 Lv3）。');}
function drawCBook(o){const ids=Object.keys(G.cards).filter(k=>CARDS.by[k]&&CARDS.by[k].type===o.tp);const rows=ids.map(k=>{const c=CARDS.by[k],lv=G.cards[k];return{label:`${c.name}　Lv${lv}　費用${c.cost}　${c.sub}・${c.rarity}${c.troops&&c.troops.length?'　兵種：'+c.troops.join('/'):''}`,sub:c.levels[lv-1].text,btn:[]};});drawList(o,'卡冊：'+o.tp,rows,`持有 ${ids.length} 張`);}
{const _od=overlayDraw;overlayDraw=function(){const o=G.overlay;if(o){if(o.type==='cards'){drawCardMenu(o);return;}if(o.type==='cplay'){drawCPlay(o);return;}if(o.type==='cbook'){drawCBook(o);return;}}return _od.apply(this,arguments);};
 const _dw=drawWmap;drawWmap=function(o){const r=_dw.apply(this,arguments);try{if(G.overlay===o&&CARDS.ok)button('cardbtn',24,H-226,150,44,'🃏 技能卡',()=>{G.overlay={type:'cards',cur:0,back:o};SFX.ok();},{size:17});}catch(e){console.error('CARDBTN '+e.message);}return r;};}

// ===== v6.70 CMD-185 大地圖：立牌主角、日中城圖示（本城/支城/砦）、市集 =====
const WMK={};(function(){try{const x=new XMLHttpRequest();x.open('GET','assets/data/markets_ext.json?v=670',false);x.send();Object.assign(WMK,JSON.parse(x.responseText));}catch(e){console.error('WMK '+e.message);}})();
const WMIMG={};function wmImg(set){if(!WMIMG[set]){const im=new Image();im.src='assets/act/'+set+'_idle.webp';WMIMG[set]=im;}return WMIMG[set];}
function wmTier(i){const k=kuniInit()[i];return WMK[k.n]?0:(k.si>=0?1:2);}
function wmCastleOld(px,py,tier,jp,col){ctx.save();ctx.translate(px,py);const s=tier===0?1.15:tier===1?.9:.65;ctx.scale(s,s);
 ctx.fillStyle='#d9c99c';ell(ctx,0,-3,19,15);ctx.fill();
 if(jp){ctx.fillStyle='#7a7a82';ctx.fillRect(-15,0,30,8);ctx.fillStyle='#f4f0e6';ctx.fillRect(-11,-8,22,8);
  if(tier<2){ctx.fillRect(-8,-15,16,7);ctx.fillStyle='#2f3a4a';ctx.beginPath();ctx.moveTo(-13,-8);ctx.lineTo(0,-13);ctx.lineTo(13,-8);ctx.fill();ctx.beginPath();ctx.moveTo(-10,-15);ctx.lineTo(0,-22);ctx.lineTo(10,-15);ctx.fill();if(tier===0){ctx.fillStyle='#e8c24a';ctx.fillRect(-2,-26,4,4);}}
  else{ctx.fillStyle='#6a4a2a';ctx.beginPath();ctx.moveTo(-12,-8);ctx.lineTo(0,-16);ctx.lineTo(12,-8);ctx.fill();}}
 else{ctx.fillStyle='#8b2a22';ctx.fillRect(-16,-6,32,14);ctx.fillStyle='#3a1a14';ctx.beginPath();ctx.arc(0,8,5,Math.PI,0);ctx.fill();ctx.fillRect(-5,3,10,5);
  if(tier<2){ctx.fillStyle='#a8362c';ctx.fillRect(-10,-16,20,10);ctx.fillStyle='#2e5a4a';ctx.beginPath();ctx.moveTo(-15,-16);ctx.lineTo(-10,-21);ctx.lineTo(10,-21);ctx.lineTo(15,-16);ctx.fill();if(tier===0){ctx.beginPath();ctx.moveTo(-18,-6);ctx.lineTo(-12,-10);ctx.lineTo(12,-10);ctx.lineTo(18,-6);ctx.fill();}}
  else{ctx.fillStyle='#2e5a4a';ctx.beginPath();ctx.moveTo(-17,-6);ctx.lineTo(-11,-12);ctx.lineTo(11,-12);ctx.lineTo(17,-6);ctx.fill();}}
 ctx.strokeStyle='#2a1a10';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(14,-6);ctx.lineTo(14,-24);ctx.stroke();ctx.fillStyle=col;ctx.fillRect(14,-24,9,6);
 ctx.restore();}
const WMI={};function wmI(n){if(!WMI[n]){const im=new Image();im.src='assets/wm/'+n+'.webp';WMI[n]=im;}return WMI[n];}
function wmMedal(n,px,py,sz,ring){const im=wmI(n);if(!im.complete||!im.naturalWidth)return false;ctx.save();ctx.beginPath();ctx.arc(px,py,sz/2,0,7);ctx.fillStyle='#10131c';ctx.fill();ctx.clip();ctx.drawImage(im,px-sz/2,py-sz/2,sz,sz);ctx.restore();ctx.strokeStyle=ring;ctx.lineWidth=3;ctx.beginPath();ctx.arc(px,py,sz/2,0,7);ctx.stroke();ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(px,py,sz/2+2,0,7);ctx.stroke();return true;}
function poiMed(n,x,y,ring,gray){const im=wmI(n);if(!im.complete||!im.naturalWidth)return false;const sz=48;ctx.save();ctx.fillStyle='rgba(0,0,0,.3)';ell(ctx,x,y+sz/2-4,sz/2,5);ctx.fill();ctx.beginPath();ctx.arc(x,y,sz/2,0,7);ctx.fillStyle='#10131c';ctx.fill();ctx.clip();ctx.drawImage(im,x-sz/2,y-sz/2,sz,sz);if(gray){ctx.fillStyle='rgba(90,160,255,.12)';ctx.fillRect(x-sz/2,y-sz/2,sz,sz);}ctx.restore();ctx.save();ctx.beginPath();ctx.arc(x,y,sz/2,0,7);ctx.lineWidth=3;ctx.strokeStyle=ring;ctx.stroke();ctx.restore();return true;}
{const _dc=drawCamp;drawCamp=function(x,y,hj,done,t,own){if(poiMed(hj?'poi_hj':'poi_mtn',x,y,done?'#6aa86a':hj?'#e8c020':'#a03020'))return;return _dc.apply(this,arguments);}}
{const _dn=drawNavyBase;drawNavyBase=function(x,y,t,joined){if(poiMed('poi_navy',x,y,joined?'#5ad0ff':'#3a7acc'))return;return _dn.apply(this,arguments);}}
function wmCastle(px,py,tier,jp,col){const nm=(jp?['jp_main','jp_branch','jp_fort']:['cn_main','cn_branch','cn_camp'])[tier],sz=[54,44,36][tier];ctx.fillStyle='rgba(0,0,0,.3)';ell(ctx,px,py+sz/2-6,sz/2,5);ctx.fill();if(!wmMedal(nm,px,py-6,sz,col))wmCastleOld(px,py,tier,jp,col);}
const HUBS=[];(function(){try{const x=new XMLHttpRequest();x.open('GET','assets/data/hubs.json?v=675',false);x.send();for(const h of JSON.parse(x.responseText))HUBS.push(h);}catch(e){console.error('HUBS '+e.message);}})();
function hubsAt(i){const n=kuniInit()[i].n;return HUBS.filter(h=>h.k===n);}
{const _dw=drawWmap;drawWmap=function(o){const r=_dw.apply(this,arguments);
 try{const w=G.wm;if(!w||G.overlay!==o)return r;const K=kuniInit(),L=wmLay();wmSetup(w,L);const t=performance.now()/1000,qi=wmQuest(),here=wmNear(w,L);
  ctx.save();ctx.beginPath();ctx.rect(L.mx,L.my,L.mw,L.mh);ctx.clip();
  for(const i of w.nodes){const k=K[i],[px,py]=L.pos[i],ow=kuniOwner(i),c=ow<0?'#6a6a6a':FACTIONS[ow].c;wmCastle(px,py,wmTier(i),k.land==='jp',c);otxt(k.n,px,py+[27,23,19][wmTier(i)]+4,14,'#fff7e0','#3a2a14',4);
   if(ow<0){ctx.fillStyle='rgba(60,40,80,.45)';ctx.beginPath();ctx.arc(px,py-4,18,0,7);ctx.fill();}
   if(WMK[k.n]){ctx.fillStyle='#f0b44c';rr(ctx,px-24,py-20,14,14,3);ctx.fill();txt('市',px-17,py-13,11,'#2a1a10','center',900);}
   if(i===qi){ctx.strokeStyle='#ffd24c';ctx.lineWidth=4;ctx.beginPath();ctx.arc(px,py-4,22+Math.sin(t*4)*3,0,7);ctx.stroke();otxt('★',px,py-36,22,'#ffd24c','#2a1a10',4);}
   if(i===here){ctx.strokeStyle='#e8402a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(px,py-4,17,0,7);ctx.stroke();}}
  for(const i of w.nodes){const hs=hubsAt(i);hs.forEach((h,j)=>{const[px,py]=L.pos[i];const hx=px+(j?-1:1)*34,hy=py-4;wmMedal('hub_'+h.art,hx,hy,30,'#f0b44c');otxt(h.n,hx,hy+22,10,'#ffe9a8','#2a1a10',3);});}
  if(!w.boat){const[ax,ay]=L.U(w.nx,w.ny),hp=G.party[0];if(hp){const set=t2Set(hp.def,{hero:1}),im=wmImg(set);if(im.complete&&im.naturalWidth){if(w._ax!=null&&Math.abs(ax-w._ax)>.3)w._fl=ax<w._ax?-1:1;w._ax=ax;const bob=w.mv?Math.abs(Math.sin(t*10))*3:Math.sin(t*2)*1;const h=70,wd=h*288/384,fy=h*370/384;
    ctx.fillStyle='rgba(0,0,0,.35)';ell(ctx,ax,ay+9,15,6);ctx.fill();ctx.save();ctx.translate(ax,ay+10-bob);ctx.scale(w._fl||1,1);ctx.drawImage(im,-wd/2,-fy,wd,h);ctx.restore();}}}
  ctx.restore();}catch(e){console.error('WMAPX '+e.message);}return r;};}
function mktAct(s){if(/說書|占卜|酒/.test(s))return null;if(/鍛冶|鐵|匠/.test(s))return{t:'鍛冶',sub:'鍛冶'};if(/醫|藥/.test(s))return{t:'醫術',sub:'醫術'};if(/茶|藝/.test(s))return{t:'茶道',sub:'茶道'};if(/鑑|古董|骨董/.test(s))return{t:'鑑定',sub:'鑑定'};if(/書|畫/.test(s))return{t:'書畫',sub:'書畫'};if(/道場|寺|道觀|太學|修/.test(s))return{t:'修行',sub:'修行'};return null;}
function drawMarketK(o){const k=kuniInit()[o.i],m=WMK[k.n]||{shops:[],npcs:[]},rows=[],f=evFl(),used={};
 for(const s of m.shops){if(/商店|市|兵書|書店/.test(s)&&!used.shop){used.shop=1;rows.push({label:`${s}：兵書舖`,sub:'花 400 文購入一張隨機技能卡（重複會升級）',btn:[{t:'購入 400',dis:G.gold<400,why:'文錢不足',fn:()=>{G.gold-=400;const c=cardDrop();if(!c)G.gold+=400;SFX.ok();}}]});continue;}
  const a=mktAct(s);if(a){if(used[a.sub])continue;used[a.sub]=1;rows.push({label:`${s}`,sub:`進行「${a.t}」卡牌活動（3 回合，依完成度獲獎）`,btn:[{t:'前往',fn:()=>cardStart('life',{sub:a.sub})}]});continue;}
  if(!used.talk){used.talk=1;rows.push({label:`${s}：打聽情報`,sub:'與人交涉，成功可得文錢與新技能卡',btn:[{t:'交涉',fn:()=>{const q=CNEGO[Math.floor(Math.random()*CNEGO.length)];cardStart('nego',{opp:q.n,trait:q.t});}}]});}}
 for(const n of m.npcs){const key='MKTNPC_'+n.n,done=!!f[key];rows.push({label:`${n.n}（${n.r}）`,sub:n.d,dim:done,btn:[{t:done?'已拜訪':'請益 200',dis:done||G.gold<200,why:done?'已受教':'文錢不足',fn:()=>{G.gold-=200;f[key]=1;addFame(5);try{evGive({exp:60});}catch(e){}const c=cardDrop();toast(`${n.n}：${n.d}${c?'（習得「'+c.name+'」）':''}`,3200);SFX.lvl();}}]});}
 rows.push({label:'離開市集',sub:'回到抵達選單',btn:[{t:'離開',fn:()=>closeOverlay()}]});
 drawList(o,`${k.n}　市集`,rows,`${calStr()}　文錢 ${G.gold}　特殊人物 ${m.npcs.length} 位`);}
function drawHub(o){const h=HUBS.find(x=>x.id===o.id),f=evFl(),rows=[];if(!h){closeOverlay();return;}
 rows.push({label:`據點主：${h.lord}`,sub:h.intro,btn:[]});
 rows.push({label:`修行：${h.train}`,sub:'進行「修行」卡牌活動（3 回合），完成得全隊經驗',btn:[{t:'修行',fn:()=>cardStart('life',{sub:'修行'})}]});
 rows.push({label:`轉職：${h.jobs}`,sub:'開啟職業畫面，轉換隊員職業',btn:[{t:'職業',fn:()=>{G.overlay={type:'job',cur:0,back:o};SFX.ok();}}]});
 h.q.forEach((q,n)=>{const key='HUBQ_'+h.id+'_'+n,done=!!f[key],need=15*(n+1);rows.push({label:`任務${n+1}：${q}`,sub:done?'已完成':`需名聲 ${need}　耗 1 日　完成有獎勵`,dim:done,btn:[{t:done?'已完成':'執行',dis:done||(G.fame||0)<need,why:done?'已完成':'名聲不足',fn:()=>{f[key]=1;advanceDay();const g=120+n*90;G.gold+=g;addFame(4+n*3);try{evGive({exp:50+n*40});}catch(e){}let m=`完成「${q}」：${g} 文、名聲 +${4+n*3}`;if(n===2){const c=cardDrop();if(c)m+=`、習得「${c.name}」`;}toast(m,3200);SFX.lvl();}}]});});
 for(const nm of h.rec){const id='p_'+nm;if(typeof PDEF==='undefined'||!PDEF[id])continue;const have=G.roster.some(x=>x.def.id===id&&x.joined);rows.push({label:`可招募：${nm}`,sub:have?'已在隊中':'需名聲 100、禮金 300 文',dim:have,btn:[{t:have?'已加入':'招募 300',dis:have||G.gold<300||(G.fame||0)<100,why:have?'已加入':((G.fame||0)<100?'名聲不足':'文錢不足'),fn:()=>{G.gold-=300;unlGrant(id);}}]});}
 rows.push({label:'離開',sub:'回到抵達選單',btn:[{t:'離開',fn:()=>closeOverlay()}]});
 drawList(o,`${h.n}（${h.line}）`,rows,`${calStr()}　文錢 ${G.gold}　名聲 ${G.fame||0}`);}
{const _od=overlayDraw;overlayDraw=function(){const o=G.overlay;if(o&&o.type==='market'&&o.mid==null){drawMarketK(o);return;}if(o&&o.type==='hub'){drawHub(o);return;}return _od.apply(this,arguments);};
 const _pr=poiRows;poiRows=function(i){const r=_pr.apply(this,arguments)||[];const k=kuniInit()[i],arr0=G.overlay;for(const h of hubsAt(i))r.unshift({label:`據點：${h.n}`,sub:`${h.lord}（${h.line}）　修行、轉職、任務${h.rec.length?'、招募':''}`,btn:[{t:'前往',fn:()=>{G.overlay={type:'hub',id:h.id,cur:0,back:arr0};}}]});if(WMK[k.n]){const arr=G.overlay;r.unshift({label:'逛市集',sub:`${WMK[k.n].shops.join('、')}　特殊人物：${WMK[k.n].npcs.map(n=>n.n).join('、')}`,btn:[{t:'逛市集',fn:()=>{G.overlay={type:'market',i,cur:0,back:arr};}}]});}return r;};}

// ===== v6.77：自動掛機練功＋隨時直達大地圖 =====
KEYMAP.KeyN='nmap';KEYMAP.KeyG='nmap';
function hangInn(){return 40+10*G.beaten;}
function hangStop(msg){if(!G.hang)return;G.hang=false;if(G.wm){G.wm.enc=false;G.wm.path=[];G.wm.gk='';if(G.hang0&&G.hang0.spd)G.wm.spd=G.hang0.spd;}G.autoB=!!(G.hang0&&G.hang0.ab);if(msg)toast(msg,3200);}
function hangStart(){const w=G.wm;if(!w)return;G.hang0={gold:G.gold,n:0,rest:0,day:G.day,spd:w.spd||1,ab:!!G.autoB,lv:G.party[0]?G.party[0].lv:1,t:0};G.hang=true;w.nav=false;w.enc=true;w.gk='';w.path=[];w.spd=3;G.autoB=true;if(!G.bspd||G.bspd<2)G.bspd=2;SFX.ok();toast('自動掛機開始：自動找怪、自動戰鬥、體力低時自動休息',3200);}
function hangToWmap(){G.dnav=false;G.grind=false;G.dn=null;try{openWmap();}catch(e){console.error(e);}}
{const _wh=wmHeal;wmHeal=function(){const r=_wh.apply(this,arguments);if(r)return r;if(G.hang&&G.hang0){const c=hangInn();if(G.gold>=c){G.gold-=c;healParty(1,1);advanceDay();G.hang0.rest++;toast(`掛機休整：投宿 ${c} 文，全隊回復`,1800);return true;}hangStop('文錢不足以休整，掛機已停止');return false;}return false;};}
{const _wf=wmFight;wmFight=function(){if(G.hang&&G.hang0)G.hang0.n++;return _wf.apply(this,arguments);};}
{const _dw=drawWmap;drawWmap=function(o){const r=_dw.apply(this,arguments);
 try{const w=G.wm;if(G.overlay!==o||!w)return r;
  if(G.hang&&!w.enc)hangStop('已手動操作，自動掛機關閉');
  if(G.hang){w.enc=true;w.nav=false;const h=G.hang0;h.t+=1/60;const lv=G.party[0]?G.party[0].lv:h.lv;
   rr(ctx,W/2-250,70,500,30,8);ctx.fillStyle='rgba(0,71,171,.9)';ctx.fill();txt(`🤖 掛機中　戰鬥 ${h.n} 場　文錢 ${G.gold-h.gold>=0?'+':''}${G.gold-h.gold}　等級 ${h.lv}→${lv}　休整 ${h.rest} 次`,W/2,91,15,'#fff','center',700);}
  button('whang',24,H-276,150,44,G.hang?'⏹ 停止掛機':'🤖 自動掛機',()=>{if(G.hang)hangStop('自動掛機已停止');else hangStart();},{size:17,sel:!!G.hang});
 }catch(e){console.error('hang',e);}return r;};}
{const _fh=fieldHUD;fieldHUD=function(){const r=_fh.apply(this,arguments);
 try{if(G.hang&&G.scene==='field'&&!G.overlay&&!G.dialog&&!G.trans&&!G.wmBack&&!G.monthMsgs&&!(G.storyQ&&G.storyQ.length)&&!(G.choiceQ&&G.choiceQ.length))hangStop();
  if(G.scene==='field'&&G.map&&!G.overlay&&!G.dialog&&!G.trans){
   button('hmap',G.map.id>0?316:24,G.map.id>0?162:158,118,40,'🗺 大地圖',hangToWmap,{size:16});
   if(pressed.nmap)hangToWmap();}
 }catch(e){console.error('hangHUD',e);}return r;};}


// v6.81 存檔補強：G.cards / G.cdk / G.career 寫入基礎存檔（相容舊存檔，taiko 暫存仍可讀）
{const _spS=saveGame;saveGame=function(){const ok=_spS.apply(this,arguments);if(!ok)return ok;try{const d=JSON.parse(localStorage.getItem('tms_save2'));d.cd={cards:G.cards||null,cdk:G.cdk||null,career:G.career||null};localStorage.setItem('tms_save2',JSON.stringify(d));}catch(e){}return ok;};}
{const _spL=loadGame;loadGame=function(){const ok=_spL.apply(this,arguments);try{if(ok){const d=JSON.parse(localStorage.getItem('tms_save2'));const c=d&&d.cd;if(c){if(c.cards)G.cards=c.cards;if(c.cdk)G.cdk=c.cdk;if(c.career)G.career=c.career;}}}catch(e){}return ok;};}

