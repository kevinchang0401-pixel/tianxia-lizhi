// ===== taiko_crest：家紋系統（大地圖城池／市集／據點／港口／營寨顯示勢力家紋）=====
// 全部向量繪製，依實際畫面解析度快取成離屏 canvas（任何縮放都清晰）。
// 掛勾點：wmCastle（城池圖示，位於大地圖繪製層內）、wmMedal（據點圓章）、drawCamp／drawNavyBase／poiMed（營寨、水軍、海賊寨），
//   drawWmap 外層補畫市集方牌、港口錨環、降鬼七家城章（沿用城池圖示當下的座標轉換），drawWorldAll、drawArrMenu 標題旁家紋。
const TKCR={cache:new Map(),nodeT:-1,nodes:null,mt:null,mtT:-1,base:null};
// ---- 顏色工具 ----
function tkCrHex(h){h=String(h||'#888').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16)||0;return[(n>>16)&255,(n>>8)&255,n&255];}
function tkCrMix(a,b,t){const A=tkCrHex(a),B=tkCrHex(b);return 'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')+')';}
// ---- 家紋圖樣（單位圓 r=1 內，fill/stroke 已設為紋色；挖空用 destination-out）----
const TKCR_CUT=(c,f)=>{c.save();c.globalCompositeOperation='destination-out';f();c.restore();};
function tkCrHeart(c,s){c.beginPath();c.moveTo(0,-.08*s);c.bezierCurveTo(.5*s,-.22*s,.48*s,-.78*s,.13*s,-.74*s);c.quadraticCurveTo(.03*s,-.73*s,0,-.64*s);c.quadraticCurveTo(-.03*s,-.73*s,-.13*s,-.74*s);c.bezierCurveTo(-.48*s,-.78*s,-.5*s,-.22*s,0,-.08*s);c.fill();}
function tkCrDia(c,x,y,hw,hh){c.beginPath();c.moveTo(x,y-hh);c.lineTo(x+hw,y);c.lineTo(x,y+hh);c.lineTo(x-hw,y);c.closePath();c.fill();}
function tkCrRing(c,r,lw){c.lineWidth=lw;c.beginPath();c.arc(0,0,r,0,7);c.stroke();}
function tkCrPoly(c,n,r,a0,stroke){c.beginPath();for(let k=0;k<n;k++){const a=a0+k*Math.PI*2/n;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();stroke?c.stroke():c.fill();}
function tkCrFlame(c,s,col){c.save();c.fillStyle=col;c.scale(s,s);c.beginPath();c.moveTo(0,-.66);c.bezierCurveTo(.34,-.3,.32,.06,0,.14);c.bezierCurveTo(-.32,.06,-.34,-.3,0,-.66);c.fill();
 for(const d of[-1,1]){c.save();c.translate(d*.2,0);c.rotate(d*.5);c.beginPath();c.moveTo(0,-.42);c.bezierCurveTo(.18,-.2,.16,.04,0,.1);c.bezierCurveTo(-.16,.04,-.18,-.2,0,-.42);c.fill();c.restore();}
 TKCR_CUT(c,()=>{c.beginPath();c.moveTo(0,-.22);c.bezierCurveTo(.12,-.08,.1,.04,0,.08);c.bezierCurveTo(-.1,.04,-.12,-.08,0,-.22);c.fill();});c.restore();}
function tkCrWaves(c,y){c.lineWidth=.09;for(let k=-1;k<=1;k++){c.beginPath();c.arc(k*.36,y,.2,Math.PI,0);c.stroke();}}
function tkCrSakura(c,r,sz){for(let k=0;k<5;k++){const a=-Math.PI/2+k*Math.PI*2/5;c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r);c.rotate(a+Math.PI/2);c.beginPath();c.ellipse(0,0,sz*.75,sz,0,0,7);c.fill();TKCR_CUT(c,()=>{c.beginPath();c.moveTo(-sz*.25,-sz*1.05);c.lineTo(0,-sz*.55);c.lineTo(sz*.25,-sz*1.05);c.fill();});c.restore();}}
function tkCrHammers(c){for(const d of[-1,1]){c.save();c.rotate(d*.72);c.fillRect(-.05,-.7,.1,1.3);c.fillRect(-.22,-.8,.44,.22);c.restore();}}
function tkCrCrescent(c,r,ox,oy){c.beginPath();c.arc(0,0,r,0,7);c.fill();TKCR_CUT(c,()=>{c.beginPath();c.arc(ox,oy,r*.86,0,7);c.fill();});}
const TKCR_M={
 aoi(c){tkCrRing(c,.86,.08);for(let k=0;k<3;k++){c.save();c.rotate(k*2.0944);tkCrHeart(c,.98);TKCR_CUT(c,()=>{c.lineWidth=.04;c.beginPath();c.moveTo(0,-.16);c.lineTo(0,-.6);c.moveTo(0,-.38);c.lineTo(.2,-.56);c.moveTo(0,-.38);c.lineTo(-.2,-.56);c.stroke();});c.restore();}c.beginPath();c.arc(0,0,.1,0,7);c.fill();},
 rindo(c){c.lineWidth=.05;for(const a of[-.85,0,.85]){c.save();c.translate(0,.18);c.rotate(a);c.beginPath();c.ellipse(0,.36,.1,.32,0,0,7);c.fill();c.restore();}
  for(const x of[-.44,0,.44]){const y=x?-.26:-.4;c.beginPath();c.moveTo(x-.15,y-.18);c.lineTo(x-.07,y-.06);c.lineTo(x,y-.22);c.lineTo(x+.07,y-.06);c.lineTo(x+.15,y-.18);c.quadraticCurveTo(x+.17,y+.12,x,y+.16);c.quadraticCurveTo(x-.17,y+.12,x-.15,y-.18);c.fill();c.beginPath();c.moveTo(x,y+.14);c.quadraticCurveTo(x*.4,.05,0,.18);c.stroke();}},
 maruju(c){tkCrRing(c,.74,.17);c.fillRect(-.09,-.74,.18,1.48);c.fillRect(-.74,-.09,1.48,.18);},
 sankai(c){tkCrDia(c,0,-.46,.3,.15);tkCrDia(c,0,-.06,.5,.2);tkCrDia(c,0,.4,.72,.24);},
 chigaiya(c){for(const d of[-1,1]){c.save();c.rotate(d*.62);c.fillRect(-.04,-.56,.08,1.36);c.beginPath();c.moveTo(0,-.88);c.lineTo(.13,-.56);c.lineTo(-.13,-.56);c.fill();for(const y of[.5,.66])for(const s of[-1,1]){c.beginPath();c.moveTo(0,y);c.lineTo(s*.16,y+.16);c.lineTo(s*.16,y+.04);c.closePath();c.fill();}c.restore();}},
 umebachi(c){c.beginPath();c.arc(0,0,.2,0,7);c.fill();for(let k=0;k<5;k++){const a=-Math.PI/2+k*1.2566;c.beginPath();c.arc(Math.cos(a)*.56,Math.sin(a)*.56,.23,0,7);c.fill();c.save();c.rotate(a+.6283);c.fillRect(-.03,-.66,.06,.3);c.beginPath();c.arc(0,-.68,.05,0,7);c.fill();c.restore();}
  TKCR_CUT(c,()=>{for(let k=0;k<5;k++){const a=-Math.PI/2+k*1.2566;c.beginPath();c.arc(Math.cos(a)*.56,Math.sin(a)*.56,.07,0,7);c.fill();}});},
 fuji(c){for(const s of[-1,1])for(let j=0;j<7;j++){const f=.25+j*.42;c.save();c.translate(s*Math.sin(f)*.66,-Math.cos(f)*.66);c.rotate(s*f);c.beginPath();c.ellipse(0,0,.08+j*.008,.13,0,0,7);c.fill();c.restore();}
  for(const s of[-1,1]){c.save();c.translate(s*.18,-.62);c.rotate(s*1.1);c.beginPath();c.ellipse(0,0,.08,.2,0,0,7);c.fill();c.restore();}c.beginPath();c.arc(0,.08,.12,0,7);c.fill();},
 kikkou(c){c.lineWidth=.1;for(const[x,y]of[[0,-.32],[-.35,.26],[.35,.26]]){c.save();c.translate(x,y);tkCrPoly(c,6,.3,0,true);c.beginPath();c.arc(0,0,.08,0,7);c.fill();c.restore();}},
 rokumon(c){for(const y of[-.25,.25])for(const x of[-.47,0,.47]){c.beginPath();c.arc(x,y,.21,0,7);c.fill();TKCR_CUT(c,()=>c.fillRect(x-.06,y-.06,.12,.12));}},
 uroko(c){const T=[[[0,-.62],[.36,0],[-.36,0]],[[-.36,0],[0,.62],[-.72,.62]],[[.36,0],[.72,.62],[0,.62]]];for(const t of T){const gx=(t[0][0]+t[1][0]+t[2][0])/3,gy=(t[0][1]+t[1][1]+t[2][1])/3;c.beginPath();for(const[x,y]of t)c.lineTo(gx+(x-gx)*.9,gy+(y-gy)*.9-.04);c.closePath();c.fill();}},
 hikiryo(c){tkCrRing(c,.76,.13);c.save();c.beginPath();c.arc(0,0,.7,0,7);c.clip();c.fillRect(-1,-.33,2,.23);c.fillRect(-1,.1,2,.23);c.restore();},
 takesuzume(c){tkCrRing(c,.78,.12);TKCR_CUT(c,()=>{c.lineWidth=.035;for(let k=0;k<10;k++){const a=k*.628;c.beginPath();c.moveTo(Math.cos(a)*.7,Math.sin(a)*.7);c.lineTo(Math.cos(a)*.86,Math.sin(a)*.86);c.stroke();}});
  for(const s of[-1,1]){c.save();c.scale(s,1);c.beginPath();c.ellipse(.2,.12,.17,.3,-.5,0,7);c.fill();c.beginPath();c.arc(.27,-.26,.13,0,7);c.fill();c.beginPath();c.moveTo(.38,-.3);c.lineTo(.5,-.24);c.lineTo(.37,-.2);c.fill();
   c.beginPath();c.moveTo(.05,.3);c.lineTo(-.02,.52);c.lineTo(.16,.4);c.fill();TKCR_CUT(c,()=>{c.beginPath();c.arc(.3,-.28,.035,0,7);c.fill();c.lineWidth=.03;c.beginPath();c.moveTo(.12,0);c.quadraticCurveTo(.26,.12,.22,.32);c.stroke();});c.restore();}
  c.beginPath();c.ellipse(0,-.58,.06,.14,0,0,7);c.fill();},
 ogi(c){c.beginPath();c.moveTo(0,.62);c.arc(0,.62,1.08,-2.42,-.72);c.closePath();c.fill();TKCR_CUT(c,()=>{c.beginPath();c.arc(0,.62,.34,0,7);c.fill();c.lineWidth=.035;for(let k=1;k<6;k++){const a=-2.42+k*(1.7/6);c.beginPath();c.moveTo(Math.cos(a)*.4,.62+Math.sin(a)*.4);c.lineTo(Math.cos(a)*1.1,.62+Math.sin(a)*1.1);c.stroke();}c.beginPath();c.arc(0,-.12,.18,0,7);c.fill();});
  c.beginPath();c.arc(0,-.12,.11,0,7);c.fill();c.beginPath();c.arc(0,.62,.07,0,7);c.fill();},
 kikyo(c){for(let k=0;k<5;k++){c.save();c.rotate(k*1.2566);c.beginPath();c.moveTo(0,-.08);c.bezierCurveTo(.4,-.24,.36,-.64,.11,-.7);c.lineTo(0,-.86);c.lineTo(-.11,-.7);c.bezierCurveTo(-.36,-.64,-.4,-.24,0,-.08);c.fill();TKCR_CUT(c,()=>{c.lineWidth=.04;c.beginPath();c.moveTo(0,-.14);c.lineTo(0,-.5);c.stroke();});c.restore();}c.beginPath();c.arc(0,0,.09,0,7);c.fill();},
 kuyo(c){c.beginPath();c.arc(0,0,.3,0,7);c.fill();for(let k=0;k<8;k++){const a=k*.785;c.beginPath();c.arc(Math.cos(a)*.64,Math.sin(a)*.64,.17,0,7);c.fill();}},
 igeta(c){c.save();c.rotate(Math.PI/4);for(const d of[-.22,.22]){c.fillRect(-.66,d-.08,1.32,.16);c.fillRect(d-.08,-.66,.16,1.32);}c.restore();},
 mokko(c){const lobes=(s)=>{c.beginPath();for(const[x,y]of[[.36,0],[-.36,0],[0,.36],[0,-.36]]){c.moveTo(x*s+.44*s,y*s);c.arc(x*s,y*s,.44*s,0,7);}c.fill();};lobes(1);TKCR_CUT(c,()=>lobes(.74));
  for(const[x,y]of[[.14,0],[-.14,0],[0,.14],[0,-.14]]){c.beginPath();c.arc(x,y,.15,0,7);c.fill();}TKCR_CUT(c,()=>{c.beginPath();c.arc(0,0,.06,0,7);c.fill();});
  c.lineWidth=.04;for(let k=0;k<4;k++){const a=.785+k*1.5708;c.beginPath();c.moveTo(Math.cos(a)*.18,Math.sin(a)*.18);c.lineTo(Math.cos(a)*.38,Math.sin(a)*.38);c.stroke();c.beginPath();c.arc(Math.cos(a)*.4,Math.sin(a)*.4,.04,0,7);c.fill();}},
 tomoe(c){const d=Math.PI/180,path=()=>{c.beginPath();c.moveTo(0,-.66);c.arc(0,0,.66,-Math.PI/2,10*d,false);c.arc(.2328,.0411,.4237,10*d,-83.6*d,true);c.arc(0,-.38,.28,0,1.5*Math.PI,false);c.closePath();};
  for(let k=0;k<3;k++){c.save();c.rotate(k*2.0944);path();TKCR_CUT(c,()=>{c.lineWidth=.05;c.stroke();});c.fill();c.restore();}},
 hanabishi(c){for(let k=0;k<4;k++){c.save();c.rotate(k*1.5708);c.scale(.8,1.05);tkCrHeart(c,.82);c.restore();}TKCR_CUT(c,()=>{c.beginPath();c.arc(0,0,.1,0,7);c.fill();});c.beginPath();c.arc(0,0,.05,0,7);c.fill();},
 katabami(c){for(let k=0;k<3;k++){c.save();c.rotate(k*2.0944);tkCrHeart(c,.78);c.rotate(1.0472);c.beginPath();c.moveTo(0,-.12);c.lineTo(.07,-.52);c.lineTo(0,-.88);c.lineTo(-.07,-.52);c.closePath();c.fill();c.restore();}TKCR_CUT(c,()=>{c.beginPath();c.arc(0,0,.06,0,7);c.fill();});},
 yotsume(c){for(const[x,y]of[[0,-.38],[0,.38],[-.38,0],[.38,0]]){tkCrDia(c,x,y,.31,.31);TKCR_CUT(c,()=>tkCrDia(c,x,y,.12,.12));}},
 mitsuboshi(c){c.fillRect(-.62,-.66,1.24,.2);for(const[x,y]of[[0,-.16],[-.31,.35],[.31,.35]]){c.beginPath();c.arc(x,y,.22,0,7);c.fill();}},
 hishi(c){for(const[x,y]of[[0,-.39],[0,.39],[-.3,0],[.3,0]])tkCrDia(c,x,y,.27,.36);},
 oshiki3(c){c.lineWidth=.1;c.save();c.rotate(Math.PI/4);c.beginPath();const r=.56,q=.2;c.moveTo(-r+q,-r);c.lineTo(r-q,-r);c.lineTo(r,-r+q);c.lineTo(r,r-q);c.lineTo(r-q,r);c.lineTo(-r+q,r);c.lineTo(-r,r-q);c.lineTo(-r,-r+q);c.closePath();c.stroke();c.restore();
  c.fillRect(-.3,-.3,.6,.11);c.fillRect(-.22,-.05,.44,.1);c.fillRect(-.38,.2,.76,.12);},
 gyoyo(c){for(const s of[-1,1]){c.save();c.scale(s,1);c.beginPath();c.moveTo(.06,-.8);c.bezierCurveTo(.82,-.5,.78,.4,.1,.8);c.bezierCurveTo(.4,.3,.42,-.4,.06,-.8);c.fill();TKCR_CUT(c,()=>{c.lineWidth=.035;for(const y of[-.35,0,.35]){c.beginPath();c.moveTo(.3,y);c.lineTo(.55,y-.12);c.stroke();}});c.restore();}tkCrDia(c,0,0,.1,.18);},
 hiashi(c){c.beginPath();c.arc(0,0,.26,0,7);c.fill();for(let k=0;k<12;k++){c.save();c.rotate(k*.5236);c.beginPath();c.moveTo(-.075,-.34);c.lineTo(0,-.88);c.lineTo(.075,-.34);c.closePath();c.fill();c.restore();}},
 takanoha(c){for(const d of[-1,1]){c.save();c.rotate(d*.55);c.beginPath();c.ellipse(0,0,.17,.84,0,0,7);c.fill();TKCR_CUT(c,()=>{c.lineWidth=.035;c.beginPath();c.moveTo(0,-.78);c.lineTo(0,.84);c.stroke();for(const y of[-.4,.1,.5]){c.beginPath();c.moveTo(.18,y);c.lineTo(.05,y+.08);c.lineTo(.18,y+.14);c.fill();}});c.restore();}},
 kiri(c){c.beginPath();c.moveTo(0,.84);c.bezierCurveTo(-.34,.5,-.3,.12,0,.02);c.bezierCurveTo(.3,.12,.34,.5,0,.84);c.fill();
  for(const s of[-1,1]){c.save();c.translate(s*.06,.16);c.rotate(s*1.05);c.beginPath();c.moveTo(0,.66);c.bezierCurveTo(-.27,.4,-.24,.08,0,0);c.bezierCurveTo(.24,.08,.27,.4,0,.66);c.fill();c.restore();}
  TKCR_CUT(c,()=>{c.lineWidth=.035;c.beginPath();c.moveTo(0,.1);c.lineTo(0,.7);c.stroke();});
  c.lineWidth=.045;for(const[x,n]of[[-.4,3],[0,5],[.4,3]]){const y0=x?-.12:-.08,y1=x?-.62:-.8;c.beginPath();c.moveTo(x,y0);c.lineTo(x,y1);c.stroke();for(let j=0;j<n;j++){const y=y0-(j+.6)*(y0-y1)/(n);for(const s of[-1,1]){c.beginPath();c.arc(x+s*.08,y,.065,0,7);c.fill();}}}},
 // 燈守一族／降鬼七家：燈焰紋（v：家別）
 lamp(c,cr){const v=cr.v,ac=cr.ac||'#ffc94a';
  if(v==='main'){tkCrRing(c,.84,.08);for(let k=0;k<8;k++){c.save();c.rotate(k*.785);c.fillRect(-.025,-.8,.05,.14);c.restore();}}
  else if(v===0){tkCrRing(c,.84,.07);c.fillRect(-.5,-.56,.08,.82);c.fillRect(.42,-.56,.08,.82);c.fillRect(-.56,-.64,1.12,.1);c.fillRect(-.56,.24,1.12,.1);}
  else if(v===1){tkCrRing(c,.84,.07);c.save();c.translate(0,.12);tkCrWaves(c,.42);c.restore();c.fillRect(-.03,-.78,.06,.3);c.fillRect(-.2,-.72,.4,.05);}
  else if(v===2){tkCrSakura(c,.66,.15);}
  else if(v===3){tkCrHammers(c);}
  else if(v===4){c.lineWidth=.08;tkCrPoly(c,8,.82,Math.PI/8,true);c.lineWidth=.04;tkCrPoly(c,8,.68,Math.PI/8,true);}
  else if(v===5){c.lineWidth=.07;for(let k=0;k<6;k++){c.save();c.rotate(k*1.0472);c.beginPath();c.moveTo(0,-.56);c.lineTo(0,-.86);c.moveTo(-.1,-.78);c.lineTo(0,-.7);c.lineTo(.1,-.78);c.stroke();c.restore();}c.lineWidth=.05;tkCrPoly(c,6,.52,-Math.PI/2,true);}
  else if(v===6){c.save();c.rotate(-.5);tkCrCrescent(c,.84,.24,-.08);c.restore();for(const s of[-1,1]){c.beginPath();c.arc(s*.34,.58,.1,0,7);c.fill();}}
  c.fillRect(-.24,.2,.48,.08);c.beginPath();c.ellipse(0,.28,.24,.12,0,0,Math.PI);c.fill();tkCrFlame(c,v===4||v===5?.86:.95,ac);},
 // 其他勢力
 fac1(c){tkCrRing(c,.84,.07);tkCrWaves(c,.5);c.save();c.translate(0,.18);tkCrWaves(c,.5);c.restore();c.beginPath();c.arc(0,-.18,.3,0,7);c.fill();TKCR_CUT(c,()=>{c.beginPath();c.arc(-.09,-.27,.08,0,7);c.fill();});},
 fac2(c){tkCrSakura(c,.58,.22);c.save();c.rotate(-.6);tkCrCrescent(c,.3,.1,-.06);c.restore();},
 fac3(c){tkCrHammers(c);c.beginPath();c.moveTo(-.4,.72);c.lineTo(-.14,.36);c.lineTo(.14,.36);c.lineTo(.4,.72);c.fill();},
 fac4(c){for(const[x,s]of[[-.42,.8],[0,1],[.42,.8]]){c.beginPath();c.moveTo(x,-.72*s);c.lineTo(x+.24*s,.1);c.lineTo(x-.24*s,.1);c.fill();c.beginPath();c.moveTo(x,-.42*s);c.lineTo(x+.3*s,.4);c.lineTo(x-.3*s,.4);c.fill();c.fillRect(x-.04,.36,.08,.3);}},
 yo(c,cr){c.save();c.rotate(-.4);tkCrCrescent(c,.78,.26,-.1);c.restore();c.lineWidth=.07;c.strokeStyle=cr.ac||'#e2b0ff';for(let k=-2;k<=2;k++){c.beginPath();c.ellipse(k*.27,k*.27,.15,.09,Math.PI/4,0,7);c.stroke();}},
 // 中立
 temple(c){c.beginPath();c.moveTo(0,-.84);c.bezierCurveTo(.12,-.6,.6,-.42,.56,.02);c.quadraticCurveTo(.5,.4,0,.42);c.quadraticCurveTo(-.5,.4,-.56,.02);c.bezierCurveTo(-.6,-.42,-.12,-.6,0,-.84);c.fill();TKCR_CUT(c,()=>{c.lineWidth=.05;c.beginPath();c.arc(0,.04,.28,Math.PI*1.1,Math.PI*1.9);c.stroke();});
  for(const s of[-1,0,1]){c.beginPath();c.ellipse(s*.3,.62,.16,.12,0,0,7);c.fill();}},
 coin(c){c.beginPath();c.arc(0,0,.8,0,7);c.fill();TKCR_CUT(c,()=>{c.fillRect(-.16,-.16,.32,.32);c.lineWidth=.05;c.beginPath();c.arc(0,0,.66,0,7);c.stroke();for(let k=0;k<4;k++){c.save();c.rotate(k*1.5708);c.fillRect(-.07,-.5,.14,.14);c.restore();}});},
 pirate(c){for(const d of[-1,1]){c.save();c.rotate(d*.7);c.fillRect(-.05,-.8,.1,1.05);c.fillRect(-.18,.22,.36,.08);c.fillRect(-.05,.3,.1,.3);c.restore();}c.save();c.translate(0,.32);tkCrWaves(c,.36);c.restore();},
 navy(c){c.lineWidth=.1;c.beginPath();c.arc(0,-.62,.14,0,7);c.stroke();c.fillRect(-.06,-.48,.12,1.12);c.fillRect(-.36,-.36,.72,.1);c.lineWidth=.12;c.beginPath();c.arc(0,.08,.62,.35,Math.PI-.35);c.stroke();for(const s of[-1,1]){c.beginPath();c.moveTo(s*.66,.22);c.lineTo(s*.7,.0);c.lineTo(s*.48,.16);c.fill();}},
 bandit(c){c.beginPath();c.moveTo(-.84,.5);c.lineTo(-.3,-.5);c.lineTo(0,.0);c.lineTo(.28,-.66);c.lineTo(.84,.5);c.closePath();c.fill();TKCR_CUT(c,()=>{c.beginPath();c.moveTo(.28,-.66);c.lineTo(.42,-.34);c.lineTo(.3,-.38);c.lineTo(.18,-.3);c.closePath();c.fill();c.fillRect(-.9,.36,1.8,.06);});},
 ch(c,cr){tkCrRing(c,.86,.05);const s=cr.ch||'?',n=[...s].length;c.textAlign='center';c.textBaseline='middle';
  const m=c.getTransform(),u=m.a||1;c.save();c.setTransform(1,0,0,1,m.e,m.f);
  if(n<=1){c.font=`900 ${Math.round(u*1.1)}px ${SERIF}`;c.fillText(s,0,u*.06);}else{const a=[...s];c.font=`900 ${Math.round(u*.64)}px ${SERIF}`;c.fillText(a[0],0,-u*.3);c.fillText(a[1],0,u*.38);}c.restore();},
};
// ---- 各國原生家門（勢力未易主時顯示）----
const TKCR_NATIVE={
 '三河':['德川','aoi','三葉葵'],'伊勢':['北畠','rindo','笹龍膽'],'薩摩':['島津','maruju','丸十字'],'阿波':['三好','sankai','三階菱'],'筑前':['立花','chigaiya','違矢'],
 '大和':['筒井','umebachi','梅鉢'],'攝津':['本願寺','fuji','下藤'],'近江':['羽柴','kiri','五七桐'],'相模':['北條','uroko','三鱗'],'駿河':['今川','hikiryo','二引兩'],
 '越後':['上杉','takesuzume','竹雀'],'上野':['長野','hanabishi','花菱'],'武藏':['太田','kikyo','桔梗'],'常陸':['佐竹','ogi','扇月'],'陸奧':['伊達','kuyo','九曜'],
 '出羽':['最上','hikiryo','二引兩'],'遠江':['井伊','igeta','井桁'],'越前':['朝倉','mokko','木瓜'],'加賀':['本願寺','fuji','下藤'],'越中':['神保','kikkou','三盛龜甲'],
 '播磨':['赤松','tomoe','三巴'],'因幡':['山名','hikiryo','二引兩'],'備前':['宇喜多','katabami','劍片喰'],'出雲':['尼子','yotsume','四目結'],'安藝':['毛利','mitsuboshi','一文字三星'],
 '周防':['大內','hishi','大內菱'],'伊予':['河野','oshiki3','折敷三'],'土佐':['長宗我部','katabami','七片喰'],'豐後':['大友','gyoyo','杏葉'],'肥前':['龍造寺','hiashi','日足'],'肥後':['相良','takanoha','違鷹羽'],
 '江州':['劉璋','ch:劉'],'永安':['劉璋','ch:劉'],'漢中':['張魯','ch:張'],'北平':['公孫瓚','ch:公孫'],'襄平':['公孫度','ch:公孫'],'長安':['董卓','ch:董'],'天水':['馬騰','ch:馬'],
 '武威':['韓遂','ch:韓'],'晉陽':['丁原','ch:丁'],'南皮':['袁紹','ch:袁'],'北海':['孔融','ch:孔'],'濮陽':['曹操','ch:曹'],'許昌':['曹操','ch:曹'],'宛':['張繡','ch:張'],
 '襄陽':['劉表','ch:劉'],'江陵':['劉表','ch:劉'],'長沙':['孫堅','ch:孫'],'下邳':['呂布','ch:呂'],'壽春':['袁術','ch:袁'],'建業':['孫策','ch:孫'],'吳':['孫策','ch:孫'],'柴桑':['孫策','ch:孫'],'番禺':['士燮','ch:士'],
};
const TKCR_FAC=[{m:'lamp',v:'main',mn:'守燈紋'},{m:'fac1',mn:'浪珠紋'},{m:'fac2',mn:'花月紋'},{m:'fac3',mn:'雙鎚紋'},{m:'fac4',mn:'三杉紋'},{m:'yo',mn:'蝕月紋'}];
const TKCR_NEU={yo:{m:'yo',bg:'#3a1648',fg:'#e9c8ff',ac:'#ff6a8a',nm:'妖霧',mn:'蝕月紋'},temple:{m:'temple',bg:'#5a3a1a',fg:'#ffe7b0',nm:'寺社',mn:'寶珠紋'},coin:{m:'coin',bg:'#6a4a10',fg:'#ffe08a',nm:'商人',mn:'錢紋'},
 pirate:{m:'pirate',bg:'#26262c',fg:'#f0e6d0',nm:'海賊',mn:'交刃浪紋'},navy:{m:'navy',bg:'#1c3a64',fg:'#d8ecff',nm:'水軍',mn:'錨紋'},bandit:{m:'bandit',bg:'#4a2a18',fg:'#f3d8b0',nm:'山賊',mn:'山紋'},
 yellow:{m:'ch',ch:'黃',bg:'#c8a010',fg:'#3a2400',nm:'黃巾',mn:'黃天'}};
