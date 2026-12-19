// ================= 3D 場景（three.js） =================
let R=null;
function glInit(){if(R)return R;if(!window.THREE)return null;try{const T=THREE;
 const renderer=new T.WebGLRenderer({canvas:glc,antialias:true,powerPreference:'high-performance'});
 const pr0=Math.min(window.devicePixelRatio||1,1.6);renderer.setPixelRatio(pr0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const scene=new T.Scene();const camera=new T.PerspectiveCamera(36,W/H,10,6000);
 const grad=new T.DataTexture(new Uint8Array([110,110,110,255,185,185,185,255,255,255,255,255]),3,1,T.RGBAFormat);grad.needsUpdate=true;grad.minFilter=grad.magFilter=T.NearestFilter;
 R={T,renderer,scene,camera,grad,pr:pr0,world:null,mats:{},outline:new T.MeshBasicMaterial({color:0x1c1222,side:T.BackSide}),tex:{},v3:new T.Vector3()};resize();return R;}catch(e){console.warn('WebGL 無法啟用',e);R=null;return null;}}
function M(col,emi){const k=col+'|'+(emi||'');if(R.mats[k])return R.mats[k];const o={color:new R.T.Color(col),gradientMap:R.grad};if(emi)o.emissive=new R.T.Color(emi);return R.mats[k]=new R.T.MeshToonMaterial(o);}
function inflate(g,d){g=g.index?g.toNonIndexed():g.clone();g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+n.getX(i)*d,p.getY(i)+n.getY(i)*d,p.getZ(i)+n.getZ(i)*d);return g;}
// 小零件
function part(parent,geo,col,x,y,z,o={}){const T=R.T;const m=new T.Mesh(geo,o.mat||M(col,o.emi));m.position.set(x,y,z);if(o.rx)m.rotation.x=o.rx;if(o.ry)m.rotation.y=o.ry;if(o.rz)m.rotation.z=o.rz;if(o.s)m.scale.set(o.s[0],o.s[1],o.s[2]);m.castShadow=o.shadow!==false;m.receiveShadow=true;if(o.noOutline)m.userData.noOutline=1;parent.add(m);
 if(o.outline!==false&&!o.noOutline){const om=new T.Mesh(inflate(geo,o.ol||1.1),R.outline);m.add(om);}return m;}
