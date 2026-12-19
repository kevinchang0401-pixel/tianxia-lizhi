// ===== 立志錄：人物專屬造型（taiko_looks）=====
// TKLOOK[名] → 造型規格；tkLookOf(人或名) 取規格（沒有專屬造型者依世界＋身分生成）；
// tkDrawFigure(ctx,x,y,h,人,{face,pose,t,team,glow}) 畫全身立姿（腳底在 x,y，頭頂約在 y-h）。
// 全部原創造型：三國＝漢式札甲・披風・靠旗；戰國＝當世具足・大袖・陣羽織・指物；燈守＝狩衣・燈籠・符。
const TKLK={c:new Map(),px:0,warn:{},gen:{}};
function tkLkErr(k,e){if(!TKLK.warn[k]){TKLK.warn[k]=1;console.error('TKLK '+k+' '+(e&&e.message||e));}}
function tkLkHash(s){let h=7;s=String(s||'');for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h);}
function tkLkHex(c){if(typeof c!=='string')return '#808080';if(/^#[0-9a-f]{6}$/i.test(c))return c;if(/^#[0-9a-f]{3}$/i.test(c))return '#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];const m=c.match(/\d+/g);if(m&&m.length>=3)return '#'+m.slice(0,3).map(v=>Math.min(255,+v).toString(16).padStart(2,'0')).join('');return '#808080';}
function tkLkSh(c,f){const n=parseInt(tkLkHex(c).slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;if(f>=0){r+=(255-r)*f;g+=(255-g)*f;b+=(255-b)*f;}else{r*=1+f;g*=1+f;b*=1+f;}return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');}
function tkLkMix(a,b,k){const A=parseInt(tkLkHex(a).slice(1),16),B=parseInt(tkLkHex(b).slice(1),16),m=(x,y)=>Math.round(x+(y-x)*k);return '#'+[m(A>>16,B>>16),m(A>>8&255,B>>8&255),m(A&255,B&255)].map(v=>v.toString(16).padStart(2,'0')).join('');}
function tkLkA(c,a){const n=parseInt(tkLkHex(c).slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`;}
// ---------- 1. 造型名冊 ----------
// tkLkDef(名,世界,體型,甲冑,'主 副 點綴 披風',頭飾[:冠立],'髮色 髮型',背負(+連接),武器,紋,氣色,'額外')
const TKLOOK={};
const TKLK_ALIAS={蒼馬:'蒼真',葵:'小葵',鐵:'鐵牙',剛:'豪',鳳:'焰丸',舞:'彩羽',幸村:'真田幸村',真田信繁:'真田幸村',信長:'織田信長',秀吉:'豐臣秀吉',家康:'德川家康',孔明:'諸葛亮',akane:'朱音',souma:'蒼真',aoi:'小葵',gen:'玄',tetsu:'鐵牙',gou:'豪',hou:'焰丸',mai:'彩羽'};
function tkLkDef(n,w,b,ar,col,hd,hair,bk,wp,mo,au,ex){
 const c=col.split(' '),hh=(hair||'#14100e short').split(' '),hs=String(hd||'none').split(':');
 const L={n,w,b,ar,c1:c[0],c2:c[1]||'#2a2024',c3:c[2]||'#d8b040',cp:c[3]||c[0],hd:hs[0],cr:hs[1]||'',hc:hh[0],hs:hh[1]||'short',bk:bk||'none',wp,mo:mo||'',au:au||'',named:1,sk:'#e8bf98'};
 if(ex)for(const kv of ex.split(' ')){if(!kv)continue;const i=kv.indexOf(':');if(i>0)L[kv.slice(0,i)]=kv.slice(i+1);else L[kv]=1;}
 if(L.fem&&L.sk==='#e8bf98')L.sk='#f2cdb0';if(L.old&&!L.bc)L.bc=L.hc;
 TKLOOK[n]=L;return L;}
// ── 三國（漢末群雄）──
tkLkDef('劉備','三國','tall','cnlight','#2c6a4e #efe4c8 #e0b84a #1f4a38','crown','#14100e top','cape','twinsw','仁','#7ae8a8','beard:must');
tkLkDef('關羽','三國','huge','cnheavy','#1d5a3a #2a2018 #e0b84a #2a7a52','kerchief','#14100e long','cape','glaive','義','#3fe08a','beard:long sk:#b85a42');
tkLkDef('張飛','三國','huge','cnheavy','#2c2c34 #5e1a1a #b8b8c4 #6a1a1e','tigerhelm','#0e0c0e wild','cape','serpent','燕','#ff4a3a','beard:full');
tkLkDef('趙雲','三國','tall','cnheavy','#e8eef4 #24365a #4a8ae0 #f2f6fb','plumehelm','#1a1418 short','cape+scarf','spear','龍','#7ac8ff','plume:#ffffff sc:#4a8ae0');
tkLkDef('諸葛亮','三國','slim','cnrobe','#f0ecde #2a3858 #2a3858 #d8d2bc','lunjin','#14100e long','cape','fan','卦','#9ef0ff','beard:goat');
tkLkDef('曹操','三國','broad','cnheavy','#22243a #3a1a2a #d0a84a #4a2a6e','guan','#14100e top','cape','jian','魏','#b48aff','beard:must');
tkLkDef('夏侯惇','三國','broad','cnheavy','#2a3a54 #181a24 #a8c0d8 #233452','plumehelm','#14100e short','cape','poledao','','','patch beard:full plume:#3a6ab8');
tkLkDef('典韋','三國','huge','cnbrute','#5a3a22 #2a2020 #d08030 #6a4428','band','#14100e wild','pelt','twinji','','#ff9a3a','beard:full sc:#c8401a');
tkLkDef('許褚','三國','huge','cnbrute','#3a3a40 #4a3020 #b8a070 #2a2a30','none','#1a1210 bald','none','club','','','belly beard:goat');
tkLkDef('司馬懿','三國','tall','cnrobe','#25202e #6a5a8a #c0c0d0 #18121e','guan','#14100e long','cape','darkfan','','#8a5aff','beard:must');
tkLkDef('孫權','三國','broad','cnheavy','#a82828 #3a1a14 #e0b84a #c8463a','crown','#4a2438 top','cape','jian','吳','#ffd060','beard:must');
tkLkDef('孫策','三國','tall','cnlight','#c84a24 #2a1a14 #f0c040 #d86a2a','band','#3a2014 wild','pelt','dao','霸','#ff8a3a','sc:#e8302a');
tkLkDef('周瑜','三國','slim','cnlight','#8a2236 #efe0c8 #e0b84a #e8d2b8','band','#1a1418 long','cape','jian','火','#ff6a3a','sc:#c81e2e');
tkLkDef('呂蒙','三國','broad','cnheavy','#2a6464 #1a2a2a #d0b878 #234a4a','plumehelm','#14100e short','cape','axe','','','beard:must plume:#d0b878');
tkLkDef('陸遜','三國','slim','cnlight','#eadfc6 #b82e28 #c8302a #c8402a','band','#2a1a14 short','scarf','jian','炎','#ff7a4a','sc:#c8302a');
tkLkDef('甘寧','三國','broad','cnbrute','#24486a #1a2030 #e8c040 #3a6a8a','band','#2a1a14 wild','none','dao','鈴','','bells sc:#e8c040 paint');
tkLkDef('呂布','三國','huge','cnheavy','#2a1418 #6a1a1a #e0b84a #a01a1e','pheasant','#1a1214 short','cape+kaoqi','halberd','呂','#ff2a4a','plume:#c81e1e');
tkLkDef('貂蟬','三國','fem','cnlady','#c83e6a #f4dce4 #e8c870 #f2a8c4','hairpins','#14100e bun','shawl','silkfan','月','#ff9ad0','fem');
tkLkDef('董卓','三國','huge','cnheavy','#6a4a20 #2a1a10 #e0b84a #4a2440','crown','#2a1a14 top','cape','dao','','#a04aff','belly beard:full');
tkLkDef('袁紹','三國','broad','cnheavy','#d4ac44 #f0e8d0 #8a2a1a #f0e6cc','crown','#14100e top','cape','jian','袁','#ffe08a','beard:must');
tkLkDef('馬超','三國','tall','cnheavy','#dfe3ea #4a2a5a #d8ae4a #6e3a90','lionhelm','#1a1214 short','cape+kaoqi','spear','馬','#d0a8ff','plume:#ffffff');
tkLkDef('黃忠','三國','broad','cnheavy','#6a4a2a #3a2a1a #e0a840 #7a5a2a','plumehelm','#e4e4e8 top','cape','bow','','#ffc04a','old beard:long plume:#e0a840');
tkLkDef('姜維','三國','tall','cnheavy','#28586a #1a2a30 #e0b84a #2a7a7a','plumehelm','#14100e short','cape','trident','','#4ae8d8','plume:#3ad0c0');
tkLkDef('張遼','三國','broad','cnheavy','#3a3a4a #1a1a20 #d0a840 #2a2a3a','plumehelm','#14100e short','cape+kaoqi','poledao','遼','#ffb050','beard:must plume:#8a1a1a');
tkLkDef('太史慈','三國','broad','cnlight','#4a6a34 #2a2a1a #e0c060 #3a5a2a','band','#14100e short','quiver','bow','','','beard:must sc:#e0c060');
tkLkDef('黃蓋','三國','broad','cnheavy','#7a3a1e #2a1a10 #d8a040 #8a3a1a','band','#d8d8dc top','cape','club','','','old beard:full sc:#c8301e');
tkLkDef('魏延','三國','broad','cnheavy','#5a1e1e #1a1012 #b8a080 #3a1416','plumehelm','#14100e wild','cape','poledao','','','beard:full paint plume:#2a2a2a');
tkLkDef('張角','三國','tall','cnrobe','#d8b030 #5a3a14 #f0e0a0 #c8a020','band','#2a1a14 long','cape','jian','黃','#ffe04a','beard:long sc:#f0d040');
tkLkDef('龐統','三國','tall','cnrobe','#4a3a2a #c8b890 #2a2018 #3a2e22','lunjin','#14100e wild','none','fan','鳳','','beard:full');
tkLkDef('郭嘉','三國','slim','cnrobe','#3a4a6a #d8d4c8 #9ab0d0 #2a3550','lunjin','#14100e long','none','jian','','','');
tkLkDef('周泰','三國','broad','cnbrute','#3a3020 #1a1a1a #a89060 #2a2a2a','band','#14100e wild','none','dao','','','scar beard:goat sc:#5a1a1a');
// ── 戰國（群雄割據）──
tkLkDef('織田信長','戰國','tall','jpnanban','#17151d #3a1a1a #e0b84a #a01818','none','#14100e top','cape','matchlock','天','#ff3a2a','beard:must');
tkLkDef('豐臣秀吉','戰國','slim','jpdo','#d8b040 #7a4a1a #c83a1a #c8461a','kabuto:sun','#2a1a14 short','jin+flag','tachi','吉','#ffd84a','beard:must sk:#dcae84');
tkLkDef('德川家康','戰國','broad','jpdo','#2e3c2e #1a2018 #d0a84a #4a5a3a','kabuto:fern','#14100e top','jin+flag','katana','葵','#9ae070','');
tkLkDef('武田信玄','戰國','huge','jpodo','#9a1a1a #2a1414 #ecdcaa #7a1a1a','kabuto:lion','#e8e4e0 top','jin','warfan','風','#ff5a2a','beard:full');
tkLkDef('上杉謙信','戰國','tall','jpodo','#eceff5 #263452 #4a6aa0 #dfe3ee','zukin','#14100e top','cape','tachi','毘','#a8dcff','');
tkLkDef('伊達政宗','戰國','tall','jpdo','#1c2438 #10141e #e0b84a #2a3a6a','kabuto:crescent','#14100e short','jin','katana','龍','#5ab8ff','patch');
tkLkDef('真田幸村','戰國','tall','jpdo','#b41a1a #2a1010 #e0b84a #c42a2a','kabuto:kuwagata','#1a1214 wild','flag','jumonji','六','#ff7a2a','coins');
tkLkDef('本多忠勝','戰國','huge','jpodo','#1c1c22 #2a2a30 #d0a84a #3a3a44','kabuto:antler','#14100e top','none','yari','','#ffd060','beads');
tkLkDef('明智光秀','戰國','slim','jpdo','#4a4a7a #1a1a2a #b0b8ea #6e5ea8','kabuto:wing','#14100e top','cape','tachi','桔','#b09aff','');
tkLkDef('前田慶次','戰國','huge','kabuki','#6a2a8a #e84a8a #f0c040 #8a2a5a','none','#14100e wild','horo','kanabo','花','#ff5ad0','scar flower');
tkLkDef('石田三成','戰國','slim','jpdo','#34463a #1a201a #d0d0dc #2a3a2a','kabuto:kanji','#14100e top','flag','tessen','吉','#c8f0ff','');
tkLkDef('島津義弘','戰國','huge','jpodo','#3a2a20 #1a1410 #e0b84a #2a1a14','kabuto:cross','#14100e top','jin','nodachi','十','#ff8a2a','beard:full');
tkLkDef('毛利元就','戰國','tall','jpdo','#2a5a4a #1a2a24 #e0b84a #3a6a5a','eboshi','#c8c8c8 top','quiver','bow','三','#7ae0c0','old beard:goat');
tkLkDef('服部半藏','戰國','slim','ninja','#1e2230 #2a2e3c #9a9aa8 #4a1a2a','ninjahood','#14100e short','scarf','kusari','','#a070ff','mask');
tkLkDef('雜賀孫市','戰國','broad','jpronin','#2a2a2e #4a3a2a #f0e8d8 #1a1a1e','band','#2a1a14 wild','cape','bigmatch','烏','#ffb040','sc:#f0e8d8 crow');
tkLkDef('濃姬','戰國','fem','jplady','#4a2458 #8a2a5a #e8c870 #24142e','kanzashi','#14100e long','none','naginata','蝶','#d07aff','fem');
tkLkDef('阿市','戰國','fem','jplady','#f2dce4 #c84a6a #e8c870 #f6eaee','kanzashi','#14100e long','none','bow','櫻','#ffb0c8','fem');
tkLkDef('千利休','戰國','slim','tea','#2a2420 #4a3e30 #c08a2a #1e1a18','sosho','#3a3a3a bald','none','tessen','','','old');
tkLkDef('柴田勝家','戰國','huge','jpodo','#3a2a1e #1a1410 #c8a050 #4a3020','kabuto:kuwagata','#14100e top','jin','ono','','','beard:full');
tkLkDef('井伊直政','戰國','tall','jpdo','#c41a1a #2a1010 #e0b84a #b81a1a','kabuto:horns','#14100e top','flag','yari','井','#ff4a3a','');
tkLkDef('加藤清正','戰國','broad','jpdo','#2a2a30 #1a1a20 #e0e0e8 #3a3a44','kabuto:tall','#14100e top','flag','kamayari','','','beard:full');
tkLkDef('直江兼續','戰國','tall','jpdo','#244a6a #10202e #e0b84a #2a4a7a','kabuto:kanji','#14100e top','jin','katana','愛','#7ac8ff','');
tkLkDef('風魔小太郎','戰國','tall','ninja','#2a1416 #4a1a1a #c8404a #3a1014','none','#b8281e wild','scarf','twinkat','','#ff3a3a','mask');
tkLkDef('竹中半兵衛','戰國','slim','jprobe','#e8e2d0 #3a5a4a #3a6a5a #2a3a30','eboshi','#14100e top','none','warfan','','#a8f0d0','');
tkLkDef('黑田官兵衛','戰國','tall','jprobe','#2a2a34 #6a5a3a #c8b080 #1a1a22','zukin','#14100e top','none','warfan','','','');
tkLkDef('長宗我部元親','戰國','tall','jpdo','#4a2a6a #1a1424 #d0b0f0 #3a2a5a','kabuto:kuwagata','#14100e top','flag','yari','七','','');
tkLkDef('北條氏康','戰國','broad','jpdo','#2a3a5a #141a2a #e0b84a #2a3050','kabuto:sun','#14100e top','jin','tachi','北','','scar');
tkLkDef('北條綱成','戰國','tall','jpdo','#c8a020 #2a2010 #2a2010 #e8c020','kabuto:kuwagata','#14100e top','flag','yari','八','#ffe04a','');
tkLkDef('今川義元','戰國','broad','jpdo','#e8dcc0 #6a2a4a #e0b84a #8a3a6a','eboshi','#14100e top','jin','tachi','今','','');
// ── 燈守（除魔一族，原創）──
tkLkDef('燈婆','燈守','old','tomo','#5a3a6a #2a1a2a #f0b44c #3a2a4a','hood','#d8d4cc bun','none','lanternstaff','燈','#ffb44c','old fem');
tkLkDef('汐見蒼嵐','燈守','broad','tomo','#1e4a6a #10202e #6ad0e0 #2a6a8a','band','#2a3a4a wild','scarf','harpoon','潮','#4ac8ff','sc:#6ad0e0');
tkLkDef('櫻守彌生','燈守','fem','miko','#c8323c #f6f2ee #f0a0b8 #f8e8ec','miko','#14100e long','shawl','gohei','櫻','#ffa0c0','fem');
tkLkDef('鍛冶烈山','燈守','huge','smith','#5a3a24 #2a2020 #ff8a2a #3a2a20','band','#3a1a14 wild','none','hammer','鍛','#ff7a2a','beard:full sc:#c83a1a');
tkLkDef('墨染道玄','燈守','tall','tomo','#1a1a22 #3a3a48 #c8323c #22222a','eboshi','#a8a8b0 long','cape','ofuda','符','#c0a0ff','beard:goat');
tkLkDef('雪見無月','燈守','fem','ninja','#e6eaf2 #2a3040 #7ab0e0 #c8d8ec','none','#eef2f8 long','scarf','twinkat','雪','#bfe8ff','fem');
tkLkDef('望月紫苑','燈守','fem','tomo','#6a3a8a #ecdff4 #d8b0ff #4a2a6a','kanzashi','#2a1a30 long','shawl','moonstaff','月','#c890ff','fem');
tkLkDef('影月','燈守','fem','tomo','#2a1a2a #8a1a2a #f0b44c #6a1428','band','#1a1014 long','scarf','nodachi','影','#ff4a6a','fem sc:#c8323c');
tkLkDef('朱音','燈守','fem','tomo','#c8323c #fff4e0 #f0c040 #e86a2a','band','#2a1418 tied','scarf','katana','緋','#ff6a3a','fem sc:#f0c040');
tkLkDef('蒼真','燈守','tall','tomo','#2f5aa8 #1c2440 #bfe0ff #3a6ab8','band','#1b2540 wild','cape','spear','滄','#5ab0ff','sc:#bfe0ff');
tkLkDef('小葵','燈守','fem','tomo','#3e9b5a #5a3a24 #f4e6b0 #2e8a4a','none','#4a2e1e bob','quiver','bow','嵐','#7aff9a','fem');
tkLkDef('玄','燈守','old','tomo','#b8862f #3a2a4a #6a4aa0 #8a6a2a','eboshi','#e4ddd6 long','cape','shakujo','玄','#ffd870','old beard:long');
tkLkDef('鐵牙','燈守','broad','cnbrute','#5a5a6a #1a1a2a #e8c050 #4a4a5a','band','#1a1a1a wild','scarf','fist','牙','#9af0ff','sc:#e8c050');
tkLkDef('豪','燈守','huge','jpodo','#7a5a2a #2a1a14 #e8c050 #9a7a3a','kabuto:horns','#2a1a14 top','none','maul','豪','#ffb040','beard:must');
tkLkDef('焰丸','燈守','tall','tomo','#aa4a2a #2a1a14 #f0c050 #da6a3a','band','#3a1a14 short','none','cannon','焰','#ff7a2a','sc:#f0c050');
tkLkDef('彩羽','燈守','fem','miko','#2a8a8a #f4f0ec #e8c050 #5ad0c8','kanzashi','#1a2a2a long','shawl','twinfan','舞','#6af0e0','fem');
// ---------- 2. 查詢 ----------
const TKLK_CLS={glaive:'pole',serpent:'pole',halberd:'pole',spear:'pole',trident:'pole',poledao:'pole',yari:'pole',jumonji:'pole',kamayari:'pole',naginata:'pole',lanternstaff:'pole',harpoon:'pole',shakujo:'pole',moonstaff:'pole',
 jian:'blade',dao:'blade',katana:'blade',tachi:'blade',nodachi:'great',club:'heavy',kanabo:'heavy',hammer:'heavy',maul:'heavy',axe:'heavy',ono:'heavy',
 twinsw:'twin',twinji:'twin',twinkat:'twin',twinfan:'twin',kusari:'kusari',fan:'fan',darkfan:'fan',silkfan:'fan',warfan:'fan',tessen:'fan',ofuda:'fan',gohei:'fan',bow:'bow',matchlock:'gun',bigmatch:'gun',cannon:'gun',fist:'fist'};
function tkLkName(x){if(x==null)return '';if(typeof x==='string')return x;const d=x.def||x;return String(d.name||d.n||x.name||x.n||'');}
function tkLkNamed(nm){if(!nm)return null;return TKLOOK[nm]||TKLOOK[TKLK_ALIAS[nm]]||null;}
function tkLookOf(x){try{
 const nm=tkLkName(x);let L=tkLkNamed(nm);if(!L&&x&&typeof x==='object'){const d=x.def||x;L=tkLkNamed(d.id)||tkLkNamed(String(d.id||'').replace(/^p_/,''));}
 if(L)return L;const k='g|'+nm+'|'+(x&&x.def?x.def.id:x&&x.id||'');if(TKLK.gen[k])return TKLK.gen[k];
 return TKLK.gen[k]=tkLkGen(x,nm);}catch(e){tkLkErr('lookOf',e);return tkLkGen(null,'');}}
// 無專屬造型：依世界＋身分＋名字雜湊生成（同名永遠同一套）
function tkLkGen(x,nm){
 let st={world:'燈守',role:'exorcist',fem:0,lord:0};try{if(typeof tkStyleOf==='function'&&x!=null)st=tkStyleOf(x)||st;}catch(e){}
 const d=x&&typeof x==='object'?(x.def||x):{};const hs=tkLkHash(nm+(d.id||'')),pk=a=>a[hs%a.length],pk2=a=>a[(hs>>4)%a.length];
 const camp=(d.pr&&d.pr.c)||d.camp||'',R=st.role,wd=st.world;const wpn=String(d.wpn||d.w||'');
 const base=tkLkHex(d.col||'#6a4a3a'),acc=tkLkHex(d.col2||'#d8b040');
 let L;
 if(wd==='三國'){
  const cc={魏:['#24283c','#3a4a8a'],蜀:['#2a5a40','#a02a24'],吳:['#a02a24','#d8602a'],群雄:['#4a2440','#6a3a2a']}[camp]||[tkLkSh(base,-.25),base];
  const c1=tkLkMix(cc[0],base,.3),cp=tkLkMix(cc[1],base,.25);
  if(st.fem)L=tkLkDef(nm,wd,'fem','cnlady',`${tkLkSh(base,.1)} #f0e0e4 #e8c870 ${tkLkSh(cp,.4)}`,'hairpins','#14100e bun','shawl',pk(['silkfan','jian','bow']),'','','fem');
  else if(/scholar|taoist|doctor|merchant|courtier/.test(R))L=tkLkDef(nm,wd,pk(['slim','tall','old']),'cnrobe',`${pk(['#e8e2d0','#2c3a58','#d9cfb2','#3a4636','#5c2a2a'])} ${pk2(['#2a3858','#c8b890','#3a2a2a','#d8d4c8'])} #d8b040 ${c1}`,pk(['lunjin','guan','lunjin']),'#14100e '+pk(['long','top']),pk(['none','cape']),R==='taoist'?'jian':pk(['fan','fan','jian']),'','',pk(['beard:goat','beard:must','','beard:long']));
  else{const wp={spear:pk(['spear','spear','trident','halberd']),katana:pk(['jian','dao','dao']),hammer:pk(['club','axe']),bow:'bow',staff:'poledao',fans:'jian',cannon:'bow'}[wpn]||pk(['spear','dao','poledao','jian']);
   L=tkLkDef(nm,wd,pk(['broad','tall','tall','huge']),pk(['cnheavy','cnheavy','cnlight']),`${c1} ${tkLkSh(c1,-.4)} ${pk(['#d8b040','#c0c4cc','#c8a050'])} ${cp}`,pk(['plumehelm','plumehelm','band','none']),'#14100e '+pk(['short','top','wild']),pk(['cape','cape','none','scarf']),wp,'','',pk(['beard:must','beard:full','','beard:goat'])+' plume:'+pk(['#c81e1e','#e8e2d0','#2a2a2a','#d8b040']));}}
 else if(wd==='戰國'){
  const c1=tkLkMix(pk(['#2a2a34','#5a1a1a','#1e2a40','#2e3c2e','#3a2a1e','#4a2a5a']),base,.3);
  if(R==='ninja')L=tkLkDef(nm,wd,'slim','ninja',`${pk(['#1e2230','#24262e','#2a1e26'])} #2a2e3c #9a9aa8 ${tkLkSh(base,-.2)}`,'ninjahood','#14100e short','scarf',pk(['twinkat','kusari','katana']),'','','mask'+(st.fem?' fem':''));
  else if(st.fem||R==='lady')L=tkLkDef(nm,wd,'fem','jplady',`${tkLkSh(base,-.1)} ${pk(['#8a2a3a','#e8dcc8','#2a3a6a'])} #e8c870 ${tkLkSh(base,-.4)}`,'kanzashi','#14100e long','none',pk(['naginata','tessen','bow']),'','','fem');
  else if(R==='monk')L=tkLkDef(nm,wd,'tall','tea',`#2a2a2e #3a3a40 #c8902a #1e1e22`,'zukin','#14100e bald','none','naginata','','','');
  else if(/tea|merchant|scholar|courtier|doctor/.test(R))L=tkLkDef(nm,wd,pk(['slim','tall','old']),'jprobe',`${pk(['#4a5a6a','#6a5a3a','#3a4a3a','#5a3a3a'])} ${pk2(['#24201e','#3a3a44','#4a4030'])} #c8a050 #24201e`,R==='tea'?'sosho':pk(['eboshi','none']),'#14100e top','none',pk(['tessen','warfan','katana']),'','',pk(['','beard:goat','beard:must']));
  else if(R==='ronin'||R==='pirate')L=tkLkDef(nm,wd,'tall','jpronin',`${pk(['#5a5048','#3a4250','#4a3a3a','#2a4a6a'])} #2c2a30 #c8a050 #3a3036`,pk(['band','none','kasa']),'#14100e '+pk(['wild','top']),pk(['none','scarf']),pk(['katana','nodachi','yari']),'','','');
  else{const wp={spear:pk(['yari','yari','jumonji','kamayari']),katana:pk(['katana','tachi','nodachi']),hammer:pk(['kanabo','ono']),bow:'bow',cannon:'matchlock',staff:'warfan',fans:pk(['katana','warfan'])}[wpn]||pk(['yari','katana','tachi','matchlock']);
   L=tkLkDef(nm,wd,pk(['broad','tall','tall','huge']),pk(['jpdo','jpdo','jpodo']),`${c1} ${tkLkSh(c1,-.45)} ${pk(['#d8b040','#e8e0d0','#c8302a','#6a9ad8'])} ${tkLkSh(base,-.1)}`,'kabuto:'+pk(['kuwagata','sun','crescent','fern','wing','horns','tall','kanji','none']),'#14100e top',pk(['jin','flag','flag','jin+flag']),wp,(nm||'武')[0],'',pk(['','beard:must','beard:full','']));}}
 else{const R2=R;
  if(R2==='miko'||(st.fem&&hs%3===0))L=tkLkDef(nm,wd,'fem','miko',`#c8323c #f6f2ee ${acc} ${tkLkSh(base,.3)}`,'miko','#14100e long','shawl','gohei','','','fem');
  else if(R2==='ninja')L=tkLkDef(nm,wd,st.fem?'fem':'slim','ninja',`#22242e #2a3040 ${acc} ${base}`,'ninjahood','#14100e short','scarf','twinkat','','',(st.fem?'fem ':'')+'mask');
  else{const wp={katana:'katana',spear:'spear',bow:'bow',staff:'shakujo',fist:'fist',hammer:'maul',cannon:'cannon',fans:'twinfan'}[wpn]||pk(['katana','ofuda','lanternstaff','spear']);
   L=tkLkDef(nm,wd,st.fem?'fem':pk(['tall','broad','slim']),'tomo',`${base} ${tkLkHex(d.leg||'#2a2234')} ${acc} ${tkLkSh(base,-.2)}`,pk(['band','eboshi','band','none']),tkLkHex(d.hair||'#14100e')+' '+(st.fem?'long':pk(['short','wild','top'])),pk(['scarf','cape','none']),wp,'','',st.fem?'fem':'');}}
 delete TKLOOK[nm];if(!nm)L.n='_'+hs;L.named=0;L.gen=1;if(st.fem&&!L.fem){L.fem=1;}
 if(L.fem)L.beard='';return L;}
// ---------- 3. 姿勢 ----------
const TKLK_B={tall:{sw:13,hw:8.4,hd:1.08},broad:{sw:15,hw:9.6,hd:1.06},huge:{sw:17.4,hw:11,hd:1.02},slim:{sw:11.8,hw:7.9,hd:1.08},fem:{sw:10.6,hw:8.8,hd:1.1},old:{sw:12.4,hw:8.6,hd:1.08}};
function tkLkPose(L,B,pose,ph){
 const cls=TKLK_CLS[L.wp]||'blade',sw=B.sw,PI=Math.PI,TAU=PI*2,s1=Math.sin(ph*TAU),s2=Math.sin(ph*TAU*2);
 const P={cls,lean:0,bob:s1*.55,hx:0,hy:-49.5,ff:[10.5,0],bf:[-10,0],H1:[sw+5,-16],a1:PI-.5,H0:[-sw-1.2,-8.5],a0:null,two:0,tilt:0,fx:'',open:0};
 const two2=L.wp==='katana'||L.wp==='nodachi'||L.wp==='tachi'&&0;
 if(pose==='walk'){const w=Math.sin(ph*TAU*2);P.ff=[2+w*9,0];P.bf=[-2-w*9,0];P.bob=Math.abs(Math.cos(ph*TAU*2))*-1.2;pose='idle';}
 if(L.old){P.lean=.05;}
 if(pose==='attack'){P.lean=.14;P.hx=3;P.hy=-45.5;P.ff=[20,0];P.bf=[-12.5,0];P.bob=s1*.3;
  switch(cls){case 'pole':P.H1=[sw+21,-23];P.a1=PI/2+.08;P.two=-15;P.fx='thrust';break;
   case 'blade':P.H1=[sw+16,-21];P.a1=PI/2-.45;P.fx='slash';if(two2)P.two=-4.5;break;
   case 'great':P.H1=[sw+12,-17];P.a1=PI/2-.62;P.two=-6;P.fx='slash';break;
   case 'heavy':P.H1=[sw+13,-19];P.a1=PI/2-.55;P.two=L.b==='huge'?-8:0;P.fx='smash';break;
   case 'twin':P.H1=[sw+17,-24];P.a1=PI/2+.25;P.H0=[sw+5,-13];P.a0=PI/2-.55;P.fx='slash';break;
   case 'kusari':P.H1=[sw+10,-26];P.a1=PI/2+.7;P.H0=[sw+2,-18];P.fx='chain';break;
   case 'fan':P.H1=[sw+15,-31];P.a1=PI/2+.85;P.fx='wind';break;
   case 'bow':P.H1=[sw+17,-28];P.a1=PI;P.H0=[1,-31];P.fx='arrow';break;
   case 'gun':P.H1=[sw+3,-27];P.a1=PI/2;P.two=11;P.fx='muzzle';break;
   case 'fist':P.H1=[sw+23,-26];P.H0=[sw*.1,-22];P.fx='punch';break;}}
 else if(pose==='cast'){P.lean=-.04;P.H1=[sw*.45+4,-52];P.a1=PI-.06;P.H0=[sw*.3+7,-26];P.open=1;P.fx='cast';
  if(cls==='twin'){P.H0=[-sw*.2,-50];P.a0=PI+.25;P.open=0;}if(cls==='bow'||cls==='gun'){P.H1=[sw+9,-30];P.a1=PI-.3;P.H0=[-sw*.3,-50];P.open=2;}if(cls==='fist'){P.H1=[sw*.4+3,-52];P.H0=[-sw*.4-2,-50];}}
 else if(pose==='hit'){P.lean=-.24;P.hx=-3;P.hy=-48;P.ff=[5,0];P.bf=[-13,0];P.H1=[sw+3,-5];P.a1=PI/2-.95;P.H0=[-sw-6,-23];P.tilt=-.28;P.fx='hit';if(cls==='twin')P.a0=-.6;}
 else{switch(cls){case 'pole':P.H1=[sw+9,-20+s1*.4];P.a1=PI-.1;break;
   case 'blade':P.H1=[sw+5,-13];P.a1=PI-.78;if(two2){P.H1=[sw*.5+6,-12];P.two=-4.5;P.a1=PI-.55;}break;
   case 'great':P.H1=[sw*.5+3,-21];P.a1=-2.45;P.two=-6;break;
   case 'heavy':P.H1=[sw*.55+3,-21];P.a1=-2.3;break;
   case 'twin':P.H1=[sw+5,-12];P.a1=PI-.62;P.H0=[-sw-4.5,-11];P.a0=-(PI-.95);break;
   case 'kusari':P.H1=[sw+5,-14];P.a1=PI-.4;P.H0=[-sw-2,-13];break;
   case 'fan':P.H1=[sw*.45+5.5,-24];P.a1=PI-.14;if(L.wp==='warfan'||L.wp==='tessen'){P.H1=[sw+4,-17];P.a1=PI-.35;}break;
   case 'bow':P.H1=[sw+12,-20];P.a1=PI;P.H0=[-sw*.35,-6];break;
   case 'gun':P.H1=[sw*.5+5,-15];P.a1=PI-.78;P.two=9;break;
   case 'fist':P.H1=[sw+6,-24];P.H0=[sw*.25+3,-28];break;}
  P.H1[1]+=s1*.35;}
 if(P.two)P.H0=[P.H1[0]+Math.sin(P.a1)*P.two,P.H1[1]+Math.cos(P.a1)*P.two];
 return P;}
// 兩節肢體反向運動
function tkLkIK(ax,ay,bx,by,l1,l2,bend){let dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy);const m=l1+l2-.01;if(d>m){bx=ax+dx/d*m;by=ay+dy/d*m;d=m;}d=Math.max(d,Math.abs(l1-l2)+.01);
 const a=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d)))),b=Math.atan2(by-ay,bx-ax)+bend*a;return [ax+Math.cos(b)*l1,ay+Math.sin(b)*l1,bx,by];}
