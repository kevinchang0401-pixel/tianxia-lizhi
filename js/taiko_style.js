// ===== taiko_style：人物依世界觀分造型（三國・戰國・燈守）=====
// tkStyleOf(人物/名字/id) → {world, role, fem}；向量人物（drawHero／drawWarrior）依此換穿著與輪廓；
// 動作立牌（assets/act）挑選也一律依此（三國人物不會出現武士立牌，反之亦然）。
// 關閉：window.__TKSY=false 退回原繪圖。
const TKSY={cache:{},land:null,warn:{}};
function tkSyErr(k,e){if(!TKSY.warn[k]){TKSY.warn[k]=1;console.error('TKSY '+k+' '+(e&&e.message||e));}}
function tkSyOn(){try{return window.__TKSY!==false;}catch(e){return true;}}
function tkSyHash(s){let h=0;s=String(s||'');for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h);}
function tkSyHex(c,f){try{if(typeof c!=='string')return '#888888';if(c[0]==='#'&&c.length===7)return c;if(c[0]==='#'&&c.length===4)return '#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];const m=c.match(/\d+(\.\d+)?/g);if(m&&m.length>=3)return '#'+m.slice(0,3).map(v=>Math.max(0,Math.min(255,+v|0)).toString(16).padStart(2,'0')).join('');}catch(e){}return f||'#888888';}
function tkSySh(c,f){try{return shC(tkSyHex(c),f);}catch(e){return c;}}
function tkSyMix(a,b,k){a=tkSyHex(a);b=tkSyHex(b);const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16);const m=(x,y)=>Math.round(x+(y-x)*k);return '#'+[m(A>>16,B>>16),m(A>>8&255,B>>8&255),m(A&255,B&255)].map(v=>v.toString(16).padStart(2,'0')).join('');}
// ---------- 1. 身分解析 ----------
const TKSY_W={sg:'三國',sk:'戰國',jk:'燈守'};
const TKSY_FEMN=/姬$|姫|夫人|喬$|貂蟬|月英|尚香|文姬|蔡琰|祝融|王異|阿市|茶茶|阿江|^初$|殿$|尼$|千代|甄|女$|彌生|紫苑|無月|影月|燈婆|彩羽|小葵|朱音|阿國|出雲|誾千代|伽羅奢|直虎/;
const TKSY_FEMT=/女傑|女將|女武|女忍|女巫|女大名|之女|正室|側室|公主|夫人|姊妹|千金|才女|皇后|王后|貴妃|妃子|美人|歌姬|舞姬|巫女/;
const TKSY_LORD=/^(曹操|劉備|孫權|孫堅|孫策|袁紹|袁術|董卓|劉表|劉璋|曹丕|曹叡|劉禪|孫皓|司馬炎|張角|馬騰|公孫瓚|陶謙|劉焉|獻帝|漢獻帝)$/;
const TKSY_LORDJ=/^(織田信長|豐臣秀吉|德川家康|武田信玄|上杉謙信|伊達政宗|毛利元就|北條氏康|今川義元|島津義久|島津義弘|長宗我部元親|大友宗麟|淺井長政|朝倉義景|齋藤道三|德川秀忠|豐臣秀賴|毛利輝元|上杉景勝|武田勝賴|北條早雲|真田昌幸|最上義光|佐竹義重|三好長慶|松永久秀)$/;
const TKSY_RED=/武田|真田|井伊|山縣|飯富/;
const TKSY_CAMP={忍者:'ninja',茶人:'tea',寺社:'monk',公卿:'courtier',海賊:'pirate',醫者:'doctor',鍛冶:'smith',劇場藝能:'performer',冒險家:'ronin',劍豪:'ronin',女性:'lady'};
const TKSY_NPC={merchant:'merchant',army:'soldier',envoy:'scholar',monk:'monk',doctor:'doctor',ronin:'ronin',ninja:'ninja',general:'general'};
const TKSY_CHIBI={elder:'elder',straw:'merchant',short:'smith',buns:'kid',topknot:'merchant'};
function tkSyFind(nm){if(!nm)return null;const s=String(nm);let r=null;
 try{if(typeof TK_PEOPLE!=='undefined')r=TK_PEOPLE.find(p=>p.id===s||p.n===s);if(r)return {tp:r};}catch(e){}
 try{if(typeof PDEF!=='undefined'){const d=PDEF[s]||PDEF['p_'+s];if(d)return {d};}}catch(e){}
 try{if(typeof HEROES!=='undefined'){const d=HEROES.find(x=>x.id===s||x.name===s);if(d)return {d};}}catch(e){}
 try{if(typeof CASTD!=='undefined'){const c=CASTD.find(x=>x.name===s);if(c)return {cd:c};}}catch(e){}
 return null;}
function tkSyLandWorld(l){return l==='cn'?'三國':l==='jp'?'戰國':null;}
function tkStyleOf(x,hint){try{
 if(x==null)return {world:'燈守',role:'commoner',fem:0};
 let h=null,d=null,tp=null,cd=null;
 if(typeof x==='string'){const f=tkSyFind(x);if(f){d=f.d||null;tp=f.tp||null;cd=f.cd||null;}else d={name:x};}
 else if(x.def){h=x;d=x.def;}
 else if(x.a&&x.g&&x.name&&(x.h!==undefined)){cd=x;}
 else if(x.n&&x.w&&x.id&&x.at!==undefined){tp=x;}
 else d=x;
 const nm=(d&&(d.name||d.n))||(tp&&tp.n)||(cd&&cd.name)||(h&&h.name)||'';
 const ck=d&&d.__tksyR&&d.__tksyR.k===(h&&h.job||'')+'|'+(TKSY.land||'')?d.__tksyR:null;if(ck&&!hint)return ck.r;
 // 名冊交叉查詢
 if(!tp&&typeof TK_PEOPLE!=='undefined')tp=TK_PEOPLE.find(p=>(d&&p.id===d.id)||p.n===nm)||null;
 let pd=d&&d.pr?d:null;if(!pd&&nm&&typeof PDEF!=='undefined')pd=PDEF['p_'+nm]||null;
 if(!cd&&nm&&typeof CASTD!=='undefined'){const al=(typeof window!=='undefined'&&window.__VW&&window.__VW.alias)||{};cd=CASTD.find(c=>c.name===(al[nm]||nm))||null;}
 const isHero=d&&typeof HEROES!=='undefined'&&HEROES.some(q=>q.id===d.id);
 // 世界
 let world=(d&&(d.w||d.world))||(pd&&pd.pr&&TKSY_W[pd.pr.g])||(tp&&tp.w)||(isHero?'燈守':null)||(cd&&TKSY_W[cd.g])||null;
 if(world&&!/^(三國|戰國|燈守)$/.test(world))world=null;
 if(!world&&d&&d.style&&TKSY_CHIBI[d.style])world='燈守';
 if(!world)world=tkSyLandWorld((hint&&hint.land)||TKSY.land)||'燈守';
 // 性別
 const tt=(pd&&pd.pr&&pd.pr.t)||'';
 let fem=0;if(nm&&TKSY_FEMN.test(nm))fem=1;if(tt&&TKSY_FEMT.test(tt)&&!/女婿/.test(tt))fem=1;if(cd&&cd.fem)fem=1;if(tp&&tp.mar)fem=1;
 if(isHero)fem=(d.style==='pony'||d.style==='bob'||(d.style==='long'&&d.id!=='gen'))?1:0;
 if(pd&&pd.pr&&pd.pr.c==='女性')fem=1;
 // 身分
 let role=null;const job=h&&h.job;
 if(pd&&pd.pr){role=TKSY_CAMP[pd.pr.c]||null;
  if(!role){const a=pd.arc;role=a==='strat'||a==='help'?'scholar':'general';}
  if(/僧|禪師|和尚|法師|住持|上人/.test(tt)&&role!=='general')role='monk';if(/忍|間諜|細作/.test(tt)&&world==='戰國'&&role==='scholar')role='ninja';
  if(/茶道|茶人|茶聖/.test(tt))role='tea';if(/商人|豪商|富商/.test(tt)&&role==='scholar')role='merchant';
  if(/道士|方士|仙人/.test(tt))role='taoist';if(/醫/.test(tt)&&role==='scholar')role='doctor';}
 else if(tp){role={武:'general',霸:'general',仁:'general',商:'general',謀:tp.w==='三國'?'scholar':'general',茶:'tea',巫:tp.mar?'miko':'elder',符:'exorcist',藥:tp.mar?'miko':'doctor',影:'ninja',海:'pirate',匠:'smith',劍:'exorcist'}[tp.tag]||'general';if(tp.w==='燈守'&&role==='general')role='exorcist';}
 else if(isHero){role=d.id==='mai'?'miko':'exorcist';}
 else if(cd){role=cd.h==='hood'?'ninja':(cd.w==='fan'&&!cd.fem)?'scholar':cd.fem&&cd.w==='fan'?'lady':'general';if(TKSY_W[cd.g]==='燈守')role='exorcist';}
 else if(d){const id=String(d.id||'');const k=id.startsWith('npc')?id.slice(3):'';if(k&&TKSY_NPC[k])role=TKSY_NPC[k];else if(d.style&&TKSY_CHIBI[d.style])role=TKSY_CHIBI[d.style];
  else if(/guard|soldier|samurai|bushi/.test(d.style||''))role='soldier';else if(/ninja|shinobi/.test(d.style||''))role='ninja';else if(/monk|priest/.test(d.style||''))role='monk';else if(/miko/.test(d.style||''))role='miko';}
 if(!role)role=world==='燈守'?'exorcist':'commoner';
 if(nm&&/諸葛亮|司馬懿|龐統|徐庶|郭嘉|荀彧|荀攸|賈詡|魯肅|陸遜|法正|陳宮|田豐|沮授/.test(nm)&&role==='general')role='scholar';
 if(nm&&/千利休|今井宗久|津田宗及|古田織部/.test(nm))role='tea';
 // 職業（出身）
 const lordJ=!!(nm&&TKSY_LORDJ.test(nm));if((lordJ||(nm&&TKSY_LORD.test(nm)))&&/^(scholar|commoner)$/.test(role))role='general';
 if((/忍者|伊賀|甲賀|忍術|忍び|女忍/.test(tt)&&world!=='三國')||(cd&&cd.h==='hood'))role='ninja';
 if(job){const J={ninja:'ninja',samurai:'general',merchant:'merchant',doctor:'doctor',exorcist:world==='三國'?'taoist':'exorcist',fushi:world==='三國'?'taoist':'exorcist',miko:'miko',pirate:'pirate'}[job];if(J)role=J;}
 if(fem&&(role==='scholar'||role==='commoner'||role==='merchant'||role==='performer'))role='lady';
 if(role==='miko'&&world==='三國')role='lady';
 const lord=!!(nm&&TKSY_LORD.test(nm))||lordJ||(cd&&cd.h==='crown'&&TKSY_W[cd.g]==='三國');
 const r={world,role,fem,lord,name:nm};
 if(d&&typeof d==='object'&&!hint&&nm)try{Object.defineProperty(d,'__tksyR',{value:{k:(job||'')+'|'+(TKSY.land||''),r},writable:true,configurable:true,enumerable:false});}catch(e){}
 return r;}catch(e){tkSyErr('style',e);return {world:'燈守',role:'commoner',fem:0};}}
// 動作立牌組（assets/act）
function tkStyleSet(x,hint){const s=tkStyleOf(x,hint);
 if(s.world==='三國')return 'sanguo_general';
 if(s.role==='ninja')return 'sengoku_ninja';
 if(s.world==='戰國')return /^(general|soldier|ronin|pirate|smith)$/.test(s.role)?'sengoku_samurai':'tomoshibi_exorcist';
 return s.role==='smith'||s.role==='soldier'?'sengoku_samurai':'tomoshibi_exorcist';}
// ---------- 2. 造型參數 ----------
function tkSyWeaponFor(st,p,d,cd){const w=(cd&&cd.w&&!/^(fan|staff)$/.test(cd.w)&&/^(general|soldier)$/.test(st.role))?cd.w:p.w,R=st.role,wd=st.world;
 if(R==='lady')return wd==='三國'?'feather':'fan';
 if(R==='tea'||R==='merchant'||R==='courtier'||R==='performer')return 'fan';
 if(R==='kid')return 'none';if(R==='elder')return wd==='燈守'?'gohei':'cane';
 if(R==='doctor')return 'cane';if(R==='smith')return 'hammer';
 if(R==='miko')return w==='fan'?'fan':'gohei';
 if(R==='ninja')return w==='twin'?'twin':w==='bow'?'bow':w==='gun'?'gun':'ninjato';
 if(R==='monk')return wd==='三國'?'shakujo':(tkSyHash(st.name)%2?'naginata':'shakujo');
 if(R==='taoist')return w==='fan'?'feather':'jian';
 if(wd==='三國'){if(R==='scholar')return w==='bow'?'bow':(w==='fan'||w==='staff')?'feather':'jian';
  return {katana:'jian',sword:'jian',naginata:'ji',halberd:'ji',guan:'guan',serpent:'serpent',spear:tkSyHash(st.name)%3?'spear':'ji',gun:'bow',fan:'feather',staff:'jian',twin:'twin',hammer:'hammer',bow:'bow',fist:'jian'}[w]||'jian';}
 if(wd==='戰國'){if(R==='scholar')return 'fan';
  return {sword:'katana',katana:'katana',spear:'yari',halberd:'yari',guan:'naginata',serpent:'yari',naginata:'naginata',hammer:'kanabo',bow:'yumi',fan:'fan',staff:'fan',twin:'twin',gun:'gun',fist:'katana'}[w]||'katana';}
 return w;}
function tkSyKind(w){return {jian:'blade',ninjato:'blade',ji:'pole',yari:'pole',kanabo:'hammer',yumi:'bow',feather:'fan',shakujo:'staff',gohei:'staff',cane:'staff',none:'fan'}[w]||(window.__VW?window.__VW.kind(w):'blade');}
function tkSyLook(d,st,h){
 const key=st.world+st.role+st.fem+(st.lord?1:0)+(h&&h.job||'');if(d.__tksyL&&d.__tksyL.key===key)return d.__tksyL.L;
 const VW=window.__VW,p=Object.assign({},VW.look(d)),hs=tkSyHash(st.name+(d.id||'')),R=st.role,wd=st.world;
 const cd=(typeof CASTD!=='undefined')?CASTD.find(x=>x.name===((VW.alias||{})[st.name]||st.name)):null;
 const camp=(d.pr&&d.pr.c)||'';
 const L={p,world:wd,role:R,fem:st.fem,hs,key,camp,legs:'hakama',body:'kimono',sleeve:'kimono',over:'',head:'none',crest:'',back:'',lantern:0,charm:0,beardOK:!st.fem};
 p.fem=st.fem?1:0;if(st.fem){p.beard='';if(p.style==='short'||p.style==='spiky'||p.style==='topknot')p.style='long';}
 const A=tkSyHex(p.a),B=tkSyHex(p.b,'#d8b040');
 L.gold='#d8b04a';L.skin=p.skin;
 if(wd==='三國'){
  const capeC={魏:'#1d1b24',蜀:'#9c2420',吳:'#b2321f',群雄:'#4a1c2a'}[camp]||(cd&&cd.cape)||'#9c2420';
  L.metal='#5b544c';L.lace='#a0281f';L.under='#8e2320';L.trim='#1a1416';
  if(R==='general'||R==='soldier'){L.legs='cn';L.body='cnlam';L.sleeve='pibo';L.over=R==='general'?'cape':'';L.cape=cd&&cd.cape?cd.cape:capeC;L.capeIn='#e6d8b8';
   L.head=st.lord?'guan':R==='soldier'?'ze':'doumou';L.plume=hs%4===0?'#e8e2d0':'#c41e1e';L.metal=tkSyMix('#5b544c',A,.18);if(cd&&cd.a)L.metal=tkSyMix('#5b544c',cd.a,.35);
   if(cd&&cd.h==='feather')L.head='pheasant';if(cd&&(cd.h==='cap'))L.head='greencap';if(cd&&cd.h==='band'&&!st.lord)L.head='doumou';
   if(st.fem){L.head='bunhelm';}}
  else if(R==='lady'){L.legs='robe';L.body='robe';L.sleeve='wide';L.over='shawl';L.head='bun';L.robe=['#b8304a','#3a7a6a','#c86a8a','#6a3a8a','#e0c8a0'][hs%5];L.trim='#2a1018';L.shawl='rgba(240,220,235,.55)';L.hem=-2;}
  else if(R==='taoist'){L.legs='robe';L.body='robe';L.sleeve='wide';L.head='daoguan';L.robe='#cfd2d6';L.trim='#2a2c36';L.hem=-4;}
  else if(R==='commoner'||R==='merchant'||R==='smith'||R==='kid'||R==='pirate'||R==='ninja'){L.legs='cnpants';L.body='short';L.sleeve='kimono';L.head=R==='ninja'?'cnmask':'ze';L.robe=R==='ninja'?'#25252c':['#6a5a3a','#3a4a5a','#5a3a2a','#4a5a3a'][hs%4];L.trim='#1a1416';}
  else{// 謀士・文官・醫者
   L.legs='robe';L.body='robe';L.sleeve='wide';L.head=st.lord?'guan':(hs%3===0?'guan':'lunjin');if(/諸葛亮/.test(st.name))L.head='lunjin';
   L.robe=/諸葛亮/.test(st.name)?'#ece8da':['#ece8da','#2c3a58','#d9cfb2','#3a4636','#5c2a2a','#e2dccc'][hs%6];L.trim='#18161c';L.hem=-4;}
  if(st.lord&&L.body==='cnlam'){L.over='cape';}
 }else if(wd==='戰國'){
  const red=TKSY_RED.test(camp+st.name);
  L.metal=red?'#8e2420':'#34323c';L.lace=red?'#e8c86a':tkSySh(A,.32);L.under='#2a2830';L.trim='#121014';
  if(R==='general'||R==='soldier'){L.legs='jp';L.body='do';L.sleeve='osode';L.head='kabuto';
   const ch=cd&&cd.h;L.crest=ch==='horns'?'kuwagata':ch==='crescent'?'crescent':ch==='antler'?'antler':ch==='lion'?'lion':ch==='hood'?'':['kuwagata','sun','kuwagata','crescent','fan','none'][hs%6];
   if(R==='general'&&(hs%3!==2||st.lord||cd)){L.over='jinbaori';L.jin=red?'#a01c18':(cd&&cd.cape&&!/^#[0-3]/.test(cd.cape)?cd.cape:tkSySh(A,-.1));}else{L.back='sashimono';}
   if(R==='soldier'){L.back='sashimono';L.over='';L.crest='none';}
   L.mon=(camp||st.name||'武')[0];L.flag=red?'#b0201a':tkSyMix(A,'#f4f0e6',.15);
   if(st.fem){L.head='hachimaki';L.crest='';}
   if(/本多忠勝/.test(st.name))L.crest='antler';if(/伊達政宗/.test(st.name))L.crest='crescent';if(/武田信玄/.test(st.name))L.crest='lion';if(/真田/.test(st.name))L.crest='kuwagata';if(/上杉謙信/.test(st.name)){L.head='zukin';}}
  else if(R==='ninja'){L.legs='ninja';L.body='ninja';L.sleeve='tight';L.head='mask';L.robe='#24262e';L.scarf=st.fem?'#b0304a':'#7a1a1a';}
  else if(R==='ronin'){L.legs='hakama';L.body='kimono';L.sleeve='kimono';L.head=hs%2?'kasa':'ronin';L.robe=['#5a5048','#3a4250','#4a3a3a'][hs%3];L.hakama='#2c2a30';}
  else if(R==='monk'){L.legs='hakama';L.body='kimono';L.sleeve='wide';L.over='kesa';L.head=L.p.w==='naginata'||hs%2?'zukin':'bald';L.robe='#2a2a2e';L.hakama='#2a2a2e';L.kesa='#b8862a';}
  else if(R==='tea'){L.legs='hakama';L.body='kimono';L.sleeve='wide';L.over='haori';L.head='sosho';L.robe='#4a3e30';L.haori='#1e1a18';L.hakama='#3a3a34';}
  else if(R==='courtier'){L.legs='sash';L.body='kari';L.sleeve='kari';L.head='eboshi';L.robe=['#e8e0cc','#6a3a6a','#3a5a7a'][hs%3];L.hakama='#6a2a4a';}
  else if(R==='pirate'){L.legs='hakama';L.body='kimono';L.sleeve='kimono';L.head='hachimaki';L.robe='#2a4a6a';L.hakama='#2a2a34';L.open=1;}
  else if(R==='lady'||R==='performer'){L.legs='robe';L.body='kimono';L.sleeve='furisode';L.over='uchikake';L.head='longhair';L.robe=['#a82a3a','#2a4a7a','#6a2a6a','#c8783a'][hs%4];L.uchi=['#1a1420','#8a1a2a','#e8dcc8','#2a3a2a'][hs%4];L.hem=-2;p.fem=1;}
  else if(R==='kid'){L.legs='hakama';L.body='kimono';L.sleeve='kimono';L.head='chonmage';L.robe='#a86a3a';L.hakama='#4a3a2a';}
  else{// 文官・商人・醫者・鍛冶・路人
   L.legs='hakama';L.body='kimono';L.sleeve='kimono';L.over=R==='scholar'||R==='merchant'?'haori':'';L.head=R==='doctor'?'sosho':'chonmage';
   L.robe=['#4a5a6a','#6a5a3a','#3a4a3a','#5a3a3a'][hs%4];L.haori='#24201e';L.hakama=['#3a3a44','#4a4030','#2a3440'][hs%3];if(R==='smith'){L.over='';L.robe='#5a5048';L.head='hachimaki';}}
 }else{// 燈守
  L.lantern=1;L.charm=1;L.robe=A;L.lining='#efe4c8';L.hakama=tkSyHex(d.leg||'#2a2234');L.flame='#f08a2a';
  if(R==='miko'){L.legs='redhakama';L.body='miko';L.sleeve='kari';L.head=p.fem?'miko':'eboshi';L.lantern=1;p.fem=p.fem||(R==='miko'&&st.fem)?1:0;}
  else if(R==='ninja'){L.legs='ninja';L.body='ninja';L.sleeve='tight';L.head='mask';L.robe='#22242e';L.scarf=A;L.lantern=0;}
  else if(R==='elder'){L.legs='sash';L.body='kari';L.sleeve='kari';L.head='eboshi';L.robe='#e6dcc4';L.lining='#c8b890';p.hair='#e8e6e0';p.hairHi='#ffffff';}
  else if(R==='merchant'||R==='kid'||R==='smith'||R==='commoner'||R==='pirate'||R==='doctor'||R==='tea'){L.legs='hakama';L.body='kimono';L.sleeve='kimono';L.head=R==='kid'?'none':R==='smith'||R==='pirate'?'hachimaki':'chonmage';L.robe=tkSySh(A,-.15);L.hakama='#3a3040';L.lantern=R==='merchant'?1:0;L.charm=0;}
  else{// 除魔師（燈守一族）
   L.legs='sash';L.body='kari';L.sleeve='kari';
   L.head=d.id==='gen'||(p.w==='staff'&&!st.fem)?'eboshi':(p.h==='band'||p.h===''?'hachimaki':p.h==='kabuto'?'lantkabuto':p.h==='crown'?'miko':'hachimaki');if(d.id==='aoi')L.head='hachimaki';if(d.id==='mai')L.head='miko';if(d.id==='tetsu'||d.id==='gou')L.head=d.id==='gou'?'lantkabuto':'hachimaki';
   if(st.fem&&L.head==='eboshi')L.head='miko';}
 }
 L.w=tkSyWeaponFor(st,p,d,cd);
 if(L.legs==='robe'&&L.hem==null)L.hem=-4;
 if(!L.beardOK)p.beard='';
 if(L.head==='bald'){p.hair=tkSySh(p.skin,-.06);p.hairHi=tkSySh(p.skin,.1);p.style='none';p.beard='';}
 if(/^(kabuto|doumou|mask|zukin|kasa|eboshi|lantkabuto|bunhelm|pheasant)$/.test(L.head)&&p.style==='spiky')p.style='short';
 if(L.head==='chonmage'||L.head==='sosho'||L.head==='eboshi'||L.head==='kasa')p.style=p.fem?'long':'none';
 if(L.head==='longhair'||L.head==='miko'||L.head==='bun')p.style=L.head==='bun'?'none':'long';
 d.__tksyL={key,L};return L;}
// ---------- 3. 向量繪圖 ----------
function tkSyPoly(c,pts,f,st,lw){c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();if(f){c.fillStyle=f;c.fill();}if(st){c.strokeStyle=st;c.lineWidth=lw||1.2;c.stroke();}}
function tkSyLin(c,x1,y1,x2,y2,w,col){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
function tkSyLG(c,x1,x2,a,b){const g=c.createLinearGradient(x1,0,x2,0);g.addColorStop(0,a);g.addColorStop(1,b);return g;}
function tkSyVG(c,y1,y2,a,b){const g=c.createLinearGradient(0,y1,0,y2);g.addColorStop(0,a);g.addColorStop(1,b);return g;}
const TKSY_OL='rgba(16,8,12,.78)';
// 武器（握把在原點、尖端朝 -y）；新增：劍(jian) 戟(ji) 素槍(yari) 弓(yumi) 羽扇(feather) 金碎棒(kanabo) 忍刀 錫杖 御幣 杖
function tkSyWeapon(c,L,w,el,t,atk){const VW=window.__VW,p=L.p;
 const steel=(x0,x1)=>{const g=c.createLinearGradient(x0,0,x1,0);g.addColorStop(0,'#ffffff');g.addColorStop(.5,'#cdd6e2');g.addColorStop(1,'#7f8ca0');return g;};
 const shaft=(a,b,col)=>{tkSyLin(c,0,a,0,b,5.2,'#1a1014');tkSyLin(c,0,a,0,b,3.4,col||'#6a4426');};
 const tassel=(x,y,col,len)=>{const s=Math.sin(t*4+x);c.strokeStyle=col;c.lineWidth=1.6;for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-6+i*1.5+s*3,y+len*.5,x-8+i*2+s*6,y+len);c.stroke();}c.fillStyle=L.gold||'#d8b04a';c.beginPath();c.arc(x,y,2.4,0,7);c.fill();};
 if(w==='none')return;
 if(w==='jian'){tkSyLin(c,0,14,0,-2,6,'#1a1014');tkSyLin(c,0,13,0,-2,4,'#4a1c1c');c.fillStyle=L.gold||'#d8b04a';c.beginPath();c.arc(0,15,3,0,7);c.fill();tassel(0,16,'#c41e1e',16);
  tkSyPoly(c,[[-9,-1],[9,-1],[6,-5],[-6,-5]],L.gold||'#d8b04a','#3a2a10',1);
  tkSyPoly(c,[[-3,-5],[3,-5],[3,-94],[0,-104],[-3,-94]],steel(-3,3),'#2a2e38',1.1);tkSyLin(c,0,-8,0,-96,1,'rgba(90,100,120,.9)');
  if(atk){c.save();c.globalAlpha*=.5;tkSyLin(c,0,-10,0,-100,7,el);c.restore();}return;}
 if(w==='ninjato'){tkSyLin(c,0,12,0,-2,5,'#1a1014');for(let i=0;i<3;i++)tkSyLin(c,-2,9-i*4,2,7-i*4,1,'#6a6a7a');tkSyPoly(c,[[-6,-1],[6,-1],[6,-5],[-6,-5]],'#2a2a30','#000',1);
  tkSyPoly(c,[[-2.4,-5],[2.4,-5],[2.4,-66],[0,-72],[-2.4,-66]],steel(-2,2),'#2a2e38',1);return;}
 if(w==='ji'||w==='yari'||w==='shakujo'||w==='gohei'||w==='cane'){
  if(w==='cane'){shaft(66,-60,'#7a5a34');c.fillStyle='#5a3a1e';c.beginPath();c.arc(0,-62,4,0,7);c.fill();return;}
  if(w==='gohei'){shaft(30,-70,'#e8dcc0');for(const sd of[-1,1]){c.save();c.translate(0,-66);for(let k=0;k<4;k++){const y=k*7,sw=Math.sin(t*3+k)*2;tkSyPoly(c,[[0,y],[sd*7+sw,y+2],[sd*3+sw,y+5],[sd*9+sw,y+8]],'#fbf8ee','#b8b0a0',.6);}c.restore();}c.fillStyle=L.gold||'#d8b04a';c.fillRect(-3,-72,6,5);return;}
  shaft(70,-118,w==='yari'?'#1a1418':w==='shakujo'?'#5a3a22':'#6a4426');
  if(w==='yari'){c.fillStyle='#c8a040';c.fillRect(-3.2,-122,6.4,8);c.fillRect(-3.2,64,6.4,6);tkSyPoly(c,[[0,-170],[-4,-150],[-3.2,-122],[3.2,-122],[4,-150]],steel(-4,4),'#2a2e38',1.1);tkSyLin(c,0,-164,0,-126,1,'#fff');return;}
  if(w==='shakujo'){c.strokeStyle='#c8a040';c.lineWidth=2.6;c.beginPath();c.ellipse(0,-132,10,15,0,0,7);c.stroke();c.beginPath();c.moveTo(0,-147);c.lineTo(0,-118);c.stroke();for(let i=0;i<6;i++){const a=i/6*Math.PI*2+Math.sin(t*5)*.1;c.beginPath();c.arc(Math.cos(a)*10,-132+Math.sin(a)*15,2.4,0,7);c.stroke();}return;}
  // 戟：槍尖＋月牙側刃＋紅纓
  c.fillStyle=L.gold||'#d8b04a';c.fillRect(-3.2,-118,6.4,6);tkSyPoly(c,[[0,-168],[-5.5,-140],[-3,-120],[3,-120],[5.5,-140]],steel(-6,6),'#2a2e38',1.2);
  c.beginPath();c.moveTo(3,-136);c.quadraticCurveTo(26,-150,24,-122);c.quadraticCurveTo(16,-130,3,-124);c.closePath();c.fillStyle=steel(2,24);c.fill();c.strokeStyle='#2a2e38';c.lineWidth=1.1;c.stroke();
  c.fillStyle='#c41e1e';const s=Math.sin(t*4);c.beginPath();c.moveTo(-3,-116);c.quadraticCurveTo(-16+s*5,-100,-11+s*7,-82);c.lineTo(3,-108);c.fill();return;}
 if(w==='yumi'){c.strokeStyle='#120c0e';c.lineWidth=6;c.beginPath();c.moveTo(0,-128);c.quadraticCurveTo(-26,-40,-4,4);c.quadraticCurveTo(-2,30,2,52);c.stroke();c.strokeStyle='#3a1a14';c.lineWidth=3.6;c.stroke();
  c.strokeStyle='#e8e0c8';c.lineWidth=3;c.beginPath();c.moveTo(-6,-10);c.lineTo(-6,6);c.stroke();const pull=atk?0:(p.__draw?-26:0);c.strokeStyle='#f4eedc';c.lineWidth=1.2;c.beginPath();c.moveTo(0,-128);c.lineTo(8-pull,0);c.lineTo(2,52);c.stroke();return;}
 if(w==='feather'){tkSyLin(c,0,14,0,-10,4,'#3a2414');c.fillStyle=L.gold||'#d8b04a';c.fillRect(-3,-12,6,4);
  c.save();c.translate(0,-12);c.rotate(Math.sin(t*1.6)*.08);const g=c.createLinearGradient(0,0,0,-56);g.addColorStop(0,'#d8d2c4');g.addColorStop(1,'#ffffff');c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-24,-10,-22,-48,0,-60);c.bezierCurveTo(22,-48,24,-10,0,0);c.fillStyle=g;c.fill();c.strokeStyle='#8a8070';c.lineWidth=1;c.stroke();
  for(let i=-3;i<=3;i++){c.strokeStyle='rgba(120,110,90,.55)';c.lineWidth=.8;c.beginPath();c.moveTo(0,-2);c.quadraticCurveTo(i*6,-30,i*4.5,-54+Math.abs(i)*3);c.stroke();}c.fillStyle='#2a2a30';c.beginPath();c.ellipse(0,-4,5,3,0,0,7);c.fill();c.restore();return;}
 if(w==='kanabo'){shaft(26,-30,'#3a2414');const g=c.createLinearGradient(-9,0,9,0);g.addColorStop(0,'#5a5a64');g.addColorStop(.5,'#2a2a30');g.addColorStop(1,'#141418');tkSyPoly(c,[[-5,-30],[5,-30],[9,-106],[0,-114],[-9,-106]],g,'#000',1.2);
  c.fillStyle='#c8c8d0';for(let r=0;r<6;r++)for(const sx of[-1,0,1]){c.beginPath();c.arc(sx*(5+r*.6),-40-r*12-(sx?0:6),1.8,0,7);c.fill();}return;}
 try{VW.weapon(c,p,w,el,t,atk);}catch(e){}}
// 燈籠（腰間）
function tkSyLantern(c,x,y,t,s){c.save();c.translate(x,y);c.rotate(Math.sin(t*2.1)*.12);s=s||1;c.scale(s,s);
 tkSyLin(c,0,-12,0,0,1.6,'#3a2414');const gl=c.createRadialGradient(0,12,2,0,12,26);gl.addColorStop(0,'rgba(255,200,110,.55)');gl.addColorStop(1,'rgba(255,170,80,0)');c.fillStyle=gl;c.beginPath();c.arc(0,12,26,0,7);c.fill();
 c.fillStyle='#2a1a12';c.fillRect(-6,0,12,3);c.fillRect(-6,21,12,3);const g=c.createLinearGradient(-8,0,8,0);g.addColorStop(0,'#e8902a');g.addColorStop(.5,'#ffe6a0');g.addColorStop(1,'#d8702a');
 c.beginPath();c.moveTo(-6,3);c.bezierCurveTo(-11,8,-11,16,-6,21);c.lineTo(6,21);c.bezierCurveTo(11,16,11,8,6,3);c.closePath();c.fillStyle=g;c.fill();c.strokeStyle='rgba(120,50,10,.7)';c.lineWidth=.8;for(const yy of[8,12,16]){c.beginPath();c.moveTo(-9,yy);c.lineTo(9,yy);c.stroke();}
 c.fillStyle='#b8321e';c.font='900 7px serif';c.textAlign='center';c.textBaseline='middle';c.fillText('燈',0,12.5);c.restore();}
// 頭部（呼叫原本臉部再疊頭飾）
function tkSyHead(c,L,t,ps,d){const VW=window.__VW,p=L.p,H=L.head,sw=Math.sin(t*2.3+(p.seed||0));
 const metalG=(col,y1,y2)=>tkSyVG(c,y1,y2,tkSySh(col,.25),tkSySh(col,-.45));
 const helm=/^(doumou|kabuto|mask|zukin|lantkabuto|bunhelm|pheasant|cnmask|bald)$/.test(H);
 // 頭後的頭盔部件
 if(H==='doumou'||H==='bunhelm'||H==='pheasant'){tkSyPoly(c,[[-15,-8],[-3,-8],[-1,8],[-6,17],[-19,14],[-20,0]],metalG(L.metal,-8,17),TKSY_OL,1.1);for(let i=0;i<4;i++)tkSyLin(c,-18,-2+i*4.5,-3,-2+i*4.5,.8,'rgba(0,0,0,.45)');c.fillStyle=L.lace;for(let i=0;i<4;i++)c.fillRect(-12,-1+i*4.5,2,2);}
 if(H==='kabuto'||H==='lantkabuto'){for(let i=0;i<3;i++){tkSyPoly(c,[[-14,-9+i*6],[-5,-8+i*6],[-6,-2+i*6],[-24-i*2,0+i*6.5],[-22-i*2,-6+i*6]],metalG(L.metal,-9+i*6,i*6),TKSY_OL,1);tkSyLin(c,-22-i*2,-3+i*6,-6,-5+i*6,1.4,L.lace);}}
 if(H==='mask'||H==='cnmask'){const s2=Math.sin(t*3.2);c.fillStyle=H==='mask'?(L.robe||'#24262e'):'#2a2a30';for(const o of[0,5]){c.beginPath();c.moveTo(-13,-6+o);c.quadraticCurveTo(-24,-4+o+s2*2,-34+s2*4,2+o+s2*3);c.lineTo(-31+s2*4,6+o+s2*3);c.quadraticCurveTo(-20,2+o,-12,0+o);c.closePath();c.fill();}}
 if(H==='lunjin'){const s2=Math.sin(t*2.6);c.strokeStyle='#22283a';c.lineWidth=3;for(const o of[0,4]){c.beginPath();c.moveTo(-12,-12+o);c.quadraticCurveTo(-22,-4+o+s2*2,-30+s2*3,10+o+s2*3);c.stroke();}}
 // 臉與頭髮（原繪圖）
 const p2=Object.assign({},p,{h:helm?'hood':''});if(helm){p2.a=H==='zukin'?'#ece6d6':H==='bald'?p.hair:H==='mask'?(L.robe||'#24262e'):L.metal||'#2a2a30';if(H==='bald')p2.h='';}
 VW.head(c,p2,t,ps,d);
 const fem=p.fem;
 // 頭飾
 if(H==='doumou'||H==='bunhelm'||H==='pheasant'){
  c.beginPath();c.moveTo(-15,-5);c.bezierCurveTo(-17,-22,-7,-31,2,-32);c.bezierCurveTo(11,-31,17,-21,15,-6);c.closePath();c.fillStyle=metalG(L.metal,-32,-4);c.fill();c.strokeStyle=TKSY_OL;c.lineWidth=1.2;c.stroke();
  for(let i=-2;i<=2;i++){c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.9;c.beginPath();c.moveTo(1+i*1.5,-31);c.quadraticCurveTo(1+i*6,-20,1+i*7.5,-6);c.stroke();}
  c.fillStyle='rgba(255,255,255,.22)';c.beginPath();c.ellipse(-4,-22,3,6,.4,0,7);c.fill();
  tkSyPoly(c,[[-15,-8],[15,-9],[16,-5],[13,-3],[-15,-4]],L.gold,'#3a2a10',.9);tkSyPoly(c,[[9,-9],[16,-9],[13,-1]],L.gold,'#3a2a10',.8);
  c.fillStyle=L.gold;c.beginPath();c.moveTo(-1,-32);c.lineTo(5,-32);c.lineTo(4,-37);c.lineTo(0,-37);c.closePath();c.fill();tkSyLin(c,2,-37,2,-44,1.6,L.gold);
  if(H==='pheasant'){for(const sd of[-1,1]){c.strokeStyle='#7a2a1a';c.lineWidth=2.6;c.beginPath();c.moveTo(2,-40);c.quadraticCurveTo(sd*12-6,-80-sw*3,sd*26-12+sw*6,-104);c.stroke();c.strokeStyle='#e8d080';c.lineWidth=.9;c.stroke();}}
  else{c.fillStyle=L.plume;for(let i=0;i<7;i++){const k=i/6,sx=Math.sin(t*3+i)*2;c.beginPath();c.moveTo(0,-41);c.quadraticCurveTo(-8-k*4+sx,-46+k*4,-14-k*10+sx*1.5,-30+k*18);c.lineTo(-11-k*10+sx*1.5,-30+k*18);c.quadraticCurveTo(-5,-40,2,-40);c.closePath();c.fill();}
   c.fillStyle=tkSySh(L.plume,.2);c.beginPath();c.arc(2,-42,4,0,7);c.fill();}
  if(H==='bunhelm'){c.fillStyle=p.hair;c.beginPath();c.moveTo(-14,-4);c.quadraticCurveTo(-24,14,-16+sw*2,40);c.lineTo(-8,10);c.closePath();c.fill();}}
 else if(H==='guan'){c.fillStyle=p.hair;c.beginPath();c.ellipse(-1,-21,6,5,-.2,0,7);c.fill();
  tkSyPoly(c,[[-8,-18],[7,-20],[9,-31],[-6,-33]],'#141216','#d8b04a',1.1);tkSyPoly(c,[[-6,-33],[9,-31],[12,-35],[-4,-38]],'#1e1a20','#d8b04a',1);
  tkSyLin(c,-12,-25,15,-27,1.8,L.gold);c.fillStyle=L.gold;c.beginPath();c.arc(-12,-25,1.8,0,7);c.arc(15,-27,1.8,0,7);c.fill();
  c.strokeStyle='#2a1a20';c.lineWidth=1.1;c.beginPath();c.moveTo(-5,-18);c.quadraticCurveTo(-8,0,-3,14);c.moveTo(8,-19);c.quadraticCurveTo(10,0,7,15);c.stroke();}
 else if(H==='lunjin'){c.beginPath();c.moveTo(-14,-3);c.bezierCurveTo(-18,-20,-8,-30,3,-29);c.bezierCurveTo(12,-28,16,-20,14,-8);c.quadraticCurveTo(2,-12,-14,-3);c.fillStyle=tkSyVG(c,-30,-4,'#3a4560','#1a2032');c.fill();c.strokeStyle=TKSY_OL;c.lineWidth=1;c.stroke();
  c.strokeStyle='rgba(160,180,220,.35)';c.lineWidth=.9;for(let i=0;i<3;i++){c.beginPath();c.moveTo(-10+i*3,-8-i*2);c.quadraticCurveTo(0,-22-i*2,12-i,-12-i*3);c.stroke();}
  c.fillStyle='#1a2032';c.beginPath();c.ellipse(-13,-12,4,3,.5,0,7);c.fill();}
 else if(H==='daoguan'){c.fillStyle=p.hair;c.beginPath();c.ellipse(0,-22,6,5,0,0,7);c.fill();tkSyPoly(c,[[-5,-22],[5,-23],[3,-31],[-3,-31]],'#2a2a30','#d8b04a',1);tkSyLin(c,-8,-26,10,-27,1.6,'#e8dcc0');}
 else if(H==='ze'){c.beginPath();c.moveTo(-13,-4);c.bezierCurveTo(-15,-20,-4,-26,4,-25);c.bezierCurveTo(12,-24,15,-16,13,-9);c.lineTo(-13,-4);c.fillStyle=tkSyVG(c,-26,-4,'#7a2a22','#3a1410');c.fill();c.strokeStyle=TKSY_OL;c.lineWidth=1;c.stroke();tkSyPoly(c,[[-14,-14],[-6,-22],[-5,-12]],'#5a1a14');}
 else if(H==='cnmask'){c.beginPath();c.moveTo(-6,2);c.lineTo(14,1.5);c.lineTo(15,5);c.quadraticCurveTo(12,15,3,17);c.quadraticCurveTo(-8,15,-10,6);c.closePath();c.fillStyle='#2a2a30';c.fill();
  c.beginPath();c.moveTo(-14,-2);c.bezierCurveTo(-16,-20,-5,-27,4,-26);c.bezierCurveTo(12,-25,15,-17,13,-8);c.lineTo(-14,-2);c.fillStyle='#2a2a30';c.fill();}
 else if(H==='kabuto'||H==='lantkabuto'){const M=L.metal||'#1e1c22';
  c.beginPath();c.moveTo(-15,-7);c.bezierCurveTo(-16,-24,-6,-29,2,-29);c.bezierCurveTo(11,-29,17,-22,15,-8);c.closePath();c.fillStyle=metalG(M,-29,-7);c.fill();c.strokeStyle=TKSY_OL;c.lineWidth=1.2;c.stroke();
  for(let i=-3;i<=3;i++){c.strokeStyle=i%2?'rgba(0,0,0,.45)':'rgba(255,255,255,.18)';c.lineWidth=1;c.beginPath();c.moveTo(1+i*.8,-29);c.quadraticCurveTo(1+i*5,-20,1+i*6.5,-8);c.stroke();}
  c.fillStyle='#c8a040';c.beginPath();c.arc(1,-29,2.2,0,7);c.fill();
  tkSyPoly(c,[[0,-9],[16,-10],[20,-5],[3,-6]],tkSySh(M,-.2),'#c8a040',1);
  tkSyPoly(c,[[-3,-10],[-12,-15],[-15,-6],[-6,-4]],tkSySh(M,.05),'#c8a040',1.1);c.fillStyle='#c8a040';c.beginPath();c.arc(-10,-9,1.6,0,7);c.fill();
  const cr=H==='lantkabuto'?'lantern':L.crest;c.save();c.translate(9,-14);
  if(cr==='kuwagata'){c.strokeStyle='#e8c050';c.lineCap='round';for(const[sd,lw]of[[-1,3],[1,4]]){c.lineWidth=lw;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(sd*6,-14,sd*14+2,-34);c.stroke();}tkSyPoly(c,[[-4,2],[4,2],[3,-6],[-3,-6]],'#e8c050','#7a5a1a',.8);}
  else if(cr==='crescent'){c.strokeStyle='#e8c050';c.lineWidth=3.2;c.beginPath();c.arc(-2,6,26,1.18*Math.PI,1.92*Math.PI);c.stroke();}
  else if(cr==='sun'){const g=c.createRadialGradient(0,-10,1,0,-10,8);g.addColorStop(0,'#fff0b0');g.addColorStop(1,'#d8a030');c.fillStyle=g;c.beginPath();c.arc(0,-10,7.5,0,7);c.fill();c.fillStyle='#c41e1e';c.beginPath();c.arc(0,-10,3.6,0,7);c.fill();}
  else if(cr==='antler'){for(const[lw,col]of[[4.6,'#c8b890'],[2.6,'#2a2418']]){c.strokeStyle=col;c.lineWidth=lw;for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*2,0);c.lineTo(sd*8,-24);c.moveTo(sd*5,-12);c.lineTo(sd*18,-18);c.moveTo(sd*8,-24);c.lineTo(sd*14,-36);c.stroke();}}}
  else if(cr==='lion'){c.fillStyle='#f4f0e8';c.beginPath();c.moveTo(-6,-2);for(let i=0;i<8;i++)c.lineTo(-6-i*3+sw,-16-(i%2)*6+i*2);c.quadraticCurveTo(-34,6,-30+sw*3,44);c.lineTo(-14,14);c.closePath();c.fill();tkSyPoly(c,[[-2,2],[4,2],[2,-10]],'#e8c050');}
  else if(cr==='fan'){c.fillStyle='#e8c050';c.beginPath();c.moveTo(0,2);c.arc(0,2,14,-2.4,-.7);c.closePath();c.fill();c.fillStyle='#c41e1e';c.beginPath();c.arc(0,-6,3,0,7);c.fill();}
  else if(cr==='lantern'){tkSyLantern(c,0,-22,t,.7);}
  c.restore();}
 else if(H==='mask'){c.beginPath();c.moveTo(-5,1.5);c.lineTo(14,1.2);c.lineTo(15.5,5);c.quadraticCurveTo(12,15,3,17);c.quadraticCurveTo(-8,15,-10,6);c.closePath();c.fillStyle=L.robe||'#24262e';c.fill();c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=.8;c.stroke();
  c.beginPath();c.moveTo(-15,2);c.bezierCurveTo(-17,-20,-5,-27,4,-26);c.bezierCurveTo(12,-25,16,-17,14,-6);c.lineTo(1,-5);c.lineTo(-15,2);c.fillStyle=L.robe||'#24262e';c.fill();
  tkSyLin(c,-12,-7,14,-8,2.2,'rgba(160,160,180,.35)');}
 else if(H==='zukin'){c.beginPath();c.moveTo(-6,1.5);c.lineTo(14,1.5);c.lineTo(15.5,5);c.quadraticCurveTo(12,15,3,17);c.quadraticCurveTo(-8,15,-10,6);c.closePath();c.fillStyle='#ece6d6';c.fill();
  c.beginPath();c.moveTo(-16,6);c.bezierCurveTo(-19,-20,-5,-28,4,-27);c.bezierCurveTo(13,-26,17,-17,14,-5);c.lineTo(0,-5);c.lineTo(-16,6);c.fillStyle=tkSyVG(c,-28,6,'#f6f2e6','#c8c0ac');c.fill();c.strokeStyle='rgba(80,70,50,.45)';c.lineWidth=.9;c.stroke();
  for(let i=0;i<3;i++){c.beginPath();c.moveTo(-12+i*3,-16+i*3);c.quadraticCurveTo(0,-22+i*4,12,-14+i*3);c.stroke();}
  if(L.role==='general'||L.world==='戰國'&&/上杉/.test(L.camp)){c.fillStyle='#ece6d6';c.beginPath();c.moveTo(-14,4);c.quadraticCurveTo(-22,16,-16+sw*2,30);c.lineTo(-8,10);c.fill();}}
 else if(H==='kasa'){c.fillStyle='rgba(0,0,0,.38)';c.beginPath();c.ellipse(6,-5,13,6,0,0,7);c.fill();
  c.beginPath();c.moveTo(-34,-4);c.quadraticCurveTo(-12,-24,3,-36);c.quadraticCurveTo(18,-24,38,-6);c.quadraticCurveTo(4,-12,-34,-4);c.fillStyle=tkSyVG(c,-36,-4,'#e8cf8a','#9a7a3a');c.fill();c.strokeStyle='#5a3a14';c.lineWidth=1.1;c.stroke();
  c.strokeStyle='rgba(90,60,20,.5)';c.lineWidth=.7;for(let i=-4;i<=4;i++){c.beginPath();c.moveTo(3,-35);c.lineTo(3+i*8.5,-8+Math.abs(i)*.6);c.stroke();}tkSyLin(c,-6,-6,6,14,.8,'#3a2a14');}
 else if(H==='ronin'){c.fillStyle=p.hair;c.beginPath();c.ellipse(-8,-20,5,4,-.4,0,7);c.fill();tkSyLin(c,-12,-18,-26+sw*2,-4,3,p.hair);c.fillStyle='#e8e0d0';c.fillRect(-11,-21,4,3);}
 else if(H==='chonmage'||H==='sosho'){
  if(H==='chonmage'&&!fem){c.fillStyle=tkSyMix(p.skin,'#8a9aa8',.28);c.beginPath();c.ellipse(4,-17,8,4.5,-.1,0,7);c.fill();c.fillStyle=p.hair;c.beginPath();c.moveTo(-8,-19);c.quadraticCurveTo(0,-27,10,-23);c.lineTo(9,-20.5);c.quadraticCurveTo(0,-23,-7,-17);c.closePath();c.fill();c.fillStyle='#f4ecd8';c.fillRect(-5,-22,2.4,3);}
  if(H==='sosho'){c.beginPath();c.moveTo(-14,-4);c.bezierCurveTo(-17,-20,-6,-27,4,-26);c.bezierCurveTo(13,-25,16,-16,14,-8);c.quadraticCurveTo(0,-11,-14,-4);c.fillStyle=tkSyVG(c,-27,-4,'#5a4a3a','#2a2018');c.fill();c.strokeStyle=TKSY_OL;c.lineWidth=1;c.stroke();tkSyLin(c,-10,-18,10,-21,1,'rgba(255,255,255,.18)');}}
 else if(H==='eboshi'){c.beginPath();c.moveTo(-10,-15);c.quadraticCurveTo(-16,-34,-12,-50);c.quadraticCurveTo(-4,-52,2,-46);c.quadraticCurveTo(10,-30,10,-18);c.closePath();c.fillStyle=tkSyLG(c,-14,10,'#2a2830','#0c0b10');c.fill();c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=1;c.stroke();
  tkSyLin(c,-11,-34,4,-36,1,'rgba(255,255,255,.22)');tkSyLin(c,-9,-15,10,-18,2,'#0c0b10');if(L.world==='燈守'){c.fillStyle='#f0b44c';c.beginPath();c.arc(-3,-30,2.6,0,7);c.fill();}
  c.strokeStyle='#e8e0d0';c.lineWidth=1;c.beginPath();c.moveTo(-8,-16);c.quadraticCurveTo(-9,2,-3,15);c.stroke();}
 else if(H==='hachimaki'){c.fillStyle=L.world==='燈守'?'#f4efe2':'#f4efe2';c.save();c.rotate(-.12);c.fillRect(-13,-11,27,4.4);c.fillStyle=L.world==='燈守'?'#e8702a':'#c41e1e';c.fillRect(-13,-9.5,27,1.4);c.restore();
  c.strokeStyle=L.world==='燈守'?'#e8702a':'#f4efe2';c.lineWidth=2.6;c.beginPath();c.moveTo(-12,-8);c.quadraticCurveTo(-22,-5+sw*3,-31,2+sw*5);c.moveTo(-12,-7);c.quadraticCurveTo(-20,1+sw*2,-27,10+sw*4);c.stroke();
  if(L.world==='燈守'){c.fillStyle='#ffd27a';c.beginPath();c.arc(-31,3+sw*5,2.2,0,7);c.fill();}}
 else if(H==='miko'){c.fillStyle='#fbf8f0';c.fillRect(-19,14,8,5);c.fillStyle='#c41e1e';c.fillRect(-19,16,8,1.4);tkSyLin(c,-15,19,-16+sw,30,1.6,'#fbf8f0');
  c.fillStyle='#e8c050';c.beginPath();c.arc(-6,-19,2.6,0,7);c.fill();c.fillStyle='#e85a6a';for(let i=0;i<3;i++){c.beginPath();c.arc(-9+i*3,-22+i,1.6,0,7);c.fill();}}
 else if(H==='bun'){c.fillStyle=p.hair;c.strokeStyle=p.hairHi||'#3a2a2a';c.lineWidth=1;for(const[bx,by,r]of[[-6,-26,6],[5,-28,5.5]]){c.beginPath();c.ellipse(bx,by,r,r*1.15,0,0,7);c.fill();c.stroke();}
  tkSyLin(c,-14,-28,8,-35,1.4,L.gold);tkSyLin(c,-2,-22,16,-30,1.4,L.gold);const sb=Math.sin(t*3.4)*2;c.strokeStyle=L.gold;c.lineWidth=.8;for(let i=0;i<3;i++){c.beginPath();c.moveTo(16,-30);c.lineTo(17+i*2+sb,-22+i*2);c.stroke();c.fillStyle='#e85a6a';c.beginPath();c.arc(17+i*2+sb,-21+i*2,1.4,0,7);c.fill();}
  c.fillStyle='#e8c050';c.beginPath();c.arc(-12,-22,2,0,7);c.fill();}
 else if(H==='longhair'){c.fillStyle='#e8c050';c.beginPath();c.arc(-8,-18,1.8,0,7);c.fill();tkSyLin(c,-10,-16,-18,-24,1.2,'#e8c050');c.fillStyle='#fbf8f0';c.fillRect(-18,22,7,4);}
 else if(H==='greencap'){tkSyPoly(c,[[-15,-8],[-10,-30],[10,-30],[14,-8],[0,-13]],'#1f5a3a','rgba(0,0,0,.5)',1.2);c.fillStyle='#d8b040';c.fillRect(-14,-11,28,3);c.beginPath();c.arc(0,-21,3,0,7);c.fill();}
 if(H==='bald'){c.strokeStyle='#1a0e10';c.lineWidth=1.6;c.beginPath();c.moveTo(-.5,-5.5);c.lineTo(6,-4.5);c.moveTo(8.5,-4.8);c.lineTo(12,-5.2);c.stroke();}
}
// 主繪製：3/4 側身、面向右（和原繪圖同骨架與姿勢表）
function tkSyFig(c,h,x,y,s,t,pose,face,st){
 const VW=window.__VW,d=h.def||h,L=tkSyLook(d,st,h&&h.def?h:null),p=L.p,W_=L.w,kind=tkSyKind(W_),el=VW.elc(d);
 let ps=pose;try{if(G.scene==='battle'&&B&&s<1.2&&ps==='idle'){if(B.state==='win')ps='win';else if(B.state==='cmd'&&G.party[B.actor]===h)ps='ready';}}catch(e){}
 const cut=s>3;if(cut&&ps==='atk')ps='ready';
 const P=VW.POSE(kind,ps,t+(p.seed||0));p.__draw=P.bw;
 const bulk=p.build==='bulk'?1.12:(p.build==='slim'||p.fem)?.9:1,sl=p.fem?.92:1;
 const K=(cut?.5:(s<1.2&&G.scene==='battle'?.74:(s>=1.25?.52:.6)))*(d.big||1);
 const poly=(pts,f,stc,lw)=>tkSyPoly(c,pts,f,stc,lw),lg=(x1,x2,a,b)=>tkSyLG(c,x1,x2,a,b),vg=(y1,y2,a,b)=>tkSyVG(c,y1,y2,a,b),OL=TKSY_OL,sh=tkSySh;
 const fc=face||1;
 c.save();c.translate(x,y);
 c.fillStyle='rgba(0,0,0,.32)';c.beginPath();c.ellipse(ps==='dead'?-40*s*K*1.6:0,0,(ps==='dead'?70:30)*s*K*1.6,8*s,0,0,7);c.fill();
 c.scale(s*K*fc,s*K);
 if(ps==='dead'){c.rotate(-Math.PI/2*.97);c.translate(-14,16);c.globalAlpha*=.82;}
 c.lineJoin='round';c.lineCap='round';
 if(ps==='cast'||ps==='ready'||ps==='win'){c.save();c.globalAlpha*=ps==='cast'?.55:.3;c.strokeStyle=el;c.lineWidth=3;c.beginPath();c.ellipse(0,0,58+Math.sin(t*6)*4,12,0,0,7);c.stroke();
  if(ps==='cast'){c.lineWidth=1.5;c.beginPath();c.ellipse(0,0,74,16,0,0,7);c.stroke();}
  for(let i=0;i<10;i++){const k=((t*.7+i*.137)%1);c.globalAlpha=(ps==='cast'?.8:.5)*(1-k);c.fillStyle=i%2?el:'#fff6d0';c.beginPath();c.arc(Math.sin(i*2.3)*40,-k*170,2.2+(i%3),0,7);c.fill();}c.restore();}
 c.translate(0,P.dy);
 const HIPY=-96,A=tkSyHex(p.a),A2=tkSyHex(p.b,'#d8b040'),SK=p.skin,M=L.metal||'#2a2a30',RB=tkSyHex(L.robe||A),HK=tkSyHex(L.hakama||p.leg||'#2a2834');
 // 腳踝位置（給長袍下襬）
 const ank=(a,k,front)=>{const ox=front?5:-5;return [ox+44*Math.sin(a)+42*Math.sin(a+k),HIPY+44*Math.cos(a)+42*Math.cos(a+k)];};
 // ---- 背後：靠旗／指物、披風、陣羽織後片
 const torsoT=()=>{c.translate(0,HIPY);c.rotate(P.L);};
 if(L.back==='sashimono'){c.save();torsoT();const fl=Math.sin(t*2.6+L.hs);tkSyLin(c,-14,-10,-18,-182,3,'#2a1a10');tkSyLin(c,-25,-178,-11,-178,2,'#2a1a10');
  c.beginPath();c.moveTo(-17,-176);c.lineTo(-40+fl*2,-174);c.quadraticCurveTo(-42+fl*4,-146,-39+fl*3,-118);c.lineTo(-17,-120);c.closePath();c.fillStyle=vg(-176,-118,sh(L.flag,.08),sh(L.flag,-.25));c.fill();c.strokeStyle=OL;c.lineWidth=1.1;c.stroke();
  c.save();c.translate(-28.5+fl*2,-147);c.scale(fc<0?-1:1,1);c.fillStyle='#f6f0e0';c.beginPath();c.arc(0,0,8,0,7);c.fill();c.fillStyle='#1a1418';c.font=`900 11px ${typeof SERIF!=='undefined'?SERIF:'serif'}`;c.textAlign='center';c.textBaseline='middle';c.fillText(L.mon||'武',0,.5);c.restore();c.restore();}
 if(L.over==='cape'){const sw=Math.sin(t*1.8+(p.seed||0));c.save();c.translate(0,HIPY);c.rotate(P.L*.6);const cp=tkSyHex(L.cape);const g=vg(-64,96,cp,sh(cp,-.6));c.fillStyle=g;c.beginPath();c.moveTo(-18*bulk,-64);c.lineTo(12,-64);c.quadraticCurveTo(-34+sw*6,10,-54+sw*12-(ps==='atk'?18:0),92);for(let i=0;i<4;i++)c.lineTo(-46+i*12+sw*10-(ps==='atk'?14:0),86+(i%2?8:0));c.lineTo(-4,88);c.quadraticCurveTo(-18,0,-18*bulk,-64);c.closePath();c.fill();c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=1.3;c.stroke();
  c.strokeStyle=tkSyHex(L.capeIn||'#e6d8b8');c.globalAlpha*=.5;c.lineWidth=1.4;c.beginPath();c.moveTo(-6,-60);c.quadraticCurveTo(-26+sw*4,20,-40+sw*10,84);c.stroke();c.restore();}
 if(L.over==='jinbaori'){c.save();torsoT();const J=tkSyHex(L.jin),sw=Math.sin(t*1.6);c.beginPath();c.moveTo(-20*bulk,-64);c.lineTo(6,-66);c.lineTo(-6,30);c.lineTo(-34+sw*3,44);c.quadraticCurveTo(-30,-10,-20*bulk,-64);c.closePath();c.fillStyle=lg(-34,6,sh(J,-.35),J);c.fill();c.strokeStyle=OL;c.lineWidth=1.3;c.stroke();
  tkSyLin(c,-33+sw*3,43,-6,30,2.4,L.gold);c.restore();}
 if(L.over==='uchikake'){c.save();c.translate(0,HIPY);c.rotate(P.L*.5);const U=tkSyHex(L.uchi),sw=Math.sin(t*1.5);c.beginPath();c.moveTo(-20,-62);c.lineTo(14,-62);c.quadraticCurveTo(-20,10,-36+sw*4,98);c.lineTo(6,98);c.quadraticCurveTo(-14,20,-20,-62);c.closePath();c.fillStyle=lg(-36,14,sh(U,-.4),U);c.fill();c.strokeStyle=OL;c.lineWidth=1.2;c.stroke();
  c.fillStyle='rgba(232,192,80,.55)';for(let i=0;i<5;i++){const yy=10+i*16,xx=-20+i*-2;c.beginPath();c.arc(xx,yy,3,0,7);c.fill();}c.restore();}
 // ---- 腿
 const legDraw=(a,k,front)=>{const ft=front?0:-.12;c.save();c.translate(front?5:-5,HIPY);c.rotate(-a);const sd=sh;
  const LT=L.legs;
  if(LT==='robe'){c.translate(0,44);c.rotate(-k);c.translate(0,42);c.rotate(k+a);poly([[-7,-3],[6,-4],[16,0],[16,5],[-7,5]],L.world==='三國'?'#1a1418':'#f4efe4','#000',1);if(L.world==='三國'){c.fillStyle=L.gold;c.fillRect(12,-1,3,2);}c.restore();return;}
  if(LT==='cn'){// 褲＋長靴
   poly([[-10*bulk,-2],[10*bulk,-2],[8,46],[-7,46]],lg(-10,10,sd(L.under,front?0:-.3),sd(L.under,front?-.5:-.7)),OL,1.1);
   c.translate(0,44);c.rotate(-k);poly([[-7,-2],[7.5,-2],[6.5,40],[-6,40]],lg(-7,7,sd('#3a2a22',ft+.1),sd('#1a1210',ft)),OL,1.1);c.fillStyle=L.gold;c.fillRect(-7,-2,14.5,3);tkSyLin(c,-4,6,-4,34,.8,'rgba(255,255,255,.12)');
   c.translate(0,42);c.rotate(k+a);c.beginPath();c.moveTo(-7,-5);c.lineTo(7,-5);c.quadraticCurveTo(16,-2,19,-4);c.lineTo(18,5);c.lineTo(-7,5);c.closePath();c.fillStyle='#1a1210';c.fill();c.strokeStyle='#000';c.lineWidth=1;c.stroke();c.restore();return;}
  if(LT==='jp'){// 袴＋佩楯＋脛當＋草鞋
   poly([[-11*bulk,-2],[11*bulk,-2],[10,46],[-8,46]],lg(-11,11,sd(HK,front?0:-.3),sd(HK,front?-.5:-.7)),OL,1.1);
   poly([[-10*bulk,4],[10*bulk,4],[9,30],[-8,30]],lg(-10,10,sd(M,front?.15:-.15),sd(M,-.5)),OL,1);c.fillStyle=L.lace;for(let r=0;r<4;r++)for(let q=0;q<4;q++)c.fillRect(-7+q*4.3,8+r*5.6,1.6,1.6);
   c.translate(0,44);c.rotate(-k);poly([[-7,-1],[7,-1],[6,40],[-5.5,40]],lg(-7,7,sd(HK,-.35),sd(HK,-.7)),OL,1);
   poly([[-7.5,1],[7.5,1],[6.5,30],[-6,30]],lg(-8,8,sd(M,.1),sd(M,-.55)),OL,1);for(let i=-1;i<=1;i++)tkSyLin(c,i*4,4,i*3.6,28,1,'rgba(255,255,255,.16)');c.fillStyle='#c8a040';c.fillRect(-7,2,14,2);
   c.translate(0,42);c.rotate(k+a);poly([[-6,-4],[6,-4],[15,0],[15,4],[-6,4]],'#f2ecdc','#3a3020',1);poly([[-7,3],[16,3],[16,6],[-7,6]],'#b8944a');c.restore();return;}
  if(LT==='ninja'){poly([[-8,-2],[8,-2],[6.5,46],[-6,46]],lg(-8,8,sd(RB,front?.05:-.25),sd(RB,-.55)),OL,1.1);c.translate(0,44);c.rotate(-k);poly([[-6,0],[6.5,0],[5.5,40],[-5,40]],lg(-6,6,sd(RB,-.2),sd(RB,-.6)),OL,1);
   for(let i=0;i<6;i++)tkSyLin(c,-6,6+i*5.5,6,3+i*5.5,1,'rgba(200,200,210,.22)');c.translate(0,42);c.rotate(k+a);poly([[-6,-4],[6,-4],[14,0],[14,4],[-6,4]],sh(RB,-.3),'#000',1);tkSyLin(c,9,-1,9,4,1,'rgba(255,255,255,.3)');c.restore();return;}
  if(LT==='cnpants'){poly([[-9,-2],[9,-2],[7.5,46],[-7,46]],lg(-9,9,sd('#3a3430',front?0:-.3),sd('#3a3430',-.6)),OL,1.1);c.translate(0,44);c.rotate(-k);poly([[-7,0],[7,0],[6,40],[-5.5,40]],lg(-7,7,'#3a3430','#1e1a18'),OL,1);for(let i=0;i<5;i++)tkSyLin(c,-6,10+i*5,6,8+i*5,1,'rgba(230,220,200,.25)');c.translate(0,42);c.rotate(k+a);poly([[-6,-4],[6,-4],[15,0],[15,4],[-6,4]],'#2a1e18','#000',1);c.restore();return;}
  // 袴（hakama）／指貫（sash）／緋袴
  const col=LT==='redhakama'?'#c0281e':HK,puff=LT==='sash'?1:0;
  poly([[-11*bulk,-2],[11*bulk,-2],[13,46],[-10,46]],lg(-11,13,sd(col,front?.05:-.25),sd(col,-.55)),OL,1.1);for(let i=-1;i<=1;i++)tkSyLin(c,i*5,0,i*6,44,.9,'rgba(0,0,0,.28)');
  c.translate(0,44);c.rotate(-k);
  if(puff){c.beginPath();c.moveTo(-10,-2);c.lineTo(13,-2);c.quadraticCurveTo(18,22,8,36);c.lineTo(-4,36);c.quadraticCurveTo(-14,20,-10,-2);c.closePath();c.fillStyle=lg(-12,16,sd(col,-.2),sd(col,-.6));c.fill();c.strokeStyle=OL;c.lineWidth=1;c.stroke();c.fillStyle=L.gold;c.fillRect(-4,34,12,2);
   tkSyLin(c,-6,2,-2,32,.9,'rgba(0,0,0,.3)');tkSyLin(c,4,2,5,32,.9,'rgba(0,0,0,.3)');}
  else{poly([[-10,-1],[13,-1],[15,40],[-10,40]],lg(-10,15,sd(col,-.25),sd(col,-.65)),OL,1);for(let i=-1;i<=1;i++)tkSyLin(c,i*6+1,2,i*7+2,38,.9,'rgba(0,0,0,.28)');}
  c.translate(0,42);c.rotate(k+a);poly([[-6,-4],[6,-4],[15,0],[15,4],[-6,4]],'#f2ecdc','#3a3020',1);poly([[-7,3],[16,3],[16,6],[-7,6]],L.world==='燈守'?'#3a2a20':'#b8944a');c.restore();};
 // ---- 手臂（含袖）
 const armDraw=(u,l,front,wfn)=>{c.save();c.translate(0,HIPY);c.rotate(P.L);c.translate(front?7:-11,-58);c.rotate(-u);const S=L.sleeve,dk=front?0:-.28;
  const R0=P.L-u-l;
  if(S==='pibo'){poly([[-7*bulk,-2],[7*bulk,-2],[6,30],[-6,30]],lg(-7,7,sh(L.under,dk+.05),sh(L.under,dk-.45)),OL,1.1);}
  else if(S==='osode'){poly([[-7*bulk,-2],[7*bulk,-2],[6,30],[-6,30]],lg(-7,7,sh('#2a2830',dk+.1),sh('#2a2830',dk-.4)),OL,1.1);c.fillStyle='rgba(200,200,210,.25)';for(let i=0;i<5;i++)for(let j=0;j<2;j++)c.fillRect(-4+j*5,3+i*5.5,1.3,1.3);}
  else if(S==='tight'){poly([[-6,-2],[6,-2],[5,30],[-5,30]],lg(-6,6,sh(RB,dk),sh(RB,dk-.5)),OL,1.1);}
  else{const cl=S==='kari'?tkSyHex(L.robe||A):RB;poly([[-8*bulk,-3],[8*bulk,-3],[8,31],[-8,31]],lg(-8,8,sh(cl,dk+.08),sh(cl,dk-.42)),OL,1.1);}
  c.translate(0,29);c.rotate(-l);
  if(S==='pibo'){poly([[-6,0],[6,0],[5.5,26],[-5,26]],lg(-6,6,sh(M,dk+.15),sh(M,dk-.5)),OL,1.1);for(let i=0;i<4;i++)tkSyLin(c,-5.5,4+i*5.5,5.5,4+i*5.5,.8,'rgba(0,0,0,.4)');c.fillStyle=L.gold;c.fillRect(-6,22,12,2.2);c.fillRect(-6,1,12,1.8);}
  else if(S==='osode'){poly([[-6,0],[6,0],[5.5,26],[-5,26]],lg(-6,6,sh(M,dk+.1),sh(M,dk-.5)),OL,1.1);for(let i=-1;i<=1;i++)tkSyLin(c,i*3.5,3,i*3,22,1.4,'rgba(255,255,255,.14)');c.fillStyle='#c8a040';c.beginPath();c.arc(0,4,1.6,0,7);c.arc(0,14,1.6,0,7);c.fill();}
  else if(S==='tight'){poly([[-5.5,0],[5.5,0],[5,26],[-4.5,26]],lg(-6,6,sh(RB,dk-.1),sh(RB,dk-.55)),OL,1);for(let i=0;i<4;i++)tkSyLin(c,-5,12+i*4,5,10+i*4,1,'rgba(210,210,220,.25)');}
  else{const cl=S==='kari'?tkSyHex(L.robe||A):RB;poly([[-7.5,0],[7.5,0],[7,26],[-7,26]],lg(-7,7,sh(cl,dk),sh(cl,dk-.45)),OL,1);
   // 垂袖（受重力下垂）
   const drop=S==='furisode'?58:S==='wide'?40:S==='kari'?38:20,dv=[Math.sin(R0),Math.cos(R0)],q=(x0,y0,k2)=>[x0+dv[0]*k2,y0+dv[1]*k2];
   const pts=[[-8,-2],[8,2],[10,25],q(10,25,drop*.25),q(4,24,drop),q(-4,12,drop*.8),q(-8,0,drop*.35)];
   c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++){const a2=pts[i-1],b2=pts[i];c.quadraticCurveTo(a2[0]+(b2[0]-a2[0])*.5+dv[0]*3,a2[1]+(b2[1]-a2[1])*.5+dv[1]*3,b2[0],b2[1]);}c.closePath();
   c.fillStyle=lg(-10,10,sh(cl,dk+.05),sh(cl,dk-.5));c.fill();c.strokeStyle=OL;c.lineWidth=1.1;c.stroke();
   const edge=S==='kari'?tkSyHex(L.lining||'#efe4c8'):(L.trim||'#1a1416');c.strokeStyle=edge;c.lineWidth=S==='wide'&&L.world==='三國'?3.2:2;c.beginPath();c.moveTo(10,25);c.lineTo(...q(10,25,drop*.25));c.quadraticCurveTo(...q(8,26,drop*.8),...q(4,24,drop));c.stroke();
   if(S==='kari'){c.fillStyle='#f0b44c';for(let i=0;i<4;i++){const pp=q(10-i*2,25-i*1,drop*(.3+i*.2));c.beginPath();c.arc(pp[0],pp[1],1.5,0,7);c.fill();}}
   c.fillStyle=L.world==='三國'?'#f4efe4':tkSyHex(L.lining||'#efe4c8');c.beginPath();c.ellipse(1,25,7,2.6,0,0,7);c.fill();}
  c.translate(0,28);c.fillStyle=SK;c.beginPath();c.arc(0,0,5.2,0,7);c.fill();c.strokeStyle=OL;c.lineWidth=1;c.stroke();
  if(wfn)wfn();c.restore();};
 const holdW=(w)=>()=>{c.rotate(-(P.L-P.fu-P.fl));c.rotate(P.wa);tkSyWeapon(c,L,w,el,t,ps==='atk');};
 const holdBack=(w)=>()=>{c.rotate(-(P.L-P.bu-P.bl));c.rotate(P.wa*.6-.4);tkSyWeapon(c,L,w,el,t,ps==='atk');};
 // ---- 後腿、後臂
 legDraw(P.bf,P.bk,false);
 armDraw(P.bu,P.bl,false,W_==='twin'?holdBack('twin'):null);
 legDraw(P.ff,P.fk,true);
 // ---- 下身外衣（長袍／戰袍／草摺）
 const ab=ank(P.bf,P.bk,false),af=ank(P.ff,P.fk,true);
 if(L.legs==='robe'){const hemY=L.hem||-4,lx=Math.min(ab[0],af[0])-13*bulk,rx=Math.max(ab[0],af[0])+13*bulk,sw=Math.sin(t*1.7);c.save();
  c.beginPath();c.moveTo(-18*bulk,HIPY-8);c.lineTo(17*bulk,HIPY-8);c.quadraticCurveTo(rx+2,HIPY+40,rx+sw*2,hemY);c.quadraticCurveTo((lx+rx)/2,hemY+5,lx-sw*2,hemY);c.quadraticCurveTo(lx-2,HIPY+40,-18*bulk,HIPY-8);c.closePath();
  c.fillStyle=lg(lx,rx,sh(RB,-.35),sh(RB,.08));c.fill();c.strokeStyle=OL;c.lineWidth=1.3;c.stroke();
  c.strokeStyle='rgba(0,0,0,.22)';c.lineWidth=1;for(let i=1;i<4;i++){const fx=lx+(rx-lx)*i/4;c.beginPath();c.moveTo(fx*.4,HIPY);c.quadraticCurveTo(fx*.8,HIPY+50,fx,hemY-2);c.stroke();}
  c.strokeStyle=L.world==='三國'?(L.trim||'#1a1416'):L.uchi?sh(L.uchi,.2):'#e8c050';c.lineWidth=L.world==='三國'?4:2.4;c.beginPath();c.moveTo(lx-sw*2+2,hemY-2);c.quadraticCurveTo((lx+rx)/2,hemY+3,rx+sw*2-2,hemY-2);c.stroke();
  if(L.world==='三國'){c.strokeStyle=L.trim||'#1a1416';c.lineWidth=3.5;c.beginPath();c.moveTo(8,HIPY-6);c.quadraticCurveTo(14,HIPY+40,rx-4,hemY-2);c.stroke();}
  else if(L.uchi||L.body==='kimono'){c.fillStyle='rgba(255,236,200,.35)';for(let i=0;i<6;i++){const xx=lx+8+i*((rx-lx-16)/5),yy=hemY-12-(i%2)*10;c.beginPath();c.arc(xx,yy,2.2,0,7);c.fill();}}
  c.restore();}
 c.save();torsoT();
 if(L.body==='cnlam'){// 戰袍下襬＋札甲裙
  const sw=Math.sin(t*1.7);c.beginPath();c.moveTo(-20*bulk,-6);c.lineTo(20*bulk,-6);c.lineTo(28*bulk+sw,58);c.quadraticCurveTo(4,64,-27*bulk+sw,58);c.closePath();c.fillStyle=lg(-27,28,sh(L.under,-.4),sh(L.under,.05));c.fill();c.strokeStyle=OL;c.lineWidth=1.2;c.stroke();
  c.strokeStyle=L.gold;c.lineWidth=1.6;c.beginPath();c.moveTo(-26*bulk+sw,56);c.quadraticCurveTo(4,62,27*bulk+sw,56);c.stroke();
  for(const sd of[-1,1]){c.save();c.translate(sd*9,-6);c.rotate(sd*.06);c.beginPath();c.moveTo(-12*bulk,0);c.lineTo(12*bulk,0);c.lineTo(14*bulk,38);c.quadraticCurveTo(0,43,-14*bulk,38);c.closePath();c.fillStyle=lg(-14,14,sh(M,sd>0?.15:-.2),sh(M,-.55));c.fill();c.strokeStyle=OL;c.lineWidth=1.2;c.stroke();
   c.save();c.clip();for(let r=0;r<8;r++){for(let q=-4;q<=4;q++){const xx=q*4+(r%2)*2,yy=2+r*5;c.strokeStyle='rgba(0,0,0,.38)';c.lineWidth=.7;c.strokeRect(xx-1.8,yy,3.6,4.6);}tkSyLin(c,-15,2+r*5,15,2+r*5,.6,'rgba(255,255,255,.12)');}c.restore();
   c.fillStyle=L.lace;for(let q=-2;q<=2;q++)c.fillRect(q*5-.8,34,1.6,3);c.restore();}}
 else if(L.body==='do'){// 草摺五片
  for(let i=-2;i<=2;i++){c.save();c.translate(i*8.4*bulk,-6);c.rotate(i*.07);c.beginPath();c.moveTo(-6*bulk,0);c.lineTo(6*bulk,0);c.lineTo(7*bulk,34);c.lineTo(-7*bulk,34);c.closePath();c.fillStyle=lg(-7,7,sh(M,i<0?-.25:.1),sh(M,-.55));c.fill();c.strokeStyle=OL;c.lineWidth=1.1;c.stroke();
   for(let r=0;r<5;r++){c.fillStyle=L.lace;c.fillRect(-6.5*bulk,4+r*6.3,13*bulk,2.2);c.fillStyle='rgba(0,0,0,.35)';for(let q=-2;q<=2;q++)c.fillRect(q*2.6-.5,4+r*6.3,1,2.2);}c.fillStyle='#c8a040';c.fillRect(-7*bulk,31,14*bulk,2);c.restore();}}
 else if(L.body==='kari'){const sw=Math.sin(t*1.8),RC=tkSyHex(L.robe||A);// 狩衣：後片長、前片短
  c.beginPath();c.moveTo(-19*bulk,-8);c.lineTo(-2,-8);c.lineTo(-6,56);c.quadraticCurveTo(-18,60,-30+sw*3,54);c.closePath();c.fillStyle=lg(-30,-2,sh(RC,-.45),sh(RC,-.1));c.fill();c.strokeStyle=OL;c.lineWidth=1.1;c.stroke();
  c.beginPath();c.moveTo(0,-8);c.lineTo(18*bulk,-8);c.lineTo(22+sw,36);c.quadraticCurveTo(12,40,2,36);c.closePath();c.fillStyle=lg(0,22,sh(RC,-.05),sh(RC,-.4));c.fill();c.strokeStyle=OL;c.lineWidth=1.1;c.stroke();
  if(L.world==='燈守'){c.fillStyle=L.flame||'#f08a2a';for(const[bx,by,bw]of[[-26+sw*3,52,8],[-16,54,7],[-7,52,6],[6,34,6],[14,36,7]]){c.globalAlpha=.85;c.beginPath();c.moveTo(bx-bw/2,by);c.quadraticCurveTo(bx-bw*.6,by-bw,bx,by-bw*2.1);c.quadraticCurveTo(bx+bw*.2,by-bw,bx+bw/2,by);c.closePath();c.fill();}c.globalAlpha=1;}
  else{c.strokeStyle='#e8c050';c.lineWidth=1.4;c.beginPath();c.moveTo(-30+sw*3,54);c.quadraticCurveTo(-18,60,-6,56);c.stroke();}}
 else if(L.body==='short'||L.body==='kimono'||L.body==='ninja'||L.body==='miko'){if(L.legs!=='robe'){const RC=L.body==='miko'?'#fbf8f0':RB,len=L.body==='ninja'?18:L.body==='short'?34:14;c.beginPath();c.moveTo(-18*bulk,-8);c.lineTo(18*bulk,-8);c.lineTo(21*bulk,len);c.lineTo(-21*bulk,len);c.closePath();c.fillStyle=lg(-21,21,sh(RC,-.3),sh(RC,.05));c.fill();c.strokeStyle=OL;c.lineWidth=1.1;c.stroke();tkSyLin(c,8,-8,12,len,1.6,'rgba(0,0,0,.35)');}}
 // ---- 軀幹
 const chest=[[-21*bulk*sl,-63],[20*bulk*sl,-63],[17*bulk*sl,-36],[14*bulk*sl,-6],[-15*bulk*sl,-6],[-18*bulk*sl,-36]];
 if(L.body==='cnlam'){poly(chest,lg(-21,20,sh(M,.3),sh(M,-.55)),OL,1.5);c.save();c.beginPath();chest.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.clip();
  for(let r=0;r<11;r++){for(let q=-6;q<=6;q++){const xx=q*4+(r%2)*2,yy=-60+r*5;c.strokeStyle='rgba(0,0,0,.42)';c.lineWidth=.7;c.strokeRect(xx-1.8,yy,3.6,4.6);}tkSyLin(c,-22,-60+r*5,22,-60+r*5,.6,'rgba(255,255,255,.14)');c.fillStyle=L.lace;for(let q=-5;q<=5;q+=2)c.fillRect(q*4-.5,-57+r*5,1,1.6);}c.restore();
  const g=c.createRadialGradient(5,-42,1,6,-40,8);g.addColorStop(0,'#fffbe8');g.addColorStop(.5,'#c8ccd6');g.addColorStop(1,'#6a707c');c.fillStyle=g;c.beginPath();c.arc(6,-40,7.5,0,7);c.fill();c.strokeStyle=L.gold;c.lineWidth=2;c.stroke();
  c.fillStyle='#3a2414';c.fillRect(-16*bulk,-15,31*bulk,8);c.fillStyle=L.gold;c.beginPath();c.arc(4,-11,4.4,0,7);c.fill();c.fillStyle='#3a2414';c.beginPath();c.arc(4,-11,2,0,7);c.fill();
  c.fillStyle=L.lace;c.beginPath();c.moveTo(-6,-66);c.quadraticCurveTo(4,-58,12,-66);c.lineTo(10,-60);c.quadraticCurveTo(4,-55,-4,-60);c.closePath();c.fill();
  const sw=Math.sin(t*3);c.beginPath();c.moveTo(5,-60);c.quadraticCurveTo(12+sw*2,-52,10+sw*3,-44);c.lineTo(7,-46);c.closePath();c.fill();}
 else if(L.body==='do'){poly(chest,lg(-21,20,sh(M,.28),sh(M,-.55)),OL,1.5);c.save();c.beginPath();chest.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.clip();
  for(let r=0;r<6;r++){const yy=-46+r*6.4;c.fillStyle=L.lace;c.fillRect(-24,yy,48,2.6);c.fillStyle='rgba(0,0,0,.4)';for(let q=-8;q<=8;q++)c.fillRect(q*3-.45,yy,.9,2.6);tkSyLin(c,-24,yy+4,24,yy+4,.8,'rgba(255,255,255,.16)');}c.restore();
  poly([[-20*bulk*sl,-64],[19*bulk*sl,-64],[17*bulk*sl,-50],[-18*bulk*sl,-50]],lg(-20,19,sh(M,.35),sh(M,-.4)),OL,1.2);tkSyLin(c,-19*bulk*sl,-50,18*bulk*sl,-50,1.6,'#c8a040');
  c.fillStyle='rgba(255,255,255,.14)';c.beginPath();c.moveTo(-12,-60);c.quadraticCurveTo(4,-54,14,-60);c.quadraticCurveTo(4,-52,-10,-55);c.fill();
  c.fillStyle=tkSyHex(L.p.b,'#c8a040');c.fillRect(-16*bulk,-13,31*bulk,6);c.fillStyle='rgba(255,255,255,.3)';c.fillRect(-16*bulk,-13,31*bulk,1.5);tkSyLin(c,8,-8,10,4,1.6,tkSyHex(L.p.b,'#c8a040'));}
 else if(L.body==='robe'){poly(chest,lg(-21,20,sh(RB,.12),sh(RB,-.45)),OL,1.4);
  c.fillStyle='#f6f2e6';c.beginPath();c.moveTo(-4,-66);c.lineTo(3,-66);c.lineTo(14,-34);c.lineTo(10,-30);c.closePath();c.fill();
  c.strokeStyle=L.trim||'#1a1416';c.lineWidth=4.2;c.beginPath();c.moveTo(-6,-66);c.quadraticCurveTo(6,-48,15,-26);c.stroke();c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=1;c.stroke();
  c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=1;c.beginPath();c.moveTo(-14,-56);c.quadraticCurveTo(-10,-30,-12,-10);c.stroke();
  const sc=L.world==='三國'?(L.role==='lady'?'#e8c050':'#2a2a30'):'#6a4a2a';c.fillStyle=sc;c.fillRect(-17*bulk*sl,-20,32*bulk*sl,9);c.fillStyle='rgba(255,255,255,.2)';c.fillRect(-17*bulk*sl,-20,32*bulk*sl,1.6);
  const sw=Math.sin(t*2.2);c.strokeStyle=L.role==='lady'?'#e8c050':'#a02a24';c.lineWidth=2;c.beginPath();c.moveTo(6,-12);c.quadraticCurveTo(8+sw*2,6,6+sw*3,22);c.moveTo(9,-12);c.quadraticCurveTo(12+sw*2,6,11+sw*3,20);c.stroke();
  c.fillStyle='#7ab8a0';c.beginPath();c.arc(7+sw*3,26,3.6,0,7);c.fill();c.fillStyle='#1a2a24';c.beginPath();c.arc(7+sw*3,26,1.2,0,7);c.fill();}
 else if(L.body==='kimono'||L.body==='short'){const RC=RB;poly(chest,lg(-21,20,sh(RC,.12),sh(RC,-.45)),OL,1.4);
  c.fillStyle=L.open?tkSySh(SK,-.05):'#f4efe4';c.beginPath();c.moveTo(-4,-66);c.lineTo(6,-66);c.lineTo(10,-36);c.lineTo(3,-36);c.closePath();c.fill();
  c.strokeStyle=sh(RC,-.5);c.lineWidth=3;c.beginPath();c.moveTo(-5,-66);c.lineTo(9,-30);c.stroke();
  const ob=L.body==='short'?'#2a2420':L.role==='lady'||L.role==='performer'?'#e8c050':'#3a3040';c.fillStyle=ob;c.fillRect(-16*bulk*sl,-22,31*bulk*sl,12);c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1;c.strokeRect(-16*bulk*sl,-22,31*bulk*sl,12);
  if(L.role==='lady'||L.role==='performer'){c.fillStyle='#c41e1e';c.fillRect(-16*bulk*sl,-17,31*bulk*sl,2);}
  if(L.over==='haori'){const HO=tkSyHex(L.haori||'#24201e');poly([[-21*bulk,-64],[-4,-66],[-2,-6],[-8,8],[-20*bulk,8],[-20*bulk,-36]],lg(-21,-2,sh(HO,-.2),sh(HO,.1)),OL,1.2);poly([[8,-64],[19*bulk,-63],[17*bulk,-36],[16*bulk,8],[12,8],[11,-30]],lg(8,19,sh(HO,.15),sh(HO,-.3)),OL,1.2);c.fillStyle='#f4efe4';c.beginPath();c.arc(-12,-52,2.6,0,7);c.fill();c.strokeStyle='#f4efe4';c.lineWidth=1;c.beginPath();c.moveTo(-1,-34);c.lineTo(9,-34);c.stroke();}}
 else if(L.body==='kari'){const RC=tkSyHex(L.robe||A);poly(chest,lg(-21,20,sh(RC,.15),sh(RC,-.45)),OL,1.4);
  c.fillStyle=tkSyHex(L.lining||'#efe4c8');c.beginPath();c.ellipse(4,-62,10,4,0,0,7);c.fill();c.strokeStyle=sh(RC,-.45);c.lineWidth=3;c.beginPath();c.ellipse(4,-62,10,4,0,0,7);c.stroke();c.fillStyle='#f0b44c';c.beginPath();c.arc(13,-61,2,0,7);c.fill();
  tkSyLin(c,6,-58,8,-10,1.2,'rgba(0,0,0,.3)');c.fillStyle=L.world==='燈守'?'#2a1a22':'#6a4a2a';c.fillRect(-16*bulk,-16,31*bulk,7);c.fillStyle='#f0b44c';c.fillRect(-16*bulk,-13,31*bulk,1.4);}
 else if(L.body==='ninja'){poly(chest,lg(-21,20,sh(RB,.1),sh(RB,-.5)),OL,1.4);tkSyLin(c,-16,-60,14,-12,2.4,'#4a3a2a');tkSyLin(c,14,-60,-12,-14,2.4,'#4a3a2a');c.fillStyle='#4a3a2a';c.fillRect(-16*bulk,-14,31*bulk,6);
  const sw=Math.sin(t*3.4),SC=tkSyHex(L.scarf||'#7a1a1a');c.fillStyle=SC;c.beginPath();c.moveTo(-6,-70);c.quadraticCurveTo(6,-64,14,-70);c.lineTo(12,-60);c.quadraticCurveTo(4,-56,-6,-61);c.closePath();c.fill();
  c.beginPath();c.moveTo(-6,-66);c.quadraticCurveTo(-24,-60+sw*3,-40+sw*6,-54+sw*4);c.lineTo(-38+sw*6,-48+sw*4);c.quadraticCurveTo(-22,-54,-5,-60);c.closePath();c.fill();}
 else if(L.body==='miko'){poly(chest,lg(-21,20,'#ffffff','#d8d2c6'),OL,1.4);c.strokeStyle='#c0281e';c.lineWidth=2;c.beginPath();c.moveTo(-4,-66);c.lineTo(9,-32);c.stroke();c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1.6;c.beginPath();c.moveTo(-6,-66);c.lineTo(11,-28);c.stroke();
  c.fillStyle='#c0281e';c.fillRect(-16*bulk,-16,31*bulk,9);tkSyLin(c,6,-8,8,6,2,'#c0281e');}
 // 袈裟
 if(L.over==='kesa'){c.fillStyle=tkSyHex(L.kesa||'#b8862a');c.beginPath();c.moveTo(-20,-62);c.lineTo(-8,-64);c.lineTo(16,-16);c.lineTo(15,-6);c.lineTo(2,-6);c.closePath();c.fill();c.strokeStyle='rgba(60,30,0,.55)';c.lineWidth=1;c.stroke();for(let i=0;i<4;i++)tkSyLin(c,-14+i*6,-60+i*12,-4+i*6,-62+i*12,1,'rgba(60,30,0,.5)');c.fillStyle='#e8d080';c.beginPath();c.arc(-6,-52,2.4,0,7);c.fill();}
 // 陣羽織前襟
 if(L.over==='jinbaori'){const J=tkSyHex(L.jin);poly([[10,-64],[17*bulk,-64],[16*bulk,-36],[14*bulk,4],[9,4],[9,-40]],lg(9,17,sh(J,.2),sh(J,-.3)),OL,1.2);tkSyLin(c,10,-62,10,3,2,L.gold);}
 // 披帛
 if(L.over==='shawl'){const sw=Math.sin(t*2);c.strokeStyle=L.shawl;c.lineWidth=5;c.beginPath();c.moveTo(-18,-62);c.quadraticCurveTo(-30+sw*3,-20,-26+sw*6,30);c.stroke();c.lineWidth=4;c.beginPath();c.moveTo(16,-60);c.quadraticCurveTo(26,-30,18+sw*4,-2);c.stroke();}
 // 燈守：腰燈、符咒
 if(L.charm){const sw=Math.sin(t*2.6);for(let i=0;i<2;i++){c.save();c.translate(-2+i*7,-8);c.rotate(sw*.08+i*.1);poly([[-2.6,0],[2.6,0],[2.6,15],[-2.6,15]],'#fbf6e6','#b8a888',.6);tkSyLin(c,0,3,0,12,1,'#c0281e');c.restore();}}
 if(L.lantern)tkSyLantern(c,-17*bulk,-8,t,.95);
 // 頸、頭
 c.fillStyle=sh(SK,-.2);c.fillRect(-2,-74,9,13);
 if(L.body==='cnlam'||L.body==='do')poly([[-10,-66],[14,-66],[17,-58],[-13,-58]],L.body==='do'?M:L.lace,OL,1);
 c.save();c.translate(3,-88);c.scale(1.22,1.22);c.rotate(ps==='hurt'?-.25:ps==='atk'?.12:ps==='win'?-.12:0);tkSyHead(c,L,t,ps,d);c.restore();
 c.restore();
 // ---- 前臂與武器
 armDraw(P.fu,P.fl,true,holdW(W_));
 // ---- 前肩（披膊／大袖）
 if(L.sleeve==='pibo'||L.sleeve==='osode'){c.save();torsoT();c.translate(7,-58);
  if(L.sleeve==='pibo'){c.rotate(-P.fu*.4);c.beginPath();c.moveTo(-10,-7);c.quadraticCurveTo(14*bulk,-16,19*bulk,4);c.lineTo(15*bulk,22);c.quadraticCurveTo(2,18,-8,19);c.closePath();c.fillStyle=lg(-6,20,sh(M,.2),sh(M,-.6));c.fill();c.strokeStyle=OL;c.lineWidth=1.3;c.stroke();
   c.save();c.clip();for(let r=0;r<6;r++)for(let q=-3;q<=5;q++){c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=.7;c.strokeRect(q*4+(r%2)*2-2,-6+r*4.6,3.6,4.2);}c.restore();
   const g=c.createRadialGradient(4,-4,1,5,-3,7);g.addColorStop(0,'#fff2b0');g.addColorStop(1,'#a07a2a');c.fillStyle=g;c.beginPath();c.arc(5,-3,6.5,0,7);c.fill();c.strokeStyle='#4a3010';c.lineWidth=1;c.stroke();
   c.fillStyle='#3a2410';c.beginPath();c.arc(3,-4,1.1,0,7);c.arc(7,-4,1.1,0,7);c.fill();c.beginPath();c.arc(5,-.5,1.6,0,Math.PI);c.stroke();}
  else{c.rotate(-P.fu*.22);poly([[-9,-6],[15*bulk,-8],[17*bulk,26],[-5,28]],lg(-9,17,sh(M,.2),sh(M,-.55)),OL,1.3);
   for(let r=0;r<5;r++){const yy=-3+r*6;c.fillStyle=L.lace;c.beginPath();c.moveTo(-8+r*.8,yy);c.lineTo(15.5*bulk+r*.3,yy-1+r*.1);c.lineTo(15.7*bulk+r*.3,yy+1.5);c.lineTo(-7.8+r*.8,yy+2.5);c.closePath();c.fill();c.fillStyle='rgba(0,0,0,.35)';for(let q=0;q<7;q++)c.fillRect(-6+q*3.4+r*.6,yy,.8,2.4);}
   tkSyLin(c,-9,-6,15*bulk,-8,2,'#c8a040');}
  c.restore();}
 if(ps==='atk'&&(kind==='blade'||kind==='twin'||kind==='hammer'||kind==='pole')){c.save();c.translate(0,HIPY);c.globalAlpha*=.75;
  if(kind==='pole'){const g=c.createLinearGradient(0,0,190,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,el);c.strokeStyle=g;for(let i=0;i<3;i++){c.lineWidth=4-i;c.beginPath();c.moveTo(20,-38+i*8-4);c.lineTo(200,-40+i*8-4);c.stroke();}}
  else{c.strokeStyle=el;c.lineWidth=10;c.beginPath();c.arc(14,-36,96,-1.9,.55);c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();}c.restore();}
 c.restore();}
