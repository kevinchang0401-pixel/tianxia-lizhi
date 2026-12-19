// ===== taiko_siege：攻城戰（城池圖、城門／城牆／櫓、攻城器械、火攻、一騎打、兵糧與士氣）=====
// 掛勾：包裝 abStart()，opt.siege 時改開本模組的攻城畫面（type:'tksiege'）；野戰照舊。
// 結果一律走 opt.onEnd(win,my,A)（謀反等）或 kassenEnd（一般攻城：征服、名聲、戰利品）。
// 對外：tkSiegeStart(opt)；SG 設定；A.auto 自動；tkSgDuelStart(A,我方部隊,敵方部隊,敵方挑戰?)。
const SG={TC:30,TR:20,CW:44,ptrs:new Map(),drag:null,pinch:null,up:null,lastUp:null};
// 地形：mv 移動成本（99＝不可通行），df 防禦倍率，fl 可燃
const SGT={g:{n:'草地',mv:1,df:1},d:{n:'道路',mv:1,df:1},f:{n:'樹林',mv:2,df:1.2,fl:1},h:{n:'丘陵',mv:2,df:1.3},m:{n:'水',mv:99,df:1},b:{n:'橋',mv:1,df:1},
 y:{n:'城內',mv:1,df:1.1},r:{n:'瓦礫',mv:2,df:1.1},a:{n:'焦土',mv:1,df:1},W:{n:'城牆',mv:99,df:1},G:{n:'城門',mv:99,df:1},T:{n:'櫓',mv:99,df:1},
 H:{n:'屋舍',mv:1,df:1.25,fl:1},S:{n:'糧倉',mv:1,df:1.2,fl:1},K:{n:'本丸',mv:1,df:1.5}};
// 攻城器械：vs＝對各種建物的傷害，u＝對部隊的傷害倍率
const SG_ENG=[
 {n:'衝車',ic:'衝',mv:3,rg:1,atk:40,df:72,vs:{G:7,W:2,T:2},u:.35,d:'撞門專用，對城門傷害極大'},
 {n:'井闌',ic:'闌',mv:2,rg:3,atk:72,df:55,vs:{G:1,T:2},u:1,d:'高臺射擊，越牆無掩護'},
 {n:'投石',ic:'石',mv:2,rg:5,min:2,atk:60,df:40,vs:{G:4,W:5,T:5,H:4,S:4},u:.6,d:'拋石：擊毀城牆、櫓與屋舍'}];
const SGP={
 '戰國':{y:'#7c7465',y2:'#857d6c',wF:'#77746c',wL:'#5c5a54',wT:'#9b978d',pl:'#ebe4d2',rf:'#2b3038',rh:'#59616c',wd:'#4a2f1e',ac:'#d8b04a',T:'櫓',K:'天守',W:'石垣',G:'城門'},
 '三國':{y:'#7e6a4c',y2:'#887254',wF:'#8c6a48',wL:'#6c5034',wT:'#b89c74',pl:'#d0b48a',rf:'#38463f',rh:'#5f7064',wd:'#5a2a1a',ac:'#c8323c',T:'城樓',K:'本陣',W:'城牆',G:'城門'},
 '燈守':{y:'#47443a',y2:'#504c40',wF:'#5c4029',wL:'#3e2a1a',wT:'#4a3424',pl:'#d8cdb4',rf:'#2a2230',rh:'#55436a',wd:'#3a261a',ac:'#e05a3a',T:'燈樓',K:'神殿',W:'木柵',G:'鳥居門'}};
const SG_WEA=['晴','陰','雨','強風'],SG_WIND=[[1,0,'西'],[0,1,'北'],[-1,0,'東'],[0,-1,'南']];
function tkSgSleep(ms){return new Promise(r=>setTimeout(r,ms/(G.bspd||1)));}
function tkSgRng(s){let x=(Math.abs(s|0)%233279)+17;return()=>{x=(x*9301+49297)%233280;return x/233280;};}
function tkSgK(c,r){return c+'_'+r;}
// ---- 城池地圖 ----
function tkSgBuild(A){const TC=SG.TC,TR=SG.TR,R=tkSgRng((A.k||0)*131+(A.style==='三國'?7:A.style==='燈守'?19:3)),M=[],st=A.style;
 for(let r=0;r<TR;r++){M.push([]);for(let c=0;c<TC;c++)M[r].push('g');}
 const put=(c,r,t)=>{if(c>=0&&r>=0&&c<TC&&r<TR)M[r][c]=t;};
 for(let i=0;i<10;i++){const c=Math.floor(R()*10),r=Math.floor(R()*TR),t=A.ter==='山地'?(R()<.5?'h':'f'):(R()<.7?'f':'h');for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(R()<.6)put(c+a,r+b,t);}
 for(let r=0;r<TR;r++){put(29,r,R()<.6?'f':'h');if(R()<.5)put(28,r,'f');}
 for(let c=0;c<12;c++)put(c,10,'d');
 const X0=12,X1=27,Y0=2,Y1=17;A.box=[X0,X1,Y0,Y1];
 for(let c=X0-1;c<=X1+1;c++){put(c,Y0-1,'g');put(c,Y1+1,'g');}for(let r=0;r<TR;r++){put(X0-1,r,'g');}
 for(let r=Y0;r<=Y1;r++)for(let c=X0;c<=X1;c++)put(c,r,(r===Y0||r===Y1||c===X0||c===X1)?'W':'y');
 const hp={},wallHp=st==='燈守'?10:st==='三國'?20:18,gates=[];
 const gate=(c,r,h,nm)=>{put(c,r,'G');hp[tkSgK(c,r)]=h;gates.push({c,r,nm});};
 // 西面：戰國＝水堀＋兩座城門；三國＝甕城；燈守＝兩座鳥居門
 if(st==='三國'){gate(12,10,12,'正門');for(let r=7;r<=13;r++)put(9,r,'W');for(let c=9;c<=11;c++){put(c,7,'W');put(c,13,'W');}for(let r=8;r<=12;r++){put(10,r,'y');put(11,r,'y');}gate(9,10,9,'甕城門');put(9,7,'T');put(9,13,'T');for(let c=0;c<9;c++)put(c,10,'d');}
 else{gate(12,6,10,'西一門');gate(12,13,10,'西二門');for(let c=0;c<12;c++){put(c,10,M[10][c]==='d'&&c<10?'d':M[10][c]);}for(let c=0;c<=11;c++)put(c,6,c>7?'d':M[6][c]);for(let c=8;c<=11;c++)put(c,13,'d');for(let r=6;r<=13;r++)put(8,r,'d');
  if(st==='戰國'){for(let r=1;r<=18;r++)put(11,r,'m');put(11,6,'b');put(11,13,'b');}}
 gate(19,2,10,'北門');gate(19,17,10,'南門');
 // 本丸（內郭）
 for(let r=6;r<=13;r++)for(let c=21;c<=26;c++)put(c,r,(r===6||r===13||c===21)?'W':'y');gate(21,10,13,'內門');
 for(const[c,r]of[[24,9],[25,9],[24,10],[25,10]])put(c,r,'K');
 for(const[c,r]of[[12,2],[27,2],[12,17],[27,17],[16,2],[23,2],[16,17],[23,17],[21,6],[21,13],[27,9]])put(c,r,'T');
 if(st!=='三國'){put(12,10,'T');}else{put(12,4,'T');put(12,15,'T');}
 // 屋舍、糧倉、樹
 put(23,4,'S');put(24,4,'S');
 const rowsBad=new Set([6,10,13]);let n=0,guard=0;while(n<11&&guard++<200){const c=14+Math.floor(R()*6),r=3+Math.floor(R()*14);if(rowsBad.has(r)||M[r][c]!=='y'||c===19)continue;put(c,r,'H');n++;}
 for(let i=0;i<4;i++){const c=22+Math.floor(R()*4),r=7+Math.floor(R()*6);if(M[r][c]==='y'&&r!==10)put(c,r,'f');}
 if(st==='燈守'){put(16,14,'m');put(17,14,'m');put(16,15,'m');}
 for(let r=0;r<TR;r++)for(let c=0;c<TC;c++){const t=M[r][c];if(t==='W')hp[tkSgK(c,r)]=wallHp;else if(t==='T')hp[tkSgK(c,r)]=st==='燈守'?8:10;else if(t==='H')hp[tkSgK(c,r)]=6;else if(t==='S')hp[tkSgK(c,r)]=8;}
 const IN=[];for(let r=0;r<TR;r++){IN.push([]);for(let c=0;c<TC;c++)IN[r].push((c>X0&&c<X1&&r>Y0&&r<Y1)||(st==='三國'&&c>=10&&c<=11&&r>=8&&r<=12));}
 A.M=M;A.hp=hp;A.hp0=Object.assign({},hp);A.IN=IN;A.gates=gates;}
function tkSgFlam(A,ch){return ch==='f'||ch==='H'||ch==='S'||ch==='G'||ch==='T'||(ch==='W'&&A.style==='燈守');}
// ---- 部隊與武將 ----
function tkSgS(u){if(u.eng!=null){const E=SG_ENG[u.eng];return{nm:E.n,ic:E.ic,atk:E.atk,df:E.df,mv:E.mv,rg:E.rg,min:E.min||0};}const U=UNITS[u.t];return{nm:U[0],ic:ABICON[u.t],atk:U[1],df:U[2],mv:Math.min(6,U[3]),rg:U[4],min:0};}
function tkSgTeams(arr,side,maxU){const tot=arr.reduce((a,v)=>a+v,0),cap=Math.max(4,Math.ceil(tot/maxU)),U=[];arr.forEach((c,t)=>{while(c>0.2){const take=Math.round(Math.min(c,cap)*10)/10;U.push({side,t,n:take,n0:take,mor:side==='e'?85:80});c-=take;}});U.sort((a,b)=>b.n-a.n);return U;}
function tkSgOurCmd(h){const pp=(typeof PP!=='undefined')?PP.find(p=>p.n===h.name):null;let st={};try{st=heroStats(h);}catch(e){}
 const wu=pp?pp.a[1]:Math.max(40,Math.min(98,Math.round(48+(st.atk||20)*.85+(h.lv||1)))),zhi=pp?pp.a[2]:Math.max(35,Math.min(98,Math.round(45+(st.mag||10)*1.4+(h.lv||1)))),tong=pp?pp.a[0]:Math.min(95,60+(h.lv||1));
 return{name:h.name,wu,zhi,tong,ref:h};}
function tkSgEnemyCmds(A,n){const K=kuniInit(),k=A.k!=null?K[A.k]:null,kn=k?k.n:'',grp=A.style==='三國'||(A.style==='燈守'&&k&&k.land==='cn')?'sg':'sk';
 const mine=new Set((G.party||[]).map(h=>h.name)),sc=p=>{try{return PSCORE(p);}catch(e){return 0;}};
 const pool=(typeof PP!=='undefined'?PP:[]).filter(p=>p.g===grp&&p.a&&!mine.has(p.n)),out=[],add=p=>{if(p&&!out.includes(p)&&out.length<n)out.push(p);};
 TK_PEOPLE.filter(p=>p.at===kn).forEach(p=>add(pool.find(q=>q.n===p.n)));pool.filter(p=>p.k===kn).sort((a,b)=>sc(b)-sc(a)).forEach(add);
 const top=pool.slice().sort((a,b)=>sc(b)-sc(a)).slice(0,140);let s=((A.k||0)*2654435761)>>>0,g=0;while(out.length<n&&top.length&&g++<500){s=(s*1103515245+12345)>>>0;add(top[(s>>>8)%top.length]);}
 out.sort((a,b)=>sc(b)-sc(a));
 const L=out.map(p=>{let ref=null;try{const d=PDEF['p_'+p.n];if(d)ref=makeHero(d,20);}catch(e){}return{name:p.n,wu:p.a[1],zhi:p.a[2],tong:p.a[0],ref,clan:p.c};});
 if(A.style==='燈守'){L.unshift({name:(A.F&&A.F.lord)||'黑月骸王',wu:92,zhi:84,tong:90,ref:null,art:'boss_eclipse',yokai:1});L.length=Math.min(L.length,n);}
 return L;}
function tkSgArmies(A,enArr){const my=tkSgTeams(G.army,'p',7),en=tkSgTeams(enArr,'e',8),free=(c,r)=>SGT[A.M[r][c]].mv<99&&!tkSgAt(A,c,r);
 A.my=[];A.en=[];
 const party=(G.party||[]).filter(Boolean),pc=party.map(tkSgOurCmd);my.forEach((u,i)=>{if(pc[i]){u.cm=pc[i];if(i===0)u.main=1;}});
 if(!pc.length&&my[0]){my[0].cm={name:'燈守後裔',wu:70,zhi:60,tong:65,ref:null};my[0].main=1;}
 const ec=tkSgEnemyCmds(A,Math.min(4,en.length));en.forEach((u,i)=>{if(ec[i]){u.cm=ec[i];if(i===0)u.lord=1;}});
 const slots=[];for(let c=1;c<=6;c++)for(let r=3;r<=16;r++)slots.push([c,r]);slots.sort((a,b)=>Math.hypot(a[0]-3,(a[1]-10)*1.4)-Math.hypot(b[0]-3,(b[1]-10)*1.4));
 for(const u of my){const p=slots.find(q=>free(q[0],q[1]));if(!p)break;u.c=p[0];u.r=p[1];A.my.push(u);}
 for(let i=0;i<3;i++){const e={side:'p',eng:i,t:-1,n:2,n0:2,mor:80};const p=slots.find(q=>q[0]>=3&&free(q[0],q[1]))||slots.find(q=>free(q[0],q[1]));if(p){e.c=p[0];e.r=p[1];A.my.push(e);}}
 const pref=A.style==='三國'?[[24,10],[13,10],[10,10],[11,9],[13,8],[13,12],[22,10],[19,4],[19,15]]:[[24,10],[13,6],[13,13],[13,10],[14,8],[14,11],[22,10],[19,4],[19,15]];
 const rest=[];for(let r=0;r<SG.TR;r++)for(let c=0;c<SG.TC;c++)if(A.IN[r][c])rest.push([c,r]);rest.sort((a,b)=>a[0]-b[0]+Math.abs(a[1]-10)*.3-Math.abs(b[1]-10)*.3);
 for(const u of en){let p=pref.find(q=>free(q[0],q[1]));if(u.lord&&free(24,10))p=[24,10];if(!p)p=rest.find(q=>free(q[0],q[1]));if(!p)break;u.c=p[0];u.r=p[1];A.en.push(u);}
 A.my.forEach((u,i)=>{u.id='p'+i;u.face=1;});A.en.forEach((u,i)=>{u.id='e'+i;u.face=-1;});}
