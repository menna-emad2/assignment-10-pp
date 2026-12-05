'use strict';

(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const root = document.documentElement;
  const header = $('#header');

  const store = {
    get(k) { try { return localStorage.getItem(k); } 
    catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } 
    catch {  } },
    remove(k) { try { localStorage.removeItem(k); } 
    catch { } },
  };
  root.style.scrollBehavior = 'smooth';
  root.style.scrollPaddingTop = `${header ? header.offsetHeight : 80}px`;

  const themeBtn = $('#theme-toggle-button');
  const DEFAULT_DARK = root.classList.contains('dark');

  function setTheme(isDark, persist = true) {
    root.classList.toggle('dark', isDark);
    if (themeBtn) themeBtn.setAttribute('aria-pressed', String(isDark));
    if (persist) store.set('theme', isDark ? 'dark' : 'light');
  }

  const savedTheme = store.get('theme');
  setTheme(savedTheme ? savedTheme === 'dark' : DEFAULT_DARK, false);

  themeBtn?.addEventListener('click', () => setTheme(!root.classList.contains('dark')));

  const navLinks = $$('.nav-links a[href^="#"]');
  const spyItems = navLinks
    .map((link) => ({ link, section: $(link.getAttribute('href')) }))
    .filter((i) => i.section);

  const LINK_ON = ['text-primary', 'font-bold'];
  const LINK_OFF = ['text-slate-600', 'dark:text-slate-300'];

  function setActiveLink(activeLink) {
    navLinks.forEach((link) => {
      const on = link === activeLink;
      link.classList.remove(...(on ? LINK_OFF : LINK_ON));
      link.classList.add(...(on ? LINK_ON : LINK_OFF));
      link.classList.toggle('active', on);
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  function updateScrollSpy() {
    if (!spyItems.length) return;
    const y = window.scrollY + (header ? header.offsetHeight : 0) + 120;
    let current = spyItems[0];

    spyItems.forEach((item) => {
      const top = item.section.getBoundingClientRect().top + window.scrollY;
      if (top <= y) current = item;
    });

    const atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (atBottom) current = spyItems[spyItems.length - 1];

    setActiveLink(current.link);
  }

  const filterBtns = $$('.portfolio-filter');
  const items = $$('.portfolio-item');

  const F_ON = ['bg-linear-to-r', 'from-primary', 'to-secondary', 'text-white', 'hover:shadow-lg', 'hover:shadow-primary/50'];
  const F_OFF = ['bg-white', 'dark:bg-slate-800', 'text-slate-600', 'dark:text-slate-300', 'hover:bg-slate-100', 'dark:hover:bg-slate-700', 'border', 'border-slate-300', 'dark:border-slate-700'];

  function filterItems(filter) {
    items.forEach((item) => {
      const match = filter === 'all' || item.dataset.category === filter;
      clearTimeout(item._hideTimer);

      if (match) {
        item.classList.remove('hidden');
        item.style.opacity = '0';
        item.style.transform = 'scale(0.95)';
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            item.style.opacity = '';
            item.style.transform = '';
          })
        );
      } else {
        item.style.opacity = '0';
        item.style.transform = 'scale(0.95)';
        item._hideTimer = setTimeout(() => item.classList.add('hidden'), 300);
      }
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => {
        const on = b === btn;
        b.classList.remove(...(on ? F_OFF : F_ON));
        b.classList.add(...(on ? F_ON : F_OFF));
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      filterItems(btn.dataset.filter);
    });
  });
  (function initCarousel() {
    const track = $('#testimonials-carousel');
    if (!track) return;

    const cards = $$('.testimonial-card', track);
    const nextBtn = $('#next-testimonial');
    const prevBtn = $('#prev-testimonial');
    const firstDot = $('.carousel-indicator');
    const dotsWrap = firstDot?.parentElement;
    const dotTemplate = firstDot?.cloneNode(true);

    const DOT_ON = ['bg-accent'];
    const DOT_OFF = ['bg-slate-400', 'dark:bg-slate-600'];

    let index = 0;
    let timer = null;

    const perView = () => (window.innerWidth >= 1024 ? 3 : window.innerWidth >= 640 ? 2 : 1);
    const maxIndex = () => Math.max(0, cards.length - perView());
    const dirSign = () => (getComputedStyle(track).direction === 'rtl' ? 1 : -1);

    function buildDots() {
      if (!dotsWrap || !dotTemplate) return;
      dotsWrap.innerHTML = '';
      for (let i = 0; i <= maxIndex(); i++) {
        const dot = dotTemplate.cloneNode(true);
        dot.dataset.index = String(i);
        dot.setAttribute('aria-label', `التوصية ${i + 1}`);
        dot.addEventListener('click', () => { goTo(i); restart(); });
        dotsWrap.appendChild(dot);
      }
    }

    function updateDots() {
      $$('.carousel-indicator', dotsWrap || document).forEach((dot, i) => {
        const on = i === index;
        dot.classList.remove(...(on ? DOT_OFF : DOT_ON));
        dot.classList.add(...(on ? DOT_ON : DOT_OFF));
        dot.setAttribute('aria-selected', String(on));
      });
    }

    function goTo(i) {
      const max = maxIndex();
      index = i > max ? 0 : i < 0 ? max : i; 
      track.style.transform = `translateX(${dirSign() * index * (100 / perView())}%)`;
      updateDots();
    }

    const start = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      stop();
      timer = setInterval(() => goTo(index + 1), 5000);
    };
    const stop = () => { clearInterval(timer); timer = null; };
    const restart = () => { stop(); start(); };

    nextBtn?.addEventListener('click', () => { goTo(index + 1); restart(); });
    prevBtn?.addEventListener('click', () => { goTo(index - 1); restart(); });

    const area = track.parentElement;
    area.addEventListener('mouseenter', stop);
    area.addEventListener('mouseleave', start);
    area.addEventListener('focusin', stop);
    area.addEventListener('focusout', start);
    let startX = 0;
    area.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; stop(); }, { passive: true });
    area.addEventListener('touchend', (e) => {
      const diff = (e.changedTouches[0].clientX - startX) * dirSign();
      if (Math.abs(diff) > 50) goTo(diff > 0 ? index + 1 : index - 1);
      start();
    });

    let lastPerView = perView();
    window.addEventListener('resize', () => {
      if (perView() !== lastPerView) {
        lastPerView = perView();
        buildDots();
      }
      goTo(Math.min(index, maxIndex()));
    });

    buildDots();
    goTo(0);
    start();
  })();

  const settingsBtn = $('#settings-toggle');
  const sidebar = $('#settings-sidebar');
  const closeBtn = $('#close-settings');

  function toggleSidebar(open) {
    sidebar.classList.toggle('translate-x-full', !open);
    sidebar.setAttribute('aria-hidden', String(!open));
    settingsBtn.setAttribute('aria-expanded', String(open));
    settingsBtn.style.right = open ? '20rem' : ''; 
    if (open) closeBtn.focus();
    else if (sidebar.contains(document.activeElement)) settingsBtn.focus();
  }

  settingsBtn?.addEventListener('click', () => toggleSidebar(sidebar.getAttribute('aria-hidden') === 'true'));
  closeBtn?.addEventListener('click', () => toggleSidebar(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleSidebar(false); });
  document.addEventListener('click', (e) => {
    
    const path = e.composedPath();
    if (sidebar.getAttribute('aria-hidden') === 'false' && !path.includes(sidebar) && !path.includes(settingsBtn)) {
      toggleSidebar(false);
    }
  });

  const FONTS = ['alexandria', 'tajawal', 'cairo'];
  const DEFAULT_FONT = 'tajawal';
  const fontBtns = $$('.font-option');

  function applyFont(name, persist = true) {
    if (!FONTS.includes(name)) name = DEFAULT_FONT;
    FONTS.forEach((f) => document.body.classList.toggle(`font-${f}`, f === name));
    fontBtns.forEach((btn) => {
      const on = btn.dataset.font === name;
      btn.classList.toggle('active', on);
      btn.classList.toggle('border-primary', on);
      btn.setAttribute('aria-checked', String(on));
    });
    if (persist) store.set('font', name);
  }
  fontBtns.forEach((btn) => btn.addEventListener('click', () => applyFont(btn.dataset.font)));

  const cs = getComputedStyle(root);
  const readVar = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;

  const COLOR_THEMES = [
    { id: 'default', name: 'الافتراضي', primary: readVar('--color-primary', '#6366f1'), secondary: readVar('--color-secondary', '#8b5cf6'), accent: readVar('--color-accent', '#ec4899') },
    { id: 'emerald', name: 'زمردي', primary: '#10b981', secondary: '#14b8a6', accent: '#84cc16' },
    { id: 'rose', name: 'وردي', primary: '#f43f5e', secondary: '#ec4899', accent: '#f97316' },
    { id: 'sky', name: 'سماوي', primary: '#0ea5e9', secondary: '#6366f1', accent: '#06b6d4' },
    { id: 'amber', name: 'كهرماني', primary: '#f59e0b', secondary: '#ef4444', accent: '#eab308' },
    { id: 'violet', name: 'بنفسجي', primary: '#8b5cf6', secondary: '#d946ef', accent: '#6366f1' },
    { id: 'teal', name: 'تركواز', primary: '#14b8a6', secondary: '#0ea5e9', accent: '#22c55e' },
    { id: 'orange', name: 'برتقالي', primary: '#f97316', secondary: '#f43f5e', accent: '#facc15' },
  ];

  const colorsGrid = $('#theme-colors-grid');
  const metaTheme = $('meta[name="theme-color"]');

  function renderColors(activeId) {
    colorsGrid.innerHTML = '';
    COLOR_THEMES.forEach((t) => {
      const on = t.id === activeId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = t.name;
      btn.setAttribute('aria-label', t.name);
      btn.setAttribute('aria-pressed', String(on));
      btn.style.cssText = [
        'height:44px',
        'border-radius:12px',
        `background:linear-gradient(135deg, ${t.primary}, ${t.secondary}, ${t.accent})`,
        `border:3px solid ${on ? 'currentColor' : 'transparent'}`,
        `box-shadow:${on ? `0 0 0 2px ${t.primary}` : 'none'}`,
        'cursor:pointer',
        'transition:transform .2s',
      ].join(';');
      btn.addEventListener('mouseenter', () => { btn.style.transform = 'scale(1.1)'; });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
      btn.addEventListener('click', () => applyColor(t.id));
      colorsGrid.appendChild(btn);
    });
  }

  function applyColor(id, persist = true) {
    const t = COLOR_THEMES.find((x) => x.id === id) || COLOR_THEMES[0];
    ['primary', 'secondary', 'accent'].forEach((k) => {
      if (t.id === 'default') root.style.removeProperty(`--color-${k}`);
      else root.style.setProperty(`--color-${k}`, t[k]);
    });
    metaTheme?.setAttribute('content', t.primary);
    renderColors(t.id);
    if (persist) store.set('color', t.id);
  }

  $('#reset-settings')?.addEventListener('click', () => {
    ['theme', 'font', 'color'].forEach(store.remove);
    setTheme(DEFAULT_DARK, false);
    applyFont(DEFAULT_FONT, false);
    applyColor('default', false);
  });

  applyFont(store.get('font') || DEFAULT_FONT, false);
  applyColor(store.get('color') || 'default', false);

  const topBtn = $('#scroll-to-top');

  function toggleTopBtn() {
    const show = window.scrollY > 400;
    
    topBtn.style.opacity = show ? '1' : '';
    topBtn.style.visibility = show ? 'visible' : '';
  }
  topBtn?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    
  const selects = $$('.custom-select');

  function setSelectOpen(sel, open) {
    const list = $('.custom-options', sel.closest('.custom-select-wrapper'));
    list.classList.toggle('hidden', !open);
    sel.setAttribute('aria-expanded', String(open));
    const icon = $('i', sel);
    if (icon) icon.style.transform = open ? 'rotate(180deg)' : '';
  }

  selects.forEach((sel) => {
    const wrap = sel.closest('.custom-select-wrapper');
    const text = $('.selected-text', sel);

    sel.addEventListener('click', () => {
      const willOpen = sel.getAttribute('aria-expanded') !== 'true';
      selects.forEach((s) => setSelectOpen(s, false));
      setSelectOpen(sel, willOpen);
    });
    sel.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel.click(); }
      if (e.key === 'Escape') setSelectOpen(sel, false);
    });

    $$('.custom-option', wrap).forEach((opt) => {
      opt.addEventListener('click', () => {
        text.textContent = opt.dataset.value;
        text.classList.remove('text-slate-500', 'dark:text-slate-400');
        sel.dataset.value = opt.dataset.value;
        setSelectOpen(sel, false);
      });
    });
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.custom-select-wrapper')) selects.forEach((s) => setSelectOpen(s, false));
  });

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateScrollSpy();
      toggleTopBtn();
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  onScroll();
})();