// ---------- 4. 掛勾 ----------
{const _tkSyDH=drawHero;drawHero=function(c,h,x,y,s,t,pose='idle',face=1){
  if(!tkSyOn()||!window.__VW)return _tkSyDH.apply(this,arguments);
  try{const st=tkStyleOf(h);c.save();try{tkSyFig(c,h,x,y,s,t,pose,face,st);}finally{c.restore();}return;}catch(e){tkSyErr('fig',e);}
  return _tkSyDH.apply(this,arguments);};}
// 標題群像（封面圖缺時的向量版）：改用同一套造型，左右兩軍相向
{const _tkSyDW=drawWarrior;drawWarrior=function(c,p,x,y,s,t){
  if(!tkSyOn()||!window.__VW)return _tkSyDW.apply(this,arguments);
  try{const def=p.__tkd||(p.__tkd={name:p.name,id:'cast_'+p.name,col:p.a,col2:p.b,hair:p.hair,hairHi:p.hair,iris:p.eye||'#3a2a2a',style:p.hs==='long'?'long':p.hs==='wild'?'spiky':'short',
   wpn:{guan:'guan',halberd:'halberd',serpent:'serpent',spear:'spear',naginata:'naginata',sword:'sword',katana:'katana',fan:'fans',bow:'bow',gun:'cannon',twin:'twin',staff:'staff',hammer:'hammer'}[p.w]||'katana',
   arc:p.w==='fan'?'strat':p.w==='bow'?'arch':'war',w:TKSY_W[p.g]});
   const st=tkStyleOf(p);const face=x<(typeof W!=='undefined'?W/2:640)?1:-1;c.save();try{tkSyFig(c,{def},x,y,s*1.55,t,p.pose==='ready'?'ready':'idle',face,st);}finally{c.restore();}return;}catch(e){tkSyErr('warrior',e);}
  return _tkSyDW.apply(this,arguments);};}
