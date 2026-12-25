/* Pure static UI controller for Player Portal, DM Host Portal, and Live P2P Game Room */
(function (global) {
  var C = global.VTT_CONSTANTS;
  var M = global.VTT_MAPS;
  var S = global.VTT_SOUND;
  var P2P = global.VTT_P2P;
  var BOARD = global.VTT_BOARD;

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
        if (target) target.value = dataUrl;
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

  function pasteLinkBtnHtml(btnId) {
    return '<button id="' + btnId + '" type="button" class="link-accent">Paste Link</button>';
  }

  function bindPasteLinkButton(btnId, targetInputId, onNotify) {
    var btn = document.getElementById(btnId);
    if (!btn) return;
    btn.addEventListener('click', async function () {
      var inp = document.getElementById(targetInputId);
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        if (inp) inp.focus();
        if (onNotify) onNotify('Clipboard paste unavailable — press Ctrl+V in the field.', true);
        return;
      }
      try {
        var txt = (await navigator.clipboard.readText()).trim();
        if (!txt) {
          if (onNotify) onNotify('Clipboard is empty.', true);
          return;
        }
        if (inp) inp.value = txt;
        if (onNotify) onNotify('Pasted link from clipboard', false);
      } catch (err) {
        if (inp) inp.focus();
        if (onNotify) onNotify('Clipboard access denied — press Ctrl+V in the field.', true);
      }
    });
  }

  /* ===================== PLAYER ENTRY ===================== */
  function renderPlayerEntry() {
    var root = getRoot();
    var selectedColor = C.PLAYER_COLORS[0];
    var swatches = C.PLAYER_COLORS.map(function (hex, idx) {
      return (
        '<button type="button" class="swatch js-color' +
        (idx === 0 ? ' selected' : '') +
        '" data-color="' + hex + '" style="background:' + hex + '" aria-label="Select color ' + hex + '"></button>'
      );
    }).join('');

    root.innerHTML =
      '<div class="entry-shell">' +
      '  <div class="entry-topbar">' + themeButtonHtml(true) + '</div>' +
      '  <main class="entry-main">' +
      '    <section class="entry-card">' +
      '      <div class="eyebrow">' + SVG.shield + '<span>Player Portal</span></div>' +
      '      <h1 class="entry-title">Join a Game Room</h1>' +
      '      <p class="entry-subtitle">Enter the room code from your Dungeon Master and your true name to join the game.</p>' +
      '      <div id="entry-error" class="alert-error hidden"></div>' +
      '      <form id="player-join-form" class="stack-lg" style="margin-top:22px">' +
      '        <div>' +
      '          <label class="field-label" for="room-code">Room Code</label>' +
      '          <input id="room-code" class="input mono upper" type="text" maxlength="12" required placeholder="e.g. K9X4M2" value="' + C.escapeHtml(initialRoomCode()) + '">' +
      '        </div>' +
      '        <div>' +
      '          <label class="field-label" for="player-name">Player Name</label>' +
      '          <input id="player-name" class="input" type="text" maxlength="40" required value="Adventurer">' +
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
      btn.disabled = true;
      btn.querySelector('span').textContent = 'Connecting to Room...';
      try {
        var session = await P2P.joinHostedRoom({
          roomId: code,
          playerName: name,
          role: 'player',
          color: selectedColor,
          onStatus: function (msg) { btn.querySelector('span').textContent = msg; },
        });
        renderGameRoom(session);
      } catch (err) {
        errEl.textContent = (err && err.message) || 'Could not connect to the DM host room.';
        errEl.classList.remove('hidden');
        btn.disabled = false;
        btn.querySelector('span').textContent = 'Enter Game Room';
      }
    });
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
      '            <span class="row" style="font-size:12px;font-weight:700">' + SVG.file + '<span>Initialization Text File (.txt)</span></span>' +
      '            <div class="row">' +
      '              <label class="btn sm primary" style="cursor:pointer" title="Select a .txt file (optionally together with its image files)">' + SVG.upload + '<span>Upload .txt</span><input id="dm-txt-upload" type="file" accept=".txt,text/plain,image/*" multiple class="hidden"></label>' +
      '              <label class="btn sm surface" style="cursor:pointer" title="Select a folder containing a .txt file and its images"><span>Folder</span><input id="dm-folder-upload" type="file" webkitdirectory directory multiple class="hidden"></label>' +
      '              <button id="dm-blank-btn" type="button" class="btn sm surface" title="Reset to solid background color and grid">Blank Map</button>' +
      '            </div>' +
      '          </div>' +
      '          <div class="row">' +
      '            <div class="input-with-icon">' + SVG.globe + '<input id="dm-remote-url" class="input sm mono" type="url" placeholder="Remote .txt URL (https://example.com/maps/keep.txt)"></div>' +
      '            <button id="dm-load-url" type="button" class="btn sm surface">Load URL</button>' +
      '          </div>' +
      '          <div id="dm-map-chips" class="row-wrap hidden"></div>' +
      '        </div>' +
      '        <div class="grid-2">' +
      '          <div><label class="field-label" for="dm-room-name">Room Title</label><input id="dm-room-name" class="input" type="text" maxlength="60" required value="Stone Keep Encounter"></div>' +
      '          <div><label class="field-label" for="dm-name">DM Display Name</label><input id="dm-name" class="input" type="text" maxlength="40" required value="Dungeon Master"></div>' +
      '        </div>' +
      '        <div><label class="field-label" for="dm-passcode">Co-DM Passcode (optional — auto-generated if blank)</label><input id="dm-passcode" class="input" type="password" maxlength="64" placeholder="Secret passcode if you connect a second DM device"></div>' +
      '        <div class="grid-2">' +
      '          <div><div class="row-between"><label class="field-label" for="dm-bg-url">Battlemap Link (optional — blank for solid color + grid)</label>' + uploadLinkHtml('dm-bg-upload', 'Upload') + '</div><input id="dm-bg-url" class="input mono" type="text" placeholder="URL, uploaded image, or blank for grid + color" value="' + C.escapeHtml(C.MAP_PRESETS[0].url) + '"></div>' +
      '          <div><label class="field-label" for="dm-bg-color">Background Color (when no image)</label><input id="dm-bg-color" type="color" value="#18181b" style="width:100%;height:42px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-input);cursor:pointer"></div>' +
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

    function showErr(msg) {
      if (!msg) { errEl.classList.add('hidden'); return; }
      errEl.textContent = msg;
      errEl.classList.remove('hidden');
    }

    function renderChips() {
      var customMaps = premadeMaps.filter(function (m) { return m.filename !== 'stone_keep.txt'; });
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
            if (found.bgColor) bgColorEl.value = found.bgColor;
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
        if (parsed.bgColor) bgColorEl.value = parsed.bgColor;
        if (bundled.missingNames.length) {
          showErr('Loaded ' + bundled.txtName + ', but missing local image file(s): ' + bundled.missingNames.slice(0, 6).join(', ') + '. Select them together with the .txt or use Folder.');
        }
        renderChips();
      } catch (err) {
        showErr((err && err.message) || 'Could not load map text file.');
      } finally {
        e.target.value = '';
      }
    }

    document.getElementById('dm-txt-upload').addEventListener('change', handleLocalBundleUpload);
    document.getElementById('dm-folder-upload').addEventListener('change', handleLocalBundleUpload);

    document.getElementById('dm-load-url').addEventListener('click', async function () {
      var url = document.getElementById('dm-remote-url').value.trim();
      if (!url) { showErr('Enter a remote .txt file URL first.'); return; }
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
        if (parsed.bgColor) bgColorEl.value = parsed.bgColor;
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
      var dmName = document.getElementById('dm-name').value.trim() || 'Dungeon Master';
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
    var rosterOpen = false;
    var sidebarOpen = window.innerWidth > 1024;
    var diceCounts = { 4: 0, 6: 0, 8: 0, 10: 0, 12: 0, 20: 1, 100: 0 };
    var diceMod = 0;
    var diceLabel = '';
    var diceVisibility = 'public';
    var premadeMaps = [];
    var toastTimer = null;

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

    root.innerHTML =
      '<div class="room-shell">' +
      '  <header class="room-header">' +
      '    <div class="row" style="min-width:0">' +
      '      <span id="hdr-room-name" class="room-brand"></span>' +
      '      <button id="hdr-copy-code" type="button" class="btn sm surface font-mono" title="Copy room code">' +
      '        <span id="hdr-code-text"></span><span id="hdr-copy-icon">' + SVG.copy + '</span>' +
      '      </button>' +
      '      <span id="hdr-live" class="live-badge hide-md"><span class="live-dot"></span><span id="hdr-live-text">P2P Live</span></span>' +
      '    </div>' +
      '    <div class="turn-pill hide-md">' +
      '      <span id="hdr-round" class="font-mono muted-note">Round 1</span>' +
      '      <span class="muted-note">·</span>' +
      '      <span id="hdr-turn-name" class="turn-name">No Tokens</span>' +
      (isDm ? '<button id="btn-prev-turn" type="button" class="btn ghost icon" title="Previous turn">' + SVG.left + '</button>' : '') +
      '      <button id="btn-next-turn" type="button" class="btn surface sm hidden"><span>' + (isDm ? 'Next' : 'End Turn') + '</span>' + SVG.right + '</button>' +
      (isDm ? '<button id="btn-turn-lock" type="button" class="btn ghost icon turn-lock-btn" title="Toggle turn lock">' + SVG.lock + '</button>' : '') +
      '    </div>' +
      '    <div class="row" style="flex-shrink:0">' +
      '      <div class="roster-wrap">' +
      '        <button id="btn-roster" type="button" class="btn surface">' + SVG.users + '<span id="hdr-online-count" class="font-mono">1</span></button>' +
      '        <div id="roster-popover" class="roster-popover hidden"></div>' +
      '      </div>' +
      (isDm
        ? '<button id="btn-export-txt" type="button" class="btn surface hide-sm" title="Export board setup to .txt file">' + SVG.download + '<span>Export .txt</span></button>' +
          '<button id="btn-dm-panel" type="button" class="btn surface" aria-expanded="false">' + SVG.sliders + '<span>Tools</span></button>'
        : '') +
      '      <button id="btn-toggle-sidebar" type="button" class="btn ' + (sidebarOpen ? 'primary' : 'surface') + '" title="Toggle Dice &amp; Chat panel" aria-expanded="' + (sidebarOpen ? 'true' : 'false') + '">' + SVG.chat + '<span class="hide-sm">Dice &amp; Chat</span></button>' +
      themeButtonHtml(false) +
      '      <button id="btn-mute" type="button" class="btn surface icon" aria-label="Toggle audio">' + SVG.vol + '</button>' +
      '      <button id="btn-leave" type="button" class="btn surface icon" title="Leave room">' + SVG.logout + '</button>' +
      '    </div>' +
      '  </header>' +
      '  <div class="room-body">' +
      '    <main id="board-stage" class="board-stage">' +
      '      <canvas id="board-canvas" class="board-canvas"></canvas>' +
      '      <div id="bg-warning" class="bg-warning hidden">Background URL unreachable — displaying tactical fallback grid.</div>' +
      '      <div class="mobile-turn">' +
      '        <span id="mob-round" class="font-mono muted-note">R1</span>' +
      '        <span id="mob-turn" class="turn-name" style="max-width:110px">Ready</span>' +
      '        <button id="mob-next" type="button" class="btn surface sm hidden">Next</button>' +
      '      </div>' +
      '      <div id="selected-card" class="selected-card hidden"></div>' +
      '      <div class="canvas-tools">' +
      '        <button id="tool-move" type="button" class="btn sm active-chip">Move</button>' +
      '        <button id="tool-pan" type="button" class="btn sm ghost">Pan</button>' +
      '        <button id="tool-ping" type="button" class="btn sm ghost" title="Ping map (Middle-click or Alt+Click)">Ping</button>' +
      '        <span class="tool-sep"></span>' +
      '        <button id="tool-line" type="button" class="btn sm ghost" title="Draw line" aria-label="Draw line">' + SVG.line + '</button>' +
      '        <button id="tool-circle" type="button" class="btn sm ghost" title="Draw circle" aria-label="Draw circle">' + SVG.circle + '</button>' +
      '        <button id="tool-rect" type="button" class="btn sm ghost" title="Draw rectangle" aria-label="Draw rectangle">' + SVG.rect + '</button>' +
      '        <button id="tool-clear-shapes" type="button" class="btn sm ghost" title="' + (isDm ? 'Clear all drawings on map' : 'Clear your drawings') + '">Clear</button>' +
      '        <span class="tool-sep"></span>' +
      '        <button id="zoom-out" type="button" class="btn sm ghost" aria-label="Zoom out">-</button>' +
      '        <span id="zoom-readout" class="zoom-readout font-mono">100%</span>' +
      '        <button id="zoom-in" type="button" class="btn sm ghost" aria-label="Zoom in">+</button>' +
      '        <button id="zoom-fit" type="button" class="btn sm ghost" title="Fit board to view">Fit</button>' +
      '      </div>' +
      '      <div id="room-toast" class="toast hidden"></div>' +
      '    </main>' +
      '    <aside id="sidebar" class="sidebar">' +
      '      <div class="dice-tray">' +
      '        <div class="row-between">' +
      '          <span style="font-size:13px;font-weight:700;color:var(--color-accent)">Dice Tray</span>' +
      '          <div class="seg-toggle">' +
      '            <button id="vis-public" type="button" class="active">Public</button>' +
      '            <button id="vis-secret" type="button">' + (isDm ? 'DM Only' : 'Player + DM') + '</button>' +
      '          </div>' +
      '        </div>' +
      '        <div id="dice-grid" class="dice-grid"></div>' +
      '        <div class="row">' +
      '          <input id="dice-label" class="input sm flex-1" type="text" maxlength="48" placeholder="Roll label (e.g. Stealth)">' +
      '          <button id="dice-reset" type="button" class="btn sm" title="Clear dice">Clear</button>' +
      '          <button id="dice-roll" type="button" class="btn primary sm">Roll</button>' +
      '        </div>' +
      '        <div id="dice-preview" class="muted-note font-mono" style="margin-top:8px">Queue: 1d20</div>' +
      '      </div>' +
      '      <div id="chat-feed" class="chat-feed"></div>' +
      '      <form id="chat-form" class="chat-composer">' +
      '        <input id="chat-input" class="input flex-1" type="text" maxlength="500" placeholder="Message the table...">' +
      '        <button type="submit" class="btn primary icon" aria-label="Send message">' + SVG.send + '</button>' +
      '      </form>' +
      '    </aside>' +
      '    <div id="dm-drawer" class="dm-drawer hidden"></div>' +
      '    <div id="ctx-root"></div>' +
      '  </div>' +
      '</div>';

    bindThemeButtons(root);

    function showToast(text, isErr) {
      var t = document.getElementById('room-toast');
      if (!t) return;
      t.textContent = text;
      t.className = 'toast' + (isErr ? ' error' : '');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 3500);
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

    function getSelectedToken() {
      if (!selectedTokenId) return null;
      return state.tokens.find(function (t) { return t.id === selectedTokenId; }) || null;
    }

    function exportTxtFile() {
      var txt = M.serializeMapConfigText(state.room, state.tokens, state.items || []);
      var blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var slug = (state.room.name || 'battlemap').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'battlemap';
      var a = document.createElement('a');
      a.href = url;
      a.download = slug + '.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Exported ' + slug + '.txt');
    }

    function getLocalColor() {
      var me = (state.players || []).find(function (p) { return p.id === auth.playerId; });
      return (me && me.color) || (isDm ? '#f59e0b' : '#3b82f6');
    }

    var board = BOARD.createBoardCanvas({
      canvas: document.getElementById('board-canvas'),
      container: document.getElementById('board-stage'),
      bgWarningEl: document.getElementById('bg-warning'),
      zoomEl: document.getElementById('zoom-readout'),
      room: state.room,
      tokens: state.tokens,
      items: state.items || [],
      players: state.players,
      shapes: state.shapes || [],
      localColor: getLocalColor(),
      playerId: auth.playerId,
      role: auth.role,
      onSelectToken: function (tid) {
        selectedTokenId = tid;
        syncSelectedCard();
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
      onPingMap: function (col, row) {
        sendMsg({ type: 'map:ping', col: col, row: row });
      },
      onAddShape: function (s) {
        sendMsg({ type: 'shape:add', kind: s.kind, x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 });
      },
      onDropNewToken: isDm
        ? function (payload, gx, gy) {
            if (!muted) S.playTokenMove();
            sendMsg({ type: 'token:create', token: Object.assign({}, payload, { gridX: gx, gridY: gy }) });
          }
        : null,
      onDropImageFiles: isDm ? enqueueDroppedImages : null,
      onDropImageUrls: isDm ? enqueueDroppedImageUrls : null,
      onDmContextMenu: isDm ? openDmContextMenu : null,
    });

    function syncHeader() {
      var active = getActiveToken();
      var canNext = isDm || (active && active.ownerPlayerId === auth.playerId);
      document.getElementById('hdr-room-name').textContent = state.room.name;
      document.getElementById('hdr-code-text').textContent = state.room.id;
      var liveEl = document.getElementById('hdr-live');
      liveEl.className = 'live-badge hide-md' + (peerConnected ? '' : ' off');
      document.getElementById('hdr-live-text').textContent = peerConnected ? 'P2P Live' : 'Reconnecting';
      document.getElementById('hdr-round').textContent = 'Round ' + state.room.roundNumber;
      document.getElementById('hdr-turn-name').textContent = active ? 'Turn: ' + active.name : 'No Tokens';
      document.getElementById('mob-round').textContent = 'R' + state.room.roundNumber;
      document.getElementById('mob-turn').textContent = active ? active.name : 'Ready';
      document.getElementById('btn-next-turn').classList.toggle('hidden', !(canNext && state.tokens.length));
      document.getElementById('mob-next').classList.toggle('hidden', !(canNext && state.tokens.length));
      var lockBtn = document.getElementById('btn-turn-lock');
      if (lockBtn) {
        lockBtn.innerHTML = state.room.turnLock ? SVG.lock : SVG.unlock;
        lockBtn.classList.toggle('locked', state.room.turnLock);
        lockBtn.title = state.room.turnLock ? 'Turn lock ON' : 'Turn lock OFF';
      }
      var online = state.players.filter(function (p) { return p.isOnline; }).length;
      document.getElementById('hdr-online-count').textContent = String(online);
      if (rosterOpen) renderRoster();
    }

    function syncSelectedCard() {
      var card = document.getElementById('selected-card');
      var sel = getSelectedToken();
      if (!sel) { card.classList.add('hidden'); return; }
      var owner = sel.ownerPlayerId ? state.players.find(function (p) { return p.id === sel.ownerPlayerId; }) : null;
      var dm = state.players.find(function (p) { return p.role === 'dm'; });
      var tokColor = (owner && owner.color) || (dm && dm.color) || sel.ringColor || '#f59e0b';
      card.innerHTML =
        '<img src="' + C.escapeHtml(C.resolveAssetUrl(sel.imageUrl)) + '" alt="" style="border-color:' + C.escapeHtml(tokColor) + '">' +
        '<div style="min-width:0">' +
        '  <div class="selected-title">' + C.escapeHtml(sel.name) + '</div>' +
        '  <div class="selected-sub font-mono">Cell ' + M.gridToChessCoord(sel.gridX, sel.gridY) + (sel.number !== null && sel.number !== undefined && sel.number !== '' ? ' · #' + C.escapeHtml(sel.number) : '') + (owner ? ' · ' + C.escapeHtml(owner.name) : ' · DM') + '</div>' +
        '</div>' +
        (isDm ? '<button id="sel-edit-btn" type="button" class="btn sm">Edit</button>' : '');
      card.classList.remove('hidden');
      var eb = document.getElementById('sel-edit-btn');
      if (eb) {
        eb.addEventListener('click', function () {
          dmPanelOpen = true;
          dmPanelTab = 'tokens';
          renderDmDrawer();
        });
      }
    }

    function renderRoster() {
      var pop = document.getElementById('roster-popover');
      var rows = state.players.map(function (p) {
        var colorControl = isDm
          ? '<input type="color" class="roster-color-input js-player-color" data-player-id="' + C.escapeHtml(p.id) + '" value="' + C.escapeHtml(p.color) + '" title="Change color for ' + C.escapeHtml(p.name) + '" aria-label="Change color for ' + C.escapeHtml(p.name) + '">'
          : '<span class="roster-dot" style="background:' + C.escapeHtml(p.color) + '"></span>';
        return (
          '<div class="roster-item">' +
          '  <span class="row" style="min-width:0">' + colorControl +
          '  <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + C.escapeHtml(p.name) + (p.role === 'dm' ? ' (DM)' : '') + '</span></span>' +
          '  <span class="' + (p.isOnline ? 'online-text' : 'away-text') + '">' + (p.isOnline ? 'Online' : 'Away') + '</span>' +
          '</div>'
        );
      }).join('');
      pop.innerHTML =
        '<div style="font-size:12px;font-weight:700;color:var(--color-accent)">Table Roster (' + state.players.length + ')</div>' +
        (isDm ? '<div class="muted-note" style="margin-top:2px;font-size:11px">Click a color dot to change a player\'s color</div>' : '') +
        '<div class="roster-list">' + rows + '</div>';
      if (isDm) {
        pop.querySelectorAll('.js-player-color').forEach(function (inp) {
          inp.addEventListener('change', function () {
            var pid = inp.getAttribute('data-player-id');
            sendMsg({ type: 'player:setColor', playerId: pid, color: inp.value });
          });
        });
      }
    }

    function renderDiceTray() {
      var grid = document.getElementById('dice-grid');
      var html = C.DIE_TYPES.map(function (sides) {
        var cnt = diceCounts[sides] || 0;
        return (
          '<div class="die-box' + (cnt > 0 ? ' active' : '') + '">' +
          '  <button type="button" class="die-step js-die-dec" data-sides="' + sides + '"' + (cnt === 0 ? ' disabled' : '') + '>-</button>' +
          '  <button type="button" class="die-mid js-die-inc" data-sides="' + sides + '"><span class="die-name">d' + sides + '</span><span class="die-count">' + (cnt > 0 ? '×' + cnt : '0') + '</span></button>' +
          '  <button type="button" class="die-step js-die-inc" data-sides="' + sides + '">+</button>' +
          '</div>'
        );
      }).join('');
      html += '<div class="die-box"><span class="muted-note" style="padding-left:4px">Mod</span><input id="dice-mod" class="mod-input" type="number" min="-99" max="99" value="' + diceMod + '"></div>';
      grid.innerHTML = html;

      var parts = C.DIE_TYPES.filter(function (s) { return diceCounts[s] > 0; }).map(function (s) { return diceCounts[s] + 'd' + s; });
      if (diceMod > 0) parts.push('+' + diceMod);
      if (diceMod < 0) parts.push('-' + Math.abs(diceMod));
      document.getElementById('dice-preview').textContent = 'Queue: ' + (parts.length ? parts.join(' + ').replace(' + -', ' - ') : 'No dice selected');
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
          diceCounts[s] = Math.min(30, (diceCounts[s] || 0) + 1);
          renderDiceTray();
        });
      });
      document.getElementById('dice-mod').addEventListener('input', function (e) {
        diceMod = Number(e.target.value) || 0;
        var p = C.DIE_TYPES.filter(function (s) { return diceCounts[s] > 0; }).map(function (s) { return diceCounts[s] + 'd' + s; });
        if (diceMod > 0) p.push('+' + diceMod);
        if (diceMod < 0) p.push('-' + Math.abs(diceMod));
        document.getElementById('dice-preview').textContent = 'Queue: ' + (p.length ? p.join(' + ').replace(' + -', ' - ') : 'No dice selected');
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
        var sec = m.visibility === 'dm_only';
        var inner = '';
        if (m.messageType === 'chat') {
          inner = '<p class="msg-body">' + C.escapeHtml(m.content) + '</p>';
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
        return (
          '<div class="msg-card' + (sec ? ' secret' : '') + '">' +
          '  <div class="msg-head"><div><span class="msg-author' + (m.senderRole === 'dm' ? ' dm' : '') + '">' + C.escapeHtml(m.senderName) + '</span>' +
          '  <span class="muted-note"> · ' + (m.senderRole === 'dm' ? 'DM' : 'Player') + '</span>' +
          (sec ? ' <span class="msg-secret-tag">· Secret (DM)</span>' : '') + '</div>' +
          '  <span class="muted-note font-mono">' + ts + '</span></div>' + inner + '</div>'
        );
      }).join('');
      feed.scrollTop = feed.scrollHeight;
    }

    function syncSidebar() {
      var sb = document.getElementById('sidebar');
      var btn = document.getElementById('btn-toggle-sidebar');
      var isMobile = window.innerWidth <= 1024;
      if (sb) {
        sb.classList.toggle('mobile-open', isMobile && sidebarOpen);
        sb.classList.toggle('sidebar-collapsed', !isMobile && !sidebarOpen);
      }
      if (btn) {
        btn.classList.toggle('primary', sidebarOpen);
        btn.classList.toggle('surface', !sidebarOpen);
        btn.setAttribute('aria-expanded', sidebarOpen ? 'true' : 'false');
      }
    }

    function syncDmToolsBtn() {
      var b = document.getElementById('btn-dm-panel');
      if (!b) return;
      b.classList.toggle('primary', dmPanelOpen);
      b.classList.toggle('surface', !dmPanelOpen);
      b.setAttribute('aria-expanded', dmPanelOpen ? 'true' : 'false');
    }

    function renderDmDrawer() {
      var drawer = document.getElementById('dm-drawer');
      syncDmToolsBtn();
      if (!isDm || !dmPanelOpen) { drawer.classList.add('hidden'); return; }
      drawer.classList.remove('hidden');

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
        var namesShown = state.room.showTokenNames !== false;
        bodyHtml +=
          '<div class="surface-box row-between">' +
          '  <div>' +
          '    <div style="font-size:12px;font-weight:700">Token Name Labels</div>' +
          '    <div class="muted-note">Show or hide token names on the map</div>' +
          '  </div>' +
          '  <button id="dm-toggle-names" type="button" class="btn sm' + (namesShown ? ' primary' : ' surface') + '">' + (namesShown ? 'Names: ON' : 'Names: OFF') + '</button>' +
          '</div>';
        if (sel) {
          bodyHtml +=
            '<form id="dm-edit-tok" class="surface-box stack-sm" style="border-color:var(--color-accent)">' +
            '  <div class="row-between"><strong style="font-size:13px;color:var(--color-accent)">Selected: ' + C.escapeHtml(sel.name) + '</strong>' +
            '  <button id="dm-del-tok" type="button" class="btn danger sm">' + SVG.trash + '<span>Remove</span></button></div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Name</label><input id="et-name" class="input sm" required value="' + C.escapeHtml(sel.name) + '"></div>' +
            '    <div><label class="field-label muted">Type</label><select id="et-type" class="select sm"><option value="player"' + (sel.tokenType !== 'monster' ? ' selected' : '') + '>Player</option><option value="monster"' + (sel.tokenType === 'monster' ? ' selected' : '') + '>Monster</option></select></div>' +
            '  </div>' +
            '  <div><label class="field-label muted">Assigned Player</label><select id="et-owner" class="select sm">' + ownerOpts(sel.ownerPlayerId) + '</select></div>' +
            '  <div><div class="row-between"><label class="field-label muted">Token Image URL</label><span class="row">' + pasteLinkBtnHtml('et-url-paste') + uploadLinkHtml('et-url-upload', 'Upload') + '</span></div><input id="et-url" class="input sm mono" required value="' + C.escapeHtml(sel.imageUrl) + '"></div>' +
            '  <div class="grid-3">' +
            '    <div><label class="field-label muted">Cell</label><input id="et-coord" class="input sm mono upper" value="' + M.gridToChessCoord(sel.gridX, sel.gridY) + '"></div>' +
            '    <div><label class="field-label muted">Number (opt)</label><input id="et-num" class="input sm mono" type="number" step="any" placeholder="—" value="' + (sel.number !== null && sel.number !== undefined ? C.escapeHtml(sel.number) : '') + '"></div>' +
            '    <div><label class="field-label muted">Size</label><select id="et-size" class="select sm mono">' +
                 [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (sel.sizeCells === n ? ' selected' : '') + '>' + n + '×' + n + '</option>'; }).join('') +
            '    </select></div>' +
            '  </div>' +
            '  <div class="row-between"><input id="et-color" type="color" value="' + C.escapeHtml(sel.ringColor) + '" style="width:42px;height:28px;border:none;background:none;cursor:pointer">' +
            '  <button type="submit" class="btn primary sm">Apply Changes</button></div>' +
            '</form>';
        }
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
          '    <div><label class="field-label muted">Type</label><select id="nt-type" class="select sm"><option value="player">Player</option><option value="monster">Monster</option></select></div>' +
          '  </div>' +
          '  <div><label class="field-label muted">Assign Owner</label><select id="nt-owner" class="select sm">' + ownerOpts('') + '</select></div>' +
          '  <div><div class="row-between"><label class="field-label muted">Token Image URL</label><span class="row">' + pasteLinkBtnHtml('nt-url-paste') + uploadLinkHtml('nt-url-upload', 'Upload') + '</span></div><input id="nt-url" class="input sm mono" required placeholder="https://example.com/token.png or Upload"></div>' +
          '  <div class="grid-3">' +
          '    <div><label class="field-label muted">Location</label><input id="nt-coord" class="input sm mono upper" required value="A1"></div>' +
          '    <div><label class="field-label muted">Number (opt)</label><input id="nt-num" class="input sm mono" type="number" step="any" placeholder="—"></div>' +
          '    <div><label class="field-label muted">Size</label><select id="nt-size" class="select sm mono"><option value="1">1×1</option><option value="2">2×2</option><option value="3">3×3</option><option value="4">4×4</option></select></div>' +
          '  </div>' +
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
                return (
                  '<div class="map-item" style="gap:8px">' +
                  '  <div style="min-width:0;flex:1">' +
                  '    <div class="row" style="gap:6px"><span class="font-mono" style="font-size:10px;font-weight:700;color:' + badgeColor + '">[' + badge + ']</span>' +
                  '    <span style="font-size:12px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + C.escapeHtml(it.name) + '</span></div>' +
                  '    <div class="muted-note font-mono">' + M.gridToChessCoord(it.gridX, it.gridY) + ' · ' + (it.widthCells || 1) + '×' + (it.heightCells || 1) + '</div>' +
                  '  </div>' +
                  '  <div class="row" style="gap:4px;flex-shrink:0">' +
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
          '  <div><div class="row-between"><label class="field-label muted">Image URL</label><span class="row">' + pasteLinkBtnHtml('ni-url-paste') + uploadLinkHtml('ni-url-upload', 'Upload') + '</span></div><input id="ni-url" class="input sm mono" required placeholder="https://example.com/item.png or Upload"></div>' +
          '  <div class="grid-3">' +
          '    <div><label class="field-label muted">Location</label><input id="ni-coord" class="input sm mono upper" required value="A1"></div>' +
          '    <div><label class="field-label muted">Width (1–12)</label><input id="ni-w" class="input sm mono" type="number" min="1" max="12" value="2"></div>' +
          '    <div><label class="field-label muted">Height (1–12)</label><input id="ni-h" class="input sm mono" type="number" min="1" max="12" value="2"></div>' +
          '  </div>' +
          '  <div><label class="field-label muted">Notes (optional)</label><input id="ni-notes" class="input sm" placeholder="e.g. Blocks view from above"></div>' +
          '  <button type="submit" class="btn primary sm">Place Map Item</button>' +
          '</form>';
      } else if (dmPanelTab === 'board') {
        bodyHtml =
          '<form id="dm-board-form" class="stack-md">' +
          '  <div><label class="field-label">Room Name</label><input id="bd-name" class="input" required value="' + C.escapeHtml(state.room.name) + '"></div>' +
          '  <div><div class="row-between"><label class="field-label">Battlemap Link</label><span class="row"><button id="bd-paste-bg" type="button" class="link-accent">Paste Link</button>' + uploadLinkHtml('bd-url-upload', 'Upload') + '<button id="bd-clear-bg" type="button" class="link-accent">No Image</button></span></div>' +
          '  <input id="bd-url" class="input mono" placeholder="URL, uploaded image, or blank for grid + color" value="' + C.escapeHtml(state.room.bgImageUrl) + '"></div>' +
          '  <div class="grid-3">' +
          '    <div><label class="field-label muted">Columns (A..)</label><input id="bd-cols" class="input mono" type="number" min="4" max="52" value="' + state.room.gridCols + '"></div>' +
          '    <div><label class="field-label muted">Lines (1..)</label><input id="bd-rows" class="input mono" type="number" min="4" max="40" value="' + state.room.gridRows + '"></div>' +
          '    <div><label class="field-label muted">Square DPI</label><input id="bd-dpi" class="input mono" type="number" min="28" max="160" value="' + state.room.cellSize + '"></div>' +
          '  </div>' +
          '  <div class="grid-3">' +
          '    <div><label class="field-label muted">Background</label><input id="bd-bg-color" type="color" value="' + C.escapeHtml(state.room.bgColor || '#18181b') + '" style="width:100%;height:34px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-input)"></div>' +
          '    <div><label class="field-label muted">Grid Color</label><input id="bd-color" type="color" value="' + C.escapeHtml(state.room.gridColor) + '" style="width:100%;height:34px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-input)"></div>' +
          '    <div><label class="field-label muted">Opacity (' + Math.round(state.room.gridOpacity * 100) + '%)</label><input id="bd-opacity" type="range" min="0" max="0.85" step="0.05" value="' + state.room.gridOpacity + '" style="width:100%;margin-top:8px"></div>' +
          '  </div>' +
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
          '  <div class="row"><input id="bj-remote" class="input sm mono flex-1" type="url" placeholder="https://example.com/map.txt"><button id="bj-remote-btn" type="button" class="btn sm">Jump URL</button></div>' +
          '  <div class="row" style="gap:6px"><label class="btn sm flex-1" style="cursor:pointer" title="Select .txt file (optionally with local images)">' + SVG.upload + '<span>Upload .txt</span><input id="bj-upload" type="file" accept=".txt,text/plain,image/*" multiple class="hidden"></label>' +
          '  <label class="btn sm surface" style="cursor:pointer" title="Select folder with .txt and images"><span>Folder</span><input id="bj-folder-upload" type="file" webkitdirectory directory multiple class="hidden"></label></div>' +
          '  <form id="dm-jump-form" class="stack-sm" style="padding-top:6px">' +
          '    <input id="bj-name" class="input sm" required placeholder="New map title" value="' + C.escapeHtml(state.room.name) + '">' +
          '    <div class="row" style="gap:6px"><input id="bj-url" class="input sm mono flex-1" placeholder="Image URL (optional)" value="' + C.escapeHtml(state.room.bgImageUrl) + '"><label class="btn sm surface" style="cursor:pointer" title="Upload image from PC">' + SVG.upload + '<input id="bj-url-upload" type="file" accept="image/*" class="hidden"></label></div>' +
          '    <div class="row-between"><span class="muted-note">Background Color</span><input id="bj-bg-color" type="color" value="' + C.escapeHtml(state.room.bgColor || '#18181b') + '" style="width:56px;height:28px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-input)"></div>' +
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
        var currentTxt = M.serializeMapConfigText(state.room, state.tokens, state.items || []);
        bodyHtml =
          '<div class="stack-sm"><strong style="font-size:13px;color:var(--color-accent)">Export Current Setup</strong>' +
          '  <div class="row"><button id="tf-dl" type="button" class="btn primary sm">' + SVG.download + '<span>Download .txt</span></button>' +
          '  <button id="tf-copy" type="button" class="btn sm">' + SVG.copy + '<span>Copy Text</span></button></div></div>' +
          '<div class="divider-top stack-sm"><div class="row-between"><strong style="font-size:13px;color:var(--color-accent)">Load Remote .txt URL</strong>' + pasteLinkBtnHtml('tf-remote-paste') + '</div>' +
          '  <div class="row"><input id="tf-remote" class="input sm mono flex-1" type="url" placeholder="https://example.com/map.txt">' +
          '  <button id="tf-remote-btn" type="button" class="btn sm">Load URL</button></div></div>' +
          '<div class="divider-top stack-sm"><div class="row-between" style="flex-wrap:wrap;gap:6px"><strong style="font-size:13px;color:var(--color-accent)">Load or Edit .txt Data</strong>' +
          '  <div class="row" style="gap:6px"><label class="btn sm" style="cursor:pointer" title="Select .txt file (optionally with local images)">' + SVG.upload + '<span>Upload .txt</span><input id="tf-upload" type="file" accept=".txt,text/plain,image/*" multiple class="hidden"></label>' +
          '  <label class="btn sm surface" style="cursor:pointer" title="Select folder with .txt and images"><span>Folder</span><input id="tf-folder-upload" type="file" webkitdirectory directory multiple class="hidden"></label></div></div>' +
          '  <textarea id="tf-draft" class="textarea sm mono" rows="10" spellcheck="false">' + C.escapeHtml(currentTxt) + '</textarea>' +
          '  <button id="tf-apply" type="button" class="btn primary lg">Apply Text Config to Board</button></div>';
      }

      drawer.innerHTML =
        '<div class="dm-drawer-head">' +
        '  <div><div class="font-display" style="font-size:17px;font-weight:700;color:var(--color-accent)">DM Manager</div>' +
        (auth.dmPasscode ? '<div class="muted-note font-mono">Co-DM Passcode: <strong style="color:var(--color-font)">' + C.escapeHtml(auth.dmPasscode) + '</strong></div>' : '') +
        '  </div><button id="dm-drawer-close" type="button" class="btn ghost icon">' + SVG.x + '</button></div>' +
        '<div class="dm-drawer-tabs"><div class="tabs-grid">' +
        '  <button type="button" class="tab-btn js-dm-tab' + (dmPanelTab === 'tokens' ? ' active' : '') + '" data-tab="tokens">Tokens (' + state.tokens.length + ')</button>' +
        '  <button type="button" class="tab-btn js-dm-tab' + (dmPanelTab === 'items' ? ' active' : '') + '" data-tab="items">Items (' + (state.items || []).length + ')</button>' +
        '  <button type="button" class="tab-btn js-dm-tab' + (dmPanelTab === 'board' ? ' active' : '') + '" data-tab="board">Grid &amp; Map</button>' +
        '  <button type="button" class="tab-btn js-dm-tab' + (dmPanelTab === 'textfile' ? ' active' : '') + '" data-tab="textfile">Text (.txt)</button>' +
        '</div></div>' +
        '<div class="dm-drawer-body">' + bodyHtml + '</div>';

      document.getElementById('dm-drawer-close').addEventListener('click', function () {
        dmPanelOpen = false;
        drawer.classList.add('hidden');
        syncDmToolsBtn();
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
        var toggleNamesBtn = document.getElementById('dm-toggle-names');
        if (toggleNamesBtn) {
          toggleNamesBtn.addEventListener('click', function () {
            sendMsg({
              type: 'board:update',
              patch: { showTokenNames: !(state.room.showTokenNames !== false) },
            });
          });
        }
        bindPasteLinkButton('nt-url-paste', 'nt-url', showToast);
        bindImageUploadInput('nt-url-upload', 'nt-url', 'token', showToast);
        var editForm = document.getElementById('dm-edit-tok');
        if (editForm && sel) {
          bindPasteLinkButton('et-url-paste', 'et-url', showToast);
          bindImageUploadInput('et-url-upload', 'et-url', 'token', showToast);
          document.getElementById('dm-del-tok').addEventListener('click', function () {
            sendMsg({ type: 'token:delete', tokenId: sel.id });
          });
          editForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var sz = Number(document.getElementById('et-size').value) || 1;
            var pos = M.chessCoordToGrid(document.getElementById('et-coord').value, Math.max(1, state.room.gridCols - sz + 1), Math.max(1, state.room.gridRows - sz + 1));
            sendMsg({
              type: 'token:update',
              tokenId: sel.id,
              patch: {
                name: document.getElementById('et-name').value.trim(),
                tokenType: document.getElementById('et-type').value === 'monster' ? 'monster' : 'player',
                imageUrl: document.getElementById('et-url').value.trim(),
                ownerPlayerId: document.getElementById('et-owner').value || null,
                ringColor: document.getElementById('et-color').value,
                sizeCells: sz,
                gridX: pos.gridX,
                gridY: pos.gridY,
                number: document.getElementById('et-num').value.trim() === '' ? null : Number(document.getElementById('et-num').value),
              },
            });
          });
        }
        drawer.querySelectorAll('.js-preset-tok').forEach(function (btn) {
          var p = C.TOKEN_PRESETS[Number(btn.getAttribute('data-idx'))];
          btn.addEventListener('click', function () {
            document.getElementById('nt-url').value = p.url;
            document.getElementById('nt-color').value = p.defaultColor;
          });
          btn.addEventListener('dragstart', function (e) {
            var payload = { name: p.label, imageUrl: p.url, sizeCells: 1, ownerPlayerId: null, ringColor: p.defaultColor, number: null, notes: '' };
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
            var rawNum = document.getElementById('nt-num').value.trim();
            var payload = {
              name: document.getElementById('nt-name').value.trim() || 'Token',
              tokenType: document.getElementById('nt-type').value === 'monster' ? 'monster' : 'player',
              imageUrl: dragUrl,
              sizeCells: Math.max(1, Math.min(4, Number(document.getElementById('nt-size').value) || 1)),
              ownerPlayerId: document.getElementById('nt-owner').value || null,
              ringColor: document.getElementById('nt-color').value,
              number: rawNum === '' ? null : Number(rawNum),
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
          var rawNum = document.getElementById('nt-num').value.trim();
          var pos = M.chessCoordToGrid(document.getElementById('nt-coord').value, Math.max(1, state.room.gridCols - sz + 1), Math.max(1, state.room.gridRows - sz + 1));
          sendMsg({
            type: 'token:create',
            token: {
              name: document.getElementById('nt-name').value.trim(),
              tokenType: document.getElementById('nt-type').value === 'monster' ? 'monster' : 'player',
              imageUrl: document.getElementById('nt-url').value.trim(),
              gridX: pos.gridX, gridY: pos.gridY, sizeCells: sz,
              ownerPlayerId: document.getElementById('nt-owner').value || null,
              ringColor: document.getElementById('nt-color').value,
              number: rawNum === '' ? null : Number(rawNum),
              notes: '',
            },
          });
        });
      } else if (dmPanelTab === 'items') {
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
        bindPasteLinkButton('ni-url-paste', 'ni-url', showToast);
        bindImageUploadInput('ni-url-upload', 'ni-url', 'item', showToast);
        document.getElementById('dm-new-item').addEventListener('submit', function (e) {
          e.preventDefault();
          var iw = Math.max(1, Math.min(12, Math.round(Number(document.getElementById('ni-w').value) || 1)));
          var ih = Math.max(1, Math.min(12, Math.round(Number(document.getElementById('ni-h').value) || 1)));
          var ipos = M.chessCoordToGrid(document.getElementById('ni-coord').value, Math.max(1, state.room.gridCols - iw + 1), Math.max(1, state.room.gridRows - ih + 1));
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
              notes: document.getElementById('ni-notes').value.trim(),
            },
          });
        });
      } else if (dmPanelTab === 'board') {
        bindImageUploadInput('bd-url-upload', 'bd-url', 'bg', showToast);
        bindPasteLinkButton('bd-paste-bg', 'bd-url', showToast);
        document.getElementById('bd-clear-bg').addEventListener('click', function () {
          document.getElementById('bd-url').value = '';
        });
        document.getElementById('dm-board-form').addEventListener('submit', function (e) {
          e.preventDefault();
          sendMsg({
            type: 'board:update',
            patch: {
              name: document.getElementById('bd-name').value.trim(),
              bgImageUrl: document.getElementById('bd-url').value.trim(),
              bgColor: document.getElementById('bd-bg-color').value,
              gridCols: Number(document.getElementById('bd-cols').value),
              gridRows: Number(document.getElementById('bd-rows').value),
              cellSize: Number(document.getElementById('bd-dpi').value),
              gridColor: document.getElementById('bd-color').value,
              gridOpacity: Number(document.getElementById('bd-opacity').value),
            },
          });
        });
        drawer.querySelectorAll('.js-board-jumpfile').forEach(function (b) {
          b.addEventListener('click', function () {
            sendMsg({ type: 'board:loadText', mapFilename: b.getAttribute('data-file') });
          });
        });
        document.getElementById('bj-remote-btn').addEventListener('click', function () {
          var url = document.getElementById('bj-remote').value.trim();
          if (url) sendMsg({ type: 'board:loadText', configUrl: url });
        });
        bindImageUploadInput('bj-url-upload', 'bj-url', 'bg', showToast);
        async function handleBjBundle(e) {
          var files = e.target.files;
          if (!files || !files.length) return;
          try {
            var bundled = await M.bundleTxtWithLocalFiles(files);
            sendMsg({ type: 'board:loadText', configText: bundled.configText });
            if (bundled.missingNames.length) {
              showToast('Missing image(s): ' + bundled.missingNames.slice(0, 4).join(', '), true);
            } else if (bundled.replacedCount > 0) {
              showToast('Loaded ' + bundled.txtName + ' with ' + bundled.replacedCount + ' local image(s)');
            }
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
          showToast('Copied map .txt config');
        });
        bindPasteLinkButton('tf-remote-paste', 'tf-remote', showToast);
        document.getElementById('tf-remote-btn').addEventListener('click', function () {
          var url = document.getElementById('tf-remote').value.trim();
          if (url) sendMsg({ type: 'board:loadText', configUrl: url });
        });
        async function handleTfBundle(e) {
          var files = e.target.files;
          if (!files || !files.length) return;
          try {
            var bundled = await M.bundleTxtWithLocalFiles(files);
            document.getElementById('tf-draft').value = bundled.configText;
            sendMsg({ type: 'board:loadText', configText: bundled.configText });
            if (bundled.missingNames.length) {
              showToast('Missing image(s): ' + bundled.missingNames.slice(0, 4).join(', '), true);
            } else if (bundled.replacedCount > 0) {
              showToast('Loaded ' + bundled.txtName + ' with ' + bundled.replacedCount + ' local image(s)');
            }
          } catch (err) {
            showToast((err && err.message) || 'Could not load map file.', true);
          } finally {
            e.target.value = '';
          }
        }
        document.getElementById('tf-upload').addEventListener('change', handleTfBundle);
        document.getElementById('tf-folder-upload').addEventListener('change', handleTfBundle);
        document.getElementById('tf-apply').addEventListener('click', function () {
          sendMsg({ type: 'board:loadText', configText: document.getElementById('tf-draft').value });
        });
      }
    }

    function openDmContextMenu(ctx) {
      var ctxRoot = document.getElementById('ctx-root');
      var view = ctx.initialView || 'menu';
      var assignTokenId = (ctx.token && ctx.token.id) || (state.tokens[0] && state.tokens[0].id) || '';
      var editingItemId = (ctx.item && ctx.item.id) || '';
      var coord = M.gridToChessCoord(ctx.gridX, ctx.gridY);

      function getEditingItem() {
        if (!editingItemId) return null;
        return (state.items || []).find(function (it) { return it.id === editingItemId; }) || ctx.item || null;
      }

      function close() {
        ctxRoot.innerHTML = '';
        board.update({ selectedItemId: null });
      }

      function draw() {
        var menuW = view === 'menu' ? 300 : 370;
        var estH = view === 'menu' ? 370 : 500;
        var left = Math.max(12, Math.min(ctx.clientX, window.innerWidth - menuW - 12));
        var top = Math.max(12, Math.min(ctx.clientY, window.innerHeight - estH - 12));
        var editIt = view === 'itemEdit' ? getEditingItem() : null;
        var title = view === 'menu' ? (ctx.token ? ctx.token.name : (ctx.item ? ctx.item.name : 'Square ' + coord))
          : view === 'itemEdit' ? ('Item Edit' + (editIt ? ': ' + editIt.name : ''))
          : view === 'itemImport' ? 'Add Map Item at ' + coord
          : view === 'import' ? 'Import Token at ' + coord
          : 'Assign Token Control';

        if (view === 'itemEdit' && editIt) {
          board.update({ selectedItemId: editIt.id });
        } else {
          board.update({ selectedItemId: null });
        }

        var body = '';
        if (view === 'menu') {
          body =
            (ctx.item
              ? '<button type="button" class="ctx-action js-cv" data-v="itemEdit">' + SVG.sliders + '<div><div style="font-size:12px;font-weight:700">Item Edit</div><div class="muted-note">' + C.escapeHtml(ctx.item.name) + ' · ' + (ctx.item.layer === 'sky' ? 'SKY' : 'FLOOR') + ' · ' + (ctx.item.widthCells || 1) + '×' + (ctx.item.heightCells || 1) + '</div></div></button>'
              : '') +
            '<button type="button" class="ctx-action js-cv" data-v="import">' + SVG.plus + '<div><div style="font-size:12px;font-weight:700">Import Token at ' + coord + '</div><div class="muted-note">Scaled to map DPI (' + state.room.cellSize + ' px/sq)</div></div></button>' +
            '<button type="button" class="ctx-action js-cv" data-v="itemImport">' + SVG.plus + '<div><div style="font-size:12px;font-weight:700">Add Map Item at ' + coord + '</div><div class="muted-note">Floor (behind) or Sky (over tokens)</div></div></button>' +
            '<button type="button" class="ctx-action js-cv" data-v="assign">' + SVG.users + '<div><div style="font-size:12px;font-weight:700">Assign Token Control to Player</div><div class="muted-note">' + (ctx.token ? 'Target: ' + C.escapeHtml(ctx.token.name) : state.tokens.length + ' tokens on board') + '</div></div></button>' +
            (ctx.token ? '<button type="button" id="ctx-del" class="ctx-action danger">' + SVG.trash + '<span style="font-size:12px;font-weight:700">Remove ' + C.escapeHtml(ctx.token.name) + '</span></button>' : '');
        } else if (view === 'itemEdit' && editIt) {
          body =
            '<form id="ctx-item-edit-form" class="stack-sm">' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Item Name</label><input id="ie-name" class="input sm" required value="' + C.escapeHtml(editIt.name) + '"></div>' +
            '    <div><label class="field-label muted">Layer</label><select id="ie-layer" class="select sm"><option value="floor"' + (editIt.layer !== 'sky' ? ' selected' : '') + '>Floor (behind tokens)</option><option value="sky"' + (editIt.layer === 'sky' ? ' selected' : '') + '>Sky (over tokens)</option></select></div>' +
            '  </div>' +
            '  <div><div class="row-between"><label class="field-label muted">Image URL</label>' + uploadLinkHtml('ie-url-upload', 'Upload') + '</div><input id="ie-url" class="input sm mono" required value="' + C.escapeHtml(editIt.imageUrl) + '"></div>' +
            '  <div class="grid-3">' +
            '    <div><label class="field-label muted">Location</label><input id="ie-coord" class="input sm mono upper" required value="' + M.gridToChessCoord(editIt.gridX, editIt.gridY) + '"></div>' +
            '    <div><label class="field-label muted">Width (1–12)</label><input id="ie-w" class="input sm mono" type="number" min="1" max="12" value="' + (editIt.widthCells || 1) + '"></div>' +
            '    <div><label class="field-label muted">Height (1–12)</label><input id="ie-h" class="input sm mono" type="number" min="1" max="12" value="' + (editIt.heightCells || 1) + '"></div>' +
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
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Width (1–12)</label><input id="cii-w" class="input sm mono" type="number" min="1" max="12" value="2"></div>' +
            '    <div><label class="field-label muted">Height (1–12)</label><input id="cii-h" class="input sm mono" type="number" min="1" max="12" value="2"></div>' +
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
            '    <div><label class="field-label muted">Type</label><select id="ci-type" class="select sm"><option value="player">Player</option><option value="monster">Monster</option></select></div>' +
            '  </div>' +
            '  <div><label class="field-label muted">Assign Control</label><select id="ci-owner" class="select sm"><option value="">DM Controlled</option>' +
                 state.players.map(function (p) { return '<option value="' + C.escapeHtml(p.id) + '">' + C.escapeHtml(p.name) + '</option>'; }).join('') + '</select></div>' +
            '  <div><div class="row-between"><label class="field-label muted">Token Image URL</label>' + uploadLinkHtml('ci-url-upload', 'Upload') + '</div><input id="ci-url" class="input sm mono" required placeholder="https://example.com/token.png or Upload"></div>' +
            '  <div class="grid-2">' +
            '    <div><label class="field-label muted">Size (@ ' + state.room.cellSize + ' DPI)</label><select id="ci-size" class="select sm mono"><option value="1">1×1</option><option value="2">2×2</option><option value="3">3×3</option><option value="4">4×4</option></select></div>' +
            '    <div><label class="field-label muted">Number (optional)</label><input id="ci-num" class="input sm mono" type="number" step="any" placeholder="—"></div>' +
            '  </div>' +
            '  <div class="row-between"><input id="ci-color" type="color" value="#f59e0b" style="width:40px;height:28px;border:none;background:none">' +
            '  <button type="submit" class="btn primary sm">Place at ' + coord + '</button></div>' +
            '</form>';
        } else if (view === 'assign') {
          var target = state.tokens.find(function (t) { return t.id === assignTokenId; });
          body = !state.tokens.length
            ? '<div class="muted-note" style="padding:12px;text-align:center">No tokens on the board yet.</div>'
            : '<div class="stack-sm"><select id="ca-tok" class="select sm">' +
                state.tokens.map(function (t) { return '<option value="' + C.escapeHtml(t.id) + '"' + (t.id === assignTokenId ? ' selected' : '') + '>' + C.escapeHtml(t.name) + ' (' + M.gridToChessCoord(t.gridX, t.gridY) + ')</option>'; }).join('') +
              '</select>' +
              '<button type="button" class="assign-row js-assign' + (target && target.ownerPlayerId === null ? ' active' : '') + '" data-owner=""><span>DM Controlled (Default)</span>' + (target && target.ownerPlayerId === null ? SVG.check : '') + '</button>' +
              state.players.map(function (p) {
                var act = target && target.ownerPlayerId === p.id;
                return '<button type="button" class="assign-row js-assign' + (act ? ' active' : '') + '" data-owner="' + C.escapeHtml(p.id) + '"><span class="row"><span class="roster-dot" style="background:' + C.escapeHtml(p.color) + '"></span>' + C.escapeHtml(p.name) + '</span>' + (act ? SVG.check : '') + '</button>';
              }).join('') + '</div>';
        }

        ctxRoot.innerHTML =
          '<div id="ctx-bg" class="ctx-backdrop">' +
          '  <div class="ctx-menu" style="left:' + left + 'px;top:' + top + 'px;width:' + Math.min(menuW, window.innerWidth - 24) + 'px">' +
          '    <div class="ctx-head">' +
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
          var del = document.getElementById('ctx-del');
          if (del) del.addEventListener('click', function () { sendMsg({ type: 'token:delete', tokenId: ctx.token.id }); close(); });
        } else if (view === 'itemEdit' && editIt) {
          bindImageUploadInput('ie-url-upload', 'ie-url', 'item', showToast);
          ctxRoot.querySelectorAll('.js-ie-nudge').forEach(function (nb) {
            nb.addEventListener('click', function () {
              var cur = getEditingItem();
              if (!cur) return;
              var dx = Number(nb.getAttribute('data-dx')) || 0;
              var dy = Number(nb.getAttribute('data-dy')) || 0;
              var iw = Math.max(1, Math.min(12, Math.round(Number(document.getElementById('ie-w').value) || cur.widthCells || 1)));
              var ih = Math.max(1, Math.min(12, Math.round(Number(document.getElementById('ie-h').value) || cur.heightCells || 1)));
              var nx = Math.max(0, Math.min(Math.max(0, state.room.gridCols - iw), cur.gridX + dx));
              var ny = Math.max(0, Math.min(Math.max(0, state.room.gridRows - ih), cur.gridY + dy));
              document.getElementById('ie-coord').value = M.gridToChessCoord(nx, ny);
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
            var ipos = M.chessCoordToGrid(document.getElementById('ie-coord').value, Math.max(1, state.room.gridCols - iw + 1), Math.max(1, state.room.gridRows - ih + 1));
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
                notes: document.getElementById('ie-notes').value.trim(),
              },
            });
            close();
          });
        } else if (view === 'itemImport') {
          bindImageUploadInput('cii-url-upload', 'cii-url', 'item', showToast);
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
                gridX: Math.min(ctx.gridX, Math.max(0, state.room.gridCols - iw)),
                gridY: Math.min(ctx.gridY, Math.max(0, state.room.gridRows - ih)),
                widthCells: iw,
                heightCells: ih,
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
            var rawNum = document.getElementById('ci-num').value.trim();
            sendMsg({
              type: 'token:create',
              token: {
                name: document.getElementById('ci-name').value.trim() || 'New Token',
                tokenType: document.getElementById('ci-type').value === 'monster' ? 'monster' : 'player',
                imageUrl: document.getElementById('ci-url').value.trim(),
                gridX: Math.min(ctx.gridX, Math.max(0, state.room.gridCols - sz)),
                gridY: Math.min(ctx.gridY, Math.max(0, state.room.gridRows - sz)),
                sizeCells: sz,
                ownerPlayerId: document.getElementById('ci-owner').value || null,
                ringColor: document.getElementById('ci-color').value,
                number: rawNum === '' ? null : Number(rawNum),
                notes: '',
              },
            });
            close();
          });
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
      var coord = M.gridToChessCoord(entry.gridX, entry.gridY);
      var natW = meta.width || 0;
      var natH = meta.height || 0;
      var estCols = natW ? Math.max(4, Math.min(52, Math.round(natW / dpi))) : state.room.gridCols;
      var estRows = natH ? Math.max(4, Math.min(40, Math.round(natH / dpi))) : state.room.gridRows;
      var estItemW = natW ? Math.max(1, Math.min(12, Math.round(natW / dpi))) : 2;
      var estItemH = natH ? Math.max(1, Math.min(12, Math.round(natH / dpi))) : 2;
      var selectedType = (natW && natH && Math.min(natW, natH) >= dpi * 8) ? 'map' : 'player';
      var draftName = baseName;
      var tokSize = 1;
      var itemW = estItemW;
      var itemH = estItemH;
      var mapCols = estCols;
      var mapRows = estRows;
      var ownerId = '';
      var tokNum = '';
      var itemNotes = '';
      var tokColor = '#f59e0b';

      var onKeyDown = function (ev) {
        if (ev.key === 'Escape') closeModal(false);
      };
      window.addEventListener('keydown', onKeyDown);

      function closeModal(keepQueue) {
        window.removeEventListener('keydown', onKeyDown);
        ctxRoot.innerHTML = '';
        if (keepQueue) {
          processNextDropImage();
        } else {
          dropQueue = [];
          dropModalOpen = false;
        }
      }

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
        var d = computeTargetDims();
        if (isUrlEntry) {
          el.textContent = d.sqW + '×' + d.sqH + ' sq @ ' + dpi + ' DPI (linked via external URL)';
          return;
        }
        var note = (d.rawW !== d.pxW || d.rawH !== d.pxH) ? ' (capped to ' + d.pxW + '×' + d.pxH + ' px)' : '';
        el.textContent = d.sqW + '×' + d.sqH + ' sq → ' + d.rawW + '×' + d.rawH + ' px @ ' + dpi + ' DPI' + note;
      }

      function renderModal() {
        var menuW = 390;
        var estH = 490;
        var left = Math.max(12, Math.min(entry.clientX || (window.innerWidth / 2 - menuW / 2), window.innerWidth - menuW - 12));
        var top = Math.max(12, Math.min(entry.clientY || 90, window.innerHeight - estH - 12));
        var isToken = selectedType === 'player' || selectedType === 'monster';
        var isItem = selectedType === 'floor' || selectedType === 'sky';
        var isMap = selectedType === 'map';

        var sizeFields = '';
        if (isMap) {
          sizeFields =
            '<div class="grid-2">' +
            '  <div><label class="field-label muted">Width (Columns, 4–52)</label><input id="di-map-w" class="input sm mono" type="number" min="4" max="52" value="' + mapCols + '"></div>' +
            '  <div><label class="field-label muted">Height (Rows, 4–40)</label><input id="di-map-h" class="input sm mono" type="number" min="4" max="40" value="' + mapRows + '"></div>' +
            '</div>';
        } else if (isItem) {
          sizeFields =
            '<div class="grid-2">' +
            '  <div><label class="field-label muted">Width (Squares, 1–12)</label><input id="di-item-w" class="input sm mono" type="number" min="1" max="12" value="' + itemW + '"></div>' +
            '  <div><label class="field-label muted">Height (Squares, 1–12)</label><input id="di-item-h" class="input sm mono" type="number" min="1" max="12" value="' + itemH + '"></div>' +
            '</div>' +
            '<div><label class="field-label muted">Notes (optional)</label><input id="di-notes" class="input sm" value="' + C.escapeHtml(itemNotes) + '" placeholder="Optional description"></div>';
        } else {
          sizeFields =
            '<div class="grid-2">' +
            '  <div><label class="field-label muted">Size (Squares)</label><select id="di-tok-size" class="select sm mono">' +
                 [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (tokSize === n ? ' selected' : '') + '>' + n + '×' + n + '</option>'; }).join('') +
            '  </select></div>' +
            '  <div><label class="field-label muted">Number (optional)</label><input id="di-tok-num" class="input sm mono" type="number" step="any" placeholder="—" value="' + C.escapeHtml(tokNum) + '"></div>' +
            '</div>' +
            '<div class="grid-2">' +
            '  <div><label class="field-label muted">Assign Control</label><select id="di-owner" class="select sm"><option value="">DM Controlled</option>' +
                 state.players.map(function (p) { return '<option value="' + C.escapeHtml(p.id) + '"' + (ownerId === p.id ? ' selected' : '') + '>' + C.escapeHtml(p.name) + '</option>'; }).join('') +
            '  </select></div>' +
            '  <div><label class="field-label muted">Ring Color</label><input id="di-color" type="color" value="' + C.escapeHtml(tokColor) + '" style="width:100%;height:34px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-input);cursor:pointer"></div>' +
            '</div>';
        }

        var remaining = dropQueue.length;
        ctxRoot.innerHTML =
          '<div id="di-bg" class="ctx-backdrop">' +
          '  <div class="ctx-menu" style="left:' + left + 'px;top:' + top + 'px;width:' + Math.min(menuW, window.innerWidth - 24) + 'px">' +
          '    <div class="ctx-head">' +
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
          '            <option value="monster"' + (selectedType === 'monster' ? ' selected' : '') + '>Monster Token</option>' +
          '          </select>' +
          '        </div>' +
                   sizeFields +
          '        <div id="di-res-readout" class="surface-box font-mono muted-note" style="padding:8px 10px;font-size:11px"></div>' +
          '        <div class="row-between" style="gap:8px;padding-top:4px">' +
          '          <button id="di-cancel" type="button" class="btn sm surface">' + (remaining ? 'Skip' : 'Cancel') + '</button>' +
          '          <button id="di-submit" type="submit" class="btn sm primary">Import ' + (isMap ? 'Map' : (isItem ? 'Item' : 'Token')) + '</button>' +
          '        </div>' +
          '      </form>' +
          '    </div>' +
          '  </div>' +
          '</div>';

        updateResReadout();

        document.getElementById('di-bg').addEventListener('click', function (ev) { if (ev.target.id === 'di-bg') closeModal(false); });
        document.getElementById('di-close').addEventListener('click', function () { closeModal(false); });
        document.getElementById('di-cancel').addEventListener('click', function () { closeModal(remaining > 0); });
        document.getElementById('di-name').addEventListener('input', function (ev) { draftName = ev.target.value; });
        document.getElementById('di-type').addEventListener('change', function (ev) {
          selectedType = ev.target.value;
          renderModal();
        });

        if (isMap) {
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
          document.getElementById('di-notes').addEventListener('input', function (ev) { itemNotes = ev.target.value; });
        } else {
          document.getElementById('di-tok-size').addEventListener('change', function (ev) {
            tokSize = Math.max(1, Math.min(4, Number(ev.target.value) || 1));
            updateResReadout();
          });
          document.getElementById('di-tok-num').addEventListener('input', function (ev) { tokNum = ev.target.value; });
          document.getElementById('di-owner').addEventListener('change', function (ev) { ownerId = ev.target.value; });
          document.getElementById('di-color').addEventListener('input', function (ev) { tokColor = ev.target.value; });
        }

        document.getElementById('di-form').addEventListener('submit', async function (ev) {
          ev.preventDefault();
          var subBtn = document.getElementById('di-submit');
          subBtn.disabled = true;
          subBtn.textContent = 'Importing...';
          var finalName = (document.getElementById('di-name').value || '').trim() || baseName;
          var dims = computeTargetDims();
          var kind = isMap ? 'bg' : (isItem ? 'item' : 'token');
          try {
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
                  notes: itemNotes.trim().slice(0, 200),
                },
              });
              if (!muted) S.playTokenMove();
              showToast('Placed ' + (selectedType === 'sky' ? 'sky' : 'floor') + ' item "' + finalName + '"');
            } else {
              var gxT = Math.min(entry.gridX, Math.max(0, state.room.gridCols - tokSize));
              var gyT = Math.min(entry.gridY, Math.max(0, state.room.gridRows - tokSize));
              var rawN = String(tokNum || '').trim();
              sendMsg({
                type: 'token:create',
                token: {
                  name: finalName.slice(0, 48),
                  tokenType: selectedType === 'monster' ? 'monster' : 'player',
                  imageUrl: finalUrl,
                  gridX: gxT,
                  gridY: gyT,
                  sizeCells: tokSize,
                  ownerPlayerId: ownerId || null,
                  ringColor: tokColor,
                  number: rawN === '' ? null : Number(rawN),
                  notes: '',
                },
              });
              if (!muted) S.playTokenMove();
              showToast('Placed ' + (selectedType === 'monster' ? 'monster' : 'player') + ' token "' + finalName + '"');
            }
            closeModal(true);
          } catch (err) {
            showToast((err && err.message) || 'Could not import image.', true);
            subBtn.disabled = false;
            subBtn.textContent = 'Import ' + (isMap ? 'Map' : (isItem ? 'Item' : 'Token'));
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
    var lockBtn = document.getElementById('btn-turn-lock');
    if (lockBtn) lockBtn.addEventListener('click', function () { sendMsg({ type: 'turn:toggleLock', turnLock: !state.room.turnLock }); });

    document.getElementById('btn-roster').addEventListener('click', function () {
      rosterOpen = !rosterOpen;
      document.getElementById('roster-popover').classList.toggle('hidden', !rosterOpen);
      if (rosterOpen) renderRoster();
    });
    var expBtn = document.getElementById('btn-export-txt');
    if (expBtn) expBtn.addEventListener('click', exportTxtFile);
    var dmBtn = document.getElementById('btn-dm-panel');
    if (dmBtn) {
      dmBtn.addEventListener('click', function () {
        dmPanelOpen = !dmPanelOpen;
        renderDmDrawer();
      });
    }
    var sidebarBtn = document.getElementById('btn-toggle-sidebar');
    if (sidebarBtn) {
      sidebarBtn.addEventListener('click', function () {
        sidebarOpen = !sidebarOpen;
        syncSidebar();
      });
    }
    var onResizeSidebar = function () { syncSidebar(); };
    window.addEventListener('resize', onResizeSidebar);
    document.getElementById('btn-mute').addEventListener('click', function () {
      muted = !muted;
      document.getElementById('btn-mute').innerHTML = muted ? SVG.mute : SVG.vol;
    });
    document.getElementById('btn-leave').addEventListener('click', function () {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('resize', onResizeSidebar);
      unsubConn();
      unsubMsgs();
      board.destroy();
      transport.close();
      try {
        var u = new URL(window.location.href);
        u.searchParams.delete('room');
        window.history.replaceState({}, '', u.toString());
      } catch (e) {}
      if (isDm) renderDmEntry(); else renderPlayerEntry();
    });

    function setActiveTool(mode) {
      board.setToolMode(mode);
      ['move', 'pan', 'ping', 'line', 'circle', 'rect'].forEach(function (t) {
        var el = document.getElementById('tool-' + t);
        if (el) el.className = 'btn sm ' + (mode === t ? 'active-chip' : 'ghost');
      });
    }
    document.getElementById('tool-move').addEventListener('click', function () { setActiveTool('move'); });
    document.getElementById('tool-pan').addEventListener('click', function () { setActiveTool('pan'); });
    document.getElementById('tool-ping').addEventListener('click', function () { setActiveTool('ping'); });
    document.getElementById('tool-line').addEventListener('click', function () { setActiveTool('line'); });
    document.getElementById('tool-circle').addEventListener('click', function () { setActiveTool('circle'); });
    document.getElementById('tool-rect').addEventListener('click', function () { setActiveTool('rect'); });
    document.getElementById('tool-clear-shapes').addEventListener('click', function () {
      sendMsg({ type: 'shape:clear' });
    });
    document.getElementById('zoom-out').addEventListener('click', function () { board.zoomBy(-0.15); });
    document.getElementById('zoom-in').addEventListener('click', function () { board.zoomBy(0.15); });
    document.getElementById('zoom-fit').addEventListener('click', function () { board.fitToViewport(); });

    document.getElementById('vis-public').addEventListener('click', function () {
      diceVisibility = 'public';
      document.getElementById('vis-public').className = 'active';
      document.getElementById('vis-secret').className = '';
    });
    document.getElementById('vis-secret').addEventListener('click', function () {
      diceVisibility = 'dm_only';
      document.getElementById('vis-public').className = '';
      document.getElementById('vis-secret').className = 'active-secret';
    });
    document.getElementById('dice-label').addEventListener('input', function (e) { diceLabel = e.target.value; });
    document.getElementById('dice-reset').addEventListener('click', function () {
      diceCounts = { 4: 0, 6: 0, 8: 0, 10: 0, 12: 0, 20: 0, 100: 0 };
      diceMod = 0;
      diceLabel = '';
      document.getElementById('dice-label').value = '';
      renderDiceTray();
    });
    document.getElementById('dice-roll').addEventListener('click', function () {
      sendMsg({ type: 'dice:roll', counts: Object.assign({}, diceCounts), modifier: diceMod, visibility: diceVisibility, label: diceLabel });
    });
    document.getElementById('chat-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = document.getElementById('chat-input');
      var txt = inp.value.trim();
      if (!txt) return;
      sendMsg({ type: 'chat:send', content: txt });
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
          break;
        case 'players:updated':
          state.players = msg.players;
          break;
        case 'token:created':
          if (!state.tokens.some(function (t) { return t.id === msg.token.id; })) {
            state.tokens = state.tokens.concat([msg.token]).sort(function (a, b) {
              var nc = String(a.name || '').localeCompare(String(b.name || ''));
              if (nc !== 0) return nc;
              var ha = a.number !== null && a.number !== undefined;
              var hb = b.number !== null && b.number !== undefined;
              if (ha && hb && a.number !== b.number) return a.number - b.number;
              if (ha !== hb) return ha ? -1 : 1;
              return String(a.id || '').localeCompare(String(b.id || ''));
            });
          }
          break;
        case 'token:updated':
          state.tokens = state.tokens.map(function (t) { return t.id === msg.token.id ? msg.token : t; }).sort(function (a, b) {
            var nc = String(a.name || '').localeCompare(String(b.name || ''));
            if (nc !== 0) return nc;
            var ha = a.number !== null && a.number !== undefined;
            var hb = b.number !== null && b.number !== undefined;
            if (ha && hb && a.number !== b.number) return a.number - b.number;
            if (ha !== hb) return ha ? -1 : 1;
            return String(a.id || '').localeCompare(String(b.id || ''));
          });
          break;
        case 'token:deleted':
          state.tokens = state.tokens.filter(function (t) { return t.id !== msg.tokenId; });
          if (selectedTokenId === msg.tokenId) selectedTokenId = null;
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
        case 'board:updated':
          if ((state.room.activeTurnIndex !== msg.room.activeTurnIndex || state.room.roundNumber !== msg.room.roundNumber) && !muted) {
            S.playTurnAdvance();
          }
          state.room = msg.room;
          break;
        case 'chat:message':
          if (!state.messages.some(function (m) { return m.id === msg.message.id; })) {
            if (msg.message.messageType === 'dice' && !muted) S.playDiceRoll();
            state.messages = state.messages.concat([msg.message]);
          }
          break;
        case 'map:ping':
          board.addPing(msg.ping);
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
        case 'error':
          showToast(msg.message, true);
          return;
      }
      var act = getActiveToken();
      board.update({ room: state.room, tokens: state.tokens, items: state.items || [], players: state.players, shapes: state.shapes || [], localColor: getLocalColor(), activeTokenId: act ? act.id : null, selectedTokenId: selectedTokenId });
      syncHeader();
      syncSelectedCard();
      renderMessages();
      if (rosterOpen) renderRoster();
      if (dmPanelOpen) renderDmDrawer();
    });

    // Initial paint
    var act0 = getActiveToken();
    board.update({ room: state.room, tokens: state.tokens, items: state.items || [], players: state.players, shapes: state.shapes || [], localColor: getLocalColor(), activeTokenId: act0 ? act0.id : null, selectedTokenId: null });
    syncHeader();
    syncSelectedCard();
    renderDiceTray();
    renderMessages();
    syncSidebar();
  }

  document.addEventListener('DOMContentLoaded', function () {
    C.applyTheme(C.getTheme());
    if (isDmMode()) renderDmEntry(); else renderPlayerEntry();
  });
})(window);
