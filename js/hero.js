/* ==========================================================
   Home hero - the KrishVerse planet inside a network shell
   ----------------------------------------------------------
   The planet is the same WebGL gas giant as the footer
   (window.KVPlanet from js/planet.js). Around it, a 2D canvas
   draws a shell of points on a slightly larger sphere, linked
   to their neighbours, turning slowly in 3D.

   Opening sequence (html.kv-intro, timed with the CSS):
   the network draws itself in, the planet appears, a star
   rises over its rim, the planet passes into eclipse while
   the title arrives, then it relights. Any click, key, wheel
   or scroll skips straight to the end.

   Interaction: drag (or swipe) to spin the shell and planet,
   with inertia; nodes near the pointer light up, lean in and
   link to it; a click sends a pulse ring through the network
   and a burst of signals; hovering the planet lifts its glow.
   ========================================================== */
(function(){
  var scene = document.querySelector('.hero-scene');
  if(!scene) return;
  var hero = scene.closest('.hero');
  var root = document.documentElement;
  var planetCanvas = scene.querySelector('.hero-planet');
  var mesh = scene.querySelector('.hero-mesh');
  var hint = hero.querySelector('.hero-hint');
  var ctx = mesh.getContext('2d');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var PLANET_R = 0.27;   // planet radius as a share of the scene size
  var SHELL_R = 0.36;    // network shell radius
  var TILT = 0.38;       // shell axis tilt towards the viewer
  // opening sequence, seconds from load (matches the .kv-intro delays in style.css)
  var SEQ = {meshFrom:0.2, meshSpread:1.6, shadeIn:[2.5, 3.2], shadeOut:[4.2, 5.4], end:6.4};

  var planet = window.KVPlanet ? window.KVPlanet(planetCanvas, {
    tilt:0.45, spin:0.06, band:16, detail:0.6, maxDpr:2,
    storm:[0.37, -0.3, 0.88], stormSize:[0.16, 0.07],
    light:[-0.25, 0.75, 0.6], glow:[8, 26, 60],
    place:function(w, h){ return {cx:w / 2, cy:h / 2, r:w * PLANET_R}; }
  }) : null;
  if(!planet) planetCanvas.remove();   // no WebGL: the network shell still shows

  /* ---------- build the shell: points spread evenly on a sphere ---------- */
  var N = window.innerWidth < 640 ? 110 : 170;
  var pts = [];
  for(var i = 0; i < N; i++){
    var y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), th = i * 2.39996;
    var k = 1 + (Math.random() - 0.5) * 0.1;   // a little depth so it reads as a shell, not a grid
    pts.push({
      x:Math.cos(th) * r * k, y:y * k, z:Math.sin(th) * r * k,
      sx:0, sy:0, sz:0, hid:false, hue:i % 3,
      born:SEQ.meshFrom + Math.random() * SEQ.meshSpread,   // when it appears in the intro
      glow:0, flash:0                                        // pointer highlight, pulse flash
    });
  }
  var links = [];
  var LINK = 2.15 * Math.sqrt(4 / N);   // ~2 neighbour spacings
  for(var a = 0; a < N; a++){
    for(var b = a + 1; b < N; b++){
      var dx = pts[a].x - pts[b].x, dy = pts[a].y - pts[b].y, dz = pts[a].z - pts[b].z;
      if(dx * dx + dy * dy + dz * dz < LINK * LINK) links.push([a, b, Math.max(pts[a].born, pts[b].born) + 0.15]);
    }
  }
  var signals = [];
  for(var s = 0; s < 14; s++) signals.push({l:(Math.random() * links.length) | 0, t:Math.random(), v:0.25 + Math.random() * 0.35});

  var COLORS = {
    dark:{line:'170,145,255', node:['120,220,255', '190,150,255', '255,140,210'], sig:'255,255,255', ring:'200,170,255'},
    light:{line:'108,77,230', node:['40,160,210', '124,92,240', '225,90,170'], sig:'225,90,170', ring:'124,92,240'}
  };

  /* ---------- state ---------- */
  var W = 0, dpr = 1;
  var t0 = performance.now();
  var intro = !reduced && root.classList.contains('kv-intro');
  var clock = intro ? 0 : SEQ.end;          // intro time, seconds
  var spin = 0.6, drag = 0, vel = 0;        // base spin, drag offset, drag velocity (rad/s)
  var tiltX = 0, tiltY = 0, aimX = 0, aimY = 0, dragTilt = 0;
  var mx = -1e4, my = -1e4, inside = false; // pointer in scene px
  var boost = 0, kick = 0, shade = 0;
  var ripples = [];
  var dragging = false;

  function smooth(e0, e1, x){ var u = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return u * u * (3 - 2 * u); }

  function size(){
    W = scene.clientWidth;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    mesh.width = mesh.height = Math.round(W * dpr);
    if(planet){ planet.resize(W, W); planet.draw(); }
  }

  /* ---------- draw one frame ---------- */
  function draw(dt){
    var dark = root.dataset.theme === 'dark';
    var C = dark ? COLORS.dark : COLORS.light;
    var c = W / 2, R = W * SHELL_R, PR = W * PLANET_R;

    // motion: slow base spin + drag with inertia; pointer tilts it a little
    spin += dt * 0.07;
    if(!dragging){ drag += vel * dt; vel *= Math.exp(-dt * 2.2); dragTilt *= Math.exp(-dt * 1.5); }
    tiltX += (aimX - tiltX) * Math.min(1, dt * 2);
    tiltY += (aimY - tiltY) * Math.min(1, dt * 2);
    var ry = spin + drag + tiltY, rx = TILT + tiltX + dragTilt;
    var cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);

    // eclipse during the intro; the network dims so the title moment stays clean
    shade = smooth(SEQ.shadeIn[0], SEQ.shadeIn[1], clock) * (1 - smooth(SEQ.shadeOut[0], SEQ.shadeOut[1], clock));
    var meshFade = 1 - 0.6 * shade;

    // planet glow: hover lifts it, a pulse kicks it
    var overPlanet = inside && Math.hypot(mx - c, my - c) < PR;
    boost += ((overPlanet ? 0.55 : 0) - boost) * Math.min(1, dt * 4);
    kick *= Math.exp(-dt * 3);

    // pulse rings
    var ringSpeed = W * 0.55;
    for(var q = ripples.length - 1; q >= 0; q--){
      ripples[q].age += dt;
      if(ripples[q].age > 1.8) ripples.splice(q, 1);
    }

    var pull = W * 0.13;   // pointer reach
    for(var i = 0; i < N; i++){
      var p = pts[i];
      var x1 = p.x * cy + p.z * sy, z1 = -p.x * sy + p.z * cy;   // spin about the vertical axis
      var y2 = p.y * cx - z1 * sx, z2 = p.y * sx + z1 * cx;       // then tilt towards the viewer
      var px = c + x1 * R, py = c - y2 * R;
      p.sz = z2;
      p.hid = z2 < 0 && Math.hypot(px - c, py - c) < PR * 1.04;   // behind the planet's disc
      // pointer: front nodes nearby light up and lean towards it
      var g = 0;
      if(inside && z2 > -0.2){
        var d = Math.hypot(px - mx, py - my);
        if(d < pull) g = 1 - d / pull;
      }
      p.glow += (g - p.glow) * Math.min(1, dt * 8);
      px += (mx - px) * p.glow * 0.22; py += (my - py) * p.glow * 0.22;
      // pulse: flash as a ring passes
      for(var rr = 0; rr < ripples.length; rr++){
        var rp = ripples[rr], off = Math.abs(Math.hypot(px - rp.x, py - rp.y) - rp.age * ringSpeed);
        if(off < 26) p.flash = Math.max(p.flash, (1 - off / 26) * (1 - rp.age / 1.8));
      }
      p.flash *= Math.exp(-dt * 3);
      p.sx = px; p.sy = py;
      p.on = smooth(p.born, p.born + 0.5, clock);   // intro: pops in
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);
    ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    ctx.lineWidth = 0.8;

    // links (during the intro each one grows out from its first node)
    for(var l = 0; l < links.length; l++){
      var L = links[l], A = pts[L[0]], B = pts[L[1]];
      if(A.hid || B.hid) continue;
      var grow = smooth(L[2], L[2] + 0.6, clock);
      if(grow <= 0) continue;
      var depth = (A.sz + B.sz) / 2;                         // -1 back .. 1 front
      var lift = Math.max(A.glow + A.flash, B.glow + B.flash);
      var al = ((dark ? 0.08 : 0.06) + (depth + 1) * (dark ? 0.2 : 0.16) + lift * 0.5) * meshFade;
      ctx.strokeStyle = 'rgba(' + C.line + ',' + Math.min(1, al).toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(A.sx, A.sy); ctx.lineTo(A.sx + (B.sx - A.sx) * grow, A.sy + (B.sy - A.sy) * grow); ctx.stroke();
    }
    // nodes
    for(var n = 0; n < N; n++){
      var o = pts[n];
      if(o.hid || o.on <= 0) continue;
      var f = (o.sz + 1) / 2, hi = Math.min(1, o.glow + o.flash);
      ctx.fillStyle = 'rgba(' + C.node[o.hue] + ',' + (Math.min(1, 0.25 + f * 0.7 + hi * 0.5) * o.on * meshFade).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(o.sx, o.sy, (0.8 + f * 1.6 + hi * 2.2) * (0.4 + 0.6 * o.on), 0, 6.2832); ctx.fill();
    }
    // the pointer joins the network: lines to the closest lit nodes
    if(inside && !dragging){
      var near = [];
      for(var m = 0; m < N; m++) if(!pts[m].hid && pts[m].glow > 0.05) near.push(pts[m]);
      near.sort(function(u, v){ return v.glow - u.glow; });
      for(var e = 0; e < Math.min(6, near.length); e++){
        ctx.strokeStyle = 'rgba(' + C.line + ',' + (near[e].glow * 0.7 * meshFade).toFixed(3) + ')';
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(near[e].sx, near[e].sy); ctx.stroke();
      }
    }
    // signals: small bright sparks running along links (pulse bursts run once, faster)
    for(var gi = signals.length - 1; gi >= 0; gi--){
      var sg = signals[gi];
      sg.t += dt * sg.v;
      if(sg.t > 1){
        if(sg.once){ signals.splice(gi, 1); continue; }
        sg.t = 0; sg.l = (Math.random() * links.length) | 0;
      }
      var P = pts[links[sg.l][sg.rev ? 1 : 0]], Q = pts[links[sg.l][sg.rev ? 0 : 1]];
      if(P.hid || Q.hid || clock < links[sg.l][2] + 0.6) continue;
      var gx = P.sx + (Q.sx - P.sx) * sg.t, gy = P.sy + (Q.sy - P.sy) * sg.t;
      var fz = ((P.sz + Q.sz) / 2 + 1) / 2, rad = sg.once ? 8 : 6;
      var grd = ctx.createRadialGradient(gx, gy, 0, gx, gy, rad);
      grd.addColorStop(0, 'rgba(' + C.sig + ',' + ((0.4 + fz * 0.6) * meshFade).toFixed(3) + ')');
      grd.addColorStop(1, 'rgba(' + C.sig + ',0)');
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.arc(gx, gy, rad, 0, 6.2832); ctx.fill();
    }
    // pulse rings
    for(var pr = 0; pr < ripples.length; pr++){
      var rp2 = ripples[pr], fade = 1 - rp2.age / 1.8;
      ctx.strokeStyle = 'rgba(' + C.ring + ',' + (fade * 0.45).toFixed(3) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(rp2.x, rp2.y, rp2.age * ringSpeed, 0, 6.2832); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';

    if(planet){
      planet.set('uRot', -drag * 0.8);   // the planet turns with the shell (its spin runs the other way in the shader)
      planet.set('uShade', shade);
      planet.set('uBoost', boost + kick);
    }
  }

  /* ---------- loop ---------- */
  var visible = true, last = 0, lastPlanet = 0;
  function busy(){ return intro || dragging || Math.abs(vel) > 0.02 || ripples.length || kick > 0.02 || Math.abs(boost) > 0.02 && boost < 0.53; }
  function loop(ts){
    var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
    last = ts;
    if(intro){
      clock = (ts - t0) / 1000;
      if(clock >= SEQ.end) finish();
    }
    if(visible){
      draw(dt);
      // the planet's own motion is slow; 30fps is plenty unless something is moving it
      if(planet && (busy() || ts - lastPlanet > 33)){ lastPlanet = ts; planet.draw(ts); }
    }
    requestAnimationFrame(loop);
  }

  size();
  draw(0);
  if('ResizeObserver' in window) new ResizeObserver(function(){ size(); draw(0); }).observe(scene);
  else window.addEventListener('resize', function(){ size(); draw(0); });
  document.addEventListener('kv-themechange', function(){ draw(0); if(planet) planet.draw(); });
  if(reduced){ if(hint) hint.remove(); return; }   // one still frame

  /* ---------- intro: finish, or skip on the first sign of intent ---------- */
  function finish(){
    if(!intro) return;
    intro = false;
    clock = SEQ.end;
    root.classList.remove('kv-intro');
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function(ev){ window.removeEventListener(ev, finish, true); });
    window.removeEventListener('scroll', finish);
  }
  if(intro){
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function(ev){ window.addEventListener(ev, finish, true); });
    window.addEventListener('scroll', finish, {passive:true});
  }

  /* ---------- pointer ---------- */
  if(hint && window.matchMedia('(pointer: coarse)').matches) hint.innerHTML = 'Swipe to spin <span>&middot;</span> tap to send a pulse';
  function toScene(e){
    var rc = mesh.getBoundingClientRect();
    mx = (e.clientX - rc.left) * W / rc.width;
    my = (e.clientY - rc.top) * W / rc.height;
  }
  function used(){ if(hint) hint.classList.add('is-gone'); }

  var down = null;
  hero.addEventListener('pointerdown', function(e){
    if(e.button !== 0 || e.target.closest('a, button')) return;
    down = {x:e.clientX, y:e.clientY, lx:e.clientX, ly:e.clientY, t:performance.now(), id:e.pointerId};
  });
  hero.addEventListener('pointermove', function(e){
    toScene(e);
    inside = e.pointerType === 'mouse' || !!down;
    var rc = hero.getBoundingClientRect();
    aimY = ((e.clientX - rc.left) / rc.width - 0.5) * 0.5;
    aimX = ((e.clientY - rc.top) / rc.height - 0.5) * 0.3;
    if(!down || e.pointerId !== down.id) return;
    if(!dragging && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6){
      dragging = true;
      hero.classList.add('is-dragging');
      try{ hero.setPointerCapture(e.pointerId); }catch(err){}
      used();
    }
    if(dragging){
      var now = performance.now(), dts = Math.max(0.008, (now - down.t) / 1000);
      var step = (e.clientX - down.lx) * 0.006;
      drag += step;
      vel = vel * 0.5 + (step / dts) * 0.5;
      dragTilt = Math.max(-0.5, Math.min(0.5, dragTilt + (e.clientY - down.ly) * 0.003));
      down.lx = e.clientX; down.ly = e.clientY; down.t = now;
    }
  });
  function release(e){
    if(!down) return;
    if(!dragging && e.type === 'pointerup'){ toScene(e); pulse(mx, my); used(); }
    if(dragging && performance.now() - down.t > 80) vel = 0;   // held still before letting go
    dragging = false; down = null;
    hero.classList.remove('is-dragging');
    if(e.pointerType !== 'mouse') inside = false;
  }
  hero.addEventListener('pointerup', release);
  hero.addEventListener('pointercancel', release);
  hero.addEventListener('pointerleave', function(e){ if(!dragging){ inside = false; aimX = aimY = 0; } });

  // a pulse: a ring runs out from the point, nearby links fire signals, the planet flares
  function pulse(x, y){
    if(intro) return;
    ripples.push({x:x, y:y, age:0});
    kick = Math.min(1.2, kick + 0.8);
    var near = [];
    for(var l = 0; l < links.length; l++){
      var A = pts[links[l][0]], B = pts[links[l][1]];
      if(A.hid || B.hid) continue;
      var da = Math.hypot(A.sx - x, A.sy - y), db = Math.hypot(B.sx - x, B.sy - y);
      near.push({l:l, d:Math.min(da, db), rev:db < da});
    }
    near.sort(function(u, v){ return u.d - v.d; });
    for(var i = 0; i < Math.min(10, near.length); i++){
      signals.push({l:near[i].l, t:0, v:1.4 + Math.random() * 0.8, once:true, rev:near[i].rev});
    }
  }

  /* ---------- scroll: the scene sinks and grows a little as you leave ---------- */
  var ticking = false;
  window.addEventListener('scroll', function(){
    if(ticking) return;
    ticking = true;
    requestAnimationFrame(function(){
      ticking = false;
      var h = hero.offsetHeight, y = Math.min(window.scrollY, h);
      scene.style.translate = '0 ' + (y * 0.3).toFixed(1) + 'px';
      scene.style.scale = (1 + y / h * 0.12).toFixed(4);
    });
  }, {passive:true});

  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){ visible = es[0].isIntersecting; }).observe(scene);
  }
  requestAnimationFrame(loop);
})();
