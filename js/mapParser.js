/* Chessboard coordinate conversion, .map map parser/serializer, and static/remote loaders */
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

  function gridToChessCoord(gridX, gridY, totalRows, heightCells) {
    var gx = Math.round(Number(gridX) || 0);
    var gy = Math.round(Number(gridY) || 0);
    var h = Number(heightCells) > 0 ? Number(heightCells) : 1;
    var rows = Number(totalRows);
    if (isFinite(rows) && rows > 0) {
      var rowNum = Math.round(rows - gy - (h - 1));
      if (gx < 0 || rowNum < 1) {
        return (gx + 1) + ',' + rowNum;
      }
      return colIndexToLetters(gx) + String(rowNum);
    }
    return colIndexToLetters(gx) + String(Math.max(1, gy + 1));
  }

  function formatCoordForFile(gridX, gridY, totalCols, totalRows, heightCells) {
    var gx = Number(gridX) || 0;
    var gy = Number(gridY) || 0;
    var h = Number(heightCells) > 0 ? Number(heightCells) : 1;
    var cols = Math.max(1, Number(totalCols) || 30);
    var rows = Math.max(1, Number(totalRows) || 30);
    var rowNum = rows - gy - (h - 1);
    var isIntX = Math.abs(gx - Math.round(gx)) < 0.001;
    var isIntY = Math.abs(gy - Math.round(gy)) < 0.001;
    if (isIntX && isIntY) {
      var rx = Math.round(gx);
      var rRow = Math.round(rowNum);
      if (rx >= 0 && rx < cols && rRow >= 1 && rRow <= rows) {
        return colIndexToLetters(rx) + String(rRow);
      }
      return (rx + 1) + ',' + rRow;
    }
    var colOut = Math.round((gx + 1) * 100) / 100;
    var rowOut = Math.round(rowNum * 100) / 100;
    return colOut + ',' + rowOut;
  }

  function normalizeRotation(value) {
    var n = Number(value);
    if (!isFinite(n)) return 0;
    n = ((n % 360) + 360) % 360;
    if (Math.abs(n - 360) < 0.001) return 0;
    return Math.round(n * 100) / 100;
  }

  function normalizeOpacity(value) {
    if (value === undefined || value === null || String(value).trim() === '') return 1;
    var n = Number(value);
    if (!isFinite(n)) return 1;
    return Math.max(0, Math.min(1, Math.round(n * 10000) / 10000));
  }

  function normalizeInitiativeMod(value) {
    var n = Math.round(Number(value));
    if (!isFinite(n) || n < 1) return 1;
    return Math.min(99, n);
  }

  function normalizeFogExtend(value) {
    var n = Number(value);
    if (!isFinite(n) || n < 0) return 0;
    if (n > 4) n = 4;
    return Math.round(n * 100) / 100;
  }

  function normalizeGame(value) {
    var v = String(value || '').trim().toUpperCase();
    return v === 'AD&D' ? 'AD&D' : 'D&D';
  }

  function normalizeUnitsPerSquare(value) {
    var n = Number(value);
    if (!isFinite(n) || n <= 0) return 5;
    if (n > 10000) n = 10000;
    return Math.round(n * 10000) / 10000;
  }

  function normalizeUnitType(value) {
    var s = stripOuterQuotes(value == null ? '' : value);
    return sanitizeSingleLine(s, false).slice(0, 16);
  }

  function normalizeGridSnap(value) {
    if (value === undefined || value === null || value === '') return true;
    if (typeof value === 'boolean') return value;
    var s = String(value).trim().toLowerCase();
    if (s === '0' || s === 'false' || s === 'off' || s === 'no' || s === 'free' || s === 'unbound') return false;
    return true;
  }

  function normalizeAnimEnabled(value, hasUrl) {
    if (value === undefined || value === null || value === '') return Boolean(hasUrl);
    if (typeof value === 'boolean') return value;
    var s = String(value).trim().toLowerCase();
    if (s === '0' || s === 'false' || s === 'off' || s === 'no' || s === 'disabled') return false;
    return true;
  }

  function normalizeLayerAnimation(raw) {
    if (!raw || typeof raw !== 'object') {
      return {
        enabled: false,
        imageUrl: '',
        rotation: 0,
        direction: 0,
        speed: 0,
        opacity: 1,
        scale: 1,
      };
    }
    var imageUrl = normalizeImageRef(raw.imageUrl || '');
    var rotation = normalizeRotation(raw.rotation);
    var direction = normalizeRotation(raw.direction);
    var speedNum = Number(raw.speed);
    var speed = isFinite(speedNum) ? Math.max(0, Math.min(2000, Math.round(speedNum * 10000) / 10000)) : 0;
    var opRaw = raw.opacity !== undefined && raw.opacity !== '' ? Number(raw.opacity) : 1;
    var opacity = isFinite(opRaw) ? Math.max(0, Math.min(1, Math.round(opRaw * 10000) / 10000)) : 1;
    var scaleRaw = raw.scale !== undefined && raw.scale !== '' ? Number(raw.scale) : 1;
    var scale = (isFinite(scaleRaw) && scaleRaw > 0) ? Math.max(0.05, Math.min(10, Math.round(scaleRaw * 10000) / 10000)) : 1;
    var enabled = normalizeAnimEnabled(raw.enabled, Boolean(imageUrl));
    return {
      enabled: enabled,
      imageUrl: imageUrl,
      rotation: rotation,
      direction: direction,
      speed: speed,
      opacity: opacity,
      scale: scale,
    };
  }

  function parseLayerAnimationLine(val) {
    var s = String(val || '').trim();
    if (!s) return null;
    var parts = s.split('|').map(function (p) { return p.trim(); });
    var url = normalizeImageRef(parts[0] || '');
    if (!url) return null;
    return normalizeLayerAnimation({
      imageUrl: url,
      rotation: parts[1] !== undefined && parts[1] !== '' ? parts[1] : 0,
      direction: parts[2] !== undefined && parts[2] !== '' ? parts[2] : 0,
      speed: parts[3] !== undefined && parts[3] !== '' ? parts[3] : 0,
      opacity: parts[4] !== undefined && parts[4] !== '' ? parts[4] : 1,
      enabled: parts[5] !== undefined && parts[5] !== '' ? parts[5] : true,
      scale: parts[6] !== undefined && parts[6] !== '' ? parts[6] : 1,
    });
  }

  function chessCoordToGrid(coord, totalCols, totalRows, opts) {
    var cols = Math.max(1, Math.round(Number(totalCols) || 30));
    var rows = Math.max(1, Math.round(Number(totalRows) || 30));
    var w = opts && Number(opts.widthCells) > 0 ? Number(opts.widthCells) : 1;
    var h = opts && Number(opts.heightCells) > 0 ? Number(opts.heightCells) : 1;
    var allowOffMap = Boolean(opts && opts.allowOffMap);
    var allowFloat = Boolean(opts && opts.allowFloat);
    var trimmed = String(coord || '').trim().toUpperCase();

    function applyBounds(cx, cy) {
      if (!allowFloat) {
        cx = Math.round(cx);
        cy = Math.round(cy);
      } else {
        cx = Math.round(cx * 100) / 100;
        cy = Math.round(cy * 100) / 100;
      }
      if (!allowOffMap) {
        cx = Math.max(0, Math.min(Math.max(0, cols - w), cx));
        cy = Math.max(0, Math.min(Math.max(0, rows - h), cy));
      } else {
        cx = Math.max(-50, Math.min(cols + 50, cx));
        cy = Math.max(-50, Math.min(rows + 50, cy));
      }
      return { gridX: cx, gridY: cy };
    }

    var match = /^([A-Z]+)(-?\d+(?:\.\d+)?)$/.exec(trimmed);
    if (match) {
      var col = lettersToColIndex(match[1]);
      var rowNum = parseFloat(match[2]);
      return applyBounds(col, rows - rowNum - (h - 1));
    }
    var numMatch = /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/.exec(trimmed);
    if (numMatch) {
      var colNum = parseFloat(numMatch[1]);
      var rowNum2 = parseFloat(numMatch[2]);
      return applyBounds(colNum - 1, rows - rowNum2 - (h - 1));
    }
    return { gridX: 0, gridY: Math.max(0, rows - h) };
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

  function looksLikeImageRef(raw) {
    var s = stripOuterQuotes(raw);
    if (!s) return false;
    if (/^(?:https?:\/\/|data:image\/|\/\/)/i.test(s)) return true;
    if (/\.(?:png|jpe?g|webp|gif|avif|svg)(?:[?#].*)?$/i.test(s)) return true;
    if (/[\/\\]/.test(s)) return true;
    return false;
  }

  function hasPlayerOwnerSlot(parts, isPlayerToken) {
    if (!isPlayerToken || !Array.isArray(parts) || parts.length < 3) return false;
    var p1 = String(parts[1] || '').trim();
    var p2 = String(parts[2] || '').trim();
    if (p1 === '') return true;
    return !looksLikeImageRef(p1) && looksLikeImageRef(p2);
  }

  function parseMapConfigText(rawText) {
    var config = {
      roomName: 'Tabletop Encounter',
      gridCols: 30,
      gridRows: 30,
      squareDpi: 70,
      unitsPerSquare: 5,
      unitType: '',
      gridSnap: true,
      gridColor: C.getDefaultGridColor ? C.getDefaultGridColor() : '#ffffff',
      gridOpacity: 0.28,
      fogExtend: 0,
      game: 'D&D',
      bgColor: C.getDefaultBgColor ? C.getDefaultBgColor() : '#000000',
      battlemapUrl: C.MAP_PRESETS[0].url,
      tokens: [],
      items: [],
      fogItems: [],
      ambience: [],
      overlayAnimation: null,
      underlayAnimation: null,
      hasBgColor: false,
      hasGridColor: false,
    };
    var hasBgUrl = false;
    var hasBgColor = false;

    var pendingTokens = [];
    var pendingItems = [];
    var pendingFog = [];
    var pendingAmbience = [];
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
          config.roomName = val ? sanitizeSingleLine(val, false).slice(0, 60) : '';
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
        case 'UNITS_PER_SQUARE':
        case 'UNIT_PER_SQUARE':
        case 'UNITSPERSQUARE':
        case 'UNITS_PER_SQ':
        case 'UNIT_PER_SQ':
        case 'SQ_UNITS':
        case 'SQUARE_UNITS':
        case 'UNITS':
          if (val !== '') {
            config.unitsPerSquare = normalizeUnitsPerSquare(val);
          }
          break;
        case 'UNIT_TYPE':
        case 'UNITTYPE':
        case 'UNIT_NAME':
        case 'UNITNAME':
        case 'UNITS_TYPE':
        case 'UNIT':
          config.unitType = normalizeUnitType(val);
          break;
        case 'GRID_SNAP':
        case 'SNAP_TO_GRID':
        case 'TOKEN_GRID_SNAP':
        case 'BIND_GRID':
        case 'BIND_TOKENS_TO_GRID':
          config.gridSnap = normalizeGridSnap(val);
          break;
        case 'GRID_COLOR':
          if (/^#[0-9a-fA-F]{6}$/.test(val)) {
            config.gridColor = val;
            config.hasGridColor = true;
          }
          break;
        case 'GRID_OPACITY':
          config.gridOpacity = clamp(Number(val), 0, 1, config.gridOpacity);
          break;
        case 'FOGEXTEND':
        case 'FOG_EXTEND':
        case 'FOG_EXTEND_CELLS':
          config.fogExtend = normalizeFogExtend(val);
          break;
        case 'GAME':
          config.game = normalizeGame(val);
          break;
        case 'BG_COLOR':
        case 'BACKGROUND_COLOR':
        case 'BOARD_COLOR':
          if (/^#[0-9a-fA-F]{6}$/.test(val)) {
            config.bgColor = val;
            config.hasBgColor = true;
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
        case 'ENEMYTOKEN':
        case 'MONSTERTOKEN':
          pendingTokens.push({ raw: val, tokenType: 'enemy' });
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
        case 'AMBIENCE1':
          pendingAmbience.push({ raw: val, explicitSlot: 0 });
          break;
        case 'AMBIENCE2':
          pendingAmbience.push({ raw: val, explicitSlot: 1 });
          break;
        case 'AMBIENCE3':
          pendingAmbience.push({ raw: val, explicitSlot: 2 });
          break;
        case 'AMBIENCE':
          pendingAmbience.push({ raw: val, explicitSlot: -1 });
          break;
        case 'OVERLAYANIMATION':
        case 'OVERLAY_ANIMATION':
          config.overlayAnimation = parseLayerAnimationLine(val);
          break;
        case 'UNDERLAYANIMATION':
        case 'UNDERLAY_ANIMATION':
          config.underlayAnimation = parseLayerAnimationLine(val);
          break;
      }
    }
    if (!hasBgUrl && hasBgColor) {
      config.battlemapUrl = '';
    }

    for (var j = 0; j < pendingTokens.length; j++) {
      var parts = pendingTokens[j].raw.split('|').map(function (p) { return p.trim(); });
      var isPlayerTok = pendingTokens[j].tokenType === 'player';
      var useOwnerSlot = hasPlayerOwnerSlot(parts, isPlayerTok);
      var off = useOwnerSlot ? 1 : 0;
      var name = sanitizeSingleLine(parts[0] || 'Token', false).slice(0, 48);
      var ownerPlayerName = useOwnerSlot ? sanitizeSingleLine(parts[1] || '', false).slice(0, 40) : '';
      var imageUrl = normalizeImageRef(parts[1 + off] || '');
      if (!imageUrl) continue;
      var rawSize = (parts[2 + off] || '1').toLowerCase().replace(/x\d+$/, '');
      var sizeCells = clamp(Math.round(Number(rawSize)), 1, 4, 1);
      var loc = parts[3 + off] || 'A1';
      var pos = chessCoordToGrid(loc, config.gridCols, config.gridRows, {
        widthCells: sizeCells,
        heightCells: sizeCells,
        allowOffMap: true,
        allowFloat: true,
      });
      var ringColor = parts[4 + off] && /^#[0-9a-fA-F]{6}$/.test(parts[4 + off]) ? parts[4 + off] : '#d97706';
      var conditions = C.normalizeConditions ? C.normalizeConditions(parts[5 + off] || '') : [];
      var initiativeMod = 1;
      var notes = '';
      var remLen = parts.length - off;
      if (remLen >= 8) {
        initiativeMod = normalizeInitiativeMod(parts[6 + off]);
        notes = sanitizeSingleLine(parts[7 + off] || '', false).slice(0, 200);
      } else if (remLen === 7) {
        var tp6 = parts[6 + off] || '';
        if (/^\d+$/.test(tp6)) {
          initiativeMod = normalizeInitiativeMod(tp6);
        } else {
          notes = sanitizeSingleLine(tp6, false).slice(0, 200);
        }
      }

      config.tokens.push({
        name: name,
        ownerPlayerName: ownerPlayerName,
        tokenType: pendingTokens[j].tokenType,
        imageUrl: imageUrl,
        sizeCells: sizeCells,
        gridX: pos.gridX,
        gridY: pos.gridY,
        ringColor: ringColor,
        conditions: conditions,
        initiativeMod: initiativeMod,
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
      var ipos = chessCoordToGrid(iloc, config.gridCols, config.gridRows, {
        widthCells: wCells,
        heightCells: hCells,
        allowOffMap: true,
        allowFloat: true,
      });
      var p4 = iparts[4] !== undefined ? iparts[4].trim() : '';
      var p5 = iparts[5] !== undefined ? iparts[5].trim() : '';
      var p6 = iparts[6] !== undefined ? iparts[6] : '';
      var p4IsNum = p4 !== '' && /^-?\d+(?:\.\d+)?$/.test(p4);
      var p5IsNum = p5 !== '' && /^-?\d+(?:\.\d+)?$/.test(p5);
      var irot = 0;
      var iopac = 1;
      var inotes = '';
      if (iparts.length >= 7) {
        irot = p4IsNum ? normalizeRotation(p4) : 0;
        iopac = p5IsNum ? normalizeOpacity(p5) : 1;
        inotes = sanitizeSingleLine(p6, false).slice(0, 200);
      } else if (p4IsNum) {
        irot = normalizeRotation(p4);
        if (p5IsNum) {
          iopac = normalizeOpacity(p5);
          inotes = '';
        } else {
          iopac = 1;
          inotes = sanitizeSingleLine(iparts[5] !== undefined ? iparts[5] : '', false).slice(0, 200);
        }
      } else if (iparts.length >= 6 && p4 === '' && !p5IsNum) {
        irot = 0;
        iopac = 1;
        inotes = sanitizeSingleLine(iparts[5] !== undefined ? iparts[5] : '', false).slice(0, 200);
      } else if (iparts.length >= 6 && p5IsNum) {
        inotes = sanitizeSingleLine(p4, false).slice(0, 200);
        irot = normalizeRotation(p5);
        iopac = 1;
      } else {
        irot = 0;
        iopac = 1;
        inotes = sanitizeSingleLine(p4, false).slice(0, 200);
      }

      config.items.push({
        name: iname,
        layer: pendingItems[k].layer,
        imageUrl: iurl,
        widthCells: wCells,
        heightCells: hCells,
        gridX: ipos.gridX,
        gridY: ipos.gridY,
        rotation: irot,
        opacity: iopac,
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

    var usedAmbSlots = {};
    for (var a = 0; a < pendingAmbience.length; a++) {
      var ambItem = pendingAmbience[a];
      var aparts = ambItem.raw.split('|').map(function (p) { return p.trim(); });
      if (!aparts.length) continue;
      var slotIdx = ambItem.explicitSlot;
      var offA = 0;
      if (slotIdx < 0) {
        if (aparts.length >= 2 && /^[123]$/.test(aparts[0])) {
          slotIdx = parseInt(aparts[0], 10) - 1;
          offA = 1;
        } else {
          for (var sTry = 0; sTry < 3; sTry++) {
            if (!usedAmbSlots[sTry]) { slotIdx = sTry; break; }
          }
        }
      }
      if (slotIdx < 0 || slotIdx > 2) continue;
      var aUrl = stripOuterQuotes(aparts[offA] || '').replace(/[\r\n]+/g, '').trim();
      if (!aUrl) continue;
      var aVolRaw = aparts[offA + 1];
      var aVol = (aVolRaw !== undefined && aVolRaw !== '')
        ? clamp(Math.round(Number(aVolRaw)), 0, 100, 65)
        : 65;
      var aLoopRaw = String(aparts[offA + 2] !== undefined ? aparts[offA + 2] : '1').trim().toLowerCase();
      var aLoop = !(aLoopRaw === '0' || aLoopRaw === 'false' || aLoopRaw === 'off');
      var aField3 = aparts[offA + 3] !== undefined ? String(aparts[offA + 3]).trim() : '';
      var aField3Lower = aField3.toLowerCase();
      var aAutoPlay = false;
      var aTitle = '';
      var isAutoPlayToken = /^(0|1|true|false|on|off|yes|no|play|wait)$/.test(aField3Lower);
      if (aparts.length > offA + 4 || isAutoPlayToken) {
        aAutoPlay = (aField3Lower === '1' || aField3Lower === 'true' || aField3Lower === 'on' || aField3Lower === 'yes' || aField3Lower === 'play');
        aTitle = sanitizeSingleLine(aparts[offA + 4] || '', false).slice(0, 120);
      } else {
        aAutoPlay = false;
        aTitle = sanitizeSingleLine(aField3, false).slice(0, 120);
      }
      usedAmbSlots[slotIdx] = true;
      config.ambience = config.ambience.filter(function (entry) { return entry.slot !== slotIdx; });
      config.ambience.push({
        slot: slotIdx,
        sourceUrl: aUrl,
        volume: aVol,
        loop: aLoop,
        autoPlay: aAutoPlay,
        title: aTitle,
      });
    }
    config.ambience.sort(function (x, y) { return x.slot - y.slot; });

    return config;
  }

  function isValidCoordToken(raw) {
    var trimmed = String(raw || '').trim().toUpperCase();
    return /^[A-Z]+-?\d+(?:\.\d+)?$/.test(trimmed) || /^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(trimmed);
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

  function formatFogRect(r, totalRows) {
    if (!r) return '';
    var a = gridToChessCoord(r.x1, r.y2, totalRows, 1);
    var b = gridToChessCoord(r.x2, r.y1, totalRows, 1);
    return a === b ? a : (a + ':' + b);
  }

  function formatFogRects(rects, totalRows) {
    if (!Array.isArray(rects)) return '';
    return rects.map(function (r) { return formatFogRect(r, totalRows); }).filter(Boolean).join(', ');
  }

  function serializeMapConfigText(room, tokens, items, fogItems, ambience) {
    var safeRoomName = sanitizeSingleLine(room.name || '', false).slice(0, 60);
    var header = [
      '# Ironbound Table - Map Initialization File',
      '# Generated from board configuration. Load anytime; uploaded PC images are embedded inside this file.',
      'ROOM_NAME=' + safeRoomName,
      'GRID_COLS=' + room.gridCols,
      'GRID_ROWS=' + room.gridRows,
      '# Scale: SQUARE_DPI (px/sq), UNITS_PER_SQUARE (distance per square), UNIT_TYPE (measurement unit string, e.g. ft, m)',
      'SQUARE_DPI=' + room.cellSize,
      'UNITS_PER_SQUARE=' + normalizeUnitsPerSquare(room.unitsPerSquare),
      'UNIT_TYPE=' + normalizeUnitType(room.unitType),
      'GRID_SNAP=' + (normalizeGridSnap(room.gridSnap) ? '1' : '0'),
      'GRID_COLOR=' + (room.gridColor || (C.getDefaultGridColor ? C.getDefaultGridColor() : '#ffffff')),
      'GRID_OPACITY=' + room.gridOpacity,
      'FOGEXTEND=' + normalizeFogExtend(room.fogExtend),
      'GAME=' + normalizeGame(room.game),
      'BG_COLOR=' + (room.bgColor || (C.getDefaultBgColor ? C.getDefaultBgColor() : '#000000')),
      'BATTLEMAP_URL=' + serializeImageRef(room.bgImageUrl || ''),
      '',
      '# Coordinates start at bottom-left corner (A1).',
      '# PLAYERTOKEN = Name | PlayerName(optional) | ImageURL | Size | ChessLocation | RingColor | Conditions | InitiativeMod | Notes',
      '# ENEMYTOKEN = Name | ImageURL | Size | ChessLocation | RingColor | Conditions | InitiativeMod | Notes',
    ];
    var tokenLines = (tokens || []).map(function (t) {
      var isMon = t.tokenType === 'enemy';
      var tag = isMon ? 'ENEMYTOKEN=' : 'PLAYERTOKEN=';
      var coord = formatCoordForFile(t.gridX, t.gridY, room.gridCols, room.gridRows, t.sizeCells || 1);
      var safeName = sanitizeSingleLine(t.name || 'Token', true).slice(0, 48) || 'Token';
      var safeOwnerName = isMon ? '' : sanitizeSingleLine(t.ownerPlayerName || '', true).slice(0, 40);
      var safeNotes = sanitizeSingleLine(t.notes || '', true).slice(0, 200);
      var safeImg = serializeImageRef(t.imageUrl || '');
      var safeColor = /^#[0-9a-fA-F]{6}$/.test(t.ringColor || '') ? t.ringColor : '#d97706';
      var condList = C.normalizeConditions ? C.normalizeConditions(t.conditions || []) : [];
      var condStr = condList.join(',');
      var initMod = normalizeInitiativeMod(t.initiativeMod);
      return (
        tag +
        safeName + ' | ' +
        (isMon ? '' : (safeOwnerName + ' | ')) +
        safeImg + ' | ' +
        t.sizeCells + ' | ' +
        coord + ' | ' +
        safeColor + ' | ' +
        condStr + ' | ' +
        initMod +
        (safeNotes ? ' | ' + safeNotes : '')
      );
    });
    var itemHeader = (items && items.length)
      ? ['', '# ITEMS: FLOORITEM (behind tokens) or SKYITEM (over tokens) = Name | ImageURL | Size(WxH) | ChessLocation | Rotation(0-360) | Opacity(0-1) | Notes']
      : [];
    var itemLines = (items || []).map(function (it) {
      var itag = it.layer === 'sky' ? 'SKYITEM=' : 'FLOORITEM=';
      var icoord = formatCoordForFile(it.gridX, it.gridY, room.gridCols, room.gridRows, it.heightCells || 1);
      var safeIName = sanitizeSingleLine(it.name || 'Item', true).slice(0, 48) || 'Item';
      var safeINotes = sanitizeSingleLine(it.notes || '', true).slice(0, 200);
      var safeIImg = serializeImageRef(it.imageUrl || '');
      var szStr = it.widthCells === it.heightCells ? String(it.widthCells) : (it.widthCells + 'x' + it.heightCells);
      var rot = normalizeRotation(it.rotation || 0);
      var opac = normalizeOpacity(it.opacity);
      return (
        itag +
        safeIName + ' | ' +
        safeIImg + ' | ' +
        szStr + ' | ' +
        icoord + ' | ' +
        rot + ' | ' +
        opac +
        (safeINotes ? ' | ' + safeINotes : '')
      );
    });
    var fogHeader = (fogItems && fogItems.length)
      ? ['', '# FOG OF WAR: FOGITEM = Name | Status(0=revealed,1=active) | Rectangles(e.g. A1:D4, E2:G5)']
      : [];
    var fogLines = (fogItems || []).map(function (fi) {
      var safeFName = sanitizeSingleLine(fi.name || 'Fog Area', true).slice(0, 48) || 'Fog Area';
      var fStatus = fi.active ? '1' : '0';
      var rectStr = formatFogRects(fi.rects, room.gridRows);
      if (!rectStr) return '';
      return 'FOGITEM=' + safeFName + ' | ' + fStatus + ' | ' + rectStr;
    }).filter(Boolean);
    var ambDecks = [];
    if (ambience && Array.isArray(ambience.decks)) {
      ambDecks = ambience.decks;
    } else if (Array.isArray(ambience)) {
      ambDecks = ambience;
    } else if (ambience && typeof ambience === 'object' && ambience.sourceUrl) {
      ambDecks = [ambience];
    }
    var ambLines = [];
    for (var ad = 0; ad < Math.min(3, ambDecks.length); ad++) {
      var dk = ambDecks[ad];
      if (!dk || !dk.sourceUrl) continue;
      var safeSrc = sanitizeSingleLine(dk.sourceUrl, true).slice(0, 1200);
      if (!safeSrc) continue;
      var dkVol = clamp(Math.round(Number(dk.volume != null ? dk.volume : (dk.masterVolume != null ? dk.masterVolume : 65))), 0, 100, 65);
      var dkLoop = dk.loop === false ? '0' : '1';
      var dkAutoPlay = (dk.playing || dk.autoPlay) ? '1' : '0';
      var dkTitle = sanitizeSingleLine(dk.title || '', true).slice(0, 120);
      var slotNum = (Number.isInteger(dk.slot) && dk.slot >= 0 && dk.slot <= 2) ? (dk.slot + 1) : (ad + 1);
      ambLines.push('AMBIENCE' + slotNum + '=' + safeSrc + ' | ' + dkVol + ' | ' + dkLoop + ' | ' + dkAutoPlay + (dkTitle ? ' | ' + dkTitle : ''));
    }
    var ambHeader = ambLines.length
      ? ['', '# AMBIENCE1 / AMBIENCE2 / AMBIENCE3 = SourceURL | Volume(0-100) | Loop(1=on,0=off) | AutoPlay(1=play on load,0=wait) | Title']
      : [];
    var animLines = [];
    function pushAnimLine(tagName, rawAnim) {
      var anim = normalizeLayerAnimation(rawAnim);
      if (!anim.imageUrl) return;
      animLines.push(
        tagName + '=' +
        serializeImageRef(anim.imageUrl) + ' | ' +
        anim.rotation + ' | ' +
        anim.direction + ' | ' +
        anim.speed + ' | ' +
        anim.opacity + ' | ' +
        (anim.enabled ? '1' : '0') + ' | ' +
        anim.scale
      );
    }
    pushAnimLine('UNDERLAYANIMATION', room.underlayAnimation);
    pushAnimLine('OVERLAYANIMATION', room.overlayAnimation);
    var animHeader = animLines.length
      ? ['', '# LAYER ANIMATIONS: UNDERLAYANIMATION (bottom, through transparent map/items) / OVERLAYANIMATION (topmost) = ImageURL | Rotation(0-360 CW) | Direction(0-360 CW) | Speed(px/s) | Opacity(0-1) | Enabled(1/0) | Scale']
      : [];
    return header.concat(tokenLines, itemHeader, itemLines, fogHeader, fogLines, ambHeader, ambLines, animHeader, animLines, ['']).join('\n');
  }

  async function listStaticPremadeMaps() {
    var filenames = ['stone_keep.map'];
    try {
      var manifestRes = await fetch(C.resolveAssetUrl('maps/index.json'), { cache: 'no-store' });
      if (manifestRes.ok) {
        var parsed = await manifestRes.json();
        if (Array.isArray(parsed)) {
          filenames = parsed
            .filter(function (x) { return typeof x === 'string' && (x.endsWith('.map') || x.endsWith('.txt')) && x.indexOf('..') === -1; })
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
        if (!rawText && (filename === 'stone_keep.map' || filename === 'stone_keep.txt')) {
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
          unitsPerSquare: parsed.unitsPerSquare,
          unitType: parsed.unitType,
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
    if (clean === 'stone_keep.map' || clean === 'stone_keep.txt') return C.DEFAULT_STONE_KEEP_TXT;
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
      if (err && err.name === 'AbortError') throw new Error('Timed out fetching remote .map file.');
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
    var mapFiles = files.filter(function (f) { return /\.map$/i.test(String(f.name || '')); });
    var txtFiles = mapFiles.length ? mapFiles : files.filter(function (f) { return /\.txt$/i.test(String(f.name || '')); });
    if (!txtFiles.length) throw new Error('Select a .map map initialization file (optionally with its image files).');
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
        key === 'OVERLAYANIMATION' ||
        key === 'OVERLAY_ANIMATION' ||
        key === 'UNDERLAYANIMATION' ||
        key === 'UNDERLAY_ANIMATION'
      ) {
        var aParts = origLine.slice(eqIdx + 1).split('|');
        if (aParts.length > 0) {
          var aImgRef = aParts[0].trim();
          if (aImgRef) {
            var resolvedAnimImg = await resolveRef(aImgRef, 'item');
            if (resolvedAnimImg !== aImgRef) {
              aParts[0] = ' ' + resolvedAnimImg + (aParts.length > 1 ? ' ' : '');
            }
          }
          outLines.push(keyRaw + '=' + aParts.join('|'));
        } else {
          outLines.push(origLine);
        }
      } else if (
        key === 'PLAYERTOKEN' ||
        key === 'ENEMYTOKEN' ||
        key === 'MONSTERTOKEN' ||
        key === 'TOKEN' ||
        key === 'FLOORITEM' ||
        key === 'SKYITEM' ||
        key === 'SKYITEMS'
      ) {
        var kind = (key === 'PLAYERTOKEN' || key === 'ENEMYTOKEN' || key === 'MONSTERTOKEN' || key === 'TOKEN') ? 'token' : 'item';
        var isPlayerKey = (key === 'PLAYERTOKEN' || key === 'TOKEN');
        var parts = origLine.slice(eqIdx + 1).split('|');
        var imgIdx = hasPlayerOwnerSlot(parts, isPlayerKey) ? 2 : 1;
        if (parts.length > imgIdx) {
          var imgRef = parts[imgIdx].trim();
          var resolvedImg = await resolveRef(imgRef, kind);
          if (resolvedImg !== imgRef) {
            parts[imgIdx] = ' ' + resolvedImg + (parts.length > imgIdx + 1 ? ' ' : '');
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
    formatCoordForFile: formatCoordForFile,
    chessCoordToGrid: chessCoordToGrid,
    normalizeRotation: normalizeRotation,
    normalizeOpacity: normalizeOpacity,
    normalizeInitiativeMod: normalizeInitiativeMod,
    normalizeFogExtend: normalizeFogExtend,
    normalizeGame: normalizeGame,
    normalizeUnitsPerSquare: normalizeUnitsPerSquare,
    normalizeUnitType: normalizeUnitType,
    normalizeGridSnap: normalizeGridSnap,
    normalizeLayerAnimation: normalizeLayerAnimation,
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
