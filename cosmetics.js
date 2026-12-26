/**
 * Onix-Arcade Cosmetics & Campaigns System
 * ----------------------------------------
 * Shared module for both browser (window.OnixCosmetics) and Node.js (module.exports).
 * Defines all 21 unlockable animated avatar environments, rare titles,
 * unlock evaluation logic, auto-unequip reconciliation rules, and avatar markup helpers.
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined' && root) {
    root.OnixCosmetics = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  const MAX_PROFILES_PER_ACCOUNT = 5;

  const COSMETIC_ROWS = Object.freeze([
    Object.freeze({
      id: 'playtime',
      label: 'Playtime',
      subtitle: 'Total hours spent in Onix-Arcade',
      metric: 'totalSeconds',
    }),
    Object.freeze({
      id: 'games',
      label: 'Unique Games (1h+)',
      subtitle: 'Different titles played for at least 1 hour',
      metric: 'gamesPlayed1h',
    }),
    Object.freeze({
      id: 'streak',
      label: 'Daily Streak',
      subtitle: 'Best consecutive daily play streak',
      metric: 'bestStreak',
    }),
    Object.freeze({
      id: 'rank',
      label: 'Top 3 Crowns',
      subtitle: 'Exclusive live Leaderboard Top 3 environments',
      metric: 'leaderboardRank',
    }),
  ]);

  const COSMETIC_ITEMS = Object.freeze([
    // --- Row: playtime (6) ---
    Object.freeze({
      id: 101,
      row: 'playtime',
      name: 'Embers',
      description: 'Warm rising sparks drifting around your avatar.',
      metric: 'totalSeconds',
      threshold: 600,
      thresholdLabel: '10m',
      rarity: 'common',
      accent: '#fb923c',
      rareTitle: null,
      envClass: 'onix-env-101',
    }),
    Object.freeze({
      id: 102,
      row: 'playtime',
      name: 'Toxic Slime',
      description: 'Acidic glowing droplets oozing from the rim.',
      metric: 'totalSeconds',
      threshold: 3600,
      thresholdLabel: '1h',
      rarity: 'uncommon',
      accent: '#84cc16',
      rareTitle: null,
      envClass: 'onix-env-102',
    }),
    Object.freeze({
      id: 103,
      row: 'playtime',
      name: 'Frost Mist',
      description: 'Sub-zero vapor and crystalline flakes orbiting quietly.',
      metric: 'totalSeconds',
      threshold: 18000,
      thresholdLabel: '5h',
      rarity: 'rare',
      accent: '#67e8f9',
      rareTitle: null,
      envClass: 'onix-env-103',
    }),
    Object.freeze({
      id: 104,
      row: 'playtime',
      name: 'Stormfront',
      description: 'Crackling violet lightning arcs across dark storm clouds.',
      metric: 'totalSeconds',
      threshold: 54000,
      thresholdLabel: '15h',
      rarity: 'epic',
      accent: '#a855f7',
      rareTitle: null,
      envClass: 'onix-env-104',
    }),
    Object.freeze({
      id: 105,
      row: 'playtime',
      name: 'Heavenly Clouds',
      description: 'Drifting sunlit clouds wrapped in a serene sky halo.',
      metric: 'totalSeconds',
      threshold: 144000,
      thresholdLabel: '40h',
      rarity: 'legendary',
      accent: '#e0f2fe',
      rareTitle: null,
      envClass: 'onix-env-105',
    }),
    Object.freeze({
      id: 106,
      row: 'playtime',
      name: 'Dragon Hellfire',
      description: 'Roaring crimson-amber flames licking around your frame.',
      metric: 'totalSeconds',
      threshold: 360000,
      thresholdLabel: '100h',
      rarity: 'mythic',
      accent: '#ef4444',
      rareTitle: 'Chronos',
      envClass: 'onix-env-106',
    }),

    // --- Row: games (6, unique games >= 1h) ---
    Object.freeze({
      id: 201,
      row: 'games',
      name: 'Arcade Spark',
      description: 'Electric cabinet sparks pulsing with retro energy.',
      metric: 'gamesPlayed1h',
      threshold: 1,
      thresholdLabel: '1 game',
      rarity: 'common',
      accent: '#38bdf8',
      rareTitle: null,
      envClass: 'onix-env-201',
    }),
    Object.freeze({
      id: 202,
      row: 'games',
      name: 'Neon Circuit',
      description: 'Glowing cyan and magenta traces racing the perimeter.',
      metric: 'gamesPlayed1h',
      threshold: 5,
      thresholdLabel: '5 games',
      rarity: 'uncommon',
      accent: '#22d3ee',
      rareTitle: null,
      envClass: 'onix-env-202',
    }),
    Object.freeze({
      id: 203,
      row: 'games',
      name: 'Cherry Blossom',
      description: 'Soft falling sakura petals carried by a spring breeze.',
      metric: 'gamesPlayed1h',
      threshold: 8,
      thresholdLabel: '8 games',
      rarity: 'rare',
      accent: '#f9a8d4',
      rareTitle: null,
      envClass: 'onix-env-203',
    }),
    Object.freeze({
      id: 204,
      row: 'games',
      name: 'Emerald Vortex',
      description: 'Swirling jade energy ribbons spiraling inward.',
      metric: 'gamesPlayed1h',
      threshold: 10,
      thresholdLabel: '10 games',
      rarity: 'epic',
      accent: '#10b981',
      rareTitle: null,
      envClass: 'onix-env-204',
    }),
    Object.freeze({
      id: 205,
      row: 'games',
      name: 'Prism Aurora',
      description: 'Shifting northern lights shimmering in spectral waves.',
      metric: 'gamesPlayed1h',
      threshold: 20,
      thresholdLabel: '20 games',
      rarity: 'legendary',
      accent: '#34d399',
      rareTitle: null,
      envClass: 'onix-env-205',
    }),
    Object.freeze({
      id: 206,
      row: 'games',
      name: 'Cosmic Singularity',
      description: 'Rotating accretion disk and deep-space starlight.',
      metric: 'gamesPlayed1h',
      threshold: 30,
      thresholdLabel: '30 games',
      rarity: 'mythic',
      accent: '#818cf8',
      rareTitle: 'World Walker',
      envClass: 'onix-env-206',
    }),

    // --- Row: streak (6, best daily streak) ---
    Object.freeze({
      id: 301,
      row: 'streak',
      name: 'Dawn Glow',
      description: 'First light of morning warming the avatar horizon.',
      metric: 'bestStreak',
      threshold: 1,
      thresholdLabel: '1d',
      rarity: 'common',
      accent: '#fdba74',
      rareTitle: null,
      envClass: 'onix-env-301',
    }),
    Object.freeze({
      id: 302,
      row: 'streak',
      name: 'Tide Pulse',
      description: 'Rhythmic oceanic ripples rolling softly outward.',
      metric: 'bestStreak',
      threshold: 3,
      thresholdLabel: '3d',
      rarity: 'uncommon',
      accent: '#0ea5e9',
      rareTitle: null,
      envClass: 'onix-env-302',
    }),
    Object.freeze({
      id: 303,
      row: 'streak',
      name: 'Solar Flare',
      description: 'Radiant coronal arcs erupting from a golden core.',
      metric: 'bestStreak',
      threshold: 7,
      thresholdLabel: '7d',
      rarity: 'rare',
      accent: '#f59e0b',
      rareTitle: null,
      envClass: 'onix-env-303',
    }),
    Object.freeze({
      id: 304,
      row: 'streak',
      name: 'Cyber Pulse',
      description: 'Synchronized laser scanlines and digital telemetry nodes.',
      metric: 'bestStreak',
      threshold: 14,
      thresholdLabel: '14d',
      rarity: 'epic',
      accent: '#06b6d4',
      rareTitle: null,
      envClass: 'onix-env-304',
    }),
    Object.freeze({
      id: 305,
      row: 'streak',
      name: 'Phantom Mist',
      description: 'Spectral indigo fog coiling silently behind your portrait.',
      metric: 'bestStreak',
      threshold: 21,
      thresholdLabel: '21d',
      rarity: 'legendary',
      accent: '#c084fc',
      rareTitle: null,
      envClass: 'onix-env-305',
    }),
    Object.freeze({
      id: 306,
      row: 'streak',
      name: 'Eclipse Crown',
      description: 'Total solar eclipse corona with a piercing diamond flare.',
      metric: 'bestStreak',
      threshold: 30,
      thresholdLabel: '30d',
      rarity: 'mythic',
      accent: '#fef08a',
      rareTitle: 'Unbroken',
      envClass: 'onix-env-306',
    }),

    // --- Row: rank (3, Leaderboard Top 3) ---
    Object.freeze({
      id: 901,
      row: 'rank',
      name: 'Sovereign Gold',
      description: 'Molten gold aura crowned for the #1 player on the leaderboard.',
      metric: 'leaderboardRank',
      threshold: 1,
      thresholdLabel: 'Rank #1',
      rarity: 'champion',
      accent: '#facc15',
      rareTitle: 'Champion',
      envClass: 'onix-env-901',
    }),
    Object.freeze({
      id: 902,
      row: 'rank',
      name: 'Astral Silver',
      description: 'Luminous starlight silver reserved for Leaderboard #2.',
      metric: 'leaderboardRank',
      threshold: 2,
      thresholdLabel: 'Rank #2',
      rarity: 'champion',
      accent: '#e2e8f0',
      rareTitle: null,
      envClass: 'onix-env-902',
    }),
    Object.freeze({
      id: 903,
      row: 'rank',
      name: 'Forged Bronze',
      description: 'Ember-kissed forged bronze honoring Leaderboard #3.',
      metric: 'leaderboardRank',
      threshold: 3,
      thresholdLabel: 'Rank #3',
      rarity: 'champion',
      accent: '#d97706',
      rareTitle: null,
      envClass: 'onix-env-903',
    }),
    // --- Manual-assign-only ultra-rare developer cosmetic ---
    Object.freeze({
      id: 999,
      row: 'special',
      name: 'DEV Storm',
      description: 'Ultra-rare purple storm clouds with crackling danger lightning. Granted manually to approved accounts only.',
      metric: 'manual',
      threshold: 1,
      thresholdLabel: 'Manual Grant',
      rarity: 'developer',
      accent: '#c084fc',
      rareTitle: 'DEV',
      envClass: 'onix-env-999',
    }),
  ]);

  const COSMETIC_BY_ID = new Map();
  for (const item of COSMETIC_ITEMS) {
    COSMETIC_BY_ID.set(item.id, item);
  }

  /**
   * Look up a cosmetic definition by numeric ID (or numeric string).
   * @param {number|string} id
   * @returns {object|null}
   */
  function getCosmeticById(id) {
    const numericId = Number(id);
    if (!Number.isFinite(numericId) || numericId <= 0) return null;
    return COSMETIC_BY_ID.get(numericId) || null;
  }

  /**
   * Return all cosmetics belonging to a specific row id.
   * @param {string} row
   * @returns {Array<object>}
   */
  function getCosmeticsByRow(row) {
    return COSMETIC_ITEMS.filter((item) => item.row === row);
  }

  /**
   * Normalize a numeric leaderboard rank (returns 1, 2, 3, or null when outside Top 3).
   * @param {number|string|null|undefined} rank
   * @returns {number|null}
   */
  function normalizeRank(rank) {
    const num = Number(rank);
    if (!Number.isInteger(num) || num < 1 || num > 3) return null;
    return num;
  }

  /**
   * Return CSS class name for a Top-3 rank ring badge.
   * @param {number|null|undefined} rank
   * @returns {string}
   */
  function getTopRankClass(rank) {
    const r = normalizeRank(rank);
    return r ? `onix-rank-${r}` : '';
  }

  /**
   * Evaluate which cosmetics and rare titles are unlocked for the given stats.
   * Note: Rank cosmetics are strictly tied to current leaderboardRank:
   *   - Rank 1 unlocks 901 (and Champion title)
   *   - Rank 2 unlocks 902
   *   - Rank 3 unlocks 903
   *   - Outside Top 3 unlocks none of 901-903.
   *
   * @param {object} stats
   * @param {number} [stats.totalSeconds=0]
   * @param {number} [stats.gamesPlayed1h=0]
   * @param {number} [stats.bestStreak=0]
   * @param {number|null} [stats.leaderboardRank=null]
   * @returns {object}
   */
  function evaluateUnlocks(stats) {
    const input = stats && typeof stats === 'object' ? stats : {};
    const totalSeconds = Math.max(0, Number(input.totalSeconds) || 0);
    const gamesPlayed1h = Math.max(0, Math.floor(Number(input.gamesPlayed1h) || 0));
    const bestStreak = Math.max(0, Math.floor(Number(input.bestStreak) || 0));
    const rawRank = Number(input.leaderboardRank);
    const leaderboardRank = Number.isInteger(rawRank) && rawRank > 0 ? rawRank : null;

    const unlockedIds = [];
    const unlockedItems = [];
    const unlockedTitles = [];
    const progressById = {};
    const byRow = {
      playtime: [],
      games: [],
      streak: [],
      rank: [],
    };

    for (const item of COSMETIC_ITEMS) {
      let unlocked = false;
      let current = 0;
      let ratio = 0;

      if (item.row === 'playtime') {
        current = totalSeconds;
        ratio = item.threshold > 0 ? Math.min(1, totalSeconds / item.threshold) : 1;
        unlocked = totalSeconds >= item.threshold;
      } else if (item.row === 'games') {
        current = gamesPlayed1h;
        ratio = item.threshold > 0 ? Math.min(1, gamesPlayed1h / item.threshold) : 1;
        unlocked = gamesPlayed1h >= item.threshold;
      } else if (item.row === 'streak') {
        current = bestStreak;
        ratio = item.threshold > 0 ? Math.min(1, bestStreak / item.threshold) : 1;
        unlocked = bestStreak >= item.threshold;
      } else if (item.row === 'rank') {
        current = leaderboardRank;
        unlocked = leaderboardRank === item.threshold;
        ratio = unlocked ? 1 : 0;
      }

      progressById[item.id] = {
        id: item.id,
        unlocked,
        current,
        target: item.threshold,
        ratio,
      };

      if (unlocked) {
        unlockedIds.push(item.id);
        unlockedItems.push(item);
        if (item.rareTitle && !unlockedTitles.includes(item.rareTitle)) {
          unlockedTitles.push(item.rareTitle);
        }
      }

      if (byRow[item.row]) {
        byRow[item.row].push({
          item,
          unlocked,
          current,
          target: item.threshold,
          ratio,
        });
      }
    }

    return {
      stats: { totalSeconds, gamesPlayed1h, bestStreak, leaderboardRank },
      unlockedIds,
      unlockedSet: new Set(unlockedIds),
      unlockedItems,
      unlockedTitles,
      progressById,
      byRow,
    };
  }

  /**
   * Reconcile a profile's equipped border and equipped rare title against its
   * currently unlocked cosmetics.
   *
   * Auto-unequip rule (NON-NEGOTIABLE):
   *   - If equipped_border_id is set and NOT in unlocked list (including Top-3
   *     rank loss), reset equipped_border_id to 0.
   *   - If equipped_title is set and NOT in unlocked titles list (including
   *     losing Champion when dropping out of Rank #1), clear equipped_title to ''.
   *
   * @param {object} profile
   * @param {object} [unlockContext] Optional precomputed evaluateUnlocks() output or stats object
   * @returns {{ profile: object, changed: boolean, unequippedBorder: boolean, clearedTitle: boolean, unlockedIds: number[], unlockedTitles: string[] }}
   */
  function reconcileEquipped(profile, unlockContext) {
    const safeProfile = profile && typeof profile === 'object' ? { ...profile } : {};

    let evaluation = null;
    if (unlockContext && unlockContext.unlockedSet instanceof Set) {
      evaluation = unlockContext;
    } else if (unlockContext && typeof unlockContext === 'object' && Array.isArray(unlockContext.unlockedIds)) {
      const idSet = new Set(unlockContext.unlockedIds.map(Number));
      const titles = Array.isArray(unlockContext.unlockedTitles)
        ? unlockContext.unlockedTitles.slice()
        : COSMETIC_ITEMS.filter((item) => item.rareTitle && idSet.has(item.id)).map((item) => item.rareTitle);
      evaluation = {
        unlockedIds: Array.from(idSet),
        unlockedSet: idSet,
        unlockedTitles: titles,
      };
    } else if (unlockContext && typeof unlockContext === 'object') {
      evaluation = evaluateUnlocks(unlockContext);
    } else if (
      safeProfile.total_seconds !== undefined ||
      safeProfile.totalSeconds !== undefined ||
      safeProfile.games_played_1h !== undefined ||
      safeProfile.gamesPlayed1h !== undefined ||
      safeProfile.best_streak !== undefined ||
      safeProfile.bestStreak !== undefined ||
      safeProfile.leaderboard_rank !== undefined ||
      safeProfile.leaderboardRank !== undefined
    ) {
      evaluation = evaluateUnlocks({
        totalSeconds: safeProfile.total_seconds ?? safeProfile.totalSeconds ?? 0,
        gamesPlayed1h: safeProfile.games_played_1h ?? safeProfile.gamesPlayed1h ?? 0,
        bestStreak: safeProfile.best_streak ?? safeProfile.bestStreak ?? 0,
        leaderboardRank: safeProfile.leaderboard_rank ?? safeProfile.leaderboardRank ?? null,
      });
    } else if (Array.isArray(safeProfile.unlocked_ids) || Array.isArray(safeProfile.unlockedIds)) {
      const rawIds = safeProfile.unlocked_ids || safeProfile.unlockedIds;
      const idSet = new Set(rawIds.map(Number).filter((n) => Number.isFinite(n) && n > 0));
      const titles = COSMETIC_ITEMS.filter((item) => item.rareTitle && idSet.has(item.id)).map((item) => item.rareTitle);
      evaluation = {
        unlockedIds: Array.from(idSet),
        unlockedSet: idSet,
        unlockedTitles: titles,
      };
    } else {
      evaluation = evaluateUnlocks({});
    }

    // Keep manual-assign-only cosmetics (e.g. 999 DEV Storm) when explicitly present on profile.unlocked_border_ids.
    const manualRaw = safeProfile.unlocked_border_ids || safeProfile.unlocked_ids || safeProfile.unlockedIds;
    if (Array.isArray(manualRaw)) {
      const manualIds = manualRaw.map(Number).filter((n) => n === 999);
      if (manualIds.length > 0 && !evaluation.unlockedSet.has(999)) {
        evaluation.unlockedSet.add(999);
        evaluation.unlockedIds.push(999);
        if (!evaluation.unlockedTitles.includes('DEV')) evaluation.unlockedTitles.push('DEV');
      }
    }

    const rawBorderId = Number(safeProfile.equipped_border_id ?? safeProfile.equippedBorderId ?? 0);
    const normalizedBorderId = Number.isFinite(rawBorderId) && rawBorderId > 0 ? rawBorderId : 0;
    const rawTitle = typeof (safeProfile.equipped_title ?? safeProfile.equippedTitle) === 'string'
      ? (safeProfile.equipped_title ?? safeProfile.equippedTitle).trim()
      : '';

    let unequippedBorder = false;
    let clearedTitle = false;
    let changed = false;

    if (normalizedBorderId > 0 && !evaluation.unlockedSet.has(normalizedBorderId)) {
      safeProfile.equipped_border_id = 0;
      if ('equippedBorderId' in safeProfile) safeProfile.equippedBorderId = 0;
      unequippedBorder = true;
      changed = true;
    } else {
      safeProfile.equipped_border_id = normalizedBorderId;
    }

    if (rawTitle && !evaluation.unlockedTitles.includes(rawTitle)) {
      safeProfile.equipped_title = '';
      if ('equippedTitle' in safeProfile) safeProfile.equippedTitle = '';
      clearedTitle = true;
      changed = true;
    } else {
      safeProfile.equipped_title = rawTitle;
    }

    return {
      profile: safeProfile,
      changed,
      unequippedBorder,
      clearedTitle,
      unlockedIds: evaluation.unlockedIds,
      unlockedTitles: evaluation.unlockedTitles,
    };
  }

  /**
   * Validate whether an account can create another profile.
   * @param {number} currentCount
   * @returns {{ allowed: boolean, max: number, remaining: number }}
   */
  function validateProfileLimit(currentCount) {
    const count = Math.max(0, Math.floor(Number(currentCount) || 0));
    return {
      allowed: count < MAX_PROFILES_PER_ACCOUNT,
      max: MAX_PROFILES_PER_ACCOUNT,
      remaining: Math.max(0, MAX_PROFILES_PER_ACCOUNT - count),
    };
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getInitials(name) {
    const cleaned = String(name || 'P').trim();
    if (!cleaned) return 'P';
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
  }

  function renderCrownSvg(colorA, colorB) {
    return (
      '<svg class="onix-env-crown" viewBox="0 0 40 24" aria-hidden="true">' +
        `<defs><linearGradient id="oc-${colorA.slice(1)}" x1="0" y1="0" x2="0" y2="1">` +
          `<stop offset="0%" stop-color="${colorA}" />` +
          `<stop offset="100%" stop-color="${colorB}" />` +
        '</linearGradient></defs>' +
        `<path fill="url(#oc-${colorA.slice(1)})" d="M3 19L1 6l9 6 10-10 10 10 9-6-2 13H3z" />` +
        `<rect x="4" y="19" width="32" height="3.2" rx="1.6" fill="${colorB}" />` +
        '<circle cx="20" cy="4.5" r="2" fill="#fff" opacity="0.9" />' +
      '</svg>'
    );
  }

  function renderLightningSvg() {
    return (
      '<svg class="onix-env-bolts" viewBox="0 0 120 120" aria-hidden="true">' +
        '<polyline class="onix-bolt b1" points="16,28 28,44 19,52 30,68" />' +
        '<polyline class="onix-bolt b2" points="102,22 90,42 99,50 88,72" />' +
        '<polyline class="onix-bolt b3" points="48,6 58,20 50,26 60,36" />' +
      '</svg>'
    );
  }

  /**
   * Generate internal environment FX layers (behind & in front of the avatar image).
   * @param {number} borderId
   * @returns {{ back: string, front: string }}
   */
  function getBorderEnvironmentMarkup(borderId) {
    const id = Number(borderId) || 0;
    switch (id) {
      case 101: // Embers
        return {
          back: '<span class="onix-env-halo"></span>',
          front:
            '<span class="onix-p p1"></span><span class="onix-p p2"></span>' +
            '<span class="onix-p p3"></span><span class="onix-p p4"></span>' +
            '<span class="onix-p p5"></span>',
        };
      case 102: // Toxic Slime
        return {
          back: '<span class="onix-env-halo"></span>',
          front:
            '<span class="onix-drip d1"></span><span class="onix-drip d2"></span>' +
            '<span class="onix-drip d3"></span><span class="onix-drip d4"></span>' +
            '<span class="onix-bubble b1"></span><span class="onix-bubble b2"></span>',
        };
      case 103: // Frost Mist
        return {
          back: '<span class="onix-env-mist m1"></span><span class="onix-env-mist m2"></span>',
          front:
            '<span class="onix-flake f1"></span><span class="onix-flake f2"></span>' +
            '<span class="onix-flake f3"></span><span class="onix-flake f4"></span>',
        };
      case 104: // Stormfront
        return {
          back: '<span class="onix-env-storm-ring"></span><span class="onix-env-halo"></span>',
          front: renderLightningSvg(),
        };
      case 105: // Heavenly Clouds
        return {
          back: '<span class="onix-env-halo"></span><span class="onix-cloud c-back"></span>',
          front: '<span class="onix-cloud c-left"></span><span class="onix-cloud c-right"></span><span class="onix-cloud c-base"></span>',
        };
      case 106: // Dragon Hellfire
        return {
          back:
            '<span class="onix-flame-bed"></span>' +
            '<span class="onix-flame-tongue t1"></span>' +
            '<span class="onix-flame-tongue t2"></span>' +
            '<span class="onix-flame-tongue t3"></span>' +
            '<span class="onix-flame-tongue t4"></span>',
          front:
            '<span class="onix-p p1"></span><span class="onix-p p2"></span>' +
            '<span class="onix-p p3"></span>',
        };
      case 201: // Arcade Spark
        return {
          back: '<span class="onix-env-halo"></span>',
          front: '<span class="onix-spark s1"></span><span class="onix-spark s2"></span><span class="onix-spark s3"></span>',
        };
      case 202: // Neon Circuit
        return {
          back: '<span class="onix-circuit-ring"></span>',
          front: '<span class="onix-node n1"></span><span class="onix-node n2"></span><span class="onix-node n3"></span>',
        };
      case 203: // Cherry Blossom
        return {
          back: '<span class="onix-env-halo"></span>',
          front:
            '<span class="onix-petal pt1"></span><span class="onix-petal pt2"></span>' +
            '<span class="onix-petal pt3"></span><span class="onix-petal pt4"></span>' +
            '<span class="onix-petal pt5"></span>',
        };
      case 204: // Emerald Vortex
        return {
          back: '<span class="onix-vortex-ring v1"></span><span class="onix-vortex-ring v2"></span>',
          front: '<span class="onix-p p1"></span><span class="onix-p p2"></span>',
        };
      case 205: // Prism Aurora
        return {
          back: '<span class="onix-aurora-wave"></span><span class="onix-env-halo"></span>',
          front: '',
        };
      case 206: // Cosmic Singularity
        return {
          back: '<span class="onix-accretion"></span><span class="onix-star-field"></span>',
          front: '<span class="onix-orbit-dot od1"></span><span class="onix-orbit-dot od2"></span>',
        };
      case 301: // Dawn Glow
        return {
          back: '<span class="onix-env-halo"></span>',
          front: '<span class="onix-sun-ray"></span>',
        };
      case 302: // Tide Pulse
        return {
          back: '<span class="onix-ripple r1"></span><span class="onix-ripple r2"></span>',
          front: '',
        };
      case 303: // Solar Flare
        return {
          back: '<span class="onix-solar-corona"></span><span class="onix-env-halo"></span>',
          front: '<span class="onix-flare-arc"></span>',
        };
      case 304: // Cyber Pulse
        return {
          back: '<span class="onix-cyber-ring"></span>',
          front: '<span class="onix-scanline"></span><span class="onix-node n1"></span><span class="onix-node n2"></span>',
        };
      case 305: // Phantom Mist
        return {
          back: '<span class="onix-env-mist m1"></span><span class="onix-env-mist m2"></span><span class="onix-env-halo"></span>',
          front: '<span class="onix-wisp"></span>',
        };
      case 306: // Eclipse Crown
        return {
          back: '<span class="onix-eclipse-corona"></span>',
          front: '<span class="onix-diamond-flare"></span>',
        };
      case 901: // Sovereign Gold
        return {
          back: '<span class="onix-molten-ring"></span><span class="onix-env-halo"></span>',
          front:
            renderCrownSvg('#fef08a', '#ca8a04') +
            '<span class="onix-p p1"></span><span class="onix-p p2"></span><span class="onix-p p3"></span>',
        };
      case 902: // Astral Silver
        return {
          back: '<span class="onix-molten-ring"></span><span class="onix-env-halo"></span>',
          front:
            renderCrownSvg('#f8fafc', '#94a3b8') +
            '<span class="onix-p p1"></span><span class="onix-p p2"></span>',
        };
      case 903: // Forged Bronze
        return {
          back: '<span class="onix-molten-ring"></span><span class="onix-env-halo"></span>',
          front:
            renderCrownSvg('#fdba74', '#9a3412') +
            '<span class="onix-p p1"></span><span class="onix-p p2"></span>',
        };
      case 999: // DEV — Purple Cloudy Danger Thunder
        return {
          back: '<span class="onix-dev-clouds"></span><span class="onix-env-halo"></span>',
          front:
            '<svg class="onix-dev-bolt" viewBox="0 0 100 100" fill="none" aria-hidden="true">' +
              '<path d="M56 4 L40 34 H54 L36 66 L66 28 H50 L62 4 Z" fill="#f5d0fe" stroke="#9333ea" stroke-width="1.5"/>' +
            '</svg>' +
            '<svg class="onix-dev-bolt b2" viewBox="0 0 100 100" fill="none" aria-hidden="true">' +
              '<path d="M22 18 L14 40 H25 L16 62 L34 35 H23 L30 18 Z" fill="#e879f9" stroke="#581c87" stroke-width="1.2"/>' +
            '</svg>',
        };
      default:
        return { back: '', front: '' };
    }
  }

  /**
   * Build an HTML string for an avatar wrapped in its animated environment & optional Top-3 rank ring.
   * @param {object} opts
   * @returns {string}
   */
  function renderAvatarWithBorderHtml(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const avatarUrl = typeof o.avatarUrl === 'string' ? o.avatarUrl.trim() : '';
    const displayName = o.displayName || o.name || 'Player';
    const borderId = Number(o.borderId ?? o.equippedBorderId ?? 0) || 0;
    const item = getCosmeticById(borderId);
    const rank = normalizeRank(o.rank ?? o.leaderboardRank);
    const size = o.size || 'md';
    const shape = o.shape === 'square' ? 'square' : 'circle';
    const showRankBadge = o.showRankBadge !== false && rank !== null;
    const extraClass = o.className ? ` ${escapeHtml(o.className)}` : '';
    const sizeStyle = typeof size === 'number' && size > 0
      ? ` style="--onix-av-size:${Math.round(size)}px;"`
      : '';
    const sizeClass = typeof size === 'string' ? ` onix-size-${escapeHtml(size)}` : '';

    const classes = [
      'onix-avatar-env',
      `onix-shape-${shape}`,
      item ? item.envClass : 'onix-env-none',
      rank ? `onix-rank-${rank}` : '',
    ].filter(Boolean).join(' ') + sizeClass + extraClass;

    const fx = getBorderEnvironmentMarkup(item ? item.id : 0);
    const safeName = escapeHtml(displayName);
    const initials = escapeHtml(getInitials(displayName));

    const media = avatarUrl
      ? `<img class="onix-avatar-img" src="${escapeHtml(avatarUrl)}" alt="${safeName}" loading="lazy" draggable="false" />`
      : `<span class="onix-avatar-fallback" aria-label="${safeName}">${initials}</span>`;

    const rankBadge = showRankBadge
      ? `<span class="onix-rank-badge" aria-label="Rank #${rank}">#${rank}</span>`
      : '';

    const rawRareTitle = typeof (o.rareTitle ?? o.equippedTitle ?? o.title) === 'string'
      ? (o.rareTitle ?? o.equippedTitle ?? o.title).trim()
      : (item && item.rareTitle ? item.rareTitle : '');
    const titlePill = rawRareTitle && o.showTitlePill !== false
      ? `<span class="onix-title-pill${rawRareTitle.toUpperCase() === 'DEV' ? ' onix-title-dev' : ''}" aria-label="${escapeHtml(rawRareTitle)}">${escapeHtml(rawRareTitle)}</span>`
      : '';

    const rankRing = rank ? '<span class="onix-rank-ring" aria-hidden="true"></span>' : '';

    return (
      `<span class="${classes}" data-border-id="${item ? item.id : 0}"${rank ? ` data-rank="${rank}"` : ''}${sizeStyle}>` +
        '<span class="onix-env-back" aria-hidden="true">' + fx.back + '</span>' +
        rankRing +
        '<span class="onix-avatar-core">' + media + '</span>' +
        '<span class="onix-env-front" aria-hidden="true">' + fx.front + '</span>' +
        rankBadge +
        titlePill +
      '</span>'
    );
  }

  /**
   * Render an avatar with animated environment.
   * Returns a DOM element in browser contexts unless `asHtml: true` is passed.
   * Always returns an HTML string in Node.js (no DOM).
   *
   * @param {object} opts
   * @returns {HTMLElement|string}
   */
  function renderAvatarWithBorder(opts) {
    const html = renderAvatarWithBorderHtml(opts);
    const wantHtml = opts && opts.asHtml === true;
    if (wantHtml || typeof document === 'undefined' || !document || typeof document.createElement !== 'function') {
      return html;
    }
    const tpl = document.createElement('template');
    tpl.innerHTML = html.trim();
    return tpl.content.firstElementChild || html;
  }

  return {
    MAX_PROFILES_PER_ACCOUNT,
    COSMETIC_ROWS,
    COSMETIC_ITEMS,
    getCosmeticById,
    getCosmeticsByRow,
    getTopRankClass,
    evaluateUnlocks,
    reconcileEquipped,
    validateProfileLimit,
    getBorderEnvironmentMarkup,
    renderAvatarWithBorderHtml,
    renderAvatarWithBorder,
  };
});
