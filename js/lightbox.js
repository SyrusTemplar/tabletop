/* Full-screen Lightbox for Images (zoom/pan) and PDFs (page-turn animation) with optional DM sync control */
(function (global) {
  var PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  var PDFJS_WORKER_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  var pdfJsPromise = null;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isSafeMediaUrl(raw) {
    var u = String(raw || '').trim();
    if (!u) return false;
    if (/^(javascript|vbscript):/i.test(u)) return false;
    if (/^data:text\/html/i.test(u)) return false;
    if (/^(https?:|blob:|file:)/i.test(u)) return true;
    if (/^data:image\/(png|jpe?g|webp|gif|avif|bmp|svg\+xml);base64,/i.test(u)) return true;
    if (/^data:application\/pdf;base64,/i.test(u)) return true;
    if (/^\.{0,2}\/[^\\]/.test(u)) return true;
    return false;
  }

  function stripQueryHash(url) {
    return String(url || '').split('#')[0].split('?')[0];
  }

  function detectMediaKind(url, hintType, filename) {
    var hint = String(hintType || '').toLowerCase();
    if (hint === 'pdf' || hint === 'image') return hint;
    var u = String(url || '').trim();
    var fn = String(filename || '').trim().toLowerCase();
    if (/^data:application\/pdf/i.test(u)) return 'pdf';
    if (/^data:image\//i.test(u)) return 'image';
    var cleanUrl = stripQueryHash(u).replace(/:(?:large|orig|medium|small|thumb)$/i, '').toLowerCase();
    if (/\.pdf$/.test(cleanUrl) || /\.pdf$/.test(fn)) return 'pdf';
    if (/\.(png|jpe?g|webp|gif|avif|bmp|svg|jfif|tiff?|heic|ico)$/.test(cleanUrl) || /\.(png|jpe?g|webp|gif|avif|bmp|svg|jfif|tiff?|heic|ico)$/.test(fn)) {
      return 'image';
    }
    var fullLower = u.toLowerCase();
    if (/[?&](?:format|fm|ext)=(?:png|jpe?g|webp|gif|avif|bmp|svg|jfif)\b/i.test(fullLower) ||
        /[?&](?:mime|type|content-type)=image(?:%2f|\/)/i.test(fullLower) ||
        /[?&][^#]*\.(?:png|jpe?g|webp|gif|avif|bmp|svg)(?:[&#]|$)/i.test(fullLower)) {
      return 'image';
    }
    if (/[?&](?:format|fm|ext)=pdf\b/i.test(fullLower) ||
        /[?&](?:mime|type|content-type)=application(?:%2f|\/)pdf\b/i.test(fullLower) ||
        /[?&][^#]*\.pdf(?:[&#]|$)/i.test(fullLower)) {
      return 'pdf';
    }
    if (/^https?:\/\/(?:lh[3-6]\.googleusercontent\.com\/|images\.unsplash\.com\/photo-|pbs\.twimg\.com\/media\/|drive\.google\.com\/thumbnail)/i.test(u)) {
      return 'image';
    }
    return '';
  }

  function extractFilenameFromUrl(url) {
    var u = String(url || '').trim();
    if (!u) return 'file';
    if (/^data:application\/pdf/i.test(u)) return 'document.pdf';
    if (/^data:image\/([a-z0-9+]+)/i.test(u)) {
      var ext = RegExp.$1.toLowerCase().replace('jpeg', 'jpg').replace('svg+xml', 'svg');
      return 'image.' + ext;
    }
    try {
      var baseHref = (typeof window !== 'undefined' && window.location && window.location.href) ? window.location.href : 'https://example.invalid/';
      var parsed = new URL(u, baseHref);
      var parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length) {
        return decodeURIComponent(parts[parts.length - 1]);
      }
    } catch (e) {}
    var clean = stripQueryHash(u);
    var segs = clean.split(/[\\/]/).filter(Boolean);
    if (!segs.length) return 'file';
    try { return decodeURIComponent(segs[segs.length - 1]); } catch (e) { return segs[segs.length - 1]; }
  }

  function ensurePdfJs() {
    if (global.pdfjsLib && typeof global.pdfjsLib.getDocument === 'function') {
      return Promise.resolve(global.pdfjsLib);
    }
    if (pdfJsPromise) return pdfJsPromise;
    pdfJsPromise = new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[data-vtt-pdfjs="1"]');
      if (existing) {
        existing.addEventListener('load', function () {
          if (global.pdfjsLib) {
            global.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
            resolve(global.pdfjsLib);
          } else {
            reject(new Error('PDF viewer unavailable'));
          }
        });
        existing.addEventListener('error', function () {
          reject(new Error('Could not load PDF viewer'));
        });
        return;
      }
      var s = document.createElement('script');
      s.src = PDFJS_CDN;
      s.async = true;
      s.setAttribute('data-vtt-pdfjs', '1');
      s.onload = function () {
        if (global.pdfjsLib && typeof global.pdfjsLib.getDocument === 'function') {
          try {
            global.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
          } catch (e) {}
          resolve(global.pdfjsLib);
        } else {
          reject(new Error('PDF viewer unavailable'));
        }
      };
      s.onerror = function () {
        pdfJsPromise = null;
        reject(new Error('Could not load PDF viewer'));
      };
      document.head.appendChild(s);
    });
    return pdfJsPromise;
  }

  function clamp(num, min, max, fallback) {
    var n = Number(num);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function dataUrlToUint8Array(dataUrl) {
    var commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return null;
    var base64 = dataUrl.slice(commaIdx + 1);
    var binary = atob(base64);
    var len = binary.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function createLightboxController(options) {
    var opts = options || {};
    var onControlChange = typeof opts.onControlChange === 'function' ? opts.onControlChange : null;
    var onDmClose = typeof opts.onDmClose === 'function' ? opts.onDmClose : null;

    var rootEl = null;
    var isOpen = false;
    var closeTimer = null;
    var controlThrottleTimer = null;
    var pendingControlSend = false;

    var cur = {
      id: '',
      title: '',
      mediaType: 'image',
      url: '',
      controlledByDm: false,
      isController: true, // true when local user can manipulate view
      zoom: 1,
      panX: 0,
      panY: 0,
      page: 1,
      totalPages: 1,
      turnDir: 0,
    };

    var dragging = false;
    var dragStartX = 0;
    var dragStartY = 0;
    var panStartX = 0;
    var panStartY = 0;

    // PDF.js state
    var pdfDoc = null;
    var pdfRenderTask = null;
    var pdfLoadToken = 0;
    var pdfFallbackMode = false;
    var isFlipping = false;

    function canControl() {
      return !cur.controlledByDm || cur.isController;
    }

    function scheduleControlEmit(immediate) {
      if (!cur.controlledByDm || !cur.isController || !onControlChange) return;
      var sendNow = function () {
        controlThrottleTimer = null;
        pendingControlSend = false;
        onControlChange({
          id: cur.id,
          zoom: Number(cur.zoom.toFixed(3)),
          panX: Math.round(cur.panX * 10) / 10,
          panY: Math.round(cur.panY * 10) / 10,
          page: cur.page,
          totalPages: cur.totalPages,
          turnDir: cur.turnDir,
        });
      };
      if (immediate) {
        if (controlThrottleTimer) {
          clearTimeout(controlThrottleTimer);
          controlThrottleTimer = null;
        }
        sendNow();
        return;
      }
      pendingControlSend = true;
      if (!controlThrottleTimer) {
        controlThrottleTimer = setTimeout(function () {
          if (pendingControlSend) sendNow();
        }, 45);
      }
    }

    function destroyPdfDoc() {
      pdfLoadToken++;
      if (pdfRenderTask && typeof pdfRenderTask.cancel === 'function') {
        try { pdfRenderTask.cancel(); } catch (e) {}
      }
      pdfRenderTask = null;
      if (pdfDoc && typeof pdfDoc.destroy === 'function') {
        try { pdfDoc.destroy(); } catch (e) {}
      }
      pdfDoc = null;
      pdfFallbackMode = false;
    }

    function getEl(id) {
      return rootEl ? rootEl.querySelector('#' + id) : null;
    }

    function applyTransformToDom() {
      var imgEl = getEl('vtt-lb-img');
      var zoomValEl = getEl('vtt-lb-zoom-val');
      var resetBtn = getEl('vtt-lb-reset');
      if (zoomValEl) zoomValEl.textContent = Math.round(cur.zoom * 100) + '%';
      if (resetBtn) resetBtn.disabled = !canControl() || (Math.abs(cur.zoom - 1) < 0.01 && Math.abs(cur.panX) < 1 && Math.abs(cur.panY) < 1);
      if (imgEl) {
        imgEl.style.transform = 'translate3d(' + cur.panX + 'px, ' + cur.panY + 'px, 0) scale(' + cur.zoom + ')';
      }
      var pdfCanvasWrap = getEl('vtt-lb-pdf-sheet');
      if (pdfCanvasWrap && cur.mediaType === 'pdf' && !pdfFallbackMode) {
        pdfCanvasWrap.style.transform = 'translate3d(' + cur.panX + 'px, ' + cur.panY + 'px, 0) scale(' + cur.zoom + ')';
      }
    }

    function syncControlBar() {
      var editable = canControl();
      var prevBtn = getEl('vtt-lb-prev');
      var nextBtn = getEl('vtt-lb-next');
      var zoomInBtn = getEl('vtt-lb-zoom-in');
      var zoomOutBtn = getEl('vtt-lb-zoom-out');
      var resetBtn = getEl('vtt-lb-reset');
      var closeBtn = getEl('vtt-lb-close');
      var pageLabel = getEl('vtt-lb-page-label');
      var statusEl = getEl('vtt-lb-status');

      if (prevBtn) prevBtn.disabled = !editable || cur.page <= 1;
      if (nextBtn) nextBtn.disabled = !editable || (pdfFallbackMode ? false : cur.page >= cur.totalPages);
      if (zoomInBtn) zoomInBtn.disabled = !editable || cur.zoom >= 6;
      if (zoomOutBtn) zoomOutBtn.disabled = !editable || cur.zoom <= 0.4;
      if (resetBtn) resetBtn.disabled = !editable || (Math.abs(cur.zoom - 1) < 0.01 && Math.abs(cur.panX) < 1 && Math.abs(cur.panY) < 1);
      if (closeBtn) {
        closeBtn.classList.toggle('hidden', cur.controlledByDm && !cur.isController);
      }
      if (pageLabel) {
        pageLabel.textContent = pdfFallbackMode
          ? ('Page ' + cur.page)
          : (cur.page + ' / ' + Math.max(1, cur.totalPages));
      }
      if (statusEl) {
        if (cur.controlledByDm && cur.isController) {
          statusEl.textContent = 'Shared · You control all players';
          statusEl.classList.remove('hidden');
        } else if (cur.controlledByDm && !cur.isController) {
          statusEl.textContent = 'Controlled by DM';
          statusEl.classList.remove('hidden');
        } else {
          statusEl.classList.add('hidden');
        }
      }
      if (rootEl) {
        rootEl.classList.toggle('is-readonly', !editable);
      }
    }

    function animatePdfTurn(direction, renderFn) {
      var sheet = getEl('vtt-lb-pdf-sheet');
      if (!sheet || !direction) {
        renderFn();
        return;
      }
      if (isFlipping) {
        renderFn();
        return;
      }
      isFlipping = true;
      var outClass = direction > 0 ? 'is-turning-out-next' : 'is-turning-out-prev';
      var inClass = direction > 0 ? 'is-turning-in-next' : 'is-turning-in-prev';
      sheet.classList.remove('is-turning-out-next', 'is-turning-out-prev', 'is-turning-in-next', 'is-turning-in-prev');
      sheet.classList.add(outClass);
      setTimeout(function () {
        Promise.resolve(renderFn()).finally(function () {
          if (!sheet) { isFlipping = false; return; }
          sheet.classList.remove(outClass);
          sheet.classList.add(inClass);
          void sheet.offsetWidth;
          requestAnimationFrame(function () {
            sheet.classList.remove(inClass);
            setTimeout(function () { isFlipping = false; }, 260);
          });
        });
      }, 170);
    }

    function renderPdfPage(pageNum) {
      var canvas = getEl('vtt-lb-pdf-canvas');
      var loading = getEl('vtt-lb-loading');
      var fallbackFrame = getEl('vtt-lb-pdf-frame');
      if (pdfFallbackMode) {
        if (fallbackFrame) {
          var baseUrl = stripQueryHash(cur.url);
          var targetSrc = /^data:/i.test(cur.url) ? cur.url : (baseUrl + '#page=' + pageNum + '&toolbar=0&navpanes=0');
          if (fallbackFrame.getAttribute('src') !== targetSrc) {
            fallbackFrame.setAttribute('src', targetSrc);
          }
        }
        syncControlBar();
        return Promise.resolve();
      }
      if (!pdfDoc || !canvas) return Promise.resolve();

      var safePage = Math.max(1, Math.min(pdfDoc.numPages, Math.round(pageNum)));
      cur.page = safePage;
      cur.totalPages = pdfDoc.numPages;
      syncControlBar();

      if (pdfRenderTask && typeof pdfRenderTask.cancel === 'function') {
        try { pdfRenderTask.cancel(); } catch (e) {}
        pdfRenderTask = null;
      }

      var token = pdfLoadToken;
      return pdfDoc.getPage(safePage).then(function (page) {
        if (token !== pdfLoadToken || !isOpen) return;
        var stage = getEl('vtt-lb-stage');
        var maxW = Math.max(280, ((stage && stage.clientWidth) || window.innerWidth) - 28);
        var maxH = Math.max(240, ((stage && stage.clientHeight) || window.innerHeight) - 28);
        var unscaled = page.getViewport({ scale: 1 });
        var fitScale = Math.min(maxW / unscaled.width, maxH / unscaled.height, 2.2);
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var viewport = page.getViewport({ scale: Math.max(0.5, fitScale) });
        canvas.width = Math.round(viewport.width * dpr);
        canvas.height = Math.round(viewport.height * dpr);
        canvas.style.width = Math.round(viewport.width) + 'px';
        canvas.style.height = Math.round(viewport.height) + 'px';
        var ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        pdfRenderTask = page.render({ canvasContext: ctx, viewport: viewport });
        return pdfRenderTask.promise.then(function () {
          if (token === pdfLoadToken) {
            pdfRenderTask = null;
            if (loading) loading.classList.add('hidden');
            applyTransformToDom();
            syncControlBar();
          }
        }).catch(function () {});
      }).catch(function () {});
    }

    function activatePdfFallback() {
      pdfFallbackMode = true;
      var loading = getEl('vtt-lb-loading');
      var sheet = getEl('vtt-lb-pdf-sheet');
      var frame = getEl('vtt-lb-pdf-frame');
      if (loading) loading.classList.add('hidden');
      if (sheet) sheet.classList.add('hidden');
      if (frame) {
        frame.classList.remove('hidden');
        var baseUrl = stripQueryHash(cur.url);
        frame.setAttribute('src', /^data:/i.test(cur.url) ? cur.url : (baseUrl + '#page=' + cur.page + '&toolbar=0&navpanes=0'));
      }
      syncControlBar();
    }

    function loadPdfSource() {
      destroyPdfDoc();
      var token = pdfLoadToken;
      var loading = getEl('vtt-lb-loading');
      if (loading) {
        loading.textContent = 'Loading PDF...';
        loading.classList.remove('hidden');
      }
      ensurePdfJs().then(function (pdfjs) {
        if (token !== pdfLoadToken || !isOpen) return;
        var sourceParam = cur.url;
        if (/^data:application\/pdf;base64,/i.test(cur.url)) {
          var bytes = dataUrlToUint8Array(cur.url);
          if (bytes) sourceParam = { data: bytes };
        }
        return pdfjs.getDocument(sourceParam).promise.then(function (doc) {
          if (token !== pdfLoadToken || !isOpen) {
            try { doc.destroy(); } catch (e) {}
            return;
          }
          pdfDoc = doc;
          cur.totalPages = doc.numPages || 1;
          cur.page = Math.max(1, Math.min(cur.totalPages, cur.page || 1));
          return renderPdfPage(cur.page);
        });
      }).catch(function () {
        if (token === pdfLoadToken && isOpen) {
          activatePdfFallback();
        }
      });
    }

    function setZoom(nextZoom, anchorClientX, anchorClientY, emitImmediate) {
      if (!canControl()) return;
      var clamped = clamp(nextZoom, 0.4, 6, cur.zoom);
      if (Math.abs(clamped - cur.zoom) < 0.001) return;
      var stage = getEl('vtt-lb-stage');
      if (stage && Number.isFinite(anchorClientX) && Number.isFinite(anchorClientY)) {
        var rect = stage.getBoundingClientRect();
        var cx = anchorClientX - (rect.left + rect.width / 2);
        var cy = anchorClientY - (rect.top + rect.height / 2);
        var ratio = clamped / cur.zoom;
        cur.panX = cx - (cx - cur.panX) * ratio;
        cur.panY = cy - (cy - cur.panY) * ratio;
      }
      cur.zoom = clamped;
      cur.turnDir = 0;
      applyTransformToDom();
      syncControlBar();
      scheduleControlEmit(Boolean(emitImmediate));
    }

    function resetView() {
      if (!canControl()) return;
      cur.zoom = 1;
      cur.panX = 0;
      cur.panY = 0;
      cur.turnDir = 0;
      applyTransformToDom();
      syncControlBar();
      scheduleControlEmit(true);
    }

    function goToPage(nextPage, direction) {
      if (!canControl() || cur.mediaType !== 'pdf') return;
      var maxPage = pdfFallbackMode ? 9999 : Math.max(1, cur.totalPages);
      var target = Math.max(1, Math.min(maxPage, Math.round(nextPage)));
      if (target === cur.page) return;
      var dir = direction || (target > cur.page ? 1 : -1);
      cur.page = target;
      cur.turnDir = dir;
      cur.zoom = 1;
      cur.panX = 0;
      cur.panY = 0;
      applyTransformToDom();
      animatePdfTurn(dir, function () {
        return renderPdfPage(target);
      });
      syncControlBar();
      scheduleControlEmit(true);
    }

    function onKeyDown(e) {
      if (!isOpen) return;
      if (!canControl()) return;
      if (cur.mediaType === 'pdf') {
        if (e.key === 'ArrowRight' || e.key === 'PageDown') {
          e.preventDefault();
          goToPage(cur.page + 1, 1);
          return;
        }
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          goToPage(cur.page - 1, -1);
          return;
        }
      }
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom(cur.zoom * 1.2, NaN, NaN, true);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        setZoom(cur.zoom / 1.2, NaN, NaN, true);
      } else if (e.key === '0') {
        e.preventDefault();
        resetView();
      }
    }

    function buildDom() {
      if (rootEl) return rootEl;
      var el = document.createElement('div');
      el.id = 'vtt-lightbox-root';
      el.className = 'vtt-lightbox-backdrop hidden';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.innerHTML =
        '<div class="vtt-lightbox-topbar">' +
        '  <div class="vtt-lightbox-title-wrap">' +
        '    <button id="vtt-lb-desc" type="button" class="btn sm surface vtt-lightbox-static-btn vtt-lightbox-desc-btn" tabindex="-1" aria-disabled="true">' +
        '      <span id="vtt-lb-kind" class="vtt-lightbox-kind">Image: </span>' +
        '      <span id="vtt-lb-title" class="vtt-lightbox-title"></span>' +
        '    </button>' +
        '    <span id="vtt-lb-status" class="vtt-lightbox-status hidden"></span>' +
        '  </div>' +
        '  <div class="vtt-lightbox-controls">' +
        '    <div id="vtt-lb-pdf-nav" class="vtt-lightbox-pdf-nav hidden">' +
        '      <button id="vtt-lb-prev" type="button" class="btn sm surface" title="Previous page (←)">&larr;</button>' +
        '      <span id="vtt-lb-page-label" class="vtt-lightbox-page-label font-mono">1 / 1</span>' +
        '      <button id="vtt-lb-next" type="button" class="btn sm surface" title="Next page (→)">&rarr;</button>' +
        '    </div>' +
        '    <div class="vtt-lightbox-zoom-nav">' +
        '      <button id="vtt-lb-zoom-out" type="button" class="btn sm surface" title="Zoom out (-)">&minus;</button>' +
        '      <button id="vtt-lb-zoom-val" type="button" class="btn sm surface vtt-lightbox-static-btn vtt-lightbox-zoom-val font-mono" tabindex="-1" aria-disabled="true">100%</button>' +
        '      <button id="vtt-lb-zoom-in" type="button" class="btn sm surface" title="Zoom in (+)">+</button>' +
        '      <button id="vtt-lb-reset" type="button" class="btn sm surface" title="Reset view (0)">Reset</button>' +
        '    </div>' +
        '    <button id="vtt-lb-close" type="button" class="btn sm surface vtt-lightbox-close" title="Close" aria-label="Close lightbox">&times;</button>' +
        '  </div>' +
        '</div>' +
        '<div id="vtt-lb-stage" class="vtt-lightbox-stage">' +
        '  <div id="vtt-lb-loading" class="vtt-lightbox-loading hidden">Loading...</div>' +
        '  <img id="vtt-lb-img" class="vtt-lightbox-img hidden" alt="" draggable="false" referrerpolicy="no-referrer" />' +
        '  <div id="vtt-lb-pdf-sheet" class="vtt-lightbox-pdf-sheet hidden">' +
        '    <canvas id="vtt-lb-pdf-canvas" class="vtt-lightbox-pdf-canvas"></canvas>' +
        '  </div>' +
        '  <iframe id="vtt-lb-pdf-frame" class="vtt-lightbox-pdf-frame hidden" title="PDF Preview"></iframe>' +
        '</div>';

      document.body.appendChild(el);
      rootEl = el;

      var stage = getEl('vtt-lb-stage');
      var imgEl = getEl('vtt-lb-img');

      getEl('vtt-lb-close').addEventListener('click', function () {
        if (canControl()) close(true);
      });
      getEl('vtt-lb-zoom-in').addEventListener('click', function () {
        setZoom(cur.zoom * 1.25, NaN, NaN, true);
      });
      getEl('vtt-lb-zoom-out').addEventListener('click', function () {
        setZoom(cur.zoom / 1.25, NaN, NaN, true);
      });
      getEl('vtt-lb-reset').addEventListener('click', resetView);
      getEl('vtt-lb-prev').addEventListener('click', function () {
        goToPage(cur.page - 1, -1);
      });
      getEl('vtt-lb-next').addEventListener('click', function () {
        goToPage(cur.page + 1, 1);
      });

      // Mouse wheel zoom
      stage.addEventListener('wheel', function (e) {
        if (!isOpen || !canControl()) return;
        if (cur.mediaType === 'pdf' && pdfFallbackMode) return;
        e.preventDefault();
        var factor = e.deltaY < 0 ? 1.14 : (1 / 1.14);
        setZoom(cur.zoom * factor, e.clientX, e.clientY, false);
      }, { passive: false });

      // Double-click toggles quick zoom / reset for images
      if (imgEl) {
        imgEl.addEventListener('dblclick', function (e) {
          if (!canControl()) return;
          e.preventDefault();
          if (Math.abs(cur.zoom - 1) > 0.1) {
            resetView();
          } else {
            setZoom(2.2, e.clientX, e.clientY, true);
          }
        });
      }

      // Pointer drag pan
      stage.addEventListener('pointerdown', function (e) {
        if (!isOpen || !canControl() || e.button !== 0) return;
        if (cur.mediaType === 'pdf' && pdfFallbackMode) return;
        if (e.target === stage) return;
        dragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        panStartX = cur.panX;
        panStartY = cur.panY;
        stage.classList.add('is-dragging');
        if (typeof stage.setPointerCapture === 'function') {
          try { stage.setPointerCapture(e.pointerId); } catch (err) {}
        }
      });
      stage.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        var dx = e.clientX - dragStartX;
        var dy = e.clientY - dragStartY;
        cur.panX = panStartX + dx;
        cur.panY = panStartY + dy;
        cur.turnDir = 0;
        applyTransformToDom();
        scheduleControlEmit(false);
      });
      var stopDrag = function (e) {
        if (!dragging) return;
        var moved = Math.hypot((e.clientX || dragStartX) - dragStartX, (e.clientY || dragStartY) - dragStartY);
        dragging = false;
        stage.classList.remove('is-dragging');
        if (moved > 3) {
          scheduleControlEmit(true);
        }
      };
      stage.addEventListener('pointerup', stopDrag);
      stage.addEventListener('pointercancel', stopDrag);

      return el;
    }

    function open(payload) {
      if (!payload || !payload.url || !isSafeMediaUrl(payload.url)) return false;
      var mediaType = detectMediaKind(payload.url, payload.mediaType, payload.title);
      if (!mediaType) return false;

      buildDom();
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }

      cur = {
        id: String(payload.id || ('lb_' + Date.now())),
        title: String(payload.title || extractFilenameFromUrl(payload.url)),
        mediaType: mediaType,
        url: String(payload.url),
        controlledByDm: Boolean(payload.controlledByDm),
        isController: payload.isController !== false,
        zoom: clamp(payload.zoom, 0.4, 6, 1),
        panX: clamp(payload.panX, -5000, 5000, 0),
        panY: clamp(payload.panY, -5000, 5000, 0),
        page: Math.max(1, Math.round(Number(payload.page) || 1)),
        totalPages: Math.max(1, Math.round(Number(payload.totalPages) || 1)),
        turnDir: 0,
      };

      var kindEl = getEl('vtt-lb-kind');
      var titleEl = getEl('vtt-lb-title');
      var pdfNav = getEl('vtt-lb-pdf-nav');
      var imgEl = getEl('vtt-lb-img');
      var sheetEl = getEl('vtt-lb-pdf-sheet');
      var frameEl = getEl('vtt-lb-pdf-frame');
      var loadingEl = getEl('vtt-lb-loading');

      if (kindEl) kindEl.textContent = mediaType === 'pdf' ? 'PDF: ' : 'Image: ';
      if (titleEl) titleEl.textContent = cur.title;
      if (pdfNav) pdfNav.classList.toggle('hidden', mediaType !== 'pdf');

      destroyPdfDoc();
      if (imgEl) {
        imgEl.classList.add('hidden');
        imgEl.removeAttribute('src');
      }
      if (sheetEl) sheetEl.classList.add('hidden');
      if (frameEl) {
        frameEl.classList.add('hidden');
        frameEl.removeAttribute('src');
      }
      if (loadingEl) {
        loadingEl.textContent = mediaType === 'pdf' ? 'Loading PDF...' : 'Loading image...';
        loadingEl.classList.remove('hidden');
      }

      isOpen = true;
      rootEl.classList.remove('hidden');
      rootEl.setAttribute('aria-label', cur.title);
      void rootEl.offsetWidth;
      rootEl.classList.add('is-open');
      window.addEventListener('keydown', onKeyDown);

      if (mediaType === 'image' && imgEl) {
        imgEl.onload = function () {
          if (!isOpen) return;
          if (loadingEl) loadingEl.classList.add('hidden');
          imgEl.classList.remove('hidden');
          applyTransformToDom();
        };
        imgEl.onerror = function () {
          if (!isOpen) return;
          if (loadingEl) {
            loadingEl.textContent = 'Could not display this image.';
            loadingEl.classList.remove('hidden');
          }
        };
        imgEl.setAttribute('alt', cur.title);
        imgEl.setAttribute('src', cur.url);
      } else if (mediaType === 'pdf') {
        if (sheetEl) sheetEl.classList.remove('hidden');
        loadPdfSource();
      }

      applyTransformToDom();
      syncControlBar();
      return true;
    }

    function applyRemoteControl(ctrl) {
      if (!isOpen || !cur.controlledByDm || cur.isController) return;
      if (ctrl.id && cur.id && ctrl.id !== cur.id) return;
      var prevPage = cur.page;
      if (ctrl.zoom !== undefined) cur.zoom = clamp(ctrl.zoom, 0.4, 6, cur.zoom);
      if (ctrl.panX !== undefined) cur.panX = clamp(ctrl.panX, -5000, 5000, cur.panX);
      if (ctrl.panY !== undefined) cur.panY = clamp(ctrl.panY, -5000, 5000, cur.panY);
      if (ctrl.totalPages !== undefined) cur.totalPages = Math.max(1, Math.round(Number(ctrl.totalPages) || cur.totalPages));
      if (ctrl.page !== undefined) {
        var nextPage = Math.max(1, Math.round(Number(ctrl.page) || 1));
        if (cur.mediaType === 'pdf' && nextPage !== prevPage) {
          var dir = Number(ctrl.turnDir) || (nextPage > prevPage ? 1 : -1);
          cur.page = nextPage;
          animatePdfTurn(dir, function () {
            return renderPdfPage(nextPage);
          });
        }
      }
      applyTransformToDom();
      syncControlBar();
    }

    function close(notifyDm) {
      if (!isOpen && (!rootEl || rootEl.classList.contains('hidden'))) return;
      var wasDmControlled = cur.controlledByDm && cur.isController;
      var closingId = cur.id;
      isOpen = false;
      dragging = false;
      window.removeEventListener('keydown', onKeyDown);
      if (controlThrottleTimer) {
        clearTimeout(controlThrottleTimer);
        controlThrottleTimer = null;
      }
      pendingControlSend = false;
      if (rootEl) {
        rootEl.classList.remove('is-open');
      }
      closeTimer = setTimeout(function () {
        closeTimer = null;
        if (!isOpen && rootEl) {
          rootEl.classList.add('hidden');
          destroyPdfDoc();
          var imgEl = getEl('vtt-lb-img');
          if (imgEl) imgEl.removeAttribute('src');
          var frameEl = getEl('vtt-lb-pdf-frame');
          if (frameEl) frameEl.removeAttribute('src');
        }
      }, 240);
      if (notifyDm && wasDmControlled && onDmClose) {
        onDmClose(closingId);
      }
    }

    return {
      open: open,
      close: close,
      applyRemoteControl: applyRemoteControl,
      isOpen: function () { return isOpen; },
      getState: function () { return Object.assign({}, cur); },
    };
  }

  global.VTT_LIGHTBOX = {
    isSafeMediaUrl: isSafeMediaUrl,
    detectMediaKind: detectMediaKind,
    extractFilenameFromUrl: extractFilenameFromUrl,
    createLightboxController: createLightboxController,
  };
})(window);
