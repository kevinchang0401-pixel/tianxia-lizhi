// ===== 立志錄：評定與奉命（taiko_council）=====
// 仕官時每月召開「評定」，主君下達三道命令供選擇；在野時改接「各方差事」。
// 資料：G.tk.cn = {held 本月已出席之月, off 本月評定內容, act 奉命中, hist 紀錄, merit 累計功績, jobs 差事板, seq}
// 功績直接計入名聲（addFame，既有身分階級依名聲自動晉升），並提高主君好感 G.career.fav。
const TKCN_ORD=[
 {k:'farm',n:'開墾新田',sk:'算術',an:'field',bg:'dlg_village',st:'農業',d:'引水築渠、開墾荒地，增加領內收穫。'},
 {k:'trade',n:'振興商業',sk:'交涉',an:'market',bg:'sakai',st:'商業',d:'招攬商賈、整頓市集，讓城下更加繁榮。'},
 {k:'wall',n:'修築城牆',sk:'築城',an:'wall',bg:'azuchi',st:'城防',d:'督率工匠，加固石垣與城門。'},
 {k:'plot',n:'調略他國',sk:'兵法',an:'map',bg:'ninja',tg:'foe',d:'潛入他國，拉攏心懷不滿的家臣。'},
 {k:'hunt',n:'討伐',sk:'武藝',an:'battle',bg:'tac_mountain',tg:'own',st:'治安',d:'率兵掃蕩作亂之徒，還百姓安寧。'},
 {k:'convoy',n:'護送糧草',sk:'武藝',an:'map',bg:'tac_town',tg:'own',d:'將軍糧平安送抵前線城砦。'},
 {k:'envoy',n:'出使結盟',sk:'禮法',an:'scroll',bg:'dlg_hall',tg:'foe',d:'攜國書出使，說服對方締結盟約。'},
 {k:'spy',n:'情報探查',sk:'忍術',an:'map',bg:'ninja',tg:'foe',d:'探明他國兵力與糧倉虛實。'},
];
const TKCN_JOB=[
 {k:'escort',n:'護送商隊',src:'商家',sk:'武藝',an:'map',bg:'tac_town',tg:'any',d:'商隊要穿越山道，需要可靠的護衛。'},
 {k:'deliver',n:'急送貨物',src:'商家',sk:'算術',an:'map',bg:'sakai',tg:'any',d:'一批急貨必須在期限內送到買家手上。'},
 {k:'collect',n:'催收帳款',src:'商家',sk:'交涉',an:'scroll',bg:'sakai',d:'替商家向拖欠的客人討回貨款。'},
 {k:'exorcise',n:'驅邪除魔',src:'寺社',sk:'除魔',an:'battle',bg:'dlg_temple',tg:'any',d:'寺中夜夜鬧鬼，住持請人驅除邪祟。'},
 {k:'repair',n:'修繕堂宇',src:'寺社',sk:'築城',an:'wall',bg:'dlg_temple',d:'颱風毀了山門，需要人手修補。'},
 {k:'sutra',n:'抄經勸募',src:'寺社',sk:'詩文',an:'scroll',bg:'meditation',d:'抄寫經文、向信眾募集修寺錢。'},
 {k:'patrol',n:'夜巡燈道',src:'燈守評議',sk:'武藝',an:'battle',bg:'tac_shrine',d:'沿著燈道巡夜，驅散遊蕩的妖影。'},
 {k:'seal',n:'封印妖穴',src:'燈守評議',sk:'除魔',an:'battle',bg:'tac_shrine',tg:'any',d:'山中裂開一處妖穴，需以燈符封印。'},
 {k:'oil',n:'押送燈油',src:'燈守評議',sk:'武藝',an:'map',bg:'tac_snow',tg:'any',d:'把一季的燈油送到偏遠的燈守小祠。'},
];
const TKCN_SAY=['國庫略顯吃緊','北境有敵蠢動','流民湧入城下','鄰國使者往來頻繁','山間妖氣漸聚','今年雨水偏多','邊境關所屢遭騷擾','商路因盜匪而冷清'];
const TKCN_TAGLINE={武:'末將願打頭陣！',謀:'此事需從長計議。',仁:'百姓安樂方是根本。',霸:'區區小事，何足掛齒。',商:'有錢好辦事啊。',茶:'且先飲一碗茶。',巫:'燈火指引著方向。',海:'海上的事交給我。',匠:'石垣交給匠人便是。',符:'吾已卜得吉兆。',影:'……我去打探。',藥:'莫忘了帶傷藥。',劍:'刀已磨好了。'};
function tkCnD(){const t=tkInit();let c=t.cn;if(!c||typeof c!=='object')c=t.cn={};if(c.held==null)c.held=-1;if(!Array.isArray(c.act))c.act=[];if(!Array.isArray(c.hist))c.hist=[];if(!c.merit)c.merit=0;if(!c.seq)c.seq=1;if(c.jobMon==null)c.jobMon=-1;return c;}
function tkCnCar(){return typeof careerInit==='function'?careerInit():(G.career||{lord:null,fav:0,dis:0,hist:[]});}
function tkCnLord(){const c=tkCnCar();return c&&c.lord!=null&&!c.daimyo?c.lord:null;}
function tkCnPending(){const l=tkCnLord();return l!=null&&tkCnD().held!==tkMonth();}
function tkCnWorld(){const h=tkLead();return (h&&h.def&&h.def.w)||'燈守';}
function tkCnRank(){try{return rankIdx();}catch(e){return 0;}}
function tkCnFac(l){try{return FACTIONS[l]||null;}catch(e){return null;}}
function tkCnLordName(l){const f=tkCnFac(l);return f?f.lord:'主君';}
// 主君立繪：先比對姓名，再比對主君居城所在國的燈守人物
function tkCnLordArt(l){const nm=tkCnLordName(l);let p=TK_PEOPLE.find(x=>x.n===nm)||TK_PEOPLE.find(x=>x.n.slice(0,2)===nm.slice(0,2));
 if(!p&&typeof LORDS!=='undefined'){const L=LORDS.find(x=>String(x[2]).includes(nm));if(L)p=tkPeopleAt(L[0]).find(x=>x.w==='燈守')||tkPeopleAt(L[0])[0];}
 return p?p.art:'lampM';}
function tkCnSeed(n){let s=(n*9301+49297)%233280;return ()=>{s=(s*9301+49297)%233280;return s/233280;};}
function tkCnRetainers(l){const w=tkCnWorld(),la=tkCnLordArt(l);let pool=TK_PEOPLE.filter(p=>p.w===w&&p.art!==la);if(pool.length<4)pool=pool.concat(TK_PEOPLE.filter(p=>p.w!==w&&p.art!==la&&!pool.includes(p)));
 const r=tkCnSeed(tkMonth()*7+(l||0)*31+3);pool=pool.map(p=>[r(),p]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);return pool.slice(0,4);}