const GEO={};function geo(k,f){return GEO[k]||(GEO[k]=f());}
function glowTex(col){const k='g'+col;if(R.tex[k])return R.tex[k];const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,col);gr.addColorStop(.35,col.replace(')',',.45)').replace('rgb','rgba'));gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return R.tex[k]=new R.T.CanvasTexture(c);}
function glow(parent,col,x,y,z,size){const sp=new R.T.Sprite(new R.T.SpriteMaterial({map:glowTex(col),blending:R.T.AdditiveBlending,depthWrite:false,transparent:true}));sp.position.set(x,y,z);sp.scale.set(size,size,1);parent.add(sp);return sp;}
function blobTex(){if(R.tex.blob)return R.tex.blob;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.45)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return R.tex.blob=new R.T.CanvasTexture(c);}
function blob(parent,r){const m=new R.T.Mesh(geo('plane1',()=>new R.T.PlaneGeometry(1,1)),new R.T.MeshBasicMaterial({map:blobTex(),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.scale.set(r*2,r*2,1);m.position.y=.8;parent.add(m);return m;}
// 角色模型（卡通渲染＋描邊）
function shadeHex(h,k){const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const f=v=>Math.max(0,Math.min(255,Math.round(k<0?v*(1+k):v+(255-v)*k)));return '#'+[f(r),f(g),f(b)].map(v=>v.toString(16).padStart(2,'0')).join('');}
function chibi(d,opt={}){const T=R.T;const g=new T.Group();const body=new T.Group();g.add(body);const s=d.big||1;body.scale.set(s,s,s);
 const skin='#f7dcc0';const cyl=(a,b,h,n=14)=>new T.CylinderGeometry(a,b,h,n);const sph=(r,w=18,hh=14)=>new T.SphereGeometry(r,w,hh);
 // 腿與腳
 const legL=new T.Group(),legR=new T.Group();legL.position.set(-5,16,0);legR.position.set(5,16,0);body.add(legL,legR);
 for(const L of[legL,legR]){part(L,geo('leg',()=>cyl(3.4,3,14)),d.leg||'#2a2030',0,-7,0);part(L,geo('foot',()=>new T.BoxGeometry(6.5,4,9)),'#f4ece0',0,-14,1.5);}
 // 下襬
 part(body,geo('skirt',()=>cyl(10.5,15.5,18,16)),d.col,0,22,0);
 part(body,geo('skirtHem',()=>cyl(15.8,16,2.2,16)),d.col2,0,13.6,0,{outline:false});
 // 上身
 part(body,geo('torso',()=>cyl(8.8,11,16,16)),d.col,0,37,0);
 part(body,geo('sash',()=>cyl(11.7,11.9,5,16)),d.col2,0,31.5,0);
 part(body,geo('knot',()=>new T.BoxGeometry(9,6,5)),d.col2,0,31.5,-11.5);
 part(body,geo('collar',()=>new T.BoxGeometry(3,10,1.5)),d.inner,-2.6,41,9.4,{rz:.35,outline:false});part(body,geo('collar',()=>0),d.inner,2.6,41,9.4,{rz:-.35,outline:false});
 // 手臂（寬袖）
 const armL=new T.Group(),armR=new T.Group();armL.position.set(-10.5,44,0);armR.position.set(10.5,44,0);body.add(armL,armR);
 for(const [A,sg] of[[armL,-1],[armR,1]]){A.rotation.z=sg*.28;part(A,geo('sleeve',()=>cyl(4.2,7.5,16,12)),d.col,0,-8,0);part(A,geo('cuff',()=>cyl(7.6,7.6,1.6,12)),d.inner,0,-16,0,{outline:false});part(A,geo('hand',()=>sph(3.4,10,8)),skin,0,-19,0);}
 // 頭
 const head=new T.Group();head.position.y=62;body.add(head);
 part(head,geo('head',()=>sph(16.5,24,18)),skin,0,0,0,{s:[1,.96,.96]});
 // 眼睛
 for(const sx of[-1,1]){part(head,geo('eye',()=>sph(2.9,12,10)),'#1e1218',sx*6,-.5,14.2,{s:[.7,1.25,.45],outline:false});
  part(head,geo('iris',()=>sph(1.9,10,8)),d.iris||'#6a3a2a',sx*6,-1.4,15.1,{s:[.8,1.1,.4],outline:false,mat:new T.MeshBasicMaterial({color:d.iris||'#6a3a2a'})});
  part(head,geo('hl',()=>sph(.95,8,6)),'#ffffff',sx*6-.6,1.2,15.6,{outline:false,mat:new T.MeshBasicMaterial({color:'#ffffff'})});
  part(head,geo('blush',()=>sph(2.4,10,6)),'#ff9aa0',sx*10.2,-5.5,12.2,{s:[1.2,.5,.3],outline:false,mat:new T.MeshBasicMaterial({color:'#ffb0b0',transparent:true,opacity:.7})});
  part(head,geo('brow',()=>new T.BoxGeometry(4.4,.9,.8)),d.hair,sx*6.2,5.4,15,{rz:-sx*.15,outline:false});}
 part(head,geo('mouth',()=>new T.BoxGeometry(2.6,.9,.8)),'#8a3a3a',0,-7.2,15.6,{outline:false});
 // 頭髮
 const hair=d.hair,hm={ol:.9};
 const cap=geo('cap',()=>new T.SphereGeometry(17.8,24,16,0,Math.PI*2,0,Math.PI*.56));
 if(d.style!=='cap'&&d.style!=='topknot')part(head,cap,hair,0,1.2,-1.2,{rx:-.18,...hm});
 const bang=geo('bang',()=>new T.ConeGeometry(3.6,10,6));
 const bangs=(n,spread,y=9)=>{for(let i=0;i<n;i++){const x=(i-(n-1)/2)*spread;part(head,bang,hair,x,y,13.2,{rx:Math.PI+.45,rz:-x*.03,outline:false});}};
 if(d.style==='pony'){bangs(5,4.6);part(head,geo('back',()=>sph(16,18,14)),hair,0,-3,-5,{s:[1.02,1.1,.9]});const pt=new T.Group();pt.position.set(0,4,-15);head.add(pt);pt.rotation.x=.9;part(pt,geo('pony',()=>cyl(5,1.5,34,10)),hair,0,-16,0);part(head,geo('ribbon',()=>new T.BoxGeometry(12,5,3)),'#ff4a5a',0,5,-17,{ry:.0});g.userData.pony=pt;}
 else if(d.style==='spiky'){bangs(4,5.5);const sp=geo('spike',()=>new T.ConeGeometry(5,15,5));for(let i=0;i<8;i++){const a=i/8*Math.PI*2;part(head,sp,hair,Math.cos(a)*11,9+Math.sin(a*2)*2,Math.sin(a)*11-4,{rx:Math.sin(a)*-.9,rz:-Math.cos(a)*.9,ol:.8});}part(body,geo('scarf',()=>new T.TorusGeometry(9.5,2.6,8,18)),'#e8eef8',0,46.5,0,{rx:Math.PI/2});}
 else if(d.style==='bob'){bangs(5,4.6,8);part(head,geo('bob',()=>sph(17.5,20,14)),hair,0,-4,-2,{s:[1.08,1.05,1]});part(head,geo('band',()=>new T.TorusGeometry(17.4,1.5,6,24)),'#9ae060',0,6,0,{rx:Math.PI/2-.25,outline:false});}
 else if(d.style==='cap'){part(head,cap,hair,0,0,-1.5,{rx:-.1,...hm});part(head,geo('hat',()=>cyl(13,17.5,9,18)),d.col2,0,15,-1,{rx:-.12});part(head,geo('hatTop',()=>new T.ConeGeometry(13,12,18)),d.col2,0,25,-2,{rx:-.12});part(head,geo('hatGem',()=>sph(2.4,8,6)),'#ffe08a',0,15.5,15.2,{outline:false,emi:'#806010'});part(head,geo('beard',()=>new T.ConeGeometry(5,10,8)),hair,0,-17,9,{rx:Math.PI+.25});}
 else if(d.style==='short'){bangs(4,5.2);for(let i=0;i<6;i++){const a=-1.2+i*.48;part(head,geo('spike2',()=>new T.ConeGeometry(4,11,5)),hair,Math.sin(a)*12,14,Math.cos(a)*-6,{rx:-.5,rz:-Math.sin(a)*.7,ol:.8});}part(head,geo('hband',()=>new T.TorusGeometry(17,1.8,6,24)),d.col2,0,5,0,{rx:Math.PI/2-.15,outline:false});}
 else if(d.style==='topknot'){part(head,geo('cap2',()=>new T.SphereGeometry(17.4,22,14,0,Math.PI*2,0,Math.PI*.42)),hair,0,1,-2,{rx:-.3});part(head,geo('knot2',()=>cyl(3.5,4.5,9,10)),hair,0,20,-6,{rx:-.4});part(head,geo('bandG',()=>new T.TorusGeometry(17,2,6,24)),'#e8e0d0',0,4,0,{rx:Math.PI/2-.1,outline:false});}
 else if(d.style==='elder'){part(head,cap,hair,0,1.2,-1.2,{rx:-.18,...hm});part(head,geo('beardL',()=>new T.ConeGeometry(7,22,10)),hair,0,-18,8,{rx:Math.PI+.2});}
 else if(d.style==='straw'){part(head,cap,hair,0,1.2,-1.2,{rx:-.18,...hm});part(head,geo('straw',()=>new T.ConeGeometry(30,14,20)),'#d8b060',0,18,0);}
 else if(d.style==='long'){part(head,cap,hair,0,1.2,-1.2,{rx:-.18,...hm});bangs(5,4.6);part(head,geo('longB',()=>cyl(15,11,44,16,1)),hair,0,-20,-9,{rx:.12});for(const sx of[-1,1])part(head,geo('longS',()=>new T.BoxGeometry(5,26,7)),hair,sx*15,-12,3);part(head,geo('kanz',()=>cyl(.8,.8,18,6)),'#e8c050',-10,16,-4,{rz:.9,outline:false});part(head,geo('flower',()=>sph(4.2,10,8)),'#ff8ab0',-12,12,4,{outline:false});part(head,geo('flower2',()=>sph(1.6,8,6)),'#fff0a0',-12,12.5,7.6,{outline:false});}
  else if(d.style==='buns'){part(head,cap,hair,0,1.2,-1.2,{rx:-.18,...hm});bangs(5,4.6);for(const sx of[-1,1])part(head,geo('bun',()=>sph(6,12,10)),hair,sx*12,14,-4);}
 // 武器
 const wp=d.wpn;
 if(wp==='katana'){const k=new T.Group();k.position.set(-12,30,2);k.rotation.set(0,0,-1.2);body.add(k);part(k,geo('saya',()=>new T.BoxGeometry(2.6,40,3.4)),'#2a1a20',0,0,0);part(k,geo('tsuba',()=>cyl(3.8,3.8,1.2,10)),'#e0b84a',0,20,0);part(k,geo('tsuka',()=>new T.BoxGeometry(2.6,11,3)),'#c8323c',0,26,0);}
 if(wp==='spear'){const k=new T.Group();k.position.set(0,40,-13);k.rotation.set(0,0,.5);body.add(k);part(k,geo('shaft',()=>cyl(1.3,1.3,110,8)),'#6a4a2a',0,0,0);part(k,geo('blade',()=>new T.ConeGeometry(3.2,16,4)),'#dfe8f0',0,62,0);part(k,geo('tassel',()=>sph(3,8,6)),'#7fc4ff',0,52,0);}
 if(wp==='bow'){const k=new T.Group();k.position.set(0,40,-12);k.rotation.set(0,Math.PI/2,.35);body.add(k);part(k,geo('bow',()=>new T.TorusGeometry(26,1.5,6,24,Math.PI*1.1)),'#8a5a2a',0,0,0,{rz:-Math.PI*.05});part(k,geo('quiver',()=>cyl(4,3.5,26,10)),'#5a3a24',8,-4,0);}
 if(wp==='staff'){const k=new T.Group();armR.add(k);k.position.set(0,-19,3);k.rotation.set(.0,0,-.28);part(k,geo('staff',()=>cyl(1.4,1.4,84,8)),'#4a3020',0,14,0);part(k,geo('orb',()=>sph(4.4,12,10)),'#ffe08a',0,58,0,{emi:'#a08020',outline:false});glow(k,'rgb(255,220,120)',0,58,0,40);part(k,geo('ring',()=>new T.TorusGeometry(7,.8,6,18)),'#d8a040',0,58,0,{outline:false});}
 if(wp==='fist'){for(const A of[armL,armR])part(A,geo('gaunt',()=>sph(5.4,12,10)),'#a8a8b8',0,-19,0);}
 if(wp==='hammer'){const k=new T.Group();k.position.set(0,44,-13);k.rotation.set(0,0,.6);body.add(k);part(k,geo('hshaft',()=>cyl(1.8,1.8,60,8)),'#5a3a20',0,0,0);part(k,geo('hhead',()=>cyl(8,8,22,12)),'#4a4a52',0,30,0,{rz:Math.PI/2});part(k,geo('hband',()=>cyl(8.6,8.6,3,12)),'#c8a040',6,30,0,{rz:Math.PI/2,outline:false});}
 if(wp==='cannon'){const k=new T.Group();k.position.set(13,36,4);k.rotation.set(Math.PI/2-.15,0,0);body.add(k);part(k,geo('cbar',()=>cyl(5.2,6.4,50,14)),'#a07a3a',0,6,0);part(k,geo('cmz',()=>cyl(7.2,7.2,6,14)),'#e0b84a',0,32,0);part(k,geo('cbase',()=>new T.BoxGeometry(9,14,9)),'#6a3a20',0,-18,0);part(k,geo('chorn',()=>new T.ConeGeometry(2.4,8,6)),'#e0b84a',0,20,6,{rx:.6,outline:false});}
  if(wp==='fans'){for(const [A,sg] of[[armL,-1],[armR,1]]){const k=new T.Group();A.add(k);k.position.set(sg*2,-21,4);k.rotation.set(.2,0,sg*.4);part(k,geo('fan',()=>new T.CylinderGeometry(15,15,1.2,14,1,false,-1.3,2.6)),'#f0c040',0,0,0,{rx:Math.PI/2,ol:.6});part(k,geo('fanIn',()=>new T.CylinderGeometry(9,9,1.5,10,1,false,-1.3,2.6)),'#2a9a9a',0,0,.2,{rx:Math.PI/2,outline:false});}}
  if(wp==='pack'){part(body,geo('pack',()=>new T.BoxGeometry(20,24,11)),'#8a6a3a',0,40,-15);part(body,geo('packT',()=>new T.BoxGeometry(22,5,13)),'#c8a060',0,54,-15,{outline:false});}
  if(wp==='cane'){const k=new T.Group();armR.add(k);k.position.set(0,-19,2);part(k,geo('cane',()=>cyl(1.3,1.3,52,6)),'#6a4a2a',0,-4,0);}
 if(wp==='apron'){part(body,geo('apron',()=>new T.BoxGeometry(18,22,1.5)),'#6a4a30',0,26,11.5);}
 if(opt.hero){for(const ch of body.children)if(ch!==legL&&ch!==legR)ch.position.y+=11;for(const L of[legL,legR]){L.position.y=27;L.scale.y=1.8;}head.scale.setScalar(.8);head.position.y-=3;
   for(const [A,sg] of[[armL,-1],[armR,1]])part(A,geo('sode',()=>new T.BoxGeometry(11,10,10)),shadeHex(d.col2,-.3),sg*1.5,-2,0,{rz:-sg*.15});
   part(body,geo('dou',()=>cyl(11.6,12.4,13,16)),shadeHex(d.col,-.25),0,48,0,{ol:.9});for(let i=0;i<6;i++){const a=i/6*Math.PI*2;part(body,geo('kusa',()=>new T.BoxGeometry(9,11,2.4)),shadeHex(d.col2,-.35),Math.sin(a)*15,31,Math.cos(a)*15,{ry:a,rx:.18,ol:.7});}
   part(body,geo('scarf',()=>new T.BoxGeometry(6,26,1.4)),'#f4f0e6',-6,46,-13,{rx:.5,rz:.2,outline:false});g.scale.setScalar(1.12);}
  g.userData.legL=legL;g.userData.legR=legR;g.userData.armL=armL;g.userData.armR=armR;g.userData.body=body;
 if(opt.shadow!==false){g.add(blob(new T.Group(),0));}
 g.traverse(o=>{if(o.isMesh&&o.material!==R.outline)o.castShadow=true;});
 return g;}
function animChibi(g,t,moving){const u=g.userData;const sw=moving?Math.sin(t*12)*.7:0;u.legL.rotation.x=sw;u.legR.rotation.x=-sw;u.armL.rotation.x=-sw*.8;u.armR.rotation.x=sw*.8;u.body.position.y=moving?Math.abs(Math.sin(t*12))*2.4:Math.sin(t*2.4)*.6;if(u.pony)u.pony.rotation.x=.9+Math.sin(t*(moving?12:3))*.12;}
// 敵人看板（使用原創 2D 妖怪圖）
function enemyTex(draw,elem){const k='e'+draw+elem;if(R.tex[k])return R.tex[k];const c=document.createElement('canvas');c.width=300;c.height=330;const g=c.getContext('2d');drawEnemy(g,{draw,elem,alpha:1,flash:0},150,318,1.15,0,-1,true);const tx=new R.T.CanvasTexture(c);return R.tex[k]=tx;}
function enemySprite(draw,elem,size){const sp=new R.T.Sprite(new R.T.SpriteMaterial({map:enemyTex(draw,elem),transparent:true,alphaTest:.05}));sp.center.set(.5,.03);sp.scale.set(100*size,110*size,1);return sp;}
// 障礙物原型
function protoFor(th,kind){const T=R.T;const g=new T.Group();const cyl=(a,b,h,n=10)=>new T.CylinderGeometry(a,b,h,n);
 if((th==='world'||th==='home')&&kind==='tall'){part(g,cyl(4,5,24,8),'#5a3a2a',0,12,0);for(let i=0;i<3;i++)part(g,new T.ConeGeometry(24-i*6,26,8),['#2f5a32','#3a6a3a','#467a44'][i],0,30+i*16,0,{ol:1.2});return g;}
 if(kind==='hedge'){part(g,new T.BoxGeometry(48,26,46),'#3f7a34',0,13,0,{ol:1.2});for(let i=0;i<3;i++)part(g,new T.IcosahedronGeometry(13,1),'#4a8a3a',-14+i*14,28,0);return g;}
 if(kind==='sakura'){part(g,cyl(4,5.5,46),'#5a3a2a',0,23,0);[[0,64,0,26],[-17,52,6,17],[17,54,-4,18],[4,50,15,15],[-6,74,-6,16]].forEach(([x,y,z,r])=>part(g,new T.IcosahedronGeometry(r,1),'#f6b6cf',x,y,z,{ol:1.4}));return g;}
 if(kind==='lantern'){part(g,new T.BoxGeometry(26,7,26),'#8a8a8a',0,3.5,0);part(g,cyl(4.5,5.5,30,8),'#9a9a9a',0,22,0);part(g,new T.BoxGeometry(20,15,20),'#8a8a8a',0,44,0);part(g,new T.BoxGeometry(12,9,21),'#ffd27a',0,44,0,{emi:'#c08020',outline:false});part(g,new T.ConeGeometry(19,12,4),'#6a6a6a',0,57,0,{ry:Math.PI/4});return g;}
 if(th==='bamboo'||kind==='bwall'){for(let i=0;i<3;i++){const x=(i-1)*13,z=(i%2)*10-5,h=66+i*14;part(g,cyl(4,4.3,h,8),i%2?'#4f9a52':'#62b060',x,h/2,z,{ol:.9});for(let k=1;k<4;k++)part(g,cyl(4.8,4.8,2.2,8),'#2f6a32',x,h*k/4,z,{outline:false});part(g,new T.ConeGeometry(10,26,5),'#6ac060',x+6,h-6,z,{rz:-.9,ol:.8});part(g,new T.ConeGeometry(9,22,5),'#5ab050',x-6,h-24,z,{rz:.9,ol:.8});}return g;}
 if(th==='coral'){part(g,new T.DodecahedronGeometry(17,0),'#8a7e6e',0,8,0,{s:[1.4,.7,1.2],ol:1.2});const cc=['#ff6a6a','#ff9a5a','#f070a8','#ff6a6a','#ffb060'];for(let i=0;i<5;i++){const a=i/5*6.28,x=Math.cos(a)*8,z=Math.sin(a)*8;part(g,cyl(2.4,3.6,30,6),cc[i],x,26,z,{rz:Math.cos(a)*.4,rx:Math.sin(a)*.4,ol:.8});part(g,new T.SphereGeometry(4,8,6),cc[i],x*2.1,42,z*2.1,{ol:.8});part(g,cyl(1.6,2.2,14,5),cc[i],x*1.6+3,34,z*1.6,{rz:-.9,outline:false});}part(g,new T.SphereGeometry(5,8,6),'#ffffff',12,14,8,{outline:false});return g;}
  if(th==='sakura'){if(kind==='bwall'){part(g,new T.BoxGeometry(46,24,46),'#4a7a3a',0,12,0,{ol:1.2});for(let i=0;i<4;i++)part(g,new T.IcosahedronGeometry(12,1),i%2?'#ffc0d8':'#f6a8c8',-15+i*10,28,(i%2)*8-4);return g;}return protoFor('town','sakura');}
  if(th==='roots'){if(kind==='bwall'){for(let i=0;i<3;i++){const x=(i-1)*15,z=(i%2)*12-6;part(g,cyl(9,12,74,9),'#5a3e28',x,37,z,{ol:1.1});part(g,new T.IcosahedronGeometry(20,0),i%2?'#2f5a2a':'#3a6a30',x,78,z,{ol:1.2});}part(g,new T.DodecahedronGeometry(12,0),'#5a7a4a',8,6,14);return g;}
   part(g,cyl(11,15,66,10),'#6a4a30',0,33,0,{ol:1.2});for(let i=0;i<4;i++){const a=i/4*6.28+.4;part(g,new T.ConeGeometry(6,22,5),'#5a3e28',Math.cos(a)*14,6,Math.sin(a)*14,{rz:Math.cos(a)*1.1,rx:-Math.sin(a)*1.1,outline:false});}
   part(g,new T.TorusGeometry(13.5,2.6,6,18),'#e0c488',0,40,0,{rx:Math.PI/2,ol:.6});for(let i=0;i<4;i++){const a=i/4*6.28+.8;part(g,new T.BoxGeometry(4,10,1),'#ffffff',Math.cos(a)*15,32,Math.sin(a)*15,{ry:-a,outline:false});}
   [[0,72,0,24],[-14,64,8,16],[14,66,-6,17]].forEach(([x,y,z,r])=>part(g,new T.IcosahedronGeometry(r,1),'#2f5a2a',x,y,z,{ol:1.3}));part(g,new T.DodecahedronGeometry(7,0),'#5a8a3a',-12,4,12,{outline:false});return g;}
  if(th==='lava'){part(g,new T.DodecahedronGeometry(24,0),'#3a2622',0,22,0,{s:[1,1.7,1],ol:1.3});part(g,new T.DodecahedronGeometry(13,0),'#4a302a',16,10,10,{ol:1.1});part(g,new T.BoxGeometry(3,26,3),'#ff6a1a',-6,30,17,{emi:'#ff4a10',outline:false,rz:.3});return g;}
 if(th==='snow'){part(g,cyl(4,5,20,8),'#5a3a2a',0,10,0);for(let i=0;i<3;i++){part(g,new T.ConeGeometry(30-i*7,34,9),'#2f5f50',0,32+i*22,0,{ol:1.2});part(g,new T.ConeGeometry(22-i*6,14,9),'#f4f8ff',0,44+i*22,0,{outline:false});}return g;}
 if(th==='temple'){part(g,new T.BoxGeometry(26,70,26),'#3a2a52',0,35,0,{ol:1.3});part(g,new T.BoxGeometry(34,8,34),'#e8c050',0,72,0);part(g,new T.BoxGeometry(34,8,34),'#e8c050',0,4,0);part(g,new T.ConeGeometry(5,14,6),'#c880ff',0,84,0,{emi:'#8a30ff',outline:false});return g;}
 return g;}
function wallProto(th){const T=R.T;const g=new T.Group();
 if(th==='world'){part(g,new T.ConeGeometry(34,90,7),'#6a7a58',0,45,0,{ol:1.2});part(g,new T.ConeGeometry(11,28,7),'#f4f6f8',0,76,0,{outline:false});return g;}
 if(th==='home'){part(g,new T.BoxGeometry(48,34,10),'#8a6440',0,17,0,{ol:1.1});part(g,new T.BoxGeometry(52,5,14),'#3a2a22',0,36,0,{outline:false});return g;}
 if(th==='town')return protoFor(th,'hedge');
 if(th==='bamboo')return protoFor('bamboo','bwall');
  if(th==='sakura'||th==='roots')return protoFor(th,'bwall');
  if(th==='coral'){part(g,new T.DodecahedronGeometry(28,0),'#7a6e60',0,26,0,{s:[1,1.5,1],ol:1.3});for(let i=0;i<5;i++)part(g,new T.SphereGeometry(3.4,8,6),'#f0ece0',-12+i*6,20+i*7,22,{outline:false});part(g,new T.ConeGeometry(5,34,5),'#3a8a4a',18,17,12,{outline:false});part(g,new T.ConeGeometry(4,26,5),'#4a9a5a',22,13,4,{rz:-.2,outline:false});return g;}
 if(th==='lava'){part(g,new T.DodecahedronGeometry(30,0),'#2a1a18',0,30,0,{s:[1,1.6,1],ol:1.3});return g;}
 if(th==='snow'){part(g,new T.DodecahedronGeometry(28,0),'#b8d0e8',0,22,0,{s:[1,1.3,1]});part(g,new T.ConeGeometry(12,50,6),'#cfe8ff',10,40,6,{emi:'#204060',ol:1});return g;}
 part(g,new T.BoxGeometry(48,56,48),'#241a34',0,28,0,{ol:1});part(g,new T.BoxGeometry(50,6,50),'#c8a040',0,56,0,{outline:false});return g;}
function instance(proto,mats,group){const T=R.T;proto.updateMatrixWorld(true);const list=[];proto.traverse(o=>{if(o.isMesh)list.push(o);});
 for(const m of list){const isOl=m.material===R.outline;const g=m.geometry.clone().applyMatrix4(m.matrixWorld);const im=new T.InstancedMesh(g,m.material,mats.length);mats.forEach((mt,i)=>im.setMatrixAt(i,mt));im.castShadow=!isOl;im.receiveShadow=!isOl;group.add(im);}}
function tf(x,y,z,ry,s){const T=R.T;return new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),new T.Vector3(s,s,s));}
const THEME3D={town:{bg:'#f0c890',fog:'#e8c39a',sky:'#fff0d8',gnd:'#5a6a3a',sun:'#fff2dc',si:1,hi:.75,pc:'#ffc8dc',pt:'petal'},
 world:{bg:'#bcd8ea',fog:'#c6dcea',sky:'#ffffff',gnd:'#4a6a3a',sun:'#fff6e0',si:1,hi:.8,pc:'#ffffff',pt:'petal'},
 home:{bg:'#f0d0a0',fog:'#ecc8a0',sky:'#fff4e0',gnd:'#5a6a3a',sun:'#fff2dc',si:1,hi:.78,pc:'#ffe0b0',pt:'fly'},
 bamboo:{bg:'#a8d8b8',fog:'#9cc9a8',sky:'#e8fff0',gnd:'#2a4a28',sun:'#fffbe8',si:.95,hi:.75,pc:'#f4ff9a',pt:'fly'},
 lava:{bg:'#3a0c08',fog:'#4a1008',sky:'#ff9a6a',gnd:'#2a0a0a',sun:'#ffb080',si:.8,hi:.8,pc:'#ff8a2a',pt:'ember'},
 snow:{bg:'#7f9cc8',fog:'#a8c0e0',sky:'#e8f0ff',gnd:'#6a7a9a',sun:'#e8f0ff',si:.85,hi:.85,pc:'#ffffff',pt:'snow'},
 coral:{bg:'#7ac4d4',fog:'#86ccd8',sky:'#f0fdff',gnd:'#a89870',sun:'#fff6e0',si:.95,hi:.8,pc:'#e0fbff',pt:'ember'},
  sakura:{bg:'#f0c8d8',fog:'#ecc6d4',sky:'#fff4f8',gnd:'#5a6a3a',sun:'#fff4e8',si:1,hi:.75,pc:'#ffb6d0',pt:'petal'},
  roots:{bg:'#3a5a4a',fog:'#40604e',sky:'#d8f0d8',gnd:'#1e2a1a',sun:'#fff0c8',si:.8,hi:.8,pc:'#c8ff80',pt:'fly'},
  temple:{bg:'#160c26',fog:'#1e1232',sky:'#a888e0',gnd:'#2a1a3a',sun:'#c0a0ff',si:.75,hi:.85,pc:'#c890ff',pt:'wisp'}};
function build3D(m){if(!glInit())return;const T=R.T,scene=R.scene;
 if(R.world){scene.remove(R.world);R.world.traverse(o=>{if(o.isInstancedMesh)o.dispose&&o.dispose();if(o.geometry&&!Object.values(GEO).includes(o.geometry))o.geometry.dispose();});}
 if(R.groundTex)R.groundTex.dispose();
 const th=THEME3D[m.theme];const world=new T.Group();R.world=world;scene.add(world);
 scene.background=new T.Color(th.bg);scene.fog=new T.Fog(th.fog,900,2100);
 const hemi=new T.HemisphereLight(th.sky,th.gnd,th.hi);world.add(hemi);
 const sun=new T.DirectionalLight(th.sun,th.si);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);const sc=sun.shadow.camera;sc.left=-700;sc.right=700;sc.top=700;sc.bottom=-700;sc.near=10;sc.far=2400;sun.shadow.bias=-.0015;world.add(sun);world.add(sun.target);R.sun=sun;
 // 地面
 const tex=new T.CanvasTexture(m.groundCanvas);tex.anisotropy=Math.min(8,R.renderer.capabilities.getMaxAnisotropy());R.groundTex=tex;
 const gw=m.w*TS,gh=m.h*TS;const ground=new T.Mesh(new T.PlaneGeometry(gw,gh),new T.MeshLambertMaterial({map:tex}));ground.rotation.x=-Math.PI/2;ground.position.set(gw/2,0,gh/2);ground.receiveShadow=true;world.add(ground);
 const outer=new T.Mesh(new T.PlaneGeometry(9000,9000),new T.MeshLambertMaterial({color:new T.Color(th.gnd)}));outer.rotation.x=-Math.PI/2;outer.position.set(gw/2,-2,gh/2);world.add(outer);
 // 障礙物（instanced）
 const rng=mulberry(7+m.id);const tall=[],walls=[],flats=[],sak=[],lan=[];
 for(const o of m.obs){if(o.kind==='tall')tall.push(tf(o.x+24,0,o.y+24,rng()*6.28,.85+rng()*.35));else if(o.kind==='flat')flats.push(o);else if(o.kind==='sakura')sak.push(tf(o.x+24,0,o.y+24,rng()*6.28,.9+rng()*.3));else if(o.kind==='lantern')lan.push(tf(o.x+24,0,o.y+24,0,1));}
 for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.tiles[y*m.w+x]===2)walls.push(tf(x*TS+24,0,y*TS+24,rng()*6.28*(m.theme==='temple'||m.theme==='home'?0:1),m.theme==='temple'||m.theme==='home'?1:.9+rng()*.35));
 if(tall.length)instance(protoFor(m.theme,'tall'),tall,world);if(walls.length)instance(wallProto(m.theme),walls,world);if(sak.length)instance(protoFor('town','sakura'),sak,world);if(lan.length){instance(protoFor('town','lantern'),lan,world);for(const o of m.obs)if(o.kind==='lantern')glow(world,'rgb(255,200,110)',o.x+24,44,o.y+24,90);}
 // 平面障礙（水池／熔岩／冰面／深淵）
 if(flats.length){const fcol={world:['#3a8cc4','#86cdea'],coral:['#2a98c0','#8ae0f4'],sakura:['#5a9ac8','#ffc0d8'],roots:['#24503e','#4a8a5a'],bamboo:['#3a7ab0','#2a5a8a'],lava:['#ff7a1a','#ffd04a'],snow:['#a8d0f0','#e8f6ff'],temple:['#0a0614','#6a3a9a']}[m.theme];const fm=[];for(const o of flats)fm.push(tf(o.x+24,1.2,o.y+24,0,1));
  const pg=new T.Group();const pm=new T.Mesh(new T.CylinderGeometry(22,22,2,18),m.theme==='lava'?new T.MeshBasicMaterial({color:fcol[0]}):M(fcol[0]));pg.add(pm);const pm2=new T.Mesh(new T.CylinderGeometry(12,12,2.4,14),m.theme==='lava'?new T.MeshBasicMaterial({color:fcol[1]}):M(fcol[1],m.theme==='temple'?'#4a1a7a':null));pm2.position.set(3,.4,-2);pg.add(pm2);instance(pg,fm,world);
  if(m.theme==='lava')for(const o of flats)if(rng()<.5)glow(world,'rgb(255,110,30)',o.x+24,10,o.y+24,110);}
 // 區域裝飾（不阻擋）：鳥居參道、石燈籠、草叢
  if(m.path){const deco=new T.Group();world.add(deco);const toriiCol={roots:'#c8322a',sakura:'#d0402a',coral:'#c8322a',temple:'#5a2a8a',bamboo:'#b83a2a',snow:'#c8322a',lava:'#2a1a1a'}[m.theme];const lanT=[];
   for(let x=6;x<m.w-9;x+=({roots:5,sakura:8,temple:6}[m.theme]||11)){const ys=[];for(let y=1;y<m.h-1;y++)if(m.path[y*m.w+x]&&m.tiles[y*m.w+x]===0)ys.push(y);if(ys.length<3)continue;const yc=ys[Math.floor(ys.length/2)];if(!m.path[(yc-1)*m.w+x]||!m.path[(yc+1)*m.w+x])continue;
    const tr=torii(toriiCol,1.25);tr.rotation.y=Math.PI/2;tr.position.set(x*TS+24,0,yc*TS+24);if(m.theme==='roots'||m.theme==='sakura'){const rope=part(tr,geo('rope',()=>new T.CylinderGeometry(2.2,2.2,76,6)),'#e0c488',0,82,0,{rx:Math.PI/2,outline:false});for(const z of[-20,0,20])part(tr,geo('shide',()=>new T.BoxGeometry(1,10,3.5)),'#ffffff',0,73,z,{outline:false});}deco.add(tr);
    if(m.theme!=='coral'&&m.theme!=='lava')for(const sz of[-1,1])lanT.push(tf(x*TS+24+38,0,yc*TS+24+sz*58,0,.8));}
   if(lanT.length){instance(protoFor('town','lantern'),lanT,deco);if(m.theme==='roots'||m.theme==='temple'||m.theme==='snow')for(const mt of lanT){const v=new T.Vector3().setFromMatrixPosition(mt);glow(deco,'rgb(255,200,110)',v.x,36,v.z,70);}}
   const tuft=[];const rr2=mulberry(77+m.id);for(let k=0;k<420;k++){const x=1+Math.floor(rr2()*(m.w-2)),y=1+Math.floor(rr2()*(m.h-2));if(m.tiles[y*m.w+x]!==0||m.path[y*m.w+x])continue;tuft.push(tf(x*TS+rr2()*48,0,y*TS+rr2()*48,rr2()*6.28,.7+rr2()*.6));}
   if(tuft.length){const tp=new T.Group();const tc={coral:['#f4e8d0','#ff9a8a'],sakura:['#5a9a40','#ffb6d0'],roots:['#2f5a2a','#6a9a3a'],bamboo:['#4a8a3a','#8ac060'],snow:['#f4f8ff','#cfe0f0'],lava:['#2a1a18','#ff6a1a'],temple:['#3a2a52','#b06aff']}[m.theme];
    if(m.theme==='coral'){part(tp,new T.SphereGeometry(4,8,6),tc[0],0,1,0,{s:[1.4,.5,1],outline:false});part(tp,new T.ConeGeometry(2,5,5),tc[1],6,1,3,{rx:Math.PI/2,outline:false});}
    else if(m.theme==='snow'){part(tp,new T.SphereGeometry(9,8,6),tc[0],0,0,0,{s:[1.4,.5,1],outline:false});}
    else if(m.theme==='lava'||m.theme==='temple'){part(tp,new T.DodecahedronGeometry(5,0),tc[0],0,3,0,{outline:false});part(tp,new T.ConeGeometry(2.2,10,5),tc[1],4,5,2,{emi:tc[1],outline:false});}
    else{for(let i=0;i<4;i++)part(tp,new T.ConeGeometry(2.2,11+i*2,4),tc[0],Math.cos(i*1.6)*4,5+i,Math.sin(i*1.6)*4,{rz:Math.cos(i*1.6)*.4,outline:false});part(tp,new T.SphereGeometry(2.4,6,5),tc[1],3,9,-2,{outline:false});}
    instance(tp,tuft,deco);deco.traverse(o=>{if(o.isInstancedMesh&&o.geometry.boundingSphere===null){}});}}
  // 城鎮建築
 for(const o of m.obs){if(o.kind==='house'||o.kind==='hall'||o.kind==='shop'||o.kind==='forge')world.add(building(o));else if(o.kind==='biglantern')world.add(bigLantern(o));else if(o.kind==='castle')world.add(castle(o));else if(o.kind==='stall')world.add(stall(o));else if(o.kind==='well'){const g=new T.Group();g.position.set(o.x+24,0,o.y+24);part(g,new T.CylinderGeometry(18,20,18,14,1,true),'#8a8a80',0,9,0,{mat:new T.MeshToonMaterial({color:'#8a8a80',gradientMap:R.grad,side:T.DoubleSide})});part(g,new T.CylinderGeometry(15,15,2,14),'#2a5a8a',0,12,0,{outline:false});for(const x of[-17,17])part(g,new T.BoxGeometry(4,50,4),'#5a3a24',x,25,0);part(g,new T.BoxGeometry(48,4,30),'#4a3a50',0,52,0,{rx:0});world.add(g);o._h=60;}else if(o.kind==='sacred'){const g=protoFor('roots','tall');g.scale.setScalar(1.25);g.position.set(o.x+24,0,o.y+24);world.add(g);glow(world,'rgb(255,240,180)',o.x+24,40,o.y+24,120);}else if(o.kind==='pond'){const p=new T.Mesh(new T.BoxGeometry(o.w-8,3,o.h-8),new T.MeshLambertMaterial({color:'#4a8ac0',transparent:true,opacity:.85}));p.position.set(o.x+o.w/2,1.5,o.y+o.h/2);world.add(p);const rim=new T.Group();for(let i=0;i<14;i++){const a=i/14*Math.PI*2;part(rim,new T.DodecahedronGeometry(10,0),'#8a8a80',o.x+o.w/2+Math.cos(a)*(o.w/2-4),5,o.y+o.h/2+Math.sin(a)*(o.h/2-4));}world.add(rim);}}
 // 實體
 if(m.deco)for(const [dx,kind] of m.deco){if(kind==='string'){const g=new T.Group();g.position.set(dx*TS+24,0,0);for(const z of[8.95*TS,11.1*TS])part(g,geo('spole',()=>new T.CylinderGeometry(2,2.4,86,6)),'#4a3020',0,43,z);part(g,geo('srope',()=>new T.CylinderGeometry(.8,.8,2.15*TS,4)),'#2a1a10',0,82,10.02*TS,{rx:Math.PI/2,outline:false});for(let i=0;i<5;i++){const z=9.2*TS+i*.42*TS,y=78-Math.sin(i/4*Math.PI)*6;part(g,geo('slan',()=>new T.SphereGeometry(5.5,10,8)),'#e8402a',0,y,z,{s:[1,1.3,1],emi:'#801808',outline:false});glow(g,'rgb(255,170,90)',0,y,z,34);}world.add(g);}
   else if(kind==='banner'){for(const z of[8.4*TS,11.6*TS]){const g=new T.Group();g.position.set(dx*TS+24,0,z);part(g,geo('bpole',()=>new T.CylinderGeometry(1.6,1.6,110,6)),'#3a2a1a',0,55,0);part(g,geo('bflag',()=>new T.BoxGeometry(1.2,70,24)),'#c8322a',0,68,13,{});part(g,geo('bflag2',()=>new T.BoxGeometry(1.4,8,26)),'#f0c040',0,100,13,{outline:false});world.add(g);}}}
  R.ents=[];
 for(const e of m.ents){let obj;
  if(e.type==='npc'){const look={elder:{col:'#6a5a8a',col2:'#e8e0f0',inner:'#fff',hair:'#eeeeee',style:'elder',wpn:'cane',iris:'#555'},merchant:{col:'#c87830',col2:'#3a2a20',inner:'#fff0d0',hair:'#2a1a10',style:'straw',iris:'#5a3a20'},smith:{col:'#5a5a62',col2:'#c84a20',inner:'#ddd',hair:'#1a1a1a',style:'short',wpn:'apron',iris:'#3a2a2a'},kid:{col:'#e86a8a',col2:'#fff0a0',inner:'#fff',hair:'#3a2010',style:'buns',iris:'#6a3a2a'},trader:{col:'#3a5a7a',col2:'#e8c050',inner:'#fff',hair:'#2a1a10',style:'straw',wpn:'pack',iris:'#5a3a20'},banker:{col:'#2a3a5a',col2:'#c8a040',inner:'#fff',hair:'#1a1a1a',style:'topknot',iris:'#3a2a2a'}}[e.look];obj=chibi(Object.assign({name:e.name},look));obj.scale.setScalar(e.look==='kid'?.85:1);obj.rotation.y=0;}
  else if(e.type==='enemy'){obj=new T.Group();const k=ENEMY[e.kind];obj.add(enemySprite(k.draw,e.elite!=null?ELITES[e.elite].el:(k.el||AREAS[(e.area||m.id)-1].elem),e.elite!=null?1.45:.85));if(e.elite!=null){const rg=new T.Mesh(new T.RingGeometry(34,42,32),new T.MeshBasicMaterial({color:ELITES[e.elite].c,transparent:true,opacity:.75,side:T.DoubleSide}));rg.rotation.x=-Math.PI/2;rg.position.y=2;obj.add(rg);}obj.add(blob(new T.Group(),0));const b=blob(obj,28);}
  else if(e.type==='boss'){obj=new T.Group();if(!e.defeated){const A=AREAS[m.id-1];obj.add(enemySprite(e.draw,A.boss.el,1.5));glow(obj,'rgb(180,60,255)',0,60,0,260);blob(obj,60);}}
  else if(e.type==='chest'){obj=new T.Group();part(obj,geo('chestB',()=>new T.BoxGeometry(34,20,24)),'#8a4a20',0,10,0);part(obj,geo('chestBand',()=>new T.BoxGeometry(36,4,26)),'#e0b84a',0,14,0,{outline:false});const lid=new T.Group();lid.position.set(0,20,-12);obj.add(lid);part(lid,geo('chestL',()=>new T.CylinderGeometry(12,12,34,12,1,false,0,Math.PI)),'#c8322a',0,0,12,{rz:Math.PI/2,ry:0});e._lid=lid;if(!e.opened)e._glow=glow(obj,'rgb(255,220,120)',0,24,0,90);}
  else if(e.type==='shrine'){obj=torii('#c8322a',1.25);part(obj,new T.BoxGeometry(40,22,26),'#6a4a2a',0,11,-6);part(obj,new T.BoxGeometry(46,6,32),'#2a1a1a',0,25,-6);glow(obj,'rgb(255,220,140)',0,40,0,140);}
  else if(e.type==='gate'){obj=torii('#d0402a',1);glow(obj,'rgb(255,180,80)',0,30,0,150);}
  else if(e.type==='exit'){obj=torii(e.col||'#4a7ac8',.9);glow(obj,e.glow||'rgb(120,200,255)',0,30,0,140);}
  else if(e.type==='landmark'){if(e.k==='關所')obj=torii('#6a4a2a',1.1);else if(e.k==='渡口'){obj=torii('#2a6ac8',.85);part(obj,new T.BoxGeometry(70,4,40),'#7a5a3a',0,2,30);}else{obj=protoFor('town','lantern');}glow(obj,'rgb(255,210,140)',0,40,0,100);}
  else if(e.type==='switch'){obj=protoFor('town','lantern');obj.scale.setScalar(1.25);e._g=glow(obj,e.on?'rgb(140,255,190)':'rgb(150,120,200)',0,50,0,e.on?150:70);}
  else if(e.type==='seal'){obj=torii('#4a3a5a',1.1);obj.rotation.y=Math.PI/2;glow(obj,'rgb(150,70,230)',0,40,0,200);part(obj,new T.TorusGeometry(42,3,8,24),'#9a5aff',0,48,0,{emi:'#6a2ab0',outline:false});}
  else if(e.type==='dungeon'){const A=AREAS[e.ai-1];const open=G.beaten>=e.ai-1;obj=torii(open?'#c8322a':'#4a3a5a',1.3);
   for(const sx of[-52,52]){const l=protoFor('town','lantern');l.position.set(sx,0,18);obj.add(l);}
   if(open){glow(obj,'rgb(255,220,140)',0,40,0,170);if(G.beaten<e.ai)glow(obj,'rgb(255,160,90)',0,90,0,120);}else{glow(obj,'rgb(150,70,230)',0,40,0,200);part(obj,new T.TorusGeometry(46,3,8,24),'#9a5aff',0,52,0,{emi:'#6a2ab0',outline:false});}}
  if(e.type==='castle')obj=castleObj(e);
  if(obj){obj.position.set(e.x,0,e.y);world.add(obj);e._obj=obj;R.ents.push(e);}}
 // 隊伍模型
 R.heroes=G.party.slice(0,4).map(h=>{const c=chibi(h.def,{hero:1});world.add(c);return c;});
 // 粒子
 const N=140,pos=new Float32Array(N*3),vel=[];for(let i=0;i<N;i++){pos[i*3]=G.player.x+rnd(-700,700);pos[i*3+1]=rnd(0,300);pos[i*3+2]=G.player.y+rnd(-500,500);vel.push([rnd(-10,10),0,rnd(-10,10)]);}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pos,3));
 const add=th.pt!=='snow'&&th.pt!=='petal';const pts=new T.Points(pg,new T.PointsMaterial({color:th.pc,size:th.pt==='snow'?7:th.pt==='petal'?7:6,map:glowTex('rgb(255,255,255)'),transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,opacity:.9}));world.add(pts);R.pts={pts,pos,vel,type:th.pt,N};
 R.camT=null;}
