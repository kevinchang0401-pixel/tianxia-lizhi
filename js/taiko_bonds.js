// ===== 立志錄・人際（taiko_bonds）=====
// 好感 0~100、會面畫面、贈禮宴請切磋、求教、結義、求親與家族。資料：G.tk.bd、G.tk.fam
const TKREL_STAGE=[[0,'陌生','#a89cb8'],[20,'相識','#8fc6e8'],[40,'知交','#7fd39a'],[60,'摯友','#f0b44c'],[80,'生死之交','#ff7a6a']];
const TKREL_GIFTS=[['酒',60],['藥草',60],['香',80],['兵書',120],['古書',120],['琴',140],['茶器',150],['玉鋼',160],['南蠻物',180],['名劍',200],['名槍',200],['名馬',220]];
const TKREL_FEAST=300,TKREL_SWORN_MAX=3,TKREL_KIDS_MAX=3;
// 所長 → 台詞群組、背景、求教技藝
const TKREL_GRP={武:'武',劍:'武',謀:'謀',符:'謀',霸:'霸',仁:'仁',商:'商',茶:'茶',巫:'巫',藥:'巫',海:'海',匠:'匠',影:'影'};
const TKREL_BG={武:'dlg_village',謀:'dlg_hall',霸:'dlg_hall',仁:'dlg_hall',商:'dlg_tea',茶:'dlg_tea',巫:'dlg_temple',海:'dlg_port',匠:'dlg_village',影:'dlg_temple'};
const TKREL_SKILLPREF={武:['劍術','槍術'],謀:['兵法'],霸:['兵法'],仁:['交涉','禮法'],商:['算術','交涉'],茶:['茶道','禮法'],巫:['除魔','醫術'],海:['航海'],匠:['鍛冶'],影:['忍術']};
// 台詞：[陌生, 相識, 知交, 摯友, 生死之交, 結義後]
const TKREL_LINES={
 武:['想結交我？先讓我看看你握刀的手穩不穩。','你的架勢比上回紮實了，看來沒有偷懶。','與你過招，總讓我想起初學武藝時的那股熱血。','戰場上若要託付背後，我第一個想到的就是你。','此身此刀，與你同進同退。要動你，先問過我。','刀可以鈍，誓言不會。有事只管開口。'],
 謀:['初次見面。閣下的來意，我大概猜到七八分了。','天下如棋，你算是一枚有趣的棋子——別介意，這是誇獎。','這局勢你怎麼看？我想聽一個不是出自兵書的答案。','有些話我只說給懂的人聽。你，是其中之一。','謀略能算盡天下，卻算不到一個知己。幸好遇見了你。','若遇難局，帶著問題來找我。一壺茶的工夫，總能解開一半。'],
 霸:['無名之輩也敢登門？……好，這份膽量我收下了。','你的名字，我開始記得了。別讓我失望。','想要天下的人很多，敢伸手的人很少。你是哪一種？','我身邊不缺奉承的人，缺的是敢說真話的你。','這天下若真有我能信的人，大概只有你一個。','既已立誓，我的旗幟所到之處，便有你的位置。'],
 仁:['遠道而來辛苦了，先喝口熱茶，慢慢說。','上次聽你說起家鄉的事，我一直記著。','百姓過得好不好，看他們的笑容就知道。你也這麼想吧？','能與你同桌而食，是這亂世裡難得的福氣。','不求同年同月生，但願此心長相照。','無論身在何處，這裡永遠有你的一席之地。'],
 商:['哎呀稀客！要談生意還是交朋友？兩樣都行！','你這人有意思。來，嚐嚐這城下最好吃的糰子。','做買賣靠算盤，做人靠交情。咱們這交情算是有了。','我從草鞋一路走到今天，最懂得珍惜你這樣的朋友。','說什麼謝！你的事就是我的事，包在我身上。','哪天手頭緊了儘管說，我的錢袋有你一半。'],
 茶:['請坐。先別說話，聽聽水沸的聲音。','茶味淡了，是心不靜。今日的你，倒是靜了些。','一期一會。每一次相見，都只有這一次。','這只茶碗並不名貴，但我只拿來招待你。','茶室很小，小到只容得下真心。你一直都在這裡。','累了就來喝一碗茶。這扇門，永遠為你留著。'],
 巫:['燈火搖了一下……是你帶來的風。坐吧，旅人。','你身上的妖氣淡了些，看來有好好照顧自己。','我替你求過籤了。結果嘛……是秘密。','每晚點燈的時候，也會順便替你祈個願。','若你迷了路，就看燈火的方向。我會一直守著。','這枚護符帶在身上，別弄丟了。它記得回家的路。'],
 海:['陸上來的？腳步虛得很，上了船可別吐啊。','風向變了，你也跟著變了。是好事。','海上的規矩很簡單：同一條船上的，就是自家人。','下回出海，船頭的位置留給你。','就算船翻了，我也會把你從浪裡撈回來。','哪片海起了風浪，捎個信來，船隊立刻就到。'],
 匠:['沒事別擋著爐口。有事？等我把這把打完。','你那把刀的刃口崩了吧？拿來，我瞧瞧。','鐵不騙人，人會。不過你嘛……還算是塊好鐵。','這塊玉鋼我存了十年，等的就是值得的人。','我打過的刀裡，有一把是只為你打的。','刀鈍了就回來，爐火給你留著。'],
 影:['……你看得見我？有意思。','我在暗處看了你三天。還不錯。','影子不會說謊。你的影子，很乾淨。','只有在你面前，我才願意站到光裡來。','無論你走到哪裡，我都是你的影子。','若有人在暗處算計你，那人活不過今夜。']};
