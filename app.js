/**
 * Ular Ular guide page interactions:
 * 1. Night mode toggle (saved in localStorage)
 * 2. "Start Here" checklist with progress + saved state
 * 3. Flowchart tab switcher (Main flow / Question flow)
 * 4. A-Z timeline phase filter
 * 5. Nav active-state on scroll
 */
(function () {
  'use strict';

  // ---------- Night mode ----------
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const THEME_KEY = 'ular-theme';

  function getPreferredTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) { /* ignore */ }
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (!themeBtn) return;
    const isDark = theme === 'dark';
    themeBtn.setAttribute('aria-pressed', String(isDark));
    themeBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to night mode');
    themeBtn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to night mode');
    const icon = themeBtn.querySelector('.toggle-icon');
    const text = themeBtn.querySelector('.toggle-text');
    if (icon) icon.textContent = isDark ? '☀️' : '🌙';
    if (text) text.textContent = isDark ? 'Light mode' : 'Night mode';
  }

  applyTheme(getPreferredTheme());

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
    });
  }

  // ---------- "Do this first" checklist ----------
  const checks = Array.from(document.querySelectorAll('.todo-check[data-task]'));
  const progressFill = document.getElementById('progress-fill');
  const progressText = document.getElementById('progress-text');
  const progressPct = document.getElementById('progress-pct');
  const progressBar = document.getElementById('progress-bar');
  const resetBtn = document.getElementById('reset-checklist');
  const CHECK_KEY = 'ular-checklist-v1';

  function loadChecks() {
    try {
      const raw = localStorage.getItem(CHECK_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function saveChecks(state) {
    try { localStorage.setItem(CHECK_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function updateProgress() {
    const total = checks.length;
    const done = checks.filter((c) => c.checked).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    if (progressFill) progressFill.style.width = pct + '%';
    if (progressText) progressText.textContent = done + ' of ' + total + ' done';
    if (progressPct) progressPct.textContent = pct + '%';
    if (progressBar) {
      progressBar.setAttribute('aria-valuenow', String(pct));
      progressBar.setAttribute('aria-valuemax', '100');
    }
    checks.forEach((c) => {
      const item = c.closest('.todo-item');
      if (item) item.classList.toggle('done', c.checked);
    });
  }

  if (checks.length) {
    const state = loadChecks();
    checks.forEach((c) => {
      const key = c.dataset.task;
      c.checked = !!state[key];
      c.addEventListener('change', function () {
        const current = loadChecks();
        current[key] = c.checked;
        saveChecks(current);
        updateProgress();
      });
    });
    updateProgress();
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      checks.forEach((c) => { c.checked = false; });
      saveChecks({});
      updateProgress();
    });
  }

  // ---------- Tabs (flowchart + mode switcher) ----------
  // Each .flow-tabs group controls only the panels listed in its buttons' aria-controls.
  const tabGroups = Array.from(document.querySelectorAll('[role="tablist"]'));

  tabGroups.forEach((group) => {
    const tabs = Array.from(group.querySelectorAll('.flow-tab[data-flow]'));
    if (!tabs.length) return;
    const panels = tabs
      .map((tab) => document.getElementById(tab.getAttribute('aria-controls')))
      .filter(Boolean);

    function activate(panelId) {
      tabs.forEach((tab) => {
        const isActive = tab.dataset.flow === panelId;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', String(isActive));
        tab.setAttribute('tabindex', isActive ? '0' : '-1');
      });
      panels.forEach((panel) => {
        panel.classList.toggle('active', panel.id === panelId);
      });
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab.dataset.flow));
      tab.addEventListener('keydown', (e) => {
        let next = -1;
        if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
        if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabs.length - 1;
        if (next !== -1) {
          e.preventDefault();
          tabs[next].focus();
          activate(tabs[next].dataset.flow);
        }
      });
    });
  });

  // ---------- A-Z phase filter ----------
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn[data-filter]'));
  const steps = Array.from(document.querySelectorAll('.step[data-phase]'));
  const countEl = document.getElementById('timeline-count');

  function applyFilter(filter) {
    filterBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    let visible = 0;
    steps.forEach((step) => {
      const match = filter === 'all' || step.dataset.phase === filter;
      step.classList.toggle('hidden', !match);
      if (match) visible++;
    });
    if (countEl) {
      const label = visible === 1 ? 'step' : 'steps';
      countEl.textContent = visible + ' ' + label + (filter === 'all' ? '' : ' shown');
    }
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyFilter(btn.dataset.filter));
  });

  // ---------- Nav active state on scroll ----------
  const navLinks = Array.from(document.querySelectorAll('.page-nav a[href^="#"]'));
  const sectionIds = navLinks.map((a) => a.getAttribute('href')).filter((h) => h && h.length > 1);
  const sections = sectionIds.map((id) => document.querySelector(id)).filter(Boolean);

  function updateNav() {
    let current = sectionIds[0] || '';
    const offset = 140;
    sections.forEach((section) => {
      const top = section.getBoundingClientRect().top;
      if (top <= offset) current = '#' + section.id;
    });
    if ((window.innerHeight + window.scrollY) >= (document.body.offsetHeight - 60)) {
      current = sectionIds[sectionIds.length - 1] || current;
    }
    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === current);
    });
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        updateNav();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });

  applyFilter('all');
  updateNav();
})();
