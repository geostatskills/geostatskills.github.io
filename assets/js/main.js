// GeoStat Institute of Skills - Shared interactions

// Apply saved theme immediately to minimize flash
(function () {
  try {
    if (localStorage.getItem('geostat_theme') === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  } catch {
    // Ignore storage access errors
  }

  // Register PWA manifest & service worker across all pages
  if (!document.querySelector('link[rel="manifest"]')) {
    const manifestLink = document.createElement('link');
    manifestLink.rel = 'manifest';
    manifestLink.href = 'manifest.json';
    document.head.appendChild(manifestLink);
  }
  if (!document.querySelector('meta[name="theme-color"]')) {
    const themeMeta = document.createElement('meta');
    themeMeta.name = 'theme-color';
    themeMeta.content = '#003B9E';
    document.head.appendChild(themeMeta);
  }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
})();

document.addEventListener('DOMContentLoaded', () => {
  // 0a. Ensure "Student Portal" tab appears at the beginning of the navbar on all pages
  const primaryNav = document.getElementById('primary-nav');
  if (primaryNav && !primaryNav.querySelector('a[href="portal.html"]')) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = 'portal.html';
    a.textContent = 'Student Portal';
    const currentFile = window.location.pathname.split('/').pop() || '';
    if (currentFile === 'portal.html') {
      a.classList.add('active');
      a.setAttribute('aria-current', 'page');
    }
    li.appendChild(a);
    primaryNav.insertBefore(li, primaryNav.firstChild);
  }

  // 0. Dark Mode Toggle (icon-only Sun/Moon button beside "Admissions Open")
  const navInner = document.querySelector('.nav-inner');
  const navCta = document.querySelector('.nav-cta');
  if (navInner && !document.querySelector('.theme-toggle')) {
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'theme-toggle';

    const updateToggleLabel = () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      toggleBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      toggleBtn.setAttribute('aria-pressed', String(isDark));
      toggleBtn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    };

    toggleBtn.innerHTML = `
      <svg class="icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
      </svg>
      <svg class="icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="5"></circle>
        <line x1="12" y1="1" x2="12" y2="3"></line>
        <line x1="12" y1="21" x2="12" y2="23"></line>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
        <line x1="1" y1="12" x2="3" y2="12"></line>
        <line x1="21" y1="12" x2="23" y2="12"></line>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
      </svg>
    `;

    toggleBtn.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (isDark) {
        document.documentElement.removeAttribute('data-theme');
        try { localStorage.setItem('geostat_theme', 'light'); } catch {}
      } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        try { localStorage.setItem('geostat_theme', 'dark'); } catch {}
      }
      updateToggleLabel();
    });

    updateToggleLabel();

    if (navCta && navCta.parentNode === navInner) {
      const actions = document.createElement('div');
      actions.className = 'nav-actions';
      navInner.insertBefore(actions, navCta);
      actions.appendChild(toggleBtn);
      actions.appendChild(navCta);
    } else {
      navInner.appendChild(toggleBtn);
    }
  }

  // 0b. Global Search Button & Modal (searches Blogs, Courses, Workshops & Resources)
  if (navInner && !document.querySelector('.search-toggle')) {
    const SEARCH_INDEX = [
      // Blogs (12)
      { type: 'Blog', cat: 'Drought Analysis', title: 'Drought Assessment Using SPI & SPEI', desc: 'Multi-scalar drought assessment with Standardized Precipitation Index (SPI) and SPEI — Gamma/Log-Logistic, PET methods, severity classes, and Run Theory.', url: 'blog-drought-spi-spei.html', keywords: 'drought spi spei precipitation evapotranspiration gamma log-logistic thornthwaite hargreaves penman-monteith run theory' },
      { type: 'Blog', cat: 'Time Series', title: 'Trend & Step Change Analysis: MK, MMK, Seasonal MK, Buishand U & Pettitt’s Test', desc: 'Detect monotonic trends and abrupt shifts using Mann-Kendall, Modified MK, Seasonal MK, Correlated Seasonal MK, Buishand U, and Pettitt’s test.', url: 'blog-trend-step-change.html', keywords: 'trend step change mann-kendall mk mmk modified seasonal correlated buishand pettitt sens slope autocorrelation' },
      { type: 'Blog', cat: 'Climate Risk', title: 'Assessment of Climate Vulnerability & Adaptive Capacity', desc: 'IPCC AR4/AR5/AR6 frameworks, exposure, sensitivity, adaptive capacity, min-max normalization, PCA/AHP/Entropy weighting, LVI-IPCC, and SoVI.', url: 'blog-climate-vulnerability.html', keywords: 'climate vulnerability adaptive capacity exposure sensitivity ipcc lvi sovi normalization pca entropy ahp' },
      { type: 'Blog', cat: 'Climatology Lab', title: 'Meteorological Instruments: Thermo-hygrograph, Pluviometric & Barometric Charts', desc: 'Data acquisition, calibration, reading, and interpretation of Thermo-hygrograph, Pluviometric rain gauge, and Barometric charts.', url: 'blog-meteorological-instruments.html', keywords: 'meteorological instruments thermo-hygrograph pluviometric barometric barograph hyetograph syphon chart pressure temperature humidity' },
      { type: 'Blog', cat: 'Climate Extremes', title: 'ETCCDI Climate Indices: Complete Guide & Interpretation', desc: 'All 27 core WMO temperature (16) and precipitation (11) extreme indices with definitions, units, SVG diagram, QC, and trend analysis.', url: 'blog-etccdi-climate-indices.html', keywords: 'etccdi climate extremes temperature precipitation txx tnn dtr wsdi csdi rx1day rx5day sdii cdd cwd prcptot r95ptot r99ptot' },
      { type: 'Blog', cat: 'GIS & Remote Sensing', title: 'Digital Thematic Mapping', desc: 'Sensor selection, raster corrections, vectorization, Kriging, LULC & Kappa, DEM hydro-processing, hazards, groundwater, and basin morphometry.', url: 'blog-digital-thematic-mapping.html', keywords: 'gis remote sensing dem ndvi ndwi mndwi twi lulc kappa kriging flood groundwater morphometry' },
      { type: 'Blog', cat: 'Data Visualisation', title: 'Scatter Diagrams in Geographical Research', desc: 'Concept, components, and the 6 types of scatter diagrams — positive, negative, no correlation, linear, and non-linear.', url: 'blog-scatter-diagrams.html', keywords: 'scatter plot diagram graph visual anscombe correlation' },
      { type: 'Blog', cat: 'Correlation Methods', title: "Measuring the Relationship: Pearson's and Spearman's Correlation", desc: "Formulas, hand-calculation shortcuts, properties, assumptions, and significance testing for Pearson's r and Spearman's rank correlation.", url: 'blog-pearson-spearman.html', keywords: 'pearson spearman rank correlation coefficient formula' },
      { type: 'Blog', cat: 'Trend Analysis', title: 'Time Series Analysis: Semi-Average, Moving Average, and Least Squares Method', desc: 'Separate long-term geographical trends from short-term seasonal, cyclical, or irregular fluctuations.', url: 'blog-time-series-analysis.html', keywords: 'time series trend semi average moving average least squares forecast' },
      { type: 'Blog', cat: 'Probability Theory', title: 'Relative Frequency Function vs. Probability Function (PMF, PDF, and CDF)', desc: 'Bridging empirical sample data and theoretical population models — PMF, PDF, CDF, and the Law of Large Numbers.', url: 'blog-relative-frequency-probability.html', keywords: 'pmf pdf cdf probability relative frequency distribution law of large numbers' },
      { type: 'Blog', cat: 'MS Excel Guide', title: 'Computing Probabilities Using the CDF in MS Excel', desc: 'Step-by-step formulas for Normal (NORM.DIST), Binomial (BINOM.DIST), and Poisson (POISSON.DIST) distributions.', url: 'blog-excel-cdf.html', keywords: 'excel cdf norm.dist binom.dist poisson.dist probability formula' },
      { type: 'Blog', cat: 'Statistical Inference', title: 'Concept of Sampling Distribution & Hypothesis Testing', desc: 'Standard error, Central Limit Theorem, null vs alternative hypotheses, Type I & II errors, p-values, and worked rainfall example.', url: 'blog-sampling-hypothesis-testing.html', keywords: 'sampling distribution central limit theorem clt standard error hypothesis testing p-value' },
      { type: 'Blog', cat: 'Predictive Modelling', title: 'Regression in Geographical Research: OLS, Dummy Variable, Logistic and Other Models', desc: 'OLS, dummy variables, logistic regression, Poisson, spatial lag/error models, and GWR.', url: 'blog-regression.html', keywords: 'regression ols dummy logistic poisson gwr spatial prediction' },
      { type: 'Blog', cat: 'Categorical Data', title: 'Chi-Square Test in Geographical Research: Concept, Assumptions, Types and Post Hoc Tests', desc: 'Pearson, Yates, Fisher exact, likelihood-ratio, CMH, effect sizes, measures of association, and 10 post hoc tests.', url: 'blog-chi-square.html', keywords: 'chi square categorical contingency yates fisher cramer phi post hoc' },
      { type: 'Blog', cat: 'Spatial Statistics', title: 'Correlation in Geographical Research: Bivariate, Multivariate, Part, Partial, Auto and Spatial Autocorrelation', desc: "Bivariate, multivariate, part, partial, serial autocorrelation, Moran's I, Geary's C, and LISA.", url: 'blog-correlation.html', keywords: 'correlation partial part autocorrelation spatial moran geary lisa' },
      { type: 'Blog', cat: 'Statistical Methods', title: 'ANOVA in Geographical Research: Concept, Assumptions, Types and Applications', desc: 'F-ratio, spatial autocorrelation, one-way, two-way, MANOVA, ANCOVA, post-hoc tests, and worked illustration.', url: 'blog-anova.html', keywords: 'anova variance f-ratio manova ancova tukey kruskal wallis' },
      { type: 'Blog', cat: 'Hypothesis Testing', title: 'Application of t-Test: One-Sample, Two Independent & Related Samples', desc: 'Applications, examples, assumptions, and use cases for one-sample, unpaired, and paired t-tests.', url: 'blog-ttest.html', keywords: 't-test paired independent one sample means' },
      // Courses (3)
      { type: 'Course', cat: 'WBPSC Geography', title: 'WBPSC Geography: Assistant Master & Mistress Recruitment Batch (ভূগোল)', desc: 'Bilingual (English + বাংলা) live & recorded batch with complete syllabus, maps, diagrams, MCQ mock tests, and viva prep by Biswajit Paul, Ph.D.', url: 'courses.html', keywords: 'wbpsc geography assistant master mistress recruitment batch bilingual bangla ভূগোল biswajit paul viva mock test' },
      { type: 'Course', cat: 'UGC NET Paper I', title: 'NTA UGC NET Paper I: Teaching & Research Aptitude', desc: 'All 10 units with focus on Data Interpretation, Mathematical Reasoning, Research Methodology, Logical Reasoning, and ICT.', url: 'courses.html', keywords: 'ugc net jrf paper 1 general code 00 teaching research di math ict' },
      { type: 'Course', cat: 'UGC NET Paper II', title: 'NTA UGC NET Paper II: Comprehensive Geography', desc: 'All 10 units from Geomorphology and Climatology to Cartography, GIS, Remote Sensing, and Statistical Geography.', url: 'courses.html', keywords: 'ugc net jrf paper 2 geography code 80 geomorphology climatology gis pyq' },
      // Workshops (4)
      { type: 'Workshop', cat: 'GIS & Remote Sensing', title: 'Flood Hazard Assessment & Open-Source QGIS', desc: 'Sentinel-1 SAR imagery and QGIS spatial mapping for flood inundation, vulnerability modeling, and risk zoning.', url: 'workshop.html', keywords: 'qgis sar sentinel flood hazard snap google earth engine workshop' },
      { type: 'Workshop', cat: 'GIS & Remote Sensing', title: 'ArcGIS Cartography, Forest Cover & LULC Dynamics', desc: 'Multi-temporal satellite image classification (1994–2026), NDVI change detection, and cartographic layout.', url: 'workshop.html', keywords: 'arcgis cartography forest cover lulc ndvi classification workshop' },
      { type: 'Workshop', cat: 'Statistical & Data Skills', title: 'SPSS & Quantitative Methods for Researchers', desc: 'Hypothesis testing, PCA, correlation, regression modeling, non-parametric tests, and publication-grade reporting.', url: 'workshop.html', keywords: 'spss statistics pca regression correlation quantitative workshop' },
      { type: 'Workshop', cat: 'Statistical & Data Skills', title: 'Advanced Excel for Spatial & Statistical Analysis', desc: 'Pivot tables, automated formulas, demographic & climatic charts, Lorenz curves, and quantitative representation.', url: 'workshop.html', keywords: 'excel data analysis pivot charts toolpak workshop' },
      // Resources (1)
      { type: 'Resource', cat: 'Windows App (.exe)', title: 'GeoStat IMD Gridded Data Downloader (.exe)', desc: 'Standalone shareable Windows app to download IMD Rainfall, Tmax & Tmin into wide CSV (rain_23.3_88.0) — no Python required.', url: 'resources.html#imd-windows-app', keywords: 'imd exe windows app downloader rainfall temperature tmax tmin csv shareable desktop' },
      
{ type: 'Resource', cat: 'Windows App (.exe)', title: 'ETCCDI Climate Indices Studio (.exe)', desc: 'Standalone Windows desktop app for computing ETCCDI climate extreme indices from daily rainfall and temperature data.', url: 'resources.html#etccdi-studio-app', keywords: 'etccdi climate indices extreme rainfall temperature studio windows exe app desktop' },

    ];

    const searchBtn = document.createElement('button');
    searchBtn.type = 'button';
    searchBtn.className = 'search-toggle';
    searchBtn.setAttribute('aria-label', 'Search blogs, courses, workshops and resources');
    searchBtn.title = 'Search (Ctrl+K)';
    searchBtn.innerHTML = `
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      </svg>
    `;

    const actionsWrap = navInner.querySelector('.nav-actions');
    if (actionsWrap) {
      actionsWrap.insertBefore(searchBtn, actionsWrap.firstChild);
    } else {
      navInner.appendChild(searchBtn);
    }

    const modal = document.createElement('div');
    modal.className = 'search-modal';
    modal.id = 'geostat-search-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Search GeoStat Institute of Skills');
    modal.innerHTML = `
      <div class="search-dialog">
        <div class="search-input-wrap">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input type="search" class="search-input" placeholder="Search blogs, courses, workshops & resources..." autocomplete="off" aria-label="Search query">
          <button type="button" class="search-close" aria-label="Close search">ESC</button>
        </div>
        <div class="search-filters" role="group" aria-label="Filter search results">
          <button type="button" class="search-chip active" data-search-type="All">All</button>
          <button type="button" class="search-chip" data-search-type="Blog">Blogs</button>
          <button type="button" class="search-chip" data-search-type="Course">Courses</button>
          <button type="button" class="search-chip" data-search-type="Workshop">Workshops</button>
          <button type="button" class="search-chip" data-search-type="Resource">Resources</button>
        </div>
        <div class="search-results"></div>
      </div>
    `;
    document.body.appendChild(modal);

    const searchInput = modal.querySelector('.search-input');
    const closeBtn = modal.querySelector('.search-close');
    const chips = modal.querySelectorAll('.search-chip');
    const resultsEl = modal.querySelector('.search-results');
    let activeType = 'All';

    const renderResults = () => {
      const q = searchInput.value.trim().toLowerCase();
      const matches = SEARCH_INDEX.filter((item) => {
        if (activeType !== 'All' && item.type !== activeType) return false;
        if (!q) return true;
        const hay = `${item.title} ${item.cat} ${item.desc} ${item.keywords} ${item.type}`.toLowerCase();
        return q.split(/\s+/).every((term) => hay.includes(term));
      });

      resultsEl.innerHTML = '';
      if (matches.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'search-empty';
        empty.textContent = `No matches found for "${searchInput.value.trim()}". Try keywords like GIS, Excel, ANOVA, or UGC NET.`;
        resultsEl.appendChild(empty);
        return;
      }

      matches.forEach((item) => {
        const a = document.createElement('a');
        a.href = item.url;
        a.className = 'search-result-item';
        a.innerHTML = `
          <div class="search-result-meta">
            <span class="search-type-tag">${item.type}</span>
            <span class="search-cat-tag">${item.cat}</span>
          </div>
          <strong>${item.title}</strong>
          <p>${item.desc}</p>
        `;
        resultsEl.appendChild(a);
      });
    };

    const openSearch = () => {
      modal.classList.add('open');
      renderResults();
      setTimeout(() => searchInput.focus(), 30);
    };

    const closeSearch = () => {
      modal.classList.remove('open');
    };

    searchBtn.addEventListener('click', openSearch);
    closeBtn.addEventListener('click', closeSearch);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeSearch();
    });
    searchInput.addEventListener('input', renderResults);

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        chips.forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        activeType = chip.getAttribute('data-search-type');
        renderResults();
      });
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
      } else if (e.key === 'Escape' && modal.classList.contains('open')) {
        closeSearch();
      }
    });
  }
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

  // 5. Public Total Visitors Badge & Student Portal link (Footer across all pages)
  const footerLinks = document.querySelector('.footer-links');
  if (footerLinks && !footerLinks.querySelector('a[href="portal.html"]')) {
    const portalLink = document.createElement('a');
    portalLink.href = 'portal.html';
    portalLink.textContent = 'Student Portal';
    footerLinks.appendChild(portalLink);
  }

  const footerInner = document.querySelector('.footer-inner');
  if (footerInner && !footerInner.querySelector('.visitor-counter')) {
    const counterWrap = document.createElement('div');
    counterWrap.className = 'visitor-counter';
    counterWrap.setAttribute('aria-label', 'Total website visitors');

    const img = document.createElement('img');
    img.src = 'https://hits.sh/geostatskills.github.io.svg?style=flat-square&label=Total%20Visitors&color=8A1CA6&labelColor=08286B';
    img.alt = 'Total Visitors Counter';
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      counterWrap.style.display = 'none';
    });

    counterWrap.appendChild(img);
    footerInner.appendChild(counterWrap);
  }

  // 6. Blog Metadata (Contributor, Date, Views), Reactions, Share, Comments & Related Blogs
  const articleCard = document.querySelector('article.article-card');
  if (articleCard && !articleCard.querySelector('.blog-feedback')) {
    const rawFile = window.location.pathname.split('/').pop() || 'index.html';
    const pageSlug = rawFile.replace(/[^a-z0-9_.-]/gi, '_');

    // Catalog of all published blogs (used for publication dates & related blogs)
    const BLOG_CATALOG = [
      { file: 'blog-drought-spi-spei.html', title: 'Drought Assessment Using SPI & SPEI', cat: 'Drought Analysis', date: '28 Dec 2026', tags: ['climate', 'drought', 'spi', 'spei', 'stats'] },
      { file: 'blog-trend-step-change.html', title: 'Trend & Step Change Analysis: MK, MMK, Seasonal MK, Buishand U & Pettitt’s Test', cat: 'Time Series', date: '28 Dec 2026', tags: ['climate', 'time-series', 'stats', 'trend'] },
      { file: 'blog-climate-vulnerability.html', title: 'Assessment of Climate Vulnerability & Adaptive Capacity', cat: 'Climate Risk', date: '28 Dec 2026', tags: ['climate', 'vulnerability', 'gis', 'stats'] },
      { file: 'blog-meteorological-instruments.html', title: 'Meteorological Instruments: Thermo-hygrograph, Pluviometric & Barometric Charts', cat: 'Climatology Lab', date: '28 Dec 2026', tags: ['climate', 'instruments', 'practical', 'weather'] },
      { file: 'blog-etccdi-climate-indices.html', title: 'ETCCDI Climate Indices: Complete Guide & Interpretation', cat: 'Climate Extremes', date: '28 Dec 2026', tags: ['climate', 'etccdi', 'gis', 'stats'] },
      { file: 'blog-digital-thematic-mapping.html', title: 'Digital Thematic Mapping', cat: 'GIS & Remote Sensing', date: '23 Dec 2026', tags: ['gis', 'mapping', 'stats'] },
      { file: 'blog-scatter-diagrams.html', title: 'Scatter Diagrams in Geographical Research', cat: 'Data Visualisation', date: '23 Dec 2026', tags: ['correlation', 'visual', 'stats'] },
      { file: 'blog-pearson-spearman.html', title: "Measuring the Relationship: Pearson's & Spearman's Correlation", cat: 'Correlation Methods', date: '23 Dec 2026', tags: ['correlation', 'stats', 'parametric'] },
      { file: 'blog-time-series-analysis.html', title: 'Time Series Analysis: Semi-Average, Moving Average & Least Squares', cat: 'Trend Analysis', date: '23 Dec 2026', tags: ['trend', 'regression', 'stats'] },
      { file: 'blog-relative-frequency-probability.html', title: 'Relative Frequency Function vs. Probability Function (PMF, PDF & CDF)', cat: 'Probability Theory', date: '21 Dec 2026', tags: ['probability', 'excel', 'inference'] },
      { file: 'blog-excel-cdf.html', title: 'Computing Probabilities Using the CDF in MS Excel', cat: 'MS Excel Guide', date: '21 Dec 2026', tags: ['probability', 'excel', 'tools'] },
      { file: 'blog-sampling-hypothesis-testing.html', title: 'Concept of Sampling Distribution & Hypothesis Testing', cat: 'Statistical Inference', date: '21 Dec 2026', tags: ['inference', 'parametric', 'stats'] },
      { file: 'blog-regression.html', title: 'Regression in Geographical Research: OLS, Dummy Variable, Logistic & Other Models', cat: 'Predictive Modelling', date: '20 Dec 2026', tags: ['regression', 'correlation', 'stats'] },
      { file: 'blog-chi-square.html', title: 'Chi-Square Test in Geographical Research: Concept, Assumptions, Types & Post Hoc Tests', cat: 'Categorical Data', date: '20 Dec 2026', tags: ['inference', 'categorical', 'stats'] },
      { file: 'blog-correlation.html', title: 'Correlation in Geographical Research: Bivariate, Multivariate, Part, Partial & Spatial', cat: 'Spatial Statistics', date: '20 Dec 2026', tags: ['correlation', 'spatial', 'stats'] },
      { file: 'blog-anova.html', title: 'ANOVA in Geographical Research: Concept, Assumptions, Types & Applications', cat: 'Statistical Methods', date: '20 Dec 2026', tags: ['parametric', 'inference', 'stats'] },
      { file: 'blog-ttest.html', title: 'Application of t-Test: One-Sample, Two Independent & Related Samples', cat: 'Hypothesis Testing', date: '20 Dec 2026', tags: ['parametric', 'inference', 'stats'] },
    ];

    const currentEntry = BLOG_CATALOG.find((b) => b.file === rawFile);
    const metaPubDate = document.querySelector('meta[name="publish-date"]')?.getAttribute('content');
    const pubDate = currentEntry
      ? currentEntry.date
      : (metaPubDate || new Date(document.lastModified).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }));

    // 6a. Inject Contributor, Publication Date & Total Views badge just below hero heading
    const pageHeroContainer = document.querySelector('.page-hero .container');
    if (pageHeroContainer && !pageHeroContainer.querySelector('.article-byline')) {
      const byline = document.createElement('div');
      byline.className = 'article-byline';
      byline.setAttribute('aria-label', 'Article contributor, publication date, and total views');

      const viewsUrl = `https://hits.sh/geostatskills.github.io/${encodeURIComponent(rawFile)}.svg?style=flat-square&label=Views&color=8A1CA6&labelColor=003B9E`;

      byline.innerHTML = `
        <span class="byline-item">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
          Contributor: <strong>Dr. Biswajit Paul</strong>
        </span>
        <span class="byline-sep" aria-hidden="true">•</span>
        <span class="byline-item">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          Published: <strong>${pubDate}</strong>
        </span>
        <span class="byline-sep" aria-hidden="true">•</span>
        <span class="byline-item byline-views">
          <img src="${viewsUrl}" alt="Total Views" loading="lazy">
        </span>
      `;

      const heroImg = byline.querySelector('.byline-views img');
      heroImg.addEventListener('error', () => {
        heroImg.closest('.byline-views').style.display = 'none';
      });

      const heroHeading = pageHeroContainer.querySelector('h1');
      if (heroHeading && heroHeading.nextSibling) {
        pageHeroContainer.insertBefore(byline, heroHeading.nextSibling);
      } else {
        pageHeroContainer.appendChild(byline);
      }
    }

    const storageKeyReactions = `geostat_reactions_${pageSlug}`;
    const storageKeyComments = `geostat_comments_${pageSlug}`;

    const readJson = (key, fallback) => {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    };

    const writeJson = (key, value) => {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Ignore storage errors (e.g., private mode)
      }
    };

    const reactionState = readJson(storageKeyReactions, { likes: 0, dislikes: 0, vote: null });
    let comments = readJson(storageKeyComments, []);

    const feedback = document.createElement('section');
    feedback.className = 'blog-feedback';
    feedback.setAttribute('aria-label', 'Article feedback and comments');

    // Reactions bar
    const reactionsBar = document.createElement('div');
    reactionsBar.className = 'reactions-bar';
    reactionsBar.innerHTML = `
      <p class="reactions-label">
        Was this article helpful?
        <span>Share a quick reaction to support more free guides.</span>
      </p>
      <div class="reactions-actions">
        <button type="button" class="reaction-btn" data-reaction="like" aria-pressed="false">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
          </svg>
          Like <span class="reaction-count" data-count="like">0</span>
        </button>
        <button type="button" class="reaction-btn" data-reaction="dislike" aria-pressed="false">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"></path>
          </svg>
          Dislike <span class="reaction-count" data-count="dislike">0</span>
        </button>
      </div>
    `;

    const likeBtn = reactionsBar.querySelector('[data-reaction="like"]');
    const dislikeBtn = reactionsBar.querySelector('[data-reaction="dislike"]');
    const likeCountEl = reactionsBar.querySelector('[data-count="like"]');
    const dislikeCountEl = reactionsBar.querySelector('[data-count="dislike"]');

    const renderReactions = () => {
      likeCountEl.textContent = String(reactionState.likes);
      dislikeCountEl.textContent = String(reactionState.dislikes);
      likeBtn.classList.toggle('active-like', reactionState.vote === 'like');
      dislikeBtn.classList.toggle('active-dislike', reactionState.vote === 'dislike');
      likeBtn.setAttribute('aria-pressed', String(reactionState.vote === 'like'));
      dislikeBtn.setAttribute('aria-pressed', String(reactionState.vote === 'dislike'));
    };

    const handleVote = (type) => {
      if (reactionState.vote === type) {
        reactionState[type === 'like' ? 'likes' : 'dislikes'] = Math.max(0, reactionState[type === 'like' ? 'likes' : 'dislikes'] - 1);
        reactionState.vote = null;
      } else {
        if (reactionState.vote === 'like') reactionState.likes = Math.max(0, reactionState.likes - 1);
        if (reactionState.vote === 'dislike') reactionState.dislikes = Math.max(0, reactionState.dislikes - 1);
        reactionState[type === 'like' ? 'likes' : 'dislikes'] += 1;
        reactionState.vote = type;
      }
      writeJson(storageKeyReactions, reactionState);
      renderReactions();
    };

    likeBtn.addEventListener('click', () => handleVote('like'));
    dislikeBtn.addEventListener('click', () => handleVote('dislike'));
    renderReactions();

    // Comments section
    const commentsWrap = document.createElement('div');
    commentsWrap.className = 'comments-section';
    commentsWrap.innerHTML = `
      <h2>Comments (<span data-comment-total>0</span>)</h2>
      <p class="comments-subtitle">Have a question about this topic or want to share feedback? Leave a comment below.</p>
      <form class="comment-form" novalidate>
        <div class="comment-field">
          <label for="comment-name">Your Name</label>
          <input type="text" id="comment-name" name="name" maxlength="60" placeholder="e.g., Ananya Sharma" required>
        </div>
        <div class="comment-field">
          <label for="comment-text">Comment</label>
          <textarea id="comment-text" name="comment" maxlength="1000" placeholder="Write your question or feedback here..." required></textarea>
        </div>
        <div class="comment-form-footer">
          <span class="comment-status" role="status" aria-live="polite"></span>
          <button type="submit" class="btn btn-primary btn-sm">Post Comment</button>
        </div>
      </form>
      <div class="comments-list"></div>
    `;

    const totalEl = commentsWrap.querySelector('[data-comment-total]');
    const form = commentsWrap.querySelector('.comment-form');
    const nameInput = commentsWrap.querySelector('#comment-name');
    const textInput = commentsWrap.querySelector('#comment-text');
    const statusEl = commentsWrap.querySelector('.comment-status');
    const listEl = commentsWrap.querySelector('.comments-list');

    const renderComments = () => {
      totalEl.textContent = String(comments.length);
      listEl.innerHTML = '';

      if (comments.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'comments-empty';
        empty.textContent = 'No comments yet. Be the first to share your thoughts or ask a question!';
        listEl.appendChild(empty);
        return;
      }

      comments.slice().reverse().forEach((entry) => {
        const item = document.createElement('div');
        item.className = 'comment-item';

        const avatar = document.createElement('div');
        avatar.className = 'comment-avatar';
        avatar.setAttribute('aria-hidden', 'true');
        avatar.textContent = (entry.name || '?').trim().charAt(0).toUpperCase();

        const body = document.createElement('div');
        body.className = 'comment-body';

        const meta = document.createElement('div');
        meta.className = 'comment-meta';

        const authorGroup = document.createElement('div');
        const author = document.createElement('span');
        author.className = 'comment-author';
        author.textContent = entry.name;
        const date = document.createElement('span');
        date.className = 'comment-date';
        date.textContent = ` · ${entry.date}`;
        authorGroup.appendChild(author);
        authorGroup.appendChild(date);

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'comment-delete';
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', () => {
          comments = comments.filter((c) => c.id !== entry.id);
          writeJson(storageKeyComments, comments);
          renderComments();
        });

        meta.appendChild(authorGroup);
        meta.appendChild(delBtn);

        const text = document.createElement('p');
        text.className = 'comment-text';
        text.textContent = entry.text;

        body.appendChild(meta);
        body.appendChild(text);
        item.appendChild(avatar);
        item.appendChild(body);
        listEl.appendChild(item);
      });
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      const text = textInput.value.trim();

      if (!name || !text) {
        statusEl.textContent = 'Please enter both your name and comment.';
        return;
      }

      const now = new Date();
      const dateStr = now.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });

      comments.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name,
        text,
        date: dateStr,
      });

      writeJson(storageKeyComments, comments);
      nameInput.value = '';
      textInput.value = '';
      statusEl.textContent = 'Comment posted!';
      renderComments();

      setTimeout(() => {
        statusEl.textContent = '';
      }, 3000);
    });

    renderComments();

    // 6b. Share bar (WhatsApp, X, Facebook, Copy Link)
    const shareBar = document.createElement('div');
    shareBar.className = 'share-bar';
    const shareUrl = window.location.href;
    const shareTitle = document.querySelector('.page-hero h1')?.textContent.trim() || document.title;
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(`${shareTitle} — GeoStat Institute of Skills`);

    shareBar.innerHTML = `
      <p class="share-label">Share this article</p>
      <div class="share-actions">
        <a href="https://wa.me/?text=${encodedText}%20${encodedUrl}" target="_blank" rel="noopener noreferrer" class="share-btn whatsapp" aria-label="Share on WhatsApp">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12 2a10 10 0 0 0-8.65 15l-1.35 4.94 5.07-1.33A10 10 0 1 0 12 2z"/></svg>
          WhatsApp
        </a>
        <a href="https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}" target="_blank" rel="noopener noreferrer" class="share-btn x-share" aria-label="Share on X">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
          X
        </a>
        <a href="https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}" target="_blank" rel="noopener noreferrer" class="share-btn facebook" aria-label="Share on Facebook">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.13 8.44 9.88v-6.99H7.9v-2.89h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.45h-1.26c-1.24 0-1.63.77-1.63 1.56v1.87h2.78l-.44 2.89h-2.34v6.99C18.34 21.13 22 16.99 22 12z"/></svg>
          Facebook
        </a>
        <button type="button" class="share-btn" data-copy-link aria-label="Copy article link">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>
          <span>Copy Link</span>
        </button>
      </div>
    `;

    const copyBtn = shareBar.querySelector('[data-copy-link]');
    const copyLabel = copyBtn.querySelector('span');
    copyBtn.addEventListener('click', () => {
      const done = () => {
        copyBtn.classList.add('copied');
        copyLabel.textContent = 'Copied!';
        setTimeout(() => {
          copyBtn.classList.remove('copied');
          copyLabel.textContent = 'Copy Link';
        }, 2200);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl).then(done).catch(() => {
          window.prompt('Copy this article link:', shareUrl);
        });
      } else {
        window.prompt('Copy this article link:', shareUrl);
      }
    });

    // 6c. Related Blogs (5 articles, shown after comments)
    const relatedSection = document.createElement('section');
    relatedSection.className = 'related-blogs';
    relatedSection.setAttribute('aria-label', 'Related blog articles');

    const currentTags = currentEntry ? currentEntry.tags : [];
    const relatedList = BLOG_CATALOG
      .filter((b) => b.file !== rawFile)
      .map((b) => ({
        ...b,
        score: b.tags.reduce((sum, t) => sum + (currentTags.includes(t) ? 1 : 0), 0),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    const cardsHtml = relatedList.map((b) => `
      <a href="${b.file}" class="related-card">
        <span class="related-cat">${b.cat}</span>
        <strong>${b.title}</strong>
        <span class="related-date">${b.date} · Read →</span>
      </a>
    `).join('');

    relatedSection.innerHTML = `
      <h2>Related Blogs</h2>
      <p class="related-subtitle">Continue exploring our geography, GIS, and statistical research guides.</p>
      <div class="related-grid">${cardsHtml}</div>
    `;

    feedback.appendChild(reactionsBar);
    feedback.appendChild(shareBar);
    feedback.appendChild(commentsWrap);
    feedback.appendChild(relatedSection);
    articleCard.appendChild(feedback);
  }
  // Redirect any legacy Google Form CTAs to the native Firebase inquiry form
  document.querySelectorAll('a[href*="forms.gle"], a[href*="docs.google.com/forms"]').forEach((a) => {
    a.setAttribute('href', 'contact.html#inquiry-form');
    a.removeAttribute('target');
    a.removeAttribute('rel');
  });
});