const TKCR_NAVY={jp_kuki:['九鬼','tomoe'],jp_mouri:['毛利','mitsuboshi'],cn_wu:['孫策','ch:孫'],cn_jing:['劉表','ch:劉']};
function tkCrFromSpec(spec,bg,extra){const o=Object.assign({bg,fg:'#f7ecd2'},extra||{});if(String(spec).indexOf('ch:')===0){o.m='ch';o.ch=spec.slice(3);}else o.m=spec;return o;}
function tkCrPlayer(){const F=FACTIONS[0];return{m:'lamp',v:'main',bg:F.c,fg:'#fff1d2',ac:'#ffd24c',nm:F.n,mn:'守燈紋'};}
// ---- 依國決定家紋（會跟著勢力變動）----
function tkCrestOf(i){const K=kuniInit(),k=K[i];if(!k)return TKCR_NEU.yo;const ow=kuniOwner(i);
 if(ow<0)return TKCR_NEU.yo;
 let car=null;try{car=typeof careerInit==='function'?careerInit():null;}catch(e){}
 if(k.si===0||(k.si<0&&G.conq&&G.conq[i]===0)||(car&&car.owned&&car.city===i))return tkCrPlayer();
 if(k.si>=1&&k.si<=7&&typeof FAM!=='undefined'&&FAM[k.si-1]&&ow===0){const f=FAM[k.si-1];return{m:'lamp',v:f.fi,bg:f.col,fg:'#fff1d2',ac:'#ffd86a',nm:f.n,mn:'燈焰紋'};}
 const N=TKCR_NATIVE[k.n],F=FACTIONS[ow]||FACTIONS[0];
 if(N&&ow===k.f0)return tkCrFromSpec(N[1],F.c,{nm:N[0]+(k.land==='cn'?'軍':'家'),mn:N[2]||(N[1].slice(3)+'字紋')});
 if(ow===0)return tkCrPlayer();
 const fc=TKCR_FAC[ow]||TKCR_FAC[0];return Object.assign({bg:F.c,fg:'#f7ecd2',nm:F.n},fc);}
