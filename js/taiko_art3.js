// ===== v6.95 美術 v3：既有素材全部接上（taiko_art3，接在 taiko_art2 之後載入）=====
// 1. 立志錄人物：戰國立身錄 102 張動漫立繪 → 沒有立繪的戰國人物（依 tag 配：謀茶商仁→軍師扇、影→忍、海→水軍、匠→鐵砲／鍛冶、霸→大名）
//    張角／張寶／張梁／九鬼嘉隆／村上武吉 用專屬立繪；黃巾、山賊頭目用兵種卡與頭目立繪。對照表在 manifest.people（建置時算好，不隨機）。
// 2. 武道大會雜兵：黃巾力士、山賊、水軍兵、海賊、山賊頭目（三國／戰國）加入對手池。
// 3. 職業動作圖 CMD-198：足輕、燈守巫女、燈守海賊、燈守醫師 四組六動作（assets/act），格子戰與武道大會依職業挑選。
// 4. 降鬼七家家紋：大地圖與家族畫面改用 Gemini 家紋圖（沒有圖時維持原本的向量家紋）。
// 5. 格子戰特效：斬擊／雷柱／符陣疊上 fx 序列圖；蝕月大妖登場與攻擊加上專屬特效。
// 6. 標題畫面：Hugging Face 試作的 5 張水墨圖加入兩側輪播。
{
const A3={err:{}};
function a3Err(k,e){if(!A3.err[k]){A3.err[k]=1;console.error('A3 '+k+' '+(e&&e.message||e));}}
const M3=(typeof A2!=='undefined'&&A2.m)?A2.m:null;
// ---- 1. 人物立繪 ----
try{if(M3&&M3.people&&typeof TK_PEOPLE!=='undefined'){let n=0;for(const p of TK_PEOPLE){const k=M3.people[p.id];if(k&&!p.art&&M3.art[k]){p.art=k;n++;}}window.__A3P=n;
 if(typeof NAMEART!=='undefined')for(const p of TK_PEOPLE){const k=M3.people[p.id];if(k&&!NAMEART[p.n])NAMEART[p.n]=k;}
 if(typeof ARTK!=='undefined')for(const p of TK_PEOPLE){const k=M3.people[p.id];if(k&&!ARTK['p_'+p.n])ARTK['p_'+p.n]=k;}}}catch(e){a3Err('people',e);}
// ---- 1b. 立繪鍵用人物 id（例 p_關羽）時改查 ARTK（武道大會左上角主角頭像原本會空白）----
try{const _ta=tkArt;tkArt=function(k){try{if(k&&typeof ARTK!=='undefined'&&ARTK[k]&&ARTK[k]!==k)k=ARTK[k];}catch(e){}return _ta(k);};}catch(e){a3Err('tkArt',e);}
// ---- 2. 武道大會雜兵 ----
try{if(typeof TKBD_GEN!=='undefined'&&M3){const add=(g,x)=>{if(M3.art[x.art]&&TKBD_GEN[g]&&!TKBD_GEN[g].some(q=>q.n===x.n))TKBD_GEN[g].push(x);};
 add('cn',{n:'黃巾力士 何曼',art:'u_yellowturban',w:'三國',tag:'武'});add('cn',{n:'山賊 杜遠',art:'u_bandit',w:'三國',tag:'武'});add('cn',{n:'山賊頭目 嚴白虎',art:'bandit_sg',w:'三國',tag:'霸'});
 add('jp',{n:'山賊頭目 熊坂長範',art:'bandit_jp',w:'戰國',tag:'武'});add('jp',{n:'野武士 鬼頭',art:'u_bandit',w:'戰國',tag:'武'});
 add('sea',{n:'水軍兵 甘雄',art:'u_marine',w:'三國',tag:'海'});add('sea',{n:'海賊 鬼瀨',art:'u_pirate',w:'戰國',tag:'海'});}}catch(e){a3Err('gen',e);}
// ---- 3. 新動作組 ----
const A3_ACT=['sengoku_ashigaru','tomoshibi_miko','tomoshibi_pirate','tomoshibi_doctor'];
const a3Role=(x,h)=>{try{return tkStyleOf(x,h);}catch(e){return null;}};
try{if(typeof tkStyleSet==='function'){const _o=tkStyleSet;tkStyleSet=function(x,hint){const base=_o.apply(this,arguments);try{const s=a3Role.call(null,x,hint);if(!s)return base;const r=s.role,w=s.world;
 if(w==='三國')return base;
 if(r==='soldier'&&w==='戰國')return 'sengoku_ashigaru';
 if(r==='miko')return 'tomoshibi_miko';if(r==='doctor')return 'tomoshibi_doctor';if(r==='pirate')return 'tomoshibi_pirate';
 }catch(e){}return base;};}}catch(e){a3Err('style',e);}
try{if(typeof tkBdKind==='function'){const _o=tkBdKind;tkBdKind=function(e){const base=_o.apply(this,arguments);try{
 if(e.hero){const h=tkLead();const j=h&&h.job;if(j==='miko')return 'tomoshibi_miko';if(j==='doctor')return 'tomoshibi_doctor';if(j==='pirate')return 'tomoshibi_pirate';return base;}
 if(e.mon||e.w==='三國')return base;const t=e.tag,n=String(e.n||'');
 if(/足輕|山賊|野武士|雜兵/.test(n))return 'sengoku_ashigaru';if(/海賊|水軍/.test(n)||t==='海')return 'tomoshibi_pirate';
 if(t==='藥')return 'tomoshibi_doctor';if(t==='巫'&&!/僧|坊|法師/.test(n))return 'tomoshibi_miko';
 }catch(err){}return base;};}}catch(e){a3Err('bdkind',e);}
// 格子戰我方立牌由 taiko_style 依 tkStyleSet 換圖，上面改了 tkStyleSet 就會用到新動作組。
// ---- 4. 降鬼七家家紋 ----
const A3_CREST=['crest_hidou','crest_shiodou','crest_sakuraho','crest_endan','crest_genfu','crest_shimokage','crest_tsukisuzu'];
const a3CrestImg=fi=>{try{const k=A3_CREST[fi];const rel=M3&&M3.crest&&M3.crest[k];if(!rel)return null;return a2Ready(a2Load(a2Url(rel)));}catch(e){return null;}};
try{if(typeof tkCrestDraw==='function'){const _o=tkCrestDraw;tkCrestDraw=function(cr,fr,x,y,size){try{if(cr&&cr.m==='lamp'&&typeof cr.v==='number'&&(fr==='disc'||fr==='disc_big')){const im=a3CrestImg(cr.v);
  if(im){const s=size*(fr==='disc_big'?1.12:1.18),w=s*Math.min(1,im.naturalWidth/im.naturalHeight),h=s*Math.min(1,im.naturalHeight/im.naturalWidth);ctx.save();ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=s*.12;ctx.drawImage(im,x-w/2,y-h/2,w,h);ctx.restore();return;}}}catch(e){a3Err('crest',e);}
 return _o.apply(this,arguments);};}}catch(e){a3Err('crestw',e);}
try{if(typeof drawFamily==='function'){const _o=drawFamily;drawFamily=function(o){const r=_o.apply(this,arguments);try{const f=FAM[o.i];const im=f&&a3CrestImg(f.fi);if(im){const x=40,y=24,px=x+30,py=y+78,pw=330,s=84;
  ctx.save();ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=10;ctx.drawImage(im,px+pw-s-8,py+8,s,s*im.naturalHeight/im.naturalWidth);ctx.restore();}}catch(e){a3Err('fam',e);}return r;};}}catch(e){a3Err('famw',e);}
// ---- 5. 格子戰特效序列 ----
function a3Fx(key){const a=M3&&M3.fx&&M3.fx[key];if(!a)return null;const e=a2Load(a2Url(a.src));return a2Ready(e)?{im:e,a}:null;}
function a3DrawFx(c,key,x,y,size,k,rot){const s=a3Fx(key);if(!s)return false;const a=s.a,fi=Math.max(0,Math.min(a.n-1,Math.floor(k*a.n)));const h=size,w=h*a.fw/a.fh;
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,(1-k)*2.2);c.translate(x,y);if(rot)c.rotate(rot);c.drawImage(s.im,fi*a.fw,0,a.fw,a.fh,-w/2,-h/2,w,h);c.restore();return true;}
// 格子戰的 tacDrawFx 在內層區塊改不到，改成在 battleDraw 畫完後依 B.fx 疊上序列圖
try{const _o=battleDraw;battleDraw=function(){const r=_o.apply(this,arguments);try{if(B&&B.tac&&B.state==='tac'&&B.fx&&B.fx.length){for(const f of B.fx){const k=1-f.life/(f.max||1);if(k<0||k>1)continue;
  if(f.type==='slash')a3DrawFx(ctx,'fx_slash',f.x,f.y,210*(f.size||1),k,(f.ang||0)+.6);
  else if(f.type==='pillar'){const red=/^#(f|e|d|c)[0-9a-f][0-6]/i.test(String(f.col||''));a3DrawFx(ctx,red?'fx_fire':'fx_thunder',f.x,f.y-130,300,k);}
  else if(f.type==='ring')a3DrawFx(ctx,'fx_talisman',f.x,f.y-20,Math.max(140,(f.r||80)*2.2),k);}}}catch(e){a3Err('fx',e);}return r;};}catch(e){a3Err('fxw',e);}
// 蝕月大妖：登場 1.5 秒與攻擊時疊上專屬特效
try{const _o=drawEnemy;drawEnemy=function(c,e,x,y,s,t,face=-1,noShadow){const r=_o.apply(this,arguments);try{if(e&&e.boss){const nm=e.name||'';let art=null;try{art=(G.bossOver&&G.bossOver.art)||(typeof BOSSART!=='undefined'&&BOSSART[G.area])||null;}catch(_){}
  if(art==='boss_eclipse'||/蝕月|魔王|骸王/.test(nm)){const now=performance.now();if(!e._a3in)e._a3in=now;const ke=(now-e._a3in)/1500;
   const atk=e.pose==='attack'||e.pose==='cast'||(e._atkT&&now-e._atkT<700);if(ke<1)a3DrawFx(c,'demonlord_entrance',x,y-40*s,170*s,ke);else if(atk){const ka=e._atkT?Math.min(.99,(now-e._atkT)/700):((now/700)%1);a3DrawFx(c,'demonlord_ult',x,y-40*s,170*s,ka);}}}}catch(err){a3Err('boss',err);}return r;};}catch(e){a3Err('bossw',e);}
// ---- 6. 標題輪播加入 HF 試作圖 ----
try{if(typeof A2_TITLE!=='undefined'&&M3&&M3.hf)for(const k of M3.hf)if(M3.art[k]&&!A2_TITLE.includes(k))A2_TITLE.push(k);}catch(e){a3Err('title',e);}
// ---- 7. 預載新動作組 ----
try{setTimeout(()=>{for(const s of A3_ACT)for(const f of ['idle','attack'])if(typeof tkPicImg==='function')tkPicImg('assets/act/'+s+'_'+f+'.webp');for(let i=0;i<7;i++)a3CrestImg(i);},1500);}catch(e){}
// ---- 8. 預覽（只在網址加 #a3=… 時動作）：duel:<人物id>:<會場>、fam:<0-6>、world、gen:<雜兵名片段> ----
try{window.addEventListener('hashchange',()=>{const m=location.hash.match(/a3=([a-z]+)(?::([A-Za-z0-9_]+))?(?::([A-Za-z0-9_]+))?/);if(!m)return;setTimeout(()=>{try{const c=m[1],a=m[2],b=m[3];
 if(c==='duel'){const f=TK_PEOPLE.find(p=>p.id===a)||TK_PEOPLE[2];tkBdDuel(f,{bg:b||'budo_luoyang',practice:true,title:'預覽'});}
 else if(c==='gen'){const L=[].concat(TKBD_GEN.cn,TKBD_GEN.jp,TKBD_GEN.sea);const f=L.find(x=>x.art===a)||L[L.length-1];tkBdDuel(Object.assign({pow:5},f),{bg:b||'budo_owari',practice:true,title:'預覽'});}
 else if(c==='fam'){G.overlay=null;openFamily(+a||0);}
 else if(c==='world'){G.overlay={type:'worldall'};}}catch(e){a3Err('hash',e);console.error(e);}},300);});}catch(e){}
window.__A3=A3;
}
