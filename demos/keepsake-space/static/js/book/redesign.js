/* ==========================================================================
   Keepsake Redesign: Lightweight Vanilla JS
   Theme Toggle, Live Companion Timer, Mini BGM Player, Lightbox, Modals & Fireworks
   ========================================================================== */

(function () {
  'use strict';

  /* 1. Light / Dark Theme Toggle */
  var THEME_KEY = 'keepsake-theme';

  function getPreferredTheme() {
    var saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.textContent = theme === 'dark' ? '☀️' : '🌙';
      btn.setAttribute('aria-label', theme === 'dark' ? '切换浅色模式' : '切换深色模式');
    }
  }

  applyTheme(getPreferredTheme());

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(getPreferredTheme());

    var themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var current = document.documentElement.getAttribute('data-theme') || 'light';
        var next = current === 'dark' ? 'light' : 'dark';
        localStorage.setItem(THEME_KEY, next);
        applyTheme(next);
      });
    }

    /* 2. Live Companion Timer & Next Anniversary Countdown */
    var timerEl = document.getElementById('companion-timer');
    var annivEl = document.getElementById('next-anniversary-days');
    if (timerEl && timerEl.dataset.startDate) {
      var parts = timerEl.dataset.startDate.split('-').map(Number);
      if (parts.length === 3 && !parts.some(isNaN)) {
        var startDate = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0);

        function pad(n) {
          return String(n).padStart(2, '0');
        }

        function tickTimer() {
          var now = new Date();
          var diffSec = Math.max(0, Math.floor((now.getTime() - startDate.getTime()) / 1000));
          var days = Math.floor(diffSec / 86400);
          var hours = Math.floor((diffSec % 86400) / 3600);
          var mins = Math.floor((diffSec % 3600) / 60);
          var secs = diffSec % 60;
          timerEl.textContent = days + ' 天 ' + pad(hours) + ':' + pad(mins) + ':' + pad(secs);

          if (annivEl) {
            var nextAnniv = new Date(now.getFullYear(), parts[1] - 1, parts[2], 0, 0, 0);
            if (nextAnniv <= now) {
              nextAnniv = new Date(now.getFullYear() + 1, parts[1] - 1, parts[2], 0, 0, 0);
            }
            var remainDays = Math.ceil((nextAnniv.getTime() - now.getTime()) / 86400000);
            annivEl.textContent = remainDays + ' 天';
          }
        }

        tickTimer();
        setInterval(tickTimer, 1000);
      }
    }

    /* 2b. Compact Header Search Icon Popover */
    var searchWrap = document.querySelector('[data-header-search]');
    var searchToggle = document.getElementById('header-search-toggle');
    var searchPopover = document.getElementById('header-search-popover');
    var searchInput = document.getElementById('header-search-input');

    function setHeaderSearchOpen(open) {
      if (!searchPopover || !searchToggle) return;
      searchPopover.hidden = !open;
      searchToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && searchInput) {
        setTimeout(function () {
          searchInput.focus();
          searchInput.select();
        }, 20);
      }
    }

    if (searchToggle && searchPopover) {
      searchToggle.addEventListener('click', function (e) {
        e.stopPropagation();
        setHeaderSearchOpen(searchPopover.hidden);
      });
      document.addEventListener('click', function (e) {
        if (!searchPopover.hidden && searchWrap && !searchWrap.contains(e.target)) {
          setHeaderSearchOpen(false);
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !searchPopover.hidden) {
          setHeaderSearchOpen(false);
        }
      });
    }

    /* 3. Floating Mini BGM Player (Handled by Web Audio synth in demo-shim.js) */

    /* 4. Lightbox for Post Images */
    var lightbox = document.getElementById('lightbox');
    var lightboxImg = document.getElementById('lightbox-img');
    var lightboxClose = document.getElementById('lightbox-close');

    function closeLightbox() {
      if (lightbox) lightbox.classList.remove('is-open');
    }

    if (lightbox && lightboxImg) {
      document.querySelectorAll('.prose img').forEach(function (img) {
        img.addEventListener('click', function (e) {
          e.preventDefault();
          lightboxImg.src = img.src;
          lightboxImg.alt = img.alt || '';
          lightbox.classList.add('is-open');
        });
      });

      lightbox.addEventListener('click', function (e) {
        if (e.target === lightbox) closeLightbox();
      });
      if (lightboxClose) {
        lightboxClose.addEventListener('click', closeLightbox);
      }
    }

    /* 5. Reusable Modal System */
    function closeAllModals() {
      document.querySelectorAll('.modal-backdrop.is-open').forEach(function (m) {
        m.classList.remove('is-open');
      });
    }

    document.querySelectorAll('[data-modal-open]').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        var target = document.getElementById(trigger.getAttribute('data-modal-open'));
        if (target) target.classList.add('is-open');
      });
    });

    /* Keep event end_date synced to event_date by default unless user explicitly picks another day */
    document.querySelectorAll('[data-event-start]').forEach(function (startInput) {
      var form = startInput.closest('form');
      if (!form) return;
      var endInput = form.querySelector('[data-event-end]');
      if (!endInput) return;
      var prevStart = startInput.value;
      startInput.addEventListener('change', function () {
        if (!endInput.value || endInput.value === prevStart) {
          endInput.value = startInput.value;
        }
        prevStart = startInput.value;
      });
    });

    document.querySelectorAll('[data-modal-close]').forEach(function (btn) {
      btn.addEventListener('click', closeAllModals);
    });

    document.querySelectorAll('.modal-backdrop').forEach(function (backdrop) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) closeAllModals();
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeAllModals();
        closeLightbox();
      }
    });

    /* 6. Built-in Fireworks / Confetti for Birthday & Anniversary Posts */
    var fireworkTrigger = document.getElementById('firework-trigger');
    function runFireworks(durationSec) {
      var canvas = document.createElement('canvas');
      canvas.className = 'confetti-canvas';
      document.body.appendChild(canvas);
      var ctx = canvas.getContext('2d');
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      var colors = ['#2e9b4b', '#d46a6a', '#e6a23c', '#5b9bd5', '#9b7ede', '#f472b6'];
      var particles = [];
      var endTime = Date.now() + Math.max(2, durationSec) * 1000;

      function spawnBurst() {
        var cx = canvas.width * (0.15 + Math.random() * 0.7);
        var cy = canvas.height * (0.15 + Math.random() * 0.35);
        for (var i = 0; i < 36; i++) {
          var angle = (Math.PI * 2 * i) / 36 + Math.random() * 0.2;
          var speed = 2 + Math.random() * 5.5;
          particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.5,
            size: 3 + Math.random() * 4,
            color: colors[Math.floor(Math.random() * colors.length)],
            alpha: 1
          });
        }
      }

      spawnBurst();
      var burstInterval = setInterval(function () {
        if (Date.now() >= endTime) {
          clearInterval(burstInterval);
          return;
        }
        spawnBurst();
      }, 650);

      function render() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (var i = particles.length - 1; i >= 0; i--) {
          var p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.12;
          p.alpha -= 0.015;
          if (p.alpha <= 0) {
            particles.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.size, p.size);
        }
        if (particles.length > 0 || Date.now() < endTime) {
          requestAnimationFrame(render);
        } else {
          canvas.remove();
        }
      }
      render();
    }

    var autoFireworkSec = Number(
      (document.body && document.body.dataset.fireworkDuration) || '0'
    );
    if (autoFireworkSec > 0) {
      runFireworks(Math.min(autoFireworkSec, 15));
    }
    if (fireworkTrigger) {
      fireworkTrigger.addEventListener('click', function () {
        runFireworks(5);
      });
    }

    /* ======================================================================
       7. Shared Helpers: CSRF, JSON POST, Toast, Cursor Insert, Sidebar Sync
       ====================================================================== */
    function getCsrfToken() {
      var match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
      if (match) return decodeURIComponent(match[1]);
      var input = document.querySelector('input[name="csrfmiddlewaretoken"]');
      return input ? input.value : '';
    }

    function postJson(url, payload) {
      return fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': getCsrfToken(),
          'X-Requested-With': 'XMLHttpRequest'
        },
        credentials: 'same-origin',
        body: JSON.stringify(payload || {})
      }).then(function (resp) {
        return resp.json().then(function (data) {
          if (!resp.ok) {
            throw new Error((data && data.error) || '请求失败，请稍后重试');
          }
          return data;
        });
      });
    }

    function showToast(message, isError) {
      var stack = document.getElementById('toast-stack');
      if (!stack) return;
      var item = document.createElement('div');
      item.className = 'toast-item' + (isError ? ' toast-error' : '');
      item.textContent = message;
      stack.appendChild(item);
      requestAnimationFrame(function () {
        item.classList.add('is-visible');
      });
      setTimeout(function () {
        item.classList.remove('is-visible');
        setTimeout(function () {
          item.remove();
        }, 220);
      }, 2600);
    }

    function insertTextAtCursor(textarea, text) {
      if (!textarea) return;
      var start = textarea.selectionStart || 0;
      var end = textarea.selectionEnd || 0;
      var val = textarea.value;
      textarea.value = val.slice(0, start) + text + val.slice(end);
      var nextPos = start + text.length;
      textarea.focus();
      textarea.setSelectionRange(nextPos, nextPos);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function syncSidebarTags(tags) {
      var container = document.getElementById('sidebar-tag-list');
      if (!container || !Array.isArray(tags)) return;
      container.innerHTML = '';
      if (tags.length === 0) {
        var empty = document.createElement('span');
        empty.className = 'muted';
        empty.style.fontSize = '0.82rem';
        empty.textContent = '还没有标签，点击右上角「管理」新建';
        container.appendChild(empty);
        return;
      }
      tags.forEach(function (t) {
        var a = document.createElement('a');
        a.href = t.url;
        a.className = 'tag-pill';
        a.setAttribute('data-sidebar-tag-id', String(t.id));
        var label = document.createElement('span');
        label.textContent = t.title;
        a.appendChild(label);
        if (t.post_count) {
          var cnt = document.createElement('span');
          cnt.className = 'tag-pill-count';
          cnt.textContent = String(t.post_count);
          a.appendChild(cnt);
        }
        container.appendChild(a);
      });
    }

    function closeAllEmojiPopovers() {
      document.querySelectorAll('[data-emoji-popover]').forEach(function (p) {
        p.hidden = true;
      });
      document.querySelectorAll('[data-emoji-toggle]').forEach(function (b) {
        b.setAttribute('aria-expanded', 'false');
      });
    }

    /* Global emoji picker handler (works in both Timeline Composer and Blog Editor) */
    document.querySelectorAll('[data-emoji-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var wrap = btn.closest('.emoji-picker-wrap');
        var popover = wrap && wrap.querySelector('[data-emoji-popover]');
        if (!popover) return;
        var willOpen = popover.hidden;
        closeAllEmojiPopovers();
        popover.hidden = !willOpen;
        btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
    });

    document.querySelectorAll('[data-emoji]').forEach(function (emojiBtn) {
      emojiBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var scope = emojiBtn.closest('[data-timeline-composer], [data-post-editor]');
        var textarea = scope && scope.querySelector('textarea');
        insertTextAtCursor(textarea, emojiBtn.getAttribute('data-emoji') || '');
        closeAllEmojiPopovers();
      });
    });

    document.addEventListener('click', function () {
      closeAllEmojiPopovers();
    });

    /* Confirm delete forms */
    document.querySelectorAll('[data-confirm-delete]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        var msg = form.getAttribute('data-confirm-delete') || '确定要删除吗？';
        if (!window.confirm(msg)) {
          e.preventDefault();
        }
      });
    });

    /* ======================================================================
       8. Weibo-style Timeline Composer & Inline Event Editing
       ====================================================================== */
    document.querySelectorAll('[data-timeline-composer]').forEach(function (composer) {
      var textarea = composer.querySelector('textarea[name="description"]');
      var form = composer.querySelector('form');
      var counterId = textarea && textarea.getAttribute('data-char-counter');
      var counterEl = counterId ? document.getElementById(counterId) : null;

      function autoGrow() {
        if (!textarea) return;
        var currentH = textarea.offsetHeight || 160;
        var nextH = Math.max(160, Math.min(textarea.scrollHeight, 480));
        if (nextH > currentH) {
          textarea.style.height = nextH + 'px';
        }
      }

      if (textarea) {
        textarea.addEventListener('input', function () {
          autoGrow();
          if (counterEl) {
            counterEl.textContent = textarea.value.trim().length + ' 字';
          }
        });
        textarea.addEventListener('keydown', function (e) {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && textarea.value.trim()) {
            e.preventDefault();
            if (form) form.submit();
          }
        });
      }

      /* Date drawer & multi-day toggle */
      var drawerToggle = composer.querySelector('[data-date-drawer-toggle]');
      var drawer = composer.querySelector('[data-date-drawer]');
      var startInput = composer.querySelector('[data-event-start]');
      var endInput = composer.querySelector('[data-event-end]');
      var multiToggle = composer.querySelector('[data-multiday-toggle]');
      var endWrap = composer.querySelector('[data-end-date-wrap]');
      var summaryEl = composer.querySelector('[data-date-summary]');

      function formatZhShortDate(isoStr) {
        if (!isoStr) return '';
        var p = isoStr.split('-').map(Number);
        if (p.length !== 3 || p.some(isNaN)) return isoStr;
        return p[1] + '月' + p[2] + '日';
      }

      function updateDateSummary() {
        if (!summaryEl || !startInput) return;
        var s = startInput.value;
        var eVal = multiToggle && multiToggle.checked && endInput ? endInput.value : s;
        if (eVal && eVal !== s && eVal > s) {
          summaryEl.textContent = formatZhShortDate(s) + ' - ' + formatZhShortDate(eVal);
        } else {
          summaryEl.textContent = formatZhShortDate(s) || '今天';
        }
      }

      if (drawerToggle && drawer) {
        drawerToggle.addEventListener('click', function () {
          var willOpen = drawer.hidden;
          drawer.hidden = !willOpen;
          drawerToggle.classList.toggle('is-active', willOpen);
          drawerToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        });
      }

      if (multiToggle && endWrap && endInput && startInput) {
        multiToggle.addEventListener('change', function () {
          endWrap.hidden = !multiToggle.checked;
          if (!multiToggle.checked) {
            endInput.value = startInput.value;
          }
          updateDateSummary();
        });
      }

      if (startInput) startInput.addEventListener('change', updateDateSummary);
      if (endInput) endInput.addEventListener('change', updateDateSummary);

      /* Expose clean Create / Edit mode switchers on the composer element */
      var titleInputEl = composer.querySelector('input[name="title"]');
      var newTagsInputEl = composer.querySelector('input[name="new_tags"]');
      var editBannerEl = composer.querySelector('[data-composer-edit-banner]');
      var submitBtnEl = composer.querySelector('[data-composer-submit-btn]');
      var deleteFormEl = composer.querySelector('[data-composer-delete-form]');
      var createAction = composer.getAttribute('data-create-action') || (form ? form.action : '');
      var todayIso = composer.getAttribute('data-today-iso') || '';

      composer._isEditMode = false;

      composer._setCreateMode = function () {
        composer._isEditMode = false;
        if (form) form.action = createAction;
        if (titleInputEl) titleInputEl.value = '';
        if (textarea) {
          textarea.value = '';
          textarea.style.height = '';
          autoGrow();
          if (counterEl) counterEl.textContent = '0 字';
        }
        if (newTagsInputEl) newTagsInputEl.value = '';
        composer.querySelectorAll('input[name="tags"]').forEach(function (cb) {
          cb.checked = false;
        });
        if (startInput && todayIso) startInput.value = todayIso;
        if (endInput && todayIso) endInput.value = todayIso;
        if (multiToggle) multiToggle.checked = false;
        if (endWrap) endWrap.hidden = true;
        if (drawer) drawer.hidden = true;
        if (drawerToggle) {
          drawerToggle.classList.remove('is-active');
          drawerToggle.setAttribute('aria-expanded', 'false');
        }
        updateDateSummary();
        if (editBannerEl) editBannerEl.hidden = true;
        if (submitBtnEl) submitBtnEl.textContent = '发布时光';
        if (deleteFormEl) {
          deleteFormEl.hidden = true;
          deleteFormEl.action = '';
        }
      };

      composer._setEditMode = function (data) {
        composer._isEditMode = true;
        if (form && data.editUrl) form.action = data.editUrl;
        if (titleInputEl) titleInputEl.value = data.title || '';
        if (textarea) {
          textarea.value = data.description || '';
          autoGrow();
          if (counterEl) counterEl.textContent = textarea.value.trim().length + ' 字';
        }
        if (newTagsInputEl) newTagsInputEl.value = '';
        var tagSet = new Set((data.tagIds || []).map(String));
        composer.querySelectorAll('input[name="tags"]').forEach(function (cb) {
          cb.checked = tagSet.has(String(cb.value));
        });
        if (startInput && data.startDate) startInput.value = data.startDate;
        if (endInput && data.endDate) endInput.value = data.endDate;
        var isMulti = Boolean(data.startDate && data.endDate && data.endDate !== data.startDate);
        if (multiToggle) multiToggle.checked = isMulti;
        if (endWrap) endWrap.hidden = !isMulti;
        updateDateSummary();
        if (editBannerEl) editBannerEl.hidden = false;
        if (submitBtnEl) submitBtnEl.textContent = '保存修改';
        if (deleteFormEl && data.deleteUrl) {
          deleteFormEl.action = data.deleteUrl;
          deleteFormEl.setAttribute('data-confirm-title', data.title || '这条时光记录');
          deleteFormEl.hidden = false;
        }
      };

      if (deleteFormEl) {
        deleteFormEl.addEventListener('submit', function (e) {
          var t = deleteFormEl.getAttribute('data-confirm-title') || '这条时光记录';
          if (!window.confirm('确定要删除「' + t + '」吗？删除后无法恢复。')) {
            e.preventDefault();
          }
        });
      }
    });

    /* Toggle timeline composer visibility from "+ 记一条" button */
    document.querySelectorAll('[data-composer-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetId = btn.getAttribute('data-composer-toggle');
        var composer = targetId ? document.getElementById(targetId) : null;
        if (!composer) return;
        var shouldClose = !composer.hidden && !composer._isEditMode;
        if (shouldClose) {
          composer.hidden = true;
          btn.setAttribute('aria-expanded', 'false');
          return;
        }
        if (composer._setCreateMode) composer._setCreateMode();
        composer.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
        composer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        var desc = composer.querySelector('textarea[name="description"]');
        if (desc) desc.focus();
      });
    });

    document.querySelectorAll('[data-composer-close]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetId = btn.getAttribute('data-composer-close');
        var composer = targetId ? document.getElementById(targetId) : null;
        if (!composer) return;
        composer.hidden = true;
        if (composer._setCreateMode) composer._setCreateMode();
        document.querySelectorAll('[data-composer-toggle="' + targetId + '"]').forEach(function (t) {
          t.setAttribute('aria-expanded', 'false');
        });
      });
    });

    /* Edit button on timeline cards opens the same Weibo-style composer in edit mode */
    document.querySelectorAll('[data-event-edit-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var composer = document.getElementById('timeline-composer');
        var card = btn.closest('[data-timeline-item]');
        if (!composer || !card || !composer._setEditMode) return;
        var titleEl = card.querySelector('.timeline-title');
        var descEl = card.querySelector('.timeline-desc');
        var rawTagIds = (btn.getAttribute('data-tag-ids') || '').split(',').filter(Boolean);
        composer._setEditMode({
          editUrl: btn.getAttribute('data-edit-url') || '',
          deleteUrl: btn.getAttribute('data-delete-url') || '',
          title: titleEl ? titleEl.textContent.trim() : '',
          description: descEl ? descEl.textContent : '',
          startDate: btn.getAttribute('data-start-date') || '',
          endDate: btn.getAttribute('data-end-date') || '',
          tagIds: rawTagIds
        });
        composer.hidden = false;
        composer.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var desc = composer.querySelector('textarea[name="description"]');
        if (desc) desc.focus();
      });
    });

    /* Inline tag management on timeline event cards (Add / Remove / Create on the fly) */
    var timelineAllTagsScript = document.getElementById('timeline-all-tags');
    if (timelineAllTagsScript) {
      var timelineAllTags = [];
      try {
        timelineAllTags = JSON.parse(timelineAllTagsScript.textContent || '[]');
      } catch (err) {}

      function closeAllEventTagPopovers() {
        document.querySelectorAll('[data-event-tag-popover]').forEach(function (p) {
          p.hidden = true;
        });
        document.querySelectorAll('[data-open-event-tag-popover]').forEach(function (b) {
          b.setAttribute('aria-expanded', 'false');
        });
      }

      document.addEventListener('click', closeAllEventTagPopovers);
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeAllEventTagPopovers();
      });

      document.querySelectorAll('[data-event-tag-manager]').forEach(function (mgr) {
        var addUrl = mgr.getAttribute('data-add-url');
        var removeTemplate = mgr.getAttribute('data-remove-url-template') || '';
        var filterBase = mgr.getAttribute('data-filter-base') || '/';
        var adderWrap = mgr.querySelector('.inline-tag-adder');
        var openBtn = mgr.querySelector('[data-open-event-tag-popover]');
        var popover = mgr.querySelector('[data-event-tag-popover]');
        var inputEl = mgr.querySelector('[data-event-tag-input]');
        var submitBtn = mgr.querySelector('[data-event-tag-submit]');
        var optionsEl = mgr.querySelector('[data-event-tag-options]');
        var card = mgr.closest('[data-timeline-item]');
        var editBtn = card && card.querySelector('[data-event-edit-btn]');

        function getCurrentTagIds() {
          var ids = [];
          mgr.querySelectorAll('.tag-chip-event[data-tag-id]').forEach(function (el) {
            ids.push(Number(el.getAttribute('data-tag-id')));
          });
          return ids;
        }

        function syncEditBtnTagIds(tags) {
          if (editBtn && Array.isArray(tags)) {
            editBtn.setAttribute('data-tag-ids', tags.map(function (t) { return t.id; }).join(','));
          }
        }

        function createEventTagChip(tag) {
          var chip = document.createElement('span');
          chip.className = 'tag-chip-editable tag-chip-event';
          chip.setAttribute('data-tag-id', String(tag.id));

          var link = document.createElement('a');
          link.href = filterBase + '?tag=' + encodeURIComponent(tag.name);
          link.className = 'tag-chip-link';
          link.textContent = '# ' + tag.title;
          chip.appendChild(link);

          var rm = document.createElement('button');
          rm.type = 'button';
          rm.className = 'tag-chip-remove';
          rm.setAttribute('data-remove-event-tag', String(tag.id));
          rm.setAttribute('title', '移除标签「' + tag.title + '」');
          rm.setAttribute('aria-label', '移除标签 ' + tag.title);
          rm.textContent = '×';
          rm.addEventListener('click', function () {
            handleRemoveEventTag(tag.id, tag.title);
          });
          chip.appendChild(rm);
          return chip;
        }

        function renderEventChips(tags) {
          if (!adderWrap) return;
          mgr.querySelectorAll('.tag-chip-event').forEach(function (el) {
            el.remove();
          });
          tags.forEach(function (t) {
            mgr.insertBefore(createEventTagChip(t), adderWrap);
          });
          syncEditBtnTagIds(tags);
        }

        function renderEventTagOptions() {
          if (!optionsEl) return;
          var q = (inputEl ? inputEl.value : '').trim().replace(/^#+/, '').trim();
          var attached = new Set(getCurrentTagIds());
          var available = timelineAllTags.filter(function (t) {
            return !attached.has(t.id) && (!q || t.title.toLowerCase().indexOf(q.toLowerCase()) !== -1);
          });

          optionsEl.innerHTML = '';
          available.forEach(function (t) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'inline-tag-option';
            btn.textContent = '+ # ' + t.title;
            btn.addEventListener('click', function () {
              handleAddEventTag({ tag_id: t.id });
            });
            optionsEl.appendChild(btn);
          });

          var exactMatch = timelineAllTags.some(function (t) {
            return t.title.toLowerCase() === q.toLowerCase();
          });
          if (q && !exactMatch) {
            var createBtn = document.createElement('button');
            createBtn.type = 'button';
            createBtn.className = 'inline-tag-option is-create';
            createBtn.textContent = '+ 新建并添加「' + q + '」';
            createBtn.addEventListener('click', function () {
              handleAddEventTag({ title: q });
            });
            optionsEl.appendChild(createBtn);
          }

          if (optionsEl.childElementCount === 0) {
            var hint = document.createElement('span');
            hint.className = 'muted';
            hint.style.fontSize = '0.76rem';
            hint.textContent = q ? '该标签已添加到这条时光' : '输入新标签名后按回车即可创建并添加';
            optionsEl.appendChild(hint);
          }
        }

        function handleAddEventTag(payload) {
          if (!addUrl) return;
          postJson(addUrl, payload)
            .then(function (data) {
              if (!data.ok) return;
              if (data.tag && !timelineAllTags.some(function (t) { return t.id === data.tag.id; })) {
                timelineAllTags.push({ id: data.tag.id, name: data.tag.name, title: data.tag.title });
              }
              renderEventChips(data.tags || []);
              if (inputEl) inputEl.value = '';
              renderEventTagOptions();
              showToast(data.created ? '已新建并添加标签 #' + data.tag.title : '已添加标签 #' + data.tag.title);
            })
            .catch(function (err) {
              showToast(err.message || '添加标签失败', true);
            });
        }

        function handleRemoveEventTag(tagId, tagTitle) {
          var url = removeTemplate.replace(/\/0\/remove\/$/, '/' + tagId + '/remove/');
          postJson(url, {})
            .then(function (data) {
              if (!data.ok) return;
              renderEventChips(data.tags || []);
              renderEventTagOptions();
              showToast('已移除标签' + (tagTitle ? ' #' + tagTitle : ''));
            })
            .catch(function (err) {
              showToast(err.message || '移除标签失败', true);
            });
        }

        mgr.querySelectorAll('[data-remove-event-tag]').forEach(function (rmBtn) {
          rmBtn.addEventListener('click', function () {
            var id = Number(rmBtn.getAttribute('data-remove-event-tag'));
            var found = timelineAllTags.find(function (t) { return t.id === id; });
            handleRemoveEventTag(id, found ? found.title : '');
          });
        });

        if (openBtn && popover) {
          openBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            var willOpen = popover.hidden;
            closeAllEventTagPopovers();
            popover.hidden = !willOpen;
            openBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            if (willOpen) {
              renderEventTagOptions();
              if (inputEl) inputEl.focus();
            }
          });
          popover.addEventListener('click', function (e) {
            e.stopPropagation();
          });
        }

        if (inputEl) {
          inputEl.addEventListener('input', renderEventTagOptions);
          inputEl.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
              e.preventDefault();
              var val = inputEl.value.trim();
              if (val) handleAddEventTag({ title: val });
            }
          });
        }
        if (submitBtn && inputEl) {
          submitBtn.addEventListener('click', function () {
            var val = inputEl.value.trim();
            if (val) handleAddEventTag({ title: val });
            else inputEl.focus();
          });
        }
      });
    }

    /* ======================================================================
       9. Full-Page Blog Post Editor (Toolbar, Split Preview, Drafts & Tags)
       ====================================================================== */
    var editorRoot = document.querySelector('[data-post-editor]');
    if (editorRoot) {
      var editorForm = editorRoot.querySelector('[data-editor-form]');
      var titleInput = editorRoot.querySelector('[data-editor-title]');
      var bodyTextarea = editorRoot.querySelector('[data-editor-body]');
      var panes = editorRoot.querySelector('[data-editor-panes]');
      var previewContent = editorRoot.querySelector('[data-editor-preview-content]');
      var previewStatus = editorRoot.querySelector('[data-preview-status]');
      var statsEl = editorRoot.querySelector('[data-editor-stats]');
      var draftStatusEl = editorRoot.querySelector('[data-draft-status]');
      var draftBanner = editorRoot.querySelector('[data-draft-banner]');
      var draftKey = editorRoot.getAttribute('data-draft-key') || 'keepsake-draft-new';
      var previewUrl = editorRoot.getAttribute('data-preview-url');
      var tagCreateUrl = editorRoot.getAttribute('data-tag-create-url');
      var currentMode = 'write';
      var previewTimer = null;
      var draftTimer = null;

      /* Word count & reading time */
      function updateEditorStats() {
        if (!statsEl || !bodyTextarea) return;
        var text = bodyTextarea.value || '';
        var cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
        var words = (text.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9_]+/g) || []).length;
        var total = cjk + words;
        var mins = Math.max(1, Math.ceil(total / 300));
        statsEl.textContent = total + ' 字 · 约 ' + mins + ' 分钟';
      }
      updateEditorStats();

      /* Live Markdown Preview */
      function fetchMarkdownPreview() {
        if (!previewUrl || !bodyTextarea || !previewContent) return;
        var raw = bodyTextarea.value || '';
        if (!raw.trim()) {
          previewContent.innerHTML = '<p class="muted">输入正文后这里将实时展示排版效果...</p>';
          if (previewStatus) previewStatus.textContent = '';
          return;
        }
        if (previewStatus) previewStatus.textContent = '渲染中...';
        postJson(previewUrl, { body: raw })
          .then(function (data) {
            previewContent.innerHTML = data.html || '<p class="muted">暂无内容</p>';
            if (previewStatus) previewStatus.textContent = '已同步';
          })
          .catch(function () {
            if (previewStatus) previewStatus.textContent = '预览失败';
          });
      }

      function schedulePreview() {
        if (currentMode === 'write') return;
        clearTimeout(previewTimer);
        previewTimer = setTimeout(fetchMarkdownPreview, 320);
      }

      /* Mode switching: write / split / preview */
      var modeButtons = editorRoot.querySelectorAll('[data-editor-mode]');
      function setEditorMode(mode) {
        currentMode = mode;
        if (panes) {
          panes.classList.remove('is-mode-write', 'is-mode-split', 'is-mode-preview');
          panes.classList.add('is-mode-' + mode);
        }
        modeButtons.forEach(function (btn) {
          var active = btn.getAttribute('data-editor-mode') === mode;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        try {
          localStorage.setItem('keepsake-editor-mode', mode);
        } catch (err) {}
        if (mode !== 'write') {
          fetchMarkdownPreview();
        }
      }

      modeButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          setEditorMode(btn.getAttribute('data-editor-mode') || 'write');
        });
      });

      var savedMode = null;
      try {
        savedMode = localStorage.getItem('keepsake-editor-mode');
      } catch (err) {}
      if (savedMode === 'write' || savedMode === 'split' || savedMode === 'preview') {
        if (savedMode === 'split' && window.innerWidth < 860) {
          setEditorMode('write');
        } else {
          setEditorMode(savedMode);
        }
      } else if (window.innerWidth >= 1000) {
        setEditorMode('split');
      }

      /* Markdown Toolbar actions */
      function applyMarkdownFormat(action) {
        if (!bodyTextarea) return;
        var start = bodyTextarea.selectionStart || 0;
        var end = bodyTextarea.selectionEnd || 0;
        var val = bodyTextarea.value;
        var selected = val.slice(start, end);
        var before = val.slice(0, start);
        var after = val.slice(end);
        var replacement = '';
        var selStart = start;
        var selEnd = end;

        function wrapInline(prefix, suffix, placeholder) {
          var inner = selected || placeholder;
          replacement = prefix + inner + suffix;
          selStart = start + prefix.length;
          selEnd = selStart + inner.length;
        }

        function prefixLines(prefix, placeholder) {
          var inner = selected || placeholder;
          var lines = inner.split('\n').map(function (line, idx) {
            return (prefix === '1. ' ? (idx + 1) + '. ' : prefix) + line;
          });
          var lead = before && !before.endsWith('\n') ? '\n' : '';
          replacement = lead + lines.join('\n');
          selStart = start + lead.length;
          selEnd = selStart + lines.join('\n').length;
        }

        switch (action) {
          case 'h2':
            prefixLines('## ', '小节标题');
            break;
          case 'h3':
            prefixLines('### ', '子标题');
            break;
          case 'bold':
            wrapInline('**', '**', '加粗文字');
            break;
          case 'italic':
            wrapInline('*', '*', '斜体文字');
            break;
          case 'strike':
            wrapInline('~~', '~~', '删除线文字');
            break;
          case 'quote':
            prefixLines('> ', '引用一段话');
            break;
          case 'ul':
            prefixLines('- ', '列表项');
            break;
          case 'ol':
            prefixLines('1. ', '第一项');
            break;
          case 'code':
            if (selected.indexOf('\n') !== -1 || !selected) {
              var innerCode = selected || '代码内容';
              var leadCode = before && !before.endsWith('\n') ? '\n' : '';
              replacement = leadCode + '```\n' + innerCode + '\n```\n';
              selStart = start + leadCode.length + 4;
              selEnd = selStart + innerCode.length;
            } else {
              wrapInline('`', '`', 'code');
            }
            break;
          case 'hr':
            replacement = (before && !before.endsWith('\n') ? '\n' : '') + '\n---\n\n';
            selStart = start + replacement.length;
            selEnd = selStart;
            break;
          case 'link':
            var linkUrl = window.prompt('请输入链接地址 (URL)：', 'https://');
            if (!linkUrl) return;
            var linkText = selected || '链接文字';
            replacement = '[' + linkText + '](' + linkUrl.trim() + ')';
            selStart = start + 1;
            selEnd = selStart + linkText.length;
            break;
          default:
            return;
        }

        bodyTextarea.value = before + replacement + after;
        bodyTextarea.focus();
        bodyTextarea.setSelectionRange(selStart, selEnd);
        bodyTextarea.dispatchEvent(new Event('input', { bubbles: true }));
      }

      editorRoot.querySelectorAll('[data-md-action]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          applyMarkdownFormat(btn.getAttribute('data-md-action'));
        });
      });

      /* Image / Google Photos Insert Drawer */
      var imgDrawer = document.getElementById('image-insert-popover');
      editorRoot.querySelectorAll('[data-md-popover-toggle]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var target = document.getElementById(btn.getAttribute('data-md-popover-toggle'));
          if (!target) return;
          target.hidden = !target.hidden;
          if (!target.hidden) {
            var urlInput = target.querySelector('[data-img-url]');
            if (urlInput) urlInput.focus();
          }
        });
      });
      if (imgDrawer) {
        var closeImgBtn = imgDrawer.querySelector('[data-md-popover-close]');
        var confirmImgBtn = imgDrawer.querySelector('[data-img-insert-confirm]');
        var imgUrlInput = imgDrawer.querySelector('[data-img-url]');
        var imgAltInput = imgDrawer.querySelector('[data-img-alt]');
        var imgWInput = imgDrawer.querySelector('[data-img-w]');
        var imgHInput = imgDrawer.querySelector('[data-img-h]');

        if (closeImgBtn) {
          closeImgBtn.addEventListener('click', function () {
            imgDrawer.hidden = true;
          });
        }
        if (confirmImgBtn && imgUrlInput) {
          confirmImgBtn.addEventListener('click', function () {
            var url = imgUrlInput.value.trim();
            if (!url) {
              imgUrlInput.focus();
              return;
            }
            var snippet = '';
            if (/^https:\/\/photos\.app\.goo\.gl\/[a-zA-Z0-9]+/.test(url)) {
              var w = imgWInput && imgWInput.value.trim();
              var h = imgHInput && imgHInput.value.trim();
              snippet = '\n\n' + url + (w && h ? '{w=' + w + ',h=' + h + '}' : '') + '\n\n';
            } else {
              var alt = (imgAltInput && imgAltInput.value.trim()) || '图片';
              snippet = '\n\n![' + alt + '](' + url + ')\n\n';
            }
            insertTextAtCursor(bodyTextarea, snippet);
            imgUrlInput.value = '';
            if (imgAltInput) imgAltInput.value = '';
            if (imgWInput) imgWInput.value = '';
            if (imgHInput) imgHInput.value = '';
            imgDrawer.hidden = true;
          });
        }
      }

      /* Editor keyboard shortcuts */
      if (bodyTextarea) {
        bodyTextarea.addEventListener('keydown', function (e) {
          if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
            e.preventDefault();
            applyMarkdownFormat('bold');
          } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') {
            e.preventDefault();
            applyMarkdownFormat('italic');
          } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault();
            if (editorForm) editorForm.requestSubmit();
          } else if (e.key === 'Tab') {
            e.preventDefault();
            insertTextAtCursor(bodyTextarea, '    ');
          }
        });
      }

      /* LocalStorage Draft Auto-Save */
      function saveLocalDraft() {
        if (!titleInput || !bodyTextarea) return;
        var t = titleInput.value;
        var b = bodyTextarea.value;
        if (!t.trim() && !b.trim()) return;
        try {
          localStorage.setItem(draftKey, JSON.stringify({
            title: t,
            body: b,
            savedAt: Date.now()
          }));
          if (draftStatusEl) {
            var now = new Date();
            var hh = String(now.getHours()).padStart(2, '0');
            var mm = String(now.getMinutes()).padStart(2, '0');
            draftStatusEl.textContent = '已暂存草稿 ' + hh + ':' + mm;
          }
        } catch (err) {}
      }

      function scheduleDraftSave() {
        clearTimeout(draftTimer);
        draftTimer = setTimeout(saveLocalDraft, 700);
      }

      if (titleInput) titleInput.addEventListener('input', scheduleDraftSave);
      if (bodyTextarea) {
        bodyTextarea.addEventListener('input', function () {
          updateEditorStats();
          schedulePreview();
          scheduleDraftSave();
        });
      }

      /* Check for existing draft on load */
      try {
        var storedRaw = localStorage.getItem(draftKey);
        if (storedRaw && draftBanner && titleInput && bodyTextarea) {
          var stored = JSON.parse(storedRaw);
          var hasDiff = (
            (stored.title && stored.title !== titleInput.value) ||
            (stored.body && stored.body !== bodyTextarea.value)
          );
          if (hasDiff) {
            draftBanner.hidden = false;
            var restoreBtn = draftBanner.querySelector('[data-draft-restore]');
            var discardBtn = draftBanner.querySelector('[data-draft-discard]');
            if (restoreBtn) {
              restoreBtn.addEventListener('click', function () {
                if (typeof stored.title === 'string') titleInput.value = stored.title;
                if (typeof stored.body === 'string') bodyTextarea.value = stored.body;
                draftBanner.hidden = true;
                updateEditorStats();
                schedulePreview();
                showToast('已恢复本地草稿');
              });
            }
            if (discardBtn) {
              discardBtn.addEventListener('click', function () {
                localStorage.removeItem(draftKey);
                draftBanner.hidden = true;
              });
            }
          }
        }
      } catch (err) {}

      if (editorForm) {
        editorForm.addEventListener('submit', function () {
          try {
            localStorage.removeItem(draftKey);
          } catch (err) {}
        });
      }

      /* Editor Interactive Chip Tag Picker */
      var tagPicker = editorRoot.querySelector('[data-editor-tag-picker]');
      if (tagPicker) {
        var allTagsScript = tagPicker.querySelector('[data-editor-all-tags]');
        var allEditorTags = [];
        try {
          allEditorTags = JSON.parse((allTagsScript && allTagsScript.textContent) || '[]');
        } catch (err) {}

        var selectedContainer = tagPicker.querySelector('[data-selected-tags]');
        var tagInput = tagPicker.querySelector('[data-editor-tag-input]');
        var suggestBox = tagPicker.querySelector('[data-editor-tag-suggestions]');
        var quickTagsWrap = editorRoot.querySelector('[data-editor-quick-tags]');
        var newTagsHidden = editorRoot.querySelector('[data-editor-new-tags]');
        var pendingNewTagTitles = [];

        function getSelectedTagIds() {
          var ids = new Set();
          selectedContainer.querySelectorAll('input[name="tags"]').forEach(function (inp) {
            ids.add(Number(inp.value));
          });
          return ids;
        }

        function syncQuickTagHighlights() {
          if (!quickTagsWrap) return;
          var ids = getSelectedTagIds();
          quickTagsWrap.querySelectorAll('[data-quick-tag-id]').forEach(function (btn) {
            var id = Number(btn.getAttribute('data-quick-tag-id'));
            btn.classList.toggle('is-picked', ids.has(id));
          });
        }

        function syncNewTagsHidden() {
          if (newTagsHidden) {
            newTagsHidden.value = pendingNewTagTitles.join(',');
          }
        }

        function addTagChip(tagObj) {
          var ids = getSelectedTagIds();
          if (tagObj.id && ids.has(Number(tagObj.id))) return;

          var chip = document.createElement('span');
          chip.className = 'tag-chip is-active';
          if (tagObj.id) chip.setAttribute('data-tag-chip', String(tagObj.id));
          chip.setAttribute('data-tag-title', tagObj.title);

          var span = document.createElement('span');
          span.textContent = '# ' + tagObj.title;
          chip.appendChild(span);

          var rmBtn = document.createElement('button');
          rmBtn.type = 'button';
          rmBtn.className = 'tag-chip-remove';
          rmBtn.setAttribute('aria-label', '移除标签 ' + tagObj.title);
          rmBtn.textContent = '×';
          rmBtn.addEventListener('click', function () {
            chip.remove();
            if (!tagObj.id) {
              pendingNewTagTitles = pendingNewTagTitles.filter(function (t) {
                return t.toLowerCase() !== tagObj.title.toLowerCase();
              });
              syncNewTagsHidden();
            }
            syncQuickTagHighlights();
          });
          chip.appendChild(rmBtn);

          if (tagObj.id) {
            var hidden = document.createElement('input');
            hidden.type = 'hidden';
            hidden.name = 'tags';
            hidden.value = String(tagObj.id);
            chip.appendChild(hidden);
          }

          selectedContainer.appendChild(chip);
          syncQuickTagHighlights();
        }

        /* Bind remove button on server-rendered chips */
        selectedContainer.querySelectorAll('[data-remove-chip]').forEach(function (rmBtn) {
          rmBtn.addEventListener('click', function () {
            var chip = rmBtn.closest('[data-tag-chip]');
            if (chip) chip.remove();
            syncQuickTagHighlights();
          });
        });

        /* Quick-tag toggle buttons */
        if (quickTagsWrap) {
          quickTagsWrap.querySelectorAll('[data-quick-tag-id]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var id = Number(btn.getAttribute('data-quick-tag-id'));
              var title = btn.getAttribute('data-quick-tag-title') || '';
              var existingChip = selectedContainer.querySelector('[data-tag-chip="' + id + '"]');
              if (existingChip) {
                existingChip.remove();
                syncQuickTagHighlights();
              } else {
                addTagChip({ id: id, title: title });
              }
            });
          });
        }

        function addOrCreateEditorTag(rawTitle) {
          var clean = (rawTitle || '').trim().replace(/^#+/, '').trim();
          if (!clean) return;
          var matched = allEditorTags.find(function (t) {
            return t.title.toLowerCase() === clean.toLowerCase();
          });
          if (matched) {
            addTagChip(matched);
            return;
          }
          if (tagCreateUrl) {
            postJson(tagCreateUrl, { title: clean })
              .then(function (data) {
                if (data && data.tag) {
                  if (!allEditorTags.some(function (t) { return t.id === data.tag.id; })) {
                    allEditorTags.push(data.tag);
                  }
                  addTagChip(data.tag);
                  showToast('已新建标签 #' + data.tag.title);
                }
              })
              .catch(function () {
                if (pendingNewTagTitles.indexOf(clean) === -1) {
                  pendingNewTagTitles.push(clean);
                  syncNewTagsHidden();
                  addTagChip({ id: null, title: clean });
                }
              });
          } else {
            if (pendingNewTagTitles.indexOf(clean) === -1) {
              pendingNewTagTitles.push(clean);
              syncNewTagsHidden();
              addTagChip({ id: null, title: clean });
            }
          }
        }

        function renderEditorTagSuggestions() {
          if (!suggestBox || !tagInput) return;
          var q = tagInput.value.trim().replace(/^#+/, '').trim();
          var selectedIds = getSelectedTagIds();
          var matches = allEditorTags.filter(function (t) {
            return !selectedIds.has(t.id) && (!q || t.title.toLowerCase().indexOf(q.toLowerCase()) !== -1);
          });
          suggestBox.innerHTML = '';

          matches.slice(0, 8).forEach(function (t) {
            var item = document.createElement('button');
            item.type = 'button';
            item.className = 'tag-suggest-item';
            item.textContent = '# ' + t.title;
            item.addEventListener('click', function () {
              addTagChip(t);
              tagInput.value = '';
              suggestBox.hidden = true;
            });
            suggestBox.appendChild(item);
          });

          var exactMatch = allEditorTags.some(function (t) {
            return t.title.toLowerCase() === q.toLowerCase();
          });
          if (q && !exactMatch) {
            var createBtn = document.createElement('button');
            createBtn.type = 'button';
            createBtn.className = 'tag-suggest-item tag-suggest-create';
            createBtn.textContent = '+ 新建标签「' + q + '」';
            createBtn.addEventListener('click', function () {
              addOrCreateEditorTag(q);
              tagInput.value = '';
              suggestBox.hidden = true;
            });
            suggestBox.appendChild(createBtn);
          }

          suggestBox.hidden = suggestBox.childElementCount === 0;
        }

        if (tagInput) {
          tagInput.addEventListener('focus', renderEditorTagSuggestions);
          tagInput.addEventListener('input', renderEditorTagSuggestions);
          tagInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              var val = tagInput.value.trim();
              if (val) {
                addOrCreateEditorTag(val);
                tagInput.value = '';
                if (suggestBox) suggestBox.hidden = true;
              }
            }
          });
          document.addEventListener('click', function (e) {
            if (suggestBox && !tagPicker.contains(e.target)) {
              suggestBox.hidden = true;
            }
          });
        }
      }
    }

    /* ======================================================================
       10. Inline Article Tag Manager (Add / Remove / Create while Reading)
       ====================================================================== */
    var postTagMgr = document.querySelector('[data-post-tag-manager]');
    if (postTagMgr) {
      var addUrl = postTagMgr.getAttribute('data-add-url');
      var removeTemplate = postTagMgr.getAttribute('data-remove-url-template') || '';
      var tagListEl = postTagMgr.querySelector('[data-post-tag-list]');
      var adderWrap = postTagMgr.querySelector('.inline-tag-adder');
      var openPopoverBtn = postTagMgr.querySelector('[data-open-tag-popover]');
      var popover = postTagMgr.querySelector('[data-tag-popover]');
      var inputEl = postTagMgr.querySelector('[data-post-tag-input]');
      var submitBtn = postTagMgr.querySelector('[data-post-tag-submit]');
      var optionsEl = postTagMgr.querySelector('[data-post-tag-options]');

      var allPostTags = [];
      var currentPostTags = [];
      try {
        allPostTags = JSON.parse((postTagMgr.querySelector('[data-post-all-tags]') || {}).textContent || '[]');
        currentPostTags = JSON.parse((postTagMgr.querySelector('[data-post-current-tags]') || {}).textContent || '[]');
      } catch (err) {}

      function removeTagUrl(tagId) {
        return removeTemplate.replace(/\/0\/remove\/$/, '/' + tagId + '/remove/');
      }

      function createEditableTagChip(tag) {
        var chip = document.createElement('span');
        chip.className = 'tag-chip-editable';
        chip.setAttribute('data-tag-id', String(tag.id));

        var link = document.createElement('a');
        link.href = tag.url;
        link.className = 'tag-chip-link';
        link.textContent = '# ' + tag.title;
        chip.appendChild(link);

        var rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'tag-chip-remove';
        rm.setAttribute('data-remove-post-tag', String(tag.id));
        rm.setAttribute('title', '从文章移除标签「' + tag.title + '」');
        rm.setAttribute('aria-label', '移除标签 ' + tag.title);
        rm.textContent = '×';
        rm.addEventListener('click', function () {
          handleRemovePostTag(tag.id, tag.title);
        });
        chip.appendChild(rm);
        return chip;
      }

      function renderPostTagChips() {
        if (!tagListEl || !adderWrap) return;
        tagListEl.querySelectorAll('.tag-chip-editable').forEach(function (el) {
          el.remove();
        });
        currentPostTags.forEach(function (tag) {
          tagListEl.insertBefore(createEditableTagChip(tag), adderWrap);
        });
      }

      function renderPostTagOptions() {
        if (!optionsEl) return;
        var q = (inputEl ? inputEl.value : '').trim().replace(/^#+/, '').trim();
        var attachedIds = new Set(currentPostTags.map(function (t) { return t.id; }));
        var available = allPostTags.filter(function (t) {
          return !attachedIds.has(t.id) && (!q || t.title.toLowerCase().indexOf(q.toLowerCase()) !== -1);
        });

        optionsEl.innerHTML = '';
        available.forEach(function (t) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'inline-tag-option';
          btn.textContent = '+ # ' + t.title;
          btn.addEventListener('click', function () {
            handleAddPostTag({ tag_id: t.id });
          });
          optionsEl.appendChild(btn);
        });

        var exactInAll = allPostTags.some(function (t) {
          return t.title.toLowerCase() === q.toLowerCase();
        });
        if (q && !exactInAll) {
          var createBtn = document.createElement('button');
          createBtn.type = 'button';
          createBtn.className = 'inline-tag-option is-create';
          createBtn.textContent = '+ 新建并添加「' + q + '」';
          createBtn.addEventListener('click', function () {
            handleAddPostTag({ title: q });
          });
          optionsEl.appendChild(createBtn);
        }

        if (optionsEl.childElementCount === 0) {
          var hint = document.createElement('span');
          hint.className = 'muted';
          hint.style.fontSize = '0.76rem';
          hint.textContent = q ? '该标签已添加到本文' : '输入新标签名后按回车即可创建并添加';
          optionsEl.appendChild(hint);
        }
      }

      function refreshSidebarFromApi() {
        var modal = document.querySelector('[data-tag-manager-modal]');
        var listUrl = modal && modal.getAttribute('data-list-url');
        var bookName = modal && modal.getAttribute('data-book-name');
        if (!listUrl) return;
        var reqUrl = bookName ? listUrl + '?book=' + encodeURIComponent(bookName) : listUrl;
        fetch(reqUrl, { credentials: 'same-origin' })
          .then(function (r) { return r.json(); })
          .then(function (d) {
            if (d && d.ok && Array.isArray(d.tags)) {
              allPostTags = d.tags;
              syncSidebarTags(Array.isArray(d.sidebar_tags) ? d.sidebar_tags : d.tags);
              renderPostTagOptions();
            }
          })
          .catch(function () {});
      }

      function handleAddPostTag(payload) {
        if (!addUrl) return;
        postJson(addUrl, payload)
          .then(function (data) {
            if (!data.ok) return;
            currentPostTags = data.tags || currentPostTags;
            if (data.tag && !allPostTags.some(function (t) { return t.id === data.tag.id; })) {
              allPostTags.push(data.tag);
            }
            renderPostTagChips();
            if (inputEl) inputEl.value = '';
            renderPostTagOptions();
            refreshSidebarFromApi();
            showToast(data.created ? '已新建并添加标签 #' + data.tag.title : '已添加标签 #' + data.tag.title);
          })
          .catch(function (err) {
            showToast(err.message || '添加标签失败', true);
          });
      }

      function handleRemovePostTag(tagId, tagTitle) {
        postJson(removeTagUrl(tagId), {})
          .then(function (data) {
            if (!data.ok) return;
            currentPostTags = data.tags || currentPostTags.filter(function (t) { return t.id !== tagId; });
            renderPostTagChips();
            renderPostTagOptions();
            refreshSidebarFromApi();
            showToast('已移除标签' + (tagTitle ? ' #' + tagTitle : ''));
          })
          .catch(function (err) {
            showToast(err.message || '移除标签失败', true);
          });
      }

      /* Bind initial server-rendered remove buttons */
      tagListEl.querySelectorAll('[data-remove-post-tag]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = Number(btn.getAttribute('data-remove-post-tag'));
          var found = currentPostTags.find(function (t) { return t.id === id; });
          handleRemovePostTag(id, found ? found.title : '');
        });
      });

      function closeTagPopover() {
        if (popover) popover.hidden = true;
        if (openPopoverBtn) openPopoverBtn.setAttribute('aria-expanded', 'false');
      }

      if (openPopoverBtn && popover) {
        openPopoverBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          var willOpen = popover.hidden;
          popover.hidden = !willOpen;
          openPopoverBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
          if (willOpen) {
            renderPostTagOptions();
            if (inputEl) inputEl.focus();
          }
        });
        popover.addEventListener('click', function (e) {
          e.stopPropagation();
        });
        document.addEventListener('click', closeTagPopover);
        document.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') closeTagPopover();
        });
      }

      document.addEventListener('keepsake:tags-updated', function (ev) {
        var latestTags = (ev && ev.detail && ev.detail.tags) || null;
        if (!Array.isArray(latestTags)) return;
        allPostTags = latestTags;
        var byId = {};
        latestTags.forEach(function (t) { byId[t.id] = t; });
        currentPostTags = currentPostTags
          .filter(function (t) { return Boolean(byId[t.id]); })
          .map(function (t) { return byId[t.id]; });
        renderPostTagChips();
        renderPostTagOptions();
      });

      if (inputEl) {
        inputEl.addEventListener('input', renderPostTagOptions);
        inputEl.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            var val = inputEl.value.trim();
            if (val) handleAddPostTag({ title: val });
          }
        });
      }
      if (submitBtn && inputEl) {
        submitBtn.addEventListener('click', function () {
          var val = inputEl.value.trim();
          if (val) {
            handleAddPostTag({ title: val });
          } else {
            inputEl.focus();
          }
        });
      }
    }

    /* ======================================================================
       11. Sidebar Tag Manager Modal (Create / Rename / Delete Tags)
       ====================================================================== */
    var tagModal = document.querySelector('[data-tag-manager-modal]');
    if (tagModal) {
      var listUrl = tagModal.getAttribute('data-list-url');
      var createUrl = tagModal.getAttribute('data-create-url');
      var renameTpl = tagModal.getAttribute('data-rename-url-template') || '';
      var deleteTpl = tagModal.getAttribute('data-delete-url-template') || '';
      var listContainer = tagModal.querySelector('[data-tag-manager-list]');
      var createForm = tagModal.querySelector('[data-tag-manager-create-form]');
      var newInput = tagModal.querySelector('[data-tag-manager-new-input]');

      function renderTagManagerList(tags) {
        if (!listContainer) return;
        listContainer.innerHTML = '';
        if (!tags || tags.length === 0) {
          var empty = document.createElement('p');
          empty.className = 'muted';
          empty.style.textAlign = 'center';
          empty.style.fontSize = '0.84rem';
          empty.textContent = '还没有任何标签，在上方创建一个吧 ✨';
          listContainer.appendChild(empty);
          return;
        }

        tags.forEach(function (t) {
          var row = document.createElement('div');
          row.className = 'tag-manager-row';

          var info = document.createElement('div');
          info.className = 'tag-manager-info';

          var titleLink = document.createElement('a');
          titleLink.href = t.url;
          titleLink.className = 'tag-manager-title';
          titleLink.textContent = '# ' + t.title;

          var countBadge = document.createElement('span');
          countBadge.className = 'badge badge-muted';
          countBadge.textContent = (t.post_count || 0) + ' 篇';

          info.appendChild(titleLink);
          info.appendChild(countBadge);

          var actions = document.createElement('div');
          actions.className = 'tag-manager-actions';

          var renameBtn = document.createElement('button');
          renameBtn.type = 'button';
          renameBtn.className = 'item-action-btn';
          renameBtn.textContent = '重命名';
          renameBtn.addEventListener('click', function () {
            info.innerHTML = '';
            actions.innerHTML = '';
            var editInp = document.createElement('input');
            editInp.type = 'text';
            editInp.className = 'form-control form-control-sm tag-manager-rename-input';
            editInp.value = t.title;
            editInp.maxLength = 100;
            info.appendChild(editInp);

            var saveBtn = document.createElement('button');
            saveBtn.type = 'button';
            saveBtn.className = 'btn btn-sm btn-primary';
            saveBtn.textContent = '保存';

            var cancelBtn = document.createElement('button');
            cancelBtn.type = 'button';
            cancelBtn.className = 'btn btn-sm';
            cancelBtn.textContent = '取消';

            function doRename() {
              var nextTitle = editInp.value.trim();
              if (!nextTitle) return;
              var url = renameTpl.replace(/\/0\/rename\/$/, '/' + t.id + '/rename/');
              postJson(url, { title: nextTitle })
                .then(function (data) {
                  if (data.ok) {
                    showToast('已重命名为 #' + data.tag.title);
                    // Also update any matching chip on current article detail page
                    document.querySelectorAll('.tag-chip-editable[data-tag-id="' + t.id + '"] .tag-chip-link').forEach(function (a) {
                      a.textContent = '# ' + data.tag.title;
                    });
                    loadTagManager();
                  }
                })
                .catch(function (err) {
                  showToast(err.message || '重命名失败', true);
                });
            }

            saveBtn.addEventListener('click', doRename);
            cancelBtn.addEventListener('click', loadTagManager);
            editInp.addEventListener('keydown', function (ev) {
              if (ev.key === 'Enter') {
                ev.preventDefault();
                doRename();
              } else if (ev.key === 'Escape') {
                loadTagManager();
              }
            });

            actions.appendChild(cancelBtn);
            actions.appendChild(saveBtn);
            editInp.focus();
            editInp.select();
          });

          var delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'item-action-btn is-danger';
          delBtn.textContent = '删除';
          delBtn.addEventListener('click', function () {
            var warn = t.post_count
              ? '标签「' + t.title + '」正被 ' + t.post_count + ' 篇文章使用，确定删除吗？（文章本身不会被删除）'
              : '确定删除标签「' + t.title + '」吗？';
            if (!window.confirm(warn)) return;
            var url = deleteTpl.replace(/\/0\/delete\/$/, '/' + t.id + '/delete/');
            postJson(url, {})
              .then(function (data) {
                if (data.ok) {
                  showToast('已删除标签 #' + t.title);
                  document.querySelectorAll('.tag-chip-editable[data-tag-id="' + t.id + '"]').forEach(function (el) {
                    el.remove();
                  });
                  loadTagManager();
                }
              })
              .catch(function (err) {
                showToast(err.message || '删除标签失败', true);
              });
          });

          actions.appendChild(renameBtn);
          actions.appendChild(delBtn);

          row.appendChild(info);
          row.appendChild(actions);
          listContainer.appendChild(row);
        });
      }

      function loadTagManager() {
        if (!listUrl) return;
        var bookName = tagModal.getAttribute('data-book-name');
        var reqUrl = bookName ? listUrl + '?book=' + encodeURIComponent(bookName) : listUrl;
        fetch(reqUrl, { credentials: 'same-origin' })
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (data && data.ok) {
              renderTagManagerList(data.tags);
              syncSidebarTags(Array.isArray(data.sidebar_tags) ? data.sidebar_tags : data.tags);
              document.dispatchEvent(new CustomEvent('keepsake:tags-updated', { detail: { tags: data.tags } }));
            }
          })
          .catch(function () {
            if (listContainer) {
              listContainer.innerHTML = '<p class="muted" style="text-align:center;">加载标签失败</p>';
            }
          });
      }

      document.querySelectorAll('[data-open-tag-manager]').forEach(function (trigger) {
        trigger.addEventListener('click', loadTagManager);
      });

      if (createForm && newInput && createUrl) {
        createForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var val = newInput.value.trim();
          if (!val) return;
          postJson(createUrl, { title: val })
            .then(function (data) {
              if (data.ok) {
                newInput.value = '';
                showToast(data.created ? '已创建标签 #' + data.tag.title : '标签 #' + data.tag.title + ' 已存在');
                loadTagManager();
              }
            })
            .catch(function (err) {
              showToast(err.message || '创建标签失败', true);
            });
        });
      }
    }

    /* Deep-link reveal for #event-<id> from Footprints */
    if (window.location.hash && window.location.hash.indexOf('#event-') === 0) {
      var targetEvent = document.querySelector(window.location.hash);
      if (targetEvent) {
        var parentDetails = targetEvent.closest('details');
        if (parentDetails) parentDetails.open = true;
        setTimeout(function () {
          targetEvent.scrollIntoView({ behavior: 'smooth', block: 'center' });
          targetEvent.classList.add('is-hash-highlight');
          setTimeout(function () {
            targetEvent.classList.remove('is-hash-highlight');
          }, 2600);
        }, 120);
      }
    }
  });
})();
