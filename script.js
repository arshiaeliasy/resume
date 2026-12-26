/* Arshia Elyasi — Work Folio 2026
   Interaction layer: navigation, 3D parallax, coverflow deck, reveals, copy-email. */
(function () {
  'use strict';

  var doc = document.documentElement;
  doc.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var faDigits = function (value) {
    return String(value).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.charAt(Number(d)); });
  };

  /* ---------- Header: progress bar & scrolled state ---------- */
  var header = $('#site-header');
  var progress = $('#scroll-progress');
  var scrollTicking = false;

  function updateScrollUI() {
    scrollTicking = false;
    var y = window.pageYOffset || doc.scrollTop || 0;
    if (header) header.classList.toggle('is-scrolled', y > 12);
    if (progress) {
      var max = doc.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progress.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
  }
  window.addEventListener('scroll', function () {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  }, { passive: true });
  window.addEventListener('resize', updateScrollUI);
  updateScrollUI();

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('#menu-btn');
  var mobileMenu = $('#mobile-menu');

  function isMenuOpen() {
    return !!menuBtn && menuBtn.getAttribute('aria-expanded') === 'true';
  }

  function setMenu(open, restoreFocus) {
    if (!menuBtn || !mobileMenu) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'بستن فهرست' : 'باز کردن فهرست');
    mobileMenu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    if (open) {
      var first = $('a[href]', mobileMenu);
      if (first) first.focus({ preventScroll: true });
    } else if (restoreFocus) {
      menuBtn.focus({ preventScroll: true });
    }
  }

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', function () { setMenu(!isMenuOpen(), true); });

    mobileMenu.addEventListener('click', function (event) {
      if (event.target.closest('a[href]')) setMenu(false, false);
    });

    document.addEventListener('keydown', function (event) {
      if (!isMenuOpen()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenu(false, true);
        return;
      }
      if (event.key === 'Tab') {
        var focusables = $$('a[href], button:not([disabled])', mobileMenu).filter(function (el) {
          return el.offsetWidth > 0 || el.offsetHeight > 0 || el === document.activeElement;
        });
        if (!focusables.length) return;
        var firstEl = focusables[0];
        var lastEl = focusables[focusables.length - 1];
        if (event.shiftKey && (document.activeElement === firstEl || document.activeElement === menuBtn)) {
          event.preventDefault();
          lastEl.focus();
        } else if (!event.shiftKey && document.activeElement === lastEl) {
          event.preventDefault();
          focusables[0].focus();
        } else if (document.activeElement === menuBtn && !event.shiftKey) {
          event.preventDefault();
          firstEl.focus();
        }
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1040 && isMenuOpen()) setMenu(false, false);
    });
  }

  /* ---------- Hero: pointer-driven 3D parallax ---------- */
  var hero = $('.hero');
  var heroDeck = $('#hero-deck');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  if (hero && heroDeck && finePointer.matches) {
    var heroRaf = 0;
    var targetX = 0;
    var targetY = 0;

    var applyHeroTilt = function () {
      heroRaf = 0;
      heroDeck.style.setProperty('--px', targetX.toFixed(3));
      heroDeck.style.setProperty('--py', targetY.toFixed(3));
    };

    hero.addEventListener('pointermove', function (event) {
      if (reduceMotion.matches) return;
      var rect = hero.getBoundingClientRect();
      targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      if (!heroRaf) heroRaf = window.requestAnimationFrame(applyHeroTilt);
    });

    hero.addEventListener('pointerleave', function () {
      targetX = 0;
      targetY = 0;
      if (!heroRaf) heroRaf = window.requestAnimationFrame(applyHeroTilt);
    });
  }

  /* ---------- Selected work: 3D coverflow deck ---------- */
  var deck = $('[data-deck]');

  if (deck) {
    var viewport = $('#deck-viewport', deck);
    var cards = $$('.project-card', deck);
    var tabs = $$('.deck-tab', deck);
    var prevBtn = $('#deck-prev', deck);
    var nextBtn = $('#deck-next', deck);
    var currentEl = $('#deck-current', deck);
    var liveEl = $('#deck-live', deck);
    var total = cards.length;
    var current = 0;

    var renderDeck = function (announce) {
      cards.forEach(function (card, i) {
        var offset = i - current;
        var x = -offset;
        var ax = Math.abs(x);
        card.style.setProperty('--x', String(x));
        card.style.setProperty('--ax', String(Math.min(ax, 5)));
        card.style.setProperty('--hx', '0');
        card.style.setProperty('--hy', '0');
        card.classList.toggle('is-active', offset === 0);
        card.classList.toggle('is-far', ax > 2);
        if (offset === 0) {
          card.removeAttribute('inert');
          card.removeAttribute('aria-hidden');
        } else {
          card.setAttribute('inert', '');
          card.setAttribute('aria-hidden', 'true');
        }
      });

      tabs.forEach(function (tab, i) {
        if (i === current) tab.setAttribute('aria-current', 'true');
        else tab.removeAttribute('aria-current');
      });

      if (currentEl) currentEl.textContent = (current + 1 < 10 ? '0' : '') + (current + 1);

      if (announce !== false && liveEl) {
        var title = cards[current].getAttribute('data-title') || '';
        liveEl.textContent = 'پروژه‌ی ' + faDigits(current + 1) + ' از ' + faDigits(total) + ': ' + title;
      }
    };

    var goTo = function (index, announce) {
      var next = ((index % total) + total) % total;
      if (next === current) return;
      current = next;
      renderDeck(announce);
    };

    if (prevBtn) prevBtn.addEventListener('click', function () { goTo(current - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goTo(current + 1); });

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var target = parseInt(tab.getAttribute('data-goto'), 10);
        goTo(isNaN(target) ? tabs.indexOf(tab) : target);
      });
    });

    if (viewport) {
      viewport.addEventListener('keydown', function (event) {
        var fromCard = !!event.target.closest('.project-card');
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          goTo(current + 1);
          if (fromCard) viewport.focus({ preventScroll: true });
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          goTo(current - 1);
          if (fromCard) viewport.focus({ preventScroll: true });
        } else if (event.key === 'Home') {
          event.preventDefault();
          goTo(0);
          if (fromCard) viewport.focus({ preventScroll: true });
        } else if (event.key === 'End') {
          event.preventDefault();
          goTo(total - 1);
          if (fromCard) viewport.focus({ preventScroll: true });
        }
      });

      /* Pointer drag / swipe */
      var drag = null;
      var suppressClick = false;

      var endDrag = function (event) {
        if (!drag || event.pointerId !== drag.id) return;
        var dx = event.clientX - drag.x;
        var dy = event.clientY - drag.y;
        var moved = drag.moved || (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy));
        drag = null;
        viewport.classList.remove('is-dragging');
        viewport.style.setProperty('--drag-x', '0px');
        if (!moved) return;
        suppressClick = true;
        window.setTimeout(function () { suppressClick = false; }, 90);
        if (dx < -44) goTo(current + 1);
        else if (dx > 44) goTo(current - 1);
      };

      var cancelDrag = function () {
        drag = null;
        viewport.classList.remove('is-dragging');
        viewport.style.setProperty('--drag-x', '0px');
      };

      /* Native image/link dragging would cancel the pointer gesture mid-swipe. */
      viewport.addEventListener('dragstart', function (event) { event.preventDefault(); });

      viewport.addEventListener('pointerdown', function (event) {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        drag = { x: event.clientX, y: event.clientY, id: event.pointerId, moved: false };
        viewport.classList.add('is-dragging');
      });

      viewport.addEventListener('pointermove', function (event) {
        if (!drag || event.pointerId !== drag.id) return;
        var dx = event.clientX - drag.x;
        var dy = event.clientY - drag.y;
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) drag.moved = true;
        if (drag.moved && !reduceMotion.matches) {
          /* Follow the pointer with a soft rubber-band so the deck feels physical while dragging. */
          var pull = Math.max(-112, Math.min(112, dx * 0.42));
          viewport.style.setProperty('--drag-x', pull.toFixed(1) + 'px');
        }
      });

      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', cancelDrag);

      viewport.addEventListener('click', function (event) {
        if (!suppressClick) return;
        event.preventDefault();
        event.stopPropagation();
        suppressClick = false;
      }, true);
    }

    /* Hover depth: the active card's screenshot drifts against its text as the pointer moves. */
    if (viewport && finePointer.matches && !reduceMotion.matches) {
      var hoverRaf = 0;
      var hx = 0;
      var hy = 0;

      var applyHover = function () {
        hoverRaf = 0;
        var active = cards[current];
        if (!active) return;
        active.style.setProperty('--hx', hx.toFixed(3));
        active.style.setProperty('--hy', hy.toFixed(3));
      };

      viewport.addEventListener('pointermove', function (event) {
        if (event.pointerType !== 'mouse' || viewport.classList.contains('is-dragging')) return;
        var active = cards[current];
        if (!active) return;
        var rect = active.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        hx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2));
        hy = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2));
        if (!hoverRaf) hoverRaf = window.requestAnimationFrame(applyHover);
      });

      viewport.addEventListener('pointerleave', function () {
        hx = 0;
        hy = 0;
        if (!hoverRaf) hoverRaf = window.requestAnimationFrame(applyHover);
      });
    }

    renderDeck(false);
  }

  /* ---------- Scroll reveals ----------
     Elements reveal as soon as their top edge crosses the lower 6% of the viewport.
     Anything already above that line (fast anchor jumps, browser find, restored scroll)
     is revealed too, so a section can never stay invisible after being skipped past. */
  var reveals = $$('.reveal');

  if (reveals.length) {
    if (reduceMotion.matches) {
      reveals.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
      var revealTicking = false;
      var revealPending = reveals.slice();

      var checkReveals = function () {
        revealTicking = false;
        var limit = window.innerHeight * 0.94;
        var revealedNow = 0;
        revealPending = revealPending.filter(function (el) {
          if (el.getBoundingClientRect().top >= limit) return true;
          /* Grids already carry their own stagger in CSS; other lists get a small sequence. */
          if (!el.matches('.impact-item, .service, .step')) {
            var stepDelay = Math.min(revealedNow, 5) * 65;
            if (stepDelay) el.style.setProperty('--d', stepDelay + 'ms');
            revealedNow += 1;
          }
          el.classList.add('is-visible');
          return false;
        });
      };

      var queueRevealCheck = function () {
        if (revealTicking) return;
        revealTicking = true;
        window.requestAnimationFrame(checkReveals);
      };

      window.addEventListener('scroll', queueRevealCheck, { passive: true });
      window.addEventListener('resize', queueRevealCheck);
      window.addEventListener('load', queueRevealCheck);
      window.addEventListener('pageshow', queueRevealCheck);
      queueRevealCheck();
    }
  }

  /* ---------- Number count-up (hero proof + proof section) ---------- */
  var counters = $$('[data-count]');

  if (counters.length && !reduceMotion.matches && 'IntersectionObserver' in window) {
    var formatFaNumber = function (value, decimals) {
      var parts = value.toFixed(decimals).split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u066C');
      return parts.join('\u066B').replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.charAt(Number(d)); });
    };

    counters.forEach(function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      if (isNaN(target)) return;
      var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10) || 0;
      var suffix = '';
      for (var i = 0; i < el.children.length; i++) suffix += el.children[i].outerHTML;
      var startFrom = formatFaNumber(0, decimals);
      var endText = formatFaNumber(target, decimals);
      var started = false;

      el.innerHTML = startFrom + suffix;

      var run = function () {
        if (started) return;
        started = true;
        var startTime = null;
        var duration = 1350;
        var tick = function (now) {
          if (startTime === null) startTime = now;
          var t = Math.min(1, (now - startTime) / duration);
          var eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
          el.innerHTML = formatFaNumber(target * eased, decimals) + suffix;
          if (t < 1) {
            window.requestAnimationFrame(tick);
          } else {
            el.innerHTML = endText + suffix;
          }
        };
        window.requestAnimationFrame(tick);
      };

      var host = el.closest('.reveal') || el;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          io.disconnect();
          /* Let the hero content finish its entrance before its numbers start moving. */
          window.setTimeout(run, el.closest('.hero') ? 950 : 140);
        });
      }, { threshold: 0.05 });
      io.observe(host);
    });
  }

  /* ---------- Magnetic buttons (fine pointers only) ---------- */
  var magnets = $$('.btn, .header-cta, .cc-copy, .deck-arrow, .to-top');

  if (magnets.length && finePointer.matches && !reduceMotion.matches) {
    magnets.forEach(function (el) {
      var magRaf = 0;
      var magX = 0;
      var magY = 0;

      var applyMagnet = function () {
        magRaf = 0;
        el.style.setProperty('--mag-x', magX.toFixed(2) + 'px');
        el.style.setProperty('--mag-y', magY.toFixed(2) + 'px');
      };

      el.addEventListener('pointermove', function (event) {
        if (event.pointerType !== 'mouse') return;
        var rect = el.getBoundingClientRect();
        /* getBoundingClientRect includes the current translate; remove it to keep the pull stable. */
        var cx = rect.left + rect.width / 2 - magX;
        var cy = rect.top + rect.height / 2 - magY;
        magX = Math.max(-5, Math.min(5, (event.clientX - cx) * 0.22));
        magY = Math.max(-4, Math.min(4, (event.clientY - cy) * 0.3));
        if (!magRaf) magRaf = window.requestAnimationFrame(applyMagnet);
      });

      el.addEventListener('pointerleave', function () {
        magX = 0;
        magY = 0;
        if (!magRaf) magRaf = window.requestAnimationFrame(applyMagnet);
      });
    });
  }

  /* ---------- FAQ: only one answer open at a time ---------- */
  var faqList = $('.faq-list');

  if (faqList) {
    var faqItems = $$('.faq-item', faqList);

    faqList.addEventListener('toggle', function (event) {
      var opened = event.target;
      if (!opened || !opened.open || !opened.classList || !opened.classList.contains('faq-item')) return;
      faqItems.forEach(function (item) {
        if (item !== opened && item.open) item.open = false;
      });
    }, true);
  }

  /* ---------- Toast + copy e-mail ---------- */
  var toast = $('#toast');
  var toastTimer = 0;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('is-visible'); }, 2600);
  }

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.setAttribute('aria-hidden', 'true');
    area.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;';
    document.body.appendChild(area);
    var selection = document.getSelection();
    var previous = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
    area.select();
    area.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
    document.body.removeChild(area);
    if (previous && selection) {
      selection.removeAllRanges();
      selection.addRange(previous);
    }
    return ok;
  }

  var copyBtn = $('#copy-email');

  if (copyBtn) {
    var copyLabel = $('span', copyBtn);
    var copyReset = 0;
    var copyDefault = copyLabel ? copyLabel.textContent : '';

    var markCopied = function () {
      copyBtn.classList.add('is-copied');
      if (copyLabel) copyLabel.textContent = 'کپی شد';
      window.clearTimeout(copyReset);
      copyReset = window.setTimeout(function () {
        copyBtn.classList.remove('is-copied');
        if (copyLabel) copyLabel.textContent = copyDefault;
      }, 2400);
    };

    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email') || 'arshiaelyasi2@gmail.com';
      var done = function () {
        markCopied();
        showToast('ایمیل کپی شد؛ حالا می‌توانی بچسبانی.');
      };
      var failed = function () {
        if (legacyCopy(email)) {
          done();
        } else {
          showToast('کپی خودکار ممکن نشد؛ ایمیل را دستی انتخاب کن.');
        }
      };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(done).catch(failed);
      } else {
        failed();
      }
    });
  }
})();
