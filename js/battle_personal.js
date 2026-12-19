// ===== v6.51 格子戰棋戰鬥核心（CMD-155）=====
{
const TC=8,TR=6,CS=84,BX=30,BY=96,DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
const TT={g:{n:'平地',mv:1,def:1,c:'#34402f'},f:{n:'森林',mv:2,def:.85,c:'#244a2c'},w:{n:'水域',mv:3,def:1.15,c:'#1f4670'},h:{n:'高台',mv:2,def:.88,c:'#6a5a38'},x:{n:'岩壁',mv:99,def:1,c:'#3a3640'}};
const UCARD={wisp:'unit_wraith',imp:'unit_oni',bamboo:'unit_bamboo',umbrella:'unit_wraith',toad:'unit_oni',skull:'unit_wraith',fox:'unit_fox',kitsune:'unit_fox',golem:'unit_oni',shade:'unit_wraith',crab:'unit_umibozu',koi:'unit_umibozu',serpent:'unit_umibozu',crow:'unit_tengu',tengu:'unit_tengu',kodama:'unit_bamboo',tree:'unit_bamboo',oni:'unit_oni'};
const TBG={bamboo:'tac_bamboo',coral:'tac_coast',sakura:'tac_mountain',lava:'tac_mountain',roots:'tac_bamboo',snow:'tac_snow',temple:'tac_shrine'};
function enemyArt(e){const k=UCARD[e.draw];return k?artImg(k):null;}
const tacOn=()=>true; // v6.84 只留格子戰（降鬼側視戰鬥已移除）
let T=null;
const man=(a,b)=>Math.abs(a.c-b.c)+Math.abs(a.r-b.r);
const alive=u=>u.ref.hp>0;
const at=(c,r)=>T.u.find(u=>alive(u)&&u.c===c&&u.r===r);
const terr=(c,r)=>T.ter[r][c];
const isMelee=u=>u.side==='p'?(['akane','souma','tetsu','gou'].includes(u.ref.def.id)||!!u.ref.def.melee):(u.ref.boss?false:!(u.ref.mag>u.ref.atk*1.1)&&u.ref.draw!=='wisp');
const baseRng=u=>u.side==='p'?(isMelee(u)?1:3):(u.ref.boss?2:isMelee(u)?1:3);
const rngAt=(u,c,r)=>baseRng(u)+(baseRng(u)>=2&&terr(c,r)==='h'?1:0);
const moveOf=u=>3+((u.side==='p'&&u.ref.status.spd)?1:0);
const spdOf=u=>u.side==='p'?heroStats(u.ref).spd*(u.ref.status.spd?1.2:1):u.ref.spd;
const maxHp=u=>u.side==='p'?heroStats(u.ref).hp:u.ref.mhp;
const cx=c=>BX+c*CS+CS/2, cyy=r=>BY+r*CS+CS/2;
function syncPos(u){u.ref.x=u.px;u.ref.y=u.py+CS/2-6;}
function place(u,c,r){u.c=c;u.r=r;u.px=cx(c);u.py=cyy(r);syncPos(u);}
function logAdd(s){T.log.push(s);if(T.log.length>40)T.log.shift();}
function tmsg(s){logAdd(s);}

// ---------- 地形與配置 ----------
function genTerrain(theme){
 const W8={bamboo:{f:5,w:1,h:1,x:1},coral:{f:1,w:5,h:1,x:1},sakura:{f:4,w:1,h:2,x:1},lava:{f:1,w:0,h:2,x:4},roots:{f:5,w:1,h:1,x:2},snow:{f:2,w:1,h:4,x:2},temple:{f:1,w:1,h:3,x:3}}[theme]||{f:3,w:1,h:2,x:2};
 const bag=[];for(const k in W8)for(let i=0;i<W8[k];i++)bag.push(k);
 for(let tries=0;tries<40;tries++){
  const t=[];for(let r=0;r<TR;r++){t.push([]);for(let c=0;c<TC;c++)t[r].push('g');}
  let rocks=0;const n=ri(9,13);
  for(let i=0;i<n;i++){const c=ri(1,6),r=ri(0,5);let k=pick(bag);if(k==='x'){if(c<2||c>5||rocks>=4)k='f';else rocks++;}if(c===1&&r>=1&&r<=4&&k==='x')k='f';t[r][c]=k;}
  for(const [c,r] of [[0,1],[0,2],[0,3],[0,4],[1,2],[1,3],[6,2],[6,3],[7,1],[7,4]])t[r][c]='g';
  // 連通檢查
  const seen=new Set(),q=[[0,2]];seen.add(2*TC);let ok=false;
  while(q.length){const [c,r]=q.pop();if(c===7){ok=true;break;}for(const [dc,dr] of DIRS){const a=c+dc,b=r+dr;if(a<0||b<0||a>=TC||b>=TR||t[b][a]==='x'||seen.has(b*TC+a))continue;seen.add(b*TC+a);q.push([a,b]);}}
  if(ok)return t;}
 return Array.from({length:TR},()=>Array(TC).fill('g'));}

function tacInit(){
 const u=[];
 const PS=[[1,2],[1,3],[0,1],[0,4]];
 G.party.forEach((h,i)=>{if(h.hp<=0&&false)return;const o={side:'p',ref:h,ox:0,oy:0};u.push(o);});
 const ES=B.boss?[[6,3],[7,1],[7,4],[6,2]]:[[6,2],[6,3],[7,1],[7,4]];
 B.ens.forEach((e,i)=>{e._ox=e.x;e._oy=e.y;u.push({side:'e',ref:e,ox:0,oy:0});});
 T={u,ter:genTerrain(B.theme),round:1,queue:[],cur:null,mode:'wait',sub:'main',busy:true,log:[],hl:new Map(),turnRes:null,moved:false,acted:false,sel:null,curs:{c:1,r:2},page:0,banner:null,over:false,skipE:!!B.firstStrike,hov:null,t:0};
 let pi=0,ei=0;for(const o of u){if(o.side==='p'){const s=PS[Math.min(pi++,PS.length-1)];place(o,s[0],s[1]);}else{const s=ES[ei++]||[7,0];place(o,s[0],s[1]);}}
 T.sel=u[0];
 B.state='tac';B.tac=T;logAdd('戰棋開始！');tacRun();}

// ---------- 範圍計算 ----------
function reachable(u){const mv=moveOf(u),res=new Map(),key=(c,r)=>r*TC+c;
 const s={c:u.c,r:u.r,cost:0,prev:null};res.set(key(u.c,u.r),s);const pq=[s];
 while(pq.length){pq.sort((a,b)=>a.cost-b.cost);const cur=pq.shift();if(cur.done)continue;cur.done=1;
  for(const [dc,dr] of DIRS){const c=cur.c+dc,r=cur.r+dr;if(c<0||r<0||c>=TC||r>=TR)continue;const tt=T.ter[r][c];if(tt==='x')continue;const o=at(c,r);if(o&&o.side!==u.side)continue;const cost=cur.cost+TT[tt].mv;if(cost>mv)continue;const k=key(c,r),ex=res.get(k);if(!ex||cost<ex.cost){const n={c,r,cost,prev:cur};res.set(k,n);pq.push(n);}}}
 for(const [k,n] of [...res]){const o=at(n.c,n.r);if(o&&o!==u)res.delete(k);}
 return res;}
function pathTo(node){const p=[];while(node){p.unshift(node);node=node.prev;}return p;}
const foes=u=>T.u.filter(x=>x.side!==u.side&&alive(x));
const friends=u=>T.u.filter(x=>x.side===u.side&&alive(x));

// ---------- 動畫 ----------
function slide(u,tx,ty,ms){ms=ms/(G.bspd||1);const sx=u.px,sy=u.py,st=performance.now();return new Promise(r=>{const f=()=>{const k=Math.min(1,(performance.now()-st)/ms);u.px=sx+(tx-sx)*k;u.py=sy+(ty-sy)*k;syncPos(u);if(k<1)requestAnimationFrame(f);else r();};f();});}
async function moveUnit(u,node){const p=pathTo(node);for(let i=1;i<p.length;i++){await slide(u,cx(p[i].c),cyy(p[i].r),130);u.c=p[i].c;u.r=p[i].r;}syncPos(u);}
async function lunge(u,t,maxd=110){const dx=t.px-u.px,dy=t.py-u.py,d=Math.hypot(dx,dy)||1,m=Math.min(maxd,Math.max(0,d-46));await tweenTo(u,dx/d*m,dy/d*m,110);}
async function lungeBack(u){await tweenTo(u,0,0,140);}
function banner(s,who,col){T.banner={s,who,col,t:0};}

// ---------- 傷害（包裝原有函式）----------
async function hitEnemy(h,eu,pow,el,magic,critB,col,opt,atkU){const e=eu.ref;const tf=TT[terr(eu.c,eu.r)].def;const od=e.def;e.def=od/tf;if(atkU&&terr(atkU.c,atkU.r)==='h')pow*=1.1;
 try{return await dealToEnemy(h,e,pow,el,magic,critB,col,opt);}finally{e.def=od;}}
async function hitHero(hu,eu,pow){const tf=TT[terr(hu.c,hu.r)].def;await hurtHero(hu.ref,eu.ref,pow*tf);}
const unitOf=ref=>T.u.find(x=>x.ref===ref);

// ---------- 玩家行動 ----------
const heroSkills=h=>(h.def.skills||[]).filter(s=>s.lv<=h.lv).concat(typeof jobSkills==='function'?jobSkills(h):[]);
function skillRange(u,sk){return (isMelee(u)?2:4)+(terr(u.c,u.r)==='h'&&!isMelee(u)?1:0);}
function enemiesIn(u,R,c0=u.c,r0=u.r){return foes(u).filter(x=>Math.abs(x.c-c0)+Math.abs(x.r-r0)<=R);}
function skTargetCells(u,sk,ult){const R=ult?5:skillRange(u,sk);const out=new Map();
 const t=sk.t;
 if(t==='e1'||t==='e2'||t==='rand3'||t==='rand8'){for(const x of foes(u))if(man(u,x)<=R)out.set(x.r*TC+x.c,'e');}
 else if(t==='eall'&&!ult){for(let r=0;r<TR;r++)for(let c=0;c<TC;c++)if(Math.abs(c-u.c)+Math.abs(r-u.r)<=R+1)out.set(r*TC+c,'e');}
 else if(t==='a1'){for(const x of friends(u))if(man(u,x)<=R)out.set(x.r*TC+x.c,'a');}
 return out;}
function areaOf(u,sk,tu,tc,tr){const t=sk.t;const al=foes(u);
 if(t==='e1')return [tu].filter(Boolean);
 if(t==='e2')return al.filter(x=>x===tu||(tu&&man(x,tu)<=1));
 if(t==='eall')return al.filter(x=>Math.abs(x.c-tc)<=1&&Math.abs(x.r-tr)<=1);
 if(t==='rand3'||t==='rand8'){return al.filter(x=>man(u,x)<=skillRange(u,sk));}
 return [];}
function endTurn(){if(T.turnRes){const r=T.turnRes;T.turnRes=null;T.mode='wait';T.hl=new Map();r();}}
function afterAct(u){T.acted=true;T.sub='main';T.mode='wait';T.hl=new Map();endTurn();}

async function doAttack(u,tu){T.busy=true;T.hl=new Map();const h=u.ref;const el=wElem(h),col=el?ELEM[el].c:'#ffffff';msg(`${h.name} 的攻擊`,.8);
 tmsg(`${h.name} 攻擊 ${tu.ref.name}`);
 if(isMelee(u)){h.pose='atk';await lunge(u,tu);SFX.slash();fxSlash(tu.px+rnd(-8,8),tu.py-14,el?col:'#fff',1.1,-.6);await hitEnemy(h,tu,1,el,false,0,col,{},u);await sleep(120);await lungeBack(u);}
 else{h.pose='atk';await tweenTo(u,(u.px>tu.px?-10:10),0,90);SFX.shoot();await fxProj({x:u.px,y:u.py-20},{x:tu.px,y:tu.py-20},el?col:'#f0e8d0',h.def.id==='aoi'?'arrow':'orb',.22);await hitEnemy(h,tu,1,el,false,0,col,{},u);await tweenTo(u,0,0,100);}
 h.pose='idle';h.gauge=Math.min(100,h.gauge||0);T.busy=false;if(!checkEnd())afterAct(u);}

async function castSkill(u,sk,tu,tc,tr,ult){T.busy=true;T.hl=new Map();const h=u.ref,st=heroStats(h),f=heroFx(h);
 if(!ult){const cost=spCost(h,sk);if(h.sp<cost){T.busy=false;return;}h.sp-=cost;}else{h.gauge=0;await cutIn(h,sk);}
 tmsg(`${h.name}「${sk.n}」`);if(!ult)banner(sk.n,h.name,h.def.col);
 const t=sk.t,magic=sk.magic;
 const supportOnly=(sk.heal||sk.revive)&&!sk.pow;
 if(supportOnly){h.pose='cast';SFX.magic();await sleep(250);const hm=1+(f.magUp||0)/100;
  if(t==='pall'&&sk.heal){for(const x of friends(u))healHero(x.ref,Math.round((st.mag*sk.heal+10)*hm));}
  else if(t==='a1'){const x=tu||u;healHero(x.ref,Math.round((st.mag*sk.heal+15)*hm));if(sk.n&&x.ref.status){}}
  else if(sk.revive){const d=T.u.find(x=>x.side==='p'&&!alive(x));if(d){const cell=freeNear(u);if(cell){place(d,cell.c,cell.r);d.ref.hp=Math.round(heroStats(d.ref).hp*sk.revive);popup(d.ref.x,d.ref.y-120,'復活！','#ffe080',30);fxPillar(d.ref.x,d.ref.y,'#ffe080');SFX.heal();}}}
  applyBuffs(h,sk);await sleep(400);h.pose='idle';T.busy=false;afterAct(u);return;}
 if((typeof skBuffs==='function'&&skBuffs(sk).length||sk.spGain)&&!sk.pow){h.pose='cast';SFX.magic();applyBuffs(h,sk);await sleep(500);h.pose='idle';T.busy=false;afterAct(u);return;}
 let targets=ult&&t==='eall'?foes(u):areaOf(u,sk,tu,tc,tr);
 if(!targets.length){T.busy=false;afterAct(u);return;}
 const el=sk.el||wElem(h),col=el?ELEM[el].c:'#ffffff',critB=sk.crit||0,hits=sk.hits||1,fxk=sk.fx||'basic';
 const opt={ult:!!ult,brk:sk.brk,ignore:sk.ignore,burn:sk.burn,stun:sk.stun,weak:sk.weak};
 const pow=sk.pow||1;
 if(t==='rand3'||t==='rand8'){const n=t==='rand3'?3:8;h.pose='atk';for(let i=0;i<n;i++){const a=targets.filter(alive);if(!a.length)break;const x=pick(a);SFX.shoot();await fxProj({x:u.px,y:u.py-20},{x:x.px,y:x.py-20},col,'arrow',.16);await hitEnemy(h,x,pow,el,false,0,col,opt,u);}h.pose='idle';}
 else if(isMelee(u)&&!magic&&(t==='e1'||t==='e2')){h.pose='walk';fxSpeed(targets[0].px,targets[0].py-20);await lunge(u,targets[0],140);h.pose='atk';SFX.slash();
  for(let k=0;k<hits;k++){for(const x of targets){if(!alive(x))continue;fxSlash(x.px+rnd(-8,8),x.py-14+rnd(-8,8),col,1.1,hits>1?rnd(-1.5,1.5):-.6);await hitEnemy(h,x,pow,el,magic,critB,col,opt,u);}if(hits>1)await sleep(ult?70:120);}
  if(ult&&sk.vfx)ultVfx(sk.vfx,targets.map(x=>x.ref));await sleep(150);await lungeBack(u);h.pose='idle';}
 else{h.pose=magic||ult?'cast':'atk';SFX.magic();
  for(const x of targets){if(fxk.includes('rock')||fxk==='ult_earth'||fxk==='quake')fxRock(x.px,x.py);else if(fxk.includes('fire'))fxPillar(x.px,x.py+10,col);else if(fxk==='tornado'||fxk==='ult_wind'||fxk.includes('water'))fxRing(x.px,x.py,col,90);else if(fxk==='basic'){burst(x.px,x.py,'#ffd890',10);fxRing(x.px,x.py,'#ffd890',60);}else fxSlash(x.px,x.py-14,col,1.4);}
  if(ult){G.flash=.5;G.shake=.4;SFX.boom();if(sk.vfx)ultVfx(sk.vfx,targets.map(x=>x.ref));}
  await sleep(320);for(let k=0;k<hits;k++)for(const x of targets){if(alive(x))await hitEnemy(h,x,pow,el,magic,critB,col,opt,u);}
  if(sk.healAll)for(const x of friends(u))healHero(x.ref,Math.round(st.mag*1.5+20));
  h.pose='idle';}
 if(typeof skBuffs==='function'&&skBuffs(sk).length)applyBuffs(h,sk);
 T.busy=false;if(!checkEnd())afterAct(u);}

function freeNear(u){let best=null;for(let r=0;r<TR;r++)for(let c=0;c<TC;c++){if(terr(c,r)==='x'||at(c,r))continue;const d=Math.abs(c-u.c)+Math.abs(r-u.r);if(d<=2&&(!best||d<best.d))best={c,r,d};}return best;}

async function useItem(u,k,tu){T.busy=true;T.hl=new Map();const it=ITEMS[k];G.items[k]--;tmsg(`${u.ref.name} 使用 ${it.n}`);msg(`${u.ref.name} 使用 ${it.n}`,.9);
 if(it.t==='eall'||it.t==='e1'){const c=tu?tu.c:u.c,r=tu?tu.r:u.r;const ts=it.t==='e1'?[tu]:foes(u).filter(x=>Math.abs(x.c-c)<=1&&Math.abs(x.r-r)<=1);SFX.boom();for(const x of ts){const e=x.ref;if(e.hp<=0)continue;const d=Math.max(1,Math.round((it.dmg||70)*elemMul(it.el,e.elem)));e.hp=Math.max(0,e.hp-d);e.flash=.25;popup(e.x,e.y-100,d,'#ffb060',34);burst(e.x,e.y-40,'#ff9040',16);fxRing(x.px,x.py,'#ff9040',90);if(e.hp<=0)await killEnemy(e);}await sleep(300);}
 else if(it.t==='pall'){for(const x of friends(u))useItemOn(k,x.ref,true);await sleep(400);}
 else if(it.t==='dead1'){const d=T.u.find(x=>x.side==='p'&&!alive(x));const cell=freeNear(u);if(d&&cell){place(d,cell.c,cell.r);useItemOn(k,d.ref,true);}await sleep(400);}
 else{useItemOn(k,(tu||u).ref,true);await sleep(400);}
 T.busy=false;if(!checkEnd())afterAct(u);}

// ---------- 敵人 AI ----------
function estDmg(a,d){return Math.max(1,(a.atk||1)*60/(60+(d.def||0)));}
async function enemyTurn(u){const e=u.ref;
 if(e.status.stun){e.status.stun--;popup(e.x,e.y-100,'麻痺中','#ffe060',24);await sleep(500);return;}
 const heroes=foes(u);if(!heroes.length)return;
 const reach=reachable(u);const aoe=(e.elite&&rnd()<.4)||(!e.elite&&e.boss&&rnd()<.35)||(!e.boss&&e.lv>=8&&rnd()<.12);
 let best=null;
 for(const n of reach.values()){const R=rngAt(u,n.c,n.r)+(aoe?1:0);for(const hu of heroes){const d=Math.abs(n.c-hu.c)+Math.abs(n.r-hu.r);if(d<1||d>R)continue;const hs=heroStats(hu.ref);const dm=estDmg(e,{def:hs.def})*(TT[terr(hu.c,hu.r)].def);
   let sc=dm+(dm>=hu.ref.hp?500:0)+(1-hu.ref.hp/hs.hp)*140+(terr(n.c,n.r)==='h'?10:terr(n.c,n.r)==='f'?6:0)-n.cost*2+(baseRng(u)>=3?d*5:0)+(hu.ref.def.row===0?4:0)+rnd(0,8);
   if(!best||sc>best.sc)best={n,hu,sc};}}
 if(best){if(best.n.cost>0){await moveUnit(u,best.n);}const hu=best.hu;
  const col=ELEM[e.elem].c;e.flash=.15;
  msg(`${e.name}${aoe?' 範圍攻擊':' 的攻擊'}`,.8);tmsg(`${e.name} 攻擊 ${hu.ref.name}`);
  if(aoe){const R=rngAt(u,u.c,u.r)+1;let cen=hu;let bc=-1;for(const x of heroes){if(man(u,x)>R)continue;const c=heroes.filter(y=>Math.abs(y.c-x.c)<=1&&Math.abs(y.r-x.r)<=1).length;if(c>bc){bc=c;cen=x;}}
   SFX.boom();G.shake=.3;const hit=heroes.filter(y=>Math.abs(y.c-cen.c)<=1&&Math.abs(y.r-cen.r)<=1);for(const y of hit)fxRing(y.px,y.py,col,80);await sleep(300);for(const y of hit)await hitHero(y,u,e.elite?.75*e.elite.mul/1.6:.75);}
  else if(isMelee(u)){await lunge(u,hu);SFX.slash();fxSlash(hu.px,hu.py-14,col,1,.6);await hitHero(hu,u,1);await sleep(120);await lungeBack(u);}
  else{SFX.shoot();await fxProj({x:u.px,y:u.py-20},{x:hu.px,y:hu.py-20},col,'orb',.25);await hitHero(hu,u,1);}
  return;}
 // 靠近
 let bn=null,bd=1e9;for(const n of reach.values()){let d=1e9;for(const hu of heroes)d=Math.min(d,Math.abs(n.c-hu.c)+Math.abs(n.r-hu.r));d+=(terr(n.c,n.r)==='h'?-.4:terr(n.c,n.r)==='f'?-.2:0)+n.cost*.01;if(d<bd){bd=d;bn=n;}}
 if(bn&&(bn.c!==u.c||bn.r!==u.r))await moveUnit(u,bn);}

// ---------- 自動戰鬥（我方）----------
async function autoHero(u){const h=u.ref,st=heroStats(h);const reach=reachable(u);const ens=foes(u);if(!ens.length)return;
 const sks=heroSkills(h).filter(s=>h.sp>=spCost(h,s));
 // 治療
 const hurt=friends(u).filter(x=>x.ref.hp/maxHp(x)<.45).sort((a,b)=>a.ref.hp/maxHp(a)-b.ref.hp/maxHp(b))[0];
 if(hurt){const hs=sks.find(s=>(s.t==='a1'&&s.heal)||(s.t==='pall'&&s.heal));const R=skillRange(u,{});
  if(hs){let cell=null;for(const n of reach.values())if(Math.abs(n.c-hurt.c)+Math.abs(n.r-hurt.r)<=R&&(!cell||n.cost<cell.cost))cell=n;if(cell){if(cell.cost>0)await moveUnit(u,cell);await castSkill(u,hs,hs.t==='a1'?hurt:null,0,0,false);return;}}
  const pot=['hipot','pot','i01'].find(k=>G.items[k]>0&&ITEMS[k]&&ITEMS[k].heal);if(pot&&hurt.ref.hp/maxHp(hurt)<.35){let cell=null;for(const n of reach.values())if(Math.abs(n.c-hurt.c)+Math.abs(n.r-hurt.r)<=3&&(!cell||n.cost<cell.cost))cell=n;if(cell){if(cell.cost>0)await moveUnit(u,cell);await useItem(u,pot,hurt);return;}}}
 // 最佳攻擊位置與目標
 let best=null;const R0=baseRng(u);
 for(const n of reach.values()){const R=R0+(R0>=2&&terr(n.c,n.r)==='h'?1:0);for(const x of ens){const d=Math.abs(n.c-x.c)+Math.abs(n.r-x.r);if(d<1||d>R)continue;const dm=estDmg({atk:st.atk},{def:x.ref.def})/TT[terr(x.c,x.r)].def;let sc=dm+(dm>=x.ref.hp?400:0)+(1-x.ref.hp/x.ref.mhp)*120+(terr(n.c,n.r)==='h'?10:terr(n.c,n.r)==='f'?6:0)-n.cost*2+(R0>=3?d*5:0)+rnd(0,6);if(!best||sc>best.sc)best={n,x,sc};}}
 // 奧義
 const ult=h.def.ult;
 if(ult&&(h.gauge||0)>=100){let tgt=best&&best.x;if(ult.t==='e1'){let c2=null;for(const n of reach.values())for(const x of ens)if(Math.abs(n.c-x.c)+Math.abs(n.r-x.r)<=5&&(!c2||n.cost<c2.n.cost))c2={n,x};if(c2){if(c2.n.cost>0)await moveUnit(u,c2.n);await castSkill(u,ult,c2.x,0,0,true);return;}}else{await castSkill(u,ult,null,0,0,true);return;}}
 if(best){if(best.n.cost>0)await moveUnit(u,best.n);
  const off=sks.filter(s=>(s.pow||0)>0&&(s.t==='e1'||s.t==='e2'||s.t==='eall'));
  if(off.length&&rnd()<.55){const s=off.sort((a,b)=>b.pow*(b.hits||1)-a.pow*(a.hits||1))[0];const R=skillRange(u,s);if(man(u,best.x)<=R){await castSkill(u,s,best.x,best.x.c,best.x.r,false);return;}}
  await doAttack(u,best.x);return;}
 // 靠近
 let bn=null,bd=1e9;for(const n of reach.values()){let d=1e9;for(const x of ens)d=Math.min(d,Math.abs(n.c-x.c)+Math.abs(n.r-x.r));d+=n.cost*.01;if(d<bd){bd=d;bn=n;}}
 if(bn&&(bn.c!==u.c||bn.r!==u.r))await moveUnit(u,bn);
 // 移動後若進入技能範圍
 const sk2=sks.find(s=>s.pow&&(s.t==='e1'||s.t==='e2'));if(sk2&&rnd()<.5){const x=ens.filter(y=>alive(y)&&man(u,y)<=skillRange(u,sk2))[0];if(x){await castSkill(u,sk2,x,x.c,x.r,false);return;}}
 afterActAuto();}
function afterActAuto(){T.acted=true;}

// ---------- 回合流程 ----------
function checkEnd(){if(T.over)return true;const ae=B.ens.some(e=>e.hp>0),ap=G.party.some(h=>h.hp>0);if(!ae||!ap){T.over=true;finishTac(ae?'lose':'win');return true;}return false;}
function finishTac(res){T.hl=new Map();T.mode='wait';B.tac=null;T.finished=1;
 for(const e of B.ens){if(e._ox!=null){e.x=e._ox;e.y=e._oy;e.ox=0;e.oy=0;}}
 G.party.forEach((h,i)=>{const pp=PPOS[Math.min(i,PPOS.length-1)];h.x=pp[0]-(rowOf(h)==='b'?70:0);h.y=pp[1];h.ox=0;h.oy=0;h.pose='idle';});
 B.ztarget=1;B.zoom=1;B.menu='';
 if(res==='win')win();else lose();}
async function playerTurn(u){const h=u.ref;delete h.status.guard;T.cur=u;T.sel=u;T.moved=false;T.acted=false;T.sub='main';T.mode='menu';T.busy=false;T.curs={c:u.c,r:u.r};
 if(G.autoB){T.busy=true;await sleep(250);await autoHero(u);T.busy=false;return;}
 await new Promise(r=>{T.turnRes=r;});}
async function takeTurn(u){if(!alive(u)||T.over)return;T.cur=u;T.sel=u;await sleep(120);
 if(u.side==='p')await playerTurn(u);else{T.mode='wait';T.busy=true;await enemyTurn(u);T.busy=false;}
 u.ref.pose='idle';await sleep(150);}
async function tacRun(){T.busy=true;await sleep(500);
 while(!T.over&&B&&B.tac===T){
  T.queue=T.u.filter(alive).map(u=>({u,s:spdOf(u)*rnd(.9,1.1)})).sort((a,b)=>b.s-a.s).map(o=>o.u);
  banner(`第 ${T.round} 回合`,'戰棋',"#c8323c");logAdd(`—— 第 ${T.round} 回合 ——`);
  for(const u of [...T.queue]){if(T.over||B.tac!==T)return;if(!alive(u))continue;if(u.side==='e'&&T.skipE)continue;await takeTurn(u);if(checkEnd())return;}
  T.skipE=false;B.firstStrike=false;
  // 回合結束結算
  for(const u of T.u.filter(x=>x.side==='e'&&alive(x))){const e=u.ref;for(const [k,col,rt] of[['burn','#ff8a4a',.06],['poison','#b070ff',.08]]){if(e.status[k]&&e.hp>0){const d=Math.max(1,Math.round(e.mhp*rt*(e.boss?.5:1)));e.hp=Math.max(0,e.hp-d);popup(e.x,e.y-100,d,col,26);e.status[k]--;if(e.hp<=0)await killEnemy(e);}}if(e.status.brk)e.status.brk--;if(e.status.weak)e.status.weak--;}
  for(const h of G.party){for(const k of['def','atk','spd'])if(h.status[k]){h.status[k]--;if(!h.status[k])delete h.status[k];}const f=heroFx(h);if(f.spRegen&&h.hp>0)h.sp=Math.min(heroStats(h).sp,h.sp+f.spRegen);}
  if(checkEnd())return;
  T.round++;B.round=T.round;await sleep(200);}}

// ---------- 互動 ----------
function setMode(m){T.mode=m;T.hl=new Map();const u=T.cur;if(!u)return;
 if(m==='move'){for(const n of reachable(u).values())if(!(n.c===u.c&&n.r===u.r))T.hl.set(n.r*TC+n.c,'m');}
 else if(m==='atk'){const R=rngAt(u,u.c,u.r);for(const x of foes(u))if(man(u,x)<=R)T.hl.set(x.r*TC+x.c,'e');}}
function cellClick(c,r){if(!T||T.busy)return;const u=T.cur,o=at(c,r);if(o)T.sel=o;T.curs={c,r};if(!u||u.side!=='p'||!T.turnRes)return;const k=r*TC+c,tag=T.hl.get(k);
 if(T.mode==='move'){if(tag==='m'){const n=reachable(u).get(k);if(n){T.busy=true;T.hl=new Map();SFX.sel();moveUnit(u,n).then(()=>{T.moved=true;T.busy=false;T.sub='main';T.mode='menu';});}}else{T.mode='menu';T.hl=new Map();}}
 else if(T.mode==='atk'){if(tag==='e'&&o){SFX.ok();doAttack(u,o);}else{T.mode='menu';T.hl=new Map();}}
 else if(T.mode==='skt'){if(tag&&T.pend){const p=T.pend;SFX.ok();castSkill(u,p.sk,o&&o.side!==u.side||(p.sk.t==='a1'&&o)?o:null,c,r,p.ult);}else{T.mode='menu';T.sub='skills';T.hl=new Map();}}
 else if(T.mode==='itt'){if(tag&&T.pend){const p=T.pend;SFX.ok();useItem(u,p.k,o||null);if(!o){}}else{T.mode='menu';T.sub='items';T.hl=new Map();}}}
function pickSkill(u,sk,ult){const h=u.ref;T.pend={sk,ult};const t=sk.t;
 if(t==='self'||t==='pall'||(ult&&t==='eall')||t==='dead1'||t==='rand3'||t==='rand8'||(!sk.pow&&!sk.heal&&!sk.revive)){
  if(t==='rand3'||t==='rand8'){if(!enemiesIn(u,skillRange(u,sk)).length){toast('射程內沒有敵人');SFX.no();return;}}
  if(t==='dead1'&&!T.u.some(x=>x.side==='p'&&!alive(x))){toast('沒有可復活的隊友');SFX.no();return;}
  SFX.ok();castSkill(u,sk,null,u.c,u.r,ult);return;}
 const cells=skTargetCells(u,sk,ult);if(!cells.size){toast(t==='a1'?'射程內沒有隊友':'射程內沒有敵人');SFX.no();return;}
 T.hl=new Map(cells);T.mode='skt';SFX.sel();}
function pickItem(u,k){const it=ITEMS[k];T.pend={k};
 if(it.t==='pall'||it.t==='dead1'){if(it.t==='dead1'&&!T.u.some(x=>x.side==='p'&&!alive(x))){toast('沒有可復活的隊友');SFX.no();return;}SFX.ok();useItem(u,k,null);return;}
 const cells=new Map();
 if(it.t==='a1'){for(const x of friends(u))if(man(u,x)<=3)cells.set(x.r*TC+x.c,'a');}
 else if(it.t==='eall'||it.t==='e1'){for(let r=0;r<TR;r++)for(let c=0;c<TC;c++)if(Math.abs(c-u.c)+Math.abs(r-u.r)<=4&&(it.t==='eall'||foes(u).some(x=>x.c===c&&x.r===r)))cells.set(r*TC+c,'e');}
 if(!cells.size){toast('範圍內沒有目標');SFX.no();return;}T.hl=cells;T.mode='itt';SFX.sel();}

// ---------- 繪圖 ----------
function drawTile(c,r,t){const x=BX+c*CS,y=BY+r*CS,tt=terr(c,r);ctx.globalAlpha=.55;ctx.fillStyle=TT[tt].c;ctx.fillRect(x,y,CS,CS);ctx.globalAlpha=1;
 ctx.fillStyle=(c+r)%2?'rgba(255,255,255,.04)':'rgba(0,0,0,.08)';ctx.fillRect(x,y,CS,CS);
 if(tt==='f'){ctx.fillStyle='#2e7a3c';for(let i=0;i<3;i++){const tx=x+20+i*22,ty=y+(i%2?58:46);ctx.beginPath();ctx.moveTo(tx,ty-26);ctx.lineTo(tx-13,ty+4);ctx.lineTo(tx+13,ty+4);ctx.closePath();ctx.fill();}}
 else if(tt==='w'){ctx.strokeStyle='rgba(160,210,255,.55)';ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();const yy=y+24+i*20;for(let k=0;k<=6;k++){const xx=x+8+k*11,ay=yy+Math.sin(t*2+k+i)*3;k?ctx.lineTo(xx,ay):ctx.moveTo(xx,ay);}ctx.stroke();}}
 else if(tt==='h'){ctx.fillStyle='rgba(255,230,160,.18)';ctx.fillRect(x+6,y+6,CS-12,CS-12);ctx.strokeStyle='rgba(255,230,160,.5)';ctx.lineWidth=2;ctx.strokeRect(x+6,y+6,CS-12,CS-12);ctx.fillStyle='rgba(255,235,180,.65)';ctx.beginPath();ctx.moveTo(x+CS-22,y+22);ctx.lineTo(x+CS-12,y+36);ctx.lineTo(x+CS-32,y+36);ctx.closePath();ctx.fill();}
 else if(tt==='x'){ctx.fillStyle='#5c5664';ctx.beginPath();ctx.moveTo(x+10,y+CS-12);ctx.lineTo(x+22,y+22);ctx.lineTo(x+44,y+10);ctx.lineTo(x+68,y+26);ctx.lineTo(x+74,y+CS-12);ctx.closePath();ctx.fill();ctx.strokeStyle='#26222c';ctx.lineWidth=3;ctx.stroke();}
 ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,CS-1,CS-1);}
