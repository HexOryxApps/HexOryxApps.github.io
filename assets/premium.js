/* Premium motion layer. Small, dependency free, and off when reduced motion is on. */
(function(){
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;
  var $$ = function(s){return [].slice.call(document.querySelectorAll(s))};
  var clamp = function(v){return Math.max(0,Math.min(1,v))};

  var foot = document.querySelector('footer'), giant;
  if (foot){ giant = document.createElement('div'); giant.className='giant'; giant.setAttribute('aria-hidden','true'); giant.textContent='HEX ORYX'; foot.appendChild(giant); }

  if (fine) $$('.app-card,.value,.feature,.rm,.other-app').forEach(function(c){
    c.classList.add('lit-card');
    c.addEventListener('pointermove',function(e){ var r=c.getBoundingClientRect(); c.style.setProperty('--cx',(e.clientX-r.left)+'px'); c.style.setProperty('--cy',(e.clientY-r.top)+'px'); });
    c.addEventListener('pointerleave',function(){ c.style.setProperty('--cx','-400px'); });
  });
  if (reduce){ if(giant) giant.style.setProperty('--fill','100%'); return; }

  /* hexagon grid lit by the pointer */
  var hg = document.querySelector('.hexgrid');
  if (hg){
    var tx=.5,ty=.3,x=.5,y=.3,moved=false;
    hg.parentNode.addEventListener('pointermove',function(e){var r=hg.getBoundingClientRect(); tx=(e.clientX-r.left)/r.width; ty=(e.clientY-r.top)/r.height; moved=true;});
    (function loop(t){
      if (scrollY < innerHeight*1.4){
        if(!moved){ tx=.5+.34*Math.sin(t/2600||0); ty=.34+.18*Math.cos(t/3400||0); }
        x+=(tx-x)*.07; y+=(ty-y)*.07; hg.style.setProperty('--sx',(x*100)+'%'); hg.style.setProperty('--sy',(y*100)+'%');
      }
      requestAnimationFrame(loop);
    })(0);
  }

  /* magnetic buttons */
  if (fine) $$('.btn,.store-btn').forEach(function(b){
    b.addEventListener('pointermove',function(e){ var r=b.getBoundingClientRect(); b.style.translate=((e.clientX-r.left-r.width/2)*.18)+'px '+((e.clientY-r.top-r.height/2)*.28)+'px'; });
    b.addEventListener('pointerleave',function(){ b.style.translate=''; });
  });

  /* paragraphs that light up word by word as you read */
  var words=[];
  $$('.about-grid p').forEach(function(p){
    p.classList.remove('reveal'); p.classList.add('scrub');
    (function walk(n){ [].slice.call(n.childNodes).forEach(function(c){
      if(c.nodeType===3){ var f=document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(function(s){ if(!s) return; if(/^\s+$/.test(s)){f.appendChild(document.createTextNode(s));return;} var w=document.createElement('span'); w.className='lw'; w.textContent=s; f.appendChild(w); words.push(w); }); n.replaceChild(f,c); }
      else walk(c);
    }); })(p);
  });

  var stage=document.querySelector('.stage'), marquee=document.querySelector('.marquee'), film=document.querySelector('.film-frame'), nav=document.querySelector('.nav');
  var last=scrollY, skew=0, queued=false;
  function update(){
    queued=false; var y=scrollY, v=y-last; last=y;
    if (stage) stage.style.setProperty('--s', clamp(y/(innerHeight*.8)).toFixed(3));
    if (marquee){ skew=Math.max(-2.2,Math.min(2.2,v*.05)); marquee.style.setProperty('--skew',skew+'deg'); clearTimeout(marquee._t); marquee._t=setTimeout(function(){marquee.style.setProperty('--skew','0deg')},140); marquee.style.transition='transform .5s cubic-bezier(.16,1,.3,1)'; }
    if (nav && Math.abs(v)>4) nav.classList.toggle('hidden-nav', v>0 && y>600);
    if (words.length){ var a=words[0].getBoundingClientRect().top, b=words[words.length-1].getBoundingClientRect().bottom, p=clamp((innerHeight*.86-a)/((b-a)+innerHeight*.3)), n=Math.round(p*words.length); words.forEach(function(w,i){w.classList.toggle('on',i<n)}); }
    if (film){ var r=film.getBoundingClientRect(); film.style.setProperty('--fz',(.9+.1*clamp((innerHeight-r.top)/(innerHeight*.75))).toFixed(3)); }
    if (giant){ var g=giant.getBoundingClientRect(); giant.style.setProperty('--fill',(clamp((innerHeight-g.top)/g.height)*100)+'%'); }
  }
  addEventListener('scroll',function(){ if(!queued){queued=true; requestAnimationFrame(update);} },{passive:true});
  update();
})();
