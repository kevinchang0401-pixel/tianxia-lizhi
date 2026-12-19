// ===== 立志錄：大地圖縮放／平移（taiko_mapzoom）=====
// 手機：雙指捏合縮放（以捏合中心為準）、放大後單指拖曳平移、雙擊放大／還原；電腦：滾輪、＋／－ 鍵；
// 畫面右側 ＋ － ⌖ 按鈕。只放大地圖內容，頂部列與按鈕不動。
// 大地圖（wmap）的做法：包裝 wmLay()，回傳「已縮放」的版面（U/N/pos/R/mx/my/mw/mh 都換算過），
//   所以所有模組畫的位置與點擊判定自動一致；城池圖示、文字維持原尺寸（只拉開距離，方便精準點選）。
// 天下全圖（worldall）的做法：在 drawWorldAll 外套 ctx 變換，點擊區（zone）同步換算。
// 對外：TKZ={s,x,y,on,mode}；tkzMap(x,y) 把「1 倍地圖座標」換成螢幕（邏輯）座標；tkzUnmap 反向。
//   螢幕 = 地圖 × s + (x,y)。wmap 的「1 倍地圖座標」= 未縮放時 wmLay().U() 的結果。
const TKZ={s:1,x:0,y:0,on:false,mode:''};
const TKZS={wmap:{s:1,x:0,y:0},worldall:{s:1,x:0,y:0}};
const TKZ_I={pts:new Map(),mode:null,scr:'',pin:null,pend:null,anim:null,drawing:'',waT:null,baseM:null,clip:null,cor:WM.cor,off:0,TH:12,DT:260,MAX:3};
const TKZ_ID={s:1,x:0,y:0};
function tkzScr(){const o=G.overlay;if(G.scene!=='field'||!o)return '';return o.type==='wmap'||o.type==='worldall'?o.type:'';}
function tkzInputScr(){const s=tkzScr();if(!s||G.dialog||G.trans)return '';if(s==='wmap'&&!G.wm)return '';return s;}
function tkzFrame(scr){if(scr==='worldall')return{x:0,y:0,w:W,h:H};const L=_tkzLay();return{x:L.mx,y:L.my,w:L.mw,h:L.mh};}
function tkzClampV(scr,s,x,y){s=Math.max(1,Math.min(TKZ_I.MAX,s||1));if(s<1.001)return{s:1,x:0,y:0};const f=tkzFrame(scr);
 x=Math.max((f.x+f.w)*(1-s),Math.min(f.x*(1-s),x));y=Math.max((f.y+f.h)*(1-s),Math.min(f.y*(1-s),y));return{s,x,y};}
function tkzSync(){const scr=tkzScr(),v=scr?TKZS[scr]:TKZ_ID;TKZ.s=v.s;TKZ.x=v.x;TKZ.y=v.y;TKZ.mode=scr;TKZ.on=!!scr&&v.s>1.001&&!TKZ_I.off;}
// 設定視角（自動限制範圍；大地圖上已排定的路徑點一併換算，走路不會偏掉）
function tkzSet(scr,s,x,y){const v=TKZS[scr];if(!v)return;const o={s:v.s,x:v.x,y:v.y},n=tkzClampV(scr,s,x,y);
 if(o.s===n.s&&o.x===n.x&&o.y===n.y)return;v.s=n.s;v.x=n.x;v.y=n.y;
 if(scr==='wmap'&&G.wm){const w=G.wm,cvt=q=>{if(!q||q.length<2)return;const bx=(q[0]-o.x)/o.s,by=(q[1]-o.y)/o.s;q[0]=bx*n.s+n.x;q[1]=by*n.s+n.y;};
  for(const q of (w.path||[]))cvt(q);if(w.acc)w.acc*=n.s/o.s;const P=G.wmPtr;if(P&&P.lx!=null){const q=[P.lx,P.ly];cvt(q);P.lx=q[0];P.ly=q[1];}}
 tkzSync();}
