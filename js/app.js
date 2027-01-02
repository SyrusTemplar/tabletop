/* Pure static UI controller for Player Portal, DM Host Portal, and Live P2P Game Room */
(function (global) {
  var C = global.VTT_CONSTANTS;
  var M = global.VTT_MAPS;
  var S = global.VTT_SOUND;
  var P2P = global.VTT_P2P;
  var BOARD = global.VTT_BOARD;
  var DICE_3D = global.VTT_DICE_3D;
  var AMB = global.VTT_AMBIENCE;
  var H = global.VTT_HANDOUTS;
  var document = global.document;

  var SVG = {
    shield: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    crown: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/></svg>',
    contrast: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 18a6 6 0 0 0 0-12v12z"/></svg>',
    arrow: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>',
    plus: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    file: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg>',
    upload: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>',
    globe: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/></svg>',
    copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    users: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    download: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>',
    sliders: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>',
    lock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    unlock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>',
    stop: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>',
    chat: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    vol: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
    mute: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
    logout: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
    x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    left: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>',
    right: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
    send: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg>',
    line: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="5" y1="19" x2="19" y2="5"/></svg>',
    circle: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="8"/></svg>',
    rect: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="5" width="16" height="14" rx="1.5"/></svg>',
    copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    move: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/></svg>',
    rotate: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><polyline points="21 3 21 8 16 8"/></svg>',
    cycle: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 9.5A8 8 0 0 1 19.5 9.5"/><polyline points="19.8 5.4 19.5 9.5 15.6 8.8"/><path d="M19.5 14.5A8 8 0 0 1 4.5 14.5"/><polyline points="4.2 18.6 4.5 14.5 8.4 15.2"/></svg>',
    cycleOff: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 9.5A8 8 0 0 1 19.5 9.5"/><polyline points="19.8 5.4 19.5 9.5 15.6 8.8"/><path d="M19.5 14.5A8 8 0 0 1 4.5 14.5"/><polyline points="4.2 18.6 4.5 14.5 8.4 15.2"/><line x1="3" y1="3" x2="21" y2="21"/></svg>',
    fog: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2"/><path d="M3 19h18M6 22h12"/></svg>',
    fogPoly: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><polygon points="4 6 15 3 21 11 16 20 5 17"/><circle cx="4" cy="6" r="1.4" fill="currentColor"/><circle cx="15" cy="3" r="1.4" fill="currentColor"/><circle cx="21" cy="11" r="1.4" fill="currentColor"/><circle cx="16" cy="20" r="1.4" fill="currentColor"/><circle cx="5" cy="17" r="1.4" fill="currentColor"/></svg>',
    fogSnap: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/><circle cx="15" cy="9" r="2.6" fill="currentColor"/></svg>',
    undo: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
    redo: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>',
    eye: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    eyeOff: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.9 17.9A10 10 0 0 1 12 18c-6.5 0-10-6-10-6a18.5 18.5 0 0 1 5.1-5.1M9.9 4.2A9.8 9.8 0 0 1 12 4c6.5 0 10 6 10 6a18.4 18.4 0 0 1-2.2 3.2M14.1 14.1a3 3 0 0 1-4.2-4.2M3 3l18 18"/></svg>',
    pencil: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    design: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/></svg>',
    obstacle: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l5-9 7 4 6-6"/><circle cx="3" cy="17" r="1.5" fill="currentColor"/><circle cx="8" cy="8" r="1.5" fill="currentColor"/><circle cx="15" cy="12" r="1.5" fill="currentColor"/><circle cx="21" cy="6" r="1.5" fill="currentColor"/></svg>',
    light: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.4 1 2.3h6c0-.9.3-1.7 1-2.3A7 7 0 0 0 12 2Z"/></svg>',
    highlight: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v2M12 19v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M3 12h2M19 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/><circle cx="12" cy="12" r="4"/></svg>',
    chevronUp: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m18 15-6-6-6 6"/></svg>',
    tag: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
    tagOff: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z"/><line x1="7" y1="7" x2="7.01" y2="7"/><line x1="2" y1="2" x2="22" y2="22"/></svg>',
    ruler: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/></svg>',
    measureLine: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="18" x2="20" y2="6"/><circle cx="4" cy="18" r="2" fill="currentColor"/><circle cx="20" cy="6" r="2" fill="currentColor"/></svg>',
    measureCircle: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><line x1="12" y1="12" x2="19.5" y2="9.2" stroke-dasharray="2.5 2.5"/></svg>',
    measureCone: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 18.2 5.2A16 16 0 0 1 18.2 18.8Z"/><circle cx="4" cy="12" r="1.7" fill="currentColor"/><line x1="4" y1="12" x2="19.5" y2="12" stroke-dasharray="2.5 2.5"/></svg>',
    measureBeam: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="4,7 20,7 20,17 4,17"/><circle cx="4" cy="12" r="1.5" fill="currentColor"/><circle cx="20" cy="12" r="1.5" fill="currentColor"/></svg>',
    maximize: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>',
    minimize: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>',
  };

  function getRoot() {
    return document.getElementById('root');
  }

  function themeButtonHtml(showLabel) {
    var isLight = C.getTheme() === 'theme-light';
    return (
      '<button type="button" class="btn surface theme-btn js-theme-toggle" id="switch" title="Dark/Light Theme">' +
      SVG.contrast +
      (showLabel ? '<span class="js-theme-label">' + (isLight ? 'Light' : 'Dark') + '</span>' : '') +
      '</button>'
    );
  }

  function bindThemeButtons(container) {
    container.querySelectorAll('.js-theme-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = C.toggleTheme();
        container.querySelectorAll('.js-theme-label').forEach(function (lbl) {
          lbl.textContent = next === 'theme-light' ? 'Light' : 'Dark';
        });
      });
    });
  }

  function isDmMode() {
    var forced = global.VTT_ENTRY_MODE;
    if (forced === 'dm') return true;
    var p = window.location.pathname.toLowerCase();
    var h = window.location.hash.toLowerCase();
    var q = new URLSearchParams(window.location.search);
    return (
      p.endsWith('/dm') ||
      p.endsWith('/dm/') ||
      p.endsWith('/dm.html') ||
      h.indexOf('#/dm') === 0 ||
      q.has('dm') ||
      q.get('role') === 'dm'
    );
  }

  function initialRoomCode() {
    try {
      return (new URLSearchParams(window.location.search).get('room') || '').toUpperCase();
    } catch (e) {
      return '';
    }
  }

  function bindImageUploadInput(fileInputId, targetUrlId, kind, onNotify) {
    var fi = document.getElementById(fileInputId);
    if (!fi) return;
    fi.addEventListener('change', async function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        var dataUrl = await C.compressImageFile(file, kind);
        var target = document.getElementById(targetUrlId);
        if (target) {
          target.value = dataUrl;
          target.dispatchEvent(new Event('input', { bubbles: true }));
          target.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (onNotify) onNotify('Loaded ' + file.name, false);
      } catch (err) {
        if (onNotify) onNotify((err && err.message) || 'Could not load image.', true);
      } finally {
        e.target.value = '';
      }
    });
  }

  function uploadLinkHtml(inputId, labelText) {
    return (
      '<label class="link-accent" style="cursor:pointer" title="Upload image from PC">' +
      C.escapeHtml(labelText || 'Upload Image') +
      '<input id="' + inputId + '" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/*" class="hidden">' +
      '</label>'
    );
  }


  function condStripHtml(conditions) {
    var list = C.normalizeConditions ? C.normalizeConditions(conditions) : [];
    if (!list.length) return '';
    return (
      '<div class="cond-strip">' +
      list.map(function (id) {
        var def = C.getCondition(id);
        if (!def) return '';
        return '<span class="cond-mini" title="' + C.escapeHtml(def.label) + '"><img src="' + def.dataUrl + '" alt="' + C.escapeHtml(def.label) + '"><span>' + C.escapeHtml(def.label) + '</span></span>';
      }).join('') +
      '</div>'
    );
  }

  function condPickerHtml(selectedIds) {
    var activeSet = {};
    var norm = C.normalizeConditions ? C.normalizeConditions(selectedIds) : [];
    for (var i = 0; i < norm.length; i++) activeSet[norm[i]] = true;
    return (
      '<div class="cond-grid" data-cond-order="' + C.escapeHtml(norm.join(',')) + '">' +
      (C.CONDITIONS || []).map(function (def) {
        var isOn = Boolean(activeSet[def.id]);
        return (
          '<button type="button" class="cond-btn js-cond-btn' + (isOn ? ' active' : '') + '" data-cond="' + def.id + '" aria-pressed="' + (isOn ? 'true' : 'false') + '">' +
          '  <img src="' + def.dataUrl + '" alt="">' +
          '  <span>' + C.escapeHtml(def.label) + '</span>' +
          '</button>'
        );
      }).join('') +
      '</div>'
    );
  }

  function bindCondPicker(containerEl, onChange) {
    if (!containerEl) return;
    var gridEl = containerEl.querySelector('.cond-grid');
    containerEl.querySelectorAll('.js-cond-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-cond');
        var nextActive = !btn.classList.contains('active');
        btn.classList.toggle('active', nextActive);
        btn.setAttribute('aria-pressed', nextActive ? 'true' : 'false');
        if (gridEl) {
          var current = readCondPicker(containerEl).filter(function (x) { return x !== id; });
          if (nextActive && id) current.push(id);
          gridEl.setAttribute('data-cond-order', current.join(','));
        }
        if (onChange) onChange(readCondPicker(containerEl));
      });
    });
  }

  function readCondPicker(containerEl) {
    if (!containerEl) return [];
    var gridEl = containerEl.querySelector('.cond-grid');
    if (gridEl && gridEl.hasAttribute('data-cond-order')) {
      var raw = gridEl.getAttribute('data-cond-order') || '';
      var ordered = raw ? raw.split(',').filter(Boolean) : [];
      return C.normalizeConditions ? C.normalizeConditions(ordered) : ordered;
    }
    var out = [];
    containerEl.querySelectorAll('.js-cond-btn.active').forEach(function (btn) {
      out.push(btn.getAttribute('data-cond'));
    });
    return C.normalizeConditions ? C.normalizeConditions(out) : out;
  }

  /* ===================== PLAYER ENTRY ===================== */
  var playerAutoResumeDone = false;

  function renderPlayerEntry(skipAutoResume) {
    var root = getRoot();
    var urlCode = initialRoomCode();
    var saved = P2P.getSavedPlayerSession ? P2P.getSavedPlayerSession() : null;
    var hasMatchingSaved = Boolean(saved && (!urlCode || urlCode === saved.roomId));
    var prefillCode = urlCode || (hasMatchingSaved ? saved.roomId : '');
    var prefillName = hasMatchingSaved ? saved.playerName : 'Adventurer';
    var rolledColors = C.rollPlayerColors ? C.rollPlayerColors(C.PLAYER_COLORS.length) : C.PLAYER_COLORS.slice();
    var selectedColor = rolledColors[0];

    var swatches = rolledColors.map(function (hex) {
      return (
        '<button type="button" class="swatch js-color' +
        (hex === selectedColor ? ' selected' : '') +
        '" data-color="' + hex + '" style="background:' + hex + '" aria-label="Select color ' + hex + '"></button>'
      );
    }).join('');

    var savedBannerHtml = hasMatchingSaved
      ? '<div id="saved-session-box" class="surface-box stack-sm" style="margin-top:16px">' +
        '  <div class="row-between" style="gap:8px;flex-wrap:wrap">' +
        '    <div>' +
        '      <div style="font-size:12px;font-weight:700;color:var(--color-accent)">Saved Seat Found</div>' +
        '      <div class="muted-note font-mono">' + C.escapeHtml(saved.playerName) + ' · Room ' + C.escapeHtml(saved.roomId) + '</div>' +
        '    </div>' +
        '    <div class="row" style="gap:6px">' +
        '      <button id="resume-session-btn" type="button" class="btn primary sm">Resume Seat</button>' +
        '      <button id="forget-session-btn" type="button" class="btn surface sm">New Seat</button>' +
        '    </div>' +
        '  </div>' +
        '</div>'
      : '';

    root.innerHTML =
      '<div class="entry-shell">' +
      '  <div class="entry-topbar">' + themeButtonHtml(true) + '</div>' +
      '  <main class="entry-main">' +
      '    <section class="entry-card">' +
      '      <div class="eyebrow">' + SVG.shield + '<span>Player Portal</span></div>' +
      '      <h1 class="entry-title">Join a Game Room</h1>' +
      '      <p class="entry-subtitle">Enter the room code from your Dungeon Master and your true name to join the game.</p>' +
      '      <div id="entry-error" class="alert-error hidden"></div>' +
             savedBannerHtml +
      '      <form id="player-join-form" class="stack-lg" style="margin-top:22px">' +
      '        <div>' +
      '          <label class="field-label" for="room-code">Room Code</label>' +
      '          <input id="room-code" class="input mono upper" type="text" maxlength="12" required placeholder="e.g. K9X4M2" value="' + C.escapeHtml(prefillCode) + '">' +
      '        </div>' +
      '        <div>' +
      '          <label class="field-label" for="player-name">Player Name</label>' +
      '          <input id="player-name" class="input" type="text" maxlength="40" required value="' + C.escapeHtml(prefillName) + '">' +
      '        </div>' +
      '        <div>' +
      '          <span class="field-label">Player Accent Color</span>' +
      '          <div class="swatches">' + swatches + '</div>' +
      '        </div>' +
      '        <button id="join-btn" type="submit" class="btn primary lg">' + SVG.arrow + '<span>Enter Game Room</span></button>' +
      '      </form>' +
      '    </section>' +
      '  </main>' +
      '</div>';

    bindThemeButtons(root);

    root.querySelectorAll('.js-color').forEach(function (el) {
      el.addEventListener('click', function () {
        selectedColor = el.getAttribute('data-color');
        root.querySelectorAll('.js-color').forEach(function (s) { s.classList.remove('selected'); });
        el.classList.add('selected');
      });
    });

    var form = document.getElementById('player-join-form');
    var errEl = document.getElementById('entry-error');
    var btn = document.getElementById('join-btn');
    var resumeBtn = document.getElementById('resume-session-btn');
    var forgetBtn = document.getElementById('forget-session-btn');

    function setBusy(busy, label) {
      btn.disabled = busy;
      btn.querySelector('span').textContent = label || 'Enter Game Room';
      if (resumeBtn) resumeBtn.disabled = busy;
      if (forgetBtn) forgetBtn.disabled = busy;
    }

    async function attemptResumeSaved() {
      if (!saved) return;
      errEl.classList.add('hidden');
      setBusy(true, 'Resuming seat in ' + saved.roomId + '...');
      try {
        var session = await P2P.joinHostedRoom({
          roomId: saved.roomId,
          sessionToken: saved.sessionToken,
          playerName: saved.playerName,
          role: 'player',
          color: saved.color,
          fallbackToJoin: false,
          onStatus: function (msg) { setBusy(true, msg); },
        });
        renderGameRoom(session);
      } catch (err) {
        var msg = (err && err.message) || 'Could not reconnect to the DM host room.';
        var expired = msg === 'Session expired or invalid.';
        errEl.textContent = expired
          ? 'Your previous session expired — click Enter Game Room to rejoin.'
          : msg;
        errEl.classList.remove('hidden');
        if (expired) {
          saved = null;
          var sbox = document.getElementById('saved-session-box');
          if (sbox) sbox.remove();
        }
        setBusy(false, 'Enter Game Room');
      }
    }

    if (resumeBtn) {
      resumeBtn.addEventListener('click', function () { attemptResumeSaved(); });
    }
    if (forgetBtn) {
      forgetBtn.addEventListener('click', function () {
        if (P2P.clearPlayerSession) P2P.clearPlayerSession();
        saved = null;
        var sbox = document.getElementById('saved-session-box');
        if (sbox) sbox.remove();
      });
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      errEl.classList.add('hidden');
      var code = document.getElementById('room-code').value.trim().toUpperCase();
      var name = document.getElementById('player-name').value.trim() || 'Adventurer';
      if (!code) {
        errEl.textContent = 'Enter the room code shared by your DM.';
        errEl.classList.remove('hidden');
        return;
      }
      var curSaved = P2P.getSavedPlayerSession ? P2P.getSavedPlayerSession() : null;
      var reuseToken = (curSaved && curSaved.roomId === code) ? curSaved.sessionToken : undefined;
      setBusy(true, reuseToken ? 'Rejoining Room...' : 'Connecting to Room...');
      try {
        var session = await P2P.joinHostedRoom({
          roomId: code,
          sessionToken: reuseToken,
          fallbackToJoin: Boolean(reuseToken),
          playerName: name,
          role: 'player',
          color: selectedColor,
          onStatus: function (msg) { setBusy(true, msg); },
        });
        renderGameRoom(session);
      } catch (err) {
        errEl.textContent = (err && err.message) || 'Could not connect to the DM host room.';
        errEl.classList.remove('hidden');
        setBusy(false, 'Enter Game Room');
      }
    });

    if (hasMatchingSaved && !skipAutoResume && !playerAutoResumeDone) {
      playerAutoResumeDone = true;
      attemptResumeSaved();
    }
  }

  /* ===================== DM & HOST ENTRY ===================== */
  function renderDmEntry() {
    var root = getRoot();
    var premadeMaps = [];
    var premadeTexts = {};
    var selectedMapFile = '';
    var loadedConfigText = '';

    root.innerHTML =
      '<div class="entry-shell">' +
      '  <div class="entry-topbar">' + themeButtonHtml(true) + '</div>' +
      '  <main class="entry-main">' +
      '    <section class="entry-card wide stack-lg">' +
      '      <div>' +
      '        <div class="eyebrow accent">' + SVG.crown + '<span>DM &amp; Host Control</span></div>' +
      '        <h1 class="entry-title">Host &amp; Manage Your Game Room</h1>' +
      '        <p class="entry-subtitle">Set up your map, or upload a set map file to start the game.</p>' +
      '      </div>' +
      '      <div id="dm-error" class="alert-error hidden"></div>' +
      '      <form id="dm-host-form" class="stack-md">' +
      '        <div class="surface-box stack-sm">' +
      '          <div class="row-between" style="flex-wrap:wrap;gap:8px">' +
      '            <span class="row" style="font-size:12px;font-weight:700">' + SVG.file + '<span>Map Initialization File</span></span>' +
      '            <div class="row">' +
      '              <label class="btn sm primary" style="cursor:pointer" title="Select a .map file (optionally together with its image files)">' + SVG.upload + '<span>Upload .map</span><input id="dm-txt-upload" type="file" accept=".map,.txt,text/plain,image/*" multiple class="hidden"></label>' +
      '              <label class="btn sm surface" style="cursor:pointer" title="Select a folder containing a .map file and its images"><span>Folder</span><input id="dm-folder-upload" type="file" webkitdirectory directory multiple class="hidden"></label>' +
      '              <button id="dm-blank-btn" type="button" class="btn sm surface" title="Reset to solid background color and grid">Blank Map</button>' +
      '            </div>' +
      '          </div>' +
      '          <div class="row">' +
      '            <div class="input-with-icon">' + SVG.globe + '<input id="dm-remote-url" class="input sm mono" type="url" placeholder="Remote .map URL (https://example.com/maps/keep.map)"></div>' +
      '            <button id="dm-load-url" type="button" class="btn sm surface">Load URL</button>' +
      '          </div>' +
      '          <div id="dm-map-chips" class="row-wrap hidden"></div>' +
      '        </div>' +
      '        <div class="grid-2">' +
      '          <div><label class="field-label" for="dm-room-name">Room Title</label><input id="dm-room-name" class="input" type="text" maxlength="60" placeholder="Optional room title" value=""></div>' +
      '          <div><label class="field-label" for="dm-name">DM Display Name</label><input id="dm-name" class="input" type="text" maxlength="40" placeholder="Optional DM name" value=""></div>' +
      '        </div>' +
      '        <div><label class="field-label" for="dm-passcode">Co-DM Passcode (optional — auto-generated if blank)</label><input id="dm-passcode" class="input" type="password" maxlength="64" placeholder="Secret passcode if you connect a second DM device"></div>' +
      '        <div class="grid-2 align-end">' +
      '          <div class="field-col"><div class="field-label-row"><label class="field-label" for="dm-bg-url">Battlemap Link (optional — blank for solid color + grid)</label>' + uploadLinkHtml('dm-bg-upload', 'Upload') + '</div><input id="dm-bg-url" class="input mono dm-bg-input-match" type="text" placeholder="URL, uploaded image, or blank for grid + color" value=""></div>' +
      '          <div class="field-col"><label class="field-label" for="dm-bg-color">Background Color (when no image)</label><input id="dm-bg-color" type="color" value="' + C.escapeHtml(C.getDefaultBgColor()) + '" style="width:100%;height:42px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-input);cursor:pointer"></div>' +
      '        </div>' +
      '        <div class="grid-3">' +
      '          <div><label class="field-label" for="dm-cols">Columns (A, B...)</label><input id="dm-cols" class="input mono" type="number" min="4" max="52" value="30"></div>' +
      '          <div><label class="field-label" for="dm-rows">Lines / Rows (1, 2...)</label><input id="dm-rows" class="input mono" type="number" min="4" max="40" value="30"></div>' +
      '          <div><label class="field-label" for="dm-dpi">Square DPI (px/sq)</label><input id="dm-dpi" class="input mono" type="number" min="28" max="160" value="70"></div>' +
      '        </div>' +
      '        <details class="signaling-details">' +
      '          <summary class="muted-note">Signaling Server (optional — default 0.peerjs.com)</summary>' +
      '          <div style="margin-top:8px"><input id="dm-peer-server" class="input sm mono" type="text" placeholder="0.peerjs.com (or custom PeerJS server URL)" value="' + C.escapeHtml(P2P.getStoredPeerServerRaw()) + '"></div>' +
      '        </details>' +
      '        <button id="dm-host-btn" type="submit" class="btn primary lg">' + SVG.plus + '<span>Host &amp; Enter Game Room as DM</span></button>' +
      '      </form>' +
      '      <form id="dm-rejoin-form" class="divider-top stack-sm">' +
      '        <div style="font-size:12px;font-weight:700;color:var(--color-accent)">Connect Another Device as Co-DM to an Active Room</div>' +
      '        <div class="grid-12">' +
      '          <input id="rejoin-code" class="input sm mono upper col-4" type="text" maxlength="12" required placeholder="Room Code" value="' + C.escapeHtml(initialRoomCode()) + '">' +
      '          <input id="rejoin-pass" class="input sm col-5" type="password" required placeholder="DM Passcode">' +
      '          <button id="rejoin-btn" type="submit" class="btn col-3">' + SVG.arrow + '<span>Join</span></button>' +
      '        </div>' +
      '      </form>' +
      '    </section>' +
      '  </main>' +
      '</div>';

    bindThemeButtons(root);

    var errEl = document.getElementById('dm-error');
    var chipsEl = document.getElementById('dm-map-chips');
    var roomNameEl = document.getElementById('dm-room-name');
    var bgUrlEl = document.getElementById('dm-bg-url');
    var bgColorEl = document.getElementById('dm-bg-color');
    var colsEl = document.getElementById('dm-cols');
    var rowsEl = document.getElementById('dm-rows');
    var dpiEl = document.getElementById('dm-dpi');

    var bgColorCustomized = false;
    function syncDmEntryBgColorDefault(theme) {
      if (!bgColorCustomized && document.body.contains(bgColorEl)) {
        bgColorEl.value = C.getDefaultBgColor(theme);
      }
    }
    function onDmEntryThemeChange(ev) {
      syncDmEntryBgColorDefault(ev && ev.detail);
    }
    window.addEventListener('vtt-theme-change', onDmEntryThemeChange);
    bgColorEl.addEventListener('input', function () { bgColorCustomized = true; });
    bgColorEl.addEventListener('change', function () { bgColorCustomized = true; });

    function showErr(msg) {
      if (!msg) { errEl.classList.add('hidden'); return; }
      errEl.textContent = msg;
      errEl.classList.remove('hidden');
    }

    function renderChips() {
      var customMaps = premadeMaps.filter(function (m) { return m.filename !== 'stone_keep.map' && m.filename !== 'stone_keep.txt'; });
      if (!customMaps.length) {
        chipsEl.innerHTML = '';
        chipsEl.classList.add('hidden');
        return;
      }
      chipsEl.classList.remove('hidden');
      chipsEl.innerHTML = customMaps.map(function (m) {
        var active = selectedMapFile === m.filename && !loadedConfigText;
        return (
          '<button type="button" class="btn sm font-mono js-map-chip' + (active ? ' active-chip' : ' surface') + '" data-file="' + C.escapeHtml(m.filename) + '">' +
          'maps/' + C.escapeHtml(m.filename) + ' (' + m.gridCols + '×' + m.gridRows + ' · ' + m.tokenCount + ' tokens)' +
          '</button>'
        );
      }).join('');

      chipsEl.querySelectorAll('.js-map-chip').forEach(function (chip) {
        chip.addEventListener('click', function () {
          showErr('');
          selectedMapFile = chip.getAttribute('data-file');
          loadedConfigText = '';
          var found = customMaps.find(function (m) { return m.filename === selectedMapFile; });
          if (found) {
            roomNameEl.value = found.roomName;
            colsEl.value = found.gridCols;
            rowsEl.value = found.gridRows;
            dpiEl.value = found.squareDpi;
            bgUrlEl.value = found.battlemapUrl;
            if (found.hasBgColor && found.bgColor) {
              bgColorEl.value = found.bgColor;
              bgColorCustomized = true;
            } else {
              bgColorCustomized = false;
              bgColorEl.value = C.getDefaultBgColor();
            }
          }
          renderChips();
        });
      });
    }

    document.getElementById('dm-blank-btn').addEventListener('click', function () {
      showErr('');
      selectedMapFile = '';
      loadedConfigText = '';
      bgUrlEl.value = '';
      bgColorCustomized = false;
      bgColorEl.value = C.getDefaultBgColor();
      renderChips();
    });

    M.listStaticPremadeMaps().then(function (res) {
      premadeMaps = res.summaries;
      premadeTexts = res.texts;
      renderChips();
    });

    bindImageUploadInput('dm-bg-upload', 'dm-bg-url', 'bg', function (msg, isErr) {
      if (isErr) showErr(msg); else showErr('');
    });

    async function handleLocalBundleUpload(e) {
      var files = e.target.files;
      if (!files || !files.length) return;
      showErr('');
      try {
        var bundled = await M.bundleTxtWithLocalFiles(files);
        var parsed = M.parseMapConfigText(bundled.configText);
        loadedConfigText = bundled.configText;
        selectedMapFile = '';
        roomNameEl.value = parsed.roomName;
        colsEl.value = parsed.gridCols;
        rowsEl.value = parsed.gridRows;
        dpiEl.value = parsed.squareDpi;
        bgUrlEl.value = parsed.battlemapUrl;
        if (parsed.hasBgColor && parsed.bgColor) {
          bgColorEl.value = parsed.bgColor;
          bgColorCustomized = true;
        } else {
          bgColorCustomized = false;
          bgColorEl.value = C.getDefaultBgColor();
        }
        if (bundled.missingNames.length) {
          showErr('Loaded ' + bundled.txtName + ', but missing local image file(s): ' + bundled.missingNames.slice(0, 6).join(', ') + '. Select them together with the .map or use Folder.');
        }
        renderChips();
      } catch (err) {
        showErr((err && err.message) || 'Could not load map file.');
      } finally {
        e.target.value = '';
      }
    }

    document.getElementById('dm-txt-upload').addEventListener('change', handleLocalBundleUpload);
    document.getElementById('dm-folder-upload').addEventListener('change', handleLocalBundleUpload);

    document.getElementById('dm-load-url').addEventListener('click', async function () {
      var url = document.getElementById('dm-remote-url').value.trim();
      if (!url) { showErr('Enter a remote .map file URL first.'); return; }
      showErr('');
      var loadBtn = document.getElementById('dm-load-url');
      loadBtn.disabled = true;
      loadBtn.textContent = 'Loading...';
      try {
        var text = await M.fetchRemoteMapText(url);
        var parsed = M.parseMapConfigText(text);
        loadedConfigText = text;
        selectedMapFile = '';
        roomNameEl.value = parsed.roomName;
        colsEl.value = parsed.gridCols;
        rowsEl.value = parsed.gridRows;
        dpiEl.value = parsed.squareDpi;
        bgUrlEl.value = parsed.battlemapUrl;
        if (parsed.hasBgColor && parsed.bgColor) {
          bgColorEl.value = parsed.bgColor;
          bgColorCustomized = true;
        } else {
          bgColorCustomized = false;
          bgColorEl.value = C.getDefaultBgColor();
        }
        renderChips();
      } catch (err) {
        showErr((err && err.message) || 'Could not load remote text file.');
      } finally {
        loadBtn.disabled = false;
        loadBtn.textContent = 'Load URL';
      }
    });

    document.getElementById('dm-host-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      showErr('');
      var hostBtn = document.getElementById('dm-host-btn');
      hostBtn.disabled = true;
      hostBtn.querySelector('span').textContent = 'Starting PeerJS Host...';
      try {
        var configText = loadedConfigText;
        var remoteUrl = document.getElementById('dm-remote-url').value.trim();
        if (!configText && selectedMapFile && premadeTexts[selectedMapFile]) {
          configText = premadeTexts[selectedMapFile];
        } else if (!configText && !selectedMapFile && remoteUrl) {
          configText = await M.fetchRemoteMapText(remoteUrl);
        }
        var dmServerVal = document.getElementById('dm-peer-server').value.trim();
        var hosted = await P2P.createHostedRoom({
          roomName: roomNameEl.value.trim(),
          dmName: document.getElementById('dm-name').value.trim(),
          dmPasscode: document.getElementById('dm-passcode').value.trim() || undefined,
          bgImageUrl: bgUrlEl.value.trim(),
          bgColor: bgColorEl.value,
          gridCols: Number(colsEl.value),
          gridRows: Number(rowsEl.value),
          cellSize: Number(dpiEl.value),
          configText: configText || undefined,
          signalingServer: dmServerVal,
          onStatus: function (msg) { hostBtn.querySelector('span').textContent = msg; },
        });
        window.removeEventListener('vtt-theme-change', onDmEntryThemeChange);
        renderGameRoom(hosted);
      } catch (err) {
        showErr((err && err.message) || 'Could not open PeerJS host room.');
        hostBtn.disabled = false;
        hostBtn.querySelector('span').textContent = 'Host & Enter Game Room as DM';
      }
    });

    document.getElementById('dm-rejoin-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      showErr('');
      var code = document.getElementById('rejoin-code').value.trim().toUpperCase();
      var pass = document.getElementById('rejoin-pass').value;
      var dmName = document.getElementById('dm-name').value.trim();
      var rbtn = document.getElementById('rejoin-btn');
      rbtn.disabled = true;
      rbtn.querySelector('span').textContent = 'Joining...';
      try {
        var rejoinServerVal = document.getElementById('dm-peer-server').value.trim();
        var joined = await P2P.joinHostedRoom({
          roomId: code,
          playerName: dmName,
          role: 'dm',
          dmPasscode: pass,
          signalingServer: rejoinServerVal,
          onStatus: function (msg) { rbtn.querySelector('span').textContent = msg; },
        });
        window.removeEventListener('vtt-theme-change', onDmEntryThemeChange);
        renderGameRoom(joined);
      } catch (err) {
        showErr((err && err.message) || 'Could not enter room as Co-DM.');
        rbtn.disabled = false;
        rbtn.querySelector('span').textContent = 'Join';
      }
    });
  }

  /* ===================== LIVE GAME ROOM ===================== */
  function renderGameRoom(session) {
    var root = getRoot();
    var auth = session.auth;
    var transport = session.transport;
    var isDm = auth.role === 'dm';
    var state = session.initialState;
    var peerConnected = transport.isConnected();
    var selectedTokenId = null;
    var muted = false;
    var dmPanelOpen = false;
    var dmPanelTab = 'tokens';
    var soundPanelTab = 'file';
    var measureMenuOpen = false;
    var measureConeAngle = (function () {
      try {
        var saved = Number(localStorage.getItem('vtt_measure_cone_angle'));
        if (isFinite(saved) && saved >= 1 && saved <= 359) return Math.round(saved * 10) / 10;
      } catch (e) {}
      return 60;
    })();
    var measureBeamWidth = (function () {
      try {
        var saved = Number(localStorage.getItem('vtt_measure_beam_width'));
        if (isFinite(saved) && saved >= 0.1 && saved <= 500) return Math.round(saved * 10) / 10;
      } catch (e) {}
      var defUps = (state && state.room && Number(state.room.unitsPerSquare) > 0) ? Number(state.room.unitsPerSquare) : 5;
      return defUps;
    })();
    var drawMenuOpen = false;
    var designMenuOpen = false;
    var visibilityMenuOpen = false;
    var dmVisibilityMode = 'all_map'; // 'all_map' | 'player' | 'enemies' | 'all_tokens'
    var toolbarCollapsed = false;
    var toolbarAnimTimer = null;
    var rosterCollapsed = false;
    var rosterAnimTimer = null;
    var sidebarOpen = true;
    var handoutsDrawerOpen = false;
    var handoutEditorMode = 'view'; // 'view' | 'edit' | 'code'
    var handoutEditModified = false;
    var handoutsApiInit = global.VTT_HANDOUTS || H || null;
    var storedInitHandout = (isDm && state && state.handout && (state.handout.content || state.handout.revision > 0))
      ? state.handout
      : (isDm && handoutsApiInit && handoutsApiInit.loadStoredHandout ? handoutsApiInit.loadStoredHandout() : null);
    var handoutDraftFilename = (storedInitHandout && storedInitHandout.filename)
      ? storedInitHandout.filename
      : ((handoutsApiInit && handoutsApiInit.DEFAULT_FILENAME) ? handoutsApiInit.DEFAULT_FILENAME : 'handout.handout');
    var handoutDraftContent = (storedInitHandout && typeof storedInitHandout.content === 'string') ? storedInitHandout.content : '';
    var handoutIsDirty = false;
    var handoutFileUnsaved = false;
    var handoutFileHandle = null;
    var lastSeenHandoutRevision = 0;
    var handoutUndoStack = [];
    var handoutRedoStack = [];
    var handoutHistoryCurrent = handoutDraftContent || '';
    var handoutTypingBase = null;
    var handoutTypingTimer = null;
    var diceCounts = { 4: 0, 6: 0, 8: 0, 10: 0, 12: 0, 20: 1, 100: 0 };
    var diceMod = 0;
    var diceLabel = '';
    var diceVisibility = 'public';
    var chatTarget = 'public'; // 'public' | 'dm' | playerId (DM only)
    var diceAnimMode = '3d';
    try {
      var savedAnimMode = localStorage.getItem('vtt_dice_anim_mode');
      if (savedAnimMode === 'off' || savedAnimMode === '3d') {
        diceAnimMode = savedAnimMode;
      } else {
        var legacyAnim = localStorage.getItem('vtt_dice_anim');
        if (legacyAnim === '0') diceAnimMode = 'off';
      }
    } catch (e) {}
    var premadeMaps = [];
    var toastTimer = null;
    var dmFogOpacityPct = 40;
    var fogGridSnap = true;
    try {
      if (localStorage.getItem('vtt_fog_grid_snap') === '0') fogGridSnap = false;
    } catch (e) {}
    var obstacleHighlight = false;
    try {
      if (localStorage.getItem('vtt_obstacle_highlight') === '1') obstacleHighlight = true;
    } catch (e) {}
    var showTokenNames = true;
    try {
      if (localStorage.getItem('vtt_show_token_names') === '0') showTokenNames = false;
    } catch (e) {}
    var currentToolMode = 'move';
    var orderDrawerOpen = false;
    var orderRows = [];
    var orderAutoSortArmed = true;
    var orderPendingIds = [];
    var orderStatusText = '';
    var orderDragIdx = null;
    var orderTurnHighlightActive = false;
    var orderKeepInitiative = false;
    var isFullscreen = false;
    var playerTurnBalloonTimer = null;
    var obstacleWarnTimer = null;
    var watchedDisplayIds = new Set();
    var rosterCtxMenuEl = null;
    var initPrompt = null;
    var initModalFadeTimer = null;
    var ambienceDrawerOpen = false;
    var ambienceActiveDeck = 0;
    var ambienceDraftUrls = ['', '', ''];
    var ambienceScrubbing = false;
    var ambienceVolTimer = null;
    var ambienceCtrl = null;
    var DEFAULT_SCAN_URLS = [
      'https://syrustemplar.github.io/vtt/docs/audio_01.html',
      'https://syrustemplar.github.io/vtt/docs/audio_02.html',
      'https://syrustemplar.github.io/vtt/docs/audio_03.html',
      'https://syrustemplar.github.io/vtt/docs/audio_04.html'
    ].join('\n') + '\n\n\n\n';
    var ambienceCatalog = [];
    try {
      var savedCat = localStorage.getItem('vtt_ambience_catalog');
      if (savedCat) {
        var parsedCat = JSON.parse(savedCat);
        if (Array.isArray(parsedCat)) ambienceCatalog = parsedCat;
      }
    } catch (e) {}
    var ambienceScanUrls = DEFAULT_SCAN_URLS;
    try {
      var savedUrls = localStorage.getItem('vtt_ambience_scan_urls');
      if (savedUrls && savedUrls.trim()) ambienceScanUrls = savedUrls;
    } catch (e) {}
    var ambienceSearchQuery = '';
    var ambienceCategoryFilter = 'all';
    var isAmbienceScanning = false;

    var onBeforeUnload = function (e) {
      e.preventDefault();
      e.returnValue = '';
    };
    if (isDm) window.addEventListener('beforeunload', onBeforeUnload);

    try {
      var u = new URL(window.location.href);
      u.searchParams.set('room', auth.roomId);
      window.history.replaceState({}, '', u.toString());
    } catch (e) {}

    function buildVerticalTrapezoidTab(id, label, titleText, heightPx, extraRightHtml, side) {
      var w = 34;
      var h = heightPx;
      var slant = 14;
      var isRight = side === 'right';
      var charsHtml = label.split('').map(function (ch) {
        if (ch === ' ') return '<span class="edge-tab-space" aria-hidden="true"></span>';
        return '<span class="edge-tab-char">' + C.escapeHtml(ch) + '</span>';
      }).join('');
      var polyPts = isRight
        ? (w + ',0 1,' + slant + ' 1,' + (h - slant) + ' ' + w + ',' + h)
        : ('0,0 ' + (w - 1) + ',' + slant + ' ' + (w - 1) + ',' + (h - slant) + ' 0,' + h);
      var strokePts = isRight
        ? (w + ',0.6 1,' + slant + ' 1,' + (h - slant) + ' ' + w + ',' + (h - 0.6))
        : ('0,0.6 ' + (w - 1) + ',' + slant + ' ' + (w - 1) + ',' + (h - slant) + ' 0,' + (h - 0.6));
      var innerHtml = extraRightHtml
        ? ('  <span class="edge-tab-content"><span class="edge-tab-label">' + charsHtml + '</span>' + extraRightHtml + '</span>')
        : ('  <span class="edge-tab-label">' + charsHtml + '</span>');
      return (
        '<button id="' + C.escapeHtml(id) + '" type="button" class="dm-edge-tab' + (isRight ? ' right-edge-tab' : '') + '" role="tab" aria-selected="false" aria-expanded="false" aria-label="' + C.escapeHtml(label) + '" title="' + C.escapeHtml(titleText) + '" style="height:' + h + 'px">' +
        '  <svg class="edge-tab-bg" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' +
        '    <polygon class="edge-tab-fill" points="' + polyPts + '"></polygon>' +
        '    <polyline class="edge-tab-stroke" points="' + strokePts + '"></polyline>' +
        '  </svg>' +
        innerHtml +
        '</button>'
      );
    }

    root.innerHTML =
      '<div class="room-shell' + (isDm ? ' is-dm' : '') + '">' +
      '  <header class="room-header">' +
      '    <div class="row" style="min-width:0">' +
      '      <button id="hdr-copy-code" type="button" class="btn sm surface font-mono" style="flex-shrink:0" title="Copy room code">' +
      '        <span id="hdr-code-text"></span><span id="hdr-copy-icon">' + SVG.copy + '</span>' +
      '      </button>' +
      '      <span id="hdr-room-name" class="room-brand"></span>' +
      '    </div>' +
      '    <div id="hdr-turn-pill" class="turn-pill hide-md hidden">' +
      (isDm
        ? '      <span class="turn-round-wrap"><span id="hdr-round-label" class="font-mono muted-note">Turn</span><input id="hdr-round-input" class="turn-round-input font-mono" type="number" min="1" max="9999" step="1" value="1" aria-label="Turn number" title="Edit turn number"></span>'
        : '      <span id="hdr-round" class="font-mono muted-note">Turn 1</span>') +
      '      <span class="muted-note">·</span>' +
      (isDm
        ? '      <button id="hdr-turn-name" type="button" class="turn-name turn-name-btn" title="Center map on active token">No Tokens</button>'
        : '      <span id="hdr-turn-name" class="turn-name">No Tokens</span>') +
      (isDm ? '<button id="btn-prev-turn" type="button" class="btn ghost icon" title="Previous turn">' + SVG.left + '</button>' : '') +
      '      <button id="btn-next-turn" type="button" class="btn surface sm hidden"><span>' + (isDm ? 'Next' : 'End Turn') + '</span>' + SVG.right + '</button>' +
      (isDm
        ? '<button id="btn-turn-lock" type="button" class="btn ghost icon turn-stop-btn" title="Stop turn tracking and unlock tokens" aria-label="Stop turn tracking">' + SVG.stop + '</button>'
        : '<span id="hdr-turn-lock-status" class="turn-lock-btn" style="display:inline-flex;align-items:center;padding:4px;border-radius:6px;border:1px solid transparent;opacity:0.85" title="Turn lock ON">' + SVG.lock + '</span>') +
      '    </div>' +
      '    <div class="row" style="flex-shrink:0">' +
      '      <span id="hdr-live" class="live-badge hide-md"><span class="live-dot"></span><span id="hdr-live-text">P2P Live</span></span>' +
      '      <button id="btn-token-names" type="button" class="btn surface theme-btn" aria-pressed="' + (showTokenNames ? 'true' : 'false') + '" aria-label="Toggle token names" title="' + (showTokenNames ? 'Hide token names' : 'Show token names') + '">' + (showTokenNames ? SVG.tag : SVG.tagOff) + '</button>' +
      themeButtonHtml(false) +
      '      <button id="btn-mute" type="button" class="btn surface icon" aria-label="Toggle audio">' + SVG.vol + '</button>' +
      '      <button id="btn-fullscreen" type="button" class="btn surface icon fullscreen-hdr-btn" aria-label="Toggle Fullscreen" title="Toggle Fullscreen" aria-pressed="false">' + SVG.maximize + '</button>' +
      '      <button id="btn-leave" type="button" class="btn surface icon" title="Leave room">' + SVG.logout + '</button>' +
      '    </div>' +
      '  </header>' +
      '  <div class="room-body">' +
      '    <main id="board-stage" class="board-stage">' +
      '      <canvas id="board-canvas" class="board-canvas"></canvas>' +
      '      <canvas id="dice-overlay-canvas" class="dice-overlay-canvas" aria-hidden="true"></canvas>' +
      '      <div id="bg-warning" class="bg-warning hidden">Background URL unreachable — displaying tactical fallback grid.</div>' +
      '      <div id="roster-overlay" class="roster-overlay" aria-label="Player Roster"></div>' +
      '      <div id="board-bottom-hud" class="board-bottom-hud">' +
      '        <div id="canvas-tools" class="canvas-tools">' +
      '          <button id="btn-toolbar-toggle" type="button" class="btn sm ghost compact-icon toolbar-toggle-btn" aria-expanded="true" aria-controls="canvas-tools-body" title="Hide toolbar" aria-label="Hide toolbar"><span class="toolbar-toggle-icon">' + SVG.left + '</span></button>' +
      '          <div id="canvas-tools-body" class="canvas-tools-body">' +
      '            <div class="canvas-tools-inner">' +
      '              <button id="tool-move" type="button" class="btn sm active-chip">Move</button>' +
      '              <button id="tool-pan" type="button" class="btn sm ghost" title="Pan map (Drag or Middle-click anywhere)">Pan</button>' +
      '              <button id="tool-ping" type="button" class="btn sm ghost" title="' + (isDm ? 'Ping map (Left-click to ping; Right-click to center all players)' : 'Ping map (Left-click in Ping mode or Alt+Click)') + '">Ping</button>' +
      '              <span class="tool-sep"></span>' +
      '              <div id="measure-menu-wrap" class="draw-menu-wrap">' +
      '                <button id="tool-measure-menu" type="button" class="btn sm ghost" aria-haspopup="menu" aria-expanded="false" title="' + (isDm ? 'Measure distance &amp; range (Hold Ctrl on first click to share live with players)' : 'Measure distance &amp; range') + '">' +
      '                  <span id="tool-measure-icon" style="display:inline-flex;align-items:center">' + SVG.ruler + '</span>' +
      '                  <span>Measure</span>' +
      '                  <span class="draw-menu-caret">' + SVG.chevronUp + '</span>' +
      '                </button>' +
      '                <div id="measure-menu-popover" class="draw-menu-popover hidden" role="menu" aria-label="Measuring tools">' +
      '                  <button id="tool-measure-beam" type="button" class="btn sm ghost draw-menu-item" role="menuitem" title="' + (isDm ? 'Beam range (' + measureBeamWidth + ' wide — Click to set thickness; Ctrl+Click to share)' : 'Beam range (' + measureBeamWidth + ' wide — Click to set thickness)') + '">' + SVG.measureBeam + '<span>Beam</span></button>' +
      '                  <button id="tool-measure-cone" type="button" class="btn sm ghost draw-menu-item" role="menuitem" title="' + (isDm ? 'Cone range (' + measureConeAngle + '° — Click to set angle; Ctrl+Click to share)' : 'Cone range (' + measureConeAngle + '° — Click to set angle)') + '">' + SVG.measureCone + '<span>Cone</span></button>' +
      '                  <button id="tool-measure-circle" type="button" class="btn sm ghost draw-menu-item" role="menuitem" title="' + (isDm ? 'Circular range (Click center, move, click to stop; Ctrl+Click to share)' : 'Circular range (Click center, move, click to stop)') + '">' + SVG.measureCircle + '<span>Circle</span></button>' +
      '                  <button id="tool-measure-line" type="button" class="btn sm ghost draw-menu-item" role="menuitem" title="' + (isDm ? 'Linear distance (Click origin, move, click to stop; Ctrl+Click to share)' : 'Linear distance (Click origin, move, click to stop)') + '">' + SVG.measureLine + '<span>Line</span></button>' +
      '                </div>' +
      '              </div>' +
      '              <div id="draw-menu-wrap" class="draw-menu-wrap">' +
      '                <button id="tool-draw-menu" type="button" class="btn sm ghost" aria-haspopup="menu" aria-expanded="false" title="Drawing tools">' +
      '                  <span id="tool-draw-icon" style="display:inline-flex;align-items:center">' + SVG.pencil + '</span>' +
      '                  <span>Draw</span>' +
      '                  <span class="draw-menu-caret">' + SVG.chevronUp + '</span>' +
      '                </button>' +
      '                <div id="draw-menu-popover" class="draw-menu-popover hidden" role="menu" aria-label="Drawing tools">' +
      '                  <button id="tool-rect" type="button" class="btn sm ghost draw-menu-item" role="menuitem" title="Draw rectangle">' + SVG.rect + '<span>Rectangle</span></button>' +
      '                  <button id="tool-circle" type="button" class="btn sm ghost draw-menu-item" role="menuitem" title="Draw circle">' + SVG.circle + '<span>Circle</span></button>' +
      '                  <button id="tool-line" type="button" class="btn sm ghost draw-menu-item" role="menuitem" title="Draw line">' + SVG.line + '<span>Line</span></button>' +
      '                  <div class="draw-menu-sep"></div>' +
      '                  <button id="tool-clear-shapes" type="button" class="btn sm ghost draw-menu-item danger-item" role="menuitem" title="' + (isDm ? 'Clear all drawings on map' : 'Clear your drawings') + '">' + SVG.trash + '<span>Clear</span></button>' +
      '                </div>' +
      '              </div>' +
      (isDm
        ? '              <span class="tool-sep"></span>' +
          '              <div id="design-menu-wrap" class="draw-menu-wrap">' +
          '                <button id="tool-design-menu" type="button" class="btn sm ghost" aria-haspopup="menu" aria-expanded="false" title="Fog &amp; Obstacle design tools">' +
          '                  <span id="tool-design-icon" style="display:inline-flex;align-items:center">' + SVG.design + '</span>' +
          '                  <span>Design</span>' +
          '                  <span class="draw-menu-caret">' + SVG.chevronUp + '</span>' +
          '                </button>' +
          '                <div id="design-menu-popover" class="draw-menu-popover design-menu-popover hidden" role="menu" aria-label="Design tools">' +
          '                  <div class="design-popover-row">' +
          '                    <button id="tool-light" type="button" class="btn sm ghost design-mode-btn" role="menuitem" title="Light mode (Click open map to place a Light point, drag existing lights to move, right-click to toggle or edit)">' + SVG.light + '<span>Light</span></button>' +
          '                    <span class="muted-note" style="padding:0 4px">Click to place · Drag to move</span>' +
          '                  </div>' +
          '                  <div class="design-popover-sep"></div>' +
          '                  <div class="design-popover-row">' +
          '                    <button id="tool-obstacle" type="button" class="btn sm ghost design-mode-btn" role="menuitem" title="Obstacle mode (Click obstacle to toggle, click open map or Ctrl+Click to draw; click start vertex to close or double-click/Enter for open polyline)">' + SVG.obstacle + '<span>Obstacle</span></button>' +
          '                    <button id="obstacle-highlight-toggle" type="button" class="btn sm ' + (obstacleHighlight ? 'active-chip' : 'ghost') + '" aria-pressed="' + (obstacleHighlight ? 'true' : 'false') + '" role="menuitem" title="' + (obstacleHighlight ? 'Highlight Obstacles &amp; Lights for DM: ON' : 'Highlight Obstacles &amp; Lights for DM: OFF') + '">' + SVG.highlight + '<span>Highlight for DM</span></button>' +
          '                  </div>' +
          '                  <div class="design-popover-sep"></div>' +
          '                  <div class="design-popover-row">' +
          '                    <button id="tool-fog" type="button" class="btn sm ghost design-mode-btn" role="menuitem" title="Fog mode (Click fog to toggle, click open map or Ctrl+Click to draw closed polygon)">' + SVG.fog + '<span>Fog</span></button>' +
          '                    <div class="fog-opacity-wrap" title="DM preview opacity for active fog and non-visible areas behind obstacles (players always see 100%)">' +
          '                      <input id="fog-opacity-slider" class="fog-opacity-slider" type="range" min="0" max="100" step="5" value="' + dmFogOpacityPct + '" aria-label="DM fog opacity">' +
          '                      <span id="fog-opacity-val" class="fog-opacity-val font-mono">' + dmFogOpacityPct + '%</span>' +
          '                    </div>' +
          '                    <button id="fog-hide-all" type="button" class="btn sm ghost" role="menuitem" title="Activate all fog items">Hide All</button>' +
          '                    <button id="fog-reveal-all" type="button" class="btn sm ghost" role="menuitem" title="Reveal all fog items">Reveal All</button>' +
          '                  </div>' +
          '                </div>' +
          '              </div>' +
          '              <div id="snap-grid-wrap" class="snap-grid-wrap" title="' + (fogGridSnap ? 'Snap to grid: ON (snaps Fog, Obstacles, Lights &amp; Items to the grid)' : 'Snap to grid: OFF (free off-grid Fog, Obstacles, Lights &amp; Items)') + '">' +
          '                <label id="snap-grid-label" for="fog-snap-toggle" class="snap-grid-label"># Snap to grid</label>' +
          '                <button id="fog-snap-toggle" type="button" class="btn sm ghost snap-onoff-btn" aria-pressed="' + (fogGridSnap ? 'true' : 'false') + '" data-state="' + (fogGridSnap ? 'on' : 'off') + '" title="' + (fogGridSnap ? 'Snap to grid: ON' : 'Snap to grid: OFF') + '">' + (fogGridSnap ? 'ON' : 'OFF') + '</button>' +
          '              </div>' +
          '              <span class="tool-sep"></span>' +
          '              <div id="visibility-menu-wrap" class="draw-menu-wrap">' +
          '                <button id="tool-visibility-menu" type="button" class="btn sm ghost" aria-haspopup="menu" aria-expanded="false" title="DM visibility preview mode: View All Map">' +
          '                  <span style="display:inline-flex;align-items:center">' + SVG.eye + '</span>' +
          '                  <span id="tool-visibility-label">Visibility</span>' +
          '                  <span class="draw-menu-caret">' + SVG.chevronUp + '</span>' +
          '                </button>' +
          '                <div id="visibility-menu-popover" class="draw-menu-popover visibility-menu-popover hidden" role="menu" aria-label="DM Visibility Mode">' +
          '                  <button type="button" class="btn sm ghost draw-menu-item vis-mode-item js-vis-mode is-active" data-vis="all_map" role="menuitemradio" aria-checked="true">' +
          '                    <span class="vis-mode-check">' + SVG.check + '</span><span>View All Map</span>' +
          '                  </button>' +
          '                  <button type="button" class="btn sm ghost draw-menu-item vis-mode-item js-vis-mode" data-vis="player" role="menuitemradio" aria-checked="false">' +
          '                    <span class="vis-mode-check">' + SVG.check + '</span><span>View as Player</span>' +
          '                  </button>' +
          '                  <button type="button" class="btn sm ghost draw-menu-item vis-mode-item js-vis-mode" data-vis="enemies" role="menuitemradio" aria-checked="false">' +
          '                    <span class="vis-mode-check">' + SVG.check + '</span><span>View as Enemies</span>' +
          '                  </button>' +
          '                  <button type="button" class="btn sm ghost draw-menu-item vis-mode-item js-vis-mode" data-vis="all_tokens" role="menuitemradio" aria-checked="false">' +
          '                    <span class="vis-mode-check">' + SVG.check + '</span><span>View as All Tokens</span>' +
          '                  </button>' +
          '                </div>' +
          '              </div>'
        : '              <span class="tool-sep"></span>' +
          '              <div class="player-ambience-group">' +
          '                <button id="player-ambience-mute" type="button" class="btn sm ghost compact-icon player-amb-btn" aria-label="Mute ambient sound" aria-pressed="false" title="No ambient sound playing" disabled>' +
          '                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>' +
          '                </button>' +
          '                <input id="player-ambience-vol" class="player-amb-vol-slider" type="range" min="0" max="100" step="1" value="100" aria-label="Master ambience volume" title="Master ambience volume">' +
          '              </div>') +
      '              <span class="tool-sep"></span>' +
      '              <button id="zoom-out" type="button" class="btn sm ghost compact-icon" aria-label="Zoom out">-</button>' +
      '              <span id="zoom-readout" class="zoom-readout font-mono">100%</span>' +
      '              <button id="zoom-in" type="button" class="btn sm ghost compact-icon" aria-label="Zoom in">+</button>' +
      '              <button id="zoom-fit" type="button" class="btn sm ghost" title="Fit board to view">Fit</button>' +
      '              <span class="tool-sep"></span>' +
      '              <button id="tool-fullscreen" type="button" class="btn sm ghost compact-icon fullscreen-toggle-btn" aria-label="Toggle Fullscreen" title="Toggle Fullscreen" aria-pressed="false"><span class="fullscreen-toggle-icon">' + SVG.maximize + '</span></button>' +
      '            </div>' +
      '          </div>' +
      '        </div>' +
      '      </div>' +
      '      <div id="mob-turn-pill" class="mobile-turn hidden">' +
      (isDm
        ? '        <span class="turn-round-wrap"><span id="mob-round-prefix" class="font-mono muted-note">T</span><input id="mob-round-input" class="turn-round-input font-mono" type="number" min="1" max="9999" step="1" value="1" aria-label="Turn number" title="Edit turn number"></span>' +
          '        <button id="mob-turn" type="button" class="turn-name turn-name-btn" style="max-width:110px" title="Center map on active token">Ready</button>'
        : '        <span id="mob-round" class="font-mono muted-note">T1</span>' +
          '        <span id="mob-turn" class="turn-name" style="max-width:110px">Ready</span>') +
      '        <button id="mob-next" type="button" class="btn surface sm hidden">Next</button>' +
      '      </div>' +
      '      <div id="room-toast" class="toast hidden"></div>' +
      '      <div id="player-turn-balloon" class="player-turn-balloon" aria-live="polite"></div>' +
      '      <div id="obstacle-block-warning" class="obstacle-block-warning" role="alert" aria-live="assertive"></div>' +
      '    </main>' +
      '    <aside id="sidebar" class="sidebar">' +
      '      <div class="dice-tray-head handouts-drawer-head">' +
      '        <button id="btn-close-sidebar" type="button" class="btn ghost icon sm" style="width:22px;height:22px;padding:0;flex-shrink:0" title="Hide Dice &amp; Chat" aria-label="Hide Dice &amp; Chat">' + SVG.x + '</button>' +
      '        <div class="dice-tray-head-title-row handouts-head-title-row">' +
      '          <span class="font-display handouts-head-title dice-tray-head-title">Dice &amp; Chat</span>' +
      '        </div>' +
      '        <div class="row" style="gap:5px;flex-shrink:0">' +
      '          <div class="seg-toggle is-compact" role="group" aria-label="Dice animation mode">' +
      '            <button id="anim-3d" type="button" class="' + (diceAnimMode === '3d' ? 'active' : '') + '" title="3D dice animation">3D</button>' +
      '            <button id="anim-off" type="button" class="' + (diceAnimMode === 'off' ? 'active' : '') + '" title="Disable dice animation">Off</button>' +
      '          </div>' +
      '          <div class="seg-toggle is-compact" role="group" aria-label="Roll and chat visibility">' +
      '            <button id="vis-public" type="button" class="active" title="Visible to everyone (rolls &amp; chat)">All</button>' +
      '            <button id="vis-secret" type="button" title="' + (isDm ? 'DM only (private rolls &amp; notes)' : 'Whisper DM (rolls &amp; chat)') + '">DM</button>' +
      '          </div>' +
      '        </div>' +
      '      </div>' +
      '      <div class="dice-tray">' +
      '        <div id="dice-grid" class="dice-grid"></div>' +
      '        <div class="row">' +
      '          <input id="dice-label" class="input sm flex-1" type="text" maxlength="48" placeholder="Roll label (e.g. Stealth)">' +
      '          <button id="dice-reset" type="button" class="btn sm" title="Clear dice">Clear</button>' +
      '          <button id="dice-roll" type="button" class="btn primary sm">Roll</button>' +
      '        </div>' +
      '      </div>' +
      '      <div id="chat-feed" class="chat-feed"></div>' +
      '      <div id="chat-private-bar" class="chat-private-bar hidden"></div>' +
      '      <form id="chat-form" class="chat-composer">' +
      '        <input id="chat-input" class="input flex-1" type="text" maxlength="500" placeholder="Message the table...">' +
      '        <button type="submit" class="btn primary icon" aria-label="Send message">' + SVG.send + '</button>' +
      '      </form>' +
      '    </aside>' +
      (isDm
      ? '    <div id="order-drawer" class="order-drawer hidden"></div>' +
        '    <div id="dm-drawer" class="dm-drawer hidden"></div>' +
        '    <div id="ambience-drawer" class="ambience-drawer hidden"></div>' +
        '    <div id="dm-left-tab-rail" class="dm-left-tab-rail" role="tablist" aria-label="Left side drawers">' +
        buildVerticalTrapezoidTab('dm-tab-tools', 'Map Tools', 'Toggle Map Tools drawer', 156) +
        buildVerticalTrapezoidTab('dm-tab-init', 'Initiative', 'Toggle Initiative drawer', 176) +
        buildVerticalTrapezoidTab(
          'dm-tab-ambience',
          'Sounds',
          'Toggle Sounds drawer',
          160,
          '<span class="edge-tab-amb-syms" aria-hidden="true">' +
          '  <span id="dm-tab-amb-sym-0" class="edge-tab-amb-sym">&#9834;</span>' +
          '  <span id="dm-tab-amb-sym-1" class="edge-tab-amb-sym">&#9834;</span>' +
          '  <span id="dm-tab-amb-sym-2" class="edge-tab-amb-sym">&#9834;</span>' +
          '  <span id="dm-tab-amb-tab-sym-0" class="edge-tab-amb-sym">&#9834;</span>' +
          '  <span id="dm-tab-amb-tab-sym-1" class="edge-tab-amb-sym">&#9834;</span>' +
          '  <span id="dm-tab-amb-tab-sym-2" class="edge-tab-amb-sym">&#9834;</span>' +
          '</span>'
        ) +
        '    </div>'
      : '') +
      '    <div id="handouts-drawer" class="handouts-drawer hidden' + (isDm ? '' : ' is-player-mode') + '"></div>' +
      '    <div id="right-tab-rail" class="right-tab-rail" role="tablist" aria-label="Right side drawers">' +
      buildVerticalTrapezoidTab('right-tab-chat', 'Dice & Chat', 'Toggle Dice & Chat drawer', 180, '', 'right') +
      buildVerticalTrapezoidTab(
        'right-tab-handouts',
        'Handout',
        'Toggle Handout drawer',
        156,
        '',
        'right'
      ) +
      '    </div>' +
      '    <div id="ctx-root"></div>' +
      '  </div>' +
      '  <div id="init-modal-root"></div>' +
      '  <div id="save-map-modal-root"></div>' +
      '</div>';

    bindThemeButtons(root);

    var activeCtxPopup = null;
    function closeActiveCtxPopup(skipDomClear) {
      var cur = activeCtxPopup;
      if (!cur) return false;
      activeCtxPopup = null;
      if (typeof cur.cleanup === 'function') cur.cleanup();
      if (!skipDomClear) {
        var el = document.getElementById('ctx-root');
        if (el) el.innerHTML = '';
      }
      return true;
    }
    function setActiveCtxPopup(popupObj) {
      closeActiveCtxPopup(true);
      activeCtxPopup = popupObj || null;
    }
    function onDocKeyCloseActiveCtxPopup(ev) {
      if (ev.key !== 'Escape') return;
      if (!activeCtxPopup) return;
      if (lightboxCtrl && typeof lightboxCtrl.isOpen === 'function' && lightboxCtrl.isOpen()) return;
      if (activePlayerMenuEl) return;
      if (document.querySelector('.init-modal-backdrop:not(.fading-out)')) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof activeCtxPopup.close === 'function') {
        activeCtxPopup.close();
      } else {
        closeActiveCtxPopup(false);
      }
    }
    window.addEventListener('keydown', onDocKeyCloseActiveCtxPopup, true);

    function showToast(text, isErr) {
      var t = document.getElementById('room-toast');
      if (!t) return;
      t.textContent = text;
      t.className = 'toast' + (isErr ? ' error' : '');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 3500);
    }

    function showObstacleBlockedWarning() {
      var el = document.getElementById('obstacle-block-warning');
      if (!el) return;
      clearTimeout(obstacleWarnTimer);
      el.textContent = 'Token can not land on an obstacle';
      el.classList.add('is-visible');
      obstacleWarnTimer = setTimeout(function () {
        el.classList.remove('is-visible');
      }, 10000);
    }

    function showPlayerTurnBalloon(tok, roundNum) {
      if (!tok) return;
      var balloon = document.getElementById('player-turn-balloon');
      if (!balloon) return;
      clearTimeout(playerTurnBalloonTimer);
      var roundWord = getRoundWord();
      var rNum = roundNum != null ? roundNum : (state.room && state.room.roundNumber) || 1;
      var tokName = tok.name || 'Unknown';
      var tokColor = tok.color || (tok.tokenType === 'enemy' ? '#ef4444' : '#3b82f6');
      var numTokens = (state.tokens && state.tokens.length) ? state.tokens.length : 0;
      var turnNum = 1;
      if (numTokens) {
        var foundIdx = -1;
        for (var ti = 0; ti < state.tokens.length; ti++) {
          if (state.tokens[ti] && (state.tokens[ti].id === tok.id || state.tokens[ti] === tok)) {
            foundIdx = ti;
            break;
          }
        }
        if (foundIdx !== -1) {
          turnNum = foundIdx + 1;
        } else {
          var rawIdx = (state.room && typeof state.room.activeTurnIndex === 'number') ? state.room.activeTurnIndex : 0;
          turnNum = (((rawIdx % numTokens) + numTokens) % numTokens) + 1;
        }
      } else if (state.room && typeof state.room.activeTurnIndex === 'number') {
        turnNum = state.room.activeTurnIndex + 1;
      }
      var badgeText = (roundWord === 'Round')
        ? (roundWord + ' ' + rNum + ' · Turn ' + turnNum)
        : ('Turn ' + turnNum);

      balloon.innerHTML =
        '<div class="turn-balloon-content">' +
        '  <span class="turn-balloon-badge font-mono">' + C.escapeHtml(badgeText) + '</span>' +
        '  <span class="turn-balloon-dot" style="background:' + C.escapeHtml(tokColor) + '"></span>' +
        '  <span class="turn-balloon-name">Turn ' + C.escapeHtml(String(turnNum)) + ': ' + C.escapeHtml(tokName) + '</span>' +
        '</div>';
      balloon.classList.add('is-visible');
      playerTurnBalloonTimer = setTimeout(function () {
        balloon.classList.remove('is-visible');
      }, 5000);
    }

    function sendMsg(msg) {
      if (!isDm && !transport.isConnected()) {
        showToast('Reconnecting to DM host...', true);
        return;
      }
      transport.send(msg);
    }

    function getActiveToken() {
      if (!state.tokens.length) return null;
      return state.tokens[state.room.activeTurnIndex % state.tokens.length] || null;
    }

    function isHiddenEnemyForPlayer(token) {
      if (isDm || !token || token.tokenType !== 'enemy') return false;
      var conds = C.normalizeConditions ? C.normalizeConditions(token.conditions) : [];
      return conds.indexOf('invisible') !== -1;
    }

    function getSelectedToken() {
      if (!selectedTokenId) return null;
      var found = state.tokens.find(function (t) { return t.id === selectedTokenId; }) || null;
      if (found && isHiddenEnemyForPlayer(found)) return null;
      return found;
    }

    function getDefaultMapFilename() {
      var slug = (state.room.name || 'battlemap').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'battlemap';
      return slug + '.map';
    }

    function normalizeTxtFilename(name) {
      var base = typeof name === 'string' ? name.trim() : '';
      base = base.replace(/[\\/:*?"<>|]+/g, '_').replace(/^\.+/, '').trim();
      if (!base) return getDefaultMapFilename();
      if (!/\.map$/i.test(base)) base = base.replace(/\.txt$/i, '') + '.map';
      return base;
    }

    function exportTxtFile(customFilename) {
      var ambExport = ambienceCtrl ? ambienceCtrl.getSnapshot().state : state.ambience;
      var txt = M.serializeMapConfigText(state.room, state.tokens, state.items || [], state.fogItems || [], ambExport, state.obstacles || [], state.lights || []);
      var blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var filename = typeof customFilename === 'string' && customFilename.trim()
        ? normalizeTxtFilename(customFilename)
        : getDefaultMapFilename();
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function confirmSaveBeforeAction(messageText, skipLabel, onProceed) {
      if (!isDm) {
        onProceed();
        return;
      }
      var modalRoot = document.getElementById('save-map-modal-root');
      if (!modalRoot) {
        onProceed();
        return;
      }
      var defaultName = getDefaultMapFilename();
      var tokCount = (state.tokens || []).length;
      var itemCount = (state.items || []).length;
      var fogCount = (state.fogItems || []).length;

      function closeSaveModal() {
        window.removeEventListener('keydown', onSaveKey);
        modalRoot.innerHTML = '';
      }
      function onSaveKey(ev) {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          closeSaveModal();
        }
      }
      window.addEventListener('keydown', onSaveKey);

      modalRoot.innerHTML =
        '<div id="sm-bg" class="init-modal-backdrop">' +
        '  <div class="init-modal" role="dialog" aria-modal="true" aria-label="Save map initialization file">' +
        '    <div class="init-modal-head">' +
        '      <div>' +
        '        <div style="font-size:14px;font-weight:700;color:var(--color-accent)">Save Map (.map)</div>' +
        '        <div class="muted-note" style="font-size:11px">' + C.escapeHtml(state.room.name || 'Battlemap') + ' · ' + state.room.gridCols + '×' + state.room.gridRows + ' · ' + tokCount + ' token' + (tokCount === 1 ? '' : 's') + ' · ' + itemCount + ' item' + (itemCount === 1 ? '' : 's') + ' · ' + fogCount + ' fog</div>' +
        '      </div>' +
        '      <button id="sm-close" type="button" class="btn ghost icon sm" title="Cancel" aria-label="Cancel">' + SVG.x + '</button>' +
        '    </div>' +
        '    <form id="sm-form" class="init-modal-body">' +
        '      <div class="muted-note" style="font-size:12px">' + C.escapeHtml(messageText) + '</div>' +
        '      <div>' +
        '        <label class="field-label muted" for="sm-filename">File Name</label>' +
        '        <input id="sm-filename" class="input sm mono" type="text" maxlength="80" value="' + C.escapeHtml(defaultName) + '">' +
        '      </div>' +
        '      <div class="row-between" style="gap:8px;padding-top:4px;flex-wrap:wrap">' +
        '        <button id="sm-cancel" type="button" class="btn sm surface">Cancel</button>' +
        '        <div class="row" style="gap:6px">' +
        '          <button id="sm-skip" type="button" class="btn sm surface">' + C.escapeHtml(skipLabel || "Don't Save") + '</button>' +
        '          <button id="sm-save" type="submit" class="btn sm primary">' + SVG.download + '<span>Save .map</span></button>' +
        '        </div>' +
        '      </div>' +
        '    </form>' +
        '  </div>' +
        '</div>';

      document.getElementById('sm-bg').addEventListener('click', function (ev) {
        if (ev.target.id === 'sm-bg') closeSaveModal();
      });
      document.getElementById('sm-close').addEventListener('click', closeSaveModal);
      document.getElementById('sm-cancel').addEventListener('click', closeSaveModal);
      document.getElementById('sm-skip').addEventListener('click', function () {
        closeSaveModal();
        onProceed();
      });
      document.getElementById('sm-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var fname = document.getElementById('sm-filename').value;
        closeSaveModal();
        exportTxtFile(fname);
        onProceed();
      });

      var fnInp = document.getElementById('sm-filename');
      if (fnInp) {
        fnInp.focus();
        fnInp.select();
      }
    }

    function jumpToMapTextWithSavePrompt(payload, afterProceed) {
      confirmSaveBeforeAction(
        'Save the current map setup as a .map file before jumping to the new map initialization file?',
        'Jump Without Saving',
        function () {
          if (typeof afterProceed === 'function') afterProceed();
          sendMsg(payload);
        }
      );
    }

    async function handleDroppedMapFiles(fileList) {
      if (!isDm) return;
      try {
        var bundled = await M.bundleTxtWithLocalFiles(fileList);
        jumpToMapTextWithSavePrompt(
          { type: 'board:loadText', configText: bundled.configText },
          function () {
            var draftEl = document.getElementById('tf-draft');
            if (draftEl) draftEl.value = bundled.configText;
            if (bundled.missingNames.length) {
              showToast('Missing image(s): ' + bundled.missingNames.slice(0, 4).join(', '), true);
            } else if (bundled.replacedCount > 0) {
              showToast('Loaded ' + bundled.txtName + ' with ' + bundled.replacedCount + ' local image(s)');
            } else {
              showToast('Loaded ' + bundled.txtName);
            }
          }
        );
      } catch (err) {
        showToast((err && err.message) || 'Could not load map file.', true);
      }
    }

    function getLocalColor() {
      var me = (state.players || []).find(function (p) { return p.id === auth.playerId; });
      return (me && me.color) || (isDm ? '#f59e0b' : '#3b82f6');
    }

    function getOpenTrayRects() {
      var rects = [];
      var ordDrawer = document.getElementById('order-drawer');
      if (ordDrawer && !ordDrawer.classList.contains('hidden')) {
        var odr = ordDrawer.getBoundingClientRect();
        if (odr.width > 0 && odr.height > 0) rects.push(odr);
      }
      var drawer = document.getElementById('dm-drawer');
      if (drawer && !drawer.classList.contains('hidden')) {
        var dr = drawer.getBoundingClientRect();
        if (dr.width > 0 && dr.height > 0) rects.push(dr);
      }
      var ambDrawer = document.getElementById('ambience-drawer');
      if (ambDrawer && !ambDrawer.classList.contains('hidden')) {
        var ar = ambDrawer.getBoundingClientRect();
        if (ar.width > 0 && ar.height > 0) rects.push(ar);
      }
      var hoDrawer = document.getElementById('handouts-drawer');
      if (hoDrawer && !hoDrawer.classList.contains('hidden')) {
        var hr = hoDrawer.getBoundingClientRect();
        if (hr.width > 0 && hr.height > 0) rects.push(hr);
      }
      var sb = document.getElementById('sidebar');
      if (sb && !sb.classList.contains('sidebar-collapsed')) {
        var dsr = sb.getBoundingClientRect();
        if (dsr.width > 0 && dsr.height > 0) rects.push(dsr);
      }
      return rects;
    }

    var diceOverlay3D = DICE_3D && DICE_3D.createDiceOverlay3D
      ? DICE_3D.createDiceOverlay3D({
          canvas: document.getElementById('dice-overlay-canvas'),
          container: document.getElementById('board-stage'),
          getObstacles: getOpenTrayRects,
          onImpact: function (evt) {
            if (!muted && S && typeof S.playDiceImpact === 'function') {
              S.playDiceImpact(evt);
            }
          },
        })
      : null;

    var board = BOARD.createBoardCanvas({
      canvas: document.getElementById('board-canvas'),
      container: document.getElementById('board-stage'),
      bgWarningEl: document.getElementById('bg-warning'),
      zoomEl: document.getElementById('zoom-readout'),
      room: state.room,
      tokens: state.tokens,
      items: state.items || [],
      fogItems: state.fogItems || [],
      obstacles: state.obstacles || [],
      lights: state.lights || [],
      fogGridSnap: fogGridSnap,
      obstacleHighlight: obstacleHighlight,
      dmVisibilityMode: dmVisibilityMode,
      dmFogOpacity: dmFogOpacityPct / 100,
      showTokenNames: showTokenNames,
      players: state.players,
      shapes: state.shapes || [],
      localColor: getLocalColor(),
      playerId: auth.playerId,
      role: auth.role,
      onSelectToken: function (tid) {
        selectedTokenId = tid;
        board.update({ selectedTokenId: selectedTokenId });
        if (dmPanelOpen && dmPanelTab === 'tokens') renderDmDrawer();
      },
      onMoveToken: function (tid, gx, gy) {
        state.tokens = state.tokens.map(function (t) {
          return t.id === tid ? Object.assign({}, t, { gridX: gx, gridY: gy }) : t;
        });
        if (!muted) S.playTokenMove();
        board.update({ tokens: state.tokens });
        sendMsg({ type: 'token:move', tokenId: tid, gridX: gx, gridY: gy });
      },
      onMoveItem: isDm
        ? function (iid, gx, gy) {
            state.items = (state.items || []).map(function (it) {
              return it.id === iid ? Object.assign({}, it, { gridX: gx, gridY: gy }) : it;
            });
            if (!muted) S.playTokenMove();
            board.update({ items: state.items });
            sendMsg({ type: 'item:update', itemId: iid, patch: { gridX: gx, gridY: gy } });
          }
        : null,
      onRotateItem: isDm
        ? function (iid, rotation) {
            var rot = M.normalizeRotation ? M.normalizeRotation(rotation) : 0;
            state.items = (state.items || []).map(function (it) {
              return it.id === iid ? Object.assign({}, it, { rotation: rot }) : it;
            });
            if (!muted) S.playTokenMove();
            board.update({ items: state.items });
            sendMsg({ type: 'item:update', itemId: iid, patch: { rotation: rot } });
            showToast('Rotated item to ' + rot + '°.');
          }
        : null,
      onToggleFog: isDm
        ? function (fogId) {
            var target = (state.fogItems || []).find(function (f) { return f.id === fogId; });
            if (!target) return;
            var nextActive = !target.active;
            sendMsg({ type: 'fog:toggle', fogId: fogId, active: nextActive });
            showToast('Fog "' + target.name + '" ' + (nextActive ? 'hidden from players.' : 'revealed.'));
          }
        : null,
      onCreateFogPolygon: isDm
        ? function (polygon, clientX, clientY) {
            openFogCreateModal(polygon, clientX, clientY);
          }
        : null,
      onAppendFogPolygon: isDm
        ? function (fogId, polygon) {
            var target = (state.fogItems || []).find(function (f) { return f.id === fogId; });
            if (!target) return;
            var curPolys = M.normalizeFogPolygons
              ? M.normalizeFogPolygons(target.polygons, target.rects, state.room.gridCols, state.room.gridRows)
              : (target.polygons || []);
            var nextPolys = curPolys.concat([polygon]);
            sendMsg({ type: 'fog:update', fogId: fogId, patch: { polygons: nextPolys } });
            board.update({ selectedFogId: null });
            showToast('Added ' + polygon.length + '-point polygon to "' + target.name + '".');
          }
        : null,
      onToggleObstacle: isDm
        ? function (obstacleId) {
            var target = (state.obstacles || []).find(function (o) { return o.id === obstacleId; });
            if (!target) return;
            var nextActive = target.active === false;
            sendMsg({ type: 'obstacle:toggle', obstacleId: obstacleId, active: nextActive });
            showToast('Obstacle "' + target.name + '" ' + (nextActive ? 'activated.' : 'deactivated.'));
          }
        : null,
      onCreateObstacle: isDm
        ? function (draft, clientX, clientY) {
            openObstacleCreateModal(draft, clientX, clientY);
          }
        : null,
      onCreateLightPoint: isDm
        ? function (gx, gy, clientX, clientY) {
            openLightCreateModal(gx, gy, clientX, clientY);
          }
        : null,
      onMoveLight: isDm
        ? function (lightId, gx, gy) {
            sendMsg({ type: 'light:update', lightId: lightId, patch: { x: gx, y: gy } });
          }
        : null,
      onBlockedByObstacle: function () {
        showObstacleBlockedWarning();
      },
      onPingMap: function (col, row, opts) {
        var focusPlayers = Boolean(isDm && opts && opts.focusPlayers);
        sendMsg({ type: 'map:ping', col: col, row: row, focusPlayers: focusPlayers });
        if (focusPlayers) {
          showToast('Centered all players on ping.');
        }
      },
      onAddShape: function (s) {
        sendMsg({ type: 'shape:add', kind: s.kind, x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 });
      },
      onMeasureUpdate: isDm
        ? function (m) {
            sendMsg({
              type: 'measure:update',
              kind: m.kind,
              x1: m.x1,
              y1: m.y1,
              x2: m.x2,
              y2: m.y2,
              offsetCells: m.offsetCells || 0,
              coneAngle: m.coneAngle || 0,
              beamWidthCells: m.beamWidthCells || 0,
            });
          }
        : null,
      onMeasureClear: isDm
        ? function () {
            sendMsg({ type: 'measure:clear' });
          }
        : null,
      onDropNewToken: isDm
        ? function (payload, gx, gy) {
            if (!muted) S.playTokenMove();
            sendMsg({ type: 'token:create', token: Object.assign({}, payload, { gridX: gx, gridY: gy }) });
          }
        : null,
      onDropMapFiles: isDm ? handleDroppedMapFiles : null,
      onDropLightboxFiles: isDm ? handleDroppedLightboxFiles : null,
      onDropLightboxUrls: isDm ? handleDroppedLightboxUrls : null,
      onDropImageFiles: isDm ? enqueueDroppedImages : null,
      onDropImageUrls: isDm ? enqueueDroppedImageUrls : null,
      onDmContextMenu: isDm ? openDmContextMenu : null,
      getObstacles: getOpenTrayRects,
      getIsFullscreen: function () { return isFullscreen; },
      onViewportReport: !isDm
        ? function (vp) {
            sendMsg(Object.assign({ type: 'viewport:report' }, vp));
          }
        : null,
      onControlPlayerViewport: isDm
        ? function (ctrl) {
            sendMsg(Object.assign({ type: 'viewport:control' }, ctrl));
          }
        : null,
    });

    var lightboxMediaCache = new Map();
    var localBlobMetaByUrl = new Map();
    var pendingMediaOpenId = null;

    function rememberClientLightboxMedia(entry) {
      if (!entry || !entry.id || !entry.url) return;
      lightboxMediaCache.set(entry.id, {
        id: entry.id,
        title: entry.title || 'file',
        mediaType: entry.mediaType === 'pdf' ? 'pdf' : 'image',
        url: entry.url,
      });
      if (lightboxMediaCache.size > 20) {
        var oldestKey = lightboxMediaCache.keys().next().value;
        lightboxMediaCache.delete(oldestKey);
      }
    }

    var lightboxCtrl = (global.VTT_LIGHTBOX && typeof global.VTT_LIGHTBOX.createLightboxController === 'function')
      ? global.VTT_LIGHTBOX.createLightboxController({
          onControlChange: function (ctrl) {
            if (!isDm) return;
            sendMsg(Object.assign({ type: 'lightbox:control' }, ctrl));
          },
          onDmClose: function (closingId) {
            if (!isDm) return;
            sendMsg({ type: 'lightbox:close', id: closingId || null });
          },
        })
      : null;

    function detectClientMediaKind(url, hintType, title) {
      var LB = global.VTT_LIGHTBOX;
      if (LB && typeof LB.detectMediaKind === 'function') {
        return LB.detectMediaKind(url, hintType, title);
      }
      var clean = String(url || '').split('#')[0].split('?')[0].toLowerCase();
      var t = String(title || '').toLowerCase();
      if (/^data:application\/pdf/i.test(url) || /\.pdf$/.test(clean) || /\.pdf$/.test(t) || hintType === 'pdf') return 'pdf';
      if (/^data:image\//i.test(url) || /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/.test(clean) || /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/.test(t) || hintType === 'image') return 'image';
      return '';
    }

    function readFileAsDataUrl(file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () { resolve(String(reader.result || '')); };
        reader.onerror = function () { reject(new Error('Could not read file.')); };
        reader.readAsDataURL(file);
      });
    }

    async function readImageFileForLightbox(file) {
      var rawUrl = await readFileAsDataUrl(file);
      // Keep smaller images untouched; gently compress very large images for reliable P2P broadcast.
      if (rawUrl.length <= 2800000) return rawUrl;
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
          try {
            var maxDim = 1920;
            var w = img.naturalWidth || img.width;
            var h = img.naturalHeight || img.height;
            if (w > maxDim || h > maxDim) {
              var scale = maxDim / Math.max(w, h);
              w = Math.max(1, Math.round(w * scale));
              h = Math.max(1, Math.round(h * scale));
            }
            var cv = document.createElement('canvas');
            cv.width = w;
            cv.height = h;
            var ctx = cv.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            resolve(cv.toDataURL('image/jpeg', 0.86));
          } catch (e) {
            resolve(rawUrl);
          }
        };
        img.onerror = function () { resolve(rawUrl); };
        img.src = rawUrl;
      });
    }

    function forceOpenLightboxForAll(payload, postToChat) {
      if (!isDm || !payload || !payload.url) return;
      var lbId = payload.id || ('lb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7));
      var mediaType = payload.mediaType === 'pdf' ? 'pdf' : 'image';
      var title = payload.title || (mediaType === 'pdf' ? 'document.pdf' : 'image');
      rememberClientLightboxMedia({ id: lbId, title: title, mediaType: mediaType, url: payload.url });
      if (/^blob:/i.test(payload.url)) {
        var blobEntry = localBlobMetaByUrl.get(payload.url);
        if (blobEntry && blobEntry.file) {
          (async function () {
            try {
              var dataUrl = blobEntry.mediaType === 'pdf'
                ? await readFileAsDataUrl(blobEntry.file)
                : await readImageFileForLightbox(blobEntry.file);
              forceOpenLightboxForAll({
                id: lbId,
                title: title,
                mediaType: mediaType,
                url: dataUrl,
              }, Boolean(postToChat));
            } catch (e) {
              if (lightboxCtrl) {
                lightboxCtrl.open({
                  id: lbId,
                  title: title,
                  mediaType: mediaType,
                  url: payload.url,
                  controlledByDm: false,
                  isController: true,
                });
              }
              showToast('Opened local file preview. Drop file on the battlemap to share with players.');
            }
          })();
          return;
        }
        // Blob URLs only work locally; open for DM directly and warn clearly.
        if (lightboxCtrl) {
          lightboxCtrl.open({
            id: lbId,
            title: title,
            mediaType: mediaType,
            url: payload.url,
            controlledByDm: false,
            isController: true,
          });
        }
        showToast('Opened local file preview. Drop the file on the battlemap or use a web URL to share with all players.');
        return;
      }
      sendMsg({
        type: 'lightbox:open',
        id: lbId,
        title: title,
        mediaType: mediaType,
        url: payload.url,
        postToChat: Boolean(postToChat),
      });
    }

    async function handleDroppedLightboxFiles(info) {
      if (!isDm || !info || !info.files || !info.files.length) return;
      var file = info.files[0];
      var isPdf = String(file.type || '').toLowerCase() === 'application/pdf' || /\.pdf$/i.test(String(file.name || ''));
      try {
        var url = '';
        if (isPdf) {
          if (file.size > 12 * 1024 * 1024) {
            showToast('PDF exceeds the 12 MB limit for P2P sharing.', true);
            return;
          }
          url = await readFileAsDataUrl(file);
        } else {
          if (file.size > 15 * 1024 * 1024) {
            showToast('Image exceeds the 15 MB limit for P2P sharing.', true);
            return;
          }
          url = await readImageFileForLightbox(file);
        }
        forceOpenLightboxForAll({
          title: file.name || (isPdf ? 'document.pdf' : 'image'),
          mediaType: isPdf ? 'pdf' : 'image',
          url: url,
        }, true);
        showToast('Sharing ' + (file.name || (isPdf ? 'PDF' : 'image')) + ' with all players.');
      } catch (err) {
        showToast((err && err.message) || 'Could not load dropped file.', true);
      }
    }

    function handleDroppedLightboxUrls(info) {
      if (!isDm || !info || !info.urls || !info.urls.length) return;
      var url = info.urls[0];
      var kind = detectClientMediaKind(url, '', '');
      if (!kind) return;
      var title = (global.VTT_LIGHTBOX && typeof global.VTT_LIGHTBOX.extractFilenameFromUrl === 'function')
        ? global.VTT_LIGHTBOX.extractFilenameFromUrl(url)
        : (kind === 'pdf' ? 'document.pdf' : 'image');
      forceOpenLightboxForAll({
        title: title,
        mediaType: kind,
        url: url,
      }, true);
      showToast('Sharing ' + title + ' with all players.');
    }

    function openMediaLink(linkEl, forceForAll) {
      if (!linkEl) return false;
      var isImgEl = linkEl.tagName && linkEl.tagName.toUpperCase() === 'IMG';
      var mediaId = linkEl.getAttribute('data-media-id') || '';
      var href = isImgEl ? (linkEl.getAttribute('src') || '') : (linkEl.getAttribute('href') || '');
      var titleAttr = linkEl.getAttribute('data-media-title') || (isImgEl ? (linkEl.getAttribute('alt') || '') : '');
      var labelText = isImgEl ? (linkEl.getAttribute('alt') || '') : (linkEl.textContent || '').trim();
      var title = titleAttr || labelText || (isImgEl ? 'image' : 'file');
      var hintType = linkEl.getAttribute('data-media-kind') || (isImgEl ? 'image' : '');

      var url = href;
      if (mediaId && lightboxMediaCache.has(mediaId)) {
        var cached = lightboxMediaCache.get(mediaId);
        url = cached.url;
        title = cached.title || title;
        hintType = cached.mediaType || hintType;
      } else if (url && localBlobMetaByUrl.has(url)) {
        var blobMeta = localBlobMetaByUrl.get(url);
        title = blobMeta.title || title;
        hintType = blobMeta.mediaType || hintType;
      }

      if ((!url || url === '#') && mediaId) {
        pendingMediaOpenId = { id: mediaId, forceForAll: Boolean(forceForAll && isDm) };
        sendMsg({ type: 'lightbox:requestMedia', id: mediaId });
        return true;
      }

      if (/^file:\/\//i.test(url) || /^[a-zA-Z]:[\\/]/.test(url)) {
        showToast("Browsers block direct 'file://' disk paths for security. Drag & drop the file into the drawer or battlemap to open it.", true);
        return false;
      }

      var kind = detectClientMediaKind(url, hintType, title);
      if (!kind) return false;

      if (forceForAll && isDm) {
        forceOpenLightboxForAll({
          id: mediaId || undefined,
          title: title,
          mediaType: kind,
          url: url,
        }, false);
        return true;
      }

      if (lightboxCtrl) {
        return lightboxCtrl.open({
          id: mediaId || ('local_' + Date.now()),
          title: title,
          mediaType: kind,
          url: url,
          controlledByDm: false,
          isController: true,
        });
      }
      return false;
    }

    function bindMediaLinkInteractions(containerEl) {
      if (!containerEl || containerEl.dataset.vttMediaBound === '1') return;
      containerEl.dataset.vttMediaBound = '1';
      var holdTimer = null;
      var holdEl = null;
      var holdFired = false;
      var startX = 0;
      var startY = 0;
      var lastCtrlOpenAt = 0;

      function getMediaTarget(target) {
        if (!target || !target.closest) return null;
        var a = target.closest('a');
        if (a && containerEl.contains(a)) return a;
        var img = target.closest('img.handout-img');
        if (img && containerEl.contains(img)) return img;
        return null;
      }

      function isMediaTargetElement(el) {
        if (!el) return false;
        var isImgEl = el.tagName && el.tagName.toUpperCase() === 'IMG';
        var mediaId = el.getAttribute('data-media-id') || '';
        var href = isImgEl ? (el.getAttribute('src') || '') : (el.getAttribute('href') || '');
        var title = el.getAttribute('data-media-title') || (isImgEl ? (el.getAttribute('alt') || '') : (el.textContent || '').trim());
        var hint = el.getAttribute('data-media-kind') || (isImgEl ? 'image' : '');
        if (href && localBlobMetaByUrl.has(href)) {
          hint = localBlobMetaByUrl.get(href).mediaType || hint;
        }
        return Boolean(mediaId || detectClientMediaKind(href, hint, title));
      }

      function clearHold() {
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
        if (holdEl) {
          holdEl.classList.remove('is-dm-press-holding');
          holdEl = null;
        }
      }

      containerEl.addEventListener('pointerdown', function (e) {
        if (!isDm || e.button !== 0) return;
        var el = getMediaTarget(e.target);
        if (!el || !isMediaTargetElement(el)) return;

        clearHold();
        if (e.ctrlKey) {
          e.preventDefault();
          return;
        }
        holdFired = false;
        holdEl = el;
        startX = e.clientX;
        startY = e.clientY;
        el.classList.add('is-dm-press-holding');
        holdTimer = setTimeout(function () {
          holdTimer = null;
          holdFired = true;
          if (holdEl) {
            var targetLink = holdEl;
            holdEl.classList.remove('is-dm-press-holding');
            holdEl = null;
            openMediaLink(targetLink, true);
          }
        }, 480);
      });

      containerEl.addEventListener('pointermove', function (e) {
        if (!holdTimer) return;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) {
          clearHold();
        }
      });

      containerEl.addEventListener('pointerup', clearHold);
      containerEl.addEventListener('pointercancel', clearHold);
      containerEl.addEventListener('pointerleave', clearHold);

      containerEl.addEventListener('click', function (e) {
        var el = getMediaTarget(e.target);
        if (!el) return;
        if (holdFired) {
          e.preventDefault();
          e.stopPropagation();
          holdFired = false;
          return;
        }
        if (isMediaTargetElement(el)) {
          e.preventDefault();
          e.stopPropagation();
          var forceAll = Boolean(isDm && e.ctrlKey && e.button === 0);
          if (forceAll) {
            lastCtrlOpenAt = Date.now();
          }
          openMediaLink(el, forceAll);
        }
      });

      containerEl.addEventListener('contextmenu', function (e) {
        if (!isDm || !e.ctrlKey) return;
        var el = getMediaTarget(e.target);
        if (!el || !isMediaTargetElement(el)) return;
        e.preventDefault();
        e.stopPropagation();
        if (Date.now() - lastCtrlOpenAt < 250) return;
        lastCtrlOpenAt = Date.now();
        openMediaLink(el, true);
      });
    }

    function applyHeadingCollapseState(containerEl) {
      if (!containerEl) return;
      var children = Array.prototype.slice.call(containerEl.children || []);
      var stack = [];
      for (var i = 0; i < children.length; i++) {
        var el = children[i];
        var tag = (el.tagName || '').toUpperCase();
        var hMatch = /^H([1-6])$/.exec(tag);
        if (hMatch) {
          var lvl = Number(hMatch[1]);
          while (stack.length && stack[stack.length - 1] >= lvl) {
            stack.pop();
          }
          var hiddenByParent = stack.length > 0;
          el.classList.toggle('is-ho-folded', hiddenByParent);
          el.classList.add('ho-heading-btn');
          var isCollapsed = el.getAttribute('data-ho-collapsed') === 'true';
          el.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
          if (!hiddenByParent && isCollapsed) {
            stack.push(lvl);
          }
        } else {
          el.classList.toggle('is-ho-folded', stack.length > 0);
        }
      }
    }

    function bindCollapsibleHeadings(containerEl, isEditable) {
      if (!containerEl) return;
      if (!isEditable) {
        containerEl.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(function (h) {
          h.setAttribute('role', 'button');
          h.setAttribute('tabindex', '0');
        });
      }
      applyHeadingCollapseState(containerEl);
      if (containerEl.dataset.vttFoldBound === '1') return;
      containerEl.dataset.vttFoldBound = '1';

      function toggleHeading(h) {
        var next = h.getAttribute('data-ho-collapsed') === 'true' ? 'false' : 'true';
        h.setAttribute('data-ho-collapsed', next);
        applyHeadingCollapseState(containerEl);
      }

      containerEl.addEventListener('click', function (e) {
        var h = e.target && e.target.closest ? e.target.closest('h1, h2, h3, h4, h5, h6') : null;
        if (!h || h.parentElement !== containerEl) return;
        // Let clicks on links inside a heading handle the link instead of folding.
        if (e.target.closest && e.target.closest('a')) return;

        if (isEditable) {
          // In DM Visual editor, clicking the chevron gutter or past the heading text toggles collapse;
          // clicking directly on heading text keeps normal editing cursor behavior.
          var rect = h.getBoundingClientRect();
          var inGutter = (e.clientX - rect.left) <= 30;
          var inRightPad = false;
          if (!inGutter && document.createRange) {
            try {
              var range = document.createRange();
              range.selectNodeContents(h);
              var textRects = range.getClientRects();
              if (textRects && textRects.length) {
                var lastRect = textRects[textRects.length - 1];
                if (e.clientX > lastRect.right + 10) inRightPad = true;
              }
            } catch (err) {}
          }
          if (!inGutter && !inRightPad && !e.altKey && !e.ctrlKey && !e.metaKey) return;
          e.preventDefault();
        }
        toggleHeading(h);
      });

      if (!isEditable) {
        containerEl.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          var h = e.target && e.target.closest ? e.target.closest('h1, h2, h3, h4, h5, h6') : null;
          if (!h || h.parentElement !== containerEl) return;
          e.preventDefault();
          toggleHeading(h);
        });
      }
    }

    var boardCanvasEl = document.getElementById('board-canvas');
    if (boardCanvasEl && diceOverlay3D && typeof diceOverlay3D.fadeOutIfReady === 'function') {
      boardCanvasEl.addEventListener('click', function () {
        diceOverlay3D.fadeOutIfReady(5000);
      });
    }

    function syncFogToolbar() {
      if (!isDm) return;
      var hasFog = (state.fogItems || []).length > 0;
      var hideBtn = document.getElementById('fog-hide-all');
      var revBtn = document.getElementById('fog-reveal-all');
      if (hideBtn) hideBtn.disabled = !hasFog;
      if (revBtn) revBtn.disabled = !hasFog;
    }

    function syncHeader() {
      var active = getActiveToken();
      var canNext = isDm || (active && active.ownerPlayerId === auth.playerId);
      document.getElementById('hdr-room-name').textContent = state.room.name;
      document.getElementById('hdr-code-text').textContent = state.room.id;
      var liveEl = document.getElementById('hdr-live');
      liveEl.className = 'live-badge hide-md' + (peerConnected ? '' : ' off');
      document.getElementById('hdr-live-text').textContent = peerConnected ? 'P2P Live' : 'Reconnecting';
      var roundWord = getRoundWord();
      var roundShort = getRoundShort();
      var hdrRound = document.getElementById('hdr-round');
      if (hdrRound) hdrRound.textContent = roundWord + ' ' + state.room.roundNumber;
      var hdrRoundLabel = document.getElementById('hdr-round-label');
      if (hdrRoundLabel) hdrRoundLabel.textContent = roundWord;
      var hdrRoundInp = document.getElementById('hdr-round-input');
      if (hdrRoundInp) {
        if (document.activeElement !== hdrRoundInp) hdrRoundInp.value = String(state.room.roundNumber);
        hdrRoundInp.setAttribute('aria-label', roundWord + ' number');
        hdrRoundInp.title = 'Edit ' + roundWord.toLowerCase() + ' number';
      }
      var hdrTurnEl = document.getElementById('hdr-turn-name');
      if (hdrTurnEl) {
        hdrTurnEl.textContent = active ? active.name : 'No Tokens';
        if (isDm) {
          hdrTurnEl.disabled = !active;
          hdrTurnEl.title = active ? ('Center map on ' + active.name) : 'No active token';
        }
      }
      var mobRound = document.getElementById('mob-round');
      if (mobRound) mobRound.textContent = roundShort + state.room.roundNumber;
      var mobRoundPrefix = document.getElementById('mob-round-prefix');
      if (mobRoundPrefix) mobRoundPrefix.textContent = roundShort;
      var mobRoundInp = document.getElementById('mob-round-input');
      if (mobRoundInp) {
        if (document.activeElement !== mobRoundInp) mobRoundInp.value = String(state.room.roundNumber);
        mobRoundInp.setAttribute('aria-label', roundWord + ' number');
        mobRoundInp.title = 'Edit ' + roundWord.toLowerCase() + ' number';
      }
      var mobTurnEl = document.getElementById('mob-turn');
      if (mobTurnEl) {
        mobTurnEl.textContent = active ? active.name : 'Ready';
        if (isDm) {
          mobTurnEl.disabled = !active;
          mobTurnEl.title = active ? ('Center map on ' + active.name) : 'No active token';
        }
      }
      var showTurnPill = Boolean(state.room && state.room.turnPillVisible);
      var turnPillEl = document.getElementById('hdr-turn-pill');
      if (turnPillEl) turnPillEl.classList.toggle('hidden', !showTurnPill);
      var mobTurnPillEl = document.getElementById('mob-turn-pill');
      if (mobTurnPillEl) mobTurnPillEl.classList.toggle('hidden', !showTurnPill);
      document.getElementById('btn-next-turn').classList.toggle('hidden', !(canNext && state.tokens.length));
      document.getElementById('mob-next').classList.toggle('hidden', !(canNext && state.tokens.length));
      syncOrderButtons();
      var lockBtn = document.getElementById('btn-turn-lock');
      if (lockBtn) {
        lockBtn.innerHTML = SVG.stop;
        lockBtn.classList.remove('locked');
        lockBtn.title = 'Stop turn tracking — unlock tokens, hide turn bar, and close Initiative drawer';
      }
      var lockStatus = document.getElementById('hdr-turn-lock-status');
      if (lockStatus) {
        lockStatus.innerHTML = state.room.turnLock ? SVG.lock : SVG.unlock;
        lockStatus.classList.remove('locked');
        lockStatus.title = state.room.turnLock
          ? 'Turn lock ON — wait for your turn to move'
          : 'Turn lock OFF — you can move your tokens anytime';
      }
      renderRoster();
      syncBottomHudBounds();
    }

    function openConditionsModal(tok, anchorX, anchorY) {
      if (!tok) return;
      var canEdit = isDm || tok.ownerPlayerId === auth.playerId;
      if (!canEdit) return;
      var ctxRoot = document.getElementById('ctx-root');
      var curConds = C.normalizeConditions(tok.conditions);
      var cmPos = null;
      var cleanupCmDrag = function () {};
      var closeCm = function () {
        if (activeCtxPopup === popupHandle) activeCtxPopup = null;
        cleanupCmDrag();
        ctxRoot.innerHTML = '';
      };
      var popupHandle = {
        close: closeCm,
        cleanup: function () { cleanupCmDrag(); },
      };
      setActiveCtxPopup(popupHandle);
      function renderCondModal() {
        cleanupCmDrag();
        var menuW = Math.min(330, window.innerWidth - 16);
        var estH = 390;
        var initLeft = cmPos ? cmPos.left : (anchorX != null ? anchorX : (window.innerWidth / 2 - menuW / 2));
        var initTop = cmPos ? cmPos.top : (anchorY != null ? anchorY : (window.innerHeight - estH - 80));
        var clamped = clampPopupToViewport(initLeft, initTop, menuW, estH);
        ctxRoot.innerHTML =
          '<div id="cm-bg" class="ctx-backdrop">' +
          '  <div id="cm-menu" class="ctx-menu" style="left:' + clamped.left + 'px;top:' + clamped.top + 'px;width:' + menuW + 'px">' +
          '    <div id="cm-drag-head" class="ctx-head ctx-head-draggable" title="Drag to move">' +
          '      <div><div style="font-size:12px;font-weight:700;color:var(--color-accent)">Conditions: ' + C.escapeHtml(tok.name) + '</div>' +
          '      <div class="muted-note font-mono">' + curConds.length + ' active · click to toggle</div></div>' +
          '      <button id="cm-close" type="button" class="btn ghost icon" style="padding:4px">' + SVG.x + '</button>' +
          '    </div>' +
          '    <div class="ctx-body" id="cm-body">' +
                 condPickerHtml(curConds) +
          '      <div class="row-between" style="padding-top:4px">' +
          '        <button id="cm-clear" type="button" class="btn sm surface"' + (curConds.length ? '' : ' disabled') + '>Clear All</button>' +
          '        <button id="cm-done" type="button" class="btn sm primary">Done</button>' +
          '      </div>' +
          '    </div>' +
          '  </div>' +
          '</div>';
        cmPos = clamped;
        cleanupCmDrag = wireDraggablePopup(
          document.getElementById('cm-menu'),
          document.getElementById('cm-drag-head'),
          cmPos
        );
        document.getElementById('cm-bg').addEventListener('click', function (ev) { if (ev.target.id === 'cm-bg') closeCm(); });
        document.getElementById('cm-close').addEventListener('click', closeCm);
        document.getElementById('cm-done').addEventListener('click', closeCm);
        document.getElementById('cm-clear').addEventListener('click', function () {
          curConds = [];
          sendMsg({ type: 'token:setConditions', tokenId: tok.id, conditions: [] });
          renderCondModal();
        });
        bindCondPicker(document.getElementById('cm-body'), function (next) {
          curConds = next;
          sendMsg({ type: 'token:setConditions', tokenId: tok.id, conditions: next });
          var countNote = ctxRoot.querySelector('.ctx-head .muted-note');
          if (countNote) countNote.textContent = next.length + ' active · click to toggle';
          var clrBtn = document.getElementById('cm-clear');
          if (clrBtn) clrBtn.disabled = next.length === 0;
        });
      }
      renderCondModal();
    }

    function syncChatComposer() {
      var bar = document.getElementById('chat-private-bar');
      var inp = document.getElementById('chat-input');
      var visPub = document.getElementById('vis-public');
      var visSec = document.getElementById('vis-secret');

      if (isDm) {
        var nonDmPlayers = (state.players || []).filter(function (p) { return p.role !== 'dm'; });
        if (chatTarget !== 'public' && chatTarget !== 'dm' && !nonDmPlayers.some(function (p) { return p.id === chatTarget; })) {
          chatTarget = diceVisibility === 'dm_only' ? 'dm' : 'public';
        }
      } else {
        if (chatTarget !== 'dm') chatTarget = 'public';
      }

      if (visPub && visSec) {
        var isSecret = diceVisibility === 'dm_only';
        visPub.className = isSecret ? '' : 'active';
        visSec.className = isSecret ? 'active-secret' : '';
      }

      if (!bar || !inp) return;

      if (isDm) {
        if (chatTarget === 'dm') {
          bar.classList.remove('hidden');
          bar.innerHTML =
            '<span>Private note (<strong>DM only</strong>)</span>' +
            '<button type="button" id="chat-private-clear" class="chat-private-clear" title="Switch to Everyone" aria-label="Switch to Everyone">&times;</button>';
          inp.placeholder = 'Private note (DM only)...';
        } else if (chatTarget !== 'public') {
          var targetPlayer = (state.players || []).find(function (p) { return p.id === chatTarget; });
          var targetName = targetPlayer ? targetPlayer.name : 'Player';
          bar.classList.remove('hidden');
          bar.innerHTML =
            '<span>Whispering to <strong>' + C.escapeHtml(targetName) + '</strong> (private)</span>' +
            '<button type="button" id="chat-private-clear" class="chat-private-clear" title="Switch to Everyone" aria-label="Switch to Everyone">&times;</button>';
          inp.placeholder = 'Whisper to ' + targetName + '...';
        } else {
          bar.classList.add('hidden');
          bar.innerHTML = '';
          inp.placeholder = 'Message everyone...';
        }
      } else {
        if (chatTarget === 'dm') {
          bar.classList.remove('hidden');
          bar.innerHTML =
            '<span>Whispering to <strong>DM</strong> (private)</span>' +
            '<button type="button" id="chat-private-clear" class="chat-private-clear" title="Switch to Everyone" aria-label="Switch to Everyone">&times;</button>';
          inp.placeholder = 'Whisper to DM...';
        } else {
          bar.classList.add('hidden');
          bar.innerHTML = '';
          inp.placeholder = 'Message everyone...';
        }
      }

      var clr = document.getElementById('chat-private-clear');
      if (clr) {
        clr.addEventListener('click', function () {
          chatTarget = 'public';
          diceVisibility = 'public';
          syncChatComposer();
          inp.focus();
        });
      }
    }

    function startWhisperToPlayer(playerId) {
      if (!playerId) return;
      if (isDm) {
        var entry = state.players.find(function (p) { return p.id === playerId; });
        if (!entry || entry.role === 'dm') return;
        chatTarget = playerId;
      } else {
        var dmEntry = state.players.find(function (p) { return p.id === playerId; });
        if (!dmEntry || dmEntry.role !== 'dm') return;
        chatTarget = 'dm';
        diceVisibility = 'dm_only';
      }
      if (!sidebarOpen) {
        sidebarOpen = true;
        handoutsDrawerOpen = false;
        syncSidebar();
      }
      syncChatComposer();
      var inp = document.getElementById('chat-input');
      if (inp) inp.focus();
    }

    function renderRoster() {
      var overlay = document.getElementById('roster-overlay');
      if (!overlay) return;
      var players = state.players || [];
      if (!players.length) {
        overlay.innerHTML = '';
        return;
      }

      var activeTok = (state.room && state.room.turnPillVisible) ? getActiveToken() : null;
      var activeOwnerId = activeTok ? activeTok.ownerPlayerId : null;

      var sortedPlayers = players.slice().sort(function (a, b) {
        if ((a.role === 'dm') !== (b.role === 'dm')) return a.role === 'dm' ? -1 : 1;
        if (Boolean(a.isOnline) !== Boolean(b.isOnline)) return a.isOnline ? -1 : 1;
        return String(a.name || '').localeCompare(String(b.name || ''));
      });

      var rowsHtml = sortedPlayers.map(function (p) {
        var canEditColor = isDm || p.id === auth.playerId;
        var colorTitle = p.id === auth.playerId ? 'Change your color' : 'Change color for ' + p.name;
        var colorControl = canEditColor
          ? '<input type="color" class="roster-color-input js-player-color" data-player-id="' + C.escapeHtml(p.id) + '" value="' + C.escapeHtml(p.color) + '" title="' + C.escapeHtml(colorTitle) + '" aria-label="' + C.escapeHtml(colorTitle) + '">'
          : '<span class="roster-dot" style="background:' + C.escapeHtml(p.color) + '"></span>';
        var canWhisper = (isDm && p.role !== 'dm') || (!isDm && p.role === 'dm');
        var isActiveTurn = Boolean(activeOwnerId && activeOwnerId === p.id);
        var whisperTargetName = p.name || (p.role === 'dm' ? 'DM' : 'Player');
        var label = p.role === 'dm'
          ? (p.name ? C.escapeHtml(p.name) + ' (DM)' : 'DM')
          : (C.escapeHtml(p.name) + (p.id === auth.playerId ? ' (You)' : ''));
        var nameHtml = canWhisper
          ? '<button type="button" class="roster-name-btn js-whisper-player" data-player-id="' + C.escapeHtml(p.id) + '" data-player-name="' + C.escapeHtml(whisperTargetName) + '" title="Whisper to ' + C.escapeHtml(whisperTargetName) + '">' + label + '</button>'
          : '<span class="roster-name-static">' + label + '</span>';
        var statusTag = !p.isOnline ? '<span class="roster-role-tag">away</span>' : '';
        var isDisplayWatched = isDm && p.role !== 'dm' && watchedDisplayIds.has(p.id);
        var displayEyeBadge = isDisplayWatched
          ? '<span class="roster-display-indicator" title="Showing player display area" aria-label="Showing player display area"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></span>'
          : '';
        return (
          '<div class="roster-item' + (isActiveTurn ? ' is-active-turn' : '') + (!p.isOnline ? ' is-away' : '') + (isDisplayWatched ? ' is-display-watched' : '') + '" data-player-id="' + C.escapeHtml(p.id) + '" data-player-role="' + C.escapeHtml(p.role || 'player') + '">' +
          '  <div class="roster-item-main">' +
          colorControl +
          nameHtml +
          displayEyeBadge +
          statusTag +
          '  </div>' +
          '</div>'
        );
      }).join('');

      var toggleLbl = rosterCollapsed ? 'Show player roster' : 'Hide player roster';
      overlay.classList.toggle('is-collapsed', rosterCollapsed);
      overlay.innerHTML =
        '<button id="btn-roster-toggle" type="button" class="btn sm ghost compact-icon roster-toggle-btn" aria-expanded="' + (rosterCollapsed ? 'false' : 'true') + '" aria-controls="roster-body" title="' + toggleLbl + '" aria-label="' + toggleLbl + '"><span class="roster-toggle-icon">' + SVG.left + '</span></button>' +
        '<div id="roster-body" class="roster-body">' +
        '  <div class="roster-list">' + rowsHtml + '</div>' +
        '</div>';

      var rosterToggleBtn = document.getElementById('btn-roster-toggle');
      var rosterBodyEl = document.getElementById('roster-body');
      if (rosterToggleBtn) {
        rosterToggleBtn.addEventListener('click', function () {
          rosterCollapsed = !rosterCollapsed;
          clearTimeout(rosterAnimTimer);
          overlay.classList.add('is-animating');
          overlay.classList.toggle('is-collapsed', rosterCollapsed);
          rosterAnimTimer = setTimeout(function () {
            var curOverlay = document.getElementById('roster-overlay');
            if (curOverlay) curOverlay.classList.remove('is-animating');
          }, 260);
          var nextLbl = rosterCollapsed ? 'Show player roster' : 'Hide player roster';
          rosterToggleBtn.setAttribute('aria-expanded', rosterCollapsed ? 'false' : 'true');
          rosterToggleBtn.title = nextLbl;
          rosterToggleBtn.setAttribute('aria-label', nextLbl);
        });
      }
      if (rosterBodyEl) {
        rosterBodyEl.addEventListener('transitionend', function (ev) {
          if (ev.target === rosterBodyEl && ev.propertyName === 'grid-template-columns') {
            clearTimeout(rosterAnimTimer);
            overlay.classList.remove('is-animating');
          }
        });
      }

      overlay.querySelectorAll('.js-player-color').forEach(function (inp) {
        inp.addEventListener('change', function () {
          var pid = inp.getAttribute('data-player-id');
          sendMsg({ type: 'player:setColor', playerId: pid, color: inp.value });
        });
      });
      overlay.querySelectorAll('.js-whisper-player').forEach(function (btn) {
        btn.addEventListener('click', function () {
          startWhisperToPlayer(btn.getAttribute('data-player-id'));
        });
      });
      if (isDm) {
        overlay.querySelectorAll('.roster-item[data-player-role="player"]').forEach(function (row) {
          row.addEventListener('contextmenu', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            var pid = row.getAttribute('data-player-id');
            var pl = (state.players || []).find(function (x) { return x.id === pid; });
            if (pl && pl.role !== 'dm') {
              openRosterCtxMenu(pl, ev.clientX, ev.clientY);
            }
          });
        });
      }
    }

    function closeRosterCtxMenu() {
      if (rosterCtxMenuEl && rosterCtxMenuEl.parentNode) {
        rosterCtxMenuEl.parentNode.removeChild(rosterCtxMenuEl);
      }
      rosterCtxMenuEl = null;
      window.removeEventListener('pointerdown', onRosterCtxOutside, true);
      window.removeEventListener('keydown', onRosterCtxKey, true);
      window.removeEventListener('blur', closeRosterCtxMenu);
    }

    function onRosterCtxOutside(ev) {
      if (rosterCtxMenuEl && !rosterCtxMenuEl.contains(ev.target)) {
        closeRosterCtxMenu();
      }
    }

    function onRosterCtxKey(ev) {
      if (ev.key === 'Escape') {
        closeRosterCtxMenu();
      }
    }

    function setWatchPlayerDisplay(playerId, watching) {
      if (!isDm || !playerId) return;
      if (watching) {
        watchedDisplayIds.add(playerId);
      } else {
        watchedDisplayIds.delete(playerId);
        if (board && typeof board.clearPlayerViewport === 'function') {
          board.clearPlayerViewport(playerId);
        }
      }
      sendMsg({ type: 'viewport:watch', playerId: playerId, watching: Boolean(watching) });
      renderRoster();
    }

    function openRosterCtxMenu(player, clientX, clientY) {
      closeRosterCtxMenu();
      if (!isDm || !player || player.role === 'dm') return;
      var watching = watchedDisplayIds.has(player.id);
      var menu = document.createElement('div');
      menu.className = 'roster-ctx-menu';
      menu.setAttribute('role', 'menu');
      var headerHtml =
        '<div class="roster-ctx-head">' +
        '  <span class="roster-dot" style="background:' + C.escapeHtml(player.color || '#3b82f6') + '"></span>' +
        '  <span class="roster-ctx-name">' + C.escapeHtml(player.name || 'Player') + '</span>' +
        '</div>';
      var toggleHtml =
        '<button type="button" class="roster-ctx-item" role="menuitem" data-action="toggle-display">' +
        '  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>' +
        '  <span>' + (watching ? 'Hide Display' : 'Show Display') + '</span>' +
        '</button>';
      var hideAllHtml = watchedDisplayIds.size > 0
        ? '<button type="button" class="roster-ctx-item" role="menuitem" data-action="hide-all">' +
          '  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>' +
          '  <span>Hide All Displays</span>' +
          '</button>'
        : '';
      menu.innerHTML = headerHtml + toggleHtml + hideAllHtml;
      document.body.appendChild(menu);
      rosterCtxMenuEl = menu;
      var mw = menu.offsetWidth || 184;
      var mh = menu.offsetHeight || 86;
      var left = Math.max(8, Math.min(window.innerWidth - mw - 8, clientX));
      var top = Math.max(8, Math.min(window.innerHeight - mh - 8, clientY));
      menu.style.left = left + 'px';
      menu.style.top = top + 'px';
      var toggleBtn = menu.querySelector('[data-action="toggle-display"]');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', function () {
          closeRosterCtxMenu();
          if (!player.isOnline && !watching) {
            showToast((player.name || 'Player') + ' is currently away.');
            return;
          }
          setWatchPlayerDisplay(player.id, !watching);
        });
      }
      var hideAllBtn = menu.querySelector('[data-action="hide-all"]');
      if (hideAllBtn) {
        hideAllBtn.addEventListener('click', function () {
          closeRosterCtxMenu();
          Array.from(watchedDisplayIds).forEach(function (pid) {
            sendMsg({ type: 'viewport:watch', playerId: pid, watching: false });
          });
          watchedDisplayIds.clear();
          if (board && typeof board.clearPlayerViewport === 'function') {
            board.clearPlayerViewport(null);
          }
          renderRoster();
        });
      }
      setTimeout(function () {
        if (rosterCtxMenuEl === menu) {
          window.addEventListener('pointerdown', onRosterCtxOutside, true);
          window.addEventListener('keydown', onRosterCtxKey, true);
          window.addEventListener('blur', closeRosterCtxMenu);
        }
      }, 0);
    }

    function renderDiceTray() {
      var grid = document.getElementById('dice-grid');
      var html = C.DIE_TYPES.map(function (sides) {
        var cnt = diceCounts[sides] || 0;
        var maxCnt = sides === 100 ? 1 : 30;
        return (
          '<div class="die-box' + (cnt > 0 ? ' active' : '') + '">' +
          '  <button type="button" class="die-step js-die-dec" data-sides="' + sides + '"' + (cnt === 0 ? ' disabled' : '') + '>-</button>' +
          '  <button type="button" class="die-mid js-die-inc" data-sides="' + sides + '"' + (sides === 100 && cnt >= 1 ? ' title="Max 1 d100 (rolls 2× d10 percentile dice)"' : '') + '><span class="die-name">d' + sides + '</span><span class="die-count">' + (cnt > 0 ? '×' + cnt : '0') + '</span></button>' +
          '  <button type="button" class="die-step js-die-inc" data-sides="' + sides + '"' + (cnt >= maxCnt ? ' disabled' : '') + '>+</button>' +
          '</div>'
        );
      }).join('');
      html += '<div class="die-box"><span class="muted-note" style="padding-left:4px">Mod</span><input id="dice-mod" class="mod-input" type="number" min="-99" max="99" value="' + diceMod + '"></div>';
      grid.innerHTML = html;

      var totalSelected = C.DIE_TYPES.reduce(function (a, s) { return a + (diceCounts[s] || 0); }, 0);
      document.getElementById('dice-roll').disabled = totalSelected === 0;

      grid.querySelectorAll('.js-die-dec').forEach(function (b) {
        b.addEventListener('click', function () {
          var s = Number(b.getAttribute('data-sides'));
          diceCounts[s] = Math.max(0, (diceCounts[s] || 0) - 1);
          renderDiceTray();
        });
      });
      grid.querySelectorAll('.js-die-inc').forEach(function (b) {
        b.addEventListener('click', function () {
          var s = Number(b.getAttribute('data-sides'));
          var maxCnt = s === 100 ? 1 : 30;
          diceCounts[s] = Math.min(maxCnt, (diceCounts[s] || 0) + 1);
          renderDiceTray();
        });
      });
      document.getElementById('dice-mod').addEventListener('input', function (e) {
        diceMod = Number(e.target.value) || 0;
      });
    }

    function renderMessages() {
      var feed = document.getElementById('chat-feed');
      if (!state.messages.length) {
        feed.innerHTML = '<div class="muted-note" style="text-align:center;padding:36px 8px">No messages or dice rolls yet.</div>';
        return;
      }
      feed.innerHTML = state.messages.map(function (m) {
        var ts = new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        if (m.messageType === 'system') {
          return '<div class="msg-sys"><span class="font-mono">' + ts + '</span><span>' + C.escapeHtml(m.content) + '</span></div>';
        }
        var isWhisper = m.visibility === 'whisper';
        var sec = m.visibility === 'dm_only' || isWhisper;
        var inner = '';
        if (m.messageType === 'chat') {
          if (m.mediaLink && m.mediaLink.id) {
            var mlKind = m.mediaLink.mediaType === 'pdf' ? 'pdf' : 'image';
            var mlTitle = m.mediaLink.title || (mlKind === 'pdf' ? 'document.pdf' : 'image');
            var mlHref = m.mediaLink.url || '#';
            var displayMediaAuthor = m.senderName || (m.senderRole === 'dm' ? 'DM' : 'Player');
            var prefixText = m.content ? (m.content.split(':')[0] + ': ') : (displayMediaAuthor + ' shared ' + (mlKind === 'pdf' ? 'PDF' : 'image') + ': ');
            inner = '<p class="msg-body">' + C.escapeHtml(prefixText) +
              '<a class="chat-media-link" href="' + C.escapeHtml(mlHref) + '"' +
              ' data-media-id="' + C.escapeHtml(m.mediaLink.id) + '"' +
              ' data-media-kind="' + mlKind + '"' +
              ' data-media-title="' + C.escapeHtml(mlTitle) + '"' +
              ' title="Click to preview · DM long-press to force-open for all players">' +
              C.escapeHtml(mlTitle) + '</a></p>';
          } else {
            inner = '<p class="msg-body">' + C.escapeHtml(m.content) + '</p>';
          }
        } else if (m.dicePayload) {
          var grpHtml = m.dicePayload.groups.map(function (g) {
            return '<div>' + g.count + 'd' + g.sides + ': <span style="color:var(--color-font)">[' + g.rolls.join(', ') + ']</span></div>';
          }).join('');
          if (m.dicePayload.modifier) {
            grpHtml += '<div>Modifier: <span style="color:var(--color-font)">' + (m.dicePayload.modifier > 0 ? '+' + m.dicePayload.modifier : m.dicePayload.modifier) + '</span></div>';
          }
          inner =
            (m.dicePayload.label ? '<div style="font-size:12px;font-weight:600;margin-bottom:4px">' + C.escapeHtml(m.dicePayload.label) + '</div>' : '') +
            '<div class="row-between" style="align-items:flex-end"><div class="muted-note font-mono">' + grpHtml + '</div>' +
            '<div style="text-align:right"><div class="muted-note">Total</div><div class="dice-total">' + m.dicePayload.total + '</div></div></div>';
        }
        var canWhisperAuthor = ((isDm && m.senderRole !== 'dm') || (!isDm && m.senderRole === 'dm')) && m.senderPlayerId;
        var authorDisplayName = m.senderName || (m.senderRole === 'dm' ? 'DM' : 'Player');
        var authorHtml = canWhisperAuthor
          ? '<button type="button" class="msg-author-btn js-whisper-player" data-player-id="' + C.escapeHtml(m.senderPlayerId) + '" data-player-name="' + C.escapeHtml(authorDisplayName) + '" title="Whisper to ' + C.escapeHtml(authorDisplayName) + '">' + C.escapeHtml(authorDisplayName) + '</button>'
          : '<span class="msg-author' + (m.senderRole === 'dm' ? ' dm' : '') + '">' + C.escapeHtml(authorDisplayName) + '</span>';
        var visTag = '';
        if (isWhisper) {
          visTag = isDm
            ? ' <span class="msg-secret-tag">· Whisper to ' + C.escapeHtml(m.recipientName || 'Player') + '</span>'
            : ' <span class="msg-secret-tag">· Whisper from DM</span>';
        } else if (m.visibility === 'dm_only') {
          if (m.messageType === 'chat' && m.senderRole !== 'dm') {
            visTag = ' <span class="msg-secret-tag">· Whisper to DM</span>';
          } else {
            visTag = ' <span class="msg-secret-tag">· Secret (DM)</span>';
          }
        }
        var showReplyBtn = m.messageType === 'chat' && sec && (
          (!isDm && m.senderRole === 'dm') ||
          (isDm && m.senderRole !== 'dm' && m.senderPlayerId)
        );
        var replyAttrs = isDm
          ? ' class="msg-reply-btn js-reply-whisper" data-player-id="' + C.escapeHtml(m.senderPlayerId) + '"'
          : ' class="msg-reply-btn js-reply-dm"';
        var roleSuffix = (!m.senderName && m.senderRole === 'dm') ? '' : (' <span class="muted-note"> · ' + (m.senderRole === 'dm' ? 'DM' : 'Player') + '</span>');
        return (
          '<div class="msg-card' + (sec ? ' secret' : '') + '">' +
          '  <div class="msg-head"><div>' + authorHtml +
          roleSuffix +
          visTag + '</div>' +
          '  <span class="muted-note font-mono">' + ts + '</span></div>' + inner +
          (showReplyBtn ? '<div class="msg-actions"><button type="button"' + replyAttrs + '>Reply</button></div>' : '') +
          '</div>'
        );
      }).join('');
      feed.scrollTop = feed.scrollHeight;
    }

    function syncHandoutUnreadIndicator() {
      // No visual indicator mark is shown to players when the Handout updates
    }

    function syncBottomHudBounds() {
      var hud = document.getElementById('board-bottom-hud');
      var stage = document.getElementById('board-stage');
      if (!hud || !stage) return;
      var stageW = stage.clientWidth || window.innerWidth || 0;
      var rightReserved = 0;
      var rail = document.getElementById('right-tab-rail');
      var railW = (rail && !rail.classList.contains('hidden')) ? (rail.offsetWidth || 34) : 0;
      if (sidebarOpen) {
        var sb = document.getElementById('sidebar');
        rightReserved = (sb ? (sb.offsetWidth || 376) : 376) + railW;
      } else if (handoutsDrawerOpen) {
        var ho = document.getElementById('handouts-drawer');
        rightReserved = (ho ? (ho.offsetWidth || 376) : 376) + railW;
      } else {
        rightReserved = railW;
      }
      var maxW = Math.max(0, stageW - 14 - Math.min(rightReserved, Math.max(0, stageW - 120)) - 14);
      hud.style.maxWidth = maxW + 'px';
      var roster = document.getElementById('roster-overlay');
      if (roster) {
        var rosterLeft = isDm ? 44 : 14;
        var rosterRight = isFullscreen ? Math.max(rightReserved, 54) : rightReserved;
        var rosterMaxW = Math.max(0, stageW - rosterLeft - Math.min(rosterRight, Math.max(0, stageW - rosterLeft - 120)) - 14);
        if (isDm && isFullscreen) {
          var turnPill = document.getElementById('hdr-turn-pill');
          if (turnPill && !turnPill.classList.contains('hidden')) {
            var tpRect = turnPill.getBoundingClientRect();
            var stRect = stage.getBoundingClientRect();
            if (tpRect && tpRect.width > 0) {
              var beforeTurnW = Math.max(120, Math.floor((tpRect.left - stRect.left) - rosterLeft - 12));
              rosterMaxW = Math.min(rosterMaxW, beforeTurnW);
            }
          }
        }
        roster.style.maxWidth = rosterMaxW + 'px';
      }
    }

    function syncRightDrawerRail() {
      var sb = document.getElementById('sidebar');
      var ho = document.getElementById('handouts-drawer');
      var rail = document.getElementById('right-tab-rail');
      var chatTab = document.getElementById('right-tab-chat');
      var hoTab = document.getElementById('right-tab-handouts');
      if (sb) {
        sb.classList.toggle('sidebar-collapsed', !sidebarOpen);
        sb.classList.remove('mobile-open');
      }
      if (ho) {
        ho.classList.toggle('hidden', !handoutsDrawerOpen);
      }
      if (chatTab) {
        chatTab.classList.toggle('is-active', sidebarOpen);
        chatTab.setAttribute('aria-expanded', sidebarOpen ? 'true' : 'false');
        chatTab.setAttribute('aria-selected', sidebarOpen ? 'true' : 'false');
      }
      if (hoTab) {
        hoTab.classList.toggle('is-active', handoutsDrawerOpen);
        hoTab.setAttribute('aria-expanded', handoutsDrawerOpen ? 'true' : 'false');
        hoTab.setAttribute('aria-selected', handoutsDrawerOpen ? 'true' : 'false');
      }
      if (rail) {
        rail.classList.remove('hidden');
        var activeEl = sidebarOpen ? sb : (handoutsDrawerOpen ? ho : null);
        if (activeEl && !activeEl.classList.contains('hidden')) {
          var drW = activeEl.getBoundingClientRect().width || 376;
          var railW = rail.offsetWidth || 34;
          var maxShift = Math.max(0, window.innerWidth - railW);
          var shift = Math.min(drW, maxShift);
          rail.style.transform = 'translateX(-' + Math.round(shift) + 'px)';
          rail.classList.toggle('is-docked-clamped', drW > maxShift);
        } else {
          rail.style.transform = 'translateX(0px)';
          rail.classList.remove('is-docked-clamped');
        }
      }
      syncHandoutUnreadIndicator();
      syncBottomHudBounds();
      if (diceOverlay3D && typeof diceOverlay3D.refreshLayout === 'function') {
        diceOverlay3D.refreshLayout();
      }
      if (!isDm && board && typeof board.reportViewportNow === 'function') {
        board.reportViewportNow(0);
      }
    }

    function syncSidebar() {
      syncRightDrawerRail();
    }

    function setHandoutsDrawerOpen(next) {
      handoutsDrawerOpen = Boolean(next);
      if (handoutsDrawerOpen) {
        sidebarOpen = false;
        if (!isDm && state.handout) {
          lastSeenHandoutRevision = Math.max(lastSeenHandoutRevision, Number(state.handout.revision) || 0);
        }
        renderHandoutsDrawer();
      }
      syncRightDrawerRail();
    }

    function getHandoutsApi() {
      return global.VTT_HANDOUTS || H || null;
    }

    function normalizeHoFilename(name) {
      var api = getHandoutsApi();
      if (api && typeof api.normalizeHandoutFilename === 'function') {
        return api.normalizeHandoutFilename(name);
      }
      var base = typeof name === 'string' ? name.trim() : '';
      base = base.replace(/[\\/:*?"<>|]+/g, '_').replace(/^\.+/, '').trim();
      if (!base) return 'handout.handout';
      if (!/\.(handout|html)$/i.test(base)) {
        base = base.replace(/\.(htm|md|markdown|txt)$/i, '').trim() || 'handout';
        base += '.handout';
      }
      return base.slice(0, 100);
    }

    function localSanitizeLinkUrl(raw) {
      var u = String(raw || '').trim();
      if (!u) return '';
      if (/^(javascript|vbscript):/i.test(u)) return '';
      if (/^data:text\/html/i.test(u)) return '';
      if (u.charAt(0) === '#') return u;
      if (/^(https?:|mailto:|blob:|file:)/i.test(u)) return u;
      if (/^data:image\/(png|jpe?g|webp|gif|avif|bmp|svg\+xml);base64,/i.test(u)) return u;
      if (/^data:application\/pdf;base64,/i.test(u)) return u;
      if (/^\.{0,2}\/[^\\]/.test(u)) return u;
      if (/^[a-zA-Z]:[\\/]/.test(u)) return 'file:///' + u.replace(/\\/g, '/');
      return '';
    }

    function localSanitizeImageUrl(raw) {
      var u = String(raw || '').trim();
      if (!u) return '';
      if (/^https?:\/\//i.test(u)) return u;
      if (/^(blob:|file:)/i.test(u)) return u;
      if (/^data:image\/(png|jpe?g|webp|gif|avif|bmp|svg\+xml);base64,/i.test(u)) return u;
      if (/^[a-zA-Z0-9._\/-]+\.(png|jpe?g|webp|gif|avif|bmp|svg)(\?.*)?$/i.test(u) && u.indexOf('..') === -1) return u;
      return '';
    }

    function escapeHoText(str) {
      var api = getHandoutsApi();
      if (api && typeof api.escapeHtmlText === 'function') return api.escapeHtmlText(str);
      return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function escapeHoAttr(str) {
      var api = getHandoutsApi();
      if (api && typeof api.escapeHtmlAttr === 'function') return api.escapeHtmlAttr(str);
      return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function sanitizeHandoutHtmlForSave(rawHtml) {
      var src = String(rawHtml == null ? '' : rawHtml).replace(/\r\n?/g, '\n');
      if (!src.trim()) return '';
      var api = getHandoutsApi();
      if (api && typeof api.sanitizeHandoutHtml === 'function') {
        try {
          return api.sanitizeHandoutHtml(src, { forView: false, autoLink: false });
        } catch (e) {}
      }
      return src
        .replace(/<(script|style|iframe|object|embed|noscript|svg|math|form|head|title)[^>]*>[\s\S]*?<\/\1>/gi, '')
        .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s+style\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s+(href|src)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*'|\s*javascript:[^\s>]+)/gi, '');
    }

    function renderHandoutSafeHtml(rawHtml, forEditMode) {
      var src = String(rawHtml == null ? '' : rawHtml).replace(/\r\n?/g, '\n');
      if (!src.trim()) return '';
      var api = getHandoutsApi();
      if (api && typeof api.sanitizeHandoutHtml === 'function') {
        try {
          return api.sanitizeHandoutHtml(src, {
            forView: true,
            autoLink: !forEditMode,
            forEdit: Boolean(forEditMode),
          });
        } catch (e) {}
      }
      var hasTags = /<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s[^>]*)?\/?>/.test(src);
      var working = hasTags ? src : '<p>' + escapeHoText(src).replace(/\n/g, '<br>\n') + '</p>';
      if (!forEditMode) {
        working = working.replace(/<!--[\s\S]*?-->/g, '');
      }
      if (typeof DOMParser !== 'undefined') {
        try {
          var doc = new DOMParser().parseFromString('<!doctype html><html><body>' + working + '</body></html>', 'text/html');
          if (doc && doc.body) {
            doc.body.querySelectorAll('script,style,iframe,object,embed,noscript,svg,math,form').forEach(function (n) {
              if (n.parentNode) n.parentNode.removeChild(n);
            });
            doc.body.querySelectorAll('*').forEach(function (el) {
              Array.prototype.slice.call(el.attributes || []).forEach(function (attr) {
                var n = attr.name.toLowerCase();
                if (n === 'style' || n.indexOf('on') === 0) {
                  el.removeAttribute(attr.name);
                } else if ((n === 'href' || n === 'src') && /^\s*(?:javascript|vbscript|data:text\/html)/i.test(attr.value || '')) {
                  el.removeAttribute(attr.name);
                }
              });
            });
            return doc.body.innerHTML;
          }
        } catch (e2) {}
      }
      return '';
    }

    function extractHandoutHtml(ve) {
      if (!ve) return '';
      var api = getHandoutsApi();
      if (api && typeof api.extractCleanHtmlFromEditor === 'function') {
        try {
          return api.extractCleanHtmlFromEditor(ve);
        } catch (e) {}
      }
      var raw = String(ve.innerHTML || '').replace(/\r\n?/g, '\n');
      if (raw.trim()) return sanitizeHandoutHtmlForSave(raw);
      return '';
    }

    function highlightCodeHtmlFallback(code) {
      var api = getHandoutsApi();
      if (api && typeof api.highlightHtmlCode === 'function') {
        try {
          return api.highlightHtmlCode(code);
        } catch (e) {}
      }
      var s = String(code == null ? '' : code).replace(/\r\n?/g, '\n');
      var out = escapeHoText(s);
      return (s && s.charAt(s.length - 1) === '\n') ? out + '\n' : out;
    }

    function syncCodeEditorHighlight(re) {
      var codeEl = document.getElementById('ho-code-highlight-inner');
      var preEl = document.getElementById('ho-code-highlight');
      if (!re || !codeEl) return;
      codeEl.innerHTML = highlightCodeHtmlFallback(re.value);
      if (preEl) {
        preEl.scrollTop = re.scrollTop;
        preEl.scrollLeft = re.scrollLeft;
      }
    }

    function saveStoredHandoutSafe(record) {
      var api = getHandoutsApi();
      if (api && typeof api.saveStoredHandout === 'function') {
        api.saveStoredHandout(record);
        return;
      }
      try {
        localStorage.setItem('vtt_dm_active_handout_v1', JSON.stringify({
          filename: normalizeHoFilename(record.filename),
          content: sanitizeHandoutHtmlForSave(String(record.content == null ? '' : record.content).slice(0, 250000)),
          updatedAt: String(record.updatedAt || ''),
          revision: Number.isFinite(Number(record.revision)) ? Math.max(0, Math.floor(Number(record.revision))) : 0,
        }));
      } catch (e) {}
    }

    function captureHandoutDraftFromDom() {
      if (!isDm) return;
      if (handoutEditorMode === 'edit' || handoutEditorMode === 'visual') {
        var ve = document.getElementById('ho-visual-editor');
        if (ve && handoutEditModified) {
          handoutDraftContent = extractHandoutHtml(ve);
        }
      } else if (handoutEditorMode === 'code' || handoutEditorMode === 'markdown') {
        var re = document.getElementById('ho-raw-editor');
        if (re) {
          handoutDraftContent = String(re.value || '').replace(/\r\n?/g, '\n');
        }
      }
    }

    function formatHandoutUpdatedTime(iso) {
      if (!iso) return '';
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    function updateHandoutMetaLine() {
      var metaEl = document.getElementById('ho-meta-line');
      if (!metaEl) return;
      if (isDm) {
        var safeFn = normalizeHoFilename(handoutDraftFilename);
        var statusHtml = '';
        if (handoutIsDirty) {
          statusHtml += ' <span class="handouts-meta-dirty">· Not Posted</span>';
        }
        if (handoutFileUnsaved) {
          statusHtml += ' <span class="handouts-meta-unsaved">Unsaved</span>';
        }
        metaEl.innerHTML = '<span class="handouts-meta-filename" title="' + C.escapeHtml(safeFn) + '">' + C.escapeHtml(safeFn) + '</span>' + statusHtml;
      } else {
        var ho = state.handout;
        var hasContent = Boolean(ho && ho.content && ho.content.trim());
        if (!hasContent) {
          metaEl.textContent = 'No handout shared yet';
        } else {
          var pFn = (ho && ho.filename) ? normalizeHoFilename(ho.filename) : 'handout.handout';
          var pTime = formatHandoutUpdatedTime(ho.updatedAt);
          metaEl.innerHTML = '<span class="handouts-meta-filename" title="' + C.escapeHtml(pFn) + '">' + C.escapeHtml(pFn) + '</span>' + (pTime ? ' <span class="handouts-meta-updated">· Updated ' + C.escapeHtml(pTime) + '</span>' : '');
        }
      }
    }

    function downloadHandoutBlob(filename, content) {
      var safeName = normalizeHoFilename(filename);
      var text = String(content == null ? '' : content);
      var blob = new Blob([text], { type: 'text/html;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = safeName;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      // Defer revoking so browsers finish reading the blob before download completes
      setTimeout(function () {
        try { URL.revokeObjectURL(url); } catch (e) {}
      }, 1500);
      return safeName;
    }

    function isTopLevelFilePickerAvailable() {
      try {
        return typeof window.showOpenFilePicker === 'function';
      } catch (e) {
        return false;
      }
    }

    function isTopLevelSavePickerAvailable() {
      try {
        return typeof window.showSaveFilePicker === 'function';
      } catch (e) {
        return false;
      }
    }

    async function writeToHandoutFileHandle(handle, content) {
      if (!handle || typeof handle.createWritable !== 'function') return false;
      try {
        var writable = await handle.createWritable();
        var text = String(content == null ? '' : content);
        await writable.write(new Blob([text], { type: 'text/html;charset=utf-8' }));
        await writable.close();
        return true;
      } catch (err) {
        try {
          if (typeof handle.queryPermission === 'function') {
            var perm = await handle.queryPermission({ mode: 'readwrite' });
            if (perm !== 'granted' && typeof handle.requestPermission === 'function') {
              perm = await handle.requestPermission({ mode: 'readwrite' });
            }
            if (perm === 'granted') {
              var w2 = await handle.createWritable();
              var t2 = String(content == null ? '' : content);
              await w2.write(new Blob([t2], { type: 'text/html;charset=utf-8' }));
              await w2.close();
              return true;
            }
          }
        } catch (e2) {}
        return false;
      }
    }

    async function saveHandoutWithPickerOrDownload(suggestedName, contentToSave, forcePicker) {
      var safeName = normalizeHoFilename(suggestedName);
      var wroteWithPicker = false;
      if (isTopLevelSavePickerAvailable() && (forcePicker || !handoutFileHandle)) {
        try {
          var handle = await window.showSaveFilePicker({
            suggestedName: safeName,
            types: [{
              description: 'Handout HTML File',
              accept: { 'text/html': ['.handout', '.html'] },
            }],
          });
          if (handle) {
            wroteWithPicker = await writeToHandoutFileHandle(handle, contentToSave);
            var chosenName = normalizeHoFilename(handle.name || safeName);
            handoutFileHandle = handle;
            handoutDraftFilename = chosenName;
            return { status: 'saved', filename: chosenName };
          }
        } catch (err) {
          if (err && err.name === 'AbortError') {
            return { status: 'cancelled', filename: safeName };
          }
        }
      }
      if (!wroteWithPicker) {
        downloadHandoutBlob(safeName, contentToSave);
        handoutFileHandle = null;
        handoutDraftFilename = safeName;
        return { status: 'downloaded', filename: safeName };
      }
      return { status: 'saved', filename: handoutDraftFilename };
    }

    function saveAndPublishHandout() {
      if (!isDm) return;
      captureHandoutDraftFromDom();
      var api = getHandoutsApi();
      var safeName = normalizeHoFilename(handoutDraftFilename);
      var maxLen = (api && api.MAX_CONTENT_LENGTH) ? api.MAX_CONTENT_LENGTH : 250000;
      var contentToSave = sanitizeHandoutHtmlForSave(String(handoutDraftContent == null ? '' : handoutDraftContent));
      if (contentToSave.length > maxLen) {
        showToast('Handout exceeds the 250 KB size limit.', true);
        return;
      }
      handoutDraftFilename = safeName;
      handoutDraftContent = contentToSave;
      var nextRev = ((state.handout && Number(state.handout.revision)) || 0) + 1;
      var nowIso = new Date().toISOString();
      if (!state.handout) state.handout = {};
      state.handout.filename = safeName;
      state.handout.content = contentToSave;
      state.handout.updatedAt = nowIso;
      state.handout.revision = nextRev;
      saveStoredHandoutSafe({ filename: safeName, content: contentToSave, updatedAt: nowIso, revision: nextRev });
      handoutIsDirty = false;
      sendMsg({ type: 'handout:update', filename: safeName, content: contentToSave });
      updateHandoutMetaLine();
      showToast('Posted ' + safeName + ' to players.');
    }

    async function saveHandoutAsDirect() {
      if (!isDm) return;
      captureHandoutDraftFromDom();
      var api = getHandoutsApi();
      var maxLen = (api && api.MAX_CONTENT_LENGTH) ? api.MAX_CONTENT_LENGTH : 250000;
      var contentToSave = sanitizeHandoutHtmlForSave(String(handoutDraftContent == null ? '' : handoutDraftContent));
      if (contentToSave.length > maxLen) {
        showToast('Handout exceeds the 250 KB size limit.', true);
        return;
      }
      handoutDraftContent = contentToSave;
      var res = await saveHandoutWithPickerOrDownload(handoutDraftFilename, contentToSave, true);
      if (res.status === 'cancelled') return;
      var savedName = normalizeHoFilename(res.filename || handoutDraftFilename);
      handoutDraftFilename = savedName;
      handoutFileUnsaved = false;
      var nextRev = ((state.handout && Number(state.handout.revision)) || 0) + 1;
      var nowIso = new Date().toISOString();
      if (!state.handout) state.handout = {};
      state.handout.filename = savedName;
      state.handout.content = contentToSave;
      state.handout.updatedAt = nowIso;
      state.handout.revision = nextRev;
      saveStoredHandoutSafe({
        filename: savedName,
        content: contentToSave,
        updatedAt: nowIso,
        revision: nextRev,
      });
      updateHandoutMetaLine();
    }

    var savedVisualRange = null;
    var savedRawSelection = { start: 0, end: 0 };

    function saveVisualRangeFromDom() {
      var ve = document.getElementById('ho-visual-editor');
      if (!ve) return;
      var sel = window.getSelection ? window.getSelection() : null;
      if (!sel || sel.rangeCount === 0) return;
      try {
        var r = sel.getRangeAt(0);
        if (ve === r.commonAncestorContainer || ve.contains(r.commonAncestorContainer)) {
          savedVisualRange = r.cloneRange();
        }
      } catch (e) {}
    }

    function restoreVisualRange(ve, fallbackToEnd) {
      if (!ve) return null;
      ve.focus();
      var sel = window.getSelection ? window.getSelection() : null;
      if (!sel) return null;

      if (sel.rangeCount > 0) {
        try {
          var cur = sel.getRangeAt(0);
          if (ve === cur.commonAncestorContainer || ve.contains(cur.commonAncestorContainer)) {
            savedVisualRange = cur.cloneRange();
            return cur;
          }
        } catch (e) {}
      }

      if (savedVisualRange) {
        try {
          if (ve === savedVisualRange.commonAncestorContainer || ve.contains(savedVisualRange.commonAncestorContainer)) {
            sel.removeAllRanges();
            sel.addRange(savedVisualRange);
            return savedVisualRange;
          }
        } catch (e2) {}
      }

      try {
        var rFallback = document.createRange();
        rFallback.selectNodeContents(ve);
        rFallback.collapse(fallbackToEnd !== false);
        sel.removeAllRanges();
        sel.addRange(rFallback);
        savedVisualRange = rFallback.cloneRange();
        return rFallback;
      } catch (e3) {
        return null;
      }
    }

    function getDropCaretRange(e, ve) {
      if (!e) return null;
      var range = null;
      if (document.caretRangeFromPoint) {
        try {
          range = document.caretRangeFromPoint(e.clientX, e.clientY);
        } catch (err) {}
      } else if (document.caretPositionFromPoint) {
        try {
          var pos = document.caretPositionFromPoint(e.clientX, e.clientY);
          if (pos && pos.offsetNode) {
            range = document.createRange();
            range.setStart(pos.offsetNode, pos.offset);
            range.collapse(true);
          }
        } catch (err2) {}
      }
      if (range && ve) {
        try {
          if (ve === range.commonAncestorContainer || ve.contains(range.commonAncestorContainer)) {
            return range;
          }
        } catch (err3) {}
      }
      return null;
    }

    function insertHtmlAtVisualCursor(ve, htmlString, preferRange) {
      if (!ve) return false;
      var sel = window.getSelection ? window.getSelection() : null;
      if (!sel) return false;

      var range = preferRange || null;
      if (range) {
        try {
          if (ve !== range.commonAncestorContainer && !ve.contains(range.commonAncestorContainer)) {
            range = null;
          }
        } catch (e) {
          range = null;
        }
      }

      if (!range) {
        range = restoreVisualRange(ve, true);
      } else {
        ve.focus();
        try {
          sel.removeAllRanges();
          sel.addRange(range);
        } catch (e2) {}
      }

      if (!range) return false;

      var inserted = false;
      try {
        inserted = document.execCommand('insertHTML', false, htmlString);
      } catch (e3) {
        inserted = false;
      }

      if (!inserted) {
        try {
          range.deleteContents();
          var temp = document.createElement('div');
          temp.innerHTML = htmlString;
          var frag = document.createDocumentFragment();
          var node, lastNode = null;
          while ((node = temp.firstChild)) {
            lastNode = node;
            frag.appendChild(node);
          }
          range.insertNode(frag);
          if (lastNode) {
            range.setStartAfter(lastNode);
            range.collapse(true);
            sel.removeAllRanges();
            sel.addRange(range);
            savedVisualRange = range.cloneRange();
          }
          inserted = true;
        } catch (e4) {
          inserted = false;
        }
      } else if (sel.rangeCount > 0) {
        try {
          savedVisualRange = sel.getRangeAt(0).cloneRange();
        } catch (e5) {}
      }
      return inserted;
    }

    function openHandoutInsertModal() {
      var modalRoot = document.getElementById('save-map-modal-root');
      if (!modalRoot) return;
      var selText = '';
      var modalSavedVisualRange = null;
      var modalSavedRawStart = 0;
      var modalSavedRawEnd = 0;

      if (handoutEditorMode === 'edit' || handoutEditorMode === 'visual') {
        var veModal = document.getElementById('ho-visual-editor');
        if (veModal) {
          saveVisualRangeFromDom();
          if (savedVisualRange && (veModal === savedVisualRange.commonAncestorContainer || veModal.contains(savedVisualRange.commonAncestorContainer))) {
            modalSavedVisualRange = savedVisualRange.cloneRange();
            selText = modalSavedVisualRange.toString();
          } else {
            var selM = window.getSelection ? window.getSelection() : null;
            if (selM && selM.rangeCount > 0) {
              var rM = selM.getRangeAt(0);
              if (veModal === rM.commonAncestorContainer || veModal.contains(rM.commonAncestorContainer)) {
                modalSavedVisualRange = rM.cloneRange();
                selText = selM.toString();
              }
            }
          }
        }
      } else {
        var reModal = document.getElementById('ho-raw-editor');
        if (reModal) {
          modalSavedRawStart = typeof reModal.selectionStart === 'number' ? reModal.selectionStart : (savedRawSelection ? savedRawSelection.start : reModal.value.length);
          modalSavedRawEnd = typeof reModal.selectionEnd === 'number' ? reModal.selectionEnd : modalSavedRawStart;
          selText = reModal.value.slice(modalSavedRawStart, modalSavedRawEnd);
        }
      }

      function closeModal() {
        window.removeEventListener('keydown', onKey);
        modalRoot.innerHTML = '';
      }
      function onKey(ev) {
        if (ev.key === 'Escape') { ev.preventDefault(); closeModal(); }
      }
      window.addEventListener('keydown', onKey);

      modalRoot.innerHTML =
        '<div id="ho-ins-bg" class="init-modal-backdrop">' +
        '  <div class="init-modal" role="dialog" aria-modal="true" aria-label="Insert link">' +
        '    <div class="init-modal-head">' +
        '      <div style="font-size:14px;font-weight:700;color:var(--color-accent)">Insert Link</div>' +
        '      <button id="ho-ins-close" type="button" class="btn ghost icon sm" aria-label="Cancel">' + SVG.x + '</button>' +
        '    </div>' +
        '    <form id="ho-ins-form" class="init-modal-body">' +
        '      <div>' +
        '        <label class="field-label muted" for="ho-ins-label">Link Text</label>' +
        '        <input id="ho-ins-label" class="input sm" type="text" value="' + C.escapeHtml(selText) + '" placeholder="Label">' +
        '      </div>' +
        '      <div>' +
        '        <label class="field-label muted" for="ho-ins-url">URL</label>' +
        '        <input id="ho-ins-url" class="input sm mono" type="url" required placeholder="https://example.com/notes">' +
        '      </div>' +
        '      <div class="row-between" style="gap:8px;padding-top:4px">' +
        '        <button id="ho-ins-cancel" type="button" class="btn sm surface">Cancel</button>' +
        '        <button type="submit" class="btn sm primary">Insert</button>' +
        '      </div>' +
        '    </form>' +
        '  </div>' +
        '</div>';

      document.getElementById('ho-ins-bg').addEventListener('click', function (ev) { if (ev.target.id === 'ho-ins-bg') closeModal(); });
      document.getElementById('ho-ins-close').addEventListener('click', closeModal);
      document.getElementById('ho-ins-cancel').addEventListener('click', closeModal);
      document.getElementById('ho-ins-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var lbl = (document.getElementById('ho-ins-label').value || '').trim();
        var url = (document.getElementById('ho-ins-url').value || '').trim();
        closeModal();
        if (!url) return;
        if (!/^(https?:\/\/|mailto:|#)/i.test(url)) {
          showToast('Use a valid http:// or https:// URL.', true);
          return;
        }
        if (handoutEditorMode === 'edit' || handoutEditorMode === 'visual') {
          var ve = document.getElementById('ho-visual-editor');
          if (ve) {
            flushHandoutTypingUndo();
            var html = '<a href="' + escapeHoAttr(url) + '" target="_blank" rel="noopener noreferrer">' + escapeHoText(lbl || url) + '</a>&nbsp;';
            insertHtmlAtVisualCursor(ve, html, modalSavedVisualRange);
            handoutIsDirty = true;
            handoutFileUnsaved = true;
            handoutEditModified = true;
            captureHandoutDraftFromDom();
            recordHandoutHistoryDiscrete(handoutDraftContent);
            applyHeadingCollapseState(ve);
            syncHandoutVisibilityButtonState();
            updateHandoutMetaLine();
          }
        } else {
          var re = document.getElementById('ho-raw-editor');
          if (re) {
            flushHandoutTypingUndo();
            var snippet = '<a href="' + escapeHoAttr(url) + '">' + escapeHoText(lbl || url) + '</a> ';
            var start = modalSavedRawStart;
            var end = modalSavedRawEnd;
            re.value = re.value.slice(0, start) + snippet + re.value.slice(end);
            re.focus();
            re.selectionStart = re.selectionEnd = start + snippet.length;
            savedRawSelection = { start: re.selectionStart, end: re.selectionEnd };
            handoutDraftContent = String(re.value || '').replace(/\r\n?/g, '\n');
            handoutIsDirty = true;
            handoutFileUnsaved = true;
            recordHandoutHistoryDiscrete(handoutDraftContent);
            syncCodeEditorHighlight(re);
            syncHandoutVisibilityButtonState();
            updateHandoutMetaLine();
          }
        }
      });

      var urlInp = document.getElementById('ho-ins-url');
      if (urlInp) urlInp.focus();
    }

    function placeVisualCursorInElement(ve, el) {
      if (!ve || !el) return;
      try {
        ve.focus();
        var sel = window.getSelection ? window.getSelection() : null;
        if (!sel) return;
        var r = document.createRange();
        r.selectNodeContents(el);
        r.collapse(true);
        sel.removeAllRanges();
        sel.addRange(r);
        savedVisualRange = r.cloneRange();
      } catch (e) {}
    }

    function getActiveVisualTableContext(ve) {
      if (!ve) return null;
      var range = null;
      var sel = window.getSelection ? window.getSelection() : null;
      if (sel && sel.rangeCount > 0) {
        try {
          var rCur = sel.getRangeAt(0);
          if (ve === rCur.commonAncestorContainer || ve.contains(rCur.commonAncestorContainer)) {
            range = rCur;
          }
        } catch (e) {}
      }
      if (!range && savedVisualRange) {
        try {
          if (ve === savedVisualRange.commonAncestorContainer || ve.contains(savedVisualRange.commonAncestorContainer)) {
            range = savedVisualRange;
          }
        } catch (e2) {}
      }
      if (!range) return null;
      var node = range.startContainer;
      var el = node && node.nodeType === 1 ? node : (node ? node.parentElement : null);
      if (!el || !el.closest) return null;
      var cell = el.closest('td, th');
      if (!cell || !ve.contains(cell)) return null;
      var row = cell.closest('tr');
      var table = cell.closest('table');
      if (!row || !table || !ve.contains(table)) return null;
      return { table: table, row: row, cell: cell };
    }

    function syncHandoutTableToolsState() {
      var drawer = document.getElementById('handouts-drawer');
      if (!drawer) return;
      var btns = drawer.querySelectorAll('.js-ho-tbl-ctx');
      if (!btns.length) return;
      var ve = document.getElementById('ho-visual-editor');
      var inTable = Boolean(ve && getActiveVisualTableContext(ve));
      btns.forEach(function (btn) {
        btn.disabled = !inTable;
      });
    }

    function buildTableHtmlString(rows, cols, withHeader, prettyIndent) {
      var rCount = Math.max(1, Math.min(12, Number(rows) || 3));
      var cCount = Math.max(1, Math.min(10, Number(cols) || 3));
      var useHead = Boolean(withHeader && rCount >= 2);
      var bodyRows = useHead ? (rCount - 1) : rCount;
      if (prettyIndent) {
        var lines = ['<table>'];
        if (useHead) {
          lines.push('  <thead>');
          lines.push('    <tr>');
          for (var hc = 0; hc < cCount; hc++) {
            lines.push('      <th>Header ' + (hc + 1) + '</th>');
          }
          lines.push('    </tr>');
          lines.push('  </thead>');
        }
        lines.push('  <tbody>');
        for (var br = 0; br < bodyRows; br++) {
          lines.push('    <tr>');
          for (var bc = 0; bc < cCount; bc++) {
            lines.push('      <td></td>');
          }
          lines.push('    </tr>');
        }
        lines.push('  </tbody>');
        lines.push('</table>');
        return lines.join('\n');
      }
      var out = '<table>';
      if (useHead) {
        out += '<thead><tr>';
        for (var hc2 = 0; hc2 < cCount; hc2++) {
          out += '<th>Header ' + (hc2 + 1) + '</th>';
        }
        out += '</tr></thead>';
      }
      out += '<tbody>';
      for (var br2 = 0; br2 < bodyRows; br2++) {
        out += '<tr>';
        for (var bc2 = 0; bc2 < cCount; bc2++) {
          out += '<td><br></td>';
        }
        out += '</tr>';
      }
      out += '</tbody></table>';
      return out;
    }

    function closeHandoutTablePopover() {
      var pop = document.getElementById('ho-tbl-popover');
      if (pop && pop.parentNode) pop.parentNode.removeChild(pop);
      var tblBtn = document.getElementById('ho-tbl-btn');
      if (tblBtn) {
        tblBtn.classList.remove('is-active');
        tblBtn.setAttribute('aria-expanded', 'false');
      }
    }

    function insertHandoutTable(rows, cols, withHeader) {
      closeHandoutTablePopover();
      if (handoutEditorMode === 'edit' || handoutEditorMode === 'visual') {
        var ve = document.getElementById('ho-visual-editor');
        if (!ve) return;
        flushHandoutTypingUndo();
        var tableId = 'ho-new-tbl-' + Date.now();
        var rawTable = buildTableHtmlString(rows, cols, withHeader, false).replace('<table>', '<table id="' + tableId + '">');
        insertHtmlAtVisualCursor(ve, '<div class="handout-table-wrap">' + rawTable + '</div><p><br></p>');
        var insertedTbl = document.getElementById(tableId);
        if (insertedTbl) {
          insertedTbl.removeAttribute('id');
          var firstCell = insertedTbl.querySelector('th, td');
          if (firstCell) placeVisualCursorInElement(ve, firstCell);
        }
        handoutIsDirty = true;
        handoutFileUnsaved = true;
        handoutEditModified = true;
        captureHandoutDraftFromDom();
        recordHandoutHistoryDiscrete(handoutDraftContent);
        applyHeadingCollapseState(ve);
        syncHandoutTableToolsState();
        syncHandoutVisibilityButtonState();
        updateHandoutMetaLine();
        return;
      }
      var re = document.getElementById('ho-raw-editor');
      if (!re) return;
      flushHandoutTypingUndo();
      var s = typeof re.selectionStart === 'number' ? re.selectionStart : (savedRawSelection ? savedRawSelection.start : re.value.length);
      var e = typeof re.selectionEnd === 'number' ? re.selectionEnd : s;
      var snippet = buildTableHtmlString(rows, cols, withHeader, true);
      var prefix = (s > 0 && re.value.charAt(s - 1) !== '\n') ? '\n' : '';
      var suffix = (e < re.value.length && re.value.charAt(e) !== '\n') ? '\n' : '';
      var fullInsert = prefix + snippet + suffix;
      re.value = re.value.slice(0, s) + fullInsert + re.value.slice(e);
      re.focus();
      re.selectionStart = re.selectionEnd = s + fullInsert.length;
      savedRawSelection = { start: re.selectionStart, end: re.selectionEnd };
      handoutDraftContent = String(re.value || '').replace(/\r\n?/g, '\n');
      handoutIsDirty = true;
      handoutFileUnsaved = true;
      recordHandoutHistoryDiscrete(handoutDraftContent);
      syncCodeEditorHighlight(re);
      syncHandoutVisibilityButtonState();
      updateHandoutMetaLine();
    }

    function toggleHandoutTablePopover() {
      var existing = document.getElementById('ho-tbl-popover');
      if (existing) {
        closeHandoutTablePopover();
        return;
      }
      var toolbar = document.querySelector('#handouts-drawer .handouts-toolbar');
      if (!toolbar) return;
      var tblBtn = document.getElementById('ho-tbl-btn');
      if (tblBtn) {
        tblBtn.classList.add('is-active');
        tblBtn.setAttribute('aria-expanded', 'true');
      }

      if (handoutEditorMode === 'edit' || handoutEditorMode === 'visual') {
        saveVisualRangeFromDom();
      } else {
        var reCur = document.getElementById('ho-raw-editor');
        if (reCur) {
          savedRawSelection = {
            start: typeof reCur.selectionStart === 'number' ? reCur.selectionStart : 0,
            end: typeof reCur.selectionEnd === 'number' ? reCur.selectionEnd : 0,
          };
        }
      }

      var pop = document.createElement('div');
      pop.id = 'ho-tbl-popover';
      pop.className = 'handouts-tbl-popover';
      pop.setAttribute('role', 'dialog');
      pop.setAttribute('aria-label', 'Insert Table');

      var cellsHtml = '';
      for (var r = 1; r <= 6; r++) {
        for (var c = 1; c <= 6; c++) {
          cellsHtml += '<button type="button" class="handouts-tbl-cell" data-r="' + r + '" data-c="' + c + '" title="' + r + ' × ' + c + ' Table" aria-label="Insert ' + r + ' by ' + c + ' table"></button>';
        }
      }

      pop.innerHTML =
        '<div class="handouts-tbl-popover-head">' +
        '  <span>Insert Table</span>' +
        '  <span id="ho-tbl-size-label" style="color:var(--color-accent)">3 × 3</span>' +
        '</div>' +
        '<div id="ho-tbl-grid" class="handouts-tbl-grid">' + cellsHtml + '</div>' +
        '<label class="handouts-tbl-header-opt">' +
        '  <input id="ho-tbl-header-chk" type="checkbox" checked>' +
        '  <span>Header row</span>' +
        '</label>';

      toolbar.appendChild(pop);

      var sizeLabel = document.getElementById('ho-tbl-size-label');
      var gridEl = document.getElementById('ho-tbl-grid');
      var headerChk = document.getElementById('ho-tbl-header-chk');

      function paintGrid(rows, cols) {
        if (sizeLabel) sizeLabel.textContent = rows + ' × ' + cols;
        if (!gridEl) return;
        gridEl.querySelectorAll('.handouts-tbl-cell').forEach(function (cellBtn) {
          var cr = Number(cellBtn.getAttribute('data-r'));
          var cc = Number(cellBtn.getAttribute('data-c'));
          cellBtn.classList.toggle('is-selected', cr <= rows && cc <= cols);
        });
      }

      paintGrid(3, 3);

      pop.addEventListener('mousedown', function (ev) {
        if (ev.target !== headerChk) {
          ev.preventDefault();
        }
      });

      if (gridEl) {
        gridEl.addEventListener('mouseover', function (ev) {
          var btn = ev.target && ev.target.closest ? ev.target.closest('.handouts-tbl-cell') : null;
          if (!btn) return;
          paintGrid(Number(btn.getAttribute('data-r')) || 1, Number(btn.getAttribute('data-c')) || 1);
        });
        gridEl.addEventListener('focusin', function (ev) {
          var btn = ev.target && ev.target.closest ? ev.target.closest('.handouts-tbl-cell') : null;
          if (!btn) return;
          paintGrid(Number(btn.getAttribute('data-r')) || 1, Number(btn.getAttribute('data-c')) || 1);
        });
        gridEl.addEventListener('click', function (ev) {
          var btn = ev.target && ev.target.closest ? ev.target.closest('.handouts-tbl-cell') : null;
          if (!btn) return;
          var rr = Number(btn.getAttribute('data-r')) || 3;
          var cc = Number(btn.getAttribute('data-c')) || 3;
          var withHead = headerChk ? headerChk.checked : true;
          insertHandoutTable(rr, cc, withHead);
        });
      }
    }

    function syncHandoutUndoButtons() {
      var undoBtn = document.getElementById('ho-undo-btn');
      var redoBtn = document.getElementById('ho-redo-btn');
      var canUndo = handoutUndoStack.length > 0 || (handoutTypingBase !== null && handoutHistoryCurrent !== handoutTypingBase);
      var canRedo = handoutRedoStack.length > 0;
      if (undoBtn) undoBtn.disabled = !canUndo;
      if (redoBtn) redoBtn.disabled = !canRedo;
    }

    function flushHandoutTypingUndo() {
      if (handoutTypingTimer) {
        clearTimeout(handoutTypingTimer);
        handoutTypingTimer = null;
      }
      if (handoutTypingBase !== null) {
        if (handoutHistoryCurrent !== handoutTypingBase) {
          handoutUndoStack.push(handoutTypingBase);
          if (handoutUndoStack.length > 80) handoutUndoStack.shift();
          handoutRedoStack = [];
        }
        handoutTypingBase = null;
      }
      syncHandoutUndoButtons();
    }

    function resetHandoutHistory(initialHtml) {
      if (handoutTypingTimer) {
        clearTimeout(handoutTypingTimer);
        handoutTypingTimer = null;
      }
      handoutUndoStack = [];
      handoutRedoStack = [];
      handoutTypingBase = null;
      handoutHistoryCurrent = String(initialHtml == null ? '' : initialHtml);
      syncHandoutUndoButtons();
    }

    function recordHandoutHistoryDiscrete(nextHtml) {
      var val = String(nextHtml == null ? '' : nextHtml);
      flushHandoutTypingUndo();
      if (val !== handoutHistoryCurrent) {
        handoutUndoStack.push(handoutHistoryCurrent);
        if (handoutUndoStack.length > 80) handoutUndoStack.shift();
        handoutHistoryCurrent = val;
        handoutRedoStack = [];
      }
      syncHandoutUndoButtons();
    }

    function recordHandoutHistoryTyping(nextHtml) {
      var val = String(nextHtml == null ? '' : nextHtml);
      if (handoutTypingBase === null) {
        handoutTypingBase = handoutHistoryCurrent;
      }
      handoutHistoryCurrent = val;
      if (handoutTypingTimer) clearTimeout(handoutTypingTimer);
      handoutTypingTimer = setTimeout(function () {
        handoutTypingTimer = null;
        flushHandoutTypingUndo();
      }, 650);
      syncHandoutUndoButtons();
    }

    function createHiddenBlockElement() {
      var box = document.createElement('div');
      box.className = 'handout-hidden-block';
      box.setAttribute('data-ho-hidden', '1');
      box.setAttribute('contenteditable', 'false');

      var bar = document.createElement('div');
      bar.className = 'handout-hidden-bar';
      bar.setAttribute('contenteditable', 'false');

      var lbl = document.createElement('span');
      lbl.className = 'handout-hidden-label';
      lbl.textContent = 'Hidden from players';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'handout-hidden-reveal-btn js-ho-reveal-block';
      btn.title = 'Remove comment start/end tags and reveal to players';
      btn.textContent = 'Reveal';

      bar.appendChild(lbl);
      bar.appendChild(btn);

      var content = document.createElement('div');
      content.className = 'handout-hidden-content';
      content.setAttribute('contenteditable', 'true');

      box.appendChild(bar);
      box.appendChild(content);
      return { box: box, content: content };
    }

    function unwrapHiddenBlockEl(blockEl) {
      if (!blockEl || !blockEl.parentNode) return null;
      var parent = blockEl.parentNode;
      var contentEl = blockEl.querySelector ? blockEl.querySelector('.handout-hidden-content') : null;
      var frag = document.createDocumentFragment();
      var firstChild = null;
      var lastChild = null;
      var kids = contentEl ? Array.prototype.slice.call(contentEl.childNodes || []) : [];
      kids.forEach(function (child) {
        if (child.nodeType === 1 && child.classList) {
          child.classList.remove('is-ho-folded');
        }
        if (!firstChild) firstChild = child;
        lastChild = child;
        frag.appendChild(child);
      });
      if (!firstChild) {
        var emptyP = document.createElement('p');
        emptyP.innerHTML = '<br>';
        firstChild = emptyP;
        lastChild = emptyP;
        frag.appendChild(emptyP);
      }
      parent.insertBefore(frag, blockEl);
      parent.removeChild(blockEl);
      return { first: firstChild, last: lastChild };
    }

    function findEnclosingCodeCommentRange(val, selStart, selEnd) {
      var openBefore = val.lastIndexOf('<!--', selStart);
      if (openBefore === -1) return null;
      var closeBefore = val.lastIndexOf('-->', selStart - 1);
      if (closeBefore > openBefore) return null;
      var closeAfter = val.indexOf('-->', Math.max(openBefore + 4, selEnd));
      if (closeAfter === -1) return null;
      return { openIdx: openBefore, closeIdx: closeAfter };
    }

    function syncHandoutVisibilityButtonState() {
      var visBtn = document.getElementById('ho-vis-btn');
      if (!visBtn) return;
      var isInsideHidden = false;
      if (handoutEditorMode === 'edit' || handoutEditorMode === 'visual') {
        var ve = document.getElementById('ho-visual-editor');
        if (ve) {
          var range = null;
          var sel = window.getSelection ? window.getSelection() : null;
          if (sel && sel.rangeCount > 0) {
            try {
              var rc = sel.getRangeAt(0);
              if (ve === rc.commonAncestorContainer || ve.contains(rc.commonAncestorContainer)) range = rc;
            } catch (e) {}
          }
          if (!range && savedVisualRange) {
            try {
              if (ve === savedVisualRange.commonAncestorContainer || ve.contains(savedVisualRange.commonAncestorContainer)) {
                range = savedVisualRange;
              }
            } catch (e2) {}
          }
          if (range) {
            var n = range.startContainer;
            var el = n && n.nodeType === 1 ? n : (n ? n.parentElement : null);
            var hb = el && el.closest ? el.closest('.handout-hidden-block') : null;
            if (hb && ve.contains(hb)) isInsideHidden = true;
          }
        }
      } else if (handoutEditorMode === 'code' || handoutEditorMode === 'markdown') {
        var re = document.getElementById('ho-raw-editor');
        if (re) {
          var rs = typeof re.selectionStart === 'number' ? re.selectionStart : (savedRawSelection ? savedRawSelection.start : 0);
          var rn = typeof re.selectionEnd === 'number' ? re.selectionEnd : rs;
          isInsideHidden = Boolean(findEnclosingCodeCommentRange(re.value || '', rs, rn));
        }
      }
      visBtn.classList.toggle('is-active', isInsideHidden);
      visBtn.title = isInsideHidden
        ? 'Reveal block to players (uncomment)'
        : 'Hide block from players (wrap in HTML comment)';
    }

    function applyHandoutSnapshotToDom(targetHtml) {
      var val = String(targetHtml == null ? '' : targetHtml);
      handoutDraftContent = val;
      handoutIsDirty = true;
      handoutFileUnsaved = true;
      if (handoutEditorMode === 'edit' || handoutEditorMode === 'visual') {
        var ve = document.getElementById('ho-visual-editor');
        if (ve) {
          handoutEditModified = true;
          ve.innerHTML = val ? renderHandoutSafeHtml(val, true) : '';
          applyHeadingCollapseState(ve);
          ve.focus();
          try {
            var sel = window.getSelection ? window.getSelection() : null;
            if (sel) {
              var r = document.createRange();
              r.selectNodeContents(ve);
              r.collapse(false);
              sel.removeAllRanges();
              sel.addRange(r);
              savedVisualRange = r.cloneRange();
            }
          } catch (e) {}
          syncHandoutTableToolsState();
        }
      } else if (handoutEditorMode === 'code' || handoutEditorMode === 'markdown') {
        var re = document.getElementById('ho-raw-editor');
        if (re) {
          re.value = val.replace(/\r\n?/g, '\n');
          syncCodeEditorHighlight(re);
          re.focus();
          savedRawSelection = {
            start: typeof re.selectionStart === 'number' ? re.selectionStart : 0,
            end: typeof re.selectionEnd === 'number' ? re.selectionEnd : 0,
          };
        }
      }
      syncHandoutVisibilityButtonState();
      syncHandoutUndoButtons();
      updateHandoutMetaLine();
    }

    function performHandoutUndo() {
      flushHandoutTypingUndo();
      if (!handoutUndoStack.length) return;
      handoutRedoStack.push(handoutHistoryCurrent);
      var prev = handoutUndoStack.pop();
      handoutHistoryCurrent = prev;
      applyHandoutSnapshotToDom(prev);
    }

    function performHandoutRedo() {
      flushHandoutTypingUndo();
      if (!handoutRedoStack.length) return;
      handoutUndoStack.push(handoutHistoryCurrent);
      var next = handoutRedoStack.pop();
      handoutHistoryCurrent = next;
      applyHandoutSnapshotToDom(next);
    }

    function revealHiddenBlockInEditor(ve, blockEl) {
      if (!ve || !blockEl || !ve.contains(blockEl)) return;
      flushHandoutTypingUndo();
      var res = unwrapHiddenBlockEl(blockEl);
      if (res && res.first) {
        if (res.first.nodeType === 1) {
          placeVisualCursorInElement(ve, res.first);
        } else {
          try {
            ve.focus();
            var s = window.getSelection ? window.getSelection() : null;
            if (s) {
              var r = document.createRange();
              r.selectNodeContents(res.first);
              r.collapse(true);
              s.removeAllRanges();
              s.addRange(r);
              savedVisualRange = r.cloneRange();
            }
          } catch (e) {}
        }
      }
      var nextHtml = extractHandoutHtml(ve);
      handoutDraftContent = nextHtml;
      handoutIsDirty = true;
      handoutFileUnsaved = true;
      handoutEditModified = true;
      recordHandoutHistoryDiscrete(nextHtml);
      applyHeadingCollapseState(ve);
      syncHandoutTableToolsState();
      syncHandoutVisibilityButtonState();
      updateHandoutMetaLine();
    }

    function toggleHandoutSelectionVisibility() {
      if (handoutEditorMode === 'edit' || handoutEditorMode === 'visual') {
        var ve = document.getElementById('ho-visual-editor');
        if (!ve) return;
        flushHandoutTypingUndo();
        var range = restoreVisualRange(ve, true);

        if (range) {
          var sNode = range.startContainer;
          var eNode = range.endContainer;
          var sEl = sNode && sNode.nodeType === 1 ? sNode : (sNode ? sNode.parentElement : null);
          var eEl = eNode && eNode.nodeType === 1 ? eNode : (eNode ? eNode.parentElement : null);
          var sHidden = sEl && sEl.closest ? sEl.closest('.handout-hidden-block') : null;
          var eHidden = eEl && eEl.closest ? eEl.closest('.handout-hidden-block') : null;
          if (sHidden && ve.contains(sHidden) && sHidden === eHidden) {
            revealHiddenBlockInEditor(ve, sHidden);
            return;
          }
        }

        var topKids = Array.prototype.slice.call(ve.childNodes || []).filter(function (n) {
          return n.nodeType === 1 || (n.nodeType === 3 && String(n.nodeValue || '').trim() !== '');
        });

        if (!topKids.length) {
          var createdEmpty = createHiddenBlockElement();
          var pInit = document.createElement('p');
          pInit.innerHTML = '<br>';
          createdEmpty.content.appendChild(pInit);
          ve.appendChild(createdEmpty.box);
          placeVisualCursorInElement(ve, pInit);
          var emptyHtml = extractHandoutHtml(ve);
          handoutDraftContent = emptyHtml;
          handoutIsDirty = true;
          handoutFileUnsaved = true;
          handoutEditModified = true;
          recordHandoutHistoryDiscrete(emptyHtml);
          applyHeadingCollapseState(ve);
          syncHandoutTableToolsState();
          syncHandoutVisibilityButtonState();
          updateHandoutMetaLine();
          return;
        }

        function getTopVeChild(targetNode, edgeOffset) {
          if (!targetNode) return null;
          if (targetNode === ve) {
            var allChildren = ve.childNodes || [];
            if (!allChildren.length) return null;
            var idx = Math.max(0, Math.min(allChildren.length - 1, Number(edgeOffset) || 0));
            return allChildren[idx];
          }
          var cur = targetNode;
          while (cur && cur.parentNode !== ve) {
            cur = cur.parentNode;
          }
          return cur;
        }

        var startTop = range ? getTopVeChild(range.startContainer, range.startOffset) : topKids[0];
        var endTop = range ? getTopVeChild(range.endContainer, Math.max(0, (range.endOffset || 1) - 1)) : startTop;
        if (!startTop || startTop.parentNode !== ve) startTop = topKids[0];
        if (!endTop || endTop.parentNode !== ve) endTop = startTop;

        var rawList = Array.prototype.slice.call(ve.childNodes || []);
        var iStart = rawList.indexOf(startTop);
        var iEnd = rawList.indexOf(endTop);
        if (iStart === -1) iStart = 0;
        if (iEnd === -1) iEnd = iStart;
        if (iStart > iEnd) {
          var swap = iStart;
          iStart = iEnd;
          iEnd = swap;
        }

        var sliceNodes = rawList.slice(iStart, iEnd + 1).filter(function (n) {
          return n.nodeType === 1 || (n.nodeType === 3 && String(n.nodeValue || '').trim() !== '');
        });
        if (!sliceNodes.length) sliceNodes = [topKids[topKids.length - 1]];

        var onlyHiddenSelected = sliceNodes.every(function (n) {
          return n.nodeType === 1 && n.classList && n.classList.contains('handout-hidden-block');
        });
        if (onlyHiddenSelected) {
          var firstRevealed = null;
          sliceNodes.forEach(function (hb) {
            var res = unwrapHiddenBlockEl(hb);
            if (!firstRevealed && res && res.first) firstRevealed = res.first;
          });
          if (firstRevealed && firstRevealed.nodeType === 1) {
            placeVisualCursorInElement(ve, firstRevealed);
          }
        } else {
          var created = createHiddenBlockElement();
          ve.insertBefore(created.box, sliceNodes[0]);
          sliceNodes.forEach(function (n) {
            if (n.nodeType === 1 && n.classList && n.classList.contains('handout-hidden-block')) {
              var innerEl = n.querySelector ? n.querySelector('.handout-hidden-content') : null;
              if (innerEl) {
                while (innerEl.firstChild) {
                  if (innerEl.firstChild.nodeType === 1 && innerEl.firstChild.classList) {
                    innerEl.firstChild.classList.remove('is-ho-folded');
                  }
                  created.content.appendChild(innerEl.firstChild);
                }
              }
              if (n.parentNode) n.parentNode.removeChild(n);
            } else if (n.nodeType === 3) {
              var pWrap = document.createElement('p');
              pWrap.textContent = n.nodeValue || '';
              created.content.appendChild(pWrap);
              if (n.parentNode) n.parentNode.removeChild(n);
            } else {
              if (n.classList) n.classList.remove('is-ho-folded');
              created.content.appendChild(n);
            }
          });
          var focusTarget = created.content.firstElementChild || created.content;
          placeVisualCursorInElement(ve, focusTarget);
        }

        var updatedHtml = extractHandoutHtml(ve);
        handoutDraftContent = updatedHtml;
        handoutIsDirty = true;
        handoutFileUnsaved = true;
        handoutEditModified = true;
        recordHandoutHistoryDiscrete(updatedHtml);
        applyHeadingCollapseState(ve);
        syncHandoutTableToolsState();
        syncHandoutVisibilityButtonState();
        updateHandoutMetaLine();
        return;
      }

      var re = document.getElementById('ho-raw-editor');
      if (!re) return;
      flushHandoutTypingUndo();
      var val = re.value || '';
      var s = typeof re.selectionStart === 'number' ? re.selectionStart : (savedRawSelection ? savedRawSelection.start : val.length);
      var e = typeof re.selectionEnd === 'number' ? re.selectionEnd : s;
      var selected = val.slice(s, e);
      var trimmedSel = selected.trim();

      if (/^<!--[\s\S]*-->$/.test(trimmedSel)) {
        var inner = trimmedSel.slice(4, -3).replace(/^\n+|\n+$/g, '').trim();
        re.value = val.slice(0, s) + inner + val.slice(e);
        re.focus();
        re.selectionStart = s;
        re.selectionEnd = s + inner.length;
      } else {
        var enclosing = findEnclosingCodeCommentRange(val, s, e);
        if (enclosing) {
          var inside = val.slice(enclosing.openIdx + 4, enclosing.closeIdx).replace(/^\n+|\n+$/g, '').trim();
          re.value = val.slice(0, enclosing.openIdx) + inside + val.slice(enclosing.closeIdx + 3);
          re.focus();
          re.selectionStart = enclosing.openIdx;
          re.selectionEnd = enclosing.openIdx + inside.length;
        } else {
          var targetStart = s;
          var targetEnd = e;
          if (s === e) {
            var lineStart = val.lastIndexOf('\n', Math.max(0, s - 1)) + 1;
            var lineEnd = val.indexOf('\n', s);
            if (lineEnd === -1) lineEnd = val.length;
            targetStart = lineStart;
            targetEnd = lineEnd;
          }
          var blockText = val.slice(targetStart, targetEnd);
          var wrapped = !blockText.trim()
            ? '<!-- Hidden note -->'
            : (blockText.indexOf('\n') !== -1 || /<\/?(?:h[1-6]|p|div|ul|ol|blockquote|pre|table)\b/i.test(blockText)
              ? '<!--\n' + blockText.replace(/^\n+|\n+$/g, '') + '\n-->'
              : '<!-- ' + blockText.trim() + ' -->');
          re.value = val.slice(0, targetStart) + wrapped + val.slice(targetEnd);
          re.focus();
          re.selectionStart = targetStart;
          re.selectionEnd = targetStart + wrapped.length;
        }
      }
      savedRawSelection = { start: re.selectionStart, end: re.selectionEnd };
      handoutDraftContent = String(re.value || '').replace(/\r\n?/g, '\n');
      handoutIsDirty = true;
      handoutFileUnsaved = true;
      recordHandoutHistoryDiscrete(handoutDraftContent);
      syncCodeEditorHighlight(re);
      syncHandoutVisibilityButtonState();
      updateHandoutMetaLine();
    }

    function applyVisualTableCommand(cmd) {
      var ve = document.getElementById('ho-visual-editor');
      if (!ve) return;
      var ctx = getActiveVisualTableContext(ve);
      if (!ctx) {
        showToast('Place the cursor inside a table cell first.', true);
        return;
      }
      flushHandoutTypingUndo();
      var table = ctx.table;
      var row = ctx.row;
      var cell = ctx.cell;

      if (cmd === 'tbl-add-row') {
        var colCount = Math.max(1, row.cells.length);
        var newRow = document.createElement('tr');
        for (var ci = 0; ci < colCount; ci++) {
          var td = document.createElement('td');
          td.innerHTML = '<br>';
          newRow.appendChild(td);
        }
        var inThead = row.parentElement && row.parentElement.tagName === 'THEAD';
        if (inThead) {
          var tbody = table.querySelector('tbody');
          if (!tbody) {
            tbody = document.createElement('tbody');
            table.appendChild(tbody);
          }
          tbody.insertBefore(newRow, tbody.firstChild);
        } else if (row.parentElement) {
          row.parentElement.insertBefore(newRow, row.nextSibling);
        }
        if (newRow.firstElementChild) placeVisualCursorInElement(ve, newRow.firstElementChild);
      } else if (cmd === 'tbl-del-row') {
        var nextFocusCell = null;
        var nextRow = row.nextElementSibling || row.previousElementSibling;
        if (!nextRow && row.parentElement && row.parentElement.tagName === 'THEAD') {
          var tb = table.querySelector('tbody');
          if (tb && tb.rows.length) nextRow = tb.rows[0];
        } else if (!nextRow && row.parentElement && row.parentElement.tagName === 'TBODY') {
          var thd = table.querySelector('thead');
          if (thd && thd.rows.length) nextRow = thd.rows[thd.rows.length - 1];
        }
        var cIdx = Math.max(0, cell.cellIndex);
        if (row.parentNode) row.parentNode.removeChild(row);
        if (!table.querySelector('tr')) {
          var wrap = table.parentElement && table.parentElement.classList.contains('handout-table-wrap') ? table.parentElement : table;
          if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        } else if (nextRow && nextRow.cells.length) {
          nextFocusCell = nextRow.cells[Math.min(cIdx, nextRow.cells.length - 1)];
          if (nextFocusCell) placeVisualCursorInElement(ve, nextFocusCell);
        }
      } else if (cmd === 'tbl-add-col') {
        var targetIdx = Math.max(0, cell.cellIndex);
        var allRows = table.querySelectorAll('tr');
        var focusAdded = null;
        for (var ri = 0; ri < allRows.length; ri++) {
          var rEl = allRows[ri];
          var isHeaderRow = (rEl.parentElement && rEl.parentElement.tagName === 'THEAD') || Boolean(rEl.querySelector('th'));
          var newCell = document.createElement(isHeaderRow ? 'th' : 'td');
          newCell.innerHTML = isHeaderRow ? ('Header ' + (rEl.cells.length + 1)) : '<br>';
          var refCell = rEl.cells[targetIdx + 1] || null;
          rEl.insertBefore(newCell, refCell);
          if (rEl === row) focusAdded = newCell;
        }
        if (focusAdded) placeVisualCursorInElement(ve, focusAdded);
      } else if (cmd === 'tbl-del-col') {
        var delIdx = Math.max(0, cell.cellIndex);
        var rowsAll = table.querySelectorAll('tr');
        for (var ri2 = 0; ri2 < rowsAll.length; ri2++) {
          var rItem = rowsAll[ri2];
          if (delIdx < rItem.cells.length) {
            rItem.removeChild(rItem.cells[delIdx]);
          }
        }
        if (!table.querySelector('td, th')) {
          var tblWrap = table.parentElement && table.parentElement.classList.contains('handout-table-wrap') ? table.parentElement : table;
          if (tblWrap.parentNode) tblWrap.parentNode.removeChild(tblWrap);
        } else if (row.cells.length) {
          var adj = row.cells[Math.min(delIdx, row.cells.length - 1)];
          if (adj) placeVisualCursorInElement(ve, adj);
        }
      } else if (cmd === 'tbl-del') {
        var outer = table.parentElement && table.parentElement.classList.contains('handout-table-wrap') ? table.parentElement : table;
        var nextEl = outer.nextElementSibling || outer.previousElementSibling;
        if (outer.parentNode) outer.parentNode.removeChild(outer);
        if (nextEl && ve.contains(nextEl)) {
          placeVisualCursorInElement(ve, nextEl);
        } else {
          ve.focus();
        }
      }

      handoutIsDirty = true;
      handoutFileUnsaved = true;
      handoutEditModified = true;
      captureHandoutDraftFromDom();
      recordHandoutHistoryDiscrete(handoutDraftContent);
      applyHeadingCollapseState(ve);
      syncHandoutTableToolsState();
      syncHandoutVisibilityButtonState();
      updateHandoutMetaLine();
    }

    function applyHandoutFormat(cmd) {
      if (cmd === 'undo') { closeHandoutTablePopover(); performHandoutUndo(); return; }
      if (cmd === 'redo') { closeHandoutTablePopover(); performHandoutRedo(); return; }
      if (cmd === 'toggle-hidden') { closeHandoutTablePopover(); toggleHandoutSelectionVisibility(); return; }
      if (cmd === 'link') { closeHandoutTablePopover(); openHandoutInsertModal(); return; }
      if (cmd === 'table') { toggleHandoutTablePopover(); return; }
      closeHandoutTablePopover();
      if (cmd === 'tbl-add-row' || cmd === 'tbl-del-row' || cmd === 'tbl-add-col' || cmd === 'tbl-del-col' || cmd === 'tbl-del') {
        applyVisualTableCommand(cmd);
        return;
      }

      if (handoutEditorMode === 'edit' || handoutEditorMode === 'visual') {
        var ve = document.getElementById('ho-visual-editor');
        if (!ve) return;
        flushHandoutTypingUndo();
        restoreVisualRange(ve);
        try { document.execCommand('styleWithCSS', false, false); } catch (e) {}
        if (cmd === 'h1' || cmd === 'h2' || cmd === 'h3' || cmd === 'h4' || cmd === 'p') {
          document.execCommand('formatBlock', false, '<' + cmd.toUpperCase() + '>');
        } else if (cmd === 'bold') {
          document.execCommand('bold', false, null);
        } else if (cmd === 'italic') {
          document.execCommand('italic', false, null);
        } else if (cmd === 'strike') {
          document.execCommand('strikeThrough', false, null);
        } else if (cmd === 'ul') {
          document.execCommand('insertUnorderedList', false, null);
        } else if (cmd === 'ol') {
          document.execCommand('insertOrderedList', false, null);
        } else if (cmd === 'quote') {
          var selQ = window.getSelection ? window.getSelection() : null;
          var txtQ = selQ ? selQ.toString() : '';
          if (!txtQ) {
            insertHtmlAtVisualCursor(ve, '<blockquote><p>Quote</p></blockquote>');
          } else {
            document.execCommand('formatBlock', false, '<BLOCKQUOTE>');
          }
        } else if (cmd === 'code') {
          var selC = window.getSelection ? window.getSelection() : null;
          var txtC = selC ? selC.toString() : '';
          var codeHtml = (txtC.indexOf('\n') !== -1 || !txtC)
            ? '<pre><code>' + escapeHoText(txtC || 'code') + '</code></pre>'
            : '<code>' + escapeHoText(txtC) + '</code>';
          insertHtmlAtVisualCursor(ve, codeHtml);
        } else if (cmd === 'hr') {
          insertHtmlAtVisualCursor(ve, '<hr>');
        }
        handoutIsDirty = true;
        handoutFileUnsaved = true;
        handoutEditModified = true;
        captureHandoutDraftFromDom();
        recordHandoutHistoryDiscrete(handoutDraftContent);
        applyHeadingCollapseState(ve);
        syncHandoutTableToolsState();
        syncHandoutVisibilityButtonState();
        updateHandoutMetaLine();
        return;
      }

      var re = document.getElementById('ho-raw-editor');
      if (!re) return;
      flushHandoutTypingUndo();
      var s = re.selectionStart || 0;
      var e = re.selectionEnd || 0;
      var val = re.value;
      var selected = val.slice(s, e);
      var replacement = selected;
      var caretOffset = 0;

      if (cmd === 'h1') { replacement = '<h1>' + (selected || 'Heading') + '</h1>'; }
      else if (cmd === 'h2') { replacement = '<h2>' + (selected || 'Heading') + '</h2>'; }
      else if (cmd === 'h3') { replacement = '<h3>' + (selected || 'Heading') + '</h3>'; }
      else if (cmd === 'h4') { replacement = '<h4>' + (selected || 'Heading') + '</h4>'; }
      else if (cmd === 'p') { replacement = '<p>' + (selected || 'Paragraph') + '</p>'; }
      else if (cmd === 'bold') { replacement = '<strong>' + (selected || 'bold') + '</strong>'; }
      else if (cmd === 'italic') { replacement = '<em>' + (selected || 'italic') + '</em>'; }
      else if (cmd === 'strike') { replacement = '<del>' + (selected || 'text') + '</del>'; }
      else if (cmd === 'ul') {
        replacement = '<ul>\n' + (selected || 'Item').split('\n').map(function (l) { return '  <li>' + l + '</li>'; }).join('\n') + '\n</ul>';
      } else if (cmd === 'ol') {
        replacement = '<ol>\n' + (selected || 'Item').split('\n').map(function (l) { return '  <li>' + l + '</li>'; }).join('\n') + '\n</ol>';
      } else if (cmd === 'quote') {
        replacement = '<blockquote>\n  <p>' + (selected || 'Quote') + '</p>\n</blockquote>';
      } else if (cmd === 'code') {
        replacement = selected.indexOf('\n') !== -1
          ? '<pre><code>' + escapeHoText(selected) + '</code></pre>'
          : '<code>' + escapeHoText(selected || 'code') + '</code>';
      } else if (cmd === 'hr') {
        replacement = '\n<hr>\n';
      }
      caretOffset = replacement.length;
      re.value = val.slice(0, s) + replacement + val.slice(e);
      re.focus();
      re.selectionStart = re.selectionEnd = s + caretOffset;
      savedRawSelection = { start: re.selectionStart, end: re.selectionEnd };
      handoutDraftContent = String(re.value || '').replace(/\r\n?/g, '\n');
      handoutIsDirty = true;
      handoutFileUnsaved = true;
      recordHandoutHistoryDiscrete(handoutDraftContent);
      syncCodeEditorHighlight(re);
      syncHandoutVisibilityButtonState();
      updateHandoutMetaLine();
    }

    async function loadHandoutFromFile(file, optionalHandle) {
      if (!file) return;
      if (H && H.isSupportedHandoutFile && !H.isSupportedHandoutFile(file)) {
        showToast('Select a .handout or .html file.', true);
        return;
      }
      try {
        var text = await file.text();
        var apiOpen = getHandoutsApi();
        var maxLen = (apiOpen && apiOpen.MAX_CONTENT_LENGTH) ? apiOpen.MAX_CONTENT_LENGTH : 250000;
        if (text.length > maxLen) {
          showToast('Handout exceeds the 250 KB size limit.', true);
          return;
        }
        var cleanHtml = sanitizeHandoutHtmlForSave(text);
        handoutDraftFilename = normalizeHoFilename(file.name);
        handoutDraftContent = cleanHtml;
        handoutFileHandle = optionalHandle || null;
        handoutIsDirty = true;
        handoutFileUnsaved = false;
        handoutEditModified = false;
        resetHandoutHistory(cleanHtml);
        renderHandoutsDrawer();
        showToast('Opened ' + handoutDraftFilename + ' — click Post to share with players.');
      } catch (err) {
        showToast((err && err.message) || 'Could not open handout file.', true);
      }
    }

    function renderHandoutsDrawer() {
      var drawer = document.getElementById('handouts-drawer');
      if (!drawer) return;
      drawer.classList.toggle('hidden', !handoutsDrawerOpen);
      if (!handoutsDrawerOpen) return;

      if (!isDm) {
        var ho = state.handout;
        var hasContent = Boolean(ho && ho.content && ho.content.trim());
        var bodyHtml = hasContent
          ? '<article class="handouts-viewer handout-prose">' + renderHandoutSafeHtml(ho.content) + '</article>'
          : '<div class="handouts-empty">' +
              SVG.file +
              '<div class="handouts-empty-title">No Handout Shared Yet</div>' +
              '<div class="handouts-empty-desc">When the DM posts a handout, it will appear here automatically.</div>' +
            '</div>';
        drawer.innerHTML =
          '<div class="handouts-drawer-head">' +
          '  <button id="handouts-drawer-close" type="button" class="btn ghost icon sm" style="width:22px;height:22px;padding:0;flex-shrink:0" title="Close Handout" aria-label="Close Handout">' + SVG.x + '</button>' +
          '  <div class="handouts-head-title-row">' +
          '    <span class="font-display handouts-head-title">Handout</span>' +
          '    <span id="ho-meta-line" class="handouts-meta-line"></span>' +
          '  </div>' +
          '</div>' +
          '<div class="handouts-drawer-body">' + bodyHtml + '</div>';
        updateHandoutMetaLine();
        var viewerEl = drawer.querySelector('.handouts-viewer');
        if (viewerEl) {
          bindCollapsibleHeadings(viewerEl, false);
          bindMediaLinkInteractions(viewerEl);
        }
        document.getElementById('handouts-drawer-close').addEventListener('click', function () {
          setHandoutsDrawerOpen(false);
        });
        return;
      }

      var isViewMode = handoutEditorMode === 'view';
      var isEditMode = handoutEditorMode === 'edit' || handoutEditorMode === 'visual';
      var isCodeMode = handoutEditorMode === 'code' || handoutEditorMode === 'markdown';

      var bodyHtml = '';
      if (isViewMode) {
        var hasContent = Boolean(handoutDraftContent && handoutDraftContent.trim());
        bodyHtml = hasContent
          ? '<article class="handouts-viewer handout-prose">' + renderHandoutSafeHtml(handoutDraftContent) + '</article>'
          : '<div class="handouts-empty">' +
            '  <div class="handouts-empty-title font-display">Empty Handout</div>' +
            '  <div class="handouts-empty-desc">There is no content in this handout yet. Switch to Edit or Code to start writing.</div>' +
            '</div>';
      } else if (isEditMode) {
        bodyHtml = '<div id="ho-visual-editor" class="handouts-visual-editor handout-prose" contenteditable="true" data-placeholder="Write your handout here..."></div>';
      } else {
        bodyHtml =
          '<div class="handouts-code-editor-wrap">' +
          '  <pre id="ho-code-highlight" class="handouts-code-highlight" aria-hidden="true"><code id="ho-code-highlight-inner"></code></pre>' +
          '  <textarea id="ho-raw-editor" class="handouts-code-input" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" placeholder="&lt;h1&gt;Handout Title&lt;/h1&gt;&#10;&lt;p&gt;Write your handout in HTML...&lt;/p&gt;"></textarea>' +
          '</div>';
      }

      var tableCtxToolsHtml = isEditMode ? (
        '  <button type="button" class="handouts-tb-btn js-ho-fmt js-ho-tbl-ctx" data-cmd="tbl-add-row" title="Add row below" disabled>+Row</button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt js-ho-tbl-ctx" data-cmd="tbl-del-row" title="Delete current row" disabled>-Row</button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt js-ho-tbl-ctx" data-cmd="tbl-add-col" title="Add column right" disabled>+Col</button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt js-ho-tbl-ctx" data-cmd="tbl-del-col" title="Delete current column" disabled>-Col</button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt js-ho-tbl-ctx" data-cmd="tbl-del" title="Delete table" disabled>&times;Tbl</button>'
      ) : '';

      var toolbarHtml = isViewMode ? '' : (
        '<div class="handouts-toolbar" role="toolbar" aria-label="Formatting tools">' +
        '  <button id="ho-undo-btn" type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="undo" title="Undo (Ctrl+Z)" disabled>' + SVG.undo + '</button>' +
        '  <button id="ho-redo-btn" type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="redo" title="Redo (Ctrl+Y)" disabled>' + SVG.redo + '</button>' +
        '  <span class="handouts-tb-sep" aria-hidden="true"></span>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="h1" title="Heading 1">H1</button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="h2" title="Heading 2">H2</button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="h3" title="Heading 3">H3</button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="h4" title="Heading 4">H4</button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="p" title="Paragraph">P</button>' +
        '  <span class="handouts-tb-sep" aria-hidden="true"></span>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="bold" title="Bold"><strong>B</strong></button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="italic" title="Italic"><em>I</em></button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="strike" title="Strikethrough"><del>S</del></button>' +
        '  <span class="handouts-tb-sep" aria-hidden="true"></span>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="ul" title="Bullet List">&bull; List</button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="ol" title="Numbered List">1. List</button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="quote" title="Blockquote">&ldquo;Quote</button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="code" title="Code">&lt;/&gt;</button>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="hr" title="Horizontal Rule">&mdash;</button>' +
        '  <span class="handouts-tb-sep" aria-hidden="true"></span>' +
        '  <button type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="link" title="Insert Link">Link</button>' +
        '  <button id="ho-vis-btn" type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="toggle-hidden" title="Hide/Reveal block for players (comment/uncomment)">' + SVG.eyeOff + '</button>' +
        '  <span class="handouts-tb-sep" aria-hidden="true"></span>' +
        '  <button id="ho-tbl-btn" type="button" class="handouts-tb-btn js-ho-fmt" data-cmd="table" title="Insert Table" aria-haspopup="true" aria-expanded="false">Table</button>' +
        tableCtxToolsHtml +
        '</div>'
      );

      drawer.innerHTML =
        '<div class="handouts-drawer-head">' +
        '  <button id="handouts-drawer-close" type="button" class="btn ghost icon sm" style="width:22px;height:22px;padding:0;flex-shrink:0" title="Close Handout" aria-label="Close Handout">' + SVG.x + '</button>' +
        '  <div class="handouts-head-title-row">' +
        '    <span class="font-display handouts-head-title">Handout</span>' +
        '    <span id="ho-meta-line" class="handouts-meta-line"></span>' +
        '  </div>' +
        '</div>' +
        '<div class="handouts-action-bar">' +
        '  <div class="handouts-file-actions">' +
        '    <button id="ho-open-btn" type="button" class="btn sm surface" title="Open a .handout or .html file">' + SVG.upload + '<span>Open</span></button>' +
        '    <input id="ho-file-input" type="file" accept=".handout,.html,text/html" class="hidden">' +
        '    <button id="ho-save-btn" type="button" class="btn sm surface" title="Post handout to players">' + SVG.check + '<span>Post</span></button>' +
        '    <button id="ho-save-as-btn" type="button" class="btn sm surface" title="Save a copy as .handout or .html">' + SVG.download + '<span>Save as</span></button>' +
        '  </div>' +
        '  <div class="seg-toggle is-compact" role="group" aria-label="Editor mode">' +
        '    <button id="ho-mode-view" type="button" class="' + (isViewMode ? 'active' : '') + '">View</button>' +
        '    <button id="ho-mode-edit" type="button" class="' + (isEditMode ? 'active' : '') + '">Edit</button>' +
        '    <button id="ho-mode-code" type="button" class="' + (isCodeMode ? 'active' : '') + '">Code</button>' +
        '  </div>' +
        '</div>' +
        toolbarHtml +
        '<div class="handouts-drawer-body">' + bodyHtml + '</div>';

      updateHandoutMetaLine();

      if (isViewMode) {
        var dmViewerEl = drawer.querySelector('.handouts-viewer');
        if (dmViewerEl) {
          bindCollapsibleHeadings(dmViewerEl, false);
          bindMediaLinkInteractions(dmViewerEl);
        }
      } else if (isEditMode) {
        var ve = document.getElementById('ho-visual-editor');
        if (ve) {
          handoutEditModified = false;
          ve.innerHTML = handoutDraftContent ? renderHandoutSafeHtml(handoutDraftContent, true) : '';
          bindCollapsibleHeadings(ve, true);
          bindMediaLinkInteractions(ve);
          var syncVisual = function () {
            handoutIsDirty = true;
            handoutFileUnsaved = true;
            handoutEditModified = true;
            handoutDraftContent = extractHandoutHtml(ve);
            recordHandoutHistoryTyping(handoutDraftContent);
            applyHeadingCollapseState(ve);
            saveVisualRangeFromDom();
            syncHandoutTableToolsState();
            syncHandoutVisibilityButtonState();
            updateHandoutMetaLine();
          };
          var trackVisualSelection = function () {
            saveVisualRangeFromDom();
            syncHandoutTableToolsState();
            syncHandoutVisibilityButtonState();
          };
          ve.addEventListener('input', syncVisual);
          ve.addEventListener('keyup', trackVisualSelection);
          ve.addEventListener('mouseup', trackVisualSelection);
          ve.addEventListener('pointerup', trackVisualSelection);
          ve.addEventListener('mousedown', function (ev) {
            var rev = ev.target && ev.target.closest ? ev.target.closest('.js-ho-reveal-block') : null;
            if (rev) {
              ev.preventDefault();
            }
          });
          ve.addEventListener('click', function (ev) {
            closeHandoutTablePopover();
            var revBtn = ev.target && ev.target.closest ? ev.target.closest('.js-ho-reveal-block') : null;
            if (revBtn) {
              ev.preventDefault();
              ev.stopPropagation();
              var blockEl = revBtn.closest ? revBtn.closest('.handout-hidden-block') : null;
              if (blockEl && ve.contains(blockEl)) {
                revealHiddenBlockInEditor(ve, blockEl);
              }
              return;
            }
            trackVisualSelection();
          });
          ve.addEventListener('focus', trackVisualSelection);
          ve.addEventListener('keydown', function (ev) {
            if (ev.key === 'Escape') {
              closeHandoutTablePopover();
              return;
            }
            if ((ev.ctrlKey || ev.metaKey) && !ev.altKey) {
              var kLow = String(ev.key || '').toLowerCase();
              if (kLow === 'z') {
                ev.preventDefault();
                if (ev.shiftKey) performHandoutRedo();
                else performHandoutUndo();
                return;
              }
              if (kLow === 'y' && !ev.shiftKey) {
                ev.preventDefault();
                performHandoutRedo();
                return;
              }
            }
            if (ev.key === 'Tab') {
              var tblCtx = getActiveVisualTableContext(ve);
              if (tblCtx) {
                ev.preventDefault();
                var cells = Array.prototype.slice.call(tblCtx.table.querySelectorAll('th, td'));
                var idx = cells.indexOf(tblCtx.cell);
                if (idx !== -1) {
                  var nextIdx = ev.shiftKey ? idx - 1 : idx + 1;
                  if (nextIdx >= 0 && nextIdx < cells.length) {
                    placeVisualCursorInElement(ve, cells[nextIdx]);
                    syncHandoutTableToolsState();
                  } else if (!ev.shiftKey && idx === cells.length - 1) {
                    applyVisualTableCommand('tbl-add-row');
                  }
                }
              }
            }
          });
          ve.addEventListener('blur', function () {
            saveVisualRangeFromDom();
            if (handoutEditModified) {
              handoutDraftContent = extractHandoutHtml(ve);
            }
            flushHandoutTypingUndo();
          });
          ve.addEventListener('paste', function (ev) {
            var cb = ev.clipboardData || window.clipboardData;
            if (cb && typeof cb.getData === 'function') {
              var pastedHtml = cb.getData('text/html');
              if (pastedHtml) {
                ev.preventDefault();
                flushHandoutTypingUndo();
                var safePasted = renderHandoutSafeHtml(pastedHtml, true);
                if (safePasted) {
                  insertHtmlAtVisualCursor(ve, safePasted);
                }
                handoutIsDirty = true;
                handoutFileUnsaved = true;
                handoutEditModified = true;
                handoutDraftContent = extractHandoutHtml(ve);
                recordHandoutHistoryDiscrete(handoutDraftContent);
                applyHeadingCollapseState(ve);
                saveVisualRangeFromDom();
                syncHandoutTableToolsState();
                syncHandoutVisibilityButtonState();
                updateHandoutMetaLine();
                return;
              }
            }
            setTimeout(syncVisual, 0);
          });
          syncHandoutTableToolsState();
          syncHandoutVisibilityButtonState();
          syncHandoutUndoButtons();
        }
      } else {
        var re = document.getElementById('ho-raw-editor');
        var preHighlight = document.getElementById('ho-code-highlight');
        if (re) {
          re.value = String(handoutDraftContent == null ? '' : handoutDraftContent).replace(/\r\n?/g, '\n');
          syncCodeEditorHighlight(re);
          var trackRawSelection = function () {
            savedRawSelection = {
              start: typeof re.selectionStart === 'number' ? re.selectionStart : 0,
              end: typeof re.selectionEnd === 'number' ? re.selectionEnd : 0,
            };
            syncHandoutVisibilityButtonState();
          };
          re.addEventListener('input', function () {
            handoutDraftContent = re.value;
            handoutIsDirty = true;
            handoutFileUnsaved = true;
            recordHandoutHistoryTyping(handoutDraftContent);
            trackRawSelection();
            syncCodeEditorHighlight(re);
            updateHandoutMetaLine();
          });
          re.addEventListener('scroll', function () {
            if (preHighlight) {
              preHighlight.scrollTop = re.scrollTop;
              preHighlight.scrollLeft = re.scrollLeft;
            }
          });
          re.addEventListener('keydown', function (ev) {
            if (ev.key === 'Escape') {
              closeHandoutTablePopover();
              return;
            }
            if ((ev.ctrlKey || ev.metaKey) && !ev.altKey) {
              var kLow2 = String(ev.key || '').toLowerCase();
              if (kLow2 === 'z') {
                ev.preventDefault();
                if (ev.shiftKey) performHandoutRedo();
                else performHandoutUndo();
                return;
              }
              if (kLow2 === 'y' && !ev.shiftKey) {
                ev.preventDefault();
                performHandoutRedo();
                return;
              }
            }
            if (ev.key === 'Tab') {
              ev.preventDefault();
              flushHandoutTypingUndo();
              var ts = typeof re.selectionStart === 'number' ? re.selectionStart : 0;
              var te = typeof re.selectionEnd === 'number' ? re.selectionEnd : ts;
              re.value = re.value.slice(0, ts) + '  ' + re.value.slice(te);
              re.selectionStart = re.selectionEnd = ts + 2;
              savedRawSelection = { start: re.selectionStart, end: re.selectionEnd };
              handoutDraftContent = re.value;
              handoutIsDirty = true;
              handoutFileUnsaved = true;
              recordHandoutHistoryDiscrete(handoutDraftContent);
              syncCodeEditorHighlight(re);
              syncHandoutVisibilityButtonState();
              updateHandoutMetaLine();
            }
          });
          re.addEventListener('keyup', trackRawSelection);
          re.addEventListener('mouseup', trackRawSelection);
          re.addEventListener('select', trackRawSelection);
          re.addEventListener('focus', function () {
            closeHandoutTablePopover();
            trackRawSelection();
          });
          re.addEventListener('blur', function () {
            trackRawSelection();
            handoutDraftContent = re.value;
            flushHandoutTypingUndo();
          });
          syncHandoutVisibilityButtonState();
          syncHandoutUndoButtons();
        }
      }

      if (isDm && drawer.dataset.vttDropLinkBound !== '1') {
        drawer.dataset.vttDropLinkBound = '1';
        var stripFileExtension = function (str) {
          var s = String(str || '').trim();
          if (!s) return '';
          var noQuery = s.replace(/[?#].*$/, '');
          var stripped = noQuery.replace(/\.[a-zA-Z0-9]{1,8}$/, '');
          return stripped || s;
        };

        var insertDroppedHandoutLink = function (label, url, mediaKind, targetRange) {
          var safeUrl = localSanitizeLinkUrl(url);
          if (!safeUrl) return false;
          var cleanLabel = String(label || safeUrl).replace(/[\r\n]+/g, ' ').trim() || 'file';
          cleanLabel = stripFileExtension(cleanLabel) || cleanLabel;
          var mediaAttr = mediaKind ? ' data-media-kind="' + mediaKind + '"' : '';
          var targetAttr = /^https?:/i.test(safeUrl) ? ' target="_blank" rel="noopener noreferrer"' : '';
          if (handoutEditorMode === 'edit' || handoutEditorMode === 'visual') {
            var veCur = document.getElementById('ho-visual-editor');
            if (veCur) {
              flushHandoutTypingUndo();
              var htmlSnippet = '<a href="' + escapeHoAttr(safeUrl) + '"' + targetAttr + mediaAttr + '>' + escapeHoText(cleanLabel) + '</a>&nbsp;';
              var inserted = insertHtmlAtVisualCursor(veCur, htmlSnippet, targetRange);
              if (!inserted) {
                var pWrap = document.createElement('p');
                pWrap.innerHTML = htmlSnippet;
                veCur.appendChild(pWrap);
              }
              handoutIsDirty = true;
              handoutFileUnsaved = true;
              handoutEditModified = true;
              handoutDraftContent = extractHandoutHtml(veCur);
              recordHandoutHistoryDiscrete(handoutDraftContent);
              applyHeadingCollapseState(veCur);
              syncHandoutVisibilityButtonState();
              updateHandoutMetaLine();
              return true;
            }
          } else if (handoutEditorMode === 'code' || handoutEditorMode === 'markdown') {
            var reCur = document.getElementById('ho-raw-editor');
            if (reCur) {
              flushHandoutTypingUndo();
              var snippet = '<a href="' + escapeHoAttr(safeUrl) + '"' + mediaAttr + '>' + escapeHoText(cleanLabel) + '</a> ';
              var st = typeof reCur.selectionStart === 'number' ? reCur.selectionStart : (savedRawSelection ? savedRawSelection.start : reCur.value.length);
              var en = typeof reCur.selectionEnd === 'number' ? reCur.selectionEnd : st;
              reCur.value = reCur.value.slice(0, st) + snippet + reCur.value.slice(en);
              reCur.focus();
              reCur.selectionStart = reCur.selectionEnd = st + snippet.length;
              savedRawSelection = { start: reCur.selectionStart, end: reCur.selectionEnd };
              handoutDraftContent = String(reCur.value || '').replace(/\r\n?/g, '\n');
              handoutIsDirty = true;
              handoutFileUnsaved = true;
              recordHandoutHistoryDiscrete(handoutDraftContent);
              syncCodeEditorHighlight(reCur);
              syncHandoutVisibilityButtonState();
              updateHandoutMetaLine();
              return true;
            }
          } else {
            flushHandoutTypingUndo();
            var viewSnippet = '<p><a href="' + escapeHoAttr(safeUrl) + '"' + mediaAttr + '>' + escapeHoText(cleanLabel) + '</a></p>';
            var existingDraft = String(handoutDraftContent || '');
            handoutDraftContent = existingDraft ? (existingDraft.replace(/\s+$/, '') + '\n' + viewSnippet) : viewSnippet;
            handoutIsDirty = true;
            handoutFileUnsaved = true;
            recordHandoutHistoryDiscrete(handoutDraftContent);
            renderHandoutsDrawer();
            return true;
          }
          return false;
        };

        var extractDroppedHandoutLinks = function (dt) {
          var links = [];
          if (!dt) return links;
          if (dt.files && dt.files.length) {
            for (var fi = 0; fi < dt.files.length; fi++) {
              var f = dt.files[fi];
              var fName = f.name || 'file';
              var kind = detectClientMediaKind(fName, String(f.type || '').indexOf('pdf') !== -1 ? 'pdf' : (String(f.type || '').indexOf('image/') === 0 ? 'image' : ''), fName);
              var blobUrl = URL.createObjectURL(f);
              var displayTitle = stripFileExtension(fName) || fName;
              localBlobMetaByUrl.set(blobUrl, { title: displayTitle, mediaType: kind || '', file: f });
              links.push({ label: displayTitle, url: blobUrl, mediaKind: kind, isLocalBrowserLimit: true });
            }
            return links;
          }
          var html = '';
          try { html = dt.getData('text/html') || ''; } catch (e) {}
          if (html && typeof DOMParser !== 'undefined') {
            try {
              var doc = new DOMParser().parseFromString(html, 'text/html');
              var aNodes = doc.querySelectorAll('a[href]');
              for (var ai = 0; ai < aNodes.length; ai++) {
                var aHref = (aNodes[ai].getAttribute('href') || '').trim();
                var aText = (aNodes[ai].textContent || '').trim();
                if (localSanitizeLinkUrl(aHref)) {
                  var aKind = detectClientMediaKind(aHref, '', aText);
                  var aLabel = aText || (global.VTT_LIGHTBOX ? global.VTT_LIGHTBOX.extractFilenameFromUrl(aHref) : aHref);
                  aLabel = stripFileExtension(aLabel) || aLabel;
                  links.push({ label: aLabel, url: aHref, mediaKind: aKind, isLocalBrowserLimit: false });
                }
              }
              if (!links.length) {
                var imgNodes = doc.querySelectorAll('img[src]');
                for (var ii = 0; ii < imgNodes.length; ii++) {
                  var iSrc = (imgNodes[ii].getAttribute('src') || '').trim();
                  if (localSanitizeLinkUrl(iSrc)) {
                    var iAlt = (imgNodes[ii].getAttribute('alt') || '').trim();
                    var iLabel = iAlt || (global.VTT_LIGHTBOX ? global.VTT_LIGHTBOX.extractFilenameFromUrl(iSrc) : iSrc);
                    iLabel = stripFileExtension(iLabel) || iLabel;
                    links.push({ label: iLabel, url: iSrc, mediaKind: 'image', isLocalBrowserLimit: false });
                  }
                }
              }
            } catch (e) {}
          }
          if (!links.length) {
            var uriList = '';
            try { uriList = dt.getData('text/uri-list') || ''; } catch (e) {}
            if (uriList) {
              uriList.split(/\r?\n/).forEach(function (line) {
                var u = line.trim();
                if (!u || u.charAt(0) === '#') return;
                if (localSanitizeLinkUrl(u)) {
                  var uLabel = global.VTT_LIGHTBOX ? global.VTT_LIGHTBOX.extractFilenameFromUrl(u) : u;
                  uLabel = stripFileExtension(uLabel) || uLabel;
                  links.push({ label: uLabel, url: u, mediaKind: detectClientMediaKind(u, '', uLabel), isLocalBrowserLimit: false });
                }
              });
            }
          }
          if (!links.length) {
            var plain = '';
            try { plain = (dt.getData('text/plain') || '').trim(); } catch (e) {}
            if (plain && plain.indexOf('\n') === -1 && localSanitizeLinkUrl(plain)) {
              var pLabel = global.VTT_LIGHTBOX ? global.VTT_LIGHTBOX.extractFilenameFromUrl(plain) : plain;
              pLabel = stripFileExtension(pLabel) || pLabel;
              links.push({ label: pLabel, url: plain, mediaKind: detectClientMediaKind(plain, '', pLabel), isLocalBrowserLimit: false });
            }
          }
          return links;
        };

        drawer.addEventListener('dragover', function (e) {
          if (!isDm || !handoutsDrawerOpen) return;
          var dt = e.dataTransfer;
          if (!dt) return;
          var types = Array.from(dt.types || []);
          if (types.indexOf('Files') === -1 && types.indexOf('text/uri-list') === -1 && types.indexOf('text/html') === -1 && types.indexOf('text/plain') === -1) return;
          e.preventDefault();
          e.stopPropagation();
          dt.dropEffect = 'copy';
          drawer.classList.add('is-dragover');

          if (handoutEditorMode === 'edit' || handoutEditorMode === 'visual') {
            var veHover = document.getElementById('ho-visual-editor');
            if (veHover) {
              var hoverRange = getDropCaretRange(e, veHover);
              if (hoverRange) {
                var selHover = window.getSelection ? window.getSelection() : null;
                if (selHover) {
                  try {
                    selHover.removeAllRanges();
                    selHover.addRange(hoverRange);
                    savedVisualRange = hoverRange.cloneRange();
                  } catch (err) {}
                }
              }
            }
          }
        });
        drawer.addEventListener('dragleave', function (e) {
          if (e.relatedTarget && drawer.contains(e.relatedTarget)) return;
          drawer.classList.remove('is-dragover');
        });
        drawer.addEventListener('drop', function (e) {
          if (!isDm || !handoutsDrawerOpen) return;
          drawer.classList.remove('is-dragover');
          var dt = e.dataTransfer;
          var extracted = extractDroppedHandoutLinks(dt);
          if (!extracted.length) return;
          e.preventDefault();
          e.stopPropagation();

          var dropTargetRange = null;
          if (handoutEditorMode === 'edit' || handoutEditorMode === 'visual') {
            var ve = document.getElementById('ho-visual-editor');
            if (ve) {
              dropTargetRange = getDropCaretRange(e, ve);
              if (!dropTargetRange && savedVisualRange && (ve === savedVisualRange.commonAncestorContainer || ve.contains(savedVisualRange.commonAncestorContainer))) {
                dropTargetRange = savedVisualRange.cloneRange();
              }
            }
          }

          var hadLocalLimit = false;
          var addedCount = 0;
          extracted.forEach(function (item) {
            if (insertDroppedHandoutLink(item.label, item.url, item.mediaKind, dropTargetRange)) {
              addedCount++;
              if (item.isLocalBrowserLimit) hadLocalLimit = true;
              dropTargetRange = null;
            }
          });
          if (addedCount) {
            if (hadLocalLimit) {
              showToast('Inserted link. Browser security hides local disk paths, so a session link was created.');
            } else {
              showToast('Inserted ' + addedCount + ' hyperlink' + (addedCount === 1 ? '' : 's') + '.');
            }
          }
        });
      }

      document.getElementById('handouts-drawer-close').addEventListener('click', function () {
        captureHandoutDraftFromDom();
        setHandoutsDrawerOpen(false);
      });
      document.getElementById('ho-save-btn').addEventListener('click', saveAndPublishHandout);
      document.getElementById('ho-save-as-btn').addEventListener('click', saveHandoutAsDirect);

      var fileInp = document.getElementById('ho-file-input');
      if (fileInp) {
        fileInp.addEventListener('change', function (ev) {
          var f = ev.target.files && ev.target.files[0];
          ev.target.value = '';
          if (f) loadHandoutFromFile(f, null);
        });
      }
      document.getElementById('ho-open-btn').addEventListener('click', async function () {
        if (isTopLevelFilePickerAvailable()) {
          try {
            var handles = await window.showOpenFilePicker({
              multiple: false,
              types: [{ description: 'Handout HTML File', accept: { 'text/html': ['.handout', '.html'] } }],
            });
            if (handles && handles[0]) {
              var file = await handles[0].getFile();
              loadHandoutFromFile(file, handles[0]);
              return;
            }
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        if (fileInp) fileInp.click();
      });

      document.getElementById('ho-mode-view').addEventListener('click', function () {
        if (handoutEditorMode === 'view') return;
        flushHandoutTypingUndo();
        captureHandoutDraftFromDom();
        handoutEditModified = false;
        handoutEditorMode = 'view';
        renderHandoutsDrawer();
      });
      document.getElementById('ho-mode-edit').addEventListener('click', function () {
        if (handoutEditorMode === 'edit' || handoutEditorMode === 'visual') return;
        flushHandoutTypingUndo();
        captureHandoutDraftFromDom();
        handoutEditModified = false;
        handoutEditorMode = 'edit';
        renderHandoutsDrawer();
      });
      document.getElementById('ho-mode-code').addEventListener('click', function () {
        if (handoutEditorMode === 'code' || handoutEditorMode === 'markdown') return;
        flushHandoutTypingUndo();
        captureHandoutDraftFromDom();
        handoutEditModified = false;
        handoutEditorMode = 'code';
        renderHandoutsDrawer();
      });

      drawer.querySelectorAll('.js-ho-fmt').forEach(function (btn) {
        btn.addEventListener('mousedown', function (ev) {
          // Keep current selection in contenteditable before running format command
          ev.preventDefault();
        });
        btn.addEventListener('click', function () {
          applyHandoutFormat(btn.getAttribute('data-cmd'));
        });
      });
    }

    function getRoundWord() {
      return state.room && state.room.game === 'D&D' ? 'Round' : 'Turn';
    }

    function getRoundShort() {
      return state.room && state.room.game === 'D&D' ? 'R' : 'T';
    }

    function getInitDieSides() {
      return state.room && state.room.game === 'D&D' ? 20 : 10;
    }

    function syncLeftDrawerRail() {
      var rail = document.getElementById('dm-left-tab-rail');
      var tBtn = document.getElementById('dm-tab-tools');
      var iBtn = document.getElementById('dm-tab-init');
      var aBtn = document.getElementById('dm-tab-ambience');
      if (tBtn) {
        tBtn.classList.toggle('is-active', dmPanelOpen);
        tBtn.setAttribute('aria-expanded', dmPanelOpen ? 'true' : 'false');
        tBtn.setAttribute('aria-selected', dmPanelOpen ? 'true' : 'false');
      }
      if (iBtn) {
        iBtn.classList.toggle('is-active', orderDrawerOpen);
        iBtn.setAttribute('aria-expanded', orderDrawerOpen ? 'true' : 'false');
        iBtn.setAttribute('aria-selected', orderDrawerOpen ? 'true' : 'false');
      }
      if (aBtn) {
        aBtn.classList.toggle('is-active', ambienceDrawerOpen);
        aBtn.setAttribute('aria-expanded', ambienceDrawerOpen ? 'true' : 'false');
        aBtn.setAttribute('aria-selected', ambienceDrawerOpen ? 'true' : 'false');
      }
      if (!rail) return;
      var activeEl = dmPanelOpen
        ? document.getElementById('dm-drawer')
        : (orderDrawerOpen
            ? document.getElementById('order-drawer')
            : (ambienceDrawerOpen ? document.getElementById('ambience-drawer') : null));
      if (activeEl && !activeEl.classList.contains('hidden')) {
        var drW = activeEl.getBoundingClientRect().width || Math.min(isDm ? 440 : 340, window.innerWidth);
        var railW = rail.offsetWidth || 34;
        var maxShift = Math.max(0, window.innerWidth - railW);
        var shift = Math.min(drW, maxShift);
        rail.style.transform = 'translateX(' + Math.round(shift) + 'px)';
        rail.classList.toggle('is-docked-clamped', drW > maxShift);
      } else {
        rail.style.transform = 'translateX(0px)';
        rail.classList.remove('is-docked-clamped');
      }
      if (typeof syncAmbienceRailIndicators === 'function') {
        syncAmbienceRailIndicators();
      }
      if (!isDm && board && typeof board.reportViewportNow === 'function') {
        board.reportViewportNow(0);
      }
    }

    function syncOrderButtons() {
      syncLeftDrawerRail();
    }

    function makeOrderRowFromToken(tok) {
      var isMon = tok.tokenType === 'enemy';
      var modVal = isMon ? String(M.normalizeInitiativeMod ? M.normalizeInitiativeMod(tok.initiativeMod) : (tok.initiativeMod || 1)) : '';
      return {
        tokenId: tok.id,
        name: tok.name,
        tokenType: isMon ? 'enemy' : 'player',
        sizeCells: Number(tok.sizeCells) || 1,
        ownerPlayerId: tok.ownerPlayerId || null,
        modifier: modVal,
        roll: '',
      };
    }

    function syncOrderRowsWithTokens(resetToDefault) {
      var tokens = (state.tokens || []).slice();
      if (resetToDefault || !orderRows.length) {
        tokens.sort(P2P.compareDefaultOrder);
        orderRows = tokens.map(makeOrderRowFromToken);
        if (resetToDefault) {
          orderAutoSortArmed = true;
          orderPendingIds = [];
          orderStatusText = '';
        }
        return;
      }
      var tokenMap = Object.create(null);
      tokens.forEach(function (t) { tokenMap[t.id] = t; });
      var kept = [];
      var seen = Object.create(null);
      orderRows.forEach(function (r) {
        var t = tokenMap[r.tokenId];
        if (!t) return;
        seen[r.tokenId] = true;
        kept.push({
          tokenId: t.id,
          name: t.name,
          tokenType: t.tokenType === 'enemy' ? 'enemy' : 'player',
          sizeCells: Number(t.sizeCells) || 1,
          ownerPlayerId: t.ownerPlayerId || null,
          modifier: r.modifier,
          roll: r.roll,
        });
      });
      var extras = tokens.filter(function (t) { return !seen[t.id]; }).sort(P2P.compareDefaultOrder);
      extras.forEach(function (t) { kept.push(makeOrderRowFromToken(t)); });
      orderRows = kept;
    }

    function parseInitNum(v) {
      if (v === null || v === undefined) return null;
      var s = String(v).trim();
      if (!s) return null;
      var n = Number(s);
      return Number.isFinite(n) ? Math.trunc(n) : null;
    }

    function computeOrderScore(row) {
      var m = parseInitNum(row.modifier);
      var r = parseInitNum(row.roll);
      if (m === null || r === null) return null;
      return m + r;
    }

    function allOrderRowsScored() {
      if (!orderRows.length) return false;
      for (var i = 0; i < orderRows.length; i++) {
        if (computeOrderScore(orderRows[i]) === null) return false;
      }
      return true;
    }

    function sortOrderRowsByInitiative(updateStatusWhenComplete) {
      if (orderRows.length < 2) {
        if (updateStatusWhenComplete && orderAutoSortArmed && allOrderRowsScored()) {
          orderAutoSortArmed = false;
          orderStatusText = 'Order calculated — drag rows to adjust, then press GO!.';
          return true;
        }
        return false;
      }
      var hasAnyScore = orderRows.some(function (r) { return computeOrderScore(r) !== null; });
      if (!hasAnyScore) return false;

      var game = state.room && state.room.game === 'AD&D' ? 'AD&D' : 'D&D';
      var prevIds = orderRows.map(function (r) { return r.tokenId; });
      var sorted = orderRows.slice().sort(function (a, b) {
        var aScore = computeOrderScore(a);
        var bScore = computeOrderScore(b);
        var aHas = aScore !== null;
        var bHas = bScore !== null;
        if (aHas !== bHas) return aHas ? -1 : 1;
        if (!aHas && !bHas) {
          return P2P.compareDefaultOrder(a, b);
        }
        return P2P.compareInitiativeRows(
          {
            score: aScore,
            modifier: parseInitNum(a.modifier) || 0,
            tokenType: a.tokenType,
            sizeCells: a.sizeCells,
            name: a.name,
            tokenId: a.tokenId,
          },
          {
            score: bScore,
            modifier: parseInitNum(b.modifier) || 0,
            tokenType: b.tokenType,
            sizeCells: b.sizeCells,
            name: b.name,
            tokenId: b.tokenId,
          },
          game
        );
      });

      var changed = false;
      for (var i = 0; i < sorted.length; i++) {
        if (sorted[i].tokenId !== prevIds[i]) {
          changed = true;
          break;
        }
      }
      if (changed) orderRows = sorted;

      var becameComplete = false;
      if (updateStatusWhenComplete && orderAutoSortArmed && allOrderRowsScored()) {
        orderAutoSortArmed = false;
        orderStatusText = 'Order calculated — drag rows to adjust, then press GO!.';
        becameComplete = true;
      }
      return changed || becameComplete;
    }

    function maybeAutoSortOrder() {
      return sortOrderRowsByInitiative(true);
    }

    function collectOrderModsMap() {
      var mods = {};
      orderRows.forEach(function (r) {
        var m = parseInitNum(r.modifier);
        if (m !== null) mods[r.tokenId] = m;
      });
      return mods;
    }

    function setDmPanelOpen(next, optTab) {
      if (!isDm) return;
      dmPanelOpen = Boolean(next);
      if (optTab) dmPanelTab = optTab;
      if (dmPanelOpen) {
        if (orderDrawerOpen) {
          orderDrawerOpen = false;
          var ordEl = document.getElementById('order-drawer');
          if (ordEl) ordEl.classList.add('hidden');
        }
        if (ambienceDrawerOpen) {
          ambienceDrawerOpen = false;
          closePlayerSelectMenu();
          var ambEl = document.getElementById('ambience-drawer');
          if (ambEl) ambEl.classList.add('hidden');
        }
      }
      renderDmDrawer();
      syncLeftDrawerRail();
    }

    function setOrderDrawerOpen(next, resetRows) {
      if (!isDm) return;
      orderDrawerOpen = Boolean(next);
      if (orderDrawerOpen) {
        if (dmPanelOpen) {
          dmPanelOpen = false;
          var dmEl = document.getElementById('dm-drawer');
          if (dmEl) dmEl.classList.add('hidden');
        }
        if (ambienceDrawerOpen) {
          ambienceDrawerOpen = false;
          closePlayerSelectMenu();
          var ambEl = document.getElementById('ambience-drawer');
          if (ambEl) ambEl.classList.add('hidden');
        }
        syncOrderRowsWithTokens(Boolean(resetRows));
      }
      var el = document.getElementById('order-drawer');
      if (el) el.classList.toggle('hidden', !orderDrawerOpen);
      if (orderDrawerOpen) renderOrderDrawer();
      syncLeftDrawerRail();
      if (diceOverlay3D && typeof diceOverlay3D.refreshLayout === 'function') {
        diceOverlay3D.refreshLayout();
      }
    }

    var AMB_SVG = {
      play: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
      pause: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
      loop: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
      stop: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>',
      music: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
      musicMuted: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><line x1="3" y1="3" x2="21" y2="21" stroke-width="2.3"/></svg>',
    };
    var playerAmbBlockedToastShown = false;

    function getAmbienceDeckRuntime(snap, idx) {
      if (snap && Array.isArray(snap.decks) && snap.decks[idx]) return snap.decks[idx];
      var empty = AMB && AMB.createEmptyDeck ? AMB.createEmptyDeck(idx) : {
        slot: idx, sourceType: 'none', sourceUrl: '', youtubeId: '', title: '', playing: false, loop: true, positionSec: 0, durationSec: 0, volume: 65,
      };
      return {
        slot: idx,
        state: empty,
        statusText: '',
        isBuffering: false,
        errorText: '',
        autoplayBlocked: false,
        currentPosition: 0,
      };
    }

    function getAmbienceTabRuntime(snap, idx) {
      if (snap && Array.isArray(snap.tabs) && snap.tabs[idx]) return snap.tabs[idx];
      var empty = AMB && AMB.createEmptyTabDeck ? AMB.createEmptyTabDeck(idx) : {
        slot: idx, bound: false, title: '', playing: false, volume: 65,
      };
      return { slot: idx, state: empty, statusText: '', errorText: '' };
    }

    function getAmbienceModeSubtitle(snap) {
      var decks = (snap && Array.isArray(snap.decks)) ? snap.decks : [];
      var tabs = (snap && Array.isArray(snap.tabs)) ? snap.tabs : [];
      var activeCount = 0;
      var playingCount = 0;
      var streamCount = 0;
      var remoteCount = 0;
      var ytCount = 0;
      for (var i = 0; i < decks.length; i++) {
        var st = decks[i] && decks[i].state;
        if (!st || st.sourceType === 'none') continue;
        activeCount += 1;
        if (st.playing) playingCount += 1;
        if (st.sourceType === 'stream') streamCount += 1;
        if (st.sourceType === 'remote') remoteCount += 1;
        if (st.sourceType === 'youtube') ytCount += 1;
      }
      var tabBoundCount = 0;
      for (var j = 0; j < tabs.length; j++) {
        var tst = tabs[j] && tabs[j].state;
        if (!tst || !tst.bound) continue;
        activeCount += 1;
        tabBoundCount += 1;
        streamCount += 1;
        if (tst.playing) playingCount += 1;
      }
      if (!isDm) {
        if (!activeCount) return 'Status: No track loaded';
        return 'Status: ' + (playingCount ? ('Playing (' + playingCount + ')') : 'Paused');
      }
      if (!activeCount) return 'Mode: Idle';
      var activeModes = (streamCount ? 1 : 0) + (remoteCount ? 1 : 0) + (ytCount ? 1 : 0);
      if (activeModes > 1) return 'Mode: Mixed (' + activeCount + ')';
      if (ytCount) return 'Mode: YouTube Sync';
      if (remoteCount) return 'Mode: Remote Sync';
      if (tabBoundCount && streamCount === tabBoundCount) return 'Mode: Tab Stream (' + tabBoundCount + ')';
      return 'Mode: WebRTC Mix';
    }

    function getAmbienceModeBadge(st) {
      if (!st || st.sourceType === 'none') return 'Idle';
      if (st.sourceType === 'youtube') return 'YouTube Audio';
      if (st.sourceType === 'remote') return 'Remote Audio';
      return 'Audio Stream';
    }

    function getAmbienceStatusSlotText(deckRt, peerCount) {
      var st = deckRt && deckRt.state;
      if (deckRt && deckRt.isBuffering) return deckRt.statusText || 'Buffering...';
      if (deckRt && deckRt.statusText) return deckRt.statusText;
      if (!st || st.sourceType === 'none') return 'Paste a URL or pick a file';
      if (st.sourceType === 'stream' && isDm) {
        var peers = peerCount || 0;
        return (st.playing ? 'Streaming' : 'Paused') + ' · ' + peers + ' linked';
      }
      if (st.sourceType === 'remote' && isDm) {
        return st.playing ? 'Playing (Synced)' : 'Paused';
      }
      return st.playing ? 'Playing' : 'Paused';
    }

    function syncPlayerAmbienceToolbar(optSnap) {
      if (isDm || !AMB) return;
      var snap = optSnap || (ambienceCtrl ? ambienceCtrl.getSnapshot() : null);
      var decks = (snap && Array.isArray(snap.decks)) ? snap.decks : [];
      var tabs = (snap && Array.isArray(snap.tabs)) ? snap.tabs : [];
      var hasPlayingAmbience = decks.some(function (d) {
        return d && d.state && d.state.sourceType !== 'none' && Boolean(d.state.playing);
      }) || tabs.some(function (t) {
        return t && t.state && Boolean(t.state.bound) && Boolean(t.state.playing);
      });
      var lVol = snap ? AMB.clampVolume(snap.localVolume) : 100;
      var lMuted = Boolean(snap && snap.localMuted);
      var muteBtn = document.getElementById('player-ambience-mute');
      if (muteBtn) {
        if (hasPlayingAmbience) {
          muteBtn.disabled = false;
          muteBtn.className = 'btn sm ghost compact-icon player-amb-btn is-amb-active' + (lMuted ? ' is-amb-muted' : '');
          muteBtn.innerHTML = lMuted ? AMB_SVG.musicMuted : AMB_SVG.music;
          muteBtn.setAttribute('aria-pressed', lMuted ? 'true' : 'false');
          muteBtn.setAttribute('aria-label', lMuted ? 'Unmute ambient sound' : 'Mute ambient sound');
          muteBtn.title = lMuted ? 'Ambient audio muted (click to unmute)' : 'Ambient audio playing (click to mute)';
        } else {
          muteBtn.disabled = true;
          muteBtn.className = 'btn sm ghost compact-icon player-amb-btn';
          muteBtn.innerHTML = AMB_SVG.music;
          muteBtn.setAttribute('aria-pressed', 'false');
          muteBtn.setAttribute('aria-label', 'Ambient audio inactive');
          muteBtn.title = 'No ambient sound playing';
        }
      }
      var volEl = document.getElementById('player-ambience-vol');
      if (volEl) {
        if (document.activeElement !== volEl) volEl.value = String(lVol);
        volEl.classList.toggle('is-amb-active', hasPlayingAmbience);
        volEl.title = 'Master ambience volume: ' + lVol + '%';
      }
      if (snap && snap.autoplayBlocked && hasPlayingAmbience && !lMuted) {
        if (!playerAmbBlockedToastShown) {
          playerAmbBlockedToastShown = true;
          showToast('Browser paused ambient audio — click the music note or map to enable.', false);
        }
      } else {
        playerAmbBlockedToastShown = false;
      }
    }

    function setAmbienceDrawerOpen(next) {
      if (!isDm) return;
      ambienceDrawerOpen = Boolean(next);
      if (ambienceDrawerOpen) {
        if (dmPanelOpen) {
          dmPanelOpen = false;
          var dmEl = document.getElementById('dm-drawer');
          if (dmEl) dmEl.classList.add('hidden');
        }
        if (orderDrawerOpen) {
          orderDrawerOpen = false;
          var ordEl = document.getElementById('order-drawer');
          if (ordEl) ordEl.classList.add('hidden');
        }
      }
      var el = document.getElementById('ambience-drawer');
      if (el) el.classList.toggle('hidden', !ambienceDrawerOpen);
      if (ambienceDrawerOpen) renderAmbienceDrawer();
      else closePlayerSelectMenu();
      syncLeftDrawerRail();
      if (diceOverlay3D && typeof diceOverlay3D.refreshLayout === 'function') {
        diceOverlay3D.refreshLayout();
      }
    }

    function syncAmbienceRailIndicators(optSnap) {
      if (!isDm) return;
      var snap = optSnap || (ambienceCtrl ? ambienceCtrl.getSnapshot() : null);
      var decks = snap && Array.isArray(snap.decks)
        ? snap.decks
        : (state && state.ambience && Array.isArray(state.ambience.decks) ? state.ambience.decks : []);
      var tabs = snap && Array.isArray(snap.tabs)
        ? snap.tabs
        : (state && state.ambience && Array.isArray(state.ambience.tabs) ? state.ambience.tabs : []);
      for (var t = 0; t < 3; t++) {
        var entry = decks[t];
        var dObj = entry && entry.state ? entry.state : entry;
        var isDeckLit = Boolean(dObj && dObj.sourceType !== 'none' && dObj.playing);
        var sym = document.getElementById('dm-tab-amb-sym-' + t);
        if (sym) {
          sym.classList.toggle('is-playing', isDeckLit);
        }

        var tEntry = tabs[t];
        var tObj = tEntry && tEntry.state ? tEntry.state : tEntry;
        var isTabLit = Boolean(tObj && tObj.bound && tObj.playing);
        var tabSym = document.getElementById('dm-tab-amb-tab-sym-' + t);
        if (tabSym) {
          tabSym.classList.toggle('is-playing', isTabLit);
        }
      }
    }

    function updateAmbienceLiveElements(snap) {
      if (!isDm) {
        syncPlayerAmbienceToolbar(snap);
        return;
      }
      syncAmbienceRailIndicators(snap);
      if (!ambienceDrawerOpen) return;
      var el = document.getElementById('ambience-drawer');
      if (!el || !snap || !snap.state) return;
      var subEl = document.getElementById('amb-head-sub');
      if (subEl) subEl.textContent = getAmbienceModeSubtitle(snap);

      var decks = Array.isArray(snap.decks) ? snap.decks : [];

      if (isDm) {
        var brEl = document.getElementById('amb-bitrate');
        var brVal = document.getElementById('amb-bitrate-val');
        if (brEl && document.activeElement !== brEl) {
          var kbps = AMB.clampBitrate(snap.state.bitrateKbps);
          brEl.value = String(kbps);
          var brPct = ((kbps - 16) / (192 - 16)) * 100;
          brEl.style.setProperty('--pct', brPct.toFixed(2) + '%');
          if (brVal) brVal.textContent = kbps + ' kbps';
        }

        for (var tIdx = 0; tIdx < 3; tIdx++) {
          var deckRt = getAmbienceDeckRuntime(snap, tIdx);
          var st = deckRt.state;
          var hasTrack = st.sourceType !== 'none';
          var dur = Math.max(0, Number(st.durationSec) || 0);
          var cur = ambienceCtrl ? ambienceCtrl.getCurrentPosition(tIdx) : (Number(st.positionSec) || 0);
          if (dur > 0 && cur > dur) cur = dur;
          var scrubPct = dur > 0 ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0;
          var vPct = AMB.clampVolume(st.volume);

          var pill = document.getElementById('amb-tab-dot-' + tIdx);
          if (pill) {
            pill.textContent = Boolean(st.playing) ? 'Playing' : 'Paused';
            pill.style.background = Boolean(st.playing) ? 'var(--color-accent)' : 'var(--color-surface)';
            pill.style.color = Boolean(st.playing) ? 'var(--color-accent-contrast)' : 'var(--color-font-muted)';
          }

          var titleEl = document.getElementById('amb-track-title-' + tIdx);
          if (titleEl) titleEl.textContent = hasTrack ? (st.title || 'Ambient Audio') : 'No active track';

          var badgeEl = document.getElementById('amb-mode-badge-' + tIdx);
          if (badgeEl) badgeEl.textContent = getAmbienceModeBadge(st);

          var slotEl = document.getElementById('amb-status-slot-' + tIdx);
          if (slotEl) {
            slotEl.textContent = getAmbienceStatusSlotText(deckRt, snap.activePeerCount);
            slotEl.classList.toggle('is-buffering', Boolean(deckRt.isBuffering));
          }

          if (!ambienceScrubbing) {
            var scrubEl = document.getElementById('amb-scrubber-' + tIdx);
            if (scrubEl && document.activeElement !== scrubEl) {
              scrubEl.disabled = !hasTrack || dur <= 0;
              scrubEl.max = dur > 0 ? String(Math.round(dur * 10) / 10) : '100';
              scrubEl.value = dur > 0 ? String(Math.round(cur * 10) / 10) : '0';
              scrubEl.style.setProperty('--pct', scrubPct.toFixed(2) + '%');
            }
            var curEl = document.getElementById('amb-time-cur-' + tIdx);
            if (curEl) curEl.textContent = AMB.formatTime(cur);
            var durEl = document.getElementById('amb-time-dur-' + tIdx);
            if (durEl) durEl.textContent = dur > 0 ? AMB.formatTime(dur) : '--:--';
          }

          var playBtn = document.getElementById('amb-play-btn-' + tIdx);
          if (playBtn) {
            playBtn.disabled = !hasTrack;
            playBtn.className = 'btn ' + (st.playing ? 'surface' : 'primary') + ' sm js-amb-play';
            playBtn.innerHTML = (st.playing ? AMB_SVG.pause : AMB_SVG.play) + '<span>' + (st.playing ? 'Pause' : 'Play') + '</span>';
          }

          var loopBtn = document.getElementById('amb-loop-btn-' + tIdx);
          if (loopBtn) {
            loopBtn.className = 'btn sm surface js-amb-loop';
            loopBtn.setAttribute('aria-pressed', st.loop ? 'true' : 'false');
            loopBtn.innerHTML = AMB_SVG.loop + '<span>Loop ' + (st.loop ? 'On' : 'Off') + '</span>';
          }

          var stopBtn = document.getElementById('amb-stop-btn-' + tIdx);
          if (stopBtn) stopBtn.disabled = !hasTrack;

          var dvEl = document.getElementById('amb-deck-vol-' + tIdx);
          var dvVal = document.getElementById('amb-deck-vol-val-' + tIdx);
          if (dvEl && document.activeElement !== dvEl) {
            dvEl.value = String(vPct);
            dvEl.style.setProperty('--pct', vPct + '%');
            if (dvVal) dvVal.textContent = vPct + '%';
          }
        }

        for (var tabIdx = 0; tabIdx < 3; tabIdx++) {
          var tabRt = getAmbienceTabRuntime(snap, tabIdx);
          var tst = tabRt.state;
          var isBound = Boolean(tst.bound);
          var isStreaming = isBound && Boolean(tst.playing);
          var tvPct = AMB.clampVolume(tst.volume);

          var tBadge = document.getElementById('amb-tab-badge-' + tabIdx);
          if (tBadge) {
            tBadge.textContent = isStreaming ? 'Streaming' : (isBound ? 'Paused' : 'Unbound');
            tBadge.style.background = isStreaming ? 'var(--color-accent)' : 'var(--color-surface)';
            tBadge.style.color = isStreaming ? 'var(--color-accent-contrast)' : 'var(--color-font-muted)';
          }
          var tTitle = document.getElementById('amb-tab-title-' + tabIdx);
          if (tTitle) tTitle.textContent = isBound ? (tst.title || ('Browser Tab ' + (tabIdx + 1))) : 'No tab selected';
          var tStatus = document.getElementById('amb-tab-status-' + tabIdx);
          if (tStatus) {
            tStatus.textContent = isBound
              ? (isStreaming ? (snap.activePeerCount > 0 ? ('Sending to ' + snap.activePeerCount + ' player' + (snap.activePeerCount === 1 ? '' : 's')) : 'Ready to stream') : 'Paused')
              : (tabRt.statusText || 'No browser tab bound');
          }
          var tErr = document.getElementById('amb-tab-error-' + tabIdx);
          if (tErr) {
            tErr.textContent = tabRt.errorText || '';
            tErr.className = tabRt.errorText ? 'amb-tab-error' : 'amb-tab-error hidden';
          }
          var tBindBtn = document.getElementById('amb-tab-bind-btn-' + tabIdx);
          if (tBindBtn) {
            tBindBtn.className = 'btn ' + (isBound ? 'surface' : 'primary') + ' sm js-tab-bind';
            tBindBtn.textContent = isBound ? 'Change Tab' : 'Select Tab';
          }
          var tPlayBtn = document.getElementById('amb-tab-play-btn-' + tabIdx);
          if (tPlayBtn) {
            tPlayBtn.disabled = !isBound;
            tPlayBtn.className = 'btn ' + (isStreaming ? 'surface' : 'primary') + ' sm js-tab-play';
            tPlayBtn.innerHTML = (isStreaming ? AMB_SVG.pause : AMB_SVG.play) + '<span>' + (isStreaming ? 'Pause' : 'Play') + '</span>';
          }
          var tClearBtn = document.getElementById('amb-tab-clear-btn-' + tabIdx);
          if (tClearBtn) tClearBtn.disabled = !isBound;
          var tvEl = document.getElementById('amb-tab-vol-' + tabIdx);
          var tvVal = document.getElementById('amb-tab-vol-val-' + tabIdx);
          if (tvEl && document.activeElement !== tvEl) {
            tvEl.value = String(tvPct);
            tvEl.style.setProperty('--pct', tvPct + '%');
            if (tvVal) tvVal.textContent = tvPct + '%';
          }
        }
      } else {
        var anyBuf = decks.some(function (d) { return d && d.isBuffering; });
        var pSlotEl = document.getElementById('amb-player-status-slot');
        if (pSlotEl) {
          var tabsArr = Array.isArray(snap.tabs) ? snap.tabs : [];
          var activeNames = decks.filter(function (d) { return d && d.state && d.state.sourceType !== 'none'; });
          var boundTabArr = tabsArr.filter(function (t) { return t && t.state && t.state.bound; });
          var totalActive = activeNames.length + boundTabArr.length;
          var totalPlaying = activeNames.filter(function (d) { return d.state.playing; }).length +
            boundTabArr.filter(function (t) { return t.state.playing; }).length;
          pSlotEl.textContent = anyBuf
            ? 'Buffering...'
            : (totalPlaying ? ('Playing ' + totalPlaying + ' stream' + (totalPlaying === 1 ? '' : 's')) : (totalActive ? 'Paused' : 'Waiting for DM'));
          pSlotEl.classList.toggle('is-buffering', anyBuf);
        }

        var pAlertEl = document.getElementById('amb-alert-box');
        if (pAlertEl) {
          if (snap.autoplayBlocked) {
            pAlertEl.className = 'ambience-alert';
            pAlertEl.innerHTML = '<span>Browser paused audio autoplay.</span><button id="amb-unlock-btn" type="button" class="btn primary sm">Enable Audio</button>';
            var puBtn = document.getElementById('amb-unlock-btn');
            if (puBtn && ambienceCtrl) {
              puBtn.addEventListener('click', function () { ambienceCtrl.unlockAudio(); });
            }
          } else {
            pAlertEl.className = 'ambience-alert hidden';
            pAlertEl.innerHTML = '';
          }
        }

        var listEl = document.getElementById('amb-player-track-list');
        if (listEl) {
          var tabs = Array.isArray(snap.tabs) ? snap.tabs : [];
          var loaded = decks.filter(function (d) { return d && d.state && d.state.sourceType !== 'none'; });
          var boundTabs = tabs.filter(function (t) { return t && t.state && t.state.bound; });
          if (!loaded.length && !boundTabs.length) {
            listEl.innerHTML = '<div class="muted-note">No tracks loaded by the DM yet.</div>';
          } else {
            var rows = loaded.map(function (d) {
              var dst = d.state;
              return '<div class="ambience-player-item">' +
                '<span class="ambience-player-item-title">' + C.escapeHtml(dst.title || ('Player ' + (d.slot + 1))) + '</span>' +
                '<span class="ambience-badge">' + C.escapeHtml(dst.playing ? (d.isBuffering ? 'Buffering' : 'Playing') : 'Paused') + '</span>' +
                '</div>';
            });
            boundTabs.forEach(function (t) {
              var tst = t.state;
              rows.push(
                '<div class="ambience-player-item">' +
                '<span class="ambience-player-item-title">' + C.escapeHtml('Tab ' + (t.slot + 1) + (tst.title ? ' · ' + tst.title : '')) + '</span>' +
                '<span class="ambience-badge">' + C.escapeHtml(tst.playing ? 'Streaming' : 'Paused') + '</span>' +
                '</div>'
              );
            });
            listEl.innerHTML = rows.join('');
          }
        }

        var lVol = AMB.clampVolume(snap.localVolume);
        var lMuted = Boolean(snap.localMuted);
        var pMuteBtn = document.getElementById('amb-local-mute-btn');
        if (pMuteBtn) {
          pMuteBtn.className = 'btn sm ' + (lMuted ? 'danger' : 'surface');
          pMuteBtn.setAttribute('aria-pressed', lMuted ? 'true' : 'false');
          pMuteBtn.innerHTML = (lMuted ? SVG.mute : SVG.vol) + '<span>' + (lMuted ? 'Muted' : 'Mute') + '</span>';
        }
        var pVolEl = document.getElementById('amb-local-vol');
        var pVolVal = document.getElementById('amb-local-vol-val');
        if (pVolEl && document.activeElement !== pVolEl) {
          pVolEl.value = String(lVol);
          pVolEl.style.setProperty('--pct', lVol + '%');
          if (pVolVal) pVolVal.textContent = lMuted ? 'Muted' : (lVol + '%');
        }
      }
    }

    var activePlayerMenuEl = null;
    var activePlayerMenuCleanup = null;

    function closePlayerSelectMenu() {
      if (activePlayerMenuCleanup) {
        activePlayerMenuCleanup();
        activePlayerMenuCleanup = null;
      }
      if (activePlayerMenuEl && activePlayerMenuEl.parentNode) {
        activePlayerMenuEl.parentNode.removeChild(activePlayerMenuEl);
      }
      activePlayerMenuEl = null;
    }

    function openPlayerSelectMenu(targetEl, track) {
      closePlayerSelectMenu();
      if (!targetEl || !track) return;
      var snap = ambienceCtrl ? ambienceCtrl.getSnapshot() : null;
      var menu = document.createElement('div');
      menu.className = 'sound-player-menu';
      menu.setAttribute('role', 'menu');
      menu.setAttribute('aria-label', 'Choose player for ' + (track.title || 'track'));

      var head = document.createElement('div');
      head.className = 'sound-player-menu-head';
      head.textContent = track.title || 'Track';
      head.title = track.title || 'Track';
      menu.appendChild(head);

      [0, 1, 2].forEach(function (deckIdx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('role', 'menuitem');
        var dRt = snap ? getAmbienceDeckRuntime(snap, deckIdx) : null;
        var st = dRt && dRt.state ? dRt.state : null;
        var isPlaying = Boolean(st && st.playing && st.sourceType !== 'none');
        var hasTrack = Boolean(st && st.sourceType !== 'none');
        var statusLabel = isPlaying ? 'Playing' : (hasTrack ? 'Paused' : 'Empty');
        btn.innerHTML =
          '<span>Play on Player ' + (deckIdx + 1) + '</span>' +
          '<span class="sound-player-menu-state' + (isPlaying ? ' is-playing' : '') + '">' + statusLabel + '</span>';
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          ambienceDraftUrls[deckIdx] = track.url;
          var urlInputEl = document.getElementById('amb-url-input-' + deckIdx);
          if (urlInputEl) urlInputEl.value = track.url;
          if (ambienceCtrl) {
            ambienceCtrl.loadUrl(deckIdx, track.url, true);
            if (typeof ambienceCtrl.setLoop === 'function') {
              ambienceCtrl.setLoop(deckIdx, true);
            }
          }
          showToast('Playing "' + (track.title || 'Track') + '" on Player ' + (deckIdx + 1) + ' (Loop On)');
          closePlayerSelectMenu();
        });
        menu.appendChild(btn);
      });

      document.body.appendChild(menu);
      activePlayerMenuEl = menu;

      var rect = targetEl.getBoundingClientRect();
      var menuRect = menu.getBoundingClientRect();
      var pad = 8;
      var left = rect.left;
      var top = rect.bottom + 4;
      if (left + menuRect.width > window.innerWidth - pad) {
        left = Math.max(pad, window.innerWidth - menuRect.width - pad);
      }
      if (top + menuRect.height > window.innerHeight - pad) {
        top = Math.max(pad, rect.top - menuRect.height - 4);
      }
      menu.style.left = Math.round(Math.max(pad, left)) + 'px';
      menu.style.top = Math.round(Math.max(pad, top)) + 'px';

      var onDocClick = function (ev) {
        if (!menu.contains(ev.target) && !targetEl.contains(ev.target)) {
          closePlayerSelectMenu();
        }
      };
      var onKeyDown = function (ev) {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopPropagation();
          closePlayerSelectMenu();
        }
      };
      var onScroll = function () {
        closePlayerSelectMenu();
      };
      var drawerBody = document.querySelector('#ambience-drawer .ambience-drawer-body');
      setTimeout(function () {
        document.addEventListener('mousedown', onDocClick);
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('resize', onScroll);
        if (drawerBody) drawerBody.addEventListener('scroll', onScroll, { passive: true });
      }, 0);
      activePlayerMenuCleanup = function () {
        document.removeEventListener('mousedown', onDocClick);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('resize', onScroll);
        if (drawerBody) drawerBody.removeEventListener('scroll', onScroll);
      };
    }

    function isSupportedAudioFile(file) {
      if (!file) return false;
      var t = String(file.type || '').toLowerCase();
      if (t.indexOf('image/') === 0) return false;
      if (t.indexOf('audio/') === 0 || t === 'application/ogg') return true;
      return /\.(mp3|ogg|oga|opus|wav|m4a|aac|flac|webm|weba)$/i.test(String(file.name || ''));
    }

    function openDroppedAudioPlayerMenu(clientX, clientY, file) {
      closePlayerSelectMenu();
      if (!isDm || !file || !ambienceCtrl) return;
      var snap = ambienceCtrl.getSnapshot();
      var label = (AMB && typeof AMB.getFilenameLabel === 'function')
        ? AMB.getFilenameLabel(file)
        : (file.name || 'Audio File');

      var menu = document.createElement('div');
      menu.className = 'sound-player-menu';
      menu.style.minWidth = '224px';
      menu.style.maxWidth = '276px';
      menu.setAttribute('role', 'menu');
      menu.setAttribute('aria-label', 'Choose player for dropped audio ' + label);

      var title = document.createElement('div');
      title.className = 'sound-player-menu-title';
      title.textContent = 'Play Audio On...';
      menu.appendChild(title);

      var head = document.createElement('div');
      head.className = 'sound-player-menu-head';
      head.textContent = label;
      head.title = file.name || label;
      menu.appendChild(head);

      [0, 1, 2].forEach(function (deckIdx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('role', 'menuitem');
        var dRt = snap ? getAmbienceDeckRuntime(snap, deckIdx) : null;
        var st = dRt && dRt.state ? dRt.state : null;
        var isPlaying = Boolean(st && st.playing && st.sourceType !== 'none');
        var hasTrack = Boolean(st && st.sourceType !== 'none');
        var keptLoop = st ? Boolean(st.loop) : true;
        var statusLabel = (isPlaying ? 'Playing' : (hasTrack ? 'Paused' : 'Empty')) + ' · Loop ' + (keptLoop ? 'On' : 'Off');
        btn.innerHTML =
          '<span>Player ' + (deckIdx + 1) + '</span>' +
          '<span class="sound-player-menu-state' + (isPlaying ? ' is-playing' : '') + '">' + statusLabel + '</span>';
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          ambienceDraftUrls[deckIdx] = '';
          var urlInputEl = document.getElementById('amb-url-input-' + deckIdx);
          if (urlInputEl) urlInputEl.value = '';
          if (ambienceCtrl) {
            ambienceCtrl.loadLocalFile(deckIdx, file, { preserveLoop: true });
          }
          showToast('Playing "' + label + '" on Player ' + (deckIdx + 1) + ' (Loop ' + (keptLoop ? 'On' : 'Off') + ')');
          closePlayerSelectMenu();
        });
        menu.appendChild(btn);
      });

      document.body.appendChild(menu);
      activePlayerMenuEl = menu;

      var menuRect = menu.getBoundingClientRect();
      var pad = 10;
      var x = Number.isFinite(clientX) ? clientX : Math.round(window.innerWidth / 2);
      var y = Number.isFinite(clientY) ? clientY : Math.round(window.innerHeight / 2);
      var left = x + 6;
      var top = y + 6;
      if (left + menuRect.width > window.innerWidth - pad) {
        left = x - menuRect.width - 6;
      }
      if (top + menuRect.height > window.innerHeight - pad) {
        top = y - menuRect.height - 6;
      }
      left = Math.max(pad, Math.min(window.innerWidth - menuRect.width - pad, left));
      top = Math.max(pad, Math.min(window.innerHeight - menuRect.height - pad, top));
      menu.style.left = Math.round(left) + 'px';
      menu.style.top = Math.round(top) + 'px';

      var onDocClick = function (ev) {
        if (!menu.contains(ev.target)) {
          closePlayerSelectMenu();
        }
      };
      var onKeyDown = function (ev) {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopPropagation();
          closePlayerSelectMenu();
        }
      };
      var onResize = function () {
        closePlayerSelectMenu();
      };
      setTimeout(function () {
        document.addEventListener('mousedown', onDocClick);
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('resize', onResize);
      }, 0);
      activePlayerMenuCleanup = function () {
        document.removeEventListener('mousedown', onDocClick);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('resize', onResize);
      };
    }

    function extractScanYouTubeId(rawUrl) {
      if (!rawUrl) return '';
      try {
        var u = new URL(rawUrl);
        var host = u.hostname.replace(/^www\./, '').toLowerCase();
        if (host === 'youtu.be') {
          var shortId = u.pathname.replace(/^\/+/, '').split('/')[0];
          return /^[A-Za-z0-9_-]{6,15}$/.test(shortId) ? shortId : '';
        }
        if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com' || host === 'music.youtube.com') {
          var v = u.searchParams.get('v');
          if (v && /^[A-Za-z0-9_-]{6,15}$/.test(v)) return v;
          var m = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{6,15})/);
          if (m && m[1]) return m[1];
        }
      } catch (e) {}
      return '';
    }

    function isDirectAudioUrl(rawUrl, anchorEl) {
      if (!rawUrl) return false;
      try {
        var u = new URL(rawUrl);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
        var host = u.hostname.toLowerCase();
        var pathLower = u.pathname.toLowerCase();
        if (/\.(mp3|ogg|wav|m4a|webm|flac|aac|opus)$/.test(pathLower)) return true;
        if (host === 'audio.jukehost.co.uk' || host.endsWith('.jukehost.co.uk')) return true;
        if (anchorEl && anchorEl.classList && anchorEl.classList.contains('track') && !/\.html?$/.test(pathLower)) {
          return true;
        }
      } catch (e) {}
      return false;
    }

    function cleanScanLabel(text, fallback) {
      var cleaned = String(text || '')
        .replace(/[\u266A\u266B\u266C\u2669\u{1F3B5}\u{1F3B6}\u{1F50A}]/gu, '')
        .replace(/\s+/g, ' ')
        .trim();
      return cleaned || fallback || 'Untitled';
    }

    function deriveGroupNameFromPage(doc, pageUrl) {
      var titleEl = doc.querySelector('title');
      var t = titleEl ? cleanScanLabel(titleEl.textContent, '') : '';
      if (t) return t;
      var headingEl = doc.querySelector('h1, h2');
      var h = headingEl ? cleanScanLabel(headingEl.textContent, '') : '';
      if (h) return h;
      try {
        var u = new URL(pageUrl);
        var seg = u.pathname.split('/').filter(Boolean).pop() || u.hostname;
        return seg.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || u.hostname;
      } catch (e) {
        return 'Website';
      }
    }

    function deriveCategoryForElement(el, groupName) {
      var ul = el.closest ? el.closest('ul') : null;
      if (ul) {
        var firstLi = ul.querySelector('li');
        if (firstLi) {
          var labelEl = firstLi.querySelector('span, strong, b');
          if (labelEl && !firstLi.querySelector('a')) {
            var catText = cleanScanLabel(labelEl.textContent, '').replace(/[:\-–—]+$/, '').trim();
            if (catText) return catText;
          } else if (!firstLi.querySelector('a')) {
            var rawLi = cleanScanLabel(firstLi.textContent, '');
            if (rawLi && /:\s*$/.test(rawLi)) {
              return rawLi.replace(/[:\s]+$/, '').trim() || groupName;
            }
          }
        }
        var prev = ul.previousElementSibling;
        while (prev) {
          if (/^H[1-6]$/.test(prev.tagName)) {
            var hText = cleanScanLabel(prev.textContent, '');
            if (hText) return hText;
            break;
          }
          prev = prev.previousElementSibling;
        }
      }
      var section = el.closest ? el.closest('section, article, div') : null;
      if (section) {
        var secHead = section.querySelector(':scope > h2, :scope > h3, :scope > h4');
        if (secHead) {
          var shText = cleanScanLabel(secHead.textContent, '');
          if (shText) return shText;
        }
      }
      return groupName;
    }

    function deriveTitleFromUrl(rawUrl, sourceType, ytId) {
      if (sourceType === 'youtube' && ytId) return 'YouTube (' + ytId + ')';
      try {
        var u = new URL(rawUrl);
        var last = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
        last = last.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        return last || u.hostname;
      } catch (e) {
        return 'Audio Track';
      }
    }

    async function scanWebsitesForAudio(urlList, onProgress) {
      var tracks = [];
      var seenUrls = Object.create(null);
      var summary = [];
      var errors = [];
      var total = urlList.length;

      for (var i = 0; i < total; i++) {
        var pageUrl = urlList[i];
        if (typeof onProgress === 'function') {
          onProgress('Scanning ' + (i + 1) + ' of ' + total + ': ' + pageUrl);
        }
        var pageCount = 0;
        var groupName = '';
        try {
          var resp = await fetch(pageUrl, { mode: 'cors' });
          if (!resp.ok) {
            throw new Error('HTTP ' + resp.status);
          }
          var htmlText = await resp.text();
          var parser = new DOMParser();
          var doc = parser.parseFromString(htmlText, 'text/html');
          groupName = deriveGroupNameFromPage(doc, pageUrl);

          var registerTrack = function (rawHref, labelText, el, fallbackType) {
            if (!rawHref) return;
            var absUrl = '';
            try {
              absUrl = new URL(rawHref.trim(), pageUrl).toString();
            } catch (e) {
              return;
            }
            var ytId = extractScanYouTubeId(absUrl);
            var sourceType = '';
            var canonicalUrl = absUrl;
            if (ytId) {
              sourceType = 'youtube';
              canonicalUrl = 'https://www.youtube.com/watch?v=' + ytId;
            } else if (fallbackType === 'audio' || isDirectAudioUrl(absUrl, el)) {
              sourceType = 'audio';
            } else {
              return;
            }
            var dedupeKey = canonicalUrl.toLowerCase();
            if (seenUrls[dedupeKey]) return;
            seenUrls[dedupeKey] = true;
            var title = cleanScanLabel(labelText, deriveTitleFromUrl(canonicalUrl, sourceType, ytId));
            var category = deriveCategoryForElement(el, groupName);
            tracks.push({
              id: 'trk_' + tracks.length + '_' + Date.now().toString(36),
              title: title,
              url: canonicalUrl,
              sourceType: sourceType,
              category: category,
              groupName: groupName,
              pageUrl: pageUrl,
            });
            pageCount++;
          };

          doc.querySelectorAll('a[href]').forEach(function (a) {
            var href = a.getAttribute('href') || '';
            registerTrack(href, a.textContent || a.getAttribute('title') || '', a, '');
          });

          doc.querySelectorAll('audio').forEach(function (aud) {
            var directSrc = aud.getAttribute('src') || '';
            var label = aud.getAttribute('title') || aud.getAttribute('aria-label') || '';
            if (directSrc) registerTrack(directSrc, label, aud, 'audio');
            aud.querySelectorAll('source[src]').forEach(function (srcEl) {
              registerTrack(srcEl.getAttribute('src') || '', srcEl.getAttribute('title') || label, aud, 'audio');
            });
          });

          doc.querySelectorAll('iframe[src]').forEach(function (ifr) {
            var src = ifr.getAttribute('src') || '';
            if (extractScanYouTubeId(src)) {
              registerTrack(src, ifr.getAttribute('title') || '', ifr, 'youtube');
            }
          });

          summary.push({ url: pageUrl, groupName: groupName, count: pageCount, error: '' });
        } catch (err) {
          var errMsg = (err && err.message) ? err.message : 'Failed to fetch';
          errors.push({ url: pageUrl, message: errMsg });
          summary.push({ url: pageUrl, groupName: groupName || pageUrl, count: 0, error: errMsg });
        }
      }

      return { tracks: tracks, summary: summary, errors: errors };
    }

    function openAmbienceScanModal() {
      closePlayerSelectMenu();
      var modalRoot = document.getElementById('amb-scan-modal-root');
      if (!modalRoot) {
        modalRoot = document.createElement('div');
        modalRoot.id = 'amb-scan-modal-root';
        root.appendChild(modalRoot);
      }

      function closeModal() {
        if (isAmbienceScanning) return;
        window.removeEventListener('keydown', onModalKey);
        modalRoot.innerHTML = '';
      }
      function onModalKey(ev) {
        if (ev.key === 'Escape' && !isAmbienceScanning) {
          ev.preventDefault();
          closeModal();
        }
      }
      window.addEventListener('keydown', onModalKey);

      modalRoot.innerHTML =
        '<div id="amb-scan-bg" class="init-modal-backdrop">' +
        '  <div class="init-modal amb-scan-modal" role="dialog" aria-modal="true" aria-label="Populate Ambience List">' +
        '    <div class="init-modal-head">' +
        '      <div>' +
        '        <div style="font-size:14px;font-weight:700;color:var(--color-accent)">Populate List</div>' +
        '        <div class="muted-note" style="font-size:11px">Enter one website URL per line to scan for audio and YouTube links.</div>' +
        '      </div>' +
        '      <button id="amb-scan-close" type="button" class="btn ghost icon sm" title="Close" aria-label="Close">' + SVG.x + '</button>' +
        '    </div>' +
        '    <form id="amb-scan-form" class="init-modal-body">' +
        '      <textarea id="amb-scan-urls-input" class="amb-scan-textarea" rows="10" spellcheck="false" placeholder="https://example.com/audio-page.html"></textarea>' +
        '      <div id="amb-scan-status" class="amb-scan-status"></div>' +
        '      <div class="row-between" style="gap:8px;padding-top:4px;flex-wrap:wrap">' +
        '        <button id="amb-scan-reset" type="button" class="btn sm surface">Reset Defaults</button>' +
        '        <div class="row" style="gap:6px">' +
        '          <button id="amb-scan-cancel" type="button" class="btn sm surface">Cancel</button>' +
        '          <button id="amb-scan-submit" type="submit" class="btn sm primary">Scan</button>' +
        '        </div>' +
        '      </div>' +
        '    </form>' +
        '  </div>' +
        '</div>';

      var textarea = document.getElementById('amb-scan-urls-input');
      var statusEl = document.getElementById('amb-scan-status');
      var closeBtn = document.getElementById('amb-scan-close');
      var cancelBtn = document.getElementById('amb-scan-cancel');
      var resetBtn = document.getElementById('amb-scan-reset');
      var submitBtn = document.getElementById('amb-scan-submit');
      var formEl = document.getElementById('amb-scan-form');
      var bgEl = document.getElementById('amb-scan-bg');

      if (textarea) {
        textarea.value = ambienceScanUrls || DEFAULT_SCAN_URLS;
        textarea.focus();
      }

      if (bgEl) {
        bgEl.addEventListener('click', function (ev) {
          if (ev.target === bgEl) closeModal();
        });
      }
      if (closeBtn) closeBtn.addEventListener('click', closeModal);
      if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          if (isAmbienceScanning) return;
          if (textarea) textarea.value = DEFAULT_SCAN_URLS;
          ambienceScanUrls = DEFAULT_SCAN_URLS;
          try { localStorage.setItem('vtt_ambience_scan_urls', DEFAULT_SCAN_URLS); } catch (e) {}
          if (statusEl) {
            statusEl.className = 'amb-scan-status';
            statusEl.textContent = 'Default website URLs restored.';
          }
        });
      }

      if (formEl) {
        formEl.addEventListener('submit', async function (ev) {
          ev.preventDefault();
          if (isAmbienceScanning) return;
          var rawText = textarea ? textarea.value : '';
          ambienceScanUrls = rawText;
          try { localStorage.setItem('vtt_ambience_scan_urls', rawText); } catch (e) {}

          var urlLines = rawText
            .split(/\r?\n/)
            .map(function (line) { return line.trim(); })
            .filter(function (line) { return line.length > 0; });
          var validUrls = [];
          var seen = Object.create(null);
          urlLines.forEach(function (line) {
            if (/^https?:\/\//i.test(line) && !seen[line]) {
              seen[line] = true;
              validUrls.push(line);
            }
          });

          if (!validUrls.length) {
            if (statusEl) {
              statusEl.className = 'amb-scan-status is-error';
              statusEl.textContent = 'Please enter at least one valid http:// or https:// URL.';
            }
            return;
          }

          isAmbienceScanning = true;
          if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Scanning...'; }
          if (cancelBtn) cancelBtn.disabled = true;
          if (resetBtn) resetBtn.disabled = true;
          if (closeBtn) closeBtn.disabled = true;
          if (textarea) textarea.disabled = true;
          if (statusEl) statusEl.className = 'amb-scan-status';

          try {
            var res = await scanWebsitesForAudio(validUrls, function (msg) {
              if (statusEl) statusEl.textContent = msg;
            });
            ambienceCatalog = res.tracks;
            ambienceCategoryFilter = 'all';
            try { localStorage.setItem('vtt_ambience_catalog', JSON.stringify(ambienceCatalog)); } catch (e) {}

            isAmbienceScanning = false;
            window.removeEventListener('keydown', onModalKey);
            modalRoot.innerHTML = '';
            renderAmbienceDrawer();

            var emptyPages = res.summary.filter(function (s) { return !s.error && s.count === 0; }).length;
            var msg = 'Found ' + res.tracks.length + ' track' + (res.tracks.length === 1 ? '' : 's') +
              ' across ' + validUrls.length + ' site' + (validUrls.length === 1 ? '' : 's');
            if (res.errors.length) {
              msg += ' (' + res.errors.length + ' failed)';
            } else if (emptyPages) {
              msg += ' (' + emptyPages + ' had no active links)';
            }
            showToast(msg, res.tracks.length === 0 && res.errors.length > 0);
          } catch (err) {
            isAmbienceScanning = false;
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Scan'; }
            if (cancelBtn) cancelBtn.disabled = false;
            if (resetBtn) resetBtn.disabled = false;
            if (closeBtn) closeBtn.disabled = false;
            if (textarea) textarea.disabled = false;
            if (statusEl) {
              statusEl.className = 'amb-scan-status is-error';
              statusEl.textContent = 'Scan failed: ' + ((err && err.message) ? err.message : 'Unknown error');
            }
          }
        });
      }
    }

    function getFilteredAmbienceCatalog() {
      var q = String(ambienceSearchQuery || '').trim().toLowerCase();
      var filterVal = ambienceCategoryFilter || 'all';
      return ambienceCatalog.filter(function (trk) {
        if (!trk) return false;
        if (filterVal !== 'all') {
          if (filterVal.indexOf('grp:') === 0) {
            if (trk.groupName !== filterVal.slice(4)) return false;
          } else if (filterVal.indexOf('cat:') === 0) {
            if (trk.category !== filterVal.slice(4)) return false;
          }
        }
        if (q) {
          var hay = ((trk.title || '') + ' ' + (trk.category || '') + ' ' + (trk.groupName || '') + ' ' + (trk.sourceType || '')).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });
    }

    function buildAmbienceCatalogResultsHtml() {
      if (!ambienceCatalog.length) {
        return (
          '<div class="ambience-empty-state">' +
          '  <span style="color:var(--color-accent)">' + AMB_SVG.music + '</span>' +
          '  <div style="font-size:13px;font-weight:600;color:var(--color-font)">No tracks loaded yet</div>' +
          '  <div class="muted-note" style="font-size:11px;max-width:260px">Click "Populate List" to scan websites for YouTube and direct audio links.</div>' +
          '</div>'
        );
      }

      var filtered = getFilteredAmbienceCatalog();
      if (!filtered.length) {
        return (
          '<div class="ambience-empty-state">' +
          '  <div style="font-size:12px;font-weight:600;color:var(--color-font)">No matching tracks</div>' +
          '  <div class="muted-note" style="font-size:11px">Try clearing your search or selecting All categories.</div>' +
          '</div>'
        );
      }

      var groups = [];
      var groupMap = Object.create(null);
      filtered.forEach(function (trk) {
        var gName = trk.groupName || 'Scanned Tracks';
        if (!groupMap[gName]) {
          groupMap[gName] = { name: gName, items: [] };
          groups.push(groupMap[gName]);
        }
        groupMap[gName].items.push(trk);
      });

      return groups.map(function (grp) {
        var cards = grp.items.map(function (trk) {
          var isYt = trk.sourceType === 'youtube';
          return (
            '<button type="button" class="ambience-track-card js-amb-catalog-track" data-track-id="' + C.escapeHtml(trk.id) + '" title="' + C.escapeHtml((trk.title || '') + ' · ' + (trk.category || '')) + '">' +
            '  <div class="ambience-track-name">' + C.escapeHtml(trk.title || 'Track') + '</div>' +
            '  <div class="ambience-track-meta">' +
            '    <span class="ambience-track-tag">' + C.escapeHtml(trk.category || grp.name) + '</span>' +
            '    <span class="ambience-track-source' + (isYt ? ' is-yt' : '') + '">' + (isYt ? 'YT' : 'Audio') + '</span>' +
            '  </div>' +
            '</button>'
          );
        }).join('');
        return (
          '<div class="ambience-group-block">' +
          '  <div class="ambience-group-head">' +
          '    <span>' + C.escapeHtml(grp.name) + '</span>' +
          '    <span class="ambience-group-count font-mono">' + grp.items.length + '</span>' +
          '  </div>' +
          '  <div class="ambience-catalog-grid">' + cards + '</div>' +
          '</div>'
        );
      }).join('');
    }

    function bindAmbienceCatalogTrackButtons(container) {
      if (!container) return;
      var byId = Object.create(null);
      ambienceCatalog.forEach(function (t) { if (t && t.id) byId[t.id] = t; });
      container.querySelectorAll('.js-amb-catalog-track').forEach(function (btn) {
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          var id = btn.getAttribute('data-track-id') || '';
          var trk = byId[id];
          if (trk) openPlayerSelectMenu(btn, trk);
        });
      });
    }

    function renderAmbienceDrawer() {
      if (!isDm) return;
      var el = document.getElementById('ambience-drawer');
      if (!el || !AMB) return;
      el.classList.toggle('hidden', !ambienceDrawerOpen);
      if (!ambienceDrawerOpen) {
        closePlayerSelectMenu();
        return;
      }

      var snap = ambienceCtrl ? ambienceCtrl.getSnapshot() : {
        state: AMB.createDefaultState(),
        decks: [0, 1, 2].map(function (k) { return getAmbienceDeckRuntime(null, k); }),
        tabs: [0, 1, 2].map(function (k) { return getAmbienceTabRuntime(null, k); }),
        localVolume: 100,
        localMuted: false,
        autoplayBlocked: false,
        activePeerCount: 0,
      };
      var kbps = AMB.clampBitrate(snap.state.bitrateKbps);
      var brPct = ((kbps - 16) / (192 - 16)) * 100;
      var lVol = AMB.clampVolume(snap.localVolume);
      var lMuted = Boolean(snap.localMuted);

      var html =
        '<div class="ambience-drawer-head">' +
        '  <div class="ambience-head-left">' +
        '    <div style="min-width:0;flex-shrink:0">' +
        '      <div class="font-display" style="font-size:17px;font-weight:700;color:var(--color-accent)">Sounds</div>' +
        '      <div id="amb-head-sub" class="muted-note font-mono">' + C.escapeHtml(getAmbienceModeSubtitle(snap)) + '</div>' +
        '    </div>' +
        (isDm
          ? '    <div class="ambience-head-bitrate">' +
            '      <div class="ambience-head-bitrate-row">' +
            '        <label for="amb-bitrate">Bitrate</label>' +
            '        <span id="amb-bitrate-val" class="ambience-head-bitrate-val font-mono">' + kbps + ' kbps</span>' +
            '      </div>' +
            '      <input id="amb-bitrate" class="ambience-range is-compact" type="range" min="16" max="192" step="8" value="' + kbps + '" style="--pct:' + brPct.toFixed(2) + '%" aria-label="Stream transmission bitrate in kbps">' +
            '    </div>'
          : '') +
        '  </div>' +
        '  <button id="amb-close-btn" type="button" class="btn ghost icon" title="Close">' + SVG.x + '</button>' +
        '</div>';

      if (isDm) {
        html +=
          '<div class="dm-drawer-tabs"><div class="tabs-grid" style="grid-template-columns: repeat(2, 1fr);">' +
          '  <button type="button" class="tab-btn js-sound-tab' + (soundPanelTab === 'file' ? ' active' : '') + '" data-tab="file">Stream File</button>' +
          '  <button type="button" class="tab-btn js-sound-tab' + (soundPanelTab === 'tab' ? ' active' : '') + '" data-tab="tab">Stream Tab</button>' +
          '</div></div>' +
          '<div class="ambience-drawer-body">';

        if (soundPanelTab === 'file') {
          for (var tIdx = 0; tIdx < 3; tIdx++) {
            var dRt = getAmbienceDeckRuntime(snap, tIdx);
            var st = dRt.state;
            var hasTrack = st.sourceType !== 'none';
            var dur = Math.max(0, Number(st.durationSec) || 0);
            var cur = ambienceCtrl ? ambienceCtrl.getCurrentPosition(tIdx) : (Number(st.positionSec) || 0);
            if (dur > 0 && cur > dur) cur = dur;
            var scrubPct = dur > 0 ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0;
            var vPct = AMB.clampVolume(st.volume);
            var initialDraft = ambienceDraftUrls[tIdx] || (st.sourceUrl && st.sourceUrl.indexOf('local:') !== 0 ? st.sourceUrl : '');

            html +=
              '  <div class="ambience-card" data-deck="' + tIdx + '" style="margin-bottom:12px">' +
              '    <div class="label" style="margin:0;display:flex;align-items:center;justify-content:space-between">' +
              '      <span>Player ' + (tIdx + 1) + '</span>' +
              '      <span id="amb-tab-dot-' + tIdx + '" class="ambience-badge" style="background:' + (Boolean(st.playing) ? 'var(--color-accent)' : 'var(--color-surface)') + ';color:' + (Boolean(st.playing) ? 'var(--color-accent-contrast)' : 'var(--color-font-muted)') + '">' + (Boolean(st.playing) ? 'Playing' : 'Paused') + '</span>' +
              '    </div>' +
              '    <div class="row" style="gap:6px;margin-top:6px">' +
              '      <input id="amb-url-input-' + tIdx + '" class="input sm flex-1 js-amb-url" type="text" placeholder="YouTube or remote audio file URL..." value="' + C.escapeHtml(initialDraft) + '" data-deck="' + tIdx + '" aria-label="Player ' + (tIdx + 1) + ' URL">' +
              '      <button id="amb-load-btn-' + tIdx + '" type="button" class="btn primary sm js-amb-load" data-deck="' + tIdx + '">Load</button>' +
              '    </div>' +
              '    <div class="row-between" style="gap:8px;flex-wrap:wrap;margin-top:6px">' +
              '      <label class="btn surface sm ambience-file-btn" for="amb-file-input-' + tIdx + '">' + SVG.upload + '<span>Pick Audio File</span></label>' +
              '      <input id="amb-file-input-' + tIdx + '" type="file" accept="audio/*" class="js-amb-file" data-deck="' + tIdx + '" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">' +
              '      <span class="muted-note">MP3, OGG, WAV, M4A, WebM</span>' +
              '    </div>' +
              '    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-top:10px">' +
              '      <div style="min-width:0;flex:1">' +
              '        <div id="amb-track-title-' + tIdx + '" class="ambience-track-title">' + C.escapeHtml(hasTrack ? (st.title || 'Ambient Audio') : 'No active track') + '</div>' +
              '        <div class="ambience-track-sub" style="margin-top:4px">' +
              '          <span id="amb-mode-badge-' + tIdx + '" class="ambience-badge">' + C.escapeHtml(getAmbienceModeBadge(st)) + '</span>' +
              '          <span id="amb-status-slot-' + tIdx + '" class="ambience-status-slot' + (dRt.isBuffering ? ' is-buffering' : '') + '">' + C.escapeHtml(getAmbienceStatusSlotText(dRt, snap.activePeerCount)) + '</span>' +
              '        </div>' +
              '      </div>' +
              '      <span style="color:var(--color-accent);flex-shrink:0;margin-top:2px">' + AMB_SVG.music + '</span>' +
              '    </div>' +
              '    <div class="ambience-scrubber-wrap">' +
              '      <input id="amb-scrubber-' + tIdx + '" class="ambience-range is-scrubber js-amb-scrub" type="range" min="0" max="' + (dur > 0 ? Math.round(dur * 10) / 10 : 100) + '" step="0.5" value="' + (dur > 0 ? Math.round(cur * 10) / 10 : 0) + '" style="--pct:' + scrubPct.toFixed(2) + '%" data-deck="' + tIdx + '" aria-label="Player ' + (tIdx + 1) + ' track progress" ' + ((!hasTrack || dur <= 0) ? 'disabled' : '') + '>' +
              '      <div class="ambience-time-row font-mono">' +
              '        <span id="amb-time-cur-' + tIdx + '">' + AMB.formatTime(cur) + '</span>' +
              '        <span id="amb-time-dur-' + tIdx + '">' + (dur > 0 ? AMB.formatTime(dur) : '--:--') + '</span>' +
              '      </div>' +
              '    </div>' +
              '    <div class="ambience-transport-row">' +
              '      <button id="amb-play-btn-' + tIdx + '" type="button" class="btn ' + (st.playing ? 'surface' : 'primary') + ' sm js-amb-play" data-deck="' + tIdx + '" ' + (hasTrack ? '' : 'disabled') + '>' + (st.playing ? AMB_SVG.pause : AMB_SVG.play) + '<span>' + (st.playing ? 'Pause' : 'Play') + '</span></button>' +
              '      <button id="amb-loop-btn-' + tIdx + '" type="button" class="btn sm surface js-amb-loop" data-deck="' + tIdx + '" aria-pressed="' + (st.loop ? 'true' : 'false') + '">' + AMB_SVG.loop + '<span>Loop ' + (st.loop ? 'On' : 'Off') + '</span></button>' +
              '      <button id="amb-stop-btn-' + tIdx + '" type="button" class="btn surface sm js-amb-stop" data-deck="' + tIdx + '" style="margin-left:auto" title="Stop and clear track" ' + (hasTrack ? '' : 'disabled') + '>' + AMB_SVG.stop + '<span>Clear</span></button>' +
              '    </div>' +
              '    <div class="ambience-slider-block" style="margin-top:10px">' +
              '      <div class="ambience-slider-head">' +
              '        <label for="amb-deck-vol-' + tIdx + '">Volume</label>' +
              '        <span id="amb-deck-vol-val-' + tIdx + '" class="font-mono" style="color:var(--color-accent)">' + vPct + '%</span>' +
              '      </div>' +
              '      <input id="amb-deck-vol-' + tIdx + '" class="ambience-range js-amb-vol" type="range" min="0" max="100" step="1" value="' + vPct + '" style="--pct:' + vPct + '%" data-deck="' + tIdx + '" aria-label="Player ' + (tIdx + 1) + ' volume">' +
              '    </div>' +
              '  </div>';
          }

          var filteredCount = getFilteredAmbienceCatalog().length;
          var uniqueGroups = [];
          var uniqueCats = [];
          var gSeen = Object.create(null);
          var cSeen = Object.create(null);
          ambienceCatalog.forEach(function (trk) {
            if (!trk) return;
            var g = trk.groupName || '';
            var c = trk.category || '';
            if (g && !gSeen[g]) { gSeen[g] = true; uniqueGroups.push(g); }
            if (c && !cSeen[c]) { cSeen[c] = true; uniqueCats.push(c); }
          });

          var chipsHtml = '';
          if (ambienceCatalog.length) {
            chipsHtml = '<div class="ambience-cat-filter" role="tablist" aria-label="Filter tracks by group or category">';
            chipsHtml += '<button type="button" class="ambience-cat-chip js-amb-cat-chip' + (ambienceCategoryFilter === 'all' ? ' active' : '') + '" data-filter="all">All</button>';
            if (uniqueGroups.length > 1) {
              uniqueGroups.forEach(function (gName) {
                var val = 'grp:' + gName;
                chipsHtml += '<button type="button" class="ambience-cat-chip js-amb-cat-chip' + (ambienceCategoryFilter === val ? ' active' : '') + '" data-filter="' + C.escapeHtml(val) + '">' + C.escapeHtml(gName) + '</button>';
              });
            }
            uniqueCats.forEach(function (cName) {
              if (gSeen[cName] && uniqueGroups.length > 1) return;
              var val = 'cat:' + cName;
              chipsHtml += '<button type="button" class="ambience-cat-chip js-amb-cat-chip' + (ambienceCategoryFilter === val ? ' active' : '') + '" data-filter="' + C.escapeHtml(val) + '">' + C.escapeHtml(cName) + '</button>';
            });
            chipsHtml += '</div>';
          }

          html +=
            '<div id="sound-tab-catalog" class="ambience-catalog-wrap ambience-catalog-section">' +
            '  <div class="ambience-toolbar">' +
            '    <span class="ambience-catalog-heading">Track Library</span>' +
            '    <span id="amb-catalog-count" class="muted-note font-mono" style="margin-left:auto;font-size:11px">' + (ambienceCatalog.length ? (filteredCount + ' / ' + ambienceCatalog.length) : '') + '</span>' +
            (ambienceCatalog.length ? '    <button id="amb-catalog-clear-btn" type="button" class="btn ghost sm" title="Clear scanned list">Clear</button>' : '') +
            '    <button id="amb-populate-btn" type="button" class="btn primary sm">Populate List</button>' +
            '  </div>' +
            (ambienceCatalog.length
              ? '  <input id="amb-catalog-search" class="input sm" type="search" placeholder="Search tracks, categories, or groups..." value="' + C.escapeHtml(ambienceSearchQuery) + '" aria-label="Search ambience tracks">'
              : '') +
            chipsHtml +
            '  <div id="amb-catalog-results" class="ambience-catalog-results">' + buildAmbienceCatalogResultsHtml() + '</div>' +
            '</div>';
        } else if (soundPanelTab === 'tab') {
          for (var tabIdx = 0; tabIdx < 3; tabIdx++) {
            var tabRt = getAmbienceTabRuntime(snap, tabIdx);
            var tst = tabRt.state;
            var isBound = Boolean(tst.bound);
            var isStreaming = isBound && Boolean(tst.playing);
            var tvPct = AMB.clampVolume(tst.volume);
            var badgeText = isStreaming ? 'Streaming' : (isBound ? 'Paused' : 'Unbound');
            var peerText = isBound
              ? (isStreaming ? (snap.activePeerCount > 0 ? ('Sending to ' + snap.activePeerCount + ' player' + (snap.activePeerCount === 1 ? '' : 's')) : 'Ready to stream') : 'Paused')
              : (tabRt.statusText || 'No browser tab bound');

            html +=
              '  <div class="ambience-card" data-tab-deck="' + tabIdx + '" style="margin-bottom:12px">' +
              '    <div class="label" style="margin:0;display:flex;align-items:center;justify-content:space-between">' +
              '      <span>Tab ' + (tabIdx + 1) + '</span>' +
              '      <span id="amb-tab-badge-' + tabIdx + '" class="ambience-badge" style="background:' + (isStreaming ? 'var(--color-accent)' : 'var(--color-surface)') + ';color:' + (isStreaming ? 'var(--color-accent-contrast)' : 'var(--color-font-muted)') + '">' + badgeText + '</span>' +
              '    </div>' +
              '    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-top:8px">' +
              '      <div style="min-width:0;flex:1">' +
              '        <div id="amb-tab-title-' + tabIdx + '" class="ambience-track-title">' + C.escapeHtml(isBound ? (tst.title || ('Browser Tab ' + (tabIdx + 1))) : 'No tab selected') + '</div>' +
              '        <div id="amb-tab-status-' + tabIdx + '" class="muted-note" style="font-size:11px;margin-top:2px">' + C.escapeHtml(peerText) + '</div>' +
              (tabRt.errorText ? '        <div id="amb-tab-error-' + tabIdx + '" class="amb-tab-error">' + C.escapeHtml(tabRt.errorText) + '</div>' : '        <div id="amb-tab-error-' + tabIdx + '" class="amb-tab-error hidden"></div>') +
              '      </div>' +
              '      <span style="color:var(--color-accent);flex-shrink:0;margin-top:2px">' + AMB_SVG.music + '</span>' +
              '    </div>' +
              '    <div class="ambience-transport-row" style="margin-top:10px;flex-wrap:wrap">' +
              '      <button id="amb-tab-bind-btn-' + tabIdx + '" type="button" class="btn ' + (isBound ? 'surface' : 'primary') + ' sm js-tab-bind" data-tab-deck="' + tabIdx + '">' + (isBound ? 'Change Tab' : 'Select Tab') + '</button>' +
              '      <button id="amb-tab-play-btn-' + tabIdx + '" type="button" class="btn ' + (isStreaming ? 'surface' : 'primary') + ' sm js-tab-play" data-tab-deck="' + tabIdx + '" ' + (isBound ? '' : 'disabled') + '>' + (isStreaming ? AMB_SVG.pause : AMB_SVG.play) + '<span>' + (isStreaming ? 'Pause' : 'Play') + '</span></button>' +
              '      <button id="amb-tab-clear-btn-' + tabIdx + '" type="button" class="btn surface sm js-tab-clear" data-tab-deck="' + tabIdx + '" style="margin-left:auto" title="Stop and unbind browser tab" ' + (isBound ? '' : 'disabled') + '>' + AMB_SVG.stop + '<span>Clear</span></button>' +
              '    </div>' +
              '    <div class="ambience-slider-block" style="margin-top:10px">' +
              '      <div class="ambience-slider-head">' +
              '        <label for="amb-tab-vol-' + tabIdx + '">Volume</label>' +
              '        <span id="amb-tab-vol-val-' + tabIdx + '" class="font-mono" style="color:var(--color-accent)">' + tvPct + '%</span>' +
              '      </div>' +
              '      <input id="amb-tab-vol-' + tabIdx + '" class="ambience-range js-tab-vol" type="range" min="0" max="100" step="1" value="' + tvPct + '" style="--pct:' + tvPct + '%" data-tab-deck="' + tabIdx + '" aria-label="Tab ' + (tabIdx + 1) + ' volume">' +
              '    </div>' +
              '  </div>';
          }

          html +=
            '  <div class="ambience-note">Requires a desktop Chromium browser (Chrome or Edge). Choose a browser tab in the prompt and enable <strong>Share tab audio</strong>. Audio streams live through the shared Opus WebRTC mix using the bitrate slider in the header.</div>';
        }

        html +=
          '  <div id="amb-alert-box" class="ambience-alert hidden"></div>' +
          '</div>';
      } else {
        html +=
          '<div class="ambience-drawer-body">' +
          '  <div id="amb-alert-box" class="ambience-alert hidden"></div>' +
          '  <div class="ambience-card">' +
          '    <div class="ambience-track-sub">' +
          '      <span class="ambience-badge">Sound</span>' +
          '      <span id="amb-player-status-slot" class="ambience-status-slot">Waiting for DM</span>' +
          '    </div>' +
          '    <div id="amb-player-track-list" class="ambience-player-list"></div>' +
          '    <div class="ambience-slider-block" style="margin-top:6px">' +
          '      <div class="ambience-slider-head">' +
          '        <label for="amb-local-vol">Your Volume</label>' +
          '        <span id="amb-local-vol-val" class="font-mono" style="color:var(--color-accent)">' + (lMuted ? 'Muted' : (lVol + '%')) + '</span>' +
          '      </div>' +
          '      <input id="amb-local-vol" class="ambience-range" type="range" min="0" max="100" step="1" value="' + lVol + '" style="--pct:' + lVol + '%" aria-label="Your ambient audio volume">' +
          '    </div>' +
          '    <div class="ambience-transport-row" style="margin-top:2px">' +
          '      <button id="amb-local-mute-btn" type="button" class="btn sm ' + (lMuted ? 'danger' : 'surface') + '" aria-pressed="' + (lMuted ? 'true' : 'false') + '">' + (lMuted ? SVG.mute : SVG.vol) + '<span>' + (lMuted ? 'Muted' : 'Mute') + '</span></button>' +
          '    </div>' +
          '  </div>' +
          '  <div class="ambience-note">Playback is controlled by the DM. Your volume and mute settings are saved locally on this device.</div>' +
          '</div>';
      }

      el.innerHTML = html;

      var closeBtn = document.getElementById('amb-close-btn');
      if (closeBtn) closeBtn.addEventListener('click', function () {
        closePlayerSelectMenu();
        setAmbienceDrawerOpen(false);
      });

      if (isDm) {
        el.querySelectorAll('.js-sound-tab').forEach(function (tb) {
          tb.addEventListener('click', function () {
            closePlayerSelectMenu();
            soundPanelTab = tb.getAttribute('data-tab') || 'file';
            renderAmbienceDrawer();
          });
        });

        if (soundPanelTab === 'file') {
          var popBtn = document.getElementById('amb-populate-btn');
          if (popBtn) popBtn.addEventListener('click', openAmbienceScanModal);

          var clrBtn = document.getElementById('amb-catalog-clear-btn');
          if (clrBtn) {
            clrBtn.addEventListener('click', function () {
              closePlayerSelectMenu();
              ambienceCatalog = [];
              ambienceSearchQuery = '';
              ambienceCategoryFilter = 'all';
              try { localStorage.removeItem('vtt_ambience_catalog'); } catch (e) {}
              renderAmbienceDrawer();
              showToast('Track list cleared.');
            });
          }

          var resultsEl = document.getElementById('amb-catalog-results');
          var countEl = document.getElementById('amb-catalog-count');
          var refreshResults = function () {
            closePlayerSelectMenu();
            if (resultsEl) {
              resultsEl.innerHTML = buildAmbienceCatalogResultsHtml();
              bindAmbienceCatalogTrackButtons(resultsEl);
            }
            if (countEl && ambienceCatalog.length) {
              countEl.textContent = getFilteredAmbienceCatalog().length + ' / ' + ambienceCatalog.length;
            }
          };

          var searchEl = document.getElementById('amb-catalog-search');
          if (searchEl) {
            searchEl.addEventListener('input', function () {
              ambienceSearchQuery = searchEl.value || '';
              refreshResults();
            });
          }

          el.querySelectorAll('.js-amb-cat-chip').forEach(function (chip) {
            chip.addEventListener('click', function () {
              ambienceCategoryFilter = chip.getAttribute('data-filter') || 'all';
              el.querySelectorAll('.js-amb-cat-chip').forEach(function (c) {
                c.classList.toggle('active', c === chip);
              });
              refreshResults();
            });
          });

          bindAmbienceCatalogTrackButtons(resultsEl);
        } else if (soundPanelTab === 'tab' && ambienceCtrl) {
          el.querySelectorAll('.js-tab-bind').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var idx = Number(btn.getAttribute('data-tab-deck')) || 0;
              var res = ambienceCtrl.bindTabStream(idx);
              if (res && typeof res.then === 'function') {
                res.then(function (ok) {
                  if (ok) return;
                  var curSnap = ambienceCtrl ? ambienceCtrl.getSnapshot() : null;
                  var curTabRt = curSnap ? getAmbienceTabRuntime(curSnap, idx) : null;
                  if (curTabRt && curTabRt.errorText) showToast(curTabRt.errorText, true);
                });
              }
            });
          });
          el.querySelectorAll('.js-tab-play').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var idx = Number(btn.getAttribute('data-tab-deck')) || 0;
              ambienceCtrl.toggleTabPlay(idx);
            });
          });
          el.querySelectorAll('.js-tab-clear').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var idx = Number(btn.getAttribute('data-tab-deck')) || 0;
              ambienceCtrl.clearTabStream(idx);
            });
          });
          el.querySelectorAll('.js-tab-vol').forEach(function (volEl) {
            var idx = Number(volEl.getAttribute('data-tab-deck')) || 0;
            volEl.addEventListener('input', function () {
              var val = AMB.clampVolume(volEl.value);
              volEl.style.setProperty('--pct', val + '%');
              var valEl = document.getElementById('amb-tab-vol-val-' + idx);
              if (valEl) valEl.textContent = val + '%';
              if (ambienceCtrl) ambienceCtrl.setTabVolume(idx, val, true);
              clearTimeout(ambienceVolTimer);
              ambienceVolTimer = setTimeout(function () {
                if (ambienceCtrl) ambienceCtrl.setTabVolume(idx, val);
              }, 90);
            });
            volEl.addEventListener('change', function () {
              clearTimeout(ambienceVolTimer);
              if (ambienceCtrl) ambienceCtrl.setTabVolume(idx, AMB.clampVolume(volEl.value));
            });
          });
        }
      }

      if (isDm && ambienceCtrl) {
        var brEl = document.getElementById('amb-bitrate');
        var brVal = document.getElementById('amb-bitrate-val');
        if (brEl) {
          brEl.addEventListener('input', function () {
            var kbpsVal = AMB.clampBitrate(brEl.value);
            var pct = ((kbpsVal - 16) / (192 - 16)) * 100;
            brEl.style.setProperty('--pct', pct.toFixed(2) + '%');
            if (brVal) brVal.textContent = kbpsVal + ' kbps';
          });
          brEl.addEventListener('change', function () {
            ambienceCtrl.setBitrate(AMB.clampBitrate(brEl.value));
          });
        }

        el.querySelectorAll('.js-amb-load').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var idx = Number(btn.getAttribute('data-deck')) || 0;
            var inp = document.getElementById('amb-url-input-' + idx);
            var v = inp ? inp.value.trim() : '';
            ambienceDraftUrls[idx] = v;
            ambienceCtrl.loadUrl(idx, v, true);
          });
        });

        el.querySelectorAll('.js-amb-url').forEach(function (inp) {
          var idx = Number(inp.getAttribute('data-deck')) || 0;
          inp.addEventListener('input', function () { ambienceDraftUrls[idx] = inp.value; });
          inp.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
              e.preventDefault();
              var v = inp.value.trim();
              ambienceDraftUrls[idx] = v;
              ambienceCtrl.loadUrl(idx, v, true);
            }
          });
        });

        el.querySelectorAll('.js-amb-file').forEach(function (finp) {
          var idx = Number(finp.getAttribute('data-deck')) || 0;
          finp.addEventListener('change', function () {
            var file = finp.files && finp.files[0];
            if (file) {
              ambienceDraftUrls[idx] = '';
              ambienceCtrl.loadLocalFile(idx, file);
            }
            finp.value = '';
          });
        });

        el.querySelectorAll('.js-amb-play').forEach(function (pbtn) {
          pbtn.addEventListener('click', function () {
            var idx = Number(pbtn.getAttribute('data-deck')) || 0;
            var curSnap = ambienceCtrl.getSnapshot();
            var curDeck = getAmbienceDeckRuntime(curSnap, idx);
            if (curDeck.state.playing) ambienceCtrl.pause(idx);
            else ambienceCtrl.play(idx);
          });
        });

        el.querySelectorAll('.js-amb-loop').forEach(function (lbtn) {
          lbtn.addEventListener('click', function () {
            var idx = Number(lbtn.getAttribute('data-deck')) || 0;
            ambienceCtrl.toggleLoop(idx);
          });
        });

        el.querySelectorAll('.js-amb-stop').forEach(function (sbtn) {
          sbtn.addEventListener('click', function () {
            var idx = Number(sbtn.getAttribute('data-deck')) || 0;
            ambienceDraftUrls[idx] = '';
            ambienceCtrl.stopAndClear(idx);
          });
        });

        el.querySelectorAll('.js-amb-vol').forEach(function (volEl) {
          var idx = Number(volEl.getAttribute('data-deck')) || 0;
          volEl.addEventListener('input', function () {
            var val = AMB.clampVolume(volEl.value);
            volEl.style.setProperty('--pct', val + '%');
            var valEl = document.getElementById('amb-deck-vol-val-' + idx);
            if (valEl) valEl.textContent = val + '%';
            if (ambienceCtrl) ambienceCtrl.setDeckVolume(idx, val, true);
            clearTimeout(ambienceVolTimer);
            ambienceVolTimer = setTimeout(function () {
              if (ambienceCtrl) ambienceCtrl.setDeckVolume(idx, val);
            }, 90);
          });
          volEl.addEventListener('change', function () {
            clearTimeout(ambienceVolTimer);
            ambienceCtrl.setDeckVolume(idx, AMB.clampVolume(volEl.value));
          });
        });

        el.querySelectorAll('.js-amb-scrub').forEach(function (scrubEl) {
          var idx = Number(scrubEl.getAttribute('data-deck')) || 0;
          scrubEl.addEventListener('input', function () {
            ambienceScrubbing = true;
            var maxVal = Number(scrubEl.max) || 0;
            var val = Number(scrubEl.value) || 0;
            var pct = maxVal > 0 ? Math.max(0, Math.min(100, (val / maxVal) * 100)) : 0;
            scrubEl.style.setProperty('--pct', pct.toFixed(2) + '%');
            var curEl = document.getElementById('amb-time-cur-' + idx);
            if (curEl) curEl.textContent = AMB.formatTime(val);
          });
          var commitSeek = function () {
            var val = Number(scrubEl.value) || 0;
            ambienceScrubbing = false;
            ambienceCtrl.seekTo(idx, val);
          };
          scrubEl.addEventListener('change', commitSeek);
          scrubEl.addEventListener('pointerup', function () {
            if (ambienceScrubbing) commitSeek();
          });
        });
      } else if (ambienceCtrl) {
        var pVolEl = document.getElementById('amb-local-vol');
        var pVolVal = document.getElementById('amb-local-vol-val');
        var pMuteBtn = document.getElementById('amb-local-mute-btn');
        if (pVolEl) {
          pVolEl.addEventListener('input', function () {
            var val = AMB.clampVolume(pVolEl.value);
            pVolEl.style.setProperty('--pct', val + '%');
            ambienceCtrl.setLocalVolume(val);
            var curSnap = ambienceCtrl.getSnapshot();
            if (pVolVal) pVolVal.textContent = curSnap.localMuted ? 'Muted' : (val + '%');
          });
        }
        if (pMuteBtn) {
          pMuteBtn.addEventListener('click', function () {
            var curSnap = ambienceCtrl.getSnapshot();
            var nextMuted = !curSnap.localMuted;
            ambienceCtrl.setLocalMuted(nextMuted);
            var pMuteVal = document.getElementById('amb-local-mute-btn');
            if (pMuteVal) {
              pMuteVal.className = 'btn sm ' + (nextMuted ? 'danger' : 'surface');
              pMuteVal.setAttribute('aria-pressed', nextMuted ? 'true' : 'false');
              pMuteVal.innerHTML = (nextMuted ? SVG.mute : SVG.vol) + '<span>' + (nextMuted ? 'Muted' : 'Mute') + '</span>';
            }
            if (pVolVal) pVolVal.textContent = nextMuted ? 'Muted' : (curSnap.localVolume + '%');
          });
        }
      }

      updateAmbienceLiveElements(snap);
    }

    if (AMB && typeof AMB.createController === 'function') {
      ambienceCtrl = AMB.createController({
        isDm: isDm,
        transport: transport,
        sendAmbience: function (patch) {
          state.ambience = patch;
          if (isDm) sendMsg({ type: 'ambience:update', ambience: patch });
        },
        onStatusChange: function (snap) {
          if (!isDm) {
            syncPlayerAmbienceToolbar(snap);
            return;
          }
          syncAmbienceRailIndicators(snap);
          if (!ambienceDrawerOpen) return;
          var activeId = document.activeElement ? document.activeElement.id : '';
          if ((snap && snap.metaOnly) || activeId === 'amb-catalog-search' || soundPanelTab === 'file') {
            updateAmbienceLiveElements(snap);
          } else {
            renderAmbienceDrawer();
          }
        },
      });
    }

    function getOrderRowSubtitle(row) {
      if (row.tokenType === 'enemy') {
        return 'Enemy · ' + row.sizeCells + '×' + row.sizeCells;
      }
      if (!row.ownerPlayerId) return 'Player · Unassigned';
      var owner = (state.players || []).find(function (p) { return p.id === row.ownerPlayerId; });
      if (!owner) return 'Player · Offline';
      return owner.name + (owner.isOnline ? '' : ' (Offline)');
    }

    function renderOrderDrawer() {
      if (!isDm) return;
      var drawer = document.getElementById('order-drawer');
      if (!drawer) return;
      drawer.classList.toggle('hidden', !orderDrawerOpen);
      syncOrderButtons();
      if (!orderDrawerOpen) return;

      var game = state.room && state.room.game === 'AD&D' ? 'AD&D' : 'D&D';
      var sides = getInitDieSides();
      var ready = allOrderRowsScored();
      var pendingSet = Object.create(null);
      orderPendingIds.forEach(function (id) { pendingSet[id] = true; });
      var sortDirLabel = game === 'AD&D' ? 'Low → High' : 'High → Low';
      var activeTurnTok = orderTurnHighlightActive ? getActiveToken() : null;
      var activeTurnTokenId = activeTurnTok ? activeTurnTok.id : null;

      var rowsHtml = orderRows.length
        ? orderRows.map(function (r, idx) {
            var sc = computeOrderScore(r);
            var isPend = !!pendingSet[r.tokenId];
            var isTurnRow = Boolean(activeTurnTokenId && r.tokenId === activeTurnTokenId);
            var sub = getOrderRowSubtitle(r);
            var cls = 'order-row' + (r.tokenType === 'enemy' ? ' is-enemy' : '') + (isPend ? ' is-pending' : '') + (isTurnRow ? ' is-active-turn' : '');
            return '<div class="' + cls + '" draggable="true" data-ord-idx="' + idx + '" data-ord-id="' + C.escapeHtml(r.tokenId) + '">' +
              '  <span class="order-grip" data-grip="1" title="Drag to reorder">&#8942;&#8942;</span>' +
              '  <div class="order-name-cell">' +
              '    <span class="order-tok-name" title="' + C.escapeHtml(r.name) + '">' + C.escapeHtml(r.name) + '</span>' +
              '    <span class="order-tok-meta">' + C.escapeHtml(sub) + '</span>' +
              '  </div>' +
              '  <input class="order-num-input font-mono js-ord-mod" data-ord-idx="' + idx + '" data-ord-id="' + C.escapeHtml(r.tokenId) + '" type="number" step="1" value="' + C.escapeHtml(r.modifier) + '" placeholder="—" aria-label="' + C.escapeHtml(r.name) + ' modifier">' +
              '  <div class="order-roll-cell">' +
              '    <input class="order-num-input font-mono js-ord-roll" data-ord-idx="' + idx + '" data-ord-id="' + C.escapeHtml(r.tokenId) + '" type="number" step="1" value="' + C.escapeHtml(r.roll) + '" placeholder="—" aria-label="' + C.escapeHtml(r.name) + ' roll">' +
              '    <button type="button" class="order-roll-btn js-ord-roll-one" data-ord-id="' + C.escapeHtml(r.tokenId) + '" title="Roll d' + sides + ' for ' + C.escapeHtml(r.name) + '">d' + sides + '</button>' +
              '  </div>' +
              '  <span class="order-score font-mono' + (sc === null ? ' empty' : '') + '" data-ord-score="' + idx + '">' + (sc === null ? '—' : sc) + '</span>' +
              '</div>';
          }).join('')
        : '<div class="muted-note" style="padding:20px 8px;text-align:center">No tokens on the board yet.</div>';

      drawer.innerHTML =
        '<div class="order-drawer-head">' +
        '  <div style="min-width:0">' +
        '    <div class="font-display" style="font-size:17px;font-weight:700;color:var(--color-accent)">Initiative Order</div>' +
        '    <div class="muted-note font-mono">System: <strong style="color:var(--color-font)">' + C.escapeHtml(game) + ' · d' + sides + '</strong></div>' +
        '  </div>' +
        '  <button id="ord-close-x" type="button" class="btn ghost icon" style="flex-shrink:0" title="Hide Initiative drawer" aria-label="Hide Initiative drawer">' + SVG.x + '</button>' +
        '</div>' +
        '<div class="order-actions">' +
        '  <button id="ord-new" type="button" class="btn sm surface order-act-tall" title="Reset ' + getRoundWord() + ' to 1, lock turns, and reset matrix">New Encounter</button>' +
        '  <div class="order-act-stack">' +
        '    <button id="ord-pub" type="button" class="btn sm surface" title="Prompt online players to roll publicly">Player Roll:Public</button>' +
        '    <button id="ord-sil" type="button" class="btn sm surface" title="Prompt players to post modifiers silently">Player Roll:Silent</button>' +
        '  </div>' +
        '  <button id="ord-mon" type="button" class="btn sm surface order-act-tall" title="Silently roll d' + sides + ' for all enemies">Roll Enemies</button>' +
        '  <button id="ord-go" type="button" class="btn sm primary order-act-tall"' + (ready ? '' : ' disabled') + ' title="Apply this turn order and start at first token">GO!</button>' +
        '</div>' +
        (orderStatusText
          ? '<div class="order-status-bar"><span>' + C.escapeHtml(orderStatusText) + '</span></div>'
          : '') +
        '<div class="order-matrix-wrap">' +
        '  <div class="order-matrix-head">' +
        '    <span></span>' +
        '    <span>Name</span>' +
        '    <span style="text-align:center">Mod</span>' +
        '    <span style="text-align:center">Roll</span>' +
        '    <span style="text-align:center">Score</span>' +
        '  </div>' +
        rowsHtml +
        '</div>' +
        '<div class="order-drawer-foot">' +
        '  <span id="ord-foot-sort">Sort: ' + sortDirLabel + (orderAutoSortArmed ? ' · Auto' : ' · Manual') + '</span>' +
        '  <button id="ord-keep-loop" type="button" class="order-keep-btn' + (orderKeepInitiative ? ' is-active' : '') + '" aria-pressed="' + (orderKeepInitiative ? 'true' : 'false') + '" title="' + (orderKeepInitiative ? 'Keep initiative between ' + getRoundWord().toLowerCase() + 's: ON (click to reset each ' + getRoundWord().toLowerCase() + ')' : 'Keep initiative between ' + getRoundWord().toLowerCase() + 's: OFF (click to preserve order across ' + getRoundWord().toLowerCase() + 's)') + '" aria-label="Keep initiative across ' + getRoundWord().toLowerCase() + 's">' + (orderKeepInitiative ? SVG.cycle : SVG.cycleOff) + '</button>' +
        '  <span id="ord-foot-ready" class="order-foot-right">' + (ready ? 'Ready to GO!' : 'Enter all scores to unlock GO!') + '</span>' +
        '</div>';

      function refreshGoAndFoot() {
        var isReady = allOrderRowsScored();
        var goBtn = document.getElementById('ord-go');
        if (goBtn) goBtn.disabled = !isReady;
        var sortEl = document.getElementById('ord-foot-sort');
        if (sortEl) sortEl.textContent = 'Sort: ' + sortDirLabel + (orderAutoSortArmed ? ' · Auto' : ' · Manual');
        var readyEl = document.getElementById('ord-foot-ready');
        if (readyEl) readyEl.textContent = isReady ? 'Ready to GO!' : 'Enter all scores to unlock GO!';
      }

      var keepLoopBtn = document.getElementById('ord-keep-loop');
      if (keepLoopBtn) {
        keepLoopBtn.addEventListener('click', function () {
          orderKeepInitiative = !orderKeepInitiative;
          keepLoopBtn.classList.toggle('is-active', orderKeepInitiative);
          keepLoopBtn.setAttribute('aria-pressed', orderKeepInitiative ? 'true' : 'false');
          keepLoopBtn.innerHTML = orderKeepInitiative ? SVG.cycle : SVG.cycleOff;
          var rw = getRoundWord().toLowerCase();
          keepLoopBtn.title = orderKeepInitiative
            ? ('Keep initiative between ' + rw + 's: ON (click to reset each ' + rw + ')')
            : ('Keep initiative between ' + rw + 's: OFF (click to preserve order across ' + rw + 's)');
        });
      }

      document.getElementById('ord-close-x').addEventListener('click', function () {
        setOrderDrawerOpen(false, false);
      });
      document.getElementById('ord-new').addEventListener('click', function () {
        orderTurnHighlightActive = false;
        sendMsg({ type: 'turn:setRound', roundNumber: 1 });
        sendMsg({ type: 'turn:toggleLock', turnLock: true });
        syncOrderRowsWithTokens(true);
        orderStatusText = getRoundWord() + ' reset to 1 · Turn Lock ON.';
        renderOrderDrawer();
      });
      document.getElementById('ord-pub').addEventListener('click', function () {
        sendMsg({ type: 'init:saveMods', mods: collectOrderModsMap() });
        orderAutoSortArmed = true;
        sendMsg({ type: 'init:start', mode: 'public' });
      });
      document.getElementById('ord-sil').addEventListener('click', function () {
        sendMsg({ type: 'init:saveMods', mods: collectOrderModsMap() });
        orderAutoSortArmed = true;
        sendMsg({ type: 'init:start', mode: 'silent' });
      });
      document.getElementById('ord-mon').addEventListener('click', function () {
        orderAutoSortArmed = true;
        sendMsg({ type: 'init:rollEnemies' });
      });
      document.getElementById('ord-go').addEventListener('click', function () {
        if (!allOrderRowsScored()) return;
        var orderIds = orderRows.map(function (r) { return r.tokenId; });
        var mods = collectOrderModsMap();
        orderTurnHighlightActive = true;
        orderPendingIds = [];
        orderStatusText = '';
        sendMsg({ type: 'init:applyOrder', order: orderIds, mods: mods });
        renderOrderDrawer();
        showToast('Initiative order applied — Turn Lock ON.');
      });

      function bindOrderNumInput(inp, fieldKey, fieldSelector) {
        inp.addEventListener('input', function () {
          var i = Number(inp.getAttribute('data-ord-idx'));
          if (!orderRows[i]) return;
          orderRows[i][fieldKey] = inp.value;
          var sc = computeOrderScore(orderRows[i]);
          var scEl = drawer.querySelector('[data-ord-score="' + i + '"]');
          if (scEl) {
            scEl.textContent = sc === null ? '—' : String(sc);
            scEl.classList.toggle('empty', sc === null);
          }
          refreshGoAndFoot();
        });
        function commitField() {
          var i = Number(inp.getAttribute('data-ord-idx'));
          var row = orderRows[i];
          if (!row) return;
          var tid = row.tokenId;
          var wasFocused = document.activeElement === inp;
          row[fieldKey] = inp.value;
          if (sortOrderRowsByInitiative(true)) {
            renderOrderDrawer();
            if (wasFocused) {
              var nextInp = drawer.querySelector(fieldSelector + '[data-ord-id="' + tid + '"]');
              if (nextInp) nextInp.focus();
            }
          } else {
            refreshGoAndFoot();
          }
        }
        inp.addEventListener('change', commitField);
        inp.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            commitField();
          }
        });
      }

      drawer.querySelectorAll('.js-ord-mod').forEach(function (inp) {
        bindOrderNumInput(inp, 'modifier', '.js-ord-mod');
      });

      drawer.querySelectorAll('.js-ord-roll').forEach(function (inp) {
        bindOrderNumInput(inp, 'roll', '.js-ord-roll');
      });

      drawer.querySelectorAll('.js-ord-roll-one').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var tid = btn.getAttribute('data-ord-id');
          var row = orderRows.find(function (r) { return r.tokenId === tid; });
          sendMsg({ type: 'init:rollOne', tokenId: tid, modifier: row ? row.modifier : '' });
        });
      });

      var gripDown = false;
      drawer.querySelectorAll('.order-grip').forEach(function (g) {
        g.addEventListener('mousedown', function () { gripDown = true; });
        g.addEventListener('mouseup', function () { gripDown = false; });
        g.addEventListener('touchstart', function () { gripDown = true; }, { passive: true });
        g.addEventListener('touchend', function () { gripDown = false; }, { passive: true });
      });
      var clearDragClasses = function () {
        drawer.querySelectorAll('.order-row').forEach(function (el) {
          el.classList.remove('is-dragging', 'drag-over-top', 'drag-over-bottom');
        });
      };
      drawer.querySelectorAll('.order-row').forEach(function (rowEl) {
        rowEl.addEventListener('dragstart', function (e) {
          if (!gripDown) {
            e.preventDefault();
            return;
          }
          orderDragIdx = Number(rowEl.getAttribute('data-ord-idx'));
          rowEl.classList.add('is-dragging');
          if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', String(orderDragIdx));
          }
        });
        rowEl.addEventListener('dragover', function (e) {
          if (orderDragIdx === null) return;
          e.preventDefault();
          var targetIdx = Number(rowEl.getAttribute('data-ord-idx'));
          if (targetIdx === orderDragIdx) return;
          var rect = rowEl.getBoundingClientRect();
          var after = e.clientY > rect.top + rect.height / 2;
          rowEl.classList.toggle('drag-over-top', !after);
          rowEl.classList.toggle('drag-over-bottom', after);
          if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        });
        rowEl.addEventListener('dragleave', function () {
          rowEl.classList.remove('drag-over-top', 'drag-over-bottom');
        });
        rowEl.addEventListener('drop', function (e) {
          if (orderDragIdx === null) return;
          e.preventDefault();
          var targetIdx = Number(rowEl.getAttribute('data-ord-idx'));
          var rect = rowEl.getBoundingClientRect();
          var after = e.clientY > rect.top + rect.height / 2;
          clearDragClasses();
          if (targetIdx !== orderDragIdx) {
            var moved = orderRows.splice(orderDragIdx, 1)[0];
            var insertIdx = targetIdx;
            if (orderDragIdx < targetIdx) insertIdx -= 1;
            if (after) insertIdx += 1;
            insertIdx = Math.max(0, Math.min(orderRows.length, insertIdx));
            orderRows.splice(insertIdx, 0, moved);
          }
          orderDragIdx = null;
          gripDown = false;
          orderAutoSortArmed = false;
          renderOrderDrawer();
        });
        rowEl.addEventListener('dragend', function () {
          orderDragIdx = null;
          gripDown = false;
          clearDragClasses();
        });
      });
    }

    function closeInitModal(fade) {
      clearTimeout(initModalFadeTimer);
      initModalFadeTimer = null;
      var modalRoot = document.getElementById('init-modal-root');
      initPrompt = null;
      if (!modalRoot) return;
      var backdrop = modalRoot.querySelector('.init-modal-backdrop');
      if (fade && backdrop) {
        backdrop.classList.add('fading-out');
        initModalFadeTimer = setTimeout(function () {
          if (!initPrompt && modalRoot) modalRoot.innerHTML = '';
        }, 260);
      } else {
        modalRoot.innerHTML = '';
      }
    }

    function renderInitModal() {
      var modalRoot = document.getElementById('init-modal-root');
      if (!modalRoot) return;
      if (!initPrompt || !initPrompt.tokens || !initPrompt.tokens.length) {
        closeInitModal(false);
        return;
      }
      var isPublic = initPrompt.mode === 'public';
      var actLabel = isPublic ? 'Roll' : 'Post';
      var title = isPublic ? 'Roll Initiative' : 'Post Initiative Modifier';
      var subText = isPublic
        ? 'Enter your action modifier and press Roll to roll 1d' + initPrompt.dieSides + ' publicly.'
        : 'Enter your action modifier and press Post. Rolls are made silently for the DM.';

      var rowsHtml = initPrompt.tokens.map(function (t, idx) {
        var avatar = t.imageUrl
          ? '<img class="init-prompt-avatar" src="' + C.escapeHtml(t.imageUrl) + '" alt="">'
          : '<div class="init-prompt-avatar" style="display:flex;align-items:center;justify-content:center;font-weight:700">' + C.escapeHtml((t.name || '?').charAt(0).toUpperCase()) + '</div>';
        return '<div class="init-prompt-row' + (t.done ? ' done' : '') + '">' +
          avatar +
          '  <div class="flex-1" style="min-width:0">' +
          '    <div style="font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + C.escapeHtml(t.name) + '</div>' +
          '    <div class="muted-note" style="font-size:11px">' + (t.done ? (isPublic ? 'Rolled' : 'Posted') : 'Action modifier') + '</div>' +
          '  </div>' +
          '  <input class="input sm font-mono init-prompt-input js-init-mod" data-init-idx="' + idx + '" type="number" step="1" value="' + C.escapeHtml(t.modifier) + '"' + (t.done ? ' disabled' : '') + ' aria-label="' + C.escapeHtml(t.name) + ' initiative modifier">' +
          '  <button type="button" class="btn sm primary js-init-submit" data-init-idx="' + idx + '"' + (t.done ? ' disabled' : '') + '>' + (t.done ? 'Done' : actLabel) + '</button>' +
          '</div>';
      }).join('');

      modalRoot.innerHTML =
        '<div class="init-modal-backdrop">' +
        '  <div class="init-modal" role="dialog" aria-modal="true" aria-label="' + C.escapeHtml(title) + '">' +
        '    <div class="init-modal-head">' +
        '      <div>' +
        '        <div style="font-size:14px;font-weight:700;color:var(--color-accent)">' + C.escapeHtml(title) + '</div>' +
        '        <div class="muted-note" style="font-size:11px">' + C.escapeHtml(initPrompt.roundLabel || (getRoundWord() + ' ' + state.room.roundNumber)) + ' · ' + C.escapeHtml(state.room.game || 'D&D') + ' · d' + initPrompt.dieSides + '</div>' +
        '      </div>' +
        '    </div>' +
        '    <div class="init-modal-body">' +
        '      <div class="muted-note" style="font-size:12px">' + C.escapeHtml(subText) + '</div>' +
        rowsHtml +
        '    </div>' +
        '  </div>' +
        '</div>';

      modalRoot.querySelectorAll('.js-init-mod').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var i = Number(inp.getAttribute('data-init-idx'));
          if (initPrompt && initPrompt.tokens[i]) initPrompt.tokens[i].modifier = inp.value;
        });
        inp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            var i = Number(inp.getAttribute('data-init-idx'));
            var btn = modalRoot.querySelector('.js-init-submit[data-init-idx="' + i + '"]');
            if (btn && !btn.disabled) btn.click();
          }
        });
      });

      modalRoot.querySelectorAll('.js-init-submit').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (!initPrompt) return;
          var i = Number(btn.getAttribute('data-init-idx'));
          var tok = initPrompt.tokens[i];
          if (!tok || tok.done) return;
          var inp = modalRoot.querySelector('.js-init-mod[data-init-idx="' + i + '"]');
          var modVal = parseInitNum(inp ? inp.value : tok.modifier);
          if (modVal === null) modVal = 0;
          tok.modifier = String(modVal);
          tok.done = true;
          sendMsg({
            type: isPublic ? 'init:submitPublic' : 'init:submitSilent',
            sessionId: initPrompt.sessionId,
            tokenId: tok.tokenId,
            modifier: modVal,
            animMode: isPublic ? diceAnimMode : 'off',
          });
          var allDone = initPrompt.tokens.every(function (t) { return t.done; });
          if (allDone) {
            closeInitModal(true);
          } else {
            renderInitModal();
          }
        });
      });

      var firstInp = modalRoot.querySelector('.js-init-mod:not([disabled])');
      if (firstInp) {
        firstInp.focus();
        firstInp.select();
      }
    }

    function syncDmToolsBtn() {
      syncLeftDrawerRail();
    }

    function renderDmDrawer() {
      var drawer = document.getElementById('dm-drawer');
      syncDmToolsBtn();
      if (!isDm || !dmPanelOpen) {
        drawer.classList.add('hidden');
        if (diceOverlay3D && typeof diceOverlay3D.refreshLayout === 'function') {
          diceOverlay3D.refreshLayout();
        }
        return;
      }
      var prevTab = drawer.getAttribute('data-active-tab');
      var prevBodyEl = drawer.querySelector('.dm-drawer-body');
      var prevScrollTop = (!drawer.classList.contains('hidden') && prevTab === dmPanelTab && prevBodyEl) ? prevBodyEl.scrollTop : 0;

      drawer.classList.remove('hidden');
      if (diceOverlay3D && typeof diceOverlay3D.refreshLayout === 'function') {
        diceOverlay3D.refreshLayout();
      }

      var sel = getSelectedToken();
      var ownerOpts = function (chosenId) {
        return (
          '<option value="">DM Controlled</option>' +
          state.players.map(function (p) {
            return '<option value="' + C.escapeHtml(p.id) + '"' + (chosenId === p.id ? ' selected' : '') + '>' + C.escapeHtml(p.name) + (p.role === 'dm' ? ' (DM)' : '') + '</option>';
          }).join('')
        );
      };

      var bodyHtml = '';
      if (dmPanelTab === 'tokens') {
        bodyHtml +=
          '<div>' +
          '  <button id="bd-grid-snap-btn" type="button" class="btn grid-snap-toggle' + (state.room.gridSnap === false ? ' is-unbound' : '') + '" aria-pressed="' + (state.room.gridSnap !== false ? 'true' : 'false') + '" title="Saved in .map as GRID_SNAP=1 (bound) or GRID_SNAP=0 (free)">' +
          '    <span>Bind Tokens to Grid</span>' +
          '    <span class="grid-snap-state">' + (state.room.gridSnap !== false ? 'ON' : 'OFF (FREE)') + '</span>' +
          '  </button>' +
          '</div>';
        if (sel) {
          var selOffMap = (sel.gridX + (sel.sizeCells || 1) <= 0 || sel.gridX >= state.room.gridCols || sel.gridY + (sel.sizeCells || 1) <= 0 || sel.gridY >= state.room.gridRows);
          var etDvUnit = (M.normalizeUnitType ? M.normalizeUnitType(state.room && state.room.unitType) : String((state.room && state.room.unitType) || '').trim());
          var etDvLbl = etDvUnit ? (' (' + etDvUnit + ')') : ' (units)';
          bodyHtml +=
            '<form id="dm-edit-tok" class="surface-box stack-sm" style="border-color:var(--color-accent)">' +
            '  <div class="row-between"><strong style="font-size:13px;color:var(--color-accent)">Selected: ' + C.escapeHtml(sel.name) + (selOffMap ? ' <span class="offmap-badge">OFF-MAP</span>' : '') + '</strong>' +
            '  <button id="dm-del-tok" type="button" class="btn danger sm">' + SVG.trash + '<span>Remove</span></button></div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Name</label><input id="et-name" class="input sm" required value="' + C.escapeHtml(sel.name) + '"></div>' +
            '    <div><label class="field-label muted">Type</label><select id="et-type" class="select sm"><option value="player"' + (sel.tokenType !== 'enemy' ? ' selected' : '') + '>Player</option><option value="enemy"' + (sel.tokenType === 'enemy' ? ' selected' : '') + '>Enemy</option></select></div>' +
            '  </div>' +
            '  <div><label class="field-label muted">Assigned Player</label><select id="et-owner" class="select sm">' + ownerOpts(sel.ownerPlayerId) + '</select></div>' +
            '  <div><div class="row-between"><label class="field-label muted">Token Image URL</label>' + uploadLinkHtml('et-url-upload', 'Upload') + '</div><input id="et-url" class="input sm mono" required value="' + C.escapeHtml(sel.imageUrl) + '"></div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Cell</label><input id="et-coord" class="input sm mono upper" value="' + M.gridToChessCoord(sel.gridX, sel.gridY, state.room.gridRows, sel.sizeCells || 1) + '"></div>' +
            '    <div><label class="field-label muted">Size</label><select id="et-size" class="select sm mono">' +
                 [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (sel.sizeCells === n ? ' selected' : '') + '>' + n + '×' + n + '</option>'; }).join('') +
            '    </select></div>' +
            '  </div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Init Mod</label><input id="et-init" class="input sm mono" type="number" min="1" max="99" step="1" value="' + (M.normalizeInitiativeMod ? M.normalizeInitiativeMod(sel.initiativeMod) : 1) + '" title="Initiative Modifier (positive integer)"></div>' +
            '    <div><label class="field-label muted">Dark Vision' + C.escapeHtml(etDvLbl) + '</label><input id="et-darkvision" class="input sm mono" type="number" min="0" max="10000" step="any" value="' + (M.normalizeDarkVision ? M.normalizeDarkVision(sel.darkVision) : 0) + '" title="Dark Vision range in map units (0 = none)"></div>' +
            '  </div>' +
            '  <div id="et-cond-wrap"><label class="field-label muted">Conditions</label>' + condPickerHtml(sel.conditions) + '</div>' +
            '  <div class="row-between"><input id="et-color" type="color" value="' + C.escapeHtml(sel.ringColor) + '" style="width:42px;height:28px;border:none;background:none;cursor:pointer">' +
            '  <button type="submit" class="btn primary sm">Apply Changes</button></div>' +
            '</form>';
        }
        var ntDvUnit = (M.normalizeUnitType ? M.normalizeUnitType(state.room && state.room.unitType) : String((state.room && state.room.unitType) || '').trim());
        var ntDvLbl = ntDvUnit ? (' (' + ntDvUnit + ')') : ' (units)';
        bodyHtml +=
          '<form id="dm-new-tok" class="stack-sm">' +
          '  <div class="row-between"><strong style="font-size:13px;color:var(--color-accent)">Add Token to Board</strong>' + (C.TOKEN_PRESETS.length ? '<span class="muted-note">Click preset or drag to map</span>' : '') + '</div>' +
          (C.TOKEN_PRESETS.length
            ? '  <div class="row-wrap">' +
                 C.TOKEN_PRESETS.map(function (p, i) {
                   return '<button type="button" class="preset-chip js-preset-tok" draggable="true" data-idx="' + i + '"><img src="' + C.escapeHtml(C.resolveAssetUrl(p.url)) + '" alt=""><span>' + C.escapeHtml(p.label) + '</span></button>';
                 }).join('') +
              '  </div>'
            : '') +
          '  <div class="grid-2">' +
          '    <div><label class="field-label muted">Token Name</label><input id="nt-name" class="input sm" required placeholder="e.g. Goblin Skirmisher"></div>' +
          '    <div><label class="field-label muted">Type</label><select id="nt-type" class="select sm"><option value="player">Player</option><option value="enemy">Enemy</option></select></div>' +
          '  </div>' +
          '  <div><label class="field-label muted">Assign Owner</label><select id="nt-owner" class="select sm">' + ownerOpts('') + '</select></div>' +
          '  <div><div class="row-between"><label class="field-label muted">Token Image URL</label>' + uploadLinkHtml('nt-url-upload', 'Upload') + '</div><input id="nt-url" class="input sm mono" required placeholder="https://example.com/token.png or Upload"></div>' +
          '  <div class="grid-2">' +
          '    <div><label class="field-label muted">Location</label><input id="nt-coord" class="input sm mono upper" required value="A1"></div>' +
          '    <div><label class="field-label muted">Size</label><select id="nt-size" class="select sm mono"><option value="1">1×1</option><option value="2">2×2</option><option value="3">3×3</option><option value="4">4×4</option></select></div>' +
          '  </div>' +
          '  <div class="grid-2">' +
          '    <div><label class="field-label muted">Init Mod</label><input id="nt-init" class="input sm mono" type="number" min="1" max="99" step="1" value="1" title="Initiative Modifier (positive integer)"></div>' +
          '    <div><label class="field-label muted">Dark Vision' + C.escapeHtml(ntDvLbl) + '</label><input id="nt-darkvision" class="input sm mono" type="number" min="0" max="10000" step="any" value="0" title="Dark Vision range in map units (0 = none)"></div>' +
          '  </div>' +
          '  <div id="nt-cond-wrap"><label class="field-label muted">Conditions (optional)</label>' + condPickerHtml([]) + '</div>' +
          '  <div class="row-between">' +
          '    <input id="nt-color" type="color" value="#f59e0b" style="width:42px;height:28px;border:none;background:none;cursor:pointer">' +
          '    <div class="row"><div id="nt-drag" draggable="true" class="btn sm" style="cursor:grab">Drag to Map</div><button type="submit" class="btn primary sm">Place Token</button></div>' +
          '  </div>' +
          '</form>';
      } else if (dmPanelTab === 'items') {
        var itemsList = state.items || [];
        bodyHtml +=
          '<div class="stack-sm">' +
          '  <div class="row-between"><strong style="font-size:13px;color:var(--color-accent)">Map Items (' + itemsList.length + ')</strong><span class="muted-note">Right-click item &rarr; Item Edit</span></div>' +
          (itemsList.length
            ? itemsList.map(function (it) {
                var badge = it.layer === 'sky' ? 'SKY' : 'FLOOR';
                var badgeColor = it.layer === 'sky' ? 'var(--color-accent)' : 'var(--color-muted)';
                var iwItem = it.widthCells || 1;
                var ihItem = it.heightCells || 1;
                var iOpac = M.normalizeOpacity ? M.normalizeOpacity(it.opacity) : 1;
                var itActive = it.active !== false;
                var itOffMap = (it.gridX + iwItem <= 0 || it.gridX >= state.room.gridCols || it.gridY + ihItem <= 0 || it.gridY >= state.room.gridRows);
                return (
                  '<div class="map-item" style="gap:8px">' +
                  '  <div style="min-width:0;flex:1">' +
                  '    <div class="row" style="gap:6px"><span class="font-mono" style="font-size:10px;font-weight:700;color:' + badgeColor + '">[' + badge + ']</span>' +
                  '    <span style="font-size:12px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' + (!itActive ? ';opacity:0.6' : '') + '">' + C.escapeHtml(it.name) + '</span>' +
                  (!itActive ? '<span class="offmap-badge">INACTIVE</span>' : '') +
                  (itOffMap ? '<span class="offmap-badge">OFF-MAP</span>' : '') + '</div>' +
                  '    <div class="muted-note font-mono">' + M.gridToChessCoord(it.gridX, it.gridY, state.room.gridRows, ihItem) + ' · ' + iwItem + '×' + ihItem + (it.rotation ? ' · ' + it.rotation + '°' : '') + (iOpac < 1 ? ' · ' + Math.round(iOpac * 100) + '%' : '') + '</div>' +
                  '  </div>' +
                  '  <div class="row" style="gap:4px;flex-shrink:0">' +
                  '    <button type="button" class="btn sm ' + (itActive ? 'surface' : 'ghost') + ' js-item-toggle" data-id="' + C.escapeHtml(it.id) + '" title="' + (itActive ? 'Deactivate item (hide)' : 'Activate item (show)') + '">' + (itActive ? SVG.eye : SVG.eyeOff) + '</button>' +
                  '    <button type="button" class="btn sm surface js-item-edit" data-id="' + C.escapeHtml(it.id) + '">Edit</button>' +
                  '    <button type="button" class="btn sm danger js-item-del" data-id="' + C.escapeHtml(it.id) + '" title="Remove item">' + SVG.trash + '</button>' +
                  '  </div>' +
                  '</div>'
                );
              }).join('')
            : '<div class="muted-note" style="padding:8px 0">No map items placed yet.</div>') +
          '</div>' +
          '<form id="dm-new-item" class="divider-top stack-sm">' +
          '  <strong style="font-size:13px;color:var(--color-accent)">Add Map Item</strong>' +
          '  <div class="grid-2">' +
          '    <div><label class="field-label muted">Item Name</label><input id="ni-name" class="input sm" required placeholder="e.g. Oak Canopy"></div>' +
          '    <div><label class="field-label muted">Layer</label><select id="ni-layer" class="select sm"><option value="floor">Floor (behind tokens)</option><option value="sky">Sky (over tokens)</option></select></div>' +
          '  </div>' +
          '  <div><div class="row-between"><label class="field-label muted">Image URL</label>' + uploadLinkHtml('ni-url-upload', 'Upload') + '</div><input id="ni-url" class="input sm mono" required placeholder="https://example.com/item.png or Upload"></div>' +
          '  <div class="grid-2">' +
          '    <div><label class="field-label muted">Location</label><input id="ni-coord" class="input sm mono upper" required value="A1"></div>' +
          '    <div><label class="field-label muted">Rotation (° CW, 0–360)</label><input id="ni-rot" class="input sm mono" type="number" min="0" max="360" step="any" value="0"></div>' +
          '  </div>' +
          '  <div class="grid-2">' +
          '    <div><label class="field-label muted">Width (1–12)</label><input id="ni-w" class="input sm mono" type="number" min="1" max="12" value="2"></div>' +
          '    <div><label class="field-label muted">Height (1–12)</label><input id="ni-h" class="input sm mono" type="number" min="1" max="12" value="2"></div>' +
          '  </div>' +
          '  <div class="grid-2">' +
          '    <div><label class="field-label muted" for="ni-opacity">Opacity (<span id="ni-opacity-val" class="font-mono">1.00</span>)</label><input id="ni-opacity" type="range" min="0" max="1" step="0.05" value="1" style="width:100%;margin-top:6px" title="0 = invisible, 1 = fully visible"></div>' +
          '    <div><label class="field-label muted" for="ni-active">Status</label><select id="ni-active" class="select sm"><option value="1" selected>Active (On)</option><option value="0">Inactive (Off)</option></select></div>' +
          '  </div>' +
          '  <div><label class="field-label muted">Notes (optional)</label><input id="ni-notes" class="input sm" placeholder="e.g. Blocks view from above"></div>' +
          '  <button type="submit" class="btn primary sm">Place Map Item</button>' +
          '</form>';
      } else if (dmPanelTab === 'board') {
        bodyHtml =
          '<form id="dm-board-form" class="stack-md">' +
          '  <div><label class="field-label">Room Name</label><input id="bd-name" class="input" maxlength="60" placeholder="Optional room title" value="' + C.escapeHtml(state.room.name) + '"></div>' +
          '  <div><div class="row-between"><label class="field-label">Battlemap Link</label><span class="row">' + uploadLinkHtml('bd-url-upload', 'Upload') + '<button id="bd-clear-bg" type="button" class="link-accent">No Image</button></span></div>' +
          '  <input id="bd-url" class="input mono" placeholder="URL, uploaded image, or blank for grid + color" value="' + C.escapeHtml(state.room.bgImageUrl) + '"></div>' +
          '  <div class="grid-2">' +
          '    <div><label class="field-label muted">Columns (A..)</label><input id="bd-cols" class="input mono" type="number" min="4" max="52" value="' + state.room.gridCols + '"></div>' +
          '    <div><label class="field-label muted">Lines (1..)</label><input id="bd-rows" class="input mono" type="number" min="4" max="40" value="' + state.room.gridRows + '"></div>' +
          '  </div>' +
          '  <div class="board-scale-section">' +
          '    <div class="board-scale-title">Scale</div>' +
          '    <div class="grid-2 align-end">' +
          '      <div><label class="field-label muted" for="bd-dpi">Square DPI</label><input id="bd-dpi" class="input mono" type="number" min="28" max="160" value="' + state.room.cellSize + '"></div>' +
          '      <div><div id="bd-scale-readout" class="board-scale-readout mono" aria-live="polite"></div></div>' +
          '      <div><label class="field-label muted" for="bd-units-per-sq">Units per Square</label><input id="bd-units-per-sq" class="input mono" type="number" min="0.01" max="10000" step="any" value="' + (M.normalizeUnitsPerSquare ? M.normalizeUnitsPerSquare(state.room.unitsPerSquare) : 5) + '"></div>' +
          '      <div><label class="field-label muted" for="bd-unit-type">Unit Type</label><input id="bd-unit-type" class="input" maxlength="16" placeholder="e.g. ft, m" value="' + C.escapeHtml(M.normalizeUnitType ? M.normalizeUnitType(state.room.unitType) : '') + '"></div>' +
          '    </div>' +
          '  </div>' +
          '  <div class="grid-3">' +
          '    <div><label class="field-label muted">Background</label><input id="bd-bg-color" type="color" value="' + C.escapeHtml(state.room.bgColor || C.getDefaultBgColor()) + '" style="width:100%;height:34px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-input)"></div>' +
          '    <div><label class="field-label muted">Grid Color</label><input id="bd-color" type="color" value="' + C.escapeHtml(state.room.gridColor || C.getDefaultGridColor()) + '" style="width:100%;height:34px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-input)"></div>' +
          '    <div><label class="field-label muted" for="bd-opacity">Grid Opacity (<span id="bd-opacity-val" class="font-mono">' + Number(state.room.gridOpacity != null ? state.room.gridOpacity : 0.28).toFixed(2) + '</span>)</label><input id="bd-opacity" type="range" min="0" max="1" step="0.05" value="' + (state.room.gridOpacity != null ? state.room.gridOpacity : 0.28) + '" style="width:100%;margin-top:8px"></div>' +
          '  </div>' +
          '  <div class="grid-2">' +
          '    <div><label class="field-label muted">Game System</label><select id="bd-game" class="select" aria-label="Game system">' +
          '      <option value="AD&amp;D"' + ((M.normalizeGame ? M.normalizeGame(state.room.game) : 'D&D') === 'AD&D' ? ' selected' : '') + '>AD&amp;D</option>' +
          '      <option value="D&amp;D"' + ((M.normalizeGame ? M.normalizeGame(state.room.game) : 'D&D') === 'D&D' ? ' selected' : '') + '>D&amp;D</option>' +
          '    </select></div>' +
          '    <div><label class="field-label muted">Fog Extend (0–4 squares)</label><input id="bd-fog-extend" class="input mono" type="number" min="0" max="4" step="any" value="' + (M.normalizeFogExtend ? M.normalizeFogExtend(state.room.fogExtend) : 0) + '" title="Extend every fog edge on all sides (clamped to map borders). 0 = exact grid cells."></div>' +
          '  </div>' +
          (function () {
            var lInt = M.normalizeLightIntensity ? M.normalizeLightIntensity(state.room.lightIntensity) : 1;
            var lHue = M.normalizeLightHue ? M.normalizeLightHue(state.room.lightHue) : '#ffffff';
            var obsBlock = M.normalizeObstaclesBlockLight ? M.normalizeObstaclesBlockLight(state.room.obstaclesBlockLight) : true;
            var obsInvis = M.normalizeObstaclesInvisible ? M.normalizeObstaclesInvisible(state.room.obstaclesInvisible) : false;
            return (
              '  <div class="board-scale-section">' +
              '    <div class="board-scale-title">Lighting</div>' +
              '    <div class="grid-2">' +
              '      <div>' +
              '        <div class="row-between"><label class="field-label muted" for="bd-light-hue">Light Hue</label><span class="row" style="gap:6px"><span id="bd-light-hue-val" class="muted-note font-mono">' + C.escapeHtml(lHue) + '</span><button id="bd-light-hue-reset" type="button" class="link-accent">White</button></span></div>' +
              '        <input id="bd-light-hue" type="color" value="' + C.escapeHtml(lHue) + '" style="width:100%;height:34px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-input);cursor:pointer">' +
              '      </div>' +
              '      <div>' +
              '        <div class="row-between"><label class="field-label muted" for="bd-light-intensity">Light Intensity</label><span id="bd-light-intensity-val" class="muted-note font-mono">' + lInt.toFixed(2) + '</span></div>' +
              '        <div style="height:34px;display:flex;align-items:center"><input id="bd-light-intensity" type="range" min="0" max="1" step="0.05" value="' + lInt + '" style="width:100%;margin:0;cursor:pointer" title="0 = totally black, 1 = full ambient light"></div>' +
              '      </div>' +
              '    </div>' +
              '    <button id="bd-obstacles-block-light-btn" type="button" class="btn grid-snap-toggle' + (obsBlock ? '' : ' is-unbound') + '" aria-pressed="' + (obsBlock ? 'true' : 'false') + '" title="Saved in .map as OBSTACLES_BLOCK_LIGHT=1 (on) or OBSTACLES_BLOCK_LIGHT=0 (off). When ON, active obstacles block token line of sight and visibility.">' +
              '      <span>Obstacles Block Visibility &amp; Light</span>' +
              '      <span class="grid-snap-state">' + (obsBlock ? 'ON' : 'OFF') + '</span>' +
              '    </button>' +
              '    <button id="bd-obstacles-invisible-btn" type="button" class="btn grid-snap-toggle' + (obsInvis ? '' : ' is-unbound') + '" aria-pressed="' + (obsInvis ? 'true' : 'false') + '" title="Saved in .map as OBSTACLES_INVISIBLE=1 (on) or OBSTACLES_INVISIBLE=0 (off). When ON, obstacle shapes are hidden for everyone.">' +
              '      <span>Obstacles are Invisible</span>' +
              '      <span class="grid-snap-state">' + (obsInvis ? 'ON' : 'OFF') + '</span>' +
              '    </button>' +
              '  </div>'
            );
          })() +
          (function () {
            function formatSignedBrightness(val) {
              var n = Number(val);
              if (!isFinite(n)) n = 0;
              n = Math.max(-1, Math.min(1, n));
              if (Math.abs(n) < 0.005) return '0.00';
              return (n > 0 ? '+' : '') + n.toFixed(2);
            }
            function animDialSvg(id, kind, degVal, titleText) {
              var angle = ((Number(degVal) || 0) % 360 + 360) % 360;
              var ticks = '';
              for (var ti = 0; ti < 12; ti++) {
                var ang = ti * 30;
                var isCard = (ti % 3 === 0);
                var rIn = isCard ? 20 : 22.5;
                ticks += '<line x1="28" y1="' + (28 - 25.5) + '" x2="28" y2="' + (28 - rIn) + '" class="anim-dial-tick' + (isCard ? ' is-cardinal' : '') + '" transform="rotate(' + ang + ' 28 28)"/>';
              }
              var pointer = kind === 'dir'
                ? '<g class="anim-dial-hand" transform="rotate(' + angle + ' 28 28)">' +
                    '<line x1="28" y1="28" x2="28" y2="10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
                    '<polygon points="28,4.5 23.2,12.5 32.8,12.5" fill="currentColor"/>' +
                  '</g>'
                : '<g class="anim-dial-hand" transform="rotate(' + angle + ' 28 28)">' +
                    '<rect x="20" y="20" width="16" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.65"/>' +
                    '<line x1="28" y1="20" x2="28" y2="9.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
                    '<polygon points="28,4.5 24,10.5 32,10.5" fill="currentColor"/>' +
                  '</g>';
              return (
                '<div id="' + id + '" class="anim-dial" role="slider" tabindex="0" aria-label="' + C.escapeHtml(titleText) + '" aria-valuemin="0" aria-valuemax="360" aria-valuenow="' + Math.round(angle) + '" title="' + C.escapeHtml(titleText) + ' (drag to snap every 5°)">' +
                '  <svg viewBox="0 0 56 56" width="52" height="52" aria-hidden="true">' +
                '    <circle cx="28" cy="28" r="25.5" class="anim-dial-ring"/>' +
                     ticks +
                     pointer +
                '    <circle cx="28" cy="28" r="2.6" class="anim-dial-pivot"/>' +
                '  </svg>' +
                '</div>'
              );
            }
            function animPanelHtml(prefix, titleText, descText, rawCfg) {
              var cfg = M.normalizeLayerAnimation ? M.normalizeLayerAnimation(rawCfg) : { enabled: false, imageUrl: '', rotation: 0, direction: 0, speed: 0, opacity: 1, scale: 1, brightness: 0 };
              var brVal = (cfg.brightness !== undefined && isFinite(Number(cfg.brightness))) ? Math.max(-1, Math.min(1, Number(cfg.brightness))) : 0;
              return (
                '  <div class="layer-anim-card">' +
                '    <div class="row-between">' +
                '      <div style="min-width:0">' +
                '        <div class="layer-anim-title">' + C.escapeHtml(titleText) + '</div>' +
                '        <div class="muted-note" style="font-size:10px">' + C.escapeHtml(descText) + '</div>' +
                '      </div>' +
                '      <button id="' + prefix + '-toggle" type="button" class="btn sm layer-anim-toggle' + (cfg.enabled ? ' is-on' : '') + '" aria-pressed="' + (cfg.enabled ? 'true' : 'false') + '">' + (cfg.enabled ? 'ON' : 'OFF') + '</button>' +
                '    </div>' +
                '    <div>' +
                '      <div class="row-between"><label class="field-label muted" for="' + prefix + '-url">Image URL</label><span class="row">' + uploadLinkHtml(prefix + '-upload', 'Upload') + '<button id="' + prefix + '-clear" type="button" class="link-accent">Clear</button></span></div>' +
                '      <input id="' + prefix + '-url" class="input sm mono" placeholder="https://example.com/rain.png or Upload" value="' + C.escapeHtml(cfg.imageUrl) + '">' +
                '    </div>' +
                '    <div class="grid-2 anim-dial-grid">' +
                '      <div class="anim-angle-field">' +
                '        <label class="field-label muted" for="' + prefix + '-rot">Rotation (° CW)</label>' +
                '        <div class="anim-angle-row">' +
                           animDialSvg(prefix + '-rot-dial', 'rot', cfg.rotation, 'Rotation gauge (5° steps)') +
                '          <input id="' + prefix + '-rot" class="input sm mono" type="number" min="0" max="360" step="any" value="' + cfg.rotation + '" title="Clockwise angle in degrees (0 points up)">' +
                '        </div>' +
                '      </div>' +
                '      <div class="anim-angle-field">' +
                '        <label class="field-label muted" for="' + prefix + '-dir">Direction (° CW)</label>' +
                '        <div class="anim-angle-row">' +
                           animDialSvg(prefix + '-dir-dial', 'dir', cfg.direction, 'Direction gauge (5° steps)') +
                '          <input id="' + prefix + '-dir" class="input sm mono" type="number" min="0" max="360" step="any" value="' + cfg.direction + '" title="Clockwise movement direction in degrees (0 points up)">' +
                '        </div>' +
                '      </div>' +
                '    </div>' +
                '    <div class="grid-2">' +
                '      <div><label class="field-label muted" for="' + prefix + '-speed">Speed (px/s)</label><input id="' + prefix + '-speed" class="input sm mono" type="number" min="0" max="2000" step="any" value="' + cfg.speed + '" title="Movement speed in screen pixels per second"></div>' +
                '      <div><label class="field-label muted" for="' + prefix + '-scale">Scale</label><input id="' + prefix + '-scale" class="input sm mono" type="number" min="0.05" max="10" step="any" value="' + (cfg.scale !== undefined ? cfg.scale : 1) + '" title="Image scale factor (1 = original size)"></div>' +
                '    </div>' +
                '    <div><label class="field-label muted" for="' + prefix + '-opacity">Opacity (<span id="' + prefix + '-opacity-val" class="font-mono">' + cfg.opacity.toFixed(2) + '</span>)</label><input id="' + prefix + '-opacity" type="range" min="0" max="1" step="0.05" value="' + cfg.opacity + '" style="width:100%;margin-top:4px" title="0 = invisible, 1 = fully visible"></div>' +
                '    <div><label class="field-label muted" for="' + prefix + '-brightness">Brightness (<span id="' + prefix + '-brightness-val" class="font-mono">' + formatSignedBrightness(brVal) + '</span>)</label><input id="' + prefix + '-brightness" class="anim-brightness-slider" type="range" min="-1" max="1" step="0.05" value="' + brVal + '" title="-1 = darken to black, 0 = original, +1 = lighten to white"></div>' +
                '  </div>'
              );
            }
            return (
              '  <div class="board-scale-section">' +
              '    <div class="board-scale-title">Ambient Animations</div>' +
              animPanelHtml('bd-ov', 'Overlay Animation (Top)', 'Topmost layer tiled 1:1 over entire viewport', state.room.overlayAnimation) +
              animPanelHtml('bd-un', 'Underlay Animation (Bottom)', 'Visible only through transparent map & item areas', state.room.underlayAnimation) +
              '  </div>'
            );
          })() +
          '  <button type="submit" class="btn primary lg">Update Board for All Players</button>' +
          '</form>' +
          '<div class="divider-top stack-sm" style="margin-top:16px">' +
          '  <strong style="font-size:13px;color:var(--color-accent)">Jump Table to Another Map</strong>' +
          (premadeMaps.length
            ? premadeMaps.map(function (m) {
                return '<div class="map-item"><div class="font-mono" style="font-size:11px;font-weight:700;color:var(--color-accent)">' + C.escapeHtml(m.filename) + '</div>' +
                  '<button type="button" class="btn primary sm js-board-jumpfile" data-file="' + C.escapeHtml(m.filename) + '">Jump All</button></div>';
              }).join('')
            : '') +
          '  <div class="row"><input id="bj-remote" class="input sm mono flex-1" type="url" placeholder="https://example.com/map.map"><button id="bj-remote-btn" type="button" class="btn sm">Jump URL</button></div>' +
          '  <div class="row" style="gap:6px"><label class="btn sm flex-1" style="cursor:pointer" title="Select .map file (optionally with local images)">' + SVG.upload + '<span>Upload .map</span><input id="bj-upload" type="file" accept=".map,.txt,text/plain,image/*" multiple class="hidden"></label>' +
          '  <label class="btn sm surface" style="cursor:pointer" title="Select folder with .map and images"><span>Folder</span><input id="bj-folder-upload" type="file" webkitdirectory directory multiple class="hidden"></label></div>' +
          '  <form id="dm-jump-form" class="stack-sm" style="padding-top:6px">' +
          '    <input id="bj-name" class="input sm" maxlength="60" placeholder="New map title (optional)" value="' + C.escapeHtml(state.room.name) + '">' +
          '    <div><div class="row-between"><label class="field-label muted">Image URL (optional)</label>' + uploadLinkHtml('bj-url-upload', 'Upload') + '</div><input id="bj-url" class="input sm mono" placeholder="Image URL (optional)" value="' + C.escapeHtml(state.room.bgImageUrl) + '"></div>' +
          '    <div class="row-between"><span class="muted-note">Background Color</span><input id="bj-bg-color" type="color" value="' + C.escapeHtml(state.room.bgColor || C.getDefaultBgColor()) + '" style="width:56px;height:28px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-input)"></div>' +
          '    <div class="grid-3">' +
          '      <input id="bj-cols" class="input sm mono" type="number" min="4" max="52" value="' + state.room.gridCols + '">' +
          '      <input id="bj-rows" class="input sm mono" type="number" min="4" max="40" value="' + state.room.gridRows + '">' +
          '      <input id="bj-dpi" class="input sm mono" type="number" min="28" max="160" value="' + state.room.cellSize + '">' +
          '    </div>' +
          '    <label class="row muted-note" style="cursor:pointer"><input id="bj-clear" type="checkbox" checked> Clear existing tokens on jump</label>' +
          '    <button type="submit" class="btn primary lg">Jump DM &amp; Players Here</button>' +
          '  </form>' +
          '</div>';
      } else {
        var ambDraft = ambienceCtrl ? ambienceCtrl.getSnapshot().state : state.ambience;
        var currentTxt = M.serializeMapConfigText(state.room, state.tokens, state.items || [], state.fogItems || [], ambDraft, state.obstacles || [], state.lights || []);
        bodyHtml =
          '<div class="stack-sm"><strong style="font-size:13px;color:var(--color-accent)">Export Current Setup</strong>' +
          '  <div class="row"><button id="tf-dl" type="button" class="btn primary sm">' + SVG.download + '<span>Download .map</span></button>' +
          '  <button id="tf-copy" type="button" class="btn sm">' + SVG.copy + '<span>Copy Text</span></button></div></div>' +
          '<div class="divider-top stack-sm"><div><strong style="font-size:13px;color:var(--color-accent)">Load Remote .map URL</strong></div>' +
          '  <div class="row"><input id="tf-remote" class="input sm mono flex-1" type="url" placeholder="https://example.com/map.map">' +
          '  <button id="tf-remote-btn" type="button" class="btn sm">Load URL</button></div></div>' +
          '<div class="divider-top stack-sm"><div class="row-between" style="flex-wrap:wrap;gap:6px"><strong style="font-size:13px;color:var(--color-accent)">Load or Edit .map Data</strong>' +
          '  <div class="row" style="gap:6px"><label class="btn sm" style="cursor:pointer" title="Select .map file (optionally with local images)">' + SVG.upload + '<span>Upload .map</span><input id="tf-upload" type="file" accept=".map,.txt,text/plain,image/*" multiple class="hidden"></label>' +
          '  <label class="btn sm surface" style="cursor:pointer" title="Select folder with .map and images"><span>Folder</span><input id="tf-folder-upload" type="file" webkitdirectory directory multiple class="hidden"></label></div></div>' +
          '  <textarea id="tf-draft" class="textarea sm mono" rows="10" spellcheck="false">' + C.escapeHtml(currentTxt) + '</textarea>' +
          '  <button id="tf-apply" type="button" class="btn primary lg">Apply Text Config to Board</button></div>';
      }

      drawer.innerHTML =
        '<div class="dm-drawer-head">' +
        '  <div><div class="font-display" style="font-size:17px;font-weight:700;color:var(--color-accent)">Map Tools</div>' +
        (auth.dmPasscode ? '<div class="muted-note font-mono">Co-DM Passcode: <strong style="color:var(--color-font)">' + C.escapeHtml(auth.dmPasscode) + '</strong></div>' : '') +
        '  </div><button id="dm-drawer-close" type="button" class="btn ghost icon" style="flex-shrink:0" title="Hide Map Tools drawer" aria-label="Hide Map Tools drawer">' + SVG.x + '</button></div>' +
        '<div class="dm-drawer-tabs"><div class="tabs-grid">' +
        '  <button type="button" class="tab-btn js-dm-tab' + (dmPanelTab === 'tokens' ? ' active' : '') + '" data-tab="tokens">Tokens (' + state.tokens.length + ')</button>' +
        '  <button type="button" class="tab-btn js-dm-tab' + (dmPanelTab === 'items' ? ' active' : '') + '" data-tab="items">Items (' + (state.items || []).length + ')</button>' +
        '  <button type="button" class="tab-btn js-dm-tab' + (dmPanelTab === 'board' ? ' active' : '') + '" data-tab="board">Grid &amp; Map</button>' +
        '  <button type="button" class="tab-btn js-dm-tab' + (dmPanelTab === 'textfile' ? ' active' : '') + '" data-tab="textfile">Text (.map)</button>' +
        '</div></div>' +
        '<div class="dm-drawer-body">' + bodyHtml + '</div>';
      drawer.setAttribute('data-active-tab', dmPanelTab);
      if (prevScrollTop > 0) {
        var nextBodyEl = drawer.querySelector('.dm-drawer-body');
        if (nextBodyEl) nextBodyEl.scrollTop = prevScrollTop;
      }

      document.getElementById('dm-drawer-close').addEventListener('click', function () {
        setDmPanelOpen(false);
      });
      drawer.querySelectorAll('.js-dm-tab').forEach(function (tb) {
        tb.addEventListener('click', function () {
          dmPanelTab = tb.getAttribute('data-tab');
          if (dmPanelTab === 'board') {
            M.listStaticPremadeMaps().then(function (r) { premadeMaps = r.summaries; renderDmDrawer(); });
          }
          renderDmDrawer();
        });
      });

      if (dmPanelTab === 'tokens') {
        var gridSnapBtn = document.getElementById('bd-grid-snap-btn');
        if (gridSnapBtn) {
          gridSnapBtn.addEventListener('click', function () {
            var nextSnap = !(state.room.gridSnap !== false);
            sendMsg({
              type: 'board:update',
              patch: { gridSnap: nextSnap },
            });
          });
        }
        bindImageUploadInput('nt-url-upload', 'nt-url', 'token', showToast);
        var editForm = document.getElementById('dm-edit-tok');
        if (editForm && sel) {
          bindImageUploadInput('et-url-upload', 'et-url', 'token', showToast);
          var etCondWrap = document.getElementById('et-cond-wrap');
          bindCondPicker(etCondWrap, null);
          document.getElementById('dm-del-tok').addEventListener('click', function () {
            sendMsg({ type: 'token:delete', tokenId: sel.id });
          });
          editForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var sz = Number(document.getElementById('et-size').value) || 1;
            var pos = M.chessCoordToGrid(document.getElementById('et-coord').value, state.room.gridCols, state.room.gridRows, { widthCells: sz, heightCells: sz, allowOffMap: isDm, allowFloat: isDm });
            sendMsg({
              type: 'token:update',
              tokenId: sel.id,
              patch: {
                name: document.getElementById('et-name').value.trim(),
                tokenType: document.getElementById('et-type').value === 'enemy' ? 'enemy' : 'player',
                imageUrl: document.getElementById('et-url').value.trim(),
                ownerPlayerId: document.getElementById('et-owner').value || null,
                ringColor: document.getElementById('et-color').value,
                sizeCells: sz,
                gridX: pos.gridX,
                gridY: pos.gridY,
                conditions: readCondPicker(etCondWrap),
                initiativeMod: M.normalizeInitiativeMod ? M.normalizeInitiativeMod(document.getElementById('et-init').value) : 1,
                darkVision: M.normalizeDarkVision ? M.normalizeDarkVision(document.getElementById('et-darkvision').value) : 0,
              },
            });
          });
        }
        var ntCondWrap = document.getElementById('nt-cond-wrap');
        bindCondPicker(ntCondWrap, null);
        drawer.querySelectorAll('.js-preset-tok').forEach(function (btn) {
          var p = C.TOKEN_PRESETS[Number(btn.getAttribute('data-idx'))];
          btn.addEventListener('click', function () {
            document.getElementById('nt-url').value = p.url;
            document.getElementById('nt-color').value = p.defaultColor;
          });
          btn.addEventListener('dragstart', function (e) {
            var payload = { name: p.label, imageUrl: p.url, sizeCells: 1, ownerPlayerId: null, ringColor: p.defaultColor, conditions: [], initiativeMod: 1, darkVision: 0, notes: '' };
            board.setActiveDragToken(payload);
            try { e.dataTransfer.setData('application/x-vtt-token', JSON.stringify(payload)); } catch (err) {}
          });
          btn.addEventListener('dragend', function () { board.setActiveDragToken(null); });
        });
        var customDrag = document.getElementById('nt-drag');
        if (customDrag) {
          customDrag.addEventListener('dragstart', function (e) {
            var dragUrl = document.getElementById('nt-url').value.trim();
            if (!dragUrl) {
              e.preventDefault();
              showToast('Enter a Token Image URL before dragging to the map.', true);
              return;
            }
            var payload = {
              name: document.getElementById('nt-name').value.trim() || 'Token',
              tokenType: document.getElementById('nt-type').value === 'enemy' ? 'enemy' : 'player',
              imageUrl: dragUrl,
              sizeCells: Math.max(1, Math.min(4, Number(document.getElementById('nt-size').value) || 1)),
              ownerPlayerId: document.getElementById('nt-owner').value || null,
              ringColor: document.getElementById('nt-color').value,
              conditions: readCondPicker(ntCondWrap),
              initiativeMod: M.normalizeInitiativeMod ? M.normalizeInitiativeMod(document.getElementById('nt-init').value) : 1,
              darkVision: M.normalizeDarkVision ? M.normalizeDarkVision(document.getElementById('nt-darkvision').value) : 0,
              notes: '',
            };
            board.setActiveDragToken(payload);
            try { e.dataTransfer.setData('application/x-vtt-token', JSON.stringify(payload)); } catch (err) {}
          });
          customDrag.addEventListener('dragend', function () { board.setActiveDragToken(null); });
        }
        document.getElementById('dm-new-tok').addEventListener('submit', function (e) {
          e.preventDefault();
          var sz = Number(document.getElementById('nt-size').value) || 1;
          var pos = M.chessCoordToGrid(document.getElementById('nt-coord').value, state.room.gridCols, state.room.gridRows, { widthCells: sz, heightCells: sz, allowOffMap: isDm, allowFloat: isDm });
          sendMsg({
            type: 'token:create',
            token: {
              name: document.getElementById('nt-name').value.trim(),
              tokenType: document.getElementById('nt-type').value === 'enemy' ? 'enemy' : 'player',
              imageUrl: document.getElementById('nt-url').value.trim(),
              gridX: pos.gridX, gridY: pos.gridY, sizeCells: sz,
              ownerPlayerId: document.getElementById('nt-owner').value || null,
              ringColor: document.getElementById('nt-color').value,
              conditions: readCondPicker(ntCondWrap),
              initiativeMod: M.normalizeInitiativeMod ? M.normalizeInitiativeMod(document.getElementById('nt-init').value) : 1,
              darkVision: M.normalizeDarkVision ? M.normalizeDarkVision(document.getElementById('nt-darkvision').value) : 0,
              notes: '',
            },
          });
        });
      } else if (dmPanelTab === 'items') {
        drawer.querySelectorAll('.js-item-toggle').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = btn.getAttribute('data-id');
            var found = (state.items || []).find(function (it) { return it.id === id; });
            if (!found) return;
            var nextAct = found.active === false;
            sendMsg({ type: 'item:update', itemId: id, patch: { active: nextAct } });
          });
        });
        drawer.querySelectorAll('.js-item-edit').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = btn.getAttribute('data-id');
            var found = (state.items || []).find(function (it) { return it.id === id; });
            if (!found) return;
            openDmContextMenu({
              clientX: Math.max(24, window.innerWidth - 740),
              clientY: 84,
              gridX: found.gridX,
              gridY: found.gridY,
              token: null,
              item: found,
              initialView: 'itemEdit',
            });
          });
        });
        drawer.querySelectorAll('.js-item-del').forEach(function (btn) {
          btn.addEventListener('click', function () {
            sendMsg({ type: 'item:delete', itemId: btn.getAttribute('data-id') });
          });
        });
        bindImageUploadInput('ni-url-upload', 'ni-url', 'item', showToast);
        var niOpacEl = document.getElementById('ni-opacity');
        var niOpacValEl = document.getElementById('ni-opacity-val');
        if (niOpacEl && niOpacValEl) {
          niOpacEl.addEventListener('input', function () {
            var v = M.normalizeOpacity ? M.normalizeOpacity(niOpacEl.value) : 1;
            niOpacValEl.textContent = v.toFixed(2);
          });
        }
        document.getElementById('dm-new-item').addEventListener('submit', function (e) {
          e.preventDefault();
          var iw = Math.max(1, Math.min(12, Math.round(Number(document.getElementById('ni-w').value) || 1)));
          var ih = Math.max(1, Math.min(12, Math.round(Number(document.getElementById('ni-h').value) || 1)));
          var ipos = M.chessCoordToGrid(document.getElementById('ni-coord').value, state.room.gridCols, state.room.gridRows, { widthCells: iw, heightCells: ih, allowOffMap: isDm, allowFloat: isDm });
          sendMsg({
            type: 'item:create',
            item: {
              name: document.getElementById('ni-name').value.trim(),
              layer: document.getElementById('ni-layer').value === 'sky' ? 'sky' : 'floor',
              imageUrl: document.getElementById('ni-url').value.trim(),
              gridX: ipos.gridX,
              gridY: ipos.gridY,
              widthCells: iw,
              heightCells: ih,
              rotation: M.normalizeRotation ? M.normalizeRotation(document.getElementById('ni-rot').value) : 0,
              opacity: M.normalizeOpacity ? M.normalizeOpacity(document.getElementById('ni-opacity').value) : 1,
              active: document.getElementById('ni-active').value !== '0',
              notes: document.getElementById('ni-notes').value.trim(),
            },
          });
        });
      } else if (dmPanelTab === 'board') {
        function updateBoardScaleReadout() {
          var ro = document.getElementById('bd-scale-readout');
          var dpiEl = document.getElementById('bd-dpi');
          var upsEl = document.getElementById('bd-units-per-sq');
          var utEl = document.getElementById('bd-unit-type');
          if (!ro || !dpiEl || !upsEl || !utEl) return;
          var dpiVal = Number(dpiEl.value);
          var upsVal = Number(upsEl.value);
          var unitLabel = String(utEl.value || '').trim() || 'unit';
          if (isFinite(dpiVal) && dpiVal > 0 && isFinite(upsVal) && upsVal > 0) {
            var pxPerUnit = Math.round((dpiVal / upsVal) * 100) / 100;
            ro.textContent = '1 ' + unitLabel + ' = ' + pxPerUnit + ' px';
          } else {
            ro.textContent = '1 ' + unitLabel + ' = \u2014 px';
          }
        }

        function readAnimForm(prefix, fallbackCfg) {
          var toggleEl = document.getElementById(prefix + '-toggle');
          var urlEl = document.getElementById(prefix + '-url');
          var rotEl = document.getElementById(prefix + '-rot');
          var dirEl = document.getElementById(prefix + '-dir');
          var spdEl = document.getElementById(prefix + '-speed');
          var sclEl = document.getElementById(prefix + '-scale');
          var opEl = document.getElementById(prefix + '-opacity');
          var brEl = document.getElementById(prefix + '-brightness');
          var raw = {
            enabled: toggleEl ? (toggleEl.getAttribute('aria-pressed') === 'true') : Boolean(fallbackCfg && fallbackCfg.enabled),
            imageUrl: urlEl ? urlEl.value.trim() : ((fallbackCfg && fallbackCfg.imageUrl) || ''),
            rotation: rotEl ? rotEl.value : ((fallbackCfg && fallbackCfg.rotation) || 0),
            direction: dirEl ? dirEl.value : ((fallbackCfg && fallbackCfg.direction) || 0),
            speed: spdEl ? spdEl.value : ((fallbackCfg && fallbackCfg.speed) || 0),
            scale: sclEl ? sclEl.value : ((fallbackCfg && fallbackCfg.scale !== undefined) ? fallbackCfg.scale : 1),
            opacity: opEl ? opEl.value : ((fallbackCfg && fallbackCfg.opacity !== undefined) ? fallbackCfg.opacity : 1),
            brightness: brEl ? brEl.value : ((fallbackCfg && fallbackCfg.brightness !== undefined) ? fallbackCfg.brightness : 0),
          };
          return M.normalizeLayerAnimation ? M.normalizeLayerAnimation(raw) : raw;
        }

        function updateLiveBoardPreview() {
          if (!isDm) return;
          var nameEl = document.getElementById('bd-name');
          var urlEl = document.getElementById('bd-url');
          var bgColEl = document.getElementById('bd-bg-color');
          var colsEl = document.getElementById('bd-cols');
          var rowsEl = document.getElementById('bd-rows');
          var dpiEl = document.getElementById('bd-dpi');
          var upsEl = document.getElementById('bd-units-per-sq');
          var utEl = document.getElementById('bd-unit-type');
          var gridColEl = document.getElementById('bd-color');
          var opacEl = document.getElementById('bd-opacity');
          var fogExtEl = document.getElementById('bd-fog-extend');
          var gameEl = document.getElementById('bd-game');
          var lightIntEl = document.getElementById('bd-light-intensity');
          var lightHueEl = document.getElementById('bd-light-hue');

          var rawCols = colsEl ? Number(colsEl.value) : state.room.gridCols;
          var rawRows = rowsEl ? Number(rowsEl.value) : state.room.gridRows;
          var rawDpi = dpiEl ? Number(dpiEl.value) : state.room.cellSize;
          var rawUps = upsEl ? Number(upsEl.value) : state.room.unitsPerSquare;
          var rawOpac = opacEl ? Number(opacEl.value) : state.room.gridOpacity;
          var rawFogExt = fogExtEl ? Number(fogExtEl.value) : state.room.fogExtend;
          var rawLightInt = lightIntEl ? Number(lightIntEl.value) : state.room.lightIntensity;

          if (nameEl) state.room.name = nameEl.value.trim();
          if (urlEl) state.room.bgImageUrl = urlEl.value.trim();
          if (bgColEl) state.room.bgColor = bgColEl.value;
          if (isFinite(rawCols) && rawCols >= 4) {
            state.room.gridCols = Math.min(52, Math.max(4, Math.round(rawCols)));
          }
          if (isFinite(rawRows) && rawRows >= 4) {
            state.room.gridRows = Math.min(40, Math.max(4, Math.round(rawRows)));
          }
          if (isFinite(rawDpi) && rawDpi >= 20) {
            state.room.cellSize = Math.min(160, Math.max(28, Math.round(rawDpi)));
          }
          if (isFinite(rawUps) && rawUps > 0) {
            state.room.unitsPerSquare = M.normalizeUnitsPerSquare ? M.normalizeUnitsPerSquare(rawUps) : rawUps;
          }
          if (utEl) {
            state.room.unitType = M.normalizeUnitType ? M.normalizeUnitType(utEl.value) : utEl.value.trim();
          }
          if (gridColEl) state.room.gridColor = gridColEl.value;
          if (isFinite(rawOpac)) {
            state.room.gridOpacity = Math.max(0, Math.min(1, Math.round(rawOpac * 100) / 100));
          }
          if (isFinite(rawFogExt)) {
            state.room.fogExtend = M.normalizeFogExtend ? M.normalizeFogExtend(rawFogExt) : Math.max(0, Math.min(4, rawFogExt));
          }
          if (lightIntEl && isFinite(rawLightInt)) {
            state.room.lightIntensity = M.normalizeLightIntensity ? M.normalizeLightIntensity(rawLightInt) : Math.max(0, Math.min(1, rawLightInt));
            var liValEl = document.getElementById('bd-light-intensity-val');
            if (liValEl) liValEl.textContent = state.room.lightIntensity.toFixed(2);
          }
          if (lightHueEl) {
            state.room.lightHue = M.normalizeLightHue ? M.normalizeLightHue(lightHueEl.value) : lightHueEl.value;
            var lhValEl = document.getElementById('bd-light-hue-val');
            if (lhValEl) lhValEl.textContent = state.room.lightHue;
          }
          if (gameEl) {
            state.room.game = M.normalizeGame ? M.normalizeGame(gameEl.value) : gameEl.value;
          }
          state.room.overlayAnimation = readAnimForm('bd-ov', state.room.overlayAnimation);
          state.room.underlayAnimation = readAnimForm('bd-un', state.room.underlayAnimation);

          board.update({ room: state.room });
          updateBoardScaleReadout();

          var hdrRoom = document.getElementById('hdr-room-name');
          if (hdrRoom && state.room.name) hdrRoom.textContent = state.room.name;
        }

        bindImageUploadInput('bd-url-upload', 'bd-url', 'bg', showToast);
        var clearBgBtn = document.getElementById('bd-clear-bg');
        if (clearBgBtn) {
          clearBgBtn.addEventListener('click', function () {
            var urlInp = document.getElementById('bd-url');
            if (urlInp) urlInp.value = '';
            updateLiveBoardPreview();
          });
        }

        ['bd-dpi', 'bd-units-per-sq', 'bd-unit-type'].forEach(function (id) {
          var el = document.getElementById(id);
          if (el) el.addEventListener('input', updateBoardScaleReadout);
        });
        updateBoardScaleReadout();

        var bdOpacInp = document.getElementById('bd-opacity');
        var bdOpacVal = document.getElementById('bd-opacity-val');
        if (bdOpacInp && bdOpacVal) {
          bdOpacInp.addEventListener('input', function () {
            var n = Number(bdOpacInp.value);
            bdOpacVal.textContent = (isFinite(n) ? n : 0.28).toFixed(2);
          });
        }

        var bdLightHueReset = document.getElementById('bd-light-hue-reset');
        if (bdLightHueReset) {
          bdLightHueReset.addEventListener('click', function () {
            var lhInp = document.getElementById('bd-light-hue');
            if (lhInp) lhInp.value = '#ffffff';
            updateLiveBoardPreview();
          });
        }
        var bdObsBlockLightBtn = document.getElementById('bd-obstacles-block-light-btn');
        if (bdObsBlockLightBtn) {
          bdObsBlockLightBtn.addEventListener('click', function () {
            var nextBlock = !(M.normalizeObstaclesBlockLight ? M.normalizeObstaclesBlockLight(state.room.obstaclesBlockLight) : (state.room.obstaclesBlockLight !== false));
            state.room.obstaclesBlockLight = nextBlock;
            bdObsBlockLightBtn.classList.toggle('is-unbound', !nextBlock);
            bdObsBlockLightBtn.setAttribute('aria-pressed', nextBlock ? 'true' : 'false');
            var stSpan = bdObsBlockLightBtn.querySelector('.grid-snap-state');
            if (stSpan) stSpan.textContent = nextBlock ? 'ON' : 'OFF';
            board.update({ room: state.room });
          });
        }
        var bdObsInvisBtn = document.getElementById('bd-obstacles-invisible-btn');
        if (bdObsInvisBtn) {
          bdObsInvisBtn.addEventListener('click', function () {
            var nextInvis = !(M.normalizeObstaclesInvisible ? M.normalizeObstaclesInvisible(state.room.obstaclesInvisible) : Boolean(state.room.obstaclesInvisible));
            state.room.obstaclesInvisible = nextInvis;
            bdObsInvisBtn.classList.toggle('is-unbound', !nextInvis);
            bdObsInvisBtn.setAttribute('aria-pressed', nextInvis ? 'true' : 'false');
            var stSpan = bdObsInvisBtn.querySelector('.grid-snap-state');
            if (stSpan) stSpan.textContent = nextInvis ? 'ON' : 'OFF';
            board.update({ room: state.room });
          });
        }

        function wireAngleDial(dialId, inputId) {
          var dial = document.getElementById(dialId);
          var inp = document.getElementById(inputId);
          if (!dial || !inp) return;
          var hand = dial.querySelector('.anim-dial-hand');
          function normDeg(v) {
            var n = Number(v);
            if (!isFinite(n)) return 0;
            n = ((n % 360) + 360) % 360;
            if (Math.abs(n - 360) < 0.001) return 0;
            return n;
          }
          function setDialVisual(deg) {
            var a = normDeg(deg);
            if (hand) hand.setAttribute('transform', 'rotate(' + a + ' 28 28)');
            dial.setAttribute('aria-valuenow', String(Math.round(a)));
          }
          function snapFromPointer(ev) {
            var r = dial.getBoundingClientRect();
            if (!r || r.width <= 0 || r.height <= 0) return;
            var cx = r.left + r.width / 2;
            var cy = r.top + r.height / 2;
            var rawDeg = Math.atan2(ev.clientX - cx, -(ev.clientY - cy)) * 180 / Math.PI;
            var snapped = (Math.round(normDeg(rawDeg) / 5) * 5) % 360;
            inp.value = String(snapped);
            setDialVisual(snapped);
            updateLiveBoardPreview();
          }
          var dragging = false;
          dial.addEventListener('pointerdown', function (ev) {
            if (ev.button !== undefined && ev.button !== 0) return;
            ev.preventDefault();
            dragging = true;
            dial.classList.add('is-dragging');
            try { dial.setPointerCapture(ev.pointerId); } catch (e) {}
            snapFromPointer(ev);
          });
          dial.addEventListener('pointermove', function (ev) {
            if (!dragging) return;
            ev.preventDefault();
            snapFromPointer(ev);
          });
          function endDrag(ev) {
            if (!dragging) return;
            dragging = false;
            dial.classList.remove('is-dragging');
            if (ev && ev.pointerId !== undefined) {
              try { dial.releasePointerCapture(ev.pointerId); } catch (e) {}
            }
          }
          dial.addEventListener('pointerup', endDrag);
          dial.addEventListener('pointercancel', endDrag);
          dial.addEventListener('keydown', function (ev) {
            var step = 0;
            if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') step = 5;
            else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') step = -5;
            if (!step) return;
            ev.preventDefault();
            var cur = Math.round(normDeg(inp.value) / 5) * 5;
            var next = ((cur + step) % 360 + 360) % 360;
            inp.value = String(next);
            setDialVisual(next);
            updateLiveBoardPreview();
          });
          inp.addEventListener('input', function () {
            setDialVisual(inp.value);
            updateLiveBoardPreview();
          });
          inp.addEventListener('change', function () {
            setDialVisual(inp.value);
            updateLiveBoardPreview();
          });
        }

        function wireAnimPanel(prefix, roomKey) {
          bindImageUploadInput(prefix + '-upload', prefix + '-url', 'item', showToast);
          wireAngleDial(prefix + '-rot-dial', prefix + '-rot');
          wireAngleDial(prefix + '-dir-dial', prefix + '-dir');
          var clrBtn = document.getElementById(prefix + '-clear');
          if (clrBtn) {
            clrBtn.addEventListener('click', function () {
              var uEl = document.getElementById(prefix + '-url');
              if (uEl) uEl.value = '';
              var tBtn = document.getElementById(prefix + '-toggle');
              if (tBtn) {
                tBtn.setAttribute('aria-pressed', 'false');
                tBtn.classList.remove('is-on');
                tBtn.textContent = 'OFF';
              }
              updateLiveBoardPreview();
            });
          }
          var opInp = document.getElementById(prefix + '-opacity');
          var opVal = document.getElementById(prefix + '-opacity-val');
          if (opInp && opVal) {
            opInp.addEventListener('input', function () {
              var n = Number(opInp.value);
              opVal.textContent = (isFinite(n) ? n : 1).toFixed(2);
            });
          }
          var brInp = document.getElementById(prefix + '-brightness');
          var brValEl = document.getElementById(prefix + '-brightness-val');
          if (brInp && brValEl) {
            brInp.addEventListener('input', function () {
              var n = Number(brInp.value);
              if (!isFinite(n)) n = 0;
              n = Math.max(-1, Math.min(1, n));
              brValEl.textContent = Math.abs(n) < 0.005 ? '0.00' : ((n > 0 ? '+' : '') + n.toFixed(2));
            });
          }
          var tBtn = document.getElementById(prefix + '-toggle');
          if (tBtn) {
            tBtn.addEventListener('click', function () {
              var curCfg = readAnimForm(prefix, state.room && state.room[roomKey]);
              var nextEnabled = !curCfg.enabled;
              curCfg.enabled = nextEnabled;
              tBtn.setAttribute('aria-pressed', nextEnabled ? 'true' : 'false');
              tBtn.classList.toggle('is-on', nextEnabled);
              tBtn.textContent = nextEnabled ? 'ON' : 'OFF';
              updateLiveBoardPreview();
            });
          }
        }
        wireAnimPanel('bd-ov', 'overlayAnimation');
        wireAnimPanel('bd-un', 'underlayAnimation');

        var boardForm = document.getElementById('dm-board-form');
        if (boardForm) {
          boardForm.addEventListener('input', updateLiveBoardPreview);
          boardForm.addEventListener('change', updateLiveBoardPreview);
          boardForm.addEventListener('submit', function (e) {
            e.preventDefault();
            updateLiveBoardPreview();
            sendMsg({
              type: 'board:update',
              patch: {
                name: state.room.name,
                bgImageUrl: state.room.bgImageUrl,
                bgColor: state.room.bgColor,
                gridCols: state.room.gridCols,
                gridRows: state.room.gridRows,
                cellSize: state.room.cellSize,
                unitsPerSquare: state.room.unitsPerSquare,
                unitType: state.room.unitType,
                gridSnap: state.room.gridSnap !== false,
                gridColor: state.room.gridColor,
                gridOpacity: state.room.gridOpacity,
                fogExtend: state.room.fogExtend,
                lightIntensity: M.normalizeLightIntensity ? M.normalizeLightIntensity(state.room.lightIntensity) : 1,
                lightHue: M.normalizeLightHue ? M.normalizeLightHue(state.room.lightHue) : '#ffffff',
                obstaclesBlockLight: M.normalizeObstaclesBlockLight ? M.normalizeObstaclesBlockLight(state.room.obstaclesBlockLight) : true,
                obstaclesInvisible: M.normalizeObstaclesInvisible ? M.normalizeObstaclesInvisible(state.room.obstaclesInvisible) : false,
                game: state.room.game,
                overlayAnimation: state.room.overlayAnimation,
                underlayAnimation: state.room.underlayAnimation,
              },
            });
            showToast('Board updated for all players.');
          });
        }
        drawer.querySelectorAll('.js-board-jumpfile').forEach(function (b) {
          b.addEventListener('click', function () {
            var file = b.getAttribute('data-file');
            jumpToMapTextWithSavePrompt({ type: 'board:loadText', mapFilename: file });
          });
        });
        document.getElementById('bj-remote-btn').addEventListener('click', function () {
          var url = document.getElementById('bj-remote').value.trim();
          if (url) jumpToMapTextWithSavePrompt({ type: 'board:loadText', configUrl: url });
        });
        bindImageUploadInput('bj-url-upload', 'bj-url', 'bg', showToast);
        async function handleBjBundle(e) {
          var files = e.target.files;
          if (!files || !files.length) return;
          try {
            var bundled = await M.bundleTxtWithLocalFiles(files);
            jumpToMapTextWithSavePrompt(
              { type: 'board:loadText', configText: bundled.configText },
              function () {
                if (bundled.missingNames.length) {
                  showToast('Missing image(s): ' + bundled.missingNames.slice(0, 4).join(', '), true);
                } else if (bundled.replacedCount > 0) {
                  showToast('Loaded ' + bundled.txtName + ' with ' + bundled.replacedCount + ' local image(s)');
                }
              }
            );
          } catch (err) {
            showToast((err && err.message) || 'Could not load map file.', true);
          } finally {
            e.target.value = '';
          }
        }
        document.getElementById('bj-upload').addEventListener('change', handleBjBundle);
        document.getElementById('bj-folder-upload').addEventListener('change', handleBjBundle);
        document.getElementById('dm-jump-form').addEventListener('submit', function (e) {
          e.preventDefault();
          sendMsg({
            type: 'board:update',
            patch: {
              name: document.getElementById('bj-name').value.trim(),
              bgImageUrl: document.getElementById('bj-url').value.trim(),
              bgColor: document.getElementById('bj-bg-color').value,
              gridCols: Number(document.getElementById('bj-cols').value),
              gridRows: Number(document.getElementById('bj-rows').value),
              cellSize: Number(document.getElementById('bj-dpi').value),
              clearTokens: document.getElementById('bj-clear').checked,
            },
          });
        });
      } else {
        document.getElementById('tf-dl').addEventListener('click', exportTxtFile);
        document.getElementById('tf-copy').addEventListener('click', function () {
          if (navigator.clipboard) navigator.clipboard.writeText(document.getElementById('tf-draft').value).catch(function () {});
          showToast('Copied map .map config');
        });
        document.getElementById('tf-remote-btn').addEventListener('click', function () {
          var url = document.getElementById('tf-remote').value.trim();
          if (url) jumpToMapTextWithSavePrompt({ type: 'board:loadText', configUrl: url });
        });
        async function handleTfBundle(e) {
          var files = e.target.files;
          if (!files || !files.length) return;
          try {
            var bundled = await M.bundleTxtWithLocalFiles(files);
            jumpToMapTextWithSavePrompt(
              { type: 'board:loadText', configText: bundled.configText },
              function () {
                var draftEl = document.getElementById('tf-draft');
                if (draftEl) draftEl.value = bundled.configText;
                if (bundled.missingNames.length) {
                  showToast('Missing image(s): ' + bundled.missingNames.slice(0, 4).join(', '), true);
                } else if (bundled.replacedCount > 0) {
                  showToast('Loaded ' + bundled.txtName + ' with ' + bundled.replacedCount + ' local image(s)');
                }
              }
            );
          } catch (err) {
            showToast((err && err.message) || 'Could not load map file.', true);
          } finally {
            e.target.value = '';
          }
        }
        document.getElementById('tf-upload').addEventListener('change', handleTfBundle);
        document.getElementById('tf-folder-upload').addEventListener('change', handleTfBundle);
        document.getElementById('tf-apply').addEventListener('click', function () {
          var txt = document.getElementById('tf-draft').value;
          jumpToMapTextWithSavePrompt({ type: 'board:loadText', configText: txt });
        });
      }
    }

    function findClosestClearSquare(startX, startY, widthCells, heightCells, mode, itemLayer) {
      var cols = Math.max(1, Number(state.room.gridCols) || 1);
      var rows = Math.max(1, Number(state.room.gridRows) || 1);
      var w = Math.max(1, Math.min(cols, Number(widthCells) || 1));
      var h = Math.max(1, Math.min(rows, Number(heightCells) || 1));
      var maxX = Math.max(0, cols - w);
      var maxY = Math.max(0, rows - h);
      var sx = Math.max(0, Math.min(maxX, Math.round(Number(startX) || 0)));
      var sy = Math.max(0, Math.min(maxY, Math.round(Number(startY) || 0)));
      var tokensList = state.tokens || [];
      var itemsList = state.items || [];

      function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
        return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
      }

      function isClear(cx, cy, checkTokens, layerFilter) {
        if (checkTokens) {
          for (var ti = 0; ti < tokensList.length; ti++) {
            var t = tokensList[ti];
            var ts = Math.max(1, Number(t.sizeCells) || 1);
            if (overlaps(cx, cy, w, h, t.gridX, t.gridY, ts, ts)) return false;
          }
        }
        if (layerFilter) {
          for (var ii = 0; ii < itemsList.length; ii++) {
            var it = itemsList[ii];
            if ((it.layer || 'floor') !== layerFilter) continue;
            var iw = Math.max(1, Number(it.widthCells) || 1);
            var ih = Math.max(1, Number(it.heightCells) || 1);
            if (overlaps(cx, cy, w, h, it.gridX, it.gridY, iw, ih)) return false;
          }
        }
        return true;
      }

      function isBetter(cand, best) {
        if (!best) return true;
        if (cand.distSq !== best.distSq) return cand.distSq < best.distSq;
        if (cand.leftPenalty !== best.leftPenalty) return cand.leftPenalty < best.leftPenalty;
        if (cand.upPenalty !== best.upPenalty) return cand.upPenalty < best.upPenalty;
        if (cand.dyAbs !== best.dyAbs) return cand.dyAbs < best.dyAbs;
        if (cand.y !== best.y) return cand.y < best.y;
        return cand.x < best.x;
      }

      function searchBest(checkTokens, layerFilter) {
        var best = null;
        for (var cy = 0; cy <= maxY; cy++) {
          for (var cx = 0; cx <= maxX; cx++) {
            if (cx === sx && cy === sy) continue;
            if (!isClear(cx, cy, checkTokens, layerFilter)) continue;
            var dx = cx - sx;
            var dy = cy - sy;
            var cand = {
              x: cx,
              y: cy,
              distSq: dx * dx + dy * dy,
              leftPenalty: cx < sx ? 1 : 0,
              upPenalty: cy < sy ? 1 : 0,
              dyAbs: Math.abs(dy),
            };
            if (isBetter(cand, best)) best = cand;
          }
        }
        return best ? { gridX: best.x, gridY: best.y } : null;
      }

      if (mode === 'item') {
        var targetLayer = itemLayer === 'sky' ? 'sky' : 'floor';
        return searchBest(true, targetLayer) || searchBest(false, targetLayer) || { gridX: sx, gridY: sy };
      }
      return searchBest(true, null) || { gridX: sx, gridY: sy };
    }

    function clampPopupToViewport(left, top, elW, elH) {
      var pad = 8;
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      var minL = pad;
      var maxL = Math.max(minL, vw - elW - pad);
      var minT = pad;
      var maxT = Math.max(minT, vh - elH - pad);
      return {
        left: Math.max(minL, Math.min(left, maxL)),
        top: Math.max(minT, Math.min(top, maxT)),
      };
    }

    function wireDraggablePopup(menuEl, dragHeadEl, posState) {
      if (!menuEl) return function () {};
      var activeDrag = null;
      var initRect = menuEl.getBoundingClientRect();
      var settled = clampPopupToViewport(
        posState ? posState.left : initRect.left,
        posState ? posState.top : initRect.top,
        menuEl.offsetWidth || initRect.width,
        menuEl.offsetHeight || initRect.height
      );
      if (posState) {
        posState.left = settled.left;
        posState.top = settled.top;
      }
      menuEl.style.left = settled.left + 'px';
      menuEl.style.top = settled.top + 'px';

      function onMove(ev) {
        if (!activeDrag) return;
        var next = clampPopupToViewport(
          ev.clientX - activeDrag.offX,
          ev.clientY - activeDrag.offY,
          menuEl.offsetWidth || activeDrag.w,
          menuEl.offsetHeight || activeDrag.h
        );
        if (posState) {
          posState.left = next.left;
          posState.top = next.top;
        }
        menuEl.style.left = next.left + 'px';
        menuEl.style.top = next.top + 'px';
      }

      function stopDrag() {
        if (!activeDrag) return;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', stopDrag);
        window.removeEventListener('pointercancel', stopDrag);
        activeDrag = null;
      }

      function onDown(ev) {
        if (ev.button !== 0 && ev.pointerType === 'mouse') return;
        if (ev.target && ev.target.closest && ev.target.closest('button, a, input, select, textarea')) return;
        var mr = menuEl.getBoundingClientRect();
        activeDrag = {
          offX: ev.clientX - mr.left,
          offY: ev.clientY - mr.top,
          w: mr.width,
          h: mr.height,
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', stopDrag);
        window.addEventListener('pointercancel', stopDrag);
        ev.preventDefault();
      }

      function onResize() {
        var r = menuEl.getBoundingClientRect();
        var next = clampPopupToViewport(
          posState ? posState.left : r.left,
          posState ? posState.top : r.top,
          menuEl.offsetWidth || r.width,
          menuEl.offsetHeight || r.height
        );
        if (posState) {
          posState.left = next.left;
          posState.top = next.top;
        }
        menuEl.style.left = next.left + 'px';
        menuEl.style.top = next.top + 'px';
      }

      if (dragHeadEl) dragHeadEl.addEventListener('pointerdown', onDown);
      window.addEventListener('resize', onResize);

      return function cleanup() {
        stopDrag();
        if (dragHeadEl) dragHeadEl.removeEventListener('pointerdown', onDown);
        window.removeEventListener('resize', onResize);
      };
    }

    function getFogItemPolys(fi) {
      if (!fi) return [];
      if (M.normalizeFogPolygons) {
        return M.normalizeFogPolygons(fi.polygons, fi.rects, state.room.gridCols, state.room.gridRows);
      }
      return Array.isArray(fi.polygons) ? fi.polygons : [];
    }

    function openFogCreateModal(polygon, clientX, clientY) {
      var ctxRoot = document.getElementById('ctx-root');
      var menuW = Math.min(320, window.innerWidth - 16);
      var posState = clampPopupToViewport(clientX, clientY, menuW, 250);
      var ptCount = Array.isArray(polygon) ? polygon.length : 0;
      var defName = 'Fog Area ' + ((state.fogItems || []).length + 1);
      ctxRoot.innerHTML =
        '<div id="fog-new-bg" class="ctx-backdrop">' +
        '  <div id="fog-new-menu" class="ctx-menu" style="left:' + posState.left + 'px;top:' + posState.top + 'px;width:' + menuW + 'px">' +
        '    <div id="fog-new-drag-head" class="ctx-head ctx-head-draggable" title="Drag to move">' +
        '      <div><div style="font-size:12px;font-weight:700;color:var(--color-accent)">New Fog of War Area</div>' +
        '      <div class="muted-note font-mono">Closed polygon · ' + ptCount + ' vertices</div></div>' +
        '      <button id="fog-new-close" type="button" class="btn ghost icon" style="padding:4px">' + SVG.x + '</button>' +
        '    </div>' +
        '    <div class="ctx-body">' +
        '      <form id="fog-new-form" class="stack-sm">' +
        '        <div><label class="field-label muted">Fog Item Name</label><input id="fog-new-name" class="input sm" maxlength="48" required value="' + C.escapeHtml(defName) + '"></div>' +
        '        <label class="row muted-note" style="cursor:pointer"><input id="fog-new-active" type="checkbox" checked> Start active (hidden from players)</label>' +
        '        <div class="row-between">' +
        '          <button type="button" id="fog-new-cancel" class="btn sm surface">Cancel</button>' +
        '          <button type="submit" class="btn sm primary">Create Fog Area</button>' +
        '        </div>' +
        '      </form>' +
        '    </div>' +
        '  </div>' +
        '</div>';
      var cleanupFogDrag = function () {};
      function closeFogModal() {
        if (activeCtxPopup === fogPopupHandle) activeCtxPopup = null;
        cleanupFogDrag();
        ctxRoot.innerHTML = '';
      }
      var fogPopupHandle = {
        close: closeFogModal,
        cleanup: function () { cleanupFogDrag(); },
      };
      setActiveCtxPopup(fogPopupHandle);
      cleanupFogDrag = wireDraggablePopup(
        document.getElementById('fog-new-menu'),
        document.getElementById('fog-new-drag-head'),
        posState
      );
      document.getElementById('fog-new-bg').addEventListener('click', function (e) { if (e.target.id === 'fog-new-bg') closeFogModal(); });
      document.getElementById('fog-new-close').addEventListener('click', closeFogModal);
      document.getElementById('fog-new-cancel').addEventListener('click', closeFogModal);
      var nameInp = document.getElementById('fog-new-name');
      if (nameInp) { nameInp.focus(); nameInp.select(); }
      document.getElementById('fog-new-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var nm = nameInp.value.trim() || defName;
        var act = document.getElementById('fog-new-active').checked;
        sendMsg({
          type: 'fog:create',
          fogItem: { name: nm, active: act, polygons: [polygon] },
        });
        showToast('Created fog "' + nm + '" (' + ptCount + ' vertices).');
        closeFogModal();
      });
    }

    function openObstacleCreateModal(draft, clientX, clientY) {
      var ctxRoot = document.getElementById('ctx-root');
      var pts = Array.isArray(draft && draft.points) ? draft.points : [];
      if (pts.length < 2) return;
      var canClose = pts.length >= 3;
      var initClosed = Boolean(draft && draft.closed && canClose);
      var menuW = Math.min(340, window.innerWidth - 16);
      var posState = clampPopupToViewport(clientX, clientY, menuW, 380);
      var defName = 'Obstacle ' + ((state.obstacles || []).length + 1);
      var unitStr = (M && M.normalizeUnitType)
        ? M.normalizeUnitType(state.room && state.room.unitType)
        : String((state.room && state.room.unitType) || '').trim();
      var unitLabel = unitStr ? (' (' + unitStr + ')') : ' (units)';
      ctxRoot.innerHTML =
        '<div id="obs-new-bg" class="ctx-backdrop">' +
        '  <div id="obs-new-menu" class="ctx-menu" style="left:' + posState.left + 'px;top:' + posState.top + 'px;width:' + menuW + 'px">' +
        '    <div id="obs-new-drag-head" class="ctx-head ctx-head-draggable" title="Drag to move">' +
        '      <div><div style="font-size:12px;font-weight:700;color:var(--color-accent)">New Map Obstacle</div>' +
        '      <div class="muted-note font-mono">' + (initClosed ? 'Closed polygon' : 'Open polyline') + ' · ' + pts.length + ' vertices</div></div>' +
        '      <button id="obs-new-close" type="button" class="btn ghost icon" style="padding:4px">' + SVG.x + '</button>' +
        '    </div>' +
        '    <div class="ctx-body">' +
        '      <form id="obs-new-form" class="stack-sm">' +
        '        <div><label class="field-label muted" for="obs-new-name">Obstacle Name</label><input id="obs-new-name" class="input sm" maxlength="48" required value="' + C.escapeHtml(defName) + '"></div>' +
        '        <div class="grid-2">' +
        '          <div><label class="field-label muted" for="obs-new-shape">Shape</label><select id="obs-new-shape" class="select sm">' +
        '            <option value="open"' + (!initClosed ? ' selected' : '') + '>Open (Polyline)</option>' +
        '            <option value="closed"' + (initClosed ? ' selected' : '') + (!canClose ? ' disabled' : '') + '>Closed (Solid Fill)</option>' +
        '          </select></div>' +
        '          <div><label class="field-label muted" for="obs-new-thickness">Thickness' + C.escapeHtml(unitLabel) + '</label><input id="obs-new-thickness" class="input sm mono" type="number" min="0.01" max="500" step="any" required value="0.05"></div>' +
        '        </div>' +
        '        <div class="row-between">' +
        '          <label class="row muted-note" style="cursor:pointer"><input id="obs-new-active" type="checkbox" checked> Active (on by default)</label>' +
        '          <div class="row" style="gap:6px"><label class="field-label muted" for="obs-new-color" style="margin:0">Color</label><input id="obs-new-color" type="color" value="#000000" style="width:40px;height:28px;border:none;background:none;cursor:pointer"></div>' +
        '        </div>' +
        '        <div><label class="field-label muted" for="obs-new-note">Note (optional)</label><input id="obs-new-note" class="input sm" maxlength="160" placeholder="Short description (e.g. Stone wall, locked gate)"></div>' +
        '        <div class="row-between">' +
        '          <button type="button" id="obs-new-cancel" class="btn sm surface">Cancel</button>' +
        '          <button type="submit" class="btn sm primary">Create Obstacle</button>' +
        '        </div>' +
        '      </form>' +
        '    </div>' +
        '  </div>' +
        '</div>';
      var cleanupObsDrag = function () {};
      function closeObsModal() {
        if (activeCtxPopup === obsPopupHandle) activeCtxPopup = null;
        cleanupObsDrag();
        ctxRoot.innerHTML = '';
      }
      var obsPopupHandle = {
        close: closeObsModal,
        cleanup: function () { cleanupObsDrag(); },
      };
      setActiveCtxPopup(obsPopupHandle);
      cleanupObsDrag = wireDraggablePopup(
        document.getElementById('obs-new-menu'),
        document.getElementById('obs-new-drag-head'),
        posState
      );
      document.getElementById('obs-new-bg').addEventListener('click', function (e) { if (e.target.id === 'obs-new-bg') closeObsModal(); });
      document.getElementById('obs-new-close').addEventListener('click', closeObsModal);
      document.getElementById('obs-new-cancel').addEventListener('click', closeObsModal);
      var obsNameInp = document.getElementById('obs-new-name');
      if (obsNameInp) { obsNameInp.focus(); obsNameInp.select(); }
      document.getElementById('obs-new-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var nm = obsNameInp.value.trim() || defName;
        var act = document.getElementById('obs-new-active').checked;
        var isClosed = document.getElementById('obs-new-shape').value === 'closed' && canClose;
        var thickRaw = Number(document.getElementById('obs-new-thickness').value);
        var thick = M.normalizeObstacleThickness ? M.normalizeObstacleThickness(thickRaw) : (isFinite(thickRaw) && thickRaw > 0 ? thickRaw : 0.05);
        var col = document.getElementById('obs-new-color').value || '#000000';
        var note = document.getElementById('obs-new-note').value.trim();
        sendMsg({
          type: 'obstacle:create',
          obstacle: {
            name: nm,
            active: act,
            closed: isClosed,
            thickness: thick,
            color: col,
            points: pts,
            note: note,
          },
        });
        showToast('Created obstacle "' + nm + '" (' + (isClosed ? 'closed' : 'open') + ', ' + pts.length + ' pts).');
        closeObsModal();
      });
    }

    function openLightCreateModal(gx, gy, clientX, clientY) {
      var ctxRoot = document.getElementById('ctx-root');
      var menuW = Math.min(340, window.innerWidth - 16);
      var posState = clampPopupToViewport(clientX, clientY, menuW, 410);
      var defName = 'Light ' + ((state.lights || []).length + 1);
      var ups = (M && M.normalizeUnitsPerSquare) ? M.normalizeUnitsPerSquare(state.room && state.room.unitsPerSquare) : 5;
      var unitStr = (M && M.normalizeUnitType) ? M.normalizeUnitType(state.room && state.room.unitType) : String((state.room && state.room.unitType) || '').trim();
      var unitLabel = unitStr ? (' (' + unitStr + ')') : ' (units)';
      var defRange = Math.round(ups * 6 * 100) / 100;
      var locVal = M.formatLightLocation ? M.formatLightLocation(gx, gy, state.room.gridRows) : (gx + ',' + (state.room.gridRows - gy));
      ctxRoot.innerHTML =
        '<div id="light-new-bg" class="ctx-backdrop">' +
        '  <div id="light-new-menu" class="ctx-menu" style="left:' + posState.left + 'px;top:' + posState.top + 'px;width:' + menuW + 'px">' +
        '    <div id="light-new-drag-head" class="ctx-head ctx-head-draggable" title="Drag to move">' +
        '      <div><div style="font-size:12px;font-weight:700;color:var(--color-accent)">New Light Source</div>' +
        '      <div class="muted-note font-mono">Location ' + C.escapeHtml(locVal) + '</div></div>' +
        '      <button id="light-new-close" type="button" class="btn ghost icon" style="padding:4px">' + SVG.x + '</button>' +
        '    </div>' +
        '    <div class="ctx-body">' +
        '      <form id="light-new-form" class="stack-sm">' +
        '        <div><label class="field-label muted" for="lt-new-name">Light Name</label><input id="lt-new-name" class="input sm" maxlength="48" required value="' + C.escapeHtml(defName) + '"></div>' +
        '        <div class="grid-2">' +
        '          <div><label class="field-label muted" for="lt-new-loc">Location (x,y or cell)</label><input id="lt-new-loc" class="input sm mono" required value="' + C.escapeHtml(locVal) + '"></div>' +
        '          <div><label class="field-label muted" for="lt-new-range">Range' + C.escapeHtml(unitLabel) + '</label><input id="lt-new-range" class="input sm mono" type="number" min="0.1" max="10000" step="any" required value="' + defRange + '"></div>' +
        '        </div>' +
        '        <div class="grid-2">' +
        '          <div><label class="field-label muted" for="lt-new-color">Light Hue</label><input id="lt-new-color" type="color" value="#ffffff" style="width:100%;height:32px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-input);cursor:pointer"></div>' +
        '          <div><label class="field-label muted" for="lt-new-flicker">Type</label><select id="lt-new-flicker" class="select sm">' +
        '            <option value="standard" selected>Standard</option>' +
        '            <option value="fire">Fire</option>' +
        '            <option value="fluorescent">Fluorescent</option>' +
        '            <option value="malfunction">Malfunction</option>' +
        '            <option value="lightning">Lightning</option>' +
        '          </select></div>' +
        '        </div>' +
        '        <label class="row muted-note" style="cursor:pointer"><input id="lt-new-active" type="checkbox" checked> Active (on by default)</label>' +
        '        <div><label class="field-label muted" for="lt-new-note">Note (optional)</label><input id="lt-new-note" class="input sm" maxlength="160" placeholder="Short description (e.g. Wall sconce, campfire)"></div>' +
        '        <div class="row-between">' +
        '          <button type="button" id="light-new-cancel" class="btn sm surface">Cancel</button>' +
        '          <button type="submit" class="btn sm primary">Create Light</button>' +
        '        </div>' +
        '      </form>' +
        '    </div>' +
        '  </div>' +
        '</div>';
      var cleanupLtDrag = function () {};
      function closeLtModal() {
        if (activeCtxPopup === ltPopupHandle) activeCtxPopup = null;
        cleanupLtDrag();
        ctxRoot.innerHTML = '';
      }
      var ltPopupHandle = {
        close: closeLtModal,
        cleanup: function () { cleanupLtDrag(); },
      };
      setActiveCtxPopup(ltPopupHandle);
      cleanupLtDrag = wireDraggablePopup(
        document.getElementById('light-new-menu'),
        document.getElementById('light-new-drag-head'),
        posState
      );
      document.getElementById('light-new-bg').addEventListener('click', function (e) { if (e.target.id === 'light-new-bg') closeLtModal(); });
      document.getElementById('light-new-close').addEventListener('click', closeLtModal);
      document.getElementById('light-new-cancel').addEventListener('click', closeLtModal);
      var ltNameInp = document.getElementById('lt-new-name');
      if (ltNameInp) { ltNameInp.focus(); ltNameInp.select(); }
      document.getElementById('light-new-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var nm = ltNameInp.value.trim() || defName;
        var locStr = document.getElementById('lt-new-loc').value.trim();
        var parsedLoc = M.parseLightLocation ? M.parseLightLocation(locStr, state.room.gridCols, state.room.gridRows) : { x: gx, y: gy };
        if (!parsedLoc) {
          showToast('Enter location as x,y (e.g. 12.5,8) or cell (e.g. E5).', true);
          return;
        }
        var rawRange = Number(document.getElementById('lt-new-range').value);
        var rng = M.normalizeLightRange ? M.normalizeLightRange(rawRange, defRange) : (isFinite(rawRange) && rawRange > 0 ? rawRange : defRange);
        var col = document.getElementById('lt-new-color').value || '#ffffff';
        var flk = document.getElementById('lt-new-flicker').value || 'standard';
        var act = document.getElementById('lt-new-active').checked;
        var note = document.getElementById('lt-new-note').value.trim();
        sendMsg({
          type: 'light:create',
          light: {
            name: nm,
            active: act,
            x: parsedLoc.x,
            y: parsedLoc.y,
            range: rng,
            color: col,
            flicker: flk,
            note: note,
          },
        });
        showToast('Created light "' + nm + '" (' + rng + (unitStr ? ' ' + unitStr : '') + ').');
        closeLtModal();
      });
    }

    function openDmContextMenu(ctx) {
      var ctxRoot = document.getElementById('ctx-root');
      var view = ctx.initialView || 'menu';
      var hitTokens = Array.isArray(ctx.tokens) && ctx.tokens.length ? ctx.tokens : (ctx.token ? [ctx.token] : []);
      var primaryToken = ctx.token || hitTokens[0] || null;
      var editingTokenId = (primaryToken && primaryToken.id) || '';
      var assignTokenId = (primaryToken && primaryToken.id) || (state.tokens[0] && state.tokens[0].id) || '';
      var hitItems = Array.isArray(ctx.items) && ctx.items.length ? ctx.items : (ctx.item ? [ctx.item] : []);
      var primaryItem = ctx.item || hitItems[0] || null;
      var editingItemId = (primaryItem && primaryItem.id) || '';
      var hitFogs = Array.isArray(ctx.fogItems) ? ctx.fogItems : [];
      var editingFogId = (hitFogs[0] && hitFogs[0].id) || '';
      var fogMode = Boolean(ctx.fogMode);
      var hitObs = Array.isArray(ctx.obstacles) ? ctx.obstacles : [];
      var editingObstacleId = (hitObs[0] && hitObs[0].id) || '';
      var obstacleMode = Boolean(ctx.obstacleMode);
      var hitLights = Array.isArray(ctx.lights) ? ctx.lights : [];
      var editingLightId = (hitLights[0] && hitLights[0].id) || '';
      var lightMode = Boolean(ctx.lightMode);
      var coord = M.gridToChessCoord(ctx.gridX, ctx.gridY, state.room.gridRows, 1);
      var menuPos = null;
      var cleanupCtxDrag = function () {};

      function getEditingToken() {
        if (!editingTokenId) return null;
        return (state.tokens || []).find(function (t) { return t.id === editingTokenId; })
          || hitTokens.find(function (t) { return t.id === editingTokenId; })
          || primaryToken
          || null;
      }

      function getEditingItem() {
        if (!editingItemId) return null;
        return (state.items || []).find(function (it) { return it.id === editingItemId; })
          || hitItems.find(function (it) { return it.id === editingItemId; })
          || primaryItem
          || null;
      }

      function getEditingFog() {
        if (!editingFogId) return null;
        return (state.fogItems || []).find(function (f) { return f.id === editingFogId; })
          || hitFogs.find(function (f) { return f.id === editingFogId; })
          || hitFogs[0]
          || null;
      }

      function getEditingObstacle() {
        if (!editingObstacleId) return null;
        return (state.obstacles || []).find(function (o) { return o.id === editingObstacleId; })
          || hitObs.find(function (o) { return o.id === editingObstacleId; })
          || hitObs[0]
          || null;
      }

      function getEditingLight() {
        if (!editingLightId) return null;
        return (state.lights || []).find(function (l) { return l.id === editingLightId; })
          || hitLights.find(function (l) { return l.id === editingLightId; })
          || hitLights[0]
          || null;
      }

      function getOwnerLabel(tok) {
        if (!tok || !tok.ownerPlayerId) return 'DM Controlled';
        var p = (state.players || []).find(function (pl) { return pl.id === tok.ownerPlayerId; });
        return p ? p.name : 'Assigned';
      }

      function close() {
        if (activeCtxPopup === dmCtxPopupHandle) activeCtxPopup = null;
        cleanupCtxDrag();
        ctxRoot.innerHTML = '';
        board.update({ selectedItemId: null, selectedFogId: null, selectedObstacleId: null, selectedLightId: null });
      }
      var dmCtxPopupHandle = {
        close: close,
        cleanup: function () {
          cleanupCtxDrag();
          board.update({ selectedItemId: null, selectedFogId: null, selectedObstacleId: null, selectedLightId: null });
        },
      };
      setActiveCtxPopup(dmCtxPopupHandle);

      function draw() {
        cleanupCtxDrag();
        var menuW = Math.min(view === 'menu' ? 310 : 380, window.innerWidth - 16);
        var estH = view === 'menu' ? 420 : 520;
        var initLeft = menuPos ? menuPos.left : ctx.clientX;
        var initTop = menuPos ? menuPos.top : ctx.clientY;
        var clamped = clampPopupToViewport(initLeft, initTop, menuW, estH);
        menuPos = clamped;
        var editTok = view === 'tokenEdit' ? getEditingToken() : null;
        var editIt = view === 'itemEdit' ? getEditingItem() : null;
        var targetFog = getEditingFog();
        var editFog = view === 'fogEdit' ? targetFog : null;
        var targetObs = getEditingObstacle();
        var editObs = view === 'obstacleEdit' ? targetObs : null;
        var targetLight = getEditingLight();
        var editLight = view === 'lightEdit' ? targetLight : null;
        var totalTargets = hitTokens.length + hitItems.length + hitFogs.length + hitObs.length + hitLights.length;
        var hasTarget = Boolean(primaryToken || primaryItem || totalTargets);
        var menuTargetLabel = fogMode && targetFog
          ? (hitFogs.length > 1 ? targetFog.name + ' (+' + (hitFogs.length - 1) + ')' : targetFog.name)
          : (obstacleMode && targetObs
            ? (hitObs.length > 1 ? targetObs.name + ' (+' + (hitObs.length - 1) + ')' : targetObs.name)
            : (lightMode && targetLight
              ? (hitLights.length > 1 ? targetLight.name + ' (+' + (hitLights.length - 1) + ')' : targetLight.name)
              : (primaryToken
                ? (totalTargets > 1 ? primaryToken.name + ' (+' + (totalTargets - 1) + ')' : primaryToken.name)
                : (primaryItem
                  ? (totalTargets > 1 ? primaryItem.name + ' (+' + (totalTargets - 1) + ')' : primaryItem.name)
                  : (hitLights.length
                    ? (totalTargets > 1 ? hitLights[0].name + ' (+' + (totalTargets - 1) + ')' : hitLights[0].name)
                    : (hitFogs.length
                      ? (totalTargets > 1 ? hitFogs[0].name + ' (+' + (totalTargets - 1) + ')' : hitFogs[0].name)
                      : (hitObs.length
                        ? (totalTargets > 1 ? hitObs[0].name + ' (+' + (totalTargets - 1) + ')' : hitObs[0].name)
                        : 'Square ' + coord)))))));
        var title = view === 'menu'
          ? menuTargetLabel
          : view === 'tokenEdit' ? ('Edit Token' + (editTok ? ': ' + editTok.name : ''))
          : view === 'itemEdit' ? ('Item Edit' + (editIt ? ': ' + editIt.name : ''))
          : view === 'fogEdit' ? ('Edit Fog' + (editFog ? ': ' + editFog.name : ''))
          : view === 'obstacleEdit' ? ('Edit Obstacle' + (editObs ? ': ' + editObs.name : ''))
          : view === 'lightEdit' ? ('Edit Light' + (editLight ? ': ' + editLight.name : ''))
          : view === 'fogPickAdd' ? 'Add Polygon to Fog Item'
          : view === 'itemImport' ? 'Add Map Item at ' + coord
          : view === 'import' ? 'Import Token at ' + coord
          : view === 'conditions' ? ('Conditions' + (ctx.token ? ': ' + ctx.token.name : ''))
          : 'Assign Token Control';

        if (view === 'tokenEdit' && editTok) {
          board.update({ selectedTokenId: editTok.id, selectedItemId: null, selectedFogId: null, selectedObstacleId: null, selectedLightId: null });
        } else if (view === 'itemEdit' && editIt) {
          board.update({ selectedItemId: editIt.id, selectedFogId: null, selectedObstacleId: null, selectedLightId: null });
        } else if (view === 'fogEdit' && editFog) {
          board.update({ selectedItemId: null, selectedFogId: editFog.id, selectedObstacleId: null, selectedLightId: null });
        } else if (view === 'obstacleEdit' && editObs) {
          board.update({ selectedItemId: null, selectedFogId: null, selectedObstacleId: editObs.id, selectedLightId: null });
        } else if (view === 'lightEdit' && editLight) {
          board.update({ selectedItemId: null, selectedFogId: null, selectedObstacleId: null, selectedLightId: editLight.id });
        } else {
          board.update({ selectedItemId: null, selectedFogId: null, selectedObstacleId: null, selectedLightId: null });
        }

        var body = '';
        if (view === 'menu') {
          var fogToggleButtons = hitFogs.map(function (fi) {
            var liveFi = (state.fogItems || []).find(function (x) { return x.id === fi.id; }) || fi;
            var statusLbl = liveFi.active ? 'Reveal (currently Hidden)' : 'Hide (currently Open)';
            return (
              '<button type="button" class="ctx-action js-fog-quick-toggle" data-fog-id="' + C.escapeHtml(liveFi.id) + '">' +
              (liveFi.active ? SVG.eye : SVG.eyeOff) +
              '<div><div style="font-size:12px;font-weight:700">Toggle Fog: ' + C.escapeHtml(liveFi.name) + '</div>' +
              '<div class="muted-note">' + statusLbl + '</div></div></button>'
            );
          }).join('');

          var obstacleToggleButtons = hitObs.map(function (ob) {
            var liveOb = (state.obstacles || []).find(function (x) { return x.id === ob.id; }) || ob;
            var isAct = liveOb.active !== false;
            var statusLbl = isAct ? 'Deactivate (currently Active)' : 'Activate (currently Off)';
            return (
              '<button type="button" class="ctx-action js-obs-quick-toggle" data-obs-id="' + C.escapeHtml(liveOb.id) + '">' +
              (isAct ? SVG.eyeOff : SVG.eye) +
              '<div><div style="font-size:12px;font-weight:700">Toggle Obstacle: ' + C.escapeHtml(liveOb.name) + '</div>' +
              '<div class="muted-note">' + statusLbl + '</div></div></button>'
            );
          }).join('');

          var tokenEditButtons = hitTokens.map(function (ht) {
            var liveTok = (state.tokens || []).find(function (x) { return x.id === ht.id; }) || ht;
            var typeLbl = liveTok.tokenType === 'enemy' ? 'ENEMY' : 'PLAYER';
            return (
              '<button type="button" class="ctx-action js-token-edit" data-token-id="' + C.escapeHtml(liveTok.id) + '">' + SVG.sliders +
              '<div><div style="font-size:12px;font-weight:700">Edit ' + C.escapeHtml(liveTok.name) + '</div>' +
              '<div class="muted-note">' + typeLbl + ' · ' + (liveTok.sizeCells || 1) + '×' + (liveTok.sizeCells || 1) + ' · ' + C.escapeHtml(getOwnerLabel(liveTok)) + '</div></div></button>'
            );
          }).join('');

          var itemToggleButtons = hitItems.map(function (hi) {
            var liveIt = (state.items || []).find(function (x) { return x.id === hi.id; }) || hi;
            var isItAct = liveIt.active !== false;
            var statusLbl = isItAct ? 'Set Inactive (currently Active)' : 'Set Active (currently Inactive)';
            return (
              '<button type="button" class="ctx-action js-item-quick-toggle" data-item-id="' + C.escapeHtml(liveIt.id) + '">' +
              (isItAct ? SVG.eyeOff : SVG.eye) +
              '<div><div style="font-size:12px;font-weight:700">' + (isItAct ? 'Deactivate' : 'Activate') + ' ' + C.escapeHtml(liveIt.name) + '</div>' +
              '<div class="muted-note">' + statusLbl + '</div></div></button>'
            );
          }).join('');

          var itemEditButtons = hitItems.map(function (hi) {
            var liveIt = (state.items || []).find(function (x) { return x.id === hi.id; }) || hi;
            var isItAct = liveIt.active !== false;
            return (
              '<button type="button" class="ctx-action js-item-edit" data-item-id="' + C.escapeHtml(liveIt.id) + '">' + SVG.sliders +
              '<div><div style="font-size:12px;font-weight:700">Edit ' + C.escapeHtml(liveIt.name) + '</div>' +
              '<div class="muted-note">' + (liveIt.layer === 'sky' ? 'SKY' : 'FLOOR') + ' · ' + (isItAct ? 'Active' : 'Inactive') + ' · ' + (liveIt.widthCells || 1) + '×' + (liveIt.heightCells || 1) + (liveIt.rotation ? ' · ' + liveIt.rotation + '°' : '') + '</div></div></button>'
            );
          }).join('');

          var fogEditButtons = hitFogs.map(function (fi) {
            var liveFi = (state.fogItems || []).find(function (x) { return x.id === fi.id; }) || fi;
            var polys = getFogItemPolys(liveFi);
            var totalVerts = polys.reduce(function (sum, p) { return sum + (Array.isArray(p) ? p.length : 0); }, 0);
            return (
              '<button type="button" class="ctx-action js-fog-edit" data-fog-id="' + C.escapeHtml(liveFi.id) + '">' + SVG.sliders +
              '<div><div style="font-size:12px;font-weight:700">Edit ' + C.escapeHtml(liveFi.name) + '</div>' +
              '<div class="muted-note">FOG · ' + (liveFi.active ? 'Hidden' : 'Open') + ' · ' + polys.length + ' polygon' + (polys.length === 1 ? '' : 's') + ' (' + totalVerts + ' pts)</div></div></button>'
            );
          }).join('');

          var obstacleEditButtons = hitObs.map(function (ob) {
            var liveOb = (state.obstacles || []).find(function (x) { return x.id === ob.id; }) || ob;
            var ptLen = Array.isArray(liveOb.points) ? liveOb.points.length : 0;
            var isAct = liveOb.active !== false;
            var thickVal = liveOb.thickness != null ? liveOb.thickness : 0.05;
            var colHex = liveOb.color || '#000000';
            return (
              '<button type="button" class="ctx-action js-obs-edit" data-obs-id="' + C.escapeHtml(liveOb.id) + '">' +
              '<span style="display:inline-block;width:12px;height:12px;border-radius:3px;flex-shrink:0;border:1px solid rgba(255,255,255,0.4);background:' + C.escapeHtml(colHex) + '"></span>' +
              '<div><div style="font-size:12px;font-weight:700">Edit ' + C.escapeHtml(liveOb.name) + '</div>' +
              '<div class="muted-note">OBSTACLE · ' + (isAct ? 'Active' : 'Off') + ' · ' + (liveOb.closed ? 'Closed' : 'Open') + ' · w=' + thickVal + ' · ' + ptLen + ' pts</div></div></button>'
            );
          }).join('');

          var lightToggleButtons = hitLights.map(function (lt) {
            var liveLt = (state.lights || []).find(function (x) { return x.id === lt.id; }) || lt;
            var isLtAct = liveLt.active !== false;
            var ltStatusLbl = isLtAct ? 'Turn Off (currently Active)' : 'Turn On (currently Off)';
            return (
              '<button type="button" class="ctx-action js-light-quick-toggle" data-light-id="' + C.escapeHtml(liveLt.id) + '">' +
              SVG.light +
              '<div><div style="font-size:12px;font-weight:700">' + (isLtAct ? 'Turn Off' : 'Turn On') + ' Light: ' + C.escapeHtml(liveLt.name) + '</div>' +
              '<div class="muted-note">' + ltStatusLbl + '</div></div></button>'
            );
          }).join('');

          var lightEditButtons = hitLights.map(function (lt) {
            var liveLt = (state.lights || []).find(function (x) { return x.id === lt.id; }) || lt;
            var isLtAct = liveLt.active !== false;
            var ltHue = M.normalizeLightHue ? M.normalizeLightHue(liveLt.color) : (liveLt.color || '#ffffff');
            var ltFlickerLbl = M.formatLightFlickerLabel ? M.formatLightFlickerLabel(liveLt.flicker) : (liveLt.flicker || 'Standard');
            var ltUnit = (M && M.normalizeUnitType) ? M.normalizeUnitType(state.room && state.room.unitType) : '';
            return (
              '<button type="button" class="ctx-action js-light-edit" data-light-id="' + C.escapeHtml(liveLt.id) + '">' +
              '<span style="display:inline-block;width:12px;height:12px;border-radius:50%;flex-shrink:0;border:1px solid rgba(255,255,255,0.45);background:' + C.escapeHtml(ltHue) + '"></span>' +
              '<div><div style="font-size:12px;font-weight:700">Edit Light: ' + C.escapeHtml(liveLt.name) + '</div>' +
              '<div class="muted-note">LIGHT · ' + (isLtAct ? 'On' : 'Off') + ' · r=' + (liveLt.range || 30) + (ltUnit ? ' ' + C.escapeHtml(ltUnit) : '') + ' · ' + C.escapeHtml(ltFlickerLbl) + '</div></div></button>'
            );
          }).join('');

          if (fogMode) {
            var primaryFog = targetFog;
            var allFogs = state.fogItems || [];
            var otherFogs = primaryFog ? allFogs.filter(function (f) { return f.id !== primaryFog.id; }) : allFogs;
            var addToExistingBtn = '';
            if (!primaryFog && allFogs.length === 1) {
              addToExistingBtn =
                '<button type="button" class="ctx-action js-fog-pick-add" data-fog-id="' + C.escapeHtml(allFogs[0].id) + '">' + SVG.fogPoly +
                '<div><div style="font-size:12px;font-weight:700">Add Polygon to ' + C.escapeHtml(allFogs[0].name) + '</div>' +
                '<div class="muted-note">Draw another closed polygon on the map</div></div></button>';
            } else if ((!primaryFog && allFogs.length > 1) || (primaryFog && otherFogs.length > 0)) {
              addToExistingBtn =
                '<button type="button" class="ctx-action js-cv" data-v="fogPickAdd">' + SVG.fogPoly +
                '<div><div style="font-size:12px;font-weight:700">' + (primaryFog ? 'Add Polygon to Another Fog Item' : 'Add Polygon to Existing Fog Item') + '</div>' +
                '<div class="muted-note">Choose a fog item and trace on the map</div></div></button>';
            }
            body = primaryFog
              ? fogEditButtons +
                tokenEditButtons +
                itemEditButtons +
                '<button type="button" id="ctx-fog-add-poly" class="ctx-action">' + SVG.fogPoly + '<div><div style="font-size:12px;font-weight:700">Add Polygon to ' + C.escapeHtml(primaryFog.name) + '</div><div class="muted-note">Click vertices on map to add area</div></div></button>' +
                '<button type="button" id="ctx-fog-start-poly" class="ctx-action">' + SVG.fog + '<div><div style="font-size:12px;font-weight:700">New Fog Polygon Here</div><div class="muted-note">Start placing polygon starting at ' + coord + '</div></div></button>' +
                addToExistingBtn +
                '<button type="button" id="ctx-fog-del" class="ctx-action danger">' + SVG.trash + '<span style="font-size:12px;font-weight:700">Delete ' + C.escapeHtml(primaryFog.name) + '</span></button>'
              : tokenEditButtons +
                itemEditButtons +
                '<button type="button" id="ctx-fog-start-poly" class="ctx-action">' + SVG.fogPoly + '<div><div style="font-size:12px;font-weight:700">Start Fog Polygon at ' + coord + '</div><div class="muted-note">Click points; double-click, Enter, or click start</div></div></button>' +
                addToExistingBtn;
          } else if (obstacleMode) {
            var primaryObs = targetObs;
            body = primaryObs
              ? obstacleToggleButtons +
                obstacleEditButtons +
                tokenEditButtons +
                itemEditButtons +
                '<button type="button" id="ctx-obs-start-poly" class="ctx-action">' + SVG.obstacle + '<div><div style="font-size:12px;font-weight:700">New Obstacle Here</div><div class="muted-note">Start placing obstacle starting at ' + coord + '</div></div></button>' +
                '<button type="button" id="ctx-obs-del" class="ctx-action danger">' + SVG.trash + '<span style="font-size:12px;font-weight:700">Delete ' + C.escapeHtml(primaryObs.name) + '</span></button>'
              : tokenEditButtons +
                itemEditButtons +
                '<button type="button" id="ctx-obs-start-poly" class="ctx-action">' + SVG.obstacle + '<div><div style="font-size:12px;font-weight:700">Start Obstacle at ' + coord + '</div><div class="muted-note">Click start point to close; double-click/Enter leaves open</div></div></button>';
          } else if (lightMode) {
            var primaryLight = targetLight;
            body = primaryLight
              ? lightToggleButtons +
                lightEditButtons +
                '<button type="button" id="ctx-light-del" class="ctx-action danger">' + SVG.trash + '<span style="font-size:12px;font-weight:700">Delete ' + C.escapeHtml(primaryLight.name) + '</span></button>'
              : '<button type="button" id="ctx-light-new-here" class="ctx-action">' + SVG.light + '<div><div style="font-size:12px;font-weight:700">New Light at ' + coord + '</div><div class="muted-note">Place a dynamic light source here</div></div></button>';
          } else {
            body =
              lightToggleButtons +
              lightEditButtons +
              fogToggleButtons +
              obstacleToggleButtons +
              itemToggleButtons +
              (ctx.token
                ? '<button type="button" class="ctx-action js-cv" data-v="conditions">' + SVG.shield + '<div><div style="font-size:12px;font-weight:700">Conditions (' + C.normalizeConditions(ctx.token.conditions).length + ')</div><div class="muted-note">Toggle status icons on ' + C.escapeHtml(ctx.token.name) + '</div></div></button>' +
                  '<button type="button" id="ctx-clone-tok" class="ctx-action">' + SVG.copy + '<div><div style="font-size:12px;font-weight:700">Clone ' + C.escapeHtml(ctx.token.name) + '</div><div class="muted-note">Place copy on closest clear square</div></div></button>'
                : '') +
              (primaryItem
                ? '<button type="button" id="ctx-move-item" class="ctx-action">' + SVG.move + '<div><div style="font-size:12px;font-weight:700">Move ' + C.escapeHtml(primaryItem.name) + '</div><div class="muted-note">Click a new square on the map to place</div></div></button>' +
                  '<button type="button" id="ctx-rotate-item" class="ctx-action">' + SVG.rotate + '<div><div style="font-size:12px;font-weight:700">Rotate ' + C.escapeHtml(primaryItem.name) + '</div><div class="muted-note">Move mouse around item (22.5° steps)</div></div></button>' +
                  '<button type="button" id="ctx-clone-item" class="ctx-action">' + SVG.copy + '<div><div style="font-size:12px;font-weight:700">Clone ' + C.escapeHtml(primaryItem.name) + '</div><div class="muted-note">Place copy on closest clear square</div></div></button>'
                : '') +
              tokenEditButtons +
              itemEditButtons +
              fogEditButtons +
              obstacleEditButtons +
              (!hasTarget
                ? '<button type="button" class="ctx-action js-cv" data-v="import">' + SVG.plus + '<div><div style="font-size:12px;font-weight:700">Import Token at ' + coord + '</div><div class="muted-note">Scaled to map DPI (' + state.room.cellSize + ' px/sq)</div></div></button>' +
                  '<button type="button" class="ctx-action js-cv" data-v="itemImport">' + SVG.plus + '<div><div style="font-size:12px;font-weight:700">Add Map Item at ' + coord + '</div><div class="muted-note">Floor (behind) or Sky (over tokens)</div></div></button>'
                : '') +
              '<button type="button" class="ctx-action js-cv" data-v="assign">' + SVG.users + '<div><div style="font-size:12px;font-weight:700">Assign Token Control to Player</div><div class="muted-note">' + (ctx.token ? 'Target: ' + C.escapeHtml(ctx.token.name) : state.tokens.length + ' tokens on board') + '</div></div></button>' +
              (ctx.token ? '<button type="button" id="ctx-del" class="ctx-action danger">' + SVG.trash + '<span style="font-size:12px;font-weight:700">Remove ' + C.escapeHtml(ctx.token.name) + '</span></button>' : '');
          }
        } else if (view === 'tokenEdit' && editTok) {
          var teDvUnit = (M.normalizeUnitType ? M.normalizeUnitType(state.room && state.room.unitType) : String((state.room && state.room.unitType) || '').trim());
          var teDvLbl = teDvUnit ? (' (' + teDvUnit + ')') : ' (units)';
          var teOwnerOpts =
            '<option value="">DM Controlled</option>' +
            state.players.map(function (p) {
              return '<option value="' + C.escapeHtml(p.id) + '"' + (editTok.ownerPlayerId === p.id ? ' selected' : '') + '>' + C.escapeHtml(p.name) + (p.role === 'dm' ? ' (DM)' : '') + '</option>';
            }).join('');
          body =
            '<form id="ctx-token-edit-form" class="stack-sm">' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Token Name</label><input id="cte-name" class="input sm" required value="' + C.escapeHtml(editTok.name) + '"></div>' +
            '    <div><label class="field-label muted">Type</label><select id="cte-type" class="select sm"><option value="player"' + (editTok.tokenType !== 'enemy' ? ' selected' : '') + '>Player</option><option value="enemy"' + (editTok.tokenType === 'enemy' ? ' selected' : '') + '>Enemy</option></select></div>' +
            '  </div>' +
            '  <div><label class="field-label muted">Assigned Player</label><select id="cte-owner" class="select sm">' + teOwnerOpts + '</select></div>' +
            '  <div><div class="row-between"><label class="field-label muted">Token Image URL</label>' + uploadLinkHtml('cte-url-upload', 'Upload') + '</div><input id="cte-url" class="input sm mono" required value="' + C.escapeHtml(editTok.imageUrl) + '"></div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Cell</label><input id="cte-coord" class="input sm mono upper" required value="' + M.gridToChessCoord(editTok.gridX, editTok.gridY, state.room.gridRows, editTok.sizeCells || 1) + '"></div>' +
            '    <div><label class="field-label muted">Size</label><select id="cte-size" class="select sm mono">' +
                 [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (editTok.sizeCells === n ? ' selected' : '') + '>' + n + '×' + n + '</option>'; }).join('') +
            '    </select></div>' +
            '  </div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Init Mod</label><input id="cte-init" class="input sm mono" type="number" min="1" max="99" step="1" value="' + (M.normalizeInitiativeMod ? M.normalizeInitiativeMod(editTok.initiativeMod) : 1) + '" title="Initiative Modifier (positive integer)"></div>' +
            '    <div><label class="field-label muted">Dark Vision' + C.escapeHtml(teDvLbl) + '</label><input id="cte-darkvision" class="input sm mono" type="number" min="0" max="10000" step="any" value="' + (M.normalizeDarkVision ? M.normalizeDarkVision(editTok.darkVision) : 0) + '" title="Dark Vision range in map units (0 = none)"></div>' +
            '  </div>' +
            '  <div class="row-between">' +
            '    <div class="row" style="gap:8px">' +
            '      <input id="cte-color" type="color" value="' + C.escapeHtml(editTok.ringColor || '#d97706') + '" style="width:40px;height:28px;border:none;background:none;cursor:pointer">' +
            '      <button type="button" id="cte-del" class="btn danger sm">' + SVG.trash + '<span>Remove</span></button>' +
            '    </div>' +
            '    <button type="submit" class="btn primary sm">Save Changes</button>' +
            '  </div>' +
            '</form>';
        } else if (view === 'fogPickAdd') {
          var pickList = state.fogItems || [];
          body = pickList.length
            ? '<div class="stack-sm">' +
                '<div class="muted-note">Select a FOGITEM, then trace points on the map to add another closed polygon to it.</div>' +
                pickList.map(function (fi) {
                  var pList = getFogItemPolys(fi);
                  return (
                    '<button type="button" class="ctx-action js-fog-pick-add" data-fog-id="' + C.escapeHtml(fi.id) + '">' +
                    SVG.fogPoly +
                    '<div><div style="font-size:12px;font-weight:700">' + C.escapeHtml(fi.name) + '</div>' +
                    '<div class="muted-note">' + (fi.active ? 'Hidden' : 'Open') + ' · ' + pList.length + ' polygon' + (pList.length === 1 ? '' : 's') + '</div></div></button>'
                  );
                }).join('') +
              '</div>'
            : '<div class="muted-note">No fog items exist on this map yet.</div>';
        } else if (view === 'fogEdit' && editFog) {
          var fPolys = getFogItemPolys(editFog);
          body =
            '<form id="ctx-fog-edit-form" class="stack-sm">' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Fog Name</label><input id="fe-name" class="input sm" maxlength="48" required value="' + C.escapeHtml(editFog.name) + '"></div>' +
            '    <div><label class="field-label muted">Status</label><select id="fe-active" class="select sm"><option value="1"' + (editFog.active ? ' selected' : '') + '>Active (Hidden)</option><option value="0"' + (!editFog.active ? ' selected' : '') + '>Inactive (Revealed)</option></select></div>' +
            '  </div>' +
            '  <div>' +
            '    <div class="row-between"><label class="field-label muted">Polygons (' + fPolys.length + ')</label><button type="button" id="fe-draw-more" class="link-accent" style="font-size:11px">+ Draw on map</button></div>' +
            '    <div class="fog-rect-list">' +
                  fPolys.map(function (p, idx) {
                    var polyTxt = M.formatFogPolygon ? M.formatFogPolygon(p, state.room.gridRows) : (p.length + ' pts');
                    return '<div class="fog-rect-row" title="' + C.escapeHtml(polyTxt) + '"><span class="font-mono" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Poly #' + (idx + 1) + ' (' + p.length + ' pts)</span>' +
                      (fPolys.length > 1 ? '<button type="button" class="btn ghost icon js-fe-rm-poly" data-idx="' + idx + '" title="Remove polygon" style="padding:2px;flex-shrink:0">' + SVG.trash + '</button>' : '<span class="muted-note" style="flex-shrink:0">min 1</span>') +
                      '</div>';
                  }).join('') +
            '    </div>' +
            '  </div>' +
            '  <div>' +
            '    <label class="field-label muted">Add Polygon or Bounds (e.g. POLY(1,2; 6,2; 4,7) or B2:E5)</label>' +
            '    <div class="row"><input id="fe-add-coords" class="input sm mono flex-1" placeholder="e.g. POLY(1,2; 6,2; 4,7) or B2:E5">' +
            '    <button type="button" id="fe-add-coords-btn" class="btn sm surface">Add</button></div>' +
            '  </div>' +
            '  <div class="row-between">' +
            '    <button type="button" id="fe-del" class="btn danger sm">' + SVG.trash + '<span>Delete Fog</span></button>' +
            '    <button type="submit" class="btn primary sm">Save Changes</button>' +
            '  </div>' +
            '</form>';
        } else if (view === 'obstacleEdit' && editObs) {
          var obsUnitStr = (M && M.normalizeUnitType) ? M.normalizeUnitType(state.room && state.room.unitType) : String((state.room && state.room.unitType) || '').trim();
          var obsUnitLbl = obsUnitStr ? (' (' + obsUnitStr + ')') : ' (units)';
          var obsThick = editObs.thickness != null ? editObs.thickness : 0.05;
          var obsPolyStr = M.formatObstaclePoints ? M.formatObstaclePoints(editObs.points, state.room.gridRows) : '';
          var obsPtsCount = Array.isArray(editObs.points) ? editObs.points.length : 0;
          body =
            '<form id="ctx-obs-edit-form" class="stack-sm">' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted" for="oe-name">Obstacle Name</label><input id="oe-name" class="input sm" maxlength="48" required value="' + C.escapeHtml(editObs.name) + '"></div>' +
            '    <div><label class="field-label muted" for="oe-active">Status</label><select id="oe-active" class="select sm"><option value="1"' + (editObs.active !== false ? ' selected' : '') + '>Active (Blocking)</option><option value="0"' + (editObs.active === false ? ' selected' : '') + '>Inactive (Disabled)</option></select></div>' +
            '  </div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted" for="oe-shape">Shape</label><select id="oe-shape" class="select sm"><option value="open"' + (!editObs.closed ? ' selected' : '') + '>Open (Polyline)</option><option value="closed"' + (editObs.closed ? ' selected' : '') + (obsPtsCount < 3 ? ' disabled' : '') + '>Closed (Solid Fill)</option></select></div>' +
            '    <div><label class="field-label muted" for="oe-thickness">Thickness' + C.escapeHtml(obsUnitLbl) + '</label><input id="oe-thickness" class="input sm mono" type="number" min="0.01" max="500" step="any" required value="' + C.escapeHtml(String(obsThick)) + '"></div>' +
            '  </div>' +
            '  <div class="row-between">' +
            '    <div class="row" style="gap:6px"><label class="field-label muted" for="oe-color" style="margin:0">Color</label><input id="oe-color" type="color" value="' + C.escapeHtml(editObs.color || '#000000') + '" style="width:40px;height:28px;border:none;background:none;cursor:pointer"></div>' +
            '    <span class="muted-note font-mono">' + obsPtsCount + ' vertices</span>' +
            '  </div>' +
            '  <div><label class="field-label muted" for="oe-note">Note (optional)</label><input id="oe-note" class="input sm" maxlength="160" value="' + C.escapeHtml(editObs.note || '') + '" placeholder="Short description"></div>' +
            '  <div><label class="field-label muted" for="oe-poly">Coordinates (x,y pairs)</label><textarea id="oe-poly" class="textarea sm mono" rows="2" spellcheck="false">' + C.escapeHtml(obsPolyStr) + '</textarea></div>' +
            '  <div class="row-between">' +
            '    <button type="button" id="oe-del" class="btn danger sm">' + SVG.trash + '<span>Delete Obstacle</span></button>' +
            '    <button type="submit" class="btn primary sm">Save Changes</button>' +
            '  </div>' +
            '</form>';
        } else if (view === 'lightEdit' && editLight) {
          var ltUnitStr = (M && M.normalizeUnitType) ? M.normalizeUnitType(state.room && state.room.unitType) : String((state.room && state.room.unitType) || '').trim();
          var ltUnitLbl = ltUnitStr ? (' (' + ltUnitStr + ')') : ' (units)';
          var ltLocStr = M.formatLightLocation ? M.formatLightLocation(editLight.x, editLight.y, state.room.gridRows) : (editLight.x + ',' + (state.room.gridRows - editLight.y));
          var ltCurColor = M.normalizeLightHue ? M.normalizeLightHue(editLight.color) : (editLight.color || '#ffffff');
          var ltCurFlicker = M.normalizeLightFlicker ? M.normalizeLightFlicker(editLight.flicker) : (editLight.flicker || 'standard');
          body =
            '<form id="ctx-light-edit-form" class="stack-sm">' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted" for="le-name">Light Name</label><input id="le-name" class="input sm" maxlength="48" required value="' + C.escapeHtml(editLight.name) + '"></div>' +
            '    <div><label class="field-label muted" for="le-active">Status</label><select id="le-active" class="select sm"><option value="1"' + (editLight.active !== false ? ' selected' : '') + '>Active (On)</option><option value="0"' + (editLight.active === false ? ' selected' : '') + '>Inactive (Off)</option></select></div>' +
            '  </div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted" for="le-loc">Location (x,y or cell)</label><input id="le-loc" class="input sm mono" required value="' + C.escapeHtml(ltLocStr) + '"></div>' +
            '    <div><label class="field-label muted" for="le-range">Range' + C.escapeHtml(ltUnitLbl) + '</label><input id="le-range" class="input sm mono" type="number" min="0.1" max="10000" step="any" required value="' + C.escapeHtml(String(editLight.range || 30)) + '"></div>' +
            '  </div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted" for="le-color">Light Hue</label><input id="le-color" type="color" value="' + C.escapeHtml(ltCurColor) + '" style="width:100%;height:32px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-input);cursor:pointer"></div>' +
            '    <div><label class="field-label muted" for="le-flicker">Type</label><select id="le-flicker" class="select sm">' +
            '      <option value="standard"' + (ltCurFlicker === 'standard' ? ' selected' : '') + '>Standard</option>' +
            '      <option value="fire"' + (ltCurFlicker === 'fire' ? ' selected' : '') + '>Fire</option>' +
            '      <option value="fluorescent"' + (ltCurFlicker === 'fluorescent' ? ' selected' : '') + '>Fluorescent</option>' +
            '      <option value="malfunction"' + (ltCurFlicker === 'malfunction' ? ' selected' : '') + '>Malfunction</option>' +
            '      <option value="lightning"' + (ltCurFlicker === 'lightning' ? ' selected' : '') + '>Lightning</option>' +
            '    </select></div>' +
            '  </div>' +
            '  <div><label class="field-label muted" for="le-note">Note (optional)</label><input id="le-note" class="input sm" maxlength="160" value="' + C.escapeHtml(editLight.note || '') + '" placeholder="Short description"></div>' +
            '  <div class="row-between">' +
            '    <button type="button" id="le-del" class="btn danger sm">' + SVG.trash + '<span>Delete Light</span></button>' +
            '    <button type="submit" class="btn primary sm">Save Changes</button>' +
            '  </div>' +
            '</form>';
        } else if (view === 'itemEdit' && editIt) {
          var editItOpac = M.normalizeOpacity ? M.normalizeOpacity(editIt.opacity) : 1;
          var editItActive = editIt.active !== false;
          body =
            '<form id="ctx-item-edit-form" class="stack-sm">' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Item Name</label><input id="ie-name" class="input sm" required value="' + C.escapeHtml(editIt.name) + '"></div>' +
            '    <div><label class="field-label muted">Layer</label><select id="ie-layer" class="select sm"><option value="floor"' + (editIt.layer !== 'sky' ? ' selected' : '') + '>Floor (behind tokens)</option><option value="sky"' + (editIt.layer === 'sky' ? ' selected' : '') + '>Sky (over tokens)</option></select></div>' +
            '  </div>' +
            '  <div><div class="row-between"><label class="field-label muted">Image URL</label>' + uploadLinkHtml('ie-url-upload', 'Upload') + '</div><input id="ie-url" class="input sm mono" required value="' + C.escapeHtml(editIt.imageUrl) + '"></div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Location</label><input id="ie-coord" class="input sm mono upper" required value="' + M.gridToChessCoord(editIt.gridX, editIt.gridY, state.room.gridRows, editIt.heightCells || 1) + '"></div>' +
            '    <div><label class="field-label muted">Rotation (° CW, 0–360)</label><input id="ie-rot" class="input sm mono" type="number" min="0" max="360" step="any" value="' + (editIt.rotation || 0) + '"></div>' +
            '  </div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Width (1–12)</label><input id="ie-w" class="input sm mono" type="number" min="1" max="12" value="' + (editIt.widthCells || 1) + '"></div>' +
            '    <div><label class="field-label muted">Height (1–12)</label><input id="ie-h" class="input sm mono" type="number" min="1" max="12" value="' + (editIt.heightCells || 1) + '"></div>' +
            '  </div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted" for="ie-opacity">Opacity (<span id="ie-opacity-val" class="font-mono">' + editItOpac.toFixed(2) + '</span>)</label><input id="ie-opacity" type="range" min="0" max="1" step="0.05" value="' + editItOpac + '" style="width:100%;margin-top:6px" title="0 = invisible, 1 = fully visible"></div>' +
            '    <div><label class="field-label muted" for="ie-active">Status</label><select id="ie-active" class="select sm"><option value="1"' + (editItActive ? ' selected' : '') + '>Active (On)</option><option value="0"' + (!editItActive ? ' selected' : '') + '>Inactive (Off)</option></select></div>' +
            '  </div>' +
            '  <div class="row-between">' +
            '    <span class="muted-note">Move item</span>' +
            '    <div class="row" style="gap:4px">' +
            '      <button type="button" class="btn sm surface js-ie-nudge" data-dx="-1" data-dy="0" title="Move left">&larr;</button>' +
            '      <button type="button" class="btn sm surface js-ie-nudge" data-dx="0" data-dy="-1" title="Move up">&uarr;</button>' +
            '      <button type="button" class="btn sm surface js-ie-nudge" data-dx="0" data-dy="1" title="Move down">&darr;</button>' +
            '      <button type="button" class="btn sm surface js-ie-nudge" data-dx="1" data-dy="0" title="Move right">&rarr;</button>' +
            '    </div>' +
            '  </div>' +
            '  <div><label class="field-label muted">Notes (optional)</label><input id="ie-notes" class="input sm" value="' + C.escapeHtml(editIt.notes || '') + '"></div>' +
            '  <div class="row-between">' +
            '    <button type="button" id="ie-del" class="btn danger sm">' + SVG.trash + '<span>Remove Item</span></button>' +
            '    <button type="submit" class="btn primary sm">Save Changes</button>' +
            '  </div>' +
            '</form>';
        } else if (view === 'itemImport') {
          body =
            '<form id="ctx-item-import-form" class="stack-sm">' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Item Name</label><input id="cii-name" class="input sm" required placeholder="e.g. Oak Canopy"></div>' +
            '    <div><label class="field-label muted">Layer</label><select id="cii-layer" class="select sm"><option value="floor">Floor (behind tokens)</option><option value="sky">Sky (over tokens)</option></select></div>' +
            '  </div>' +
            '  <div><div class="row-between"><label class="field-label muted">Image URL</label>' + uploadLinkHtml('cii-url-upload', 'Upload') + '</div><input id="cii-url" class="input sm mono" required placeholder="https://example.com/item.png or Upload"></div>' +
            '  <div class="grid-3">' +
            '    <div><label class="field-label muted">Width (1–12)</label><input id="cii-w" class="input sm mono" type="number" min="1" max="12" value="2"></div>' +
            '    <div><label class="field-label muted">Height (1–12)</label><input id="cii-h" class="input sm mono" type="number" min="1" max="12" value="2"></div>' +
            '    <div><label class="field-label muted">Rotation (°)</label><input id="cii-rot" class="input sm mono" type="number" min="0" max="360" step="any" value="0"></div>' +
            '  </div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted" for="cii-opacity">Opacity (<span id="cii-opacity-val" class="font-mono">1.00</span>)</label><input id="cii-opacity" type="range" min="0" max="1" step="0.05" value="1" style="width:100%;margin-top:6px" title="0 = invisible, 1 = fully visible"></div>' +
            '    <div><label class="field-label muted" for="cii-active">Status</label><select id="cii-active" class="select sm"><option value="1" selected>Active (On)</option><option value="0">Inactive (Off)</option></select></div>' +
            '  </div>' +
            '  <div><label class="field-label muted">Notes (optional)</label><input id="cii-notes" class="input sm" placeholder="e.g. Hides tokens underneath"></div>' +
            '  <div class="row-between"><span class="muted-note font-mono">Cell ' + coord + '</span><button type="submit" class="btn primary sm">Place at ' + coord + '</button></div>' +
            '</form>';
        } else if (view === 'import') {
          body =
            '<form id="ctx-import-form" class="stack-sm">' +
            (C.TOKEN_PRESETS.length
              ? '  <div class="row-wrap">' + C.TOKEN_PRESETS.map(function (p, i) {
                   return '<button type="button" class="preset-chip js-ctx-preset" data-idx="' + i + '"><img src="' + C.escapeHtml(C.resolveAssetUrl(p.url)) + '" alt=""><span>' + C.escapeHtml(p.label.split(' ')[0]) + '</span></button>';
                 }).join('') + '</div>'
              : '') +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Token Name</label><input id="ci-name" class="input sm" required placeholder="e.g. Goblin"></div>' +
            '    <div><label class="field-label muted">Type</label><select id="ci-type" class="select sm"><option value="player">Player</option><option value="enemy">Enemy</option></select></div>' +
            '  </div>' +
            '  <div><label class="field-label muted">Assign Control</label><select id="ci-owner" class="select sm"><option value="">DM Controlled</option>' +
                 state.players.map(function (p) { return '<option value="' + C.escapeHtml(p.id) + '">' + C.escapeHtml(p.name) + '</option>'; }).join('') + '</select></div>' +
            '  <div><div class="row-between"><label class="field-label muted">Token Image URL</label>' + uploadLinkHtml('ci-url-upload', 'Upload') + '</div><input id="ci-url" class="input sm mono" required placeholder="https://example.com/token.png or Upload"></div>' +
            '  <div class="grid-3">' +
            '    <div><label class="field-label muted">Size</label><select id="ci-size" class="select sm mono"><option value="1">1×1</option><option value="2">2×2</option><option value="3">3×3</option><option value="4">4×4</option></select></div>' +
            '    <div><label class="field-label muted">Init Mod</label><input id="ci-init" class="input sm mono" type="number" min="1" max="99" step="1" value="1" title="Initiative Modifier (positive integer)"></div>' +
            '    <div><label class="field-label muted">Dark Vision' + C.escapeHtml((M.normalizeUnitType ? M.normalizeUnitType(state.room && state.room.unitType) : '') ? ' (' + M.normalizeUnitType(state.room.unitType) + ')' : ' (u)') + '</label><input id="ci-darkvision" class="input sm mono" type="number" min="0" max="10000" step="any" value="0" title="Dark Vision range in map units (0 = none)"></div>' +
            '  </div>' +
            '  <div class="row-between"><input id="ci-color" type="color" value="#f59e0b" style="width:40px;height:28px;border:none;background:none">' +
            '  <button type="submit" class="btn primary sm">Place at ' + coord + '</button></div>' +
            '</form>';
        } else if (view === 'conditions' && ctx.token) {
          var liveTok = state.tokens.find(function (t) { return t.id === ctx.token.id; }) || ctx.token;
          var curLiveConds = C.normalizeConditions(liveTok.conditions);
          body =
            '<div id="ctx-cond-wrap" class="stack-sm">' +
              condPickerHtml(curLiveConds) +
            '  <div class="row-between" style="padding-top:4px">' +
            '    <button type="button" id="ctx-cond-clear" class="btn sm surface"' + (curLiveConds.length ? '' : ' disabled') + '>Clear All</button>' +
            '    <button type="button" id="ctx-cond-done" class="btn sm primary">Done</button>' +
            '  </div>' +
            '</div>';
        } else if (view === 'assign') {
          var target = state.tokens.find(function (t) { return t.id === assignTokenId; });
          body = !state.tokens.length
            ? '<div class="muted-note" style="padding:12px;text-align:center">No tokens on the board yet.</div>'
            : '<div class="stack-sm"><select id="ca-tok" class="select sm">' +
                state.tokens.map(function (t) { return '<option value="' + C.escapeHtml(t.id) + '"' + (t.id === assignTokenId ? ' selected' : '') + '>' + C.escapeHtml(t.name) + ' (' + M.gridToChessCoord(t.gridX, t.gridY, state.room.gridRows, t.sizeCells || 1) + ')</option>'; }).join('') +
              '</select>' +
              '<button type="button" class="assign-row js-assign' + (target && target.ownerPlayerId === null ? ' active' : '') + '" data-owner=""><span>DM Controlled (Default)</span>' + (target && target.ownerPlayerId === null ? SVG.check : '') + '</button>' +
              state.players.map(function (p) {
                var act = target && target.ownerPlayerId === p.id;
                return '<button type="button" class="assign-row js-assign' + (act ? ' active' : '') + '" data-owner="' + C.escapeHtml(p.id) + '"><span class="row"><span class="roster-dot" style="background:' + C.escapeHtml(p.color) + '"></span>' + C.escapeHtml(p.name) + '</span>' + (act ? SVG.check : '') + '</button>';
              }).join('') + '</div>';
        }

        ctxRoot.innerHTML =
          '<div id="ctx-bg" class="ctx-backdrop">' +
          '  <div id="ctx-menu" class="ctx-menu" style="left:' + clamped.left + 'px;top:' + clamped.top + 'px;width:' + menuW + 'px">' +
          '    <div id="ctx-drag-head" class="ctx-head ctx-head-draggable" title="Drag to move">' +
          '      <div class="row">' +
                 (view !== 'menu' ? '<button id="ctx-back" type="button" class="btn ghost icon" style="padding:4px">' + SVG.left + '</button>' : '') +
          '        <div><div style="font-size:12px;font-weight:700;color:var(--color-accent)">' + C.escapeHtml(title) + '</div>' +
          '        <div class="muted-note font-mono">Cell ' + coord + ' · DPI ' + state.room.cellSize + 'px</div></div>' +
          '      </div>' +
          '      <button id="ctx-close" type="button" class="btn ghost icon" style="padding:4px">' + SVG.x + '</button>' +
          '    </div>' +
          '    <div class="ctx-body">' + body + '</div>' +
          '  </div>' +
          '</div>';

        cleanupCtxDrag = wireDraggablePopup(
          document.getElementById('ctx-menu'),
          document.getElementById('ctx-drag-head'),
          menuPos
        );

        document.getElementById('ctx-bg').addEventListener('click', function (e) { if (e.target.id === 'ctx-bg') close(); });
        document.getElementById('ctx-close').addEventListener('click', close);
        var back = document.getElementById('ctx-back');
        if (back) back.addEventListener('click', function () { view = 'menu'; draw(); });

        if (view === 'menu') {
          ctxRoot.querySelectorAll('.js-cv').forEach(function (b) {
            b.addEventListener('click', function () {
              view = b.getAttribute('data-v');
              draw();
            });
          });
          ctxRoot.querySelectorAll('.js-token-edit').forEach(function (b) {
            b.addEventListener('click', function () {
              editingTokenId = b.getAttribute('data-token-id') || '';
              view = 'tokenEdit';
              draw();
            });
          });
          ctxRoot.querySelectorAll('.js-item-edit').forEach(function (b) {
            b.addEventListener('click', function () {
              editingItemId = b.getAttribute('data-item-id') || '';
              view = 'itemEdit';
              draw();
            });
          });
          ctxRoot.querySelectorAll('.js-fog-edit').forEach(function (b) {
            b.addEventListener('click', function () {
              editingFogId = b.getAttribute('data-fog-id') || '';
              view = 'fogEdit';
              draw();
            });
          });
          ctxRoot.querySelectorAll('.js-obs-edit').forEach(function (b) {
            b.addEventListener('click', function () {
              editingObstacleId = b.getAttribute('data-obs-id') || '';
              view = 'obstacleEdit';
              draw();
            });
          });
          ctxRoot.querySelectorAll('.js-fog-quick-toggle').forEach(function (fb) {
            fb.addEventListener('click', function () {
              var fid = fb.getAttribute('data-fog-id');
              var target = (state.fogItems || []).find(function (f) { return f.id === fid; });
              if (target) {
                var nextAct = !target.active;
                sendMsg({ type: 'fog:toggle', fogId: fid, active: nextAct });
                showToast('Fog "' + target.name + '" ' + (nextAct ? 'hidden from players.' : 'revealed.'));
              }
              close();
            });
          });
          ctxRoot.querySelectorAll('.js-obs-quick-toggle').forEach(function (obBtn) {
            obBtn.addEventListener('click', function () {
              var oid = obBtn.getAttribute('data-obs-id');
              var target = (state.obstacles || []).find(function (o) { return o.id === oid; });
              if (target) {
                var nextAct = target.active === false;
                sendMsg({ type: 'obstacle:toggle', obstacleId: oid, active: nextAct });
                showToast('Obstacle "' + target.name + '" ' + (nextAct ? 'activated.' : 'deactivated.'));
              }
              close();
            });
          });
          ctxRoot.querySelectorAll('.js-light-quick-toggle').forEach(function (ltBtn) {
            ltBtn.addEventListener('click', function () {
              var lid = ltBtn.getAttribute('data-light-id');
              var target = (state.lights || []).find(function (l) { return l.id === lid; });
              if (target) {
                var nextAct = target.active === false;
                sendMsg({ type: 'light:toggle', lightId: lid, active: nextAct });
                showToast('Light "' + target.name + '" turned ' + (nextAct ? 'ON.' : 'OFF.'));
              }
              close();
            });
          });
          ctxRoot.querySelectorAll('.js-item-quick-toggle').forEach(function (itBtn) {
            itBtn.addEventListener('click', function () {
              var iid = itBtn.getAttribute('data-item-id');
              var target = (state.items || []).find(function (x) { return x.id === iid; });
              if (target) {
                var nextAct = target.active === false;
                sendMsg({ type: 'item:update', itemId: iid, patch: { active: nextAct } });
                showToast('Item "' + target.name + '" ' + (nextAct ? 'activated.' : 'deactivated.'));
              }
              close();
            });
          });
          ctxRoot.querySelectorAll('.js-light-edit').forEach(function (ltEditBtn) {
            ltEditBtn.addEventListener('click', function () {
              editingLightId = ltEditBtn.getAttribute('data-light-id') || '';
              view = 'lightEdit';
              draw();
            });
          });
          var ltDelBtn = document.getElementById('ctx-light-del');
          if (ltDelBtn && targetLight) {
            ltDelBtn.addEventListener('click', function () {
              sendMsg({ type: 'light:delete', lightId: targetLight.id });
              showToast('Deleted light "' + targetLight.name + '".');
              close();
            });
          }
          var ltNewHereBtn = document.getElementById('ctx-light-new-here');
          if (ltNewHereBtn) {
            ltNewHereBtn.addEventListener('click', function () {
              var gx = ctx.worldGridX != null ? ctx.worldGridX : ctx.gridX;
              var gy = ctx.worldGridY != null ? ctx.worldGridY : ctx.gridY;
              var cx = ctx.clientX;
              var cy = ctx.clientY;
              close();
              openLightCreateModal(gx, gy, cx, cy);
            });
          }
          var obsDelBtn = document.getElementById('ctx-obs-del');
          if (obsDelBtn && targetObs) {
            obsDelBtn.addEventListener('click', function () {
              sendMsg({ type: 'obstacle:delete', obstacleId: targetObs.id });
              showToast('Deleted obstacle "' + targetObs.name + '".');
              close();
            });
          }
          var obsStartPolyBtn = document.getElementById('ctx-obs-start-poly');
          if (obsStartPolyBtn) {
            obsStartPolyBtn.addEventListener('click', function () {
              var gx = ctx.worldGridX != null ? ctx.worldGridX : ctx.gridX;
              var gy = ctx.worldGridY != null ? ctx.worldGridY : ctx.gridY;
              close();
              if (board.startDraftObstacle(gx, gy)) {
                showToast('Obstacle started — click start vertex to close, or double-click/Enter to leave open.');
              }
            });
          }
          var fogAddPolyBtn = document.getElementById('ctx-fog-add-poly');
          if (fogAddPolyBtn && targetFog) {
            fogAddPolyBtn.addEventListener('click', function () {
              var fid = targetFog.id;
              var fname = targetFog.name;
              close();
              if (board.startAppendFogPolygon(fid)) {
                showToast('Click vertices to add polygon to "' + fname + '" — dbl-click/Enter/start closes; Esc cancels.');
              }
            });
          }
          ctxRoot.querySelectorAll('.js-fog-pick-add').forEach(function (pb) {
            pb.addEventListener('click', function () {
              var fid = pb.getAttribute('data-fog-id');
              var target = (state.fogItems || []).find(function (f) { return f.id === fid; });
              close();
              if (target && board.startAppendFogPolygon(fid)) {
                showToast('Click vertices to add polygon to "' + target.name + '" — dbl-click/Enter/start closes; Esc cancels.');
              }
            });
          });
          var fogDelBtn = document.getElementById('ctx-fog-del');
          if (fogDelBtn && targetFog) {
            fogDelBtn.addEventListener('click', function () {
              sendMsg({ type: 'fog:delete', fogId: targetFog.id });
              showToast('Deleted fog "' + targetFog.name + '".');
              close();
            });
          }
          var fogStartPolyBtn = document.getElementById('ctx-fog-start-poly');
          if (fogStartPolyBtn) {
            fogStartPolyBtn.addEventListener('click', function () {
              var gx = ctx.worldGridX != null ? ctx.worldGridX : ctx.gridX;
              var gy = ctx.worldGridY != null ? ctx.worldGridY : ctx.gridY;
              close();
              if (board.startDraftFogPolygon(gx, gy)) {
                showToast('Polygon started — click more points, then double-click, Enter, or click start vertex to close.');
              }
            });
          }
          var cloneTokBtn = document.getElementById('ctx-clone-tok');
          if (cloneTokBtn && ctx.token) {
            cloneTokBtn.addEventListener('click', function () {
              var src = state.tokens.find(function (t) { return t.id === ctx.token.id; }) || ctx.token;
              var sz = Math.max(1, Number(src.sizeCells) || 1);
              var spot = findClosestClearSquare(src.gridX, src.gridY, sz, sz, 'token', null);
              sendMsg({
                type: 'token:create',
                token: {
                  name: src.name,
                  tokenType: src.tokenType === 'enemy' ? 'enemy' : 'player',
                  imageUrl: src.imageUrl,
                  gridX: spot.gridX,
                  gridY: spot.gridY,
                  sizeCells: sz,
                  ownerPlayerId: src.ownerPlayerId || null,
                  ringColor: src.ringColor || '#d97706',
                  conditions: C.normalizeConditions ? C.normalizeConditions(src.conditions) : [],
                  initiativeMod: M.normalizeInitiativeMod ? M.normalizeInitiativeMod(src.initiativeMod) : 1,
                  darkVision: M.normalizeDarkVision ? M.normalizeDarkVision(src.darkVision) : 0,
                  notes: src.notes || '',
                },
              });
              showToast('Cloned "' + src.name + '" to ' + M.gridToChessCoord(spot.gridX, spot.gridY, state.room.gridRows, sz) + '.');
              close();
            });
          }
          var moveItemBtn = document.getElementById('ctx-move-item');
          if (moveItemBtn && ctx.item) {
            moveItemBtn.addEventListener('click', function () {
              var src = (state.items || []).find(function (it) { return it.id === ctx.item.id; }) || ctx.item;
              close();
              if (board.startMovingItem(src.id)) {
                showToast('Moving "' + src.name + '" — click a square to place, right-click or Esc to cancel.');
              }
            });
          }
          var rotateItemBtn = document.getElementById('ctx-rotate-item');
          if (rotateItemBtn && ctx.item) {
            rotateItemBtn.addEventListener('click', function () {
              var src = (state.items || []).find(function (it) { return it.id === ctx.item.id; }) || ctx.item;
              close();
              if (board.startRotatingItem(src.id)) {
                showToast('Rotating "' + src.name + '" — move mouse around item (22.5° steps), click to save, right-click or Esc to cancel.');
              }
            });
          }
          var cloneItemBtn = document.getElementById('ctx-clone-item');
          if (cloneItemBtn && ctx.item) {
            cloneItemBtn.addEventListener('click', function () {
              var src = (state.items || []).find(function (it) { return it.id === ctx.item.id; }) || ctx.item;
              var iw = Math.max(1, Math.min(12, Number(src.widthCells) || 1));
              var ih = Math.max(1, Math.min(12, Number(src.heightCells) || 1));
              var layer = src.layer === 'sky' ? 'sky' : 'floor';
              var spot = findClosestClearSquare(src.gridX, src.gridY, iw, ih, 'item', layer);
              sendMsg({
                type: 'item:create',
                item: {
                  name: src.name,
                  layer: layer,
                  imageUrl: src.imageUrl,
                  gridX: spot.gridX,
                  gridY: spot.gridY,
                  widthCells: iw,
                  heightCells: ih,
                  rotation: M.normalizeRotation ? M.normalizeRotation(src.rotation || 0) : 0,
                  opacity: M.normalizeOpacity ? M.normalizeOpacity(src.opacity) : 1,
                  active: src.active !== false,
                  notes: src.notes || '',
                },
              });
              showToast('Cloned "' + src.name + '" to ' + M.gridToChessCoord(spot.gridX, spot.gridY, state.room.gridRows, ih) + '.');
              close();
            });
          }
          var del = document.getElementById('ctx-del');
          if (del) del.addEventListener('click', function () { sendMsg({ type: 'token:delete', tokenId: ctx.token.id }); close(); });
        } else if (view === 'fogPickAdd') {
          ctxRoot.querySelectorAll('.js-fog-pick-add').forEach(function (pb) {
            pb.addEventListener('click', function () {
              var fid = pb.getAttribute('data-fog-id');
              var target = (state.fogItems || []).find(function (f) { return f.id === fid; });
              close();
              if (target && board.startAppendFogPolygon(fid)) {
                showToast('Click vertices to add polygon to "' + target.name + '" — dbl-click/Enter/start closes; Esc cancels.');
              }
            });
          });
        } else if (view === 'fogEdit' && editFog) {
          document.getElementById('fe-draw-more').addEventListener('click', function () {
            var fid = editFog.id;
            var fname = editFog.name;
            close();
            if (board.startAppendFogPolygon(fid)) {
              showToast('Click vertices to add polygon to "' + fname + '" — dbl-click/Enter/start closes; Esc cancels.');
            }
          });
          ctxRoot.querySelectorAll('.js-fe-rm-poly').forEach(function (rb) {
            rb.addEventListener('click', function () {
              var idx = Number(rb.getAttribute('data-idx'));
              var cur = getEditingFog();
              var curPolys = getFogItemPolys(cur);
              if (!cur || curPolys.length <= 1) return;
              var next = curPolys.slice();
              next.splice(idx, 1);
              sendMsg({ type: 'fog:update', fogId: cur.id, patch: { polygons: next } });
              ctx.fogItems = (ctx.fogItems || []).map(function (f) { return f.id === cur.id ? Object.assign({}, f, { polygons: next }) : f; });
              draw();
            });
          });
          document.getElementById('fe-add-coords-btn').addEventListener('click', function () {
            var inp = document.getElementById('fe-add-coords');
            var parsed = M.parseFogPolygons(inp.value, state.room.gridCols, state.room.gridRows);
            if (!parsed.length) {
              showToast('Enter POLY(x1,y1; x2,y2; x3,y3) or grid bounds like B2:E5.', true);
              return;
            }
            var cur = getEditingFog();
            if (!cur) return;
            var next = getFogItemPolys(cur).concat(parsed);
            sendMsg({ type: 'fog:update', fogId: cur.id, patch: { polygons: next } });
            ctx.fogItems = (ctx.fogItems || []).map(function (f) { return f.id === cur.id ? Object.assign({}, f, { polygons: next }) : f; });
            inp.value = '';
            draw();
          });
          document.getElementById('fe-del').addEventListener('click', function () {
            sendMsg({ type: 'fog:delete', fogId: editFog.id });
            showToast('Deleted fog "' + editFog.name + '".');
            close();
          });
          document.getElementById('ctx-fog-edit-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var nextName = document.getElementById('fe-name').value.trim() || editFog.name;
            var nextActive = document.getElementById('fe-active').value === '1';
            var extraRaw = document.getElementById('fe-add-coords').value.trim();
            var cur = getEditingFog() || editFog;
            var nextPolys = getFogItemPolys(cur).slice();
            if (extraRaw) {
              var extraParsed = M.parseFogPolygons(extraRaw, state.room.gridCols, state.room.gridRows);
              if (extraParsed.length) nextPolys = nextPolys.concat(extraParsed);
            }
            sendMsg({
              type: 'fog:update',
              fogId: cur.id,
              patch: { name: nextName, active: nextActive, polygons: nextPolys },
            });
            showToast('Saved fog "' + nextName + '".');
            close();
          });
        } else if (view === 'obstacleEdit' && editObs) {
          document.getElementById('oe-del').addEventListener('click', function () {
            sendMsg({ type: 'obstacle:delete', obstacleId: editObs.id });
            showToast('Deleted obstacle "' + editObs.name + '".');
            close();
          });
          document.getElementById('ctx-obs-edit-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var cur = getEditingObstacle() || editObs;
            var nextName = document.getElementById('oe-name').value.trim() || cur.name;
            var nextActive = document.getElementById('oe-active').value === '1';
            var polyRaw = document.getElementById('oe-poly').value.trim();
            var parsedPts = (M.parseObstaclePoints && polyRaw)
              ? M.parseObstaclePoints(polyRaw, state.room.gridCols, state.room.gridRows)
              : (Array.isArray(cur.points) ? cur.points : []);
            if (!parsedPts || parsedPts.length < 2) {
              showToast('Obstacle needs at least 2 coordinate pairs (e.g. 1,2; 5,2; 5,6).', true);
              return;
            }
            var nextClosed = document.getElementById('oe-shape').value === 'closed';
            if (nextClosed && parsedPts.length < 3) nextClosed = false;
            var thickRaw = Number(document.getElementById('oe-thickness').value);
            var nextThickness = M.normalizeObstacleThickness
              ? M.normalizeObstacleThickness(thickRaw)
              : (isFinite(thickRaw) && thickRaw > 0 ? thickRaw : 0.05);
            var nextColor = document.getElementById('oe-color').value || cur.color || '#000000';
            var nextNote = document.getElementById('oe-note').value.trim();
            sendMsg({
              type: 'obstacle:update',
              obstacleId: cur.id,
              patch: {
                name: nextName,
                active: nextActive,
                closed: nextClosed,
                thickness: nextThickness,
                color: nextColor,
                points: parsedPts,
                note: nextNote,
              },
            });
            showToast('Saved obstacle "' + nextName + '".');
            close();
          });
        } else if (view === 'lightEdit' && editLight) {
          document.getElementById('le-del').addEventListener('click', function () {
            sendMsg({ type: 'light:delete', lightId: editLight.id });
            showToast('Deleted light "' + editLight.name + '".');
            close();
          });
          document.getElementById('ctx-light-edit-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var cur = getEditingLight() || editLight;
            var nextName = document.getElementById('le-name').value.trim() || cur.name;
            var nextActive = document.getElementById('le-active').value === '1';
            var locRaw = document.getElementById('le-loc').value.trim();
            var parsedLoc = M.parseLightLocation ? M.parseLightLocation(locRaw, state.room.gridCols, state.room.gridRows) : { x: cur.x, y: cur.y };
            if (!parsedLoc) {
              showToast('Enter location as x,y (e.g. 12.5,8) or cell (e.g. E5).', true);
              return;
            }
            var rawRange = Number(document.getElementById('le-range').value);
            var nextRange = M.normalizeLightRange ? M.normalizeLightRange(rawRange, cur.range || 30) : (isFinite(rawRange) && rawRange > 0 ? rawRange : (cur.range || 30));
            var nextColor = document.getElementById('le-color').value || cur.color || '#ffffff';
            var nextFlicker = document.getElementById('le-flicker').value || 'standard';
            var nextNote = document.getElementById('le-note').value.trim();
            sendMsg({
              type: 'light:update',
              lightId: cur.id,
              patch: {
                name: nextName,
                active: nextActive,
                x: parsedLoc.x,
                y: parsedLoc.y,
                range: nextRange,
                color: nextColor,
                flicker: nextFlicker,
                note: nextNote,
              },
            });
            showToast('Saved light "' + nextName + '".');
            close();
          });
        } else if (view === 'tokenEdit' && editTok) {
          bindImageUploadInput('cte-url-upload', 'cte-url', 'token', showToast);
          document.getElementById('cte-del').addEventListener('click', function () {
            sendMsg({ type: 'token:delete', tokenId: editTok.id });
            close();
          });
          document.getElementById('ctx-token-edit-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var sz = Number(document.getElementById('cte-size').value) || 1;
            var pos = M.chessCoordToGrid(document.getElementById('cte-coord').value, state.room.gridCols, state.room.gridRows, { widthCells: sz, heightCells: sz, allowOffMap: isDm, allowFloat: isDm });
            sendMsg({
              type: 'token:update',
              tokenId: editTok.id,
              patch: {
                name: document.getElementById('cte-name').value.trim() || editTok.name,
                tokenType: document.getElementById('cte-type').value === 'enemy' ? 'enemy' : 'player',
                imageUrl: document.getElementById('cte-url').value.trim(),
                ownerPlayerId: document.getElementById('cte-owner').value || null,
                ringColor: document.getElementById('cte-color').value,
                sizeCells: sz,
                gridX: pos.gridX,
                gridY: pos.gridY,
                initiativeMod: M.normalizeInitiativeMod ? M.normalizeInitiativeMod(document.getElementById('cte-init').value) : 1,
                darkVision: M.normalizeDarkVision ? M.normalizeDarkVision(document.getElementById('cte-darkvision').value) : 0,
              },
            });
            close();
          });
        } else if (view === 'itemEdit' && editIt) {
          bindImageUploadInput('ie-url-upload', 'ie-url', 'item', showToast);
          var ieOpacEl = document.getElementById('ie-opacity');
          var ieOpacValEl = document.getElementById('ie-opacity-val');
          if (ieOpacEl && ieOpacValEl) {
            ieOpacEl.addEventListener('input', function () {
              var v = M.normalizeOpacity ? M.normalizeOpacity(ieOpacEl.value) : 1;
              ieOpacValEl.textContent = v.toFixed(2);
            });
          }
          ctxRoot.querySelectorAll('.js-ie-nudge').forEach(function (nb) {
            nb.addEventListener('click', function () {
              var cur = getEditingItem();
              if (!cur) return;
              var dx = Number(nb.getAttribute('data-dx')) || 0;
              var dy = Number(nb.getAttribute('data-dy')) || 0;
              var iw = Math.max(1, Math.min(12, Math.round(Number(document.getElementById('ie-w').value) || cur.widthCells || 1)));
              var ih = Math.max(1, Math.min(12, Math.round(Number(document.getElementById('ie-h').value) || cur.heightCells || 1)));
              var nx = isDm ? Math.max(-50, Math.min(state.room.gridCols + 50, cur.gridX + dx)) : Math.max(0, Math.min(Math.max(0, state.room.gridCols - iw), cur.gridX + dx));
              var ny = isDm ? Math.max(-50, Math.min(state.room.gridRows + 50, cur.gridY + dy)) : Math.max(0, Math.min(Math.max(0, state.room.gridRows - ih), cur.gridY + dy));
              document.getElementById('ie-coord').value = M.gridToChessCoord(nx, ny, state.room.gridRows, ih);
              ctx.item = Object.assign({}, cur, { gridX: nx, gridY: ny, widthCells: iw, heightCells: ih });
              sendMsg({ type: 'item:update', itemId: cur.id, patch: { gridX: nx, gridY: ny, widthCells: iw, heightCells: ih } });
            });
          });
          document.getElementById('ie-del').addEventListener('click', function () {
            sendMsg({ type: 'item:delete', itemId: editIt.id });
            close();
          });
          document.getElementById('ctx-item-edit-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var iw = Math.max(1, Math.min(12, Math.round(Number(document.getElementById('ie-w').value) || 1)));
            var ih = Math.max(1, Math.min(12, Math.round(Number(document.getElementById('ie-h').value) || 1)));
            var ipos = M.chessCoordToGrid(document.getElementById('ie-coord').value, state.room.gridCols, state.room.gridRows, { widthCells: iw, heightCells: ih, allowOffMap: isDm, allowFloat: isDm });
            sendMsg({
              type: 'item:update',
              itemId: editIt.id,
              patch: {
                name: document.getElementById('ie-name').value.trim(),
                layer: document.getElementById('ie-layer').value === 'sky' ? 'sky' : 'floor',
                imageUrl: document.getElementById('ie-url').value.trim(),
                gridX: ipos.gridX,
                gridY: ipos.gridY,
                widthCells: iw,
                heightCells: ih,
                rotation: M.normalizeRotation ? M.normalizeRotation(document.getElementById('ie-rot').value) : 0,
                opacity: M.normalizeOpacity ? M.normalizeOpacity(document.getElementById('ie-opacity').value) : 1,
                active: document.getElementById('ie-active').value !== '0',
                notes: document.getElementById('ie-notes').value.trim(),
              },
            });
            close();
          });
        } else if (view === 'itemImport') {
          bindImageUploadInput('cii-url-upload', 'cii-url', 'item', showToast);
          var ciiOpacEl = document.getElementById('cii-opacity');
          var ciiOpacValEl = document.getElementById('cii-opacity-val');
          if (ciiOpacEl && ciiOpacValEl) {
            ciiOpacEl.addEventListener('input', function () {
              var v = M.normalizeOpacity ? M.normalizeOpacity(ciiOpacEl.value) : 1;
              ciiOpacValEl.textContent = v.toFixed(2);
            });
          }
          document.getElementById('ctx-item-import-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var iw = Math.max(1, Math.min(12, Math.round(Number(document.getElementById('cii-w').value) || 1)));
            var ih = Math.max(1, Math.min(12, Math.round(Number(document.getElementById('cii-h').value) || 1)));
            sendMsg({
              type: 'item:create',
              item: {
                name: document.getElementById('cii-name').value.trim() || 'Map Item',
                layer: document.getElementById('cii-layer').value === 'sky' ? 'sky' : 'floor',
                imageUrl: document.getElementById('cii-url').value.trim(),
                gridX: isDm ? ctx.gridX : Math.min(ctx.gridX, Math.max(0, state.room.gridCols - iw)),
                gridY: isDm ? ctx.gridY : Math.min(ctx.gridY, Math.max(0, state.room.gridRows - ih)),
                widthCells: iw,
                heightCells: ih,
                rotation: M.normalizeRotation ? M.normalizeRotation(document.getElementById('cii-rot').value) : 0,
                opacity: M.normalizeOpacity ? M.normalizeOpacity(document.getElementById('cii-opacity').value) : 1,
                active: document.getElementById('cii-active').value !== '0',
                notes: document.getElementById('cii-notes').value.trim(),
              },
            });
            close();
          });
        } else if (view === 'import') {
          bindImageUploadInput('ci-url-upload', 'ci-url', 'token', showToast);
          ctxRoot.querySelectorAll('.js-ctx-preset').forEach(function (b) {
            b.addEventListener('click', function () {
              var p = C.TOKEN_PRESETS[Number(b.getAttribute('data-idx'))];
              document.getElementById('ci-url').value = p.url;
              document.getElementById('ci-color').value = p.defaultColor;
              document.getElementById('ci-name').value = p.label;
            });
          });
          document.getElementById('ctx-import-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var sz = Number(document.getElementById('ci-size').value) || 1;
            sendMsg({
              type: 'token:create',
              token: {
                name: document.getElementById('ci-name').value.trim() || 'New Token',
                tokenType: document.getElementById('ci-type').value === 'enemy' ? 'enemy' : 'player',
                imageUrl: document.getElementById('ci-url').value.trim(),
                gridX: isDm ? ctx.gridX : Math.min(ctx.gridX, Math.max(0, state.room.gridCols - sz)),
                gridY: isDm ? ctx.gridY : Math.min(ctx.gridY, Math.max(0, state.room.gridRows - sz)),
                sizeCells: sz,
                ownerPlayerId: document.getElementById('ci-owner').value || null,
                ringColor: document.getElementById('ci-color').value,
                conditions: [],
                initiativeMod: M.normalizeInitiativeMod ? M.normalizeInitiativeMod(document.getElementById('ci-init').value) : 1,
                darkVision: M.normalizeDarkVision ? M.normalizeDarkVision(document.getElementById('ci-darkvision').value) : 0,
                notes: '',
              },
            });
            close();
          });
        } else if (view === 'conditions' && ctx.token) {
          var ccWrap = document.getElementById('ctx-cond-wrap');
          bindCondPicker(ccWrap, function (next) {
            ctx.token = Object.assign({}, ctx.token, { conditions: next });
            sendMsg({ type: 'token:setConditions', tokenId: ctx.token.id, conditions: next });
            var clr = document.getElementById('ctx-cond-clear');
            if (clr) clr.disabled = next.length === 0;
          });
          document.getElementById('ctx-cond-clear').addEventListener('click', function () {
            ctx.token = Object.assign({}, ctx.token, { conditions: [] });
            sendMsg({ type: 'token:setConditions', tokenId: ctx.token.id, conditions: [] });
            draw();
          });
          document.getElementById('ctx-cond-done').addEventListener('click', close);
        } else if (view === 'assign') {
          var selTok = document.getElementById('ca-tok');
          if (selTok) selTok.addEventListener('change', function (e) { assignTokenId = e.target.value; draw(); });
          ctxRoot.querySelectorAll('.js-assign').forEach(function (b) {
            b.addEventListener('click', function () {
              sendMsg({ type: 'token:update', tokenId: assignTokenId, patch: { ownerPlayerId: b.getAttribute('data-owner') || null } });
              close();
            });
          });
        }
      }

      draw();
    }

    var dropQueue = [];
    var dropModalOpen = false;

    function stripFileExtension(filename) {
      return String(filename || 'Imported').replace(/\.[^./\\]+$/, '').trim() || 'Imported';
    }

    function nameFromImageUrl(rawUrl) {
      var str = String(rawUrl || '').trim();
      if (!str || /^data:image\//i.test(str)) return 'Imported Image';
      try {
        var parsed = new URL(str);
        var parts = (parsed.pathname || '').split('/').filter(Boolean);
        var last = parts.length ? parts[parts.length - 1] : '';
        if (last) {
          try { last = decodeURIComponent(last); } catch (e) {}
          var cleaned = stripFileExtension(last).replace(/[_-]+/g, ' ').trim();
          if (cleaned) return cleaned;
        }
      } catch (e) {}
      return 'Imported Image';
    }

    function readRemoteImageMeta(url) {
      return new Promise(function (resolve) {
        var settled = false;
        function finish(w, h) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve({ width: w || 0, height: h || 0, dataUrl: url });
        }
        var timer = setTimeout(function () { finish(0, 0); }, 3500);
        try {
          var img = new Image();
          img.referrerPolicy = 'no-referrer';
          img.onload = function () { finish(img.naturalWidth || img.width || 0, img.naturalHeight || img.height || 0); };
          img.onerror = function () { finish(0, 0); };
          img.src = url;
        } catch (e) {
          finish(0, 0);
        }
      });
    }

    var VALID_IMPORT_TYPES = ['map', 'floor', 'sky', 'player', 'enemy', 'share'];
    var lastImportAsMemory = null;

    function getStoredImportAsType() {
      try {
        var t = localStorage.getItem('vtt_last_import_as');
        if (t === 'monster') t = 'enemy';
        if (VALID_IMPORT_TYPES.indexOf(t) !== -1) return t;
      } catch (e) {}
      return VALID_IMPORT_TYPES.indexOf(lastImportAsMemory) !== -1 ? lastImportAsMemory : null;
    }

    function setStoredImportAsType(type) {
      if (VALID_IMPORT_TYPES.indexOf(type) === -1) return;
      lastImportAsMemory = type;
      try {
        localStorage.setItem('vtt_last_import_as', type);
      } catch (e) {}
    }

    function enqueueDroppedImages(info) {
      if (!isDm || !info || !info.files || !info.files.length) return;
      for (var i = 0; i < info.files.length; i++) {
        dropQueue.push({
          kind: 'file',
          file: info.files[i],
          gridX: info.gridX,
          gridY: info.gridY,
          clientX: info.clientX,
          clientY: info.clientY,
        });
      }
      if (!dropModalOpen) processNextDropImage();
    }

    function enqueueDroppedImageUrls(info) {
      if (!isDm || !info || !info.urls || !info.urls.length) return;
      for (var i = 0; i < info.urls.length; i++) {
        if (!C.isValidImageUrl(info.urls[i])) continue;
        dropQueue.push({
          kind: 'url',
          url: info.urls[i],
          gridX: info.gridX,
          gridY: info.gridY,
          clientX: info.clientX,
          clientY: info.clientY,
        });
      }
      if (!dropModalOpen && dropQueue.length) processNextDropImage();
    }

    async function processNextDropImage() {
      if (!dropQueue.length) { dropModalOpen = false; return; }
      dropModalOpen = true;
      var entry = dropQueue.shift();
      var isUrlEntry = entry.kind === 'url';
      var meta;
      try {
        meta = isUrlEntry ? await readRemoteImageMeta(entry.url) : await C.readImageMeta(entry.file);
      } catch (err) {
        showToast((err && err.message) || 'Could not read dropped image.', true);
        processNextDropImage();
        return;
      }

      var ctxRoot = document.getElementById('ctx-root');
      var dpi = state.room.cellSize || 70;
      var baseName = isUrlEntry ? nameFromImageUrl(entry.url) : stripFileExtension(entry.file.name);
      var coord = M.gridToChessCoord(entry.gridX, entry.gridY, state.room.gridRows, 1);
      var natW = meta.width || 0;
      var natH = meta.height || 0;
      var estCols = natW ? Math.max(4, Math.min(52, Math.round(natW / dpi))) : state.room.gridCols;
      var estRows = natH ? Math.max(4, Math.min(40, Math.round(natH / dpi))) : state.room.gridRows;
      var estItemW = natW ? Math.max(1, Math.min(12, Math.round(natW / dpi))) : 2;
      var estItemH = natH ? Math.max(1, Math.min(12, Math.round(natH / dpi))) : 2;
      var storedType = getStoredImportAsType();
      var selectedType = storedType || ((natW && natH && Math.min(natW, natH) >= dpi * 8) ? 'map' : 'player');
      var draftName = baseName;
      var tokSize = 1;
      var itemW = estItemW;
      var itemH = estItemH;
      var itemRotation = 0;
      var itemOpacity = 1;
      var itemActive = true;
      var mapCols = estCols;
      var mapRows = estRows;
      var ownerId = '';
      var tokInitMod = 1;
      var tokDarkVision = 0;
      var itemNotes = '';
      var tokColor = '#f59e0b';
      var postToChatOnShare = true;
      var modalPos = null;
      var activeDrag = null;

      function getStageBounds() {
        var stageEl = document.getElementById('board-stage');
        if (stageEl) {
          var r = stageEl.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
          }
        }
        return { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight, width: window.innerWidth, height: window.innerHeight };
      }

      function clampToStage(left, top, elW, elH) {
        var b = getStageBounds();
        var pad = 8;
        var minL = b.left + pad;
        var maxL = Math.max(minL, b.right - elW - pad);
        var minT = b.top + pad;
        var maxT = Math.max(minT, b.bottom - elH - pad);
        return {
          left: Math.max(minL, Math.min(left, maxL)),
          top: Math.max(minT, Math.min(top, maxT)),
        };
      }

      function stopTitleDrag() {
        if (!activeDrag) return;
        window.removeEventListener('pointermove', onDragMove);
        window.removeEventListener('pointerup', stopTitleDrag);
        window.removeEventListener('pointercancel', stopTitleDrag);
        activeDrag = null;
      }

      function onDragMove(ev) {
        if (!activeDrag) return;
        var menuEl = document.getElementById('di-menu');
        if (!menuEl) return;
        var clamped = clampToStage(
          ev.clientX - activeDrag.offX,
          ev.clientY - activeDrag.offY,
          menuEl.offsetWidth || activeDrag.w,
          menuEl.offsetHeight || activeDrag.h
        );
        modalPos = clamped;
        menuEl.style.left = clamped.left + 'px';
        menuEl.style.top = clamped.top + 'px';
      }

      function closeModal(keepQueue) {
        if (activeCtxPopup === dropPopupHandle) activeCtxPopup = null;
        stopTitleDrag();
        ctxRoot.innerHTML = '';
        if (keepQueue) {
          processNextDropImage();
        } else {
          dropQueue = [];
          dropModalOpen = false;
        }
      }
      var dropPopupHandle = {
        close: function () { closeModal(false); },
        cleanup: function () {
          stopTitleDrag();
          dropQueue = [];
          dropModalOpen = false;
        },
      };
      setActiveCtxPopup(dropPopupHandle);

      function computeTargetDims() {
        var sqW = selectedType === 'map' ? mapCols : (selectedType === 'floor' || selectedType === 'sky' ? itemW : tokSize);
        var sqH = selectedType === 'map' ? mapRows : (selectedType === 'floor' || selectedType === 'sky' ? itemH : tokSize);
        var rawW = sqW * dpi;
        var rawH = sqH * dpi;
        var cap = Math.min(1, 2048 / Math.max(rawW, rawH));
        return { sqW: sqW, sqH: sqH, pxW: Math.max(1, Math.round(rawW * cap)), pxH: Math.max(1, Math.round(rawH * cap)), rawW: rawW, rawH: rawH };
      }

      function updateResReadout() {
        var el = document.getElementById('di-res-readout');
        if (!el) return;
        if (selectedType === 'share') {
          el.textContent = (natW && natH ? ('Full resolution ' + natW + '×' + natH + ' px') : 'Original resolution') +
            (isUrlEntry ? ' (external URL)' : '') + ' · Synced lightbox until you press ×';
          return;
        }
        var d = computeTargetDims();
        if (isUrlEntry) {
          el.textContent = d.sqW + '×' + d.sqH + ' sq @ ' + dpi + ' DPI (linked via external URL)';
          return;
        }
        var note = (d.rawW !== d.pxW || d.rawH !== d.pxH) ? ' (capped to ' + d.pxW + '×' + d.pxH + ' px)' : '';
        el.textContent = d.sqW + '×' + d.sqH + ' sq → ' + d.rawW + '×' + d.rawH + ' px @ ' + dpi + ' DPI' + note;
      }

      function renderModal() {
        var stage = getStageBounds();
        var menuW = Math.min(390, Math.max(260, stage.width - 16));
        var estH = 380;
        var desiredLeft = modalPos ? modalPos.left : (entry.clientX ? (entry.clientX - menuW / 2) : (stage.left + (stage.width - menuW) / 2));
        var desiredTop = modalPos ? modalPos.top : (entry.clientY ? entry.clientY : (stage.top + Math.max(16, (stage.height - estH) / 2)));
        var pos = clampToStage(desiredLeft, desiredTop, menuW, estH);
        var maxH = Math.max(220, Math.floor(stage.height - 16));
        var isToken = selectedType === 'player' || selectedType === 'enemy';
        var isItem = selectedType === 'floor' || selectedType === 'sky';
        var isMap = selectedType === 'map';
        var isShare = selectedType === 'share';

        var sizeFields = '';
        if (isShare) {
          sizeFields =
            '<label class="row" style="gap:8px;align-items:center;font-size:12px;color:var(--color-font);cursor:pointer;padding:2px 0">' +
            '  <input id="di-share-chat" type="checkbox"' + (postToChatOnShare ? ' checked' : '') + ' style="accent-color:var(--color-accent)">' +
            '  <span>Also post link in chat</span>' +
            '</label>';
        } else if (isMap) {
          sizeFields =
            '<div class="grid-2">' +
            '  <div><label class="field-label muted">Width (Columns, 4–52)</label><input id="di-map-w" class="input sm mono" type="number" min="4" max="52" value="' + mapCols + '"></div>' +
            '  <div><label class="field-label muted">Height (Rows, 4–40)</label><input id="di-map-h" class="input sm mono" type="number" min="4" max="40" value="' + mapRows + '"></div>' +
            '</div>';
        } else if (isItem) {
          sizeFields =
            '<div class="grid-3">' +
            '  <div><label class="field-label muted">Width (1–12)</label><input id="di-item-w" class="input sm mono" type="number" min="1" max="12" value="' + itemW + '"></div>' +
            '  <div><label class="field-label muted">Height (1–12)</label><input id="di-item-h" class="input sm mono" type="number" min="1" max="12" value="' + itemH + '"></div>' +
            '  <div><label class="field-label muted">Rotation (°)</label><input id="di-item-rot" class="input sm mono" type="number" min="0" max="360" step="any" value="' + itemRotation + '"></div>' +
            '</div>' +
            '<div class="grid-2">' +
            '  <div><label class="field-label muted" for="di-item-opacity">Opacity (<span id="di-item-opacity-val" class="font-mono">' + itemOpacity.toFixed(2) + '</span>)</label><input id="di-item-opacity" type="range" min="0" max="1" step="0.05" value="' + itemOpacity + '" style="width:100%;margin-top:6px" title="0 = invisible, 1 = fully visible"></div>' +
            '  <div><label class="field-label muted" for="di-item-active">Status</label><select id="di-item-active" class="select sm"><option value="1"' + (itemActive ? ' selected' : '') + '>Active (On)</option><option value="0"' + (!itemActive ? ' selected' : '') + '>Inactive (Off)</option></select></div>' +
            '</div>' +
            '<div><label class="field-label muted">Notes (optional)</label><input id="di-notes" class="input sm" value="' + C.escapeHtml(itemNotes) + '" placeholder="Optional description"></div>';
        } else {
          var diDvUnit = (M.normalizeUnitType ? M.normalizeUnitType(state.room && state.room.unitType) : String((state.room && state.room.unitType) || '').trim());
          var diDvLbl = diDvUnit ? (' (' + diDvUnit + ')') : ' (units)';
          sizeFields =
            '<div class="grid-3">' +
            '  <div><label class="field-label muted">Size</label><select id="di-tok-size" class="select sm mono">' +
                 [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (tokSize === n ? ' selected' : '') + '>' + n + '×' + n + '</option>'; }).join('') +
            '  </select></div>' +
            '  <div><label class="field-label muted">Init Mod</label><input id="di-tok-init" class="input sm mono" type="number" min="1" max="99" step="1" value="' + tokInitMod + '" title="Initiative Modifier (positive integer)"></div>' +
            '  <div><label class="field-label muted">Ring Color</label><input id="di-color" type="color" value="' + C.escapeHtml(tokColor) + '" style="width:100%;height:34px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-input);cursor:pointer"></div>' +
            '</div>' +
            '<div class="grid-2">' +
            '  <div><label class="field-label muted">Dark Vision' + C.escapeHtml(diDvLbl) + '</label><input id="di-tok-darkvision" class="input sm mono" type="number" min="0" max="10000" step="any" value="' + tokDarkVision + '" title="Dark Vision range in map units (0 = none)"></div>' +
            '  <div><label class="field-label muted">Assign Control</label><select id="di-owner" class="select sm"><option value="">DM Controlled</option>' +
                 state.players.map(function (p) { return '<option value="' + C.escapeHtml(p.id) + '"' + (ownerId === p.id ? ' selected' : '') + '>' + C.escapeHtml(p.name) + '</option>'; }).join('') +
            '  </select></div>' +
            '</div>';
        }

        var remaining = dropQueue.length;
        ctxRoot.innerHTML =
          '<div id="di-bg" class="ctx-backdrop">' +
          '  <div id="di-menu" class="ctx-menu" style="left:' + pos.left + 'px;top:' + pos.top + 'px;width:' + menuW + 'px;max-height:' + maxH + 'px">' +
          '    <div id="di-drag-head" class="ctx-head ctx-head-draggable" title="Drag to move">' +
          '      <div>' +
          '        <div style="font-size:12px;font-weight:700;color:var(--color-accent)">Import Dropped Image' + (remaining ? ' (+' + remaining + ' queued)' : '') + '</div>' +
          '        <div class="muted-note font-mono">Cell ' + coord + ' · ' + (natW && natH ? 'Source ' + natW + '×' + natH + ' px' : (isUrlEntry ? 'External URL' : 'Source image')) + '</div>' +
          '      </div>' +
          '      <button id="di-close" type="button" class="btn ghost icon" style="padding:4px">' + SVG.x + '</button>' +
          '    </div>' +
          '    <div class="ctx-body">' +
          '      <form id="di-form" class="stack-sm">' +
          '        <div class="row" style="gap:10px;align-items:center">' +
          '          <img src="' + C.escapeHtml(meta.dataUrl) + '"' + (isUrlEntry ? ' referrerpolicy="no-referrer"' : '') + ' alt="" style="width:52px;height:52px;object-fit:cover;border-radius:8px;border:1px solid var(--color-border);flex-shrink:0;background:var(--color-bg)">' +
          '          <div class="flex-1" style="min-width:0">' +
          '            <label class="field-label muted">Name (' + (isUrlEntry ? 'from URL' : 'from filename') + ')</label>' +
          '            <input id="di-name" class="input sm" required maxlength="' + (isMap ? 60 : 48) + '" value="' + C.escapeHtml(draftName) + '">' +
          '          </div>' +
          '        </div>' +
          '        <div>' +
          '          <label class="field-label muted">Import As</label>' +
          '          <select id="di-type" class="select sm">' +
          '            <option value="map"' + (selectedType === 'map' ? ' selected' : '') + '>Map (Background)</option>' +
          '            <option value="floor"' + (selectedType === 'floor' ? ' selected' : '') + '>Floor Item (behind tokens)</option>' +
          '            <option value="sky"' + (selectedType === 'sky' ? ' selected' : '') + '>Sky Item (over tokens)</option>' +
          '            <option value="player"' + (selectedType === 'player' ? ' selected' : '') + '>Player Token</option>' +
          '            <option value="enemy"' + (selectedType === 'enemy' ? ' selected' : '') + '>Enemy Token</option>' +
          '            <option value="share"' + (selectedType === 'share' ? ' selected' : '') + '>Share with Players (Lightbox)</option>' +
          '          </select>' +
          '        </div>' +
                   sizeFields +
          '        <div id="di-res-readout" class="surface-box font-mono muted-note" style="padding:8px 10px;font-size:11px"></div>' +
          '        <div class="row-between" style="gap:8px;padding-top:4px">' +
          '          <button id="di-cancel" type="button" class="btn sm surface">' + (remaining ? 'Skip' : 'Cancel') + '</button>' +
          '          <button id="di-submit" type="submit" class="btn sm primary">' + (isShare ? 'Share Image' : ('Import ' + (isMap ? 'Map' : (isItem ? 'Item' : 'Token')))) + '</button>' +
          '        </div>' +
          '      </form>' +
          '    </div>' +
          '  </div>' +
          '</div>';

        updateResReadout();

        var menuEl = document.getElementById('di-menu');
        if (menuEl) {
          var settled = clampToStage(pos.left, pos.top, menuEl.offsetWidth || menuW, menuEl.offsetHeight || estH);
          modalPos = settled;
          menuEl.style.left = settled.left + 'px';
          menuEl.style.top = settled.top + 'px';
        }
        var dragHead = document.getElementById('di-drag-head');
        if (dragHead && menuEl) {
          dragHead.addEventListener('pointerdown', function (ev) {
            if (ev.button !== 0 && ev.pointerType === 'mouse') return;
            if (ev.target && ev.target.closest && ev.target.closest('#di-close')) return;
            var mr = menuEl.getBoundingClientRect();
            activeDrag = {
              offX: ev.clientX - mr.left,
              offY: ev.clientY - mr.top,
              w: mr.width,
              h: mr.height,
            };
            window.addEventListener('pointermove', onDragMove);
            window.addEventListener('pointerup', stopTitleDrag);
            window.addEventListener('pointercancel', stopTitleDrag);
            ev.preventDefault();
          });
        }

        document.getElementById('di-bg').addEventListener('click', function (ev) { if (ev.target.id === 'di-bg') closeModal(false); });
        document.getElementById('di-close').addEventListener('click', function () { closeModal(false); });
        document.getElementById('di-cancel').addEventListener('click', function () { closeModal(remaining > 0); });
        document.getElementById('di-name').addEventListener('input', function (ev) { draftName = ev.target.value; });
        document.getElementById('di-type').addEventListener('change', function (ev) {
          selectedType = ev.target.value;
          setStoredImportAsType(selectedType);
          renderModal();
        });

        if (isShare) {
          document.getElementById('di-share-chat').addEventListener('change', function (ev) {
            postToChatOnShare = Boolean(ev.target.checked);
          });
        } else if (isMap) {
          document.getElementById('di-map-w').addEventListener('input', function (ev) {
            mapCols = Math.max(4, Math.min(52, Math.round(Number(ev.target.value) || 4)));
            updateResReadout();
          });
          document.getElementById('di-map-h').addEventListener('input', function (ev) {
            mapRows = Math.max(4, Math.min(40, Math.round(Number(ev.target.value) || 4)));
            updateResReadout();
          });
        } else if (isItem) {
          document.getElementById('di-item-w').addEventListener('input', function (ev) {
            itemW = Math.max(1, Math.min(12, Math.round(Number(ev.target.value) || 1)));
            updateResReadout();
          });
          document.getElementById('di-item-h').addEventListener('input', function (ev) {
            itemH = Math.max(1, Math.min(12, Math.round(Number(ev.target.value) || 1)));
            updateResReadout();
          });
          document.getElementById('di-item-rot').addEventListener('input', function (ev) {
            itemRotation = M.normalizeRotation ? M.normalizeRotation(ev.target.value) : 0;
          });
          document.getElementById('di-item-opacity').addEventListener('input', function (ev) {
            itemOpacity = M.normalizeOpacity ? M.normalizeOpacity(ev.target.value) : 1;
            var diOpacValEl = document.getElementById('di-item-opacity-val');
            if (diOpacValEl) diOpacValEl.textContent = itemOpacity.toFixed(2);
          });
          document.getElementById('di-item-active').addEventListener('change', function (ev) {
            itemActive = ev.target.value !== '0';
          });
          document.getElementById('di-notes').addEventListener('input', function (ev) { itemNotes = ev.target.value; });
        } else {
          document.getElementById('di-tok-size').addEventListener('change', function (ev) {
            tokSize = Math.max(1, Math.min(4, Number(ev.target.value) || 1));
            updateResReadout();
          });
          document.getElementById('di-tok-init').addEventListener('input', function (ev) {
            tokInitMod = M.normalizeInitiativeMod ? M.normalizeInitiativeMod(ev.target.value) : 1;
          });
          document.getElementById('di-tok-darkvision').addEventListener('input', function (ev) {
            tokDarkVision = M.normalizeDarkVision ? M.normalizeDarkVision(ev.target.value) : 0;
          });
          document.getElementById('di-owner').addEventListener('change', function (ev) { ownerId = ev.target.value; });
          document.getElementById('di-color').addEventListener('input', function (ev) { tokColor = ev.target.value; });
        }

        document.getElementById('di-form').addEventListener('submit', async function (ev) {
          ev.preventDefault();
          setStoredImportAsType(selectedType);
          var subBtn = document.getElementById('di-submit');
          subBtn.disabled = true;
          subBtn.textContent = isShare ? 'Sharing...' : 'Importing...';
          var finalName = (document.getElementById('di-name').value || '').trim() || baseName;
          var dims = computeTargetDims();
          var kind = isMap ? 'bg' : (isItem ? 'item' : 'token');
          try {
            if (isShare) {
              if (!isUrlEntry && entry.file && entry.file.size > 15 * 1024 * 1024) {
                throw new Error('Image exceeds the 15 MB limit for P2P sharing.');
              }
              var shareUrl = isUrlEntry ? entry.url : await readImageFileForLightbox(entry.file);
              forceOpenLightboxForAll({
                title: finalName.slice(0, 120),
                mediaType: 'image',
                url: shareUrl,
              }, postToChatOnShare);
              showToast('Sharing "' + finalName + '" with all players.');
            } else {
              var finalUrl = isUrlEntry ? entry.url : await C.scaleImageFileToPixels(entry.file, dims.pxW, dims.pxH, kind);
              if (isMap) {
                sendMsg({
                  type: 'board:update',
                  patch: {
                    name: finalName.slice(0, 60),
                    bgImageUrl: finalUrl,
                    gridCols: mapCols,
                    gridRows: mapRows,
                  },
                });
                showToast('Imported map "' + finalName + '"' + (isUrlEntry ? ' (external URL)' : ' (' + dims.pxW + '×' + dims.pxH + ' px)'));
              } else if (isItem) {
                var gxI = Math.min(entry.gridX, Math.max(0, state.room.gridCols - itemW));
                var gyI = Math.min(entry.gridY, Math.max(0, state.room.gridRows - itemH));
                sendMsg({
                  type: 'item:create',
                  item: {
                    name: finalName.slice(0, 48),
                    layer: selectedType === 'sky' ? 'sky' : 'floor',
                    imageUrl: finalUrl,
                    gridX: gxI,
                    gridY: gyI,
                    widthCells: itemW,
                    heightCells: itemH,
                    rotation: M.normalizeRotation ? M.normalizeRotation(itemRotation) : 0,
                    opacity: M.normalizeOpacity ? M.normalizeOpacity(itemOpacity) : 1,
                    active: itemActive,
                    notes: itemNotes.trim().slice(0, 200),
                  },
                });
                if (!muted) S.playTokenMove();
                showToast('Placed ' + (selectedType === 'sky' ? 'sky' : 'floor') + ' item "' + finalName + '"');
              } else {
                var gxT = Math.min(entry.gridX, Math.max(0, state.room.gridCols - tokSize));
                var gyT = Math.min(entry.gridY, Math.max(0, state.room.gridRows - tokSize));
                sendMsg({
                  type: 'token:create',
                  token: {
                    name: finalName.slice(0, 48),
                    tokenType: selectedType === 'enemy' ? 'enemy' : 'player',
                    imageUrl: finalUrl,
                    gridX: gxT,
                    gridY: gyT,
                    sizeCells: tokSize,
                    ownerPlayerId: ownerId || null,
                    ringColor: tokColor,
                    conditions: [],
                    initiativeMod: M.normalizeInitiativeMod ? M.normalizeInitiativeMod(tokInitMod) : 1,
                    darkVision: M.normalizeDarkVision ? M.normalizeDarkVision(tokDarkVision) : 0,
                    notes: '',
                  },
                });
                if (!muted) S.playTokenMove();
                showToast('Placed ' + (selectedType === 'enemy' ? 'enemy' : 'player') + ' token "' + finalName + '"');
              }
            }
            closeModal(true);
          } catch (err) {
            showToast((err && err.message) || 'Could not import image.', true);
            subBtn.disabled = false;
            subBtn.textContent = isShare ? 'Share Image' : ('Import ' + (isMap ? 'Map' : (isItem ? 'Item' : 'Token')));
          }
        });
      }

      renderModal();
    }

    // Wire header, tool, dice, chat events
    document.getElementById('hdr-copy-code').addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(auth.roomId).catch(function () {});
      document.getElementById('hdr-copy-icon').innerHTML = SVG.check;
      setTimeout(function () {
        var el = document.getElementById('hdr-copy-icon');
        if (el) el.innerHTML = SVG.copy;
      }, 1600);
    });
    document.getElementById('btn-next-turn').addEventListener('click', function () { sendMsg({ type: 'turn:next' }); });
    document.getElementById('mob-next').addEventListener('click', function () { sendMsg({ type: 'turn:next' }); });
    var prevBtn = document.getElementById('btn-prev-turn');
    if (prevBtn) prevBtn.addEventListener('click', function () { sendMsg({ type: 'turn:prev' }); });
    if (isDm) {
      var centerActiveToken = function () {
        var active = getActiveToken();
        if (!active) return;
        board.centerOnToken(active, getOpenTrayRects());
      };
      var hdrTurnBtn = document.getElementById('hdr-turn-name');
      if (hdrTurnBtn) hdrTurnBtn.addEventListener('click', centerActiveToken);
      var mobTurnBtn = document.getElementById('mob-turn');
      if (mobTurnBtn) mobTurnBtn.addEventListener('click', centerActiveToken);

      var wireRoundInput = function (el) {
        if (!el) return;
        var commitRound = function () {
          var raw = Math.round(Number(el.value));
          if (!Number.isFinite(raw) || raw < 1) {
            el.value = String(state.room.roundNumber);
            showToast(getRoundWord() + ' number must be 1 or greater.', true);
            return;
          }
          var clamped = Math.min(9999, raw);
          el.value = String(clamped);
          if (clamped !== state.room.roundNumber) {
            sendMsg({ type: 'turn:setRound', roundNumber: clamped });
          }
        };
        el.addEventListener('change', commitRound);
        el.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            commitRound();
            el.blur();
          } else if (e.key === 'Escape') {
            el.value = String(state.room.roundNumber);
            el.blur();
          }
        });
      };
      wireRoundInput(document.getElementById('hdr-round-input'));
      wireRoundInput(document.getElementById('mob-round-input'));

      window.addEventListener('paste', function (e) {
        var activeEl = document.activeElement;
        var tag = activeEl ? (activeEl.tagName || '').toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (activeEl && activeEl.isContentEditable)) return;
        var cd = e.clipboardData;
        if (!cd) return;

        var files = cd.files ? Array.prototype.slice.call(cd.files) : [];
        var imgFiles = files.filter(function (f) {
          return C.isSupportedImageFile ? C.isSupportedImageFile(f) : /^image\//i.test(String(f.type || ''));
        });
        if (imgFiles.length) {
          e.preventDefault();
          var centerGX = Math.max(0, Math.floor((state.room.gridCols || 20) / 2));
          var centerGY = Math.max(0, Math.floor((state.room.gridRows || 20) / 2));
          enqueueDroppedImages({
            files: imgFiles,
            gridX: centerGX,
            gridY: centerGY,
            clientX: Math.round(window.innerWidth / 2),
            clientY: Math.round(window.innerHeight / 2),
          });
          return;
        }

        var text = (cd.getData('text/plain') || '').trim();
        if (text && C.isValidImageUrl(text)) {
          e.preventDefault();
          var centerGX2 = Math.max(0, Math.floor((state.room.gridCols || 20) / 2));
          var centerGY2 = Math.max(0, Math.floor((state.room.gridRows || 20) / 2));
          enqueueDroppedImageUrls({
            urls: [text],
            gridX: centerGX2,
            gridY: centerGY2,
            clientX: Math.round(window.innerWidth / 2),
            clientY: Math.round(window.innerHeight / 2),
          });
        }
      });
    }
    var tabToolsBtn = document.getElementById('dm-tab-tools');
    if (tabToolsBtn) {
      tabToolsBtn.addEventListener('click', function () {
        setDmPanelOpen(!dmPanelOpen);
      });
      tabToolsBtn.addEventListener('pointerenter', function () {
        if (isFullscreen && !dmPanelOpen) setDmPanelOpen(true);
      });
    }
    var tabInitBtn = document.getElementById('dm-tab-init');
    if (tabInitBtn) {
      tabInitBtn.addEventListener('click', function () {
        setOrderDrawerOpen(!orderDrawerOpen, !orderDrawerOpen && !orderRows.length);
      });
      tabInitBtn.addEventListener('pointerenter', function () {
        if (isFullscreen && !orderDrawerOpen) setOrderDrawerOpen(true, false);
      });
    }
    var tabAmbBtn = document.getElementById('dm-tab-ambience');
    if (tabAmbBtn) {
      tabAmbBtn.addEventListener('click', function () {
        setAmbienceDrawerOpen(!ambienceDrawerOpen);
      });
      tabAmbBtn.addEventListener('pointerenter', function () {
        if (isFullscreen && !ambienceDrawerOpen) setAmbienceDrawerOpen(true);
      });
    }
    var lockBtn = document.getElementById('btn-turn-lock');
    if (lockBtn) {
      lockBtn.addEventListener('click', function () {
        orderTurnHighlightActive = false;
        if (orderDrawerOpen) {
          setOrderDrawerOpen(false, false);
        } else {
          syncOrderButtons();
        }
        sendMsg({ type: 'turn:stop' });
      });
    }

    var rightTabChatBtn = document.getElementById('right-tab-chat');
    if (rightTabChatBtn) {
      rightTabChatBtn.addEventListener('click', function () {
        if (sidebarOpen) {
          sidebarOpen = false;
        } else {
          sidebarOpen = true;
          if (handoutsDrawerOpen) {
            captureHandoutDraftFromDom();
            handoutsDrawerOpen = false;
          }
        }
        syncRightDrawerRail();
      });
      rightTabChatBtn.addEventListener('pointerenter', function () {
        if (isFullscreen && !sidebarOpen) {
          sidebarOpen = true;
          if (handoutsDrawerOpen) {
            captureHandoutDraftFromDom();
            handoutsDrawerOpen = false;
          }
          syncRightDrawerRail();
        }
      });
    }
    var rightTabHandoutsBtn = document.getElementById('right-tab-handouts');
    if (rightTabHandoutsBtn) {
      rightTabHandoutsBtn.addEventListener('click', function () {
        if (handoutsDrawerOpen) captureHandoutDraftFromDom();
        setHandoutsDrawerOpen(!handoutsDrawerOpen);
      });
      rightTabHandoutsBtn.addEventListener('pointerenter', function () {
        if (isFullscreen && !handoutsDrawerOpen) {
          setHandoutsDrawerOpen(true);
        }
      });
    }
    var closeSidebarBtn = document.getElementById('btn-close-sidebar');
    if (closeSidebarBtn) {
      closeSidebarBtn.addEventListener('click', function () {
        sidebarOpen = false;
        syncRightDrawerRail();
      });
    }
    var onResizeSidebar = function () {
      syncSidebar();
      syncLeftDrawerRail();
    };
    window.addEventListener('resize', onResizeSidebar);

    function syncFullscreenUI() {
      var shell = document.querySelector('.room-shell');
      if (shell) {
        shell.classList.toggle('is-fullscreen', isFullscreen);
        if (isDm) shell.classList.add('is-dm');
      }
      var hdrBtn = document.getElementById('btn-fullscreen');
      if (hdrBtn) {
        hdrBtn.innerHTML = isFullscreen ? SVG.minimize : SVG.maximize;
        hdrBtn.title = isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen';
        hdrBtn.setAttribute('aria-label', isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen');
        hdrBtn.setAttribute('aria-pressed', isFullscreen ? 'true' : 'false');
        hdrBtn.classList.toggle('is-active', isFullscreen);
      }
      var toolBtn = document.getElementById('tool-fullscreen');
      if (toolBtn) {
        toolBtn.innerHTML = '<span class="fullscreen-toggle-icon">' + (isFullscreen ? SVG.minimize : SVG.maximize) + '</span>';
        toolBtn.title = isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen';
        toolBtn.setAttribute('aria-label', isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen');
        toolBtn.setAttribute('aria-pressed', isFullscreen ? 'true' : 'false');
        toolBtn.classList.toggle('is-active', isFullscreen);
      }
      setTimeout(function () {
        if (board && typeof board.resize === 'function') {
          board.resize();
          board.render();
        }
        syncBottomHudBounds();
        syncLeftDrawerRail();
        syncRightDrawerRail();
        if (diceOverlay3D && typeof diceOverlay3D.refreshLayout === 'function') {
          diceOverlay3D.refreshLayout();
        }
        if (!isDm && board && typeof board.reportViewportNow === 'function') {
          board.reportViewportNow(0);
        }
      }, 50);
      if (!isDm && isFullscreen) {
        var act = getActiveToken();
        if (act && state.room && state.room.turnPillVisible) {
          showPlayerTurnBalloon(act, state.room.roundNumber);
        }
      }
    }

    function setFullscreen(nextState) {
      isFullscreen = Boolean(nextState);
      syncFullscreenUI();
      if (isFullscreen) {
        try {
          if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(function () {});
          }
        } catch (e) {}
      } else {
        try {
          if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(function () {});
          }
        } catch (e) {}
      }
    }

    function toggleFullscreen() {
      setFullscreen(!isFullscreen);
    }

    document.addEventListener('fullscreenchange', function () {
      var isNativeFs = Boolean(document.fullscreenElement);
      if (isNativeFs !== isFullscreen) {
        isFullscreen = isNativeFs;
        syncFullscreenUI();
      }
    });

    var fsHdrBtn = document.getElementById('btn-fullscreen');
    if (fsHdrBtn) fsHdrBtn.addEventListener('click', toggleFullscreen);
    var fsToolBtn = document.getElementById('tool-fullscreen');
    if (fsToolBtn) fsToolBtn.addEventListener('click', toggleFullscreen);

    window.addEventListener('mousemove', function (e) {
      if (!isFullscreen) return;
      if (e.buttons !== 0) return;
      var edgeMargin = 14;
      if (e.clientX <= edgeMargin) {
        if (isDm && !dmPanelOpen && !orderDrawerOpen && !ambienceDrawerOpen) {
          if (e.clientY < 200) {
            setDmPanelOpen(true);
          } else if (e.clientY < 380) {
            setOrderDrawerOpen(true, false);
          } else {
            setAmbienceDrawerOpen(true);
          }
        }
      } else if (e.clientX >= window.innerWidth - edgeMargin) {
        if (!sidebarOpen && !handoutsDrawerOpen) {
          if (e.clientY < 220) {
            sidebarOpen = true;
            syncSidebar();
          } else {
            setHandoutsDrawerOpen(true);
          }
        }
      }
    });
    var tokenNamesBtn = document.getElementById('btn-token-names');
    if (tokenNamesBtn) {
      tokenNamesBtn.addEventListener('click', function () {
        showTokenNames = !showTokenNames;
        try { localStorage.setItem('vtt_show_token_names', showTokenNames ? '1' : '0'); } catch (e) {}
        tokenNamesBtn.setAttribute('aria-pressed', showTokenNames ? 'true' : 'false');
        tokenNamesBtn.title = showTokenNames ? 'Hide token names' : 'Show token names';
        tokenNamesBtn.innerHTML = showTokenNames ? SVG.tag : SVG.tagOff;
        board.update({ showTokenNames: showTokenNames });
      });
    }
    document.getElementById('btn-mute').addEventListener('click', function () {
      muted = !muted;
      if (!muted && S && typeof S.unlock === 'function') S.unlock();
      document.getElementById('btn-mute').innerHTML = muted ? SVG.mute : SVG.vol;
    });
    var onDocDragOverAudio = function (e) {
      if (!isDm || e.defaultPrevented) return;
      var dt = e.dataTransfer;
      if (!dt) return;
      var types = Array.from(dt.types || []);
      if (types.indexOf('Files') === -1) return;
      e.preventDefault();
      dt.dropEffect = 'copy';
    };
    var onDocDropAudio = function (e) {
      if (!isDm || e.defaultPrevented) return;
      var dt = e.dataTransfer;
      if (!dt || !dt.files || !dt.files.length) return;
      e.preventDefault();
      var droppedFiles = Array.prototype.slice.call(dt.files);
      var mapFiles = droppedFiles.filter(function (f) {
        return /\.map$/i.test(String(f.name || ''));
      });
      if (mapFiles.length) {
        handleDroppedMapFiles(droppedFiles);
        return;
      }
      var audioFiles = droppedFiles.filter(isSupportedAudioFile);
      if (audioFiles.length) {
        openDroppedAudioPlayerMenu(e.clientX, e.clientY, audioFiles[0]);
        return;
      }
      if (C.isSupportedImageFile && C.isSupportedImageFile(dt.files[0])) {
        showToast('Drop images onto the map canvas to add tokens or backgrounds.', true);
      } else {
        showToast('Drop a .map file or an audio file (MP3, OGG, WAV, M4A, WebM).', true);
      }
    };
    if (isDm) {
      document.addEventListener('dragover', onDocDragOverAudio);
      document.addEventListener('drop', onDocDropAudio);
    }
    var onPlayerUnlockAudioGesture = function () {
      if (isDm || !ambienceCtrl) return;
      var curSnap = ambienceCtrl.getSnapshot();
      if (curSnap && curSnap.autoplayBlocked) {
        ambienceCtrl.unlockAudio();
        syncPlayerAmbienceToolbar();
      }
    };
    if (!isDm) {
      document.addEventListener('pointerdown', onPlayerUnlockAudioGesture, true);
      document.addEventListener('keydown', onPlayerUnlockAudioGesture, true);
    }
    var onDocSelectionChange = function () {
      if ((handoutEditorMode === 'edit' || handoutEditorMode === 'visual') && handoutsDrawerOpen) {
        saveVisualRangeFromDom();
        syncHandoutVisibilityButtonState();
      }
    };
    document.addEventListener('selectionchange', onDocSelectionChange);

    var onRoomThemeChange = function (ev) {
      var nextTheme = (ev && ev.detail) || C.getTheme();
      var prevTheme = nextTheme === 'theme-light' ? 'theme-dark' : 'theme-light';
      if (!isDm || !state || !state.room) return;
      var curBg = String(state.room.bgColor || '').toLowerCase();
      var curGrid = String(state.room.gridColor || '').toLowerCase();
      var prevDefBg = C.getDefaultBgColor(prevTheme);
      var prevDefGrid = C.getDefaultGridColor(prevTheme);
      var patch = {};
      var hasPatch = false;
      if (!curBg || curBg === prevDefBg) {
        patch.bgColor = C.getDefaultBgColor(nextTheme);
        hasPatch = true;
      }
      if (!curGrid || curGrid === prevDefGrid) {
        patch.gridColor = C.getDefaultGridColor(nextTheme);
        hasPatch = true;
      }
      if (hasPatch) {
        sendMsg({ type: 'board:update', patch: patch });
      }
    };
    window.addEventListener('vtt-theme-change', onRoomThemeChange);

    function leaveRoomNow() {
      document.removeEventListener('selectionchange', onDocSelectionChange);
      window.removeEventListener('vtt-theme-change', onRoomThemeChange);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('resize', onResizeSidebar);
      document.removeEventListener('click', onDocClickCloseMeasureMenu);
      document.removeEventListener('keydown', onDocKeyCloseMeasureMenu);
      document.removeEventListener('click', onDocClickCloseDrawMenu);
      document.removeEventListener('keydown', onDocKeyCloseDrawMenu);
      window.removeEventListener('keydown', onDocKeyCloseActiveCtxPopup, true);
      if (isDm) {
        document.removeEventListener('dragover', onDocDragOverAudio);
        document.removeEventListener('drop', onDocDropAudio);
      } else {
        document.removeEventListener('pointerdown', onPlayerUnlockAudioGesture, true);
        document.removeEventListener('keydown', onPlayerUnlockAudioGesture, true);
      }
      closeActiveCtxPopup(false);
      closePlayerSelectMenu();
      var coneModalRoot = document.getElementById('cone-angle-modal-root');
      if (coneModalRoot) coneModalRoot.innerHTML = '';
      var beamModalRoot = document.getElementById('beam-width-modal-root');
      if (beamModalRoot) beamModalRoot.innerHTML = '';
      clearTimeout(toolbarAnimTimer);
      clearTimeout(rosterAnimTimer);
      clearTimeout(handoutTypingTimer);
      clearTimeout(initModalFadeTimer);
      clearTimeout(ambienceVolTimer);
      clearTimeout(obstacleWarnTimer);
      clearTimeout(playerTurnBalloonTimer);
      unsubConn();
      unsubMsgs();
      if (lightboxCtrl) lightboxCtrl.close(false);
      if (ambienceCtrl) { ambienceCtrl.destroy(); ambienceCtrl = null; }
      closeRosterCtxMenu();
      watchedDisplayIds.clear();
      board.destroy();
      if (diceOverlay3D) diceOverlay3D.destroy();
      transport.close();
      try {
        var u = new URL(window.location.href);
        u.searchParams.delete('room');
        window.history.replaceState({}, '', u.toString());
      } catch (e) {}
      if (!isDm && P2P.clearPlayerSession) P2P.clearPlayerSession();
      if (isDm) renderDmEntry(); else renderPlayerEntry(true);
    }
    document.getElementById('btn-leave').addEventListener('click', function () {
      if (isDm) {
        confirmSaveBeforeAction(
          'Save the current map setup as a .map file before leaving the room?',
          'Leave Without Saving',
          leaveRoomNow
        );
      } else {
        leaveRoomNow();
      }
    });

    function setMeasureMenuOpen(next) {
      measureMenuOpen = Boolean(next);
      if (measureMenuOpen && drawMenuOpen) setDrawMenuOpen(false);
      if (measureMenuOpen && designMenuOpen) setDesignMenuOpen(false);
      if (measureMenuOpen && visibilityMenuOpen) setVisibilityMenuOpen(false);
      var wrap = document.getElementById('measure-menu-wrap');
      var pop = document.getElementById('measure-menu-popover');
      var trigger = document.getElementById('tool-measure-menu');
      if (wrap) wrap.classList.toggle('open', measureMenuOpen);
      if (pop) pop.classList.toggle('hidden', !measureMenuOpen);
      if (trigger) trigger.setAttribute('aria-expanded', measureMenuOpen ? 'true' : 'false');
    }
    function setDrawMenuOpen(next) {
      drawMenuOpen = Boolean(next);
      if (drawMenuOpen && measureMenuOpen) setMeasureMenuOpen(false);
      if (drawMenuOpen && designMenuOpen) setDesignMenuOpen(false);
      if (drawMenuOpen && visibilityMenuOpen) setVisibilityMenuOpen(false);
      var wrap = document.getElementById('draw-menu-wrap');
      var pop = document.getElementById('draw-menu-popover');
      var trigger = document.getElementById('tool-draw-menu');
      if (wrap) wrap.classList.toggle('open', drawMenuOpen);
      if (pop) pop.classList.toggle('hidden', !drawMenuOpen);
      if (trigger) trigger.setAttribute('aria-expanded', drawMenuOpen ? 'true' : 'false');
    }
    function setDesignMenuOpen(next) {
      designMenuOpen = Boolean(next);
      if (designMenuOpen && measureMenuOpen) setMeasureMenuOpen(false);
      if (designMenuOpen && drawMenuOpen) setDrawMenuOpen(false);
      if (designMenuOpen && visibilityMenuOpen) setVisibilityMenuOpen(false);
      var wrap = document.getElementById('design-menu-wrap');
      var pop = document.getElementById('design-menu-popover');
      var trigger = document.getElementById('tool-design-menu');
      if (wrap) wrap.classList.toggle('open', designMenuOpen);
      if (pop) pop.classList.toggle('hidden', !designMenuOpen);
      if (trigger) trigger.setAttribute('aria-expanded', designMenuOpen ? 'true' : 'false');
    }
    function setVisibilityMenuOpen(next) {
      visibilityMenuOpen = Boolean(next);
      if (visibilityMenuOpen && measureMenuOpen) setMeasureMenuOpen(false);
      if (visibilityMenuOpen && drawMenuOpen) setDrawMenuOpen(false);
      if (visibilityMenuOpen && designMenuOpen) setDesignMenuOpen(false);
      var wrap = document.getElementById('visibility-menu-wrap');
      var pop = document.getElementById('visibility-menu-popover');
      var trigger = document.getElementById('tool-visibility-menu');
      if (wrap) wrap.classList.toggle('open', visibilityMenuOpen);
      if (pop) pop.classList.toggle('hidden', !visibilityMenuOpen);
      if (trigger) trigger.setAttribute('aria-expanded', visibilityMenuOpen ? 'true' : 'false');
    }
    function syncVisibilityMenuUI() {
      var VIS_LABELS = {
        all_map: { chip: 'Visibility', full: 'View All Map' },
        player: { chip: 'As Player', full: 'View as Player' },
        enemies: { chip: 'As Enemies', full: 'View as Enemies' },
        all_tokens: { chip: 'As All Tokens', full: 'View as All Tokens' },
      };
      var info = VIS_LABELS[dmVisibilityMode] || VIS_LABELS.all_map;
      var trigger = document.getElementById('tool-visibility-menu');
      var labelEl = document.getElementById('tool-visibility-label');
      if (labelEl) labelEl.textContent = info.chip;
      if (trigger) {
        trigger.className = 'btn sm ' + (dmVisibilityMode !== 'all_map' ? 'active-chip' : 'ghost');
        trigger.title = 'DM visibility preview mode: ' + info.full;
      }
      var pop = document.getElementById('visibility-menu-popover');
      if (pop) {
        pop.querySelectorAll('.js-vis-mode').forEach(function (btn) {
          var active = btn.getAttribute('data-vis') === dmVisibilityMode;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-checked', active ? 'true' : 'false');
        });
      }
    }
    var onDocClickCloseMeasureMenu = function (e) {
      if (!measureMenuOpen) return;
      var wrap = document.getElementById('measure-menu-wrap');
      if (wrap && !wrap.contains(e.target)) setMeasureMenuOpen(false);
    };
    var onDocKeyCloseMeasureMenu = function (e) {
      if (measureMenuOpen && e.key === 'Escape') setMeasureMenuOpen(false);
    };
    var onDocClickCloseDrawMenu = function (e) {
      if (!drawMenuOpen) return;
      var wrap = document.getElementById('draw-menu-wrap');
      if (wrap && !wrap.contains(e.target)) setDrawMenuOpen(false);
    };
    var onDocKeyCloseDrawMenu = function (e) {
      if (drawMenuOpen && e.key === 'Escape') setDrawMenuOpen(false);
    };
    var onDocClickCloseDesignMenu = function (e) {
      if (!designMenuOpen) return;
      var wrap = document.getElementById('design-menu-wrap');
      if (wrap && !wrap.contains(e.target)) setDesignMenuOpen(false);
    };
    var onDocKeyCloseDesignMenu = function (e) {
      if (designMenuOpen && e.key === 'Escape') setDesignMenuOpen(false);
    };
    var onDocClickCloseVisibilityMenu = function (e) {
      if (!visibilityMenuOpen) return;
      var wrap = document.getElementById('visibility-menu-wrap');
      if (wrap && !wrap.contains(e.target)) setVisibilityMenuOpen(false);
    };
    var onDocKeyCloseVisibilityMenu = function (e) {
      if (visibilityMenuOpen && e.key === 'Escape') setVisibilityMenuOpen(false);
    };
    document.addEventListener('click', onDocClickCloseMeasureMenu);
    document.addEventListener('keydown', onDocKeyCloseMeasureMenu);
    document.addEventListener('click', onDocClickCloseDrawMenu);
    document.addEventListener('keydown', onDocKeyCloseDrawMenu);
    document.addEventListener('click', onDocClickCloseDesignMenu);
    document.addEventListener('keydown', onDocKeyCloseDesignMenu);
    document.addEventListener('click', onDocClickCloseVisibilityMenu);
    document.addEventListener('keydown', onDocKeyCloseVisibilityMenu);

    function setActiveTool(mode) {
      currentToolMode = mode;
      if (mode !== 'fog') {
        board.cancelAppendFogPolygon();
        board.update({ selectedFogId: null });
      }
      if (mode !== 'obstacle') {
        board.cancelDraftObstacle();
        board.update({ selectedObstacleId: null });
      }
      board.setToolMode(mode);
      ['move', 'pan', 'ping'].forEach(function (t) {
        var el = document.getElementById('tool-' + t);
        if (el) el.className = 'btn sm ' + (mode === t ? 'active-chip' : 'ghost');
      });
      var fogBtnEl = document.getElementById('tool-fog');
      var obsBtnEl = document.getElementById('tool-obstacle');
      var lightBtnEl = document.getElementById('tool-light');
      if (fogBtnEl) fogBtnEl.className = 'btn sm design-mode-btn ' + (mode === 'fog' ? 'active-chip' : 'ghost');
      if (obsBtnEl) obsBtnEl.className = 'btn sm design-mode-btn ' + (mode === 'obstacle' ? 'active-chip' : 'ghost');
      if (lightBtnEl) lightBtnEl.className = 'btn sm design-mode-btn ' + (mode === 'light' ? 'active-chip' : 'ghost');
      var isDesignTool = mode === 'fog' || mode === 'obstacle' || mode === 'light';
      var designTrigger = document.getElementById('tool-design-menu');
      var designIcon = document.getElementById('tool-design-icon');
      if (designTrigger) designTrigger.className = 'btn sm ' + (isDesignTool ? 'active-chip' : 'ghost');
      if (designIcon) designIcon.innerHTML = mode === 'fog' ? SVG.fog : (mode === 'obstacle' ? SVG.obstacle : (mode === 'light' ? SVG.light : SVG.design));
      var isMeasureTool = mode === 'measure-line' || mode === 'measure-circle' || mode === 'measure-cone' || mode === 'measure-beam';
      var mLineEl = document.getElementById('tool-measure-line');
      var mCircleEl = document.getElementById('tool-measure-circle');
      var mConeEl = document.getElementById('tool-measure-cone');
      var mBeamEl = document.getElementById('tool-measure-beam');
      if (mLineEl) mLineEl.className = 'btn sm draw-menu-item ' + (mode === 'measure-line' ? 'active-chip' : 'ghost');
      if (mCircleEl) mCircleEl.className = 'btn sm draw-menu-item ' + (mode === 'measure-circle' ? 'active-chip' : 'ghost');
      if (mConeEl) mConeEl.className = 'btn sm draw-menu-item ' + (mode === 'measure-cone' ? 'active-chip' : 'ghost');
      if (mBeamEl) mBeamEl.className = 'btn sm draw-menu-item ' + (mode === 'measure-beam' ? 'active-chip' : 'ghost');
      var measureTrigger = document.getElementById('tool-measure-menu');
      var measureIcon = document.getElementById('tool-measure-icon');
      if (measureTrigger) measureTrigger.className = 'btn sm ' + (isMeasureTool ? 'active-chip' : 'ghost');
      if (measureIcon) {
        measureIcon.innerHTML = mode === 'measure-beam'
          ? SVG.measureBeam
          : (mode === 'measure-cone'
            ? SVG.measureCone
            : (mode === 'measure-circle' ? SVG.measureCircle : (mode === 'measure-line' ? SVG.measureLine : SVG.ruler)));
      }
      var isDrawTool = mode === 'line' || mode === 'circle' || mode === 'rect';
      ['line', 'circle', 'rect'].forEach(function (t) {
        var el = document.getElementById('tool-' + t);
        if (el) el.className = 'btn sm draw-menu-item ' + (mode === t ? 'active-chip' : 'ghost');
      });
      var drawTrigger = document.getElementById('tool-draw-menu');
      var drawIcon = document.getElementById('tool-draw-icon');
      if (drawTrigger) drawTrigger.className = 'btn sm ' + (isDrawTool ? 'active-chip' : 'ghost');
      if (drawIcon) drawIcon.innerHTML = isDrawTool ? SVG[mode] : SVG.pencil;
    }
    function openBeamWidthModal(onApply) {
      var modalRoot = document.getElementById('beam-width-modal-root');
      if (!modalRoot) {
        modalRoot = document.createElement('div');
        modalRoot.id = 'beam-width-modal-root';
        document.body.appendChild(modalRoot);
      }
      function closeBeamModal() {
        window.removeEventListener('keydown', onBeamKey, true);
        modalRoot.innerHTML = '';
      }
      function onBeamKey(ev) {
        if (ev.key === 'Escape') {
          ev.stopPropagation();
          closeBeamModal();
        }
      }
      window.addEventListener('keydown', onBeamKey, true);
      var currentUps = (M && M.normalizeUnitsPerSquare) ? M.normalizeUnitsPerSquare(state.room && state.room.unitsPerSquare) : 5;
      var unitStr = (M && M.normalizeUnitType) ? M.normalizeUnitType(state.room && state.room.unitType) : String((state.room && state.room.unitType) || '').trim();
      var unitSuffix = unitStr ? (' ' + unitStr) : '';
      var unitLabel = unitStr ? ('in ' + unitStr) : 'in map units';
      modalRoot.innerHTML =
        '<div id="beam-bg" class="init-modal-backdrop">' +
        '  <div class="init-modal" style="max-width:340px" role="dialog" aria-modal="true" aria-label="Set beam measure thickness">' +
        '    <div class="init-modal-head">' +
        '      <div>' +
        '        <div style="font-size:14px;font-weight:700;color:var(--color-accent)">Beam Measure Thickness</div>' +
        '        <div class="muted-note" style="font-size:11px">Thickness ' + C.escapeHtml(unitLabel) + ' (e.g. ' + currentUps + unitSuffix + ' = 1 square)</div>' +
        '      </div>' +
        '      <button id="beam-close" type="button" class="btn ghost icon sm" title="Cancel" aria-label="Cancel">' + SVG.x + '</button>' +
        '    </div>' +
        '    <form id="beam-form" class="init-modal-body">' +
        '      <div>' +
        '        <label class="field-label muted" for="beam-width-input">Thickness' + C.escapeHtml(unitSuffix ? ' (' + unitStr + ')' : '') + '</label>' +
        '        <input id="beam-width-input" class="input sm mono" type="number" min="0.1" max="500" step="any" required value="' + C.escapeHtml(String(measureBeamWidth)) + '">' +
        '      </div>' +
        '      <div class="row-between" style="gap:8px;padding-top:4px">' +
        '        <button id="beam-cancel" type="button" class="btn sm surface">Cancel</button>' +
        '        <button type="submit" class="btn sm primary">Apply Beam</button>' +
        '      </div>' +
        '    </form>' +
        '  </div>' +
        '</div>';
      document.getElementById('beam-bg').addEventListener('click', function (ev) {
        if (ev.target.id === 'beam-bg') closeBeamModal();
      });
      document.getElementById('beam-close').addEventListener('click', closeBeamModal);
      document.getElementById('beam-cancel').addEventListener('click', closeBeamModal);
      var widthInp = document.getElementById('beam-width-input');
      if (widthInp) {
        widthInp.focus();
        widthInp.select();
      }
      document.getElementById('beam-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var raw = Number(widthInp ? widthInp.value : measureBeamWidth);
        var nextWidth = isFinite(raw) ? Math.max(0.1, Math.min(500, Math.round(raw * 10) / 10)) : currentUps;
        measureBeamWidth = nextWidth;
        try { localStorage.setItem('vtt_measure_beam_width', String(nextWidth)); } catch (e) {}
        var nextCells = Math.max(0.05, nextWidth / currentUps);
        board.setBeamWidth(nextWidth, nextCells);
        var beamBtn = document.getElementById('tool-measure-beam');
        if (beamBtn) {
          beamBtn.title = isDm
            ? ('Beam range (' + nextWidth + (unitStr ? ' ' + unitStr : ' units') + ' wide — Click to set thickness; Ctrl+Click to share)')
            : ('Beam range (' + nextWidth + (unitStr ? ' ' + unitStr : ' units') + ' wide — Click to set thickness)');
        }
        closeBeamModal();
        if (typeof onApply === 'function') onApply(nextWidth);
      });
    }
    function openConeAngleModal(onApply) {
      var modalRoot = document.getElementById('cone-angle-modal-root');
      if (!modalRoot) {
        modalRoot = document.createElement('div');
        modalRoot.id = 'cone-angle-modal-root';
        document.body.appendChild(modalRoot);
      }
      function closeConeModal() {
        window.removeEventListener('keydown', onConeKey, true);
        modalRoot.innerHTML = '';
      }
      function onConeKey(ev) {
        if (ev.key === 'Escape') {
          ev.stopPropagation();
          closeConeModal();
        }
      }
      window.addEventListener('keydown', onConeKey, true);
      modalRoot.innerHTML =
        '<div id="cone-bg" class="init-modal-backdrop">' +
        '  <div class="init-modal" style="max-width:340px" role="dialog" aria-modal="true" aria-label="Set cone measure angle">' +
        '    <div class="init-modal-head">' +
        '      <div>' +
        '        <div style="font-size:14px;font-weight:700;color:var(--color-accent)">Cone Measure Angle</div>' +
        '        <div class="muted-note" style="font-size:11px">Arc spread angle in degrees (1–359°)</div>' +
        '      </div>' +
        '      <button id="cone-close" type="button" class="btn ghost icon sm" title="Cancel" aria-label="Cancel">' + SVG.x + '</button>' +
        '    </div>' +
        '    <form id="cone-form" class="init-modal-body">' +
        '      <div>' +
        '        <label class="field-label muted" for="cone-angle-input">Angle (degrees)</label>' +
        '        <input id="cone-angle-input" class="input sm mono" type="number" min="1" max="359" step="0.1" required value="' + C.escapeHtml(String(measureConeAngle)) + '">' +
        '      </div>' +
        '      <div class="row-between" style="gap:8px;padding-top:4px">' +
        '        <button id="cone-cancel" type="button" class="btn sm surface">Cancel</button>' +
        '        <button type="submit" class="btn sm primary">Apply Cone</button>' +
        '      </div>' +
        '    </form>' +
        '  </div>' +
        '</div>';
      document.getElementById('cone-bg').addEventListener('click', function (ev) {
        if (ev.target.id === 'cone-bg') closeConeModal();
      });
      document.getElementById('cone-close').addEventListener('click', closeConeModal);
      document.getElementById('cone-cancel').addEventListener('click', closeConeModal);
      var angleInp = document.getElementById('cone-angle-input');
      if (angleInp) {
        angleInp.focus();
        angleInp.select();
      }
      document.getElementById('cone-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var raw = Number(angleInp ? angleInp.value : measureConeAngle);
        var nextAngle = isFinite(raw) ? Math.max(1, Math.min(359, Math.round(raw * 10) / 10)) : 60;
        measureConeAngle = nextAngle;
        try { localStorage.setItem('vtt_measure_cone_angle', String(nextAngle)); } catch (e) {}
        board.setConeAngle(nextAngle);
        var coneBtn = document.getElementById('tool-measure-cone');
        if (coneBtn) {
          coneBtn.title = isDm
            ? ('Cone range (' + nextAngle + '° — Click to set angle; Ctrl+Click to share)')
            : ('Cone range (' + nextAngle + '° — Click to set angle)');
        }
        closeConeModal();
        if (typeof onApply === 'function') onApply(nextAngle);
      });
    }
    board.setConeAngle(measureConeAngle);
    var initialUps = (M && M.normalizeUnitsPerSquare) ? M.normalizeUnitsPerSquare(state.room && state.room.unitsPerSquare) : 5;
    board.setBeamWidth(measureBeamWidth, measureBeamWidth / initialUps);
    function setToolbarCollapsed(next) {
      toolbarCollapsed = Boolean(next);
      var toolsEl = document.getElementById('canvas-tools');
      var toggleBtn = document.getElementById('btn-toolbar-toggle');
      if (toolbarCollapsed) {
        setMeasureMenuOpen(false);
        setDrawMenuOpen(false);
        setDesignMenuOpen(false);
        setVisibilityMenuOpen(false);
      }
      if (toolsEl) {
        clearTimeout(toolbarAnimTimer);
        toolsEl.classList.add('is-animating');
        toolsEl.classList.toggle('is-collapsed', toolbarCollapsed);
        toolbarAnimTimer = setTimeout(function () {
          var curTools = document.getElementById('canvas-tools');
          if (curTools) curTools.classList.remove('is-animating');
        }, 260);
      }
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-expanded', toolbarCollapsed ? 'false' : 'true');
        var lbl = toolbarCollapsed ? 'Show toolbar' : 'Hide toolbar';
        toggleBtn.title = lbl;
        toggleBtn.setAttribute('aria-label', lbl);
      }
    }
    var toolbarToggleBtn = document.getElementById('btn-toolbar-toggle');
    if (toolbarToggleBtn) {
      toolbarToggleBtn.addEventListener('click', function () {
        setToolbarCollapsed(!toolbarCollapsed);
      });
    }
    var canvasToolsBodyEl = document.getElementById('canvas-tools-body');
    if (canvasToolsBodyEl) {
      canvasToolsBodyEl.addEventListener('transitionend', function (ev) {
        if (ev.target === canvasToolsBodyEl && ev.propertyName === 'grid-template-columns') {
          clearTimeout(toolbarAnimTimer);
          var curTools = document.getElementById('canvas-tools');
          if (curTools) curTools.classList.remove('is-animating');
        }
      });
    }
    document.getElementById('tool-move').addEventListener('click', function () { setActiveTool('move'); setMeasureMenuOpen(false); setDrawMenuOpen(false); setDesignMenuOpen(false); setVisibilityMenuOpen(false); });
    document.getElementById('tool-pan').addEventListener('click', function () { setActiveTool('pan'); setMeasureMenuOpen(false); setDrawMenuOpen(false); setDesignMenuOpen(false); setVisibilityMenuOpen(false); });
    document.getElementById('tool-ping').addEventListener('click', function () { setActiveTool('ping'); setMeasureMenuOpen(false); setDrawMenuOpen(false); setDesignMenuOpen(false); setVisibilityMenuOpen(false); });
    document.getElementById('tool-measure-menu').addEventListener('click', function (e) {
      e.stopPropagation();
      setMeasureMenuOpen(!measureMenuOpen);
    });
    document.getElementById('tool-measure-beam').addEventListener('click', function () {
      setMeasureMenuOpen(false);
      board.cancelMeasure();
      openBeamWidthModal(function () {
        setActiveTool('measure-beam');
      });
    });
    document.getElementById('tool-measure-cone').addEventListener('click', function () {
      setMeasureMenuOpen(false);
      board.cancelMeasure();
      openConeAngleModal(function () {
        setActiveTool('measure-cone');
      });
    });
    document.getElementById('tool-measure-circle').addEventListener('click', function () { setActiveTool('measure-circle'); setMeasureMenuOpen(false); });
    document.getElementById('tool-measure-line').addEventListener('click', function () { setActiveTool('measure-line'); setMeasureMenuOpen(false); });
    document.getElementById('tool-draw-menu').addEventListener('click', function (e) {
      e.stopPropagation();
      setDrawMenuOpen(!drawMenuOpen);
    });
    document.getElementById('tool-line').addEventListener('click', function () { setActiveTool('line'); setDrawMenuOpen(false); });
    document.getElementById('tool-circle').addEventListener('click', function () { setActiveTool('circle'); setDrawMenuOpen(false); });
    document.getElementById('tool-rect').addEventListener('click', function () { setActiveTool('rect'); setDrawMenuOpen(false); });
    if (isDm) {
      var designMenuBtn = document.getElementById('tool-design-menu');
      if (designMenuBtn) {
        designMenuBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          setDesignMenuOpen(!designMenuOpen);
        });
      }
      var visibilityMenuBtn = document.getElementById('tool-visibility-menu');
      if (visibilityMenuBtn) {
        visibilityMenuBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          setVisibilityMenuOpen(!visibilityMenuOpen);
        });
      }
      var visibilityPop = document.getElementById('visibility-menu-popover');
      if (visibilityPop) {
        visibilityPop.querySelectorAll('.js-vis-mode').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var nextMode = btn.getAttribute('data-vis') || 'all_map';
            dmVisibilityMode = nextMode;
            syncVisibilityMenuUI();
            setVisibilityMenuOpen(false);
            board.update({ dmVisibilityMode: dmVisibilityMode });
          });
        });
      }
      syncVisibilityMenuUI();
      var fogToolBtn = document.getElementById('tool-fog');
      if (fogToolBtn) {
        fogToolBtn.addEventListener('click', function () {
          setActiveTool(currentToolMode === 'fog' ? 'move' : 'fog');
          setDesignMenuOpen(false);
        });
      }
      var obsToolBtn = document.getElementById('tool-obstacle');
      if (obsToolBtn) {
        obsToolBtn.addEventListener('click', function () {
          setActiveTool(currentToolMode === 'obstacle' ? 'move' : 'obstacle');
          setDesignMenuOpen(false);
        });
      }
      var lightToolBtn = document.getElementById('tool-light');
      if (lightToolBtn) {
        lightToolBtn.addEventListener('click', function () {
          setActiveTool(currentToolMode === 'light' ? 'move' : 'light');
          setDesignMenuOpen(false);
        });
      }
      var obsHighlightBtn = document.getElementById('obstacle-highlight-toggle');
      if (obsHighlightBtn) {
        obsHighlightBtn.addEventListener('click', function () {
          obstacleHighlight = !obstacleHighlight;
          obsHighlightBtn.className = 'btn sm ' + (obstacleHighlight ? 'active-chip' : 'ghost');
          obsHighlightBtn.setAttribute('aria-pressed', obstacleHighlight ? 'true' : 'false');
          obsHighlightBtn.title = obstacleHighlight
            ? 'Highlight Obstacles & Lights for DM: ON'
            : 'Highlight Obstacles & Lights for DM: OFF';
          board.update({ obstacleHighlight: obstacleHighlight });
          try { localStorage.setItem('vtt_obstacle_highlight', obstacleHighlight ? '1' : '0'); } catch (e) {}
          showToast(obstacleHighlight ? 'Obstacle & Light highlighting ON for DM.' : 'Obstacle & Light highlighting OFF.');
        });
      }
      var fogSnapBtn = document.getElementById('fog-snap-toggle');
      var snapGridWrap = document.getElementById('snap-grid-wrap');
      if (fogSnapBtn) {
        fogSnapBtn.addEventListener('click', function () {
          fogGridSnap = !fogGridSnap;
          fogSnapBtn.textContent = fogGridSnap ? 'ON' : 'OFF';
          fogSnapBtn.className = 'btn sm ghost snap-onoff-btn';
          fogSnapBtn.setAttribute('data-state', fogGridSnap ? 'on' : 'off');
          fogSnapBtn.setAttribute('aria-pressed', fogGridSnap ? 'true' : 'false');
          var snapTitle = fogGridSnap
            ? 'Snap to grid: ON (snaps Fog, Obstacles, Lights & Items to the grid)'
            : 'Snap to grid: OFF (free off-grid Fog, Obstacles, Lights & Items)';
          fogSnapBtn.title = fogGridSnap ? 'Snap to grid: ON' : 'Snap to grid: OFF';
          if (snapGridWrap) snapGridWrap.title = snapTitle;
          board.update({ fogGridSnap: fogGridSnap });
          try { localStorage.setItem('vtt_fog_grid_snap', fogGridSnap ? '1' : '0'); } catch (e) {}
        });
      }
      var fogOpSlider = document.getElementById('fog-opacity-slider');
      var fogOpVal = document.getElementById('fog-opacity-val');
      if (fogOpSlider) {
        fogOpSlider.addEventListener('input', function () {
          dmFogOpacityPct = Math.max(0, Math.min(100, Math.round(Number(fogOpSlider.value) || 0)));
          if (fogOpVal) fogOpVal.textContent = dmFogOpacityPct + '%';
          board.update({ dmFogOpacity: dmFogOpacityPct / 100 });
          try { localStorage.setItem('vtt_dm_fog_opacity', String(dmFogOpacityPct)); } catch (e) {}
        });
      }
      var fogHideAllBtn = document.getElementById('fog-hide-all');
      if (fogHideAllBtn) {
        fogHideAllBtn.addEventListener('click', function () {
          sendMsg({ type: 'fog:setAll', active: true });
          showToast('All fog items hidden from players.');
        });
      }
      var fogRevealAllBtn = document.getElementById('fog-reveal-all');
      if (fogRevealAllBtn) {
        fogRevealAllBtn.addEventListener('click', function () {
          sendMsg({ type: 'fog:setAll', active: false });
          showToast('All fog items revealed.');
        });
      }
    }
    document.getElementById('tool-clear-shapes').addEventListener('click', function () {
      sendMsg({ type: 'shape:clear' });
      setDrawMenuOpen(false);
    });
    if (!isDm && ambienceCtrl) {
      var playerAmbMuteBtn = document.getElementById('player-ambience-mute');
      var playerAmbVolEl = document.getElementById('player-ambience-vol');
      if (playerAmbMuteBtn) {
        playerAmbMuteBtn.addEventListener('click', function () {
          var curSnap = ambienceCtrl.getSnapshot();
          var decks = Array.isArray(curSnap.decks) ? curSnap.decks : [];
          var isAmbPlaying = decks.some(function (d) {
            return d && d.state && d.state.sourceType !== 'none' && Boolean(d.state.playing);
          });
          if (!isAmbPlaying) return;
          if (curSnap.autoplayBlocked && !curSnap.localMuted) {
            ambienceCtrl.unlockAudio();
            syncPlayerAmbienceToolbar();
            return;
          }
          ambienceCtrl.setLocalMuted(!curSnap.localMuted);
          if (curSnap.autoplayBlocked) ambienceCtrl.unlockAudio();
          syncPlayerAmbienceToolbar();
        });
      }
      if (playerAmbVolEl) {
        playerAmbVolEl.addEventListener('input', function () {
          var val = AMB.clampVolume(playerAmbVolEl.value);
          playerAmbVolEl.title = 'Master ambience volume: ' + val + '%';
          ambienceCtrl.setLocalVolume(val);
          if (ambienceCtrl.getSnapshot().autoplayBlocked) ambienceCtrl.unlockAudio();
        });
      }
      syncPlayerAmbienceToolbar();
    }
    document.getElementById('zoom-out').addEventListener('click', function () { board.zoomBy(-0.15); });
    document.getElementById('zoom-in').addEventListener('click', function () { board.zoomBy(0.15); });
    document.getElementById('zoom-fit').addEventListener('click', function () { board.fitToViewport(); });

    var anim3dBtn = document.getElementById('anim-3d');
    var animOffBtn = document.getElementById('anim-off');
    function syncAnimToggle() {
      if (anim3dBtn) anim3dBtn.className = diceAnimMode === '3d' ? 'active' : '';
      if (animOffBtn) animOffBtn.className = diceAnimMode === 'off' ? 'active' : '';
    }
    if (anim3dBtn) {
      anim3dBtn.addEventListener('click', function () {
        diceAnimMode = '3d';
        try { localStorage.setItem('vtt_dice_anim_mode', diceAnimMode); } catch (e) {}
        syncAnimToggle();
      });
    }
    if (animOffBtn) {
      animOffBtn.addEventListener('click', function () {
        diceAnimMode = 'off';
        try { localStorage.setItem('vtt_dice_anim_mode', diceAnimMode); } catch (e) {}
        syncAnimToggle();
        if (diceOverlay3D) diceOverlay3D.clear();
      });
    }
    document.getElementById('vis-public').addEventListener('click', function () {
      diceVisibility = 'public';
      chatTarget = 'public';
      syncChatComposer();
    });
    document.getElementById('vis-secret').addEventListener('click', function () {
      diceVisibility = 'dm_only';
      chatTarget = 'dm';
      syncChatComposer();
    });
    document.getElementById('dice-label').addEventListener('input', function (e) { diceLabel = e.target.value; });
    document.getElementById('dice-reset').addEventListener('click', function () {
      diceCounts = { 4: 0, 6: 0, 8: 0, 10: 0, 12: 0, 20: 0, 100: 0 };
      diceMod = 0;
      diceLabel = '';
      document.getElementById('dice-label').value = '';
      renderDiceTray();
      if (diceOverlay3D) diceOverlay3D.clear();
    });
    document.getElementById('dice-roll').addEventListener('click', function () {
      if (!muted && S && typeof S.unlock === 'function') S.unlock();
      sendMsg({ type: 'dice:roll', counts: Object.assign({}, diceCounts), modifier: diceMod, visibility: diceVisibility, label: diceLabel, animMode: diceAnimMode });
    });
    bindMediaLinkInteractions(document.getElementById('chat-feed'));
    document.getElementById('chat-feed').addEventListener('click', function (e) {
      var whisperBtn = e.target.closest('.js-whisper-player');
      if (whisperBtn) {
        startWhisperToPlayer(whisperBtn.getAttribute('data-player-id'));
        return;
      }
      var replyPlayerBtn = e.target.closest('.js-reply-whisper');
      if (replyPlayerBtn && isDm) {
        startWhisperToPlayer(replyPlayerBtn.getAttribute('data-player-id'));
        return;
      }
      var replyBtn = e.target.closest('.js-reply-dm');
      if (replyBtn && !isDm) {
        chatTarget = 'dm';
        diceVisibility = 'dm_only';
        syncChatComposer();
        var chatInp = document.getElementById('chat-input');
        if (chatInp) chatInp.focus();
      }
    });
    document.getElementById('chat-input').addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && (chatTarget !== 'public' || diceVisibility !== 'public')) {
        chatTarget = 'public';
        diceVisibility = 'public';
        syncChatComposer();
      }
    });
    document.getElementById('chat-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = document.getElementById('chat-input');
      var txt = inp.value.trim();
      if (!txt) return;
      if (chatTarget === 'dm') {
        sendMsg({ type: 'chat:send', content: txt, visibility: 'dm_only' });
      } else if (isDm && chatTarget !== 'public') {
        sendMsg({ type: 'chat:send', content: txt, visibility: 'whisper', recipientPlayerId: chatTarget });
      } else {
        sendMsg({ type: 'chat:send', content: txt, visibility: 'public' });
      }
      inp.value = '';
    });

    // Transport subscriptions
    var unsubConn = transport.onConnectionChange(function (c) {
      peerConnected = c;
      syncHeader();
    });

    var unsubMsgs = transport.subscribe(function (msg) {
      switch (msg.type) {
        case 'room:state':
          state = msg.state;
          state.tokens = P2P.sortTokensByTurnOrder(state.tokens || [], state.room && state.room.turnOrder);
          if (isDm && state.room && state.room.turnPillVisible === false) {
            orderTurnHighlightActive = false;
          }
          if (isDm) {
            dmFogOpacityPct = 40;
            var resetFogSlider = document.getElementById('fog-opacity-slider');
            var resetFogVal = document.getElementById('fog-opacity-val');
            if (resetFogSlider) resetFogSlider.value = '40';
            if (resetFogVal) resetFogVal.textContent = '40%';
          }
          if (isDm && orderDrawerOpen) syncOrderRowsWithTokens(false);
          if (ambienceCtrl && msg.state && msg.state.ambience) ambienceCtrl.applyRemoteState(msg.state.ambience);
          if (msg.state && msg.state.handout) {
            var incomingHo = Object.assign({}, msg.state.handout, {
              content: sanitizeHandoutHtmlForSave(msg.state.handout.content || ''),
            });
            state.handout = incomingHo;
            var incomingHasData = Boolean((incomingHo.content && incomingHo.content.trim()) || Number(incomingHo.revision) > 0);
            if (isDm && !handoutIsDirty && (incomingHasData || !handoutDraftContent)) {
              handoutDraftFilename = incomingHo.filename || handoutDraftFilename;
              handoutDraftContent = incomingHo.content || '';
            }
            if (!isDm && handoutsDrawerOpen) {
              lastSeenHandoutRevision = Math.max(lastSeenHandoutRevision, Number(incomingHo.revision) || 0);
              renderHandoutsDrawer();
            } else if (isDm && handoutsDrawerOpen && !handoutIsDirty && incomingHasData) {
              renderHandoutsDrawer();
            }
            syncHandoutUnreadIndicator();
          }
          if (msg.state && msg.state.lightbox && lightboxCtrl) {
            rememberClientLightboxMedia(msg.state.lightbox);
            lightboxCtrl.open(Object.assign({}, msg.state.lightbox, {
              controlledByDm: true,
              isController: isDm,
            }));
          }
          break;
        case 'players:updated':
          state.players = msg.players;
          if (isDm && watchedDisplayIds.size > 0) {
            watchedDisplayIds.forEach(function (wid) {
              var foundP = (state.players || []).find(function (x) { return x.id === wid; });
              if (!foundP || !foundP.isOnline) {
                watchedDisplayIds.delete(wid);
                if (board && typeof board.clearPlayerViewport === 'function') {
                  board.clearPlayerViewport(wid);
                }
              }
            });
          }
          break;
        case 'token:created':
          if (!state.tokens.some(function (t) { return t.id === msg.token.id; })) {
            state.tokens = P2P.sortTokensByTurnOrder(state.tokens.concat([msg.token]), state.room && state.room.turnOrder);
          }
          if (isDm && orderDrawerOpen) syncOrderRowsWithTokens(false);
          break;
        case 'token:updated':
          state.tokens = P2P.sortTokensByTurnOrder(
            state.tokens.map(function (t) { return t.id === msg.token.id ? msg.token : t; }),
            state.room && state.room.turnOrder
          );
          if (isDm && orderDrawerOpen) syncOrderRowsWithTokens(false);
          break;
        case 'token:deleted':
          state.tokens = state.tokens.filter(function (t) { return t.id !== msg.tokenId; });
          if (selectedTokenId === msg.tokenId) selectedTokenId = null;
          if (isDm && orderRows.length) {
            orderRows = orderRows.filter(function (r) { return r.tokenId !== msg.tokenId; });
          }
          break;
        case 'item:created':
          state.items = state.items || [];
          if (!state.items.some(function (it) { return it.id === msg.item.id; })) {
            state.items = state.items.concat([msg.item]).sort(function (a, b) {
              if (a.layer !== b.layer) return a.layer === 'floor' ? -1 : 1;
              var nc = String(a.name || '').localeCompare(String(b.name || ''));
              if (nc !== 0) return nc;
              return String(a.id || '').localeCompare(String(b.id || ''));
            });
          }
          break;
        case 'item:updated':
          state.items = (state.items || []).map(function (it) { return it.id === msg.item.id ? msg.item : it; }).sort(function (a, b) {
            if (a.layer !== b.layer) return a.layer === 'floor' ? -1 : 1;
            var nc = String(a.name || '').localeCompare(String(b.name || ''));
            if (nc !== 0) return nc;
            return String(a.id || '').localeCompare(String(b.id || ''));
          });
          break;
        case 'item:deleted':
          state.items = (state.items || []).filter(function (it) { return it.id !== msg.itemId; });
          break;
        case 'fog:created':
          state.fogItems = state.fogItems || [];
          if (!state.fogItems.some(function (f) { return f.id === msg.fogItem.id; })) {
            state.fogItems = state.fogItems.concat([msg.fogItem]).sort(function (a, b) {
              var nc = String(a.name || '').localeCompare(String(b.name || ''));
              if (nc !== 0) return nc;
              return String(a.id || '').localeCompare(String(b.id || ''));
            });
          }
          break;
        case 'fog:updated':
          state.fogItems = (state.fogItems || []).map(function (f) { return f.id === msg.fogItem.id ? msg.fogItem : f; }).sort(function (a, b) {
            var nc = String(a.name || '').localeCompare(String(b.name || ''));
            if (nc !== 0) return nc;
            return String(a.id || '').localeCompare(String(b.id || ''));
          });
          break;
        case 'fog:deleted':
          state.fogItems = (state.fogItems || []).filter(function (f) { return f.id !== msg.fogId; });
          break;
        case 'fog:replaced':
          state.fogItems = Array.isArray(msg.fogItems) ? msg.fogItems : [];
          break;
        case 'obstacle:created':
          state.obstacles = state.obstacles || [];
          if (!state.obstacles.some(function (o) { return o.id === msg.obstacle.id; })) {
            state.obstacles = state.obstacles.concat([msg.obstacle]).sort(function (a, b) {
              var nc = String(a.name || '').localeCompare(String(b.name || ''));
              if (nc !== 0) return nc;
              return String(a.id || '').localeCompare(String(b.id || ''));
            });
          }
          break;
        case 'obstacle:updated':
          state.obstacles = (state.obstacles || []).map(function (o) { return o.id === msg.obstacle.id ? msg.obstacle : o; }).sort(function (a, b) {
            var nc = String(a.name || '').localeCompare(String(b.name || ''));
            if (nc !== 0) return nc;
            return String(a.id || '').localeCompare(String(b.id || ''));
          });
          break;
        case 'obstacle:deleted':
          state.obstacles = (state.obstacles || []).filter(function (o) { return o.id !== msg.obstacleId; });
          break;
        case 'light:created':
          state.lights = state.lights || [];
          if (!state.lights.some(function (l) { return l.id === msg.light.id; })) {
            state.lights = state.lights.concat([msg.light]).sort(function (a, b) {
              var nc = String(a.name || '').localeCompare(String(b.name || ''));
              if (nc !== 0) return nc;
              return String(a.id || '').localeCompare(String(b.id || ''));
            });
          }
          break;
        case 'light:updated':
          state.lights = (state.lights || []).map(function (l) { return l.id === msg.light.id ? msg.light : l; }).sort(function (a, b) {
            var nc = String(a.name || '').localeCompare(String(b.name || ''));
            if (nc !== 0) return nc;
            return String(a.id || '').localeCompare(String(b.id || ''));
          });
          break;
        case 'light:deleted':
          state.lights = (state.lights || []).filter(function (l) { return l.id !== msg.lightId; });
          break;
        case 'board:updated':
          var turnChanged = (state.room.activeTurnIndex !== msg.room.activeTurnIndex || state.room.roundNumber !== msg.room.roundNumber);
          if (turnChanged && !muted) {
            S.playTurnAdvance();
          }
          state.room = msg.room;
          state.tokens = P2P.sortTokensByTurnOrder(state.tokens || [], state.room && state.room.turnOrder);
          if (turnChanged && !isDm && isFullscreen && state.room && state.room.turnPillVisible) {
            var activeTok = getActiveToken();
            if (activeTok) showPlayerTurnBalloon(activeTok, state.room.roundNumber);
          }
          if (isDm && msg.newRoundStarted && !orderKeepInitiative) {
            orderStatusText = 'New ' + getRoundWord() + ' ' + state.room.roundNumber + ' — roll initiative order.';
            setOrderDrawerOpen(true, true);
          }
          break;
        case 'init:prompt':
          if (!isDm && Array.isArray(msg.tokens) && msg.tokens.length) {
            initPrompt = {
              sessionId: msg.sessionId,
              mode: msg.mode === 'silent' ? 'silent' : 'public',
              dieSides: msg.dieSides || getInitDieSides(),
              roundLabel: msg.roundLabel || (getRoundWord() + ' ' + state.room.roundNumber),
              tokens: msg.tokens.map(function (t) {
                return {
                  tokenId: t.tokenId,
                  name: t.name,
                  imageUrl: t.imageUrl || '',
                  modifier: String(t.defaultModifier !== undefined ? t.defaultModifier : 0),
                  done: false,
                };
              }),
            };
            renderInitModal();
          }
          return;
        case 'init:cancelled':
          if (!isDm) closeInitModal(true);
          if (isDm) {
            orderPendingIds = [];
            orderStatusText = '';
            if (orderDrawerOpen) renderOrderDrawer();
          }
          return;
        case 'init:sessionStarted':
          if (isDm) {
            orderPendingIds = Array.isArray(msg.pendingTokenIds) ? msg.pendingTokenIds.slice() : [];
            orderStatusText = orderPendingIds.length
              ? ('Waiting for ' + orderPendingIds.length + ' player token' + (orderPendingIds.length === 1 ? '' : 's') + ' (' + (msg.mode === 'silent' ? 'Silent' : 'Public') + ')...')
              : 'No online player tokens to prompt. Roll remaining rows.';
            if (!orderDrawerOpen) setOrderDrawerOpen(true, false);
            else renderOrderDrawer();
          }
          return;
        case 'init:entry':
          if (isDm) {
            if (!orderRows.length) syncOrderRowsWithTokens(true);
            var eRow = orderRows.find(function (r) { return r.tokenId === msg.tokenId; });
            if (eRow) {
              if (msg.modifier !== undefined && msg.modifier !== null) eRow.modifier = String(msg.modifier);
              if (msg.roll !== undefined && msg.roll !== null) eRow.roll = String(msg.roll);
            }
            orderPendingIds = Array.isArray(msg.pendingTokenIds) ? msg.pendingTokenIds.slice() : [];
            if (orderPendingIds.length) {
              orderStatusText = 'Waiting for ' + orderPendingIds.length + ' player token' + (orderPendingIds.length === 1 ? '' : 's') + '...';
            } else if (msg.mode === 'silent') {
              orderStatusText = 'All players posted — rolling silently...';
            } else if (orderStatusText) {
              orderStatusText = '';
            }
            maybeAutoSortOrder();
            if (orderDrawerOpen) renderOrderDrawer();
          }
          return;
        case 'init:enemyResults':
          if (isDm && Array.isArray(msg.results)) {
            if (!orderRows.length) syncOrderRowsWithTokens(true);
            msg.results.forEach(function (res) {
              var mRow = orderRows.find(function (r) { return r.tokenId === res.tokenId; });
              if (!mRow) return;
              if (String(mRow.modifier).trim() === '') {
                var mTok = state.tokens.find(function (t) { return t.id === res.tokenId; });
                mRow.modifier = String(M.normalizeInitiativeMod ? M.normalizeInitiativeMod(mTok && mTok.initiativeMod) : 1);
              }
              mRow.roll = String(res.roll);
            });
            orderStatusText = 'Rolled d' + (msg.dieSides || getInitDieSides()) + ' for ' + msg.results.length + ' ' + (msg.results.length === 1 ? 'enemy' : 'enemies') + '.';
            maybeAutoSortOrder();
            if (orderDrawerOpen) renderOrderDrawer();
          }
          return;
        case 'init:silentResults':
          if (isDm && Array.isArray(msg.results)) {
            if (!orderRows.length) syncOrderRowsWithTokens(true);
            msg.results.forEach(function (res) {
              var sRow = orderRows.find(function (r) { return r.tokenId === res.tokenId; });
              if (!sRow) return;
              if (res.modifier !== undefined && res.modifier !== null) sRow.modifier = String(res.modifier);
              sRow.roll = String(res.roll);
            });
            orderPendingIds = [];
            orderStatusText = 'Silent d' + (msg.dieSides || getInitDieSides()) + ' rolls complete.';
            maybeAutoSortOrder();
            if (orderDrawerOpen) renderOrderDrawer();
          }
          return;
        case 'dice:roll3d': {
          if (diceAnimMode === '3d' && diceOverlay3D && msg.spec) {
            var r3dRoller = state.players.find(function (p) { return p.id === msg.senderPlayerId; });
            var r3dColor = msg.spec.senderColor ||
              (r3dRoller && r3dRoller.color) ||
              (msg.senderRole === 'dm' ? '#f59e0b' : '#3b82f6');
            var r3dOwnerId = msg.senderPlayerId || msg.senderName || r3dColor;
            diceOverlay3D.spawnSeededRoll(msg.spec, r3dColor, r3dOwnerId);
          } else if (!muted && S && typeof S.playDiceRoll === 'function') {
            var r3dCounts = msg.spec && msg.spec.counts ? msg.spec.counts : null;
            var r3dTotal = r3dCounts ? Object.keys(r3dCounts).reduce(function (sum, s) {
              var c = Number(r3dCounts[s]) || 0;
              return sum + (Number(s) === 100 ? c * 2 : c);
            }, 0) : 1;
            S.playDiceRoll(r3dTotal || 1);
          }
          return;
        }
        case 'dice:rollSound': {
          if (!muted && S && typeof S.playDiceRoll === 'function') {
            S.playDiceRoll(msg.diceCount);
          }
          return;
        }
        case 'chat:message':
          if (!state.messages.some(function (m) { return m.id === msg.message.id; })) {
            if (msg.message.messageType === 'dice' && !msg.skipDiceAnim) {
              var willSpawn3d = diceAnimMode === '3d' && diceOverlay3D && msg.message.dicePayload;
              if (willSpawn3d) {
                var roller = state.players.find(function (p) { return p.id === msg.message.senderPlayerId; });
                var rollColor = msg.message.dicePayload.senderColor ||
                  (roller && roller.color) ||
                  (msg.message.senderRole === 'dm' ? '#f59e0b' : '#3b82f6');
                var rollOwnerId = msg.message.senderPlayerId || msg.message.senderName || rollColor;
                diceOverlay3D.spawnRoll(msg.message.dicePayload, rollColor, rollOwnerId);
              } else if (!muted) {
                S.playDiceRoll(msg.message.dicePayload);
              }
            }
            state.messages = state.messages.concat([msg.message]);
          }
          break;
        case 'map:ping':
          board.addPing(msg.ping);
          if (!isDm && msg.ping && msg.ping.focusPlayers && msg.ping.senderRole === 'dm') {
            board.centerOnCell(msg.ping.col, msg.ping.row, getOpenTrayRects(), 320);
          }
          return;
        case 'measure:update':
          board.setRemoteMeasure(msg.measure);
          return;
        case 'measure:clear':
          board.clearRemoteMeasure(msg.senderPlayerId);
          return;
        case 'viewport:watch':
          if (!isDm && board && typeof board.setWatchingLocalViewport === 'function') {
            board.setWatchingLocalViewport(Boolean(msg.watching));
          }
          return;
        case 'viewport:control':
          if (!isDm && board && typeof board.applyRemoteViewportControl === 'function') {
            board.applyRemoteViewportControl(msg);
          }
          return;
        case 'viewport:state':
          if (isDm && watchedDisplayIds.has(msg.playerId) && board && typeof board.setPlayerViewport === 'function') {
            board.setPlayerViewport(msg);
          }
          return;
        case 'viewport:clear':
          if (isDm && msg.playerId) {
            watchedDisplayIds.delete(msg.playerId);
            if (board && typeof board.clearPlayerViewport === 'function') {
              board.clearPlayerViewport(msg.playerId);
            }
            renderRoster();
          }
          return;
        case 'shape:added':
          state.shapes = state.shapes || [];
          if (!state.shapes.some(function (s) { return s.id === msg.shape.id; })) {
            state.shapes = state.shapes.concat([msg.shape]);
          }
          board.update({ shapes: state.shapes });
          return;
        case 'shape:cleared':
          if (msg.scope === 'all') {
            state.shapes = [];
          } else {
            state.shapes = (state.shapes || []).filter(function (s) { return s.ownerPlayerId !== msg.ownerPlayerId; });
          }
          board.update({ shapes: state.shapes });
          return;
        case 'ambience:updated':
          state.ambience = msg.ambience;
          if (ambienceCtrl && msg.ambience) ambienceCtrl.applyRemoteState(msg.ambience);
          return;
        case 'handout:updated':
          if (msg.handout) {
            var cleanUpdatedHo = Object.assign({}, msg.handout, {
              content: sanitizeHandoutHtmlForSave(msg.handout.content || ''),
            });
            state.handout = cleanUpdatedHo;
            if (isDm && !handoutIsDirty && (cleanUpdatedHo.content || !handoutDraftContent)) {
              handoutDraftFilename = cleanUpdatedHo.filename || handoutDraftFilename;
              handoutDraftContent = cleanUpdatedHo.content || '';
              if (handoutsDrawerOpen) updateHandoutMetaLine();
            } else if (!isDm) {
              if (handoutsDrawerOpen) {
                lastSeenHandoutRevision = Math.max(lastSeenHandoutRevision, Number(msg.handout.revision) || 0);
                renderHandoutsDrawer();
              }
            }
            syncHandoutUnreadIndicator();
          }
          return;
        case 'lightbox:opened':
          if (msg.lightbox) {
            rememberClientLightboxMedia(msg.lightbox);
            if (lightboxCtrl) {
              lightboxCtrl.open(Object.assign({}, msg.lightbox, {
                controlledByDm: true,
                isController: isDm,
              }));
            }
          }
          return;
        case 'lightbox:controlled':
          if (msg.control && lightboxCtrl && !isDm) {
            lightboxCtrl.applyRemoteControl(msg.control);
          }
          return;
        case 'lightbox:closed':
          if (lightboxCtrl) {
            lightboxCtrl.close(false);
          }
          return;
        case 'lightbox:mediaData':
          if (msg.media) {
            rememberClientLightboxMedia(msg.media);
            if (pendingMediaOpenId && pendingMediaOpenId.id === msg.media.id) {
              var pendingOpen = pendingMediaOpenId;
              pendingMediaOpenId = null;
              if (pendingOpen.forceForAll && isDm) {
                forceOpenLightboxForAll(msg.media, false);
              } else if (lightboxCtrl) {
                lightboxCtrl.open(Object.assign({}, msg.media, {
                  controlledByDm: false,
                  isController: true,
                }));
              }
            }
          }
          return;
        case 'error':
          showToast(msg.message, true);
          return;
      }
      if (selectedTokenId && !getSelectedToken()) selectedTokenId = null;
      var act = getActiveToken();
      board.update({ room: state.room, tokens: state.tokens, items: state.items || [], fogItems: state.fogItems || [], obstacles: state.obstacles || [], lights: state.lights || [], obstacleHighlight: obstacleHighlight, dmVisibilityMode: dmVisibilityMode, dmFogOpacity: dmFogOpacityPct / 100, showTokenNames: showTokenNames, players: state.players, shapes: state.shapes || [], localColor: getLocalColor(), activeTokenId: act ? act.id : null, selectedTokenId: selectedTokenId });
      syncHeader();
      syncFogToolbar();
      if (msg.type === 'players:updated' || msg.type === 'room:state') {
        syncChatComposer();
        if (auth.role === 'player') {
          var meSaved = (state.players || []).find(function (p) { return p.id === auth.playerId; });
          if (meSaved && meSaved.color) P2P.savePlayerSession(auth, meSaved.color);
        }
      }
      renderMessages();
      renderRoster();
      if (dmPanelOpen) {
        var dmForm = document.getElementById('dm-board-form');
        var isEditingBoardForm = Boolean(dmForm && dmPanelTab === 'board' && (
          dmForm.contains(document.activeElement) ||
          document.querySelector('.anim-dial.is-dragging')
        ));
        if (!isEditingBoardForm) {
          renderDmDrawer();
        }
      }
      if (isDm && orderDrawerOpen && (
        msg.type === 'room:state' ||
        msg.type === 'players:updated' ||
        msg.type === 'token:created' ||
        msg.type === 'token:updated' ||
        msg.type === 'token:deleted' ||
        (msg.type === 'board:updated' && (!msg.newRoundStarted || orderKeepInitiative))
      )) {
        var ordEl = document.getElementById('order-drawer');
        if (!ordEl || !ordEl.contains(document.activeElement) || !document.activeElement || document.activeElement.tagName !== 'INPUT') {
          renderOrderDrawer();
        } else {
          var activeHighlightId = (orderTurnHighlightActive && act) ? act.id : null;
          ordEl.querySelectorAll('.order-row').forEach(function (rowEl) {
            var rid = rowEl.getAttribute('data-ord-id');
            rowEl.classList.toggle('is-active-turn', Boolean(activeHighlightId && rid === activeHighlightId));
          });
        }
      }
    });

    // Initial paint
    var act0 = getActiveToken();
    board.update({ room: state.room, tokens: state.tokens, items: state.items || [], fogItems: state.fogItems || [], obstacles: state.obstacles || [], lights: state.lights || [], obstacleHighlight: obstacleHighlight, dmVisibilityMode: dmVisibilityMode, dmFogOpacity: dmFogOpacityPct / 100, showTokenNames: showTokenNames, players: state.players, shapes: state.shapes || [], localColor: getLocalColor(), activeTokenId: act0 ? act0.id : null, selectedTokenId: null });
    syncHeader();
    syncFogToolbar();
    syncChatComposer();
    renderDiceTray();
    renderMessages();
    syncSidebar();
    syncLeftDrawerRail();
    if (ambienceCtrl && state.ambience) ambienceCtrl.applyRemoteState(state.ambience);
  }

  C.applyTheme(C.getTheme());
  if (isDmMode()) renderDmEntry(); else renderPlayerEntry();
})(window);
