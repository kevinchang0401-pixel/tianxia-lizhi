// ===== v6.94 美術 v2：Gemini 交件立繪／場景／動畫接入（taiko_art2）=====
// 來源 assets/art2/manifest.json（art 立繪、hero 主角服裝、bg 場景、keeper 掌櫃、anim 動作序列、fx 特效）。
// 做法：不改舊檔，只在載入圖片的入口改寫路徑；新素材有就用新的，沒有就維持原圖。
// 命名規則（之後的交件照這個放就會自動接上，見 assets/art2/README.md）：
//   p/<人物鍵>.webp、p/<人物鍵>_bust.webp、hero/<m|f>_<路線>_<世界>.webp、bg/bg_<設施>_<jp|cn>.webp、
//   bg/budo_<會場>.webp、keeper/keeper_<設施>_<jp|cn>.webp、anim/<人物鍵>_<idle|atk>.webp（橫排序列）、fx/<名>.webp
const A2={m:null,img:{},spr:{},bust:{},err:{}};
function a2Err(k,e){if(!A2.err[k]){A2.err[k]=1;console.error('A2 '+k+' '+(e&&e.message||e));}}
try{const x=new XMLHttpRequest();x.open('GET','assets/art2/manifest.json?v=718',false);x.send();
 if(x.status===200||x.status===0)A2.m=JSON.parse(x.responseText);}catch(e){a2Err('load',e);}
if(!A2.m)A2.m={art:{},hero:{},bg:{},keeper:{},anim:{}};
// 人物中文名 → 人物鍵
const A2_NAME={'顏良':'yanliang','潘璋':'panzhang','董卓':'dongzhuo','闞澤':'kanze','袁術':'yuanshu','左慈':'zuoci','華雄':'huaxiong','步練師':'bulianshi','陳宮':'chengong','朱然':'zhuran','袁紹':'yuanshao','文醜':'wenchou','張繡':'zhangxiu','公孫瓚':'gongsunzan','劉表':'liubiao','沮授':'jushou','華佗':'huatuo','馬騰':'mateng','劉璋':'liuzhang','田豐':'tianfeng','高順':'gaoshun','審配':'shenpei','陶謙':'taoqian','張魯':'zhanglu','紀靈':'jiling','臧霸':'zangba','逢紀':'fengji','孔融':'kongrong','郭圖':'guotu','許攸':'xuyou','朱儁':'zhujun','盧植':'luzhi','馬良':'maliang','于吉':'yuji','簡雍':'jianyong','陳登':'chendeng','皇甫嵩':'huangfusong','杜預':'duyu','司馬徽':'simahui','郝昭':'haozhao','管輅':'guanlu','全琮':'quancong','朱桓':'zhuhuan','沙摩柯':'shamoke','吳懿':'wuyi','羊祜':'yanghu','賀齊':'heqi','陳泰':'chentai','諸葛恪':'zhugeke','廖化':'liaohua','馬謖':'masu','蔣琬':'jiangwan','費禕':'feiyi','張翼':'zhangyi','周倉':'zhoucang','孫堅':'sunjian','周泰':'zhoutai','凌統':'lingtong','魯肅':'lusu','程普':'chengpu','韓當':'handang','徐盛':'xusheng','丁奉':'dingfeng','大喬':'daqiao','小喬':'xiaoqiao','張昭':'zhangzhao','諸葛瑾':'zhugejin','陸抗':'lukang','蔣欽':'jiangqin','織田信長':'nobunaga','真田幸村':'yukimura','關羽':'guanyu','諸葛亮':'zhuge','曹操':'caocao','劉備':'liubei','張飛':'zhangfei','趙雲':'zhaoyun','呂布':'lubu','孫權':'sunquan','周瑜':'zhouyu','司馬懿':'simayi','貂蟬':'diaochan','夏侯惇':'xiahoudun','馬超':'machao','黃忠':'huangzhong','魏延':'weiyan','姜維':'jiangwei','張遼':'zhangliao','典韋':'dianwei','許褚':'xuchu','郭嘉':'guojia','陸遜':'luxun','甘寧':'ganning',
 '豐臣秀吉':'hideyoshi','德川家康':'ieyasu','武田信玄':'shingen','上杉謙信':'kenshin','伊達政宗':'masamune','本多忠勝':'tadakatsu','千利休':'rikyu','燈婆':'tomoba','影月':'kagetsuki','汐見蒼嵐':'head_shiomi','櫻守彌生':'head_sakuramori','鍛冶烈山':'head_kajiya','墨染道玄':'head_sumizome','雪見無月':'head_yukimi','望月紫苑':'head_mochizuki','黑月骸王':'boss_eclipse','蝕月大妖':'boss_eclipse'};
