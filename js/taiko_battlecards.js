// ===== 立志錄：戰法卡實戰（taiko_battlecards）=====
// 讓持有的「戰法」技能卡（assets/data/skillcards.json，持有資料 G.cards[id]=等級）可以在戰鬥中使用。
// 不改既有檔案，只包裝全域函式：startBattle 後抽手牌（懶初始化）、battleUpdate／battleDraw（格子戰 HUD 按鈕、手牌、切入演出）、
// mainOptions／drawBattleHUD／heroAct（經典指令戰的「戰法」指令）、drawList（卡冊說明文字）。
// 規則：每場戰鬥從持有的戰法卡中抽 5 張（不足就全部）；每張每場限用一次；消耗技力 = 卡片費用 ×4；
//       大部分卡會結束該角色的行動，「移動／抽卡」類為不耗行動。格子戰 T 取自 B.tac（battle_personal 區塊內變數）。
//
// ---- 戰法卡 → 實際效果對照表 ----
// k：hit 傷害（pow = 卡片數值 v/100 × mul）／pct 依最大體力比例傷害（v×2%，頭目減半）／debuff 敵方狀態／buff 我方狀態／
//    heal 回復（最大體力 v×hm %）／assist 指定隊友追擊／draw 抽卡／move 恢復移動並加速
// tg：one 單體敵（射程取卡片 range）／line 直線／area 3×3／around 自身周圍 8 格／near3 3 格內全敵／allEn 全敵／
//     self 自身／ally 3 格內友軍一人／allies 全友軍／near 自身與周圍 2 格內友軍
// 其他：mag 計略（以智略計算）／burn 灼燒機率／stun 定身機率／brk 破防／weak 攻擊↓／st 我方狀態 atk/def/spd／t 回合數／gauge 奧義量表
const TKBC_MAP={
 B001:{k:'buff',tg:'self',st:'def',t:2,guard:1},                 // 槍林：反擊架勢 → 自身防禦↑＋格擋
 B002:{k:'hit',tg:'line'},                                       // 貫陣突：直線 2 格各受傷害
 B003:{k:'hit',tg:'one',weak:1},                                 // 長柄掃：單體＋士氣↓（攻擊↓）
 B004:{k:'buff',tg:'self',st:'def',t:3,stay:1},                  // 槍壁不動：防禦↑3 回合，本回合不能再移動
 B005:{k:'buff',tg:'near',st:'def',t:1},                         // 盾陣：自身與周圍友軍防禦↑
 B006:{k:'hit',tg:'one',mul:.8},                                 // 斬馬步：妖怪非騎兵 → 威力 ×0.8
 B007:{k:'hit',tg:'one',mul:.7,brk:1},                           // 破門斧：攻城斧 → 破防
 B008:{k:'hit',tg:'one'},                                        // 齊放：3 格內單隊
 B009:{k:'hit',tg:'area'},                                       // 拋射：3×3
 B010:{k:'hit',tg:'one',burn:1,fire:1},                          // 火矢：點火
 B011:{k:'hit',tg:'one',stun:.1,crit:.1},                        // 狙將：10% 主將負傷 → 定身
 B012:{k:'hit',tg:'one'},                                        // 衝鋒
 B013:{k:'move',tg:'self'},                                      // 迂迴：移動＋
 B014:{k:'hit',tg:'line'},                                       // 鐵騎踏陣：直線 3 格
 B015:{k:'hit',tg:'one',st:'spd',t:2},                           // 騎射：傷害＋自身速度↑
 B016:{k:'hit',tg:'one',hits:2,mul:.6},                          // 輪替射擊：本擊＋追射
 B017:{k:'hit',tg:'one',hits:2},                                 // 連珠弩：連射 2 次
 B018:{k:'hit',tg:'area',brk:1},                                 // 大筒：3×3＋破防
 B019:{k:'hit',tg:'one',mul:.85,water:1},                        // 接舷：目標在水域時全威力
 B020:{k:'hit',tg:'one',burn:1,fire:1},                          // 焙烙火：著火
 B021:{k:'move',tg:'self'},                                      // 順流：移動＋
 B022:{k:'hit',tg:'one',mul:.6,brk:1},                           // 衝車：攻城 → 破防
 B023:{k:'hit',tg:'area'},                                       // 投石：3×3
 B024:{k:'buff',tg:'ally',st:'atk',t:2,gauge:1},                 // 鎮魂經：友軍攻擊↑＋奧義量表 +v
 B025:{k:'hit',tg:'one',demon:1,burn:.3,mag:1,fire:1},           // 符火：對妖怪全威力（一般 ×0.4）
 B026:{k:'buff',tg:'near',st:'def',t:2},                         // 結界燈：周圍友軍防禦↑
 B027:{k:'buff',tg:'self',st:'def',t:2,guard:1},                 // 潛伏：隱身 → 防禦↑＋格擋
 B028:{k:'hit',tg:'one'},                                        // 背刺
 B029:{k:'debuff',tg:'one',weak:1,stun:.3},                      // 流言：攻擊↓＋30% 定身
 B030:{k:'debuff',tg:'area',weak:1},                             // 煙玉：3×3 攻擊↓
 B031:{k:'pct',tg:'area',burn:1,fire:1},                         // 火計：範圍損兵＋灼燒
 B032:{k:'debuff',tg:'one',brk:1},                               // 油壺：破防，下一張「火」卡連攜
 B033:{k:'hit',tg:'one',forest:1},                               // 伏兵：自身在森林時全威力（否則 ×0.7）
 B034:{k:'pct',tg:'line'},                                       // 落石：直線損兵
 B035:{k:'pct',tg:'area',stun:.5},                               // 決堤：3×3 損兵＋足止
 B036:{k:'debuff',tg:'one',stun:1},                              // 擾陣：混亂 → 定身
 B037:{k:'debuff',tg:'area',weak:1},                             // 離間：相鄰敵軍攻擊↓
 B038:{k:'debuff',tg:'one',stun:.5,weak:1},                      // 偽報：行動點−1 → 定身 50%＋攻擊↓
 B039:{k:'debuff',tg:'allEn',stunV:1},                           // 虛城門：全敵 v% 機率不敢接近 → 定身
 B040:{k:'buff',tg:'allies',st:'def',t:1},                       // 觀天：起霧 → 全友軍防禦↑
 B041:{k:'buff',tg:'ally',st:'atk',t:2,gauge:1},                 // 鼓舞：友軍攻擊↑＋奧義量表 +v
 B042:{k:'buff',tg:'allies',st:'atk',t:2},                       // 全軍令：全友軍攻擊↑
 B043:{k:'heal',tg:'self',hm:2.5},                               // 整隊：回復 v×2.5%
 B044:{k:'heal',tg:'allies',hm:1.5},                             // 援軍到：全友軍回復 v×1.5%
 B045:{k:'assist',tg:'ally'},                                    // 連攜：指定友軍立刻追擊（威力 v%）
 B046:{k:'draw',tg:'self'},                                      // 兵糧調度：抽卡
 B047:{k:'draw',tg:'self'},                                      // 謀定：抽卡
 B048:{k:'move',tg:'self',gauge:10},                             // 急進：行動點+1 → 恢復移動＋奧義量表
 B049:{k:'buff',tg:'self',st:'def',t:1,guard:1},                 // 堅守
 B050:{k:'buff',tg:'self',st:'def',t:2,high:1},                  // 據城：站在高台時多 1 回合
 B051:{k:'hit',tg:'one',duel:1,weak:1},                          // 單挑：威力 1+v/100，敗方士氣↓
 B052:{k:'hit',tg:'around'},                                     // 萬夫莫當：周圍 8 格
 B053:{k:'debuff',tg:'allEn',weak:1},                            // 算無遺策：全敵攻擊↓
 B054:{k:'debuff',tg:'near3',weak:1},                            // 威名遠播：3 格內全敵攻擊↓
 B055:{k:'hit',tg:'area',demon:1,mag:1,fire:1},                  // 燈火照魔：範圍，對妖怪全威力
 B056:{k:'debuff',tg:'one',stun:1,seal:1},                       // 封魔印：必定封印（頭目也有效）
};
const TKBC={open:null,pend:null,cut:null,hand:5};
const TKBC_RNG={self:1,adj:1,r2:2,r3:3,r4:4,r5:5,line2:2,line3:3,x3:3,ally1:3,around:1,r3enemy:3,allyAll:9};
const TKBC_GLYPH={攻擊:'攻',防禦:'守',移動:'疾',計略:'謀',妨害:'擾',輔助:'援',武將:'將'};
function tkbcErr(w,e){try{console.error('TKBC '+w+' '+(e&&e.message));}catch(_){}}
function tkbcCard(id){return (typeof CARDS!=='undefined'&&CARDS.by&&CARDS.by[id])||null;}
function tkbcLv(id){try{return Math.max(1,Math.min(3,(G.cards&&G.cards[id])||1));}catch(e){return 1;}}
function tkbcV(c,lv){const L=c.levels[Math.min(lv,c.levels.length)-1]||c.levels[0];return +L.v||0;}
function tkbcSp(c){return Math.max(0,(c.cost||0)*4);}
function tkbcOwned(){try{if(typeof cardInit==='function')cardInit();}catch(e){}const g=G.cards||{};return Object.keys(g).filter(k=>{const c=tkbcCard(k);return c&&c.type==='戰法'&&TKBC_MAP[k]&&g[k]>0;});}
// 本場戰鬥的手牌（存在 B 上，不進存檔）
function tkbcState(){if(typeof B==='undefined'||!B)return null;if(!B.tkc){const own=tkbcOwned().sort(()=>Math.random()-.5);B.tkc={hand:own.slice(0,TKBC.hand),pool:own.slice(TKBC.hand),used:{},last:null};}return B.tkc;}
function tkbcFree(m){return m.k==='draw'||m.k==='move';}
// 具體效果說明（依等級）
function tkbcDesc(id,lv){const c=tkbcCard(id),m=TKBC_MAP[id];if(!c||!m)return '';const v=tkbcV(c,lv);
 const tgN={one:'單體',line:'直線',area:'3×3 範圍',around:'周圍 8 格',near3:'3 格內全敵',allEn:'全體敵人',self:'自身',ally:'友軍一人',allies:'全體友軍',near:'周圍友軍'}[m.tg]||'';
 const sx=[];if(m.burn)sx.push(m.burn>=1?'灼燒':'灼燒'+Math.round(m.burn*100)+'%');if(m.stun)sx.push(m.stun>=1?'定身':'定身'+Math.round(m.stun*100)+'%');if(m.stunV)sx.push('定身'+v+'%');if(m.brk)sx.push('破防');if(m.weak)sx.push('攻擊↓');
 const SL={atk:'攻擊↑',def:'防禦↑',spd:'速度↑'};
 if(m.k==='hit'){const pow=tkbcPow(id,lv,null,null);return `${tgN}　${m.mag?'計略':'攻擊'}×${Math.round(pow*100)}%${m.hits>1?' ×'+m.hits+'段':''}${sx.length?'　'+sx.join('・'):''}${m.st?'　'+SL[m.st]:''}${m.demon?'（對妖怪）':''}`;}
 if(m.k==='pct')return `${tgN}　損傷最大體力 ${v*2}%${sx.length?'　'+sx.join('・'):''}`;
 if(m.k==='debuff')return `${tgN}　${sx.join('・')}${m.weak?' 2回合':''}`;
 if(m.k==='buff')return `${tgN}　${SL[m.st]} ${m.t+(lv>=3?1:0)}回合${m.guard?'＋格擋':''}${m.gauge?'　奧義+'+v:''}`;
 if(m.k==='heal')return `${tgN}　回復體力 ${Math.round(v*m.hm)}%`;
 if(m.k==='assist')return `友軍立刻追擊　威力 ${v}%`;
 if(m.k==='draw')return `再抽 ${v} 張戰法卡`;
 if(m.k==='move')return `恢復移動、速度↑${m.gauge?'　奧義+'+m.gauge:''}`;
 return '';}
