(function(){
  'use strict';
  var screens=document.querySelectorAll('.screen');
  function show(id){for(var i=0;i<screens.length;i++)screens[i].classList.toggle('active',screens[i].id===id);}
  document.getElementById('btn-assets').addEventListener('click',function(){show('assets');open();});
  document.getElementById('btn-vback').addEventListener('click',function(){show('main');});

  var M=null,tabsEl=document.getElementById('v-tabs'),grid=document.getElementById('v-grid'),sum=document.getElementById('v-sum');
  var TABS=['人物立繪','人物動畫','背景','掌櫃','家紋','特效','配樂與音效'];
  var cur=0,timers=[];

  function open(){
    if(M){render();return;}
    var x=new XMLHttpRequest();
    x.open('GET','data/asset_manifest.json?v=701');
    x.onload=function(){try{M=JSON.parse(x.responseText);}catch(e){sum.textContent='素材清單讀取失敗';return;}buildTabs();render();};
    x.onerror=function(){sum.textContent='素材清單讀取失敗';};
    x.send();
  }
  function buildTabs(){
    tabsEl.innerHTML='';
    TABS.forEach(function(n,i){
      var b=document.createElement('button');b.type='button';b.textContent=n;
      b.addEventListener('click',function(){cur=i;render();});
      tabsEl.appendChild(b);
    });
  }
  function el(cls,html){var d=document.createElement('div');d.className=cls;if(html!==undefined)d.innerHTML=html;return d;}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function thumb(url){var t=el('th');t.style.backgroundImage='url("'+url+'")';return t;}
  function simple(url,label,cls){var c=el('card '+(cls||''));var t=thumb(url);t.setAttribute('role','img');t.setAttribute('aria-label',label);c.appendChild(t);c.appendChild(el('','<small>'+esc(label)+'</small>'));return c;}
  function base(f){return f.split('/').pop().replace(/\.[a-z]+$/,'');}

  function render(){
    timers.forEach(clearInterval);timers=[];
    var kids=tabsEl.children;for(var i=0;i<kids.length;i++)kids[i].classList.toggle('on',i===cur);
    grid.innerHTML='';grid.scrollTop=0;
    var S=M.stats;
    if(cur===0){
      sum.textContent='戰國 150 人：有立繪 '+S['有立繪']+'（水墨新圖 '+S['立繪來源']['水墨新圖']+'、立繪v2 '+S['立繪來源']['立繪v2']+'、立身錄卡 '+S['立繪來源']['戰國立身錄卡']+'，其中通用配給 '+S['其中通用配給（非本人專屬）']+'），待確認 '+S['立繪來源']['待確認']+'。';
      M.people.forEach(function(p){
        var por=p.portrait,c=el('card'+(por.status==='有'?'':' miss'));
        var t=thumb(por.full||'');if(por.status!=='有'){t.style.backgroundImage='none';t.textContent='待確認';}
        c.appendChild(t);
        var src=por.source?'<span class="tagsrc '+(por.source==='戰國立身錄卡'?'card1':por.source==='立繪v2'?'v2':'')+'">'+esc(por.source)+'</span>':'';
        c.appendChild(el('','<b>'+esc(p.name)+'</b><br><small>'+esc(p.tag)+'・'+esc(p.at)+'</small><br>'+src));
        grid.appendChild(c);
      });
    }else if(cur===1){
      sum.textContent='戰國 150 人中有人物動畫（待機＋攻擊）'+S['有動畫']+' 位，其餘待確認；下方另列 12 組職業動作圖。';
      M.people.forEach(function(p){if(p.anim.status!=='有')return;
        ['idle','atk'].forEach(function(k){
          var c=el('card'),sp=el('spr'),n=p.anim.frames[k],fw=p.anim.frame_size[0],fh=p.anim.frame_size[1];
          sp.style.backgroundImage='url("'+p.anim[k]+'")';sp.style.backgroundSize=(n*100)+'% 100%';sp.style.backgroundPositionY='0';
          var f=0;sp.style.backgroundPositionX='0%';
          timers.push(setInterval(function(){f=(f+1)%n;sp.style.backgroundPositionX=(n>1?f*100/(n-1):0)+'%';},k==='idle'?110:80));
          c.appendChild(sp);c.appendChild(el('','<b>'+esc(p.name)+'</b><br><small>'+(k==='idle'?'待機':'攻擊')+' '+n+' 格</small>'));grid.appendChild(c);
        });
      });
      M.job_action_sets.forEach(function(n){grid.appendChild(simple('../assets/act/'+n+'_idle.webp',n+'（職業動作圖）'));});
    }else if(cur===2){
      var tot=0,B=M.backgrounds;for(var g in B)tot+=B[g].length;
      sum.textContent='背景共 '+tot+' 張（舊場景 '+B['城下町與場景（舊）'].length+'、設施 '+B['城下町設施（新）'].length+'、擂台 '+B['武道大會擂台'].length+'、大地圖據點 '+B['大地圖與據點'].length+'）。';
      for(var k in B){grid.appendChild(el('','<b style="grid-column:1/-1">'+esc(k)+'</b>')).style.gridColumn='1/-1';
        B[k].forEach(function(u){grid.appendChild(simple(u,base(u),'wide'));});}
    }else if(cur===3){
      sum.textContent='設施掌櫃 '+Object.keys(M.keepers).length+' 張（日本、中原各 10 種設施）。';
      for(var k in M.keepers)grid.appendChild(simple(M.keepers[k],k,'sq'));
    }else if(cur===4){
      sum.textContent='降鬼七家家紋 '+Object.keys(M.crests).length+' 張。';
      for(var k in M.crests)grid.appendChild(simple(M.crests[k],k,'sq'));
    }else if(cur===5){
      sum.textContent='戰鬥特效序列 '+Object.keys(M.fx).length+' 組（每組為橫排影格，下方顯示整條）。';
      for(var k in M.fx){var c=el('card wide');var t=thumb(M.fx[k].src);t.style.backgroundSize='contain';t.style.aspectRatio=(M.fx[k].frames+'/1');c.appendChild(t);c.appendChild(el('','<small>'+esc(k)+'・'+M.fx[k].frames+' 格</small>'));c.style.gridColumn='1/-1';grid.appendChild(c);}
    }else{
      sum.textContent='配樂與音效：待確認（目前 repo 沒有音檔）。';
      grid.appendChild(el('card miss','<div class="th">待確認</div><small>配樂 bgm</small>'));
      grid.appendChild(el('card miss','<div class="th">待確認</div><small>音效 sfx</small>'));
    }
  }
})();