// 技藝等級：有技藝系統用 tkSkill，否則以隊長等級換算
function tkCnHasSk(sk){try{if(sk==='武藝')return true;if(typeof TK_SKILLS==='undefined'||!TK_SKILLS)return true;if(Array.isArray(TK_SKILLS))return TK_SKILLS.some(x=>x===sk||(x&&(x.n===sk||x.name===sk||x.id===sk)));return sk in TK_SKILLS;}catch(e){return false;}}
function tkCnLv(sk){try{if(typeof tkSkill==='function'&&tkCnHasSk(sk)){const v=tkSkill(sk);if(typeof v==='number'&&isFinite(v))return Math.max(0,Math.min(10,Math.round(v)));}}catch(e){}const h=tkLead();return Math.max(0,Math.min(10,Math.floor(((h&&h.lv)||1)/4)));}
function tkCnChance(o){return Math.max(.25,Math.min(.95,.6+(tkCnLv(o.sk)-o.req)*.08));}
function tkCnHere(t){if(t==null||t<0)return true;try{if(G.kuni===t)return true;if(G.wm&&G.wm.at===t&&G.overlay&&(G.overlay.type==='wmap'||(G.overlay.back&&G.overlay.back.type==='wmap')||G.overlay.type==='tkhub'||G.overlay.type==='tkwork'||G.overlay.type==='tkcouncil'))return true;return kuniHere()===t;}catch(e){return false;}}
function tkCnHereIdx(){try{if(G.kuni!=null)return G.kuni;if(G.wm&&G.wm.at!=null)return G.wm.at;return Math.max(0,kuniHere());}catch(e){return 0;}}
// 目的地：同一塊大陸、離目前位置較近的國
function tkCnTarget(mode,lord){try{const K=kuniInit(),here=tkCnHereIdx(),land=K[here].land;let c=K.map((k,i)=>i).filter(i=>i!==here&&K[i].land===land);
 const own=i=>{try{return kuniOwner(i);}catch(e){return -1;}};
 let f=c;if(mode==='foe')f=c.filter(i=>own(i)!==lord&&own(i)!==0);else if(mode==='own')f=c.filter(i=>own(i)===lord);if(!f.length)f=c;if(!f.length)return -1;
 f.sort((a,b)=>Math.hypot(K[a].x-K[here].x,K[a].y-K[here].y)-Math.hypot(K[b].x-K[here].x,K[b].y-K[here].y));return tkPick(f.slice(0,5));}catch(e){return -1;}}
function tkCnMake(T,kind,lord){const m=tkMonth(),rk=tkCnRank(),dl=tkRnd(2,3),need=dl===2?2:3;const tg=T.tg?tkCnTarget(T.tg,lord):-1;const req=Math.min(6,Math.floor(rk/2)+tkRnd(0,1));
 let n=T.n;if(T.k==='hunt')n+=(tkCnWorld()==='燈守'||Math.random()<.5)?'妖怪':'盜賊';
 const o={id:tkCnD().seq++,kind,k:T.k,n,sk:T.sk,an:T.an,bg:T.bg,d:T.d,stat:T.st||null,src:T.src||null,lord:kind==='lord'?lord:null,req,need,dl,done:0,days:0,tg,acc:-1,due:-1};
 if(kind==='lord'){o.merit=25+req*10+need*8+rk*6;o.gold=60+rk*35+need*15;}else{o.gold=120+need*30+rk*30;o.fame=6+need*2+req*2;}
 return o;}
function tkCnOffers(){const cn=tkCnD(),l=tkCnLord(),m=tkMonth();if(cn.off&&cn.off.m===m&&cn.off.lord===l)return cn.off;
 const c=tkCnCar(),pool=TKCN_ORD.slice().sort(()=>Math.random()-.5).slice(0,3);let say=`${(tkCnFac(l)||{}).n||'本家'}近來${tkPick(TKCN_SAY)}。`;
 if(c.city!=null&&c.st){const ks=['農業','商業','城防','治安'].filter(k=>c.st[k]!=null).sort((a,b)=>c.st[a]-c.st[b]);if(ks.length)say+=`你所守之城${ks[0]}僅 ${c.st[ks[0]]}，亦須留意。`;}
 say+='今日有三件要務，諸位誰願領命？';const ret=tkCnRetainers(l);const rp=ret.length?tkPick(ret):null;
 cn.off={m,lord:l,say,rem:rp?{n:rp.n,s:TKCN_TAGLINE[rp.tag]||'願效犬馬之勞。'}:null,list:pool.map(T=>tkCnMake(T,'lord',l)),taken:null};return cn.off;}
function tkCnBoard(){const p=G.tk&&G.tk.path;let s=typeof p==='string'?p:(p&&(p.n||p.name||p.id))||'';try{if(typeof TK_PATHS!=='undefined'){const q=TK_PATHS.find(x=>x.id===s);if(q)s+=q.n;}}catch(e){}s=String(s);if(/商|merchant/.test(s))return '商人寄合';if(/除魔|燈守|exorcist/.test(s))return '燈守評議';return '各方差事';}
function tkCnJobs(){const cn=tkCnD(),m=tkMonth();if(cn.jobs&&cn.jobMon===m)return cn.jobs;const b=tkCnBoard();let pool=TKCN_JOB.slice().sort(()=>Math.random()-.5);
 const pref=b==='商人寄合'?'商家':b==='燈守評議'?'燈守評議':null;if(pref){const a=pool.filter(j=>j.src===pref),r=pool.filter(j=>j.src!==pref);pool=a.slice(0,2).concat(r);}else{const seen={},o=[];for(const j of pool)if(!seen[j.src]){seen[j.src]=1;o.push(j);}pool=o.concat(pool.filter(j=>!o.includes(j)));}
 cn.jobs=pool.slice(0,3).map(T=>tkCnMake(T,'job',null));cn.jobMon=m;return cn.jobs;}
function tkCnHist(s){const cn=tkCnD(),ym=tkYearMon();cn.hist.push(`${ym.y}年${ym.m}月 ${s}`);if(cn.hist.length>30)cn.hist.splice(0,cn.hist.length-30);}
function tkCnAccept(o){const cn=tkCnD();if(cn.act.length>=4){toast('手上的差事已滿（最多 4 件）',2000);SFX.no();return false;}
 const a=Object.assign({},o);a.acc=tkMonth();a.due=a.acc+a.dl;cn.act.push(a);o.taken=1;if(a.kind==='lord'){cn.held=tkMonth();const f=tkCnOffers();f.taken=a.id;}
 tkCnHist(`受命「${a.n}」`);SFX.ok();return a;}
function tkCnLeft(o){return o.due-tkMonth();}
function tkCnFail(o,why){const cn=tkCnD(),c=tkCnCar();o.fin='fail';cn.act=cn.act.filter(x=>x!==o);let line;
 if(o.kind==='lord'){if(o.lord===c.lord){c.fav=Math.max(0,(c.fav||0)-10);c.dis=Math.min(100,(c.dis||0)+4);}line=`「${o.n}」${why||'逾期未成'}，主君好感 -10`;}
 else{G.fame=Math.max(0,(G.fame||0)-3);line=`差事「${o.n}」${why||'逾期未成'}，名聲 -3`;}
 tkCnHist(line);return line;}
