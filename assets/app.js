/* Page behaviour: the honeycomb light, text and panel motion, phone screens, and the film player. */
(function(){
'use strict';
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, coarse=matchMedia('(pointer: coarse)').matches;
var $$=function(s){ return [].slice.call(document.querySelectorAll(s)); };
$$('.yr').forEach(function(e){ e.textContent=new Date().getFullYear(); });

/* honeycomb: thin lines that brighten around the pointer; the cell under it warms, then cools */
var R=36, W=62, H=54, REACH=290;
$$('.comb').forEach(function(box){
  var cv=document.createElement('canvas'); cv.setAttribute('aria-hidden','true'); box.insertBefore(cv,box.firstChild);
  var c=cv.getContext('2d'), rgb=getComputedStyle(box).getPropertyValue('--comb').trim(), giant=box.querySelector('.giant');
  var w,h,grid,x,y,tx,ty,homeX,homeY,heat={},live=false,seen=true,last=0,size=0;
  function hex(g,cx,cy){ g.moveTo(cx,cy-R); g.lineTo(cx+W/2,cy-R/2); g.lineTo(cx+W/2,cy+R/2); g.lineTo(cx,cy+R); g.lineTo(cx-W/2,cy+R/2); g.lineTo(cx-W/2,cy-R/2); g.closePath(); }
  function centre(q,r){ return [q*W+(r&1?W/2:0), r*H]; }
  function fit(){
    var d=Math.min(devicePixelRatio||1,2), bw=box.clientWidth, bh=box.clientHeight; if(bw===w&&bh===h) return;
    w=bw; h=bh; cv.width=w*d; cv.height=h*d; c.setTransform(d,0,0,d,0,0);
    /* one repeating tile holds the faint lines, so no second full-size bitmap is kept */
    var tile=document.createElement('canvas'); tile.width=W*d; tile.height=H*2*d; var g=tile.getContext('2d'); g.scale(d,d);
    g.beginPath(); for(var r=-1;r<4;r++) for(var q=-1;q<3;q++){ var p=centre(q,r); hex(g,p[0],p[1]); }
    g.lineWidth=1; g.strokeStyle='rgba('+rgb+',.085)'; g.stroke();
    grid=c.createPattern(tile,'repeat'); grid.setTransform(new DOMMatrix().scale(1/d));
    homeX=w*(w>800?.72:.8); homeY=giant?h*.3:h*(w>800?.36:.2); x=tx=homeX; y=ty=homeY; draw();
  }
  function draw(){
    c.clearRect(0,0,w,h); c.fillStyle=grid; c.fillRect(0,0,w,h);
    var g=c.createRadialGradient(x,y,0,x,y,REACH*1.25); g.addColorStop(0,'rgba('+rgb+',.13)'); g.addColorStop(1,'rgba('+rgb+',0)'); c.fillStyle=g; c.fillRect(x-REACH*1.3,y-REACH*1.3,REACH*2.6,REACH*2.6);
    for(var k in heat){ var a=k.split(','), p=centre(+a[0],+a[1]); c.beginPath(); hex(c,p[0],p[1]); c.fillStyle='rgba('+rgb+','+(heat[k]*.17).toFixed(3)+')'; c.fill(); }
    var g2=c.createRadialGradient(x,y,0,x,y,REACH); g2.addColorStop(0,'rgba('+rgb+','+(box.classList.contains('product')?.42:.62)+')'); g2.addColorStop(.45,'rgba('+rgb+',.24)'); g2.addColorStop(1,'rgba('+rgb+',0)');
    c.beginPath(); for(var r=Math.floor((y-REACH)/H);r*H<y+REACH;r++) for(var q=Math.floor((x-REACH)/W)-1;q*W<x+REACH;q++){ var m=centre(q,r); hex(c,m[0],m[1]); }
    c.lineWidth=1; c.strokeStyle=g2; c.stroke();
    if(giant&&!coarse){ var gb=giant.getBoundingClientRect(), bb=box.getBoundingClientRect(); giant.style.setProperty('--gx',(x-gb.left+bb.left).toFixed(0)+'px'); giant.style.setProperty('--gy',(y-gb.top+bb.top).toFixed(0)+'px'); }
  }
  function tick(t){
    var dt=Math.min(.05,(t-last)/1000||.016), k=1-Math.exp(-dt*7), hot=false; last=t;
    x+=(tx-x)*k; y+=(ty-y)*k;
    for(var i in heat){ heat[i]*=Math.exp(-dt*1.9); if(heat[i]<.02) delete heat[i]; else hot=true; }
    draw();
    if(seen&&(hot||Math.abs(tx-x)+Math.abs(ty-y)>.4)) requestAnimationFrame(tick); else live=false;
  }
  function wake(){ if(!live&&seen){ live=true; last=performance.now(); requestAnimationFrame(tick); } }
  function warm(px,py){ /* nearest cell centre */
    var best,bd=1e9,r0=Math.round(py/H); for(var r=r0-1;r<=r0+1;r++){ var q=Math.round((px-(r&1?W/2:0))/W), p=centre(q,r), d=(p[0]-px)*(p[0]-px)+(p[1]-py)*(p[1]-py); if(d<bd){ bd=d; best=q+','+r; } } heat[best]=1;
  }
  function to(cx,cy){ var b=cv.getBoundingClientRect(); tx=cx-b.left; ty=cy-b.top; warm(tx,ty); wake(); }
  fit(); new ResizeObserver(fit).observe(box);
  if(reduce) return;
  new IntersectionObserver(function(e){ seen=e[0].isIntersecting; }).observe(box);
  box.addEventListener('pointermove',function(e){ to(e.clientX,e.clientY); },{passive:true});
  if(coarse){
    box.addEventListener('touchmove',function(e){ to(e.touches[0].clientX,e.touches[0].clientY); },{passive:true});
    /* without a cursor, the light travels down the honeycomb as you scroll */
    addEventListener('scroll',function(){ if(!seen) return; var b=cv.getBoundingClientRect(); tx=homeX-(w*.45)*Math.min(1,Math.max(0,-b.top/h)); ty=Math.max(homeY,innerHeight*.4-b.top); wake(); },{passive:true});
  } else box.addEventListener('pointerleave',function(){ tx=homeX; ty=homeY; wake(); });
});

/* headlines rise word by word; groups arrive one after another */
var clamp=function(v){ return v<0?0:v>1?1:v; };
if(!reduce){
  $$('h2').forEach(function(h){
    h.innerHTML=h.textContent.trim().split(/\s+/).map(function(t,i){ return '<span class="w"><span style="--i:'+i+'">'+t.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</span></span>'; }).join(' ');
  });
  $$('.can,.four,.table tbody,.tour').forEach(function(p){ [].forEach.call(p.children,function(c,i){ c.style.setProperty('--d',innerWidth>560?i%4:0); }); });
  var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting||e.boundingClientRect.top<0){ e.target.classList.add('in'); io.unobserve(e.target); } }); },{rootMargin:'0px 0px -9% 0px'});
  $$('h2,.in-up,.levels').forEach(function(e){ io.observe(e); });
}