function tkzZoomAt(scr,px,py,ns,ms){const v=TKZS[scr];if(!v)return;ns=Math.max(1,Math.min(TKZ_I.MAX,ns));const mx=(px-v.x)/v.s,my=(py-v.y)/v.s;
 if(ms)tkzAnimTo(scr,ns,px-mx*ns,py-my*ns,ms);else{TKZ_I.anim=null;tkzSet(scr,ns,px-mx*ns,py-my*ns);}}
function tkzAnimTo(scr,s,x,y,ms=200){const v=TKZS[scr],to=tkzClampV(scr,s,x,y);TKZ_I.anim={scr,from:{s:v.s,x:v.x,y:v.y},to,t0:performance.now(),ms};}
function tkzStep(){const a=TKZ_I.anim;if(!a)return;if(tkzScr()!==a.scr){TKZ_I.anim=null;return;}let k=(performance.now()-a.t0)/a.ms;if(k>=1){k=1;TKZ_I.anim=null;}
 const e=1-Math.pow(1-k,3),f=a.from,t=a.to;
 // 以對數插值縮放，並保持「不動點」固定（縮放時捏合中心不漂移）
 const s=f.s*Math.pow(t.s/f.s,e);let x,y;
 if(Math.abs(t.s-f.s)>1e-6){const mx=(f.x-t.x)/(t.s-f.s),my=(f.y-t.y)/(t.s-f.s),Fx=mx*f.s+f.x,Fy=my*f.s+f.y;x=Fx-mx*s;y=Fy-my*s;}
 else{x=f.x+(t.x-f.x)*e;y=f.y+(t.y-f.y)*e;}
 tkzSet(a.scr,s,x,y);if(k===1)tkzSet(a.scr,t.s,t.x,t.y);}
function tkzMap(x,y){return TKZ.on?[x*TKZ.s+TKZ.x,y*TKZ.s+TKZ.y]:[x,y];}
function tkzUnmap(x,y){return TKZ.on?[(x-TKZ.x)/TKZ.s,(y-TKZ.y)/TKZ.s]:[x,y];}
// 以其他縮放狀態算出的座標（陣列帶 __z 標記）換成目前視角
function tkzFix(p){if(!p||p.length<2)return p;const z=p.__z||TKZ_ID,c=(TKZ.on&&TKZ.mode==='wmap')?TKZ:TKZ_ID;if(z.s===c.s&&z.x===c.x&&z.y===c.y)return p;
 const bx=(p[0]-z.x)/z.s,by=(p[1]-z.y)/z.s;return[bx*c.s+c.x,by*c.s+c.y];}
function tkzWmOn(){return !TKZ_I.off&&tkzScr()==='wmap'&&TKZS.wmap.s>1.001;}
// ---- 大地圖版面：回傳已縮放的版面 ----
const _tkzLay=wmLay;
wmLay=function(){const L=_tkzLay.apply(this,arguments);
 try{if(tkzWmOn()){const v=TKZS.wmap,s=v.s,ox=v.x,oy=v.y,z={s,x:ox,y:oy},U0=L.U,N0=L.N;WM.cor=TKZ_I.cor*s;
   L.U=(nx,ny)=>{const p=U0(nx,ny);const r=[p[0]*s+ox,p[1]*s+oy];r.__z=z;return r;};
   L.N=(px,py)=>N0((px-ox)/s,(py-oy)/s);
   L.mx=L.mx*s+ox;L.my=L.my*s+oy;L.mw*=s;L.mh*=s;L.R*=s;L.__tkz=z;return L;}
  WM.cor=TKZ_I.cor;}catch(e){console.error('TKZLAY '+e.message);}
 return L;};
// 妖怪標記的生成距離以 1 倍計算
{const _sp=wmSpawn;wmSpawn=function(){TKZ_I.off++;try{return _sp.apply(this,arguments);}finally{TKZ_I.off--;}};}
// 海域判定用的距離換回 1 倍單位
if(typeof seaDist==='function'){const _sd=seaDist;seaDist=function(w,L,x,y){const r=_sd.apply(this,arguments);try{if(L&&L.__tkz){r[0]/=L.__tkz.s;r[1]/=L.__tkz.s;}}catch(e){}return r;};}
// 標記／追蹤目標：建立時的版面可能是別的縮放，取用時換算
{const _wu=wmUpdate;wmUpdate=function(w,L,dt){try{const M=w&&w.mark;if(M&&M.e&&!M.e.__tkz&&typeof M.e.pos==='function'){const f=M.e.pos;M.e.pos=function(){return tkzFix(f.apply(this,arguments));};M.e.__tkz=1;}}catch(e){console.error('TKZMARK '+e.message);}
 return _wu.apply(this,arguments);};}
