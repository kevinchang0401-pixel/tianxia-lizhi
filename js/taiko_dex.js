// ===== v6.88 CMD-198：兵種圖鑑（CMD-181 名隊兵種卡 28 張，立志錄分頁「兵種圖鑑」）=====
{
let UL=[];try{const x=new XMLHttpRequest();x.open('GET','assets/data/tk/tk_units.json?v=688',false);x.send();if(x.status===200||x.status===0)UL=JSON.parse(x.responseText)||[];}catch(e){console.error('TKDEX '+e.message);}
const DX={sel:0,f:0};
const FIL=['全部','三國','戰國'];
function dxList(){return DX.f?UL.filter(u=>u.w===FIL[DX.f]):UL;}
function dxDraw(o,r){tkPanel(r.x,r.y+18,r.w,r.h-18,'兵種圖鑑');const L=dxList();if(DX.sel>=L.length)DX.sel=0;
 const x0=r.x+26,y0=r.y+62;
 FIL.forEach((n,i)=>button('dxf'+i,x0+i*112,y0-6,100,36,`${n}${i?'':' '+UL.length}`,()=>{DX.f=i;DX.sel=0;SFX.sel();},{size:17,sel:DX.f===i}));
 const gx=x0,gy=y0+44,detW=360,gw=r.w-detW-70,cols=7,gap=8;let cw=Math.floor((gw-gap*(cols-1))/cols),chh=Math.round(cw*4/3);const rows=Math.ceil(L.length/cols),avail=r.h-(gy-r.y)-34;
 if(rows*(chh+gap)>avail){chh=Math.floor(avail/rows)-gap;cw=Math.round(chh*3/4);}
 L.forEach((u,i)=>{const cx=gx+(i%cols)*(cw+gap),cy=gy+Math.floor(i/cols)*(chh+gap),sel=i===DX.sel;
  ctx.save();rr(ctx,cx,cy,cw,chh,8);ctx.clip();ctx.fillStyle='#1a0e20';ctx.fillRect(cx,cy,cw,chh);const im=tkPicImg('assets/unit/'+u.art+'.webp');if(im)tkCover(im,cx,cy,cw,chh,.2);
  ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(cx,cy+chh-20,cw,20);ctx.restore();fitTxt(u.n,cx+cw/2,cy+chh-5,cw-6,13,'#ffe7b0','center',900);
  rr(ctx,cx,cy,cw,chh,8);ctx.lineWidth=sel?4:2;ctx.strokeStyle=sel?'#f0b44c':'rgba(120,100,70,.7)';ctx.stroke();
  UI.push({id:'dxc'+i,x:cx,y:cy,w:cw,h:chh,cb:()=>{DX.sel=i;SFX.sel();}});});
 const u=L[DX.sel];if(!u)return;const dx=r.x+r.w-detW-26,dw=detW,dh=r.h-86;
 rr(ctx,dx,y0-6,dw,dh,12);ctx.fillStyle='rgba(12,8,18,.7)';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='rgba(240,180,76,.45)';ctx.stroke();
 const iw=200,ih=267,ix=dx+dw/2-iw/2,iy=y0+4;ctx.save();rr(ctx,ix,iy,iw,ih,10);ctx.clip();ctx.fillStyle='#1a0e20';ctx.fillRect(ix,iy,iw,ih);const im=tkPicImg('assets/unit/'+u.art+'.webp');if(im)tkCover(im,ix,iy,iw,ih,.2);ctx.restore();rr(ctx,ix,iy,iw,ih,10);ctx.lineWidth=3;ctx.strokeStyle='#f0b44c';ctx.stroke();
 txt(u.n,dx+dw/2,iy+ih+34,28,'#ffe7b0','center',900);
 txt(`${u.w}　${u.t}`,dx+dw/2,iy+ih+62,17,u.w==='三國'?'#9fd8ff':'#ffb38a','center',900);
 tkWrap(u.d,dx+24,iy+ih+92,dw-48,17,'#f3e6c8');}
if(typeof tkReg==='function')tkReg({id:'dex',tab:'兵種圖鑑',icon:'📖',bg:'dlg_hall',draw:dxDraw});
window.__TKDEX=UL.length;
}