function tkbcPow(id,lv,h,tgtE){const c=tkbcCard(id),m=TKBC_MAP[id],v=tkbcV(c,lv);let p=m.duel?1+v/100:v/100*(m.mul||1);return p;}

// ---------- 效果執行（格子戰／經典戰共用）----------
function tkbcPop(x,y,s,col,size){try{popup(x,y,s,col,size||24);}catch(e){}}
function tkbcLog(s){try{const T=B&&B.tac;if(T&&T.log){T.log.push(s);if(T.log.length>40)T.log.shift();}else if(typeof msg==='function')msg(s,1.2);}catch(e){}}
async function tkbcApply(h,id,lv,en,al,env){const c=tkbcCard(id),m=TKBC_MAP[id],v=tkbcV(c,lv),S=tkbcState();env=env||{};
 let comboMul=1;if(c.combo&&S&&S.last){const L=tkbcCard(S.last);if(S.last===c.combo.after||(L&&(L.tags||[]).includes(c.combo.after))){comboMul=1.3;tkbcPop(h.x,h.y-170,'連攜！','#ffe080',30);}}
 const el=m.fire?'火':null,col=m.fire?'#ff7a3a':m.mag?'#b890ff':'#ffe0a0';const tl=m.t?m.t+(lv>=3?1:0):2;
 const live=en.filter(e=>e&&e.hp>0);
 if(m.k==='hit'){let base=tkbcPow(id,lv)*comboMul;h.pose=m.mag?'cast':'atk';SFX&&(m.mag?SFX.magic():SFX.slash());
  for(const e of live){if(m.fire)fxPillar(e.x,e.y+10,col);else if(m.mag)fxRing(e.x,e.y-40,col,90);else fxSlash(e.x,e.y-50,col,1.3,-.6);}
  await sleep(220);
  for(let k=0;k<(m.hits||1);k++)for(const e of live){if(e.hp<=0)continue;let p=base;if(m.demon&&!e.demon)p*=.4;if(m.water&&env.water&&env.water(e))p/=m.mul;if(m.forest&&!(env.forest&&env.forest()))p*=.7;
   await dealToEnemy(h,e,p,el,!!m.mag,m.crit||0,col,{burn:m.burn,stun:m.stun,brk:m.brk,weak:m.weak});if((m.hits||1)>1)await sleep(110);}
  if(m.st){h.status[m.st]=Math.max(h.status[m.st]||0,tl);tkbcPop(h.x,h.y-120,BUFF_LBL[m.st][0],BUFF_LBL[m.st][1]);}
  h.pose='idle';}
 else if(m.k==='pct'){SFX.boom();G.shake=.25;for(const e of live){if(m.fire)fxPillar(e.x,e.y+10,col);else fxRock(e.x,e.y);}await sleep(300);
  for(const e of live){const d=Math.max(1,Math.round(e.mhp*v*2/100*(e.boss?.5:1)*comboMul));e.hp=Math.max(0,e.hp-d);e.flash=.25;tkbcPop(e.x,e.y-110*(e.size||1),d,'#ffb060',36);burst(e.x,e.y-40,'#ff9040',14);
   if(e.hp>0){if(m.burn){e.status.burn=3;tkbcPop(e.x,e.y-30,'灼燒','#ff8a4a',22);}if(m.stun&&Math.random()<m.stun*(e.boss?.4:1)){e.status.stun=1;tkbcPop(e.x,e.y+10,'定身','#ffe060',22);}}
   if(e.hp<=0)await killEnemy(e);}}
 else if(m.k==='debuff'){SFX.magic();for(const e of live){fxRing(e.x,e.y-40,'#c8a0ff',80);}await sleep(260);
  for(const e of live){if(m.weak){e.status.weak=2+(lv>=3?1:0);tkbcPop(e.x,e.y-150*(e.size||1),'攻擊↓','#c8a0ff',22);}if(m.brk){e.status.brk=3;tkbcPop(e.x,e.y-125*(e.size||1),'破防','#ff6060',22);}
   const sc=m.stunV?v/100:m.stun;if(sc){const ch=m.seal?1:sc*(e.boss?.4:1);if(Math.random()<ch){e.status.stun=Math.max(e.status.stun||0,m.seal?Math.max(1,v):1);tkbcPop(e.x,e.y+10,m.seal?'封印':'定身','#ffe060',24);}else tkbcPop(e.x,e.y+10,'抵抗','#9ab0c8',20);}}}
 else if(m.k==='buff'){SFX.magic();let t=tl;if(m.high&&env.high&&env.high())t++;for(const a of al){if(!a||a.hp<=0)continue;a.status[m.st]=Math.max(a.status[m.st]||0,t);if(m.guard)a.status.guard=1;fxRing(a.x,a.y-50,BUFF_LBL[m.st][2],70);
   tkbcPop(a.x,a.y-120,BUFF_LBL[m.st][0]+(m.guard?' 格擋':''),BUFF_LBL[m.st][1]);if(m.gauge){a.gauge=Math.min(100,(a.gauge||0)+v);tkbcPop(a.x,a.y-150,'奧義+'+v,'#ffe080',22);}}await sleep(300);}
 else if(m.k==='heal'){for(const a of al){if(!a||a.hp<=0)continue;healHero(a,Math.max(1,Math.round(heroStats(a).hp*v*m.hm/100)));fxPillar(a.x,a.y,'#9affb0');}await sleep(320);}
 else if(m.k==='assist'){const a=al[0];if(a&&a.hp>0&&live.length){const e=env.near?env.near(a):live[0];if(e){a.pose='atk';fxSpeed(e.x,e.y-50);SFX.slash();fxSlash(e.x,e.y-50,'#ffe080',1.2,-.4);await dealToEnemy(a,e,v/100*comboMul,wElem(a),false,0,'#ffe080',{});a.pose='idle';}}await sleep(200);}
 else if(m.k==='draw'){let n=0;while(n<v&&S.pool.length){S.hand.push(S.pool.shift());n++;}tkbcPop(h.x,h.y-140,n?`抽 ${n} 張`:'牌庫已空','#8ac8ff',26);SFX.ok();await sleep(250);}
 else if(m.k==='move'){h.status.spd=Math.max(h.status.spd||0,2);tkbcPop(h.x,h.y-120,'速度↑','#9affc0');if(m.gauge){h.gauge=Math.min(100,(h.gauge||0)+m.gauge);tkbcPop(h.x,h.y-150,'奧義+'+m.gauge,'#ffe080',22);}SFX.ok();await sleep(250);}
 if(S)S.last=id;}

