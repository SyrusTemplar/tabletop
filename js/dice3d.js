/* Zero-dependency deterministic 3D rigid-body polyhedral dice engine on HTML5 2D Canvas.
 * Swappable module interface: window.VTT_DICE_3D
 *   - simulateRoll3D(spec) -> { payload, settleMs }   (pure headless physics, no DOM/canvas needed)
 *   - createDiceOverlay3D({ canvas, container }) -> { spawnSeededRoll, spawnRoll, clear, destroy, _getActiveCount }
 */
(function (global) {
  var MAX_VISUAL_DICE = 30;
  var FIXED_DT = 1 / 120;
  var MAX_SIM_TIME = 6.5;
  var WORLD_W = 1000;
  var WORLD_H = 620;
  var GRAVITY = 1580;
  var CAM_DIST = 960;
  var TWO_PI = Math.PI * 2;
  var PHI = (1 + Math.sqrt(5)) / 2;
  var DIE_ORDER = [4, 6, 8, 10, 12, 20, 100];

  // ── Deterministic 32-bit PRNG (Mulberry32) ─────────────────────────────────
  function createRng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ── Vector & Quaternion math ──────────────────────────────────────────────
  function v3(x, y, z) { return { x: x, y: y, z: z }; }
  function vAdd(a, b) { return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }; }
  function vSub(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
  function vScale(a, s) { return { x: a.x * s, y: a.y * s, z: a.z * s }; }
  function vDot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
  function vCross(a, b) {
    return {
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x,
    };
  }
  function vLen(a) { return Math.hypot(a.x, a.y, a.z); }
  function vNorm(a) {
    var l = vLen(a) || 1;
    return { x: a.x / l, y: a.y / l, z: a.z / l };
  }

  // Right-handed light: upper-left-front key + soft lower-right cool fill
  var KEY_LIGHT = vNorm(v3(-0.52, -0.58, 0.86));
  var FILL_LIGHT = vNorm(v3(0.68, 0.45, 0.32));
  var VIEW_DIR = v3(0, 0, 1);
  var HALF_VEC = vNorm(vAdd(KEY_LIGHT, VIEW_DIR));

  function qNorm(q) {
    var l = Math.hypot(q.w, q.x, q.y, q.z) || 1;
    return { w: q.w / l, x: q.x / l, y: q.y / l, z: q.z / l };
  }
  function qMul(a, b) {
    return {
      w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
      x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
      y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
      z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    };
  }
  function qAxisAngle(axis, angle) {
    var n = vNorm(axis);
    var half = angle * 0.5;
    var s = Math.sin(half);
    return { w: Math.cos(half), x: n.x * s, y: n.y * s, z: n.z * s };
  }
  function qRotateVec(q, v) {
    var qv = { x: q.x, y: q.y, z: q.z };
    var uv = vCross(qv, v);
    var uuv = vCross(qv, uv);
    return {
      x: v.x + 2 * (uv.x * q.w + uuv.x),
      y: v.y + 2 * (uv.y * q.w + uuv.y),
      z: v.z + 2 * (uv.z * q.w + uuv.z),
    };
  }
  function qFromTo(from, to) {
    var f = vNorm(from);
    var t = vNorm(to);
    var d = vDot(f, t);
    if (d > 0.99999) return { w: 1, x: 0, y: 0, z: 0 };
    if (d < -0.99999) {
      var ortho = Math.abs(f.x) < 0.8 ? v3(1, 0, 0) : v3(0, 1, 0);
      return qAxisAngle(vCross(f, ortho), Math.PI);
    }
    var c = vCross(f, t);
    return qNorm({ w: 1 + d, x: c.x, y: c.y, z: c.z });
  }
  function qRandom(rng) {
    var u1 = rng();
    var u2 = rng() * TWO_PI;
    var u3 = rng() * TWO_PI;
    var s1 = Math.sqrt(1 - u1);
    var s2 = Math.sqrt(u1);
    return {
      w: s1 * Math.sin(u2),
      x: s1 * Math.cos(u2),
      y: s2 * Math.sin(u3),
      z: s2 * Math.cos(u3),
    };
  }
  function qIntegrate(q, omega, dt) {
    var mag = vLen(omega);
    if (mag < 1e-6) return q;
    var half = mag * dt * 0.5;
    var s = Math.sin(half) / mag;
    var dq = { w: Math.cos(half), x: omega.x * s, y: omega.y * s, z: omega.z * s };
    return qNorm(qMul(dq, q));
  }
  function qSlerp(a, b, t) {
    var dot = a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z;
    var bq = dot < 0 ? { w: -b.w, x: -b.x, y: -b.y, z: -b.z } : b;
    dot = Math.abs(dot);
    if (dot > 0.9995) {
      return qNorm({
        w: a.w + (bq.w - a.w) * t,
        x: a.x + (bq.x - a.x) * t,
        y: a.y + (bq.y - a.y) * t,
        z: a.z + (bq.z - a.z) * t,
      });
    }
    var theta0 = Math.acos(Math.min(1, dot));
    var sin0 = Math.sin(theta0);
    var theta = theta0 * t;
    var s0 = Math.cos(theta) - dot * Math.sin(theta) / sin0;
    var s1 = Math.sin(theta) / sin0;
    return qNorm({
      w: s0 * a.w + s1 * bq.w,
      x: s0 * a.x + s1 * bq.x,
      y: s0 * a.y + s1 * bq.y,
      z: s0 * a.z + s1 * bq.z,
    });
  }

  // ── Color helpers ─────────────────────────────────────────────────────────
  function parseHex(hex) {
    var s = String(hex || '').trim().replace(/^#/, '');
    if (s.length === 3) {
      s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
    }
    if (!/^[0-9a-fA-F]{6}$/.test(s)) return { r: 59, g: 130, b: 246 };
    return {
      r: parseInt(s.slice(0, 2), 16),
      g: parseInt(s.slice(2, 4), 16),
      b: parseInt(s.slice(4, 6), 16),
    };
  }
  function clampByte(n) { return Math.max(0, Math.min(255, Math.round(n))); }
  function luminance(rgb) {
    function ch(v) {
      var n = v / 255;
      return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * ch(rgb.r) + 0.7152 * ch(rgb.g) + 0.0722 * ch(rgb.b);
  }
  function litFaceColor(rgb, diffuse, spec, ambient) {
    var lum = ambient + diffuse;
    var specAdd = spec * 210;
    return 'rgb(' +
      clampByte(rgb.r * lum + specAdd) + ',' +
      clampByte(rgb.g * lum + specAdd * 0.98) + ',' +
      clampByte(rgb.b * lum + specAdd * 0.95) + ')';
  }
  function shadeHex(rgb, factor) {
    if (factor >= 0) {
      return 'rgb(' +
        clampByte(rgb.r + (255 - rgb.r) * factor) + ',' +
        clampByte(rgb.g + (255 - rgb.g) * factor) + ',' +
        clampByte(rgb.b + (255 - rgb.b) * factor) + ')';
    }
    var k = 1 + factor;
    return 'rgb(' + clampByte(rgb.r * k) + ',' + clampByte(rgb.g * k) + ',' + clampByte(rgb.b * k) + ')';
  }

  // ── Exact convex 3D mesh builders ─────────────────────────────────────────
  function finalizeMesh(rawVerts, rawFaces, opts) {
    opts = opts || {};
    var verts = rawVerts.map(vNorm);
    var faces = [];
    for (var i = 0; i < rawFaces.length; i++) {
      var idxs = rawFaces[i].slice();
      var center = v3(0, 0, 0);
      for (var k = 0; k < idxs.length; k++) {
        center = vAdd(center, verts[idxs[k]]);
      }
      center = vScale(center, 1 / idxs.length);

      var n = vCross(vSub(verts[idxs[1]], verts[idxs[0]]), vSub(verts[idxs[2]], verts[idxs[0]]));
      if (vDot(n, center) < 0) {
        idxs.reverse();
        n = vScale(n, -1);
      }
      n = vNorm(n);

      var upHint;
      var labelPos = center;
      if (opts.labelPosFn) {
        labelPos = opts.labelPosFn(idxs, verts, center);
      }
      if (opts.upHintFn) {
        upHint = opts.upHintFn(idxs, verts, center, n);
      } else {
        upHint = vSub(verts[idxs[0]], center);
      }
      var projUp = vSub(upHint, vScale(n, vDot(upHint, n)));
      if (vLen(projUp) < 1e-4) {
        projUp = vSub(verts[idxs[0]], center);
        projUp = vSub(projUp, vScale(n, vDot(projUp, n)));
      }
      var vAxis = vNorm(vScale(projUp, -1));
      var uAxis = vNorm(vCross(vAxis, n));
      vAxis = vNorm(vCross(n, uAxis));

      var minEdge = Infinity;
      for (var e = 0; e < idxs.length; e++) {
        var pa = verts[idxs[e]];
        var pb = verts[idxs[(e + 1) % idxs.length]];
        var toLine = vSub(labelPos, pa);
        var edgeDir = vNorm(vSub(pb, pa));
        var perp = vSub(toLine, vScale(edgeDir, vDot(toLine, edgeDir)));
        var dist = vLen(perp);
        if (dist < minEdge) minEdge = dist;
      }

      // Face plane distance from origin (used for exact stable flat-face resting height)
      var planeDist = Math.abs(vDot(verts[idxs[0]], n));

      faces.push({
        idxs: idxs,
        normal: n,
        center: center,
        labelPos: labelPos,
        uAxis: uAxis,
        vAxis: vAxis,
        inRadius: Math.max(0.18, minEdge),
        planeDist: planeDist,
        label: opts.labels ? opts.labels[i] : String(i + 1),
      });
    }
    return { verts: verts, faces: faces };
  }

  function buildTetrahedron() {
    var verts = [
      v3(1, 1, 1),
      v3(1, -1, -1),
      v3(-1, 1, -1),
      v3(-1, -1, 1),
    ];
    var faces = [
      [0, 1, 2],
      [0, 2, 3],
      [0, 3, 1],
      [1, 3, 2],
    ];
    var vertexLabels = ['1', '2', '3', '4'];
    var mesh = finalizeMesh(verts, faces, {
      labels: ['1', '2', '3', '4'],
    });
    mesh.vertexLabels = vertexLabels;
    for (var fi = 0; fi < mesh.faces.length; fi++) {
      var face = mesh.faces[fi];
      var corners = [];
      for (var ci = 0; ci < face.idxs.length; ci++) {
        var vi = face.idxs[ci];
        var vPos = mesh.verts[vi];
        var cPos = vAdd(vScale(face.center, 0.68), vScale(vPos, 0.32));
        var projUp = vSub(vPos, face.center);
        projUp = vSub(projUp, vScale(face.normal, vDot(projUp, face.normal)));
        var vAxis = vNorm(vScale(projUp, -1));
        var uAxis = vNorm(vCross(vAxis, face.normal));
        vAxis = vNorm(vCross(face.normal, uAxis));
        corners.push({
          vertIdx: vi,
          label: vertexLabels[vi],
          pos: cPos,
          uAxis: uAxis,
          vAxis: vAxis,
        });
      }
      face.corners = corners;
    }
    return mesh;
  }

  function buildCube() {
    var verts = [
      v3(-1, -1, -1), v3(1, -1, -1), v3(1, 1, -1), v3(-1, 1, -1),
      v3(-1, -1, 1),  v3(1, -1, 1),  v3(1, 1, 1),  v3(-1, 1, 1),
    ];
    var faces = [
      [4, 5, 6, 7], // +Z = 6
      [0, 3, 2, 1], // -Z = 1
      [1, 2, 6, 5], // +X = 2
      [0, 4, 7, 3], // -X = 5
      [3, 7, 6, 2], // +Y = 3
      [0, 1, 5, 4], // -Y = 4
    ];
    return finalizeMesh(verts, faces, {
      labels: ['6', '1', '2', '5', '3', '4'],
      upHintFn: function (idxs, vs, center) {
        return vSub(vScale(vAdd(vs[idxs[0]], vs[idxs[1]]), 0.5), center);
      },
    });
  }

  function buildOctahedron() {
    var verts = [
      v3(1, 0, 0), v3(-1, 0, 0),
      v3(0, 1, 0), v3(0, -1, 0),
      v3(0, 0, 1), v3(0, 0, -1),
    ];
    var faces = [
      [4, 0, 2], [4, 2, 1], [4, 1, 3], [4, 3, 0],
      [5, 2, 0], [5, 1, 2], [5, 3, 1], [5, 0, 3],
    ];
    return finalizeMesh(verts, faces, {
      labels: ['8', '6', '4', '2', '5', '7', '1', '3'],
    });
  }

  function buildD10() {
    // True pentagonal trapezohedron: 10 exact coplanar kite faces
    var rXY = 0.94;
    var h = rXY * 1.08;
    var zOff = h * Math.pow(Math.tan(Math.PI / 10), 2);
    var verts = [v3(0, 0, h), v3(0, 0, -h)];
    var i;
    for (i = 0; i < 5; i++) {
      var aU = (i / 5) * TWO_PI;
      verts.push(v3(Math.cos(aU) * rXY, Math.sin(aU) * rXY, zOff));
    }
    for (i = 0; i < 5; i++) {
      var aL = ((i + 0.5) / 5) * TWO_PI;
      verts.push(v3(Math.cos(aL) * rXY, Math.sin(aL) * rXY, -zOff));
    }
    var faces = [];
    for (i = 0; i < 5; i++) {
      faces.push([0, 2 + i, 7 + i, 2 + ((i + 1) % 5)]);
    }
    for (i = 0; i < 5; i++) {
      faces.push([1, 7 + i, 2 + ((i + 1) % 5), 7 + ((i + 1) % 5)]);
    }
    return finalizeMesh(verts, faces, {
      labels: ['1', '3', '5', '7', '9', '10', '8', '6', '4', '2'],
      upHintFn: function (idxs, vs, center) {
        var apexIdx = idxs.indexOf(0) !== -1 ? 0 : 1;
        return vSub(vs[apexIdx], center);
      },
      labelPosFn: function (idxs, vs) {
        var apexIdx = idxs.indexOf(0) !== -1 ? 0 : 1;
        var apex = vs[apexIdx];
        var ring = idxs.filter(function (k) { return k !== apexIdx; });
        var oppApex = apexIdx === 0 ? vs[1] : vs[0];
        var sorted = ring.slice().sort(function (a, b) {
          return vLen(vSub(vs[b], oppApex)) - vLen(vSub(vs[a], oppApex));
        });
        var tail = vs[sorted[2]];
        return vAdd(vScale(apex, 0.34), vScale(tail, 0.66));
      },
    });
  }

  function buildIcosahedron() {
    var verts = [
      v3(0, -1, -PHI), v3(0, 1, -PHI), v3(0, -1, PHI), v3(0, 1, PHI),
      v3(-1, -PHI, 0), v3(1, -PHI, 0), v3(-1, PHI, 0), v3(1, PHI, 0),
      v3(-PHI, 0, -1), v3(PHI, 0, -1), v3(-PHI, 0, 1), v3(PHI, 0, 1),
    ].map(vNorm);

    var targetEdge = vLen(vSub(verts[0], verts[1]));
    var tol = targetEdge * 0.08;
    var faces = [];
    for (var i = 0; i < verts.length; i++) {
      for (var j = i + 1; j < verts.length; j++) {
        if (Math.abs(vLen(vSub(verts[i], verts[j])) - targetEdge) > tol) continue;
        for (var k = j + 1; k < verts.length; k++) {
          if (Math.abs(vLen(vSub(verts[i], verts[k])) - targetEdge) > tol) continue;
          if (Math.abs(vLen(vSub(verts[j], verts[k])) - targetEdge) > tol) continue;
          faces.push([i, j, k]);
        }
      }
    }
    var labels = [];
    for (var f = 0; f < faces.length; f++) labels.push(String(f + 1));
    return finalizeMesh(verts, faces, {
      labels: labels,
      labelPosFn: function (idxs, vs, center) {
        var baseMid = vScale(vAdd(vs[idxs[1]], vs[idxs[2]]), 0.5);
        return vAdd(vScale(center, 0.88), vScale(baseMid, 0.12));
      },
    });
  }

  function buildDodecahedron() {
    var ico = buildIcosahedron();
    var verts = ico.faces.map(function (f) { return vNorm(f.center); });
    var icoNormals = ico.verts;
    var faces = [];
    for (var i = 0; i < icoNormals.length; i++) {
      var n = icoNormals[i];
      var scored = verts.map(function (v, idx) { return { idx: idx, d: vDot(v, n) }; });
      scored.sort(function (a, b) { return b.d - a.d; });
      var ring = scored.slice(0, 5).map(function (s) { return s.idx; });
      var ref = vSub(verts[ring[0]], vScale(n, vDot(verts[ring[0]], n)));
      var u = vNorm(ref);
      var v = vNorm(vCross(n, u));
      ring.sort(function (a, b) {
        return Math.atan2(vDot(verts[a], v), vDot(verts[a], u)) -
               Math.atan2(vDot(verts[b], v), vDot(verts[b], u));
      });
      faces.push(ring);
    }
    var labels = [];
    for (var f = 0; f < faces.length; f++) labels.push(String(f + 1));
    return finalizeMesh(verts, faces, {
      labels: labels,
      upHintFn: function (idxs, vs, center) {
        return vSub(vs[idxs[0]], center);
      },
    });
  }

  var MESHES = {
    4: buildTetrahedron(),
    6: buildCube(),
    8: buildOctahedron(),
    10: buildD10(),
    12: buildDodecahedron(),
    20: buildIcosahedron(),
  };

  function getMeshForSides(sides) {
    return MESHES[sides] || MESHES[20];
  }

  function buildLabelMap(sides, isTens, isUnits) {
    if (isTens) return ['10', '30', '50', '70', '90', '00', '80', '60', '40', '20'];
    if (isUnits) return ['1', '3', '5', '7', '9', '0', '8', '6', '4', '2'];
    var m = getMeshForSides(sides);
    return m.faces.map(function (f) { return f.label; });
  }

  function computePhysRadius(batchCount) {
    var base = 44;
    if (batchCount > 18) base = 33;
    else if (batchCount > 10) base = 38;
    else if (batchCount > 6) base = 41;
    return base;
  }

  // Read the authentic face/apex currently facing straight up (+Z)
  function getTopOrientationInfo(die) {
    var mesh = die.mesh;
    if (die.sides === 4) {
      var bestV = 0;
      var bestVz = -Infinity;
      for (var vi = 0; vi < mesh.verts.length; vi++) {
        var vz = qRotateVec(die.q, mesh.verts[vi]).z;
        if (vz > bestVz) { bestVz = vz; bestV = vi; }
      }
      // For a regular tetrahedron, resting base is opposite the top apex; base lies flat when apex points at +Z
      return {
        isD4: true,
        faceIdx: -1,
        apexIdx: bestV,
        alignment: bestVz,
        label: String(bestV + 1),
        restNormal: v3(0, 0, 1),
        targetLocalVec: mesh.verts[bestV],
      };
    }
    var bestF = 0;
    var bestFz = -Infinity;
    for (var fi = 0; fi < mesh.faces.length; fi++) {
      var fz = qRotateVec(die.q, mesh.faces[fi].normal).z;
      if (fz > bestFz) { bestFz = fz; bestF = fi; }
    }
    return {
      isD4: false,
      faceIdx: bestF,
      apexIdx: -1,
      alignment: bestFz,
      label: die.labels[bestF],
      targetLocalVec: mesh.faces[bestF].normal,
    };
  }

  // Lowest supported resting plane height for a given orientation
  function getBottomFaceInfo(die) {
    var mesh = die.mesh;
    var bestF = 0;
    var minZ = Infinity;
    for (var fi = 0; fi < mesh.faces.length; fi++) {
      var nz = qRotateVec(die.q, mesh.faces[fi].normal).z;
      if (nz < minZ) { minZ = nz; bestF = fi; }
    }
    return {
      faceIdx: bestF,
      face: mesh.faces[bestF],
      alignment: -minZ,
    };
  }

  // ── Deterministic Headless Simulation Core ────────────────────────────────
  function buildRollQueueFromCounts(counts) {
    var queue = [];
    for (var i = 0; i < DIE_ORDER.length; i++) {
      var sides = DIE_ORDER[i];
      var maxCnt = sides === 100 ? 1 : 30;
      var raw = counts && counts[sides];
      var cnt = Math.max(0, Math.min(maxCnt, Math.floor(Number(raw) || 0)));
      if (cnt <= 0) continue;
      for (var r = 0; r < cnt; r++) {
        if (queue.length >= MAX_VISUAL_DICE) break;
        if (sides === 100) {
          var pairId = queue.length + '_' + r;
          queue.push({ origSides: 100, sides: 10, isTens: true, isUnits: false, pairId: pairId });
          if (queue.length < MAX_VISUAL_DICE) {
            queue.push({ origSides: 100, sides: 10, isTens: false, isUnits: true, pairId: pairId });
          }
        } else {
          queue.push({ origSides: sides, sides: sides, isTens: false, isUnits: false, pairId: null });
        }
      }
    }
    return queue;
  }

  function createWorld(spec, colorHex) {
    var seed = (Number(spec && spec.seed) >>> 0) || 1;
    var rng = createRng(seed);
    var queue = buildRollQueueFromCounts(spec && spec.counts);
    var physR = computePhysRadius(queue.length);
    var launchEdge = Math.floor(rng() * 3); // 0=left, 1=right, 2=top
    var rgb = parseHex(colorHex || (spec && spec.senderColor) || '#3b82f6');
    var isBright = luminance(rgb) > 0.56;
    var ink = isBright ? '#0f172a' : '#f8fafc';
    var inkStroke = isBright ? 'rgba(255,255,255,0.52)' : 'rgba(15,23,42,0.72)';

    var dice = [];
    for (var i = 0; i < queue.length; i++) {
      var item = queue[i];
      var mesh = getMeshForSides(item.sides);
      var labels = buildLabelMap(item.sides, item.isTens, item.isUnits);
      var pr = physR * (item.sides === 4 ? 1.18 : 1);
      var startX, startY, targetX, targetY;
      targetX = WORLD_W * (0.24 + rng() * 0.52);
      targetY = WORLD_H * (0.24 + rng() * 0.52);

      if (launchEdge === 0) {
        startX = pr + 30 + rng() * 48;
        startY = WORLD_H * (0.18 + rng() * 0.64);
        targetX = Math.max(startX + WORLD_W * 0.36, targetX);
      } else if (launchEdge === 1) {
        startX = WORLD_W - pr - 30 - rng() * 48;
        startY = WORLD_H * (0.18 + rng() * 0.64);
        targetX = Math.min(startX - WORLD_W * 0.36, targetX);
      } else {
        startX = WORLD_W * (0.18 + rng() * 0.64);
        startY = pr + 34 + rng() * 42;
        targetY = Math.max(startY + WORLD_H * 0.32, targetY);
      }

      var throwFactor = 1.18 + rng() * 0.42;
      var vx = (targetX - startX) * throwFactor + (rng() - 0.5) * 180;
      var vy = (targetY - startY) * throwFactor + (rng() - 0.5) * 180;
      var spd = Math.hypot(vx, vy);
      if (spd > 780) {
        vx = (vx / spd) * 780;
        vy = (vy / spd) * 780;
      } else if (spd < 340) {
        var ang = Math.atan2(vy || 0.25, vx || 1);
        vx = Math.cos(ang) * 340;
        vy = Math.sin(ang) * 340;
      }

      var launchDelay = i * Math.min(0.055, 0.24 / Math.max(1, queue.length));
      dice.push({
        id: i + 1,
        origSides: item.origSides,
        sides: item.sides,
        pairId: item.pairId,
        mesh: mesh,
        labels: labels,
        isTens: item.isTens,
        isUnits: item.isUnits,
        color: colorHex || (spec && spec.senderColor) || '#3b82f6',
        rgb: rgb,
        ink: ink,
        inkStroke: inkStroke,
        physR: pr,
        x: startX,
        y: startY,
        z: pr * 1.45 + 65 + rng() * 55,
        vx: vx,
        vy: vy,
        vz: 145 + rng() * 140,
        q: qRandom(rng),
        omega: v3(
          (rng() < 0.5 ? -1 : 1) * (6.2 + rng() * 7.8),
          (rng() < 0.5 ? -1 : 1) * (6.2 + rng() * 7.8),
          (rng() < 0.5 ? -1 : 1) * (3.2 + rng() * 5.6)
        ),
        // Mild isotropic solid-body inertia for natural weighty polyhedron tumble
        invI: 1 / (0.42 * pr * pr),
        bornAt: launchDelay,
        age: 0,
        active: false,
        settled: false,
        settledAt: 0,
        fading: false,
        fadeStart: 0,
        alpha: 1,
        ownerId: String((spec && spec.ownerId) || ''),
        rollId: Number((spec && spec.rollId) || 0),
        batchCount: queue.length,
        stableTime: 0,
        stuckTime: 0,
        targetFaceIdx: -1,
        targetApexIdx: -1,
        targetLabel: '',
        isCrit100: false,
        bounces: 0,
        nudgeSeed: rng() * TWO_PI,
      });
    }

    return {
      seed: seed,
      rng: rng,
      elapsed: 0,
      dice: dice,
      batchCount: queue.length,
      modifier: Math.max(-999, Math.min(999, Math.floor(Number(spec && spec.modifier) || 0))),
      label: String((spec && spec.label) || '').trim().slice(0, 48),
      allSettled: false,
    };
  }

  function applyFloorContacts(d, dt, onImpact) {
    var mesh = d.mesh;
    var r = d.physR;
    var invI = d.invI;
    var contacts = [];
    var maxPen = 0;

    for (var i = 0; i < mesh.verts.length; i++) {
      var lv = mesh.verts[i];
      var rv = qRotateVec(d.q, lv);
      var rx = rv.x * r;
      var ry = rv.y * r;
      var rz = rv.z * r;
      var wz = d.z + rz;
      if (wz <= 0.05) {
        var pen = Math.max(0, -wz);
        if (pen > maxPen) maxPen = pen;
        contacts.push({ rx: rx, ry: ry, rz: rz, pen: pen });
      }
    }

    if (!contacts.length) return 0;

    // Prevent floor sinking cleanly without adding upward bounce energy
    if (maxPen > 0) {
      d.z += maxPen;
    }

    var w = 1 / contacts.length;
    var mu = 0.54; // tactile tabletop felt/wood grip
    var hadImpact = false;
    var maxImpactVn = 0;
    var isFlatSupport = contacts.length >= 3;

    for (var c = 0; c < contacts.length; c++) {
      var ct = contacts[c];
      // v_c = v + omega × r
      var vcx = d.vx + (d.omega.y * ct.rz - d.omega.z * ct.ry);
      var vcy = d.vy + (d.omega.z * ct.rx - d.omega.x * ct.rz);
      var vcz = d.vz + (d.omega.x * ct.ry - d.omega.y * ct.rx);

      var jn = 0;
      if (vcz < 0) {
        // r × n where n = (0, 0, 1) -> (ry, -rx, 0)
        var rnx = ct.ry;
        var rny = -ct.rx;
        var invMassN = 1 + (rnx * rnx + rny * rny) * invI;
        var absVn = -vcz;
        // Weighty velocity-dependent bounce: gentle hops at speed, dead resting contact when slow
        var rest = absVn > 290 ? 0.34 : (absVn > 140 ? 0.18 : 0);
        if (absVn > 120) hadImpact = true;
        if (absVn > maxImpactVn) maxImpactVn = absVn;
        jn = (-(1 + rest) * vcz / invMassN) * w;
        if (jn < 0) jn = 0;

        d.vz += jn;
        d.omega.x += rnx * jn * invI;
        d.omega.y += rny * jn * invI;
      }

      // Tangential Coulomb friction impulse (couples linear sliding directly into realistic rolling)
      var totalN = jn + GRAVITY * dt * w;
      var vtx = d.vx + (d.omega.y * ct.rz - d.omega.z * ct.ry);
      var vty = d.vy + (d.omega.z * ct.rx - d.omega.x * ct.rz);
      var vtLen = Math.hypot(vtx, vty);
      if (vtLen > 0.01 && totalN > 0) {
        var tx = vtx / vtLen;
        var ty = vty / vtLen;
        var rtx = -ct.rz * ty;
        var rty = ct.rz * tx;
        var rtz = ct.rx * ty - ct.ry * tx;
        var invMassT = 1 + (rtx * rtx + rty * rty + rtz * rtz) * invI;
        var jt = (-vtLen / invMassT) * w;
        var maxJt = mu * totalN;
        if (jt < -maxJt) jt = -maxJt;
        if (jt > maxJt) jt = maxJt;

        d.vx += tx * jt;
        d.vy += ty * jt;
        // Dampen spin slightly less when resting flat so corner hits still tip smoothly
        var spinScale = isFlatSupport ? 0.65 : 1.0;
        d.omega.x += rtx * jt * invI * spinScale;
        d.omega.y += rty * jt * invI * spinScale;
        d.omega.z += rtz * jt * invI * spinScale;
      }
    }

    if (hadImpact) d.bounces++;
    if (onImpact && maxImpactVn > 75) {
      onImpact({
        type: 'floor',
        intensity: Math.min(1, maxImpactVn / 560),
        sides: d.sides,
        dieId: d.id,
      });
    }
    return contacts.length;
  }

  function resolvePairCollisions(dice, onImpact) {
    var len = dice.length;
    for (var i = 0; i < len; i++) {
      var a = dice[i];
      if (!a.active || a.fading) continue;
      for (var j = i + 1; j < len; j++) {
        var b = dice[j];
        if (!b.active || b.fading) continue;
        var aFixed = a.settled;
        var bFixed = b.settled;
        if (aFixed && bFixed) continue;
        var dz = b.z - a.z;
        if (Math.abs(dz) > (a.physR + b.physR) * 0.96) continue;
        var dx = b.x - a.x;
        var dy = b.y - a.y;
        var dist = Math.hypot(dx, dy);
        var minDist = (a.physR + b.physR) * 0.96;
        if (dist < minDist) {
          var nx = dist > 0.001 ? dx / dist : Math.cos(i * 2.1 + j * 1.3);
          var ny = dist > 0.001 ? dy / dist : Math.sin(i * 2.1 + j * 1.3);
          var overlap = minDist - dist;
          // Other players' settled dice act as fixed rigid obstacles so their rolled faces stay untouched
          var differentRollObstacle = (aFixed && !bFixed && (a.ownerId !== b.ownerId || a.rollId !== b.rollId)) ||
            (bFixed && !aFixed && (a.ownerId !== b.ownerId || a.rollId !== b.rollId));

          if (aFixed) {
            b.x += nx * overlap; b.y += ny * overlap;
          } else if (bFixed) {
            a.x -= nx * overlap; a.y -= ny * overlap;
          } else {
            a.x -= nx * overlap * 0.5; a.y -= ny * overlap * 0.5;
            b.x += nx * overlap * 0.5; b.y += ny * overlap * 0.5;
          }

          var rvx = b.vx - a.vx;
          var rvy = b.vy - a.vy;
          var vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            var rest = differentRollObstacle ? 0.56 : 0.44;
            var knock = Math.abs(vn);
            if (differentRollObstacle) {
              var bounceImp = -(1 + rest) * vn;
              var mover = aFixed ? b : a;
              var dir = aFixed ? 1 : -1;
              mover.vx += dir * bounceImp * nx;
              mover.vy += dir * bounceImp * ny;
              if (mover.z < (aFixed ? a.physR : b.physR) * 1.15 && knock > 110) {
                mover.vz = Math.max(mover.vz, Math.min(220, knock * 0.34));
              }
              if (onImpact && knock > 42) {
                onImpact({
                  type: 'clack',
                  intensity: Math.min(1, knock / 420),
                  sides: mover.sides,
                  dieId: mover.id,
                });
              }
              if (knock > 45) {
                var otx = -ny;
                var oty = nx;
                var ovt = rvx * otx + rvy * oty;
                var oSpin = Math.max(-3.6, Math.min(3.6, ovt * 0.009));
                mover.omega.z += dir * oSpin;
                mover.omega.x -= dir * ny * (bounceImp * 0.009);
                mover.omega.y += dir * nx * (bounceImp * 0.009);
              }
            } else {
              var jImp = -(1 + rest) * vn * 0.5;
              if (!aFixed) {
                a.vx -= jImp * nx;
                a.vy -= jImp * ny;
              }
              if (!bFixed) {
                b.vx += jImp * nx;
                b.vy += jImp * ny;
              }
              if (onImpact && knock > 42) {
                onImpact({
                  type: 'clack',
                  intensity: Math.min(1, knock / 420),
                  sides: a.sides,
                  dieId: a.id,
                });
              }
              if (knock > 55) {
                var tx = -ny;
                var ty = nx;
                var vt = rvx * tx + rvy * ty;
                var spinKick = Math.max(-3.2, Math.min(3.2, vt * 0.008));
                if (aFixed) { a.settled = false; a.stableTime = 0; a.settledAt = 0; }
                if (bFixed) { b.settled = false; b.stableTime = 0; b.settledAt = 0; }
                a.omega.z -= spinKick;
                b.omega.z += spinKick;
                a.omega.x += ny * (jImp * 0.012);
                a.omega.y -= nx * (jImp * 0.012);
                b.omega.x -= ny * (jImp * 0.012);
                b.omega.y += nx * (jImp * 0.012);
              }
            }
          }
        }
      }
    }
  }

  function finalizeDieRest(d) {
    // Only called when gravity has already settled the die onto a face (alignment > 0.985)
    // Preserves exact landed face and exact yaw — zero snapping to any predetermined face!
    var bottom = getBottomFaceInfo(d);
    var botWorldN = qRotateVec(d.q, bottom.face.normal);
    var qFix = qFromTo(botWorldN, v3(0, 0, -1));
    d.q = qNorm(qMul(qFix, d.q));
    d.z = bottom.face.planeDist * d.physR;
    d.vx = 0; d.vy = 0; d.vz = 0;
    d.omega = v3(0, 0, 0);
    d.settled = true;

    var top = getTopOrientationInfo(d);
    d.targetFaceIdx = top.faceIdx;
    d.targetApexIdx = top.apexIdx;
    d.targetLabel = top.label;
  }

  function stepWorld(world, dt) {
    if (world.allSettled) return;
    world.elapsed += dt;
    var dice = world.dice;

    for (var i = 0; i < dice.length; i++) {
      var d = dice[i];
      if (d.fading || d.settled) continue;
      d.age = (d.age || 0) + dt;
      if (!d.active) {
        if (d.age >= d.bornAt) d.active = true;
        else continue;
      }

      if (d.age >= MAX_SIM_TIME) {
        finalizeDieRest(d);
        continue;
      }

      // Gravity + linear/angular integration
      d.vz -= GRAVITY * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      d.q = qIntegrate(d.q, d.omega, dt);

      // Floor contact impulses (real normal bounce + friction rolling + corner tipping torque)
      var contactCount = applyFloorContacts(d, dt, world.onImpact);

      // Arena bumper walls (wood dice-tray deflection)
      var wallPad = d.physR + 18;
      var wallHitSpd = 0;
      if (d.x < wallPad) {
        d.x = wallPad;
        if (d.vx < 0) {
          wallHitSpd = Math.max(wallHitSpd, -d.vx);
          d.vx = -d.vx * 0.48;
          d.omega.y += Math.max(-2.6, Math.min(2.6, d.vx * 0.011));
        }
      } else if (d.x > WORLD_W - wallPad) {
        d.x = WORLD_W - wallPad;
        if (d.vx > 0) {
          wallHitSpd = Math.max(wallHitSpd, d.vx);
          d.vx = -d.vx * 0.48;
          d.omega.y += Math.max(-2.6, Math.min(2.6, d.vx * 0.011));
        }
      }
      if (d.y < wallPad) {
        d.y = wallPad;
        if (d.vy < 0) {
          wallHitSpd = Math.max(wallHitSpd, -d.vy);
          d.vy = -d.vy * 0.48;
          d.omega.x -= Math.max(-2.6, Math.min(2.6, d.vy * 0.011));
        }
      } else if (d.y > WORLD_H - wallPad) {
        d.y = WORLD_H - wallPad;
        if (d.vy > 0) {
          wallHitSpd = Math.max(wallHitSpd, d.vy);
          d.vy = -d.vy * 0.48;
          d.omega.x -= Math.max(-2.6, Math.min(2.6, d.vy * 0.011));
        }
      }
      if (world.onImpact && wallHitSpd > 55) {
        world.onImpact({
          type: 'wall',
          intensity: Math.min(1, wallHitSpd / 480),
          sides: d.sides,
          dieId: d.id,
        });
      }

      // Gentle air & rolling resistance (natural weighty deceleration)
      var grounded = contactCount > 0;
      var linDrag = grounded ? Math.pow(0.26, dt) : Math.pow(0.76, dt);
      var angDrag = grounded ? Math.pow(0.24, dt) : Math.pow(0.68, dt);
      d.vx *= linDrag;
      d.vy *= linDrag;
      d.omega = vScale(d.omega, angDrag);

      // Gentle gravity face-alignment restoring torque once energy is low so dice rock flat smoothly
      var speed = Math.hypot(d.vx, d.vy);
      var angSpd = vLen(d.omega);
      var bottom = getBottomFaceInfo(d);
      if (grounded && speed < 145 && angSpd < 4.5) {
        var botWorldN = qRotateVec(d.q, bottom.face.normal);
        var alignErr = vCross(botWorldN, v3(0, 0, -1));
        var restoreGain = bottom.alignment > 0.90 ? 48 : 28;
        d.omega.x += alignErr.x * restoreGain * dt;
        d.omega.y += alignErr.y * restoreGain * dt;
        // Soft rotational damping while rocking onto flat face
        var rockDamp = Math.pow(0.08, dt);
        d.omega.x *= rockDamp;
        d.omega.y *= rockDamp;
        d.omega.z *= Math.pow(0.14, dt);
      }

      // Safety nudge for rare dead-center cocked edge balance
      if (grounded && speed < 16 && angSpd < 0.65 && bottom.alignment < 0.94) {
        d.stuckTime += dt;
        if (d.stuckTime > 0.16) {
          d.omega.x += Math.cos(d.nudgeSeed) * 2.2 * dt * 10;
          d.omega.y += Math.sin(d.nudgeSeed) * 2.2 * dt * 10;
          d.stuckTime = 0;
        }
      } else {
        d.stuckTime = 0;
      }

      // Natural rest detection (vz threshold accounts for resting floor-contact reaction against single-step gravity)
      if (grounded && speed < 14 && angSpd < 0.36 && Math.abs(d.vz) < 45 && bottom.alignment > 0.985) {
        d.stableTime += dt;
        if (d.stableTime >= 0.16 || (angSpd < 0.08 && bottom.alignment > 0.995)) {
          finalizeDieRest(d);
          if (world.onImpact) {
            world.onImpact({
              type: 'settle',
              intensity: 0.25,
              sides: d.sides,
              dieId: d.id,
            });
          }
        }
      } else {
        d.stableTime = 0;
      }
    }

    resolvePairCollisions(dice, world.onImpact);

    // Check if all dice have naturally settled
    var done = dice.length > 0;
    for (var k = 0; k < dice.length; k++) {
      if (!dice[k].settled) { done = false; break; }
    }
    if (done) {
      // Tag Nat-100 percentile pairs cleanly once both dice stop
      var pairMap = {};
      for (var p = 0; p < dice.length; p++) {
        var pd = dice[p];
        if (!pd.pairId) continue;
        if (!pairMap[pd.pairId]) pairMap[pd.pairId] = {};
        if (pd.isTens) pairMap[pd.pairId].tens = pd;
        if (pd.isUnits) pairMap[pd.pairId].units = pd;
      }
      Object.keys(pairMap).forEach(function (pid) {
        var pair = pairMap[pid];
        if (pair.tens && pair.units && pair.tens.targetLabel === '00' && pair.units.targetLabel === '0') {
          pair.tens.isCrit100 = true;
          pair.units.isCrit100 = true;
        }
      });
      world.allSettled = true;
    }
  }

  function extractPayloadFromWorld(world) {
    var groupsMap = {};
    var groupOrder = [];
    var pairMap = {};
    var sum = 0;

    for (var i = 0; i < world.dice.length; i++) {
      var d = world.dice[i];
      if (!d.settled) finalizeDieRest(d);
      if (d.origSides === 100 && d.pairId) {
        if (!pairMap[d.pairId]) pairMap[d.pairId] = {};
        if (d.isTens) pairMap[d.pairId].tens = d.targetLabel;
        if (d.isUnits) pairMap[d.pairId].units = d.targetLabel;
      } else {
        var val = Math.max(1, Math.min(d.origSides, Number(d.targetLabel) || 1));
        if (!groupsMap[d.origSides]) {
          groupsMap[d.origSides] = { sides: d.origSides, count: 0, rolls: [], subtotal: 0 };
          groupOrder.push(d.origSides);
        }
        groupsMap[d.origSides].count++;
        groupsMap[d.origSides].rolls.push(val);
        groupsMap[d.origSides].subtotal += val;
        sum += val;
      }
    }

    var pairKeys = Object.keys(pairMap);
    if (pairKeys.length > 0) {
      groupsMap[100] = { sides: 100, count: 0, rolls: [], subtotal: 0 };
      groupOrder.push(100);
      for (var k = 0; k < pairKeys.length; k++) {
        var pair = pairMap[pairKeys[k]];
        var tensStr = pair.tens || '00';
        var unitsStr = pair.units || '0';
        var pVal = (tensStr === '00' && unitsStr === '0')
          ? 100
          : (parseInt(tensStr, 10) + parseInt(unitsStr, 10));
        if (pVal < 1) pVal = 100;
        groupsMap[100].count++;
        groupsMap[100].rolls.push(pVal);
        groupsMap[100].subtotal += pVal;
        sum += pVal;
      }
    }

    groupOrder.sort(function (a, b) { return a - b; });
    var groups = groupOrder.map(function (s) { return groupsMap[s]; });
    return {
      groups: groups,
      modifier: world.modifier,
      total: sum + world.modifier,
      label: world.label,
    };
  }

  // Headless authoritative simulation — returns exact landed numbers and settleMs
  function simulateRoll3D(spec) {
    var world = createWorld(spec, spec && spec.senderColor);
    var maxSteps = Math.ceil(MAX_SIM_TIME / FIXED_DT) + 10;
    for (var s = 0; s < maxSteps && !world.allSettled; s++) {
      stepWorld(world, FIXED_DT);
    }
    return {
      payload: extractPayloadFromWorld(world),
      settleMs: Math.round(world.elapsed * 1000),
      seed: world.seed,
    };
  }

  // ── 2D Convex Hull & Polygon helpers ──────────────────────────────────────
  function convexHull2D(pts) {
    if (pts.length <= 3) return pts;
    var sorted = pts.slice().sort(function (a, b) {
      return a.x === b.x ? a.y - b.y : a.x - b.x;
    });
    function cross(o, a, b) {
      return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    }
    var lower = [];
    for (var i = 0; i < sorted.length; i++) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], sorted[i]) <= 0) {
        lower.pop();
      }
      lower.push(sorted[i]);
    }
    var upper = [];
    for (var j = sorted.length - 1; j >= 0; j--) {
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], sorted[j]) <= 0) {
        upper.pop();
      }
      upper.push(sorted[j]);
    }
    upper.pop();
    lower.pop();
    return lower.concat(upper);
  }

  function tracePoly(ctx, pts) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
  }

  // ── Visual Canvas Controller ──────────────────────────────────────────────
  function createDiceOverlay3D(options) {
    var canvas = options.canvas;
    var container = options.container;
    var onImpact = typeof options.onImpact === 'function' ? options.onImpact : null;
    var getObstacles = typeof options.getObstacles === 'function' ? options.getObstacles : null;
    var ctx = canvas.getContext('2d');
    var world = null;
    var rafId = null;
    var lastFrameTime = 0;
    var accumulator = 0;
    var viewW = 0;
    var viewH = 0;
    var dpr = 1;
    var resizeObserver = null;
    var rollSeq = 0;
    var FADE_DURATION_MS = 450;
    var FADE_AFTER_MS = 5000;

    function resize() {
      var rect = container.getBoundingClientRect();
      viewW = Math.max(1, rect.width);
      viewH = Math.max(1, rect.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      var bw = Math.round(viewW * dpr);
      var bh = Math.round(viewH * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
    }

    function getDefaultInsets() {
      return {
        left: 16,
        right: 16,
        top: viewW < 640 ? 52 : 22,
        bottom: viewW < 640 ? 68 : 78,
        blocked: false,
      };
    }

    function getInsets() {
      var insets = getDefaultInsets();
      if (!getObstacles) return insets;
      var obs;
      try { obs = getObstacles(); } catch (e) { obs = null; }
      if (!Array.isArray(obs) || !obs.length) return insets;
      var stageRect = container.getBoundingClientRect();
      for (var i = 0; i < obs.length; i++) {
        var ob = obs[i];
        if (!ob) continue;
        var ovL = Math.max(stageRect.left, ob.left);
        var ovR = Math.min(stageRect.right, ob.right);
        var ovT = Math.max(stageRect.top, ob.top);
        var ovB = Math.min(stageRect.bottom, ob.bottom);
        if (ovR <= ovL || ovB <= ovT) continue;
        var ovW = ovR - ovL;
        var ovH = ovB - ovT;
        var coversFullW = ob.left <= stageRect.left + 8 && ob.right >= stageRect.right - 8;
        var coversFullH = ob.top <= stageRect.top + 8 && ob.bottom >= stageRect.bottom - 8;
        if (coversFullW && coversFullH) {
          insets.blocked = true;
          return insets;
        }
        if (ob.left <= stageRect.left + 8 && ovR < stageRect.right - 8 && !coversFullW) {
          insets.left = Math.max(insets.left, (ovR - stageRect.left) + 8);
        } else if (ob.right >= stageRect.right - 8 && ovL > stageRect.left + 8 && !coversFullW) {
          insets.right = Math.max(insets.right, (stageRect.right - ovL) + 8);
        } else if (ob.top <= stageRect.top + 8 && ovB < stageRect.bottom - 8 && ovW >= ovH) {
          insets.top = Math.max(insets.top, (ovB - stageRect.top) + 8);
        } else if (ob.bottom >= stageRect.bottom - 8 && ovT > stageRect.top + 8 && ovW >= ovH) {
          insets.bottom = Math.max(insets.bottom, (stageRect.bottom - ovT) + 8);
        }
      }
      if (viewW - insets.left - insets.right < 80 || viewH - insets.top - insets.bottom < 80) {
        insets.blocked = true;
      }
      return insets;
    }

    function computeRenderRadius(batchCount, insets) {
      var clearW = insets ? Math.max(60, viewW - insets.left - insets.right) : viewW;
      var clearH = insets ? Math.max(60, viewH - insets.top - insets.bottom) : viewH;
      var minDim = Math.min(clearW, clearH);
      var base = minDim < 240 ? 18 : (minDim < 360 ? 22 : (minDim < 520 ? 28 : (minDim < 720 ? 35 : 41)));
      if (batchCount > 18) base *= 0.78;
      else if (batchCount > 10) base *= 0.86;
      else if (batchCount > 6) base *= 0.94;
      return Math.max(15, Math.round(base));
    }

    function mapWorldToScreen(wx, wy, renderR, insets) {
      var ins = insets || getInsets();
      var pad = Math.round(renderR * 0.72) + 4;
      var usableW = Math.max(40, viewW - ins.left - ins.right - pad * 2);
      var usableH = Math.max(40, viewH - ins.top - ins.bottom - pad * 2);
      return {
        x: ins.left + pad + (wx / WORLD_W) * usableW,
        y: ins.top + pad + (wy / WORLD_H) * usableH,
      };
    }

    function projectPoint(wx, wy, wz, cx, cy) {
      var scale = CAM_DIST / Math.max(120, CAM_DIST - wz);
      return {
        x: cx + wx * scale,
        y: cy + wy * scale,
        scale: scale,
        z: wz,
      };
    }

    function drawDieShadow(d, screenPos, renderR) {
      var mesh = d.mesh;
      var heightAboveFloor = Math.max(0, d.z - d.physR * 0.65);
      var r = renderR * (d.sides === 4 ? 1.24 : 1);
      var offX = 5 + heightAboveFloor * 0.24;
      var offY = 7 + heightAboveFloor * 0.30;
      var alpha = Math.max(0.11, 0.38 - heightAboveFloor * 0.0018);

      var proj = [];
      for (var i = 0; i < mesh.verts.length; i++) {
        var rv = qRotateVec(d.q, mesh.verts[i]);
        var sScale = r * (1.02 + heightAboveFloor * 0.0012);
        proj.push({
          x: screenPos.x + offX + rv.x * sScale,
          y: screenPos.y + offY + rv.y * sScale,
        });
      }
      var hull = convexHull2D(proj);
      if (hull.length < 3) return;

      ctx.save();
      var cx = screenPos.x + offX;
      var cy = screenPos.y + offY;
      ctx.translate(cx, cy);
      ctx.scale(1.13, 1.13);
      ctx.translate(-cx, -cy);
      tracePoly(ctx, hull);
      ctx.fillStyle = 'rgba(2,6,23,' + (alpha * 0.46).toFixed(3) + ')';
      ctx.fill();
      ctx.restore();

      ctx.save();
      tracePoly(ctx, hull);
      ctx.fillStyle = 'rgba(2,6,23,' + (alpha * 0.82).toFixed(3) + ')';
      ctx.fill();
      ctx.restore();
    }

    function drawDie3D(d, screenPos, renderR, insets, dieAlpha) {
      var alphaMul = dieAlpha === undefined ? 1 : dieAlpha;
      var mesh = d.mesh;
      var heightAboveFloor = Math.max(0, d.z - d.physR * 0.65);
      var r = renderR * (d.sides === 4 ? 1.24 : 1) * (1 + heightAboveFloor * 0.0015);
      var drawX = screenPos.x;
      var topLimit = (insets ? insets.top : 0) + renderR + 4;
      var drawY = Math.max(topLimit, screenPos.y - heightAboveFloor * 0.28);
      var isSettled = d.settled;
      var isNatMax = isSettled && ((d.sides === 20 && d.targetLabel === '20') || d.isCrit100);
      var isNatMin = isSettled && d.sides === 20 && d.targetLabel === '1';

      var screenVerts = [];
      for (var i = 0; i < mesh.verts.length; i++) {
        var rv = qRotateVec(d.q, mesh.verts[i]);
        screenVerts.push(projectPoint(rv.x * r, rv.y * r, rv.z * r, drawX, drawY));
      }

      var frontFaces = [];
      for (var f = 0; f < mesh.faces.length; f++) {
        var face = mesh.faces[f];
        var rn = qRotateVec(d.q, face.normal);
        if (rn.z <= 0.01) continue;
        var rc = qRotateVec(d.q, face.center);
        frontFaces.push({ idx: f, face: face, rn: rn, depth: rc.z });
      }
      frontFaces.sort(function (a, b) { return a.depth - b.depth; });

      var FONT_SCALE = 48;
      for (var k = 0; k < frontFaces.length; k++) {
        var item = frontFaces[k];
        var face = item.face;
        var rn = item.rn;
        var pts = face.idxs.map(function (vi) { return screenVerts[vi]; });
        var isTargetFace = isSettled && item.idx === d.targetFaceIdx;

        var ndl = Math.max(0, vDot(rn, KEY_LIGHT));
        var fill = Math.max(0, vDot(rn, FILL_LIGHT)) * 0.24;
        var spec = Math.pow(Math.max(0, vDot(rn, HALF_VEC)), 16) * 0.36;
        var ambient = 0.42;
        var faceFill = litFaceColor(d.rgb, ndl * 0.56 + fill, spec, ambient);

        tracePoly(ctx, pts);
        ctx.fillStyle = faceFill;
        ctx.fill();

        ctx.lineJoin = 'round';
        ctx.lineWidth = isTargetFace && (isNatMax || isNatMin) ? 2.6 : 1.15;
        if (isTargetFace && isNatMax) {
          ctx.strokeStyle = '#fde047';
        } else if (isTargetFace && isNatMin) {
          ctx.strokeStyle = '#f87171';
        } else {
          ctx.strokeStyle = ndl > 0.45 ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.16)';
        }
        ctx.stroke();

        // Subtle inner double-kite outline on the dozens d10 so it reads distinctly from units d10
        if (d.isTens && rn.z > 0.28) {
          var lCen = qRotateVec(d.q, face.center);
          var pCen = projectPoint(lCen.x * r, lCen.y * r, lCen.z * r, drawX, drawY);
          ctx.save();
          ctx.translate(pCen.x, pCen.y);
          ctx.scale(0.84, 0.84);
          ctx.translate(-pCen.x, -pCen.y);
          tracePoly(ctx, pts);
          ctx.strokeStyle = isTargetFace ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.18)';
          ctx.lineWidth = isTargetFace ? 1.2 : 0.9;
          ctx.stroke();
          ctx.restore();
        }

        if (d.sides === 4 && face.corners && rn.z > 0.08) {
          var baseAlphaD4 = Math.min(1, (rn.z - 0.06) * 3.8);
          var cornerFont = 0.38 * FONT_SCALE;
          var yStretch = 1 + Math.max(0, 1 - rn.z) * 0.72;
          for (var ci = 0; ci < face.corners.length; ci++) {
            var corner = face.corners[ci];
            var isPeakWinner = corner.vertIdx === d.targetApexIdx;
            var clp = qRotateVec(d.q, corner.pos);
            var cuEnd = qRotateVec(d.q, vAdd(corner.pos, vScale(corner.uAxis, 0.25)));
            var cvEnd = qRotateVec(d.q, vAdd(corner.pos, vScale(corner.vAxis, 0.25)));
            var cp0 = projectPoint(clp.x * r, clp.y * r, clp.z * r, drawX, drawY);
            var cpu = projectPoint(cuEnd.x * r, cuEnd.y * r, cuEnd.z * r, drawX, drawY);
            var cpv = projectPoint(cvEnd.x * r, cvEnd.y * r, cvEnd.z * r, drawX, drawY);
            var cux = (cpu.x - cp0.x) / (0.25 * FONT_SCALE);
            var cuy = (cpu.y - cp0.y) / (0.25 * FONT_SCALE);
            var cvx = ((cpv.x - cp0.x) / (0.25 * FONT_SCALE)) * yStretch;
            var cvy = ((cpv.y - cp0.y) / (0.25 * FONT_SCALE)) * yStretch;

            ctx.save();
            ctx.transform(cux, cuy, cvx, cvy, cp0.x, cp0.y);
            ctx.globalAlpha = (isSettled ? (isPeakWinner ? 1 : 0.34) : baseAlphaD4) * alphaMul;
            ctx.font = '800 ' + cornerFont.toFixed(1) + 'px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineJoin = 'round';
            ctx.lineWidth = cornerFont * (isSettled && isPeakWinner ? 0.20 : 0.14);
            ctx.strokeStyle = d.inkStroke;
            ctx.strokeText(corner.label, 0, 0);
            ctx.fillStyle = d.ink;
            ctx.fillText(corner.label, 0, 0);
            ctx.restore();
          }
        } else if (rn.z > 0.08) {
          var lbl = d.labels[item.idx];
          var lp = qRotateVec(d.q, face.labelPos);
          var uEnd = qRotateVec(d.q, vAdd(face.labelPos, vScale(face.uAxis, 0.25)));
          var vEnd = qRotateVec(d.q, vAdd(face.labelPos, vScale(face.vAxis, 0.25)));
          var p0 = projectPoint(lp.x * r, lp.y * r, lp.z * r, drawX, drawY);
          var pu = projectPoint(uEnd.x * r, uEnd.y * r, uEnd.z * r, drawX, drawY);
          var pv = projectPoint(vEnd.x * r, vEnd.y * r, vEnd.z * r, drawX, drawY);
          var ux = (pu.x - p0.x) / (0.25 * FONT_SCALE);
          var uy = (pu.y - p0.y) / (0.25 * FONT_SCALE);
          var vx = (pv.x - p0.x) / (0.25 * FONT_SCALE);
          var vy = (pv.y - p0.y) / (0.25 * FONT_SCALE);

          var fontFactor;
          if (d.sides === 6) {
            fontFactor = 0.96;
          } else if (d.sides === 10) {
            fontFactor = d.isTens ? 1.06 : (lbl.length >= 2 ? 1.12 : 1.32);
          } else if (d.sides === 20) {
            fontFactor = lbl.length >= 2 ? 1.28 : 1.50;
          } else {
            fontFactor = lbl.length >= 2 ? 1.08 : 1.26;
          }
          var baseFont = face.inRadius * fontFactor * FONT_SCALE;
          var drawLbl = ((lbl === '6' && d.sides !== 6 && d.sides !== 8) || lbl === '9') ? (lbl + '.') : lbl;

          ctx.save();
          ctx.transform(ux, uy, vx, vy, p0.x, p0.y);
          ctx.globalAlpha = (isTargetFace ? 1 : Math.min(1, (rn.z - 0.06) * 3.8)) * alphaMul;
          ctx.font = '800 ' + baseFont.toFixed(1) + 'px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineJoin = 'round';
          ctx.lineWidth = Math.max(1.8, baseFont * 0.18);
          ctx.strokeStyle = d.inkStroke;
          ctx.strokeText(drawLbl, 0, 0);
          ctx.fillStyle = d.ink;
          ctx.fillText(drawLbl, 0, 0);
          ctx.restore();
        }
      }

      var hull = convexHull2D(screenVerts);
      if (hull.length >= 3) {
        ctx.save();
        tracePoly(ctx, hull);
        ctx.lineJoin = 'round';
        ctx.lineWidth = isNatMax ? 2.4 : (isNatMin ? 2.2 : 1.3);
        ctx.strokeStyle = isNatMax ? '#fde047' : (isNatMin ? '#f87171' : shadeHex(d.rgb, -0.45));
        ctx.stroke();
        ctx.restore();
      }
    }

    function resolveDieInsets(d) {
      if (!d || !d.spawnInsets) return getDefaultInsets();
      var base = d.spawnInsets;
      var sw = d.spawnViewW || viewW;
      var sh = d.spawnViewH || viewH;
      if (Math.abs(sw - viewW) < 0.5 && Math.abs(sh - viewH) < 0.5) {
        return base;
      }
      var sx = sw > 0 ? viewW / sw : 1;
      var sy = sh > 0 ? viewH / sh : 1;
      return {
        left: base.left * sx,
        right: base.right * sx,
        top: base.top * sy,
        bottom: base.bottom * sy,
        blocked: false,
      };
    }

    function renderFrame() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewW, viewH);
      if (!world || !world.dice.length) return;

      var visible = [];
      for (var i = 0; i < world.dice.length; i++) {
        var d = world.dice[i];
        if (!d.active) continue;
        var a = d.alpha === undefined ? 1 : d.alpha;
        if (a <= 0.005) continue;
        var dieInsets = resolveDieInsets(d);
        var mapR = computeRenderRadius(1, dieInsets);
        var r = computeRenderRadius(d.batchCount || 1, dieInsets);
        visible.push({
          die: d,
          pos: mapWorldToScreen(d.x, d.y, mapR, dieInsets),
          r: r,
          alpha: a,
          insets: dieInsets,
        });
      }
      if (!visible.length) return;

      for (var s = 0; s < visible.length; s++) {
        ctx.save();
        ctx.globalAlpha = visible[s].alpha;
        drawDieShadow(visible[s].die, visible[s].pos, visible[s].r);
        ctx.restore();
      }

      visible.sort(function (a, b) {
        if (Math.abs(a.die.z - b.die.z) > 2) return a.die.z - b.die.z;
        return a.pos.y - b.pos.y;
      });

      for (var j = 0; j < visible.length; j++) {
        ctx.save();
        ctx.globalAlpha = visible[j].alpha;
        drawDie3D(visible[j].die, visible[j].pos, visible[j].r, visible[j].insets, visible[j].alpha);
        ctx.restore();
      }
    }

    function markDieFading(d, now) {
      if (!d || d.fading) return;
      d.fading = true;
      d.fadeStart = now;
      d.settled = true;
      d.vx = 0; d.vy = 0; d.vz = 0;
      d.omega = v3(0, 0, 0);
    }

    function tick(now) {
      var frameDt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;
      var perfNow = performance.now();
      if (world && !world.allSettled) {
        accumulator += frameDt;
        var steps = 0;
        while (accumulator >= FIXED_DT && steps < 12 && !world.allSettled) {
          stepWorld(world, FIXED_DT);
          accumulator -= FIXED_DT;
          steps++;
        }
      }
      var hasRolling = false;
      var hasFading = false;
      if (world) {
        var remaining = [];
        for (var i = 0; i < world.dice.length; i++) {
          var d = world.dice[i];
          if (d.settled && !d.settledAt) {
            d.settledAt = perfNow;
          }
          if (d.fading) {
            var fadeElapsed = Math.max(0, perfNow - d.fadeStart);
            if (fadeElapsed >= FADE_DURATION_MS) {
              continue; // remove once fully faded out
            }
            d.alpha = Math.max(0, 1 - fadeElapsed / FADE_DURATION_MS);
            hasFading = true;
          } else {
            d.alpha = 1;
            if (!d.settled) hasRolling = true;
          }
          remaining.push(d);
        }
        world.dice = remaining;
        if (!remaining.length) {
          world = null;
        }
      }
      renderFrame();
      if (world && (hasRolling || hasFading)) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
        if (!world) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, viewW, viewH);
        }
      }
    }

    function startLoop() {
      lastFrameTime = performance.now();
      accumulator = 0;
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    function fadeOutIfReady(minWaitMs) {
      var waitMs = (typeof minWaitMs === 'number' && isFinite(minWaitMs) && minWaitMs >= 0) ? minWaitMs : FADE_AFTER_MS;
      if (!world || !world.dice.length) return false;
      var now = performance.now();
      var anyStarted = false;
      for (var i = 0; i < world.dice.length; i++) {
        var d = world.dice[i];
        if (!d.fading && d.settled && d.settledAt && (now - d.settledAt >= waitMs)) {
          markDieFading(d, now);
          anyStarted = true;
        }
      }
      if (anyStarted) {
        lastFrameTime = now;
        if (!rafId) rafId = requestAnimationFrame(tick);
      }
      return anyStarted;
    }

    function spawnSeededRoll(spec, fallbackColor, ownerId) {
      if (!spec || !spec.counts) return;
      resize();
      var colorHex = spec.senderColor || fallbackColor || '#3b82f6';
      var normOwner = String(ownerId || spec.ownerId || spec.senderPlayerId || spec.senderName || colorHex);
      var newRollId = ++rollSeq;
      var now = performance.now();
      var specCopy = Object.assign({}, spec, {
        senderColor: colorHex,
        ownerId: normOwner,
        rollId: newRollId,
      });
      var fresh = createWorld(specCopy, colorHex);
      if (!fresh.dice.length) return;

      var curInsets = getInsets();
      var frozenInsets = curInsets.blocked
        ? getDefaultInsets()
        : {
            left: curInsets.left,
            right: curInsets.right,
            top: curInsets.top,
            bottom: curInsets.bottom,
            blocked: false,
          };
      for (var fi = 0; fi < fresh.dice.length; fi++) {
        fresh.dice[fi].spawnInsets = frozenInsets;
        fresh.dice[fi].spawnViewW = viewW;
        fresh.dice[fi].spawnViewH = viewH;
      }

      if (!world) {
        world = fresh;
        world.onImpact = onImpact;
      } else {
        // Fade out only this roller's own previous dice; leave other players' dice as obstacles
        for (var i = 0; i < world.dice.length; i++) {
          var existing = world.dice[i];
          if (!existing.fading && existing.ownerId === normOwner) {
            markDieFading(existing, now);
          }
        }
        // Keep a soft ceiling so excessive spam doesn't stall rendering
        var activeCount = 0;
        for (var c = 0; c < world.dice.length; c++) {
          if (!world.dice[c].fading) activeCount++;
        }
        var overflow = activeCount + fresh.dice.length - 60;
        if (overflow > 0) {
          for (var o = 0; o < world.dice.length && overflow > 0; o++) {
            if (!world.dice[o].fading && world.dice[o].settled) {
              markDieFading(world.dice[o], now);
              overflow--;
            }
          }
        }
        world.dice = world.dice.concat(fresh.dice);
        world.allSettled = false;
        world.onImpact = onImpact;
      }
      startLoop();
    }

    // Legacy compatibility helper (builds a seeded spec from a groups payload)
    function spawnRoll(payload, fallbackColor, ownerId) {
      if (!payload || !Array.isArray(payload.groups) || !payload.groups.length) return;
      var counts = {};
      for (var i = 0; i < payload.groups.length; i++) {
        var g = payload.groups[i];
        if (!g) continue;
        counts[g.sides] = (counts[g.sides] || 0) + (Number(g.count) || (g.rolls ? g.rolls.length : 0));
      }
      spawnSeededRoll({
        seed: (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0,
        counts: counts,
        modifier: payload.modifier || 0,
        label: payload.label || '',
        senderColor: payload.senderColor || fallbackColor || '#3b82f6',
      }, fallbackColor, ownerId);
    }

    resize();
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(function () {
        resize();
        if (world) renderFrame();
      });
      resizeObserver.observe(container);
    } else {
      window.addEventListener('resize', resize);
    }

    return {
      spawnSeededRoll: spawnSeededRoll,
      spawnRoll: spawnRoll,
      fadeOutIfReady: fadeOutIfReady,
      refreshLayout: function () {
        resize();
        if (world) renderFrame();
      },
      clear: function () {
        if (!world || !world.dice.length) return;
        var now = performance.now();
        var any = false;
        for (var i = 0; i < world.dice.length; i++) {
          if (!world.dice[i].fading) {
            markDieFading(world.dice[i], now);
            any = true;
          }
        }
        if (any) {
          lastFrameTime = now;
          if (!rafId) rafId = requestAnimationFrame(tick);
        }
      },
      destroy: function () {
        world = null;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (resizeObserver) {
          resizeObserver.disconnect();
          resizeObserver = null;
        } else {
          window.removeEventListener('resize', resize);
        }
      },
      _getActiveCount: function () {
        if (!world) return 0;
        var count = 0;
        for (var i = 0; i < world.dice.length; i++) {
          if (!world.dice[i].fading) count++;
        }
        return count;
      },
      _getWorld: function () {
        return world;
      },
    };
  }

  global.VTT_DICE_3D = {
    createDiceOverlay3D: createDiceOverlay3D,
    simulateRoll3D: simulateRoll3D,
  };
})(typeof window !== 'undefined' ? window : globalThis);
