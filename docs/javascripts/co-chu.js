(function(){
  var K='pd-scale', S=[0.9,1,1.12,1.25,1.4];
  function get(){var v=parseFloat(localStorage.getItem(K));return S.indexOf(v)>=0?v:1}
  function set(v){document.documentElement.style.setProperty('--pd-scale',v);try{localStorage.setItem(K,v)}catch(e){}}
  set(get());
  function ui(){
    if(document.getElementById('pd-fs')||!document.querySelector('.md-typeset h1'))return;
    var d=document.createElement('div');d.id='pd-fs';
    d.innerHTML='<button type="button" aria-label="Chữ nhỏ hơn">A−</button><button type="button" aria-label="Chữ lớn hơn">A+</button>';
    var b=d.querySelectorAll('button');
    b[0].onclick=function(){var i=S.indexOf(get());if(i>0)set(S[i-1])};
    b[1].onclick=function(){var i=S.indexOf(get());if(i<S.length-1)set(S[i+1])};
    document.body.appendChild(d);
  }
  if(window.document$&&document$.subscribe)document$.subscribe(ui);else document.addEventListener('DOMContentLoaded',ui);
})();