function castle(o){const T=R.T;const g=new T.Group();g.position.set(o.x+o.w/2,0,o.y+o.h/2);const w=o.w-12;
 part(g,new T.BoxGeometry(w,30,w),'#8a8478',0,15,0,{ol:1.1});part(g,new T.BoxGeometry(w*.72,40,w*.72),'#f4efe4',0,50,0);
 part(g,new T.ConeGeometry(w*.62,24,4),'#3a3a4a',0,82,0,{ry:Math.PI/4});part(g,new T.BoxGeometry(w*.46,30,w*.46),'#f4efe4',0,104,0);
 part(g,new T.ConeGeometry(w*.42,22,4),'#3a3a4a',0,129,0,{ry:Math.PI/4});part(g,new T.BoxGeometry(10,10,4),'#e0b84a',0,144,0,{outline:false});o._h=160;return g;}
function torii(col,s){const T=R.T;const g=new T.Group();const k=new T.Group();k.scale.setScalar(s);g.add(k);for(const x of[-30,30])part(k,geo('tp',()=>new T.CylinderGeometry(3.6,4.2,78,10)),col,x,39,0);part(k,geo('tk',()=>new T.BoxGeometry(84,6,8)),'#1e1418',0,80,0);part(k,geo('tk2',()=>new T.BoxGeometry(74,5,6)),col,0,66,0);part(k,geo('tsign',()=>new T.BoxGeometry(10,12,2)),'#1e1418',0,72,3,{outline:false});return g;}
function building(o){const T=R.T;const g=new T.Group();const w=o.w-14,d=o.h-14,hh=64;g.position.set(o.x+o.w/2,0,o.y+o.h/2);
 part(g,new T.BoxGeometry(w,8,d),'#8a8070',0,4,0);
 part(g,new T.BoxGeometry(w-6,hh,d-6),'#efe4c8',0,8+hh/2,0);
 const pc='#5a3a24';for(let i=0;i<=4;i++){const x=-w/2+3+(w-6)*i/4;part(g,new T.BoxGeometry(5,hh,5),pc,x,8+hh/2,d/2-3,{outline:false});part(g,new T.BoxGeometry(5,hh,5),pc,x,8+hh/2,-d/2+3,{outline:false});}
 part(g,new T.BoxGeometry(w-4,5,d-4),pc,0,8+hh,0,{outline:false});
 part(g,new T.BoxGeometry(26,40,2),'#3a2414',0,28,d/2-2,{outline:false});
 for(const x of[-w/3,w/3])part(g,new T.BoxGeometry(22,16,2),'#ffd890',x,46,d/2-2,{emi:'#a07020',outline:false});
 const rc=o.kind==='shop'?'#2a5a8a':o.kind==='forge'?'#3a3a3a':o.kind==='hall'?'#8a2a2a':'#4a3a50';
 const sh=new T.Shape();const rw=d/2+16;sh.moveTo(-rw,0);sh.lineTo(0,44);sh.lineTo(rw,0);sh.lineTo(-rw,0);const rg=new T.ExtrudeGeometry(sh,{depth:w+22,bevelEnabled:false});rg.translate(0,0,-(w+22)/2);
 const roof=part(g,rg,rc,0,8+hh,0,{ry:Math.PI/2,ol:1.4});
 part(g,new T.BoxGeometry(w+26,5,7),'#1e1418',0,8+hh+44,0,{outline:false});
 if(o.kind==='forge'){part(g,new T.BoxGeometry(16,40,16),'#5a5a5a',w/2-20,8+hh+30,-10);glow(g,'rgb(255,140,60)',w/2-20,30,d/2+4,70);}
 if(o.kind==='shop'){part(g,new T.BoxGeometry(w-30,4,24),'#c8a060',0,48,d/2+10,{rx:.3,outline:false});}
 o._h=8+hh+44;return g;}