const TKREL_SPOUSE=['回來啦？今晚的燈，是為你點的。','路上辛苦了。先歇一歇，其餘的明天再說。','家裡一切都好，別掛心。','院子裡的花開了，等你一起看。','不管走多遠，記得這裡有人等你。','你一笑，這屋子就亮了。'];
const TKREL_R={
 like:['這……正是我一直想要的！你怎麼會知道？','好眼光！此物我會好好珍藏。','你真懂我。這份心意，我記下了。'],
 gift:['多謝厚意，心領了。','禮輕情重，收下了。','你太客氣了，下次人來就好。'],
 feast:['酒菜都好，更好的是同桌的人。','今夜盡興！改日換我作東。','好久沒有這樣痛快地喝一場了。'],
 win:['好！這一下，連我都沒看清。','輸給你，我心服口服。','你的刀，已經有自己的魂了。'],
 lose:['還差得遠。不過，眼神不錯。','再練三年，或許能接我十招。','別灰心。敗了還敢再來的人，才會變強。']};
const TKREL_KIDN=['小燈','晴','遙','凜','楓','澄','朔','蓮','雪音','結','渚','陽向','千尋','一華','真白','燈里','穗','光'];
// ---- 資料 ----
function tkRelData(){const t=tkInit();if(!t.bd||typeof t.bd!=='object')t.bd={};if(!t.fam||typeof t.fam!=='object')t.fam={spouse:null,kids:[]};if(!Array.isArray(t.fam.kids))t.fam.kids=[];return t;}
function tkRelE(id){const t=tkRelData();let e=t.bd[id];if(!e||typeof e!=='object')e=t.bd[id]={v:0,met:0,last:-99,c:-9,g:-9,f:-9,s:-9,sworn:0,wed:0};if(typeof e.v!=='number'||isNaN(e.v))e.v=0;return e;}
function tkRelStage(v){let s=0;for(let i=0;i<TKREL_STAGE.length;i++)if(v>=TKREL_STAGE[i][0])s=i;return s;}
function tkRelGrp(p){return TKREL_GRP[p&&p.tag]||'仁';}
function tkBond(id){try{const t=tkRelData();const e=t.bd[id];return e?Math.max(0,Math.min(100,e.v|0)):0;}catch(e){return 0;}}
function tkBondAdd(id,n){try{if(!tkPerson(id))return 0;const e=tkRelE(id),s0=tkRelStage(e.v);e.v=Math.max(0,Math.min(100,Math.round(e.v+(+n||0))));const s1=tkRelStage(e.v);
  if(s1>s0&&e.met){const p=tkPerson(id);tkRelNote(`與 ${p.n} 的關係進展為「${TKREL_STAGE[s1][1]}」`);}return e.v;}catch(err){console.error('TKREL add '+err.message);return 0;}}
function tkRelSwornN(){const t=tkRelData();return Object.keys(t.bd).filter(k=>t.bd[k]&&t.bd[k].sworn&&tkPerson(k)).length;}
function tkRelMeetFirst(id){const e=tkRelE(id),p=tkPerson(id);if(e.met)return false;e.met=1;e.last=tkMonth();if(e.v<5)e.v=5+Math.min(10,Math.floor((G.fame||0)/200));try{if(typeof logAdd==='function')logAdd([`結識了 ${p.n}（${p.w}）`]);}catch(_){}return true;}
function tkMeetOpen(id){try{const p=tkPerson(id);if(!p)return;const e=tkRelE(id);const first=tkRelMeetFirst(id);e.last=tkMonth();
  G.overlay={type:'tkmeet',id,back:G.overlay,first,say:null,nar:null,fx:null};SFX.ok();if(first)tkRelNote(`結識了 ${p.n}`);}catch(err){console.error('TKREL open '+err.message);}}
function tkRelLine(p,e){const fam=tkRelData().fam;if(fam.spouse===p.id)return tkPick(TKREL_SPOUSE);const L=TKREL_LINES[tkRelGrp(p)];if(e.sworn)return L[5];return L[tkRelStage(e.v)];}
function tkRelSkillFor(p){try{if(typeof TK_SK_MASTERS!=='undefined'&&typeof TK_SKILLS!=='undefined'){const k=Object.keys(TK_SK_MASTERS).find(k=>(TK_SK_MASTERS[k]||[]).includes(p.id));const d=k&&TK_SKILLS.find(s=>s.id===k);if(d)return d.n;}}catch(_){}const pref=TKREL_SKILLPREF[tkRelGrp(p)]||['劍術'];let names=[];try{if(typeof TK_SKILLS!=='undefined'&&TK_SKILLS){const arr=Array.isArray(TK_SKILLS)?TK_SKILLS:Object.keys(TK_SKILLS).map(k=>Object.assign({n:k},TK_SKILLS[k]));names=arr.map(s=>typeof s==='string'?s:(s.n||s.name||s.id)).filter(Boolean);}}catch(_){}
 if(!names.length)return pref[0];return pref.find(n=>names.includes(n))||names[0];}
