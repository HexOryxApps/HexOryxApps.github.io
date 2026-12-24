/* Hex Oryx: one landscape, made of hexagons.
   A small dependency-free WebGL2 scene. Every column is one instance; its height and
   colour come from dunes, from drawn reliefs (oryx, letters, charts), or a blend of both.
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

/* ---------- the field ---------- */
var R = small ? .6 : .46, COLS = small ? 76 : 130, ROWS = small ? 108 : 134;
var DX = Math.sqrt(3)*R, DZ = 1.5*R, N = COLS*ROWS, Z0 = -14;
var px = new Float32Array(N), pz = new Float32Array(N), rnd = new Float32Array(N), pos = new Float32Array(N*3);
for (var r=0,i=0;r<ROWS;r++) for (var c=0;c<COLS;c++,i++){
  px[i]=(c-COLS/2+(r&1?.5:0))*DX; pz[i]=(r-ROWS/2)*DZ+Z0;
  var q=Math.sin(c*127.1+r*311.7)*43758.5453; rnd[i]=q-Math.floor(q);
  pos[i*3]=px[i]; pos[i*3+1]=pz[i]; pos[i*3+2]=rnd[i];
}

/* ---------- reliefs, drawn once in 2D and sampled per column ---------- */
var INK='#15120f', BONE='#fbf5ea';
function P(g,pts,close){ g.beginPath(); g.moveTo(pts[0][0],pts[0][1]); for(var i=1;i<pts.length;i++){ var p=pts[i]; p.length===2?g.lineTo(p[0],p[1]):p.length===4?g.quadraticCurveTo(p[0],p[1],p[2],p[3]):g.bezierCurveTo(p[0],p[1],p[2],p[3],p[4],p[5]); } if(close!==false) g.closePath(); }
var DRAW = {
  /* Arabian oryx, seen from the front */
  oryx:function(h,c){
    function both(fn){ [h,c].forEach(function(g,k){ [1,-1].forEach(function(s){ g.save(); g.translate(256,0); g.scale(s,1); fn(g,k); g.restore(); }); }); }
    both(function(g,k){ /* horn */
      P(g,[[16,214],[20,120,64,6],[72,2],[52,110,46,216]]); g.fillStyle=k?INK:'#fff'; g.fill();
    });
    both(function(g,k){ /* ear */
      P(g,[[48,236],[96,196,150,206],[132,246,58,262]]); g.fillStyle=k?BONE:'#777'; g.fill();
      if(k){ P(g,[[72,236],[104,214,132,214],[112,238,72,246]]); g.fillStyle=INK; g.fill(); }
    });
    both(function(g,k){ /* head */
      P(g,[[0,204],[52,204,66,248],[70,300,48,352],[34,398,34,440],[36,486,0,490]]);
      if(k) g.fillStyle=BONE; else { var l=g.createLinearGradient(0,0,74,0); l.addColorStop(0,'#e8e8e8'); l.addColorStop(1,'#8a8a8a'); g.fillStyle=l; } g.fill();
    });
    both(function(g,k){ if(!k) return; g.fillStyle=INK;
      P(g,[[0,214],[30,214,30,240],[24,262,0,286]]); g.fill();                         /* forehead */
      P(g,[[62,250],[48,276,44,296],[38,330,26,360],[40,368,52,344],[68,300,68,262]]); g.fill(); /* eye stripe */
      P(g,[[0,340],[26,352,28,392],[30,420,20,436],[10,444,0,444]]); g.fill();         /* nose */
    });
  },
  /* WordWick: a serif W, and the alphabet scattered like type */
  letters:function(h,c){
    [h,c].forEach(function(g,k){
      g.textAlign='center'; g.textBaseline='middle';
      g.font='700 400px Georgia,"Times New Roman",serif'; g.fillStyle=k?'#f4e3c1':'#fff'; g.fillText('W',256,262);
    });
  },
  aa:function(h,c){
    [h,c].forEach(function(g,k){
      g.textAlign='center'; g.textBaseline='middle';
      g.font='700 330px Georgia,"Times New Roman",serif'; g.fillStyle=k?'#f4e3c1':'#fff'; g.fillText('A',160,250);
      g.font='italic 700 330px Georgia,"Times New Roman",serif'; g.fillStyle=k?'#e0a04c':'#bbb'; g.fillText('z',385,262);
    });
  },
  check:function(h,c){
    [h,c].forEach(function(g,k){ g.lineWidth=84; g.lineJoin='miter'; g.strokeStyle=k?'#9ec48a':'#fff'; P(g,[[84,270],[206,392],[430,120]],false); g.stroke(); });
  },
  /* Coin Nest: the allocation ring */
  ring:function(h,c){
    var seg=[[.43,'#1f7bff','#fff'],[.37,'#16cdd8','#bdbdbd'],[.14,'#f0a51c','#e6e6e6'],[.06,'#2ecf87','#8a8a8a']], a=-Math.PI/2;
    seg.forEach(function(s){ var b=a+s[0]*Math.PI*2; [h,c].forEach(function(g,k){ g.beginPath(); g.arc(256,256,232,a+.035,b-.035); g.arc(256,256,132,b-.05,a+.05,true); g.closePath(); g.fillStyle=k?s[1]:s[2]; g.fill(); }); a=b; });
  },
  bars:function(h,c){
    [.3,.44,.36,.6,.76,1].forEach(function(v,i){ [h,c].forEach(function(g,k){ var y=Math.round(255*(.12+.88*v)); g.fillStyle=k?(i===5?'#f0a51c':i>2?'#16cdd8':'#1f7bff'):'rgb('+y+','+y+','+y+')'; g.fillRect(26+i*78,120,62,280); }); });
  },
  wallets:function(h,c){
    [['#1f7bff','#fff'],['#16cdd8','#a0a0a0'],['#f0a51c','#5e5e5e']].forEach(function(s,i){ [h,c].forEach(function(g,k){ g.fillStyle=k?s[0]:s[1]; g.beginPath(); g.roundRect(56,60+i*136,400,112,26); g.fill(); if(k){ g.fillStyle='#fff'; g.fillRect(90,92+i*136,54,40); } }); });
  },
  /* the mark */
  mark:function(h,c){
    [h,c].forEach(function(g,k){
      g.beginPath(); for(var i=0;i<6;i++){ var a=Math.PI/6+i*Math.PI/3; g.lineTo(256+236*Math.cos(a),256+236*Math.sin(a)); } g.closePath();
      if(k){ var l=g.createLinearGradient(60,20,450,490); l.addColorStop(0,'#ffd27a'); l.addColorStop(.5,'#f5a524'); l.addColorStop(1,'#ff6b3d'); g.fillStyle=l; } else g.fillStyle='#8c8c8c'; g.fill();
      g.fillStyle=k?'#fff6e2':'#fff'; g.fillRect(150,150,52,212); g.fillRect(310,150,52,212); g.fillRect(190,232,140,48);
    });
  }
};
var reliefs = {};
function relief(name, cx, cz, size, high){
  var key=[name,cx,cz,size,high].join(); if (reliefs[key]) return reliefs[key];
  function mk(){ var e=document.createElement('canvas'); e.width=e.height=512; return e.getContext('2d',{willReadFrequently:true}); }
  var h=mk(), k=mk(); DRAW[name](h,k);
  var a=h.getImageData(0,0,512,512).data, b=k.getImageData(0,0,512,512).data, d=new Float32Array(N*5), o=[0,0,-.28,0,.28,0,0,-.28,0,.28];
  for (var i=0;i<N;i++){
    var u=(px[i]-cx)/size+.5, v=(pz[i]-cz)/size+.5; if(u<0||v<0||u>=1||v>=1) continue;
    var m=0,H=0,A=0,B=0,C=0;
    for (var s=0;s<10;s+=2){ var x=clamp((u+o[s]*DX/size)*512|0,0,511), y=clamp((v+o[s+1]*DX/size)*512|0,0,511), j=(y*512+x)*4, w=a[j+3]/255; m+=w; H+=a[j]/255*w; w=b[j+3]/255; A+=b[j]/255*w; B+=b[j+1]/255*w; C+=b[j+2]/255*w; }
    if (m<1.5) continue;
    d[i*5]=1; d[i*5+1]=H/m*high; d[i*5+2]=A/m; d[i*5+3]=B/m; d[i*5+4]=C/m;
  }
  return reliefs[key]=d;
}

