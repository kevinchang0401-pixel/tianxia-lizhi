// ===== 立志錄：路上妖魔・人妖共生（taiko_yokai）=====
// 大地圖街道上遊蕩的妖魔隊伍（G.tk.yk）。敵對者擋路開戰、友善者開啟小故事。
// 資料只放 G.tk.yk；透過包裝 drawWmap / advanceDay / endBattle 掛勾。
const YK_T={
 onibi:{n:'鬼火',land:'jp',kind:'wisp',art:'unit_wraith',col:'#7fb8ff',drop:'靈珠',dp:.18,say:'青白的火團在街道上無聲地飄近……'},
 tengu:{n:'鴉天狗',land:'jp',kind:'crow',art:'unit_tengu',col:'#8a8ac8',drop:'天狗羽',dp:.3,say:'振翅聲掠過頭頂，黑羽遮住了月光！'},
 kappa:{n:'河童',land:'jp',kind:'koi',art:'unit_umibozu',col:'#4ac0a0',drop:'清露藥膏',dp:.35,say:'渡口的水面咕嘟咕嘟冒起泡來。'},
 tsuchigumo:{n:'土蜘蛛',land:'jp',kind:'kodama',art:null,sil:'spider',col:'#c89a5a',drop:'妖骨',dp:.5,say:'路旁草叢裡，八隻紅眼同時睜開。'},
 kitsune:{n:'野狐',land:'jp',kind:'fox',art:'unit_fox',col:'#ffe2a0',drop:'妖骨',dp:.4,say:'明明是大白天，路邊卻下起了狐雨。'},
 ushioni:{n:'牛鬼',land:'jp',kind:'skull',art:'unit_oni',col:'#ff6a4a',drop:'鬼角',dp:.4,say:'牛首鬼身的巨影踏碎了路標！'},
 jiangshi:{n:'殭屍',land:'cn',kind:'skull',art:null,sil:'jiangshi',col:'#9ad0a0',drop:'還魂香',dp:.12,say:'一排貼著黃符的屍首，跳著擋在路中央。'},
 shanxiao:{n:'山魈',land:'cn',kind:'imp',art:'unit_bamboo',col:'#8ad05a',drop:'青竹嫩筍',dp:.4,say:'獨腳的山魈從林間躍出，咧嘴怪笑。'},
 huapi:{n:'畫皮',land:'cn',kind:'shade',art:'boss_fox',col:'#ff7aa8',drop:'落櫻染布',dp:.25,say:'路邊哭泣的美人回過頭——臉是畫上去的。'},
 jiuwei:{n:'九尾妖狐',land:'cn',kind:'fox',art:'unit_fox',col:'#ffcc55',drop:'靈珠',dp:.3,say:'九條尾巴在暮色中如火焰般展開。'},
 taotie:{n:'饕餮幼獸',land:'cn',kind:'golem',art:'boss_kaji',col:'#ff8a3a',drop:'鬼角',dp:.45,say:'貪食的巨獸嗅到了你們的乾糧味。'},
 shoku:{n:'蝕月眷屬',land:'*',kind:'shade',art:'boss_eclipse',col:'#c08aff',drop:'靈珠',dp:.5,say:'黑月的碎影在路上凝成人形！'}
};
const YK_F={
 f_fox:{n:'稻荷狐・小判屋',land:'jp',art:'unit_fox',col:'#ffd27a'},
 f_kappa:{n:'河童渡守・三郎太',land:'jp',art:'unit_umibozu',col:'#6ae0c0'},
 f_tengu:{n:'天狗隱者・鞍馬坊',land:'jp',art:'unit_tengu',col:'#b0b0ff'},
 f_ghost:{n:'迷途幽魂',land:'*',art:'unit_wraith',col:'#cfe0ff'},
 f_huxian:{n:'狐仙茶肆・胡三娘',land:'cn',art:'boss_fox',col:'#ffb0c8'},
 f_wood:{n:'山魈樵夫・阿木',land:'cn',art:'unit_bamboo',col:'#b8f08a'},
 f_lamp:{n:'提燈小僧',land:'*',art:null,sil:'lamp',col:'#ffd27a',lamp:1}
};
const YK_BG={f_fox:'sakai',f_kappa:'dlg_port',f_tengu:'meditation',f_ghost:'dlg_temple',f_huxian:'dlg_tea',f_wood:'tac_mountain',f_lamp:'dlg_temple'};
// 對話框立繪：友善妖怪與劇情中的妖怪角色
const YK_ART={'小判屋':'unit_fox','三郎太':'unit_umibozu','鞍馬坊':'unit_tengu','迷途幽魂':'unit_wraith','胡三娘':'boss_fox','山魈樵夫':'unit_bamboo','白藏主':'unit_fox','葛葉':'boss_fox','水虎':'unit_umibozu','畫皮姬':'boss_fox','蝕月使者':'boss_eclipse','飯綱':'unit_tengu','牛鬼':'unit_oni','山魈':'unit_bamboo','鬼火':'unit_wraith','雪女':'boss_fox','伏魔僧':'boss_onmyoji','河伯':'boss_umibozu'};
try{if(typeof NAMEART==='object')for(const k in YK_ART)if(!NAMEART[k])NAMEART[k]=YK_ART[k];}catch(e){}
const YKR={t:0,last:0,cool:0,hover:null};
function ykD(){const t=tkInit();let Y=t.yk;if(!Y||typeof Y!=='object')Y=t.yk={};
 if(!Array.isArray(Y.b))Y.b=[];Y.calm=Y.calm||{};Y.kill=Y.kill||{};Y.met=Y.met||{};Y.seq=Y.seq||1;if(Y.kills==null)Y.kills=0;if(Y.day==null)Y.day=G.day||1;return Y;}