function drawUnitCardOld(u,t){const e=u.ref;if(!alive(u)){if(u.side==='e'&&e.alpha>.03){}else if(u.side==='p'){ctx.globalAlpha=.35;}else return;}
 const x=u.px+u.ox-CS/2+4,y=u.py+u.oy-CS/2+4,w=CS-8,col=u.side==='p'?'#4aa8ff':(e.boss?'#ffc040':'#ff5a5a');
 ctx.save();if(u.side==='e')ctx.globalAlpha=Math.min(ctx.globalAlpha,e.alpha??1);
 rr(ctx,x,y,w,w,8);ctx.fillStyle='#17101e';ctx.fill();ctx.save();rr(ctx,x,y,w,w,8);ctx.clip();
 let drew=false;if(u.side==='p'){const k=typeof heroArtKey==='function'?heroArtKey(e):null,im=k&&artImg(k);if(im){ctx.drawImage(im,0,0,im.naturalWidth,im.naturalWidth*.95,x,y,w,w);drew=true;}else drawHero(ctx,e,x+w/2,y+w-6,.62,t,e.pose||'idle',1);}
 else{const im=enemyArt(e);if(im){ctx.drawImage(im,0,0,im.naturalWidth,im.naturalWidth*.95,x,y,w,w);ctx.fillStyle='rgba(255,40,40,.13)';ctx.fillRect(x,y,w,w);drew=true;}else drawEnemy(ctx,e,x+w/2,y+w-8,Math.min(.62,.5*(e.size||1)),t,-1,true);}
 ctx.restore();
 // 血條
 const mh=maxHp(u),k=clamp(e.hp/mh,0,1);ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(x+2,y+w-9,w-4,7);ctx.fillStyle=k>.5?'#5ee07a':k>.25?'#f0c040':'#ff5050';ctx.fillRect(x+3,y+w-8,(w-6)*k,5);
 if(u.side==='p'&&(e.gauge||0)>=100){ctx.fillStyle='rgba(255,224,96,'+(.5+.4*Math.sin(t*6))+')';ctx.fillRect(x+2,y+w-12,w-4,2);}
 rr(ctx,x,y,w,w,8);ctx.lineWidth=T.cur===u?4:3;ctx.strokeStyle=T.cur===u?'#ffe080':col;ctx.stroke();
 // 狀態點
 let sx=x+4;for(const s of ['atk','def','spd','burn','poison','stun','brk','weak','guard']){if(e.status&&e.status[s]){ctx.fillStyle={atk:'#ff9a4a',def:'#7fc4ff',spd:'#6ae0a0',burn:'#ff6a3a',poison:'#b070ff',stun:'#ffe060',brk:'#ff6060',weak:'#c8a0ff',guard:'#9fd0ff'}[s];ctx.beginPath();ctx.arc(sx+4,y+8,4,0,7);ctx.fill();sx+=11;}}
 ctx.restore();ctx.globalAlpha=1;}

