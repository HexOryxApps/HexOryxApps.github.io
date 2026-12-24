/* Hex Oryx: one desert, and the sand in it.
   A small dependency-free WebGL2 scene. Smooth dunes are shaded on the GPU; on top of them a
   cloud of sand grains blows in the wind and gathers into sculptures (an oryx, letters, coins).
   Elements with data-scene="name" are the beats; scrolling moves between them. */
(function(){
'use strict';
var canvas = document.getElementById('scene'); if (!canvas) return;
var root = document.documentElement;
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var gl = canvas.getContext('webgl2', {antialias:true, alpha:false, powerPreference:'high-performance'});
if (!gl) return;
var base = canvas.dataset.base || '';
var small = Math.min(innerWidth, innerHeight) < 600;
var N = small ? 90000 : 240000;

/* ---------- helpers ---------- */
function hex(c){ var n = parseInt(c.slice(1),16); return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]; }
function clamp(v,a,b){ return v<a?a:v>b?b:v; }
function ease(t){ return t*t*(3-2*t); }
function mix(a,b,t){ return a+(b-a)*t; }
function mixv(a,b,t){ return a.map(function(v,i){ return v+(b[i]-v)*t; }); }
function sub(a,b){ return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]; }
function cross(a,b){ return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
function norm(a){ var l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; }
function dot(a,b){ return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
function mul(a,b){ var o=new Float32Array(16); for(var c=0;c<4;c++)for(var r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]; return o; }
function persp(fov,asp,n,f,sx,sy){ var t=1/Math.tan(fov/2); return new Float32Array([t/asp,0,0,0, 0,t,0,0, -sx,-sy,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]); }

function rotY(a){ var c=Math.cos(a),s=Math.sin(a); return [c,0,-s, 0,1,0, s,0,c]; }
function rotX(a){ var c=Math.cos(a),s=Math.sin(a); return [1,0,0, 0,c,s, 0,-s,c]; }
function mul3(a,b){ var o=[]; for(var c=0;c<3;c++)for(var r=0;r<3;r++)o[c*3+r]=a[r]*b[c*3]+a[3+r]*b[c*3+1]+a[6+r]*b[c*3+2]; return o; }

/* ---------- sculptures: surfaces that hand out points ---------- */
var seed=7; function rand(){ seed=(seed*16807)%2147483647; return seed/2147483647; }
var INK=[.075,.062,.055], BONE=[1,.955,.88], CREAM=[1,.89,.68], BRASS=[.93,.62,.24], BLUE=[.13,.5,1], TEAL=[.1,.86,.86], GOLD=[1,.69,.14], GREEN=[.2,.85,.56], SILVER=[.86,.9,.96];
/* a surface is [share of the grains, f(u,v) -> [x,y,z], colour(u,v,p), loosen(u,v)] */
function surface(share,f,col,loose,flip){ return {w:share, at:function(o){
  var u=rand(), v=rand(), p=f(u,v), a=f(u+.002,v), b=f(u,v+.002), n=norm(cross(sub(flip?b:a,p),sub(flip?a:b,p))), c=typeof col==='function'?col(u,v,p):col, l=loose?loose(u,v):0;
  if (l){ l*=rand()*rand(); p=[p[0]+(rand()-.35)*l,p[1]+(rand()-.5)*l*.5,p[2]+(rand()-.5)*l]; }
  o.p=p; o.n=n; o.c=c; }}; }
function curve(k,t){ var i=0; while(i<k.length-2&&t>k[i+1][0]) i++; var a=k[i],b=k[i+1],f=clamp((t-a[0])/(b[0]-a[0]),0,1); f=ease(f); return a[1]+(b[1]-a[1])*f; }
/* any flat drawing, given thickness */
function solid(share,draw,size,depth,place,color){
  var g=document.createElement('canvas').getContext('2d',{willReadFrequently:true}), S=180; g.canvas.width=g.canvas.height=S; g.fillStyle='#fff'; g.strokeStyle='#fff'; draw(g,S);
  var d=g.getImageData(0,0,S,S).data, inn=[], edge=[]; function on(x,y){ return x>=0&&y>=0&&x<S&&y<S&&d[(y*S+x)*4+3]>120; }
  for (var y=0;y<S;y++) for (var x=0;x<S;x++) if (on(x,y)){ inn.push([x,y]); var nx=on(x-1,y)-on(x+1,y), ny=on(x,y+1)-on(x,y-1); if(nx||ny) edge.push([x,y,-nx,-ny]); }
  if (!edge.length) edge=[[0,0,0,1]];
  return {w:share, at:function(o){
    var side=rand()<.3, e=side?edge[rand()*edge.length|0]:inn[rand()*inn.length|0], X=(e[0]+rand())/S-.5, Y=.5-(e[1]+rand())/S, front=rand()<.95;
    var p=[X*size,Y*size,side?(rand()*2-1)*depth:front?depth:-depth], n=side?norm([-e[2],-e[3],0]):[0,0,front?1:-1];
    var c=typeof color==='function'?color(X,Y,side):color; if (place){ p=place(p,1); n=place(n,0); } o.p=p; o.n=n; o.c=c; }};
}
function glyph(ch,font){ return function(g,S){ g.font=font||'700 '+S*.92+'px Georgia,"Times New Roman",serif'; g.textAlign='center'; g.textBaseline='alphabetic'; g.fillText(ch,S/2,S*.82); }; }
function placed(x,y,z,ry,rx){ var m=mul3(rotY(ry||0),rotX(rx||0)); return function(p,w){ return [m[0]*p[0]+m[3]*p[1]+m[6]*p[2]+x*w,m[1]*p[0]+m[4]*p[1]+m[7]*p[2]+y*w,m[2]*p[0]+m[5]*p[1]+m[8]*p[2]+z*w]; }; }
function halo(chars,R,size,y,cols,flip){ return chars.split('').map(function(ch,i){ var a=i/chars.length*Math.PI*2; return solid(1,glyph(ch),size,size*.09,placed(Math.sin(a)*R,y+Math.sin(a*2)*.5,Math.cos(a)*R,a),cols[i%cols.length]); }); }
function box(share,x,y,z,w,h,d,col){ return {w:share,at:function(o){ var f=rand()*(w*h*2+h*d*2+w*d), s=rand()<.5?-1:1, a=rand()-.5, b=rand()-.5;
  if (f<w*h*2){ o.p=[x+a*w,y+(b+.5)*h,z+s*d/2]; o.n=[0,0,s]; } else if (f<w*h*2+h*d*2){ o.p=[x+s*w/2,y+(b+.5)*h,z+a*d]; o.n=[s,0,0]; } else { o.p=[x+a*w,y+h,z+b*d]; o.n=[0,1,0]; } o.c=col; }}; }
function coins(x,z,n,col,y0){ return {w:n+2,at:function(o){ var i=rand()*n|0, a=rand()*6.2832, R=1.35, y=y0+i*.62, ox=Math.sin(i*2.3+x)*.12, top=i===n-1&&rand()<.8;
  if (top){ var r=Math.sqrt(rand())*R; o.p=[x+ox+Math.cos(a)*r,y+.46+(r>R*.78?.1:0),z+Math.sin(a)*r]; o.n=[0,1,0]; } else { o.p=[x+ox+Math.cos(a)*R,y+rand()*.46,z+Math.sin(a)*R]; o.n=[Math.cos(a),0,Math.sin(a)]; } o.c=col; }}; }
function donut(R,r,y,cut,cols){ var from=0; return cut.map(function(s,i){ var a0=from+.012, a1=from+s-.012; from+=s; return surface(s,function(u,v){ var a=(a0+(a1-a0)*u)*6.2832, b=v*6.2832, q=R+Math.cos(b)*r; return [Math.cos(a)*q,y+Math.sin(b)*r*.62,-Math.sin(a)*q]; },cols[i]); }); }

/* Arabian oryx: skull, neck, ears and horns as lofted surfaces */
var HA=norm([0,-5.4,3.1]), HU=norm([0,3.1,5.4]);
var HW=[[0,.55],[.1,1.02],[.27,1.3],[.42,1.04],[.62,.76],[.8,.7],[.92,.74],[1,.3]], HD=[[0,.6],[.1,1.05],[.28,1.42],[.45,1.18],[.65,.88],[.84,.76],[.94,.62],[1,.22]];
function skull(u,v){ var t=1-(1-u)*1, a=v*6.2832, w=curve(HW,t), d=curve(HD,t), L=6.3*t, b=.32*Math.sin(t*3.1), s=Math.sin(a), c=Math.cos(a);
  return [w*c, 3.1+HA[1]*L+HU[1]*(d*s+b), -.7+HA[2]*L+HU[2]*(d*s+b)]; }
function skullCol(u,v){ var s=Math.sin(v*6.2832), c=Math.abs(Math.cos(v*6.2832));
  if (s>.72-u*.5&&u<.2) return INK; if (s>.66-.1*Math.sin((u-.4)*8)&&u>.38&&u<.82) return INK; if (u>.05&&u<.62&&s>-.2+u*.3&&s<.3+u*.05&&c>.8) return INK; if (u>.93&&s>.1&&c>.3&&c<.8) return INK; return BONE; }
function horn(k){ return surface(.15,function(u,v){ var a=v*6.2832, r=(.4*Math.pow(1-u,.75)+.035)*(u<.62?1+.09*Math.sin(u*95):1); return [k*(.5+1.05*u+.35*u*u)+Math.cos(a)*r, 3.0+8.8*u-.5*u*u, -.55-.9*u-1.9*u*u+Math.sin(a)*r]; },[.115,.085,.07]); }
function ear(k){ return surface(.055,function(u,v){ var w=.62*Math.sin(Math.PI*Math.pow(u,.72)), y=(v-.5)*2; return [k*(.95+2.5*u), 2.35+.75*u-.5*u*u+y*w, -.75+.25*Math.cos(y*1.5)-.5*u]; },function(u,v){ return Math.abs(v-.5)<.24&&u>.16&&u<.82?[.3,.2,.15]:BONE; }); }
function eye(k){ return surface(.012,function(u,v){ var a=u*3.1416,b=v*6.2832; return [k*(1.14+.2*Math.sin(a)*Math.cos(b)),1.75+.27*Math.cos(a),.62+.27*Math.sin(a)*Math.sin(b)]; },[.02,.015,.015]); }
var SHAPES = {
  oryx:function(){ return [surface(.36,skull,skullCol,0,1),horn(1),horn(-1),ear(1),ear(-1),eye(1),eye(-1),
    surface(.27,function(u,v){ var a=v*6.2832, w=1.05+1.25*u*u+.35*u, d=1.25+1.5*u; return [Math.cos(a)*w,1.6-7.4*u,-1.6-3.6*u+.9*u*u+Math.sin(a)*d*.8]; },function(u,v){ return Math.sin(v*6.2832)>.93-u*.35&&u<.75?[.22,.14,.1]:u>.7?[.98,.8,.6]:BONE; },function(u){ return u>.42?(u-.42)*26:0; })]; },
  halo:function(){ return halo('WORDSATOZ',8,3.6,-2.9,[CREAM,BRASS]); },
  halo2:function(){ return halo('ABCDEFGH',6,2.3,6.5,[CREAM,BRASS]).concat(halo('STUVWXYZ',8,2.8,-4.4,[BRASS,CREAM])); },
  az:function(){ return [solid(1,glyph('A'),11.5,.8,placed(-5.4,1.6,-3,.28),CREAM),solid(1,glyph('z','italic 700 175px Georgia,"Times New Roman",serif'),11.5,.8,placed(5.6,.4,-3,-.28),BRASS)]; },
  check:function(){ return [solid(1,function(g,S){ g.lineWidth=S*.15; g.beginPath(); g.moveTo(S*.08,S*.54); g.lineTo(S*.37,S*.82); g.lineTo(S*.92,S*.18); g.stroke(); },16.5,1,placed(0,.4,-3.4,0),[.62,.86,.5])]; },
  days:function(){ var l=[]; for(var r=0;r<5;r++)for(var c=0;c<7;c++){ (function(x,y,on){ l.push(surface(on?1.5:.8,function(u,v){ var a=v*6.2832,q=(on?1:.12)*u*.86+(on?0:.76); return [x+Math.cos(a)*q,y+Math.sin(a)*q,-3.2+(on?.42*Math.sqrt(1.001-Math.min(1,u*u)):0)]; },on?BRASS:[.5,.36,.2])); })((c-3)*2.35,(2-r)*2.35,r*7+c<24&&r*7+c>4); } return l; },
  moon:function(){ return [solid(1,function(g,S){ g.beginPath(); g.arc(S*.5,S*.5,S*.46,0,7); g.fill(); g.globalCompositeOperation='destination-out'; g.beginPath(); g.arc(S*.68,S*.38,S*.38,0,7); g.fill(); },15.5,.7,placed(0,.6,-3.4,0),[.78,.85,1])]; },
  ring:function(){ return donut(7.8,1.2,-2.6,[.43,.37,.14,.06],[BLUE,TEAL,GOLD,GREEN]); },
  rings:function(){ return donut(4.4,.5,6.7,[.5,.3,.2],[TEAL,BLUE,GOLD]).concat(donut(7.8,.8,-3.4,[.62,.38],[BLUE,GOLD])); },
  cards:function(){ return [[BLUE,3.9,.16,-3.8],[TEAL,0,-.1,-2.8],[GOLD,-3.9,.12,-1.8]].map(function(k,i){ return solid(1,function(g,S){ g.beginPath(); g.roundRect(0,S*.24,S,S*.52,S*.07); g.fill(); },15.5,.22,function(p,w){ var c=Math.cos(k[2]),s=Math.sin(k[2]); return [c*p[0]-s*p[1],s*p[0]+c*p[1]+k[1]*w,p[2]+k[3]*w]; },function(X,Y){ return X<-.3&&X>-.42&&Y>.02&&Y<.13?SILVER:Y<-.1&&Y>-.13&&X<.1&&X>-.42?[.95,.97,1]:k[0]; }); }); },
  bars:function(){ return [.28,.42,.36,.58,.76,1].map(function(h,i){ return box(.5+h,(i-2.5)*2.75,-6,-3,1.95,h*13,1.95,i===5?GOLD:i>2?TEAL:BLUE); }); },
  coins:function(){ return [coins(-6.3,-1,9,GOLD,-5.6),coins(-3.9,-3.6,14,GOLD,-5.6),coins(4.4,-3.6,17,GOLD,-5.6),coins(6.8,-1,7,SILVER,-5.6),coins(-6.9,2.2,4,SILVER,-5.6),coins(6.9,2.4,3,GOLD,-5.6)]; },
  mark:function(){ return [solid(1.5,function(g,S){ g.beginPath(); for(var i=0;i<6;i++){ var a=Math.PI/6+i*Math.PI/3; g.lineTo(S/2+S*.49*Math.cos(a),S/2+S*.49*Math.sin(a)); } g.fill(); },13.5,1,null,function(X,Y){ var t=clamp(X-Y+.5,0,1); return [1,mix(.82,.36,t),mix(.42,.17,t)]; }),
    solid(.8,function(g,S){ g.fillRect(S*.29,S*.29,S*.105,S*.42); g.fillRect(S*.605,S*.29,S*.105,S*.42); g.fillRect(S*.35,S*.45,S*.3,S*.1); },13.5,1.5,null,BONE)]; },
  wind:function(){ return [{w:1,at:function(o){ o.p=[(rand()-.5)*96,Math.pow(rand(),5)*3.4,14-rand()*62]; o.n=[0,1,0]; o.c=[1,.66,.38]; }}]; }
};
var built={};
function shape(name){
  if (built[name]) return built[name];
  var b=new ArrayBuffer(N*20), f=new Float32Array(b), c=new Uint8Array(b), s=new Int8Array(b), L=SHAPES[name](), sum=0, o={}, wind=name==='wind';
  L.forEach(function(l){ sum+=l.w; l.t=sum; });
  for (var i=0;i<N;i++){
    var r=rand()*sum, k=0; while(L[k].t<r&&k<L.length-1) k++; L[k].at(o);
    if (!wind && i%80===0){ o.p=[(rand()-.5)*34,(rand()-.5)*17,-3-rand()*15]; o.n=[0,1,0]; }   /* loose grains drifting around the sculpture */
    f[i*5]=o.p[0]; f[i*5+1]=o.p[1]; f[i*5+2]=o.p[2];
    for (k=0;k<3;k++){ c[i*20+12+k]=clamp(o.c[k]*255,0,255); s[i*20+16+k]=clamp(o.n[k]*127,-127,127); } c[i*20+15]=!wind&&i%80===0?0:255;
  }
  var g=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,g); gl.bufferData(gl.ARRAY_BUFFER,b,gl.STATIC_DRAW);
  return built[name]=g;
}

/* ---------- scenes ---------- */
var DAY  = {top:'#8fb0c6',hor:'#fbe6cd',lo:'#a5451c',hi:'#f59a55',shade:'#5d3b45',sun:[-.72,.34,-.42],glow:.8,fog:92,dune:1,star:0};
var DUSK = {top:'#d8602c',hor:'#ffcf8f',lo:'#8c2e10',hi:'#f0793a',shade:'#4c1c22',sun:[-.62,.42,.5],glow:.5,fog:80,dune:.85,star:0};
var WARM = {top:'#120a05',hor:'#70401a',lo:'#241206',hi:'#9a5c28',shade:'#0c0603',sun:[-.55,.42,.8],glow:.22,fog:74,dune:.85,star:.35};
var DEEP = {top:'#030818',hor:'#1b4fb0',lo:'#07133c',hi:'#2a63d4',shade:'#030926',sun:[-.55,.42,.8],glow:.2,fog:74,dune:.85,star:.7};
var NIGHT= {top:'#05060d',hor:'#43294a',lo:'#130f1c',hi:'#7a4c52',shade:'#07060d',sun:[-.5,.42,.85],glow:.16,fog:74,dune:.9,star:1};
var GONE1={p:[13,-18,2],r:[-.1,-.5,.1],s:9}, GONE2={p:[20,-18,-2],r:[-.1,-.4,-.1],s:9};
function S(pal,o){ var s={}; for(var k in pal)s[k]=pal[k]; for(k in o)s[k]=o[k]; return s; }
/* shape: which sculpture; c: where it stands; size; spin: turns per second; sway: radians; tip: tilt towards us */
function face(pal,o,ry){
  var ph={p:[0,8.6,6],r:[-.04,ry,ry*-.16],s:11.4,scr:o.ww||o.cn}, s=S(pal,{eye:[0,8,29],at:[0,8.4,0],fov:.72,shift:[.44,-.04],c:[0,8.6,6],size:1,spin:0,sway:.12,tip:.1});
  for (var k in o) s[k]=o[k];
  if (o.ww){ s.a=ph; s.b=GONE2; } else { s.b=ph; s.a=S(GONE1,{p:[-22,-18,2]}); }
  s.m={shift:[0,.42],fov:.78,eye:[0,8.6,32],size:.86*(o.size||1)}; return s;
}
var HAL={spin:.045,sway:0,tip:.2};
var SC = {
  hero:S(DAY,{eye:[0,9.5,32],at:[0,8.4,0],fov:.74,shift:[0,-.24],shape:'wind',c:[0,0,0],size:1,spin:0,sway:0,tip:0,a:{p:[7.6,6.7,5],r:[-.05,-.36,.1],s:12.2,scr:'ww1'},b:{p:[14.9,6.9,0],r:[-.05,-.5,-.07],s:12.2,scr:'cn1'},
    m:{eye:[0,9.5,37],shift:[0,-.32],a:{p:[-3.5,5.4,9],r:[-.05,.2,.09],s:10.6,scr:'ww1'},b:{p:[4,5.2,5],r:[-.05,-.28,-.08],s:10.6,scr:'cn1'}}}),
  oryx:S(DUSK,{eye:[0,8.4,29],at:[0,8.8,0],fov:.72,shift:[.42,-.02],shape:'oryx',c:[0,5.7,4],size:1.02,spin:0,sway:.42,tip:.04,a:GONE1,b:GONE2,m:{shift:[0,.42],size:.86,c:[0,6.4,4],fov:.8,eye:[0,8.4,32]}}),
  ww1:face(WARM,S(HAL,{shape:'halo',ww:'ww1'}),-.3), ww2:face(WARM,{shape:'az',ww:'ww2'},.26), ww3:face(WARM,S(HAL,{shape:'halo2',ww:'ww3'}),-.26),
  ww4:face(WARM,{shape:'check',ww:'ww4'},.28), ww5:face(WARM,{shape:'days',ww:'ww5'},-.24), ww6:face(DEEP,{shape:'moon',ww:'ww6'},.28),
  cn1:face(DEEP,S(HAL,{shape:'ring',tip:.36,cn:'cn1'}),.3), cn2:face(DEEP,{shape:'cards',cn:'cn2'},-.26), cn3:face(DEEP,{shape:'bars',cn:'cn3'},.26),
  cn4:face(DEEP,S(HAL,{shape:'rings',tip:.26,cn:'cn4'}),-.28), cn5:face(DEEP,{shape:'bars',cn:'cn5'},.26), cn6:face(DEEP,{shape:'coins',cn:'cn6',tip:.16},-.26),
  mark:S(NIGHT,{eye:[0,8,29],at:[0,8.4,0],fov:.72,shift:[.46,-.02],shape:'mark',c:[0,8.8,4],size:1,spin:0,sway:.5,tip:.05,a:GONE1,b:GONE2,m:{shift:[0,.42],size:.86,fov:.8}}),
  rest:S(NIGHT,{eye:[0,8,29],at:[0,8.4,0],fov:.72,shift:[.46,-.02],shape:'wind',c:[0,0,0],size:1,spin:0,sway:0,tip:0,a:GONE1,b:GONE2,m:{shift:[0,.42],fov:.8}})
};
var SRC={ww1:'wordwick/01-word-feed',ww2:'wordwick/02-word-details',ww3:'wordwick/03-topics',ww4:'wordwick/04-quiz-question',ww5:'wordwick/05-streak',ww6:'wordwick/06-dark-theme-feed',
 cn1:'coin-nest/app-dashboard',cn2:'coin-nest/app-wallets',cn3:'coin-nest/app-budgets',cn4:'coin-nest/app-month',cn5:'coin-nest/app-reports',cn6:'coin-nest/app-assets'};
function resolve(name){
  var s=S(SC[name],{}), portrait = innerWidth < 860 || innerWidth/innerHeight < 1;
  if (portrait && s.m) s=S(s,s.m);
  ['top','hor','lo','hi','shade'].forEach(function(k){ s[k]=hex(s[k]); }); s.sun=norm(s.sun); return s;
}

/* ---------- GL ---------- */
function prog(v,f){ var p=gl.createProgram(); [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(function(s){ var o=gl.createShader(s[0]); gl.shaderSource(o,'#version 300 es\nprecision highp float;\n'+s[1]); gl.compileShader(o); gl.attachShader(p,o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); });
  gl.linkProgram(p); var u={}; for(var i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){ var a=gl.getActiveUniform(p,i); u[a.name]=gl.getUniformLocation(p,a.name); } return {p:p,u:u}; }
var NOISE='float h1(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract(p.x*p.y*37.);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}';
/* sharp crests, long windward slopes, short slip faces */
var DUNE='uniform float amp,trav;'+NOISE+'float dune(vec2 w){vec2 q=vec2(w.x,w.y-trav)*.044;float a=q.x*.42+q.y*.8+vn(q*.62+3.7)*2.1+.18;float f=fract(a),u=f/.68,v=(1.-f)/.32,g=max(.22-abs(u-v),0.)/.22,r=pow(max(min(u,v)-g*g*.055,0.),1.55);float h=6.6*r*(.35+.95*vn(q*.5+9.3))+4.2*vn(q*.33+1.3)-4.4;h*=amp;return mix(h,-3.4,smoothstep(9.,24.,w.y));}';
var SKY='uniform vec3 top,hor;uniform vec2 sunp;uniform float glow,hy,asp,star,time;vec3 sky(vec2 n){float h=clamp((n.y-hy)*.8,0.,1.);vec3 c=mix(hor,top,pow(h,.55));float d=length((n-sunp)*vec2(asp,1.));return c+glow*vec3(1.,.8,.52)*(exp(-d*d*3.)*.45+exp(-d*7.)*.5);}';
var pSky=prog('out vec2 n;void main(){n=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(n,.9999,1.);}','in vec2 n;out vec4 o;'+NOISE+SKY+'void main(){vec3 c=sky(n);if(star>.01&&n.y>hy){vec2 g=(n*vec2(asp,1.)+vec2(time*.0015,0.))*34.,i=floor(g),f=fract(g)-.5;float r=h1(i+7.);vec2 q=f-(vec2(h1(i+1.),h1(i+2.))-.5)*.7;c+=star*step(.8,r)*smoothstep(.07*r,.0,length(q))*(.6+.4*sin(time*1.4+r*90.))*smoothstep(0.,.5,n.y-hy);}c+=(h1(gl_FragCoord.xy)-.5)/200.;o=vec4(c,1.);}');
var pSand=prog('layout(location=0)in vec2 g;uniform mat4 vp;uniform vec3 sun;out vec3 w;out float sh;'+DUNE+'void main(){float d=g.y*g.y;vec2 p=vec2(g.x*(26.+150.*d),25.-190.*d);float y=dune(p);sh=0.;vec2 s=normalize(sun.xz);float rise=sun.y/length(sun.xz);for(int i=1;i<11;i++){float l=float(i)*(.8+.16*float(i));sh=max(sh,(dune(p+s*l)-y-l*rise)*.9);}sh=clamp(sh,0.,1.);w=vec3(p.x,y,p.y);gl_Position=vp*vec4(w,1.);}',
 'in vec3 w;in float sh;out vec4 o;uniform vec3 eye,sun,lo,hi,shade;uniform vec2 res;uniform float fog;uniform vec4 pa,pb;'+DUNE+SKY+
 'float shad(vec4 p){vec2 s=normalize(sun.xz),d=w.xz-p.xz;float along=-dot(d,s),side=abs(dot(d,vec2(s.y,-s.x))),rise=sun.y/length(sun.xz),hw=p.w*.23,tp=(p.y+p.w*.5-w.y)/rise;return smoothstep(hw+.9,hw-.3,side)*smoothstep(-.8,.4,along)*smoothstep(tp,tp-4.,along)*step(-6.,p.y);}'+
 'void main(){float D=length(w-eye),e=.05+D*.004;vec2 p=w.xz;float h=dune(p);vec3 n=normalize(vec3(h-dune(p+vec2(e,0.)),e,h-dune(p+vec2(0.,e))));'+
 'vec2 q=vec2(p.x,p.y-trav);float bend=vn(q*.16)*9.+vn(q*.7)*1.6,near=exp(-D*.03);float rp=cos(q.x*3.1+q.y*5.2+bend);n=normalize(n+vec3(.5,0.,.86)*rp*.17*near*smoothstep(.55,.95,n.y));'+
 'float l=max(dot(n,sun),0.),S=max(max(sh,shad(pa)*.8),shad(pb)*.8);float gr=h1(floor(q*26.))-.5;vec3 c=mix(lo,hi,smoothstep(0.,.95,l*(1.-S)))*(1.+gr*.12*near);c=mix(c,shade,(1.-smoothstep(0.,.42,l*(1.-S)))*.72);'+
 'float st=vn(vec2(q.x*.22-time*1.5,q.y*1.5+q.x*.32));c+=hi*smoothstep(.62,.95,st)*.24*(1.-S)*smoothstep(4.,16.,D);'+
 'vec3 v=normalize(eye-w);c+=hor*pow(1.-max(dot(n,v),0.),4.)*.28;c+=step(.992,h1(floor(q*30.)+floor(time*3.)*.01))*near*l*(1.-S)*.55;'+
 'float f=1.-exp(-pow(D/fog,2.2));f=max(f,.4*smoothstep(1.5,-4.,w.y)*smoothstep(26.,70.,D));vec2 k=gl_FragCoord.xy/res*2.-1.;o=vec4(mix(c,sky(vec2(k.x,max(k.y,hy))),clamp(f,0.,1.)),1.);}');
/* each grain knows its place in two sculptures and travels between them */
var pGrain=prog('layout(location=0)in vec3 aP;layout(location=1)in vec4 aC;layout(location=2)in vec3 aN;layout(location=3)in vec3 bP;layout(location=4)in vec4 bC;layout(location=5)in vec3 bN;layout(location=6)in vec4 r;'+
 'uniform mat4 vp;uniform mat3 rA,rB;uniform vec4 cA,cB;uniform vec3 sun,eye,X,Y,hi;uniform vec2 ptr;uniform float k,wA,wB,time,px,on,rush,asp,born;out vec3 col;'+DUNE+
 'vec3 wind(vec3 p){float x=p.x+time*(5.+7.*r.x);x=mod(x+48.,96.)-48.;float z=p.z+sin(time*.5+r.y*30.)*.8;return vec3(x,dune(vec2(x,z))+.06+p.y*(.65+.35*sin(time*1.7+r.z*40.)),z);}'+
 'void main(){float e=clamp(k*1.75-r.x*.45-r.y*.3,0.,1.);e=e*e*(3.-2.*e);vec3 A=wA>.5?wind(aP):rA*aP*cA.w+cA.xyz,B=wB>.5?wind(bP):rB*bP*cB.w+cB.xyz;'+
 'float go=sin(3.14159*e);vec3 p=mix(A,B,e);float an=time*.5+r.z*6.283+e*5.;p+=go*vec3(cos(an)*(2.+5.*r.w),2.6*r.y+1.6*sin(an*1.3+p.x*.3),sin(an)*(2.+4.*r.x));'+
 'float shA=(1.-wA),shB=(1.-wB),still=mix(shA,shB,e);p+=still*.05*sin(vec3(1.1,1.3,.9)*time+r.xyz*40.);float loose=1.-mix(aC.a,bC.a,e);p+=loose*still*vec3(sin(time*.3+r.x*20.)*1.4,sin(time*.42+r.y*30.)*1.1,cos(time*.26+r.z*25.)*1.4);'+
 'p+=rush*(r.wxy-.5)*vec3(1.5,3.2,1.5)*(.25+.75*step(.8,r.z));float bo=1.-born;p.y-=bo*bo*(6.+9.*r.x);'+
 'vec4 q=vp*vec4(p,1.);vec2 d=(q.xy/q.w-ptr)*vec2(asp,1.);float L=length(d)+.0001,f=on*exp(-L*L*22.);p+=(X*d.x+Y*d.y)/L*f*(1.2+2.6*r.w)+f*sin(time*3.+r.xyz*50.)*.35;q=vp*vec4(p,1.);gl_Position=q;'+
 'vec3 n=normalize(mix(rA*aN,rB*bN,e)+.0001),v=normalize(eye-p);float l=max(dot(n,sun),0.);vec3 c=mix(mix(aC.rgb,hi*1.12,wA),mix(bC.rgb,hi*1.12,wB),e);'+
 'float flat_=max(max(go*.8,1.-still),loose);col=c*mix(.4+.84*l+.2*max(n.y,0.),1.,flat_)*(.86+.28*r.z)+hi*.3*pow(1.-max(dot(n,v),0.),3.)*(1.-flat_);col=mix(col,mix(col,hi*1.15,.5),go*.7);'+
 'gl_PointSize=clamp(px*(.62+.6*r.w)*mix(.95,.6,flat_)*mix(1.,.8,loose)/q.w,1.,9.);}',
 'in vec3 col;out vec4 o;void main(){vec2 d=gl_PointCoord-.5;float s=dot(d,d);if(s>.25)discard;o=vec4(col*(1.06-s*.7),1.);}');
var pPho=prog('layout(location=0)in vec3 v;layout(location=1)in vec3 nm;uniform mat4 vp,m;out vec3 vn,w;out vec2 uv;flat out float f;void main(){vec4 p=m*vec4(v,1.);w=p.xyz;vn=mat3(m)*nm;uv=vec2(v.x/.4604+.5,.5-v.y);f=nm.z;gl_Position=vp*p;}',
 'in vec3 vn,w;in vec2 uv;flat in float f;out vec4 o;uniform sampler2D A,B;uniform float k;uniform vec3 eye,sun,hor,top;float rr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}void main(){vec3 n=normalize(vn),e=normalize(eye-w);float d=max(dot(n,sun),0.),fr=pow(1.-max(dot(n,e),0.),3.);vec3 r=reflect(-e,n);vec3 env=mix(hor,top,clamp(r.y*.8+.3,0.,1.));vec3 c=vec3(.10,.10,.11)+env*(.3+.6*fr)+d*.35;if(f>.99){vec2 p=(uv-.5)*vec2(.4604,1.);float s=rr(p,vec2(.2302-.0115,.5-.0115),.066),a=fwidth(s);vec2 t=vec2((uv.x-.5)/(1.-.05)+.5,(uv.y-.5)/(1.-.023)+.5);float y=t.y+k;vec3 ta=texture(A,t+vec2(0.,k*.35)).rgb*(1.-.35*k),tb=texture(B,vec2(t.x,y-1.)).rgb;vec3 sc=(k>.001&&y>1.)?tb:ta;float il=rr(p-vec2(0.,-.4655),vec2(.063,.0165),.0165);sc=mix(sc,vec3(.0),smoothstep(a,-a,il));sc+=env*fr*.5+smoothstep(.02,.0,abs(p.x+p.y*.5+.05)-.09)*.018;c=mix(vec3(.018),sc,smoothstep(a,-a,s));}o=vec4(c,1.);}');


function buf(data,loc,size,stride,off,usage){ var b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,data,usage||gl.STATIC_DRAW); if(loc!=null){ gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,size,gl.FLOAT,false,stride||0,off||0); } return b; }
/* dune mesh: dense near the camera, sparse at the horizon */
var GX=small?150:300, GZ=small?220:380, gv=new Float32Array(GX*GZ*2), gi=new Uint32Array((GX-1)*(GZ-1)*6);
for (var z=0,i=0,j=0;z<GZ;z++) for (var x=0;x<GX;x++,i++){ gv[i*2]=x/(GX-1)*2-1; gv[i*2+1]=z/(GZ-1); if(x<GX-1&&z<GZ-1){ gi[j++]=i; gi[j++]=i+1; gi[j++]=i+GX; gi[j++]=i+1; gi[j++]=i+GX+1; gi[j++]=i+GX; } }
var vSand=gl.createVertexArray(); gl.bindVertexArray(vSand); buf(gv,0,2); var bIdx=gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,bIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,gi,gl.STATIC_DRAW);
var vGrain=gl.createVertexArray(), rn=new Float32Array(N*4); for(i=0;i<N*4;i++) rn[i]=rand(); gl.bindVertexArray(vGrain); buf(rn,6,4);
function bindShape(b,l){ gl.bindBuffer(gl.ARRAY_BUFFER,b); [0,1,2].forEach(function(o){ gl.enableVertexAttribArray(l+o); }); gl.vertexAttribPointer(l,3,gl.FLOAT,false,20,0); gl.vertexAttribPointer(l+1,4,gl.UNSIGNED_BYTE,true,20,12); gl.vertexAttribPointer(l+2,3,gl.BYTE,true,20,16); }
/* phone: rounded slab, unit height */
var pv=[], pn=[], W2=.2302, H2=.5, CR=.074, T=.018, out=[];
[[1,1],[-1,1],[-1,-1],[1,-1]].forEach(function(q,k){ for(var i=0;i<=12;i++){ var a=k*Math.PI/2+i/12*Math.PI/2; out.push([q[0]*(W2-CR),q[1]*(H2-CR),Math.cos(a),Math.sin(a)]); } });
function ringp(o,ins){ return [o[0]+o[2]*(CR-ins),o[1]+o[3]*(CR-ins)]; }
out.forEach(function(o,i){ var n=out[(i+1)%out.length], I=.005, a=ringp(o,I), b=ringp(n,I), A=ringp(o,0), B=ringp(n,0), q=.6;
  function tri(p,m){ p.forEach(function(e){pv.push(e[0],e[1],e[2]);}); m.forEach(function(e){pn.push(e[0],e[1],e[2]);}); }
  tri([[0,0,T],[a[0],a[1],T],[b[0],b[1],T]],[[0,0,1],[0,0,1],[0,0,1]]); tri([[0,0,-T],[b[0],b[1],-T],[a[0],a[1],-T]],[[0,0,-1],[0,0,-1],[0,0,-1]]);
  function quad(p0,z0,p1,z1,z){ var m0=[o[2],o[3],z], m1=[n[2],n[3],z]; tri([[p0[0][0],p0[0][1],z0],[p1[0][0],p1[0][1],z1],[p0[1][0],p0[1][1],z0]],[m0,m0,m1]); tri([[p0[1][0],p0[1][1],z0],[p1[0][0],p1[0][1],z1],[p1[1][0],p1[1][1],z1]],[m1,m0,m1]); }
  quad([a,b],T,[A,B],T-I,q); quad([A,B],T-I,[A,B],-T+I,0); quad([A,B],-T+I,[a,b],-T,-q);
});
var vPho=gl.createVertexArray(); gl.bindVertexArray(vPho); buf(new Float32Array(pv),0,3); buf(new Float32Array(pn),1,3);
var vSky=gl.createVertexArray();

