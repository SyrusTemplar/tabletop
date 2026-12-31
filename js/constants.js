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

  function hslToHex(h, s, l) {
    var hue = ((h % 360) + 360) % 360;
    var sat = Math.max(0, Math.min(100, s)) / 100;
    var lit = Math.max(0, Math.min(100, l)) / 100;
    var a = sat * Math.min(lit, 1 - lit);
    var channel = function (n) {
      var k = (n + hue / 30) % 12;
      var c = lit - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return Math.round(255 * c).toString(16).padStart(2, '0');
    };
    return '#' + channel(0) + channel(8) + channel(4);
  }

  function rollPlayerColors(count) {
    var n = Math.max(1, Math.min(24, Math.floor(Number(count) || PLAYER_COLORS.length)));
    var rand = function () {
      if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
        var buf = new Uint32Array(1);
        global.crypto.getRandomValues(buf);
        return buf[0] / 4294967296;
      }
      return Math.random();
    };
    var baseHue = rand() * 360;
    var step = 360 / n;
    var colors = [];
    for (var i = 0; i < n; i++) {
      var h = (baseHue + i * step + (rand() - 0.5) * step * 0.7) % 360;
      var s = 68 + rand() * 24;
      var l = 46 + rand() * 18;
      colors.push(hslToHex(h, s, l));
    }
    for (var j = colors.length - 1; j > 0; j--) {
      var swapIdx = Math.floor(rand() * (j + 1));
      var tmp = colors[j];
      colors[j] = colors[swapIdx];
      colors[swapIdx] = tmp;
    }
    return colors;
  }

  var DIE_TYPES = [4, 6, 8, 10, 12, 20, 100];

  var DEFAULT_STONE_KEEP_TXT = [
    '# Ironbound Table - Map Initialization File',
    '# Lines starting with # are comments.',
    '# Scale parameters: SQUARE_DPI (px/sq), UNITS_PER_SQUARE (e.g. 5), UNIT_TYPE (e.g. ft, m)',
    '# Format for tokens:',
    '# TOKEN=Name | ImageURL | Size | ChessLocation | RingColor | Conditions | Notes',
    '',
    'ROOM_NAME=Stone Keep Encounter',
    'GRID_COLS=30',
    'GRID_ROWS=30',
    'SQUARE_DPI=70',
    'UNITS_PER_SQUARE=5',
    'UNIT_TYPE=ft',
    'GRID_SNAP=1',
    'GRID_COLOR=#ffffff',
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

  function getDefaultBgColor(theme) {
    return (theme || getTheme()) === 'theme-light' ? '#ffffff' : '#000000';
  }

  function getDefaultGridColor(theme) {
    return (theme || getTheme()) === 'theme-light' ? '#000000' : '#ffffff';
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function wrapCondSvg(inner) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">' + inner + '</svg>';
  }

  function svgToDataUrl(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  var RAW_CONDITIONS = [
    {
      id: 'bleeding',
      label: 'Bleeding',
      color: '#ef4444',
      inner:
        '<path d="M12 2.4C12 2.4 5.3 10.2 5.3 14.9a6.7 6.7 0 0 0 13.4 0C18.7 10.2 12 2.4 12 2.4z" fill="#ef4444"/>' +
        '<path d="M9.4 14.6a2.8 2.8 0 0 0 2 2.7" stroke="#fecaca" stroke-width="1.3" stroke-linecap="round" opacity="0.85"/>',
    },
    {
      id: 'blinded',
      label: 'Blinded',
      color: '#94a3b8',
      inner:
        '<path d="M2.5 12S6.2 6.2 12 6.2 21.5 12 21.5 12 17.8 17.8 12 17.8 2.5 12 2.5 12z" fill="#94a3b8" fill-opacity="0.28" stroke="#cbd5e1" stroke-width="2" stroke-linejoin="round"/>' +
        '<circle cx="12" cy="12" r="2.7" fill="#cbd5e1"/>' +
        '<path d="M4.2 19.8L19.8 4.2" stroke="#cbd5e1" stroke-width="2.2" stroke-linecap="round"/>',
    },
    {
      id: 'charmed',
      label: 'Charmed',
      color: '#ec4899',
      inner:
        '<path d="M12 20.4l-1.3-1.2C5.2 14.4 2 11.5 2 7.9A5.1 5.1 0 0 1 7.2 2.8c1.9 0 3.7.9 4.8 2.4 1.1-1.5 2.9-2.4 4.8-2.4A5.1 5.1 0 0 1 22 7.9c0 3.6-3.2 6.5-8.7 11.3L12 20.4z" fill="#ec4899"/>' +
        '<path d="M6.4 7.8a2.1 2.1 0 0 1 1.8-2" stroke="#fbcfe8" stroke-width="1.3" stroke-linecap="round" opacity="0.85"/>',
    },
    {
      id: 'deafened',
      label: 'Deafened',
      color: '#3b82f6',
      inner:
        '<path d="M6.5 9.2a5.8 5.8 0 0 1 11.4-1.5c.8 3.2-1.4 5.2-2.7 6.8-.9 1.1-.8 2.8-1.5 4.2a3.3 3.3 0 0 1-5.8.4" stroke="#60a5fa" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M9.6 9.5a2.6 2.6 0 0 1 4.9.8c0 1.4-1.1 2.1-1.9 3.1" stroke="#60a5fa" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M4.2 19.8L19.8 4.2" stroke="#60a5fa" stroke-width="2.2" stroke-linecap="round"/>',
    },
    {
      id: 'frightened',
      label: 'Frightened',
      color: '#a855f7',
      inner:
        '<circle cx="12" cy="12" r="8.6" fill="#a855f7"/>' +
        '<path d="M7.6 8.3l2.2-1M16.4 8.3l-2.2-1" stroke="#09090b" stroke-width="1.4" stroke-linecap="round"/>' +
        '<circle cx="8.9" cy="10.4" r="1.45" fill="#09090b"/>' +
        '<circle cx="15.1" cy="10.4" r="1.45" fill="#09090b"/>' +
        '<ellipse cx="12" cy="15.8" rx="2.7" ry="3" fill="#09090b"/>',
    },
    {
      id: 'grappled',
      label: 'Grappled',
      color: '#f97316',
      inner:
        '<path d="M7.5 11.5V6.6a1.4 1.4 0 0 1 2.8 0v3.2m0-4.4a1.4 1.4 0 0 1 2.8 0v4.4m0-3.4a1.4 1.4 0 0 1 2.8 0v4m0-1.6a1.4 1.4 0 0 1 2.7 0v5.1a6 6 0 0 1-6 6h-1.8a5.5 5.5 0 0 1-5.5-5.5V12a1.6 1.6 0 0 1 2.2-1.5z" fill="#f97316"/>' +
        '<path d="M9.8 14.3h4.5" stroke="#09090b" stroke-width="1.5" stroke-linecap="round"/>',
    },
    {
      id: 'invisible',
      label: 'Invisible',
      color: '#22d3ee',
      inner:
        '<circle cx="12" cy="8.1" r="4.1" stroke="#22d3ee" stroke-width="2.1" stroke-dasharray="3 2.5"/>' +
        '<path d="M5.2 20.1c.2-4.2 3-6.7 6.8-6.7s6.6 2.5 6.8 6.7" stroke="#22d3ee" stroke-width="2.1" stroke-linecap="round" stroke-dasharray="3 2.5"/>',
    },
    {
      id: 'paralyzed',
      label: 'Paralyzed',
      color: '#f59e0b',
      inner:
        '<polygon points="13.5,2.2 4.8,13.2 11.4,13.2 9.8,21.8 19.2,10.2 12.6,10.2" fill="#f59e0b"/>' +
        '<path d="M4.5 16.5L19.5 7.5" stroke="#fef3c7" stroke-width="1.8" stroke-linecap="round"/>',
    },
    {
      id: 'petrified',
      label: 'Petrified',
      color: '#a8a29e',
      inner:
        '<polygon points="5,5.6 15,3.2 20.2,8.4 18.6,19.4 8.2,21.2 3.8,15.6" fill="#a8a29e"/>' +
        '<path d="M12.8 4l-2 5.4 3.4 2.4-2.8 4.8 1.4 3.8" stroke="#09090b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M10.8 9.4l-4.2 1.8" stroke="#09090b" stroke-width="1.4" stroke-linecap="round"/>',
    },
    {
      id: 'poisoned',
      label: 'Poisoned',
      color: '#22c55e',
      inner:
        '<path d="M12 2.4C12 2.4 5.3 10.2 5.3 14.9a6.7 6.7 0 0 0 13.4 0C18.7 10.2 12 2.4 12 2.4z" fill="#22c55e"/>' +
        '<path d="M9.4 14.6a2.8 2.8 0 0 0 2 2.7" stroke="#bbf7d0" stroke-width="1.3" stroke-linecap="round" opacity="0.85"/>',
    },
    {
      id: 'prone',
      label: 'Prone',
      color: '#14b8a6',
      inner:
        '<path d="M3 18.8h18" stroke="#2dd4bf" stroke-width="2.1" stroke-linecap="round"/>' +
        '<circle cx="6.2" cy="14" r="2.6" fill="#2dd4bf"/>' +
        '<path d="M10.2 14.2h8.8" stroke="#2dd4bf" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M14.5 4.2v5.8m0 0l-3-3m3 3l3-3" stroke="#2dd4bf" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    },
    {
      id: 'restrained',
      label: 'Restrained',
      color: '#d97706',
      inner:
        '<rect x="3.2" y="10.2" width="10.2" height="5.8" rx="2.9" transform="rotate(-40 8.3 13.1)" stroke="#f59e0b" stroke-width="2.2"/>' +
        '<rect x="10.6" y="8" width="10.2" height="5.8" rx="2.9" transform="rotate(-40 15.7 10.9)" stroke="#f59e0b" stroke-width="2.2"/>',
    },
    {
      id: 'stunned',
      label: 'Stunned',
      color: '#eab308',
      inner:
        '<path d="M12 3.2l1.8 5.2L19 10.2l-5.2 1.8L12 17.2l-1.8-5.2L5 10.2l5.2-1.8z" fill="#facc15"/>' +
        '<path d="M18.6 15.4l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#facc15"/>' +
        '<path d="M5.4 15.8l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7z" fill="#facc15"/>',
    },
    {
      id: 'unconscious',
      label: 'Unconscious',
      color: '#818cf8',
      inner:
        '<path d="M16.2 14.8A6.9 6.9 0 0 1 9.4 6c0-.9.2-1.7.5-2.5A7.9 7.9 0 1 0 19.6 14c-1 .5-2.2.8-3.4.8z" fill="#818cf8"/>' +
        '<path d="M14.2 5.2h5l-5 5.2h5" stroke="#c7d2fe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    },
    {
      id: 'exhausted',
      label: 'Exhausted',
      color: '#fb7185',
      inner:
        '<path d="M6.2 3.2h11.6M6.2 20.8h11.6M7.6 3.2v3.6c0 2.5 2.4 3.8 4.4 5.2 2 1.4 4.4 2.7 4.4 5.2v3.6M16.4 3.2v3.6c0 2.5-2.4 3.8-4.4 5.2-2 1.4-4.4 2.7-4.4 5.2v3.6" stroke="#fb7185" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M8.8 19.8h6.4c0-2.1-1.6-3.4-3.2-4.2-1.6.8-3.2 2.1-3.2 4.2z" fill="#fb7185"/>',
    },
    {
      id: 'dead',
      label: 'Dead',
      color: '#f8fafc',
      inner:
        '<path d="M12 2.8a7.4 7.4 0 0 0-7.4 7.4c0 2.7 1.4 5 3.6 6.2V19a1.8 1.8 0 0 0 1.8 1.8h4a1.8 1.8 0 0 0 1.8-1.8v-2.6c2.2-1.2 3.6-3.5 3.6-6.2A7.4 7.4 0 0 0 12 2.8z" fill="#f8fafc"/>' +
        '<circle cx="9.2" cy="10.8" r="1.9" fill="#dc2626"/>' +
        '<circle cx="14.8" cy="10.8" r="1.9" fill="#dc2626"/>' +
        '<path d="M12 12.8l-1 2h2z" fill="#09090b"/>' +
        '<path d="M10.2 17.6v2.1M13.8 17.6v2.1" stroke="#09090b" stroke-width="1.3" stroke-linecap="round"/>',
    },
  ];

  var CONDITION_MAP = {};
  var CONDITIONS = RAW_CONDITIONS.map(function (c) {
    var svg = wrapCondSvg(c.inner);
    var obj = {
      id: c.id,
      label: c.label,
      color: c.color,
      svg: svg,
      dataUrl: svgToDataUrl(svg),
    };
    CONDITION_MAP[c.id] = obj;
    return obj;
  });

  function getCondition(id) {
    var key = String(id || '').trim().toLowerCase();
    return CONDITION_MAP[key] || null;
  }

  function normalizeConditions(input) {
    var rawList = [];
    if (Array.isArray(input)) {
      rawList = input;
    } else if (typeof input === 'string') {
      rawList = input.split(/[,;]+/);
    }
    var seen = {};
    var out = [];
    for (var i = 0; i < rawList.length; i++) {
      var key = String(rawList[i] || '').trim().toLowerCase();
      if (key && CONDITION_MAP[key] && !seen[key]) {
        seen[key] = true;
        out.push(key);
      }
    }
    return out;
  }

  global.VTT_CONSTANTS = {
    MAP_PRESETS: MAP_PRESETS,
    TOKEN_PRESETS: TOKEN_PRESETS,
    PLAYER_COLORS: PLAYER_COLORS,
    rollPlayerColors: rollPlayerColors,
    DIE_TYPES: DIE_TYPES,
    CONDITIONS: CONDITIONS,
    CONDITION_MAP: CONDITION_MAP,
    getCondition: getCondition,
    normalizeConditions: normalizeConditions,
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
    getDefaultBgColor: getDefaultBgColor,
    getDefaultGridColor: getDefaultGridColor,
    escapeHtml: escapeHtml,
  };
})(window);