// ---- 繪製與快取 ----
function tkCrKey(cr){return [cr.m,cr.v,cr.ch,cr.bg,cr.fg,cr.ac].join('|');}
function tkCrMonCanvas(cr,S){const cv=document.createElement('canvas');cv.width=cv.height=S;const c=cv.getContext('2d');c.translate(S/2,S/2);c.scale(S/2,S/2);c.fillStyle=c.strokeStyle=cr.fg||'#f7ecd2';c.lineCap='round';c.lineJoin='round';
 const f=TKCR_M[cr.m]||TKCR_M.ch;try{f(c,cr);}catch(e){console.error('TKCREST mon '+cr.m+' '+e.message);}return cv;}
// 外框：disc 城（big 本城）／square 市／hex 據點／anchor 港・水軍／banner 營寨
function tkCrFramePath(c,fr,R){c.beginPath();
 if(fr==='square'){rr(c,-R,-R,R*2,R*2,R*.28);}
 else if(fr==='hex'){for(let k=0;k<6;k++){const a=-Math.PI/2+k*Math.PI/3;c.lineTo(Math.cos(a)*R*1.06,Math.sin(a)*R*1.06);}c.closePath();}
 else if(fr==='banner'){const w=R*.92,h=R*1.25;c.moveTo(-w,-h);c.lineTo(w,-h);c.lineTo(w,h);c.lineTo(w*.5,h*.72);c.lineTo(0,h);c.lineTo(-w*.5,h*.72);c.lineTo(-w,h);c.closePath();}
 else c.arc(0,0,R,0,7);}