function tkSgAt(A,c,r){return (A.my||[]).concat(A.en||[]).find(u=>u.n>0&&u.c===c&&u.r===r);}
function tkSgAlive(L){return L.filter(u=>u.n>0);}
function tkSgAvgMor(L){const a=tkSgAlive(L).filter(u=>u.eng==null);return a.length?a.reduce((s,u)=>s+Math.max(0,u.mor),0)/a.length:0;}
function tkSgMor(A,side,v){for(const u of (side==='p'?A.my:A.en))if(u.n>0)u.mor=Math.max(0,Math.min(100,u.mor+v));}
function tkSgLog(A,s){A.log.push(s);if(A.log.length>60)A.log.splice(0,20);}
function tkSgFx(A,c,r,t,col){A.fx.push({c,r,t:performance.now(),txt:t,col:col||'#fff'});}
// ---- 天候 ----
function tkSgWeather(A,first){const snow=A.ter==='雪國';const w=Math.random();A.wea=w<.42?'晴':w<.66?'陰':w<.84?(snow?'雪':'雨'):'強風';if(first||Math.random()<.35)A.wind=Math.floor(Math.random()*4);A.rain=A.wea==='雨';}
// ---- 開始 ----
function tkSiegeStart(opt){armyInit();try{frInit();}catch(e){}const K=kuniInit(),k=opt.k!=null?K[opt.k]:null,f=opt.f!=null?opt.f:(opt.k!=null?Math.max(1,kuniOwner(opt.k)):1),F=FACTIONS[f]||FACTIONS[1];
 const style=opt.style||(f===5?'燈守':(k&&k.land==='cn')?'三國':'戰國');
 const A={type:'tksiege',siege:true,kind:'siege',k:opt.k,f,F,style,ter:(k&&k.ter)||opt.ter||'平原',title:opt.title||(k?`${k.n}・${k.castle}`:'攻城戰'),back:opt.back||null,onEnd:opt.onEnd,opt,
  log:[],fx:[],shots:[],fire:{},day:1,turn:1,phase:'p',sel:null,mv:null,busy:false,done:0,dueled:{},cap:[],auto:!!G.autoB,duel:null,keepTaken:false,t0:performance.now()};
 tkSgBuild(A);tkSgArmies(A,opt.en||enemyArmy(opt.k||0));tkSgWeather(A,true);
 A.sup=12+Math.min(6,Math.floor(armyTotal()/600));A.sup0=A.sup;A.esup=18+Math.floor(Math.random()*6);A.esup0=A.esup;
 const lord=A.en.find(u=>u.lord);tkSgLog(A,`第 1 日　${A.title} 攻城開始！守將 ${lord&&lord.cm?lord.cm.name:'不明'}。`);
 tkSgLog(A,`勝利：攻入${SGP[style].K}、擊破城主、或守軍糧盡／士氣崩潰。我軍兵糧 ${A.sup} 日，耗盡即敗。`);
 A.cam=null;G.overlay=A;try{SFX.boom&&SFX.boom();}catch(e){}return A;}
// ---- 鏡頭（拖曳平移、雙指／滾輪縮放、小地圖）----
function tkSgView(){const PW=Math.round(Math.min(380,Math.max(320,W*.27)));return{x:8,y:8,w:W-PW-24,h:H-16,PW,PX:W-PW-8};}
function tkSgCamFix(A){const V=tkSgView(),CW=SG.CW,mw=SG.TC*CW,mh=SG.TR*CW;if(!A.cam){const s=Math.min(V.w/mw,V.h/mh);A.cam={s,x:0,y:0};}const c=A.cam;c.s=Math.max(Math.min(V.w/mw,V.h/mh)*.98,Math.min(1.8,c.s));
 const fw=mw*c.s,fh=mh*c.s;c.x=fw<=V.w?(V.w-fw)/2:Math.max(V.w-fw,Math.min(0,c.x));c.y=fh<=V.h?(V.h-fh)/2:Math.max(V.h-fh,Math.min(0,c.y));}
function tkSgZoom(A,ns,px,py){const V=tkSgView(),c=A.cam;const wx=(px-V.x-c.x)/c.s,wy=(py-V.y-c.y)/c.s;c.s=ns;tkSgCamFix(A);c.x=px-V.x-wx*c.s;c.y=py-V.y-wy*c.s;tkSgCamFix(A);}
function tkSgToTile(A,px,py){const V=tkSgView(),c=A.cam;return[Math.floor((px-V.x-c.x)/c.s/SG.CW),Math.floor((py-V.y-c.y)/c.s/SG.CW)];}
function tkSgScr(A,wx,wy){const V=tkSgView(),c=A.cam;return[V.x+c.x+wx*c.s,V.y+c.y+wy*c.s];}
function tkSgCenter(A,c,r){const V=tkSgView(),cm=A.cam;cm.x=V.w/2-(c+.5)*SG.CW*cm.s;cm.y=V.h/2-(r+.5)*SG.CW*cm.s;tkSgCamFix(A);}
function tkSgActive(){const A=G.overlay;return A&&A.type==='tksiege'&&G.scene==='field'?A:null;}
window.addEventListener('pointerdown',e=>{try{const A=tkSgActive();if(!A||A.duel||!A.cam)return;const p=toLogic(e),V=tkSgView();if(p.x<V.x||p.x>V.x+V.w||p.y<V.y||p.y>V.y+V.h)return;
 SG.ptrs.set(e.pointerId,{x:p.x,y:p.y});if(SG.ptrs.size===1)SG.drag={id:e.pointerId,sx:p.x,sy:p.y,cx:A.cam.x,cy:A.cam.y,moved:false};
 else if(SG.ptrs.size===2){const[a,b]=[...SG.ptrs.values()];SG.pinch={d:Math.max(20,Math.hypot(a.x-b.x,a.y-b.y)),s:A.cam.s};if(SG.drag)SG.drag.moved=true;}}catch(err){console.error('TKSG pd '+err.message);}},true);
window.addEventListener('pointermove',e=>{try{const A=tkSgActive();if(!A||!SG.ptrs.has(e.pointerId))return;const p=toLogic(e);SG.ptrs.set(e.pointerId,{x:p.x,y:p.y});
 if(SG.pinch&&SG.ptrs.size>=2){const[a,b]=[...SG.ptrs.values()];tkSgZoom(A,SG.pinch.s*Math.hypot(a.x-b.x,a.y-b.y)/SG.pinch.d,(a.x+b.x)/2,(a.y+b.y)/2);return;}
 const d=SG.drag;if(d&&d.id===e.pointerId){if(Math.hypot(p.x-d.sx,p.y-d.sy)>12)d.moved=true;if(d.moved){A.cam.x=d.cx+p.x-d.sx;A.cam.y=d.cy+p.y-d.sy;tkSgCamFix(A);}}}catch(err){console.error('TKSG pm '+err.message);}},true);
function tkSgPtrEnd(e){try{const A=tkSgActive();if(!A)return;const p=toLogic(e);SG.lastUp={x:p.x,y:p.y};if(SG.ptrs.has(e.pointerId)){SG.up={x:p.x,y:p.y,moved:!!(SG.drag&&SG.drag.moved)||!!SG.pinch};SG.ptrs.delete(e.pointerId);}
 if(!SG.ptrs.size){SG.drag=null;SG.pinch=null;}}catch(err){console.error('TKSG pu '+err.message);}}
window.addEventListener('pointerup',tkSgPtrEnd,true);window.addEventListener('pointercancel',e=>{SG.ptrs.delete(e.pointerId);if(!SG.ptrs.size){SG.drag=null;SG.pinch=null;}SG.up={x:0,y:0,moved:true};},true);
window.addEventListener('wheel',e=>{try{const A=tkSgActive();if(!A||A.duel||!A.cam)return;e.preventDefault();const p=toLogic(e);tkSgZoom(A,A.cam.s*(e.deltaY<0?1.15:1/1.15),p.x,p.y);}catch(err){}},{passive:false});
// ---- 移動範圍與目標 ----
function tkSgCost(A,u,c,r){const ch=A.M[r][c],T=SGT[ch];if(!T||T.mv>=99)return 99;if(u.side==='e'&&!A.IN[r][c])return 99;
 if(u.eng!=null)return (ch==='f'||ch==='h'||ch==='r')?3:1;let k=T.mv;if(u.t===1&&(ch==='h'||ch==='f'||ch==='r'))k+=1;return k;}
function tkSgReach(A,u){const TC=SG.TC,res=new Map(),st=[[u.c,u.r,0]];res.set(u.r*TC+u.c,0);const mv=u.lord?0:tkSgS(u).mv;
 while(st.length){const[c,r,d]=st.shift();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dx,nr=r+dy;if(nc<0||nr<0||nc>=TC||nr>=SG.TR)continue;const nd=d+tkSgCost(A,u,nc,nr);if(nd>mv)continue;
  const o=tkSgAt(A,nc,nr);if(o&&o.side!==u.side)continue;const k=nr*TC+nc;if(res.has(k)&&res.get(k)<=nd)continue;res.set(k,nd);st.push([nc,nr,nd]);}}
 for(const k of [...res.keys()]){const c=k%TC,r=Math.floor(k/TC);const o=tkSgAt(A,c,r);if(o&&o!==u)res.delete(k);}return res;}
function tkSgSDmg(a,ch,dist){if(a.eng!=null){const v=SG_ENG[a.eng].vs[ch]||0;return v?Math.max(1,Math.round(v*(.55+.45*a.n/a.n0))):0;}
 const base=Math.max(1,Math.round(a.n*tkSgS(a).atk/110));if(ch==='G')return Math.max(1,Math.round(base*(dist>1?.45:1)));if(ch==='T')return Math.max(1,Math.round(base*(dist>1?.3:.55)));return 0;}
function tkSgTargets(A,u,c,r){const S=tkSgS(u),out=[],foes=u.side==='p'?A.en:A.my;for(const e of foes){if(e.n<=0)continue;const d=Math.abs(e.c-c)+Math.abs(e.r-r);if(d<=S.rg&&d>=Math.max(1,S.min)&&!(u.eng===0))out.push({k:'u',u:e,c:e.c,r:e.r});}
 if(u.side==='p')for(const key in A.hp){if(A.hp[key]<=0)continue;const[gc,gr]=key.split('_').map(Number),ch=A.M[gr][gc],d=Math.abs(gc-c)+Math.abs(gr-r);if(d<1||d>S.rg||d<S.min)continue;if(tkSgSDmg(u,ch,d)>0)out.push({k:'s',ch,c:gc,r:gr});}
 return out;}
function tkSgCanFire(u){return !u.acted&&(u.eng===1||u.eng===2||(u.eng==null&&[2,3,5].includes(u.t)));}
function tkSgFireTargets(A,u){const S=tkSgS(u),out=[];for(let r=0;r<SG.TR;r++)for(let c=0;c<SG.TC;c++){const ch=A.M[r][c];if(!tkSgFlam(A,ch)||A.fire[tkSgK(c,r)])continue;if(!A.IN[r][c]&&ch!=='G'&&ch!=='T'&&ch!=='W')continue;const d=Math.abs(c-u.c)+Math.abs(r-u.r);if(d>=2&&d<=Math.max(2,S.rg+1))out.push({c,r});}return out;}
function tkSgDuelFoe(A,u){if(!u||!u.cm||u.cm.wound||u.cm.cap||u.side!=='p'||u.eng!=null)return null;return A.en.find(e=>e.n>0&&e.cm&&!e.cm.wound&&!e.cm.cap&&!A.dueled[u.id+e.id]&&Math.abs(e.c-u.c)+Math.abs(e.r-u.r)===1)||null;}
// ---- 戰鬥結算 ----
function tkSgDmg(A,a,d){const SA=tkSgS(a),SD=tkSgS(d),ch=A.M[d.r][d.c],dist=Math.abs(d.c-a.c)+Math.abs(d.r-a.r);let note='';
 let atk=SA.atk*(.6+.4*Math.max(0,a.mor)/100)*(a.side==='p'?(typeof kLead==='function'?kLead():1):1)*(a.cm&&!a.cm.wound?1+(a.cm.tong-50)/300:a.cm&&a.cm.wound?.85:1);
 const df=SD.df*((SGT[ch]&&SGT[ch].df)||1)*(d.side==='e'&&A.IN[d.r][d.c]?1.12:1)*(d.cm&&!d.cm.cap?1+d.cm.tong/600:1);let m=a.n*atk/(atk+df)*.55*(.9+Math.random()*.2);
 if(a.eng!=null)m*=SG_ENG[a.eng].u;
 if(a.eng==null&&d.eng==null){if(UBEAT[a.t].includes(d.t)){m*=1.35;note='克制';}else if(UBEAT[d.t].includes(a.t)){m*=.8;note='被克';}}
 if(d.eng!=null&&dist===1)m*=1.3;
 if(dist>1&&d.side==='e'&&A.IN[d.r][d.c]&&!A.IN[a.r][a.c]&&a.eng!==1){m*=.6;note=(note+' 城壁掩護').trim();}
 if(a.t===3&&(A.wea==='雨'||A.wea==='雪'))m*=.5;
 if(dist===1){const dx=d.c-a.c,dy=d.r-a.r,mates=a.side==='p'?A.my:A.en;if(mates.some(x=>x!==a&&x.n>0&&x.c===d.c+dx&&x.r===d.r+dy)){m*=1.25;note=(note+' 夾擊').trim();}}
 return{m,note};}
function tkSgSlide(u,c,r,ms){return new Promise(res=>{const sx=u.c,sy=u.r,st=performance.now();ms/=(G.bspd||1);u.c=c;u.r=r;const f=()=>{const k=Math.min(1,(performance.now()-st)/ms);u.ox=(sx-c)*(1-k);u.oy=(sy-r)*(1-k);if(k<1)requestAnimationFrame(f);else{u.ox=0;u.oy=0;res();}};f();setTimeout(()=>{u.ox=0;u.oy=0;res();},ms+400);});}
function tkSgShot(A,a,c,r,kind){A.shots.push({x1:a.c,y1:a.r,x2:c,y2:r,t:performance.now(),kind});}
function tkSgBreak(A,c,r){const ch=A.M[r][c],key=tkSgK(c,r),P=SGP[A.style];delete A.hp[key];delete A.fire[key];
 if(ch==='G'){A.M[r][c]='r';const g=A.gates.find(q=>q.c===c&&q.r===r);tkSgLog(A,`${g?g.nm:P.G}被攻破！守軍動搖。`);tkSgMor(A,'e',-8);tkSgMor(A,'p',6);try{toast(`${g?g.nm:P.G}被攻破！`,1600);SFX.lvl();}catch(e){}}
 else if(ch==='W'){A.M[r][c]='r';tkSgLog(A,`${P.W}崩塌，打開缺口！`);tkSgMor(A,'e',-5);}
 else if(ch==='T'){A.M[r][c]='r';tkSgLog(A,`${P.T}倒塌！`);tkSgMor(A,'e',-4);}
 else if(ch==='H'){A.M[r][c]='a';}
 else if(ch==='S'){A.M[r][c]='a';A.esup=Math.max(0,A.esup-6);tkSgMor(A,'e',-8);tkSgLog(A,`糧倉焚毀！城內存糧剩 ${A.esup} 日。`);}
 tkSgFx(A,c,r,'崩壞','#ffb060');}