// ---------- 4. 繪圖小工具 ----------
const TKLK_OL='#160c11';
function tkLkPath(c,pts){c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();}
function tkLkPoly(c,pts,f,s){tkLkPath(c,pts);if(f){c.fillStyle=f;c.fill();}if(s!==0){c.strokeStyle=s||TKLK_OL;c.stroke();}}
function tkLkLimb(c,x1,y1,x2,y2,w1,w2,f){c.strokeStyle=TKLK_OL;const a=Math.atan2(y2-y1,x2-x1);c.beginPath();c.arc(x1,y1,w1/2,a+Math.PI/2,a+Math.PI*1.5);c.arc(x2,y2,w2/2,a-Math.PI/2,a+Math.PI/2);c.closePath();c.fillStyle=f;c.fill();c.strokeStyle=TKLK_OL;c.stroke();}
function tkLkLG(c,x1,y1,x2,y2,st){const g=c.createLinearGradient(x1,y1,x2,y2);st.forEach((s,i)=>g.addColorStop(i/(st.length-1),s));return g;}
function tkLkMetal(c,col,x1,y1,x2,y2){return tkLkLG(c,x1,y1,x2,y2,[tkLkSh(col,.45),tkLkSh(col,.05),tkLkSh(col,-.35),tkLkSh(col,.12)]);}
function tkLkGold(c,x,y,r){const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);g.addColorStop(0,'#fff3b8');g.addColorStop(.55,'#e0b44a');g.addColorStop(1,'#7a5214');return g;}
function tkLkGlyph(c,s,x,y,sz,col){if(!s)return;c.save();c.font=`900 ${sz}px ${typeof FONT!=='undefined'?FONT:'serif'}`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(s[0],x,y);c.restore();}
function tkLkSeg(c,x1,y1,x2,y2,w,col){const ps=c.strokeStyle,pw=c.lineWidth;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.strokeStyle=ps;c.lineWidth=pw;}
// ---------- 5. 武器（原點＝握點，-y＝刃尖方向）----------
function tkLkWeapon(c,L,wp,ph,atk){const lw=c.lineWidth,st=(col)=>{c.strokeStyle=col||TKLK_OL;c.stroke();},S=Math.sin(ph*Math.PI*2);
 const steel=(y1,y2,w=2.4)=>tkLkLG(c,-w,0,w,0,['#7a8290','#f4f8ff','#c8d0dc','#5a606c']),gold='#e0b84a',c3=L.c3,c1=L.c1;
 const shaft=(y1,y2,w,col)=>{c.fillStyle=col||'#3a2416';c.fillRect(-w/2,y1,w,y2-y1);c.strokeStyle=TKLK_OL;c.strokeRect(-w/2,y1,w,y2-y1);};
 const tassel=(y,col)=>{c.save();c.translate(0,y);c.rotate(S*.18+(atk?.5:0));c.fillStyle=col;c.beginPath();c.moveTo(-1.2,0);c.quadraticCurveTo(-5,5,-3+S,11);c.lineTo(3+S,11);c.quadraticCurveTo(5,5,1.2,0);c.closePath();c.fill();st();c.restore();};
 const ring=(y,w)=>{c.fillStyle=gold;c.fillRect(-w/2-.4,y-1,w+.8,2);st();};
 switch(wp){
 case 'glaive':{shaft(-44,40,2.4,'#2a5a3a');for(let y=-38;y<34;y+=6)ring(y,2.4);tassel(-44,'#c81e1e');
  c.fillStyle=tkLkLG(c,-2,0,16,0,['#9aa4b0','#ffffff','#b8c4d0']);c.beginPath();c.moveTo(-1.5,-44);c.quadraticCurveTo(2,-58,-2,-72);c.quadraticCurveTo(14,-62,13,-48);c.quadraticCurveTo(8,-44,4,-46);c.lineTo(1.5,-44);c.closePath();c.fill();st();
  c.fillStyle=gold;c.beginPath();c.moveTo(-3,-41);c.lineTo(5,-43);c.lineTo(3.5,-49);c.lineTo(-2.5,-47);c.closePath();c.fill();st();c.fillStyle='#2a5a3a';c.beginPath();c.arc(1,-45,1.2,0,7);c.fill();
  c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=lw*.8;c.beginPath();c.moveTo(11,-50);c.quadraticCurveTo(12,-60,0,-69);c.stroke();break;}
 case 'serpent':{shaft(-40,42,2.2,'#1e1a1e');ring(-40,2.2);tassel(-40,'#a01a1a');c.fillStyle=steel();c.beginPath();c.moveTo(-1.6,-40);
  for(let i=0;i<=6;i++)c.lineTo(-1.6+Math.sin(i*1.3)*2.4-i*.05,-40-i*3.4);c.lineTo(0,-64);for(let i=6;i>=0;i--)c.lineTo(1.6+Math.sin(i*1.3)*2.4+i*.05,-40-i*3.4);c.closePath();c.fill();st();break;}
 case 'halberd':{shaft(-46,40,2.4,'#5a1a1a');for(let y=-40;y<34;y+=8)ring(y,2.4);tassel(-42,'#e8c040');
  c.fillStyle=steel();tkLkPath(c,[[-1.4,-46],[0,-64],[1.4,-46]]);c.fill();st();
  for(const sd of [1,-1]){c.fillStyle=tkLkLG(c,0,-46,0,-36,['#ffffff','#9aa4b0']);c.beginPath();c.moveTo(sd*1.2,-49);c.quadraticCurveTo(sd*9,-54,sd*11,-46);c.quadraticCurveTo(sd*9,-38,sd*1.2,-41);c.quadraticCurveTo(sd*6,-45,sd*1.2,-49);c.fill();st();}
  c.fillStyle=gold;c.fillRect(-2.2,-46,4.4,5);st();break;}
 case 'spear':case 'trident':case 'harpoon':{shaft(-40,40,2.1,wp==='spear'?'#d8d0c0':'#2a3a4a');tassel(-40,L.sc||'#c81e1e');
  c.fillStyle=steel();if(wp==='spear'){c.beginPath();c.moveTo(0,-58);c.quadraticCurveTo(3.4,-48,1.4,-40);c.lineTo(-1.4,-40);c.quadraticCurveTo(-3.4,-48,0,-58);c.fill();st();c.strokeStyle='rgba(60,70,90,.6)';c.beginPath();c.moveTo(0,-56);c.lineTo(0,-42);c.stroke();}
  else{for(const dx of [-4,0,4]){c.beginPath();c.moveTo(dx,-(dx?52:58));c.lineTo(dx+1.1,-43);c.lineTo(dx-1.1,-43);c.closePath();c.fill();st();}c.fillStyle=gold;c.fillRect(-5,-44,10,2.4);st();if(wp==='harpoon'){c.strokeStyle='#d8c8a0';c.beginPath();c.moveTo(0,30);c.quadraticCurveTo(-10,40+S*3,-6,52);c.stroke();}}
  c.fillStyle=gold;c.fillRect(-1.6,-41,3.2,2.4);st();break;}
 case 'poledao':{shaft(-36,40,2.4,'#2a2a2e');tassel(-36,'#c81e1e');c.fillStyle=tkLkLG(c,-3,0,10,0,['#9aa4b0','#ffffff','#a8b4c0']);c.beginPath();c.moveTo(-2,-36);c.lineTo(-2.4,-60);c.quadraticCurveTo(4,-64,9,-56);c.quadraticCurveTo(8,-44,2,-36);c.closePath();c.fill();st();ring(-36,3);break;}
 case 'yari':case 'jumonji':case 'kamayari':{shaft(-46,40,2,'#1a1214');ring(-46,2);c.fillStyle=steel();const T=wp==='yari'?-72:-62;
  c.beginPath();c.moveTo(0,T);c.lineTo(1.5,-48);c.lineTo(-1.5,-48);c.closePath();c.fill();st();
  if(wp==='jumonji'){c.beginPath();c.moveTo(-11,-51);c.quadraticCurveTo(0,-49,11,-51);c.lineTo(0,-47);c.closePath();c.fill();st();}
  if(wp==='kamayari'){c.beginPath();c.moveTo(1,-50);c.quadraticCurveTo(10,-50,11,-58);c.quadraticCurveTo(7,-52,1,-53);c.closePath();c.fill();st();}
  if(wp==='yari'){c.strokeStyle='rgba(255,255,255,.75)';c.beginPath();c.moveTo(0,-70);c.lineTo(0,-50);c.stroke();}c.fillStyle='#e8e0d0';c.fillRect(-1.6,-47,3.2,4);st();break;}
 case 'naginata':{shaft(-34,40,2.1,'#3a1a24');ring(-34,2.1);c.fillStyle=steel();c.beginPath();c.moveTo(-1.3,-34);c.lineTo(-1.2,-50);c.quadraticCurveTo(1,-58,6,-62);c.quadraticCurveTo(4.5,-48,1.4,-34);c.closePath();c.fill();st();break;}
 case 'lanternstaff':case 'shakujo':case 'moonstaff':{shaft(-48,38,2,wp==='moonstaff'?'#4a2a6a':'#4a3420');
  if(wp==='lanternstaff'){c.strokeStyle='#2a1a10';c.beginPath();c.moveTo(0,-48);c.quadraticCurveTo(7,-52,9,-46);c.stroke();c.save();c.translate(9,-40+S*.6);
   const g=c.createRadialGradient(0,0,1,0,0,10);g.addColorStop(0,'rgba(255,210,120,.9)');g.addColorStop(1,'rgba(255,160,60,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,10,0,7);c.fill();
   c.fillStyle='#f6d48a';c.beginPath();c.ellipse(0,0,3.6,5,0,0,7);c.fill();st();c.fillStyle='#2a1a10';c.fillRect(-2.6,-6,5.2,1.5);c.fillRect(-2.6,4.6,5.2,1.5);c.fillStyle='#c8323c';c.fillRect(-.6,-3,1.2,6);c.restore();}
  else if(wp==='shakujo'){c.strokeStyle='#d8b040';c.lineWidth=lw*1.4;c.beginPath();c.ellipse(0,-54,4.2,6.2,0,0,7);c.stroke();for(const s of [-1,1]){c.beginPath();c.arc(s*4,-51+S*.4,1.4,0,7);c.stroke();}c.lineWidth=lw;c.beginPath();c.moveTo(0,-60);c.lineTo(0,-64);c.stroke();}
  else{c.fillStyle='#f0e0ff';c.beginPath();c.arc(0,-55,6,0,7);c.arc(2.6,-56.4,5,0,7,true);c.fill('evenodd');st();c.fillStyle='rgba(216,176,255,.5)';c.beginPath();c.arc(0,-55,9,0,7);c.fill();}
  break;}
 case 'jian':case 'twinsw':{const Ln=wp==='jian'?30:23;c.fillStyle=steel();c.beginPath();c.moveTo(-1.4,-3);c.lineTo(-1.3,-Ln+2);c.lineTo(0,-Ln);c.lineTo(1.3,-Ln+2);c.lineTo(1.4,-3);c.closePath();c.fill();st();
  tkLkSeg(c,0,-4,0,-Ln+3,lw*.6,'rgba(70,80,100,.6)');c.fillStyle=gold;tkLkPath(c,[[-4.2,-3.2],[4.2,-3.2],[2.4,-1],[-2.4,-1]]);c.fill();st();c.fillStyle='#3a2018';c.fillRect(-1,-1,2,6);c.fillStyle=gold;c.beginPath();c.arc(0,5.6,1.6,0,7);c.fill();tassel(6,L.sc||'#c81e1e');break;}
 case 'dao':{c.fillStyle=tkLkLG(c,-3,0,4,0,['#9aa4b0','#ffffff','#9aa4b0']);c.beginPath();c.moveTo(-1.6,-2.5);c.lineTo(-2.4,-22);c.quadraticCurveTo(-2,-30,3,-31);c.quadraticCurveTo(3.4,-14,2,-2.5);c.closePath();c.fill();st();
  c.fillStyle=gold;c.fillRect(-3.4,-3,6.8,2);st();c.fillStyle='#2a1a14';c.fillRect(-1,-1,2,6.5);c.strokeStyle=gold;c.beginPath();c.arc(0,7.2,1.8,0,7);c.stroke();break;}
 case 'katana':case 'tachi':case 'nodachi':case 'twinkat':{const Ln={katana:30,tachi:34,nodachi:50,twinkat:22}[wp],hl=wp==='nodachi'?11:wp==='twinkat'?5:7.5;
  c.fillStyle=tkLkLG(c,-1.5,0,1.5,0,['#c8d0dc','#ffffff','#8a94a4']);c.beginPath();c.moveTo(-1.1,-1.5);c.quadraticCurveTo(-1.6,-Ln*.6,1.6,-Ln);c.quadraticCurveTo(1.8,-Ln*.6,1.2,-1.5);c.closePath();c.fill();st();
  c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=lw*.6;c.beginPath();c.moveTo(.9,-3);c.quadraticCurveTo(1.3,-Ln*.6,1.4,-Ln+2);c.stroke();c.lineWidth=lw;
  c.fillStyle=wp==='tachi'?gold:'#2a2a2e';c.beginPath();c.ellipse(0,-1,3,1.2,0,0,7);c.fill();st();
  c.fillStyle=L.w==='燈守'?c1:'#1a1418';c.fillRect(-1.1,-.4,2.2,hl);st();c.fillStyle='rgba(255,255,255,.35)';for(let y=1;y<hl;y+=2)c.fillRect(-1.1,y,2.2,.6);
  if(L.w==='燈守'){c.strokeStyle='rgba(255,190,90,.55)';c.lineWidth=lw*2.2;c.beginPath();c.moveTo(1.6,-3);c.quadraticCurveTo(2.2,-Ln*.6,2,-Ln+2);c.stroke();c.lineWidth=lw;}break;}
 case 'club':case 'kanabo':{shaft(-14,12,2.2,'#2a1a14');const top=wp==='club'?-40:-46;c.fillStyle=tkLkMetal(c,'#4a4a52',-4,0,4,0);c.beginPath();c.moveTo(-2,-14);c.lineTo(-4.2,top+4);c.quadraticCurveTo(0,top-2,4.2,top+4);c.lineTo(2,-14);c.closePath();c.fill();st();
  c.fillStyle='#d8d0c0';for(let y=top+6;y<-16;y+=4.5)for(const sx of [-1,1]){c.beginPath();c.moveTo(sx*3.6,y);c.lineTo(sx*6,y-1);c.lineTo(sx*3.6,y-2);c.fill();}if(wp==='kanabo'){ring(-14,3.4);c.fillStyle='#c83a6a';c.fillRect(-1.1,-14,2.2,2);}break;}
 case 'hammer':case 'maul':{shaft(-30,14,2.4,'#3a2418');const hw=wp==='maul'?9:7,hh=wp==='maul'?9:6;c.fillStyle=wp==='maul'?tkLkLG(c,-hw,0,hw,0,['#8a6a3a','#d8b070','#6a4a24']):tkLkMetal(c,'#5a5a62',-hw,0,hw,0);c.fillRect(-hw,-30-hh,hw*2,hh);c.strokeStyle=TKLK_OL;c.strokeRect(-hw,-30-hh,hw*2,hh);
  c.fillStyle=gold;c.fillRect(-hw,-30-hh*.6,hw*2,1.2);if(wp==='hammer'){c.fillStyle='rgba(255,140,40,.55)';c.beginPath();c.arc(hw,-30-hh/2,3+S,0,7);c.fill();}break;}
 case 'axe':case 'ono':{shaft(-34,14,2.2,'#3a2418');c.fillStyle=tkLkLG(c,0,0,14,0,['#6a707c','#e8eef8','#9aa4b0']);c.beginPath();c.moveTo(1,-34);c.quadraticCurveTo(15,-40,15,-26);c.quadraticCurveTo(15,-14,1,-22);c.closePath();c.fill();st();
  if(wp==='ono'){c.beginPath();c.moveTo(-1,-31);c.lineTo(-6,-29);c.lineTo(-1,-26);c.fillStyle='#8a94a4';c.fill();st();}break;}
 case 'twinji':{shaft(-20,10,1.8,'#3a1a10');c.fillStyle=steel();tkLkPath(c,[[-1,-20],[0,-30],[1,-20]]);c.fill();st();c.fillStyle='#b8c0cc';c.beginPath();c.moveTo(1,-22);c.quadraticCurveTo(9,-26,8,-16);c.quadraticCurveTo(5,-19,1,-17);c.fill();st();break;}
 case 'kusari':{shaft(-8,6,1.8,'#3a2418');c.fillStyle=steel();c.beginPath();c.moveTo(-1,-8);c.quadraticCurveTo(10,-16,12,-6);c.quadraticCurveTo(7,-11,1,-6);c.closePath();c.fill();st();break;}
 case 'fan':case 'darkfan':{c.fillStyle=wp==='fan'?'#e8e2d0':'#3a2a4a';c.fillRect(-.9,-4,1.8,9);const fc=wp==='fan'?['#ffffff','#e8e4d8']:['#4a3a6a','#120e1a'];
  c.fillStyle=tkLkLG(c,0,-4,0,-24,fc);c.beginPath();c.moveTo(-1.5,-4);c.quadraticCurveTo(-10,-12,-7,-22);c.quadraticCurveTo(0,-27,7,-22);c.quadraticCurveTo(10,-12,1.5,-4);c.closePath();c.fill();st();
  c.strokeStyle=wp==='fan'?'rgba(120,110,90,.5)':'rgba(180,140,255,.5)';for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(0,-5);c.lineTo(i*2.2,-22.5+Math.abs(i)*.6);c.stroke();}
  c.fillStyle=wp==='fan'?gold:'#8a5aff';c.beginPath();c.arc(0,-5,1.6,0,7);c.fill();break;}
 case 'silkfan':{c.fillStyle='#e8c870';c.fillRect(-.7,-6,1.4,10);c.fillStyle=tkLkLG(c,-7,0,7,0,['#ffe0ec','#f6a8c8','#ffe0ec']);c.beginPath();c.arc(0,-13,7.2,0,7);c.fill();st();c.strokeStyle=gold;c.beginPath();c.arc(0,-13,5.5,0,7);c.stroke();
  c.strokeStyle='#e85a9a';c.lineWidth=lw*1.3;c.beginPath();c.moveTo(0,4);c.bezierCurveTo(-6,10+S*3,4,16,-3+S*2,24);c.stroke();c.lineWidth=lw;break;}
 case 'warfan':{c.fillStyle='#2a1a14';c.fillRect(-1,-4,2,12);c.fillStyle=tkLkLG(c,-9,0,9,0,['#1a1418','#3a3036','#1a1418']);c.beginPath();c.moveTo(-1.2,-4);c.quadraticCurveTo(-10,-10,-8,-20);c.quadraticCurveTo(0,-28,8,-20);c.quadraticCurveTo(10,-10,1.2,-4);c.closePath();c.fill();st(gold);
  c.fillStyle='#e8c040';c.beginPath();c.arc(0,-16,3.6,0,7);c.fill();c.fillStyle='#c81e1e';c.beginPath();c.arc(0,-16,2,0,7);c.fill();c.fillStyle='#e8e0d0';c.fillRect(-.6,8,1.2,4);break;}
 case 'tessen':case 'twinfan':{const o=wp==='twinfan'?1:0;c.fillStyle='#1a1418';c.fillRect(-.8,-3,1.6,6);c.fillStyle=o?tkLkLG(c,-9,0,9,0,[L.cp,'#fff4e0',L.cp]):tkLkLG(c,-9,0,9,0,['#2a2a30','#6a6a74','#2a2a30']);c.beginPath();c.moveTo(0,-1);c.arc(0,-1,15,-Math.PI/2-.75,-Math.PI/2+.75);c.closePath();c.fill();st();
  c.strokeStyle=o?gold:'rgba(220,220,230,.6)';for(let i=-3;i<=3;i++){const a=-Math.PI/2+i*.23;c.beginPath();c.moveTo(0,-1);c.lineTo(Math.cos(a)*15,-1+Math.sin(a)*15);c.stroke();}if(!o){c.fillStyle=c3;c.beginPath();c.arc(0,-11,2.2,0,7);c.fill();}break;}
 case 'ofuda':{for(let i=-1;i<=1;i++){c.save();c.rotate(i*.28);c.fillStyle='#f4ead0';c.fillRect(-2.2,-16,4.4,13);c.strokeStyle=TKLK_OL;c.strokeRect(-2.2,-16,4.4,13);c.fillStyle='#c8323c';c.fillRect(-.6,-14,1.2,8);c.fillRect(-1.6,-11,3.2,1);c.restore();}
  c.fillStyle='rgba(192,160,255,.35)';c.beginPath();c.arc(0,-12,9,0,7);c.fill();break;}
 case 'gohei':{c.fillStyle='#4a3420';c.fillRect(-.8,-20,1.6,26);c.strokeStyle=TKLK_OL;c.strokeRect(-.8,-20,1.6,26);for(const s of [-1,1]){c.fillStyle='#fffaf0';c.beginPath();let y=-20;c.moveTo(0,y);for(let i=0;i<4;i++){c.lineTo(s*(3.5+S*.4),y+2);c.lineTo(s*1.2,y+3);y+=3;}c.lineTo(0,y);c.closePath();c.fill();st();}break;}
 case 'bow':{const top=L.w==='戰國'?-38:-30,bot=L.w==='戰國'?22:28;c.strokeStyle='#2a1a10';c.lineWidth=lw*2.4;c.beginPath();c.moveTo(0,top);c.quadraticCurveTo(-9,(top+bot)/2-2,0,bot);c.stroke();
  c.strokeStyle=L.w==='戰國'?'#c8302a':'#8a5a2a';c.lineWidth=lw*1.3;c.stroke();c.lineWidth=lw*.5;c.strokeStyle='#f0e8d8';c.beginPath();c.moveTo(0,top);c.lineTo(atk?9:0.6,(top+bot)/2*.2+ (atk?0:0));c.lineTo(0,bot);c.stroke();c.lineWidth=lw;c.fillStyle='#e8d8b0';c.fillRect(-1.4,-3,2.8,6);break;}
 case 'matchlock':case 'bigmatch':{const big=wp==='bigmatch',Ln=big?44:38;c.fillStyle='#4a2a18';c.beginPath();c.moveTo(-1.8,2);c.lineTo(-2.6,12);c.lineTo(1.8,13);c.lineTo(1.6,2);c.closePath();c.fill();st();
  c.fillStyle=tkLkMetal(c,'#3a3a40',-2,0,2,0);c.fillRect(-1.3*(big?1.4:1),-Ln,2.6*(big?1.4:1),Ln+3);c.strokeStyle=TKLK_OL;c.strokeRect(-1.3*(big?1.4:1),-Ln,2.6*(big?1.4:1),Ln+3);c.fillStyle='#6a3a20';c.fillRect(-2,-Ln*.6,4,Ln*.6+2);c.strokeRect(-2,-Ln*.6,4,Ln*.6+2);
  c.fillStyle=gold;for(const y of [-Ln+1,-Ln*.6,-Ln*.3])c.fillRect(-2.2,y,4.4,1.3);c.fillStyle='#f08a2a';c.beginPath();c.arc(-3,-1,1+S*.3,0,7);c.fill();if(big){c.fillStyle='#f0e8d8';c.beginPath();c.arc(0,-Ln*.42,1.6,0,7);c.fill();}break;}
 case 'cannon':{c.fillStyle=tkLkMetal(c,'#6a4a30',-4,0,4,0);c.beginPath();c.moveTo(-3,6);c.lineTo(-3.6,-24);c.lineTo(3.6,-24);c.lineTo(3,6);c.closePath();c.fill();st();c.fillStyle=gold;for(const y of [-24,-14,-4])c.fillRect(-4,y,8,2);c.fillStyle='#1a1010';c.beginPath();c.ellipse(0,-24,2.6,1,0,0,7);c.fill();
  c.fillStyle='#f08a2a';c.beginPath();c.arc(-3,4,1.3+S*.3,0,7);c.fill();break;}
 case 'fist':break;
 default:{c.fillStyle=steel();c.fillRect(-1.2,-26,2.4,24);st();}}
 c.lineWidth=lw;}