/* ---------- scenes ---------- */
var DAY  = {fogd:66,top:'#9fb4c3',hor:'#f1e2d0',lo:'#8a2b10',hi:'#f0793a',sun:[-.62,.42,-.3],lum:1,glow:.55};
var HIGH = {fogd:150,top:'#d9713c',hor:'#e07a42',lo:'#c04a1c',hi:'#ee7836',sun:[-.6,.8,.35],lum:1.16,glow:0};
var WARM = {top:'#1c120a',hor:'#4a2c14',lo:'#1a0f07',hi:'#6b4120',sun:[-.62,.5,.1],lum:1.02,glow:.12};
var BLUE = {top:'#050c24',hor:'#0f2f74',lo:'#050d2b',hi:'#1a3d94',sun:[-.62,.5,.1],lum:1.04,glow:.12};
var NIGHT= {top:'#070912',hor:'#110e1a',lo:'#0c0d18',hi:'#3b2c3c',sun:[-.5,.75,.3],lum:1.55,glow:.1};
var GONE1={p:[13,-16,2],r:[-.1,-.5,.1],s:9}, GONE2={p:[20,-16,-2],r:[-.1,-.4,-.1],s:9};
function S(pal,o){ var s={}; for(var k in pal)s[k]=pal[k]; for(k in o)s[k]=o[k]; return s; }
var F={p:[0,9.6,8.5],r:[-.42,-.34,.05],s:10.6}, F2={p:[0,9.6,8.5],r:[-.42,.3,-.04],s:10.6}, FM={p:[0,9.6,8],r:[-.42,-.24,.03],s:9.6};
function face(pal,o,ry){ var p=function(b,scr){ return {p:b.p,r:[b.r[0],ry,ry*-.14],s:b.s,scr:scr}; };
  var s=S(pal,{eye:[0,20,25],at:[0,2,-2],fov:.72,dune:.16,shift:[.44,0],cz:-5,size:38,high:3.4});
  for (var k in o) s[k]=o[k];
  if (o.ww) { s.a=p(F,o.ww); s.b=S(GONE2,{p:[22,-16,2]}); } if (o.cn) { s.b=p(F,o.cn); s.a=S(GONE1,{p:[-22,-16,2]}); }
  s.m={shift:[0,.46],eye:[0,22,27],size:34,cz:-6,fov:.86}; return s; }
