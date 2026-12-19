// ===== v6.86 CMD-198：DATA_156/157 三國戰國 300 人併入立志錄人物（TK_PEOPLE 擴充）=====
// 來源 assets/data/tk/tk_people_ext.json；無立繪者 art 為空，畫面由 tkPortrait 顯示剪影。
{
try{const x=new XMLHttpRequest();x.open('GET','assets/data/tk/tk_people_ext.json?v=686',false);x.send();
 if(x.status===200||x.status===0){const L=JSON.parse(x.responseText);const have=new Set(TK_PEOPLE.map(p=>p.id)),hn=new Set(TK_PEOPLE.map(p=>p.n));let n=0;
  for(const p of L){if(!p||!p.id||!p.n||have.has(p.id)||hn.has(p.n))continue;TK_PEOPLE.push(p);have.add(p.id);hn.add(p.n);n++;}
  window.__TKPX=n;}}catch(e){console.error('TKPX '+e.message);}
}