// ===== v6.62 CMD-189：個人格子戰人物動作化（全身立牌＋六動作：待機／移動／攻擊／施法／受擊／倒下）=====
const ACTIMG={},ACTA=['idle','move','attack','cast','hit','down'];
function actImg(k){let e=ACTIMG[k];if(!e){e=ACTIMG[k]=new Image();e.src=`assets/act/${k}.webp`;e.onerror=()=>{e.bad=1;};}return e.complete&&e.naturalWidth&&!e.bad?e:null;}
function actPreload(set){for(const a of ACTA)actImg(set+'_'+a);}
function actSetOf(h){const d=h.def||{},j=h.job;if(j==='ninja')return 'sengoku_ninja';if(j==='samurai')return 'sengoku_samurai';
 if(['exorcist','fushi','miko','doctor','pirate'].includes(j))return 'tomoshibi_exorcist';
 const w=d.w||d.world||'';if(w==='三國')return 'sanguo_general';if(w==='戰國')return 'sengoku_samurai';
 const id=d.id||'';if(/^(akane|souma|aoi|gen|tetsu|gou|lamp)/.test(id))return 'tomoshibi_exorcist';
 return 'sengoku_samurai';}
function actState(u,t){const e=u.ref,now=performance.now();
 if(u._lhp==null){u._lhp=e.hp;u._lpx=u.px;u._lpy=u.py;u._ph=Math.random()*6;}
 if(e.hp<u._lhp-.5)u._hitT=now;u._lhp=e.hp;
 const mv=Math.hypot(u.px-u._lpx,u.py-u._lpy)>.35;u._lpx=u.px;u._lpy=u.py;if(mv)u._movT=now+110;
 if(!alive(u))return {a:'down',k:1};
 if(u._hitT&&now-u._hitT<430)return {a:'hit',k:(now-u._hitT)/430};
 if(e.pose==='atk')return {a:'attack',k:0};if(e.pose==='cast')return {a:'cast',k:0};
 if(e.pose==='walk'||(u._movT&&now<u._movT))return {a:'move',k:0};
 return {a:'idle',k:0};}