function tkRelNote(s){const o=G.overlay;if(o&&o.type==='tkmeet'){o.note={s,t:G.t};}else{try{toast(s,2200);}catch(_){}}}
function tkRelGain(o,id,n){const v0=tkBond(id);const v1=tkBondAdd(id,n);o.fx={n:v1-v0,t:G.t};}
// ---- 會面的行動 ----
function tkRelAct(o,act){const p=tkPerson(o.id),e=tkRelE(o.id),m=tkMonth(),fam=tkRelData().fam;const no=s=>{SFX.no();tkRelNote(s);};
 o.confirm=o.confirm===act?o.confirm:null;if(act!=='back'&&act!=='gift'&&act!=='learn')o.nar=null;
 if(act==='chat'){if(e.c===m)return no('這個月已經閒談過了');e.c=m;const L=TKREL_LINES[tkRelGrp(p)];o.say=fam.spouse===p.id?tkPick(TKREL_SPOUSE):L[tkRnd(0,tkRelStage(e.v))];tkRelGain(o,o.id,tkRnd(1,3));SFX.sel();return;}
 if(act==='gift'){if(e.g===m)return no('這個月已經送過禮了');o.mode='gift';SFX.sel();return;}
 if(act==='feast'){if(e.f===m)return no('這個月已經宴請過了');if(G.gold<TKREL_FEAST)return no(`宴請需要 ${TKREL_FEAST} 文`);G.gold-=TKREL_FEAST;e.f=m;o.say=tkPick(TKREL_R.feast);tkRelGain(o,o.id,tkRnd(5,8)+(p.gift==='酒'?2:0));try{SFX.coin();}catch(_){SFX.ok();}return;}
 if(act==='spar'){if(e.s===m)return no('這個月已經切磋過了');const L=tkLead();if(!L)return no('沒有可以出手的隊員');e.s=m;
  const sk=typeof tkSkill==='function'?(+tkSkill('劍術')||0):0;const me=Math.min(13,1+(L.lv||1)*.4)+sk*.4+tkRnd(0,6),them=(p.pow||5)+tkRnd(0,6);const win=me>=them;
  o.nar=`${L.name} 與 ${p.n} 交手數合——${win?'勝！':'敗。'}`;o.say=tkPick(win?TKREL_R.win:TKREL_R.lose);tkRelGain(o,o.id,win?tkRnd(3,5)+(tkRelGrp(p)==='武'?1:0):1);
  if(typeof tkSkillGain==='function'){try{tkSkillGain('劍術',win?30+(p.pow||5)*3:15);}catch(err){console.error('TKREL skill '+err.message);}}
  o.flash={t:G.t,win};try{win?SFX.crit():SFX.hit();}catch(_){}return;}
 if(act==='learn'){if(typeof tkTrainOpen!=='function')return no('修行之道尚未開放');if(e.v<30)return no('好感達 30 才肯指點你');const sk=tkRelSkillFor(p);SFX.ok();try{tkTrainOpen(sk,p.id);}catch(err){console.error('TKREL train '+err.message);}return;}
 if(act==='sworn'){if(e.sworn)return no('你們早已結為異姓手足');if(fam.spouse===p.id)return no('已是伴侶，不必再結義');if(e.v<80)return no('好感達 80（生死之交）才能結義');if(tkRelSwornN()>=TKREL_SWORN_MAX)return no(`結義之人最多 ${TKREL_SWORN_MAX} 位`);
  if(o.confirm!=='sworn'){o.confirm='sworn';SFX.sel();tkRelNote('再按一次，焚香立誓');return;}o.confirm=null;e.sworn=1;e.swM=m;o.nar='焚香為盟，對天三拜。';o.say=TKREL_LINES[tkRelGrp(p)][5];
  try{addFame(30);}catch(_){}try{logAdd([`與 ${p.n} 義結金蘭`]);}catch(_){}SFX.lvl();tkRelNote(`與 ${p.n} 義結金蘭！`);return;}
 if(act==='wed'){if(!p.mar)return no('這位人物無意成家');if(fam.spouse===p.id)return no('你們已是伴侶');if(fam.spouse)return no('你已有伴侶');if(e.v<90)return no('好感達 90 才能求親');
  if(o.confirm!=='wed'){o.confirm='wed';SFX.sel();tkRelNote('再按一次，正式求親');return;}o.confirm=null;e.wed=1;fam.spouse=p.id;fam.wedM=m;fam.lastBirth=m;
  try{addFame(50);}catch(_){}try{logAdd([`與 ${p.n} 結為連理`]);}catch(_){}G.overlay={type:'tkwed',id:p.id,t0:G.t,back:o};SFX.lvl();return;}
 if(act==='back'){G.overlay=o.back||null;SFX.sel();}}