// 完成：回報主君（或委託人）並領賞
function tkCnFinish(o){const cn=tkCnD(),c=tkCnCar();cn.act=cn.act.filter(x=>x!==o);o.fin='done';const r0=tkCnRank(),lines=[];
 if(o.kind==='lord'){const fav0=c.fav||0;if(o.lord===c.lord){c.fav=Math.min(100,fav0+6);c.dis=Math.max(0,(c.dis||0)-3);}if(typeof addFame==='function')addFame(o.merit);else G.fame=(G.fame||0)+o.merit;cn.merit+=o.merit;G.gold+=o.gold;
  if(o.stat&&c.st&&c.st[o.stat]!=null&&o.lord===c.lord){c.st[o.stat]=Math.min(100,c.st[o.stat]+5);lines.push(`城下${o.stat} +5`);}
  lines.unshift(`功績 +${o.merit}（計入名聲）　賞金 +${o.gold} 文　主君好感 ${fav0}→${c.fav}`);tkCnHist(`完成「${o.n}」功績 +${o.merit}`);}
 else{if(typeof addFame==='function')addFame(o.fame);else G.fame=(G.fame||0)+o.fame;G.gold+=o.gold;lines.unshift(`酬金 +${o.gold} 文　名聲 +${o.fame}`);tkCnHist(`完成差事「${o.n}」+${o.gold}文`);}
 const r1=tkCnRank();if(r1>r0)lines.push(`身分晉升為「${RANKS[r1][1]}」！`);
 toast(o.kind==='lord'?`「${o.n}」完成！功績 +${o.merit}`:`差事「${o.n}」完成！酬金 +${o.gold} 文`,2400);if(SFX.lvl&&r1>r0)SFX.lvl();else if(SFX.coin)SFX.coin();
 return {lines,up:r1>r0};}
// ---- 開啟 ----
function tkCouncilOpen(){try{tkCnD();const back=G.overlay&&G.overlay.type==='wmap'?{type:'wmap'}:G.overlay;const l=tkCnLord();
 if(l!=null){if(!tkCnPending()){const f=tkCnOffers();G.overlay={type:'tkcouncil',mode:'lord',back,acc:f.taken||null,done:1};}else G.overlay={type:'tkcouncil',mode:'lord',back,acc:null};}
 else G.overlay={type:'tkcouncil',mode:'job',back,acc:null};if(SFX.open)SFX.open();else SFX.ok();}catch(e){console.error('TKCN open '+e.message);}}
function tkCnWorkOpen(o,back){G.overlay={type:'tkwork',id:o.id,back:back||G.overlay,log:[],vis:o.done/o.need,fx:null,auto:false,nxt:0};SFX.ok();}
function tkCnGo(t){try{if(typeof openWmap==='function')openWmap();else G.overlay={type:'wmap'};G.travelTo=t;toast('前往'+tkKuniName(t),2000);}catch(e){console.error('TKCN go '+e.message);}}
// ---- 共用小元件 ----
function tkCnWrap(s,x,y,maxW,size=17,col='#f3e6c8',lh=1.45){ctx.font=`700 ${size}px ${FONT}`;const P='。，、！？」』）：；…';let line='',yy=y;const a=[...String(s)];for(let i=0;i<a.length;i++){const ch=a[i];if(ch==='\n'){txt(line,x,yy,size,col);line='';yy+=size*lh;continue;}if(line&&ctx.measureText(line+ch).width>maxW&&!P.includes(ch)){txt(line,x,yy,size,col);line=ch;yy+=size*lh;}else line+=ch;}if(line)txt(line,x,yy,size,col);return yy+size*lh;}
function tkCnSeal(x,y,r,s,col='#c8323c'){ctx.save();ctx.translate(x,y);ctx.rotate(-.12);rr(ctx,-r,-r,r*2,r*2,6);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='rgba(255,230,200,.7)';ctx.lineWidth=2;rr(ctx,-r+4,-r+4,r*2-8,r*2-8,4);ctx.stroke();txt(s,0,1,Math.round(r*.9),'#fff1dc','center',900);ctx.restore();}
function tkCnBar(x,y,w,h,v,max,col,label){tkBar(x,y,w,h,v,max,col);if(label)otxt(label,x+w/2,y+h/2+1,16,'#fff8e8','rgba(0,0,0,.75)',3);}
function tkCnMeritBar(x,y,w){const ri=tkCnRank(),cur=RANKS[ri],nx=RANKS[ri+1],f=G.fame||0;if(nx)tkCnBar(x,y,w,24,f-cur[0],nx[0]-cur[0],'#d89a30',`功績 ${f}／${nx[0]}　→ ${nx[1]}`);else tkCnBar(x,y,w,24,1,1,'#d89a30',`功績 ${f}　已達最高位`);}
function tkCnInfoLines(o){const lv=tkCnLv(o.sk),p=Math.round(tkCnChance(o)*100);return {sk:`${o.sk} Lv${lv}／需 ${o.req}`,p,days:Math.ceil(o.need/tkCnChance(o))};}
// 命令卡
function tkCnCard(o,x,y,w,h,st){const taken=st==='taken',dim=st==='dim';ctx.save();if(dim)ctx.globalAlpha=.45;rr(ctx,x,y,w,h,12);ctx.fillStyle=taken?'rgba(70,40,18,.95)':'rgba(22,15,28,.94)';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=taken?'#ffe7b0':'rgba(240,180,76,.65)';ctx.stroke();
 const I=tkCnInfoLines(o);ctx.fillStyle='rgba(240,180,76,.16)';ctx.fillRect(x+2,y+2,w-4,44);fitTxt(o.n,x+16,y+24,w-90,23,'#ffe7b0','left',900);
 if(o.src)fitTxt(o.src,x+w-14,y+24,80,16,'#f0c878','right');else txt(`期限${o.dl}月`,x+w-14,y+24,16,'#f0c878','right');
 let yy=y+58;yy=tkCnWrap(o.d,x+16,yy,w-32,16,'#d8ccb4',1.35);yy+=4;
 txt('需用技藝',x+16,yy,16,'#a89a80');fitTxt(I.sk,x+w-16,yy,w-110,17,tkCnLv(o.sk)>=o.req?'#bfe3a0':'#f3a088','right');yy+=26;
 txt('成功率',x+16,yy,16,'#a89a80');txt(`${I.p}%`,x+w-16,yy,17,'#f3e6c8','right');yy+=26;
 txt('工期／期限',x+16,yy,16,'#a89a80');txt(`約 ${I.days} 日／${o.dl} 個月`,x+w-16,yy,17,'#f3e6c8','right');yy+=26;
 txt('地點',x+16,yy,16,'#a89a80');fitTxt(o.tg>=0?'📍 '+tkKuniName(o.tg):'不限',x+w-16,yy,w-90,17,o.tg>=0?'#f0b44c':'#f3e6c8','right');yy+=26;
 txt('獎賞',x+16,yy,16,'#a89a80');fitTxt(o.kind==='lord'?`功績+${o.merit}　金+${o.gold}`:`金+${o.gold}　名聲+${o.fame}`,x+w-16,yy,w-80,17,'#ffd98a','right');
 ctx.restore();if(taken)tkCnSeal(x+w/2,y+h-22,18,'受');}
