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
    '#84cc16',
    '#f97316',
    '#14b8a6',
    '#eab308',
    '#6366f1',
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

  function isDataImageUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return false;
    var trimmed = rawUrl.trim();
    if (trimmed.length > 10 * 1024 * 1024) return false;
    return /^data:image\/(png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed);
  }

  function isValidImageUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return false;
    var trimmed = rawUrl.trim();
    if (!trimmed) return false;
    if (isDataImageUrl(trimmed)) return true;
    if (/^https?:\/\//i.test(trimmed)) {
      try {
        var parsed = new URL(trimmed);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch (e) {
        return false;
      }
    }
    if (trimmed.indexOf('..') !== -1) return false;
    if (
      trimmed.indexOf('images/') === 0 ||
      trimmed.indexOf('./images/') === 0 ||
      trimmed.indexOf('/src/assets/images/') === 0
    ) {
      return true;
    }
    return false;
  }

  function resolveAssetUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return '';
    var trimmed = rawUrl.trim();
    if (!trimmed) return '';
    if (isDataImageUrl(trimmed)) return trimmed;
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

  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = function () { reject(new Error('Could not read file: ' + (file && file.name ? file.name : 'image'))); };
      reader.readAsDataURL(file);
    });
  }

  function compressImageFile(file, kind) {
    if (!file) return Promise.reject(new Error('No image file selected.'));
    var type = String(file.type || '').toLowerCase();
    var name = String(file.name || '').toLowerCase();
    var isSupported =
      /^image\/(png|jpe?g|webp|gif|avif)$/.test(type) ||
      (!type && /\.(png|jpe?g|webp|gif|avif)$/.test(name));
    if (!isSupported) {
      return Promise.reject(new Error('Unsupported image format. Use PNG, JPG, WebP, GIF, or AVIF.'));
    }

    var isBg = kind === 'bg';
    var isToken = kind === 'token';
    var maxDim = isBg ? 2048 : (isToken ? 512 : 1024);
    var quality = isBg ? 0.82 : (isToken ? 0.86 : 0.85);
    var skipThreshold = isBg ? 280 * 1024 : 120 * 1024;

    return readFileAsDataUrl(file).then(function (origDataUrl) {
      if (type === 'image/gif' || /\.gif$/.test(name) || file.size <= skipThreshold) {
        if (isDataImageUrl(origDataUrl)) return origDataUrl;
      }
      if (typeof Image === 'undefined' || typeof document === 'undefined') {
        return origDataUrl;
      }
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
          try {
            var w = img.naturalWidth || img.width;
            var h = img.naturalHeight || img.height;
            if (!w || !h) { resolve(origDataUrl); return; }
            var scale = Math.min(1, maxDim / Math.max(w, h));
            var tw = Math.max(1, Math.round(w * scale));
            var th = Math.max(1, Math.round(h * scale));
            var canvas = document.createElement('canvas');
            canvas.width = tw;
            canvas.height = th;
            var ctx = canvas.getContext('2d');
            if (!ctx) { resolve(origDataUrl); return; }
            ctx.drawImage(img, 0, 0, tw, th);
            var out = canvas.toDataURL('image/webp', quality);
            if (!out || out.indexOf('data:image/webp') !== 0) {
              out = isBg ? canvas.toDataURL('image/jpeg', quality) : canvas.toDataURL('image/png');
            }
            if (out && out.length < origDataUrl.length) {
              resolve(out);
            } else {
              resolve(origDataUrl);
            }
          } catch (e) {
            resolve(origDataUrl);
          }
        };
        img.onerror = function () { resolve(origDataUrl); };
        img.src = origDataUrl;
      });
    }).then(function (finalUrl) {
      if (!isDataImageUrl(finalUrl)) {
        throw new Error('Could not encode image as a supported data URL.');
      }
      return finalUrl;
    });
  }

  function isSupportedImageFile(file) {
    if (!file) return false;
    var type = String(file.type || '').toLowerCase();
    var name = String(file.name || '').toLowerCase();
    return (
      /^image\/(png|jpe?g|webp|gif|avif)$/.test(type) ||
      (!type && /\.(png|jpe?g|webp|gif|avif)$/.test(name))
    );
  }

  function readImageMeta(file) {
    if (!isSupportedImageFile(file)) {
      return Promise.reject(new Error('Unsupported image format. Use PNG, JPG, WebP, GIF, or AVIF.'));
    }
    return readFileAsDataUrl(file).then(function (dataUrl) {
      return new Promise(function (resolve) {
        if (typeof Image === 'undefined') {
          resolve({ width: 0, height: 0, dataUrl: dataUrl });
          return;
        }
        var img = new Image();
        img.onload = function () {
          resolve({ width: img.naturalWidth || img.width || 0, height: img.naturalHeight || img.height || 0, dataUrl: dataUrl });
        };
        img.onerror = function () {
          resolve({ width: 0, height: 0, dataUrl: dataUrl });
        };
        img.src = dataUrl;
      });
    });
  }

  function scaleImageFileToPixels(file, targetW, targetH, kind) {
    if (!isSupportedImageFile(file)) {
      return Promise.reject(new Error('Unsupported image format. Use PNG, JPG, WebP, GIF, or AVIF.'));
    }
    var type = String(file.type || '').toLowerCase();
    var name = String(file.name || '').toLowerCase();
    var isBg = kind === 'bg';
    var quality = isBg ? 0.84 : (kind === 'token' ? 0.86 : 0.85);
    var maxCap = 2048;
    var rawW = Math.max(1, Math.round(Number(targetW) || 1));
    var rawH = Math.max(1, Math.round(Number(targetH) || 1));
    var capScale = Math.min(1, maxCap / Math.max(rawW, rawH));
    var cw = Math.max(1, Math.round(rawW * capScale));
    var ch = Math.max(1, Math.round(rawH * capScale));

    return readFileAsDataUrl(file).then(function (origDataUrl) {
      if (type === 'image/gif' || /\.gif$/.test(name) || typeof Image === 'undefined' || typeof document === 'undefined') {
        if (isDataImageUrl(origDataUrl)) return origDataUrl;
      }
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
          try {
            var sw = img.naturalWidth || img.width;
            var sh = img.naturalHeight || img.height;
            if (!sw || !sh) { resolve(origDataUrl); return; }
            var canvas = document.createElement('canvas');
            canvas.width = cw;
            canvas.height = ch;
            var ctx = canvas.getContext('2d');
            if (!ctx) { resolve(origDataUrl); return; }
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            if (isBg) {
              ctx.drawImage(img, 0, 0, cw, ch);
            } else {
              var fit = Math.min(cw / sw, ch / sh);
              var dw = Math.max(1, Math.round(sw * fit));
              var dh = Math.max(1, Math.round(sh * fit));
              var dx = Math.round((cw - dw) / 2);
              var dy = Math.round((ch - dh) / 2);
              ctx.drawImage(img, dx, dy, dw, dh);
            }
            var out = canvas.toDataURL('image/webp', quality);
            if (!out || out.indexOf('data:image/webp') !== 0) {
              out = isBg ? canvas.toDataURL('image/jpeg', quality) : canvas.toDataURL('image/png');
            }
            resolve(out || origDataUrl);
          } catch (e) {
            resolve(origDataUrl);
          }
        };
        img.onerror = function () { resolve(origDataUrl); };
        img.src = origDataUrl;
      });
    }).then(function (finalUrl) {
      if (!isDataImageUrl(finalUrl)) {
        throw new Error('Could not encode image as a supported data URL.');
      }
      return finalUrl;
    });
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
    isDataImageUrl: isDataImageUrl,
    isValidImageUrl: isValidImageUrl,
    isSupportedImageFile: isSupportedImageFile,
    resolveAssetUrl: resolveAssetUrl,
    readFileAsDataUrl: readFileAsDataUrl,
    readImageMeta: readImageMeta,
    compressImageFile: compressImageFile,
    scaleImageFileToPixels: scaleImageFileToPixels,
    getTheme: getTheme,
    applyTheme: applyTheme,
    toggleTheme: toggleTheme,
    escapeHtml: escapeHtml,
  };
})(window);
