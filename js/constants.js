/* Shared presets, theme management, and safe static asset helpers */
(function (global) {
  var MAP_PRESETS = [
    {
      label: 'Stone Keep Courtyard',
      url: 'images/battlemap_stone_keep_1796366930073.jpg',
    },
  ];

  var TOKEN_PRESETS = [
    {
      label: 'Vanguard Paladin',
      url: 'images/token_paladin_knight_1796366930701.jpg',
      defaultColor: '#3b82f6',
    },
    {
      label: 'Arcane Spellcaster',
      url: 'images/token_arcane_mage_1796366931194.jpg',
      defaultColor: '#10b981',
    },
    {
      label: 'Shadow Rogue',
      url: 'images/token_shadow_rogue_1796366931589.jpg',
      defaultColor: '#f59e0b',
    },
    {
      label: 'Crimson Drake',
      url: 'images/token_crimson_dragon_1796366931579.jpg',
      defaultColor: '#ef4444',
    },
  ];

  var PLAYER_COLORS = [
    '#3b82f6',
    '#10b981',
    '#f59e0b',
    '#ef4444',
    '#8b5cf6',
    '#06b6d4',
    '#ec4899',
  ];

  var DIE_TYPES = [4, 6, 8, 10, 12, 20, 100];

  var DEFAULT_STONE_KEEP_TXT = [
    '# Ironbound Table - Map Initialization File',
    '# Lines starting with # are comments.',
    '# Format for tokens:',
    '# TOKEN=Name | ImageURL | Size | ChessLocation | RingColor | HP | Initiative | Notes',
    '',
    'ROOM_NAME=Stone Keep Encounter',
    'GRID_COLS=30',
    'GRID_ROWS=30',
    'SQUARE_DPI=70',
    'GRID_COLOR=#e2e8f0',
    'GRID_OPACITY=0.28',
    'BATTLEMAP_URL=images/battlemap_stone_keep_1796366930073.jpg',
    '',
    'TOKEN=Ser Alaric | images/token_paladin_knight_1796366930701.jpg | 1 | E6 | #3b82f6 | 38 | 18 | Vanguard Paladin',
    'TOKEN=Archmage Veylan | images/token_arcane_mage_1796366931194.jpg | 1 | D8 | #10b981 | 24 | 14 | Arcane Spellcaster',
    'TOKEN=Lyra Nightwind | images/token_shadow_rogue_1796366931589.jpg | 1 | G5 | #f59e0b | 29 | 21 | Shadow Scout',
    'TOKEN=Ignis Wyrm | images/token_crimson_dragon_1796366931579.jpg | 2 | N6 | #ef4444 | 120 | 16 | Crimson Drake Boss',
    '',
  ].join('\n');

  function isValidImageUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return false;
    var trimmed = rawUrl.trim();
    if (!trimmed || trimmed.indexOf('..') !== -1) return false;
    if (
      trimmed.indexOf('images/') === 0 ||
      trimmed.indexOf('./images/') === 0 ||
      trimmed.indexOf('/src/assets/images/') === 0
    ) {
      return true;
    }
    try {
      var parsed = new URL(trimmed);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (e) {
      return false;
    }
  }

  function resolveAssetUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return '';
    var trimmed = rawUrl.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;

    var cleanRel = trimmed
      .replace(/^\.\//, '')
      .replace(/^\/?src\/assets\/images\//, 'images/')
      .replace(/^\/+/, '');

    if (typeof window === 'undefined' || window.location.protocol === 'file:') {
      return cleanRel;
    }
    var basePath = window.location.pathname
      .replace(/\/[^/]*\.html$/i, '/')
      .replace(/\/dm\/?$/i, '/');
    var normalized = basePath.endsWith('/') ? basePath : basePath + '/';
    return normalized + cleanRel;
  }

  function getTheme() {
    try {
      return localStorage.getItem('theme') === 'theme-light' ? 'theme-light' : 'theme-dark';
    } catch (e) {
      return 'theme-dark';
    }
  }

  function applyTheme(theme) {
    var next = theme === 'theme-light' ? 'theme-light' : 'theme-dark';
    try {
      localStorage.setItem('theme', next);
    } catch (e) {}
    var root = document.documentElement;
    root.classList.remove('theme-dark', 'theme-light', 'dark');
    root.classList.add(next);
    if (next === 'theme-dark') root.classList.add('dark');
    window.dispatchEvent(new CustomEvent('vtt-theme-change', { detail: next }));
    return next;
  }

  function toggleTheme() {
    return applyTheme(getTheme() === 'theme-light' ? 'theme-dark' : 'theme-light');
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  global.VTT_CONSTANTS = {
    MAP_PRESETS: MAP_PRESETS,
    TOKEN_PRESETS: TOKEN_PRESETS,
    PLAYER_COLORS: PLAYER_COLORS,
    DIE_TYPES: DIE_TYPES,
    DEFAULT_STONE_KEEP_TXT: DEFAULT_STONE_KEEP_TXT,
    isValidImageUrl: isValidImageUrl,
    resolveAssetUrl: resolveAssetUrl,
    getTheme: getTheme,
    applyTheme: applyTheme,
    toggleTheme: toggleTheme,
    escapeHtml: escapeHtml,
  };
})(window);
