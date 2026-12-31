(function(){
  var data=JSON.parse(document.getElementById('payload').textContent);
  var gate=document.getElementById('gate'),app=document.getElementById('app');
  var STORE='sibs-stuff-key';
  function un64(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),function(c){return c.charCodeAt(0)})}
  async function open(k){
    var key=await crypto.subtle.importKey('raw',un64(k),'AES-GCM',false,['decrypt']);
    var plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(data.iv)},key,un64(data.text));
    app.innerHTML=new TextDecoder().decode(plain);gate.hidden=true;app.hidden=false;arrange();
  }
  function arrange(){
    var list=document.getElementById('list'),seg=app.querySelector('.seg');if(!list||!seg)return;
    var original=list.querySelector('table'),rows=[].slice.call(original.querySelectorAll('tbody tr'));seg.hidden=false;
    function byTopic(){var g={};rows.forEach(function(r){(g[r.dataset.topic]=g[r.dataset.topic]||[]).push(r)});
      return Object.keys(g).sort().map(function(n){var t=original.cloneNode(true),b=t.querySelector('tbody');t.querySelector('caption').textContent=n+' ('+g[n].length+')';b.textContent='';g[n].forEach(function(r){b.appendChild(r.cloneNode(true))});return t})}
    seg.addEventListener('click',function(e){var v=e.target.dataset.view;if(!v)return;
      seg.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(b===e.target))});
      list.replaceChildren.apply(list,v==='topic'?byTopic():[original])});
  }
  async function start(){
    var m=location.hash.match(/^#k=([\w-]+)$/),saved=null;
    try{saved=localStorage.getItem(STORE)}catch(_){}
    if(m){try{await open(m[1]);
      // Take the key out of the address bar only once this device has it saved.
      try{localStorage.setItem(STORE,m[1]);history.replaceState(null,'',location.pathname)}catch(_){}
      return}catch(_){}}
    if(saved){try{await open(saved);return}catch(_){}}
    gate.hidden=false;
  }
  var form=document.getElementById('form');
  if(form&&data.slot){
    var pw=document.getElementById('pw'),msg=document.getElementById('msg'),go=document.getElementById('go');
    document.getElementById('show').addEventListener('change',function(e){pw.type=e.target.checked?'text':'password'});
    form.addEventListener('submit',async function(e){
      e.preventDefault();msg.textContent='Opening…';go.disabled=true;
      try{
        var s=data.slot,base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.value.normalize('NFKC').trim()),'PBKDF2',false,['deriveKey']);
        var wrap=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:un64(s.salt),iterations:s.iterations},base,{name:'AES-GCM',length:256},false,['decrypt']);
        var raw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(s.iv)},wrap,un64(s.key)));
        var k=btoa(String.fromCharCode.apply(null,raw));
        await open(k);try{localStorage.setItem(STORE,k)}catch(_){}
        pw.value='';msg.textContent='';var h=app.querySelector('h1');if(h){h.tabIndex=-1;h.focus()}
      }catch(_){msg.textContent='That password did not work. Check it and try again.';pw.focus()}
      go.disabled=false;
    });
  }
  window.addEventListener('hashchange',function(){if(app.hidden)start()});
  start();
})();