// ---- 美術（ui.js V2）：地形底圖、海面放大繪製；雲層留在螢幕空間 ----
{const V=window.__V2,blank=document.createElement('canvas');blank.width=blank.height=1;
 const base=()=>_tkzLay();
 if(V&&typeof V.terrain==='function'){const _t=V.terrain;V.terrain=function(w,L){if(!L||!L.__tkz)return _t.apply(this,arguments);
   const z=L.__tkz,L0=base(),c0=WM.cor;let tc=null;try{wmSetup(w,L0);WM.cor=TKZ_I.cor;tc=_t.call(this,w,L0);}finally{WM.cor=c0;}
   if(!tc)return null;ctx.drawImage(tc,z.x,z.y,tc.width*z.s,tc.height*z.s);return blank;};}
 if(V&&typeof V.sea==='function'){const _s=V.sea;V.sea=function(L,t){if(!L||!L.__tkz)return _s.apply(this,arguments);const z=L.__tkz;ctx.save();ctx.translate(z.x,z.y);ctx.scale(z.s,z.s);try{return _s.call(this,base(),t);}finally{ctx.restore();}};}
 if(V&&typeof V.clouds==='function'){const _c=V.clouds;V.clouds=function(L,t){if(!L||!L.__tkz)return _c.apply(this,arguments);return _c.call(this,base(),t);};}}
// 地圖裁切框：放大後的 rect(L.mx,L.my,L.mw,L.mh) 換回 1 倍的地圖框，避免畫到頂部列／按鈕列
const _tkzRect=CanvasRenderingContext2D.prototype.rect;
ctx.rect=function(x,y,w,h){const c=TKZ_I.clip;if(c&&x===c[0]&&y===c[1]&&w===c[2]&&h===c[3])return _tkzRect.call(this,c[4],c[5],c[6],c[7]);return _tkzRect.call(this,x,y,w,h);};
// ---- 標記這一幀在地圖畫面上產生的按鈕（HUD）與點擊區（地圖物件）----
{const _bt=button;button=function(id,x,y,w,h){const I=TKZ_I;let r;
  if(I.waT&&I.baseM){ctx.save();ctx.setTransform(I.baseM);try{r=_bt.apply(this,arguments);}finally{ctx.restore();}}else r=_bt.apply(this,arguments);
  if(I.drawing){const b=UI[UI.length-1];if(b&&b.id===id)b.tkzOv=1;
   // 原版大地圖畫完底部按鈕列（最後一顆「離開」）之後，其他模組才畫路人、據點等地圖物件：放大時把它們也裁在地圖框內，不蓋到頂部列／按鈕列
   if(id==='wexit'&&I.drawing==='wmap'&&TKZ.on&&!I.hudClip){const f=tkzFrame('wmap');ctx.save();ctx.beginPath();_tkzRect.call(ctx,f.x,f.y,f.w,f.h);ctx.clip();I.hudClip=true;}}
  return r;};
 const _zn=zone;zone=function(id,x,y,w,h,cb){const r=_zn.apply(this,arguments);const I=TKZ_I;
  if(I.drawing){const b=UI[UI.length-1];if(b&&b.id===id){b.tkzOv=1;b.tkzMap=1;const z=I.waT;if(z){b.x=x*z.s+z.x;b.y=y*z.s+z.y;b.w=w*z.s;b.h=h*z.s;}}}return r;};}
