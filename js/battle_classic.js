// ================= 欄位（邏輯） =================
function fieldUpdate(dt){const p=G.player,m=G.map;
 if(G.choiceQ&&G.choiceQ.length&&!G.monthMsgs&&!G.dialog&&!G.overlay&&!G.trans){openDiplo(G.choiceQ.shift());}
 if(G.storyQ&&G.storyQ.length&&!G.monthMsgs&&!G.dialog&&!G.overlay&&!G.trans){const q=G.storyQ.shift();say(q[0],q[1]);}
 if(G.monthMsgs&&!G.dialog&&!G.overlay&&!G.trans){const mm=G.monthMsgs;G.monthMsgs=null;say('月結算',mm);}
 if(G.dialog||G.overlay||G.trans){p.moving=false;return;}
 let mx=0,my=0;if(keys.left)mx-=1;if(keys.right)mx+=1;if(keys.up)my-=1;if(keys.down)my+=1;
 if(joy.active){mx=joy.dx;my=joy.dy;}
 const l=Math.hypot(mx,my);if(l>1){mx/=l;my/=l;}
 const sp=230;let moved=false;
 if(l>.15){const nx=p.x+mx*sp*dt,ny=p.y+my*sp*dt;if(!blocked(nx,p.y)){p.x=nx;moved=true;}if(!blocked(p.x,ny)){p.y=ny;moved=true;}p.ang=Math.atan2(mx,my);}
 p.moving=moved&&l>.15;if(m.id===-2&&p.moving&&G.safeT<=0)worldEvent(dt);if(p.moving){p.walk+=dt;p.trail.unshift({x:p.x,y:p.y});if(p.trail.length>80)p.trail.pop();}
 G.safeT=Math.max(0,G.safeT-dt);
 G.near=null;let bd=1e9;for(const e of m.ents){if(e.type==='enemy'||e.opened||(e.type==='boss'))continue;const d=dist(p.x,p.y,e.x,e.y);const r=e.type==='shrine'?96:e.type==='gate'||e.type==='dungeon'||e.type==='seal'||e.type==='castle'?90:e.type==='exit'?72:74;if(d<r&&d<bd){bd=d;G.near=e;}}
 if(pressed.ok&&G.near){interact(G.near);pressed={};return;}
 if(pressed.menu||pressed.back){G.overlay={type:'menu',tab:0,cur:0};SFX.ok();pressed={};return;}
 for(const e of m.ents){if(e.type!=='enemy'||e.dead)continue;e.stun=Math.max(0,e.stun-dt);const d=dist(p.x,p.y,e.x,e.y);
  if(d<230&&e.stun<=0&&G.safeT<=0){const a=Math.atan2(p.y-e.y,p.x-e.x);e.vx=Math.cos(a)*125;e.vy=Math.sin(a)*125;}
  else{e.wt-=dt;if(e.wt<=0){e.wt=rnd(1,2.5);const a=rnd(Math.PI*2);const s=rnd()<.3?0:55;e.vx=Math.cos(a)*s;e.vy=Math.sin(a)*s;if(dist(e.x,e.y,e.hx,e.hy)>150){const b=Math.atan2(e.hy-e.y,e.hx-e.x);e.vx=Math.cos(b)*55;e.vy=Math.sin(b)*55;}}}
  const nx=e.x+e.vx*dt,ny=e.y+e.vy*dt;if(!solidAt(nx,ny)&&!solidAt(nx+(e.vx>0?14:-14),ny))e.x=nx;if(!solidAt(e.x,ny+(e.vy>0?10:-10)))e.y=ny;
  if(d<40&&e.stun<=0&&G.safeT<=0&&!CHEAT.noenc){if(e.elite!=null&&ELITE_LINES[e.elite]){p.x-=Math.sign(e.x-p.x||1)*24;say('【精英】'+ELITES[e.elite].n,[ELITE_LINES[e.elite][0]],()=>startBattle(e));return;}startBattle(e);return;}}
 for(const e of m.ents)if(e.type==='boss'&&!e.defeated&&dist(p.x,p.y,e.x,e.y)<70){p.x-=20;say(e.name,bossLine(m.id),()=>startBattle(e,true));return;}}
function bossLine(id){return AREAS[id-1].pre;}
function interact(e){SFX.ok();
 if(e.type==='npc')e.talk();
 else if(e.type==='shrine'&&e.name==='祖靈祠'){for(const h of G.roster){const s=heroStats(h);h.hp=s.hp;h.sp=s.sp;h.status={};}advanceDay();saveGame();SFX.heal();G.overlay={type:'lineage',cur:0};}
 else if(e.type==='landmark')landmarkAct(e);
 else if(e.type==='switch')mechAct(e);
 else if(e.type==='seal'){const M=G.map.mech;say(e.name,[`通往頭目的路被「${e.name}」封住了。`,`在迷宮裡找到並啟動 ${M.need} 座「${MAZE_MECH[G.area-1][1]}」就能打開（目前 ${M.on}/${M.need}）。`]);}
 else if(e.type==='shrine'){for(const h of G.roster){const s=heroStats(h);h.hp=s.hp;h.sp=s.sp;h.status={};}advanceDay();const ok=saveGame();SFX.heal();say('燈守神社',['神社的燈火溫暖地照著你們……','全員體力與技力完全回復了！',ok?'旅程已記錄（存檔完成）。':'（此瀏覽器無法存檔，但仍可繼續遊玩）']);}
 else if(e.type==='gate'){transition(()=>enterMap(-2,'town'),'大地圖');}
 else if(e.type==='castle'){openFamily(e.fi);}
 else if(e.type==='dungeon'){const A=AREAS[e.ai-1];if(G.beaten>=e.ai-1)transition(()=>enterMap(e.ai),A.name);else{SFX.no();say('封印',['這座迷宮被蝕月的結界封住了。','需先奪回「'+AREAS[e.ai-2].flame+'」才能進入。']);}}
 else if(e.type==='exit'){transition(()=>enterMap(e.to===undefined?0:e.to,e.from),e.name);}
 else if(e.type==='chest'){e.opened=true;G.chests[e.id]=1;SFX.open();const[k,n]=e.loot;if(k==='gold'){G.gold+=n;toast(`獲得 ${n} 文錢`);}else if(k==='eq'){addInv(n);toast(`獲得裝備「${n}」！`,2400);}else{G.items[k]=(G.items[k]||0)+n;toast(`獲得 ${ITEMS[k].n} ×${n}`);}}}
