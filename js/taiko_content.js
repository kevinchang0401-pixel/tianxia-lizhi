// ===== v6.85 CMD-202 立志錄內容包（Gemini DATA_300：對白520／評定60／傳聞120／武道路人80）=====
// 讀 assets/data/tk/*.json，缺檔或格式錯誤時自動跳過，不影響原本內容。
{
const tkcLoad=n=>{try{const x=new XMLHttpRequest();x.open('GET','assets/data/tk/'+n+'.json?v=685',false);x.send();if(x.status!==200&&x.status!==0)return null;return JSON.parse(x.responseText);}catch(e){return null;}};
const TKC={};
// 1) 人際對白：每個 tag × 五個好感階段 8 句，接進閒談（沒有該 tag 時沿用原本分組）
try{const D=tkcLoad('tk_dialogue');if(D&&typeof D==='object'&&typeof TKREL_LINES!=='undefined'){const SN=['陌生','相識','知交','摯友','生死之交'];let n=0;
 for(const tag of Object.keys(D)){const sd=D[tag];if(!sd||typeof sd!=='object')continue;const base=TKREL_LINES[tag]||TKREL_LINES[TKREL_GRP[tag]]||[];const arr=[];
  SN.forEach((s,i)=>{const list=Array.isArray(sd[s])?sd[s].filter(x=>typeof x==='string'&&x):[];const orig=base[Math.min(i,base.length-1)];n+=list.length;
   Object.defineProperty(arr,i,{get(){return list.length&&(Math.random()<.85||!orig)?tkPick(list):orig;},enumerable:true,configurable:true});});
  TKREL_LINES[tag]=arr;}
 const _g=tkRelGrp;tkRelGrp=function(p){const t=p&&p.tag;return(t&&TKREL_LINES[t])?t:_g.apply(this,arguments);};TKC.dlg=n;}}catch(e){console.error('TKC dlg '+e.message);}
// 2) 主君評定命令 60 條：依主君所在世界混入每月三選一
try{const O=tkcLoad('tk_council_orders');if(Array.isArray(O)&&typeof TKCN_ORD!=='undefined'){
 const MP={劍術:['battle','tac_town'],槍術:['battle','tac_town'],弓術:['battle','tac_bamboo'],馬術:['battle','tac_mountain'],砲術:['battle','tac_coast'],拳法:['battle','dojo'],忍術:['map','ninja'],兵法:['map','tac_town'],算術:['field','dlg_village'],交涉:['scroll','dlg_hall'],禮法:['scroll','dlg_hall'],醫術:['field','dlg_temple'],築城:['wall','azuchi'],航海:['map','dlg_port'],茶道:['scroll','tearoom'],鍛冶:['wall','dlg_tent'],詩文:['scroll','dlg_hall'],除魔:['battle','tac_shrine']};
 const BASE=TKCN_ORD.slice(),EXT=O.filter(o=>o&&o.id&&o.name&&o.skill&&MP[o.skill]).map(o=>({k:o.id,n:o.name,sk:o.skill,an:MP[o.skill][0],bg:MP[o.skill][1],d:o.lord_line||'',rep:o.report_line||'',w:o.world}));
 const wOf=l=>{try{const f=tkCnFac(l)||{};const ld=f.land||f.reg;return ld==='cn'?'三國':ld==='jp'?'戰國':null;}catch(e){return null;}};
 const _of=tkCnOffers;tkCnOffers=function(){try{const w=wOf(tkCnLord());TKCN_ORD.length=0;BASE.forEach(x=>TKCN_ORD.push(x));EXT.filter(x=>!w||x.w===w||x.w==='燈守').forEach(x=>TKCN_ORD.push(x));}catch(e){}return _of.apply(this,arguments);};
 const _mk=tkCnMake;tkCnMake=function(T){const o=_mk.apply(this,arguments);try{if(T&&T.rep)o.rep=T.rep;}catch(e){}return o;};
 const _fn=tkCnFinish;tkCnFinish=function(o){const r=_fn.apply(this,arguments);try{if(o&&o.rep&&r&&Array.isArray(r.lines))r.lines.unshift('「'+o.rep+'」');}catch(e){}return r;};TKC.ord=EXT.length;}}catch(e){console.error('TKC ord '+e.message);}
// 3) 酒場傳聞 120 條：優先當地，其次同世界
try{const R=tkcLoad('tk_rumors');if(Array.isArray(R)&&typeof tktRumor==='function'){const RR=R.filter(r=>r&&r.text);const _tr=tktRumor;
 tktRumor=function(i){try{const k=tktK(i);if(Math.random()<.55){const loc=RR.filter(r=>r.at===k.n);const w=k.land==='cn'?'三國':'戰國';const pool=loc.length&&Math.random()<.7?loc:RR.filter(r=>r.world===w||r.world==='燈守');if(pool.length)return tkPick(pool).text;}}catch(e){}return _tr.apply(this,arguments);};TKC.rum=RR.length;}}catch(e){console.error('TKC rum '+e.message);}
// 4) 武道大會路人 80 位：併入各區參賽者池
try{const B=tkcLoad('tk_budo_ronin');if(Array.isArray(B)&&typeof TKBD_GEN!=='undefined'){
 const ART={武:'unit_spearman',霸:'unit_cavalry',劍:'unit_spearman',影:'unit_ninja',謀:'unit_archer',海:'unit_archer',仁:'unit_monk',商:'unit_spearman',茶:'unit_monk',匠:'unit_spearman',巫:'unit_monk',藥:'unit_monk',符:'unit_monk'};let n=0;
 for(const b of B){if(!b||!b.name||!b.tag)continue;const e={n:b.name,art:ART[b.tag]||'unit_spearman',w:b.world==='三國'?'三國':'戰國',tag:b.tag,line:b.line||'',lose:b.lose||''};(b.world==='三國'?TKBD_GEN.cn:TKBD_GEN.jp).push(e);n++;}TKC.ronin=n;}}catch(e){console.error('TKC ronin '+e.message);}
window.__TKC=TKC;
}
