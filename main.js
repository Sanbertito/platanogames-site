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

/* Support form: sends through Formspree, which emails it to support@platanogames.com. If that fails, it falls back to opening the visitor's mail app. */
(function () {
  var form = document.getElementById('supportForm');
  if (!form) return;
  var TO = 'support@platanogames.com';
  var ENDPOINT = 'https://formspree.io/f/mkjbrnzb';
  var sendBtn = form.querySelector('button[type=submit]');
  var done = document.getElementById('formDone');   // must come before doneH/doneP, which look inside it
  var doneH = done.querySelector('.fdone-h'), doneP = done.querySelector('.fdone-h + p');
  var ES = document.documentElement.lang === 'es';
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
  if (/iPhone/.test(ua)) { var m = ua.match(/OS (\d+)[_.](\d+)/); dev.placeholder = 'iPhone' + (m ? ', iOS ' + m[1] + '.' + m[2] : '') + (ES ? ' (¿cuál modelo?)' : ' (which model?)'); }
  else if (/Android/.test(ua)) { var a = ua.match(/Android ([\d.]+)/); dev.placeholder = 'Android' + (a ? ' ' + a[1] : '') + (ES ? ' (¿cuál teléfono?)' : ' (which phone?)'); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true, first = null;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'))) { setErr('e-email', email, val('email') ? (ES ? 'Ese email no se ve bien.' : 'That email doesn’t look right.') : (ES ? 'Pon tu email pa’ poder contestarte.' : 'Add your email so I can write back.')); ok = false; first = first || email; }
    if (val('message').length < 10) { setErr('e-msg', msg, ES ? 'Cuéntame un poquito más: una o dos oraciones es perfecto.' : 'Tell me a little more: a sentence or two is perfect.'); ok = false; first = first || msg; }
    if (!ok) { first.focus(); return; }
    var game = (form.querySelector('input[name=game]:checked') || {}).value || '';
    var topic = (form.querySelector('input[name=topic]:checked') || {}).value || '';
    var lines = [
      val('message'), '', '—',
      'Game: ' + game, 'Topic: ' + topic,
      'Name: ' + (val('name') || '—'), 'Reply to: ' + val('email'),
      'Phone: ' + (val('device') || '—'), 'App version: ' + (val('version') || '—'), 'Language: ' + (ES ? 'Español' : 'English')
    ];
    last = lines.join('\n');
    var subject = '[' + game + '] ' + topic + ': ' + val('message').replace(/\s+/g, ' ').slice(0, 50);
    function openMail() {
      window.location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(last);
      doneH.textContent = ES ? '¡Gracias! Tu app de correo ya debería estar abierta.' : '¡Gracias! Your mail app should be open now.';
      done.hidden = false; done.focus();
    }
    if (!window.fetch) { openMail(); return; }
    sendBtn.disabled = true; sendBtn.textContent = ES ? 'Enviando…' : 'Sending…';
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        _subject: subject, email: val('email'), name: val('name'), game: game, topic: topic,
        phone: val('device'), app_version: val('version'), message: val('message'), language: ES ? 'Español' : 'English', _gotcha: val('_gotcha')
      })
    }).then(function (r) {
      if (!r.ok) throw new Error('send failed');
      form.reset();
      doneH.textContent = ES ? '¡Gracias! Tu mensaje ya va de camino.' : '¡Gracias! Your message is on its way to me.';
      if (doneP) doneP.hidden = true;
      done.hidden = false; done.focus();
    }).catch(openMail).then(function () {
      sendBtn.disabled = false; sendBtn.textContent = ES ? 'Enviar' : 'Send it';
    });
  });
  document.getElementById('copyMsg').addEventListener('click', function () {
    var b = this;
    if (navigator.clipboard) navigator.clipboard.writeText(last).then(function () { b.textContent = ES ? 'Copiado' : 'Copied'; });
  });
})();