function drawStandee(u,t){const e=u.ref,set=actSetOf(e);actPreload(set);const st=actState(u,t);let im=actImg(set+'_'+st.a)||actImg(set+'_idle');if(!im)return false;
 const face=u.side==='p'?1:-1,fx=(u.ox*face<-8)?-face:face,dh=190,dw=dh*im.naturalWidth/im.naturalHeight;
 const gx=u.px+u.ox,gy=u.py+u.oy+CS/2-12,now=performance.now();let kx=0,sy=1,sx=1,by=0,alpha=1;
 if(st.a==='idle'){sy=1+.014*Math.sin(t*2.6+u._ph);sx=1-.008*Math.sin(t*2.6+u._ph);}
 else if(st.a==='move'){by=-Math.abs(Math.sin(now/90))*5;}
 else if(st.a==='hit'){kx=-fx*Math.sin(Math.PI*Math.min(1,st.k))*12;}
 else if(st.a==='down'){alpha=e.alpha!=null&&u.side==='e'?Math.max(0,e.alpha):.88;}
 // 影子與腳下環
 ctx.save();ctx.globalAlpha=Math.min(1,alpha);ctx.fillStyle='rgba(0,0,0,.38)';ctx.beginPath();ctx.ellipse(gx,gy+2,30,9,0,0,7);ctx.fill();
 if(T.cur===u&&alive(u)){ctx.strokeStyle='rgba(255,224,128,'+(.7+.25*Math.sin(t*6))+')';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(gx,gy+2,36,12,0,0,7);ctx.stroke();}
 else if(T.sel===u&&alive(u)){ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(gx,gy+2,34,11,0,0,7);ctx.stroke();}
 else{ctx.strokeStyle=u.side==='p'?'rgba(74,168,255,.55)':'rgba(255,90,90,.55)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(gx,gy+2,32,10,0,0,7);ctx.stroke();}
 // 立牌
 ctx.translate(gx+kx,gy+by);ctx.scale(fx*sx,sy);const fyk=370/384;
 if(st.a==='hit'&&st.k<.3)ctx.filter='brightness(2.4) saturate(.6)';
 ctx.drawImage(im,-dw/2,-dh*fyk,dw,dh);ctx.filter='none';ctx.restore();
 // 血條與名牌
 if(alive(u)){ctx.save();const mh=maxHp(u),k=clamp(e.hp/mh,0,1),bx=gx-32,byy=gy+8;ctx.fillStyle='rgba(0,0,0,.72)';ctx.fillRect(bx,byy,64,8);ctx.fillStyle=k>.5?'#5ee07a':k>.25?'#f0c040':'#ff5050';ctx.fillRect(bx+1,byy+1,62*k,6);
  if(u.side==='p'&&(e.gauge||0)>=100){ctx.fillStyle='rgba(255,224,96,'+(.5+.4*Math.sin(t*6))+')';ctx.fillRect(bx,byy-3,64,2);}
  let sx2=bx+4;for(const s of ['atk','def','spd','burn','poison','stun','brk','weak','guard']){if(e.status&&e.status[s]){ctx.fillStyle={atk:'#ff9a4a',def:'#7fc4ff',spd:'#6ae0a0',burn:'#ff6a3a',poison:'#b070ff',stun:'#ffe060',brk:'#ff6060',weak:'#c8a0ff',guard:'#9fd0ff'}[s];ctx.beginPath();ctx.arc(sx2,byy+16,4,0,7);ctx.fill();sx2+=11;}}
  ctx.restore();}
 return true;}
function drawUnitCard(u,t){try{if(tkGridFig(u,t))return;}catch(err){console.error('TKFIG '+err.message);}if(u.side==='p'&&typeof actSetOf==='function'){try{if(drawStandee(u,t))return;}catch(err){console.error('STANDEE '+err.message);}}
 // 敵方（妖怪／頭目）：卡牌立牌＋受擊震動與腳下影子
 const e=u.ref;if(u.side==='e'&&(alive(u)||e.alpha>.03)){const now=performance.now();if(u._lhp==null){u._lhp=e.hp;u._ph=Math.random()*6;}
  if(e.hp<u._lhp-.5)u._hitT=now;u._lhp=e.hp;const gx=u.px+u.ox,gy=u.py+u.oy+CS/2-8;
  ctx.save();ctx.globalAlpha=Math.min(1,e.alpha??1);ctx.fillStyle='rgba(0,0,0,.38)';ctx.beginPath();ctx.ellipse(gx,gy+2,30,9,0,0,7);ctx.fill();ctx.restore();
  const hk=u._hitT&&now-u._hitT<400?(now-u._hitT)/400:1,shake=hk<1?Math.sin(hk*40)*(1-hk)*7:0,bob=Math.sin(t*2.4+u._ph)*1.5;
  const o0=u.ox,o1=u.oy;u.ox+=shake;u.oy+=bob;if(hk<.25)ctx.filter='brightness(1.9)';drawUnitCardOld(u,t);ctx.filter='none';u.ox=o0;u.oy=o1;return;}
 drawUnitCardOld(u,t);}

// v6.84 棋子改為立姿人物／妖怪（不再用卡牌）
function tkGridFig(u,t){const e=u.ref,now=performance.now();if(!alive(u)&&!(e.alpha>.03))return u.side==='e';
 const st=actState(u,t),gx=u.px+u.ox,gy=u.py+u.oy+CS/2-10,pl=u.side==='p',dead=!alive(u);
 ctx.save();ctx.globalAlpha=dead?(pl?.35:Math.min(1,e.alpha??0)):1;
 ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();ctx.ellipse(gx,gy+2,30,9,0,0,7);ctx.fill();
 ctx.strokeStyle=pl?'rgba(240,180,76,.85)':'rgba(230,70,60,.85)';ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(gx,gy+2,32,10,0,0,7);ctx.stroke();
 const hitK=st.a==='hit'?st.k:1,shake=hitK<1?Math.sin(hitK*40)*(1-hitK)*6:0;
 if(pl){if(typeof tkDrawFigure!=='function'){ctx.restore();return false;}
  const pose=st.a==='attack'?'attack':st.a==='cast'?'cast':st.a==='hit'?'hit':st.a==='move'?'walk':'idle';
  const face=(u.ox<-8)?-1:1;tkDrawFigure(ctx,gx+shake,gy,CS*1.55,e,{face,pose,t,team:'p',glow:!!(e.def&&(e.def.main||e.def.lampMain))});}
 else{const big=e.boss?.95:1;const bcol=e.boss&&typeof tkBfCol==='function'?tkBfCol(e.elem):null;if(bcol&&!dead)tkBossFx(ctx,gx,gy,1.15,t,bcol,false);if(hitK<.25)ctx.filter='brightness(1.9)';const bob=Math.sin(t*2.4+(u._ph||0))*1.5;
  drawEnemy(ctx,e,gx+shake,gy+bob,1.05*big,t,-1,true);ctx.filter='none';if(bcol&&!dead)tkBossFx(ctx,gx,gy,.8,t,bcol,true);
  if(!dead){const w=58,hp=Math.max(0,e.hp/(e.mhp||e.hp||1));ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(gx-w/2,gy+10,w,6);ctx.fillStyle='#e0483c';ctx.fillRect(gx-w/2,gy+10,w*hp,6);}}
 ctx.restore();return true;}
function bar2(x,y,w,h,k,col){bar(x,y,w,h,k,col);}
function drawInfo(u,x,y,w,h){rr(ctx,x,y,w,h,10);ctx.fillStyle='rgba(20,14,28,.9)';ctx.fill();ctx.strokeStyle=u.side==='p'?'#4aa8ff':'#ff5a5a';ctx.lineWidth=2;ctx.stroke();
 const e=u.ref;let ix=x+10;
 if(u.side==='p'){const k=heroArtKey(e),im=k&&artImg(k);if(im){ctx.save();rr(ctx,x+8,y+8,h-16,h-16,8);ctx.clip();ctx.drawImage(im,0,0,im.naturalWidth,im.naturalWidth*.95,x+8,y+8,h-16,h-16);ctx.restore();ix=x+h;}}
 else{const im=enemyArt(e);if(im){ctx.save();rr(ctx,x+8,y+8,h-16,h-16,8);ctx.clip();ctx.drawImage(im,0,0,im.naturalWidth,im.naturalWidth*.95,x+8,y+8,h-16,h-16);ctx.restore();ix=x+h;}}
 const s=u.side==='p'?heroStats(e):e;
 txt(`${e.name}　Lv${e.lv}`,ix,y+22,22,'#ffe9b0');
 const mh=maxHp(u);txt(`HP ${Math.max(0,e.hp)}/${mh}`,ix,y+48,17,'#cfe8cf');bar(ix+100,y+40,w-(ix-x)-112,12,e.hp/mh,'#5ee07a');
 if(u.side==='p'){const ms=heroStats(e).sp;txt(`SP ${e.sp}/${ms}`,ix,y+72,17,'#bfd8ff');bar(ix+100,y+64,w-(ix-x)-112,12,e.sp/ms,'#5aa0ff');txt(`奧義 ${Math.round(e.gauge||0)}%`,ix,y+96,16,(e.gauge||0)>=100?'#ffe060':'#c8b8a0');bar(ix+100,y+88,w-(ix-x)-112,12,(e.gauge||0)/100,'#ffd060');}
 else{txt(`攻${e.atk}　防${e.def}　速${e.spd}`,ix,y+72,17,'#d8c8b8');txt(`屬性：${e.elem||'無'}${e.boss?'　首領':''}`,ix,y+96,16,'#c8b8a0');}
 if(h>110){txt(`移動 ${moveOf(u)}　射程 ${baseRng(u)}　${TT[terr(u.c,u.r)].n}`,ix,y+h-14,15,'#9fb0c8');}}
function tacDrawFx(){for(const f of B.fx){const k=1-f.life/(f.max||1);
  if(f.type==='p'){ctx.globalAlpha=Math.max(0,f.life/f.max);ctx.fillStyle=f.col;ell(ctx,f.x,f.y,f.r,f.r);ctx.fill();}
  else if(f.type==='ink'){ctx.globalAlpha=Math.max(0,f.life/f.max)*.85;ctx.fillStyle='#120a14';ell(ctx,f.x,f.y,f.r*(1+k),f.r*(1+k)*.8);ctx.fill();}
  else if(f.type==='slash'){ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.ang);ctx.globalAlpha=1-k;ctx.strokeStyle=f.col;ctx.lineCap='round';ctx.lineWidth=14*(1-k)*f.size+2;ctx.beginPath();ctx.arc(0,0,70*f.size,-1.3,-1.3+2.6*Math.min(1,k*2.5));ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=4*(1-k);ctx.stroke();ctx.restore();}
  else if(f.type==='speed'){ctx.save();ctx.globalAlpha=(1-k)*.85;ctx.strokeStyle=f.col;for(let i=0;i<30;i++){const a=i/30*Math.PI*2+(i%3)*.05;const r0=80+((i*37)%40)-k*30,r1=r0+150+((i*53)%120);ctx.lineWidth=1+(i%3)*1.2;ctx.beginPath();ctx.moveTo(f.x+Math.cos(a)*r0,f.y+Math.sin(a)*r0*.7);ctx.lineTo(f.x+Math.cos(a)*r1,f.y+Math.sin(a)*r1*.7);ctx.stroke();}ctx.restore();}
  else if(f.type==='ring'){ctx.globalAlpha=1-k;ctx.strokeStyle=f.col;ctx.lineWidth=10*(1-k)+2;ell(ctx,f.x,f.y,f.r*(.3+k),f.r*(.3+k)*.5);ctx.stroke();}
  else if(f.type==='pillar'){ctx.globalAlpha=1-k;const g=ctx.createLinearGradient(0,f.y-300,0,f.y);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,f.col);ctx.fillStyle=g;const w=60*(1-k*.5);ctx.fillRect(f.x-w/2,f.y-300,w,300);ctx.fillStyle='#fff';ctx.fillRect(f.x-w/6,f.y-300,w/3,300);}
  else if(f.type==='rock'){const yy=lerp(f.y,f.ty,Math.min(1,k*1.8));ctx.globalAlpha=1;ctx.fillStyle=f.col;ctx.beginPath();ctx.moveTo(f.x-30,yy);ctx.lineTo(f.x-10,yy-34);ctx.lineTo(f.x+26,yy-22);ctx.lineTo(f.x+30,yy+16);ctx.lineTo(f.x-14,yy+24);ctx.closePath();ctx.fill();ctx.strokeStyle='#2a1a10';ctx.lineWidth=3;ctx.stroke();}
  else if(f.type==='proj'){const x=lerp(f.x0,f.x1,f.k),y=lerp(f.y0,f.y1,f.k)-Math.sin(f.k*Math.PI)*(f.kind==='arrow'?30:10);ctx.globalAlpha=1;if(f.kind==='arrow'){const a=Math.atan2(f.y1-f.y0,f.x1-f.x0);ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.strokeStyle=f.col;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-40,0);ctx.lineTo(10,0);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(4,-5);ctx.lineTo(4,5);ctx.fill();ctx.restore();}else{const g=ctx.createRadialGradient(x,y,2,x,y,22);g.addColorStop(0,'#fff');g.addColorStop(.4,f.col);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ell(ctx,x,y,22,22);ctx.fill();}}}
 ctx.globalAlpha=1;
 for(const p of B.pops){const k=p.t;const y=p.y-Math.min(1,k*4)*30-k*10;ctx.globalAlpha=k>.8?(1.1-k)/.3:1;const sc=k<.1?1.4-k*4:1;ctx.save();ctx.translate(p.x,y);ctx.scale(sc,sc);
  if(p.stamp){ctx.rotate(-.15);ctx.strokeStyle='#c8202a';ctx.lineWidth=4;rr(ctx,-42,-24,84,48,6);ctx.stroke();otxt(String(p.s),0,0,30,'#e8302a','#fff3e0',5,'center',SERIF);}else otxt(String(p.s),0,0,p.size,p.col,'#1a0a10',6);ctx.restore();}ctx.globalAlpha=1;}