// 大地圖路人：依所在地（中原→三國、日本→戰國）
{const _tkSyNd=npcDraw;npcDraw=function(w){const o=TKSY.land;TKSY.land=w&&w.land||null;try{return _tkSyNd.apply(this,arguments);}finally{TKSY.land=o;}};}
// ---- 動作立牌挑選 ----
{const _tkSyAS=actSetOf;actSetOf=function(h){try{if(tkSyOn())return tkStyleSet(h);}catch(e){tkSyErr('act',e);}return _tkSyAS.apply(this,arguments);};}
{const _tkSyT2=t2Set;t2Set=function(d,opt){try{if(tkSyOn()){if(opt&&opt.hero){const h=G.party.find(x=>x.def===d);return tkStyleSet(h||d);}
   const known=tkSyFind(d&&(d.name||d.n));if(known)return tkStyleSet(known.d||known.tp||known.cd);
   const st=d&&d.style||'';if(/ninja|shinobi/.test(st))return 'sengoku_ninja';if(/guard|soldier|samurai|bushi/.test(st))return 'sengoku_samurai';if(/general/.test(st))return 'sanguo_general';
   return tkStyleSet(d,{land:null});}}catch(e){tkSyErr('t2',e);}return _tkSyT2.apply(this,arguments);};}