// ---- 評定場景 ----
function tkCnDrawCouncil(o){const cn=tkCnD(),job=o.mode==='job';const ym=tkYearMon();
 if(job){tkCnDrawBoard(o);return;}
 const l=tkCnLord();if(l==null){G.overlay=o.back||null;return;}const f=tkCnOffers(),fac=tkCnFac(l)||{n:'本家',lord:'主君'},c=tkCnCar();
 tkBackdrop('council',.5);
 otxt(`月例評定・第 ${ym.y} 年 ${ym.m} 月`,W/2+150,38,30,'#ffe7b0','#1a1020',6);
 // 主君
 tkPortrait(tkCnLordArt(l),36,70,300,400,null,{fy:.12});const g=ctx.createLinearGradient(0,400,0,470);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.85)');ctx.fillStyle=g;ctx.fillRect(38,400,296,68);
 otxt(fac.lord,186,438,28,'#ffe7b0','#1a1020',5);fitTxt(fac.n+'　當主',186,488,300,18,'#f0c878','center');
 tkCnBar(36,508,300,24,c.fav||0,100,'#c8323c',`主君好感 ${c.fav||0}／100`);tkCnMeritBar(36,540,300);
 fitTxt(`身分：${typeof careerTitle==='function'?careerTitle():RANKS[tkCnRank()][1]}　金 ${G.gold} 文`,186,592,300,17,'#f3e6c8','center');
 // 家臣列
 const ret=tkCnRetainers(l);ret.forEach((p,i)=>{tkPortrait(p.art,370+i*134,66,122,150,p.n,{fy:.1});});
 {const x=914,y=66,w=330,h=150;rr(ctx,x,y,w,h,12);ctx.fillStyle='rgba(18,12,24,.88)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.4)';ctx.lineWidth=1.5;ctx.stroke();
  txt('家中情勢',x+16,y+22,18,'#f0b44c','left',900);let yy=y+52;
  if(c.city!=null&&c.st){const ks=['農業','商業','城防','治安'];ks.forEach((k,i)=>{const xx=x+16+(i%2)*158,y2=yy+Math.floor(i/2)*42;txt(k,xx,y2,16,'#d8ccb4');tkCnBar(xx+42,y2-11,100,22,c.st[k]||0,100,'#4aa8ff',String(c.st[k]||0));});}
  else{yy=tkWrap(`${fac.motto||''}`,x+16,yy,w-32,17,'#f3e6c8');tkWrap(`奉命中 ${cn.act.filter(a=>a.kind==='lord').length} 件・累計功績 ${cn.merit}`,x+16,yy+4,w-32,16,'#d8ccb4');}}
 // 主君發言
 {const x=370,y=228,w=874,h=118;rr(ctx,x,y,w,h,12);ctx.fillStyle='rgba(30,20,14,.9)';ctx.fill();ctx.strokeStyle='#f0b44c';ctx.lineWidth=2;ctx.stroke();
  txt(fac.lord+'：',x+18,y+24,19,'#ffe7b0','left',900);const said=o.acc?`好，此事便託付於你。限 ${(cn.act.find(a=>a.id===o.acc)||{dl:2}).dl} 個月內辦妥，莫讓我失望。`:o.done?'本月評定已畢，各自去辦差吧。':f.say;
  let yy=tkCnWrap('「'+said+'」',x+18,y+52,w-36,18,'#f3e6c8');if(f.rem&&!o.acc&&!o.done)fitTxt(`${f.rem.n}：「${f.rem.s}」`,x+18,Math.min(yy+2,y+h-18),w-36,17,'#c8b88f','left');}
 // 三道命令
 const cw=282,gap=14,cy=358,ch=284;f.list.forEach((od,i)=>{const x=370+i*(cw+gap);const taken=f.taken===od.id,st=taken?'taken':(f.taken||o.done)?'dim':'';tkCnCard(od,x,cy,cw,ch,st);
  if(!f.taken&&!o.done){button('tkcnacc'+i,x+16,cy+ch-56,cw-32,46,'受命',()=>{const a=tkCnAccept(od);if(a){o.acc=a.id;}},{size:20,bg:'rgba(120,40,30,.92)',border:'#f0b44c',disabled:cn.act.length>=4});}});
 // 下方操作
 const acc=o.acc&&cn.act.find(a=>a.id===o.acc);
 if(acc){button('tkcnrun',370,654,282,50,'即刻執行',()=>tkCnWorkOpen(acc,o.back),{size:21,sel:true});}
 else if(!f.taken&&!o.done&&cn.act.length>=4)txt('手上命令已滿 4 件，先完成再受命',370,678,17,'#f3a088');
 button('tkcnx',36,654,300,50,f.taken||o.done?'退出評定':'暫且告退',()=>{G.overlay=o.back||null;SFX.sel();},{size:20});
 if(pressed.back)G.overlay=o.back||null;}
// 浪人：差事板
function tkCnDrawBoard(o){const cn=tkCnD(),jobs=tkCnJobs(),b=tkCnBoard(),ym=tkYearMon();tkBackdrop(b==='燈守評議'?'dlg_temple':b==='商人寄合'?'sakai':'town_bg',.5);
 otxt(`${b}・第 ${ym.y} 年 ${ym.m} 月`,W/2+150,38,30,'#ffe7b0','#1a1020',6);
 // 左：告示板或燈婆
 if(b==='燈守評議'){tkPortrait('tomoba',36,70,300,400,null,{fy:.12});otxt('燈婆',186,438,28,'#ffe7b0','#1a1020',5);}
 else{const x=36,y=70,w=300,h=400;ctx.fillStyle='#3a2616';rr(ctx,x,y,w,h,12);ctx.fill();ctx.fillStyle='#4e3420';for(let i=0;i<6;i++)ctx.fillRect(x+10,y+14+i*64,w-20,52);ctx.strokeStyle='#f0b44c';ctx.lineWidth=2;rr(ctx,x,y,w,h,12);ctx.stroke();
  [[50,40,-.06],[170,60,.05],[80,190,.04],[190,205,-.05]].forEach((q,i)=>{ctx.save();ctx.translate(x+q[0]+30,y+q[1]+50);ctx.rotate(q[2]);ctx.fillStyle='#efe2c2';ctx.fillRect(-44,-62,88,124);ctx.fillStyle='#c8323c';ctx.beginPath();ctx.arc(0,-56,5,0,7);ctx.fill();
   const J=jobs[i%jobs.length];if(J){ctx.save();ctx.translate(18,-36);for(let k=0;k<Math.min(4,J.n.length);k++)txt(J.n[k],0,k*24,20,'#2a1a10','center',900);ctx.restore();ctx.fillStyle='rgba(42,26,16,.5)';for(let k=0;k<4;k++)ctx.fillRect(-30,-36+k*22,2,16);}ctx.restore();});
  otxt('告示板',186,438,28,'#ffe7b0','#1a1020',5);}
 fitTxt('在野之身・接下差事賺取酬金與名聲',186,488,300,17,'#f0c878','center');tkCnMeritBar(36,508,300);fitTxt(`金 ${G.gold} 文　名聲 ${G.fame||0}`,186,556,300,17,'#f3e6c8','center');
 {const x=370,y=66,w=874,h=150;rr(ctx,x,y,w,h,12);ctx.fillStyle='rgba(30,20,14,.9)';ctx.fill();ctx.strokeStyle='#f0b44c';ctx.lineWidth=2;ctx.stroke();
  txt(b==='燈守評議'?'燈婆：':b==='商人寄合'?'寄合世話役：':'告示：',x+18,y+26,19,'#ffe7b0','left',900);
  const s=b==='燈守評議'?'燈道上妖影又多了。這個月的委託都在這裡，挑你辦得來的吧。':b==='商人寄合'?'寄合這個月的委託都貼出來了，誠信第一，準時交貨。':'商家、寺社與燈守評議的委託每月更新。期限內辦妥可得酬金與名聲，逾期則有損名聲。';
  const yy=tkCnWrap(s,x+18,y+58,w-36,18,'#f3e6c8');tkCnWrap(`手上差事 ${cn.act.length}／4　想出人頭地，可到「📜 身分仕途」仕官（名聲 50 以上）。`,x+18,Math.min(yy+4,y+h-22),w-36,16,'#c8b88f');}
 const cw=282,gap=14,cy=232,ch=332;jobs.forEach((od,i)=>{const x=370+i*(cw+gap);tkCnCard(od,x,cy,cw,ch-70,od.taken?'taken':'');
  if(!od.taken)button('tkcnjob'+i,x+16,cy+ch-62,cw-32,46,'承接',()=>{const a=tkCnAccept(od);if(a)o.acc=a.id;},{size:20,bg:'rgba(120,40,30,.92)',border:'#f0b44c',disabled:cn.act.length>=4});
  else{const a=cn.act.find(q=>q.k===od.k&&q.acc===tkMonth()&&q.kind==='job');if(a)button('tkcnjr'+i,x+16,cy+ch-62,cw-32,46,'執行',()=>tkCnWorkOpen(a,o.back),{size:20,sel:true});else txt('已承接',x+cw/2,cy+ch-40,18,'#f0c878','center');}});
 {const fy=576;rr(ctx,370,fy,874,62,12);ctx.fillStyle='rgba(18,12,24,.85)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.35)';ctx.lineWidth=1.5;ctx.stroke();fitTxt('📌 委託每月初更新・期限內辦妥領取酬金與名聲・逾期名聲 -3・需到指定地點的委託請先前往',370+437,fy+31,840,17,'#d8ccb4','center');}
 button('tkcnx',36,654,300,50,'離開',()=>{G.overlay=o.back||null;SFX.sel();},{size:20});
 if(pressed.back)G.overlay=o.back||null;}
