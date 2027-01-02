/* WebRTC Peer-to-Peer Engine powered by vendored dependencies/peerjs/peerjs.min.js (v1.5.5) */
(function (global) {
  var C = global.VTT_CONSTANTS;
  var M = global.VTT_MAPS;

  var PEER_PREFIX = 'ironbound-vtt-';
  var ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:global.stun.twilio.com:3478' },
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

  function normalizeRotation(value) {
    if (M && typeof M.normalizeRotation === 'function') return M.normalizeRotation(value);
    var n = Number(value);
    if (!Number.isFinite(n)) return 0;
    n = ((n % 360) + 360) % 360;
    if (Math.abs(n - 360) < 0.001) return 0;
    return Math.round(n * 100) / 100;
  }

  function normalizeOpacity(value) {
    if (M && typeof M.normalizeOpacity === 'function') return M.normalizeOpacity(value);
    if (value === undefined || value === null || String(value).trim() === '') return 1;
    var n = Number(value);
    if (!Number.isFinite(n)) return 1;
    return Math.max(0, Math.min(1, Math.round(n * 10000) / 10000));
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

  function compareDefaultOrder(a, b) {
    var aIsMon = a && a.tokenType === 'enemy';
    var bIsMon = b && b.tokenType === 'enemy';
    if (aIsMon !== bIsMon) return aIsMon ? 1 : -1;
    if (!aIsMon) {
      return compareTokens(a, b);
    }
    var szDiff = (Number(b.sizeCells) || 1) - (Number(a.sizeCells) || 1);
    if (szDiff !== 0) return szDiff;
    return compareTokens(a, b);
  }

  function compareInitiativeRows(a, b, game) {
    var isAdd = String(game || '').trim().toUpperCase() === 'AD&D';
    var aScore = Number(a.score);
    var bScore = Number(b.score);
    if (Number.isFinite(aScore) && Number.isFinite(bScore) && aScore !== bScore) {
      return isAdd ? (aScore - bScore) : (bScore - aScore);
    }
    var aMod = Number(a.modifier);
    var bMod = Number(b.modifier);
    if (Number.isFinite(aMod) && Number.isFinite(bMod) && aMod !== bMod) {
      return isAdd ? (aMod - bMod) : (bMod - aMod);
    }
    var aIsMon = a && a.tokenType === 'enemy';
    var bIsMon = b && b.tokenType === 'enemy';
    if (aIsMon !== bIsMon) return aIsMon ? 1 : -1;
    if (!aIsMon) {
      return String(a.name || '').localeCompare(String(b.name || '')) ||
        String(a.tokenId || a.id || '').localeCompare(String(b.tokenId || b.id || ''));
    }
    var szDiff = (Number(b.sizeCells) || 1) - (Number(a.sizeCells) || 1);
    if (szDiff !== 0) return szDiff;
    return String(a.name || '').localeCompare(String(b.name || '')) ||
      String(a.tokenId || a.id || '').localeCompare(String(b.tokenId || b.id || ''));
  }

  function sortTokensByTurnOrder(tokens, turnOrder) {
    var list = Array.isArray(tokens) ? tokens.slice() : [];
    var order = Array.isArray(turnOrder) ? turnOrder : [];
    if (!order.length) {
      return list.sort(compareDefaultOrder);
    }
    var idxMap = Object.create(null);
    for (var i = 0; i < order.length; i++) {
      if (order[i]) idxMap[order[i]] = i;
    }
    return list.sort(function (a, b) {
      var ai = Object.prototype.hasOwnProperty.call(idxMap, a.id) ? idxMap[a.id] : 1e9;
      var bi = Object.prototype.hasOwnProperty.call(idxMap, b.id) ? idxMap[b.id] : 1e9;
      if (ai !== bi) return ai - bi;
      return compareDefaultOrder(a, b);
    });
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

  var SESSION_STORAGE_KEY = 'ironbound_vtt_player_session';

  function getSavedPlayerSession() {
    try {
      var raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      var rId = String(parsed.roomId || '').trim().toUpperCase();
      var tok = String(parsed.sessionToken || '').trim();
      if (!rId || !tok) return null;
      return {
        roomId: rId,
        sessionToken: tok,
        playerName: sanitizeText(parsed.playerName, 40, 'Adventurer'),
        color: validHex(parsed.color, '#3b82f6'),
        savedAt: Number(parsed.savedAt) || 0,
      };
    } catch (e) {
      return null;
    }
  }

  function savePlayerSession(auth, color) {
    if (!auth || auth.role !== 'player' || !auth.roomId || !auth.sessionToken) return;
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
        roomId: String(auth.roomId).trim().toUpperCase(),
        sessionToken: String(auth.sessionToken),
        playerName: sanitizeText(auth.playerName, 40, 'Adventurer'),
        color: validHex(color || auth.color, '#3b82f6'),
        savedAt: Date.now(),
      }));
    } catch (e) {}
  }

  function clearPlayerSession() {
    try { localStorage.removeItem(SESSION_STORAGE_KEY); } catch (e) {}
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
      pingInterval: 5000,
      debug: 0,
      config: {
        iceServers: ICE_SERVERS,
        sdpSemantics: 'unified-plan',
      },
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

  var pendingConnQueues = new WeakMap();
  var closedConns = new WeakSet();

  function flushConnQueue(conn) {
    if (!conn || !conn.open) return;
    var queue = pendingConnQueues.get(conn);
    if (!queue || !queue.length) return;
    pendingConnQueues.delete(conn);
    for (var i = 0; i < queue.length; i++) {
      try {
        conn.send(queue[i]);
      } catch (err) {
        if (global.console && typeof global.console.warn === 'function') {
          global.console.warn('[VTT_P2P] Failed to flush queued message:', err);
        }
      }
    }
  }

  function clearConnQueue(conn) {
    if (conn) {
      pendingConnQueues.delete(conn);
      closedConns.add(conn);
    }
  }

  function sendConn(conn, payload, allowQueue) {
    if (!conn) return false;
    if (conn.open) {
      try {
        conn.send(payload);
        return true;
      } catch (err) {
        if (global.console && typeof global.console.warn === 'function') {
          global.console.warn('[VTT_P2P] Failed to send message:', err);
        }
        return false;
      }
    }
    if (allowQueue && !closedConns.has(conn)) {
      var queue = pendingConnQueues.get(conn);
      if (!queue) {
        queue = [];
        pendingConnQueues.set(conn, queue);
      }
      if (queue.length < 32) {
        queue.push(payload);
      }
      return true;
    }
    return false;
  }

  function waitForPeerOpen(peer, timeoutMs) {
    if (!peer || peer.destroyed) {
      return Promise.reject(new Error('PeerJS connection was destroyed before opening.'));
    }
    if (peer.open && !peer.disconnected) {
      return Promise.resolve();
    }
    return new Promise(function (resolve, reject) {
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('Timed out waiting for PeerJS signaling socket to reopen.'));
      }, timeoutMs || 8000);

      function cleanup() {
        clearTimeout(timer);
        if (typeof peer.off === 'function') {
          peer.off('open', onOpen);
          peer.off('error', onErr);
        } else if (typeof peer.removeListener === 'function') {
          peer.removeListener('open', onOpen);
          peer.removeListener('error', onErr);
        }
      }

      function onOpen() {
        if (settled) return;
        settled = true;
        cleanup();
        resolve();
      }

      function onErr(err) {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err || new Error('PeerJS signaling error while reconnecting.'));
      }

      peer.on('open', onOpen);
      peer.on('error', onErr);
      if (peer.disconnected && !peer.destroyed) {
        try { peer.reconnect(); } catch (e) {}
      }
    });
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
      chosenBg = '';
    }
    if (chosenBg && !C.isValidImageUrl(chosenBg)) {
      try { peer.destroy(); } catch (e) {}
      throw new Error('Could not load battlemap image "' + chosenBg + '". For local PC files, use "Upload .map" together with the image (or "Folder") so it can be embedded.');
    }

    var defaultBg = C.getDefaultBgColor ? C.getDefaultBgColor() : '#000000';
    var defaultGrid = C.getDefaultGridColor ? C.getDefaultGridColor() : '#ffffff';
    var initialRoomName = params.roomName !== undefined
      ? sanitizeText(params.roomName, 60, '')
      : sanitizeText(parsedText && parsedText.roomName, 60, '');

    var roomConfig = {
      id: roomCode,
      name: initialRoomName,
      bgImageUrl: chosenBg,
      bgColor: validHex(params.bgColor || (parsedText && parsedText.bgColor), defaultBg),
      gridCols: clampInt(params.gridCols != null ? params.gridCols : (parsedText && parsedText.gridCols), 4, 52, 30),
      gridRows: clampInt(params.gridRows != null ? params.gridRows : (parsedText && parsedText.gridRows), 4, 40, 30),
      cellSize: clampInt(params.cellSize != null ? params.cellSize : (parsedText && parsedText.squareDpi), 28, 160, 70),
      unitsPerSquare: M.normalizeUnitsPerSquare ? M.normalizeUnitsPerSquare(params.unitsPerSquare != null ? params.unitsPerSquare : (parsedText && parsedText.unitsPerSquare)) : 5,
      unitType: M.normalizeUnitType ? M.normalizeUnitType(params.unitType != null ? params.unitType : (parsedText && parsedText.unitType)) : '',
      gridSnap: M.normalizeGridSnap ? M.normalizeGridSnap(params.gridSnap != null ? params.gridSnap : (parsedText && parsedText.gridSnap)) : true,
      gridColor: validHex(parsedText && parsedText.gridColor, defaultGrid),
      gridOpacity: clampFloat(parsedText && parsedText.gridOpacity, 0, 1, 0.28),
      fogExtend: M.normalizeFogExtend ? M.normalizeFogExtend(parsedText && parsedText.fogExtend) : 0,
      lightIntensity: M.normalizeLightIntensity ? M.normalizeLightIntensity(params.lightIntensity != null ? params.lightIntensity : (parsedText && parsedText.lightIntensity)) : 1,
      lightHue: M.normalizeLightHue ? M.normalizeLightHue(params.lightHue != null ? params.lightHue : (parsedText && parsedText.lightHue)) : '#ffffff',
      obstaclesBlockLight: M.normalizeObstaclesBlockLight ? M.normalizeObstaclesBlockLight(params.obstaclesBlockLight != null ? params.obstaclesBlockLight : (parsedText && parsedText.obstaclesBlockLight)) : true,
      obstaclesInvisible: M.normalizeObstaclesInvisible ? M.normalizeObstaclesInvisible(params.obstaclesInvisible != null ? params.obstaclesInvisible : (parsedText && parsedText.obstaclesInvisible)) : false,
      game: M.normalizeGame ? M.normalizeGame(parsedText && parsedText.game) : 'D&D',
      turnLock: false,
      turnPillVisible: false,
      showTokenNames: true,
      activeTurnIndex: 0,
      roundNumber: 1,
      turnOrder: [],
      overlayAnimation: M.normalizeLayerAnimation ? M.normalizeLayerAnimation(parsedText && parsedText.overlayAnimation) : null,
      underlayAnimation: M.normalizeLayerAnimation ? M.normalizeLayerAnimation(parsedText && parsedText.underlayAnimation) : null,
      createdAt: now,
      updatedAt: now,
    };

    var dmName = sanitizeText(params.dmName, 40, '');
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

    var OFF_MAP_LIMIT = 50;
    function clampCoord(val, min, max, fallback, snapInt) {
      var n = Number(val);
      if (!isFinite(n)) return fallback;
      if (snapInt) n = Math.round(n);
      else n = Math.round(n * 100) / 100;
      return Math.max(min, Math.min(max, n));
    }
    function isEntityOutsideBoard(entity, isItem) {
      if (!entity) return false;
      var w = isItem ? Math.max(1, Number(entity.widthCells) || 1) : Math.max(1, Number(entity.sizeCells) || 1);
      var h = isItem ? Math.max(1, Number(entity.heightCells) || 1) : w;
      var gx = Number(entity.gridX) || 0;
      var gy = Number(entity.gridY) || 0;
      return (gx + w <= 0) || (gx >= roomConfig.gridCols) || (gy + h <= 0) || (gy >= roomConfig.gridRows);
    }

    var tokensMap = new Map();
    if (parsedText) {
      parsedText.tokens.forEach(function (pt) {
        if (!C.isValidImageUrl(pt.imageUrl)) return;
        var id = randomId();
        tokensMap.set(id, {
          id: id,
          roomId: roomCode,
          name: pt.name,
          tokenType: pt.tokenType === 'enemy' ? 'enemy' : 'player',
          imageUrl: pt.imageUrl,
          gridX: clampCoord(pt.gridX, -OFF_MAP_LIMIT, roomConfig.gridCols + OFF_MAP_LIMIT, 0, false),
          gridY: clampCoord(pt.gridY, -OFF_MAP_LIMIT, roomConfig.gridRows + OFF_MAP_LIMIT, Math.max(0, roomConfig.gridRows - pt.sizeCells), false),
          sizeCells: pt.sizeCells,
          ownerPlayerId: null,
          ownerPlayerName: pt.tokenType === 'enemy' ? '' : sanitizeText(pt.ownerPlayerName || '', 40, ''),
          ringColor: pt.ringColor,
          conditions: C.normalizeConditions(pt.conditions),
          initiativeMod: M.normalizeInitiativeMod ? M.normalizeInitiativeMod(pt.initiativeMod) : 1,
          darkVision: M.normalizeDarkVision ? M.normalizeDarkVision(pt.darkVision) : 0,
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
          gridX: clampCoord(pi.gridX, -OFF_MAP_LIMIT, roomConfig.gridCols + OFF_MAP_LIMIT, 0, false),
          gridY: clampCoord(pi.gridY, -OFF_MAP_LIMIT, roomConfig.gridRows + OFF_MAP_LIMIT, Math.max(0, roomConfig.gridRows - h), false),
          widthCells: w,
          heightCells: h,
          rotation: normalizeRotation(pi.rotation || 0),
          opacity: normalizeOpacity(pi.opacity),
          active: M.normalizeItemActive ? M.normalizeItemActive(pi.active) : (pi.active !== false),
          notes: sanitizeText(pi.notes, 200, ''),
          updatedAt: now,
        });
      });
    }

    function normalizeFogPolygons(rawPolys, legacyRects) {
      if (M && typeof M.normalizeFogPolygons === 'function') {
        return M.normalizeFogPolygons(rawPolys, legacyRects, roomConfig.gridCols, roomConfig.gridRows);
      }
      var cols = Math.max(1, roomConfig.gridCols);
      var rows = Math.max(1, roomConfig.gridRows);
      var out = [];
      var list = Array.isArray(rawPolys) ? rawPolys : [];
      for (var pi = 0; pi < list.length && out.length < 64; pi++) {
        var ring = list[pi];
        if (!Array.isArray(ring)) continue;
        var pts = [];
        for (var k = 0; k < ring.length && pts.length < 256; k++) {
          var p = ring[k];
          if (!p || typeof p !== 'object') continue;
          var nx = clampFloat(p.x, 0, cols, NaN);
          var ny = clampFloat(p.y, 0, rows, NaN);
          if (!Number.isFinite(nx) || !Number.isFinite(ny)) continue;
          nx = Math.round(nx * 1000) / 1000;
          ny = Math.round(ny * 1000) / 1000;
          pts.push({ x: nx, y: ny });
        }
        if (pts.length >= 3) out.push(pts);
      }
      return out;
    }

    function cloneFogPolygons(polys) {
      return (Array.isArray(polys) ? polys : []).map(function (poly) {
        return (Array.isArray(poly) ? poly : []).map(function (pt) {
          return { x: pt.x, y: pt.y };
        });
      });
    }

    function cloneFogItem(fi) {
      return Object.assign({}, fi, { polygons: cloneFogPolygons(fi.polygons) });
    }

    function normalizeObstaclePoints(rawPts, isClosed) {
      var cols = Math.max(1, roomConfig.gridCols || 30);
      var rows = Math.max(1, roomConfig.gridRows || 30);
      if (M && typeof M.normalizeObstaclePoints === 'function') {
        return M.normalizeObstaclePoints(rawPts, cols, rows, isClosed);
      }
      if (!Array.isArray(rawPts)) return [];
      var pts = [];
      for (var i = 0; i < rawPts.length && pts.length < 256; i++) {
        var pt = rawPts[i];
        if (!pt || typeof pt !== 'object') continue;
        var nx = clampFloat(pt.x, 0, cols, NaN);
        var ny = clampFloat(pt.y, 0, rows, NaN);
        if (!Number.isFinite(nx) || !Number.isFinite(ny)) continue;
        nx = Math.round(nx * 1000) / 1000;
        ny = Math.round(ny * 1000) / 1000;
        if (pts.length > 0 && Math.hypot(nx - pts[pts.length - 1].x, ny - pts[pts.length - 1].y) < 0.001) continue;
        pts.push({ x: nx, y: ny });
      }
      if (isClosed && pts.length >= 2 && Math.hypot(pts[pts.length - 1].x - pts[0].x, pts[pts.length - 1].y - pts[0].y) < 0.001) {
        pts.pop();
      }
      return pts;
    }

    function normalizeObstacleThickness(val) {
      if (M && typeof M.normalizeObstacleThickness === 'function') {
        return M.normalizeObstacleThickness(val);
      }
      var n = Number(val);
      if (!Number.isFinite(n)) return 0.05;
      return Math.max(0.01, Math.min(500, Math.round(n * 10000) / 10000));
    }

    function cloneObstacle(ob) {
      return Object.assign({}, ob, {
        points: (Array.isArray(ob.points) ? ob.points : []).map(function (pt) {
          return { x: pt.x, y: pt.y };
        }),
      });
    }

    function normalizeLightFlicker(val) {
      if (M && typeof M.normalizeLightFlicker === 'function') return M.normalizeLightFlicker(val);
      var s = String(val == null ? '' : val).trim().toLowerCase();
      return (s === 'fire' || s === 'fluorescent' || s === 'malfunction' || s === 'lightning') ? s : 'standard';
    }

    function normalizeLightRange(val) {
      var def = (roomConfig.unitsPerSquare || 5) * 6;
      if (M && typeof M.normalizeLightRange === 'function') return M.normalizeLightRange(val, def);
      var n = Number(val);
      return (isFinite(n) && n > 0) ? Math.max(0.1, Math.min(10000, n)) : def;
    }

    function cloneLight(lt) {
      return Object.assign({}, lt);
    }

    var fogItemsMap = new Map();
    if (parsedText && parsedText.fogItems) {
      parsedText.fogItems.forEach(function (pf, idx) {
        var normPolys = normalizeFogPolygons(pf.polygons, pf.rects);
        if (!normPolys.length) return;
        var fid = randomId();
        fogItemsMap.set(fid, {
          id: fid,
          roomId: roomCode,
          name: sanitizeText(pf.name, 48, 'Fog ' + (idx + 1)),
          active: pf.active !== false,
          polygons: normPolys,
          updatedAt: now,
        });
      });
    }

    var obstaclesMap = new Map();
    if (parsedText && parsedText.obstacles) {
      parsedText.obstacles.forEach(function (po, idx) {
        var closed = Boolean(po.closed);
        var normPts = normalizeObstaclePoints(po.points, closed);
        if (normPts.length < 2) return;
        if (closed && normPts.length < 3) closed = false;
        var oid = randomId();
        obstaclesMap.set(oid, {
          id: oid,
          roomId: roomCode,
          name: sanitizeText(po.name, 48, 'Obstacle ' + (idx + 1)),
          active: po.active !== false,
          closed: closed,
          thickness: normalizeObstacleThickness(po.thickness),
          color: validHex(po.color, '#000000'),
          note: sanitizeText(po.note || '', 200, ''),
          points: normPts,
          updatedAt: now,
        });
      });
    }

    var lightsMap = new Map();
    if (parsedText && parsedText.lights) {
      parsedText.lights.forEach(function (pl, idx) {
        var lx = clampCoord(pl.x, 0, roomConfig.gridCols, roomConfig.gridCols / 2, false);
        var ly = clampCoord(pl.y, 0, roomConfig.gridRows, roomConfig.gridRows / 2, false);
        var lid = randomId();
        lightsMap.set(lid, {
          id: lid,
          roomId: roomCode,
          name: sanitizeText(pl.name, 48, 'Light ' + (idx + 1)),
          active: pl.active !== false,
          x: lx,
          y: ly,
          range: normalizeLightRange(pl.range),
          color: validHex(pl.color, '#ffffff'),
          flicker: normalizeLightFlicker(pl.flicker),
          note: sanitizeText(pl.note || '', 200, ''),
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
        content: (dmName || 'DM') + ' opened room ' + roomCode + ' as DM host (PeerJS P2P).',
        dicePayload: null,
        createdAt: now,
      },
    ];

    var shapes = [];
    var MAX_SHAPES = 120;
    var savedHandout = (global.VTT_HANDOUTS && typeof global.VTT_HANDOUTS.loadStoredHandout === 'function')
      ? global.VTT_HANDOUTS.loadStoredHandout()
      : null;
    var handoutState = savedHandout || {
      filename: 'handout.handout',
      content: '',
      updatedAt: '',
      revision: 0,
    };
    function cloneHandout(forRole) {
      var content = handoutState.content || '';
      if (forRole && forRole !== 'dm' && global.VTT_HANDOUTS && typeof global.VTT_HANDOUTS.stripHiddenComments === 'function') {
        content = global.VTT_HANDOUTS.stripHiddenComments(content);
      }
      return {
        filename: handoutState.filename,
        content: content,
        updatedAt: handoutState.updatedAt,
        revision: handoutState.revision,
      };
    }
    var lightboxState = null;
    var lightboxMediaById = new Map();
    function isSafeLightboxUrl(raw) {
      var u = String(raw || '').trim();
      if (!u) return false;
      if (/^(javascript|vbscript):/i.test(u)) return false;
      if (/^data:text\/html/i.test(u)) return false;
      if (/^(https?:|blob:|file:)/i.test(u)) return true;
      if (/^data:image\/(png|jpe?g|webp|gif|avif|bmp|svg\+xml);base64,/i.test(u)) return true;
      if (/^data:application\/pdf;base64,/i.test(u)) return true;
      if (/^\.{0,2}\/[^\\]/.test(u)) return true;
      return false;
    }
    function cloneLightbox() {
      if (!lightboxState) return null;
      return Object.assign({}, lightboxState);
    }
    function rememberLightboxMedia(entry) {
      if (!entry || !entry.id || !entry.url) return;
      lightboxMediaById.set(entry.id, {
        id: entry.id,
        title: entry.title,
        mediaType: entry.mediaType,
        url: entry.url,
      });
      if (lightboxMediaById.size > 16) {
        var oldestKey = lightboxMediaById.keys().next().value;
        lightboxMediaById.delete(oldestKey);
      }
    }
    var remoteClients = new Set();
    var watchedViewportPlayers = new Set();
    var localListeners = new Set();
    var connListeners = new Set();
    var signalingConnected = !peer.disconnected;
    var closed = false;
    var pendingRoll3d = null;
    var pendingSoundRolls = {};
    var pendingInitRolls = {};
    var lastInitModByToken = Object.create(null);
    var initSession = null;
    var mediaPeerListeners = new Set();
    function createEmptyAmbienceDeck(slot) {
      return {
        slot: slot,
        sourceType: 'none',
        sourceUrl: '',
        youtubeId: '',
        title: '',
        playing: false,
        loop: true,
        positionSec: 0,
        durationSec: 0,
        updatedAt: Date.now(),
        volume: 65,
      };
    }

    function extractYtIdHost(raw) {
      var s = String(raw || '').trim();
      if (!s) return '';
      if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
      try {
        var u = new URL(s);
        var host = String(u.hostname || '').toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
        if (host === 'youtu.be') {
          var seg = String(u.pathname || '').split('/').filter(Boolean)[0] || '';
          return /^[A-Za-z0-9_-]{11}$/.test(seg) ? seg : '';
        }
        if (host === 'youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
          var v = u.searchParams.get('v');
          if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
          var parts = String(u.pathname || '').split('/').filter(Boolean);
          if (parts.length >= 2 && (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live')) {
            return /^[A-Za-z0-9_-]{11}$/.test(parts[1]) ? parts[1] : '';
          }
        }
      } catch (e) {}
      return '';
    }

    function sanitizeAmbienceDeck(raw, slot, fallbackDeck) {
      var base = fallbackDeck || createEmptyAmbienceDeck(slot);
      if (!raw || typeof raw !== 'object') return createEmptyAmbienceDeck(slot);
      var srcType = raw.sourceType === 'youtube'
        ? 'youtube'
        : (raw.sourceType === 'remote' ? 'remote' : (raw.sourceType === 'stream' ? 'stream' : 'none'));
      var ytId = '';
      if (srcType === 'youtube') {
        ytId = extractYtIdHost(raw.youtubeId || raw.sourceUrl);
        if (!ytId) srcType = 'none';
      }
      var safeUrl = '';
      if (srcType === 'youtube') {
        safeUrl = 'https://www.youtube.com/watch?v=' + ytId;
      } else if (srcType === 'remote') {
        var remUrl = String(raw.sourceUrl || '').trim();
        if (/^https?:\/\//i.test(remUrl)) {
          safeUrl = remUrl.slice(0, 1200);
        } else {
          srcType = 'none';
        }
      } else if (srcType === 'stream') {
        var rawUrl = String(raw.sourceUrl || '').trim();
        if (rawUrl.indexOf('local:') === 0) {
          safeUrl = sanitizeText(rawUrl, 160, 'local:Audio');
        } else if (/^https?:\/\//i.test(rawUrl)) {
          safeUrl = rawUrl.slice(0, 1200);
        } else {
          srcType = 'none';
        }
      }
      var volRaw = raw.volume != null ? raw.volume : raw.masterVolume;
      var vol = Math.round(Number(volRaw));
      if (!Number.isFinite(vol)) vol = base.volume;
      vol = Math.max(0, Math.min(100, vol));
      var pos = Math.max(0, Number(raw.positionSec) || 0);
      var dur = Math.max(0, Number(raw.durationSec) || 0);
      return {
        slot: slot,
        sourceType: srcType,
        sourceUrl: safeUrl,
        youtubeId: ytId,
        title: sanitizeText(raw.title || '', 120, ''),
        playing: srcType === 'none' ? false : Boolean(raw.playing),
        loop: raw.loop === undefined ? true : Boolean(raw.loop),
        positionSec: dur > 0 ? Math.min(dur, pos) : pos,
        durationSec: dur,
        updatedAt: Date.now(),
        volume: vol,
      };
    }

    function resolveRemoteMapAudioUrl(rawUrl) {
      var s = String(rawUrl || '').trim();
      if (!s) return '';
      if (/^https?:\/\//i.test(s)) return s.slice(0, 1200);
      if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
        try {
          var resolved = new URL(s, window.location.href).toString();
          if (/^https?:\/\//i.test(resolved)) return resolved.slice(0, 1200);
        } catch (e) {}
      }
      return '';
    }

    function buildAmbienceDecksFromMapEntries(entries) {
      var decks = [createEmptyAmbienceDeck(0), createEmptyAmbienceDeck(1), createEmptyAmbienceDeck(2)];
      if (!Array.isArray(entries) || !entries.length) return decks;
      entries.forEach(function (entry) {
        if (!entry || !entry.sourceUrl) return;
        var slot = Math.max(0, Math.min(2, Math.floor(Number(entry.slot) || 0)));
        var rawUrl = String(entry.sourceUrl || '').trim();
        var ytId = extractYtIdHost(rawUrl);
        if (ytId) {
          decks[slot] = {
            slot: slot,
            sourceType: 'youtube',
            sourceUrl: 'https://www.youtube.com/watch?v=' + ytId,
            youtubeId: ytId,
            title: sanitizeText(entry.title || ('YouTube (' + ytId + ')'), 120, 'YouTube (' + ytId + ')'),
            playing: Boolean(entry.autoPlay),
            loop: entry.loop === false ? false : true,
            positionSec: 0,
            durationSec: 0,
            updatedAt: Date.now(),
            volume: clampInt(entry.volume, 0, 100, 65),
          };
        } else {
          var resolvedUrl = resolveRemoteMapAudioUrl(rawUrl);
          if (resolvedUrl) {
            var fallbackTitle = '';
            try {
              var pu = new URL(resolvedUrl);
              var segs = (pu.pathname || '').split('/').filter(Boolean);
              fallbackTitle = segs.length ? decodeURIComponent(segs[segs.length - 1]).replace(/\.[^./\\]+$/, '').replace(/[_-]+/g, ' ').trim() : pu.hostname;
            } catch (e) { fallbackTitle = 'Audio Stream'; }
            decks[slot] = {
              slot: slot,
              sourceType: 'stream',
              sourceUrl: resolvedUrl,
              youtubeId: '',
              title: sanitizeText(entry.title || fallbackTitle || 'Audio Stream', 120, 'Audio Stream'),
              playing: Boolean(entry.autoPlay),
              loop: entry.loop === false ? false : true,
              positionSec: 0,
              durationSec: 0,
              updatedAt: Date.now(),
              volume: clampInt(entry.volume, 0, 100, 65),
            };
          }
        }
      });
      return decks;
    }

    var ambienceState = {
      bitrateKbps: 32,
      decks: buildAmbienceDecksFromMapEntries(parsedText && parsedText.ambience),
    };

    function cloneAmbience() {
      return {
        bitrateKbps: ambienceState.bitrateKbps,
        decks: ambienceState.decks.map(function (d) { return Object.assign({}, d); }),
      };
    }

    function sanitizeAmbienceUpdate(raw) {
      var bRate = Math.round(Number(raw && raw.bitrateKbps));
      if (!Number.isFinite(bRate)) bRate = ambienceState.bitrateKbps;
      bRate = Math.max(16, Math.min(192, bRate));
      var decks = [];
      if (raw && Array.isArray(raw.decks)) {
        for (var i = 0; i < 3; i++) {
          decks.push(sanitizeAmbienceDeck(raw.decks[i], i, ambienceState.decks[i]));
        }
      } else {
        decks.push(sanitizeAmbienceDeck(raw, 0, ambienceState.decks[0]));
        decks.push(Object.assign({}, ambienceState.decks[1]));
        decks.push(Object.assign({}, ambienceState.decks[2]));
      }
      return {
        bitrateKbps: bRate,
        decks: decks,
      };
    }

    function notifyMediaPeer(evt, peerId, playerId) {
      if (!peerId) return;
      mediaPeerListeners.forEach(function (fn) {
        try { fn(evt, peerId, playerId); } catch (e) {}
      });
    }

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
      return sortTokensByTurnOrder(
        Array.from(tokensMap.values()).map(function (t) { return Object.assign({}, t); }),
        roomConfig.turnOrder
      );
    }

    function getInitDieSides() {
      return roomConfig.game === 'AD&D' ? 10 : 20;
    }

    function getRoundWord() {
      return roomConfig.game === 'D&D' ? 'Round' : 'Turn';
    }

    function getDefaultInitMod(tok) {
      if (Object.prototype.hasOwnProperty.call(lastInitModByToken, tok.id)) {
        return lastInitModByToken[tok.id];
      }
      var base = Number(tok.initiativeMod);
      return Number.isFinite(base) ? Math.round(base) : 1;
    }

    function sendToPlayerId(playerId, payload) {
      if (!playerId) return false;
      if (playerId === dmPlayer.id) {
        emitLocal(payload);
        return true;
      }
      var sent = false;
      remoteClients.forEach(function (client) {
        if (client.player && client.player.id === playerId) {
          sendConn(client.conn, payload);
          sent = true;
        }
      });
      return sent;
    }

    function sendToDms(payload) {
      broadcastAll(payload, function (target) { return target.role === 'dm'; });
    }

    function getOnlineAssignedPlayerIdsForToken(tok) {
      if (!tok || !tok.ownerPlayerId) return null;
      var pe = playersMap.get(tok.ownerPlayerId);
      if (!pe || !pe.info || !pe.info.isOnline) return null;
      return pe.info.id;
    }

    function finalizeSilentInitSession() {
      if (!initSession || initSession.mode !== 'silent') return;
      var sides = getInitDieSides();
      var results = [];
      var seen = Object.create(null);
      var targets = initSession.rollTargetTokenIds.slice();
      for (var i = 0; i < targets.length; i++) {
        var tid = targets[i];
        if (seen[tid]) continue;
        seen[tid] = true;
        var tok = tokensMap.get(tid);
        if (!tok) continue;
        var rollVal = cryptoRandomInt(1, sides + 1);
        var modVal = Object.prototype.hasOwnProperty.call(initSession.postedMods, tid)
          ? initSession.postedMods[tid]
          : undefined;
        results.push({
          tokenId: tid,
          roll: rollVal,
          modifier: modVal,
          dieSides: sides,
        });
      }
      sendToDms({
        type: 'init:silentResults',
        sessionId: initSession.id,
        dieSides: sides,
        results: results,
      });
      initSession = null;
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
        .map(cloneFogItem)
        .sort(function (a, b) {
          var nc = String(a.name || '').localeCompare(String(b.name || ''));
          if (nc !== 0) return nc;
          return String(a.id || '').localeCompare(String(b.id || ''));
        });
    }

    function getSortedObstacles() {
      return Array.from(obstaclesMap.values())
        .map(cloneObstacle)
        .sort(function (a, b) {
          var nc = String(a.name || '').localeCompare(String(b.name || ''));
          if (nc !== 0) return nc;
          return String(a.id || '').localeCompare(String(b.id || ''));
        });
    }

    function getSortedLights() {
      return Array.from(lightsMap.values())
        .map(cloneLight)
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
      var isReqDm = requester && requester.role === 'dm';
      var visTokens = isReqDm
        ? getSortedTokens()
        : getSortedTokens().filter(function (t) { return !isEntityOutsideBoard(t, false); });
      var visItems = isReqDm
        ? getSortedItems()
        : getSortedItems().filter(function (it) { return !isEntityOutsideBoard(it, true) && it.active !== false; });
      return {
        room: Object.assign({}, roomConfig),
        players: getPublicPlayers(),
        tokens: visTokens,
        items: visItems,
        fogItems: getSortedFogItems(),
        obstacles: getSortedObstacles(),
        lights: getSortedLights(),
        shapes: shapes.slice(),
        messages: getMessagesForPlayer(requester),
        ambience: cloneAmbience(),
        handout: cloneHandout(requester && requester.role),
        lightbox: cloneLightbox(),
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
      if (patch.bgColor !== undefined) roomConfig.bgColor = validHex(patch.bgColor, roomConfig.bgColor || (C.getDefaultBgColor ? C.getDefaultBgColor() : '#000000'));
      if (patch.name !== undefined) roomConfig.name = sanitizeText(patch.name, 60, '');
      if (patch.gridCols !== undefined) roomConfig.gridCols = clampInt(patch.gridCols, 4, 52, roomConfig.gridCols);
      if (patch.gridRows !== undefined) roomConfig.gridRows = clampInt(patch.gridRows, 4, 40, roomConfig.gridRows);
      if (patch.cellSize !== undefined) roomConfig.cellSize = clampInt(patch.cellSize, 28, 160, roomConfig.cellSize);
      if (patch.unitsPerSquare !== undefined) roomConfig.unitsPerSquare = M.normalizeUnitsPerSquare ? M.normalizeUnitsPerSquare(patch.unitsPerSquare) : roomConfig.unitsPerSquare;
      if (patch.unitType !== undefined) roomConfig.unitType = M.normalizeUnitType ? M.normalizeUnitType(patch.unitType) : roomConfig.unitType;
      if (patch.gridSnap !== undefined) roomConfig.gridSnap = M.normalizeGridSnap ? M.normalizeGridSnap(patch.gridSnap) : Boolean(patch.gridSnap);
      if (patch.gridColor !== undefined) roomConfig.gridColor = validHex(patch.gridColor, roomConfig.gridColor);
      if (patch.gridOpacity !== undefined) roomConfig.gridOpacity = clampFloat(patch.gridOpacity, 0, 1, roomConfig.gridOpacity);
      if (patch.fogExtend !== undefined) roomConfig.fogExtend = M.normalizeFogExtend ? M.normalizeFogExtend(patch.fogExtend) : roomConfig.fogExtend;
      if (patch.lightIntensity !== undefined) roomConfig.lightIntensity = M.normalizeLightIntensity ? M.normalizeLightIntensity(patch.lightIntensity) : clampFloat(patch.lightIntensity, 0, 1, 1);
      if (patch.lightHue !== undefined) roomConfig.lightHue = M.normalizeLightHue ? M.normalizeLightHue(patch.lightHue) : validHex(patch.lightHue, '#ffffff');
      if (patch.obstaclesBlockLight !== undefined) roomConfig.obstaclesBlockLight = M.normalizeObstaclesBlockLight ? M.normalizeObstaclesBlockLight(patch.obstaclesBlockLight) : Boolean(patch.obstaclesBlockLight);
      if (patch.obstaclesInvisible !== undefined) roomConfig.obstaclesInvisible = M.normalizeObstaclesInvisible ? M.normalizeObstaclesInvisible(patch.obstaclesInvisible) : Boolean(patch.obstaclesInvisible);
      if (patch.game !== undefined) roomConfig.game = M.normalizeGame ? M.normalizeGame(patch.game) : roomConfig.game;
      if (patch.overlayAnimation !== undefined) {
        var nextOv = M.normalizeLayerAnimation ? M.normalizeLayerAnimation(patch.overlayAnimation) : null;
        if (nextOv && nextOv.imageUrl && !C.isValidImageUrl(nextOv.imageUrl)) {
          throw new Error('Invalid Overlay Animation image URL.');
        }
        roomConfig.overlayAnimation = nextOv;
      }
      if (patch.underlayAnimation !== undefined) {
        var nextUn = M.normalizeLayerAnimation ? M.normalizeLayerAnimation(patch.underlayAnimation) : null;
        if (nextUn && nextUn.imageUrl && !C.isValidImageUrl(nextUn.imageUrl)) {
          throw new Error('Invalid Underlay Animation image URL.');
        }
        roomConfig.underlayAnimation = nextUn;
      }
      if (patch.turnLock !== undefined) roomConfig.turnLock = Boolean(patch.turnLock);
      if (patch.turnPillVisible !== undefined) roomConfig.turnPillVisible = Boolean(patch.turnPillVisible);
      if (patch.showTokenNames !== undefined) roomConfig.showTokenNames = Boolean(patch.showTokenNames);
      if (patch.activeTurnIndex !== undefined) roomConfig.activeTurnIndex = clampInt(patch.activeTurnIndex, 0, 500, roomConfig.activeTurnIndex);
      if (patch.roundNumber !== undefined) roomConfig.roundNumber = clampInt(patch.roundNumber, 1, 9999, roomConfig.roundNumber);
      if (Array.isArray(patch.turnOrder)) {
        roomConfig.turnOrder = patch.turnOrder.filter(function (id) { return typeof id === 'string' && tokensMap.has(id); });
      }
      roomConfig.updatedAt = new Date().toISOString();

      if (patch.clearTokens) {
        tokensMap.clear();
        itemsMap.clear();
        fogItemsMap.clear();
        obstaclesMap.clear();
        lightsMap.clear();
        shapes = [];
        lastInitModByToken = Object.create(null);
        initSession = null;
        roomConfig.turnOrder = [];
        roomConfig.activeTurnIndex = 0;
        roomConfig.roundNumber = 1;
        roomConfig.turnLock = false;
        roomConfig.turnPillVisible = false;
      } else {
        tokensMap.forEach(function (t) {
          t.gridX = clampCoord(t.gridX, -OFF_MAP_LIMIT, roomConfig.gridCols + OFF_MAP_LIMIT, 0, false);
          t.gridY = clampCoord(t.gridY, -OFF_MAP_LIMIT, roomConfig.gridRows + OFF_MAP_LIMIT, 0, false);
        });
        itemsMap.forEach(function (it) {
          it.gridX = clampCoord(it.gridX, -OFF_MAP_LIMIT, roomConfig.gridCols + OFF_MAP_LIMIT, 0, false);
          it.gridY = clampCoord(it.gridY, -OFF_MAP_LIMIT, roomConfig.gridRows + OFF_MAP_LIMIT, 0, false);
        });
        fogItemsMap.forEach(function (fi) {
          fi.polygons = normalizeFogPolygons(fi.polygons, fi.rects);
          delete fi.rects;
        });
        obstaclesMap.forEach(function (ob) {
          ob.points = normalizeObstaclePoints(ob.points, ob.closed);
        });
        lightsMap.forEach(function (lt) {
          lt.x = clampCoord(lt.x, 0, roomConfig.gridCols, roomConfig.gridCols / 2, false);
          lt.y = clampCoord(lt.y, 0, roomConfig.gridRows, roomConfig.gridRows / 2, false);
        });
      }
    }

    function matchOnlinePlayerByName(rawName) {
      var target = String(rawName || '').trim().toLowerCase();
      if (!target) return null;
      var matched = null;
      playersMap.forEach(function (entry) {
        if (matched) return;
        var info = entry && entry.info;
        if (!info || info.role !== 'player' || !info.isOnline) return;
        if (String(info.name || '').trim().toLowerCase() === target) {
          matched = info;
        }
      });
      return matched;
    }

    function autoAssignNamedTokens() {
      var updated = [];
      var ts = new Date().toISOString();
      tokensMap.forEach(function (tok) {
        if (!tok || tok.tokenType === 'enemy') return;
        var desiredName = String(tok.ownerPlayerName || '').trim();
        if (!desiredName) return;
        if (tok.ownerPlayerId && playersMap.has(tok.ownerPlayerId)) return;
        var player = matchOnlinePlayerByName(desiredName);
        if (!player) return;
        tok.ownerPlayerId = player.id;
        tok.ownerPlayerName = sanitizeText(player.name, 40, desiredName);
        tok.updatedAt = ts;
        updated.push(tok);
      });
      if (updated.length) {
        roomConfig.updatedAt = ts;
      }
      return updated;
    }

    function applyMapConfigText(rawText) {
      var parsed = M.parseMapConfigText(rawText);
      var nextMapBg = String(parsed.battlemapUrl || '').trim();
      if (nextMapBg && !C.isValidImageUrl(nextMapBg)) {
        throw new Error('Could not load BATTLEMAP_URL "' + nextMapBg + '". For local PC files, use "Upload .map" together with the image (or "Folder") so it can be embedded.');
      }
      var ts = new Date().toISOString();
      roomConfig.name = sanitizeText(parsed.roomName, 60, '');
      roomConfig.bgImageUrl = nextMapBg;
      roomConfig.bgColor = validHex(parsed.bgColor, C.getDefaultBgColor ? C.getDefaultBgColor() : '#000000');
      roomConfig.gridCols = clampInt(parsed.gridCols, 4, 52, 30);
      roomConfig.gridRows = clampInt(parsed.gridRows, 4, 40, 30);
      roomConfig.cellSize = clampInt(parsed.squareDpi, 28, 160, 70);
      roomConfig.unitsPerSquare = M.normalizeUnitsPerSquare ? M.normalizeUnitsPerSquare(parsed.unitsPerSquare) : 5;
      roomConfig.unitType = M.normalizeUnitType ? M.normalizeUnitType(parsed.unitType) : '';
      roomConfig.gridSnap = M.normalizeGridSnap ? M.normalizeGridSnap(parsed.gridSnap) : true;
      roomConfig.gridColor = validHex(parsed.gridColor, C.getDefaultGridColor ? C.getDefaultGridColor() : '#ffffff');
      roomConfig.gridOpacity = clampFloat(parsed.gridOpacity, 0, 1, 0.28);
      roomConfig.fogExtend = M.normalizeFogExtend ? M.normalizeFogExtend(parsed.fogExtend) : 0;
      roomConfig.lightIntensity = M.normalizeLightIntensity ? M.normalizeLightIntensity(parsed.lightIntensity) : 1;
      roomConfig.lightHue = M.normalizeLightHue ? M.normalizeLightHue(parsed.lightHue) : '#ffffff';
      roomConfig.obstaclesBlockLight = M.normalizeObstaclesBlockLight ? M.normalizeObstaclesBlockLight(parsed.obstaclesBlockLight) : true;
      roomConfig.obstaclesInvisible = M.normalizeObstaclesInvisible ? M.normalizeObstaclesInvisible(parsed.obstaclesInvisible) : false;
      roomConfig.game = M.normalizeGame ? M.normalizeGame(parsed.game) : 'D&D';
      roomConfig.overlayAnimation = M.normalizeLayerAnimation ? M.normalizeLayerAnimation(parsed.overlayAnimation) : null;
      if (roomConfig.overlayAnimation && roomConfig.overlayAnimation.imageUrl && !C.isValidImageUrl(roomConfig.overlayAnimation.imageUrl)) {
        roomConfig.overlayAnimation.imageUrl = '';
        roomConfig.overlayAnimation.enabled = false;
      }
      roomConfig.underlayAnimation = M.normalizeLayerAnimation ? M.normalizeLayerAnimation(parsed.underlayAnimation) : null;
      if (roomConfig.underlayAnimation && roomConfig.underlayAnimation.imageUrl && !C.isValidImageUrl(roomConfig.underlayAnimation.imageUrl)) {
        roomConfig.underlayAnimation.imageUrl = '';
        roomConfig.underlayAnimation.enabled = false;
      }
      roomConfig.turnLock = false;
      roomConfig.turnPillVisible = false;
      roomConfig.activeTurnIndex = 0;
      roomConfig.roundNumber = 1;
      roomConfig.turnOrder = [];
      roomConfig.updatedAt = ts;

      var skipped = [];
      tokensMap.clear();
      itemsMap.clear();
      fogItemsMap.clear();
      obstaclesMap.clear();
      lightsMap.clear();
      shapes = [];
      lastInitModByToken = Object.create(null);
      initSession = null;
      parsed.tokens.forEach(function (pt) {
        if (!C.isValidImageUrl(pt.imageUrl)) { skipped.push(pt.name + ' (' + pt.imageUrl + ')'); return; }
        var id = randomId();
        tokensMap.set(id, {
          id: id,
          roomId: roomCode,
          name: pt.name,
          tokenType: pt.tokenType === 'enemy' ? 'enemy' : 'player',
          imageUrl: pt.imageUrl,
          gridX: clampCoord(pt.gridX, -OFF_MAP_LIMIT, roomConfig.gridCols + OFF_MAP_LIMIT, 0, false),
          gridY: clampCoord(pt.gridY, -OFF_MAP_LIMIT, roomConfig.gridRows + OFF_MAP_LIMIT, Math.max(0, roomConfig.gridRows - pt.sizeCells), false),
          sizeCells: pt.sizeCells,
          ownerPlayerId: null,
          ownerPlayerName: pt.tokenType === 'enemy' ? '' : sanitizeText(pt.ownerPlayerName || '', 40, ''),
          ringColor: pt.ringColor,
          conditions: C.normalizeConditions(pt.conditions),
          initiativeMod: M.normalizeInitiativeMod ? M.normalizeInitiativeMod(pt.initiativeMod) : 1,
          darkVision: M.normalizeDarkVision ? M.normalizeDarkVision(pt.darkVision) : 0,
          notes: pt.notes,
          updatedAt: ts,
        });
      });
      autoAssignNamedTokens();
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
          gridX: clampCoord(pi.gridX, -OFF_MAP_LIMIT, roomConfig.gridCols + OFF_MAP_LIMIT, 0, false),
          gridY: clampCoord(pi.gridY, -OFF_MAP_LIMIT, roomConfig.gridRows + OFF_MAP_LIMIT, Math.max(0, roomConfig.gridRows - h), false),
          widthCells: w,
          heightCells: h,
          rotation: normalizeRotation(pi.rotation || 0),
          opacity: normalizeOpacity(pi.opacity),
          active: M.normalizeItemActive ? M.normalizeItemActive(pi.active) : (pi.active !== false),
          notes: sanitizeText(pi.notes, 200, ''),
          updatedAt: ts,
        });
      });
      (parsed.fogItems || []).forEach(function (pf, idx) {
        var normPolys = normalizeFogPolygons(pf.polygons, pf.rects);
        if (!normPolys.length) return;
        var fid = randomId();
        fogItemsMap.set(fid, {
          id: fid,
          roomId: roomCode,
          name: sanitizeText(pf.name, 48, 'Fog ' + (idx + 1)),
          active: pf.active !== false,
          polygons: normPolys,
          updatedAt: ts,
        });
      });
      (parsed.obstacles || []).forEach(function (po, idx) {
        var closed = Boolean(po.closed);
        var normPts = normalizeObstaclePoints(po.points, closed);
        if (normPts.length < 2) return;
        if (closed && normPts.length < 3) closed = false;
        var oid = randomId();
        obstaclesMap.set(oid, {
          id: oid,
          roomId: roomCode,
          name: sanitizeText(po.name, 48, 'Obstacle ' + (idx + 1)),
          active: po.active !== false,
          closed: closed,
          thickness: normalizeObstacleThickness(po.thickness),
          color: validHex(po.color, '#000000'),
          note: sanitizeText(po.note || '', 200, ''),
          points: normPts,
          updatedAt: ts,
        });
      });
      (parsed.lights || []).forEach(function (pl, idx) {
        var lx = clampCoord(pl.x, 0, roomConfig.gridCols, roomConfig.gridCols / 2, false);
        var ly = clampCoord(pl.y, 0, roomConfig.gridRows, roomConfig.gridRows / 2, false);
        var lid = randomId();
        lightsMap.set(lid, {
          id: lid,
          roomId: roomCode,
          name: sanitizeText(pl.name, 48, 'Light ' + (idx + 1)),
          active: pl.active !== false,
          x: lx,
          y: ly,
          range: normalizeLightRange(pl.range),
          color: validHex(pl.color, '#ffffff'),
          flicker: normalizeLightFlicker(pl.flicker),
          note: sanitizeText(pl.note || '', 200, ''),
          updatedAt: ts,
        });
      });
      if (parsed.ambience && parsed.ambience.length) {
        ambienceState = {
          bitrateKbps: ambienceState.bitrateKbps,
          decks: buildAmbienceDecksFromMapEntries(parsed.ambience),
        };
      }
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
            var wasTokOutside = isEntityOutsideBoard(token, false);
            var snapTok = roomConfig.gridSnap !== false;
            var nextTokX;
            var nextTokY;
            if (isDm) {
              nextTokX = clampCoord(msg.gridX, -OFF_MAP_LIMIT, roomConfig.gridCols + OFF_MAP_LIMIT, token.gridX, snapTok);
              nextTokY = clampCoord(msg.gridY, -OFF_MAP_LIMIT, roomConfig.gridRows + OFF_MAP_LIMIT, token.gridY, snapTok);
            } else {
              var maxX = Math.max(0, roomConfig.gridCols - token.sizeCells);
              var maxY = Math.max(0, roomConfig.gridRows - token.sizeCells);
              nextTokX = clampCoord(msg.gridX, 0, maxX, token.gridX, snapTok);
              nextTokY = clampCoord(msg.gridY, 0, maxY, token.gridY, snapTok);
            }
            if (snapTok && (nextTokX !== token.gridX || nextTokY !== token.gridY)) {
              var tsz = Math.max(1, Number(token.sizeCells) || 1);
              var spotOccupied = false;
              tokensMap.forEach(function (other) {
                if (spotOccupied || !other || other.id === token.id) return;
                var osz = Math.max(1, Number(other.sizeCells) || 1);
                if (nextTokX < other.gridX + osz && nextTokX + tsz > other.gridX && nextTokY < other.gridY + osz && nextTokY + tsz > other.gridY) {
                  spotOccupied = true;
                }
              });
              if (spotOccupied) {
                var revertCopy = Object.assign({}, token);
                broadcastAll(
                  { type: 'token:updated', token: revertCopy },
                  wasTokOutside ? function (pl) { return pl.role === 'dm'; } : null
                );
                break;
              }
            }
            token.gridX = nextTokX;
            token.gridY = nextTokY;
            var nowTokOutside = isEntityOutsideBoard(token, false);
            token.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            var tokCopy = Object.assign({}, token);
            broadcastAll({ type: 'token:updated', token: tokCopy }, function (pl) { return pl.role === 'dm'; });
            if (!wasTokOutside && !nowTokOutside) {
              broadcastAll({ type: 'token:updated', token: tokCopy }, function (pl) { return pl.role !== 'dm'; });
            } else if (wasTokOutside && !nowTokOutside) {
              broadcastAll({ type: 'token:created', token: tokCopy }, function (pl) { return pl.role !== 'dm'; });
            } else if (!wasTokOutside && nowTokOutside) {
              broadcastAll({ type: 'token:deleted', tokenId: token.id }, function (pl) { return pl.role !== 'dm'; });
            }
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
              tokenType: msg.token.tokenType === 'enemy' ? 'enemy' : 'player',
              imageUrl: String(msg.token.imageUrl).trim(),
              gridX: clampCoord(msg.token.gridX, -OFF_MAP_LIMIT, roomConfig.gridCols + OFF_MAP_LIMIT, 0, false),
              gridY: clampCoord(msg.token.gridY, -OFF_MAP_LIMIT, roomConfig.gridRows + OFF_MAP_LIMIT, Math.max(0, roomConfig.gridRows - sizeCells), false),
              sizeCells: sizeCells,
              ownerPlayerId: validOwner,
              ownerPlayerName: msg.token.tokenType === 'enemy'
                ? ''
                : (validOwner
                  ? sanitizeText(playersMap.get(validOwner).info.name, 40, '')
                  : sanitizeText(msg.token.ownerPlayerName || '', 40, '')),
              ringColor: validHex(msg.token.ringColor, '#d97706'),
              conditions: C.normalizeConditions(msg.token.conditions),
              initiativeMod: M.normalizeInitiativeMod ? M.normalizeInitiativeMod(msg.token.initiativeMod) : 1,
              darkVision: M.normalizeDarkVision ? M.normalizeDarkVision(msg.token.darkVision) : 0,
              notes: sanitizeText(msg.token.notes, 200, ''),
              updatedAt: ts,
            };
            tokensMap.set(created.id, created);
            roomConfig.updatedAt = ts;
            var createdOut = isEntityOutsideBoard(created, false);
            broadcastAll(
              { type: 'token:created', token: Object.assign({}, created) },
              createdOut ? function (pl) { return pl.role === 'dm'; } : null
            );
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
            var condOut = isEntityOutsideBoard(condTok, false);
            broadcastAll(
              { type: 'token:updated', token: Object.assign({}, condTok) },
              condOut ? function (pl) { return pl.role === 'dm'; } : null
            );
            break;
          }
          case 'token:update': {
            if (!isDm) { replyError('Only the DM can edit token properties.'); return; }
            var existing = tokensMap.get(msg.tokenId);
            if (!existing) return;
            var wasExOutside = isEntityOutsideBoard(existing, false);
            var p = msg.patch || {};
            if (p.imageUrl !== undefined) {
              if (!C.isValidImageUrl(p.imageUrl)) throw new Error('Invalid token image URL.');
              existing.imageUrl = String(p.imageUrl).trim();
            }
            var ns = p.sizeCells !== undefined ? clampInt(p.sizeCells, 1, 4, existing.sizeCells) : existing.sizeCells;
            existing.sizeCells = ns;
            existing.gridX = p.gridX !== undefined
              ? clampCoord(p.gridX, -OFF_MAP_LIMIT, roomConfig.gridCols + OFF_MAP_LIMIT, existing.gridX, false)
              : clampCoord(existing.gridX, -OFF_MAP_LIMIT, roomConfig.gridCols + OFF_MAP_LIMIT, 0, false);
            existing.gridY = p.gridY !== undefined
              ? clampCoord(p.gridY, -OFF_MAP_LIMIT, roomConfig.gridRows + OFF_MAP_LIMIT, existing.gridY, false)
              : clampCoord(existing.gridY, -OFF_MAP_LIMIT, roomConfig.gridRows + OFF_MAP_LIMIT, 0, false);
            if (p.ownerPlayerId !== undefined) {
              existing.ownerPlayerId = p.ownerPlayerId && playersMap.has(p.ownerPlayerId) ? p.ownerPlayerId : null;
              existing.ownerPlayerName = existing.ownerPlayerId
                ? sanitizeText(playersMap.get(existing.ownerPlayerId).info.name, 40, '')
                : (p.ownerPlayerName !== undefined ? sanitizeText(p.ownerPlayerName, 40, '') : '');
            } else if (p.ownerPlayerName !== undefined) {
              existing.ownerPlayerName = existing.tokenType === 'enemy' ? '' : sanitizeText(p.ownerPlayerName, 40, '');
            }
            if (p.name !== undefined) existing.name = sanitizeText(p.name, 48, existing.name);
            if (p.tokenType === 'player' || p.tokenType === 'enemy') existing.tokenType = p.tokenType;
            if (p.ringColor !== undefined) existing.ringColor = validHex(p.ringColor, existing.ringColor);
            if (p.conditions !== undefined) existing.conditions = C.normalizeConditions(p.conditions);
            if (p.initiativeMod !== undefined) existing.initiativeMod = M.normalizeInitiativeMod ? M.normalizeInitiativeMod(p.initiativeMod) : existing.initiativeMod;
            if (p.darkVision !== undefined) existing.darkVision = M.normalizeDarkVision ? M.normalizeDarkVision(p.darkVision) : existing.darkVision;
            if (p.notes !== undefined) existing.notes = sanitizeText(p.notes, 200, '');
            existing.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            var nowExOutside = isEntityOutsideBoard(existing, false);
            var exCopy = Object.assign({}, existing);
            broadcastAll({ type: 'token:updated', token: exCopy }, function (pl) { return pl.role === 'dm'; });
            if (!wasExOutside && !nowExOutside) {
              broadcastAll({ type: 'token:updated', token: exCopy }, function (pl) { return pl.role !== 'dm'; });
            } else if (wasExOutside && !nowExOutside) {
              broadcastAll({ type: 'token:created', token: exCopy }, function (pl) { return pl.role !== 'dm'; });
            } else if (!wasExOutside && nowExOutside) {
              broadcastAll({ type: 'token:deleted', tokenId: existing.id }, function (pl) { return pl.role !== 'dm'; });
            }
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
              gridX: clampCoord(rawItem.gridX, -OFF_MAP_LIMIT, roomConfig.gridCols + OFF_MAP_LIMIT, 0, false),
              gridY: clampCoord(rawItem.gridY, -OFF_MAP_LIMIT, roomConfig.gridRows + OFF_MAP_LIMIT, Math.max(0, roomConfig.gridRows - ih), false),
              widthCells: iw,
              heightCells: ih,
              rotation: normalizeRotation(rawItem.rotation || 0),
              opacity: normalizeOpacity(rawItem.opacity),
              active: M.normalizeItemActive ? M.normalizeItemActive(rawItem.active) : (rawItem.active !== false),
              notes: sanitizeText(rawItem.notes, 200, ''),
              updatedAt: its,
            };
            itemsMap.set(createdItem.id, createdItem);
            roomConfig.updatedAt = its;
            var itemCreatedHidden = isEntityOutsideBoard(createdItem, true) || createdItem.active === false;
            broadcastAll(
              { type: 'item:created', item: Object.assign({}, createdItem) },
              itemCreatedHidden ? function (pl) { return pl.role === 'dm'; } : null
            );
            break;
          }
          case 'item:update': {
            if (!isDm) { replyError('Only the DM can move or resize map items.'); return; }
            var exItem = itemsMap.get(msg.itemId);
            if (!exItem) return;
            var wasItemHidden = isEntityOutsideBoard(exItem, true) || exItem.active === false;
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
              ? clampCoord(ip.gridX, -OFF_MAP_LIMIT, roomConfig.gridCols + OFF_MAP_LIMIT, exItem.gridX, false)
              : clampCoord(exItem.gridX, -OFF_MAP_LIMIT, roomConfig.gridCols + OFF_MAP_LIMIT, 0, false);
            exItem.gridY = ip.gridY !== undefined
              ? clampCoord(ip.gridY, -OFF_MAP_LIMIT, roomConfig.gridRows + OFF_MAP_LIMIT, exItem.gridY, false)
              : clampCoord(exItem.gridY, -OFF_MAP_LIMIT, roomConfig.gridRows + OFF_MAP_LIMIT, 0, false);
            if (ip.name !== undefined) exItem.name = sanitizeText(ip.name, 48, exItem.name);
            if (ip.layer === 'floor' || ip.layer === 'sky') exItem.layer = ip.layer;
            if (ip.rotation !== undefined) exItem.rotation = normalizeRotation(ip.rotation);
            if (ip.opacity !== undefined) exItem.opacity = normalizeOpacity(ip.opacity);
            if (ip.active !== undefined) exItem.active = M.normalizeItemActive ? M.normalizeItemActive(ip.active) : (ip.active !== false);
            if (ip.notes !== undefined) exItem.notes = sanitizeText(ip.notes, 200, '');
            exItem.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            var nowItemHidden = isEntityOutsideBoard(exItem, true) || exItem.active === false;
            var itemCopy = Object.assign({}, exItem);
            broadcastAll({ type: 'item:updated', item: itemCopy }, function (pl) { return pl.role === 'dm'; });
            if (!wasItemHidden && !nowItemHidden) {
              broadcastAll({ type: 'item:updated', item: itemCopy }, function (pl) { return pl.role !== 'dm'; });
            } else if (wasItemHidden && !nowItemHidden) {
              broadcastAll({ type: 'item:created', item: itemCopy }, function (pl) { return pl.role !== 'dm'; });
            } else if (!wasItemHidden && nowItemHidden) {
              broadcastAll({ type: 'item:deleted', itemId: exItem.id }, function (pl) { return pl.role !== 'dm'; });
            }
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
            var fPolys = normalizeFogPolygons(rawFog.polygons, rawFog.rects);
            if (!fPolys.length) { replyError('Fog item requires at least one closed polygon (3+ points).'); return; }
            var fts = new Date().toISOString();
            var createdFog = {
              id: randomId(),
              roomId: roomCode,
              name: sanitizeText(rawFog.name, 48, 'Fog ' + (fogItemsMap.size + 1)),
              active: rawFog.active !== false,
              polygons: fPolys,
              updatedAt: fts,
            };
            fogItemsMap.set(createdFog.id, createdFog);
            roomConfig.updatedAt = fts;
            broadcastAll({ type: 'fog:created', fogItem: cloneFogItem(createdFog) });
            break;
          }
          case 'fog:update': {
            if (!isDm) { replyError('Only the DM can edit fog of war overlays.'); return; }
            var exFog = fogItemsMap.get(msg.fogId);
            if (!exFog) return;
            var fp = msg.patch || {};
            if (fp.name !== undefined) exFog.name = sanitizeText(fp.name, 48, exFog.name);
            if (fp.active !== undefined) exFog.active = Boolean(fp.active);
            if (fp.polygons !== undefined || fp.rects !== undefined) {
              var nextPolys = normalizeFogPolygons(fp.polygons, fp.rects);
              if (!nextPolys.length) { replyError('Fog item must keep at least one closed polygon.'); return; }
              exFog.polygons = nextPolys;
              delete exFog.rects;
            }
            exFog.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            broadcastAll({ type: 'fog:updated', fogItem: cloneFogItem(exFog) });
            break;
          }
          case 'fog:toggle': {
            if (!isDm) { replyError('Only the DM can toggle fog of war.'); return; }
            var tgFog = fogItemsMap.get(msg.fogId);
            if (!tgFog) return;
            tgFog.active = msg.active !== undefined ? Boolean(msg.active) : !tgFog.active;
            tgFog.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            broadcastAll({ type: 'fog:updated', fogItem: cloneFogItem(tgFog) });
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
          case 'obstacle:create': {
            if (!isDm) { replyError('Only the DM can add obstacles.'); return; }
            var rawOb = msg.obstacle || {};
            var obClosed = Boolean(rawOb.closed);
            var obPts = normalizeObstaclePoints(rawOb.points, obClosed);
            if (obPts.length < 2) { replyError('Obstacle requires at least 2 points.'); return; }
            if (obClosed && obPts.length < 3) obClosed = false;
            var ots = new Date().toISOString();
            var createdOb = {
              id: randomId(),
              roomId: roomCode,
              name: sanitizeText(rawOb.name, 48, 'Obstacle ' + (obstaclesMap.size + 1)),
              active: rawOb.active !== false,
              closed: obClosed,
              thickness: normalizeObstacleThickness(rawOb.thickness),
              color: validHex(rawOb.color, '#000000'),
              note: sanitizeText(rawOb.note || '', 200, ''),
              points: obPts,
              updatedAt: ots,
            };
            obstaclesMap.set(createdOb.id, createdOb);
            roomConfig.updatedAt = ots;
            broadcastAll({ type: 'obstacle:created', obstacle: cloneObstacle(createdOb) });
            break;
          }
          case 'obstacle:update': {
            if (!isDm) { replyError('Only the DM can edit obstacles.'); return; }
            var exOb = obstaclesMap.get(msg.obstacleId);
            if (!exOb) return;
            var op = msg.patch || {};
            if (op.name !== undefined) exOb.name = sanitizeText(op.name, 48, exOb.name);
            if (op.active !== undefined) exOb.active = Boolean(op.active);
            if (op.closed !== undefined) exOb.closed = Boolean(op.closed);
            if (op.thickness !== undefined) exOb.thickness = normalizeObstacleThickness(op.thickness);
            if (op.color !== undefined) exOb.color = validHex(op.color, exOb.color);
            if (op.note !== undefined) exOb.note = sanitizeText(op.note, 200, '');
            if (op.points !== undefined) {
              var nextObPts = normalizeObstaclePoints(op.points, exOb.closed);
              if (nextObPts.length < 2) { replyError('Obstacle must keep at least 2 points.'); return; }
              exOb.points = nextObPts;
            }
            if (exOb.closed && exOb.points.length < 3) exOb.closed = false;
            exOb.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            broadcastAll({ type: 'obstacle:updated', obstacle: cloneObstacle(exOb) });
            break;
          }
          case 'obstacle:toggle': {
            if (!isDm) { replyError('Only the DM can toggle obstacles.'); return; }
            var tgOb = obstaclesMap.get(msg.obstacleId);
            if (!tgOb) return;
            tgOb.active = msg.active !== undefined ? Boolean(msg.active) : !tgOb.active;
            tgOb.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            broadcastAll({ type: 'obstacle:updated', obstacle: cloneObstacle(tgOb) });
            break;
          }
          case 'obstacle:delete': {
            if (!isDm) { replyError('Only the DM can delete obstacles.'); return; }
            if (obstaclesMap.delete(msg.obstacleId)) {
              roomConfig.updatedAt = new Date().toISOString();
              broadcastAll({ type: 'obstacle:deleted', obstacleId: msg.obstacleId });
            }
            break;
          }
          case 'light:create': {
            if (!isDm) { replyError('Only the DM can add lights.'); return; }
            var rawLt = msg.light || {};
            var lts = new Date().toISOString();
            var createdLt = {
              id: randomId(),
              roomId: roomCode,
              name: sanitizeText(rawLt.name, 48, 'Light ' + (lightsMap.size + 1)),
              active: rawLt.active !== false,
              x: clampCoord(rawLt.x, 0, roomConfig.gridCols, roomConfig.gridCols / 2, false),
              y: clampCoord(rawLt.y, 0, roomConfig.gridRows, roomConfig.gridRows / 2, false),
              range: normalizeLightRange(rawLt.range),
              color: validHex(rawLt.color, '#ffffff'),
              flicker: normalizeLightFlicker(rawLt.flicker),
              note: sanitizeText(rawLt.note || '', 200, ''),
              updatedAt: lts,
            };
            lightsMap.set(createdLt.id, createdLt);
            roomConfig.updatedAt = lts;
            broadcastAll({ type: 'light:created', light: cloneLight(createdLt) });
            break;
          }
          case 'light:update': {
            if (!isDm) { replyError('Only the DM can edit lights.'); return; }
            var exLt = lightsMap.get(msg.lightId);
            if (!exLt) return;
            var lp = msg.patch || {};
            if (lp.name !== undefined) exLt.name = sanitizeText(lp.name, 48, exLt.name);
            if (lp.active !== undefined) exLt.active = Boolean(lp.active);
            if (lp.x !== undefined) exLt.x = clampCoord(lp.x, 0, roomConfig.gridCols, exLt.x, false);
            if (lp.y !== undefined) exLt.y = clampCoord(lp.y, 0, roomConfig.gridRows, exLt.y, false);
            if (lp.range !== undefined) exLt.range = normalizeLightRange(lp.range);
            if (lp.color !== undefined) exLt.color = validHex(lp.color, exLt.color);
            if (lp.flicker !== undefined) exLt.flicker = normalizeLightFlicker(lp.flicker);
            if (lp.note !== undefined) exLt.note = sanitizeText(lp.note, 200, '');
            exLt.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            broadcastAll({ type: 'light:updated', light: cloneLight(exLt) });
            break;
          }
          case 'light:toggle': {
            if (!isDm) { replyError('Only the DM can toggle lights.'); return; }
            var tgLt = lightsMap.get(msg.lightId);
            if (!tgLt) return;
            tgLt.active = msg.active !== undefined ? Boolean(msg.active) : !tgLt.active;
            tgLt.updatedAt = roomConfig.updatedAt = new Date().toISOString();
            broadcastAll({ type: 'light:updated', light: cloneLight(tgLt) });
            break;
          }
          case 'light:delete': {
            if (!isDm) { replyError('Only the DM can delete lights.'); return; }
            if (lightsMap.delete(msg.lightId)) {
              roomConfig.updatedAt = new Date().toISOString();
              broadcastAll({ type: 'light:deleted', lightId: msg.lightId });
            }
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
                content: (actor.name || 'DM') + ' jumped the table' + (roomConfig.name ? (' to ' + roomConfig.name) : '') + '.',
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
              content: (actor.name || 'DM') + ' loaded a new map initialization file.',
              dicePayload: null,
            });
            broadcastFullState();
            if (loadResult && loadResult.skipped && loadResult.skipped.length) {
              replyError('Skipped ' + loadResult.skipped.length + ' entry(ies) with unloaded local/invalid image paths: ' + loadResult.skipped.slice(0, 3).join(', ') + '. Select images together via "Upload .map" or "Folder".');
            }
            break;
          }
          case 'handout:update': {
            if (!isDm) { replyError('Only the DM can save and publish handouts.'); return; }
            var H = global.VTT_HANDOUTS;
            var rawFn = typeof msg.filename === 'string' ? msg.filename : handoutState.filename;
            var nextFn = H && H.normalizeHandoutFilename
              ? H.normalizeHandoutFilename(rawFn)
              : (String(rawFn || 'handout.handout').trim() || 'handout.handout');
            var maxLen = (H && H.MAX_CONTENT_LENGTH) ? H.MAX_CONTENT_LENGTH : 250000;
            var nextContent = typeof msg.content === 'string' ? msg.content : '';
            if (nextContent.length > maxLen) {
              replyError('Handout exceeds the 250 KB size limit.');
              return;
            }
            if (H && typeof H.sanitizeHandoutHtml === 'function') {
              nextContent = H.sanitizeHandoutHtml(nextContent, { forView: false });
            }
            handoutState = {
              filename: nextFn,
              content: nextContent,
              updatedAt: new Date().toISOString(),
              revision: handoutState.revision + 1,
            };
            broadcastAll({
              type: 'handout:updated',
              handout: cloneHandout('dm'),
            }, function (target) { return target.role === 'dm'; });
            broadcastAll({
              type: 'handout:updated',
              handout: cloneHandout('player'),
            }, function (target) { return target.role !== 'dm'; });
            break;
          }
          case 'lightbox:open': {
            if (!isDm) { replyError('Only the DM can force-open media for all players.'); return; }
            var lbUrl = typeof msg.url === 'string' ? msg.url.trim() : '';
            if (!lbUrl || !isSafeLightboxUrl(lbUrl)) {
              replyError('Unsupported or unsafe media URL.');
              return;
            }
            if (lbUrl.length > 18000000) {
              replyError('Media file is too large to broadcast.');
              return;
            }
            var lbType = msg.mediaType === 'pdf' ? 'pdf' : 'image';
            var lbTitle = sanitizeText(msg.title, 160, lbType === 'pdf' ? 'document.pdf' : 'image');
            var lbId = sanitizeText(msg.id, 64, '') || ('lb_' + randomId());
            lightboxState = {
              id: lbId,
              title: lbTitle,
              mediaType: lbType,
              url: lbUrl,
              controlledByDm: true,
              zoom: clampFloat(msg.zoom, 0.4, 6, 1),
              panX: clampFloat(msg.panX, -5000, 5000, 0),
              panY: clampFloat(msg.panY, -5000, 5000, 0),
              page: Math.max(1, clampInt(msg.page, 1, 9999, 1)),
              totalPages: Math.max(1, clampInt(msg.totalPages, 1, 9999, 1)),
              turnDir: 0,
              updatedAt: Date.now(),
            };
            rememberLightboxMedia(lightboxState);
            broadcastAll({
              type: 'lightbox:opened',
              lightbox: cloneLightbox(),
            });
            if (msg.postToChat) {
              var reportText = (actor.name || 'DM') + ' shared ' + (lbType === 'pdf' ? 'PDF' : 'image') + ': ' + lbTitle;
              var reportMsg = pushMessage({
                roomId: roomCode,
                senderPlayerId: actor.id,
                senderName: actor.name,
                senderRole: actor.role,
                messageType: 'chat',
                visibility: 'public',
                recipientPlayerId: null,
                recipientName: null,
                content: reportText,
                mediaLink: {
                  id: lbId,
                  title: lbTitle,
                  mediaType: lbType,
                  url: /^https?:\/\//i.test(lbUrl) && lbUrl.length <= 2048 ? lbUrl : '',
                },
                dicePayload: null,
              });
              broadcastAll({ type: 'chat:message', message: reportMsg });
            }
            break;
          }
          case 'lightbox:control': {
            if (!isDm || !lightboxState) return;
            if (msg.id && lightboxState.id && msg.id !== lightboxState.id) return;
            if (msg.zoom !== undefined) lightboxState.zoom = clampFloat(msg.zoom, 0.4, 6, lightboxState.zoom);
            if (msg.panX !== undefined) lightboxState.panX = clampFloat(msg.panX, -5000, 5000, lightboxState.panX);
            if (msg.panY !== undefined) lightboxState.panY = clampFloat(msg.panY, -5000, 5000, lightboxState.panY);
            if (msg.page !== undefined) lightboxState.page = Math.max(1, clampInt(msg.page, 1, 9999, lightboxState.page));
            if (msg.totalPages !== undefined) lightboxState.totalPages = Math.max(1, clampInt(msg.totalPages, 1, 9999, lightboxState.totalPages));
            lightboxState.turnDir = clampInt(msg.turnDir, -1, 1, 0);
            lightboxState.updatedAt = Date.now();
            broadcastAll({
              type: 'lightbox:controlled',
              control: {
                id: lightboxState.id,
                zoom: lightboxState.zoom,
                panX: lightboxState.panX,
                panY: lightboxState.panY,
                page: lightboxState.page,
                totalPages: lightboxState.totalPages,
                turnDir: lightboxState.turnDir,
              },
            });
            break;
          }
          case 'lightbox:close': {
            if (!isDm) return;
            var closingId = lightboxState ? lightboxState.id : (msg.id || null);
            lightboxState = null;
            broadcastAll({
              type: 'lightbox:closed',
              id: closingId,
            });
            break;
          }
          case 'lightbox:requestMedia': {
            var reqMediaId = sanitizeText(msg.id, 64, '');
            if (!reqMediaId || !lightboxMediaById.has(reqMediaId)) {
              replyError('That shared media is no longer cached by the DM.');
              return;
            }
            var foundMedia = lightboxMediaById.get(reqMediaId);
            broadcastAll({ type: 'lightbox:mediaData', media: Object.assign({}, foundMedia) }, function (target) {
              return target.id === actor.id;
            });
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
            var wrappedNewRound = false;
            if (nextIdx >= list.length) {
              nextIdx = 0;
              nextRound += 1;
              wrappedNewRound = true;
            }
            applyBoardUpdate({ activeTurnIndex: nextIdx, roundNumber: nextRound });
            broadcastAll({
              type: 'board:updated',
              room: Object.assign({}, roomConfig),
              newRoundStarted: wrappedNewRound,
            });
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
          case 'turn:stop': {
            if (!isDm) { replyError('Only the DM can stop turns.'); return; }
            applyBoardUpdate({ turnLock: false, turnPillVisible: false });
            broadcastAll({ type: 'board:updated', room: Object.assign({}, roomConfig) });
            break;
          }
          case 'turn:setRound': {
            if (!isDm) { replyError('Only the DM can edit the turn number.'); return; }
            var parsedRound = Math.round(Number(msg.roundNumber));
            if (!Number.isFinite(parsedRound) || parsedRound < 1) {
              replyError('Turn number must be a whole number of 1 or greater.');
              return;
            }
            applyBoardUpdate({ roundNumber: Math.min(9999, parsedRound) });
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
              var recEntry = playersMap.get(String(msg.recipientPlayerId));
              if (!isDm) {
                if (recEntry && recEntry.info.role === 'dm') {
                  chatVis = 'dm_only';
                } else {
                  replyError('Players can only whisper to the DM.');
                  return;
                }
              } else {
                if (!recEntry) {
                  replyError('Player not found for private message.');
                  return;
                }
                if (recEntry.info.role === 'dm') {
                  chatVis = 'dm_only';
                } else {
                  chatVis = 'whisper';
                  recId = recEntry.info.id;
                  recName = recEntry.info.name;
                }
              }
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
              focusPlayers: Boolean(isDm && msg.focusPlayers === true),
              createdAt: Date.now(),
            };
            broadcastAll({ type: 'map:ping', ping: pingPayload });
            break;
          }
          case 'measure:update': {
            if (!isDm) return;
            var mKind = msg.kind;
            if (mKind !== 'line' && mKind !== 'circle' && mKind !== 'cone' && mKind !== 'beam') return;
            var mx1 = clampFloat(msg.x1, -50, roomConfig.gridCols + 50, NaN);
            var my1 = clampFloat(msg.y1, -50, roomConfig.gridRows + 50, NaN);
            var mx2 = clampFloat(msg.x2, -50, roomConfig.gridCols + 50, NaN);
            var my2 = clampFloat(msg.y2, -50, roomConfig.gridRows + 50, NaN);
            if (!Number.isFinite(mx1) || !Number.isFinite(my1) || !Number.isFinite(mx2) || !Number.isFinite(my2)) return;
            var mOffset = mKind === 'circle' ? clampFloat(msg.offsetCells, 0, 10, 0) : 0;
            var mConeAngle = mKind === 'cone' ? clampFloat(msg.coneAngle, 1, 359, 60) : 0;
            var mBeamWidth = mKind === 'beam' ? clampFloat(msg.beamWidthCells, 0.05, 50, 1) : 0;
            var measurePayload = {
              kind: mKind,
              x1: mx1,
              y1: my1,
              x2: mx2,
              y2: my2,
              offsetCells: mOffset,
              coneAngle: mConeAngle,
              beamWidthCells: mBeamWidth,
              color: validHex(actor.color, '#f59e0b'),
              senderPlayerId: actor.id,
              senderName: actor.name,
            };
            broadcastAll({ type: 'measure:update', measure: measurePayload });
            break;
          }
          case 'measure:clear': {
            if (!isDm) return;
            broadcastAll({ type: 'measure:clear', senderPlayerId: actor.id });
            break;
          }
          case 'viewport:watch': {
            if (!isDm) return;
            var wPid = String(msg.playerId || '').trim();
            if (!wPid) return;
            var wpEntry = playersMap.get(wPid);
            if (!wpEntry || !wpEntry.info || wpEntry.info.role === 'dm') return;
            if (msg.watching) {
              watchedViewportPlayers.add(wPid);
              sendToPlayerId(wPid, { type: 'viewport:watch', watching: true });
            } else {
              watchedViewportPlayers.delete(wPid);
              sendToPlayerId(wPid, { type: 'viewport:watch', watching: false });
              sendToDms({ type: 'viewport:clear', playerId: wPid });
            }
            break;
          }
          case 'viewport:report': {
            if (isDm) return;
            if (!watchedViewportPlayers.has(actor.id)) return;
            var vx1 = clampFloat(msg.x1, -100000, 100000, NaN);
            var vy1 = clampFloat(msg.y1, -100000, 100000, NaN);
            var vx2 = clampFloat(msg.x2, -100000, 100000, NaN);
            var vy2 = clampFloat(msg.y2, -100000, 100000, NaN);
            if (!Number.isFinite(vx1) || !Number.isFinite(vy1) || !Number.isFinite(vx2) || !Number.isFinite(vy2)) return;
            sendToDms({
              type: 'viewport:state',
              playerId: actor.id,
              x1: vx1,
              y1: vy1,
              x2: vx2,
              y2: vy2,
              zoom: clampFloat(msg.zoom, 0.3, 2.5, 1),
              visible: Boolean(msg.visible),
              isFullscreen: Boolean(msg.isFullscreen),
              seq: clampInt(msg.seq, 0, 2147483647, 0),
              ackCtrlSeq: clampInt(msg.ackCtrlSeq, 0, 2147483647, 0),
            });
            break;
          }
          case 'viewport:control': {
            if (!isDm) return;
            var cPid = String(msg.playerId || '').trim();
            if (!cPid || !watchedViewportPlayers.has(cPid)) return;
            var cSeq = clampInt(msg.ctrlSeq, 0, 2147483647, 0);
            if (msg.action === 'pan') {
              var pdxw = clampFloat(msg.deltaWorldX, -10000, 10000, NaN);
              var pdyw = clampFloat(msg.deltaWorldY, -10000, 10000, NaN);
              if (!Number.isFinite(pdxw) || !Number.isFinite(pdyw)) return;
              sendToPlayerId(cPid, {
                type: 'viewport:control',
                action: 'pan',
                deltaWorldX: pdxw,
                deltaWorldY: pdyw,
                ctrlSeq: cSeq,
              });
            } else if (msg.action === 'zoom') {
              var zf = clampFloat(msg.factor, 0.5, 2.0, NaN);
              var axw = clampFloat(msg.anchorWorldX, -100000, 100000, NaN);
              var ayw = clampFloat(msg.anchorWorldY, -100000, 100000, NaN);
              if (!Number.isFinite(zf) || !Number.isFinite(axw) || !Number.isFinite(ayw)) return;
              sendToPlayerId(cPid, {
                type: 'viewport:control',
                action: 'zoom',
                factor: zf,
                anchorWorldX: axw,
                anchorWorldY: ayw,
                ctrlSeq: cSeq,
              });
            }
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
            var targetId = isDm ? msg.playerId : (msg.playerId || actor.id);
            if (!isDm && targetId !== actor.id) { replyError('You can only change your own color.'); return; }
            var targetEntry = playersMap.get(targetId);
            if (!targetEntry) return;
            targetEntry.info.color = validHex(msg.color, targetEntry.info.color);
            broadcastAll({ type: 'players:updated', players: getPublicPlayers() });
            break;
          }
          case 'init:start': {
            if (!isDm) { replyError('Only the DM can start initiative rolls.'); return; }
            var mode = msg.mode === 'silent' ? 'silent' : 'public';
            var sides = getInitDieSides();
            var byPlayer = Object.create(null);
            var pendingTokenIds = [];
            var rollTargetTokenIds = [];
            tokensMap.forEach(function (tok) {
              if (tok.tokenType === 'enemy') return;
              var pid = getOnlineAssignedPlayerIdsForToken(tok);
              if (!pid) return;
              var pe = playersMap.get(pid);
              if (pe && pe.info && pe.info.role === 'dm') return;
              if (!byPlayer[pid]) byPlayer[pid] = [];
              byPlayer[pid].push({
                tokenId: tok.id,
                name: tok.name,
                imageUrl: tok.imageUrl,
                defaultModifier: getDefaultInitMod(tok),
              });
              pendingTokenIds.push(tok.id);
              rollTargetTokenIds.push(tok.id);
            });
            var sessionId = randomId();
            initSession = {
              id: sessionId,
              mode: mode,
              pendingTokenIds: pendingTokenIds.slice(),
              rollTargetTokenIds: rollTargetTokenIds.slice(),
              postedMods: Object.create(null),
              postedRolls: Object.create(null),
            };
            var promptedPlayerIds = Object.keys(byPlayer);
            promptedPlayerIds.forEach(function (pid) {
              sendToPlayerId(pid, {
                type: 'init:prompt',
                sessionId: sessionId,
                mode: mode,
                dieSides: sides,
                game: roomConfig.game,
                roundLabel: getRoundWord() + ' ' + roomConfig.roundNumber,
                tokens: byPlayer[pid],
              });
            });
            sendToDms({
              type: 'init:sessionStarted',
              sessionId: sessionId,
              mode: mode,
              dieSides: sides,
              pendingTokenIds: pendingTokenIds.slice(),
              promptedPlayerCount: promptedPlayerIds.length,
            });
            if (mode === 'silent' && pendingTokenIds.length === 0) {
              initSession = null;
            }
            break;
          }
          case 'init:submitPublic': {
            var pubTok = tokensMap.get(msg.tokenId);
            if (!pubTok) { replyError('Token not found.'); return; }
            if (!isDm && pubTok.ownerPlayerId !== actor.id) {
              replyError('You can only roll initiative for your own tokens.');
              return;
            }
            var pubMod = clampInt(msg.modifier, -999, 999, getDefaultInitMod(pubTok));
            lastInitModByToken[pubTok.id] = pubMod;
            var pubSides = getInitDieSides();
            var countsObj = {};
            countsObj[pubSides] = 1;
            var pubLabel = getRoundWord() + ' ' + roomConfig.roundNumber + ' Initiative — ' + pubTok.name;
            var pSenderColor = validHex(actor.color, actor.role === 'dm' ? '#f59e0b' : '#3b82f6');
            var pActorSnap = { id: actor.id, name: actor.name, role: actor.role };
            var initRollId = randomId();
            var rollPayload;
            var revealDelayMs = 600;
            if (msg.animMode === '3d' && global.VTT_DICE_3D && typeof global.VTT_DICE_3D.simulateRoll3D === 'function') {
              var iSeedArr = new Uint32Array(1);
              if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
                global.crypto.getRandomValues(iSeedArr);
              } else {
                iSeedArr[0] = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
              }
              var iSpec = {
                seed: iSeedArr[0] || 1,
                counts: countsObj,
                modifier: pubMod,
                label: pubLabel,
                senderColor: pSenderColor,
              };
              var iSim = global.VTT_DICE_3D.simulateRoll3D(iSpec);
              rollPayload = iSim.payload;
              rollPayload.senderColor = pSenderColor;
              revealDelayMs = Math.max(400, Math.min(7200, iSim.settleMs + 160));
              broadcastAll({
                type: 'dice:roll3d',
                rollId: initRollId,
                spec: iSpec,
                visibility: 'public',
                senderPlayerId: pActorSnap.id,
                senderName: pActorSnap.name,
                senderRole: pActorSnap.role,
              });
            } else {
              rollPayload = rollDiceCrypto(countsObj, pubMod, pubLabel);
              rollPayload.senderColor = pSenderColor;
              revealDelayMs = (global.VTT_SOUND && typeof global.VTT_SOUND.estimateDiceRollMs === 'function')
                ? global.VTT_SOUND.estimateDiceRollMs(1)
                : 460;
              broadcastAll({
                type: 'dice:rollSound',
                rollId: initRollId,
                diceCount: 1,
                visibility: 'public',
                senderPlayerId: pActorSnap.id,
                senderName: pActorSnap.name,
                senderRole: pActorSnap.role,
              });
            }
            var naturalRoll = (rollPayload.groups && rollPayload.groups[0] && rollPayload.groups[0].rolls && rollPayload.groups[0].rolls[0]) || 1;
            var iTokenId = pubTok.id;
            if (initSession && initSession.id === msg.sessionId) {
              initSession.postedMods[iTokenId] = pubMod;
              initSession.postedRolls[iTokenId] = naturalRoll;
              initSession.pendingTokenIds = initSession.pendingTokenIds.filter(function (id) { return id !== iTokenId; });
            }
            var remainingIds = initSession ? initSession.pendingTokenIds.slice() : [];
            sendToDms({
              type: 'init:entry',
              tokenId: iTokenId,
              modifier: pubMod,
              roll: naturalRoll,
              dieSides: pubSides,
              pendingTokenIds: remainingIds,
              mode: 'public',
            });
            pendingInitRolls[initRollId] = setTimeout(function () {
              delete pendingInitRolls[initRollId];
              if (!closed) {
                commitDiceResult(pActorSnap, rollPayload, 'public', true);
              }
            }, revealDelayMs);
            break;
          }
          case 'init:submitSilent': {
            var silTok = tokensMap.get(msg.tokenId);
            if (!silTok) { replyError('Token not found.'); return; }
            if (!isDm && silTok.ownerPlayerId !== actor.id) {
              replyError('You can only post initiative for your own tokens.');
              return;
            }
            var silMod = clampInt(msg.modifier, -999, 999, getDefaultInitMod(silTok));
            lastInitModByToken[silTok.id] = silMod;
            if (initSession && initSession.mode === 'silent') {
              initSession.postedMods[silTok.id] = silMod;
              initSession.pendingTokenIds = initSession.pendingTokenIds.filter(function (id) { return id !== silTok.id; });
            }
            var silRemaining = (initSession && initSession.mode === 'silent') ? initSession.pendingTokenIds.slice() : [];
            sendToDms({
              type: 'init:entry',
              tokenId: silTok.id,
              modifier: silMod,
              roll: undefined,
              dieSides: getInitDieSides(),
              pendingTokenIds: silRemaining,
              mode: 'silent',
            });
            if (initSession && initSession.mode === 'silent' && initSession.pendingTokenIds.length === 0) {
              finalizeSilentInitSession();
            }
            break;
          }
          case 'init:rollEnemies': {
            if (!isDm) { replyError('Only the DM can roll enemy initiative.'); return; }
            var mSides = getInitDieSides();
            var mResults = [];
            tokensMap.forEach(function (tok) {
              if (tok.tokenType !== 'enemy') return;
              var mRoll = cryptoRandomInt(1, mSides + 1);
              mResults.push({ tokenId: tok.id, roll: mRoll, dieSides: mSides });
            });
            sendToDms({
              type: 'init:enemyResults',
              dieSides: mSides,
              results: mResults,
            });
            break;
          }
          case 'init:rollOne': {
            if (!isDm) { replyError('Only the DM can roll token initiative.'); return; }
            var oneTok = tokensMap.get(msg.tokenId);
            if (!oneTok) return;
            var oSides = getInitDieSides();
            var oRoll = cryptoRandomInt(1, oSides + 1);
            var oMod = msg.modifier !== undefined && msg.modifier !== '' && Number.isFinite(Number(msg.modifier))
              ? clampInt(msg.modifier, -999, 999, getDefaultInitMod(oneTok))
              : getDefaultInitMod(oneTok);
            lastInitModByToken[oneTok.id] = oMod;
            if (initSession) {
              initSession.postedMods[oneTok.id] = oMod;
              initSession.postedRolls[oneTok.id] = oRoll;
              initSession.pendingTokenIds = initSession.pendingTokenIds.filter(function (id) { return id !== oneTok.id; });
            }
            sendToDms({
              type: 'init:entry',
              tokenId: oneTok.id,
              modifier: oMod,
              roll: oRoll,
              dieSides: oSides,
              pendingTokenIds: initSession ? initSession.pendingTokenIds.slice() : [],
              mode: 'manual',
            });
            if (initSession && initSession.mode === 'silent' && initSession.pendingTokenIds.length === 0) {
              finalizeSilentInitSession();
            }
            break;
          }
          case 'init:saveMods': {
            if (!isDm) return;
            if (msg.mods && typeof msg.mods === 'object') {
              Object.keys(msg.mods).forEach(function (tid) {
                var val = Number(msg.mods[tid]);
                if (tokensMap.has(tid) && Number.isFinite(val)) {
                  lastInitModByToken[tid] = clampInt(val, -999, 999, 0);
                }
              });
            }
            break;
          }
          case 'init:applyOrder': {
            if (!isDm) { replyError('Only the DM can apply initiative order.'); return; }
            var cleanOrder = Array.isArray(msg.order)
              ? msg.order.filter(function (id, idx, arr) {
                  return typeof id === 'string' && tokensMap.has(id) && arr.indexOf(id) === idx;
                })
              : [];
            if (msg.mods && typeof msg.mods === 'object') {
              Object.keys(msg.mods).forEach(function (tid) {
                var mv = Number(msg.mods[tid]);
                if (tokensMap.has(tid) && Number.isFinite(mv)) {
                  lastInitModByToken[tid] = clampInt(mv, -999, 999, 0);
                }
              });
            }
            initSession = null;
            applyBoardUpdate({
              turnOrder: cleanOrder,
              activeTurnIndex: 0,
              turnLock: true,
              turnPillVisible: true,
            });
            broadcastAll({ type: 'init:cancelled' });
            broadcastAll({ type: 'board:updated', room: Object.assign({}, roomConfig) });
            break;
          }
          case 'init:cancel': {
            if (!isDm) { replyError('Only the DM can cancel initiative.'); return; }
            initSession = null;
            applyBoardUpdate({ turnLock: false });
            broadcastAll({ type: 'init:cancelled' });
            broadcastAll({ type: 'board:updated', room: Object.assign({}, roomConfig) });
            break;
          }
          case 'ambience:update': {
            if (!isDm) { replyError('Only the DM can control ambient audio.'); return; }
            ambienceState = sanitizeAmbienceUpdate(msg.ambience);
            broadcastAll({ type: 'ambience:updated', ambience: cloneAmbience() });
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

      function onConnOpen() {
        flushConnQueue(conn);
      }
      conn.once('open', onConnOpen);
      conn.on('iceStateChanged', function (iceState) {
        if ((iceState === 'failed' || iceState === 'disconnected') && global.console && typeof global.console.warn === 'function') {
          global.console.warn('[VTT_P2P] Host incoming connection ICE state:', iceState, 'from peer:', conn.peer);
        }
      });

      function buildJoinedPayload(pInfo, sToken) {
        return {
          type: 'p2p:joined',
          auth: {
            roomId: roomCode,
            playerId: pInfo.id,
            sessionToken: sToken,
            role: pInfo.role,
            playerName: pInfo.name,
            color: pInfo.color,
            dmPasscode: pInfo.role === 'dm' ? dmPasscode : undefined,
          },
          state: buildStateForPlayer(pInfo),
        };
      }

      conn.on('data', function (raw) {
        if (!raw || typeof raw !== 'object') return;
        if (!clientEntry.player) {
          try {
            if (raw.type === 'p2p:reauth') {
              var matched = Array.from(playersMap.values()).find(function (p) {
                return p.sessionToken === raw.sessionToken && String(raw.roomId || '').toUpperCase() === roomCode;
              });
              if (!matched) {
                sendConn(conn, { type: 'p2p:error', message: 'Session expired or invalid.' }, true);
                return;
              }
              matched.info.isOnline = true;
              matched.info.lastSeenAt = new Date().toISOString();
              clientEntry.player = matched.info;
              var reauthAssigned = matched.info.role === 'player' ? autoAssignNamedTokens() : [];
              sendConn(conn, buildJoinedPayload(matched.info, matched.sessionToken), true);
              broadcastAll({ type: 'players:updated', players: getPublicPlayers() });
              reauthAssigned.forEach(function (tok) {
                broadcastAll({ type: 'token:updated', token: Object.assign({}, tok) });
              });
              notifyMediaPeer('joined', conn.peer, matched.info.id);
              return;
            }

            if (raw.type === 'p2p:join') {
              var role = raw.role === 'dm' ? 'dm' : 'player';
              if (role === 'dm') {
                var supplied = typeof raw.dmPasscode === 'string' ? raw.dmPasscode.trim() : '';
                if (!supplied || supplied !== dmPasscode) {
                  sendConn(conn, { type: 'p2p:error', message: 'Invalid DM passcode for this room.' }, true);
                  return;
                }
              }
              var newId = randomId();
              var sToken = generateToken();
              var pName = role === 'dm' ? sanitizeText(raw.playerName, 40, '') : sanitizeText(raw.playerName, 40, 'Adventurer');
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
              var joinAssigned = role === 'player' ? autoAssignNamedTokens() : [];

              var joinMsg = pushMessage({
                roomId: roomCode,
                senderPlayerId: newId,
                senderName: pName,
                senderRole: role,
                messageType: 'system',
                visibility: 'public',
                content: (pName || (role === 'dm' ? 'DM' : 'Adventurer')) + ' joined the table (' + (role === 'dm' ? 'DM' : 'Player') + ').',
                dicePayload: null,
              });
              sendConn(conn, buildJoinedPayload(pInfo, sToken), true);
              broadcastAll({ type: 'players:updated', players: getPublicPlayers() });
              joinAssigned.forEach(function (tok) {
                broadcastAll({ type: 'token:updated', token: Object.assign({}, tok) });
              });
              broadcastAll({ type: 'chat:message', message: joinMsg });
              notifyMediaPeer('joined', conn.peer, pInfo.id);
              return;
            }

            sendConn(conn, { type: 'p2p:error', message: 'Join room first.' }, true);
            return;
          } catch (joinErr) {
            if (global.console && typeof global.console.error === 'function') {
              global.console.error('[VTT_P2P] Host failed to process join:', joinErr);
            }
            sendConn(conn, { type: 'p2p:error', message: (joinErr && joinErr.message) || 'Host failed to initialize player session.' }, true);
            return;
          }
        }

        if (raw.type === 'p2p:join' || raw.type === 'p2p:reauth') {
          var existingEntry = playersMap.get(clientEntry.player.id);
          if (existingEntry) {
            try {
              sendConn(conn, buildJoinedPayload(existingEntry.info, existingEntry.sessionToken), true);
            } catch (resendErr) {}
          }
          return;
        }
        handleAction(clientEntry.player, raw, function (errText) {
          sendConn(conn, { type: 'error', message: errText }, true);
        });
      });

      function onDrop() {
        clearConnQueue(conn);
        remoteClients.delete(clientEntry);
        var p = clientEntry.player;
        if (!p) return;
        notifyMediaPeer('left', conn.peer, p.id);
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
          if (p.role === 'dm') {
            broadcastAll({ type: 'measure:clear', senderPlayerId: p.id });
          } else if (watchedViewportPlayers.delete(p.id)) {
            sendToDms({ type: 'viewport:clear', playerId: p.id });
          }
        }
      }
      conn.on('close', onDrop);
      conn.on('error', onDrop);
    });

    var hostReconnectDelay = 1500;
    var hostReconnectTimer = null;

    function scheduleHostReconnect(immediate) {
      if (closed || !peer || peer.destroyed) return;
      if (hostReconnectTimer) {
        if (!immediate) return;
        clearTimeout(hostReconnectTimer);
        hostReconnectTimer = null;
      }
      var waitMs = immediate ? 200 : hostReconnectDelay;
      hostReconnectTimer = setTimeout(function () {
        hostReconnectTimer = null;
        if (closed || !peer || peer.destroyed) return;
        if (peer.disconnected) {
          try {
            peer.reconnect();
          } catch (e) {}
          hostReconnectDelay = Math.min(10000, Math.round(hostReconnectDelay * 1.5));
          // Keep checking until signaling actually reopens
          scheduleHostReconnect(false);
        } else if (!signalingConnected) {
          hostReconnectDelay = Math.min(10000, Math.round(hostReconnectDelay * 1.5));
          scheduleHostReconnect(false);
        }
      }, waitMs);
    }

    function onHostNetworkOnline() {
      if (!closed && peer && !peer.destroyed && (peer.disconnected || !signalingConnected)) {
        hostReconnectDelay = 1500;
        scheduleHostReconnect(true);
      }
    }

    function onHostVisibilityChange() {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        onHostNetworkOnline();
      }
    }

    if (typeof global.addEventListener === 'function') {
      global.addEventListener('online', onHostNetworkOnline);
    }
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', onHostVisibilityChange);
    }

    peer.on('error', function (err) {
      if (closed) return;
      var errType = String((err && err.type) || '').toLowerCase();
      if (global.console && typeof global.console.error === 'function') {
        global.console.error('[VTT_P2P] Host peer error (' + (errType || 'unknown') + '):', (err && err.message) || err);
      }
      if (isRetryablePeerError(err) || errType === 'unavailable-id') {
        signalingConnected = false;
        connListeners.forEach(function (fn) { fn(false); });
        scheduleHostReconnect(false);
      }
    });

    peer.on('disconnected', function () {
      if (closed) return;
      if (global.console && typeof global.console.warn === 'function') {
        global.console.warn('[VTT_P2P] Host disconnected from signaling server (' + signaling.host + '). Scheduling reconnect...');
      }
      signalingConnected = false;
      connListeners.forEach(function (fn) { fn(false); });
      scheduleHostReconnect(false);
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
      getRemotePlayerPeers: function () {
        var list = [];
        remoteClients.forEach(function (c) {
          if (c && c.conn && c.conn.peer && c.player) {
            list.push({ peerId: c.conn.peer, playerId: c.player.id, role: c.player.role });
          }
        });
        return list;
      },
      callMediaPeer: function (peerId, stream, callOpts) {
        if (closed || !peer || peer.destroyed || !peerId || !stream) return null;
        try {
          return peer.call(peerId, stream, callOpts || {});
        } catch (e) {
          return null;
        }
      },
      onMediaPeerChange: function (handler) {
        mediaPeerListeners.add(handler);
        return function () { mediaPeerListeners.delete(handler); };
      },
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
        Object.keys(pendingInitRolls).forEach(function (rid) {
          clearTimeout(pendingInitRolls[rid]);
          delete pendingInitRolls[rid];
        });
        if (hostReconnectTimer) { clearTimeout(hostReconnectTimer); hostReconnectTimer = null; }
        if (typeof global.removeEventListener === 'function') {
          global.removeEventListener('online', onHostNetworkOnline);
        }
        if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
          document.removeEventListener('visibilitychange', onHostVisibilityChange);
        }
        remoteClients.forEach(function (c) {
          clearConnQueue(c.conn);
          try { c.conn.close(); } catch (e) {}
        });
        remoteClients.clear();
        mediaPeerListeners.clear();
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

    var OPEN_TIMEOUT_BASE_MS = 15000;
    var HANDSHAKE_TIMEOUT_MS = 20000;
    var MAX_CONNECT_ATTEMPTS = 2;
    var customServerActive = Boolean(
      (params.signalingServer !== undefined ? String(params.signalingServer || '').trim() : getStoredPeerServerRaw().trim()) &&
      signaling.host !== DEFAULT_SIGNALING.host
    );

    function attemptConnectOnce(attemptNum) {
      return new Promise(function (resolve, reject) {
        var settled = false;
        var timer = null;
        var conn = null;
        var dcRef = null;
        var pcRef = null;
        var attemptedReauth = false;
        var opened = false;
        var lastPeerErrText = '';
        var lastIceErrText = '';
        var iceCandidateTypes = Object.create(null);
        var iceErrCount = 0;

        function buildOpenTimeoutMessage() {
          var sigState = (pcRef && pcRef.signalingState) || 'unknown';
          var iceState = (pcRef && pcRef.iceConnectionState) || 'unknown';
          var gatherState = (pcRef && pcRef.iceGatheringState) || 'unknown';
          var candList = Object.keys(iceCandidateTypes).join(',') || 'none';
          var diag = {
            roomCode: roomCode,
            hostPeerId: hostPeerId,
            signalingServer: signaling.host + ':' + signaling.port,
            customServerActive: customServerActive,
            peerOpen: Boolean(peer && peer.open),
            peerDisconnected: Boolean(peer && peer.disconnected),
            signalingState: sigState,
            iceConnectionState: iceState,
            iceGatheringState: gatherState,
            connectionState: (pcRef && pcRef.connectionState) || 'unknown',
            candidates: candList,
            iceErrorCount: iceErrCount,
            lastIceError: lastIceErrText,
            lastPeerError: lastPeerErrText,
          };
          if (global.console && typeof global.console.warn === 'function') {
            global.console.warn('[VTT_P2P] Join attempt ' + attemptNum + ' timed out:', diag);
          }
          var serverHint = customServerActive
            ? ' (using custom signaling server ' + signaling.host + ')'
            : '';
          if (sigState === 'have-local-offer') {
            return 'No answer from room ' + roomCode + serverHint + '. Verify the code and ensure the DM host tab is open and online.';
          }
          if (iceState === 'checking' || iceState === 'new' || iceState === 'disconnected') {
            return 'Could not establish a peer-to-peer connection to room ' + roomCode +
              ' (ICE: ' + iceState + ', gathering: ' + gatherState + ', candidates: ' + candList + ')' +
              serverHint + '. Check firewall, VPN, or browser WebRTC privacy settings.';
          }
          return 'Could not reach room ' + roomCode +
            ' (state: ' + sigState + '/' + iceState + ')' +
            serverHint + '. Verify the code and ensure the DM host tab is open.';
        }

        function resetTimer(ms, msgOrFn) {
          if (timer) clearTimeout(timer);
          timer = setTimeout(function () {
            var message = typeof msgOrFn === 'function' ? msgOrFn() : msgOrFn;
            failAttempt(message, true);
          }, ms);
        }

        function onChunkActivity() {
          if (!settled && opened) {
            resetTimer(
              HANDSHAKE_TIMEOUT_MS,
              'Timed out receiving room ' + roomCode + ' state from the DM host.'
            );
          }
        }

        function onPcIceCandidate(ev) {
          if (!ev || !ev.candidate || !ev.candidate.candidate) return;
          var m = / typ ([a-z0-9]+)/i.exec(ev.candidate.candidate);
          if (m && m[1]) iceCandidateTypes[m[1].toLowerCase()] = true;
        }

        function onPcIceCandidateError(ev) {
          iceErrCount++;
          if (ev) {
            lastIceErrText = String(ev.errorCode || '') + ' ' + String(ev.errorText || ev.url || '');
          }
        }

        function onPcStateDiag() {
          // Listeners retained only so state snapshots are logged accurately on timeout/failure
        }

        function cleanupListeners() {
          if (timer) { clearTimeout(timer); timer = null; }
          if (typeof peer.off === 'function') {
            peer.off('error', onPeerError);
            peer.off('disconnected', onPeerDisconnected);
          } else if (typeof peer.removeListener === 'function') {
            peer.removeListener('error', onPeerError);
            peer.removeListener('disconnected', onPeerDisconnected);
          }
          if (dcRef && typeof dcRef.removeEventListener === 'function') {
            dcRef.removeEventListener('message', onChunkActivity);
            dcRef = null;
          }
          if (pcRef && typeof pcRef.removeEventListener === 'function') {
            pcRef.removeEventListener('icecandidate', onPcIceCandidate);
            pcRef.removeEventListener('icecandidateerror', onPcIceCandidateError);
            pcRef.removeEventListener('iceconnectionstatechange', onPcStateDiag);
            pcRef.removeEventListener('icegatheringstatechange', onPcStateDiag);
            pcRef.removeEventListener('signalingstatechange', onPcStateDiag);
            pcRef = null;
          }
          if (conn) {
            if (typeof conn.off === 'function') {
              conn.off('open', onOpen);
              conn.off('data', onInitial);
              conn.off('error', onConnError);
              conn.off('close', onConnClose);
              conn.off('iceStateChanged', onIceStateChanged);
            } else if (typeof conn.removeListener === 'function') {
              conn.removeListener('open', onOpen);
              conn.removeListener('data', onInitial);
              conn.removeListener('error', onConnError);
              conn.removeListener('close', onConnClose);
              conn.removeListener('iceStateChanged', onIceStateChanged);
            }
          }
        }

        function failAttempt(message, retryable) {
          if (settled) return;
          settled = true;
          cleanupListeners();
          try { if (conn) conn.close(); } catch (e) {}
          var err = new Error(message);
          err.retryable = Boolean(retryable);
          reject(err);
        }

        function onPeerDisconnected() {
          if (opened) return;
          failAttempt(
            'Lost connection to PeerJS signaling server (' + signaling.host + ') while joining room ' + roomCode + '.',
            attemptNum < MAX_CONNECT_ATTEMPTS
          );
        }

        function onPeerError(err) {
          lastPeerErrText = String((err && err.type) || 'unknown') + ': ' + String((err && err.message) || '');
          if (global.console && typeof global.console.warn === 'function') {
            global.console.warn('[VTT_P2P] Client peer error during join:', lastPeerErrText);
          }
          if (err && err.type === 'peer-unavailable') {
            var serverHint = customServerActive
              ? ' (using custom signaling server ' + signaling.host + ')'
              : '';
            failAttempt(
              'Room ' + roomCode + ' was not found or the DM host is offline' + serverHint + '.',
              attemptNum < MAX_CONNECT_ATTEMPTS
            );
          } else {
            var retryableErr = isRetryablePeerError(err);
            failAttempt(
              (err && err.message) || 'Unable to connect to room via PeerJS.',
              retryableErr && attemptNum < MAX_CONNECT_ATTEMPTS
            );
          }
        }

        function sendFreshJoin() {
          attemptedReauth = false;
          conn.send({
            type: 'p2p:join',
            playerName: params.playerName,
            role: params.role,
            dmPasscode: params.dmPasscode,
            color: params.color,
          });
        }

        function onOpen() {
          if (settled) return;
          opened = true;
          if (conn.dataChannel && typeof conn.dataChannel.addEventListener === 'function') {
            dcRef = conn.dataChannel;
            dcRef.addEventListener('message', onChunkActivity);
          }
          resetTimer(
            HANDSHAKE_TIMEOUT_MS,
            'Connected to room ' + roomCode + ', but the DM host did not finish sending the room state.'
          );
          if (params.sessionToken && params.role !== 'dm') {
            attemptedReauth = true;
            conn.send({
              type: 'p2p:reauth',
              roomId: roomCode,
              sessionToken: params.sessionToken,
            });
          } else {
            sendFreshJoin();
          }
        }

        function onInitial(raw) {
          if (!raw || typeof raw !== 'object') return;
          if (raw.type === 'p2p:joined') {
            if (settled) return;
            settled = true;
            cleanupListeners();
            if (raw.auth && raw.auth.role === 'player') {
              savePlayerSession(raw.auth, raw.auth.color || params.color);
            }
            resolve({ conn: conn, auth: raw.auth, initialState: raw.state });
          } else if (raw.type === 'p2p:error') {
            if (attemptedReauth && params.fallbackToJoin) {
              clearPlayerSession();
              resetTimer(
                HANDSHAKE_TIMEOUT_MS,
                'Connected to room ' + roomCode + ', but the DM host did not respond to your join request.'
              );
              sendFreshJoin();
              return;
            }
            if (attemptedReauth && raw.message === 'Session expired or invalid.') {
              clearPlayerSession();
            }
            failAttempt(raw.message, false);
          }
        }

        function onConnError(connErr) {
          var detail = (connErr && connErr.message) ? ' (' + connErr.message + ')' : '';
          failAttempt('Connection error reaching room ' + roomCode + detail + '.', attemptNum < MAX_CONNECT_ATTEMPTS);
        }

        function onConnClose() {
          failAttempt('Connection to room ' + roomCode + ' closed.', attemptNum < MAX_CONNECT_ATTEMPTS);
        }

        function onIceStateChanged(iceState) {
          if (iceState === 'failed') {
            failAttempt(
              'Could not establish a peer-to-peer connection to room ' + roomCode +
              ' (ICE failed, candidates: ' + (Object.keys(iceCandidateTypes).join(',') || 'none') +
              '). Check firewall, VPN, or browser privacy restrictions.',
              attemptNum < MAX_CONNECT_ATTEMPTS
            );
          }
        }

        peer.on('error', onPeerError);
        peer.on('disconnected', onPeerDisconnected);
        var openTimeoutMs = attemptNum > 1 ? OPEN_TIMEOUT_BASE_MS + 3000 : OPEN_TIMEOUT_BASE_MS;
        resetTimer(openTimeoutMs, buildOpenTimeoutMessage);

        try {
          conn = peer.connect(hostPeerId, { reliable: true });
        } catch (connErr) {
          failAttempt((connErr && connErr.message) || 'Could not reach room ' + roomCode + '.', attemptNum < MAX_CONNECT_ATTEMPTS);
          return;
        }
        if (!conn) {
          failAttempt('Could not initiate connection to room ' + roomCode + '.', attemptNum < MAX_CONNECT_ATTEMPTS);
          return;
        }
        if (conn.peerConnection && typeof conn.peerConnection.addEventListener === 'function') {
          pcRef = conn.peerConnection;
          pcRef.addEventListener('icecandidate', onPcIceCandidate);
          pcRef.addEventListener('icecandidateerror', onPcIceCandidateError);
          pcRef.addEventListener('iceconnectionstatechange', onPcStateDiag);
          pcRef.addEventListener('icegatheringstatechange', onPcStateDiag);
          pcRef.addEventListener('signalingstatechange', onPcStateDiag);
        }
        conn.on('open', onOpen);
        conn.on('data', onInitial);
        conn.on('error', onConnError);
        conn.on('close', onConnClose);
        conn.on('iceStateChanged', onIceStateChanged);
      });
    }

    var joined = null;
    var lastJoinErr = null;
    for (var cAttempt = 1; cAttempt <= MAX_CONNECT_ATTEMPTS; cAttempt++) {
      if (cAttempt > 1 && typeof params.onStatus === 'function') {
        params.onStatus('Retrying connection to room ' + roomCode + ' (' + cAttempt + '/' + MAX_CONNECT_ATTEMPTS + ')...');
      }
      try {
        if (!peer.open || peer.disconnected) {
          await waitForPeerOpen(peer, 8000);
        }
        joined = await attemptConnectOnce(cAttempt);
        break;
      } catch (joinErr) {
        lastJoinErr = joinErr;
        if (!joinErr || !joinErr.retryable || cAttempt >= MAX_CONNECT_ATTEMPTS) {
          break;
        }
        await delayMs(600);
      }
    }
    if (!joined) {
      try { peer.destroy(); } catch (e) {}
      throw lastJoinErr || new Error('Could not reach room ' + roomCode + '. Verify the code and ensure the DM host tab is open.');
    }

    var currentConn = joined.conn;
    var connected = Boolean(currentConn && currentConn.open);
    var closed = false;
    var reconnectTimer = null;
    var waitingPeerOpen = false;
    var retryDelay = 1200;
    var listeners = new Set();
    var connListeners = new Set();

    function setConnected(next) {
      connected = next;
      connListeners.forEach(function (fn) { fn(next); });
    }

    function openReconnectConn() {
      if (closed || peer.destroyed || peer.disconnected) return;
      try {
        var nextConn = peer.connect(hostPeerId, { reliable: true });
        if (!nextConn) return;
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
    }

    function onReconnectPeerOpen() {
      waitingPeerOpen = false;
      openReconnectConn();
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
        if (closed || c !== currentConn) return;
        setConnected(false);
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(function () {
          reconnectTimer = null;
          if (closed || peer.destroyed) return;
          if (peer.disconnected) {
            if (!waitingPeerOpen) {
              waitingPeerOpen = true;
              peer.once('open', onReconnectPeerOpen);
            }
            try { peer.reconnect(); } catch (e) {}
            retryDelay = Math.min(6000, retryDelay * 1.5);
          } else {
            openReconnectConn();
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
      onIncomingMediaCall: function (handler) {
        if (!peer || typeof handler !== 'function') return function () {};
        peer.on('call', handler);
        return function () {
          try { if (typeof peer.off === 'function') peer.off('call', handler); } catch (e) {}
        };
      },
      close: function () {
        closed = true;
        if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
        if (waitingPeerOpen && typeof peer.off === 'function') {
          peer.off('open', onReconnectPeerOpen);
          waitingPeerOpen = false;
        }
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
    getSavedPlayerSession: getSavedPlayerSession,
    savePlayerSession: savePlayerSession,
    clearPlayerSession: clearPlayerSession,
    compareDefaultOrder: compareDefaultOrder,
    compareInitiativeRows: compareInitiativeRows,
    sortTokensByTurnOrder: sortTokensByTurnOrder,
  };
})(window);