async function tkSgAttack(A,a,t){const S=tkSgS(a),dist=Math.abs(t.c-a.c)+Math.abs(t.r-a.r);a.face=Math.sign(t.c-a.c)||a.face;a.atkT=performance.now();
 if(dist>1)tkSgShot(A,a,t.c,t.r,a.eng===2?'stone':'arrow');
 if(t.k==='s'){const key=tkSgK(t.c,t.r);const dmg=tkSgSDmg(a,t.ch,dist);A.hp[key]=(A.hp[key]||0)-dmg;tkSgFx(A,t.c,t.r,'-'+dmg,'#ffd080');try{SFX.hit();}catch(e){}
  tkSgLog(A,`${a.cm?a.cm.name+'隊':S.nm}攻擊${t.ch==='G'?'城門':SGT[t.ch].n}（耐久 ${Math.max(0,A.hp[key])}）`);if(A.hp[key]<=0)tkSgBreak(A,t.c,t.r);await tkSgSleep(220);return;}
 const d=t.u,o=tkSgDmg(A,a,d);d.n=Math.max(0,d.n-o.m);d.mor-=100*o.m/Math.max(.5,d.n0)*(d.side==='e'&&A.IN[d.r][d.c]?.6:.8)+(/夾擊/.test(o.note)?8:0);d.hitT=performance.now();
 tkSgFx(A,d.c,d.r,'-'+Math.max(1,Math.round(o.m*100))+(o.note?' '+o.note:''),o.note.includes('克制')?'#ffd060':'#ffffff');try{SFX.slash?SFX.slash():SFX.hit();}catch(e){}
 tkSgLog(A,`${a.cm?a.cm.name+'隊':S.nm}攻擊${d.cm?d.cm.name+'隊':tkSgS(d).nm}：損 ${Math.round(o.m*100)} 兵${o.note?'（'+o.note+'）':''}`);
 await tkSgSleep(260);
 if(d.n<=0.2||d.mor<=0)tkSgRout(A,d);
 else if(dist===1&&tkSgS(d).rg>=1&&d.eng!==0&&a.eng==null&&tkSgS(a).rg===1){const o2=tkSgDmg(A,d,a),m2=o2.m*.5;a.n=Math.max(0,a.n-m2);a.mor-=100*m2/Math.max(.5,a.n0)*.6;tkSgFx(A,a.c,a.r,'反擊 -'+Math.round(m2*100),'#ffb0a0');if(a.n<=0.2||a.mor<=0)tkSgRout(A,a);}}
function tkSgRout(A,u){u.n=0;u.gone=1;const nm=u.cm?u.cm.name+'隊':tkSgS(u).nm;tkSgFx(A,u.c,u.r,u.lord?'城主敗走！':u.main?'主將敗退！':'潰散','#ff9090');tkSgLog(A,`${nm}潰散${u.lord?'，城主敗走':''}`);
 if(u.cm&&u.side==='e')tkSgMor(A,'e',u.lord?-30:-10);if(u.cm&&u.side==='p')tkSgMor(A,'p',u.main?-25:-8);}
// ---- 勝敗判定 ----
function tkSgCheck(A){const ourT=A.my.filter(u=>u.n>0&&u.eng==null),en=tkSgAlive(A.en),lord=A.en.find(u=>u.lord),main=A.my.find(u=>u.main);
 if(A.keepTaken)return[1,`攻入${SGP[A.style].K}，${A.title}陷落！`];
 if(lord&&(lord.n<=0||(lord.cm&&lord.cm.cap)))return[1,lord.cm&&lord.cm.cap?`生擒城主 ${lord.cm.name}，守軍開城投降！`:'城主敗走，守軍四散！'];
 if(!en.length)return[1,'守軍全滅，城池攻陷！'];
 if(tkSgAvgMor(A.en)<20)return[1,'守軍士氣崩潰，開城投降！'];
 if(A.esup<=0)return[1,'城中糧盡，守軍開城投降！'];
 if(main&&main.n<=0)return[2,'主將敗退，全軍撤退……'];
 if(!ourT.length)return[2,'我軍潰散，撤退回國……'];
 if(A.sup<=0)return[2,'兵糧耗盡，被迫撤軍……'];
 if(tkSgAvgMor(A.my)<12)return[2,'我軍士氣崩潰，撤退……'];
 return null;}
function tkSgFinish(A,res,why){if(A.done)return;A.done=res;A.why=why||'';A.busy=false;A.sel=null;A.mv=null;
 const arr=[0,0,0,0,0,0];for(const u of A.my){if(u.eng!=null)continue;arr[u.t]+=u.n>0?u.n:(u.gone?u.n0*.35:0);}const my=arr.map(v=>Math.round(v*10)/10);
 let res2=[];try{if(A.onEnd)res2=A.onEnd(res===1,my,A)||[];else{const o={k:A.k,f:A.f,my,log:[],done:0};kassenEnd(o,res===1,false);res2=(o.res||[]).slice();if(res!==1)res2[0]=why||res2[0];}}catch(e){console.error('TKSG end '+e.message);}
 const caps=A.en.filter(u=>u.cm&&u.cm.cap).map(u=>u.cm.name);A.res=[why].concat(res2.filter(s=>s&&s!==why));if(caps.length)A.res.push('俘虜敵將：'+caps.join('、'));
 A.res.push(`歷時 ${A.day} 日`);try{res===1?SFX.lvl():SFX.no();}catch(e){}
 try{if(res===1&&typeof addFame==='function'&&caps.length)addFame(caps.length*5);}catch(e){}}
// ---- 玩家操作 ----
function tkSgPrep(A,u){const reach=u.moved?new Map():tkSgReach(A,u);reach.delete(u.r*SG.TC+u.c);A.mv={reach,tg:tkSgTargets(A,u,u.c,u.r)};}
function tkSgClick(A,c,r){if(A.busy||A.done||A.phase!=='p'||A.duel||c<0||r<0||c>=SG.TC||r>=SG.TR)return;const u=tkSgAt(A,c,r);
 if(A.fireMode&&A.sel){const ok=(A.fireT||[]).some(t=>t.c===c&&t.r===r);A.fireMode=false;if(ok){tkSgDoFire(A,A.sel,c,r);return;}}
 if(A.sel&&A.sel.side==='p'&&A.mv&&!A.sel.acted){const tg=A.mv.tg.find(t=>t.c===c&&t.r===r);if(tg){tkSgDo(A,A.sel,null,tg);return;}if(A.mv.reach.has(r*SG.TC+c)&&!u&&!A.sel.moved){tkSgDo(A,A.sel,{c,r},null);return;}}
 if(u){A.sel=u;A.mv=null;A.selT=null;if(u.side==='p'&&!u.acted)tkSgPrep(A,u);try{SFX.sel();}catch(e){}}else{A.sel=null;A.mv=null;A.selT={c,r};}}
async function tkSgDo(A,u,mv,tg){A.busy=true;try{if(mv){u.face=Math.sign(mv.c-u.c)||u.face;await tkSgSlide(u,mv.c,mv.r,200);u.moved=true;try{SFX.sel();}catch(e){}
   if(A.M[mv.r][mv.c]==='K'){A.keepTaken=true;}tkSgPrep(A,u);if(!A.mv.tg.length&&!tkSgCanFire(u)&&!tkSgDuelFoe(A,u)){u.acted=true;A.sel=null;A.mv=null;}else if(tkSgDuelFoe(A,u))toast('可與敵將一騎打！',1400);}
  if(tg){await tkSgAttack(A,u,tg);u.acted=true;A.sel=null;A.mv=null;}
  const ch=tkSgCheck(A);if(ch){A.busy=false;tkSgFinish(A,ch[0],ch[1]);return;}
  if(A.my.every(x=>x.n<=0||x.acted)){A.busy=false;tkSgEnemyPhase(A);return;}}catch(e){console.error('TKSG do '+e.message);}A.busy=false;}
async function tkSgDoFire(A,u,c,r,inAuto){A.busy=true;try{const zhi=u.cm?u.cm.zhi:55;let p=.42+zhi/260+(A.wea==='強風'?.12:0)-(A.wea==='雨'||A.wea==='雪'?.35:0)+(A.wea==='晴'?.06:0);
  tkSgShot(A,u,c,r,'fire');u.face=Math.sign(c-u.c)||u.face;u.atkT=performance.now();await tkSgSleep(300);
  if(Math.random()<p){A.fire[tkSgK(c,r)]=3;tkSgFx(A,c,r,'起火！','#ff8040');tkSgLog(A,`${u.cm?u.cm.name+'隊':tkSgS(u).nm}火攻成功，${SGT[A.M[r][c]].n}起火！`);}
  else{tkSgFx(A,c,r,'未燃','#c0c0c0');tkSgLog(A,'火攻失敗'+(A.wea==='雨'?'（雨天難以點燃）':''));}
  u.acted=true;A.sel=null;A.mv=null;if(inAuto)return;const ch=tkSgCheck(A);if(ch){A.busy=false;tkSgFinish(A,ch[0],ch[1]);return;}if(A.my.every(x=>x.n<=0||x.acted)){A.busy=false;tkSgEnemyPhase(A);return;}}catch(e){console.error('TKSG fire '+e.message);}if(!inAuto)A.busy=false;}
// ---- 一騎打 ----
function tkSgDuelStart(A,pu,eu,challenge){return new Promise(res=>{const mk=(u,side)=>({u,side,cm:u.cm,hp:100,ki:1,pose:'idle'});
  A.duel={P:mk(pu,'p'),E:mk(eu,'e'),round:1,max:5,stage:challenge&&!A.auto?'ask':'pick',t:performance.now(),hist:[],res,auto:A.auto,winner:null,txt:''};A.dueled[pu.id+eu.id]=1;A.sel=null;A.mv=null;try{SFX.boom&&SFX.boom();}catch(e){}});}
function tkSgDuelAI(d,me,op){const ok=me.ki>=2,r=Math.random();if(ok&&(op.ki<1.5||r<.38))return 'sp';const lastP=d.hist.length?d.hist[d.hist.length-1][0]:null;if(lastP==='atk'&&r<.55)return 'def';return r<.62?'atk':'def';}
function tkSgDuelPick(A,ch){const d=A.duel;if(!d||d.stage!=='pick')return;if(ch==='sp'&&d.P.ki<2)return;const ec=tkSgDuelAI(d,d.E,d.P);const P=d.P,E=d.E,pw=P.cm.wu,ew=E.cm.wu;
 const hit=(w,base,k)=>Math.round((base+w*k)*(.85+Math.random()*.3));let dp=0,de=0,tx='';
 if(ch===ec){if(ch==='atk'){de=hit(pw,8,.12);dp=hit(ew,8,.12);tx='刀鋒相交！';}else if(ch==='def'){tx='雙方蓄勢對峙';}else{de=hit(pw,16,.2);dp=hit(ew,16,.2);tx='必殺對撞！';}}
 else if(ch==='def'&&ec==='atk'){dp=hit(ew,1,.03);de=hit(pw,6,.1);tx='格擋反擊！';}
 else if(ch==='atk'&&ec==='def'){de=hit(pw,1,.03);dp=hit(ew,6,.1);tx='被對手格擋！';}
 else if(ch==='atk'&&ec==='sp'){de=hit(pw,12,.16);dp=hit(ew,4,.06);tx='搶攻打斷必殺！';}
 else if(ch==='sp'&&ec==='atk'){dp=hit(ew,12,.16);de=hit(pw,4,.06);tx='必殺被打斷！';}
 else if(ch==='sp'&&ec==='def'){de=hit(pw,22,.22);tx='破防一擊！';}
 else if(ch==='def'&&ec==='sp'){dp=hit(ew,22,.22);tx='守勢被擊破！';}
 P.ki=Math.min(3,P.ki-(ch==='sp'?2:0)+(ch==='def'?1.5:1));E.ki=Math.min(3,E.ki-(ec==='sp'?2:0)+(ec==='def'?1.5:1));
 P.hp=Math.max(0,P.hp-dp);E.hp=Math.max(0,E.hp-de);d.hist.push([ch,ec]);d.last={pc:ch,ec,dp,de,tx};d.txt=tx;d.stage='anim';d.t=performance.now();try{SFX.slash?SFX.slash():SFX.hit();}catch(e){}}
function tkSgDuelNext(A){const d=A.duel;if(d.P.hp<=0||d.E.hp<=0||d.round>=d.max){d.stage='end';d.ko=d.P.hp<=0||d.E.hp<=0;d.winner=d.P.hp===d.E.hp?null:(d.ko?(d.P.hp<=0?'e':'p'):(Math.abs(d.P.hp-d.E.hp)<10?null:(d.P.hp>d.E.hp?'p':'e')));
  const lose=d.winner==='p'?d.E:d.winner==='e'?d.P:null;d.cap=false;if(lose&&d.ko&&lose.side==='e'&&Math.random()<.5)d.cap=true;d.t=performance.now();try{d.winner==='p'?SFX.lvl():d.winner==='e'?SFX.no():SFX.ok();}catch(e){}}
 else{d.round++;d.stage='pick';d.t=performance.now();}}
function tkSgDuelApply(A){const d=A.duel;if(!d)return;const W_=d.winner;
 if(W_){tkSgMor(A,W_,18);tkSgMor(A,W_==='p'?'e':'p',-15);const L=W_==='p'?d.E:d.P;
  if(d.cap){L.cm.cap=true;L.u.mor=Math.max(0,L.u.mor-45);tkSgLog(A,`一騎打：${d.P.cm.name} 生擒 ${L.cm.name}！`);if(!L.u.lord){L.u.cm=Object.assign({},L.cm,{name:L.cm.name,cap:true});}}
  else{L.cm.wound=true;L.u.n=Math.max(.1,L.u.n*(L.side==='p'?.78:.8));L.u.mor=Math.max(0,L.u.mor-(d.ko?25:12));tkSgLog(A,`一騎打：${(W_==='p'?d.P:d.E).cm.name} 勝，${L.cm.name} 負傷退下。`);}
  tkSgFx(A,L.u.c,L.u.r,d.cap?'被擒！':'負傷',W_==='p'?'#ffd060':'#ff9090');}
 else{tkSgMor(A,'p',5);tkSgMor(A,'e',5);tkSgLog(A,`一騎打：${d.P.cm.name} 與 ${d.E.cm.name} 不分勝負。`);}
 const r=d.res;A.duel=null;const ch=tkSgCheck(A);if(ch)tkSgFinish(A,ch[0],ch[1]);try{r&&r();}catch(e){}}
