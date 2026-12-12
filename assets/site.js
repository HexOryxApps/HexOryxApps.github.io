(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};

  $$('.yr').forEach(function(e){e.textContent=new Date().getFullYear()});

  /* intro, once per visit */
  var intro = $('.intro');
  if (intro) {
    var seen = false;
    try { seen = sessionStorage.getItem('hxo-intro') === '1'; sessionStorage.setItem('hxo-intro','1'); } catch(e){}
    if (reduce || seen) { intro.remove(); intro = null; }
    else {
      var close = function(){ if(intro){ intro.classList.add('done'); setTimeout(function(){ intro && intro.remove(); intro=null; },800); } };
      intro.addEventListener('click', close);
      setTimeout(close, 2100);
    }
  }
  var introDelay = intro ? 1900 : 0;

  /* split words for headline animation */
  $$('.sw').forEach(function(el){
    var i = 0;
    (function walk(node){
      Array.prototype.slice.call(node.childNodes).forEach(function(n){
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function(part){
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span'); w.className='wd';
            var inner = document.createElement('i'); inner.textContent = part;
            inner.style.transitionDelay = (i++ * 0.06) + 's';
            w.appendChild(inner); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') { walk(n); }
      });
    })(el);
  });

  /* wordmark letters */
  $$('.wordmark').forEach(function(wm){
    var k = 0;
    $$('.w', wm).forEach(function(w){
      var t = w.textContent; w.textContent = '';
      t.split('').forEach(function(c){
        var s = document.createElement('span'); s.className='ch'; s.textContent=c;
        s.style.transitionDelay = (k++ * 0.07) + 's';
        s.style.animationDelay = (k * 0.12) + 's';
        w.appendChild(s);
      });
    });
  });

  /* reveal on scroll */
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
  },{threshold:.15, rootMargin:'0px 0px -40px 0px'});
  setTimeout(function(){
    $$('.reveal,.sw,.wordmark,.stage,.phone-stack,.rm').forEach(function(el){ io.observe(el); });
  }, introDelay);

  /* stagger children */
  $$('[data-stagger]').forEach(function(p){
    $$('.reveal', p).forEach(function(c,i){ c.style.transitionDelay = (i*0.08)+'s'; });
  });

  /* counters */
  var cio = new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting) return; cio.unobserve(e.target);
      var el = e.target, end = parseFloat(el.dataset.count), suf = el.dataset.suffix || '', dur = 1800, t0 = null;
      if (reduce) { el.textContent = end.toLocaleString('en-US') + suf; return; }
      var step = function(t){
        if(t0===null) t0 = t; var p = Math.min((t-t0)/dur,1), v = Math.round(end * (1-Math.pow(1-p,4)));
        el.textContent = v.toLocaleString('en-US') + suf;
        if(p<1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  },{threshold:.5});
  $$('[data-count]').forEach(function(el){ cio.observe(el); });

  /* nav, progress, timeline, story */
  var nav = $('.nav'), bar = $('.progress'), tl = $('.timeline'), stories = $$('.story');
  function onScroll(){
    var y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    if (nav) nav.classList.toggle('solid', y > 20);
    if (bar) bar.style.transform = 'scaleX(' + (h>0 ? y/h : 0) + ')';
    if (tl) {
      var r = tl.getBoundingClientRect(), p = Math.min(Math.max((innerHeight*0.75 - r.top)/(r.height+innerHeight*0.2),0),1);
      tl.style.setProperty('--p', p);
      var items = $$('.tl', tl);
      items.forEach(function(it,i){ it.classList.toggle('lit', p >= (i/(items.length-1))*0.98 - 0.001 && p>0.02); });
    }
    if (!fine && !reduce) parallax();
    stories.forEach(function(s){
      var r = s.getBoundingClientRect(), n = s._steps.length;
      var p = Math.min(Math.max(-r.top/(r.height - innerHeight),0),0.9999);
      var idx = Math.floor(p * n);
      if (idx !== s._idx) setStep(s, idx);
    });
  }
  /* touch screens: drive the floating phones with scroll instead of the mouse */
  var floats = $$('.stage,.phone-stack');
  function parallax(){
    floats.forEach(function(el){
      var r = el.getBoundingClientRect(), c = (r.top + r.height/2 - innerHeight/2) / innerHeight;
      c = Math.max(-1.2, Math.min(1.2, c));
      el.style.setProperty('--my', (c*1.6).toFixed(3)); el.style.setProperty('--mx', (Math.sin(c*2)*.8).toFixed(3));
    });
  }
  function setStep(s, idx){
    s._idx = idx;
    s._steps.forEach(function(st,i){ st.classList.toggle('on', i===idx); });
    s._imgs.forEach(function(im,i){ im.classList.toggle('on', i===idx); });
    s._dots.forEach(function(d,i){ d.classList.toggle('on', i===idx); });
    var st = s._steps[idx];
    if (st.dataset.bg) s.style.backgroundColor = st.dataset.bg;
    if (st.dataset.fg) s.style.color = st.dataset.fg;
    if (st.dataset.ring) s.style.setProperty('--ring', st.dataset.ring);
  }
  stories.forEach(function(s){
    s._steps = $$('.step', s); s._imgs = $$('.screen img', s); s._dots = [];
    var dots = $('.dots', s);
    if (dots) s._steps.forEach(function(){ var d=document.createElement('i'); dots.appendChild(d); s._dots.push(d); });
    s.style.height = (s._steps.length * 90 + 30) + 'vh';
    setStep(s, 0);
  });
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', onScroll);
  onScroll();

  if (reduce) return;

  /* ---------- splash: hexagon burst on click + app-coloured page transition ---------- */
  var LOGO = '<svg viewBox="0 0 32 32"><defs><linearGradient id="slg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd27a"/><stop offset=".5" stop-color="#f5a524"/><stop offset="1" stop-color="#ff6b3d"/></linearGradient></defs><path d="M16 2l12.12 7v14L16 30 3.88 23V9z" fill="url(#slg)"/><path d="M11 10.5v11M21 10.5v11M11 16h10" stroke="#1a0f00" stroke-width="2.6" stroke-linecap="round"/></svg>';
  var HEXO = '<svg viewBox="0 0 100 100"><polygon points="50,3 91,26.5 91,73.5 50,97 9,73.5 9,26.5" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="3"/></svg>';
  var root = (function(){ var l = $('link[rel=stylesheet][href$="assets/site.css"]'); return l ? l.getAttribute('href').replace('assets/site.css','') : ''; })();
  function target(href){
    if (/wordwick/.test(href)) return {c:'#2a1d10', f:'#f6efe2', h:'#e8b56a', img:root+'assets/wordwick/icon.png', n:'WordWick'};
    if (/pocket-buddy/.test(href)) return {c:'#0a1d5c', f:'#eef3ff', h:'#4fe0c4', img:root+'assets/pocket-buddy/icon.png', n:'Pocket Buddy'};
    return {c:'#06080e', f:'#ffffff', h:'#f5a524', img:null, n:'Hex Oryx'};
  }
  function makeSplash(t){
    var s = document.createElement('div'); s.className = 'splash';
    s.style.setProperty('--sc', t.c); s.style.setProperty('--sf', t.f);
    s.innerHTML = '<div class="rings"><i>'+HEXO+'</i><i>'+HEXO+'</i></div><div class="sp">' + (t.img ? '<img src="'+t.img+'" alt="">' : LOGO) + '<b></b></div>';
    s.querySelector('b').textContent = t.n;
    document.body.appendChild(s); return s;
  }
  function burst(x, y, col){
    var r = document.createElement('div'); r.className='hexring';
    r.style.setProperty('--x', x+'px'); r.style.setProperty('--y', y+'px'); r.style.setProperty('--c', col); r.innerHTML = HEXO;
    document.body.appendChild(r); setTimeout(function(){ r.remove(); }, 700);
    for (var i=0;i<9;i++){
      var b = document.createElement('i'), a = Math.random()*Math.PI*2, d = 40 + Math.random()*70;
      b.className='hexbit'; b.style.setProperty('--c', i%3 ? col : '#ffffff');
      b.style.setProperty('--x0', x+'px'); b.style.setProperty('--y0', y+'px');
      b.style.setProperty('--x1', (x+Math.cos(a)*d)+'px'); b.style.setProperty('--y1', (y+Math.sin(a)*d)+'px');
      b.style.width = b.style.height = (6+Math.random()*9)+'px';
      document.body.appendChild(b); (function(b){ setTimeout(function(){ b.remove(); }, 800); })(b);
    }
  }
  document.addEventListener('click', function(e){
    var el = e.target.closest('a,.btn,summary,.app-card');
    if (!el) return;
    var x = e.clientX, y = e.clientY;
    if (!x && !y) { var rr = el.getBoundingClientRect(); x = rr.left+rr.width/2; y = rr.top+rr.height/2; }
    var href = el.getAttribute && el.getAttribute('href') || '';
    var t = target(href);
    var col = getComputedStyle(document.body).getPropertyValue('--t-accent').trim() || '#f5a524';
    burst(x, y, /wordwick|pocket-buddy/.test(href) ? t.h : col);
    if (el.classList.contains('btn')) {
      var rc = el.getBoundingClientRect(), sz = Math.max(rc.width, rc.height)*2.2, rp = document.createElement('span');
      rp.className='ripple'; rp.style.width = rp.style.height = sz+'px';
      rp.style.left = (x-rc.left-sz/2)+'px'; rp.style.top = (y-rc.top-sz/2)+'px';
      el.appendChild(rp); setTimeout(function(){ rp.remove(); }, 700);
    }
    /* page transition for links to another page of this site */
    if (el.tagName !== 'A' || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    if (!href || href.charAt(0)==='#' || /^(mailto:|https?:)/.test(href) || el.target) return;
    var url = new URL(href, location.href);
    if (url.pathname === location.pathname) return;
    e.preventDefault();
    var s = makeSplash(t);
    s.style.setProperty('--sx', x+'px'); s.style.setProperty('--sy', y+'px');
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ s.classList.add('go'); }); });
    try { sessionStorage.setItem('hxo-splash', JSON.stringify({c:t.c, f:t.f, n:t.n, img:t.img ? url.href.split('/apps/')[0] + '/' + t.img.replace(root,'') : null, t:Date.now()})); sessionStorage.setItem('hxo-intro','1'); } catch(err){}
    setTimeout(function(){ location.href = url.href; }, 820);
  });
  /* arriving after a splash: open the curtain */
  (function(){
    var d = document.documentElement; if (!d.classList.contains('arrive')) return;
    var info = null; try { info = JSON.parse(sessionStorage.getItem('hxo-splash')); sessionStorage.removeItem('hxo-splash'); } catch(e){}
    var t = info || target(location.pathname);
    var s = makeSplash({c:t.c, f:t.f, img:t.img ? target(location.pathname).img : null, n:t.n});
    s.classList.add('cover'); d.classList.remove('arrive');
    setTimeout(function(){ s.classList.remove('cover'); s.classList.add('open'); setTimeout(function(){ s.remove(); }, 900); }, 380);
  })();
  window.addEventListener('pageshow', function(e){ if (e.persisted) $$('.splash').forEach(function(s){ s.remove(); }); });

  /* mouse parallax for device stages */
  if (fine) {
    $$('.stage,.phone-stack').forEach(function(el){
      var host = el.closest('header') || el;
      host.addEventListener('mousemove', function(e){
        var x = (e.clientX/innerWidth - .5)*2, y = (e.clientY/innerHeight - .5)*2;
        el.style.setProperty('--mx', x.toFixed(3)); el.style.setProperty('--my', y.toFixed(3));
      });
    });
    /* tilt cards */
    $$('.tilt').forEach(function(c){
      c.addEventListener('mousemove', function(e){
        var r = c.getBoundingClientRect(), x = (e.clientX-r.left)/r.width, y = (e.clientY-r.top)/r.height;
        c.style.transform = 'perspective(1000px) rotateX(' + ((.5-y)*8).toFixed(2) + 'deg) rotateY(' + ((x-.5)*10).toFixed(2) + 'deg) translateY(-6px)';
        c.style.setProperty('--px', (x*100)+'%'); c.style.setProperty('--py', (y*100)+'%');
      });
      c.addEventListener('mouseleave', function(){ c.style.transform = ''; });
    });
    /* cursor glow */
    var g = $('.cursor-glow');
    if (g) window.addEventListener('mousemove', function(e){ g.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; }, {passive:true});
  }

  if (!fine) {
    $$('.app-card,.value,.feature,.stat,.rm,.other-app,.store-btn,.btn').forEach(function(el){
      el.addEventListener('touchstart', function(){ el.classList.add('tap'); }, {passive:true});
      ['touchend','touchcancel','touchmove'].forEach(function(ev){ el.addEventListener(ev, function(){ el.classList.remove('tap'); }, {passive:true}); });
    });
  }

  /* hero hexagon particle field */
  var cv = $('#field');
  if (cv) {
    var ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio||1, 2), W, H, pts = [], mouse = {x:-999,y:-999}, run = true;
    function size(){
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W*dpr; cv.height = H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
      var n = Math.round(Math.max(fine ? 24 : 38, Math.min(70, W*H/16000))); pts = [];
      for (var i=0;i<n;i++) pts.push({x:Math.random()*W, y:Math.random()*H, vx:(Math.random()-.5)*.35, vy:(Math.random()-.5)*.35, s:3+Math.random()*6, r:Math.random()*Math.PI, vr:(Math.random()-.5)*.01, c:Math.random()<.6 ? '245,165,36' : '90,140,255'});
    }
    function hex(x,y,s,r){
      ctx.beginPath();
      for (var i=0;i<6;i++){ var a = r + i*Math.PI/3; ctx[i?'lineTo':'moveTo'](x+s*Math.cos(a), y+s*Math.sin(a)); }
      ctx.closePath();
    }
    function frame(){
      if (!run) return;
      ctx.clearRect(0,0,W,H);
      for (var i=0;i<pts.length;i++){
        var p = pts[i];
        var dx = mouse.x-p.x, dy = mouse.y-p.y, d = Math.sqrt(dx*dx+dy*dy);
        if (d < 180) { p.x -= dx/d*0.6; p.y -= dy/d*0.6; }
        p.x += p.vx; p.y += p.vy; p.r += p.vr;
        if (p.x<-20) p.x=W+20; if (p.x>W+20) p.x=-20; if (p.y<-20) p.y=H+20; if (p.y>H+20) p.y=-20;
        for (var j=i+1;j<pts.length;j++){
          var q = pts[j], ex = p.x-q.x, ey = p.y-q.y, e = ex*ex+ey*ey;
          if (e < 15000) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.09*(1-e/15000)) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke(); }
        }
        hex(p.x,p.y,p.s,p.r); ctx.strokeStyle = 'rgba(' + p.c + ',.55)'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      requestAnimationFrame(frame);
    }
    size(); window.addEventListener('resize', size);
    cv.parentNode.addEventListener('mousemove', function(e){ var r = cv.getBoundingClientRect(); mouse.x = e.clientX-r.left; mouse.y = e.clientY-r.top; });
    cv.parentNode.addEventListener('mouseleave', function(){ mouse.x = mouse.y = -999; });
    cv.parentNode.addEventListener('touchmove', function(e){ var r = cv.getBoundingClientRect(), t = e.touches[0]; mouse.x = t.clientX-r.left; mouse.y = t.clientY-r.top; }, {passive:true});
    cv.parentNode.addEventListener('touchend', function(){ setTimeout(function(){ mouse.x = mouse.y = -999; }, 600); }, {passive:true});
    new IntersectionObserver(function(es){ var v = es[0].isIntersecting; if (v && !run){ run = true; requestAnimationFrame(frame); } else if (!v) run = false; }).observe(cv);
    requestAnimationFrame(frame);
  }
})();
