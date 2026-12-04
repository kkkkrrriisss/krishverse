/* ==========================================================
   Capabilities page - a signal through the pipeline
   ----------------------------------------------------------
   1. As you scroll, a pulse runs down the throughline and
      powers up each phase as it reaches it.
   2. Hover (or focus) a tool chip and it sparks the tools
      it works with in the other phases, with arcs drawn
      between them.
   ========================================================== */
(function(){
  var list = document.getElementById('phaseTrack');
  if(!list) return;
  var rows = Array.prototype.slice.call(list.querySelectorAll('.phase-row'));
  if(!rows.length) return;

  /* ---------- 1. the signal ---------- */
  var fill = document.createElement('span');
  fill.className = 'phase-fill';
  var signal = document.createElement('span');
  signal.className = 'phase-signal';
  [fill, signal].forEach(function(el){ el.setAttribute('aria-hidden', 'true'); list.appendChild(el); });

  var nums = [], x = 0, top = 0, bottom = 0;
  function measure(){
    var box = list.getBoundingClientRect();
    nums = rows.map(function(r){
      var n = r.querySelector('.phase-num').getBoundingClientRect();
      return n.top + n.height / 2 - box.top;
    });
    var first = rows[0].querySelector('.phase-num').getBoundingClientRect();
    x = first.left + first.width / 2 - box.left;
    top = nums[0]; bottom = nums[nums.length - 1];
    fill.style.left = signal.style.left = x + 'px';
    fill.style.top = top + 'px';
    update();
  }
  function update(){
    var box = list.getBoundingClientRect();
    var y = Math.max(top, Math.min(bottom, window.innerHeight * 0.55 - box.top));
    fill.style.height = (y - top) + 'px';
    signal.style.transform = 'translate(-50%, ' + (y - 7) + 'px)';
    signal.classList.toggle('rest', y <= top + 1 || y >= bottom - 1);
    rows.forEach(function(r, i){ r.classList.toggle('powered', y >= nums[i] - 2); });
  }
  var ticking = false;
  window.addEventListener('scroll', function(){
    if(ticking) return;
    ticking = true;
    requestAnimationFrame(function(){ ticking = false; update(); });
  }, {passive:true});
  if('ResizeObserver' in window) new ResizeObserver(measure).observe(list);
  else window.addEventListener('resize', measure);
  measure();

  /* ---------- 2. related tools ---------- */
  var GROUPS = [
    ['GA4', 'Looker Studio', 'GTM', 'Search Console', 'PageSpeed Insights'],                      // measurement
    ['Search Console', 'Competitor Analysis', 'On-Page SEO', 'SEMrush', 'Ahrefs', 'WordPress'],  // search
    ['Google Ads', 'Meta Ads', 'GA4', 'GTM', 'Looker Studio', 'CRO'],                            // paid
    ['Shopify', 'WooCommerce', 'CRO', 'Meta Ads', 'Google Ads'],                                 // commerce
    ['WordPress', 'Shopify', 'WooCommerce', 'React', 'PHP', 'JavaScript', 'WP Engine', 'Cloudflare', 'PageSpeed Insights'],  // build & host
    ['Figma', 'Adobe Suite', 'CRO', 'Market Research'],                                          // design
    ['HubSpot', 'GoHighLevel', 'Zapier', 'n8n', 'Make.com', 'ChatGPT', 'JavaScript'],            // automation
    ['HubSpot', 'GoHighLevel', 'Google Ads', 'Meta Ads'],                                        // leads & CRM
    ['Market Research', 'Competitor Analysis', 'ChatGPT', 'SEMrush', 'Ahrefs']                   // research
  ];
  function related(name){
    var out = {};
    GROUPS.forEach(function(g){ if(g.indexOf(name) >= 0) g.forEach(function(n){ if(n !== name) out[n] = true; }); });
    return out;
  }

  var NS = 'http://www.w3.org/2000/svg';
  var arcs = document.createElementNS(NS, 'svg');
  arcs.setAttribute('class', 'phase-arcs');
  arcs.setAttribute('aria-hidden', 'true');
  list.appendChild(arcs);

  var chips = Array.prototype.slice.call(list.querySelectorAll('.tool-chip'));
  chips.forEach(function(c){
    c.tabIndex = 0;
    c.dataset.row = String(rows.indexOf(c.closest('.phase-row')));
    c.addEventListener('mouseenter', function(){ spark(c); });
    c.addEventListener('focus', function(){ spark(c); });
    c.addEventListener('mouseleave', clear);
    c.addEventListener('blur', clear);
  });

  function centre(el, box){
    var r = el.getBoundingClientRect();
    return {x:r.left + r.width / 2 - box.left, y:r.top + r.height / 2 - box.top, w:r.width};
  }
  function spark(src){
    clear();
    var rel = related(src.textContent.trim());
    var box = list.getBoundingClientRect();
    arcs.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
    var a = centre(src, box);
    src.classList.add('source');
    list.classList.add('sparking');
    var n = 0;
    chips.forEach(function(c){
      if(c === src || c.dataset.row === src.dataset.row || !rel[c.textContent.trim()]) return;
      c.classList.add('related');
      c.style.transitionDelay = (n * 40) + 'ms';
      var b = centre(c, box);
      // bow the arc out to the right of both chips
      var bow = Math.max(a.x + a.w / 2, b.x + b.w / 2) + 40 + Math.abs(b.y - a.y) * 0.12;
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', 'M' + (a.x + a.w / 2) + ' ' + a.y + ' C' + bow + ' ' + a.y + ', ' + bow + ' ' + b.y + ', ' + (b.x + b.w / 2) + ' ' + b.y);
      p.style.animationDelay = (n * 40) + 'ms';
      arcs.appendChild(p);
      n++;
    });
  }
  function clear(){
    list.classList.remove('sparking');
    chips.forEach(function(c){ c.classList.remove('source', 'related'); c.style.transitionDelay = ''; });
    while(arcs.firstChild) arcs.removeChild(arcs.firstChild);
  }
})();
