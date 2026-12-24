/* Home page. One 3D phone is picked in the hero, travels down the page, turns at every step and lands on its card.
   The apps themselves are listed in assets/apps.js. */
(function(){
'use strict';
var APPS=window.HEX_APPS, N=APPS.length, THREE=window.THREE;
var $=function(q,p){ return (p||document).querySelector(q); }, $$=function(q,p){ return [].slice.call((p||document).querySelectorAll(q)); };
var calm=matchMedia('(prefers-reduced-motion: reduce)').matches, fine=matchMedia('(hover: hover) and (pointer: fine)').matches;
var clamp=function(v,a,b){ a=a===undefined?0:a; b=b===undefined?1:b; return v<a?a:v>b?b:v; }, mod=function(a,n){ return ((a%n)+n)%n; }, lerp=function(a,b,t){ return a+(b-a)*t; }, inOut=function(t){ return -(Math.cos(Math.PI*t)-1)/2; };
var esc=function(s){ return String(s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
function bez(x1,y1,x2,y2){ /* cubic-bezier, solved by bisection */
  var f=function(a,b,t){ var m=1-t; return 3*m*m*t*a+3*m*t*t*b+t*t*t; };
  return function(x){ if(x<=0) return 0; if(x>=1) return 1; var lo=0,hi=1,t=x; for(var i=0;i<22;i++){ if(f(x1,x2,t)<x) lo=t; else hi=t; t=(lo+hi)/2; } return f(y1,y2,t); };
}
var GLIDE=bez(.25,.75,.2,1), LAND=bez(.16,1,.3,1);
var flat=function(src,lazy){ return '<span class="ph"><img src="'+src+'" width="600" height="1303" alt=""'+(lazy?' loading="lazy"':'')+' draggable="false"></span>'; };
var ARROW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>', APPLE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.48.83-.72 0-1.82-.81-3-.79-1.54.02-2.97.9-3.76 2.28-1.6 2.78-.41 6.9 1.15 9.16.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.42-3.66zM14.1 5.86c.63-.77 1.06-1.83.94-2.89-.91.04-2.01.61-2.66 1.37-.58.67-1.1 1.76-.96 2.8 1.01.08 2.05-.52 2.68-1.28z"/></svg>';

/* ---------- parts of the page written from the app list ---------- */
var hero=$('#home'), arc=$('#arc'), title=$('#title'), tag=$('#tag'), cta=$('#cta'), count=$('#count'), reveal=$('.reveal'), auto=$('#auto');
var inside=$('#inside'), inFront=$('#inFront'), inBar=$('#inBar'), inNum=$('.in-num'), inHead=$('.in-head'), inCap=$('.in-cap'), inDark=$('.in-dark'), icons=$('.in-icons'), storm=$('.storm'), frames=$$('.frame'), shop=$('#apps'), choose=$('#choose'), nav=$('#nav');
var root=document.documentElement;

/* small flat pieces drawn per app: word chips, letter hexagons and coins */
function bit(code,app){
  var k=code.split(':')[0], t=esc(code.split(':')[1]), font='text-anchor="middle" dominant-baseline="central" font-family="Archivo Black,sans-serif"';
  if(k==='word') return '<svg viewBox="0 0 200 200"><rect x="-30" y="62" width="260" height="76" rx="38" fill="#fffaf0"/><text x="100" y="102" '+font+' font-size="34" fill="'+app.deep+'">'+t+'</text></svg>';
  if(k==='hex') return '<svg viewBox="0 0 200 200"><path d="M100 8l80 46v92l-80 46-80-46V54z" fill="'+app.deep+'"/><text x="100" y="104" '+font+' font-size="'+(t.length>1?66:92)+'" fill="#fffaf0">'+t+'</text></svg>';
  var c=k==='coin'?['#f2c14b','#d99a1f','#8a5a08']:['#e9edf2','#b9c2cd','#5d6876'];
  return '<svg viewBox="0 0 200 200"><circle cx="100" cy="106" r="88" fill="'+c[2]+'"/><circle cx="100" cy="98" r="88" fill="'+c[1]+'"/><circle cx="100" cy="98" r="72" fill="'+c[0]+'"/><text x="100" y="101" '+font+' font-size="'+(t.length>1?46:84)+'" fill="'+c[2]+'">'+t+'</text></svg>';
}
/* honeycomb rings behind the phone */
$('.rings').innerHTML='<svg viewBox="-1100 -1100 2200 2200">'+Array.from({length:13},function(_,i){ var r=1100-i*80, a=r*.866, h=r/2; return '<path d="M0 '+-r+'L'+a+' '+-h+'V'+h+'L0 '+r+'L'+-a+' '+h+'V'+-h+'z" fill="rgba(255,255,255,'+(i%2?.09:.05)+')"/>'; }).join('')+'</svg>';

$('.cards').innerHTML=APPS.map(function(a,i){
  return '<li class="up" style="--dl:'+i*80+'ms"><div class="card" data-i="'+i+'" style="--c:'+a.colour+'"><h3 class="disp"><a href="'+a.page+'">'+esc(a.name)+'</a></h3><p>'+esc(a.card)+'</p><div class="pk">'+flat(a.screens[0],1)+'</div>'+
    '<div class="end">'+(a.store?'<a href="'+a.store+'" target="_blank" rel="noopener">'+esc(a.state)+'</a>':'<span>'+esc(a.state)+'</span>')+'<i>'+ARROW+'</i></div></div></li>';
}).join('')+'<li class="up" style="--dl:'+N*80+'ms"><div class="card soon"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2l12.12 7v14L16 30 3.88 23V9z"/><path d="M16 11.5v9M11.5 16h9"/></svg><h3 class="disp">Next app</h3><p>More are in the workshop now. Each one gets its own place here when it is ready.</p></div></li>';
$('.cards').style.setProperty('--cols',clamp(N+1,3,5));
var cards=$$('.card[data-i]');

$('.cols').innerHTML=APPS.map(function(a){ return '<div><h3>'+esc(a.name)+'</h3><ul><li><a href="'+a.page+'">About the app</a></li>'+(a.store?'<li><a href="'+a.store+'" target="_blank" rel="noopener">App Store</a></li>':'')+'<li><a href="'+a.support+'">Support</a></li><li><a href="'+a.privacy+'">Privacy</a></li></ul></div>'; }).join('')+
  '<div><h3>Hex Oryx</h3><ul><li><a href="#apps">All apps</a></li><li><a href="#about">Our promise</a></li><li><a href="#faq">Questions</a></li></ul></div>';
$$('.yr').forEach(function(e){ e.textContent=new Date().getFullYear(); });

/* ---------- textures: phone front with a screen, phone back with the app's facts ---------- */
var BH=1343/640, cache={}, dirty=true;
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function mix(a,b,t){ var p=function(h){ return [1,3,5].map(function(i){ return parseInt(h.slice(i,i+2),16); }); }, x=p(a), y=p(b); return 'rgb('+x.map(function(v,i){ return Math.round(lerp(v,y[i],t)); }).join(',')+')'; }
/* read through fetch, so the picture can always be used as a texture; a plain image is the fallback */
function picture(src){
  return fetch(src).then(function(r){ if(!r.ok) throw 0; return r.blob(); }).then(function(b){ return URL.createObjectURL(b); }).catch(function(){ return src; }).then(function(u){ var i=new Image(); i.src=u; return i.decode().then(function(){ return i; }); });
}
function drawFront(img,app){
  var c=document.createElement('canvas'); c.width=640; c.height=1343; var g=c.getContext('2d');
  g.fillStyle='#050608'; rr(g,0,0,640,1343,98); g.fill();
  g.save(); rr(g,20,20,600,1303,80); g.clip(); if(img) g.drawImage(img,20,20,600,1303); else { g.fillStyle=app.colour; g.fillRect(20,20,600,1303); } g.restore();
  g.fillStyle='#050608'; rr(g,226,42,188,54,27); g.fill(); return c;
}
function drawBack(app,icon){
  var W=960, H=Math.round(W*BH), c=document.createElement('canvas'); c.width=W; c.height=H; var g=c.getContext('2d'), cream='#fbf4ea';
  g.fillStyle=app.deep; rr(g,0,0,W,H,146); g.fill(); g.globalCompositeOperation='source-atop';
  var s=g.createLinearGradient(0,0,W,H*.4); [[0,'rgba(255,255,255,.16)'],[.35,'rgba(255,255,255,.02)'],[.6,'rgba(255,255,255,.09)'],[1,'rgba(0,0,0,.18)']].forEach(function(x){ s.addColorStop(x[0],x[1]); }); g.fillStyle=s; g.fillRect(0,0,W,H);
  /* camera */
  g.fillStyle=mix(app.deep,'#ffffff',.13); rr(g,60,60,370,370,96); g.fill();
  [[158,160],[158,332],[330,246]].forEach(function(p){ [[76,mix(app.deep,'#000000',.45)],[62,'#08090c'],[34,'#1a2233'],[12,'#4a5a78']].forEach(function(r){ g.fillStyle=r[1]; g.beginPath(); g.arc(p[0],p[1],r[0],0,7); g.fill(); }); });
  g.fillStyle='#fff3cf'; g.beginPath(); g.arc(352,118,20,0,7); g.fill();
  var T=function(t,x,y,f,al,col){ g.font=f; g.textAlign=al||'left'; g.fillStyle=col||cream; g.fillText(t,x,y); };
  if(icon){ g.save(); rr(g,720,84,166,166,38); g.clip(); g.drawImage(icon,720,84,166,166); g.restore(); }
  T(app.name.toUpperCase(),886,330,'400 58px "Archivo Black"','right'); T('by Hex Oryx',886,384,'500 34px "DM Mono"','right');
  /* facts */
  var x=84, y=486, w=W-168, row=96, h=150+app.facts.length*row; g.fillStyle='rgba(255,255,255,.95)'; rr(g,x,y,w,h,40); g.fill();
  T('APP FACTS',x+44,y+88,'400 62px "Archivo Black"','left','#1c1a1f'); g.fillStyle='#1c1a1f'; g.fillRect(x+44,y+116,w-88,8);
  app.facts.forEach(function(f,i){ var b=y+190+i*row; T(f[0],x+44,b,'500 38px "DM Mono"','left','#1c1a1f'); T(f[1],x+w-44,b,'400 38px "DM Mono"','right','#1c1a1f'); if(i<app.facts.length-1){ g.fillStyle='rgba(28,26,31,.2)'; g.fillRect(x+44,b+32,w-88,2); } });
  var yy=y+h+96; T('INSIDE',84,yy,'500 38px "DM Mono"'); g.font='400 38px "DM Mono"'; var line=''; yy+=58;
  app.inside.split(' ').concat('\n').forEach(function(q){ if(q==='\n'||g.measureText(line+' '+q).width>w){ T(line,84,yy,'400 38px "DM Mono"'); yy+=54; line=q; } else line=line?line+' '+q:q; });
  g.strokeStyle=cream; g.lineWidth=6; g.lineCap='round'; g.beginPath(); for(var i=0;i<6;i++){ var a=Math.PI/3*i-Math.PI/2; g[i?'lineTo':'moveTo'](W/2+46*Math.cos(a),H-130+46*Math.sin(a)); } g.closePath(); g.stroke(); g.beginPath(); g.moveTo(W/2-16,H-150); g.lineTo(W/2-16,H-110); g.moveTo(W/2+16,H-150); g.lineTo(W/2+16,H-110); g.moveTo(W/2-16,H-130); g.lineTo(W/2+16,H-130); g.stroke();
  return c;
}

/* ---------- the renderer: WebGL, or plain CSS 3D where WebGL is missing ---------- */
var canvas=$('#gl'), vw=0, vh=0, gl=null, phones=[];
function initGL(){
  var R=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:true}); R.toneMapping=THREE.NoToneMapping; R.outputColorSpace=THREE.SRGBColorSpace;
  var scene=new THREE.Scene(), pm=new THREE.PMREMGenerator(R); scene.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;
  scene.add(new THREE.AmbientLight(0xffffff,.55)); var key=new THREE.DirectionalLight(0xffffff,1.1); key.position.set(-.6,.9,1.4); scene.add(key);
  var cam=new THREE.PerspectiveCamera(40,1,10,8000), ray=new THREE.Raycaster();
  /* body: a rounded slab one unit wide */
  var T=.105, bv=.016, hw=.5-bv, hh=BH/2-bv, r=.153-bv, s=new THREE.Shape(); s.moveTo(-hw+r,-hh); s.lineTo(hw-r,-hh); s.absarc(hw-r,-hh+r,r,-Math.PI/2,0); s.lineTo(hw,hh-r); s.absarc(hw-r,hh-r,r,0,Math.PI/2); s.lineTo(-hw+r,hh); s.absarc(-hw+r,hh-r,r,Math.PI/2,Math.PI); s.lineTo(-hw,-hh+r); s.absarc(-hw+r,-hh+r,r,Math.PI,Math.PI*1.5);
  var body=new THREE.ExtrudeGeometry(s,{depth:T-2*bv,bevelThickness:bv,bevelSize:bv,bevelSegments:4,curveSegments:14}); body.translate(0,0,-(T-2*bv)/2);
  var face=new THREE.PlaneGeometry(.985,BH*.9925), shadeG=new THREE.PlaneGeometry(1.3,1.06*BH);
  var sc=document.createElement('canvas'); sc.width=sc.height=128; var g=sc.getContext('2d'), rg=g.createRadialGradient(64,64,0,64,64,64); rg.addColorStop(0,'rgba(30,20,12,.62)'); rg.addColorStop(.55,'rgba(30,20,12,.32)'); rg.addColorStop(1,'rgba(30,20,12,0)'); g.fillStyle=rg; g.fillRect(0,0,128,128); var shadeT=new THREE.CanvasTexture(sc);
  function tex(c){ var t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; }
  function Phone(){
    var G=new THREE.Group(); G.rotation.order='ZYX';
    var m=function(o){ o.transparent=true; o.envMapIntensity=.42; return new THREE.MeshPhysicalMaterial(o); };
    var b=m({roughness:.34,metalness:.75}), f=m({color:0,emissive:0xffffff,alphaTest:.5,roughness:.5,specularIntensity:.25,clearcoat:.12,clearcoatRoughness:.2}), k=m({alphaTest:.5,roughness:.45,clearcoat:.5,clearcoatRoughness:.32}); b.envMapIntensity=1.1; f.envMapIntensity=.25;
    var M=new THREE.Mesh(body,b), F=new THREE.Mesh(face,f), K=new THREE.Mesh(face,k); F.position.z=T/2+.0012; K.position.z=-T/2-.0012; K.rotation.y=Math.PI; G.add(M,F,K);
    var S=new THREE.Mesh(shadeG,new THREE.MeshBasicMaterial({map:shadeT,transparent:true,depthWrite:false})); S.renderOrder=-1; scene.add(S,G);
    this.set=function(app,scr){ var x=front(app,scr), y=back(app); if(f.map!==x){ f.map=f.emissiveMap=x; f.needsUpdate=true; dirty=true; } if(k.map!==y){ k.map=y; k.needsUpdate=true; b.color.set(APPS[app].deep).lerp(new THREE.Color('#ffffff'),.28); dirty=true; } };
    this.put=function(o){
      var on=o.op>.01; if(G.visible!==on) dirty=true; G.visible=S.visible=on; if(!on) return;
      var q=o.h/BH, d=Math.PI/180, sig=[o.x,o.y,o.h,o.rz,o.ry,o.rx,o.z,o.op,o.sx||1,o.sy||1].map(function(n){ return n.toFixed(2); }).join(); if(sig!==this.sig){ this.sig=sig; dirty=true; }
      G.position.set(o.x-vw/2,vh/2-o.y,o.z); G.scale.set(q*(o.sx||1),q*(o.sy||1),q); G.rotation.set(o.rx*d,o.ry*d,-o.rz*d); b.opacity=f.opacity=k.opacity=o.op;
      S.position.set(o.x-vw/2,vh/2-o.y-.05*o.h,o.z-.32*o.h); S.scale.set(q*Math.max(.3,Math.abs(Math.cos(o.ry*d))),q,1); S.rotation.z=-o.rz*d; S.material.opacity=.5*o.op*o.shadow;
    };
    this.hit=[M,F,K]; M.owner=F.owner=K.owner=this;
  }
  function front(a,i){ var k='f'+a+'-'+i; if(!cache[k]){ var blank='b'+a; cache[blank]=cache[blank]||tex(drawFront(null,APPS[a])); cache[k]=cache[blank]; picture(APPS[a].screens[i]).then(function(img){ var t=tex(drawFront(img,APPS[a])); if(R.initTexture) R.initTexture(t); cache[k]=t; dirty=true; }).catch(function(){}); } return cache[k]; }
  function back(a){ var k='k'+a; if(!cache[k]){ cache[k]=tex(drawBack(APPS[a])); picture(APPS[a].icon).then(function(img){ cache[k]=tex(drawBack(APPS[a],img)); dirty=true; }).catch(function(){}); } return cache[k]; }
  return {Phone:Phone,
    size:function(){ R.setPixelRatio(Math.min(devicePixelRatio||1,vw<820?1.75:2)); R.setSize(vw,vh,false); canvas.style.height=vh+'px'; var D=clamp(1500*Math.min(vw/1440,vh/900),1000,2200); cam.position.z=D; cam.fov=2*Math.atan(vh/2/D)*180/Math.PI; cam.aspect=vw/vh; cam.far=4*D; cam.updateProjectionMatrix(); dirty=true; },
    draw:function(){ R.render(scene,cam); },
    pick:function(x,y){ ray.setFromCamera(new THREE.Vector2(x/vw*2-1,1-y/vh*2),cam); var h=ray.intersectObjects([].concat.apply([],phones.filter(function(p){ return p.shown; }).map(function(p){ return p.hit; })),false)[0]; return h&&h.object.owner; }};
}
function initCSS(){
  var box=document.createElement('div'); box.style.cssText='position:fixed;inset:0;z-index:2;pointer-events:none;perspective:1500px;overflow:hidden'; canvas.replaceWith(box);
  return {Phone:function(){
      var e=document.createElement('div'); e.style.cssText='position:absolute;left:0;top:0;width:300px;height:'+300*BH+'px;margin:'+-150*BH+'px 0 0 -150px;transform-style:preserve-3d'; e.innerHTML='<div style="position:absolute;inset:0;backface-visibility:hidden">'+flat(APPS[0].screens[0])+'</div>';
      var bk=document.createElement('div'); bk.style.cssText='position:absolute;inset:0;backface-visibility:hidden;transform:rotateY(180deg)'; e.appendChild(bk); box.appendChild(e); var im=$('img',e), was=-1;
      this.set=function(a,i){ var s=APPS[a].screens[i]; if(im.getAttribute('src')!==s) im.src=s; if(was!==a){ was=a; var c=drawBack(APPS[a]); c.style.cssText='width:100%;height:100%'; bk.textContent=''; bk.appendChild(c); } };
      this.put=function(o){ this.o=o; e.style.visibility=o.op>.01?'':'hidden'; e.style.opacity=o.op; e.style.zIndex=Math.round(1000+o.z); var q=o.h/(300*BH); e.style.transform='translate('+o.x+'px,'+o.y+'px) rotateZ('+o.rz+'deg) rotateY('+o.ry+'deg) rotateX('+o.rx+'deg) scale('+q*(o.sx||1)+','+q*(o.sy||1)+')'; };
    },size:function(){},draw:function(){},
    pick:function(x,y){ return phones.filter(function(p){ return p.shown&&Math.abs(x-p.o.x)<p.o.h/BH/2&&Math.abs(y-p.o.y)<p.o.h/2; }).sort(function(a,b){ return b.o.z-a.o.z; })[0]; }};
}

/* ---------- hero: an endless arc. Neighbours are different apps, and each app returns with its next screen ---------- */
var SLOT=[[0,0,430,0,0],[245,24,330,4,16],[452,44,312,8,26],[660,80,296,12,34],[860,118,280,15,40]];
var pos=0, target=0, tween=null, entered=false, active=0, hh=0, lastTouch=0, U=1, spreadX=1, cy=0;
var appOf=function(j){ return mod(Math.round(j),N); }, scrOf=function(j){ return mod(Math.floor(Math.round(j)/N),APPS[appOf(j)].screens.length); };
function arcState(j,now){
  var k=j-pos, a=Math.min(4,Math.abs(k)), i=Math.min(3,Math.floor(a)), t=a-i, s=k<0?-1:1, v=SLOT[i].map(function(q,n){ return lerp(q,SLOT[i+1][n],t); }), b=calm?0:Math.sin(now/4600*Math.PI*2+1.37*j);
  return {x:vw/2+s*v[0]*U*spreadX,y:heroTop+cy+v[1]*U-(calm?0:(.5*b+.5)*9*U),h:v[2]*U,rz:s*v[3]+.4*b,ry:s*v[4],rx:0,z:-a*34*U,op:clamp((3.9-Math.abs(k))/.6),shadow:1};
}
function goTo(to,ms,from){
  var was=target; target=to; lastTouch=performance.now();
  if(calm){ pos=to; if(appOf(to)!==active) change(appOf(to),1); return; }
  tween={a:from===undefined?pos:from,b:to,t0:performance.now(),ms:ms||650+160*Math.max(0,Math.abs(to-pos)-1),f:ms&&from!==undefined?LAND:GLIDE,dir:Math.sign(to-was)||1,fired:appOf(to)===active};
}
var words=function(s){ return s.split(' ').map(function(w){ return '<span class="wd">'+w.split('').map(function(c){ return '<span>'+esc(c)+'</span>'; }).join('')+'</span>'; }).join(''); };
var ruler=document.createElement('canvas').getContext('2d');
function wide(t){ ruler.font='400 100px "Archivo Black"'; return ruler.measureText(t.toUpperCase()).width*.99; }
function fitTitle(){
  var name=APPS[active].name, small=vw<820;
  title.style.fontSize=vh<=560?'':(small?Math.min(clamp(.125*vw,40,64),(vw-36)*100/wide(name)):Math.min(96*U,760*U*100/wide(name)))+'px';
}
function setWords(a,quiet){ tag.textContent=a.tagline; cta.href=a.store||a.page; cta.innerHTML=a.store?APPLE+'Get '+esc(a.name):esc(a.name)+' is coming soon'; if(a.store){ cta.target='_blank'; cta.rel='noopener'; } else cta.removeAttribute('target'); count.textContent=('0'+(APPS.indexOf(a)+1)).slice(-2); }
var rev=null, swap=0;
function endReveal(){ if(!rev) return; root.style.setProperty('--flav',rev.c); root.style.setProperty('--rv','transparent'); reveal.style.webkitMaskImage=reveal.style.maskImage=''; rev=null; }
function soft(el,dir,apply,out,gap,inn){ /* drift up and out, swap, rise in */
  if(calm){ apply(); return; }
  if(el.soft) el.soft.cancel(); clearTimeout(el.softT);
  el.soft=el.animate([{translate:'0 0',opacity:1},{translate:'0 -10px',opacity:0}],{duration:out,easing:'cubic-bezier(.5,0,.75,0)',fill:'forwards'});
  el.softT=setTimeout(function(){ apply(); var was=el.soft; el.soft=el.animate([{translate:'0 14px',opacity:0},{translate:'0 0',opacity:1}],{duration:inn,easing:'cubic-bezier(.22,1,.36,1)'}); was.cancel(); },out+gap);
}
function change(i,dir){
  active=i; var a=APPS[i], my=++swap; endReveal(); dress();
  if(calm){ root.style.setProperty('--flav',a.colour); title.innerHTML=words(a.name); fitTitle(); setWords(a); return; }
  root.style.setProperty('--rv',a.colour); rev={c:a.colour,t0:performance.now()};
  var old=$$('.wd span',title); old.forEach(function(s,n){ s.animate([{transform:'none',opacity:1},{transform:'translateY('+-110*dir+'%)',opacity:0}],{duration:300,delay:n*11,easing:'cubic-bezier(.45,0,.75,.3)',fill:'both'}); });
  setTimeout(function(){ if(my!==swap) return; title.innerHTML=words(a.name); fitTitle(); $$('.wd span',title).forEach(function(s,n){ s.animate([{transform:'translateY('+110*dir+'%)',opacity:0},{transform:'none',opacity:1}],{duration:620,delay:n*22,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'}); }); },170+old.length*11);
  soft(count,dir,function(){},220,60,380); soft(tag,dir,function(){ setWords(a); },220,60,380); soft(cta,dir,function(){},220,60,380);
}
/* things below the hero that follow the chosen app */
function dress(){
  var a=APPS[active]; cards.forEach(function(c,i){ c.classList.toggle('live',i===active); });
  if(step>=0) writeStep(); else step=-1; makeStorm(a);
  $('.bits').childNodes.forEach(function(s,i){ s.innerHTML=bit(a.bits[i%a.bits.length],a); });
}
$('.bits').innerHTML=[[.12,.2,120,-18],[.86,.18,96,22],[.07,.6,84,12],[.655,.15,78,-10],[.235,.86,70,30]].map(function(b){ return '<span style="left:'+b[0]*100+'%;top:'+b[1]*100+'%;width:calc('+b[2]+'*max(var(--u),.62px));height:calc('+b[2]+'*max(var(--u),.62px));margin:calc('+-b[2]/2+'*var(--u));rotate:'+b[3]+'deg"></span>'; }).join('');
function drift(){
  [].forEach.call($('.bits').children,function(s,i){
    if(calm){ s.style.opacity=.55; return; }
    s.animate([{opacity:0},{opacity:.6}],{duration:900,delay:300+90*i,fill:'both'});
    s.animate([{transform:'none'},{transform:'translate('+(i%2?14:-12)+'px,'+-(22+3*i)+'px) rotate('+(i%2?-10:12)+'deg)'},{transform:'none'}],{duration:7000+900*i,iterations:Infinity,easing:'ease-in-out'});
  });
}

/* drag, flick, tap */
var drag=null;
arc.addEventListener('pointerdown',function(e){ if(e.button||!e.isPrimary) return; drag={x:e.clientX,p:pos,on:false,v:0,lx:e.clientX,lt:e.timeStamp}; lastTouch=performance.now(); });
arc.addEventListener('pointermove',function(e){
  lastTouch=Math.max(lastTouch,performance.now()-1600);
  if(!drag){ if(fine) arc.style.cursor=pick(e)?'pointer':''; return; } if(!e.isPrimary) return;
  var px=245*U*spreadX, dx=e.clientX-drag.x;
  if(!drag.on&&Math.abs(dx)>6){ drag.on=true; drag.x=e.clientX; drag.p=pos; dx=0; tween=null; arc.setPointerCapture(e.pointerId); document.body.classList.add('dragging'); }
  if(!drag.on) return; pos=drag.p-dx/px; lastTouch=performance.now();
  var dt=e.timeStamp-drag.lt; if(dt>0){ drag.v=lerp(drag.v,-(e.clientX-drag.lx)/px/dt,.4); drag.lx=e.clientX; drag.lt=e.timeStamp; }
});
function drop(e,tap){
  var d=drag; drag=null; document.body.classList.remove('dragging'); if(!d) return;
  if(!d.on){ if(tap){ var h=pick(e); if(h&&h.j!==undefined&&h.j!==target) goTo(h.j); } return; }
  var to=Math.round(pos+clamp((e.timeStamp-d.lt>90?0:d.v)*220,-2,2)); target=Math.round(d.p);
  goTo(to,0); if(tween) tween.ms=Math.max(380,650*Math.min(1,Math.abs(to-pos)+.35));
}
arc.addEventListener('pointerup',function(e){ drop(e,true); }); arc.addEventListener('pointercancel',function(e){ drop(e,false); });
function pick(e){ return gl.pick(e.clientX,e.clientY); }
$('#go').addEventListener('click',function(){ goTo(target+1); });
function setAuto(on){ auto.setAttribute('aria-pressed',on); if(on) title.removeAttribute('aria-live'); else title.setAttribute('aria-live','polite'); lastTouch=performance.now(); }
auto.addEventListener('click',function(){ setAuto(auto.getAttribute('aria-pressed')!=='true'); });
addEventListener('keydown',function(e){ if(e.metaKey||e.ctrlKey||e.altKey||scrollY>hh/2||!entered) return; if(e.key==='ArrowRight') goTo(target+1); else if(e.key==='ArrowLeft') goTo(target-1); });

/* ---------- inside: four steps, one half turn each ---------- */
var ANGLE=[0,180,360,720], step=-1, spin={a:0,b:0,t0:0,ms:1}, stepT=0;
var ICON=['<path d="M7.5 3h9v18h-9zM11 18h2"/>','<path d="M5 6h14M5 12h14M5 18h8"/>','<path d="M5 12.5l4.5 4.5L19 7"/>','<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/>'];
icons.innerHTML=ICON.map(function(p,i){ return '<button type="button" aria-label="Step '+(i+1)+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg></button>'; }).join('');
$$('button',icons).forEach(function(b,i){ b.addEventListener('click',function(){ var r=inside.getBoundingClientRect(); travel(scrollY+r.top+(r.height-vh)*(.19*i+.095)); }); });
function writeStep(){
  var s=APPS[active].steps[step], small=vw<820, max=small?40:88, room=small?358:565;
  inHead.innerHTML=s.head.map(function(l){ return '<span>'+esc(l)+'</span>'; }).join(' '); inHead.style.fontSize=Math.min(max,room*100/Math.max.apply(0,s.head.map(wide)))+'px';
  inCap.innerHTML=s.cap.map(function(l){ return '<span>'+esc(l)+'</span>'; }).join(' '); inNum.textContent='0'+(step+1);
}
function angle(now){ return lerp(spin.a,spin.b,inOut(clamp((now-spin.t0)/spin.ms))); }
function setStep(n,now){
  if(n===step) return; var first=step<0; step=n; $$('button',icons).forEach(function(b,i){ b.classList.toggle('on',i===n); if(i===n) b.setAttribute('aria-current','step'); else b.removeAttribute('aria-current'); });
  if(first||calm){ spin={a:ANGLE[n],b:ANGLE[n],t0:0,ms:1}; writeStep(); return; }
  var a=angle(now), turns=clamp(Math.abs(ANGLE[n]-a)/180,.4,2); spin={a:a,b:ANGLE[n],t0:now,ms:720*turns};
  clearTimeout(stepT); stepT=setTimeout(function(){ soft(inHead,1,writeStep,240,40,460); soft(inNum,1,function(){},240,40,460); soft(inCap,1,function(){},240,40,460); },.38*Math.min(spin.ms,720)-100);
}
/* the storm: one wave of the app's own pieces */
var seed=7, rnd=function(){ seed=(seed*16807)%2147483647; return seed/2147483647; }, pieces=[];
storm.innerHTML=new Array(21).join('<span></span>');
pieces=[].map.call(storm.children,function(e,i){ return {e:e,a:rnd()*Math.PI*2,ph:i/20+rnd()*.03,spin:rnd()*720-360,k:.7+rnd()*.7}; });
function makeStorm(a){ pieces.forEach(function(p,i){ p.e.innerHTML=bit(a.bits[i%a.bits.length],a); }); }
function blow(q){
  var R=.55*Math.hypot(vw,vh), base=.085*Math.min(vw,vh)*1.25;
  pieces.forEach(function(p){
    var s=clamp((q-.45*p.ph)/.55); if(calm||q<=0||q>=1||s<=0||s>=1){ if(p.on!==false){ p.on=false; p.e.style.visibility='hidden'; } return; }
    p.on=true; var r=(.06+Math.pow(s,1.5)*.95)*R, z=base*p.k; p.e.style.visibility='visible'; p.e.style.width=p.e.style.height=z+'px'; p.e.style.margin=-z/2+'px';
    p.e.style.transform='translate('+(vw/2+Math.cos(p.a)*r).toFixed(1)+'px,'+(vh/2+Math.sin(p.a)*r*.8).toFixed(1)+'px) rotate('+(p.spin*s).toFixed(1)+'deg) scale('+(.2+1.7*s).toFixed(3)+')';
    p.e.style.opacity=(Math.sin(Math.PI*s)*clamp(5*q)*clamp(6*(1-q))).toFixed(3);
  });
}

/* ---------- cards ---------- */
var tilt=cards.map(function(){ return {x:0,y:0}; }), centred=false;
cards.forEach(function(c,i){
  if(fine&&!calm){
    c.addEventListener('pointermove',function(e){ var b=c.parentNode.getBoundingClientRect(), x=(e.clientX-b.left)/b.width-.5, y=(e.clientY-b.top)/b.height-.5; tilt[i]={x:x,y:y}; c.style.transition='transform .15s,box-shadow .3s'; c.style.transform='translateY(-8px) rotateX('+-y*8+'deg) rotateY('+x*8+'deg)'; c.style.boxShadow='0 24px 40px -18px rgba(40,30,20,.35)'; });
    c.addEventListener('pointerleave',function(){ tilt[i]={x:0,y:0}; c.style.transition=c.style.transform=c.style.boxShadow=''; });
  }
});

/* ---------- chooser ---------- */
var glow=$('.glow'), slots=$$('.slot'), pack=[null,null,null], picks=[], touched=false;
APPS.forEach(function(a,i){ a.picks.forEach(function(p){ picks.push({app:i,label:p[0],src:p[1]}); }); });
/* one from each app in turn, so the first row always mixes apps */
$('.thumbs').innerHTML=picks.map(function(p,i){ return '<button type="button" aria-pressed="false" data-p="'+i+'"><span class="pic" style="--c:'+APPS[p.app].colour+'">'+flat(p.src,1)+'</span><span>'+esc(p.label)+'</span></button>'; }).join('');
var thumbs=$$('.thumbs button');
function drawPack(){
  slots.forEach(function(s,i){
    var p=pack[i]; if(s.p===p) return; s.p=p; s.classList.toggle('full',p!==null); s.innerHTML=p===null?'':flat(picks[p].src)+'<button type="button" aria-label="Remove: '+esc(picks[p].label)+'"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button>';
    if(p!==null){ $('button',s).addEventListener('click',function(){ touched=true; pack[i]=null; drawPack(); }); }
  });
  thumbs.forEach(function(t,i){ t.setAttribute('aria-pressed',pack.indexOf(i)>=0); });
  var left=pack.filter(function(p){ return p===null; }).length, by=APPS.map(function(a,i){ return pack.filter(function(p){ return p!==null&&picks[p].app===i; }).length; }), use=APPS.filter(function(a,i){ return by[i]; }), say, acts='';
  if(left) say='Pick '+left+' more to see which app fits.';
  else if(use.length===1) say=use[0].name+' does all three.';
  else say='You would like '+use.map(function(a){ return a.name+' ('+by[APPS.indexOf(a)]+' of 3)'; }).join(' and ')+'.';
  if(!left) acts=use.map(function(a,i){ return a.store?'<a class="btn'+(i?' line':'')+'" href="'+a.store+'" target="_blank" rel="noopener">'+APPLE+'Get '+esc(a.name)+'</a>'+(use.length===1?'<a class="btn line" href="'+a.page+'">More about '+esc(a.name)+'</a>':''):'<a class="btn'+(i?' line':'')+'" href="'+a.page+'">See '+esc(a.name)+', coming soon</a>'; }).join('');
  $('.answer p').textContent=say; $('.answer .acts').innerHTML=acts;
}
function add(i,quiet){
  var at=pack.indexOf(null); if(at<0) return; pack[at]=i; var p=picks[i], from=$('.ph',thumbs[i]).getBoundingClientRect(), s=slots[at];
  glow.style.setProperty('--g',APPS[p.app].colour); glow.classList.remove('beat'); void glow.offsetWidth; glow.classList.add('beat'); drawPack(); if(calm) return;
  var ph=$('.ph',s), to=ph.getBoundingClientRect(), dx=from.left+from.width/2-to.left-to.width/2, dy=from.top+from.height/2-to.top-to.height/2, k=from.width/to.width;
  if(quiet) ph.animate([{transform:'translateY(-40px) scale(.8)',opacity:0},{transform:'none',opacity:1}],{duration:550,easing:'cubic-bezier(.22,.8,.24,1)'});
  else { var c=ph.cloneNode(true); c.classList.add('fly'); c.style.cssText='left:'+to.left+'px;top:'+to.top+'px;width:'+to.width+'px'; document.body.appendChild(c); ph.style.visibility='hidden';
    c.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+k+')'},{transform:'translate('+dx*.5+'px,'+(dy*.5-Math.min(160,.35*Math.abs(dy)+60))+'px) scale('+(k+1)/2+') rotate(-10deg)',offset:.5},{transform:'none'}],{duration:760,easing:'cubic-bezier(.5,0,.2,1)'}).onfinish=function(){ c.remove(); ph.style.visibility=''; }; }
}
thumbs.forEach(function(t,i){ t.addEventListener('click',function(){ touched=true; var at=pack.indexOf(i); if(at>=0){ pack[at]=null; drawPack(); } else { if(pack.indexOf(null)<0){ pack.shift(); pack.push(null); drawPack(); } add(i); } }); });
drawPack();

/* ---------- scrolling ---------- */
var want=null, wheelY=0;
if(fine&&!calm) addEventListener('wheel',function(e){
  if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||document.body.classList.contains('locked')) return; e.preventDefault();
  var d=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?vh:1); if(want===null){ want=wheelY=scrollY; } want=clamp(want+d,0,root.scrollHeight-vh);
},{passive:false});
['keydown','pointerdown'].forEach(function(t){ addEventListener(t,function(){ want=null; },{passive:true}); });
function travel(y){ want=null; scrollTo({top:y,behavior:calm?'auto':'smooth'}); }
document.addEventListener('click',function(e){ var a=e.target.closest('a[href^="#"]'); if(!a) return; var el=$(a.getAttribute('href')); if(!el) return; e.preventDefault(); travel(el.id==='home'?0:el.id==='main'?hh:scrollY+el.getBoundingClientRect().top-(el.id==='faq'?0:0)); if(el.id==='main') el.focus(); });

/* ---------- navigation highlight ---------- */
var links=$$('.pill a'), spots=links.map(function(a){ return $(a.getAttribute('href')); }), hi=$('.pill i'), onLink=-1;
function light(){ if(onLink<0) return; hi.style.left=links[onLink].offsetLeft+'px'; hi.style.width=links[onLink].offsetWidth+'px'; }
function navigate(){
  var n=0; spots.forEach(function(s,i){ if(s.getBoundingClientRect().top<vh*.35) n=i; });
  if(n!==onLink){ onLink=n; links.forEach(function(a,i){ a.classList.toggle('on',i===n); if(i===n) a.setAttribute('aria-current','true'); else a.removeAttribute('aria-current'); }); light(); }
  var at=function(el){ var r=el.getBoundingClientRect(); return r.top<50&&r.bottom>50; }; nav.classList.toggle('dark',at(choose)); nav.classList.toggle('light',at(shop)||at($('#about'))); nav.classList.toggle('veil',shop.getBoundingClientRect().top<50);
}

/* ---------- one loop ---------- */
var pool=[], me, wasP1=0, hush=0, heroTop=0, last=0, k=1;
function measure(){
  vw=root.clientWidth; vh=innerHeight; hh=hero.offsetHeight; var small=vw<820;
  U=small?Math.min(vw/560,hh/980):Math.min(vw/1440,vh/900); if(vh<=560) U=Math.min(vw/1100,vh/720); spreadX=small?1.02:1; cy=vh<=560?hh*.44:small?hh*(hh<700?.335:.375):hh/2-78*U;
  k=small?Math.min(vw/390,vh/780):Math.min(vw/1440,vh/900); frames.forEach(function(f){ f.style.setProperty('--k',k); });
  gl.size(); fitTitle(); light(); if(step>=0) writeStep();
}
function frame(now){
  requestAnimationFrame(frame); var dt=Math.min(60,now-last); last=now;
  if(want!==null){ wheelY=lerp(wheelY,want,1-Math.exp(-dt/120)); if(Math.abs(want-wheelY)<.5){ wheelY=want; want=null; } scrollTo({top:wheelY,behavior:'instant'}); }
  if(!entered) return;
  if(tween){ var t=clamp((now-tween.t0)/tween.ms); pos=lerp(tween.a,tween.b,tween.f(t)); if(!tween.fired&&t>=.12){ tween.fired=true; change(appOf(tween.b),tween.dir); } if(t>=1){ pos=tween.b; tween=null; } }
  heroTop=hero.getBoundingClientRect().top;
  if(auto.getAttribute('aria-pressed')==='true'&&!drag&&!tween&&!document.hidden&&-heroTop<hh*.4&&now-lastTouch>3200) goTo(target+1);
  if(rev){ var rt=clamp((now-rev.t0)/420), far=1.45*Math.hypot(vw/2,Math.max(cy,hh-cy)), r=far*GLIDE(rt), f=Math.max(60,.35*r), m='radial-gradient(circle at 50% '+cy.toFixed(0)+'px,#000 '+Math.max(0,r-f).toFixed(0)+'px,transparent '+r.toFixed(0)+'px)'; reveal.style.webkitMaskImage=m; reveal.style.maskImage=m; if(rt>=1) endReveal(); }

  /* inside */
  var s=inside.getBoundingClientRect(), shopTop=shop.getBoundingClientRect().top, p=clamp(-s.top/(s.height-vh)), q=clamp((p-.76)/.24), p1=clamp(1-s.top/vh), p3=clamp((vh-shopTop)/(.7*vh));
  var seen=s.top<vh&&s.bottom>0; inFront.style.visibility=seen?'visible':'hidden';
  if(seen||step<0){
    setStep(Math.floor(Math.min(p,.759)/.19),now);
    inFront.style.transform='translateY('+(s.top>0?s.top:Math.min(0,s.bottom-vh)).toFixed(1)+'px)';
    var fade=1-clamp(4*q); frames[1].style.opacity=fade; frames[1].style.visibility=fade<.02?'hidden':''; inNum.parentNode.style.opacity=fade; inDark.style.opacity=(clamp(3.5*q)*.42).toFixed(3); blow(q);
  } else blow(0);

  /* the phone that travels */
  var live=appOf(target), st=arcState(target,now), ry=angle(now)+(calm?0:720*q), bob=calm?0:Math.sin(now/2600*Math.PI*2)*6;
  if(p1>0){ var b=inBar.getBoundingClientRect(), B={x:b.left+b.width/2,y:b.top+b.height/2+bob,h:b.height,rz:14,ry:ry+(calm?0:360),rx:0,z:0,op:1,shadow:1}, e1=inOut(p1); for(var key in st) st[key]=lerp(st[key],B[key],e1); }
  if(p3>0){
    var c=cards[live], pk=$('.pk',c).getBoundingClientRect(), tl=tilt[live], C={x:pk.left+pk.width/2,y:pk.top+pk.height/2,h:$('.pk',c).offsetHeight,rz:0,ry:Math.round(ry/360)*360+tl.x*14,rx:-tl.y*14,z:0,op:1,shadow:.7}, e3=inOut(p3); for(var z in st) st[z]=lerp(st[z],C[z],e3);
    if(!centred&&vw<820){ centred=true; var ul=$('.cards'), li=c.parentNode; ul.scrollTo({left:li.offsetLeft-(ul.clientWidth-li.offsetWidth)/2,behavior:calm?'auto':'smooth'}); }
  } else centred=false;
  if(st.y<-st.h||st.y>vh+st.h) st.op=0;
  /* it makes one full turn on the way down, and its screen changes only while its back is towards you */
  var wantScr=scrOf(target), sw=APPS[live].steps[Math.max(0,step)].screen; if(p1>.45&&sw!==undefined) wantScr=sw;
  if(me.app!==live||p1<=0||calm||(p1>=1&&wasP1<.4)||Math.cos(st.ry*Math.PI/180)<-.15){ me.app=live; me.scr=wantScr; } wasP1=p1; me.set(me.app,me.scr); me.j=target; me.shown=st.op>.01; me.put(st);

  if(p1!==hush){ hush=p1; var clear=(1-clamp((p1-.12)*3.5)).toFixed(3); $('.words').style.opacity=clear; $('#go').style.opacity=clear; $('#go').style.visibility=clear>0?'':'hidden'; } /* the words step aside for the phone */

  /* the others on the arc */
  var out=1-clamp(1.6*p1), base=Math.floor(pos)-5;
  pool.forEach(function(ph,i){ var j=base+mod(i-base,11); if(j===target||out<=0){ if(ph.shown!==false){ ph.shown=false; ph.put({op:0}); } return; } var o=arcState(j,now); o.op*=out; ph.shown=o.op>.01; if(ph.shown) ph.set(appOf(j),scrOf(j)); ph.j=j; ph.put(o); });
  if(dirty){ dirty=false; gl.draw(); }
}

/* ---------- start ---------- */
if('scrollRestoration' in history&&!location.hash) history.scrollRestoration='manual';
function stock(make){ gl=make(); me=new gl.Phone(); pool=[]; for(var i=0;i<11;i++) pool.push(new gl.Phone()); phones=pool.concat(me); }
root.classList.add('gl'); try{ stock(initGL); }catch(e){ stock(initCSS); }
/* WebGL may not read pictures from another origin (a page opened straight from disk, for one): use the CSS phones there */
picture(APPS[0].screens[0]).then(function(img){ var c=document.createElement('canvas'); c.width=c.height=1; var g=c.getContext('2d'); g.drawImage(img,0,0,1,1); try{ g.getImageData(0,0,1,1); }catch(e){ if(canvas.isConnected){ stock(initCSS); measure(); } } }).catch(function(){});
root.style.setProperty('--flav',APPS[0].colour); title.innerHTML=words(APPS[0].name); setWords(APPS[0]); dress(); measure();
addEventListener('resize',function(){ if(vw!==root.clientWidth||Math.abs(vh-innerHeight)>120||fine) measure(); }); addEventListener('orientationchange',function(){ setTimeout(measure,200); });
addEventListener('scroll',navigate,{passive:true}); navigate();
var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting||e.boundingClientRect.top<0){ e.target.classList.add('see'); io.unobserve(e.target); } }); },{threshold:.18}); $$('.lines,.up').forEach(function(e){ io.observe(e); });
new IntersectionObserver(function(es,o){ if(!es[0].isIntersecting) return; o.disconnect(); if(touched) return; var mine=picks.map(function(p,i){ return i; }).filter(function(i){ return picks[i].app===active; }).slice(0,3); mine.forEach(function(p,n){ setTimeout(function(){ if(!touched) add(p,true); },250+160*n); }); },{threshold:.3}).observe(choose);