function tacDraw(){const t=G.t;if(!bgCover(TBG[B.theme]||'tac_bamboo',1,false))drawBattleBG(B.theme,t);ctx.fillStyle='rgba(8,5,14,.38)';ctx.fillRect(0,0,W,H);
 // 上方回合條
 txt(`第 ${T.round} 回合`,30,34,26,'#ffe9b0');
 const q=(T.queue||[]).filter(alive);let qx=210;const cur=T.cur;
 const qi=q.indexOf(cur);const show=qi>=0?q.slice(qi,qi+10):q.slice(0,10);
 show.forEach((u,i)=>{const x=qx+i*58,y=12;ctx.beginPath();ctx.arc(x+26,y+26,26,0,7);ctx.fillStyle='#17101e';ctx.fill();ctx.save();ctx.beginPath();ctx.arc(x+26,y+26,25,0,7);ctx.clip();
  if(u.side==='p'){const k=heroArtKey(u.ref),im=k&&artImg(k);if(im)ctx.drawImage(im,im.naturalWidth*.2,im.naturalWidth*.02,im.naturalWidth*.6,im.naturalWidth*.6,x,y,52,52);else drawHero(ctx,u.ref,x+26,y+50,.4,t,'idle',1);}else{drawEnemy(ctx,u.ref,x+26,y+50,.3,t,-1,true);}ctx.restore();
  ctx.beginPath();ctx.arc(x+26,y+26,26,0,7);ctx.lineWidth=i===0?4:2;ctx.strokeStyle=i===0?'#ffe080':u.side==='p'?'#4aa8ff':'#ff5a5a';ctx.stroke();});
 // 棋盤
 for(let r=0;r<TR;r++)for(let c=0;c<TC;c++){drawTile(c,r,t);}
 for(const [k,tag] of T.hl){const c=k%TC,r=Math.floor(k/TC);const x=BX+c*CS,y=BY+r*CS;const col=tag==='m'?'80,170,255':tag==='a'?'90,240,130':'255,90,90';ctx.fillStyle=`rgba(${col},${.28+.1*Math.sin(t*6)})`;ctx.fillRect(x+2,y+2,CS-4,CS-4);ctx.strokeStyle=`rgba(${col},.9)`;ctx.lineWidth=2;ctx.strokeRect(x+3,y+3,CS-6,CS-6);}
 if(T.cur&&T.mode!=='wait'||T.cur){const u=T.cur;if(u&&alive(u)){ctx.strokeStyle='rgba(255,224,128,.9)';ctx.lineWidth=3;ctx.strokeRect(BX+u.c*CS+2,BY+u.r*CS+2,CS-4,CS-4);}}
 const us=T.u.slice().sort((a,b)=>a.r-b.r);for(const u of us)drawUnitCard(u,t);
 if(T.sel&&T.curs){ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;ctx.strokeRect(BX+T.curs.c*CS+1,BY+T.curs.r*CS+1,CS-2,CS-2);}
 // 效果 / 彈出數字
 tacDrawFx();
 // 格子互動
 for(let r=0;r<TR;r++)for(let c=0;c<TC;c++)zone('tc'+r+'_'+c,BX+c*CS,BY+r*CS,CS,CS,()=>cellClick(c,r));
 // 右側面板
 const PX=730,PW=520;
 if(T.cur&&alive(T.cur))drawInfo(T.cur,PX,96,PW,134);
 const su=T.sel&&T.sel!==T.cur?T.sel:null;if(su)drawInfo(su,PX,238,PW,100);
 rr(ctx,PX-8,338,PW+16,262,12);ctx.fillStyle='rgba(10,6,16,.55)';ctx.fill();
 tacMenu(PX,346,PW);
 // 頂端按鈕
 button('tacauto',W-330,14,150,46,G.autoB?'自動：開':'自動：關',()=>{G.autoB=!G.autoB;SFX.sel();if(G.autoB&&T.turnRes&&T.cur&&T.cur.side==='p'&&!T.busy){const u=T.cur;T.busy=true;T.hl=new Map();autoHero(u).then(()=>{T.busy=false;afterAct(u);});}},{size:18,sel:!!G.autoB});
 button('tacspd',W-170,14,140,46,`速度 ×${G.bspd||1}`,()=>{G.bspd=(G.bspd||1)%3+1;SFX.sel();},{size:18,sel:(G.bspd||1)>1});
 // 記錄
 rr(ctx,30,606,1220,104,10);ctx.fillStyle='rgba(14,10,20,.88)';ctx.fill();const lg=T.log.slice(-4);lg.forEach((s,i)=>txt(s,46,626+i*24,18,i===lg.length-1?'#fff3d0':'#b8a890'));
 // 地形說明
 const tc=T.curs;if(tc){txt(`${TT[terr(tc.c,tc.r)].n}　移動消耗${TT[terr(tc.c,tc.r)].mv>9?'—':TT[terr(tc.c,tc.r)].mv}　防禦${terr(tc.c,tc.r)==='f'||terr(tc.c,tc.r)==='h'?'↑':terr(tc.c,tc.r)==='w'?'↓':'─'}`,1240,740-8-96+6,16,'#b8c8d8','right');}
 if(T.banner){const b=T.banner;b.t+=1/60;const k=b.t,a=Math.min(1,k*6)*Math.min(1,(.9-k)*5);if(k>.9)T.banner=null;else{ctx.save();ctx.globalAlpha=Math.max(0,a);ctx.fillStyle='rgba(18,10,20,.85)';ctx.fillRect(0,300,W,70);ctx.fillStyle=b.col||'#c8323c';ctx.fillRect(0,300,12,70);otxt(b.s,W/2,332,40,'#fff3d0','#120a14',5,'center',SERIF);txt(b.who,W/2+260,356,16,'#f0b44c','center');ctx.restore();}}
 if(B.cut)drawCut();}
