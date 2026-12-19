// ===== 武道大會（taiko_budo）：四季巡迴擂台＋「燈墨對決」 =====
// 資料：G.tk.budo = {titles:[], hist:[], w,l,pw,pl, done:{年_id:1}, cur:null|大會進度}
const TKBD_EV=[
 {id:'tenka',name:'天下一燈武會',kuni:'山城',m:3,season:'春',world:['戰國','燈守'],bg:'dojo',bb:'sanadamaru',fee:100,gold:600,fame:40,gen:['jp','jp'],desc:'二條御所前的春季擂台，諸國武者齊聚京都。'},
 {id:'luoyang',name:'洛陽演武',kuni:'洛陽',m:6,season:'夏',world:['三國'],bg:'battle',bb:'battle',fee:120,gold:700,fame:40,gen:['cn','cn'],desc:'白馬寺前的夏日演武，中原豪傑一較高下。'},
 {id:'jiangdong',name:'江東水上擂台',kuni:'建業',m:9,season:'秋',world:['三國','燈守'],bg:'pirate',bb:'battle',fee:120,gold:700,fame:40,gen:['sea','sea','cn'],desc:'長江上連舟為台，落水即敗的秋季奇擂。'},
 {id:'tomoshibi',name:'燈守除魔大祭',kuni:'尾張',m:12,season:'冬',world:['燈守'],bg:'dlg_temple',bb:'sanadamaru',fee:80,gold:500,fame:50,gen:['mon','mon','mon'],desc:'冬夜萬燈祭，除魔師與妖魔同台決勝。'},
];
// 自創浪人與妖魔（不在人物名冊）
const TKBD_GEN={
 jp:[{n:'浪人 鬼塚兵庫',art:'unit_spearman',w:'戰國',tag:'武'},{n:'隱密 霞丸',art:'unit_ninja',w:'戰國',tag:'影'},{n:'僧兵 岩鐵坊',art:'unit_monk',w:'戰國',tag:'武'},{n:'弓取 那賀十郎',art:'unit_archer',w:'戰國',tag:'謀'},{n:'鐵砲眾 雜賀孫六',art:'unit_gunner',w:'戰國',tag:'影'}],
 cn:[{n:'遊俠 韓烈',art:'unit_cavalry',w:'三國',tag:'武'},{n:'刺客 夜梟',art:'unit_ninja',w:'三國',tag:'影'},{n:'方士 左玄',art:'unit_monk',w:'三國',tag:'謀'},{n:'槍客 馬岱遠',art:'unit_spearman',w:'三國',tag:'武'}],
 sea:[{n:'水賊頭 錦帆鯨',art:'unit_archer',w:'三國',tag:'海'},{n:'江東水鬼 潛蛟',art:'unit_ninja',w:'三國',tag:'影'},{n:'海坊主',art:'boss_umibozu',w:'妖',tag:'武',mon:1}],
 mon:[{n:'鬼童子 赤角',art:'boss_oni',w:'妖',tag:'武',mon:1},{n:'妖狐 玉藻影',art:'boss_fox',w:'妖',tag:'影',mon:1},{n:'外道術士 夜叉丸',art:'boss_onmyoji',w:'妖',tag:'謀',mon:1},{n:'天狗 鞍馬坊',art:'unit_tengu',w:'妖',tag:'影',mon:1},{n:'怨靈武者',art:'unit_wraith',w:'妖',tag:'武',mon:1},{n:'鍛冶鬼 鐵喰',art:'boss_kaji',w:'妖',tag:'武',mon:1}],
};
const TKBD_BEATS={斬:'閃',閃:'架',架:'斬'};          // 前者破後者
const TKBD_CNTR={斬:'架',閃:'斬',架:'閃'};           // 破解某式的招
const TKBD_MV={斬:{k:'1',cap:'破 閃',col:'#c8323c'},架:{k:'2',cap:'破 斬',col:'#2f7fc8'},閃:{k:'3',cap:'破 架',col:'#3aa070'},奧:{k:'4',cap:'氣滿可用',col:'#f0b44c'}};
const TKBD_TELL={斬:['對手握緊刀柄，重心前壓……','對手眼中殺氣一閃……'],架:['對手沉肩收肘，守勢嚴密……','對手退半步，刀尖低垂……'],閃:['對手腳步輕浮，似欲遊走……','對手身形微晃，難以捉摸……'],奧:['對手氣勢暴漲！奧義將至！']};
const TKBD_TAGN={武:'剛猛，偏好「斬」',霸:'強攻，偏好「斬」',劍:'劍鬼，偏好「斬」',影:'詭譎，偏好「閃」',海:'靈動，偏好「閃」',謀:'會看穿你上一招',符:'會看穿你上一招',仁:'穩重，偏好「架」',商:'穩重，偏好「架」',茶:'沉靜，偏好「架」',藥:'謹慎，偏好「架」',匠:'厚實，偏好「架」',巫:'沉靜，偏好「架」'};
const TKBD={tc:{},key:null,maxR:12,fz:0};
function tkBdNow(){return TKBD.fz||performance.now();}// fz：測試用凍結時間
try{window.addEventListener('keydown',e=>{try{if(G&&G.overlay&&G.overlay.type==='tkduel'){const m={Digit1:'斬',Numpad1:'斬',Digit2:'架',Numpad2:'架',Digit3:'閃',Numpad3:'閃',Digit4:'奧',Numpad4:'奧'}[e.code];if(m)TKBD.key=m;}}catch(_){}});}catch(e){console.error('TKBD key '+e.message);}

// ---- 資料 ----
function tkBdData(){const t=tkInit();let b=t.budo;if(!b||typeof b!=='object')b=t.budo={};
 if(!Array.isArray(b.titles))b.titles=[];if(!Array.isArray(b.hist))b.hist=[];if(!b.done||typeof b.done!=='object')b.done={};
 for(const k of ['w','l','pw','pl'])if(typeof b[k]!=='number')b[k]=0;if(b.cur===undefined)b.cur=null;return b;}
function tkBdSkName(){const h=tkLead();const c=(h&&h.def&&h.def.cls)||'劍士';
 const pref={劍士:'劍術',槍兵:'槍術',弓手:'弓術',砲手:'砲術',符術師:'除魔',拳士:'拳法',槌士:'拳法',舞者:'劍術'}[c]||'劍術';
 try{if(typeof TK_SKILLS!=='undefined'&&TK_SKILLS){const has=n=>Array.isArray(TK_SKILLS)?TK_SKILLS.some(s=>s===n||(s&&(s.n===n||s.name===n||s.id===n))):(n in TK_SKILLS);
  if(!has(pref)){for(const n of ['劍術','武藝','兵法'])if(has(n))return n;}}}catch(e){}return pref;}
