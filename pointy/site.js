// The wallet: pull a card out, then tap a credit to mark it used.
(function () {
  var box = document.getElementById('wallet'), left = document.getElementById('left'), cards = [].slice.call(box.querySelectorAll('[data-card]'));
  var now = new Date(), y = now.getFullYear(), m = now.getMonth(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ends = { month: m + 1, quarter: m - m % 3 + 3, half: m < 6 ? 6 : 12, year: 12 };
  function money(n) { return '$' + n; }
  function credits(c) { return [].slice.call(c.querySelectorAll('li button')); }
  function sum(list) { return list.reduce(function (s, b) { return s + (b.getAttribute('aria-pressed') === 'true' ? 0 : +b.dataset.v); }, 0); }
  function place() {
    var slot = 0;
    cards.forEach(function (c) {
      var on = c.classList.contains('open');
      c.style.setProperty('--y', on ? '0rem' : 'calc(var(--h) + 0.9rem + ' + slot + ' * var(--tab))');
      c.style.zIndex = on ? 1 : 2 + slot++;
      c.querySelector('h2 button').setAttribute('aria-expanded', on);
      c.querySelector('ul').inert = !on;
    });
  }
  function count() {
    var all = 0;
    cards.forEach(function (c) { var s = sum(credits(c)); all += s; c.querySelector('h2 span').textContent = s ? money(s) + ' left' : 'All used'; });
    left.textContent = all ? money(all) + ' left to use' : 'All used. Nothing expired.';
  }
  cards.forEach(function (c) {
    c.querySelector('h2 button').addEventListener('click', function () {
      box.classList.remove('in');
      cards.forEach(function (o) { o.classList.toggle('open', o === c); });
      place();
    });
    credits(c).forEach(function (b) {
      var end = new Date(y, ends[b.dataset.by], 0), label = document.createElement('span'), by = document.createElement('time');
      label.textContent = b.textContent; by.textContent = 'by ' + end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      b.textContent = ''; b.append(label, by); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); count(); });
    });
  });
  place(); count();
  if (!still) box.classList.add('in');
})();

// A short silent loop plays by itself. The whole film has sound, so it opens only when asked. Phones get the tall versions.
(function () {
  var box = document.getElementById('film'), watch = document.getElementById('watch'), hold = document.getElementById('hold'), icon = hold.querySelector('path');
  var cinema = document.getElementById('cinema'), full = document.getElementById('full'), phone = matchMedia('(max-width: 34rem)');
  var loops = [].slice.call(box.querySelectorAll('video')), net = navigator.connection;
  var wanted = !matchMedia('(prefers-reduced-motion: reduce)').matches && !(net && net.saveData), seen = false;
  function shown(v) { return getComputedStyle(v).display !== 'none'; }
  function show() {
    var on = loops.some(function (v) { return !v.paused; });
    icon.setAttribute('d', on ? 'M3 2h3.5v12H3zM9.5 2H13v12H9.5z' : 'M4 2l10 6-10 6z');
    hold.setAttribute('aria-label', on ? 'Pause the moving picture' : 'Play the moving picture');
  }
  function run() {
    loops.forEach(function (v) {
      if (!(wanted && seen && !cinema.open && shown(v))) return v.pause();
      var p = v.play(); if (p) p.catch(show);
    });
  }
  loops.forEach(function (v) { v.onplay = v.onpause = show; });
  hold.addEventListener('click', function () { wanted = !loops.some(function (v) { return !v.paused; }); seen = true; run(); });
  watch.addEventListener('click', function () {
    var kind = phone.matches ? 'tall' : 'wide', src = 'ad-' + kind + '.mp4';
    if (full.getAttribute('src') !== src) { full.poster = 'ad-' + kind + '.webp'; full.width = phone.matches ? 810 : 1920; full.height = phone.matches ? 1440 : 1080; full.src = src; }
    cinema.showModal(); run(); full.currentTime = 0;
    var p = full.play(); if (p) p.catch(function () {});
  });
  function shut() { if (document.fullscreenElement) document.exitFullscreen(); else if (full.webkitDisplayingFullscreen) full.webkitExitFullscreen(); cinema.close(); }
  document.getElementById('shut').addEventListener('click', shut);
  full.addEventListener('ended', shut);
  cinema.addEventListener('click', function (e) { if (e.target === cinema) shut(); });
  cinema.addEventListener('close', function () { full.pause(); run(); watch.focus({ preventScroll: true }); });
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; run(); }, { threshold: 0.25 }).observe(box);
  phone.addEventListener('change', run);
})();