function ykFl(){return (G.flags=G.flags||{});}
function ykNight(){return Math.floor(((G.day||1)-1)/6)%2===1;}
function ykNewMoon(){try{return tkMonth()%6===5;}catch(e){return false;}}
function ykPhase(){return ykNewMoon()?(ykNight()?'新月之夜':'新月'):ykNight()?'夜':'晝';}
function ykRoads(land){const K=kuniInit();const out=[];ROADS.forEach((r,i)=>{if(K[r[0]].land===land&&K[r[1]].land===land)out.push(i);});return out;}
function ykDun(i){const k=kuniInit()[i];return !!(k&&k.si>0);}
// 區域等級：最近的迷宮國 si（1~7），依玩家進度封頂
function ykRegLv(ri){const K=kuniInit(),r=ROADS[ri];if(!r)return 1;const mx=(K[r[0]].x+K[r[1]].x)/2,my=(K[r[0]].y+K[r[1]].y)/2,land=K[r[0]].land;let best=1,bd=1e9;K.forEach(k=>{if(k.land!==land||!(k.si>0))return;const d=Math.hypot(k.x-mx,k.y-my);if(d<bd){bd=d;best=k.si;}});return best;}
function ykArea(b){const reg=ykRegLv(b.r),pro=(G.beaten||0)+1;let a=Math.min(reg,pro+(ykNight()||ykNewMoon()?1:0));if(YK_T[b.t]&&YK_T[b.t].land==='*')a=Math.min(a+1,pro+1);return clamp(a,1,AREAS.length);}
function ykCalm(ri){const Y=ykD(),r=ROADS[ri];return (Y.calm[r[0]]||0)>G.day||(Y.calm[r[1]]||0)>G.day;}
function ykTarget(land){let n=land==='jp'?8:6;if(ykNight())n+=2;if(ykNewMoon())n+=4;return n;}
function ykSpawn(land,fr){const Y=ykD(),rs=ykRoads(land).filter(i=>!ykCalm(i)||fr);if(!rs.length)return null;
 const wts=rs.map(i=>(ykDun(ROADS[i][0])||ykDun(ROADS[i][1]))?3:1);let s=wts.reduce((a,b)=>a+b,0)*Math.random(),ri=rs[0];for(let k=0;k<rs.length;k++){s-=wts[k];if(s<=0){ri=rs[k];break;}}
 const nearDun=ykDun(ROADS[ri][0])||ykDun(ROADS[ri][1]);let t;
 if(fr){const L=Object.keys(YK_F).filter(k=>{const f=YK_F[k];if(f.lamp)return nearDun;return f.land===land||f.land==='*';});t=tkPick(L);}
 else{const L=Object.keys(YK_T).filter(k=>YK_T[k].land===land);t=(nearDun&&Math.random()<.3)||(ykNewMoon()&&Math.random()<.25)?'shoku':tkPick(L);}
 const b={id:Y.seq++,t,fr:fr?1:0,land,r:ri,u:.15+Math.random()*.7,dir:Math.random()<.5?1:-1,sp:.7+Math.random()*.6,seed:Math.random()*6.28,born:G.day,cd:0};Y.b.push(b);return b;}
function ykEnsure(land){const Y=ykD();Y.b=Y.b.filter(b=>b&&ROADS[b.r]&&(b.fr?YK_F[b.t]:YK_T[b.t]));
 const hos=Y.b.filter(b=>b.land===land&&!b.fr),fri=Y.b.filter(b=>b.land===land&&b.fr);
 // 被平定的區域：敵對妖魔離開
 for(const b of hos)if(ykCalm(b.r)&&b.cd<=G.day)b.gone=1;Y.b=Y.b.filter(b=>!b.gone);
 const tg=ykTarget(land);let n=Y.b.filter(b=>b.land===land&&!b.fr).length;let guard=0;while(n<tg&&guard++<20){if(!ykSpawn(land,0))break;n++;}
 if(n>tg+2){const ex=Y.b.filter(b=>b.land===land&&!b.fr);for(let k=0;k<n-tg-2&&k<ex.length;k++)ex[k].gone=1;Y.b=Y.b.filter(b=>!b.gone);}
 let f=fri.length;guard=0;while(f<2&&guard++<6){if(!ykSpawn(land,1))break;f++;}}
// 沿街道移動；走到盡頭就換一條相連的路
function ykStep(b,du){b.u+=b.dir*du;let k=0;while((b.u>.88||b.u<.12)&&k++<4){const r=ROADS[b.r],end=b.u>.88?r[1]:r[0],K=kuniInit();
  const nx=[];ROADS.forEach((q,i)=>{if(i!==b.r&&(q[0]===end||q[1]===end)&&K[q[0]].land===b.land&&K[q[1]].land===b.land)nx.push(i);});
  if(!nx.length||Math.random()<.15){b.dir=-b.dir;b.u=b.u>.88?.88:.12;break;}
  const over=b.u>.88?b.u-.88:.12-b.u;const ni=tkPick(nx);b.r=ni;if(ROADS[ni][0]===end){b.u=.12+over;b.dir=1;}else{b.u=.88-over;b.dir=-1;}}}
function ykDay(){const Y=ykD();if(Y.day===G.day)return;const dd=Math.max(1,Math.min(6,G.day-Y.day));Y.day=G.day;
 for(const b of Y.b){for(let i=0;i<dd;i++)ykStep(b,.03+Math.random()*.05);}
 for(const k in Y.calm)if(Y.calm[k]<=G.day)delete Y.calm[k];
 // 友善妖怪會隨時日離去，換新的面孔
 Y.b=Y.b.filter(b=>!(b.fr&&G.day-b.born>14&&Math.random()<.3));
 ykEnsure('jp');ykEnsure('cn');}
