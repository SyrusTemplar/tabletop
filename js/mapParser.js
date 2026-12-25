/* Chessboard coordinate conversion, .txt map parser/serializer, and static/remote loaders */
(function (global) {
  var C = global.VTT_CONSTANTS;

  function colIndexToLetters(idx) {
    var n = Math.max(0, Math.floor(idx));
    var s = '';
    while (n >= 0) {
      s = String.fromCharCode(65 + (n % 26)) + s;
      n = Math.floor(n / 26) - 1;
    }
    return s;
  }

  function lettersToColIndex(letters) {
    var clean = String(letters || '').trim().toUpperCase();
    if (!/^[A-Z]+$/.test(clean)) return 0;
    var result = 0;
    for (var i = 0; i < clean.length; i++) {
      result = result * 26 + (clean.charCodeAt(i) - 64);
    }
    return result - 1;
  }

  function gridToChessCoord(gridX, gridY) {
    return colIndexToLetters(gridX) + String(Math.max(1, Math.floor(gridY) + 1));
  }

  function chessCoordToGrid(coord, maxCols, maxRows) {
    var trimmed = String(coord || '').trim().toUpperCase();
    var match = /^([A-Z]+)(\d+)$/.exec(trimmed);
    if (match) {
      var col = lettersToColIndex(match[1]);
      var row = parseInt(match[2], 10) - 1;
      return {
        gridX: Math.max(0, Math.min(maxCols - 1, col)),
        gridY: Math.max(0, Math.min(maxRows - 1, row)),
      };
    }
    var numMatch = /^(\d+)\s*,\s*(\d+)$/.exec(trimmed);
    if (numMatch) {
      return {
        gridX: Math.max(0, Math.min(maxCols - 1, Math.max(0, parseInt(numMatch[1], 10) - 1))),
        gridY: Math.max(0, Math.min(maxRows - 1, Math.max(0, parseInt(numMatch[2], 10) - 1))),
      };
    }
    return { gridX: 0, gridY: 0 };
  }

  function clamp(n, min, max, fallback) {
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function stripBom(text) {
    var s = String(text || '');
    return s.charCodeAt(0) === 0xFEFF ? s.slice(1) : s;
  }

  function stripOuterQuotes(str) {
    var s = String(str || '').trim();
    if (s.length >= 2) {
      var first = s.charAt(0);
      var last = s.charAt(s.length - 1);
      if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
        return s.slice(1, -1).trim();
      }
    }
    return s;
  }

  function sanitizeSingleLine(str, replacePipe) {
    var s = String(str == null ? '' : str).replace(/[\r\n]+/g, ' ');
    if (replacePipe) s = s.replace(/\|/g, '-');
    return s.trim();
  }

  function normalizeImageRef(raw) {
    var s = stripOuterQuotes(raw);
    if (!s) return '';
    if (/^data:image\//i.test(s)) {
      return s.replace(/\s+/g, '');
    }
    s = s.replace(/[\r\n]+/g, '').trim();
    if (s.indexOf('//') === 0) s = 'https:' + s;
    return s;
  }

  function serializeImageRef(raw) {
    var s = normalizeImageRef(raw);
    if (!s) return '';
    if (C.isDataImageUrl && C.isDataImageUrl(s)) return s;
    return s.replace(/\|/g, '%7C');
  }

  function parseMapConfigText(rawText) {
    var config = {
      roomName: 'Tabletop Encounter',
      gridCols: 30,
      gridRows: 30,
      squareDpi: 70,
      gridColor: '#e2e8f0',
      gridOpacity: 0.28,
      bgColor: '#18181b',
      battlemapUrl: C.MAP_PRESETS[0].url,
      tokens: [],
      items: [],
      fogItems: [],
    };
    var hasBgUrl = false;
    var hasBgColor = false;

    var pendingTokens = [];
    var pendingItems = [];
    var pendingFog = [];
    var lines = stripBom(rawText).split(/\r?\n/);

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (!line || line.charAt(0) === '#' || line.charAt(0) === "'") continue;
      var eqIdx = line.indexOf('=');
      if (eqIdx <= 0) continue;
      var key = line.slice(0, eqIdx).trim().toUpperCase();
      var val = line.slice(eqIdx + 1).trim();

      switch (key) {
        case 'ROOM_NAME':
        case 'NAME':
          if (val) config.roomName = sanitizeSingleLine(val, false).slice(0, 60);
          break;
        case 'GRID_COLS':
        case 'COLS':
        case 'COLUMNS':
          config.gridCols = clamp(Math.round(Number(val)), 4, 52, config.gridCols);
          break;
        case 'GRID_ROWS':
        case 'ROWS':
        case 'LINES':
          config.gridRows = clamp(Math.round(Number(val)), 4, 40, config.gridRows);
          break;
        case 'SQUARE_DPI':
        case 'MAP_DPI':
        case 'CELL_SIZE':
        case 'SQUARE_PX':
          config.squareDpi = clamp(Math.round(Number(val)), 28, 160, config.squareDpi);
          break;
        case 'GRID_COLOR':
          if (/^#[0-9a-fA-F]{6}$/.test(val)) config.gridColor = val;
          break;
        case 'GRID_OPACITY':
          config.gridOpacity = clamp(Number(val), 0, 0.85, config.gridOpacity);
          break;
        case 'BG_COLOR':
        case 'BACKGROUND_COLOR':
        case 'BOARD_COLOR':
          if (/^#[0-9a-fA-F]{6}$/.test(val)) {
            config.bgColor = val;
            hasBgColor = true;
          }
          break;
        case 'BATTLEMAP_URL':
        case 'MAP_URL':
        case 'BG_URL':
          config.battlemapUrl = normalizeImageRef(val);
          hasBgUrl = true;
          break;
        case 'PLAYERTOKEN':
          pendingTokens.push({ raw: val, tokenType: 'player' });
          break;
        case 'MONSTERTOKEN':
          pendingTokens.push({ raw: val, tokenType: 'monster' });
          break;
        case 'TOKEN':
          pendingTokens.push({ raw: val, tokenType: 'player' });
          break;
        case 'FLOORITEM':
          pendingItems.push({ raw: val, layer: 'floor' });
          break;
        case 'SKYITEM':
        case 'SKYITEMS':
          pendingItems.push({ raw: val, layer: 'sky' });
          break;
        case 'FOGITEM':
        case 'FOGITEMS':
          pendingFog.push({ raw: val });
          break;
      }
    }
    if (!hasBgUrl && hasBgColor) {
      config.battlemapUrl = '';
    }

    for (var j = 0; j < pendingTokens.length; j++) {
      var parts = pendingTokens[j].raw.split('|').map(function (p) { return p.trim(); });
      var name = sanitizeSingleLine(parts[0] || 'Token', false).slice(0, 48);
      var imageUrl = normalizeImageRef(parts[1] || '');
      if (!imageUrl) continue;
      var rawSize = (parts[2] || '1').toLowerCase().replace(/x\d+$/, '');
      var sizeCells = clamp(Math.round(Number(rawSize)), 1, 4, 1);
      var loc = parts[3] || 'A1';
      var pos = chessCoordToGrid(
        loc,
        Math.max(1, config.gridCols - sizeCells + 1),
        Math.max(1, config.gridRows - sizeCells + 1)
      );
      var ringColor = parts[4] && /^#[0-9a-fA-F]{6}$/.test(parts[4]) ? parts[4] : '#d97706';
      var conditions = C.normalizeConditions ? C.normalizeConditions(parts[5] || '') : [];
      var notes = sanitizeSingleLine(parts[6] || '', false).slice(0, 200);

      config.tokens.push({
        name: name,
        tokenType: pendingTokens[j].tokenType,
        imageUrl: imageUrl,
        sizeCells: sizeCells,
        gridX: pos.gridX,
        gridY: pos.gridY,
        ringColor: ringColor,
        conditions: conditions,
        notes: notes,
      });
    }

    for (var k = 0; k < pendingItems.length; k++) {
      var iparts = pendingItems[k].raw.split('|').map(function (p) { return p.trim(); });
      var iname = sanitizeSingleLine(iparts[0] || 'Item', false).slice(0, 48);
      var iurl = normalizeImageRef(iparts[1] || '');
      if (!iurl) continue;
      var rawISize = (iparts[2] || '1').toLowerCase();
      var sizeMatch = rawISize.match(/^(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)$/);
      var wCells = sizeMatch ? clamp(Math.round(Number(sizeMatch[1])), 1, 12, 1) : clamp(Math.round(Number(rawISize)), 1, 12, 1);
      var hCells = sizeMatch ? clamp(Math.round(Number(sizeMatch[2])), 1, 12, wCells) : wCells;
      var iloc = iparts[3] || 'A1';
      var ipos = chessCoordToGrid(
        iloc,
        Math.max(1, config.gridCols - wCells + 1),
        Math.max(1, config.gridRows - hCells + 1)
      );
      var inotes = sanitizeSingleLine(iparts[4] || '', false).slice(0, 200);

      config.items.push({
        name: iname,
        layer: pendingItems[k].layer,
        imageUrl: iurl,
        widthCells: wCells,
        heightCells: hCells,
        gridX: ipos.gridX,
        gridY: ipos.gridY,
        notes: inotes,
      });
    }

    for (var f = 0; f < pendingFog.length; f++) {
      var fparts = pendingFog[f].raw.split('|').map(function (p) { return p.trim(); });
      var fname = sanitizeSingleLine(fparts[0] || ('Fog ' + (f + 1)), false).slice(0, 48);
      var fStatusRaw = String(fparts[1] || '1').trim().toLowerCase();
      var fActive = !(fStatusRaw === '0' || fStatusRaw === 'false' || fStatusRaw === 'off' || fStatusRaw === 'revealed');
      var fRects = parseFogRects(fparts.slice(2).join(', '), config.gridCols, config.gridRows);
      if (!fRects.length) continue;
      config.fogItems.push({
        name: fname,
        active: fActive,
        rects: fRects,
      });
    }

    return config;
  }

  function isValidCoordToken(raw) {
    var trimmed = String(raw || '').trim().toUpperCase();
    return /^[A-Z]+\d+$/.test(trimmed) || /^\d+\s*,\s*\d+$/.test(trimmed);
  }

  function parseFogRect(raw, maxCols, maxRows) {
    var s = String(raw || '').trim();
    if (!s) return null;
    var pair = s.split(/[:\-]/);
    var p1Raw = pair[0] ? pair[0].trim() : '';
    var p2Raw = pair.length > 1 ? pair[1].trim() : p1Raw;
    if (!isValidCoordToken(p1Raw) || !isValidCoordToken(p2Raw)) return null;
    var p1 = chessCoordToGrid(p1Raw, maxCols, maxRows);
    var p2 = chessCoordToGrid(p2Raw, maxCols, maxRows);
    return {
      x1: Math.min(p1.gridX, p2.gridX),
      y1: Math.min(p1.gridY, p2.gridY),
      x2: Math.max(p1.gridX, p2.gridX),
      y2: Math.max(p1.gridY, p2.gridY),
    };
  }

  function parseFogRects(raw, maxCols, maxRows) {
    var str = String(raw || '').trim();
    if (!str) return [];
    var hasMultiSep = str.indexOf(':') !== -1 || str.indexOf('-') !== -1 || str.indexOf(';') !== -1 || str.indexOf('+') !== -1;
    var isChessList = /^[A-Z]+\d+(\s*,\s*[A-Z]+\d+)+$/i.test(str);
    var tokens = (hasMultiSep || isChessList) ? str.split(/[,;\+]+/) : [str];
    var out = [];
    for (var i = 0; i < tokens.length; i++) {
      var r = parseFogRect(tokens[i], maxCols, maxRows);
      if (r) out.push(r);
    }
    return out;
  }

  function formatFogRect(r) {
    if (!r) return '';
    var a = gridToChessCoord(r.x1, r.y1);
    var b = gridToChessCoord(r.x2, r.y2);
    return a === b ? a : (a + ':' + b);
  }

  function formatFogRects(rects) {
    if (!Array.isArray(rects)) return '';
    return rects.map(formatFogRect).filter(Boolean).join(', ');
  }

  function serializeMapConfigText(room, tokens, items, fogItems) {
    var safeRoomName = sanitizeSingleLine(room.name || 'Tabletop Encounter', false).slice(0, 60);
    var header = [
      '# Ironbound Table - Map Initialization File',
      '# Generated from board configuration. Load anytime; uploaded PC images are embedded inside this file.',
      'ROOM_NAME=' + safeRoomName,
      'GRID_COLS=' + room.gridCols,
      'GRID_ROWS=' + room.gridRows,
      'SQUARE_DPI=' + room.cellSize,
      'GRID_COLOR=' + (room.gridColor || '#e2e8f0'),
      'GRID_OPACITY=' + room.gridOpacity,
      'BG_COLOR=' + (room.bgColor || '#18181b'),
      'BATTLEMAP_URL=' + serializeImageRef(room.bgImageUrl || ''),
      '',
      '# TOKENS: PLAYERTOKEN or MONSTERTOKEN = Name | ImageURL | Size | ChessLocation | RingColor | Conditions | Notes',
    ];
    var tokenLines = (tokens || []).map(function (t) {
      var tag = t.tokenType === 'monster' ? 'MONSTERTOKEN=' : 'PLAYERTOKEN=';
      var coord = gridToChessCoord(t.gridX, t.gridY);
      var safeName = sanitizeSingleLine(t.name || 'Token', true).slice(0, 48) || 'Token';
      var safeNotes = sanitizeSingleLine(t.notes || '', true).slice(0, 200);
      var safeImg = serializeImageRef(t.imageUrl || '');
      var safeColor = /^#[0-9a-fA-F]{6}$/.test(t.ringColor || '') ? t.ringColor : '#d97706';
      var condList = C.normalizeConditions ? C.normalizeConditions(t.conditions || []) : [];
      var condStr = condList.join(',');
      return (
        tag +
        safeName + ' | ' +
        safeImg + ' | ' +
        t.sizeCells + ' | ' +
        coord + ' | ' +
        safeColor +
        (condStr || safeNotes ? ' | ' + condStr : '') +
        (safeNotes ? ' | ' + safeNotes : '')
      );
    });
    var itemHeader = (items && items.length)
      ? ['', '# ITEMS: FLOORITEM (behind tokens) or SKYITEM (over tokens) = Name | ImageURL | Size(WxH) | ChessLocation | Notes']
      : [];
    var itemLines = (items || []).map(function (it) {
      var itag = it.layer === 'sky' ? 'SKYITEM=' : 'FLOORITEM=';
      var icoord = gridToChessCoord(it.gridX, it.gridY);
      var safeIName = sanitizeSingleLine(it.name || 'Item', true).slice(0, 48) || 'Item';
      var safeINotes = sanitizeSingleLine(it.notes || '', true).slice(0, 200);
      var safeIImg = serializeImageRef(it.imageUrl || '');
      var szStr = it.widthCells === it.heightCells ? String(it.widthCells) : (it.widthCells + 'x' + it.heightCells);
      return (
        itag +
        safeIName + ' | ' +
        safeIImg + ' | ' +
        szStr + ' | ' +
        icoord +
        (safeINotes ? ' | ' + safeINotes : '')
      );
    });
    var fogHeader = (fogItems && fogItems.length)
      ? ['', '# FOG OF WAR: FOGITEM = Name | Status(0=revealed,1=active) | Rectangles(e.g. A1:D4, E2:G5)']
      : [];
    var fogLines = (fogItems || []).map(function (fi) {
      var safeFName = sanitizeSingleLine(fi.name || 'Fog Area', true).slice(0, 48) || 'Fog Area';
      var fStatus = fi.active ? '1' : '0';
      var rectStr = formatFogRects(fi.rects);
      if (!rectStr) return '';
      return 'FOGITEM=' + safeFName + ' | ' + fStatus + ' | ' + rectStr;
    }).filter(Boolean);
    return header.concat(tokenLines, itemHeader, itemLines, fogHeader, fogLines, ['']).join('\n');
  }

  async function listStaticPremadeMaps() {
    var filenames = ['stone_keep.txt'];
    try {
      var manifestRes = await fetch(C.resolveAssetUrl('maps/index.json'), { cache: 'no-store' });
      if (manifestRes.ok) {
        var parsed = await manifestRes.json();
        if (Array.isArray(parsed)) {
          filenames = parsed
            .filter(function (x) { return typeof x === 'string' && x.endsWith('.txt') && x.indexOf('..') === -1; })
            .sort();
        }
      }
    } catch (e) {}

    var summaries = [];
    var texts = {};

    await Promise.all(
      filenames.map(async function (filename) {
        var rawText = null;
        try {
          var res = await fetch(C.resolveAssetUrl('maps/' + filename), { cache: 'no-store' });
          if (res.ok) rawText = await res.text();
        } catch (e) {}
        if (!rawText && filename === 'stone_keep.txt') {
          rawText = C.DEFAULT_STONE_KEEP_TXT;
        }
        if (!rawText) return;
        texts[filename] = rawText;
        var parsed = parseMapConfigText(rawText);
        summaries.push({
          filename: filename,
          roomName: parsed.roomName,
          gridCols: parsed.gridCols,
          gridRows: parsed.gridRows,
          squareDpi: parsed.squareDpi,
          tokenCount: parsed.tokens.length,
          bgColor: parsed.bgColor,
          battlemapUrl: parsed.battlemapUrl,
        });
      })
    );

    summaries.sort(function (a, b) { return a.filename.localeCompare(b.filename); });
    return { summaries: summaries, texts: texts };
  }

  async function fetchStaticPremadeMapText(filename) {
    var clean = String(filename || '').trim();
    if (!clean || clean.indexOf('/') !== -1 || clean.indexOf('\\') !== -1 || clean.indexOf('..') !== -1) {
      return null;
    }
    try {
      var res = await fetch(C.resolveAssetUrl('maps/' + clean), { cache: 'no-store' });
      if (res.ok) return await res.text();
    } catch (e) {}
    if (clean === 'stone_keep.txt') return C.DEFAULT_STONE_KEEP_TXT;
    return null;
  }

  async function fetchRemoteMapText(rawUrl) {
    var trimmed = String(rawUrl || '').trim();
    if (!trimmed) throw new Error('Remote config URL is required.');
    var parsed;
    try {
      parsed = new URL(trimmed);
    } catch (e) {
      throw new Error('Invalid URL format. Use https://...');
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Only http:// and https:// URLs are supported.');
    }
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 9000);
    try {
      var res = await fetch(parsed.toString(), { signal: controller.signal });
      if (!res.ok) throw new Error('Remote server returned HTTP ' + res.status);
      var text = await res.text();
      if (text.length > 20 * 1024 * 1024) throw new Error('Remote text file exceeds 20 MB limit.');
      return text;
    } catch (err) {
      if (err && err.name === 'AbortError') throw new Error('Timed out fetching remote .txt file.');
      if (err instanceof TypeError) {
        throw new Error('Could not fetch remote URL (check CORS headers on the remote server or use https://).');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  function isLocalImageCandidate(val) {
    var trimmed = normalizeImageRef(val);
    if (!trimmed) return false;
    if (/^https?:\/\//i.test(trimmed)) return false;
    if (C.isDataImageUrl && C.isDataImageUrl(trimmed)) return false;
    return true;
  }

  function isBundledAssetPath(val) {
    var norm = stripOuterQuotes(val).replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase();
    var presets = (C && C.MAP_PRESETS) || [];
    for (var i = 0; i < presets.length; i++) {
      var pUrl = String(presets[i].url || '').replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase();
      if (pUrl && norm === pUrl) return true;
    }
    return false;
  }

  function normalizeLocalRefPath(rawRef) {
    var s = stripOuterQuotes(rawRef)
      .replace(/^file:\/\/(?:localhost)?\//i, '')
      .replace(/^file:\/\//i, '')
      .replace(/\\/g, '/')
      .replace(/^\.\//, '');
    return s;
  }

  async function bundleTxtWithLocalFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) throw new Error('No files selected.');
    var txtFiles = files.filter(function (f) { return /\.txt$/i.test(String(f.name || '')); });
    if (!txtFiles.length) throw new Error('Select a .txt map initialization file (optionally with its image files).');
    var txtFile = txtFiles[0];

    var byRelPath = {};
    var relKeys = [];
    var byBaseName = {};
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      if (!f || f === txtFile) continue;
      var type = String(f.type || '').toLowerCase();
      var base = String(f.name || '').toLowerCase();
      var isImg = /^image\/(png|jpe?g|webp|gif|avif)$/.test(type) || /\.(png|jpe?g|webp|gif|avif)$/.test(base);
      if (!isImg) continue;
      byBaseName[base] = f;
      var rel = String(f.webkitRelativePath || f.name || '').replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase();
      if (rel) {
        if (!byRelPath[rel]) { byRelPath[rel] = f; relKeys.push(rel); }
        var slashIdx = rel.indexOf('/');
        if (slashIdx > 0) {
          var sub = rel.slice(slashIdx + 1);
          if (!byRelPath[sub]) { byRelPath[sub] = f; relKeys.push(sub); }
        }
      }
    }

    function findMatchingFile(rawRef) {
      var normRaw = normalizeLocalRefPath(rawRef).toLowerCase();
      if (!normRaw) return null;
      var candidates = [normRaw];
      try {
        var decoded = decodeURIComponent(normRaw);
        if (decoded && decoded !== normRaw) candidates.push(decoded);
      } catch (e) {}

      for (var c = 0; c < candidates.length; c++) {
        var cand = candidates[c];
        if (byRelPath[cand]) return byRelPath[cand];
      }
      // Match trailing relative path segments (e.g. C:/Users/Me/Campaign/tokens/orc.png -> tokens/orc.png).
      for (var c2 = 0; c2 < candidates.length; c2++) {
        var cand2 = candidates[c2];
        var bestKey = '';
        for (var rk = 0; rk < relKeys.length; rk++) {
          var k = relKeys[rk];
          if (k.indexOf('/') === -1) continue;
          if ((cand2.length > k.length && cand2.endsWith('/' + k)) || (k.length > cand2.length && k.endsWith('/' + cand2))) {
            if (k.length > bestKey.length) bestKey = k;
          }
        }
        if (bestKey) return byRelPath[bestKey];
      }
      for (var c3 = 0; c3 < candidates.length; c3++) {
        var cand3 = candidates[c3];
        var lastSlash = cand3.lastIndexOf('/');
        var base = lastSlash >= 0 ? cand3.slice(lastSlash + 1) : cand3;
        if (byBaseName[base]) return byBaseName[base];
      }
      return null;
    }

    var rawText = stripBom(await txtFile.text());
    var lines = rawText.split(/\r?\n/);
    var cache = {};
    var replacedCount = 0;
    var missingSet = {};
    var missingNames = [];

    async function resolveRef(rawRef, kind) {
      var cleaned = normalizeImageRef(rawRef);
      if (!isLocalImageCandidate(cleaned)) return cleaned;
      var matched = findMatchingFile(cleaned);
      if (!matched) {
        if (!isBundledAssetPath(cleaned) && !missingSet[cleaned]) {
          missingSet[cleaned] = true;
          missingNames.push(cleaned);
        }
        return cleaned;
      }
      var cacheKey = kind + '|' + (matched.webkitRelativePath || matched.name) + '|' + matched.size;
      if (!cache[cacheKey]) {
        cache[cacheKey] = await C.compressImageFile(matched, kind);
      }
      replacedCount++;
      return cache[cacheKey];
    }

    var outLines = [];
    for (var li = 0; li < lines.length; li++) {
      var origLine = lines[li];
      var trimmed = origLine.trim();
      if (!trimmed || trimmed.charAt(0) === '#' || trimmed.charAt(0) === "'") {
        outLines.push(origLine);
        continue;
      }
      var eqIdx = origLine.indexOf('=');
      if (eqIdx <= 0) {
        outLines.push(origLine);
        continue;
      }
      var keyRaw = origLine.slice(0, eqIdx);
      var key = keyRaw.trim().toUpperCase();
      var val = origLine.slice(eqIdx + 1).trim();

      if (key === 'BATTLEMAP_URL' || key === 'MAP_URL' || key === 'BG_URL') {
        var resolvedBg = await resolveRef(val, 'bg');
        outLines.push(keyRaw + '=' + resolvedBg);
      } else if (
        key === 'PLAYERTOKEN' ||
        key === 'MONSTERTOKEN' ||
        key === 'TOKEN' ||
        key === 'FLOORITEM' ||
        key === 'SKYITEM' ||
        key === 'SKYITEMS'
      ) {
        var kind = (key === 'PLAYERTOKEN' || key === 'MONSTERTOKEN' || key === 'TOKEN') ? 'token' : 'item';
        var parts = origLine.slice(eqIdx + 1).split('|');
        if (parts.length >= 2) {
          var imgRef = parts[1].trim();
          var resolvedImg = await resolveRef(imgRef, kind);
          if (resolvedImg !== imgRef) {
            parts[1] = ' ' + resolvedImg + (parts.length > 2 ? ' ' : '');
          }
          outLines.push(keyRaw + '=' + parts.join('|'));
        } else {
          outLines.push(origLine);
        }
      } else {
        outLines.push(origLine);
      }
    }

    return {
      txtName: txtFile.name,
      configText: outLines.join('\n'),
      replacedCount: replacedCount,
      missingNames: missingNames,
    };
  }

  global.VTT_MAPS = {
    colIndexToLetters: colIndexToLetters,
    gridToChessCoord: gridToChessCoord,
    chessCoordToGrid: chessCoordToGrid,
    parseFogRect: parseFogRect,
    parseFogRects: parseFogRects,
    formatFogRect: formatFogRect,
    formatFogRects: formatFogRects,
    parseMapConfigText: parseMapConfigText,
    serializeMapConfigText: serializeMapConfigText,
    bundleTxtWithLocalFiles: bundleTxtWithLocalFiles,
    listStaticPremadeMaps: listStaticPremadeMaps,
    fetchStaticPremadeMapText: fetchStaticPremadeMapText,
    fetchRemoteMapText: fetchRemoteMapText,
  };
})(window);
