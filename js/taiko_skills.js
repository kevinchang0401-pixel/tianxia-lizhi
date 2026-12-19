// ===== 立志錄：技藝與修行（taiko_skills） =====
// 資料：G.tk.sk = {id:{lv,exp}}；G.tk.path 志向；G.tk.skLog 修行紀錄
// 匯出：TK_SKILLS、tkSkill(nameOrId)、tkSkillGain(nameOrId,exp)、tkTrainOpen(skillName,masterId)、tkSkPath()
const TK_SK_GROUPS=[
 {id:'bu',n:'武藝',sub:'兵刃與身法',col:'#c8323c'},
 {id:'gaku',n:'學識',sub:'治世與經略',col:'#3f7fbf'},
 {id:'ga',n:'雅藝與靈術',sub:'心手與燈火',col:'#9a6ad0'}];
const TK_SKILLS=[
 {id:'sword',n:'劍術',g:'bu',d:'劍士的攻擊力提升；武道大會劍之部的實力，也是武士之道的根本。',fx:'劍士攻擊'},
 {id:'spear',n:'槍術',g:'bu',d:'槍兵的攻擊力提升；合戰時長槍隊的衝陣威力。',fx:'槍兵攻擊'},
 {id:'bow',n:'弓術',g:'bu',d:'弓手的攻擊力提升；狩獵與遠距狙擊妖鬼時的準頭。',fx:'弓手攻擊'},
 {id:'horse',n:'馬術',g:'bu',d:'騎馬趕路與合戰突擊；地圖遠行的疲勞較少。',fx:'行軍'},
 {id:'gun',n:'砲術',g:'bu',d:'砲手的攻擊力提升；鐵砲隊與艦砲的命中。',fx:'砲手攻擊'},
 {id:'fist',n:'拳法',g:'bu',d:'拳士、槌士的攻擊力提升；徒手比武與街頭糾紛的底氣。',fx:'拳士・槌士攻擊'},
 {id:'ninja',n:'忍術',g:'bu',d:'潛入、探聽與夜行；忍者之道的根本。',fx:'潛入'},
 {id:'tactics',n:'兵法',g:'gaku',d:'全隊防禦提升；評定與合戰時的獻策成功率。',fx:'全隊防禦'},
 {id:'math',n:'算術',g:'gaku',d:'買賣議價與內政開發；商人之道的根本。',fx:'商談'},
 {id:'nego',n:'交涉',g:'gaku',d:'說服、結盟與招攬人才時的口才。',fx:'說服'},
 {id:'etiquette',n:'禮法',g:'gaku',d:'拜見大名、出入宮廷與茶席時的應對進退。',fx:'謁見'},
 {id:'medicine',n:'醫術',g:'gaku',d:'療傷與製藥；醫者之道的根本。',fx:'療傷'},
 {id:'castle',n:'築城',g:'gaku',d:'普請與修築城郭；守城戰時城防更堅固。',fx:'城防'},
 {id:'sail',n:'航海',g:'gaku',d:'操船、海路與海戰；海賊之道的根本。',fx:'海戰'},
 {id:'tea',n:'茶道',g:'ga',d:'點茶與鑑賞名物；茶會上結交權貴的門路。',fx:'茶會'},
 {id:'smith',n:'鍛冶',g:'ga',d:'打造與修繕刀槍；鍛冶之道的根本。',fx:'打造'},
 {id:'poetry',n:'詩文',g:'ga',d:'吟詠連歌與書信；舞者、符術師的術法威力略升。',fx:'術法'},
 {id:'exorcism',n:'除魔',g:'ga',d:'以燈火之力驅散妖邪；符術師的術法威力提升。',fx:'符術師術法'}];
const TK_SK_MAX=10;
// 師父（TK_PEOPLE id）
const TK_SK_MASTERS={sword:['kenshin','kagetsuki'],spear:['tadakatsu','zhaoyun'],bow:['sakuramori','yukimura'],horse:['masamune','lubu'],gun:['nobunaga'],fist:['shiomi','guanyu'],ninja:['yukimi'],
 tactics:['zhuge','shingen'],math:['ieyasu','sunquan'],nego:['hideyoshi','liubei'],etiquette:['ieyasu','sunquan'],medicine:['mochizuki'],castle:['nobunaga','caocao'],sail:['shiomi','zhouyu'],
 tea:['rikyu'],smith:['kajiya'],poetry:['caocao','zhouyu'],exorcism:['tomoba','sumizome']};