function tkCrSprite(cr,fr,Sdev){const fk=document.fonts&&document.fonts.status==='loaded'?1:0;const key=tkCrKey(cr)+'|'+fr+'|'+Sdev+'|'+fk;let sp=TKCR.cache.get(key);if(sp)return sp;
 if(TKCR.cache.size>420)TKCR.cache.clear();
 const R=Sdev/2,mg=Math.ceil(Sdev*.18)+2,ext=fr==='banner'?R*.3:fr==='anchor'?R*.42:0;const cw=Math.ceil(Sdev+mg*2+(fr==='banner'?R*.5:0)),ch=Math.ceil(Sdev+mg*2+ext*2);
 const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const c=cv.getContext('2d');const cx=cw/2+(fr==='banner'?R*.25:0),cy=ch/2;c.translate(cx,cy);
 const rim='#f0b44c',dark=tkCrMix(cr.bg,'#0e0810',.45),lite=tkCrMix(cr.bg,'#ffffff',.12);const lw=Math.max(1.2,R*.12);
 // 旗竿（營寨）
 if(fr==='banner'){c.fillStyle='#3a2414';c.fillRect(-R*.92-R*.22,-R*1.45,R*.14,R*2.9);c.fillStyle=rim;c.beginPath();c.arc(-R*.92-R*.15,-R*1.48,R*.12,0,7);c.fill();}
 // 錨（港・水軍）
 if(fr==='anchor'){c.strokeStyle='#2a1a10';c.lineWidth=lw*1.9;c.lineCap='round';c.beginPath();c.arc(0,R*.35,R*1.02,.55,Math.PI-.55);c.stroke();c.strokeStyle=rim;c.lineWidth=lw*1.1;c.stroke();
  for(const s of[-1,1]){const a=s>0?.55:Math.PI-.55,x=Math.cos(a)*R*1.02,y=R*.35+Math.sin(a)*R*1.02;c.fillStyle=rim;c.beginPath();c.moveTo(x,y);c.lineTo(x+s*R*.18,y-R*.36);c.lineTo(x-s*R*.12,y-R*.12);c.closePath();c.fill();}
  c.fillStyle=rim;c.beginPath();c.arc(0,-R*1.06,R*.16,0,7);c.fill();}
 // 陰影
 c.save();c.translate(R*.05,R*.1);c.fillStyle='rgba(0,0,0,.5)';tkCrFramePath(c,fr,R*1.04);c.fill();c.restore();
 // 外金框
 c.fillStyle='#2a1a10';tkCrFramePath(c,fr,R);c.fill();
 if(fr==='disc_big'){c.strokeStyle=rim;c.lineWidth=Math.max(1,R*.07);c.beginPath();c.arc(0,0,R*.97,0,7);c.stroke();c.fillStyle=rim;for(let k=0;k<4;k++){const a=Math.PI/4+k*Math.PI/2;tkCrDia(c,Math.cos(a)*R*.97,Math.sin(a)*R*.97,R*.13,R*.13);}}
 const g=c.createLinearGradient(0,-R,0,R);g.addColorStop(0,lite);g.addColorStop(1,dark);c.fillStyle=g;tkCrFramePath(c,fr==='disc_big'?'disc':fr,R*.86);c.fill();
 c.strokeStyle=rim;c.lineWidth=lw;tkCrFramePath(c,fr==='disc_big'?'disc':fr,R*.86);c.stroke();
 // 紋
 const MS=Math.max(8,Math.round(fr==='hex'?R*1.3:fr==='square'?R*1.42:R*1.36));const mon=tkCrMonCanvas(cr,MS);c.drawImage(mon,-MS/2,-MS/2-(fr==='banner'?R*.08:0),MS,MS);
 // 光澤
 c.save();tkCrFramePath(c,fr==='disc_big'?'disc':fr,R*.84);c.clip();const gl=c.createLinearGradient(0,-R,0,0);gl.addColorStop(0,'rgba(255,255,255,.22)');gl.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gl;c.fillRect(-R,-R,R*2,R*.9);c.restore();
 sp={cv,ox:cx,oy:cy};TKCR.cache.set(key,sp);return sp;}