// ---- 縮放按鈕 ----
function tkzBtns(scr){const v=TKZS[scr],bw=56,wa=scr==='worldall';
 // 大地圖：右側、按鈕列上方直排；天下全圖：右下角橫排（右側有日本東岸城池）
 const pos=i=>wa?[W-16-3*bw-2*8+i*(bw+8),H-40-bw]:[W-16-bw-4,H-84-12-bw*3-16+i*(bw+8)];
 const o={size:30,bg:'rgba(30,22,40,.82)'};
 let[x,y]=pos(0);button('tkzin',x,y,bw,bw,'＋',()=>{const f=tkzFrame(scr);tkzZoomAt(scr,f.x+f.w/2,f.y+f.h/2,TKZS[scr].s*1.5,200);SFX.sel();},Object.assign({disabled:v.s>=TKZ_I.MAX-.001},o));
 if(v.s>1.001)otxt('×'+v.s.toFixed(1),wa?x-30:x+bw/2,wa?y+bw/2:y-14,15,'#ffe9a0','#1a1020',4,'center');
 [x,y]=pos(1);button('tkzout',x,y,bw,bw,'－',()=>{const f=tkzFrame(scr),ns=TKZS[scr].s/1.5;tkzZoomAt(scr,f.x+f.w/2,f.y+f.h/2,ns<1.05?1:ns,200);SFX.sel();},Object.assign({disabled:v.s<=1.001},o));
 [x,y]=pos(2);button('tkzme',x,y,bw,bw,'⌖',()=>{tkzCenterMe(scr);SFX.sel();},o);}
function tkzCenterMe(scr){const v=TKZS[scr],s=v.s<1.5?2:v.s,f=tkzFrame(scr);let p=null;
 try{if(scr==='wmap'){const w=G.wm;if(w)p=_tkzLay().U(w.nx,w.ny);}else if(typeof wPos==='function')p=wPos(Math.max(0,kuniHere()));}catch(e){}
 if(!p)return;tkzAnimTo(scr,s,f.x+f.w/2-p[0]*s,f.y+f.h/2-p[1]*s,260);}
// ---- 繪製掛勾 ----
{const _od=overlayDraw;overlayDraw=function(){const scr=tkzScr();if(!scr){tkzSync();return _od.apply(this,arguments);}
  const I=TKZ_I;try{tkzStep();const v=TKZS[scr],c=tkzClampV(scr,v.s,v.x,v.y);if(c.s!==v.s||c.x!==v.x||c.y!==v.y)tkzSet(scr,c.s,c.x,c.y);tkzSync();
   if(scr==='wmap'&&TKZ.on){const L=wmLay(),f=tkzFrame('wmap');I.clip=[L.mx,L.my,L.mw,L.mh,f.x,f.y,f.w,f.h];}}catch(e){console.error('TKZOD '+e.message);}
  I.drawing=scr;let r;
  try{r=_od.apply(this,arguments);}
  finally{I.clip=null;if(I.hudClip){I.hudClip=false;ctx.restore();}}
  try{if(scr==='wmap'&&G.overlay&&G.overlay.type==='wmap'&&!G.dialog)tkzBtns('wmap');}catch(e){console.error('TKZBTN '+e.message);}
  I.drawing='';return r;};}
if(typeof drawWorldAll==='function'){const _wa=drawWorldAll;drawWorldAll=function(o){const I=TKZ_I,v=TKZS.worldall;
  if(v.s>1.001){I.baseM=ctx.getTransform();ctx.save();ctx.translate(v.x,v.y);ctx.scale(v.s,v.s);I.waT={s:v.s,x:v.x,y:v.y};
   try{_wa.apply(this,arguments);}finally{ctx.restore();I.waT=null;I.baseM=null;}
   try{ctx.fillStyle='rgba(10,20,34,.82)';ctx.fillRect(0,H-36,W,36);txt('雙指縮放／拖曳移動　點城池自動前往　點群島可拜訪降鬼七家',W/2,H-18,15,'#cfe4ff','center');}catch(e){}}
  else _wa.apply(this,arguments);
  try{if(G.overlay&&G.overlay.type==='worldall')tkzBtns('worldall');}catch(e){console.error('TKZBTN2 '+e.message);}};}