// ---------- 6. 頭部 ----------
function tkLkHairBack(c,L,ph){const hc=L.hc,S=Math.sin(ph*Math.PI*2);c.fillStyle=hc;
 if(L.hs==='long'||(L.fem&&L.hs!=='bob'&&L.hs!=='bun'&&L.hs!=='tied')){c.beginPath();c.moveTo(-3,-6);c.bezierCurveTo(-9,2,-8+S,16,-6+S*1.5,25);c.lineTo(1,20);c.quadraticCurveTo(-1,8,4,2);c.closePath();c.fill();c.strokeStyle=TKLK_OL;c.stroke();}
 if(L.hs==='tied'){c.beginPath();c.moveTo(-2,-7);c.bezierCurveTo(-12,-8,-14+S,4,-17+S*2,16);c.lineTo(-11,12);c.quadraticCurveTo(-9,0,-1,-3);c.closePath();c.fill();c.strokeStyle=TKLK_OL;c.stroke();c.fillStyle=L.sc||'#c8323c';c.fillRect(-4,-8,3,3);}
 if(L.hs==='bun'&&L.fem){}}
function tkLkHead(c,L,P,ph,pose){const S=Math.sin(ph*Math.PI*2),hc=L.hc,sk=L.sk,OL=TKLK_OL,c1=L.c1,c3=L.c3,hd=L.hd,cr=L.cr,lw=c.lineWidth;
 const gold='#e0b84a',metal=(col)=>tkLkMetal(c,col,-6,-8,6,4);
 // 後層頭飾（幘巾垂帶、頭巾尾、雉翎）
 if(hd==='band'){c.strokeStyle=L.sc||c3;c.lineWidth=lw*1.8;c.beginPath();c.moveTo(-4.8,-2.5);c.bezierCurveTo(-10,-2+S,-13,3,-17+S*2,6+S);c.moveTo(-4.8,-2);c.bezierCurveTo(-9,1,-11,6+S,-14+S,11);c.stroke();c.lineWidth=lw;}
 if(hd==='lunjin'||hd==='kerchief'){c.fillStyle=hd==='lunjin'?L.c2:'#1d6a42';c.beginPath();c.moveTo(-4,-3);c.quadraticCurveTo(-9,4,-8+S,12);c.lineTo(-5+S,12);c.quadraticCurveTo(-5,4,-1,-1);c.closePath();c.fill();c.strokeStyle=OL;c.stroke();}
 if(hd==='pheasant'){c.lineWidth=lw*1.6;for(const s of [0,1]){c.strokeStyle=s?'#f0d8a0':'#c8a060';c.beginPath();c.moveTo(-1+s*2,-6);c.bezierCurveTo(-8-s*4,-26,-26-s*6,-30+S*2,-36-s*4,-14+S*3);c.stroke();c.strokeStyle='rgba(60,30,10,.7)';c.lineWidth=lw*.6;for(let i=1;i<9;i++){const k=i/9;c.beginPath();const px=(-1+s*2)*(1-k)**3+3*(1-k)**2*k*(-8-s*4)+3*(1-k)*k*k*(-26-s*6)+k**3*(-36-s*4),py=-6*(1-k)**3+3*(1-k)**2*k*-26+3*(1-k)*k*k*(-30+S*2)+k**3*(-14+S*3);c.moveTo(px-1,py-1);c.lineTo(px+1,py+1);c.stroke();}c.lineWidth=lw*1.6;}c.lineWidth=lw;}
 if(hd==='zukin'){c.fillStyle=L.w==='戰國'&&L.c1==='#eceff5'?'#f4f4f8':tkLkSh(L.c2,.2);c.beginPath();c.moveTo(-6,-4);c.quadraticCurveTo(-10,6,-9,13);c.lineTo(4,13);c.lineTo(2,4);c.closePath();c.fill();c.strokeStyle=OL;c.stroke();}
 if(hd==='kabuto'||hd==='plumehelm'||hd==='lionhelm'||hd==='tigerhelm'){// 錣・頓項（護頸）
  const col=hd==='kabuto'?c1:tkLkMix(c1,'#5a5a62',.35);
  if(hd==='kabuto'){for(let i=2;i>=0;i--){c.fillStyle=tkLkSh(col,-.1*i);c.beginPath();c.moveTo(-6.5-i*1.6,-3+i*2.6);c.quadraticCurveTo(-1,-2+i*3.2,6.5+i*.8,-3+i*2.4);c.lineTo(7+i*.9,0.2+i*2.6);c.quadraticCurveTo(-1,1.8+i*3.2,-7.5-i*1.8,0.6+i*2.8);c.closePath();c.fill();c.strokeStyle=OL;c.stroke();tkLkSeg(c,-6-i*1.6,-.4+i*2.8,6+i*.8,-.6+i*2.6,lw*.8,L.c3);}}
  else{c.fillStyle=metal(col);c.beginPath();c.moveTo(-6,-3);c.quadraticCurveTo(-9,4,-7,7);c.lineTo(-2,6);c.lineTo(-2,0);c.closePath();c.fill();c.strokeStyle=OL;c.stroke();}}
 // 臉
 c.fillStyle=sk;c.beginPath();c.moveTo(-4.6,-3);c.quadraticCurveTo(-5.2,-7.6,0,-7.4);c.quadraticCurveTo(5.4,-7.2,5.4,-2.4);c.quadraticCurveTo(5.8,1.4,4.8,3);c.quadraticCurveTo(3.6,6.2,1.4,6.6);c.quadraticCurveTo(-2.6,6.6,-4.2,2.6);c.closePath();c.fill();c.strokeStyle=OL;c.stroke();
 c.fillStyle='rgba(60,20,20,.18)';c.beginPath();c.moveTo(-4.6,-3);c.quadraticCurveTo(-4.4,4,0,6.4);c.quadraticCurveTo(-2.6,6.6,-4.2,2.6);c.closePath();c.fill();
 c.fillStyle=tkLkSh(sk,-.12);c.beginPath();c.ellipse(-3.2,.4,1.1,1.6,0,0,7);c.fill();
 const ex=L.fem?2.1:2.4;// 眼（3/4 向右）
 const eye=(x,w)=>{const ry=L.fem?1.05:.82;c.fillStyle='#fffaf0';c.beginPath();c.ellipse(x,-.5,w,ry,0,0,7);c.fill();c.fillStyle=L.fem?'#4a2030':'#2a1410';c.beginPath();c.arc(x+.3,-.45,L.fem?.7:.55,0,7);c.fill();c.fillStyle='#fff';c.fillRect(x+.35,-.95,.3,.3);
  c.strokeStyle=OL;c.lineWidth=lw*(L.fem?1:.85);c.beginPath();c.moveTo(x-w-.15,-.3-ry*.5);c.quadraticCurveTo(x,-.5-ry*1.25,x+w+.35,-.6-ry*.4);c.stroke();c.lineWidth=lw;};
 if(!L.mask){if(L.patch){eye(3.7,.95);c.fillStyle='#1a1418';c.beginPath();c.ellipse(.5,-.6,1.7,1.4,0,0,7);c.fill();tkLkSeg(c,-4.5,-3.5,5.4,-3.2,lw*.7,'#1a1418');}else{eye(.6,ex*.5);eye(3.75,ex*.46);}
  c.strokeStyle=L.fem?tkLkSh(hc,.1):OL;c.lineWidth=lw*(L.fem?.8:1.25);c.beginPath();c.moveTo(-1,-3.1);c.lineTo(1.7,-2.35);c.moveTo(2.9,-2.5);c.lineTo(5.1,-3.3);c.stroke();c.lineWidth=lw;
  c.strokeStyle='rgba(60,20,20,.6)';c.beginPath();c.moveTo(5.2,.2);c.lineTo(5.6,1.9);c.lineTo(4.9,2.2);c.stroke();
  c.strokeStyle=L.fem?'#b84a5a':'rgba(60,20,20,.75)';c.lineWidth=lw*(L.fem?1.1:.9);c.beginPath();c.moveTo(2.4,3.9);c.lineTo(4.4,3.7);c.stroke();c.lineWidth=lw;
  if(L.scar){tkLkSeg(c,1.6,-3,3.8,2,lw*.8,'#8a2a2a');}if(L.paint){c.fillStyle='rgba(200,30,30,.75)';c.fillRect(3,.6,2.2,.7);c.fillRect(-1,.6,1.8,.7);}}
 else{eye(.8,.9);eye(3.7,.85);c.fillStyle=L.c1;c.beginPath();c.moveTo(-4.8,.6);c.lineTo(5.8,.4);c.quadraticCurveTo(5.4,5,1.4,6.8);c.quadraticCurveTo(-3,6.6,-4.6,2.6);c.closePath();c.fill();c.strokeStyle=OL;c.stroke();tkLkSeg(c,-4.6,.8,5.8,.5,lw*.8,L.c3);}
 if(L.old){c.strokeStyle='rgba(80,40,30,.45)';c.lineWidth=lw*.6;c.beginPath();c.moveTo(-.5,-4);c.lineTo(3,-4.2);c.moveTo(4.4,1);c.quadraticCurveTo(3.6,2.6,4.6,3.2);c.stroke();c.lineWidth=lw;}
 // 鬍
 const bc=L.bc||hc;if(L.beard&&!L.fem){c.fillStyle=bc;c.strokeStyle=OL;
  if(L.beard==='long'){c.beginPath();c.moveTo(-2.6,3.2);c.quadraticCurveTo(1.5,5.4,5.2,3.2);c.quadraticCurveTo(5,9,2.4+S*.5,17);c.quadraticCurveTo(1.2,20,.2+S,22);c.quadraticCurveTo(-.4,14,-2.6,3.2);c.closePath();c.fill();c.stroke();c.strokeStyle='rgba(255,255,255,.15)';c.beginPath();c.moveTo(1.6,6);c.quadraticCurveTo(2,13,.8+S,19);c.stroke();}
  else if(L.beard==='full'){c.beginPath();c.moveTo(-4.2,-.4);c.quadraticCurveTo(-4.6,6,-1,9.6);c.lineTo(0,8);c.lineTo(1.4,10.4);c.lineTo(2.4,8.4);c.lineTo(4,9.6);c.quadraticCurveTo(6.2,6,5.6,2.4);c.quadraticCurveTo(3.6,4.6,1.4,4.4);c.quadraticCurveTo(-1.6,4,-3,.2);c.closePath();c.fill();c.stroke();}
  else if(L.beard==='goat'){c.beginPath();c.moveTo(1.2,5);c.quadraticCurveTo(2.6,6,3.6,4.8);c.lineTo(2.6,11+S*.4);c.closePath();c.fill();c.stroke();}
  if(L.beard==='must'||L.beard==='long'||L.beard==='goat'){c.beginPath();c.moveTo(1.6,3.1);c.quadraticCurveTo(3.4,2.4,5.3,3.2);c.quadraticCurveTo(5.8,5,6.6,5.6);c.quadraticCurveTo(4,4.4,3.2,3.8);c.quadraticCurveTo(2.2,4.6,.6,5.4);c.quadraticCurveTo(1.2,4,1.6,3.1);c.fill();}
  if(L.beard==='must'){c.beginPath();c.moveTo(2.2,5.6);c.lineTo(3.6,5.6);c.lineTo(2.9,8.2);c.closePath();c.fill();}}
 // 前髮
 c.fillStyle=hc;c.strokeStyle=OL;
 if(L.hs!=='bald'){const covered=/^(kabuto|plumehelm|lionhelm|tigerhelm|zukin|ninjahood|hood|kerchief|sosho)$/.test(hd);
  if(!covered){c.beginPath();c.moveTo(-5.2,1.6);c.quadraticCurveTo(-6.4,-6,-1,-8.4);c.quadraticCurveTo(5,-9.4,6.2,-3.2);
   if(L.fem){c.quadraticCurveTo(4,-5.8,2.4,-5);c.quadraticCurveTo(1.6,-3,-.4,-4.6);c.quadraticCurveTo(-2,-2.6,-2.6,-4);c.quadraticCurveTo(-3.6,-1,-3.4,3);}
   else if(L.hs==='wild'){c.lineTo(8.4,-5.6);c.lineTo(5,-5.2);c.lineTo(5.6,-7.4);c.lineTo(2.2,-5.6);c.lineTo(.8,-4.4);c.lineTo(-1.6,-5);c.lineTo(-3.4,-3.8);c.lineTo(-3.8,1);}
   else{c.quadraticCurveTo(3,-6,1,-5.6);c.quadraticCurveTo(-2,-5.4,-3,-3.6);c.lineTo(-3.6,1.4);}
   c.closePath();c.fill();c.stroke();c.strokeStyle='rgba(255,255,255,.18)';c.beginPath();c.moveTo(-3,-6.4);c.quadraticCurveTo(1,-8.4,4,-6.8);c.stroke();
   if(L.hs==='wild'){c.fillStyle=hc;c.strokeStyle=OL;tkLkPoly(c,[[-5,-4],[-10,-9+S*.5],[-4,-8],[-6,-12],[0,-8.8],[2,-12.4],[3.6,-8.6]],hc);}
   if(L.hs==='top'||(L.hs==='short'&&L.w!=='燈守'&&!L.fem&&hd==='none')){c.fillStyle=hc;c.beginPath();c.ellipse(-.6,-9.4,2.4,1.8,-.2,0,7);c.fill();c.stroke();if(L.w==='戰國'&&hd!=='crown'){c.beginPath();c.moveTo(-1,-9.6);c.quadraticCurveTo(3,-11,5,-9);c.lineTo(4.4,-8.6);c.quadraticCurveTo(2,-9.6,-.4,-8.6);c.fill();c.stroke();}}
   if(L.hs==='bun'){for(const bx of [-4,2.6]){c.fillStyle=hc;c.beginPath();c.arc(bx,-9.4,3,0,7);c.fill();c.stroke();}}
   if(L.hs==='bob'){c.beginPath();c.moveTo(-5.4,1);c.quadraticCurveTo(-7.6,5,-5,6.6);c.lineTo(-3,2);c.closePath();c.fill();c.stroke();}
   if(L.fem&&L.hs==='long'){c.beginPath();c.moveTo(4.4,-4);c.quadraticCurveTo(6.6,1,5.6,7);c.lineTo(4.6,3);c.closePath();c.fill();}}}
 // 頭飾
 c.strokeStyle=OL;
 switch(hd){
 case 'crown':{c.fillStyle=tkLkGold(c,-.6,-11,4);c.beginPath();c.moveTo(-3.4,-8.4);c.lineTo(-3.8,-12.4);c.lineTo(-1.6,-11);c.lineTo(-.6,-14);c.lineTo(.6,-11);c.lineTo(2.8,-12.4);c.lineTo(2.4,-8.4);c.closePath();c.fill();c.stroke();
  c.fillStyle='#3ad08a';c.beginPath();c.arc(-.6,-10.4,.9,0,7);c.fill();tkLkSeg(c,-6.2,-11.4,5.4,-10.6,lw*1.1,gold);c.fillStyle='#c81e1e';c.beginPath();c.arc(-6.6,-11.2+S*.2,1,0,7);c.fill();break;}
 case 'guan':{c.fillStyle='#14121a';c.beginPath();c.moveTo(-4.4,-7.4);c.lineTo(-3.2,-15);c.lineTo(3.6,-15);c.lineTo(4.4,-7.4);c.closePath();c.fill();c.stroke();c.fillStyle=gold;c.fillRect(-4.2,-9.2,8.6,1.6);
  c.fillStyle='#14121a';c.beginPath();c.moveTo(-7,-15.6);c.lineTo(7.4,-15.6);c.lineTo(6.6,-14.2);c.lineTo(-6.2,-14.2);c.closePath();c.fill();c.stroke();tkLkSeg(c,-6.4,-14.8,-6.6,-10+S*.3,lw*.7,gold);tkLkSeg(c,6.8,-14.8,7,-10+S*.3,lw*.7,gold);break;}
 case 'kerchief':{c.fillStyle='#1d6a42';c.beginPath();c.moveTo(-5.4,1);c.quadraticCurveTo(-7,-9,0,-10.4);c.quadraticCurveTo(6.6,-10,6.2,-3.4);c.quadraticCurveTo(2,-5.6,-2.6,-4.4);c.quadraticCurveTo(-3.6,-1,-3.6,1.6);c.closePath();c.fill();c.stroke();
  c.fillStyle=gold;c.beginPath();c.ellipse(4.4,-5.4,1.3,1.6,0,0,7);c.fill();c.stroke();c.strokeStyle='rgba(255,255,255,.2)';c.beginPath();c.moveTo(-3,-8);c.quadraticCurveTo(1,-10,4,-8.6);c.stroke();break;}
 case 'lunjin':{c.fillStyle=L.c2;c.beginPath();c.moveTo(-5,-3);c.quadraticCurveTo(-6.4,-10.4,0,-10.6);c.quadraticCurveTo(5.2,-10.6,5.6,-5.4);c.quadraticCurveTo(1,-7.2,-3.4,-4.6);c.closePath();c.fill();c.stroke();for(let i=0;i<3;i++)tkLkSeg(c,-3+i*2.4,-9.8,-2+i*2.4,-6,lw*.6,'rgba(255,255,255,.3)');break;}
 case 'band':{c.fillStyle=L.sc||c3;c.beginPath();c.moveTo(-5.2,-3.6);c.quadraticCurveTo(0,-6.4,5.8,-4.2);c.lineTo(5.8,-2.6);c.quadraticCurveTo(0,-4.8,-5.2,-2);c.closePath();c.fill();c.stroke();if(L.w==='燈守'){c.fillStyle='#f6e8c8';c.fillRect(3,-4.8,1.6,1.6);}break;}
 case 'hairpins':{c.strokeStyle=gold;c.lineWidth=lw*1.1;c.beginPath();c.moveTo(-7,-11);c.lineTo(1,-8);c.moveTo(4.6,-12);c.lineTo(-1,-8.6);c.stroke();c.lineWidth=lw;c.fillStyle='#e85a8a';c.beginPath();c.arc(-1,-12,1.5,0,7);c.fill();c.strokeStyle=OL;c.stroke();
  for(const dx of [-7,4.6]){tkLkSeg(c,dx,-11,dx-.4+S*.3,-6,lw*.5,gold);c.fillStyle='#ffd8e8';c.beginPath();c.arc(dx-.4+S*.3,-5.6,.8,0,7);c.fill();}break;}
 case 'kanzashi':{c.fillStyle=hc;c.beginPath();c.ellipse(-2,-9.6,4,2.6,-.15,0,7);c.fill();c.stroke();tkLkSeg(c,-6,-10.6,3.4,-9.6,lw*1.1,gold);c.fillStyle=L.cp==='#f6eaee'?'#e85a8a':L.c3;for(let i=0;i<5;i++){const a=i*1.256;c.beginPath();c.arc(3.6+Math.cos(a)*1.3,-10+Math.sin(a)*1.3,.9,0,7);c.fill();}
  tkLkSeg(c,3.6,-9,4+S*.4,-4.6,lw*.5,gold);break;}
 case 'miko':{c.fillStyle='#fffaf0';c.fillRect(-6.2,-2.6,2.6,2.4);c.strokeRect(-6.2,-2.6,2.6,2.4);c.fillStyle='#c8323c';c.fillRect(-6,-1.8,2.2,.8);c.fillStyle='#e8c050';c.beginPath();c.arc(3.6,-7.4,1.2,0,7);c.fill();c.fillStyle='#ff9ab8';c.beginPath();c.arc(5,-7,1,0,7);c.fill();break;}
 case 'eboshi':{c.fillStyle='#16141a';c.beginPath();c.moveTo(-4.4,-6.6);c.quadraticCurveTo(-5,-13,-2,-17);c.quadraticCurveTo(1,-18,2.6,-15);c.quadraticCurveTo(4.6,-10,4.8,-6.4);c.closePath();c.fill();c.stroke();c.strokeStyle='rgba(255,255,255,.18)';c.beginPath();c.moveTo(-2.6,-9);c.quadraticCurveTo(-2,-14,0,-16);c.stroke();break;}
 case 'sosho':{c.fillStyle='#2a2420';c.beginPath();c.moveTo(-5.4,-2);c.quadraticCurveTo(-6.6,-11,0,-11.4);c.quadraticCurveTo(6.4,-11,6,-3.8);c.quadraticCurveTo(1,-6.4,-3.6,-3.6);c.closePath();c.fill();c.stroke();break;}
 case 'hood':{c.fillStyle=L.c2;c.beginPath();c.moveTo(-6.4,6);c.quadraticCurveTo(-8,-10,0,-11.4);c.quadraticCurveTo(7,-11,7,-4);c.quadraticCurveTo(5,-6.6,2,-6.6);c.quadraticCurveTo(-3.6,-6.4,-4.2,1);c.quadraticCurveTo(-4.4,6,-6.4,6);c.closePath();c.fill();c.stroke();tkLkSeg(c,-5,-6,6.2,-4.4,lw*.8,L.c3);break;}
 case 'zukin':{c.fillStyle=L.c1==='#eceff5'?'#f6f6fa':tkLkSh(L.c2,.2);c.beginPath();c.moveTo(-6,4);c.quadraticCurveTo(-7.6,-10.6,0,-11);c.quadraticCurveTo(7,-10.6,6.8,-3.6);c.quadraticCurveTo(6.4,4.6,5.6,6);c.lineTo(4.4,3.2);c.quadraticCurveTo(4.6,-2,3,-4.6);c.quadraticCurveTo(-1,-6,-3.8,-3);c.quadraticCurveTo(-4.2,2,-6,4);c.closePath();c.fill();c.stroke();
  c.strokeStyle='rgba(120,140,180,.5)';c.beginPath();c.moveTo(-4,-8);c.quadraticCurveTo(1,-10.6,5,-8);c.stroke();break;}
 case 'ninjahood':{c.fillStyle=c1;c.beginPath();c.moveTo(-5.6,4);c.quadraticCurveTo(-7,-10,0,-10.4);c.quadraticCurveTo(6.6,-10,6.2,-3.2);c.quadraticCurveTo(2,-3.2,-1,-2.6);c.quadraticCurveTo(-3.6,-2,-4,2);c.closePath();c.fill();c.stroke();
  c.strokeStyle=L.sc||'#7a1a1a';c.lineWidth=lw*1.4;c.beginPath();c.moveTo(-4.6,-6);c.quadraticCurveTo(0,-8,5.8,-5.2);c.stroke();c.beginPath();c.moveTo(-5,-5.6);c.quadraticCurveTo(-10,-4+S,-13+S*2,-1);c.stroke();c.lineWidth=lw;break;}
 case 'kasa':{c.fillStyle='#c8a868';c.beginPath();c.moveTo(-11,-4.4);c.lineTo(0,-13);c.lineTo(11.4,-4);c.quadraticCurveTo(0,-6.4,-11,-4.4);c.fill();c.stroke();break;}
 case 'plumehelm':case 'lionhelm':case 'tigerhelm':{const col=tkLkMix(c1,'#5a5a62',.35);c.fillStyle=metal(col);c.beginPath();c.moveTo(-5.8,-1.6);c.quadraticCurveTo(-7,-11,0,-11.6);c.quadraticCurveTo(7,-11.2,6.4,-3);c.quadraticCurveTo(3,-4.6,-1,-4.4);c.lineTo(-3.4,-1);c.closePath();c.fill();c.stroke();
  c.fillStyle=gold;c.beginPath();c.moveTo(-5,-4.6);c.quadraticCurveTo(0,-6.6,6.6,-4);c.lineTo(6.6,-2.6);c.quadraticCurveTo(0,-5,-5,-3);c.closePath();c.fill();c.stroke();
  if(hd==='plumehelm'){c.fillStyle=gold;tkLkPoly(c,[[-1,-11],[.4,-16],[1.6,-11]],gold);c.fillStyle=L.plume||'#c81e1e';c.beginPath();c.moveTo(.4,-15.6);c.bezierCurveTo(-4,-20,-10+S,-16,-13+S*1.6,-8+S);c.bezierCurveTo(-8,-12,-4,-13,-.2,-13.6);c.closePath();c.fill();c.stroke();}
  if(hd==='lionhelm'){c.fillStyle=tkLkGold(c,4,-6,4);c.beginPath();c.arc(3.6,-7.2,3,0,7);c.fill();c.stroke();c.fillStyle='#3a2410';c.fillRect(2.4,-8,.8,.8);c.fillRect(4.4,-8,.8,.8);c.beginPath();c.arc(3.6,-6,1,0,Math.PI);c.fill();
   c.fillStyle=L.plume||'#fff';c.beginPath();c.moveTo(-1,-11);c.bezierCurveTo(-3,-24,-14+S,-22,-18+S*2,-10+S);c.bezierCurveTo(-12,-15,-6,-16,1,-11);c.fill();c.stroke();}
  if(hd==='tigerhelm'){for(const ex of [-3.4,2.8]){c.fillStyle=tkLkSh(col,-.1);c.beginPath();c.moveTo(ex-1.8,-10);c.lineTo(ex,-14.4);c.lineTo(ex+1.8,-10);c.fill();c.stroke();}tkLkSeg(c,-2,-10,-1,-7,lw*1.1,'#e8a020');tkLkSeg(c,1.5,-10.6,2,-7.6,lw*1.1,'#e8a020');}
  c.fillStyle=metal(col);c.beginPath();c.moveTo(4.6,-3);c.lineTo(5.8,2.4);c.lineTo(3.6,1);c.closePath();c.fill();c.stroke();break;}
 case 'pheasant':{c.fillStyle=tkLkGold(c,0,-9,5);c.beginPath();c.moveTo(-5.2,-3.4);c.quadraticCurveTo(-6,-10,0,-10.8);c.quadraticCurveTo(6,-10.4,6,-3.6);c.quadraticCurveTo(0,-6,-5.2,-3.4);c.fill();c.stroke();
  c.fillStyle='#c81e1e';c.beginPath();c.arc(1,-10.8,2,0,7);c.fill();c.stroke();for(const s of [-1,1]){c.fillStyle='#c81e1e';c.beginPath();c.arc(s*5.6+.4,-3.6+S*.2,1.4,0,7);c.fill();}c.fillStyle='#fff3c0';c.beginPath();c.arc(1.6,-6.4,1,0,7);c.fill();break;}
 case 'kabuto':{const col=c1;c.fillStyle=tkLkMetal(c,col,-6,-12,6,-2);c.beginPath();c.moveTo(-6.6,-2.6);c.quadraticCurveTo(-7.4,-12,0,-12.4);c.quadraticCurveTo(7.4,-12,7,-2.6);c.closePath();c.fill();c.stroke();
  c.strokeStyle='rgba(255,255,255,.22)';for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(i*2.2,-12);c.quadraticCurveTo(i*3,-7,i*3.2,-3);c.stroke();}c.strokeStyle=OL;
  c.fillStyle=tkLkSh(col,-.15);c.beginPath();c.moveTo(-6.8,-3.6);c.quadraticCurveTo(0,-5.4,7.6,-3.2);c.lineTo(8.6,-1.6);c.quadraticCurveTo(0,-3.4,-6.8,-2.2);c.closePath();c.fill();c.stroke();
  for(const s of [-1,1]){c.fillStyle=tkLkSh(col,.05);c.beginPath();c.moveTo(s>0?6.6:-6.2,-3);c.quadraticCurveTo(s>0?10:-10,-4,s>0?9.6:-9.4,-.4);c.lineTo(s>0?7:-6.4,.4);c.closePath();c.fill();c.stroke();tkLkSeg(c,s>0?7.4:-7,-2.6,s>0?9:-8.8,-1,lw*.7,L.c3);}
  c.fillStyle=gold;c.beginPath();c.arc(1,-8.6,1.1,0,7);c.fill();
  // 前立（冠立）
  const cx=.8,cy=-10;c.save();c.translate(cx,cy);
  switch(cr){
   case 'kuwagata':{c.fillStyle=tkLkLG(c,-6,0,6,0,['#fff0b0','#d8a838','#8a6418']);for(const s of [-1,1]){c.beginPath();c.moveTo(s*1,0);c.quadraticCurveTo(s*7,-4,s*5.6,-15);c.quadraticCurveTo(s*4.4,-6,s*.2,-1);c.closePath();c.fill();c.stroke();}c.fillStyle=L.c3==='#e0b84a'?'#c81e1e':L.c3;c.beginPath();c.arc(0,0,1.8,0,7);c.fill();c.stroke();if(L.coins){c.fillStyle='#e0b84a';for(let i=0;i<3;i++){c.beginPath();c.arc(-2.4+i*2.4,2.4,.8,0,7);c.fill();}}break;}
   case 'crescent':{c.fillStyle=tkLkLG(c,-12,0,12,0,['#fff4c0','#e0b84a','#a07820']);c.beginPath();c.moveTo(-16,-14);c.quadraticCurveTo(-6,2,0,0);c.quadraticCurveTo(6,2,17,-12);c.quadraticCurveTo(6,-1,0,-2);c.quadraticCurveTo(-6,-2,-16,-14);c.closePath();c.fill();c.stroke();break;}
   case 'antler':{c.strokeStyle='#1a1410';c.lineWidth=lw*2.6;for(const s of [-1,1]){c.beginPath();c.moveTo(s*1.5,0);c.quadraticCurveTo(s*8,-6,s*7,-16);c.moveTo(s*5,-6);c.lineTo(s*10,-9);c.moveTo(s*6.6,-11);c.lineTo(s*3,-15);c.moveTo(s*7.4,-13);c.lineTo(s*11,-17);c.stroke();}c.strokeStyle='#4a3a2a';c.lineWidth=lw;
    for(const s of [-1,1]){c.beginPath();c.moveTo(s*1.5,0);c.quadraticCurveTo(s*8,-6,s*7,-16);c.stroke();}c.strokeStyle=OL;break;}
   case 'sun':{c.fillStyle=gold;for(let i=0;i<11;i++){const a=-Math.PI+i*Math.PI/10;c.beginPath();c.moveTo(Math.cos(a-.08)*3,Math.sin(a-.08)*3);c.lineTo(Math.cos(a)*12,Math.sin(a)*12);c.lineTo(Math.cos(a+.08)*3,Math.sin(a+.08)*3);c.fill();}c.fillStyle=tkLkGold(c,0,-1,3.6);c.beginPath();c.arc(0,-1,3.4,0,7);c.fill();c.stroke();break;}
   case 'fern':{c.fillStyle=tkLkLG(c,0,0,0,-14,['#e0b84a','#fff0b0']);for(const s of [-1,1]){c.beginPath();c.moveTo(0,0);for(let i=0;i<5;i++){c.lineTo(s*(3+i*1.6),-2-i*2.6);c.lineTo(s*(1+i*.8),-3-i*2.6);}c.lineTo(s*.5,-15);c.lineTo(0,-1);c.fill();c.stroke();}break;}
   case 'lion':{c.fillStyle=tkLkGold(c,0,-2,3);c.beginPath();c.arc(0,-1,2.6,0,7);c.fill();c.stroke();c.fillStyle='#f4f0ea';c.beginPath();c.moveTo(-6,0);c.bezierCurveTo(-14,4,-16+S,16,-14+S*2,26);c.lineTo(-6+S,24);c.quadraticCurveTo(-8,10,-2,2);c.closePath();c.fill();c.stroke();
    c.strokeStyle='rgba(160,150,140,.6)';for(let i=0;i<4;i++){c.beginPath();c.moveTo(-6-i,2);c.quadraticCurveTo(-12-i,10,-10-i+S,22);c.stroke();}
    c.strokeStyle='#d8b040';c.lineWidth=lw*1.6;for(const s of [-1,1]){c.beginPath();c.moveTo(s*2,-1);c.quadraticCurveTo(s*6,-8,s*4,-13);c.stroke();}c.lineWidth=lw;c.strokeStyle=OL;break;}
   case 'wing':{c.fillStyle=tkLkLG(c,-10,0,10,0,['#c8d0ff','#ffffff','#9098d8']);for(const s of [-1,1]){c.beginPath();c.moveTo(s*.8,0);c.quadraticCurveTo(s*10,-3,s*13,-10);c.quadraticCurveTo(s*6,-5,s*.6,-3);c.closePath();c.fill();c.stroke();}c.fillStyle=L.c3;c.beginPath();c.arc(0,-1,1.6,0,7);c.fill();break;}
   case 'horns':{c.fillStyle=tkLkLG(c,0,0,0,-18,['#c8902a','#fff0b0']);for(const s of [-1,1]){c.beginPath();c.moveTo(s*1.4,0);c.quadraticCurveTo(s*3,-10,s*2.4,-19);c.quadraticCurveTo(s*5.6,-9,s*4,0);c.closePath();c.fill();c.stroke();}break;}
   case 'tall':{c.fillStyle=tkLkLG(c,-4,0,4,0,['#9a9aa4','#ffffff','#b0b0bc']);c.beginPath();c.moveTo(-4.6,1);c.quadraticCurveTo(-5,-14,-1,-24);c.quadraticCurveTo(3,-22,4.6,1);c.closePath();c.fill();c.stroke();c.fillStyle='#c81e1e';c.beginPath();c.arc(0,-6,1.6,0,7);c.fill();break;}
   case 'kanji':{c.fillStyle=gold;c.beginPath();c.ellipse(0,-6,5,6.2,0,0,7);c.fill();c.stroke();tkLkGlyph(c,L.mo,0,-5.8,7.6,'#2a1408');break;}
   case 'cross':{c.fillStyle=gold;c.beginPath();c.arc(0,-4,4.4,0,7);c.fill();c.stroke();c.fillStyle='#1a1410';c.fillRect(-.6,-7.6,1.2,7.2);c.fillRect(-3.6,-4.6,7.2,1.2);c.strokeStyle='#1a1410';c.beginPath();c.arc(0,-4,3.4,0,7);c.stroke();break;}
   case 'flame':{c.fillStyle=tkLkLG(c,0,0,0,-16,['#c8301a','#ffc040']);c.beginPath();c.moveTo(-4,0);c.quadraticCurveTo(-6,-8,-1,-16+S);c.quadraticCurveTo(0,-9,3,-12);c.quadraticCurveTo(6,-5,4,0);c.closePath();c.fill();c.stroke();break;}
  }
  c.restore();break;}
 }
 c.lineWidth=lw;}
