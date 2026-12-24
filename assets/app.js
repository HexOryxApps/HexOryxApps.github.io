/* Page behaviour: everything that moves but is not the landscape. */
(function(){
'use strict';
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var $$ = function(s,r){ return [].slice.call((r||document).querySelectorAll(s)); };
var clamp = function(v){ return v<0?0:v>1?1:v; };
$$('.yr').forEach(function(e){ e.textContent=new Date().getFullYear(); });

/* pinned stretches: one tick per step */
var stretches=$$('.stretch').map(function(el){
  var steps=$$('.step',el), box=el.querySelector('.ticks'), ticks=[];
  if (box) steps.forEach(function(){ var i=document.createElement('i'); box.appendChild(i); ticks.push(i); });
  return {el:el, steps:steps, ticks:ticks, on:-1};
}).filter(function(s){ return s.steps.length; });

var nav=document.querySelector('.nav'), tones=$$('[data-tone]'), vows=$$('.vows li'), veils=$$('.veil').map(function(v){ return {el:v, box:v.closest('section')}; }), build=document.querySelector('.build'), film=document.querySelector('.film-frame'), last=scrollY, queued=false;
var edges=build?$$('.edge',build):[], ol=build&&build.querySelector('ol'), hexa=build&&build.querySelector('.hexa');

function update(){
  queued=false; var y=scrollY, vh=innerHeight, v=y-last, i, r;
  /* read first, write after */
  var tone='day'; for(i=0;i<tones.length;i++){ if(tones[i].getBoundingClientRect().top<=40) tone=tones[i].dataset.tone; }
  var S=stretches.map(function(s){ r=s.el.getBoundingClientRect(); return clamp(-r.top/Math.max(1,r.height-vh)); });
  var V=reduce?[]:vows.map(function(li){ r=li.getBoundingClientRect(); return clamp(1.12-Math.abs(r.top+r.height/2-vh*.5)/(vh*.42)); });
  /* text and the shade behind it fade as a stretch arrives and leaves, so scenes blend without an edge */
  var E=veils.map(function(o){ r=o.box.getBoundingClientRect(); return clamp((Math.min(1-r.top/vh,r.bottom/vh)-.3)/.66); });
  var B=ol?(r=ol.getBoundingClientRect(),clamp((vh*.62-r.top)/r.height)):0;
  var F=film?(r=film.getBoundingClientRect(),clamp((vh-r.top)/(vh*.7))):0;
  if (nav){ nav.className='nav t-'+tone+(y>vh*.5?' set':'')+(y>vh*.6&&(v>3||(v>-3&&nav.classList.contains('away')))?' away':''); }
  stretches.forEach(function(s,k){
    var f=S[k]*s.steps.length, n=Math.min(s.steps.length-1,Math.floor(f));
    s.ticks.forEach(function(t,j){ t.style.setProperty('--p',clamp(f-j).toFixed(3)); });
    if (n!==s.on){ s.on=n; s.steps.forEach(function(st,j){ st.classList.toggle('on',j===n); st.classList.toggle('past',j<n); }); }
  });
  E.forEach(function(k,j){ veils[j].el.style.setProperty('--v',k.toFixed(3)); });
  V.forEach(function(k,j){ vows[j].style.setProperty('--k',(k*k*(3-2*k)).toFixed(3)); });
  if (ol && !reduce){ edges.forEach(function(e,j){ e.style.setProperty('--e',clamp(B*6.2-j).toFixed(3)); }); hexa.style.setProperty('--done',clamp(B*6.2*2-11.2).toFixed(3)); }
  if (film && !reduce) film.style.setProperty('--fz',(1-Math.pow(1-F,2)).toFixed(3));
  if (Math.abs(v)>1) last=y;
}
function queue(){ if(!queued){ queued=true; requestAnimationFrame(update); } }
addEventListener('scroll',queue,{passive:true}); addEventListener('resize',queue); update();

var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); },{threshold:.2});
$$('.rise,.levels').forEach(function(e){ io.observe(e); });

/* the app film: phones held upright get the vertical cut when there is one */
var vid=document.querySelector('.film-frame video');
if (vid){
  var f=vid.parentNode, b=f.querySelector('.film-play');
  if (vid.dataset.tall && matchMedia('(max-width:640px) and (orientation:portrait)').matches){
    f.querySelector('.fp-label i').textContent=vid.dataset.tallLength; vid.poster=vid.dataset.tallPoster; vid.querySelector('source').src=vid.dataset.tall; f.classList.add('tall'); vid.load();
  }
  b.addEventListener('click',function(){ vid.play(); vid.focus(); });
  vid.addEventListener('play',function(){ vid.controls=true; f.classList.add('playing'); });
  vid.addEventListener('pause',function(){ if(!vid.seeking) f.classList.remove('playing'); });
  vid.addEventListener('ended',function(){ f.classList.remove('playing'); });
  new IntersectionObserver(function(e){ if(!e[0].isIntersecting&&!vid.paused) vid.pause(); },{threshold:.2}).observe(vid);
}
})();
