/* ==========================================================
   Contact page - send a transmission
   ----------------------------------------------------------
   The message folds into a beam that shoots up to a
   satellite. Where it goes:
   - With FORMSPREE_ID set, it is posted to Formspree, which
     emails it to Krish. Visitors never leave the page.
   - With it empty, the visitor's own mail app opens with the
     message ready to send (the site has no server of its own).
   ========================================================== */
(function(){
  var EMAIL = 'krishcodess@gmail.com';
  var FORMSPREE_ID = 'xjyrbadl';   // the id from your Formspree form, e.g. 'xyzabcd' from https://formspree.io/f/xyzabcd
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var form = document.getElementById('transmitForm');
  if(!form) return;
  var nameIn = form.elements.name, emailIn = form.elements.email, msgIn = form.elements.msg;
  var send = form.querySelector('.tx-send');
  var beam = form.querySelector('.tx-beam');
  var sat = form.querySelector('.tx-sat');
  var status = form.querySelector('.tx-status');
  var busy = false;

  function fail(field, text){
    form.classList.add('invalid');
    field.classList.add('bad');
    status.textContent = text;
    field.focus();
  }

  form.addEventListener('submit', function(e){
    e.preventDefault();
    if(busy) return;
    var name = nameIn.value.trim(), email = emailIn.value.trim(), msg = msgIn.value.trim();
    [emailIn, msgIn].forEach(function(f){ f.classList.remove('bad'); });
    form.classList.remove('invalid');
    if(FORMSPREE_ID && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(emailIn, 'Add your email so Krish can write back.');
    if(!msg) return fail(msgIn, 'Add a few words about what you’re building first.');
    busy = true;
    send.disabled = true;

    // beam from the button up to the satellite
    var fr = form.getBoundingClientRect(), br = send.getBoundingClientRect(), sr = sat.getBoundingClientRect();
    beam.style.left = (br.left + br.width / 2 - fr.left) + 'px';
    beam.style.top = (br.top + br.height / 2 - fr.top) + 'px';
    beam.style.setProperty('--rise', (sr.top + sr.height / 2 - (br.top + br.height / 2)) + 'px');
    form.classList.add('sending');
    status.textContent = 'Transmitting…';
    var flight = new Promise(function(r){ setTimeout(r, reduce ? 0 : 1300); });

    if(FORMSPREE_ID){
      var sent = fetch('https://formspree.io/f/' + FORMSPREE_ID, {
        method:'POST',
        headers:{'Accept':'application/json'},
        body:new FormData(form)
      }).then(function(res){ if(!res.ok) throw new Error('send failed'); });
      Promise.all([sent, flight]).then(function(){
        form.classList.add('received');
        status.textContent = 'Transmission received. Krish will get back to you soon.';
        setTimeout(function(){ form.reset(); reset('Send another'); }, reduce ? 3000 : 4200);
      }, function(){
        flight.then(function(){
          reset('Try again');
          status.innerHTML = 'The signal didn’t get through. Try again, or email <a href="mailto:' + EMAIL + '">' + EMAIL + '</a>.';
        });
      });
    } else {
      var subject = 'Transmission from ' + (name || 'the KrishVerse');
      var href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(msg + (name ? '\n\n- ' + name : ''));
      flight.then(function(){
        form.classList.add('received');
        status.textContent = 'Transmission ready. Your mail app is opening with the message.';
        window.location.href = href;
        setTimeout(function(){
          reset('Send again');
          status.textContent = 'Mail app didn’t open? Email ' + EMAIL + ' directly.';
        }, reduce ? 3000 : 3900);
      });
    }
  });
  function reset(label){
    form.classList.remove('sending', 'received');
    busy = false;
    send.disabled = false;
    send.textContent = label;
  }
  [emailIn, msgIn].forEach(function(f){
    f.addEventListener('input', function(){
      if(f.classList.contains('bad')){ f.classList.remove('bad'); form.classList.remove('invalid'); status.textContent = ''; }
    });
  });
})();