function stall(o){const T=R.T;const g=new T.Group();g.position.set(o.x+24,0,o.y+24);const aw=['#c8322a','#2a5a8a','#3a7a3a','#8a3a8a'][o.v%4];part(g,new T.BoxGeometry(44,20,28),'#8a6a40',0,10,0);for(const [x,z] of[[-20,-12],[20,-12],[-20,12],[20,12]])part(g,geo('stp',()=>new T.BoxGeometry(3,52,3)),'#5a3a24',x,26,z,{outline:false});for(let i=0;i<4;i++)part(g,new T.BoxGeometry(12,3,34),i%2?'#f4ece0':aw,-18+i*12,54,0,{rx:.0,outline:false});
 const goods=[['#e8c050',0],['#c83a2a',1],['#3a8a4a',0],['#f4f0e8',1]];goods.forEach(([c,k],i)=>part(g,k?new T.BoxGeometry(8,7,8):new T.SphereGeometry(4.5,8,6),c,-15+i*10,23,4,{outline:false}));o._h=60;return g;}
function bigLantern(o){const T=R.T;const g=new T.Group();g.position.set(o.x+o.w/2,0,o.y+o.h/2);
 part(g,new T.CylinderGeometry(40,46,16,12),'#3a2414',0,8,0);part(g,new T.CylinderGeometry(4,4,150,8),'#3a2414',0,90,0);
 part(g,new T.CylinderGeometry(30,30,8,16),'#1e1418',0,58,0);part(g,new T.CylinderGeometry(30,30,8,16),'#1e1418',0,150,0);
 part(g,new T.SphereGeometry(42,24,18),'#d0302a',0,104,0,{s:[1,1.15,1],emi:'#601008'});
 for(let i=0;i<5;i++)part(g,new T.TorusGeometry(41.5-Math.abs(i-2)*6,1.2,6,28),'#8a1a14',0,104-36+i*18,0,{rx:Math.PI/2,outline:false});
 const cols=AREAS.map(a=>a.fc);R.flames=[];cols.forEach((c,i)=>{const a=i/cols.length*Math.PI*2+.6;const f=part(g,new T.SphereGeometry(6,10,8),c,Math.cos(a)*48,30,Math.sin(a)*48,{emi:c,outline:false});f.visible=i<G.beaten;R.flames.push(f);if(i<G.beaten)glow(g,'rgb(255,255,255)',Math.cos(a)*48,30,Math.sin(a)*48,50);});
 glow(g,'rgb(255,190,90)',0,104,0,180+G.beaten*40);o._h=170;return g;}