function tkSgFig(x,y,h,side,pose,t,face){const cm=side.cm,ref=cm.ref;
 try{if(typeof tkDrawFigure==='function'&&!cm.yokai){tkDrawFigure(ctx,x,y,h,ref||cm.name,{face,pose,t,team:side.side,glow:pose==='cast'});return;}}catch(e){console.error('TKSG fig '+e.message);}
 const pm={idle:'idle',attack:'atk',hit:'hurt',cast:'cast'}[pose]||'idle';
 if(ref){try{ctx.save();drawHero(ctx,ref,x,y,h/120,t,pm,face);ctx.restore();return;}catch(e){ctx.restore();}}
 const im=tkArt(cm.art);ctx.save();const w=h*.62,dx=pose==='attack'?face*30:pose==='hit'?-face*16:0;rr(ctx,x-w/2+dx,y-h,w,h,14);ctx.clip();if(!tkCover(im,x-w/2+dx,y-h,w,h,.2)){ctx.fillStyle='#2a1830';ctx.fillRect(x-w/2,y-h,w,h);}ctx.restore();
 rr(ctx,x-w/2+dx,y-h,w,h,14);ctx.strokeStyle=side.side==='p'?'#f0b44c':'#c8323c';ctx.lineWidth=3;ctx.stroke();}
function tkSgDrawDuel(A){const d=A.duel,t=G.t,now=performance.now();ctx.fillStyle='rgba(6,4,10,.78)';ctx.fillRect(0,0,W,H);
 const bx=Math.max(20,W/2-620),bw=Math.min(W-40,1240),by=40,bh=H-80;ctx.save();rr(ctx,bx,by,bw,bh,18);ctx.clip();if(!tkCover(tkBg('battle'),bx,by,bw,bh,.5)){ctx.fillStyle='#1a1220';ctx.fillRect(bx,by,bw,bh);}
 ctx.fillStyle='rgba(10,6,14,.55)';ctx.fillRect(bx,by,bw,bh);const gy=by+bh-150;const g=ctx.createLinearGradient(0,gy-40,0,by+bh);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.85)');ctx.fillStyle=g;ctx.fillRect(bx,gy-40,bw,bh);ctx.restore();
 rr(ctx,bx,by,bw,bh,18);ctx.strokeStyle='rgba(240,180,76,.7)';ctx.lineWidth=2;ctx.stroke();
 otxt('一騎打',W/2,by+40,40,'#ffe7b0','#2a1008',7,'center');txt(`第 ${Math.min(d.round,d.max)}／${d.max} 合`,W/2,by+80,18,'#f0c878','center',800);
 const px=W/2-Math.min(300,bw*.25),ex=W/2+Math.min(300,bw*.25),fy=gy+40,fh=Math.min(300,bh-210);let pp='idle',ep='idle',k=0;
 if(d.stage==='anim'){k=Math.min(1,(now-d.t)/(900/(G.bspd||1)));const L=d.last,ph=k<.45?0:1;const pa=L.pc==='sp'?'cast':L.pc==='atk'?'attack':'idle',ea=L.ec==='sp'?'cast':L.ec==='atk'?'attack':'idle';
  pp=ph?(L.dp>0?'hit':pa):pa;ep=ph?(L.de>0?'hit':ea):ea;if(k>=1)tkSgDuelNext(A);}
 if(d.stage==='end'){pp=d.winner==='e'?'hit':'idle';ep=d.winner==='p'?'hit':'idle';}
 const lunge=d.stage==='anim'&&k<.45?Math.sin(k/.45*Math.PI)*70:0;
 ctx.fillStyle='rgba(0,0,0,.45)';ctx.beginPath();ctx.ellipse(px,fy,90,18,0,0,7);ctx.ellipse(ex,fy,90,18,0,0,7);ctx.fill();
 tkSgFig(px+(d.last&&d.last.pc!=='def'?lunge:0),fy,fh,d.P,pp,t,1);tkSgFig(ex-(d.last&&d.last.ec!=='def'?lunge:0),fy,fh,d.E,ep,t+1.3,-1);
 if(d.stage==='anim'&&k>.35&&k<.75){ctx.save();ctx.globalAlpha=1-Math.abs(k-.55)*4;ctx.fillStyle='#fff3d0';ctx.beginPath();const cx=W/2,cy=fy-fh*.55;for(let i=0;i<10;i++){const a=i/10*Math.PI*2,r1=i%2?20:70;ctx.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);}ctx.fill();ctx.restore();}
 // 名牌、體力、氣
 const card=(s,x,al)=>{const w=300,x0=al==='l'?x:x-w;rr(ctx,x0,by+110,w,92,12);ctx.fillStyle='rgba(18,12,26,.88)';ctx.fill();ctx.strokeStyle=s.side==='p'?'rgba(240,180,76,.8)':'rgba(200,50,60,.8)';ctx.lineWidth=2;ctx.stroke();
  fitTxt(s.cm.name+(s.u.lord?'（城主）':s.u.main?'（主將）':''),x0+16,by+134,w-110,22,s.side==='p'?'#ffe7b0':'#ffc8c0','left',900);txt('武力 '+s.cm.wu,x0+w-16,by+134,17,'#f0c878','right',800);
  tkBar(x0+16,by+152,w-32,16,s.hp,100,s.hp>50?'#5ec27a':s.hp>25?'#e8b040':'#e05050','體力 '+Math.round(s.hp));
  txt('氣',x0+16,by+186,16,'#c8d8f0','left',800);for(let i=0;i<3;i++){ctx.fillStyle=s.ki>=i+1?'#7ec8ff':s.ki>i?'rgba(126,200,255,.4)':'rgba(255,255,255,.12)';ctx.beginPath();ctx.arc(x0+50+i*26,by+186,9,0,7);ctx.fill();}};
 card(d.P,bx+24,'l');card(d.E,bx+bw-24,'r');
 if(d.stage==='anim'&&d.txt)otxt(d.txt,W/2,by+150,30,'#ffd878','#2a1008',6,'center');
 const BY=by+bh-80;
 if(d.stage==='ask'){otxt(`${d.E.cm.name} 向 ${d.P.cm.name} 發出挑戰！`,W/2,BY-40,24,'#fff3d0','#1a0a10',5,'center');
  button('sgdacc',W/2-230,BY,220,58,'應戰',()=>{d.stage='pick';d.t=performance.now();SFX.ok();},{size:22,sel:true});
  button('sgddec',W/2+10,BY,220,58,'拒絕（士氣 -8）',()=>{tkSgMor(A,'p',-8);tkSgLog(A,`拒絕了 ${d.E.cm.name} 的挑戰，士氣下降。`);const r=d.res;A.duel=null;try{r&&r();}catch(e){}},{size:19});return;}
 if(d.stage==='pick'){const dis=false;if(d.auto&&now-d.t>650/(G.bspd||1)){tkSgDuelPick(A,tkSgDuelAI(d,d.P,d.E));return;}
  const opts=[['atk','攻','快攻：打斷對手必殺'],['def','守','格擋：反擊對手的攻'],['sp','必殺','需 2 氣：擊破守勢']];const bw2=Math.min(220,(bw-80)/3);
  opts.forEach((o,i)=>{const x=W/2-(bw2*1.5+12)+i*(bw2+12);button('sgd'+o[0],x,BY-8,bw2,64,o[1],()=>{tkSgDuelPick(A,o[0]);},{size:26,disabled:dis||(o[0]==='sp'&&d.P.ki<2)});txt(o[2],x+bw2/2,BY+70,15,'#c8b898','center',700);});
  if(pressed.ok)tkSgDuelPick(A,'atk');}
 if(d.stage==='end'){const wn=d.winner==='p'?d.P:d.winner==='e'?d.E:null;const ln=d.winner==='p'?d.E:d.P;
  otxt(wn?`${wn.cm.name} 勝！`:'不分勝負',W/2,BY-60,40,wn&&d.winner==='p'?'#ffd878':wn?'#ffb0a0':'#e8e0d0','#1a0a10',7,'center');
  if(wn)txt(d.cap?`${ln.cm.name} 被生擒！`:`${ln.cm.name} 負傷退下`,W/2,BY-14,20,'#f3e6c8','center',800);
  button('sgdok',W/2-110,BY+6,220,56,'繼續',()=>{tkSgDuelApply(A);SFX.ok();},{size:22,sel:true});if(pressed.ok||(d.auto&&now-d.t>1400/(G.bspd||1)))tkSgDuelApply(A);}}
// ---- 敵軍回合 ----
function tkSgField(A){const TC=SG.TC,TR=SG.TR,D=new Array(TC*TR).fill(1e9),q=[];for(let r=0;r<TR;r++)for(let c=0;c<TC;c++)if(A.M[r][c]==='K'){D[r*TC+c]=0;q.push(r*TC+c);}
 while(q.length){q.sort((a,b)=>D[a]-D[b]);const k=q.shift(),c=k%TC,r=Math.floor(k/TC);for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dx,nr=r+dy;if(nc<0||nr<0||nc>=TC||nr>=TR)continue;const ch=A.M[nr][nc];let w=SGT[ch].mv;if(ch==='G')w=7;else if(w>=99)continue;const nd=D[k]+w;if(nd<D[nr*TC+nc]){D[nr*TC+nc]=nd;q.push(nr*TC+nc);}}}return D;}
async function tkSgTowers(A){const P=SGP[A.style];let shot=0;for(const key in A.hp){const[c,r]=key.split('_').map(Number);if(A.M[r][c]!=='T'||A.hp[key]<=0)continue;let best=null,bd=99;for(const u of A.my){if(u.n<=0)continue;const d=Math.abs(u.c-c)+Math.abs(u.r-r);if(d<=3&&(d<bd||(d===bd&&u.n<best.n))){bd=d;best=u;}}
  if(!best)continue;tkSgShot(A,{c,r},best.c,best.r,'arrow');const m=(A.style==='三國'?.17:.14)*(best.eng!=null?1.3:1)*(A.wea==='雨'?.8:1);best.n=Math.max(0,best.n-m);best.mor-=4;best.hitT=performance.now();tkSgFx(A,best.c,best.r,'-'+Math.round(m*100),'#ffc0a0');if(best.n<=.2)tkSgRout(A,best);shot++;if(shot%3===0)await tkSgSleep(160);}
 if(shot){tkSgLog(A,`${P.T}放箭 ${shot} 處。`);await tkSgSleep(260);}}
async function tkSgEnemyPhase(A){if(A.done)return;A.phase='e';A.busy=true;A.sel=null;A.mv=null;A.fireMode=false;
 try{await tkSgSleep(250);await tkSgTowers(A);let ch=tkSgCheck(A);if(ch){tkSgFinish(A,ch[0],ch[1]);return;}
  const order=tkSgAlive(A.en).sort((a,b)=>(a.lord?1:0)-(b.lord?1:0)||tkSgS(b).rg-tkSgS(a).rg);const inside=A.my.filter(u=>u.n>0&&A.IN[u.r][u.c]);
  for(const u of order){if(u.n<=0||A.done)continue;
   // 敵將挑戰一騎打
   if(u.cm&&!u.cm.wound&&!u.cm.cap){const foe=A.my.find(p=>p.n>0&&p.cm&&!p.cm.wound&&p.eng==null&&!A.dueled[p.id+u.id]&&Math.abs(p.c-u.c)+Math.abs(p.r-u.r)===1);if(foe&&Math.random()<(u.cm.wu>foe.cm.wu?.45:.2)){await tkSgDuelStart(A,foe,u,true);if(A.done)return;if(u.n<=0||u.cm.cap)continue;}}
   const reach=tkSgReach(A,u);reach.set(u.r*SG.TC+u.c,0);let best=null;
   for(const[k,d]of reach){const c=k%SG.TC,r=Math.floor(k/SG.TC);for(const t of tkSgTargets(A,u,c,r)){const sv=[u.c,u.r];u.c=c;u.r=r;const o=tkSgDmg(A,u,t.u);u.c=sv[0];u.r=sv[1];const sc=o.m*10+(t.u.main?14:0)+(t.u.eng!=null?6:0)-d*.5+((SGT[A.M[r][c]].df||1)-1)*8;if(!best||sc>best.sc)best={sc,c,r,t};}}
   if(best){if(best.c!==u.c||best.r!==u.r){u.face=Math.sign(best.c-u.c)||u.face;await tkSgSlide(u,best.c,best.r,180);}await tkSgAttack(A,u,best.t);await tkSgSleep(120);}
   else if(!u.lord&&tkSgS(u).rg===1){let goal=null;if(inside.length){let bd=1e9;for(const p of inside){if(p.n<=0)continue;const dd=Math.abs(p.c-u.c)+Math.abs(p.r-u.r);if(dd<bd){bd=dd;goal=[p.c,p.r];}}}
    else{let low=null;for(const g of A.gates){const h=A.hp[tkSgK(g.c,g.r)];if(h==null)continue;const k0=h/(A.hp0[tkSgK(g.c,g.r)]||1);if(k0<.75&&(!low||k0<low.k))low={k:k0,g};}if(low){const g=low.g;goal=[g.c+(g.c===9||g.c===12||g.c===21?1:0),g.r+(g.r===2?1:g.r===17?-1:0)];}}
    if(goal){let bc=null,bs=1e9;for(const[k]of reach){const c=k%SG.TC,r=Math.floor(k/SG.TC);const dd=Math.abs(goal[0]-c)+Math.abs(goal[1]-r);if(dd<bs){bs=dd;bc=[c,r];}}if(bc&&(bc[0]!==u.c||bc[1]!==u.r)){u.face=Math.sign(bc[0]-u.c)||u.face;await tkSgSlide(u,bc[0],bc[1],180);}}}
   ch=tkSgCheck(A);if(ch){tkSgFinish(A,ch[0],ch[1]);return;}}
  await tkSgEndDay(A);}catch(e){console.error('TKSG enemy '+e.message);A.busy=false;A.phase='p';}}