function tkBdSk(){try{if(typeof tkSkill==='function')return Math.max(0,Math.min(10,+tkSkill(tkBdSkName())||0));}catch(e){}return 0;}
function tkBdGain(n){try{if(typeof tkSkillGain==='function')tkSkillGain(tkBdSkName(),n);}catch(e){console.error('TKBD gain '+e.message);}}
function tkBdBond(e){try{if(e&&e.id&&tkPerson(e.id)&&typeof tkBondAdd==='function'){tkBondAdd(e.id,10);return true;}}catch(err){console.error('TKBD bond '+err.message);}return false;}
function tkBdLv(){const h=tkLead();return (h&&h.lv)||1;}
function tkBdHereSet(){const s=new Set();try{s.add(tkHereName());}catch(e){}try{if(G.wm&&G.wm.at!=null){const n=tkKuniName(G.wm.at);if(n)s.add(n);}}catch(e){}return s;}

// ---- 行事曆 ----
function tkBdNext(){const B=tkBdData(),ym=tkYearMon();let best=null;
 TKBD_EV.forEach((e,idx)=>{let d=(e.m-ym.m+12)%12;if(d===0&&B.done[ym.y+'_'+e.id])d=12;if(!best||d<best.inMonths)best={idx,name:e.name,kuni:e.kuni,month:e.m,inMonths:d,fee:e.fee,season:e.season};});return best;}
function tkBudoInfo(){try{return tkBdNext();}catch(e){console.error('TKBD info '+e.message);return null;}}
// kn 國名 → 能否報名
function tkBdCan(kn){const B=tkBdData(),ym=tkYearMon();const idx=TKBD_EV.findIndex(e=>e.m===ym.m&&e.kuni===kn);
 if(idx<0)return {ok:false,idx:-1,why:'這裡本月沒有武道大會'};const e=TKBD_EV[idx];
 if(B.cur)return {ok:false,idx,why:'你已在大會進行中'};
 if(B.done[ym.y+'_'+e.id])return {ok:false,idx,done:1,why:'今年已出場過'};
 if(G.gold<e.fee)return {ok:false,idx,why:`報名費不足（需 ${e.fee} 文）`};
 return {ok:true,idx,why:''};}
function tkBdCanHere(){let last=null;for(const n of tkBdHereSet()){const c=tkBdCan(n);if(c.ok)return c;if(c.idx>=0)last=c;}return last||{ok:false,idx:-1,why:''};}

// ---- 出場名單 ----
function tkBdMake(evIdx){const e=TKBD_EV[evIdx],lv=tkBdLv();
 const ppl=TK_PEOPLE.filter(p=>e.world.includes(p.w)&&p.pow>=3);
 const nGen=Math.min(e.gen.length,7);const nP=Math.min(ppl.length,7-nGen);
 const sel=ppl.map(p=>({p,r:p.pow+Math.random()*5})).sort((a,b)=>b.r-a.r).slice(0,nP).map(x=>({id:x.p.id,n:x.p.n,art:x.p.art,w:x.p.w,tag:x.p.tag,pow:x.p.pow}));
 const used=new Set();const gens=[];for(const g of e.gen){const pool=TKBD_GEN[g].filter(x=>!used.has(x.n));const x=tkPick(pool.length?pool:TKBD_GEN[g]);used.add(x.n);gens.push(Object.assign({},x,{pow:tkRnd(4,7)+(lv>25?1:0)}));}
 let ents=sel.concat(gens);while(ents.length<7){const x=tkPick(TKBD_GEN.jp);ents.push(Object.assign({},x,{pow:tkRnd(3,6)}));}
 ents=ents.slice(0,7);const h=tkLead();const me={hero:1,n:(h&&h.name)||'你',art:(h&&h.def&&h.def.id)||'akane',w:'燈守',tag:'劍',pow:5};
 ents.push(me);for(let i=ents.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ents[i],ents[j]]=[ents[j],ents[i]];}
 return {ev:evIdx,y:tkYearMon().y,ents,slot:ents.indexOf(me),rd:0,res:[],done:0,place:'',log:[],paid:0};}
function tkBdList(c,r){return r===0?[0,1,2,3,4,5,6,7]:(c.res[r-1]||[]);}
function tkBdFoeIdx(c){const L=tkBdList(c,c.rd);const p=L.indexOf(c.slot);if(p<0)return -1;return L[p^1];}
function tkBdSim(a,b,c){const pa=Math.pow(c.ents[a].pow+2,1.7),pb=Math.pow(c.ents[b].pow+2,1.7);return Math.random()<pa/(pa+pb)?a:b;}
const TKBD_RN=['八強戰','四強戰','決賽'];
function tkBdRound(c,playerWon){const L=tkBdList(c,c.rd),W2=[];
 for(let i=0;i<L.length;i+=2){const a=L[i],b=L[i+1];if(a===c.slot||b===c.slot)W2.push(playerWon?c.slot:(a===c.slot?b:a));else W2.push(tkBdSim(a,b,c));}
 c.res[c.rd]=W2;
 if(!playerWon){c.place=['初戰敗退','四強','準優勝'][c.rd];for(let r=c.rd+1;r<3;r++){const L2=c.res[r-1],w3=[];for(let i=0;i<L2.length;i+=2)w3.push(tkBdSim(L2[i],L2[i+1],c));c.res[r]=w3;}c.rd=3;c.done=1;}
 else if(c.rd>=2){c.place='優勝';c.rd=3;c.done=1;}else c.rd++;}

// ---- 報名、結算 ----
function tkBdEnter(idx,back){const c=tkBdCan(TKBD_EV[idx].kuni);if(!c.ok){SFX.no();toast(c.why||'目前無法報名',1800);return false;}
 const B=tkBdData(),e=TKBD_EV[idx];G.gold-=e.fee;B.done[tkYearMon().y+'_'+e.id]=1;B.cur=tkBdMake(idx);
 SFX.ok();G.overlay={type:'tkbudo',back:back||G.overlay};return true;}
function tkBdFinish(c,show,back){const B=tkBdData();if(!c||c.paid){B.cur=null;return;}c.paid=1;const e=TKBD_EV[c.ev];const lines=[];
 let gold=0,fame=0;if(c.place==='優勝'){gold=e.gold;fame=e.fame;}else if(c.place==='準優勝'){gold=Math.round(e.gold*.4);fame=Math.round(e.fame/2);}else if(c.place==='四強'){gold=Math.round(e.gold*.15);fame=Math.round(e.fame/4);}else if(c.place==='棄權'){fame=0;}else fame=2;
 G.gold+=gold;G.fame=(G.fame||0)+fame;lines.push(`成績：${c.place}`);if(gold)lines.push(`獎金 +${gold} 文`);if(fame)lines.push(`名聲 +${fame}`);
 if(c.place==='優勝'){const t=e.name+' 優勝';if(!B.titles.includes(t))B.titles.push(t);lines.push(`獲得稱號「${t}」`);}
 for(const l of c.log)lines.push(l);
 B.hist.push({y:c.y,ev:e.name,r:c.place});if(B.hist.length>40)B.hist.splice(0,B.hist.length-40);B.cur=null;
 if(show){(c.place==='優勝'?SFX.lvl:SFX.ok)();tkBdMsg(`${e.name}・${c.place}`,lines.slice(0,9),back,e.bb);}}