// ---------- 切入演出（墨筆帶＋大字，0.8 秒）----------
function tkbcCutStart(h,id,lv){TKBC.cut={st:performance.now(),dur:800/((G&&G.bspd)||1),h,id,name:tkbcCard(id).name,line:tkbcDesc(id,lv),seed:Math.random()*1000};try{SFX.cut();}catch(e){}}
function tkbcCutDraw(){const c=TKBC.cut;if(!c)return;const k=(performance.now()-c.st)/c.dur;if(k>=1){TKBC.cut=null;return;}
 const a=k<.12?k/.12:k>.82?Math.max(0,(1-k)/.18):1,cy=H*.44,bh=176,sw=Math.min(1,k/.16);
 ctx.save();ctx.globalAlpha=a*.45;ctx.fillStyle='#05020a';ctx.fillRect(0,0,W,H);ctx.globalAlpha=a;
 // 墨筆帶：上下邊緣不規則
 const rnd2=i=>{const s=Math.sin((i+1)*12.9898+c.seed)*43758.5453;return s-Math.floor(s);};
 ctx.save();ctx.beginPath();ctx.rect(0,0,W*sw,H);ctx.clip();
 ctx.beginPath();ctx.moveTo(-10,cy-bh/2);for(let i=0;i<=32;i++){const x=i*W/32;ctx.lineTo(x,cy-bh/2+(rnd2(i)-.5)*26+(i%5===0?-10:0));}
 for(let i=32;i>=0;i--){const x=i*W/32;ctx.lineTo(x,cy+bh/2+(rnd2(i+50)-.5)*26+(i%7===0?12:0));}ctx.closePath();
 const g=ctx.createLinearGradient(0,cy-bh/2,0,cy+bh/2);g.addColorStop(0,'rgba(18,8,14,.96)');g.addColorStop(.5,'rgba(10,4,10,.98)');g.addColorStop(1,'rgba(22,8,12,.96)');ctx.fillStyle=g;ctx.fill();
 // 角色立繪（左側淡入）
 try{const ak=c.h&&typeof heroArtKey==='function'?heroArtKey(c.h):null,im=ak&&artImg(ak);if(im){ctx.save();ctx.beginPath();ctx.rect(0,cy-bh/2+6,W,bh-12);ctx.clip();ctx.globalAlpha=a*.55;const ph=bh*2.1,pw=ph*im.naturalWidth/im.naturalHeight;const px=90-pw/2+(1-Math.min(1,k/.25))*-120;ctx.drawImage(im,px,cy-bh*.62,pw,ph);ctx.globalAlpha=a;const fg=ctx.createLinearGradient(px+pw-90,0,px+pw+2,0);fg.addColorStop(0,'rgba(10,4,10,0)');fg.addColorStop(1,'rgba(10,4,10,1)');ctx.fillStyle=fg;ctx.fillRect(px+pw-90,cy-bh/2,94,bh);ctx.restore();}}catch(e){}
 // 飛白筆觸
 ctx.strokeStyle='rgba(200,50,60,.85)';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,cy-bh/2+8);ctx.lineTo(W,cy-bh/2+2);ctx.stroke();ctx.beginPath();ctx.moveTo(0,cy+bh/2-4);ctx.lineTo(W,cy+bh/2-10);ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.06)';for(let i=0;i<22;i++){ctx.lineWidth=1+rnd2(i+90)*3;const y=cy-bh/2+14+rnd2(i+20)*(bh-28),x0=((rnd2(i+30)*W)+k*900)%W;ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x0+120+rnd2(i)*220,y-2);ctx.stroke();}
 // 墨點
 ctx.fillStyle='rgba(10,4,10,.9)';for(let i=0;i<10;i++){ell(ctx,rnd2(i+70)*W,cy+(rnd2(i+80)>.5?1:-1)*(bh/2+8+rnd2(i+60)*18),3+rnd2(i+40)*9,3+rnd2(i+41)*7);ctx.fill();}
 ctx.restore();
 // 大字
 const sc=1+Math.max(0,.22-k)*1.4,nx=W/2+70+(1-Math.min(1,k/.2))*160;ctx.save();ctx.translate(nx,cy-12);ctx.scale(sc,sc);
 otxt(c.name,0,0,92,'#fff3d0','#120a14',12,'center',SERIF);ctx.restore();
 // 朱印
 ctx.save();ctx.translate(nx-Math.min(330,c.name.length*50+70),cy-30);ctx.rotate(-.12);rr(ctx,-34,-34,68,68,8);ctx.fillStyle='rgba(200,40,46,.92)';ctx.fill();ctx.strokeStyle='#ffd8c0';ctx.lineWidth=2;ctx.stroke();
 txt('戰',0,-14,24,'#fff3e0','center',900,SERIF);txt('法',0,15,24,'#fff3e0','center',900,SERIF);ctx.restore();
 // 效果數值
 txt(c.line,nx,cy+56,21,'#f0b44c','center',800);
 ctx.restore();}

