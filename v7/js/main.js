(function(){
  'use strict';
  var screens={title:document.getElementById('title'),main:document.getElementById('main')};
  function show(name){
    for(var k in screens)screens[k].classList.toggle('active',k===name);
  }
  document.getElementById('btn-start').addEventListener('click',function(){show('main');});
  document.getElementById('btn-back').addEventListener('click',function(){show('title');});
})();