const TK_SK_LINES={kenshin:'「劍隨心走。心若有一絲迷惘，刀尖便會先說出來。」',kagetsuki:'「別看我的刀，看我的影子——影子比刀先動。」',tadakatsu:'「槍要像蜻蛉停在尖上那樣輕，刺出去卻要重如山。」',zhaoyun:'「長坂坡上，我只想著一件事：別鬆手。」',
 sakuramori:'「破魔之矢不靠臂力，靠的是你相信燈火能照到那裡。」',yukimura:'「瞄準的時候別屏息，跟著心跳放箭。」',masamune:'「馬是會看人的。你怕，牠就知道。」',lubu:'「赤兔跑得多快，你的膽子就得多大！」',nobunaga:'「火藥不等人。點火、瞄準、放——一氣呵成。」',
 shiomi:'「浪頭打來別硬擋，借它的勁，拳頭自然就重了。」',guanyu:'「拳腳與刀相同，先正己身，再論勝負。」',yukimi:'「最好的忍術，是讓人以為你從沒來過。」',zhuge:'「兵者，詭道也。先算到敵人的第三步，再落第一子。」',shingen:'「其疾如風，其徐如林。今日先學『林』。」',
 ieyasu:'「一文錢也是錢。急不得，慢慢積起來就是天下。」',sunquan:'「江東的帳，每一筆我都親自看過。」',hideyoshi:'「讓對方笑出來，生意就談成一半了！」',liubei:'「以誠待人，人亦以誠待我。」',mochizuki:'「藥與毒只差一錢。手要穩，心要更穩。」',
 caocao:'「對酒當歌，人生幾何——詩與城，都要寫得氣魄些。」',zhouyu:'「曲有誤，周郎顧。耳朵要比眼睛先到。」',rikyu:'「一期一會。把這一碗茶，當成此生最後一碗來點。」',kajiya:'「鐵會記得你每一錘的心思。偷懶的那一錘，它也記得。」',
 tomoba:'「燈芯要剪，心也要剪。多餘的念頭，妖怪最愛鑽。」',sumizome:'「符紙上的墨，一筆也不能斷。斷了，就是破綻。」'};
// 起始技藝（依主角職業；先查職業名，再查角色 id）
const TK_SK_CLS={劍士:{sword:2,tactics:1},槍兵:{spear:2,horse:1},弓手:{bow:2,medicine:1},符術師:{exorcism:2,medicine:1},拳士:{fist:2,ninja:1},槌士:{smith:2,castle:1},砲手:{gun:2,math:1},舞者:{poetry:2,tea:1}};
const TK_SK_ID_CLS={akane:'劍士',souma:'槍兵',aoi:'弓手',gen:'符術師',tetsu:'拳士',gou:'槌士',hou:'砲手',mai:'舞者'};
const TK_SK_CLS_PATH={劍士:'samurai',槍兵:'samurai',弓手:'samurai',符術師:'exorcist',拳士:'shinobi',槌士:'smith',砲手:'pirate',舞者:'tea'};
// 戰鬥加成：職業 → 對應技藝
const TK_SK_ATK={劍士:'sword',槍兵:'spear',弓手:'bow',拳士:'fist',槌士:'fist',砲手:'gun'};
const TK_SK_MAG={符術師:'exorcism',舞者:'poetry'};
// 人生路線（'武藝'＝武藝類最高者）
const TK_PATHS=[
 {id:'samurai',n:'武士',main:'武藝',d:'以武藝立身，侍奉主君，終成一國之將。',steps:[{n:'一廉武者',r:{武藝:3,禮法:2}},{n:'侍大將之器',r:{武藝:5,馬術:3,兵法:3}},{n:'天下無雙',r:{武藝:8,兵法:6,馬術:5}}]},
 {id:'merchant',n:'商人',main:'算術',d:'精打細算，行走諸國，富可敵國。',steps:[{n:'行商',r:{算術:2,交涉:1}},{n:'豪商',r:{算術:5,交涉:3,航海:2}},{n:'天下之商',r:{算術:8,交涉:6,禮法:4}}]},
 {id:'smith',n:'鍛冶',main:'鍛冶',d:'千錘百鍊，打出能斬妖的名刀。',steps:[{n:'刀匠學徒',r:{鍛冶:2}},{n:'一流刀匠',r:{鍛冶:5,算術:2}},{n:'名工',r:{鍛冶:8,除魔:3}}]},
 {id:'tea',n:'茶人',main:'茶道',d:'以一碗茶結交天下，於靜中見大局。',steps:[{n:'茶湯見習',r:{茶道:2,禮法:2}},{n:'數寄者',r:{茶道:5,詩文:3}},{n:'茶聖',r:{茶道:8,禮法:6,交涉:4}}]},
 {id:'shinobi',n:'忍者',main:'忍術',d:'行於暗處，探聽諸國虛實。',steps:[{n:'下忍',r:{忍術:2}},{n:'中忍',r:{忍術:5,弓術:2,醫術:2}},{n:'上忍',r:{忍術:8,交涉:3,兵法:4}}]},
 {id:'pirate',n:'海賊',main:'航海',d:'揚帆出海，以砲聲稱霸諸海。',steps:[{n:'水手',r:{航海:2}},{n:'船頭',r:{航海:5,砲術:3}},{n:'海之霸者',r:{航海:8,砲術:5,兵法:4}}]},
 {id:'doctor',n:'醫者',main:'醫術',d:'懸壺濟世，救治戰亂與妖病。',steps:[{n:'藥師',r:{醫術:2}},{n:'町醫',r:{醫術:5,算術:2}},{n:'名醫',r:{醫術:8,除魔:3,禮法:4}}]},
 {id:'exorcist',n:'除魔師',main:'除魔',d:'守護燈火，斬斷蝕月的妖邪。',steps:[{n:'燈守見習',r:{除魔:2}},{n:'退魔師',r:{除魔:5,醫術:3}},{n:'燈守大師',r:{除魔:8,詩文:4,武藝:5}}]}];
