// ===== v6.93 城鎮／家裡／迷宮：點一下地面就走過去（滑鼠與手機都可） =====
const TKCK={down:null,go:null,stuck:0,last:null};
function tkCkGround(p){try{if(!R||!R.camera||!R.T)return null;const T=R.T;const nd=new T.Vector2(p.x/W*2-1,-(p.y/H)*2+1);const rc=new T.Raycaster();rc.setFromCamera(nd,R.camera);
 const o=rc.ray.origin,d=rc.ray.direction;if(Math.abs(d.y)<1e-4)return null;const k=-o.y/d.y;if(k<=0)return null;return {x:o.x+d.x*k,y:o.z+d.z*k};}catch(e){console.error('TKCK ray '+e.message);return null;}}
function tkCkOk(){return G.scene==='field'&&!G.overlay&&!G.dialog&&!G.trans&&G.map;}
try{cv.addEventListener('pointerdown',e=>{try{const p=toLogic(e);TKCK.down=tkCkOk()&&!hitUI(p)?{p,t:performance.now(),id:e.pointerId,mv:0}:null;}catch(err){}});
 cv.addEventListener('pointermove',e=>{const d=TKCK.down;if(d&&e.pointerId===d.id){const p=toLogic(e);d.mv=Math.max(d.mv,Math.hypot(p.x-d.p.x,p.y-d.p.y));}});
 cv.addEventListener('pointerup',e=>{try{const d=TKCK.down;TKCK.down=null;if(!d||e.pointerId!==d.id||!tkCkOk())return;if(d.mv>14||performance.now()-d.t>450)return;
  const g=tkCkGround(d.p);if(!g)return;if(typeof blocked==='function'&&blocked(g.x,g.y)){toast('那裡走不過去',900);return;}
  TKCK.go={x:g.x,y:g.y,t0:performance.now()};TKCK.stuck=0;TKCK.last=null;try{SFX.sel();}catch(_){}}catch(err){console.error('TKCK up '+err.message);}});}catch(e){console.error('TKCK hook '+e.message);}
try{if(typeof fieldUpdate==='function'){const _ckFu=fieldUpdate;fieldUpdate=function(dt){const g=TKCK.go,p=G.player;
  if(!g||!p||!tkCkOk()||joy.active||keys.left||keys.right||keys.up||keys.down){if(g&&(joy.active&&(Math.abs(joy.dx)+Math.abs(joy.dy)>.15)||keys.left||keys.right||keys.up||keys.down))TKCK.go=null;return _ckFu.apply(this,arguments);}
  const dx=g.x-p.x,dy=g.y-p.y,l=Math.hypot(dx,dy);if(l<8){TKCK.go=null;return _ckFu.apply(this,arguments);}
  const k=Math.min(1,l/40)/l;joy.active=true;joy.dx=dx*k;joy.dy=dy*k;let r;try{r=_ckFu.apply(this,arguments);}finally{joy.active=false;joy.dx=joy.dy=0;}
  const last=TKCK.last;if(last&&Math.hypot(p.x-last.x,p.y-last.y)<.5){TKCK.stuck+=dt||0;if(TKCK.stuck>.6)TKCK.go=null;}else TKCK.stuck=0;TKCK.last={x:p.x,y:p.y};return r;};}}catch(e){console.error('TKCK hook2 '+e.message);}
// 目標記號
try{if(typeof fieldHUD==='function'){const _ckHud=fieldHUD;fieldHUD=function(){const r=_ckHud.apply(this,arguments);try{const g=TKCK.go;if(g&&typeof proj==='function'&&R&&R.camera){const s=proj(g.x,g.y,0);if(s.vis){const t=G.t||0,a=.6+.3*Math.sin(t*8);
  ctx.save();ctx.strokeStyle=`rgba(255,210,110,${a})`;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(s.x,s.y,18+3*Math.sin(t*6),7,0,0,7);ctx.stroke();ctx.fillStyle=`rgba(255,230,160,${a})`;ctx.beginPath();ctx.moveTo(s.x,s.y-6);ctx.lineTo(s.x-7,s.y-22);ctx.lineTo(s.x+7,s.y-22);ctx.fill();ctx.restore();}}}catch(e){console.error('TKCK mark '+e.message);}return r;};}}catch(e){console.error('TKCK hook3 '+e.message);}