function tkCrScale(){try{const m=ctx.getTransform();return Math.hypot(m.a,m.b)||1;}catch(e){return DPR*SC||1;}}
// 地圖縮放時讓家紋維持在畫面上約 18～30px（size=未縮放時的邏輯尺寸）
function tkCrZoomSize(size){const z=tkCrScale()/((DPR*SC)||1);if(!(z>0)||Math.abs(z-1)<.02)return size;const scr=Math.max(Math.min(size,18),Math.min(30,size*Math.pow(z,.35)));return scr/z;}
function tkCrestDraw(cr,fr,x,y,size){if(!cr||(typeof window!=='undefined'&&window.__TKCREST===false))return;const sc=tkCrScale(),Sdev=Math.max(10,Math.round(size*sc));const sp=tkCrSprite(cr,fr,Sdev);ctx.drawImage(sp.cv,x-sp.ox/sc,y-sp.oy/sc,sp.cv.width/sc,sp.cv.height/sc);}
// ---- 大地圖節點查找（與地圖同一套 wmLay 座標）----
function tkCrNodes(){if(TKCR.nodeT!==G.t||!TKCR.nodes){const w=G.wm;TKCR.nodes=[];if(w){const L=wmLay();wmSetup(w,L);for(const i of w.nodes){const p=L.pos[i];if(p)TKCR.nodes.push([i,p[0],p[1]]);}TKCR.L=L;}TKCR.nodeT=G.t;}return TKCR.nodes;}
function tkCrNodeAt(x,y,tol){let bi=-1,bd=tol||3;for(const[i,px,py]of tkCrNodes()){const d=Math.hypot(px-x,py-y);if(d<bd){bd=d;bi=i;}}return bi;}
function tkCrOnWmap(){const o=G.overlay;return !!(o&&o.type==='wmap'&&G.wm);}
function tkCrFamSide(px){return px>W/2?-1:1;}
function tkCrHasPort(i){try{return typeof portInfo==='function'&&!!portInfo(i);}catch(e){return false;}}
// ---- 掛勾：城池圖示（在大地圖的裁切／座標轉換之內）----
function tkCrCastleHook(px,py,tier){if(!tkCrOnWmap())return;const i=tkCrNodeAt(px,py);if(i<0)return;TKCR.mt=ctx.getTransform();TKCR.mtT=G.t;
 if(tkCrHasPort(i))return; // 港口城：家紋改用錨環掛在船上方（見 tkCrPost）
 const K=kuniInit(),k=K[i],t=Math.max(0,Math.min(2,tier|0)),R=[54,44,36][t]/2;let side=1;
 if(k.si>=1&&k.si<=7)side=-tkCrFamSide(px);
 const sz=tkCrZoomSize([28,23,20][t]);tkCrestDraw(tkCrestOf(i),t===0?'disc_big':'disc',px+side*R*.8,py-6-R*.8,sz);}
{const _c=wmCastle;wmCastle=function(px,py,tier){const r=_c.apply(this,arguments);try{tkCrCastleHook(px,py,tier);}catch(e){console.error('TKCREST castle '+e.message);}return r;};}
// ---- 掛勾：據點圓章（六角框）----
function tkCrHubCrest(h,i){const a=h&&h.art;if(a==='temple')return TKCR_NEU.temple;if(a==='merchant')return TKCR_NEU.coin;if(a==='navy')return TKCR_NEU.navy;return tkCrestOf(i);}
{const _m=wmMedal;wmMedal=function(n,px,py,sz){const r=_m.apply(this,arguments);try{if(r&&tkCrOnWmap()&&String(n).indexOf('hub_')===0){let bi=-1,j=0;for(const s of[1,-1]){const ii=tkCrNodeAt(px-s*34,py+4,2);if(ii>=0){bi=ii;j=s>0?0:1;break;}}
  if(bi>=0){const hs=typeof hubsAt==='function'?hubsAt(bi):[];const h=hs[j]||hs[0];const R=sz/2,s=j?-1:1;tkCrestDraw(tkCrHubCrest(h,bi),'hex',px+s*R*.78,py-R*.78,tkCrZoomSize(17));}}}catch(e){console.error('TKCREST hub '+e.message);}return r;};}
