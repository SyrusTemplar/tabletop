/* WebRTC Peer-to-Peer Engine powered by vendored dependencies/peerjs/peerjs.min.js (v1.5.5) */
(function (global) {
  var C = global.VTT_CONSTANTS;
  var M = global.VTT_MAPS;

  var PEER_PREFIX = 'ironbound-vtt-';
  var ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];

  function randomId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function randomCode(len, alphabet) {
    var chars = alphabet || 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var bytes = new Uint8Array(len);
    crypto.getRandomValues(bytes);
    var out = '';
    for (var i = 0; i < len; i++) {
      out += chars.charAt(bytes[i] % chars.length);
    }
    return out;
  }

  function generateToken() {
    var bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  function sanitizeText(value, maxLen, fallback) {
    if (typeof value !== 'string') return fallback || '';
    var cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (!cleaned) return fallback || '';
    return cleaned.slice(0, maxLen || 120);
  }

  function clampInt(value, min, max, fallback) {
    var num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(min, Math.min(max, Math.round(num)));
  }

  function clampFloat(value, min, max, fallback) {
    var num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(min, Math.min(max, num));
  }

  function compareTokens(a, b) {
    var nc = String(a.name || '').localeCompare(String(b.name || ''));
    if (nc !== 0) return nc;
    return String(a.id || '').localeCompare(String(b.id || ''));
  }

  function validHex(value, fallback) {
    if (typeof value !== 'string') return fallback || '#d97706';
    var t = value.trim();
    return /^#[0-9a-fA-F]{6}$/.test(t) ? t : (fallback || '#d97706');
  }

  function cryptoRandomInt(minInclusive, maxExclusive) {
    var range = maxExclusive - minInclusive;
    var arr = new Uint32Array(1);
    var limit = Math.floor(0xffffffff / range) * range;
    while (true) {
      crypto.getRandomValues(arr);
      if (arr[0] < limit) return minInclusive + (arr[0] % range);
    }
  }

  function rollDiceCrypto(counts, modifier, label) {
    var groups = [];
    var totalDice = 0;
    var sum = 0;
    for (var i = 0; i < C.DIE_TYPES.length; i++) {
      var sides = C.DIE_TYPES[i];
      var maxForSide = sides === 100 ? 1 : 30;
      var count = clampInt(counts && counts[sides], 0, maxForSide, 0);
      if (count <= 0) continue;
      if (totalDice + count > 100) throw new Error('Maximum 100 dice per roll.');
      totalDice += count;
      var rolls = [];
      var subtotal = 0;
      for (var r = 0; r < count; r++) {
        var val = cryptoRandomInt(1, sides + 1);
        rolls.push(val);
        subtotal += val;
      }
      sum += subtotal;
      groups.push({ sides: sides, count: count, rolls: rolls, subtotal: subtotal });
    }
    if (groups.length === 0) throw new Error('Select at least one die to roll.');
    var cleanMod = clampInt(modifier, -999, 999, 0);
    return {
      groups: groups,
      modifier: cleanMod,
      total: sum + cleanMod,
      label: sanitizeText(label, 48, ''),
    };
  }

  function requirePeerConstructor() {
    var PeerCtor = global.Peer || (global.peerjs && global.peerjs.Peer);
    if (typeof PeerCtor !== 'function') {
      throw new Error('PeerJS failed to load from dependencies/peerjs/peerjs.min.js.');
    }
    return PeerCtor;
  }

  var DEFAULT_SIGNALING = {
    host: '0.peerjs.com',
    port: 443,
    path: '/',
    secure: true,
  };
  var SIGNALING_STORAGE_KEY = 'vtt_peer_server';

  function getStoredPeerServerRaw() {
    try {
      return localStorage.getItem(SIGNALING_STORAGE_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function savePeerServerRaw(raw) {
    try {
      var trimmed = String(raw || '').trim();
      if (trimmed) {
        localStorage.setItem(SIGNALING_STORAGE_KEY, trimmed);
      } else {
        localStorage.removeItem(SIGNALING_STORAGE_KEY);
      }
    } catch (e) {}
  }

  function parseSignalingConfig(raw) {
    var trimmed = String(raw || '').trim();
    if (!trimmed) {
      return Object.assign({}, DEFAULT_SIGNALING);
    }
    var withProto = /^https?:\/\/|^wss?:\/\//i.test(trimmed) ? trimmed : 'https://' + trimmed;
    var parsed;
    try {
      parsed = new URL(withProto);
    } catch (e) {
      throw new Error('Invalid signaling server address. Use e.g. 0.peerjs.com or https://your-server.example/peerjs.');
    }
    var secure = parsed.protocol === 'https:' || parsed.protocol === 'wss:';
    var port = parsed.port ? Number(parsed.port) : (secure ? 443 : 80);
    if (!Number.isFinite(port) || port < 1 || port > 65535) {
      throw new Error('Invalid signaling server port.');
    }
    var path = parsed.pathname || '/';
    if (path.charAt(0) !== '/') path = '/' + path;
    if (path.charAt(path.length - 1) !== '/') path += '/';
    return {
      host: parsed.hostname,
      port: port,
      path: path,
      secure: secure,
    };
  }

  function buildPeerOptions(signaling) {
    var cfg = signaling || DEFAULT_SIGNALING;
    return {
      host: cfg.host,
      port: cfg.port,
      path: cfg.path,
      secure: cfg.secure,
      pingInterval: 10000,
      debug: 0,
      config: { iceServers: ICE_SERVERS },
    };
  }

  function isRetryablePeerError(err) {
    if (!err) return false;
    var t = String(err.type || '').toLowerCase();
    var m = String(err.message || '');
    return (
      t === 'network' ||
      t === 'socket-error' ||
      t === 'socket-closed' ||
      t === 'server-error' ||
      /lost connection to server|socket/i.test(m)
    );
  }

  function delayMs(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function openPeerOnce(peerId, signaling) {
    var PeerCtor = requirePeerConstructor();
    return new Promise(function (resolve, reject) {
      var opts = buildPeerOptions(signaling);
      var peer = peerId ? new PeerCtor(peerId, opts) : new PeerCtor(opts);
      var settled = false;
      var timer = setTimeout(function () {
        if (!settled) {
          settled = true;
          try { peer.destroy(); } catch (e) {}
          var timeoutErr = new Error('Timed out reaching PeerJS signaling server (' + signaling.host + ':' + signaling.port + ').');
          timeoutErr.peerType = 'network';
          reject(timeoutErr);
        }
      }, 12000);

      peer.once('open', function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(peer);
      });

      peer.once('error', function (err) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { peer.destroy(); } catch (e) {}
        if (err && err.type === 'unavailable-id') {
          reject(new Error('UNAVAILABLE_ID'));
          return;
        }
        var wrapped = new Error((err && err.message) || 'Failed to connect to PeerJS signaling server.');
        wrapped.peerType = (err && err.type) || '';
        reject(wrapped);
      });
    });
  }

  async function openPeerWithRetry(peerId, signaling, onStatus) {
    var maxAttempts = 3;
    var lastErr = null;
    for (var attempt = 1; attempt <= maxAttempts; attempt++) {
      if (attempt > 1 && typeof onStatus === 'function') {
        onStatus('Retrying signaling server (' + attempt + '/' + maxAttempts + ')...');
      }
      try {
        return await openPeerOnce(peerId, signaling);
      } catch (err) {
        lastErr = err;
        if (err && err.message === 'UNAVAILABLE_ID') throw err;
        if (!isRetryablePeerError({ type: err && err.peerType, message: err && err.message }) || attempt === maxAttempts) {
          break;
        }
        await delayMs(700 * attempt);
      }
    }
    var baseMsg = (lastErr && lastErr.message) || 'Lost connection to server.';
    if (isRetryablePeerError({ type: lastErr && lastErr.peerType, message: baseMsg })) {
      throw new Error(
        'Could not reach PeerJS signaling server (' + signaling.host + ':' + signaling.port + '): ' + baseMsg +
        ' Check your internet connection, firewall/VPN, or browser ad-blocker, or set a custom PeerJS server under Signaling Server options.'
      );
    }
    throw lastErr || new Error(baseMsg);
  }

  function sendConn(conn, payload) {
    if (conn && conn.open) {
      conn.send(payload);
    }
  }

  /* Authoritative DM Host Session */
  async function createHostedRoom(params) {
    var signaling = parseSignalingConfig(params.signalingServer !== undefined ? params.signalingServer : getStoredPeerServerRaw());
    if (params.signalingServer !== undefined) savePeerServerRaw(params.signalingServer);
    var roomCode = randomCode(6);
    var peer = null;
    for (var attempt = 0; attempt < 5; attempt++) {
      try {
        peer = await openPeerWithRetry(PEER_PREFIX + roomCode, signaling, params.onStatus);
        break;
      } catch (err) {
        if (err && err.message === 'UNAVAILABLE_ID' && attempt < 4) {
          roomCode = randomCode(6);
          continue;
        }
        throw err;
      }
    }
    if (!peer) throw new Error('Unable to register room signaling ID. Please try again.');

    var now = new Date().toISOString();
    var parsedText =
      typeof params.configText === 'string' && params.configText.trim()
        ? M.parseMapConfigText(params.configText)
        : null;

    var chosenBg;
    if (params.bgImageUrl !== undefined) {
      chosenBg = String(params.bgImageUrl).trim();
    } else if (parsedText) {
      chosenBg = String(parsedText.battlemapUrl || '').trim();
    } else {
      chosenBg = C.MAP_PRESETS[0].url;
    }
    if (chosenBg && !C.isValidImageUrl(chosenBg)) {
      try { peer.destroy(); } catch (e) {}
      throw new Error('Could not load battlemap image "' + chosenBg + '". For local PC files, use "Upload .txt" together with the image (or "Folder") so it can be embedded.');
    }

    var roomConfig = {
      id: roomCode,
      name: sanitizeText(params.roomName || (parsedText && parsedText.roomName), 60, 'Stone Keep Encounter'),
      bgImageUrl: chosenBg,
      bgColor: validHex(params.bgColor || (parsedText && parsedText.bgColor), '#18181b'),
      gridCols: clampInt(params.gridCols != null ? params.gridCols : (parsedText && parsedText.gridCols), 4, 52, 30),
      gridRows: clampInt(params.gridRows != null ? params.gridRows : (parsedText && parsedText.gridRows), 4, 40, 30),
      cellSize: clampInt(params.cellSize != null ? params.cellSize : (parsedText && parsedText.squareDpi), 28, 160, 70),
      gridColor: validHex(parsedText && parsedText.gridColor, '#e2e8f0'),
      gridOpacity: clampFloat(parsedText && parsedText.gridOpacity, 0, 0.85, 0.28),
      turnLock: true,
      showTokenNames: true,
      activeTurnIndex: 0,
      roundNumber: 1,
      createdAt: now,
      updatedAt: now,
    };

    var dmName = sanitizeText(params.dmName, 40, 'Dungeon Master');
    var dmPasscode = sanitizeText(params.dmPasscode, 64, '') || randomCode(8);
    var dmPlayerId = randomId();
    var dmSessionToken = generateToken();
    var dmPlayer = {
      id: dmPlayerId,
      roomId: roomCode,
      name: dmName,
      role: 'dm',
      color: '#f59e0b',
      isOnline: true,
      lastSeenAt: now,
    };

    var playersMap = new Map();
    playersMap.set(dmPlayerId, { info: dmPlayer, sessionToken: dmSessionToken });

    var tokensMap = new Map();
    if (parsedText) {
      parsedText.tokens.forEach(function (pt) {
        if (!C.isValidImageUrl(pt.imageUrl)) return;
        var maxX = Math.max(0, roomConfig.gridCols - pt.sizeCells);
        var maxY = Math.max(0, roomConfig.gridRows - pt.sizeCells);
        var id = randomId();
        tokensMap.set(id, {
          id: id,
          roomId: roomCode,
          name: pt.name,
          tokenType: pt.tokenType === 'monster' ? 'monster' : 'player',
          imageUrl: pt.imageUrl,
          gridX: Math.min(pt.gridX, maxX),
          gridY: Math.min(pt.gridY, maxY),
          sizeCells: pt.sizeCells,
          ownerPlayerId: null,
          ringColor: pt.ringColor,
          conditions: C.normalizeConditions(pt.conditions),
          notes: pt.notes,
          updatedAt: now,
        });
      });
    }

    var itemsMap = new Map();
    if (parsedText && parsedText.items) {
      parsedText.items.forEach(function (pi) {
        if (!C.isValidImageUrl(pi.imageUrl)) return;
        var w = clampInt(pi.widthCells, 1, 12, 1);
        var h = clampInt(pi.heightCells, 1, 12, 1);
        var iid = randomId();
        itemsMap.set(iid, {
          id: iid,
          roomId: roomCode,
          name: sanitizeText(pi.name, 48, 'Item'),
          layer: pi.layer === 'sky' ? 'sky' : 'floor',
          imageUrl: String(pi.imageUrl).trim(),
          gridX: Math.min(clampInt(pi.gridX, 0, roomConfig.gridCols - 1, 0), Math.max(0, roomConfig.gridCols - w)),
          gridY: Math.min(clampInt(pi.gridY, 0, roomConfig.gridRows - 1, 0), Math.max(0, roomConfig.gridRows - h)),
          widthCells: w,
          heightCells: h,
          notes: sanitizeText(pi.notes, 200, ''),
          updatedAt: now,
        });
      });
    }

    function normalizeFogRects(rawRects) {
      var out = [];
      var maxC = Math.max(0, roomConfig.gridCols - 1);
      var maxR = Math.max(0, roomConfig.gridRows - 1);
      var list = Array.isArray(rawRects) ? rawRects : [];
      for (var ri = 0; ri < list.length && out.length < 64; ri++) {
        var r = list[ri];
        if (!r || typeof r !== 'object') continue;
        var a = clampInt(r.x1, 0, maxC, 0);
        var b = clampInt(r.x2, 0, maxC, a);
        var c = clampInt(r.y1, 0, maxR, 0);
        var d = clampInt(r.y2, 0, maxR, c);
        out.push({
          x1: Math.min(a, b),
          y1: Math.min(c, d),
          x2: Math.max(a, b),
          y2: Math.max(c, d),
        });
      }
      return out;
    }

    var fogItemsMap = new Map();
    if (parsedText && parsedText.fogItems) {
      parsedText.fogItems.forEach(function (pf, idx) {
        var normRects = normalizeFogRects(pf.rects);
        if (!normRects.length) return;
        var fid = randomId();
        fogItemsMap.set(fid, {
          id: fid,
          roomId: roomCode,
          name: sanitizeText(pf.name, 48, 'Fog ' + (idx + 1)),
          active: pf.active !== false,
          rects: normRects,
          updatedAt: now,
        });
      });
    }

    var messages = [
      {
        id: randomId(),
        roomId: roomCode,
        senderPlayerId: dmPlayerId,
        senderName: dmName,
        senderRole: 'dm',
        messageType: 'system',
        visibility: 'public',
        content: dmName + ' opened room ' + roomCode + ' as DM host (PeerJS P2P).',
        dicePayload: null,
        createdAt: now,
      },
    ];

    var shapes = [];
    var MAX_SHAPES = 120;
    var remoteClients = new Set();
    var localListeners = new Set();
    var connListeners = new Set();
    var signalingConnected = !peer.disconnected;
    var closed = false;
    var pendingRoll3d = null;
    var pendingSoundRolls = {};

    function commitDiceResult(actorSnap, payload, visibility, alreadyAnimated) {
      var summary = payload.groups.map(function (g) { return g.count + 'd' + g.sides; }).join(' + ');
      var modText = payload.modifier === 0 ? '' : (payload.modifier > 0 ? ' + ' + payload.modifier : ' - ' + Math.abs(payload.modifier));
      var diceMsg = pushMessage({
        roomId: roomCode,
        senderPlayerId: actorSnap.id,
        senderName: actorSnap.name,
        senderRole: actorSnap.role,
        messageType: 'dice',
        visibility: visibility,
        content: summary + modText + ' = ' + payload.total,
        dicePayload: payload,
      });
      var wireMsg = { type: 'chat:message', message: diceMsg, skipDiceAnim: Boolean(alreadyAnimated) };
      if (visibility === 'dm_only') {
        broadcastAll(wireMsg, function (target) {
          return target.role === 'dm' || target.id === actorSnap.id;
        });
      } else {
        broadcastAll(wireMsg);
      }
    }

    function flushPendingRoll3d() {
      if (!pendingRoll3d) return;
      var entry = pendingRoll3d;
      pendingRoll3d = null;
      if (entry.timer) clearTimeout(entry.timer);
      if (!closed) {
        commitDiceResult(entry.actorSnap, entry.payload, entry.visibility, true);
      }
    }

    function sanitizeDiceCounts(counts) {
      var clean = {};
      var totalDice = 0;
      for (var i = 0; i < C.DIE_TYPES.length; i++) {
        var sides = C.DIE_TYPES[i];
        var maxForSide = sides === 100 ? 1 : 30;
        var count = clampInt(counts && counts[sides], 0, maxForSide, 0);
        if (count <= 0) continue;
        if (totalDice + count > 100) throw new Error('Maximum 100 dice per roll.');
        totalDice += count;
        clean[sides] = count;
      }
      if (totalDice === 0) throw new Error('Select at least one die to roll.');
      return clean;
    }

    function getPublicPlayers() {
      return Array.from(playersMap.values())
        .map(function (p) { return Object.assign({}, p.info); })
        .sort(function (a, b) {
          return a.role === b.role ? a.name.localeCompare(b.name) : (a.role === 'dm' ? -1 : 1);
        });
    }

    function getSortedTokens() {
      return Array.from(tokensMap.values())
        .map(function (t) { return Object.assign({}, t); })
        .sort(compareTokens);
    }

    function getSortedItems() {
      return Array.from(itemsMap.values())
        .map(function (it) { return Object.assign({}, it); })
        .sort(function (a, b) {
          if (a.layer !== b.layer) return a.layer === 'floor' ? -1 : 1;
          return String(a.name || '').localeCompare(String(b.name || ''));
        });
    }

    function getSortedFogItems() {
      return Array.from(fogItemsMap.values())
        .map(function (fi) {
          return Object.assign({}, fi, {
            rects: fi.rects.map(function (r) { return Object.assign({}, r); }),
          });
        })
        .sort(function (a, b) {
          var nc = String(a.name || '').localeCompare(String(b.name || ''));
          if (nc !== 0) return nc;
          return String(a.id || '').localeCompare(String(b.id || ''));
        });
    }

    function getMessagesForPlayer(requester) {
      if (requester.role === 'dm') return messages.slice(-200);
      return messages
        .filter(function (m) {
          return (
            m.visibility === 'public' ||
            (m.visibility === 'dm_only' && m.senderPlayerId === requester.id) ||
            (m.visibility === 'whisper' && (m.senderPlayerId === requester.id || m.recipientPlayerId === requester.id))
          );
        })
        .slice(-200);
    }

    function buildStateForPlayer(requester) {
      return {
        room: Object.assign({}, roomConfig),
        players: getPublicPlayers(),
        tokens: getSortedTokens(),
        items: getSortedItems(),
        fogItems: getSortedFogItems(),
        shapes: shapes.slice(),
        messages: getMessagesForPlayer(requester),
      };
    }

    function emitLocal(msg) {
      localListeners.forEach(function (fn) { fn(msg); });
    }

    function broadcastAll(payload, filterFn) {
      if (!filterFn || filterFn(dmPlayer)) emitLocal(payload);
      remoteClients.forEach(function (client) {
        if (!client.player) return;
        if (!filterFn || filterFn(client.player)) {
          sendConn(client.conn, payload);
        }
      });
    }

    function broadcastFullState() {
      emitLocal({ type: 'room:state', state: buildStateForPlayer(dmPlayer) });
      remoteClients.forEach(function (client) {
        if (client.player) {
          sendConn(client.conn, { type: 'room:state', state: buildStateForPlayer(client.player) });
        }
      });
    }

    function pushMessage(msg) {
      var full = Object.assign({}, msg, { id: randomId(), createdAt: new Date().toISOString() });
      messages.push(full);
      if (messages.length > 250) messages = messages.slice(-250);
      return full;
    }

    function applyBoardUpdate(patch) {
      if (patch.bgImageUrl !== undefined) {
        var nextBg = String(patch.bgImageUrl).trim();
        if (nextBg && !C.isValidImageUrl(nextBg)) {
          throw new Error('Invalid background image URL. Use an http(s) URL or leave blank.');
        }
        roomConfig.bgImageUrl = nextBg;
      }
      if (patch.bgColor !== undefined) roomConfig.bgColor = validHex(patch.bgColor, roomConfig.bgColor || '#18181b');
      if (patch.name !== undefined) roomConfig.name = sanitizeText(patch.name, 60, roomConfig.name);
      if (patch.gridCols !== undefined) roomConfig.gridCols = clampInt(patch.gridCols, 4, 52, roomConfig.gridCols);
      if (patch.gridRows !== undefined) roomConfig.gridRows = clampInt(patch.gridRows, 4, 40, roomConfig.gridRows);
      if (patch.cellSize !== undefined) roomConfig.cellSize = clampInt(patch.cellSize, 28, 160, roomConfig.cellSize);
      if (patch.gridColor !== undefined) roomConfig.gridColor = validHex(patch.gridColor, roomConfig.gridColor);
      if (patch.gridOpacity !== undefined) roomConfig.gridOpacity = clampFloat(patch.gridOpacity, 0, 0.85, roomConfig.gridOpacity);
      if (patch.turnLock !== undefined) roomConfig.turnLock = Boolean(patch.turnLock);
      if (patch.showTokenNames !== undefined) roomConfig.showTokenNames = Boolean(patch.showTokenNames);
      if (patch.activeTurnIndex !== undefined) roomConfig.activeTurnIndex = clampInt(patch.activeTurnIndex, 0, 500, roomConfig.activeTurnIndex);
      if (patch.roundNumber !== undefined) roomConfig.roundNumber = clampInt(patch.roundNumber, 1, 9999, roomConfig.roundNumber);
      roomConfig.updatedAt = new Date().toISOString();

      if (patch.clearTokens) {
        tokensMap.clear();
        itemsMap.clear();
        fogItemsMap.clear();
        shapes = [];
        roomConfig.activeTurnIndex = 0;
        roomConfig.roundNumber = 1;
      } else {
        tokensMap.forEach(function (t) {
          t.gridX = Math.min(t.gridX, Math.max(0, roomConfig.gridCols - t.sizeCells));
          t.gridY = Math.min(t.gridY, Math.max(0, roomConfig.gridRows - t.sizeCells));
        });
        itemsMap.forEach(function (it) {
          it.gridX = Math.min(it.gridX, Math.max(0, roomConfig.gridCols - it.widthCells));
          it.gridY = Math.min(it.gridY, Math.max(0, roomConfig.gridRows - it.heightCells));
        });
        fogItemsMap.forEach(function (fi) {
          fi.rects = normalizeFogRects(fi.rects);
        });
      }
    }

    function applyMapConfigText(rawText) {
      var parsed = M.parseMapConfigText(rawText);
      var nextMapBg = String(parsed.battlemapUrl || '').trim();
      if (nextMapBg && !C.isValidImageUrl(nextMapBg)) {
        throw new Error('Could not load BATTLEMAP_URL "' + nextMapBg + '". For local PC files, use "Upload .txt" together with the image (or "Folder") so it can be embedded.');
      }
      var ts = new Date().toISOString();
      roomConfig.name = sanitizeText(parsed.roomName, 60, roomConfig.name);
      roomConfig.bgImageUrl = nextMapBg;
      roomConfig.bgColor = validHex(parsed.bgColor, roomConfig.bgColor || '#18181b');
      roomConfig.gridCols = clampInt(parsed.gridCols, 4, 52, 30);
      roomConfig.gridRows = clampInt(parsed.gridRows, 4, 40, 30);
      roomConfig.cellSize = clampInt(parsed.squareDpi, 28, 160, 70);
      roomConfig.gridColor = validHex(parsed.gridColor, '#e2e8f0');
      roomConfig.gridOpacity = clampFloat(parsed.gridOpacity, 0, 0.85, 0.28);
      roomConfig.activeTurnIndex = 0;
      roomConfig.roundNumber = 1;
      roomConfig.updatedAt = ts;

      var skipped = [];
      tokensMap.clear();
      itemsMap.clear();
      fogItemsMap.clear();
      shapes = [];
      parsed.tokens.forEach(function (pt) {
        if (!C.isValidImageUrl(pt.imageUrl)) { skipped.push(pt.name + ' (' + pt.imageUrl + ')'); return; }
        var id = randomId();
        tokensMap.set(id, {
          id: id,
          roomId: roomCode,
          name: pt.name,
          tokenType: pt.tokenType === 'monster' ? 'monster' : 'player',
          imageUrl: pt.imageUrl,
          gridX: Math.min(pt.gridX, Math.max(0, roomConfig.gridCols - pt.sizeCells)),
          gridY: Math.min(pt.gridY, Math.max(0, roomConfig.gridRows - pt.sizeCells)),
          sizeCells: pt.sizeCells,
          ownerPlayerId: null,
          ringColor: pt.ringColor,
          conditions: C.normalizeConditions(pt.conditions),
          notes: pt.notes,
          updatedAt: ts,
        });
      });
      (parsed.items || []).forEach(function (pi) {
        if (!C.isValidImageUrl(pi.imageUrl)) { skipped.push(pi.name + ' (' + pi.imageUrl + ')'); return; }
        var w = clampInt(pi.widthCells, 1, 12, 1);
        var h = clampInt(pi.heightCells, 1, 12, 1);
        var iid = randomId();
        itemsMap.set(iid, {
          id: iid,
          roomId: roomCode,
          name: sanitizeText(pi.name, 48, 'Item'),
          layer: pi.layer === 'sky' ? 'sky' : 'floor',
          imageUrl: String(pi.imageUrl).trim(),
          gridX: Math.min(clampInt(pi.gridX, 0, roomConfig.gridCols - 1, 0), Math.max(0, roomConfig.gridCols - w)),
          gridY: Math.min(clampInt(pi.gridY, 0, roomConfig.gridRows - 1, 0), Math.max(0, roomConfig.gridRows - h)),
          widthCells: w,
          heightCells: h,
          notes: sanitizeText(pi.notes, 200, ''),
          updatedAt: ts,
        });
      });
      (parsed.fogItems || []).forEach(function (pf, idx) {
        var normRects = normalizeFogRects(pf.rects);
        if (!normRects.length) return;
        var fid = randomId();
        fogItemsMap.set(fid, {
          id: fid,
          roomId: roomCode,
          name: sanitizeText(pf.name, 48, 'Fog ' + (idx + 1)),
          active: pf.active !== false,
          rects: normRects,
          updatedAt: ts,
        });
      });
      return { skipped: skipped };
    }

    async function handleAction(actor, msg, replyError) {
      var isDm = actor.role === 'dm';
      try {
        switch (msg.type) {
          case 'token:move': {
            var token = tokensMap.get(msg.tokenId);
            if (!token) { replyError('Token not found.'); return; }
            if (!isDm) {
              if (token.ownerPlayerId !== actor.id) {
                replyError('You can only move tokens assigned to you.');
                return;
              }
              if (roomConfig.turnLock) {
                var ordered = getSortedTokens();
                var active = ordered.length ? ordered[roomConfig.activeTurnIndex % ordered.length] : null;
                if (!active || (active.id !== token.id && active.ownerPlayerId !== actor.id)) {
                  replyError('Turn lock is active — waiting for ' + (active ? active.name : 'DM') + '.');
                  return;
                }
              }
            }
            var maxX = Math.max(0, roomConfig.gridCols - token.sizeCells);
            var maxY = Math.max(0, roomConfig.gridRows - token.sizeCells);
            token.gridX = clampInt(msg.gridX, 0, maxX, token.gridX);
            token.gridY = clampInt(msg.gridY, 0, maxY, token.gridY);
            token.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            broadcastAll({ type: 'token:updated', token: Object.assign({}, token) });
            break;
          }
          case 'token:create': {
            if (!isDm) { replyError('Only the DM can spawn tokens.'); return; }
            if (!C.isValidImageUrl(msg.token.imageUrl)) throw new Error('Invalid token image URL.');
            var sizeCells = clampInt(msg.token.sizeCells, 1, 4, 1);
            var validOwner = msg.token.ownerPlayerId && playersMap.has(msg.token.ownerPlayerId) ? msg.token.ownerPlayerId : null;
            var ts = new Date().toISOString();
            var created = {
              id: randomId(),
              roomId: roomCode,
              name: sanitizeText(msg.token.name, 48, 'New Token'),
              tokenType: msg.token.tokenType === 'monster' ? 'monster' : 'player',
              imageUrl: String(msg.token.imageUrl).trim(),
              gridX: clampInt(msg.token.gridX, 0, Math.max(0, roomConfig.gridCols - sizeCells), 0),
              gridY: clampInt(msg.token.gridY, 0, Math.max(0, roomConfig.gridRows - sizeCells), 0),
              sizeCells: sizeCells,
              ownerPlayerId: validOwner,
              ringColor: validHex(msg.token.ringColor, '#d97706'),
              conditions: C.normalizeConditions(msg.token.conditions),
              notes: sanitizeText(msg.token.notes, 200, ''),
              updatedAt: ts,
            };
            tokensMap.set(created.id, created);
            roomConfig.updatedAt = ts;
            broadcastAll({ type: 'token:created', token: Object.assign({}, created) });
            break;
          }
          case 'token:setConditions': {
            var condTok = tokensMap.get(msg.tokenId);
            if (!condTok) { replyError('Token not found.'); return; }
            if (!isDm && condTok.ownerPlayerId !== actor.id) {
              replyError('You can only edit conditions on tokens assigned to you.');
              return;
            }
            condTok.conditions = C.normalizeConditions(msg.conditions);
            condTok.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            broadcastAll({ type: 'token:updated', token: Object.assign({}, condTok) });
            break;
          }
          case 'token:update': {
            if (!isDm) { replyError('Only the DM can edit token properties.'); return; }
            var existing = tokensMap.get(msg.tokenId);
            if (!existing) return;
            var p = msg.patch || {};
            if (p.imageUrl !== undefined) {
              if (!C.isValidImageUrl(p.imageUrl)) throw new Error('Invalid token image URL.');
              existing.imageUrl = String(p.imageUrl).trim();
            }
            var ns = p.sizeCells !== undefined ? clampInt(p.sizeCells, 1, 4, existing.sizeCells) : existing.sizeCells;
            existing.sizeCells = ns;
            existing.gridX = p.gridX !== undefined
              ? clampInt(p.gridX, 0, Math.max(0, roomConfig.gridCols - ns), existing.gridX)
              : clampInt(existing.gridX, 0, Math.max(0, roomConfig.gridCols - ns), 0);
            existing.gridY = p.gridY !== undefined
              ? clampInt(p.gridY, 0, Math.max(0, roomConfig.gridRows - ns), existing.gridY)
              : clampInt(existing.gridY, 0, Math.max(0, roomConfig.gridRows - ns), 0);
            if (p.ownerPlayerId !== undefined) {
              existing.ownerPlayerId = p.ownerPlayerId && playersMap.has(p.ownerPlayerId) ? p.ownerPlayerId : null;
            }
            if (p.name !== undefined) existing.name = sanitizeText(p.name, 48, existing.name);
            if (p.tokenType === 'player' || p.tokenType === 'monster') existing.tokenType = p.tokenType;
            if (p.ringColor !== undefined) existing.ringColor = validHex(p.ringColor, existing.ringColor);
            if (p.conditions !== undefined) existing.conditions = C.normalizeConditions(p.conditions);
            if (p.notes !== undefined) existing.notes = sanitizeText(p.notes, 200, '');
            existing.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            broadcastAll({ type: 'token:updated', token: Object.assign({}, existing) });
            break;
          }
          case 'token:delete': {
            if (!isDm) { replyError('Only the DM can remove tokens.'); return; }
            if (tokensMap.delete(msg.tokenId)) {
              broadcastAll({ type: 'token:deleted', tokenId: msg.tokenId });
            }
            break;
          }
          case 'item:create': {
            if (!isDm) { replyError('Only the DM can add map items.'); return; }
            var rawItem = msg.item || {};
            if (!C.isValidImageUrl(rawItem.imageUrl)) throw new Error('Invalid item image URL.');
            var iw = clampInt(rawItem.widthCells, 1, 12, 1);
            var ih = clampInt(rawItem.heightCells, 1, 12, 1);
            var its = new Date().toISOString();
            var createdItem = {
              id: randomId(),
              roomId: roomCode,
              name: sanitizeText(rawItem.name, 48, 'Map Item'),
              layer: rawItem.layer === 'sky' ? 'sky' : 'floor',
              imageUrl: String(rawItem.imageUrl).trim(),
              gridX: clampInt(rawItem.gridX, 0, Math.max(0, roomConfig.gridCols - iw), 0),
              gridY: clampInt(rawItem.gridY, 0, Math.max(0, roomConfig.gridRows - ih), 0),
              widthCells: iw,
              heightCells: ih,
              notes: sanitizeText(rawItem.notes, 200, ''),
              updatedAt: its,
            };
            itemsMap.set(createdItem.id, createdItem);
            roomConfig.updatedAt = its;
            broadcastAll({ type: 'item:created', item: Object.assign({}, createdItem) });
            break;
          }
          case 'item:update': {
            if (!isDm) { replyError('Only the DM can move or resize map items.'); return; }
            var exItem = itemsMap.get(msg.itemId);
            if (!exItem) return;
            var ip = msg.patch || {};
            if (ip.imageUrl !== undefined) {
              if (!C.isValidImageUrl(ip.imageUrl)) throw new Error('Invalid item image URL.');
              exItem.imageUrl = String(ip.imageUrl).trim();
            }
            var nw = ip.widthCells !== undefined ? clampInt(ip.widthCells, 1, 12, exItem.widthCells) : exItem.widthCells;
            var nh = ip.heightCells !== undefined ? clampInt(ip.heightCells, 1, 12, exItem.heightCells) : exItem.heightCells;
            exItem.widthCells = nw;
            exItem.heightCells = nh;
            exItem.gridX = ip.gridX !== undefined
              ? clampInt(ip.gridX, 0, Math.max(0, roomConfig.gridCols - nw), exItem.gridX)
              : clampInt(exItem.gridX, 0, Math.max(0, roomConfig.gridCols - nw), 0);
            exItem.gridY = ip.gridY !== undefined
              ? clampInt(ip.gridY, 0, Math.max(0, roomConfig.gridRows - nh), exItem.gridY)
              : clampInt(exItem.gridY, 0, Math.max(0, roomConfig.gridRows - nh), 0);
            if (ip.name !== undefined) exItem.name = sanitizeText(ip.name, 48, exItem.name);
            if (ip.layer === 'floor' || ip.layer === 'sky') exItem.layer = ip.layer;
            if (ip.notes !== undefined) exItem.notes = sanitizeText(ip.notes, 200, '');
            exItem.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            broadcastAll({ type: 'item:updated', item: Object.assign({}, exItem) });
            break;
          }
          case 'item:delete': {
            if (!isDm) { replyError('Only the DM can remove map items.'); return; }
            if (itemsMap.delete(msg.itemId)) {
              broadcastAll({ type: 'item:deleted', itemId: msg.itemId });
            }
            break;
          }
          case 'fog:create': {
            if (!isDm) { replyError('Only the DM can add fog of war overlays.'); return; }
            var rawFog = msg.fogItem || {};
            var fRects = normalizeFogRects(rawFog.rects);
            if (!fRects.length) { replyError('Fog item requires at least one valid rectangle.'); return; }
            var fts = new Date().toISOString();
            var createdFog = {
              id: randomId(),
              roomId: roomCode,
              name: sanitizeText(rawFog.name, 48, 'Fog ' + (fogItemsMap.size + 1)),
              active: rawFog.active !== false,
              rects: fRects,
              updatedAt: fts,
            };
            fogItemsMap.set(createdFog.id, createdFog);
            roomConfig.updatedAt = fts;
            broadcastAll({ type: 'fog:created', fogItem: Object.assign({}, createdFog, { rects: createdFog.rects.map(function (r) { return Object.assign({}, r); }) }) });
            break;
          }
          case 'fog:update': {
            if (!isDm) { replyError('Only the DM can edit fog of war overlays.'); return; }
            var exFog = fogItemsMap.get(msg.fogId);
            if (!exFog) return;
            var fp = msg.patch || {};
            if (fp.name !== undefined) exFog.name = sanitizeText(fp.name, 48, exFog.name);
            if (fp.active !== undefined) exFog.active = Boolean(fp.active);
            if (fp.rects !== undefined) {
              var nextRects = normalizeFogRects(fp.rects);
              if (!nextRects.length) { replyError('Fog item must keep at least one rectangle.'); return; }
              exFog.rects = nextRects;
            }
            exFog.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            broadcastAll({ type: 'fog:updated', fogItem: Object.assign({}, exFog, { rects: exFog.rects.map(function (r) { return Object.assign({}, r); }) }) });
            break;
          }
          case 'fog:toggle': {
            if (!isDm) { replyError('Only the DM can toggle fog of war.'); return; }
            var tgFog = fogItemsMap.get(msg.fogId);
            if (!tgFog) return;
            tgFog.active = msg.active !== undefined ? Boolean(msg.active) : !tgFog.active;
            tgFog.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            broadcastAll({ type: 'fog:updated', fogItem: Object.assign({}, tgFog, { rects: tgFog.rects.map(function (r) { return Object.assign({}, r); }) }) });
            break;
          }
          case 'fog:delete': {
            if (!isDm) { replyError('Only the DM can delete fog of war overlays.'); return; }
            if (fogItemsMap.delete(msg.fogId)) {
              roomConfig.updatedAt = new Date().toISOString();
              broadcastAll({ type: 'fog:deleted', fogId: msg.fogId });
            }
            break;
          }
          case 'fog:setAll': {
            if (!isDm) { replyError('Only the DM can hide or reveal all fog.'); return; }
            var nextActive = Boolean(msg.active);
            var ats = new Date().toISOString();
            fogItemsMap.forEach(function (fi) {
              fi.active = nextActive;
              fi.updatedAt = ats;
            });
            roomConfig.updatedAt = ats;
            broadcastAll({ type: 'fog:replaced', fogItems: getSortedFogItems() });
            break;
          }
          case 'board:update': {
            if (!isDm) { replyError('Only the DM can configure the board.'); return; }
            applyBoardUpdate(msg.patch || {});
            if (msg.patch && msg.patch.clearTokens) {
              pushMessage({
                roomId: roomCode,
                senderPlayerId: actor.id,
                senderName: actor.name,
                senderRole: 'dm',
                messageType: 'system',
                visibility: 'public',
                content: actor.name + ' jumped the table to ' + roomConfig.name + '.',
                dicePayload: null,
              });
            }
            broadcastFullState();
            break;
          }
          case 'board:loadText': {
            if (!isDm) { replyError('Only the DM can load a map config file.'); return; }
            var rawText = typeof msg.configText === 'string' ? msg.configText : '';
            if (!rawText && typeof msg.configUrl === 'string' && msg.configUrl.trim()) {
              rawText = await M.fetchRemoteMapText(msg.configUrl);
            } else if (!rawText && typeof msg.mapFilename === 'string') {
              rawText = (await M.fetchStaticPremadeMapText(msg.mapFilename)) || '';
            }
            if (!rawText.trim()) {
              replyError('Map initialization file was empty or not found.');
              return;
            }
            var loadResult = applyMapConfigText(rawText);
            pushMessage({
              roomId: roomCode,
              senderPlayerId: actor.id,
              senderName: actor.name,
              senderRole: 'dm',
              messageType: 'system',
              visibility: 'public',
              content: actor.name + ' loaded a new map initialization file.',
              dicePayload: null,
            });
            broadcastFullState();
            if (loadResult && loadResult.skipped && loadResult.skipped.length) {
              replyError('Skipped ' + loadResult.skipped.length + ' entry(ies) with unloaded local/invalid image paths: ' + loadResult.skipped.slice(0, 3).join(', ') + '. Select images together via "Upload .txt" or "Folder".');
            }
            break;
          }
          case 'turn:next': {
            var list = getSortedTokens();
            if (!list.length) return;
            var curIdx = roomConfig.activeTurnIndex % list.length;
            var curTok = list[curIdx];
            if (!isDm && (!curTok || curTok.ownerPlayerId !== actor.id)) {
              replyError('Only the DM or active player can advance the turn.');
              return;
            }
            var nextIdx = curIdx + 1;
            var nextRound = roomConfig.roundNumber;
            if (nextIdx >= list.length) { nextIdx = 0; nextRound += 1; }
            applyBoardUpdate({ activeTurnIndex: nextIdx, roundNumber: nextRound });
            broadcastAll({ type: 'board:updated', room: Object.assign({}, roomConfig) });
            break;
          }
          case 'turn:prev': {
            if (!isDm) { replyError('Only the DM can rewind turns.'); return; }
            var listP = getSortedTokens();
            if (!listP.length) return;
            var prevIdx = (roomConfig.activeTurnIndex % listP.length) - 1;
            var prevRound = roomConfig.roundNumber;
            if (prevIdx < 0) { prevIdx = listP.length - 1; prevRound = Math.max(1, prevRound - 1); }
            applyBoardUpdate({ activeTurnIndex: prevIdx, roundNumber: prevRound });
            broadcastAll({ type: 'board:updated', room: Object.assign({}, roomConfig) });
            break;
          }
          case 'turn:toggleLock': {
            if (!isDm) { replyError('Only the DM can toggle turn lock.'); return; }
            applyBoardUpdate({ turnLock: Boolean(msg.turnLock) });
            broadcastAll({ type: 'board:updated', room: Object.assign({}, roomConfig) });
            break;
          }
          case 'chat:send': {
            var content = sanitizeText(msg.content, 500, '');
            if (!content) return;
            var reqVis = msg.visibility;
            var chatVis = 'public';
            var recId = null;
            var recName = null;
            if (reqVis === 'whisper' && msg.recipientPlayerId) {
              if (!isDm) {
                replyError('Only the DM can send private messages to a player.');
                return;
              }
              var recEntry = playersMap.get(String(msg.recipientPlayerId));
              if (!recEntry || recEntry.info.role === 'dm') {
                replyError('Player not found for private message.');
                return;
              }
              chatVis = 'whisper';
              recId = recEntry.info.id;
              recName = recEntry.info.name;
            } else if (reqVis === 'dm_only') {
              chatVis = 'dm_only';
            }
            var chatMsg = pushMessage({
              roomId: roomCode,
              senderPlayerId: actor.id,
              senderName: actor.name,
              senderRole: actor.role,
              messageType: 'chat',
              visibility: chatVis,
              recipientPlayerId: recId,
              recipientName: recName,
              content: content,
              dicePayload: null,
            });
            if (chatVis === 'whisper') {
              broadcastAll({ type: 'chat:message', message: chatMsg }, function (target) {
                return target.role === 'dm' || target.id === recId || target.id === actor.id;
              });
            } else if (chatVis === 'dm_only') {
              broadcastAll({ type: 'chat:message', message: chatMsg }, function (target) {
                return target.role === 'dm' || target.id === actor.id;
              });
            } else {
              broadcastAll({ type: 'chat:message', message: chatMsg });
            }
            break;
          }
          case 'dice:roll': {
            var visibility = msg.visibility === 'dm_only' ? 'dm_only' : 'public';
            var senderColor = validHex(actor.color, actor.role === 'dm' ? '#f59e0b' : '#3b82f6');
            var actorSnap = { id: actor.id, name: actor.name, role: actor.role };
            if (msg.animMode === '3d' && global.VTT_DICE_3D && typeof global.VTT_DICE_3D.simulateRoll3D === 'function') {
              var cleanCounts = sanitizeDiceCounts(msg.counts);
              var cleanMod = clampInt(msg.modifier, -999, 999, 0);
              var cleanLabel = sanitizeText(msg.label, 48, '');
              var seedArr = new Uint32Array(1);
              if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
                global.crypto.getRandomValues(seedArr);
              } else {
                seedArr[0] = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
              }
              var seed = seedArr[0] || 1;
              var spec = {
                seed: seed,
                counts: cleanCounts,
                modifier: cleanMod,
                label: cleanLabel,
                senderColor: senderColor,
              };
              flushPendingRoll3d();
              var sim = global.VTT_DICE_3D.simulateRoll3D(spec);
              sim.payload.senderColor = senderColor;
              var rollId = randomId();
              var roll3dMsg = {
                type: 'dice:roll3d',
                rollId: rollId,
                spec: spec,
                visibility: visibility,
                senderPlayerId: actorSnap.id,
                senderName: actorSnap.name,
                senderRole: actorSnap.role,
              };
              if (visibility === 'dm_only') {
                broadcastAll(roll3dMsg, function (target) {
                  return target.role === 'dm' || target.id === actorSnap.id;
                });
              } else {
                broadcastAll(roll3dMsg);
              }
              var revealDelay = Math.max(400, Math.min(7200, sim.settleMs + 160));
              var pending = {
                rollId: rollId,
                actorSnap: actorSnap,
                payload: sim.payload,
                visibility: visibility,
                timer: null,
              };
              pending.timer = setTimeout(function () {
                if (pendingRoll3d && pendingRoll3d.rollId === rollId) {
                  flushPendingRoll3d();
                }
              }, revealDelay);
              pendingRoll3d = pending;
            } else {
              var payload = rollDiceCrypto(msg.counts, msg.modifier, msg.label);
              payload.senderColor = senderColor;
              var soundRollId = randomId();
              var physicalDiceCount = payload.groups.reduce(function (sum, g) {
                var c = Number(g.count) || (Array.isArray(g.rolls) ? g.rolls.length : 0);
                return sum + (Number(g.sides) === 100 ? c * 2 : c);
              }, 0) || 1;
              var soundDelayMs = (global.VTT_SOUND && typeof global.VTT_SOUND.estimateDiceRollMs === 'function')
                ? global.VTT_SOUND.estimateDiceRollMs(physicalDiceCount)
                : 460;
              var rollSoundMsg = {
                type: 'dice:rollSound',
                rollId: soundRollId,
                diceCount: physicalDiceCount,
                visibility: visibility,
                senderPlayerId: actorSnap.id,
                senderName: actorSnap.name,
                senderRole: actorSnap.role,
              };
              if (visibility === 'dm_only') {
                broadcastAll(rollSoundMsg, function (target) {
                  return target.role === 'dm' || target.id === actorSnap.id;
                });
              } else {
                broadcastAll(rollSoundMsg);
              }
              pendingSoundRolls[soundRollId] = setTimeout(function () {
                delete pendingSoundRolls[soundRollId];
                if (!closed) {
                  commitDiceResult(actorSnap, payload, visibility, true);
                }
              }, soundDelayMs);
            }
            break;
          }
          case 'map:ping': {
            var col = clampFloat(msg.col, 0, roomConfig.gridCols, NaN);
            var row = clampFloat(msg.row, 0, roomConfig.gridRows, NaN);
            if (!Number.isFinite(col) || !Number.isFinite(row)) return;
            var pingPayload = {
              id: randomId(),
              col: col,
              row: row,
              color: validHex(actor.color, actor.role === 'dm' ? '#f59e0b' : '#3b82f6'),
              senderPlayerId: actor.id,
              senderName: actor.name,
              senderRole: actor.role,
              createdAt: Date.now(),
            };
            broadcastAll({ type: 'map:ping', ping: pingPayload });
            break;
          }
          case 'shape:add': {
            var kind = msg.kind;
            if (kind !== 'line' && kind !== 'circle' && kind !== 'rect') return;
            var x1 = clampFloat(msg.x1, 0, roomConfig.gridCols, NaN);
            var y1 = clampFloat(msg.y1, 0, roomConfig.gridRows, NaN);
            var x2 = clampFloat(msg.x2, 0, roomConfig.gridCols, NaN);
            var y2 = clampFloat(msg.y2, 0, roomConfig.gridRows, NaN);
            if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) return;
            if (Math.hypot(x2 - x1, y2 - y1) < 0.08) return;
            var shapePayload = {
              id: randomId(),
              kind: kind,
              x1: x1,
              y1: y1,
              x2: x2,
              y2: y2,
              color: validHex(actor.color, actor.role === 'dm' ? '#f59e0b' : '#3b82f6'),
              ownerPlayerId: actor.id,
              ownerName: actor.name,
              ownerRole: actor.role,
              createdAt: Date.now(),
            };
            shapes.push(shapePayload);
            if (shapes.length > MAX_SHAPES) shapes = shapes.slice(-MAX_SHAPES);
            broadcastAll({ type: 'shape:added', shape: shapePayload });
            break;
          }
          case 'shape:clear': {
            if (isDm) {
              shapes = [];
              broadcastAll({ type: 'shape:cleared', scope: 'all', ownerPlayerId: null });
            } else {
              shapes = shapes.filter(function (s) { return s.ownerPlayerId !== actor.id; });
              broadcastAll({ type: 'shape:cleared', scope: 'owner', ownerPlayerId: actor.id });
            }
            break;
          }
          case 'player:setColor': {
            if (!isDm) { replyError('Only the DM can change player colors.'); return; }
            var targetEntry = playersMap.get(msg.playerId);
            if (!targetEntry) return;
            targetEntry.info.color = validHex(msg.color, targetEntry.info.color);
            broadcastAll({ type: 'players:updated', players: getPublicPlayers() });
            break;
          }
        }
      } catch (err) {
        replyError((err && err.message) || 'Action failed.');
      }
    }

    peer.on('connection', function (conn) {
      var clientEntry = { conn: conn, player: null };
      remoteClients.add(clientEntry);

      conn.on('data', function (raw) {
        if (!raw || typeof raw !== 'object') return;
        if (!clientEntry.player) {
          if (raw.type === 'p2p:reauth') {
            var matched = Array.from(playersMap.values()).find(function (p) {
              return p.sessionToken === raw.sessionToken && String(raw.roomId || '').toUpperCase() === roomCode;
            });
            if (!matched) {
              sendConn(conn, { type: 'p2p:error', message: 'Session expired or invalid.' });
              return;
            }
            matched.info.isOnline = true;
            matched.info.lastSeenAt = new Date().toISOString();
            clientEntry.player = matched.info;
            sendConn(conn, {
              type: 'p2p:joined',
              auth: {
                roomId: roomCode,
                playerId: matched.info.id,
                sessionToken: matched.sessionToken,
                role: matched.info.role,
                playerName: matched.info.name,
                dmPasscode: matched.info.role === 'dm' ? dmPasscode : undefined,
              },
              state: buildStateForPlayer(matched.info),
            });
            broadcastAll({ type: 'players:updated', players: getPublicPlayers() });
            return;
          }

          if (raw.type === 'p2p:join') {
            var role = raw.role === 'dm' ? 'dm' : 'player';
            if (role === 'dm') {
              var supplied = typeof raw.dmPasscode === 'string' ? raw.dmPasscode.trim() : '';
              if (!supplied || supplied !== dmPasscode) {
                sendConn(conn, { type: 'p2p:error', message: 'Invalid DM passcode for this room.' });
                return;
              }
            }
            var newId = randomId();
            var sToken = generateToken();
            var pName = sanitizeText(raw.playerName, 40, role === 'dm' ? 'Dungeon Master' : 'Adventurer');
            var pColor = validHex(raw.color, role === 'dm' ? '#f59e0b' : '#3b82f6');
            var pInfo = {
              id: newId,
              roomId: roomCode,
              name: pName,
              role: role,
              color: pColor,
              isOnline: true,
              lastSeenAt: new Date().toISOString(),
            };
            playersMap.set(newId, { info: pInfo, sessionToken: sToken });
            clientEntry.player = pInfo;

            var joinMsg = pushMessage({
              roomId: roomCode,
              senderPlayerId: newId,
              senderName: pName,
              senderRole: role,
              messageType: 'system',
              visibility: 'public',
              content: pName + ' joined the table (' + (role === 'dm' ? 'DM' : 'Player') + ').',
              dicePayload: null,
            });
            sendConn(conn, {
              type: 'p2p:joined',
              auth: {
                roomId: roomCode,
                playerId: newId,
                sessionToken: sToken,
                role: role,
                playerName: pName,
                dmPasscode: role === 'dm' ? dmPasscode : undefined,
              },
              state: buildStateForPlayer(pInfo),
            });
            broadcastAll({ type: 'players:updated', players: getPublicPlayers() });
            broadcastAll({ type: 'chat:message', message: joinMsg });
            return;
          }

          sendConn(conn, { type: 'p2p:error', message: 'Join room first.' });
          return;
        }

        if (raw.type === 'p2p:join' || raw.type === 'p2p:reauth') return;
        handleAction(clientEntry.player, raw, function (errText) {
          sendConn(conn, { type: 'error', message: errText });
        });
      });

      function onDrop() {
        remoteClients.delete(clientEntry);
        var p = clientEntry.player;
        if (!p) return;
        var stillOnline = Array.from(remoteClients).some(function (c) {
          return c.player && c.player.id === p.id;
        });
        if (!stillOnline) {
          var stored = playersMap.get(p.id);
          if (stored) {
            stored.info.isOnline = false;
            stored.info.lastSeenAt = new Date().toISOString();
            broadcastAll({ type: 'players:updated', players: getPublicPlayers() });
          }
        }
      }
      conn.on('close', onDrop);
      conn.on('error', onDrop);
    });

    var hostReconnectDelay = 1500;
    var hostReconnectTimer = null;

    function scheduleHostReconnect() {
      if (closed || !peer || peer.destroyed || hostReconnectTimer) return;
      hostReconnectTimer = setTimeout(function () {
        hostReconnectTimer = null;
        if (!closed && peer && !peer.destroyed && peer.disconnected) {
          try { peer.reconnect(); } catch (e) {}
          hostReconnectDelay = Math.min(10000, hostReconnectDelay * 1.5);
        }
      }, hostReconnectDelay);
    }

    peer.on('error', function (err) {
      if (closed) return;
      if (isRetryablePeerError(err)) {
        signalingConnected = false;
        connListeners.forEach(function (fn) { fn(false); });
        scheduleHostReconnect();
      }
    });

    peer.on('disconnected', function () {
      signalingConnected = false;
      connListeners.forEach(function (fn) { fn(false); });
      scheduleHostReconnect();
    });

    peer.on('open', function () {
      hostReconnectDelay = 1500;
      if (hostReconnectTimer) { clearTimeout(hostReconnectTimer); hostReconnectTimer = null; }
      signalingConnected = true;
      connListeners.forEach(function (fn) { fn(true); });
    });

    var transport = {
      send: function (msg) {
        handleAction(dmPlayer, msg, function (errText) {
          emitLocal({ type: 'error', message: errText });
        });
      },
      subscribe: function (handler) {
        localListeners.add(handler);
        return function () { localListeners.delete(handler); };
      },
      onConnectionChange: function (handler) {
        connListeners.add(handler);
        handler(signalingConnected);
        return function () { connListeners.delete(handler); };
      },
      isConnected: function () { return signalingConnected; },
      close: function () {
        closed = true;
        if (pendingRoll3d) {
          if (pendingRoll3d.timer) clearTimeout(pendingRoll3d.timer);
          pendingRoll3d = null;
        }
        Object.keys(pendingSoundRolls).forEach(function (rid) {
          clearTimeout(pendingSoundRolls[rid]);
          delete pendingSoundRolls[rid];
        });
        if (hostReconnectTimer) { clearTimeout(hostReconnectTimer); hostReconnectTimer = null; }
        remoteClients.forEach(function (c) { try { c.conn.close(); } catch (e) {} });
        remoteClients.clear();
        try { peer.destroy(); } catch (e) {}
      },
    };

    return {
      auth: {
        roomId: roomCode,
        playerId: dmPlayerId,
        sessionToken: dmSessionToken,
        role: 'dm',
        playerName: dmName,
        dmPasscode: dmPasscode,
      },
      initialState: buildStateForPlayer(dmPlayer),
      transport: transport,
    };
  }

  /* Player / Co-DM Client Session */
  async function joinHostedRoom(params) {
    requirePeerConstructor();
    var roomCode = String(params.roomId || '').trim().toUpperCase();
    if (!roomCode) throw new Error('Enter the room code shared by your DM.');

    var signaling = parseSignalingConfig(params.signalingServer !== undefined ? params.signalingServer : getStoredPeerServerRaw());
    if (params.signalingServer !== undefined) savePeerServerRaw(params.signalingServer);

    var peer = await openPeerWithRetry(null, signaling, params.onStatus);
    var hostPeerId = PEER_PREFIX + roomCode;

    var joined = await new Promise(function (resolve, reject) {
      var settled = false;
      var activeConn = null;

      function fail(message) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { if (activeConn) activeConn.close(); } catch (e) {}
        try { peer.destroy(); } catch (e) {}
        reject(new Error(message));
      }

      var timer = setTimeout(function () {
        fail('Could not reach room ' + roomCode + '. Verify the code and ensure the DM host tab is open.');
      }, 12000);

      peer.once('error', function (err) {
        if (err && err.type === 'peer-unavailable') {
          fail('Room ' + roomCode + ' was not found or the DM host is offline.');
        } else {
          fail((err && err.message) || 'Unable to connect to room via PeerJS.');
        }
      });

      var conn = peer.connect(hostPeerId, { reliable: true });
      activeConn = conn;
      conn.once('open', function () {
        conn.send({
          type: 'p2p:join',
          playerName: params.playerName,
          role: params.role,
          dmPasscode: params.dmPasscode,
          color: params.color,
        });
      });

      function onInitial(raw) {
        if (!raw || typeof raw !== 'object') return;
        if (raw.type === 'p2p:joined') {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          conn.off('data', onInitial);
          resolve({ conn: conn, auth: raw.auth, initialState: raw.state });
        } else if (raw.type === 'p2p:error') {
          fail(raw.message);
        }
      }
      conn.on('data', onInitial);
      conn.once('error', function () { fail('Connection error reaching room ' + roomCode + '.'); });
      conn.once('close', function () { fail('Connection to room ' + roomCode + ' closed.'); });
    });

    var currentConn = joined.conn;
    var connected = Boolean(currentConn && currentConn.open);
    var closed = false;
    var reconnectTimer = null;
    var retryDelay = 1200;
    var listeners = new Set();
    var connListeners = new Set();

    function setConnected(next) {
      connected = next;
      connListeners.forEach(function (fn) { fn(next); });
    }

    function attachConn(c) {
      currentConn = c;
      c.on('data', function (raw) {
        if (!raw || typeof raw !== 'object') return;
        if (raw.type === 'p2p:joined') {
          listeners.forEach(function (fn) { fn({ type: 'room:state', state: raw.state }); });
          return;
        }
        if (raw.type === 'p2p:error') {
          listeners.forEach(function (fn) { fn({ type: 'error', message: raw.message }); });
          return;
        }
        listeners.forEach(function (fn) { fn(raw); });
      });

      function onDrop() {
        if (closed) return;
        setConnected(false);
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(function () {
          if (closed || peer.destroyed) return;
          try {
            if (peer.disconnected) peer.reconnect();
            var nextConn = peer.connect(hostPeerId, { reliable: true });
            nextConn.once('open', function () {
              retryDelay = 1200;
              setConnected(true);
              nextConn.send({
                type: 'p2p:reauth',
                roomId: joined.auth.roomId,
                sessionToken: joined.auth.sessionToken,
              });
            });
            attachConn(nextConn);
          } catch (e) {
            retryDelay = Math.min(6000, retryDelay * 1.5);
          }
        }, retryDelay);
      }
      c.on('close', onDrop);
      c.on('error', onDrop);
    }

    peer.on('error', function (err) {
      if (closed) return;
      if (isRetryablePeerError(err)) setConnected(false);
    });

    attachConn(joined.conn);

    var transport = {
      send: function (msg) {
        if (currentConn && currentConn.open) currentConn.send(msg);
      },
      subscribe: function (handler) {
        listeners.add(handler);
        return function () { listeners.delete(handler); };
      },
      onConnectionChange: function (handler) {
        connListeners.add(handler);
        handler(connected);
        return function () { connListeners.delete(handler); };
      },
      isConnected: function () { return connected; },
      close: function () {
        closed = true;
        if (reconnectTimer) clearTimeout(reconnectTimer);
        try { if (currentConn) currentConn.close(); } catch (e) {}
        try { peer.destroy(); } catch (e) {}
      },
    };

    return {
      auth: joined.auth,
      initialState: joined.initialState,
      transport: transport,
    };
  }

  global.VTT_P2P = {
    createHostedRoom: createHostedRoom,
    joinHostedRoom: joinHostedRoom,
    getStoredPeerServerRaw: getStoredPeerServerRaw,
    savePeerServerRaw: savePeerServerRaw,
  };
})(window);