var aniso=gl.getExtension('EXT_texture_filter_anisotropic'), tex={};
function texture(key){
  if (!key) return null; if (tex[key]) return tex[key].t;
  var t=gl.createTexture(), e=tex[key]={t:t}; gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([238,236,232]));
  var im=new Image(); im.decoding='async'; im.onload=function(){ gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(aniso) gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8); kick(); };
  im.src=base+'assets/'+SRC[key]+'.webp'; return t;
}

/* ---------- beats: where each scene sits in the scroll ---------- */
var beats=[], solids=[].slice.call(document.querySelectorAll('.solid')), W=0,H=0,dpr=1,quality=1;
function measure(){
  W=canvas.clientWidth; H=canvas.clientHeight; dpr=Math.min(devicePixelRatio||1, small?2:1.75)*quality;
  canvas.width=Math.round(W*dpr); canvas.height=Math.round(H*dpr);
  beats=[]; var end=document.documentElement.scrollHeight-innerHeight; document.querySelectorAll('[data-scene]').forEach(function(el){
    var names=el.dataset.scene.split(' '), r=el.getBoundingClientRect(), top=r.top+scrollY, span=Math.max(0,r.height-innerHeight);
    names.forEach(function(n,i){ beats.push({y:Math.min(end,names.length>1?top+span*(i+.5)/names.length:Math.max(0,top+(r.height-innerHeight)/2)), s:resolve(n)}); });
  });
  if (beats.length) beats[0].y=0;
}
function covered(){ return solids.some(function(e){ var r=e.getBoundingClientRect(); return r.top<=0 && r.bottom>=innerHeight; }); }
function locate(y){
  var i=0; while(i<beats.length-1 && y>beats[i+1].y) i++;
  var a=beats[i], b=beats[Math.min(i+1,beats.length-1)], k=a===b?0:clamp((y-a.y)/(b.y-a.y),0,1);
  return i+ease(clamp((k-.2)/.6,0,1));
}

