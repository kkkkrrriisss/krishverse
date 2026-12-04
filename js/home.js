/* ==========================================================
   Home page extras
   ----------------------------------------------------------
   1. Orbiting stats: on wide screens the five numbers ride a
      flat orbit round a small KrishVerse planet. Hovering (or
      focusing) one stops the orbit and opens its note. The
      numbers count up the first time they come into view.
      Narrow screens keep the plain vertical list, notes shown.
   2. Launch a campaign: pick a budget and channels, launch,
      and a rocket rides the growth curve the mix produces.
      A toy model: each channel has a speed and a staying
      power, and a few pairs work better together.
   ========================================================== */
(function(){
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function isDark(){ return root.dataset.theme === 'dark'; }
  function cssVar(n){ return getComputedStyle(root).getPropertyValue(n).trim(); }

  /* ======================= 1. orbiting stats ======================= */
  (function(){
    var wrap = document.getElementById('statsOrbit');
    if(!wrap) return;
    var stats = Array.prototype.slice.call(wrap.querySelectorAll('.stat'));
    var core = wrap.querySelector('.stats-core');

    // count up once, when the numbers first come into view
    function countUp(){
      stats.forEach(function(s){
        var el = s.querySelector('.stat-num'), txt = el.textContent, n = parseInt(txt, 10), suffix = txt.replace(/^\d+/, '');
        if(reduce || !n) return;
        var t0 = performance.now(), DUR = 1400;
        (function tick(now){
          var k = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - k, 3);
          el.textContent = Math.round(n * e) + suffix;
          if(k < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }
    if('IntersectionObserver' in window){
      var io = new IntersectionObserver(function(es){ if(es[0].isIntersecting){ io.disconnect(); countUp(); } }, {threshold:0.4});
      io.observe(wrap);
    }

    var wide = window.matchMedia('(min-width: 900px)');
    var planet = null;
    if(window.KVPlanet){
      planet = window.KVPlanet(core, {
        tilt:0.4, spin:0.1, band:14, detail:0.5, maxDpr:2,
        storm:[0.37, -0.3, 0.88], stormSize:[0.2, 0.09],
        light:[-0.3, 0.5, 0.8], glow:[5, 14, 30],
        place:function(w, h){ return {cx:w / 2, cy:h / 2, r:Math.min(w, h) * 0.26}; }
      });
    }
    if(!planet) core.remove();

    var angle = 0, paused = false, visible = false, raf = 0, last = 0, lastP = 0;
    stats.forEach(function(s){
      function open(){ paused = true; stats.forEach(function(o){ o.classList.toggle('open', o === s); }); }
      function close(){ paused = false; s.classList.remove('open'); }
      s.addEventListener('mouseenter', open);
      s.addEventListener('mouseleave', close);
      s.addEventListener('focus', open);
      s.addEventListener('blur', close);
    });

    function layout(dt){
      var W = wrap.clientWidth, H = wrap.clientHeight;
      var rx = W * 0.44, ry = H * 0.3, cx = W / 2, cy = H / 2;
      if(!paused && !reduce) angle += dt * 0.07;
      stats.forEach(function(s, i){
        var a = angle + i / stats.length * Math.PI * 2;
        var depth = Math.sin(a);                         // -1 back .. 1 front
        var x = cx + Math.cos(a) * rx, y = cy + depth * ry;
        var sc = 0.78 + 0.22 * (depth + 1) / 2;
        if(s.classList.contains('open')) sc = 1.06;
        s.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
        s.style.zIndex = s.classList.contains('open') ? 30 : String(Math.round(10 + depth * 5));
        s.style.opacity = String(0.55 + 0.45 * (depth + 1) / 2);
      });
    }
    function loop(ts){
      raf = 0;
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
      last = ts;
      layout(dt);
      if(planet && ts - lastP > 33){ lastP = ts; planet.draw(ts); }
      if(visible && wide.matches && !reduce) raf = requestAnimationFrame(loop);
    }
    function setup(){
      wrap.classList.toggle('orbiting', wide.matches);
      if(wide.matches){
        if(planet){ planet.resize(core.clientWidth, core.clientHeight); planet.draw(); }
        layout(0);
        if(!raf && visible && !reduce){ last = 0; raf = requestAnimationFrame(loop); }
      } else {
        stats.forEach(function(s){ s.style.transform = s.style.zIndex = s.style.opacity = ''; });
      }
    }
    if('IntersectionObserver' in window){
      new IntersectionObserver(function(es){ visible = es[0].isIntersecting; setup(); }).observe(wrap);
    } else { visible = true; }
    window.addEventListener('resize', setup);
    document.addEventListener('kv-themechange', function(){ if(planet) planet.draw(); });
    setup();
  })();

  /* ======================= 2. launch a campaign ======================= */
  (function(){
    var form = document.getElementById('launchForm');
    if(!form) return;
    var canvas = document.getElementById('launchCanvas');
    var ctx = canvas.getContext('2d');
    var budget = document.getElementById('launchBudget');
    var budgetOut = document.getElementById('launchBudgetOut');
    var go = form.querySelector('.launch-go');
    var verdict = document.getElementById('launchVerdict');
    var ro = {lift:document.getElementById('roLift'), stay:document.getElementById('roStay'), alt:document.getElementById('roAlt')};
    var boxes = Array.prototype.slice.call(form.querySelectorAll('.launch-channels input'));

    var MAXV = 250, ORBIT = 70;   // chart ceiling, and the altitude that counts as orbit (0-100 scale)

    function picked(){ var o = {}; boxes.forEach(function(b){ o[b.value] = b.checked; }); return o; }
    function money(v){ return '$' + Number(v).toLocaleString('en-US'); }

    /* the toy model: value at month m for a channel mix and budget.
       Ads are fast and stop when the money stops; SEO and content start slow and compound;
       email needs a source of people; automation multiplies whatever else is running. */
    function model(ch, b){
      var spend = 0.5 + Math.log(b / 500) / Math.log(20);   // 0.5 .. 1.5
      var others = ['seo', 'content', 'google', 'meta', 'email'].filter(function(k){ return ch[k]; }).length;
      return function(m){
        var u = m / 12, parts = {fast:0, slow:0};
        var ads = 0;
        if(ch.google) ads += 28 * (1 - Math.exp(-m / 1.2)) * spend;
        if(ch.meta) ads += 24 * (1 - Math.exp(-m / 1.0)) * spend;
        if(ads && ch.email) ads *= 1.2;                       // nurture the people ads bring in
        var seo = ch.seo ? 45 * Math.pow(u, 1.8) * (0.7 + 0.3 * spend) * (ch.content ? 1.35 : 1) : 0;
        var content = ch.content ? 30 * Math.pow(u, 1.5) * (0.7 + 0.3 * spend) : 0;
        var email = ch.email ? 14 * (1 - Math.exp(-m / 3)) * (ads || ch.content ? 1.6 : 1) : 0;
        parts.fast = ads; parts.slow = seo + content + email;
        var total = ads + seo + content + email;
        if(ch.auto){
          if(others >= 2){ var boost = total * (0.12 + 0.04 * others); total += boost; parts.slow += boost; }
          else { var solo = 6 * (1 - Math.exp(-m / 4)); total += solo; parts.slow += solo; }
        }
        return {v:total, fast:parts.fast, slow:parts.slow};
      };
    }
    function describe(ch, f){
      var end = f(12), early = f(2);
      var liftK = end.v ? early.v / end.v : 0;
      var stayK = end.v ? end.slow / end.v : 0;
      var alt = Math.min(100, Math.round(end.v / MAXV * 100 * 1.25));
      var ads = ch.google || ch.meta, organic = ch.seo || ch.content;
      var n = boxes.filter(function(b){ return b.checked; }).length;
      var line;
      if(n === boxes.length) line = 'Full system. Every channel feeding the next: this is the KrishVerse way.';
      else if(ads && !organic && !ch.email) line = 'Fast lift-off, but it all stops when the budget does. Add SEO or email to hold altitude.';
      else if(organic && !ads) line = 'Slow start, then it compounds. Ads could get you off the pad sooner.';
      else if(ads && organic) line = 'Balanced flight: ads for lift, ' + (ch.seo ? 'SEO' : 'content') + ' for staying power.';
      else if(ch.email && !ads && !organic) line = 'Email needs people to write to. Pair it with ads or content.';
      else line = 'A start. Mix a fast channel with a slow one for a steadier climb.';
      if(ch.auto && n > 1 && n < boxes.length) line += ' Automation keeps it running without you.';
      return {
        lift:liftK > 0.45 ? 'Fast' : liftK > 0.2 ? 'Steady' : 'Slow',
        stay:stayK > 0.6 ? 'High' : stayK > 0.3 ? 'Medium' : 'Low',
        alt:alt, line:line, orbit:alt >= ORBIT
      };
    }

    /* ---------- drawing ---------- */
    var W = 0, H = 0, dpr = 1;
    var bgStars = [];
    for(var i = 0; i < 40; i++) bgStars.push([Math.random(), Math.random() * 0.8, Math.random() * 1.2 + 0.3]);
    function size(){
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
    }
    var PAD = {l:34, r:24, t:26, b:30};
    function X(m){ return PAD.l + (W - PAD.l - PAD.r) * m / 12; }
    function Y(v){ return H - PAD.b - (H - PAD.t - PAD.b) * Math.min(1, v / MAXV); }

    function rocket(x, y, ang, flame){
      var ink = isDark() ? '#F4F2FB' : '#14101F';
      ctx.save();
      ctx.translate(x, y); ctx.rotate(ang);
      // flame
      if(flame > 0){
        var fl = 10 + flame * (8 + Math.random() * 6);
        var g = ctx.createLinearGradient(-6, 0, -6 - fl, 0);
        g.addColorStop(0, 'rgba(255,240,255,.95)'); g.addColorStop(0.35, cssVar('--pink')); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(-6, -4); ctx.quadraticCurveTo(-6 - fl, 0, -6, 4); ctx.closePath(); ctx.fill();
      }
      // fins
      ctx.fillStyle = cssVar('--pink');
      ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(-10, -9); ctx.lineTo(-7, -3); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4, 4); ctx.lineTo(-10, 9); ctx.lineTo(-7, 3); ctx.closePath(); ctx.fill();
      // body + nose
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.quadraticCurveTo(6, -6, -7, -5); ctx.lineTo(-7, 5); ctx.quadraticCurveTo(6, 6, 14, 0); ctx.fill();
      // window
      ctx.fillStyle = cssVar('--cyan');
      ctx.beginPath(); ctx.arc(3, 0, 2.2, 0, 6.2832); ctx.fill();
      ctx.restore();
    }

    var flight = null;   // {f, d, t0, dur, trail}
    function drawScene(progress){
      var dark = isDark();
      var line = cssVar('--line-strong'), faint = cssVar('--ink-faint');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // a few stars
      bgStars.forEach(function(s){
        ctx.fillStyle = dark ? 'rgba(255,255,255,' + (0.25 + s[2] * 0.3) + ')' : 'rgba(74,47,224,' + (0.12 + s[2] * 0.12) + ')';
        ctx.beginPath(); ctx.arc(PAD.l + s[0] * (W - PAD.l - PAD.r), PAD.t + s[1] * (H - PAD.t - PAD.b), s[2], 0, 6.2832); ctx.fill();
      });
      // ground + month ticks
      ctx.strokeStyle = line; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(PAD.l, H - PAD.b); ctx.lineTo(W - PAD.r, H - PAD.b); ctx.stroke();
      ctx.fillStyle = faint; ctx.font = '11px InstrumentSans, sans-serif'; ctx.textAlign = 'center';
      [0, 3, 6, 9, 12].forEach(function(m){ ctx.fillText(m ? 'M' + m : 'Launch', X(m), H - PAD.b + 18); });
      // the orbit line
      var oy = Y(ORBIT / 100 * MAXV / 1.25);
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = cssVar('--violet'); ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.moveTo(PAD.l, oy); ctx.lineTo(W - PAD.r, oy); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.fillStyle = cssVar('--violet'); ctx.textAlign = 'left';
      ctx.fillText('Orbit', PAD.l + 4, oy - 7);

      if(!flight){ rocket(X(0), H - PAD.b - 9, -Math.PI / 2, 0); return; }

      // the growth curve so far
      var mEnd = 12 * progress, steps = Math.max(2, Math.round(80 * progress));
      var grad = ctx.createLinearGradient(PAD.l, 0, W - PAD.r, 0);
      grad.addColorStop(0, cssVar('--indigo')); grad.addColorStop(0.6, cssVar('--violet')); grad.addColorStop(1, cssVar('--pink'));
      // soft fill under it
      ctx.beginPath(); ctx.moveTo(X(0), Y(0));
      for(var s = 0; s <= steps; s++){ var m = mEnd * s / steps; ctx.lineTo(X(m), Y(flight.f(m).v)); }
      ctx.lineTo(X(mEnd), Y(0)); ctx.closePath();
      ctx.globalAlpha = dark ? 0.16 : 0.1; ctx.fillStyle = grad; ctx.fill(); ctx.globalAlpha = 1;
      ctx.beginPath();
      for(var s2 = 0; s2 <= steps; s2++){ var m2 = mEnd * s2 / steps, px = X(m2), py = Y(flight.f(m2).v); if(s2) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.strokeStyle = grad; ctx.lineWidth = 2.5; ctx.stroke();

      // exhaust puffs
      flight.trail.forEach(function(p){
        p.life -= 0.02; p.r += 0.25;
        ctx.fillStyle = dark ? 'rgba(200,180,255,' + Math.max(0, p.life * 0.35) + ')' : 'rgba(124,92,240,' + Math.max(0, p.life * 0.2) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      });
      flight.trail = flight.trail.filter(function(p){ return p.life > 0; });

      // the rocket at the head, pointing along the curve
      var hx = X(mEnd), hy = Y(flight.f(mEnd).v);
      var ax = X(Math.max(0, mEnd - 0.15)), ay = Y(flight.f(Math.max(0, mEnd - 0.15)).v);
      var ang = progress > 0.01 ? Math.atan2(hy - ay, hx - ax) : -Math.PI / 2;
      if(progress < 1 && Math.random() < 0.8) flight.trail.push({x:hx - Math.cos(ang) * 10, y:hy - Math.sin(ang) * 10, r:2, life:1});
      // reaching orbit: a ring around the rocket at the end
      if(progress >= 1 && flight.d.orbit){
        var k = Math.min(1, (performance.now() - flight.done) / 900);
        ctx.strokeStyle = cssVar('--cyan'); ctx.globalAlpha = 1 - k; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(hx, hy, 14 + k * 40, (14 + k * 40) * 0.4, -0.2, 0, 6.2832); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      rocket(hx, hy - 9, ang, progress < 1 ? 1 : 0.25);
    }

    function launch(){
      var ch = picked();
      var f = model(ch, +budget.value), d = describe(ch, f);
      flight = {f:f, d:d, t0:performance.now(), dur:reduce ? 0 : 3200, trail:[], done:0};
      ro.lift.textContent = ro.stay.textContent = ro.alt.textContent = '…';
      verdict.textContent = 'Launching…';
      verdict.classList.remove('orbit');
      go.disabled = true;
      (function fly(now){
        var k = flight.dur ? Math.min(1, (now - flight.t0) / flight.dur) : 1;
        var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        if(k >= 1 && !flight.done){ flight.done = now; finish(); }
        drawScene(e);
        if(k < 1 || now - flight.done < 1000) requestAnimationFrame(fly);
      })(flight.t0);
    }
    function finish(){
      var d = flight.d;
      ro.lift.textContent = d.lift;
      ro.stay.textContent = d.stay;
      ro.alt.textContent = d.alt + ' / 100';
      verdict.textContent = (d.orbit ? 'Orbit reached. ' : '') + d.line;
      verdict.classList.toggle('orbit', d.orbit);
      go.disabled = false;
      go.textContent = 'Launch again';
    }

    function sync(){
      budgetOut.textContent = money(budget.value);
      var any = boxes.some(function(b){ return b.checked; });
      if(!flight || flight.done){ go.disabled = !any; }
      if(!flight) go.textContent = any ? 'Launch' : 'Pick a channel';
    }
    budget.addEventListener('input', sync);
    boxes.forEach(function(b){ b.addEventListener('change', sync); });
    form.addEventListener('submit', function(e){ e.preventDefault(); if(!go.disabled) launch(); });

    size(); drawScene(1); sync();
    window.addEventListener('resize', function(){ size(); drawScene(1); });
    document.addEventListener('kv-themechange', function(){ drawScene(1); });
  })();
})();
