/**
 * Chandima Bandara Portfolio — Universal Interactive Engine
 * Handles Canvas, Navigation, Telemetry, Command Palette, Lightbox, Themes, and Filters
 */

(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ==========================================================
     1. Theme Management
     ========================================================== */
  function getTheme() {
    return root.dataset.theme || 'dark';
  }

  function setTheme(t) {
    root.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch (e) {}
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: t } }));
  }

  const themeToggle = $('#themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      setTheme(getTheme() === 'light' ? 'dark' : 'light');
    });
  }

  /* ==========================================================
     2. Page-Wide Kinetic Canvas
     ========================================================== */
  (function initCanvas() {
    const canvas = $('#pageCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = 0, H = 0, dpr = 1;
    let particles = [];
    const pointer = { x: -9999, y: -9999, active: false };
    let scrollRatio = 0;
    let animId = null;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = W < 768 ? 24 : 45;
      particles = [];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r: Math.random() * 1.5 + 0.8,
          baseAlpha: Math.random() * 0.35 + 0.25,
          depth: Math.random() * 0.6 + 0.4
        });
      }
    }

    window.addEventListener('resize', resize, { passive: true });
    resize();

    window.addEventListener('pointermove', e => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }, { passive: true });

    window.addEventListener('pointerleave', () => { pointer.active = false; }, { passive: true });

    function frame() {
      if (document.hidden) {
        animId = requestAnimationFrame(frame);
        return;
      }

      ctx.clearRect(0, 0, W, H);
      const isDark = getTheme() !== 'light';
      const rgb = isDark ? '52, 211, 153' : '5, 150, 105';
      const scrollShift = scrollRatio * 120;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -20) p.x = W + 20;
          else if (p.x > W + 20) p.x = -20;
          if (p.y < -20) p.y = H + 20;
          else if (p.y > H + 20) p.y = -20;
        }

        const renderY = (p.y - scrollShift * p.depth + H * 2) % H;

        // Render point
        ctx.beginPath();
        ctx.arc(p.x, renderY, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${p.baseAlpha})`;
        ctx.fill();

        // Connect nearby points
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const qRenderY = (q.y - scrollShift * q.depth + H * 2) % H;
          const d = Math.hypot(p.x - q.x, renderY - qRenderY);
          const maxDist = 110;
          if (d < maxDist) {
            const a = (1 - d / maxDist) * 0.12;
            ctx.beginPath();
            ctx.moveTo(p.x, renderY);
            ctx.lineTo(q.x, qRenderY);
            ctx.strokeStyle = `rgba(${rgb}, ${a})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }

        // Pointer reaction
        if (pointer.active) {
          const pd = Math.hypot(p.x - pointer.x, renderY - pointer.y);
          if (pd < 140) {
            const pa = (1 - pd / 140) * 0.28;
            ctx.beginPath();
            ctx.moveTo(p.x, renderY);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = `rgba(${rgb}, ${pa})`;
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(frame);
    }

    animId = requestAnimationFrame(frame);

    window.addEventListener('scroll', () => {
      const max = Math.max(1, root.scrollHeight - window.innerHeight);
      scrollRatio = window.scrollY / max;
    }, { passive: true });
  })();

  /* ==========================================================
     3. Scroll UI & Live Telemetry
     ========================================================== */
  const navPill = $('#navPill');
  const progress = $('#scrollProgress');
  const scrollTopBtn = $('#scrollTop');
  const navTelemetry = $('#navTelemetry');
  const sections = Array.from(document.querySelectorAll('section[id], header[id]')).map(el => ({
    id: el.id,
    label: (el.getAttribute('data-telemetry') || el.id).toUpperCase()
  }));

  function updateScrollUI() {
    const y = window.scrollY;
    const max = Math.max(1, root.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, Math.round((y / max) * 100)));

    if (progress) progress.style.width = pct + '%';
    if (navPill) navPill.classList.toggle('scrolled', y > 40);
    if (scrollTopBtn) scrollTopBtn.classList.toggle('visible', y > 400);

    if (navTelemetry) {
      let activeLabel = '';
      if (sections.length > 0) {
        const triggerY = y + window.innerHeight * 0.35;
        for (let i = sections.length - 1; i >= 0; i--) {
          const el = document.getElementById(sections[i].id);
          if (el && el.offsetTop <= triggerY) {
            activeLabel = sections[i].label;
            break;
          }
        }
        if (!activeLabel && sections.length) activeLabel = sections[0].label;
      } else {
        const pageH1 = $('h1');
        activeLabel = pageH1 ? pageH1.textContent.trim().split(/\s+/).slice(0, 2).join(' ').toUpperCase() : 'PROJECT';
      }
      navTelemetry.textContent = `${activeLabel} · ${pct}%`;
    }
  }

  window.addEventListener('scroll', updateScrollUI, { passive: true });
  updateScrollUI();

  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ==========================================================
     4. Mobile Navigation Drawer
     ========================================================== */
  const burgerBtn = $('#burgerBtn');
  const drawer = $('#mobileDrawer');

  if (burgerBtn && drawer) {
    burgerBtn.addEventListener('click', e => {
      e.stopPropagation();
      drawer.classList.toggle('open');
    });

    $$('a', drawer).forEach(link => {
      link.addEventListener('click', () => drawer.classList.remove('open'));
    });

    document.addEventListener('click', e => {
      if (drawer.classList.contains('open') && !drawer.contains(e.target) && !burgerBtn.contains(e.target)) {
        drawer.classList.remove('open');
      }
    });
  }

  /* ==========================================================
     5. Reveal on Scroll Observer
     ========================================================== */
  const revObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  $$('.reveal, .reveal-left, .reveal-right, .reveal-scale').forEach(el => revObserver.observe(el));

  /* ==========================================================
     6. Lightbox
     ========================================================== */
  const lb = $('#lightbox');
  const lbImg = $('#lightboxImg');
  const lbClose = lb ? $('.lightbox-close', lb) : null;

  function openLightbox(src, alt) {
    if (!lb || !lbImg) return;
    lbImg.src = src;
    lbImg.alt = alt || '';
    lb.hidden = false;
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    if (!lb) return;
    lb.hidden = true;
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (lb) {
    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    lb.addEventListener('click', e => {
      if (e.target === lb) closeLightbox();
    });
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !lb.hidden) closeLightbox();
    });

    // Delegate image clicks in media frames
    document.addEventListener('click', e => {
      const img = e.target.closest('.image-frame img, .proj-media img, .media-grid img, .proj-thumb img, img.zoomable');
      if (img) {
        openLightbox(img.currentSrc || img.src, img.alt);
      }
    });
  }

  /* ==========================================================
     7. Filter Pills (Category Filter)
     ========================================================== */
  const filterBtns = $$('.filter-btn');
  const allCards = $$('.proj-card');

  if (filterBtns.length && allCards.length) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.dataset.filter || 'all';

        allCards.forEach(card => {
          const cats = (card.dataset.cat || card.dataset.category || '').split(/\s+/);
          const show = filter === 'all' || cats.includes(filter);
          card.style.display = show ? '' : 'none';
          if (show) card.classList.add('in');
        });
      });
    });
  }

  /* ==========================================================
     8. Universal Command Palette (Cmd + K)
     ========================================================== */
  const cmdk = $('#cmdk');
  const cmdkInput = $('#cmdkInput');
  const cmdkList = $('#cmdkList');
  const cmdOpenBtn = $('#cmdOpenBtn');

  if (cmdk && cmdkInput && cmdkList) {
    const commands = [
      // Sections & Navigation
      { title: 'Home', subtitle: 'Landing page overview', icon: '↗', url: 'index.html#home', cat: 'Navigation' },
      { title: 'All Projects', subtitle: 'Complete projects directory', icon: '↗', url: 'projects.html', cat: 'Navigation' },
      { title: 'Skills & Tech Stack', subtitle: 'Core frameworks, languages & ML stack', icon: '↗', url: 'index.html#skills', cat: 'Navigation' },
      { title: 'About Me', subtitle: 'Background & live engineering pulse', icon: '↗', url: 'index.html#about', cat: 'Navigation' },
      { title: 'Contact', subtitle: 'Get in touch & direct channels', icon: '↗', url: 'index.html#contact', cat: 'Navigation' },

      // Projects
      { title: 'DengueRadar', subtitle: 'Real-time dengue risk prediction & Leaflet mapping', icon: '★', url: 'dengue-radar.html', cat: 'Project' },
      { title: 'Tech-Triathlon', subtitle: 'Team Synapse · Rootcode hackathon finalist', icon: '★', url: 'tech-triathlon.html', cat: 'Project' },
      { title: 'AI Car Damage Detection', subtitle: 'ResNet-18, ORB homography & YOLOv8 inspection', icon: '◈', url: 'car-damage-detection.html', cat: 'Project' },
      { title: 'Intelligent Task Allocation', subtitle: 'LTR machine learning with XGBoost & CatBoost', icon: '◈', url: 'intelligent-employee-task-allocation.html', cat: 'Project' },
      { title: 'AI Resume Screening', subtitle: 'RAG pipeline with semantic matching & scoring', icon: '◈', url: 'resume-screening.html', cat: 'Project' },
      { title: 'Student Retention Analysis', subtitle: '5-Fold Stacking Ensemble retention prediction', icon: '◈', url: 'student-retention-analysis.html', cat: 'Project' },
      { title: 'SCMS — Web Platform', subtitle: 'Student Concern Management System (Spring Boot)', icon: '◈', url: 'scms-web.html', cat: 'Project' },
      { title: 'SCMS — Mobile App', subtitle: 'React Native student concern tracking', icon: '◈', url: 'scms-mobile.html', cat: 'Project' },
      { title: 'Semantic Priority Analysis', subtitle: 'Transformer-based LMS support triage', icon: '◈', url: 'semantic-priority.html', cat: 'Project' },
      { title: 'Mental Health Early Detection', subtitle: 'TensorFlow MLP student stress detection', icon: '◈', url: 'mental-health.html', cat: 'Project' },
      { title: 'VeloRent', subtitle: 'Car rental system with 2FA & role management', icon: '◈', url: 'velorent.html', cat: 'Project' },

      // Actions
      { title: 'Toggle Theme', subtitle: 'Switch dark & light mode', icon: '☼', action: () => setTheme(getTheme() === 'light' ? 'dark' : 'light'), cat: 'Action' },
      { title: 'Download CV (.pdf)', subtitle: 'View resume PDF', icon: '↓', url: 'assets/docs/Chandima%20Bandara.pdf', cat: 'Action' },
      { title: 'GitHub Profile', subtitle: 'github.com/chandimacbbandara', icon: '↗', url: 'https://github.com/chandimacbbandara', cat: 'External' },
      { title: 'LinkedIn Profile', subtitle: 'linkedin.com/in/chandima-bandara-b79aba301', icon: '↗', url: 'https://www.linkedin.com/in/chandima-bandara-b79aba301', cat: 'External' }
    ];

    let filtered = [...commands];
    let selectedIdx = 0;

    function renderCmdk() {
      const q = cmdkInput.value.trim().toLowerCase();
      filtered = commands.filter(c => 
        !q || c.title.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q) || c.cat.toLowerCase().includes(q)
      );
      selectedIdx = Math.max(0, Math.min(selectedIdx, filtered.length - 1));

      if (filtered.length === 0) {
        cmdkList.innerHTML = '<li class="cmdk-empty">No matching commands or projects</li>';
        return;
      }

      cmdkList.innerHTML = filtered.map((c, i) => `
        <li class="cmdk-item ${i === selectedIdx ? 'selected' : ''}" data-idx="${i}" role="option">
          <span class="cmdk-item-icon">${c.icon}</span>
          <div class="cmdk-item-main">
            <span class="cmdk-item-title">${c.title}</span>
            <span class="cmdk-item-sub">${c.subtitle}</span>
          </div>
          <span class="cmdk-item-badge">${c.cat}</span>
        </li>
      `).join('');
    }

    function openCmdk() {
      cmdk.hidden = false;
      cmdkInput.value = '';
      selectedIdx = 0;
      renderCmdk();
      setTimeout(() => cmdkInput.focus(), 50);
      document.body.style.overflow = 'hidden';
    }

    function closeCmdk() {
      cmdk.hidden = true;
      document.body.style.overflow = '';
    }

    if (cmdOpenBtn) cmdOpenBtn.addEventListener('click', openCmdk);

    cmdkInput.addEventListener('input', () => {
      selectedIdx = 0;
      renderCmdk();
    });

    cmdk.addEventListener('click', e => {
      if (e.target === cmdk) closeCmdk();
      const li = e.target.closest('.cmdk-item');
      if (li) {
        const item = filtered[+li.dataset.idx];
        if (item) {
          closeCmdk();
          if (item.action) item.action();
          else if (item.url) {
            if (item.url.startsWith('http')) window.open(item.url, '_blank', 'noopener');
            else window.location.href = item.url;
          }
        }
      }
    });

    window.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (cmdk.hidden) openCmdk();
        else closeCmdk();
        return;
      }

      if (cmdk.hidden) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        closeCmdk();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedIdx = (selectedIdx + 1) % Math.max(1, filtered.length);
        renderCmdk();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedIdx = (selectedIdx - 1 + filtered.length) % Math.max(1, filtered.length);
        renderCmdk();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = filtered[selectedIdx];
        if (item) {
          closeCmdk();
          if (item.action) item.action();
          else if (item.url) {
            if (item.url.startsWith('http')) window.open(item.url, '_blank', 'noopener');
            else window.location.href = item.url;
          }
        }
      }
    });

    // Detect Mac for shortcut display
    const hint = $('#shortcutHint');
    if (hint && !navigator.platform.toUpperCase().includes('MAC')) {
      hint.textContent = 'Ctrl K';
    }
  }

})();