function enter(){
  if(entered) return; entered=true; $('#intro').hidden=true; document.body.classList.remove('locked'); document.body.classList.add('in');
  lastTouch=performance.now()+1700; drift(); if(calm){ setAuto(false); pos=target=0; } else { setAuto(true); lastTouch+=1700; goTo(0,1700,-3.6); lastTouch=performance.now()+1700; $$('.wd span',title).forEach(function(s,n){ s.animate([{transform:'translateY(110%)',opacity:0},{transform:'none',opacity:1}],{duration:700,delay:500+n*28,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'}); }); }
}
/* the logo shows for about a second, once per visit, while the phones load */
var fonts=document.fonts?Promise.all(['400 60px "Archivo Black"','400 38px "DM Mono"','500 38px "DM Mono"'].map(function(f){ return document.fonts.load(f); })).catch(function(){}):Promise.resolve(), wait=function(ms){ return new Promise(function(r){ setTimeout(r,ms); }); };
var again=false; try{ again=sessionStorage.getItem('hex-seen'); sessionStorage.setItem('hex-seen','1'); }catch(e){}
var show=!calm&&!again&&!location.hash; if(show){ $('#intro').hidden=false; document.body.classList.add('locked'); $('#intro button').addEventListener('click',enter); }
Promise.race([fonts.then(function(){ for(var i=0;i<N;i++) delete cache['k'+i]; fitTitle(); me.set(0,0); pool.slice(0,3).forEach(function(p,n){ p.set(appOf(n+1),scrOf(n+1)); }); return Promise.all([wait(show?1030:0),picture(APPS[0].screens[0]).catch(function(){})]); }),wait(3500)]).then(enter);
requestAnimationFrame(frame);
})();