// ---------- 7. 全身 ----------
function tkLkPaint(c,L,pose,ph){
 const B=TKLK_B[L.b]||TKLK_B.tall,P=tkLkPose(L,B,pose,ph),sw=B.sw*(L.fem?1:1),hw=B.hw,OL=TKLK_OL,lw=c.lineWidth,TAU=Math.PI*2,S=Math.sin(ph*TAU),S2=Math.sin(ph*TAU*2+1),C=Math.cos(ph*TAU);
 const ar=L.ar,c1=L.c1,c2=L.c2,c3=L.c3,cp=L.cp,sk=L.sk,gold='#e0b84a',bk=L.bk.split('+');
 const cn=/^cn/.test(ar),jparm=/^(jpdo|jpodo|jpnanban)$/.test(ar);
 const legT=(ar==='cnrobe'||ar==='cnlady'||ar==='jplady')?'robe':(ar==='miko')?'redh':cn?'cn':ar==='ninja'?'tight':'jp';
 const sleeve=/^(cnrobe|cnlady|jplady|tomo|miko|tea|jprobe)$/.test(ar)?'wide':(ar==='cnbrute'||ar==='smith')?'bare':ar==='ninja'?'tight':jparm?'kote':ar==='kabuki'?'kimono':ar==='jpronin'?'kimono':'armor';
 const hipW=[P.hx,P.hy+P.bob*.4];
 const toUp=(f)=>{c.save();c.translate(hipW[0],hipW[1]);c.rotate(P.lean);c.translate(0,P.bob*.5);f();c.restore();};
 const S1=[sw*.8,-31.5],S0=[-sw*.8,-31.5],HC=[1.5,-43.6];
 const dir=a=>[Math.sin(a),Math.cos(a)];
 const headXf=()=>{c.translate(HC[0],HC[1]+P.bob*.25);c.rotate(P.tilt+(pose==='attack'?.06:0));c.scale(B.hd*1.02,B.hd*1.02);};
 // ===== 背面 =====
 toUp(()=>{
  // 後側手（雙持武器在後手時，先畫）
  for(const b of bk){
   if(b==='cape'){const ln=L.w==='戰國'?30:36;const g=tkLkLG(c,0,-32,0,ln,[tkLkSh(cp,.12),cp,tkLkSh(cp,-.45)]);c.fillStyle=g;c.beginPath();c.moveTo(sw*.55,-33);c.quadraticCurveTo(0,-36,-sw*.95,-32);
    c.bezierCurveTo(-sw-6,-12,-sw-14-S*3,ln-14,-sw-18-S*5,ln+S2);c.quadraticCurveTo(-sw*.6-6,ln+4-S,-2,ln+2+S2*.6);c.quadraticCurveTo(sw*.5,ln-2,sw*.6+2,ln-4);c.lineTo(sw*.6,-30);c.closePath();c.fill();c.stroke();
    c.fillStyle=L.w==='三國'?'#e8dcc0':tkLkSh(cp,-.3);c.beginPath();c.moveTo(-sw*.95,-30);c.bezierCurveTo(-sw-4,-10,-sw-11-S*3,ln-14,-sw-18-S*5,ln+S2);c.bezierCurveTo(-sw-9-S*3,ln-16,-sw-3,-8,-sw*.7,-28);c.fill();c.stroke();
    c.strokeStyle=tkLkA('#000',.25);c.beginPath();c.moveTo(-sw*.4,-20);c.quadraticCurveTo(-sw-4,6,-sw-8-S*3,ln-4);c.stroke();c.strokeStyle=OL;}
   if(b==='pelt'){c.fillStyle='#d8862a';c.beginPath();c.moveTo(sw*.4,-33);c.quadraticCurveTo(-2,-36,-sw-2,-30);c.quadraticCurveTo(-sw-8-S*2,-8,-sw-6-S*3,2);c.lineTo(-sw+1,-2);c.lineTo(-sw*.3,-10);c.closePath();c.fill();c.stroke();
    c.strokeStyle='#1a1010';c.lineWidth=lw*1.2;for(let i=0;i<4;i++){c.beginPath();c.moveTo(-sw-1-i*1.4,-26+i*6);c.lineTo(-sw+4-i,-24+i*6);c.stroke();}c.lineWidth=lw;c.strokeStyle=OL;}
   if(b==='jin'){const g=tkLkLG(c,0,-32,0,20,[tkLkSh(cp,.15),cp,tkLkSh(cp,-.35)]);c.fillStyle=g;c.beginPath();c.moveTo(sw*.5,-33);c.quadraticCurveTo(0,-35,-sw*.95,-32);c.quadraticCurveTo(-sw-6,-6,-sw-10-S*2,20+S2*.5);c.lineTo(-sw*.4-2,16);c.lineTo(-2,22);c.lineTo(sw*.5,18);c.closePath();c.fill();c.stroke();
    tkLkSeg(c,-sw-1.6,-26,-sw-9.4-S*2,18+S2*.5,lw*1.4,c3);c.fillStyle=tkLkA('#fff',.85);c.beginPath();c.arc(-sw-3.8,4,3.2,0,7);c.fill();tkLkGlyph(c,L.mo,-sw-3.8,4.2,4.6,cp);}
   if(b==='flag'){const px=-4,top=-82;c.save();c.rotate(-.06);tkLkSeg(c,px,-22,px,top,lw*1.6,'#1a1410');tkLkSeg(c,px,top+.6,px-12,top+.6,lw*1.4,'#1a1410');c.fillStyle=cp;c.beginPath();c.moveTo(px-.8,top+1);c.lineTo(px-12,top+1);c.quadraticCurveTo(px-12.6+S,top+14,px-12+S*1.6,top+27);c.lineTo(px-.8,top+27);c.closePath();c.fill();c.stroke();
    if(L.coins){c.fillStyle='#1a1410';for(let i=0;i<6;i++){c.beginPath();c.arc(px-8.6+(i%2)*4+S*.5,top+6+Math.floor(i/2)*6,1.6,0,7);c.fill();}}else tkLkGlyph(c,L.mo,px-6.2+S*.6,top+12,8,tkLkSh(cp,-.6)===cp?'#fff':(tkLkHex(cp)>'#a'?'#1a1410':'#f6efe0'));c.restore();}
   if(b==='kaoqi'){for(let i=0;i<4;i++){const a=-.62+i*.34+S*.03;c.save();c.translate(-1,-26);c.rotate(a-.25);tkLkSeg(c,0,0,0,-40,lw*1.2,'#2a1a10');c.fillStyle=i%2?cp:tkLkSh(cp,-.2);c.beginPath();c.moveTo(0,-39);c.lineTo(-9+S*.8,-30);c.lineTo(0,-14);c.closePath();c.fill();c.stroke();tkLkSeg(c,0,-39,-9+S*.8,-30,lw*1.2,gold);c.fillStyle=gold;c.beginPath();c.arc(0,-41,1.3,0,7);c.fill();c.restore();}}
   if(b==='horo'){c.fillStyle=tkLkLG(c,-24,-50,0,-20,[tkLkSh(cp,.25),cp,tkLkSh(cp,-.4)]);c.beginPath();c.moveTo(-2,-34);c.bezierCurveTo(-8,-58,-34+S,-58,-34+S,-34);c.bezierCurveTo(-34+S,-16,-16,-10,-4,-14);c.closePath();c.fill();c.stroke();c.strokeStyle=tkLkA(c3,.8);for(let i=1;i<4;i++){c.beginPath();c.moveTo(-3,-32);c.quadraticCurveTo(-12-i*6,-50+i*2,-20-i*3+S,-16-i);c.stroke();}c.strokeStyle=OL;}
   if(b==='quiver'){c.save();c.translate(-sw*.5,-20);c.rotate(-.5);c.fillStyle='#5a3a24';c.fillRect(-2.8,-16,5.6,20);c.strokeRect(-2.8,-16,5.6,20);c.fillStyle=gold;c.fillRect(-2.8,-16,5.6,1.6);for(let i=0;i<4;i++){tkLkSeg(c,-1.6+i*1.1,-16,-2+i*1.3,-24,lw*.7,'#3a2a1a');c.fillStyle=i%2?'#f0e8d8':'#c8323c';tkLkPath(c,[[-2+i*1.3,-24],[-3+i*1.3,-28],[-1+i*1.3,-27]]);c.fill();}c.restore();}
   if(b==='scarf'){c.fillStyle=L.sc||cp;c.beginPath();c.moveTo(-2,-34);c.bezierCurveTo(-12,-34+S,-22,-28-S*2,-32+S*2,-26+S*3);c.lineTo(-30+S*2,-22+S*2);c.bezierCurveTo(-20,-24-S,-12,-28,-1,-30);c.closePath();c.fill();c.stroke();
    c.beginPath();c.moveTo(-3,-32);c.bezierCurveTo(-10,-26,-18+S,-20,-26+S*2,-14+S);c.lineTo(-24+S*2,-11+S);c.bezierCurveTo(-16,-18,-10,-24,-2,-29);c.closePath();c.fill();c.stroke();}
   if(b==='shawl'){c.strokeStyle=tkLkA(cp,.85);c.lineWidth=lw*2.6;c.beginPath();c.moveTo(S0[0]-2,-24);c.bezierCurveTo(-sw-12,-36+S*2,-sw-16,-6,-sw-10+S*2,8);c.stroke();c.lineWidth=lw;c.strokeStyle=OL;}
  }
  c.save();headXf();tkLkHairBack(c,L,ph);c.restore();
  if(L.crow){c.fillStyle='#f0e8d8';c.beginPath();c.moveTo(-sw-4,-8);c.lineTo(-sw-10,-12);c.lineTo(-sw-6,-6);c.lineTo(-sw-12,-4);c.lineTo(-sw-5,-2);c.closePath();c.fill();}
 });
 // ===== 後手臂 =====
 const arm=(S,H,front,wa)=>{const E=tkLkIK(S[0],S[1],H[0],H[1],14.5,13.5,front?1:1);const ex=E[0],ey=E[1],hx=E[2],hy=E[3];
  const up=front?1:.86,sc=c2,ac=c1;
  if(sleeve==='bare'){tkLkLimb(c,S[0],S[1],ex,ey,8.6*up,7,sk);tkLkLimb(c,ex,ey,hx,hy,7,5.8,sk);c.fillStyle=ar==='smith'?'#5a3a24':c3;tkLkLimb(c,ex+(hx-ex)*.5,ey+(hy-ey)*.5,hx,hy,6.2,5.6,ar==='smith'?'#4a3020':tkLkSh(c1,-.1));}
  else if(sleeve==='armor'){tkLkLimb(c,S[0],S[1],ex,ey,8,6.6,tkLkSh(c2,.1));tkLkLimb(c,ex,ey,hx,hy,7.2,6,tkLkMetal(c,c1,ex-4,ey,ex+4,ey));const mx=ex+(hx-ex)*.35,my=ey+(hy-ey)*.35;tkLkSeg(c,mx-1.4,my+.6,mx+1.6,my-1,lw*1.6,c3);}
  else if(sleeve==='kote'){tkLkLimb(c,S[0],S[1],ex,ey,7.6,6.4,'#24222a');tkLkLimb(c,ex,ey,hx,hy,6.8,5.8,'#2a2830');const a=Math.atan2(hy-ey,hx-ex);c.save();c.translate(ex,ey);c.rotate(a);c.fillStyle=tkLkMetal(c,c1,0,-3,0,3);for(let i=0;i<3;i++){c.fillRect(2+i*3.6,-2.6,2.8,5.2);c.strokeRect(2+i*3.6,-2.6,2.8,5.2);}c.restore();}
  else if(sleeve==='tight'){tkLkLimb(c,S[0],S[1],ex,ey,5.8,5,c1);tkLkLimb(c,ex,ey,hx,hy,5,4.6,tkLkSh(c1,.08));const a=Math.atan2(hy-ey,hx-ex);c.save();c.translate(ex,ey);c.rotate(a);c.strokeStyle=tkLkA(c3,.7);for(let i=0;i<4;i++){c.beginPath();c.moveTo(4+i*2.4,-2.4);c.lineTo(5.2+i*2.4,2.4);c.stroke();}c.restore();}
  else{const col=ar==='miko'||ar==='cnlady'&&0?c2:(ar==='tea'||ar==='jprobe'?c1:ar==='tomo'?c1:c1);tkLkLimb(c,S[0],S[1],ex,ey,7.4,6.6,col);tkLkLimb(c,ex,ey,hx,hy,6.6,6,col);
   if(sleeve==='wide'){const sx=hx-(hx-ex)*.15,sy=hy-(hy-ey)*.15,dn=13+(L.fem?2:0);c.fillStyle=tkLkLG(c,0,sy-6,0,sy+dn,[col,tkLkSh(col,-.35)]);c.beginPath();c.moveTo(ex,ey-3);c.quadraticCurveTo(sx+3,sy-3,sx+3.2,sy+1);c.quadraticCurveTo(sx+2+S*.8,sy+dn*.6,sx-2+S*1.4,sy+dn);c.quadraticCurveTo(ex-6,ey+dn*.7,ex-3.6,ey+1);c.closePath();c.fill();c.stroke();
    tkLkSeg(c,sx+3.2,sy+1,sx-2+S*1.4,sy+dn,lw*1.3,ar==='miko'?'#c8323c':c3);}
   else if(sleeve==='kimono'){tkLkLimb(c,ex,ey,hx,hy,6.4,5.4,tkLkSh(col,-.06));}}
  return [hx,hy];};
 const fist=(x,y,open)=>{c.fillStyle=sleeve==='kote'||sleeve==='armor'&&L.b!=='fem'?tkLkSh(sk,-.05):sk;c.beginPath();if(open)c.ellipse(x,y,2.4,3,0,0,7);else c.arc(x,y,2.5,0,7);c.fill();c.stroke();if(L.wp==='fist'){c.fillStyle=tkLkMetal(c,'#6a6a78',x-2,y-2,x+2,y+2);c.beginPath();c.arc(x,y,2.8,0,7);c.fill();c.stroke();c.fillStyle=tkLkA(L.au||'#9af0ff',.6);c.beginPath();c.arc(x+1,y-.4,1.4,0,7);c.fill();}};
 const wpnAt=(x,y,a,wp,atk)=>{c.save();c.translate(x,y);c.rotate(Math.PI-a);tkLkWeapon(c,L,wp,ph,atk);c.restore();};
 const cls=P.cls,twinWp=L.wp==='twinsw'?'twinsw':L.wp==='twinji'?'twinji':L.wp==='twinkat'?'twinkat':L.wp==='twinfan'?'twinfan':null;
 // 後手：雙武器之二
 toUp(()=>{const hp=arm(S0,P.H0,0);if(twinWp&&P.a0!=null)wpnAt(hp[0],hp[1],P.a0,twinWp,pose==='attack');
  if(cls==='kusari'){c.strokeStyle='#8a8a94';c.lineWidth=lw*.9;c.setLineDash([1.2,.8]);const k=dir(P.a1);const ax=P.H1[0]-k[0]*6,ay=P.H1[1]-k[1]*6;c.beginPath();c.moveTo(ax,ay);
   if(pose==='attack'){c.quadraticCurveTo(sw+30,-40,sw+52,-30);c.stroke();c.setLineDash([]);c.fillStyle='#5a5a64';c.beginPath();c.arc(sw+52,-30,2.4,0,7);c.fill();c.stroke();}
   else{c.quadraticCurveTo((ax+hp[0])/2,ay+14,hp[0],hp[1]);c.quadraticCurveTo(hp[0]-2+S*3,hp[1]+8,hp[0]+S*4,hp[1]+14);c.stroke();c.setLineDash([]);c.fillStyle='#5a5a64';c.beginPath();c.arc(hp[0]+S*4,hp[1]+15,2,0,7);c.fill();c.stroke();}c.lineWidth=lw;}
  if(!P.two)fist(hp[0],hp[1],P.open===2);});
 // ===== 腿 =====
 const hipJ=[[hipW[0]+3.4,hipW[1]+1.5],[hipW[0]-3.4,hipW[1]+1.5]],feet=[P.ff,P.bf];
 const legCol=c2;
 for(const i of [1,0]){const h=hipJ[i],f=feet[i],K=tkLkIK(h[0],h[1],f[0]-1.5,f[1]-4.2,25,22,-1),kx=K[0],ky=K[1],ax=K[2],ay=K[3],dk=i?.88:1;
  if(legT==='cn'){tkLkLimb(c,h[0],h[1],kx,ky,12*dk,9.4*dk,tkLkSh(legCol,i?-.15:0));tkLkLimb(c,kx,ky,ax,ay,8.6*dk,6.4*dk,'#1a1418');
   c.fillStyle=tkLkMetal(c,c1,kx-3,ky,kx+3,ky);tkLkPath(c,[[kx-2.6,ky+1],[kx+3.4,ky],[ax+2.6,ay-3],[ax-2,ay-2]]);c.fill();c.stroke();tkLkSeg(c,kx-2.4,ky+1.4,kx+3.2,ky+.4,lw*1.4,c3);
   c.fillStyle='#1a1418';tkLkPath(c,[[ax-2.8,ay-1],[ax+3,ay-1.6],[f[0]+6,f[1]-1.4],[f[0]+6.6,f[1]],[f[0]-3.4,f[1]],[f[0]-3.4,f[1]-3]]);c.fill();c.stroke();}
  else if(legT==='jp'||legT==='tight'){const wide=legT==='jp'?1:0;const hk=ar==='kabuki'?c2:ar==='tomo'||ar==='tea'||ar==='jprobe'||ar==='jpronin'||ar==='smith'?c2:tkLkSh(c2,.08);
   if(wide){c.fillStyle=tkLkSh(hk,i?-.18:0);const n=[ax-kx,ay-ky];c.beginPath();c.moveTo(h[0]-5.6,h[1]-1);c.lineTo(h[0]+5.8,h[1]-1);c.quadraticCurveTo(kx+6.6,ky,ax+6.2,ay+1.2);c.lineTo(ax-5.8,ay+1.6);c.quadraticCurveTo(kx-6.6,ky+1,h[0]-5.6,h[1]-1);c.closePath();c.fill();c.stroke();
    c.strokeStyle=tkLkA('#000',.28);for(const o of [-1.6,1.6]){c.beginPath();c.moveTo(h[0]+o,h[1]+1);c.quadraticCurveTo(kx+o*1.3,ky,ax+o*1.8,ay);c.stroke();}c.strokeStyle=OL;
    if(jparm||ar==='kabuki'){c.fillStyle=tkLkMetal(c,c1,ax-3,ay,ax+3,ay);tkLkPath(c,[[kx-2.4,ky+3],[kx+3,ky+2.4],[ax+2.6,ay-1.2],[ax-2.2,ay-.6]]);c.fill();c.stroke();tkLkSeg(c,kx-2,ky+5,kx+2.6,ky+4.6,lw*1.1,c3);}}
   else{tkLkLimb(c,h[0],h[1],kx,ky,9*dk,7.2*dk,tkLkSh(c1,i?-.15:0));tkLkLimb(c,kx,ky,ax,ay,7.2*dk,5.2*dk,tkLkSh(c1,i?-.1:.05));c.strokeStyle=tkLkA(c3,.6);for(let k=0;k<4;k++){const tt=.35+k*.15,x=kx+(ax-kx)*tt,y=ky+(ay-ky)*tt;c.beginPath();c.moveTo(x-2.4,y-.8);c.lineTo(x+2.4,y+.6);c.stroke();}c.strokeStyle=OL;}
   c.fillStyle=ar==='kabuki'||ar==='smith'?'#2a2018':'#f2ece0';tkLkPath(c,[[ax-2.6,ay-1],[ax+2.6,ay-1.4],[f[0]+5.6,f[1]-1.6],[f[0]+6,f[1]],[f[0]-3,f[1]],[f[0]-3.2,f[1]-2.6]]);c.fill();c.stroke();tkLkSeg(c,f[0]-3,f[1]-.4,f[0]+6,f[1]-.4,lw*1.2,'#8a6a3a');}
  else{// robe / red hakama：只露出鞋
   c.fillStyle='#1a1418';tkLkPath(c,[[ax-2.6,ay-1],[ax+2.6,ay-1.4],[f[0]+5.6,f[1]-1.6],[f[0]+6,f[1]],[f[0]-3,f[1]],[f[0]-3.2,f[1]-2.6]]);c.fill();c.stroke();}}
 // ===== 上身 =====
 toUp(()=>{
  // 下擺（草摺・裙甲・袍）
  const fx=P.ff[0]-hipW[0],bx=P.bf[0]-hipW[0];
  if(legT==='robe'||legT==='redh'){const col=legT==='redh'?c1:(ar==='jplady'?c1:c1),hem=-hipW[1]-1.5;c.fillStyle=tkLkLG(c,0,-8,0,hem,[col,tkLkSh(col,-.3)]);c.beginPath();c.moveTo(-hw-.6,-9);c.lineTo(hw+.6,-9);c.quadraticCurveTo(hw+3,hem*.5,fx+6+S*.6,hem);
   for(let i=1;i<=4;i++){const t=i/4;c.lineTo(fx+6-(fx-bx+12)*t,hem+(i%2?1.2:0)+S2*.4*(i%2));}c.quadraticCurveTo(-hw-3,hem*.5,-hw-.6,-9);c.closePath();c.fill();c.stroke();
   c.strokeStyle=tkLkA('#000',.25);c.beginPath();c.moveTo(1,-6);c.quadraticCurveTo(fx*.4,hem*.6,fx*.5+1,hem);c.moveTo(-3,-4);c.quadraticCurveTo(bx*.3-2,hem*.6,bx*.5-1,hem);c.stroke();c.strokeStyle=OL;
   if(legT!=='redh'){tkLkSeg(c,2,-8,fx*.55+3,hem-.5,lw*1.6,ar==='jplady'?c3:L.c3);}
   if(ar==='jplady'){c.fillStyle=tkLkLG(c,0,-30,0,hem,[tkLkSh(cp,.15),cp]);c.beginPath();c.moveTo(-hw-1,-30);c.quadraticCurveTo(-hw-6,0,-hw-12-S*2,hem+1);c.lineTo(bx-3,hem+1);c.quadraticCurveTo(-hw,-2,-hw+1.5,-28);c.closePath();c.fill();c.stroke();
    c.beginPath();c.moveTo(hw-1.4,-28);c.quadraticCurveTo(hw+1,-2,fx+8,hem+.6);c.lineTo(fx+11+S,hem+.6);c.quadraticCurveTo(hw+5,-4,hw+1,-30);c.closePath();c.fill();c.stroke();tkLkSeg(c,hw-1.4,-28,fx+8,hem+.4,lw*1.3,c3);
    c.fillStyle=tkLkA('#fff',.7);for(let i=0;i<4;i++){const yy=-14+i*9;c.beginPath();c.arc(-hw-3-i*1.6,yy,1.2,0,7);c.fill();}}}
  else if(cn){// 腹甲＋左右裙甲
   const panel=(x0,x1,dx,len,col)=>{c.fillStyle=tkLkMetal(c,col,x0,0,x1,0);c.beginPath();c.moveTo(x0,-7);c.lineTo(x1,-7);c.lineTo(x1+dx,len);c.quadraticCurveTo((x0+x1)/2+dx,len+1.6,x0+dx,len);c.closePath();c.fill();c.stroke();
    c.save();c.clip();c.strokeStyle=tkLkA('#000',.35);for(let y=-5;y<len;y+=2.4){c.beginPath();c.moveTo(x0-4+dx*(y/len),y);c.lineTo(x1+4+dx*(y/len),y);c.stroke();}c.restore();tkLkSeg(c,x0+dx,len,x1+dx,len,lw*1.2,c3);};
   if(ar!=='cnbrute'){panel(-hw-2.4,-.6,(bx+10)*.3-3,27,c1);panel(1.6,hw+2.6,(fx-10.5)*.32+3,26,c1);}
   c.fillStyle=ar==='cnbrute'?tkLkSh(c1,-.1):c2;c.beginPath();c.moveTo(-3.4,-7);c.lineTo(6,-7);c.lineTo(5,ar==='cnbrute'?16:12);c.lineTo(1,ar==='cnbrute'?18:14);c.lineTo(-3,ar==='cnbrute'?16:12);c.closePath();c.fill();c.stroke();if(ar!=='cnbrute')tkLkSeg(c,-3,12,5,12,lw*1.4,c3);}
  else if(jparm||ar==='kabuki'||ar==='jpronin'){// 草摺
   const n=jparm?4:0;for(let k=0;k<n;k++){const x0=-hw-2.6+k*(hw*2+5.2)/n,x1=x0+(hw*2+5.2)/n+.6,dx=(k<2?(bx+10)*.3:(fx-10.5)*.3)+(k-1.5)*1.8,len=ar==='jpodo'?22:19;
    c.fillStyle=tkLkMetal(c,c1,x0,0,x1,0);c.beginPath();c.moveTo(x0,-7);c.lineTo(x1,-7);c.lineTo(x1+dx,len);c.lineTo(x0+dx,len);c.closePath();c.fill();c.stroke();
    for(let r=0;r<4;r++){const y=-4+r*(len+4)/4;tkLkSeg(c,x0+dx*(y/len),y,x1+dx*(y/len),y,lw*1.3,r%2?c3:tkLkSh(c3,-.25));}
    c.strokeStyle=tkLkA('#000',.35);for(let q=1;q<3;q++){const x=x0+(x1-x0)*q/3;c.beginPath();c.moveTo(x,-6);c.lineTo(x+dx,len);c.stroke();}c.strokeStyle=OL;}}
  else if(ar==='tomo'||ar==='tea'||ar==='jprobe'||ar==='ninja'||ar==='smith'){const len=ar==='tomo'?(L.fem?10:16):ar==='ninja'?4:ar==='smith'?22:6;
   if(ar==='tomo'||ar==='smith'){const col=ar==='smith'?'#6a4a2a':c1;c.fillStyle=tkLkLG(c,0,-8,0,len,[col,tkLkSh(col,-.3)]);c.beginPath();c.moveTo(-hw-1,-8);c.lineTo(hw+1,-8);c.quadraticCurveTo(hw+3,len*.6,(fx-9)*.3+hw+3+S*.5,len);c.lineTo(ar==='smith'?-hw+3:(bx+8)*.3-hw-4,len+(ar==='smith'?0:1));c.quadraticCurveTo(-hw-3,len*.5,-hw-1,-8);c.closePath();c.fill();c.stroke();
    if(ar==='tomo'){tkLkSeg(c,-hw-1.6,len*.4,hw+2.4,len*.45,lw*.8,c3);for(const x of [-2,4]){c.fillStyle=c3;c.beginPath();c.arc(x,-4,1.3,0,7);c.fill();c.stroke();}}}}
  // 軀幹
  const torso=()=>{c.beginPath();c.moveTo(-sw*.92,-31);c.quadraticCurveTo(0,-35,sw*.92,-31);c.quadraticCurveTo(sw*.98,-22,hw*.95,-9);c.lineTo(hw,-3);c.lineTo(-hw,-3);c.lineTo(-hw*.95,-9);c.quadraticCurveTo(-sw*.98,-22,-sw*.92,-31);c.closePath();};
  const belly=L.belly?3:0;
  if(ar==='cnheavy'){torso();c.fillStyle=c2;c.fill();c.stroke();
   c.save();torso();c.clip();c.fillStyle=tkLkMetal(c,c1,-sw,-30,sw,-6);c.beginPath();c.moveTo(-sw,-28);c.quadraticCurveTo(0,-26,sw,-28);c.lineTo(sw,0);c.lineTo(-sw,0);c.closePath();c.fill();
    c.strokeStyle=tkLkA('#000',.32);for(let y=-25;y<-8;y+=2.6){for(let x=-sw;x<sw;x+=2.6){c.strokeRect(x+((y/2.6|0)%2)*1.3,y,2.4,2.4);}}c.restore();torso();c.stroke();
   if(belly){c.fillStyle=tkLkMetal(c,c1,-hw,-16,hw,-4);c.beginPath();c.ellipse(1,-12,hw+belly,7,0,0,7);c.fill();c.stroke();}
   c.fillStyle=c2;tkLkPath(c,[[-3.6,-33.4],[5,-33.4],[1.2,-26]]);c.fill();c.stroke();
   c.fillStyle=tkLkGold(c,2,-21,4.6);c.beginPath();c.arc(2,-21,4.2,0,7);c.fill();c.stroke();c.strokeStyle=tkLkA('#fff',.8);c.beginPath();c.arc(1.2,-21.8,2.2,3.6,4.8);c.stroke();c.strokeStyle=OL;tkLkGlyph(c,L.mo,2,-20.8,4,'#5a3010');
   for(const s of [-1,1])tkLkSeg(c,s*sw*.7,-30,2+s*3.6,-23,lw*1.6,c3);}
  else if(ar==='cnlight'){torso();c.fillStyle=tkLkLG(c,-sw,0,sw,0,[tkLkSh(c1,-.2),c1,tkLkSh(c1,.15),tkLkSh(c1,-.25)]);c.fill();c.stroke();
   c.fillStyle=c2;tkLkPath(c,[[-4,-33.6],[1,-22],[6,-33.4],[3.6,-33.6],[1,-26],[-1.6,-33.6]]);c.fill();c.stroke();
   tkLkSeg(c,-sw*.8,-29,hw*.8,-11,lw*2,c3);tkLkSeg(c,sw*.8,-29,-hw*.6,-11,lw*2,c3);c.fillStyle=tkLkGold(c,1,-20,3.4);c.beginPath();c.arc(1,-20.4,3.2,0,7);c.fill();c.stroke();tkLkGlyph(c,L.mo,1,-20.2,3.4,'#5a3010');}
  else if(ar==='cnrobe'||ar==='cnlady'){torso();c.fillStyle=tkLkLG(c,-sw,0,sw,0,[tkLkSh(c1,-.18),c1,tkLkSh(c1,.12),tkLkSh(c1,-.2)]);c.fill();c.stroke();
   c.fillStyle=c2;tkLkPath(c,[[-3,-34],[4.4,-14],[6.6,-33.6],[4.6,-34],[4.2,-21],[-.6,-34]]);c.fill();c.stroke();tkLkSeg(c,-3,-33.6,4.4,-14,lw*1.3,ar==='cnlady'?c3:c2);
   c.fillStyle=ar==='cnlady'?c3:c2;c.fillRect(-hw-.6,-13,hw*2+1.2,4.4);c.strokeRect(-hw-.6,-13,hw*2+1.2,4.4);
   if(L.mo==='卦'){c.fillStyle='#f0e8d0';for(let r=0;r<3;r++){c.fillRect(-2,-12.4+r*1.3,5,.7);}}
   c.strokeStyle=ar==='cnlady'?'#e85a8a':c2;c.lineWidth=lw*1.4;c.beginPath();c.moveTo(3,-9);c.quadraticCurveTo(4+S,0,3+S*1.6,10);c.moveTo(4.6,-9);c.quadraticCurveTo(6+S,2,6+S*1.8,8);c.stroke();c.lineWidth=lw;c.strokeStyle=OL;}
  else if(ar==='cnbrute'||ar==='smith'){torso();c.fillStyle=tkLkLG(c,-sw,0,sw,0,[tkLkSh(sk,-.25),sk,tkLkSh(sk,.1),tkLkSh(sk,-.2)]);c.fill();c.stroke();if(belly){c.fillStyle=sk;c.beginPath();c.ellipse(1,-11,hw+belly,8,0,0,7);c.fill();c.stroke();}
   c.strokeStyle=tkLkA('#5a2a1a',.55);c.beginPath();c.moveTo(-sw*.6,-25);c.quadraticCurveTo(-3,-21,0,-25);c.quadraticCurveTo(3,-21,sw*.6,-25);c.moveTo(0,-25);c.lineTo(0,-12);c.moveTo(-3.6,-17);c.lineTo(3.6,-17);c.moveTo(-3.4,-13);c.lineTo(3.4,-13);c.stroke();c.strokeStyle=OL;
   if(ar==='smith'){c.fillStyle='#6a4a2a';c.beginPath();c.moveTo(-hw,-22);c.lineTo(hw+1,-22);c.lineTo(hw+1,-3);c.lineTo(-hw,-3);c.closePath();c.fill();c.stroke();tkLkSeg(c,-hw,-22,-sw*.7,-31,lw*1.4,'#3a2414');tkLkSeg(c,hw+1,-22,sw*.7,-31,lw*1.4,'#3a2414');c.fillStyle=tkLkA('#ff8a2a',.5);c.beginPath();c.arc(-2,-12,1.4,0,7);c.arc(3,-16,1,0,7);c.fill();}
   else{tkLkSeg(c,sw*.75,-31,-hw*.6,-9,lw*2.6,tkLkSh(c1,-.1));if(L.bells){c.fillStyle='#e8c040';for(let i=0;i<4;i++){const t=i/4,x=sw*.7-(sw*.7+hw*.6)*t,y=-30+21*t;c.beginPath();c.arc(x,y+1.6,1.2,0,7);c.fill();c.stroke();}}}
   c.fillStyle=c2;c.fillRect(-hw-1,-9.6,hw*2+2,4.6);c.strokeRect(-hw-1,-9.6,hw*2+2,4.6);c.fillStyle=tkLkGold(c,1,-7.4,3);c.beginPath();c.arc(1,-7.4,2.8,0,7);c.fill();c.stroke();}
  else if(jparm){torso();c.fillStyle=c2;c.fill();c.stroke();const nb=ar==='jpnanban';
   c.save();torso();c.clip();c.fillStyle=nb?tkLkLG(c,-sw,0,sw,0,['#0a0a10',tkLkSh(c1,.1),'#8a8a98',tkLkSh(c1,.05),'#050508']):tkLkMetal(c,c1,-sw,-28,sw,-4);c.beginPath();c.moveTo(-sw,-28);c.quadraticCurveTo(0,-30,sw,-28);c.lineTo(sw,0);c.lineTo(-sw,0);c.closePath();c.fill();
    if(nb){tkLkSeg(c,1.5,-28,1.5,-5,lw*1.1,tkLkA('#fff',.5));tkLkSeg(c,-sw,-28,sw,-28,lw*2.2,gold);tkLkSeg(c,-sw,-9,sw,-9,lw*2,gold);}
    else{for(let y=-23;y<-7;y+=3.2){tkLkSeg(c,-sw,y,sw,y-.3,lw*1.1,tkLkA('#000',.45));tkLkSeg(c,-sw,y+.9,sw,y+.6,lw*.7,tkLkA('#fff',.25));}c.fillStyle=c3;for(let y=-21.4;y<-7;y+=3.2)for(let x=-sw+1.6;x<sw;x+=2.6)c.fillRect(x,y,.7,1.4);
     c.fillStyle=tkLkSh(c1,-.35);c.fillRect(-sw,-29.6,sw*2,3.4);tkLkSeg(c,-sw,-26.2,sw,-26.2,lw*1.4,gold);}
    c.restore();torso();c.stroke();
   if(ar==='jpodo'){c.fillStyle=tkLkLG(c,-4,0,6,0,[tkLkSh(c3,-.2),c3,tkLkSh(c3,-.3)]);c.beginPath();c.moveTo(-3,-25);c.lineTo(6,-25);c.lineTo(5.4,-10);c.lineTo(-2.4,-10);c.closePath();c.fill();c.stroke();tkLkGlyph(c,L.mo,1.5,-17.4,6,tkLkSh(c1,-.3));}
   else if(!nb){c.fillStyle=tkLkA('#fff',.9);c.beginPath();c.arc(1.5,-18,3,0,7);c.fill();tkLkGlyph(c,L.mo,1.5,-17.8,4.2,tkLkSh(c1,-.2));}
   c.fillStyle=c2;c.fillRect(-hw-.6,-8.6,hw*2+1.2,3);c.strokeRect(-hw-.6,-8.6,hw*2+1.2,3);
   if(L.beads){c.fillStyle='#c8a050';for(let i=0;i<12;i++){const t=i/11,x=sw*.75-(sw*.75+hw*.8)*t,y=-31+22*t+Math.sin(t*Math.PI)*2;c.beginPath();c.arc(x,y,1.25,0,7);c.fill();c.stroke();}}}
  else if(ar==='kabuki'||ar==='jpronin'){torso();c.fillStyle=sk;c.fill();c.stroke();
   c.fillStyle=tkLkLG(c,-sw,0,sw,0,[tkLkSh(c1,-.2),c1,tkLkSh(c1,.15)]);c.beginPath();c.moveTo(-sw*.92,-31);c.quadraticCurveTo(-3,-34,-1,-33);c.lineTo(3,-12);c.lineTo(-hw,-3);c.lineTo(-hw*.95,-9);c.quadraticCurveTo(-sw*.98,-22,-sw*.92,-31);c.fill();c.stroke();
   c.beginPath();c.moveTo(sw*.92,-31);c.quadraticCurveTo(7,-34,5,-33);c.lineTo(4,-12);c.lineTo(hw,-3);c.lineTo(hw*.95,-9);c.quadraticCurveTo(sw*.98,-22,sw*.92,-31);c.fill();c.stroke();
   if(ar==='kabuki'){c.fillStyle='#f0c040';for(let i=0;i<7;i++){const x=-sw*.7+(i%3)*2.4+(i>3?sw*1.2:0),y=-27+i*3;c.beginPath();for(let k=0;k<5;k++){const a=k*1.256;c.moveTo(x,y);c.arc(x+Math.cos(a)*.9,y+Math.sin(a)*.9,.7,0,7);}c.fill();}
    c.strokeStyle=tkLkA('#5a2a1a',.5);c.beginPath();c.moveTo(0,-27);c.lineTo(1,-14);c.stroke();c.strokeStyle=OL;}
   else{c.fillStyle=tkLkMetal(c,'#4a3a2a',-4,-26,8,-14);c.beginPath();c.moveTo(-2,-27);c.lineTo(7,-27);c.lineTo(6,-14);c.lineTo(-1,-14);c.closePath();c.fill();c.stroke();}
   c.fillStyle=c3;c.fillRect(-hw-.6,-10,hw*2+1.2,4.4);c.strokeRect(-hw-.6,-10,hw*2+1.2,4.4);if(ar==='kabuki'){c.fillStyle=c3;c.beginPath();c.moveTo(-hw,-8);c.lineTo(-hw-6,-2+S*.5);c.lineTo(-hw-2,-7);c.lineTo(-hw-5,2+S);c.closePath();c.fill();c.stroke();}}
  else if(ar==='ninja'){torso();c.fillStyle=tkLkLG(c,-sw,0,sw,0,[tkLkSh(c1,-.15),tkLkSh(c1,.12),tkLkSh(c1,-.2)]);c.fill();c.stroke();
   tkLkSeg(c,-sw*.7,-30,hw*.8,-10,lw*2.2,tkLkSh(c1,-.35));c.fillStyle=tkLkMetal(c,c3,-5,-28,7,-18);c.beginPath();c.moveTo(-3,-29);c.lineTo(6,-29);c.lineTo(5,-19);c.lineTo(-2,-19);c.closePath();c.fill();c.stroke();for(let y=-27;y<-19;y+=2.2)tkLkSeg(c,-2.6,y,5.6,y,lw*.6,tkLkA('#000',.4));
   c.fillStyle=c2;c.fillRect(-hw-.6,-9.6,hw*2+1.2,3.4);c.strokeRect(-hw-.6,-9.6,hw*2+1.2,3.4);c.fillStyle=L.sc||'#7a1a1a';c.fillRect(2,-9.6,2.4,3.4);}
  else if(ar==='jplady'||ar==='tea'||ar==='jprobe'||ar==='miko'||ar==='tomo'){const top=ar==='miko'?c2:c1;torso();c.fillStyle=tkLkLG(c,-sw,0,sw,0,[tkLkSh(top,-.18),top,tkLkSh(top,.12),tkLkSh(top,-.2)]);c.fill();c.stroke();
   const col1=ar==='miko'?'#c8323c':ar==='jplady'?'#f4ede0':ar==='tomo'?L.c2:'#f0e8d8';c.fillStyle=col1;tkLkPath(c,[[-3.4,-34],[3,-17],[6.6,-33.6],[4.6,-34],[3,-23],[-1,-34]]);c.fill();c.stroke();
   if(ar==='jplady'){c.fillStyle='#c8323c';tkLkPath(c,[[-1,-34],[3,-23],[4.6,-34],[3.6,-34],[3,-26],[.4,-34]]);c.fill();}
   if(ar==='tomo'){tkLkSeg(c,-sw*.9,-31,sw*.9,-31,lw*2,c3);for(const x of [-4,5]){c.fillStyle=c3;c.beginPath();c.arc(x,-25,1.6,0,7);c.fill();c.stroke();}}
   if(ar==='tea'||ar==='jprobe'){c.fillStyle=c2;c.beginPath();c.moveTo(-sw*.92,-31);c.lineTo(-2.6,-33);c.lineTo(-1,-3);c.lineTo(-hw,-3);c.quadraticCurveTo(-sw,-20,-sw*.92,-31);c.fill();c.stroke();c.beginPath();c.moveTo(sw*.92,-31);c.lineTo(6.6,-33);c.lineTo(5,-3);c.lineTo(hw,-3);c.quadraticCurveTo(sw,-20,sw*.92,-31);c.fill();c.stroke();
    if(L.hs==='bald'&&L.hd==='zukin'){tkLkSeg(c,sw*.7,-31,-hw*.6,-6,lw*3,c3);}}
   const ob=ar==='jplady'?6:3.6;c.fillStyle=ar==='miko'?'#c8323c':c3;c.fillRect(-hw-.6,-9-ob+3.6,hw*2+1.2,ob);c.strokeRect(-hw-.6,-9-ob+3.6,hw*2+1.2,ob);
   if(ar==='jplady'){tkLkSeg(c,-hw,-8.4,hw,-8.4,lw*1.1,'#c8323c');}
   if(ar==='miko'){c.fillStyle='#c8323c';c.beginPath();c.moveTo(-1,-8);c.lineTo(-5,0+S*.4);c.lineTo(-2,-1);c.lineTo(1,-8);c.lineTo(4,-1);c.lineTo(6,0+S*.4);c.closePath();c.fill();c.stroke();}}
  if(bk.includes('jin')){c.fillStyle=tkLkLG(c,0,-32,0,-2,[tkLkSh(cp,.2),cp]);for(const s of [-1,1]){c.beginPath();c.moveTo(s*sw*.95,-31.6);c.quadraticCurveTo(s*sw*.55,-33,s*(s>0?sw*.4:sw*.5),-32.6);c.lineTo(s*hw*.6+(s>0?2:0),-6);c.lineTo(s*(hw+1.6),-4);c.quadraticCurveTo(s*(sw+.6),-20,s*sw*.95,-31.6);c.closePath();c.fill();c.stroke();tkLkSeg(c,s*(s>0?sw*.4:sw*.5),-32.4,s*hw*.6+(s>0?2:0),-6,lw*1.3,c3);}}
  // 燈籠（燈守腰間）
  if(L.w==='燈守'&&ar!=='ninja'&&!/lanternstaff/.test(L.wp)){c.save();c.translate(-hw-1.6,-2);c.rotate(S*.12);tkLkSeg(c,0,-4,0,0,lw*.8,'#2a1a10');const g=c.createRadialGradient(0,4,1,0,4,8);g.addColorStop(0,'rgba(255,200,110,.85)');g.addColorStop(1,'rgba(255,160,60,0)');c.fillStyle=g;c.beginPath();c.arc(0,4,8,0,7);c.fill();
   c.fillStyle='#f6d48a';c.beginPath();c.ellipse(0,4,2.6,3.6,0,0,7);c.fill();c.stroke();c.fillStyle='#2a1a10';c.fillRect(-1.8,.2,3.6,1);c.fillRect(-1.8,7,3.6,1);c.restore();
   c.fillStyle='#f4ead0';for(let i=0;i<2;i++){c.save();c.translate(hw-1+i*2.4,-5);c.rotate(-.1+i*.18+S*.06);c.fillRect(-1,0,2.2,7);c.strokeRect(-1,0,2.2,7);c.fillStyle='#c8323c';c.fillRect(-.3,1.2,.8,4);c.fillStyle='#f4ead0';c.restore();}}
  // 鞘（戰國・浪人）
  if((L.w==='戰國'||L.w==='燈守')&&cls!=='blade'&&cls!=='great'&&!L.fem&&ar!=='tea'&&ar!=='ninja'){c.save();c.translate(-hw+1,-6);c.rotate(-1.25);c.fillStyle='#1a1418';c.fillRect(-1.1,-2,2.2,20);c.strokeRect(-1.1,-2,2.2,20);c.fillStyle=gold;c.fillRect(-1.4,4,2.8,1.2);c.restore();}
  // 肩甲（後）
  const paul=(s,front)=>{const x=s*sw*.82,y=-31;c.save();c.translate(x,y);if(!front)c.scale(.92,.92);
   if(ar==='cnheavy'||(ar==='cnlight'&&L.b!=='slim')){const r=ar==='cnheavy'?(L.b==='huge'?8.6:7.6):6;for(let k=2;k>=0;k--){c.fillStyle=tkLkMetal(c,k?tkLkSh(c1,-.1*k):c1,-r,-r,r,r);c.beginPath();c.moveTo(-r*.9,-1+k*3.2);c.quadraticCurveTo(0,-r*.95+k*3.4,r*.95,-1+k*3.2);c.lineTo(r*.9,2.6+k*3.4);c.quadraticCurveTo(0,.4+k*3.4,-r*.9,2.6+k*3.2);c.closePath();c.fill();c.stroke();tkLkSeg(c,-r*.85,2.2+k*3.3,r*.85,2.2+k*3.4,lw*1.1,c3);}
    if(ar==='cnheavy'){c.fillStyle=tkLkGold(c,s*1,-3,3.4);c.beginPath();c.arc(s*.6,-2.4,3.2,0,7);c.fill();c.stroke();c.fillStyle='#3a2410';c.fillRect(s*.6-1.6,-3.4,.9,.9);c.fillRect(s*.6+.7,-3.4,.9,.9);c.beginPath();c.arc(s*.6,-1.6,1.1,0,Math.PI);c.fill();}}
   else if(jparm){const w=ar==='jpodo'?10.4:8.6,h=ar==='jpodo'?17:14;c.rotate(s*.16);c.fillStyle=tkLkMetal(c,c1,-w/2,0,w/2,0);c.beginPath();c.moveTo(-w/2,-3);c.lineTo(w/2,-3.6);c.lineTo(w/2+s*1.6,h);c.lineTo(-w/2+s*1.6,h+.4);c.closePath();c.fill();c.stroke();
    for(let r=0;r<5;r++){const yy=-1+r*(h+1)/5;tkLkSeg(c,-w/2+s*1.6*(yy/h),yy,w/2+s*1.6*(yy/h),yy-.4,lw*1.3,r%2?c3:tkLkSh(c3,-.3));}if(ar==='jpnanban'){}c.fillStyle=gold;c.fillRect(-w/2,-3.6,w,1.4);}
   else if(ar==='jpnanban'){}
   else if(ar==='ninja'||ar==='jpronin'){c.fillStyle=tkLkMetal(c,ar==='ninja'?'#4a4a58':'#5a4a3a',-4,-3,4,3);c.beginPath();c.ellipse(0,0,4.6,3.2,s*.3,0,7);c.fill();c.stroke();}
   c.restore();};
  if(ar==='jpnanban'){for(const s of [-1,1]){c.save();c.translate(s*sw*.82,-31);c.fillStyle=tkLkLG(c,-6,-4,6,6,['#5a5a68','#14141a','#3a3a44']);c.beginPath();c.ellipse(0,1,6.6,5.2,s*.35,Math.PI,0);c.lineTo(5.4,4);c.quadraticCurveTo(0,6.4,-5.4,4);c.closePath();c.fill();c.stroke();tkLkSeg(c,-5.6,3.6,5.6,3.6,lw*1.4,gold);c.restore();}}
  paul(-1,0);
  // 頭
  c.save();headXf();tkLkHead(c,L,P,ph,pose);c.restore();
  paul(1,1);
  // 前手與武器
  const H1=P.H1;
  if(cls!=='fist'&&!(cls==='twin'&&!twinWp)){const wp=twinWp||L.wp;wpnAt(H1[0],H1[1],P.a1,wp,pose==='attack');}
  if(P.two){fist(P.H0[0],P.H0[1]);}
  const hp=arm(S1,H1,1);fist(hp[0],hp[1],P.open===1&&cls!=='pole'&&cls!=='fan'?0:0);
  if(cls==='bow'&&pose==='attack'){tkLkSeg(c,P.H0[0],P.H0[1],H1[0]+18,H1[1]-1,lw*.9,'#d8c8a0');c.fillStyle='#e8e8f0';tkLkPath(c,[[H1[0]+18,H1[1]-1],[H1[0]+14,H1[1]-2.4],[H1[0]+14,H1[1]+.4]]);c.fill();}
  if(cls==='fist'){fist(P.H0[0],P.H0[1]);}
 });
 c.lineWidth=lw;}