// ---------- 卡面 ----------
function tkbcDrawCard(id,x,y,w,h,st){const c=tkbcCard(id);if(!c)return;const lv=tkbcLv(id),m=TKBC_MAP[id],rc=(typeof CRAR!=='undefined'&&CRAR[c.rarity])||'#b8b8b8';
 ctx.save();if(st.sel){ctx.shadowColor='rgba(255,210,110,.8)';ctx.shadowBlur=24;}else{ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=14;}
 rr(ctx,x,y,w,h,14);const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#5a2a26');g.addColorStop(.45,'#2a1418');g.addColorStop(1,'#140a10');ctx.fillStyle=g;ctx.fill();ctx.restore();
 ctx.save();rr(ctx,x,y,w,h,14);ctx.clip();
 // 大字紋（類別）
 ctx.globalAlpha=.1;txt(TKBC_GLYPH[c.sub]||'戰',x+w/2,y+h*.52,Math.min(150,w*.75),'#ffe0b0','center',900,SERIF);ctx.globalAlpha=1;
 // 頂端色帶
 const tg=ctx.createLinearGradient(x,0,x+w,0);tg.addColorStop(0,'rgba(200,50,60,.0)');tg.addColorStop(.5,'rgba(200,50,60,.55)');tg.addColorStop(1,'rgba(200,50,60,0)');ctx.fillStyle=tg;ctx.fillRect(x,y+86,w,3);
 ctx.restore();
 rr(ctx,x,y,w,h,14);ctx.lineWidth=3;ctx.strokeStyle=rc;ctx.stroke();rr(ctx,x+6,y+6,w-12,h-12,10);ctx.lineWidth=1;ctx.strokeStyle='rgba(240,180,76,.35)';ctx.stroke();
 // 技力球
 const sp=tkbcSp(c);ctx.beginPath();ctx.arc(x+28,y+28,19,0,7);ctx.fillStyle='#1d3a6a';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#8ac8ff';ctx.stroke();txt(String(sp),x+28,y+27,19,'#eaf4ff','center',900);txt('技力',x+28,y+56,12,'#8ac8ff','center');
 // 稀有度
 ctx.font=`900 14px ${FONT}`;const rw=ctx.measureText(c.rarity).width+16;rr(ctx,x+w-rw-12,y+14,rw,24,12);ctx.fillStyle='rgba(0,0,0,.5)';ctx.fill();ctx.strokeStyle=rc;ctx.lineWidth=1.5;ctx.stroke();txt(c.rarity,x+w-rw/2-12,y+27,14,rc,'center',900);
 // 名稱
 let fs=Math.min(30,w*.15);ctx.font=`900 ${fs}px ${SERIF}`;while(fs>16&&ctx.measureText(c.name).width>w-84){fs--;ctx.font=`900 ${fs}px ${SERIF}`;}otxt(c.name,x+w/2+12,y+46,fs,'#fff3d0','#1a0a10',5,'center',SERIF);
 txt(`${c.sub}・Lv${lv}${c.troops&&c.troops.length?'・'+c.troops.join('/'):''}`,x+w/2+12,y+74,13,'#f0c878','center');
 // 具體效果
 const fe=w<180?14:15,yE=tkWrap(tkbcDesc(id,lv),x+12,y+106,w-24,fe,'#ffe7b0',1.35);
 // 原文（排在效果下方，超出卡面就裁掉）
 const yD=Math.max(yE+2,y+h*.5);ctx.fillStyle='rgba(240,180,76,.25)';ctx.fillRect(x+14,yD-8,w-28,1);
 const L=c.levels[Math.min(lv,c.levels.length)-1]||c.levels[0];ctx.save();ctx.beginPath();ctx.rect(x+6,yD-2,w-12,y+h-36-(yD-2));ctx.clip();tkWrap(L.text,x+12,yD+6,w-24,12,'#bfae98',1.35);ctx.restore();
 if(st.used||st.dis){ctx.fillStyle='rgba(8,4,12,.55)';rr(ctx,x,y,w,h,14);ctx.fill();}
 // 底部
 txt(st.why||(tkbcFree(m)?'不消耗行動':'使用後結束行動'),x+w/2,y+h-18,13,st.why?'#ff9a8a':tkbcFree(m)?'#9affc0':'#c8b8a0','center',800);
 if(st.used){ctx.save();ctx.translate(x+w/2,y+h/2);ctx.rotate(-.2);ctx.strokeStyle='#d8323c';ctx.lineWidth=4;rr(ctx,-56,-28,112,56,8);ctx.stroke();otxt('已用',0,1,32,'#e8302a','#fff3e0',4,'center',SERIF);ctx.restore();}}