var SC = {
  hero:S(DAY,{eye:[0,15,34],at:[0,7.5,0],fov:.74,dune:1.25,shift:[0,-.44],a:{p:[9.4,11.6,3],r:[-.2,-.36,.1],s:12.4,scr:'ww1'},b:{p:[17.8,10.8,-2],r:[-.18,-.5,-.07],s:12.4,scr:'cn1'},
    m:{eye:[0,15,38],shift:[0,-.3],a:{p:[-3.4,7.4,8],r:[-.18,.2,.09],s:11,scr:'ww1'},b:{p:[4.2,6.6,4],r:[-.16,-.26,-.08],s:11,scr:'cn1'}}}),
  oryx:S(HIGH,{eye:[14,56,14],at:[14,0,-13],fov:.72,dune:.12,shift:[.42,0],relief:'oryx',cx:14,cz:-13,size:43,high:4.4,a:GONE1,b:GONE2,m:{shift:[0,.5],eye:[0,68,12],at:[0,0,-13],cx:0,size:42}}),
  ww1:face(WARM,{relief:'letters',ww:'ww1'},-.36), ww2:face(WARM,{relief:'aa',ww:'ww2'},.3), ww3:face(WARM,{relief:'letters',ww:'ww3'},-.3),
  ww4:face(WARM,{relief:'check',ww:'ww4'},.32), ww5:face(WARM,{relief:'aa',ww:'ww5'},-.28), ww6:face(BLUE,{relief:'letters',ww:'ww6'},.34),
  cn1:face(BLUE,{relief:'ring',cn:'cn1'},.36), cn2:face(BLUE,{relief:'wallets',cn:'cn2'},-.3), cn3:face(BLUE,{relief:'bars',cn:'cn3'},.3),
  cn4:face(BLUE,{relief:'ring',cn:'cn4'},-.34), cn5:face(BLUE,{relief:'bars',cn:'cn5'},.3), cn6:face(BLUE,{relief:'ring',cn:'cn6'},-.3),
  mark:S(NIGHT,{fogd:90,eye:[14,40,24],at:[14,0,-8],fov:.72,dune:.3,shift:[.46,.02],relief:'mark',cx:14,cz:-9,size:32,high:3.6,a:GONE1,b:GONE2,m:{shift:[0,.42],size:30,eye:[0,58,26],at:[0,0,-8],cx:0}})
};
SC.rest=S(NIGHT,{eye:SC.mark.eye,at:SC.mark.at,fov:.72,dune:.55,shift:SC.mark.shift,a:GONE1,b:GONE2,m:{shift:[0,.42],eye:[0,58,26],at:[0,0,-8]}});
var SRC={ww1:'wordwick/01-word-feed',ww2:'wordwick/02-word-details',ww3:'wordwick/03-topics',ww4:'wordwick/04-quiz-question',ww5:'wordwick/05-streak',ww6:'wordwick/06-dark-theme-feed',
 cn1:'coin-nest/app-dashboard',cn2:'coin-nest/app-wallets',cn3:'coin-nest/app-budgets',cn4:'coin-nest/app-month',cn5:'coin-nest/app-reports',cn6:'coin-nest/app-assets'};
