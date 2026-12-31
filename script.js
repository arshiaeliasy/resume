/* ==========================================================================
   ARSHIA ELYASI — CODE ANATOMY / کالبدِ کد
   تعامل‌ها، صحنه‌ی سه‌بعدی، کاروسل، شمارنده‌ها و دسترس‌پذیری
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fineQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  var prefersReduced = function () { return reduceQuery.matches; };
  var isFine = function () { return fineQuery.matches; };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var FA = '۰۱۲۳۴۵۶۷۸۹';
  var toFa = function (str) {
    return String(str).replace(/[0-9]/g, function (d) { return FA[+d]; }).replace(/\./g, '٫');
  };
  var fmtFa = function (n, decimals) {
    return toFa(decimals ? Number(n).toFixed(decimals) : String(Math.round(n)));
  };
  var readySignalled = false;
  function signalReady() {
    if (readySignalled) return;
    readySignalled = true;
    root.classList.add('is-ready');
    doc.dispatchEvent(new CustomEvent('ae:ready'));
  }

  /* ---------- Loader ---------- */
  function initLoader() {
    var countEl = $('#loader-count');
    var barEl = $('#loader-bar');
    var body = doc.body;
    var finished = false;

    function finish() {
      if (finished) return;
      finished = true;
      if (countEl) countEl.textContent = '100';
      if (barEl) barEl.style.width = '100%';
      body.classList.remove('is-loading');
      body.classList.add('is-loaded');
      signalReady();
      setTimeout(function () {
        root.classList.add('loader-done');
      }, 620);
    }

    if (prefersReduced()) { finish(); return; }

    var duration = 820;
    var start = performance.now();
    function tick(now) {
      var p = clamp((now - start) / duration, 0, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      if (countEl) countEl.textContent = String(Math.round(eased * 100));
      if (barEl) barEl.style.width = (eased * 100).toFixed(1) + '%';
      if (p < 1) requestAnimationFrame(tick);
      else setTimeout(finish, 110);
    }
    requestAnimationFrame(tick);
    setTimeout(finish, 2400);
  }

  /* ---------- Header, progress, scroll spy ---------- */
  function initHeader() {
    var header = $('#site-header');
    var progress = $('#scroll-progress');
    if (!header) return;
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset || 0;
      header.classList.toggle('is-scrolled', y > 28);
      var max = root.scrollHeight - window.innerHeight;
      var p = max > 0 ? clamp(y / max, 0, 1) : 0;
      if (progress) progress.style.setProperty('--sp', p.toFixed(4));
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();

    var links = $$('.main-nav a');
    var map = new Map();
    links.forEach(function (a) {
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) !== '#' || href.length < 2) return;
      var sec = $(href);
      if (sec) map.set(sec, a);
    });
    if ('IntersectionObserver' in window && map.size) {
      var inBand = new Set();
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) inBand.add(en.target);
          else inBand.delete(en.target);
        });
        var active = null;
        map.forEach(function (a, sec) { if (inBand.has(sec)) active = a; });
        links.forEach(function (l) { l.classList.toggle('is-current', l === active); });
      }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
      map.forEach(function (_, sec) { spy.observe(sec); });
    }
  }

  /* ---------- Mobile menu ---------- */
  function initMenu() {
    var btn = $('#menu-btn');
    var menu = $('#mobile-menu');
    if (!btn || !menu) return;
    var closeBtn = $('#menu-close');
    var main = $('#main');
    var footer = $('.site-footer');
    var hideTimer = null;
    var lastFocus = null;

    function focusables() {
      return $$('a[href], button:not([disabled])', menu).filter(function (el) {
        return el.offsetWidth > 0 || el.offsetHeight > 0;
      });
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); return; }
      if (e.key !== 'Tab') return;
      var items = focusables();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && (doc.activeElement === first || !menu.contains(doc.activeElement))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && doc.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
    function openMenu() {
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
      lastFocus = doc.activeElement;
      menu.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      btn.setAttribute('aria-label', 'بستن فهرست');
      doc.body.classList.add('menu-open');
      if (main) main.inert = true;
      if (footer) footer.inert = true;
      doc.addEventListener('keydown', onKey);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { menu.classList.add('is-open'); });
      });
      var first = focusables()[0];
      if (first) first.focus({ preventScroll: true });
    }
    function closeMenu(restore) {
      menu.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'باز کردن فهرست');
      doc.body.classList.remove('menu-open');
      if (main) main.inert = false;
      if (footer) footer.inert = false;
      doc.removeEventListener('keydown', onKey);
      hideTimer = setTimeout(function () {
        if (btn.getAttribute('aria-expanded') === 'false') menu.hidden = true;
      }, prefersReduced() ? 0 : 360);
      if (restore) {
        var target = (lastFocus && lastFocus !== doc.body && typeof lastFocus.focus === 'function') ? lastFocus : btn;
        target.focus({ preventScroll: true });
      }
    }

    btn.addEventListener('click', function () {
      if (menu.hidden) openMenu(); else closeMenu(true);
    });
    if (closeBtn) closeBtn.addEventListener('click', function () { closeMenu(true); });
    $$('a', menu).forEach(function (a) {
      a.addEventListener('click', function () { closeMenu(false); });
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1060 && !menu.hidden) closeMenu(false);
    }, { passive: true });
  }

  /* ---------- Hero WebGL scene (Three.js) ---------- */
  function initHeroScene() {
    var canvas = $('#hero-canvas');
    var wrap = $('.hero-webgl');
    var hero = $('.hero');
    if (!canvas || !wrap || !hero) return;
    var THREE = window.THREE;
    var ok = false;
    try {
      if (THREE) {
        var test = doc.createElement('canvas');
        ok = !!(window.WebGLRenderingContext && (test.getContext('webgl') || test.getContext('experimental-webgl')));
      }
    } catch (err) { ok = false; }
    if (!ok) { wrap.classList.add('is-fallback'); canvas.style.display = 'none'; return; }

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch (err2) { wrap.classList.add('is-fallback'); canvas.style.display = 'none'; return; }
    renderer.setClearColor(0x000000, 0);
    if ('outputEncoding' in renderer && THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
    camera.position.set(0, 0, 7.4);

    var world = new THREE.Group();
    scene.add(world);

    var COL = { bone: 0xF2EBDD, coral: 0xFF5C38, butter: 0xF4C95D, sage: 0x78B7A0, teal: 0x0F5B4A };

    scene.add(new THREE.AmbientLight(0xffffff, 0.46));
    var l1 = new THREE.PointLight(COL.coral, 1.15, 0); l1.position.set(5, 3.5, 6); scene.add(l1);
    var l2 = new THREE.PointLight(COL.sage, 0.8, 0); l2.position.set(-6, -2, 5); scene.add(l2);
    var l3 = new THREE.PointLight(COL.butter, 0.55, 0); l3.position.set(1, 6, -4); scene.add(l3);

    // core: wireframe shell + faceted "organ" + node dots + thin halo
    var core = new THREE.Group();
    world.add(core);

    var wire = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.62, 1)),
      new THREE.LineBasicMaterial({ color: COL.sage, transparent: true, opacity: 0.5 })
    );
    core.add(wire);

    var inner = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.92, 1),
      new THREE.MeshStandardMaterial({
        color: 0x0c4036, metalness: 0.62, roughness: 0.28, emissive: 0x03120e,
        flatShading: true, transparent: true, opacity: 0.95
      })
    );
    var innerEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(inner.geometry),
      new THREE.LineBasicMaterial({ color: COL.sage, transparent: true, opacity: 0.5 })
    );
    inner.add(innerEdges);
    core.add(inner);

    var tips = new THREE.Points(
      new THREE.IcosahedronGeometry(1.72, 0),
      new THREE.PointsMaterial({ color: COL.butter, size: 0.1, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false })
    );
    core.add(tips);

    var halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.95, 0.006, 6, 180),
      new THREE.MeshBasicMaterial({ color: COL.bone, transparent: true, opacity: 0.28 })
    );
    halo.rotation.set(Math.PI / 2.15, 0.36, 0);
    core.add(halo);

    // orbital rings with satellites
    var ringDefs = [
      { r: 2.55, ax: 1.18, az: 0.42, color: COL.coral, speed: 0.42, opacity: 0.62, dot: 0.062 },
      { r: 3.0, ax: -1.02, az: -0.56, color: COL.butter, speed: -0.3, opacity: 0.5, dot: 0.055 },
      { r: 3.48, ax: 1.42, az: 0.98, color: COL.sage, speed: 0.2, opacity: 0.42, dot: 0.06 }
    ];
    var orbits = ringDefs.map(function (d, idx) {
      var g = new THREE.Group();
      g.rotation.x = d.ax;
      g.rotation.z = d.az;
      var torus = new THREE.Mesh(
        new THREE.TorusGeometry(d.r, 0.011, 8, 220),
        new THREE.MeshBasicMaterial({ color: d.color, transparent: true, opacity: d.opacity })
      );
      g.add(torus);
      var sat = new THREE.Mesh(new THREE.SphereGeometry(d.dot, 18, 18), new THREE.MeshBasicMaterial({ color: d.color }));
      sat.add(new THREE.Mesh(
        new THREE.SphereGeometry(d.dot * 2.3, 16, 16),
        new THREE.MeshBasicMaterial({ color: d.color, transparent: true, opacity: 0.2, depthWrite: false })
      ));
      g.add(sat);
      world.add(g);
      return { group: g, torus: torus, sat: sat, r: d.r, speed: d.speed, a: idx * 2.1 + 0.6 };
    });

    // star dust
    var starCount = 680;
    var sPos = new Float32Array(starCount * 3);
    var sCol = new Float32Array(starCount * 3);
    var palette = [new THREE.Color(COL.bone), new THREE.Color(COL.sage), new THREE.Color(COL.butter), new THREE.Color(COL.coral)];
    for (var i = 0; i < starCount; i++) {
      var rad = 5.5 + Math.random() * 11;
      var th = Math.random() * Math.PI * 2;
      var ph = Math.acos(2 * Math.random() - 1);
      sPos[i * 3] = rad * Math.sin(ph) * Math.cos(th);
      sPos[i * 3 + 1] = rad * Math.cos(ph) * 0.72;
      sPos[i * 3 + 2] = rad * Math.sin(ph) * Math.sin(th) - 3;
      var c = palette[Math.random() < 0.55 ? 0 : (Math.random() < 0.6 ? 1 : (Math.random() < 0.6 ? 2 : 3))];
      sCol[i * 3] = c.r; sCol[i * 3 + 1] = c.g; sCol[i * 3 + 2] = c.b;
    }
    var starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
      size: 0.075, vertexColors: true, transparent: true, opacity: 0.78, sizeAttenuation: true, depthWrite: false
    }));
    scene.add(stars);

    var state = { tx: 0, ty: 0, mx: 0, my: 0, heroP: 0, visible: true, baseX: -2.3, baseY: 0.1, scale: 1 };
    var raf = 0;
    var lastTime = 0;
    var running = false;

    function layout() {
      var w = wrap.clientWidth || window.innerWidth;
      var h = wrap.clientHeight || window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      var desktop = window.innerWidth > 1060;
      var aspect = w / h;
      state.baseX = desktop ? -Math.min(2.55, 1.1 + aspect * 0.78) : 0;
      state.baseY = desktop ? 0.1 : 0.45;
      state.scale = desktop ? 1 : clamp(aspect * 0.98, 0.72, 0.98);
      world.position.x = state.baseX;
      world.position.y = state.baseY;
      world.scale.setScalar(state.scale);
    }

    function applyStatic() {
      world.rotation.set(0, 0.2, 0);
      world.position.x = state.baseX;
      world.position.y = state.baseY;
      world.scale.setScalar(state.scale);
      core.rotation.set(0.24, 0.42, 0);
      orbits.forEach(function (o) { o.sat.position.set(Math.cos(o.a) * o.r, Math.sin(o.a) * o.r, 0); });
      stars.rotation.set(0, 0, 0);
      camera.position.set(0, 0, 7.4);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    }

    function frame(now) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      if (doc.hidden || !state.visible) { lastTime = now; return; }
      var dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
      lastTime = now;
      var t = now / 1000;
      var ease = 1 - Math.exp(-dt * 3.4);
      state.mx = lerp(state.mx, state.tx, ease);
      state.my = lerp(state.my, state.ty, ease);

      world.rotation.y = state.mx * 0.34;
      world.rotation.x = state.my * 0.2;
      world.position.x = state.baseX + state.mx * 0.14;
      world.position.y = state.baseY - state.heroP * 0.9 + Math.sin(t * 0.6) * 0.06;

      core.rotation.y += dt * 0.16;
      core.rotation.x = 0.16 + Math.sin(t * 0.24) * 0.12;
      wire.rotation.y -= dt * 0.08;
      wire.rotation.z = Math.sin(t * 0.2) * 0.08;
      inner.rotation.y -= dt * 0.24;
      inner.rotation.z += dt * 0.06;
      inner.position.y = Math.sin(t * 0.9) * 0.06;
      tips.rotation.y += dt * 0.1;
      halo.rotation.z += dt * 0.12;

      orbits.forEach(function (o, idx) {
        o.a += dt * o.speed;
        o.torus.rotation.z = o.a;
        o.sat.position.set(Math.cos(o.a) * o.r, Math.sin(o.a) * o.r, 0);
        o.group.rotation.x = ringDefs[idx].ax + Math.sin(t * 0.17 + idx) * 0.05;
      });

      stars.rotation.y += dt * 0.012;
      stars.rotation.x = Math.sin(t * 0.06) * 0.04;
      stars.position.y = state.heroP * 0.5;

      camera.position.set(state.mx * 0.14, -state.heroP * 0.3 - state.my * 0.12, 7.4 + state.heroP * 0.8);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    }

    function start() {
      if (running) return;
      running = true;
      lastTime = 0;
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
    }

    layout();
    if (prefersReduced()) applyStatic(); else start();

    var resizeRaf = 0;
    window.addEventListener('resize', function () {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(function () {
        resizeRaf = 0;
        layout();
        if (!running) applyStatic();
      });
    }, { passive: true });

    if (isFine()) {
      window.addEventListener('pointermove', function (e) {
        state.tx = (e.clientX / window.innerWidth - 0.5) * 2;
        state.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }

    window.addEventListener('scroll', function () {
      state.heroP = clamp((window.scrollY || 0) / Math.max(hero.offsetHeight, 1), 0, 1);
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        state.visible = entries[0].isIntersecting;
      }, { threshold: 0.02 }).observe(hero);
    }

    if (reduceQuery.addEventListener) {
      reduceQuery.addEventListener('change', function () {
        if (prefersReduced()) { stop(); applyStatic(); } else { start(); }
      });
    }
  }

  function whenReady(fn) {
    if (root.classList.contains('is-ready')) { fn(); return; }
    doc.addEventListener('ae:ready', function handler() {
      doc.removeEventListener('ae:ready', handler);
      fn();
    });
  }

  /* ---------- Hero orbit cards: soft pointer parallax ---------- */
  function initOrbitParallax() {
    var cards = $$('.orbit-card');
    var hero = $('.hero');
    if (cards.length < 1 || !hero || !isFine() || prefersReduced()) return;
    var target = { x: 0, y: 0 };
    var cur = { x: 0, y: 0 };
    var active = true;
    var factors = [[-24, -16], [18, -12], [-16, 14], [24, 16]];

    window.addEventListener('pointermove', function (e) {
      target.x = (e.clientX / window.innerWidth - 0.5) * 2;
      target.y = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        active = entries[0].isIntersecting;
      }, { threshold: 0.04 }).observe(hero);
    }

    (function loop() {
      requestAnimationFrame(loop);
      if (!active) return;
      cur.x = lerp(cur.x, target.x, 0.065);
      cur.y = lerp(cur.y, target.y, 0.065);
      for (var i = 0; i < cards.length; i++) {
        var f = factors[i % factors.length];
        var tx = (cur.x * f[0]).toFixed(2);
        var ty = (cur.y * f[1]).toFixed(2);
        cards[i].style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
      }
    })();
  }

  /* ---------- Proof visuals: 43 classes + 29 repos ---------- */
  function initProofVisuals() {
    var cg = $('#class-grid');
    if (cg && !cg.children.length) {
      var tones = [
        'rgba(120,183,160,.34)', 'rgba(120,183,160,.5)', 'rgba(120,183,160,.66)',
        'rgba(120,183,160,.82)', 'rgba(244,201,93,.72)', 'rgba(120,183,160,.44)'
      ];
      for (var i = 0; i < 43; i++) {
        var cell = doc.createElement('span');
        cell.style.setProperty('--i', i);
        var c = (i === 11 || i === 30) ? 'rgba(255,92,56,.82)' : tones[(i * 13 + 5) % tones.length];
        cell.style.setProperty('--c', c);
        cg.appendChild(cell);
      }
    }
    var rg = $('#repo-grid');
    if (rg && !rg.children.length) {
      for (var j = 0; j < 29; j++) {
        var dot = doc.createElement('span');
        dot.style.setProperty('--i', j);
        rg.appendChild(dot);
      }
    }
  }

  /* ---------- Reveal on scroll (with gentle stagger) ---------- */
  function initReveal() {
    var items = $$('[data-reveal]');
    if (!items.length) return;

    items.forEach(function (el) {
      var parent = el.parentElement;
      if (!parent) return;
      var sibs = Array.prototype.filter.call(parent.children, function (c) {
        return c.hasAttribute && c.hasAttribute('data-reveal');
      });
      if (sibs.length > 1) {
        var idx = sibs.indexOf(el);
        if (idx > 0) el.style.setProperty('--rd', Math.min(idx * 75, 450) + 'ms');
      }
    });

    if (!('IntersectionObserver' in window) || prefersReduced()) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var pending = new Set(items);
    function mark(el) {
      if (!pending.has(el)) return;
      pending.delete(el);
      el.classList.add('is-in');
      io.unobserve(el);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) mark(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    items.forEach(function (el) { io.observe(el); });

    /* Safety net: if the page is jumped or scrolled very fast (End, anchor links,
       restored scroll position), IntersectionObserver can miss elements that are
       already in or past the trigger band. Catch them on the next scroll frame. */
    var sweeping = false;
    function sweep() {
      sweeping = false;
      if (!pending.size) return;
      var vh = window.innerHeight || root.clientHeight;
      var limit = vh * 0.92;
      pending.forEach(function (el) {
        if (el.getBoundingClientRect().top < limit) mark(el);
      });
      if (!pending.size) {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      }
    }
    function onScroll() {
      if (sweeping) return;
      sweeping = true;
      requestAnimationFrame(sweep);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    requestAnimationFrame(sweep);
  }

  /* ---------- Animated counters (Persian digits) ---------- */
  function initCounters() {
    var counters = $$('[data-count]');
    if (!counters.length) return;

    counters.forEach(function (el) {
      var node = null;
      var walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
      var n;
      while ((n = walker.nextNode())) {
        if (/[0-9۰-۹]/.test(n.nodeValue)) { node = n; break; }
      }
      el.__num = node || el;
      el.__target = parseFloat(el.getAttribute('data-count')) || 0;
      el.__dec = parseInt(el.getAttribute('data-decimals') || '0', 10) || 0;
      el.__done = false;
    });

    function setNum(node, v, dec) {
      var str = dec > 0 ? v.toFixed(dec) : String(Math.round(v));
      node.nodeValue = toFa(str);
    }

    function run(el) {
      if (el.__done) return;
      el.__done = true;
      var target = el.__target, dec = el.__dec, node = el.__num;
      if (prefersReduced()) { setNum(node, target, dec); return; }
      var dur = 1600;
      var t0 = performance.now();
      function tick(now) {
        var p = clamp((now - t0) / dur, 0, 1);
        var e = 1 - Math.pow(1 - p, 4);
        setNum(node, target * e, dec);
        if (p < 1) requestAnimationFrame(tick);
        else setNum(node, target, dec);
      }
      requestAnimationFrame(tick);
    }

    whenReady(function () {
      if (!('IntersectionObserver' in window)) { counters.forEach(run); return; }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          run(en.target);
          io.unobserve(en.target);
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.35 });
      counters.forEach(function (el) { io.observe(el); });
    });
  }

  /* ---------- 3D work deck (RTL carousel) ---------- */
  function initDeck() {
    var deck = $('[data-deck]');
    if (!deck) return;
    var viewport = $('#deck-viewport', deck);
    var stage = $('#deck-stage', deck);
    var cards = $$('[data-deck-card]', deck);
    var tabs = $$('.deck-tab', deck);
    var prevBtn = $('#deck-prev', deck);
    var nextBtn = $('#deck-next', deck);
    var currentEl = $('#deck-current', deck);
    var liveEl = $('#deck-live', deck);
    var total = cards.length;
    if (!viewport || !stage || !total) return;

    var desktopQuery = window.matchMedia('(min-width: 921px)');
    var idx = 0;
    var pad2 = function (n) { return (n < 9 ? '0' : '') + (n + 1); };
    var isDesktop = function () { return desktopQuery.matches; };

    function paintCard(card, i) {
      var off = i - idx;
      var abs = Math.abs(off);
      var on = off === 0;
      card.classList.toggle('is-active', on);
      if (on) {
        card.removeAttribute('aria-hidden');
        card.removeAttribute('inert');
      } else {
        card.setAttribute('aria-hidden', 'true');
        card.setAttribute('inert', '');
      }
      if (isDesktop()) {
        var tx = -off * 46;
        var ty = abs * 20;
        var tz = -abs * 230;
        var ry = off * 14;
        var sc = 1 - Math.min(abs, 3) * 0.055;
        card.style.transform = 'translate3d(' + tx + '%,' + ty + 'px,' + tz + 'px) rotateY(' + ry + 'deg) scale(' + sc + ')';
        card.style.zIndex = String(20 - Math.min(abs, 10));
      } else {
        card.style.transform = '';
        card.style.zIndex = '';
      }
    }

    function updateUI(announce) {
      if (currentEl) currentEl.textContent = pad2(idx);
      tabs.forEach(function (tab, i) {
        if (i === idx) tab.setAttribute('aria-current', 'true');
        else tab.removeAttribute('aria-current');
      });
      if (announce && liveEl) {
        var title = cards[idx].getAttribute('data-title') || '';
        liveEl.textContent = 'پروژه‌ی ' + toFa(idx + 1) + ' از ' + toFa(total) + ': ' + title;
      }
      var activeTab = tabs[idx];
      var tabStrip = activeTab && activeTab.parentElement;
      if (announce && activeTab && tabStrip && tabStrip.scrollWidth > tabStrip.clientWidth + 2 && tabStrip.scrollBy) {
        /* scroll the tab strip horizontally only — never nudge the page vertically */
        var sr = tabStrip.getBoundingClientRect();
        var tr = activeTab.getBoundingClientRect();
        var delta = (tr.left + tr.width / 2) - (sr.left + sr.width / 2);
        if (Math.abs(delta) > 2) {
          try { tabStrip.scrollBy({ left: delta, behavior: prefersReduced() ? 'auto' : 'smooth' }); }
          catch (e) { tabStrip.scrollLeft += delta; }
        }
      }
    }

    function go(next, announce) {
      if (total < 2) return;
      var n = ((next % total) + total) % total;
      var changed = n !== idx;
      idx = n;
      cards.forEach(paintCard);
      if (changed || announce) updateUI(announce);
    }

    cards.forEach(paintCard);
    updateUI(false);
    // first layout: add class synchronously so reveal transitions start cleanly
    deck.classList.add('is-ready');

    /* public hook: jump straight to a project (used by the hero orbit zoom) */
    deck.aeGo = function (n) {
      var target = parseInt(n, 10);
      if (isNaN(target)) return;
      go(((target % total) + total) % total, true);
    };

    if (prevBtn) prevBtn.addEventListener('click', function () { go(idx - 1, true); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(idx + 1, true); });
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        var target = parseInt(tab.getAttribute('data-goto'), 10);
        go(isNaN(target) ? i : target, true);
      });
    });

    viewport.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var k = e.key;
      if (k === 'ArrowLeft') { e.preventDefault(); go(idx + 1, true); }
      else if (k === 'ArrowRight') { e.preventDefault(); go(idx - 1, true); }
      else if (k === 'Home') { e.preventDefault(); go(0, true); }
      else if (k === 'End') { e.preventDefault(); go(total - 1, true); }
    });

    /* pointer drag / swipe */
    var drag = { active: false, id: null, x: 0, y: 0, dx: 0, moved: false, horizontal: null };
    var justDragged = 0;

    function endDrag(commit) {
      if (!drag.active) return;
      var dx = drag.dx;
      var wasHorizontal = drag.horizontal;
      drag.active = false;
      drag.horizontal = null;
      deck.classList.remove('is-dragging');
      viewport.classList.remove('is-dragging');
      stage.style.transform = '';
      if (drag.id !== null && viewport.releasePointerCapture) {
        try { viewport.releasePointerCapture(drag.id); } catch (e) {}
      }
      drag.id = null;
      if (commit && wasHorizontal) {
        var threshold = Math.max(42, Math.min(120, viewport.clientWidth * 0.075));
        if (dx <= -threshold) { justDragged = performance.now(); go(idx + 1, true); }
        else if (dx >= threshold) { justDragged = performance.now(); go(idx - 1, true); }
        else if (drag.moved) { justDragged = performance.now(); }
      }
    }

    viewport.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest && e.target.closest('a, button, input, select, textarea')) return;
      drag.active = true;
      drag.id = e.pointerId;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.dx = 0;
      drag.moved = false;
      drag.horizontal = null;
    });

    viewport.addEventListener('pointermove', function (e) {
      if (!drag.active || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      var dy = e.clientY - drag.y;
      if (drag.horizontal === null) {
        if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          drag.horizontal = true;
          viewport.classList.add('is-dragging');
          if (isDesktop()) deck.classList.add('is-dragging');
          if (viewport.setPointerCapture) {
            try { viewport.setPointerCapture(drag.id); } catch (err) {}
          }
        } else {
          drag.horizontal = false;
          drag.active = false;
          return;
        }
      }
      if (!drag.horizontal) return;
      drag.moved = true;
      drag.dx = dx;
      if (isDesktop()) {
        var lim = viewport.clientWidth * 0.38;
        var limited = clamp(dx, -lim, lim);
        stage.style.transform = 'translate3d(' + (limited * 0.6).toFixed(1) + 'px,0,-50px) rotateY(' + (limited * 0.012).toFixed(2) + 'deg)';
      }
    });

    function onUp(e) {
      if (!drag.active || e.pointerId !== drag.id) return;
      endDrag(e.type === 'pointerup');
    }
    viewport.addEventListener('pointerup', onUp);
    viewport.addEventListener('pointercancel', function (e) {
      if (e.pointerId === drag.id) endDrag(false);
    });
    viewport.addEventListener('lostpointercapture', function (e) {
      /* touch pointers start with implicit capture on the touched child; moving capture
         to the viewport fires a bubbling lostpointercapture for that child — ignore it */
      if (e.target !== viewport) return;
      if (drag.active && e.pointerId === drag.id) endDrag(false);
    });
    viewport.addEventListener('dragstart', function (e) { e.preventDefault(); });

    viewport.addEventListener('click', function (e) {
      if (justDragged && performance.now() - justDragged < 350) {
        e.preventDefault();
        e.stopPropagation();
        justDragged = 0;
      }
    }, true);

    function onMediaChange() {
      endDrag(false);
      cards.forEach(function (c) { c.style.transform = ''; c.style.zIndex = ''; });
      cards.forEach(paintCard);
    }
    if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', onMediaChange);
    else if (desktopQuery.addListener) desktopQuery.addListener(onMediaChange);
  }

  /* ---------- Hero orbit cards: zoom into the project (FLIP dialog) ---------- */
  function initOrbitZoom() {
    var overlay = $('#orbit-zoom');
    var closeBtn = $('#oz-close');
    var cards = $$('.orbit-card[data-project]');
    var deck = $('[data-deck]');
    if (!overlay || !closeBtn || !cards.length || !deck) return;
    var panel = $('.oz-panel', overlay);
    var deckCards = $$('[data-deck-card]', deck);
    if (!panel || !deckCards.length) return;

    var ozNum = $('#oz-num'), ozCat = $('#oz-cat'), ozTitle = $('#oz-title'), ozEn = $('#oz-en'),
      ozDesc = $('#oz-desc'), ozPoints = $('#oz-points'), ozStats = $('#oz-stats'), ozActions = $('#oz-actions'),
      ozFrame = $('#oz-frame'), ozShot = $('#oz-shot'), ozImg = $('#oz-img'), ozUrl = $('#oz-url'),
      ozLive = $('#oz-live'), ozChip = $('#oz-chip');

    var state = { open: false, closing: false, source: null, project: -1, lastFocus: null, savedInert: [], ghost: null, anim: null, timer: 0 };
    var INERT_SEL = '.skip-link, #site-header, #mobile-menu, #main, .site-footer, #toast';
    var EASE = 'cubic-bezier(0.23,1,0.32,1)';

    function lockBackground(lock) {
      if (lock) {
        state.savedInert = [];
        $$(INERT_SEL).forEach(function (el) {
          state.savedInert.push([el, !!el.inert]);
          el.inert = true;
        });
      } else {
        state.savedInert.forEach(function (pair) {
          pair[0].inert = pair[1];
        });
        state.savedInert = [];
      }
    }

    function focusables() {
      var list = $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', panel).filter(function (el) {
        return el.getClientRects().length > 0;
      });
      if (closeBtn.getClientRects().length) list.push(closeBtn);
      return list;
    }

    function onKeydown(e) {
      if (!state.open || state.closing) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close(state.source);
        return;
      }
      if (e.key !== 'Tab') return;
      var items = focusables();
      if (!items.length) { e.preventDefault(); panel.focus({ preventScroll: true }); return; }
      var at = items.indexOf(doc.activeElement);
      if (e.shiftKey) {
        if (at <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
      } else if (at === -1 || at === items.length - 1) {
        e.preventDefault();
        items[0].focus();
      }
    }

    function clearGhost() {
      if (state.anim) {
        try { state.anim.cancel(); } catch (e) {}
        state.anim = null;
      }
      if (state.ghost && state.ghost.parentNode) state.ghost.parentNode.removeChild(state.ghost);
      state.ghost = null;
    }

    function makeGhost(src, rect, contain) {
      var g = doc.createElement('div');
      g.className = 'oz-ghost' + (contain ? ' is-contain' : '');
      g.setAttribute('aria-hidden', 'true');
      g.style.left = rect.left + 'px';
      g.style.top = rect.top + 'px';
      g.style.width = rect.width + 'px';
      g.style.height = rect.height + 'px';
      var img = doc.createElement('img');
      img.src = src;
      img.alt = '';
      img.draggable = false;
      g.appendChild(img);
      doc.body.appendChild(g);
      return g;
    }

    function flyGhost(g, from, to, duration) {
      if (!g || !g.animate || !from.width || !from.height || !to.width || !to.height) return null;
      var dx = to.left - from.left;
      var dy = to.top - from.top;
      var sx = to.width / from.width;
      var sy = to.height / from.height;
      return g.animate([
        { transform: 'translate3d(0,0,0) scale(1,1)' },
        { transform: 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')' }
      ], { duration: duration, easing: EASE, fill: 'both' });
    }

    function isContainSrc(src) { return /work-connect\.png(\?|$)/.test(src || ''); }

    function fillDeckProject(index) {
      var card = deckCards[index];
      if (!card) return false;
      var srcFrame = $('.dc-frame', card);
      var srcLinks = $('.dc-links', card);
      var srcImg = $('.dc-shot img', card);
      var srcChip = $('.dc-chip', card);
      var srcLive = $('.dc-live', card);
      var t;

      t = $('.dc-num', card); if (ozNum) ozNum.textContent = t ? t.textContent : '';
      t = $('.dc-cat', card); if (ozCat) ozCat.textContent = t ? t.textContent : '';
      t = $('.dc-title', card); if (ozTitle) ozTitle.textContent = t ? t.textContent : '';
      t = $('.dc-en', card); if (ozEn) ozEn.textContent = t ? t.textContent : '';
      t = $('.dc-desc', card); if (ozDesc) ozDesc.innerHTML = t ? t.innerHTML : '';
      t = $('.dc-points', card); if (ozPoints) ozPoints.innerHTML = t ? t.innerHTML : '';
      t = $('.dc-stats', card); if (ozStats) ozStats.innerHTML = t ? t.innerHTML : '';

      ozFrame.className = 'dc-frame' + (srcFrame && srcFrame.classList.contains('dc-frame-art') ? ' dc-frame-art' : '');
      t = $('.dc-url', card); if (ozUrl) ozUrl.textContent = t ? t.textContent : '';
      if (ozLive) {
        ozLive.className = srcLive ? srcLive.className : 'dc-live';
        ozLive.textContent = srcLive ? srcLive.textContent : '';
      }
      ozImg.src = srcImg ? (srcImg.getAttribute('src') || '') : '';
      ozImg.alt = srcImg ? (srcImg.getAttribute('alt') || '') : '';
      if (srcChip && ozChip) {
        ozChip.innerHTML = srcChip.innerHTML;
        ozChip.style.display = '';
      }

      ozActions.innerHTML = '';
      if (srcLinks) {
        Array.prototype.forEach.call(srcLinks.children, function (a) {
          ozActions.appendChild(a.cloneNode(true));
        });
      }
      var goto = doc.createElement('button');
      goto.type = 'button';
      goto.className = 'oz-goto';
      goto.innerHTML = '<span>دیدن در نمونه‌کارها</span><svg class="ico" aria-hidden="true"><use href="#i-chevron-left"/></svg>';
      goto.addEventListener('click', function () {
        var target = index;
        closeTo(function () {
          if (typeof deck.aeGo === 'function') deck.aeGo(target);
          var work = $('#work');
          if (work && work.scrollIntoView) {
            work.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
          }
          var vp = $('#deck-viewport');
          if (vp) { try { vp.focus({ preventScroll: true }); } catch (e) { vp.focus(); } }
        });
      });
      ozActions.appendChild(goto);
      state.project = index;
      return true;
    }

    function open(index, sourceCard) {
      if (state.open || state.closing) return;
      if (!fillDeckProject(index)) return;
      clearTimeout(state.timer);
      state.open = true;
      state.closing = false;
      state.source = sourceCard || null;
      state.lastFocus = sourceCard || doc.activeElement;
      overlay.hidden = false;
      overlay.classList.remove('is-open', 'is-closing');
      overlay.scrollTop = 0;
      doc.body.classList.add('oz-open');
      lockBackground(true);

      var reduce = prefersReduced();
      var target = ozShot.getBoundingClientRect();
      var thumb = sourceCard ? $('.oc-thumb', sourceCard) : null;
      var from = thumb ? thumb.getBoundingClientRect() : null;
      var srcImg = thumb ? $('img', thumb) : null;
      clearGhost();
      if (!reduce && from && target.width && srcImg) {
        var g = makeGhost(srcImg.currentSrc || srcImg.src, from, isContainSrc(srcImg.getAttribute('src')));
        state.ghost = g;
        var anim = flyGhost(g, from, target, 560);
        state.anim = anim;
        if (anim) {
          var dropGhost = function () {
            if (state.anim === anim) clearGhost();
          };
          anim.finished.then(dropGhost, dropGhost);
          setTimeout(dropGhost, 900);
        }
      }
      void overlay.offsetWidth;
      overlay.classList.add('is-open');
      doc.addEventListener('keydown', onKeydown, true);
      try { panel.focus({ preventScroll: true }); } catch (e) { panel.focus(); }
    }

    function unlock() {
      doc.body.classList.remove('oz-open');
      lockBackground(false);
    }

    function finishClose() {
      clearTimeout(state.timer);
      clearGhost();
      overlay.hidden = true;
      overlay.classList.remove('is-closing');
      state.open = false;
      state.closing = false;
      var after = state.afterClose;
      state.afterClose = null;
      var target = state.restoreTarget;
      state.restoreTarget = null;
      if (after) after();
      if (target && doc.body.contains(target) && target.focus) {
        try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
      }
    }

    function close(restoreTarget) {
      if (!state.open || state.closing) return;
      state.closing = true;
      state.afterClose = null;
      state.restoreTarget = restoreTarget || null;
      doc.removeEventListener('keydown', onKeydown, true);
      overlay.classList.remove('is-open');
      overlay.classList.add('is-closing');
      unlock();

      var reduce = prefersReduced();
      var shot = ozShot.getBoundingClientRect();
      var thumb = state.source ? $('.oc-thumb', state.source) : null;
      var to = thumb ? thumb.getBoundingClientRect() : null;
      clearGhost();
      if (!reduce && to && shot.width && ozImg) {
        var g = makeGhost(ozImg.currentSrc || ozImg.src, shot, isContainSrc(ozImg.getAttribute('src')));
        state.ghost = g;
        var anim = flyGhost(g, shot, to, 400);
        state.anim = anim;
        if (anim) {
          // the timer is a safety net in case the animation never settles (hidden tab, stalled compositor)
          state.timer = setTimeout(finishClose, 720);
          anim.finished.then(finishClose, finishClose);
          return;
        }
      }
      if (reduce) { finishClose(); return; }
      state.timer = setTimeout(finishClose, 320);
    }

    function closeTo(after) {
      if (!state.open || state.closing) return;
      state.closing = true;
      state.afterClose = after || null;
      state.restoreTarget = null;
      doc.removeEventListener('keydown', onKeydown, true);
      clearGhost();
      overlay.classList.remove('is-open');
      overlay.classList.add('is-closing');
      unlock();
      if (prefersReduced()) { finishClose(); return; }
      state.timer = setTimeout(finishClose, 240);
    }

    cards.forEach(function (card) {
      card.addEventListener('click', function () {
        var index = parseInt(card.getAttribute('data-project'), 10);
        if (!isNaN(index)) open(index, card);
      });
    });

    closeBtn.addEventListener('click', function () { close(state.source); });

    overlay.addEventListener('click', function (e) {
      if (!state.open || state.closing) return;
      if (e.target === overlay) { close(state.source); return; }
      var link = e.target.closest ? e.target.closest('a[href]') : null;
      if (!link) return;
      var href = link.getAttribute('href') || '';
      if (href.charAt(0) !== '#') return; // real external links keep working
      e.preventDefault();
      var dest = href.length > 1 ? $(href) : null;
      closeTo(function () {
        if (dest && dest.scrollIntoView) {
          dest.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
        }
      });
    });
  }

  /* ---------- Pointer tilt cards ---------- */
  function initTilt() {
    if (!isFine() || prefersReduced()) return;
    $$('[data-tilt]').forEach(function (el) {
      var max = el.classList.contains('service-card') ? 6 : 5.5;
      var rect = null;
      var raf = 0;
      var pending = null;

      function apply() {
        raf = 0;
        if (!pending) return;
        var r = rect || el.getBoundingClientRect();
        var px = clamp((pending.x - r.left) / r.width, 0, 1);
        var py = clamp((pending.y - r.top) / r.height, 0, 1);
        el.style.setProperty('--ry', ((px - 0.5) * 2 * max).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((0.5 - py) * 2 * max).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        pending = null;
      }
      function reset() {
        rect = null;
        pending = null;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
        el.style.setProperty('--mx', '50%');
        el.style.setProperty('--my', '50%');
      }
      el.addEventListener('pointerenter', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        rect = el.getBoundingClientRect();
      });
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        if (!rect) rect = el.getBoundingClientRect();
        pending = { x: e.clientX, y: e.clientY };
        if (!raf) raf = requestAnimationFrame(apply);
      });
      el.addEventListener('pointerleave', reset);
      el.addEventListener('pointercancel', reset);
    });
  }

  /* ---------- Magnetic buttons ---------- */
  function initMagnetic() {
    if (!isFine() || prefersReduced()) return;
    $$('[data-magnetic]').forEach(function (el) {
      var rect = null;
      function reset() {
        rect = null;
        el.style.setProperty('--tx', '0px');
        el.style.setProperty('--ty', '0px');
      }
      el.addEventListener('pointerenter', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        rect = el.getBoundingClientRect();
      });
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        if (!rect) rect = el.getBoundingClientRect();
        var dx = e.clientX - (rect.left + rect.width / 2);
        var dy = e.clientY - (rect.top + rect.height / 2);
        el.style.setProperty('--tx', clamp(dx * 0.22, -7, 7).toFixed(1) + 'px');
        el.style.setProperty('--ty', clamp(dy * 0.3, -6, 6).toFixed(1) + 'px');
      });
      el.addEventListener('pointerleave', reset);
      el.addEventListener('pointercancel', reset);
    });
  }

  /* ---------- FAQ accordion ---------- */
  function initFaq() {
    var items = $$('.faq-item');
    if (!items.length) return;
    items.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (!item.open) return;
        items.forEach(function (other) {
          if (other !== item && other.open) other.open = false;
        });
      });
    });
  }

  /* ---------- Copy e-mail + toast ---------- */
  function showToast(message) {
    var toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-on');
    clearTimeout(toast.__timer);
    toast.__timer = setTimeout(function () { toast.classList.remove('is-on'); }, 2600);
  }

  function initCopyEmail() {
    var btn = $('#copy-email');
    if (!btn) return;
    var label = btn.querySelector('span');
    var iconUse = btn.querySelector('use');
    var idleLabel = label ? label.textContent : '';
    var resetTimer = 0;

    function legacyCopy(text) {
      try {
        var ta = doc.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;font-size:16px';
        (doc.body || doc.documentElement).appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, text.length);
        var ok = doc.execCommand('copy');
        ta.remove();
        return ok;
      } catch (e) { return false; }
    }

    function feedback(ok) {
      clearTimeout(resetTimer);
      if (label) label.textContent = ok ? 'کپی شد' : 'کپی نشد';
      if (ok) {
        btn.classList.add('is-copied');
        if (iconUse) iconUse.setAttribute('href', '#i-check');
        showToast('ایمیل کپی شد: arshiaelyasi2@gmail.com');
      } else {
        showToast('کپی خودکار نشد؛ ایمیل را دستی انتخاب کن.');
      }
      resetTimer = setTimeout(function () {
        btn.classList.remove('is-copied');
        if (label) label.textContent = idleLabel;
        if (iconUse) iconUse.setAttribute('href', '#i-copy');
      }, 2300);
    }

    btn.addEventListener('click', function () {
      var email = btn.getAttribute('data-email') || 'arshiaelyasi2@gmail.com';
      var done = function (ok) { feedback(!!ok); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(
          function () { done(true); },
          function () { done(legacyCopy(email)); }
        );
      } else {
        done(legacyCopy(email));
      }
    });
  }

  /* ---------- Process timeline line fill on scroll ---------- */
  function initProcessLine() {
    var track = $('#process-track');
    var fill = $('#process-line-fill');
    if (!track || !fill) return;
    var ticking = false;
    function update() {
      ticking = false;
      if (prefersReduced()) { track.style.setProperty('--p', '1'); return; }
      var r = track.getBoundingClientRect();
      var vh = window.innerHeight || root.clientHeight;
      var p = clamp((vh * 0.8 - r.top) / (r.height * 0.8 + vh * 0.2), 0, 1);
      track.style.setProperty('--p', p.toFixed(4));
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    if (reduceQuery.addEventListener) {
      reduceQuery.addEventListener('change', function () { if (prefersReduced()) track.style.setProperty('--p', '1'); });
    }
    update();
  }

  /* ---------- Boot ---------- */
  function boot() {
    var modules = [
      initLoader, initHeader, initMenu, initHeroScene, initOrbitParallax,
      initProofVisuals, initReveal, initCounters, initDeck, initOrbitZoom, initTilt,
      initMagnetic, initFaq, initCopyEmail, initProcessLine
    ];
    modules.forEach(function (fn) {
      try { fn(); } catch (err) {
        if (window.console && console.error) console.error('[AE] ' + fn.name + ' failed:', err);
      }
    });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* Global fail-safe: never leave the loader or hidden hero stuck */
  window.addEventListener('load', function () {
    setTimeout(function () {
      if (!root.classList.contains('is-ready')) {
        signalReady();
        if (doc.body) {
          doc.body.classList.remove('is-loading');
          doc.body.classList.add('is-loaded');
        }
      }
      if (!root.classList.contains('loader-done')) root.classList.add('loader-done');
    }, 600);
  });
})();