// ---------- 手牌畫面（兩種戰鬥共用）----------
function tkbcHero(){try{if(TKBC.open&&TKBC.open.mode==='grid'){const T=B.tac;return T&&T.cur&&T.cur.ref;}return G.party[B.actor];}catch(e){return null;}}
function tkbcReserved(id){try{return !(B&&B.tac)&&B.cmds&&B.cmds.some(c=>c&&c.kind==='tkcard'&&c.id===id);}catch(e){return false;}}
function tkbcStatus(id){const S=tkbcState(),c=tkbcCard(id),m=TKBC_MAP[id],h=tkbcHero();const st={};
 if(!S||!c||!m)return {dis:1,why:'—'};if(S.used[id]){st.used=1;st.dis=1;st.why='本場已使用';return st;}
 if(tkbcReserved(id)){st.dis=1;st.why='其他隊友已指定';return st;}
 if(h&&h.sp<tkbcSp(c)){st.dis=1;st.why='技力不足';return st;}
 if(m.k==='draw'&&!S.pool.length){st.dis=1;st.why='沒有可抽的卡';return st;}
 if(TKBC.open&&TKBC.open.mode==='grid'){try{const T=B.tac,u=T.cur;const tg=tkbcGridTargets(u,id);if(!tg){st.dis=1;st.why=m.tg==='ally'?'範圍內沒有友軍':'射程內沒有敵人';}}catch(e){}}
 return st;}
function tkbcOpen(mode){try{const S=tkbcState();if(!S||!S.hand.length){toast('尚無戰法卡');SFX.no();return;}TKBC.open={mode,sel:0,B};TKBC.pend=null;
  if(mode==='grid'){const T=B.tac;T.sub='tkhand';T.hl=new Map();}SFX.ok();}catch(e){tkbcErr('open',e);}}
