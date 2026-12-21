/* VILANOVA GROUP — comportamiento compartido (JS puro, sin dependencias). */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  /* Menú móvil */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* Reveal al hacer scroll */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* Reloj en vivo (hora de Buenos Aires) */
  var clocks = document.querySelectorAll('[data-clock]');
  function tick() {
    var s = new Date().toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'medium', timeStyle: 'medium' });
    clocks.forEach(function (c) { c.textContent = s; });
  }
  if (clocks.length) { tick(); setInterval(tick, 1000); }

  /* Frases que se escriben solas */
  document.querySelectorAll('[data-type]').forEach(function (el) {
    var phrases;
    try { phrases = JSON.parse(el.getAttribute('data-type')); } catch (e) { return; }
    if (!phrases.length) return;
    if (reduce) { el.textContent = phrases[0]; return; }
    var p = 0, i = 0, dir = 1, wait = 0;
    (function step() {
      var cur = phrases[p];
      if (wait > 0) { wait--; return setTimeout(step, 60); }
      i += dir;
      el.textContent = cur.slice(0, i);
      if (dir === 1 && i >= cur.length) { dir = -1; wait = 28; }
      else if (dir === -1 && i <= 0) { dir = 1; p = (p + 1) % phrases.length; wait = 6; }
      setTimeout(step, dir === 1 ? 55 : 24);
    })();
  });

  /* Campo de señales (canvas de fondo) */
  var c = document.getElementById('vg-field');
  if (c && c.getContext) {
    var ctx = c.getContext('2d');
    var w = 0, h = 0, dpr = 1, pts = [], mouse = { x: -9999, y: -9999 }, raf = 0;
    var size = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.width = Math.floor(innerWidth * dpr);
      h = c.height = Math.floor(innerHeight * dpr);
      c.style.width = innerWidth + 'px';
      c.style.height = innerHeight + 'px';
      var n = Math.round(Math.min(120, innerWidth * innerHeight / 13000));
      pts = [];
      for (var k = 0; k < n; k++) pts.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.4 * dpr, vy: (Math.random() - 0.5) * 0.4 * dpr });
    };
    var frame = function () {
      ctx.clearRect(0, 0, w, h);
      var link = 150 * dpr, mlink = 190 * dpr, a, b, d, dx, dy, m;
      for (var i = 0; i < pts.length; i++) {
        a = pts[i];
        if (!reduce) {
          a.x += a.vx; a.y += a.vy;
          if (a.x < 0 || a.x > w) a.vx *= -1;
          if (a.y < 0 || a.y > h) a.vy *= -1;
        }
        ctx.fillStyle = 'rgba(210,160,164,.65)';
        ctx.beginPath(); ctx.arc(a.x, a.y, 1.6 * dpr, 0, 6.2832); ctx.fill();
        for (var j = i + 1; j < pts.length; j++) {
          b = pts[j]; dx = a.x - b.x; dy = a.y - b.y; d = Math.sqrt(dx * dx + dy * dy);
          if (d < link) { ctx.strokeStyle = 'rgba(141,43,58,' + (0.55 * (1 - d / link)) + ')'; ctx.lineWidth = dpr; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
        dx = a.x - mouse.x; dy = a.y - mouse.y; m = Math.sqrt(dx * dx + dy * dy);
        if (m < mlink) { ctx.strokeStyle = 'rgba(242,207,53,' + (0.5 * (1 - m / mlink)) + ')'; ctx.lineWidth = dpr; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
      }
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    size(); frame();
    window.addEventListener('resize', function () { size(); if (reduce) frame(); });
    if (!reduce) {
      window.addEventListener('pointermove', function (e) { mouse.x = e.clientX * dpr; mouse.y = e.clientY * dpr; }, { passive: true });
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(frame);
      });
    }
  }
})();