// ---------- 8. 效果（即時，不快取）----------
function tkLkFx(c,L,P,pose,t,el){const fx=P.fx;if(!fx)return;c.save();c.globalCompositeOperation='lighter';const col=L.au||'#f0b44c',sw=(TKLK_B[L.b]||TKLK_B.tall).sw;
 if(fx==='slash'){c.strokeStyle=tkLkA(col,.55);c.lineWidth=6;c.beginPath();c.arc(sw+4,-70,38,-1.6,.5);c.stroke();c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1.6;c.stroke();}
 else if(fx==='thrust'){for(let i=0;i<4;i++){c.strokeStyle=tkLkA(col,.5-i*.1);c.lineWidth=2.4-i*.4;c.beginPath();c.moveTo(sw+34,-69-i*3+4);c.lineTo(sw+92,-70-i*3+4);c.stroke();}}
 else if(fx==='smash'){c.strokeStyle=tkLkA(col,.6);c.lineWidth=3;for(let i=0;i<7;i++){const a=-Math.PI+i*Math.PI/6;c.beginPath();c.moveTo(sw+36+Math.cos(a)*6,-2+Math.sin(a)*4);c.lineTo(sw+36+Math.cos(a)*18,-2+Math.sin(a)*12);c.stroke();}}
 else if(fx==='wind'||fx==='chain'){c.strokeStyle=tkLkA(col,.55);c.lineWidth=2;for(let i=0;i<3;i++){c.beginPath();c.ellipse(sw+38+i*12,-78+i*3,10+i*4,4,-.2,0,5);c.stroke();}}
 else if(fx==='muzzle'||fx==='arrow'){const g=c.createRadialGradient(sw+58,-77,1,sw+58,-77,12);g.addColorStop(0,'rgba(255,255,220,.95)');g.addColorStop(1,tkLkA(fx==='muzzle'?'#ff7a2a':col,0));c.fillStyle=g;c.beginPath();c.arc(sw+58,-77,12,0,7);c.fill();}
 else if(fx==='punch'){c.strokeStyle=tkLkA(col,.7);c.lineWidth=2.6;c.beginPath();c.arc(sw+36,-75,8+Math.sin(t*20)*1.5,0,7);c.stroke();}
 else if(fx==='cast'){c.strokeStyle=tkLkA(col,.75);c.lineWidth=1.6;c.save();c.translate(0,0);c.scale(1,.3);for(let r of [26,34]){c.beginPath();c.arc(0,0,r,0,7);c.stroke();}c.rotate(t);for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.beginPath();c.moveTo(26,0);c.lineTo(34,0);c.stroke();}c.restore();
  const g=c.createRadialGradient(sw*.45+5,-102,1,sw*.45+5,-102,14);g.addColorStop(0,'rgba(255,255,230,.9)');g.addColorStop(1,tkLkA(col,0));c.fillStyle=g;c.beginPath();c.arc(sw*.45+5,-102,14,0,7);c.fill();}
 else if(fx==='hit'){c.fillStyle='rgba(255,90,70,.55)';for(let i=0;i<6;i++){const a=i*1.05+t*3;c.beginPath();c.moveTo(4,-62);c.lineTo(4+Math.cos(a)*20,-62+Math.sin(a)*20);c.lineTo(4+Math.cos(a+.12)*14,-62+Math.sin(a+.12)*14);c.fill();}}
 c.restore();}