const A2_ANIMKEY={boss_eclipse:'demonlord',zhuge:'zhuge',tomoshibi_f:'tomoshibi_f'};
function a2Url(rel){return 'assets/art2/'+rel+'?v=694';}
// ---- 主角（燈守後裔）服裝：性別×路線×世界 ----
const A2_JOB={samurai:'samurai',merchant:'merchant',ninja:'ninja',pirate:'pirate',doctor:'doctor',exorcist:'exorcist',fushi:'exorcist',miko:'exorcist',smith:'smith',tea:'tea'};
const A2_ORIG={samurai:'samurai',merchant:'merchant',ninja:'ninja',pirate:'pirate',doctor:'doctor',onmyo:'exorcist',strategist:'tea',farmer:'smith',lamp:'samurai'};
function a2HeroKey(g){try{const P=(G.party&&G.party[0])||null;const h=(P&&P.def&&/^lamp/.test(P.def.id))?P:((G.roster||[]).find(q=>q&&q.def&&/^lamp/.test(q.def.id))||null);
 const route=(h&&h.job&&A2_JOB[h.job])||A2_ORIG[G.origin]||'samurai';
 let world='sengoku';try{const i=typeof kuniHere==='function'?kuniHere():-1;const K=typeof kuniInit==='function'?kuniInit():null;if(K&&i>=0&&K[i]&&K[i].land==='cn')world='sanguo';}catch(e){}
 if(G.origin==='lamp'||!G.origin)world=world==='sanguo'?'sanguo':'tomoshibi';
 const k=g+'_'+route+'_'+world;return A2.m.hero[k]?k:(A2.m.hero[g+'_samurai_'+world]?g+'_samurai_'+world:null);}catch(e){a2Err('hero',e);return null;}}
// 舊圖路徑 → 新圖路徑（沒有新圖就回傳原路徑）
function a2Map(src){try{if(typeof src!=='string')return src;let m=src.match(/^assets\/art\/([^/?]+)\.jpg/);
 if(m){let k=m[1];if(k==='lampM'||k==='lampF'||k==='lampM_onmyo'||k==='lampF_miko'){const hk=a2HeroKey(k.startsWith('lampM')?'m':'f');if(hk)return a2Url(A2.m.hero[hk]);return src;}
  if(A2.m.art[k])return a2Url(A2.m.art[k]);return src;}
 m=src.match(/^assets\/bg\/([^/?]+)\.jpg/);if(m){let k=m[1];if(k==='council'){let cn=false;try{const i=kuniHere(),K=kuniInit();cn=!!(K[i]&&K[i].land==='cn');}catch(e){}k=cn?'bg_council_cn':'bg_council_jp';}
  if(A2.m.bg[k])return a2Url(A2.m.bg[k]);}
 return src;}catch(e){a2Err('map',e);return src;}}
// 胸像（小框用）：有 _bust 用 _bust
function a2BustFor(src){const m=typeof src==='string'&&src.match(/^assets\/art2\/(p\/[^.]+)\.webp/);if(!m)return null;const rel=m[1]+'_bust.webp';
 const k=Object.keys(A2.m.art).find(q=>A2.m.art[q]===rel);return k?a2Url(rel):null;}