const TK_SK_BG={sword:'dojo',spear:'dojo',bow:'tac_bamboo',horse:'tac_mountain',gun:'azuchi',fist:'dojo',ninja:'ninja',tactics:'council',math:'sakai',nego:'dlg_hall',etiquette:'dlg_hall',medicine:'dlg_village',castle:'sanadamaru',sail:'dlg_port',tea:'tearoom',smith:'town_bg',poetry:'meditation',exorcism:'dlg_temple'};
const TK_SK_UI={view:0,sel:'sword'};
// ---- 資料 ----
function tkSkDef(k){if(k==null)return null;return TK_SKILLS.find(s=>s.id===k||s.n===k)||null;}
function tkSkNeed(lv){return Math.round(30*Math.pow(lv+1,1.6));}
function tkSkLeadCls(){const h=tkLead();if(!h||!h.def)return '劍士';if(TK_SK_CLS[h.def.cls])return h.def.cls;return TK_SK_ID_CLS[h.def.id]||'劍士';}
function tkSkData(){const t=tkInit();let fresh=false;if(!t.sk||typeof t.sk!=='object'){t.sk={};fresh=true;}
 for(const s of TK_SKILLS){const e=t.sk[s.id];if(!e||typeof e!=='object')t.sk[s.id]={lv:0,exp:0};else{e.lv=Math.max(0,Math.min(TK_SK_MAX,e.lv|0));e.exp=Math.max(0,+e.exp||0);}}
 if(fresh){const st=TK_SK_CLS[tkSkLeadCls()]||{};for(const k in st)t.sk[k].lv=st[k];t.sk.etiquette.lv=Math.max(1,t.sk.etiquette.lv);}
 if(t.path===undefined||(t.path!==null&&!TK_PATHS.some(p=>p.id===t.path)))t.path=TK_SK_CLS_PATH[tkSkLeadCls()]||null;
 if(!t.skLog||typeof t.skLog!=='object')t.skLog={n:0,best:0};return t.sk;}
function tkSkLv(id){const t=G.tk;const e=t&&t.sk&&t.sk[id];return e?e.lv|0:0;}
function tkSkill(k){try{if(k==='武藝')return Math.max(...TK_SKILLS.filter(s=>s.g==='bu').map(s=>tkSkLv(s.id)));const d=tkSkDef(k);return d?tkSkLv(d.id):0;}catch(e){return 0;}}
function tkSkPathStage(p){let n=0;for(const st of p.steps){if(Object.keys(st.r).every(k=>tkSkill(k)>=st.r[k]))n++;else break;}return n;}
function tkSkPath(){try{const p=TK_PATHS.find(x=>x.id===(G.tk&&G.tk.path));if(!p)return null;const n=tkSkPathStage(p);return {id:p.id,name:p.n,stage:n,title:n?p.steps[n-1].n:'未入門',next:p.steps[n]||null};}catch(e){return null;}}
function tkSkillGain(k,exp){try{if(k==='武藝'){const b=TK_SKILLS.filter(s=>s.g==='bu').sort((a,b)=>tkSkLv(b.id)-tkSkLv(a.id))[0];k=b.id;}
  const d=tkSkDef(k);if(!d)return false;tkSkData();const e=G.tk.sk[d.id];if(e.lv>=TK_SK_MAX){e.exp=0;return false;}
  const p0=tkSkPath();e.exp+=Math.max(0,Math.round(+exp||0));let up=false;
  while(e.lv<TK_SK_MAX&&e.exp>=tkSkNeed(e.lv)){e.exp-=tkSkNeed(e.lv);e.lv++;up=true;}if(e.lv>=TK_SK_MAX)e.exp=0;
  if(up){toast(`「${d.n}」精進至 Lv ${e.lv}！`,2600);try{SFX.ok();}catch(_){}G.tk.skLog.best=Math.max(G.tk.skLog.best||0,e.lv);
   const p1=tkSkPath();if(p0&&p1&&p1.stage>p0.stage)setTimeout(()=>toast(`志向「${p1.name}」更進一步：${p1.title}`,3000),2700);}
  return up;}catch(err){console.error('TKSK gain '+err.message);return false;}}
function tkSkMasterOk(id){const p=tkPerson(id);if(!p)return {ok:false,why:'不明人物'};
 if(typeof tkBond==='function'){let b=0;try{b=tkBond(id)||0;}catch(e){}return {ok:b>=30,why:`羈絆 ${b}/30`,need:'羈絆 30'};}
 const f=G.fame||0;return {ok:f>=50,why:`名聲 ${f}/50`,need:'名聲 50'};}
function tkSkCost(id,master){const lv=tkSkLv(id);return {gold:Math.round((30+20*lv)*(master?2:1)),days:1+Math.floor(lv/4)};}
// ---- 戰鬥加成（包裝 heroStats：武藝提升對應職業攻擊、兵法提升全隊防禦） ----
{const _tkSkHs=heroStats;heroStats=function(h){const s=_tkSkHs.apply(this,arguments);try{const t=G.tk;if(t&&t.sk&&h&&h.def){const c=TK_SK_CLS[h.def.cls]?h.def.cls:TK_SK_ID_CLS[h.def.id];
  const a=TK_SK_ATK[c],m=TK_SK_MAG[c];if(a&&s.atk)s.atk=Math.round(s.atk*(1+.012*tkSkLv(a)));if(m&&s.mag)s.mag=Math.round(s.mag*(1+.012*tkSkLv(m)));
  const tc=tkSkLv('tactics');if(tc&&s.def)s.def=Math.round(s.def*(1+.008*tc));}}catch(e){}return s;};}