async function tkSgEndDay(A){
 // 火勢：燃燒、延燒（順風較易）、雨雪易熄
 const nf={},W_=SG_WIND[A.wind||0];let burnt=0;
 for(const key in A.fire){const[c,r]=key.split('_').map(Number),ch=A.M[r][c];let left=A.fire[key]-1;if((A.wea==='雨'||A.wea==='雪')&&Math.random()<.4)left=0;
  if(A.hp[key]!=null){A.hp[key]-=4;if(A.hp[key]<=0){tkSgBreak(A,c,r);burnt++;continue;}}
  const u=tkSgAt(A,c,r);if(u){const m=u.n0*.12;u.n=Math.max(0,u.n-m);u.mor-=12;tkSgFx(A,c,r,'燒傷 -'+Math.round(m*100),'#ff9060');if(u.n<=.2)tkSgRout(A,u);}
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dx,nr=r+dy;if(nc<0||nr<0||nc>=SG.TC||nr>=SG.TR)continue;const k2=tkSgK(nc,nr);if(A.fire[k2]||nf[k2]||!tkSgFlam(A,A.M[nr][nc]))continue;
   let p=.24;if(dx===W_[0]&&dy===W_[1])p=.6;if(A.wea==='強風')p*=1.5;if(A.wea==='雨'||A.wea==='雪')p*=.35;if(Math.random()<p)nf[k2]=3;}
  if(left>0)nf[key]=Math.max(nf[key]||0,left);else{if(ch==='f'||ch==='H'){A.M[r][c]='a';delete A.hp[key];}else if(ch==='S')tkSgBreak(A,c,r);}}
 A.fire=nf;if(Object.keys(nf).length)tkSgMor(A,'e',-2);
 A.day++;A.turn++;A.sup--;A.esup--;
 if(A.sup<=3&&A.sup>0){tkSgMor(A,'p',-4);tkSgLog(A,`兵糧僅剩 ${A.sup} 日，軍心浮動！`);}
 tkSgMor(A,'e',A.gates.some(g=>A.M[g.r][g.c]!=='G')?-2:-1);
 for(const u of A.my)if(u.n>0)u.mor=Math.min(100,u.mor+3);
 tkSgWeather(A,false);
 const ch=tkSgCheck(A);A.busy=false;if(ch){tkSgFinish(A,ch[0],ch[1]);return;}
 A.phase='p';A.my.forEach(u=>{u.acted=false;u.moved=false;});tkSgLog(A,`—— 第 ${A.day} 日　${A.wea}　${SG_WIND[A.wind][2]}風 ——`);}
// ---- 自動作戰 ----
async function tkSgAuto(A){try{const D=tkSgField(A);const pr=A.my.filter(u=>u.n>0&&!u.acted);
 for(const u of pr){if(A.done||A.duel)break;if(u.n<=0||u.acted)continue;
  const foe=tkSgDuelFoe(A,u);if(foe&&u.cm.wu>=foe.cm.wu-6){await tkSgDuelStart(A,u,foe,false);if(A.done)return;u.acted=true;continue;}
  if(u.main&&u.n<u.n0*.45){const rc=tkSgReach(A,u);rc.set(u.r*SG.TC+u.c,0);let bc=null,bs=-1;for(const[k]of rc){const c=k%SG.TC,r=Math.floor(k/SG.TC);let md=99;for(const e of A.en)if(e.n>0)md=Math.min(md,Math.abs(e.c-c)+Math.abs(e.r-r));if(md>bs){bs=md;bc=[c,r];}}if(bc&&(bc[0]!==u.c||bc[1]!==u.r))await tkSgSlide(u,bc[0],bc[1],170);u.acted=true;continue;}
  const reach=tkSgReach(A,u);reach.set(u.r*SG.TC+u.c,0);let best=null;
  for(const[k,d]of reach){const c=k%SG.TC,r=Math.floor(k/SG.TC);if(A.M[r][c]==='K'){best={sc:999,c,r,t:null};break;}
   for(const t of tkSgTargets(A,u,c,r)){let sc;if(t.k==='u'){const sv=[u.c,u.r];u.c=c;u.r=r;sc=tkSgDmg(A,u,t.u).m*10+(t.u.lord?20:t.u.cm?8:0);u.c=sv[0];u.r=sv[1];}else{sc=t.ch==='G'?16+(u.eng===0?24:0):t.ch==='T'?(u.eng===2?9:6):t.ch==='W'?(u.eng===2?4:1):t.ch==='S'?9:2;if(u.eng==null&&t.ch==='G'&&A.gates.length>2&&(t.r===2||t.r===17))sc-=4;}
    sc-=d*.3+D[r*SG.TC+c]*.22;if(!best||sc>best.sc)best={sc,c,r,t};}}
  if(tkSgCanFire(u)&&A.wea!=='雨'&&A.wea!=='雪'){const ft=tkSgFireTargets(A,u).filter(q=>A.IN[q.r][q.c]);if(ft.length){const gr=ft.find(q=>A.M[q.r][q.c]==='S'),fsc=(gr?16:9)+(A.wea==='強風'?4:0);if(!best||best.sc<fsc){const pk=gr||ft[Math.floor(Math.random()*ft.length)];await tkSgDoFire(A,u,pk.c,pk.r,true);const c2=tkSgCheck(A);if(c2){A.busy=false;tkSgFinish(A,c2[0],c2[1]);return;}continue;}}}
  if(best&&best.t==null){await tkSgSlide(u,best.c,best.r,180);A.keepTaken=true;}
  else if(best){if(best.c!==u.c||best.r!==u.r){u.face=Math.sign(best.c-u.c)||u.face;await tkSgSlide(u,best.c,best.r,170);u.moved=true;}await tkSgAttack(A,u,best.t);}
  else{if(tkSgCanFire(u)&&A.wea!=='雨'){const ft=tkSgFireTargets(A,u).filter(t=>A.IN[t.r][t.c]);if(ft.length&&Math.random()<.6){const pick=ft.find(t=>A.M[t.r][t.c]==='S')||ft[Math.floor(Math.random()*ft.length)];await tkSgDoFire(A,u,pick.c,pick.r,true);const c2=tkSgCheck(A);if(c2){A.busy=false;tkSgFinish(A,c2[0],c2[1]);return;}continue;}}
   let bc=null,bs=1e9;for(const[k]of reach){const c=k%SG.TC,r=Math.floor(k/SG.TC);const v=D[k]+(u.eng!=null&&A.IN[r][c]?6:0);if(v<bs){bs=v;bc=[c,r];}}if(bc&&(bc[0]!==u.c||bc[1]!==u.r)){u.face=Math.sign(bc[0]-u.c)||u.face;await tkSgSlide(u,bc[0],bc[1],170);if(A.M[bc[1]][bc[0]]==='K')A.keepTaken=true;}}
  u.acted=true;await tkSgSleep(80);const ch=tkSgCheck(A);if(ch){A.busy=false;tkSgFinish(A,ch[0],ch[1]);return;}}
 A.busy=false;if(!A.done&&!A.duel)tkSgEnemyPhase(A);}catch(e){console.error('TKSG auto '+e.message);A.busy=false;}}
// ===== 繪製 =====
function tkSgIsW(A,c,r){const t=A.M[r]&&A.M[r][c];return t==='W'||t==='T'||t==='G';}
function tkSgSet(A,side){if(side==='e')return A.style==='三國'?'sanguo_general':A.style==='燈守'?'tomoshibi_exorcist':'sengoku_samurai';
 if(!A._pset){const h=G.party&&G.party[0],pp=h&&typeof PP!=='undefined'?PP.find(p=>p.n===h.name):null;A._pset=pp?(pp.g==='sg'?'sanguo_general':'sengoku_samurai'):'tomoshibi_exorcist';}return A._pset;}
function tkSgGround(A,c,r,X,Y,t,P){const CW=SG.CW,ch=A.M[r][c],h=((c*73856093)^(r*19349663))>>>0,snow=A.ter==='雪國',inn=A.IN[r][c];
 let col;if(ch==='d')col=snow?'#8a8a88':'#6a5a40';else if(ch==='m')col='#1d4058';else if(ch==='r')col='#5e574d';else if(ch==='a')col='#2e2926';
 else if(inn||ch==='K'||ch==='H'||ch==='S'||((ch==='W'||ch==='T'||ch==='G')))col=(h%2)?P.y:P.y2;else col=snow?['#b8c2cc','#c4ccd4','#aeb8c2'][h%3]:['#3a4630','#3f4b34','#36412c'][h%3];
 ctx.fillStyle=col;ctx.fillRect(X,Y,CW+.6,CW+.6);
 if(ch==='g'||ch==='f'){ctx.strokeStyle=snow?'rgba(255,255,255,.35)':'rgba(120,150,90,.35)';ctx.lineWidth=1;for(let i=0;i<3;i++){const px=X+((h>>(i*4))%36)+4,py=Y+((h>>(i*3+2))%34)+6;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px-2,py-5);ctx.moveTo(px,py);ctx.lineTo(px+2,py-5);ctx.stroke();}}
 else if(ch==='h'){ctx.fillStyle=snow?'rgba(255,255,255,.35)':'rgba(110,90,60,.7)';ctx.beginPath();ctx.ellipse(X+CW/2,Y+CW*.62,CW*.46,CW*.32,0,Math.PI,0);ctx.fill();ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.ellipse(X+CW*.62,Y+CW*.62,CW*.26,CW*.2,0,Math.PI,0);ctx.fill();}
 else if(ch==='d'){ctx.strokeStyle='rgba(0,0,0,.15)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(X,Y+CW*.35);ctx.lineTo(X+CW,Y+CW*.35);ctx.moveTo(X,Y+CW*.68);ctx.lineTo(X+CW,Y+CW*.68);ctx.stroke();}
 else if(ch==='m'||ch==='b'){if(ch==='b'){ctx.fillStyle='#1d4058';ctx.fillRect(X,Y,CW+.6,CW+.6);}ctx.strokeStyle='rgba(180,220,255,.25)';ctx.lineWidth=1.5;for(let i=0;i<3;i++){ctx.beginPath();const yy=Y+10+i*12+Math.sin(t*2+c+i)*2;ctx.moveTo(X+4,yy);ctx.quadraticCurveTo(X+CW/2,yy-4,X+CW-4,yy);ctx.stroke();}
  if(ch==='b'){ctx.fillStyle='#7a5a34';ctx.fillRect(X-1,Y+8,CW+2,CW-16);ctx.strokeStyle='#3a2814';ctx.lineWidth=1.5;for(let i=1;i<6;i++){ctx.beginPath();ctx.moveTo(X+i*CW/6,Y+8);ctx.lineTo(X+i*CW/6,Y+CW-8);ctx.stroke();}ctx.fillStyle='#4a3420';ctx.fillRect(X-1,Y+6,CW+2,3);ctx.fillRect(X-1,Y+CW-9,CW+2,3);}}
 else if(ch==='r'){ctx.fillStyle='rgba(150,140,125,.8)';for(let i=0;i<6;i++){const px=X+6+((h>>(i*3))%32),py=Y+8+((h>>(i*2+5))%28);ctx.beginPath();ctx.arc(px,py,3+(h>>i)%4,0,7);ctx.fill();}ctx.strokeStyle='rgba(60,40,20,.8)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(X+8,Y+30);ctx.lineTo(X+30,Y+18);ctx.stroke();}
 else if(ch==='a'){ctx.fillStyle='rgba(255,110,40,'+(.25+.2*Math.sin(t*4+h))+')';for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(X+8+((h>>(i*4))%28),Y+8+((h>>(i*3+1))%28),1.8,0,7);ctx.fill();}}
 else if(inn&&A.style==='燈守'&&h%7===0){ctx.fillStyle='rgba(120,200,255,.12)';ctx.beginPath();ctx.arc(X+CW/2,Y+CW/2,8,0,7);ctx.fill();}}
function tkSgTree(A,X,Y,c,r,t){const CW=SG.CW,snow=A.ter==='雪國',h=((c*31)^(r*17))%3;ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(X+CW/2,Y+CW-8,16,6,0,0,7);ctx.fill();
 const g=A.style==='三國'?['#2f4a2a','#3c5c32']:['#1f3a26','#2a4a30'];for(let k=0;k<(h?2:1);k++){const ox=X+(h?(k?30:14):22),oy=Y+CW-8;ctx.fillStyle='#3a2616';ctx.fillRect(ox-2,oy-8,4,8);
  for(let i=0;i<3;i++){ctx.fillStyle=g[i%2];ctx.beginPath();ctx.moveTo(ox-12+i*2,oy-6-i*9);ctx.lineTo(ox,oy-22-i*9);ctx.lineTo(ox+12-i*2,oy-6-i*9);ctx.closePath();ctx.fill();}if(snow){ctx.fillStyle='rgba(240,245,255,.8)';ctx.beginPath();ctx.moveTo(ox-5,oy-36);ctx.lineTo(ox,oy-40);ctx.lineTo(ox+5,oy-36);ctx.fill();}}}
function tkSgWall(A,c,r,X,Y,P,hh){const CW=SG.CW,st=A.style,front=!tkSgIsW(A,c,r+1),hz=tkSgIsW(A,c-1,r)||tkSgIsW(A,c+1,r),vt=tkSgIsW(A,c,r-1)||tkSgIsW(A,c,r+1),ty=Y-hh;
 if(front){ctx.fillStyle=P.wF;ctx.fillRect(X,Y+CW-hh,CW+.5,hh);ctx.strokeStyle='rgba(0,0,0,.28)';ctx.lineWidth=1;
  if(st==='戰國'){for(let i=1;i<3;i++){ctx.beginPath();ctx.moveTo(X,Y+CW-hh+i*hh/3);ctx.lineTo(X+CW,Y+CW-hh+i*hh/3);ctx.stroke();}for(let i=0;i<4;i++){const ox=(i*11+(c%2)*5)%CW;ctx.beginPath();ctx.moveTo(X+ox,Y+CW-hh+((i%3)*hh/3));ctx.lineTo(X+ox,Y+CW-hh+((i%3)+1)*hh/3);ctx.stroke();}}
  else if(st==='三國'){for(let j=0;j<3;j++){const yy=Y+CW-hh+j*hh/3;ctx.beginPath();ctx.moveTo(X,yy);ctx.lineTo(X+CW,yy);ctx.stroke();for(let i=0;i<5;i++){const ox=X+((i*10+(j%2)*5)%CW);ctx.beginPath();ctx.moveTo(ox,yy);ctx.lineTo(ox,yy+hh/3);ctx.stroke();}}}
  else{for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(X+3+i*6.3,Y+CW-hh);ctx.lineTo(X+3+i*6.3,Y+CW);ctx.stroke();}}
  ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(X,Y+CW-2,CW,2);}
 ctx.fillStyle=P.wT;ctx.fillRect(X,ty,CW+.5,CW+.5);ctx.fillStyle='rgba(255,255,255,.06)';ctx.fillRect(X,ty,CW,3);
 ctx.strokeStyle='rgba(10,6,4,.55)';ctx.lineWidth=2;ctx.beginPath();if(!tkSgIsW(A,c,r-1)){ctx.moveTo(X,ty+1);ctx.lineTo(X+CW,ty+1);}if(!tkSgIsW(A,c-1,r)){ctx.moveTo(X+1,ty);ctx.lineTo(X+1,ty+CW);}if(!tkSgIsW(A,c+1,r)){ctx.moveTo(X+CW-1,ty);ctx.lineTo(X+CW-1,ty+CW);}ctx.stroke();
 const strip=(horiz)=>{if(st==='戰國'){ctx.fillStyle=P.pl;if(horiz)ctx.fillRect(X,ty+CW/2-7,CW+.5,14);else ctx.fillRect(X+CW/2-7,ty,14,CW+.5);ctx.fillStyle=P.rf;if(horiz)ctx.fillRect(X,ty+CW/2-4,CW+.5,8);else ctx.fillRect(X+CW/2-4,ty,8,CW+.5);ctx.fillStyle=P.rh;if(horiz)ctx.fillRect(X,ty+CW/2-1,CW+.5,2);else ctx.fillRect(X+CW/2-1,ty,2,CW+.5);}
  else if(st==='三國'){ctx.fillStyle=P.wF;for(let i=0;i<4;i++){if(horiz){ctx.fillRect(X+2+i*11,ty+1,7,6);ctx.fillRect(X+2+i*11,ty+CW-7,7,6);}else{ctx.fillRect(X+1,ty+2+i*11,6,7);ctx.fillRect(X+CW-7,ty+2+i*11,6,7);}}ctx.fillStyle='rgba(0,0,0,.12)';if(horiz)ctx.fillRect(X,ty+CW/2-6,CW,12);else ctx.fillRect(X+CW/2-6,ty,12,CW);}
  else{ctx.fillStyle='#6a4a30';for(let i=0;i<5;i++){const px=horiz?X+4+i*9:X+CW/2,py=horiz?ty+CW/2:ty+4+i*9;ctx.beginPath();ctx.arc(px,py,4.2,0,7);ctx.fill();}ctx.fillStyle='#8a6a48';for(let i=0;i<5;i++){const px=horiz?X+4+i*9:X+CW/2,py=horiz?ty+CW/2:ty+4+i*9;ctx.beginPath();ctx.arc(px-1,py-1,1.6,0,7);ctx.fill();}
   ctx.strokeStyle='#c8323c';ctx.lineWidth=2;ctx.beginPath();if(horiz){ctx.moveTo(X,ty+CW/2+6);ctx.quadraticCurveTo(X+CW/2,ty+CW/2+11,X+CW,ty+CW/2+6);}else{ctx.moveTo(X+CW/2+6,ty);ctx.quadraticCurveTo(X+CW/2+11,ty+CW/2,X+CW/2+6,ty+CW);}ctx.stroke();ctx.fillStyle='#f4f0e4';if(horiz)ctx.fillRect(X+CW/2-2,ty+CW/2+8,4,8);else ctx.fillRect(X+CW/2+8,ty+CW/2-2,8,4);}};
 if(vt&&!hz&&st!=='燈守'){ctx.fillStyle=P.wL;const out=c<=A.box[0]||c===9;ctx.fillRect(out?X:X+CW-6,ty,6,CW+.5);}
 if(hz||!vt)strip(true);if(vt)strip(false);}