function a2Load(url){let e=A2.img[url];if(!e){e=A2.img[url]=new Image();e.src=url;e.onerror=()=>{e.bad=1;};}return e;}
function a2Ready(e){return e&&e.complete&&e.naturalWidth&&!e.bad?e:null;}
function a2Get(origSrc){const u=a2Map(origSrc);if(u===origSrc)return null;const e=a2Load(u);if(!e._a2b){e._a2b=1;const b=a2BustFor(u);if(b)e._bust=a2Load(b);}return e;}
// 1. tkPicImg（立志錄、城下町、評定、武道大會、攻城…）
try{const _o=tkPicImg;tkPicImg=function(src){const e=a2Get(src);if(e){const r=a2Ready(e);if(r)return r;}return _o(src);};}catch(e){a2Err('tkPicImg',e);}
// 2. artImg（對話、隊伍、名冊、格子戰資訊欄）
try{const _o=artImg;artImg=function(k){if(!k)return null;const e=a2Get(`assets/art/${k}.jpg`);if(e){const r=a2Ready(e);if(r)return r;}return _o(k);};}catch(e){a2Err('artImg',e);}
// 2b. artUrl（選人畫面、必殺技特寫）與 heroArtKey（保持回傳舊鍵，讓 artImg 走上面的改寫）
try{const _au=artUrl;artUrl=function(id,g){return a2Map(_au(id,g));};
 heroArtKey=function(h){const id=h&&h.def&&h.def.id;if(!id)return null;if(id==='lampM'&&h.job==='fushi')return 'lampM_onmyo';if(id==='lampF'&&h.job==='miko')return 'lampF_miko';return (typeof ARTK!=='undefined'&&ARTK[id])||null;};}catch(e){a2Err('artUrl',e);}
// 3. 小框自動改用胸像（全身立繪塞進小圓框會看不到臉）
try{const _o=tkCover;tkCover=function(img,x,y,w,h,fy){if(img&&img._bust&&Math.max(w,h)<=260){const b=a2Ready(img._bust);if(b)return _o(b,x,y,w,h,.08);}
 if(img&&img.src&&img.src.includes('/art2/')&&!img._bust&&h/w<1.2&&Math.max(w,h)<=260)fy=Math.min(fy??.3,.06);return _o(img,x,y,w,h,fy);};}catch(e){a2Err('tkCover',e);}
// 4. 新人物登錄到舊名冊（對話說話者、隊伍立繪）
try{for(const n in A2_NAME){const k=A2_NAME[n];if(!A2.m.art[k])continue;if(typeof ARTK!=='undefined'&&!ARTK['p_'+n])ARTK['p_'+n]=k;if(typeof NAMEART!=='undefined'&&!NAMEART[n])NAMEART[n]=k;}}catch(e){a2Err('names',e);}
try{if(typeof TK_PEOPLE!=='undefined')for(const p of TK_PEOPLE){if(!p.art&&A2_NAME[p.n]&&A2.m.art[A2_NAME[p.n]])p.art=A2_NAME[p.n];}}catch(e){a2Err('people',e);}
// 5. 城下町設施：新背景與掌櫃
const A2_FAC={sakaba:'tavern',shou:'merchant',dojo:'dojo',iyaku:'clinic',jisha:'shrine',cha:'teahouse',kaji:'smithy',gaku:'academy',minato:'port',shiro:'council'};
try{if(typeof TKT_FAC!=='undefined'){for(const id in A2_FAC){const f=TKT_FAC[id];if(!f)continue;const s=A2_FAC[id];f._a2={bg:['bg_'+s+'_jp','bg_'+s+'_cn'],kp:['keeper_'+s+'_jp','keeper_'+s+'_cn'],obg:f.bg,okp:f.kp};}
 const _o=tktDrawFac;tktDrawFac=function(o){const f=TKT_FAC[o&&o.f];if(f&&f._a2){let cn=0;try{cn=tktCn(o.i)?1:0;}catch(e){}const a=f._a2,bg=A2.m.bg[a.bg[cn]]?a.bg[cn]:(A2.m.bg[a.bg[1-cn]]?a.bg[1-cn]:null);
  const kp=A2.m.art[a.kp[cn]]?a.kp[cn]:(A2.m.art[a.kp[1-cn]]?a.kp[1-cn]:null);f.bg=bg||a.obg;f.kp=kp||a.okp;}return _o.apply(this,arguments);};}}catch(e){a2Err('fac',e);}
