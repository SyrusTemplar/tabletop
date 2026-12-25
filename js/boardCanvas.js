/* Interactive HTML5 Canvas Battle Map with chessboard coordinates, drag-and-drop, zoom/pan, and DM long-press */
(function (global) {
  var C = global.VTT_CONSTANTS;
  var M = global.VTT_MAPS;

  function createBoardCanvas(options) {
    var canvas = options.canvas;
    var container = options.container;
    var bgWarnEl = options.bgWarningEl;
    var zoomEl = options.zoomEl;

    var state = {
      room: options.room,
      tokens: options.tokens || [],
      items: options.items || [],
      players: options.players || [],
      shapes: options.shapes || [],
      localColor: options.localColor || (options.role === 'dm' ? '#f59e0b' : '#3b82f6'),
      activeTokenId: null,
      selectedTokenId: null,
      selectedItemId: null,
      selectedFogId: null,
      fogItems: options.fogItems || [],
      dmFogOpacity: typeof options.dmFogOpacity === 'number' ? options.dmFogOpacity : 0.65,
      playerId: options.playerId,
      role: options.role,
      toolMode: 'move',
      zoom: 1,
      panX: 40,
      panY: 40,
      hoverTokenId: null,
    };

    var imageCache = new Map();
    var drag = null;
    var draftShape = null;
    var draftFog = null;
    var appendFogItemId = null;
    var cancelFogAt = 0;
    var dropPreview = null;
    var pings = [];
    var PING_DURATION = 2600;
    var longPressTimer = null;
    var longPressHold = null;
    var lastLongPressAt = 0;
    var rafId = 0;
    var destroyed = false;
    var activeDragNewToken = null;
    var movingItem = null;
    var cancelMoveAt = 0;

    function resolveTokenColor(token) {
      if (token && token.ownerPlayerId) {
        var owner = state.players.find(function (p) { return p.id === token.ownerPlayerId; });
        if (owner && owner.color) return owner.color;
      }
      var dm = state.players.find(function (p) { return p.role === 'dm'; });
      if (dm && dm.color) return dm.color;
      return (token && token.ringColor) || '#f59e0b';
    }

    function getImage(url, isBg) {
      var resolved = (typeof url === 'string' && url.indexOf('data:image/svg+xml') === 0)
        ? url
        : C.resolveAssetUrl(url);
      if (!resolved) return null;
      var entry = imageCache.get(resolved);
      if (entry) return entry;
      var img = new Image();
      img.referrerPolicy = 'no-referrer';
      entry = { status: 'loading', img: img };
      imageCache.set(resolved, entry);
      if (isBg && bgWarnEl) bgWarnEl.classList.add('hidden');
      img.onload = function () {
        entry.status = 'loaded';
        if (isBg && bgWarnEl) bgWarnEl.classList.add('hidden');
      };
      img.onerror = function () {
        entry.status = 'error';
        if (isBg && bgWarnEl) bgWarnEl.classList.remove('hidden');
      };
      img.src = resolved;
      return entry;
    }

    function updateZoomLabel() {
      if (zoomEl) zoomEl.textContent = Math.round(state.zoom * 100) + '%';
    }

    function fitToViewport() {
      var rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      var bw = state.room.gridCols * state.room.cellSize;
      var bh = state.room.gridRows * state.room.cellSize;
      var pad = 56;
      var availW = Math.max(200, rect.width - pad * 2);
      var availH = Math.max(200, rect.height - pad * 2);
      state.zoom = Math.max(0.35, Math.min(1.6, Math.min(availW / bw, availH / bh)));
      state.panX = (rect.width - bw * state.zoom) / 2;
      state.panY = (rect.height - bh * state.zoom) / 2;
      updateZoomLabel();
    }

    function canMoveToken(tok) {
      if (state.role === 'dm') return true;
      if (tok.ownerPlayerId !== state.playerId) return false;
      if (!state.room.turnLock) return true;
      var active = state.tokens.find(function (t) { return t.id === state.activeTokenId; });
      if (!active) return false;
      return active.id === tok.id || active.ownerPlayerId === state.playerId;
    }

    function clientToWorld(cx, cy) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (cx - rect.left - state.panX) / state.zoom,
        y: (cy - rect.top - state.panY) / state.zoom,
      };
    }

    function isPlayerFogEnforced() {
      return state.role !== 'dm';
    }

    function cellInFogRect(gx, gy, r) {
      return gx >= r.x1 && gx <= r.x2 && gy >= r.y1 && gy <= r.y2;
    }

    function findFogItemsAtCell(gx, gy) {
      var list = state.fogItems || [];
      var matches = [];
      for (var i = list.length - 1; i >= 0; i--) {
        var fi = list[i];
        var rects = fi.rects || [];
        for (var j = 0; j < rects.length; j++) {
          if (cellInFogRect(gx, gy, rects[j])) {
            matches.push(fi);
            break;
          }
        }
      }
      return matches;
    }

    function isCellUnderActiveFog(gx, gy) {
      var list = state.fogItems || [];
      for (var i = 0; i < list.length; i++) {
        var fi = list[i];
        if (!fi.active) continue;
        var rects = fi.rects || [];
        for (var j = 0; j < rects.length; j++) {
          if (cellInFogRect(gx, gy, rects[j])) return true;
        }
      }
      return false;
    }

    function isTokenFullyUnderActiveFog(token) {
      var sz = Math.max(1, token.sizeCells || 1);
      for (var dx = 0; dx < sz; dx++) {
        for (var dy = 0; dy < sz; dy++) {
          if (!isCellUnderActiveFog(token.gridX + dx, token.gridY + dy)) return false;
        }
      }
      return true;
    }

    function isTokenCenterUnderActiveFog(token) {
      var sz = Math.max(1, token.sizeCells || 1);
      var cx = Math.floor(token.gridX + sz / 2);
      var cy = Math.floor(token.gridY + sz / 2);
      return isCellUnderActiveFog(cx, cy);
    }

    function findTokenAtWorld(wx, wy) {
      if (isPlayerFogEnforced()) {
        var cellX = Math.floor(wx / state.room.cellSize);
        var cellY = Math.floor(wy / state.room.cellSize);
        if (isCellUnderActiveFog(cellX, cellY)) return null;
      }
      for (var i = state.tokens.length - 1; i >= 0; i--) {
        var t = state.tokens[i];
        if (isPlayerFogEnforced() && isTokenFullyUnderActiveFog(t)) continue;
        var span = t.sizeCells * state.room.cellSize;
        var x0 = t.gridX * state.room.cellSize;
        var y0 = t.gridY * state.room.cellSize;
        if (wx >= x0 && wx <= x0 + span && wy >= y0 && wy <= y0 + span) return t;
      }
      return null;
    }

    function findItemAtWorld(wx, wy) {
      var list = state.items || [];
      for (var pass = 0; pass < 2; pass++) {
        var targetLayer = pass === 0 ? 'sky' : 'floor';
        for (var i = list.length - 1; i >= 0; i--) {
          var it = list[i];
          if ((it.layer || 'floor') !== targetLayer) continue;
          var x0 = it.gridX * state.room.cellSize;
          var y0 = it.gridY * state.room.cellSize;
          var w = (it.widthCells || 1) * state.room.cellSize;
          var h = (it.heightCells || 1) * state.room.cellSize;
          if (wx >= x0 && wx <= x0 + w && wy >= y0 && wy <= y0 + h) return it;
        }
      }
      return null;
    }

    function isTokenUnderSky(token) {
      var list = state.items || [];
      var tx0 = token.gridX;
      var ty0 = token.gridY;
      var tx1 = tx0 + token.sizeCells;
      var ty1 = ty0 + token.sizeCells;
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        if (it.layer !== 'sky') continue;
        var ix0 = it.gridX;
        var iy0 = it.gridY;
        var ix1 = ix0 + (it.widthCells || 1);
        var iy1 = iy0 + (it.heightCells || 1);
        if (tx0 < ix1 && tx1 > ix0 && ty0 < iy1 && ty1 > iy0) return true;
      }
      return false;
    }

    function drawMapItem(ctx, it, cellSize, isSelected) {
      var x = it.gridX * cellSize;
      var y = it.gridY * cellSize;
      var w = (it.widthCells || 1) * cellSize;
      var h = (it.heightCells || 1) * cellSize;
      var entry = getImage(it.imageUrl, false);
      ctx.save();
      if (entry && entry.status === 'loaded') {
        ctx.drawImage(entry.img, x, y, w, h);
      } else {
        ctx.fillStyle = it.layer === 'sky' ? 'rgba(56,189,248,0.22)' : 'rgba(245,158,11,0.18)';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = it.layer === 'sky' ? 'rgba(56,189,248,0.7)' : 'rgba(245,158,11,0.6)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, w, h);
        if (it.name) {
          ctx.fillStyle = '#f8fafc';
          ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(it.name, x + w / 2, y + h / 2, Math.max(12, w - 8));
        }
      }
      if (isSelected) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5 / state.zoom;
        ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
        ctx.strokeRect(x, y, w, h);
      }
      ctx.restore();
    }

    function clearLongPress() {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
      longPressHold = null;
    }

    function computeCellAtClient(cx, cy) {
      var w = clientToWorld(cx, cy);
      return {
        world: w,
        gridX: Math.max(0, Math.min(Math.max(0, state.room.gridCols - 1), Math.floor(w.x / state.room.cellSize))),
        gridY: Math.max(0, Math.min(Math.max(0, state.room.gridRows - 1), Math.floor(w.y / state.room.cellSize))),
      };
    }

    function computeDropCell(cx, cy, sizeCells) {
      var w = clientToWorld(cx, cy);
      var maxX = Math.max(0, state.room.gridCols - sizeCells);
      var maxY = Math.max(0, state.room.gridRows - sizeCells);
      var gx = Math.floor(w.x / state.room.cellSize - (sizeCells - 1) / 2);
      var gy = Math.floor(w.y / state.room.cellSize - (sizeCells - 1) / 2);
      return {
        gridX: Math.max(0, Math.min(maxX, gx)),
        gridY: Math.max(0, Math.min(maxY, gy)),
      };
    }

    function isDrawTool(mode) {
      return mode === 'line' || mode === 'circle' || mode === 'rect';
    }

    function drawShapeOnCtx(ctx, sh, cellSize, isDraft) {
      if (!sh) return;
      var x1 = sh.x1 * cellSize;
      var y1 = sh.y1 * cellSize;
      var x2 = sh.x2 * cellSize;
      var y2 = sh.y2 * cellSize;
      var color = sh.color || '#f59e0b';
      var strokeW = Math.max(2.5, cellSize * 0.06);

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (isDraft) ctx.setLineDash([Math.max(6, cellSize * 0.14), Math.max(4, cellSize * 0.09)]);

      if (sh.kind === 'line') {
        ctx.globalAlpha = isDraft ? 0.5 : 0.45;
        ctx.strokeStyle = 'rgba(0,0,0,0.8)';
        ctx.lineWidth = strokeW + 2.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.globalAlpha = isDraft ? 0.85 : 0.95;
        ctx.strokeStyle = color;
        ctx.lineWidth = strokeW;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      } else if (sh.kind === 'circle') {
        var radius = Math.hypot(x2 - x1, y2 - y1);
        if (radius > 0.5) {
          ctx.beginPath();
          ctx.arc(x1, y1, radius, 0, Math.PI * 2);
          ctx.globalAlpha = isDraft ? 0.14 : 0.2;
          ctx.fillStyle = color;
          ctx.fill();
          ctx.globalAlpha = isDraft ? 0.82 : 0.92;
          ctx.strokeStyle = color;
          ctx.lineWidth = strokeW;
          ctx.stroke();
        }
      } else if (sh.kind === 'rect') {
        var rx = Math.min(x1, x2);
        var ry = Math.min(y1, y2);
        var rw = Math.abs(x2 - x1);
        var rh = Math.abs(y2 - y1);
        if (rw > 0.5 || rh > 0.5) {
          ctx.globalAlpha = isDraft ? 0.12 : 0.18;
          ctx.fillStyle = color;
          ctx.fillRect(rx, ry, rw, rh);
          ctx.globalAlpha = isDraft ? 0.82 : 0.92;
          ctx.strokeStyle = color;
          ctx.lineWidth = strokeW;
          ctx.strokeRect(rx, ry, rw, rh);
        }
      }
      ctx.restore();
    }

    function updateCursor() {
      if (movingItem) {
        canvas.style.cursor = 'move';
        return;
      }
      if (appendFogItemId || state.toolMode === 'fog' || state.toolMode === 'ping' || isDrawTool(state.toolMode)) {
        canvas.style.cursor = 'crosshair';
        return;
      }
      var hov = state.hoverTokenId
        ? state.tokens.find(function (t) { return t.id === state.hoverTokenId; })
        : null;
      if (state.toolMode === 'pan' || (hov && canMoveToken(hov))) {
        canvas.style.cursor = drag ? 'grabbing' : 'grab';
      } else if (hov) {
        canvas.style.cursor = 'pointer';
      } else {
        canvas.style.cursor = 'default';
      }
    }

    function render(time) {
      if (destroyed) return;
      var dpr = window.devicePixelRatio || 1;
      var rect = container.getBoundingClientRect();
      var targetW = Math.max(1, Math.floor(rect.width * dpr));
      var targetH = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      var ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.scale(dpr, dpr);

        var isLight = C.getTheme() === 'theme-light';
        var room = state.room;
        var bw = room.gridCols * room.cellSize;
        var bh = room.gridRows * room.cellSize;

        ctx.fillStyle = isLight ? '#f7fbfc' : '#000000';
        ctx.fillRect(0, 0, rect.width, rect.height);

        ctx.translate(state.panX, state.panY);
        ctx.scale(state.zoom, state.zoom);

        var hasBgImage = Boolean(room.bgImageUrl && String(room.bgImageUrl).trim());
        var boardFill = room.bgColor || (isLight ? '#dbe6ec' : '#18181b');
        ctx.fillStyle = boardFill;
        ctx.fillRect(0, 0, bw, bh);

        if (hasBgImage) {
          var bgEntry = getImage(room.bgImageUrl, true);
          if (bgEntry && bgEntry.status === 'loaded') {
            ctx.drawImage(bgEntry.img, 0, 0, bw, bh);
          } else {
            for (var gx = 0; gx < room.gridCols; gx++) {
              for (var gy = 0; gy < room.gridRows; gy++) {
                ctx.fillStyle = isLight
                  ? ((gx + gy) % 2 === 0 ? '#e8f0f4' : '#d7e3ea')
                  : ((gx + gy) % 2 === 0 ? '#181818' : '#0f0f0f');
                ctx.fillRect(gx * room.cellSize, gy * room.cellSize, room.cellSize, room.cellSize);
              }
            }
          }
        } else if (bgWarnEl) {
          bgWarnEl.classList.add('hidden');
        }

        // Grid lines
        ctx.save();
        ctx.strokeStyle = room.gridColor || (isLight ? '#184a72' : '#e2e8f0');
        ctx.globalAlpha = room.gridOpacity;
        ctx.lineWidth = 1 / state.zoom;
        ctx.beginPath();
        for (var c = 0; c <= room.gridCols; c++) {
          ctx.moveTo(c * room.cellSize, 0);
          ctx.lineTo(c * room.cellSize, bh);
        }
        for (var r = 0; r <= room.gridRows; r++) {
          ctx.moveTo(0, r * room.cellSize);
          ctx.lineTo(bw, r * room.cellSize);
        }
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = isLight ? 'rgba(24,74,114,0.35)' : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2 / state.zoom;
        ctx.strokeRect(0, 0, bw, bh);

        // Chessboard coordinates (A,B,C... / 1,2,3...)
        ctx.save();
        ctx.font = '600 12px "JetBrains Mono", monospace';
        ctx.fillStyle = isLight ? '#184a72' : 'rgba(255,255,255,0.88)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (var ci = 0; ci < room.gridCols; ci++) {
          var colStr = M.colIndexToLetters(ci);
          var cx = (ci + 0.5) * room.cellSize;
          ctx.fillText(colStr, cx, -14);
          ctx.fillText(colStr, cx, bh + 14);
        }
        for (var ri = 0; ri < room.gridRows; ri++) {
          var rowStr = String(ri + 1);
          var cy = (ri + 0.5) * room.cellSize;
          ctx.textAlign = 'right';
          ctx.fillText(rowStr, -10, cy);
          ctx.textAlign = 'left';
          ctx.fillText(rowStr, bw + 10, cy);
        }
        ctx.restore();

        // Drag snap preview
        if (drag && drag.mode === 'token' && drag.tokenId) {
          var dt = state.tokens.find(function (t) { return t.id === drag.tokenId; });
          if (dt) {
            var ds = dt.sizeCells * room.cellSize;
            var tx = drag.targetGridX * room.cellSize;
            var ty = drag.targetGridY * room.cellSize;
            ctx.save();
            ctx.fillStyle = 'rgba(245,158,11,0.24)';
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.5 / state.zoom;
            ctx.fillRect(tx, ty, ds, ds);
            ctx.strokeRect(tx, ty, ds, ds);
            ctx.font = '700 12px "JetBrains Mono", monospace';
            ctx.fillStyle = '#fcd34d';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(M.gridToChessCoord(drag.targetGridX, drag.targetGridY), tx + 5, ty + 4);
            ctx.restore();
          }
        }

        // External drop preview
        if (dropPreview) {
          var ps = dropPreview.sizeCells * room.cellSize;
          var px = dropPreview.gridX * room.cellSize;
          var py = dropPreview.gridY * room.cellSize;
          ctx.save();
          ctx.fillStyle = 'rgba(16,185,129,0.24)';
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 2.5 / state.zoom;
          ctx.fillRect(px, py, ps, ps);
          ctx.strokeRect(px, py, ps, ps);
          ctx.font = '700 12px "JetBrains Mono", monospace';
          ctx.fillStyle = '#6ee7b7';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText('+ ' + M.gridToChessCoord(dropPreview.gridX, dropPreview.gridY), px + 5, py + 4);
          ctx.restore();
        }

        // Floor items (behind tokens)
        if (state.items && state.items.length > 0) {
          for (var fi = 0; fi < state.items.length; fi++) {
            var fit = state.items[fi];
            if ((fit.layer || 'floor') === 'floor') {
              var fitDim = movingItem && movingItem.itemId === fit.id;
              if (fitDim) { ctx.save(); ctx.globalAlpha = 0.35; }
              drawMapItem(ctx, fit, room.cellSize, state.selectedItemId === fit.id);
              if (fitDim) ctx.restore();
            }
          }
        }

        // Drawn shapes (descriptions/AOEs) beneath tokens
        if (state.shapes && state.shapes.length > 0) {
          for (var si = 0; si < state.shapes.length; si++) {
            drawShapeOnCtx(ctx, state.shapes[si], room.cellSize, false);
          }
        }
        if (draftShape) {
          drawShapeOnCtx(ctx, draftShape, room.cellSize, true);
        }

        // Tokens (50% opacity when hidden by a SKYITEM)
        var sorted = state.tokens.slice().sort(function (a, b) {
          if (drag && drag.tokenId === a.id) return 1;
          if (drag && drag.tokenId === b.id) return -1;
          if (state.selectedTokenId === a.id) return 1;
          if (state.selectedTokenId === b.id) return -1;
          return 0;
        });

        var playerFogOn = isPlayerFogEnforced();
        for (var i = 0; i < sorted.length; i++) {
          var token = sorted[i];
          if (playerFogOn && isTokenFullyUnderActiveFog(token)) continue;
          var isDragged = drag && drag.mode === 'token' && drag.tokenId === token.id;
          var span = token.sizeCells * room.cellSize;
          var wx = isDragged ? drag.pointerWorldX - drag.offsetWorldX : token.gridX * room.cellSize;
          var wy = isDragged ? drag.pointerWorldY - drag.offsetWorldY : token.gridY * room.cellSize;
          var tcx = wx + span / 2;
          var tcy = wy + span / 2;
          var rad = span * 0.41;
          var isActive = token.id === state.activeTokenId;
          var isSel = token.id === state.selectedTokenId;
          var isHov = token.id === state.hoverTokenId;
          var underSky = isTokenUnderSky(token);

          var condIds = C.normalizeConditions ? C.normalizeConditions(token.conditions) : [];
          var isInvisible = condIds.indexOf('invisible') !== -1;
          var isDead = condIds.indexOf('dead') !== -1;

          ctx.save();
          if (underSky) ctx.globalAlpha = 0.5;

          if (isActive) {
            var pulse = 0.5 + 0.5 * Math.sin(time * 0.005);
            ctx.save();
            ctx.beginPath();
            ctx.arc(tcx, tcy, rad + 6 + pulse * 3, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(245,158,11,' + (0.45 + pulse * 0.4) + ')';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.restore();
          }

          if (isSel || isHov) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(tcx, tcy, rad + 4, 0, Math.PI * 2);
            ctx.strokeStyle = isSel ? '#ffffff' : 'rgba(255,255,255,0.45)';
            ctx.lineWidth = isSel ? 2.5 : 1.5;
            if (!isSel) ctx.setLineDash([4, 4]);
            ctx.stroke();
            ctx.restore();
          }

          ctx.save();
          if (isInvisible) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.5);
          ctx.beginPath();
          ctx.arc(tcx, tcy + 2, rad, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,0,0,0.55)';
          ctx.fill();
          ctx.restore();

          ctx.save();
          if (isInvisible) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.5);
          ctx.beginPath();
          ctx.arc(tcx, tcy, rad, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          var tEntry = getImage(token.imageUrl, false);
          if (tEntry && tEntry.status === 'loaded') {
            if (isDead && 'filter' in ctx) ctx.filter = 'grayscale(100%)';
            ctx.drawImage(tEntry.img, tcx - rad, tcy - rad, rad * 2, rad * 2);
            if (isDead && 'filter' in ctx) ctx.filter = 'none';
          } else {
            ctx.fillStyle = isDead ? '#27272a' : '#1e293b';
            ctx.fillRect(tcx - rad, tcy - rad, rad * 2, rad * 2);
            ctx.fillStyle = isDead ? '#a1a1aa' : '#f8fafc';
            ctx.font = '700 ' + Math.max(12, Math.round(rad * 0.72)) + 'px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            var initials = String(token.name || '?').split(/\s+/).slice(0, 2).map(function (p) { return (p[0] || '').toUpperCase(); }).join('');
            ctx.fillText(initials || '?', tcx, tcy);
          }
          ctx.restore();

          var tokenColor = resolveTokenColor(token);

          ctx.save();
          if (isInvisible) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.5);
          ctx.beginPath();
          ctx.arc(tcx, tcy, rad, 0, Math.PI * 2);
          ctx.strokeStyle = isDead ? '#71717a' : tokenColor;
          ctx.lineWidth = Math.max(2.5, room.cellSize * 0.055);
          ctx.stroke();
          ctx.restore();

          var hideOverlaysForPlayer = playerFogOn && isTokenCenterUnderActiveFog(token);
          if (condIds.length > 0 && !hideOverlaysForPlayer) {
            var visibleConds = condIds.length > 4 ? condIds.slice(-4) : condIds;
            var iconH = span * 0.25;
            var topY = wy;
            ctx.save();
            ctx.globalAlpha = underSky ? 0.85 : 1;
            for (var ci = 0; ci < visibleConds.length; ci++) {
              var condDef = C.getCondition(visibleConds[ci]);
              if (!condDef) continue;
              var cEntry = getImage(condDef.dataUrl, false);
              if (cEntry && cEntry.status === 'loaded') {
                var natW = cEntry.img.naturalWidth || cEntry.img.width || 0;
                var natH = cEntry.img.naturalHeight || cEntry.img.height || 0;
                var iconW = (natW > 0 && natH > 0) ? iconH * (natW / natH) : iconH;
                var ix = wx + span - iconW;
                var iy = topY + ci * iconH;
                ctx.drawImage(cEntry.img, ix, iy, iconW, iconH);
              }
            }
            ctx.restore();
          }

          if (room.showTokenNames !== false && token.name && !hideOverlaysForPlayer) {
            ctx.save();
            ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
            var tw = ctx.measureText(token.name).width;
            var pillW = Math.min(span * 1.45, tw + 10);
            var pillX = tcx - pillW / 2;
            var pillY = tcy + rad + 5;
            ctx.fillStyle = 'rgba(11,14,20,0.84)';
            ctx.fillRect(pillX, pillY, pillW, 16);
            ctx.fillStyle = isActive ? '#fcd34d' : '#e2e8f0';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(token.name, tcx, pillY + 8, pillW - 6);
            ctx.restore();
          }
          ctx.restore(); // end token opacity wrapper
        }

        // Sky items (drawn over tokens, hiding tokens beneath)
        if (state.items && state.items.length > 0) {
          for (var ki = 0; ki < state.items.length; ki++) {
            var kit = state.items[ki];
            if (kit.layer === 'sky') {
              var kitDim = movingItem && movingItem.itemId === kit.id;
              if (kitDim) { ctx.save(); ctx.globalAlpha = 0.35; }
              drawMapItem(ctx, kit, room.cellSize, state.selectedItemId === kit.id);
              if (kitDim) ctx.restore();
            }
          }
        }

        // DM item move preview ghost
        if (movingItem && state.items && state.items.length > 0) {
          var mItem = state.items.find(function (it) { return it.id === movingItem.itemId; });
          if (mItem) {
            var mw = (mItem.widthCells || 1) * room.cellSize;
            var mh = (mItem.heightCells || 1) * room.cellSize;
            var mx = movingItem.targetGridX * room.cellSize;
            var my = movingItem.targetGridY * room.cellSize;
            var mEntry = getImage(mItem.imageUrl, false);
            ctx.save();
            ctx.globalAlpha = 0.82;
            if (mEntry && mEntry.status === 'loaded') {
              ctx.drawImage(mEntry.img, mx, my, mw, mh);
            } else {
              ctx.fillStyle = mItem.layer === 'sky' ? 'rgba(56,189,248,0.28)' : 'rgba(245,158,11,0.24)';
              ctx.fillRect(mx, my, mw, mh);
            }
            ctx.globalAlpha = 1;
            ctx.fillStyle = 'rgba(245,158,11,0.16)';
            ctx.fillRect(mx, my, mw, mh);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.5 / state.zoom;
            ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
            ctx.strokeRect(mx, my, mw, mh);
            ctx.setLineDash([]);
            ctx.font = '700 12px "JetBrains Mono", monospace';
            ctx.fillStyle = '#fcd34d';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText('MOVE -> ' + M.gridToChessCoord(movingItem.targetGridX, movingItem.targetGridY), mx + 5, my + 4);
            ctx.restore();
          }
        }

        // DM-only 50% ghost peek for tokens hidden beneath sky items so the DM never loses track of them
        if (state.role === 'dm' && state.items && state.items.length > 0) {
          for (var gi = 0; gi < sorted.length; gi++) {
            var gtok = sorted[gi];
            if (!isTokenUnderSky(gtok)) continue;
            var gDragged = drag && drag.mode === 'token' && drag.tokenId === gtok.id;
            var gSpan = gtok.sizeCells * room.cellSize;
            var gwx = gDragged ? drag.pointerWorldX - drag.offsetWorldX : gtok.gridX * room.cellSize;
            var gwy = gDragged ? drag.pointerWorldY - drag.offsetWorldY : gtok.gridY * room.cellSize;
            var gcx = gwx + gSpan / 2;
            var gcy = gwy + gSpan / 2;
            var grad = gSpan * 0.41;
            ctx.save();
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.arc(gcx, gcy, grad, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
            var gEntry = getImage(gtok.imageUrl, false);
            if (gEntry && gEntry.status === 'loaded') {
              ctx.drawImage(gEntry.img, gcx - grad, gcy - grad, grad * 2, grad * 2);
            } else {
              ctx.fillStyle = '#1e293b';
              ctx.fillRect(gcx - grad, gcy - grad, grad * 2, grad * 2);
            }
            ctx.restore();
            ctx.save();
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.arc(gcx, gcy, grad, 0, Math.PI * 2);
            ctx.strokeStyle = resolveTokenColor(gtok);
            ctx.lineWidth = Math.max(2, room.cellSize * 0.045);
            ctx.setLineDash([5, 4]);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Fog of War overlays (single-pass composite prevents double-darkening overlapping rects)
        var fogList = state.fogItems || [];
        if (fogList.length > 0) {
          var isDmView = state.role === 'dm';
          var fogAlpha = isDmView
            ? Math.max(0, Math.min(1, Number(state.dmFogOpacity)))
            : 1;
          if (fogAlpha > 0) {
            ctx.save();
            ctx.beginPath();
            var hasActiveRect = false;
            for (var fg = 0; fg < fogList.length; fg++) {
              var fItem = fogList[fg];
              if (!fItem.active) continue;
              var fRects = fItem.rects || [];
              for (var fr = 0; fr < fRects.length; fr++) {
                var rr = fRects[fr];
                ctx.rect(
                  rr.x1 * room.cellSize,
                  rr.y1 * room.cellSize,
                  (rr.x2 - rr.x1 + 1) * room.cellSize,
                  (rr.y2 - rr.y1 + 1) * room.cellSize
                );
                hasActiveRect = true;
              }
            }
            if (hasActiveRect) {
              ctx.fillStyle = isDmView
                ? ('rgba(17,24,39,' + fogAlpha.toFixed(3) + ')')
                : '#111827';
              ctx.fill('nonzero');
            }
            ctx.restore();
          }

          if (isDmView && (state.toolMode === 'fog' || state.selectedFogId || appendFogItemId)) {
            ctx.save();
            for (var fg2 = 0; fg2 < fogList.length; fg2++) {
              var fi2 = fogList[fg2];
              var showZone = state.toolMode === 'fog' || state.selectedFogId === fi2.id || appendFogItemId === fi2.id;
              if (!showZone) continue;
              var rects2 = fi2.rects || [];
              if (!rects2.length) continue;
              var isSelFog = state.selectedFogId === fi2.id || appendFogItemId === fi2.id;
              ctx.strokeStyle = isSelFog
                ? '#f59e0b'
                : (fi2.active ? 'rgba(245,158,11,0.75)' : 'rgba(148,163,184,0.75)');
              ctx.lineWidth = (isSelFog ? 2.5 : 1.75) / state.zoom;
              ctx.setLineDash(fi2.active && !isSelFog ? [] : [6 / state.zoom, 4 / state.zoom]);
              for (var fr2 = 0; fr2 < rects2.length; fr2++) {
                var rr2 = rects2[fr2];
                var fx2 = rr2.x1 * room.cellSize;
                var fy2 = rr2.y1 * room.cellSize;
                var fw2 = (rr2.x2 - rr2.x1 + 1) * room.cellSize;
                var fh2 = (rr2.y2 - rr2.y1 + 1) * room.cellSize;
                ctx.strokeRect(fx2, fy2, fw2, fh2);
              }
              ctx.setLineDash([]);
              var firstR = rects2[0];
              var lblX = firstR.x1 * room.cellSize + 6;
              var lblY = firstR.y1 * room.cellSize + 6;
              var stateTxt = fi2.active ? 'HIDDEN' : 'OPEN';
              var badgeTxt = (fi2.name || 'Fog') + ' · ' + stateTxt;
              ctx.font = '700 ' + Math.max(10, Math.round(11 / Math.max(0.65, state.zoom))) + 'px "Plus Jakarta Sans", sans-serif';
              var bw2 = ctx.measureText(badgeTxt).width + 12;
              var bh2 = Math.max(18, Math.round(20 / Math.max(0.7, state.zoom)));
              ctx.fillStyle = 'rgba(15,23,42,0.88)';
              ctx.fillRect(lblX, lblY, bw2, bh2);
              ctx.strokeStyle = isSelFog ? '#f59e0b' : (fi2.active ? '#f59e0b' : '#64748b');
              ctx.lineWidth = 1.2 / state.zoom;
              ctx.strokeRect(lblX, lblY, bw2, bh2);
              ctx.fillStyle = fi2.active ? '#fde68a' : '#cbd5e1';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(badgeTxt, lblX + 6, lblY + bh2 / 2);
            }
            ctx.restore();
          }
        }

        // Draft fog rectangle while DM drags in Fog Mode or appends to a FOGITEM
        if (draftFog) {
          var dx1 = Math.min(draftFog.startX, draftFog.curX);
          var dy1 = Math.min(draftFog.startY, draftFog.curY);
          var dx2 = Math.max(draftFog.startX, draftFog.curX);
          var dy2 = Math.max(draftFog.startY, draftFog.curY);
          var dfx = dx1 * room.cellSize;
          var dfy = dy1 * room.cellSize;
          var dfw = (dx2 - dx1 + 1) * room.cellSize;
          var dfh = (dy2 - dy1 + 1) * room.cellSize;
          ctx.save();
          ctx.fillStyle = 'rgba(17,24,39,0.55)';
          ctx.fillRect(dfx, dfy, dfw, dfh);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.5 / state.zoom;
          ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
          ctx.strokeRect(dfx, dfy, dfw, dfh);
          ctx.setLineDash([]);
          var dfLabel = (appendFogItemId ? '+ ' : 'FOG ') + M.gridToChessCoord(dx1, dy1) + (dx1 === dx2 && dy1 === dy2 ? '' : ':' + M.gridToChessCoord(dx2, dy2));
          ctx.font = '700 12px "JetBrains Mono", monospace';
          ctx.fillStyle = '#fde68a';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(dfLabel, dfx + 6, dfy + 5);
          ctx.restore();
        }

        // Animated map pings (visible to all players and DM; masked under active fog for players)
        if (pings.length > 0) {
          var nowPing = performance.now();
          pings = pings.filter(function (pg) { return nowPing - pg.startedAt < PING_DURATION; });
          for (var pi = 0; pi < pings.length; pi++) {
            var pg = pings[pi];
            if (playerFogOn && isCellUnderActiveFog(Math.floor(pg.col), Math.floor(pg.row))) continue;
            var age = (nowPing - pg.startedAt) / PING_DURATION;
            var px = pg.col * room.cellSize;
            var py = pg.row * room.cellSize;
            var fade = Math.max(0, 1 - age * age);
            var maxR = room.cellSize * 1.15;
            var pColor = pg.color || '#f59e0b';

            ctx.save();
            // 3 staggered radar rings
            for (var ri = 0; ri < 3; ri++) {
              var waveAge = (age * 1.65 - ri * 0.28);
              if (waveAge <= 0 || waveAge >= 1) continue;
              var ringR = room.cellSize * 0.14 + maxR * waveAge;
              ctx.globalAlpha = fade * (1 - waveAge) * 0.9;
              ctx.beginPath();
              ctx.arc(px, py, ringR, 0, Math.PI * 2);
              ctx.strokeStyle = pColor;
              ctx.lineWidth = Math.max(2, (3.5 - waveAge * 1.8) / Math.max(0.5, state.zoom * 0.7));
              ctx.stroke();
            }

            // Center beacon dot
            ctx.globalAlpha = fade;
            ctx.beginPath();
            ctx.arc(px, py, Math.max(5, room.cellSize * 0.1), 0, Math.PI * 2);
            ctx.fillStyle = pColor;
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#ffffff';
            ctx.stroke();

            // Sender name label
            if (pg.senderName) {
              ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
              var labelW = ctx.measureText(pg.senderName).width + 12;
              var lx = px - labelW / 2;
              var ly = py - room.cellSize * 0.34 - 18;
              ctx.fillStyle = 'rgba(11,14,20,0.88)';
              ctx.fillRect(lx, ly, labelW, 18);
              ctx.strokeStyle = pColor;
              ctx.lineWidth = 1.25;
              ctx.strokeRect(lx, ly, labelW, 18);
              ctx.fillStyle = '#f8fafc';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(pg.senderName, px, ly + 9.5);
            }
            ctx.restore();
          }
        }

        ctx.restore();

        // Touchscreen long-press progress ring
        if (longPressHold) {
          var cRect = canvas.getBoundingClientRect();
          var hx = longPressHold.clientX - cRect.left;
          var hy = longPressHold.clientY - cRect.top;
          var prog = Math.min(1, (performance.now() - longPressHold.startedAt) / 480);
          ctx.save();
          ctx.beginPath();
          ctx.arc(hx, hy, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
          ctx.strokeStyle = isLight ? '#d23c27' : '#ffa500';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(render);
    }

    function updateMovingItemTarget(wx, wy) {
      if (!movingItem) return null;
      var mit = (state.items || []).find(function (it) { return it.id === movingItem.itemId; });
      if (!mit) {
        movingItem = null;
        state.selectedItemId = null;
        updateCursor();
        return null;
      }
      var iw = mit.widthCells || 1;
      var ih = mit.heightCells || 1;
      var maxX = Math.max(0, state.room.gridCols - iw);
      var maxY = Math.max(0, state.room.gridRows - ih);
      var gx = Math.floor(wx / state.room.cellSize - (iw - 1) / 2);
      var gy = Math.floor(wy / state.room.cellSize - (ih - 1) / 2);
      movingItem.targetGridX = Math.max(0, Math.min(maxX, gx));
      movingItem.targetGridY = Math.max(0, Math.min(maxY, gy));
      return mit;
    }

    function cancelMovingItem() {
      if (!movingItem) return false;
      movingItem = null;
      state.selectedItemId = null;
      updateCursor();
      return true;
    }

    function cancelAppendFogRect() {
      if (!appendFogItemId && !draftFog) return false;
      appendFogItemId = null;
      draftFog = null;
      updateCursor();
      return true;
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        if (movingItem) cancelMovingItem();
        if (appendFogItemId || draftFog) cancelAppendFogRect();
      }
    }

    function onPointerDown(e) {
      clearLongPress();
      if (movingItem) {
        if (e.button === 2) {
          cancelMoveAt = Date.now();
          cancelMovingItem();
          return;
        }
        if (e.button === 0) {
          var moveInfo = computeCellAtClient(e.clientX, e.clientY);
          var mit = updateMovingItemTarget(moveInfo.world.x, moveInfo.world.y);
          var tx = movingItem ? movingItem.targetGridX : 0;
          var ty = movingItem ? movingItem.targetGridY : 0;
          var mid = mit ? mit.id : null;
          movingItem = null;
          state.selectedItemId = null;
          updateCursor();
          if (mid && mit && options.onMoveItem && (mit.gridX !== tx || mit.gridY !== ty)) {
            options.onMoveItem(mid, tx, ty);
          }
          return;
        }
      }
      if (state.role === 'dm' && (appendFogItemId || state.toolMode === 'fog')) {
        if (e.button === 2 && appendFogItemId) {
          cancelFogAt = Date.now();
          cancelAppendFogRect();
          return;
        }
        if (e.button === 0) {
          try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
          var fInfo = computeCellAtClient(e.clientX, e.clientY);
          draftFog = {
            startX: fInfo.gridX,
            startY: fInfo.gridY,
            curX: fInfo.gridX,
            curY: fInfo.gridY,
            startClientX: e.clientX,
            startClientY: e.clientY,
            hasDragged: false,
          };
          updateCursor();
          return;
        }
      }
      if (e.button === 2 && state.role === 'dm' && options.onDmContextMenu) return;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}

      var info = computeCellAtClient(e.clientX, e.clientY);
      var hit = findTokenAtWorld(info.world.x, info.world.y);

      var isPing = e.button === 1 || (e.button === 0 && (state.toolMode === 'ping' || e.altKey));
      if (isPing && options.onPingMap) {
        if (e.button === 1) e.preventDefault();
        var col = Math.max(0, Math.min(state.room.gridCols, info.world.x / state.room.cellSize));
        var row = Math.max(0, Math.min(state.room.gridRows, info.world.y / state.room.cellSize));
        options.onPingMap(col, row);
        return;
      }

      if (e.button === 0 && isDrawTool(state.toolMode) && options.onAddShape) {
        var sxCol = Math.max(0, Math.min(state.room.gridCols, info.world.x / state.room.cellSize));
        var syRow = Math.max(0, Math.min(state.room.gridRows, info.world.y / state.room.cellSize));
        draftShape = {
          kind: state.toolMode,
          x1: sxCol,
          y1: syRow,
          x2: sxCol,
          y2: syRow,
          color: state.localColor,
        };
        updateCursor();
        return;
      }

      if (e.pointerType === 'touch' && state.role === 'dm' && options.onDmContextMenu) {
        var sx = e.clientX, sy = e.clientY, pid = e.pointerId;
        longPressHold = { clientX: sx, clientY: sy, pointerId: pid, startedAt: performance.now() };
        longPressTimer = setTimeout(function () {
          longPressTimer = null;
          longPressHold = null;
          drag = null;
          lastLongPressAt = Date.now();
          try { if (canvas.hasPointerCapture(pid)) canvas.releasePointerCapture(pid); } catch (err) {}
          try { if (navigator.vibrate) navigator.vibrate(18); } catch (err) {}
          options.onDmContextMenu({
            clientX: sx,
            clientY: sy,
            gridX: info.gridX,
            gridY: info.gridY,
            token: state.toolMode === 'fog' ? null : hit,
            item: state.toolMode === 'fog' ? null : findItemAtWorld(info.world.x, info.world.y),
            fogItems: findFogItemsAtCell(info.gridX, info.gridY),
            fogMode: state.toolMode === 'fog',
          });
        }, 480);
      }

      var isPan = e.button === 2 || state.toolMode === 'pan' || e.shiftKey;
      if (!isPan) {
        if (hit) {
          options.onSelectToken(hit.id);
          if (canMoveToken(hit)) {
            drag = {
              mode: 'token',
              tokenId: hit.id,
              startClientX: e.clientX,
              startClientY: e.clientY,
              startPanX: state.panX,
              startPanY: state.panY,
              pointerWorldX: info.world.x,
              pointerWorldY: info.world.y,
              offsetWorldX: info.world.x - hit.gridX * state.room.cellSize,
              offsetWorldY: info.world.y - hit.gridY * state.room.cellSize,
              targetGridX: hit.gridX,
              targetGridY: hit.gridY,
              hasMoved: false,
            };
            updateCursor();
            return;
          }
          return;
        }
        options.onSelectToken(null);
      }

      drag = {
        mode: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: state.panX,
        startPanY: state.panY,
        pointerWorldX: info.world.x,
        pointerWorldY: info.world.y,
        offsetWorldX: 0,
        offsetWorldY: 0,
        targetGridX: 0,
        targetGridY: 0,
        hasMoved: false,
      };
      updateCursor();
    }

    function onPointerMove(e) {
      if (longPressHold && e.pointerId === longPressHold.pointerId) {
        if (Math.hypot(e.clientX - longPressHold.clientX, e.clientY - longPressHold.clientY) > 10) {
          clearLongPress();
        }
      }
      var w = clientToWorld(e.clientX, e.clientY);
      if (movingItem) {
        updateMovingItemTarget(w.x, w.y);
        updateCursor();
        return;
      }
      if (draftFog) {
        var fGx = Math.max(0, Math.min(Math.max(0, state.room.gridCols - 1), Math.floor(w.x / state.room.cellSize)));
        var fGy = Math.max(0, Math.min(Math.max(0, state.room.gridRows - 1), Math.floor(w.y / state.room.cellSize)));
        draftFog.curX = fGx;
        draftFog.curY = fGy;
        if (Math.hypot(e.clientX - draftFog.startClientX, e.clientY - draftFog.startClientY) > 6 || fGx !== draftFog.startX || fGy !== draftFog.startY) {
          draftFog.hasDragged = true;
        }
        return;
      }
      if (draftShape) {
        draftShape.x2 = Math.max(0, Math.min(state.room.gridCols, w.x / state.room.cellSize));
        draftShape.y2 = Math.max(0, Math.min(state.room.gridRows, w.y / state.room.cellSize));
        return;
      }
      if (!drag) {
        var hit = findTokenAtWorld(w.x, w.y);
        state.hoverTokenId = hit ? hit.id : null;
        updateCursor();
        return;
      }
      var dx = e.clientX - drag.startClientX;
      var dy = e.clientY - drag.startClientY;
      if (Math.hypot(dx, dy) > 3) drag.hasMoved = true;

      if (drag.mode === 'pan') {
        state.panX = drag.startPanX + dx;
        state.panY = drag.startPanY + dy;
      } else if (drag.mode === 'token' && drag.tokenId) {
        var tok = state.tokens.find(function (t) { return t.id === drag.tokenId; });
        if (!tok) return;
        drag.pointerWorldX = w.x;
        drag.pointerWorldY = w.y;
        var maxX = Math.max(0, state.room.gridCols - tok.sizeCells);
        var maxY = Math.max(0, state.room.gridRows - tok.sizeCells);
        drag.targetGridX = Math.max(0, Math.min(maxX, Math.round((w.x - drag.offsetWorldX) / state.room.cellSize)));
        drag.targetGridY = Math.max(0, Math.min(maxY, Math.round((w.y - drag.offsetWorldY) / state.room.cellSize)));
      }
    }

    function onPointerUp(e) {
      clearLongPress();
      try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      if (draftFog) {
        var df = draftFog;
        draftFog = null;
        var targetAppendId = appendFogItemId;
        var rect = {
          x1: Math.min(df.startX, df.curX),
          y1: Math.min(df.startY, df.curY),
          x2: Math.max(df.startX, df.curX),
          y2: Math.max(df.startY, df.curY),
        };
        if (targetAppendId) {
          appendFogItemId = null;
          updateCursor();
          if (options.onAppendFogRect) options.onAppendFogRect(targetAppendId, rect);
          return;
        }
        updateCursor();
        if (!df.hasDragged) {
          var hitFogs = findFogItemsAtCell(df.startX, df.startY);
          if (hitFogs.length > 0 && options.onToggleFog) {
            options.onToggleFog(hitFogs[0].id);
            return;
          }
        }
        if (options.onCreateFogRect) {
          options.onCreateFogRect(rect, e.clientX, e.clientY);
        }
        return;
      }
      if (draftShape) {
        var fin = draftShape;
        draftShape = null;
        updateCursor();
        if (Math.hypot(fin.x2 - fin.x1, fin.y2 - fin.y1) >= 0.08 && options.onAddShape) {
          options.onAddShape(fin);
        }
        return;
      }
      var d = drag;
      drag = null;
      updateCursor();
      if (!d) return;
      if (e.pointerType === 'touch' && Date.now() - lastLongPressAt < 400) return;
      if (d.mode === 'token' && d.tokenId && d.hasMoved) {
        var tok = state.tokens.find(function (t) { return t.id === d.tokenId; });
        if (tok && (tok.gridX !== d.targetGridX || tok.gridY !== d.targetGridY)) {
          options.onMoveToken(d.tokenId, d.targetGridX, d.targetGridY);
        }
      }
    }

    function onContextMenu(e) {
      e.preventDefault();
      if (Date.now() - lastLongPressAt < 700) return;
      if (Date.now() - cancelMoveAt < 350) return;
      if (Date.now() - cancelFogAt < 350) return;
      if (cancelMovingItem()) return;
      if (cancelAppendFogRect()) return;
      if (state.role !== 'dm' || !options.onDmContextMenu) return;
      var info = computeCellAtClient(e.clientX, e.clientY);
      var hit = findTokenAtWorld(info.world.x, info.world.y);
      var hitItem = findItemAtWorld(info.world.x, info.world.y);
      var hitFogs = findFogItemsAtCell(info.gridX, info.gridY);
      if (hit && state.toolMode !== 'fog') options.onSelectToken(hit.id);
      options.onDmContextMenu({
        clientX: e.clientX,
        clientY: e.clientY,
        gridX: info.gridX,
        gridY: info.gridY,
        token: state.toolMode === 'fog' ? null : hit,
        item: state.toolMode === 'fog' ? null : hitItem,
        fogItems: hitFogs,
        fogMode: state.toolMode === 'fog',
      });
    }

    function onWheel(e) {
      e.preventDefault();
      var rect = canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      var factor = e.deltaY < 0 ? 1.1 : 0.9;
      var nextZoom = Math.max(0.3, Math.min(2.5, state.zoom * factor));
      var ratio = nextZoom / state.zoom;
      state.panX = mx - (mx - state.panX) * ratio;
      state.panY = my - (my - state.panY) * ratio;
      state.zoom = nextZoom;
      updateZoomLabel();
    }

    function normalizeDroppedUrl(raw) {
      var trimmed = String(raw || '').trim();
      if (!trimmed) return '';
      if (trimmed.indexOf('//') === 0) trimmed = 'https:' + trimmed;
      return C.isValidImageUrl(trimmed) ? trimmed : '';
    }

    function extractDroppedImageUrl(dt) {
      if (!dt || typeof dt.getData !== 'function') return '';
      var html = '';
      try { html = dt.getData('text/html') || ''; } catch (e) {}
      if (html && typeof DOMParser !== 'undefined') {
        try {
          var doc = new DOMParser().parseFromString(html, 'text/html');
          var imgs = doc.querySelectorAll('img');
          for (var i = 0; i < imgs.length; i++) {
            var rawSrc = imgs[i].getAttribute('src') || '';
            var validSrc = normalizeDroppedUrl(rawSrc);
            if (validSrc) return validSrc;
          }
        } catch (e) {}
      }
      var uriList = '';
      try { uriList = dt.getData('text/uri-list') || ''; } catch (e) {}
      if (uriList) {
        var lines = uriList.split(/\r?\n/);
        for (var j = 0; j < lines.length; j++) {
          var line = lines[j].trim();
          if (!line || line.charAt(0) === '#') continue;
          var validUri = normalizeDroppedUrl(line);
          if (validUri) return validUri;
        }
      }
      var plain = '';
      try { plain = dt.getData('text/plain') || ''; } catch (e) {}
      if (plain) {
        var trimmed = plain.trim();
        if (trimmed.indexOf('\n') === -1 && /^(https?:\/\/|\/\/|data:image\/)/i.test(trimmed)) {
          var validPlain = normalizeDroppedUrl(trimmed);
          if (validPlain) return validPlain;
        }
      }
      return '';
    }

    function onDragOver(e) {
      if (state.role !== 'dm') return;
      var types = e.dataTransfer ? Array.from(e.dataTransfer.types || []) : [];
      var hasTokenDrag = Boolean(options.onDropNewToken) && (types.indexOf('application/x-vtt-token') !== -1 || Boolean(activeDragNewToken));
      var hasFileDrag = Boolean(options.onDropImageFiles) && types.indexOf('Files') !== -1;
      var hasUrlDrag = Boolean(options.onDropImageUrls) && (
        types.indexOf('text/uri-list') !== -1 ||
        types.indexOf('text/html') !== -1 ||
        types.indexOf('text/plain') !== -1
      );
      if (!hasTokenDrag && !hasFileDrag && !hasUrlDrag) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      var size = (hasTokenDrag && activeDragNewToken && activeDragNewToken.sizeCells) || 1;
      var cell = computeDropCell(e.clientX, e.clientY, size);
      dropPreview = { gridX: cell.gridX, gridY: cell.gridY, sizeCells: size };
    }

    function onDragLeave() { dropPreview = null; }

    function onDrop(e) {
      dropPreview = null;
      if (state.role !== 'dm') return;
      var dt = e.dataTransfer;

      // 1. Check internal DM token drawer drag first so it is never intercepted as a URL drop.
      if (options.onDropNewToken) {
        var payload = activeDragNewToken;
        var raw = (dt && (dt.getData('application/x-vtt-token') || dt.getData('text/plain'))) || '';
        if (raw) {
          try {
            var parsed = JSON.parse(raw);
            if (parsed && parsed.name && parsed.imageUrl) payload = parsed;
          } catch (err) {}
        }
        if (payload) {
          activeDragNewToken = null;
          e.preventDefault();
          var cell = computeDropCell(e.clientX, e.clientY, payload.sizeCells || 1);
          options.onDropNewToken(payload, cell.gridX, cell.gridY);
          return;
        }
      }
      activeDragNewToken = null;

      // 2. Check dropped local PC image files.
      if (options.onDropImageFiles && dt && dt.files && dt.files.length) {
        var imgFiles = Array.prototype.slice.call(dt.files).filter(function (f) {
          return C.isSupportedImageFile ? C.isSupportedImageFile(f) : /^image\//i.test(String(f.type || ''));
        });
        if (imgFiles.length) {
          e.preventDefault();
          var fCell = computeDropCell(e.clientX, e.clientY, 1);
          options.onDropImageFiles({
            files: imgFiles,
            gridX: fCell.gridX,
            gridY: fCell.gridY,
            clientX: e.clientX,
            clientY: e.clientY,
          });
          return;
        }
      }

      // 3. Check dropped image URL from another browser window/tab.
      if (options.onDropImageUrls && dt) {
        var droppedUrl = extractDroppedImageUrl(dt);
        if (droppedUrl) {
          e.preventDefault();
          var uCell = computeDropCell(e.clientX, e.clientY, 1);
          options.onDropImageUrls({
            urls: [droppedUrl],
            gridX: uCell.gridX,
            gridY: uCell.gridY,
            clientX: e.clientX,
            clientY: e.clientY,
          });
          return;
        }
      }
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    function onMiddleBlock(e) {
      if (e.button === 1) e.preventDefault();
    }

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('mousedown', onMiddleBlock);
    canvas.addEventListener('auxclick', onMiddleBlock);
    canvas.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('dragover', onDragOver);
    canvas.addEventListener('dragleave', onDragLeave);
    canvas.addEventListener('drop', onDrop);

    getImage(state.room.bgImageUrl, true);
    state.tokens.forEach(function (t) { getImage(t.imageUrl, false); });
    fitToViewport();
    rafId = requestAnimationFrame(render);

    return {
      update: function (patch) {
        if (patch.room) {
          state.room = patch.room;
          if (state.room.bgImageUrl && String(state.room.bgImageUrl).trim()) {
            getImage(state.room.bgImageUrl, true);
          } else if (bgWarnEl) {
            bgWarnEl.classList.add('hidden');
          }
        }
        if (patch.tokens) {
          state.tokens = patch.tokens;
          state.tokens.forEach(function (t) { getImage(t.imageUrl, false); });
        }
        if (patch.items) {
          state.items = patch.items;
          state.items.forEach(function (it) { getImage(it.imageUrl, false); });
        }
        if (patch.players) state.players = patch.players;
        if (patch.shapes) state.shapes = patch.shapes;
        if (patch.fogItems) state.fogItems = patch.fogItems;
        if (typeof patch.dmFogOpacity === 'number') state.dmFogOpacity = Math.max(0, Math.min(1, patch.dmFogOpacity));
        if (patch.localColor) state.localColor = patch.localColor;
        if (patch.activeTokenId !== undefined) state.activeTokenId = patch.activeTokenId;
        if (patch.selectedTokenId !== undefined) state.selectedTokenId = patch.selectedTokenId;
        if (patch.selectedItemId !== undefined) state.selectedItemId = patch.selectedItemId;
        if (patch.selectedFogId !== undefined) state.selectedFogId = patch.selectedFogId;
      },
      addPing: function (ping) {
        if (!ping) return;
        pings.push({
          id: ping.id,
          col: Number(ping.col) || 0,
          row: Number(ping.row) || 0,
          color: ping.color || '#f59e0b',
          senderName: ping.senderName || '',
          startedAt: performance.now(),
        });
        if (pings.length > 16) pings = pings.slice(-16);
      },
      setToolMode: function (mode) { state.toolMode = mode; updateCursor(); },
      zoomBy: function (delta) {
        state.zoom = Math.max(0.3, Math.min(2.5, Number((state.zoom + delta).toFixed(2))));
        updateZoomLabel();
      },
      fitToViewport: fitToViewport,
      setActiveDragToken: function (payload) { activeDragNewToken = payload; },
      startMovingItem: function (itemId) {
        var it = (state.items || []).find(function (x) { return x.id === itemId; });
        if (!it) return false;
        movingItem = { itemId: it.id, targetGridX: it.gridX, targetGridY: it.gridY };
        state.selectedItemId = it.id;
        updateCursor();
        return true;
      },
      cancelMovingItem: cancelMovingItem,
      startAppendFogRect: function (fogId) {
        var fi = (state.fogItems || []).find(function (x) { return x.id === fogId; });
        if (!fi) return false;
        appendFogItemId = fi.id;
        state.selectedFogId = fi.id;
        updateCursor();
        return true;
      },
      cancelAppendFogRect: cancelAppendFogRect,
      destroy: function () {
        destroyed = true;
        clearLongPress();
        cancelAnimationFrame(rafId);
        window.removeEventListener('keydown', onKeyDown);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
        canvas.removeEventListener('mousedown', onMiddleBlock);
        canvas.removeEventListener('auxclick', onMiddleBlock);
        canvas.removeEventListener('contextmenu', onContextMenu);
        canvas.removeEventListener('wheel', onWheel);
        canvas.removeEventListener('dragover', onDragOver);
        canvas.removeEventListener('dragleave', onDragLeave);
        canvas.removeEventListener('drop', onDrop);
      },
    };
  }

  global.VTT_BOARD = { createBoardCanvas: createBoardCanvas };
})(window);