function tacMenu(x,y,w){const u=T.cur;if(!u||u.side!=='p'||!T.turnRes||T.busy||G.autoB){if(u&&u.side==='e')txt(`${u.ref.name} 行動中…`,x,y+20,20,'#ffb0a0');else if(G.autoB)txt('自動戰鬥中…',x,y+20,20,'#c8e8ff');return;}
 const h=u.ref,m=T.mode;
 if(m==='move'||m==='atk'||m==='skt'||m==='itt'){txt(m==='move'?'選擇要移動的格子':m==='atk'?'選擇攻擊目標':'選擇目標',x,y+14,20,'#ffe9b0');button('tcancel',x,y+34,240,52,'取消',()=>{T.mode='menu';T.hl=new Map();SFX.sel();},{size:20});return;}
 if(T.sub==='main'){
  const st=[['移動',()=>{if(T.moved){toast('本回合已移動');SFX.no();return;}setMode('move');SFX.sel();},T.moved],['攻擊',()=>{setMode('atk');if(!T.hl.size){toast('射程內沒有敵人');SFX.no();T.mode='menu';}else SFX.sel();},false],['技能',()=>{T.sub='skills';T.page=0;SFX.sel();},false],['道具',()=>{T.sub='items';T.page=0;SFX.sel();},false],['防禦待機',()=>{h.status.guard=1;popup(u.px,u.py-50,'防禦','#9fd0ff',24);SFX.sel();tmsg(`${h.name} 防禦待機`);afterAct(u);},false]];
  const ready=(h.gauge||0)>=100&&h.def.ult;if(ready)st.unshift(['奧義',()=>pickSkill(u,h.def.ult,true),false]);
  st.forEach((s,i)=>button('tm'+i,x+(i%2)*262,y+Math.floor(i/2)*66,250,58,s[0],s[1],{size:22,disabled:s[2],sel:s[0]==='奧義'}));
  return;}
 if(T.sub==='skills'){const L=heroSkills(h);pageList(x,y,w,L.map(s=>({l:s.n,sub:`技${spCost(h,s)}`,dis:h.sp<spCost(h,s),fn:()=>pickSkill(u,s,false),d:s.d})));return;}
 if(T.sub==='items'){const ks=Object.keys(G.items).filter(k=>G.items[k]>0&&ITEMS[k]&&['a1','pall','dead1','eall','e1'].includes(ITEMS[k].t));pageList(x,y,w,ks.map(k=>({l:`${ITEMS[k].n} ×${G.items[k]}`,sub:'',dis:false,fn:()=>pickItem(u,k),d:ITEMS[k].d})));return;}}