function proj(x,z,h){const v=R.v3.set(x,h,z).project(R.camera);return{x:(v.x+1)/2*W,y:(1-v.y)/2*H,vis:v.z<1};}
function render3D(dt){if(!R||!R.world)return;const p=G.player,cam=R.camera;
 /* 自動畫質：低效能裝置降解析度 */ if(dt>0&&dt<1){R.ft=(R.ft||16)*.95+dt*1000*.05;R.fc=(R.fc||0)+1;if(R.fc>90&&R.ft>45&&R.pr>.7){R.pr=Math.max(.7,R.pr-.25);R.renderer.setPixelRatio(R.pr);R.fc=0;R.ft=30;}}
 const tx=p.x,tz=p.y;if(!R.camT)R.camT={x:tx,z:tz};R.camT.x=lerp(R.camT.x,tx,Math.min(1,dt*6));R.camT.z=lerp(R.camT.z,tz,Math.min(1,dt*6));
 let sx=0,sy=0;if(G.shake>0){sx=rnd(-6,6);sy=rnd(-6,6);}
 cam.position.set(R.camT.x+sx,690+sy,R.camT.z+390);cam.lookAt(R.camT.x,24,R.camT.z-70);
 R.sun.position.set(R.camT.x-380,700,R.camT.z+300);R.sun.target.position.set(R.camT.x,0,R.camT.z);
 // 隊伍
 const t=G.t;G.party.forEach((h,i)=>{const c=R.heroes[i];if(!c)return;const tr=i===0?p:p.trail[Math.min(p.trail.length-1,i*10)]||p;const nx=i===0?null:p.trail[Math.max(0,i*10-4)]||p;c.position.set(tr.x+(i>0&&Math.hypot(tr.x-p.x,tr.y-p.y)<24?-i*30:0),0,tr.y+(i>0&&Math.hypot(tr.x-p.x,tr.y-p.y)<24?(i%2?26:-26):0));
  let ang=i===0?p.ang:Math.atan2(nx.x-tr.x,nx.y-tr.y);if(i>0&&Math.hypot(nx.x-tr.x,nx.y-tr.y)<.5)ang=c.userData.ang??p.ang;c.userData.ang=ang;let cur=c.rotation.y;let dA=ang-cur;while(dA>Math.PI)dA-=Math.PI*2;while(dA<-Math.PI)dA+=Math.PI*2;c.rotation.y=cur+dA*Math.min(1,dt*12);animChibi(c,t+i*.37,p.moving);});
 // 實體
 for(const e of R.ents){const o=e._obj;if(!o)continue;
  if(e.type==='enemy'){o.position.set(e.x,0,e.y);const sp=o.children[0];sp.position.y=Math.abs(Math.sin(t*5+e.hx))*6;sp.material.opacity=e.stun>0?.45:1;sp.material.transparent=true;const f=e.vx>0?-1:1;sp.scale.x=Math.abs(sp.scale.x)*f;o.visible=!e.dead;}
  else if(e.type==='boss'){if(o.children[0])o.children[0].position.y=Math.sin(t*2)*6;o.visible=!e.defeated;}
  else if(e.type==='chest'){if(e.opened){e._lid.rotation.x=lerp(e._lid.rotation.x,-1.9,Math.min(1,dt*6));if(e._glow)e._glow.visible=false;}}
  else if(e.type==='npc'){const d=dist(p.x,p.y,e.x,e.y);const want=d<160?Math.atan2(p.x-e.x,p.y-e.y):0;let dA=want-o.rotation.y;while(dA>Math.PI)dA-=Math.PI*2;while(dA<-Math.PI)dA+=Math.PI*2;o.rotation.y+=dA*Math.min(1,dt*5);animChibi(o,t+e.x,false);}}
 // 粒子
 const P=R.pts;if(P){const a=P.pos;for(let i=0;i<P.N;i++){let x=a[i*3],y=a[i*3+1],z=a[i*3+2];const v=P.vel[i];
  if(P.type==='snow'){x+=-50*dt;y-=60*dt;z+=10*dt;}else if(P.type==='ember'){y+=40*dt;x+=Math.sin(t+i)*15*dt;}else if(P.type==='petal'){y-=22*dt;x+=(Math.sin(t*1.5+i)*30-12)*dt;z+=8*dt;}else{x+=Math.sin(t*.8+i)*20*dt;y+=Math.cos(t*.7+i*1.3)*12*dt;z+=Math.cos(t*.6+i)*18*dt;}
  if(y<0||y>340||Math.abs(x-R.camT.x)>760||Math.abs(z-R.camT.z)>560){x=R.camT.x+rnd(-720,720);z=R.camT.z+rnd(-520,520);y=P.type==='ember'?2:P.type==='snow'||P.type==='petal'?rnd(250,330):rnd(20,160);}
  a[i*3]=x;a[i*3+1]=y;a[i*3+2]=z;}P.pts.geometry.attributes.position.needsUpdate=true;}
 R.renderer.render(R.scene,cam);}