function tkRelGive(o,gi){const p=tkPerson(o.id),e=tkRelE(o.id),m=tkMonth(),[gn,gp]=TKREL_GIFTS[gi];if(G.gold<gp){SFX.no();tkRelNote('文錢不足');return;}
 G.gold-=gp;e.g=m;o.mode=null;o.nar=`送上「${gn}」`;const like=p.gift===gn;let n=2+Math.round(gp/60);if(like){n*=2;e.knowGift=1;}o.say=tkPick(like?TKREL_R.like:TKREL_R.gift);tkRelGain(o,o.id,n);try{SFX.coin();}catch(_){SFX.ok();}}
// ---- 小繪圖工具 ----
function tkRelChip(s,x,y,col,bg){ctx.font=`900 16px ${FONT}`;const w=ctx.measureText(s).width+20;rr(ctx,x,y,w,28,14);ctx.fillStyle=bg||'rgba(0,0,0,.55)';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.stroke();txt(s,x+w/2,y+15,16,col,'center',900);return w;}
function tkRelMeter(x,y,w,h,v,showPips){const s=tkRelStage(v),col=TKREL_STAGE[s][2];rr(ctx,x,y,w,h,h/2);ctx.fillStyle='rgba(0,0,0,.5)';ctx.fill();
 const f=Math.max(0,Math.min(1,v/100));if(f>0){ctx.save();rr(ctx,x,y,Math.max(h,w*f),h,h/2);const g=ctx.createLinearGradient(x,0,x+w,0);g.addColorStop(0,'#8a5a2a');g.addColorStop(1,col);ctx.fillStyle=g;ctx.fill();ctx.restore();}
 rr(ctx,x,y,w,h,h/2);ctx.strokeStyle='rgba(240,180,76,.5)';ctx.lineWidth=1;ctx.stroke();
 if(showPips){for(let i=1;i<TKREL_STAGE.length;i++){const px=x+w*TKREL_STAGE[i][0]/100;ctx.fillStyle='rgba(255,240,200,.55)';ctx.fillRect(px-1,y-3,2,h+6);}}}