function tkLkAura(c,L,t){const col=L.au;if(!col)return;c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(0,-52,6,0,-52,62);g.addColorStop(0,tkLkA(col,.26));g.addColorStop(.6,tkLkA(col,.1));g.addColorStop(1,tkLkA(col,0));c.fillStyle=g;c.beginPath();c.ellipse(0,-52,46,64,0,0,7);c.fill();
 for(let i=0;i<9;i++){const k=((t*.45+i*.137)%1),x=Math.sin(i*2.3)*24+Math.sin(t*1.6+i)*3,y=-6-k*110,r=(1-k)*1.8+.6;c.fillStyle=tkLkA(col,.75*(1-k));c.beginPath();c.arc(x,y,r,0,7);c.fill();}
 c.restore();}
// ---------- 9. 對外：tkDrawFigure（含影格快取）----------
const TKLK_NF={idle:10,attack:6,hit:6,cast:8,walk:8},TKLK_PER={idle:2.6,attack:1.2,hit:.9,cast:1.6,walk:.8};
const TKLK_BOX={x0:-72,x1:118,y0:-182,y1:8};
function tkLkSprite(L,pose,fi,hp){const key=L.n+'|'+(L.gen?'g':'')+'|'+pose+'|'+fi+'|'+hp;let e=TKLK.c.get(key);if(e){TKLK.c.delete(key);TKLK.c.set(key,e);return e;}
 const k=hp/100,w=Math.ceil((TKLK_BOX.x1-TKLK_BOX.x0)*k),h=Math.ceil((TKLK_BOX.y1-TKLK_BOX.y0)*k);const cv=document.createElement('canvas');cv.width=Math.max(4,w);cv.height=Math.max(4,h);const c=cv.getContext('2d');
 c.scale(k,k);c.translate(-TKLK_BOX.x0,-TKLK_BOX.y0);c.lineWidth=(.8+hp/300)*100/hp;
 try{tkLkPaint(c,L,pose,fi/(TKLK_NF[pose]||8));}catch(er){tkLkErr('paint '+L.n,er);}
 if(pose==='hit'){c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-atop';c.fillStyle='rgba(255,70,60,.22)';c.fillRect(0,0,cv.width,cv.height);}
 e={cv,k};TKLK.c.set(key,e);TKLK.px+=cv.width*cv.height;
 while(TKLK.px>36e6&&TKLK.c.size>1){const fk=TKLK.c.keys().next().value,fe=TKLK.c.get(fk);TKLK.px-=fe.cv.width*fe.cv.height;TKLK.c.delete(fk);}
 return e;}
function tkDrawFigure(ctx,x,y,h,person,opts){try{
 opts=opts||{};const L=person&&person.c1&&person.wp?person:tkLookOf(person);if(!L||!(h>4))return;
 let pose=opts.pose||'idle';if(!TKLK_NF[pose])pose=pose==='atk'?'attack':pose==='hurt'?'hit':'idle';
 const t=opts.t!=null?opts.t:(typeof G!=='undefined'&&G.t)||performance.now()/1000,face=opts.face<0?-1:1;
 const seed=(tkLkHash(L.n)%100)/100,per=TKLK_PER[pose],nf=TKLK_NF[pose];const fi=Math.floor((((t/per+seed)%1)+1)%1*nf)%nf;
 const m=ctx.getTransform(),dpr=Math.max(.5,Math.min(3,Math.hypot(m.a,m.b)));const hp=Math.max(8,Math.round(h*dpr/4)*4);
 const u=h/100;
 ctx.save();ctx.translate(x,y);
 // 地影＋陣營圈
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,0,24*u,5*u,0,0,7);ctx.fill();
 if(opts.team){ctx.strokeStyle=opts.team==='e'?'rgba(200,50,60,.85)':'rgba(240,180,76,.85)';ctx.lineWidth=Math.max(1,2*u);ctx.beginPath();ctx.ellipse(0,0,20*u,4.4*u,0,0,7);ctx.stroke();}
 ctx.scale(face*u,u);
 const top=L.au&&(opts.aura!==false)&&(L.named||opts.aura);if(top)tkLkAura(ctx,L,t);
 const sp=opts.nocache?null:tkLkSprite(L,pose,fi,hp);
 if(opts.glow){ctx.shadowColor=opts.glow===true?'#f0b44c':opts.glow;ctx.shadowBlur=12*dpr;}
 if(sp){ctx.drawImage(sp.cv,TKLK_BOX.x0,TKLK_BOX.y0,sp.cv.width/sp.k,sp.cv.height/sp.k);}
 else{ctx.save();ctx.lineWidth=(.8+h*dpr/300)*100/(h*dpr);tkLkPaint(ctx,L,pose,fi/nf);ctx.restore();}
 ctx.shadowBlur=0;
 const B=TKLK_B[L.b]||TKLK_B.tall;tkLkFx(ctx,L,tkLkPose(L,B,pose,0),pose,t);
 ctx.restore();}catch(e){tkLkErr('draw',e);}}