if(typeof tkBdKind==='function'){const _tkSyBK=tkBdKind;tkBdKind=function(e){try{if(tkSyOn()&&e){if(e.hero){const h=tkLead();if(h)return tkStyleSet(h);}else if(e.w||e.id)return tkStyleSet(e);}}catch(er){tkSyErr('budo',er);}return _tkSyBK.apply(this,arguments);};}
// 格子戰棋立牌：battle_personal 的 actSetOf/drawStandee 在內層區塊，外部改不到；
// 改在 battleDraw 期間攔截 drawImage，依畫的位置找出我方單位，換成該人物風格的立牌圖。
{const TKSY_ACT={},TKSY_ARE=/assets\/act\/(sanguo_general|sengoku_samurai|sengoku_ninja|tomoshibi_exorcist)_(idle|move|attack|cast|hit|down)\.webp/;
 const tkSyAct=k=>{let e=TKSY_ACT[k];if(!e){e=TKSY_ACT[k]=new Image();e.src='assets/act/'+k+'.webp';e.onerror=()=>{e.bad=1;};}return e.complete&&e.naturalWidth&&!e.bad?e:null;};
 const _tkSyBD=battleDraw;battleDraw=function(){
  let T=null;try{T=tkSyOn()&&B&&B.tac&&window.__TAC&&window.__TAC.T;}catch(e){T=null;}
  if(!T||!T.u)return _tkSyBD.apply(this,arguments);
  const units=T.u.filter(u=>u.side==='p'&&u.ref);const want=new Map();
  try{for(const u of units){const s=tkStyleSet(u.ref);want.set(u,s);for(const a of ['idle','move','attack','hit','down'])tkSyAct(s+'_'+a);}}catch(e){tkSyErr('tacset',e);}
  const base=ctx.getTransform().inverse(),od=ctx.drawImage,own=Object.prototype.hasOwnProperty.call(ctx,'drawImage');
  ctx.drawImage=function(im){try{if(im&&im.src&&arguments.length===5){const m=TKSY_ARE.exec(im.src);if(m){const tr=ctx.getTransform(),pt=base.transformPoint({x:tr.e,y:tr.f});
     let best=null,bd=60;for(const u of units){const gx=u.px+(u.ox||0),gy=u.py+(u.oy||0)+30;const d=Math.hypot(pt.x-gx,pt.y-gy);if(d<bd){bd=d;best=u;}}
     const s=best&&want.get(best);if(s&&s!==m[1]){const n=tkSyAct(s+'_'+m[2])||tkSyAct(s+'_idle');if(n){const a=[...arguments];a[0]=n;const h=a[4];a[3]=h*n.naturalWidth/n.naturalHeight;a[1]=-a[3]/2;return od.apply(this,a);}}}}}catch(e){tkSyErr('tacimg',e);}
   return od.apply(this,arguments);};
  try{return _tkSyBD.apply(this,arguments);}finally{if(own)ctx.drawImage=od;else delete ctx.drawImage;}};}
