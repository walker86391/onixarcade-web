(() => {
  'use strict';

  const RELEASE_API = 'https://api.github.com/repos/walker86391/onix-arcade-releases/releases/tags/v1.0.0';
  const SESSION_KEY = 'onix_dl_counted_v1';
  const CACHE_KEY = 'onix_dl_cached_count';

  let currentCount = null;

  function formatCount(n) {
    const num = Number(n);
    if (!Number.isFinite(num) || num < 0) return '—';
    return num.toLocaleString('en-US');
  }

  function stylePill(el) {
    el.className = 'onix-dl-counter';
    el.style.cssText = [
      'display:inline-flex',
      'align-items:center',
      'gap:6px',
      'padding:8px 14px',
      'border-radius:999px',
      'border:1px solid rgba(255,255,255,0.16)',
      'background:rgba(12,12,14,0.72)',
      'backdrop-filter:blur(10px)',
      'color:#e6e1da',
      'font:600 12px/1 "IBM Plex Mono",ui-monospace,monospace',
      'letter-spacing:0.02em',
      'white-space:nowrap',
      'box-shadow:0 8px 24px rgba(0,0,0,0.4)',
    ].join(';');
  }

  function renderAll() {
    const text = currentCount === null ? 'Loading downloads…' : `${formatCount(currentCount)} downloads`;
    document.querySelectorAll('.onix-dl-counter-text').forEach((span) => {
      span.textContent = text;
    });
  }

  function attachPills() {
    const links = Array.from(document.querySelectorAll('a[download="Onix-Arcade-Setup.exe"]'));
    for (const link of links) {
      // Skip the small compact top-navbar button so the navbar stays clean.
      if (link.closest('header')) continue;
      if (link.dataset.onixCounterAttached === '1') continue;
      link.dataset.onixCounterAttached = '1';

      const pill = document.createElement('span');
      stylePill(pill);
      pill.setAttribute('aria-live', 'polite');

      const dot = document.createElement('span');
      dot.style.cssText = 'width:7px;height:7px;border-radius:50%;background:#4ade80;box-shadow:0 0 8px rgba(74,222,128,0.85);flex:0 0 auto;';
      const label = document.createElement('span');
      label.className = 'onix-dl-counter-text';
      label.textContent = currentCount === null ? 'Loading downloads…' : `${formatCount(currentCount)} downloads`;

      pill.appendChild(dot);
      pill.appendChild(label);
      link.insertAdjacentElement('afterend', pill);

      link.addEventListener('click', () => {
        try {
          if (sessionStorage.getItem(SESSION_KEY) === '1') return;
          sessionStorage.setItem(SESSION_KEY, '1');
          if (typeof currentCount === 'number') {
            currentCount += 1;
            localStorage.setItem(CACHE_KEY, String(currentCount));
            renderAll();
          }
        } catch {}
      });
    }
  }

  async function fetchUniversalCount() {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached !== null && Number.isFinite(Number(cached))) {
        currentCount = Number(cached);
        renderAll();
      }
    } catch {}
    try {
      const res = await fetch(RELEASE_API, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const assets = Array.isArray(data.assets) ? data.assets : [];
      const exe = assets.find((a) => /Onix-Arcade-Setup\.exe/i.test(a.name || '')) || assets[0];
      if (exe && typeof exe.download_count === 'number') {
        const bumped = sessionStorage.getItem(SESSION_KEY) === '1' ? 1 : 0;
        currentCount = Math.max(exe.download_count, (currentCount || 0) >= exe.download_count ? exe.download_count + bumped : exe.download_count);
        try { localStorage.setItem(CACHE_KEY, String(currentCount)); } catch {}
        renderAll();
      }
    } catch {}
  }

  function start() {
    attachPills();
    fetchUniversalCount();
    try {
      new MutationObserver(() => attachPills()).observe(document.body, { childList: true, subtree: true });
    } catch {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
