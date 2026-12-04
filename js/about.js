/* ==========================================================
   About page - the timeline as a flight path
   ----------------------------------------------------------
   A path weaves down through one planet per role, from 2015
   to now. As you scroll, a small ship flies along it, the
   path behind it lights up, and each planet (and its card)
   lights as the ship passes.
   ========================================================== */
(function(){
  var flight = document.getElementById('flightPath');
  if(!flight) return;
  var svg = flight.querySelector('.flight-svg');
  var track = svg.querySelector('.flight-track');
  var done = svg.querySelector('.flight-done');
  var ship = svg.querySelector('.flight-ship');
  var stops = Array.prototype.slice.call(flight.querySelectorAll('.flight-stop'));
  var len = 0, H = 0, planets = [];

  // build the path through the planet centres, bending left and right between them
  function build(){
    var box = flight.getBoundingClientRect();
    var W = box.width; H = box.height;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    planets = stops.map(function(s){
      var r = s.querySelector('.flight-planet').getBoundingClientRect();
      return {x:r.left + r.width / 2 - box.left, y:r.top + r.height / 2 - box.top, el:s};
    });
    if(!planets.length) return;
    var narrow = W < 700, bend = narrow ? 16 : Math.min(140, W * 0.12);
    var d = 'M' + planets[0].x + ' 0 L' + planets[0].x + ' ' + planets[0].y;
    for(var i = 1; i < planets.length; i++){
      var a = planets[i - 1], b = planets[i], dy = b.y - a.y, dir = i % 2 ? 1 : -1;
      d += ' C' + (a.x + bend * dir) + ' ' + (a.y + dy * 0.35) + ', ' + (b.x + bend * dir) + ' ' + (b.y - dy * 0.35) + ', ' + b.x + ' ' + b.y;
    }
    d += ' L' + planets[planets.length - 1].x + ' ' + H;
    track.setAttribute('d', d);
    done.setAttribute('d', d);
    len = track.getTotalLength();
    done.style.strokeDasharray = len;
    update();
  }

  // the length along the path at which it reaches height y (binary search)
  function lengthAt(y){
    var lo = 0, hi = len;
    for(var i = 0; i < 22; i++){
      var mid = (lo + hi) / 2;
      if(track.getPointAtLength(mid).y < y) lo = mid; else hi = mid;
    }
    return lo;
  }

  function update(){
    if(!len) return;
    var box = flight.getBoundingClientRect();
    var y = Math.max(0, Math.min(H, window.innerHeight * 0.55 - box.top));
    var at = lengthAt(y);
    done.style.strokeDashoffset = String(len - at);
    var p = track.getPointAtLength(at), q = track.getPointAtLength(Math.max(0, at - 6));
    var ang = at > 6 ? Math.atan2(p.y - q.y, p.x - q.x) * 180 / Math.PI : 90;
    ship.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
    ship.classList.toggle('docked', y >= H - 1 || y <= 0);
    planets.forEach(function(pl){ pl.el.classList.toggle('lit', y >= pl.y - 2); });
  }

  var ticking = false;
  window.addEventListener('scroll', function(){
    if(ticking) return;
    ticking = true;
    requestAnimationFrame(function(){ ticking = false; update(); });
  }, {passive:true});
  if('ResizeObserver' in window) new ResizeObserver(build).observe(flight);
  else window.addEventListener('resize', build);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(build);
  build();
})();