// ================= 2D 繪圖：精緻角色立繪（戰鬥用） =================
const OL='#2a1820';
function shade(col,k){const n=parseInt(col.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;if(k<0){r*=1+k;g*=1+k;b*=1+k;}else{r+=(255-r)*k;g+=(255-g)*k;b+=(255-b)*k;}return`rgb(${r|0},${g|0},${b|0})`;}
function drawHero(c,h,x,y,s,t,pose='idle',face=1){const d=h.def||h;c.save();c.translate(x,y);
 c.fillStyle='rgba(0,0,0,.28)';ell(c,0,0,28*s,8*s);c.fill();
 const B=d.big||1;c.scale(s*face*B,s*B);
 if(pose==='dead'){c.rotate(-Math.PI/2*.95);c.translate(-12,12);c.globalAlpha=.75;}
 const walk=pose==='walk';const bob=walk?-Math.abs(Math.sin(t*12))*4:Math.sin(t*3+(d.row||0))*1.4;const sw=walk?Math.sin(t*12)*7:0;
 c.translate(0,bob);c.lineJoin='round';c.lineCap='round';
 const F=(fill,lw=2.6)=>{c.fillStyle=fill;c.fill();c.lineWidth=lw;c.strokeStyle=OL;c.stroke();};
 const atk=pose==='atk',cast=pose==='cast';const SY=1.16,HK=.8;
 // ===== 背後道具
 if(d.wpn==='spear'&&!atk){c.save();c.translate(-6,-50*SY);c.rotate(.42);c.beginPath();c.rect(-2.2,-74,4.4,128);F('#7a5230',2);c.beginPath();c.moveTo(0,-98);c.lineTo(-6,-74);c.lineTo(6,-74);c.closePath();F('#e6eef6',2);c.fillStyle='#7fc4ff';ell(c,0,-70,5,4);c.fill();c.restore();}
 if(d.wpn==='hammer'&&!atk){c.save();c.translate(-4,-56*SY);c.rotate(-.5);c.beginPath();c.rect(-2.5,-10,5,62);F('#6a4220',2);c.beginPath();rr(c,-18,-30,36,22,5);F('#55555e');c.fillStyle='#c8a040';c.fillRect(-4,-30,8,22);c.restore();}
 if(d.wpn==='bow'&&!atk){c.save();c.translate(-12,-52*SY);c.rotate(.2);c.beginPath();c.rect(-5,-18,10,30);F('#5a3a24',2);c.fillStyle='#e8e0c8';for(let i=0;i<3;i++){c.fillRect(-4+i*3,-26,2,9);}c.restore();}
 // 馬尾／長髮（頭後）
 const hx=2,hy=-80;const HT=()=>{c.translate(hx,-62*SY-20*HK+3);c.scale(HK,HK);c.translate(-hx,-hy);};c.save();HT();
 if(d.style==='pony'){c.save();c.translate(hx-14,hy-8);c.rotate(Math.sin(t*4)*.08);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-30,0,-40,26,-30,58);c.bezierCurveTo(-22,40,-12,22,8,10);c.closePath();F(d.hair);c.strokeStyle=d.hairHi;c.lineWidth=2;c.beginPath();c.moveTo(-6,6);c.bezierCurveTo(-22,12,-28,28,-26,44);c.stroke();c.restore();}
 if(d.style==='long'){c.save();c.translate(hx-4,hy-4);c.beginPath();c.moveTo(-16,-12);c.bezierCurveTo(-36,10,-32,50,-26+Math.sin(t*3)*3,74);c.lineTo(-4,70);c.bezierCurveTo(2,44,12,16,18,-10);c.closePath();F(d.hair);c.strokeStyle=d.hairHi;c.lineWidth=2;c.beginPath();c.moveTo(-14,2);c.bezierCurveTo(-24,24,-22,44,-20,64);c.stroke();c.restore();}
  if(d.style==='bob'){c.beginPath();c.moveTo(hx-22,hy-4);c.bezierCurveTo(hx-26,hy+22,hx-14,hy+28,hx-4,hy+24);c.lineTo(hx+18,hy+22);c.bezierCurveTo(hx+24,hy+10,hx+24,hy,hx+20,hy-6);c.closePath();F(d.hair);}
 c.restore();
  // 後臂
 const fan=(r,a0)=>{c.save();c.rotate(a0);c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-2.5,-.64);c.closePath();const fg=c.createRadialGradient(0,0,r*.25,0,0,r);fg.addColorStop(0,'#2a9a9a');fg.addColorStop(.55,'#f06a7a');fg.addColorStop(1,'#f0c040');F(fg,2);c.strokeStyle='rgba(90,50,20,.45)';c.lineWidth=1;for(let k=1;k<7;k++){const a=-2.5+k*(1.86/7);c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r,Math.sin(a)*r);c.stroke();}c.fillStyle='#fff0a0';ell(c,0,-r*.66,r*.16,r*.16);c.fill();c.restore();};
  const backArm=()=>{c.save();c.translate(-9,-54*SY);c.rotate((walk?-Math.sin(t*12)*.35:.15));c.beginPath();c.moveTo(-6,0);c.lineTo(6,0);c.lineTo(9,22);c.lineTo(-9,22);c.closePath();F(shade(d.col,-.25));c.fillStyle='#f2d2b4';ell(c,0,25,4.2,4.2);c.fill();c.lineWidth=2;c.strokeStyle=OL;c.stroke();if(d.wpn==='fist'){c.beginPath();ell(c,0,26,7,6.5);F('#a8a8b8',2);}if(d.wpn==='fans'){c.save();c.translate(0,26);fan(22,atk||cast?-.9:-.3+Math.sin(t*3)*.1);c.restore();}c.restore();};backArm();
 c.save();c.scale(1,SY);
  // 腳
 for(const [lx,ph] of[[-7,1],[6,-1]]){c.save();c.translate(lx+sw*.5*ph,-24);c.beginPath();rr(c,-4.5,0,9,22,3);F(d.leg,2.2);c.beginPath();ell(c,1.5,22,7,3.6);F('#f6f0e6',2);c.fillStyle='#4a2a1a';c.fillRect(-4,23,11,2);c.restore();}
 // 下襬（袴）
 c.beginPath();c.moveTo(-14,-36);c.lineTo(14,-36);c.lineTo(19,-14);c.quadraticCurveTo(0,-10,-19,-14);c.closePath();const gr=c.createLinearGradient(-19,0,19,0);gr.addColorStop(0,shade(d.col,.12));gr.addColorStop(1,shade(d.col,-.28));F(gr);
 c.strokeStyle=shade(d.col,-.45);c.lineWidth=1.6;c.beginPath();c.moveTo(-6,-34);c.lineTo(-8,-14);c.moveTo(5,-34);c.lineTo(7,-14);c.stroke();
 // 上衣
 c.beginPath();c.moveTo(-14,-62);c.quadraticCurveTo(0,-66,14,-62);c.lineTo(13,-34);c.lineTo(-13,-34);c.closePath();const g2=c.createLinearGradient(-14,0,14,0);g2.addColorStop(0,shade(d.col,.18));g2.addColorStop(.6,d.col);g2.addColorStop(1,shade(d.col,-.3));F(g2);
 // 花紋
 c.save();c.clip();c.fillStyle=shade(d.col,.32);for(let i=0;i<9;i++){const px=-12+(i%3)*11+((i/3|0)%2)*5,py=-60+(i/3|0)*9;c.beginPath();c.moveTo(px,py-2.5);c.lineTo(px+2.5,py);c.lineTo(px,py+2.5);c.lineTo(px-2.5,py);c.fill();}c.restore();
 // 衣領
 c.beginPath();c.moveTo(-7,-63);c.lineTo(1,-44);c.lineTo(9,-63);c.lineWidth=5;c.strokeStyle=d.inner;c.stroke();c.lineWidth=2;c.strokeStyle=OL;c.beginPath();c.moveTo(-9.5,-63);c.lineTo(1,-41);c.lineTo(11.5,-63);c.stroke();
 // 腰帶
 c.beginPath();rr(c,-15,-41,30,8,2);F(d.col2,2);c.beginPath();ell(c,-13,-37,5,5);F(shade(d.col2,-.15),2);
 if(d.style==='spiky'){c.beginPath();c.moveTo(-14,-66);c.quadraticCurveTo(0,-58,16,-66);c.lineTo(16,-60);c.quadraticCurveTo(0,-52,-14,-60);c.closePath();F('#eef4fb',2);c.beginPath();c.moveTo(-14,-62);c.quadraticCurveTo(-30,-58+Math.sin(t*5)*3,-34,-48);c.lineTo(-26,-50);c.quadraticCurveTo(-22,-58,-12,-58);c.closePath();F('#eef4fb',2);}
 // 頭
 c.restore();c.save();HT();
  c.beginPath();c.arc(hx,hy,20,0,Math.PI*2);const sg=c.createRadialGradient(hx+6,hy-6,4,hx,hy,22);sg.addColorStop(0,'#ffe9d4');sg.addColorStop(1,'#f0c8a6');F(sg);
 // 後髮與瀏海
 const H2=d.hair,Hh=d.hairHi;
 if(d.style==='pony'||d.style==='bob'||d.style==='short'||d.style==='spiky'||d.style==='long'){
  c.beginPath();c.moveTo(hx-21,hy+6);c.bezierCurveTo(hx-24,hy-22,hx-6,hy-28,hx+8,hy-24);c.bezierCurveTo(hx+20,hy-20,hx+24,hy-8,hx+21,hy+2);
  if(d.style==='spiky'){c.lineTo(hx+26,hy-6);c.lineTo(hx+18,hy-8);c.lineTo(hx+14,hy+2);c.lineTo(hx+10,hy-8);c.lineTo(hx+4,hy+1);c.lineTo(hx-2,hy-9);c.lineTo(hx-10,hy-2);}
  else{c.lineTo(hx+18,hy+4);c.quadraticCurveTo(hx+14,hy-6,hx+12,hy-4);c.lineTo(hx+8,hy+2);c.quadraticCurveTo(hx+6,hy-8,hx+2,hy-6);c.lineTo(hx-4,hy+2);c.quadraticCurveTo(hx-8,hy-6,hx-12,hy-4);}
  c.lineTo(hx-16,hy+12);c.closePath();F(H2);
  if(d.style==='spiky'){for(let i=0;i<5;i++){const a=Math.PI*(1.05+i*.2);c.beginPath();c.moveTo(hx+Math.cos(a)*14,hy+Math.sin(a)*14);c.lineTo(hx+Math.cos(a+.1)*32,hy+Math.sin(a+.1)*30);c.lineTo(hx+Math.cos(a+.3)*16,hy+Math.sin(a+.3)*16);c.closePath();F(H2,2);}}
  if(d.style==='short'){for(let i=0;i<5;i++){const a=Math.PI*(1.1+i*.18);c.beginPath();c.moveTo(hx+Math.cos(a)*16,hy+Math.sin(a)*16);c.lineTo(hx+Math.cos(a+.08)*28,hy+Math.sin(a+.08)*27);c.lineTo(hx+Math.cos(a+.24)*17,hy+Math.sin(a+.24)*17);c.closePath();F(H2,2);}c.beginPath();rr(c,hx-21,hy-12,42,6,3);F(d.col2,2);c.beginPath();c.moveTo(hx-20,hy-9);c.lineTo(hx-36,hy-4+Math.sin(t*6)*3);c.lineTo(hx-32,hy-14);c.closePath();F(d.col2,2);}
  c.strokeStyle=Hh;c.lineWidth=2.4;c.beginPath();c.arc(hx-2,hy-6,15,Math.PI*1.15,Math.PI*1.55);c.stroke();
  if(d.style==='pony'){c.beginPath();ell(c,hx-17,hy-12,6,5);F('#ff4a5a',2);c.fillStyle='#ffd040';c.fillRect(hx-19,hy-22,4,9);}
  if(d.style==='long'){c.fillStyle='#e8c050';c.save();c.translate(hx-10,hy-18);c.rotate(-.5);c.fillRect(-1.5,-16,3,18);c.fillRect(5,-14,2.5,15);c.restore();c.beginPath();ell(c,hx-8,hy-20,5.5,5.5);F('#ff8ab0',1.6);c.fillStyle='#fff0a0';ell(c,hx-8,hy-20,2,2);c.fill();c.strokeStyle='#e8c050';c.lineWidth=1.5;c.beginPath();c.moveTo(hx-14,hy-12);c.lineTo(hx-16,hy+2+Math.sin(t*4)*2);c.stroke();c.fillStyle='#e8c050';ell(c,hx-16,hy+4+Math.sin(t*4)*2,2.2,2.2);c.fill();}
   if(d.style==='bob'){c.beginPath();rr(c,hx-21,hy-14,42,5,2);F('#9ae060',2);c.beginPath();c.moveTo(hx-20,hy-12);c.lineTo(hx-34,hy-6+Math.sin(t*5)*3);c.lineTo(hx-30,hy-16);c.closePath();F('#9ae060',2);}}
 else if(d.style==='cap'){c.beginPath();c.moveTo(hx-20,hy+8);c.bezierCurveTo(hx-24,hy-16,hx+18,hy-20,hx+21,hy+2);c.lineTo(hx+12,hy-4);c.lineTo(hx+4,hy+2);c.lineTo(hx-6,hy-4);c.lineTo(hx-14,hy+16);c.closePath();F(H2);
  c.beginPath();c.moveTo(hx-22,hy-10);c.quadraticCurveTo(hx,hy-56,hx+22,hy-10);c.quadraticCurveTo(hx,hy-18,hx-22,hy-10);c.closePath();const hg=c.createLinearGradient(0,hy-50,0,hy-10);hg.addColorStop(0,shade(d.col2,.25));hg.addColorStop(1,d.col2);F(hg);c.beginPath();rr(c,hx-23,hy-15,46,7,3);F(shade(d.col2,-.2),2);c.fillStyle='#ffe08a';ell(c,hx,hy-30,4,4);c.fill();
  c.beginPath();c.moveTo(hx+4,hy+14);c.quadraticCurveTo(hx+10,hy+34,hx+16,hy+16);c.closePath();F(H2,2);}
 else if(d.style==='topknot'){c.beginPath();c.arc(hx,hy-2,20.5,Math.PI*1.05,Math.PI*1.95);c.quadraticCurveTo(hx,hy-10,hx-20,hy-6);c.closePath();F(H2);c.beginPath();ell(c,hx-4,hy-26,6,8);F(H2,2);c.beginPath();rr(c,hx-21,hy-12,42,5,2);F('#e8e0d0',2);
  c.strokeStyle=OL;c.lineWidth=2;c.beginPath();c.moveTo(hx+8,hy+12);c.quadraticCurveTo(hx+14,hy+16,hx+20,hy+10);c.stroke();}
 // 臉
 const eye=(ex,ey,sc)=>{c.save();c.translate(ex,ey);c.scale(sc,1);c.fillStyle='#fff';ell(c,0,0,4.2,5.6);c.fill();const ig=c.createLinearGradient(0,-5,0,5);ig.addColorStop(0,shade(d.iris,-.5));ig.addColorStop(1,shade(d.iris,.3));c.fillStyle=ig;ell(c,.8,.6,3.4,4.8);c.fill();c.fillStyle='#120a10';ell(c,1,1,1.7,2.6);c.fill();c.fillStyle='#fff';ell(c,-.4,-1.8,1.4,1.6);c.fill();ell(c,2,2.6,.7,.7);c.fill();c.strokeStyle=OL;c.lineWidth=2.6;c.beginPath();c.moveTo(-4.6,-4);c.quadraticCurveTo(0,-7.6,5,-4.4);c.stroke();c.restore();};
 if(pose==='hurt'){c.strokeStyle=OL;c.lineWidth=2.5;c.beginPath();c.moveTo(hx+3,hy-2);c.lineTo(hx+9,hy+2);c.lineTo(hx+3,hy+5);c.moveTo(hx+17,hy-2);c.lineTo(hx+12,hy+2);c.lineTo(hx+17,hy+5);c.stroke();}
 else{eye(hx+5,hy+1,.85);eye(hx+15.5,hy+1,.7);c.strokeStyle=shade(d.hair,-.2);c.lineWidth=1.8;c.beginPath();c.moveTo(hx+1,hy-8);c.lineTo(hx+8,hy-9);c.moveTo(hx+12,hy-9);c.lineTo(hx+18,hy-8);c.stroke();}
 c.strokeStyle='#8a3a3a';c.lineWidth=1.8;c.beginPath();if(atk||cast){c.ellipse(hx+11,hy+11,2.4,2,0,0,Math.PI*2);c.fillStyle='#8a2a2a';c.fill();}else{c.moveTo(hx+8,hy+11);c.quadraticCurveTo(hx+11,hy+13,hx+14,hy+11);c.stroke();}
 c.fillStyle='rgba(255,120,130,.38)';ell(c,hx+2,hy+8,4.4,2.2);c.fill();ell(c,hx+18,hy+8,3,2);c.fill();
 c.restore();
  // 前臂與武器
 const armA=atk?-1.75:cast?-2.5:.3+(walk?Math.sin(t*12)*.35:0);
 c.save();c.translate(9,-55*SY);c.rotate(armA);c.beginPath();c.moveTo(-6,0);c.lineTo(6,0);c.lineTo(10,22);c.lineTo(-9,22);c.closePath();F(shade(d.col,.05));c.beginPath();rr(c,-9.5,19,19.5,4,2);c.fillStyle=d.inner;c.fill();if(!d.npc){c.beginPath();rr(c,-10,-4,20,15,3);F(shade(d.col2,-.35),2);c.strokeStyle=shade(d.col2,.2);c.lineWidth=1.4;for(let k=0;k<3;k++){c.beginPath();c.moveTo(-9,0+k*4.5);c.lineTo(9,0+k*4.5);c.stroke();}}c.fillStyle='#f6d8bc';ell(c,0,26,4.4,4.4);c.fill();c.lineWidth=2;c.strokeStyle=OL;c.stroke();
 if(d.wpn==='katana'){c.save();c.translate(0,26);c.rotate(atk?.15:-.55);c.beginPath();c.rect(-2.2,-5,4.4,14);F('#c8323c',1.6);c.beginPath();ell(c,0,-6,6,2.2);F('#e8c050',1.6);c.beginPath();c.moveTo(-2,-8);c.lineTo(2.4,-8);c.quadraticCurveTo(7,-40,-1,-66);c.quadraticCurveTo(1,-38,-2,-8);c.closePath();const bg=c.createLinearGradient(-3,0,6,0);bg.addColorStop(0,'#ffffff');bg.addColorStop(1,'#9fb0c8');F(bg,1.6);c.restore();}
 if(d.wpn==='spear'&&atk){c.save();c.translate(0,26);c.rotate(-1.4);c.beginPath();c.rect(-2.2,-80,4.4,120);F('#7a5230',2);c.beginPath();c.moveTo(0,-104);c.lineTo(-6,-80);c.lineTo(6,-80);c.closePath();F('#e6eef6',2);c.restore();}
 if(d.wpn==='bow'){c.save();c.translate(0,26);c.rotate(-armA);c.strokeStyle=OL;c.lineWidth=6;c.beginPath();c.arc(-8,0,34,-1.15,1.15);c.stroke();c.strokeStyle='#a06a30';c.lineWidth=3.5;c.stroke();c.strokeStyle='#f0e8d0';c.lineWidth=1.4;c.beginPath();c.moveTo(6,-31);c.lineTo(atk?-18:6,0);c.lineTo(6,31);c.stroke();if(atk){c.strokeStyle='#e8dcc0';c.lineWidth=2;c.beginPath();c.moveTo(-18,0);c.lineTo(30,0);c.stroke();}c.restore();}
 if(d.wpn==='staff'){c.save();c.translate(0,26);c.rotate(-armA);c.beginPath();c.rect(-2.2,-80,4.4,104);F('#5a3a22',1.8);const og=c.createRadialGradient(0,-86,1,0,-86,16);og.addColorStop(0,'rgba(255,240,180,1)');og.addColorStop(1,'rgba(255,200,80,0)');c.fillStyle=og;ell(c,0,-86,16,16);c.fill();c.beginPath();ell(c,0,-86,6,6);F('#ffe08a',1.6);c.strokeStyle='#d8a040';c.lineWidth=2;c.beginPath();c.arc(0,-86,10,0,Math.PI*2);c.stroke();if(cast){c.fillStyle='#fff6e0';c.fillRect(8,-30,12,20);c.fillStyle='#c02828';c.fillRect(12,-27,4,14);}c.restore();}
 if(d.wpn==='fans'){c.save();c.translate(0,26);fan(27,atk||cast?-armA-1.2:-armA-.5+Math.sin(t*3)*.12);c.restore();}
  if(d.wpn==='cannon'){c.save();c.translate(0,24);c.rotate(-armA+(atk?-.04:-.22));c.beginPath();rr(c,-26,-9,76,18,6);const cg=c.createLinearGradient(0,-9,0,9);cg.addColorStop(0,'#d8b060');cg.addColorStop(.5,'#9a7432');cg.addColorStop(1,'#4a3418');F(cg,2);c.beginPath();rr(c,44,-12,12,24,4);F('#e0b84a',2);c.fillStyle='#2a1a10';ell(c,56,0,3.5,7);c.fill();c.beginPath();rr(c,-6,-11,8,22,2);F('#6a3a20',1.6);c.beginPath();c.moveTo(26,-9);c.lineTo(34,-19);c.lineTo(40,-9);c.closePath();F('#e0b84a',1.6);c.strokeStyle='#c83a2a';c.lineWidth=2;c.beginPath();c.moveTo(-20,8);c.quadraticCurveTo(-24,20,-16,24);c.stroke();if(atk){const fg=c.createRadialGradient(66,0,2,66,0,30);fg.addColorStop(0,'rgba(255,250,200,1)');fg.addColorStop(.5,'rgba(255,140,40,.85)');fg.addColorStop(1,'rgba(255,60,0,0)');c.fillStyle=fg;ell(c,70,0,32,22);c.fill();}c.restore();}
  if(d.wpn==='fist'){c.beginPath();ell(c,0,27,7.5,7);F('#b0b0c0',2);c.fillStyle='#e8e8f0';ell(c,-2,25,2.5,2);c.fill();}
 if(d.wpn==='hammer'&&atk){c.save();c.translate(0,26);c.rotate(-.6);c.beginPath();c.rect(-2.6,-70,5.2,76);F('#6a4220',2);c.beginPath();rr(c,-20,-92,40,26,5);F('#55555e');c.fillStyle='#c8a040';c.fillRect(-4,-92,8,26);c.restore();}
 c.restore();
 c.restore();}