/* phone screens: slide to the next view, like the app itself */
function show(imgs,n){ imgs.forEach(function(m,i){ m.className=i<n?'past':i>n?'next':''; }); }
if(!reduce) addEventListener('load',function(){
  $$('.pair .phone[data-more]').forEach(function(ph,k){
    var box=ph.querySelector('.screen'), imgs=[box.querySelector('img')], n=0, turns=0, seen=true;
    ph.dataset.more.split(' ').forEach(function(src){ var m=new Image(600,1303); m.alt=''; m.className='next'; m.src=src; box.appendChild(m); imgs.push(m); });
    new IntersectionObserver(function(e){ seen=e[0].isIntersecting; },{threshold:.3}).observe(ph);
    Promise.all(imgs.map(function(m){ return m.decode(); })).then(function(){
      setTimeout(function(){ var t=setInterval(function(){
        if(!seen||document.hidden) return;
        n=(n+1)%imgs.length; show(imgs,n);
        if(!n&&++turns===4) clearInterval(t); /* comes to rest on the first screen */
      },4600); },1200+k*2300);
    }).catch(function(){});
  });
});

/* app tour beside a phone that stays in view */
var tour=document.querySelector('.tour'), stops=[], shots=[], at=-1;
if(tour&&!reduce){
  var tx=document.createElement('div'); tx.className='tourx on'; tour.parentNode.insertBefore(tx,tour); tx.appendChild(tour);
  var st=document.createElement('div'); st.className='stick'; st.setAttribute('aria-hidden','true'); st.innerHTML='<div class="phone"><span class="screen"></span></div>'; tx.appendChild(st);
  stops=[].slice.call(tour.children);
  stops.forEach(function(li){ var m=li.querySelector('img').cloneNode(); m.className='next'; st.querySelector('.screen').appendChild(m); shots.push(m); });
}

