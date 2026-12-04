/* ==========================================================
   Site-wide effects
   ----------------------------------------------------------
   1. Comet cursor: the cursor dot drags a fading comet tail,
      and wraps itself in a small orbit ring over anything
      clickable. Fine pointers only.
   2. Warp transitions: clicking an internal link stretches
      the stars into streaks, then the next page arrives out
      of the warp. (A tiny script in each page's <head> sets
      html.kv-warping so the new page starts covered.)
   3. Hidden constellation: type "krish" anywhere (or click
      the KrishVerse logo five times on the Home page) and the
      background stars gather into the letters KV.
   ========================================================== */
(function(){
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function isDark(){ return root.dataset.theme === 'dark'; }
  function cssVar(name){ return getComputedStyle(root).getPropertyValue(name).trim(); }

  /* ======================= 1. comet cursor ======================= */
  (function(){
    if(reduce || !window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    document.body.classList.add('custom-cursor');
    var dot = document.createElement('div');
    dot.id = 'cursorDot';
    document.body.appendChild(dot);
    var tail = document.createElement('canvas');
    tail.className = 'comet-tail';
    tail.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tail);
    var tc = tail.getContext('2d'), dpr = 1, TW = 0, TH = 0;
    function size(){
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      TW = window.innerWidth; TH = window.innerHeight;
      tail.width = TW * dpr; tail.height = TH * dpr;
    }
    size();
    window.addEventListener('resize', size);

    var px = 0, py = 0, tx = 0, ty = 0, started = false, running = false;
    var trail = [];     // recent dot positions {x, y, t}
    var sparks = [];    // little embers shed from the tail
    var HOT = 'a, button, [role="button"], input, textarea, select, label, summary, .tool-chip, .orrery-moon, .orrery-planet, .orrery-sun';

    function frame(now){
      px += (tx - px) * 0.35; py += (ty - py) * 0.35;
      dot.style.transform = 'translate(' + px + 'px,' + py + 'px) translate(-50%,-50%)';
      var last = trail[trail.length - 1];
      if(!last || Math.hypot(px - last.x, py - last.y) > 1.5) trail.push({x:px, y:py, t:now});
      while(trail.length && now - trail[0].t > 380) trail.shift();
      if(trail.length > 2 && Math.random() < 0.35){
        var s = trail[trail.length - 1];
        sparks.push({x:s.x, y:s.y, vx:(Math.random() - 0.5) * 0.6, vy:(Math.random() - 0.5) * 0.6 + 0.2, life:1});
      }

      tc.setTransform(dpr, 0, 0, dpr, 0, 0);
      tc.clearRect(0, 0, TW, TH);
      var dark = isDark();
      var head = dark ? '255,240,255' : cssHex(cssVar('--pink'));
      var body = cssHex(cssVar('--violet'));
      tc.globalCompositeOperation = dark ? 'lighter' : 'source-over';
      tc.lineCap = 'round';
      for(var i = 1; i < trail.length; i++){
        var a = trail[i - 1], b = trail[i];
        var k = i / trail.length;                 // 0 old .. 1 newest
        tc.strokeStyle = 'rgba(' + (k > 0.7 ? head : body) + ',' + (k * (dark ? 0.7 : 0.45)).toFixed(3) + ')';
        tc.lineWidth = 0.5 + k * 5;
        tc.beginPath(); tc.moveTo(a.x, a.y); tc.lineTo(b.x, b.y); tc.stroke();
      }
      for(var j = sparks.length - 1; j >= 0; j--){
        var sp = sparks[j];
        sp.x += sp.vx; sp.y += sp.vy; sp.life -= 0.035;
        if(sp.life <= 0){ sparks.splice(j, 1); continue; }
        tc.fillStyle = 'rgba(' + head + ',' + (sp.life * 0.8).toFixed(3) + ')';
        tc.beginPath(); tc.arc(sp.x, sp.y, 0.6 + sp.life * 1.2, 0, 6.2832); tc.fill();
      }
      tc.globalCompositeOperation = 'source-over';

      var settled = trail.length < 2 && !sparks.length && Math.abs(tx - px) < 0.3 && Math.abs(ty - py) < 0.3;
      if(settled){ running = false; return; }
      requestAnimationFrame(frame);
    }
    function wake(){ if(!running){ running = true; requestAnimationFrame(frame); } }

    window.addEventListener('mousemove', function(e){
      tx = e.clientX; ty = e.clientY;
      if(!started){ px = tx; py = ty; started = true; }
      dot.classList.add('active');
      wake();
    });
    document.addEventListener('mouseover', function(e){
      dot.classList.toggle('orbit', !!(e.target.closest && e.target.closest(HOT)));
    });
    window.addEventListener('mousedown', function(){ dot.classList.add('pressed'); });
    window.addEventListener('mouseup', function(){ dot.classList.remove('pressed'); });
    root.addEventListener('mouseleave', function(){ dot.classList.remove('active'); });
  })();

  // '#4A2FE0' -> '74,47,224'
  function cssHex(h){
    h = h.replace('#', '');
    if(h.length === 3) h = h.replace(/./g, function(c){ return c + c; });
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(',');
  }

  /* ======================= 2. warp transitions ======================= */
  (function(){
    var arriving = root.classList.contains('kv-warping');
    try{ sessionStorage.removeItem('kv-warp'); }catch(e){}
    if(reduce){ root.classList.remove('kv-warping'); return; }

    var cv = null;
    function overlay(){
      cv = document.createElement('canvas');
      cv.className = 'warp-canvas';
      cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv);
      var d = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = window.innerWidth * d; cv.height = window.innerHeight * d;
      var c = cv.getContext('2d');
      c.setTransform(d, 0, 0, d, 0, 0);
      return c;
    }
    function stars(n){
      var s = [];
      for(var i = 0; i < n; i++) s.push({a:Math.random() * 6.2832, r:20 + Math.random() * 600, v:0.6 + Math.random() * 0.8, hue:i % 3});
      return s;
    }
    // draws one frame: streak length grows with speed; `cover` paints the page colour underneath (0..1)
    function paint(c, st, speed, cover){
      var w = window.innerWidth, h = window.innerHeight, cx = w / 2, cy = h / 2;
      var dark = isDark();
      var tints = dark ? ['255,255,255', cssHex(cssVar('--violet')), cssHex(cssVar('--cyan'))]
                       : [cssHex(cssVar('--indigo')), cssHex(cssVar('--violet')), cssHex(cssVar('--pink'))];
      c.clearRect(0, 0, w, h);
      c.globalAlpha = cover;
      c.fillStyle = cssVar('--bg');
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 1;
      c.lineCap = 'round';
      st.forEach(function(s){
        var r0 = s.r, r1 = s.r + speed * s.v * 0.18 * s.r;
        c.strokeStyle = 'rgba(' + tints[s.hue] + ',' + Math.min(1, 0.25 + speed * 0.012).toFixed(3) + ')';
        c.lineWidth = 0.8 + Math.min(2, speed * 0.02);
        c.beginPath();
        c.moveTo(cx + Math.cos(s.a) * r0, cy + Math.sin(s.a) * r0);
        c.lineTo(cx + Math.cos(s.a) * r1, cy + Math.sin(s.a) * r1);
        c.stroke();
      });
    }

    // arriving: start covered with fast streaks, slow down and clear
    if(arriving){
      var c = overlay(), st = stars(160), t0 = performance.now(), DUR = 650;
      root.classList.remove('kv-warping');   // the canvas covers the page from here
      (function inFrame(now){
        var k = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - k, 3);
        st.forEach(function(s){ s.r += (1 - e) * 22 * s.v; });
        paint(c, st, 60 * (1 - e), 1 - e);
        cv.style.opacity = String(1 - Math.max(0, (k - 0.6) / 0.4));
        if(k < 1) requestAnimationFrame(inFrame); else { cv.remove(); cv = null; }
      })(t0);
    }

    // leaving: catch internal link clicks
    document.addEventListener('click', function(e){
      if(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if(!a || a.target === '_blank' || a.hasAttribute('download')) return;
      var url = new URL(a.href, location.href);
      if(url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
      if(url.pathname === location.pathname && url.search === location.search) return;   // same page / anchors
      e.preventDefault();
      warpTo(url.href);
    });

    var leaving = false;
    function warpTo(href){
      if(leaving) return;
      leaving = true;
      try{ sessionStorage.setItem('kv-warp', '1'); }catch(e){}
      var c = overlay(), st = stars(160), t0 = performance.now(), DUR = 420;
      (function outFrame(now){
        var k = Math.min(1, (now - t0) / DUR), e = k * k;
        st.forEach(function(s){ s.r += e * 30 * s.v; });
        paint(c, st, 70 * e, Math.min(1, k * 1.25));
        if(k < 1) requestAnimationFrame(outFrame);
        else location.href = href;
      })(t0);
    }
    // coming back via the back button restores this page from cache with the overlay still up
    window.addEventListener('pageshow', function(e){
      if(e.persisted){ leaving = false; if(cv){ cv.remove(); cv = null; } document.querySelectorAll('.warp-canvas').forEach(function(n){ n.remove(); }); }
    });
  })();

  /* ======================= 3. hidden constellation ======================= */
  (function(){
    if(!window.KVSky) return;
    var active = false, timer = 0;

    // outline points of "KV" drawn big in the middle of the viewport
    function letterPoints(){
      var w = window.innerWidth, h = window.innerHeight;
      var cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      var c = cv.getContext('2d');
      var fs = Math.min(w * 0.34, h * 0.55);
      c.font = '700 ' + fs + 'px Bricolage, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('KV', w / 2, h / 2);
      var img = c.getImageData(0, 0, w, h).data;
      function on(x, y){ return x >= 0 && y >= 0 && x < w && y < h && img[(y * w + x) * 4 + 3] > 128; }
      // trace the letter outlines on a grid; widen the grid until it is ~140 stars
      function outline(step){
        var pts = [];
        for(var y = 0; y < h; y += step){
          for(var x = 0; x < w; x += step){
            if(on(x, y) && (!on(x - step, y) || !on(x + step, y) || !on(x, y - step) || !on(x, y + step))) pts.push([x, y]);
          }
        }
        return pts;
      }
      var step = Math.max(5, Math.round(fs / 40)), pts = outline(step);
      while(pts.length > 150){ step += 2; pts = outline(step); }
      return {pts:pts, link:step * 1.5};
    }

    var toast = null;
    function show(){
      if(active) return;
      active = true;
      var shape = letterPoints();
      window.KVSky.form(shape.pts, shape.link);
      root.classList.add('kv-constellation');
      toast = document.createElement('div');
      toast.className = 'kv-toast';
      toast.setAttribute('role', 'status');
      toast.innerHTML = '<strong>You found the KrishVerse constellation.</strong><span>Click anywhere to send the stars home.</span>';
      document.body.appendChild(toast);
      requestAnimationFrame(function(){ toast.classList.add('in'); });
      clearTimeout(timer);
      timer = setTimeout(hide, 7000);
      setTimeout(function(){ document.addEventListener('click', hide, {once:true, capture:true}); }, 400);
    }
    function hide(e){
      if(!active) return;
      if(e && e.type === 'click'){ e.preventDefault(); e.stopPropagation(); }
      active = false;
      clearTimeout(timer);
      window.KVSky.release();
      root.classList.remove('kv-constellation');
      if(toast){ var t = toast; t.classList.remove('in'); setTimeout(function(){ t.remove(); }, 500); toast = null; }
    }

    // type "krish" anywhere outside a text field
    var typed = '';
    document.addEventListener('keydown', function(e){
      if(e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
      if(e.key === 'Escape'){ hide(); return; }
      if(e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-5);
      if(typed === 'krish'){ typed = ''; show(); }
    });
    // five quick clicks on the logo, on the Home page (elsewhere the logo just goes home)
    var brand = document.querySelector('.nav .brand');
    if(brand && document.body.dataset.page === 'home'){
      var clicks = [];
      brand.addEventListener('click', function(e){
        e.preventDefault();
        window.scrollTo({top:0, behavior:reduce ? 'auto' : 'smooth'});
        var now = Date.now();
        clicks = clicks.filter(function(t){ return now - t < 2500; });
        clicks.push(now);
        if(clicks.length >= 5){ clicks = []; show(); }
      });
    }
  })();
})();