function resolve(name){
  var portrait = innerWidth < 860 || innerWidth/innerHeight < 1, s=S(SC[name],{});
  if (portrait && s.m) s=S(s,s.m);
  if (portrait) ['a','b'].forEach(function(k){ if (s[k] && s[k].p===F.p) s[k]=S(s[k],{p:FM.p,s:FM.s}); });
  ['top','hor','lo','hi'].forEach(function(k){ s[k]=hex(s[k]); }); s.sun=norm(s.sun);
  s.map = s.relief ? relief(s.relief,s.cx||0,s.cz,s.size,s.high) : null;
  return s;
}

/* ---------- GL ---------- */
function prog(v,f){ var p=gl.createProgram(); [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(function(s){ var o=gl.createShader(s[0]); gl.shaderSource(o,'#version 300 es\nprecision highp float;\n'+s[1]); gl.compileShader(o); gl.attachShader(p,o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); });
  gl.linkProgram(p); var u={}; for(var i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){ var a=gl.getActiveUniform(p,i); u[a.name]=gl.getUniformLocation(p,a.name); } return {p:p,u:u}; }
var SKY='uniform vec3 top,hor;uniform vec2 sunp;uniform float glow,hy,asp;vec3 sky(vec2 n){float h=clamp((n.y-hy)*.75,0.,1.);vec3 c=mix(hor,top,pow(h,.62));float d=length((n-sunp)*vec2(asp,1.));return c+glow*vec3(1.,.82,.58)*(exp(-d*d*2.6)*.55);}';
var pSky=prog('out vec2 n;void main(){n=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(n,.9999,1.);}','in vec2 n;out vec4 o;'+SKY+'void main(){vec3 c=sky(n);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)/255.;o=vec4(c,1.);}');
var pHex=prog('layout(location=0)in vec3 v;layout(location=1)in vec3 nm;layout(location=2)in vec3 at;layout(location=3)in vec2 dy;layout(location=4)in vec3 col;uniform mat4 vp;uniform vec3 eye;uniform float rad;out vec3 vn,vc,w;out float dep,sh,rim;void main(){float y=mix(-9.,dy.x,v.y);w=vec3(at.x+v.x*rad,y,at.y+v.z*rad);vn=nm;vc=col;dep=dy.x-y;sh=dy.y;rim=length(v.xz);gl_Position=vp*vec4(w,1.);}',
 'in vec3 vn,vc,w;in float dep,sh,rim;out vec4 o;uniform vec3 eye,sun;uniform vec2 res;uniform float lum,fogd;'+SKY+'void main(){float d=max(dot(vn,sun),0.);float up=vn.y;vec3 amb=mix(vc*.34,top,.10)+vc*(.16+.18*up);vec3 c=amb*mix(1.,.8,sh)+vc*vec3(1.08,1.,.9)*d*(1.-sh)*1.02;c*=mix(1.,.42,(1.-up)*smoothstep(0.,2.6,dep));c+=up*smoothstep(.8,.96,rim)*vc*.16*(1.-sh);c*=lum;float f=1.-exp(-pow(length(w-eye)/fogd,3.));vec2 n=gl_FragCoord.xy/res*2.-1.;o=vec4(mix(c,sky(vec2(n.x,max(n.y,hy))),f),1.);}');
var pPho=prog('layout(location=0)in vec3 v;layout(location=1)in vec3 nm;uniform mat4 vp,m;out vec3 vn,w;out vec2 uv;flat out float f;void main(){vec4 p=m*vec4(v,1.);w=p.xyz;vn=mat3(m)*nm;uv=vec2(v.x/.4604+.5,.5-v.y);f=nm.z;gl_Position=vp*p;}',
 'in vec3 vn,w;in vec2 uv;flat in float f;out vec4 o;uniform sampler2D A,B;uniform float k;uniform vec3 eye,sun,hor,top;float rr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}void main(){vec3 n=normalize(vn),e=normalize(eye-w);float d=max(dot(n,sun),0.),fr=pow(1.-max(dot(n,e),0.),3.);vec3 r=reflect(-e,n);vec3 env=mix(hor,top,clamp(r.y*.8+.3,0.,1.));vec3 c=vec3(.10,.10,.11)+env*(.3+.6*fr)+d*.35;if(f>.99){vec2 p=(uv-.5)*vec2(.4604,1.);float s=rr(p,vec2(.2302-.0115,.5-.0115),.066),a=fwidth(s);vec2 t=vec2((uv.x-.5)/(1.-.05)+.5,(uv.y-.5)/(1.-.023)+.5);float y=t.y+k;vec3 ta=texture(A,t+vec2(0.,k*.35)).rgb*(1.-.35*k),tb=texture(B,vec2(t.x,y-1.)).rgb;vec3 sc=(k>.001&&y>1.)?tb:ta;float il=rr(p-vec2(0.,-.4655),vec2(.063,.0165),.0165);sc=mix(sc,vec3(.0),smoothstep(a,-a,il));sc+=env*fr*.5+smoothstep(.02,.0,abs(p.x+p.y*.5+.05)-.09)*.018;c=mix(vec3(.018),sc,smoothstep(a,-a,s));}o=vec4(c,1.);}');

function buf(data,loc,size,stride,off,usage){ var b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,data,usage||gl.STATIC_DRAW); if(loc!=null){ gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,size,gl.FLOAT,false,stride||0,off||0); } return b; }
/* hexagonal column */
var hv=[], hn=[];
for (var s=0;s<6;s++){
  var a0=Math.PI/6+s*Math.PI/3, a1=a0+Math.PI/3, am=a0+Math.PI/6, A=[Math.cos(a0),Math.sin(a0)], B=[Math.cos(a1),Math.sin(a1)], nn=[Math.cos(am),0,Math.sin(am)];
  [[A,1],[B,1],[A,0],[A,0],[B,1],[B,0]].forEach(function(e){ hv.push(e[0][0],e[1],e[0][1]); hn.push(nn[0],nn[1],nn[2]); });
  hv.push(0,1,0, B[0],1,B[1], A[0],1,A[1]); for(var z=0;z<3;z++) hn.push(0,1,0);
}
var vHex=gl.createVertexArray(); gl.bindVertexArray(vHex);
buf(new Float32Array(hv),0,3); buf(new Float32Array(hn),1,3); buf(pos,2,3); gl.vertexAttribDivisor(2,1);
var dyn=new Float32Array(N*5), bDyn=buf(dyn,3,2,20,0,gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4,3,gl.FLOAT,false,20,8); gl.vertexAttribDivisor(3,1); gl.vertexAttribDivisor(4,1);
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
var ptr={x:0,y:0,tx:0,ty:0,on:0,want:0,gx:0,gz:0}, waves=[];
function point(e){ ptr.tx=e.clientX/innerWidth*2-1; ptr.ty=1-e.clientY/innerHeight*2; ptr.want=1; }
if (!reduce){
  addEventListener('pointermove',point,{passive:true});
  addEventListener('touchmove',function(e){ point(e.touches[0]); },{passive:true});
  ['touchend','touchcancel'].forEach(function(n){ addEventListener(n,function(){ ptr.want=0; },{passive:true}); });
  document.addEventListener('pointerleave',function(){ ptr.want=0; });
  addEventListener('pointerdown',function(e){ point(e); ptr.x=ptr.tx; ptr.y=ptr.ty; waves.push({t:clock,fresh:1}); if(waves.length>4) waves.shift(); },{passive:true});
}

