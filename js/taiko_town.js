// ===== 立志錄：城下町（taiko_town）=====
// 各國的城下町畫面：招牌設施、常駐人物、季節與晝夜氛圍。資料放在 G.tk.town。
// 對外：tkTownOpen(kuniIndex)
const TKT={i:0};
function tktData(){tkInit();const d=G.tk.town&&typeof G.tk.town==='object'?G.tk.town:(G.tk.town={});if(!d.vis||typeof d.vis!=='object')d.vis={};if(!d.used||typeof d.used!=='object')d.used={};if(!Array.isArray(d.log))d.log=[];return d;}
function tktSkGain(n,x){try{if(typeof tkSkillGain==='function'){tkSkillGain(n,x);return `${n}經驗 +${x}`;}}catch(e){console.error('TKT skill '+e.message);}return '';}
function tktSkLv(n){try{if(typeof tkSkill==='function'){const v=tkSkill(n);return v==null?null:v;}}catch(e){}return null;}
function tktSkNames(){try{if(typeof TK_SKILLS==='undefined'||!TK_SKILLS)return [];const S=TK_SKILLS;const nm=s=>typeof s==='string'?s:(s&&(s.name||s.n||s.id))||'';
  if(Array.isArray(S))return S.map(nm).filter(Boolean);return Object.keys(S).map(k=>{const v=S[k];return (v&&typeof v==='object'&&(v.name||v.n))||k;});}catch(e){return [];}}
function tktSkFind(prefs){const nm=tktSkNames();return prefs.find(n=>nm.includes(n))||null;}
// 開啟技藝修行：有師父先試師父，不願指點就自行修行；模組不存在時退回既有卡牌修行
function tktTrain(o,sk,mid,fbSub){if(typeof tkTrainOpen==='function'&&sk){let ok=false;try{ok=tkTrainOpen(sk,mid||undefined);if(ok===false&&mid)ok=tkTrainOpen(sk);}catch(e){console.error('tkTrainOpen '+e.message);}return;}
 if(fbSub&&typeof cardStart==='function'){cardStart('life',{sub:fbSub});if(G.overlay&&G.overlay.type==='cplay')G.overlay.back=o;return;}SFX.no();toast('尚未開放',1600);}
function tktSkBtn(o,sk,mid,fbSub,label){const lv=sk?tktSkLv(sk):null;return {t:label||`修行：${sk||'武藝'}`,sub:lv!=null?`Lv${lv}`:'修行',fn:()=>tktTrain(o,sk,mid,fbSub)};}
function tktUsed(key){return tktData().used[key]===tkMonth();}
function tktUse(key){tktData().used[key]=tkMonth();}
function tktLog(s){const d=tktData();d.log.push(s);if(d.log.length>8)d.log=d.log.slice(-8);}
function tktK(i){const K=kuniInit();return K[i]||K[0];}
function tktCn(i){return tktK(i).land==='cn';}
function tktWorld(i){return tktCn(i)?'三國':'戰國';}
function tktTier(i){try{if(typeof wmTier==='function')return wmTier(i);}catch(e){}return tktK(i).si>=0?1:2;}
function tktSeason(){const m=tkYearMon().m;return m>=3&&m<=5?'春':m>=6&&m<=8?'夏':m>=9&&m<=11?'秋':'冬';}
function tktTod(){return ['朝','晝','黃昏','夜'][((G.day||1)%4+4)%4];}
function tktHubs(i,art){try{if(typeof hubsAt==='function')return hubsAt(i).filter(h=>!art||h.art===art);}catch(e){}return [];}
// ---- 設施定義 ----
// n/cn 名稱；img 招牌圖（assets/wm）；bg 設施背景；kp 預設主人立繪；kn 主人稱呼；tags 對應常駐人物所長
const TKT_FAC={
 shiro:{n:'城',cn:'城',icon:'🏯',img:['jp_main','cn_main'],hint:'城主・評定・仕途'},
 sakaba:{n:'酒場',cn:'酒肆',icon:'🍶',img:['mkt_jp','mkt_cn'],hint:'消息・招募・投宿',bg:'town_bg',kp:'mai',kn:['酒場老闆娘','酒肆老闆娘'],tags:[],sk:['交涉']},
 shou:{n:'商家',cn:'商號',icon:'💰',img:['hub_merchant','hub_merchant'],hint:'道具・市集・投資',bg:'sakai',kp:'lampM',kn:['大店掌櫃','商號掌櫃'],tags:['商'],sk:['算術','交涉']},
 dojo:{n:'道場',cn:'武館',icon:'⚔️',img:['hub_dojo','hub_dojo'],hint:'武藝・武技・轉職',bg:'dojo',kp:['akane','souma'],kn:['道場師範','武館教頭'],tags:['武','劍'],sk:['劍術','槍術','弓術']},
 iyaku:{n:'醫館',cn:'醫館',icon:'🌿',img:['hub_clinic','hub_clinic'],hint:'治療・藥品・醫術',bg:'dlg_tea',kp:'aoi',kn:['町醫者','坐堂郎中'],tags:['藥'],sk:['醫術']},
 jisha:{n:'寺社',cn:'寺觀',icon:'⛩️',img:['hub_temple','hub_temple'],hint:'祈福・除魔・求籤',bg:'dlg_temple',kp:'lampF_miko',kn:['社殿巫女','觀中道姑'],tags:['巫','符']},
 cha:{n:'茶室',cn:'茶館',icon:'🍵',img:['hub_farm','hub_farm'],hint:'茶會結緣・品茗',bg:'tearoom',kp:'lampM_onmyo',kn:['茶頭','茶博士'],tags:['茶'],sk:['茶道','禮法']},
 kaji:{n:'鍛冶屋',cn:'鐵匠鋪',icon:'🔨',img:['jp_fort','cn_camp'],hint:'精煉・武具・鍛冶',bg:'dlg_tent',kp:'gou',kn:['鍛冶師傅','鐵匠'],tags:['匠'],sk:['鍛冶']},
 gaku:{n:'學問所',cn:'書院',icon:'📜',img:['hub_school','hub_school'],hint:'研習學識・兵書',bg:'dlg_hall',kp:'gen',kn:['學問所先生','書院夫子'],tags:['謀'],sk:['兵法','禮法','算術']},
 minato:{n:'港',cn:'渡口',icon:'⚓',img:['port_jp','port_cn'],hint:'出航・打工・傳聞',bg:'dlg_port',kp:'tetsu',kn:['港頭目','船老大'],tags:['海'],sk:['航海']},
};
function tktFacName(id,i){const f=TKT_FAC[id];if(id==='shiro')return tktK(i).castle||'城';return tktCn(i)?f.cn:f.n;}
// 依國的規模／地形決定有哪些設施
function tktFacList(i){const k=tktK(i),t=tktTier(i);const L=['shiro','sakaba','shou','dojo','iyaku','jisha'];
 if(t<=1){L.push('cha','kaji');}else if(tktHubs(i,'merchant').length||tktHubs(i,'temple').length)L.push('cha');
 if(t===0||tktHubs(i,'school').length)L.push('gaku');
 if(k.ter==='沿海'||(typeof portInfo==='function'&&portInfo(i)))L.push('minato');
 return L.slice(0,10);}