// ---- 輸入：在核心的 pointer 處理之前攔截（window capture）----
function tkzHit(p){for(let i=UIprev.length-1;i>=0;i--){const b=UIprev[i];if(p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h)return b;}return null;}
function tkzInFrame(scr,p){const f=tkzFrame(scr);return p.x>=f.x&&p.x<=f.x+f.w&&p.y>=f.y&&p.y<=f.y+f.h;}
function tkzTwo(){const a=[...TKZ_I.pts.values()];return a.length>=2?[a[0],a[1]]:null;}
function tkzPinchStart(){const I=TKZ_I,t=tkzTwo();if(!t)return;const v=TKZS[I.scr],cx=(t[0].x+t[1].x)/2,cy=(t[0].y+t[1].y)/2;
 I.anim=null;I.pin={d0:Math.max(8,Math.hypot(t[0].x-t[1].x,t[0].y-t[1].y)),s0:v.s,mx:(cx-v.x)/v.s,my:(cy-v.y)/v.s};}
function tkzPinchMove(){const I=TKZ_I,t=tkzTwo(),P=I.pin;if(!t||!P)return;const cx=(t[0].x+t[1].x)/2,cy=(t[0].y+t[1].y)/2,d=Math.hypot(t[0].x-t[1].x,t[0].y-t[1].y);
 const ns=Math.max(1,Math.min(TKZ_I.MAX,P.s0*d/P.d0));tkzSet(I.scr,ns,cx-P.mx*ns,cy-P.my*ns);}
// 單擊：先等一下看是不是雙擊
function tkzTapUp(scr,p){const I=TKZ_I,now=performance.now(),q=I.pend;
 if(q&&q.scr===scr&&now-q.t<300&&Math.hypot(p.x-q.x,p.y-q.y)<44){clearTimeout(q.h);I.pend=null;tkzDouble(scr,p);return;}
 if(q){clearTimeout(q.h);I.pend=null;tkzFire(q);}
 const pd={scr,x:p.x,y:p.y,t:now};pd.h=setTimeout(()=>{if(TKZ_I.pend===pd){TKZ_I.pend=null;tkzFire(pd);}},I.DT);I.pend=pd;}
function tkzDouble(scr,p){const v=TKZS[scr];const ns=v.s>=TKZ_I.MAX-.05?1:(v.s<1.5?2:TKZ_I.MAX);tkzZoomAt(scr,p.x,p.y,ns,220);SFX.sel();}
function tkzFire(pd){try{if(tkzInputScr()!==pd.scr)return;const p={x:pd.x,y:pd.y},b=tkzHit(p);
  if(b&&b.tkzMap){if(b.cb&&!b.disabled)b.cb();return;}
  if(pd.scr==='wmap'){if(tkzAuto(p))return;G.wmPtr={x:p.x,y:p.y,held:false,id:-1,new:true};}}
 catch(e){console.error('TKZTAP '+e.message);}}
// 1 倍時點在密集處（30px 內有兩個以上可點的城池／據點／人物）→ 先放大 2 倍，不直接出發
function tkzAuto(p){try{if(TKZS.wmap.s>1.2||!G.wm)return false;const w=G.wm,L=wmLay();wmSetup(w,L);let n=0;const near=(x,y)=>{if(Math.hypot(x-p.x,y-p.y)<30)n++;};
  for(const i of w.nodes){const q=L.pos[i];if(q)near(q[0],q[1]);}
  if(typeof poiList==='function'&&typeof poiNode==='function')for(const q of poiList(w.land)){const pp=L.pos[poiNode(q)];if(pp&&q.off)near(pp[0]+q.off[0],pp[1]+q.off[1]);}
  for(const m of (w.np||[]).concat(w.mo||[])){if(m&&!m.dead&&m.nx!=null){const q=L.U(m.nx,m.ny);near(q[0],q[1]-6);}}
  if(n<2)return false;tkzZoomAt('wmap',p.x,p.y,2,220);SFX.sel();toast('此處較密集，已放大地圖，請再點一次目標',1600);return true;}catch(e){return false;}}
