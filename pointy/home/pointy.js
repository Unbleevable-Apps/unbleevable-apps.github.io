// The tour: the phone shows the screen that goes with the step in view.
(function () {
  var steps = document.querySelectorAll('.step'), screens = document.querySelectorAll('.stage img');
  if (!('IntersectionObserver' in window)) return;
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var n = [].indexOf.call(steps, e.target);
      screens.forEach(function (s, i) { s.classList.toggle('on', i === n); });
    });
  }, { rootMargin: '-50% 0px -50% 0px' });
  steps.forEach(function (s) { seen.observe(s); });
})();

// A short silent loop plays by itself. The whole film has sound, so it starts only when asked. Phones get the tall versions.
(function () {
  var box = document.getElementById('film'), watch = document.getElementById('watch'), hold = document.getElementById('hold'), icon = hold.querySelector('path');
  var loops = [].slice.call(box.querySelectorAll('.loop')), films = [].slice.call(box.querySelectorAll('video:not(.loop)')), net = navigator.connection;
  var wanted = !matchMedia('(prefers-reduced-motion: reduce)').matches && !(net && net.saveData), seen = false;
  function shown(v) { return getComputedStyle(v).display !== 'none'; }
  function show() {
    var on = loops.some(function (v) { return !v.paused; });
    icon.setAttribute('d', on ? 'M3 2h3.5v12H3zM9.5 2H13v12H9.5z' : 'M4 2l10 6-10 6z');
    hold.setAttribute('aria-label', on ? 'Pause the moving picture' : 'Play the moving picture');
  }
  function run() {
    loops.forEach(function (v) {
      if (!(wanted && seen && shown(v))) return v.pause();
      var p = v.play(); if (p) p.catch(show);
    });
  }
  function open(on) { box.classList.toggle('on', on); run(); dispatchEvent(new Event('resize')); }
  loops.forEach(function (v) { v.onplay = v.onpause = show; });
  hold.addEventListener('click', function () { wanted = !loops.some(function (v) { return !v.paused; }); run(); });
  watch.addEventListener('click', function () {
    var v = films.filter(shown)[0];
    open(true); v.controls = true; v.currentTime = 0; v.focus({ preventScroll: true });
    var p = v.play(); if (p) p.catch(function () {});
  });
  films.forEach(function (v) {
    v.addEventListener('ended', function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen();
      v.controls = false; open(false); watch.focus({ preventScroll: true });
    });
  });
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; run(); }, { threshold: 0.25 }).observe(box);
  matchMedia('(max-width: 34rem)').addEventListener('change', function () { if (!box.classList.contains('on')) run(); });
})();