// ---- 執行畫面動畫 ----
function tkCnAnim(od,x,y,w,h,f,fx){const now=performance.now();ctx.save();rr(ctx,x,y,w,h,12);ctx.clip();
 const pg=ctx.createLinearGradient(0,y,0,y+h);pg.addColorStop(0,'#efe2c4');pg.addColorStop(1,'#d9c79e');ctx.fillStyle=pg;ctx.fillRect(x,y,w,h);
 ctx.fillStyle='rgba(120,90,50,.08)';for(let i=0;i<40;i++){ctx.fillRect(x+((i*137)%w),y+((i*71)%h),60,2);}
 const ink='#2a1d14',an=od.an;
 if(an==='field'){ctx.fillStyle='#7fb2c9';ctx.fillRect(x,y+40,w,26);ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=2;for(let i=0;i<8;i++){const xx=x+((i*110+now*.05)%w);ctx.beginPath();ctx.moveTo(xx,y+53);ctx.lineTo(xx+30,y+53);ctx.stroke();}
  const R=6;for(let r=0;r<R;r++){const fr=Math.max(0,Math.min(1,f*R-r)),yy=y+100+r*(h-130)/R;ctx.strokeStyle='rgba(90,60,30,.25)';ctx.lineWidth=14;ctx.beginPath();ctx.moveTo(x+40,yy);ctx.lineTo(x+w-40,yy);ctx.stroke();
   if(fr>0){ctx.strokeStyle=ink;ctx.lineCap='round';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(x+40,yy);for(let s=0;s<=20*fr;s++){const xx=x+40+(w-80)*s/20;ctx.lineTo(xx,yy+Math.sin(s*1.3+r)*3);}ctx.stroke();
    if(fr>=1){ctx.fillStyle='#4f9a44';for(let s=0;s<14;s++){const xx=x+60+s*(w-120)/13;ctx.beginPath();ctx.ellipse(xx-5,yy-12,4,9,-.5,0,7);ctx.ellipse(xx+5,yy-12,4,9,.5,0,7);ctx.fill();}}}}}
 else if(an==='market'){ctx.fillStyle='#b8a27a';ctx.fillRect(x,y+h-90,w,90);ctx.fillStyle='rgba(42,29,20,.25)';ctx.fillRect(x,y+h-92,w,4);
  ctx.strokeStyle='rgba(42,29,20,.5)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y+70);for(let k=0;k<=20;k++)ctx.lineTo(x+k*w/20,y+70+Math.sin(k)*4+(k%2)*6);ctx.stroke();
  const N=6;for(let i=0;i<N;i++){const fr=Math.max(0,Math.min(1,f*N-i));const sw=(w-60)/N-14,sx=x+30+i*(w-60)/N+7,by=y+h-90;if(fr<=0){ctx.strokeStyle='rgba(42,29,20,.2)';ctx.setLineDash([6,6]);ctx.strokeRect(sx,by-150,sw,150);ctx.setLineDash([]);continue;}
   const sh=150*fr,col=['#c8323c','#2f5aa8','#4f9a44'][i%3];ctx.fillStyle='#5a3c22';ctx.fillRect(sx+4,by-sh,6,sh);ctx.fillRect(sx+sw-10,by-sh,6,sh);
   ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(sx-8,by-sh+34);ctx.lineTo(sx+6,by-sh);ctx.lineTo(sx+sw-6,by-sh);ctx.lineTo(sx+sw+8,by-sh+34);ctx.fill();ctx.fillStyle='rgba(255,255,255,.35)';for(let k=0;k<4;k++)ctx.fillRect(sx+6+k*(sw-12)/4,by-sh+2,(sw-12)/8,30);
   ctx.fillStyle='#7a5432';ctx.fillRect(sx,by-48*fr,sw,48*fr);
   if(fr>=1){ctx.fillStyle=['#e8d6a0','#6b8a3a','#d9c2a0','#f3f0e8','#8a3a2a','#b08a50'][i];for(let k=0;k<5;k++){ctx.beginPath();ctx.arc(sx+14+k*(sw-28)/4,by-56,8,0,7);ctx.fill();}
    const gl=.6+.4*Math.sin(now/300+i);ctx.fillStyle=`rgba(255,170,60,${gl})`;ctx.beginPath();ctx.ellipse(sx+sw/2,by-sh+58,10,14,0,0,7);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.stroke();
    ctx.fillStyle='#f3e6c8';ctx.fillRect(sx+sw/2-16,by-36,32,26);txt(['米','茶','布','鹽','酒','器'][i],sx+sw/2,by-22,18,'#2a1a10','center',900);}}
  if(fx&&fx.ok&&now-fx.t<900){for(let k=0;k<10;k++){const a=k/10*6.28,d=(now-fx.t)*.15;ctx.fillStyle='#e8b84a';ctx.beginPath();ctx.arc(x+w/2+Math.cos(a)*d,y+h/2+Math.sin(a)*d-d*.3,7,0,7);ctx.fill();}}}
 else if(an==='wall'){const C=10,R=7,bw=(w-120)/C,bh=(h-150)/R,x0=x+60,B=[];for(let r=0;r<R;r++){if(r%2===0)for(let c=0;c<C;c++)B.push([x0+c*bw,bw,r]);else{B.push([x0,bw/2,r]);for(let c=0;c<C-1;c++)B.push([x0+bw/2+c*bw,bw,r]);B.push([x0+bw/2+(C-1)*bw,bw/2,r]);}}
  const n=f*B.length;B.forEach((b,i)=>{const fr=Math.max(0,Math.min(1,n-i));if(fr<=0)return;const by=y+h-40-(b[2]+1)*bh-(1-fr)*30;ctx.globalAlpha=fr;ctx.fillStyle=(b[2]+i)%3?'#8c8278':'#7a7068';ctx.fillRect(b[0]+1,by+1,b[1]-3,bh-3);ctx.strokeStyle=ink;ctx.lineWidth=1.5;ctx.strokeRect(b[0]+1,by+1,b[1]-3,bh-3);ctx.globalAlpha=1;});
  if(f>=.999){ctx.fillStyle=ink;const cx=x+w/2,ty=y+h-40-R*bh;ctx.fillRect(cx-70,ty-50,140,50);ctx.beginPath();ctx.moveTo(cx-100,ty-50);ctx.lineTo(cx,ty-92);ctx.lineTo(cx+100,ty-50);ctx.fill();}
  ctx.fillStyle='#6b5a44';ctx.fillRect(x,y+h-40,w,40);}
 else if(an==='map'){const K=(()=>{try{return kuniInit();}catch(e){return null;}})();const hi=tkCnHereIdx(),t=od.tg>=0?od.tg:hi;
  ctx.strokeStyle='rgba(60,90,60,.35)';ctx.lineWidth=3;for(let i=0;i<5;i++){ctx.beginPath();const mx=x+80+i*150,my=y+90+(i%2)*120;ctx.moveTo(mx-50,my+40);ctx.lineTo(mx,my);ctx.lineTo(mx+50,my+40);ctx.stroke();}
  const ax=x+110,ay=y+h-90,bx=x+w-120,by=y+100,cx=(ax+bx)/2+60,cy=(ay+by)/2+110;const pt=s=>[(1-s)*(1-s)*ax+2*(1-s)*s*cx+s*s*bx,(1-s)*(1-s)*ay+2*(1-s)*s*cy+s*s*by];
  ctx.setLineDash([10,10]);ctx.strokeStyle='rgba(42,29,20,.45)';ctx.lineWidth=4;ctx.beginPath();for(let s=0;s<=1.001;s+=.05){const p=pt(s);s?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}ctx.stroke();ctx.setLineDash([]);
  ctx.strokeStyle='#c8323c';ctx.lineWidth=6;ctx.beginPath();for(let s=0;s<=f+.001;s+=.02){const p=pt(Math.min(s,f));s?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}ctx.stroke();
  ctx.fillStyle=ink;ctx.beginPath();ctx.arc(ax,ay,10,0,7);ctx.fill();txt(K&&od.tg>=0?'出發':'起點',ax,ay+30,17,ink,'center',900);
  tkCnSeal(bx,by,26,'的');txt(K?K[t].n:'目的地',bx,by+46,18,ink,'center',900);
  const p=pt(f);ctx.fillStyle='#f0b44c';ctx.beginPath();ctx.arc(p[0],p[1],15,0,7);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.moveTo(p[0],p[1]-12);ctx.lineTo(p[0],p[1]-48);ctx.stroke();ctx.fillStyle='#c8323c';ctx.beginPath();ctx.moveTo(p[0],p[1]-48);ctx.lineTo(p[0]+26,p[1]-40);ctx.lineTo(p[0],p[1]-32);ctx.fill();}
 else if(an==='battle'){const N=6,yk=/妖|魔|邪|燈/.test(od.n);for(let i=0;i<N;i++){const dead=f*N>i+.95,ex=x+120+(i%3)*(w-240)/2,ey=y+110+Math.floor(i/3)*150+Math.sin(now/400+i)*6;ctx.globalAlpha=dead?.15:1;
   if(yk){ctx.fillStyle='#5a3a78';ctx.beginPath();ctx.ellipse(ex,ey,34,42,0,0,7);ctx.fill();ctx.fillStyle='#f3e6c8';ctx.beginPath();ctx.arc(ex-11,ey-6,6,0,7);ctx.arc(ex+11,ey-6,6,0,7);ctx.fill();ctx.fillStyle='#5a3a78';ctx.beginPath();ctx.moveTo(ex-34,ey+10);ctx.lineTo(ex-20,ey+60);ctx.lineTo(ex,ey+38);ctx.lineTo(ex+20,ey+60);ctx.lineTo(ex+34,ey+10);ctx.fill();}
   else{ctx.fillStyle=ink;ctx.beginPath();ctx.arc(ex,ey-26,16,0,7);ctx.fill();ctx.fillRect(ex-18,ey-10,36,56);ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(ex+20,ey);ctx.lineTo(ex+46,ey-40);ctx.stroke();}
   if(dead){ctx.globalAlpha=.8;ctx.strokeStyle='#c8323c';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(ex-40,ey-40);ctx.lineTo(ex+40,ey+40);ctx.stroke();}ctx.globalAlpha=1;}
  if(fx&&now-fx.t<700){const k=(now-fx.t)/700;ctx.strokeStyle=fx.ok?`rgba(200,50,60,${1-k})`:`rgba(42,29,20,${(1-k)*.6})`;ctx.lineWidth=18*(1-k)+4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x+80,y+h-60);ctx.quadraticCurveTo(x+w/2,y+40,x+w-80,y+60+k*40);ctx.stroke();}}
 else{// scroll：書寫國書
  const sx=x+60,sw=w-120,sy=y+30,sh=h-60;ctx.fillStyle='#f6ecd2';ctx.fillRect(sx,sy,sw,sh);ctx.fillStyle='#6b3a20';ctx.fillRect(sx-14,sy-6,14,sh+12);ctx.fillRect(sx+sw,sy-6,14,sh+12);
  const S=(od.kind==='lord'?'謹奉主命兩國修好永結同盟共安百姓':'今受所託必盡全力如期完成不負信義')+'天下太平',cols=8,per=6,n=Math.floor(f*cols*per);
  for(let i=0;i<n&&i<cols*per;i++){const cI=Math.floor(i/per),r=i%per;txt(S[i%S.length],sx+sw-50-cI*((sw-100)/cols),sy+44+r*((sh-90)/per),30,ink,'center',900);}
  if(f>=1)tkCnSeal(sx+70,sy+sh-60,32,'印');}
 if(fx&&now-fx.t<1000){const k=(now-fx.t)/1000;ctx.globalAlpha=1-k;otxt(fx.ok?(fx.crit?'大成！':'成！'):'未果……',x+w/2,y+h/2-k*30,fx.ok?64:44,fx.ok?'#c8323c':'#6b5a44','#f6ecd2',8);ctx.globalAlpha=1;}
 ctx.restore();rr(ctx,x,y,w,h,12);ctx.strokeStyle='#f0b44c';ctx.lineWidth=2;ctx.stroke();}
