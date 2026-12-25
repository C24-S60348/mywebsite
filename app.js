/**
 * Ular Ular guide page interactions:
 * 1. Flowchart tab switcher (Main flow / Question flow)
 * 2. A-Z timeline phase filter
 * 3. Nav active-state on scroll
 */
(function () {
  'use strict';

  // ---------- Flowchart tabs ----------
  const tabs = Array.from(document.querySelectorAll('.flow-tab[data-flow]'));
  const panels = Array.from(document.querySelectorAll('.flow-panel'));

  function activateFlow(panelId) {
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
    tab.addEventListener('click', () => activateFlow(tab.dataset.flow));

    // Keyboard navigation for tabs (Left/Right arrows)
    tab.addEventListener('keydown', (e) => {
      let next = -1;
      if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      if (next !== -1) {
        e.preventDefault();
        tabs[next].focus();
        activateFlow(tabs[next].dataset.flow);
      }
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
  const sectionIds = navLinks
    .map((a) => a.getAttribute('href'))
    .filter((h) => h && h.length > 1);
  const sections = sectionIds
    .map((id) => document.querySelector(id))
    .filter(Boolean);

  function updateNav() {
    let current = '';
    const offset = 140; // header/nav height allowance
    sections.forEach((section) => {
      const top = section.getBoundingClientRect().top;
      if (top <= offset) current = '#' + section.id;
    });
    // If at very bottom, highlight last
    if ((window.innerHeight + window.scrollY) >= (document.body.offsetHeight - 60)) {
      current = sectionIds[sectionIds.length - 1] || current;
    }
    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === current);
    });
  }

  // Throttle scroll updates with rAF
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

  // Initial state
  applyFilter('all');
  updateNav();
})();