/* values tied to scroll and pointer, eased towards their target; the loop sleeps once everything has settled */
var moves=[], running=false, prose=[], vh=innerHeight;
function move(el,prop,rate,target){ moves.push({el:el,prop:prop,rate:rate,target:target,v:null}); }
if(!reduce){
  $$('.pair figure').forEach(function(p,i){ move(p,'--y',9,function(){ return -Math.min(scrollY,vh)*(i?.13:.05); }); });
  $$('.shots').forEach(function(box){ [].forEach.call(box.children,function(p,i){ move(p,'--y',9,function(){ var b=box.getBoundingClientRect(); return Math.max(-1,Math.min(1,(b.top+b.height/2-vh/2)/vh))*(i?74:26)*(innerWidth>800?1:.5); }); }); });
  $$('.product,.film-frame').forEach(function(p){ move(p,'--e',9,function(){ var k=clamp((vh-p.getBoundingClientRect().top)/(vh*.62)); return 1-(1-k)*(1-k); }); });
  var big=document.querySelector('.giant');
  move(big,'--e',8,function(){ var left=document.documentElement.scrollHeight-scrollY-vh; return clamp(1.05-left/(big.offsetHeight*1.5)); });
  $$('.prose p').forEach(function(p){
    (function walk(n){ [].slice.call(n.childNodes).forEach(function(c){
      if(c.nodeType!==3) return walk(c);
      var f=document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(function(t){ if(!t.trim()){ f.appendChild(document.createTextNode(t)); return; } var s=document.createElement('span'); s.className='lit'; s.textContent=t; f.appendChild(s); prose.push(s); }); n.replaceChild(f,c);
    }); })(p);
  });
  if(!coarse){
    $$('.hero,.product').forEach(function(box){
      var g=box.querySelector('.pair,.shots'), px=0, py=0; if(!g) return;
      move(g,'--mx',6,function(){ return px; }); move(g,'--my',6,function(){ return py; });
      box.addEventListener('pointermove',function(e){ var b=box.getBoundingClientRect(); px=(e.clientX-b.left)/b.width*2-1; py=Math.max(-1,Math.min(1,(e.clientY-b.top)/b.height*2-1)); go(); },{passive:true});
      box.addEventListener('pointerleave',function(){ px=py=0; go(); });
    });
    $$('.btn,.store').forEach(function(b){
      b.addEventListener('pointermove',function(e){ var r=b.getBoundingClientRect(); b.style.translate=((e.clientX-r.left-r.width/2)*.08).toFixed(1)+'px '+((e.clientY-r.top-r.height/2)*.16).toFixed(1)+'px'; });
      b.addEventListener('pointerleave',function(){ b.style.translate=''; });
    });
  }
  var then=0, frame=function(t){
    var dt=Math.min(.05,(t-then)/1000||.016), busy=false; then=t;
    var T=moves.map(function(m){ return m.target(); });
    if(prose.length){ var a=prose[0].getBoundingClientRect().top, z=prose[prose.length-1].getBoundingClientRect().bottom, n=Math.round(clamp((vh*.84-a)/((z-a)+vh*.16))*prose.length); }
    if(stops.length){ var mid=vh*.5+30, best=0, bd=1e9; stops.forEach(function(li,i){ var b=li.getBoundingClientRect(), d=Math.abs(b.top+b.height/2-mid); if(d<bd){ bd=d; best=i; } }); }
    moves.forEach(function(m,i){
      if(m.v===null) m.v=T[i]; else if(Math.abs(T[i]-m.v)<(m.prop==='--y'?.05:.0015)){ if(m.v===T[i]) return; m.v=T[i]; } else { m.v+=(T[i]-m.v)*(1-Math.exp(-dt*m.rate)); busy=true; }
      m.el.style.setProperty(m.prop,m.v.toFixed(4));
    });
    prose.forEach(function(s,i){ s.classList.toggle('on',i<n); });
    if(stops.length&&best!==at){ at=best; show(shots,at); stops.forEach(function(li,i){ li.classList.toggle('now',i===at); }); }
    if(busy) requestAnimationFrame(frame); else running=false;
  };
  var go=function(){ if(!running){ running=true; then=performance.now(); requestAnimationFrame(frame); } };
  addEventListener('scroll',go,{passive:true}); addEventListener('resize',function(){ vh=innerHeight; go(); }); addEventListener('load',go); go();
}

/* the app film: phones held upright get the vertical cut when there is one */
var vid=document.querySelector('.film-frame video');
if(vid){
  var f=vid.parentNode, b=f.querySelector('.film-play');
  if(vid.dataset.tall && matchMedia('(max-width:640px) and (orientation:portrait)').matches){
    f.querySelector('.fp-label i').textContent=vid.dataset.tallLength; vid.poster=vid.dataset.tallPoster; vid.querySelector('source').src=vid.dataset.tall; f.classList.add('tall'); vid.load();
  }
  b.addEventListener('click',function(){ vid.play(); vid.focus(); });
  vid.addEventListener('play',function(){ vid.controls=true; f.classList.add('playing'); });
  vid.addEventListener('pause',function(){ if(!vid.seeking) f.classList.remove('playing'); });
  vid.addEventListener('ended',function(){ f.classList.remove('playing'); });
  new IntersectionObserver(function(e){ if(!e[0].isIntersecting&&!vid.paused) vid.pause(); },{threshold:.2}).observe(vid);
}
})();
