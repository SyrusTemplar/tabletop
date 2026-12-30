/* Ambience Audio Engine — Pure static JS (Zero external npm dependencies)
 * Supports 3 distinct independent player decks sharing ONE DM WebRTC stream:
 *  1. Synchronized YouTube IFrame Player API (audio-only hidden container per YouTube deck)
 *  2. Local Audio File / Direct Audio URL WebRTC streaming mixed through a single
 *     PeerJS MediaStream per player with real Opus bitrate shaping (default 32 kbps, 16-192 kbps)
 * Default Loop ON for all track sources with short fade-in and fade-out (including on loop).
 */
(function (global) {
  'use strict';

  var LS_LOCAL_VOL = 'vtt_ambience_local_vol';
  var LS_LOCAL_MUTE = 'vtt_ambience_muted';
  var DECK_COUNT = 3;
  var TAB_DECK_COUNT = 3;
  var FADE_IN_SEC = 1.6;
  var FADE_OUT_SEC = 1.8;
  var ACTION_FADE_MS = 450;

  var YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

  function extractYouTubeId(raw) {
    var s = String(raw || '').trim();
    if (!s) return null;
    if (YT_ID_RE.test(s)) return s;
    var parsed;
    try {
      parsed = new URL(s);
    } catch (e) {
      return null;
    }
    var host = String(parsed.hostname || '').toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    if (host === 'youtu.be') {
      var seg = String(parsed.pathname || '').split('/').filter(Boolean)[0] || '';
      return YT_ID_RE.test(seg) ? seg : null;
    }
    if (host === 'youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
      var v = parsed.searchParams.get('v');
      if (v && YT_ID_RE.test(v)) return v;
      var parts = String(parsed.pathname || '').split('/').filter(Boolean);
      if (parts.length >= 2 && (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live')) {
        return YT_ID_RE.test(parts[1]) ? parts[1] : null;
      }
    }
    return null;
  }

  function sanitizeAudioUrl(raw) {
    var s = String(raw || '').trim();
    if (!s) return null;
    try {
      var parsed = new URL(s);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
      return null;
    } catch (e) {}
    if (global && global.location && (global.location.protocol === 'https:' || global.location.protocol === 'http:')) {
      var looksRelativePath = !/\s/.test(s) && (
        s.indexOf('/') === 0 ||
        s.indexOf('./') === 0 ||
        s.indexOf('../') === 0 ||
        s.indexOf('/') !== -1 ||
        /\.(?:mp3|ogg|oga|opus|wav|m4a|aac|flac|webm|weba)(?:[?#].*)?$/i.test(s)
      );
      if (looksRelativePath) {
        try {
          var rel = new URL(s, global.location.href);
          if (rel.protocol === 'https:' || rel.protocol === 'http:') {
            return rel.toString();
          }
        } catch (e2) {}
      }
    }
    return null;
  }

  function clampBitrate(kbps) {
    var n = Math.round(Number(kbps));
    if (!Number.isFinite(n)) return 32;
    return Math.max(16, Math.min(192, n));
  }

  function clampVolume(pct) {
    var n = Math.round(Number(pct));
    if (!Number.isFinite(n)) return 65;
    return Math.max(0, Math.min(100, n));
  }

  function clampDeckIndex(idx) {
    var n = Math.floor(Number(idx));
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(DECK_COUNT - 1, n));
  }

  function formatTime(sec) {
    var s = Math.max(0, Math.floor(Number(sec) || 0));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var rem = s % 60;
    var mm = h > 0 ? String(m).padStart(2, '0') : String(m);
    var ss = String(rem).padStart(2, '0');
    return h > 0 ? (h + ':' + mm + ':' + ss) : (mm + ':' + ss);
  }

  function computeEffectivePosition(deck, nowMs) {
    if (!deck) return 0;
    var base = Math.max(0, Number(deck.positionSec) || 0);
    var dur = Math.max(0, Number(deck.durationSec) || 0);
    var elapsed = 0;
    if (deck.playing && Number(deck.updatedAt) > 0) {
      var now = Number.isFinite(nowMs) ? nowMs : Date.now();
      elapsed = Math.max(0, (now - Number(deck.updatedAt)) / 1000);
    }
    var pos = base + elapsed;
    if (dur > 0) {
      if (deck.loop) {
        pos = pos % dur;
      } else if (pos > dur) {
        pos = dur;
      }
    }
    return pos;
  }

  function getScaledFadeDurations(durationSec) {
    var dur = Math.max(0, Number(durationSec) || 0);
    if (dur > 0 && dur < 8) {
      var maxFade = Math.max(0.25, dur * 0.25);
      return {
        fadeIn: Math.min(FADE_IN_SEC, maxFade),
        fadeOut: Math.min(FADE_OUT_SEC, maxFade),
      };
    }
    return { fadeIn: FADE_IN_SEC, fadeOut: FADE_OUT_SEC };
  }

  function computeFadeMultiplier(posSec, durationSec, playing, fadeInStartMs, nowMs) {
    if (!playing) return 0;
    var pos = Math.max(0, Number(posSec) || 0);
    var dur = Math.max(0, Number(durationSec) || 0);
    var fades = getScaledFadeDurations(dur);
    var mult = 1;

    if (pos < fades.fadeIn) {
      mult = Math.min(mult, Math.max(0, pos / fades.fadeIn));
    }
    if (fadeInStartMs > 0) {
      var now = Number.isFinite(nowMs) ? nowMs : Date.now();
      var sinceStart = Math.max(0, (now - fadeInStartMs) / 1000);
      if (sinceStart < fades.fadeIn) {
        mult = Math.min(mult, Math.max(0, sinceStart / fades.fadeIn));
      }
    }
    if (dur > 0) {
      var rem = Math.max(0, dur - pos);
      if (rem < fades.fadeOut) {
        mult = Math.min(mult, Math.max(0, rem / fades.fadeOut));
      }
    }
    return Math.max(0, Math.min(1, mult));
  }

  function applyOpusBitrateSdp(sdp, bitrateKbps) {
    if (typeof sdp !== 'string' || !sdp) return sdp;
    var kbps = clampBitrate(bitrateKbps);
    var bps = kbps * 1000;
    var lines = sdp.replace(/\r\n/g, '\n').split('\n');
    var inAudio = false;
    var opusPt = null;
    var hasBandwidth = false;
    var audioStartIdx = -1;
    var out = [];

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (line.indexOf('m=') === 0) {
        if (inAudio && !hasBandwidth && audioStartIdx !== -1) {
          out.splice(audioStartIdx + 1, 0, 'b=AS:' + kbps);
        }
        inAudio = line.indexOf('m=audio ') === 0;
        hasBandwidth = false;
        audioStartIdx = inAudio ? out.length : -1;
        out.push(line);
        continue;
      }
      if (inAudio) {
        var rtpMatch = line.match(/^a=rtpmap:(\d+)\s+opus\/48000/i);
        if (rtpMatch) opusPt = rtpMatch[1];
        if (line.indexOf('b=AS:') === 0) {
          hasBandwidth = true;
          out.push('b=AS:' + kbps);
          continue;
        }
        if (opusPt && line.indexOf('a=fmtp:' + opusPt + ' ') === 0) {
          var cleaned = line
            .replace(/;?\s*maxaveragebitrate=\d+/gi, '')
            .replace(/;?\s*stereo=\d+/gi, '')
            .replace(/;?\s*usedtx=\d+/gi, '')
            .replace(/\s+$/, '');
          out.push(cleaned + ';maxaveragebitrate=' + bps + ';stereo=1;usedtx=1');
          continue;
        }
      }
      out.push(line);
    }
    if (inAudio && !hasBandwidth && audioStartIdx !== -1) {
      out.splice(audioStartIdx + 1, 0, 'b=AS:' + kbps);
    }
    return out.join('\r\n');
  }

  function createEmptyDeck(idx) {
    return {
      slot: clampDeckIndex(idx),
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

  function normalizeDeck(raw, idx) {
    var slot = clampDeckIndex(idx);
    if (!raw || typeof raw !== 'object') return createEmptyDeck(slot);
    var srcType = raw.sourceType === 'youtube'
      ? 'youtube'
      : (raw.sourceType === 'remote' ? 'remote' : (raw.sourceType === 'stream' ? 'stream' : 'none'));
    var ytId = '';
    if (srcType === 'youtube') {
      var cand = String(raw.youtubeId || '').trim();
      ytId = YT_ID_RE.test(cand) ? cand : '';
      if (!ytId) srcType = 'none';
    }
    var srcUrl = String(raw.sourceUrl || '').trim();
    if (srcType === 'youtube') {
      srcUrl = 'https://www.youtube.com/watch?v=' + ytId;
    } else if (srcType === 'remote') {
      srcUrl = sanitizeAudioUrl(srcUrl) || '';
      if (!srcUrl) srcType = 'none';
    } else if (srcType === 'stream') {
      if (srcUrl.indexOf('local:') !== 0) {
        srcUrl = sanitizeAudioUrl(srcUrl) || '';
        if (!srcUrl) srcType = 'none';
      }
    } else {
      srcUrl = '';
    }
    var volRaw = raw.volume != null ? raw.volume : raw.masterVolume;
    var dur = Math.max(0, Number(raw.durationSec) || 0);
    var pos = Math.max(0, Number(raw.positionSec) || 0);
    return {
      slot: slot,
      sourceType: srcType,
      sourceUrl: srcUrl,
      youtubeId: ytId,
      title: String(raw.title || ''),
      playing: srcType === 'none' ? false : Boolean(raw.playing),
      loop: raw.loop === undefined ? true : Boolean(raw.loop),
      positionSec: dur > 0 ? Math.min(dur, pos) : pos,
      durationSec: dur,
      updatedAt: Number(raw.updatedAt) || Date.now(),
      volume: clampVolume(volRaw),
    };
  }

  function createEmptyTabDeck(idx) {
    return {
      slot: clampDeckIndex(idx),
      bound: false,
      title: '',
      playing: false,
      volume: 65,
      updatedAt: Date.now(),
    };
  }

  function normalizeTabDeck(raw, idx) {
    var slot = clampDeckIndex(idx);
    if (!raw || typeof raw !== 'object') return createEmptyTabDeck(slot);
    var bound = Boolean(raw.bound);
    return {
      slot: slot,
      bound: bound,
      title: String(raw.title || ''),
      playing: bound ? Boolean(raw.playing) : false,
      volume: clampVolume(raw.volume),
      updatedAt: Number(raw.updatedAt) || Date.now(),
    };
  }

  function createDefaultState() {
    return {
      bitrateKbps: 32,
      decks: [createEmptyDeck(0), createEmptyDeck(1), createEmptyDeck(2)],
      tabs: [createEmptyTabDeck(0), createEmptyTabDeck(1), createEmptyTabDeck(2)],
    };
  }

  function normalizeAmbienceState(raw) {
    if (!raw || typeof raw !== 'object') return createDefaultState();
    var br = clampBitrate(raw.bitrateKbps);
    var tabs = [];
    for (var t = 0; t < TAB_DECK_COUNT; t++) {
      tabs.push(normalizeTabDeck(Array.isArray(raw.tabs) ? raw.tabs[t] : null, t));
    }
    if (Array.isArray(raw.decks)) {
      var decks = [];
      for (var i = 0; i < DECK_COUNT; i++) {
        decks.push(normalizeDeck(raw.decks[i], i));
      }
      return { bitrateKbps: br, decks: decks, tabs: tabs };
    }
    // Legacy single-track migration support
    var first = normalizeDeck(raw, 0);
    return { bitrateKbps: br, decks: [first, createEmptyDeck(1), createEmptyDeck(2)], tabs: tabs };
  }

  function loadLocalPrefs() {
    var vol = 100;
    var muted = false;
    try {
      var rawVol = localStorage.getItem(LS_LOCAL_VOL);
      if (rawVol !== null && rawVol !== '') {
        vol = clampVolume(Number(rawVol));
      }
      muted = localStorage.getItem(LS_LOCAL_MUTE) === '1';
    } catch (e) {}
    return { localVolume: vol, localMuted: muted };
  }

  function saveLocalPrefs(vol, muted) {
    try {
      localStorage.setItem(LS_LOCAL_VOL, String(clampVolume(vol)));
      localStorage.setItem(LS_LOCAL_MUTE, muted ? '1' : '0');
    } catch (e) {}
  }

  var ytApiPromise = null;
  function loadYouTubeIframeApi() {
    if (global.YT && typeof global.YT.Player === 'function') {
      return Promise.resolve(global.YT);
    }
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise(function (resolve, reject) {
      var prev = global.onYouTubeIframeAPIReady;
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        ytApiPromise = null;
        reject(new Error('Could not reach YouTube IFrame API.'));
      }, 12000);
      global.onYouTubeIframeAPIReady = function () {
        if (typeof prev === 'function') {
          try { prev(); } catch (e) {}
        }
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(global.YT);
      };
      var existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
      if (!existing) {
        var tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        tag.referrerPolicy = 'strict-origin-when-cross-origin';
        tag.onerror = function () {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          ytApiPromise = null;
          reject(new Error('Failed to load YouTube player script.'));
        };
        document.head.appendChild(tag);
      }
    });
    return ytApiPromise;
  }

  function getFilenameLabel(file) {
    return String((file && file.name) || 'Local Audio').replace(/\.[^./\\]+$/, '').trim() || 'Local Audio';
  }

  function getUrlTitle(urlStr) {
    try {
      var p = new URL(urlStr);
      var parts = (p.pathname || '').split('/').filter(Boolean);
      var last = parts.length ? decodeURIComponent(parts[parts.length - 1]) : p.hostname;
      return String(last || 'Audio Stream').replace(/\.[^./\\]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Audio Stream';
    } catch (e) {
      return 'Audio Stream';
    }
  }

  function createController(opts) {
    var isDm = Boolean(opts && opts.isDm);
    var transport = opts && opts.transport;
    var sendAmbience = (opts && opts.sendAmbience) || function () {};
    var onStatusChange = (opts && opts.onStatusChange) || function () {};

    var prefs = loadLocalPrefs();
    var localVolume = prefs.localVolume;
    var localMuted = prefs.localMuted;

    var state = createDefaultState();
    var destroyed = false;

    /* Shared DM Audio Mixing Graph -> ONE WebRTC MediaStream per player peer */
    var audioCtx = null;
    var masterMixGain = null;
    var streamDest = null;
    var monitorGain = null;
    var activeCalls = new Map(); // peerId -> MediaConnection

    /* Player remote stream receiver (single incoming WebRTC stream) */
    var remoteAudioEl = null;
    var remoteCall = null;

    var unsubMediaPeers = null;
    var unsubIncomingCall = null;
    var tickTimer = null;

    /* Per-deck runtime state (3 independent decks) */
    var runtimes = [];
    for (var i = 0; i < DECK_COUNT; i++) {
      runtimes.push({
        slot: i,
        statusText: '',
        isBuffering: false,
        errorText: '',
        autoplayBlocked: false,
        fadeInAt: 0,
        lastSeekAt: 0,
        /* Hidden YouTube player */
        ytWrap: null,
        ytHost: null,
        ytPlayer: null,
        ytReady: false,
        ytLoadedId: '',
        ytLoadSeq: 0,
        ytLastVol: -1,
        /* DM local stream branch */
        localAudioEl: null,
        localObjectUrl: null,
        sourceNode: null,
        deckGain: null,
        fadeGain: null,
        fadeScheduledForEnd: false,
        isPendingUrl: false,
        streamAutoPlayPending: false,
        fadeOutTimer: null,
        ytFadeTimer: null,
        /* Synced direct remote HTML5 <audio> branch (works without CORS headers) */
        remoteDirectAudioEl: null,
        remoteDirectLoadedUrl: '',
        remoteDirectLastVol: -1,
        remoteFadeTimer: null,
      });
    }
    /* Per-tab runtime state (3 independent browser tab capture streams) */
    var tabRuntimes = [];
    for (var ti = 0; ti < TAB_DECK_COUNT; ti++) {
      tabRuntimes.push({
        slot: ti,
        mediaStream: null,
        audioTrack: null,
        sourceNode: null,
        gainNode: null,
        statusText: '',
        errorText: '',
      });
    }
    var activeBgFadeOuts = 0;

    function cloneState() {
      return {
        bitrateKbps: clampBitrate(state.bitrateKbps),
        decks: state.decks.map(function (d) { return Object.assign({}, d); }),
        tabs: state.tabs.map(function (t) { return Object.assign({}, t); }),
      };
    }

    function getDeckSnapshots() {
      return state.decks.map(function (d, idx) {
        var rt = runtimes[idx];
        return {
          slot: idx,
          state: Object.assign({}, d),
          statusText: rt.statusText,
          isBuffering: rt.isBuffering,
          errorText: rt.errorText,
          autoplayBlocked: rt.autoplayBlocked,
          currentPosition: getCurrentPosition(idx),
        };
      });
    }

    function getTabSnapshots() {
      return state.tabs.map(function (t, idx) {
        var trt = tabRuntimes[idx];
        return {
          slot: idx,
          state: Object.assign({}, t),
          statusText: trt ? trt.statusText : '',
          errorText: trt ? trt.errorText : '',
        };
      });
    }

    function getSnapshot() {
      var anyBlocked = runtimes.some(function (rt) { return rt.autoplayBlocked; });
      return {
        state: cloneState(),
        decks: getDeckSnapshots(),
        tabs: getTabSnapshots(),
        localVolume: localVolume,
        localMuted: localMuted,
        autoplayBlocked: anyBlocked,
        activePeerCount: activeCalls.size,
      };
    }

    function notify(metaOnly, changedDeckIdx) {
      if (destroyed) return;
      var snap = getSnapshot();
      snap.metaOnly = Boolean(metaOnly);
      snap.changedDeckIdx = changedDeckIdx === undefined ? -1 : clampDeckIndex(changedDeckIdx);
      onStatusChange(snap);
    }

    function emitState() {
      if (!isDm) return;
      sendAmbience(cloneState());
    }

    function hasAnyStreamDeck() {
      return state.decks.some(function (d) { return d.sourceType === 'stream'; }) ||
        state.tabs.some(function (t) { return Boolean(t && t.bound); });
    }

    function buildYouTubeEmbedUrl(videoId, autoplay, startSec, loc) {
      var params = [
        'enablejsapi=1',
        'autoplay=' + (autoplay ? '1' : '0'),
        'controls=0',
        'disablekb=1',
        'fs=0',
        'iv_load_policy=3',
        'modestbranding=1',
        'rel=0',
        'playsinline=1',
        'start=' + Math.max(0, Math.floor(Number(startSec) || 0)),
      ];
      var refLoc = loc || (global && global.location);
      if (refLoc && (refLoc.protocol === 'http:' || refLoc.protocol === 'https:')) {
        if (refLoc.origin && refLoc.origin !== 'null') {
          params.push('origin=' + encodeURIComponent(refLoc.origin));
        }
        if (refLoc.href) {
          params.push('widget_referrer=' + encodeURIComponent(refLoc.href));
        }
      }
      return 'https://www.youtube.com/embed/' + encodeURIComponent(videoId) + '?' + params.join('&');
    }

    /* ---- Hidden YouTube helpers (per deck) ---- */
    function ensureYtContainer(rt) {
      if (rt.ytWrap && rt.ytWrap.parentNode) return;
      rt.ytWrap = document.createElement('div');
      rt.ytWrap.setAttribute('aria-hidden', 'true');
      rt.ytWrap.setAttribute('data-amb-deck', String(rt.slot));
      rt.ytWrap.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:200px;height:200px;overflow:hidden;opacity:0;pointer-events:none;';
      rt.ytHost = document.createElement('div');
      rt.ytWrap.appendChild(rt.ytHost);
      document.body.appendChild(rt.ytWrap);
    }

    function destroyYtPlayer(idx) {
      var rt = runtimes[idx];
      if (!rt) return;
      rt.ytLoadSeq += 1;
      rt.ytReady = false;
      rt.ytLoadedId = '';
      rt.ytLastVol = -1;
      if (rt.ytPlayer) {
        try { rt.ytPlayer.stopVideo(); } catch (e) {}
        try { rt.ytPlayer.destroy(); } catch (e) {}
        rt.ytPlayer = null;
      }
      if (rt.ytWrap && rt.ytWrap.parentNode) {
        try { rt.ytWrap.parentNode.removeChild(rt.ytWrap); } catch (e) {}
      }
      rt.ytWrap = null;
      rt.ytHost = null;
    }

    function getEffectiveYtVolume(idx) {
      var deck = state.decks[idx];
      var rt = runtimes[idx];
      if (!deck || !rt || localMuted) return 0;
      var pos = getCurrentPosition(idx);
      var fade = computeFadeMultiplier(pos, deck.durationSec, deck.playing, rt.fadeInAt, Date.now());
      var base = (clampVolume(deck.volume) * clampVolume(localVolume)) / 100;
      return Math.max(0, Math.min(100, Math.round(base * fade)));
    }

    function applyYtVolume(idx, force) {
      var rt = runtimes[idx];
      if (!rt || !rt.ytReady || !rt.ytPlayer) return;
      try {
        var vol = getEffectiveYtVolume(idx);
        if (!force && vol === rt.ytLastVol) return;
        rt.ytLastVol = vol;
        if (vol <= 0) {
          rt.ytPlayer.setVolume(0);
          if (localMuted || !state.decks[idx].playing) rt.ytPlayer.mute();
        } else {
          rt.ytPlayer.unMute();
          rt.ytPlayer.setVolume(vol);
        }
      } catch (e) {}
    }

    function syncYtPlayback(idx) {
      var deck = state.decks[idx];
      var rt = runtimes[idx];
      if (!deck || !rt || !rt.ytReady || !rt.ytPlayer || deck.sourceType !== 'youtube' || deck.youtubeId !== rt.ytLoadedId) return;
      applyYtVolume(idx, true);
      var targetPos = computeEffectivePosition(deck);
      try {
        var cur = Number(rt.ytPlayer.getCurrentTime()) || 0;
        if (Math.abs(cur - targetPos) > 1.8) {
          rt.ytPlayer.seekTo(targetPos, true);
        }
        if (deck.playing) {
          cancelPendingFade(idx);
          if (!rt.fadeInAt) rt.fadeInAt = Date.now();
          applyYtVolume(idx, true);
          rt.ytPlayer.playVideo();
          setTimeout(function () {
            if (destroyed || !rt.ytReady || !rt.ytPlayer || state.decks[idx].sourceType !== 'youtube' || !state.decks[idx].playing) return;
            try {
              var st = rt.ytPlayer.getPlayerState();
              if (!isDm && (st === -1 || st === 5 || st === 2)) {
                rt.autoplayBlocked = true;
                notify(true, idx);
              }
            } catch (e) {}
          }, 950);
        } else {
          rt.autoplayBlocked = false;
          rt.isBuffering = false;
          rt.statusText = '';
          try {
            var curYtSt = rt.ytPlayer.getPlayerState ? rt.ytPlayer.getPlayerState() : -1;
            if (curYtSt === 1) {
              fadeOutYtAndThen(idx, ACTION_FADE_MS, function () {
                if (rt.ytPlayer && !state.decks[idx].playing) {
                  try { rt.ytPlayer.pauseVideo(); } catch (e) {}
                }
              });
            } else {
              rt.ytPlayer.pauseVideo();
            }
          } catch (e) {
            try { rt.ytPlayer.pauseVideo(); } catch (e2) {}
          }
        }
      } catch (e) {}
    }

    function ensureYouTubeVideo(idx, videoId, autoplay) {
      var rt = runtimes[idx];
      var deck = state.decks[idx];
      if (!rt || !deck || !videoId || !YT_ID_RE.test(videoId)) return;
      if (rt.ytReady && rt.ytPlayer && rt.ytLoadedId === videoId) {
        syncYtPlayback(idx);
        return;
      }
      var seq = ++rt.ytLoadSeq;
      rt.isBuffering = true;
      rt.statusText = 'Buffering...';
      rt.errorText = '';
      rt.autoplayBlocked = false;
      notify(true, idx);

      loadYouTubeIframeApi().then(function (YT) {
        if (destroyed || seq !== rt.ytLoadSeq) return;
        ensureYtContainer(rt);
        if (rt.ytPlayer) {
          try { rt.ytPlayer.destroy(); } catch (e) {}
          rt.ytPlayer = null;
          rt.ytReady = false;
        }
        rt.ytWrap.innerHTML = '';
        var startSec = Math.floor(computeEffectivePosition(state.decks[idx]));
        var iframe = document.createElement('iframe');
        iframe.id = 'amb-yt-frame-' + rt.slot + '-' + seq;
        iframe.width = '200';
        iframe.height = '200';
        iframe.title = 'Ambient Audio Player ' + (rt.slot + 1);
        iframe.setAttribute('frameborder', '0');
        iframe.setAttribute('allow', 'autoplay; encrypted-media');
        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        iframe.src = buildYouTubeEmbedUrl(videoId, autoplay, startSec, global.location);
        rt.ytHost = iframe;
        rt.ytWrap.appendChild(iframe);
        rt.ytLoadedId = videoId;
        rt.ytPlayer = new YT.Player(iframe, {
          events: {
            onReady: function () {
              if (destroyed || seq !== rt.ytLoadSeq) return;
              rt.ytReady = true;
              rt.isBuffering = false;
              rt.statusText = '';
              rt.errorText = '';
              try {
                var dur = Number(rt.ytPlayer.getDuration()) || 0;
                var vData = rt.ytPlayer.getVideoData ? rt.ytPlayer.getVideoData() : null;
                var vTitle = vData && vData.title ? String(vData.title).trim() : '';
                if (isDm) {
                  var changed = false;
                  var d = state.decks[idx];
                  if (dur > 0 && Math.abs(dur - (d.durationSec || 0)) > 0.5) {
                    d.durationSec = dur;
                    changed = true;
                  }
                  if (vTitle && (!d.title || d.title.indexOf('YouTube') === 0)) {
                    d.title = vTitle;
                    changed = true;
                  }
                  if (changed) {
                    syncPlayingDeckPosition(idx);
                    emitState();
                  }
                }
              } catch (e) {}
              syncYtPlayback(idx);
              notify(true, idx);
            },
            onStateChange: function (ev) {
              if (destroyed || seq !== rt.ytLoadSeq) return;
              var YTS = global.YT && global.YT.PlayerState;
              if (!YTS) return;
              var d = state.decks[idx];
              if (ev.data === YTS.PLAYING) {
                rt.autoplayBlocked = false;
                rt.isBuffering = false;
                rt.statusText = '';
                rt.errorText = '';
                if (!rt.fadeInAt) rt.fadeInAt = Date.now();
                applyYtVolume(idx, true);
                if (isDm) {
                  try {
                    var dur = Number(rt.ytPlayer.getDuration()) || 0;
                    var vData = rt.ytPlayer.getVideoData ? rt.ytPlayer.getVideoData() : null;
                    var vTitle = vData && vData.title ? String(vData.title).trim() : '';
                    var changed = false;
                    if (dur > 0 && Math.abs(dur - (d.durationSec || 0)) > 0.5) {
                      d.durationSec = dur;
                      changed = true;
                    }
                    if (vTitle && d.title !== vTitle) {
                      d.title = vTitle;
                      changed = true;
                    }
                    if (changed) {
                      syncPlayingDeckPosition(idx);
                      emitState();
                    }
                  } catch (e) {}
                }
                notify(true, idx);
              } else if (ev.data === YTS.BUFFERING) {
                rt.isBuffering = true;
                rt.statusText = 'Buffering...';
                notify(true, idx);
              } else if (ev.data === YTS.ENDED) {
                if (d.loop) {
                  rt.fadeInAt = Date.now();
                  rt.ytLastVol = -1;
                  try {
                    rt.ytPlayer.setVolume(0);
                    rt.ytPlayer.seekTo(0, true);
                    rt.ytPlayer.playVideo();
                  } catch (e) {}
                  if (isDm) {
                    d.positionSec = 0;
                    d.updatedAt = Date.now();
                    d.playing = true;
                    emitState();
                  }
                } else if (isDm) {
                  d.playing = false;
                  d.positionSec = d.durationSec || 0;
                  d.updatedAt = Date.now();
                  rt.isBuffering = false;
                  rt.statusText = '';
                  emitState();
                }
                notify(true, idx);
              }
            },
            onError: function (ev) {
              if (destroyed || seq !== rt.ytLoadSeq) return;
              var code = ev && ev.data;
              if (code === 101 || code === 150) {
                rt.errorText = 'This YouTube video disables embedded playback. Try another video or use a local audio file.';
              } else if (code === 100) {
                rt.errorText = 'YouTube video not found or private.';
              } else if (code === 153) {
                var isFileProto = global.location && global.location.protocol === 'file:';
                rt.errorText = isFileProto
                  ? 'YouTube blocks embeds opened directly from file:// (error 153). Host this folder via a local HTTP server (e.g. http://localhost) or use a local audio file.'
                  : 'YouTube rejected the embed referrer (error 153). Ensure the page is served over http(s):// without a no-referrer policy, or use a local audio file.';
              } else {
                rt.errorText = 'YouTube playback error (code ' + code + ').';
              }
              rt.isBuffering = false;
              rt.statusText = '';
              notify(true, idx);
            },
          },
        });
      }).catch(function (err) {
        if (destroyed || seq !== rt.ytLoadSeq) return;
        rt.isBuffering = false;
        rt.statusText = '';
        rt.errorText = (err && err.message) || 'Could not load YouTube player.';
        notify(true, idx);
      });
    }

    /* ---- Shared DM Web Audio Mix Graph + Single WebRTC Stream ---- */
    function closeAllMediaCalls() {
      activeCalls.forEach(function (call) {
        try { call.close(); } catch (e) {}
      });
      activeCalls.clear();
    }

    function applyMonitorGain() {
      if (monitorGain) {
        monitorGain.gain.value = localMuted ? 0 : (clampVolume(localVolume) / 100);
      }
    }

    function ensureAudioGraph() {
      if (!audioCtx) {
        var Ctx = global.AudioContext || global.webkitAudioContext;
        if (!Ctx) throw new Error('Web Audio API is not supported in this browser.');
        audioCtx = new Ctx();
      }
      if (!masterMixGain) {
        masterMixGain = audioCtx.createGain();
        masterMixGain.gain.value = 1;
        streamDest = audioCtx.createMediaStreamDestination();
        monitorGain = audioCtx.createGain();
        masterMixGain.connect(streamDest);
        masterMixGain.connect(monitorGain);
        monitorGain.connect(audioCtx.destination);
      }
      applyMonitorGain();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
    }

    function applyDeckGain(idx) {
      var rt = runtimes[idx];
      var deck = state.decks[idx];
      if (!rt || !deck || !rt.deckGain) return;
      rt.deckGain.gain.value = clampVolume(deck.volume) / 100;
    }

    function applyTabGain(tabIdx) {
      var idx = clampDeckIndex(tabIdx);
      var trt = tabRuntimes[idx];
      var tab = state.tabs[idx];
      if (!trt || !tab || !trt.gainNode) return;
      var target = (tab.bound && tab.playing) ? (clampVolume(tab.volume) / 100) : 0;
      try {
        if (audioCtx && typeof trt.gainNode.gain.setTargetAtTime === 'function') {
          trt.gainNode.gain.setTargetAtTime(target, audioCtx.currentTime, 0.03);
          return;
        }
      } catch (e) {}
      trt.gainNode.gain.value = target;
    }

    function teardownTabStream(tabIdx, skipCloseCalls) {
      var idx = clampDeckIndex(tabIdx);
      var trt = tabRuntimes[idx];
      var tab = state.tabs[idx];
      if (trt) {
        if (trt.audioTrack && trt.onEnded) {
          try { trt.audioTrack.removeEventListener('ended', trt.onEnded); } catch (e) {}
        }
        trt.onEnded = null;
        if (trt.sourceNode) {
          try { trt.sourceNode.disconnect(); } catch (e) {}
          trt.sourceNode = null;
        }
        if (trt.gainNode) {
          try { trt.gainNode.disconnect(); } catch (e) {}
          trt.gainNode = null;
        }
        if (trt.mediaStream) {
          try {
            trt.mediaStream.getTracks().forEach(function (track) {
              try { track.stop(); } catch (e) {}
            });
          } catch (e) {}
          trt.mediaStream = null;
        }
        trt.audioTrack = null;
        trt.statusText = '';
      }
      if (tab) {
        tab.bound = false;
        tab.playing = false;
        tab.title = '';
        tab.updatedAt = Date.now();
      }
      if (!skipCloseCalls && !hasAnyStreamDeck() && activeBgFadeOuts === 0) {
        closeAllMediaCalls();
      }
    }

    function bindTabStream(tabIdx) {
      if (!isDm) return Promise.resolve(false);
      var idx = clampDeckIndex(tabIdx);
      var trt = tabRuntimes[idx];
      var tab = state.tabs[idx];
      if (!trt || !tab) return Promise.resolve(false);

      if (!global.navigator || !global.navigator.mediaDevices || typeof global.navigator.mediaDevices.getDisplayMedia !== 'function') {
        trt.errorText = 'Tab audio capture requires a desktop Chromium browser (Chrome or Edge).';
        notify(true, idx);
        return Promise.resolve(false);
      }

      trt.errorText = '';
      trt.statusText = 'Opening tab picker...';

      var requestStream = function () {
        return global.navigator.mediaDevices.getDisplayMedia({
          video: { displaySurface: 'browser' },
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
          preferCurrentTab: false,
          selfBrowserSurface: 'exclude',
          monitorTypeSurfaces: 'exclude',
          surfaceSwitching: 'include',
        }).catch(function (firstErr) {
          if (firstErr && (firstErr.name === 'TypeError' || firstErr.name === 'OverconstrainedError')) {
            return global.navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
          }
          throw firstErr;
        });
      };

      var mediaPromise;
      try {
        mediaPromise = requestStream();
      } catch (syncErr) {
        mediaPromise = Promise.reject(syncErr);
      }
      notify(true, idx);

      return mediaPromise.then(function (stream) {
        if (destroyed) {
          try { stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
          return false;
        }
        // Discard captured video tracks immediately — we only stream audio
        stream.getVideoTracks().forEach(function (vt) {
          try { vt.stop(); } catch (e) {}
          try { stream.removeTrack(vt); } catch (e) {}
        });
        var audioTracks = stream.getAudioTracks();
        if (!audioTracks || !audioTracks.length) {
          try { stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
          trt.statusText = '';
          trt.errorText = 'No audio track shared. Enable "Share tab audio" when selecting the tab.';
          notify(true, idx);
          return false;
        }

        teardownTabStream(idx, true);
        ensureAudioGraph();
        if (audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume().catch(function () {});
        }

        var audioTrack = audioTracks[0];
        var sourceNode = audioCtx.createMediaStreamSource(stream);
        var gainNode = audioCtx.createGain();
        gainNode.gain.value = clampVolume(tab.volume) / 100;
        // Connect straight to streamDest (not monitorGain) to avoid double-audio echo on the DM's speakers
        sourceNode.connect(gainNode);
        gainNode.connect(streamDest);

        var onEnded = function () {
          if (destroyed || trt.audioTrack !== audioTrack) return;
          teardownTabStream(idx, false);
          trt.errorText = '';
          emitState();
          notify(false, idx);
        };
        audioTrack.addEventListener('ended', onEnded);

        trt.mediaStream = stream;
        trt.audioTrack = audioTrack;
        trt.onEnded = onEnded;
        trt.sourceNode = sourceNode;
        trt.gainNode = gainNode;
        trt.statusText = '';
        trt.errorText = '';

        var cleanLabel = String(audioTrack.label || '').trim() || ('Browser Tab ' + (idx + 1));
        tab.bound = true;
        tab.playing = true;
        tab.title = cleanLabel;
        tab.updatedAt = Date.now();

        applyTabGain(idx);
        syncCallsToAllRemotePeers();
        emitState();
        notify(false, idx);
        return true;
      }).catch(function (err) {
        if (destroyed) return false;
        trt.statusText = '';
        var errName = (err && err.name) ? String(err.name) : '';
        var errMsg = (err && err.message) ? String(err.message) : '';
        var msgLower = errMsg.toLowerCase();
        var isPolicyBlocked = msgLower.indexOf('policy') !== -1 ||
          msgLower.indexOf('disallowed') !== -1 ||
          msgLower.indexOf('display-capture') !== -1;
        if (isPolicyBlocked) {
          trt.errorText = 'Tab capture is blocked inside this embedded preview frame. Open the app directly in its own Chrome or Edge tab to pick and stream browser tab audio.';
        } else if (errName === 'AbortError' || (errName === 'NotAllowedError' && msgLower.indexOf('permission denied') !== -1)) {
          trt.errorText = '';
        } else {
          trt.errorText = errMsg || 'Unable to capture tab audio.';
        }
        notify(true, idx);
        return false;
      });
    }

    function playTab(tabIdx) {
      if (!isDm) return;
      var idx = clampDeckIndex(tabIdx);
      var tab = state.tabs[idx];
      var trt = tabRuntimes[idx];
      if (!tab || !tab.bound || !trt || !trt.mediaStream) return;
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
      tab.playing = true;
      tab.updatedAt = Date.now();
      applyTabGain(idx);
      emitState();
      notify(true, idx);
    }

    function pauseTab(tabIdx) {
      if (!isDm) return;
      var idx = clampDeckIndex(tabIdx);
      var tab = state.tabs[idx];
      if (!tab || !tab.bound) return;
      tab.playing = false;
      tab.updatedAt = Date.now();
      applyTabGain(idx);
      emitState();
      notify(true, idx);
    }

    function toggleTabPlay(tabIdx) {
      var idx = clampDeckIndex(tabIdx);
      var tab = state.tabs[idx];
      if (!tab || !tab.bound) return;
      if (tab.playing) pauseTab(idx);
      else playTab(idx);
    }

    function setTabVolume(tabIdx, vol, localOnly) {
      if (!isDm) return;
      var idx = clampDeckIndex(tabIdx);
      var tab = state.tabs[idx];
      if (!tab) return;
      tab.volume = clampVolume(vol);
      tab.updatedAt = Date.now();
      applyTabGain(idx);
      if (!localOnly) emitState();
    }

    function clearTabStream(tabIdx) {
      if (!isDm) return;
      var idx = clampDeckIndex(tabIdx);
      var trt = tabRuntimes[idx];
      if (trt) trt.errorText = '';
      teardownTabStream(idx, false);
      emitState();
      notify(false, idx);
    }

    function scheduleStreamFadeIn(idx, customSec) {
      var rt = runtimes[idx];
      var deck = state.decks[idx];
      if (!rt || !deck || !rt.fadeGain || !audioCtx) return;
      var fades = getScaledFadeDurations(deck.durationSec);
      var dur = Number.isFinite(customSec) ? customSec : fades.fadeIn;
      var now = audioCtx.currentTime;
      rt.fadeScheduledForEnd = false;
      rt.fadeInAt = Date.now();
      try {
        rt.fadeGain.gain.cancelScheduledValues(now);
        rt.fadeGain.gain.setValueAtTime(0.0001, now);
        rt.fadeGain.gain.linearRampToValueAtTime(1, now + Math.max(0.05, dur));
      } catch (e) {
        rt.fadeGain.gain.value = 1;
      }
    }

    function scheduleStreamFadeOut(idx, remainingSec) {
      var rt = runtimes[idx];
      if (!rt || !rt.fadeGain || !audioCtx || rt.fadeScheduledForEnd) return;
      rt.fadeScheduledForEnd = true;
      var now = audioCtx.currentTime;
      var dur = Math.max(0.08, Number(remainingSec) || FADE_OUT_SEC);
      try {
        rt.fadeGain.gain.cancelScheduledValues(now);
        rt.fadeGain.gain.setValueAtTime(Math.max(0.0001, rt.fadeGain.gain.value), now);
        rt.fadeGain.gain.linearRampToValueAtTime(0.0001, now + dur);
      } catch (e) {}
    }

    function teardownDeckStream(idx) {
      var rt = runtimes[idx];
      if (!rt) return;
      if (rt.localAudioEl) {
        try { rt.localAudioEl.pause(); } catch (e) {}
        try { rt.localAudioEl.src = ''; } catch (e) {}
        rt.localAudioEl = null;
      }
      if (rt.sourceNode) {
        try { rt.sourceNode.disconnect(); } catch (e) {}
        rt.sourceNode = null;
      }
      if (rt.deckGain) {
        try { rt.deckGain.disconnect(); } catch (e) {}
        rt.deckGain = null;
      }
      if (rt.fadeGain) {
        try { rt.fadeGain.disconnect(); } catch (e) {}
        rt.fadeGain = null;
      }
      if (rt.localObjectUrl) {
        try { URL.revokeObjectURL(rt.localObjectUrl); } catch (e) {}
        rt.localObjectUrl = null;
      }
      rt.fadeScheduledForEnd = false;
      rt.isPendingUrl = false;
      if (!hasAnyStreamDeck() && activeBgFadeOuts === 0) {
        closeAllMediaCalls();
      }
    }

    function applySenderBitrate(call, kbps) {
      try {
        var pc = call && call.peerConnection;
        if (!pc || typeof pc.getSenders !== 'function') return;
        var bps = clampBitrate(kbps) * 1000;
        pc.getSenders().forEach(function (sender) {
          if (!sender || !sender.track || sender.track.kind !== 'audio') return;
          if (typeof sender.getParameters !== 'function' || typeof sender.setParameters !== 'function') return;
          var params = sender.getParameters();
          if (!params.encodings || !params.encodings.length) {
            params.encodings = [{}];
          }
          params.encodings[0].maxBitrate = bps;
          sender.setParameters(params).catch(function () {});
        });
      } catch (e) {}
    }

    function updateAllCallBitrates() {
      var kbps = clampBitrate(state.bitrateKbps);
      activeCalls.forEach(function (call) {
        applySenderBitrate(call, kbps);
      });
    }

    function callPeerWithStream(peerId) {
      if (!isDm || !transport || typeof transport.callMediaPeer !== 'function') return;
      if (!streamDest || !streamDest.stream || !hasAnyStreamDeck()) return;
      if (!peerId || activeCalls.has(peerId)) return;
      var kbps = clampBitrate(state.bitrateKbps);
      try {
        var call = transport.callMediaPeer(peerId, streamDest.stream, {
          sdpTransform: function (sdp) { return applyOpusBitrateSdp(sdp, kbps); },
        });
        if (!call) return;
        activeCalls.set(peerId, call);
        call.on('close', function () {
          if (activeCalls.get(peerId) === call) activeCalls.delete(peerId);
          notify(true);
        });
        call.on('error', function () {
          if (activeCalls.get(peerId) === call) activeCalls.delete(peerId);
          notify(true);
        });
        setTimeout(function () { applySenderBitrate(call, state.bitrateKbps); }, 500);
        notify(true);
      } catch (e) {}
    }

    function syncCallsToAllRemotePeers() {
      if (!isDm || !transport || typeof transport.getRemotePlayerPeers !== 'function') return;
      if (!hasAnyStreamDeck() || !streamDest) return;
      var peers = transport.getRemotePlayerPeers();
      peers.forEach(function (p) {
        if (p && p.peerId) callPeerWithStream(p.peerId);
      });
    }

    /* ---- Player Remote Stream Receiver ---- */
    function teardownRemoteAudio() {
      if (remoteCall) {
        try { remoteCall.close(); } catch (e) {}
        remoteCall = null;
      }
      if (remoteAudioEl) {
        try { remoteAudioEl.pause(); } catch (e) {}
        try { remoteAudioEl.srcObject = null; } catch (e) {}
        remoteAudioEl = null;
      }
    }

    function applyRemoteAudioVolume() {
      if (!remoteAudioEl) return;
      remoteAudioEl.muted = Boolean(localMuted);
      remoteAudioEl.volume = localMuted ? 0 : (clampVolume(localVolume) / 100);
    }

    function handleIncomingCall(call) {
      if (isDm || !call) return;
      try { call.answer(); } catch (e) { return; }
      if (remoteCall && remoteCall !== call) {
        try { remoteCall.close(); } catch (e) {}
      }
      remoteCall = call;
      call.on('stream', function (stream) {
        if (destroyed) return;
        if (!remoteAudioEl) {
          remoteAudioEl = new Audio();
          remoteAudioEl.autoplay = true;
          remoteAudioEl.playsInline = true;
        }
        remoteAudioEl.srcObject = stream;
        applyRemoteAudioVolume();
        var playPromise = remoteAudioEl.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise.then(function () {
            runtimes.forEach(function (rt) { rt.autoplayBlocked = false; });
            notify(true);
          }).catch(function () {
            runtimes.forEach(function (rt) { rt.autoplayBlocked = true; });
            notify(true);
          });
        }
      });
      call.on('close', function () {
        if (remoteCall === call) {
          remoteCall = null;
          if (remoteAudioEl) {
            try { remoteAudioEl.pause(); remoteAudioEl.srcObject = null; } catch (e) {}
          }
          notify(true);
        }
      });
    }

    /* ---- Wire host/client media events ---- */
    if (isDm && transport && typeof transport.onMediaPeerChange === 'function') {
      unsubMediaPeers = transport.onMediaPeerChange(function (evt, peerId) {
        if (evt === 'joined' && hasAnyStreamDeck()) {
          callPeerWithStream(peerId);
        } else if (evt === 'left') {
          var existing = activeCalls.get(peerId);
          if (existing) {
            try { existing.close(); } catch (e) {}
            activeCalls.delete(peerId);
            notify(true);
          }
        }
      });
    }
    if (!isDm && transport && typeof transport.onIncomingMediaCall === 'function') {
      unsubIncomingCall = transport.onIncomingMediaCall(handleIncomingCall);
    }

    /* Live progress & fade tick (200ms for smooth YT fades & end-of-track stream fade-out) */
    tickTimer = setInterval(function () {
      if (destroyed) return;
      var anyPlaying = false;
      for (var idx = 0; idx < DECK_COUNT; idx++) {
        var deck = state.decks[idx];
        var rt = runtimes[idx];
        if (!deck || !rt) continue;
        if (deck.sourceType === 'youtube' && rt.ytReady && rt.ytPlayer && deck.playing) {
          anyPlaying = true;
          try {
            var dur = Number(rt.ytPlayer.getDuration()) || 0;
            if (dur > 0 && Math.abs(dur - (deck.durationSec || 0)) > 0.5) {
              deck.durationSec = dur;
            }
          } catch (e) {}
          applyYtVolume(idx, false);
        } else if (deck.sourceType === 'stream' && isDm && rt.localAudioEl && deck.playing) {
          anyPlaying = true;
          var curPos = Number(rt.localAudioEl.currentTime) || 0;
          deck.positionSec = curPos;
          deck.updatedAt = Date.now();
          if (Number.isFinite(rt.localAudioEl.duration) && rt.localAudioEl.duration > 0) {
            deck.durationSec = rt.localAudioEl.duration;
          }
          var fades = getScaledFadeDurations(deck.durationSec);
          if (deck.durationSec > 0) {
            var rem = deck.durationSec - curPos;
            if (rem > 0 && rem <= fades.fadeOut && !rt.fadeScheduledForEnd) {
              scheduleStreamFadeOut(idx, rem);
            }
          }
        } else if (deck.sourceType === 'remote' && rt.remoteDirectAudioEl && deck.playing) {
          anyPlaying = true;
          if (isDm) {
            var rPos = Number(rt.remoteDirectAudioEl.currentTime) || 0;
            deck.positionSec = rPos;
            deck.updatedAt = Date.now();
            if (Number.isFinite(rt.remoteDirectAudioEl.duration) && rt.remoteDirectAudioEl.duration > 0) {
              deck.durationSec = rt.remoteDirectAudioEl.duration;
            }
          }
          applyRemoteDirectVolume(idx);
        } else if (deck.playing) {
          anyPlaying = true;
        }
      }
      if (anyPlaying) {
        notify(true);
      }
    }, 200);

    /* ---- Direct Remote Audio Helpers (Synced HTML5 <audio>, no CORS required) ---- */
    function getEffectiveRemoteDirectVolume(idx) {
      var deck = state.decks[idx];
      var rt = runtimes[idx];
      if (!deck || !rt || localMuted) return 0;
      var pos = getCurrentPosition(idx);
      var fade = computeFadeMultiplier(pos, deck.durationSec, deck.playing, rt.fadeInAt, Date.now());
      var base = (clampVolume(deck.volume) / 100) * (clampVolume(localVolume) / 100);
      return Math.max(0, Math.min(1, base * fade));
    }

    function applyRemoteDirectVolume(idx) {
      var rt = runtimes[idx];
      if (!rt || !rt.remoteDirectAudioEl) return;
      var vol = getEffectiveRemoteDirectVolume(idx);
      rt.remoteDirectLastVol = vol;
      rt.remoteDirectAudioEl.muted = Boolean(localMuted);
      rt.remoteDirectAudioEl.volume = vol;
    }

    function destroyRemoteDirectAudio(idx) {
      var rt = runtimes[idx];
      if (!rt) return;
      if (rt.remoteFadeTimer) {
        clearInterval(rt.remoteFadeTimer);
        rt.remoteFadeTimer = null;
      }
      if (rt.remoteDirectAudioEl) {
        try { rt.remoteDirectAudioEl.pause(); } catch (e) {}
        try { rt.remoteDirectAudioEl.src = ''; } catch (e) {}
        rt.remoteDirectAudioEl = null;
      }
      rt.remoteDirectLoadedUrl = '';
      rt.remoteDirectLastVol = -1;
    }

    function fadeOutRemoteDirectAndThen(idx, durationMs, onDone) {
      var rt = runtimes[idx];
      if (!rt || !rt.remoteDirectAudioEl) {
        if (onDone) onDone();
        return;
      }
      if (rt.remoteFadeTimer) {
        clearInterval(rt.remoteFadeTimer);
        rt.remoteFadeTimer = null;
      }
      var audioEl = rt.remoteDirectAudioEl;
      var startVol = Math.max(0, Math.min(1, Number(audioEl.volume) || 0));
      if (startVol <= 0.005 || audioEl.paused) {
        if (onDone) onDone();
        return;
      }
      var steps = Math.max(2, Math.round(durationMs / 40));
      var step = 0;
      rt.remoteFadeTimer = setInterval(function () {
        step += 1;
        var ratio = Math.max(0, 1 - step / steps);
        var v = Math.max(0, Math.min(1, startVol * ratio));
        try { audioEl.volume = v; } catch (e) {}
        if (rt.remoteDirectAudioEl === audioEl) rt.remoteDirectLastVol = v;
        if (step >= steps || destroyed || rt.remoteDirectAudioEl !== audioEl) {
          clearInterval(rt.remoteFadeTimer);
          if (rt.remoteFadeTimer) rt.remoteFadeTimer = null;
          if (onDone) onDone();
        }
      }, 40);
    }

    function fadeOutAndDestroyRemoteDirect(audioEl, durationMs) {
      if (!audioEl) return;
      var startVol = Math.max(0, Math.min(1, Number(audioEl.volume) || 0));
      if (startVol <= 0.005 || audioEl.paused) {
        try { audioEl.pause(); } catch (e) {}
        try { audioEl.src = ''; } catch (e) {}
        return;
      }
      var steps = Math.max(2, Math.round(durationMs / 40));
      var step = 0;
      var timer = setInterval(function () {
        step += 1;
        var v = Math.max(0, Math.min(1, startVol * Math.max(0, 1 - step / steps)));
        try { audioEl.volume = v; } catch (e) {}
        if (step >= steps || destroyed) {
          clearInterval(timer);
          try { audioEl.pause(); } catch (e) {}
          try { audioEl.src = ''; } catch (e) {}
        }
      }, 40);
    }

    function syncRemoteDirectPlayback(idx) {
      var deck = state.decks[idx];
      var rt = runtimes[idx];
      if (!deck || !rt || !rt.remoteDirectAudioEl || deck.sourceType !== 'remote') return;
      var el = rt.remoteDirectAudioEl;
      var targetPos = computeEffectivePosition(deck);
      try {
        var cur = Number(el.currentTime) || 0;
        if (el.readyState >= 1 && Math.abs(cur - targetPos) > 2.2) {
          el.currentTime = targetPos;
        }
      } catch (e) {}
      if (deck.playing) {
        cancelPendingFade(idx);
        if (!rt.fadeInAt) rt.fadeInAt = Date.now();
        applyRemoteDirectVolume(idx);
        var p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(function () {
            if (destroyed || rt.remoteDirectAudioEl !== el) return;
            rt.autoplayBlocked = false;
            rt.isBuffering = false;
            rt.statusText = '';
            rt.errorText = '';
            notify(true, idx);
          }).catch(function () {
            if (destroyed || rt.remoteDirectAudioEl !== el) return;
            if (!el.error) {
              rt.autoplayBlocked = true;
              rt.isBuffering = false;
              rt.statusText = isDm ? 'Paused' : '';
              if (isDm) {
                state.decks[idx].playing = false;
                emitState();
              }
              notify(true, idx);
            }
          });
        }
      } else {
        rt.autoplayBlocked = false;
        rt.isBuffering = false;
        rt.statusText = '';
        if (!el.paused) {
          fadeOutRemoteDirectAndThen(idx, ACTION_FADE_MS, function () {
            if (!state.decks[idx].playing && rt.remoteDirectAudioEl === el) {
              try { el.pause(); } catch (e) {}
            }
          });
        } else {
          try { el.pause(); } catch (e) {}
        }
      }
    }

    function ensureRemoteDirectAudio(idx, srcUrl, autoPlay) {
      var rt = runtimes[idx];
      var deck = state.decks[idx];
      if (!rt || !deck || !srcUrl) return;
      if (rt.remoteDirectAudioEl && rt.remoteDirectLoadedUrl === srcUrl) {
        syncRemoteDirectPlayback(idx);
        return;
      }
      destroyYtPlayer(idx);
      teardownDeckStream(idx);
      destroyRemoteDirectAudio(idx);

      rt.errorText = '';
      rt.isBuffering = Boolean(autoPlay);
      rt.statusText = autoPlay ? 'Buffering...' : '';
      rt.autoplayBlocked = false;

      var audio = new Audio();
      audio.preload = 'auto';
      audio.playsInline = true;
      audio.loop = false;
      audio.src = srcUrl;
      rt.remoteDirectAudioEl = audio;
      rt.remoteDirectLoadedUrl = srcUrl;

      audio.addEventListener('waiting', function () {
        if (destroyed || rt.remoteDirectAudioEl !== audio) return;
        rt.isBuffering = true;
        rt.statusText = 'Buffering...';
        notify(true, idx);
      });
      audio.addEventListener('playing', function () {
        if (destroyed || rt.remoteDirectAudioEl !== audio) return;
        rt.isBuffering = false;
        rt.statusText = '';
        rt.errorText = '';
        rt.autoplayBlocked = false;
        notify(true, idx);
      });
      audio.addEventListener('canplay', function () {
        if (destroyed || rt.remoteDirectAudioEl !== audio) return;
        if (!state.decks[idx].playing) {
          rt.isBuffering = false;
          rt.statusText = '';
          notify(true, idx);
        }
      });
      audio.addEventListener('loadedmetadata', function () {
        if (destroyed || rt.remoteDirectAudioEl !== audio) return;
        var dur = Number.isFinite(audio.duration) ? audio.duration : 0;
        if (isDm && dur > 0) {
          state.decks[idx].durationSec = dur;
          emitState();
        }
        var targetPos = computeEffectivePosition(state.decks[idx]);
        if (targetPos > 0.5) {
          try { audio.currentTime = dur > 0 ? Math.min(dur, targetPos) : targetPos; } catch (e) {}
        }
        rt.isBuffering = false;
        rt.statusText = '';
        notify(true, idx);
      });
      audio.addEventListener('ended', function () {
        if (destroyed || rt.remoteDirectAudioEl !== audio) return;
        var d = state.decks[idx];
        if (d.loop) {
          rt.fadeInAt = Date.now();
          try { audio.currentTime = 0; } catch (e) {}
          applyRemoteDirectVolume(idx);
          if (isDm) {
            d.positionSec = 0;
            d.updatedAt = Date.now();
            d.playing = true;
            emitState();
          }
          audio.play().catch(function () {});
        } else {
          if (isDm) {
            d.playing = false;
            d.positionSec = d.durationSec || 0;
            d.updatedAt = Date.now();
            emitState();
          }
          rt.isBuffering = false;
          rt.statusText = '';
        }
        notify(true, idx);
      });
      audio.addEventListener('error', function () {
        if (destroyed || rt.remoteDirectAudioEl !== audio) return;
        rt.isBuffering = false;
        rt.statusText = '';
        rt.errorText = 'Could not play this remote audio file. Verify the direct URL (MP3, OGG, WAV, M4A, WebM) is reachable.';
        if (isDm) {
          state.decks[idx].playing = false;
          emitState();
        }
        notify(true, idx);
      });

      syncRemoteDirectPlayback(idx);
      notify(false, idx);
    }

    function startRemoteDirectDeck(idx, srcUrl, title, autoPlay) {
      var deck = state.decks[idx];
      var rt = runtimes[idx];
      if (!deck || !rt) return;
      var shouldPlay = Boolean(autoPlay);
      rt.fadeInAt = shouldPlay ? Date.now() : 0;
      rt.remoteDirectLastVol = -1;
      deck.sourceType = 'remote';
      deck.sourceUrl = srcUrl;
      deck.youtubeId = '';
      deck.title = title || getUrlTitle(srcUrl);
      deck.loop = true;
      deck.playing = shouldPlay;
      deck.positionSec = 0;
      deck.durationSec = 0;
      deck.updatedAt = Date.now();
      emitState();
      ensureRemoteDirectAudio(idx, srcUrl, shouldPlay);
    }

    /* ---- Local Stream Deck Loader ---- */
    function fadeOutAndReleaseDeckSource(idx, fadePrevious) {
      var rt = runtimes[idx];
      var prevDeck = state.decks[idx];
      if (!rt) return;
      var wasPlaying = Boolean(fadePrevious && prevDeck && prevDeck.playing && prevDeck.sourceType !== 'none');
      cancelPendingFade(idx);

      if (wasPlaying && prevDeck.sourceType === 'youtube' && rt.ytReady && rt.ytPlayer) {
        var oldWrap = rt.ytWrap;
        var oldPlayer = rt.ytPlayer;
        var oldVol = rt.ytLastVol > 0 ? rt.ytLastVol : getEffectiveYtVolume(idx);
        rt.ytLoadSeq += 1;
        rt.ytWrap = null;
        rt.ytHost = null;
        rt.ytPlayer = null;
        rt.ytReady = false;
        rt.ytLoadedId = '';
        rt.ytLastVol = -1;
        fadeOutAndDestroyYtPlayer(oldWrap, oldPlayer, oldVol, ACTION_FADE_MS);
      } else {
        destroyYtPlayer(idx);
      }

      if (wasPlaying && prevDeck.sourceType === 'remote' && rt.remoteDirectAudioEl) {
        var oldRemoteEl = rt.remoteDirectAudioEl;
        rt.remoteDirectAudioEl = null;
        rt.remoteDirectLoadedUrl = '';
        rt.remoteDirectLastVol = -1;
        fadeOutAndDestroyRemoteDirect(oldRemoteEl, ACTION_FADE_MS);
      } else {
        destroyRemoteDirectAudio(idx);
      }

      if (wasPlaying && prevDeck.sourceType === 'stream' && rt.localAudioEl) {
        var oldAudio = rt.localAudioEl;
        var oldSrc = rt.sourceNode;
        var oldDeckGain = rt.deckGain;
        var oldFadeGain = rt.fadeGain;
        var oldObjUrl = rt.localObjectUrl;
        rt.localAudioEl = null;
        rt.sourceNode = null;
        rt.deckGain = null;
        rt.fadeGain = null;
        rt.localObjectUrl = null;
        rt.fadeScheduledForEnd = false;
        rt.isPendingUrl = false;
        rt.streamAutoPlayPending = false;
        fadeOutAndTearDownStreamBranch(oldAudio, oldSrc, oldDeckGain, oldFadeGain, oldObjUrl, ACTION_FADE_MS);
      } else {
        teardownDeckStream(idx);
      }
    }

    function startLocalStreamSource(idx, src, title, sourceLabel, isObjectUrl, autoPlay, opts) {
      var rt = runtimes[idx];
      var deck = state.decks[idx];
      var prevLoop = deck ? Boolean(deck.loop) : true;
      fadeOutAndReleaseDeckSource(idx, true);
      rt.errorText = '';
      rt.isBuffering = Boolean(autoPlay);
      rt.statusText = autoPlay ? 'Buffering...' : '';
      rt.isPendingUrl = !autoPlay;
      rt.streamAutoPlayPending = Boolean(autoPlay);
      if (isObjectUrl) rt.localObjectUrl = src;

      try {
        ensureAudioGraph();
      } catch (err) {
        rt.errorText = (err && err.message) || 'Audio streaming unavailable.';
        rt.isBuffering = false;
        rt.statusText = '';
        notify(true, idx);
        return;
      }

      var audio = new Audio();
      if (!isObjectUrl) audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      audio.playsInline = true;
      audio.loop = false; // Manual loop so fade-out & fade-in fire cleanly on every loop!
      audio.src = src;
      rt.localAudioEl = audio;

      try {
        rt.sourceNode = audioCtx.createMediaElementSource(audio);
        rt.deckGain = audioCtx.createGain();
        rt.fadeGain = audioCtx.createGain();
        rt.deckGain.gain.value = clampVolume(deck.volume) / 100;
        rt.fadeGain.gain.value = autoPlay ? 0.0001 : 1;
        rt.sourceNode.connect(rt.deckGain);
        rt.deckGain.connect(rt.fadeGain);
        rt.fadeGain.connect(masterMixGain);
      } catch (err) {
        rt.errorText = 'Could not route audio source into WebRTC stream.';
        rt.isBuffering = false;
        rt.statusText = '';
        notify(true, idx);
        return;
      }

      deck.sourceType = 'stream';
      deck.sourceUrl = sourceLabel;
      deck.youtubeId = '';
      deck.title = title || 'Audio Stream';
      deck.loop = (opts && opts.preserveLoop) ? prevLoop : true;
      deck.playing = Boolean(autoPlay);
      deck.positionSec = 0;
      deck.durationSec = 0;
      deck.updatedAt = Date.now();

      audio.addEventListener('waiting', function () {
        if (destroyed || rt.localAudioEl !== audio) return;
        rt.isBuffering = true;
        rt.statusText = 'Buffering...';
        notify(true, idx);
      });
      audio.addEventListener('playing', function () {
        if (destroyed || rt.localAudioEl !== audio) return;
        rt.streamAutoPlayPending = false;
        rt.isBuffering = false;
        rt.statusText = '';
        rt.errorText = '';
        notify(true, idx);
      });
      audio.addEventListener('canplay', function () {
        if (destroyed || rt.localAudioEl !== audio) return;
        rt.streamAutoPlayPending = false;
        if (!state.decks[idx].playing) {
          rt.isBuffering = false;
          rt.statusText = '';
          notify(true, idx);
        }
      });
      audio.addEventListener('loadedmetadata', function () {
        if (destroyed || rt.localAudioEl !== audio) return;
        state.decks[idx].durationSec = Number.isFinite(audio.duration) ? audio.duration : 0;
        rt.isBuffering = false;
        rt.statusText = '';
        emitState();
        notify(true, idx);
      });
      audio.addEventListener('ended', function () {
        if (destroyed || rt.localAudioEl !== audio) return;
        var d = state.decks[idx];
        if (d.loop) {
          audio.currentTime = 0;
          scheduleStreamFadeIn(idx);
          audio.play().catch(function () {});
          d.positionSec = 0;
          d.updatedAt = Date.now();
          d.playing = true;
        } else {
          d.playing = false;
          d.positionSec = d.durationSec || 0;
          d.updatedAt = Date.now();
          rt.isBuffering = false;
          rt.statusText = '';
        }
        emitState();
        notify(true, idx);
      });
      audio.addEventListener('error', function () {
        if (destroyed || rt.localAudioEl !== audio) return;
        if (!isObjectUrl && /^https?:\/\//i.test(src)) {
          var resumePlay = Boolean(state.decks[idx].playing || rt.streamAutoPlayPending);
          rt.streamAutoPlayPending = false;
          teardownDeckStream(idx);
          startRemoteDirectDeck(idx, src, title, resumePlay);
          return;
        }
        rt.streamAutoPlayPending = false;
        rt.isBuffering = false;
        rt.statusText = '';
        rt.errorText = 'Could not decode this audio file. Try MP3, OGG, or WAV.';
        state.decks[idx].playing = false;
        emitState();
        notify(true, idx);
      });

      syncCallsToAllRemotePeers();
      if (autoPlay) {
        scheduleStreamFadeIn(idx);
        audio.play().then(function () {
          if (destroyed || rt.localAudioEl !== audio) return;
          rt.streamAutoPlayPending = false;
          rt.isBuffering = false;
          rt.statusText = '';
          rt.autoplayBlocked = false;
          emitState();
          notify(false, idx);
        }).catch(function () {
          if (destroyed || rt.localAudioEl !== audio) return;
          if (audio.error) return;
          rt.streamAutoPlayPending = false;
          rt.autoplayBlocked = true;
          rt.isBuffering = false;
          rt.statusText = 'Paused';
          state.decks[idx].playing = false;
          emitState();
          notify(false, idx);
        });
      } else {
        emitState();
        notify(false, idx);
      }
    }

    /* ---- Public API ---- */
    function loadUrl(deckIdx, rawUrl, autoPlay) {
      if (!isDm) return;
      var idx = clampDeckIndex(deckIdx);
      var rt = runtimes[idx];
      var deck = state.decks[idx];
      var shouldPlay = autoPlay !== false;
      var trimmed = String(rawUrl || '').trim();
      if (!trimmed) {
        rt.errorText = 'Paste a YouTube link or direct audio URL.';
        notify(true, idx);
        return;
      }
      var ytId = extractYouTubeId(trimmed);
      if (ytId) {
        teardownDeckStream(idx);
        rt.errorText = '';
        rt.isBuffering = shouldPlay;
        rt.statusText = shouldPlay ? 'Buffering...' : '';
        rt.fadeInAt = shouldPlay ? Date.now() : 0;
        rt.isPendingUrl = false;
        deck.sourceType = 'youtube';
        deck.sourceUrl = 'https://www.youtube.com/watch?v=' + ytId;
        deck.youtubeId = ytId;
        deck.title = 'YouTube (' + ytId + ')';
        deck.loop = true; // Default Loop ON for all track sources!
        deck.playing = shouldPlay;
        deck.positionSec = 0;
        deck.durationSec = 0;
        deck.updatedAt = Date.now();
        emitState();
        ensureYouTubeVideo(idx, ytId, shouldPlay);
        notify(false, idx);
        return;
      }
      var safeUrl = sanitizeAudioUrl(trimmed);
      if (!safeUrl) {
        rt.errorText = 'Enter a valid YouTube URL or http(s) direct audio file URL.';
        notify(true, idx);
        return;
      }
      startLocalStreamSource(idx, safeUrl, getUrlTitle(safeUrl), safeUrl, false, shouldPlay);
    }

    function loadLocalFile(deckIdx, file, opts) {
      if (!isDm || !file) return;
      var idx = clampDeckIndex(deckIdx);
      var objUrl = URL.createObjectURL(file);
      startLocalStreamSource(idx, objUrl, getFilenameLabel(file), 'local:' + file.name, true, true, opts);
    }

    function cancelPendingFade(idx) {
      var rt = runtimes[idx];
      if (!rt) return;
      if (rt.fadeOutTimer) {
        clearTimeout(rt.fadeOutTimer);
        rt.fadeOutTimer = null;
      }
      if (rt.ytFadeTimer) {
        clearInterval(rt.ytFadeTimer);
        rt.ytFadeTimer = null;
      }
      if (rt.remoteFadeTimer) {
        clearInterval(rt.remoteFadeTimer);
        rt.remoteFadeTimer = null;
      }
    }

    function fadeOutYtAndThen(idx, durationMs, onDone) {
      var rt = runtimes[idx];
      if (!rt || !rt.ytPlayer) {
        if (onDone) onDone();
        return;
      }
      if (rt.ytFadeTimer) {
        clearInterval(rt.ytFadeTimer);
        rt.ytFadeTimer = null;
      }
      var player = rt.ytPlayer;
      var startVol = rt.ytLastVol > 0 ? rt.ytLastVol : getEffectiveYtVolume(idx);
      if (startVol <= 0) {
        if (onDone) onDone();
        return;
      }
      var steps = Math.max(2, Math.round(durationMs / 40));
      var step = 0;
      rt.ytFadeTimer = setInterval(function () {
        step += 1;
        var ratio = Math.max(0, 1 - step / steps);
        var v = Math.round(startVol * ratio);
        try {
          player.setVolume(v);
        } catch (e) {}
        if (rt.ytPlayer === player) rt.ytLastVol = v;
        if (step >= steps || destroyed) {
          clearInterval(rt.ytFadeTimer);
          if (rt.ytFadeTimer) rt.ytFadeTimer = null;
          if (onDone) onDone();
        }
      }, 40);
    }

    function fadeOutAndDestroyYtPlayer(ytWrap, ytPlayer, startVol, durationMs) {
      if (!ytPlayer) {
        if (ytWrap && ytWrap.parentNode) {
          try { ytWrap.parentNode.removeChild(ytWrap); } catch (e) {}
        }
        return;
      }
      var v0 = Math.max(0, Math.round(Number(startVol) || 0));
      if (v0 <= 0) {
        try { ytPlayer.stopVideo(); } catch (e) {}
        try { ytPlayer.destroy(); } catch (e) {}
        if (ytWrap && ytWrap.parentNode) {
          try { ytWrap.parentNode.removeChild(ytWrap); } catch (e) {}
        }
        return;
      }
      var steps = Math.max(2, Math.round(durationMs / 40));
      var step = 0;
      var timer = setInterval(function () {
        step += 1;
        var v = Math.round(v0 * Math.max(0, 1 - step / steps));
        try { ytPlayer.setVolume(v); } catch (e) {}
        if (step >= steps || destroyed) {
          clearInterval(timer);
          try { ytPlayer.stopVideo(); } catch (e) {}
          try { ytPlayer.destroy(); } catch (e) {}
          if (ytWrap && ytWrap.parentNode) {
            try { ytWrap.parentNode.removeChild(ytWrap); } catch (e) {}
          }
        }
      }, 40);
    }

    function fadeOutAndTearDownStreamBranch(audio, sourceNode, deckGain, fadeGain, objectUrl, durationMs) {
      activeBgFadeOuts += 1;
      if (fadeGain && audioCtx) {
        var now = audioCtx.currentTime;
        var dur = Math.max(0.08, (durationMs || ACTION_FADE_MS) / 1000);
        try {
          fadeGain.gain.cancelScheduledValues(now);
          fadeGain.gain.setValueAtTime(Math.max(0.0001, fadeGain.gain.value), now);
          fadeGain.gain.linearRampToValueAtTime(0.0001, now + dur);
        } catch (e) {}
      }
      setTimeout(function () {
        if (audio) {
          try { audio.pause(); } catch (e) {}
          try { audio.src = ''; } catch (e) {}
        }
        if (sourceNode) {
          try { sourceNode.disconnect(); } catch (e) {}
        }
        if (deckGain) {
          try { deckGain.disconnect(); } catch (e) {}
        }
        if (fadeGain) {
          try { fadeGain.disconnect(); } catch (e) {}
        }
        if (objectUrl) {
          try { URL.revokeObjectURL(objectUrl); } catch (e) {}
        }
        activeBgFadeOuts = Math.max(0, activeBgFadeOuts - 1);
        if (!hasAnyStreamDeck() && activeBgFadeOuts === 0) {
          closeAllMediaCalls();
        }
      }, durationMs || ACTION_FADE_MS);
    }

    function play(deckIdx) {
      var idx = clampDeckIndex(deckIdx);
      var deck = state.decks[idx];
      var rt = runtimes[idx];
      if (!isDm || deck.sourceType === 'none') return;
      cancelPendingFade(idx);
      if (deck.durationSec > 0 && deck.positionSec >= deck.durationSec - 0.15) {
        deck.positionSec = 0;
      }
      deck.playing = true;
      deck.updatedAt = Date.now();
      rt.autoplayBlocked = false;
      rt.fadeInAt = Date.now();
      rt.ytLastVol = -1;
      rt.remoteDirectLastVol = -1;
      rt.fadeScheduledForEnd = false;
      if (deck.sourceType === 'youtube') {
        if (rt.ytReady && rt.ytPlayer && rt.ytLoadedId === deck.youtubeId) {
          try { rt.ytPlayer.setVolume(0); } catch (e) {}
        }
        ensureYouTubeVideo(idx, deck.youtubeId, true);
      } else if (deck.sourceType === 'remote') {
        if (deck.sourceUrl) {
          ensureRemoteDirectAudio(idx, deck.sourceUrl, true);
        }
      } else if (deck.sourceType === 'stream') {
        if (!rt.localAudioEl && deck.sourceUrl && deck.sourceUrl.indexOf('http') === 0) {
          startLocalStreamSource(idx, deck.sourceUrl, deck.title || getUrlTitle(deck.sourceUrl), deck.sourceUrl, false, true);
          return;
        }
        if (rt.localAudioEl) {
          if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
          if (deck.positionSec === 0) {
            try { rt.localAudioEl.currentTime = 0; } catch (e) {}
          }
          rt.streamAutoPlayPending = true;
          scheduleStreamFadeIn(idx);
          rt.localAudioEl.play().catch(function () {});
          syncCallsToAllRemotePeers();
        }
      }
      emitState();
      notify(true, idx);
    }

    function pause(deckIdx) {
      var idx = clampDeckIndex(deckIdx);
      var deck = state.decks[idx];
      var rt = runtimes[idx];
      if (!isDm || deck.sourceType === 'none') return;
      cancelPendingFade(idx);
      rt.streamAutoPlayPending = false;
      var pos = getCurrentPosition(idx);
      var wasPlaying = Boolean(deck.playing);
      deck.playing = false;
      deck.positionSec = pos;
      deck.updatedAt = Date.now();
      rt.isBuffering = false;
      rt.statusText = '';
      if (deck.sourceType === 'youtube' && rt.ytReady && rt.ytPlayer) {
        if (wasPlaying) {
          fadeOutYtAndThen(idx, ACTION_FADE_MS, function () {
            if (!state.decks[idx].playing && rt.ytPlayer) {
              try { rt.ytPlayer.pauseVideo(); } catch (e) {}
            }
          });
        } else {
          try { rt.ytPlayer.pauseVideo(); } catch (e) {}
        }
      } else if (deck.sourceType === 'remote' && rt.remoteDirectAudioEl) {
        if (wasPlaying) {
          var rAudioRef = rt.remoteDirectAudioEl;
          fadeOutRemoteDirectAndThen(idx, ACTION_FADE_MS, function () {
            if (!state.decks[idx].playing && rt.remoteDirectAudioEl === rAudioRef) {
              try { rAudioRef.pause(); } catch (e) {}
            }
          });
        } else {
          try { rt.remoteDirectAudioEl.pause(); } catch (e) {}
        }
      } else if (deck.sourceType === 'stream' && rt.localAudioEl) {
        if (wasPlaying && rt.fadeGain && audioCtx) {
          var audioRef = rt.localAudioEl;
          var now = audioCtx.currentTime;
          var dur = ACTION_FADE_MS / 1000;
          try {
            rt.fadeGain.gain.cancelScheduledValues(now);
            rt.fadeGain.gain.setValueAtTime(Math.max(0.0001, rt.fadeGain.gain.value), now);
            rt.fadeGain.gain.linearRampToValueAtTime(0.0001, now + dur);
          } catch (e) {}
          rt.fadeOutTimer = setTimeout(function () {
            rt.fadeOutTimer = null;
            if (!state.decks[idx].playing && rt.localAudioEl === audioRef) {
              try { audioRef.pause(); } catch (e) {}
            }
          }, ACTION_FADE_MS);
        } else {
          try { rt.localAudioEl.pause(); } catch (e) {}
        }
      }
      emitState();
      notify(true, idx);
    }

    function syncPlayingDeckPosition(idx) {
      var d = state.decks[idx];
      var rt = runtimes[idx];
      if (!d || !rt || !d.playing) return;
      var now = Date.now();
      if (d.sourceType === 'youtube' && rt.ytReady && rt.ytPlayer) {
        try {
          d.positionSec = Math.max(0, Number(rt.ytPlayer.getCurrentTime()) || 0);
          d.updatedAt = now;
        } catch (e) {}
      } else if (d.sourceType === 'remote' && rt.remoteDirectAudioEl) {
        d.positionSec = Math.max(0, Number(rt.remoteDirectAudioEl.currentTime) || 0);
        d.updatedAt = now;
      } else if (d.sourceType === 'stream' && rt.localAudioEl) {
        d.positionSec = Math.max(0, Number(rt.localAudioEl.currentTime) || 0);
        d.updatedAt = now;
      }
    }

    function toggleLoop(deckIdx) {
      var idx = clampDeckIndex(deckIdx);
      var deck = state.decks[idx];
      if (!isDm) return;
      deck.loop = !deck.loop;
      syncPlayingDeckPosition(idx);
      emitState();
      notify(true, idx);
    }

    function setLoop(deckIdx, isLoop) {
      var idx = clampDeckIndex(deckIdx);
      var deck = state.decks[idx];
      if (!isDm) return;
      var next = Boolean(isLoop);
      if (deck.loop === next) return;
      deck.loop = next;
      syncPlayingDeckPosition(idx);
      emitState();
      notify(true, idx);
    }

    function seekTo(deckIdx, sec) {
      var idx = clampDeckIndex(deckIdx);
      var deck = state.decks[idx];
      var rt = runtimes[idx];
      if (!isDm || deck.sourceType === 'none') return;
      var dur = Math.max(0, Number(deck.durationSec) || 0);
      var target = Math.max(0, dur > 0 ? Math.min(dur, Number(sec) || 0) : (Number(sec) || 0));
      deck.positionSec = target;
      deck.updatedAt = Date.now();
      rt.fadeScheduledForEnd = false;
      rt.lastSeekAt = Date.now();
      if (deck.sourceType === 'youtube' && rt.ytReady && rt.ytPlayer) {
        try { rt.ytPlayer.seekTo(target, true); } catch (e) {}
        applyYtVolume(idx, true);
      } else if (deck.sourceType === 'remote' && rt.remoteDirectAudioEl) {
        try { rt.remoteDirectAudioEl.currentTime = target; } catch (e) {}
        applyRemoteDirectVolume(idx);
      } else if (deck.sourceType === 'stream' && rt.localAudioEl) {
        try { rt.localAudioEl.currentTime = target; } catch (e) {}
        if (deck.playing) scheduleStreamFadeIn(idx, 0.25);
      }
      emitState();
      notify(true, idx);
    }

    function setDeckVolume(deckIdx, pct, localOnly) {
      var idx = clampDeckIndex(deckIdx);
      var deck = state.decks[idx];
      if (!isDm) return;
      deck.volume = clampVolume(pct);
      if (deck.sourceType === 'youtube') {
        applyYtVolume(idx, true);
      } else if (deck.sourceType === 'remote') {
        applyRemoteDirectVolume(idx);
      } else if (deck.sourceType === 'stream') {
        applyDeckGain(idx);
      }
      if (!localOnly) {
        syncPlayingDeckPosition(idx);
        emitState();
        notify(true, idx);
      }
    }

    function setBitrate(kbps) {
      if (!isDm) return;
      state.bitrateKbps = clampBitrate(kbps);
      if (hasAnyStreamDeck()) {
        updateAllCallBitrates();
      }
      for (var i = 0; i < DECK_COUNT; i++) syncPlayingDeckPosition(i);
      emitState();
      notify(true);
    }

    function stopAndClear(deckIdx) {
      var idx = clampDeckIndex(deckIdx);
      if (!isDm) return;
      var rt = runtimes[idx];
      fadeOutAndReleaseDeckSource(idx, true);

      state.decks[idx] = createEmptyDeck(idx);
      rt.statusText = '';
      rt.isBuffering = false;
      rt.errorText = '';
      rt.autoplayBlocked = false;
      rt.fadeInAt = 0;
      emitState();
      notify(false, idx);
    }

    function setLocalVolume(pct) {
      localVolume = clampVolume(pct);
      saveLocalPrefs(localVolume, localMuted);
      for (var i = 0; i < DECK_COUNT; i++) {
        applyYtVolume(i, true);
        applyRemoteDirectVolume(i);
      }
      applyMonitorGain();
      applyRemoteAudioVolume();
      notify(true);
    }

    function setLocalMuted(next) {
      localMuted = Boolean(next);
      saveLocalPrefs(localVolume, localMuted);
      for (var i = 0; i < DECK_COUNT; i++) {
        applyYtVolume(i, true);
        applyRemoteDirectVolume(i);
      }
      applyMonitorGain();
      applyRemoteAudioVolume();
      notify(true);
    }

    function unlockAudio() {
      var anyUnlocked = false;
      for (var i = 0; i < DECK_COUNT; i++) {
        var d = state.decks[i];
        var rt = runtimes[i];
        var wasBlocked = Boolean(rt.autoplayBlocked);
        rt.autoplayBlocked = false;
        if (d.sourceType === 'youtube' && rt.ytReady && rt.ytPlayer) {
          applyYtVolume(i, true);
          if (d.playing) {
            var ytState = -1;
            try { ytState = rt.ytPlayer.getPlayerState(); } catch (e) {}
            if (wasBlocked || ytState !== 1) {
              anyUnlocked = true;
              if (!rt.fadeInAt) rt.fadeInAt = Date.now();
              try {
                rt.ytPlayer.seekTo(computeEffectivePosition(d), true);
                rt.ytPlayer.playVideo();
              } catch (e) {}
            }
          }
        } else if (d.sourceType === 'remote' && rt.remoteDirectAudioEl && d.playing) {
          applyRemoteDirectVolume(i);
          if (wasBlocked || rt.remoteDirectAudioEl.paused) {
            anyUnlocked = true;
            if (!rt.fadeInAt) rt.fadeInAt = Date.now();
            try {
              var durR = Number.isFinite(rt.remoteDirectAudioEl.duration) ? rt.remoteDirectAudioEl.duration : 0;
              var tPos = computeEffectivePosition(d);
              if (rt.remoteDirectAudioEl.readyState >= 1 && Math.abs((Number(rt.remoteDirectAudioEl.currentTime) || 0) - tPos) > 2.2) {
                rt.remoteDirectAudioEl.currentTime = durR > 0 ? Math.min(durR, tPos) : tPos;
              }
            } catch (e) {}
            rt.remoteDirectAudioEl.play().catch(function () {});
          }
        } else if (d.sourceType === 'stream' && isDm && rt.localAudioEl && d.playing) {
          if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
          if (wasBlocked || rt.localAudioEl.paused) {
            anyUnlocked = true;
            rt.localAudioEl.play().catch(function () {});
          }
        }
      }
      if (!isDm && remoteAudioEl) {
        applyRemoteAudioVolume();
        if (remoteAudioEl.paused) {
          anyUnlocked = true;
          remoteAudioEl.play().catch(function () {});
        }
      }
      if (anyUnlocked) notify(true);
    }

    function applyRemoteState(nextAmb) {
      if (!nextAmb || typeof nextAmb !== 'object') return;
      var normalized = normalizeAmbienceState(nextAmb);
      var prevDecks = state.decks;
      state.bitrateKbps = normalized.bitrateKbps;
      if (!isDm && Array.isArray(normalized.tabs)) {
        state.tabs = normalized.tabs;
      }

      var structuralChange = false;
      for (var i = 0; i < DECK_COUNT; i++) {
        var prev = prevDecks[i];
        var next = normalized.decks[i];
        var rt = runtimes[i];
        var srcChanged = prev.sourceType !== next.sourceType || prev.youtubeId !== next.youtubeId || prev.sourceUrl !== next.sourceUrl;
        if (srcChanged) structuralChange = true;
        if (!prev.playing && next.playing) {
          rt.fadeInAt = Date.now();
        }
        state.decks[i] = next;

        if (isDm) {
          // If a map .txt was loaded on the DM with a new remote track URL, prepare it cleanly without interrupting unchanged local streams.
          if (srcChanged) {
            if (next.sourceType === 'youtube' && next.youtubeId) {
              destroyRemoteDirectAudio(i);
              teardownDeckStream(i);
              if (next.playing) ensureYouTubeVideo(i, next.youtubeId, true);
            } else if (next.sourceType === 'remote' && next.sourceUrl) {
              destroyYtPlayer(i);
              teardownDeckStream(i);
              ensureRemoteDirectAudio(i, next.sourceUrl, Boolean(next.playing));
            } else if (next.sourceType === 'stream' && next.sourceUrl && next.sourceUrl.indexOf('http') === 0) {
              if (!rt.localAudioEl) {
                destroyYtPlayer(i);
                destroyRemoteDirectAudio(i);
                startLocalStreamSource(i, next.sourceUrl, next.title || getUrlTitle(next.sourceUrl), next.sourceUrl, false, Boolean(next.playing));
              }
            } else if (next.sourceType === 'none') {
              destroyYtPlayer(i);
              destroyRemoteDirectAudio(i);
              teardownDeckStream(i);
            }
          }
          continue;
        }

        // Player side sync
        if (next.sourceType === 'youtube' && next.youtubeId) {
          destroyRemoteDirectAudio(i);
          var livePos = computeEffectivePosition(prev);
          if (rt.ytReady && rt.ytPlayer && rt.ytLoadedId === next.youtubeId) {
            try { livePos = Math.max(0, Number(rt.ytPlayer.getCurrentTime()) || 0); } catch (e) {}
          }
          var posDelta = Math.abs(livePos - computeEffectivePosition(next));
          if (!srcChanged && prev.playing === next.playing && posDelta <= 2.2 && rt.ytReady && rt.ytPlayer && rt.ytLoadedId === next.youtubeId) {
            applyYtVolume(i, true);
          } else {
            ensureYouTubeVideo(i, next.youtubeId, next.playing);
          }
        } else if (next.sourceType === 'remote' && next.sourceUrl) {
          if (prev.sourceType === 'youtube') destroyYtPlayer(i);
          var rLivePos = computeEffectivePosition(prev);
          if (rt.remoteDirectAudioEl && rt.remoteDirectLoadedUrl === next.sourceUrl) {
            rLivePos = Math.max(0, Number(rt.remoteDirectAudioEl.currentTime) || 0);
          }
          var rPosDelta = Math.abs(rLivePos - computeEffectivePosition(next));
          if (!srcChanged && prev.playing === next.playing && rPosDelta <= 2.2 && rt.remoteDirectAudioEl && rt.remoteDirectLoadedUrl === next.sourceUrl) {
            applyRemoteDirectVolume(i);
          } else {
            ensureRemoteDirectAudio(i, next.sourceUrl, next.playing);
          }
        } else {
          if (prev.sourceType === 'youtube') {
            if (prev.playing && rt.ytReady && rt.ytPlayer) {
              var oldPWrap = rt.ytWrap;
              var oldPPlayer = rt.ytPlayer;
              var oldPVol = rt.ytLastVol > 0 ? rt.ytLastVol : getEffectiveYtVolume(i);
              rt.ytLoadSeq += 1;
              rt.ytWrap = null;
              rt.ytHost = null;
              rt.ytPlayer = null;
              rt.ytReady = false;
              rt.ytLoadedId = '';
              rt.ytLastVol = -1;
              fadeOutAndDestroyYtPlayer(oldPWrap, oldPPlayer, oldPVol, ACTION_FADE_MS);
            } else {
              destroyYtPlayer(i);
            }
          }
          if (prev.sourceType === 'remote') {
            if (prev.playing && rt.remoteDirectAudioEl) {
              var oldRel = rt.remoteDirectAudioEl;
              rt.remoteDirectAudioEl = null;
              rt.remoteDirectLoadedUrl = '';
              rt.remoteDirectLastVol = -1;
              fadeOutAndDestroyRemoteDirect(oldRel, ACTION_FADE_MS);
            } else {
              destroyRemoteDirectAudio(i);
            }
          }
          if (next.sourceType !== 'stream') {
            rt.isBuffering = false;
            rt.statusText = '';
            rt.errorText = '';
            if (next.sourceType === 'none') rt.autoplayBlocked = false;
          }
        }
      }

      if (!isDm) {
        if (!hasAnyStreamDeck()) {
          teardownRemoteAudio();
        } else {
          applyRemoteAudioVolume();
        }
      }

      notify(!structuralChange);
    }

    function getCurrentPosition(deckIdx) {
      var idx = clampDeckIndex(deckIdx);
      var deck = state.decks[idx];
      var rt = runtimes[idx];
      if (!deck || !rt) return 0;
      if (deck.sourceType === 'youtube' && rt.ytReady && rt.ytPlayer) {
        try {
          return Math.max(0, Number(rt.ytPlayer.getCurrentTime()) || 0);
        } catch (e) {}
      }
      if (deck.sourceType === 'remote' && isDm && rt.remoteDirectAudioEl) {
        return Math.max(0, Number(rt.remoteDirectAudioEl.currentTime) || 0);
      }
      if (deck.sourceType === 'stream' && isDm && rt.localAudioEl) {
        return Math.max(0, Number(rt.localAudioEl.currentTime) || 0);
      }
      return computeEffectivePosition(deck);
    }

    function destroy() {
      destroyed = true;
      if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
      if (unsubMediaPeers) { unsubMediaPeers(); unsubMediaPeers = null; }
      if (unsubIncomingCall) { unsubIncomingCall(); unsubIncomingCall = null; }
      for (var i = 0; i < DECK_COUNT; i++) {
        cancelPendingFade(i);
        destroyYtPlayer(i);
        destroyRemoteDirectAudio(i);
        teardownDeckStream(i);
      }
      for (var j = 0; j < TAB_DECK_COUNT; j++) {
        teardownTabStream(j, true);
      }
      closeAllMediaCalls();
      teardownRemoteAudio();
      if (audioCtx) {
        try { audioCtx.close(); } catch (e) {}
        audioCtx = null;
      }
    }

    return {
      loadUrl: loadUrl,
      loadLocalFile: loadLocalFile,
      play: play,
      pause: pause,
      toggleLoop: toggleLoop,
      setLoop: setLoop,
      seekTo: seekTo,
      setDeckVolume: setDeckVolume,
      setBitrate: setBitrate,
      stopAndClear: stopAndClear,
      bindTabStream: bindTabStream,
      playTab: playTab,
      pauseTab: pauseTab,
      toggleTabPlay: toggleTabPlay,
      setTabVolume: setTabVolume,
      clearTabStream: clearTabStream,
      setLocalVolume: setLocalVolume,
      setLocalMuted: setLocalMuted,
      unlockAudio: unlockAudio,
      applyRemoteState: applyRemoteState,
      getCurrentPosition: getCurrentPosition,
      getSnapshot: getSnapshot,
      destroy: destroy,
    };
  }

  global.VTT_AMBIENCE = {
    DECK_COUNT: DECK_COUNT,
    TAB_DECK_COUNT: TAB_DECK_COUNT,
    FADE_IN_SEC: FADE_IN_SEC,
    FADE_OUT_SEC: FADE_OUT_SEC,
    ACTION_FADE_MS: ACTION_FADE_MS,
    extractYouTubeId: extractYouTubeId,
    sanitizeAudioUrl: sanitizeAudioUrl,
    clampBitrate: clampBitrate,
    clampVolume: clampVolume,
    clampDeckIndex: clampDeckIndex,
    formatTime: formatTime,
    computeEffectivePosition: computeEffectivePosition,
    computeFadeMultiplier: computeFadeMultiplier,
    applyOpusBitrateSdp: applyOpusBitrateSdp,
    createEmptyDeck: createEmptyDeck,
    createEmptyTabDeck: createEmptyTabDeck,
    createDefaultState: createDefaultState,
    normalizeDeck: normalizeDeck,
    normalizeTabDeck: normalizeTabDeck,
    normalizeAmbienceState: normalizeAmbienceState,
    createController: createController,
  };
})(window);