// 招牌位置（左上角座標），依清單順序放
const TKT_SLOT={shiro:[522,112],sakaba:[32,138],shou:[1012,138],dojo:[32,268],iyaku:[1012,268],jisha:[32,398],cha:[1012,398],kaji:[277,500],minato:[522,500],gaku:[767,500]};
const TKT_BW=236,TKT_BH=88;
function tktBgKey(i){const k=tktK(i);if(k.land==='cn')return k.ter==='沿海'?'dlg_port':'tac_town';
 if(k.n==='近江'||k.n==='山城')return 'azuchi';if(k.ter==='沿海')return 'sakai';if(k.ter==='山地'||k.ter==='雪國')return 'dlg_village';return 'town_bg';}
// ---- 開啟 ----
function tkTownOpen(i){try{if(i==null||isNaN(i))i=Math.max(0,kuniHere());const K=kuniInit();if(!K[i]){SFX.no();toast('找不到這座城',1600);return;}
  const d=tktData();d.vis[i]=(d.vis[i]||0)+1;const cur=G.overlay;
  G.overlay={type:'tktown',i,cur:0,t0:performance.now(),back:cur&&cur.type!=='tktown'&&cur.type!=='tkfac'?cur:(cur&&cur.back)||null};SFX.open();}
 catch(e){console.error('tkTownOpen '+e.message);}}
