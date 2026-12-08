/* Brilliant Stars Academy: site behaviour (every page).
   Header state, mobile menu, gallery filter + lightbox, career panel + application form, and entrance
   animation through Motion's vanilla API (window.Motion from /vendor/motion.js). Content never depends on
   the animation: hidden start states exist only under html.js-motion, which is removed if Motion is absent. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var M = window.Motion;
  var EASE = [0.22, 1, 0.36, 1];
  var canAnimate = !!(M && M.animate && M.inView && doc.classList.contains('js-motion') && !reduced);

  /* ---------- Homepage video hero ----------
     The film is muted, gentle and loops, so it plays even with reduced motion (this school's own PCs report
     reduced motion by default); the pause button stops it, and that choice lasts for the visit.
     While the hero sits under the header, the header turns light-on-dark (html.on-film). */
  var hero = document.querySelector('.video-hero');
  if (hero) {
    var vid = hero.querySelector('video');
    var pauseBtn = hero.querySelector('.video-hero-toggle');
    var portrait = window.matchMedia('(max-width: 767px) and (orientation: portrait)');
    if (vid && portrait.matches) vid.setAttribute('poster', '/videos/home-play-poster-mobile.jpg');
    var store = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } };
    var setPaused = function (p, remember) {
      if (!vid) return;
      if (p) vid.pause(); else { var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); }
      if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', p ? 'true' : 'false'); pauseBtn.setAttribute('aria-label', p ? 'Play the video' : 'Pause the video'); }
      if (remember) store('bsa-hero-paused', p ? '1' : '0');
    };
    if (store('bsa-hero-paused') === '1') setPaused(true);
    if (pauseBtn) pauseBtn.addEventListener('click', function () { setPaused(!vid.paused, true); });
    // Off screen, the film rests (saves battery); it resumes unless the visitor paused it.
    if ('IntersectionObserver' in window && vid) {
      new IntersectionObserver(function (es) {
        if (store('bsa-hero-paused') === '1') return;
        if (es[0].isIntersecting) setPaused(false); else vid.pause();
      }).observe(hero);
    }
    var onFilm = function () { doc.classList.toggle('on-film', hero.getBoundingClientRect().bottom > 72); };
    onFilm();
    window.addEventListener('scroll', onFilm, { passive: true });
    window.addEventListener('resize', onFilm);
  }

  /* ---------- Header: solid once the page has scrolled ---------- */
  var header = document.getElementById('site-header');
  if (header) {
    var solid = function () { header.classList.toggle('is-solid', window.scrollY > 8); };
    solid();
    window.addEventListener('scroll', solid, { passive: true });
  }

  /* ---------- Mobile menu: full-screen pastel sheet ---------- */
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');
  var behind = document.querySelectorAll('main, .footer, .skip-link, .brand');
  function setMenu(open, keepFocus) {
    if (!toggle || !nav) return;
    var wasOpen = nav.classList.contains('open');
    if (open === wasOpen) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('open', open);
    doc.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    behind.forEach(function (el) { if (!header.contains(el)) el.inert = open; });
    if (open) {
      if (canAnimate) {
        // Each link rises out of its own row (the li clips it), then the call to action and details follow.
        M.animate(nav.querySelectorAll('.nav-list a'), { y: ['100%', '0%'] }, { duration: 0.7, ease: EASE, delay: M.stagger(0.06, { startDelay: 0.05 }) });
        M.animate(nav.querySelectorAll('.nav-cta, .nav-extra'), { opacity: [0, 1], y: [12, 0] }, { duration: 0.6, ease: EASE, delay: M.stagger(0.08, { startDelay: 0.35 }) });
      }
      var first = nav.querySelector('a');
      if (first) first.focus({ preventScroll: true });
    } else if (!keepFocus) toggle.focus({ preventScroll: true });
  }
  if (toggle) toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  if (nav) nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false, true); });
  window.addEventListener('resize', function () { if (window.innerWidth >= 1100) setMenu(false, true); });

  // Homepage: the navigation arrives with the open door (journey.js fires bsa:navreveal).
  document.addEventListener('bsa:navreveal', function () {
    if (!canAnimate || window.innerWidth < 1100) return;
    M.animate(document.querySelectorAll('.nav-list li, .nav-cta'), { opacity: [0, 1], y: [-8, 0] }, { duration: 0.6, ease: EASE, delay: M.stagger(0.06, { startDelay: 0.25 }) });
  });

  // In-page links to focusable sections (Skip intro, Explore Our Programs) move focus there too.
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    var target = document.getElementById(a.getAttribute('href').slice(1));
    if (target && target.getAttribute('tabindex') === '-1') setTimeout(function () { target.focus({ preventScroll: true }); }, 0);
  });

  /* ---------- Homepage photo strip: arrow buttons page through it ---------- */
  var strip = document.querySelector('.strip');
  document.querySelectorAll('[data-strip]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!strip) return;
      var dir = parseInt(b.getAttribute('data-strip'), 10);
      strip.scrollBy({ left: dir * Math.max(280, strip.clientWidth * 0.7), behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Gallery: chapter filter + lightbox (arrows, Escape, swipe) ---------- */
  var filter = document.querySelector('.album-filter');
  if (filter) {
    filter.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-filter]');
      if (!b) return;
      var f = b.getAttribute('data-filter');
      filter.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      document.querySelectorAll('.album-chapter').forEach(function (c) {
        c.hidden = f !== 'all' && c.getAttribute('data-chapter') !== f;
        if (!c.hidden) settle(c);
      });
    });
  }
  var lb = document.getElementById('lightbox');
  if (lb && typeof lb.showModal === 'function') {
    var lbImg = lb.querySelector('img'), lbTitle = lb.querySelector('.lb-title'), lbCount = lb.querySelector('.lb-count');
    var list = [], pos = 0, opener = null;
    var show = function (i) {
      pos = (i + list.length) % list.length;
      var b = list[pos], img = b.querySelector('img');
      lbImg.src = b.getAttribute('data-full');
      lbImg.alt = img.alt;
      lbTitle.textContent = b.closest('figure').querySelector('figcaption').lastChild.textContent;
      lbCount.textContent = String(pos + 1).padStart(2, '0') + ' / ' + String(list.length).padStart(2, '0');
      if (canAnimate) M.animate(lbImg, { opacity: [0, 1], scale: [0.98, 1] }, { duration: 0.35, ease: EASE });
    };
    document.addEventListener('click', function (e) {
      var b = e.target.closest('.album-open');
      if (!b) return;
      list = Array.prototype.filter.call(document.querySelectorAll('.album-open'), function (x) { return !x.closest('[hidden]'); });
      opener = b;
      show(list.indexOf(b));
      lb.showModal();
      document.body.style.overflow = 'hidden';
    });
    lb.querySelector('.lb-prev').addEventListener('click', function () { show(pos - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { show(pos + 1); });
    lb.querySelector('.lb-close').addEventListener('click', function () { lb.close(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener('close', function () { document.body.style.overflow = ''; if (opener) opener.focus(); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(pos - 1);
      if (e.key === 'ArrowRight') show(pos + 1);
    });
    var x0 = null;
    lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(pos + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  /* ---------- Career: role panel (details -> application form -> thank you) ---------- */
  // The URL hash names the open role (#lead-educator), so a role can be shared as a link.
  var panel = document.getElementById('role-panel');
  if (panel && typeof panel.showModal === 'function') {
    var details = panel.querySelectorAll('.role-detail');
    var formView = panel.querySelector('.role-form');
    var sentView = panel.querySelector('.role-sent');
    var form = panel.querySelector('.apply-form');
    var position = form.querySelector('input[name="position"]');
    var status = form.querySelector('.apply-status');
    var statusText = status.textContent;
    var current = null, trigger = null;
    var view = function (el) {
      details.forEach(function (d) { d.hidden = d !== el; });
      formView.hidden = el !== formView;
      sentView.hidden = el !== sentView;
      panel.scrollTop = 0;
      var h = el.querySelector('.role-heading');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    };
    var openRole = function (id) {
      var d = panel.querySelector('.role-detail[data-role="' + id + '"]');
      if (!d) return false;
      current = id;
      view(d);
      if (!panel.open) { panel.showModal(); document.body.style.overflow = 'hidden'; }
      if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
      return true;
    };
    document.addEventListener('click', function (e) {
      var a = e.target.closest('.position');
      if (!a) return;
      e.preventDefault();
      trigger = a;
      openRole(a.getAttribute('data-role'));
    });
    panel.addEventListener('click', function (e) {
      if (e.target === panel) return panel.close();
      if (e.target.closest('.role-close')) return panel.close();
      if (e.target.closest('.role-apply')) {
        // The role is already chosen, so it travels in a hidden field rather than a picker.
        position.value = current === 'general' ? 'General application' : panel.querySelector('.role-detail[data-role="' + current + '"] .role-heading').textContent;
        panel.querySelector('.role-form-title').textContent = position.value;
        status.textContent = statusText; status.classList.remove('is-error');
        return view(formView);
      }
      if (e.target.closest('.role-back')) return openRole(current);
      if (e.target.closest('.role-done')) return panel.close();
    });
    panel.addEventListener('close', function () {
      document.body.style.overflow = '';
      history.replaceState(null, '', location.pathname + location.search);
      if (trigger) trigger.focus();
    });
    // Résumé box: show the chosen file's name, reject anything over 10 MB or of the wrong type.
    var drop = form.querySelector('.dropzone');
    var file = drop && drop.querySelector('input[type="file"]');
    var fileLabel = drop && drop.querySelector('.dz-file');
    var checkFile = function () {
      var fl = file.files[0], bad = '';
      if (fl && fl.size > 10 * 1024 * 1024) bad = 'That file is over 10 MB.';
      else if (fl && !/\.(pdf|docx?)$/i.test(fl.name)) bad = 'Please choose a PDF or Word document.';
      file.setCustomValidity(bad);
      drop.classList.toggle('is-invalid', !!bad);
      drop.classList.toggle('has-file', !!fl && !bad);
      fileLabel.textContent = fl ? (bad || fl.name + ' (' + Math.max(1, Math.round(fl.size / 1024)) + ' KB)') : '';
    };
    if (file) {
      file.addEventListener('change', checkFile);
      ['dragenter', 'dragover'].forEach(function (t) { file.addEventListener(t, function () { drop.classList.add('is-over'); }); });
      ['dragleave', 'drop'].forEach(function (t) { file.addEventListener(t, function () { drop.classList.remove('is-over'); }); });
      form.addEventListener('reset', function () { setTimeout(checkFile, 0); });
    }
    // With an endpoint configured, submit in place and show the thank-you view;
    // otherwise let the mailto action open the applicant's email app.
    form.addEventListener('submit', function (e) {
      var endpoint = form.getAttribute('data-endpoint');
      if (!endpoint || !window.fetch) return;
      e.preventDefault();
      form.classList.add('is-sending');
      status.classList.remove('is-error');
      status.textContent = 'Sending your application';
      fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); form.reset(); view(sentView); })
        .catch(function () {
          status.classList.add('is-error');
          status.textContent = 'We could not send that just now. Please try again, or email us directly.';
        })
        .then(function () { form.classList.remove('is-sending'); });
    });
    var fromHash = function () { var id = location.hash.slice(1); if (id) openRole(id); };
    // Back from FormSubmit (/career/?applied=1): show the thank-you, then tidy the address.
    if (/[?&]applied=1/.test(location.search)) {
      history.replaceState(null, '', location.pathname);
      view(sentView); panel.showModal(); document.body.style.overflow = 'hidden';
    } else fromHash();
    window.addEventListener('hashchange', fromHash);
  }

  /* ---------- Entrance animation (Motion) ---------- */
  // Instantly shows anything inside `root` that is still waiting for its entrance.
  function settle(root) {
    root.querySelectorAll('[data-reveal], [data-stagger] > *').forEach(function (el) {
      el.style.opacity = '1'; if (el.firstElementChild) el.firstElementChild.style.clipPath = 'none';
      var img = el.querySelector && el.querySelector('img'); if (img) img.style.transform = 'none';
    });
  }
  if (!canAnimate) { doc.classList.remove('js-motion'); return; }
  window.__bsaMotion = true;
  var inViewOpts = { margin: '0px 0px -12% 0px' };

  // Kinetic headlines: every word rises out of its own mask, a beat apart.
  M.inView('.kinetic', function (el) {
    M.animate(el.querySelectorAll('.w > span'), { y: ['108%', '0%'] }, { duration: 0.95, ease: EASE, delay: M.stagger(0.045) });
  }, inViewOpts);
  // Groups: children settle one after another.
  M.inView('[data-stagger]', function (el) {
    var gap = parseFloat(el.getAttribute('data-stagger')) || 0.07;
    M.animate(Array.prototype.slice.call(el.children), { opacity: [0, 1], y: [20, 0] }, { duration: 0.8, ease: EASE, delay: M.stagger(gap, { startDelay: 0.15 }) });
  }, inViewOpts);
  // Single blocks and photographs. A photograph opens from a soft inset while the image settles from a slight zoom;
  // the pastel shape behind it (the figure's ::before) is never clipped.
  M.inView('[data-reveal]', function (el) {
    if (el.getAttribute('data-reveal') === 'image') {
      var media = el.firstElementChild || el;
      M.animate(media, { clipPath: ['inset(8% 8% 8% 8% round 12px)', 'inset(0% 0% 0% 0% round 12px)'] }, { duration: 1.1, ease: EASE });
      var img = el.querySelector('img');
      if (img && !img.closest('[data-zoom]')) M.animate(img, { scale: [1.08, 1] }, { duration: 1.4, ease: EASE });
    } else {
      M.animate(el, { opacity: [0, 1], y: [20, 0] }, { duration: 0.8, ease: EASE });
    }
  }, inViewOpts);

  /* Scroll-linked depth (Motion scroll(), no scroll listeners). */
  if (M.scroll) {
    // Arriving from the film: the hero photograph eases out of a close-up into its frame.
    document.querySelectorAll('[data-zoom]').forEach(function (el) {
      var img = el.querySelector('img');
      if (!img) return;
      if (el.classList.contains('cover-media')) {
        M.scroll(M.animate(img, { scale: [1, 1.1], y: ['0%', '6%'] }, { ease: 'linear' }), { target: el, offset: ['start start', 'end start'] });
      } else {
        M.scroll(M.animate(img, { scale: [1.18, 1] }, { ease: 'linear' }), { target: el, offset: ['start end', 'start 25%'] });
      }
    });
    // Program stack: each card settles back as the next one slides over it.
    if (window.matchMedia('(min-width: 768px)').matches) {
      var cards = document.querySelectorAll('.stack-card');
      Array.prototype.forEach.call(cards, function (card, i) {
        var next = cards[i + 1];
        if (!next) return;
        M.scroll(M.animate(card.querySelector('.stack-bezel'), { scale: [1, 0.93] }, { ease: 'linear' }), { target: next, offset: ['start end', 'start start'] });
      });
    }
    // Invitation: the two photo columns drift at different speeds.
    document.querySelectorAll('[data-drift]').forEach(function (col) {
      var d = parseFloat(col.getAttribute('data-drift')) || 1;
      M.scroll(M.animate(col, { y: [d * 48, d * -48] }, { ease: 'linear' }), { target: col.closest('section'), offset: ['start end', 'end start'] });
    });
  }
})();