/* Deuce Deuce: the splash cards start in one pile and fan out as the spread scrolls into view.
   Chuchazo: face-down tiles you mix by scrolling, solid against each other, still when you stop. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var spreads = [].slice.call(document.querySelectorAll('[data-spread]:not([data-story-spread])'));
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

  /* Chuchazo, as you scroll down through it:
       1. big tiles, face down, shuffled by your scrolling: solid 2D boxes that push off each other and spin when hit;
       2. they shrink and are dealt into two hands of seven;
       3. a hand is played out, one tile per bit of scroll: the double six down the middle, then off both ends.
     Scrolling back up runs it backwards. The table is 100 units wide and 70 deep. */
  var TW = 15, TH = 7.5, BIG = 0.95, HAND = 0.6, LINE = 0.72;
  function corners(t) {
    var c = Math.cos(t.a), s = Math.sin(t.a), hx = t.hw * t.sc, hy = t.hh * t.sc;
    return [[t.x + c * hx - s * hy, t.y + s * hx + c * hy], [t.x - c * hx - s * hy, t.y - s * hx + c * hy],
            [t.x - c * hx + s * hy, t.y - s * hx - c * hy], [t.x + c * hx + s * hy, t.y + s * hx - c * hy]];
  }
  function axes(t) { var c = Math.cos(t.a), s = Math.sin(t.a); return [[c, s], [-s, c]]; }
  function proj(cs, ax) { var mn = 1e9, mx = -1e9; for (var i = 0; i < 4; i++) { var d = cs[i][0] * ax[0] + cs[i][1] * ax[1]; if (d < mn) mn = d; if (d > mx) mx = d; } return [mn, mx]; }
  function inside(pt, t) { var dx = pt[0] - t.x, dy = pt[1] - t.y, c = Math.cos(t.a), s = Math.sin(t.a); return Math.abs(dx * c + dy * s) <= t.hw * t.sc && Math.abs(-dx * s + dy * c) <= t.hh * t.sc; }
  function near(t) { return t.slot && Math.abs(t.slot.x - t.x) + Math.abs(t.slot.y - t.y) < 9; }
  function collide(A, B) {
    if (near(A) && near(B)) return;                        // settling into place side by side
    var dx = B.x - A.x, dy = B.y - A.y; if (dx * dx + dy * dy > 420) return;
    var ca = corners(A), cb = corners(B), best = 1e9, n = null, ax = axes(A).concat(axes(B));
    for (var i = 0; i < 4; i++) {
      var pa = proj(ca, ax[i]), pb = proj(cb, ax[i]), o = Math.min(pa[1], pb[1]) - Math.max(pa[0], pb[0]);
      if (o <= 0) return;
      if (o < best) { best = o; n = ax[i]; }
    }
    if (n[0] * dx + n[1] * dy < 0) n = [-n[0], -n[1]];
    var pts = [], k; for (k = 0; k < 4; k++) { if (inside(ca[k], B)) pts.push(ca[k]); if (inside(cb[k], A)) pts.push(cb[k]); }
    var px = (A.x + B.x) / 2, py = (A.y + B.y) / 2;
    if (pts.length) { px = 0; py = 0; pts.forEach(function (p) { px += p[0]; py += p[1]; }); px /= pts.length; py /= pts.length; }
    A.x -= n[0] * best / 2; A.y -= n[1] * best / 2; B.x += n[0] * best / 2; B.y += n[1] * best / 2;
    var rax = px - A.x, ray = py - A.y, rbx = px - B.x, rby = py - B.y;
    var vax = A.vx - A.w * ray, vay = A.vy + A.w * rax, vbx = B.vx - B.w * rby, vby = B.vy + B.w * rbx;
    var vn = (vbx - vax) * n[0] + (vby - vay) * n[1]; if (vn > 0) return;
    var ra = rax * n[1] - ray * n[0], rb = rbx * n[1] - rby * n[0], I = 1 / 30;
    var j = -(1 + 0.25) * vn / (2 + ra * ra * I + rb * rb * I);
    A.vx -= j * n[0]; A.vy -= j * n[1]; B.vx += j * n[0]; B.vy += j * n[1];
    A.w -= ra * j * I; B.w += rb * j * I;
  }
  // the hand that gets played: tile index -> its place in the line, in the order it's played, and whose hand it's in
  var DH = TH * LINE / 2, LL = TW * LINE;                 // half the double's width, and a tile's length, in the line
  var PLAY = [{ i: 0, x: 50, a: Math.PI / 2, who: 1 }, { i: 1, x: 50 + DH + LL / 2, a: 0, who: 0 }, { i: 2, x: 50 - DH - LL / 2, a: 0, who: 1 },
              { i: 3, x: 50 + DH + LL * 1.5, a: 0, who: 0 }, { i: 4, x: 50 - DH - LL * 1.5, a: 0, who: 1 }];
  var piles = shuffles.map(function (el) {
    var tiles = [].slice.call(el.children).filter(function (t) { return t.classList.contains('tile'); }).map(function (t) {
      var v = t.classList.contains('v'), a0 = (+t.dataset.t) * Math.PI / 180;
      return { el: t, x: parseFloat(t.style.left), y: parseFloat(t.style.top) * 0.7, a: a0 + (v ? Math.PI / 2 : 0), hw: TW / 2, hh: TH / 2,
               vx: 0, vy: 0, w: 0, sw: +t.dataset.w, sc: BIG, home: null, slot: null, flip: 0, seat: 0,
               face: t.querySelector('.face') || document.createElement('b') };
    });
    tiles.forEach(function (t) { t.el.classList.remove('v'); });
    // seats in the two hands (0 = far side, 1 = near side): the played tiles first, then everyone else in turn
    var seats = [[], []], order = PLAY.map(function (p) { return { t: tiles[p.i], who: p.who }; }), w = 0;
    tiles.forEach(function (t, i) { if (i >= PLAY.length) { order.push({ t: t, who: w }); w = 1 - w; } });
    order.forEach(function (o, n) { seats[o.who].push(o.t); o.t.seat = n; });
    seats.forEach(function (row, who) {
      row.forEach(function (t, k) { t.home = { x: 50 + (k - (row.length - 1) / 2) * 6.4, y: who ? 61 : 9, a: Math.PI / 2, sc: HAND }; });
    });
    var pile = { el: el, visible: false, tiles: tiles, phase: 0, still: false };
    for (var it = 0; it < 150; it++) step(pile, 0, true);    // settle the starting layout so nothing overlaps
    draw(pile);
    return pile;
  });
  function step(p, stir, quiet) {
    var T = p.tiles, i, j;
    T.forEach(function (t) {
      if (stir) {                                            // the swirl: around the middle of the table, each tile a bit differently
        var dx = t.x - 50, dy = t.y - 35, r = Math.sqrt(dx * dx + dy * dy) + 4;
        t.vx += (-dy / r) * stir * (0.8 + 0.4 * t.sw) - dx * 0.002 * Math.abs(stir);
        t.vy += (dx / r) * stir * (0.8 + 0.4 * t.sw) - dy * 0.002 * Math.abs(stir);
        t.w += stir * 0.004 * t.sw;
      }
      if (t.slot) {                                          // headed somewhere: a hand, or the line of play
        var da = t.slot.a - t.a; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (!t.slot.exact) { if (da > Math.PI / 2) da -= Math.PI; if (da < -Math.PI / 2) da += Math.PI; }
        t.vx += (t.slot.x - t.x) * 0.03; t.vy += (t.slot.y - t.y) * 0.03; t.w += da * 0.06;
      }
      var target = t.slot ? t.slot.sc : BIG; t.sc += (target - t.sc) * 0.12;
      if (!quiet) { t.x += t.vx; t.y += t.vy; t.a += t.w; }
      t.vx *= 0.86; t.vy *= 0.86; t.w *= 0.84;
      if (Math.abs(t.vx) < 0.002) t.vx = 0; if (Math.abs(t.vy) < 0.002) t.vy = 0; if (Math.abs(t.w) < 0.0005) t.w = 0;
    });
    for (var pass = 0; pass < 3; pass++) for (i = 0; i < T.length; i++) for (j = i + 1; j < T.length; j++) collide(T[i], T[j]);
    if (!p.phase) T.forEach(function (t) {                   // the table's edge while shuffling
      var ex = (t.x - 50) / 40, ey = (t.y - 35) / 25, d = Math.sqrt(ex * ex + ey * ey);
      if (d > 1) { t.x = 50 + (t.x - 50) / d; t.y = 35 + (t.y - 35) / d; t.vx *= -0.3; t.vy *= -0.3; }
    });
  }
  // dealing and playing are on rails, not physics: each tile's pose is worked out from how far you've scrolled,
  // eased, and the drawn tile glides after it, so the line comes together smoothly however the scroll arrives
  function ease(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * x * (x * (x * 6 - 15) + 10); }
  function near2(a, b, period) { return b + period * Math.round((a - b) / period); }   // b's angle turned to sit nearest a
  function setPhase(p, phase) {
    if (phase === p.phase) return;
    p.phase = phase;
    p.tiles.forEach(function (t) {
      t.vx = t.vy = t.w = 0;
      if (phase) {                                          // remember where each tile lay when the deal began
        t.from = { x: t.x, y: t.y, a: t.a, sc: t.sc };
        t.homeA = near2(t.a, t.home.a, 2 * Math.PI);   // a full turn, not a half: every back in a hand reads upright
        t.slot = t.home; t.flip = 0;
      } else { t.slot = null; t.flip = 0; t.face.style.opacity = 0; }
    });
  }
  function rails(p, q, dt) {
    var k = 1 - Math.exp(-dt * 7);                          // how far the drawn tile closes on its target this frame
    var deal = (q - 0.38) / 0.14, inLine = {};
    PLAY.forEach(function (pl, n) { inLine[pl.i] = { pl: pl, n: n }; });
    var still = true;
    p.tiles.forEach(function (t, i) {
      var d = ease(deal * 1.6 - t.seat * 0.6 / 14);           // dealt one after another
      var tx = t.from.x + (t.home.x - t.from.x) * d, ty = t.from.y + (t.home.y - t.from.y) * d;
      var ta = t.from.a + (t.homeA - t.from.a) * d, ts = t.from.sc + (HAND - t.from.sc) * d, f = 0;
      var L = inLine[i];
      if (L) {
        var raw = (q - 0.5 - L.n * 0.075) / 0.13, e = ease(raw);   // each tile has a long stretch, overlapping the next
        var la = near2(t.homeA, L.pl.a, 2 * Math.PI);
        tx += (L.pl.x - tx) * e; ty += (35 - ty) * e; ta += (la - ta) * e; ts += (LINE - ts) * e;
        ts *= 1 + 0.12 * Math.sin(Math.PI * e);              // lifted a touch on the way over, set down gently
        f = e;
      }
      t.x += (tx - t.x) * k; t.y += (ty - t.y) * k; t.a += (ta - t.a) * k; t.sc += (ts - t.sc) * k; t.flip += (f - t.flip) * k;
      if (Math.abs(tx - t.x) + Math.abs(ty - t.y) + Math.abs(ta - t.a) + Math.abs(ts - t.sc) + Math.abs(f - t.flip) > 0.002) still = false;
    });
    return still;
  }
  function draw(p) {
    p.tiles.forEach(function (t) {
      t.el.style.left = t.x.toFixed(2) + '%'; t.el.style.top = (t.y / 0.7).toFixed(2) + '%';
      var w = 1;
      if (t.flip > 0.001) {                                   // turned over about its long side: narrows to an edge, face comes round
        w = Math.max(0.04, Math.abs(Math.cos(Math.PI * t.flip)));
        t.face.style.opacity = t.flip > 0.5 ? 1 : 0;
      } else if (t.face.style.opacity !== '0') t.face.style.opacity = 0;
      t.el.style.transform = 'translate(-50%,-50%) rotate(' + (t.a * 180 / Math.PI).toFixed(2) + 'deg) scale(' + (t.sc * w).toFixed(3) + ',' + t.sc.toFixed(3) + ')';
    });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { piles.forEach(function (p) { if (p.el === e.target) p.visible = e.isIntersecting; }); }); });
    piles.forEach(function (p) { io.observe(p.el); });
  } else piles.forEach(function (p) { p.visible = true; });

  var lastY = window.scrollY, lastT = 0, lastQ = {};
  function frame(now) {
    updateSpreads();
    var y = window.scrollY, dy = y - lastY, dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60; lastY = y; lastT = now;
    piles.forEach(function (p, n) {
      if (!p.visible) return;
      var r = p.el.getBoundingClientRect(), q = (vh - (r.top + r.height / 2)) / vh;   // 0 as it comes up from the bottom, 1 at the top
      setPhase(p, q < 0.38 ? 0 : 1);
      if (p.phase) {
        if (q !== lastQ[n]) p.still = false; lastQ[n] = q;
        if (p.still) return;
        p.still = rails(p, q, dt); draw(p); return;
      }
      var stir = Math.max(-1.2, Math.min(1.2, dy * 0.045));
      var moving = stir !== 0 || p.tiles.some(function (t) { return t.vx || t.vy || t.w || Math.abs(t.sc - BIG) > 0.001; });
      if (!moving) return;
      step(p, stir); draw(p);
    });
    requestAnimationFrame(frame);
  }
  updateSpreads();
  requestAnimationFrame(frame);
})();