/* ---------- frame ---------- */
var clock=0, born=0, cur=-1, hh=new Float32Array(N), cam=null;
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
  if (!reduce){ eye=[eye[0]+ptr.x*.9,eye[1]+ptr.y*.4,eye[2]]; }
  var zf=norm(sub(eye,at)), xf=norm(cross([0,1,0],zf)), yf=cross(zf,xf);
  var view=new Float32Array([xf[0],yf[0],zf[0],0,xf[1],yf[1],zf[1],0,xf[2],yf[2],zf[2],0,-dot(xf,eye),-dot(yf,eye),-dot(zf,eye),1]);
  var pr=persp(fov,asp,1,220,sh[0],sh[1]), vp=mul(pr,view), tf=Math.tan(fov/2);
  /* horizon and sun on screen */
  var hy=clamp(zf[1]>.985?3:Math.tan(Math.asin(zf[1]))/tf+sh[1],-3,3), sp=[-.35+sh[0],hy+.34];
  /* pointer on the ground */
  var rx=(ptr.x-sh[0])*tf*asp, ry=(ptr.y-sh[1])*tf, dir=[xf[0]*rx+yf[0]*ry-zf[0],xf[1]*rx+yf[1]*ry-zf[1],xf[2]*rx+yf[2]*ry-zf[2]], hit=dir[1]<-.02?-(eye[1]-1)/dir[1]:0;
  var on=ptr.on*(hit>0&&hit<90?1:0), gx=eye[0]+dir[0]*hit, gz=eye[2]+dir[2]*hit; ptr.gx=gx; ptr.gz=gz;
  for (var w=waves.length-1;w>=0;w--){ var q=waves[w]; if(q.fresh){ q.fresh=0; q.x=gx; q.z=gz; if(!(hit>0)) { waves.splice(w,1); continue; } } if(t-q.t>2.6) waves.splice(w,1); }

  var lo=mixv(a.lo,b.lo,k), hi=mixv(a.hi,b.hi,k), dune=mix(a.dune,b.dune,k), ma=a.map, mb=b.map, grow=reduce?1:clamp((t-born)/2.4,0,1), nw=waves.length;
  for (var n=0;n<N;n++){
    var x=px[n], z=pz[n], j=n*5, u=rnd[n];
    var s=Math.sin(x*.105+z*.05+1.5*Math.sin(z*.062+t*.045)+t*.035+.9), rg=1-Math.abs(s); 
    var big=Math.sin(x*.052+2.1)*Math.sin(z*.05+1.2+x*.012);
    var h=dune*(5.2*rg*Math.sqrt(rg)+2.6*big-.8+.22*Math.sin(x*.55+z*.34-t*1.1)*(.5+.5*big))+u*.22;
    var tone=clamp((h/(dune+.18)*(.35+.65*dune)+1.6)/7.2,0,1)*.9+u*.1, r0=lo[0]+(hi[0]-lo[0])*tone, g0=lo[1]+(hi[1]-lo[1])*tone, b0=lo[2]+(hi[2]-lo[2])*tone;
    /* relief A sinks while relief B rises, sweeping across the field */
    var sweep=clamp(k*1.7-(x*.012+.35+u*.12),0,1), ka=ma&&ma[j]?1-sweep:0, kb=mb&&mb[j]?sweep:0;
    if (ma===mb&&ma){ ka=ma[j]; kb=0; }
    if (ka>0){ ka=ease(ka); h+=(ma[j+1]+u*.15)*ka; r0+=(ma[j+2]-r0)*ka; g0+=(ma[j+3]-g0)*ka; b0+=(ma[j+4]-b0)*ka; }
    if (kb>0){ kb=ease(kb); h+=(mb[j+1]+u*.15)*kb; r0+=(mb[j+2]-r0)*kb; g0+=(mb[j+3]-g0)*kb; b0+=(mb[j+4]-b0)*kb; }
    if (on>.01){ var mx=x-gx, mz=z-gz, d2=mx*mx+mz*mz; if(d2<90) h+=on*1.7*Math.exp(-d2/11); }
    for (w=0;w<nw;w++){ q=waves[w]; var ex=x-q.x, ez=z-q.z, dd=Math.sqrt(ex*ex+ez*ez), age=t-q.t, e=dd-age*17; if(e>-7&&e<7) h+=1.9*Math.exp(-e*e*.22)*Math.exp(-age*1.5); }
    if (grow<1){ var gd=clamp(grow*2.1-Math.sqrt(x*x+(z+4)*(z+4))*.02-u*.12,0,1); gd=1-Math.pow(1-gd,3); h=h*gd-(1-gd)*3; }
    hh[n]=h; dyn[j]=h; dyn[j+2]=r0; dyn[j+3]=g0; dyn[j+4]=b0;
  }
  /* long soft shadows: walk the height field towards the sun */
  var sl=Math.hypot(sun[0],sun[2]), ux=sun[0]/sl, uz=sun[2]/sl, rise=sun[1]/sl, off=[];
  for (w=1;w<=(small?5:8);w++){ var dist=w*1.15+w*w*.09, dr=Math.round(uz*dist/DZ), dc=Math.round((ux*dist-(dr&1?.5*DX:0))/DX); off.push(dc,dr,dist*rise); }
  var ph=[lerpPhone(a.a||GONE1,b.a||GONE1,k),lerpPhone(a.b||GONE2,b.b||GONE2,k)]; ph[0].bob=mix(a.relief?1:0,b.relief?1:0,k); ph[1].bob=ph[0].bob;
  var sink=reduce?0:Math.pow(1-clamp((t-born-.5)/1.9,0,1),3); ph.forEach(function(p,i){ if(sink) p.p=[p.p[0],p.p[1]-sink*(13+i*5),p.p[2]]; });
  var cast=ph.filter(function(p){ return p.p[1]>-4; });
  var p, rr, cc, dx, dz, along, side, top, bot, hw;
  for (r=0,n=0;r<ROWS;r++) for (c=0;c<COLS;c++,n++){
    h=hh[n]; var dark=0;
    for (w=0;w<off.length;w+=3){ cc=c+off[w]; rr=r+off[w+1]; if(cc<0||rr<0||cc>=COLS||rr>=ROWS) continue; e=(hh[rr*COLS+cc]-h-off[w+2])*.75; if(e>dark) dark=e; }
    for (w=0;w<cast.length;w++){ p=cast[w]; dx=px[n]-p.p[0]; dz=pz[n]-p.p[2]; along=-(dx*ux+dz*uz), side=Math.abs(dx*uz-dz*ux), top=(p.p[1]+p.s*.5-h)/rise, bot=(p.p[1]-p.s*.5-h)/rise, hw=p.s*.23; if(along>bot-.5&&along<top&&side<hw+1.2){ e=clamp((hw+.6-side)*.9,0,1)*clamp((top-along)*.5,0,1)*.85; if(e>dark) dark=e; } }
    dyn[n*5+1]=dark>1?1:dark;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,bDyn); gl.bufferSubData(gl.ARRAY_BUFFER,0,dyn);

  gl.viewport(0,0,canvas.width,canvas.height); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
  var top3=mixv(a.top,b.top,k), hor=mixv(a.hor,b.hor,k), glow=mix(a.glow,b.glow,k);
  function sky(u){ gl.uniform3fv(u.top,top3); gl.uniform3fv(u.hor,hor); gl.uniform2fv(u.sunp,sp); gl.uniform1f(u.glow,glow); gl.uniform1f(u.hy,hy); gl.uniform1f(u.asp,Math.max(asp,.8)); }
  gl.useProgram(pHex.p); gl.uniformMatrix4fv(pHex.u.vp,false,vp); gl.uniform3fv(pHex.u.eye,eye); gl.uniform3fv(pHex.u.sun,sun); gl.uniform1f(pHex.u.rad,R*.965); gl.uniform2f(pHex.u.res,canvas.width,canvas.height);
  gl.uniform1f(pHex.u.lum,mix(a.lum,b.lum,k)); gl.uniform1f(pHex.u.fogd,mix(a.fogd||58,b.fogd||58,k)); sky(pHex.u);
  gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CW); gl.bindVertexArray(vHex); gl.drawArraysInstanced(gl.TRIANGLES,0,54,N); gl.disable(gl.CULL_FACE);
  gl.useProgram(pPho.p); gl.bindVertexArray(vPho); gl.uniformMatrix4fv(pPho.u.vp,false,vp); gl.uniform3fv(pPho.u.eye,eye); gl.uniform3fv(pPho.u.sun,sun); gl.uniform3fv(pPho.u.hor,hor); gl.uniform3fv(pPho.u.top,top3); gl.uniform1i(pPho.u.A,0); gl.uniform1i(pPho.u.B,1);
  ph.forEach(function(p,i){ if(p.p[1]<-11||!p.A) return; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,texture(p.B)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,texture(p.A)); gl.uniform1f(pPho.u.k,p.k); gl.uniformMatrix4fv(pPho.u.m,false,modelOf(p,t,i)); gl.drawArrays(gl.TRIANGLES,0,pv.length/3); });
  gl.useProgram(pSky.p); sky(pSky.u); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(vSky); gl.drawArrays(gl.TRIANGLES,0,3);
}

/* ---------- loop: only runs while the landscape can be seen ---------- */
var raf=0, prev=0, slow=0, frames=0, lazy=false;
function tick(now){
  raf=0; var ms=prev?now-prev:16; prev=now; var dt=Math.min(.05,ms/1000);
  if (document.hidden || covered()) { prev=0; return; }
  var goal=locate(scrollY);
  if (reduce) cur=Math.round(goal);
  else { clock+=dt; if(cur<0) cur=goal; cur+=(goal-cur)*(1-Math.exp(-dt*7)); var g=1-Math.exp(-dt*6); ptr.x+=(ptr.tx-ptr.x)*g; ptr.y+=(ptr.ty-ptr.y)*g; ptr.on+=(ptr.want-ptr.on)*g; }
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
window.HXO={jump:function(){ measure(); clock=5; cur=locate(scrollY); draw(clock); }};
})();