function tkBdForfeit(back){const B=tkBdData(),c=B.cur;if(!c)return;if(!c.done){c.place=['棄權','四強','準優勝'][c.rd]||'棄權';c.done=1;}tkBdFinish(c,true,back);}

// ---- 燈墨對決：計算 ----
function tkBdMe(){const lv=tkBdLv(),sk=tkBdSk();return {lv,sk,pw:13+lv*.9+sk*1.6,hp:Math.round(110+lv*5+sk*6)};}
function tkBdFoeSt(e,soft){const lv=tkBdLv(),p=Math.max(1,e.pow-(soft?2:0));return {pw:7+p*1.25+lv*.5,hp:Math.round(80+p*9+lv*3)};}
function tkBdKind(e){if(e.hero){const h=tkLead();const c=(h&&h.def&&h.def.cls)||'劍士';return {劍士:'sengoku_samurai',槍兵:'sanguo_general',槌士:'sanguo_general',弓手:'sengoku_ninja',拳士:'sengoku_ninja',砲手:'sengoku_ninja'}[c]||'tomoshibi_exorcist';}
 if(e.tag==='影')return 'sengoku_ninja';if(e.mon)return 'sengoku_samurai';if(e.w==='三國')return 'sanguo_general';
 if(['茶','巫','符','藥'].includes(e.tag))return 'tomoshibi_exorcist';if(e.w==='燈守'&&e.tag==='海')return 'sengoku_ninja';return 'sengoku_samurai';}
function tkBdRes(pm,om){
 if(pm==='奧'&&om==='奧')return{a:1.3,b:1.3,t:'奧義對撞！'};
 if(pm==='奧')return om==='架'?{a:1.2,b:0,t:'奧義被架住，仍震傷對手'}:{a:2.4,b:0,t:'奧義直擊！'};
 if(om==='奧')return pm==='架'?{a:0,b:1.2,t:'架住奧義，勉強撐下'}:{a:0,b:2.4,t:'吃下對手奧義！'};
 if(pm===om)return pm==='斬'?{a:.6,b:.6,t:'刀刃相擊，雙方皆傷'}:pm==='架'?{a:0,b:0,t:'雙方對峙，氣勢暗湧',g:12}:{a:0,b:0,t:'身影交錯，誰也沒碰到'};
 const nm={斬:1.3,閃:1.0,架:1.15},tw={斬:'斬破閃',閃:'閃破架',架:'架破斬'};
 if(TKBD_BEATS[pm]===om)return{a:nm[pm],b:0,t:tw[pm]+'！',win:1};return{a:0,b:nm[om],t:tw[om]+'……',lose:1};}
function tkBdAi(d){const e=d.foe,t=e.tag,w={斬:1,架:1,閃:1};
 if(d.fq>=100&&Math.random()<.8)return '奧';
 if(['武','霸','劍'].includes(t))w.斬+=1.4;else if(['影','海'].includes(t))w.閃+=1.4;else if(['仁','商','茶','藥','匠','巫'].includes(t))w.架+=1;
 if(['謀','符'].includes(t)&&d.last&&d.last!=='奧')w[TKBD_CNTR[d.last]]+=2.4;
 if(d.pq>=100)w.架+=1.2;// 玩家氣滿時提防
 const s=w.斬+w.架+w.閃;let r=Math.random()*s;for(const k of ['斬','架','閃']){r-=w[k];if(r<=0)return k;}return '架';}
function tkBdPrep(d){d.next=tkBdAi(d);const acc=Math.max(.38,Math.min(.85,.56+d.me.sk*.03+(d.me.lv>20?.04:0)-Math.max(0,d.foe.pow-5)*.035));let show=d.next;
 if(show!=='奧'&&Math.random()>acc)show=tkPick(['斬','架','閃'].filter(k=>k!==d.next));d.hint=tkPick(TKBD_TELL[show]);d.acc=acc;}
// 開啟對決；cb(win) 結束時呼叫
function tkBdDuel(foe,opt){opt=opt||{};const me=tkBdMe(),fs=tkBdFoeSt(foe,opt.soft),h=tkLead();
 const d={foe,me,fs,mk:tkBdKind({hero:1}),fk:tkBdKind(foe),php:me.hp,pmax:me.hp,fhp:fs.hp,fmax:fs.hp,pq:0,fq:0,ps:me.hp,fsh:fs.hp,round:0,last:null,phase:'pick',fx:[],msg:null,
  meN:(h&&h.name)||'你',meArt:(h&&h.def&&h.def.id)||'akane',meCls:(h&&h.def&&h.def.cls)||'劍士',bg:opt.bg||'dojo',title:opt.title||'練習賽',practice:!!opt.practice,t0:tkBdNow()};
 for(const k of [d.mk,d.fk])for(const f of ['idle','move','attack','cast','hit','down'])tkPicImg('assets/act/'+k+'_'+f+'.webp');
 tkBdPrep(d);TKBD.key=null;try{d.song=BGM.cur;playSong('battle');}catch(e){}
 G.overlay={type:'tkduel',d,cb:opt.cb,back:opt.back||G.overlay};SFX.ok();return d;}
function tkBdPlay(d,mv){if(d.phase!=='pick')return;if(mv==='奧'&&d.pq<100){SFX.no();toast('氣未滿，無法施展奧義',1200);return;}
 const om=d.next,res=tkBdRes(mv,om),r=()=>.9+Math.random()*.22;
 const toFoe=Math.round(res.a*d.me.pw*r()),toMe=Math.round(res.b*d.fs.pw*r());
 d.pq=mv==='奧'?0:d.pq+20;d.fq=om==='奧'?0:d.fq+20;if(toMe>0)d.pq+=12;if(toFoe>0)d.fq+=12;if(res.g){d.pq+=res.g;d.fq+=res.g;}d.pq=Math.min(100,d.pq);d.fq=Math.min(100,d.fq);
 d.anim={t0:tkBdNow(),pm:mv,om,res,toFoe,toMe,applied:0,seed:Math.random()*1000};d.phase='anim';TKBD.key=null;d.last=mv;d.round++;d.msg=null;SFX.slash();}
