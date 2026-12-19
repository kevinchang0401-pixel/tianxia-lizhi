// ===== v6.90 事件自動決定（kevin 12-19：事件太多，設方向與條件讓遊戲自動選）=====
// 設定存在 G.tk.ae；立志錄「事件」分頁可設定與看紀錄。包裝 evPump（劇情事件）、openDiplo（外交）、fieldUpdate（月結算改摘要）。
const TKAE_DIRS=[['balance','均衡'],['fame','名聲'],['gold','文錢'],['exp','經驗'],['aff','好感'],['story','劇情・招募']];
const TKAE_KEEP=[0,300,1000,3000,8000];
function tkAeD(){G.tk=G.tk||{};const a=G.tk.ae=G.tk.ae||{};
 if(a.on==null)a.on=true;if(!a.dir)a.dir='balance';if(a.keep==null)a.keep=300;if(a.mainAsk==null)a.mainAsk=true;
 if(!a.coop)a.coop='skip';if(a.diplo==null)a.diplo=true;if(a.month==null)a.month=true;if(!a.log)a.log=[];if(a.n==null)a.n=0;return a;}
function tkAeLog(s){const a=tkAeD();let d='';try{d=typeof calStr==='function'?calStr():'';}catch(e){}a.log.push((d?d+'　':'')+s);if(a.log.length>80)a.log.splice(0,a.log.length-80);a.n++;TKAE.pend++;}
const TKAE={pend:0,t:0};
function tkAeNeed(c){return c&&c.cost&&c.cost.food?Math.ceil(c.cost.food*.5):0;}
function tkAeScore(c,dir){const r=c.result||{};let aff=0,item=0;
 for(const k in (r.affinity||{}))aff+=r.affinity[k];for(const k in (r.family_affinity||{}))aff+=r.family_affinity[k];for(const k in (r.item||{}))item+=r.item[k];
 const story=(c.unlock?60:0)+(c.unlock_job?40:0)+(c.job?25:0)+(c.flag?8:0),fame=r.fame||0,gold=(r.gold||0)-tkAeNeed(c),exp=r.exp||0;
 const bal=fame*3+gold/25+exp/6+aff*2+item*6+story;
 const main={fame:fame*10,gold:gold,exp:exp,aff:aff*10,story:story*10}[dir];
 return (main==null?bal:main*100+bal);}
function tkAeIsMain(e){return /main/i.test(e.line||'')||(e.choices||[]).some(c=>c.unlock||c.unlock_job);}
// 回傳 true 表示已自動處理
function tkAeAuto(e){const a=tkAeD(),f=evFl();if(a.mainAsk&&tkAeIsMain(e))return false;
 const isBattle=e.trigger&&e.trigger.type==='battle';
 const cand=[];(e.choices||[]).forEach((c,i)=>{if(!c.flag)return;const need=tkAeNeed(c);if(need&&(G.gold-need<a.keep||G.gold<need))return;if(isBattle&&a.coop!=='join')return;cand.push([c,i]);});
 if(!cand.length){ // 沒有可選（花錢超過條件、協力戰略過、或只有離開）：視為略過，不再反覆跳出
  if(e.once!==false)f['EV_'+e.id]=1;tkAeLog(`略過「${e.text[0]}」`);return true;}
 cand.sort((p,q)=>tkAeScore(q[0],a.dir)-tkAeScore(p[0],a.dir));const [c,i]=cand[0];
 if(isBattle){f['EVP_'+e.id]={n:2,ci:i};tkAeLog(`接下「${e.text[0]}」→ ${c.t}（協力戰：再贏 2 場）`);return true;}
 const need=tkAeNeed(c),g0=G.gold,f0=G.fame||0;evFinish(e,i);
 const d=[];if((G.fame||0)!==f0)d.push(`名聲${(G.fame||0)-f0>0?'+':''}${(G.fame||0)-f0}`);if(G.gold!==g0)d.push(`文錢${G.gold-g0>0?'+':''}${G.gold-g0}`);const r=c.result||{};if(r.exp)d.push(`經驗+${r.exp}`);
 tkAeLog(`「${e.text[0]}」→ ${c.t}${d.length?'（'+d.join('，')+'）':''}`);return true;}
try{if(typeof evPump==='function'){const _ep=evPump;evPump=function(){try{const a=tkAeD();
  if(a.on){const q=G.evQ;if(q&&q.length&&!G.dialog&&!G.trans&&G.scene==='field'&&!(G.overlay&&!['wmap','visit','arrmenu'].includes(G.overlay.type))){
   let guard=0;while(q.length&&guard++<40){const e=EVT_ALL.find(x=>x.id===q[0]);if(!e||!evOK(e)){q.shift();continue;}
    if(tkAeAuto(e)){q.shift();continue;}break;}}}
 }catch(err){console.error('TKAE pump '+err.message);}return _ep.apply(this,arguments);};}}catch(e){console.error('TKAE hook evPump '+e.message);}
