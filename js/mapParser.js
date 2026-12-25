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
    };
    var hasBgUrl = false;
    var hasBgColor = false;

    var pendingTokens = [];
    var pendingItems = [];
    var lines = String(rawText || '').split(/\r?\n/);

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
          if (val) config.roomName = val.slice(0, 60);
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
          config.battlemapUrl = val;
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
      }
    }
    if (!hasBgUrl && hasBgColor) {
      config.battlemapUrl = '';
    }

    for (var j = 0; j < pendingTokens.length; j++) {
      var parts = pendingTokens[j].raw.split('|').map(function (p) { return p.trim(); });
      var name = (parts[0] || 'Token').slice(0, 48);
      var imageUrl = parts[1] || '';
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
      var rawNumber = parts[5] !== undefined ? parts[5].trim() : '';
      var parsedNumber = rawNumber !== '' ? Number(rawNumber) : NaN;
      var number = Number.isFinite(parsedNumber) ? clamp(parsedNumber, -999999, 999999, null) : null;
      var notes = (parts[6] || '').slice(0, 200);

      config.tokens.push({
        name: name,
        tokenType: pendingTokens[j].tokenType,
        imageUrl: imageUrl,
        sizeCells: sizeCells,
        gridX: pos.gridX,
        gridY: pos.gridY,
        ringColor: ringColor,
        number: number,
        notes: notes,
      });
    }

    for (var k = 0; k < pendingItems.length; k++) {
      var iparts = pendingItems[k].raw.split('|').map(function (p) { return p.trim(); });
      var iname = (iparts[0] || 'Item').slice(0, 48);
      var iurl = iparts[1] || '';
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
      var inotes = (iparts[4] || '').slice(0, 200);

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

    return config;
  }

  function serializeMapConfigText(room, tokens, items) {
    var header = [
      '# Ironbound Table - Map Initialization File',
      '# Generated from board configuration. Drop into the maps/ subfolder or load anytime.',
      'ROOM_NAME=' + room.name,
      'GRID_COLS=' + room.gridCols,
      'GRID_ROWS=' + room.gridRows,
      'SQUARE_DPI=' + room.cellSize,
      'GRID_COLOR=' + room.gridColor,
      'GRID_OPACITY=' + room.gridOpacity,
      'BG_COLOR=' + (room.bgColor || '#18181b'),
      'BATTLEMAP_URL=' + (room.bgImageUrl || ''),
      '',
      '# TOKENS: PLAYERTOKEN or MONSTERTOKEN = Name | ImageURL | Size | ChessLocation | RingColor | Number | Notes',
    ];
    var tokenLines = (tokens || []).map(function (t) {
      var tag = t.tokenType === 'monster' ? 'MONSTERTOKEN=' : 'PLAYERTOKEN=';
      var coord = gridToChessCoord(t.gridX, t.gridY);
      var safeName = String(t.name || 'Token').replace(/\|/g, '-');
      var safeNotes = String(t.notes || '').replace(/\|/g, '-');
      var numStr = t.number !== null && t.number !== undefined && Number.isFinite(Number(t.number))
        ? String(t.number)
        : '';
      return (
        tag +
        safeName + ' | ' +
        t.imageUrl + ' | ' +
        t.sizeCells + ' | ' +
        coord + ' | ' +
        t.ringColor +
        (numStr || safeNotes ? ' | ' + numStr : '') +
        (safeNotes ? ' | ' + safeNotes : '')
      );
    });
    var itemHeader = (items && items.length)
      ? ['', '# ITEMS: FLOORITEM (behind tokens) or SKYITEM (over tokens) = Name | ImageURL | Size(WxH) | ChessLocation | Notes']
      : [];
    var itemLines = (items || []).map(function (it) {
      var itag = it.layer === 'sky' ? 'SKYITEM=' : 'FLOORITEM=';
      var icoord = gridToChessCoord(it.gridX, it.gridY);
      var safeIName = String(it.name || 'Item').replace(/\|/g, '-');
      var safeINotes = String(it.notes || '').replace(/\|/g, '-');
      var szStr = it.widthCells === it.heightCells ? String(it.widthCells) : (it.widthCells + 'x' + it.heightCells);
      return (
        itag +
        safeIName + ' | ' +
        it.imageUrl + ' | ' +
        szStr + ' | ' +
        icoord +
        (safeINotes ? ' | ' + safeINotes : '')
      );
    });
    return header.concat(tokenLines, itemHeader, itemLines, ['']).join('\n');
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
      if (text.length > 8 * 1024 * 1024) throw new Error('Remote text file exceeds 8 MB limit.');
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
    var trimmed = String(val || '').trim();
    if (!trimmed) return false;
    if (/^https?:\/\//i.test(trimmed)) return false;
    if (C.isDataImageUrl && C.isDataImageUrl(trimmed)) return false;
    return true;
  }

  function isBundledAssetPath(val) {
    var norm = String(val || '').trim().replace(/\\/g, '/');
    return (
      norm.indexOf('images/') === 0 ||
      norm.indexOf('./images/') === 0 ||
      norm.indexOf('/src/assets/images/') === 0
    );
  }

  async function bundleTxtWithLocalFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) throw new Error('No files selected.');
    var txtFiles = files.filter(function (f) { return /\.txt$/i.test(String(f.name || '')); });
    if (!txtFiles.length) throw new Error('Select a .txt map initialization file (optionally with its image files).');
    var txtFile = txtFiles[0];

    var byRelPath = {};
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
        byRelPath[rel] = f;
        var slashIdx = rel.indexOf('/');
        if (slashIdx > 0) {
          byRelPath[rel.slice(slashIdx + 1)] = f;
        }
      }
    }

    function findMatchingFile(rawRef) {
      var norm = String(rawRef || '').trim().replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase();
      if (!norm) return null;
      if (byRelPath[norm]) return byRelPath[norm];
      var lastSlash = norm.lastIndexOf('/');
      var base = lastSlash >= 0 ? norm.slice(lastSlash + 1) : norm;
      return byBaseName[base] || null;
    }

    var rawText = await txtFile.text();
    var lines = rawText.split(/\r?\n/);
    var cache = {};
    var replacedCount = 0;
    var missingSet = {};
    var missingNames = [];

    async function resolveRef(rawRef, kind) {
      if (!isLocalImageCandidate(rawRef)) return rawRef;
      var matched = findMatchingFile(rawRef);
      if (!matched) {
        if (!isBundledAssetPath(rawRef) && !missingSet[rawRef]) {
          missingSet[rawRef] = true;
          missingNames.push(rawRef);
        }
        return rawRef;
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
    parseMapConfigText: parseMapConfigText,
    serializeMapConfigText: serializeMapConfigText,
    bundleTxtWithLocalFiles: bundleTxtWithLocalFiles,
    listStaticPremadeMaps: listStaticPremadeMaps,
    fetchStaticPremadeMapText: fetchStaticPremadeMapText,
    fetchRemoteMapText: fetchRemoteMapText,
  };
})(window);