function tkbcClose(){try{if(TKBC.open&&TKBC.open.mode==='grid'&&B&&B.tac){B.tac.sub='main';B.tac.mode='menu';}}catch(e){}TKBC.open=null;}
function tkbcHandDraw(){const o=TKBC.open,S=tkbcState();if(!o||!S)return;const h=tkbcHero();
 ctx.fillStyle='rgba(6,3,10,.78)';ctx.fillRect(0,0,W,H);zone('tkbcblock',0,0,W,H,()=>{});
 otxt('戰　法',W/2,92,44,'#ffe7b0','#1a0a10',7,'center',SERIF);
 txt(`${h?h.name+'　技力 '+h.sp+'／'+heroStats(h).sp+'　':''}每張每場限用一次　剩 ${S.hand.filter(id=>!S.used[id]).length} 張`,W/2,138,18,'#f0c878','center');
 const n=S.hand.length,gap=14,cw=Math.min(206,(W-80-(n-1)*gap)/n),ch=Math.round(cw*1.45),x0=(W-(n*cw+(n-1)*gap))/2,y0=176;
 o.sel=Math.max(0,Math.min(n-1,o.sel||0));
 S.hand.forEach((id,i)=>{const st=tkbcStatus(id);st.sel=i===o.sel&&!G.usingTouch;const x=x0+i*(cw+gap),y=y0-(st.sel?10:0);tkbcDrawCard(id,x,y,cw,ch,st);
  zone('tkbcc'+i,x,y,cw,ch,()=>{o.sel=i;tkbcPick(id);});});
 button('tkbcclose',W/2-100,y0+ch+26,200,50,'收起',()=>{tkbcClose();SFX.sel();},{size:21});}
function tkbcPick(id){try{const st=tkbcStatus(id);if(st.dis){SFX.no();toast(st.why||'無法使用');return;}const o=TKBC.open;if(!o)return;
  if(o.mode==='grid')tkbcGridPick(id);else tkbcClassicPick(id);}catch(e){tkbcErr('pick',e);}}

// ---------- 格子戰 ----------
function tkbcGridGeo(T){const TC=T.ter[0].length,TR=T.ter.length;const alive=u=>u.ref.hp>0;const man=(a,b)=>Math.abs(a.c-b.c)+Math.abs(a.r-b.r);
 return {TC,TR,alive,man,foes:u=>T.u.filter(x=>x.side!==u.side&&alive(x)),friends:u=>T.u.filter(x=>x.side===u.side&&alive(x)),at:(c,r)=>T.u.find(x=>alive(x)&&x.c===c&&x.r===r)};}
// 回傳 {cells:Map|null（需點選）, en:[], al:[]} 或 null（無目標）
function tkbcGridTargets(u,id){const T=B.tac,m=TKBC_MAP[id],c=tkbcCard(id),g=tkbcGridGeo(T),R=TKBC_RNG[c.range]||1;const F=g.foes(u),A=g.friends(u);
 const tg=m.tg;
 if(tg==='self')return {en:[],al:[u]};
 if(tg==='allies')return {en:[],al:A};
 if(tg==='near')return {en:[],al:A.filter(x=>g.man(u,x)<=2)};
 if(tg==='allEn')return F.length?{en:F,al:[]}:null;
 if(tg==='near3'){const e=F.filter(x=>g.man(u,x)<=3);return e.length?{en:e,al:[]}:null;}
 if(tg==='around'){const e=F.filter(x=>Math.max(Math.abs(x.c-u.c),Math.abs(x.r-u.r))<=1);return e.length?{en:e,al:[]}:null;}
 const cells=new Map();
 if(tg==='one'){for(const x of F)if(g.man(u,x)<=R)cells.set(x.r*g.TC+x.c,'e');}
 else if(tg==='ally'){for(const x of A)if(g.man(u,x)<=R&&(m.k!=='assist'||x!==u))cells.set(x.r*g.TC+x.c,'a');}
 else if(tg==='line'){for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){const cs=[];let hit=false;for(let i=1;i<=R;i++){const cc=u.c+dc*i,r=u.r+dr*i;if(cc<0||r<0||cc>=g.TC||r>=g.TR||T.ter[r][cc]==='x')break;cs.push(r*g.TC+cc);if(F.some(x=>x.c===cc&&x.r===r))hit=true;}if(hit)for(const k of cs)cells.set(k,'e');}}
 else if(tg==='area'){for(let r=0;r<g.TR;r++)for(let cc=0;cc<g.TC;cc++){if(Math.abs(cc-u.c)+Math.abs(r-u.r)>R)continue;if(F.some(x=>Math.abs(x.c-cc)<=1&&Math.abs(x.r-r)<=1))cells.set(r*g.TC+cc,'e');}}
 return cells.size?{cells,en:[],al:[]}:null;}
function tkbcGridResolve(u,id,cc,r){const T=B.tac,m=TKBC_MAP[id],g=tkbcGridGeo(T),F=g.foes(u),A=g.friends(u),c=tkbcCard(id),R=TKBC_RNG[c.range]||1;
 if(m.tg==='one'){const x=F.find(x=>x.c===cc&&x.r===r);return {en:x?[x]:[],al:[]};}
 if(m.tg==='ally'){const x=A.find(x=>x.c===cc&&x.r===r);return {en:F,al:x?[x]:[]};}
 if(m.tg==='area')return {en:F.filter(x=>Math.abs(x.c-cc)<=1&&Math.abs(x.r-r)<=1),al:[]};
 if(m.tg==='line'){const dc=Math.sign(cc-u.c),dr=Math.sign(r-u.r);return {en:F.filter(x=>{for(let i=1;i<=R;i++)if(x.c===u.c+dc*i&&x.r===u.r+dr*i)return true;return false;}),al:[]};}
 return {en:[],al:[]};}