// ---------- 10. 接到 taiko_style 的人物繪製（名冊、隊伍、名將 NPC）----------
function tkLkForSy(h,st){const d=h&&(h.def||h);if(!d)return null;const nm=d.name||d.n||'';
 const L=tkLkNamed(nm)||tkLkNamed(d.id);if(L)return L;
 const id=String(d.id||'');if(/^npc/.test(id)||(d.style&&/^(elder|straw|short|buns|topknot)$/.test(d.style)&&!d.pr&&!d.skills))return null;
 const known=d.pr||(typeof HEROES!=='undefined'&&HEROES.indexOf(d)>=0)||(typeof PDEF!=='undefined'&&PDEF[id]===d)||/^cast_/.test(id);
 return known?tkLookOf(h):null;}
if(typeof tkSyFig==='function'){const _tkLkSF=tkSyFig;tkSyFig=function(c,h,x,y,s,t,pose,face,st){
 try{if(window.__TKLK!==false){const L=tkLkForSy(h,st);if(L){const d=h.def||h;let K=s>3?.5:(s<1.2&&typeof G!=='undefined'&&G.scene==='battle'?.74:(s>=1.25?.52:.6));K*=d.big||1;
   let ps=pose;try{if(G.scene==='battle'&&typeof B!=='undefined'&&B&&s<1.2&&ps==='idle'){if(B.state==='win')ps='win';}}catch(e){}
   const P={atk:'attack',hurt:'hit',cast:'cast',win:'cast',walk:'walk',dead:'hit'}[ps]||'idle';const hh=222*s*K;
   if(ps==='dead'){c.save();c.translate(x,y);c.rotate(-Math.PI/2*.94*(face||1));c.globalAlpha*=.8;tkDrawFigure(c,0,0,hh,L,{pose:'hit',t,face:face||1,aura:false});c.restore();return;}
   tkDrawFigure(c,x,y,hh,L,{pose:P,t,face:face||1,aura:s>=.6?undefined:false});return;}}}catch(e){tkLkErr('syfig',e);}
 return _tkLkSF.apply(this,arguments);};}
window.__TKLK_API={TKLOOK,tkLookOf,tkDrawFigure};