/* Chuchazo: pick your table (accessible tabs, arrow keys move between them). */
(function () {
  document.querySelectorAll('[data-tabs]').forEach(function (box) {
    var tabs = [].slice.call(box.querySelectorAll('[role=tab]'));
    function pick(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(t); });
      t.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
        if (j === null) return; e.preventDefault(); pick(tabs[(j + tabs.length) % tabs.length], true);
      });
    });
  });
})();

/* Phones: the clip loads when it comes near the screen, plays while it's on screen, and the phone tilts as you scroll.
   Deuce Deuce story: the section holds still while you scroll through it; the cards fan out and the lines land one by one. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var vids = [].slice.call(document.querySelectorAll('video[data-src]'));
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (!v.src) { v.src = v.dataset.src; }
          if (reduce) { v.controls = true; return; }
          var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
        } else v.pause();
      });
    }, { rootMargin: '200px 0px' });
    vids.forEach(function (v) { vio.observe(v); });
  } else vids.forEach(function (v) { v.src = v.dataset.src; v.controls = true; });

  var tilts = [].slice.call(document.querySelectorAll('[data-tilt] .phone-body'));
  var story = document.querySelector('[data-story]');
  var sSpread = story && story.querySelector('[data-story-spread]');
  var lines = story ? [].slice.call(story.querySelectorAll('.sl')) : [];
  if (reduce) { lines.forEach(function (l) { l.classList.add('on'); }); return; }
  var ticking = false;
  function update() {
    ticking = false; var vh = window.innerHeight;
    tilts.forEach(function (b) {
      var r = b.getBoundingClientRect(), c = (r.top + r.height / 2 - vh / 2) / vh;   // -0.5 above centre … 0.5 below
      c = Math.max(-1, Math.min(1, c));
      b.style.setProperty('--rx', (c * 14).toFixed(2) + 'deg'); b.style.setProperty('--ry', (c * -8).toFixed(2) + 'deg');
    });
    if (story) {
      var sr = story.getBoundingClientRect(), span = sr.height - vh, q = Math.max(0, Math.min(1, -sr.top / Math.max(1, span)));
      var s = Math.max(0, Math.min(1, (q - 0.05) / 0.6)); s = s * s * (3 - 2 * s);
      if (sSpread) sSpread.style.setProperty('--s', s.toFixed(3));
      var idx = q < 0.08 ? -1 : q < 0.38 ? 0 : q < 0.68 ? 1 : 2;
      lines.forEach(function (l, i) { l.classList.toggle('on', i === idx); });
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update); update();
})();

/* Project Kyklos: sixteen renders of the ring, each a step further round; scrolling steps through them so the
   Greek key travels around the gold. Frames load only once the ring is close to the screen. */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  [].slice.call(document.querySelectorAll('[data-ring]')).forEach(function (box) {
    var img = box.querySelector('img'), n = +box.dataset.n, frames = null, on = false, last = -1;
    function load() {
      if (frames) return; frames = [];
      for (var i = 0; i < n; i++) { var im = new Image(); im.decoding = 'async'; im.src = '/art/kyklos/k' + i + '.webp'; frames.push(im); }
    }
    function turn() {
      if (!on || !frames) return;
      var i = Math.floor(window.scrollY / 14) % n;
      if (i !== last && frames[i].complete) { img.src = frames[i].src; last = i; }
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { on = e.isIntersecting; if (on) { load(); turn(); } }); }, { rootMargin: '300px 0px' }).observe(box);
    } else { on = true; load(); }
    window.addEventListener('scroll', function () { requestAnimationFrame(turn); }, { passive: true });
  });
})();