// 進行一日
function tkCnStep(o){const cn=tkCnD(),od=cn.act.find(a=>a.id===o.id);if(!od||!tkCnHere(od.tg))return;const p=tkCnChance(od),r=Math.random(),ok=r<p,crit=ok&&r<p*.2;
 const gain=ok?(crit?2:1):0;od.done=Math.min(od.need,od.done+gain);od.days++;o.fx={t:performance.now(),ok,crit};
 try{if(typeof tkSkillGain==='function'&&tkCnHasSk(od.sk))tkSkillGain(od.sk,ok?4:2);}catch(e){}
 o.log.unshift(`第 ${G.day} 日：${ok?(crit?'進展神速，一日抵兩日之功':'順利推進一步'):'遇上阻礙，徒勞一日'}`);if(o.log.length>5)o.log.pop();
 if(ok)SFX.sel();else if(SFX.no)SFX.no();
 if(od.done>=od.need){const res=tkCnFinish(od);o.result={ok:true,lines:res.lines,up:res.up,od};o.auto=false;advanceDay();return;}
 advanceDay();if(od.fin==='fail'){o.result={ok:false,lines:[`期限已過，「${od.n}」宣告失敗。`,od.kind==='lord'?'主君好感 -10，不滿上升。':'名聲 -3。'],od};o.auto=false;}}
