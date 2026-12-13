/* Soft fade-in on scroll, and the hero plantains easing back as you scroll past them.
   Everything is visible without JS; this only adds the motion, and none of it runs with reduced motion. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var els = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  }

  var stage = document.querySelector('.hero-stage');
  if (!stage || reduce) return;
  var ticking = false;
  function update() {
    ticking = false;
    var p = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.9)));
    stage.style.transform = 'translateY(' + (p * 60).toFixed(1) + 'px) scale(' + (1 - p * 0.12).toFixed(3) + ')';
    stage.style.opacity = (1 - p * 0.75).toFixed(3);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }, { passive: true });
})();

/* Support form: no server behind this site, so it writes the email for the visitor and opens their mail app. */
(function () {
  var form = document.getElementById('supportForm');
  if (!form) return;
  var TO = 'support@platanogames.com';
  var done = document.getElementById('formDone');
  var last = '';
  function val(n) { var el = form.elements[n]; return el ? (el.value || '').trim() : ''; }
  function setErr(id, field, msg) {
    var box = field.closest('.field'), p = document.getElementById(id);
    p.textContent = msg || ''; box.classList.toggle('bad', !!msg);
    if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid');
  }
  var email = form.elements.email, msg = form.elements.message;
  email.addEventListener('input', function () { setErr('e-email', email, ''); });
  msg.addEventListener('input', function () { setErr('e-msg', msg, ''); });
  // a helpful guess at the phone, only as a placeholder: nothing is sent anywhere until they press Send
  var ua = navigator.userAgent, dev = form.elements.device;
  if (/iPhone/.test(ua)) { var m = ua.match(/OS (\d+)[_.](\d+)/); dev.placeholder = 'iPhone' + (m ? ', iOS ' + m[1] + '.' + m[2] : '') + ' (which model?)'; }
  else if (/Android/.test(ua)) { var a = ua.match(/Android ([\d.]+)/); dev.placeholder = 'Android' + (a ? ' ' + a[1] : '') + ' (which phone?)'; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true, first = null;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'))) { setErr('e-email', email, val('email') ? 'That email doesn’t look right.' : 'Add your email so I can write back.'); ok = false; first = first || email; }
    if (val('message').length < 10) { setErr('e-msg', msg, 'Tell me a little more: a sentence or two is perfect.'); ok = false; first = first || msg; }
    if (!ok) { first.focus(); return; }
    var game = (form.querySelector('input[name=game]:checked') || {}).value || '';
    var topic = (form.querySelector('input[name=topic]:checked') || {}).value || '';
    var lines = [
      val('message'), '', '—',
      'Game: ' + game, 'Topic: ' + topic,
      'Name: ' + (val('name') || '—'), 'Reply to: ' + val('email'),
      'Phone: ' + (val('device') || '—'), 'App version: ' + (val('version') || '—')
    ];
    last = lines.join('\n');
    var subject = '[' + game + '] ' + topic + ': ' + val('message').replace(/\s+/g, ' ').slice(0, 50);
    window.location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(last);
    done.hidden = false; done.focus();
  });
  document.getElementById('copyMsg').addEventListener('click', function () {
    var b = this;
    if (navigator.clipboard) navigator.clipboard.writeText(last).then(function () { b.textContent = 'Copied'; });
  });
})();

/* Deuce Deuce: the splash cards start in one pile and fan out as the spread scrolls into view.
   Chuchazo: face-down tiles wash around the table, a little on their own and faster as you scroll. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var spreads = [].slice.call(document.querySelectorAll('[data-spread]'));
  var shuffles = [].slice.call(document.querySelectorAll('[data-shuffle]'));
  if (reduce || (!spreads.length && !shuffles.length)) return;
  var vh = window.innerHeight;
  window.addEventListener('resize', function () { vh = window.innerHeight; });

  function updateSpreads() {
    spreads.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var t = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.6)));
      el.style.setProperty('--s', (t * t * (3 - 2 * t)).toFixed(3));
    });
  }

  var piles = shuffles.map(function (el) {
    return { el: el, visible: false, tiles: [].slice.call(el.children).map(function (t) {
      return { el: t, R: +t.dataset.r, w: +t.dataset.w, p: +t.dataset.p, th: +t.dataset.t, om: +t.dataset.o };
    }) };
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { piles.forEach(function (p) { if (p.el === e.target) p.visible = e.isIntersecting; }); }); });
    piles.forEach(function (p) { io.observe(p.el); });
  } else piles.forEach(function (p) { p.visible = true; });

  var phase = 0, lastY = window.scrollY, lastT = performance.now(), boost = 0;
  function frame(now) {
    var dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    var y = window.scrollY, dy = Math.abs(y - lastY); lastY = y;
    boost = Math.min(6, boost * 0.9 + dy * 0.02);            // scrolling stirs the pile; it settles back to a slow wash
    phase += dt * (0.35 + boost);
    updateSpreads();
    piles.forEach(function (p) {
      if (!p.visible) return;
      p.tiles.forEach(function (t) {
        var a = t.p + phase * t.w, R = t.R * (0.82 + 0.18 * Math.sin(phase * 0.7 + t.p * 3));
        var x = 50 + R * 40 * Math.cos(a), yy = 50 + R * 33 * Math.sin(a);
        t.el.style.left = x.toFixed(2) + '%'; t.el.style.top = yy.toFixed(2) + '%';
        t.el.style.transform = 'translate(-50%,-50%) rotate(' + (t.th + phase * t.om).toFixed(1) + 'deg)';
        t.el.style.zIndex = Math.round(yy * 10);
      });
    });
    requestAnimationFrame(frame);
  }
  updateSpreads();
  requestAnimationFrame(frame);
})();
