/* Home page shelf. Twelve boxes stand in an endless row; the one in the middle turns to show its cover,
   and opening it grows a full page out of the box. Needs assets/shelf.css and <div class="boxes" id="boxes">. */
(function(){
'use strict';
var root=document.getElementById('boxes'); if(!root) return;
var WW='assets/wordwick/', CN='assets/coin-nest/';
var APPS={
  ww:{name:'WordWick',icon:WW+'icon.png',state:'On the App Store',page:'apps/wordwick/index.html',store:'https://apps.apple.com/app/id6840568705'},
  cn:{name:'Coin Nest',icon:CN+'icon.png',state:'Coming soon',page:'apps/coin-nest/index.html'}
};
/* app, short name, screen, box colour, ink colour, headline, first line, second line, symbol */
var BOXES=[
  ['ww','New words',WW+'01-word-feed.webp','#f4e7cd','#3a230f','Fresh words, every time','Open WordWick and a new, uncommon word is waiting, matched to your level.','There are over 10,000 words in the library, graded from A1 to C2.','<path d="M7 17l5-11 5 11M8.8 13h6.4"/>'],
  ['ww','Word details',WW+'02-word-details.webp','#eba63c','#2a1705','Meanings, examples and origins','Understand each word fully, with a clear definition, a real example and the story of where it came from.','Synonyms and similar words sit alongside, and you can tap to hear any word pronounced.','<path d="M12 7.5v10M12 7.5C10.5 6.3 8.5 6 6 6v10c2.5 0 4.5.3 6 1.5 1.5-1.2 3.5-1.5 6-1.5V6c-2.5 0-4.5.3-6 1.5z"/>'],
  ['ww','Topics',WW+'03-topics.webp','#6b3a14','#fdeed3','Explore the topics you love','Pick the subjects that interest you, and WordWick shapes your words around them.','Save the words you love as favourites and come back to them any time.','<path d="M6 6h4.5v4.5H6zM13.5 6H18v4.5h-4.5zM6 13.5h4.5V18H6zM13.5 13.5H18V18h-4.5z"/>'],
  ['ww','Quick quiz',WW+'04-quiz-question.webp','#3f6b42','#f5f3df','Quick quizzes that make words stick','Short, satisfying practice sessions turn new words into words you actually use.','Each question gives you a meaning and four words to choose from.','<path d="M6.5 12.5l3.5 3.5 7.5-8"/>'],
  ['ww','Streaks',WW+'05-streak.webp','#ec7a3c','#2b1002','Build a streak worth keeping','Set a goal, keep your daily streak alive and collect awards as you grow.','A gentle daily reminder can arrive at the time that suits you.','<path d="M12 5c.5 3 4.5 4.5 4.5 8.5a4.5 4.5 0 0 1-9 0c0-1.8.9-3 1.9-4 .3 1.2.9 1.8 1.6 2C10.7 9 11 7 12 5z"/>'],
  ['ww','Day and night',WW+'06-dark-theme-feed.webp','#1b2352','#c6d0ff','Beautiful, day or night','A warm, readable design in light mode, and an elegant dark theme for evenings.','Choose from 15 light and dark themes.','<path d="M17.5 14A6.5 6.5 0 0 1 10 6.5 6.5 6.5 0 1 0 17.5 14z"/>'],
  ['cn','Dashboard',CN+'app-dashboard.webp','#17307c','#eef4ff','Your money at a glance','Net worth, balances and recent activity, all on one calm, clear screen.','You add your records yourself, so Coin Nest never connects to your bank.','<path d="M6 16.5a6.5 6.5 0 1 1 12 0M12 14l3-4"/>'],
  ['cn','Wallets',CN+'app-wallets.webp','#0b776f','#eafffa','Every wallet in one place','Bank accounts, cards, cash, loans and investments, in up to three currencies.','Exchange rates can update automatically, or you can enter your own.','<path d="M6 8.5h12v9H6zM6 8.5l9-2.5v2.5M15 13h.5"/>'],
  ['cn','Budgets',CN+'app-budgets.webp','#a5ead6','#06302a','Budgets that keep you on track','Plan for a day, a week, a month, a trip or an event, and see at a glance how you’re doing.','Set savings goals with monthly targets alongside your budgets.','<path d="M12 5.5v6.5h6.5A6.5 6.5 0 1 1 12 5.5z"/>'],
  ['cn','Month in Review',CN+'app-month.webp','#5546c9','#f3f0ff','Month in Review','See spending against last month, projected spending and your top categories.','Reports and a calendar view are there when you want the detail.','<path d="M6 7.5h12V18H6zM6 11h12M9 5.5v3M15 5.5v3"/>'],
  ['cn','Reports',CN+'app-reports.webp','#1f63d6','#f0f6ff','Clear reports and charts','Breakdowns and trends show exactly where your money goes.','Export your records to CSV whenever you need them.','<path d="M7 17.5v-5M12 17.5v-11M17 17.5v-8"/>'],
  ['cn','Gold and assets',CN+'app-assets.webp','#d9ab3c','#251a02','Gold, silver and assets','Track precious metals by gram and karat alongside everything else you own.','It all adds up to one net worth.','<path d="M8.5 7h7l2.5 10H6z"/>']
].map(function(b){ return {app:b[0],name:b[1],img:b[2],bg:b[3],ink:b[4],title:b[5],p1:b[6],p2:b[7],icon:b[8]}; });
var N=BOXES.length, V=N*3, EASE='cubic-bezier(.2,.8,.2,1)', GROW='cubic-bezier(.76,0,.18,1)', LEAN=4.5;
var reduce=matchMedia('(prefers-reduced-motion: reduce)');
var smooth=function(x){ return x*x*(3-2*x); }, near=function(k,dt){ return reduce.matches?1:1-Math.exp(-k*dt); }, mod=function(a,n){ return ((a%n)+n)%n; }, clamp=function(v){ return v<0?0:v>1?1:v; };
var line='fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

/* ---------- markup ---------- */
root.innerHTML='<div class="tabs" role="group" aria-label="Choose an app"><span class="ind"></span></div>'+
  '<div class="shelf"><div class="stage" aria-hidden="true"></div></div>'+
  '<button class="go" type="button"><svg viewBox="0 0 24 24" '+line+'><path d="M13.5 5H19v5.5M19 5l-7 7M10.5 19H5v-5.5M5 19l7-7"/></svg></button>'+
  '<div class="disc" aria-hidden="true"><span>Open</span></div>'+
  '<div class="cap" aria-live="polite"><div class="mask t"></div><div class="mask s"></div></div>'+
  '<button class="arr prev" type="button" aria-label="Previous box"><svg viewBox="0 0 24 24" '+line+'><path d="M14.5 6l-6 6 6 6"/></svg></button>'+
  '<button class="arr next" type="button" aria-label="Next box"><svg viewBox="0 0 24 24" '+line+'><path d="M9.5 6l6 6-6 6"/></svg></button>';
var sheet=document.createElement('div'); sheet.className='sheet'; sheet.tabIndex=-1;
sheet.setAttribute('role','dialog'); sheet.setAttribute('aria-modal','true'); sheet.setAttribute('aria-labelledby','sheet-title');
sheet.innerHTML='<button class="btn shut" type="button">Close</button>'+
  '<div><div class="ln"><div class="who"><img width="256" height="256" alt=""><span></span></div></div><div class="ln"><h2 id="sheet-title"></h2></div><div class="ln"><p></p></div><div class="ln"><p></p></div><div class="ln"><div class="acts"></div></div></div>'+
  '<svg class="art" viewBox="0 0 640 1343" aria-hidden="true"><defs>'+
  '<linearGradient id="sh-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a6f84"/><stop offset=".2" stop-color="#1b1d26"/><stop offset=".8" stop-color="#1b1d26"/><stop offset="1" stop-color="#555a6c"/></linearGradient>'+
  '<clipPath id="sh-scr"><rect x="20" y="20" width="600" height="1303" rx="80"/></clipPath>'+
  '<filter id="sh-ink" filterUnits="userSpaceOnUse" x="-240" y="-240" width="1120" height="1823"><feTurbulence type="fractalNoise" baseFrequency=".009" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="150" xChannelSelector="R" yChannelSelector="G"/></filter>'+
  '<mask id="sh-bleed" maskUnits="userSpaceOnUse" x="-240" y="-240" width="1120" height="1823"><g fill="#fff" filter="url(#sh-ink)"></g></mask></defs>'+
  '<g class="inked"><rect width="640" height="1343" rx="98" fill="url(#sh-rim)"/><rect x="8" y="8" width="624" height="1327" rx="91" fill="#050608"/><g clip-path="url(#sh-scr)"><image x="20" y="20" width="600" height="1303" preserveAspectRatio="xMidYMid slice"/></g><rect x="226" y="42" width="188" height="54" rx="27"/></g></svg>';
document.body.appendChild(sheet);

var $=function(q,p){ return (p||root).querySelector(q); };
var stage=$('.stage'), shelf=$('.shelf'), go=$('.go'), disc=$('.disc'), tabs=$('.tabs'), ind=$('.ind'), capT=$('.cap .t'), capS=$('.cap .s'), inked=$('.inked',sheet), art=$('image',sheet), pool=$('mask g',sheet);

var tapes=[], late=[];
for(var v=0;v<V;v++){
  var b=BOXES[v%N], el=document.createElement('div'); el.className='tape'; el.style.setProperty('--b',b.bg); el.style.setProperty('--i',b.ink);
  el.innerHTML='<div class="face sp"><svg viewBox="0 0 24 27"><path d="M12 .8l11 6.35v12.7L12 26.2 1 19.85V7.15z" fill="currentColor"/><g transform="translate(2.4 3.9) scale(.8)" fill="none" stroke="'+b.bg+'" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+b.icon+'</g></svg><b>'+b.name+'</b><img src="'+APPS[b.app].icon+'" alt="" draggable="false"></div>'+
    '<div class="face cv"><i><img src="'+APPS[b.app].icon+'" alt="" draggable="false">'+APPS[b.app].name+'</i><b>'+b.name+'</b><img class="scr" alt="" draggable="false"></div>';
  stage.appendChild(el);
  var scr=$('.scr',el); if(v===N) scr.src=b.img; else late.push([scr,b.img]);
  tapes.push({v:v,el:el,sp:$('.sp',el),cv:$('.cv',el),lift:0,r:0,off:false});
}
/* the first cover loads at once, the others when the page has finished loading */
function rest(){ late.splice(0).forEach(function(l){ l[0].src=l[1]; }); }
if(document.readyState==='complete') rest(); else addEventListener('load',rest);

/* ---------- state ---------- */
var s=N, T=N, hover=-1, active=-1, px=-9999, py=-9999, cx=0, cy=0, mouse=false, tiltX=0, tiltY=0, onCover=false, isOpen=false, busy=false, drag=null;
var W=0, H=0, ws=0, d=0, gap=0, mid=0, born=0;
function measure(){
  W=shelf.clientWidth; H=tapes[0].sp.offsetHeight; ws=H*.17; d=H*.565; gap=H*.03; mid=shelf.offsetTop+shelf.clientHeight/2+4;
  go.style.left=(W/2-.5*d-4)+'px'; go.style.top=(mid+.37*H)+'px'; mark(); wake();
}

/* ---------- one tab per app ---------- */
var keys=Object.keys(APPS), tabEls=keys.map(function(k){
  var t=document.createElement('button'); t.type='button'; t.innerHTML='<img src="'+APPS[k].icon+'" alt="">'+APPS[k].name;
  t.addEventListener('click',function(){ var first=BOXES.findIndex(function(b){ return b.app===k; }), now=Math.round(T); T=now+mod(first-now+N/2,N)-N/2; wake(); });
  tabs.appendChild(t); return t;
});
function mark(){
  if(active<0) return;
  tabEls.forEach(function(t,i){ var on=keys[i]===BOXES[active].app; t.setAttribute('aria-pressed',on); if(on){ ind.style.width=t.offsetWidth+'px'; ind.style.transform='translateX('+t.offsetLeft+'px)'; } });
}

/* ---------- caption lines roll through their masks ---------- */
function roll(mask,text,dir){
  var olds=[].slice.call(mask.children), n=document.createElement('span'); n.textContent=text;
  if(olds.length&&olds[olds.length-1].textContent===text) return;
  if(reduce.matches||!olds.length){ mask.textContent=''; mask.appendChild(n); return; }
  mask.appendChild(n); var o={duration:650,easing:EASE,fill:'both'};
  n.animate([{transform:'translateY('+dir*105+'%)'},{transform:'translateY(0)'}],o);
  olds.forEach(function(e){ if(e.leaving) return; e.leaving=true; e.setAttribute('aria-hidden','true'); e.animate([{transform:getComputedStyle(e).transform},{transform:'translateY('+-dir*105+'%)'}],o).onfinish=function(){ e.remove(); }; });
}
function setActive(i,dir){
  active=i; var b=BOXES[i], a=APPS[b.app]; roll(capT,b.title,dir); roll(capS,a.name+', '+a.state.charAt(0).toLowerCase()+a.state.slice(1),dir); go.setAttribute('aria-label','Open '+a.name+': '+b.name); mark();
}

/* ---------- one loop moves everything, and sleeps once the shelf is still ---------- */
var running=false, seen=true, last=0;
function wake(){ if(!running&&seen){ running=true; last=performance.now(); requestAnimationFrame(frame); } }
function spread(r){ return Math.abs(r)<1?(r+Math.sin(Math.PI*r)/Math.PI)/2:(r>0?.5:-.5); }
function frame(now){
  var dt=Math.min(.05,Math.max(0,(now-last)/1000)), moving=false; last=now;
  if(!born) born=now;
  s+=(T-s)*near(drag&&drag.on?18:5.2,dt); if(Math.abs(T-s)<5e-4) s=T; else moving=true;
  if(Math.abs(s)>4*V){ var k=Math.trunc(s/V)*V; s-=k; T-=k; if(drag) drag.T0-=k; }
  var a=mod(Math.round(s),N); if(a!==active) setActive(a,active<0?1:(Math.sign(T-s)||1));

  var box=root.getBoundingClientRect(), mx=px-box.left, my=py-box.top;
  onCover=mouse&&!isOpen&&!(drag&&drag.on)&&overCover(mx,my);
  var ty=0, tx=0; if(mouse&&!isOpen){ if(onCover){ ty=(mx-W/2)/(.55*d)*9; tx=-(my-mid)/(H/2)*6; } else ty=(mx-W/2)/W*5; }
  var kt=near(7,dt); tiltY+=(ty-tiltY)*kt; tiltX+=(tx-tiltX)*kt; if(Math.abs(ty-tiltY)+Math.abs(tx-tiltX)>.01) moving=true;

  var kl=near(12,dt), edge=W/2+1.5*d, age=reduce.matches?1e6:now-born; if(age<2200) moving=true;
  for(var i=0;i<V;i++){
    var t=tapes[i], r=mod(t.v-s+V/2,V)-V/2, x=r*(ws+gap)+(d-ws+1.6*gap)*spread(r); t.r=r;
    var want=hover===i&&Math.abs(r)>.5&&!isOpen?1:0; t.lift+=(want-t.lift)*kl; if(Math.abs(want-t.lift)>.004) moving=true;
    if(Math.abs(x)>edge){ if(!t.off){ t.off=true; t.el.style.visibility='hidden'; } continue; }
    if(t.off){ t.off=false; t.el.style.visibility=''; }
    /* on arrival the boxes stand up one after another from the middle, then the first cover turns out */
    var p=1-Math.pow(1-clamp((age-120-Math.abs(r)*55)/900),4), o=smooth(Math.max(0,1-Math.abs(r)))*smooth(clamp((age-650)/950));
    t.el.style.transform='translate3d('+x.toFixed(2)+'px,'+((1-p)*1.25*H-o*.02*H-t.lift*.04*H).toFixed(2)+'px,'+(o*.12*H).toFixed(2)+'px) rotateZ('+(-LEAN*o).toFixed(3)+'deg) rotateX('+(tiltX*o).toFixed(3)+'deg) rotateY('+(-90*o+tiltY*o).toFixed(3)+'deg)';
    t.el.style.zIndex=Math.round(100-Math.abs(r)*4);
    t.sp.style.setProperty('--shade',(o*.55).toFixed(3)); t.cv.style.setProperty('--shade',((1-o)*.5).toFixed(3));
  }
  var ps=isOpen?0:smooth(Math.max(0,1-Math.abs(T-s)*3))*clamp((age-1500)/400); go.style.transform='scale('+ps.toFixed(3)+')'; go.style.visibility=ps<.01?'hidden':'';
  if(mouse){ var kc=near(18,dt); cx+=(mx-cx)*kc; cy+=(my-cy)*kc; disc.style.transform='translate3d('+cx.toFixed(1)+'px,'+cy.toFixed(1)+'px,0)'; if(Math.abs(mx-cx)+Math.abs(my-cy)>.2) moving=true; }
  disc.classList.toggle('on',onCover); shelf.classList.toggle('over',onCover);
  if(moving&&seen) requestAnimationFrame(frame); else running=false;
}
new IntersectionObserver(function(e){ seen=e[0].isIntersecting; wake(); }).observe(root);

/* ---------- inputs ---------- */
function step(n){ T=Math.round(T)+n; wake(); }
$('.prev').addEventListener('click',function(){ step(-1); });
$('.next').addEventListener('click',function(){ step(1); });
go.addEventListener('click',open);
root.addEventListener('keydown',function(e){ if(e.metaKey||e.ctrlKey||e.altKey) return; if(e.key==='ArrowLeft') step(-1); else if(e.key==='ArrowRight') step(1); else return; e.preventDefault(); });
tapes.forEach(function(t,i){
  t.el.addEventListener('pointerenter',function(e){ if(e.pointerType==='mouse'){ hover=i; wake(); } });
  t.el.addEventListener('pointerleave',function(){ if(hover===i){ hover=-1; wake(); } });
});
/* worked out from positions, because browsers do not reliably hit-test a face that has turned in 3D */
function overCover(x,y){ return Math.abs(T-s)<.3&&Math.abs(x-W/2)<.52*d&&Math.abs(y-mid)<.52*H; }
shelf.addEventListener('click',function(e){
  if(drag&&drag.was) return; /* the click that ends a drag */
  var b=root.getBoundingClientRect(), x=e.clientX-b.left, y=e.clientY-b.top; if(overCover(x,y)) return open(); if(Math.abs(y-mid)>.54*H) return;
  var best=null; tapes.forEach(function(t){ if(t.off) return; var c=t.sp.getBoundingClientRect(), k=Math.abs(e.clientX-c.left-c.width/2); if(Math.abs(t.r)>.5&&(!best||k<best.k)) best={k:k,r:t.r}; });
  if(best&&best.k<ws){ T=Math.round(s+best.r); wake(); }
});
/* only a sideways wheel or trackpad swipe moves the shelf, so the page still scrolls normally */
var wheelT; shelf.addEventListener('wheel',function(e){
  if(e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY)) return; e.preventDefault();
  T+=e.deltaX*(e.deltaMode===1?16:1)/(ws+gap)*.5; wake(); clearTimeout(wheelT); wheelT=setTimeout(function(){ if(!(drag&&drag.on)){ T=Math.round(T); wake(); } },160);
},{passive:false});
shelf.addEventListener('pointerdown',function(e){ if(e.button||!e.isPrimary) return; drag={x:e.clientX,T0:T,on:false,was:false,down:true}; });
addEventListener('pointermove',function(e){
  if(!drag||!drag.down||!e.isPrimary) return; var dx=e.clientX-drag.x;
  if(!drag.on&&Math.abs(dx)>6){ drag.on=drag.was=true; shelf.classList.add('drag'); } if(drag.on){ T=drag.T0-dx/(ws+gap); wake(); }
},{passive:true});
function drop(){ if(!drag||!drag.down) return; if(drag.on) T=Math.round(T); drag.on=drag.down=false; shelf.classList.remove('drag'); wake(); }
addEventListener('pointerup',drop); addEventListener('pointercancel',drop);
root.addEventListener('pointermove',function(e){
  if(e.pointerType!=='mouse') return; px=e.clientX; py=e.clientY; if(!mouse){ mouse=true; var b=root.getBoundingClientRect(); cx=px-b.left; cy=py-b.top; } wake();
},{passive:true});
root.addEventListener('pointerleave',function(){ mouse=false; hover=-1; wake(); });
addEventListener('scroll',function(){ if(mouse) wake(); },{passive:true});

/* ---------- opening a box: a page grows from the cover, lines rise, the phone bleeds in like ink ---------- */
var BLOBS=[[202,492,0],[459,895,120],[337,179,220],[121,1134,300],[540,373,360],[351,1283,420],[310,701,180]].map(function(b){
  var c=document.createElementNS('http://www.w3.org/2000/svg','circle'); c.setAttribute('cx',b[0]); c.setAttribute('cy',b[1]); c.setAttribute('r',0); pool.appendChild(c); return {el:c,delay:b[2]};
});
var lines=[].slice.call(sheet.querySelectorAll('.ln>*')), anims=[], inkRun=0, back=null, FULL={clipPath:'inset(0px 0px 0px 0px round 0px)',transform:'rotate(0deg)'};
/* the cover's own size and centre on screen, recovered from the box around its lean */
function coverBox(){
  var i=0; tapes.forEach(function(t,k){ if(Math.abs(t.r)<Math.abs(tapes[i].r)) i=k; });
  var b=tapes[i].cv.getBoundingClientRect(), a=LEAN*Math.PI/180, c=Math.cos(a), n=Math.sin(a), q=Math.cos(2*a), w=(b.width*c-b.height*n)/q, h=(b.height*c-b.width*n)/q, x=b.left+b.width/2, y=b.top+b.height/2;
  return {o:x+'px '+y+'px',clip:'inset('+[y-h/2,innerWidth-x-w/2,innerHeight-y-h/2,x-w/2].map(function(p){ return Math.max(0,p).toFixed(1)+'px'; }).join(' ')+' round 5px)'};
}
function hold(on){
  [].forEach.call(document.body.children,function(c){ if(c!==sheet&&c.tagName!=='SCRIPT') c.inert=on; });
  var de=document.documentElement, bar=innerWidth-de.clientWidth; de.style.overflow=on?'hidden':''; document.body.style.paddingRight=on&&bar?bar+'px':'';
}
function link(cls,href,text){ var a=document.createElement('a'); a.className=cls; a.href=href; a.textContent=text; return a; }
function open(){
  if(isOpen||busy) return; isOpen=true; T=Math.round(T); hover=-1; wake();
  var b=BOXES[mod(T,N)], a=APPS[b.app], fast=reduce.matches, ps=sheet.querySelectorAll('p'), acts=$('.acts',sheet);
  sheet.className='sheet '+b.app; $('.who img',sheet).src=a.icon; $('.who span',sheet).textContent=a.name; $('h2',sheet).textContent=b.title; ps[0].textContent=b.p1; ps[1].textContent=b.p2;
  acts.textContent='';
  if(a.store){ var st=document.querySelector('.home .store').cloneNode(true); st.removeAttribute('style'); acts.appendChild(st); acts.appendChild(link('btn',a.page,'More about '+a.name)); }
  else { acts.appendChild(link('btn full',a.page,'More about '+a.name)); var no=document.createElement('span'); no.className='state'; no.textContent='Coming soon to the App Store'; acts.appendChild(no); }
  art.setAttribute('href',b.img); inked.setAttribute('mask','url(#sh-bleed)'); BLOBS.forEach(function(c){ c.el.setAttribute('r',0); });
  var box=coverBox(); back=document.activeElement; hold(true); sheet.scrollTop=0; sheet.style.visibility='visible'; sheet.style.transformOrigin=box.o;
  anims=[sheet.animate([{clipPath:box.clip,transform:'rotate(-'+LEAN+'deg)'},FULL],{duration:fast?1:950,easing:GROW,fill:'both'})];
  lines.forEach(function(l,i){ anims.push(l.animate([{transform:'translateY(115%)'},{transform:'translateY(0)'}],{duration:fast?1:850,delay:fast?0:520+i*75,easing:EASE,fill:'both'})); });
  var run=++inkRun, t0=performance.now()+440;
  if(fast) inked.removeAttribute('mask'); else (function bleed(){
    if(run!==inkRun) return; var t=performance.now()-t0;
    BLOBS.forEach(function(c){ var p=clamp((t-c.delay)/1200); c.el.setAttribute('r',(980*(1-Math.pow(1-p,3))).toFixed(1)); });
    if(t<1700) requestAnimationFrame(bleed); else inked.removeAttribute('mask'); /* fully covered: drop the filter so scrolling stays light */
  })();
  sheet.focus({preventScroll:true});
}
function shut(){
  if(!isOpen||busy) return; busy=true;
  var box=coverBox(); sheet.style.transformOrigin=box.o;
  var a=sheet.animate([FULL,{clipPath:box.clip,transform:'rotate(-'+LEAN+'deg)'}],{duration:reduce.matches?1:750,easing:GROW,fill:'both'}); anims.push(a);
  a.onfinish=function(){
    sheet.style.visibility=''; inkRun++; anims.forEach(function(n){ n.cancel(); }); anims=[]; hold(false); isOpen=busy=false; mouse=false; wake();
    if(back&&back!==document.body) back.focus({preventScroll:true});
  };
}
$('.shut',sheet).addEventListener('click',shut);
sheet.addEventListener('keydown',function(e){ if(e.key==='Escape'){ e.preventDefault(); shut(); } });

/* ---------- start ---------- */
measure(); new ResizeObserver(measure).observe(root); if(document.fonts) document.fonts.ready.then(mark);
})();
