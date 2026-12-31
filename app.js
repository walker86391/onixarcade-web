(() => {
  'use strict';

  const DOWNLOAD_URL = 'https://github.com/walker86391/onix-arcade-releases/releases/latest/download/Onix-Arcade-Setup.exe';
  const RELEASE_API = 'https://api.github.com/repos/walker86391/onix-arcade-releases/releases';
  const SB_URL = 'https://pvyubisvblpyhxhrojeu.supabase.co';
  const SB_KEY = 'sb_publishable_SKTOnpnFxRdyhe5p1Hmw6w_nWLUJpTu';
  const SESSION_DL_KEY = 'onix_dl_counted_v1';
  const CACHE_DL_KEY = 'onix_dl_cached_count';
  const PRIOR_DOWNLOADS_OFFSET = 32; // Prior downloads before v1.0.0 asset was replaced with --clobber

  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const games = Array.isArray(window.ONIX_GAMES) ? window.ONIX_GAMES : [];

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function formatPlayTime(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  // =========================================================================
  // ACT 1 — Obsidian Vault Shutter Entrance + Hero Parallax
  // =========================================================================
  function initEntrance() {
    const shutter = document.getElementById('vault-shutter');
    if (!shutter || prefersReduced()) {
      document.body.classList.add('vault-entered');
      if (shutter) shutter.classList.add('is-gone');
      return;
    }
    requestAnimationFrame(() => {
      shutter.classList.add('is-arming');
      setTimeout(() => {
        shutter.classList.add('is-open');
        document.body.classList.add('vault-entered');
      }, 280);
      setTimeout(() => shutter.classList.add('is-gone'), 1350);
    });

    const heroImg = document.getElementById('hero-img');
    if (heroImg && window.matchMedia('(hover: hover)').matches) {
      let tx = 0, ty = 0, cx = 0, cy = 0;
      window.addEventListener('pointermove', (e) => {
        tx = ((e.clientX / window.innerWidth) - 0.5) * -18;
        ty = ((e.clientY / window.innerHeight) - 0.5) * -12;
      }, { passive: true });
      const tick = () => {
        cx += (tx - cx) * 0.06;
        cy += (ty - cy) * 0.06;
        heroImg.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0) scale(1.04)`;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  // Scroll rail + nav bar state + reveal observer
  function initChrome() {
    const rail = document.getElementById('scroll-rail-fill');
    const nav = document.getElementById('nav-bar');
    const onScroll = () => {
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (rail) rail.style.width = `${Math.min(100, (y / max) * 100).toFixed(2)}%`;
      if (nav) nav.classList.toggle('scrolled', y > 28);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const reveals = document.querySelectorAll('[data-reveal]');
    if ('IntersectionObserver' in window && !prefersReduced()) {
      const io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            io.unobserve(entry.target);
          }
        }
      }, { threshold: 0.14 });
      reveals.forEach((el) => io.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add('in-view'));
    }
  }

  // Magnetic button feedback
  function initMagnetics() {
    if (prefersReduced() || !window.matchMedia('(hover: hover)').matches) return;
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = Math.max(-8, Math.min(8, (e.clientX - (r.left + r.width / 2)) * 0.12));
        const dy = Math.max(-6, Math.min(6, (e.clientY - (r.top + r.height / 2)) * 0.14));
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  // =========================================================================
  // ACT 2 — Pinned Horizontal Scroll-Storytelling Showcase
  // =========================================================================
  const FEATURED_IDS = ['gta5enhanced', 'rdr', 'f1race', 'lowsun', 'forzahorizon2', 'hollowknight'];

  function renderUniverse() {
    const track = document.getElementById('universe-track');
    if (!track) return;
    const featured = FEATURED_IDS
      .map((id) => games.find((g) => g.id === id))
      .filter(Boolean);
    track.innerHTML = featured.map((g, i) => `
      <article class="universe-slide" data-game-id="${esc(g.id)}" tabindex="0" role="button" aria-label="Open ${esc(g.title)} showcase">
        <img src="/${esc(g.image)}" alt="${esc(g.title)}" loading="lazy" />
        <div class="universe-slide-body">
          <span class="universe-slide-tag">${esc(`0${i + 1} · ${g.devFav ? 'Dev Fav' : g.sourceBadge}`)}</span>
          <h3>${esc(g.title)}</h3>
          <p>${esc(g.description)}</p>
        </div>
      </article>
    `).join('');

    track.querySelectorAll('.universe-slide').forEach((slide) => {
      const open = () => openGameModal(slide.dataset.gameId);
      slide.addEventListener('click', open);
      slide.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
    });

    const idxEl = document.getElementById('universe-idx');
    const pin = document.getElementById('universe-pin');
    if (!prefersReduced() && window.gsap && window.ScrollTrigger && pin && window.innerWidth >= 820) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      const getShift = () => Math.max(0, track.scrollWidth - window.innerWidth + 48);
      window.gsap.to(track, {
        x: () => -getShift(),
        ease: 'none',
        scrollTrigger: {
          trigger: '#universe',
          start: 'top top',
          end: () => `+=${Math.max(900, getShift() * 0.95)}`,
          pin: true,
          scrub: 0.65,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (idxEl) {
              const cur = Math.min(featured.length, Math.max(1, Math.round(self.progress * (featured.length - 1)) + 1));
              idxEl.textContent = String(cur).padStart(2, '0');
            }
          },
        },
      });
    } else {
      track.style.overflowX = 'auto';
      track.style.scrollSnapType = 'x mandatory';
    }
  }

  // =========================================================================
  // ACT 3 — Interactive 46-Game Vault & Expanding Showcase Modal
  // =========================================================================
  const RACING_IDS = new Set([
    'forzahorizon2', 'gt3', 'nfsmw', 'nfsu2revived', 'nfspu', 'librecorsa',
    'f1race', 'highvale', 'meridiandrive', 'shutoedenfall', 'tashkentdrive',
    'komorebi', 'noflatground', 'passosera', 'lowsun', 'supertuxkart',
  ]);
  let currentFilter = 'all';
  let expandedVault = false;
  let activeModalList = games;
  let activeModalIdx = 0;

  function filteredGames() {
    switch (currentFilter) {
      case 'devfav': return games.filter((g) => g.devFav);
      case 'best': return games.filter((g) => g.bestPerforming);
      case 'offline': return games.filter((g) => g.playMode === 'offline');
      case 'multiplayer': return games.filter((g) => g.multiplayer);
      case 'racing': return games.filter((g) => RACING_IDS.has(g.id));
      default: return games;
    }
  }

  function renderVault() {
    const grid = document.getElementById('vault-grid');
    const countEl = document.getElementById('vault-count');
    const expandBtn = document.getElementById('vault-expand-btn');
    if (!grid) return;

    const list = filteredGames();
    activeModalList = list;
    const shown = expandedVault || list.length <= 16 ? list : list.slice(0, 16);
    if (countEl) countEl.textContent = `${list.length} title${list.length === 1 ? '' : 's'}`;
    if (expandBtn) {
      expandBtn.style.display = list.length > 16 ? 'inline-flex' : 'none';
      expandBtn.textContent = expandedVault ? 'Show Fewer Titles' : `Show All ${list.length} Titles`;
    }

    grid.innerHTML = shown.map((g) => `
      <button type="button" class="game-card${g.devFav ? ' dev-fav' : ''}" data-game-id="${esc(g.id)}">
        <img src="/${esc(g.image)}" alt="${esc(g.title)}" loading="lazy" />
        ${g.devFav ? '<span class="dev-fav-chip">Dev Fav</span>' : ''}
        <span class="card-badges">
          <span class="mini-tag ${g.playMode === 'offline' ? 'offline' : 'online'}">${g.playMode === 'offline' ? 'Offline' : 'Online'}</span>
          ${g.multiplayer ? '<span class="mini-tag mp">MP</span>' : ''}
          ${g.bestPerforming ? '<span class="mini-tag best">★</span>' : ''}
        </span>
        <span class="game-card-info">
          <span class="game-card-title">${esc(g.title)}</span>
          <span class="game-card-sub">${esc(g.subtitle)}</span>
        </span>
      </button>
    `).join('');

    grid.querySelectorAll('.game-card').forEach((card) => {
      card.addEventListener('click', () => openGameModal(card.dataset.gameId));
      if (!prefersReduced() && window.matchMedia('(hover: hover)').matches) {
        card.addEventListener('pointermove', (e) => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          const rx = (0.5 - py) * 7;
          const ry = (px - 0.5) * 9;
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
          card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
          card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        });
        card.addEventListener('pointerleave', () => { card.style.transform = ''; });
      }
    });
  }

  function initVaultControls() {
    document.querySelectorAll('#filter-bar .filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#filter-bar .filter-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter || 'all';
        renderVault();
      });
    });
    document.getElementById('vault-expand-btn')?.addEventListener('click', () => {
      expandedVault = !expandedVault;
      renderVault();
    });
  }

  function openGameModal(gameId) {
    const modal = document.getElementById('game-modal');
    if (!modal) return;
    let idx = activeModalList.findIndex((g) => g.id === gameId);
    let g = idx >= 0 ? activeModalList[idx] : games.find((x) => x.id === gameId);
    if (!g) return;
    if (idx < 0) { activeModalList = games; idx = games.indexOf(g); }
    activeModalIdx = idx;

    document.getElementById('gm-img').src = `/${g.image}`;
    document.getElementById('gm-img').alt = g.title;
    document.getElementById('gm-title').textContent = g.title;
    document.getElementById('gm-desc').textContent = g.description;
    document.getElementById('gm-year').textContent = g.released || '—';
    document.getElementById('gm-eng').textContent = g.sourceBadge || 'WebGL';
    document.getElementById('gm-mode').textContent = g.playMode === 'offline' ? 'Offline' : 'Online';
    document.getElementById('gm-gfx').textContent = g.graphics === 'bad' ? 'Classic' : 'High / Modern';

    const pills = [
      `<span class="mini-tag ${g.playMode === 'offline' ? 'offline' : 'online'}">${g.playMode === 'offline' ? 'Offline' : 'Online'}</span>`,
      g.multiplayer ? '<span class="mini-tag mp">Multiplayer</span>' : '',
      g.bestPerforming ? '<span class="mini-tag best">Best Performing</span>' : '',
      g.devFav ? '<span class="mini-tag" style="background:rgba(58,38,6,0.92);color:#fef08a;border:1px solid rgba(250,204,21,0.82);">Developer\'s Fav</span>' : '',
    ].filter(Boolean).join('');
    document.getElementById('gm-pills').innerHTML = pills;
    modal.classList.add('open');
  }

  function closeGameModal() {
    document.getElementById('game-modal')?.classList.remove('open');
  }

  function initModals() {
    const gm = document.getElementById('game-modal');
    const sm = document.getElementById('smart-modal');
    document.getElementById('gm-close')?.addEventListener('click', closeGameModal);
    gm?.addEventListener('click', (e) => { if (e.target === gm) closeGameModal(); });
    document.getElementById('gm-prev')?.addEventListener('click', () => {
      if (!activeModalList.length) return;
      activeModalIdx = (activeModalIdx - 1 + activeModalList.length) % activeModalList.length;
      openGameModal(activeModalList[activeModalIdx].id);
    });
    document.getElementById('gm-next')?.addEventListener('click', () => {
      if (!activeModalList.length) return;
      activeModalIdx = (activeModalIdx + 1) % activeModalList.length;
      openGameModal(activeModalList[activeModalIdx].id);
    });

    const closeSmart = () => sm?.classList.remove('open');
    document.getElementById('sm-close')?.addEventListener('click', closeSmart);
    document.getElementById('sm-done')?.addEventListener('click', closeSmart);
    sm?.addEventListener('click', (e) => { if (e.target === sm) closeSmart(); });

    document.querySelectorAll('[data-open-download]').forEach((el) => {
      el.addEventListener('click', () => {
        closeGameModal();
        triggerDownloadAndGuide();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeGameModal(); closeSmart(); }
      if (gm?.classList.contains('open')) {
        if (e.key === 'ArrowRight') document.getElementById('gm-next')?.click();
        if (e.key === 'ArrowLeft') document.getElementById('gm-prev')?.click();
      }
    });
  }

  // =========================================================================
  // ACT 4 — Interactive 5-Profile Deck + Live Animated Cosmetics Preview
  // =========================================================================
  const DEMO_PROFILES = [
    { name: 'Shivam', border: 999, rank: 1, title: 'DEV', bg: '/assets/games/profiles-bg.jpg' },
    { name: 'Racer', border: 106, rank: null, title: 'Chronos', bg: '/assets/games/f1race-bg.jpg' },
    { name: 'NightOwl', border: 206, rank: 2, title: 'World Walker', bg: '/assets/games/lowsun-bg.jpg' },
    { name: 'Ghost', border: 105, rank: 3, title: '', bg: '/assets/games/hk-bg.jpg' },
    { name: 'SlimeKid', border: 102, rank: null, title: '', bg: '/assets/games/gta5enhanced-bg.jpg' },
  ];
  const BORDER_CHOICES = [
    { id: 999, label: 'DEV Storm', title: 'DEV' },
    { id: 901, label: '#1 Gold Crown', title: 'Champion' },
    { id: 106, label: 'Dragon Hellfire', title: 'Chronos' },
    { id: 102, label: 'Toxic Slime', title: '' },
    { id: 105, label: 'Heavenly Clouds', title: '' },
    { id: 206, label: 'Cosmic Void', title: 'World Walker' },
    { id: 306, label: 'Eclipse Crown', title: 'Unbroken' },
  ];
  let activeProfileIdx = 0;

  function renderProfilesDemo() {
    const deck = document.getElementById('profiles-deck');
    const switcher = document.getElementById('border-switcher');
    const bgEl = document.getElementById('profiles-bg');
    if (!deck || !switcher) return;

    const renderAvatar = (p) => {
      if (window.OnixCosmetics?.renderAvatarWithBorderHtml) {
        return window.OnixCosmetics.renderAvatarWithBorderHtml({
          displayName: p.name,
          borderId: p.border,
          rank: p.rank,
          rareTitle: p.title,
          size: 86,
          shape: 'circle',
          showRankBadge: Boolean(p.rank),
        });
      }
      return `<div style="width:86px;height:86px;border-radius:50%;background:#1e293b;display:flex;align-items:center;justify-content:center;font-weight:800;">${esc(p.name[0])}</div>`;
    };

    deck.innerHTML = DEMO_PROFILES.map((p, i) => `
      <button type="button" class="profile-slot${i === activeProfileIdx ? ' active' : ''}" data-idx="${i}">
        <span class="profile-card">${renderAvatar(p)}</span>
        <span class="profile-name">${esc(p.name)}</span>
        <span class="profile-settings-chip">⚙ Settings</span>
      </button>
    `).join('');

    const cur = DEMO_PROFILES[activeProfileIdx];
    if (bgEl && cur?.bg) bgEl.style.backgroundImage = `url('${cur.bg}')`;

    deck.querySelectorAll('.profile-slot').forEach((slot) => {
      slot.addEventListener('click', () => {
        activeProfileIdx = Number(slot.dataset.idx) || 0;
        renderProfilesDemo();
      });
    });

    switcher.innerHTML = BORDER_CHOICES.map((b) => `
      <button type="button" class="border-btn${cur.border === b.id ? ' active' : ''}" data-bid="${b.id}" data-title="${esc(b.title)}">${esc(b.label)}</button>
    `).join('');

    switcher.querySelectorAll('.border-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        DEMO_PROFILES[activeProfileIdx].border = Number(btn.dataset.bid);
        DEMO_PROFILES[activeProfileIdx].title = btn.dataset.title || '';
        renderProfilesDemo();
      });
    });
  }

  // =========================================================================
  // ACT 5 — Live Supabase Top 15 Leaderboard
  // =========================================================================
  async function loadLeaderboard() {
    const listEl = document.getElementById('lb-list');
    const noteEl = document.getElementById('lb-note');
    if (!listEl) return;
    try {
      const res = await fetch(`${SB_URL}/rest/v1/leaderboard_top15?select=*&order=total_seconds.desc&limit=15`, {
        headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        listEl.innerHTML = '<div class="lb-row" style="grid-template-columns:1fr;text-align:center;color:#a39d94;">Be the first player on the live Top 15 board — download Onix-Arcade, create your profile, and play!</div>';
        if (noteEl) noteEl.textContent = 'Connected live to Supabase · 0 ranked profiles yet.';
        return;
      }
      listEl.innerHTML = rows.map((p, i) => {
        const rank = i + 1;
        const avatar = window.OnixCosmetics?.renderAvatarWithBorderHtml
          ? window.OnixCosmetics.renderAvatarWithBorderHtml({
              avatarUrl: p.inner_avatar_url || '',
              displayName: p.display_name || p.username || 'Player',
              borderId: Number(p.equipped_border_id || 0),
              rank: rank <= 3 ? rank : null,
              rareTitle: p.equipped_title || '',
              size: 52,
              shape: 'circle',
              showRankBadge: rank <= 3,
            })
          : esc((p.display_name || 'P')[0]);
        return `
          <div class="lb-row${rank <= 3 ? ` rank-${rank}` : ''}">
            <div class="lb-rank">#${rank}</div>
            <div>${avatar}</div>
            <div class="lb-who"><strong>${esc(p.display_name || p.username || 'Player')}</strong><span>@${esc(p.username || 'player')}</span></div>
            <div class="lb-time">${esc(formatPlayTime(p.total_seconds || 0))}</div>
          </div>
        `;
      }).join('');
      if (noteEl) noteEl.textContent = `Live Supabase standings · Showing top ${rows.length} profile${rows.length === 1 ? '' : 's'}.`;
    } catch {
      listEl.innerHTML = '<div class="lb-row" style="grid-template-columns:1fr;text-align:center;color:#a39d94;">Leaderboard temporarily offline. Live rankings appear automatically inside the desktop launcher.</div>';
      if (noteEl) noteEl.textContent = 'Could not reach Supabase right now.';
    }
  }

  // =========================================================================
  // ACT 6 — Architecture Comparator & FAQ
  // =========================================================================
  const ARCH_DATA = {
    onix: {
      title: 'ONIX-ARCADE — Free Desktop Launcher',
      summary: 'Your own GPU renders every frame cleanly inside a play-only fullscreen Windows app. 5 profiles share 1 cached download, saving massive disk space with zero monthly subscription.',
      metrics: [
        { label: 'Monthly Price', val: '$0 / mo', note: 'No rented cloud GPUs', hi: true },
        { label: 'Game Library', val: '68 Games', note: 'Aligned series & live tags', hi: true },
        { label: 'Storage Strategy', val: 'Shared Cache', note: 'Safe in %LOCALAPPDATA%' },
      ],
    },
    cloud: {
      title: 'Cloud Rental Services',
      summary: 'Rents a remote GPU per player and mails you compressed video. Works on basic hardware, but adds monthly fees, evening queues, and H.264/AV1 input delay.',
      metrics: [
        { label: 'Monthly Price', val: '$15–25', note: 'Recurring subscription' },
        { label: 'Input Latency', val: '38–90 ms', note: 'Encode + round-trip lag' },
        { label: 'Visual Output', val: 'Compressed', note: 'Macroblocking on fast motion' },
      ],
    },
    store: {
      title: 'Traditional Game Stores',
      summary: 'Native speed on your GPU, but buries your SSD under 100–150 GB installs, massive update queues, and heavy background launchers.',
      metrics: [
        { label: 'Disk Footprint', val: '100+ GB', note: 'Per modern open-world game' },
        { label: 'Boot Time', val: 'Hours', note: 'Long download + patch nights' },
        { label: 'Profile Sharing', val: 'Clunky', note: 'Separate accounts & logins' },
      ],
    },
  };

  function renderArch(key) {
    const panel = document.getElementById('arch-panel');
    const data = ARCH_DATA[key] || ARCH_DATA.onix;
    if (!panel) return;
    panel.innerHTML = `
      <h3 style="margin:0;font-family:var(--font-display);font-size:34px;text-transform:uppercase;">${esc(data.title)}</h3>
      <p style="margin:10px 0 0;max-width:720px;font-size:15px;line-height:1.65;color:#c9c4bc;">${esc(data.summary)}</p>
      <div class="arch-metrics">
        ${data.metrics.map((m) => `
          <div class="arch-metric${m.hi ? ' hi' : ''}">
            <span>${esc(m.label)}</span>
            <strong>${esc(m.val)}</strong>
            <small>${esc(m.note)}</small>
          </div>
        `).join('')}
      </div>
    `;
  }

  function initArch() {
    renderArch('onix');
    document.querySelectorAll('#arch-tabs .arch-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#arch-tabs .arch-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderArch(btn.dataset.arch);
      });
    });
  }

  const FAQS = [
    ['Why is Onix-Arcade completely free?', 'Your own PC renders every frame — we don’t rent expensive cloud GPUs to bill you monthly for.'],
    ['Does Onix-Arcade work on potato / low-end PCs?', 'Yes. Onix-Arcade detects your CPU, GPU, and RAM once and picks Eco, High, or Ultra settings automatically, with resolution scaling (720p down to 480p), Best Performing badges, and high-performance GPU pinning.'],
    ['Is Onix-Arcade a free cloud gaming alternative?', 'Yes. Unlike paid cloud gaming services with wait queues, time limits, and compressed video streams, Onix-Arcade renders games directly on your Windows PC for $0/month with zero queues.'],
    ['Do 5 profiles take 5× the disk space?', 'No. All 5 profiles share 1 cached game download per title while swapping per-profile IndexedDB, localStorage, and cookie saves automatically.'],
    ['Can I move my game saves to another PC?', 'Yes. Export a checksum-verified .onixsave file from Profile Settings and import it into any profile on any Windows PC.'],
    ['Why does Windows show a blue SmartScreen screen?', 'Independent apps without a paid code-signing certificate trigger SmartScreen. Click "More info" → "Run anyway" to install. Windows Defender scans clean with 0 threats.'],
    ['What controllers work?', 'Xbox, PlayStation 4 DualShock 4, and PlayStation 5 DualSense work right out of the box with auto-detection and per-game key overrides.'],
  ];

  function initFaq() {
    const list = document.getElementById('faq-list');
    if (!list) return;
    list.innerHTML = FAQS.map(([q, a]) => `
      <div class="faq-item">
        <button type="button" class="faq-q"><span>${esc(q)}</span><span aria-hidden="true">+</span></button>
        <div class="faq-a"><p>${esc(a)}</p></div>
      </div>
    `).join('');
    list.querySelectorAll('.faq-q').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const open = item.classList.toggle('open');
        btn.lastElementChild.textContent = open ? '−' : '+';
      });
    });
  }

  // =========================================================================
  // Live Universal GitHub Download Counter (Once per browser session!)
  // =========================================================================
  let dlCount = null;
  function updateDlText() {
    const text = dlCount === null ? 'Loading downloads…' : `${dlCount.toLocaleString('en-US')} download${dlCount === 1 ? '' : 's'}`;
    document.querySelectorAll('.dl-counter-text').forEach((el) => { el.textContent = text; });
  }

  async function initDownloadCounter() {
    try {
      const cached = localStorage.getItem(CACHE_DL_KEY);
      if (cached !== null && Number.isFinite(Number(cached))) {
        dlCount = Number(cached);
        updateDlText();
      }
    } catch {}
    try {
      const res = await fetch(RELEASE_API, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const releases = Array.isArray(data) ? data : [data];
      let totalFromApi = 0;
      let foundAny = false;
      for (const rel of releases) {
        for (const a of (rel?.assets || [])) {
          if (/Onix-Arcade-Setup.*\.exe/i.test(a?.name || '') && typeof a.download_count === 'number') {
            totalFromApi += a.download_count;
            foundAny = true;
          }
        }
      }
      if (foundAny) {
        const liveTotal = PRIOR_DOWNLOADS_OFFSET + totalFromApi;
        const bumped = sessionStorage.getItem(SESSION_DL_KEY) === '1' ? 1 : 0;
        dlCount = Math.max(liveTotal, (dlCount || 0) >= liveTotal ? liveTotal + bumped : liveTotal);
        try { localStorage.setItem(CACHE_DL_KEY, String(dlCount)); } catch {}
        updateDlText();
      }
    } catch {}
  }

  function triggerDownloadAndGuide() {
    try {
      if (sessionStorage.getItem(SESSION_DL_KEY) !== '1') {
        sessionStorage.setItem(SESSION_DL_KEY, '1');
        if (typeof dlCount === 'number') {
          dlCount += 1;
          localStorage.setItem(CACHE_DL_KEY, String(dlCount));
          updateDlText();
        }
      }
    } catch {}
    document.getElementById('smart-modal')?.classList.add('open');
    const a = document.createElement('a');
    a.href = DOWNLOAD_URL;
    a.download = 'Onix-Arcade-Setup.exe';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function boot() {
    initEntrance();
    initChrome();
    initMagnetics();
    renderUniverse();
    initVaultControls();
    renderVault();
    initModals();
    renderProfilesDemo();
    loadLeaderboard();
    initArch();
    initFaq();
    initDownloadCounter();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
