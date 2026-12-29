/* ==========================================================================
   Personal-Website Tech Showcase Interactions
   - Dark-first theme persistence (dark default, light toggle)
   - EN / 中文 bilingual UI switching
   - Floating Cards 3D perspective tilt + cursor-following optical specular sheen
   - Top floating dock mode switcher (All / Cards / Timeline)
   - Instant Cards + Timeline filtering & sorting
   - Floating Glass Slide-Over Project Detail Drawer (no page leave)
   - Global Command Palette Search ('/' or Cmd/Ctrl + K)
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_THEME = "site-theme-v3";
  var STORAGE_LANG = "site-lang";

  var DICT = {
    en: {
      "dock.all": "All",
      "dock.cards": "Cards",
      "dock.timeline": "Timeline",
      "dock.back": "Showcase",
      "stage.eyebrow": "ENGINEERING ARCHIVE · 2017—2026",
      "stage.title": "Selected Projects",
      "stage.sub": "Systems, data visualization, mobile & developer tooling — click any card to inspect.",
      "filter.all": "All",
      "filter.search": "Filter projects...",
      "sort.featured": "Featured",
      "sort.newest": "Newest",
      "sort.stars": "Most Stars",
      "card.live": "Live",
      "card.video": "Video",
      "card.code": "Code",
      "card.inspect": "Inspect",
      "timeline.title": "Build Timeline",
      "timeline.sub": "Chronological project builds",
      "timeline.all_years": "All Years",
      "timeline.reset": "Reset",
      "timeline.empty": "No projects match your current filter.",
      "drawer.open_page": "Standalone Page",
      "drawer.highlights": "Key Highlights",
      "drawer.specs": "Specifications",
      "drawer.languages": "Languages",
      "drawer.created": "Created",
      "drawer.updated": "Updated",
      "drawer.live_demo": "Live Demo",
      "drawer.watch_demo": "Watch Demo",
      "drawer.view_source": "View Source",
      "drawer.min_read": "min read",
      "search.placeholder": "Search projects, stack, or keywords...",
      "search.no_results": "No matching items found.",
      "search.view_all": "Full search page",
      "search.hint_nav": "navigate",
      "search.hint_open": "open",
      "about.focus": "Engineering Focus",
      "about.featured": "Highlighted Builds",
      "about.beyond": "Beyond Code",
      "about.resume": "Full Resume",
      "about.projects": "Projects",
      "about.stars": "Stars",
      "about.live": "Live",
      "about.lang_mix": "Language Mix",
      "about.connect": "Connect",
      "detail.prev": "Previous",
      "detail.next": "Next",
      "detail.toc": "On This Page",
      "detail.related": "More Projects",
      "footer.note": "Markdown & Python SSG · Deployed on GitHub Pages",
      "type.project": "Project",
      "type.post": "Note"
    },
    zh: {
      "dock.all": "全部",
      "dock.cards": "悬浮卡片",
      "dock.timeline": "时间轴",
      "dock.back": "返回作品集",
      "stage.eyebrow": "工程项目集 · 2017—2026",
      "stage.title": "精选项目",
      "stage.sub": "系统内核、数据可视化、移动应用与效率工具 — 点击任意悬浮卡片查看详情。",
      "filter.all": "全部",
      "filter.search": "筛选项目或技术栈...",
      "sort.featured": "精选排序",
      "sort.newest": "最新发布",
      "sort.stars": "星标最多",
      "card.live": "演示",
      "card.video": "视频",
      "card.code": "源码",
      "card.inspect": "详情",
      "timeline.title": "项目时间轴",
      "timeline.sub": "按时间顺序呈现历年项目",
      "timeline.all_years": "全部年份",
      "timeline.reset": "重置",
      "timeline.empty": "当前筛选条件下暂无匹配项目。",
      "drawer.open_page": "独立页面",
      "drawer.highlights": "核心亮点",
      "drawer.specs": "项目规格",
      "drawer.languages": "语言构成",
      "drawer.created": "创建于",
      "drawer.updated": "更新于",
      "drawer.live_demo": "在线演示",
      "drawer.watch_demo": "演示视频",
      "drawer.view_source": "查看源码",
      "drawer.min_read": "分钟阅读",
      "search.placeholder": "搜索项目、技术栈或关键词...",
      "search.no_results": "未找到匹配项目。",
      "search.view_all": "完整搜索页",
      "search.hint_nav": "选择",
      "search.hint_open": "打开",
      "about.focus": "工程方向",
      "about.featured": "代表作品",
      "about.beyond": "代码之外",
      "about.resume": "完整简历",
      "about.projects": "项目",
      "about.stars": "星标",
      "about.live": "在线",
      "about.lang_mix": "语言分布",
      "about.connect": "联系方式",
      "detail.prev": "上一个",
      "detail.next": "下一个",
      "detail.toc": "目录",
      "detail.related": "更多项目",
      "footer.note": "基于 Markdown & Python 静态构建 · GitHub Pages 托管",
      "type.project": "项目",
      "type.post": "随笔"
    }
  };

  function getLang() {
    return localStorage.getItem(STORAGE_LANG) === "zh" ? "zh" : "en";
  }

  function t(key) {
    var lang = getLang();
    return (DICT[lang] && DICT[lang][key]) || DICT.en[key] || key;
  }

  function applyLanguage(lang) {
    var active = lang === "zh" ? "zh" : "en";
    localStorage.setItem(STORAGE_LANG, active);
    document.documentElement.setAttribute("data-lang", active);
    document.documentElement.setAttribute("lang", active === "zh" ? "zh-CN" : "en");

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      var text = (DICT[active] && DICT[active][key]) || DICT.en[key];
      if (text) el.textContent = text;
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-placeholder");
      var text = (DICT[active] && DICT[active][key]) || DICT.en[key];
      if (text) el.setAttribute("placeholder", text);
    });

    document.querySelectorAll("[data-en][data-zh]").forEach(function (el) {
      var val = active === "zh" ? el.getAttribute("data-zh") : el.getAttribute("data-en");
      if (val) el.textContent = val;
    });

    var langBtn = document.getElementById("lang-toggle");
    if (langBtn) {
      langBtn.textContent = active === "zh" ? "EN" : "中文";
    }

    window.dispatchEvent(new CustomEvent("site:langchange", { detail: { lang: active } }));
  }

  function initTheme() {
    var btn = document.getElementById("theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var current = document.documentElement.getAttribute("data-theme") || "dark";
      var next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem(STORAGE_THEME, next);
    });
  }

  function initLanguage() {
    applyLanguage(getLang());
    var btn = document.getElementById("lang-toggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      applyLanguage(getLang() === "zh" ? "en" : "zh");
    });
  }

  /* ========================================================================
     Floating Cards 3D Tilt + Cursor Optical Specular Sheen
     ======================================================================== */
  function initFloatingPhysics() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    var cards = document.querySelectorAll(".float-card");
    cards.forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch") return;
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var px = (x / rect.width) - 0.5;
        var py = (y / rect.height) - 0.5;
        var rotY = (px * 6.5).toFixed(2);
        var rotX = (-py * 6.5).toFixed(2);
        card.style.setProperty("--mx", x.toFixed(1) + "px");
        card.style.setProperty("--my", y.toFixed(1) + "px");
        card.style.transform =
          "translateY(-7px) rotateX(" + rotX + "deg) rotateY(" + rotY + "deg) scale(1.008)";
      });

      card.addEventListener("pointerleave", function () {
        card.style.transform = "";
      });
    });
  }

  /* ========================================================================
     Top Floating Dock Mode Switcher (All / Cards / Timeline)
     ======================================================================== */
  function initStageModes() {
    var stack = document.getElementById("showcase-stage");
    var btns = document.querySelectorAll("[data-stage-mode]");
    if (!stack || !btns.length) return;

    function setMode(mode) {
      stack.setAttribute("data-mode", mode);
      btns.forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-stage-mode") === mode);
      });
      if (mode === "timeline") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }

    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        setMode(btn.getAttribute("data-stage-mode") || "all");
      });
    });

    if (window.location.hash === "#timeline") {
      setMode("timeline");
    }
  }

  /* ========================================================================
     Unified Single-Page Filter & Sort (Floating Cards + Timeline Sync)
     ======================================================================== */
  function initShowcaseFilters() {
    var grid = document.getElementById("floating-grid");
    if (!grid) return;

    var catPills = document.querySelectorAll("[data-cat-filter]");
    var yearChips = document.querySelectorAll("[data-year-filter]");
    var searchInput = document.getElementById("stage-search");
    var sortSelect = document.getElementById("stage-sort");
    var resetBtn = document.getElementById("timeline-reset-btn");
    var cardsEmpty = document.getElementById("cards-empty");
    var tlEmpty = document.getElementById("timeline-empty");
    var cardsCounter = document.getElementById("cards-count");
    var tlCounter = document.getElementById("timeline-count");

    var activeCat = "all";
    var activeYear = "all";

    function compareCards(a, b, mode) {
      if (mode === "newest") {
        return Number(b.getAttribute("data-ts")) - Number(a.getAttribute("data-ts"));
      }
      if (mode === "stars") {
        var diff = Number(b.getAttribute("data-stars")) - Number(a.getAttribute("data-stars"));
        return diff !== 0 ? diff : Number(b.getAttribute("data-ts")) - Number(a.getAttribute("data-ts"));
      }
      return Number(a.getAttribute("data-order")) - Number(b.getAttribute("data-order"));
    }

    function update() {
      var q = (searchInput ? searchInput.value : "").trim().toLowerCase();
      var sortMode = sortSelect ? sortSelect.value : "featured";
      var lang = getLang();

      // 1. Filter & sort floating cards
      var cards = Array.prototype.slice.call(grid.querySelectorAll(".float-card"));
      cards.sort(function (a, b) {
        return compareCards(a, b, sortMode);
      });
      var visibleCards = 0;
      cards.forEach(function (card) {
        grid.appendChild(card);
        var hay = (card.getAttribute("data-search") || "").toLowerCase();
        var c = card.getAttribute("data-category") || "";
        var ok = (!q || hay.indexOf(q) !== -1) && (activeCat === "all" || c === activeCat);
        card.classList.toggle("is-hidden", !ok);
        if (ok) visibleCards += 1;
      });
      if (cardsCounter) cardsCounter.textContent = String(visibleCards);
      if (cardsEmpty) cardsEmpty.classList.toggle("is-visible", visibleCards === 0);

      // 2. Filter timeline entries
      var tlRows = document.querySelectorAll(".tl-year-row");
      var visibleEvents = 0;
      tlRows.forEach(function (row) {
        var y = row.getAttribute("data-year");
        var entries = row.querySelectorAll(".tl-entry");
        var rowCount = 0;
        entries.forEach(function (entry) {
          var ec = entry.getAttribute("data-category") || "";
          var hay = (entry.getAttribute("data-search") || "").toLowerCase();
          var ok =
            (activeYear === "all" || y === activeYear) &&
            (activeCat === "all" || ec === activeCat) &&
            (!q || hay.indexOf(q) !== -1);
          entry.classList.toggle("is-hidden", !ok);
          if (ok) rowCount += 1;
        });
        row.classList.toggle("is-hidden", rowCount === 0);
        var sub = row.querySelector(".tl-year-sub");
        if (sub) {
          sub.textContent =
            lang === "zh"
              ? rowCount + " 个项目"
              : rowCount + (rowCount === 1 ? " project" : " projects");
        }
        visibleEvents += rowCount;
      });

      if (tlCounter) tlCounter.textContent = String(visibleEvents);
      if (tlEmpty) tlEmpty.classList.toggle("is-visible", visibleEvents === 0);
      if (resetBtn) {
        resetBtn.style.display = activeYear !== "all" || activeCat !== "all" || q ? "inline-flex" : "none";
      }

      catPills.forEach(function (p) {
        p.classList.toggle("is-active", p.getAttribute("data-cat-filter") === activeCat);
      });
      yearChips.forEach(function (ch) {
        ch.classList.toggle("is-active", ch.getAttribute("data-year-filter") === activeYear);
      });
    }

    catPills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        activeCat = pill.getAttribute("data-cat-filter") || "all";
        update();
      });
    });

    yearChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var yr = chip.getAttribute("data-year-filter") || "all";
        activeYear = activeYear === yr && yr !== "all" ? "all" : yr;
        update();
      });
    });

    if (searchInput) searchInput.addEventListener("input", update);
    if (sortSelect) sortSelect.addEventListener("change", update);
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        activeCat = "all";
        activeYear = "all";
        if (searchInput) searchInput.value = "";
        update();
      });
    }

    window.addEventListener("site:langchange", update);
    update();
  }

  /* ========================================================================
     Floating Glass Slide-Over Project Detail Drawer
     ======================================================================== */
  var openDrawerBySlug = null;

  function initProjectDrawer() {
    var dataEl = document.getElementById("projects-drawer-data");
    var backdrop = document.getElementById("project-drawer");
    var bodyEl = document.getElementById("drawer-body");
    var closeBtn = document.getElementById("drawer-close-btn");
    var topMeta = document.getElementById("drawer-top-meta");
    var standaloneLink = document.getElementById("drawer-standalone-link");
    if (!dataEl || !backdrop || !bodyEl) return;

    var projectsMap = {};
    try {
      projectsMap = JSON.parse(dataEl.textContent || "{}");
    } catch (e) {
      return;
    }

    var activeSlug = null;

    function esc(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function renderDrawer(slug) {
      var p = projectsMap[slug];
      if (!p) return;
      activeSlug = slug;
      var zh = getLang() === "zh";

      var title = zh ? p.title_zh : p.title;
      var cat = zh ? p.category_zh : p.category;
      var status = zh ? p.status_zh : p.status;
      var dateStr = zh ? p.date_zh : p.date_display;
      var updStr = zh ? p.updated_zh : p.updated_display;
      var excerpt = zh ? p.excerpt_zh : p.excerpt;

      if (topMeta) {
        topMeta.textContent = p.repo_name + " · " + p.reading_time + " " + t("drawer.min_read");
      }
      if (standaloneLink) {
        standaloneLink.href = p.url;
      }

      var ctas = [];
      if (p.demo) {
        ctas.push(
          '<a class="btn btn-primary" href="' + esc(p.demo) + '" target="_blank" rel="noopener noreferrer">' +
          esc(t("drawer.live_demo")) + " ↗</a>"
        );
      } else if (p.video) {
        ctas.push(
          '<a class="btn btn-primary" href="' + esc(p.video) + '" target="_blank" rel="noopener noreferrer">' +
          esc(t("drawer.watch_demo")) + " ↗</a>"
        );
      }
      if (p.source) {
        ctas.push(
          '<a class="btn" href="' + esc(p.source) + '" target="_blank" rel="noopener noreferrer">' +
          esc(t("drawer.view_source")) + (p.stars > 0 ? " · ★ " + p.stars : "") + "</a>"
        );
      }

      var hlHtml = "";
      if (p.highlights && p.highlights.length) {
        hlHtml =
          '<div class="drawer-highlights">' +
          '<h3 class="drawer-highlights-title">' + esc(t("drawer.highlights")) + "</h3>" +
          "<ul>" +
          p.highlights
            .map(function (h) {
              return "<li>" + esc(zh ? h.zh : h.en) + "</li>";
            })
            .join("") +
          "</ul></div>";
      }

      var langBarHtml = "";
      if (p.languages && p.languages.length) {
        langBarHtml =
          '<div class="lang-bar">' +
          p.languages
            .map(function (l) {
              return '<span class="lang-bar-segment" style="width:' + l.percent + "%;background:" + esc(l.color) + ';"></span>';
            })
            .join("") +
          '</div><ul class="lang-legend">' +
          p.languages
            .map(function (l) {
              return (
                '<li><span class="lang-dot" style="background:' + esc(l.color) + ';"></span>' +
                "<strong>" + esc(l.name) + '</strong> <span class="meta-mono">' + l.percent + "%</span></li>"
              );
            })
            .join("") +
          "</ul>";
      }

      bodyEl.innerHTML =
        (p.image ? '<div class="drawer-cover"><img src="' + esc(p.image) + '" alt="' + esc(title) + '"></div>' : "") +
        '<div class="drawer-content">' +
          '<div class="meta-cluster" style="flex-wrap:wrap;gap:8px;">' +
            '<span class="cat-label">' + esc(cat) + "</span>" +
            '<span class="badge ' + (p.demo ? "badge-mint" : "badge-cyan") + '">' + esc(status) + "</span>" +
            '<span class="meta-mono" style="color:var(--fg-subtle);">' + esc(dateStr) + "</span>" +
          "</div>" +
          '<h2 class="drawer-title">' + esc(title) + "</h2>" +
          '<p class="drawer-excerpt">' + esc(excerpt) + "</p>" +
          '<div class="drawer-cta-row">' + ctas.join("") + "</div>" +
          hlHtml +
          '<div class="drawer-specs">' +
            '<div><div class="side-label">' + esc(t("drawer.specs")) + "</div>" +
              '<div style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;color:var(--fg-muted);">' +
                "<div>" + esc(t("drawer.created")) + ': <strong class="meta-mono" style="color:var(--fg-default);">' + esc(dateStr) + "</strong></div>" +
                (p.updated_diff ? "<div>" + esc(t("drawer.updated")) + ': <strong class="meta-mono" style="color:var(--fg-default);">' + esc(updStr) + "</strong></div>" : "") +
                (p.stars > 0 ? '<div>GitHub Stars: <strong class="meta-mono" style="color:var(--fg-default);">★ ' + p.stars + "</strong>" + (p.forks > 0 ? " · ⑂ " + p.forks : "") + "</div>" : "") +
              "</div>" +
              '<div class="topic-row" style="margin-top:10px;">' +
                (p.tags || []).map(function (tg) { return '<span class="topic-chip">' + esc(tg) + "</span>"; }).join("") +
              "</div>" +
            "</div>" +
            '<div><div class="side-label">' + esc(t("drawer.languages")) + "</div>" + langBarHtml + "</div>" +
          "</div>" +
          '<div class="markdown-body">' + p.body + "</div>" +
        "</div>";

      backdrop.classList.add("is-open");
      backdrop.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      bodyEl.scrollTop = 0;
    }

    function closeDrawer() {
      backdrop.classList.remove("is-open");
      backdrop.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      activeSlug = null;
    }

    openDrawerBySlug = renderDrawer;

    // Open drawer when clicking a floating card or timeline card (ignore direct external links inside card)
    document.addEventListener("click", function (e) {
      var directLink = e.target.closest("a");
      if (directLink) return;
      var trigger = e.target.closest("[data-drawer-slug]");
      if (trigger) {
        e.preventDefault();
        renderDrawer(trigger.getAttribute("data-drawer-slug"));
      }
    });

    // Keyboard activation for focused cards
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && backdrop.classList.contains("is-open")) {
        closeDrawer();
      } else if ((e.key === "Enter" || e.key === " ") && document.activeElement && document.activeElement.hasAttribute("data-drawer-slug")) {
        e.preventDefault();
        renderDrawer(document.activeElement.getAttribute("data-drawer-slug"));
      }
    });

    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeDrawer();
    });

    window.addEventListener("site:langchange", function () {
      if (activeSlug && backdrop.classList.contains("is-open")) {
        renderDrawer(activeSlug);
      }
    });
  }

  /* ========================================================================
     Command Palette Quick Search Modal ('/' or Cmd/Ctrl + K)
     ======================================================================== */
  function initCommandPalette() {
    var trigger = document.getElementById("cmd-open-btn");
    var backdrop = document.getElementById("cmd-backdrop");
    var input = document.getElementById("cmd-input");
    var resultsEl = document.getElementById("cmd-results");
    var fullSearchLink = document.getElementById("cmd-full-search");
    if (!backdrop || !input || !resultsEl) return;

    var indexUrl = backdrop.getAttribute("data-index-url") || "/search-index.json";
    var searchBase = backdrop.getAttribute("data-search-url") || "/search/";
    var cache = null;
    var selectedIdx = 0;
    var renderedItems = [];

    function esc(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function loadItems() {
      if (cache) return Promise.resolve(cache);
      // Prefer inline drawer JSON if on homepage (instant, zero network!)
      var inlineData = document.getElementById("projects-drawer-data");
      if (inlineData) {
        try {
          var map = JSON.parse(inlineData.textContent || "{}");
          cache = Object.keys(map).map(function (k) {
            var p = map[k];
            return {
              type: "project",
              slug: p.slug,
              title: p.title,
              title_zh: p.title_zh,
              url: p.url,
              category: p.category,
              category_zh: p.category_zh,
              language: p.language,
              language_color: p.language_color,
              stars: p.stars,
              tags: p.tags,
              excerpt: p.excerpt,
              excerpt_zh: p.excerpt_zh,
              body: p.excerpt
            };
          });
          return Promise.resolve(cache);
        } catch (e) {}
      }
      return fetch(indexUrl)
        .then(function (r) { return r.json(); })
        .then(function (data) {
          cache = Array.isArray(data) ? data : [];
          return cache;
        })
        .catch(function () { return []; });
    }

    function openItem(item) {
      closeModal();
      if (item.type === "project" && item.slug && typeof openDrawerBySlug === "function") {
        openDrawerBySlug(item.slug);
      } else {
        window.location.href = item.url;
      }
    }

    function render(query) {
      var q = (query || "").trim().toLowerCase();
      var zh = getLang() === "zh";
      if (fullSearchLink) {
        fullSearchLink.href = q ? searchBase + "?q=" + encodeURIComponent(query.trim()) : searchBase;
      }

      loadItems().then(function (items) {
        var matches = !q
          ? items.slice(0, 7)
          : items.filter(function (item) {
              var hay = [
                item.title, item.title_zh, item.excerpt, item.excerpt_zh,
                item.category, item.category_zh, item.language,
                (item.tags || []).join(" "), item.body
              ].join(" ").toLowerCase();
              return hay.indexOf(q) !== -1;
            }).slice(0, 9);

        renderedItems = matches;
        selectedIdx = 0;

        if (!matches.length) {
          resultsEl.innerHTML =
            '<div style="padding:20px;text-align:center;color:var(--fg-muted);font-size:13px;">' +
            esc(t("search.no_results")) + "</div>";
          return;
        }

        resultsEl.innerHTML = matches
          .map(function (item, idx) {
            var title = zh && item.title_zh ? item.title_zh : item.title;
            var excerpt = zh && item.excerpt_zh ? item.excerpt_zh : item.excerpt;
            var langDot = item.language
              ? '<span class="meta-item meta-mono"><span class="lang-dot" style="background:' +
                esc(item.language_color || "#64748b") + '"></span>' + esc(item.language) + "</span>"
              : "";
            return (
              '<button type="button" class="cmd-item' + (idx === 0 ? " is-selected" : "") + '" data-cmd-idx="' + idx + '">' +
                '<div style="min-width:0;flex:1;">' +
                  '<div class="cmd-item-title"><span class="badge ' + (item.type === "project" ? "badge-cyan" : "") + '">' +
                    esc(item.type === "project" ? t("type.project") : t("type.post")) +
                  "</span><span>" + esc(title) + "</span></div>" +
                  '<div class="cmd-item-excerpt">' + esc(excerpt) + "</div>" +
                "</div>" +
                langDot +
              "</button>"
            );
          })
          .join("");

        resultsEl.querySelectorAll("[data-cmd-idx]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var item = renderedItems[Number(btn.getAttribute("data-cmd-idx"))];
            if (item) openItem(item);
          });
        });
      });
    }

    function updateSel() {
      resultsEl.querySelectorAll(".cmd-item").forEach(function (el, idx) {
        el.classList.toggle("is-selected", idx === selectedIdx);
        if (idx === selectedIdx) el.scrollIntoView({ block: "nearest" });
      });
    }

    function openModal() {
      backdrop.classList.add("is-open");
      backdrop.setAttribute("aria-hidden", "false");
      input.focus();
      input.select();
      render(input.value);
    }

    function closeModal() {
      backdrop.classList.remove("is-open");
      backdrop.setAttribute("aria-hidden", "true");
    }

    if (trigger) trigger.addEventListener("click", openModal);
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeModal();
    });
    input.addEventListener("input", function () { render(input.value); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" && renderedItems.length) {
        e.preventDefault();
        selectedIdx = (selectedIdx + 1) % renderedItems.length;
        updateSel();
      } else if (e.key === "ArrowUp" && renderedItems.length) {
        e.preventDefault();
        selectedIdx = (selectedIdx - 1 + renderedItems.length) % renderedItems.length;
        updateSel();
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (renderedItems[selectedIdx]) openItem(renderedItems[selectedIdx]);
      } else if (e.key === "Escape") {
        closeModal();
      }
    });

    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "";
      var editable = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable);
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (backdrop.classList.contains("is-open")) closeModal();
        else openModal();
      } else if (e.key === "/" && !editable && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        openModal();
      } else if (e.key === "Escape" && backdrop.classList.contains("is-open")) {
        closeModal();
      }
    });

    window.addEventListener("site:langchange", function () {
      if (backdrop.classList.contains("is-open")) render(input.value);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initLanguage();
    initFloatingPhysics();
    initStageModes();
    initShowcaseFilters();
    initProjectDrawer();
    initCommandPalette();
  });
})();