function tkCnDrawWork(o){const cn=tkCnD();let od=o.result?o.result.od:cn.act.find(a=>a.id===o.id);if(!od){G.overlay=o.back||null;return;}
 tkBackdrop(od.bg||'dlg_hall',.6);const lordN=od.kind==='lord'?tkCnLordName(od.lord):od.src||'委託人';
 otxt(od.n,W/2,40,32,'#ffe7b0','#1a1020',6);fitTxt(od.kind==='lord'?`奉 ${lordN} 之命`:`${od.src||'委託人'} 之委託`,W/2,74,400,17,'#f0c878','center');
 const now=performance.now();const tgt=od.done/od.need;o.vis=(o.vis==null?tgt:o.vis+(tgt-o.vis)*.12);
 tkCnAnim(od,36,96,800,440,Math.min(1,o.vis),o.fx);
 // 右側資訊
 const x=856,y=110,w=388,h=426;tkPanel(x,y,w,h,'辦差進度');const I=tkCnInfoLines(od);let yy=y+42;
 tkCnBar(x+20,yy,w-40,26,od.done,od.need,'#c8323c',`進度 ${od.done}／${od.need}`);yy+=46;
 const row=(a,b,col)=>{txt(a,x+22,yy,17,'#a89a80');fitTxt(b,x+w-22,yy,w-140,18,col||'#f3e6c8','right');yy+=32;};
 row('需用技藝',I.sk,tkCnLv(od.sk)>=od.req?'#bfe3a0':'#f3a088');row('每日成功率',I.p+'%');row('已用天數',od.days+' 日');
 const left=tkCnLeft(od);if(!o.result)row('期限',left<=0?'本月底':`剩 ${left} 個月（至第${Math.floor(od.due/12)+1}年${od.due%12+1}月前）`,left<=1?'#f3a088':'#f3e6c8');
 row('地點',od.tg>=0?tkKuniName(od.tg):'不限',od.tg>=0?'#f0b44c':null);
 row('獎賞',od.kind==='lord'?`功績+${od.merit}　金+${od.gold}`:`金+${od.gold}　名聲+${od.fame}`,'#ffd98a');
 ctx.strokeStyle='rgba(240,180,76,.3)';ctx.beginPath();ctx.moveTo(x+20,yy-8);ctx.lineTo(x+w-20,yy-8);ctx.stroke();yy+=6;
 for(const l of o.log.slice(0,3)){fitTxt(l,x+22,yy,w-44,16,'#d8ccb4','left');yy+=26;}
 // 結果
 if(o.result){const R=o.result,bx=36,by=548,bw=1208,bh=96;rr(ctx,bx,by,bw,bh,12);ctx.fillStyle=R.ok?'rgba(70,40,18,.95)':'rgba(50,20,24,.95)';ctx.fill();ctx.strokeStyle=R.ok?'#f0b44c':'#c8323c';ctx.lineWidth=2;ctx.stroke();
  if(od.kind==='lord')tkPortrait(tkCnLordArt(od.lord),bx+10,by+8,80,80,null,{fy:.1});else tkCnSeal(bx+52,by+48,32,(od.src||'託')[0]);
  txt(R.ok?(od.kind==='lord'?`${lordN}：「做得好！此功我記下了。」`:`${lordN}：「多虧有你，這是說好的酬金。」`):(od.kind==='lord'?`${lordN}：「……竟誤了期限，太令我失望了。」`:`${lordN}：「唉，只好另請高明了。」`),bx+104,by+28,19,R.ok?'#ffe7b0':'#f3a088','left',900);
  fitTxt(R.lines.join('　'),bx+104,by+66,bw-300,17,'#f3e6c8','left');if(R.up)tkCnSeal(bx+bw-250,by+48,30,'昇');
  button('tkwdone',bx+bw-190,by+24,170,50,'回報完畢',()=>{G.overlay=o.back||null;SFX.ok();},{size:20,sel:true});}
 else if(!tkCnHere(od.tg)){rr(ctx,36,552,800,90,12);ctx.fillStyle='rgba(20,14,26,.9)';ctx.fill();txt(`此事須在「${tkKuniName(od.tg)}」辦理，你目前在「${tkKuniName(tkCnHereIdx())}」。`,56,597,19,'#f3e6c8');
  button('tkwgo',856,560,250,56,'📍 前往 '+tkKuniName(od.tg),()=>tkCnGo(od.tg),{size:19,sel:true});button('tkwx',1120,560,124,56,'返回',()=>{G.overlay=o.back||null;SFX.sel();},{size:20});}
 else{if(o.auto&&now>o.nxt){o.nxt=now+700;tkCnStep(o);}
  button('tkwstep',36,560,300,62,'進行一日',()=>{if(!o.auto)tkCnStep(o);},{size:24,sel:!o.auto,disabled:o.auto});
  button('tkwauto',352,560,300,62,o.auto?'停止推進':'連日推進',()=>{o.auto=!o.auto;o.nxt=0;SFX.sel();},{size:22});
  txt(`第 ${G.day} 日　金 ${G.gold} 文`,672,591,18,'#f0c878');
  button('tkwx',1094,560,150,62,'返回',()=>{o.auto=false;G.overlay=o.back||null;SFX.sel();},{size:20});}
 if(pressed.back){o.auto=false;G.overlay=o.back||null;}}
