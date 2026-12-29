/* ==========================================================================
   Keepsake Space (拾光手记) — Interactive Static Demo Shim
   - LocalStorage Sandbox Store (Events, Posts, Footprints, Weights, Tags)
   - Synchronous fetch() Interceptor for Django AJAX endpoints
   - Zero-Copyright Web Audio Ambient Music-Box / Rhodes Synthesizer (#bgm-bar)
   - Live Bilingual EN / 中文 Toggle synced with Personal Website (site-lang)
   - Responsive Demo Topbar (Portfolio link, Lang toggle, Reset button)
   ========================================================================== */

(function () {
  'use strict';

  var STORAGE_KEY = 'keepsake-demo-state-v1';
  var LANG_KEY = 'site-lang';
  var BGM_IDX_KEY = 'keepsake-bgm-index';
  var BGM_POS_KEY = 'keepsake-bgm-pos';

  var SEED = window.__KEEPSAKE_SEED__ || {
    relationship_start_date: '2024-05-20',
    pet_home_date: '2025-10-12',
    books: [],
    tags: [],
    events: [],
    posts: [],
    footprints: [],
    players: [],
    weights: []
  };

  function getMeta(name, fallback) {
    var el = document.querySelector('meta[name="' + name + '"]');
    return (el && el.getAttribute('content')) || fallback || '';
  }

  var DEMO_ROOT = getMeta('demo-root', './');
  var PAGE_KIND = getMeta('demo-page', 'home');

  function getLang() {
    try {
      return localStorage.getItem(LANG_KEY) === 'zh' ? 'zh' : 'en';
    } catch (_) {
      return 'en';
    }
  }

  function isEn() {
    return getLang() === 'en';
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function slugifyLocal(text) {
    var clean = String(text || '').trim().toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff\s_-]+/g, '')
      .replace(/[\s-]+/g, '_')
      .replace(/^_+|_+$/g, '');
    return clean ? clean.slice(0, 44) : ('item_' + Date.now().toString(36));
  }

  /* ------------------------------------------------------------------------
     1. Sandbox State Persistence
     ------------------------------------------------------------------------ */
  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === SEED.version && Array.isArray(parsed.posts)) {
          return parsed;
        }
      }
    } catch (_) {}
    var fresh = deepClone(SEED);
    fresh.nextId = 10000;
    return fresh;
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function resetState() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf('keepsake-draft-') === 0) localStorage.removeItem(k);
      });
    } catch (_) {}
    window.location.reload();
  }

  var state = loadState();

  function allocId() {
    state.nextId = (state.nextId || 10000) + 1;
    return state.nextId;
  }

  function tagById(id) {
    var num = Number(id);
    for (var i = 0; i < state.tags.length; i++) {
      if (Number(state.tags[i].id) === num) return state.tags[i];
    }
    return null;
  }

  function tagLabel(tag) {
    if (!tag) return '';
    return isEn() ? (tag.title_en || tag.title) : tag.title;
  }

  function findOrCreateTag(rawTitle) {
    var clean = String(rawTitle || '').trim().replace(/^#+/, '').trim().slice(0, 100);
    if (!clean) return { tag: null, created: false };
    var low = clean.toLowerCase();
    for (var i = 0; i < state.tags.length; i++) {
      var t = state.tags[i];
      if (
        (t.title || '').toLowerCase() === low ||
        (t.title_en || '').toLowerCase() === low ||
        (t.name || '').toLowerCase() === low
      ) {
        return { tag: t, created: false };
      }
    }
    var base = slugifyLocal(clean).replace(/_/g, '-');
    var name = base;
    var n = 2;
    while (state.tags.some(function (x) { return x.name === name; })) {
      name = base + '-' + n;
      n += 1;
    }
    var newTag = {
      id: allocId(),
      name: name,
      title: clean,
      title_en: clean,
      post_count: 0
    };
    state.tags.push(newTag);
    saveState(state);
    return { tag: newTag, created: true };
  }

  function tagPostCount(tagId, bookFilter) {
    var count = 0;
    state.posts.forEach(function (p) {
      if (bookFilter && p.book_name !== bookFilter) return;
      if ((p.tag_ids || []).indexOf(Number(tagId)) !== -1) count += 1;
    });
    return count;
  }

  function serializeTag(t, bookFilter) {
    return {
      id: t.id,
      name: t.name,
      title: tagLabel(t),
      url: DEMO_ROOT + 'tag/' + encodeURIComponent(t.name) + '/',
      post_count: tagPostCount(t.id, bookFilter || '')
    };
  }

  function postUrl(p) {
    if (p.custom) {
      return DEMO_ROOT + 'post/custom/?id=' + encodeURIComponent(String(p.id));
    }
    return DEMO_ROOT + 'post/' + encodeURIComponent(p.slug) + '/';
  }

  function bookUrl(bookName) {
    if (bookName === 'pet_column') return DEMO_ROOT + 'pet/';
    if (bookName === 'time_machine') return DEMO_ROOT + 'jar/';
    if (bookName === 'together') return DEMO_ROOT + 'together/';
    return DEMO_ROOT + 'posts/';
  }

  function bookLabel(bookName) {
    if (bookName === 'pet_column') return isEn() ? "Mochi's Corner" : '年糕专栏';
    if (bookName === 'time_machine') return isEn() ? 'Milestones' : '刻度';
    return isEn() ? 'Journal' : '手记';
  }

  function formatDateDisplay(isoDate) {
    if (!isoDate) return '';
    var parts = String(isoDate).split('-');
    if (parts.length !== 3) return isoDate;
    var y = Number(parts[0]);
    var m = Number(parts[1]);
    var d = Number(parts[2]);
    if (isEn()) {
      var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return (months[m - 1] || m) + ' ' + d + ', ' + y;
    }
    return y + '年' + String(m).padStart(2, '0') + '月' + String(d).padStart(2, '0') + '日';
  }

  function formatShortDateRange(startIso, endIso) {
    if (!startIso) return '';
    var sp = String(startIso).split('-').map(Number);
    var ep = String(endIso || startIso).split('-').map(Number);
    if (isEn()) {
      var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      var sTxt = (months[sp[1] - 1] || sp[1]) + ' ' + sp[2];
      if (!endIso || endIso === startIso) return sTxt;
      var eTxt = (months[ep[1] - 1] || ep[1]) + ' ' + ep[2];
      return sTxt + ' – ' + eTxt;
    }
    var zhStart = sp[1] + '月' + sp[2] + '日';
    if (!endIso || endIso === startIso) return zhStart;
    return zhStart + ' - ' + ep[1] + '月' + ep[2] + '日';
  }

  function renderLocalMarkdown(raw) {
    var src = String(raw || '').replace(/\r\n/g, '\n');
    var lines = src.split('\n');
    var htmlParts = [];
    var tocItems = [];
    var inCode = false;
    var codeLines = [];
    var inUl = false;
    var inOl = false;
    var inTable = false;
    var tableRows = [];

    function flushLists() {
      if (inUl) { htmlParts.push('</ul>'); inUl = false; }
      if (inOl) { htmlParts.push('</ol>'); inOl = false; }
    }

    function flushTable() {
      if (!inTable || !tableRows.length) { inTable = false; tableRows = []; return; }
      var out = ['<table><thead><tr>'];
      tableRows[0].forEach(function (cell) { out.push('<th>' + inlineMd(cell) + '</th>'); });
      out.push('</tr></thead><tbody>');
      for (var r = 2; r < tableRows.length; r++) {
        out.push('<tr>');
        tableRows[r].forEach(function (cell) { out.push('<td>' + inlineMd(cell) + '</td>'); });
        out.push('</tr>');
      }
      out.push('</tbody></table>');
      htmlParts.push(out.join(''));
      inTable = false;
      tableRows = [];
    }

    function resolveStaticUrl(u) {
      if (u.indexOf('/static/') === 0) return DEMO_ROOT + u.slice(1);
      return u;
    }

    function inlineMd(text) {
      var s = escapeHtml(text);
      // Images
      s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, function (_, alt, url) {
        var safeUrl = resolveStaticUrl(url.trim());
        return '<img src="' + safeUrl + '" alt="' + alt + '" loading="lazy">';
      });
      // Links
      s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, url) {
        var u = url.trim();
        if (!/^(https?:|\/|\.|#)/i.test(u)) return label;
        return '<a href="' + resolveStaticUrl(u) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
      });
      s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
      s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      return s;
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (/^```/.test(line.trim())) {
        flushLists();
        flushTable();
        if (!inCode) {
          inCode = true;
          codeLines = [];
        } else {
          htmlParts.push('<pre><code>' + escapeHtml(codeLines.join('\n')) + '</code></pre>');
          inCode = false;
          codeLines = [];
        }
        continue;
      }
      if (inCode) {
        codeLines.push(line);
        continue;
      }
      var trimmed = line.trim();
      if (!trimmed) {
        flushLists();
        flushTable();
        continue;
      }
      if (/^\|.*\|$/.test(trimmed)) {
        flushLists();
        inTable = true;
        var cells = trimmed.slice(1, -1).split('|').map(function (c) { return c.trim(); });
        tableRows.push(cells);
        continue;
      } else if (inTable) {
        flushTable();
      }

      var hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        flushLists();
        var level = hMatch[1].length;
        var hText = hMatch[2].trim();
        var hid = 'h-' + tocItems.length + '-' + slugifyLocal(hText);
        htmlParts.push('<h' + level + ' id="' + hid + '">' + inlineMd(hText) + '</h' + level + '>');
        if (level >= 2) {
          tocItems.push('<li><a href="#' + hid + '">' + escapeHtml(hText) + '</a></li>');
        }
        continue;
      }
      if (/^---+$/.test(trimmed)) {
        flushLists();
        htmlParts.push('<hr>');
        continue;
      }
      if (/^>\s?/.test(trimmed)) {
        flushLists();
        htmlParts.push('<blockquote><p>' + inlineMd(trimmed.replace(/^>\s?/, '')) + '</p></blockquote>');
        continue;
      }
      var ulMatch = trimmed.match(/^[-*]\s+(.+)$/);
      if (ulMatch) {
        if (inOl) { htmlParts.push('</ol>'); inOl = false; }
        if (!inUl) { htmlParts.push('<ul>'); inUl = true; }
        htmlParts.push('<li>' + inlineMd(ulMatch[1]) + '</li>');
        continue;
      }
      var olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
      if (olMatch) {
        if (inUl) { htmlParts.push('</ul>'); inUl = false; }
        if (!inOl) { htmlParts.push('<ol>'); inOl = true; }
        htmlParts.push('<li>' + inlineMd(olMatch[1]) + '</li>');
        continue;
      }
      flushLists();
      htmlParts.push('<p>' + inlineMd(trimmed) + '</p>');
    }
    flushLists();
    flushTable();
    if (inCode) {
      htmlParts.push('<pre><code>' + escapeHtml(codeLines.join('\n')) + '</code></pre>');
    }

    var tocHtml = tocItems.length ? '<div class="toc"><ul>' + tocItems.join('') + '</ul></div>' : '';
    return { html: htmlParts.join('\n'), toc: tocHtml };
  }

  /* ------------------------------------------------------------------------
     2. Synchronous fetch() Interceptor for AJAX Endpoints
     ------------------------------------------------------------------------ */
  var origFetch = window.fetch ? window.fetch.bind(window) : null;

  function jsonResp(obj, status) {
    return Promise.resolve(
      new Response(JSON.stringify(obj), {
        status: status || 200,
        headers: { 'Content-Type': 'application/json' }
      })
    );
  }

  if (origFetch) {
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var method = ((init && init.method) || (typeof input !== 'string' && input && input.method) || 'GET').toUpperCase();

      if (url.indexOf('/book/api/') === -1) {
        return origFetch(input, init);
      }

      var payload = {};
      if (init && init.body && typeof init.body === 'string') {
        try { payload = JSON.parse(init.body); } catch (_) {}
      }

      // 1. Markdown preview
      if (url.indexOf('/book/api/markdown-preview/') !== -1) {
        var rendered = renderLocalMarkdown(payload.body || '');
        return jsonResp({ ok: true, html: rendered.html, toc: rendered.toc });
      }

      // 2. List tags
      if (/\/book\/api\/tags\/(?:\?|$)/.test(url) && method === 'GET') {
        var bookMatch = url.match(/[?&]book=([^&]+)/);
        var bookFilter = bookMatch ? decodeURIComponent(bookMatch[1]) : '';
        var allSerialized = state.tags.map(function (t) { return serializeTag(t, ''); });
        var sideSerialized = bookFilter
          ? state.tags
              .map(function (t) { return serializeTag(t, bookFilter); })
              .filter(function (t) { return t.post_count > 0; })
          : allSerialized;
        return jsonResp({ ok: true, tags: allSerialized, sidebar_tags: sideSerialized });
      }

      // 3. Create tag
      if (url.indexOf('/book/api/tags/create/') !== -1) {
        var res = findOrCreateTag(payload.title || '');
        if (!res.tag) return jsonResp({ ok: false, error: isEn() ? 'Tag name required' : '标签名不能为空' }, 400);
        return jsonResp({ ok: true, created: res.created, tag: serializeTag(res.tag, '') });
      }

      // 4. Rename tag
      var renameMatch = url.match(/\/book\/api\/tags\/(\d+)\/rename\//);
      if (renameMatch) {
        var rt = tagById(renameMatch[1]);
        var nextTitle = String(payload.title || '').trim().replace(/^#+/, '').trim();
        if (!rt || !nextTitle) return jsonResp({ ok: false, error: isEn() ? 'Invalid tag name' : '标签名不能为空' }, 400);
        if (isEn()) rt.title_en = nextTitle;
        else rt.title = nextTitle;
        saveState(state);
        return jsonResp({ ok: true, tag: serializeTag(rt, '') });
      }

      // 5. Delete tag
      var delMatch = url.match(/\/book\/api\/tags\/(\d+)\/delete\//);
      if (delMatch) {
        var delId = Number(delMatch[1]);
        state.tags = state.tags.filter(function (t) { return Number(t.id) !== delId; });
        state.posts.forEach(function (p) {
          p.tag_ids = (p.tag_ids || []).filter(function (tid) { return Number(tid) !== delId; });
        });
        state.events.forEach(function (ev) {
          ev.tag_ids = (ev.tag_ids || []).filter(function (tid) { return Number(tid) !== delId; });
        });
        saveState(state);
        return jsonResp({ ok: true, deleted_id: delId });
      }

      // 6. Post add/remove tag
      var postAddMatch = url.match(/\/book\/api\/posts\/(\d+)\/tags\/add\//);
      if (postAddMatch) {
        var pId = Number(postAddMatch[1]);
        var targetPost = state.posts.find(function (p) { return Number(p.id) === pId; });
        if (!targetPost) return jsonResp({ ok: false, error: 'Post not found' }, 404);
        var addedTag = payload.tag_id ? tagById(payload.tag_id) : null;
        var createdP = false;
        if (!addedTag && payload.title) {
          var createdRes = findOrCreateTag(payload.title);
          addedTag = createdRes.tag;
          createdP = createdRes.created;
        }
        if (!addedTag) return jsonResp({ ok: false, error: isEn() ? 'Enter a tag name' : '请输入标签名称' }, 400);
        if ((targetPost.tag_ids || []).indexOf(addedTag.id) === -1) {
          targetPost.tag_ids = (targetPost.tag_ids || []).concat([addedTag.id]);
          saveState(state);
        }
        return jsonResp({
          ok: true,
          created: createdP,
          tag: serializeTag(addedTag, ''),
          tags: targetPost.tag_ids.map(tagById).filter(Boolean).map(function (t) { return serializeTag(t, ''); })
        });
      }

      var postRmMatch = url.match(/\/book\/api\/posts\/(\d+)\/tags\/(\d+)\/remove\//);
      if (postRmMatch) {
        var prId = Number(postRmMatch[1]);
        var prTag = Number(postRmMatch[2]);
        var prPost = state.posts.find(function (p) { return Number(p.id) === prId; });
        if (prPost) {
          prPost.tag_ids = (prPost.tag_ids || []).filter(function (tid) { return Number(tid) !== prTag; });
          saveState(state);
        }
        return jsonResp({
          ok: true,
          removed_id: prTag,
          tags: prPost ? prPost.tag_ids.map(tagById).filter(Boolean).map(function (t) { return serializeTag(t, ''); }) : []
        });
      }

      // 7. Event add/remove tag
      var evAddMatch = url.match(/\/book\/api\/events\/(\d+)\/tags\/add\//);
      if (evAddMatch) {
        var evId = Number(evAddMatch[1]);
        var targetEv = state.events.find(function (e) { return Number(e.id) === evId; });
        if (!targetEv) return jsonResp({ ok: false, error: 'Event not found' }, 404);
        var eTag = payload.tag_id ? tagById(payload.tag_id) : null;
        var createdE = false;
        if (!eTag && payload.title) {
          var eRes = findOrCreateTag(payload.title);
          eTag = eRes.tag;
          createdE = eRes.created;
        }
        if (!eTag) return jsonResp({ ok: false, error: isEn() ? 'Enter a tag name' : '请输入标签名称' }, 400);
        if ((targetEv.tag_ids || []).indexOf(eTag.id) === -1) {
          targetEv.tag_ids = (targetEv.tag_ids || []).concat([eTag.id]);
          saveState(state);
        }
        return jsonResp({
          ok: true,
          created: createdE,
          tag: serializeTag(eTag, ''),
          tags: targetEv.tag_ids.map(tagById).filter(Boolean).map(function (t) { return serializeTag(t, ''); })
        });
      }

      var evRmMatch = url.match(/\/book\/api\/events\/(\d+)\/tags\/(\d+)\/remove\//);
      if (evRmMatch) {
        var erId = Number(evRmMatch[1]);
        var erTag = Number(evRmMatch[2]);
        var erEv = state.events.find(function (e) { return Number(e.id) === erId; });
        if (erEv) {
          erEv.tag_ids = (erEv.tag_ids || []).filter(function (tid) { return Number(tid) !== erTag; });
          saveState(state);
        }
        return jsonResp({
          ok: true,
          removed_id: erTag,
          tags: erEv ? erEv.tag_ids.map(tagById).filter(Boolean).map(function (t) { return serializeTag(t, ''); }) : []
        });
      }

      return jsonResp({ ok: false, error: 'Unsupported demo endpoint' }, 404);
    };
  }

  /* ------------------------------------------------------------------------
     3. Toast Helper & Compact Demo Styles
     ------------------------------------------------------------------------ */
  function demoToast(message, isError) {
    var stack = document.getElementById('toast-stack');
    if (!stack) return;
    var item = document.createElement('div');
    item.className = 'toast-item' + (isError ? ' toast-error' : '');
    item.textContent = message;
    stack.appendChild(item);
    requestAnimationFrame(function () { item.classList.add('is-visible'); });
    setTimeout(function () {
      item.classList.remove('is-visible');
      setTimeout(function () { item.remove(); }, 260);
    }, 2600);
  }

  function injectDemoStyles() {
    var style = document.createElement('style');
    style.id = 'keepsake-demo-styles';
    style.textContent = [
      '.demo-pill-badge{display:inline-flex;align-items:center;padding:0.08rem 0.4rem;margin-left:0.42rem;font-size:0.64rem;font-weight:700;letter-spacing:0.06em;border-radius:999px;background:var(--accent-soft);color:var(--accent);border:1px solid var(--accent);vertical-align:middle;line-height:1.25;flex-shrink:0;}',
      '.demo-header-link{display:inline-flex;align-items:center;gap:0.25rem;height:32px;padding:0 0.62rem;border-radius:999px;border:1px solid var(--border-strong);background:var(--surface-subtle);color:var(--text-secondary);font-size:0.78rem;font-weight:500;white-space:nowrap;flex-shrink:0;transition:all .15s ease;}',
      '.demo-header-link:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-soft);}',
      '.demo-lang-btn{display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0 0.58rem;border-radius:999px;border:1px solid var(--border-strong);background:var(--surface-subtle);color:var(--text);font-size:0.76rem;font-weight:600;cursor:pointer;white-space:nowrap;flex-shrink:0;transition:all .15s ease;}',
      '.demo-lang-btn:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-soft);}',
      '.brand-title-row{display:inline-flex;align-items:center;min-width:0;max-width:100%;}',
      '@media (max-width:720px){',
      '  .demo-header-link .demo-back-text{display:none;}',
      '  .demo-header-link{width:28px;height:28px;padding:0;justify-content:center;font-size:0.8rem;}',
      '  .demo-lang-btn{height:28px;padding:0 0.44rem;font-size:0.7rem;}',
      '  .header-actions{gap:0.25rem !important;}',
      '  .header-actions .icon-btn{width:28px;height:28px;font-size:0.8rem;}',
      '  .demo-pill-badge{font-size:0.54rem;padding:0.04rem 0.26rem;margin-left:0.28rem;}',
      '}',
      '@media (max-width:420px){',
      '  .brand-title{font-size:0.88rem;}',
      '  .demo-pill-badge{display:none;}',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     4. Web Audio Zero-Copyright Ambient Music-Box / Rhodes Synthesizer
     ------------------------------------------------------------------------ */
  var SYNTH_TRACKS = [
    {
      nameZh: '晨光八音盒 · Morning Chimes',
      nameEn: 'Morning Chimes (Synth)',
      bpm: 84,
      wave: 'sine',
      harm: 'triangle',
      notes: [523.25, 659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33, 523.25, 659.25, 880.0, 1046.5, 987.77, 783.99, 659.25, 523.25]
    },
    {
      nameZh: '雨后琴声 · Rainy Rhodes',
      nameEn: 'Rainy Rhodes (Synth)',
      bpm: 72,
      wave: 'triangle',
      harm: 'sine',
      notes: [349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0, 329.63, 392.0, 493.88, 587.33, 523.25, 440.0, 392.0, 349.23]
    },
    {
      nameZh: '星夜慢步 · Starlight Drift',
      nameEn: 'Starlight Drift (Synth)',
      bpm: 68,
      wave: 'sine',
      harm: 'sine',
      notes: [440.0, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 493.88, 392.0, 493.88, 587.33, 659.25, 587.33, 523.25, 440.0, 392.0]
    },
    {
      nameZh: '暖茶午后 · Afternoon Tea',
      nameEn: 'Afternoon Tea (Synth)',
      bpm: 80,
      wave: 'triangle',
      harm: 'sine',
      notes: [392.0, 493.88, 587.33, 739.99, 659.25, 587.33, 493.88, 440.0, 392.0, 440.0, 587.33, 783.99, 739.99, 587.33, 493.88, 392.0]
    }
  ];

  var synthPlayer = {
    ctx: null,
    playing: false,
    timerId: null,
    step: 0,
    trackIndex: 0
  };

  function trackTitleText(idx) {
    var t = SYNTH_TRACKS[idx % SYNTH_TRACKS.length];
    return isEn() ? t.nameEn : t.nameZh;
  }

  function playSynthNote(ctx, freq, wave, harmWave, durationSec) {
    var now = ctx.currentTime;
    var master = ctx.createGain();
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, now);

    var osc1 = ctx.createOscillator();
    osc1.type = wave;
    osc1.frequency.setValueAtTime(freq, now);

    var osc2 = ctx.createOscillator();
    osc2.type = harmWave;
    osc2.frequency.setValueAtTime(freq * 2, now);

    var g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.18, now);

    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.065, now + 0.025);
    master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.04);
    osc2.stop(now + durationSec + 0.04);
  }

  function startSynthLoop() {
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      demoToast(isEn() ? 'Web Audio unavailable in this browser' : '当前浏览器不支持 Web Audio 合成', true);
      return;
    }
    if (!synthPlayer.ctx) synthPlayer.ctx = new AudioCtx();
    if (synthPlayer.ctx.state === 'suspended') synthPlayer.ctx.resume();

    stopSynthLoop(true);
    synthPlayer.playing = true;
    var tr = SYNTH_TRACKS[synthPlayer.trackIndex];
    var intervalMs = Math.round((60 / tr.bpm) * 500);

    function tick() {
      if (!synthPlayer.playing || !synthPlayer.ctx) return;
      var cur = SYNTH_TRACKS[synthPlayer.trackIndex];
      var freq = cur.notes[synthPlayer.step % cur.notes.length];
      playSynthNote(synthPlayer.ctx, freq, cur.wave, cur.harm, (intervalMs / 1000) * 1.9);
      // Add gentle bass fifth every 4 steps
      if (synthPlayer.step % 4 === 0) {
        playSynthNote(synthPlayer.ctx, freq / 2, 'sine', 'sine', (intervalMs / 1000) * 3.2);
      }
      synthPlayer.step += 1;
    }
    tick();
    synthPlayer.timerId = setInterval(tick, intervalMs);
  }

  function stopSynthLoop(keepState) {
    if (synthPlayer.timerId) {
      clearInterval(synthPlayer.timerId);
      synthPlayer.timerId = null;
    }
    if (!keepState) synthPlayer.playing = false;
  }

  function initSynthBgmBar() {
    var bgmBar = document.getElementById('bgm-bar');
    if (!bgmBar) return;
    var playBtn = document.getElementById('bgm-play-btn');
    var nextBtn = document.getElementById('bgm-next-btn');
    var titleEl = document.getElementById('bgm-title');

    synthPlayer.trackIndex = Number(localStorage.getItem(BGM_IDX_KEY) || '0') % SYNTH_TRACKS.length;
    if (isNaN(synthPlayer.trackIndex) || synthPlayer.trackIndex < 0) synthPlayer.trackIndex = 0;

    function syncTitle() {
      if (titleEl) titleEl.textContent = trackTitleText(synthPlayer.trackIndex);
      if (playBtn) playBtn.textContent = synthPlayer.playing ? '⏸' : '▶';
    }
    syncTitle();

    // Preserve exact draggable floating position behavior
    var suppressClick = false;
    function clampPos(left, top) {
      var margin = 8;
      var rect = bgmBar.getBoundingClientRect();
      var maxLeft = Math.max(margin, window.innerWidth - rect.width - margin);
      var maxTop = Math.max(margin, window.innerHeight - rect.height - margin);
      return {
        left: Math.min(maxLeft, Math.max(margin, Math.round(left))),
        top: Math.min(maxTop, Math.max(margin, Math.round(top)))
      };
    }
    function applyPos(left, top) {
      var clamped = clampPos(left, top);
      bgmBar.style.left = clamped.left + 'px';
      bgmBar.style.top = clamped.top + 'px';
      bgmBar.style.right = 'auto';
      bgmBar.style.bottom = 'auto';
      return clamped;
    }
    try {
      var savedPos = JSON.parse(localStorage.getItem(BGM_POS_KEY) || 'null');
      if (savedPos && typeof savedPos.left === 'number' && typeof savedPos.top === 'number') {
        applyPos(savedPos.left, savedPos.top);
      }
    } catch (_) {}

    var drag = { active: false, pointerId: null, sx: 0, sy: 0, ox: 0, oy: 0, moved: false };
    bgmBar.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      var rect = bgmBar.getBoundingClientRect();
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.sx = e.clientX;
      drag.sy = e.clientY;
      drag.ox = rect.left;
      drag.oy = rect.top;
      drag.moved = false;
      suppressClick = false;
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag.active || e.pointerId !== drag.pointerId) return;
      var dx = e.clientX - drag.sx;
      var dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) > 5) {
        drag.moved = true;
        suppressClick = true;
        bgmBar.classList.add('is-dragging');
        try { bgmBar.setPointerCapture(e.pointerId); } catch (_) {}
      }
      if (drag.moved) applyPos(drag.ox + dx, drag.oy + dy);
    });
    function finishDrag(e) {
      if (!drag.active || (e.pointerId != null && e.pointerId !== drag.pointerId)) return;
      var moved = drag.moved;
      drag.active = false;
      drag.pointerId = null;
      bgmBar.classList.remove('is-dragging');
      if (moved) {
        var rect = bgmBar.getBoundingClientRect();
        var saved = applyPos(rect.left, rect.top);
        try { localStorage.setItem(BGM_POS_KEY, JSON.stringify(saved)); } catch (_) {}
        setTimeout(function () { suppressClick = false; }, 60);
      }
    }
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    window.addEventListener('resize', function () {
      if (bgmBar.style.left && bgmBar.style.top) {
        var r = bgmBar.getBoundingClientRect();
        applyPos(r.left, r.top);
      }
    });

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (suppressClick) return;
        if (synthPlayer.playing) {
          stopSynthLoop(false);
        } else {
          startSynthLoop();
        }
        syncTitle();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        if (suppressClick) return;
        synthPlayer.trackIndex = (synthPlayer.trackIndex + 1) % SYNTH_TRACKS.length;
        synthPlayer.step = 0;
        localStorage.setItem(BGM_IDX_KEY, String(synthPlayer.trackIndex));
        if (synthPlayer.playing) startSynthLoop();
        syncTitle();
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. Topbar Demo Controls (Back to Portfolio, EN/中文 Toggle, Reset)
     ------------------------------------------------------------------------ */
  function injectDemoHeader() {
    var brandTitle = document.querySelector('.brand-title');
    if (brandTitle && !document.querySelector('.demo-pill-badge')) {
      var wrap = document.createElement('span');
      wrap.className = 'brand-title-row';
      brandTitle.parentNode.insertBefore(wrap, brandTitle);
      wrap.appendChild(brandTitle);
      var badge = document.createElement('span');
      badge.className = 'demo-pill-badge';
      badge.textContent = 'DEMO';
      wrap.appendChild(badge);
    }

    var actions = document.querySelector('.header-actions');
    if (!actions || document.getElementById('demo-lang-toggle')) return;

    var portfolioLink = document.createElement('a');
    portfolioLink.href = DEMO_ROOT + '../../';
    portfolioLink.className = 'demo-header-link';
    portfolioLink.id = 'demo-back-portfolio';
    portfolioLink.title = isEn() ? 'Back to Portfolio' : '返回作品集主页';
    portfolioLink.innerHTML = '<span>←</span><span class="demo-back-text">' + (isEn() ? 'Portfolio' : '作品集') + '</span>';

    var langBtn = document.createElement('button');
    langBtn.type = 'button';
    langBtn.id = 'demo-lang-toggle';
    langBtn.className = 'demo-lang-btn';
    langBtn.title = isEn() ? '切换为中文' : 'Switch to English';
    langBtn.textContent = isEn() ? '中文' : 'EN';
    langBtn.addEventListener('click', function () {
      var next = isEn() ? 'zh' : 'en';
      try { localStorage.setItem(LANG_KEY, next); } catch (_) {}
      window.location.reload();
    });

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.id = 'demo-reset-btn';
    resetBtn.className = 'icon-btn';
    resetBtn.title = isEn() ? 'Reset Demo Data' : '重置演示数据';
    resetBtn.setAttribute('aria-label', resetBtn.title);
    resetBtn.textContent = '↺';
    resetBtn.addEventListener('click', function () {
      var msg = isEn()
        ? 'Reset all demo edits back to the default synthetic dataset?'
        : '确定重置所有演示改动并恢复默认虚构数据吗？';
      if (window.confirm(msg)) resetState();
    });

    actions.insertBefore(resetBtn, actions.firstChild);
    actions.insertBefore(langBtn, actions.firstChild);
    actions.insertBefore(portfolioLink, actions.firstChild);
  }

  /* ------------------------------------------------------------------------
     6. Page Hydrators (Run BEFORE redesign.js & footprints.js bind!)
     ------------------------------------------------------------------------ */

  function buildEventCardHtml(ev, filterBase) {
    var evTags = (ev.tag_ids || []).map(tagById).filter(Boolean);
    var titleText = isEn() ? (ev.title_en || ev.title) : ev.title;
    var descText = isEn() ? (ev.description_en || ev.description) : ev.description;
    var dateLabel = formatShortDateRange(ev.start_date, ev.end_date);
    var chips = evTags.map(function (t) {
      var tl = tagLabel(t);
      return (
        '<span class="tag-chip-editable tag-chip-event" data-tag-id="' + t.id + '">' +
        '<a href="' + filterBase + '?tag=' + encodeURIComponent(t.name) + '" class="tag-chip-link"># ' + escapeHtml(tl) + '</a>' +
        '<button type="button" class="tag-chip-remove" data-remove-event-tag="' + t.id + '" aria-label="Remove">×</button>' +
        '</span>'
      );
    }).join('');
    return (
      '<article class="card card-compact timeline-item" id="event-' + ev.id + '" data-timeline-item="' + ev.id + '">' +
        '<span class="timeline-dot"></span>' +
        '<div class="post-meta timeline-item-head">' +
          '<div class="timeline-meta-left" data-event-tag-manager data-event-id="' + ev.id + '"' +
            ' data-filter-base="' + filterBase + '"' +
            ' data-add-url="/book/api/events/' + ev.id + '/tags/add/"' +
            ' data-remove-url-template="/book/api/events/' + ev.id + '/tags/0/remove/">' +
            '<span class="mono">' + escapeHtml(dateLabel) + '</span>' +
            chips +
            '<div class="inline-tag-adder">' +
              '<button type="button" class="tag-add-btn tag-add-btn-subtle" data-open-event-tag-popover aria-expanded="false">' + (isEn() ? '+ Tag' : '+ 标签') + '</button>' +
              '<div class="inline-tag-popover" data-event-tag-popover hidden>' +
                '<div class="inline-tag-input-row">' +
                  '<input type="text" class="form-control form-control-sm" placeholder="' + (isEn() ? 'Search or add tag...' : '搜索或输入新标签，回车添加...') + '" autocomplete="off" data-event-tag-input>' +
                  '<button type="button" class="btn btn-sm btn-primary" data-event-tag-submit>' + (isEn() ? 'Add' : '添加') + '</button>' +
                '</div>' +
                '<div class="inline-tag-options" data-event-tag-options></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="item-actions">' +
            '<button type="button" class="item-action-btn" data-event-edit-btn' +
              ' data-edit-url="/book/timeline/' + ev.id + '/edit/"' +
              ' data-delete-url="/book/timeline/' + ev.id + '/delete/"' +
              ' data-start-date="' + escapeHtml(ev.start_date) + '"' +
              ' data-end-date="' + escapeHtml(ev.end_date || ev.start_date) + '"' +
              ' data-tag-ids="' + (ev.tag_ids || []).join(',') + '">' + (isEn() ? 'Edit' : '编辑') + '</button>' +
          '</div>' +
        '</div>' +
        '<h2 class="timeline-title">' + escapeHtml(titleText) + '</h2>' +
        '<p class="timeline-desc">' + escapeHtml(descText) + '</p>' +
      '</article>'
    );
  }

  function buildPetPostCardHtml(post, filterBase) {
    var titleText = isEn() ? (post.title_en || post.title) : post.title;
    var excerptText = isEn() ? (post.excerpt_en || post.excerpt) : post.excerpt;
    var pTags = (post.tag_ids || []).map(tagById).filter(Boolean);
    var dateLabel = formatShortDateRange(post.date, post.date);
    var url = postUrl(post);
    var tagHtml = pTags.map(function (t) {
      return '<a href="' + filterBase + '?tag=' + encodeURIComponent(t.name) + '" class="tag-pill"># ' + escapeHtml(tagLabel(t)) + '</a>';
    }).join('');
    return (
      '<article class="card card-compact card-hover timeline-item timeline-post-item">' +
        '<span class="timeline-dot timeline-dot-post"></span>' +
        '<div class="post-meta">' +
          '<span class="mono">' + escapeHtml(dateLabel) + '</span>' +
          '<span class="badge badge-rose">' + (isEn() ? 'Article' : '长文') + '</span>' +
          '<span>· ' + post.views + (isEn() ? ' views' : ' 次阅读') + '</span>' +
          tagHtml +
        '</div>' +
        '<h2 class="post-card-title" style="margin-top:0.35rem;"><a href="' + url + '">' + escapeHtml(titleText) + '</a></h2>' +
        '<p class="post-excerpt">' + escapeHtml(excerptText) + '</p>' +
        '<div class="post-footer" style="margin-top:0.65rem;">' +
          '<span class="muted" style="font-size:0.76rem;">' + escapeHtml(isEn() ? (post.author_en || post.author) : post.author) + '</span>' +
          '<a href="' + url + '" style="font-size:0.84rem;font-weight:500;">' + (isEn() ? 'Read more →' : '阅读全文 →') + '</a>' +
        '</div>' +
      '</article>'
    );
  }

  function hydrateHomeOrPet() {
    var isPet = PAGE_KIND === 'pet';
    var params = new URLSearchParams(window.location.search);
    var selectedTag = (params.get('tag') || '').trim();
    var selectedType = isPet ? (params.get('type') || 'all').trim().toLowerCase() : 'events';
    var reqYear = Number(params.get('year') || '0');
    var filterBase = isPet ? './' : './';

    // Sync #timeline-all-tags JSON
    var allTagsEl = document.getElementById('timeline-all-tags');
    if (allTagsEl) {
      allTagsEl.textContent = JSON.stringify(state.tags.map(function (t) {
        return { id: t.id, name: t.name, title: tagLabel(t) };
      }));
    }

    // Sync composer checkboxes
    var catRow = document.querySelector('.composer-category-row');
    if (catRow) {
      var labelSpan = catRow.querySelector('.composer-mini-label');
      var newInput = catRow.querySelector('.composer-new-tag-input');
      catRow.querySelectorAll('.chip-checkbox').forEach(function (n) { n.remove(); });
      state.tags.forEach(function (t) {
        var lbl = document.createElement('label');
        lbl.className = 'chip-checkbox';
        lbl.innerHTML = '<input type="checkbox" name="tags" value="' + t.id + '"><span># ' + escapeHtml(tagLabel(t)) + '</span>';
        catRow.insertBefore(lbl, newInput);
      });
      if (labelSpan && isEn()) labelSpan.textContent = 'Tags:';
    }

    // Gather matching items
    var baseEvents = state.events.filter(function (e) {
      return isPet ? e.book === 'pet_column' : e.book !== 'pet_column';
    });
    var basePosts = isPet
      ? state.posts.filter(function (p) { return p.book_name === 'pet_column'; })
      : [];

    // Update hero tagline counts
    var heroTagline = document.querySelector('.hero-tagline');
    if (heroTagline) {
      var postCount = isPet ? basePosts.length : state.posts.length;
      heroTagline.textContent = isEn()
        ? (baseEvents.length + ' moments · ' + postCount + ' journal entries')
        : ('共记录了 ' + baseEvents.length + ' 段时光 · ' + postCount + ' 篇文章');
    }

    // Update pet type filter counts
    if (isPet) {
      var typeLinks = document.querySelectorAll('.hero-card .filter-bar .filter-pill');
      var totalCount = baseEvents.length + basePosts.length;
      var labels = isEn()
        ? ['All (' + totalCount + ')', 'Moments (' + baseEvents.length + ')', 'Articles (' + basePosts.length + ')']
        : ['全部 (' + totalCount + ')', '时光 (' + baseEvents.length + ')', '文章 (' + basePosts.length + ')'];
      var types = ['all', 'events', 'posts'];
      typeLinks.forEach(function (a, idx) {
        if (!types[idx]) return;
        a.textContent = labels[idx];
        a.classList.toggle('is-active', selectedType === types[idx]);
        var q = [];
        if (types[idx] !== 'all') q.push('type=' + types[idx]);
        if (selectedTag) q.push('tag=' + encodeURIComponent(selectedTag));
        a.setAttribute('href', './' + (q.length ? '?' + q.join('&') : ''));
      });
    }

    // Filter by tag
    var tagObj = selectedTag ? state.tags.find(function (t) { return t.name === selectedTag; }) : null;
    var filteredEvents = baseEvents.filter(function (e) {
      return !tagObj || (e.tag_ids || []).indexOf(tagObj.id) !== -1;
    });
    var filteredPosts = basePosts.filter(function (p) {
      return !tagObj || (p.tag_ids || []).indexOf(tagObj.id) !== -1;
    });

    // Rebuild tag filter bar above timeline
    var allFilterBars = document.querySelectorAll('.filter-bar');
    var tagFilterBar = isPet ? allFilterBars[1] : allFilterBars[0];
    if (tagFilterBar) {
      var usedTagIds = {};
      baseEvents.forEach(function (e) { (e.tag_ids || []).forEach(function (id) { usedTagIds[id] = true; }); });
      basePosts.forEach(function (p) { (p.tag_ids || []).forEach(function (id) { usedTagIds[id] = true; }); });
      var usedTags = state.tags.filter(function (t) { return usedTagIds[t.id]; });
      var typeQ = (isPet && selectedType !== 'all') ? ('type=' + selectedType) : '';
      var barHtml = '<a href="./' + (typeQ ? '?' + typeQ : '') + '" class="filter-pill' + (!selectedTag ? ' is-active' : '') + '">' + (isEn() ? 'All Tags' : (isPet ? '全部标签' : '全部')) + '</a>';
      usedTags.forEach(function (t) {
        var qs = 'tag=' + encodeURIComponent(t.name) + (typeQ ? '&' + typeQ : '');
        barHtml += '<a href="./?' + qs + '" class="filter-pill' + (selectedTag === t.name ? ' is-active' : '') + '"># ' + escapeHtml(tagLabel(t)) + '</a>';
      });
      tagFilterBar.innerHTML = barHtml;
    }

    // Build combined sorted list grouped by year
    var combined = [];
    if (!isPet || selectedType === 'all' || selectedType === 'events') {
      filteredEvents.forEach(function (e) {
        combined.push({ kind: 'event', date: e.start_date || '2026-01-01', id: e.id, item: e });
      });
    }
    if (isPet && (selectedType === 'all' || selectedType === 'posts')) {
      filteredPosts.forEach(function (p) {
        combined.push({ kind: 'post', date: p.date || '2026-01-01', id: p.id, item: p });
      });
    }
    combined.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return b.id - a.id;
    });

    var byYear = {};
    combined.forEach(function (entry) {
      var yr = Number(String(entry.date).slice(0, 4)) || 2026;
      if (!byYear[yr]) byYear[yr] = [];
      byYear[yr].push(entry);
    });
    var years = Object.keys(byYear).map(Number).sort(function (a, b) { return b - a; });
    var openYear = (reqYear && byYear[reqYear]) ? reqYear : (years[0] || 2026);

    // Replace existing year-details / empty-state nodes inside main column
    var container = allTagsEl ? allTagsEl.parentNode : null;
    if (container) {
      container.querySelectorAll('.year-details, .empty-state').forEach(function (n) { n.remove(); });
      if (!years.length) {
        var empty = document.createElement('div');
        empty.className = 'card empty-state';
        empty.textContent = isEn()
          ? 'No moments match this filter yet. Click "+ New Moment" above to add one ✨'
          : '当前筛选下还没有记录，点右上角「+ 记一条」写下新故事吧 ✨';
        container.appendChild(empty);
      } else {
        years.forEach(function (yr, idx) {
          var entries = byYear[yr];
          var det = document.createElement('details');
          det.className = 'year-group year-details';
          if (idx === 0) det.style.marginTop = '0.35rem';
          if (yr === openYear) det.setAttribute('open', '');
          var cardsHtml = entries.map(function (entry) {
            return entry.kind === 'event'
              ? buildEventCardHtml(entry.item, filterBase)
              : buildPetPostCardHtml(entry.item, filterBase);
          }).join('');
          det.innerHTML =
            '<summary class="year-divider year-summary">' +
              '<span class="year-chevron" aria-hidden="true">▸</span>' +
              '<span class="year-label">' + (isEn() ? String(yr) : (yr + ' 年度')) + '</span>' +
              '<span class="year-line"></span>' +
              '<span class="muted" style="font-size:0.78rem;">' + entries.length + (isEn() ? ' entries' : ' 条') + '</span>' +
            '</summary>' +
            '<div class="timeline-track">' + cardsHtml + '</div>';
          container.appendChild(det);
        });
      }
    }

    // Intercept timeline composer create / edit / delete
    var composer = document.querySelector('[data-timeline-composer]');
    if (composer) {
      var form = composer.querySelector('.composer-form');
      var delForm = composer.querySelector('[data-composer-delete-form]');
      if (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var fd = new FormData(form);
          var desc = String(fd.get('description') || '').trim();
          if (!desc) return;
          var title = String(fd.get('title') || '').trim() || desc.split('\n')[0].slice(0, 40);
          var startDate = String(fd.get('event_date') || new Date().toISOString().slice(0, 10));
          var endDate = String(fd.get('end_date') || startDate);
          if (endDate < startDate) endDate = startDate;
          var tagIds = fd.getAll('tags').map(Number).filter(Boolean);
          var newTagsRaw = String(fd.get('new_tags') || '');
          newTagsRaw.replace(/，/g, ',').split(',').forEach(function (part) {
            var res = findOrCreateTag(part);
            if (res.tag && tagIds.indexOf(res.tag.id) === -1) tagIds.push(res.tag.id);
          });

          var editMatch = String(form.getAttribute('action') || '').match(/\/timeline\/(\d+)\/edit\//);
          if (editMatch) {
            var editId = Number(editMatch[1]);
            var existing = state.events.find(function (ev) { return Number(ev.id) === editId; });
            if (existing) {
              existing.start_date = startDate;
              existing.end_date = endDate;
              existing.tag_ids = tagIds;
              if (isEn()) {
                existing.title_en = title;
                existing.description_en = desc;
              } else {
                existing.title = title;
                existing.description = desc;
              }
            }
          } else {
            state.events.unshift({
              id: allocId(),
              start_date: startDate,
              end_date: endDate,
              title: title,
              title_en: title,
              description: desc,
              description_en: desc,
              tag_ids: tagIds,
              book: isPet ? 'pet_column' : ''
            });
          }
          saveState(state);
          window.location.reload();
        });
      }
      if (delForm) {
        delForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var delMatch = String(delForm.getAttribute('action') || '').match(/\/timeline\/(\d+)\/delete\//);
          if (delMatch) {
            var delId = Number(delMatch[1]);
            state.events = state.events.filter(function (ev) { return Number(ev.id) !== delId; });
            saveState(state);
            window.location.reload();
          }
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     Footprints Hydrator (Feeds footprints.js BEFORE it reads #footprints-data)
     ------------------------------------------------------------------------ */
  function visitorDisplayLabel(visitor) {
    if (isEn()) {
      if (visitor === 'wanqing') return 'Maya';
      if (visitor === 'linzhou') return 'Leo';
      return 'Together';
    }
    if (visitor === 'wanqing') return '晚晴去过';
    if (visitor === 'linzhou') return '林舟去过';
    return '一起去过';
  }

  function matchMemoriesForFootprint(fp) {
    var kws = [fp.name, fp.name_en, fp.region, fp.region_en]
      .filter(Boolean)
      .map(function (s) { return String(s).toLowerCase(); })
      .filter(function (s) { return s.length >= 2; });
    var memories = [];
    state.posts.forEach(function (p) {
      if (p.book_name === 'pet_column') return;
      var hay = ((p.title || '') + ' ' + (p.title_en || '') + ' ' + (p.excerpt || '') + ' ' + (p.excerpt_en || '')).toLowerCase();
      if (kws.some(function (k) { return hay.indexOf(k) !== -1; })) {
        memories.push({
          kind: 'post',
          kind_label: isEn() ? 'Article' : '文章',
          title: isEn() ? (p.title_en || p.title) : p.title,
          date: p.date,
          url: postUrl(p)
        });
      }
    });
    state.events.forEach(function (ev) {
      if (ev.book === 'pet_column') return;
      var hay = ((ev.title || '') + ' ' + (ev.title_en || '') + ' ' + (ev.description || '') + ' ' + (ev.description_en || '')).toLowerCase();
      if (kws.some(function (k) { return hay.indexOf(k) !== -1; })) {
        var yr = String(ev.start_date || '2026').slice(0, 4);
        memories.push({
          kind: 'event',
          kind_label: isEn() ? 'Moment' : '拾光',
          title: isEn() ? (ev.title_en || ev.title) : ev.title,
          date: ev.start_date,
          url: DEMO_ROOT + '?year=' + yr + '#event-' + ev.id
        });
      }
    });
    memories.sort(function (a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });
    return memories;
  }

  function hydrateFootprints() {
    var dataEl = document.getElementById('footprints-data');
    if (!dataEl) return;

    var sorted = state.footprints.slice().sort(function (a, b) {
      var da = a.visit_date || '';
      var db = b.visit_date || '';
      if (da !== db) return da < db ? 1 : -1;
      return b.id - a.id;
    });

    var countries = {};
    var counts = { all: sorted.length, together: 0, wanqing: 0, linzhou: 0 };
    var payload = sorted.map(function (fp) {
      if (fp.country) countries[fp.country] = true;
      if (counts[fp.visitor] != null) counts[fp.visitor] += 1;
      var mems = matchMemoriesForFootprint(fp);
      return {
        id: fp.id,
        name: isEn() ? (fp.name_en || fp.name) : fp.name,
        country: fp.country, // keep ZH country for footprints.js continent/ISO lookup
        country_display: isEn() ? (fp.country_en || fp.country) : fp.country,
        region: isEn() ? (fp.region_en || fp.region) : fp.region,
        visitor: fp.visitor,
        visitor_label: visitorDisplayLabel(fp.visitor),
        latitude: Number(fp.latitude),
        longitude: Number(fp.longitude),
        visit_date: fp.visit_date || '',
        sort_date: fp.visit_date || (mems[0] ? mems[0].date : ''),
        notes: isEn() ? (fp.notes_en || fp.notes) : fp.notes,
        memories: mems.slice(0, 6),
        edit_url: '/book/footprints/' + fp.id + '/edit/',
        delete_url: '/book/footprints/' + fp.id + '/delete/'
      };
    });

    dataEl.textContent = JSON.stringify(payload);

    // Update toolbar pill counts
    var pills = document.querySelectorAll('[data-fp-filter]');
    pills.forEach(function (btn) {
      var v = btn.getAttribute('data-visitor') || '';
      if (!v) {
        btn.textContent = (isEn() ? 'All' : '全部') + ' (' + counts.all + ')';
      } else if (v === 'together') {
        btn.innerHTML = '<span class="fp-dot fp-dot-together"></span> ' + (isEn() ? 'Together' : '一起去过') + ' (' + counts.together + ')';
      } else if (v === 'wanqing') {
        btn.innerHTML = '<span class="fp-dot fp-dot-wanqing"></span> ' + (isEn() ? 'Maya' : '晚晴去过') + ' (' + counts.wanqing + ')';
      } else if (v === 'linzhou') {
        btn.innerHTML = '<span class="fp-dot fp-dot-linzhou"></span> ' + (isEn() ? 'Leo' : '林舟去过') + ' (' + counts.linzhou + ')';
      }
    });

    // Update legend stat
    var legendStat = document.querySelector('.fp-legend-stat');
    if (legendStat) {
      var cCount = Object.keys(countries).length;
      legendStat.textContent = isEn()
        ? ('🌍 ' + cCount + ' countries · ' + counts.all + ' places')
        : ('🌍 ' + cCount + ' 国 · ' + counts.all + ' 处');
    }

    // Rebuild journal rows so footprints.js can bind locate/edit/delete
    var listEl = document.getElementById('fp-journal-list');
    if (listEl) {
      listEl.innerHTML = payload.map(function (fp) {
        var loc = [fp.country_display, fp.region].filter(Boolean).join(' · ');
        var memHtml = '';
        if (fp.memories.length) {
          memHtml = '<div class="fp-journal-memories">' + fp.memories.map(function (m) {
            var kindIcon = m.kind === 'post' ? (isEn() ? '📝 Article' : '📝 文章') : (isEn() ? '✨ Moment' : '✨ 拾光');
            return (
              '<a href="' + escapeHtml(m.url) + '" class="fp-mem-chip is-' + m.kind + '">' +
                '<span class="fp-mem-kind">' + kindIcon + '</span>' +
                '<span class="fp-mem-title">' + escapeHtml(m.title) + '</span>' +
                '<span class="mono fp-mem-date">' + escapeHtml(m.date) + '</span>' +
              '</a>'
            );
          }).join('') + '</div>';
        }
        return (
          '<article class="fp-journal-row is-' + fp.visitor + '" data-fp-row data-fp-id="' + fp.id + '" data-visitor="' + fp.visitor + '" data-country="' + escapeHtml(fp.country) + '" data-region="' + escapeHtml(fp.region) + '">' +
            '<div class="fp-journal-head">' +
              '<div class="fp-journal-left">' +
                '<span class="mono fp-journal-date">' + escapeHtml(fp.visit_date || '—') + '</span>' +
                '<a href="#footprints-map" class="fp-journal-place" data-fp-locate="' + fp.id + '">' + escapeHtml(fp.name) + '</a>' +
                (loc ? '<span class="fp-journal-loc">' + escapeHtml(loc) + '</span>' : '') +
                '<span class="fp-badge fp-badge-' + fp.visitor + '">' + escapeHtml(fp.visitor_label) + '</span>' +
              '</div>' +
              '<div class="fp-place-actions">' +
                '<button type="button" class="fp-action-btn" data-fp-locate="' + fp.id + '">' + (isEn() ? 'Locate' : '定位') + '</button>' +
                '<button type="button" class="fp-action-btn" data-fp-edit="' + fp.id + '">' + (isEn() ? 'Edit' : '编辑') + '</button>' +
                '<form method="post" action="' + fp.delete_url + '" style="margin:0;display:inline;" data-fp-delete-form data-fp-name="' + escapeHtml(fp.name) + '">' +
                  '<button type="submit" class="fp-action-btn fp-action-btn-danger">' + (isEn() ? 'Delete' : '删除') + '</button>' +
                '</form>' +
              '</div>' +
            '</div>' +
            (fp.notes ? '<p class="fp-journal-notes">' + escapeHtml(fp.notes) + '</p>' : '') +
            memHtml +
          '</article>'
        );
      }).join('');
    }

    // Intercept footprint add/edit/delete forms
    var fpForm = document.getElementById('footprint-form');
    if (fpForm) {
      fpForm.addEventListener('submit', function (e) {
        if (e.defaultPrevented) return;
        e.preventDefault();
        var fd = new FormData(fpForm);
        var name = String(fd.get('name') || '').trim();
        var lat = parseFloat(fd.get('latitude'));
        var lng = parseFloat(fd.get('longitude'));
        if (!name || isNaN(lat) || isNaN(lng)) return;
        var country = String(fd.get('country') || '').trim();
        var region = String(fd.get('region') || '').trim();
        var visitor = String(fd.get('visitor') || 'together');
        var visitDate = String(fd.get('visit_date') || '');
        var notes = String(fd.get('notes') || '').trim();

        var editMatch = String(fpForm.getAttribute('action') || '').match(/\/footprints\/(\d+)\/edit\//);
        if (editMatch) {
          var id = Number(editMatch[1]);
          var fp = state.footprints.find(function (x) { return Number(x.id) === id; });
          if (fp) {
            if (isEn()) { fp.name_en = name; fp.region_en = region; fp.notes_en = notes; }
            else { fp.name = name; fp.region = region; fp.notes = notes; }
            if (country) fp.country = country;
            fp.visitor = visitor;
            fp.latitude = lat;
            fp.longitude = lng;
            fp.visit_date = visitDate;
          }
        } else {
          state.footprints.unshift({
            id: allocId(),
            name: name,
            name_en: name,
            country: country,
            country_en: country,
            region: region,
            region_en: region,
            visitor: visitor,
            latitude: lat,
            longitude: lng,
            visit_date: visitDate || new Date().toISOString().slice(0, 10),
            notes: notes,
            notes_en: notes
          });
        }
        saveState(state);
        window.location.reload();
      });
    }

    function deleteFootprintByUrl(actionUrl) {
      var m = String(actionUrl || '').match(/\/footprints\/(\d+)\/delete\//);
      if (!m) return;
      var id = Number(m[1]);
      state.footprints = state.footprints.filter(function (x) { return Number(x.id) !== id; });
      saveState(state);
      window.location.reload();
    }

    document.addEventListener('submit', function (e) {
      var f = e.target;
      if (f && f.matches && f.matches('[data-fp-delete-form]')) {
        if (e.defaultPrevented) return;
        e.preventDefault();
        deleteFootprintByUrl(f.getAttribute('action'));
      }
    });

    // Catch native popupDeleteForm.submit() called by footprints.js
    var popupDel = document.getElementById('fp-popup-delete-form');
    if (popupDel) {
      popupDel.submit = function () {
        deleteFootprintByUrl(popupDel.getAttribute('action'));
      };
    }
  }

  /* ------------------------------------------------------------------------
     Jar / Milestones Hydrator (Dynamic SVG Weight Trend Charts + Table)
     ------------------------------------------------------------------------ */
  function buildWeightChartSvg(records, color, targetVal, unit) {
    var ordered = records.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return a.id - b.id;
    });
    if (!ordered.length) return '';
    var vals = ordered.map(function (r) { return Number(r.weight); }).concat([Number(targetVal)]);
    var minV = Math.min.apply(null, vals) - 1.5;
    var maxV = Math.max.apply(null, vals) + 1.5;
    if (maxV <= minV) maxV = minV + 6;
    var width = 560, height = 170, padX = 46, padTop = 24, padBottom = 34;
    var plotW = width - padX * 2, plotH = height - padTop - padBottom;
    function toY(v) { return +(padTop + (1 - (v - minV) / (maxV - minV)) * plotH).toFixed(1); }

    var count = ordered.length;
    var step = Math.max(1, Math.ceil(count / 8));
    var pts = [];
    var dotsHtml = [];
    ordered.forEach(function (r, idx) {
      var x = count > 1 ? +(padX + (plotW * idx) / (count - 1)).toFixed(1) : +(width / 2).toFixed(1);
      var y = toY(Number(r.weight));
      pts.push(x + ',' + y);
      var dLbl = String(r.date || '').slice(5).replace('-', '/');
      dotsHtml.push(
        '<circle cx="' + x + '" cy="' + y + '" r="4.2" fill="' + color + '">' +
        '<title>' + escapeHtml(isEn() ? (r.player_en || r.player) : r.player) + ' ' + dLbl + ': ' + Number(r.weight).toFixed(1) + ' ' + unit + '</title></circle>'
      );
      if (idx % step === 0 || idx === count - 1) {
        dotsHtml.push('<text x="' + x + '" y="' + y + '" dy="-9" text-anchor="middle" font-size="11" fill="var(--text)">' + Number(r.weight).toFixed(1) + '</text>');
        dotsHtml.push('<text x="' + x + '" y="156" text-anchor="middle" font-size="11" fill="var(--text-muted)">' + dLbl + '</text>');
      }
    });
    var ty = toY(Number(targetVal));
    var targetLabel = (isEn() ? 'Goal ' : '目标 ') + Number(targetVal).toFixed(1) + ' ' + unit;
    return (
      '<svg viewBox="0 0 560 170" style="width:100%;min-width:360px;height:170px;display:block;">' +
        '<line x1="46" y1="24" x2="514" y2="24" stroke="var(--border)" stroke-width="1"/>' +
        '<line x1="46" y1="80" x2="514" y2="80" stroke="var(--border)" stroke-width="1"/>' +
        '<line x1="46" y1="136" x2="514" y2="136" stroke="var(--border)" stroke-width="1"/>' +
        '<text x="6" y="28" font-size="11" fill="var(--text-muted)">' + minV.toFixed(1).replace(/.*/, maxV.toFixed(1)) + '</text>' +
        '<text x="6" y="140" font-size="11" fill="var(--text-muted)">' + minV.toFixed(1) + '</text>' +
        '<line x1="46" y1="' + ty + '" x2="514" y2="' + ty + '" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="5 5"/>' +
        '<text x="410" y="' + ty + '" dy="-6" font-size="11" fill="var(--accent)">' + escapeHtml(targetLabel) + '</text>' +
        (ordered.length > 1 ? '<polyline fill="none" stroke="' + color + '" stroke-width="2.5" points="' + pts.join(' ') + '"/>' : '') +
        dotsHtml.join('') +
      '</svg>'
    );
  }

  function hydrateJar() {
    var params = new URLSearchParams(window.location.search);
    var selectedPlayer = (params.get('player') || '').trim();
    var palette = ['var(--accent)', 'var(--rose)', '#5b9bd5', '#9b7ede'];

    var grouped = {};
    state.weights.forEach(function (w) {
      if (!grouped[w.player]) grouped[w.player] = [];
      grouped[w.player].push(w);
    });
    var playerList = state.players.map(function (p) { return p.name; }).filter(function (n) { return grouped[n]; });
    Object.keys(grouped).forEach(function (n) { if (playerList.indexOf(n) === -1) playerList.push(n); });
    if (selectedPlayer && playerList.indexOf(selectedPlayer) === -1) selectedPlayer = '';

    var visiblePlayers = selectedPlayer ? [selectedPlayer] : playerList;
    var allRows = [];
    var summaries = [];

    visiblePlayers.forEach(function (pName, idx) {
      var recs = grouped[pName].slice().sort(function (a, b) {
        if (a.date !== b.date) return a.date < b.date ? -1 : 1;
        return a.id - b.id;
      });
      var pObj = state.players.find(function (p) { return p.name === pName; });
      var dispName = isEn() ? ((pObj && pObj.name_en) || recs[0].player_en || pName) : pName;
      var color = palette[playerList.indexOf(pName) % palette.length];
      var prev = null;
      recs.forEach(function (r) {
        var cur = Number(r.weight);
        var tgt = Number(r.target);
        var delta = prev == null ? null : +(cur - prev).toFixed(1);
        prev = cur;
        var diffT = +(cur - tgt).toFixed(1);
        allRows.push({
          rec: r,
          dispName: dispName,
          delta: delta,
          diffT: diffT
        });
      });
      var firstW = Number(recs[0].weight);
      var latestW = Number(recs[recs.length - 1].weight);
      var targetW = Number(recs[recs.length - 1].target);
      var unit = recs[recs.length - 1].unit || 'kg';
      var totalChg = +(latestW - firstW).toFixed(1);
      var lastChg = recs.length >= 2 ? +(latestW - Number(recs[recs.length - 2].weight)).toFixed(1) : null;
      var remaining = +(latestW - targetW).toFixed(1);
      var reached = firstW >= targetW ? latestW <= targetW : latestW >= targetW;
      var span = Math.abs(firstW - targetW);
      var done = firstW >= targetW ? (firstW - latestW) : (latestW - firstW);
      var pct = span > 0 ? Math.max(0, Math.min(100, Math.round((done / span) * 100))) : 100;

      summaries.push({
        pName: pName,
        dispName: dispName,
        color: color,
        firstW: firstW,
        firstDate: recs[0].date,
        latestW: latestW,
        targetW: targetW,
        unit: unit,
        totalChg: totalChg,
        lastChg: lastChg,
        remaining: remaining,
        reached: reached,
        pct: pct,
        count: recs.length,
        recs: recs
      });
    });

    allRows.sort(function (a, b) {
      if (a.rec.date !== b.rec.date) return a.rec.date < b.rec.date ? 1 : -1;
      return b.rec.id - a.rec.id;
    });

    function fmtDelta(d, u) {
      if (d == null) return isEn() ? 'Baseline' : '首次记录';
      if (d > 0) return '+' + d.toFixed(1) + ' ' + u;
      if (d < 0) return d.toFixed(1) + ' ' + u;
      return '0.0 ' + u;
    }

    var pageContainer = document.querySelector('.page-container');
    if (pageContainer) {
      var footer = pageContainer.querySelector('.site-footer');
      var modal = document.getElementById('add-weight-modal');
      // Remove existing cards/sections before footer/modal
      Array.prototype.slice.call(pageContainer.children).forEach(function (ch) {
        if (ch !== footer && ch !== modal && !ch.classList.contains('messages-stack')) {
          ch.remove();
        }
      });

      var frag = document.createDocumentFragment();
      // Header card
      var headerSec = document.createElement('section');
      headerSec.className = 'card';
      headerSec.style.marginBottom = '1.1rem';
      var tabsHtml = '<div class="jar-tabs" style="margin-bottom:0;">' +
        '<a href="./" class="filter-pill' + (!selectedPlayer ? ' is-active' : '') + '">' + (isEn() ? 'All Members' : '全部成员') + '</a>' +
        playerList.map(function (pn) {
          var po = state.players.find(function (p) { return p.name === pn; });
          var lbl = isEn() ? ((po && po.name_en) || pn) : pn;
          return '<a href="./?player=' + encodeURIComponent(pn) + '" class="filter-pill' + (selectedPlayer === pn ? ' is-active' : '') + '">' + escapeHtml(lbl) + '</a>';
        }).join('') +
        '</div>';
      headerSec.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;">' +
          '<div><h1 class="serif-heading" style="margin:0;font-size:1.35rem;">' + (isEn() ? 'Milestones' : '刻度') + '</h1>' +
          '<p class="muted" style="margin:0.25rem 0 0;font-size:0.84rem;">' +
            (isEn() ? ('Tracking everyday health milestones · ' + allRows.length + ' logs') : ('记录生活里的点滴变化与成长刻度 · 共 ' + allRows.length + ' 次记录')) +
          '</p></div>' +
          '<button type="button" data-modal-open="add-weight-modal" class="btn btn-primary btn-sm">' + (isEn() ? '+ Log Weight' : '+ 记录体重') + '</button>' +
        '</div>' + tabsHtml;
      frag.appendChild(headerSec);

      // Summary grid
      var sumGrid = document.createElement('section');
      sumGrid.className = 'jar-summary-grid';
      sumGrid.innerHTML = summaries.map(function (s) {
        var totalGood = (s.totalChg < 0 && s.targetW <= s.firstW) || (s.totalChg > 0 && s.targetW > s.firstW);
        var remLabel = s.reached
          ? (isEn() ? 'Goal reached' : '已达成目标')
          : ((isEn() ? 'To goal: ' : '距目标 ') + Math.abs(s.remaining).toFixed(1) + ' ' + s.unit);
        return (
          '<div class="card card-compact">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">' +
              '<strong style="font-size:0.98rem;display:inline-flex;align-items:center;gap:0.45rem;">' +
                '<span style="width:9px;height:9px;border-radius:50%;background:' + s.color + ';display:inline-block;"></span>' +
                '<span>' + escapeHtml(s.dispName) + '</span>' +
              '</strong>' +
              '<span class="mono" style="font-size:1.05rem;font-weight:700;color:var(--text);">' + s.latestW.toFixed(1) + ' ' + s.unit + '</span>' +
            '</div>' +
            '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.4rem;margin-top:0.55rem;">' +
              '<span class="badge ' + (s.totalChg === 0 ? 'badge-muted' : (totalGood ? 'badge-green' : 'badge-rose')) + '">' + (isEn() ? 'Total ' : '累计 ') + fmtDelta(s.totalChg, s.unit) + '</span>' +
              '<span class="badge badge-muted">' + (isEn() ? 'Last ' : '较上次 ') + fmtDelta(s.lastChg, s.unit) + '</span>' +
            '</div>' +
            '<div class="muted" style="display:flex;justify-content:space-between;font-size:0.78rem;margin-top:0.6rem;">' +
              '<span>' + (isEn() ? 'Goal ' : '目标 ') + s.targetW.toFixed(1) + ' ' + s.unit + '</span>' +
              '<span style="' + (s.reached ? 'color:var(--accent);font-weight:600;' : '') + '">' + remLabel + ' (' + s.pct + '%)</span>' +
            '</div>' +
            '<div class="progress-track"><div class="progress-fill" style="width:' + s.pct + '%;background-color:' + s.color + ';"></div></div>' +
            '<div class="muted" style="display:flex;justify-content:space-between;font-size:0.72rem;margin-top:0.5rem;">' +
              '<span>' + (isEn() ? 'Start ' : '初始 ') + s.firstW.toFixed(1) + ' ' + s.unit + ' (' + s.firstDate + ')</span>' +
              '<span>' + s.count + (isEn() ? ' logs' : ' 次记录') + '</span>' +
            '</div>' +
          '</div>'
        );
      }).join('');
      frag.appendChild(sumGrid);

      // SVG charts
      summaries.forEach(function (s) {
        var cSec = document.createElement('section');
        cSec.className = 'card';
        cSec.style.marginBottom = '1.15rem';
        cSec.innerHTML =
          '<div class="section-header">' +
            '<h2 class="section-title" style="color:var(--text);display:inline-flex;align-items:center;gap:0.45rem;">' +
              '<span style="width:8px;height:8px;border-radius:50%;background:' + s.color + ';display:inline-block;"></span>' +
              '<span>' + escapeHtml(s.dispName) + (isEn() ? ' · Weight Trend (' : ' · 体重变化曲线 (') + s.unit + ')</span>' +
            '</h2>' +
            '<span class="muted" style="font-size:0.76rem;">' + (isEn() ? 'Dashed: Goal ' : '虚线：目标 ') + s.targetW.toFixed(1) + ' ' + s.unit + ' · ' + (isEn() ? 'Total ' : '累计 ') + fmtDelta(s.totalChg, s.unit) + '</span>' +
          '</div>' +
          '<div class="chart-wrap">' + buildWeightChartSvg(s.recs, s.color, s.targetW, s.unit) + '</div>';
        frag.appendChild(cSec);
      });

      // Table
      var tSec = document.createElement('section');
      tSec.className = 'card table-card';
      var rowsHtml = allRows.map(function (row) {
        var r = row.rec;
        var dHtml = row.delta == null
          ? '<span class="muted">' + (isEn() ? 'Baseline' : '首次记录') + '</span>'
          : (row.delta < 0
              ? '<span class="badge badge-green">' + fmtDelta(row.delta, r.unit) + '</span>'
              : (row.delta > 0
                  ? '<span class="badge badge-rose">' + fmtDelta(row.delta, r.unit) + '</span>'
                  : '<span class="muted">0.0 ' + r.unit + '</span>'));
        var onTarget = row.diffT <= 0.05;
        var diffLabel = Math.abs(row.diffT) < 0.05
          ? (isEn() ? 'Reached' : '已达标')
          : (row.diffT > 0
              ? ((isEn() ? '+' : '差 ') + row.diffT.toFixed(1) + ' ' + r.unit)
              : ((isEn() ? 'Under by ' : '低于目标 ') + Math.abs(row.diffT).toFixed(1) + ' ' + r.unit));
        var note = isEn() ? (r.reason_en || r.reason || '-') : (r.reason || '-');
        return (
          '<tr>' +
            '<td style="font-weight:600;">' + escapeHtml(row.dispName) + '</td>' +
            '<td class="mono muted">' + escapeHtml(r.date) + '</td>' +
            '<td class="mono" style="font-weight:600;">' + Number(r.weight).toFixed(1) + ' ' + r.unit + '</td>' +
            '<td class="mono">' + dHtml + '</td>' +
            '<td class="mono muted">' + Number(r.target).toFixed(1) + ' ' + r.unit + '</td>' +
            '<td class="mono">' + (onTarget ? '<span style="color:var(--accent);font-weight:500;">' + diffLabel + '</span>' : '<span class="muted">' + diffLabel + '</span>') + '</td>' +
            '<td>' + escapeHtml(note) + '</td>' +
          '</tr>'
        );
      }).join('');
      tSec.innerHTML =
        '<div class="table-card-header">' +
          '<strong style="font-size:0.9rem;">' + (isEn() ? 'Weight Log History' : '体重变化明细') + '</strong>' +
          '<span class="muted" style="font-size:0.78rem;">' + allRows.length + (isEn() ? ' entries' : ' 条记录') + '</span>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          '<th>' + (isEn() ? 'Member' : '成员') + '</th>' +
          '<th>' + (isEn() ? 'Date' : '日期') + '</th>' +
          '<th>' + (isEn() ? 'Weight' : '实测体重') + '</th>' +
          '<th>' + (isEn() ? 'Change' : '较上次变化') + '</th>' +
          '<th>' + (isEn() ? 'Goal' : '目标') + '</th>' +
          '<th>' + (isEn() ? 'To Goal' : '距目标') + '</th>' +
          '<th>' + (isEn() ? 'Notes' : '备注') + '</th>' +
        '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';
      frag.appendChild(tSec);

      pageContainer.insertBefore(frag, modal || footer);
    }

    // Intercept add weight modal form
    var wForm = document.querySelector('#add-weight-modal form');
    if (wForm) {
      var playerSelect = wForm.querySelector('select[name="player"]');
      if (playerSelect && isEn()) {
        Array.prototype.slice.call(playerSelect.options).forEach(function (opt) {
          var p = state.players.find(function (x) { return String(x.id) === String(opt.value) || x.name === opt.textContent; });
          if (p && p.name_en) opt.textContent = p.name_en;
        });
      }
      wForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(wForm);
        var pid = Number(fd.get('player'));
        var pObj = state.players.find(function (x) { return Number(x.id) === pid; }) || state.players[0];
        var wt = parseFloat(fd.get('weight'));
        var tgt = parseFloat(fd.get('target'));
        if (isNaN(wt) || isNaN(tgt)) return;
        state.weights.push({
          id: allocId(),
          player_id: pObj.id,
          player: pObj.name,
          player_en: pObj.name_en || pObj.name,
          date: String(fd.get('date') || new Date().toISOString().slice(0, 10)),
          weight: wt,
          target: tgt,
          unit: String(fd.get('unit') || 'kg'),
          reason: String(fd.get('reason') || '').trim(),
          reason_en: String(fd.get('reason') || '').trim()
        });
        saveState(state);
        window.location.reload();
      });
    }
  }

  /* ------------------------------------------------------------------------
     Sidebar & Post List / Detail / Editor / Search Hydrators
     ------------------------------------------------------------------------ */
  function hydrateSidebar() {
    var recentList = document.querySelector('.side-col .widget-list');
    if (recentList) {
      var sorted = state.posts.slice().sort(function (a, b) {
        return a.date < b.date ? 1 : (a.date > b.date ? -1 : b.id - a.id);
      }).slice(0, 5);
      recentList.innerHTML = sorted.map(function (p) {
        return '<li><a href="' + postUrl(p) + '"><span>' + escapeHtml(isEn() ? (p.title_en || p.title) : p.title) + '</span></a></li>';
      }).join('');
    }
    var tagList = document.getElementById('sidebar-tag-list');
    if (tagList) {
      tagList.innerHTML = state.tags.map(function (t) {
        var cnt = tagPostCount(t.id, '');
        return (
          '<a href="' + DEMO_ROOT + 'tag/' + encodeURIComponent(t.name) + '/" class="tag-pill" data-sidebar-tag-id="' + t.id + '">' +
            '<span>' + escapeHtml(tagLabel(t)) + '</span>' +
            (cnt ? '<span class="tag-pill-count">' + cnt + '</span>' : '') +
          '</a>'
        );
      }).join('');
    }
  }

  function hydratePostList() {
    hydrateSidebar();
    var stack = document.querySelector('.post-stack');
    if (!stack) return;
    var path = window.location.pathname;
    var list = state.posts.slice();

    if (PAGE_KIND === 'together') {
      list = list.filter(function (p) { return p.book_name === 'together'; });
    } else if (PAGE_KIND === 'tag') {
      var tm = path.match(/\/tag\/([^/]+)\/?$/);
      var tagName = tm ? decodeURIComponent(tm[1]) : '';
      var tObj = state.tags.find(function (t) { return t.name === tagName; });
      if (tObj) {
        list = list.filter(function (p) { return (p.tag_ids || []).indexOf(tObj.id) !== -1; });
        var heading = document.querySelector('.main-col .serif-heading');
        if (heading) heading.textContent = tagLabel(tObj);
      }
    } else if (PAGE_KIND === 'archive') {
      var am = path.match(/\/archives\/(\d{4})\/(\d{1,2})\/?$/);
      if (am) {
        var ym = am[1] + '-' + String(Number(am[2])).padStart(2, '0');
        list = list.filter(function (p) { return String(p.date || '').indexOf(ym) === 0; });
      }
    }

    list.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return b.id - a.id;
    });

    // Respect page/2 if on paginated URL
    var pageMatch = path.match(/\/page\/(\d+)\/?$/);
    var pageNum = pageMatch ? Number(pageMatch[1]) : 1;
    var pageSize = (PAGE_KIND === 'posts' || PAGE_KIND === 'together') ? 5 : 50;
    var slice = list.slice((pageNum - 1) * pageSize, pageNum * pageSize);

    stack.innerHTML = slice.map(function (p) {
      var url = postUrl(p);
      var title = isEn() ? (p.title_en || p.title) : p.title;
      var excerpt = isEn() ? (p.excerpt_en || p.excerpt) : p.excerpt;
      var author = isEn() ? (p.author_en || p.author) : p.author;
      var pTags = (p.tag_ids || []).map(tagById).filter(Boolean);
      var badge = PAGE_KIND === 'together'
        ? ''
        : '<a href="' + bookUrl(p.book_name) + '" class="badge badge-green">' + escapeHtml(bookLabel(p.book_name)) + '</a>';
      var ymParts = String(p.date || '2026-01-01').split('-');
      var archUrl = DEMO_ROOT + 'archives/' + ymParts[0] + '/' + Number(ymParts[1]) + '/';
      return (
        '<article class="card card-hover post post-' + p.id + '">' +
          '<div class="post-meta">' +
            badge +
            '<a href="' + archUrl + '" class="muted"><time>' + escapeHtml(formatDateDisplay(p.date)) + '</time></a>' +
            '<span>· ' + escapeHtml(author) + '</span>' +
            '<span>· ' + p.views + (isEn() ? ' views' : ' 次阅读') + '</span>' +
          '</div>' +
          '<h2 class="post-card-title"><a href="' + url + '">' + escapeHtml(title) + '</a></h2>' +
          '<p class="post-excerpt">' + escapeHtml(excerpt) + '</p>' +
          '<div class="post-footer">' +
            '<div class="tag-list">' +
              pTags.map(function (t) {
                return '<a href="' + DEMO_ROOT + 'tag/' + encodeURIComponent(t.name) + '/" class="tag-pill"># ' + escapeHtml(tagLabel(t)) + '</a>';
              }).join('') +
            '</div>' +
            '<a href="' + url + '" style="font-size:0.84rem;font-weight:500;">' + (isEn() ? 'Read more →' : '阅读全文 →') + '</a>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function hydratePostDetail() {
    hydrateSidebar();
    var post = null;
    if (PAGE_KIND === 'post_custom') {
      var idParam = new URLSearchParams(window.location.search).get('id');
      post = state.posts.find(function (p) { return String(p.id) === String(idParam); }) || state.posts[0];
    } else {
      var sm = window.location.pathname.match(/\/post\/([^/]+)\/?$/);
      var slug = sm ? decodeURIComponent(sm[1]) : '';
      post = state.posts.find(function (p) { return p.slug === slug; }) || state.posts[0];
    }
    if (!post) return;

    var title = isEn() ? (post.title_en || post.title) : post.title;
    var author = isEn() ? (post.author_en || post.author) : post.author;
    document.title = title + ' · ' + (isEn() ? 'Keepsake Space' : '拾光手记');

    var h1 = document.querySelector('.article-title');
    if (h1) h1.textContent = title;

    var metaTime = document.querySelector('.article-header time');
    if (metaTime) metaTime.textContent = formatDateDisplay(post.date);

    var bookBadge = document.querySelector('.article-header .badge-green');
    if (bookBadge) {
      bookBadge.textContent = bookLabel(post.book_name);
      bookBadge.setAttribute('href', bookUrl(post.book_name));
    }

    var metaSpans = document.querySelectorAll('.article-header .post-meta span');
    metaSpans.forEach(function (sp) {
      if (sp.textContent.indexOf('次阅读') !== -1 || sp.textContent.indexOf('views') !== -1) {
        sp.textContent = '· ' + post.views + (isEn() ? ' views' : ' 次阅读');
      } else if (sp.textContent.trim().indexOf('· ') === 0 && sp.textContent.trim().length < 18) {
        sp.textContent = '· ' + author;
      }
    });

    // Update edit link
    var editLink = document.querySelector('.article-header a[href*="editor"]');
    if (editLink) editLink.setAttribute('href', DEMO_ROOT + 'editor/?edit=' + post.id);

    // Update fireworks duration & button
    var fwDur = post.firework_duration || (/anniversary|birthday/i.test(post.slug || post.name || '') ? 10 : 0);
    var fwBtn = document.getElementById('firework-trigger');
    if (fwDur > 0) {
      document.body.setAttribute('data-firework-duration', String(fwDur));
      if (!fwBtn && editLink) {
        fwBtn = document.createElement('button');
        fwBtn.type = 'button';
        fwBtn.id = 'firework-trigger';
        fwBtn.className = 'btn btn-sm btn-rose';
        fwBtn.textContent = isEn() ? '🎆 Replay Fireworks' : '🎆 再放一次烟花';
        editLink.parentNode.insertBefore(fwBtn, editLink);
      }
    } else {
      document.body.removeAttribute('data-firework-duration');
      if (fwBtn) fwBtn.remove();
    }

    // Update rendered body + TOC
    var bodyHtml, tocHtml;
    if (post.custom || post.edited) {
      var res = renderLocalMarkdown(isEn() ? (post.body_en || post.body) : post.body);
      bodyHtml = res.html;
      tocHtml = res.toc;
    } else {
      bodyHtml = (isEn() && post.body_html_en ? post.body_html_en : post.body_html_zh) || renderLocalMarkdown(post.body).html;
      tocHtml = (isEn() && post.toc_en != null ? post.toc_en : post.toc_zh) || '';
      // Fix relative static art links
      bodyHtml = bodyHtml.replace(/(src|href)="\/static\//g, '$1="' + DEMO_ROOT + 'static/');
    }

    var prose = document.querySelector('.article-shell .prose');
    if (prose) prose.innerHTML = bodyHtml;

    var tocWidget = document.querySelector('.toc-widget');
    if (tocWidget && tocHtml) {
      tocWidget.innerHTML = '<h3 class="widget-title"><span>' + (isEn() ? 'Contents' : '文章目录') + '</span></h3>' + tocHtml;
    }

    // Update inline tag manager URLs and JSON scripts
    var tagMgr = document.querySelector('[data-post-tag-manager]');
    if (tagMgr) {
      tagMgr.setAttribute('data-post-id', String(post.id));
      tagMgr.setAttribute('data-add-url', '/book/api/posts/' + post.id + '/tags/add/');
      tagMgr.setAttribute('data-remove-url-template', '/book/api/posts/' + post.id + '/tags/0/remove/');
      var allTagsJson = tagMgr.querySelector('[data-post-all-tags]');
      var curTagsJson = tagMgr.querySelector('[data-post-current-tags]');
      var curTags = (post.tag_ids || []).map(tagById).filter(Boolean).map(function (t) { return serializeTag(t, ''); });
      if (allTagsJson) allTagsJson.textContent = JSON.stringify(state.tags.map(function (t) { return serializeTag(t, ''); }));
      if (curTagsJson) curTagsJson.textContent = JSON.stringify(curTags);
      // Pre-render chips so initial display matches sandbox state
      var listEl = tagMgr.querySelector('[data-post-tag-list]');
      var adder = tagMgr.querySelector('.inline-tag-adder');
      if (listEl && adder) {
        listEl.querySelectorAll('.tag-chip-editable').forEach(function (n) { n.remove(); });
        curTags.forEach(function (t) {
          var chip = document.createElement('span');
          chip.className = 'tag-chip-editable';
          chip.setAttribute('data-tag-id', String(t.id));
          chip.innerHTML =
            '<a href="' + t.url + '" class="tag-chip-link"># ' + escapeHtml(t.title) + '</a>' +
            '<button type="button" class="tag-chip-remove" data-remove-post-tag="' + t.id + '" aria-label="Remove">×</button>';
          listEl.insertBefore(chip, adder);
        });
      }
    }
  }

  function hydrateEditor() {
    var editorRoot = document.querySelector('[data-post-editor]');
    if (!editorRoot) return;
    var params = new URLSearchParams(window.location.search);
    var editId = params.get('edit');
    var defaultBook = params.get('book') || 'together';
    var editPost = editId ? state.posts.find(function (p) { return String(p.id) === String(editId); }) : null;

    var form = editorRoot.querySelector('[data-editor-form]');
    var titleInp = editorRoot.querySelector('[data-editor-title]');
    var bodyArea = editorRoot.querySelector('[data-editor-body]');
    var bookSel = document.getElementById('id_editor_book');
    var dateInp = document.getElementById('id_editor_date');
    var nameInp = document.getElementById('id_editor_name');
    var excerptInp = document.getElementById('id_editor_excerpt');
    var selectedWrap = editorRoot.querySelector('[data-selected-tags]');
    var allTagsScript = editorRoot.querySelector('[data-editor-all-tags]');
    var quickWrap = editorRoot.querySelector('[data-editor-quick-tags]');

    if (allTagsScript) {
      allTagsScript.textContent = JSON.stringify(state.tags.map(function (t) {
        return { id: t.id, name: t.name, title: tagLabel(t) };
      }));
    }
    if (quickWrap) {
      quickWrap.innerHTML = state.tags.map(function (t) {
        var picked = editPost && (editPost.tag_ids || []).indexOf(t.id) !== -1;
        return '<button type="button" class="quick-tag-btn' + (picked ? ' is-picked' : '') + '" data-quick-tag-id="' + t.id + '" data-quick-tag-title="' + escapeHtml(tagLabel(t)) + '"># ' + escapeHtml(tagLabel(t)) + '</button>';
      }).join('');
    }
    if (bookSel) {
      Array.prototype.slice.call(bookSel.options).forEach(function (opt) {
        var bObj = state.books.find(function (b) { return String(b.id) === String(opt.value); });
        if (bObj) opt.textContent = bookLabel(bObj.name);
        if (!editPost && bObj && (bObj.name === defaultBook || (defaultBook === 'pet' && bObj.name === 'pet_column'))) {
          opt.selected = true;
        }
      });
    }

    if (editPost) {
      editorRoot.setAttribute('data-draft-key', 'keepsake-draft-post-' + editPost.id);
      if (titleInp) titleInp.value = isEn() ? (editPost.title_en || editPost.title) : editPost.title;
      if (bodyArea) bodyArea.value = isEn() ? (editPost.body_en || editPost.body) : editPost.body;
      if (dateInp) dateInp.value = editPost.date || '';
      if (nameInp) nameInp.value = editPost.slug || editPost.name || '';
      if (excerptInp) excerptInp.value = isEn() ? (editPost.excerpt_en || editPost.excerpt) : editPost.excerpt;
      if (bookSel) bookSel.value = String(editPost.book_id);
      if (selectedWrap) {
        selectedWrap.innerHTML = (editPost.tag_ids || []).map(tagById).filter(Boolean).map(function (t) {
          var tl = tagLabel(t);
          return (
            '<span class="tag-chip is-active" data-tag-chip="' + t.id + '" data-tag-title="' + escapeHtml(tl) + '">' +
              '<span># ' + escapeHtml(tl) + '</span>' +
              '<button type="button" class="tag-chip-remove" data-remove-chip aria-label="Remove">×</button>' +
              '<input type="hidden" name="tags" value="' + t.id + '">' +
            '</span>'
          );
        }).join('');
      }
      document.querySelectorAll('.editor-topbar button[type="submit"], .editor-bottom-actions button[type="submit"]').forEach(function (b) {
        b.textContent = isEn() ? 'Save Changes' : '保存修改';
      });
      var backBtn = document.querySelector('.editor-topbar-left a');
      if (backBtn) {
        backBtn.setAttribute('href', postUrl(editPost));
        backBtn.textContent = isEn() ? '← Back to Article' : '← 返回文章';
      }
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(form);
        var title = String(fd.get('title') || '').trim();
        var body = String(fd.get('body') || '').trim();
        if (!title || !body) return;
        var bookId = Number(fd.get('book')) || (state.books[0] ? state.books[0].id : 1);
        var bObj = state.books.find(function (b) { return Number(b.id) === bookId; }) || { id: bookId, name: 'together', title: '手记' };
        var dateStr = String(fd.get('post_date') || new Date().toISOString().slice(0, 10));
        var excerpt = String(fd.get('excerpt') || '').trim() || body.replace(/[#>*`!\[\]()]/g, '').slice(0, 88);
        var tagIds = fd.getAll('tags').map(Number).filter(Boolean);
        var manualName = String(fd.get('name') || '').trim();
        var rendered = renderLocalMarkdown(body);

        if (editPost) {
          if (isEn()) {
            editPost.title_en = title;
            editPost.body_en = body;
            editPost.excerpt_en = excerpt;
          } else {
            editPost.title = title;
            editPost.body = body;
            editPost.excerpt = excerpt;
          }
          editPost.date = dateStr;
          editPost.book_id = bObj.id;
          editPost.book_name = bObj.name;
          editPost.tag_ids = tagIds;
          editPost.edited = true;
          if (/anniversary|birthday/i.test(manualName)) editPost.firework_duration = 10;
          saveState(state);
          window.location.href = postUrl(editPost);
        } else {
          var newId = allocId();
          var slug = manualName ? slugifyLocal(manualName) : ('story_' + newId);
          var newPost = {
            id: newId,
            name: slug,
            slug: slug,
            custom: true,
            edited: true,
            title: title,
            title_en: title,
            excerpt: excerpt,
            excerpt_en: excerpt,
            body: body,
            body_en: body,
            body_html_zh: rendered.html,
            body_html_en: rendered.html,
            toc_zh: rendered.toc,
            toc_en: rendered.toc,
            date: dateStr,
            book_id: bObj.id,
            book_name: bObj.name,
            book_title: bObj.title,
            book_title_en: bookLabel(bObj.name),
            author: '林舟',
            author_en: 'Leo',
            views: 1,
            tag_ids: tagIds,
            firework_duration: /anniversary|birthday/i.test(slug) ? 10 : 0
          };
          state.posts.unshift(newPost);
          saveState(state);
          window.location.href = postUrl(newPost);
        }
      });
    }
  }

  function hydrateSearch() {
    hydrateSidebar();
    var q = (new URLSearchParams(window.location.search).get('q') || '').trim();
    var searchInp = document.getElementById('header-search-input');
    if (searchInp && q) searchInp.value = q;

    var mainCol = document.querySelector('.main-col');
    if (!mainCol) return;

    function hl(text, query) {
      var safe = escapeHtml(text || '');
      if (!query) return safe;
      var esc = escapeHtml(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return safe.replace(new RegExp('(' + esc + ')', 'gi'), '<span class="highlighted">$1</span>');
    }

    var heading = mainCol.querySelector('.serif-heading');
    if (heading) {
      heading.textContent = q
        ? (isEn() ? ('Search results for "' + q + '"') : ('搜索结果：“' + q + '”'))
        : (isEn() ? 'Search Space' : '站内搜索');
    }

    mainCol.querySelectorAll('.post-stack, .empty-state, .pagination').forEach(function (n) { n.remove(); });
    if (!q) {
      var hint = document.createElement('div');
      hint.className = 'card empty-state';
      hint.textContent = isEn()
        ? 'Click the magnifying glass in the top bar to search articles and moments (try "Kyoto", "aurora", or "Mochi").'
        : '点击顶部放大镜输入关键词搜索文章与拾光（例如：京都、极光、年糕、酸种）。';
      mainCol.appendChild(hint);
      return;
    }

    var ql = q.toLowerCase();
    var matches = [];
    state.posts.forEach(function (p) {
      var hay = ((p.title || '') + ' ' + (p.title_en || '') + ' ' + (p.body || '') + ' ' + (p.body_en || '')).toLowerCase();
      if (hay.indexOf(ql) !== -1) {
        matches.push({
          kind: 'post',
          badge: bookLabel(p.book_name),
          badgeUrl: bookUrl(p.book_name),
          date: p.date,
          title: isEn() ? (p.title_en || p.title) : p.title,
          snippet: (isEn() ? (p.excerpt_en || p.excerpt) : p.excerpt) || '',
          url: postUrl(p),
          views: p.views
        });
      }
    });
    state.events.forEach(function (ev) {
      var hay = ((ev.title || '') + ' ' + (ev.title_en || '') + ' ' + (ev.description || '') + ' ' + (ev.description_en || '')).toLowerCase();
      if (hay.indexOf(ql) !== -1) {
        var yr = String(ev.start_date || '2026').slice(0, 4);
        matches.push({
          kind: 'event',
          badge: isEn() ? 'Moment' : '拾光',
          badgeUrl: ev.book === 'pet_column' ? (DEMO_ROOT + 'pet/') : DEMO_ROOT,
          date: ev.start_date,
          title: isEn() ? (ev.title_en || ev.title) : ev.title,
          snippet: isEn() ? (ev.description_en || ev.description) : ev.description,
          url: (ev.book === 'pet_column' ? (DEMO_ROOT + 'pet/') : DEMO_ROOT) + '?year=' + yr + '#event-' + ev.id
        });
      }
    });

    if (!matches.length) {
      var none = document.createElement('div');
      none.className = 'card empty-state';
      none.textContent = isEn() ? 'No matching memories found.' : '没有找到相关内容！';
      mainCol.appendChild(none);
      return;
    }

    var stack = document.createElement('div');
    stack.className = 'post-stack';
    stack.innerHTML = matches.map(function (m) {
      return (
        '<article class="card card-hover post">' +
          '<div class="post-meta">' +
            '<a href="' + m.badgeUrl + '" class="badge ' + (m.kind === 'post' ? 'badge-green' : 'badge-rose') + '">' + escapeHtml(m.badge) + '</a>' +
            '<time>' + escapeHtml(formatDateDisplay(m.date)) + '</time>' +
          '</div>' +
          '<h2 class="post-card-title"><a href="' + m.url + '">' + hl(m.title, q) + '</a></h2>' +
          '<p class="post-excerpt">' + hl(m.snippet.slice(0, 180), q) + '</p>' +
          '<div class="post-footer"><span></span><a href="' + m.url + '" style="font-size:0.84rem;font-weight:500;">' + (isEn() ? 'Open →' : '查看详情 →') + '</a></div>' +
        '</article>'
      );
    }).join('');
    mainCol.appendChild(stack);
  }

  /* ------------------------------------------------------------------------
     7. Bilingual UI Chrome Translator (ZH <-> EN)
     ------------------------------------------------------------------------ */
  var ZH_TO_EN_EXACT = {
    '拾光手记': 'Keepsake Space',
    '拾光': 'Moments',
    '手记': 'Journal',
    '刻度': 'Milestones',
    '足迹': 'Footprints',
    '年糕专栏': "Mochi's Corner",
    '林舟': 'Leo',
    '晚晴': 'Maya',
    '舟': 'L',
    '晴': 'M',
    '拾': 'K',
    '已经一起走过': 'Together for',
    '年糕到家已经': 'Mochi home for',
    '+ 记一条': '+ New Moment',
    '+ 写一篇': '+ Write Post',
    '+ 添加足迹': '+ Add Place',
    '+ 添加标签': '+ Add Tag',
    '+ 标签': '+ Tag',
    '+ 新建': '+ Create',
    '全部文章': 'All Articles',
    '全部文章 →': 'All Articles →',
    '全部 →': 'All →',
    '← 返回文章列表': '← All Articles',
    '← 返回列表': '← Back to List',
    '← 返回文章': '← Back to Article',
    '最新文章': 'Recent Posts',
    '存档': 'Archives',
    '标签': 'Tags',
    '管理': 'Manage',
    '文章目录': 'Contents',
    '管理文章标签': 'Manage Article Tags',
    '搜索': 'Search',
    '收起': 'Close',
    '取消': 'Cancel',
    '编辑': 'Edit',
    '删除': 'Delete',
    '定位': 'Locate',
    '添加': 'Add',
    '发布时光': 'Post Moment',
    '更新时光': 'Save Moment',
    '发布文章': 'Publish Article',
    '保存修改': 'Save Changes',
    '保存记录': 'Save Log',
    '保存足迹': 'Save Place',
    '更新足迹': 'Update Place',
    '新增足迹': 'Add Footprint',
    '新增体重记录': 'Log Weight Entry',
    '切换手动输入': 'Manual Coordinates',
    '切换搜索地点': 'Search by Place',
    '🔍 搜索': '🔍 Search',
    '🏷️ 地名': '🏷️ Labels',
    '全球': 'World',
    '美洲': 'Americas',
    '欧洲': 'Europe',
    '亚洲': 'Asia',
    '足迹与回忆': 'Footprints & Memories',
    '查看全部': 'Show All',
    '一起去过': 'Together',
    '晚晴去过': 'Maya',
    '林舟去过': 'Leo',
    '拖动滑动 · 放大可看精细地图': 'Drag to pan · Scroll to zoom',
    '🎆 再放一次烟花': '🎆 Replay Fireworks',
    '✎ 编辑': '✎ Edit',
    '表情': 'Emoji',
    '跨天事件': 'Multi-day',
    '开始日期': 'Start Date',
    '结束日期': 'End Date',
    '正在编辑时光记录': 'Editing Moment',
    '不再需要这条记录？': 'No longer need this moment?',
    '删除这条记录': 'Delete Moment',
    '草稿自动保存': 'Auto-save draft',
    '编辑模式': 'Edit Mode',
    '分栏': 'Split',
    '预览': 'Preview',
    '实时预览': 'Live Preview',
    '已同步': 'Synced',
    '所属栏目': 'Collection',
    '文章日期': 'Publish Date',
    '更多设置（自定义短名 / 烟花彩蛋 / 摘要）': 'Advanced (Custom Slug / Fireworks Easter Egg / Excerpt)',
    '英文短名 Name / Slug（留空自动翻译）': 'Custom Slug (include "anniversary" for fireworks)',
    '文章摘要（留空自动从正文截取）': 'Excerpt (auto-generated if blank)',
    'Ctrl / ⌘ + Enter 快速提交': 'Ctrl / ⌘ + Enter to publish',
    '• 列表': '• List',
    '1. 列表': '1. List',
    '🔗 链接': '🔗 Link',
    '🖼️ 插图': '🖼️ Image',
    '图片链接或 Google Photos 分享链接': 'Image URL',
    '描述（普通图片可选）': 'Caption (optional)',
    '插入到正文': 'Insert Image',
    '记录人': 'Member',
    '日期': 'Date',
    '实测体重': 'Weight',
    '目标体重': 'Target Weight',
    '单位': 'Unit',
    '备注（可选）': 'Notes (optional)',
    '搜索地点（支持中英文城市、景点或国家）': 'Search Place (city, landmark, or country)',
    '地点名称': 'Place Name',
    '国家 / 地区': 'Country / Region',
    '省 / 州 / 区域（可选）': 'State / Region (optional)',
    '谁去过': 'Visited By',
    '到访日期（可选）': 'Visit Date (optional)',
    '纬度': 'Lat',
    '经度': 'Lng',
    '回忆备注（可选）': 'Memory Notes (optional)',
    '请先搜索并点选一个地点，或点击右上角「切换手动输入」。': 'Pick a search result above or switch to Manual Coordinates.'
  };

  var PLACEHOLDER_EN = {
    '搜索文章或回忆...': 'Search articles or moments...',
    '搜索地名、文章或拾光...': 'Search places, articles, or moments...',
    '加个小标题（可选，留空自动截取首行）': 'Add a short title (optional)...',
    '记录这一刻想留住的故事和细节...（支持换行，Ctrl / ⌘ + Enter 快速发布）': 'Capture a moment worth keeping... (Ctrl / ⌘ + Enter to post)',
    '+ 新标签（逗号分隔）': '+ New tags (comma separated)',
    '输入新标签名称，例如：旅行、纪念日、美食...': 'New tag name, e.g. Travel, Food, Hiking...',
    '输入文章标题...': 'Article title...',
    '+ 添加或新建标签（回车确认）': '+ Add or create tag (Enter)',
    '开始写下今天的故事吧...\n\n支持 Markdown 语法（标题、加粗、引用、代码块、表格），直接粘贴 Google Photos 分享链接也会自动渲染成照片 ✨': 'Start writing your story in Markdown...\n\nSupports headings, bold, quotes, code blocks, tables, and live split-pane preview ✨',
    '如 anniversary_2026 或 birthday_2026 可触发烟花': 'e.g. anniversary_2026 to trigger fireworks',
    '留空自动生成摘要...': 'Auto-generated from body if blank...',
    '例如：京都、黄石国家公园、巴黎...': 'e.g. Kyoto, Banff, Reykjavik...',
    '例如：运动打卡 / 周末大餐': 'e.g. Morning run / Weekend feast',
    '例如：63.5': 'e.g. 68.5',
    '例如：62.0': 'e.g. 66.0'
  };

  function translateTextNodeEn(text) {
    var trimmed = text.trim();
    if (!trimmed) return null;
    if (ZH_TO_EN_EXACT[trimmed]) {
      return text.replace(trimmed, ZH_TO_EN_EXACT[trimmed]);
    }
    var m;
    // Companion timer: "588 天 03:20:11" -> "588d 03:20:11"
    if ((m = trimmed.match(/^(\d+)\s*天\s*(\d{2}:\d{2}:\d{2})$/))) {
      return text.replace(trimmed, m[1] + 'd ' + m[2]);
    }
    if ((m = trimmed.match(/^(\d+)\s*天$/))) {
      return text.replace(trimmed, m[1] + ' days');
    }
    if ((m = trimmed.match(/^距离下一个(?:到家)?纪念日还有$/))) {
      return text.replace(trimmed, 'Next anniversary in ');
    }
    if ((m = trimmed.match(/^共\s*(\d+)\s*处$/))) {
      return text.replace(trimmed, m[1] + ' places');
    }
    if ((m = trimmed.match(/^(\d{4})\s*年$/))) {
      return text.replace(trimmed, m[1]);
    }
    if ((m = trimmed.match(/^(\d+)\s*个月$/))) {
      return text.replace(trimmed, m[1] + ' mo');
    }
    if ((m = trimmed.match(/^(\d+)\s*月$/))) {
      var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return text.replace(trimmed, months[Number(m[1]) - 1] || m[1]);
    }
    if ((m = trimmed.match(/^(\d+)\s*字\s*·\s*约\s*(\d+)\s*分钟$/))) {
      return text.replace(trimmed, m[1] + ' chars · ~' + m[2] + ' min read');
    }
    if ((m = trimmed.match(/^(\d+)\s*字$/))) {
      return text.replace(trimmed, m[1] + ' chars');
    }
    if ((m = trimmed.match(/^(.+?)\s*·\s*已点亮\s*(\d+)\s*处足迹$/))) {
      return text.replace(trimmed, m[1] + ' · ' + m[2] + ' footprints lit');
    }
    if ((m = trimmed.match(/^编辑足迹\s*·\s*(.+)$/))) {
      return text.replace(trimmed, 'Edit Place · ' + m[1]);
    }
    return null;
  }

  function applyEnglishChrome(root) {
    if (!isEn()) return;
    document.documentElement.lang = 'en';
    var walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var p = node.parentNode;
      if (!p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.nodeName === 'TEXTAREA' || p.nodeName === 'CODE' || p.nodeName === 'PRE') {
        continue;
      }
      var next = translateTextNodeEn(node.nodeValue);
      if (next && next !== node.nodeValue) {
        node.nodeValue = next;
      }
    }
    (root || document).querySelectorAll('input[placeholder], textarea[placeholder]').forEach(function (el) {
      var ph = el.getAttribute('placeholder');
      if (ph && PLACEHOLDER_EN[ph]) el.setAttribute('placeholder', PLACEHOLDER_EN[ph]);
    });
    // Translate select options in footprints visitor dropdown
    (root || document).querySelectorAll('select[name="visitor"] option').forEach(function (opt) {
      if (opt.value === 'together') opt.textContent = 'Together';
      else if (opt.value === 'wanqing') opt.textContent = 'Maya';
      else if (opt.value === 'linzhou') opt.textContent = 'Leo';
    });
  }

  function startDynamicEnObserver() {
    if (!isEn() || typeof MutationObserver === 'undefined') return;
    var targets = [
      document.getElementById('companion-timer'),
      document.getElementById('next-anniversary-days'),
      document.getElementById('fp-popover'),
      document.getElementById('fp-hover-hud'),
      document.getElementById('fp-list-scope-label'),
      document.getElementById('fp-list-visible-count'),
      document.getElementById('footprint-modal'),
      document.getElementById('toast-stack'),
      document.querySelector('[data-editor-stats]'),
      document.querySelector('[data-preview-status]'),
      document.getElementById('timeline-char-count')
    ].filter(Boolean);

    var obs = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        if (m.type === 'characterData' && m.target && m.target.nodeType === 3) {
          var next = translateTextNodeEn(m.target.nodeValue);
          if (next && next !== m.target.nodeValue) m.target.nodeValue = next;
        } else if (m.addedNodes && m.addedNodes.length) {
          m.addedNodes.forEach(function (n) {
            if (n.nodeType === 1) applyEnglishChrome(n);
            else if (n.nodeType === 3) {
              var tr = translateTextNodeEn(n.nodeValue);
              if (tr && tr !== n.nodeValue) n.nodeValue = tr;
            }
          });
        }
      });
    });

    targets.forEach(function (el) {
      obs.observe(el, { childList: true, subtree: true, characterData: true });
    });
  }

  /* ------------------------------------------------------------------------
     8. Boot Sequence (Registered FIRST so it runs before redesign.js & footprints.js!)
     ------------------------------------------------------------------------ */
  injectDemoStyles();

  document.addEventListener('DOMContentLoaded', function () {
    injectDemoHeader();
    initSynthBgmBar();

    if (PAGE_KIND === 'home' || PAGE_KIND === 'pet') {
      hydrateHomeOrPet();
    } else if (PAGE_KIND === 'footprints') {
      hydrateFootprints();
    } else if (PAGE_KIND === 'jar') {
      hydrateJar();
    } else if (PAGE_KIND === 'posts' || PAGE_KIND === 'together' || PAGE_KIND === 'tag' || PAGE_KIND === 'archive') {
      hydratePostList();
    } else if (PAGE_KIND === 'post_detail' || PAGE_KIND === 'post_custom') {
      hydratePostDetail();
    } else if (PAGE_KIND === 'editor') {
      hydrateEditor();
    } else if (PAGE_KIND === 'search') {
      hydrateSearch();
    }

    if (isEn()) {
      document.title = document.title
        .replace('拾光手记', 'Keepsake Space')
        .replace('拾光', 'Moments')
        .replace('手记', 'Journal')
        .replace('刻度', 'Milestones')
        .replace('足迹', 'Footprints')
        .replace('年糕专栏', "Mochi's Corner")
        .replace('全部文章', 'All Articles')
        .replace('写一篇新文章', 'Write New Article')
        .replace('站内搜索', 'Search');
      applyEnglishChrome(document.body);
      startDynamicEnObserver();
    }
  });
})();
