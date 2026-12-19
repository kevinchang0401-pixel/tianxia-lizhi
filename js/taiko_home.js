// ===== v6.91 家宅（燈守之家／燈籠町）：擴建、祖靈祈福、家族團聚、庭院修練、休養 =====
const TKHM_LV=[{n:'舊宅',cost:0,inc:0,heal:.5},{n:'修繕的家宅',cost:1500,inc:40,heal:.7},{n:'雅緻宅邸',cost:5000,inc:100,heal:.85},{n:'武家屋敷',cost:14000,inc:220,heal:1},{n:'燈守本邸',cost:36000,inc:420,heal:1}];
const TKHM_BLESS=[['文錢',()=>{const g=150+Math.round(Math.random()*350);G.gold+=g;return `文錢 +${g}`;}],['名聲',()=>{const f=6+Math.floor(Math.random()*10);addFame(f);return `名聲 +${f}`;}],
 ['經驗',()=>{const x=60+Math.floor(Math.random()*90);for(const h of G.party){h.exp=(h.exp||0)+x;while(h.exp>=expNeed(h.lv)){h.exp-=expNeed(h.lv);h.lv++;}}return `全隊經驗 +${x}`;}],
 ['體力',()=>{healParty(1,1);return '全隊體力與技力回滿';}]];
function tkHmD(){G.tk=G.tk||{};const d=G.tk.home=G.tk.home||{};if(d.lv==null)d.lv=0;if(d.bless==null)d.bless=-1;if(d.meet==null)d.meet=-1;if(d.train==null)d.train=-1;if(!d.log)d.log=[];return d;}
function tkHmMon(){try{return typeof monthOf==='function'?monthOf(G.day):Math.floor((G.day||0)/30);}catch(e){return 0;}}
function tkHmOpen(){G.overlay={type:'tkhome',back:null};SFX.ok();}
function tkHmMsg(title,lines){tkMsg(title,lines,{type:'tkhome',back:null});}
function tkHmDraw(o){const d=tkHmD(),L=TKHM_LV[d.lv],nx=TKHM_LV[d.lv+1],mon=tkHmMon();tkBackdrop('dlg_village',.55);
 tkPanel(60,40,W-120,H-80,'🏠 家宅・'+L.n);
 txt(`家宅等級 ${d.lv+1}／${TKHM_LV.length}　每月家計收入 ${L.inc} 文　休養回復 ${Math.round(L.heal*100)}%`,100,120,19,'#f3e6c8');
 txt(`文錢 ${G.gold}`,W-100,120,19,'#f0b44c','right');
 const B=(id,i,lab,sub,fn,dis)=>{const x=100+(i%2)*540,y=150+Math.floor(i/2)*112;button(id,x,y,520,96,lab,fn,{size:21,disabled:dis,sub});};
 B('hmrest',0,'🛏 休養一晚',`過一天，全隊回復 ${Math.round(L.heal*100)}%`,()=>{advanceDay();healParty(L.heal,L.heal);SFX.ok();tkHmMsg('休養',[`在${L.n}睡了一晚。`,`全隊回復 ${Math.round(L.heal*100)}%。`]);});
 B('hmbless',1,'⛩ 祖靈祠祈福',d.bless===mon?'這個月已經祈福過了':'每月一次，祖靈隨機賜福',()=>{const b=TKHM_BLESS[Math.floor(Math.random()*TKHM_BLESS.length)];d.bless=mon;const r=b[1]();SFX.lvl&&SFX.lvl();tkHmMsg('祖靈祠',['點上燈，向祖靈稟告近況。',`祖靈賜福：${r}`]);},d.bless===mon);
 const mates=G.party.filter(h=>h.hp>0);
 B('hmmeet',2,'🍶 家族團聚',d.meet===mon?'這個月已經團聚過了':'每月一次，與同伴同桌，好感與士氣提升',()=>{d.meet=mon;const lines=['大家圍著火盆吃飯聊天。'];
  for(const h of mates.slice(1)){const id=h.def&&h.def.id||'';const pid=String(id).replace(/^p_/,'');let ok=false;try{if(typeof tkBondAdd==='function'&&typeof tkPerson==='function'&&tkPerson(pid)){tkBondAdd(pid,6);ok=true;}}catch(e){}
   lines.push(`${h.name}${ok?'：好感 +6':'露出了笑容'}`);}
  healParty(.3,.3);addFame(3);lines.push('全隊體力回復 30%，名聲 +3。');tkHmMsg('家族團聚',lines.slice(0,8));},d.meet===mon);
 B('hmtrain',3,'🥋 庭院修練',typeof tkTrainOpen==='function'?'在自家庭院練一項技藝':'全隊練武，獲得經驗',()=>{if(typeof tkOpen==='function'&&typeof tkTrainOpen==='function'){const i=TK.sys.filter(s=>s.tab).findIndex(s=>s.id==='skills');if(i>=0){tkOpen(i);return;}}
  advanceDay();const x=40;for(const h of G.party){h.exp=(h.exp||0)+x;while(h.exp>=expNeed(h.lv)){h.exp-=expNeed(h.lv);h.lv++;}}tkHmMsg('庭院修練',[`練了一整天，全隊經驗 +${x}。`]);});
 B('hmup',4,nx?'🏗 擴建家宅':'🏯 家宅已是最高等級',nx?`「${nx.n}」${nx.cost} 文，月收 ${nx.inc} 文、回復 ${Math.round(nx.heal*100)}%`:'燈守本邸，家族的驕傲',()=>{if(!nx)return;if(G.gold<nx.cost){SFX.no();toast(`文錢不足（需 ${nx.cost}）`,1600);return;}
  G.gold-=nx.cost;d.lv++;SFX.lvl&&SFX.lvl();tkHmMsg('擴建完成',[`家宅擴建為「${nx.n}」。`,`每月家計收入 ${nx.inc} 文，休養回復 ${Math.round(nx.heal*100)}%。`]);},!nx||G.gold<(nx?nx.cost:0));
 B('hmevt',5,'📜 家書・事件設定','設定事件自動決定的方向與條件',()=>{if(typeof tkOpen==='function'){const i=TK.sys.filter(s=>s.tab).findIndex(s=>s.id==='autoevt');tkOpen(i>=0?i:0);}});
 button('hmback',W/2-110,H-100,220,48,'離開',()=>{G.overlay=null;SFX.sel();},{size:20});}
tkReg({id:'home',ov:{tkhome:o=>{try{tkHmDraw(o);}catch(e){console.error('TKHM '+e.message);G.overlay=null;}}},init(){G.tk.home=null;tkHmD();},load(){tkHmD();},
 month(){try{const d=tkHmD(),inc=TKHM_LV[d.lv].inc;if(inc>0){G.gold+=inc;}}catch(e){console.error('TKHM month '+e.message);}}});
try{if(typeof fieldHUD==='function'){const _hmFh=fieldHUD;fieldHUD=function(){const r=_hmFh.apply(this,arguments);try{const m=G.map;
  if(m&&!G.dialog&&!G.overlay&&(m.id===-1||m.id===0))button('qhomeb',148,158,118,40,'🏠 家宅',()=>tkHmOpen(),{size:16,sel:true});}catch(e){console.error('TKHM hud '+e.message);}return r;};}}catch(e){console.error('TKHM hook '+e.message);}