// ---- 會面畫面 ----
TK.ov=TK.ov||{};
function tkRelDrawMeet(o){const p=tkPerson(o.id);if(!p){G.overlay=o.back||null;return;}const e=tkRelE(o.id),fam=tkRelData().fam,m=tkMonth(),grp=tkRelGrp(p),st=tkRelStage(e.v);
 tkBackdrop(TKREL_BG[grp]||'dlg_hall',.5);
 // 立繪＋光暈
 const px=70,py=118,pw=360,ph=520;const gl=ctx.createRadialGradient(px+pw/2,py+ph*.4,40,px+pw/2,py+ph*.4,380);gl.addColorStop(0,'rgba(240,180,76,.28)');gl.addColorStop(1,'rgba(240,180,76,0)');ctx.fillStyle=gl;ctx.fillRect(0,0,W*.5,H);
 tkPortrait(p.art,px,py,pw,ph,null,{fy:.12});
 if(fam.spouse===p.id)tkRelChip('❀ 伴侶',px+14,py+14,'#ffd6a0','rgba(120,40,30,.85)');else if(e.sworn)tkRelChip('義結金蘭',px+14,py+14,'#ffb0a0','rgba(110,20,24,.85)');
 if(o.flash&&G.t-o.flash.t<.5){ctx.fillStyle=`rgba(255,240,210,${.5-(G.t-o.flash.t)})`;ctx.fillRect(px,py,pw,ph);}
 otxt('人際・會面',60,52,30,'#ffe7b0','#1a1020',6,'left');const ym=tkYearMon();txt(`第 ${ym.y} 年 ${ym.m} 月　文錢 ${G.gold}`,W-40,52,18,'#f0c878','right');
 // 右側卷軸
 const X=466,Y=96,PW=774,PH=574;tkPanel(X,Y,PW,PH,null);
 otxt(p.n,X+40,Y+50,40,'#ffe7b0','#1a1020',6,'left');ctx.font=`900 40px ${FONT}`;let cx=X+52+ctx.measureText(p.n).width;
 cx+=tkRelChip(p.w,cx,Y+36,'#f0c878')+8;cx+=tkRelChip('所長・'+p.tag,cx,Y+36,'#c8e8ff')+8;if(p.mar&&fam.spouse!==p.id)tkRelChip('♡ 可成親',cx,Y+36,'#ffb8c8');
 const knowG=e.knowGift||e.v>=20;txt(`居 ${p.at}　武 ${p.pow}　智 ${p.wis}　喜好 ${knowG?p.gift:'？？'}${knowG?'':'（相識後得知）'}`,X+42,Y+100,18,'#e6d6b8');
 // 好感
 txt('好感',X+42,Y+146,20,'#ffe7b0','left',900);const bx=X+100,bw=470;tkRelMeter(bx,Y+134,bw,24,e.v,true);txt(`${e.v} / 100`,bx+bw/2,Y+147,16,'#fff','center',900);
 otxt(TKREL_STAGE[st][1],bx+bw+24,Y+146,26,TKREL_STAGE[st][2],'#1a1020',5,'left');
 for(let i=0;i<TKREL_STAGE.length;i++){const sx=bx+bw*TKREL_STAGE[i][0]/100+(i?0:2);txt(TKREL_STAGE[i][1],sx,Y+178,16,i<=st?TKREL_STAGE[i][2]:'rgba(243,230,200,.35)',i?'center':'left');}
 if(o.fx&&G.t-o.fx.t<1.6){const k=(G.t-o.fx.t)/1.6;ctx.globalAlpha=1-k;otxt((o.fx.n>=0?'+':'')+o.fx.n,bx+bw*Math.min(1,e.v/100),Y+120-k*34,26,o.fx.n>0?'#ffe678':'#c8c0d0','#1a1020',5,'center');ctx.globalAlpha=1;}
 // 對話框
 const dx=X+34,dy=Y+204,dw=PW-68,dh=142;rr(ctx,dx,dy,dw,dh,12);ctx.fillStyle='rgba(8,6,12,.72)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.35)';ctx.lineWidth=1.5;ctx.stroke();
 tkRelChip(p.n,dx+16,dy-12,'#ffe7b0','#2a1a10');
 if(!o.say){o.say=o.first?TKREL_LINES[grp][0]:tkRelLine(p,e);if(o.first)o.nar='初次相見。';}let ty=dy+36;if(o.nar){txt('— '+o.nar,dx+24,ty,17,'#f0c878','left',800);ty+=30;}tkWrap('「'+o.say+'」',dx+24,ty,dw-48,20,'#f3e6c8',1.45);
 // 行動
 const isSp=fam.spouse===p.id,skN=tkRelSkillFor(p);
 const acts=[
  ['chat','閒談',e.c===m?'本月已談':'好感 小幅提升',e.c!==m],
  ['gift','贈禮',e.g===m?'本月已贈':'60～220 文',e.g!==m],
  ['feast','宴請',e.f===m?'本月已宴':`${TKREL_FEAST} 文`,e.f!==m&&G.gold>=TKREL_FEAST],
  ['spar','切磋',e.s===m?'本月已切磋':'武藝較量',e.s!==m],
  ['learn','求教',typeof tkTrainOpen!=='function'?'尚未開放':e.v<30?'好感 30 解鎖':'學習 '+skN,typeof tkTrainOpen==='function'&&e.v>=30],
  ['sworn',o.confirm==='sworn'?'確定結義？':'結義',e.sworn?'已結義':isSp?'伴侶不結義':e.v<80?'好感 80 解鎖':`${tkRelSwornN()}/${TKREL_SWORN_MAX} 人`,!e.sworn&&!isSp&&e.v>=80&&tkRelSwornN()<TKREL_SWORN_MAX],
  ['wed',o.confirm==='wed'?'確定求親？':'求親',!p.mar?'無意成家':isSp?'已是伴侶':fam.spouse?'已有伴侶':e.v<90?'好感 90 解鎖':'結為連理',p.mar&&!fam.spouse&&e.v>=90],
  ['back','返回','回到前頁',true]];
 const bw2=164,bh=66,gx=X+34,gy=Y+372;
 acts.forEach((a,i)=>{const bx2=gx+(i%4)*(bw2+14),by=gy+Math.floor(i/4)*(bh+14);const ok=a[3],cf=o.confirm===a[0];
  button('tkrla'+a[0],bx2,by,bw2,bh,'',()=>{if(o.mode)return;tkRelAct(o,a[0]);},{sel:cf,bg:ok?'rgba(44,28,30,.95)':'rgba(34,28,40,.8)',border:ok?'rgba(240,180,76,.75)':'rgba(255,255,255,.14)'});
  txt(a[1],bx2+bw2/2,by+24,21,cf?'#2a1a10':ok?'#ffe7b0':'rgba(243,230,200,.45)','center',900);fitTxt(a[2],bx2+bw2/2,by+49,bw2-16,16,cf?'#5a3a10':ok?'#d8c098':'rgba(243,230,200,.38)','center');});
 const hint=isSp?`成婚於第 ${Math.floor((fam.wedM||0)/12)+1} 年　子女 ${fam.kids.length}/${TKREL_KIDS_MAX}`:e.sworn?'結義之人每月可能捎來書信與資助':p.mar?'好感 90 以上可求親（伴侶只能有一位）':'好感 80 以上可結義（最多三位）';
 if(o.note&&G.t-o.note.t<2.6){const a=Math.min(1,(2.6-(G.t-o.note.t))*2);ctx.globalAlpha=a;rr(ctx,X+60,Y+PH-50,PW-120,38,19);ctx.fillStyle='rgba(60,30,16,.95)';ctx.fill();ctx.strokeStyle='#f0b44c';ctx.lineWidth=1.5;ctx.stroke();fitTxt(o.note.s,X+PW/2,Y+PH-30,PW-150,18,'#ffe7b0','center',900);ctx.globalAlpha=1;}else txt(hint,X+PW/2,Y+PH-30,16,'#c8b8a0','center');
 // 贈禮選單
 if(o.mode==='gift'){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(0,0,W,H);zone('tkrlgz',0,0,W,H,()=>{});const gx0=290,gy0=150,gw=700,gh=440;tkPanel(gx0,gy0,gw,gh,'挑選禮物');
  txt(`文錢 ${G.gold}　${knowG?'對方喜好：'+p.gift+'（效果加倍）':'對方的喜好尚不清楚'}`,gx0+gw/2,gy0+44,17,'#f0c878','center');
  TKREL_GIFTS.forEach((g,i)=>{const x=gx0+32+(i%4)*162,y=gy0+72+Math.floor(i/4)*84,fav=knowG&&g[0]===p.gift,can=G.gold>=g[1];
   button('tkrlg'+i,x,y,150,72,'',()=>tkRelGive(o,i),{sel:fav,bg:can?'rgba(44,28,30,.95)':'rgba(34,28,40,.8)'});
   txt((fav?'★ ':'')+g[0],x+75,y+26,21,fav?'#2a1a10':can?'#ffe7b0':'rgba(243,230,200,.45)','center',900);txt(g[1]+' 文',x+75,y+52,16,fav?'#5a3a10':can?'#d8c098':'rgba(243,230,200,.38)','center');});
  if(o.note&&G.t-o.note.t<2.6)txt(o.note.s,gx0+gw/2,gy0+gh-94,18,'#ff9a8a','center',900);
  button('tkrlgx',gx0+gw/2-90,gy0+gh-72,180,50,'取消',()=>{o.mode=null;SFX.sel();},{size:20});
  if(pressed.back)o.mode=null;return;}
 if(pressed.back){if(o.confirm)o.confirm=null;else G.overlay=o.back||null;}}
