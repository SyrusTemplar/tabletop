/* Zero-dependency Web Audio API sound effects & physically modeled wood-tray resin dice foley */
(function (global) {
  var audioCtx = null;
  var masterGain = null;
  var softLimiter = null;
  var noiseBuffer = null;
  var rollTakePool = null;
  var rollTakeSampleRate = 0;
  var chessPlacePool = null;
  var chessPlaceSampleRate = 0;
  var lastDieImpact = {};
  var lastGlobalByType = {};
  var unlockBound = false;

  function makeSoftClipCurve() {
    var samples = 1024;
    var curve = new Float32Array(samples);
    var drive = 1.25;
    var norm = Math.tanh(drive);
    for (var i = 0; i < samples; i++) {
      var x = (i * 2) / (samples - 1) - 1;
      curve[i] = Math.tanh(x * drive) / norm;
    }
    return curve;
  }

  function ensureGraph(ctx) {
    if (!masterGain) {
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(1.0, ctx.currentTime);

      // Zero-latency soft limiter keeps multi-die overlaps loud & crisp without swallowing short attacks
      softLimiter = ctx.createWaveShaper();
      softLimiter.curve = makeSoftClipCurve();
      softLimiter.oversample = '2x';

      var outGain = ctx.createGain();
      outGain.gain.setValueAtTime(0.95, ctx.currentTime);

      masterGain.connect(softLimiter);
      softLimiter.connect(outGain);
      outGain.connect(ctx.destination);
    }
    if (!noiseBuffer || noiseBuffer.sampleRate !== ctx.sampleRate) {
      var len = Math.floor(ctx.sampleRate * 0.8);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      noiseBuffer = buf;
    }
  }

  function getAudioContext() {
    if (typeof window === 'undefined') return null;
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        try {
          audioCtx = new Ctx();
        } catch (e) {
          return null;
        }
      }
    }
    if (!audioCtx) return null;
    ensureGraph(audioCtx);
    return audioCtx;
  }

  function unlock() {
    var ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    try {
      // Plays a silent 1-sample buffer to satisfy strict Safari/iOS/Chromium autoplay gates
      var silent = ctx.createBuffer(1, 1, ctx.sampleRate);
      var src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch (e) {}
    return ctx.state === 'running';
  }

  function bindAutoUnlock() {
    if (unlockBound || typeof document === 'undefined') return;
    unlockBound = true;
    var events = ['pointerdown', 'touchstart', 'keydown'];
    var onGesture = function () {
      var ctx = getAudioContext();
      if (!ctx) return;
      unlock();
      if (ctx.state === 'running') {
        for (var i = 0; i < events.length; i++) {
          document.removeEventListener(events[i], onGesture, true);
        }
      }
    };
    for (var i = 0; i < events.length; i++) {
      document.addEventListener(events[i], onGesture, { capture: true, passive: true });
    }
  }

  function withRunningContext(cb, maxWaitMs) {
    var ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'running') {
      cb(ctx);
      return;
    }
    var requestedAt = Date.now();
    var limit = typeof maxWaitMs === 'number' ? maxWaitMs : 450;
    ctx.resume().then(function () {
      if (ctx.state === 'running' && Date.now() - requestedAt <= limit) {
        cb(ctx);
      }
    }).catch(function () {});
  }

  function weightPitch(sides) {
    if (sides === 4) return 1.16;
    if (sides === 6) return 1.06;
    if (sides === 8) return 1.02;
    if (sides === 10) return 0.97;
    if (sides === 12) return 0.92;
    if (sides === 20) return 0.86;
    return 1.0;
  }

  function jitter(base, pct) {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  function playFilteredNoise(ctx, startTime, duration, type, freq, Q, peakGain, endFreq) {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    var maxOff = Math.max(0.01, noiseBuffer.duration - duration - 0.02);
    var offset = Math.random() * maxOff;

    var filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(Math.max(60, freq), startTime);
    if (endFreq && endFreq > 60) {
      filter.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
    }
    if (Q) filter.Q.setValueAtTime(Q, startTime);

    var gain = ctx.createGain();
    var atk = Math.min(0.0018, duration * 0.14);
    var safePeak = Math.max(0.0005, peakGain);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(safePeak, startTime + atk);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(startTime, offset, duration + 0.015);
  }

  function playWoodBody(ctx, startTime, duration, startFreq, endFreq, peakGain) {
    var osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(Math.max(55, startFreq), startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);

    var gain = ctx.createGain();
    var safePeak = Math.max(0.0005, peakGain);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(safePeak, startTime + 0.0015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.015);
  }

  var ROLL_TAKE_DURATION = 0.293;
  var ROLL_MIN_RATE = 0.85;
  var ROLL_MAX_RATE = 1.17;

  function synthImpactAt(ctx, t, type, intensity, sides, gainMul) {
    // Use mild curve so soft bounces remain clearly audible while hard drops still have dynamic punch
    var raw = Math.max(0.06, Math.min(1, Number(intensity) || 0.45));
    var amp = Math.pow(raw, 0.72) * (typeof gainMul === 'number' ? gainMul : 1);
    var wp = weightPitch(sides);

    if (type === 'floor') {
      // Layer 1: warm hollow wooden dice-tray thump (body resonance)
      playWoodBody(ctx, t, jitter(0.044, 0.12), jitter(195 * wp, 0.12), jitter(82 * wp, 0.1), 0.34 * amp);
      playWoodBody(ctx, t, jitter(0.024, 0.12), jitter(420 * wp, 0.12), jitter(210 * wp, 0.1), 0.14 * amp);
      // Layer 2: mid-wood cavity knock (compensated gain for bandpass attenuation)
      playFilteredNoise(ctx, t, jitter(0.036, 0.14), 'bandpass', jitter(620 * wp, 0.16), 1.9, 1.35 * amp, jitter(290 * wp, 0.12));
      // Layer 3: crisp resin edge snap striking wood
      playFilteredNoise(ctx, t, jitter(0.015, 0.16), 'bandpass', jitter(2550 * wp, 0.18), 2.1, 1.15 * amp, jitter(1150 * wp, 0.12));
    } else if (type === 'wall') {
      // Hollower wooden tray rim knock
      playWoodBody(ctx, t, jitter(0.036, 0.12), jitter(245 * wp, 0.14), jitter(125 * wp, 0.1), 0.28 * amp);
      playFilteredNoise(ctx, t, jitter(0.034, 0.14), 'bandpass', jitter(440 * wp, 0.15), 2.4, 1.28 * amp, jitter(220 * wp, 0.1));
      playFilteredNoise(ctx, t, jitter(0.013, 0.14), 'bandpass', jitter(1820 * wp, 0.14), 2.4, 0.86 * amp);
    } else if (type === 'clack') {
      // Crisp hard resin-on-resin dual-band click
      playFilteredNoise(ctx, t, jitter(0.014, 0.16), 'bandpass', jitter(3200 * wp, 0.16), 2.8, 1.45 * amp, jitter(1950 * wp, 0.12));
      playFilteredNoise(ctx, t, jitter(0.018, 0.14), 'bandpass', jitter(1550 * wp, 0.15), 2.6, 1.05 * amp, jitter(940 * wp, 0.1));
      playWoodBody(ctx, t, 0.011, jitter(880 * wp, 0.12), jitter(420 * wp, 0.1), 0.18 * amp);
    } else if (type === 'settle') {
      // Soft final micro-tap as a die rocks flat onto the wooden tray
      playWoodBody(ctx, t, jitter(0.022, 0.12), jitter(210 * wp, 0.12), jitter(110 * wp, 0.1), 0.12 * amp);
      playFilteredNoise(ctx, t, jitter(0.020, 0.14), 'bandpass', jitter(660 * wp, 0.12), 2.0, 0.62 * amp);
      playFilteredNoise(ctx, t, 0.010, 'bandpass', jitter(2150 * wp, 0.14), 2.2, 0.48 * amp);
    }
  }

  // Synthesize a crisp 1/3-length single-die wood-tray rolling take into a cached AudioBuffer
  // Used by Anim:off to overlap N genuine rolling die layers simultaneously
  function buildSingleDieRollBuffer(sampleRate, seedOffset) {
    var dur = ROLL_TAKE_DURATION;
    var len = Math.floor(sampleRate * dur);
    var buf = audioCtx.createBuffer(1, len, sampleRate);
    var out = buf.getChannelData(0);

    // Deterministic per-take PRNG so each cached take has a distinct bounce cadence
    var s = (133791 + seedOffset * 7919) >>> 0;
    function rand() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    }

    function addImpact(timeSec, kind, amp, pitchMul) {
      var start = Math.floor(timeSec * sampleRate);
      if (start < 0 || start >= len) return;

      // Damped wooden cavity modal thump (tightened proportionally for 1/3 roll duration)
      var bodyFreq = (kind === 'wall' ? 235 : 185) * pitchMul;
      var bodyDur = kind === 'settle' ? 0.014 : 0.024;
      var bodyLen = Math.min(len - start, Math.floor(bodyDur * sampleRate));
      var bodyGain = (kind === 'settle' ? 0.14 : (kind === 'clack' ? 0.10 : 0.30)) * amp;
      var phase1 = 0;
      var phase2 = 0;
      for (var i = 0; i < bodyLen; i++) {
        var u = i / sampleRate;
        var f1 = bodyFreq * Math.exp(-u * 28);
        var f2 = (bodyFreq * 2.18) * Math.exp(-u * 38);
        phase1 += (2 * Math.PI * f1) / sampleRate;
        phase2 += (2 * Math.PI * f2) / sampleRate;
        var env = Math.min(1, u / 0.0008) * Math.exp(-u / (bodyDur * 0.28));
        out[start + i] += (Math.sin(phase1) + 0.36 * Math.sin(phase2)) * env * bodyGain;
      }

      // One-pole resonant bandpass-shaped wood knock + crisp resin edge transient
      var noiseDur = kind === 'clack' ? 0.011 : (kind === 'settle' ? 0.012 : 0.020);
      var noiseLen = Math.min(len - start, Math.floor(noiseDur * sampleRate));
      var lpWood = 0, hpWood = 0, lpSnap = 0;
      var aWood = Math.min(0.65, (2 * Math.PI * (kind === 'wall' ? 480 : 720) * pitchMul) / sampleRate);
      var aWoodHp = Math.min(0.35, (2 * Math.PI * 190 * pitchMul) / sampleRate);
      var aSnap = Math.min(0.85, (2 * Math.PI * (kind === 'clack' ? 2850 : 2250) * pitchMul) / sampleRate);
      var knockGain = (kind === 'settle' ? 0.38 : 0.92) * amp;
      var snapGain = (kind === 'clack' ? 1.15 : (kind === 'settle' ? 0.28 : 0.72)) * amp;
      var prevW = 0;
      for (var j = 0; j < noiseLen; j++) {
        var t = j / sampleRate;
        var w = rand() * 2 - 1;
        // Wood knock bandpass
        lpWood += aWood * (w - lpWood);
        hpWood += aWoodHp * (lpWood - hpWood);
        var midWood = lpWood - hpWood;
        // High resin edge snap
        lpSnap += aSnap * (w - lpSnap);
        var snap = w - prevW;
        prevW = lpSnap;
        var envW = Math.min(1, t / 0.0006) * Math.exp(-t / (noiseDur * 0.26));
        var envS = Math.min(1, t / 0.0004) * Math.exp(-t / (noiseDur * 0.14));
        out[start + j] += midWood * envW * knockGain + snap * envS * snapGain * 0.55;
      }
    }

    // Build 2 to 4 distinct wood-tray bounces with varied spacing that shortens exponentially toward the last bounce
    var pitchMul = 0.88 + rand() * 0.26;
    var bounces = 2 + (seedOffset % 3); // Balanced pool: 2, 3, and 4-bounce takes
    var gapsCount = bounces - 1;
    var decay = 0.46 + rand() * 0.16; // Exponential gap shrink ratio per bounce (0.46–0.62)
    var weights = [];
    var weightSum = 0;
    for (var gi = 0; gi < gapsCount; gi++) {
      var w = Math.pow(decay, gi);
      weights.push(w);
      weightSum += w;
    }
    var maxSpan = dur - 0.036;
    var fillFrac = bounces === 2 ? (0.42 + rand() * 0.52) : (0.72 + rand() * 0.26);
    var totalSpan = maxSpan * fillFrac;

    var cursor = 0.002;
    var intensity = 0.94;
    for (var b = 0; b < bounces; b++) {
      var kind = b === 0 ? 'floor' : (rand() < 0.25 ? 'wall' : 'floor');
      addImpact(cursor, kind, intensity, pitchMul * (0.93 + rand() * 0.14));
      if (b < gapsCount) {
        var gap = Math.max(0.024, (weights[b] / weightSum) * totalSpan);
        cursor += gap;
        intensity *= 0.60 + rand() * 0.14;
      }
    }

    // Normalize peak of each individual take to ~0.78 for clean predictable mixing
    var peak = 0;
    for (var k = 0; k < len; k++) {
      var av = Math.abs(out[k]);
      if (av > peak) peak = av;
    }
    if (peak > 0.001) {
      var scale = 0.78 / peak;
      for (var m = 0; m < len; m++) out[m] *= scale;
    }
    return buf;
  }

  function ensureRollTakePool(ctx) {
    if (rollTakePool && rollTakeSampleRate === ctx.sampleRate) return rollTakePool;
    rollTakePool = [];
    rollTakeSampleRate = ctx.sampleRate;
    for (var i = 0; i < 9; i++) {
      rollTakePool.push(buildSingleDieRollBuffer(ctx.sampleRate, i));
    }
    return rollTakePool;
  }

  function countPhysicalDice(countOrPayload) {
    if (typeof countOrPayload === 'number' && isFinite(countOrPayload)) {
      return Math.max(1, Math.round(countOrPayload));
    }
    if (countOrPayload && Array.isArray(countOrPayload.groups)) {
      var total = 0;
      for (var i = 0; i < countOrPayload.groups.length; i++) {
        var g = countOrPayload.groups[i];
        if (!g) continue;
        var c = Number(g.count) || (Array.isArray(g.rolls) ? g.rolls.length : 0);
        // Percentile d100 uses two physical d10 dice
        total += Number(g.sides) === 100 ? c * 2 : c;
      }
      if (total > 0) return total;
    }
    return 1;
  }

  function playDiceImpact(evt) {
    if (!evt || !evt.type) return;
    withRunningContext(function (ctx) {
      var now = ctx.currentTime + 0.003;
      var type = evt.type;
      var dieKey = type + ':' + (evt.dieId || 0);

      // Per-die cooldown prevents buzzing while a die rocks across flat contacts
      var dieGap = type === 'settle' ? 0.14 : (type === 'wall' ? 0.065 : (type === 'clack' ? 0.048 : 0.055));
      if (lastDieImpact[dieKey] !== undefined && now - lastDieImpact[dieKey] < dieGap) return;

      // Global density limiter keeps huge multi-die rolls warm and crisp
      var globalGap = type === 'clack' ? 0.014 : 0.016;
      if (lastGlobalByType[type] !== undefined && now - lastGlobalByType[type] < globalGap) return;

      lastDieImpact[dieKey] = now;
      lastGlobalByType[type] = now;

      if (Object.keys(lastDieImpact).length > 180) lastDieImpact = {};

      synthImpactAt(ctx, now, type, evt.intensity, evt.sides);
    }, 260);
  }

  var lastChessTakeIdx = -1;

  function buildChessPlaceBuffer(sampleRate, seedOffset) {
    var dur = 0.16;
    var len = Math.floor(sampleRate * dur);
    var buf = audioCtx.createBuffer(1, len, sampleRate);
    var out = buf.getChannelData(0);

    var s = (48271 + seedOffset * 12347) >>> 0;
    function rand() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    }

    var basePitch = 0.94 + rand() * 0.12;

    function addChessTap(timeSec, amp, isSettle) {
      var start = Math.floor(timeSec * sampleRate);
      if (start < 0 || start >= len) return;

      // Deep weighted hardwood chessboard bass thump + solid turned-wood piece "tok" eigenmodes
      var fSub = (isSettle ? 64 : 70) * basePitch * (0.97 + rand() * 0.06);
      var fBoard1 = (isSettle ? 98 : 108) * basePitch * (0.97 + rand() * 0.06);
      var fBoard2 = fBoard1 * 1.76;
      var fWood1 = (isSettle ? 355 : 390) * basePitch * (0.96 + rand() * 0.08);
      var fWood2 = fWood1 * 1.67;
      var fWood3 = fWood1 * 2.65;

      var modalLen = Math.min(len - start, Math.floor(0.105 * sampleRate));
      var pSub = 0, pB1 = 0, pB2 = 0, pW1 = 0, pW2 = 0, pW3 = 0;
      for (var i = 0; i < modalLen; i++) {
        var u = i / sampleRate;
        var comp = 1 + 0.09 * Math.exp(-u * 240);
        pSub += (2 * Math.PI * fSub * comp) / sampleRate;
        pB1 += (2 * Math.PI * fBoard1 * comp) / sampleRate;
        pB2 += (2 * Math.PI * fBoard2 * comp) / sampleRate;
        pW1 += (2 * Math.PI * fWood1 * comp) / sampleRate;
        pW2 += (2 * Math.PI * fWood2) / sampleRate;
        pW3 += (2 * Math.PI * fWood3) / sampleRate;

        var atk = Math.min(1, u / 0.0005);
        var eSub = Math.exp(-u / (isSettle ? 0.019 : 0.028));
        var eBoard = Math.exp(-u / (isSettle ? 0.016 : 0.023));
        var eW1 = Math.exp(-u / (isSettle ? 0.0085 : 0.0125));
        var eW2 = Math.exp(-u / (isSettle ? 0.0045 : 0.0068));
        var eW3 = Math.exp(-u / 0.0032);

        var sig =
          0.38 * Math.sin(pSub) * eSub +
          (0.58 * Math.sin(pB1) + 0.18 * Math.sin(pB2)) * eBoard +
          0.34 * Math.sin(pW1) * eW1 +
          0.18 * Math.sin(pW2) * eW2 +
          (isSettle ? 0.04 : 0.09) * Math.sin(pW3) * eW3;

        out[start + i] += sig * atk * amp;
      }

      // Warm low-mid wooden board knock + restrained wood-on-wood contact transient
      var noiseLen = Math.min(len - start, Math.floor(0.036 * sampleRate));
      var lpKnock = 0, hpKnock = 0, lpClick = 0, prevClick = 0;
      var aKnockLp = Math.min(0.62, (2 * Math.PI * 480 * basePitch) / sampleRate);
      var aKnockHp = Math.min(0.32, (2 * Math.PI * 120 * basePitch) / sampleRate);
      var aClickLp = Math.min(0.84, (2 * Math.PI * 1750 * basePitch) / sampleRate);
      var knockGain = (isSettle ? 0.58 : 0.98) * amp;
      var clickGain = (isSettle ? 0.16 : 0.38) * amp;

      for (var j = 0; j < noiseLen; j++) {
        var t = j / sampleRate;
        var w = rand() * 2 - 1;
        lpKnock += aKnockLp * (w - lpKnock);
        hpKnock += aKnockHp * (lpKnock - hpKnock);
        var woodKnock = lpKnock - hpKnock;

        lpClick += aClickLp * (w - lpClick);
        var woodClick = lpClick - prevClick;
        prevClick = lpClick;

        var envK = Math.min(1, t / 0.00045) * Math.exp(-t / 0.0095);
        var envC = Math.min(1, t / 0.0003) * Math.exp(-t / 0.0022);
        out[start + j] += woodKnock * envK * knockGain + woodClick * envC * clickGain;
      }
    }

    // Immediate primary contact as the piece lands on the board
    addChessTap(0.001, 1.0, false);

    // Subtle secondary base settle tap on most takes as the weighted circular base seats flush
    if (seedOffset % 3 !== 0) {
      var settleDelay = 0.016 + rand() * 0.006;
      addChessTap(settleDelay, 0.22 + rand() * 0.06, true);
    }

    // Smooth 5ms tail taper to prevent any cutoff click
    var fadeLen = Math.min(len, Math.floor(0.005 * sampleRate));
    for (var f = 0; f < fadeLen; f++) {
      var mult = 0.5 * (1 + Math.cos((Math.PI * f) / fadeLen));
      out[len - fadeLen + f] *= mult;
    }

    var peak = 0;
    for (var k = 0; k < len; k++) {
      var av = Math.abs(out[k]);
      if (av > peak) peak = av;
    }
    if (peak > 0.001) {
      var scale = 0.85 / peak;
      for (var m = 0; m < len; m++) out[m] *= scale;
    }
    return buf;
  }

  function ensureChessPlacePool(ctx) {
    if (chessPlacePool && chessPlaceSampleRate === ctx.sampleRate) return chessPlacePool;
    chessPlacePool = [];
    chessPlaceSampleRate = ctx.sampleRate;
    for (var i = 0; i < 6; i++) {
      chessPlacePool.push(buildChessPlaceBuffer(ctx.sampleRate, i));
    }
    return chessPlacePool;
  }

  function playTokenMove() {
    withRunningContext(function (ctx) {
      var pool = ensureChessPlacePool(ctx);
      var idx = Math.floor(Math.random() * pool.length);
      if (pool.length > 1 && idx === lastChessTakeIdx) {
        idx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
      }
      lastChessTakeIdx = idx;

      var now = ctx.currentTime + 0.002;
      var src = ctx.createBufferSource();
      src.buffer = pool[idx];
      src.playbackRate.setValueAtTime(0.95 + Math.random() * 0.1, now);

      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.155 * (0.94 + Math.random() * 0.12), now);

      src.connect(gain);
      gain.connect(masterGain);
      src.start(now);
    }, 350);
  }

  function playTurnAdvance() {
    withRunningContext(function (ctx) {
      var now = ctx.currentTime + 0.003;
      [523.25, 659.25].forEach(function (freq, idx) {
        var t = now + idx * 0.075;
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.29);
      });
    }, 500);
  }

  function estimateDiceRollMs(countOrPayload) {
    var layers = Math.min(30, Math.max(1, countPhysicalDice(countOrPayload)));
    var maxSpread = Math.min(0.08, (layers - 1) * 0.014);
    var maxCascade = layers === 1 ? 0 : ((layers - 1) / layers) * 0.013;
    var maxEndSec = maxSpread + maxCascade + (ROLL_TAKE_DURATION / ROLL_MIN_RATE);
    // Include a small cushion so the chat message lands cleanly right after the final settle tap finishes
    return Math.ceil(maxEndSec * 1000) + 45;
  }

  // Overlaps one brisk wood-tray die-roll buffer per physical die rolled (used by Anim:off)
  // 1/3 original duration and 1/2 volume; returns upper-bound duration in ms
  function playDiceRoll(countOrPayload) {
    var rawCount = countPhysicalDice(countOrPayload);
    var layers = Math.min(30, Math.max(1, rawCount));
    var expectedMs = estimateDiceRollMs(layers);

    withRunningContext(function (ctx) {
      var pool = ensureRollTakePool(ctx);
      var baseTime = ctx.currentTime + 0.005;
      // 1/2 volume relative to the previous full-length multi-die mix
      var voiceGain = (layers === 1 ? 0.88 : Math.min(0.92, 1.15 / Math.sqrt(layers * 0.36))) * 0.5;
      var takeOrder = [];
      for (var tIdx = 0; tIdx < pool.length; tIdx++) takeOrder.push(tIdx);
      for (var sh = takeOrder.length - 1; sh > 0; sh--) {
        var rIdx = Math.floor(Math.random() * (sh + 1));
        var tmp = takeOrder[sh];
        takeOrder[sh] = takeOrder[rIdx];
        takeOrder[rIdx] = tmp;
      }

      var maxSpread = Math.min(0.08, (layers - 1) * 0.014);
      for (var i = 0; i < layers; i++) {
        var buf = pool[takeOrder[i % pool.length]];
        var src = ctx.createBufferSource();
        src.buffer = buf;
        // Subtle pitch spread mimics different polyhedral die weights/sizes
        src.playbackRate.setValueAtTime(ROLL_MIN_RATE + Math.random() * (ROLL_MAX_RATE - ROLL_MIN_RATE), baseTime);

        var g = ctx.createGain();
        var level = voiceGain * (0.86 + Math.random() * 0.22);
        g.gain.setValueAtTime(level, baseTime);

        src.connect(g);
        if (typeof ctx.createStereoPanner === 'function' && layers > 1) {
          var panner = ctx.createStereoPanner();
          var panSpread = layers === 1 ? 0 : (((i / (layers - 1)) * 2 - 1) * 0.58 + (Math.random() * 0.22 - 0.11));
          panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, panSpread)), baseTime);
          g.connect(panner);
          panner.connect(masterGain);
        } else {
          g.connect(masterGain);
        }

        var delay = i === 0 ? 0 : (Math.random() * maxSpread + (i / layers) * 0.013);
        src.start(baseTime + delay);
      }
    }, 600);

    return expectedMs;
  }

  bindAutoUnlock();

  global.VTT_SOUND = {
    unlock: unlock,
    estimateDiceRollMs: estimateDiceRollMs,
    playTokenMove: playTokenMove,
    playTurnAdvance: playTurnAdvance,
    playDiceRoll: playDiceRoll,
    playDiceImpact: playDiceImpact,
  };
})(window);