// 部隊戰棋：我軍依主角世界、敵軍依戰場所在地
{const _tkSyAU=abUnitDraw,_tkSyAI=abImg;let cur=null;
 abImg=function(k){try{if(cur&&tkSyOn()&&/^(sanguo_general|sengoku_samurai)_idle$/.test(k)){const pl=cur.u.side==='p';let set;
   if(pl){const s=tkStyleOf(tkLead());set=s.world==='三國'?'sanguo_general':s.world==='戰國'?'sengoku_samurai':null;}
   if(!set){const kk=cur.A.k!=null?kuniInit()[cur.A.k]:null;set=kk&&kk.land==='cn'?'sanguo_general':kk&&kk.land==='jp'?'sengoku_samurai':null;}
   if(set&&set!==k.replace('_idle',''))return _tkSyAI(set+'_idle')||_tkSyAI(k);}}catch(e){tkSyErr('abimg',e);}return _tkSyAI.apply(this,arguments);};
 abUnitDraw=function(A,u){cur={A,u};try{return _tkSyAU.apply(this,arguments);}finally{cur=null;}};}
// 立繪框沒有圖時（無圖檔或載入失敗）：畫出對應世界觀的人物半身（取代剪影）
{const _tkSyPt=tkPortrait;tkPortrait=function(artKey,x,y,w,h,name,o){
  try{if(tkSyOn()&&w>=40&&h>=46&&(artKey||name)&&!tkArt(artKey)){const e=artKey?TK.img['assets/art/'+artKey+'.jpg']:null;
    if(!artKey||(e&&e.bad)){const pp=(typeof TK_PEOPLE!=='undefined')&&TK_PEOPLE.find(q=>(artKey&&q.art===artKey)||(name&&q.n===name));const nm=pp?pp.n:(name?String(name):'');
     if(nm){const ck='pt_'+nm;let def=TKSY.cache[ck];if(!def){const f=tkSyFind(nm);def=TKSY.cache[ck]=(f&&f.d)||{name:nm,id:'tk_'+(pp?pp.id:nm),col:pp&&pp.w==='三國'?'#7a2a24':pp&&pp.w==='戰國'?'#2a3a5a':'#5a3a6a',col2:'#d8b040',hair:'#1a1214',style:pp&&pp.mar?'long':'short',wpn:pp&&pp.pow>=7?'katana':'fans',w:pp?pp.w:null,arc:pp&&pp.pow>=7?'war':'strat'};}
      ctx.save();rr(ctx,x,y,w,h,12);ctx.clip();ctx.fillStyle='#1b1422';ctx.fillRect(x,y,w,h);const g=ctx.createRadialGradient(x+w/2,y+h*.35,4,x+w/2,y+h*.35,Math.max(w,h)*.7);g.addColorStop(0,'rgba(240,180,76,.22)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
      drawHero(ctx,{def},x+w/2,y+h*1.38,h/150*1.55,G.t,'idle',1);
      if(name){const g2=ctx.createLinearGradient(0,y+h-46,0,y+h);g2.addColorStop(0,'rgba(0,0,0,0)');g2.addColorStop(1,'rgba(0,0,0,.85)');ctx.fillStyle=g2;ctx.fillRect(x,y+h-46,w,46);fitTxt(name,x+w/2,y+h-16,w-12,18,'#ffe7b0','center',900);}
      ctx.restore();rr(ctx,x,y,w,h,12);ctx.lineWidth=2;ctx.strokeStyle=o&&o.sel?'#fff3d0':'rgba(240,180,76,.7)';ctx.stroke();return;}}}}catch(e){tkSyErr('portrait',e);}
  return _tkSyPt.apply(this,arguments);};}
window.__TKSY_API={tkStyleOf,tkStyleSet,tkSyLook};