// The hero: credits fall and pile up. Each one is a row of circles held at fixed distances. Tap one to use it, or throw it with a mouse.
(function () {
  var hero = document.getElementById('hero'), pile = document.getElementById('pile'), tally = document.getElementById('tally');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var credits = [['$25 dining', 25], ['$100 travel', 100], ['$15 rides', 15], ['Free night', 0], ['$75 shopping', 75], ['$20 streaming', 20],
    ['$300 hotel', 300], ['$10 groceries', 10], ['$200 airline', 200], ['Lounge pass', 0], ['$60 restaurants', 60], ['$35 delivery', 35], ['$50 gas', 50], ['Companion fare', 0]];
  var W, floor, chips = [], held = null, quiet = 0, running = false, visible = true, used = 0, total = 0;

  function measure() { W = hero.clientWidth; floor = pile.offsetTop + pile.offsetHeight; }
  measure();
  if (W > 1700) credits = credits.concat([['$40 hotel', 40], ['$25 rides', 25], ['$120 travel', 120], ['$12 news', 12], ['Free bag', 0], ['$30 pharmacy', 30], ['$80 concerts', 80], ['Guest pass', 0]]);
  credits = credits.slice(0, W < 832 ? 9 : W > 1700 ? 22 : 14);
  credits.forEach(function (c, i) {
    var el = document.createElement('div');
    el.className = 'chip ' + 'abc'[i % 3];
    el.textContent = c[0];
    pile.appendChild(el);
    var h = W < 832 ? 48 : 62, w = Math.ceil(el.offsetWidth + h * 0.95), r = h / 2, n = Math.max(2, Math.round((w - h) / (r * 0.9)) + 1), gap = (w - h) / (n - 1);
    el.style.width = w + 'px'; el.style.height = h + 'px';
    var x = w / 2 + 10 + ((i * 0.618) % 1) * (W - w - 20), y = -h * 1.8 * i - h, a = (((i * 0.37) % 1) - 0.5) * 0.9, pts = [];
    for (var k = 0; k < n; k++) { var d = (k - (n - 1) / 2) * gap; pts.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, px: x + Math.cos(a) * d, py: y + Math.sin(a) * d - 3 }); }
    chips.push({ el: el, w: w, h: h, r: r, gap: gap, p: pts, value: c[1], used: false });
    total += c[1];
  });

  function step() {
    var moved = 0;
    chips.forEach(function (c) {
      c.p.forEach(function (q) {
        var vx = (q.x - q.px) * 0.985, vy = (q.y - q.py) * 0.985;
        q.px = q.x; q.py = q.y; q.x += vx; q.y += vy + 0.32;
      });
    });
    if (held) { held.q.x += (held.x - held.q.x) * 0.3; held.q.y += (held.y - held.q.y) * 0.3; }
    for (var it = 0; it < 7; it++) {
      chips.forEach(function (c, i) {
        var n = c.p.length;
        for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) {
          var p = c.p[a], q = c.p[b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.01, f = (d - c.gap * (b - a)) / d / 2;
          p.x += dx * f; p.y += dy * f; q.x -= dx * f; q.y -= dy * f;
        }
        for (var j = i + 1; j < chips.length; j++) {
          var o = chips[j], min = c.r + o.r;
          c.p.forEach(function (p) { o.p.forEach(function (q) {
            var dx = q.x - p.x, dy = q.y - p.y, s = dx * dx + dy * dy;
            if (s >= min * min || !s) return;
            var d = Math.sqrt(s), f = (min - d) / d / 2 * 0.8;
            p.x -= dx * f; p.y -= dy * f; q.x += dx * f; q.y += dy * f;
          }); });
        }
        c.p.forEach(function (p) {
          if (p.x < c.r) p.x = c.r; else if (p.x > W - c.r) p.x = W - c.r;
          if (p.y > floor - c.r) { p.y = floor - c.r; p.px += (p.x - p.px) * 0.25; }
        });
      });
    }
    chips.forEach(function (c) { c.p.forEach(function (p) { moved = Math.max(moved, Math.abs(p.x - p.px) + Math.abs(p.y - p.py)); }); });
    quiet = moved < 0.45 && !held ? quiet + 1 : 0;
  }
  function draw() {
    chips.forEach(function (c) {
      var a = c.p[0], b = c.p[c.p.length - 1];
      var turn = Math.atan2(b.y - a.y, b.x - a.x);
      if (turn > Math.PI / 2) turn -= Math.PI; else if (turn < -Math.PI / 2) turn += Math.PI; // the words never end upside down
      c.el.style.transform = 'translate(' + ((a.x + b.x - c.w) / 2).toFixed(1) + 'px,' + ((a.y + b.y - c.h) / 2).toFixed(1) + 'px) rotate(' + turn.toFixed(3) + 'rad)';
    });
  }
  var last = 0, owed = 0;
  function frame(now) {
    owed = Math.min(owed + (now - last), 50); last = now;
    while (owed >= 8.3) { step(); owed -= 8.3; }
    draw();
    if (quiet < 90 && visible) requestAnimationFrame(frame); else running = false;
  }
  function wake() { quiet = 0; if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function settle() { for (var i = 0; i < 1500; i++) step(); draw(); }
  function say() {
    tally.textContent = !used ? 'Tap a credit to use it.' : used === total && chips.every(function (c) { return c.used; }) ? 'You used all $' + total + '. Nothing expired.' : 'You used $' + used + ' of $' + total + '.';
  }

  chips.forEach(function (c) {
    var from = null;
    c.el.addEventListener('pointerdown', function (e) {
      from = { x: e.clientX, y: e.clientY };
      if (e.pointerType !== 'mouse' || still) return;
      e.preventDefault();
      var box = hero.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
      var q = c.p.reduce(function (m, p) { return Math.hypot(p.x - x, p.y - y) < Math.hypot(m.x - x, m.y - y) ? p : m; });
      held = { q: q, x: x, y: y }; wake();
    });
    c.el.addEventListener('click', function (e) {
      if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) return;
      c.used = !c.used; used += c.used ? c.value : -c.value;
      c.el.classList.toggle('used', c.used);
      if (!still) { c.p.forEach(function (p, i) { p.py = p.y + 9 + i * 0.6; }); wake(); }
      say();
    });
  });
  addEventListener('pointermove', function (e) {
    if (!held) return;
    var box = hero.getBoundingClientRect();
    held.x = Math.max(20, Math.min(W - 20, e.clientX - box.left)); held.y = Math.min(floor - 20, e.clientY - box.top);
  });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (t) { addEventListener(t, function () { held = null; }); });
  addEventListener('resize', function () { measure(); if (still) settle(); else wake(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible && !still) wake(); }).observe(hero);
  say();
  function start() { measure(); if (still) settle(); else wake(); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
})();
