/* Shared presets, theme management, and safe static asset helpers */
(function (global) {
  var MAP_PRESETS = [
    {
      label: 'Stone Keep Courtyard',
      url: 'images/battlemap_stone_keep_1796366930073.jpg',
    },
  ];

  var TOKEN_PRESETS = [];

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
    '# TOKEN=Name | ImageURL | Size | ChessLocation | RingColor | Number | Notes',
    '',
    'ROOM_NAME=Stone Keep Encounter',
    'GRID_COLS=30',
    'GRID_ROWS=30',
    'SQUARE_DPI=70',
    'GRID_COLOR=#e2e8f0',
    'GRID_OPACITY=0.28',
    'BATTLEMAP_URL=images/battlemap_stone_keep_1796366930073.jpg',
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