/* ---------- pointer ---------- */
var ptr={x:0,y:0,tx:0,ty:0,on:0,want:0}, rush=0;
function point(e){ ptr.tx=e.clientX/innerWidth*2-1; ptr.ty=1-e.clientY/innerHeight*2; ptr.want=1; }
if (!reduce){
  addEventListener('pointermove',point,{passive:true});
  addEventListener('touchmove',function(e){ point(e.touches[0]); },{passive:true});
  ['touchend','touchcancel'].forEach(function(n){ addEventListener(n,function(){ ptr.want=0; },{passive:true}); });
  document.addEventListener('pointerleave',function(){ ptr.want=0; });
}

/* ---------- frame ---------- */
var clock=0, born=0, cur=-1;
function lerpPhone(a,b,k){ return {p:mixv(a.p,b.p,k), r:mixv(a.r,b.r,k), s:mix(a.s,b.s,k), A:a.scr||b.scr, B:b.scr||a.scr, k:a.scr&&b.scr&&a.scr!==b.scr?k:0}; }
function modelOf(p,t,i){
  var x=p.r[0]+(reduce?0:-ptr.y*.05), y=p.r[1]+(reduce?0:ptr.x*.09), z=p.r[2], cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z), s=p.s, bob=p.bob*(reduce?0:Math.sin(t*.8+i*2)*.16);
  /* Rx * Ry * Rz: tilt back towards the camera last */
  return new Float32Array([ s*(cy*cz), s*(cx*sz+sx*sy*cz), s*(sx*sz-cx*sy*cz),0, s*(-cy*sz), s*(cx*cz-sx*sy*sz), s*(sx*cz+cx*sy*sz),0, s*sy, s*(-sx*cy), s*(cx*cy),0, p.p[0],p.p[1]+bob,p.p[2],1 ]);
}
function draw(t){
  var f=clamp(cur,0,beats.length-1), i=Math.min(Math.floor(f),Math.max(0,beats.length-2)), k=beats.length>1?f-i:0, a=beats[i].s, b=beats[Math.min(i+1,beats.length-1)].s;
  var eye=mixv(a.eye,b.eye,k), at=mixv(a.at,b.at,k), fov=mix(a.fov,b.fov,k), asp=W/H, sh=mixv(a.shift,b.shift,k), sun=norm(mixv(a.sun,b.sun,k));
  if (asp<1) fov=2*Math.atan(Math.tan(fov/2)*Math.min(1.5,Math.pow(1/asp,.62)));
  if (!reduce) eye=[eye[0]+ptr.x*1.1+Math.sin(t*.13)*.35,eye[1]+ptr.y*.5+Math.sin(t*.19)*.15,eye[2]];
  var zf=norm(sub(eye,at)), xf=norm(cross([0,1,0],zf)), yf=cross(zf,xf);
  var view=new Float32Array([xf[0],yf[0],zf[0],0,xf[1],yf[1],zf[1],0,xf[2],yf[2],zf[2],0,-dot(xf,eye),-dot(yf,eye),-dot(zf,eye),1]);
  var vp=mul(persp(fov,asp,1,260,sh[0],sh[1]),view), tf=Math.tan(fov/2), hy=Math.tan(Math.asin(zf[1]))/tf+sh[1], sp=[(asp<1?-.1:-.4)+sh[0]*.4,hy+.2];
  function m(n){ return typeof a[n]==='number'?mix(a[n],b[n],k):mixv(a[n],b[n],k); }
  var top3=m('top'), hor=m('hor'), hi=m('hi'), glow=m('glow'), star=m('star'), amp=m('dune'), trav=reduce?f*9:f*13, grow=reduce?1:clamp((t-born)/2.2,0,1);
  function sky(u){ gl.uniform3fv(u.top,top3); gl.uniform3fv(u.hor,hor); gl.uniform2fv(u.sunp,sp); gl.uniform1f(u.glow,glow); gl.uniform1f(u.hy,hy); gl.uniform1f(u.asp,Math.max(asp,.8)); if(u.star) gl.uniform1f(u.star,star); if(u.time) gl.uniform1f(u.time,t); }
  var ph=[lerpPhone(a.a,b.a,k),lerpPhone(a.b,b.b,k)]; ph[0].bob=ph[1].bob=mix(a.shape==='wind'?0:1,b.shape==='wind'?0:1,k);
  var sink=reduce?0:Math.pow(1-clamp((t-born-.35)/1.9,0,1),3); ph.forEach(function(p,n){ if(sink) p.p=[p.p[0],p.p[1]-sink*(14+n*5),p.p[2]]; });

  gl.viewport(0,0,canvas.width,canvas.height); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
  /* phones */
  gl.useProgram(pPho.p); gl.bindVertexArray(vPho); gl.uniformMatrix4fv(pPho.u.vp,false,vp); gl.uniform3fv(pPho.u.eye,eye); gl.uniform3fv(pPho.u.sun,sun); gl.uniform3fv(pPho.u.hor,hor); gl.uniform3fv(pPho.u.top,top3); gl.uniform1i(pPho.u.A,0); gl.uniform1i(pPho.u.B,1);
  ph.forEach(function(p,n){ if(p.p[1]<-13||!p.A) return; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,texture(p.B)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,texture(p.A)); gl.uniform1f(pPho.u.k,p.k); gl.uniformMatrix4fv(pPho.u.m,false,modelOf(p,t,n)); gl.drawArrays(gl.TRIANGLES,0,pv.length/3); });
  /* sand grains */
  var g=pGrain.u, ang=function(s){ return mul3(rotX(s.tip+(reduce?0:-ptr.y*.06)),rotY(s.spin*t*6.2832+Math.sin(t*.35)*s.sway+(reduce?0:ptr.x*.22)-(s.shape==='oryx'?.32:0))); };
  gl.useProgram(pGrain.p); gl.bindVertexArray(vGrain); bindShape(shape(a.shape),0); bindShape(shape(b.shape),3);
  gl.uniformMatrix4fv(g.vp,false,vp); gl.uniformMatrix3fv(g.rA,false,ang(a)); gl.uniformMatrix3fv(g.rB,false,ang(b)); gl.uniform4f(g.cA,a.c[0],a.c[1],a.c[2],a.size); gl.uniform4f(g.cB,b.c[0],b.c[1],b.c[2],b.size);
  gl.uniform3fv(g.sun,sun); gl.uniform3fv(g.eye,eye); gl.uniform3fv(g.X,xf); gl.uniform3fv(g.Y,yf); gl.uniform3fv(g.hi,hi); gl.uniform2f(g.ptr,ptr.x,ptr.y); gl.uniform1f(g.k,k); gl.uniform1f(g.wA,a.shape==='wind'?1:0); gl.uniform1f(g.wB,b.shape==='wind'?1:0);
  gl.uniform1f(g.time,t); gl.uniform1f(g.on,ptr.on); gl.uniform1f(g.rush,rush); gl.uniform1f(g.asp,asp); gl.uniform1f(g.born,grow); gl.uniform1f(g.amp,amp); gl.uniform1f(g.trav,trav); gl.uniform1f(g.px,canvas.height*(small?.082:.062)/tf);
  gl.drawArrays(gl.POINTS,0,N);
  /* dunes */
  var u=pSand.u; gl.useProgram(pSand.p); gl.bindVertexArray(vSand); gl.uniformMatrix4fv(u.vp,false,vp); gl.uniform3fv(u.eye,eye); gl.uniform3fv(u.sun,sun); gl.uniform3fv(u.lo,m('lo')); gl.uniform3fv(u.hi,hi); gl.uniform3fv(u.shade,m('shade')); gl.uniform2f(u.res,canvas.width,canvas.height);
  gl.uniform1f(u.fog,m('fog')); gl.uniform1f(u.amp,amp); gl.uniform1f(u.trav,trav); gl.uniform4f(u.pa,ph[0].p[0],ph[0].p[1],ph[0].p[2],ph[0].s); gl.uniform4f(u.pb,ph[1].p[0],ph[1].p[1],ph[1].p[2],ph[1].s); sky(u);
  gl.drawElements(gl.TRIANGLES,gi.length,gl.UNSIGNED_INT,0);
  gl.useProgram(pSky.p); sky(pSky.u); gl.bindVertexArray(vSky); gl.drawArrays(gl.TRIANGLES,0,3);
}