// ---- 掛勾：山寨／黃巾寨（旗幟框）、水軍基地（錨環）、海賊寨（旗幟框）----
function tkCrPoiAt(x,y){try{const w=G.wm,L=TKCR.L||wmLay();tkCrNodes();for(const p of poiList(w.land)){const pp=L.pos[poiNode(p)];if(pp&&Math.hypot(pp[0]+p.off[0]-x,pp[1]+p.off[1]-y)<3)return p;}}catch(e){}return null;}
{const _dc=drawCamp;drawCamp=function(x,y,hj,done){const r=_dc.apply(this,arguments);try{if(tkCrOnWmap()){const p=tkCrPoiAt(x,y);const cr=done?tkCrPlayer():(hj?TKCR_NEU.yellow:TKCR_NEU.bandit);tkCrestDraw(cr,'banner',x+(p&&p.off[0]<0?-22:22),y-22,tkCrZoomSize(18));}}catch(e){console.error('TKCREST camp '+e.message);}return r;};}
{const _dn=drawNavyBase;drawNavyBase=function(x,y,t,joined){const r=_dn.apply(this,arguments);try{if(tkCrOnWmap()){const w=G.wm,L=wmLay();let cr=TKCR_NEU.navy;
  for(const b of NAVYBASE){if(b.land!==w.land)continue;const sp=baseSpot(b,w,L),q=L.U(sp[0],sp[1]);if(Math.hypot(q[0]-x,q[1]-y)<3){const N=TKCR_NAVY[b.id];if(N)cr=tkCrFromSpec(N[1],'#1c4a7a',{nm:N[0]+'水軍'});break;}}
  tkCrestDraw(cr,'anchor',x+24,y-22,tkCrZoomSize(19));}}catch(e){console.error('TKCREST navy '+e.message);}return r;};}
{const _pm=poiMed;poiMed=function(n,x,y){const r=_pm.apply(this,arguments);try{if(r&&n==='poi_pirate'&&tkCrOnWmap()){const w=G.wm,L=wmLay();let own=false;
  for(const b of SEABASE){if(b.land!==w.land)continue;const sp=baseSpot(b,w,L),q=L.U(sp[0],sp[1]);if(Math.hypot(q[0]-x,q[1]-y)<3){own=!!(G.flags&&G.flags['BASE_'+b.id]);break;}}
  tkCrestDraw(own?tkCrPlayer():TKCR_NEU.pirate,'banner',x+24,y-22,tkCrZoomSize(18));}}catch(e){console.error('TKCREST pirate '+e.message);}return r;};}