// ---- 婚禮 ----
function tkRelDrawWed(o){const p=tkPerson(o.id);if(!p){G.overlay=o.back||null;return;}const t=G.t-(o.t0||G.t);
 tkBackdrop('dlg_temple',.5);ctx.fillStyle='rgba(120,30,20,.22)';ctx.fillRect(0,0,W,H);
 for(let i=0;i<18;i++){const lx=(i*173+60)%W,ly=H-((t*30+i*97)%(H+80))+40,r=6+(i%3)*3;const g=ctx.createRadialGradient(lx,ly,0,lx,ly,r*3);g.addColorStop(0,'rgba(255,200,110,.85)');g.addColorStop(1,'rgba(255,160,60,0)');ctx.fillStyle=g;ctx.fillRect(lx-r*3,ly-r*3,r*6,r*6);}
 const gl=ctx.createRadialGradient(330,350,30,330,350,330);gl.addColorStop(0,'rgba(255,210,140,.35)');gl.addColorStop(1,'rgba(255,210,140,0)');ctx.fillStyle=gl;ctx.fillRect(0,0,700,H);
 tkPortrait(p.art,165,110,330,480,p.n,{fy:.12});
 otxt('結髮之儀',560,150,46,'#ffe7b0','#3a1010',7,'left');
 const L=['燈火之下，兩人並肩而立。','交杯為誓：此後風雨同路，燈不獨明。',`你與 ${p.n} 結為連理。`,'往後的每一盞燈，都有人一起點。'];
 L.forEach((s,i)=>{const a=Math.max(0,Math.min(1,(t-.4-i*.7)/.6));if(a<=0)return;ctx.globalAlpha=a;txt(s,564,240+i*58,24,i===2?'#ffd890':'#f3e6c8','left',800);ctx.globalAlpha=1;});
 if(t>2.4){button('tkrlwok',640,560,220,58,'禮成',()=>{G.overlay=o.back||null;if(o.back)o.back.say=TKREL_SPOUSE[0];SFX.ok();},{size:24,sel:true});if(pressed.ok||pressed.back)G.overlay=o.back||null;}}
// ---- 城鎮拜訪：選人 ----
function tkRelDrawVisit(o){const kn=tkKuniName(o.i),ps=tkPeopleAt(kn);if(!ps.length){G.overlay=o.back||null;return;}
 tkBackdrop('town_bg',.6);const cw=230,ch=330,gap=28,n=ps.length,pw=Math.max(560,n*cw+(n-1)*gap+80),ph=500,x=W/2-pw/2,y=H/2-ph/2+10;tkPanel(x,y,pw,ph,'拜訪人物：'+kn);
 txt('在此地落腳的人物。初次拜訪即可結識。',W/2,y+44,17,'#e6d6b8','center');
 ps.forEach((p,i)=>{const cx=W/2-(n*cw+(n-1)*gap)/2+i*(cw+gap),cy=y+70;const e=tkRelE(p.id);
  tkPortrait(p.art,cx,cy,cw,ch-62,p.n,{fy:.12});zone('tkrlv'+i,cx,cy,cw,ch,()=>tkMeetOpen(p.id));
  if(e.met){tkRelMeter(cx+8,cy+ch-48,cw-16,14,e.v,false);txt(`${TKREL_STAGE[tkRelStage(e.v)][1]}　${e.v}`,cx+cw/2,cy+ch-18,17,TKREL_STAGE[tkRelStage(e.v)][2],'center',900);}
  else txt(`${p.w}・初次見面`,cx+cw/2,cy+ch-30,17,'#f0c878','center',900);});
 button('tkrlvx',W/2-90,y+ph-64,180,50,'返回',()=>{G.overlay=o.back||null;SFX.sel();},{size:20});if(pressed.back)G.overlay=o.back||null;}