// ---- 立志錄分頁 ----
function tkCnDrawTab(o,R){const cn=tkCnD(),c=tkCnCar(),l=tkCnLord(),pend=tkCnPending();const x=R.x,y=R.y,w=R.w;
 // 上：主君與身分
 {const h=168;tkPanel(x,y,w,h);if(l!=null)tkPortrait(tkCnLordArt(l),x+16,y+14,112,140,null,{fy:.1});else{rr(ctx,x+16,y+14,112,140,12);ctx.fillStyle='#3a2616';ctx.fill();txt('在野',x+72,y+84,26,'#f0c878','center',900);}
  const fac=tkCnFac(l);txt(l!=null?`主君：${fac?fac.lord:'—'}（${fac?fac.n:''}）`:`在野浪人・${tkCnBoard()}`,x+148,y+34,21,'#ffe7b0','left',900);
  fitTxt(`身分：${typeof careerTitle==='function'?careerTitle():RANKS[tkCnRank()][1]}　累計功績 ${cn.merit}　金 ${G.gold} 文`,x+148,y+66,w-480,17,'#f3e6c8','left');
  tkCnMeritBar(x+148,y+90,w-480);if(l!=null)tkCnBar(x+148,y+124,w-480,24,c.fav||0,100,'#c8323c',`主君好感 ${c.fav||0}／100`);else fitTxt('仕官後每月可出席評定、受命立功（📜 身分仕途）',x+148,y+132,w-480,16,'#c8b88f','left');
  const bx=x+w-312;if(l!=null){if(pend){const pu=.5+.5*Math.sin(performance.now()/300);ctx.save();ctx.shadowColor='#f0b44c';ctx.shadowBlur=10+pu*14;button('tkcnatt',bx,y+40,290,64,'出席評定',()=>tkCouncilOpen(),{size:24,sel:true});ctx.restore();txt('主君召集了本月評定',bx+145,y+128,17,'#f0c878','center');}
   else{button('tkcnatt',bx,y+40,290,56,'檢視本月評定',()=>tkCouncilOpen(),{size:20});txt('本月評定已畢，下月再議',bx+145,y+122,17,'#c8b88f','center');}}
  else{button('tkcnatt',bx,y+40,290,64,'查看'+tkCnBoard(),()=>tkCouncilOpen(),{size:22,sel:true});txt('每月更新三件委託',bx+145,y+128,17,'#c8b88f','center');}}
 // 中：奉命中
 let yy=y+190;txt(`奉命中（${cn.act.length}／4）`,x+8,yy,20,'#f0b44c','left',900);yy+=22;
 if(!cn.act.length){rr(ctx,x,yy,w,70,10);ctx.fillStyle='rgba(20,14,26,.75)';ctx.fill();txt(l!=null?'目前沒有命令。出席評定以受命。':'目前沒有差事。到差事板承接委託。',x+w/2,yy+35,18,'#c8b88f','center');yy+=82;}
 cn.act.slice(0,4).forEach((od,i)=>{const h=68;rr(ctx,x,yy,w,h,10);ctx.fillStyle='rgba(22,15,28,.92)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.4)';ctx.lineWidth=1.5;ctx.stroke();
  fitTxt(od.n,x+16,yy+22,190,21,'#ffe7b0','left');fitTxt(od.kind==='lord'?'主命・'+tkCnLordName(od.lord):od.src,x+16,yy+48,190,16,'#c8b88f','left');
  tkCnBar(x+220,yy+12,260,24,od.done,od.need,'#c8323c',`進度 ${od.done}／${od.need}`);const left=tkCnLeft(od);txt(left<=1?`⚠ 本月底為期限`:`期限：剩 ${left} 個月`,x+220,yy+50,17,left<=1?'#f3a088':'#f3e6c8');
  const here=tkCnHere(od.tg);fitTxt(od.tg>=0?(here?'📍 已在 '+tkKuniName(od.tg):'📍 需前往 '+tkKuniName(od.tg)):'地點不限',x+500,yy+34,w-500-330,17,od.tg>=0&&!here?'#f0b44c':'#d8ccb4','left');
  if(!here)button('tkcngo'+i,x+w-312,yy+10,140,48,'前往',()=>tkCnGo(od.tg),{size:19});
  button('tkcnrun'+i,x+w-160,yy+10,148,48,'執行',()=>tkCnWorkOpen(od,G.overlay),{size:20,sel:here});yy+=h+8;});
 // 下：紀錄
 const hy=Math.max(yy+8,R.y+R.h-118),hh=R.y+R.h-hy;if(hh>60){rr(ctx,x,hy,w,hh,10);ctx.fillStyle='rgba(16,11,20,.8)';ctx.fill();txt('仕途紀錄',x+16,hy+20,18,'#f0b44c','left',900);
  const hs=cn.hist.slice(-Math.max(1,Math.floor((hh-34)/26))).reverse();hs.forEach((s,i)=>fitTxt(s,x+16,hy+48+i*26,w-32,16,'#d8ccb4','left'));if(!hs.length)txt('尚無紀錄',x+16,hy+48,16,'#a89a80');}}
// ---- 掛勾 ----
tkReg({id:'council',tab:'評定',icon:'🏯',bg:'council',
 init(){tkCnD();},
 load(){const cn=tkCnD();cn.act=cn.act.filter(a=>a&&a.id!=null&&a.need>0);try{if(cn.cs&&typeof cn.cs==='object'){const c=tkCnCar();G.career=JSON.parse(JSON.stringify(cn.cs));}}catch(e){console.error('TKCN cs '+e.message);}},
 month(){const cn=tkCnD(),c=tkCnCar(),m=tkMonth(),msgs=[];
  for(const od of cn.act.slice()){if(od.kind==='lord'&&od.lord!==c.lord){od.fin='void';cn.act=cn.act.filter(x=>x!==od);tkCnHist(`主家變動，「${od.n}」作廢`);continue;}if(m>=od.due)msgs.push('【奉命】'+tkCnFail(od));}
  if(tkCnLord()!=null)msgs.push(`【評定】${tkCnLordName(tkCnLord())} 召集了本月評定，可從「🏯 立志錄・評定」出席。`);
  if(msgs.length){if(Array.isArray(G.monthMsgs))G.monthMsgs.push(...msgs);else if(typeof logAdd==='function')logAdd(msgs);}if(msgs.some(s=>s.startsWith('【奉命】')))toast(msgs.find(s=>s.startsWith('【奉命】')).slice(4),2600);},
 draw(o,R){tkCnDrawTab(o,R);},
 ov:{tkcouncil:tkCnDrawCouncil,tkwork:tkCnDrawWork}});
// 存檔時一併記下身分仕途（既有存檔未保存 G.career，讀檔時用來還原主君）
{const _sv=saveGame;saveGame=function(){try{if(G.career)tkCnD().cs=JSON.parse(JSON.stringify(G.career));}catch(e){console.error('TKCN save '+e.message);}return _sv.apply(this,arguments);};}
// 大地圖：評定待出席時在立志錄按鈕旁亮起小印
{const _dw=drawWmap;drawWmap=function(o){const r=_dw.apply(this,arguments);try{if(G.overlay===o&&tkCnPending()){const pu=1+.08*Math.sin(performance.now()/220);ctx.save();ctx.translate(24+150-2,H-276+6);ctx.scale(pu,pu);ctx.shadowColor='#f0b44c';ctx.shadowBlur=10;tkCnSeal(0,0,15,'評');ctx.restore();}}catch(e){console.error('TKCN wm '+e.message);}return r;};}