// ---- 繪製 ----
function ykSil(kind,x,y,r,col,t){ctx.save();if(kind!=='lamp'){const bg=ctx.createRadialGradient(x,y-r*.2,r*.1,x,y-r*.2,r*1.5);bg.addColorStop(0,col+'aa');bg.addColorStop(1,col+'00');ctx.fillStyle=bg;ctx.beginPath();ctx.arc(x,y-r*.2,r*1.5,0,7);ctx.fill();}ctx.fillStyle='#120c16';
 if(kind==='spider'){ctx.strokeStyle='#120c16';ctx.lineWidth=Math.max(2,r*.07);for(let i=0;i<4;i++)for(const s of[-1,1]){const a=.5+i*.35;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+s*r*1.1*Math.cos(a-1),y-r*.7,x+s*r*1.25,y+r*(.2+i*.22)+Math.sin(t*6+i)*2);ctx.stroke();}ell(ctx,x,y,r*.7,r*.55);ctx.fill();}
 else if(kind==='jiangshi'){ctx.fillRect(x-r*.45,y-r*.4,r*.9,r*1.1);ell(ctx,x,y-r*.55,r*.42,r*.42);ctx.fill();ctx.fillRect(x-r*.95,y-r*.35,r*1.9,r*.22);ctx.fillStyle='#e8c84a';ctx.fillRect(x-r*.12,y-r*.95,r*.24,r*.5);}
 else if(kind==='lamp'){ell(ctx,x,y+r*.2,r*.55,r*.7);ctx.fill();ell(ctx,x,y-r*.5,r*.4,r*.4);ctx.fill();const g=ctx.createRadialGradient(x+r*.6,y-r*.1,1,x+r*.6,y-r*.1,r*.8);g.addColorStop(0,'rgba(255,220,120,.95)');g.addColorStop(1,'rgba(255,160,40,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x+r*.6,y-r*.1,r*.8,0,7);ctx.fill();ctx.fillStyle='#ffcf6a';ell(ctx,x+r*.6,y-r*.1,r*.22,r*.3);ctx.fill();}
 else{ell(ctx,x,y,r*.8,r*.85);ctx.fill();}
 const ey=kind==='spider'?y-r*.15:y-r*.55,glow=.6+.4*Math.sin(t*5);ctx.shadowColor=col;ctx.shadowBlur=10;ctx.fillStyle=kind==='lamp'?'#ffe9b0':`rgba(255,${kind==='spider'?60:220},${kind==='spider'?40:120},${glow})`;
 for(const s of[-1,1]){ell(ctx,x+s*r*.17,ey,r*.09,r*.06);ctx.fill();}if(kind==='spider'){for(const s of[-1,1]){ell(ctx,x+s*r*.34,ey-r*.1,r*.06,r*.05);ctx.fill();}}ctx.restore();}
function ykToken(b,x,y,t,near){const D=b.fr?YK_F[b.t]:YK_T[b.t];if(!D)return;const bob=Math.sin(t*3+b.seed)*2.5,R=16,yy=y-6+bob,cool=b.cd>G.day;
 ctx.save();if(cool)ctx.globalAlpha=.45;
 const g=ctx.createRadialGradient(x,yy,4,x,yy,R*2.1);g.addColorStop(0,b.fr?'rgba(255,220,120,.42)':'rgba(170,60,220,.48)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,yy,R*2.1,0,7);ctx.fill();
 ctx.fillStyle='rgba(0,0,0,.35)';ell(ctx,x,y+11,12,4);ctx.fill();
 ctx.save();ctx.beginPath();ctx.arc(x,yy,R,0,7);ctx.clip();ctx.fillStyle=b.fr?'#2a2416':'#1a0e20';ctx.fillRect(x-R,yy-R,R*2,R*2);
 const im=D.art?tkArt(D.art):null;if(im)tkCover(im,x-R,yy-R,R*2,R*2,.12);else ykSil(D.sil||'blob',x,yy+2,R*.95,D.col,t);ctx.restore();
 ctx.lineWidth=3;ctx.strokeStyle=b.fr?'#ffd27a':`rgba(232,64,90,${.75+.25*Math.sin(t*4+b.seed)})`;ctx.beginPath();ctx.arc(x,yy,R,0,7);ctx.stroke();
 ctx.lineWidth=1.5;ctx.strokeStyle=D.col;ctx.beginPath();ctx.arc(x,yy,R+3.5,0,7);ctx.stroke();
 // 小角標：敵＝朱色「妖」、友＝金色「友」
 ctx.fillStyle=b.fr?'#c89030':'#a8202c';ctx.beginPath();ctx.arc(x+R*.8,yy-R*.8,7,0,7);ctx.fill();txt(b.fr?'友':'妖',x+R*.8,yy-R*.8+1,10,'#fff4dc','center',900);
 if(near){const lab=b.fr?D.n:`${D.n}　Lv${AREAS[ykArea(b)-1].lv[0]}~${AREAS[ykArea(b)-1].lv[1]}`;ctx.font=`900 14px ${FONT}`;const tw=ctx.measureText(lab).width+18;rr(ctx,x-tw/2,yy-R-30,tw,22,11);ctx.fillStyle=b.fr?'rgba(60,44,14,.9)':'rgba(40,10,30,.9)';ctx.fill();ctx.strokeStyle=b.fr?'#ffd27a':'#e8405a';ctx.lineWidth=1.5;ctx.stroke();txt(lab,x,yy-R-19,14,b.fr?'#ffe7b0':'#ffd0d8','center',900);}
 ctx.restore();}
function ykPos(b,L){const r=ROADS[b.r],A=L.pos[r[0]],Bp=L.pos[r[1]];if(!A||!Bp)return null;return[A[0]+(Bp[0]-A[0])*b.u,A[1]+(Bp[1]-A[1])*b.u];}
function ykWmap(o){const w=G.wm;if(!w||G.overlay!==o)return;const L=wmLay();wmSetup(w,L);const Y=ykD();
 const now=performance.now();if(now-YKR.last>400)YKR.cool=1.6;const dt=Math.min(.05,(now-(YKR.last||now))/1000);YKR.last=now;YKR.cool=Math.max(0,YKR.cool-dt);
 if(Y.day!==G.day)ykDay();if(!Y.b.some(b=>b.land===w.land))ykEnsure(w.land);
 const t=now/1000,[px,py]=L.U(w.nx,w.ny),bands=Y.b.filter(b=>b.land===w.land);
 // 玩家移動時妖魔也在走；夜裡會朝玩家靠近
 if(w.mv){for(const b of bands){const p=ykPos(b,L);if(!p)continue;if(!b.fr&&ykNight()&&Math.hypot(p[0]-px,p[1]-py)<150){const r=ROADS[b.r],A=L.pos[r[0]],Bq=L.pos[r[1]];const dA=Math.hypot(A[0]-px,A[1]-py),dB=Math.hypot(Bq[0]-px,Bq[1]-py);b.dir=dB<dA?1:-1;}ykStep(b,dt*.02*b.sp);}}
 const F={mx:16,my:70,mw:W-32,mh:H-154};// 畫面上的地圖框（不受縮放影響）
 ctx.save();ctx.beginPath();ctx.rect(F.mx,F.my,F.mw,F.mh);ctx.clip();
 if(ykNight()||ykNewMoon()){ctx.fillStyle=ykNewMoon()?'rgba(40,10,60,.22)':'rgba(10,20,50,.18)';ctx.fillRect(F.mx,F.my,F.mw,F.mh);}
 let hit=null;const vis=[];for(const b of bands){const p=ykPos(b,L);if(!p)continue;vis.push([b,p]);}
 vis.sort((a,c)=>a[1][1]-c[1][1]);const near=vis.map(v=>[v[0],Math.hypot(v[1][0]-px,v[1][1]-py)]).filter(v=>v[1]<170).sort((a,c)=>a[1]-c[1]).slice(0,2).map(v=>v[0]);for(const[b,p]of vis){const d=Math.hypot(p[0]-px,p[1]-py);ykToken(b,p[0],p[1],t,near.includes(b));if(d<19&&b.cd<=G.day&&!hit)hit=b;}
 // 狀態小牌
 const ph=ykPhase(),nh=bands.filter(b=>!b.fr).length;const lab=`${ph}・路上妖魔 ${nh}`;ctx.font=`900 15px ${FONT}`;const tw=ctx.measureText(lab).width+30;const cx0=F.mx+F.mw-tw-72,cy0=F.my+F.mh-38;rr(ctx,cx0,cy0,tw,28,14);ctx.fillStyle=ykNewMoon()?'rgba(70,20,90,.9)':ykNight()?'rgba(20,30,70,.9)':'rgba(60,40,20,.85)';ctx.fill();ctx.strokeStyle='#f0b44c';ctx.lineWidth=1.5;ctx.stroke();
 ctx.fillStyle=ykNight()||ykNewMoon()?'#e8e0ff':'#ffd27a';ctx.beginPath();ctx.arc(cx0+14,cy0+14,6,0,7);ctx.fill();if(ykNewMoon()){ctx.fillStyle='#2a1038';ctx.beginPath();ctx.arc(cx0+16,cy0+13,5.5,0,7);ctx.fill();}
 txt(lab,cx0+24,cy0+15,15,'#fff3d0','left',900);
 ctx.restore();
 if(!hit||YKR.cool>0||G.dialog||G.trans||G.monthMsgs||(G.storyQ&&G.storyQ.length)||(G.choiceQ&&G.choiceQ.length)||(G.evQ&&G.evQ.length))return;
 ykMeet(hit,w);}
function ykAuto(){const w=G.wm;return !!(G.autoB||(w&&(w.nav||w.enc)));}
function ykMeet(b,w){w.path=[];w.gk='';YKR.cool=2;
 if(b.fr){if(ykAuto()){b.cd=G.day+2;toast(`途中遇見「${YK_F[b.t].n}」，牠揮了揮手（自動中）`,1600);return;}ykFriend(b);return;}
 b.cd=G.day+1;G.overlay={type:'tkykcut',bid:b.id,t0:performance.now(),back:{type:'wmap'}};SFX.cut();G.shake=.2;}
function ykBand(id){return ykD().b.find(b=>b.id===id)||null;}
function ykEvade(){const h=tkLead();let c=.3+((h&&h.lv)||1)*.008;if(typeof tkSkill==='function'){try{c+=(+tkSkill('忍術')||0)*.05;}catch(e){}}
 if(G.party&&G.party.some(x=>x.job==='ninja'&&x.hp>0))c+=.12;if(ykFl()['ITEM_狐火燈籠'])c+=.1;if(ykD().sure)return 1;return clamp(c,.1,.92);}
function ykFight(b){const w=G.wm,T=YK_T[b.t],area=ykArea(b);const ent={kind:T.kind,area,wm:1,yk:b.id};
 G.wmBack=true;G.overlay=null;G.safeT=1.2;if(w)w.path=[];startBattle(ent);
 try{if(B&&B.ens&&B.ens[0]){B.ens[0].name=T.n;B.ens[0].demon=true;B.ykName=T.n;}}catch(e){console.error('YKFIGHT '+e.message);}}
// 擋路演出（燈墨風墨刷＋立繪圓框）
TK.ov.tkykcut=function(o){const b=ykBand(o.bid),T=b&&YK_T[b.t];if(!b||!T){G.overlay=o.back||null;return;}
 const k=Math.min(1,(performance.now()-o.t0)/420),t=performance.now()/1000;
 tkBackdrop(G.wm&&G.wm.land==='cn'?'tac_mountain':'ninja',.72);
 // 墨刷帶
 ctx.save();ctx.translate(W/2,H/2-30);ctx.rotate(-.05);const bw=W*1.15*k;ctx.fillStyle='rgba(6,3,8,.92)';ctx.beginPath();ctx.moveTo(-bw/2,-92);for(let x=-bw/2;x<=bw/2;x+=40)ctx.lineTo(x,-92+Math.sin(x*.07)*9+((x*7)%13));ctx.lineTo(bw/2,96);for(let x=bw/2;x>=-bw/2;x-=40)ctx.lineTo(x,96+Math.cos(x*.05)*10-((x*5)%11));ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(200,50,60,.85)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-bw/2,-80);ctx.lineTo(bw/2,-86);ctx.stroke();ctx.beginPath();ctx.moveTo(-bw/2,86);ctx.lineTo(bw/2,80);ctx.stroke();
 for(let i=0;i<14;i++){ctx.fillStyle='rgba(6,3,8,.85)';ctx.beginPath();ctx.arc(-bw/2+((i*173)%Math.max(1,bw)),(i%2?-1:1)*(98+((i*13)%10)),2+(i%3)*2,0,7);ctx.fill();}
 ctx.restore();
 // 立繪圓框
 const cx=300-(1-k)*200,cy=H/2-30,R=150;ctx.save();ctx.globalAlpha=k;const gg=ctx.createRadialGradient(cx,cy,R*.6,cx,cy,R*1.5);gg.addColorStop(0,'rgba(200,40,80,.5)');gg.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gg;ctx.beginPath();ctx.arc(cx,cy,R*1.5,0,7);ctx.fill();
 ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.clip();ctx.fillStyle='#1a0e20';ctx.fillRect(cx-R,cy-R,R*2,R*2);const im=T.art?tkArt(T.art):null;if(im)tkCover(im,cx-R,cy-R,R*2,R*2,.1);else ykSil(T.sil||'blob',cx,cy+20,R*.9,T.col,t);ctx.restore();
 ctx.lineWidth=6;ctx.strokeStyle='#c8323c';ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#f0b44c';ctx.beginPath();ctx.arc(cx,cy,R+8,0,7);ctx.stroke();ctx.restore();
 const sc=1+(1-k)*.6;ctx.save();ctx.translate(780,H/2-62);ctx.scale(sc,sc);otxt('妖魔擋路！',0,0,76,'#fff3d0','#c8323c',10,'center',SERIF);ctx.restore();
 const area=ykArea(b),A=AREAS[area-1],road=ROADS[b.r][2]||'街道';
 otxt(`${T.n}　Lv${A.lv[0]}~${A.lv[1]}　於${road}`,780,H/2+8,26,'#ffd27a','#1a0a14',6);
 fitTxt(T.say,780,H/2+50,560,20,'#f3e6c8','center');
 const ev=ykEvade(),pct=Math.round(ev*100),auto=ykAuto();
 if(k>=1){button('ykfight',W/2-250,H-150,240,60,'⚔ 迎戰',()=>{SFX.ok();ykFight(b);},{size:24,sel:true,bg:'rgba(140,30,40,.95)'});
  button('ykrun',W/2+10,H-150,240,60,`迴避（${pct}%）`,()=>{const Y=ykD();if(Math.random()<ev){if(Y.sure)Y.sure=0;b.cd=G.day+1;b.dir=-b.dir;ykStep(b,.15);G.overlay=o.back||{type:'wmap'};SFX.sel();toast(`避開了${T.n}，悄悄繞過${road}`,1800);YKR.cool=2;}else{toast('迴避失敗！被妖魔纏住了',1600);SFX.no();ykFight(b);}},{size:22});
  if(auto){const left=Math.max(0,2.2-(performance.now()-o.t0)/1000);fitTxt(`自動中：${left.toFixed(1)} 秒後迎戰`,W/2,H-66,400,17,'#f0c878','center');if(left<=0){ykFight(b);return;}}
  else fitTxt('提示：忍術、忍者隊員與「狐火燈籠」能提高迴避率',W/2,H-66,560,16,'#c8b8a0','center');}
 if(pressed.ok&&k>=1){SFX.ok();ykFight(b);}};
// ---- 戰後 ----
function ykAfter(info){const Y=ykD(),b=Y.b.find(x=>x.id===info.id);const T=b&&YK_T[b.t];YKR.cool=2;if(!info.win||!b||!T)return;
 const area=info.area||ykArea(b),gold=30+25*area+tkRnd(0,20*area),exp=8*area+tkRnd(0,6*area);G.gold+=gold;
 for(const h of G.roster){if(!h.joined)continue;h.exp+=h.active?exp:Math.round(exp*.5);while(h.exp>=expNeed(h.lv)){h.exp-=expNeed(h.lv);const o=heroStats(h);h.lv++;const n=heroStats(h);h.hp+=n.hp-o.hp;h.sp+=n.sp-o.sp;}}
 const out=[`討伐妖魔「${T.n}」：文錢 +${gold}、經驗 +${exp}`];
 if(Math.random()<T.dp+(ykNewMoon()?.1:0)){const nm=T.drop;const ik=Object.keys(ITEMS).find(k=>ITEMS[k].n===nm),gk=Object.keys(GOODS).find(k=>GOODS[k].n===nm);if(ik)G.items[ik]=(G.items[ik]||0)+1;else if(gk){G.cargo=G.cargo||{};G.cargo[gk]=(G.cargo[gk]||0)+1;}else{const f=ykFl();f['ITEM_'+nm]=(f['ITEM_'+nm]||0)+1;}out.push(`掉落「${nm}」`);}
 b.gone=1;Y.b=Y.b.filter(x=>!x.gone);const r=ROADS[b.r];Y.calm[r[0]]=G.day+10;Y.calm[r[1]]=G.day+10;
 Y.kills++;Y.kill[b.t]=(Y.kill[b.t]||0)+1;const f=ykFl();f.YK_KILL=Y.kills;f['YKK_'+b.t]=1;for(const n of[1,3,8,15,30])if(Y.kills>=n)f['YK_KILL_'+n]=1;
 if(Y.q&&Y.q.got<Y.q.need){Y.q.got++;if(Y.q.got>=Y.q.need)out.push(`幽魂的委託完成！回到路上再遇見它吧`);}
 setTimeout(()=>{try{toast(out.join('　'),3200);}catch(e){}},900);}
// ---- 友善妖怪：對話＋選項 ----
function ykFriend(b){const F=YK_F[b.t],Y=ykD();Y.met[b.t]=(Y.met[b.t]||0)+1;const f=ykFl();const kn=ROADS[b.r][2]||'街道';
 const L={
  f_fox:['哎呀，客官腳程真快。','小判屋在這條路上擺攤三百年了。','狐族的貨不騙人，騙人的是人心喔。'],
  f_kappa:['喂——要過河嗎？','三郎太的渡船，比人類的船還穩。',f.YK_PACT_KAPPA?'聽說你在江東幫過水族，船錢打折！':'船錢嘛……給條小黃瓜也行。'],
  f_tengu:['……汝腳步虛浮，劍意未定。','吾在鞍馬山教過一個牛若丸。','想學的話，就拿出誠意來。'],
  f_ghost:Y.q&&Y.q.got>=Y.q.need?['……妖氣散了。','我終於能看清回家的路。','謝謝你，旅人。這個請收下。']:Y.q?['……還有作祟的妖魔在路上。',`還差 ${Y.q.need-Y.q.got} 隻，拜託了。`]:['……好冷，這裡是哪裡？',`我在${kn}被妖魔追趕，一直走不出去。`,'能不能……替我把它們趕走？'],
  f_huxian:['客官，進來歇歇腳吧。','胡三娘的茶，人喝了養神，妖喝了養性。','這亂世，人和妖都需要一盞熱茶。'],
  f_wood:['嘿！人類！別怕別怕。','阿木只有一條腿，砍柴可不輸人。','這山路阿木最熟了，要幫忙嗎？'],
  f_lamp:['燈守大人！是燈守大人！','小僧在迷宮外替迷路的人提燈。','最近蝕月的影子，越來越多了……']};
 say(F.n,L[b.t]||['……'],()=>{G.overlay={type:'tkykmeet',bid:b.id,back:{type:'wmap'}};});}
function ykGive(n,c){const ik=Object.keys(ITEMS).find(k=>ITEMS[k].n===n),gk=Object.keys(GOODS).find(k=>GOODS[k].n===n);if(ik)G.items[ik]=(G.items[ik]||0)+c;else if(gk){G.cargo=G.cargo||{};G.cargo[gk]=(G.cargo[gk]||0)+c;}else{const f=ykFl();f['ITEM_'+n]=(f['ITEM_'+n]||0)+c;}}
function ykExp(n){for(const h of G.roster){if(!h.joined)continue;h.exp+=h.active?n:Math.round(n*.5);while(h.exp>=expNeed(h.lv)){h.exp-=expNeed(h.lv);const o=heroStats(h);h.lv++;const s=heroStats(h);h.hp+=s.hp-o.hp;h.sp+=s.sp-o.sp;}}}
function ykSkillUp(nm,n){if(typeof tkSkillGain==='function'){try{tkSkillGain(nm,n);return `「${nm}」修練 +${n}`;}catch(e){}}ykExp(n*2);return `經驗 +${n*2}`;}
function ykFerry(w){const K=kuniInit(),here=w.last;let q=typeof wmQuest==='function'?wmQuest():-1;if(q<0||K[q].land!==w.land||q===here){const c=w.nodes.filter(i=>i!==here&&K[i].si<0);q=c.length?tkPick(c):-1;}
 if(q<0)return null;w.nx=K[q].x;w.ny=K[q].y;w.path=[];w.last=q;w.blk[q]=1;w.at=q;advanceDay();return K[q].n;}
function ykOpts(b){const Y=ykD(),f=ykFl(),w=G.wm,area=ykArea(b),done=(l,x)=>{b.gone=1;Y.b=Y.b.filter(q=>!q.gone);tkMsg(YK_F[b.t].n,l,x||{type:'wmap'});};
 switch(b.t){
 case 'f_fox':{const bone=(G.cargo&&G.cargo.bone)||0,horn=(G.cargo&&G.cargo.horn)||0,val=Math.round(bone*40*1.8+horn*110*1.8);return[
  {t:f['ITEM_狐火燈籠']?'狐火燈籠（已持有）':'買下狐火燈籠（300 文）',s:'迴避妖魔的成功率 +10%',dis:!!f['ITEM_狐火燈籠']||G.gold<300,fn:()=>{G.gold-=300;f['ITEM_狐火燈籠']=1;f.YKM_FOX=1;SFX.coin();done(['買下了狐火燈籠。','青白的狐火在燈籠裡輕輕搖晃。','（迴避妖魔的成功率 +10%）']);}},
  {t:`把妖骨、鬼角賣給牠（${val} 文）`,s:'狐族收購價比市集高八成',dis:val<=0,fn:()=>{G.gold+=val;G.cargo.bone=0;G.cargo.horn=0;SFX.coin();done([`狐商人瞇眼數錢：「好貨、好貨。」`,`文錢 +${val}`]);}},
  {t:'聽牠說妖市的傳聞',s:'經驗與一條線索',fn:()=>{f.YKM_FOX=1;ykExp(20*area);done(['「京都伏見的狐族正在籌備嫁入行列，','　要是人類肯護送，那可是大功德。」',`經驗 +${20*area}（線索：去山城看看）`]);}}];}
 case 'f_kappa':return[
  {t:f.YK_PACT_KAPPA?'搭渡船（免費）':'付 30 文搭渡船',s:'直接渡到任務點或遠方的國，過一天',dis:!f.YK_PACT_KAPPA&&G.gold<30,fn:()=>{if(!f.YK_PACT_KAPPA)G.gold-=30;const n=w&&ykFerry(w);f.YKM_KAPPA=1;done(n?['河童一篙撐出，水霧散開時——',`你們已經到了「${n}」附近。`]:['今天水太急，船開不了。']);}},
  {t:'跟河童比相撲',s:'贏了有賞，輸了會掉進河裡',fn:()=>{const h=tkLead(),p=.45+((h&&h.lv)||1)*.006;f.YKM_KAPPA=1;if(Math.random()<p){const g=60*area;G.gold+=g;G.fame=(G.fame||0)+5;done(['你一記上手投把三郎太摔了出去！','「好力氣！這是河童一族的敬意。」',`文錢 +${g}、名聲 +5`]);}else{for(const x of G.party)x.hp=Math.max(1,Math.round(x.hp*.9));ykExp(10*area);done(['噗通！你被摔進了河裡。','三郎太大笑：「再練練吧！」',`隊伍體力 -10%、經驗 +${10*area}`]);}}},
  {t:'送牠一條小黃瓜（10 文）',s:'河童好感上升',dis:G.gold<10,fn:()=>{G.gold-=10;f.YKM_KAPPA=1;f.AFF_河童=(f.AFF_河童||0)+5;ykGive('清露藥膏',1);done(['三郎太喀滋喀滋地啃完：「夠意思！」','牠塞給你一罐河底的藥膏。','獲得「清露藥膏」×1、河童好感 +5']);}}];
 case 'f_tengu':return[
  {t:'請教劍術',s:'劍術修練',fn:()=>{f.YKM_TENGU=1;done(['鞍馬坊折下一根樹枝，一揮——','你的刀被打飛了三丈遠。',ykSkillUp('劍術',25)]);}},
  {t:'請教忍術',s:'忍術越高越容易避開妖魔',fn:()=>{f.YKM_TENGU=1;done(['「影隨月移，人隨影走。」','你學會了在月影下藏身的步法。',ykSkillUp('忍術',25)]);}},
  {t:'奉上一壺酒（50 文）',s:'天狗回禮',dis:G.gold<50,fn:()=>{G.gold-=50;f.YKM_TENGU=1;f.AFF_鞍馬坊=(f.AFF_鞍馬坊||0)+5;ykGive('天狗羽扇',1);done(['鞍馬坊一口飲盡，哈哈大笑。','「拿去！搧一搧，山風會替你開路。」','獲得「天狗羽扇」、鞍馬坊好感 +5']);}}];
 case 'f_ghost':if(Y.q&&Y.q.got>=Y.q.need)return[{t:'送它回家',s:'委託完成',fn:()=>{Y.q=null;f.YKM_GHOST=1;ykGive('靈珠',1);G.fame=(G.fame||0)+15;ykExp(25*area);done(['幽魂化成一點螢光，飄向遠方的燈火。','獲得「靈珠」×1、名聲 +15',`經驗 +${25*area}`]);}}];
  if(Y.q)return[{t:'我會繼續討伐',s:`進度 ${Y.q.got}/${Y.q.need}`,fn:()=>{b.cd=G.day+2;G.overlay={type:'wmap'};}}];
  return[{t:'答應替它討伐作祟的妖魔',s:'討伐路上妖魔 2 隊後回報',fn:()=>{Y.q={need:2,got:0};b.cd=G.day+1;G.overlay={type:'wmap'};toast('委託：討伐路上妖魔 0/2',2000);}},
   {t:'為它誦經超渡',s:'名聲與經驗',fn:()=>{f.YKM_GHOST=1;G.fame=(G.fame||0)+6;ykExp(12*area);done(['你合掌誦了一段經。','幽魂的輪廓漸漸變淡，留下一句「謝謝」。',`名聲 +6、經驗 +${12*area}`]);}}];
 case 'f_huxian':return[
  {t:'喝一盞狐仙茶（60 文）',s:'全隊體力、技力全滿',dis:G.gold<60,fn:()=>{G.gold-=60;f.YKM_HUXIAN=1;for(const h of G.roster){if(!h.joined)continue;const s=heroStats(h);h.hp=s.hp;h.sp=s.sp;}SFX.heal();done(['茶湯入口，像有一盞燈在胸口點亮。','全隊體力、技力全部回復。']);}},
  {t:'請三娘卜一卦',s:'問妖氣與新月',fn:()=>{f.YKM_HUXIAN=1;ykExp(15*area);const m=tkMonth(),nm=(5-(m%6)+6)%6;done(['三娘把銅錢一撒，抿嘴一笑：',nm===0?'「就是這個月，新月當頭，妖氣最盛。」':`「再過 ${nm} 個月，新月當頭，妖氣最盛。」`,'「許昌、鄴城的宮裡，也有我的姊妹喔。」',`經驗 +${15*area}`]);}}];
 case 'f_wood':return[
  {t:'幫阿木搬柴（過一天）',s:'賺工錢',fn:()=>{const g=50*area;G.gold+=g;f.YKM_SHANXIAO=1;advanceDay();done(['你們扛了一整天的柴。','阿木把工錢一枚一枚數給你。',`文錢 +${g}`]);}},
  {t:'請牠帶路走山徑',s:'下一次迴避妖魔必定成功',fn:()=>{Y.sure=1;f.YKM_SHANXIAO=1;done(['阿木在樹皮上刻了幾道記號。','「照著走，妖魔聞不到你們。」','（下一次迴避必定成功）']);}}];
 case 'f_lamp':return[
  {t:'收下小僧的燈油',s:'燈油靈丸 ×2',fn:()=>{ykGive('燈油靈丸',2);f.YKM_LAMP=1;done(['小僧把兩顆燈油靈丸塞到你手裡。','「燈不能滅喔！」','獲得「燈油靈丸」×2']);}},
  {t:'一起點亮路燈',s:'附近一帶 8 天內不會有妖魔',fn:()=>{const r=ROADS[b.r];Y.calm[r[0]]=G.day+8;Y.calm[r[1]]=G.day+8;f.YKM_LAMP=1;ykEnsure(b.land);done(['你們沿路點亮了十二盞石燈籠。','妖氣像霧一樣退去了。','（附近一帶 8 天內平靜）']);}}];}
 return[{t:'告辭',fn:()=>done(['……'])}];}
TK.ov.tkykmeet=function(o){const b=ykBand(o.bid),F=b&&YK_F[b.t];if(!b||!F){G.overlay=o.back||null;return;}
 if(!o.opts)o.opts=ykOpts(b);const op=o.opts;
 tkBackdrop(YK_BG[b.t]||'dlg_village',.55);const pw=880,ph=170+op.length*78,x=W/2-pw/2,y=Math.max(30,H/2-ph/2);tkPanel(x,y,pw,ph,'人妖共生');
 ctx.save();const cx=x+130,cy=y+ph/2,R=92;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.clip();ctx.fillStyle='#2a2416';ctx.fillRect(cx-R,cy-R,R*2,R*2);const im=F.art?tkArt(F.art):null;if(im)tkCover(im,cx-R,cy-R,R*2,R*2,.1);else ykSil(F.sil||'blob',cx,cy+10,R*.9,F.col,performance.now()/1000);ctx.restore();
 ctx.lineWidth=4;ctx.strokeStyle='#ffd27a';ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.stroke();
 const lx=x+250,lw=pw-280;fitTxt(F.n,lx,y+52,lw,24,'#ffe7b0','left',900);fitTxt('要怎麼回應牠呢？',lx,y+86,lw,17,'#c8b8a0');
 op.forEach((c,i)=>{button('ykm'+i,lx,y+112+i*78,lw,64,c.t,()=>{if(c.dis){SFX.no();return;}SFX.ok();c.fn();},{size:19,disabled:!!c.dis,sub:c.s});});
 button('ykmx',x+pw-140,y+ph-58,120,44,'告辭',()=>{b.cd=G.day+1;G.overlay=o.back||null;SFX.sel();},{size:17});
 if(pressed.back){b.cd=G.day+1;G.overlay=o.back||null;}};
// ---- 立志錄分頁：妖異錄 ----
function ykDrawTab(o,r){const Y=ykD(),f=ykFl();tkPanel(r.x,r.y+18,r.w,r.h-18,'妖異錄');const x0=r.x+30;let y=r.y+66;
 txt(`時辰：${ykPhase()}　討伐路上妖魔 ${Y.kills} 隊　平靜的國 ${Object.keys(Y.calm).length} 處`,x0,y,18,'#f3e6c8');y+=28;
 txt(Y.q?`幽魂的委託：討伐路上妖魔 ${Math.min(Y.q.got,Y.q.need)}/${Y.q.need}${Y.q.got>=Y.q.need?'（回去找它吧）':''}`:'夜晚與新月妖氣更盛；迷宮附近常見蝕月眷屬。',x0,y,16,Y.q?'#ffd27a':'#c8b8a0');y+=26;
 const keys=Object.keys(YK_T),cw=Math.floor((r.w-60)/6),ch=118;keys.forEach((k,i)=>{const T=YK_T[k],n=Y.kill[k]||0,cx=x0+(i%6)*cw+cw/2-6,cy=y+Math.floor(i/6)*ch+48;
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,38,0,7);ctx.clip();ctx.fillStyle='#1a0e20';ctx.fillRect(cx-38,cy-38,76,76);if(n){const im=T.art?tkArt(T.art):null;if(im)tkCover(im,cx-38,cy-38,76,76,.1);else ykSil(T.sil||'blob',cx,cy+6,34,T.col,G.t);}else{txt('？',cx,cy+2,34,'#5a4a6a','center',900);}ctx.restore();
  ctx.lineWidth=3;ctx.strokeStyle=n?'#c8323c':'#4a3a50';ctx.beginPath();ctx.arc(cx,cy,38,0,7);ctx.stroke();fitTxt(n?T.n:'？？？',cx,cy+52,cw-10,16,n?'#ffe7b0':'#7a6a80','center',900);if(n)txt(`×${n}`,cx,cy+72,14,'#c8b8a0','center');});
 y+=ch*2+12;txt('結識的友善妖怪',x0,y,18,'#ffd27a','left',900);y+=30;let xx=x0;for(const k in YK_F){const m=Y.met[k]||0;const s=m?YK_F[k].n:'？？？';ctx.font=`700 16px ${FONT}`;const tw=ctx.measureText(s).width+24;if(xx+tw>r.x+r.w-24){xx=x0;y+=34;}rr(ctx,xx,y-14,tw,28,14);ctx.fillStyle=m?'rgba(90,70,20,.8)':'rgba(40,30,50,.8)';ctx.fill();txt(s,xx+12,y,16,m?'#ffe7b0':'#7a6a80');xx+=tw+10;}
 y+=46;txt('人妖共生錄',x0,y,18,'#ffd27a','left',900);y+=14;const cw2=(r.w-72)/2;
 YK_LINES.forEach((Ln,i)=>{const n=Ln.at.length,dn=Ln.at.filter((_,j)=>f[(Ln.fl&&Ln.fl[j])||('COX_'+Ln.k+(j+1))]).length,xx2=x0+(i%2)*(cw2+12),yy=y+Math.floor(i/2)*38;
  rr(ctx,xx2,yy,cw2,32,8);ctx.fillStyle='rgba(30,22,40,.9)';ctx.fill();ctx.strokeStyle=dn>=n?'#6ae08a':dn?'#f0b44c':'#4a3a50';ctx.lineWidth=1.5;ctx.stroke();
  fitTxt(Ln.n,xx2+12,yy+16,150,16,dn?'#ffe7b0':'#a898b0','left',900);tkBar(xx2+168,yy+10,110,12,dn,n,dn>=n?'#6ae08a':'#f0b44c');
  fitTxt(dn>=n?'已完成':(Ln.req&&!f[Ln.req]?'尚未開啟':`下一步：${Ln.at[dn]}`),xx2+292,yy+16,cw2-300,15,dn>=n?'#9affb0':'#c8b8a0');});}