// ---- drawWmap 外層：市集方牌、港口錨環、降鬼七家城章（套用城池圖示當下的轉換）----
function tkCrUIHit(M,x,y,r){try{const p=M.transformPoint(new DOMPoint(x,y));for(const b of UI){if(!('disabled' in b))continue;if(p.x+r>b.x&&p.x-r<b.x+b.w&&p.y+r>b.y&&p.y-r<b.y+b.h)return true;}}catch(e){}return false;}
function tkCrPost(){if(TKCR.mtT!==G.t||!TKCR.mt||!TKCR.base)return;const K=kuniInit(),L=wmLay(),mt=TKCR.mt;
 ctx.save();ctx.setTransform(TKCR.base);ctx.beginPath();ctx.rect(L.mx,L.my,L.mw,L.mh);ctx.clip();ctx.setTransform(mt);
 let M=null;try{M=TKCR.base.inverse().multiply(mt);}catch(e){}
 const put=(cr,fr,x,y,s)=>{const sz=tkCrZoomSize(s);if(M&&tkCrUIHit(M,x,y,sz*.5))return false;tkCrestDraw(cr,fr,x,y,sz);return true;};
 for(const[i,px,py]of tkCrNodes()){const k=K[i];
  if(typeof WMK!=='undefined'&&WMK[k.n]){if(put(tkCrestOf(i),'square',px-21,py-17,16)){const bx=px-29,by=py-8;ctx.fillStyle='#f0b44c';ctx.beginPath();ctx.arc(bx,by,6.5,0,7);ctx.fill();ctx.strokeStyle='#2a1a10';ctx.lineWidth=1.2;ctx.stroke();txt('市',bx,by+1,10,'#2a1a10','center',900);}}
  if(tkCrHasPort(i)){const sx=px+(px>W/2?-30:30);put(tkCrestOf(i),'anchor',sx,py-56,22);}
  if(k.si>=1&&k.si<=7&&typeof FAM!=='undefined'&&FAM[k.si-1]){const f=FAM[k.si-1],s=tkCrFamSide(px),cx=px+s*46,cy=py-30;const big=typeof artImg==='function'&&artImg('castle_'+f.fi);
   put({m:'lamp',v:f.fi,bg:f.col,fg:'#fff1d2',ac:'#ffd86a'},'disc',big?cx+s*27:cx+s*16,big?cy-45:cy-26,big?22:18);}}
 ctx.restore();}
{const _dw=drawWmap;drawWmap=function(o){try{TKCR.base=ctx.getTransform();}catch(e){}const r=_dw.apply(this,arguments);try{if(G.overlay===o&&G.wm)tkCrPost();}catch(e){console.error('TKCREST post '+e.message);try{ctx.restore();}catch(e2){}}return r;};}
// ---- 天下全圖：國點改成家紋、七家群島加家紋 ----
if(typeof drawWorldAll==='function'){const _wa=drawWorldAll;drawWorldAll=function(o){const r=_wa.apply(this,arguments);
 try{if(G.overlay&&G.overlay.type==='worldall'){const K=kuniInit();K.forEach((k,i)=>{const[x,y]=wPos(i);tkCrestDraw(tkCrestOf(i),'disc',x,y,tkCrZoomSize(20));});
  if(typeof WISL!=='undefined'&&typeof FAM!=='undefined')for(const[fi,x,y]of WISL){const f=FAM[fi];if(f)tkCrestDraw({m:'lamp',v:f.fi,bg:f.col,fg:'#fff1d2',ac:'#ffd86a'},'disc',x+26,y-24,tkCrZoomSize(22));}}}catch(e){console.error('TKCREST world '+e.message);}return r;};}