function tkSgRoof(x1,x2,yb,ht,col,hi,curl){ctx.fillStyle=col;ctx.beginPath();if(curl){ctx.moveTo(x1-4,yb-3);ctx.quadraticCurveTo(x1+3,yb,x1+8,yb-ht);ctx.lineTo(x2-8,yb-ht);ctx.quadraticCurveTo(x2-3,yb,x2+4,yb-3);ctx.lineTo(x2,yb+2);ctx.lineTo(x1,yb+2);}
 else{ctx.moveTo(x1-3,yb+2);ctx.lineTo(x1+6,yb-ht);ctx.lineTo(x2-6,yb-ht);ctx.lineTo(x2+3,yb+2);}ctx.closePath();ctx.fill();ctx.strokeStyle=hi;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x1+6,yb-ht);ctx.lineTo(x2-6,yb-ht);ctx.stroke();}
function tkSgLantern(x,y,t,s=1){const f=.8+.2*Math.sin(t*7+x);const g=ctx.createRadialGradient(x,y,1,x,y,22*s);g.addColorStop(0,`rgba(255,190,90,${.55*f})`);g.addColorStop(1,'rgba(255,150,60,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,22*s,0,7);ctx.fill();
 ctx.fillStyle='#fff0c8';rr(ctx,x-5*s,y-7*s,10*s,14*s,4*s);ctx.fill();ctx.fillStyle='#c8323c';ctx.fillRect(x-5*s,y-8*s,10*s,2*s);ctx.fillRect(x-5*s,y+6*s,10*s,2*s);}
function tkSgTower(A,c,r,X,Y,P,t){const CW=SG.CW;tkSgWall(A,c,r,X,Y,P,14);const yb=Y-2;
 if(A.style==='戰國'){ctx.fillStyle=P.pl;ctx.fillRect(X+6,yb-22,CW-12,22);ctx.fillStyle='#24242a';ctx.fillRect(X+6,yb-9,CW-12,9);ctx.fillStyle='#1a1a1e';ctx.fillRect(X+12,yb-18,4,5);ctx.fillRect(X+CW-16,yb-18,4,5);tkSgRoof(X+4,X+CW-4,yb-21,12,P.rf,P.rh,false);ctx.fillStyle=P.ac;ctx.fillRect(X+9,yb-35,3,3);ctx.fillRect(X+CW-12,yb-35,3,3);}
 else if(A.style==='三國'){ctx.fillStyle='#6a4a30';ctx.fillRect(X+4,yb-4,CW-8,4);ctx.fillStyle='#a82a24';for(let i=0;i<4;i++)ctx.fillRect(X+7+i*9.5,yb-22,3,18);ctx.fillStyle='rgba(40,20,10,.55)';ctx.fillRect(X+8,yb-20,CW-16,12);tkSgRoof(X+2,X+CW-2,yb-21,12,P.rf,P.rh,true);ctx.fillStyle=P.ac;ctx.fillRect(X+CW/2-2,yb-36,4,4);}
 else{ctx.fillStyle=P.wd;ctx.fillRect(X+8,yb-30,3,30);ctx.fillRect(X+CW-11,yb-30,3,30);ctx.fillRect(X+6,yb-12,CW-12,3);tkSgRoof(X+4,X+CW-4,yb-30,8,P.rf,P.rh,true);tkSgLantern(X+CW/2,yb-18,t,.9);}}
function tkSgGate(A,c,r,X,Y,P,t){const CW=SG.CW;tkSgWall(A,c,r,X,Y,P,14);const ty=Y-14;ctx.fillStyle='#4e2e16';ctx.fillRect(X+5,ty+5,CW-10,CW-10);ctx.strokeStyle='#2a160a';ctx.lineWidth=2;ctx.strokeRect(X+5,ty+5,CW-10,CW-10);
 ctx.beginPath();if(tkSgIsW(A,c,r-1)){ctx.moveTo(X+5,ty+CW/2);ctx.lineTo(X+CW-5,ty+CW/2);}else{ctx.moveTo(X+CW/2,ty+5);ctx.lineTo(X+CW/2,ty+CW-5);}ctx.stroke();ctx.fillStyle='#c8a050';for(let i=0;i<3;i++)for(let j=0;j<3;j++){ctx.beginPath();ctx.arc(X+12+i*10,ty+12+j*10,1.6,0,7);ctx.fill();}
 const k=tkSgK(c,r),hp=A.hp[k]||0,h0=A.hp0[k]||1;if(hp<h0*.6){ctx.strokeStyle='rgba(20,10,4,.9)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(X+10,ty+8);ctx.lineTo(X+20,ty+22);ctx.lineTo(X+14,ty+34);ctx.stroke();}
 const yb=Y-6;if(A.style==='戰國'){ctx.fillStyle=P.pl;ctx.fillRect(X+2,yb-16,CW-4,12);ctx.fillStyle='#24242a';ctx.fillRect(X+2,yb-8,CW-4,4);tkSgRoof(X,X+CW,yb-15,10,P.rf,P.rh,false);}
 else if(A.style==='三國'){ctx.fillStyle='#a82a24';ctx.fillRect(X+4,yb-24,3,20);ctx.fillRect(X+CW-7,yb-24,3,20);ctx.fillRect(X+CW/2-1,yb-24,3,20);tkSgRoof(X-4,X+CW+4,yb-23,14,P.rf,P.rh,true);ctx.fillStyle='#2a1a10';rr(ctx,X+CW/2-9,yb-20,18,9,2);ctx.fill();ctx.fillStyle=P.ac;ctx.fillRect(X+CW/2-7,yb-18,14,5);}
 else{ctx.fillStyle='#c8323c';ctx.fillRect(X+5,yb-30,5,26);ctx.fillRect(X+CW-10,yb-30,5,26);ctx.fillRect(X+3,yb-24,CW-6,4);ctx.fillStyle='#2a1418';ctx.beginPath();ctx.moveTo(X-4,yb-31);ctx.quadraticCurveTo(X+CW/2,yb-27,X+CW+4,yb-31);ctx.lineTo(X+CW+2,yb-35);ctx.quadraticCurveTo(X+CW/2,yb-31,X-2,yb-35);ctx.closePath();ctx.fill();}}
function tkSgKeep(A,X,Y,P,t){const CW=SG.CW,w=CW*2;ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(X+w/2,Y+w-8,w*.52,14,0,0,7);ctx.fill();
 if(A.style==='戰國'){ctx.fillStyle=P.wF;ctx.beginPath();ctx.moveTo(X+2,Y+w-6);ctx.lineTo(X+10,Y+18);ctx.lineTo(X+w-10,Y+18);ctx.lineTo(X+w-2,Y+w-6);ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(0,0,0,.25)';for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(X+6+i,Y+18+i*12);ctx.lineTo(X+w-6-i,Y+18+i*12);ctx.stroke();}
  const tier=(x1,x2,yb,hb,rh)=>{ctx.fillStyle=P.pl;ctx.fillRect(x1,yb-hb,x2-x1,hb);ctx.fillStyle='#24242a';ctx.fillRect(x1,yb-hb*.4,x2-x1,hb*.4);ctx.fillStyle='rgba(255,200,110,.85)';for(let x=x1+6;x<x2-6;x+=10)ctx.fillRect(x,yb-hb*.75,4,4);tkSgRoof(x1-2,x2+2,yb-hb+1,rh,P.rf,P.rh,true);};
  tier(X+12,X+w-12,Y+20,24,10);tier(X+20,X+w-20,Y-12,20,9);tier(X+28,X+w-28,Y-40,18,9);ctx.fillStyle=P.ac;ctx.fillRect(X+30,Y-62,4,6);ctx.fillRect(X+w-34,Y-62,4,6);}
 else if(A.style==='三國'){ctx.fillStyle='#8a8070';ctx.fillRect(X+2,Y+30,w-4,w-38);ctx.fillStyle='#6a6050';ctx.fillRect(X+2,Y+w-14,w-4,6);ctx.fillStyle='#5a3a22';ctx.fillRect(X+10,Y-4,w-20,36);ctx.fillStyle='#a82a24';for(let i=0;i<6;i++)ctx.fillRect(X+12+i*(w-28)/5,Y-4,4,36);
  ctx.fillStyle='rgba(255,200,110,.6)';ctx.fillRect(X+w/2-8,Y+10,16,20);tkSgRoof(X+2,X+w-2,Y-3,14,P.rf,P.rh,true);tkSgRoof(X+12,X+w-12,Y-20,14,P.rf,P.rh,true);ctx.fillStyle='#1a120a';rr(ctx,X+w/2-14,Y-14,28,11,2);ctx.fill();ctx.fillStyle=P.ac;ctx.fillRect(X+w/2-12,Y-12,24,7);}
 else{ctx.fillStyle='#3a3a40';ctx.fillRect(X+4,Y+30,w-8,w-38);ctx.fillStyle=P.wd;ctx.fillRect(X+12,Y-2,w-24,34);ctx.fillStyle='#c8323c';ctx.fillRect(X+14,Y-2,4,34);ctx.fillRect(X+w-18,Y-2,4,34);tkSgRoof(X+4,X+w-4,Y-1,22,P.rf,P.rh,true);
  ctx.strokeStyle='#2a1a10';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(X+14,Y-30);ctx.lineTo(X+24,Y-18);ctx.moveTo(X+w-14,Y-30);ctx.lineTo(X+w-24,Y-18);ctx.stroke();tkSgLantern(X+w/2,Y+16,t,1.6);
  for(let i=0;i<3;i++){const a=t*.8+i*2.1;ctx.fillStyle='rgba(140,210,255,.5)';ctx.beginPath();ctx.arc(X+w/2+Math.cos(a)*40,Y-20+Math.sin(a*1.3)*14,3,0,7);ctx.fill();}}}
function tkSgHouse(A,ch,X,Y,P){const CW=SG.CW;ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(X+5,Y+CW-10,CW-8,6);
 if(ch==='S'){if(A.style==='三國'){ctx.fillStyle='#b89a6a';ctx.beginPath();ctx.ellipse(X+CW/2,Y+CW-14,15,7,0,0,7);ctx.fill();ctx.fillRect(X+CW/2-15,Y+12,30,CW-26);ctx.fillStyle=P.rf;ctx.beginPath();ctx.moveTo(X+CW/2-18,Y+14);ctx.lineTo(X+CW/2,Y-2);ctx.lineTo(X+CW/2+18,Y+14);ctx.fill();}
  else{ctx.fillStyle=A.style==='燈守'?'#6a4a30':P.pl;ctx.fillRect(X+7,Y+10,CW-14,CW-20);ctx.fillStyle='#24242a';ctx.fillRect(X+7,Y+CW-18,CW-14,8);tkSgRoof(X+5,X+CW-5,Y+11,10,P.rf,P.rh,false);}ctx.fillStyle=P.ac;ctx.font=`900 12px ${FONT}`;ctx.textAlign='center';ctx.fillText('糧',X+CW/2,Y+CW-22);return;}
 ctx.fillStyle=A.style==='三國'?'#b8946a':A.style==='燈守'?'#5a4030':'#6a4a32';ctx.fillRect(X+8,Y+18,CW-16,CW-28);ctx.fillStyle='rgba(255,200,120,.5)';ctx.fillRect(X+CW/2-3,Y+24,6,6);
 const rc=A.style==='燈守'?'#7a6040':P.rf;tkSgRoof(X+5,X+CW-5,Y+19,11,rc,A.style==='燈守'?'#9a8060':P.rh,A.style==='三國');}
function tkSgEng(e,face,t,atk){ctx.save();ctx.scale(face||1,1);
 if(e===0){ctx.fillStyle='#2a1a10';for(const x of[-11,11]){ctx.beginPath();ctx.arc(x,10,5,0,7);ctx.fill();}ctx.fillStyle='#6a4a2a';ctx.beginPath();ctx.moveTo(-17,6);ctx.lineTo(-11,-12);ctx.lineTo(11,-12);ctx.lineTo(17,6);ctx.closePath();ctx.fill();ctx.fillStyle='#8a6a40';ctx.fillRect(-15,-12,30,4);
  const lx=atk?6:0;ctx.fillStyle='#5a3a1a';ctx.fillRect(-6+lx,-3,26,6);ctx.fillStyle='#8a8a90';ctx.beginPath();ctx.moveTo(20+lx,-5);ctx.lineTo(26+lx,0);ctx.lineTo(20+lx,5);ctx.fill();}
 else if(e===1){ctx.fillStyle='#2a1a10';for(const x of[-9,9]){ctx.beginPath();ctx.arc(x,12,4.5,0,7);ctx.fill();}ctx.fillStyle='#7a5530';ctx.fillRect(-11,-36,22,46);ctx.strokeStyle='#3a2410';ctx.lineWidth=1.5;for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(-11,-30+i*7);ctx.lineTo(11,-30+i*7);ctx.stroke();}
  ctx.fillStyle='#5a3a1e';ctx.fillRect(-14,-40,28,6);ctx.fillStyle='#c8323c';ctx.fillRect(10,-52,2,12);ctx.fillRect(12,-52,7,5);}
 else{ctx.fillStyle='#4a3018';ctx.beginPath();ctx.moveTo(-14,12);ctx.lineTo(-4,-12);ctx.lineTo(0,-12);ctx.lineTo(10,12);ctx.closePath();ctx.fill();ctx.fillStyle='#2a1a10';for(const x of[-11,7]){ctx.beginPath();ctx.arc(x,12,4,0,7);ctx.fill();}
  const a=atk?-1.9:-.6+Math.sin(t*1.5)*.05;ctx.save();ctx.translate(-2,-11);ctx.rotate(a);ctx.fillStyle='#7a5530';ctx.fillRect(-4,-2,30,4);ctx.fillStyle='#5a5a5a';ctx.beginPath();ctx.arc(-4,0,5,0,7);ctx.fill();ctx.restore();}
 ctx.restore();}
function tkSgUnit(A,u,X,Y,t){const CW=SG.CW,pl=u.side==='p',now=performance.now(),hit=u.hitT&&now-u.hitT<320,atk=u.atkT&&now-u.atkT<380;
 ctx.save();ctx.translate(X+CW/2,Y+CW/2+4);if(hit)ctx.translate(Math.sin(now/18)*2.2,0);if(atk&&u.eng==null)ctx.translate((u.face||1)*5,0);
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,15,20,6,0,0,7);ctx.fill();
 if(u.cm){ctx.strokeStyle=pl?'rgba(255,214,110,.9)':'rgba(255,120,110,.9)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,15,21,7,0,0,7);ctx.stroke();}
 if(u.eng!=null)tkSgEng(u.eng,u.face,t,atk);
 else{const useF=u.cm&&!u.cm.yokai&&!u.cm.cap&&typeof tkDrawFigure==='function';const set=tkSgSet(A,u.side),im=abImg(set+(atk?'_attack':hit?'_hit':'_idle'))||abImg(set+'_idle'),cnt=u.n>=4?3:u.n>=1.8?2:1,pos=cnt===1?[[0,10]]:cnt===2?[[-9,10],[9,12]]:[[-11,12],[11,12],[0,6]],bob=Math.sin(t*3+u.c+u.r)*.8;
  if(useF){pos.length=Math.min(pos.length,2);pos.forEach(p=>{p[1]-=3;p[0]*=1.25;});}pos.sort((a,b)=>a[1]-b[1]);for(const p of pos){if(useF&&p===pos[pos.length-1]&&pos.length>2)continue;if(im){ctx.save();ctx.translate(p[0],p[1]+bob);ctx.scale(u.face||1,1);const h=u.cm&&p===pos[pos.length-1]?36:31,w=h*im.naturalWidth/im.naturalHeight;ctx.drawImage(im,-w/2,-h*.96,w,h);ctx.restore();}
   else{ctx.fillStyle=pl?'#e06d2b':'#3a78d8';ctx.beginPath();ctx.arc(p[0],p[1]-14,6,0,7);ctx.fill();ctx.fillRect(p[0]-5,p[1]-9,10,10);}}
  if(useF){try{tkDrawFigure(ctx,0,15,40,u.cm.ref||u.cm.name,{face:u.face||1,pose:atk?'attack':hit?'hit':'idle',t:t+u.c*.37,team:u.side});}catch(e){}}
  const fc=pl?'#e06d2b':((A.F&&A.F.c)||'#3a78d8');ctx.fillStyle='#1a1008';ctx.fillRect(-19,-30,2,24);ctx.fillStyle=fc;ctx.beginPath();ctx.moveTo(-17,-30);ctx.lineTo(-5,-28);ctx.lineTo(-17,-20);ctx.closePath();ctx.fill();}
 if(u.acted&&pl&&A.phase==='p'){ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(0,0,22,22,0,0,7);ctx.fill();}
 ctx.restore();}
function tkSgFire(A,X,Y,t,seed){const CW=SG.CW;ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(X+CW/2,Y+CW/2,2,X+CW/2,Y+CW/2,CW*.8);g.addColorStop(0,'rgba(255,140,40,.55)');g.addColorStop(1,'rgba(255,80,20,0)');ctx.fillStyle=g;ctx.fillRect(X-CW*.3,Y-CW*.3,CW*1.6,CW*1.6);ctx.restore();
 for(let i=0;i<3;i++){const fx=X+10+i*12,fy=Y+CW-10,h=16+8*Math.sin(t*11+i*2+seed)+i%2*6;const gr=ctx.createLinearGradient(0,fy-h,0,fy);gr.addColorStop(0,'rgba(255,240,150,.95)');gr.addColorStop(.5,'rgba(255,150,40,.95)');gr.addColorStop(1,'rgba(200,40,20,.9)');ctx.fillStyle=gr;
  ctx.beginPath();ctx.moveTo(fx-7,fy);ctx.quadraticCurveTo(fx-8,fy-h*.5,fx+Math.sin(t*9+i)*3,fy-h);ctx.quadraticCurveTo(fx+8,fy-h*.5,fx+7,fy);ctx.closePath();ctx.fill();}
 for(let i=0;i<2;i++){const k=((t*.5+i*.5+seed*.1)%1);ctx.fillStyle=`rgba(40,36,40,${.35*(1-k)})`;ctx.beginPath();ctx.arc(X+CW/2+Math.sin(k*5+seed)*8,Y+10-k*40,7+k*10,0,7);ctx.fill();}}
function tkSgDraw(A){const t=G.t,now=performance.now(),V=tkSgView(),P=SGP[A.style],CW=SG.CW,TC=SG.TC,TR=SG.TR;tkSgCamFix(A);
 ctx.fillStyle='#0d0a12';ctx.fillRect(0,0,W,H);
 if(!A.duel&&!A.done){const sp=12;let mv=false;if(keys.left){A.cam.x+=sp;mv=true;}if(keys.right){A.cam.x-=sp;mv=true;}if(keys.up){A.cam.y+=sp;mv=true;}if(keys.down){A.cam.y-=sp;mv=true;}if(mv)tkSgCamFix(A);}
 // ---- 地圖（世界座標）----
 ctx.save();rr(ctx,V.x,V.y,V.w,V.h,12);ctx.clip();ctx.fillStyle='#14110e';ctx.fillRect(V.x,V.y,V.w,V.h);ctx.translate(V.x+A.cam.x,V.y+A.cam.y);ctx.scale(A.cam.s,A.cam.s);
 const c0=Math.max(0,Math.floor(-A.cam.x/A.cam.s/CW)-1),c1=Math.min(TC-1,Math.ceil((V.w-A.cam.x)/A.cam.s/CW)+1),r0=Math.max(0,Math.floor(-A.cam.y/A.cam.s/CW)-1),r1=Math.min(TR-1,Math.ceil((V.h-A.cam.y)/A.cam.s/CW)+2);
 for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)tkSgGround(A,c,r,c*CW,r*CW,t,P);
 if(A.phase==='p'&&!A.busy&&!A.done){if(A.mv){for(const[k]of A.mv.reach){const c=k%TC,r=Math.floor(k/TC);ctx.fillStyle='rgba(90,170,255,.30)';ctx.fillRect(c*CW+1,r*CW+1,CW-2,CW-2);}
   const pu=.3+.12*Math.sin(t*6);for(const tg of A.mv.tg){ctx.fillStyle=`rgba(255,70,60,${pu})`;ctx.fillRect(tg.c*CW+1,tg.r*CW+1,CW-2,CW-2);ctx.strokeStyle='#ff6a5a';ctx.lineWidth=2.5;ctx.strokeRect(tg.c*CW+2,tg.r*CW+2,CW-4,CW-4);}}
  if(A.fireMode)for(const f of (A.fireT||[])){ctx.fillStyle=`rgba(255,140,40,${.25+.12*Math.sin(t*6)})`;ctx.fillRect(f.c*CW+1,f.r*CW+1,CW-2,CW-2);ctx.strokeStyle='#ffa040';ctx.lineWidth=2;ctx.strokeRect(f.c*CW+3,f.r*CW+3,CW-6,CW-6);}}
 if(A.sel&&A.sel.n>0){const s=A.sel;ctx.strokeStyle='rgba(255,226,130,.95)';ctx.lineWidth=3;ctx.strokeRect((s.c+(s.ox||0))*CW+2,(s.r+(s.oy||0))*CW+2,CW-4,CW-4);}
 const units=A.my.concat(A.en).filter(u=>u.n>0);
 for(let r=r0;r<=r1;r++){for(let c=c0;c<=c1;c++){const ch=A.M[r][c],X=c*CW,Y=r*CW;
   if(ch==='W')tkSgWall(A,c,r,X,Y,P,14);else if(ch==='T')tkSgTower(A,c,r,X,Y,P,t);else if(ch==='G')tkSgGate(A,c,r,X,Y,P,t);else if(ch==='f')tkSgTree(A,X,Y,c,r,t);else if(ch==='H'||ch==='S')tkSgHouse(A,ch,X,Y,P);
   else if(ch==='K'&&A.M[r][c-1]!=='K'&&(!A.M[r-1]||A.M[r-1][c]!=='K'))tkSgKeep(A,X,Y,P,t);}
  for(const u of units)if(Math.round(u.r+(u.oy||0))===r)tkSgUnit(A,u,(u.c+(u.ox||0))*CW,(u.r+(u.oy||0))*CW,t);}
 for(const key in A.fire){const[c,r]=key.split('_').map(Number);tkSgFire(A,c*CW,r*CW-(tkSgIsW(A,c,r)?14:0),t,c*3+r);}
 A.shots=A.shots.filter(s=>now-s.t<520);for(const s of A.shots){const k=Math.min(1,(now-s.t)/450),x=(s.x1+(s.x2-s.x1)*k+.5)*CW,arc=s.kind==='stone'||s.kind==='fire'?Math.sin(k*Math.PI)*CW*1.6:Math.sin(k*Math.PI)*CW*.4,y=(s.y1+(s.y2-s.y1)*k+.5)*CW-arc;
  if(s.kind==='stone'){ctx.fillStyle='#8a8478';ctx.beginPath();ctx.arc(x,y,6,0,7);ctx.fill();}else if(s.kind==='fire'){ctx.fillStyle='rgba(255,150,40,.95)';ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill();ctx.fillStyle='rgba(255,220,120,.6)';ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.fill();}
  else{const dx=(s.x2-s.x1),dy=(s.y2-s.y1),l=Math.hypot(dx,dy)||1;ctx.strokeStyle='#f3e6c8';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-dx/l*10,y-dy/l*10);ctx.lineTo(x,y);ctx.stroke();}}
 ctx.restore();
 // ---- 畫面座標的標示（任何縮放都清楚）----
 ctx.save();rr(ctx,V.x,V.y,V.w,V.h,12);ctx.clip();const s=A.cam.s;
 for(const key in A.hp){const[c,r]=key.split('_').map(Number),ch=A.M[r][c];if(ch!=='G'&&ch!=='T'&&!(ch==='W'&&A.hp[key]<A.hp0[key]))continue;const[x,y]=tkSgScr(A,(c+.5)*CW,r*CW-16);const w=Math.max(26,CW*s*.8);
  ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(x-w/2-1,y-4,w+2,7);ctx.fillStyle=ch==='G'?'#f0b44c':'#c8c0b0';ctx.fillRect(x-w/2,y-3,w*Math.max(0,A.hp[key])/A.hp0[key],5);}
 for(const u of units){const[x,y]=tkSgScr(A,(u.c+(u.ox||0)+.5)*CW,(u.r+(u.oy||0)+1)*CW-4);const w=Math.max(30,CW*s*.86),k=Math.max(0,Math.min(1,u.n/Math.max(.5,u.n0)));
  ctx.fillStyle='rgba(0,0,0,.72)';ctx.fillRect(x-w/2-1,y-1,w+2,8);ctx.fillStyle=k>.5?'#5ee07a':k>.25?'#f0c040':'#ff5050';ctx.fillRect(x-w/2,y,w*k,3.5);ctx.fillStyle='#7ec8ff';ctx.fillRect(x-w/2,y+4,w*Math.max(0,Math.min(1,u.mor/100)),2.5);
  const ic=tkSgS(u).ic,fc=u.side==='p'?'#c8562a':((A.F&&A.F.c)||'#3a78d8');ctx.fillStyle=fc;rr(ctx,x-w/2-8,y-10,17,17,4);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=1;ctx.stroke();txt(ic,x-w/2+.5,y-1,12,'#fff','center',900);
  if(u.cm&&(u.side==='e'||s>.92||u===A.sel||u.main)){const nm=u.cm.name+(u.lord?'・城主':u.main?'・主將':'')+(u.cm.cap?'（被擒）':u.cm.wound?'（傷）':'');const[nx,ny]=tkSgScr(A,(u.c+(u.ox||0)+.5)*CW,(u.r+(u.oy||0))*CW-4);otxt(nm,nx,ny-10,13,u.side==='p'?'#ffe7b0':'#ffc8c0','#140a10',4,'center');}}
 A.fx=A.fx.filter(f=>now-f.t<1200);for(const f of A.fx){const k=(now-f.t)/1200,[x,y]=tkSgScr(A,(f.c+.5)*CW,f.r*CW);ctx.globalAlpha=1-k*k;otxt(f.txt,x,y-8-k*34,17,f.col,'#140a10',4,'center');ctx.globalAlpha=1;}
 if(A.wea==='雨'||A.wea==='雪'){ctx.strokeStyle=A.wea==='雪'?'rgba(255,255,255,.7)':'rgba(180,200,230,.35)';ctx.fillStyle='rgba(255,255,255,.75)';ctx.lineWidth=1;for(let i=0;i<70;i++){const x=V.x+((i*137+t*(A.wea==='雪'?30:420))%V.w),y=V.y+((i*89+t*(A.wea==='雪'?60:700))%V.h);if(A.wea==='雪'){ctx.beginPath();ctx.arc(x,y,1.6,0,7);ctx.fill();}else{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+12);ctx.stroke();}}}
 if(A.wea==='強風'){const Wd=SG_WIND[A.wind];ctx.strokeStyle='rgba(230,220,200,.18)';ctx.lineWidth=1.5;for(let i=0;i<14;i++){const x=V.x+((i*211+t*260*(Wd[0]||.2))%V.w+V.w)%V.w,y=V.y+((i*97+t*260*(Wd[1]||.1))%V.h+V.h)%V.h;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Wd[0]*30,y-Wd[1]*30);ctx.stroke();}}
 const vg=ctx.createRadialGradient(V.x+V.w/2,V.y+V.h/2,Math.min(V.w,V.h)*.45,V.x+V.w/2,V.y+V.h/2,Math.max(V.w,V.h)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.45)');ctx.fillStyle=vg;ctx.fillRect(V.x,V.y,V.w,V.h);
 ctx.restore();rr(ctx,V.x,V.y,V.w,V.h,12);ctx.strokeStyle='rgba(240,180,76,.5)';ctx.lineWidth=2;ctx.stroke();
 // ---- 點地圖、縮放鈕 ----
 if(!A.duel&&!A.done)zone('sgmap',V.x,V.y,V.w,V.h,()=>{const u=SG.up;SG.up=null;if(!u||u.moved)return;const[c,r]=tkSgToTile(A,u.x,u.y);tkSgClick(A,c,r);});
 const hd=A.done?'戰鬥結束':A.phase==='p'?(A.busy?'行動中…':'我軍行動'):'敵軍行動',Wd=SG_WIND[A.wind||0];
 rr(ctx,V.x+10,V.y+10,Math.min(V.w-20,430),40,20);ctx.fillStyle='rgba(14,10,18,.82)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.45)';ctx.lineWidth=1.5;ctx.stroke();
 txt(`第 ${A.day} 日`,V.x+26,V.y+30,18,'#ffe7b0','left',900);txt(A.wea,V.x+116,V.y+30,17,A.wea==='雨'||A.wea==='雪'?'#9ec8ff':A.wea==='強風'?'#e8d8a0':'#f3e6c8','left',800);
 {const ax=V.x+186,ay=V.y+30;ctx.save();ctx.translate(ax,ay);ctx.rotate(Math.atan2(Wd[1],Wd[0]));ctx.strokeStyle='#f0b44c';ctx.fillStyle='#f0b44c';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(7,0);ctx.stroke();ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(3,-5);ctx.lineTo(3,5);ctx.fill();ctx.restore();txt(Wd[2]+'風',ax+16,ay,16,'#f0c878','left',700);}
 txt(hd,V.x+Math.min(V.w-20,430)-6,V.y+30,16,A.phase==='p'?'#a8e0a8':'#ffb0a0','right',800);
 if(!A.duel&&!A.done){const zb=V.y+V.h-58;button('sgzi',V.x+10,zb,48,48,'＋',()=>{tkSgZoom(A,A.cam.s*1.25,V.x+V.w/2,V.y+V.h/2);},{size:24});button('sgzo',V.x+64,zb,48,48,'－',()=>{tkSgZoom(A,A.cam.s/1.25,V.x+V.w/2,V.y+V.h/2);},{size:24});
  button('sgzf',V.x+118,zb,74,48,'全圖',()=>{A.cam.s=.01;tkSgCamFix(A);},{size:17});
  if(G.usingTouch===false||!G.usingTouch)txt('拖曳平移・滾輪縮放',V.x+204,zb+24,14,'rgba(243,230,200,.55)','left',700);}
 tkSgPanel(A,V);
 if(A.done)tkSgDrawEnd(A,V);
 if(A.duel)tkSgDrawDuel(A);
 else if(A.auto&&A.phase==='p'&&!A.busy&&!A.done){A.busy=true;tkSgAuto(A);}
 if(pressed.back&&!A.duel&&!A.done){if(A.fireMode)A.fireMode=false;else{A.sel=null;A.mv=null;}}}