// ---- 立志錄分頁 ----
function tkRelDrawTab(o,R){const t=tkRelData(),fam=t.fam,met=TK_PEOPLE.filter(p=>t.bd[p.id]&&t.bd[p.id].met).length;
 txt(`已結識 ${met} / ${TK_PEOPLE.length}　義結金蘭 ${tkRelSwornN()} / ${TKREL_SWORN_MAX}　點選人物頭像可會面`,R.x+6,R.y+14,17,'#f0c878');
 const cols=7,cw=96,chh=138,gx=10,gy=6,x0=R.x+4,y0=R.y+38;
 TK_PEOPLE.forEach((p,i)=>{const x=x0+(i%cols)*(cw+gx),y=y0+Math.floor(i/cols)*(chh+gy),e=t.bd[p.id],isMet=!!(e&&e.met);
  rr(ctx,x-2,y-2,cw+4,chh+4,10);ctx.fillStyle='rgba(10,7,14,.62)';ctx.fill();
  if(isMet){tkPortrait(p.art,x,y,cw,100,null,{fy:.1});fitTxt(p.n,x+cw/2,y+114,cw-4,16,'#ffe7b0','center',900);tkRelMeter(x+4,y+127,cw-8,9,e.v,false);
   if(fam.spouse===p.id)tkRelChip('伴侶',x+3,y+3,'#ffd6a0','rgba(120,40,30,.9)');else if(e.sworn)tkRelChip('義',x+3,y+3,'#ffb0a0','rgba(110,20,24,.9)');else if(p.mar)txt('♡',x+cw-14,y+16,18,'#ffb8c8','center',900);
   zone('tkrlt'+i,x,y,cw,chh,()=>tkMeetOpen(p.id));}
  else{ctx.save();ctx.globalAlpha=.55;tkPortrait(null,x,y,cw,100,null);ctx.restore();otxt('？',x+cw/2,y+46,34,'#3a2a40','#0a0610',3);fitTxt('？？？',x+cw/2,y+114,cw-4,16,'#9a8ca8','center',900);fitTxt('居 '+p.at,x+cw/2,y+130,cw-4,16,'#c8b8a0','center');
   zone('tkrlt'+i,x,y,cw,chh,()=>{SFX.no();toast(`到 ${p.at} 才能結識`,1800);});}});
 // 右欄：家族、結義
 const rx=R.x+764,rw=R.x+R.w-rx,fy=R.y+38,fh=372;rr(ctx,rx,fy,rw,fh,12);ctx.fillStyle='rgba(10,7,14,.66)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.4)';ctx.lineWidth=1.5;ctx.stroke();
 txt('家族',rx+16,fy+24,21,'#ffe7b0','left',900);const sp=fam.spouse&&tkPerson(fam.spouse);
 if(sp){tkPortrait(sp.art,rx+16,fy+46,86,110,null,{fy:.1});zone('tkrlfs',rx+16,fy+46,86,110,()=>tkMeetOpen(sp.id));fitTxt(sp.n,rx+114,fy+66,rw-124,20,'#ffd6a0','left',900);txt('伴侶',rx+114,fy+94,16,'#c8b8a0');
  const yrs=Math.floor((tkMonth()-(fam.wedM||0))/12);txt(yrs>0?`成婚 ${yrs} 年`:`成婚 ${Math.max(0,tkMonth()-(fam.wedM||0))} 個月`,rx+114,fy+120,16,'#c8b8a0');
  txt(`子女 ${fam.kids.length} / ${TKREL_KIDS_MAX}`,rx+16,fy+180,18,'#ffe7b0','left',900);
  if(!fam.kids.length)tkWrap('尚無子女。家中燈火常明，緣分自會到來。',rx+16,fy+212,rw-32,16,'#c8b8a0');
  fam.kids.forEach((k,i)=>{const yy=fy+200+i*54;rr(ctx,rx+12,yy,rw-24,46,10);ctx.fillStyle='rgba(240,180,76,.1)';ctx.fill();const age=Math.floor(Math.max(0,tkMonth()-(k.born||0))/12);
   txt(['老大','老二','老么'][i],rx+26,yy+23,16,'#c8b8a0');fitTxt(k.n,rx+100,yy+23,rw-190,20,'#ffe7b0','left',900);txt(age<1?'襁褓':`${age} 歲`,rx+rw-26,yy+23,17,'#f0c878','right',800);});}
 else tkWrap('尚無伴侶。\n與標記 ♡ 的人物好感達 90，即可求親。成婚後每月都有機會添丁，最多三名子女。',rx+16,fy+56,rw-32,17,'#d8c8a8');
 const sy=fy+fh+12,sh=R.y+R.h-sy;rr(ctx,rx,sy,rw,sh,12);ctx.fillStyle='rgba(10,7,14,.66)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.4)';ctx.stroke();
 txt('義結金蘭',rx+16,sy+24,21,'#ffe7b0','left',900);const sw=TK_PEOPLE.filter(p=>t.bd[p.id]&&t.bd[p.id].sworn);
 if(!sw.length)tkWrap('尚未結義。好感達 80 即可結義，結義之人每月可能捎來書信與資助。',rx+16,sy+56,rw-32,16,'#c8b8a0');
 sw.slice(0,3).forEach((p,i)=>{const yy=sy+44+i*58;tkPortrait(p.art,rx+14,yy,48,52,null,{fy:.08});fitTxt(p.n,rx+74,yy+16,rw-90,18,'#ffb0a0','left',900);txt(`${p.w}・${TKREL_STAGE[tkRelStage(tkBond(p.id))][1]}`,rx+74,yy+40,16,'#c8b8a0');zone('tkrlsw'+i,rx+10,yy,rw-20,54,()=>tkMeetOpen(p.id));});}