function tkBdTick(d){const a=d.anim;if(!a)return;const t=(tkBdNow()-a.t0)/1000;
 if(t>=.5&&!a.applied){a.applied=1;d.fhp=Math.max(0,d.fhp-a.toFoe);d.php=Math.max(0,d.php-a.toMe);const now=tkBdNow();
  if(a.toFoe>0)d.fx.push({t0:now,x:960,y:300,s:'-'+a.toFoe,col:a.pm==='奧'?'#ffd36a':'#ffffff',big:a.pm==='奧'});
  if(a.toMe>0)d.fx.push({t0:now,x:320,y:300,s:'-'+a.toMe,col:a.om==='奧'?'#ffd36a':'#ff8a7a',big:a.om==='奧'});
  if(a.pm==='奧'||a.om==='奧')SFX.crit();else if(a.toFoe||a.toMe)SFX.hit();else SFX.sel();
  d.shake=(a.pm==='奧'||a.om==='奧')?16:(a.toFoe||a.toMe)?8:2;d.shT=now;
  const nm={斬:'斬',架:'架',閃:'閃',奧:'奧義'};d.msg={big:a.res.t,small:`你出「${nm[a.pm]}」・${d.foe.n}出「${nm[a.om]}」　`+(a.toFoe||a.toMe?`造成 ${a.toFoe}・承受 ${a.toMe}`:'無人受傷'),col:a.toFoe>a.toMe?'#ffe08a':a.toMe>a.toFoe?'#ff9a8a':'#f3e6c8'};}
 if(t>=1.5){d.anim=null;if(d.php<=0||d.fhp<=0||d.round>=TKBD.maxR){d.phase='end';d.endT=tkBdNow();
   d.win=d.fhp<=0&&d.php>0?true:d.php<=0&&d.fhp>0?false:(d.php/d.pmax>d.fhp/d.fmax);d.judge=d.php>0&&d.fhp>0;(d.win?SFX.lvl:SFX.no)();}
  else{d.phase='pick';tkBdPrep(d);}}}
function tkBdEndDuel(o){const d=o.d;try{if(d.song)playSong(d.song);}catch(e){}G.overlay=o.back||null;if(o.cb){try{o.cb(!!d.win,d);}catch(e){console.error('TKBD cb '+e.message);}}}

