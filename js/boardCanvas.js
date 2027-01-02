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
      selectedObstacleId: null,
      selectedLightId: null,
      fogItems: options.fogItems || [],
      obstacles: options.obstacles || [],
      lights: options.lights || [],
      fogGridSnap: options.fogGridSnap !== false,
      obstacleHighlight: Boolean(options.obstacleHighlight),
      dmVisibilityMode: options.dmVisibilityMode || 'all_map',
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
    var draftFogPoly = null;
    var hoverFogPreview = null;
    var appendFogItemId = null;
    var cancelFogAt = 0;
    var draftObstaclePoly = null;
    var hoverObstaclePreview = null;
    var hoverLightPreview = null;
    var cancelObstacleAt = 0;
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
      underlay: { offsetX: 0, offsetY: 0, pattern: null, patternUrl: '', patternImg: null, patternBrightness: 0 },
      overlay: { offsetX: 0, offsetY: 0, pattern: null, patternUrl: '', patternImg: null, patternBrightness: 0 },
    };
    var tintedBgCache = { url: '', img: null, hue: '#ffffff', canvas: null };

    function getTintedBgSource(bgEntry, url, hue) {
      if (!bgEntry || !bgEntry.img) return null;
      var normHue = (M && M.normalizeLightHue) ? M.normalizeLightHue(hue) : String(hue || '#ffffff').trim().toLowerCase();
      if (!normHue || normHue === '#ffffff') return bgEntry.img;
      if (tintedBgCache.url === url && tintedBgCache.img === bgEntry.img && tintedBgCache.hue === normHue && tintedBgCache.canvas) {
        return tintedBgCache.canvas;
      }
      var iw = bgEntry.img.naturalWidth || bgEntry.img.width || 0;
      var ih = bgEntry.img.naturalHeight || bgEntry.img.height || 0;
      if (iw <= 0 || ih <= 0 || typeof document === 'undefined' || typeof document.createElement !== 'function') {
        return bgEntry.img;
      }
      try {
        var off = document.createElement('canvas');
        off.width = iw;
        off.height = ih;
        var octx = off.getContext('2d');
        if (!octx) return bgEntry.img;
        octx.drawImage(bgEntry.img, 0, 0, iw, ih);
        octx.globalCompositeOperation = 'multiply';
        octx.fillStyle = normHue;
        octx.fillRect(0, 0, iw, ih);
        octx.globalCompositeOperation = 'destination-in';
        octx.drawImage(bgEntry.img, 0, 0, iw, ih);
        octx.globalCompositeOperation = 'source-over';
        tintedBgCache.url = url;
        tintedBgCache.img = bgEntry.img;
        tintedBgCache.hue = normHue;
        tintedBgCache.canvas = off;
        return off;
      } catch (e) {
        return bgEntry.img;
      }
    }

    var EXCLUDED_VIS_CONDS = { blinded: true, unconscious: true, dead: true };
    var visCache = { key: '', polygons: [] };
    var visMaskCanvas = null;

    function getEffectiveVisibilityMode() {
      var r = state.room;
      var blockingOn = (M && M.normalizeObstaclesBlockLight)
        ? M.normalizeObstaclesBlockLight(r && r.obstaclesBlockLight)
        : !(r && r.obstaclesBlockLight === false);
      if (!blockingOn) return 'all_map';
      if (state.role !== 'dm') return 'player';
      var mode = state.dmVisibilityMode || 'all_map';
      if (mode === 'player' || mode === 'enemies' || mode === 'all_tokens') return mode;
      return 'all_map';
    }

    function isVisibilityMaskEnforced() {
      return getEffectiveVisibilityMode() !== 'all_map';
    }

    function isTokenExcludedFromVision(token) {
      if (!token) return true;
      var conds = (C && C.normalizeConditions) ? C.normalizeConditions(token.conditions) : (Array.isArray(token.conditions) ? token.conditions : []);
      for (var i = 0; i < conds.length; i++) {
        if (EXCLUDED_VIS_CONDS[conds[i]]) return true;
      }
      return false;
    }

    function buildVisibilityCacheKey(mode, room) {
      var cols = Math.max(1, Number(room && room.gridCols) || 30);
      var rows = Math.max(1, Number(room && room.gridRows) || 30);
      var parts = [mode, cols, rows];
      var obs = state.obstacles || [];
      for (var i = 0; i < obs.length; i++) {
        var ob = obs[i];
        if (!ob || ob.active === false || !Array.isArray(ob.points) || ob.points.length < 2) continue;
        parts.push(ob.closed ? 'C' : 'O');
        for (var j = 0; j < ob.points.length; j++) {
          parts.push(Math.round((Number(ob.points[j].x) || 0) * 1000) + ',' + Math.round((Number(ob.points[j].y) || 0) * 1000));
        }
      }
      parts.push('|T|');
      var toks = state.tokens || [];
      for (var ti = 0; ti < toks.length; ti++) {
        var t = toks[ti];
        if (!t) continue;
        if (mode === 'player' && t.tokenType === 'enemy') continue;
        if (mode === 'enemies' && t.tokenType !== 'enemy') continue;
        if (isTokenExcludedFromVision(t)) continue;
        var sz = Math.max(1, Math.round(Number(t.sizeCells) || 1));
        parts.push(
          (t.id || ti) + ':' +
          Math.round((Number(t.gridX) || 0) * 1000) + ',' +
          Math.round((Number(t.gridY) || 0) * 1000) + ':' +
          sz
        );
      }
      return parts.join(';');
    }

    function buildVisibilitySegmentsAndEndpoints(room) {
      var cols = Math.max(1, Number(room && room.gridCols) || 30);
      var rows = Math.max(1, Number(room && room.gridRows) || 30);
      var segments = [
        { ax: 0, ay: 0, bx: cols, by: 0 },
        { ax: cols, ay: 0, bx: cols, by: rows },
        { ax: cols, ay: rows, bx: 0, by: rows },
        { ax: 0, ay: rows, bx: 0, by: 0 },
      ];
      var epMap = Object.create(null);
      var endpoints = [];
      function addPoint(x, y) {
        var rx = Math.max(0, Math.min(cols, x));
        var ry = Math.max(0, Math.min(rows, y));
        var k = Math.round(rx * 10000) + ':' + Math.round(ry * 10000);
        if (!epMap[k]) {
          epMap[k] = true;
          endpoints.push({ x: rx, y: ry });
        }
      }
      function addSeg(ax, ay, bx, by) {
        var dx = bx - ax;
        var dy = by - ay;
        if (dx * dx + dy * dy < 1e-10) return;
        segments.push({ ax: ax, ay: ay, bx: bx, by: by });
        addPoint(ax, ay);
        addPoint(bx, by);
      }
      addPoint(0, 0);
      addPoint(cols, 0);
      addPoint(cols, rows);
      addPoint(0, rows);

      var obs = state.obstacles || [];
      for (var i = 0; i < obs.length; i++) {
        var ob = obs[i];
        if (!ob || ob.active === false || !Array.isArray(ob.points) || ob.points.length < 2) continue;
        var pts = ob.points;
        for (var j = 0; j < pts.length - 1; j++) {
          addSeg(Number(pts[j].x) || 0, Number(pts[j].y) || 0, Number(pts[j + 1].x) || 0, Number(pts[j + 1].y) || 0);
        }
        if (ob.closed && pts.length >= 3) {
          var last = pts[pts.length - 1];
          addSeg(Number(last.x) || 0, Number(last.y) || 0, Number(pts[0].x) || 0, Number(pts[0].y) || 0);
        }
      }
      return { segments: segments, endpoints: endpoints };
    }

    function computeVisibilityPolygon(origin, segments, endpoints) {
      var ox = origin.x;
      var oy = origin.y;
      var eps = 0.00005;
      var angles = [];
      for (var i = 0; i < endpoints.length; i++) {
        var pt = endpoints[i];
        var dx = pt.x - ox;
        var dy = pt.y - oy;
        if (dx * dx + dy * dy < 1e-10) continue;
        var a = Math.atan2(dy, dx);
        angles.push(a - eps, a, a + eps);
      }
      if (!angles.length) return null;

      var hits = [];
      var segLen = segments.length;
      for (var ai = 0; ai < angles.length; ai++) {
        var ang = angles[ai];
        if (ang <= -Math.PI) ang += Math.PI * 2;
        else if (ang > Math.PI) ang -= Math.PI * 2;
        var rdx = Math.cos(ang);
        var rdy = Math.sin(ang);
        var bestT = Infinity;
        var bestX = ox;
        var bestY = oy;
        for (var si = 0; si < segLen; si++) {
          var seg = segments[si];
          var sdx = seg.bx - seg.ax;
          var sdy = seg.by - seg.ay;
          var denom = rdx * sdy - rdy * sdx;
          if (denom > -1e-10 && denom < 1e-10) continue;
          var qpx = seg.ax - ox;
          var qpy = seg.ay - oy;
          var t = (qpx * sdy - qpy * sdx) / denom;
          if (t < 0 || t >= bestT) continue;
          var u = (qpx * rdy - qpy * rdx) / denom;
          if (u >= -1e-6 && u <= 1 + 1e-6) {
            bestT = t;
            bestX = ox + rdx * t;
            bestY = oy + rdy * t;
          }
        }
        if (isFinite(bestT)) {
          hits.push({ angle: ang, x: bestX, y: bestY });
        }
      }
      if (hits.length < 3) return null;
      hits.sort(function (a, b) { return a.angle - b.angle; });
      var poly = [];
      for (var hi = 0; hi < hits.length; hi++) {
        var h = hits[hi];
        if (poly.length > 0) {
          var prev = poly[poly.length - 1];
          if ((h.x - prev.x) * (h.x - prev.x) + (h.y - prev.y) * (h.y - prev.y) < 1e-7) continue;
        }
        poly.push({ x: h.x, y: h.y });
      }
      return poly.length >= 3 ? poly : null;
    }

    function getCachedVisibilityPolygons(room) {
      var mode = getEffectiveVisibilityMode();
      if (mode === 'all_map') return null;
      var key = buildVisibilityCacheKey(mode, room);
      if (visCache.key === key) return visCache.polygons;

      var cols = Math.max(1, Number(room && room.gridCols) || 30);
      var rows = Math.max(1, Number(room && room.gridRows) || 30);
      var toks = state.tokens || [];
      var origins = [];
      var originSeen = Object.create(null);

      for (var ti = 0; ti < toks.length; ti++) {
        var t = toks[ti];
        if (!t) continue;
        if (mode === 'player' && t.tokenType === 'enemy') continue;
        if (mode === 'enemies' && t.tokenType !== 'enemy') continue;
        if (isTokenExcludedFromVision(t)) continue;
        var sz = Math.max(1, Math.round(Number(t.sizeCells) || 1));
        var gx0 = Number(t.gridX) || 0;
        var gy0 = Number(t.gridY) || 0;
        for (var dx = 0; dx < sz; dx++) {
          for (var dy = 0; dy < sz; dy++) {
            var cx = gx0 + dx + 0.5;
            var cy = gy0 + dy + 0.5;
            if (cx <= 0 || cx >= cols || cy <= 0 || cy >= rows) continue;
            var ok = Math.round(cx * 1000) + ':' + Math.round(cy * 1000);
            if (!originSeen[ok]) {
              originSeen[ok] = true;
              origins.push({ x: cx, y: cy });
            }
          }
        }
      }

      var polygons = [];
      if (origins.length > 0) {
        var geom = buildVisibilitySegmentsAndEndpoints(room);
        for (var oi = 0; oi < origins.length; oi++) {
          var p = computeVisibilityPolygon(origins[oi], geom.segments, geom.endpoints);
          if (p) polygons.push(p);
        }
      }
      visCache.key = key;
      visCache.polygons = polygons;
      return polygons;
    }

    function isPointInPolygon(px, py, poly) {
      var inside = false;
      for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        var xi = poly[i].x, yi = poly[i].y;
        var xj = poly[j].x, yj = poly[j].y;
        var intersect = ((yi > py) !== (yj > py)) &&
          (px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-12) + xi);
        if (intersect) inside = !inside;
      }
      return inside;
    }

    function isWorldGridPointVisible(gx, gy) {
      var polys = getCachedVisibilityPolygons(state.room);
      if (polys === null) return true;
      for (var i = 0; i < polys.length; i++) {
        if (isPointInPolygon(gx, gy, polys[i])) return true;
      }
      return false;
    }

    function drawVisibilityMask(ctx, room, viewW, viewH, dpr, boardFill, boardScreenRect) {
      var polys = getCachedVisibilityPolygons(room);
      if (polys === null) return;
      var maskAlpha = state.role === 'dm'
        ? Math.max(0, Math.min(1, isFinite(Number(state.dmFogOpacity)) ? Number(state.dmFogOpacity) : 0.4))
        : 1;
      if (maskAlpha <= 0.001) return;
      if (polys.length === 0) {
        // No active sighted tokens for this view: obscure entire battlemap
        ctx.save();
        ctx.globalAlpha = maskAlpha;
        ctx.fillStyle = boardFill;
        ctx.fillRect(boardScreenRect.x, boardScreenRect.y, boardScreenRect.w, boardScreenRect.h);
        ctx.restore();
        return;
      }
      if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;
      var mw = Math.max(1, Math.round(viewW * dpr));
      var mh = Math.max(1, Math.round(viewH * dpr));
      if (!visMaskCanvas) {
        visMaskCanvas = document.createElement('canvas');
      }
      if (visMaskCanvas.width !== mw || visMaskCanvas.height !== mh) {
        visMaskCanvas.width = mw;
        visMaskCanvas.height = mh;
      }
      var mctx = visMaskCanvas.getContext('2d');
      if (!mctx) return;

      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.clearRect(0, 0, mw, mh);
      mctx.scale(dpr, dpr);
      mctx.globalCompositeOperation = 'source-over';
      mctx.fillStyle = boardFill;
      mctx.fillRect(boardScreenRect.x, boardScreenRect.y, boardScreenRect.w, boardScreenRect.h);

      mctx.globalCompositeOperation = 'destination-out';
      mctx.fillStyle = '#000000';
      var cellScale = room.cellSize * state.zoom;
      mctx.beginPath();
      for (var pi = 0; pi < polys.length; pi++) {
        var poly = polys[pi];
        if (!poly || poly.length < 3) continue;
        mctx.moveTo(state.panX + poly[0].x * cellScale, state.panY + poly[0].y * cellScale);
        for (var vi = 1; vi < poly.length; vi++) {
          mctx.lineTo(state.panX + poly[vi].x * cellScale, state.panY + poly[vi].y * cellScale);
        }
        mctx.closePath();
      }
      mctx.fill('nonzero');
      mctx.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.beginPath();
      ctx.rect(boardScreenRect.x, boardScreenRect.y, boardScreenRect.w, boardScreenRect.h);
      ctx.clip();
      ctx.globalAlpha = maskAlpha;
      ctx.drawImage(visMaskCanvas, 0, 0, viewW, viewH);
      ctx.restore();
    }

    // ---- Dynamic Light Objects Engine (flat 2/3 range + linear falloff, obstacle shadows, flicker, exact weighted hue) ----
    var LIGHTMAP_MAX_DIM = 320;
    var lightMapCanvas = null;
    var lightMapCtx = null;
    var lightMapImageData = null;
    var lightShadowCanvas = null;
    var lightShadowCtx = null;
    var lightSumW = null;
    var lightSumR = null;
    var lightSumG = null;
    var lightSumB = null;
    var lightMapW = 0;
    var lightMapH = 0;
    var lightLastFrameKey = '';
    var lightFootprintCache = new Map();
    var lightningScheduleCache = new Map();

    function hashStringToSeed(str) {
      var s = String(str || '');
      var h = 2166136261;
      for (var i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return (h >>> 0) / 4294967296;
    }

    function hexToRgb01(hex) {
      var h = (M && M.normalizeLightHue) ? M.normalizeLightHue(hex) : (typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#ffffff');
      return {
        r: parseInt(h.slice(1, 3), 16) / 255,
        g: parseInt(h.slice(3, 5), 16) / 255,
        b: parseInt(h.slice(5, 7), 16) / 255,
      };
    }

    function computeLightFalloff(distUnits, rangeUnits) {
      if (!isFinite(rangeUnits) || rangeUnits <= 0 || !isFinite(distUnits) || distUnits >= rangeUnits) return 0;
      var twoThirdsRange = rangeUnits * (2 / 3);
      if (distUnits <= twoThirdsRange) return 1;
      var val = (rangeUnits - distUnits) / (rangeUnits - twoThirdsRange);
      return val <= 0 ? 0 : (val >= 1 ? 1 : val);
    }

    function getLightFlickerFactor(light, timeMs) {
      var mode = (M && M.normalizeLightFlicker)
        ? M.normalizeLightFlicker(light && light.flicker)
        : String((light && light.flicker) || 'standard').toLowerCase();
      if (mode === 'standard') return 1;
      var seed = hashStringToSeed(light && (light.id || light.name || 'light')) * 97.31;
      var t = (Number(timeMs) || 0) * 0.001 + seed;
      if (mode === 'fire') {
        var w = 0.86 +
          0.075 * Math.sin(t * 6.7) +
          0.045 * Math.sin(t * 14.3 + 1.1) +
          0.03 * Math.sin(t * 24.9 + 2.4);
        var dipWave = Math.sin(t * 2.1 + 0.7);
        if (dipWave > 0.90) w -= (dipWave - 0.90) * 1.1;
        return Math.max(0.56, Math.min(1, w));
      }
      if (mode === 'fluorescent') {
        var cycle = t % 4.6;
        var slot = Math.floor(t / 4.6);
        var jitter = Math.abs(Math.sin(slot * 12.9898 + seed));
        if (jitter > 0.35 && cycle < 0.48) {
          var fWave = Math.sin(cycle * 92 + seed * 10);
          if (fWave < -0.25) return 0.16;
          if (fWave < 0.35) return 0.58;
        }
        return 0.985 + 0.015 * Math.sin(t * 60);
      }
      if (mode === 'malfunction') {
        // Sporadic very short complete off-on dropouts
        var bucket = Math.floor(t * 7.5);
        var h1 = Math.sin(bucket * 127.1 + seed * 311.7) * 43758.5453;
        var r1 = h1 - Math.floor(h1);
        if (r1 < 0.045) return 0;
        if (r1 < 0.062 && (t * 7.5 - bucket) < 0.45) return 0;
        return 1;
      }
      if (mode === 'lightning') {
        return getLightningFlickerFactor(light, seed);
      }
      return 1;
    }

    function lightningRand(a, b, c) {
      var x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453123;
      return x - Math.floor(x);
    }

    function lightningFlashPulse(elapsed, t0, decaySec, amp) {
      var dt = elapsed - t0;
      if (dt < 0) return amp * Math.exp(dt / 0.015);
      return amp * Math.exp(-dt / decaySec);
    }

    function getLightningFlickerFactor(light, seed) {
      var STRIKE_DUR = 2.0;
      var BLOCK_SEC = 43200; // 12-hour epoch block so clients stay synced & fast
      var nowSec = Date.now() * 0.001;
      var blockIdx = Math.floor(nowSec / BLOCK_SEC);
      var relSec = nowSec - blockIdx * BLOCK_SEC;
      var cacheKey = String((light && (light.id || light.name)) || 'lightning') + '|' + blockIdx;

      if (lightningScheduleCache.size > 64) lightningScheduleCache.clear();
      var entry = lightningScheduleCache.get(cacheKey);
      if (!entry || relSec < entry.strikeStart) {
        var initWait = 10 + 20 * lightningRand(blockIdx, 0, seed + 0.17);
        entry = {
          k: 0,
          strikeStart: initWait,
          strikeEnd: initWait + STRIKE_DUR,
          nextStrikeStart: initWait + STRIKE_DUR + (10 + 20 * lightningRand(blockIdx, 0, seed + 0.31)),
        };
      }
      while (relSec >= entry.nextStrikeStart) {
        var nk = entry.k + 1;
        var ns = entry.nextStrikeStart;
        var waitDur = 10 + 20 * lightningRand(blockIdx, nk, seed + 0.31);
        entry = {
          k: nk,
          strikeStart: ns,
          strikeEnd: ns + STRIKE_DUR,
          nextStrikeStart: ns + STRIKE_DUR + waitDur,
        };
      }
      lightningScheduleCache.set(cacheKey, entry);

      if (relSec < entry.strikeStart || relSec >= entry.strikeEnd) return 0;

      var elapsed = relSec - entry.strikeStart;
      var k = entry.k;
      var r1 = lightningRand(blockIdx, k, seed + 0.41);
      var r2 = lightningRand(blockIdx, k, seed + 0.53);
      var r3 = lightningRand(blockIdx, k, seed + 0.67);
      var r4 = lightningRand(blockIdx, k, seed + 0.79);
      var r5 = lightningRand(blockIdx, k, seed + 0.89);
      var r6 = lightningRand(blockIdx, k, seed + 1.03);
      var r7 = lightningRand(blockIdx, k, seed + 1.19);
      var r8 = lightningRand(blockIdx, k, seed + 1.31);
      var r9 = lightningRand(blockIdx, k, seed + 1.49);
      var r10 = lightningRand(blockIdx, k, seed + 1.63);
      var r11 = lightningRand(blockIdx, k, seed + 1.77);
      var r12 = lightningRand(blockIdx, k, seed + 1.91);
      var r13 = lightningRand(blockIdx, k, seed + 2.07);
      var r14 = lightningRand(blockIdx, k, seed + 2.23);
      var r15 = lightningRand(blockIdx, k, seed + 2.39);

      var p1 = lightningFlashPulse(elapsed, 0.05 + 0.07 * r1, 0.06 + 0.05 * r2, 0.70 + 0.30 * r3);
      var p2 = lightningFlashPulse(elapsed, 0.28 + 0.14 * r4, 0.11 + 0.07 * r5, 1.00);
      var p3 = lightningFlashPulse(elapsed, 0.68 + 0.24 * r6, 0.08 + 0.06 * r7, 0.55 + 0.35 * r8);
      var p4 = lightningFlashPulse(elapsed, 1.15 + 0.24 * r9, 0.08 + 0.06 * r10, 0.45 + 0.40 * r11);
      var p5 = lightningFlashPulse(elapsed, 1.56 + 0.16 * r12, 0.07 + 0.04 * r13, 0.25 + 0.30 * r14);

      var val = Math.max(p1, p2, p3, p4, p5);
      val *= (0.86 + 0.14 * Math.sin(elapsed * 72 + r15 * 6.283185));
      if (elapsed < 0.02) val *= (elapsed / 0.02);
      if (elapsed > 1.82) val *= Math.max(0, (STRIKE_DUR - elapsed) / 0.18);
      return val <= 0 ? 0 : (val >= 1 ? 1 : val);
    }

    function getActiveRenderLights(room) {
      var list = state.lights || [];
      var out = [];
      for (var i = 0; i < list.length; i++) {
        var lt = list[i];
        if (!lt || lt.active === false) continue;
        var isDragged = drag && drag.mode === 'light' && drag.lightId === lt.id;
        var lx = isDragged ? drag.targetX : (Number(lt.x) || 0);
        var ly = isDragged ? drag.targetY : (Number(lt.y) || 0);
        out.push({
          id: lt.id || ('l_' + i),
          name: lt.name || 'Light',
          x: lx,
          y: ly,
          range: Number(lt.range) || ((Number(room && room.unitsPerSquare) || 5) * 6),
          color: lt.color || '#ffffff',
          flicker: lt.flicker || 'standard',
        });
      }
      var dvGroupMode = (state.role !== 'dm') ? 'player' : (state.dmVisibilityMode || 'all_map');
      var toks = state.tokens || [];
      for (var ti = 0; ti < toks.length; ti++) {
        var t = toks[ti];
        if (!t) continue;
        var dv = (M && M.normalizeDarkVision) ? M.normalizeDarkVision(t.darkVision) : Math.max(0, Number(t.darkVision) || 0);
        if (dv <= 0) continue;
        if (isTokenExcludedFromVision(t)) continue;
        var isEnemy = t.tokenType === 'enemy';
        if (dvGroupMode === 'player' && isEnemy) continue;
        if (dvGroupMode === 'enemies' && !isEnemy) continue;
        var sz = Math.max(1, Math.round(Number(t.sizeCells) || 1));
        out.push({
          id: 'dv_' + (t.id || ti),
          name: (t.name || 'Token') + ' Dark Vision',
          x: (Number(t.gridX) || 0) + sz * 0.5,
          y: (Number(t.gridY) || 0) + sz * 0.5,
          range: dv,
          color: '#ffffff',
          flicker: 'standard',
        });
      }
      return out;
    }

    function buildObstacleGeomKey(room) {
      var cols = Math.max(1, Number(room && room.gridCols) || 30);
      var rows = Math.max(1, Number(room && room.gridRows) || 30);
      var parts = [cols, rows];
      var obs = state.obstacles || [];
      for (var i = 0; i < obs.length; i++) {
        var ob = obs[i];
        if (!ob || ob.active === false || !Array.isArray(ob.points) || ob.points.length < 2) continue;
        parts.push(ob.closed ? 'C' : 'O');
        for (var j = 0; j < ob.points.length; j++) {
          parts.push(Math.round((Number(ob.points[j].x) || 0) * 1000) + ',' + Math.round((Number(ob.points[j].y) || 0) * 1000));
        }
      }
      return parts.join(';');
    }

    function getLightFootprint(lt, lw, lh, cols, rows, ups, blockingOn, obsKey, obsGeom) {
      var rangeCells = Math.max(0.05, lt.range / ups);
      var key = [
        lw, lh, cols, rows,
        Math.round(lt.x * 1000), Math.round(lt.y * 1000),
        Math.round(rangeCells * 1000),
        blockingOn ? 'B' : 'N',
        blockingOn ? obsKey : '',
      ].join('|');
      var cached = lightFootprintCache.get(lt.id);
      if (cached && cached.key === key) return cached;

      var sx = lw / cols;
      var sy = lh / rows;
      var x0 = Math.max(0, Math.floor((lt.x - rangeCells) * sx) - 1);
      var y0 = Math.max(0, Math.floor((lt.y - rangeCells) * sy) - 1);
      var x1 = Math.min(lw - 1, Math.ceil((lt.x + rangeCells) * sx) + 1);
      var y1 = Math.min(lh - 1, Math.ceil((lt.y + rangeCells) * sy) + 1);
      var bw = Math.max(0, x1 - x0 + 1);
      var bh = Math.max(0, y1 - y0 + 1);
      var buf = new Float32Array(bw * bh);

      var shadowAlpha = null;
      if (blockingOn && bw > 0 && bh > 0 && typeof document !== 'undefined' && typeof document.createElement === 'function') {
        var poly = (lt.x > 0 && lt.x < cols && lt.y > 0 && lt.y < rows)
          ? computeVisibilityPolygon({ x: lt.x, y: lt.y }, obsGeom.segments, obsGeom.endpoints)
          : null;
        if (poly && poly.length >= 3) {
          if (!lightShadowCanvas) {
            lightShadowCanvas = document.createElement('canvas');
            lightShadowCtx = lightShadowCanvas.getContext('2d');
          }
          if (lightShadowCanvas.width < bw || lightShadowCanvas.height < bh) {
            lightShadowCanvas.width = Math.max(lightShadowCanvas.width, bw);
            lightShadowCanvas.height = Math.max(lightShadowCanvas.height, bh);
          }
          if (lightShadowCtx) {
            lightShadowCtx.setTransform(1, 0, 0, 1, 0, 0);
            lightShadowCtx.clearRect(0, 0, bw, bh);
            lightShadowCtx.fillStyle = '#ffffff';
            lightShadowCtx.beginPath();
            lightShadowCtx.moveTo(poly[0].x * sx - x0, poly[0].y * sy - y0);
            for (var pi = 1; pi < poly.length; pi++) {
              lightShadowCtx.lineTo(poly[pi].x * sx - x0, poly[pi].y * sy - y0);
            }
            lightShadowCtx.closePath();
            lightShadowCtx.fill();
            shadowAlpha = lightShadowCtx.getImageData(0, 0, bw, bh).data;
          }
        } else {
          // Point outside board or fully degenerate polygon casts no light
          var emptyEntry = { key: key, x0: x0, y0: y0, bw: 0, bh: 0, buf: new Float32Array(0) };
          lightFootprintCache.set(lt.id, emptyEntry);
          return emptyEntry;
        }
      }

      for (var ly = 0; ly < bh; ly++) {
        var gy = (y0 + ly + 0.5) / sy;
        var dy = gy - lt.y;
        var rowOff = ly * bw;
        for (var lx = 0; lx < bw; lx++) {
          var gx = (x0 + lx + 0.5) / sx;
          var dx = gx - lt.x;
          var distCells = Math.sqrt(dx * dx + dy * dy);
          if (distCells >= rangeCells) continue;
          var falloff = computeLightFalloff(distCells * ups, lt.range);
          if (falloff <= 0) continue;
          if (shadowAlpha) {
            var sa = shadowAlpha[(rowOff + lx) * 4 + 3];
            if (sa === 0) continue;
            falloff *= (sa / 255);
          }
          buf[rowOff + lx] = falloff;
        }
      }

      var entry = { key: key, x0: x0, y0: y0, bw: bw, bh: bh, buf: buf };
      lightFootprintCache.set(lt.id, entry);
      return entry;
    }

    function updateAndGetDynamicLightMap(room, activeLights, ambientIntensity, ambientHue, blockingOn, timeMs) {
      if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
      var cols = Math.max(1, Number(room && room.gridCols) || 30);
      var rows = Math.max(1, Number(room && room.gridRows) || 30);
      var ups = (M && M.normalizeUnitsPerSquare) ? M.normalizeUnitsPerSquare(room && room.unitsPerSquare) : (Number(room && room.unitsPerSquare) || 5);
      var aspect = cols / rows;
      var lw = aspect >= 1 ? LIGHTMAP_MAX_DIM : Math.max(32, Math.round(LIGHTMAP_MAX_DIM * aspect));
      var lh = aspect >= 1 ? Math.max(32, Math.round(LIGHTMAP_MAX_DIM / aspect)) : LIGHTMAP_MAX_DIM;

      if (!lightMapCanvas || lightMapW !== lw || lightMapH !== lh) {
        lightMapCanvas = document.createElement('canvas');
        lightMapCanvas.width = lw;
        lightMapCanvas.height = lh;
        lightMapCtx = lightMapCanvas.getContext('2d');
        lightMapImageData = lightMapCtx.createImageData(lw, lh);
        var count = lw * lh;
        lightSumW = new Float32Array(count);
        lightSumR = new Float32Array(count);
        lightSumG = new Float32Array(count);
        lightSumB = new Float32Array(count);
        lightMapW = lw;
        lightMapH = lh;
        lightLastFrameKey = '';
      }

      var hasFlicker = false;
      var flickerFactors = new Array(activeLights.length);
      var frameKeyParts = [lw, lh, Math.round(ambientIntensity * 10000), ambientHue, blockingOn ? 'B' : 'N'];
      for (var i = 0; i < activeLights.length; i++) {
        var lt = activeLights[i];
        var f = getLightFlickerFactor(lt, timeMs);
        flickerFactors[i] = f;
        var mode = (M && M.normalizeLightFlicker) ? M.normalizeLightFlicker(lt.flicker) : String(lt.flicker || 'standard').toLowerCase();
        if (mode !== 'standard') hasFlicker = true;
        frameKeyParts.push(
          lt.id + ':' +
          Math.round(lt.x * 1000) + ',' +
          Math.round(lt.y * 1000) + ':' +
          Math.round(lt.range * 100) + ':' +
          lt.color + ':' +
          Math.round(f * 1000)
        );
      }
      var obsKey = blockingOn ? buildObstacleGeomKey(room) : '';
      if (blockingOn) frameKeyParts.push(obsKey);
      var frameKey = frameKeyParts.join(';');
      if (!hasFlicker && frameKey === lightLastFrameKey) return lightMapCanvas;
      if (hasFlicker && frameKey === lightLastFrameKey) return lightMapCanvas;

      var obsGeom = blockingOn ? buildVisibilitySegmentsAndEndpoints(room) : null;
      var ambRgb = hexToRgb01(ambientHue);
      var baseW = ambientIntensity;
      var baseR = ambientIntensity * ambRgb.r;
      var baseG = ambientIntensity * ambRgb.g;
      var baseB = ambientIntensity * ambRgb.b;
      var totalPx = lw * lh;
      lightSumW.fill(baseW);
      lightSumR.fill(baseR);
      lightSumG.fill(baseG);
      lightSumB.fill(baseB);

      // Prune deleted light ids from cache occasionally
      if (lightFootprintCache.size > activeLights.length + 12) {
        var liveIds = Object.create(null);
        for (var li = 0; li < activeLights.length; li++) liveIds[activeLights[li].id] = true;
        lightFootprintCache.forEach(function (_v, k) {
          if (!liveIds[k]) lightFootprintCache.delete(k);
        });
      }

      for (var ai = 0; ai < activeLights.length; ai++) {
        var ff = flickerFactors[ai];
        if (ff <= 0.001) continue;
        var aLt = activeLights[ai];
        var fp = getLightFootprint(aLt, lw, lh, cols, rows, ups, blockingOn, obsKey, obsGeom);
        if (fp.bw <= 0 || fp.bh <= 0) continue;
        var lRgb = hexToRgb01(aLt.color);
        var lr = lRgb.r;
        var lg = lRgb.g;
        var lb = lRgb.b;
        var fBuf = fp.buf;
        for (var py = 0; py < fp.bh; py++) {
          var rowBase = (fp.y0 + py) * lw + fp.x0;
          var srcBase = py * fp.bw;
          for (var px = 0; px < fp.bw; px++) {
            var v = fBuf[srcBase + px];
            if (v <= 0) continue;
            var w = v * ff;
            var dst = rowBase + px;
            lightSumW[dst] += w;
            lightSumR[dst] += w * lr;
            lightSumG[dst] += w * lg;
            lightSumB[dst] += w * lb;
          }
        }
      }

      var data = lightMapImageData.data;
      for (var idx = 0; idx < totalPx; idx++) {
        var sw = lightSumW[idx];
        var o = idx * 4;
        if (sw <= 0.0001) {
          data[o] = 0;
          data[o + 1] = 0;
          data[o + 2] = 0;
          data[o + 3] = 255;
        } else {
          var outI = sw > 1 ? 1 : sw;
          var inv = outI / sw;
          var rByte = Math.round(lightSumR[idx] * inv * 255);
          var gByte = Math.round(lightSumG[idx] * inv * 255);
          var bByte = Math.round(lightSumB[idx] * inv * 255);
          data[o] = rByte > 255 ? 255 : (rByte < 0 ? 0 : rByte);
          data[o + 1] = gByte > 255 ? 255 : (gByte < 0 ? 0 : gByte);
          data[o + 2] = bByte > 255 ? 255 : (bByte < 0 ? 0 : bByte);
          data[o + 3] = 255;
        }
      }
      lightMapCtx.putImageData(lightMapImageData, 0, 0);
      lightLastFrameKey = frameKey;
      return lightMapCanvas;
    }

    function shouldShowDmLightMarkers() {
      return state.role === 'dm' && (state.toolMode === 'light' || Boolean(state.obstacleHighlight));
    }

    function findLightsAtWorld(wx, wy) {
      if (!shouldShowDmLightMarkers()) return [];
      var cs = state.room.cellSize;
      var hitRadiusPx = 18 / Math.max(0.25, state.zoom);
      var out = [];
      var list = state.lights || [];
      for (var i = list.length - 1; i >= 0; i--) {
        var lt = list[i];
        if (!lt) continue;
        var lx = (Number(lt.x) || 0) * cs;
        var ly = (Number(lt.y) || 0) * cs;
        if (Math.hypot(wx - lx, wy - ly) <= hitRadiusPx) {
          out.push(lt);
        }
      }
      return out;
    }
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
      var brRaw = Number(animCfg.brightness);
      var brightness = isFinite(brRaw) ? Math.max(-1, Math.min(1, Math.round(brRaw * 10000) / 10000)) : 0;
      if (st.patternUrl !== animCfg.imageUrl || st.patternImg !== entry.img || st.patternBrightness !== brightness || !st.pattern) {
        var patSource = entry.img;
        if (Math.abs(brightness) > 0.0005 && typeof document !== 'undefined' && typeof document.createElement === 'function') {
          try {
            var off = document.createElement('canvas');
            off.width = tw;
            off.height = th;
            var octx = off.getContext('2d');
            if (octx) {
              octx.drawImage(entry.img, 0, 0, tw, th);
              octx.globalCompositeOperation = 'source-atop';
              octx.fillStyle = brightness < 0
                ? 'rgba(0,0,0,' + Math.min(1, -brightness) + ')'
                : 'rgba(255,255,255,' + Math.min(1, brightness) + ')';
              octx.fillRect(0, 0, tw, th);
              octx.globalCompositeOperation = 'source-over';
              patSource = off;
            }
          } catch (e) {
            patSource = entry.img;
          }
        }
        try {
          st.pattern = ctx.createPattern(patSource, 'repeat');
        } catch (e) {
          st.pattern = null;
        }
        st.patternUrl = animCfg.imageUrl;
        st.patternImg = entry.img;
        st.patternBrightness = brightness;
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

    function getRawFogPolygons(fi) {
      if (!fi) return [];
      if (Array.isArray(fi.polygons) && fi.polygons.length) return fi.polygons;
      if (M && typeof M.normalizeFogPolygons === 'function') {
        return M.normalizeFogPolygons(fi.polygons, fi.rects, state.room.gridCols, state.room.gridRows);
      }
      return [];
    }

    function expandFogPolygon(poly, ext, room) {
      if (!Array.isArray(poly) || poly.length < 3) return [];
      var maxC = room.gridCols;
      var maxR = room.gridRows;
      if (!(ext > 0)) {
        return poly.map(function (pt) {
          return { x: Math.max(0, Math.min(maxC, Number(pt.x) || 0)), y: Math.max(0, Math.min(maxR, Number(pt.y) || 0)) };
        });
      }
      var n = poly.length;
      var area2 = 0;
      for (var i = 0; i < n; i++) {
        var a = poly[i];
        var b = poly[(i + 1) % n];
        area2 += a.x * b.y - b.x * a.y;
      }
      var sign = area2 >= 0 ? 1 : -1;
      var edgeNormals = [];
      for (var e = 0; e < n; e++) {
        var p0 = poly[e];
        var p1 = poly[(e + 1) % n];
        var dx = p1.x - p0.x;
        var dy = p1.y - p0.y;
        var len = Math.hypot(dx, dy);
        if (len > 1e-6) {
          edgeNormals.push({ x: (sign * dy) / len, y: (-sign * dx) / len });
        } else {
          edgeNormals.push({ x: 0, y: 0 });
        }
      }
      var out = [];
      for (var v = 0; v < n; v++) {
        var nPrev = edgeNormals[(v - 1 + n) % n];
        var nNext = edgeNormals[v];
        var bx = nPrev.x + nNext.x;
        var by = nPrev.y + nNext.y;
        var bLen = Math.hypot(bx, by);
        var ox = 0;
        var oy = 0;
        if (bLen > 1e-6) {
          bx /= bLen;
          by /= bLen;
          var dot = bx * nNext.x + by * nNext.y;
          var miter = Math.abs(dot) > 0.2 ? Math.min(ext * 2, ext / dot) : ext;
          ox = bx * miter;
          oy = by * miter;
        } else {
          ox = nNext.x * ext;
          oy = nNext.y * ext;
        }
        out.push({
          x: Math.max(0, Math.min(maxC, poly[v].x + ox)),
          y: Math.max(0, Math.min(maxR, poly[v].y + oy)),
        });
      }
      return out;
    }

    function getFogItemPolygons(fi, room) {
      var raw = getRawFogPolygons(fi);
      if (!raw.length) return [];
      var r = room || state.room;
      var extRaw = Number(r.fogExtend);
      var ext = (isFinite(extRaw) && extRaw > 0) ? Math.min(4, Math.round(extRaw * 100) / 100) : 0;
      var out = [];
      for (var i = 0; i < raw.length; i++) {
        var ep = expandFogPolygon(raw[i], ext, r);
        if (ep.length >= 3) out.push(ep);
      }
      return out;
    }

    function pointInPolygon(px, py, poly) {
      if (!Array.isArray(poly) || poly.length < 3) return false;
      var inside = false;
      for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        var xi = poly[i].x, yi = poly[i].y;
        var xj = poly[j].x, yj = poly[j].y;
        if (((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / ((yj - yi) || 1e-12) + xi)) {
          inside = !inside;
        }
      }
      return inside;
    }

    function getFogPolygonVisualCenter(poly) {
      if (!Array.isArray(poly) || !poly.length) return { x: 0, y: 0 };
      var n = poly.length;
      var area2 = 0;
      var cx = 0;
      var cy = 0;
      for (var i = 0; i < n; i++) {
        var p0 = poly[i];
        var p1 = poly[(i + 1) % n];
        var cross = p0.x * p1.y - p1.x * p0.y;
        area2 += cross;
        cx += (p0.x + p1.x) * cross;
        cy += (p0.y + p1.y) * cross;
      }
      if (Math.abs(area2) > 1e-5) {
        cx /= (3 * area2);
        cy /= (3 * area2);
        if (pointInPolygon(cx, cy, poly)) return { x: cx, y: cy };
      }
      var sx = 0, sy = 0;
      for (var k = 0; k < n; k++) { sx += poly[k].x; sy += poly[k].y; }
      return { x: sx / n, y: sy / n };
    }

    function findFogItemsAtWorld(wx, wy) {
      var list = state.fogItems || [];
      var cs = state.room.cellSize || 1;
      var gx = wx / cs;
      var gy = wy / cs;
      var matches = [];
      for (var i = list.length - 1; i >= 0; i--) {
        var fi = list[i];
        var polys = getFogItemPolygons(fi, state.room);
        for (var j = 0; j < polys.length; j++) {
          if (pointInPolygon(gx, gy, polys[j])) {
            matches.push(fi);
            break;
          }
        }
      }
      return matches;
    }

    function getWorldPointFogFactor(gx, gy, nowMs) {
      var list = state.fogItems || [];
      var maxFactor = 0;
      for (var i = 0; i < list.length; i++) {
        var fi = list[i];
        var f = getFogItemFactor(fi, nowMs);
        if (f <= maxFactor) continue;
        var polys = getFogItemPolygons(fi, state.room);
        for (var j = 0; j < polys.length; j++) {
          if (pointInPolygon(gx, gy, polys[j])) {
            maxFactor = f;
            break;
          }
        }
        if (maxFactor >= 0.999) return 1;
      }
      return maxFactor;
    }

    function isWorldPointUnderActiveFog(gx, gy) {
      var list = state.fogItems || [];
      for (var i = 0; i < list.length; i++) {
        var fi = list[i];
        if (!fi.active) continue;
        var polys = getFogItemPolygons(fi, state.room);
        for (var j = 0; j < polys.length; j++) {
          if (pointInPolygon(gx, gy, polys[j])) return true;
        }
      }
      return false;
    }

    function getObstacleThicknessCells(ob, room) {
      var r = room || state.room;
      var ups = (M && M.normalizeUnitsPerSquare)
        ? M.normalizeUnitsPerSquare(r && r.unitsPerSquare)
        : (Number(r && r.unitsPerSquare) > 0 ? Number(r.unitsPerSquare) : 5);
      var t = (ob && isFinite(Number(ob.thickness))) ? Math.max(0.01, Number(ob.thickness)) : 0.05;
      return Math.max(0.001, t / ups);
    }

    function distPointToSegmentSq(px, py, ax, ay, bx, by) {
      var dx = bx - ax;
      var dy = by - ay;
      var lenSq = dx * dx + dy * dy;
      if (lenSq <= 1e-12) {
        var ex = px - ax;
        var ey = py - ay;
        return ex * ex + ey * ey;
      }
      var t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      var cx = ax + t * dx;
      var cy = ay + t * dy;
      var rx = px - cx;
      var ry = py - cy;
      return rx * rx + ry * ry;
    }

    function getObstacleDistanceCells(gx, gy, ob) {
      var pts = ob && Array.isArray(ob.points) ? ob.points : [];
      if (pts.length < 2) return Infinity;
      var isClosed = Boolean(ob.closed && pts.length >= 3);
      if (isClosed && pointInPolygon(gx, gy, pts)) return 0;
      var segCount = isClosed ? pts.length : (pts.length - 1);
      var minDistSq = Infinity;
      for (var i = 0; i < segCount; i++) {
        var a = pts[i];
        var b = pts[(i + 1) % pts.length];
        var d2 = distPointToSegmentSq(gx, gy, a.x, a.y, b.x, b.y);
        if (d2 < minDistSq) minDistSq = d2;
      }
      return Math.sqrt(minDistSq);
    }

    function findObstaclesAtWorld(wx, wy) {
      var list = state.obstacles || [];
      if (!list.length) return [];
      var cs = state.room.cellSize || 64;
      var gx = wx / cs;
      var gy = wy / cs;
      var minHoverCells = 14 / (cs * Math.max(0.3, state.zoom || 1));
      var matches = [];
      for (var i = 0; i < list.length; i++) {
        var ob = list[i];
        if (!ob || !Array.isArray(ob.points) || ob.points.length < 2) continue;
        var halfThickCells = getObstacleThicknessCells(ob, state.room) / 2;
        var tol = Math.max(minHoverCells, halfThickCells);
        var d = getObstacleDistanceCells(gx, gy, ob);
        if (d <= tol) {
          matches.push({ ob: ob, dist: d });
        }
      }
      matches.sort(function (a, b) { return a.dist - b.dist; });
      return matches.map(function (m) { return m.ob; });
    }

    function tokenHitsActiveObstacle(token, gx, gy, room) {
      var list = state.obstacles || [];
      if (!list.length || !token) return null;
      var r = room || state.room;
      var sz = Math.max(1, Number(token.sizeCells) || 1);
      var cx = gx + sz / 2;
      var cy = gy + sz / 2;
      var tokRadius = sz * 0.41;
      for (var i = 0; i < list.length; i++) {
        var ob = list[i];
        if (!ob || ob.active === false) continue;
        var pts = Array.isArray(ob.points) ? ob.points : [];
        if (pts.length < 2) continue;
        var halfThick = getObstacleThicknessCells(ob, r) / 2;
        var hitRadius = tokRadius + halfThick;
        var isClosed = Boolean(ob.closed && pts.length >= 3);
        if (isClosed) {
          if (pointInPolygon(cx, cy, pts)) return ob;
          for (var ai = 0; ai < 8; ai++) {
            var ang = (ai * Math.PI) / 4;
            if (pointInPolygon(cx + Math.cos(ang) * tokRadius * 0.72, cy + Math.sin(ang) * tokRadius * 0.72, pts)) {
              return ob;
            }
          }
        }
        var segCount = isClosed ? pts.length : (pts.length - 1);
        var hitRadSq = hitRadius * hitRadius;
        for (var si = 0; si < segCount; si++) {
          var a = pts[si];
          var b = pts[(si + 1) % pts.length];
          if (distPointToSegmentSq(cx, cy, a.x, a.y, b.x, b.y) <= hitRadSq) {
            return ob;
          }
        }
      }
      return null;
    }

    function isTokenSpotOccupied(token, gx, gy, visibleOnly) {
      if (!token) return false;
      var list = state.tokens || [];
      var sz = Math.max(1, Number(token.sizeCells) || 1);
      for (var i = 0; i < list.length; i++) {
        var other = list[i];
        if (!other || other.id === token.id) continue;
        if (visibleOnly && isHiddenEnemyForPlayer(other)) continue;
        var oSz = Math.max(1, Number(other.sizeCells) || 1);
        if (state.role !== 'dm' && isOutsideBoard(other.gridX, other.gridY, oSz, oSz, state.room)) continue;
        if (gx < other.gridX + oSz && gx + sz > other.gridX && gy < other.gridY + oSz && gy + sz > other.gridY) {
          return true;
        }
      }
      return false;
    }

    function isTokenFullyUnderActiveFog(token) {
      var sz = Math.max(1, token.sizeCells || 1);
      if (!isWorldPointUnderActiveFog(token.gridX + sz / 2, token.gridY + sz / 2)) return false;
      var steps = Math.min(5, Math.max(3, Math.ceil(sz) + 2));
      for (var ix = 0; ix < steps; ix++) {
        var fx = 0.16 + (0.68 * ix) / (steps - 1);
        for (var iy = 0; iy < steps; iy++) {
          var fy = 0.16 + (0.68 * iy) / (steps - 1);
          if (!isWorldPointUnderActiveFog(token.gridX + fx * sz, token.gridY + fy * sz)) return false;
        }
      }
      return true;
    }

    function isTokenFullyUnderSolidFog(token, nowMs) {
      var sz = Math.max(1, token.sizeCells || 1);
      if (getWorldPointFogFactor(token.gridX + sz / 2, token.gridY + sz / 2, nowMs) < 0.98) return false;
      var steps = Math.min(5, Math.max(3, Math.ceil(sz) + 2));
      for (var ix = 0; ix < steps; ix++) {
        var fx = 0.16 + (0.68 * ix) / (steps - 1);
        for (var iy = 0; iy < steps; iy++) {
          var fy = 0.16 + (0.68 * iy) / (steps - 1);
          if (getWorldPointFogFactor(token.gridX + fx * sz, token.gridY + fy * sz, nowMs) < 0.98) return false;
        }
      }
      return true;
    }

    function isTokenCenterUnderSolidFog(token, nowMs) {
      var sz = Math.max(1, token.sizeCells || 1);
      return getWorldPointFogFactor(token.gridX + sz / 2, token.gridY + sz / 2, nowMs) >= 0.98;
    }

    function isHiddenEnemyForPlayer(token) {
      if (state.role === 'dm' || !token) return false;
      if (token.tokenType !== 'enemy') return false;
      var condIds = C.normalizeConditions ? C.normalizeConditions(token.conditions) : [];
      return condIds.indexOf('invisible') !== -1;
    }

    function findTokensAtWorld(wx, wy) {
      var cs = state.room.cellSize || 1;
      if (isPlayerFogEnforced()) {
        if (isWorldPointUnderActiveFog(wx / cs, wy / cs)) return [];
      }
      if (state.role !== 'dm' && isVisibilityMaskEnforced()) {
        if (!isWorldGridPointVisible(wx / cs, wy / cs)) return [];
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

    function isItemActive(it) {
      return !it || it.active !== false;
    }

    function canDmSeeInactiveItem(it) {
      if (!it || isItemActive(it)) return true;
      if (state.role !== 'dm') return false;
      return Boolean(
        state.obstacleHighlight ||
        state.selectedItemId === it.id ||
        (movingItem && movingItem.itemId === it.id) ||
        (rotatingItem && rotatingItem.itemId === it.id)
      );
    }

    function findItemsAtWorld(wx, wy) {
      var list = state.items || [];
      var hits = [];
      for (var pass = 0; pass < 2; pass++) {
        var targetLayer = pass === 0 ? 'sky' : 'floor';
        for (var i = list.length - 1; i >= 0; i--) {
          var it = list[i];
          if ((it.layer || 'floor') !== targetLayer) continue;
          if (!isItemActive(it) && !(state.role === 'dm' && (state.obstacleHighlight || state.selectedItemId === it.id))) continue;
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
        if (!isItemActive(it)) continue;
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
      var isInactive = !isItemActive(it);
      var effectiveOp = isInactive ? op * 0.28 : op;
      var entry = getImage(it.imageUrl, false);
      ctx.save();
      ctx.translate(cx, cy);
      if (rot) ctx.rotate(rot * Math.PI / 180);
      if (effectiveOp < 1) {
        ctx.save();
        ctx.globalAlpha = ctx.globalAlpha * effectiveOp;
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
      if (effectiveOp < 1) ctx.restore();
      if (isSelected) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5 / state.zoom;
        ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
        ctx.strokeRect(-w / 2, -h / 2, w, h);
      } else if (state.role === 'dm' && (isInactive || isOutsideBoard(it.gridX, it.gridY, it.widthCells || 1, it.heightCells || 1))) {
        ctx.strokeStyle = isInactive ? 'rgba(148,163,184,0.85)' : 'rgba(148,163,184,0.75)';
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

    function isTokenHiddenFromPlayersForMeasure(token, nowFog, playerFogOn) {
      if (!token || state.role === 'dm') return false;
      var visMaskOn = isVisibilityMaskEnforced();
      if (!playerFogOn && !visMaskOn) return false;
      if (playerFogOn && (isTokenFullyUnderSolidFog(token, nowFog) || isTokenFullyUnderActiveFog(token))) return true;
      var sz = Math.max(1, Number(token.sizeCells) || 1);
      var cx = token.gridX + sz / 2;
      var cy = token.gridY + sz / 2;
      function isSamplePtVisible(px, py) {
        if (playerFogOn && (getWorldPointFogFactor(px, py, nowFog) >= 0.98 || isWorldPointUnderActiveFog(px, py))) return false;
        if (visMaskOn && !isWorldGridPointVisible(px, py)) return false;
        return true;
      }
      if (isSamplePtVisible(cx, cy)) return false;
      var r1 = sz * 0.20;
      var r2 = sz * 0.38;
      for (var k = 0; k < 8; k++) {
        var ang = (k * Math.PI) / 4;
        var ca = Math.cos(ang);
        var sa = Math.sin(ang);
        if (isSamplePtVisible(cx + ca * r1, cy + sa * r1)) return false;
        if (isSamplePtVisible(cx + ca * r2, cy + sa * r2)) return false;
      }
      return true;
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
          if (isTokenHiddenFromPlayersForMeasure(token, nowFog, playerFogOn)) continue;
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
      if (appendFogItemId || state.toolMode === 'fog' || state.toolMode === 'obstacle' || state.toolMode === 'light' || state.toolMode === 'ping' || isDrawTool(state.toolMode) || isMeasureTool(state.toolMode)) {
        canvas.style.cursor = (drag && drag.mode === 'light') ? 'grabbing' : 'crosshair';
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

        var boardFill = room.bgColor || '#000000';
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

        var activeRenderLights = getActiveRenderLights(room);
        var hasDynamicLights = activeRenderLights.length > 0;
        var dmAllMapLightOverride = state.role === 'dm' && (state.dmVisibilityMode || 'all_map') === 'all_map';
        var ambientIntensityForFrame = dmAllMapLightOverride
          ? 1
          : ((M && M.normalizeLightIntensity) ? M.normalizeLightIntensity(room.lightIntensity) : 1);
        var ambientHueForFrame = (M && M.normalizeLightHue) ? M.normalizeLightHue(room.lightHue) : (room.lightHue || '#ffffff');
        var obstaclesBlockLightForFrame = (M && M.normalizeObstaclesBlockLight)
          ? M.normalizeObstaclesBlockLight(room.obstaclesBlockLight)
          : !(room && room.obstaclesBlockLight === false);

        if (hasBgImage) {
          var bgEntry = getImage(room.bgImageUrl, true);
          if (bgEntry && bgEntry.status === 'loaded') {
            var bgLightHue = hasDynamicLights ? '#ffffff' : ambientHueForFrame;
            var bgDrawSource = getTintedBgSource(bgEntry, room.bgImageUrl, bgLightHue) || bgEntry.img;
            ctx.drawImage(bgDrawSource, 0, 0, bw, bh);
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

        if (state.role === 'dm') {
          ctx.strokeStyle = isLight ? 'rgba(24,74,114,0.35)' : 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 2 / state.zoom;
          ctx.strokeRect(0, 0, bw, bh);
        }

        // Drag snap preview
        if (drag && drag.mode === 'token' && drag.tokenId) {
          var dt = state.tokens.find(function (t) { return t.id === drag.tokenId; });
          if (dt) {
            var ds = dt.sizeCells * room.cellSize;
            var tx = drag.targetGridX * room.cellSize;
            var ty = drag.targetGridY * room.cellSize;
            var dtOut = isOutsideBoard(drag.targetGridX, drag.targetGridY, dt.sizeCells, dt.sizeCells, room);
            var dtOccupied = room.gridSnap !== false &&
              (dt.gridX !== drag.targetGridX || dt.gridY !== drag.targetGridY) &&
              isTokenSpotOccupied(dt, drag.targetGridX, drag.targetGridY, state.role !== 'dm');
            ctx.save();
            if (room.gridSnap !== false || dtOut) {
              ctx.fillStyle = dtOccupied ? 'rgba(239,68,68,0.24)' : (dtOut ? 'rgba(148,163,184,0.18)' : 'rgba(245,158,11,0.24)');
              ctx.strokeStyle = dtOccupied ? '#ef4444' : (dtOut ? '#94a3b8' : '#f59e0b');
              ctx.lineWidth = 2.5 / state.zoom;
              if (dtOut || dtOccupied) ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
              ctx.fillRect(tx, ty, ds, ds);
              ctx.strokeRect(tx, ty, ds, ds);
              ctx.setLineDash([]);
            }
            ctx.font = '700 12px "JetBrains Mono", monospace';
            ctx.fillStyle = dtOccupied ? '#fca5a5' : (dtOut ? '#cbd5e1' : '#fcd34d');
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            var dragLbl = M.gridToChessCoord(drag.targetGridX, drag.targetGridY, room.gridRows, dt.sizeCells);
            ctx.fillText(dtOccupied ? (dragLbl + ' (occupied)') : (dtOut ? (dragLbl + ' (hidden)') : dragLbl), tx + 5, ty + 4);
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
            if (!canDmSeeInactiveItem(fit)) continue;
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
            if (!canDmSeeInactiveItem(kit)) continue;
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

        // Obstacles (visible to all when active; DM also sees deactivated & highlight accents when Highlight / Obstacle tool active)
        var obsList = state.obstacles || [];
        var obsHighlightQueue = [];
        if (obsList.length > 0) {
          var isDmObsView = state.role === 'dm';
          var invZObs = 1 / Math.max(0.3, state.zoom || 1);
          var highlightAllObs = isDmObsView && (Boolean(state.obstacleHighlight) || state.toolMode === 'obstacle');
          var obstaclesInvisibleForFrame = (M && M.normalizeObstaclesInvisible)
            ? M.normalizeObstaclesInvisible(room.obstaclesInvisible)
            : Boolean(room && room.obstaclesInvisible);
          for (var obi = 0; obi < obsList.length; obi++) {
            var ob = obsList[obi];
            if (!ob || !Array.isArray(ob.points) || ob.points.length < 2) continue;
            var obActive = ob.active !== false;
            var isSelObs = isDmObsView && state.selectedObstacleId === ob.id;
            var showObs = (obActive && !obstaclesInvisibleForFrame) || highlightAllObs || isSelObs;
            if (!showObs) continue;
            var obPts = ob.points;
            var obClosed = Boolean(ob.closed && obPts.length >= 3);
            var obColor = /^#[0-9a-fA-F]{6}$/.test(ob.color || '') ? ob.color : '#000000';
            var thickCells = getObstacleThicknessCells(ob, room);
            var strokeWorld = Math.max(1.6 * invZObs, thickCells * room.cellSize);

            if (obActive && !obstaclesInvisibleForFrame) {
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(obPts[0].x * room.cellSize, obPts[0].y * room.cellSize);
              for (var opi = 1; opi < obPts.length; opi++) {
                ctx.lineTo(obPts[opi].x * room.cellSize, obPts[opi].y * room.cellSize);
              }
              if (obClosed) ctx.closePath();
              if (obClosed) {
                ctx.fillStyle = obColor;
                ctx.fill('nonzero');
              }
              ctx.strokeStyle = obColor;
              ctx.lineWidth = strokeWorld;
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.stroke();
              ctx.restore();
            }

            if (!obActive || highlightAllObs || isSelObs) {
              obsHighlightQueue.push({
                ob: ob,
                obPts: obPts,
                obClosed: obClosed,
                obColor: obColor,
                obActive: obActive,
                isSelObs: isSelObs,
                highlightAllObs: highlightAllObs,
                strokeWorld: strokeWorld,
                invZObs: invZObs,
              });
            }
          }
        }

        // Unified Lighting Pass: blends Ambient Intensity + Hue with active Light objects
        // (weighted-average hue, sum intensity clamped to 1, 2/3 constant + linear falloff, obstacle shadows)
        if (hasDynamicLights) {
          var lmCanvas = updateAndGetDynamicLightMap(
            room,
            activeRenderLights,
            ambientIntensityForFrame,
            ambientHueForFrame,
            obstaclesBlockLightForFrame,
            time
          );
          if (lmCanvas) {
            ctx.save();
            ctx.globalCompositeOperation = 'multiply';
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(lmCanvas, 0, 0, bw, bh);
            ctx.restore();
          }
        } else if (ambientIntensityForFrame < 0.9999) {
          // Fast path when no Light objects are active: ambient darkness overlay (bg image already tinted)
          ctx.save();
          ctx.fillStyle = '#000000';
          ctx.globalAlpha = Math.max(0, Math.min(1, 1 - ambientIntensityForFrame));
          ctx.fillRect(0, 0, bw, bh);
          ctx.restore();
        }

        // Fog of War overlays (single-pass composite per fade bucket prevents double-darkening overlapping polygons)
        var fogList = state.fogItems || [];
        var isDmView = state.role === 'dm';
        if (fogList.length > 0) {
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
              var fPolys = getFogItemPolygons(fItem, room);
              if (!fPolys.length) continue;
              var qKey = fFactor >= 0.999 ? '255' : String(Math.round(fFactor * 255));
              if (!fogBuckets[qKey]) {
                var effAlpha = baseFogAlpha * (fFactor >= 0.999 ? 1 : fFactor);
                fogBuckets[qKey] = { alpha: effAlpha, items: [] };
                bucketKeys.push(qKey);
              }
              fogBuckets[qKey].items.push(fPolys);
            }
            bucketKeys.sort(function (a, b) { return Number(a) - Number(b); });
            for (var bk = 0; bk < bucketKeys.length; bk++) {
              var bucket = fogBuckets[bucketKeys[bk]];
              if (!bucket || bucket.alpha <= 0.001) continue;
              ctx.save();
              ctx.beginPath();
              for (var bi = 0; bi < bucket.items.length; bi++) {
                var bPolys = bucket.items[bi];
                for (var fp = 0; fp < bPolys.length; fp++) {
                  var bPoly = bPolys[fp];
                  if (!bPoly || bPoly.length < 3) continue;
                  ctx.moveTo(bPoly[0].x * room.cellSize, bPoly[0].y * room.cellSize);
                  for (var pv = 1; pv < bPoly.length; pv++) {
                    ctx.lineTo(bPoly[pv].x * room.cellSize, bPoly[pv].y * room.cellSize);
                  }
                  ctx.closePath();
                }
              }
              ctx.globalAlpha = bucket.alpha >= 0.999 ? 1 : bucket.alpha;
              ctx.fillStyle = boardFill;
              ctx.fill('nonzero');
              ctx.restore();
            }
          }
        }

        ctx.restore(); // end main world transform

        // Overlay Animation: topmost ambient animated layer tiled 1:1 across the entire viewport
        if (room.overlayAnimation) {
          drawLayerAnimation(ctx, 'overlay', room.overlayAnimation, room, rect.width, rect.height, animDt, null);
        }

        // Obstacle-based 2D Visibility Mask (solid background color matching boardFill)
        // Masks map, underlay/overlay animations, grid, items, tokens (partial!), fog, and active obstacle bodies inside boardScreenRect.
        if (isVisibilityMaskEnforced()) {
          drawVisibilityMask(ctx, room, rect.width, rect.height, dpr, boardFill, boardScreenRect);
        }

        // Post-mask world overlay pass: DM highlights/edit outlines, draft tools, pings, measurements
        ctx.save();
        ctx.translate(state.panX, state.panY);
        ctx.scale(state.zoom, state.zoom);

        // DM-only obstacle highlight outlines & deactivated previews (remain legible above darkness & visibility mask)
        if (obsHighlightQueue.length > 0) {
          for (var ohq = 0; ohq < obsHighlightQueue.length; ohq++) {
            var hItem = obsHighlightQueue[ohq];
            var hOb = hItem.ob;
            var hPts = hItem.obPts;
            var hClosed = hItem.obClosed;
            var hColor = hItem.obColor;
            var hActive = hItem.obActive;
            var hSel = hItem.isSelObs;
            var hStroke = hItem.strokeWorld;
            var hInvZ = hItem.invZObs;

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(hPts[0].x * room.cellSize, hPts[0].y * room.cellSize);
            for (var hpi = 1; hpi < hPts.length; hpi++) {
              ctx.lineTo(hPts[hpi].x * room.cellSize, hPts[hpi].y * room.cellSize);
            }
            if (hClosed) ctx.closePath();

            if (!hActive) {
              ctx.globalAlpha = 0.56;
              if (hClosed) {
                ctx.fillStyle = hColor;
                ctx.save();
                ctx.globalAlpha = 0.18;
                ctx.fill('nonzero');
                ctx.restore();
              }
              ctx.strokeStyle = hColor;
              ctx.lineWidth = Math.max(2 * hInvZ, hStroke);
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.setLineDash([7 * hInvZ, 5 * hInvZ]);
              ctx.stroke();
              ctx.setLineDash([]);
            }

            if (hItem.highlightAllObs || hSel) {
              ctx.save();
              ctx.strokeStyle = hSel ? '#fbbf24' : (hActive ? '#fef08a' : '#94a3b8');
              ctx.lineWidth = Math.max(2 * hInvZ, hStroke * 0.25 + 2.2 * hInvZ);
              ctx.globalAlpha = hSel ? 0.95 : 0.72;
              ctx.setLineDash(hActive ? [5 * hInvZ, 4 * hInvZ] : [4 * hInvZ, 4 * hInvZ]);
              ctx.stroke();
              ctx.setLineDash([]);
              var bPt = hClosed ? getFogPolygonVisualCenter(hPts) : hPts[Math.floor(hPts.length / 2)];
              var bTxt = (hOb.name || 'Obstacle') + ' · ' + (hActive ? 'ON' : 'OFF');
              ctx.globalAlpha = 1;
              ctx.font = '700 ' + Math.max(10, Math.round(11 / Math.max(0.65, state.zoom))) + 'px "Plus Jakarta Sans", sans-serif';
              var obw = ctx.measureText(bTxt).width + 12;
              var obh = Math.max(18, Math.round(20 / Math.max(0.7, state.zoom)));
              var olx = Math.max(4, Math.min(bw - obw - 4, bPt.x * room.cellSize - obw / 2));
              var oly = Math.max(4, Math.min(bh - obh - 4, bPt.y * room.cellSize - obh / 2));
              ctx.fillStyle = 'rgba(15,23,42,0.9)';
              ctx.fillRect(olx, oly, obw, obh);
              ctx.strokeStyle = hSel ? '#fbbf24' : (hActive ? hColor : '#64748b');
              ctx.lineWidth = 1.2 * hInvZ;
              ctx.strokeRect(olx, oly, obw, obh);
              ctx.fillStyle = hActive ? '#fde68a' : '#cbd5e1';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(bTxt, olx + 6, oly + obh / 2);
              ctx.restore();
            }
            ctx.restore();
          }
        }

        if (fogList.length > 0 && isDmView && (state.toolMode === 'fog' || state.selectedFogId || appendFogItemId)) {
          ctx.save();
          for (var fg2 = 0; fg2 < fogList.length; fg2++) {
            var fi2 = fogList[fg2];
            var showZone = state.toolMode === 'fog' || state.selectedFogId === fi2.id || appendFogItemId === fi2.id;
            if (!showZone) continue;
            var polys2 = getFogItemPolygons(fi2, room);
            if (!polys2.length) continue;
            var isSelFog = state.selectedFogId === fi2.id || appendFogItemId === fi2.id;
            ctx.strokeStyle = isSelFog
              ? '#f59e0b'
              : (fi2.active ? 'rgba(245,158,11,0.75)' : 'rgba(148,163,184,0.75)');
            ctx.lineWidth = (isSelFog ? 2.5 : 1.75) / state.zoom;
            ctx.setLineDash(fi2.active && !isSelFog ? [] : [6 / state.zoom, 4 / state.zoom]);
            for (var fp2 = 0; fp2 < polys2.length; fp2++) {
              var p2 = polys2[fp2];
              if (!p2 || p2.length < 3) continue;
              ctx.beginPath();
              ctx.moveTo(p2[0].x * room.cellSize, p2[0].y * room.cellSize);
              for (var pv2 = 1; pv2 < p2.length; pv2++) {
                ctx.lineTo(p2[pv2].x * room.cellSize, p2[pv2].y * room.cellSize);
              }
              ctx.closePath();
              ctx.stroke();
            }
            ctx.setLineDash([]);
            var badgePt = getFogPolygonVisualCenter(polys2[0]);
            var stateTxt = fi2.active ? 'HIDDEN' : 'OPEN';
            var badgeTxt = (fi2.name || 'Fog') + ' · ' + stateTxt;
            ctx.font = '700 ' + Math.max(10, Math.round(11 / Math.max(0.65, state.zoom))) + 'px "Plus Jakarta Sans", sans-serif';
            var bw2 = ctx.measureText(badgeTxt).width + 12;
            var bh2 = Math.max(18, Math.round(20 / Math.max(0.7, state.zoom)));
            var lblX = Math.max(4, Math.min(bw - bw2 - 4, badgePt.x * room.cellSize - bw2 / 2));
            var lblY = Math.max(4, Math.min(bh - bh2 - 4, badgePt.y * room.cellSize - bh2 / 2));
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

        // Hover vertex guide & active closed-polyline draft preview for DM in Fog Mode or Append Mode
        if (state.role === 'dm' && (draftFogPoly || (hoverFogPreview && (state.toolMode === 'fog' || appendFogItemId)))) {
          var invZFog = 1 / Math.max(0.3, state.zoom || 1);
          if (draftFogPoly && draftFogPoly.points.length) {
            var dPts = draftFogPoly.points;
            var hovPt = draftFogPoly.hoverPoint || dPts[dPts.length - 1];
            var previewPts = dPts.slice();
            if (!draftFogPoly.snapToStart && hovPt) {
              var lastPlaced = dPts[dPts.length - 1];
              if (Math.hypot(hovPt.x - lastPlaced.x, hovPt.y - lastPlaced.y) > 0.001) {
                previewPts.push(hovPt);
              }
            }
            ctx.save();
            if (previewPts.length >= 3) {
              ctx.beginPath();
              ctx.moveTo(previewPts[0].x * room.cellSize, previewPts[0].y * room.cellSize);
              for (var pvi = 1; pvi < previewPts.length; pvi++) {
                ctx.lineTo(previewPts[pvi].x * room.cellSize, previewPts[pvi].y * room.cellSize);
              }
              ctx.closePath();
              ctx.fillStyle = 'rgba(17,24,39,0.52)';
              ctx.fill();
            }
            // Committed polygon edges
            ctx.beginPath();
            ctx.moveTo(dPts[0].x * room.cellSize, dPts[0].y * room.cellSize);
            for (var dpi = 1; dpi < dPts.length; dpi++) {
              ctx.lineTo(dPts[dpi].x * room.cellSize, dPts[dpi].y * room.cellSize);
            }
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.4 * invZFog;
            ctx.stroke();
            // Rubber-band edge to cursor & tentative closing segment
            var targetCursorPt = draftFogPoly.snapToStart ? dPts[0] : hovPt;
            if (targetCursorPt) {
              var lp = dPts[dPts.length - 1];
              ctx.beginPath();
              ctx.moveTo(lp.x * room.cellSize, lp.y * room.cellSize);
              ctx.lineTo(targetCursorPt.x * room.cellSize, targetCursorPt.y * room.cellSize);
              if (!draftFogPoly.snapToStart && dPts.length >= 2) {
                ctx.lineTo(dPts[0].x * room.cellSize, dPts[0].y * room.cellSize);
              }
              ctx.strokeStyle = 'rgba(251,191,36,0.9)';
              ctx.lineWidth = 1.8 * invZFog;
              ctx.setLineDash([6 * invZFog, 4 * invZFog]);
              ctx.stroke();
              ctx.setLineDash([]);
            }
            // Start vertex closing ring (active once 3+ points placed)
            var sx0 = dPts[0].x * room.cellSize;
            var sy0 = dPts[0].y * room.cellSize;
            if (dPts.length >= 3) {
              ctx.beginPath();
              ctx.arc(sx0, sy0, (draftFogPoly.snapToStart ? 9 : 7) * invZFog, 0, Math.PI * 2);
              ctx.fillStyle = draftFogPoly.snapToStart ? 'rgba(245,158,11,0.35)' : 'rgba(15,23,42,0.75)';
              ctx.fill();
              ctx.strokeStyle = '#fbbf24';
              ctx.lineWidth = (draftFogPoly.snapToStart ? 2.6 : 1.8) * invZFog;
              ctx.stroke();
            }
            // Vertex nodes
            for (var vni = 0; vni < dPts.length; vni++) {
              ctx.beginPath();
              ctx.arc(dPts[vni].x * room.cellSize, dPts[vni].y * room.cellSize, (vni === 0 ? 4.4 : 3.4) * invZFog, 0, Math.PI * 2);
              ctx.fillStyle = vni === 0 ? '#fef3c7' : '#f59e0b';
              ctx.fill();
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 1.2 * invZFog;
              ctx.stroke();
            }
            // Compact status pill near start vertex
            var statusLbl = (appendFogItemId ? '+ POLY ' : 'POLY ') + dPts.length + ' pt' + (dPts.length === 1 ? '' : 's') +
              (dPts.length >= 3 ? (draftFogPoly.snapToStart ? ' · Click to close' : ' · Dbl-click / Enter / Click start') : ' · Click next point');
            var fontPx = Math.max(9, Math.round(11 * invZFog));
            ctx.font = '700 ' + fontPx + 'px "JetBrains Mono", monospace';
            var stW = ctx.measureText(statusLbl).width + 12 * invZFog;
            var stH = 18 * invZFog;
            var stX = Math.max(4, Math.min(bw - stW - 4, sx0 + 10 * invZFog));
            var stY = Math.max(4, sy0 - stH - 8 * invZFog);
            ctx.fillStyle = 'rgba(15,23,42,0.9)';
            ctx.fillRect(stX, stY, stW, stH);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1 * invZFog;
            ctx.strokeRect(stX, stY, stW, stH);
            ctx.fillStyle = '#fde68a';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(statusLbl, stX + 6 * invZFog, stY + stH / 2);
            ctx.restore();
          } else if (hoverFogPreview && (state.toolMode === 'fog' || appendFogItemId)) {
            ctx.save();
            var hpx = hoverFogPreview.x * room.cellSize;
            var hpy = hoverFogPreview.y * room.cellSize;
            ctx.beginPath();
            ctx.arc(hpx, hpy, 4.5 * invZFog, 0, Math.PI * 2);
            ctx.fillStyle = state.fogGridSnap !== false ? '#f59e0b' : '#38bdf8';
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.4 * invZFog;
            ctx.stroke();
            ctx.restore();
          }
        }

        // Hover vertex guide & active open/closed obstacle polyline draft preview for DM in Obstacle Mode
        if (state.role === 'dm' && (draftObstaclePoly || (hoverObstaclePreview && state.toolMode === 'obstacle'))) {
          var invZObD = 1 / Math.max(0.3, state.zoom || 1);
          if (draftObstaclePoly && draftObstaclePoly.points.length) {
            var odPts = draftObstaclePoly.points;
            var ohovPt = draftObstaclePoly.hoverPoint || odPts[odPts.length - 1];
            var opreviewPts = odPts.slice();
            if (!draftObstaclePoly.snapToStart && ohovPt) {
              var olastPlaced = odPts[odPts.length - 1];
              if (Math.hypot(ohovPt.x - olastPlaced.x, ohovPt.y - olastPlaced.y) > 0.001) {
                opreviewPts.push(ohovPt);
              }
            }
            ctx.save();
            if (draftObstaclePoly.snapToStart && odPts.length >= 3) {
              ctx.beginPath();
              ctx.moveTo(odPts[0].x * room.cellSize, odPts[0].y * room.cellSize);
              for (var opvi = 1; opvi < odPts.length; opvi++) {
                ctx.lineTo(odPts[opvi].x * room.cellSize, odPts[opvi].y * room.cellSize);
              }
              ctx.closePath();
              ctx.fillStyle = 'rgba(239,68,68,0.28)';
              ctx.fill();
            }
            // Committed polyline edges
            ctx.beginPath();
            ctx.moveTo(odPts[0].x * room.cellSize, odPts[0].y * room.cellSize);
            for (var odpi = 1; odpi < odPts.length; odpi++) {
              ctx.lineTo(odPts[odpi].x * room.cellSize, odPts[odpi].y * room.cellSize);
            }
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2.6 * invZObD;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
            // Rubber-band edge to cursor
            var otargetPt = draftObstaclePoly.snapToStart ? odPts[0] : ohovPt;
            if (otargetPt) {
              var olp = odPts[odPts.length - 1];
              ctx.beginPath();
              ctx.moveTo(olp.x * room.cellSize, olp.y * room.cellSize);
              ctx.lineTo(otargetPt.x * room.cellSize, otargetPt.y * room.cellSize);
              ctx.strokeStyle = 'rgba(248,113,113,0.92)';
              ctx.lineWidth = 1.9 * invZObD;
              ctx.setLineDash([6 * invZObD, 4 * invZObD]);
              ctx.stroke();
              ctx.setLineDash([]);
            }
            // Start vertex magnetic close ring (3+ pts closes polygon)
            var osx0 = odPts[0].x * room.cellSize;
            var osy0 = odPts[0].y * room.cellSize;
            if (odPts.length >= 3) {
              ctx.beginPath();
              ctx.arc(osx0, osy0, (draftObstaclePoly.snapToStart ? 9 : 7) * invZObD, 0, Math.PI * 2);
              ctx.fillStyle = draftObstaclePoly.snapToStart ? 'rgba(239,68,68,0.35)' : 'rgba(15,23,42,0.75)';
              ctx.fill();
              ctx.strokeStyle = '#fca5a5';
              ctx.lineWidth = (draftObstaclePoly.snapToStart ? 2.6 : 1.8) * invZObD;
              ctx.stroke();
            }
            // Vertex nodes
            for (var ovni = 0; ovni < odPts.length; ovni++) {
              ctx.beginPath();
              ctx.arc(odPts[ovni].x * room.cellSize, odPts[ovni].y * room.cellSize, (ovni === 0 ? 4.4 : 3.4) * invZObD, 0, Math.PI * 2);
              ctx.fillStyle = ovni === 0 ? '#fee2e2' : '#ef4444';
              ctx.fill();
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 1.2 * invZObD;
              ctx.stroke();
            }
            // Compact status pill
            var oStatusLbl = 'OBSTACLE ' + odPts.length + ' pt' + (odPts.length === 1 ? '' : 's') +
              (odPts.length >= 3
                ? (draftObstaclePoly.snapToStart ? ' · Click to finish CLOSED' : ' · Dbl-click/Enter = Open · Start pt = Closed')
                : (odPts.length >= 2 ? ' · Dbl-click/Enter = Open · Click more' : ' · Click next point'));
            var oFontPx = Math.max(9, Math.round(11 * invZObD));
            ctx.font = '700 ' + oFontPx + 'px "JetBrains Mono", monospace';
            var ostW = ctx.measureText(oStatusLbl).width + 12 * invZObD;
            var ostH = 18 * invZObD;
            var ostX = Math.max(4, Math.min(bw - ostW - 4, osx0 + 10 * invZObD));
            var ostY = Math.max(4, osy0 - ostH - 8 * invZObD);
            ctx.fillStyle = 'rgba(15,23,42,0.92)';
            ctx.fillRect(ostX, ostY, ostW, ostH);
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 1 * invZObD;
            ctx.strokeRect(ostX, ostY, ostW, ostH);
            ctx.fillStyle = '#fecaca';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(oStatusLbl, ostX + 6 * invZObD, ostY + ostH / 2);
            ctx.restore();
          } else if (hoverObstaclePreview && state.toolMode === 'obstacle') {
            ctx.save();
            var ohx = hoverObstaclePreview.x * room.cellSize;
            var ohy = hoverObstaclePreview.y * room.cellSize;
            ctx.beginPath();
            ctx.arc(ohx, ohy, 4.5 * invZObD, 0, Math.PI * 2);
            ctx.fillStyle = state.fogGridSnap !== false ? '#ef4444' : '#38bdf8';
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.4 * invZObD;
            ctx.stroke();
            ctx.restore();
          }
        }

        // DM-only Light point markers (visible only in Light mode or when Highlight for DM is ON)
        if (shouldShowDmLightMarkers()) {
          var dmLights = state.lights || [];
          var upsMarker = (M && M.normalizeUnitsPerSquare) ? M.normalizeUnitsPerSquare(room && room.unitsPerSquare) : (Number(room && room.unitsPerSquare) || 5);
          var invZL = 1 / Math.max(0.25, state.zoom);
          for (var lmi = 0; lmi < dmLights.length; lmi++) {
            var mLt = dmLights[lmi];
            if (!mLt) continue;
            var isDragLt = drag && drag.mode === 'light' && drag.lightId === mLt.id;
            var mx = (isDragLt ? drag.targetX : (Number(mLt.x) || 0)) * room.cellSize;
            var my = (isDragLt ? drag.targetY : (Number(mLt.y) || 0)) * room.cellSize;
            var mActive = mLt.active !== false;
            var mColor = (M && M.normalizeLightHue) ? M.normalizeLightHue(mLt.color) : (mLt.color || '#ffffff');
            var mRangePx = ((Number(mLt.range) || (upsMarker * 6)) / upsMarker) * room.cellSize;
            var isSelLt = state.selectedLightId === mLt.id || isDragLt;

            ctx.save();
            // Range ring in Light mode or when selected/dragging
            if (state.toolMode === 'light' || isSelLt) {
              ctx.beginPath();
              ctx.arc(mx, my, mRangePx, 0, Math.PI * 2);
              ctx.strokeStyle = mActive ? mColor : 'rgba(148,163,184,0.55)';
              ctx.globalAlpha = isSelLt ? 0.72 : (mActive ? 0.42 : 0.24);
              ctx.lineWidth = (isSelLt ? 1.8 : 1.2) * invZL;
              ctx.setLineDash([6 * invZL, 5 * invZL]);
              ctx.stroke();
              ctx.setLineDash([]);
            }

            // Outer glow ring for active lights
            var mr = (isSelLt ? 12 : 10) * invZL;
            ctx.globalAlpha = 1;
            if (mActive) {
              ctx.beginPath();
              ctx.arc(mx, my, mr * 1.5, 0, Math.PI * 2);
              ctx.fillStyle = mColor;
              ctx.globalAlpha = 0.28;
              ctx.fill();
              ctx.globalAlpha = 1;
            }

            // Marker circle
            ctx.beginPath();
            ctx.arc(mx, my, mr, 0, Math.PI * 2);
            ctx.fillStyle = mActive ? mColor : 'rgba(30,41,59,0.9)';
            ctx.fill();
            ctx.lineWidth = (isSelLt ? 2.4 : 1.6) * invZL;
            ctx.strokeStyle = mActive ? '#0f172a' : 'rgba(203,213,225,0.75)';
            if (!mActive) ctx.setLineDash([3 * invZL, 2.5 * invZL]);
            ctx.stroke();
            ctx.setLineDash([]);

            // Subtle inner sun/bulb glyph + rays
            ctx.beginPath();
            ctx.arc(mx, my, mr * 0.34, 0, Math.PI * 2);
            ctx.fillStyle = mActive ? '#0f172a' : 'rgba(148,163,184,0.8)';
            ctx.fill();
            if (mActive) {
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 1.15 * invZL;
              for (var ryi = 0; ryi < 6; ryi++) {
                var rAng = (ryi * Math.PI) / 3;
                ctx.beginPath();
                ctx.moveTo(mx + Math.cos(rAng) * mr * 0.5, my + Math.sin(rAng) * mr * 0.5);
                ctx.lineTo(mx + Math.cos(rAng) * mr * 0.72, my + Math.sin(rAng) * mr * 0.72);
                ctx.stroke();
              }
            }

            // Compact label
            var lblText = (mLt.name || 'Light') + (mActive ? '' : ' (OFF)');
            ctx.font = '600 ' + Math.round(10.5 * invZL) + 'px "Plus Jakarta Sans", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            var lTw = ctx.measureText(lblText).width;
            var lPadX = 4 * invZL;
            var lBy = my + mr + 4 * invZL;
            ctx.fillStyle = 'rgba(15,23,42,0.84)';
            ctx.fillRect(mx - lTw / 2 - lPadX, lBy - 1 * invZL, lTw + lPadX * 2, 13.5 * invZL);
            ctx.fillStyle = mActive ? '#f8fafc' : '#94a3b8';
            ctx.fillText(lblText, mx, lBy);
            ctx.restore();
          }

          if (hoverLightPreview && state.toolMode === 'light' && !drag) {
            ctx.save();
            var lhx = hoverLightPreview.x * room.cellSize;
            var lhy = hoverLightPreview.y * room.cellSize;
            ctx.beginPath();
            ctx.arc(lhx, lhy, 5 * invZL, 0, Math.PI * 2);
            ctx.fillStyle = state.fogGridSnap !== false ? '#f59e0b' : '#38bdf8';
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.4 * invZL;
            ctx.stroke();
            ctx.restore();
          }
        }

        // Animated map pings (visible to all players and DM; masked under active fog for players)
        if (pings.length > 0) {
          var nowPing = performance.now();
          pings = pings.filter(function (pg) { return nowPing - pg.startedAt < PING_DURATION; });
          for (var pi = 0; pi < pings.length; pi++) {
            var pg = pings[pi];
            if (playerFogOn && isWorldPointUnderActiveFog(pg.col, pg.row)) continue;
            if (state.role !== 'dm' && isVisibilityMaskEnforced() && !isWorldGridPointVisible(pg.col, pg.row)) continue;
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

        ctx.restore(); // end post-mask world overlay transform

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
      var snapOn = state.room.gridSnap !== false && state.fogGridSnap !== false;
      var gx = snapOn
        ? Math.floor(wx / state.room.cellSize - (iw - 1) / 2)
        : Math.round((wx / state.room.cellSize - iw / 2) * 100) / 100;
      var gy = snapOn
        ? Math.floor(wy / state.room.cellSize - (ih - 1) / 2)
        : Math.round((wy / state.room.cellSize - ih / 2) * 100) / 100;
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

    function computeFogPointAtClient(clientX, clientY) {
      var w = clientToWorld(clientX, clientY);
      var cs = state.room.cellSize || 1;
      var gx = Math.max(0, Math.min(state.room.gridCols, w.x / cs));
      var gy = Math.max(0, Math.min(state.room.gridRows, w.y / cs));
      if (state.fogGridSnap !== false) {
        gx = Math.round(gx);
        gy = Math.round(gy);
      } else {
        gx = Math.round(gx * 1000) / 1000;
        gy = Math.round(gy * 1000) / 1000;
      }
      return { x: gx, y: gy };
    }

    function isNearDraftStart(clientX, clientY) {
      if (!draftFogPoly || draftFogPoly.points.length < 3) return false;
      var rect = canvas.getBoundingClientRect();
      var p0 = draftFogPoly.points[0];
      var sx = rect.left + p0.x * state.room.cellSize * state.zoom + state.panX;
      var sy = rect.top + p0.y * state.room.cellSize * state.zoom + state.panY;
      return Math.hypot(clientX - sx, clientY - sy) <= 13;
    }

    function polygonSignedArea2(pts) {
      var s = 0;
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i];
        var b = pts[(i + 1) % pts.length];
        s += a.x * b.y - b.x * a.y;
      }
      return s;
    }

    function finalizeDraftFogPoly(clientX, clientY) {
      if (!draftFogPoly) return false;
      var pts = draftFogPoly.points.slice();
      if (pts.length < 3 || Math.abs(polygonSignedArea2(pts)) < 0.0005) {
        draftFogPoly = null;
        if (appendFogItemId) appendFogItemId = null;
        updateCursor();
        return false;
      }
      var targetAppendId = appendFogItemId;
      draftFogPoly = null;
      if (targetAppendId) {
        appendFogItemId = null;
        updateCursor();
        if (options.onAppendFogPolygon) options.onAppendFogPolygon(targetAppendId, pts);
        return true;
      }
      updateCursor();
      if (options.onCreateFogPolygon) {
        options.onCreateFogPolygon(pts, clientX, clientY);
      }
      return true;
    }

    function isNearObstacleDraftStart(clientX, clientY) {
      if (!draftObstaclePoly || draftObstaclePoly.points.length < 3) return false;
      var rect = canvas.getBoundingClientRect();
      var p0 = draftObstaclePoly.points[0];
      var sx = rect.left + p0.x * state.room.cellSize * state.zoom + state.panX;
      var sy = rect.top + p0.y * state.room.cellSize * state.zoom + state.panY;
      return Math.hypot(clientX - sx, clientY - sy) <= 13;
    }

    function finalizeDraftObstaclePoly(isClosed, clientX, clientY) {
      if (!draftObstaclePoly) return false;
      var pts = draftObstaclePoly.points.slice();
      var closed = Boolean(isClosed && pts.length >= 3);
      if (pts.length < 2) {
        draftObstaclePoly = null;
        updateCursor();
        return false;
      }
      if (closed && Math.abs(polygonSignedArea2(pts)) < 0.0005) {
        closed = false;
      }
      draftObstaclePoly = null;
      updateCursor();
      if (options.onCreateObstacle) {
        options.onCreateObstacle({ points: pts, closed: closed }, clientX, clientY);
      }
      return true;
    }

    function cancelDraftObstacle() {
      if (!draftObstaclePoly) return false;
      draftObstaclePoly = null;
      updateCursor();
      return true;
    }

    function cancelAppendFogPolygon() {
      if (!appendFogItemId && !draftFogPoly) return false;
      appendFogItemId = null;
      draftFogPoly = null;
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
      var tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
      var isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
      if (!isTyping && draftFogPoly) {
        if (e.key === 'Enter' && draftFogPoly.points.length >= 3) {
          e.preventDefault();
          finalizeDraftFogPoly(draftFogPoly.lastClickClientX || 240, draftFogPoly.lastClickClientY || 240);
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          if (draftFogPoly.points.length > 1) {
            draftFogPoly.points.pop();
            draftFogPoly.snapToStart = false;
          } else {
            draftFogPoly = null;
          }
          return;
        }
      }
      if (!isTyping && draftObstaclePoly) {
        if (e.key === 'Enter' && draftObstaclePoly.points.length >= 2) {
          e.preventDefault();
          finalizeDraftObstaclePoly(false, draftObstaclePoly.lastClickClientX || 240, draftObstaclePoly.lastClickClientY || 240);
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          if (draftObstaclePoly.points.length > 1) {
            draftObstaclePoly.points.pop();
            draftObstaclePoly.snapToStart = false;
          } else {
            draftObstaclePoly = null;
          }
          return;
        }
      }
      if (e.key === 'Escape') {
        if (movingItem) cancelMovingItem();
        if (rotatingItem) cancelRotatingItem();
        if (appendFogItemId || draftFogPoly) cancelAppendFogPolygon();
        if (draftObstaclePoly) cancelDraftObstacle();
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
      if (state.role === 'dm' && (appendFogItemId || state.toolMode === 'fog') && !e.shiftKey) {
        if (e.button === 2) {
          if (draftFogPoly) {
            cancelFogAt = Date.now();
            if (draftFogPoly.points.length > 1) {
              draftFogPoly.points.pop();
              draftFogPoly.snapToStart = false;
            } else {
              draftFogPoly = null;
            }
            return;
          }
          if (appendFogItemId) {
            cancelFogAt = Date.now();
            cancelAppendFogPolygon();
            return;
          }
        }
        if (e.button === 0) {
          panAnim = null;
          var fp = computeFogPointAtClient(e.clientX, e.clientY);
          var fWorld = clientToWorld(e.clientX, e.clientY);
          if (!draftFogPoly) {
            if (!appendFogItemId && !e.ctrlKey) {
              var hitFogsDown = findFogItemsAtWorld(fWorld.x, fWorld.y);
              if (hitFogsDown.length > 0 && options.onToggleFog) {
                options.onToggleFog(hitFogsDown[0].id);
                return;
              }
            }
            draftFogPoly = {
              points: [{ x: fp.x, y: fp.y }],
              hoverPoint: { x: fp.x, y: fp.y },
              snapToStart: false,
              lastClickAt: performance.now(),
              lastClickClientX: e.clientX,
              lastClickClientY: e.clientY,
            };
            updateCursor();
            return;
          }
          if (isNearDraftStart(e.clientX, e.clientY)) {
            finalizeDraftFogPoly(e.clientX, e.clientY);
            return;
          }
          var nowClick = performance.now();
          var isDbl = (nowClick - draftFogPoly.lastClickAt) < 340 &&
            Math.hypot(e.clientX - draftFogPoly.lastClickClientX, e.clientY - draftFogPoly.lastClickClientY) < 9;
          if (isDbl) {
            if (draftFogPoly.points.length >= 3) {
              finalizeDraftFogPoly(e.clientX, e.clientY);
            }
            return;
          }
          var lastPt = draftFogPoly.points[draftFogPoly.points.length - 1];
          if (Math.hypot(fp.x - lastPt.x, fp.y - lastPt.y) >= 0.002) {
            draftFogPoly.points.push({ x: fp.x, y: fp.y });
          }
          draftFogPoly.hoverPoint = { x: fp.x, y: fp.y };
          draftFogPoly.snapToStart = false;
          draftFogPoly.lastClickAt = nowClick;
          draftFogPoly.lastClickClientX = e.clientX;
          draftFogPoly.lastClickClientY = e.clientY;
          updateCursor();
          return;
        }
      }
      if (state.role === 'dm' && state.toolMode === 'obstacle' && !e.shiftKey) {
        if (e.button === 2) {
          if (draftObstaclePoly) {
            cancelObstacleAt = Date.now();
            if (draftObstaclePoly.points.length > 1) {
              draftObstaclePoly.points.pop();
              draftObstaclePoly.snapToStart = false;
            } else {
              draftObstaclePoly = null;
            }
            updateCursor();
            return;
          }
        }
        if (e.button === 0) {
          panAnim = null;
          var op = computeFogPointAtClient(e.clientX, e.clientY);
          var oWorld = clientToWorld(e.clientX, e.clientY);
          if (!draftObstaclePoly) {
            if (!e.ctrlKey) {
              var hitObsDown = findObstaclesAtWorld(oWorld.x, oWorld.y);
              if (hitObsDown.length > 0 && options.onToggleObstacle) {
                options.onToggleObstacle(hitObsDown[0].id);
                return;
              }
            }
            draftObstaclePoly = {
              points: [{ x: op.x, y: op.y }],
              hoverPoint: { x: op.x, y: op.y },
              snapToStart: false,
              lastClickAt: performance.now(),
              lastClickClientX: e.clientX,
              lastClickClientY: e.clientY,
            };
            updateCursor();
            return;
          }
          if (isNearObstacleDraftStart(e.clientX, e.clientY)) {
            finalizeDraftObstaclePoly(true, e.clientX, e.clientY);
            return;
          }
          var nowObClick = performance.now();
          var isObDbl = (nowObClick - draftObstaclePoly.lastClickAt) < 340 &&
            Math.hypot(e.clientX - draftObstaclePoly.lastClickClientX, e.clientY - draftObstaclePoly.lastClickClientY) < 9;
          if (isObDbl) {
            if (draftObstaclePoly.points.length >= 2) {
              finalizeDraftObstaclePoly(false, e.clientX, e.clientY);
            }
            return;
          }
          var lastObPt = draftObstaclePoly.points[draftObstaclePoly.points.length - 1];
          if (Math.hypot(op.x - lastObPt.x, op.y - lastObPt.y) >= 0.002) {
            draftObstaclePoly.points.push({ x: op.x, y: op.y });
          }
          draftObstaclePoly.hoverPoint = { x: op.x, y: op.y };
          draftObstaclePoly.snapToStart = false;
          draftObstaclePoly.lastClickAt = nowObClick;
          draftObstaclePoly.lastClickClientX = e.clientX;
          draftObstaclePoly.lastClickClientY = e.clientY;
          updateCursor();
          return;
        }
      }
      if (state.role === 'dm' && state.toolMode === 'light' && !e.shiftKey) {
        if (e.button === 0) {
          panAnim = null;
          var lw = clientToWorld(e.clientX, e.clientY);
          var hitLts = findLightsAtWorld(lw.x, lw.y);
          if (hitLts.length > 0) {
            var pickLt = hitLts[0];
            drag = {
              mode: 'light',
              lightId: pickLt.id,
              startClientX: e.clientX,
              startClientY: e.clientY,
              startX: Number(pickLt.x) || 0,
              startY: Number(pickLt.y) || 0,
              targetX: Number(pickLt.x) || 0,
              targetY: Number(pickLt.y) || 0,
              hasMoved: false,
            };
            state.selectedLightId = pickLt.id;
            try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
            updateCursor();
            return;
          }
          var lpt = computeFogPointAtClient(e.clientX, e.clientY);
          if (options.onCreateLightPoint) {
            options.onCreateLightPoint(lpt.x, lpt.y, e.clientX, e.clientY);
          }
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
            fogItems: findFogItemsAtWorld(info.world.x, info.world.y),
            fogMode: state.toolMode === 'fog',
            obstacles: findObstaclesAtWorld(info.world.x, info.world.y),
            obstacleMode: state.toolMode === 'obstacle',
            lights: findLightsAtWorld(info.world.x, info.world.y),
            lightMode: state.toolMode === 'light',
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
      if (draftFogPoly) {
        var dfp = computeFogPointAtClient(e.clientX, e.clientY);
        draftFogPoly.hoverPoint = dfp;
        draftFogPoly.snapToStart = isNearDraftStart(e.clientX, e.clientY);
        return;
      }
      if (state.role === 'dm' && (state.toolMode === 'fog' || appendFogItemId)) {
        hoverFogPreview = computeFogPointAtClient(e.clientX, e.clientY);
      } else {
        hoverFogPreview = null;
      }
      if (draftObstaclePoly) {
        var dop = computeFogPointAtClient(e.clientX, e.clientY);
        draftObstaclePoly.hoverPoint = dop;
        draftObstaclePoly.snapToStart = isNearObstacleDraftStart(e.clientX, e.clientY);
        return;
      }
      if (state.role === 'dm' && state.toolMode === 'obstacle') {
        hoverObstaclePreview = computeFogPointAtClient(e.clientX, e.clientY);
      } else {
        hoverObstaclePreview = null;
      }
      if (state.role === 'dm' && state.toolMode === 'light') {
        hoverLightPreview = computeFogPointAtClient(e.clientX, e.clientY);
      } else {
        hoverLightPreview = null;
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
      } else if (drag.mode === 'light' && drag.lightId) {
        var lMovePt = computeFogPointAtClient(e.clientX, e.clientY);
        drag.targetX = lMovePt.x;
        drag.targetY = lMovePt.y;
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
          if (state.role !== 'dm' && tokenHitsActiveObstacle(tok, d.targetGridX, d.targetGridY, state.room)) {
            if (options.onBlockedByObstacle) options.onBlockedByObstacle(tok);
            return;
          }
          if (state.room.gridSnap !== false && isTokenSpotOccupied(tok, d.targetGridX, d.targetGridY, false)) {
            return;
          }
          options.onMoveToken(d.tokenId, d.targetGridX, d.targetGridY);
        }
      } else if (d.mode === 'light' && d.lightId && d.hasMoved) {
        if (options.onMoveLight && (d.startX !== d.targetX || d.startY !== d.targetY)) {
          options.onMoveLight(d.lightId, d.targetX, d.targetY);
        }
      }
    }

    function onDblClick(e) {
      if (state.role === 'dm' && draftFogPoly && draftFogPoly.points.length >= 3) {
        e.preventDefault();
        finalizeDraftFogPoly(e.clientX, e.clientY);
        return;
      }
      if (state.role === 'dm' && draftObstaclePoly && draftObstaclePoly.points.length >= 2) {
        e.preventDefault();
        finalizeDraftObstaclePoly(false, e.clientX, e.clientY);
      }
    }

    function onContextMenu(e) {
      e.preventDefault();
      if (Date.now() - lastLongPressAt < 700) return;
      if (Date.now() - cancelMoveAt < 350) return;
      if (Date.now() - cancelRotateAt < 350) return;
      if (Date.now() - cancelFogAt < 350) return;
      if (Date.now() - cancelObstacleAt < 350) return;
      if (Date.now() - cancelMeasureAt < 350) return;
      if (cancelMovingItem()) return;
      if (cancelRotatingItem()) return;
      if (cancelAppendFogPolygon()) return;
      if (cancelDraftObstacle()) return;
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
      var hitFogs = findFogItemsAtWorld(info.world.x, info.world.y);
      var hitObs = findObstaclesAtWorld(info.world.x, info.world.y);
      var hitLights = findLightsAtWorld(info.world.x, info.world.y);
      var inDesignOverlayMode = state.toolMode === 'fog' || state.toolMode === 'obstacle' || state.toolMode === 'light';
      if (hit && !inDesignOverlayMode) options.onSelectToken(hit.id);
      options.onDmContextMenu({
        clientX: e.clientX,
        clientY: e.clientY,
        gridX: info.rawGridX,
        gridY: info.rawGridY,
        worldGridX: info.world.x / state.room.cellSize,
        worldGridY: info.world.y / state.room.cellSize,
        token: inDesignOverlayMode ? null : hit,
        tokens: hitTokens,
        item: inDesignOverlayMode ? null : (hitItems[0] || null),
        items: hitItems,
        fogItems: hitFogs,
        fogMode: state.toolMode === 'fog',
        obstacles: hitObs,
        obstacleMode: state.toolMode === 'obstacle',
        lights: hitLights,
        lightMode: state.toolMode === 'light',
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
    canvas.addEventListener('dblclick', onDblClick);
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
        if (patch.obstacles) {
          state.obstacles = patch.obstacles;
        }
        if (patch.lights) {
          state.lights = patch.lights;
        }
        if (patch.fogGridSnap !== undefined) {
          state.fogGridSnap = Boolean(patch.fogGridSnap);
        }
        if (patch.obstacleHighlight !== undefined) {
          state.obstacleHighlight = Boolean(patch.obstacleHighlight);
        }
        if (patch.dmVisibilityMode !== undefined) {
          state.dmVisibilityMode = patch.dmVisibilityMode;
        }
        if (typeof patch.dmFogOpacity === 'number') state.dmFogOpacity = Math.max(0, Math.min(1, patch.dmFogOpacity));
        if (patch.showTokenNames !== undefined) state.showTokenNames = Boolean(patch.showTokenNames);
        if (patch.localColor) state.localColor = patch.localColor;
        if (patch.activeTokenId !== undefined) state.activeTokenId = patch.activeTokenId;
        if (patch.selectedTokenId !== undefined) state.selectedTokenId = patch.selectedTokenId;
        if (patch.selectedItemId !== undefined) state.selectedItemId = patch.selectedItemId;
        if (patch.selectedFogId !== undefined) state.selectedFogId = patch.selectedFogId;
        if (patch.selectedObstacleId !== undefined) state.selectedObstacleId = patch.selectedObstacleId;
        if (patch.selectedLightId !== undefined) state.selectedLightId = patch.selectedLightId;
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
        if (mode !== 'fog') {
          draftFogPoly = null;
          hoverFogPreview = null;
        }
        if (mode !== 'obstacle') {
          draftObstaclePoly = null;
          hoverObstaclePreview = null;
        }
        if (mode !== 'light') {
          hoverLightPreview = null;
          state.selectedLightId = null;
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
      startAppendFogPolygon: function (fogId) {
        var fi = (state.fogItems || []).find(function (x) { return x.id === fogId; });
        if (!fi) return false;
        draftFogPoly = null;
        appendFogItemId = fi.id;
        state.selectedFogId = fi.id;
        updateCursor();
        return true;
      },
      startDraftFogPolygon: function (gridX, gridY) {
        if (state.role !== 'dm') return false;
        var sx = Math.max(0, Math.min(state.room.gridCols, Number(gridX) || 0));
        var sy = Math.max(0, Math.min(state.room.gridRows, Number(gridY) || 0));
        if (state.fogGridSnap !== false) {
          sx = Math.round(sx);
          sy = Math.round(sy);
        } else {
          sx = Math.round(sx * 1000) / 1000;
          sy = Math.round(sy * 1000) / 1000;
        }
        draftFogPoly = {
          points: [{ x: sx, y: sy }],
          hoverPoint: { x: sx, y: sy },
          snapToStart: false,
          lastClickAt: performance.now(),
          lastClickClientX: 0,
          lastClickClientY: 0,
        };
        updateCursor();
        return true;
      },
      cancelAppendFogPolygon: cancelAppendFogPolygon,
      startDraftObstacle: function (gridX, gridY) {
        if (state.role !== 'dm') return false;
        var sx = Math.max(0, Math.min(state.room.gridCols, Number(gridX) || 0));
        var sy = Math.max(0, Math.min(state.room.gridRows, Number(gridY) || 0));
        if (state.fogGridSnap !== false) {
          sx = Math.round(sx);
          sy = Math.round(sy);
        } else {
          sx = Math.round(sx * 1000) / 1000;
          sy = Math.round(sy * 1000) / 1000;
        }
        draftObstaclePoly = {
          points: [{ x: sx, y: sy }],
          hoverPoint: { x: sx, y: sy },
          snapToStart: false,
          lastClickAt: performance.now(),
          lastClickClientX: 0,
          lastClickClientY: 0,
        };
        updateCursor();
        return true;
      },
      cancelDraftObstacle: cancelDraftObstacle,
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
        canvas.removeEventListener('dblclick', onDblClick);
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