function tktClose(o){G.overlay=o.back||null;if(!G.overlay){try{openWmap();}catch(e){G.overlay=null;}}SFX.sel();}
// ---- 氛圍 ----
function tktAmbient(i,t){const tod=tktTod(),se=tktSeason(),k=tktK(i);ctx.save();
 // 晝夜色調
 if(tod==='夜'){ctx.globalCompositeOperation='multiply';ctx.fillStyle='rgba(70,80,150,.55)';ctx.fillRect(0,0,W,H);}
 else if(tod==='黃昏'){ctx.globalCompositeOperation='multiply';ctx.fillStyle='rgba(255,170,110,.45)';ctx.fillRect(0,0,W,H);}
 else if(tod==='朝'){ctx.globalCompositeOperation='screen';ctx.fillStyle='rgba(255,215,190,.12)';ctx.fillRect(0,0,W,H);}
 else{ctx.globalCompositeOperation='screen';ctx.fillStyle='rgba(255,245,225,.08)';ctx.fillRect(0,0,W,H);}
 // 燈籠光暈
 ctx.globalCompositeOperation='lighter';const gl=tod==='夜'?1:tod==='黃昏'?.75:.4;
 const LP=[[.06,.2],[.3,.1],[.7,.1],[.94,.2],[.03,.58],[.97,.58],[.36,.8],[.64,.8],[.5,.42]];
 LP.forEach(([px,py],j)=>{const x=px*W,y=py*H,r=70+18*Math.sin(t*1.3+j),a=(.10+.05*Math.sin(t*2.1+j*1.7))*gl;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,180,80,${a})`);g.addColorStop(1,'rgba(255,140,40,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);});
 ctx.globalCompositeOperation='source-over';
 // 季節粒子
 const snow=se==='冬'||(k.ter==='雪國'&&se==='秋');const N=34;
 for(let j=0;j<N;j++){const s=j*97.31+11,sp=.5+(j%5)/5;
  if(snow){const x=((s*37)%W+t*12*sp+Math.sin(t+j)*20+W)%W,y=((s*53)%H+t*34*sp)%(H+20)-10;ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.arc(x,y,1.5+(j%3),0,7);ctx.fill();}
  else if(se==='春'||se==='秋'){const x=((s*37)%W+t*28*sp)%(W+40)-20,y=((s*53)%H+t*30*sp)%(H+40)-20;ctx.save();ctx.translate(x,y);ctx.rotate(t*1.5+j);ctx.fillStyle=se==='春'?'rgba(255,190,215,.8)':`rgba(${220+j%3*10},${90+j%4*20},40,.8)`;ctx.beginPath();ctx.ellipse(0,0,se==='春'?4:5,se==='春'?2.4:3,0,0,7);ctx.fill();ctx.restore();}
  else{const x=(s*37)%W+Math.sin(t*.5+j)*40,y=H*.35+(s*53)%(H*.6)+Math.cos(t*.7+j)*25,a=.3+.5*Math.max(0,Math.sin(t*2+j*1.3));ctx.fillStyle=`rgba(220,255,150,${a})`;ctx.beginPath();ctx.arc(x,y,2.2,0,7);ctx.fill();}}
 // 夜裡的火星往上飄
 if(tod==='夜'||tod==='黃昏')for(let j=0;j<14;j++){const s=j*61.7+3,x=(s*41)%W+Math.sin(t+j)*15,y=H-((s*29+t*22*(.6+(j%4)/4))%(H*.7));ctx.fillStyle=`rgba(255,${150+j%5*15},70,${.25+.35*Math.abs(Math.sin(t*3+j))})`;ctx.beginPath();ctx.arc(x,y,1.6,0,7);ctx.fill();}
 ctx.restore();
 const g=ctx.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.95);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
// 圓形徽章（地圖小圖）
function tktMedal(key,x,y,r,emoji){ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle='#14101c';ctx.fill();ctx.clip();const im=tkWm(key);if(im)ctx.drawImage(im,x-r*1.25,y-r*1.25,r*2.5,r*2.5);else txt(emoji||'',x,y+2,r,'#f3e6c8','center');ctx.restore();
 ctx.lineWidth=3;ctx.strokeStyle='#f0b44c';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.stroke();ctx.lineWidth=1;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.beginPath();ctx.arc(x,y,r+2,0,7);ctx.stroke();}
// 招牌
function tktBoard(o,id,idx,x,y,t){const i=o.i,f=TKT_FAC[id],w=TKT_BW,h=TKT_BH,cn=tktCn(i)?1:0;const zid='tktb_'+id;const down=G.downBtn===zid;const sel=o.cur===idx&&!G.usingTouch;
 zone(zid,x,y-10,w,h+10,()=>{o.cur=idx;tktOpenFac(o,id);});
 ctx.save();const ax=x+w/2,ay=y-16,a=Math.sin(t*1.1+idx*1.7)*.014;ctx.translate(ax,ay);ctx.rotate(a);if(down)ctx.scale(.97,.97);ctx.translate(-ax,-ay);
 ctx.strokeStyle='rgba(30,18,10,.9)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+34,y+2);ctx.lineTo(ax,ay);ctx.lineTo(x+w-34,y+2);ctx.stroke();ctx.fillStyle='#c89a4a';ctx.beginPath();ctx.arc(ax,ay,4,0,7);ctx.fill();
 ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=14;ctx.shadowOffsetY=4;rr(ctx,x,y,w,h,10);const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,sel?'#5a3a1c':'#3c2614');g.addColorStop(1,sel?'#3a2410':'#1e120a');ctx.fillStyle=g;ctx.fill();ctx.shadowColor='transparent';
 ctx.lineWidth=sel?3:2;ctx.strokeStyle=sel?'#fff3d0':'#c8923c';rr(ctx,x,y,w,h,10);ctx.stroke();ctx.lineWidth=1;ctx.strokeStyle='rgba(240,180,76,.25)';rr(ctx,x+5,y+5,w-10,h-10,7);ctx.stroke();
 tktMedal(f.img[cn],x+46,y+h/2,33,f.icon);
 fitTxt(`${f.icon} ${tktFacName(id,i)}`,x+90,y+30,w-100,22,'#ffe7b0','left',900);fitTxt(f.hint,x+90,y+62,w-100,16,'#e8d6b0');
 ctx.restore();}
// ---- 城下町主畫面 ----
function tktDrawTown(o){const i=o.i,k=tktK(i),t=performance.now()/1000,ym=tkYearMon();
 ctx.fillStyle='#0d0a12';ctx.fillRect(0,0,W,H);tkCover(tkBg(tktBgKey(i)),0,0,W,H,.55);if(tktCn(i)){ctx.save();ctx.globalCompositeOperation='multiply';ctx.fillStyle='rgba(255,215,170,.35)';ctx.fillRect(0,0,W,H);ctx.restore();}
 ctx.fillStyle='rgba(10,7,14,.18)';ctx.fillRect(0,0,W,H);tktAmbient(i,t);
 // 標題
 const tw=520,tx=W/2-tw/2;ctx.save();ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=16;rr(ctx,tx,12,tw,88,16);ctx.fillStyle='rgba(22,14,20,.9)';ctx.fill();ctx.restore();rr(ctx,tx,12,tw,88,16);ctx.lineWidth=2;ctx.strokeStyle='#f0b44c';ctx.stroke();
 ctx.fillStyle='#c8323c';rr(ctx,tx+16,24,66,30,8);ctx.fill();txt(tktWorld(i),tx+49,40,17,'#fff3e0','center',900);
 otxt(`${k.n}・城下町`,W/2+18,44,34,'#ffe7b0','#1a1020',6);let ow='';try{const f=kuniOwner(i);ow=f>=0&&FACTIONS[f]?'　支配：'+FACTIONS[f].n:'';}catch(e){}
 fitTxt(`${k.castle}　${k.reg}・${k.ter}${ow}`,W/2,80,tw-40,17,'#f0c878','center');
 // 右上：時節
 rr(ctx,W-286,14,262,74,12);ctx.fillStyle='rgba(22,14,20,.82)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.6)';ctx.lineWidth=1.5;ctx.stroke();
 const se=tktSeason();txt(`${{春:'🌸',夏:'🎐',秋:'🍁',冬:'❄️'}[se]} 第${ym.y}年${ym.m}月・${se}・${tktTod()}`,W-272,38,17,'#ffe7b0','left',800);fitTxt(`文錢 ${G.gold}　名聲 ${G.fame||0}`,W-272,68,236,17,'#f0c878');
 button('tktback',24,24,150,52,'◀ 返回',()=>tktClose(o),{size:20,bg:'rgba(40,22,16,.92)'});
 // 招牌
 const L=tktFacList(i);o.cur=clamp(o.cur||0,0,L.length-1);L.forEach((id,j)=>{const s=TKT_SLOT[id];tktBoard(o,id,j,s[0],s[1],t);});
 // 街道：路人與常駐人物
 const sg=ctx.createLinearGradient(0,598,0,H);sg.addColorStop(0,'rgba(10,6,12,0)');sg.addColorStop(.35,'rgba(10,6,12,.72)');sg.addColorStop(1,'rgba(10,6,12,.92)');ctx.fillStyle=sg;ctx.fillRect(0,598,W,H-598);
 const AK=tktCn(i)?['sanguo_general_move','tomoshibi_exorcist_move','sanguo_general_move']:['sengoku_samurai_move','sengoku_ninja_move','tomoshibi_exorcist_move'];
 ctx.save();ctx.globalAlpha=.42;AK.forEach((a,j)=>{const im=tkPicImg('assets/act/'+a+'.webp');if(!im)return;const sp=18+j*7,dir=j%2?-1:1,span=W+200,p=((t*sp+j*420)%span),x=dir>0?p-100:W+100-p,hh=96,ww=hh*288/384,yb=716-j*4;ctx.save();ctx.translate(x,yb-Math.abs(Math.sin(t*5+j))*2);ctx.scale(dir,1);ctx.drawImage(im,-ww/2,-hh,ww,hh);ctx.restore();});ctx.restore();
 const P=tkPeopleAt(k.n);txt('👥 在此的人物',24,622,18,'#ffe7b0','left',900);
 if(!P.length)txt('此地沒有常駐的名士——到酒場打聽消息吧',W/2,662,18,'rgba(243,230,200,.75)','center');
 else{const n=P.length,span=Math.min(820,n*170);P.forEach((p,j)=>{const bx=W/2-span/2+(j+.5)*span/n,x=bx+Math.sin(t*.35+j*2.1)*30,y=650+Math.sin(t*3+j)*1.5,r=32,zid='tktp_'+p.id;
  zone(zid,x-r-6,y-r-6,r*2+12,r*2+40,()=>{if(typeof tkMeetOpen==='function'){try{tkMeetOpen(p.id);}catch(e){console.error('tkMeetOpen '+e.message);toast('尚未開放',1600);}}else{SFX.no();toast('尚未開放',1600);}});
  ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle='#1b1422';ctx.fill();ctx.clip();tkCover(tkArt(p.art),x-r,y-r,r*2,r*2*1.33,.12);ctx.restore();ctx.lineWidth=3;ctx.strokeStyle=G.downBtn===zid?'#fff3d0':'#f0b44c';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.stroke();
  let bd='';try{if(typeof tkBond==='function'){const v=tkBond(p.id);if(v)bd=` ♥${v}`;}}catch(e){}otxt(p.n+bd,x,y+r+14,16,'#ffe7b0','#1a1020',4);});}
 fitTxt('點招牌進入設施・點人物拜訪',W-24,694,300,16,'rgba(243,230,200,.7)','right');
 // 鍵盤
 if(pressed.left||pressed.up){o.cur=(o.cur+L.length-1)%L.length;SFX.sel();}if(pressed.right||pressed.down){o.cur=(o.cur+1)%L.length;SFX.sel();}
 if(pressed.ok&&L[o.cur])tktOpenFac(o,L[o.cur]);else if(pressed.back)tktClose(o);}
// ---- 設施分派 ----
function tktOpenFac(o,id){const i=o.i;SFX.ok();
 if(id==='shiro'){let c=null;try{c=careerInit();}catch(e){}
  if(typeof tkCouncilOpen==='function'&&c&&c.lord!=null){try{tkCouncilOpen();return;}catch(e){console.error('tkCouncilOpen '+e.message);}}
  try{const LD=typeof LORDS16!=='undefined'&&LORDS16[tktK(i).n];G.overlay={type:'career',cur:0,back:o};if(LD)toast(`${tktK(i).castle}：城主 ${LD[0]}「${LD[2]}」`,3200);}catch(e){toast('尚未開放',1600);}return;}
 const P=tkPeopleAt(tktK(i).n),f=TKT_FAC[id];const kp=P.find(p=>(f.tags||[]).includes(p.tag))||(id==='cha'?P.find(p=>p.id==='rikyu'):null);
 G.overlay={type:'tkfac',f:id,i,kp:kp?kp.id:null,msg:[],line:Math.floor(Math.random()*99),back:o};}
// ---- 傳聞 ----
function tktRumorPerson(i){const land=tktK(i).land,K=kuniInit();const pool=TK_PEOPLE.filter(p=>p.at!==tktK(i).n&&K.some(k=>k.n===p.at&&k.land===land));const p=tkPick(pool.length?pool:TK_PEOPLE);if(!p)return '最近沒什麼新鮮事。';
 return tkPick([`聽說${p.n}最近常在${p.at}一帶走動。`,`有客人說在${p.at}的城下見過${p.n}。`,`${p.at}那邊傳來消息，${p.n}正在那裡落腳。`]);}
function tktBudoTxt(){if(typeof tkBudoInfo!=='function')return null;let b=null;try{b=tkBudoInfo();}catch(e){return null;}if(!b)return '最近沒聽說哪裡要辦武道大會。';
 let m=b.month;if(typeof m==='number'){if(m>=12||m<tkYearMon().m-1){const y=Math.floor(m/12)+1;m=`第${y}年${m%12+1}月`;}else m=`${m}月`;}
 return `${b.name?'「'+b.name+'」':'武道大會'}將${m?'在'+m:'近日'}於${b.kuni||'某地'}舉行，各路好手都在摩拳擦掌！`;}
function tktRumor(i){const r=[tktRumorPerson(i)];const b=tktBudoTxt();if(b&&Math.random()<.35)r.unshift(b);
 try{const LD=typeof LORDS16!=='undefined'&&LORDS16[tktK(i).n];if(LD&&Math.random()<.3)r.unshift(`城主${LD[0]}最近在煩惱：「${LD[4]}」`);}catch(e){}return r[0];}
function tktDemonRumor(i){const k=tktK(i),K=kuniInit();const adj=(k.adj||[]).filter(a=>K[a]);const nb=adj.length?K[tkPick(adj)].n:k.n;
 return tkPick([`${nb}一帶入夜後有妖火出沒，寺裡正在找人除魔。`,`往${nb}的山道上有旅人失蹤，據說是妖物作祟。`,`${nb}的古井夜夜傳出哭聲，請燈守大人留意。`]);}
// ---- 各設施行動 ----
function tktSay(o,lines){o.msg=[].concat(lines).filter(Boolean);}
function tktPay(n){if(G.gold<n){SFX.no();toast('文錢不足',1400);return false;}G.gold-=n;return true;}
function tktHurt(){return (G.roster||[]).some(h=>{if(!h.joined)return false;try{const s=heroStats(h);return h.hp<s.hp||h.sp<s.sp;}catch(e){return false;}});}
function tktActs(o){const i=o.i,id=o.f,k=tktK(i),A=[],key=id+':'+i,beat=G.beaten||0;const kp=o.kp?tkPerson(o.kp):null;
 const hubBtn=art=>{for(const h of tktHubs(i,art))A.push({t:`前往${h.n}`,sub:'據點',fn:()=>{G.overlay={type:'hub',id:h.id,cur:0,back:o};}});};
 if(id==='sakaba'){
  A.push({t:'打聽消息',sub:'20 文',fn:()=>{if(!tktPay(20))return;const r=tktRumor(i);tktLog(`${k.n}：${r}`);tktSay(o,['你請在座的客人喝了一杯……',r.startsWith('「')?r:`「${r}」`]);SFX.coin();}});
  A.push({t:'武道大會',sub:'消息',fn:()=>{const b=tktBudoTxt();if(b==null){SFX.no();toast('尚未開放',1600);return;}let info=null;try{info=tkBudoInfo();}catch(e){}tktSay(o,[b,info&&info.kuni===k.n&&typeof tkBudoOpen==='function'?'大會就在本地！可從城下町直接報名。':'']);
   if(info&&info.kuni===k.n&&typeof tkBudoOpen==='function'){try{tkBudoOpen();}catch(e){console.error('tkBudoOpen '+e.message);}}}});
  A.push({t:'招募人才',sub:'登用',fn:()=>{G.overlay={type:'retain',cur:0,back:o};SFX.ok();}});
  const inn=40+10*beat;A.push({t:'投宿一晚',sub:`${inn} 文`,dis:G.gold<inn,why:'文錢不足',fn:()=>{if(!tktPay(inn))return;healParty(1,1);advanceDay();try{saveGame();}catch(e){}SFX.heal();tktSay(o,['在酒場樓上好好睡了一晚。','全隊體力與技力全回復，已存檔。']);}});}
 else if(id==='shou'){
  A.push({t:'道具舖',sub:'買賣',fn:()=>{G.overlay={type:'shop',tab:0,cur:0,page:0,back:o};}});
  A.push({t:'購置武具',sub:'裝備',fn:()=>{G.overlay={type:'shop',tab:1,cur:0,page:0,back:o};}});
  if(typeof WMK!=='undefined'&&WMK[k.n])A.push({t:'逛市集',sub:'名店',fn:()=>{G.overlay={type:'market',i,cur:0,back:o};}});
  A.push({t:'投資生意',sub:'分紅',fn:()=>{G.overlay={type:'invest',cur:0,back:o};}});
  hubBtn('merchant');}
 else if(id==='dojo'){
  const m=kp&&kp.id,hasNinja=tktHubs(i,'ninja').length>0;const bu=tktSkNames().length?[hasNinja?'忍術':(tktCn(i)?'槍術':'劍術'),kp&&kp.tag==='武'&&tktCn(i)?'馬術':(tktCn(i)?'弓術':'槍術')].filter(n=>tktSkNames().includes(n)):[];
  if(bu.length)bu.forEach(n=>A.push(tktSkBtn(o,n,m,'修行')));else A.push(tktSkBtn(o,null,m,'修行','武藝修行'));
  A.push({t:'傳授武技',sub:'技能',fn:()=>{G.overlay={type:'learn',cur:0,back:o};}});
  A.push({t:'轉職',sub:'職業',fn:()=>{G.overlay={type:'job',cur:0,back:o};}});
  hubBtn('dojo');}
 else if(id==='gaku'){
  const g1=tktSkFind(['兵法','學識','學問']),g2=tktSkFind(tktCn(i)?['交涉','算術','禮法']:['禮法','算術','交涉']);const kid=kp?kp.id:null;
  if(g1||g2){[g1,g2].filter(Boolean).forEach(n=>A.push(tktSkBtn(o,n,kid,'書畫')));}else A.push(tktSkBtn(o,null,kid,'書畫','研習學識'));
  const used=tktUsed(key),cost=100;A.push({t:'研讀兵書',sub:used?'本月已讀':`${cost} 文`,dis:used||G.gold<cost,why:used?'本月已研讀過了':'文錢不足',fn:()=>{if(!tktPay(cost))return;tktUse(key);const ex=60+beat*20;for(const h of G.roster)if(h.joined)h.exp+=ex;const g=tktSkGain('兵法',20);SFX.lvl();tktSay(o,['先生講解了一卷古兵書，眾人聽得入神。',`全隊經驗 +${ex}${g?'、'+g:''}`]);}});
  hubBtn('school');}
 else if(id==='cha'){
  const used=tktUsed(key),cost=150+50*Math.min(4,beat);
  A.push({t:'舉辦茶會',sub:used?'本月已辦':`${cost} 文`,dis:used||G.gold<cost,why:used?'本月已辦過茶會':'文錢不足',fn:()=>{if(!tktPay(cost))return;tktUse(key);const fm=tkRnd(4,9);addFame(fm);try{lifeInit().st.tea++;}catch(e){}
   const P=tkPeopleAt(k.n);const land=k.land;const pool=P.length?P:TK_PEOPLE.filter(p=>kuniInit().some(q=>q.n===p.at&&q.land===land));const g=kp||tkPick(pool);const out=[`名聲 +${fm}`];
   if(g&&typeof tkBondAdd==='function'){const b=tkRnd(5,10);try{tkBondAdd(g.id,b);out.push(`與${g.n}的緣分 +${b}`);}catch(e){console.error('tkBondAdd '+e.message);}}
   const s=tktSkGain('茶道',30);if(s)out.push(s);SFX.lvl();tktSay(o,[g?`${g.n}也應邀入席，一碗濃茶，賓主盡歡。`:'席間賓客談笑風生，一碗濃茶，賓主盡歡。',out.join('、')]);}});
  A.push({t:'品茗小憩',sub:'30 文',fn:()=>{if(!tktPay(30))return;healParty(.3,.3);SFX.heal();tktSay(o,['靜靜喝了一碗薄茶，心神安定。','全隊體力技力回復 30%']);}});
  if(tktSkFind(['茶道']))A.push(tktSkBtn(o,'茶道',kp?kp.id:null,'茶道'));}
 else if(id==='iyaku'){
  const cost=50+15*beat,hurt=tktHurt();
  A.push({t:'診治全隊',sub:hurt?`${cost} 文`:'無需診治',dis:!hurt||G.gold<cost,why:!hurt?'全隊安好，不用看病':'文錢不足',fn:()=>{if(!tktPay(cost))return;healParty(1,1);const s=tktSkGain('醫術',15);SFX.heal();tktSay(o,['大夫仔細把脈、換藥，傷勢都處理妥當了。','全隊體力技力全回復'+(s?'、'+s:'')]);}});
  A.push({t:'購買藥品',sub:'道具',fn:()=>{G.overlay={type:'shop',tab:0,cur:0,page:0,back:o};}});
  A.push(tktSkBtn(o,tktSkFind(['醫術']),kp?kp.id:null,'醫術','學習醫術'));
  hubBtn('clinic');}
 else if(id==='jisha'){
  const used=tktUsed(key);
  A.push({t:'參拜祈福',sub:used?'本月已拜':'香油 30 文',dis:used||G.gold<30,why:used?'本月已經參拜過了':'文錢不足',fn:()=>{if(!tktPay(30))return;tktUse(key);const r=tkRnd(0,3);let s;
   if(r===0){G.bless=(G.bless||0)+1;s='得到神佑：下一場戰鬥開場奧義量表 +40';}else if(r===1){G.facBuff={t:'def',n:3};s='得到護符：接下來 3 場戰鬥防禦提升';}else if(r===2){healParty(.5,.5);s='身心清明：全隊體力技力回復 50%';}else{addFame(3);s='善緣廣結：名聲 +3';}
   SFX.heal();tktSay(o,['你投下香油錢，雙手合十默禱……',s]);}});
  A.push({t:'除魔委託',sub:'傳聞',fn:()=>{const r=tktDemonRumor(i);tktLog(`${k.n}：${r}`);SFX.sel();tktSay(o,[`「${r}」`,'記在心上，路過時多加小心。']);}});
  const u2=tktUsed('kuji:'+i);A.push({t:'求籤',sub:u2?'本月已求':'免費',dis:u2,why:'一個月只能求一次',fn:()=>{tktUse('kuji:'+i);const F=[['大吉','萬事順遂，出門必有好事。',60],['吉','貴人在側，宜結交新友。',30],['中吉','耐心修行，必有所成。',20],['小吉','小財可期，勿貪大利。',10],['末吉','守成為上，靜待時機。',0],['凶','行路小心，宜多備藥品。',0]];const f=tkPick(F);if(f[2])G.gold+=f[2];SFX.ok();tktSay(o,[`抽到「${f[0]}」：${f[1]}`,f[2]?`籤筒下壓著香客留下的 ${f[2]} 文喜錢。`:'']);}});
  hubBtn('temple');}
 else if(id==='minato'){
  const pi=typeof portInfo==='function'?portInfo(i):null;
  if(pi){const K=kuniInit(),fare=typeof fareOf==='function'?fareOf(pi.r):0;A.push({t:`出航：${K[pi.to].n}`,sub:fare?`${fare} 文`:'免費',dis:G.gold<fare,why:'船費不足',fn:()=>{const w=G.wm;if(!w||typeof sailTo!=='function'){SFX.no();toast('尚未開放',1600);return;}G.overlay={type:'wmap'};try{sailTo(w,i);}catch(e){console.error('sailTo '+e.message);}}});}
  const used=tktUsed(key);A.push({t:'碼頭打工',sub:used?'本月已做':'過 1 日',dis:used,why:'本月已經打過工了',fn:()=>{tktUse(key);advanceDay();const g=60+tkRnd(0,60)+beat*10;G.gold+=g;SFX.coin();tktSay(o,['扛了一整天的貨，肩膀都腫了。',`得到工錢 ${g} 文`]);}});
  A.push({t:'海上傳聞',sub:'消息',fn:()=>{const r=tkPick(['外海最近有海賊船出沒，商船都結伴而行。','南蠻船下個月要靠岸，聽說載滿了玻璃與火藥。','昨夜海上起了怪霧，漁夫說看見了海坊主的影子。','有人在礁岩間撈到古代的沉船貨箱。']);tktLog(`${k.n}港：${r}`);SFX.sel();tktSay(o,[`「${r}」`]);}});
  if(tktSkFind(['航海']))A.push(tktSkBtn(o,'航海',kp?kp.id:null,null));
  hubBtn('navy');}
 else if(id==='kaji'){
  A.push({t:'武器精煉',sub:'鍛冶',fn:()=>{G.overlay={type:'forge',cur:0,back:o};}});
  A.push({t:'購置武具',sub:'裝備',fn:()=>{G.overlay={type:'shop',tab:1,cur:0,page:0,back:o};}});
  A.push(tktSkBtn(o,tktSkFind(['鍛冶']),kp?kp.id:null,'鍛冶','學習鍛冶'));}
 if(kp&&A.length<4)A.push({t:`拜訪${kp.n}`,sub:'人物',fn:()=>{if(typeof tkMeetOpen==='function'){try{tkMeetOpen(kp.id);}catch(e){toast('尚未開放',1600);}}else{SFX.no();toast('尚未開放',1600);}}});
 return A.slice(0,4);}
const TKT_LINES={
 sakaba:['來來來，先坐！要酒還是要消息？兩樣我這兒都有。','這裡南來北往的客人多，想打聽什麼，問我準沒錯。','累了就在樓上歇一晚，房錢公道。'],
 shou:['本店童叟無欺，貨色齊全。客官今天想看點什麼？','最近行情起伏大，有閒錢不妨投點生意。','遠道而來辛苦了，挑些好貨帶在路上吧。'],
 dojo:['踏進這道門，就把傲氣留在門外。','招式是死的，人是活的。來，讓我看看你的底子。','汗水不會騙人，每天練，總會開花。'],
 iyaku:['哪裡不舒服？讓我看看。','刀傷要早治，拖久了可就麻煩。','山裡採來的藥草剛曬好，正合用。'],
 jisha:['神明在上，心誠則靈。','近來夜裡不太平，還請多加小心。','願燈火指引你們的歸途。'],
 cha:['一期一會。這碗茶，請慢用。','茶席之上不論身分，只論心意。','窗外的景色，也是茶的一味。'],
 gaku:['學問如燈，可照前路。','讀書不在多，在於能用。','坐吧，今天講一卷古兵書。'],
 kaji:['火候差一分，刀就差一截。','刀要常磨，人要常練。','好鐵難得，好刀更難得。'],
 minato:['風向正好，想出海就趁早！','碼頭上缺人手，有力氣就能賺錢。','海上的消息，最快都從這裡傳開。']};
function tktDrawFac(o){const i=o.i,id=o.f,f=TKT_FAC[id],k=tktK(i),cn=tktCn(i)?1:0;if(!f){G.overlay=o.back||null;return;}const t=performance.now()/1000;
 tkBackdrop(f.bg||'town_bg',.5);ctx.save();ctx.globalAlpha=.55;tktAmbient(i,t);ctx.restore();
 const kp=o.kp?tkPerson(o.kp):null,kName=kp?kp.n:f.kn[cn];
 // 主人立繪
 tkPortrait(kp?kp.art:(Array.isArray(f.kp)?f.kp[cn]:f.kp),60,96,320,462,kName,{fy:.12});tktMedal(f.img[cn],100,136,30,f.icon);
 button('tkfback',60,580,320,58,`◀ 返回${k.n}城下町`,()=>{G.overlay=o.back||null;SFX.sel();},{size:19});
 // 右側面板
 const px=420,py=104,pw=800,ph=552;tkPanel(px,py,pw,ph,`${f.icon} ${tktFacName(id,i)}`);
 txt(`${kName}`,px+40,py+46,20,'#f0b44c','left',900);fitTxt(`文錢 ${G.gold}　名聲 ${G.fame||0}`,px+pw-40,py+46,300,17,'#f0c878','right');
 const L=TKT_LINES[id]||['歡迎光臨。'];let yy=tkWrap(`「${L[o.line%L.length]}」`,px+40,py+86,pw-80,20,'#f3e6c8');
 // 訊息
 const my=Math.max(yy+6,py+150);rr(ctx,px+30,my,pw-60,150,10);ctx.fillStyle='rgba(240,180,76,.08)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.3)';ctx.lineWidth=1;ctx.stroke();
 if(o.msg&&o.msg.length){let y2=my+28;for(const l of o.msg){if(y2>my+140)break;y2=tkWrap(l,px+50,y2,pw-100,18,'#ffe7b0');}}
 else{const rec=tktData().log.slice(-3).reverse();if(id==='sakaba'&&rec.length){txt('最近聽到的消息：',px+50,my+26,17,'#c8b8a0');rec.forEach((r,j)=>fitTxt('・'+r,px+50,my+58+j*30,pw-100,17,'#e8d6b0'));}
  else tkWrap(f.hint.replace(/・/g,'、')+'。請選擇要做的事。',px+50,my+28,pw-100,18,'#c8b8a0');}
 // 行動按鈕
 const A=tktActs(o),bw=360,bh=62;if(o.sel==null){const e=A.findIndex(a=>!a.dis);o.sel=e<0?0:e;}o.sel=clamp(o.sel,0,Math.max(0,A.length-1));
 // 相關技藝
 const SK=(TKT_FAC[id].sk||[]).filter(n=>tktSkLv(n)!=null);const sy=py+ph-196;
 if(SK.length){txt('相關技藝',px+40,sy,17,'#c8b8a0','left',800);SK.slice(0,3).forEach((n,j)=>{const lv=tktSkLv(n),bx=px+140+j*215;txt(n,bx,sy,17,'#ffe7b0','left',900);tkBar(bx+52,sy-9,140,18,lv,10,'#f0b44c',`Lv${lv}`);});}
 else fitTxt('每月限一次的項目，下個月會重新開放。',px+40,sy,pw-80,16,'#a89880');
 A.forEach((a,j)=>{const bx=px+30+(j%2)*(bw+20),by=py+ph-150+Math.floor(j/2)*(bh+12);button('tkfa'+j,bx,by,bw,bh,a.t,()=>{o.sel=j;if(a.dis){SFX.no();if(a.why)toast(a.why,1600);return;}try{a.fn();}catch(e){console.error('TKT act '+e.message);toast('尚未開放',1600);}},{sub:a.sub,size:20,subSize:16,disabled:a.dis,sel:j===o.sel&&!a.dis&&!G.usingTouch});});
 if(G.overlay===o){if(pressed.left||pressed.up){o.sel=(o.sel+A.length-1)%Math.max(1,A.length);SFX.sel();}if(pressed.right||pressed.down){o.sel=(o.sel+1)%Math.max(1,A.length);SFX.sel();}
  if(pressed.ok&&A[o.sel]){const a=A[o.sel];if(a.dis){SFX.no();if(a.why)toast(a.why,1600);}else{try{a.fn();}catch(e){console.error('TKT act '+e.message);}}}
  else if(pressed.back){G.overlay=o.back||null;SFX.sel();}}}
// ---- 立志錄分頁 ----
function tktTab(o,r){const d=tktData(),i=Math.max(0,kuniHere()),k=tktK(i);
 tkPanel(r.x,r.y+10,r.w,r.h-10,'城下町');const im=tkBg(tktBgKey(i));ctx.save();rr(ctx,r.x+30,r.y+50,420,236,12);ctx.clip();if(!tkCover(im,r.x+30,r.y+50,420,236,.5)){ctx.fillStyle='#1b1422';ctx.fillRect(r.x+30,r.y+50,420,236);}ctx.restore();rr(ctx,r.x+30,r.y+50,420,236,12);ctx.strokeStyle='#f0b44c';ctx.lineWidth=2;ctx.stroke();
 const tx=r.x+480;txt(`目前所在：${k.n}（${tktWorld(i)}）`,tx,r.y+70,22,'#ffe7b0','left',900);fitTxt(`${k.castle}　${k.reg}・${k.ter}`,tx,r.y+104,r.w-510,18,'#f0c878');
 fitTxt(`設施：${tktFacList(i).map(id=>tktFacName(id,i)).join('、')}`,tx,r.y+138,r.w-510,17,'#e8d6b0');
 const P=tkPeopleAt(k.n);fitTxt(`常駐人物：${P.length?P.map(p=>p.n).join('、'):'無'}`,tx,r.y+170,r.w-510,17,'#e8d6b0');
 txt(`走訪過的城下町：${Object.keys(d.vis).length} 座`,tx,r.y+202,17,'#c8b8a0');
 button('tkttab',tx,r.y+228,260,56,'🏮 進入城下町',()=>tkTownOpen(i),{size:20});
 txt('最近聽到的傳聞',r.x+30,r.y+322,19,'#ffe7b0','left',900);const L=d.log.slice(-6).reverse();
 if(!L.length)txt('到各地酒場、寺社、港口打聽消息，傳聞會記錄在這裡。',r.x+30,r.y+358,17,'#c8b8a0');
 L.forEach((s,j)=>fitTxt('・'+s,r.x+30,r.y+358+j*32,r.w-60,17,'#e8d6b0'));}
tkReg({id:'town',tab:'城下町',icon:'🏮',bg:'town_bg',draw:(o,r)=>{try{tktTab(o,r);}catch(e){console.error('TKT tab '+e.message);}},
 init(){G.tk.town={vis:{},used:{},log:[]};},load(){tktData();},month(){const d=tktData();const m=tkMonth();for(const k in d.used)if(d.used[k]<m-1)delete d.used[k];},
 ov:{tktown:o=>{try{tktDrawTown(o);}catch(e){console.error('TKT town '+e.message);G.overlay=o.back||null;}},tkfac:o=>{try{tktDrawFac(o);}catch(e){console.error('TKT fac '+e.message);G.overlay=o.back||null;}}}});
// ---- 入口：抵達選單、城下拜訪畫面 ----
{const _tktAr=drawArrMenu;drawArrMenu=function(o){const r=_tktAr.apply(this,arguments);try{if(G.overlay===o&&o&&o.i!=null)button('tktarr',830,70,176,46,'🏮 城下町',()=>tkTownOpen(o.i),{size:19,bg:'rgba(120,36,30,.95)',border:'#f0b44c'});}catch(e){console.error('TKT arr '+e.message);}return r;};}
{const _tktVis=drawVisit;drawVisit=function(o){const r=_tktVis.apply(this,arguments);try{if(G.overlay===o&&o&&o.k!=null)button('tktvis',830,70,176,46,'🏮 城下町',()=>tkTownOpen(o.k),{size:19,bg:'rgba(120,36,30,.95)',border:'#f0b44c'});}catch(e){console.error('TKT visit '+e.message);}return r;};}