// ---- 抵達選單：標題旁顯示家紋與家名 ----
{const _ar=drawArrMenu;drawArrMenu=function(o){const r=_ar.apply(this,arguments);
 try{if(G.overlay===o&&o&&o.type==='arrmenu'&&o.i!=null){const k=kuniInit()[o.i];if(k){const cr=tkCrestOf(o.i),title=`抵達${k.n}：要做什麼？`;ctx.font=`900 28px ${FONT}`;const tw=Math.min(W-280,Math.max(120,ctx.measureText(title).width+40));
  const right=UI.some(b=>b.id==='tkrlvis')?606:822,cx=Math.min(124+tw+36,right-90),cy=90;tkCrestDraw(cr,'disc_big',cx,cy,48);
  const lab=(cr.nm||'')+(cr.mn?'・'+cr.mn:'');if(lab){ctx.font=`800 16px ${FONT}`;const lw=Math.min(240,ctx.measureText(lab).width);const lx=Math.max(340+lw/2,cx);fitTxt(lab,lx,138,240,16,'#ffe7b0','center',800);}}}}
 catch(e){console.error('TKCREST arr '+e.message);}return r;};}
// 給其他模組用：取得某國家紋資訊／在任意位置畫家紋
function tkCrestInfo(i){const c=tkCrestOf(i);return c?{name:c.nm||'',mon:c.mn||''}:null;}