function tkSkBonusTxt(d){const lv=tkSkLv(d.id);if(['sword','spear','bow','gun','fist','exorcism','poetry'].includes(d.id))return lv?`戰鬥：${d.fx} +${(lv*1.2).toFixed(1)}%`:`戰鬥：${d.fx} 每級 +1.2%`;if(d.id==='tactics')return `戰鬥：全隊防禦 +${(lv*.8).toFixed(1)}%`;return `用途：${d.fx}（其他系統判定）`;}
// ---- 修行入口 ----
function tkTrainOpen(k,mid){try{const d=tkSkDef(k);if(!d){toast('沒有這項技藝');return false;}tkSkData();
  if(tkSkLv(d.id)>=TK_SK_MAX){toast(`「${d.n}」已臻化境，無須再修行`);return false;}
  if(mid){const ok=tkSkMasterOk(mid);if(!ok.ok){toast(`${(tkPerson(mid)||{}).n||'師父'}尚未願意指點（需${ok.need}）`,2400);return false;}}
  G.overlay={type:'tktrain',sk:d.id,mid:mid||null,st:'intro',back:G.overlay};try{SFX.ok();}catch(_){}return true;}catch(e){console.error('TKSK open '+e.message);return false;}}
// ---- 修行小遊戲 ----
const TK_TR={x:380,y:310,w:800};
function tkSkZone(lv){return Math.max(56,190-lv*13);}
function tkSkSpeed(lv){return 620+lv*70;}
function tkSkNewRound(o){const zw=tkSkZone(tkSkLv(o.sk));o.zw=zw;o.zx=tkRnd(Math.round(zw/2+20),Math.round(TK_TR.w-zw/2-20));o.t0=G.t;o.ph=tkRnd(0,TK_TR.w);o.fb=null;}
function tkSkNeedle(o){const L=TK_TR.w,sp=tkSkSpeed(tkSkLv(o.sk));const q=((o.ph||0)+(G.t-o.t0)*sp)%(2*L);return q<L?q:2*L-q;}
function tkSkStrike(o,pos){if(o.st!=='play'||o.fb)return;const x=pos!=null?pos:tkSkNeedle(o);const d=Math.abs(x-o.zx);const r=d<=o.zw*.18?2:d<=o.zw/2?1:0;
 o.res.push(r);o.fb={r,x,t:G.t};try{r?SFX.ok():SFX.sel();}catch(_){}}
function tkSkFinish(o){const lv=tkSkLv(o.sk);const pts=o.res.reduce((a,r)=>a+(r===2?24:r===1?14:0),0);let ex=Math.round((15+pts)*(1+.2*lv));if(o.res.every(r=>r===2))ex=Math.round(ex*1.2);if(o.mid)ex*=2;if(o.autoEx!=null)ex=o.autoEx;
 const lv0=lv;o.gain=ex;o.up=tkSkillGain(o.sk,ex);o.lv0=lv0;o.st='result';G.tk.skLog.n=(G.tk.skLog.n||0)+1;
 if(o.mid&&typeof tkBondAdd==='function'){try{tkBondAdd(o.mid,2);}catch(e){}}}
function tkSkStart(o){const c=tkSkCost(o.sk,!!o.mid);if(G.gold<c.gold){toast('盤纏不足');return;}G.gold-=c.gold;for(let i=0;i<c.days;i++){try{advanceDay();}catch(e){console.error('TKSK day '+e.message);}}
 o.paid=c;tkSkAuto(o);}
// v6.93 kevin：學技能不用玩小遊戲，依人物本質（相關屬性，影響最大）＋隨機數決定
const TK_SK_STAT={sword:['atk'],spear:['atk','def'],bow:['atk','spd'],horse:['spd'],gun:['atk'],fist:['atk','spd'],ninja:['spd'],tactics:['mag','def'],math:['mag'],nego:['mag'],etiquette:['mag'],medicine:['mag'],castle:['def','mag'],sail:['spd','def'],tea:['mag'],smith:['atk','def'],poetry:['mag'],exorcism:['mag']};
const TK_SK_SN={atk:'武力',def:'守備',mag:'智略',spd:'身法'};
function tkSkApt(id){const h=tkLead();if(!h)return {apt:1,why:'—'};let st={};try{st=heroStats(h)||{};}catch(e){}
 const ks=TK_SK_STAT[id]||['mag'],avg=((st.atk||1)+(st.def||1)+(st.mag||1)+(st.spd||1))/4,rel=ks.reduce((a,k)=>a+(st[k]||0),0)/ks.length;
 let apt=Math.max(.5,Math.min(2,rel/avg));const cls=h.def&&TK_SK_CLS[h.def.cls];if(cls&&cls[id])apt+=.2*cls[id];
 try{const pid=String(h.def&&h.def.id||'').replace(/^p_/,''),P=typeof tkPerson==='function'?tkPerson(pid):null;if(P){const g=tkSkDef(id).g,v=g==='bu'?P.pow:P.wis;if(v)apt=apt*.6+Math.max(.5,Math.min(2,v/55))*.4;}}catch(e){}
 return {apt:Math.max(.5,Math.min(2.4,apt)),why:ks.map(k=>TK_SK_SN[k]+' '+(st[k]||0)).join('、')};}
function tkSkAuto(o){const A=tkSkApt(o.sk),roll=.7+Math.random()*.6,q=A.apt*roll;
 o.res=[0,1,2].map(i=>q>1.05+i*.25?2:q>.65+i*.2?1:0);o.apt=A;o.roll=roll;
 const lv=tkSkLv(o.sk);o.autoEx=Math.round(35*(.35+.85*A.apt)*roll*(1+.2*lv)*(o.mid?2:1));tkSkFinish(o);}