function fieldHUD(){const m=G.map;
 // 3D 標籤與提示
 if(R&&R.world){for(const o of m.obs){if(o.label){const q=proj(o.x+o.w/2,o.y+o.h-6,(o._h||100)-10);if(q.vis&&q.x>-60&&q.x<W+60&&q.y>0&&q.y<H){ctx.font=`900 18px ${FONT}`;const w=ctx.measureText(o.label).width+26;rr(ctx,q.x-w/2,q.y-16,w,32,5);ctx.fillStyle='#f6ead0';ctx.fill();ctx.strokeStyle='#5a3a24';ctx.lineWidth=2.5;ctx.stroke();txt(o.label,q.x,q.y+1,18,'#3a2414','center',900);}}}
  for(const e of m.ents){if(e.type==='boss'&&!e.defeated){const q=proj(e.x,e.y,200);if(q.vis&&q.x>0&&q.x<W)otxt(e.name,q.x,q.y,20,'#f0d0ff','#1a0a24',5);}
   if((e.type==='gate'||e.type==='exit'||e.type==='shrine')&&G.near!==e){const q=proj(e.x,e.y,e.type==='shrine'?120:100);if(q.vis&&q.x>0&&q.x<W)otxt(e.name,q.x,q.y,16,'#f3e6c8','#1a1020',4);}
   if(e.type==='landmark'&&(e.k==='關所'||e.k==='渡口')&&G.near!==e){const q=proj(e.x,e.y,110);if(q.vis&&q.x>0&&q.x<W)otxt(e.name,q.x,q.y,16,'#f3e6c8','#1a1020',4);}
   if(e.type==='dungeon'&&G.near!==e){const A=AREAS[e.ai-1];const open=G.beaten>=e.ai-1;const q=proj(e.x,e.y,130);if(q.vis&&q.x>0&&q.x<W){otxt(open?A.name:'？？？（封印）',q.x,q.y,18,open?'#ffe6b0':'#d0b0ff','#1a1020',5);if(open)otxt('Lv '+A.lv[0]+'～'+A.lv[1]+(G.beaten>=e.ai?'　已奪回':''),q.x,q.y+22,13,'#f3e6c8','#1a1020',4);}}}
  if(G.near&&!G.dialog&&!G.overlay){const e=G.near;const lab=e.type==='npc'?'對話':e.type==='chest'?'開啟寶箱':e.type==='shrine'?'參拜（回復・存檔）':e.type==='gate'?'前往大地圖':e.type==='exit'?(e.to===-2?'返回大地圖':'進入'+e.name):e.type==='dungeon'?(G.beaten>=e.ai-1?'進入迷宮':'查看封印'):e.type==='landmark'?({城:'領地經營',宿場:'投宿',關所:'打聽情報',渡口:'乘船',山寺:'參拜'}[e.k]):e.type==='castle'?'拜訪「'+e.name+'」':e.type==='switch'?(e.on?'已啟動':'啟動機關'):e.type==='seal'?'查看封印':'';const q=proj(e.x,e.y,e.type==='npc'?105:e.type==='shrine'?130:e.type==='chest'?60:110);const yy=q.y+Math.sin(G.t*5)*3;ctx.font=`700 18px ${FONT}`;const w=ctx.measureText(lab).width+46;rr(ctx,q.x-w/2,yy-17,w,34,17);ctx.fillStyle='rgba(20,14,28,.88)';ctx.fill();ctx.strokeStyle='#f0b44c';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#f0b44c';ell(ctx,q.x-w/2+17,yy,11,11);ctx.fill();txt('A',q.x-w/2+17,yy+1,14,'#2a1a10','center',900);txt(lab,q.x-w/2+33,yy+1,18,'#f3e6c8','left');}}
 const vg=ctx.createRadialGradient(W/2,H/2,H*.5,W/2,H/2,H*1.0);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(10,5,20,.45)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 ctx.font=`900 22px ${FONT}`;const nw=ctx.measureText(m.name).width+40;rr(ctx,24,20,nw,40,8);ctx.fillStyle='rgba(20,14,28,.82)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.6)';ctx.lineWidth=2;ctx.stroke();txt(m.name,44,41,22,'#f3e6c8');
 rr(ctx,30+nw,24,330,32,6);ctx.fillStyle='rgba(20,14,28,.7)';ctx.fill();txt(`文錢 ${G.gold}　${calStr()}　${rankName()}`,42+nw,41,15,'#f0c878');
 G.party.forEach((h,i)=>{const s=heroStats(h);const x=24+i*150,y=72;rr(ctx,x,y,140,34,6);ctx.fillStyle='rgba(20,14,28,.75)';ctx.fill();txt(h.name,x+8,y+11,13,h.hp>0?'#f3e6c8':'#a05050');txt('Lv'+h.lv,x+132,y+11,12,'#f0c878','right');bar(x+8,y+21,124,7,h.hp/s.hp,h.hp/s.hp<.3?'#e84a4a':'#5ad07a');});
 if(m.id===-2)worldMini(m);else if(m.id>0){mazeMini(m);drawClock();}
 button('menu',W-148,20,124,48,'☰ 選單',()=>{G.overlay={type:'menu',tab:0,cur:0};SFX.ok();});button('life',W-466,20,116,48,'人生',()=>{G.overlay={type:'life',cur:0};SFX.ok();},{size:18});if(m.id===-2||m.id===0){button('tenka',W-338,20,116,48,'天下圖',()=>{G.overlay={type:'tenka',cur:Math.max(0,kuniHere())};SFX.ok();},{size:18});button('wmwalk',W-684,20,116,48,'行走',()=>openWmap(),{size:18});}
 button('dnav',W-300,76,152,40,G.dnav?'導航中…':'自動導航',()=>{G.dnav=!G.dnav;G.dn=null;toast(G.dnav?'自動導航：前往任務目標':'自動導航：關',1500);SFX.sel();},{size:17,sel:!!G.dnav});button('jobhud',W-148,74,124,40,'職業',()=>{G.overlay={type:'job',cur:0};SFX.ok();},{size:17});if(!(G.map&&G.map.id>0))button('learnhud',W-448,76,140,40,'學技能',()=>{G.overlay={type:'learn',cur:0,hi:0,tab:0};SFX.ok();},{size:17});if(G.map&&G.map.id>0){button('leave',184,162,124,40,'離開迷宮',()=>{SFX.ok();leaveDungeon();},{size:17});button('grind',24,162,152,40,G.grind?'練功中…':'自動練功',()=>{G.grind=!G.grind;G.dnav=false;G.gr=null;toast(G.grind?'自動練功：自動找敵人戰鬥':'自動練功：關',1600);SFX.sel();},{size:17,sel:!!G.grind});}button('mute',W-212,20,52,48,MUTE?'♪×':'♪',toggleMute,{size:20});button('fit',W-556,20,84,48,FILL?'滿版':'原版',()=>setFill(!FILL),{size:17,sel:FILL});
 if(!R)txt('（此裝置不支援 3D，已使用簡易畫面）',W/2,H/2,20,'#f3e6c8','center');
 if(G.usingTouch){const bx=joy.active?joy.bx:150,by=joy.active?joy.by:H-150;ctx.globalAlpha=joy.active?.9:.5;ctx.fillStyle='rgba(20,14,28,.5)';ell(ctx,bx,by,76,76);ctx.fill();ctx.strokeStyle='rgba(240,180,76,.75)';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#f0b44c';ell(ctx,bx+joy.dx*60,by+joy.dy*60,32,32);ctx.fill();ctx.globalAlpha=1;
  if(!joy.active)otxt('左側拖曳移動',150,H-50,15,'#f3e6c8','#1a1020',4);
  UI.push({id:'abtn',x:W-200,y:H-200,w:160,h:160,cb:()=>{if(G.near&&!G.dialog&&!G.overlay)interact(G.near);}});
  const on=!!G.near;ctx.globalAlpha=on?1:.5;ctx.fillStyle=G.downBtn==='abtn'?'#ffd890':'#f0b44c';ell(ctx,W-120,H-120,52,52);ctx.fill();ctx.strokeStyle='#fff3d0';ctx.lineWidth=3;ctx.stroke();txt('A',W-120,H-124,30,'#2a1a10','center',900);txt('調查',W-120,H-96,14,'#2a1a10','center');ctx.globalAlpha=1;}
 else otxt('方向鍵／WASD 移動　Enter 調查　Esc 選單',W/2,H-28,16,'#f3e6c8','#1a1020',4);}
function toggleMute(){MUTE=!MUTE;try{localStorage.setItem('tms_mute',MUTE?'1':'0')}catch(e){}if(!MUTE){audioOn();SFX.ok();}}

// ================= 轉場（和紙濃墨斜斬：380ms、-22°） =================
function transition(fn,label,style='ink'){if(G.trans)return;G.trans={t:0,fn,done:false,label,style};}
function transUpdate(dt){const T=G.trans;if(!T)return;T.t+=dt;if(!T.done&&T.t>=.42){T.done=true;T.fn();}if(T.t>=1)G.trans=null;}
function transDraw(){const T=G.trans;if(!T)return;const k=T.t<.42?T.t/.42:1-(T.t-.42)/.58;
 ctx.save();if(T.style==='slash'){ctx.translate(W/2,H/2);ctx.rotate(-22*Math.PI/180);ctx.fillStyle='#0a0610';const o=k;ctx.fillRect(-W*1.2,-H*1.2,W*2.4*o,H*2.4);if(T.t<.45){ctx.strokeStyle='#fff3d0';ctx.lineWidth=12*(1-k)+3;ctx.beginPath();ctx.moveTo(-W*1.2+W*2.4*o,-H*1.2);ctx.lineTo(-W*1.2+W*2.4*o,H*1.2);ctx.stroke();}ctx.setTransform(1,0,0,1,0,0);ctx.setTransform(DPR*SC,0,0,DPR*SC,DPR*OX,DPR*OY);}
 else{ctx.fillStyle=`rgba(10,6,16,${k})`;ctx.fillRect(0,0,W,H);}
 if(T.label&&k>.6){ctx.globalAlpha=(k-.6)/.4;otxt(T.label,W/2,H/2,44,'#f3e6c8','#0a0610',6,'center',SERIF);}ctx.restore();}

// ================= 戰鬥 =================
let B=null;
const PPOS=[[440,330],[410,460],[260,300],[230,430]];
const EPOS=[[860,320],[840,460],[1060,290],[1040,430]];
function startBattle(ent,boss=false){G.barea=(!boss&&ent&&ent.area)||G.area;const A=AREAS[G.barea-1];const ens=[];
 if(boss){const b=makeEnemy(null,A.boss.lv,A.boss);b.x=960;b.y=420;b.slot=0;ens.push(b);if(G.barea>=2){for(let i=0;i<2;i++){const e=makeEnemy(pick(A.pool),A.lv[1],null);e.x=1150;e.y=[290,470][i];e.size=.8;e.slot=2+i;ens.push(e);}}}
 else{const n=ent&&ent.elite!=null?1:clamp(ri(1,3)+(G.barea>=3?1:0),1,4);for(let i=0;i<n;i++){const k=i===0?ent.kind:pick(A.pool);const e=(i===0&&ent.elite!=null)?makeElite(ent.elite,A):makeEnemy(k,ri(A.lv[0],A.lv[1]),null);e.x=EPOS[i][0];e.y=EPOS[i][1];if(e.elite){e.x=960;e.y=420;}e.slot=i;ens.push(e);}}
 ens.forEach((e,i)=>{e.seed=i*1.7;});
 const first=Math.max(0,...G.party.map(h=>heroFx(h).first||0));
 B={ens,ent,boss,state:'intro',t:0,actor:-1,cmds:[],menu:'main',cur:0,tcur:0,fx:[],pops:[],msg:'',msgT:0,round:1,cut:null,result:null,theme:A.id,firstStrike:!boss&&rnd()<.12+first};
 G.party.forEach((h,i)=>{const pp=PPOS[Math.min(i,PPOS.length-1)];h.x=pp[0]-(rowOf(h)==='b'?70:0);h.y=pp[1];h.ox=0;h.oy=0;h.pose='idle';h.flash=0;h.status={};});
 if(G.bless>0){G.bless--;for(const h of G.party)h.gauge=Math.min(100,(h.gauge||0)+40);}if(G.festAtk>0){G.festAtk--;for(const h of G.party)h.status.atk=99;}if(G.facBuff&&G.facBuff.n>0){G.facBuff.n--;for(const h of G.party){if(G.facBuff.t!=='def')h.status.atk=99;if(G.facBuff.t!=='atk')h.status.def=99;}}if(G.festGauge){for(const h of G.party)h.gauge=Math.min(100,(h.gauge||0)+G.festGauge);G.festGauge=0;}
 B.red=clockRed();slotInit();if(B.red&&B.slot)B.slot.g*=2;playSong(boss?'boss':'battle');SFX.cut();
 transition(()=>{G.scene='battle';B.state='intro';B.t=0;},'','slash');}
function aliveP(){return G.party.filter(h=>h.hp>0);}
function aliveE(){return B.ens.filter(e=>e.hp>0);}
function popup(x,y,s,col='#fff',size=34,stamp){B.pops.push({x,y,s,col,size,t:0,stamp});}
function burst(x,y,col,n=16,sp=220,r=5,grav=300){for(let i=0;i<n;i++){const a=rnd(Math.PI*2),v=rnd(sp*.3,sp);B.fx.push({type:'p',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,g:grav,life:rnd(.4,.8),max:.8,col,r:rnd(r*.5,r)});}}
// 敵人陣亡濃墨爆散：14 團、擴散 90px、680ms
function inkBurst(x,y,s=1){for(let i=0;i<14;i++){const a=i/14*Math.PI*2+rnd(.3),v=rnd(60,130)*s;B.fx.push({type:'ink',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.68,max:.68,r:rnd(18,34)*s});}}
function msg(s,t=1.2){B.msg=s;B.msgT=t;}
function battleUpdate(dt){B.t+=dt;
 B.zoom=lerp(B.zoom||1,B.ztarget||1,Math.min(1,dt*9));if(B.banner){B.banner.t+=dt;if(B.banner.t>1.3)B.banner=null;}for(const f of B.fx){f.life-=dt;if(f.type==='p'||f.type==='ink'){f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.g)f.vy+=f.g*dt;if(f.type==='ink'){f.vx*=.92;f.vy*=.92;}}else if(f.type==='proj'){f.k=Math.min(1,f.k+dt/f.dur);}}
 B.fx=B.fx.filter(f=>f.life>0);for(const p of B.pops)p.t+=dt;B.pops=B.pops.filter(p=>p.t<1.1);
 for(const e of B.ens)e.flash=Math.max(0,e.flash-dt);for(const h of G.party)h.flash=Math.max(0,(h.flash||0)-dt);
 if(B.msgT>0)B.msgT-=dt;if(B.cut)B.cut.t+=dt;
 if(B.state==='intro'&&B.t>.9){if(B.firstStrike)msg('先制攻擊！敵人措手不及',1.4);else msg(B.boss?`${B.ens[0].name} 出現了！`:'妖怪出現了！',1.2);B.state='cmd';B.actor=-1;nextActor();}
 if(B.state==='cmd')cmdInput();
 if((B.state==='win'||B.state==='lose')&&B.t>.8&&pressed.ok)endBattle();}
function nextActor(){let i=B.actor+1;while(i<G.party.length&&(G.party[i].hp<=0||(B.cmds[i]&&B.cmds[i].kind==='cpart')))i++;if(i>=G.party.length){runRound();return;}B.actor=i;B.menu='main';B.cur=0;B.cmds[i]=null;}
function prevActor(){let i=B.actor-1;while(i>=0&&(G.party[i].hp<=0||(B.cmds[i]&&B.cmds[i].kind==='cpart')))i--;if(i<0)return;if(B.cmds[i]&&B.cmds[i].kind==='combo')B.cmds[B.cmds[i].pi]=null;const c=B.cmds[i];if(c&&c.kind==='item')G.items[c.item]++;B.actor=i;B.menu='main';B.cur=0;B.cmds[i]=null;SFX.sel();}
function spCost(h,s){return Math.ceil(s.sp*(1-(heroFx(h).spSave||0)/100));}
// ===== v6.14：合體詠唱（Claude 頻道 CMD-028）=====
const CHANTS=[["雙燈焚天", "火", "火", 18, "all", 2.0, "火", {"burn": 0.4}, 1, [], "兩盞燈火合而為一，燒盡眼前的黑暗！", "全體敵人火傷害×2.0、灼燒 40%·2回合"], ["潮音雙渦", "水", "水", 18, "all", 1.9, "水", {"weak": true}, 1, [], "聽好了，這是潮水回頭的聲音。", "全體敵人水傷害×1.9、敵方攻擊-15%·2回合"], ["雙嵐裂空", "風", "風", 16, "all", 1.8, "風", {}, 2, [], "左右兩陣風，一起撕開它們的陣腳！", "全體敵人風傷害×1.8、2段連擊"], ["重岩封界", "土", "土", 18, "all", 1.2, "土", {}, 1, ["def"], "大地在我們腳下，誰也推不動。", "全體敵人土傷害×1.2、我方全體防禦+30%·3回合"], ["烈風燎原", "火", "風", 20, "all", 2.2, "火", {"burn": 0.3}, 1, [], "風借火勢，把整片原野都點著！", "全體敵人火傷害×2.2、灼燒 30%·2回合"], ["泥沼縛足", "水", "土", 16, "all", 1.5, "水", {"stun": 0.3}, 1, [], "腳下的地已經變成泥潭，看你往哪逃。", "全體敵人水傷害×1.5、定身 30%·1回合"], ["熔岩崩山", "火", "土", 22, "one", 3.2, "火", {"ignore": 0.3}, 1, [], "山心的熔火，就砸在你一個人身上！", "單體敵人火傷害×3.2、無視防禦 30%"], ["霜嵐凍封", "水", "風", 20, "all", 1.8, "水", {"stun": 0.25}, 1, [], "寒風捲著冰霜，把你們連影子一起凍住。", "全體敵人水傷害×1.8、定身 25%·1回合"], ["蒸霧幻界", "火", "水", 16, "all", 1.0, null, {"weak": true}, 1, [], "白霧升起來了，你們還分得清哪個是真的我嗎？", "全體敵人無屬性傷害×1.0、敵方攻擊-25%·3回合"], ["大地回春", "風", "土", 20, "heal", 1.5, null, {}, 1, ["atk"], "風吹過新芽，傷口也跟著癒合吧。", "我方全體回復體力（威力×1.5）、我方全體攻擊+10%·2回合"]];
function comboOptions(){if(!B||!G.party)return[];const h=G.party[B.actor];if(!h||h.hp<=0)return[];const out=[];
 for(let pi=B.actor+1;pi<G.party.length;pi++){const p=G.party[pi];if(!p||p.hp<=0)continue;
  for(const c of CHANTS){const need=[c[1],c[2]].sort().join(),have=[h.def.elem,p.def.elem].sort().join();if(need!==have)continue;
   out.push({l:c[0],sub:`技${c[3]}×2　＋${p.name}`,d:c[11],dis:h.sp<c[3]||p.sp<c[3],a:()=>{if(c[4]==='one')chooseTarget({t:'e1',kind:'combo',ch:c,pi});else if(c[4]==='all')chooseTarget({t:'eall',kind:'combo',ch:c,pi});else setCmd({kind:'combo',ch:c,pi,target:null});}});}}
 return out;}
async function comboAct(h,c){const ch=c.ch,p=G.party[c.pi];if(!p||p.hp<=0||h.sp<ch[3]||p.sp<ch[3]){msg(`${h.name} 的合體詠唱失敗了`,1);return;}
 h.sp-=ch[3];p.sp-=ch[3];const col=ch[6]&&ELEM[ch[6]]?ELEM[ch[6]].c:'#ffffff';
 B.banner={s:ch[0],who:h.name+'＆'+p.name,col:h.def.col,t:0};msg(`${h.name}＆${p.name}「${ch[0]}」`,1.4);h.pose='cast';p.pose='cast';SFX.magic();await sleep(400);msg('「'+ch[10]+'」',1.4);await sleep(500);G.flash=.4;
 if(ch[4]==='heal'){const a=heroStats(h),b=heroStats(p);for(const t of aliveP())healHero(t,Math.round((a.mag+b.mag)*ch[5]+20));}
 else{const al=aliveE();const tg=ch[4]==='one'?[(c.target&&c.target.hp>0&&B.ens.includes(c.target))?c.target:al[0]]:al;const magic=!!(h.def.magic||p.def.magic);
  for(let k=0;k<ch[8];k++){for(const t of tg){if(!t||t.hp<=0)continue;if(ch[6]==='火')fxPillar(t.x,t.y,col);else if(ch[6]==='水')fxRing(t.x,t.y-50,col,130);else if(ch[6]==='風')fxRing(t.x,t.y-60,col,90);else if(ch[6]==='土')fxRock(t.x,t.y-60);else fxSlash(t.x,t.y-60,col,1.4);
   await dealToEnemy(h,t,ch[5],ch[6]||undefined,magic,0.1,col,Object.assign({},ch[7]));}SFX.boom();await sleep(160);}}
 if(ch[9].length){for(const t of aliveP()){for(const b of ch[9])t.status[b]=3;fxRing(t.x,t.y-50,'#9fd0ff',70);popup(t.x,t.y-120,ch[9].map(b=>BUFF_LBL[b][0]).join(' '),'#9fd0ff',24);}}
 await sleep(300);h.pose='idle';p.pose='idle';}
function mainOptions(){const h=G.party[B.actor];const o=[{l:'攻擊',a:()=>chooseTarget({t:'e1',kind:'atk'})},{l:'技能',a:()=>{B.menu='skill';B.cur=0;}},{l:'道具',a:()=>{B.menu='item';B.cur=0;}},{l:'防禦',a:()=>setCmd({kind:'guard'})}];
 if(h.gauge>=100)o.unshift({l:'奧義',ult:1,a:()=>chooseTarget({t:h.def.ult.t,kind:'ult',sk:h.def.ult})});
 if(comboOptions().length)o.push({l:'合體',a:()=>{B.menu='combo';B.cur=0;SFX.sel();}});
 o.push({l:B.boss?'逃跑（不可）':'逃跑',dis:B.boss,a:()=>setCmd({kind:'flee'})});return o;}
function skillOptions(){const h=G.party[B.actor];return h.def.skills.filter(s=>s.lv<=h.lv).map(s=>({l:s.n,sub:`技${spCost(h,s)}`,d:s.d,dis:h.sp<spCost(h,s)||(s.t==='dead1'&&!G.party.some(x=>x.hp<=0)),a:()=>chooseTarget({t:s.t,kind:'skill',sk:s})}));}
function itemOptions(){return Object.keys(ITEMS).filter(k=>G.items[k]>0).map(k=>({l:ITEMS[k].n,sub:'×'+G.items[k],d:ITEMS[k].d,dis:ITEMS[k].t==='dead1'&&!G.party.some(x=>x.hp<=0),a:()=>chooseTarget({t:ITEMS[k].t,kind:'item',item:k})}));}
function curOptions(){return B.menu==='combo'?comboOptions():B.menu==='main'?mainOptions():B.menu==='skill'?skillOptions():B.menu==='item'?itemOptions():[];}
function chooseTarget(c){SFX.ok();if(c.t==='eall'||c.t==='pall'||c.t==='self'||c.t==='rand3'||c.t==='rand8'){setCmd(c);return;}B.pending=c;B.menu='target';
 const list=targetList(c.t);B.tcur=0;if(c.t==='a1'){let lo=1e9;list.forEach((h,i)=>{const r=h.hp/heroStats(h).hp;if(r<lo){lo=r;B.tcur=i;}});}}
function targetList(t){return t==='e1'||t==='e2'?aliveE():t==='a1'?aliveP():t==='dead1'?G.party.filter(h=>h.hp<=0):[];}
function setCmd(c){B.cmds[B.actor]=c;if(c.kind==='combo')B.cmds[c.pi]={kind:'cpart'};SFX.ok();if(c.kind==='item')G.items[c.item]--;if(c.kind==='flee'){B.cmds=[];runFlee();return;}nextActor();}
function cmdInput(){if(B.menu==='target'){const list=targetList(B.pending.t);if(!list.length){B.menu='main';return;}
  if(pressed.left||pressed.up){B.tcur=(B.tcur+list.length-1)%list.length;SFX.sel();}if(pressed.right||pressed.down){B.tcur=(B.tcur+1)%list.length;SFX.sel();}
  if(pressed.ok){const c=B.pending;c.target=list[B.tcur];setCmd(c);}if(pressed.back){B.menu=B.pending.kind==='skill'?'skill':B.pending.kind==='item'?'item':'main';SFX.sel();}return;}
 const o=curOptions();if(pressed.up){B.cur=(B.cur+o.length-1)%Math.max(1,o.length);SFX.sel();}if(pressed.down){B.cur=(B.cur+1)%Math.max(1,o.length);SFX.sel();}
 if(pressed.ok&&o[B.cur]){if(o[B.cur].dis)SFX.no();else o[B.cur].a();}
 if(pressed.back){if(B.menu!=='main'){B.menu='main';B.cur=0;SFX.sel();}else prevActor();}}
async function runFlee(){B.state='run';const ok=rnd()<.6;msg(ok?'成功逃脫！':'逃跑失敗！',1);await sleep(800);if(ok){B.ent.stun=3;G.safeT=1.5;transition(()=>{G.scene='field';playSong(G.map.theme);B=null;},'');return;}
 await enemyPhase();if(!checkEnd())newRound();}
async function runRound(){B.state='run';B.menu='';
 const order=[];G.party.forEach((h,i)=>{if(h.hp>0&&B.cmds[i])order.push({who:h,isP:true,c:B.cmds[i],spd:heroStats(h).spd*(h.status.spd?1.2:1)*rnd(.85,1.15)+(B.cmds[i].kind==='guard'?999:0)});});
 if(!B.firstStrike)B.ens.forEach(e=>{if(e.hp>0)order.push({who:e,isP:false,spd:e.spd*rnd(.85,1.15)});});B.firstStrike=false;
 order.sort((a,b)=>b.spd-a.spd);
 for(const h of G.party)if(h.status.guard)delete h.status.guard;
 for(const o of order){if(o.who.hp<=0)continue;if(!aliveE().length||!aliveP().length)break;
  if(o.isP)await heroAct(o.who,o.c);else await enemyAct(o.who);
  await sleep(150);if(checkEnd())return;}
 for(const e of aliveE()){for(const [k,col,r] of[['burn','#ff8a4a',.06],['poison','#b070ff',.08]]){if(e.status[k]&&e.hp>0){const d=Math.max(1,Math.round(e.mhp*r*(e.boss?.5:1)));e.hp=Math.max(0,e.hp-d);popup(e.x,e.y-100*e.size,d,col,26);e.status[k]--;if(e.hp<=0)await killEnemy(e);}}if(e.status.brk)e.status.brk--;if(e.status.weak)e.status.weak--;}
 for(const h of G.party){for(const k of['def','atk','spd'])if(h.status[k]){h.status[k]--;if(!h.status[k])delete h.status[k];}const f=heroFx(h);if(f.spRegen&&h.hp>0){h.sp=Math.min(heroStats(h).sp,h.sp+f.spRegen);}}
 if(checkEnd())return;newRound();}
async function enemyPhase(){for(const e of aliveE()){await enemyAct(e);await sleep(140);if(checkEnd())return;}}
function newRound(){B.round++;B.cmds=[];B.state='cmd';B.actor=-1;nextActor();}
function checkEnd(){if(!aliveE().length){win();return true;}if(!aliveP().length){lose();return true;}return false;}
async function tweenTo(o,dx,dy,ms){ms=ms/(G.bspd||1);const sx=o.ox,sy=o.oy;const st=performance.now();return new Promise(r=>{const f=()=>{const k=Math.min(1,(performance.now()-st)/ms);const e=1-Math.pow(1-k,3);o.ox=sx+(dx-sx)*e;o.oy=sy+(dy-sy)*e;if(k<1)requestAnimationFrame(f);else r();};f();});}
function calcDmg(a,d,pow,el,magic,critBonus=0,ignore=false){const av=magic?a.mag:a.atk;let dv=magic?d.def*.6:d.def;if(ignore)dv*=(ignore===true||ignore>=1)?0:(1-ignore);let dmg=av*pow*(60/(60+dv));const em=elemMul(el,d.elem);dmg*=em;let crit=false;if(rnd()<.06+critBonus){crit=true;dmg*=1.6;}if(d.status&&d.status.guard)dmg*=.5;if(d.back)dmg*=.7;if(d.status&&d.status.def)dmg*=.65;dmg*=rnd(.9,1.1);return{dmg:Math.max(1,Math.round(dmg)),crit,em};}
function hAtt(h){const s=heroStats(h);let atk=Math.round(s.atk*(1+retAtk()));if(h.status.atk)atk=Math.round(atk*1.25);return{atk:Math.round(atk*(1+lifeFx('atk')+heirB(h))*rowAtkMul(h)),mag:s.mag,crit:s.crit+lifeFx('crit')};}
function edef(e){return{def:e.status.brk?e.def*.6:e.def,elem:e.elem,status:e.status};}
async function dealToEnemy(h,e,pow,el,magic,critB,fxCol,opt={}){if(!e||e.hp<=0){const al=aliveE();if(!al.length)return;e=pick(al);}
 const a=hAtt(h),f=heroFx(h);let cb=(critB||0)+a.crit+(f.crit||0);
 const r=calcDmg(a,edef(e),pow,el,magic,cb,opt.ignore||f.ignore&&!magic);
 let mul=1;if(e.demon)mul+=(f.oni||0)/100;if(e.boss)mul+=(f.boss||0)/100;if(f.snipe&&!magic)mul+=.1;if(magic)mul+=(f.magUp||0)/100;if(opt.ult)mul+=(f.ultUp||0)/100;r.dmg=Math.max(1,Math.round(r.dmg*mul));if(CHEAT.ohk)r.dmg=Math.max(r.dmg,e.hp);
 e.hp=Math.max(0,e.hp-r.dmg);e.flash=.25;
 popup(e.x+rnd(-20,20),e.y-110*e.size,r.dmg,r.crit?'#ffe040':r.em>1?'#ff9a6a':'#fff',r.crit?44:36);
 if(r.crit)popup(e.x,e.y-150*e.size,'會心！','#ffe040',24);if(r.em>1)popup(e.x,e.y-60,'剋制！','#ff9a6a',22);else if(r.em<1)popup(e.x,e.y-60,'抵抗','#9ab0c8',20);
 burst(e.x,e.y-60*e.size,fxCol||'#fff',r.crit?24:12);r.crit?SFX.crit():SFX.hit();G.shake=r.crit?.25:.12;if(r.crit){fxSpeed(e.x,e.y-60*e.size,'#ffe040');const oz=B.ztarget||1;B.ztarget=1.16;B.zx=e.x;B.zy=e.y-60*e.size;await sleep(110);B.ztarget=oz;}
 h.gauge=Math.min(100,h.gauge+(r.crit?14:9));e.ox=8;setTimeout(()=>{if(e)e.ox=0},90);
 if(e.hp>0&&!opt.noProc){if(f.burn&&rnd()<f.burn){e.status.burn=3;popup(e.x,e.y-30,'灼燒','#ff8a4a',20);}if(f.poison&&rnd()<f.poison){e.status.poison=4;popup(e.x,e.y-10,'猛毒','#c890ff',20);}if(f.stun&&rnd()<f.stun*(e.boss?.4:1)){e.status.stun=1;popup(e.x,e.y+10,'麻痺','#ffe060',20);}if(f.brk&&rnd()<f.brk){e.status.brk=3;popup(e.x,e.y-130*e.size,'破防','#ff6060',20);}}
 if(e.hp>0&&opt.burn&&rnd()<opt.burn){e.status.burn=3;popup(e.x,e.y-30,'灼燒','#ff8a4a',22);}
 if(e.hp>0&&opt.stun&&rnd()<opt.stun*(e.boss?.4:1)){e.status.stun=1;popup(e.x,e.y+10,'定身','#ffe060',22);}
 if(e.hp>0&&opt.weak){e.status.weak=2;popup(e.x,e.y-150*e.size,'攻擊↓','#c8a0ff',20);}
 if(opt.brk&&e.hp>0&&rnd()<(opt.brk===true?1:opt.brk)){e.status.brk=3;popup(e.x,e.y-130*e.size,'破防','#ff6060',20);}
 if(f.drain&&h.hp>0){const v=Math.max(1,Math.round(r.dmg*f.drain/100));h.hp=Math.min(heroStats(h).hp,h.hp+v);popup(h.x,h.y-130,'+'+v,'#7cff9a',22);}
 if(e.hp<=0)await killEnemy(e);return r;}
async function killEnemy(e){if(e._dying)return;e._dying=1;SFX.ink();inkBurst(e.x,e.y-60*e.size,e.size);const st=performance.now();await new Promise(r=>{const f=()=>{const k=(performance.now()-st)/450;e.alpha=Math.max(0,1-k);if(k<1)requestAnimationFrame(f);else r();};f();});}
function fxProj(from,to,col,kind='orb',dur=.28){B.fx.push({type:'proj',x0:from.x,y0:from.y,x1:to.x,y1:to.y,k:0,dur,col,kind,life:dur+.02});return sleep(dur*1000);}
function fxSlash(x,y,col,size=1,ang=-.5){B.fx.push({type:'slash',x,y,col,size,ang,life:.3,max:.3});}
function fxSpeed(x,y,col='#ffffff'){B.fx.push({type:'speed',x,y,col,life:.38,max:.38});}
function fxRing(x,y,col,r=80){B.fx.push({type:'ring',x,y,col,r,life:.5,max:.5});}
function fxPillar(x,y,col){B.fx.push({type:'pillar',x,y,col,life:.6,max:.6});}
function fxRock(x,y){B.fx.push({type:'rock',x,y:y-260,ty:y,col:'#a07a40',life:.5,max:.5});}
function basicTargets(h,main){const f=heroFx(h);const al=aliveE();if(f.spread)return{list:al,pow:.7};const list=[main];if(f.sweep){const o=al.find(e=>e!==main&&e.slot<2&&main.slot<2)||null;if(o)list.push(o);}if(f.pierce){const o=al.find(e=>!list.includes(e));if(o)list.push(o);}return{list,pow:list.length>1?.85:1};}
const BUFF_LBL={atk:['攻擊↑','#ffb07a','#ff9a4a'],def:['防禦↑','#7fc4ff','#7fc4ff'],spd:['速度↑','#9affc0','#6ae0a0']};
function skBuffs(sk){return sk.buffs||(sk.buff?[sk.buff]:[]);}
function applyBuffs(h,sk){const bs=skBuffs(sk);if(!bs.length&&!sk.spGain)return;const ts=sk.t==='self'?[h]:aliveP();for(const t of ts){for(const b of bs){t.status[b]=3;}if(bs.length){const L=BUFF_LBL[bs[0]];fxRing(t.x,t.y-50,L[2],70);popup(t.x,t.y-120,bs.map(b=>BUFF_LBL[b][0]).join(' '),L[1],24);}}if(sk.spGain){const m=heroStats(h);const a=Math.min(sk.spGain,m.sp-h.sp);h.sp+=a;popup(h.x,h.y-150,'技+'+a,'#8ac8ff',24);}}
async function heroAct(h,c){const st=heroStats(h);const f=heroFx(h);
 if(c.kind==='cpart')return;if(c.kind==='combo'){await comboAct(h,c);return;}
 if(c.kind==='guard'){h.status.guard=1;popup(h.x,h.y-120,'防禦','#9fd0ff',24);return;}
 if(c.kind==='item'){const it=ITEMS[c.item];msg(`${h.name} 使用了 ${it.n}`,1);h.pose='cast';await sleep(250);
  if(it.t==='eall'||it.t==='e1'){const TG=it.t==='e1'?[(c.target&&c.target.hp>0&&B.ens.includes(c.target))?c.target:aliveE()[0]]:aliveE();for(const e of TG)fxPillar(e.x,e.y,it.el==='水'?'#8ad8ff':it.el==='風'?'#9affc8':'#ff6a3d');SFX.boom();await sleep(300);for(const e of TG){const d=Math.round(it.dmg*(1+(G.barea||G.area)*.6)*elemMul(it.el,e.elem)*rnd(.9,1.1));e.hp=Math.max(0,e.hp-d);e.flash=.25;popup(e.x,e.y-110*e.size,d,'#ff9a6a');if(e.hp>0){if(it.stun&&rnd()<it.stun){e.status.stun=1;popup(e.x,e.y-150*e.size,'定身','#ffe060',22);}if(it.burn&&rnd()<it.burn)e.status.burn=3;if(it.weak)e.status.weak=2;}}for(const e of B.ens.filter(e=>e.hp<=0&&e.alpha>0))await killEnemy(e);}
  else{let t=c.target;if(!t||(t.hp<=0&&!it.revive))t=aliveP().sort((a,b)=>a.hp/heroStats(a).hp-b.hp/heroStats(b).hp)[0];if(t&&!useItemOn(c.item,t,true))G.items[c.item]++;}h.pose='idle';await sleep(300);return;}
 const sk=c.kind==='atk'?null:c.sk;
 if(c.kind==='skill'){const cost=spCost(h,sk);if(h.sp<cost){msg(`${h.name} 技力不足！`);return;}h.sp-=cost;}
 if(c.kind==='ult'){h.gauge=0;await cutIn(h,sk);}
 msg(sk?`${h.name}「${sk.n}」`:`${h.name} 的攻擊`,1);if(sk&&c.kind!=='ult')B.banner={s:sk.n,who:h.name,col:h.def.col,t:0};
 const melee=(['akane','souma','tetsu','gou'].includes(h.def.id)||h.def.melee);const isUlt=c.kind==='ult';
 if(sk&&(sk.heal||sk.revive)&&!sk.pow){h.pose='cast';SFX.magic();await sleep(250);const hm=1+(f.magUp||0)/100;
  if(sk.t==='pall'&&sk.heal){for(const t of aliveP())healHero(t,Math.round((st.mag*sk.heal+10)*hm));}
  else if(sk.t==='a1'){let t=c.target;if(!t||t.hp<=0)t=aliveP().sort((a,b)=>a.hp/heroStats(a).hp-b.hp/heroStats(b).hp)[0];healHero(t,Math.round((st.mag*sk.heal+15)*hm));}
  else if(sk.revive){const t=c.target&&c.target.hp<=0?c.target:G.party.find(x=>x.hp<=0);if(t){t.hp=Math.round(heroStats(t).hp*sk.revive);popup(t.x,t.y-120,'復活！','#ffe080',30);fxPillar(t.x,t.y,'#ffe080');SFX.heal();}}
  applyBuffs(h,sk);await sleep(400);h.pose='idle';return;}
 if(sk&&(skBuffs(sk).length||sk.spGain)&&!sk.pow){h.pose='cast';SFX.magic();applyBuffs(h,sk);await sleep(500);h.pose='idle';return;}
 const al=aliveE();if(!al.length)return;const tt=sk?sk.t:'e1';
 let main=c.target&&c.target.hp>0?c.target:al[0];
 let targets=[],pow=sk?sk.pow:1;
 if(!sk){const bt=basicTargets(h,main);targets=bt.list;pow=bt.pow;}
 else if(tt==='e1')targets=[main];else if(tt==='e2'){targets=[main];const o=al.find(e=>e!==main);if(o)targets.push(o);}else if(tt==='eall')targets=al.slice();
 const el=sk?(sk.el||wElem(h)):wElem(h),magic=sk&&sk.magic,critB=sk&&sk.crit||0;const col=el?ELEM[el].c:'#ffffff';const fxk=sk?sk.fx:'basic';
 const opt={ult:isUlt,brk:sk&&sk.brk,ignore:sk&&sk.ignore,burn:sk&&sk.burn,stun:sk&&sk.stun,weak:sk&&sk.weak};const hits=sk&&sk.hits||1;
 if(tt==='rand3'||tt==='rand8'){const n=tt==='rand3'?3:8;h.pose='atk';for(let i=0;i<n;i++){const a=aliveE();if(!a.length)break;const t=pick(a);SFX.shoot();await fxProj({x:h.x+30,y:h.y-70},{x:t.x,y:t.y-60*t.size},col,'arrow',.16);await dealToEnemy(h,t,pow,el,false,0,col,opt);}h.pose='idle';}
 else if(melee&&!magic&&tt!=='eall'&&!(f.spread&&!sk)){h.pose='walk';if(sk){B.ztarget=1.12;B.zx=targets[0].x-80;B.zy=targets[0].y-80;fxSpeed(targets[0].x,targets[0].y-60);}await tweenTo(h,targets[0].x-h.x-112,targets[0].y-h.y+4,260);h.pose='atk';SFX.slash();
  for(let k=0;k<hits;k++){for(const t of targets){if(t.hp<=0)continue;fxSlash(t.x+rnd(-10,10),t.y-60*t.size+rnd(-14,14),fxk==='basic'?(el?col:'#fff'):col,t.size*(fxk==='iai'?1.6:1.1),fxk==='thrust'?0:hits>1?rnd(-1.5,1.5):-.6);if(fxk==='wave')fxRing(t.x,t.y-50,'#2888e8',110);if(fxk==='smash'||fxk==='quake'){G.shake=.3;fxRing(t.x,t.y,'#dca530',100);}
   await dealToEnemy(h,t,pow,el,magic,critB,col,opt);}
   if(hits>1){h.ox+=rnd(-8,8);await sleep(isUlt?70:120);}}
  if(isUlt&&sk.vfx)ultVfx(sk.vfx,targets);
  if(!sk&&f.combo&&rnd()<f.combo&&targets[0].hp>0){popup(h.x+60,h.y-140,'連擊！','#ffd060',24);fxSlash(targets[0].x,targets[0].y-60,'#ffd060',1.2,.6);await dealToEnemy(h,targets[0],.6,el,false,0,'#ffd060',{noProc:1});}
  await sleep(200);B.ztarget=1;h.pose='walk';await tweenTo(h,0,0,260);h.pose='idle';}
 else if(tt==='eall'||(f.spread&&!sk)){h.pose=magic||isUlt?'cast':'atk';if(melee&&!isUlt)await tweenTo(h,82,0,180);else if(!melee&&!magic)await tweenTo(h,-18,0,120);
  SFX.magic();for(const t of targets){if(fxk.includes('rock')||fxk==='ult_earth'||fxk==='quake')fxRock(t.x,t.y-60);else if(fxk.includes('fire'))fxPillar(t.x,t.y,col);else if(fxk==='tornado'||fxk==='ult_wind')fxRing(t.x,t.y-60,col,90);else if(fxk.includes('water'))fxRing(t.x,t.y-50,col,130);else if(fxk==='basic'){burst(t.x,t.y-60,'#ffd890',10);fxRing(t.x,t.y-50,'#ffd890',60);}else fxSlash(t.x,t.y-60,col,1.4);}
  if(isUlt){G.flash=.5;G.shake=.4;SFX.boom();if(sk.vfx)ultVfx(sk.vfx,targets);}
  await sleep(380);for(const t of targets)await dealToEnemy(h,t,pow,el,magic,0,col,opt);
  if(sk&&sk.healAll)for(const t of aliveP())healHero(t,Math.round(st.mag*1.5+20));
  if(sk&&skBuffs(sk).length)applyBuffs(h,sk);
  await sleep(200);await tweenTo(h,0,0,200);h.pose='idle';}
 else{h.pose=magic?'cast':'atk';SFX.shoot();await tweenTo(h,-18,0,100);
  for(const t of targets){await fxProj({x:h.x+30,y:h.y-70},{x:t.x,y:t.y-60*t.size},el?col:h.def.id==='gen'?'#ffe08a':'#f0e8d0',h.def.id==='aoi'?'arrow':'orb',.22);if(h.def.id==='hou'){fxRing(t.x,t.y-60*t.size,'#ff9a4a',70);G.shake=.15;}await dealToEnemy(h,t,pow,el,h.def.id==='gen'&&!sk?false:magic,critB,col,opt);}
  if(!sk&&f.combo&&rnd()<f.combo&&main.hp>0){popup(h.x+60,h.y-140,'連擊！','#ffd060',24);await fxProj({x:h.x+30,y:h.y-70},{x:main.x,y:main.y-60*main.size},'#ffd060','arrow',.16);await dealToEnemy(h,main,.6,el,false,0,'#ffd060',{noProc:1});}
  await tweenTo(h,0,0,120);h.pose='idle';}}
function ultVfx(v,ts){const n=Math.max(8,Math.round(v.n/Math.max(1,ts.length)));G.shake=Math.max(G.shake||0,v.shake/20);for(const t of ts){fxPillar(t.x,t.y,v.c1);fxRing(t.x,t.y-60,v.c2,120);burst(t.x,t.y-60*(t.size||1),v.c1,Math.round(n*.6),320);burst(t.x,t.y-60*(t.size||1),v.c2,Math.round(n*.4),260);}}
function healHero(t,v){const m=heroStats(t);const a=Math.min(v,m.hp-t.hp);t.hp+=a;popup(t.x,t.y-120,'+'+a,'#7cff9a',30);burst(t.x,t.y-60,'#9affb0',10,120,4,-60);SFX.heal();}
function useItemOn(k,t,inBattle){const it=ITEMS[k];if(it.t==='pall'&&!t._all){let ok=false;for(const p of G.party){if(p.hp>0){p._all=1;ok=useItemOn(k,p,inBattle)||ok;delete p._all;}}return ok;}if(it.cure&&t.hp>0&&t.status){t.status={};if(inBattle)popup(t.x,t.y-150,'淨化','#c8f0ff',24);}const m=heroStats(t);
 if(it.revive){if(t.hp>0)return false;t.hp=Math.round(m.hp*it.revive);if(inBattle){popup(t.x,t.y-120,'復活！','#ffe080',30);fxPillar(t.x,t.y,'#ffe080');}SFX.heal();return true;}
 if(t.hp<=0)return false;if(it.heal){const a=Math.min(it.heal,m.hp-t.hp);t.hp+=a;if(inBattle){popup(t.x,t.y-120,'+'+a,'#7cff9a',30);burst(t.x,t.y-60,'#9affb0',10,120,4,-60);}}
 if(it.sp){const a=Math.min(it.sp,m.sp-t.sp);t.sp+=a;if(inBattle)popup(t.x,t.y-120,'技+'+a,'#8ac8ff',28);}SFX.heal();return true;}
async function cutIn(h,sk){B.cut={h,sk,t:0};SFX.cut();await sleep(940+200);B.cut=null;}
async function enemyAct(e){const al=aliveP();if(!al.length)return;
 if(e.status.stun){e.status.stun--;popup(e.x,e.y-100*e.size,'麻痺中','#ffe060',24);await sleep(400);return;}
 const weights=al.map(h=>h.def.row===0?3:2);let tot=weights.reduce((a,b)=>a+b,0),r=rnd(tot),t=al[0];for(let i=0;i<al.length;i++){r-=weights[i];if(r<=0){t=al[i];break;}}
 const aoe=(e.elite&&rnd()<.4)||(!e.elite&&e.boss&&rnd()<.35)||(!e.boss&&e.lv>=8&&rnd()<.12);
 const name=e.boss?(e.sk||AREAS[G.area-1].boss.sk||['妖術','妖氣爆發']):null;
 msg(aoe?`${e.name}「${e.boss?name[1]:'妖氣爆發'}」`:`${e.name}${e.boss?'「'+name[0]+'」':' 的攻擊'}`,1);
 await tweenTo(e,-50,0,200);e.flash=.15;const col=ELEM[e.elem].c;
 if(aoe){SFX.boom();G.shake=.3;for(const h of al)fxRing(h.x,h.y-50,col,90);await sleep(300);for(const h of al)await hurtHero(h,e,e.elite?.75*e.elite.mul/1.6:.75);if(e.elite&&e.elite.burn){for(const h of al){if(h.hp>1&&rnd()<e.elite.burn/100){const d=Math.max(1,Math.round(heroStats(h).hp*.07));h.hp=Math.max(1,h.hp-d);popup(h.x,h.y-150,'灼燒 -'+d,'#ff8a4a',22);}}}if(e.elite&&e.elite.stun){for(const h of al){if(rnd()<e.elite.stun/100){h.gauge=Math.max(0,(h.gauge||0)-30);popup(h.x,h.y-170,'定身・奧義-30','#ffe060',20);}}}}
 else{SFX.slash();fxSlash(t.x,t.y-60,col,1,.6);await hurtHero(t,e,1);}
 await sleep(260);await tweenTo(e,0,0,200);}
async function hurtHero(h,e,pow){if(h.hp<=0)return;const s=heroStats(h),f=heroFx(h);
 const eva=Math.min(.45,s.spd*.003+s.eva+(f.eva||0));
 if(rnd()<eva){popup(h.x,h.y-110,'回避','#ff4a4a',30,true);h.ox=-28;h.oy=-10;setTimeout(()=>{h.ox=0;h.oy=0;},300);
  if(f.counter&&rnd()<f.counter/100&&e.hp>0){await sleep(200);popup(h.x+40,h.y-150,'反擊！','#ffd060',24);fxSlash(e.x,e.y-60,'#ffd060',1);await dealToEnemy(h,e,.8,wElem(h),false,0,'#ffd060',{noProc:1});}return;}
 const r=calcDmg(e,{def:s.def,elem:h.def.elem,status:h.status,back:heroBack(h)},pow,e.elem,false,0);let dmg=r.dmg;if(e.status&&e.status.weak)dmg=Math.round(dmg*.8);
 if(f.guard&&rnd()<f.guard/100){dmg=Math.round(dmg*.5);popup(h.x,h.y-150,'自動防禦','#9fd0ff',20);}
 if(f.cut)dmg=Math.round(dmg*(1-Math.min(40,f.cut)/100));dmg=Math.max(1,dmg);if(CHEAT.inv)dmg=0;
 h.hp=Math.max(0,h.hp-dmg);h.flash=.25;popup(h.x+rnd(-14,14),h.y-120,dmg,'#ff6a6a',r.crit?40:32);SFX.hit();G.shake=.12;h.gauge=Math.min(100,h.gauge+7);burst(h.x,h.y-60,'#ff8a8a',8);
 if(h.hp<=0)popup(h.x,h.y-150,'倒下','#a0a0a0',24);}
function eliteEq(j){const r=ELITE_EQ[j];if(!r)return null;if(EQ[r[0]])return EQ[r[0]];const s=r[1]==='武器'?'w':r[1]==='防具'?'a':'c';const it={n:r[0],s,c:s==='w'?(heroIdOf(r[2])||''):s==='a'?(ARM_CN[r[2]]||'l'):'',el:r[3],b:r[4],h:r[5],g:r[6],t:r[7],cr:r[8],ev:r[9],fx:r[10],lv:r[11],p:0,ex:1,d:'精英怪專屬掉落'};EQUIP.push(it);EQ[it.n]=it;return it;}
function bossDrop(){const cand=EQUIP.filter(it=>!it.ex&&it.lv>=SHOP_LV[G.area-1]+1&&it.lv<=SHOP_LV[G.area-1]+2&&(it.s!=='w'||G.roster.some(h=>h.joined&&h.def.id===it.c)));const zero=cand.filter(it=>it.p===0);return (G.area>=3&&zero.length?pick(zero):cand.length?pick(cand):null);}
function win(){B.state='win';B.t=0;let exp=0,gold=0;for(const e of B.ens){exp+=e.exp;gold+=e.gold;}if(B.red){exp=Math.round(exp*1.5);gold=Math.round(gold*1.5);}if(G.bonusGold){gold+=G.bonusGold;G.bonusGold=0;}G.gold+=gold;const ups=[];
 let drop=null,eqDrop=null;const mats={};const addM=(k,n)=>{mats[k]=(mats[k]||0)+n;G.cargo[k]=(G.cargo[k]||0)+n;};for(const e of B.ens){if(e.boss){addM('orb',2);addM('horn',2);continue;}if(rnd()<.5)addM('bone',1);if(e.demon&&rnd()<.35)addM('horn',1);if(e.draw==='wisp'&&rnd()<.15)addM('orb',1);}if(rnd()<(B.boss?1:B.red?.5:.25)){drop=B.boss?'hipot':pick(['pot','pot','ether','bomb']);G.items[drop]=(G.items[drop]||0)+(B.boss?2:1);}
 if(B.boss){const it=bossDrop();if(it){addInv(it.n);eqDrop=it.n;}}else if(rnd()<(B.red?.15:.06)){const pool=EQUIP.filter(it=>it.p>0&&it.lv<=SHOP_LV[G.beaten]);if(pool.length){eqDrop=pick(pool).n;addInv(eqDrop);}}
 const lvUp=h=>{while(h.exp>=expNeed(h.lv)){h.exp-=expNeed(h.lv);const old=heroStats(h);h.lv++;const ns=heroStats(h);h.hp+=ns.hp-old.hp;h.sp+=ns.sp-old.sp;const learned=h.def.skills.filter(s=>s.lv===h.lv).map(s=>s.n);if(h.active)ups.push({h,lv:h.lv,learned});}};
 for(const h of G.roster){if(!h.joined)continue;if(h.active&&h.hp<=0)continue;h.exp+=h.active?exp:Math.round(exp*.5);lvUp(h);}
 B.result={exp,gold,ups,drop,eqDrop,mats:Object.entries(mats).map(([k,n])=>`${GOODS[k].n}×${n}`).join('　')};BGM.cur=null;setTimeout(()=>ups.length?SFX.lvl():SFX.open(),200);
 if(B.boss)G.beaten=Math.max(G.beaten,G.area);slotWin();winExtra();}
function lose(){B.state='lose';B.t=0;BGM.cur=null;}
function endBattle(){SFX.ok();if(G.map&&G.map.id>0)setTimeout(clockTick,0);
 if(B.state==='win'){B.ent.dead=true;if(B.boss)B.ent.defeated=true;
  for(const h of G.party)if(h.hp<=0)h.hp=1;
  const wasBoss=B.boss,area=G.area;G.safeT=1.2;
  transition(()=>{G.scene='field';playSong(G.map.theme);B=null;if(wasBoss){const joined=checkJoins();saveGame();const A=AREAS[area-1];
   const lines=[`奪回了「${A.flame}」！`,'大燈籠的光芒更亮了。（自動存檔）'];for(const h of joined){if(h.def.joinLine)lines.push(`${h.name}：${h.def.joinLine}`);lines.push(`${h.def.cls}「${h.name}」加入了燈守之族！可在選單的「編成」調整出戰成員。`);}if(A.post)lines.push(...A.post);
   if(area<AREAS.length){lines.push(`新的地區「${AREAS[area].name}」已開放，商店也進了更好的裝備。`);say('燈守之族',lines,()=>{if(STORY[area]&&!storySeen()['p'+area]){storyMark('p'+area);storySay(STORY[area].post);}});}else{const fin=()=>{G.scene='ending';G.endT=0;playSong('title');};if(STORY[area])storySay(STORY[area].post,fin);else fin();}}},'');}
 else{transition(()=>{G.gold=Math.floor(G.gold/2);for(const h of G.roster){const s=heroStats(h);h.hp=s.hp;h.sp=s.sp;h.status={};h.gauge=0;}enterMap(0);B=null;say('燈守神社',['……你們在神社的燈火旁醒來。','神明救回了你們，但遺失了一半的文錢。','鍛鍊等級、更換裝備後再挑戰吧！']);},'全滅……');}}
// ---------- 戰鬥繪圖 ----------
function drawBattleBG(th,t){const A=AREAS.find(a=>a.id===th)||AREAS[0];const g=ctx.createLinearGradient(0,0,0,300);g.addColorStop(0,A.sky[0]);g.addColorStop(1,A.sky[1]);ctx.fillStyle=g;ctx.fillRect(0,0,W,300);
 if(th==='snow'||th==='temple'||th==='bamboo'){const mx=1000,my=90;ctx.fillStyle=th==='temple'?'#1a0a24':'#f8f4e0';ell(ctx,mx,my,46,46);ctx.fill();if(th==='temple'){ctx.strokeStyle='#e8c050';ctx.lineWidth=3;ctx.beginPath();ctx.arc(mx,my,50,0,Math.PI*2);ctx.stroke();ctx.fillStyle='rgba(176,106,255,.2)';ell(ctx,mx,my,80,80);ctx.fill();}else{ctx.fillStyle='rgba(255,250,220,.15)';ell(ctx,mx,my,80,80);ctx.fill();}}
 for(let i=0;i<40;i++){ctx.fillStyle='rgba(255,255,255,.5)';ctx.fillRect((i*137)%W,(i*71)%180,2,2);}
 if(th==='coral'){for(let i=0;i<7;i++){ctx.fillStyle='rgba(220,250,255,.08)';ctx.beginPath();ctx.moveTo(100+i*180,0);ctx.lineTo(150+i*180,0);ctx.lineTo(60+i*180+Math.sin(t+i)*20,300);ctx.lineTo(i*180,300);ctx.fill();}}
  if(th==='sakura'){ctx.fillStyle='#e8a0b8';ctx.beginPath();ctx.moveTo(0,240);for(let x=0;x<=W;x+=60)ctx.lineTo(x,150+Math.sin(x*.008)*50);ctx.lineTo(W,300);ctx.lineTo(0,300);ctx.fill();}
  ctx.fillStyle=th==='lava'?'#3a0e0e':th==='snow'?'#5a7aa8':th==='temple'?'#1a1028':th==='coral'?'#1a5a70':th==='sakura'?'#8a5a6a':th==='roots'?'#152620':'#1a4a32';
 ctx.beginPath();ctx.moveTo(0,260);for(let x=0;x<=W;x+=80)ctx.lineTo(x,190+Math.sin(x*.013+(th==='lava'?2:0))*40+Math.sin(x*.05)*12);ctx.lineTo(W,300);ctx.lineTo(0,300);ctx.fill();
 if(th==='lava'){ctx.fillStyle='#ff6a1a';ctx.globalAlpha=.5+.2*Math.sin(t*2);ctx.fillRect(0,270,W,30);ctx.globalAlpha=1;}
 if(th==='bamboo'){for(let i=0;i<22;i++){const x=(i*61)%W;ctx.fillStyle=i%2?'#1f5a32':'#2a6a3a';ctx.fillRect(x,0,10,300);ctx.fillStyle='#174a28';for(let k=0;k<5;k++)ctx.fillRect(x,k*60+((i*13)%40),10,3);}}
 if(th==='temple'){for(let i=0;i<7;i++){const x=80+i*190;ctx.fillStyle='#22163a';ctx.fillRect(x,70,34,230);ctx.fillStyle='#e8c050';ctx.fillRect(x-6,64,46,8);ctx.fillStyle='#b06aff';ell(ctx,x+17,54+Math.sin(t*4+i)*3,6,10);ctx.fill();}}
 if(th==='coral'){for(let i=0;i<9;i++){const x=40+i*150;ctx.strokeStyle=['#ff6a6a','#ff9a5a','#f070a8'][i%3];ctx.lineWidth=8;ctx.lineCap='round';for(let k=-2;k<=2;k++){ctx.beginPath();ctx.moveTo(x,300);ctx.quadraticCurveTo(x+k*10,260,x+k*22,226+Math.abs(k)*10);ctx.stroke();}}for(let i=0;i<16;i++){ctx.strokeStyle='rgba(230,250,255,.5)';ctx.lineWidth=2;ctx.beginPath();ctx.arc((i*97)%W,300-((t*40+i*60)%300),3+(i%3)*2,0,7);ctx.stroke();}}
  if(th==='sakura'){for(let i=0;i<6;i++){const x=60+i*240;ctx.fillStyle='#4a2a24';ctx.fillRect(x-6,190,12,110);ctx.fillStyle=i%2?'#ffb6d0':'#f6a0c0';for(const[dx,dy,r]of[[0,160,60],[-46,186,40],[46,184,44]]){ell(ctx,x+dx,dy,r,r*.7);ctx.fill();}}ctx.fillStyle='#ffc8dc';for(let i=0;i<40;i++){const x=(i*131+t*40)%W,y=(i*53+t*60)%300;ell(ctx,x,y,4,2.5);ctx.fill();}}
  if(th==='roots'){for(let i=0;i<5;i++){const x=40+i*300;ctx.fillStyle='#2a1e14';ctx.beginPath();ctx.moveTo(x-40,300);ctx.quadraticCurveTo(x-30,150,x-50,0);ctx.lineTo(x+50,0);ctx.quadraticCurveTo(x+30,150,x+40,300);ctx.fill();ctx.strokeStyle='#d8bc80';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(x-38,150);ctx.quadraticCurveTo(x,170,x+38,150);ctx.stroke();ctx.fillStyle='#fff';for(const sx of[-16,8])ctx.fillRect(x+sx,162,6,16);}
   ctx.fillStyle='#b8322a';ctx.fillRect(560,170,10,110);ctx.fillRect(710,170,10,110);ctx.fillRect(540,160,200,10);ctx.fillRect(552,182,176,7);for(let i=0;i<20;i++){ctx.fillStyle=`rgba(200,255,120,${.4+.4*Math.sin(t*3+i)})`;ell(ctx,(i*167)%W,60+(i*83)%220+Math.sin(t+i)*8,3,3);ctx.fill();}}
  if(th==='snow'){ctx.fillStyle='#e8f0fa';ctx.beginPath();ctx.moveTo(0,260);for(let x=0;x<=W;x+=60)ctx.lineTo(x,240+Math.sin(x*.02)*14);ctx.lineTo(W,300);ctx.lineTo(0,300);ctx.fill();}
 const gg=ctx.createLinearGradient(0,280,0,H);const gc={coral:['#d8c8a0','#a08a68'],sakura:['#6a9a50','#3a6a30'],roots:['#3a4a2e','#1e2a18'],bamboo:['#3a6a2e','#24401c'],lava:['#3a2220','#1a0e0e'],snow:['#dce8f2','#9ab0c8'],temple:['#2a2038','#120c1a']}[th];gg.addColorStop(0,gc[0]);gg.addColorStop(1,gc[1]);ctx.fillStyle=gg;ctx.fillRect(0,280,W,H-280);
 ctx.strokeStyle='rgba(255,255,255,.06)';ctx.lineWidth=2;for(let i=-10;i<=10;i++){ctx.beginPath();ctx.moveTo(W/2+i*40,280);ctx.lineTo(W/2+i*180,H);ctx.stroke();}for(let k=0;k<6;k++){const y=280+Math.pow(k/6,1.6)*440;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
 ctx.strokeStyle='rgba(240,180,76,.25)';ctx.lineWidth=3;ell(ctx,340,400,190,60);ctx.stroke();ctx.strokeStyle='rgba(200,80,255,.2)';ell(ctx,960,400,230,70);ctx.stroke();}
function battleDraw(){const t=G.t;const Z=B.zoom||1;ctx.save();if(Z>1.002){ctx.translate(B.zx,B.zy);ctx.scale(Z,Z);ctx.translate(-B.zx,-B.zy);}drawBattleBG(B.theme,t);
 const dl=[];
 for(const e of B.ens){if(e.alpha<=0)continue;dl.push({y:e.y,f:()=>{drawEnemy(ctx,e,e.x+e.ox,e.y+e.oy,e.size,t,-1);if(e.hp>0)enemyBar(e);}});}
 G.party.forEach((h,i)=>{dl.push({y:h.y,f:()=>{const pose=h.hp<=0?'dead':h.flash>0?'hurt':h.pose||'idle';const gx=h.x+h.ox,gy=h.y+h.oy;h._gh=h._gh||[];h._gh.unshift([gx,gy]);if(h._gh.length>8)h._gh.pop();const lg=h._gh[h._gh.length-1];if(Math.hypot(gx-lg[0],gy-lg[1])>30){for(let k=2;k<h._gh.length;k+=2){ctx.save();ctx.globalAlpha=.2*(1-k/8);drawHero(ctx,h,h._gh[k][0],h._gh[k][1],1.05,t+i,pose,1);ctx.restore();}}ctx.save();if(h.flash>0)ctx.globalAlpha=.6+.4*Math.sin(t*60);drawHero(ctx,h,h.x+h.ox,h.y+h.oy,1.05,t+i,pose,1);ctx.restore();
   if(h.status.guard||h.status.def||h.status.atk){ctx.strokeStyle=h.status.atk?'rgba(255,150,80,.6)':h.status.def?'rgba(127,196,255,.6)':'rgba(255,255,255,.5)';ctx.lineWidth=3;ell(ctx,h.x,h.y-55,44,64);ctx.stroke();}
   if(B.state==='cmd'&&B.actor===i){ctx.fillStyle='#f0b44c';const yy=h.y-160+Math.sin(t*6)*5;ctx.beginPath();ctx.moveTo(h.x-10,yy);ctx.lineTo(h.x+10,yy);ctx.lineTo(h.x,yy+14);ctx.closePath();ctx.fill();}}});});
 dl.sort((a,b)=>a.y-b.y);for(const d of dl)d.f();
 if(B.state==='cmd'&&B.menu==='target'){const list=targetList(B.pending.t);list.forEach((x,i)=>{const s=x.size||1;const hx=x.x,hy=x.y-(x.def?60:70*s);
  zone('tg'+i,hx-60*s,hy-80*s,120*s,150*s,()=>{B.tcur=i;const c=B.pending;c.target=x;setCmd(c);});
  if(i===B.tcur){ctx.strokeStyle='#f0b44c';ctx.lineWidth=4;const r=56*s+Math.sin(t*8)*4;ctx.beginPath();ctx.arc(hx,hy,r,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#f0b44c';ctx.beginPath();ctx.moveTo(hx,hy-r-6);ctx.lineTo(hx-10,hy-r-22);ctx.lineTo(hx+10,hy-r-22);ctx.fill();}});
  otxt(G.usingTouch?'點選目標':'←→ 選擇目標　Enter 確定　Esc 返回',W/2,250,18,'#f3e6c8','#1a1020',4);}
 for(const f of B.fx){const k=1-f.life/(f.max||1);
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
  if(p.stamp){ctx.rotate(-.15);ctx.strokeStyle='#c8202a';ctx.lineWidth=4;rr(ctx,-42,-24,84,48,6);ctx.stroke();otxt(String(p.s),0,0,30,'#e8302a','#fff3e0',5,'center',SERIF);}else otxt(String(p.s),0,0,p.size,p.col,'#1a0a10',6);ctx.restore();}ctx.globalAlpha=1;
 ctx.restore();
 if(B.banner){const k=B.banner.t,a=Math.min(1,k*6)*Math.min(1,(1.3-k)*5);const sx=-260+Math.min(1,k*5)*300;ctx.save();ctx.globalAlpha=a;ctx.translate(sx,150);ctx.rotate(-.04);ctx.fillStyle='#120a14';ctx.beginPath();ctx.moveTo(0,-34);ctx.quadraticCurveTo(220,-50,470,-30);ctx.lineTo(450,-20);ctx.lineTo(480,6);ctx.quadraticCurveTo(250,36,10,30);ctx.lineTo(24,0);ctx.closePath();ctx.fill();ctx.fillStyle=B.banner.col;ctx.fillRect(0,-34,10,64);otxt(B.banner.s,60,0,40,'#fff3d0','#120a14',4,'left',SERIF);txt(B.banner.who,404,18,16,'#f0b44c','right',900);ctx.fillStyle='#c8202a';rr(ctx,420,-28,34,34,4);ctx.fill();txt('技',437,-10,20,'#fff3e0','center',900);ctx.restore();}
 if(B.msgT>0&&B.msg){ctx.font=`900 24px ${FONT}`;const w=Math.max(320,ctx.measureText(B.msg).width+80);ctx.globalAlpha=Math.min(1,B.msgT*4);rr(ctx,W/2-w/2,26,w,50,25);ctx.fillStyle='rgba(16,10,22,.85)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.7)';ctx.lineWidth=2;ctx.stroke();txt(B.msg,W/2,52,24,'#f3e6c8','center',900);ctx.globalAlpha=1;}
 drawBattleHUD();if(B.cut)drawCut();if(B.state==='win')drawWin();if(B.state==='lose')drawLose();
 if(B.state==='intro'){const k=Math.min(1,B.t/.5);ctx.globalAlpha=1-k;ctx.fillStyle='#0a0610';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;}}
function enemyBar(e){const w=90*Math.min(1.6,e.size),x=e.x-w/2,y=e.y+14;ctx.fillStyle='rgba(10,6,16,.8)';rr(ctx,x-2,y-2,w+4,12,4);ctx.fill();ctx.fillStyle=e.boss?'#c84aff':'#e84a4a';ctx.fillRect(x,y,w*e.hp/e.mhp,8);
 const lab=`${e.name} Lv${e.lv}`;ctx.font=`700 15px ${FONT}`;const tw=ctx.measureText(lab).width;otxt(lab,e.x-(tw+22)/2+22+tw/2,y+24,15,'#f3e6c8','#1a0a10',4);ctx.fillStyle=ELEM[e.elem].c;ell(ctx,e.x-(tw+22)/2+8,y+24,8,8);ctx.fill();txt(e.elem==='無'?'':e.elem,e.x-(tw+22)/2+8,y+25,10,'#1a0a10','center',900);
 let sx=x+w+8;for(const[k,l,c]of[['burn','灼','#ff8a4a'],['poison','毒','#c890ff'],['stun','痺','#ffe060'],['brk','破','#ff6060'],['weak','弱','#c8a0ff']])if(e.status[k]){otxt(l,sx,y+4,14,c,'#1a0a10',3,'left');sx+=18;}}
function drawBattleHUD(){drawSlot();const y0=540;ctx.fillStyle='rgba(14,10,20,.94)';ctx.fillRect(0,y0,W,H-y0);ctx.fillStyle='#f0b44c';ctx.fillRect(0,y0,W,3);
 G.party.forEach((h,i)=>{const s=heroStats(h);const x=24+i*188,y=y0+16,w=178,hh=148;const act=B.state==='cmd'&&B.actor===i;
  rr(ctx,x,y,w,hh,10);ctx.fillStyle=act?'rgba(240,180,76,.18)':'rgba(255,255,255,.04)';ctx.fill();ctx.strokeStyle=act?'#f0b44c':'rgba(255,255,255,.1)';ctx.lineWidth=2;ctx.stroke();
  if(B.state==='cmd'&&B.menu==='target'&&(B.pending.t==='a1'||B.pending.t==='dead1')){const list=targetList(B.pending.t);const li=list.indexOf(h);if(li>=0){zone('ht'+i,x,y,w,hh,()=>{const c=B.pending;c.target=h;setCmd(c);});if(li===B.tcur){ctx.strokeStyle='#7cff9a';ctx.lineWidth=4;rr(ctx,x,y,w,hh,10);ctx.stroke();}}}
  ctx.fillStyle=ELEM[h.def.elem].c;ell(ctx,x+20,y+22,11,11);ctx.fill();txt(h.def.elem,x+20,y+23,13,'#1a0a10','center',900);
  const nmp=h.name.split('・');txt(nmp[0],x+38,y+22,20,h.hp>0?'#f3e6c8':'#a06060');txt(`${nmp[1]||h.def.cls} Lv${h.lv}`,x+w-10,y+23,13,'#c8b8a0','right');
  bar(x+12,y+46,w-24,12,h.hp/s.hp,h.hp/s.hp<.3?'#e84a4a':'#5ad07a');txt(`體 ${h.hp}/${s.hp}`,x+12,y+70,15,'#e8f0e0');
  bar(x+12,y+84,w-24,8,h.sp/s.sp,'#5a9aff');txt(`技 ${h.sp}/${s.sp}`,x+12,y+104,15,'#c8dcff');
  bar(x+12,y+120,w-24,8,h.gauge/100,h.gauge>=100?`hsl(${(G.t*200)%360},90%,60%)`:'#f0b44c');txt(h.gauge>=100?'奧義可用！':`氣 ${Math.floor(h.gauge)}%`,x+12,y+138,13,h.gauge>=100?'#ffe080':'#e8c890');});
 const px=782,py=y0+12,pw=474;
 if(B.state==='cmd'&&B.menu!=='target'){const o=curOptions();
  if(B.menu==='main'){const cols=3,bw=148,bh=64;o.forEach((op,i)=>{const cx=px+(i%cols)*(bw+8),cy=py+Math.floor(i/cols)*(bh+10)+4;button('bm'+i,cx,cy,bw,bh,op.l,()=>{B.cur=i;if(op.dis)SFX.no();else op.a();},{sel:i===B.cur&&!G.usingTouch,disabled:op.dis,size:op.ult?24:22,bg:op.ult?'rgba(200,60,40,.9)':undefined,border:op.ult?'#ffe080':undefined});});
   if(G.party.slice(0,B.actor).some(x=>x.hp>0)){const k=o.length;if(k<6)button('prev',px+(k%3)*156,py+Math.floor(k/3)*74+4,148,64,'◀ 上一位',()=>prevActor(),{size:19});else button('prev',px+pw-150,y0-50,150,40,'◀ 上一位',()=>prevActor(),{size:17});}}
  else{const per=4;const page=Math.floor(B.cur/per);const items=o.slice(page*per,page*per+per);
   button('back',px,py+2,70,148,'返回',()=>{B.menu='main';B.cur=0;SFX.sel();},{size:18});
   if(!o.length)txt(B.menu==='item'?'沒有可用的道具':'尚未習得技能',px+100,py+70,18,'#a09080');
   items.forEach((op,j)=>{const i=page*per+j;button('bs'+i,px+80,py+2+j*38,pw-80-(o.length>per?50:0),34,op.l,()=>{B.cur=i;if(op.dis)SFX.no();else op.a();},{sub:op.sub,sel:i===B.cur,disabled:op.dis,size:18,subSize:15,r:6});});
   if(o.length>per)button('pg',px+pw-44,py+2,44,148,'▼',()=>{B.cur=((page+1)*per)%o.length;SFX.sel();},{size:18});
   const cur=o[B.cur];if(cur&&cur.d)otxt(cur.d,W/2+120,y0-24,17,'#f3e6c8','#1a1020',4);}}
 else if(B.state==='cmd'&&B.menu==='target')button('tback',px+pw-150,py+40,150,64,'返回',()=>{B.menu=B.pending.kind==='skill'?'skill':B.pending.kind==='item'?'item':'main';SFX.sel();},{size:20});
 else if(B.state==='run')txt(`第 ${B.round} 回合`,px+pw/2,py+78,24,'rgba(243,230,200,.6)','center');}
function bar(x,y,w,h,k,col){ctx.fillStyle='rgba(0,0,0,.5)';rr(ctx,x,y,w,h,h/2);ctx.fill();if(k>0){ctx.fillStyle=col;rr(ctx,x,y,Math.max(h,w*clamp(k,0,1)),h,h/2);ctx.fill();}}
function drawCut(){const c=B.cut,k=c.t;const a=k<.15?k/.15:k>.95?Math.max(0,(1.15-k)/.2):1;ctx.save();ctx.globalAlpha=a;ctx.fillStyle='rgba(10,6,16,.55)';ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(W/2,H/2-40);ctx.rotate(-3*Math.PI/180);const bx=(1-Math.min(1,k*5))*-W;ctx.fillStyle=c.h.def.col;ctx.fillRect(-W+bx,-118,W*2,236);ctx.fillStyle='rgba(255,255,255,.14)';for(let i=0;i<28;i++){ctx.fillRect(-W+((i*97+k*1800)%(W*2)),-118+((i*37)%230),200,3);}
 ctx.fillStyle='#120a14';ctx.fillRect(-W,-126,W*2,8);ctx.fillRect(-W,118,W*2,8);
 ctx.save();ctx.beginPath();ctx.rect(-W,-118,W*2,236);ctx.clip();drawHero(ctx,c.h,-260-bx*.3,330,3.8,G.t,'atk',1);ctx.restore();
 otxt(c.sk.n,140-bx*.2,-12,76,'#fff3d0','#1a0a10',10,'center',SERIF);otxt('奧義',140-bx*.2,62,30,'#ffe080','#1a0a10',6,'center',SERIF);if(c.sk.vfx&&c.sk.vfx.line)otxt('「'+c.sk.vfx.line+'」',140-bx*.2,104,24,'#ffffff','#1a0a10',5,'center');ctx.restore();ctx.restore();}
function drawWin(){const r=B.result;const k=Math.min(1,B.t*3);ctx.fillStyle=`rgba(10,6,16,${.6*k})`;ctx.fillRect(0,0,W,H);ctx.save();ctx.globalAlpha=k;
 otxt('勝利',W/2,130,72,'#ffe080','#1a0a10',10,'center',SERIF);
 rr(ctx,W/2-360,186,720,330,14);ctx.fillStyle='rgba(30,22,40,.96)';ctx.fill();ctx.strokeStyle='#f0b44c';ctx.lineWidth=2;ctx.stroke();
 txt(`獲得經驗值 ${r.exp}`,W/2-320,224,24,'#f3e6c8');txt(`獲得文錢 ${r.gold}`,W/2+40,224,24,'#f0c878');
 let y=264;if(r.drop){txt(`掉落物：${ITEMS[r.drop].n}`,W/2-320,y,20,'#9affb0');y+=34;}if(r.eqDrop){txt(`獲得裝備：${r.eqDrop}`,W/2-320,y,20,'#ffd890');y+=34;}if(r.mats){txt(`妖怪素材：${r.mats}（可到交易所賣錢）`,W/2-320,y,18,'#c8e8ff');y+=32;}if(r.slot){fitTxt(r.slot,W/2-320,y,640,18,'#ffd860');y+=32;}
 if(r.ups.length){for(const u of r.ups.slice(0,4)){fitTxt(`${u.h.name} 升到 Lv${u.lv}！${u.learned.length?'　習得「'+u.learned.join('、')+'」':''}`,W/2-320,y,640,20,'#ffe080');y+=36;}}else txt('繼續磨練吧！',W/2-320,y,20,'#c8b8a0');
 if(B.t>.8)button('wok',W/2-110,H-160,220,60,'繼續',()=>endBattle(),{sel:true});ctx.restore();}
function drawLose(){const k=Math.min(1,B.t*2);ctx.fillStyle=`rgba(10,0,6,${.75*k})`;ctx.fillRect(0,0,W,H);ctx.globalAlpha=k;otxt('全滅',W/2,250,80,'#c84a4a','#000',10,'center',SERIF);txt('燈火熄滅了……',W/2,330,24,'#f3e6c8','center');if(B.t>.8)button('lok',W/2-110,H-210,220,60,'返回神社',()=>endBattle(),{sel:true});ctx.globalAlpha=1;}

// ================= 視窗：選單／裝備／編成／商店／鍛冶／出陣 =================
const BGI={};function bgImg(k){let i=BGI[k];if(!i){i=new Image();i.src='assets/bg/'+k+'.jpg';BGI[k]=i;}return i.complete&&i.naturalWidth?i:null;}
function bgCover(k,a,dark){const i=bgImg(k);if(!i)return false;const sc=Math.max(W/i.naturalWidth,H/i.naturalHeight),w=i.naturalWidth*sc,h=i.naturalHeight*sc;ctx.save();ctx.globalAlpha=a==null?1:a;ctx.drawImage(i,(W-w)/2,(H-h)/2,w,h);ctx.globalAlpha=1;if(dark){ctx.fillStyle='rgba(8,5,12,'+dark+')';ctx.fillRect(0,0,W,H);}ctx.restore();return true;}
function panelBG(t){t=String(t||'');return /合戰/.test(t)?'battle':/天下圖/.test(t)?'world_bg':/外交|人才|領地|出陣/.test(t)?'council':/人生|鍛冶|修行/.test(t)?'dojo':/族譜|氏神/.test(t)?'meditation':/商店|投資|交易|市/.test(t)?'sakai':'town_bg';}
['azuchi','battle','council','dojo','meditation','sakai','town_bg','world_bg'].forEach(k=>{try{bgImg(k)}catch(e){}});
function panel(x,y,w,h,title){if(!bgCover(panelBG(title),1,.55)){ctx.fillStyle='rgba(8,5,12,.6)';ctx.fillRect(0,0,W,H);}rr(ctx,x,y,w,h,16);ctx.fillStyle='rgba(28,20,38,.95)';ctx.fill();ctx.strokeStyle='#f0b44c';ctx.lineWidth=3;ctx.stroke();if(title)txt(title,x+28,y+36,28,'#f3e6c8','left',900);}