function tkbcGridPick(id){const T=B.tac,u=T.cur;if(!u||u.side!=='p'||!T.turnRes||T.busy)return;const tg=tkbcGridTargets(u,id);if(!tg){SFX.no();return;}
 TKBC.open=null;
 if(tg.cells){TKBC.pend={id,cells:tg.cells};T.mode='tkt';T.sub='tkt';T.hl=new Map(tg.cells);SFX.sel();return;}
 tkbcGridRun(u,id,tg.en,tg.al);}
function tkbcGridEnd(u){const T=B.tac;if(!T)return;T.acted=true;T.sub='main';T.mode='wait';T.hl=new Map();if(T.turnRes){const r=T.turnRes;T.turnRes=null;r();}}
async function tkbcGridRun(u,id,enU,alU){const T=B.tac,c=tkbcCard(id),m=TKBC_MAP[id],h=u.ref,lv=tkbcLv(id),S=tkbcState();
 T.busy=true;T.hl=new Map();T.mode='wait';T.sub='main';TKBC.pend=null;
 try{h.sp=Math.max(0,h.sp-tkbcSp(c));S.used[id]=1;tkbcLog(`【戰法】${h.name}「${c.name}」`);
  tkbcCutStart(h,id,lv);await sleep(820);
  const env={water:e=>{const x=T.u.find(q=>q.ref===e);return x&&T.ter[x.r][x.c]==='w';},forest:()=>T.ter[u.r][u.c]==='f',high:()=>T.ter[u.r][u.c]==='h',
   near:a=>{const au=T.u.find(q=>q.ref===a);const F=T.u.filter(x=>x.side==='e'&&x.ref.hp>0);if(!au)return F[0]&&F[0].ref;F.sort((p,q)=>(Math.abs(p.c-au.c)+Math.abs(p.r-au.r))-(Math.abs(q.c-au.c)+Math.abs(q.r-au.r)));return F[0]&&F[0].ref;}};
  await tkbcApply(h,id,lv,enU.map(x=>x.ref),alU.map(x=>x.ref),env);
  if(m.stay)T.moved=true;
  if(m.k==='move')T.moved=false;
 }catch(e){tkbcErr('gridrun',e);}
 T.busy=false;
 if(tkbcFree(m)&&B.ens.some(e=>e.hp>0)){T.mode='menu';T.sub='main';return;}
 tkbcGridEnd(u);}
function tkbcGridDraw(){const T=B&&B.tac;if(!T||B.state!=='tac')return;const u=T.cur;
 const myTurn=u&&u.side==='p'&&T.turnRes&&!T.busy&&!G.autoB;
 if(!myTurn){if(TKBC.open&&TKBC.open.mode==='grid')TKBC.open=null;if(T.mode==='tkt'&&!T.turnRes){T.mode='wait';}return;}
 const h=u.ref;
 if(T.mode==='tkt'&&TKBC.pend){const p=TKBC.pend,c=tkbcCard(p.id);
  txt(`「${c.name}」選擇目標`,730,360,20,'#ffe9b0');tkWrap(tkbcDesc(p.id,tkbcLv(p.id)),730,392,500,16,'#f0c878');
  button('tkbccx',730,430,240,52,'取消',()=>{T.mode='menu';T.hl=new Map();T.sub='main';TKBC.pend=null;tkbcOpen('grid');SFX.sel();},{size:20});
  const g=tkbcGridGeo(T);for(const [k] of p.cells){const cc=k%g.TC,r=Math.floor(k/g.TC);zone('tkbct'+k,30+cc*84,96+r*84,84,84,()=>{if(T.busy||T.mode!=='tkt')return;SFX.ok();const tg=tkbcGridResolve(u,p.id,cc,r);tkbcGridRun(u,p.id,tg.en,tg.al);});}
  return;}
 if(T.mode==='tkt'){T.mode='menu';T.sub='main';T.hl=new Map();}
 if(T.mode==='menu'&&T.sub==='main'&&!TKBC.open){const S=tkbcState(),left=S?S.hand.filter(id=>!S.used[id]).length:0,n=5+((h.gauge||0)>=100&&h.def.ult?1:0);
  const x=730+(n%2)*262,y=346+Math.floor(n/2)*66,bh=n>=6?50:58;
  const none=!S||!S.hand.length;
  button('tkbcbtn',x,y,250,bh,'戰法',()=>tkbcOpen('grid'),{size:22,disabled:none||!left,sub:none?'尚無戰法卡':left?`剩 ${left} 張`:'已用完',subSize:15,bg:'rgba(90,26,30,.92)',border:'#e0705a'});}
 if(TKBC.open&&TKBC.open.mode==='grid')tkbcHandDraw();}

// ---------- 經典指令戰 ----------
function tkbcClassicTgt(m){return {one:'e1',line:'e1',area:'e1',around:'eall',near3:'eall',allEn:'eall',self:'self',ally:'a1',allies:'pall',near:'pall'}[m.tg]||'self';}
function tkbcClassicPick(id){const c=tkbcCard(id),m=TKBC_MAP[id],h=G.party[B.actor];TKBC.open=null;if(!h)return;
 if(tkbcFree(m)){// 抽卡／移動：立刻生效，不佔指令
  const S=tkbcState();h.sp=Math.max(0,h.sp-tkbcSp(c));S.used[id]=1;tkbcCutStart(h,id,tkbcLv(id));sleep(820).then(()=>tkbcApply(h,id,tkbcLv(id),[],[h],{})).catch(e=>tkbcErr('free',e));return;}
 const t=tkbcClassicTgt(m);chooseTarget({t,kind:'tkcard',id,lv:tkbcLv(id)});}
