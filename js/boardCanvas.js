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
      dmFogOpacity: typeof options.dmFogOpacity === 'number' ? options.dmFogOpacity : 0.4,
      showTokenNames: options.showTokenNames !== false,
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
    var activeMeasure = null;
    var measureConeAngle = 60;
    var measureBeamWidthUnits = 5;
    var measureBeamWidthCells = 1;
    var cancelMeasureAt = 0;
    var remoteMeasures = Object.create(null);
    var lastMeasureEmitAt = 0;
    var measureEmitTimer = null;
    var MEASURE_THROTTLE_MS = 40;
    var pings = [];
    var PING_DURATION = 2600;
    var PING_FOCUS_HOLD_MS = 450;
    var pendingPing = null;
    var panAnim = null;
    var longPressTimer = null;
    var longPressHold = null;
    var lastLongPressAt = 0;
    var rafId = 0;
    var destroyed = false;
    var lastAnimTimeMs = null;
    var layerAnimState = {
      underlay: { offsetX: 0, offsetY: 0, pattern: null, patternUrl: '', patternImg: null },
      overlay: { offsetX: 0, offsetY: 0, pattern: null, patternUrl: '', patternImg: null },
    };
    var playerViewports = Object.create(null);
    var playerViewportOrder = 0;
    var ctrlKeyHeld = false;
    var hoverViewportPlayerId = null;
    var isWatchingLocalViewport = false;
    var localViewportSeq = 0;
    var lastViewportEmitAt = 0;
    var lastViewportEmitKey = '';
    var viewportEmitTimer = null;
    var VIEWPORT_THROTTLE_MS = 35;
    var viewportCtrlSeq = 0;
    var viewportPanEmitTimer = null;
    var viewportPanPlayerId = null;
    var pendingViewportPanDx = 0;
    var pendingViewportPanDy = 0;
    var lastViewportPanEmitAt = 0;
    var VIEWPORT_PAN_THROTTLE_MS = 30;
    var lastAckedCtrlSeq = 0;

    function drawLayerAnimation(ctx, layerKey, animCfg, room, viewW, viewH, dt, clipBoardRect) {
      if (!animCfg || !animCfg.enabled || !animCfg.imageUrl) return;
      var alpha = Number(animCfg.opacity);
      if (!isFinite(alpha)) alpha = 1;
      alpha = Math.max(0, Math.min(1, alpha));
      if (alpha <= 0.001) return;
      var entry = getImage(animCfg.imageUrl, false);
      if (!entry || entry.status !== 'loaded' || !entry.img) return;
      var tw = entry.img.naturalWidth || entry.img.width || 0;
      var th = entry.img.naturalHeight || entry.img.height || 0;
      if (tw <= 0 || th <= 0) return;
      var st = layerAnimState[layerKey];
      if (!st) return;
      if (st.patternUrl !== animCfg.imageUrl || st.patternImg !== entry.img || !st.pattern) {
        try {
          st.pattern = ctx.createPattern(entry.img, 'repeat');
        } catch (e) {
          st.pattern = null;
        }
        st.patternUrl = animCfg.imageUrl;
        st.patternImg = entry.img;
      }
      if (!st.pattern) return;

      var scaleRaw = Number(animCfg.scale);
      var scale = (isFinite(scaleRaw) && scaleRaw > 0) ? Math.max(0.05, Math.min(10, scaleRaw)) : 1;
      var scaledTw = tw * scale;
      var scaledTh = th * scale;

      var speedPxPerSec = Math.max(0, Number(animCfg.speed) || 0);
      var dirRad = (Number(animCfg.direction) || 0) * Math.PI / 180;
      st.offsetX += Math.sin(dirRad) * speedPxPerSec * dt;
      st.offsetY += -Math.cos(dirRad) * speedPxPerSec * dt;

      var rotRad = (Number(animCfg.rotation) || 0) * Math.PI / 180;
      var cosNeg = Math.cos(-rotRad);
      var sinNeg = Math.sin(-rotRad);
      var lx = st.offsetX * cosNeg - st.offsetY * sinNeg;
      var ly = st.offsetX * sinNeg + st.offsetY * cosNeg;
      var modX = ((lx % scaledTw) + scaledTw) % scaledTw;
      var modY = ((ly % scaledTh) + scaledTh) % scaledTh;

      ctx.save();
      if (clipBoardRect) {
        ctx.beginPath();
        ctx.rect(clipBoardRect.x, clipBoardRect.y, clipBoardRect.w, clipBoardRect.h);
        ctx.clip();
      }
      ctx.globalAlpha = alpha;
      ctx.translate(viewW / 2, viewH / 2);
      if (rotRad) ctx.rotate(rotRad);
      ctx.translate(modX - scaledTw, modY - scaledTh);
      if (scale !== 1) ctx.scale(scale, scale);
      var halfDiag = Math.ceil(Math.hypot(viewW, viewH) / (2 * scale)) + Math.max(tw, th);
      ctx.fillStyle = st.pattern;
      ctx.fillRect(-halfDiag, -halfDiag, halfDiag * 2 + tw * 2, halfDiag * 2 + th * 2);
      ctx.restore();
    }
    var activeDragNewToken = null;
    var movingItem = null;
    var cancelMoveAt = 0;
    var rotatingItem = null;
    var cancelRotateAt = 0;
    var FOG_FADE_MS = 3000;
    var fogAnimMap = new Map();

    function evalFogAnimEntry(entry, nowMs) {
      if (!entry) return 0;
      if (!entry.startedAt || entry.duration <= 0) return entry.target;
      var elapsed = nowMs - entry.startedAt;
      if (elapsed >= entry.duration) return entry.target;
      if (elapsed <= 0) return entry.from;
      var t = elapsed / entry.duration;
      var eased = 0.5 - 0.5 * Math.cos(Math.PI * t);
      return entry.from + (entry.target - entry.from) * eased;
    }

    function seedFogAnimState(list) {
      fogAnimMap.clear();
      var items = Array.isArray(list) ? list : [];
      for (var i = 0; i < items.length; i++) {
        var fi = items[i];
        if (!fi || !fi.id) continue;
        var tgt = fi.active ? 1 : 0;
        fogAnimMap.set(fi.id, { from: tgt, target: tgt, startedAt: 0, duration: FOG_FADE_MS });
      }
    }

    function syncFogAnimState(nextList) {
      var nowMs = performance.now();
      var items = Array.isArray(nextList) ? nextList : [];
      var activeIds = Object.create(null);
      for (var i = 0; i < items.length; i++) {
        var fi = items[i];
        if (!fi || !fi.id) continue;
        activeIds[fi.id] = true;
        var nextTarget = fi.active ? 1 : 0;
        var existing = fogAnimMap.get(fi.id);
        if (existing) {
          if (existing.target !== nextTarget) {
            var curVal = evalFogAnimEntry(existing, nowMs);
            var delta = Math.abs(nextTarget - curVal);
            fogAnimMap.set(fi.id, {
              from: curVal,
              target: nextTarget,
              startedAt: nowMs,
              duration: delta > 0.001 ? Math.round(FOG_FADE_MS * delta) : FOG_FADE_MS,
            });
          }
        } else if (fi.active) {
          fogAnimMap.set(fi.id, { from: 0, target: 1, startedAt: nowMs, duration: FOG_FADE_MS });
        } else {
          fogAnimMap.set(fi.id, { from: 0, target: 0, startedAt: 0, duration: FOG_FADE_MS });
        }
      }
      fogAnimMap.forEach(function (_val, key) {
        if (!activeIds[key]) fogAnimMap.delete(key);
      });
    }

    function getFogItemFactor(fi, nowMs) {
      if (!fi) return 0;
      if (!fi.id) return fi.active ? 1 : 0;
      var entry = fogAnimMap.get(fi.id);
      if (!entry) return fi.active ? 1 : 0;
      return Math.max(0, Math.min(1, evalFogAnimEntry(entry, nowMs)));
    }

    seedFogAnimState(state.fogItems);

    function normalizeRotation(val) {
      if (M && typeof M.normalizeRotation === 'function') return M.normalizeRotation(val);
      var n = Number(val);
      if (!isFinite(n)) return 0;
      n = ((n % 360) + 360) % 360;
      if (Math.abs(n - 360) < 0.001) return 0;
      return Math.round(n * 100) / 100;
    }

    function normalizeOpacity(val) {
      if (M && typeof M.normalizeOpacity === 'function') return M.normalizeOpacity(val);
      if (val === undefined || val === null || String(val).trim() === '') return 1;
      var n = Number(val);
      if (!isFinite(n)) return 1;
      return Math.max(0, Math.min(1, Math.round(n * 10000) / 10000));
    }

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
      panAnim = null;
      state.zoom = Math.max(0.35, Math.min(1.6, Math.min(availW / bw, availH / bh)));
      state.panX = (rect.width - bw * state.zoom) / 2;
      state.panY = (rect.height - bh * state.zoom) / 2;
      updateZoomLabel();
      emitLocalViewport(true);
    }

    function centerOnWorldCoords(worldCX, worldCY, obstacles, animateMs) {
      var rect = container.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return false;
      var clearLeft = rect.left;
      var clearRight = rect.right;
      var clearTop = rect.top;
      var clearBottom = rect.bottom;
      if (obstacles && obstacles.length) {
        for (var oi = 0; oi < obstacles.length; oi++) {
          var ob = obstacles[oi];
          if (!ob || ob.right <= clearLeft || ob.left >= clearRight || ob.bottom <= clearTop || ob.top >= clearBottom) {
            continue;
          }
          var obH = ob.bottom - ob.top;
          var overlapX = Math.min(clearRight, ob.right) - Math.max(clearLeft, ob.left);
          var overlapY = Math.min(clearBottom, ob.bottom) - Math.max(clearTop, ob.top);
          if (overlapY >= overlapX || obH >= (rect.height * 0.5)) {
            var obMidX = (ob.left + ob.right) / 2;
            if (obMidX <= (clearLeft + clearRight) / 2) {
              clearLeft = Math.max(clearLeft, ob.right);
            } else {
              clearRight = Math.min(clearRight, ob.left);
            }
          } else {
            var obMidY = (ob.top + ob.bottom) / 2;
            if (obMidY <= (clearTop + clearBottom) / 2) {
              clearTop = Math.max(clearTop, ob.bottom);
            } else {
              clearBottom = Math.min(clearBottom, ob.top);
            }
          }
        }
      }
      var targetX = clearRight > clearLeft ? ((clearLeft + clearRight) / 2 - rect.left) : (rect.width / 2);
      var targetY = clearBottom > clearTop ? ((clearTop + clearBottom) / 2 - rect.top) : (rect.height / 2);
      var nextPanX = targetX - worldCX * state.zoom;
      var nextPanY = targetY - worldCY * state.zoom;
      if (animateMs && animateMs > 0) {
        panAnim = {
          fromX: state.panX,
          fromY: state.panY,
          toX: nextPanX,
          toY: nextPanY,
          startedAt: performance.now(),
          duration: animateMs,
        };
      } else {
        panAnim = null;
        state.panX = nextPanX;
        state.panY = nextPanY;
        emitLocalViewport(true);
      }
      return true;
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

    function isOutsideBoard(gx, gy, w, h, room) {
      var r = room || state.room;
      var cw = Math.max(1, Number(w) || 1);
      var ch = Math.max(1, Number(h) || 1);
      return (gx + cw <= 0) || (gx >= r.gridCols) || (gy + ch <= 0) || (gy >= r.gridRows);
    }

    function cellInFogRect(gx, gy, r) {
      return gx >= r.x1 && gx <= r.x2 && gy >= r.y1 && gy <= r.y2;
    }

    function getFogRectBounds(rr, room) {
      var cs = room.cellSize;
      var extRaw = Number(room.fogExtend);
      var ext = (isFinite(extRaw) && extRaw > 0) ? Math.min(4, Math.round(extRaw * 100) / 100) : 0;
      var maxW = room.gridCols * cs;
      var maxH = room.gridRows * cs;
      var left = Math.max(0, (rr.x1 - ext) * cs);
      var top = Math.max(0, (rr.y1 - ext) * cs);
      var right = Math.min(maxW, (rr.x2 + 1 + ext) * cs);
      var bottom = Math.min(maxH, (rr.y2 + 1 + ext) * cs);
      return {
        x: left,
        y: top,
        w: Math.max(0, right - left),
        h: Math.max(0, bottom - top),
      };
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

    function getCellFogFactor(gx, gy, nowMs) {
      var list = state.fogItems || [];
      var maxFactor = 0;
      for (var i = 0; i < list.length; i++) {
        var fi = list[i];
        var f = getFogItemFactor(fi, nowMs);
        if (f <= maxFactor) continue;
        var rects = fi.rects || [];
        for (var j = 0; j < rects.length; j++) {
          if (cellInFogRect(gx, gy, rects[j])) {
            maxFactor = f;
            break;
          }
        }
        if (maxFactor >= 0.999) return 1;
      }
      return maxFactor;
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

    function isTokenFullyUnderSolidFog(token, nowMs) {
      var sz = Math.max(1, token.sizeCells || 1);
      for (var dx = 0; dx < sz; dx++) {
        for (var dy = 0; dy < sz; dy++) {
          if (getCellFogFactor(token.gridX + dx, token.gridY + dy, nowMs) < 0.98) return false;
        }
      }
      return true;
    }

    function isTokenCenterUnderSolidFog(token, nowMs) {
      var sz = Math.max(1, token.sizeCells || 1);
      var cx = Math.floor(token.gridX + sz / 2);
      var cy = Math.floor(token.gridY + sz / 2);
      return getCellFogFactor(cx, cy, nowMs) >= 0.98;
    }

    function isHiddenEnemyForPlayer(token) {
      if (state.role === 'dm' || !token) return false;
      if (token.tokenType !== 'enemy') return false;
      var condIds = C.normalizeConditions ? C.normalizeConditions(token.conditions) : [];
      return condIds.indexOf('invisible') !== -1;
    }

    function findTokensAtWorld(wx, wy) {
      if (isPlayerFogEnforced()) {
        var cellX = Math.floor(wx / state.room.cellSize);
        var cellY = Math.floor(wy / state.room.cellSize);
        if (isCellUnderActiveFog(cellX, cellY)) return [];
      }
      var hits = [];
      for (var i = state.tokens.length - 1; i >= 0; i--) {
        var t = state.tokens[i];
        if (isHiddenEnemyForPlayer(t)) continue;
        if (isPlayerFogEnforced() && isTokenFullyUnderActiveFog(t)) continue;
        var span = t.sizeCells * state.room.cellSize;
        var x0 = t.gridX * state.room.cellSize;
        var y0 = t.gridY * state.room.cellSize;
        if (wx >= x0 && wx <= x0 + span && wy >= y0 && wy <= y0 + span) hits.push(t);
      }
      return hits;
    }

    function findTokenAtWorld(wx, wy) {
      return findTokensAtWorld(wx, wy)[0] || null;
    }

    function findItemsAtWorld(wx, wy) {
      var list = state.items || [];
      var hits = [];
      for (var pass = 0; pass < 2; pass++) {
        var targetLayer = pass === 0 ? 'sky' : 'floor';
        for (var i = list.length - 1; i >= 0; i--) {
          var it = list[i];
          if ((it.layer || 'floor') !== targetLayer) continue;
          var w = (it.widthCells || 1) * state.room.cellSize;
          var h = (it.heightCells || 1) * state.room.cellSize;
          var cx = it.gridX * state.room.cellSize + w / 2;
          var cy = it.gridY * state.room.cellSize + h / 2;
          var rot = normalizeRotation(it.rotation || 0);
          var dx = wx - cx;
          var dy = wy - cy;
          if (rot) {
            var rad = -rot * Math.PI / 180;
            var cos = Math.cos(rad);
            var sin = Math.sin(rad);
            var rx = dx * cos - dy * sin;
            var ry = dx * sin + dy * cos;
            dx = rx;
            dy = ry;
          }
          if (Math.abs(dx) <= w / 2 && Math.abs(dy) <= h / 2) hits.push(it);
        }
      }
      return hits;
    }

    function findItemAtWorld(wx, wy) {
      return findItemsAtWorld(wx, wy)[0] || null;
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

    function drawMapItem(ctx, it, cellSize, isSelected, overrideRotation) {
      var x = it.gridX * cellSize;
      var y = it.gridY * cellSize;
      var w = (it.widthCells || 1) * cellSize;
      var h = (it.heightCells || 1) * cellSize;
      var cx = x + w / 2;
      var cy = y + h / 2;
      var rot = normalizeRotation(overrideRotation !== undefined ? overrideRotation : (it.rotation || 0));
      var op = normalizeOpacity(it.opacity);
      var entry = getImage(it.imageUrl, false);
      ctx.save();
      ctx.translate(cx, cy);
      if (rot) ctx.rotate(rot * Math.PI / 180);
      if (op < 1) {
        ctx.save();
        ctx.globalAlpha = ctx.globalAlpha * op;
      }
      if (entry && entry.status === 'loaded') {
        ctx.drawImage(entry.img, -w / 2, -h / 2, w, h);
      } else {
        ctx.fillStyle = it.layer === 'sky' ? 'rgba(56,189,248,0.22)' : 'rgba(245,158,11,0.18)';
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.strokeStyle = it.layer === 'sky' ? 'rgba(56,189,248,0.7)' : 'rgba(245,158,11,0.6)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-w / 2, -h / 2, w, h);
        if (it.name) {
          ctx.fillStyle = '#f8fafc';
          ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(it.name, 0, 0, Math.max(12, w - 8));
        }
      }
      if (op < 1) ctx.restore();
      if (isSelected) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5 / state.zoom;
        ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
        ctx.strokeRect(-w / 2, -h / 2, w, h);
      } else if (state.role === 'dm' && isOutsideBoard(it.gridX, it.gridY, it.widthCells || 1, it.heightCells || 1)) {
        ctx.strokeStyle = 'rgba(148,163,184,0.75)';
        ctx.lineWidth = 1.5 / state.zoom;
        ctx.setLineDash([5 / state.zoom, 4 / state.zoom]);
        ctx.strokeRect(-w / 2, -h / 2, w, h);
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

    function clearPendingPing() {
      if (pendingPing && pendingPing.timer) {
        clearTimeout(pendingPing.timer);
      }
      pendingPing = null;
    }

    function computeCellAtClient(cx, cy) {
      var w = clientToWorld(cx, cy);
      var rawX = Math.floor(w.x / state.room.cellSize);
      var rawY = Math.floor(w.y / state.room.cellSize);
      return {
        world: w,
        rawGridX: rawX,
        rawGridY: rawY,
        gridX: Math.max(0, Math.min(Math.max(0, state.room.gridCols - 1), rawX)),
        gridY: Math.max(0, Math.min(Math.max(0, state.room.gridRows - 1), rawY)),
      };
    }

    function computeDropCell(cx, cy, sizeCells) {
      var w = clientToWorld(cx, cy);
      var gx = Math.floor(w.x / state.room.cellSize - (sizeCells - 1) / 2);
      var gy = Math.floor(w.y / state.room.cellSize - (sizeCells - 1) / 2);
      if (state.role === 'dm') {
        return {
          gridX: Math.max(-50, Math.min(state.room.gridCols + 50, gx)),
          gridY: Math.max(-50, Math.min(state.room.gridRows + 50, gy)),
        };
      }
      var maxX = Math.max(0, state.room.gridCols - sizeCells);
      var maxY = Math.max(0, state.room.gridRows - sizeCells);
      return {
        gridX: Math.max(0, Math.min(maxX, gx)),
        gridY: Math.max(0, Math.min(maxY, gy)),
      };
    }

    function isDrawTool(mode) {
      return mode === 'line' || mode === 'circle' || mode === 'rect';
    }

    function measureToolKind(mode) {
      if (mode === 'measure-line') return 'line';
      if (mode === 'measure-circle') return 'circle';
      if (mode === 'measure-cone') return 'cone';
      if (mode === 'measure-beam') return 'beam';
      return null;
    }

    function isMeasureTool(mode) {
      return measureToolKind(mode) !== null;
    }

    function getBeamWidthCells() {
      if (measureBeamWidthCells > 0) return measureBeamWidthCells;
      var ups = (M && M.normalizeUnitsPerSquare) ? M.normalizeUnitsPerSquare(state.room && state.room.unitsPerSquare) : 5;
      return Math.max(0.05, measureBeamWidthUnits / ups);
    }

    function normalizeConeAngle(val) {
      var n = Number(val);
      if (!isFinite(n)) return 60;
      n = Math.max(1, Math.min(359, n));
      return Math.round(n * 10) / 10;
    }

    function findSnapTokenCenter(wx, wy) {
      var hits = findTokensAtWorld(wx, wy);
      for (var i = 0; i < hits.length; i++) {
        var t = hits[i];
        var span = Math.max(1, Number(t.sizeCells) || 1);
        if (state.role !== 'dm' && isOutsideBoard(t.gridX, t.gridY, span, span, state.room)) {
          continue;
        }
        return {
          x: t.gridX + span / 2,
          y: t.gridY + span / 2,
          tokenId: t.id,
          sizeCells: span,
        };
      }
      return null;
    }

    function formatMeasureDistance(distGridUnits, room, showLiveSuffix) {
      var ups = (M && M.normalizeUnitsPerSquare)
        ? M.normalizeUnitsPerSquare(room && room.unitsPerSquare)
        : (Number(room && room.unitsPerSquare) > 0 ? Number(room.unitsPerSquare) : 5);
      var unit = (M && M.normalizeUnitType)
        ? M.normalizeUnitType(room && room.unitType)
        : String((room && room.unitType) || '').trim();
      var distUnits = Math.max(0, Number(distGridUnits) || 0) * ups;
      var formatted = (Math.round(distUnits * 10) / 10).toFixed(1);
      if (unit) formatted += ' ' + unit;
      if (showLiveSuffix) formatted += ' · Live';
      return formatted;
    }

    function updateDirectedMeasureOriginForCursor(m, cursorX, cursorY) {
      m.x2 = cursorX;
      m.y2 = cursorY;
      if ((m.kind !== 'cone' && m.kind !== 'beam') || !(m.anchorRadiusCells > 0)) {
        m.coneCollapsed = false;
        m.beamCollapsed = false;
        return;
      }
      var dx = cursorX - m.anchorX;
      var dy = cursorY - m.anchorY;
      var dist = Math.hypot(dx, dy);
      if (dist > 1e-6) {
        var theta = Math.atan2(dy, dx);
        m.x1 = m.anchorX + Math.cos(theta) * m.anchorRadiusCells;
        m.y1 = m.anchorY + Math.sin(theta) * m.anchorRadiusCells;
      }
      var isCollapsed = dist <= m.anchorRadiusCells;
      if (m.kind === 'cone') m.coneCollapsed = isCollapsed;
      if (m.kind === 'beam') m.beamCollapsed = isCollapsed;
    }

    function flushMeasureEmit() {
      if (measureEmitTimer) {
        clearTimeout(measureEmitTimer);
        measureEmitTimer = null;
      }
      if (!activeMeasure || !activeMeasure.shared || !options.onMeasureUpdate) return;
      lastMeasureEmitAt = performance.now();
      var collapsed = (activeMeasure.kind === 'cone' && Boolean(activeMeasure.coneCollapsed)) ||
                      (activeMeasure.kind === 'beam' && Boolean(activeMeasure.beamCollapsed));
      options.onMeasureUpdate({
        kind: activeMeasure.kind,
        x1: activeMeasure.x1,
        y1: activeMeasure.y1,
        x2: collapsed ? activeMeasure.x1 : activeMeasure.x2,
        y2: collapsed ? activeMeasure.y1 : activeMeasure.y2,
        offsetCells: activeMeasure.kind === 'circle' ? (activeMeasure.offsetCells || 0) : 0,
        coneAngle: activeMeasure.kind === 'cone' ? normalizeConeAngle(activeMeasure.coneAngle) : 0,
        beamWidthCells: activeMeasure.kind === 'beam' ? Math.max(0.05, Number(activeMeasure.beamWidthCells) || 1) : 0,
      });
    }

    function emitMeasureUpdate(force) {
      if (!activeMeasure || !activeMeasure.shared || !options.onMeasureUpdate) return;
      if (force) {
        flushMeasureEmit();
        return;
      }
      var elapsed = performance.now() - lastMeasureEmitAt;
      if (elapsed >= MEASURE_THROTTLE_MS) {
        flushMeasureEmit();
      } else if (!measureEmitTimer) {
        measureEmitTimer = setTimeout(flushMeasureEmit, MEASURE_THROTTLE_MS - elapsed);
      }
    }

    function clearActiveMeasure(emitClear) {
      if (measureEmitTimer) {
        clearTimeout(measureEmitTimer);
        measureEmitTimer = null;
      }
      if (!activeMeasure) return false;
      var wasShared = Boolean(activeMeasure.shared);
      activeMeasure = null;
      if (emitClear && wasShared && options.onMeasureClear) {
        options.onMeasureClear();
      }
      updateCursor();
      return true;
    }

    function drawRoundedRectPath(ctx, x, y, w, h, r) {
      var cr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + cr, y);
      ctx.lineTo(x + w - cr, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + cr);
      ctx.lineTo(x + w, y + h - cr);
      ctx.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
      ctx.lineTo(x + cr, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - cr);
      ctx.lineTo(x, y + cr);
      ctx.quadraticCurveTo(x, y, x + cr, y);
      ctx.closePath();
    }

    function drawMeasureOnCtx(ctx, m, room, isLocal) {
      if (!m || !room) return;
      var cs = room.cellSize;
      var x1 = m.x1 * cs;
      var y1 = m.y1 * cs;
      var x2 = m.x2 * cs;
      var y2 = m.y2 * cs;
      var dxGrid = m.x2 - m.x1;
      var dyGrid = m.y2 - m.y1;
      var distGrid = Math.hypot(dxGrid, dyGrid);
      var radiusPx = distGrid * cs;
      var invZ = Math.max(0.45, Math.min(2.4, 1 / (state.zoom || 1)));
      var color = m.color || '#f59e0b';
      var strokeW = Math.max(1.8, 2.6 * invZ);

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (m.kind === 'circle') {
        if (radiusPx > 0.5) {
          ctx.beginPath();
          ctx.arc(x1, y1, radiusPx, 0, Math.PI * 2);
          ctx.globalAlpha = 0.16;
          ctx.fillStyle = color;
          ctx.fill();

          ctx.globalAlpha = 0.65;
          ctx.strokeStyle = 'rgba(0,0,0,0.85)';
          ctx.lineWidth = strokeW + 2.2 * invZ;
          ctx.stroke();

          ctx.globalAlpha = 0.94;
          ctx.strokeStyle = color;
          ctx.lineWidth = strokeW;
          ctx.stroke();

          // Subtle dashed radius guide line from center to cursor
          ctx.save();
          ctx.setLineDash([6 * invZ, 5 * invZ]);
          ctx.globalAlpha = 0.5;
          ctx.strokeStyle = 'rgba(0,0,0,0.8)';
          ctx.lineWidth = Math.max(1.2, 1.5 * invZ) + 1.8 * invZ;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.globalAlpha = 0.78;
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1.2, 1.5 * invZ);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.restore();
        }
      } else if (m.kind === 'cone') {
        if (!m.coneCollapsed && radiusPx > 0.5) {
          var coneDeg = normalizeConeAngle(m.coneAngle);
          var halfRad = (coneDeg * Math.PI) / 360;
          var centerRad = Math.atan2(y2 - y1, x2 - x1);
          var startRad = centerRad - halfRad;
          var endRad = centerRad + halfRad;

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.arc(x1, y1, radiusPx, startRad, endRad, false);
          ctx.closePath();

          ctx.globalAlpha = 0.16;
          ctx.fillStyle = color;
          ctx.fill();

          ctx.globalAlpha = 0.65;
          ctx.strokeStyle = 'rgba(0,0,0,0.85)';
          ctx.lineWidth = strokeW + 2.2 * invZ;
          ctx.stroke();

          ctx.globalAlpha = 0.94;
          ctx.strokeStyle = color;
          ctx.lineWidth = strokeW;
          ctx.stroke();

          // Subtle dashed centerline guide from apex to arc midpoint
          ctx.save();
          ctx.setLineDash([6 * invZ, 5 * invZ]);
          ctx.globalAlpha = 0.5;
          ctx.strokeStyle = 'rgba(0,0,0,0.8)';
          ctx.lineWidth = Math.max(1.2, 1.5 * invZ) + 1.8 * invZ;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.globalAlpha = 0.78;
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1.2, 1.5 * invZ);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.restore();
        }
      } else if (m.kind === 'beam') {
        if (!m.beamCollapsed && radiusPx > 0.5) {
          var bwCells = Math.max(0.05, Number(m.beamWidthCells) || 1);
          var halfWPx = (bwCells * cs) / 2;
          var bdx = x2 - x1;
          var bdy = y2 - y1;
          var bLen = Math.hypot(bdx, bdy);
          if (bLen > 0.1) {
            var nx = -bdy / bLen;
            var ny = bdx / bLen;
            var c1x = x1 + nx * halfWPx;
            var c1y = y1 + ny * halfWPx;
            var c2x = x2 + nx * halfWPx;
            var c2y = y2 + ny * halfWPx;
            var c3x = x2 - nx * halfWPx;
            var c3y = y2 - ny * halfWPx;
            var c4x = x1 - nx * halfWPx;
            var c4y = y1 - ny * halfWPx;

            ctx.beginPath();
            ctx.moveTo(c1x, c1y);
            ctx.lineTo(c2x, c2y);
            ctx.lineTo(c3x, c3y);
            ctx.lineTo(c4x, c4y);
            ctx.closePath();

            ctx.globalAlpha = 0.16;
            ctx.fillStyle = color;
            ctx.fill();

            ctx.globalAlpha = 0.65;
            ctx.strokeStyle = 'rgba(0,0,0,0.85)';
            ctx.lineWidth = strokeW + 2.2 * invZ;
            ctx.stroke();

            ctx.globalAlpha = 0.94;
            ctx.strokeStyle = color;
            ctx.lineWidth = strokeW;
            ctx.stroke();
          }
        }
      } else {
        if (radiusPx > 0.5) {
          ctx.globalAlpha = 0.7;
          ctx.strokeStyle = 'rgba(0,0,0,0.85)';
          ctx.lineWidth = strokeW + 2.6 * invZ;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.globalAlpha = 0.96;
          ctx.strokeStyle = color;
          ctx.lineWidth = strokeW;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }

      // Origin anchor dot
      var originR = 4.6 * invZ;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(x1, y1, originR + 1.6 * invZ, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x1, y1, originR, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 1.4 * invZ;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Cursor endpoint dot
      var isCollapsedDirected = (m.kind === 'cone' && Boolean(m.coneCollapsed)) ||
                                (m.kind === 'beam' && Boolean(m.beamCollapsed));
      if (!isCollapsedDirected && radiusPx > 1.5) {
        var endR = 3.2 * invZ;
        ctx.beginPath();
        ctx.arc(x2, y2, endR + 1.2 * invZ, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x2, y2, endR, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }

      // Crisp distance label pill near cursor tip
      var offsetGrid = (m.kind === 'circle' && Number(m.offsetCells) > 0) ? Number(m.offsetCells) : 0;
      var displayDistGrid = isCollapsedDirected ? 0 : Math.max(0, distGrid - offsetGrid);
      var label = formatMeasureDistance(displayDistGrid, room, Boolean(isLocal && m.shared));
      var fontSize = 12 * invZ;
      var padX = 8 * invZ;
      var pillH = 22 * invZ;
      ctx.font = '700 ' + fontSize + 'px "JetBrains Mono", monospace';
      var textW = ctx.measureText(label).width;
      var pillW = textW + padX * 2;
      var lx = x2 + 14 * invZ;
      var ly = y2 - pillH - 10 * invZ;

      ctx.globalAlpha = 1;
      drawRoundedRectPath(ctx, lx, ly, pillW, pillH, 5 * invZ);
      ctx.fillStyle = 'rgba(11,14,20,0.92)';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5 * invZ;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, lx + pillW / 2, ly + pillH / 2 + 0.5 * invZ);

      ctx.restore();
    }

    function distPointToSegment(px, py, ax, ay, bx, by) {
      var abx = bx - ax;
      var aby = by - ay;
      var lenSq = abx * abx + aby * aby;
      if (lenSq <= 1e-12) return Math.hypot(px - ax, py - ay);
      var t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
      var qx = ax + t * abx;
      var qy = ay + t * aby;
      return Math.hypot(px - qx, py - qy);
    }

    function isTokenAffectedByMeasure(token, m) {
      if (!token || !m) return false;
      if (m.kind !== 'circle' && m.kind !== 'cone' && m.kind !== 'beam') return false;
      if (m.kind === 'cone' && m.coneCollapsed) return false;
      if (m.kind === 'beam' && m.beamCollapsed) return false;
      var r = Math.hypot(m.x2 - m.x1, m.y2 - m.y1);
      if (r <= 1e-4) return false;
      var span = Math.max(1, Number(token.sizeCells) || 1);
      var px = token.gridX + span / 2;
      var py = token.gridY + span / 2;
      var rTok = span / 2;
      var eps = 1e-6;
      if (m.kind === 'circle') {
        return Math.hypot(px - m.x1, py - m.y1) < r + rTok - eps;
      }
      if (m.kind === 'beam') {
        var bwCells = Math.max(0.05, Number(m.beamWidthCells) || 1);
        var halfW = bwCells / 2;
        var bdx = m.x2 - m.x1;
        var bdy = m.y2 - m.y1;
        var bLen = Math.hypot(bdx, bdy);
        if (bLen <= 1e-4) return false;
        var uX = bdx / bLen;
        var uY = bdy / bLen;
        var vX = -uY;
        var vY = uX;
        var wx = px - m.x1;
        var wy = py - m.y1;
        var uProj = wx * uX + wy * uY;
        var vProj = wx * vX + wy * vY;
        var qU = Math.max(0, Math.min(bLen, uProj));
        var qV = Math.max(-halfW, Math.min(halfW, vProj));
        var dDist = Math.hypot(uProj - qU, vProj - qV);
        return dDist < rTok - eps;
      }
      var vx = px - m.x1;
      var vy = py - m.y1;
      var d = Math.hypot(vx, vy);
      if (d < rTok - eps) return true;
      var centerRad = Math.atan2(m.y2 - m.y1, m.x2 - m.x1);
      var halfRad = (normalizeConeAngle(m.coneAngle) * Math.PI) / 360;
      var delta = Math.atan2(vy, vx) - centerRad;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      if (Math.abs(delta) <= halfRad) {
        return d < r + rTok - eps;
      }
      var b1x = m.x1 + Math.cos(centerRad - halfRad) * r;
      var b1y = m.y1 + Math.sin(centerRad - halfRad) * r;
      var b2x = m.x1 + Math.cos(centerRad + halfRad) * r;
      var b2y = m.y1 + Math.sin(centerRad + halfRad) * r;
      var dEdge = Math.min(
        distPointToSegment(px, py, m.x1, m.y1, b1x, b1y),
        distPointToSegment(px, py, m.x1, m.y1, b2x, b2y)
      );
      return dEdge < rTok - eps;
    }

    function drawMeasureTokenHighlights(ctx, measures, room, nowFog, playerFogOn) {
      if (!measures || !measures.length || !state.tokens || !state.tokens.length) return;
      var invZ = Math.max(0.45, Math.min(2.4, 1 / (state.zoom || 1)));
      var strokeW = Math.max(2, 2.6 * invZ);
      var marked = Object.create(null);
      ctx.save();
      for (var mi = 0; mi < measures.length; mi++) {
        var m = measures[mi];
        if (!m || (m.kind !== 'circle' && m.kind !== 'cone' && m.kind !== 'beam')) continue;
        for (var ti = 0; ti < state.tokens.length; ti++) {
          var token = state.tokens[ti];
          if (!token || marked[token.id]) continue;
          var spanCells = Math.max(1, Number(token.sizeCells) || 1);
          if (state.role !== 'dm' && isOutsideBoard(token.gridX, token.gridY, spanCells, spanCells, room)) continue;
          if (isHiddenEnemyForPlayer(token)) continue;
          if (playerFogOn && isTokenFullyUnderSolidFog(token, nowFog)) continue;
          if (!isTokenAffectedByMeasure(token, m)) continue;
          marked[token.id] = true;
          var spanPx = spanCells * room.cellSize;
          var tcx = token.gridX * room.cellSize + spanPx / 2;
          var tcy = token.gridY * room.cellSize + spanPx / 2;
          var rad = spanPx * 0.41;
          ctx.beginPath();
          ctx.arc(tcx, tcy, rad, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.36)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.92)';
          ctx.lineWidth = strokeW;
          ctx.stroke();
        }
      }
      ctx.restore();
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

    function hexToRgbTuple(hex) {
      var s = String(hex || '').trim().replace(/^#/, '');
      if (s.length === 3) {
        s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
      }
      if (!/^[0-9a-fA-F]{6}$/.test(s)) return [59, 130, 246];
      return [
        parseInt(s.slice(0, 2), 16),
        parseInt(s.slice(2, 4), 16),
        parseInt(s.slice(4, 6), 16),
      ];
    }

    function getContrastTextColor(hex) {
      var rgb = hexToRgbTuple(hex);
      var lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
      return lum > 0.62 ? '#0b1220' : '#f8fafc';
    }

    function getClearViewportBounds() {
      var cRect = canvas.getBoundingClientRect();
      if (!cRect || cRect.width <= 0 || cRect.height <= 0) {
        return { visible: false, x1: 0, y1: 0, x2: 0, y2: 0, zoom: state.zoom };
      }
      var clearLeft = cRect.left;
      var clearRight = cRect.right;
      var clearTop = cRect.top;
      var clearBottom = cRect.bottom;
      var isFs = typeof options.getIsFullscreen === 'function' ? Boolean(options.getIsFullscreen()) : false;
      if (!isFs) {
        var hdr = document.querySelector('.room-header');
        if (hdr) {
          var hr = hdr.getBoundingClientRect();
          if (hr.height > 0 && hr.bottom > clearTop && hr.top < clearBottom) {
            clearTop = Math.max(clearTop, hr.bottom);
          }
        }
      }
      var obstacles = typeof options.getObstacles === 'function' ? options.getObstacles() : null;
      if (obstacles && obstacles.length) {
        for (var oi = 0; oi < obstacles.length; oi++) {
          var ob = obstacles[oi];
          if (!ob || ob.right <= clearLeft || ob.left >= clearRight || ob.bottom <= clearTop || ob.top >= clearBottom) {
            continue;
          }
          var obH = ob.bottom - ob.top;
          var overlapX = Math.min(clearRight, ob.right) - Math.max(clearLeft, ob.left);
          var overlapY = Math.min(clearBottom, ob.bottom) - Math.max(clearTop, ob.top);
          if (overlapY >= overlapX || obH >= (cRect.height * 0.5)) {
            var obMidX = (ob.left + ob.right) / 2;
            if (obMidX <= (clearLeft + clearRight) / 2) {
              clearLeft = Math.max(clearLeft, ob.right);
            } else {
              clearRight = Math.min(clearRight, ob.left);
            }
          } else {
            var obMidY = (ob.top + ob.bottom) / 2;
            if (obMidY <= (clearTop + clearBottom) / 2) {
              clearTop = Math.max(clearTop, ob.bottom);
            } else {
              clearBottom = Math.min(clearBottom, ob.top);
            }
          }
        }
      }
      if (clearRight - clearLeft < 8 || clearBottom - clearTop < 8) {
        return { visible: false, x1: 0, y1: 0, x2: 0, y2: 0, zoom: state.zoom, isFullscreen: isFs };
      }
      var x1 = (clearLeft - cRect.left - state.panX) / state.zoom;
      var y1 = (clearTop - cRect.top - state.panY) / state.zoom;
      var x2 = (clearRight - cRect.left - state.panX) / state.zoom;
      var y2 = (clearBottom - cRect.top - state.panY) / state.zoom;
      return {
        visible: true,
        x1: Math.round(x1 * 10) / 10,
        y1: Math.round(y1 * 10) / 10,
        x2: Math.round(x2 * 10) / 10,
        y2: Math.round(y2 * 10) / 10,
        zoom: Math.round(state.zoom * 1000) / 1000,
        isFullscreen: isFs,
      };
    }

    function sendLocalViewportNow(ackCtrlSeq, force) {
      if (!isWatchingLocalViewport || !options.onViewportReport || destroyed) return;
      var bounds = getClearViewportBounds();
      var key = [
        bounds.visible ? 1 : 0,
        bounds.isFullscreen ? 1 : 0,
        Math.round(bounds.x1),
        Math.round(bounds.y1),
        Math.round(bounds.x2),
        Math.round(bounds.y2),
        Math.round(bounds.zoom * 1000),
      ].join('|');
      if (!force && !ackCtrlSeq && key === lastViewportEmitKey) return;
      lastViewportEmitKey = key;
      lastViewportEmitAt = performance.now();
      localViewportSeq += 1;
      var effectiveAck = ackCtrlSeq || lastAckedCtrlSeq || 0;
      if (effectiveAck > lastAckedCtrlSeq) lastAckedCtrlSeq = effectiveAck;
      options.onViewportReport({
        x1: bounds.x1,
        y1: bounds.y1,
        x2: bounds.x2,
        y2: bounds.y2,
        zoom: bounds.zoom,
        visible: bounds.visible,
        isFullscreen: bounds.isFullscreen,
        seq: localViewportSeq,
        ackCtrlSeq: effectiveAck,
      });
    }

    function emitLocalViewport(immediate, ackCtrlSeq) {
      if (!isWatchingLocalViewport || !options.onViewportReport || destroyed) return;
      if (immediate) {
        if (viewportEmitTimer) {
          clearTimeout(viewportEmitTimer);
          viewportEmitTimer = null;
        }
        sendLocalViewportNow(ackCtrlSeq, Boolean(ackCtrlSeq));
        return;
      }
      var now = performance.now();
      var elapsed = now - lastViewportEmitAt;
      if (elapsed >= VIEWPORT_THROTTLE_MS) {
        if (viewportEmitTimer) {
          clearTimeout(viewportEmitTimer);
          viewportEmitTimer = null;
        }
        sendLocalViewportNow(0, false);
      } else if (!viewportEmitTimer) {
        viewportEmitTimer = setTimeout(function () {
          viewportEmitTimer = null;
          sendLocalViewportNow(0, false);
        }, Math.max(8, VIEWPORT_THROTTLE_MS - elapsed));
      }
    }

    function flushViewportPanControl(immediate) {
      if (!options.onControlPlayerViewport || !viewportPanPlayerId) {
        pendingViewportPanDx = 0;
        pendingViewportPanDy = 0;
        return;
      }
      if (Math.abs(pendingViewportPanDx) < 0.01 && Math.abs(pendingViewportPanDy) < 0.01) return;
      function sendNow() {
        var pid = viewportPanPlayerId;
        var dx = pendingViewportPanDx;
        var dy = pendingViewportPanDy;
        pendingViewportPanDx = 0;
        pendingViewportPanDy = 0;
        if (!pid || (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01)) return;
        var entry = playerViewports[pid];
        var seq = entry ? (entry.localCtrlSeq || 0) : ++viewportCtrlSeq;
        lastViewportPanEmitAt = performance.now();
        options.onControlPlayerViewport({
          playerId: pid,
          action: 'pan',
          deltaWorldX: Math.round(dx * 100) / 100,
          deltaWorldY: Math.round(dy * 100) / 100,
          ctrlSeq: seq,
        });
      }
      if (immediate) {
        if (viewportPanEmitTimer) {
          clearTimeout(viewportPanEmitTimer);
          viewportPanEmitTimer = null;
        }
        sendNow();
        return;
      }
      var elapsed = performance.now() - lastViewportPanEmitAt;
      if (elapsed >= VIEWPORT_PAN_THROTTLE_MS) {
        if (viewportPanEmitTimer) {
          clearTimeout(viewportPanEmitTimer);
          viewportPanEmitTimer = null;
        }
        sendNow();
      } else if (!viewportPanEmitTimer) {
        viewportPanEmitTimer = setTimeout(function () {
          viewportPanEmitTimer = null;
          sendNow();
        }, Math.max(6, VIEWPORT_PAN_THROTTLE_MS - elapsed));
      }
    }

    function hitTestPlayerViewport(clientX, clientY) {
      if (state.role !== 'dm') return null;
      var rect = canvas.getBoundingClientRect();
      var mx = clientX - rect.left;
      var my = clientY - rect.top;
      var best = null;
      var bestArea = Infinity;
      var bestOrder = -1;
      var keys = Object.keys(playerViewports);
      for (var i = 0; i < keys.length; i++) {
        var vp = playerViewports[keys[i]];
        if (!vp || !vp.visible) continue;
        var sx1 = vp.x1 * state.zoom + state.panX;
        var sy1 = vp.y1 * state.zoom + state.panY;
        var sx2 = vp.x2 * state.zoom + state.panX;
        var sy2 = vp.y2 * state.zoom + state.panY;
        if (mx >= sx1 && mx <= sx2 && my >= sy1 && my <= sy2) {
          var area = (sx2 - sx1) * (sy2 - sy1);
          var ord = vp.shownOrder || 0;
          if (area < bestArea - 0.5 || (Math.abs(area - bestArea) <= 0.5 && ord > bestOrder)) {
            best = vp;
            bestArea = area;
            bestOrder = ord;
          }
        }
      }
      return best;
    }

    function drawPlayerViewports(ctx) {
      if (state.role !== 'dm') return;
      var keys = Object.keys(playerViewports);
      if (!keys.length) return;
      var list = [];
      for (var i = 0; i < keys.length; i++) {
        var vp = playerViewports[keys[i]];
        if (vp && vp.visible) list.push(vp);
      }
      if (!list.length) return;
      var activeDragPid = (drag && drag.mode === 'playerViewportPan') ? drag.playerId : null;
      var activeHoverPid = (state.toolMode === 'pan' && ctrlKeyHeld) ? hoverViewportPlayerId : null;
      list.sort(function (a, b) {
        var aAct = (a.playerId === activeDragPid || a.playerId === activeHoverPid) ? 1 : 0;
        var bAct = (b.playerId === activeDragPid || b.playerId === activeHoverPid) ? 1 : 0;
        if (aAct !== bAct) return aAct - bAct;
        return (a.shownOrder || 0) - (b.shownOrder || 0);
      });
      for (var j = 0; j < list.length; j++) {
        var entry = list[j];
        var pl = (state.players || []).find(function (p) { return p.id === entry.playerId; });
        if (!pl) continue;
        var color = pl.color || '#3b82f6';
        var label = pl.name || 'Player';
        var sx = entry.x1 * state.zoom + state.panX;
        var sy = entry.y1 * state.zoom + state.panY;
        var sw = (entry.x2 - entry.x1) * state.zoom;
        var sh = (entry.y2 - entry.y1) * state.zoom;
        if (sw < 2 || sh < 2) continue;
        var isTarget = entry.playerId === activeDragPid || entry.playerId === activeHoverPid;
        ctx.save();
        if (isTarget) {
          var rgb = hexToRgbTuple(color);
          ctx.fillStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.08)';
          ctx.fillRect(sx, sy, sw, sh);
        }
        // Subtle dark backing for readability over bright maps
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = isTarget ? 4.5 : 3.5;
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(sx, sy, sw, sh);
        // Primary dashed rectangle in player color
        ctx.strokeStyle = color;
        ctx.lineWidth = isTarget ? 2.75 : 2;
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(sx, sy, sw, sh);
        ctx.setLineDash([]);
        // Corner name tag pill
        ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
        var tw = ctx.measureText(label).width;
        var padX = 7;
        var tagW = tw + padX * 2;
        var tagH = 18;
        var tagX = sx;
        var tagY = sy >= tagH + 4 ? (sy - tagH - 1) : (sy + 2);
        if (tagY === sy + 2) tagX = sx + 2;
        var r = 4;
        ctx.beginPath();
        ctx.moveTo(tagX + r, tagY);
        ctx.lineTo(tagX + tagW - r, tagY);
        ctx.quadraticCurveTo(tagX + tagW, tagY, tagX + tagW, tagY + r);
        ctx.lineTo(tagX + tagW, tagY + tagH - r);
        ctx.quadraticCurveTo(tagX + tagW, tagY + tagH, tagX + tagW - r, tagY + tagH);
        ctx.lineTo(tagX + r, tagY + tagH);
        ctx.quadraticCurveTo(tagX, tagY + tagH, tagX, tagY + tagH - r);
        ctx.lineTo(tagX, tagY + r);
        ctx.quadraticCurveTo(tagX, tagY, tagX + r, tagY);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = getContrastTextColor(color);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, tagX + padX, tagY + tagH / 2 + 0.5);
        ctx.restore();
      }
    }

    function updateCursor() {
      if (drag && (drag.mode === 'pan' || drag.mode === 'playerViewportPan')) {
        canvas.style.cursor = 'grabbing';
        return;
      }
      if (state.role === 'dm' && state.toolMode === 'pan' && ctrlKeyHeld && hoverViewportPlayerId) {
        canvas.style.cursor = 'grab';
        return;
      }
      if (movingItem) {
        canvas.style.cursor = 'move';
        return;
      }
      if (rotatingItem) {
        canvas.style.cursor = 'crosshair';
        return;
      }
      if (appendFogItemId || state.toolMode === 'fog' || state.toolMode === 'ping' || isDrawTool(state.toolMode) || isMeasureTool(state.toolMode)) {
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
        var animNow = (typeof time === 'number' && isFinite(time)) ? time : performance.now();
        var animDt = lastAnimTimeMs === null ? 0 : Math.min(0.25, Math.max(0, (animNow - lastAnimTimeMs) / 1000));
        lastAnimTimeMs = animNow;

        ctx.fillStyle = isLight ? '#f7fbfc' : '#000000';
        ctx.fillRect(0, 0, rect.width, rect.height);

        if (panAnim) {
          var pNow = performance.now();
          var pt = panAnim.duration > 0 ? Math.min(1, Math.max(0, (pNow - panAnim.startedAt) / panAnim.duration)) : 1;
          var pEased = 1 - Math.pow(1 - pt, 3);
          state.panX = panAnim.fromX + (panAnim.toX - panAnim.fromX) * pEased;
          state.panY = panAnim.fromY + (panAnim.toY - panAnim.fromY) * pEased;
          if (pt >= 1) {
            panAnim = null;
            emitLocalViewport(true);
          } else {
            emitLocalViewport(false);
          }
        }

        var boardFill = room.bgColor || (isLight ? '#ffffff' : '#000000');
        var boardScreenRect = {
          x: state.panX,
          y: state.panY,
          w: bw * state.zoom,
          h: bh * state.zoom,
        };
        ctx.fillStyle = boardFill;
        ctx.fillRect(boardScreenRect.x, boardScreenRect.y, boardScreenRect.w, boardScreenRect.h);

        // Underlay Animation: bottommost animated layer, clipped strictly to board rect so it shows only through transparent map/item layers
        if (room.underlayAnimation) {
          drawLayerAnimation(ctx, 'underlay', room.underlayAnimation, room, rect.width, rect.height, animDt, boardScreenRect);
        }

        ctx.save();
        ctx.translate(state.panX, state.panY);
        ctx.scale(state.zoom, state.zoom);

        var hasBgImage = Boolean(room.bgImageUrl && String(room.bgImageUrl).trim());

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
        ctx.strokeStyle = room.gridColor || (isLight ? '#000000' : '#ffffff');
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
          var rowStr = String(room.gridRows - ri);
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
            var dtOut = isOutsideBoard(drag.targetGridX, drag.targetGridY, dt.sizeCells, dt.sizeCells, room);
            ctx.save();
            if (room.gridSnap !== false || dtOut) {
              ctx.fillStyle = dtOut ? 'rgba(148,163,184,0.18)' : 'rgba(245,158,11,0.24)';
              ctx.strokeStyle = dtOut ? '#94a3b8' : '#f59e0b';
              ctx.lineWidth = 2.5 / state.zoom;
              if (dtOut) ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
              ctx.fillRect(tx, ty, ds, ds);
              ctx.strokeRect(tx, ty, ds, ds);
              ctx.setLineDash([]);
            }
            ctx.font = '700 12px "JetBrains Mono", monospace';
            ctx.fillStyle = dtOut ? '#cbd5e1' : '#fcd34d';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            var dragLbl = M.gridToChessCoord(drag.targetGridX, drag.targetGridY, room.gridRows, dt.sizeCells);
            ctx.fillText(dtOut ? (dragLbl + ' (hidden)') : dragLbl, tx + 5, ty + 4);
            ctx.restore();
          }
        }

        // External drop preview
        if (dropPreview) {
          var ps = dropPreview.sizeCells * room.cellSize;
          var px = dropPreview.gridX * room.cellSize;
          var py = dropPreview.gridY * room.cellSize;
          var dpOut = isOutsideBoard(dropPreview.gridX, dropPreview.gridY, dropPreview.sizeCells, dropPreview.sizeCells, room);
          ctx.save();
          ctx.fillStyle = dpOut ? 'rgba(148,163,184,0.2)' : 'rgba(16,185,129,0.24)';
          ctx.strokeStyle = dpOut ? '#94a3b8' : '#10b981';
          ctx.lineWidth = 2.5 / state.zoom;
          if (dpOut) ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
          ctx.fillRect(px, py, ps, ps);
          ctx.strokeRect(px, py, ps, ps);
          ctx.setLineDash([]);
          ctx.font = '700 12px "JetBrains Mono", monospace';
          ctx.fillStyle = dpOut ? '#e2e8f0' : '#6ee7b7';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          var dpLbl = '+ ' + M.gridToChessCoord(dropPreview.gridX, dropPreview.gridY, room.gridRows, dropPreview.sizeCells);
          ctx.fillText(dpOut ? (dpLbl + ' (hidden)') : dpLbl, px + 5, py + 4);
          ctx.restore();
        }

        // Floor items (behind tokens)
        if (state.items && state.items.length > 0) {
          for (var fi = 0; fi < state.items.length; fi++) {
            var fit = state.items[fi];
            if (state.role !== 'dm' && isOutsideBoard(fit.gridX, fit.gridY, fit.widthCells || 1, fit.heightCells || 1, room)) continue;
            if ((fit.layer || 'floor') === 'floor') {
              var fitOut = state.role === 'dm' && isOutsideBoard(fit.gridX, fit.gridY, fit.widthCells || 1, fit.heightCells || 1, room);
              var fitDim = (movingItem && movingItem.itemId === fit.id);
              var fitRotOverride = (rotatingItem && rotatingItem.itemId === fit.id) ? rotatingItem.targetRotation : undefined;
              if (fitDim || fitOut) { ctx.save(); ctx.globalAlpha = fitDim ? 0.35 : 0.72; }
              drawMapItem(ctx, fit, room.cellSize, state.selectedItemId === fit.id, fitRotOverride);
              if (fitDim || fitOut) ctx.restore();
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
        var nowFog = performance.now();
        for (var i = 0; i < sorted.length; i++) {
          var token = sorted[i];
          var tokOut = isOutsideBoard(token.gridX, token.gridY, token.sizeCells, token.sizeCells, room);
          if (state.role !== 'dm' && tokOut) continue;
          if (isHiddenEnemyForPlayer(token)) continue;
          if (playerFogOn && isTokenFullyUnderSolidFog(token, nowFog)) continue;
          var isDragged = drag && drag.mode === 'token' && drag.tokenId === token.id;
          var span = token.sizeCells * room.cellSize;
          var wx = isDragged ? drag.pointerWorldX - drag.offsetWorldX : token.gridX * room.cellSize;
          var wy = isDragged ? drag.pointerWorldY - drag.offsetWorldY : token.gridY * room.cellSize;
          var tcx = wx + span / 2;
          var tcy = wy + span / 2;
          var rad = span * 0.41;
          var isActive = Boolean(room && room.turnPillVisible) && token.id === state.activeTokenId;
          var isSel = token.id === state.selectedTokenId;
          var isHov = token.id === state.hoverTokenId;
          var underSky = isTokenUnderSky(token);

          var condIds = C.normalizeConditions ? C.normalizeConditions(token.conditions) : [];
          var isInvisible = condIds.indexOf('invisible') !== -1;
          var isDead = condIds.indexOf('dead') !== -1;

          ctx.save();
          if (underSky) ctx.globalAlpha = 0.5;
          else if (tokOut && state.role === 'dm') ctx.globalAlpha = 0.72;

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
          if (tokOut && state.role === 'dm') ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
          ctx.stroke();
          ctx.restore();

          var hideOverlaysForPlayer = playerFogOn && isTokenCenterUnderSolidFog(token, nowFog);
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

          if (state.showTokenNames !== false && token.name && !hideOverlaysForPlayer) {
            ctx.save();
            ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
            var tw = ctx.measureText(token.name).width;
            var pillH = 16;
            var pillW = Math.min(span * 1.45, tw + 10);
            var pillX = tcx - pillW / 2;
            var pillY = wy + span - pillH / 2;
            ctx.fillStyle = 'rgba(11,14,20,0.84)';
            ctx.fillRect(pillX, pillY, pillW, pillH);
            ctx.fillStyle = isActive ? '#fcd34d' : '#e2e8f0';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(token.name, tcx, pillY + pillH / 2, pillW - 6);
            ctx.restore();
          }
          ctx.restore(); // end token opacity wrapper
        }

        // Sky items (drawn over tokens, hiding tokens beneath)
        if (state.items && state.items.length > 0) {
          for (var ki = 0; ki < state.items.length; ki++) {
            var kit = state.items[ki];
            if (state.role !== 'dm' && isOutsideBoard(kit.gridX, kit.gridY, kit.widthCells || 1, kit.heightCells || 1, room)) continue;
            if (kit.layer === 'sky') {
              var kitOut = state.role === 'dm' && isOutsideBoard(kit.gridX, kit.gridY, kit.widthCells || 1, kit.heightCells || 1, room);
              var kitDim = movingItem && movingItem.itemId === kit.id;
              var kitRotOverride = (rotatingItem && rotatingItem.itemId === kit.id) ? rotatingItem.targetRotation : undefined;
              if (kitDim || kitOut) { ctx.save(); ctx.globalAlpha = kitDim ? 0.35 : 0.72; }
              drawMapItem(ctx, kit, room.cellSize, state.selectedItemId === kit.id, kitRotOverride);
              if (kitDim || kitOut) ctx.restore();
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
            var mOut = isOutsideBoard(movingItem.targetGridX, movingItem.targetGridY, mItem.widthCells || 1, mItem.heightCells || 1, room);
            var mRot = normalizeRotation(mItem.rotation || 0);
            var mEntry = getImage(mItem.imageUrl, false);
            ctx.save();
            ctx.translate(mx + mw / 2, my + mh / 2);
            if (mRot) ctx.rotate(mRot * Math.PI / 180);
            ctx.globalAlpha = 0.82 * normalizeOpacity(mItem.opacity);
            if (mEntry && mEntry.status === 'loaded') {
              ctx.drawImage(mEntry.img, -mw / 2, -mh / 2, mw, mh);
            } else {
              ctx.fillStyle = mItem.layer === 'sky' ? 'rgba(56,189,248,0.28)' : 'rgba(245,158,11,0.24)';
              ctx.fillRect(-mw / 2, -mh / 2, mw, mh);
            }
            ctx.globalAlpha = 1;
            ctx.fillStyle = mOut ? 'rgba(148,163,184,0.16)' : 'rgba(245,158,11,0.16)';
            ctx.fillRect(-mw / 2, -mh / 2, mw, mh);
            ctx.strokeStyle = mOut ? '#94a3b8' : '#f59e0b';
            ctx.lineWidth = 2.5 / state.zoom;
            ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
            ctx.strokeRect(-mw / 2, -mh / 2, mw, mh);
            ctx.setLineDash([]);
            ctx.restore();
            ctx.save();
            ctx.font = '700 12px "JetBrains Mono", monospace';
            ctx.fillStyle = mOut ? '#e2e8f0' : '#fcd34d';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            var mvCoord = M.gridToChessCoord(movingItem.targetGridX, movingItem.targetGridY, room.gridRows, mItem.heightCells || 1);
            ctx.fillText('MOVE -> ' + mvCoord + (mOut ? ' (hidden)' : ''), mx + 5, my + 4);
            ctx.restore();
          }
        }

        // DM item rotation guide overlay (22.5 degree steps)
        if (rotatingItem && state.items && state.items.length > 0) {
          var rItem = state.items.find(function (it) { return it.id === rotatingItem.itemId; });
          if (rItem) {
            var rw = (rItem.widthCells || 1) * room.cellSize;
            var rh = (rItem.heightCells || 1) * room.cellSize;
            var rcx = rItem.gridX * room.cellSize + rw / 2;
            var rcy = rItem.gridY * room.cellSize + rh / 2;
            var guideR = Math.max(rw, rh) * 0.62 + 12 / state.zoom;
            var snapRad = (rotatingItem.targetRotation - 90) * Math.PI / 180;
            var gx = rcx + Math.cos(snapRad) * guideR;
            var gy = rcy + Math.sin(snapRad) * guideR;
            ctx.save();
            ctx.strokeStyle = 'rgba(245,158,11,0.72)';
            ctx.lineWidth = 1.75 / state.zoom;
            ctx.setLineDash([5 / state.zoom, 5 / state.zoom]);
            ctx.beginPath();
            ctx.arc(rcx, rcy, guideR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.moveTo(rcx, rcy);
            ctx.lineTo(gx, gy);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.5 / state.zoom;
            ctx.stroke();
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(gx, gy, 5 / state.zoom, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(rcx, rcy, 3.5 / state.zoom, 0, Math.PI * 2);
            ctx.fill();
            var labelText = 'ROTATE: ' + rotatingItem.targetRotation + '°';
            ctx.font = '700 ' + Math.round(12 / Math.max(0.5, state.zoom)) + 'px "JetBrains Mono", monospace';
            var tw = ctx.measureText(labelText).width;
            var padX = 7 / state.zoom;
            var padY = 4 / state.zoom;
            var boxW = tw + padX * 2;
            var boxH = 18 / state.zoom + padY;
            var bx = rcx - boxW / 2;
            var by = rcy - guideR - boxH - 8 / state.zoom;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1.2 / state.zoom;
            ctx.fillRect(bx, by, boxW, boxH);
            ctx.strokeRect(bx, by, boxW, boxH);
            ctx.fillStyle = '#fcd34d';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(labelText, rcx, by + boxH / 2);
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

        // Fog of War overlays (single-pass composite per fade bucket prevents double-darkening overlapping rects)
        var fogList = state.fogItems || [];
        if (fogList.length > 0) {
          var isDmView = state.role === 'dm';
          var baseFogAlpha = isDmView
            ? Math.max(0, Math.min(1, Number(state.dmFogOpacity)))
            : 1;
          if (baseFogAlpha > 0) {
            var fogBuckets = Object.create(null);
            var bucketKeys = [];
            for (var fg = 0; fg < fogList.length; fg++) {
              var fItem = fogList[fg];
              var fFactor = getFogItemFactor(fItem, nowFog);
              if (fFactor <= 0.001) continue;
              var fRects = fItem.rects || [];
              if (!fRects.length) continue;
              var qKey = fFactor >= 0.999 ? '255' : String(Math.round(fFactor * 255));
              if (!fogBuckets[qKey]) {
                var effAlpha = baseFogAlpha * (fFactor >= 0.999 ? 1 : fFactor);
                fogBuckets[qKey] = { alpha: effAlpha, items: [] };
                bucketKeys.push(qKey);
              }
              fogBuckets[qKey].items.push(fRects);
            }
            bucketKeys.sort(function (a, b) { return Number(a) - Number(b); });
            for (var bk = 0; bk < bucketKeys.length; bk++) {
              var bucket = fogBuckets[bucketKeys[bk]];
              if (!bucket || bucket.alpha <= 0.001) continue;
              ctx.save();
              ctx.beginPath();
              for (var bi = 0; bi < bucket.items.length; bi++) {
                var bRects = bucket.items[bi];
                for (var fr = 0; fr < bRects.length; fr++) {
                  var fb = getFogRectBounds(bRects[fr], room);
                  if (fb.w <= 0 || fb.h <= 0) continue;
                  ctx.rect(fb.x, fb.y, fb.w, fb.h);
                }
              }
              ctx.globalAlpha = bucket.alpha >= 0.999 ? 1 : bucket.alpha;
              ctx.fillStyle = boardFill;
              ctx.fill('nonzero');
              ctx.restore();
            }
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
                var fb2 = getFogRectBounds(rects2[fr2], room);
                ctx.strokeRect(fb2.x, fb2.y, fb2.w, fb2.h);
              }
              ctx.setLineDash([]);
              var firstB = getFogRectBounds(rects2[0], room);
              var lblX = firstB.x + 6;
              var lblY = firstB.y + 6;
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
          var dfLabel = (appendFogItemId ? '+ ' : 'FOG ') + M.gridToChessCoord(dx1, dy2, room.gridRows, 1) + (dx1 === dx2 && dy1 === dy2 ? '' : ':' + M.gridToChessCoord(dx2, dy1, room.gridRows, 1));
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

        // Ephemeral remote DM measurements & local active measurement overlay
        var visibleRemoteMeasures = [];
        var remoteKeys = Object.keys(remoteMeasures);
        for (var rk = 0; rk < remoteKeys.length; rk++) {
          var rm = remoteMeasures[remoteKeys[rk]];
          if (rm && rm.senderPlayerId !== state.playerId) {
            visibleRemoteMeasures.push(rm);
          }
        }
        var allVisibleMeasures = activeMeasure
          ? visibleRemoteMeasures.concat([activeMeasure])
          : visibleRemoteMeasures;
        if (allVisibleMeasures.length > 0) {
          drawMeasureTokenHighlights(ctx, allVisibleMeasures, room, nowFog, playerFogOn);
          for (var vm = 0; vm < visibleRemoteMeasures.length; vm++) {
            drawMeasureOnCtx(ctx, visibleRemoteMeasures[vm], room, false);
          }
          if (activeMeasure) {
            drawMeasureOnCtx(ctx, activeMeasure, room, true);
          }
        }

        ctx.restore(); // end world transform

        // Overlay Animation: topmost animated layer tiled 1:1 across the entire viewport
        if (room.overlayAnimation) {
          drawLayerAnimation(ctx, 'overlay', room.overlayAnimation, room, rect.width, rect.height, animDt, null);
        }

        // DM view: live tracked player display viewport rectangles (screen space)
        if (state.role === 'dm') {
          drawPlayerViewports(ctx);
        }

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

        // DM left-click long-press ping progress ring (focus all players)
        if (pendingPing && pendingPing.timer && !pendingPing.fired) {
          var pRect = canvas.getBoundingClientRect();
          var phx = pendingPing.clientX - pRect.left;
          var phy = pendingPing.clientY - pRect.top;
          var pProg = Math.min(1, Math.max(0, (performance.now() - pendingPing.startedAt) / PING_FOCUS_HOLD_MS));
          ctx.save();
          ctx.beginPath();
          ctx.arc(phx, phy, 22, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(phx, phy, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pProg);
          ctx.strokeStyle = state.localColor || (isLight ? '#d23c27' : '#f59e0b');
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore(); // end dpr scale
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
      var gx = Math.floor(wx / state.room.cellSize - (iw - 1) / 2);
      var gy = Math.floor(wy / state.room.cellSize - (ih - 1) / 2);
      if (state.role === 'dm') {
        movingItem.targetGridX = Math.max(-50, Math.min(state.room.gridCols + 50, gx));
        movingItem.targetGridY = Math.max(-50, Math.min(state.room.gridRows + 50, gy));
      } else {
        var maxX = Math.max(0, state.room.gridCols - iw);
        var maxY = Math.max(0, state.room.gridRows - ih);
        movingItem.targetGridX = Math.max(0, Math.min(maxX, gx));
        movingItem.targetGridY = Math.max(0, Math.min(maxY, gy));
      }
      return mit;
    }

    function cancelMovingItem() {
      if (!movingItem) return false;
      movingItem = null;
      state.selectedItemId = null;
      updateCursor();
      return true;
    }

    function updateRotatingItemTarget(wx, wy) {
      if (!rotatingItem) return null;
      var rit = (state.items || []).find(function (it) { return it.id === rotatingItem.itemId; });
      if (!rit) {
        rotatingItem = null;
        state.selectedItemId = null;
        updateCursor();
        return null;
      }
      var rw = (rit.widthCells || 1) * state.room.cellSize;
      var rh = (rit.heightCells || 1) * state.room.cellSize;
      var rcx = rit.gridX * state.room.cellSize + rw / 2;
      var rcy = rit.gridY * state.room.cellSize + rh / 2;
      var dx = wx - rcx;
      var dy = wy - rcy;
      if (Math.hypot(dx, dy) > 4) {
        var rawDeg = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360;
        rotatingItem.targetRotation = normalizeRotation(Math.round(rawDeg / 22.5) * 22.5);
      }
      return rit;
    }

    function cancelRotatingItem() {
      if (!rotatingItem) return false;
      rotatingItem = null;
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
      if (e.key === 'Control' || e.ctrlKey) {
        if (!ctrlKeyHeld) {
          ctrlKeyHeld = true;
          updateCursor();
        }
      }
      if (e.key === 'Escape') {
        if (movingItem) cancelMovingItem();
        if (rotatingItem) cancelRotatingItem();
        if (appendFogItemId || draftFog) cancelAppendFogRect();
        if (activeMeasure) clearActiveMeasure(true);
      }
    }

    function onKeyUp(e) {
      if (e.key === 'Control' || !e.ctrlKey) {
        if (ctrlKeyHeld) {
          ctrlKeyHeld = false;
          updateCursor();
        }
      }
    }

    function onWindowBlur() {
      if (ctrlKeyHeld) {
        ctrlKeyHeld = false;
        updateCursor();
      }
    }

    function onPointerDown(e) {
      clearLongPress();
      ctrlKeyHeld = Boolean(e.ctrlKey);
      if (e.button === 0 && state.role === 'dm' && state.toolMode === 'pan' && e.ctrlKey) {
        var vpHit = hitTestPlayerViewport(e.clientX, e.clientY);
        if (vpHit) {
          e.preventDefault();
          try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
          viewportPanPlayerId = vpHit.playerId;
          pendingViewportPanDx = 0;
          pendingViewportPanDy = 0;
          drag = {
            mode: 'playerViewportPan',
            playerId: vpHit.playerId,
            startClientX: e.clientX,
            startClientY: e.clientY,
            lastClientX: e.clientX,
            lastClientY: e.clientY,
          };
          updateCursor();
          return;
        }
      }
      if (e.button === 1) {
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        panAnim = null;
        var midWorld = clientToWorld(e.clientX, e.clientY);
        drag = {
          mode: 'pan',
          startClientX: e.clientX,
          startClientY: e.clientY,
          startPanX: state.panX,
          startPanY: state.panY,
          pointerWorldX: midWorld.x,
          pointerWorldY: midWorld.y,
          offsetWorldX: 0,
          offsetWorldY: 0,
          targetGridX: 0,
          targetGridY: 0,
          hasMoved: false,
        };
        updateCursor();
        return;
      }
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
      if (rotatingItem) {
        if (e.button === 2) {
          cancelRotateAt = Date.now();
          cancelRotatingItem();
          return;
        }
        if (e.button === 0) {
          var rotInfo = computeCellAtClient(e.clientX, e.clientY);
          var rit = updateRotatingItemTarget(rotInfo.world.x, rotInfo.world.y);
          var finalRot = rotatingItem ? rotatingItem.targetRotation : 0;
          var rid = rit ? rit.id : null;
          var prevRot = rit ? normalizeRotation(rit.rotation || 0) : 0;
          rotatingItem = null;
          state.selectedItemId = null;
          updateCursor();
          if (rid && rit && options.onRotateItem && prevRot !== finalRot) {
            options.onRotateItem(rid, finalRot);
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
      if (isMeasureTool(state.toolMode)) {
        if (e.button === 2 && activeMeasure) {
          cancelMeasureAt = Date.now();
          clearActiveMeasure(true);
          return;
        }
        if (e.button === 0) {
          panAnim = null;
          if (!activeMeasure) {
            var mWorld = clientToWorld(e.clientX, e.clientY);
            var snap = findSnapTokenCenter(mWorld.x, mWorld.y);
            var ox = snap ? snap.x : (mWorld.x / state.room.cellSize);
            var oy = snap ? snap.y : (mWorld.y / state.room.cellSize);
            var ex = mWorld.x / state.room.cellSize;
            var ey = mWorld.y / state.room.cellSize;
            var mKind = measureToolKind(state.toolMode) || 'line';
            var hasTokenSnap = Boolean(snap && snap.sizeCells > 0);
            var isDirectedOnToken = (mKind === 'cone' || mKind === 'beam') && hasTokenSnap;
            var directedRadiusCells = isDirectedOnToken ? (snap.sizeCells / 2) : 0;
            activeMeasure = {
              kind: mKind,
              x1: isDirectedOnToken ? (ox + directedRadiusCells) : ox,
              y1: oy,
              x2: ex,
              y2: ey,
              anchorX: ox,
              anchorY: oy,
              anchorRadiusCells: directedRadiusCells,
              coneCollapsed: false,
              beamCollapsed: false,
              beamWidthCells: mKind === 'beam' ? getBeamWidthCells() : 0,
              beamWidthUnits: mKind === 'beam' ? measureBeamWidthUnits : 0,
              offsetCells: (mKind === 'circle' && hasTokenSnap) ? (snap.sizeCells / 2) : 0,
              coneAngle: mKind === 'cone' ? normalizeConeAngle(measureConeAngle) : 0,
              shared: Boolean(state.role === 'dm' && e.ctrlKey),
              color: state.localColor || (state.role === 'dm' ? '#f59e0b' : '#3b82f6'),
              snappedTokenId: snap ? snap.tokenId : null,
            };
            if (isDirectedOnToken) {
              updateDirectedMeasureOriginForCursor(activeMeasure, ex, ey);
            }
            if (activeMeasure.shared) {
              emitMeasureUpdate(true);
            }
          } else {
            clearActiveMeasure(true);
          }
          return;
        }
      }
      if (e.button === 2 && state.role === 'dm' && (options.onDmContextMenu || state.toolMode === 'ping')) return;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}

      panAnim = null;
      var info = computeCellAtClient(e.clientX, e.clientY);
      var hit = findTokenAtWorld(info.world.x, info.world.y);

      var isPing = e.button === 0 && (state.toolMode === 'ping' || e.altKey);
      if (isPing && options.onPingMap) {
        var col = Math.max(0, Math.min(state.room.gridCols, info.world.x / state.room.cellSize));
        var row = Math.max(0, Math.min(state.room.gridRows, info.world.y / state.room.cellSize));
        options.onPingMap(col, row, { focusPlayers: false });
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
          var lpTokens = findTokensAtWorld(info.world.x, info.world.y);
          var lpItems = findItemsAtWorld(info.world.x, info.world.y);
          options.onDmContextMenu({
            clientX: sx,
            clientY: sy,
            gridX: info.rawGridX,
            gridY: info.rawGridY,
            token: state.toolMode === 'fog' ? null : (lpTokens[0] || null),
            tokens: lpTokens,
            item: state.toolMode === 'fog' ? null : (lpItems[0] || null),
            items: lpItems,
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
      if (pendingPing && e.pointerId === pendingPing.pointerId) {
        if (!pendingPing.fired && Math.hypot(e.clientX - pendingPing.clientX, e.clientY - pendingPing.clientY) > 12) {
          clearPendingPing();
        }
        return;
      }
      if (longPressHold && e.pointerId === longPressHold.pointerId) {
        if (Math.hypot(e.clientX - longPressHold.clientX, e.clientY - longPressHold.clientY) > 10) {
          clearLongPress();
        }
      }
      ctrlKeyHeld = Boolean(e.ctrlKey);
      var w = clientToWorld(e.clientX, e.clientY);
      if (drag && drag.mode === 'playerViewportPan') {
        var vpEntry = playerViewports[drag.playerId];
        var dcx = e.clientX - drag.lastClientX;
        var dcy = e.clientY - drag.lastClientY;
        drag.lastClientX = e.clientX;
        drag.lastClientY = e.clientY;
        var dxWorld = dcx / state.zoom;
        var dyWorld = dcy / state.zoom;
        if (vpEntry && (Math.abs(dxWorld) > 0 || Math.abs(dyWorld) > 0)) {
          vpEntry.x1 += dxWorld;
          vpEntry.x2 += dxWorld;
          vpEntry.y1 += dyWorld;
          vpEntry.y2 += dyWorld;
          vpEntry.localCtrlSeq = ++viewportCtrlSeq;
          viewportPanPlayerId = drag.playerId;
          pendingViewportPanDx += dxWorld;
          pendingViewportPanDy += dyWorld;
          flushViewportPanControl(false);
        }
        return;
      }
      if (drag && drag.mode === 'pan') {
        var pdx = e.clientX - drag.startClientX;
        var pdy = e.clientY - drag.startClientY;
        if (Math.hypot(pdx, pdy) > 3) drag.hasMoved = true;
        state.panX = drag.startPanX + pdx;
        state.panY = drag.startPanY + pdy;
        emitLocalViewport(false);
        return;
      }
      if (movingItem) {
        updateMovingItemTarget(w.x, w.y);
        updateCursor();
        return;
      }
      if (rotatingItem) {
        updateRotatingItemTarget(w.x, w.y);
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
      if (activeMeasure) {
        updateDirectedMeasureOriginForCursor(activeMeasure, w.x / state.room.cellSize, w.y / state.room.cellSize);
        if (activeMeasure.shared) {
          emitMeasureUpdate(false);
        }
        return;
      }
      if (!drag) {
        if (state.role === 'dm' && state.toolMode === 'pan' && ctrlKeyHeld) {
          var hovVp = hitTestPlayerViewport(e.clientX, e.clientY);
          hoverViewportPlayerId = hovVp ? hovVp.playerId : null;
        } else {
          hoverViewportPlayerId = null;
        }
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
        emitLocalViewport(false);
      } else if (drag.mode === 'token' && drag.tokenId) {
        var tok = state.tokens.find(function (t) { return t.id === drag.tokenId; });
        if (!tok) return;
        drag.pointerWorldX = w.x;
        drag.pointerWorldY = w.y;
        var rawTX = (w.x - drag.offsetWorldX) / state.room.cellSize;
        var rawTY = (w.y - drag.offsetWorldY) / state.room.cellSize;
        var snapOn = state.room.gridSnap !== false;
        var nextTX = snapOn ? Math.round(rawTX) : Math.round(rawTX * 100) / 100;
        var nextTY = snapOn ? Math.round(rawTY) : Math.round(rawTY * 100) / 100;
        if (state.role === 'dm') {
          drag.targetGridX = Math.max(-50, Math.min(state.room.gridCols + 50, nextTX));
          drag.targetGridY = Math.max(-50, Math.min(state.room.gridRows + 50, nextTY));
        } else {
          var maxX = Math.max(0, state.room.gridCols - tok.sizeCells);
          var maxY = Math.max(0, state.room.gridRows - tok.sizeCells);
          drag.targetGridX = Math.max(0, Math.min(maxX, nextTX));
          drag.targetGridY = Math.max(0, Math.min(maxY, nextTY));
        }
      }
    }

    function onPointerUp(e) {
      clearLongPress();
      try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      if (drag && drag.mode === 'playerViewportPan') {
        flushViewportPanControl(true);
        viewportPanPlayerId = null;
        drag = null;
        updateCursor();
        return;
      }
      if (drag && drag.mode === 'pan') {
        drag = null;
        emitLocalViewport(true);
        updateCursor();
        return;
      }
      if (pendingPing && e.pointerId === pendingPing.pointerId) {
        var pp = pendingPing;
        clearPendingPing();
        if (!pp.fired && e.type !== 'pointercancel' && options.onPingMap) {
          options.onPingMap(pp.col, pp.row, { focusPlayers: false });
        }
        return;
      }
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
      if (Date.now() - cancelRotateAt < 350) return;
      if (Date.now() - cancelFogAt < 350) return;
      if (Date.now() - cancelMeasureAt < 350) return;
      if (cancelMovingItem()) return;
      if (cancelRotatingItem()) return;
      if (cancelAppendFogRect()) return;
      if (clearActiveMeasure(true)) return;
      if (state.role === 'dm' && state.toolMode === 'ping' && options.onPingMap) {
        var pInfo = computeCellAtClient(e.clientX, e.clientY);
        var pCol = Math.max(0, Math.min(state.room.gridCols, pInfo.world.x / state.room.cellSize));
        var pRow = Math.max(0, Math.min(state.room.gridRows, pInfo.world.y / state.room.cellSize));
        options.onPingMap(pCol, pRow, { focusPlayers: true });
        return;
      }
      if (state.role !== 'dm' || !options.onDmContextMenu) return;
      var info = computeCellAtClient(e.clientX, e.clientY);
      var hitTokens = findTokensAtWorld(info.world.x, info.world.y);
      var hit = hitTokens[0] || null;
      var hitItems = findItemsAtWorld(info.world.x, info.world.y);
      var hitFogs = findFogItemsAtCell(info.gridX, info.gridY);
      if (hit && state.toolMode !== 'fog') options.onSelectToken(hit.id);
      options.onDmContextMenu({
        clientX: e.clientX,
        clientY: e.clientY,
        gridX: info.rawGridX,
        gridY: info.rawGridY,
        token: state.toolMode === 'fog' ? null : hit,
        tokens: hitTokens,
        item: state.toolMode === 'fog' ? null : (hitItems[0] || null),
        items: hitItems,
        fogItems: hitFogs,
        fogMode: state.toolMode === 'fog',
      });
    }

    function onWheel(e) {
      e.preventDefault();
      if (state.role === 'dm' && state.toolMode === 'pan' && e.ctrlKey) {
        var vpWheel = hitTestPlayerViewport(e.clientX, e.clientY);
        if (vpWheel && options.onControlPlayerViewport) {
          var wFactor = e.deltaY < 0 ? 1.1 : 0.9;
          var anchor = clientToWorld(e.clientX, e.clientY);
          var curZ = vpWheel.zoom || 1;
          var nextZ = Math.max(0.3, Math.min(2.5, curZ * wFactor));
          var zRatio = nextZ / curZ;
          if (Math.abs(zRatio - 1) > 0.0001) {
            vpWheel.x1 = anchor.x - (anchor.x - vpWheel.x1) / zRatio;
            vpWheel.y1 = anchor.y - (anchor.y - vpWheel.y1) / zRatio;
            vpWheel.x2 = anchor.x - (anchor.x - vpWheel.x2) / zRatio;
            vpWheel.y2 = anchor.y - (anchor.y - vpWheel.y2) / zRatio;
            vpWheel.zoom = nextZ;
            vpWheel.localCtrlSeq = ++viewportCtrlSeq;
            options.onControlPlayerViewport({
              playerId: vpWheel.playerId,
              action: 'zoom',
              factor: Math.round(zRatio * 10000) / 10000,
              anchorWorldX: Math.round(anchor.x * 10) / 10,
              anchorWorldY: Math.round(anchor.y * 10) / 10,
              ctrlSeq: vpWheel.localCtrlSeq,
            });
          }
          return;
        }
      }
      panAnim = null;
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
      emitLocalViewport(false);
    }

    function isSupportedPdfFile(file) {
      if (!file) return false;
      var t = String(file.type || '').toLowerCase();
      var n = String(file.name || '').toLowerCase();
      return t === 'application/pdf' || /\.pdf$/.test(n);
    }

    function normalizeDroppedUrl(raw) {
      var trimmed = String(raw || '').trim();
      if (!trimmed) return '';
      if (trimmed.indexOf('//') === 0) trimmed = 'https:' + trimmed;
      return C.isValidImageUrl(trimmed) ? trimmed : '';
    }

    function normalizeDroppedMediaUrl(raw) {
      var trimmed = String(raw || '').trim();
      if (!trimmed) return '';
      if (trimmed.indexOf('//') === 0) trimmed = 'https:' + trimmed;
      if (/^(javascript|vbscript):/i.test(trimmed)) return '';
      if (/^data:text\/html/i.test(trimmed)) return '';
      if (/^data:application\/pdf;base64,/i.test(trimmed)) return trimmed;
      if (/^https?:\/\//i.test(trimmed)) {
        var clean = trimmed.split('#')[0].split('?')[0].toLowerCase();
        if (/\.pdf$/.test(clean) || /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/.test(clean)) return trimmed;
      }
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
            var validSrc = normalizeDroppedMediaUrl(rawSrc) || normalizeDroppedUrl(rawSrc);
            if (validSrc) return validSrc;
          }
          var links = doc.querySelectorAll('a[href]');
          for (var k = 0; k < links.length; k++) {
            var rawHref = links[k].getAttribute('href') || '';
            var validHref = normalizeDroppedMediaUrl(rawHref);
            if (validHref) return validHref;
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
          var validUri = normalizeDroppedMediaUrl(line);
          if (validUri) return validUri;
        }
      }
      var plain = '';
      try { plain = dt.getData('text/plain') || ''; } catch (e) {}
      if (plain) {
        var trimmed = plain.trim();
        if (trimmed.indexOf('\n') === -1 && /^(https?:\/\/|\/\/|data:(image|application\/pdf))/i.test(trimmed)) {
          var validPlain = normalizeDroppedMediaUrl(trimmed);
          if (validPlain) return validPlain;
        }
      }
      return '';
    }

    function onDragOver(e) {
      if (state.role !== 'dm') return;
      var types = e.dataTransfer ? Array.from(e.dataTransfer.types || []) : [];
      var hasTokenDrag = Boolean(options.onDropNewToken) && (types.indexOf('application/x-vtt-token') !== -1 || Boolean(activeDragNewToken));
      var hasFileDrag = (Boolean(options.onDropLightboxFiles) || Boolean(options.onDropImageFiles) || Boolean(options.onDropMapFiles)) && types.indexOf('Files') !== -1;
      var hasUrlDrag = (Boolean(options.onDropLightboxUrls) || Boolean(options.onDropImageUrls)) && (
        types.indexOf('text/uri-list') !== -1 ||
        types.indexOf('text/html') !== -1 ||
        types.indexOf('text/plain') !== -1
      );
      if (!hasTokenDrag && !hasFileDrag && !hasUrlDrag) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      if (hasTokenDrag) {
        var size = (activeDragNewToken && activeDragNewToken.sizeCells) || 1;
        var cell = computeDropCell(e.clientX, e.clientY, size);
        dropPreview = { gridX: cell.gridX, gridY: cell.gridY, sizeCells: size };
      } else {
        dropPreview = null;
      }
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

      // 2. Check dropped .map files (optionally with accompanying image files).
      if (options.onDropMapFiles && dt && dt.files && dt.files.length) {
        var droppedFiles = Array.prototype.slice.call(dt.files);
        var mapFiles = droppedFiles.filter(function (f) {
          return /\.map$/i.test(String(f.name || ''));
        });
        if (mapFiles.length) {
          e.preventDefault();
          options.onDropMapFiles(droppedFiles);
          return;
        }
      }

      // 3. Check dropped local PC image or PDF files (PDFs open directly in Lightbox; images open the battleground Import dialog).
      if (dt && dt.files && dt.files.length) {
        var mediaFiles = Array.prototype.slice.call(dt.files).filter(function (f) {
          var isImg = C.isSupportedImageFile ? C.isSupportedImageFile(f) : /^image\//i.test(String(f.type || ''));
          return isImg || isSupportedPdfFile(f);
        });
        if (mediaFiles.length) {
          e.preventDefault();
          var fCell = computeDropCell(e.clientX, e.clientY, 1);
          var pdfFiles = mediaFiles.filter(function (f) { return isSupportedPdfFile(f); });
          var imgFiles = mediaFiles.filter(function (f) { return !isSupportedPdfFile(f); });
          if (pdfFiles.length && options.onDropLightboxFiles) {
            options.onDropLightboxFiles({
              files: pdfFiles,
              gridX: fCell.gridX,
              gridY: fCell.gridY,
              clientX: e.clientX,
              clientY: e.clientY,
            });
          }
          if (imgFiles.length) {
            if (options.onDropImageFiles) {
              options.onDropImageFiles({
                files: imgFiles,
                gridX: fCell.gridX,
                gridY: fCell.gridY,
                clientX: e.clientX,
                clientY: e.clientY,
              });
            } else if (options.onDropLightboxFiles) {
              options.onDropLightboxFiles({
                files: imgFiles,
                gridX: fCell.gridX,
                gridY: fCell.gridY,
                clientX: e.clientX,
                clientY: e.clientY,
              });
            }
          }
          return;
        }
      }

      // 4. Check dropped image or PDF URL from another browser window/tab.
      if (dt) {
        var droppedUrl = extractDroppedImageUrl(dt);
        if (droppedUrl) {
          e.preventDefault();
          var uCell = computeDropCell(e.clientX, e.clientY, 1);
          var isPdfUrl = /^data:application\/pdf/i.test(droppedUrl) || /\.pdf(?:[?#]|$)/i.test(droppedUrl.split('#')[0].split('?')[0]);
          if (isPdfUrl && options.onDropLightboxUrls) {
            options.onDropLightboxUrls({
              urls: [droppedUrl],
              gridX: uCell.gridX,
              gridY: uCell.gridY,
              clientX: e.clientX,
              clientY: e.clientY,
            });
            return;
          }
          if (!isPdfUrl && options.onDropImageUrls) {
            options.onDropImageUrls({
              urls: [droppedUrl],
              gridX: uCell.gridX,
              gridY: uCell.gridY,
              clientX: e.clientX,
              clientY: e.clientY,
            });
            return;
          }
          if (options.onDropLightboxUrls) {
            options.onDropLightboxUrls({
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
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('dragover', onDragOver);
    canvas.addEventListener('dragleave', onDragLeave);
    canvas.addEventListener('drop', onDrop);

    getImage(state.room.bgImageUrl, true);
    if (state.room.underlayAnimation && state.room.underlayAnimation.imageUrl) {
      getImage(state.room.underlayAnimation.imageUrl, false);
    }
    if (state.room.overlayAnimation && state.room.overlayAnimation.imageUrl) {
      getImage(state.room.overlayAnimation.imageUrl, false);
    }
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
          if (state.room.underlayAnimation && state.room.underlayAnimation.imageUrl) {
            getImage(state.room.underlayAnimation.imageUrl, false);
          }
          if (state.room.overlayAnimation && state.room.overlayAnimation.imageUrl) {
            getImage(state.room.overlayAnimation.imageUrl, false);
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
        if (patch.fogItems) {
          state.fogItems = patch.fogItems;
          syncFogAnimState(state.fogItems);
        }
        if (typeof patch.dmFogOpacity === 'number') state.dmFogOpacity = Math.max(0, Math.min(1, patch.dmFogOpacity));
        if (patch.showTokenNames !== undefined) state.showTokenNames = Boolean(patch.showTokenNames);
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
      setToolMode: function (mode) {
        var nextKind = measureToolKind(mode);
        if (activeMeasure && (!nextKind || nextKind !== activeMeasure.kind)) {
          clearActiveMeasure(true);
        }
        state.toolMode = mode;
        updateCursor();
      },
      setConeAngle: function (angleDeg) {
        measureConeAngle = normalizeConeAngle(angleDeg);
        if (activeMeasure && activeMeasure.kind === 'cone') {
          activeMeasure.coneAngle = measureConeAngle;
          if (activeMeasure.shared) emitMeasureUpdate(true);
        }
      },
      setBeamWidth: function (widthUnits, widthCells) {
        var u = Number(widthUnits);
        measureBeamWidthUnits = (isFinite(u) && u > 0) ? Math.round(u * 10) / 10 : 5;
        var c = Number(widthCells);
        if (isFinite(c) && c > 0) {
          measureBeamWidthCells = Math.max(0.05, Math.min(50, c));
        } else {
          var ups = (M && M.normalizeUnitsPerSquare) ? M.normalizeUnitsPerSquare(state.room && state.room.unitsPerSquare) : 5;
          measureBeamWidthCells = Math.max(0.05, measureBeamWidthUnits / ups);
        }
        if (activeMeasure && activeMeasure.kind === 'beam') {
          activeMeasure.beamWidthUnits = measureBeamWidthUnits;
          activeMeasure.beamWidthCells = measureBeamWidthCells;
          if (activeMeasure.shared) emitMeasureUpdate(true);
        }
      },
      setRemoteMeasure: function (m) {
        if (!m || !m.senderPlayerId) return;
        if (m.senderPlayerId === state.playerId) return;
        remoteMeasures[m.senderPlayerId] = m;
      },
      clearRemoteMeasure: function (senderId) {
        if (senderId) {
          delete remoteMeasures[senderId];
        } else {
          remoteMeasures = Object.create(null);
        }
      },
      cancelMeasure: function () {
        return clearActiveMeasure(true);
      },
      zoomBy: function (delta) {
        state.zoom = Math.max(0.3, Math.min(2.5, Number((state.zoom + delta).toFixed(2))));
        updateZoomLabel();
        emitLocalViewport(true);
      },
      setPlayerViewport: function (vp) {
        if (state.role !== 'dm' || !vp || !vp.playerId) return;
        var existing = playerViewports[vp.playerId];
        if (existing) {
          if (existing.localCtrlSeq && (vp.ackCtrlSeq || 0) < existing.localCtrlSeq) {
            return;
          }
          if (vp.seq && existing.seq && vp.seq < existing.seq && !(vp.ackCtrlSeq && vp.ackCtrlSeq >= existing.localCtrlSeq)) {
            return;
          }
        }
        playerViewports[vp.playerId] = {
          playerId: vp.playerId,
          x1: Number(vp.x1) || 0,
          y1: Number(vp.y1) || 0,
          x2: Number(vp.x2) || 0,
          y2: Number(vp.y2) || 0,
          zoom: Math.max(0.3, Math.min(2.5, Number(vp.zoom) || 1)),
          visible: Boolean(vp.visible),
          isFullscreen: Boolean(vp.isFullscreen),
          seq: Number(vp.seq) || 0,
          ackCtrlSeq: Number(vp.ackCtrlSeq) || 0,
          localCtrlSeq: existing ? (existing.localCtrlSeq || 0) : 0,
          shownOrder: existing ? (existing.shownOrder || ++playerViewportOrder) : ++playerViewportOrder,
        };
      },
      clearPlayerViewport: function (playerId) {
        if (playerId) {
          delete playerViewports[playerId];
          if (hoverViewportPlayerId === playerId) hoverViewportPlayerId = null;
        } else {
          playerViewports = Object.create(null);
          hoverViewportPlayerId = null;
        }
        updateCursor();
      },
      setWatchingLocalViewport: function (watching) {
        isWatchingLocalViewport = Boolean(watching);
        if (isWatchingLocalViewport) {
          lastViewportEmitKey = '';
          emitLocalViewport(true, 0);
        } else if (viewportEmitTimer) {
          clearTimeout(viewportEmitTimer);
          viewportEmitTimer = null;
        }
      },
      reportViewportNow: function (ackCtrlSeq) {
        if (!isWatchingLocalViewport) return;
        lastViewportEmitKey = '';
        emitLocalViewport(true, ackCtrlSeq || 0);
      },
      applyRemoteViewportControl: function (ctrl) {
        if (state.role === 'dm' || !ctrl) return;
        panAnim = null;
        if (ctrl.action === 'pan') {
          var pdx = Number(ctrl.deltaWorldX) || 0;
          var pdy = Number(ctrl.deltaWorldY) || 0;
          state.panX -= pdx * state.zoom;
          state.panY -= pdy * state.zoom;
        } else if (ctrl.action === 'zoom') {
          var zf = Number(ctrl.factor) || 1;
          var axw = Number(ctrl.anchorWorldX);
          var ayw = Number(ctrl.anchorWorldY);
          if (isFinite(zf) && zf > 0 && isFinite(axw) && isFinite(ayw)) {
            var nextZ = Math.max(0.3, Math.min(2.5, state.zoom * zf));
            var ax = axw * state.zoom + state.panX;
            var ay = ayw * state.zoom + state.panY;
            state.panX = ax - axw * nextZ;
            state.panY = ay - ayw * nextZ;
            state.zoom = nextZ;
            updateZoomLabel();
          }
        }
        var nextAck = Number(ctrl.ctrlSeq) || 0;
        if (nextAck > lastAckedCtrlSeq) lastAckedCtrlSeq = nextAck;
        lastViewportEmitKey = '';
        emitLocalViewport(true, lastAckedCtrlSeq);
      },
      fitToViewport: fitToViewport,
      centerOnWorldCoords: centerOnWorldCoords,
      centerOnCell: function (col, row, obstacles, animateMs) {
        var c = Number(col);
        var r = Number(row);
        if (!isFinite(c) || !isFinite(r)) return false;
        return centerOnWorldCoords(c * state.room.cellSize, r * state.room.cellSize, obstacles, animateMs);
      },
      centerOnToken: function (token, obstacles, animateMs) {
        if (!token) return false;
        var span = Math.max(1, token.sizeCells || 1) * state.room.cellSize;
        var worldCX = token.gridX * state.room.cellSize + span / 2;
        var worldCY = token.gridY * state.room.cellSize + span / 2;
        return centerOnWorldCoords(worldCX, worldCY, obstacles, animateMs);
      },
      setActiveDragToken: function (payload) { activeDragNewToken = payload; },
      startMovingItem: function (itemId) {
        var it = (state.items || []).find(function (x) { return x.id === itemId; });
        if (!it) return false;
        rotatingItem = null;
        movingItem = { itemId: it.id, targetGridX: it.gridX, targetGridY: it.gridY };
        state.selectedItemId = it.id;
        updateCursor();
        return true;
      },
      cancelMovingItem: cancelMovingItem,
      startRotatingItem: function (itemId) {
        var it = (state.items || []).find(function (x) { return x.id === itemId; });
        if (!it) return false;
        movingItem = null;
        var startRot = normalizeRotation(it.rotation || 0);
        rotatingItem = { itemId: it.id, startRotation: startRot, targetRotation: startRot };
        state.selectedItemId = it.id;
        updateCursor();
        return true;
      },
      cancelRotatingItem: cancelRotatingItem,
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
        clearPendingPing();
        if (measureEmitTimer) {
          clearTimeout(measureEmitTimer);
          measureEmitTimer = null;
        }
        if (viewportEmitTimer) {
          clearTimeout(viewportEmitTimer);
          viewportEmitTimer = null;
        }
        if (viewportPanEmitTimer) {
          clearTimeout(viewportPanEmitTimer);
          viewportPanEmitTimer = null;
        }
        activeMeasure = null;
        panAnim = null;
        cancelAnimationFrame(rafId);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onWindowBlur);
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
