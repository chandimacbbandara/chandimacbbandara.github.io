/**
 * Chandima Bandara Portfolio — Unified Interactive Engine
 * Handles Theme, Computational Canvas, Navigation, Scroll Reveals,
 * Skill/Category/Search Filters, Lightbox, Live APIs, and Command Palette.
 */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const GH_USER = 'chandimacbbandara';
  const HF_USER = 'chandimabandara';
  const LINKEDIN_URL = 'https://www.linkedin.com/in/chandima-bandara-b79aba301';
  const CV_URL = 'assets/docs/Chandima%20Bandara.pdf';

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
      setTheme(getTheme() === 'dark' ? 'light' : 'dark');
    });
  }

  /* ==========================================================
     2. Subtle Computational Node-Grid Canvas (#pageCanvas)
     ========================================================== */
  (function initCanvas() {
    const canvas = $('#pageCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = 0, H = 0, dpr = 1;
    let nodes = [];
    const pointer = { x: -9999, y: -9999, active: false };
    let scrollRatio = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = W < 768 ? 20 : 38;
      nodes = [];
      for (let i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.24,
          vy: (Math.random() - 0.5) * 0.24,
          r: Math.random() * 1.4 + 0.9,
          alpha: Math.random() * 0.28 + 0.16,
          depth: Math.random() * 0.5 + 0.4
        });
      }
    }

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', e => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }, { passive: true });
    window.addEventListener('pointerleave', () => { pointer.active = false; }, { passive: true });
    window.addEventListener('scroll', () => {
      const max = Math.max(1, root.scrollHeight - window.innerHeight);
      scrollRatio = Math.min(1, Math.max(0, window.scrollY / max));
    }, { passive: true });

    resize();

    function drawStaticGrid(rgb, isDark) {
      const step = W < 768 ? 72 : 96;
      ctx.strokeStyle = `rgba(${rgb}, ${isDark ? 0.032 : 0.04})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < W; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
      }
      for (let y = 0; y < H; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
      }
      ctx.stroke();
    }

    function frame() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, W, H);
        const isDark = getTheme() !== 'light';
        const rgb = isDark ? '139, 255, 176' : '12, 138, 104';
        drawStaticGrid(rgb, isDark);

        const shift = scrollRatio * 90;
        const maxDist = W < 768 ? 105 : 135;

        for (let i = 0; i < nodes.length; i++) {
          const p = nodes[i];
          if (!reduced) {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < -20) p.x = W + 20;
            else if (p.x > W + 20) p.x = -20;
            if (p.y < -20) p.y = H + 20;
            else if (p.y > H + 20) p.y = -20;
          }

          let rx = p.x;
          let ry = (p.y - shift * p.depth + H * 2) % H;

          if (pointer.active && !reduced) {
            const dx = pointer.x - rx;
            const dy = pointer.y - ry;
            const dist = Math.hypot(dx, dy);
            if (dist < 180 && dist > 1) {
              rx -= (dx / dist) * (1 - dist / 180) * 10;
              ry -= (dy / dist) * (1 - dist / 180) * 10;
            }
          }

          ctx.beginPath();
          ctx.arc(rx, ry, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, ${p.alpha})`;
          ctx.fill();

          for (let j = i + 1; j < nodes.length; j++) {
            const q = nodes[j];
            const qy = (q.y - shift * q.depth + H * 2) % H;
            const d = Math.hypot(rx - q.x, ry - qy);
            if (d < maxDist) {
              ctx.beginPath();
              ctx.moveTo(rx, ry);
              ctx.lineTo(q.x, qy);
              ctx.strokeStyle = `rgba(${rgb}, ${(1 - d / maxDist) * 0.14})`;
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          }
        }
      }
      if (!reduced) requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
    window.addEventListener('themechange', () => {
      if (reduced) requestAnimationFrame(frame);
    });
  })();

  /* ==========================================================
     3. Navigation, Mobile Drawer, Scroll Progress & Scroll-Top
     ========================================================== */
  const navPill = $('#navPill');
  const progressBar = $('#scrollProgress');
  const scrollTopBtn = $('#scrollTop');
  const burgerBtn = $('#burgerBtn');
  const mobileDrawer = $('#mobileDrawer');
  const navLinks = $$('.nav-menu a[href^="#"]');

  function updateScrollUI() {
    const y = window.scrollY;
    const max = Math.max(1, root.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, y / max));
    if (progressBar) progressBar.style.transform = `scaleX(${ratio})`;
    if (navPill) navPill.classList.toggle('scrolled', y > 24);
    if (scrollTopBtn) scrollTopBtn.classList.toggle('show', y > 600);

    if (navLinks.length) {
      const triggerY = y + window.innerHeight * 0.35;
      let matched = null;
      navLinks.forEach(a => {
        const target = $(a.getAttribute('href'));
        if (target && triggerY >= target.offsetTop) matched = a;
      });
      navLinks.forEach(a => a.classList.toggle('active', a === matched));
    }
  }

  window.addEventListener('scroll', updateScrollUI, { passive: true });
  updateScrollUI();

  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  if (burgerBtn && mobileDrawer) {
    burgerBtn.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      burgerBtn.setAttribute('aria-expanded', String(open));
    });
    $$('a', mobileDrawer).forEach(a => {
      a.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        burgerBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ==========================================================
     4. Scroll Reveal Observer
     ========================================================== */
  const revealEls = $$('.reveal, .reveal-left, .reveal-right, .reveal-scale');
  if (revealEls.length) {
    if (reduced || !('IntersectionObserver' in window)) {
      revealEls.forEach(el => el.classList.add('in'));
    } else {
      const io = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
      revealEls.forEach(el => io.observe(el));
    }
  }

  /* ==========================================================
     5. Project Filtering (Categories + Skills + Archive Search)
     ========================================================== */
  const projectCards = $$('.proj-card[data-cat]');
  const filterBtns = $$('.filter-btn');
  const skillBtns = $$('.skill-btn');
  const skillStatus = $('#skillFilterStatus');
  const clearSkillBtn = $('#clearSkillBtn');
  const archiveSearch = $('#archiveSearch');
  const archiveCount = $('#archiveCount');
  const archiveEmpty = $('#archiveEmpty');

  let activeCat = 'all';
  let activeSkill = null;
  let searchQuery = '';

  function applyFilters() {
    if (!projectCards.length) return;
    let visible = 0;

    projectCards.forEach(card => {
      const cats = (card.dataset.cat || '').toLowerCase().split(/\s+/);
      const tech = (card.dataset.tech || '').toLowerCase();
      const text = (card.textContent || '').toLowerCase();

      const okCat = activeCat === 'all' || cats.includes(activeCat);
      const okSkill = !activeSkill || tech.includes(activeSkill);
      const okSearch = !searchQuery || text.includes(searchQuery) || tech.includes(searchQuery);

      const show = okCat && okSkill && okSearch;
      card.classList.toggle('is-hidden', !show);
      if (show) visible++;
    });

    if (skillStatus) {
      if (activeSkill) {
        skillStatus.textContent = `Filtered by "${activeSkill.toUpperCase()}" — ${visible} matching project${visible === 1 ? '' : 's'}.`;
        if (clearSkillBtn) clearSkillBtn.classList.add('visible');
      } else {
        skillStatus.textContent = 'Tip: Click any skill badge to filter matching projects below.';
        if (clearSkillBtn) clearSkillBtn.classList.remove('visible');
      }
    }

    if (archiveCount) {
      archiveCount.textContent = `Showing ${visible} of ${projectCards.length} projects`;
    }
    if (archiveEmpty) {
      archiveEmpty.classList.toggle('show', visible === 0);
    }
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.toggle('active', b === btn));
      activeCat = btn.dataset.filter || 'all';
      applyFilters();
    });
  });

  skillBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const sk = (btn.dataset.skill || '').toLowerCase();
      if (activeSkill === sk) {
        activeSkill = null;
        skillBtns.forEach(b => b.classList.remove('active'));
      } else {
        activeSkill = sk;
        skillBtns.forEach(b => b.classList.toggle('active', b === btn));
        activeCat = 'all';
        filterBtns.forEach(b => b.classList.toggle('active', b.dataset.filter === 'all'));
      }
      applyFilters();
      if (activeSkill) {
        const target = $('#projects');
        if (target) target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });

  if (clearSkillBtn) {
    clearSkillBtn.addEventListener('click', () => {
      activeSkill = null;
      skillBtns.forEach(b => b.classList.remove('active'));
      applyFilters();
    });
  }

  if (archiveSearch) {
    archiveSearch.addEventListener('input', () => {
      searchQuery = archiveSearch.value.trim().toLowerCase();
      applyFilters();
    });
  }

  /* ==========================================================
     6. Image Lightbox
     ========================================================== */
  const lb = $('#lightbox');
  const lbImg = $('#lightboxImg');

  function openLightbox(img) {
    if (!lb || !lbImg || !img) return;
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt || 'Project preview';
    lb.classList.add('open');
    lb.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    if (!lb) return;
    lb.classList.remove('open');
    lb.setAttribute('aria-hidden', 'true');
  }

  if (lb) {
    $$('.proj-media, .ach-media, .achievement-photo, .case-hero-media, .media-item, .gallery-item, .diagram-frame, .project-media').forEach(box => {
      box.addEventListener('click', () => openLightbox($('img', box)));
    });
    lb.addEventListener('click', closeLightbox);
  }

  /* ==========================================================
     7. Live Colombo Clock, GitHub & Hugging Face APIs
     ========================================================== */
  (function initClock() {
    const el = $('#liveClock');
    if (!el) return;
    const fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Colombo',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    const tick = () => { el.textContent = 'Colombo · ' + fmt.format(new Date()); };
    tick();
    setInterval(tick, 1000);
  })();

  function timeAgo(iso) {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (!isFinite(s) || s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    const d = s / 86400;
    if (d < 30) return Math.floor(d) + 'd ago';
    return Math.floor(d / 30) + 'mo ago';
  }

  async function getCachedJSON(url, key, ttl = 600000) {
    try {
      const c = JSON.parse(sessionStorage.getItem(key));
      if (c && Date.now() - c.t < ttl) return c.d;
    } catch (e) {}
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const d = await res.json();
    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d })); } catch (e) {}
    return d;
  }

  (async function syncHuggingFaceLive() {
    const tags = $$('[data-hf-space]');
    const heroHf = $('#heroHfPulse');
    if (!tags.length && !heroHf) return;

    let awake = 0;
    let failed = 0;

    await Promise.all(tags.map(async tag => {
      const slug = tag.dataset.hfSpace;
      const lbl = tag.lastElementChild || tag;
      try {
        const data = await getCachedJSON(`https://huggingface.co/api/spaces/${HF_USER}/${slug}`, `pf_hf_${slug}`, 300000);
        const stage = ((data.runtime && data.runtime.stage) || '').toUpperCase();
        if (stage === 'RUNNING') {
          awake++;
          tag.classList.add('running');
          lbl.textContent = 'HF Space: Running';
        } else if (stage === 'SLEEPING' || stage === 'PAUSED') {
          tag.classList.add('sleeping');
          lbl.textContent = 'HF Space: Sleeping';
        } else {
          lbl.textContent = stage ? `HF Space: ${stage.toLowerCase()}` : 'HF Space';
        }
      } catch (e) {
        failed++;
        lbl.textContent = 'HF Space: Unavailable';
      }
    }));

    if (heroHf) {
      if (failed === tags.length && tags.length > 0) {
        heroHf.textContent = 'hf spaces: unavailable';
        heroHf.classList.add('is-error');
      } else {
        heroHf.textContent = `hf spaces: ${awake}/${tags.length} running`;
        heroHf.classList.add('is-ready');
      }
    }
  })();

  (async function syncGitHubLive() {
    const body = $('#ghLiveBody');
    const status = $('#ghSyncStatus');
    const heroGit = $('#heroGitPulse');
    if (!body && !heroGit) return;

    try {
      const [user, repos, events] = await Promise.all([
        getCachedJSON(`https://api.github.com/users/${GH_USER}`, 'pf_gh_user'),
        getCachedJSON(`https://api.github.com/users/${GH_USER}/repos?per_page=100&sort=pushed`, 'pf_gh_repos'),
        getCachedJSON(`https://api.github.com/users/${GH_USER}/events/public?per_page=20`, 'pf_gh_events').catch(() => [])
      ]);

      const own = repos.filter(r => !r.fork);
      const stars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

      const tally = {};
      own.forEach(r => { if (r.language) tally[r.language] = (tally[r.language] || 0) + 1; });
      const langs = Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const totalLangs = langs.reduce((s, [, n]) => s + n, 0);

      const pushEv = events.find(e => e.type === 'PushEvent');
      let commitMsg = 'Latest repository updates pushed';
      let repoName = own[0] ? own[0].name : '';
      let pushedRel = own[0] ? timeAgo(own[0].pushed_at) : '';

      if (pushEv) {
        const commits = (pushEv.payload && pushEv.payload.commits) || [];
        const last = commits[commits.length - 1];
        repoName = (pushEv.repo.name || '').split('/')[1] || repoName;
        pushedRel = timeAgo(pushEv.created_at);
        commitMsg = last ? last.message.split('\n')[0] : `Pushed commits to ${repoName}`;
      }

      if (heroGit && pushedRel) {
        heroGit.textContent = `github push: ${pushedRel}`;
        heroGit.classList.add('is-ready');
      }
      if (status) {
        status.textContent = 'api synced';
        status.parentElement.classList.add('is-live');
      }

      if (body) {
        const ops = [1, 0.72, 0.48, 0.28];
        body.innerHTML = `
          <div class="gh-kpis">
            <div class="gh-kpi"><b>${user.public_repos ?? '—'}</b><span>Repositories</span></div>
            <div class="gh-kpi"><b>${stars}</b><span>Total Stars</span></div>
            <div class="gh-kpi"><b>${user.followers ?? '—'}</b><span>Followers</span></div>
          </div>
          ${totalLangs ? `
            <div class="lang-bar">
              ${langs.map(([, n], i) => `<i style="flex:${n};opacity:${ops[i]}"></i>`).join('')}
            </div>
            <div class="lang-legend">
              ${langs.map(([name, n], i) => `<span><i style="opacity:${ops[i]}"></i>${name} ${Math.round((n / totalLangs) * 100)}%</span>`).join('')}
            </div>
          ` : ''}
          <div class="git-term">
            <div><span class="p">$</span> git log -1 <span class="m">(${repoName} · ${pushedRel})</span></div>
            <div>${commitMsg.replace(/</g, '&lt;')}</div>
          </div>
          <ul class="recent-repos">
            ${own.slice(0, 3).map(r => `
              <li>
                <a href="${r.html_url}" target="_blank" rel="noopener">
                  <span>${r.name}</span>
                  <small>${r.language || 'Code'} · ${timeAgo(r.pushed_at)}</small>
                </a>
              </li>
            `).join('')}
          </ul>
        `;
      }
    } catch (err) {
      if (status) {
        status.textContent = 'api unavailable';
        status.parentElement.classList.add('is-error');
      }
      if (heroGit) {
        heroGit.textContent = 'github: unavailable';
        heroGit.classList.add('is-error');
      }
      if (body) {
        body.innerHTML = `<p style="font-size:0.9rem;color:var(--ink-muted);margin:0;">Unable to load live GitHub data right now. View repositories directly at <a href="https://github.com/${GH_USER}" target="_blank" rel="noopener" style="color:var(--accent);">github.com/${GH_USER} ↗</a></p>`;
      }
    }
  })();

  /* ==========================================================
     8. Contact Helpers & Optional MLP Lab Toggle
     ========================================================== */
  const copyEmailBtn = $('#copyEmailBtn');
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', async function () {
      try {
        await navigator.clipboard.writeText('chandimacbbandara@gmail.com');
        this.textContent = 'Copied!';
        setTimeout(() => { this.textContent = 'Copy email'; }, 2000);
      } catch (e) {
        this.textContent = 'chandimacbbandara@gmail.com';
      }
    });
  }

  const phoneBtn = $('#phoneBtn');
  if (phoneBtn) {
    phoneBtn.addEventListener('click', function () {
      const shown = this.dataset.shown === '1';
      this.dataset.shown = shown ? '0' : '1';
      const lbl = $('#phoneLabel');
      if (lbl) lbl.textContent = shown ? 'Click to reveal' : this.dataset.phone;
    });
  }

  const mlpToggleBtn = $('#mlpToggleBtn');
  const mlpBody = $('#mlpLabBody');
  if (mlpToggleBtn && mlpBody) {
    mlpToggleBtn.addEventListener('click', () => {
      const open = mlpBody.classList.toggle('open');
      mlpToggleBtn.textContent = open ? 'Hide Interactive Lab' : 'Launch Interactive Lab';
    });
  }

  /* ==========================================================
     9. Command Palette (Ctrl / ⌘ + K)
     ========================================================== */
  const cmdk = $('#cmdk');
  const cmdkInput = $('#cmdkInput');
  const cmdkList = $('#cmdkList');
  const cmdOpenBtn = $('#cmdOpenBtn');
  const hint = $('#shortcutHint');

  if (hint) {
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    hint.textContent = isMac ? '⌘K' : 'Ctrl K';
  }

  if (cmdk && cmdkInput && cmdkList) {
    let commands = [];
    let filtered = [];
    let selIdx = 0;

    function buildCommands() {
      const list = [
        { label: 'Home', kind: 'page', run: () => { window.location.href = 'index.html#home'; } },
        { label: 'About & Live GitHub', kind: 'section', run: () => { window.location.href = 'index.html#about'; } },
        { label: 'Technical Skills', kind: 'section', run: () => { window.location.href = 'index.html#skills'; } },
        { label: 'Featured Projects', kind: 'section', run: () => { window.location.href = 'index.html#projects'; } },
        { label: 'All Projects Archive', kind: 'page', run: () => { window.location.href = 'projects.html'; } },
        { label: 'Professional Experience (Kingteza)', kind: 'section', run: () => { window.location.href = 'index.html#experience'; } },
        { label: 'Currently Exploring', kind: 'section', run: () => { window.location.href = 'index.html#exploring'; } },
        { label: 'Contact', kind: 'section', run: () => { window.location.href = 'index.html#contact'; } },
        { label: 'Toggle Light / Dark Theme', kind: 'action', run: () => { if (themeToggle) themeToggle.click(); } },
        { label: 'Download CV (PDF)', kind: 'link', run: () => window.open(CV_URL, '_blank', 'noopener') },
        { label: 'Open GitHub Profile', kind: 'link', run: () => window.open(`https://github.com/${GH_USER}`, '_blank', 'noopener') },
        { label: 'Open LinkedIn Profile', kind: 'link', run: () => window.open(LINKEDIN_URL, '_blank', 'noopener') },
        { label: 'DengueRadar — Risk Mapping', kind: 'case study', run: () => { window.location.href = 'dengue-radar.html'; } },
        { label: 'Preflight 3D — Video Quality Assessment', kind: 'case study', run: () => { window.location.href = 'preflight-3d.html'; } },
        { label: 'AI Car Damage Detection', kind: 'case study', run: () => { window.location.href = 'car-damage-detection.html'; } },
        { label: 'Intelligent Task Allocation', kind: 'case study', run: () => { window.location.href = 'intelligent-employee-task-allocation.html'; } },
        { label: 'Semantic Priority Analysis', kind: 'case study', run: () => { window.location.href = 'semantic-priority.html'; } },
        { label: 'AI Resume Screening', kind: 'case study', run: () => { window.location.href = 'resume-screening.html'; } },
        { label: 'SCMS Web', kind: 'case study', run: () => { window.location.href = 'scms-web.html'; } },
        { label: 'SCMS Mobile', kind: 'case study', run: () => { window.location.href = 'scms-mobile.html'; } },
        { label: 'Student Retention Analysis', kind: 'case study', run: () => { window.location.href = 'student-retention-analysis.html'; } },
        { label: 'VeloRent — Car Rental System', kind: 'case study', run: () => { window.location.href = 'velorent.html'; } },
        { label: 'Student Mental Health Detection', kind: 'case study', run: () => { window.location.href = 'mental-health.html'; } },
        { label: 'Tech-Triathlon 2026', kind: 'case study', run: () => { window.location.href = 'tech-triathlon.html'; } }
      ];
      return list;
    }

    function renderCmdk() {
      const q = cmdkInput.value.trim().toLowerCase();
      filtered = commands.filter(c => (c.label + ' ' + c.kind).toLowerCase().includes(q));
      selIdx = Math.min(selIdx, Math.max(0, filtered.length - 1));
      cmdkList.innerHTML = filtered.length
        ? filtered.map((c, i) => `<li class="cmdk-item" role="option" aria-selected="${i === selIdx}" data-idx="${i}"><span>${c.label}</span><small>${c.kind}</small></li>`).join('')
        : '<li class="cmdk-item"><span>No matching results</span></li>';

      $$('[data-idx]', cmdkList).forEach(li => {
        li.addEventListener('click', () => {
          const item = filtered[+li.dataset.idx];
          closeCmdk();
          if (item) item.run();
        });
      });
    }

    function openCmdk() {
      commands = buildCommands();
      cmdkInput.value = '';
      selIdx = 0;
      cmdk.hidden = false;
      renderCmdk();
      setTimeout(() => cmdkInput.focus(), 20);
    }

    function closeCmdk() {
      cmdk.hidden = true;
    }

    if (cmdOpenBtn) cmdOpenBtn.addEventListener('click', openCmdk);
    cmdkInput.addEventListener('input', () => { selIdx = 0; renderCmdk(); });
    cmdkInput.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); selIdx = (selIdx + 1) % Math.max(1, filtered.length); renderCmdk(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); selIdx = (selIdx - 1 + filtered.length) % Math.max(1, filtered.length); renderCmdk(); }
      else if (e.key === 'Enter' && filtered[selIdx]) { e.preventDefault(); const it = filtered[selIdx]; closeCmdk(); it.run(); }
    });
    cmdk.addEventListener('mousedown', e => { if (e.target === cmdk) closeCmdk(); });

    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        cmdk.hidden ? openCmdk() : closeCmdk();
      } else if (e.key === 'Escape') {
        if (!cmdk.hidden) closeCmdk();
        if (lb && lb.classList.contains('open')) closeLightbox();
      }
    });
  }
})();