function tkbcNearE(e,list,d){return list.filter(x=>x===e||Math.hypot(x.x-e.x,x.y-e.y)<=d);}
async function tkbcClassicAct(h,c){const card=tkbcCard(c.id),m=TKBC_MAP[c.id],S=tkbcState();if(!card||!m||!S)return;
 if(S.used[c.id]){msg(`${h.name} 的「${card.name}」已用過`,1);return;}
 if(h.sp<tkbcSp(card)){msg(`${h.name} 技力不足，「${card.name}」失敗`,1);return;}
 h.sp-=tkbcSp(card);S.used[c.id]=1;msg(`${h.name}「${card.name}」`,1);h.pose=m.mag||m.k!=='hit'?'cast':'atk';
 tkbcCutStart(h,c.id,c.lv);await sleep(820);
 const al=aliveE();let en=[],pa=[];let tgt=c.target&&c.target.hp>0&&B.ens.includes(c.target)?c.target:null;
 if(m.tg==='one'){en=[tgt||al[0]];}
 else if(m.tg==='line'||m.tg==='area'){const t0=tgt||al[0];en=tkbcNearE(t0,al,m.tg==='area'?260:200);}
 else if(m.tg==='around'||m.tg==='near3'||m.tg==='allEn')en=al;
 if(m.tg==='self')pa=[h];else if(m.tg==='ally')pa=[c.target&&c.target.hp>0?c.target:h];else if(m.tg==='allies'||m.tg==='near')pa=aliveP();
 if(m.k==='assist')en=al;
 await tkbcApply(h,c.id,c.lv,en.filter(Boolean),pa,{forest:()=>B.theme==='bamboo'||B.theme==='roots',high:()=>false,water:()=>B.theme==='coral',near:()=>al.find(e=>e.hp>0)});
 h.pose='idle';}

// ---------- 掛勾 ----------
const TKBC_OFF=true; // v6.84 依 kevin 要求：戰鬥不用卡牌風，戰法卡在戰鬥中關閉（資料與存檔保留）
{const _bd=battleDraw;battleDraw=function(){const r=_bd.apply(this,arguments);if(TKBC_OFF)return r;
  try{if(TKBC.open&&(!B||TKBC.open.B!==B))TKBC.open=null;if(B&&B.tac&&B.state==='tac')tkbcGridDraw();else if(B&&TKBC.open&&TKBC.open.mode==='classic'){if(B.state==='cmd'&&B.menu==='main')tkbcHandDraw();else TKBC.open=null;}}catch(e){tkbcErr('draw',e);}
  try{if(B)tkbcCutDraw();else TKBC.cut=null;}catch(e){tkbcErr('cut',e);TKBC.cut=null;}
  return r;};}
{const _bu=battleUpdate;battleUpdate=function(dt){if(TKBC_OFF)return _bu.apply(this,arguments);
  try{const o=TKBC.open;if(o&&B&&o.B===B){const S=tkbcState(),n=S?S.hand.length:0;
    if(pressed.back){tkbcClose();SFX.sel();}else if(pressed.left||pressed.up){o.sel=(o.sel+n-1)%Math.max(1,n);SFX.sel();}else if(pressed.right||pressed.down){o.sel=(o.sel+1)%Math.max(1,n);SFX.sel();}else if(pressed.ok&&S&&S.hand[o.sel])tkbcPick(S.hand[o.sel]);
    for(const k of ['back','left','right','up','down','ok','menu'])pressed[k]=false;}
   const T=B&&B.tac;if(T&&T.mode==='tkt'&&TKBC.pend&&pressed.ok&&T.curs&&!T.busy){const k=T.curs.r*T.ter[0].length+T.curs.c;if(TKBC.pend.cells.has(k)){const p=TKBC.pend,u=T.cur;pressed.ok=false;const tg=tkbcGridResolve(u,p.id,T.curs.c,T.curs.r);SFX.ok();tkbcGridRun(u,p.id,tg.en,tg.al);}}
   if(T&&T.mode==='tkt'&&pressed.back)TKBC.pend=null;}catch(e){tkbcErr('upd',e);}
  return _bu.apply(this,arguments);};}
// 經典戰：主選單「戰法」（放得下時插在逃跑前；放不下時另畫一顆按鈕在指令面板上方）
function tkbcClassicLabel(){const S=tkbcState();const left=S?S.hand.filter(id=>!S.used[id]&&!tkbcReserved(id)).length:0;return {S,left,none:!S||!S.hand.length};}
{const _mo=mainOptions;mainOptions=function(){const o=_mo.apply(this,arguments);try{if(B&&!B.tac&&o.length<6){const L=tkbcClassicLabel();const it={l:'戰法',dis:L.none||!L.left,a:()=>tkbcOpen('classic')};const fi=o.findIndex(x=>/^逃跑/.test(x.l));if(fi>=0)o.splice(fi,0,it);else o.push(it);}}catch(e){tkbcErr('opts',e);}return o;};}
{const _hud=drawBattleHUD;drawBattleHUD=function(){const r=_hud.apply(this,arguments);try{if(B&&!B.tac&&B.state==='cmd'&&B.menu==='main'&&!TKBC.open){const o=mainOptions();const L=tkbcClassicLabel();
   if(!o.some(x=>x.l==='戰法'))button('tkbccl',822,14,132,46,'戰法',()=>tkbcOpen('classic'),{size:19,disabled:L.none||!L.left,bg:'rgba(90,26,30,.92)',border:'#e0705a'});
   const i=o.findIndex(x=>x.l==='戰法');if(L.none&&i>=0)txt('尚無戰法卡',782+(i%3)*156+74,552+Math.floor(i/3)*74+4+54,13,'#ff9a8a','center');else if(L.none)txt('尚無戰法卡',888,72,13,'#ff9a8a','center');}}catch(e){tkbcErr('hud',e);}return r;};}
{const _ha=heroAct;heroAct=async function(h,c){if(c&&c.kind==='tkcard'){try{await tkbcClassicAct(h,c);}catch(e){tkbcErr('act',e);}return;}return _ha.apply(this,arguments);};}
// 卡冊說明更新
{const _dl=drawList;drawList=function(o,title,rows,info){try{if(o&&o.type==='cards'&&Array.isArray(rows))for(const r of rows)if(r&&typeof r.sub==='string'&&r.sub.indexOf('戰鬥中使用將於後續版本開放')>=0)r.sub='戰鬥中按「戰法」使用：每場抽 5 張，各限一次，消耗技力';}catch(e){}return _dl.apply(this,arguments);};}
