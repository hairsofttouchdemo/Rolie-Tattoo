/* Rolie Tattoo Studio & Salon — interactions */
(function () {
  'use strict';

  var WHATSAPP_NUMBER = '94712662428';
  var prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Current year in the footer */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* Header state on scroll */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 10);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Mobile navigation */
  var navToggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('primary-nav');
  if (navToggle && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('is-open', open);
      document.body.classList.toggle('nav-open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    navToggle.addEventListener('click', function () {
      setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('click', function (event) {
      if (navToggle.getAttribute('aria-expanded') === 'true' && !nav.contains(event.target) && !navToggle.contains(event.target)) {
        setMenu(false);
      }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        navToggle.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 920) setMenu(false);
    });
  }

  /* Live open / closed status in Sri Lanka time (UTC+5:30) */
  var openStatus = document.getElementById('open-status');
  function updateOpenStatus() {
    if (!openStatus) return;
    try {
      var parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Colombo',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      }).formatToParts(new Date());
      var hour = 0;
      var minute = 0;
      parts.forEach(function (part) {
        if (part.type === 'hour') hour = Number(part.value);
        if (part.type === 'minute') minute = Number(part.value);
      });
      var minutesNow = hour * 60 + minute;
      var isOpen = minutesNow >= 9 * 60 && minutesNow < 23 * 60;
      openStatus.textContent = isOpen ? 'Open now · until 11 PM' : 'Closed · opens 9 AM';
      openStatus.classList.toggle('is-closed', !isOpen);
    } catch (error) {
      openStatus.textContent = 'Open daily until 11 PM';
    }
  }
  updateOpenStatus();
  window.setInterval(updateOpenStatus, 60000);

  /* Reveal sections on scroll (only when motion is allowed).
     A position check also reveals anything a fast scroll skipped past,
     so no section can stay hidden. */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (!prefersReducedMotion && revealEls.length) {
    var revealPending = revealEls.slice();
    var revealTicking = false;
    revealEls.forEach(function (el) { el.classList.add('reveal-init'); });

    var revealOnScroll = function () {
      revealTicking = false;
      var cutoff = window.innerHeight * 0.94;
      revealPending = revealPending.filter(function (el) {
        if (el.getBoundingClientRect().top < cutoff) {
          el.classList.add('is-visible');
          return false;
        }
        return true;
      });
      if (!revealPending.length) {
        window.removeEventListener('scroll', requestReveal);
        window.removeEventListener('resize', requestReveal);
      }
    };
    var requestReveal = function () {
      if (!revealTicking) {
        revealTicking = true;
        window.requestAnimationFrame(revealOnScroll);
      }
    };

    window.addEventListener('scroll', requestReveal, { passive: true });
    window.addEventListener('resize', requestReveal);
    revealOnScroll();
  }

  /* Booking form -> prefilled WhatsApp message */
  var form = document.getElementById('booking-form');
  if (form) {
    var status = document.getElementById('form-status');
    var nameInput = document.getElementById('bf-name');
    var serviceInput = document.getElementById('bf-service');
    var dateInput = document.getElementById('bf-date');
    var timeInput = document.getElementById('bf-time');
    var notesInput = document.getElementById('bf-notes');

    if (dateInput) {
      var today = new Date();
      var localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000);
      dateInput.min = localToday.toISOString().slice(0, 10);
    }

    [nameInput, serviceInput].forEach(function (field) {
      if (!field) return;
      field.addEventListener('input', function () {
        field.classList.remove('is-invalid');
        if (status && status.classList.contains('is-error')) {
          status.textContent = '';
          status.classList.remove('is-error');
        }
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!status || !nameInput || !serviceInput) return;

      var name = nameInput.value.trim();
      if (!name) {
        nameInput.classList.add('is-invalid');
        status.textContent = 'Please add your name so we know who to expect.';
        status.classList.add('is-error');
        nameInput.focus();
        return;
      }

      var lines = ['Hello Rolie Tattoo & Salon! I would like to book an appointment.', ''];
      lines.push('Name: ' + name);
      lines.push('Service: ' + serviceInput.value);

      if (dateInput && dateInput.value) {
        var chosenDate = new Date(dateInput.value + 'T12:00:00');
        if (!isNaN(chosenDate.getTime())) {
          lines.push('Preferred day: ' + chosenDate.toLocaleDateString('en-GB', {
            weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
          }));
        }
      }
      if (timeInput && timeInput.value && timeInput.value !== 'Flexible') {
        lines.push('Preferred time: ' + timeInput.value);
      }
      if (notesInput && notesInput.value.trim()) {
        lines.push('My idea: ' + notesInput.value.trim());
      }
      lines.push('', 'Sent from the Rolie Tattoo website.');

      var url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(lines.join('\n'));
      status.classList.remove('is-error');
      status.textContent = 'Opening WhatsApp with your message…';

      var opened = window.open(url, '_blank');
      if (opened) {
        try { opened.opener = null; } catch (error) { /* ignore */ }
        status.textContent = 'WhatsApp is open in a new tab. Press send there to finish your request.';
      } else {
        status.textContent = 'Opening WhatsApp…';
        window.location.href = url;
      }
    });
  }

  /* Gallery lightbox */
  var dialog = document.getElementById('lightbox');
  var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));

  if (triggers.length) {
    if (dialog && typeof dialog.showModal === 'function') {
      var imageEl = document.getElementById('lightbox-img');
      var captionEl = document.getElementById('lightbox-caption');
      var closeBtn = dialog.querySelector('.lightbox-close');
      var prevBtn = dialog.querySelector('.lightbox-prev');
      var nextBtn = dialog.querySelector('.lightbox-next');
      var activeIndex = 0;
      var items = triggers.map(function (button) {
        var thumb = button.querySelector('img');
        return {
          src: button.getAttribute('data-src') || (thumb ? thumb.src : ''),
          caption: button.getAttribute('data-caption') || '',
          alt: thumb ? thumb.alt : ''
        };
      });

      var render = function (index) {
        activeIndex = (index + items.length) % items.length;
        var item = items[activeIndex];
        imageEl.src = item.src;
        imageEl.alt = item.alt;
        captionEl.textContent = item.caption;
      };

      triggers.forEach(function (button, index) {
        button.addEventListener('click', function () {
          render(index);
          document.body.style.overflow = 'hidden';
          dialog.showModal();
        });
      });

      if (closeBtn) closeBtn.addEventListener('click', function () { dialog.close(); });
      if (prevBtn) prevBtn.addEventListener('click', function () { render(activeIndex - 1); });
      if (nextBtn) nextBtn.addEventListener('click', function () { render(activeIndex + 1); });

      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) dialog.close();
      });
      dialog.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowLeft') render(activeIndex - 1);
        if (event.key === 'ArrowRight') render(activeIndex + 1);
      });
      dialog.addEventListener('close', function () {
        document.body.style.overflow = '';
      });
    } else {
      /* Fallback for browsers without <dialog> */
      triggers.forEach(function (button) {
        button.addEventListener('click', function () {
          var src = button.getAttribute('data-src');
          if (src) window.open(src, '_blank', 'noopener');
        });
      });
    }
  }
})();