window.addEventListener('pointerdown',e=>{try{if(e.target!==cv)return;const I=TKZ_I;
  if(!I.pts.size){const scr=tkzInputScr();if(!scr)return;if(e.pointerType==='mouse'&&e.button!==0)return;const p=toLogic(e),b=tkzHit(p);
   if(b&&b.tkzOv&&!b.tkzMap)return; // 地圖畫面上的按鈕：交給核心
   if(!(b&&b.tkzMap)&&!tkzInFrame(scr,p))return;
   I.scr=scr;I.mode='tap';I.pin=null;}
  else if(!tkzInputScr()){return;}
  const p=toLogic(e);e.stopImmediatePropagation();e.preventDefault();audioOn();if(e.pointerType==='touch')G.usingTouch=true;
  try{cv.setPointerCapture(e.pointerId);}catch(_){}
  I.pts.set(e.pointerId,{x:p.x,y:p.y,sx:p.x,sy:p.y,t:performance.now()});
  if(I.pts.size===2){if(I.mode==='pass'){const P=G.wmPtr;if(P){P.held=false;G.wmPtr=null;}if(G.wm)G.wm.path=[];}
   if(I.pend){clearTimeout(I.pend.h);I.pend=null;}I.mode='pinch';tkzPinchStart();}
 }catch(err){console.error('TKZDOWN '+err.message);}},{capture:true,passive:false});
window.addEventListener('pointermove',e=>{const I=TKZ_I,q=I.pts.get(e.pointerId);if(!q)return;e.stopImmediatePropagation();
 try{const p=toLogic(e),px=q.x,py=q.y;q.x=p.x;q.y=p.y;if(tkzInputScr()!==I.scr)return;
  if(I.mode==='pinch'){tkzPinchMove();return;}
  if(I.mode==='tap'&&Math.hypot(p.x-q.sx,p.y-q.sy)>I.TH){
   if(TKZS[I.scr].s>1.001){I.mode='pan';const v=TKZS[I.scr];tkzSet(I.scr,v.s,v.x+p.x-q.sx,v.y+p.y-q.sy);I.anim=null;return;}
   if(I.scr==='wmap'){I.mode='pass';G.wmPtr={x:p.x,y:p.y,held:true,id:e.pointerId,new:true};}else I.mode='none';return;}
  if(I.mode==='pan'){const v=TKZS[I.scr];tkzSet(I.scr,v.s,v.x+p.x-px,v.y+p.y-py);}
  else if(I.mode==='pass'){const P=G.wmPtr;if(P&&P.id===e.pointerId){P.x=p.x;P.y=p.y;}}
 }catch(err){console.error('TKZMOVE '+err.message);}},{capture:true});
function tkzUp(e,cancel){const I=TKZ_I,q=I.pts.get(e.pointerId);if(!q)return;e.stopImmediatePropagation();I.pts.delete(e.pointerId);
 try{if(I.mode==='tap'&&!cancel&&!I.pts.size&&tkzInputScr()===I.scr)tkzTapUp(I.scr,{x:q.sx,y:q.sy});
  else if(I.mode==='pass'){const P=G.wmPtr;if(P&&P.id===e.pointerId)P.held=false;}
  if(I.mode==='pinch'&&I.pts.size===1){I.mode='pan';I.pin=null;}
  if(!I.pts.size){I.mode=null;I.pin=null;}
 }catch(err){console.error('TKZUP '+err.message);}}
window.addEventListener('pointerup',e=>tkzUp(e,false),{capture:true});
window.addEventListener('pointercancel',e=>tkzUp(e,true),{capture:true});
cv.addEventListener('wheel',e=>{try{const scr=tkzInputScr();if(!scr)return;e.preventDefault();const p=toLogic(e),v=TKZS[scr];
 const k=e.deltaMode===1?.05:e.deltaMode===2?1:.0015;let ns=v.s*Math.exp(-e.deltaY*k);if(ns<1.03)ns=1;tkzZoomAt(scr,p.x,p.y,ns);}catch(err){console.error('TKZWHEEL '+err.message);}},{passive:false});
window.addEventListener('keydown',e=>{try{const scr=tkzInputScr();if(!scr)return;const k=e.key;if(k!=='+'&&k!=='='&&k!=='-'&&k!=='_'&&k!=='0')return;
 const f=tkzFrame(scr),v=TKZS[scr];const ns=k==='0'?1:(k==='-'||k==='_')?v.s/1.5:v.s*1.5;tkzZoomAt(scr,f.x+f.w/2,f.y+f.h/2,ns<1.05?1:ns,200);}catch(err){}});