function tkSgPanel(A,V){const PX=V.PX,PW=V.PW,x=PX+14,w=PW-28,P=SGP[A.style];rr(ctx,PX,8,PW,H-16,14);ctx.fillStyle='rgba(20,14,28,.94)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.6)';ctx.lineWidth=2;ctx.stroke();
 fitTxt(A.title,x,34,w,22,'#ffe7b0','left',900);const lord=A.en.find(u=>u.lord);fitTxt(`${A.style}之城・${P.K}　城主 ${lord&&lord.cm?lord.cm.name:'—'}${lord&&lord.cm&&lord.cm.cap?'（被擒）':lord&&lord.n<=0?'（敗走）':''}`,x,60,w,15,'#c8b898');
 let y=78;const bar=(lb,v,m,col,tx)=>{txt(lb,x,y+10,15,'#e8dcc0','left',800);tkBar(x+84,y+1,w-84,18,v,m,col,tx);y+=25;};
 bar('我軍兵糧',A.sup,A.sup0,A.sup<=3?'#e05050':'#e0a040',`${Math.max(0,A.sup)} 日`);bar('城內存糧',A.esup,A.esup0,'#a08060',`${Math.max(0,A.esup)} 日`);
 const mm=tkSgAvgMor(A.my),em=tkSgAvgMor(A.en);bar('我軍士氣',mm,100,'#e06d2b',String(Math.round(mm)));bar('守軍士氣',em,100,(A.F&&A.F.c)||'#3a78d8',String(Math.round(em)));
 const myN=Math.round(A.my.filter(u=>u.eng==null).reduce((a,u)=>a+Math.max(0,u.n),0)*100),enN=Math.round(A.en.reduce((a,u)=>a+Math.max(0,u.n),0)*100);txt(`我軍 ${myN} 兵`,x,y+10,16,'#ffb89a','left',900);txt(`守軍 ${enN} 兵`,x+w,y+10,16,'#a8c8ff','right',900);y+=26;
 // 小地圖
 const mh=Math.min(118,Math.round(w*SG.TR/SG.TC)),mw=Math.round(mh*SG.TC/SG.TR),mx=x+(w-mw)/2,my=y;ctx.fillStyle='#000';ctx.fillRect(mx-2,my-2,mw+4,mh+4);const q=mw/SG.TC;
 for(let r=0;r<SG.TR;r++)for(let c=0;c<SG.TC;c++){const ch=A.M[r][c];ctx.fillStyle=ch==='W'||ch==='T'?'#b8b0a0':ch==='G'?'#f0b44c':ch==='K'?'#ffe7b0':ch==='m'?'#1d4058':ch==='H'||ch==='S'?'#6a4a32':ch==='r'?'#6a6258':ch==='a'?'#2e2926':A.IN[r][c]?'#5a5244':ch==='f'?'#24361f':'#34402b';ctx.fillRect(mx+c*q,my+r*q,q+.4,q+.4);}
 for(const k in A.fire){const[c,r]=k.split('_').map(Number);ctx.fillStyle='#ff7a30';ctx.fillRect(mx+c*q,my+r*q,q,q);}
 for(const u of A.my.concat(A.en))if(u.n>0){ctx.fillStyle=u.side==='p'?'#ff8a50':'#7ab0ff';ctx.beginPath();ctx.arc(mx+(u.c+.5)*q,my+(u.r+.5)*q,u.cm?q*.6:q*.42,0,7);ctx.fill();}
 const cs=A.cam.s,vx=-A.cam.x/cs/SG.CW*q,vy=-A.cam.y/cs/SG.CW*q,vw=V.w/cs/SG.CW*q,vh=V.h/cs/SG.CW*q;ctx.strokeStyle='#fff3d0';ctx.lineWidth=1.5;ctx.strokeRect(mx+Math.max(0,vx),my+Math.max(0,vy),Math.min(mw,vw),Math.min(mh,vh));
 if(!A.duel&&!A.done)zone('sgmini',mx,my,mw,mh,()=>{const p=SG.lastUp;if(!p)return;if(A.cam.s<.9)A.cam.s=1.05;tkSgCenter(A,(p.x-mx)/q-.5,(p.y-my)/q-.5);});
 y+=mh+12;
 // 選取資訊
 const sel=A.sel&&A.sel.n>0?A.sel:null;rr(ctx,x-4,y,w+8,112,10);ctx.fillStyle='rgba(0,0,0,.3)';ctx.fill();
 if(sel){const S=tkSgS(sel),ter=SGT[A.M[sel.r][sel.c]];const nm=(sel.cm?sel.cm.name+'隊':'')+'　'+S.nm;fitTxt(nm,x+6,y+18,w-12,18,sel.side==='p'?'#ffd0b0':'#c0d8ff','left',900);
  if(sel.cm)fitTxt(`武 ${sel.cm.wu}　智 ${sel.cm.zhi}　統 ${sel.cm.tong}${sel.cm.wound?'　負傷':''}${sel.lord?'　城主':sel.main?'　主將':''}`,x+6,y+42,w-12,15,'#f0c878');
  else if(sel.eng!=null)fitTxt(SG_ENG[sel.eng].d,x+6,y+42,w-12,15,'#f0c878');else fitTxt('克制：'+UBEAT[sel.t].map(v=>UNITS[v][0]).join('、'),x+6,y+42,w-12,15,'#a8e0a8');
  fitTxt(`兵 ${Math.round(sel.n*100)}／${Math.round(sel.n0*100)}　士氣 ${Math.round(sel.mor)}　${ter?ter.n:''}`,x+6,y+66,w-12,15,'#e8e0d0');
  fitTxt(`攻${S.atk} 防${S.df} 移${S.mv} 射程${S.min?S.min+'～':''}${S.rg}`,x+6,y+90,w-12,15,'#b8c0d0');}
 else if(A.selT){const ch=A.M[A.selT.r][A.selT.c],k=tkSgK(A.selT.c,A.selT.r);const nm=ch==='T'?P.T:ch==='K'?P.K:ch==='W'?P.W:ch==='G'?((A.gates.find(g=>g.c===A.selT.c&&g.r===A.selT.r)||{}).nm||P.G):SGT[ch].n;
  fitTxt(nm+(A.fire[k]?'（燃燒中）':''),x+6,y+18,w-12,18,'#ffe7b0','left',900);if(A.hp[k]!=null)fitTxt(`耐久 ${A.hp[k]}／${A.hp0[k]}`,x+6,y+44,w-12,16,'#e8e0d0');
  fitTxt(ch==='K'?'我軍部隊踏入即攻陷城池':ch==='G'?'衝車傷害最大，破門守軍動搖':ch==='T'?'每日向 3 格內放箭':ch==='W'?'投石可擊出缺口':ch==='S'?'燒毀可削減城內存糧':tkSgFlam(A,ch)?'可燃：火攻會順風延燒':'移動成本 '+SGT[ch].mv,x+6,y+70,w-12,15,'#b8c0d0');}
 else{tkWrap('點我軍部隊：藍格移動、紅格攻擊。衝車撞門、投石破牆、井闌越牆射擊；弓・砲可火攻，順風延燒。',x+6,y+16,w-12,15,'#c8c0b0',1.4);}
 y+=122;
 // 指令
 const dis=A.phase!=='p'||A.busy||!!A.done||!!A.duel,bw=(w-10)/2,bh=46;const su=sel&&sel.side==='p'&&!sel.acted?sel:null,foe=su?tkSgDuelFoe(A,su):null;
 button('sgfire',x,y,bw,bh,A.fireMode?'取消火攻':'🔥 火攻',()=>{if(!su||!tkSgCanFire(su))return;if(A.fireMode){A.fireMode=false;return;}A.fireT=tkSgFireTargets(A,su);if(!A.fireT.length){toast('射程內沒有可燃目標',1400);return;}A.fireMode=true;SFX.sel();},{size:17,disabled:dis||!su||!tkSgCanFire(su),sel:!!A.fireMode});
 button('sgduel',x+bw+10,y,bw,bh,'⚔ 一騎打',()=>{if(!foe)return;A.busy=true;tkSgDuelStart(A,su,foe,false).then(()=>{su.acted=true;A.busy=false;if(!A.done&&A.my.every(z=>z.n<=0||z.acted))tkSgEnemyPhase(A);});},{size:17,disabled:dis||!foe,sel:!!foe&&!dis});
 y+=bh+8;
 button('sgwait',x,y,bw,bh,'待機',()=>{if(su){su.acted=true;A.sel=null;A.mv=null;A.fireMode=false;SFX.sel();if(A.my.every(z=>z.n<=0||z.acted))tkSgEnemyPhase(A);}},{size:17,disabled:dis||!su});
 button('sgend',x+bw+10,y,bw,bh,'結束本日',()=>{if(dis)return;SFX.ok();tkSgEnemyPhase(A);},{size:17,disabled:dis});
 y+=bh+8;
 button('sgauto',x,y,bw,bh,A.auto?'自動：開':'自動：關',()=>{A.auto=!A.auto;G.autoB=A.auto;SFX.sel();},{size:16,sel:!!A.auto,disabled:!!A.done});
 button('sgret',x+bw+10,y,bw,bh,'撤退',()=>{if(!A.busy&&!A.done&&!A.duel)tkSgFinish(A,2,'下令撤退，全軍退兵。');},{size:16,disabled:dis});
 y+=bh+10;
 const lines=Math.max(1,Math.floor((H-24-y)/21)),L=[];ctx.font=`700 14px ${FONT}`;for(const l of A.log.slice(-lines)){let cur='';const last=l===A.log[A.log.length-1];for(const chr of l){if(ctx.measureText(cur+chr).width>w){L.push([cur,last]);cur=chr;}else cur+=chr;}L.push([cur,last]);}
 L.slice(-lines).forEach((l,i)=>txt(l[0],x,y+10+i*21,14,l[1]?'#fff3d0':'#b8a890','left',700));}