// ---- 燈墨對決：繪製 ----
function tkBdSpr(kind,frame,tint){const im=tkPicImg('assets/act/'+kind+'_'+frame+'.webp');if(!im||!tint)return im;const k=kind+frame+tint;let c=TKBD.tc[k];
 if(!c){c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-atop';x.fillStyle=tint;x.fillRect(0,0,c.width,c.height);TKBD.tc[k]=c;}return c;}
function tkBdFighter(kind,x,gy,flip,frame,o2){o2=o2||{};const H2=362,W2=H2*288/384;
 ctx.save();ctx.translate(x,gy);if(o2.ring){const g=ctx.createRadialGradient(0,-6,4,0,-6,W2*.42);g.addColorStop(0,o2.ring);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,-6,W2*.42,24,0,0,7);ctx.fill();}ctx.fillStyle='rgba(0,0,0,.5)';ctx.beginPath();ctx.ellipse(0,-6,W2*.3,13,0,0,7);ctx.fill();
 if(flip)ctx.scale(-1,1);if(o2.rot)ctx.rotate(o2.rot);
 if(o2.aura){const g=ctx.createRadialGradient(0,-H2*.45,20,0,-H2*.45,H2*.55);g.addColorStop(0,o2.aura);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(-W2,-H2*1.1,W2*2,H2*1.2);}
 if(o2.ghost){const gi=tkBdSpr(kind,frame,o2.tint);if(gi){ctx.globalAlpha=.25;ctx.drawImage(gi,-W2/2-o2.ghost,-H2+14,W2,H2);ctx.globalAlpha=.12;ctx.drawImage(gi,-W2/2-o2.ghost*2,-H2+14,W2,H2);ctx.globalAlpha=1;}}
 const im=tkBdSpr(kind,frame,o2.tint);
 if(im)ctx.drawImage(im,-W2/2,-H2+14,W2,H2);else{ctx.fillStyle='rgba(20,14,24,.85)';ctx.beginPath();ctx.arc(0,-H2*.78,34,0,7);ctx.fill();ctx.fillRect(-46,-H2*.68,92,H2*.66);}
 if(o2.flash&&im){const fi=tkBdSpr(kind,frame,'rgba(255,90,70,.6)');ctx.globalAlpha=o2.flash;ctx.drawImage(fi,-W2/2,-H2+14,W2,H2);ctx.globalAlpha=1;}
 ctx.restore();}
// 墨痕斬擊：弧形筆觸（p 0~1 進度）
function tkBdInk(cx,cy,p,R,a0,a1,wid,col,edge){if(p<=0||p>=1)return;const rev=Math.min(1,p*3),al=p<.45?1:Math.max(0,1-(p-.45)/.55);const N=28,pts=[];
 for(let i=0;i<=N;i++){const t=i/N*rev,a=a0+(a1-a0)*t;pts.push([cx+Math.cos(a)*R,cy+Math.sin(a)*R,a,Math.pow(Math.sin(Math.PI*(i/N)),.7)*wid]);}
 ctx.save();ctx.globalAlpha=al;ctx.beginPath();pts.forEach((q,i)=>{const x=q[0]+Math.cos(q[2])*q[3]/2,y=q[1]+Math.sin(q[2])*q[3]/2;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
 for(let i=pts.length-1;i>=0;i--){const q=pts[i];ctx.lineTo(q[0]-Math.cos(q[2])*q[3]/2,q[1]-Math.sin(q[2])*q[3]/2);}ctx.closePath();ctx.fillStyle=col;ctx.fill();
 ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.strokeStyle=edge;ctx.lineWidth=2.5;ctx.stroke();ctx.restore();}
function tkBdSplat(cx,cy,p,seed,col,n){if(p<=0||p>=1)return;ctx.save();ctx.globalAlpha=Math.max(0,1-p);ctx.fillStyle=col;for(let i=0;i<n;i++){const s=Math.sin(seed+i*12.9898)*43758.5453,f=s-Math.floor(s),a=f*6.283,dd=(30+((s*7)%1+1)%1*90)*Math.min(1,p*2.5),r=3+f*7;ctx.beginPath();ctx.arc(cx+Math.cos(a)*dd,cy+Math.sin(a)*dd,r*(1-p*.5),0,7);ctx.fill();}ctx.restore();}
function tkBdHud(x,right,name,art,sub,hp,hmax,hs,q,isMe){const w=520,y=14;ctx.save();rr(ctx,x,y,w,108,14);ctx.fillStyle='rgba(16,11,20,.88)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.6)';ctx.lineWidth=2;ctx.stroke();ctx.restore();
 const px=right?x+w-96:x+8;tkPortrait(art,px,y+8,88,92,null,{sel:isMe});const bx=right?x+14:x+108,bw=w-122;
 txt(name,right?bx+bw:bx,y+22,22,'#ffe7b0',right?'right':'left',900);txt(sub,right?bx:bx+bw,y+22,16,'#c8b8a0',right?'left':'right',700);
 rr(ctx,bx,y+40,bw,28,14);ctx.fillStyle='rgba(0,0,0,.55)';ctx.fill();const f1=Math.max(0,hs/hmax),f0=Math.max(0,hp/hmax);
 if(f1>f0){rr(ctx,right?bx+bw-bw*f1:bx,y+40,Math.max(28,bw*f1),28,14);ctx.fillStyle='#f3e6c8';ctx.fill();}
 if(f0>0){rr(ctx,right?bx+bw-bw*f0:bx,y+40,Math.max(28,bw*f0),28,14);ctx.fillStyle=f0>.5?'#c8323c':f0>.25?'#d86a2c':'#ff4040';ctx.fill();}
 otxt(`體力 ${Math.max(0,Math.round(hp))} / ${hmax}`,bx+bw/2,y+55,16,'#fff','#1a1020',4);
 rr(ctx,bx,y+76,bw,22,11);ctx.fillStyle='rgba(0,0,0,.55)';ctx.fill();const fq=q/100;if(fq>0){rr(ctx,right?bx+bw-bw*fq:bx,y+76,Math.max(22,bw*fq),22,11);ctx.fillStyle=q>=100?'#ffd36a':'#a8822e';ctx.fill();}
 txt(q>=100?'氣 滿！奧義可用':`氣 ${q} / 100`,bx+bw/2,y+88,16,q>=100?'#2a1a10':'#fff','center',800);}
TK.ov.tkduel=function(o){const d=o.d;if(!d){G.overlay=o.back||null;return;}tkBdTick(d);const now=tkBdNow();
 tkBackdrop(d.bg,.42);const gg=ctx.createLinearGradient(0,470,0,H);gg.addColorStop(0,'rgba(10,7,14,0)');gg.addColorStop(1,'rgba(10,7,14,.85)');ctx.fillStyle=gg;ctx.fillRect(0,470,W,H-470);
 // 舞台
 let sx=0,sy=0;if(d.shake){const k=Math.max(0,1-(now-d.shT)/350);if(k>0){sx=(Math.random()-.5)*d.shake*k;sy=(Math.random()-.5)*d.shake*k;}}
 ctx.save();ctx.translate(sx,sy);const GY=568;let px=300,fx=980,pf='idle',ff='idle',pfl=0,ffl=0,pr=0,fr=0,pg=0,fg=0;const a=d.anim;
 if(a){const t=(now-a.t0)/1000,ease=v=>v<0?0:v>1?1:1-Math.pow(1-v,3);const fwd=t<.3?ease(t/.3):t<1.1?1:1-ease((t-1.1)/.4);
  const dash=m=>m==='架'?60:m==='閃'?190:170;px+=dash(a.pm)*fwd;fx-=dash(a.om)*fwd;
  const fr2=(m,ph)=>ph===0?(m==='奧'?'cast':m==='架'?'idle':'move'):(m==='架'?'cast':'attack');
  if(t<.3){pf=fr2(a.pm,0);ff=fr2(a.om,0);}else if(t<1.15){pf=fr2(a.pm,1);ff=fr2(a.om,1);}
  if(t>=.5&&t<1.15){if(a.toMe>0){pf='hit';pfl=Math.max(0,1-(t-.5)/.4);px-=30*(1-(t-.5)/.65);}if(a.toFoe>0){ff='hit';ffl=Math.max(0,1-(t-.5)/.4);fx+=30*(1-(t-.5)/.65);}}
  if(a.pm==='閃'&&t>.15&&t<.7)pg=40;if(a.om==='閃'&&t>.15&&t<.7)fg=40;}
 if(d.phase==='end'){if(d.php<=0||(!d.win&&d.judge))pf='down';if(d.fhp<=0||(d.win&&d.judge))ff='down';if(d.win&&pf!=='down')pf='attack';if(!d.win&&ff!=='down')ff='attack';}
 const ftint=d.foe.mon?'rgba(110,30,140,.42)':d.fk===d.mk?'rgba(150,40,40,.22)':null,faura=d.foe.mon?'rgba(150,60,200,.45)':(d.fq>=100?'rgba(255,200,90,.35)':null);
 tkBdFighter(d.fk,fx,GY,true,ff,{tint:ftint,aura:faura,flash:ffl,ghost:fg,rot:fr,ring:'rgba(200,50,60,.55)'});
 tkBdFighter(d.mk,px,GY,false,pf,{aura:d.pq>=100?'rgba(255,200,90,.4)':null,flash:pfl,ghost:pg,rot:pr,ring:'rgba(240,180,76,.55)'});
 if(a){const t=(now-a.t0)/1000,p=(t-.32)/.9;const cx=640,cy=400;
  if(a.toFoe>0||a.pm==='奧'){const big=a.pm==='奧';tkBdInk(fx-20,cy-10,p,big?160:125,-2.3,.4,big?62:40,big?'rgba(120,20,20,.92)':'rgba(14,10,16,.92)',big?'#ffd36a':'#f0b44c');tkBdSplat(fx-20,cy,p,a.seed,'rgba(14,10,16,.85)',big?18:10);}
  if(a.toMe>0||a.om==='奧'){const big=a.om==='奧';tkBdInk(px+20,cy-10,p,big?160:125,-.84,-3.5,big?62:40,big?'rgba(120,20,20,.92)':'rgba(14,10,16,.92)',big?'#ffd36a':'#f0b44c');tkBdSplat(px+20,cy,p,a.seed+5,'rgba(14,10,16,.85)',big?18:10);}
  if(!a.toFoe&&!a.toMe&&p>0&&p<1){ctx.save();ctx.globalAlpha=1-p;ctx.strokeStyle='#ffe7b0';ctx.lineWidth=4;for(let i=0;i<8;i++){const an=i/8*6.283+a.seed;ctx.beginPath();ctx.moveTo(cx+Math.cos(an)*30,cy+Math.sin(an)*30);ctx.lineTo(cx+Math.cos(an)*(50+p*90),cy+Math.sin(an)*(50+p*90));ctx.stroke();}ctx.restore();}
  if((a.pm==='架'&&a.res.win)||(a.om==='架'&&a.res.lose)){const gx=a.pm==='架'?px+60:fx-60;ctx.save();ctx.globalAlpha=Math.max(0,1-Math.max(0,p));ctx.strokeStyle='rgba(120,190,255,.9)';ctx.lineWidth=10;ctx.beginPath();ctx.arc(gx,cy,80,-1.2,4.6);ctx.stroke();ctx.restore();}}
 d.fx=d.fx.filter(f=>now-f.t0<1100);for(const f of d.fx){const t=(now-f.t0)/1000;ctx.save();ctx.globalAlpha=Math.min(1,2-t*1.8);otxt(f.s,f.x,f.y-t*70,f.big?64:46,f.col,'#2a0a0a',7);ctx.restore();}
 ctx.restore();
 // HUD
 d.ps+=(d.php-d.ps)*.08;d.fsh+=(d.fhp-d.fsh)*.08;
 tkBdHud(16,false,d.meN,d.meArt,`${d.meCls} Lv${d.me.lv}`,d.php,d.pmax,d.ps,d.pq,true);
 tkBdHud(W-536,true,d.foe.n,d.foe.art,`武 ${d.foe.pow}${d.foe.mon?'・妖':''}`,d.fhp,d.fmax,d.fsh,d.fq,false);
 otxt(d.phase==='end'?'勝負已分':`第 ${Math.min(TKBD.maxR,d.round+(d.phase==='pick'?1:0))} 合`,W/2,36,26,'#ffe7b0','#1a1020',5);
 txt(`／${TKBD.maxR}`,W/2,64,16,'#c8b8a0','center');fitTxt(d.title,W/2,92,196,17,'#f0c878','center');
 txt('斬破閃・閃破架・架破斬',W/2,140,17,'#f3e6c8','center',800);
 if(d.msg&&d.phase!=='end'){ctx.save();rr(ctx,W/2-250,160,500,80,14);ctx.fillStyle='rgba(16,11,20,.8)';ctx.fill();ctx.restore();otxt(d.msg.big,W/2,186,30,d.msg.col,'#1a1020',6);fitTxt(d.msg.small,W/2,221,470,17,'#f3e6c8','center');}
 if(d.phase==='pick'||d.phase==='anim'){
  ctx.save();rr(ctx,W/2-330,580,660,36,18);ctx.fillStyle='rgba(16,11,20,.82)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.35)';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
  fitTxt(d.phase==='pick'?`氣色：${d.hint}`:'……',W/2,598,640,18,d.next==='奧'&&d.phase==='pick'?'#ffd36a':'#f3e6c8','center');
  const ks=['斬','架','閃','奧'],bw=196,gap=14,x0=W/2-(bw*4+gap*3)/2;
  ks.forEach((k,i)=>{const m=TKBD_MV[k],x=x0+i*(bw+gap),y=626,dis=d.phase!=='pick'||(k==='奧'&&d.pq<100);
   button('tkbdmv'+i,x,y,bw,72,'',()=>tkBdPlay(d,k),{disabled:dis,bg:k==='奧'&&!dis?'rgba(120,70,10,.95)':'rgba(30,22,40,.94)'});
   if(!dis){ctx.save();rr(ctx,x+6,y+6,6,60,3);ctx.fillStyle=m.col;ctx.fill();ctx.restore();}
   const c=dis?'rgba(243,230,200,.4)':'#fff3d8';otxt(k==='奧'?'奧義':k,x+(k==='奧'?62:48),y+36,k==='奧'?30:38,c,'#1a1020',5);
   txt(m.cap,x+bw-16,y+26,16,dis?'rgba(243,230,200,.35)':'#f0c878','right',800);txt(`[${m.k}]`,x+bw-16,y+52,16,dis?'rgba(243,230,200,.35)':'#c8b8a0','right',700);});
  if(d.phase==='pick'){const k=TKBD.key;TKBD.key=null;if(k)tkBdPlay(d,k);}
  if(d.practice)button('tkbdquit',W-150,H-150,130,44,'認輸',()=>{d.php=0;d.phase='end';d.win=false;d.endT=tkBdNow();SFX.no();},{size:17});}
 else if(d.phase==='end'){const t=(now-d.endT)/1000,s=Math.min(1,t*3);
  ctx.save();ctx.globalAlpha=Math.min(1,t*3);const g=ctx.createLinearGradient(0,220,0,380);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,'rgba(10,6,12,.82)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,220,W,160);ctx.restore();
  ctx.save();ctx.translate(W/2,290);ctx.scale(.6+.4*s,.6+.4*s);otxt(d.win?'勝 利':'敗 北',0,0,86,d.win?'#ffd36a':'#c8c0d0',d.win?'#5a1010':'#1a1020',10);ctx.restore();
  fitTxt(d.judge?`時間到・判定${d.win?'勝':'負'}（體力 ${Math.round(d.php/d.pmax*100)}% 對 ${Math.round(d.fhp/d.fmax*100)}%）`:(d.win?`擊倒了 ${d.foe.n}！`:`被 ${d.foe.n} 擊倒了……`),W/2,356,600,20,'#f3e6c8','center');
  if(t>.5){button('tkbdend',W/2-120,628,240,64,'繼續',()=>{SFX.ok();tkBdEndDuel(o);},{size:24,sel:true});if(pressed.ok)tkBdEndDuel(o);}}
};

function tkBdMsg(title,lines,back,bg){tkMsg(title,lines,back);if(G.overlay&&G.overlay.type==='tkmsg'){G.overlay.type='tkbdmsg';G.overlay.bg=bg||'battle';}}
TK.ov.tkbdmsg=function(o){tkBackdrop(o.bg||'battle',.55);TK.ov.tkmsg(o);};
// ---- 練習賽 ----
function tkBdPractice(back){const pool=TK_PEOPLE.filter(p=>p.pow>=3).map(p=>({id:p.id,n:p.n,art:p.art,w:p.w,tag:p.tag,pow:p.pow})).concat(TKBD_GEN.jp,TKBD_GEN.cn,TKBD_GEN.mon.slice(0,3)).map(x=>Object.assign({pow:tkRnd(3,7)},x));
 const foe=tkPick(pool);const B=tkBdData();
 tkBdDuel(foe,{practice:1,soft:1,bg:'dojo',title:'練習賽（對手留手）',back:back||G.overlay,cb:(win)=>{if(win){B.pw++;G.fame=(G.fame||0)+1;}else B.pl++;tkBdGain(win?12:6);
  tkBdMsg(win?'練習賽・勝':'練習賽・敗',[win?`你在練習中勝過了 ${foe.n}。`:`${foe.n} 技高一籌，再接再厲。`,`${tkBdSkName()} 經驗 +${win?12:6}`+(typeof tkSkillGain==='function'?'':'（技藝系統尚未開放）'),win?'名聲 +1':'看穿對手氣色、蓄滿氣再出奧義吧。'],G.overlay,'dojo');}});}
// ---- 大會：開始下一戰 ----
function tkBdFight(o){const B=tkBdData(),c=B.cur;if(!c||c.done)return;const fi=tkBdFoeIdx(c);if(fi<0)return;const foe=c.ents[fi],e=TKBD_EV[c.ev];
 tkBdDuel(foe,{bg:e.bg,title:`${e.name}・${TKBD_RN[c.rd]}`,back:o,cb:(win)=>{const c2=tkBdData().cur;if(!c2)return;if(win){B.w++;tkBdGain(25);c2.log.push(`${TKBD_RN[c2.rd]}擊敗 ${foe.n}`+(tkBdBond(foe)?`（與${foe.n}的情誼 +10）`:''));}else B.l++;
  tkBdRound(c2,win);}});}
// ---- 大會對戰表畫面 ----
function tkBdNode(c,i,x,y,w,h,elim){const e=c.ents[i],me=i===c.slot;if(me){ctx.save();ctx.shadowColor='#ffd36a';ctx.shadowBlur=18;rr(ctx,x,y,w,h,12);ctx.fillStyle='#000';ctx.fill();ctx.restore();}
 tkPortrait(e.art,x,y,w,h,String(e.n).split(' ').pop(),{sel:me,fy:.15});
 ctx.save();rr(ctx,x+4,y+4,48,24,8);ctx.fillStyle=e.mon?'rgba(110,30,140,.9)':e.w==='三國'?'rgba(150,30,30,.9)':e.w==='戰國'?'rgba(30,60,130,.9)':'rgba(140,90,20,.9)';ctx.fill();ctx.restore();txt(me?'你':'武'+e.pow,x+28,y+17,16,'#fff','center',800);
 if(elim){ctx.save();rr(ctx,x,y,w,h,12);ctx.fillStyle='rgba(10,6,12,.62)';ctx.fill();ctx.restore();otxt('敗',x+w/2,y+h/2-8,34,'#e05050','#1a0a0a',5);}}
function tkBdEmpty(x,y,w,h){ctx.save();rr(ctx,x,y,w,h,12);ctx.fillStyle='rgba(20,14,26,.85)';ctx.fill();ctx.setLineDash([6,5]);ctx.strokeStyle='rgba(240,180,76,.45)';ctx.lineWidth=2;ctx.stroke();ctx.restore();txt('？',x+w/2,y+h/2,30,'rgba(240,180,76,.6)','center',900);}
function tkBdLine(pts,on){ctx.save();ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.lineJoin='round';ctx.strokeStyle=on?'#f0b44c':'rgba(240,180,76,.28)';ctx.lineWidth=on?5:3;if(on){ctx.shadowColor='rgba(255,200,90,.7)';ctx.shadowBlur=10;}ctx.stroke();ctx.restore();}
TK.ov.tkbudo=function(o){const B=tkBdData(),c=B.cur;if(!c){G.overlay=o.back||null;return;}const e=TKBD_EV[c.ev];tkBackdrop(e.bb,.6);
 otxt(e.name,W/2,42,36,'#ffe7b0','#1a1020',6);txt(`第 ${c.y} 年 ${e.m} 月・${e.kuni}・八人淘汰・報名費 ${e.fee} 文已繳`,W/2,80,17,'#f0c878','center');
 const won=(r,i)=>c.res[r]&&c.res[r].includes(i),lost=i=>{for(let r=0;r<3;r++){const L=tkBdList(c,r);if(!c.res[r])return false;if(L.includes(i)&&!c.res[r].includes(i))return true;}return false;};
 const qy=j=>110+j*122,QW=92,QH=104,SW=80,SH=92,FW=92,FH=106;
 // 線
 for(let i=0;i<8;i++){const L=i<4,j=i%4,yc=qy(j)+QH/2,k=i>>1,sm=qy((k%2)*2)+QH/2+61;const X=v=>L?v:W-v;tkBdLine([[X(36+QW),yc],[X(176),yc],[X(176),sm],[X(214),sm]],won(0,i));}
 for(let k=0;k<4;k++){const L=k<2,sm=qy((k%2)*2)+QH/2+61,X=v=>L?v:W-v,wi=c.res[0]&&c.res[0][k];tkBdLine([[X(214+SW),sm],[X(340),sm],[X(340),345],[X(380),345]],wi!=null&&won(1,wi));}
 for(let m=0;m<2;m++){const X=v=>m===0?v:W-v,wi=c.res[1]&&c.res[1][m];tkBdLine([[X(380+FW),345],[X(522),345],[X(522),180],[X(W/2-58),180]],wi!=null&&won(2,wi));}
 // 節點
 for(let i=0;i<8;i++){const L=i<4,j=i%4;tkBdNode(c,i,L?36:W-36-QW,qy(j),QW,QH,lost(i)&&!won(0,i));}
 for(let k=0;k<4;k++){const L=k<2,sm=qy((k%2)*2)+QH/2+61,x=L?214:W-214-SW,wi=c.res[0]&&c.res[0][k];if(wi!=null)tkBdNode(c,wi,x,sm-SH/2,SW,SH,c.res[1]&&!won(1,wi));else tkBdEmpty(x,sm-SH/2,SW,SH);}
 for(let m=0;m<2;m++){const x=m===0?380:W-380-FW,wi=c.res[1]&&c.res[1][m];if(wi!=null)tkBdNode(c,wi,x,345-FH/2,FW,FH,c.res[2]&&!won(2,wi));else tkBdEmpty(x,345-FH/2,FW,FH);}
 const cw=116,ch=136,cx=W/2-cw/2,cy=112;const champ=c.res[2]&&c.res[2][0];
 ctx.save();ctx.shadowColor='rgba(255,210,110,.8)';ctx.shadowBlur=26;rr(ctx,cx-6,cy-6,cw+12,ch+12,16);ctx.fillStyle='rgba(60,36,10,.9)';ctx.fill();ctx.restore();
 if(champ!=null)tkBdNode(c,champ,cx,cy,cw,ch,false);else tkBdEmpty(cx,cy,cw,ch);otxt('優 勝',W/2,cy+ch+26,24,'#ffd36a','#3a1a08',5);
 // 中央資訊
 const ix=W/2;
 if(!c.done){const fi=tkBdFoeIdx(c),f=c.ents[fi];otxt(TKBD_RN[c.rd],ix,418,32,'#ffe7b0','#1a1020',6);
  fitTxt(`${c.ents[c.slot].n}　對　${f.n}`,ix,462,520,24,'#fff3d8','center',900);
  fitTxt(`對手：武 ${f.pow}・${f.mon?'妖魔・':''}${TKBD_TAGN[f.tag]||'招式均衡'}`,ix,498,520,18,'#f0c878','center');
  fitTxt(`優勝：${e.gold} 文・名聲 +${e.fame}・稱號「${e.name} 優勝」`,ix,534,560,17,'#c8b8a0','center');
  button('tkbdgo',W/2-140,612,280,66,'⚔ 出陣',()=>tkBdFight(o),{size:26,sel:true});
  button('tkbdff',W-196,626,172,50,'棄權離場',()=>{tkBdForfeit(o.back);},{size:18});
  button('tkbdbk',24,626,172,50,'稍後再戰',()=>{G.overlay=o.back||null;SFX.sel();},{size:18});
  if(pressed.ok)tkBdFight(o);else if(pressed.back){G.overlay=o.back||null;}}
 else{const win=c.place==='優勝';otxt(win?'優 勝！':c.place,ix,430,44,win?'#ffd36a':'#f3e6c8','#1a1020',7);
  fitTxt(win?`你在「${e.name}」奪得頭彩！`:`冠軍是 ${champ!=null?c.ents[champ].n:'？'}。明年再來挑戰吧。`,ix,486,560,20,'#fff3d8','center');
  button('tkbdok',W/2-140,612,280,66,win?'領取獎賞':'結算離場',()=>tkBdFinish(c,true,o.back),{size:24,sel:true});if(pressed.ok)tkBdFinish(c,true,o.back);}
};

// ---- 入口 ----
function tkBdTabIdx(){return TK.sys.filter(s=>s.tab).findIndex(s=>s.id==='budo');}
function tkBudoOpen(){try{const B=tkBdData();if(B.cur){G.overlay={type:'tkbudo',back:G.overlay};return;}const c=tkBdCanHere();if(c.ok){tkBdEnter(c.idx,G.overlay);return;}tkOpen(Math.max(0,tkBdTabIdx()));}catch(e){console.error('TKBD open '+e.message);}}
function tkBudoPractice(){try{tkBdPractice(G.overlay);}catch(e){console.error('TKBD prac '+e.message);}}

// ---- 立志錄分頁 ----
function tkBdTab(o,R){const B=tkBdData(),ym=tkYearMon(),here=[...tkBdHereSet()];const nx=tkBdNext();
 const cw=626,chh=116;
 TKBD_EV.forEach((e,i)=>{const x=R.x,y=R.y+i*(chh+10);let d=(e.m-ym.m+12)%12;const done=!!B.done[ym.y+'_'+e.id],now=d===0&&!done,isNext=nx&&nx.idx===i;if(d===0&&done)d=12;
  ctx.save();rr(ctx,x,y,cw,chh,12);ctx.fillStyle=now?'rgba(80,40,14,.92)':'rgba(24,17,30,.9)';ctx.fill();ctx.lineWidth=isNext?3:1.5;ctx.strokeStyle=isNext?'#f0b44c':'rgba(240,180,76,.35)';ctx.stroke();ctx.restore();
  ctx.save();rr(ctx,x+8,y+8,150,chh-16,9);ctx.clip();if(!tkCover(tkBg(e.bg),x+8,y+8,150,chh-16,.5)){ctx.fillStyle='#2a1a2a';ctx.fillRect(x+8,y+8,150,chh-16);}ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(x+8,y+8,150,chh-16);ctx.restore();
  otxt(e.season,x+38,y+36,26,'#ffe7b0','#1a1020',5);
  txt(e.name,x+174,y+26,22,'#ffe7b0','left',900);txt(`${e.kuni}・每年 ${e.m} 月`,x+174,y+56,17,'#f0c878');
  fitTxt(e.desc,x+174,y+86,cw-190,16,'#c8b8a0');
  const chip=now?'本月舉行中！':done&&(e.m===ym.m)?'今年已出場':`還有 ${d} 個月`;const cc=now?'#ffd36a':'#f3e6c8';
  ctx.font=`800 17px ${FONT}`;const tw=ctx.measureText(chip).width+24;ctx.save();rr(ctx,x+cw-tw-12,y+12,tw,30,15);ctx.fillStyle=now?'rgba(200,50,60,.9)':'rgba(0,0,0,.45)';ctx.fill();ctx.restore();txt(chip,x+cw-12-tw/2,y+28,17,cc,'center',800);
  txt(`報名 ${e.fee} 文・優勝 ${e.gold} 文`,x+cw-14,y+56,16,'#c8b8a0','right');});
 // 右欄
 const px=R.x+cw+16,pw=R.w-cw-16,py=R.y,ph=R.h;ctx.save();rr(ctx,px,py,pw,ph,12);ctx.fillStyle='rgba(24,17,30,.9)';ctx.fill();ctx.strokeStyle='rgba(240,180,76,.45)';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
 txt('⚔ 我的武道',px+18,py+28,22,'#ffe7b0','left',900);
 fitTxt(`目前所在：${here.join('／')||'？'}`,px+18,py+62,pw-36,17,'#f3e6c8');
 fitTxt(nx?(nx.inMonths===0?`本月：${nx.name}（${nx.kuni}）`:`下一場：${nx.name}・${nx.inMonths} 個月後`):'',px+18,py+90,pw-36,17,'#f0c878');
 fitTxt(`大會 ${B.w} 勝 ${B.l} 敗　練習 ${B.pw} 勝 ${B.pl} 敗`,px+18,py+118,pw-36,17,'#f3e6c8');
 txt('稱號',px+18,py+152,18,'#ffe7b0','left',900);let yy=py+182;
 if(!B.titles.length){txt('尚無稱號',px+30,yy,16,'#9a8ca0');yy+=28;}
 for(const t of B.titles.slice(-4)){const n=B.hist.filter(h=>h.r==='優勝'&&h.ev+' 優勝'===t).length;fitTxt(`◆ ${t}${n>1?' ×'+n:''}`,px+24,yy,pw-42,17,'#ffd36a');yy+=28;}
 txt('近期戰績',px+18,yy+6,18,'#ffe7b0','left',900);yy+=36;
 const hs=B.hist.slice(-3).reverse();if(!hs.length){txt('尚未出場',px+30,yy,16,'#9a8ca0');}
 for(const h of hs){fitTxt(`第${h.y}年 ${h.ev}：${h.r}`,px+24,yy,pw-42,16,'#c8b8a0');yy+=26;}
 // 按鈕
 const by=py+ph-136;
 if(B.cur){button('tkbdcont',px+14,by,pw-28,60,'⚔ 繼續大會',()=>{G.overlay={type:'tkbudo',back:G.overlay};SFX.ok();},{size:22,sel:true});}
 else{const c=tkBdCanHere();const e=c.idx>=0?TKBD_EV[c.idx]:null;
  button('tkbdent',px+14,by,pw-28,60,e&&c.ok?`⚔ 報名（${e.fee} 文）`:'⚔ 報名',()=>{if(c.ok)tkBdEnter(c.idx,G.overlay);else{SFX.no();toast(c.why||'需在舉辦地、舉辦月份才能報名',1800);}},{size:22,sel:c.ok,disabled:!c.ok});
  if(!c.ok){const why=c.idx>=0?c.why:(nx?`需於 ${nx.month} 月身在${nx.kuni}`:'');fitTxt(why,px+pw/2,by-16,pw-28,16,'#e0a090','center');}}
 button('tkbdprac',px+14,by+70,pw-28,54,'🥋 練習賽（隨時）',()=>tkBdPractice(G.overlay),{size:20});}

tkReg({id:'budo',tab:'武道',icon:'⚔',bg:'battle',
 draw(o,R){tkBdTab(o,R);},
 init(){tkBdData();}, load(){tkBdData();},
 month(){const B=tkBdData(),ym=tkYearMon();
  if(B.cur){const c=B.cur,e=TKBD_EV[c.ev];if(e&&(e.m!==ym.m||c.y!==ym.y)){if(!c.done)c.place=['棄權','四強','準優勝'][c.rd]||'棄權';c.done=1;tkBdFinish(c,false);}}
  const e=TKBD_EV.find(x=>x.m===ym.m);if(e&&!B.done[ym.y+'_'+e.id])toast(`⚔ 武道大會「${e.name}」本月於${e.kuni}舉行`,2600);},
});
// ---- 抵達選單：⚔ 武道大會 按鈕（右下角） ----
{const _bdArr=drawArrMenu;drawArrMenu=function(o){const r=_bdArr.apply(this,arguments);
 try{if(G.overlay===o&&o&&o.type==='arrmenu'){const kn=tkKuniName(o.i),c=tkBdCan(kn),B=tkBdData();
  if(c.idx>=0&&(c.ok||(B.cur&&B.cur.ev===c.idx))){const cont=!!(B.cur&&B.cur.ev===c.idx);
   button('tkbdarr',W-110-30-232,H-56-62,232,50,cont?'⚔ 繼續武道大會':'⚔ 武道大會',()=>{if(cont){G.overlay={type:'tkbudo',back:o};SFX.ok();}else tkBdEnter(c.idx,o);},{size:19,bg:'rgba(130,34,34,.95)',border:'#f0b44c'});}}}
 catch(e){console.error('TKBD arr '+e.message);}return r;};}
