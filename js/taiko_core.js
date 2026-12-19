// ===== 立志錄：太閤式多樣玩法核心（taiko_core） =====
// 所有新系統的資料都放在 G.tk 底下；不改動既有存檔欄位。
const TK={sys:[],ov:{},tab:0,img:{}};
function tkInit(){if(!G.tk||typeof G.tk!=='object')G.tk={};return G.tk;}
function tkReg(s){TK.sys.push(s);if(s.ov)for(const k in s.ov)TK.ov[k]=s.ov[k];}
function tkAll(ev,a){tkInit();for(const s of TK.sys){try{if(s[ev])s[ev](a);}catch(e){console.error('TK '+s.id+' '+ev+' '+e.message);}}}
// ---- 存讀檔、新遊戲、月結 ----
const _tkSave=saveGame;saveGame=function(){try{const t=tkInit();if(G.cards)t.cards={c:G.cards,k:G.cdk||{}};}catch(e){}const r=_tkSave.apply(this,arguments);try{if(r){const d=JSON.parse(localStorage.getItem('tms_save2'));d.tk=tkInit();localStorage.setItem('tms_save2',JSON.stringify(d));}}catch(e){console.error('TKSAVE '+e.message);}return r;};
const _tkLoad=loadGame;loadGame=function(){const r=_tkLoad.apply(this,arguments);try{if(r){const d=JSON.parse(localStorage.getItem('tms_save2'));G.tk=(d&&d.tk)||{};if(G.tk.cards&&G.tk.cards.c){G.cards=G.tk.cards.c;G.cdk=G.tk.cards.k||{};}}}catch(e){G.tk={};}tkAll('load');return r;};
const _tkNew=newGame;newGame=function(){G.tk={};const r=_tkNew.apply(this,arguments);tkAll('init');return r;};
const _tkMonth=monthEnd;monthEnd=function(){const r=_tkMonth.apply(this,arguments);tkAll('month');return r;};
// ---- 共用工具 ----
function tkRnd(a,b){return a+Math.floor(Math.random()*(b-a+1));}
function tkPick(a){return a[Math.floor(Math.random()*a.length)];}
function tkMonth(){return monthOf(G.day);}
function tkYearMon(){const m=tkMonth();return {y:Math.floor(m/12)+1,m:m%12+1};}
function tkLead(){return (G.party&&G.party[0])||(G.roster&&G.roster[0])||null;}
function tkPicImg(src){let e=TK.img[src];if(!e){e=TK.img[src]=new Image();e.src=src;e.onerror=()=>{e.bad=1;};}return e.complete&&e.naturalWidth&&!e.bad?e:null;}
function tkArt(k){return k?tkPicImg('assets/art/'+k+'.jpg'):null;}
function tkBg(k){return k?tkPicImg('assets/bg/'+k+'.jpg'):null;}
function tkWm(k){return k?tkPicImg('assets/wm/'+k+'.webp'):null;}
// 畫一張圖填滿矩形（cover），可指定焦點
function tkCover(img,x,y,w,h,fy=.3){if(!img)return false;const s=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=w/s,sh=h/s,sx=(img.naturalWidth-sw)/2,sy=Math.max(0,Math.min(img.naturalHeight-sh,(img.naturalHeight-sh)*fy));ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);return true;}
// 燈墨風背景：圖＋墨色暈染
function tkBackdrop(bgKey,dim=.55){ctx.fillStyle='#0d0a12';ctx.fillRect(0,0,W,H);if(tkCover(tkBg(bgKey),0,0,W,H,.5)){ctx.fillStyle=`rgba(10,7,14,${dim})`;ctx.fillRect(0,0,W,H);}const g=ctx.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.9);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
// 和紙卷軸面板
function tkPanel(x,y,w,h,title,o={}){ctx.save();ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=18;rr(ctx,x,y,w,h,14);ctx.fillStyle=o.bg||'rgba(24,17,30,.93)';ctx.fill();ctx.restore();rr(ctx,x,y,w,h,14);ctx.lineWidth=2;ctx.strokeStyle=o.border||'rgba(240,180,76,.6)';ctx.stroke();rr(ctx,x+6,y+6,w-12,h-12,10);ctx.lineWidth=1;ctx.strokeStyle='rgba(240,180,76,.18)';ctx.stroke();
 if(title){const tw=Math.min(w-40,Math.max(160,title.length*26+60));rr(ctx,x+w/2-tw/2,y-18,tw,38,19);ctx.fillStyle='#2a1a10';ctx.fill();ctx.strokeStyle='#f0b44c';ctx.lineWidth=2;ctx.stroke();txt(title,x+w/2,y+1,22,'#ffe7b0','center',900);}}