/* ---------- loop: only runs while the desert can be seen ---------- */
var raf=0, prev=0, slow=0, frames=0, lazy=false, lastY=scrollY;
function tick(now){
  raf=0; var ms=prev?now-prev:16; prev=now; var dt=Math.min(.05,ms/1000);
  if (document.hidden || covered()) { prev=0; return; }
  var goal=locate(scrollY);
  if (reduce) cur=Math.round(goal);
  else { clock+=dt; if(cur<0) cur=goal; cur+=(goal-cur)*(1-Math.exp(-dt*5.5)); var g=1-Math.exp(-dt*6); ptr.x+=(ptr.tx-ptr.x)*g; ptr.y+=(ptr.ty-ptr.y)*g; ptr.on+=(ptr.want-ptr.on)*g;
    var v=Math.min(1,Math.abs(scrollY-lastY)/innerHeight*9); lastY=scrollY; rush+=(v-rush)*(v>rush?.22:.05); }
  draw(reduce?9:clock);
  if (reduce) return;
  /* step the resolution down on slower devices, and stop idling if that is not enough */
  if (ms<400 && ++frames>30){ slow+=ms; if(frames===75){ var avg=slow/45; frames=0; slow=0; if(avg>24&&quality>.5){ quality*=.78; measure(); } else if(avg>70) lazy=true; } }
  if (!lazy || Math.abs(goal-cur)>.002 || clock-born<3) raf=requestAnimationFrame(tick); else prev=0;
}
function kick(){ if(!raf) raf=requestAnimationFrame(tick); }
var rz; function resized(){ clearTimeout(rz); rz=setTimeout(function(){ measure(); kick(); },120); }
addEventListener('resize',function(){ if(innerWidth!==W || Math.abs(innerHeight-H)>140) resized(); });
addEventListener('load',resized); if(document.fonts) document.fonts.ready.then(resized); if(window.ResizeObserver) new ResizeObserver(resized).observe(document.body);
addEventListener('scroll',kick,{passive:true}); document.addEventListener('visibilitychange',kick);
canvas.addEventListener('webglcontextlost',function(e){ e.preventDefault(); root.classList.remove('gl'); cancelAnimationFrame(raf); raf=1; });

root.classList.add('gl');
measure(); beats.forEach(function(b){ ['a','b'].forEach(function(k){ if(b.s[k]) texture(b.s[k].scr); }); }); tick(performance.now());
/* sculpt the rest one at a time so the first frame is not held up */
var queue=beats.map(function(b){ return b.s.shape; }); setTimeout(function next(){ var n=queue.shift(); if(n){ shape(n); setTimeout(next,220); } }, reduce?0:2400);
window.HXO={jump:function(){ measure(); clock=5; cur=locate(scrollY); draw(clock); }};
})();