function pageList(x,y,w,L){const per=5,pg=clamp(T.page,0,Math.max(0,Math.ceil(L.length/per)-1));T.page=pg;
 L.slice(pg*per,pg*per+per).forEach((o,i)=>button('tl'+i,x,y+i*44,w,40,o.l+(o.sub?`　${o.sub}`:''),()=>{if(o.dis){SFX.no();return;}o.fn();},{size:18,disabled:o.dis}));
 if(!L.length)txt('沒有可用項目',x+10,y+20,18,'#c8b8a0');
 button('tlback',x,y+5*44,150,38,'返回',()=>{T.sub='main';SFX.sel();},{size:17});
 if(L.length>per){button('tlprev',x+160,y+5*44,110,38,'上頁',()=>{T.page=Math.max(0,pg-1);},{size:17});button('tlnext',x+280,y+5*44,110,38,'下頁',()=>{T.page=Math.min(Math.ceil(L.length/per)-1,pg+1);},{size:17});}}

// ---------- 掛入 ----------
{const _su=startBattle;startBattle=function(){return _su.apply(this,arguments);};}
{const _bu=battleUpdate;battleUpdate=function(dt){
  if(B&&B.state==='intro'&&tacOn()&&!B.tac&&!B.noTac){B.state='tac';_bu.apply(this,arguments);tacInit();return;}
  _bu.apply(this,arguments);
  if(B&&B.tac&&B.state==='tac'){T.t+=dt;
   if(pressed.back&&T.turnRes&&!T.busy&&T.mode!=='menu'){T.mode='menu';T.hl=new Map();T.sub='main';}
   if(T.curs&&!T.busy){if(pressed.left)T.curs.c=Math.max(0,T.curs.c-1);if(pressed.right)T.curs.c=Math.min(TC-1,T.curs.c+1);if(pressed.up)T.curs.r=Math.max(0,T.curs.r-1);if(pressed.down)T.curs.r=Math.min(TR-1,T.curs.r+1);if(pressed.ok&&T.mode!=='menu'&&T.mode!=='wait')cellClick(T.curs.c,T.curs.r);}}};}
{const _bd=battleDraw;battleDraw=function(){if(B&&B.tac&&B.state==='tac'){ctx.save();tacDraw();ctx.restore();return;}return _bd.apply(this,arguments);};}
// 系統頁開關
// v6.84 戰鬥模式切換已移除（只留格子戰）
// ===== v6.56 CMD-169 畫面打磨：頭目立繪／頭目登場／對話背景／城堡美術 =====
const BOSSNM={1:'赤眼鬼武者',2:'深淵海坊主',3:'花霧妖狐',4:'赤鬼鍛冶魔',5:'咒縛陰陽師',7:'蝕月大妖'};
const bossName=e=>(G.bossOver&&G.bossOver.name)||(G.area&&BOSSNM[G.area])||e.name||'頭目';
const BOSSART={1:'boss_oni',2:'boss_umibozu',3:'boss_fox',4:'boss_kaji',5:'boss_onmyoji',7:'boss_eclipse'};
{const _ea=enemyArt;enemyArt=function(e){if(e&&e.boss&&G.bossOver&&G.bossOver.art){const im0=artImg(G.bossOver.art);if(im0)return im0;}if(e&&e.boss&&G.area&&BOSSART[G.area]){const im=artImg(BOSSART[G.area]);if(im)return im;}return _ea.apply(this,arguments);};
 // 頭目棋子放大＋金光＋名牌
 const _duc=drawUnitCard;drawUnitCard=function(u,t){const e=u.ref;
  if(u.side==='e'&&e.boss&&e.hp>0){const cx=u.px+u.ox,cy=u.py+u.oy;ctx.save();ctx.translate(cx,cy);ctx.scale(1.28,1.28);ctx.translate(-cx,-cy);
   ctx.shadowColor='rgba(255,200,70,'+(.55+.3*Math.sin(t*3))+')';ctx.shadowBlur=24;_duc.apply(this,arguments);ctx.restore();
   const nm=bossName(e);ctx.font=`900 15px ${FONT}`;const w=ctx.measureText(nm).width+22;rr(ctx,cx-w/2,cy-CS*.64-16,w,24,6);ctx.fillStyle='rgba(60,10,10,.9)';ctx.fill();ctx.strokeStyle='#ffc040';ctx.lineWidth=2;ctx.stroke();txt(nm,cx,cy-CS*.64-4,15,'#ffe9b0','center',900);return;}
  if(u.side==='p'&&e.hp>0&&(e.def&&(e.def.lampMain||e.def.main))){const cx=u.px+u.ox,cy=u.py+u.oy;ctx.save();ctx.shadowColor='rgba(255,210,90,'+(.45+.25*Math.sin(t*3))+')';ctx.shadowBlur=14;_duc.apply(this,arguments);ctx.restore();return;}
  return _duc.apply(this,arguments);};
 // 頭目登場切入
 const _ti=tacInit;tacInit=function(){const r=_ti.apply(this,arguments);try{const b=B.ens.find(x=>x.boss);if(b){G.bossCut={t:0,e:b};}}catch(e){}return r;};
 const _td=tacDraw;tacDraw=function(){const r=_td.apply(this,arguments);const c=G.bossCut;if(c){c.t+=1/60;const k=c.t,L=1.9;if(k>L){G.bossCut=null;}else{
   const a=k<.25?k/.25:k>L-.35?(L-k)/.35:1,im=enemyArt(c.e);ctx.save();ctx.globalAlpha=Math.max(0,a);
   ctx.fillStyle='rgba(8,4,14,.78)';ctx.fillRect(0,H*.22,W,H*.42);ctx.fillStyle='#c8322a';ctx.fillRect(0,H*.22,W,4);ctx.fillRect(0,H*.64-4,W,4);
   if(im){const ph=H*.9,pw=ph*im.naturalWidth/im.naturalHeight,off=(1-Math.min(1,k/.35))*260;ctx.save();ctx.beginPath();ctx.rect(0,H*.1,W,H*.62);ctx.clip();ctx.drawImage(im,W*.58-pw/2+off,H*.06,pw,ph);ctx.restore();}
   const off2=(1-Math.min(1,k/.3))*-300;otxt('— 大妖 現身 —',W*.1+off2,H*.34,22,'#ffb0a0','#1a0408',5,'left');otxt(bossName(c.e),W*.1+off2,H*.46,58,'#fff0d0','#3a0a10',8,'left');
   ctx.restore();}}return r;};}

window.__TAC={get T(){return T;},tacOn};
}