// 「人妖共生」劇情線（事件檔 events_coexist_01~03）
const YK_LINES=[{n:'狐嫁入行列',k:'A',at:['山城','近江','攝津','美濃','山城','尾張']},{n:'雪女與毘沙門',k:'B',at:['越後','越中','信濃','甲斐','越後']},{n:'伏魔寺的和尚',k:'G',at:['紀伊','大和','山城','攝津','紀伊'],req:'COX_A4'},
 {n:'蜀道山魈',k:'C',at:['成都','漢中','江州','永安','成都']},{n:'銅雀臺畫皮',k:'D',at:['鄴','許昌','洛陽','許昌','鄴']},{n:'江東河伯',k:'E',at:['建業','柴桑','吳','柴桑','建業','筑前'],fl:[0,0,0,0,'YK_PACT_KAPPA','COX_E6']},
 {n:'三界燈約',k:'F',at:['燈守之里','青竹之森','珊瑚潮窟','落櫻靈原','赤焰谷','古根參道','燈守之里']}];
tkReg({id:'yokai',tab:'妖異錄',icon:'👺',bg:'ninja',draw:ykDrawTab,init(){G.tk.yk=null;const Y=ykD();Y.day=G.day||1;ykEnsure('jp');ykEnsure('cn');},load(){const Y=ykD();Y.b=Y.b.filter(b=>b&&ROADS[b.r]&&(b.fr?YK_F[b.t]:YK_T[b.t]));if(Y.day>G.day)Y.day=G.day;}});
// ---- 掛勾 ----
{const _ykDw=drawWmap;drawWmap=function(o){const r=_ykDw.apply(this,arguments);try{if(G.overlay===o&&G.wm)ykWmap(o);}catch(e){console.error('YKWM '+e.message);}return r;};
 const _ykAd=advanceDay;advanceDay=function(){const r=_ykAd.apply(this,arguments);try{if(G.tk)ykDay();}catch(e){console.error('YKDAY '+e.message);}return r;};
 const _ykEb=endBattle;endBattle=function(){let info=null;try{if(B&&B.ent&&B.ent.yk!=null&&!B.ykDone){B.ykDone=1;info={id:B.ent.yk,win:B.state==='win',area:B.ent.area};}}catch(e){}const r=_ykEb.apply(this,arguments);if(info)try{ykAfter(info);}catch(e){console.error('YKAFTER '+e.message);}return r;};}