// 數值條
function tkBar(x,y,w,h,v,max,col='#f0b44c',label){rr(ctx,x,y,w,h,h/2);ctx.fillStyle='rgba(0,0,0,.45)';ctx.fill();const f=Math.max(0,Math.min(1,v/max));if(f>0){rr(ctx,x,y,Math.max(h,w*f),h,h/2);ctx.fillStyle=col;ctx.fill();}if(label)txt(label,x+w/2,y+h/2+1,Math.min(15,h+3),'#fff','center',800);}
// 立繪框（有圖用圖，沒有用剪影）
function tkPortrait(artKey,x,y,w,h,name,o={}){ctx.save();rr(ctx,x,y,w,h,12);ctx.clip();ctx.fillStyle='#1b1422';ctx.fillRect(x,y,w,h);const im=tkArt(artKey);if(!tkCover(im,x,y,w,h,o.fy??.18)){ctx.fillStyle='rgba(240,180,76,.15)';ctx.beginPath();ctx.arc(x+w/2,y+h*.38,w*.22,0,7);ctx.fill();ctx.fillRect(x+w*.22,y+h*.6,w*.56,h*.4);}
 if(name){const g=ctx.createLinearGradient(0,y+h-46,0,y+h);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.85)');ctx.fillStyle=g;ctx.fillRect(x,y+h-46,w,46);fitTxt(name,x+w/2,y+h-16,w-12,18,'#ffe7b0','center',900);}ctx.restore();rr(ctx,x,y,w,h,12);ctx.lineWidth=2;ctx.strokeStyle=o.sel?'#fff3d0':'rgba(240,180,76,.7)';ctx.stroke();}
// 多行文字（自動換行）
function tkWrap(s,x,y,maxW,size=17,col='#f3e6c8',lh=1.45){ctx.font=`700 ${size}px ${FONT}`;let line='',yy=y;for(const ch of String(s)){if(ch==='\n'){txt(line,x,yy,size,col);line='';yy+=size*lh;continue;}if(ctx.measureText(line+ch).width>maxW){txt(line,x,yy,size,col);line=ch;yy+=size*lh;}else line+=ch;}if(line)txt(line,x,yy,size,col);return yy+size*lh;}
// 浮動訊息框（系統共用的結果視窗）
function tkMsg(title,lines,back){G.overlay={type:'tkmsg',title,lines:[].concat(lines),back:back||G.overlay};}
TK.ov.tkmsg=function(o){ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(0,0,W,H);const w=640,h=Math.min(520,140+o.lines.length*30),x=W/2-w/2,y=H/2-h/2;tkPanel(x,y,w,h,o.title);let yy=y+50;for(const l of o.lines){yy=tkWrap(l,x+36,yy,w-72,18);}button('tkmsgok',W/2-80,y+h-62,160,46,'好',()=>{G.overlay=o.back||null;SFX.ok();},{size:20});if(pressed.ok||pressed.back)G.overlay=o.back||null;};
// ---- 立志錄總覽（各系統的入口） ----
function tkOpen(tab){if(tab!=null)TK.tab=tab;G.overlay={type:'tkhub',back:G.overlay&&G.overlay.type==='wmap'?{type:'wmap'}:G.overlay};SFX.ok();}
TK.ov.tkhub=function(o){tkInit();const list=TK.sys.filter(s=>s.tab);if(TK.tab>=list.length)TK.tab=0;const cur=list[TK.tab];tkBackdrop(cur&&cur.bg||'dlg_hall',.62);
 otxt('立志錄',120,44,36,'#ffe7b0','#1a1020',6);const ym=tkYearMon();txt(`第 ${ym.y} 年 ${ym.m} 月　金 ${G.gold} 文　名聲 ${G.fame||0}`,220,46,17,'#f0c878');
 list.forEach((s,i)=>{button('tkt'+i,24,88+i*58,176,50,s.icon+' '+s.tab,()=>{TK.tab=i;SFX.sel();},{size:19,sel:i===TK.tab});});
 button('tkx',24,H-70,176,50,'返回',()=>{G.overlay=o.back||null;SFX.sel();},{size:20});
 if(cur){try{cur.draw(o,{x:220,y:80,w:W-244,h:H-104});}catch(e){console.error('TKDRAW '+cur.id+' '+e.message);txt('（'+cur.tab+' 畫面出錯）',600,300,20,'#f88');}}
 if(pressed.back)G.overlay=o.back||null;};
// ---- 掛到總覽繪製 ----
const _tkOd=overlayDraw;overlayDraw=function(){const o=G.overlay;if(o&&TK.ov[o.type]){try{TK.ov[o.type](o);}catch(e){console.error('TKOV '+o.type+' '+e.message);G.overlay=o.back||null;}return;}return _tkOd.apply(this,arguments);};
// ---- 大地圖按鈕 ----
const _tkDw=drawWmap;drawWmap=function(o){const r=_tkDw.apply(this,arguments);try{if(G.overlay===o)button('tkbtn',24,H-276,150,44,'🏯 立志錄',()=>tkOpen(),{size:17,bg:'rgba(60,30,20,.92)'});}catch(e){console.error('TKBTN '+e.message);}return r;};
// ---- 人物名冊（人際、武道大會、城下町共用）----
// w 世界；at 常駐地（大地圖國名）；art 立繪；mar 可成親；tag 所長；pow 武力 1~10；wis 智略 1~10
const TK_PEOPLE=[
 {id:'liubei',n:'劉備',w:'三國',at:'北平',art:'liubei',tag:'仁',pow:6,wis:6,gift:'酒'},
 {id:'guanyu',n:'關羽',w:'三國',at:'許昌',art:'guanyu',tag:'武',pow:10,wis:6,gift:'兵書'},
 {id:'zhaoyun',n:'趙雲',w:'三國',at:'南皮',art:'zhaoyun',tag:'武',pow:9,wis:6,gift:'名馬'},
 {id:'zhuge',n:'諸葛亮',w:'三國',at:'襄陽',art:'zhuge',tag:'謀',pow:3,wis:10,gift:'兵書'},
 {id:'zhouyu',n:'周瑜',w:'三國',at:'建業',art:'zhouyu',tag:'謀',pow:6,wis:9,gift:'琴'},
 {id:'caocao',n:'曹操',w:'三國',at:'鄴',art:'caocao',tag:'霸',pow:7,wis:9,gift:'名劍'},
 {id:'sunquan',n:'孫權',w:'三國',at:'吳',art:'sunquan',tag:'仁',pow:6,wis:7,gift:'酒'},
 {id:'lubu',n:'呂布',w:'三國',at:'下邳',art:'lubu',tag:'武',pow:10,wis:2,gift:'名馬'},
 {id:'nobunaga',n:'織田信長',w:'戰國',at:'尾張',art:'nobunaga',tag:'霸',pow:7,wis:9,gift:'南蠻物'},
 {id:'hideyoshi',n:'豐臣秀吉',w:'戰國',at:'近江',art:'hideyoshi',tag:'商',pow:5,wis:9,gift:'茶器'},
 {id:'ieyasu',n:'德川家康',w:'戰國',at:'三河',art:'ieyasu',tag:'謀',pow:6,wis:9,gift:'藥草'},
 {id:'shingen',n:'武田信玄',w:'戰國',at:'甲斐',art:'shingen',tag:'謀',pow:8,wis:9,gift:'兵書'},
 {id:'kenshin',n:'上杉謙信',w:'戰國',at:'越後',art:'kenshin',tag:'武',pow:9,wis:8,gift:'酒'},
 {id:'masamune',n:'伊達政宗',w:'戰國',at:'陸奧',art:'masamune',tag:'霸',pow:8,wis:8,gift:'名劍'},
 {id:'yukimura',n:'真田幸村',w:'戰國',at:'信濃',art:'yukimura',tag:'武',pow:9,wis:7,gift:'名馬'},
 {id:'tadakatsu',n:'本多忠勝',w:'戰國',at:'三河',art:'tadakatsu',tag:'武',pow:10,wis:5,gift:'名槍'},
 {id:'rikyu',n:'千利休',w:'戰國',at:'攝津',art:'rikyu',tag:'茶',pow:1,wis:9,gift:'茶器'},
 {id:'tomoba',n:'燈婆',w:'燈守',at:'尾張',art:'tomoba',tag:'巫',pow:4,wis:9,gift:'藥草'},
 {id:'shiomi',n:'汐見蒼嵐',w:'燈守',at:'紀伊',art:'head_shiomi',tag:'海',pow:8,wis:6,gift:'酒'},
 {id:'sakuramori',n:'櫻守彌生',w:'燈守',at:'山城',art:'head_sakuramori',tag:'巫',pow:4,wis:8,mar:1,gift:'香'},
 {id:'kajiya',n:'鍛冶烈山',w:'燈守',at:'甲斐',art:'head_kajiya',tag:'匠',pow:8,wis:5,gift:'玉鋼'},
 {id:'sumizome',n:'墨染道玄',w:'燈守',at:'成都',art:'head_sumizome',tag:'符',pow:5,wis:9,gift:'古書'},
 {id:'yukimi',n:'雪見無月',w:'燈守',at:'鄴',art:'head_yukimi',tag:'影',pow:8,wis:7,mar:1,gift:'香'},
 {id:'mochizuki',n:'望月紫苑',w:'燈守',at:'洛陽',art:'head_mochizuki',tag:'藥',pow:3,wis:8,mar:1,gift:'藥草'},
 {id:'kagetsuki',n:'影月',w:'燈守',at:'美濃',art:'kagetsuki',tag:'劍',pow:9,wis:6,mar:1,gift:'名劍'},
];
function tkPerson(id){return TK_PEOPLE.find(p=>p.id===id)||null;}
function tkPeopleAt(kn){return TK_PEOPLE.filter(p=>p.at===kn);}
function tkKuniName(i){try{return kuniInit()[i].n;}catch(e){return '';}}
function tkHereName(){try{return kuniInit()[Math.max(0,kuniHere())].n;}catch(e){return '尾張';}}
// ---- 直向手機自動轉成橫向畫面（App 鎖直向時也能玩）----
const TKROT={on:false};
function tkRotWanted(){try{return window.innerHeight>window.innerWidth&&window.innerWidth<=900;}catch(e){return false;}}
function tkApplyRot(){const b=document.body,on=tkRotWanted();TKROT.on=on;const vw=window.innerWidth,vh=window.innerHeight;
 if(on){b.style.inset='auto';b.style.left='0';b.style.top='0';b.style.right='auto';b.style.bottom='auto';b.style.width=vh+'px';b.style.height=vw+'px';b.style.transformOrigin='0 0';b.style.transform=`translateX(${vw}px) rotate(90deg)`;b.classList.add('tkrot');}
 else{b.style.inset='';b.style.left='';b.style.top='';b.style.right='';b.style.bottom='';b.style.width='';b.style.height='';b.style.transform='';b.style.transformOrigin='';b.classList.remove('tkrot');}
 const r=document.getElementById('rot');if(r)r.style.display=on?'none':'';}
resize=function(){tkApplyRot();DPR=Math.min(window.devicePixelRatio||1,2);const vw=TKROT.on?window.innerHeight:window.innerWidth,vh=TKROT.on?window.innerWidth:window.innerHeight;layoutSize(vw,vh);W=RW;H=RH;cv.width=Math.round(vw*DPR);cv.height=Math.round(vh*DPR);cv.style.width=vw+'px';cv.style.height=vh+'px';SC=Math.min(vw/W,vh/H);OX=(vw-W*SC)/2;OY=(vh-H*SC)/2;glc.style.left=OX+'px';glc.style.top=OY+'px';glc.style.width=W*SC+'px';glc.style.height=H*SC+'px';if(R){R.renderer.setSize(Math.round(W*SC),Math.round(H*SC),false);const a=W/H;R.camera.aspect=a;R.camera.fov=a>=16/9?36:Math.min(60,(2*Math.atan(Math.tan(18*Math.PI/180)*(16/9)/a))*180/Math.PI);R.camera.updateProjectionMatrix();}};
toLogic=function(e){let x=e.clientX,y=e.clientY;if(TKROT.on){const vw=window.innerWidth;const bx=y,by=vw-x;x=bx;y=by;}return{x:(x-OX)/SC-SX,y:(y-OY)/SC-SY};};
window.addEventListener('resize',()=>{try{resize();}catch(e){}});window.addEventListener('orientationchange',()=>setTimeout(()=>{try{resize();}catch(e){}},300));
try{resize();}catch(e){console.error('TKROT '+e.message);}