try{if(typeof openDiplo==='function'){const _od=openDiplo;openDiplo=function(E){try{const a=tkAeD();if(a.on&&a.diplo&&E){
  const sc=fx=>{fx=fx||{};const g=fx.gold||0,fm=fx.fame||0,o=fx.ord||0;if(g<0&&G.gold+g<a.keep)return -1e9;
   const b=fm*3+g/25+o*4+(fx.hp||0);return ({fame:fm*1000,gold:g*100,exp:0,aff:o*400,story:o*400}[a.dir]||0)+b;};
  const opt=sc(E[6][1])>=sc(E[7][1])?E[6]:E[7];const r=applyDiplo(E[1],opt[1]);tkAeLog(`外交「${E[0]}」→ ${opt[0]}${r&&r.length?'（'+r.join('，')+'）':''}`);return;}
 }catch(err){console.error('TKAE diplo '+err.message);}return _od.apply(this,arguments);};}}catch(e){console.error('TKAE hook diplo '+e.message);}
try{if(typeof fieldUpdate==='function'){const _fu=fieldUpdate;fieldUpdate=function(dt){try{const a=tkAeD();
  if(a.on&&a.month&&G.monthMsgs&&!G.dialog&&!G.overlay&&!G.trans){const mm=G.monthMsgs;G.monthMsgs=null;tkAeLog('月結算：'+(Array.isArray(mm)?mm.slice(0,3).join('；'):String(mm)));}
  if(TKAE.pend&&!G.dialog){TKAE.t+=dt||0;if(TKAE.t>.4){toast(`已自動處理 ${TKAE.pend} 件事項（立志錄→事件 可看紀錄）`,2200);TKAE.pend=0;TKAE.t=0;}}
 }catch(err){console.error('TKAE upd '+err.message);}return _fu.apply(this,arguments);};}}catch(e){console.error('TKAE hook upd '+e.message);}
try{if(typeof holdQ==='function'){const _hq=holdQ;holdQ=function(){const r=_hq.apply(this,arguments);try{const a=tkAeD(),h=G.hq;
  if(a.on&&h){const keep=[];for(const id of h.e){const e=EVT_ALL.find(x=>x.id===id);if(!e||!evOK(e))continue;if(!tkAeAuto(e))keep.push(id);}h.e=keep;
   if(a.diplo&&h.c.length){const cs=h.c.splice(0);for(const E of cs){try{openDiplo(E);}catch(err){console.error('TKAE dq '+err.message);}if(G.overlay&&G.overlay.type==='choice'){G.overlay=null;h.c.push(E);}}}}
 }catch(err){console.error('TKAE hold '+err.message);}return r;};}}catch(e){console.error('TKAE hook hold '+e.message);}
function tkAeTab(o,r){const a=tkAeD();tkPanel(r.x,r.y,r.w,r.h,'事件自動決定');let x=r.x+30,y=r.y+70;
 button('aeon',x,y,300,52,a.on?'自動決定：開':'自動決定：關（每件都問我）',()=>{a.on=!a.on;SFX.ok();},{size:19,sel:a.on});
 txt('開啟後，事件照下面的方向自動選，只在這裡留紀錄。',x+320,y+32,17,'#c8b898');
 y+=78;txt('以哪個方向為主',x,y,19,'#f0b44c');y+=12;
 TKAE_DIRS.forEach(([k,n],i)=>button('aed'+k,x+i*150,y,140,46,n,()=>{a.dir=k;SFX.sel();},{size:18,sel:a.dir===k}));
 y+=74;txt('條件',x,y,19,'#f0b44c');y+=12;
 txt('文錢至少保留',x,y+30,18,'#f3e6c8');TKAE_KEEP.forEach((v,i)=>button('aek'+v,x+140+i*116,y,106,44,v?String(v):'不限',()=>{a.keep=v;SFX.sel();},{size:17,sel:a.keep===v}));
 y+=56;button('aem',x,y,330,46,a.mainAsk?'主線與招募事件：仍然問我':'主線與招募事件：也自動',()=>{a.mainAsk=!a.mainAsk;SFX.sel();},{size:17,sel:a.mainAsk});
 button('aec',x+350,y,330,46,a.coop==='join'?'協力戰事件：自動接下':'協力戰事件：自動略過',()=>{a.coop=a.coop==='join'?'skip':'join';SFX.sel();},{size:17,sel:a.coop==='join'});
 y+=56;button('aedp',x,y,330,46,a.diplo?'外交使者：自動回覆':'外交使者：問我',()=>{a.diplo=!a.diplo;SFX.sel();},{size:17,sel:a.diplo});
 button('aemo',x+350,y,330,46,a.month?'月結算：只留紀錄':'月結算：跳出視窗',()=>{a.month=!a.month;SFX.sel();},{size:17,sel:a.month});
 y+=74;txt(`最近紀錄（共自動處理 ${a.n} 件）`,x,y,19,'#f0b44c');y+=12;
 const L=a.log.slice(-Math.max(1,Math.floor((r.y+r.h-y-16)/26))).reverse();L.forEach((s,i)=>fitTxt(s,x,y+24+i*26,r.w-60,16,i?'#b8a890':'#fff3d0'));
 if(!L.length)txt('（還沒有自動處理的事件）',x,y+24,16,'#8a7a68');}
tkReg({id:'autoevt',tab:'事件',icon:'⚙',bg:'dlg_hall',draw:(o,r)=>{try{tkAeTab(o,r);}catch(e){console.error('TKAE tab '+e.message);}},init(){tkAeD();},load(){tkAeD();}});
