// ===== v6.91 魔王／降臨級妖魔：大地圖與戰鬥的氣勢演出 =====
const TKBF_ART=['boss_oni','boss_umibozu','boss_fox','boss_kaji','boss_onmyoji','boss_eclipse'];
function tkBfArtFor(nm,el){const m={水:'boss_umibozu',火:'boss_kaji',木:'boss_fox',風:'boss_fox',土:'boss_oni',金:'boss_onmyoji',闇:'boss_eclipse',暗:'boss_eclipse'};if(el&&m[el])return m[el];let h=0;for(const ch of String(nm||''))h=(h*31+ch.charCodeAt(0))>>>0;return TKBF_ART[h%TKBF_ART.length];}
// 腳下符陣＋妖焰（畫在人物後面）；s 為縮放，col 主色
function tkBossFx(c,x,y,s,t,col,front){try{c.save();c.translate(x,y);
 if(!front){c.save();c.scale(1,.34);c.rotate(t*.7);c.strokeStyle=col;c.globalAlpha=.8;c.lineWidth=3;c.beginPath();c.arc(0,0,60*s,0,7);c.stroke();c.lineWidth=1.6;c.beginPath();c.arc(0,0,47*s,0,7);c.stroke();
  for(let i=0;i<10;i++){const a=i*Math.PI/5;c.beginPath();c.moveTo(Math.cos(a)*47*s,Math.sin(a)*47*s);c.lineTo(Math.cos(a+.5)*60*s,Math.sin(a+.5)*60*s);c.stroke();}
  c.rotate(-t*1.6);c.globalAlpha=.5;c.setLineDash([6*s,8*s]);c.beginPath();c.arc(0,0,72*s,0,7);c.stroke();c.setLineDash([]);c.restore();}
 if(!front){const dg=c.createRadialGradient(0,-50*s,4*s,0,-50*s,90*s);dg.addColorStop(0,'rgba(10,0,10,.55)');dg.addColorStop(1,'rgba(10,0,10,0)');c.fillStyle=dg;c.beginPath();c.arc(0,-50*s,90*s,0,7);c.fill();}
 c.globalCompositeOperation='lighter';const N=front?10:22;
 for(let i=0;i<N;i++){const ph=((t*(front?.9:1.25))+i/N)%1,a=i/N*Math.PI*2+Math.sin(t*.8+i)*.4,rx=Math.cos(a)*(front?26:38)*s*(1-ph*.4),hy=-(14+ph*(front?140:120))*s,r=((front?9:22)*(1-ph)+4)*s;
  const g=c.createRadialGradient(rx,hy,0,rx,hy,r);g.addColorStop(0,col.replace('rgb(','rgba(').replace(')',','+(.9*(1-ph))+')'));g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(rx,hy,r,0,7);c.fill();}
 c.restore();}catch(e){console.error('TKBF fx '+e.message);}}
function tkBfCol(el){return ({水:'rgb(90,160,255)',木:'rgb(120,230,140)',風:'rgb(120,230,140)',金:'rgb(240,210,120)',闇:'rgb(190,110,255)',暗:'rgb(190,110,255)'})[el]||'rgb(255,90,60)';}
// 大地圖魔王棋子
function tkBfToken(x,y,t,name,el){const col=tkBfCol(el),art=tkBfArtFor(name,el),im=typeof artImg==='function'?artImg(art):null;
 tkBossFx(ctx,x,y+8,.55,t,col,false);const r=25,by=y-26+Math.sin(t*3)*2;
 ctx.save();ctx.shadowColor=col;ctx.shadowBlur=18+8*Math.sin(t*4);ctx.fillStyle='#140a10';ctx.beginPath();ctx.arc(x,by,r+4,0,7);ctx.fill();ctx.restore();
 // 角
 ctx.fillStyle='#e8d8b0';for(const sd of[-1,1]){ctx.beginPath();ctx.moveTo(x+sd*14,by-r+6);ctx.quadraticCurveTo(x+sd*30,by-r-6,x+sd*22,by-r-22);ctx.quadraticCurveTo(x+sd*20,by-r-4,x+sd*6,by-r+2);ctx.fill();ctx.strokeStyle='#2a1010';ctx.lineWidth=1.5;ctx.stroke();}
 ctx.save();ctx.beginPath();ctx.arc(x,by,r,0,7);ctx.clip();if(im){const iw=im.naturalWidth,ih=im.naturalHeight,sz=Math.min(iw,ih)*.62;ctx.drawImage(im,(iw-sz)/2,ih*.06,sz,sz,x-r,by-r,r*2,r*2);}else{ctx.fillStyle='#3a0a14';ctx.fillRect(x-r,by-r,r*2,r*2);}
 ctx.fillStyle=`rgba(120,0,20,${.15+.12*Math.sin(t*5)})`;ctx.fillRect(x-r,by-r,r*2,r*2);ctx.restore();
 ctx.lineWidth=3;ctx.strokeStyle='#ffcf4a';ctx.beginPath();ctx.arc(x,by,r,0,7);ctx.stroke();ctx.lineWidth=1.5;ctx.strokeStyle=col;ctx.beginPath();ctx.arc(x,by,r+4,0,7);ctx.stroke();
 tkBossFx(ctx,x,y+8,.45,t,col,true);
 ctx.font=`900 14px ${FONT}`;const lab='大魔王・'+name,w=ctx.measureText(lab).width+20;rr(ctx,x-w/2,y+12,w,22,6);ctx.fillStyle='rgba(60,6,14,.92)';ctx.fill();ctx.strokeStyle='#ffcf4a';ctx.lineWidth=1.5;ctx.stroke();txt(lab,x,y+28,14,'#ffe9b0','center',900);}
try{if(typeof npcDraw==='function'){const _bfNd=npcDraw;npcDraw=function(w,L,t){const bo=w&&w.bo;if(!bo||bo.dead)return _bfNd.apply(this,arguments);
  let r;w.bo=null;try{r=_bfNd.apply(this,arguments);}finally{w.bo=bo;}
  try{const[x,y]=L.U(bo.nx,bo.ny);tkBfToken(x,y,t,bo.d[0],bo.d[2]);}catch(e){console.error('TKBF tok '+e.message);}return r;};}}catch(e){console.error('TKBF hook '+e.message);}
