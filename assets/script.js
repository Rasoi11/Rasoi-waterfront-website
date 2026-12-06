/* Rasoi Waterfront — minimal interactions */
(function () {
  'use strict';

  // Current year in footer
  const yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();

  // "Open today" line in the utility bar — worked out from UK time so it is
  // right whatever timezone the visitor is in. Keep in sync with the hours in the footer and christmas.html.
  const openEl = document.querySelector('[data-open-today]');
  if (openEl) {
    // Weekly kitchen hours (end = last food orders), 0 = Sunday. 'HH:MM'. Empty = closed.
    const WEEK = {
      0: [['12:00', '15:00'], ['17:00', '22:00']],
      1: [['12:00', '15:00'], ['17:00', '22:00']],
      2: [['12:00', '15:00'], ['17:00', '22:00']],
      3: [['12:00', '15:00'], ['17:00', '22:00']],
      4: [['12:00', '15:00'], ['17:00', '22:00']],
      5: [['12:00', '15:00'], ['17:00', '23:00']],
      6: [['12:00', '15:00'], ['17:00', '23:00']]
    };
    // Date-specific overrides (YYYY-MM-DD). These win over the weekly hours.
    const SPECIAL = {};
    SPECIAL['2026-12-24'] = [['12:00', '22:00']];
    SPECIAL['2026-12-25'] = [];
    SPECIAL['2026-12-26'] = [['12:00', '15:00'], ['17:00', '23:00']];
    SPECIAL['2026-12-31'] = [['12:00', '23:00']];
    SPECIAL['2027-01-01'] = [['17:00', '23:00']];

    const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const pad = n => String(n).padStart(2, '0');
    const fmt = t => {
      let [h, m] = t.split(':').map(Number);
      const ap = h >= 12 ? 'pm' : 'am';
      h = h % 12 || 12;
      return m ? h + ':' + pad(m) + ap : h + ap;
    };
    const fmtRange = ([a, b]) => {
      const fa = fmt(a), fb = fmt(b);
      // "5–9pm" when both ends share am/pm, else "11am–3pm"
      return fa.slice(-2) === fb.slice(-2) ? fa.slice(0, -2) + '–' + fb : fa + '–' + fb;
    };
    const fmtDay = slots => slots.map(fmtRange).join(' · ');

    // Current date/time in the UK
    const parts = {};
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).forEach(p => { parts[p.type] = p.value; });
    const today = new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day));
    const nowMins = +parts.hour * 60 + +parts.minute;
    const toMins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

    const hoursFor = date => {
      const key = date.getUTCFullYear() + '-' + pad(date.getUTCMonth() + 1) + '-' + pad(date.getUTCDate());
      return key in SPECIAL ? SPECIAL[key] : WEEK[date.getUTCDay()];
    };

    const todays = hoursFor(today);
    const current = todays.find(([o, c]) => toMins(o) <= nowMins && nowMins < toMins(c));
    const nextToday = todays.find(([o]) => toMins(o) > nowMins);
    let text;
    if (current) {
      text = 'Kitchen open · Last orders ' + fmt(current[1]);
    } else if (nextToday) {
      text = 'Food today from ' + fmt(nextToday[0]) + ' · Last orders ' + fmt(nextToday[1]);
    } else {
      // Kitchen done for today — show the next day we serve food.
      for (let i = 1; i <= 14; i++) {
        const d = new Date(today.getTime() + i * 864e5);
        const h = hoursFor(d);
        if (!h.length) continue;
        const label = i === 1 ? 'tomorrow' : DAYS[d.getUTCDay()];
        text = (todays.length ? 'Kitchen closed' : 'Closed today') + ' · Food from ' + fmt(h[0][0]) + ' ' + label;
        break;
      }
    }
    if (text) openEl.textContent = text;
  }

  // Mobile nav toggle
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('primary-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.classList.toggle('is-active', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    // close on link click (mobile)
    nav.querySelectorAll('a').forEach(a =>
      a.addEventListener('click', () => {
        nav.classList.remove('is-open');
        toggle.classList.remove('is-active');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      })
    );
  }

  // Sticky header shadow on scroll
  const header = document.getElementById('site-header');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
    document.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Menu page — tab switching
  const menuTabs = document.querySelectorAll('.menu-tab');
  const menuPanes = document.querySelectorAll('.menu-pane');
  if (menuTabs.length && menuPanes.length) {
    const activate = (target, forceScroll) => {
      menuTabs.forEach(b => {
        const on = b.dataset.target === target;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      // Keep the active tab visible in the (horizontally scrolling) tab bar.
      const list = document.querySelector('.menu-tabs__list');
      const btn = document.querySelector('.menu-tab[data-target="' + target + '"]');
      if (list && btn && list.scrollWidth > list.clientWidth) {
        const lr = list.getBoundingClientRect(), br = btn.getBoundingClientRect();
        list.scrollTo({ left: list.scrollLeft + br.left - lr.left - (lr.width - br.width) / 2, behavior: 'smooth' });
      }
      menuPanes.forEach(p => {
        const on = p.id === target;
        p.classList.toggle('is-active', on);
        if (on) {
          p.removeAttribute('hidden');
        } else {
          p.setAttribute('hidden', '');
        }
      });
      // Smoothly bring the menu section into view (without jumping past header).
      if (forceScroll || window.scrollY > 200) {
        const sec = document.querySelector('.menu-section');
        if (sec) {
          const headerH = (document.getElementById('site-header') || {}).offsetHeight || 0;
          const tabsH = (document.querySelector('.menu-tabs') || {}).offsetHeight || 0;
          const y = sec.getBoundingClientRect().top + window.scrollY - headerH - tabsH - 16;
          window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
      }
    };
    menuTabs.forEach(btn => {
      btn.addEventListener('click', () => activate(btn.dataset.target));
    });
    // Hash-link support — e.g. /menus.html#cocktails or /christmas.html#nye-dinner
    // opens that pane, on page load and when the hash changes on the same page.
    const paneFromHash = (hash) => {
      const id = decodeURIComponent((hash || '').replace('#', ''));
      if (!id) return null;
      const pane = document.getElementById(id);
      return pane && pane.classList.contains('menu-pane') ? id : null;
    };
    const initial = paneFromHash(location.hash);
    if (initial) activate(initial, true);
    window.addEventListener('hashchange', () => {
      const id = paneFromHash(location.hash);
      if (id) activate(id, true);
    });
    // Re-clicking a link to the hash that's already in the URL fires no
    // hashchange, so handle same-page pane links directly too.
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href*="#"]');
      if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return;
      const id = paneFromHash(a.hash);
      if (!id || a.hash !== location.hash) return;
      e.preventDefault();
      activate(id, true);
    });
  }

  // Christmas popup — shows once per visit, right on landing (before a
  // fast "Book" click can carry someone off to SevenRooms unseen).
  // Skipped on the Christmas page itself, since the visitor is already there.
  (function () {
    if (/(^|\/)christmas\.html$/.test(location.pathname)) return;

    var SEEN_KEY = 'rasoiXmasPopupSeen';
    var alreadySeen = false;
    try { alreadySeen = sessionStorage.getItem(SEEN_KEY) === '1'; } catch (e) { /* storage unavailable — show anyway */ }
    if (alreadySeen) return;

    setTimeout(function () {
      try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* ignore */ }

      var overlay = document.createElement('div');
      overlay.className = 'xmas-popup-overlay';
      overlay.innerHTML =
        '<div class="xmas-popup" role="dialog" aria-modal="true" aria-labelledby="xmas-popup-title">' +
          '<button type="button" class="xmas-popup__close" aria-label="Close">&times;</button>' +
          '<div class="xmas-popup__panels">' +
            '<div class="xmas-popup__media"><img src="assets/images/christmas-team.jpg" alt="" /></div>' +
            '<div class="xmas-popup__body">' +
              '<p class="eyebrow">Christmas 2026</p>' +
              '<h2 id="xmas-popup-title" class="display">A very Rasoi <em>Christmas.</em></h2>' +
              '<p>Join us this festive season for our Christmas set lunch, set dinner and cocktails, plus our New Year’s Eve set menus for lunch and dinner.</p>' +
              '<a href="christmas.html" class="btn btn--christmas xmas-popup__cta">See our Christmas menu</a>' +
              '<button type="button" class="xmas-popup__dismiss">No thanks</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(overlay);
      document.body.classList.add('xmas-popup-open');
      requestAnimationFrame(function () { overlay.classList.add('is-visible'); });

      var closeBtn = overlay.querySelector('.xmas-popup__close');
      var dismissBtn = overlay.querySelector('.xmas-popup__dismiss');
      closeBtn.focus();

      function close() {
        overlay.classList.remove('is-visible');
        document.body.classList.remove('xmas-popup-open');
        document.removeEventListener('keydown', onKeydown);
        setTimeout(function () { overlay.remove(); }, 350);
      }
      function onKeydown(e) {
        if (e.key === 'Escape') close();
      }
      closeBtn.addEventListener('click', close);
      dismissBtn.addEventListener('click', close);
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) close();
      });
      document.addEventListener('keydown', onKeydown);
    }, 250);
  })();

  // Content is always visible. We reserve reveal animations for the manual
  // `.reveal` class only, avoiding flash-of-invisible-content on fast scroll.
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0.05 });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-visible'));
  }
})();
