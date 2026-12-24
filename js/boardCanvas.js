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
      activeTokenId: null,
      selectedTokenId: null,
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
    var dropPreview = null;
    var longPressTimer = null;
    var longPressHold = null;
    var lastLongPressAt = 0;
    var rafId = 0;
    var destroyed = false;
    var activeDragNewToken = null;

    function getImage(url, isBg) {
      var resolved = C.resolveAssetUrl(url);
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

    function findTokenAtWorld(wx, wy) {
      for (var i = state.tokens.length - 1; i >= 0; i--) {
        var t = state.tokens[i];
        var span = t.sizeCells * state.room.cellSize;
        var x0 = t.gridX * state.room.cellSize;
        var y0 = t.gridY * state.room.cellSize;
        if (wx >= x0 && wx <= x0 + span && wy >= y0 && wy <= y0 + span) return t;
      }
      return null;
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

    function updateCursor() {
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

        ctx.fillStyle = isLight ? '#dbe6ec' : '#141414';
        ctx.fillRect(0, 0, bw, bh);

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

        // Tokens
        var sorted = state.tokens.slice().sort(function (a, b) {
          if (drag && drag.tokenId === a.id) return 1;
          if (drag && drag.tokenId === b.id) return -1;
          if (state.selectedTokenId === a.id) return 1;
          if (state.selectedTokenId === b.id) return -1;
          return 0;
        });

        for (var i = 0; i < sorted.length; i++) {
          var token = sorted[i];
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
          ctx.beginPath();
          ctx.arc(tcx, tcy + 2, rad, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,0,0,0.55)';
          ctx.fill();
          ctx.restore();

          ctx.save();
          ctx.beginPath();
          ctx.arc(tcx, tcy, rad, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          var tEntry = getImage(token.imageUrl, false);
          if (tEntry && tEntry.status === 'loaded') {
            ctx.drawImage(tEntry.img, tcx - rad, tcy - rad, rad * 2, rad * 2);
          } else {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(tcx - rad, tcy - rad, rad * 2, rad * 2);
            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 ' + Math.max(12, Math.round(rad * 0.72)) + 'px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            var initials = String(token.name || '?').split(/\s+/).slice(0, 2).map(function (p) { return (p[0] || '').toUpperCase(); }).join('');
            ctx.fillText(initials || '?', tcx, tcy);
          }
          ctx.restore();

          ctx.save();
          ctx.beginPath();
          ctx.arc(tcx, tcy, rad, 0, Math.PI * 2);
          ctx.strokeStyle = token.ringColor || '#d97706';
          ctx.lineWidth = Math.max(2.5, room.cellSize * 0.055);
          ctx.stroke();
          ctx.restore();

          if (token.number !== null && token.number !== undefined && token.number !== '') {
            var numText = String(token.number);
            var badgeFontSize = Math.max(10, Math.round(Math.min(14, rad * 0.42)));
            ctx.save();
            ctx.font = '700 ' + badgeFontSize + 'px "JetBrains Mono", monospace';
            var nw = ctx.measureText(numText).width;
            var badgeH = badgeFontSize + 6;
            var badgeW = Math.max(badgeH, nw + 10);
            var bx = tcx + rad * 0.72 - badgeW / 2;
            var by = tcy - rad * 0.72 - badgeH / 2;
            var br = badgeH / 2;
            ctx.beginPath();
            ctx.moveTo(bx + br, by);
            ctx.lineTo(bx + badgeW - br, by);
            ctx.arcTo(bx + badgeW, by, bx + badgeW, by + br, br);
            ctx.lineTo(bx + badgeW, by + badgeH - br);
            ctx.arcTo(bx + badgeW, by + badgeH, bx + badgeW - br, by + badgeH, br);
            ctx.lineTo(bx + br, by + badgeH);
            ctx.arcTo(bx, by + badgeH, bx, by + badgeH - br, br);
            ctx.lineTo(bx, by + br);
            ctx.arcTo(bx, by, bx + br, by, br);
            ctx.closePath();
            ctx.fillStyle = isLight ? '#181411' : '#0b0e14';
            ctx.fill();
            ctx.strokeStyle = token.ringColor || '#d97706';
            ctx.lineWidth = 1.75;
            ctx.stroke();
            ctx.fillStyle = '#f8fafc';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(numText, bx + badgeW / 2, by + badgeH / 2 + 0.5);
            ctx.restore();
          }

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

    function onPointerDown(e) {
      clearLongPress();
      if (e.button === 2 && state.role === 'dm' && options.onDmContextMenu) return;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}

      var info = computeCellAtClient(e.clientX, e.clientY);
      var hit = findTokenAtWorld(info.world.x, info.world.y);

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
          options.onDmContextMenu({ clientX: sx, clientY: sy, gridX: info.gridX, gridY: info.gridY, token: hit });
        }, 480);
      }

      var isPan = e.button === 1 || e.button === 2 || state.toolMode === 'pan' || e.shiftKey;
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
      if (state.role !== 'dm' || !options.onDmContextMenu) return;
      var info = computeCellAtClient(e.clientX, e.clientY);
      var hit = findTokenAtWorld(info.world.x, info.world.y);
      if (hit) options.onSelectToken(hit.id);
      options.onDmContextMenu({ clientX: e.clientX, clientY: e.clientY, gridX: info.gridX, gridY: info.gridY, token: hit });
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

    function onDragOver(e) {
      if (state.role !== 'dm' || !options.onDropNewToken) return;
      var types = e.dataTransfer ? Array.from(e.dataTransfer.types || []) : [];
      var ok = types.indexOf('application/x-vtt-token') !== -1 || Boolean(activeDragNewToken);
      if (!ok) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      var size = (activeDragNewToken && activeDragNewToken.sizeCells) || 1;
      var cell = computeDropCell(e.clientX, e.clientY, size);
      dropPreview = { gridX: cell.gridX, gridY: cell.gridY, sizeCells: size };
    }

    function onDragLeave() { dropPreview = null; }

    function onDrop(e) {
      dropPreview = null;
      if (state.role !== 'dm' || !options.onDropNewToken) return;
      var payload = activeDragNewToken;
      var raw = e.dataTransfer.getData('application/x-vtt-token') || e.dataTransfer.getData('text/plain');
      if (raw) {
        try {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.name && parsed.imageUrl) payload = parsed;
        } catch (err) {}
      }
      activeDragNewToken = null;
      if (!payload) return;
      e.preventDefault();
      var cell = computeDropCell(e.clientX, e.clientY, payload.sizeCells || 1);
      options.onDropNewToken(payload, cell.gridX, cell.gridY);
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('contextmenu', onContextMenu);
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
          getImage(state.room.bgImageUrl, true);
        }
        if (patch.tokens) {
          state.tokens = patch.tokens;
          state.tokens.forEach(function (t) { getImage(t.imageUrl, false); });
        }
        if (patch.activeTokenId !== undefined) state.activeTokenId = patch.activeTokenId;
        if (patch.selectedTokenId !== undefined) state.selectedTokenId = patch.selectedTokenId;
      },
      setToolMode: function (mode) { state.toolMode = mode; updateCursor(); },
      zoomBy: function (delta) {
        state.zoom = Math.max(0.3, Math.min(2.5, Number((state.zoom + delta).toFixed(2))));
        updateZoomLabel();
      },
      fitToViewport: fitToViewport,
      setActiveDragToken: function (payload) { activeDragNewToken = payload; },
      destroy: function () {
        destroyed = true;
        clearLongPress();
        cancelAnimationFrame(rafId);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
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