function tkSkFlame(x,y,s,a=1){ctx.save();ctx.globalAlpha=a;const g=ctx.createRadialGradient(x,y,2,x,y,s*2.2);g.addColorStop(0,'rgba(255,240,190,.95)');g.addColorStop(.35,'rgba(255,170,60,.55)');g.addColorStop(1,'rgba(255,120,30,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,s*2.2,0,7);ctx.fill();
 const fl=Math.sin(G.t*18+x)*.12;ctx.beginPath();ctx.moveTo(x,y-s*(1.25+fl));ctx.quadraticCurveTo(x+s*.75,y-s*.1,x,y+s*.55);ctx.quadraticCurveTo(x-s*.75,y-s*.1,x,y-s*(1.25+fl));ctx.fillStyle='#ffd27a';ctx.fill();
 ctx.beginPath();ctx.moveTo(x,y-s*.6);ctx.quadraticCurveTo(x+s*.3,y,x,y+s*.35);ctx.quadraticCurveTo(x-s*.3,y,x,y-s*.6);ctx.fillStyle='#fff8e0';ctx.fill();ctx.restore();}
function tkSkSeal(ch,x,y,r,col){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=col;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='rgba(255,231,176,.75)';ctx.stroke();txt(ch,x,y+1,Math.round(r*1.05),'#fff3dc','center',900);}
function tkSkWrap(str,x,y,maxW,size=17,col='#f3e6c8',lh=1.45){ctx.font=`700 ${size}px ${FONT}`;let line='',yy=y;for(const ch of String(str)){if(ctx.measureText(line+ch).width>maxW&&line&&!'，。、」』！？）：；…'.includes(ch)){txt(line,x,yy,size,col);line=ch;yy+=size*lh;}else line+=ch;}if(line)txt(line,x,yy,size,col);return yy+size*lh;}
function tkSkGrp(id){return TK_SK_GROUPS.find(g=>g.id===id)||TK_SK_GROUPS[0];}
TK.ov.tktrain=function(o){tkSkData();const d=tkSkDef(o.sk);if(!d){G.overlay=o.back||null;return;}const grp=tkSkGrp(d.g),e=G.tk.sk[d.id],lv=e.lv;
 tkBackdrop(TK_SK_BG[d.id]||'dojo',.5);
 otxt(`修行・${d.n}`,W/2,46,36,'#ffe7b0','#1a1020',6);txt(`${grp.n}　目前 Lv ${lv}　金 ${G.gold} 文　第 ${tkYearMon().y} 年 ${tkYearMon().m} 月`,W/2,86,17,'#f0c878','center');
 // 左：師父或主角
 const M=o.mid?tkPerson(o.mid):null,lead=tkLead();const pa=M?M.art:(lead&&lead.def&&lead.def.id);const pn=M?M.n+'（師父）':(lead?lead.name+'（獨自修行）':'獨自修行');
 tkPortrait(pa,40,112,260,360,pn);
 tkPanel(40,488,260,196,null);txt(M?'師父的話':'心得',58,512,16,'#f0b44c','left',900);const line=M?(TK_SK_LINES[M.id]||`「${d.n}之道，在於日日不輟。」`):`（${lead?lead.name:'你'}深吸一口氣，專心於${d.n}。）`;tkSkWrap(line,58,544,216,18,'#f3e6c8');
 const X=330,Y=112,PW=910,PH=572;tkPanel(X,Y,PW,PH,null);
 if(o.st==='intro'){const c=tkSkCost(d.id,!!o.mid);
  txt(d.n,X+40,Y+50,32,'#ffe7b0','left',900);txt(`Lv ${lv} / ${TK_SK_MAX}`,X+PW-40,Y+50,24,'#f0b44c','right',900);
  tkBar(X+40,Y+82,PW-80,18,e.exp,tkSkNeed(lv),'#f0b44c',`經驗 ${Math.round(e.exp)} / ${tkSkNeed(lv)}`);
  let yy=tkSkWrap(d.d,X+40,Y+130,PW-80,18,'#f3e6c8');txt(tkSkBonusTxt(d),X+40,yy+4,17,'#9fd8a8');
  const ry=yy+44;rr(ctx,X+40,ry,PW-80,170,12);ctx.fillStyle='rgba(0,0,0,.3)';ctx.fill();
  txt('修行方式',X+64,ry+28,19,'#f0b44c','left',900);
  {const A=tkSkApt(d.id);tkSkWrap(`不用操作，修行成果由人物本質決定：相關屬性（${A.why}）越高學得越快，再加上當天的運氣。目前資質：${A.apt>=1.4?'上上':A.apt>=1.1?'上':A.apt>=.85?'中':'下'}（×${A.apt.toFixed(2)}）。`,X+64,ry+60,PW-128,17,'#f3e6c8');}
  txt(o.mid?`拜師修行：經驗加倍（謝禮已含於費用）`:'獨自修行：可隨時進行',X+64,ry+142,17,o.mid?'#ffd27a':'#c8b8a0');
  const cy=Y+PH-150;txt(`花費　金 ${c.gold} 文　・　${c.days} 日`,X+PW/2,cy,22,G.gold>=c.gold?'#ffe7b0':'#ff8a7a','center',900);
  if(G.gold<c.gold)txt('盤纏不足',X+PW/2,cy+30,17,'#ff8a7a','center');
  button('tksktrgo',X+PW/2-250,Y+PH-90,240,60,'開始修行',()=>tkSkStart(o),{size:24,sel:G.gold>=c.gold,disabled:G.gold<c.gold});
  button('tksktrbk',X+PW/2+10,Y+PH-90,240,60,'返回',()=>{G.overlay=o.back||null;SFX.sel();},{size:22});
  if(pressed.back)G.overlay=o.back||null;return;}
 if(o.st==='play'){const TX=TK_TR.x,TY=TK_TR.y,TW=TK_TR.w;
  txt(`第 ${Math.min(3,o.res.length+(o.fb?0:1))} / 3 回合`,X+40,Y+44,22,'#ffe7b0','left',900);txt(o.paid?`已付 ${o.paid.gold} 文・${o.paid.days} 日`:'',X+PW-40,Y+44,17,'#c8b8a0','right');
  for(let i=0;i<3;i++){const r=o.res[i];const lx=X+PW/2-110+i*110,ly=Y+372;rr(ctx,lx-34,ly-40,68,80,16);ctx.fillStyle=r==null?'rgba(30,22,40,.9)':r===2?'rgba(240,180,76,.35)':r===1?'rgba(200,120,50,.28)':'rgba(60,60,70,.5)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.6)';ctx.lineWidth=2;ctx.stroke();
   if(r==null)tkSkFlame(lx,ly,10,.25);else if(r)tkSkFlame(lx,ly-6,r===2?15:11,1);txt(r==null?'':r===2?'極':r===1?'良':'失',lx,ly+28,18,r===2?'#ffe7b0':r===1?'#ffc890':'#aaa','center',900);}
  // 軌道
  rr(ctx,TX-20,TY-46,TW+40,92,20);ctx.fillStyle='rgba(12,8,16,.75)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.4)';ctx.lineWidth=2;ctx.stroke();
  const wg=ctx.createLinearGradient(0,TY-12,0,TY+12);wg.addColorStop(0,'#6a4426');wg.addColorStop(.5,'#3d2614');wg.addColorStop(1,'#24160c');rr(ctx,TX,TY-12,TW,24,12);ctx.fillStyle=wg;ctx.fill();
  const zg=ctx.createLinearGradient(TX+o.zx-o.zw/2,0,TX+o.zx+o.zw/2,0);zg.addColorStop(0,'rgba(240,180,76,.15)');zg.addColorStop(.5,'rgba(255,215,120,.85)');zg.addColorStop(1,'rgba(240,180,76,.15)');ctx.fillStyle=zg;ctx.fillRect(TX+o.zx-o.zw/2,TY-22,o.zw,44);
  ctx.fillStyle='rgba(255,250,220,.9)';ctx.fillRect(TX+o.zx-o.zw*.18,TY-22,o.zw*.36,3);ctx.fillRect(TX+o.zx-o.zw*.18,TY+19,o.zw*.36,3);
  for(let i=1;i<10;i++){ctx.fillStyle='rgba(243,230,200,.25)';ctx.fillRect(TX+TW*i/10-1,TY+14,2,8);}
  const nx=o.fb?o.fb.x:tkSkNeedle(o);ctx.fillStyle='rgba(255,230,170,.9)';ctx.fillRect(TX+nx-1.5,TY-30,3,60);tkSkFlame(TX+nx,TY-38,14,1);
  if(o.fb){const r=o.fb.r,k=Math.min(1,(G.t-o.fb.t)/.25);otxt(r===2?'極！':r===1?'良':'失',X+PW/2,TY+88,40+k*8,r===2?'#ffe7b0':r===1?'#ffc890':'#b8b0c0','#1a1020',6);
   if(G.t-o.fb.t>.85){if(o.res.length>=3)tkSkFinish(o);else tkSkNewRound(o);}}
  else{txt('火焰進入金色區時出手！',X+PW/2,TY+88,19,'#f3e6c8','center');const ready=G.t-o.t0>.35;
   button('tksktrhit',X+PW/2-130,Y+PH-96,260,68,'出手',()=>{if(G.t-o.t0>.35)tkSkStrike(o);},{size:28,sel:true});
   txt('Enter／空白鍵 也可出手',X+PW/2,Y+PH-14,16,'#c8b8a0','center');if(pressed.ok&&ready)tkSkStrike(o);}
  return;}
 if(o.st==='result'){const n2=o.res.filter(r=>r===2).length,n1=o.res.filter(r=>r===1).length;
  otxt(o.up?'技藝精進！':'修行完成',X+PW/2,Y+56,40,o.up?'#ffe7b0':'#f3e6c8','#1a1020',6);
  for(let i=0;i<3;i++){const r=o.res[i];const lx=X+PW/2-110+i*110,ly=Y+196;if(r)tkSkFlame(lx,ly,r===2?16:12);else tkSkFlame(lx,ly,8,.3);txt(r===2?'極':r===1?'良':'失',lx,ly+34,18,'#f3e6c8','center',900);}
  txt(o.apt?`資質 ×${o.apt.apt.toFixed(2)}（${o.apt.why}）　運氣 ×${o.roll.toFixed(2)}`:`極 ${n2}　良 ${n1}　失 ${3-n1-n2}`,X+PW/2,Y+266,19,'#f0c878','center');
  txt(`獲得經驗 +${o.gain}${o.mid?'（師父指點 ×2）':''}`,X+PW/2,Y+308,26,'#ffe7b0','center',900);
  txt(o.up?`Lv ${o.lv0} → Lv ${lv}`:`Lv ${lv}`,X+PW/2,Y+352,30,o.up?'#9fd8a8':'#f3e6c8','center',900);
  tkBar(X+150,Y+384,PW-300,20,lv>=TK_SK_MAX?1:e.exp,lv>=TK_SK_MAX?1:tkSkNeed(lv),'#f0b44c',lv>=TK_SK_MAX?'已臻化境':`經驗 ${Math.round(e.exp)} / ${tkSkNeed(lv)}`);
  const p=tkSkPath();if(p)txt(`志向「${p.name}」：${p.title}${p.next?'　下一步：'+p.next.n:'　（已達頂點）'}`,X+PW/2,Y+432,18,'#c8b8a0','center');
  const again=lv<TK_SK_MAX;button('tksktrag',X+PW/2-250,Y+PH-90,240,60,'再修行一次',()=>{if(o.mid&&!tkSkMasterOk(o.mid).ok){toast('師父今日不再指點');return;}o.st='intro';SFX.sel();},{size:22,disabled:!again});
  button('tksktrok',X+PW/2+10,Y+PH-90,240,60,'完成',()=>{G.overlay=o.back||null;SFX.ok();},{size:24,sel:true});
  if(pressed.back)G.overlay=o.back||null;}};
// ---- 立志錄分頁 ----
function tkSkDrawRank(x,y,w){const ri=rankIdx(),R=RANKS,cur=R[ri],nx=R[ri+1];const f=G.fame||0;
 txt('身分',x,y,16,'#c8b8a0');txt(cur[1],x+44,y,22,'#ffe7b0','left',900);
 if(nx){tkBar(x+120,y-8,w-120,16,f-cur[0],nx[0]-cur[0],'#c8323c');txt(`名聲 ${f} / ${nx[0]} → ${nx[1]}`,x+120,y+20,16,'#f0c878');}else txt(`名聲 ${f}（已至最高身分）`,x+120,y,16,'#f0c878');}
function tkSkDrawList(r){const sel=tkSkDef(TK_SK_UI.sel)||TK_SKILLS[0];const cy=r.y+56,ch=r.h-56,cw=232,gap=12;
 TK_SK_GROUPS.forEach((g,gi)=>{const cx=r.x+gi*(cw+gap);const L=TK_SKILLS.filter(s=>s.g===g.id);
  tkPanel(cx,cy,cw,ch,null);rr(ctx,cx+8,cy+8,cw-16,56,10);ctx.fillStyle=g.col+'55';ctx.fill();
  txt(g.n,cx+20,cy+26,21,'#ffe7b0','left',900);txt(g.sub,cx+20,cy+50,16,'#e0cfa8');
  const tot=L.reduce((a,s)=>a+tkSkLv(s.id),0);txt(`合計 ${tot}`,cx+cw-20,cy+32,16,'#f0c878','right',800);
  L.forEach((s,i)=>{const y=cy+72+i*67,e=G.tk.sk[s.id],on=s.id===sel.id;
   if(on){rr(ctx,cx+8,y,cw-16,62,10);ctx.fillStyle='rgba(240,180,76,.2)';ctx.fill();ctx.strokeStyle='#f0b44c';ctx.lineWidth=2;ctx.stroke();}
   tkSkSeal(s.n[0],cx+34,y+24,17,g.col);txt(s.n,cx+60,y+22,19,on?'#fff3d0':'#f3e6c8','left',900);txt(`Lv ${e.lv}`,cx+cw-22,y+22,18,e.lv>=TK_SK_MAX?'#9fd8a8':'#f0b44c','right',900);
   for(let k=0;k<TK_SK_MAX;k++){rr(ctx,cx+60+k*15,y+38,12,8,3);ctx.fillStyle=k<e.lv?g.col:'rgba(255,255,255,.12)';ctx.fill();}
   const fx=e.lv>=TK_SK_MAX?1:e.exp/tkSkNeed(e.lv);ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(cx+60,y+50,148,3);ctx.fillStyle='#f0b44c';ctx.fillRect(cx+60,y+50,148*Math.min(1,fx),3);
   zone('tkskrow_'+s.id,cx+8,y,cw-16,62,()=>{TK_SK_UI.sel=s.id;SFX.sel();});});
  if(L.length<6){const y0=cy+72+L.length*67+12;ctx.fillStyle='rgba(240,180,76,.25)';ctx.fillRect(cx+20,y0,cw-40,1);
   const lg=G.tk.skLog||{};txt('修行紀錄',cx+20,y0+26,18,'#f0b44c','left',900);txt(`修行次數　${lg.n||0} 次`,cx+20,y0+56,16,'#e0cfa8');
   const best=[...TK_SKILLS].sort((a,b)=>tkSkLv(b.id)-tkSkLv(a.id))[0];txt(`最高技藝　${best.n} Lv ${tkSkLv(best.id)}`,cx+20,y0+82,16,'#e0cfa8');
   const all=TK_SKILLS.reduce((a,s)=>a+tkSkLv(s.id),0);txt(`技藝總和　${all} / ${TK_SKILLS.length*TK_SK_MAX}`,cx+20,y0+108,16,'#e0cfa8');
   tkSkWrap('每月會依「志向」自然累積少許主技藝經驗。',cx+20,y0+140,cw-40,16,'#a898b8');}});
 // 右：選中技藝詳情
 const dx=r.x+3*(cw+gap),dw=r.x+r.w-dx,d=sel,e=G.tk.sk[d.id],g=tkSkGrp(d.g);tkPanel(dx,cy,dw,ch,null);
 tkSkSeal(d.n[0],dx+42,cy+42,24,g.col);txt(d.n,dx+76,cy+34,26,'#ffe7b0','left',900);txt(g.n,dx+76,cy+60,16,'#c8b8a0');txt(`Lv ${e.lv}`,dx+dw-20,cy+42,26,'#f0b44c','right',900);
 tkBar(dx+18,cy+80,dw-36,18,e.lv>=TK_SK_MAX?1:e.exp,e.lv>=TK_SK_MAX?1:tkSkNeed(e.lv),'#f0b44c',e.lv>=TK_SK_MAX?'已臻化境':`${Math.round(e.exp)} / ${tkSkNeed(e.lv)}`);
 let yy=tkSkWrap(d.d,dx+18,cy+124,dw-40,16,'#f3e6c8',1.4);fitTxt(tkSkBonusTxt(d),dx+18,yy+2,dw-36,16,'#9fd8a8');
 yy+=30;ctx.fillStyle='rgba(240,180,76,.3)';ctx.fillRect(dx+18,yy,dw-36,1);txt('師父',dx+18,yy+22,18,'#f0b44c','left',900);
 const ms=(TK_SK_MASTERS[d.id]||[]).map(tkPerson).filter(Boolean).slice(0,2);const maxed=e.lv>=TK_SK_MAX;
 ms.forEach((p,i)=>{const my=yy+40+i*92;tkPortrait(p.art,dx+18,my,62,82,null);txt(p.n,dx+92,my+18,18,'#ffe7b0','left',900);txt(`${p.w}・${p.at}`,dx+92,my+42,16,'#c8b8a0');
  const ok=tkSkMasterOk(p.id);txt(ok.ok?'願意指點':ok.why,dx+92,my+66,16,ok.ok?'#9fd8a8':'#ff9a8a');
  button('tksktm'+i,dx+dw-94,my+20,76,46,'拜師',()=>tkTrainOpen(d.id,p.id),{size:18,disabled:!ok.ok||maxed});});
 const c=tkSkCost(d.id,false);const by=cy+ch-74;txt(`獨自修行：金 ${c.gold} 文・${c.days} 日`,dx+dw/2,by-14,16,'#e0cfa8','center');
 button('tksktself',dx+18,by,dw-36,56,maxed?'已臻化境':'獨自修行',()=>tkTrainOpen(d.id),{size:22,sel:!maxed,disabled:maxed});}
function tkSkDrawPaths(r){const cy=r.y+56,cw=(r.w-36)/4,ch=(r.h-56-12)/2;
 TK_PATHS.forEach((p,i)=>{const cx=r.x+(i%4)*(cw+12),y=cy+Math.floor(i/4)*(ch+12),me=G.tk.path===p.id,n=tkSkPathStage(p);
  tkPanel(cx,y,cw,ch,null,me?{border:'#fff3d0',bg:'rgba(52,34,22,.95)'}:{});
  txt(p.n,cx+18,y+28,24,me?'#fff3d0':'#ffe7b0','left',900);
  for(let k=0;k<3;k++)tkSkFlame(cx+cw-70+k*24,y+30,k<n?8:5,k<n?1:.25);
  fitTxt(n?`現在：${p.steps[n-1].n}`:'現在：未入門',cx+18,y+56,cw-36,17,n?'#9fd8a8':'#c8b8a0');
  tkSkWrap(p.d,cx+18,y+82,cw-40,16,'#e0cfa8',1.35);
  const nx=p.steps[n];const ry=y+134;
  if(nx){txt(`下一步：${nx.n}`,cx+18,ry,17,'#f0b44c','left',900);Object.keys(nx.r).forEach((k,j)=>{const have=tkSkill(k),need=nx.r[k],ok=have>=need;txt((ok?'✓ ':'・ ')+k,cx+26,ry+24+j*21,16,ok?'#9fd8a8':'#f3e6c8');txt(`${have} / ${need}`,cx+cw-26,ry+24+j*21,16,ok?'#9fd8a8':'#ff9a8a','right',800);});}
  else txt('已登峰造極',cx+18,ry,18,'#9fd8a8','left',900);
  button('tkskpath'+i,cx+18,y+ch-54,cw-36,44,me?'目前志向':'立為志向',()=>{G.tk.path=p.id;SFX.ok();toast(`立下志向：${p.n}`);},{size:18,sel:me});});}
tkReg({id:'skills',tab:'技藝',icon:'📜',bg:'dojo',
 init(){tkSkData();},
 load(){tkSkData();},
 month(){tkSkData();const p=TK_PATHS.find(x=>x.id===G.tk.path);if(p)tkSkillGain(p.main,6);},
 draw(o,r){tkSkData();const sub=['技藝一覽','人生路線'];sub.forEach((s,i)=>button('tkskv'+i,r.x+i*162,r.y,150,44,s,()=>{TK_SK_UI.view=i;SFX.sel();},{size:19,sel:TK_SK_UI.view===i}));
  tkSkDrawRank(r.x+340,r.y+16,330);const pi=tkSkPath();txt('志向',r.x+r.w-250,r.y+16,16,'#c8b8a0');fitTxt(pi?`${pi.name}・${pi.title}`:'未定',r.x+r.w-206,r.y+16,206,20,'#ffe7b0','left',900);
  if(TK_SK_UI.view===1)tkSkDrawPaths(r);else tkSkDrawList(r);}});