// ---- 月結 ----
function tkRelMonth(){const t=tkRelData(),fam=t.fam,m=tkMonth(),msgs=[];
 for(const p of TK_PEOPLE){const e=t.bd[p.id];if(!e||!e.met)continue;if(fam.spouse===p.id)continue;const fl=e.sworn?60:0;if(m-(e.last??m)>=6&&e.v>fl)e.v=Math.max(fl,e.v-1);}
 const giveItem=(k,n)=>{if(typeof ITEMS!=='undefined'&&ITEMS[k]){G.items=G.items||{};G.items[k]=(G.items[k]||0)+n;return ITEMS[k].n+'×'+n;}return null;};
 for(const p of TK_PEOPLE){const e=t.bd[p.id];if(!e||!e.sworn||Math.random()>=.3)continue;
  if(Math.random()<.65){const g=tkRnd(8,20)*10;G.gold+=g;msgs.push(`${p.n} 送來一封書信，附上 ${g} 文`);}else{const it=giveItem(tkPick(['pot','hipot','ether']),tkRnd(1,2));msgs.push(it?`${p.n} 托人捎來 ${it}`:`${p.n} 送來一封問候的書信`);}}
 const sp=fam.spouse&&tkPerson(fam.spouse);
 if(sp){if(Math.random()<.35){if(Math.random()<.6){const g=tkRnd(5,15)*10;G.gold+=g;msgs.push(`${sp.n} 打理家計，攢下了 ${g} 文`);}else{const it=giveItem('pot',2);msgs.push(it?`${sp.n} 為你備好了 ${it}`:`${sp.n} 在家中點燈等你`);}}
  if(fam.kids.length<TKREL_KIDS_MAX&&m-(fam.wedM||0)>=2&&m-(fam.lastBirth??-99)>=9&&Math.random()<.2){const used=fam.kids.map(k=>k.n);const nm=tkPick(TKREL_KIDN.filter(s=>!used.includes(s)));fam.kids.push({n:nm,born:m});fam.lastBirth=m;msgs.unshift(`家中添了新生命：${nm} 誕生了！`);}
  for(const k of fam.kids){const a=m-(k.born||0);if(a>0&&a%12===0)msgs.push(`${k.n} 滿 ${a/12} 歲了`);}}
 if(msgs.length){try{toast(msgs[0],2800);}catch(_){}try{if(typeof logAdd==='function')logAdd(msgs);}catch(_){}}}
// ---- 城鎮選單：拜訪人物按鈕 ----
{const _tkRelAr=drawArrMenu;drawArrMenu=function(o){const r=_tkRelAr.apply(this,arguments);
  try{if(o&&G.overlay===o&&o.type==='arrmenu'){const ps=tkPeopleAt(tkKuniName(o.i));if(ps.length)button('tkrlvis',614,70,200,46,'👥 拜訪人物',()=>{G.overlay={type:'tkvisit',i:o.i,back:o};SFX.ok();},{size:18,bg:'rgba(70,34,22,.95)'});}}catch(e){console.error('TKREL arr '+e.message);}return r;};}
// ---- 註冊 ----
tkReg({id:'bonds',tab:'人際',icon:'🤝',bg:'dlg_tea',
 draw(o,R){tkRelDrawTab(o,R);},
 init(){const t=tkInit();t.bd={};t.fam={spouse:null,kids:[]};},
 load(){const t=tkRelData();for(const k of Object.keys(t.bd)){if(!tkPerson(k)||!t.bd[k]||typeof t.bd[k]!=='object'){delete t.bd[k];continue;}tkRelE(k);}if(t.fam.spouse&&!tkPerson(t.fam.spouse))t.fam.spouse=null;t.fam.kids=t.fam.kids.filter(k=>k&&typeof k.n==='string');},
 month(){tkRelMonth();},
 ov:{tkmeet:o=>{try{tkRelDrawMeet(o);}catch(e){console.error('TKREL meet '+e.message);G.overlay=o.back||null;}},
  tkwed:o=>{try{tkRelDrawWed(o);}catch(e){console.error('TKREL wed '+e.message);G.overlay=o.back||null;}},
  tkvisit:o=>{try{tkRelDrawVisit(o);}catch(e){console.error('TKREL visit '+e.message);G.overlay=o.back||null;}}}});