// 小型 NPC（2D 不再需要，3D 取代）
// ================= 繪圖：妖怪 =================
function drawEnemy(c,e,x,y,s,t,face=-1,noShadow){const el=ELEM[e.elem||'無'].c;c.save();c.translate(x,y);c.globalAlpha=e.alpha??1;
 if(!noShadow){c.fillStyle='rgba(0,0,0,.3)';ell(c,0,0,30*s,9*s);c.fill();}c.scale(s*face,s);c.lineJoin='round';
 const b=Math.sin(t*3+(e.seed||0))*3;const fl=e.flash>0;
 const eye=(ex,ey,r=4,col='#fff')=>{c.fillStyle=col;ell(c,ex,ey,r,r*1.2);c.fill();c.fillStyle='#1a0a10';ell(c,ex+1.5,ey,r*.5,r*.7);c.fill();c.fillStyle='#fff';ell(c,ex+.5,ey-r*.4,r*.22,r*.22);c.fill();};
 const O=()=>{c.lineWidth=3;c.strokeStyle='#1a0a14';c.stroke();};
 switch(e.draw){
 case 'wisp':{c.translate(0,-50+b*2);const g=c.createRadialGradient(0,0,4,0,0,44);g.addColorStop(0,'#fff');g.addColorStop(.35,el);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;ell(c,0,0,44,44);c.fill();c.beginPath();c.moveTo(-20,6);c.quadraticCurveTo(-24,-24,0,-46-Math.sin(t*8)*6);c.quadraticCurveTo(24,-24,20,6);c.quadraticCurveTo(0,26,-20,6);c.fillStyle=el;c.fill();O();c.fillStyle='rgba(255,255,255,.75)';ell(c,0,0,12,14);c.fill();eye(-6,-2,4,'#1a0a10');eye(6,-2,4,'#1a0a10');c.fillStyle='#1a0a10';ell(c,0,8,4,3);c.fill();break;}
 case 'imp':{c.translate(0,b*.3);c.fillStyle='#2a2030';c.fillRect(-12,-18,8,18);c.fillRect(5,-18,8,18);const col=e.elem==='水'?'#4a7ac8':e.elem==='風'?'#4aa868':e.elem==='土'?'#a88a3a':'#c84a3a';c.fillStyle=col;ell(c,0,-38,24,24);c.fill();O();ell(c,0,-70,20,18);c.fill();O();c.fillStyle='#f0e8c8';c.beginPath();c.moveTo(-12,-84);c.lineTo(-16,-104);c.lineTo(-5,-86);c.fill();O();c.beginPath();c.moveTo(12,-84);c.lineTo(16,-104);c.lineTo(5,-86);c.fill();O();c.fillStyle='#e8c040';c.fillRect(-22,-32,44,10);c.fillStyle='#1a1010';c.fillRect(-22,-28,44,2);eye(-7,-72,4);eye(7,-72,4);c.fillStyle='#fff';c.fillRect(-8,-60,4,5);c.fillRect(4,-60,4,5);c.strokeStyle='#5a3a20';c.lineWidth=7;c.beginPath();c.moveTo(22,-30);c.lineTo(40,-76);c.stroke();c.fillStyle='#3a2a20';ell(c,40,-78,9,12);c.fill();O();break;}
 case 'bamboo':{c.translate(0,b*.3);c.fillStyle='#4a9a4a';rr(c,-16,-110,32,108,10);c.fill();O();c.fillStyle='#2a6a2a';for(let i=0;i<3;i++)c.fillRect(-16,-90+i*30,32,4);c.fillStyle='#8ad07a';c.fillRect(-10,-106,6,98);c.fillStyle='#f0e8d8';ell(c,0,-70,18,22);c.fill();O();c.fillStyle='#c82a2a';c.fillRect(-12,-84,8,3);c.fillRect(4,-84,8,3);eye(-6,-72,3,'#1a1a1a');eye(6,-72,3,'#1a1a1a');c.fillStyle='#c82a2a';ell(c,0,-58,5,3);c.fill();c.strokeStyle='#4a9a4a';c.lineWidth=5;c.beginPath();c.moveTo(14,-60);c.quadraticCurveTo(40,-80+b*2,48,-50);c.stroke();c.fillStyle='#6ac060';ell(c,48,-50,12,5);c.fill();break;}
 case 'umbrella':{c.translate(0,-20+b*2);c.fillStyle='#c8a868';c.fillRect(-3,-40,6,40);c.fillStyle='#f0e4c8';c.fillRect(-10,0,8,16);c.beginPath();c.moveTo(-44,-36);c.quadraticCurveTo(0,-110,44,-36);c.closePath();c.fillStyle=el;c.fill();O();c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=2;for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(0,-90);c.lineTo(i*14,-38);c.stroke();}eye(0,-62,9);c.fillStyle='#c82a2a';c.beginPath();c.moveTo(-8,-46);c.quadraticCurveTo(0,-30+Math.sin(t*5)*4,8,-46);c.fill();break;}
 case 'toad':{c.translate(0,b*.4);c.fillStyle='#6a2a1a';ell(c,0,-34,44,32);c.fill();O();c.fillStyle='#ff7a2a';for(let i=0;i<6;i++){ell(c,-30+i*12,-44+(i%2)*14,5,4);c.fill();}c.fillStyle='#e8a050';ell(c,0,-18,30,14);c.fill();eye(-18,-64,9,'#ffd040');eye(18,-64,9,'#ffd040');c.strokeStyle='#2a0a0a';c.lineWidth=3;c.beginPath();c.moveTo(-26,-30);c.quadraticCurveTo(0,-20,26,-30);c.stroke();break;}
 case 'skull':{c.translate(0,b*.3);c.fillStyle='#2a2a34';c.fillRect(-12,-24,8,24);c.fillRect(5,-24,8,24);c.fillStyle='#5a2a3a';c.beginPath();c.moveTo(-24,-70);c.lineTo(24,-70);c.lineTo(20,-22);c.lineTo(-20,-22);c.closePath();c.fill();O();c.fillStyle='#8a6a3a';for(let i=0;i<3;i++)c.fillRect(-22,-64+i*14,44,5);c.fillStyle='#e8e4d8';ell(c,0,-88,20,20);c.fill();O();c.fillStyle='#1a1018';ell(c,-7,-88,6,7);c.fill();ell(c,7,-88,6,7);c.fill();c.fillStyle=el;ell(c,-7,-88,2.5,2.5);c.fill();ell(c,7,-88,2.5,2.5);c.fill();c.fillStyle='#2a2a34';c.beginPath();c.moveTo(-26,-98);c.lineTo(0,-120);c.lineTo(26,-98);c.lineTo(20,-92);c.lineTo(-20,-92);c.closePath();c.fill();c.fillStyle='#e8c040';c.beginPath();c.moveTo(-4,-108);c.lineTo(-18,-128);c.lineTo(0,-112);c.lineTo(18,-128);c.lineTo(4,-108);c.fill();c.strokeStyle='#d8d8e0';c.lineWidth=4;c.beginPath();c.moveTo(24,-50);c.quadraticCurveTo(54,-80,40,-120);c.stroke();break;}
 case 'fox':{c.translate(0,b*.3);c.fillStyle='#e8f0fa';for(let i=0;i<3;i++){c.save();c.translate(-24,-36);c.rotate(-.9+i*.45+Math.sin(t*3+i)*.1);ell(c,-20,0,26,9);c.fill();O();c.restore();}ell(c,0,-34,30,22);c.fill();O();c.fillRect(-20,-20,7,20);c.fillRect(12,-20,7,20);ell(c,22,-62,18,16);c.fill();O();c.beginPath();c.moveTo(12,-72);c.lineTo(14,-96);c.lineTo(24,-76);c.fill();c.beginPath();c.moveTo(26,-74);c.lineTo(36,-94);c.lineTo(36,-70);c.fill();c.fillStyle=el;c.fillRect(12,-58,22,3);ell(c,40,-58,4,3);c.fill();eye(26,-64,3,'#ffd040');c.fillStyle='#c82a4a';c.fillRect(-4,-52,10,4);break;}
 case 'golem':{c.translate(0,b*.2);c.fillStyle='#6a5a4a';rr(c,-36,-88,72,70,12);c.fill();O();c.fillStyle='#5a4a3a';rr(c,-50,-80,18,50,8);c.fill();O();rr(c,32,-80,18,50,8);c.fill();O();c.fillRect(-26,-20,18,20);c.fillRect(8,-20,18,20);c.fillStyle='#7a6a5a';rr(c,-22,-118,44,36,8);c.fill();O();c.fillStyle=el;c.fillRect(-14,-104,10,6);c.fillRect(4,-104,10,6);c.strokeStyle=el;c.lineWidth=3;c.beginPath();c.moveTo(-20,-70);c.lineTo(0,-50);c.lineTo(20,-70);c.stroke();break;}
 case 'shade':{c.translate(0,-10+b*2);const g=c.createLinearGradient(0,-120,0,10);g.addColorStop(0,'#1a0a2a');g.addColorStop(1,'rgba(40,10,60,0)');c.fillStyle=g;c.beginPath();c.moveTo(-34,0);c.quadraticCurveTo(-40,-110,0,-120);c.quadraticCurveTo(40,-110,34,0);for(let i=0;i<5;i++)c.lineTo(34-i*17,-12+(i%2)*14+Math.sin(t*6+i)*4);c.closePath();c.fill();c.fillStyle='#f0e0ff';c.beginPath();c.moveTo(-14,-82);c.lineTo(-4,-78);c.lineTo(-14,-74);c.fill();c.beginPath();c.moveTo(14,-82);c.lineTo(4,-78);c.lineTo(14,-74);c.fill();c.fillStyle='#d8c060';ell(c,0,-104,10,10);c.fill();c.fillStyle='#1a0a2a';ell(c,4,-106,8,8);c.fill();break;}
 case 'spider':{c.translate(0,b*.4);c.strokeStyle='#1a2a1a';c.lineWidth=6;for(let i=0;i<4;i++){const a=Math.sin(t*4+i)*.15;c.beginPath();c.moveTo(-10,-40);c.quadraticCurveTo(-50-i*8,-90+i*12+a*40,-70-i*6,0);c.stroke();c.beginPath();c.moveTo(10,-40);c.quadraticCurveTo(50+i*8,-90+i*12-a*40,70+i*6,0);c.stroke();}c.fillStyle='#2a4a2a';ell(c,0,-40,40,30);c.fill();O();c.fillStyle='#57d38c';for(let i=0;i<5;i++){ell(c,-20+i*10,-48+(i%2)*8,4,4);c.fill();}c.fillStyle='#f0e8e0';ell(c,0,-90,22,24);c.fill();O();c.fillStyle='#1a3a1a';c.beginPath();c.arc(0,-96,26,Math.PI*1.05,Math.PI*1.95);c.lineTo(28,-60);c.lineTo(18,-90);c.lineTo(-18,-90);c.lineTo(-28,-60);c.closePath();c.fill();O();c.fillStyle='#c82a4a';c.fillRect(-12,-92,6,2);c.fillRect(6,-92,6,2);eye(-8,-86,3.5,'#57d38c');eye(8,-86,3.5,'#57d38c');c.fillStyle='#c82a4a';ell(c,0,-74,3,2);c.fill();c.fillStyle='#57d38c';ell(c,0,-118,6,6);c.fill();break;}
 case 'oni':{c.translate(0,b*.3);c.fillStyle='#2a1a1a';c.fillRect(-22,-36,16,36);c.fillRect(6,-36,16,36);c.fillStyle='#c83a2a';ell(c,0,-70,42,40);c.fill();O();c.fillStyle='#e8c050';c.fillRect(-42,-48,84,16);c.fillStyle='#8a5a20';for(let i=0;i<6;i++)c.fillRect(-40+i*14,-48,6,16);c.fillStyle='#c83a2a';ell(c,-44,-80,14,26);c.fill();O();ell(c,44,-80,14,26);c.fill();O();ell(c,0,-124,28,26);c.fill();O();c.fillStyle='#ffe8a0';c.beginPath();c.moveTo(-18,-140);c.lineTo(-30,-176);c.lineTo(-8,-146);c.fill();O();c.beginPath();c.moveTo(18,-140);c.lineTo(30,-176);c.lineTo(8,-146);c.fill();O();c.fillStyle='#1a0a0a';c.beginPath();c.moveTo(-28,-150);c.quadraticCurveTo(0,-170,28,-150);c.lineTo(22,-140);c.lineTo(-22,-140);c.fill();eye(-10,-126,6,'#ffd040');eye(10,-126,6,'#ffd040');c.fillStyle='#fff';c.fillRect(-14,-108,6,8);c.fillRect(8,-108,6,8);c.strokeStyle='#3a2a2a';c.lineWidth=10;c.beginPath();c.moveTo(48,-60);c.lineTo(70,-150);c.stroke();c.fillStyle='#3a2a2a';rr(c,58,-184,26,50,6);c.fill();c.fillStyle='#ff7a2a';for(let i=0;i<4;i++){ell(c,62+i*6,-190-Math.abs(Math.sin(t*8+i))*14,4,8);c.fill();}break;}
 case 'kitsune':{c.translate(0,-10+b*1.5);c.fillStyle='#e8f4ff';for(let i=0;i<5;i++){c.save();c.translate(-10,-60);c.rotate(-2.2+i*.35+Math.sin(t*2+i)*.08);ell(c,0,-44,13,44);c.fill();O();c.fillStyle='#4fa8ff';ell(c,0,-82,8,10);c.fill();c.fillStyle='#e8f4ff';c.restore();}c.fillStyle='#f4f4ff';c.beginPath();c.moveTo(-30,0);c.lineTo(-20,-90);c.lineTo(20,-90);c.lineTo(34,0);c.closePath();c.fill();O();c.fillStyle='#4fa8ff';c.fillRect(-26,-50,58,8);c.fillStyle='#c8e0ff';c.beginPath();c.moveTo(-20,-90);c.lineTo(0,-60);c.lineTo(20,-90);c.fill();c.fillStyle='#fff';ell(c,0,-110,20,22);c.fill();O();c.beginPath();c.moveTo(-16,-124);c.lineTo(-20,-150);c.lineTo(-4,-130);c.fill();c.beginPath();c.moveTo(16,-124);c.lineTo(20,-150);c.lineTo(4,-130);c.fill();c.fillStyle='#c82a4a';c.fillRect(-14,-114,8,2);c.fillRect(6,-114,8,2);c.fillRect(-1,-128,2,8);eye(-7,-108,3,'#4fa8ff');eye(7,-108,3,'#4fa8ff');c.fillStyle='#bfe0ff';ell(c,-40,-80,14,14);c.fill();c.fillStyle='#e8f8ff';ell(c,-40,-80,8,8);c.fill();break;}
 case 'eclipse':{c.translate(0,b*.5);c.fillStyle='rgba(120,40,200,.25)';ell(c,0,-110,90,90);c.fill();c.fillStyle='#120a1c';c.beginPath();c.moveTo(-60,0);c.quadraticCurveTo(-80,-120,0,-140);c.quadraticCurveTo(80,-120,60,0);c.closePath();c.fill();O();c.fillStyle='#2a1a3a';c.beginPath();c.moveTo(-40,-10);c.lineTo(-30,-110);c.lineTo(30,-110);c.lineTo(40,-10);c.fill();c.fillStyle='#e8c050';c.fillRect(-36,-70,72,8);
  c.fillStyle='#1a0a2a';ell(c,0,-150,36,34);c.fill();c.strokeStyle='#e8c050';c.lineWidth=4;c.beginPath();c.arc(0,-150,44,0,Math.PI*2);c.stroke();c.fillStyle='#f0e8ff';c.beginPath();c.moveTo(-26,-170);c.lineTo(-44,-214);c.lineTo(-14,-178);c.fill();c.beginPath();c.moveTo(26,-170);c.lineTo(44,-214);c.lineTo(14,-178);c.fill();c.fillStyle='#ff4a6a';c.beginPath();c.moveTo(-20,-156);c.lineTo(-6,-150);c.lineTo(-20,-146);c.fill();c.beginPath();c.moveTo(20,-156);c.lineTo(6,-150);c.lineTo(20,-146);c.fill();c.fillStyle='#fff';for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(i*7-3,-134);c.lineTo(i*7,-124);c.lineTo(i*7+3,-134);c.fill();}
  for(let i=0;i<6;i++){const a=t*1.5+i*Math.PI/3;c.fillStyle=['#ff6a3d','#57d38c','#e0b04a','#4fa8ff','#b06aff','#fff'][i];ell(c,Math.cos(a)*80,-110+Math.sin(a)*30,6,6);c.fill();}break;}
 case 'crab':{c.translate(0,b*.3);c.strokeStyle='#6a1a14';c.lineWidth=6;for(let i=0;i<3;i++){c.beginPath();c.moveTo(-30,-26+i*6);c.lineTo(-52-i*4,-8+i*4);c.lineTo(-56-i*4,2);c.stroke();c.beginPath();c.moveTo(30,-26+i*6);c.lineTo(52+i*4,-8+i*4);c.lineTo(56+i*4,2);c.stroke();}
   c.fillStyle='#c8402a';ell(c,0,-36,44,26);c.fill();O();c.fillStyle='#e86a40';ell(c,0,-46,30,10);c.fill();c.fillStyle='#f0e0c0';ell(c,0,-38,18,13);c.fill();O();eye(-7,-41,4,'#ffd040');eye(7,-41,4,'#ffd040');c.fillStyle='#1a0a0a';c.fillRect(-8,-30,16,3);c.fillStyle='#fff';c.fillRect(-7,-30,3,4);c.fillRect(4,-30,3,4);
   for(const sx of[-1,1]){c.save();c.translate(sx*40,-58);c.rotate(sx*(-.4+Math.sin(t*4)*.15));c.fillStyle='#d84a30';ell(c,sx*10,-14,16,12);c.fill();O();c.fillStyle='#2a0a0a';c.beginPath();c.moveTo(sx*4,-22);c.lineTo(sx*26,-18);c.lineTo(sx*8,-12);c.fill();c.restore();}
   c.strokeStyle='#6a1a14';c.lineWidth=3;c.beginPath();c.moveTo(-10,-58);c.lineTo(-12,-74);c.moveTo(10,-58);c.lineTo(12,-74);c.stroke();eye(-12,-77,4);eye(12,-77,4);c.fillStyle=el;ell(c,24,-50,4,4);c.fill();ell(c,-22,-52,3,3);c.fill();break;}
  case 'koi':{c.translate(0,-62+b*2);c.rotate(Math.sin(t*2)*.08);const hg=c.createRadialGradient(0,0,10,0,0,70);hg.addColorStop(0,'rgba(200,240,255,.3)');hg.addColorStop(1,'rgba(200,240,255,0)');c.fillStyle=hg;ell(c,0,0,70,50);c.fill();
   c.save();c.translate(-40,0);c.rotate(Math.sin(t*6)*.3);c.beginPath();c.moveTo(0,0);c.lineTo(-30,-24);c.quadraticCurveTo(-20,0,-30,24);c.closePath();c.fillStyle='#f4f0ea';c.fill();O();c.restore();
   c.beginPath();ell(c,0,0,44,22);c.fillStyle='#f8f4ee';c.fill();O();c.fillStyle='#e8502a';ell(c,8,-6,12,9);c.fill();ell(c,-16,4,10,7);c.fill();c.fillStyle=el;ell(c,-4,-12,6,4);c.fill();
   c.fillStyle='#f0e0d0';c.beginPath();c.moveTo(6,-18);c.lineTo(-10,-36);c.lineTo(-16,-18);c.closePath();c.fill();O();eye(28,-4,5,'#ffe060');c.strokeStyle='#1a0a14';c.lineWidth=2;c.beginPath();c.moveTo(42,4);c.quadraticCurveTo(36,8,32,4);c.stroke();c.strokeStyle='#e8502a';c.beginPath();c.moveTo(40,2);c.quadraticCurveTo(56,8,58,20);c.stroke();break;}
  case 'crow':{c.translate(0,b*.4);for(const sx of[-1,1]){c.save();c.translate(sx*8,-66);c.rotate(sx*(.5+Math.sin(t*8)*.25));c.fillStyle='#1a1a2a';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(sx*50,-30,sx*62,10);c.lineTo(sx*44,4);c.lineTo(sx*48,22);c.lineTo(sx*30,12);c.lineTo(sx*28,26);c.closePath();c.fill();O();c.restore();}
   c.fillStyle='#e8b040';c.fillRect(-10,-18,4,18);c.fillRect(6,-18,4,18);c.beginPath();c.moveTo(-20,-18);c.lineTo(20,-18);c.lineTo(14,-70);c.lineTo(-14,-70);c.closePath();c.fillStyle='#f0ece0';c.fill();O();c.fillStyle=el;c.fillRect(-16,-46,32,6);c.fillStyle='#c83a3a';ell(c,-6,-60,4,4);c.fill();ell(c,6,-60,4,4);c.fill();
   c.fillStyle='#22222e';ell(c,0,-86,18,17);c.fill();O();c.fillStyle='#e8a030';c.beginPath();c.moveTo(10,-88);c.lineTo(34,-80);c.lineTo(10,-76);c.closePath();c.fill();O();eye(6,-90,4,'#ffd040');c.fillStyle='#1a1a1a';c.beginPath();c.moveTo(-6,-100);c.lineTo(2,-114);c.lineTo(8,-100);c.fill();
   c.strokeStyle='#8a6a3a';c.lineWidth=4;c.beginPath();c.moveTo(22,-10);c.lineTo(30,-100);c.stroke();c.strokeStyle='#e8c050';c.lineWidth=2;c.beginPath();c.arc(30,-104,7,0,Math.PI*2);c.stroke();break;}
  case 'kodama':{c.translate(0,b*.5);const g=c.createRadialGradient(0,-50,4,0,-50,60);g.addColorStop(0,'rgba(200,255,200,.35)');g.addColorStop(1,'rgba(200,255,200,0)');c.fillStyle=g;ell(c,0,-50,60,60);c.fill();
   c.fillStyle='#e8eadc';c.beginPath();c.moveTo(-16,0);c.quadraticCurveTo(-22,-40,-12,-46);c.lineTo(12,-46);c.quadraticCurveTo(22,-40,16,0);c.closePath();c.fill();O();ell(c,0,-70,26,28);c.fill();O();c.fillStyle='#1a1a1a';ell(c,-9,-72,4,6);c.fill();ell(c,9,-72,4,6);c.fill();ell(c,0,-58,3,4);c.fill();
   c.fillStyle='#5aa040';c.beginPath();c.moveTo(0,-96);c.quadraticCurveTo(16,-118,26,-104);c.quadraticCurveTo(12,-100,0,-96);c.fill();O();c.strokeStyle='#4a3a20';c.lineWidth=3;c.beginPath();c.moveTo(0,-96);c.lineTo(0,-108);c.stroke();
   c.strokeStyle='#e8eadc';c.lineWidth=6;c.beginPath();c.moveTo(-14,-34);c.lineTo(-28,-20+Math.sin(t*4)*4);c.moveTo(14,-34);c.lineTo(28,-22-Math.sin(t*4)*4);c.stroke();c.fillStyle=el;ell(c,0,-30,4,4);c.fill();break;}
  case 'serpent':{c.translate(0,b*.4);const sc='#2a8aa8';for(let i=0;i<3;i++){c.fillStyle=i%2?'#2a7a98':sc;ell(c,-20+i*20,-14-i*8,46-i*8,16);c.fill();O();}
   c.lineCap='round';c.lineWidth=26;c.strokeStyle='#1a0a14';c.beginPath();c.moveTo(20,-30);c.quadraticCurveTo(50,-80,10,-120);c.stroke();c.lineWidth=20;c.strokeStyle=sc;c.stroke();c.lineWidth=7;c.strokeStyle='#e8f0d8';c.beginPath();c.moveTo(28,-36);c.quadraticCurveTo(44,-80,14,-112);c.stroke();
   c.fillStyle='#ff8a9a';for(let i=0;i<4;i++){c.beginPath();c.moveTo(4-i*8,-142+i*4);c.lineTo(-10-i*8,-168+i*6+Math.sin(t*4+i)*3);c.lineTo(-4-i*8,-138+i*4);c.closePath();c.fill();O();}
   c.fillStyle='#2a9ab8';ell(c,16,-130,26,18);c.fill();O();c.beginPath();c.moveTo(30,-128);c.lineTo(58,-122);c.lineTo(30,-114);c.closePath();c.fill();O();eye(22,-136,5,'#ffe060');c.fillStyle='#f0e0b0';c.beginPath();c.moveTo(10,-146);c.lineTo(4,-168);c.lineTo(18,-148);c.closePath();c.fill();O();
   const pg=c.createRadialGradient(-44,-62,2,-44,-62,18);pg.addColorStop(0,'#ffffff');pg.addColorStop(1,el);c.fillStyle=pg;ell(c,-44,-62+Math.sin(t*3)*6,14,14);c.fill();O();c.strokeStyle='rgba(232,248,255,.7)';c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();c.arc(-44,-62,22+i*4+((t*20)%8),i,i+.7);c.stroke();}break;}
  case 'tengu':{c.translate(0,b*.4);for(const sx of[-1,1]){c.save();c.translate(sx*10,-100);c.rotate(sx*(.4+Math.sin(t*5)*.15));c.fillStyle='#3a2a3a';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(sx*70,-50,sx*86,10);c.lineTo(sx*64,6);c.lineTo(sx*68,30);c.lineTo(sx*44,18);c.lineTo(sx*40,38);c.closePath();c.fill();O();c.restore();}
   c.fillStyle='#2a1a1a';c.fillRect(-18,-30,12,30);c.fillRect(6,-30,12,30);c.beginPath();c.moveTo(-34,-24);c.lineTo(34,-24);c.lineTo(24,-110);c.lineTo(-24,-110);c.closePath();const rg=c.createLinearGradient(0,-110,0,-24);rg.addColorStop(0,'#f4f0e8');rg.addColorStop(1,'#d8d0c0');c.fillStyle=rg;c.fill();O();
   c.fillStyle='#c83a5a';c.fillRect(-28,-70,56,10);for(let i=0;i<4;i++){c.fillStyle='#ffffff';ell(c,-18+i*12,-92,5,5);c.fill();O();}
   c.fillStyle='#d83a2a';ell(c,4,-132,24,24);c.fill();O();c.beginPath();c.moveTo(20,-134);c.quadraticCurveTo(54,-138,60,-126);c.quadraticCurveTo(40,-124,20,-124);c.closePath();c.fill();O();
   c.fillStyle='#ffffff';c.beginPath();c.moveTo(-20,-140);c.quadraticCurveTo(-40,-120,-34,-96);c.lineTo(-18,-118);c.closePath();c.fill();O();c.strokeStyle='#1a0a0a';c.lineWidth=4;c.beginPath();c.moveTo(0,-146);c.lineTo(16,-142);c.stroke();eye(10,-136,4,'#ffe060');c.fillStyle='#1a1a1a';c.beginPath();c.moveTo(-4,-154);c.lineTo(6,-170);c.lineTo(14,-152);c.fill();
   c.save();c.translate(-40,-80);c.rotate(-.5+Math.sin(t*3)*.3);c.strokeStyle='#6a4a2a';c.lineWidth=4;c.beginPath();c.moveTo(0,0);c.lineTo(0,30);c.stroke();c.fillStyle='#5ab050';for(let i=0;i<7;i++){c.save();c.rotate(-1.4+i*.47);ell(c,0,-26,7,22);c.fill();O();c.restore();}c.restore();
   c.fillStyle='#ffb0c8';for(let i=0;i<8;i++){const a=t*2+i*.8;ell(c,Math.cos(a)*80,-90+Math.sin(a*1.3)*50,4,3);c.fill();}break;}
  case 'treant':{c.translate(0,b*.2);c.fillStyle='#4a3424';for(const sx of[-1,1]){c.beginPath();c.moveTo(sx*20,-20);c.quadraticCurveTo(sx*50,-10,sx*62,0);c.lineTo(sx*30,0);c.closePath();c.fill();O();}
   c.strokeStyle='#4a3424';c.lineWidth=9;for(const [x1,y1] of[[-62,-188],[62,-194],[-22,-208],[30,-214]]){c.beginPath();c.moveTo(x1*.3,-146);c.lineTo(x1,y1);c.stroke();}
   c.fillStyle='#3a6a2a';for(const [x1,y1,r] of[[-62,-196,30],[62,-200,32],[-20,-222,34],[30,-226,30],[0,-182,36]]){ell(c,x1,y1+Math.sin(t*2+x1)*2,r,r*.8);c.fill();O();}
   c.beginPath();c.moveTo(-40,0);c.quadraticCurveTo(-50,-80,-34,-150);c.lineTo(34,-150);c.quadraticCurveTo(50,-80,40,0);c.closePath();const tg=c.createLinearGradient(-40,0,40,0);tg.addColorStop(0,'#7a5634');tg.addColorStop(1,'#3a2618');c.fillStyle=tg;c.fill();O();
   c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();c.moveTo(-28+i*14,-10);c.quadraticCurveTo(-32+i*14,-70,-26+i*13,-140);c.stroke();}c.fillStyle='#5a8a3a';ell(c,-30,-40,10,6);c.fill();ell(c,32,-112,9,5);c.fill();
   c.fillStyle='#1a0a0a';c.beginPath();c.moveTo(-24,-112);c.lineTo(-6,-104);c.lineTo(-24,-98);c.fill();c.beginPath();c.moveTo(24,-112);c.lineTo(6,-104);c.lineTo(24,-98);c.fill();c.fillStyle=el;ell(c,-15,-105,3,3);c.fill();ell(c,15,-105,3,3);c.fill();c.fillStyle='#1a0a0a';ell(c,0,-80,13,7+Math.sin(t*2)*2);c.fill();
   c.strokeStyle='#e0c488';c.lineWidth=10;c.beginPath();c.moveTo(-46,-62);c.quadraticCurveTo(0,-44,46,-62);c.stroke();c.strokeStyle='#a88848';c.lineWidth=2;for(let i=-4;i<=4;i++){c.beginPath();c.moveTo(i*10-3,-58+Math.abs(i)*.8);c.lineTo(i*10+3,-50+Math.abs(i)*.8);c.stroke();}
   c.fillStyle='#ffffff';for(const sx of[-24,0,24]){c.beginPath();c.moveTo(sx,-50);c.lineTo(sx+7,-50);c.lineTo(sx+1,-41);c.lineTo(sx+7,-41);c.lineTo(sx+1,-30);c.lineTo(sx-4,-32);c.lineTo(sx+1,-39);c.lineTo(sx-5,-40);c.closePath();c.fill();c.strokeStyle='#8a8070';c.lineWidth=1;c.stroke();}
   c.fillStyle='rgba(200,255,150,.7)';for(let i=0;i<6;i++){ell(c,Math.sin(t+i)*70,-120-i*18+Math.cos(t*1.3+i)*10,3,3);c.fill();}break;}
  }
 if(fl){c.globalCompositeOperation='source-atop';c.fillStyle=`rgba(255,255,255,${Math.min(1,e.flash*4)})`;c.fillRect(-120,-260,240,280);}
 c.restore();}


