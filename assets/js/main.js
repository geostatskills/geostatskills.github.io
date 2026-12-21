// GeoStat Institute of Skills - Shared interactions

document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile Navigation Toggle
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 2. Demo Form Drawer Toggle (Home page)
  const demoDrawer = document.getElementById('demo-form-box');
  document.querySelectorAll('[data-toggle-demo]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (!demoDrawer) return;
      const isOpen = demoDrawer.classList.toggle('open');
      if (isOpen) {
        demoDrawer.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // 3. Category Filters (Workshops & Courses pages)
  document.querySelectorAll('.filter-bar').forEach((bar) => {
    const buttons = bar.querySelectorAll('.filter-btn');
    const targetId = bar.getAttribute('data-filter-target');
    const container = targetId ? document.getElementById(targetId) : document;
    const cards = container.querySelectorAll('[data-cat]');

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const selected = btn.getAttribute('data-filter');

        buttons.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');

        cards.forEach((card) => {
          const cat = card.getAttribute('data-cat');
          if (selected === 'all' || cat === selected) {
            card.classList.remove('hidden');
          } else {
            card.classList.add('hidden');
          }
        });
      });
    });
  });

  // 4. FAQ Accordion (Contact page)
  document.querySelectorAll('.faq-question').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      if (!item) return;
      const isOpen = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(isOpen));
    });
  });

  // 5. Public Total Visitors Badge (Footer across all pages)
  const footerInner = document.querySelector('.footer-inner');
  if (footerInner && !footerInner.querySelector('.visitor-counter')) {
    const counterWrap = document.createElement('div');
    counterWrap.className = 'visitor-counter';
    counterWrap.setAttribute('aria-label', 'Total website visitors');

    const img = document.createElement('img');
    img.src = 'https://hits.sh/geostatskills.github.io.svg?style=flat-square&label=Total%20Visitors&color=8E1B22&labelColor=2A0C0E';
    img.alt = 'Total Visitors Counter';
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      counterWrap.style.display = 'none';
    });

    counterWrap.appendChild(img);
    footerInner.appendChild(counterWrap);
  }
});