function tkSgDrawEnd(A,V){ctx.fillStyle='rgba(6,4,10,.6)';ctx.fillRect(0,0,W,H);const w=Math.min(720,W-60),h=Math.min(360,110+A.res.length*30+80),x=W/2-w/2,y=H/2-h/2;tkPanel(x,y,w,h,A.done===1?'攻城成功':'攻城失敗');
 otxt(A.done===1?'城池陷落！':'撤軍……',W/2,y+58,38,A.done===1?'#ffd878':'#c8a0a0','#1a0a10',6,'center');let yy=y+100;for(const l of A.res)yy=tkWrap(l,x+40,yy,w-80,17);
 button('sgx',W/2-90,y+h-66,180,52,'結束',()=>{SG.ptrs.clear();SG.drag=null;G.overlay=A.back||null;SFX.ok();},{size:20,sel:true});if(pressed.ok)G.overlay=A.back||null;}
function tkSgDrawSafe(A){try{tkSgDraw(A);}catch(e){if(!A._err){A._err=1;console.error('TKSG draw '+e.message+' '+(e.stack||'').split('\n')[1]);}}}
// ---- 掛勾 ----
tkReg({id:'siege',ov:{tksiege:tkSgDrawSafe}});
{const _abs=abStart;abStart=function(opt){try{if(opt&&opt.siege)return tkSiegeStart(opt);}catch(e){console.error('TKSG start '+e.message);}return _abs.apply(this,arguments);};}
