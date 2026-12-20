// ===== v6.96 kevin 12/20：取消生活／修行卡牌迷你遊戲 =====
// 茶道、鍛冶、醫術、鑑定、書畫、修行 不再玩 3 回合卡牌；成果直接由主角相關屬性（影響最大）＋隨機運氣決定。
// 交涉、內政卡牌照舊。沿用原本 cFinish 的獎勵規則。
const TK_NM_STAT={茶道:['mag'],鍛冶:['atk','def'],醫術:['mag'],鑑定:['mag'],書畫:['mag'],修行:['atk','def','spd']};
const TK_NM_SN={atk:'武力',def:'守備',mag:'智略',spd:'身法'};
const _tkNmCardStart=cardStart;
cardStart=function(mode,opt){
 if(mode!=='life')return _tkNmCardStart.apply(this,arguments);
 try{opt=opt||{};const sub=opt.sub||'修行',k=CSUB_G[sub];if(!k)return _tkNmCardStart.apply(this,arguments);
  const h=tkLead();let st={};try{st=h?heroStats(h)||{}:{};}catch(e){}
  const ks=TK_NM_STAT[sub]||['mag'],avg=((st.atk||1)+(st.def||1)+(st.mag||1)+(st.spd||1))/4,rel=ks.reduce((a,x)=>a+(st[x]||0),0)/ks.length;
  const apt=Math.max(.5,Math.min(2,rel/avg)),luck=.7+Math.random()*.6;
  const g=Math.max(5,Math.min(100,Math.round(62*apt*luck)));
  const S={mode:'life',sub,g:{[k]:g}};cFinish(S,true);
  toast(`${S.over.msg}（資質 ×${apt.toFixed(2)}：${ks.map(x=>TK_NM_SN[x]).join('、')}；運氣 ×${luck.toFixed(2)}）`,3600);
 }catch(e){console.error('TKNM '+e.message);return _tkNmCardStart.apply(this,arguments);}
};