// 6. 武道大會會場
try{if(typeof TKBD_EV!=='undefined'){const M={tenka:'budo_yamashiro',luoyang:'budo_luoyang',jiangdong:'budo_jianye',tomoshibi:'budo_owari'};for(const ev of TKBD_EV){const k=M[ev.id];if(k&&A2.m.bg[k]){ev.bg=k;ev.bb=k;}}}}catch(e){a2Err('budo',e);}
// 7. 動作序列（格子戰、攻城、城下）：有動畫的人物用待機循環／攻擊
function a2SprImg(key){const a=A2.m.anim[key];if(!a)return null;const e=a2Load(a2Url(a.src));return a2Ready(e)?{im:e,a}:null;}
function a2AnimKeyOf(p){try{if(!p)return null;let id=null,nm=null;if(typeof p==='string')nm=p;else{id=(p.def&&p.def.id)||p.id||null;nm=(p.def&&p.def.name)||p.n||p.name||null;}
 if(id&&/^lampF/.test(id))return A2.m.anim.tomoshibi_f_idle?'tomoshibi_f':null;
 let k=nm&&A2_NAME[nm];if(!k&&id&&id.startsWith('p_'))k=A2_NAME[id.slice(2)];if(!k&&id&&A2.m.anim[id+'_idle'])k=id;if(!k&&p&&p.art&&A2.m.anim[p.art+'_idle'])k=p.art;
 k=A2_ANIMKEY[k]||k;return k&&A2.m.anim[k+'_idle']?k:null;}catch(e){return null;}}
function a2DrawAnim(c,key,x,y,h,pose,t,face,o={}){const atk=pose==='attack'||pose==='cast';let s=atk?(a2SprImg(key+'_atk')||a2SprImg(key+'_idle')):a2SprImg(key+'_idle');if(!s)return false;
 const a=s.a,fps=atk?16:8,ph=(o.ph||0);let fi;if(atk&&s.a.n>=16){const k=o.k!=null?o.k:((t*fps)%a.n)/a.n;fi=Math.min(a.n-1,Math.floor(k*a.n));}else{const n=a.n,q=Math.floor((t+ph)*fps)%(n*2-2);fi=q<n?q:(n*2-2-q);}
 const dh=h*1.18,dw=dh*a.fw/a.fh;c.save();c.translate(x,y);if(face<0)c.scale(-1,1);if(pose==='hit'){c.filter='brightness(1.7)';}
 c.drawImage(s.im,fi*a.fw,0,a.fw,a.fh,-dw/2,-dh*.95,dw,dh);c.restore();return true;}
try{const _o=tkDrawFigure;tkDrawFigure=function(c,x,y,h,person,opts){try{const k=a2AnimKeyOf(person);if(k&&!(opts&&opts.pose==='dead')){const O=opts||{};if(a2DrawAnim(c,k,x,y,h,O.pose||'idle',O.t!=null?O.t:performance.now()/1000,O.face||1,{ph:(String(k).length%5)*.37}))return;}}catch(e){a2Err('fig',e);}return _o.apply(this,arguments);};}catch(e){a2Err('tkDrawFigure',e);}
// 敵方頭目（蝕月大妖）：格子戰與迷宮的立牌改用動畫
try{const _o=drawEnemy;drawEnemy=function(c,e,x,y,s,t,face=-1,noShadow){try{if(e&&e.boss){let art=null;try{art=(G.bossOver&&G.bossOver.art)||(typeof BOSSART!=='undefined'&&BOSSART[G.area])||null;}catch(_){}
  const nm=e.name||'';const k=(art==='boss_eclipse'||/蝕月|魔王|骸王/.test(nm))?'demonlord':null;if(k&&A2.m.anim[k+'_idle']){const atk=e.pose==='attack'||e.pose==='cast'||(e._atkT&&performance.now()-e._atkT<700);
   c.save();c.globalAlpha*=(e.alpha??1);const ok=a2DrawAnim(c,k,x,y+6,92*s,atk?'attack':'idle',t,face>0?1:-1);c.restore();if(ok)return;}}}catch(err){a2Err('enemy',err);}return _o.apply(this,arguments);};}catch(e){a2Err('drawEnemy',e);}
