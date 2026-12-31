/* Handout HTML sanitizer, lossless serializer, syntax highlighter, and .handout/.html file helpers */
(function (global) {
  var DEFAULT_FILENAME = 'handout.handout';
  var STORAGE_KEY = 'vtt_dm_active_handout_v1';
  var MAX_CONTENT_LENGTH = 250000;

  var ALLOWED_TAGS = {
    H1: true, H2: true, H3: true, H4: true, H5: true, H6: true,
    P: true, DIV: true, SPAN: true, BR: true, HR: true,
    STRONG: true, B: true, EM: true, I: true, U: true,
    S: true, DEL: true, STRIKE: true, INS: true, MARK: true, SMALL: true,
    SUB: true, SUP: true,
    CODE: true, PRE: true, KBD: true, SAMP: true, VAR: true,
    ABBR: true, CITE: true, Q: true, TIME: true, BLOCKQUOTE: true,
    UL: true, OL: true, LI: true, DL: true, DT: true, DD: true,
    TABLE: true, THEAD: true, TBODY: true, TFOOT: true, TR: true,
    TH: true, TD: true, CAPTION: true, COLGROUP: true, COL: true,
    A: true, IMG: true, INPUT: true,
    SECTION: true, ARTICLE: true, HEADER: true, FOOTER: true,
    ASIDE: true, MAIN: true, FIGURE: true, FIGCAPTION: true,
    DETAILS: true, SUMMARY: true, ADDRESS: true,
  };

  var DROP_CONTENT_TAGS = {
    SCRIPT: true, STYLE: true, IFRAME: true, OBJECT: true, EMBED: true,
    NOSCRIPT: true, TEMPLATE: true, SVG: true, MATH: true, HEAD: true,
    TITLE: true, META: true, LINK: true, BASE: true, FORM: true,
    BUTTON: true, SELECT: true, OPTION: true, TEXTAREA: true,
  };

  var VOID_TAGS = {
    BR: true, HR: true, IMG: true, INPUT: true, COL: true,
  };

  var BLOCK_TAGS = {
    H1: true, H2: true, H3: true, H4: true, H5: true, H6: true,
    P: true, DIV: true, HR: true, PRE: true, BLOCKQUOTE: true,
    UL: true, OL: true, LI: true, DL: true, DT: true, DD: true,
    TABLE: true, THEAD: true, TBODY: true, TFOOT: true, TR: true, CAPTION: true,
    SECTION: true, ARTICLE: true, HEADER: true, FOOTER: true,
    ASIDE: true, MAIN: true, FIGURE: true, FIGCAPTION: true,
    DETAILS: true, SUMMARY: true, ADDRESS: true,
  };

  var UI_CLASSES = {
    'is-ho-folded': true,
    'ho-heading-btn': true,
    'is-dm-press-holding': true,
    'handout-hidden-block': true,
    'handout-hidden-bar': true,
    'handout-hidden-content': true,
    'handout-hidden-label': true,
    'handout-hidden-reveal-btn': true,
    'js-ho-reveal-block': true,
  };

  function filterClasses(classAttr) {
    if (!classAttr) return '';
    var parts = String(classAttr).split(/\s+/).filter(Boolean);
    var kept = [];
    parts.forEach(function (cls) {
      if (UI_CLASSES[cls]) return;
      if (cls === 'handout-img' || cls === 'handout-table-wrap' || cls === 'handout-task-item' || /^lang-[a-zA-Z0-9_-]+$/.test(cls)) {
        kept.push(cls);
      }
    });
    return kept.join(' ');
  }

  function normalizeNewlines(str) {
    return String(str == null ? '' : str).replace(/\r\n?/g, '\n');
  }

  function escapeHtmlText(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function escapeHtmlAttr(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function sanitizeLinkUrl(raw) {
    var u = String(raw || '').trim();
    if (!u) return '';
    if (/^(javascript|vbscript):/i.test(u)) return '';
    if (/^data:text\/html/i.test(u)) return '';
    if (u.charAt(0) === '#') return u;
    if (/^(https?:|mailto:|blob:|file:)/i.test(u)) return u;
    if (/^data:image\/(png|jpe?g|webp|gif|avif|bmp|svg\+xml);base64,/i.test(u)) return u;
    if (/^data:application\/pdf;base64,/i.test(u)) return u;
    if (/^\.{0,2}\/[^\\]/.test(u)) return u;
    if (/^[a-zA-Z]:[\\/]/.test(u)) return 'file:///' + u.replace(/\\/g, '/');
    return '';
  }

  function sanitizeImageUrl(raw) {
    var u = String(raw || '').trim();
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    if (/^(blob:|file:)/i.test(u)) return u;
    if (/^data:image\/(png|jpe?g|webp|gif|avif|bmp|svg\+xml);base64,/i.test(u)) return u;
    if (/^[a-zA-Z0-9._\/-]+\.(png|jpe?g|webp|gif|avif|bmp|svg)(\?.*)?$/i.test(u) && u.indexOf('..') === -1) return u;
    return '';
  }

  function detectMediaLinkKind(url, label) {
    if (global.VTT_LIGHTBOX && typeof global.VTT_LIGHTBOX.detectMediaKind === 'function') {
      return global.VTT_LIGHTBOX.detectMediaKind(url, null, label);
    }
    var u = String(url || '').toLowerCase();
    var lbl = String(label || '').toLowerCase();
    if (/\.pdf(?:[?#]|$)/i.test(u) || /\.pdf$/i.test(lbl)) return 'pdf';
    if (/\.(png|jpe?g|webp|gif|avif|bmp|svg)(?:[?#]|$)/i.test(u) || /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i.test(lbl)) return 'image';
    return '';
  }

  function hasHtmlMarkup(str) {
    return /<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s[^>]*)?\/?>|<!--/.test(str);
  }

  function parseHtmlDocument(html) {
    return new DOMParser().parseFromString(html, 'text/html');
  }

  function extractBodyFragment(html) {
    var s = normalizeNewlines(html);
    if (!s) return '';
    var bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(s);
    if (bodyMatch) {
      return bodyMatch[1].trim();
    }
    return s
      .replace(/<!doctype[^>]*>/gi, '')
      .replace(/<\/?(?:html|head|meta|title|link|style|script)\b[^>]*>/gi, '')
      .trim();
  }

  function normalizeHandoutFilename(name) {
    var base = typeof name === 'string' ? name.trim() : '';
    base = base.replace(/[\\/:*?"<>|]+/g, '_').replace(/^\.+/, '').trim();
    if (!base) return DEFAULT_FILENAME;
    if (!/\.(handout|html)$/i.test(base)) {
      base = base.replace(/\.(htm|md|markdown|txt)$/i, '').trim() || 'handout';
      base += '.handout';
    }
    return base.slice(0, 100);
  }

  function isSupportedHandoutFile(fileOrName) {
    if (!fileOrName) return false;
    var name = typeof fileOrName === 'string' ? fileOrName : (fileOrName.name || '');
    return /\.(handout|html)$/i.test(String(name).trim());
  }

  function loadStoredHandout() {
    if (typeof localStorage === 'undefined') return null;
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return null;
      var fn = normalizeHandoutFilename(data.filename);
      var content = typeof data.content === 'string' ? data.content.slice(0, MAX_CONTENT_LENGTH) : '';
      var rev = Number.isFinite(Number(data.revision)) ? Math.max(0, Math.floor(Number(data.revision))) : 0;
      return {
        filename: fn,
        content: content,
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
        revision: rev,
      };
    } catch (e) {
      return null;
    }
  }

  function saveStoredHandout(record) {
    if (typeof localStorage === 'undefined' || !record) return;
    try {
      var fn = normalizeHandoutFilename(record.filename);
      var content = typeof record.content === 'string' ? record.content.slice(0, MAX_CONTENT_LENGTH) : '';
      var rev = Number.isFinite(Number(record.revision)) ? Math.max(0, Math.floor(Number(record.revision))) : 0;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        filename: fn,
        content: content,
        updatedAt: String(record.updatedAt || ''),
        revision: rev,
      }));
    } catch (e) {}
  }

  function serializeAutoLinkedText(text) {
    var src = normalizeNewlines(text);
    var urlRe = /(https?:\/\/[^\s<>"']+)/g;
    var out = '';
    var lastIndex = 0;
    var match;
    while ((match = urlRe.exec(src)) !== null) {
      if (match.index > lastIndex) {
        out += escapeHtmlText(src.slice(lastIndex, match.index));
      }
      var rawUrl = match[1];
      var trail = '';
      while (/[.,;:!?)]$/.test(rawUrl)) {
        trail = rawUrl.slice(-1) + trail;
        rawUrl = rawUrl.slice(0, -1);
      }
      var safe = sanitizeLinkUrl(rawUrl);
      if (safe) {
        var label = (global.VTT_LIGHTBOX && typeof global.VTT_LIGHTBOX.extractFilenameFromUrl === 'function')
          ? global.VTT_LIGHTBOX.extractFilenameFromUrl(safe)
          : safe;
        var mediaKind = detectMediaLinkKind(safe, label);
        var mediaAttr = mediaKind ? ' data-media-kind="' + escapeHtmlAttr(mediaKind) + '"' : '';
        out += '<a href="' + escapeHtmlAttr(safe) + '" target="_blank" rel="noopener noreferrer"' + mediaAttr + '>' + escapeHtmlText(label || safe) + '</a>';
      } else {
        out += escapeHtmlText(rawUrl);
      }
      if (trail) {
        out += escapeHtmlText(trail);
      }
      lastIndex = match.index + match[1].length;
    }
    if (lastIndex < src.length) {
      out += escapeHtmlText(src.slice(lastIndex));
    }
    return out;
  }

  function serializeSafeAttrs(el, tag, forView) {
    var parts = [];
    function pushAttr(name, val) {
      parts.push(name + '="' + escapeHtmlAttr(val) + '"');
    }

    if (tag === 'A') {
      var safeHref = sanitizeLinkUrl(el.getAttribute('href') || '');
      if (!safeHref) return null; // signal to unwrap
      pushAttr('href', safeHref);
      if (forView && /^https?:/i.test(safeHref)) {
        pushAttr('target', '_blank');
        pushAttr('rel', 'noopener noreferrer');
      }
      var aTitle = el.getAttribute('title');
      if (aTitle) pushAttr('title', aTitle);
      var mediaId = el.getAttribute('data-media-id');
      if (mediaId) pushAttr('data-media-id', mediaId);
      var mediaTitle = el.getAttribute('data-media-title');
      if (mediaTitle) pushAttr('data-media-title', mediaTitle);
      var mediaKind = el.getAttribute('data-media-kind') || (forView ? detectMediaLinkKind(safeHref, el.textContent || '') : '');
      if (mediaKind === 'image' || mediaKind === 'pdf') {
        pushAttr('data-media-kind', mediaKind);
      }
      return parts.length ? ' ' + parts.join(' ') : '';
    }

    if (tag === 'IMG') {
      var safeSrc = sanitizeImageUrl(el.getAttribute('src') || '');
      if (!safeSrc) return null; // signal to drop
      pushAttr('src', safeSrc);
      var altAttr = el.getAttribute('alt');
      pushAttr('alt', altAttr == null ? '' : altAttr);
      var imgTitle = el.getAttribute('title');
      if (imgTitle) pushAttr('title', imgTitle);
      var imgW = el.getAttribute('width');
      var imgH = el.getAttribute('height');
      if (imgW && /^\d{1,4}$/.test(imgW)) pushAttr('width', imgW);
      if (imgH && /^\d{1,4}$/.test(imgH)) pushAttr('height', imgH);
      if (forView) {
        pushAttr('class', 'handout-img');
        pushAttr('referrerpolicy', 'no-referrer');
        pushAttr('loading', 'lazy');
      }
      return parts.length ? ' ' + parts.join(' ') : '';
    }

    if (tag === 'INPUT') {
      var inpType = String(el.getAttribute('type') || '').toLowerCase();
      if (inpType !== 'checkbox') return null;
      pushAttr('type', 'checkbox');
      if (el.hasAttribute('checked') || el.checked) {
        parts.push('checked');
      }
      parts.push('disabled');
      return ' ' + parts.join(' ');
    }

    var cls = filterClasses(el.getAttribute('class'));
    if (!forView && cls === 'handout-img') cls = '';
    if (cls) pushAttr('class', cls);

    var titleAttr = el.getAttribute('title');
    if (titleAttr) pushAttr('title', titleAttr);

    if (tag === 'OL') {
      var startAttr = el.getAttribute('start');
      if (startAttr && /^\d+$/.test(startAttr)) pushAttr('start', startAttr);
      var olType = el.getAttribute('type');
      if (olType && /^[1aAiI]$/.test(olType)) pushAttr('type', olType);
      if (el.hasAttribute('reversed')) parts.push('reversed');
    }
    if (tag === 'TH' || tag === 'TD') {
      var colspan = el.getAttribute('colspan');
      var rowspan = el.getAttribute('rowspan');
      if (colspan && /^\d{1,2}$/.test(colspan)) pushAttr('colspan', colspan);
      if (rowspan && /^\d{1,2}$/.test(rowspan)) pushAttr('rowspan', rowspan);
      var scope = el.getAttribute('scope');
      if (tag === 'TH' && scope && /^(col|row|colgroup|rowgroup)$/i.test(scope)) {
        pushAttr('scope', scope.toLowerCase());
      }
    }
    if (tag === 'COLGROUP' || tag === 'COL') {
      var spanAttr = el.getAttribute('span');
      if (spanAttr && /^\d{1,2}$/.test(spanAttr)) pushAttr('span', spanAttr);
    }
    if (tag === 'DETAILS' && el.hasAttribute('open')) {
      parts.push('open');
    }
    if (tag === 'TIME') {
      var dt = el.getAttribute('datetime');
      if (dt) pushAttr('datetime', dt);
    }
    if ((tag === 'Q' || tag === 'BLOCKQUOTE') && el.hasAttribute('cite')) {
      var safeCite = sanitizeLinkUrl(el.getAttribute('cite') || '');
      if (safeCite && /^https?:/i.test(safeCite)) pushAttr('cite', safeCite);
    }

    return parts.length ? ' ' + parts.join(' ') : '';
  }

  function buildHiddenBlockHtml(innerHtml) {
    return (
      '<div class="handout-hidden-block" data-ho-hidden="1" contenteditable="false">' +
      '<div class="handout-hidden-bar" contenteditable="false">' +
      '<span class="handout-hidden-label">Hidden from players</span>' +
      '<button type="button" class="handout-hidden-reveal-btn js-ho-reveal-block" title="Remove comment start/end tags and reveal to players">Reveal</button>' +
      '</div>' +
      '<div class="handout-hidden-content" contenteditable="true">' + innerHtml + '</div>' +
      '</div>'
    );
  }

  function sanitizeCommentInnerHtml(rawComment, forView, autoLink) {
    var src = normalizeNewlines(rawComment);
    if (!src.trim()) return '';
    if (!forView && !hasHtmlMarkup(src)) {
      return src.replace(/-->/g, '--&gt;');
    }
    var working = hasHtmlMarkup(src) ? src : sanitizePlainTextToHtml(src);
    if (!working.trim() || typeof DOMParser === 'undefined') {
      return forView ? '' : src.replace(/-->/g, '--&gt;');
    }
    try {
      var doc = parseHtmlDocument('<!doctype html><html><head></head><body>' + working + '</body></html>');
      var out = '';
      var kids = doc.body ? (doc.body.childNodes || []) : [];
      for (var i = 0; i < kids.length; i++) {
        out += serializeSanitizedNode(kids[i], forView, autoLink, false, 'BODY', false, true);
      }
      return normalizeNewlines(out);
    } catch (e) {
      return '';
    }
  }

  function formatSerializedComment(innerHtml) {
    var safeBody = normalizeNewlines(innerHtml).replace(/-->/g, '--&gt;');
    if (!safeBody.trim()) return '';
    var trimmedEdges = safeBody.replace(/^\n+|\n+$/g, '');
    var isMultiOrBlock = trimmedEdges.indexOf('\n') !== -1 ||
      /<\/?(?:h[1-6]|p|div|ul|ol|li|blockquote|pre|table|section|article|aside|details|figure|hr)\b/i.test(trimmedEdges);
    if (isMultiOrBlock) {
      return '<!--\n' + trimmedEdges + '\n-->';
    }
    return '<!-- ' + safeBody.trim() + ' -->';
  }

  function serializeSanitizedNode(srcNode, forView, autoLink, insideLinkOrPre, parentTag, forEdit, stripComments) {
    if (!srcNode) return '';
    if (srcNode.nodeType === 3) {
      var val = normalizeNewlines(srcNode.nodeValue || '');
      if (forView && autoLink && !insideLinkOrPre && /https?:\/\//i.test(val)) {
        return serializeAutoLinkedText(val);
      }
      return escapeHtmlText(val);
    }
    if (srcNode.nodeType === 8) {
      if (stripComments || (forView && !forEdit)) return '';
      var commentRaw = normalizeNewlines(srcNode.nodeValue || '');
      if (!commentRaw.trim()) return '';
      if (!forView) {
        var cleanInner = sanitizeCommentInnerHtml(commentRaw, false, false);
        return formatSerializedComment(cleanInner);
      }
      var editInner = sanitizeCommentInnerHtml(commentRaw, true, false);
      if (!editInner.trim()) return '';
      return buildHiddenBlockHtml(editInner);
    }
    if (srcNode.nodeType !== 1) return '';

    var rawCls = String(srcNode.getAttribute('class') || '');
    var isHiddenBlock = srcNode.getAttribute('data-ho-hidden') === '1' || /\bhandout-hidden-block\b/.test(rawCls);
    if (isHiddenBlock) {
      if (stripComments || (forView && !forEdit)) return '';
      var contentEl = srcNode.querySelector ? srcNode.querySelector('.handout-hidden-content') : null;
      var innerNodes = contentEl ? (contentEl.childNodes || []) : (srcNode.childNodes || []);
      var hiddenBuf = '';
      for (var hi = 0; hi < innerNodes.length; hi++) {
        var hChild = innerNodes[hi];
        if (hChild.nodeType === 1 && /\bhandout-hidden-bar\b/.test(String(hChild.getAttribute('class') || ''))) {
          continue;
        }
        hiddenBuf += serializeSanitizedNode(hChild, forView, autoLink, false, 'BODY', false, true);
      }
      if (!hiddenBuf.trim()) return '';
      if (!forView) {
        return formatSerializedComment(hiddenBuf);
      }
      return buildHiddenBlockHtml(hiddenBuf);
    }
    if (/\bhandout-hidden-bar\b/.test(rawCls)) return '';

    var tag = (srcNode.tagName || '').toUpperCase();
    if (DROP_CONTENT_TAGS[tag]) return '';

    var childNodes = srcNode.childNodes || [];
    var serializeKids = function (childInsideSpecial) {
      var buf = '';
      for (var i = 0; i < childNodes.length; i++) {
        buf += serializeSanitizedNode(childNodes[i], forView, autoLink, childInsideSpecial, tag, forEdit, stripComments);
      }
      return buf;
    };

    if (/\bhandout-hidden-content\b/.test(rawCls)) {
      return serializeKids(insideLinkOrPre);
    }

    // Unwrap disallowed tags, preserving safe inner content
    if (!ALLOWED_TAGS[tag]) {
      return serializeKids(insideLinkOrPre);
    }

    var lower = tag.toLowerCase();
    var attrStr = serializeSafeAttrs(srcNode, tag, forView);

    if (tag === 'A') {
      if (attrStr === null) return serializeKids(insideLinkOrPre);
      return '<a' + attrStr + '>' + serializeKids(true) + '</a>';
    }

    if (tag === 'IMG' || tag === 'INPUT') {
      if (attrStr === null) return '';
      return '<' + lower + attrStr + '>';
    }

    if (VOID_TAGS[tag]) {
      return '<' + lower + attrStr + '>';
    }

    var cls = filterClasses(srcNode.getAttribute('class'));
    // Unwrap view-only table wrappers when serializing back to clean code/saved fragments
    if (!forView && tag === 'DIV' && cls === 'handout-table-wrap') {
      return serializeKids(insideLinkOrPre);
    }

    var childInsideSpecial = insideLinkOrPre || tag === 'PRE' || tag === 'CODE';
    var inner = serializeKids(childInsideSpecial);
    var html = '<' + lower + attrStr + '>' + inner + '</' + lower + '>';

    // In View/Edit mode, wrap bare <table> elements in a scrollable container
    if (forView && tag === 'TABLE' && parentTag !== 'DIV') {
      return '<div class="handout-table-wrap">' + html + '</div>';
    }

    return html;
  }

  function sanitizePlainTextToHtml(rawText) {
    var src = normalizeNewlines(rawText);
    if (!src.trim()) return '';
    // Preserve blank line groups as paragraphs and single newlines as <br> + '\n'
    var paras = src.split(/\n{2,}/);
    return paras.map(function (p) {
      var trimmed = p.replace(/^\n+|\n+$/g, '');
      if (!trimmed.trim()) return '';
      return '<p>' + escapeHtmlText(trimmed).replace(/\n/g, '<br>\n') + '</p>';
    }).filter(Boolean).join('\n\n');
  }

  function sanitizeHandoutHtml(rawHtml, opts) {
    var forView = Boolean(opts && opts.forView);
    var forEdit = Boolean(opts && opts.forEdit);
    var stripComments = Boolean(opts && opts.stripComments);
    var autoLink = !opts || opts.autoLink !== false;
    var src = normalizeNewlines(rawHtml);
    if (!src.trim()) return '';

    var fragment = extractBodyFragment(src);
    if (!fragment.trim()) return '';

    if (typeof DOMParser === 'undefined') {
      var fallbackOut = fragment
        .replace(/<(script|style|iframe|object|embed|noscript|svg|math|form|head|title)[^>]*>[\s\S]*?<\/\1>/gi, '')
        .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s+style\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s+(href|src)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*'|\s*javascript:[^\s>]+)/gi, '');
      if (stripComments || (forView && !forEdit)) {
        fallbackOut = fallbackOut.replace(/<!--[\s\S]*?-->/g, '');
      }
      return fallbackOut;
    }

    var working = hasHtmlMarkup(fragment) ? fragment : sanitizePlainTextToHtml(fragment);
    if (!working.trim()) return '';

    try {
      var srcDoc = parseHtmlDocument('<!doctype html><html><head></head><body>' + working + '</body></html>');
      var out = '';
      var kids = srcDoc.body ? (srcDoc.body.childNodes || []) : [];
      for (var i = 0; i < kids.length; i++) {
        out += serializeSanitizedNode(kids[i], forView, autoLink, false, 'BODY', forEdit, stripComments);
      }
      return normalizeNewlines(out);
    } catch (e) {
      return '';
    }
  }

  function stripHiddenComments(rawHtml) {
    return sanitizeHandoutHtml(rawHtml, { forView: false, autoLink: false, stripComments: true });
  }

  /* Add newlines only between adjacent block tags when HTML is single-line/minified; never remove user newlines */
  function insertBlockNewlinesIfCompact(html) {
    var s = normalizeNewlines(html);
    if (!s) return '';
    // Keep existing newlines untouched; only insert '\n' where a closing/void block tag or comment sits directly against a sibling block
    var blockNames = 'h[1-6]|p|div|ul|ol|li|dl|dt|dd|blockquote|pre|table|thead|tbody|tfoot|tr|caption|section|article|header|footer|aside|main|figure|figcaption|details|summary|address|hr';
    var reBetween = new RegExp('(</(?:' + blockNames + ')>|<hr>)(<(?:/)?(?:' + blockNames + ')(?:\\s[^>]*)?>)', 'gi');
    var reAfterOpen = new RegExp('(<(?:ul|ol|dl|blockquote|table|thead|tbody|tfoot|tr|section|article|header|footer|aside|main|figure|details)(?:\\s[^>]*)?>)(<(?:li|dt|dd|p|div|h[1-6]|thead|tbody|tfoot|tr|th|td|caption|summary|figcaption|blockquote|ul|ol|pre|hr)(?:\\s[^>]*)?>)', 'gi');
    var reToComment = new RegExp('(</(?:' + blockNames + ')>|<hr>|-->)(<!--)', 'gi');
    var reFromComment = new RegExp('(-->)(<(?:/)?(?:' + blockNames + ')(?:\\s[^>]*)?>)', 'gi');
    var prev = '';
    var cur = s;
    var guard = 0;
    while (cur !== prev && guard < 4) {
      prev = cur;
      cur = cur
        .replace(reBetween, '$1\n$2')
        .replace(reAfterOpen, '$1\n$2')
        .replace(reToComment, '$1\n$2')
        .replace(reFromComment, '$1\n$2');
      guard++;
    }
    return cur;
  }

  function formatHtmlFragment(rawHtml) {
    var clean = sanitizeHandoutHtml(rawHtml, { forView: false, autoLink: false });
    if (!clean) return '';
    return insertBlockNewlinesIfCompact(clean);
  }

  function extractCleanHtmlFromEditor(rootEl) {
    if (!rootEl) return '';
    var raw = normalizeNewlines(rootEl.innerHTML || '');
    // Empty contenteditable browsers often hold a single <br>
    if (!raw.trim() || /^(<br\s*\/?>|<p><br\s*\/?><\/p>|<div><br\s*\/?><\/div>)$/i.test(raw.trim())) {
      return '';
    }
    var clean = formatHtmlFragment(raw);
    if (clean) return clean;
    var fallback = normalizeNewlines(typeof rootEl.innerText === 'string' ? rootEl.innerText : (rootEl.textContent || ''))
      .replace(/\u00a0/g, ' ');
    return fallback.trim() ? sanitizePlainTextToHtml(fallback) : '';
  }

  /* ===================== Lightweight HTML Syntax Highlighter ===================== */
  function highlightTagAttrs(attrSegment) {
    var out = '';
    var i = 0;
    var len = attrSegment.length;
    while (i < len) {
      var ch = attrSegment.charAt(i);
      if (/\s/.test(ch)) {
        var wsStart = i;
        while (i < len && /\s/.test(attrSegment.charAt(i))) i++;
        out += escapeHtmlText(attrSegment.slice(wsStart, i));
        continue;
      }
      if (ch === '=') {
        out += '<span class="hl-punct">=</span>';
        i++;
        continue;
      }
      if (ch === '"' || ch === "'") {
        var quote = ch;
        var qStart = i;
        i++;
        while (i < len && attrSegment.charAt(i) !== quote) i++;
        if (i < len) i++;
        out += '<span class="hl-attr-val">' + escapeHtmlText(attrSegment.slice(qStart, i)) + '</span>';
        continue;
      }
      var nameStart = i;
      while (i < len && !/[\s="'<>]/.test(attrSegment.charAt(i))) i++;
      if (i > nameStart) {
        out += '<span class="hl-attr-name">' + escapeHtmlText(attrSegment.slice(nameStart, i)) + '</span>';
      } else {
        out += escapeHtmlText(ch);
        i++;
      }
    }
    return out;
  }

  function highlightHtmlTextSegment(text) {
    return escapeHtmlText(text).replace(/&amp;(?:[a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);/g, function (ent) {
      return '<span class="hl-entity">' + ent + '</span>';
    });
  }

  function highlightHtmlCode(source) {
    var src = normalizeNewlines(source);
    if (!src) return '';
    var out = '';
    var i = 0;
    var len = src.length;

    while (i < len) {
      var lt = src.indexOf('<', i);
      if (lt === -1) {
        out += highlightHtmlTextSegment(src.slice(i));
        break;
      }
      if (lt > i) {
        out += highlightHtmlTextSegment(src.slice(i, lt));
      }

      // HTML Comment: <!-- ... -->
      if (src.slice(lt, lt + 4) === '<!--') {
        var commentEnd = src.indexOf('-->', lt + 4);
        var endPos = commentEnd === -1 ? len : commentEnd + 3;
        out += '<span class="hl-comment">' + escapeHtmlText(src.slice(lt, endPos)) + '</span>';
        i = endPos;
        continue;
      }

      // Doctype: <!DOCTYPE ...>
      if (src.slice(lt, lt + 2).toLowerCase() === '<!') {
        var docEnd = src.indexOf('>', lt + 2);
        var dEnd = docEnd === -1 ? len : docEnd + 1;
        out += '<span class="hl-doctype">' + escapeHtmlText(src.slice(lt, dEnd)) + '</span>';
        i = dEnd;
        continue;
      }

      // Scan to matching '>' while respecting quoted attributes
      var j = lt + 1;
      var inQuote = '';
      while (j < len) {
        var c = src.charAt(j);
        if (inQuote) {
          if (c === inQuote) inQuote = '';
        } else if (c === '"' || c === "'") {
          inQuote = c;
        } else if (c === '>') {
          break;
        }
        j++;
      }

      if (j >= len) {
        // Unclosed tag at end of buffer
        var partial = src.slice(lt);
        var pm = /^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([\s\S]*)$/.exec(partial);
        if (pm) {
          out += '<span class="hl-punct">&lt;' + escapeHtmlText(pm[1]) + '</span>';
          out += '<span class="hl-tag">' + escapeHtmlText(pm[2]) + '</span>';
          out += highlightTagAttrs(pm[3]);
        } else {
          out += escapeHtmlText(partial);
        }
        break;
      }

      var rawTag = src.slice(lt, j + 1);
      var m = /^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([\s\S]*?)(\/?)>$/.exec(rawTag);
      if (m) {
        out += '<span class="hl-punct">&lt;' + escapeHtmlText(m[1]) + '</span>';
        out += '<span class="hl-tag">' + escapeHtmlText(m[2]) + '</span>';
        out += highlightTagAttrs(m[3]);
        out += '<span class="hl-punct">' + escapeHtmlText(m[4]) + '&gt;</span>';
      } else {
        out += escapeHtmlText(rawTag);
      }
      i = j + 1;
    }

    // Extra trailing newline matches textarea empty final line height across browsers
    if (src.charAt(src.length - 1) === '\n') {
      out += '\n';
    }
    return out;
  }

  global.VTT_HANDOUTS = {
    DEFAULT_FILENAME: DEFAULT_FILENAME,
    MAX_CONTENT_LENGTH: MAX_CONTENT_LENGTH,
    normalizeHandoutFilename: normalizeHandoutFilename,
    isSupportedHandoutFile: isSupportedHandoutFile,
    loadStoredHandout: loadStoredHandout,
    saveStoredHandout: saveStoredHandout,
    extractBodyFragment: extractBodyFragment,
    sanitizeHandoutHtml: sanitizeHandoutHtml,
    stripHiddenComments: stripHiddenComments,
    formatHtmlFragment: formatHtmlFragment,
    extractCleanHtmlFromEditor: extractCleanHtmlFromEditor,
    highlightHtmlCode: highlightHtmlCode,
    escapeHtmlText: escapeHtmlText,
    escapeHtmlAttr: escapeHtmlAttr,
    sanitizeLinkUrl: sanitizeLinkUrl,
    sanitizeImageUrl: sanitizeImageUrl,
  };
})(window);
