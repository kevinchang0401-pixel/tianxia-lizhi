// ===== v6.87 CMD-198：職業動作立牌擴充（CMD-190 新增 軍師／弓兵／遊俠劍客／僧兵，共 24 張 webp）=====
// 格子戰（tkStyleSet）與武道大會對決（tkBdKind）依職業／世界挑選更多組動作圖，缺圖時由原函式回落。
{
const ACT_NEW=['sanguo_strategist','sanguo_archer','sanguo_swordsman','sengoku_sohei'];
const tkAcRole=x=>{try{return tkStyleOf(x).role;}catch(e){return null;}};
if(typeof tkStyleSet==='function'){const _ss=tkStyleSet;tkStyleSet=function(x,hint){const base=_ss.apply(this,arguments);try{
 const s=tkStyleOf(x,hint),r=s.role;
 if(s.world==='三國'){
  if(/^(scholar|taoist|lady|tea|doctor|elder|merchant|courtier|performer|miko)$/.test(r))return 'sanguo_strategist';
  if(r==='soldier')return 'sanguo_archer';
  if(/^(ronin|pirate|ninja|exorcist)$/.test(r))return 'sanguo_swordsman';}
 else if(s.world==='戰國'&&r==='monk')return 'sengoku_sohei';
 }catch(e){}return base;};}
if(typeof tkBdKind==='function'){const _bk=tkBdKind;tkBdKind=function(e){const base=_bk.apply(this,arguments);try{
 if(e.hero){const h=tkLead(),c=(h&&h.def&&h.def.cls)||'劍士';if(c==='弓手')return 'sanguo_archer';return base;}
 if(e.mon)return base;const t=e.tag,w=e.w,n=String(e.n||'');
 if(/弓|射|箭/.test(n))return 'sanguo_archer';
 if(w==='三國'){if(['謀','符','仁','茶','巫','藥','商'].includes(t))return 'sanguo_strategist';if(['影','劍','海'].includes(t))return 'sanguo_swordsman';return base;}
 if((w==='戰國'||w==='燈守')&&(/僧|坊|法師/.test(n)||t==='巫'))return 'sengoku_sohei';
 }catch(err){}return base;};}
window.__TKAC=ACT_NEW;
}