// 8. 標題畫面：兩側輪播水墨立繪
const A2_TITLE=(A2.m.ink||[]).filter(k=>k!=='boss_eclipse');
try{const _o=titleDraw;titleDraw=function(){const r=_o.apply(this,arguments);try{if(!A2_TITLE.length)return r;const t=performance.now()/1000,per=6,n=A2_TITLE.length,i=Math.floor(t/per),f=(t%per)/per,al=Math.min(1,f*4,(1-f)*4);
  const side=(j,x)=>{const k=A2_TITLE[(i*2+j)%n],e=a2Ready(a2Load(a2Url(A2.m.art[k])));if(!e)return;const h=Math.round(H*.7),w=Math.round(h*e.naturalWidth/e.naturalHeight);
   const ck=k+'_'+j+'_'+h;let cv=A2.tc&&A2.tc[ck];if(!cv){A2.tc=A2.tc||{};cv=A2.tc[ck]=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');c.drawImage(e,0,0,w,h);c.globalCompositeOperation='destination-out';
    const g=c.createLinearGradient(0,0,w,0),o=j?1:0;g.addColorStop(0,`rgba(0,0,0,${o?.95:.7})`);g.addColorStop(o?.45:.2,'rgba(0,0,0,0)');g.addColorStop(o?.8:.55,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${o?.7:.95})`);c.fillStyle=g;c.fillRect(0,0,w,h);
    const gv=c.createLinearGradient(0,0,0,h);gv.addColorStop(0,'rgba(0,0,0,.95)');gv.addColorStop(.22,'rgba(0,0,0,0)');gv.addColorStop(.88,'rgba(0,0,0,0)');gv.addColorStop(1,'rgba(0,0,0,.7)');c.fillStyle=gv;c.fillRect(0,0,w,h);}
   ctx.save();ctx.globalAlpha=al*.92;ctx.drawImage(cv,x-w/2,H-h-20);ctx.restore();};
  const w0=H*.7*2/3;side(0,w0/2+10);side(1,W-w0/2-10);}catch(e){a2Err('title',e);}return r;};}catch(e){a2Err('titleDraw',e);}
// 9. 預載常用圖（避免第一次打開時空白）
try{setTimeout(()=>{for(const k of A2_TITLE.slice(0,6))a2Load(a2Url(A2.m.art[k]));},800);}catch(e){}
window.__A2=A2;
// 10. 預覽用（只在網址加 #a2=… 時才動作，一般遊玩不受影響）：fac:<設施>、duel、grid、boss、council
try{window.addEventListener('hashchange',()=>{const m=location.hash.match(/a2=([a-z]+)(?::([a-z]+))?/);if(!m)return;setTimeout(()=>{try{const c=m[1],a=m[2];
 if(c==='fac'){G.overlay=null;tktOpenFac({type:'tktown',i:kuniHere()},a||'dojo');}
 else if(c==='duel'){const f=TK_PEOPLE.find(p=>p.id===(a||'zhaoyun'))||TK_PEOPLE[2];tkBdDuel(f,{bg:'budo_yamashiro',practice:true,title:'預覽'});}
 else if(c==='grid'){G.overlay=null;const ar=G.area||1;startBattle({area:ar,kind:AREAS[ar-1].pool[0]});}
 else if(c==='boss'){G.overlay=null;G.area=Math.min(AREAS.length,7);startBattle(null,true);}
 else if(c==='council'){tkCouncilOpen();}}catch(e){a2Err('hash',e);console.error(e);}},300);});}catch(e){}
