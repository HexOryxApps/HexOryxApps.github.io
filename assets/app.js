/* Three small behaviours: the honeycomb light, one gentle entrance, and the film player. */
(function(){
'use strict';
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, coarse=matchMedia('(pointer: coarse)').matches;
var $$=function(s){ return [].slice.call(document.querySelectorAll(s)); };
$$('.yr').forEach(function(e){ e.textContent=new Date().getFullYear(); });

/* honeycomb: thin lines that brighten around the pointer; the cell under it warms, then cools */
var R=36, W=R*Math.sqrt(3), H=R*1.5, REACH=290;
$$('.comb').forEach(function(box){
  var cv=document.createElement('canvas'); cv.setAttribute('aria-hidden','true'); box.insertBefore(cv,box.firstChild);
  var c=cv.getContext('2d'), rgb=getComputedStyle(box).getPropertyValue('--comb').trim(), giant=box.querySelector('.giant');
  var w,h,base,x,y,tx,ty,homeX,homeY,heat={},live=false,seen=true,last=0,size=0;
  function hex(g,cx,cy){ g.moveTo(cx,cy-R); g.lineTo(cx+W/2,cy-R/2); g.lineTo(cx+W/2,cy+R/2); g.lineTo(cx,cy+R); g.lineTo(cx-W/2,cy+R/2); g.lineTo(cx-W/2,cy-R/2); g.closePath(); }
  function centre(q,r){ return [q*W+(r&1?W/2:0), r*H]; }
  function fit(){
    var d=Math.min(devicePixelRatio||1,2), b=box.getBoundingClientRect(); if(Math.abs(b.width-w)<1&&Math.abs(b.height-h)<1) return;
    w=b.width; h=b.height; cv.width=w*d; cv.height=h*d; c.setTransform(d,0,0,d,0,0);
    base=document.createElement('canvas'); base.width=cv.width; base.height=cv.height; var g=base.getContext('2d'); g.scale(d,d);
    g.beginPath(); for(var r=-1;r*H<h+R;r++) for(var q=-1;q*W<w+W;q++){ var p=centre(q,r); hex(g,p[0],p[1]); }
    g.lineWidth=1; g.strokeStyle='rgba('+rgb+',.085)'; g.stroke();
    homeX=w*(w>800?.72:.8); homeY=giant?h*.3:h*(w>800?.36:.2); x=tx=homeX; y=ty=homeY; draw();
  }
  function draw(){
    c.clearRect(0,0,w,h); c.drawImage(base,0,0,w,h);
    var g=c.createRadialGradient(x,y,0,x,y,REACH*1.25); g.addColorStop(0,'rgba('+rgb+',.13)'); g.addColorStop(1,'rgba('+rgb+',0)'); c.fillStyle=g; c.fillRect(x-REACH*1.3,y-REACH*1.3,REACH*2.6,REACH*2.6);
    for(var k in heat){ var a=k.split(','), p=centre(+a[0],+a[1]); c.beginPath(); hex(c,p[0],p[1]); c.fillStyle='rgba('+rgb+','+(heat[k]*.17).toFixed(3)+')'; c.fill(); }
    var g2=c.createRadialGradient(x,y,0,x,y,REACH); g2.addColorStop(0,'rgba('+rgb+',.62)'); g2.addColorStop(.45,'rgba('+rgb+',.24)'); g2.addColorStop(1,'rgba('+rgb+',0)');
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

if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); },{rootMargin:'0px 0px -8% 0px'});
  $$('.in-up').forEach(function(e){ io.observe(e); });
} else $$('.in-up').forEach(function(e){ e.classList.add('in'); });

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
