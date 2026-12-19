// ===== v6.91 3D 城鎮／迷宮人物：每人依自己造型繪製（taiko_looks），走路有行走動作 =====
// 包裝 chibi／animChibi（sea.js 已把 3D 人物換成動作立牌貼圖）：改用 tkDrawFigure 預先畫好的影格（待機 5 張、行走 8 張）。
const TKW={c:{},on:true};
function tkwFrames(person,key){if(TKW.c[key])return TKW.c[key];const T=R.T,L=tkLookOf(person);if(!L)return null;
 const seed=(tkLkHash(L.n)%100)/100,mk=(pose,n)=>{const out=[];const per=TKLK_PER[pose],nf=TKLK_NF[pose];
  for(let i=0;i<n;i++){const cv=document.createElement('canvas');cv.width=144;cv.height=192;const c=cv.getContext('2d');
   const fi=Math.floor(i*nf/n),t=(((fi+.5)/nf-seed)%1+1)%1*per;tkDrawFigure(c,72,186,172,L,{pose,t,face:1});
   const tx=new T.CanvasTexture(cv);tx.anisotropy=4;out.push(tx);}return out;};
 return TKW.c[key]={idle:mk('idle',5),walk:mk('walk',8)};}
try{if(typeof chibi==='function'&&typeof tkDrawFigure==='function'){const _tkwCh=chibi;chibi=function(d,opt){const g=_tkwCh.apply(this,arguments);
  try{const u=g.userData,sp=u.spr;if(!TKW.on||!sp||!R||!R.T)return g;
   let person=d;if(opt&&opt.hero){const h=G.party.find(x=>x.def===d);if(h)person=h;}
   const nm=((person&&(person.name||person.n))||(d&&(d.name||d.n))||'')+'';const key=nm+'|'+((d&&d.id)||'')+'|'+((person&&person.job)||'');
   const F=tkwFrames(person,key);if(!F)return g;u.tkw=F;sp.material.color.setRGB(1,1,1);sp.material.map=F.idle[0];sp.material.needsUpdate=true;
   const H=u.sH||96;sp.scale.set(H*.75*1.1,H*1.1,1);u.sH=H*1.1;for(const ch of g.children)if(ch.isSprite&&ch!==sp&&ch.center&&ch.center.y===0)ch.position.y=H*1.12+4;u.tkwSeed=(tkLkHash(nm)%97)/97*3;
  }catch(e){console.error('TKW chibi '+e.message);}return g;};}}catch(e){console.error('TKW hook '+e.message);}
try{if(typeof animChibi==='function'){const _tkwAn=animChibi;animChibi=function(g,t,moving){const r=_tkwAn.apply(this,arguments);
  try{const u=g.userData,sp=u.spr,F=u.tkw;if(!sp||!F)return r;const tt=t+(u.tkwSeed||0);
   const arr=moving?F.walk:F.idle,per=moving?TKLK_PER.walk:TKLK_PER.idle,i=Math.floor(((tt/per)%1+1)%1*arr.length)%arr.length;
   if(sp.material.map!==arr[i]){sp.material.map=arr[i];sp.material.needsUpdate=true;}u.act=moving?'move':'idle';
   if(moving)sp.position.y=0; // 行走影格自帶起伏
  }catch(e){console.error('TKW anim '+e.message);}return r;};}}catch(e){console.error('TKW hook2 '+e.message);}
