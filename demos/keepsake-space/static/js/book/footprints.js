/* ==========================================================================
   Keepsake Footprints (足迹) — 60fps Path2D World Map
   Pre-projected WebMercator Path2D (50m World + 10m US States) + High-Zoom
   Esri Topo Tiles + Persistent Pin Pool + Simultaneous 2-Finger Pinch/Pan
   ========================================================================== */

(function () {
  'use strict';

  var UNIT_SCALE = 1000;
  var MIN_ZOOM = 1.0;
  var MAX_ZOOM = 64.0;
  var TILE_FADE_START = 3.6;
  var TILE_FADE_END = 5.8;

  var VISITOR_STYLES = {
    together: {
      color: '#e05a6d',
      darkColor: '#f07687',
      fillLight: '#f6adb8',
      fillDark: '#8a3446',
      fillSoftLight: '#fad7dd',
      fillSoftDark: '#5b2b36',
      strokeLight: '#d9485f',
      strokeDark: '#f48697',
      label: '一起去过',
      iconSvg:
        '<path d="M14 20.6l-1.15-1.05C8.76 15.84 6 13.34 6 10.28 6 7.78 7.96 5.8 10.45 5.8c1.4 0 2.75.65 3.55 1.69.8-1.04 2.15-1.69 3.55-1.69C20.04 5.8 22 7.78 22 10.28c0 3.06-2.76 5.56-6.85 9.28L14 20.6z" fill="#ffffff"/>',
    },
    wanqing: {
      color: '#8b5cf6',
      darkColor: '#a78bfa',
      fillLight: '#cbb8fb',
      fillDark: '#553a86',
      fillSoftLight: '#e4dafc',
      fillSoftDark: '#3f2e61',
      strokeLight: '#7c3aed',
      strokeDark: '#b79cff',
      label: '晚晴去过',
      iconSvg:
        '<path d="M14 6.2l1.85 3.95 4.3.52-3.16 2.98.82 4.25L14 15.78l-3.81 2.12.82-4.25-3.16-2.98 4.3-.52L14 6.2z" fill="#ffffff"/>',
    },
    linzhou: {
      color: '#2e9b4b',
      darkColor: '#47ba67',
      fillLight: '#a6e2b7',
      fillDark: '#26613a',
      fillSoftLight: '#d4f0dc',
      fillSoftDark: '#20452d',
      strokeLight: '#23833d',
      strokeDark: '#5fd07e',
      label: '林舟去过',
      iconSvg:
        '<circle cx="14" cy="13" r="4.1" fill="#ffffff"/>',
    },
  };

  var PASTEL_LIGHT = [
    '#f6e2c8', '#d6ecd3', '#f5ecc6', '#f3dbe2',
    '#dce3f8', '#cdece4', '#f4d9cc', '#e6dcf6',
  ];

  var PASTEL_DARK = [
    '#3d352a', '#273d31', '#3b3928', '#402e36',
    '#2d344a', '#253e3b', '#41312b', '#362f45',
  ];

  var ID_TO_ZH = {
    '004': '阿富汗', '008': '阿尔巴尼亚', '010': '南极洲', '012': '阿尔及利亚',
    '024': '安哥拉', '032': '阿根廷', '036': '澳大利亚', '040': '奥地利',
    '044': '巴哈马', '050': '孟加拉国', '056': '比利时', '064': '不丹',
    '068': '玻利维亚', '070': '波黑', '072': '博茨瓦纳', '076': '巴西',
    '084': '伯利兹', '100': '保加利亚', '104': '缅甸', '112': '白俄罗斯',
    '116': '柬埔寨', '120': '喀麦隆', '124': '加拿大', '144': '斯里兰卡',
    '152': '智利', '156': '中国', '158': '中国台湾', '170': '哥伦比亚',
    '188': '哥斯达黎加', '191': '克罗地亚', '192': '古巴', '196': '塞浦路斯',
    '203': '捷克', '208': '丹麦', '214': '多米尼加', '218': '厄瓜多尔',
    '222': '萨尔瓦多', '231': '埃塞俄比亚', '233': '爱沙尼亚', '242': '斐济',
    '246': '芬兰', '250': '法国', '268': '格鲁吉亚', '276': '德国',
    '288': '加纳', '300': '希腊', '304': '格陵兰', '320': '危地马拉',
    '332': '海地', '340': '洪都拉斯', '344': '中国香港', '348': '匈牙利',
    '352': '冰岛', '356': '印度', '360': '印度尼西亚', '364': '伊朗',
    '368': '伊拉克', '372': '爱尔兰', '376': '以色列', '380': '意大利',
    '388': '牙买加', '392': '日本', '398': '哈萨克斯坦', '400': '约旦',
    '404': '肯尼亚', '408': '朝鲜', '410': '韩国', '414': '科威特',
    '417': '吉尔吉斯斯坦', '418': '老挝', '422': '黎巴嫩', '428': '拉脱维亚',
    '434': '利比亚', '440': '立陶宛', '442': '卢森堡', '450': '马达加斯加',
    '458': '马来西亚', '462': '马尔代夫', '484': '墨西哥', '496': '蒙古',
    '499': '黑山', '504': '摩洛哥', '508': '莫桑比克', '512': '阿曼',
    '516': '纳米比亚', '524': '尼泊尔', '528': '荷兰', '554': '新西兰',
    '558': '尼加拉瓜', '566': '尼日利亚', '578': '挪威', '586': '巴基斯坦',
    '591': '巴拿马', '600': '巴拉圭', '604': '秘鲁', '608': '菲律宾',
    '616': '波兰', '620': '葡萄牙', '630': '波多黎各', '634': '卡塔尔',
    '642': '罗马尼亚', '643': '俄罗斯', '682': '沙特阿拉伯', '686': '塞内加尔',
    '688': '塞尔维亚', '702': '新加坡', '703': '斯洛伐克', '704': '越南',
    '705': '斯洛文尼亚', '710': '南非', '716': '津巴布韦', '724': '西班牙',
    '729': '苏丹', '752': '瑞典', '756': '瑞士', '760': '叙利亚',
    '764': '泰国', '784': '阿联酋', '788': '突尼斯', '792': '土耳其',
    '800': '乌干达', '804': '乌克兰', '818': '埃及', '826': '英国',
    '834': '坦桑尼亚', '840': '美国', '858': '乌拉圭', '860': '乌兹别克斯坦',
    '862': '委内瑞拉', '887': '也门', '894': '赞比亚',
  };

  var NAME_TO_ID = {};
  Object.keys(ID_TO_ZH).forEach(function (id) {
    NAME_TO_ID[ID_TO_ZH[id]] = id;
  });
  var EXTRA_ALIASES = {
    '台湾': '158', '香港': '344', 'USA': '840',
    'United States': '840', 'United States of America': '840',
    'China': '156', 'Canada': '124', 'Mexico': '484', 'Costa Rica': '188',
    'Spain': '724', 'Iceland': '352', 'South Korea': '410', 'Korea': '410',
    'Japan': '392', 'United Kingdom': '826', 'UK': '826', 'France': '250',
    'Italy': '380', 'Germany': '276', 'Australia': '036', 'New Zealand': '554',
    'Singapore': '702', 'Thailand': '764', 'Switzerland': '756',
  };
  Object.keys(EXTRA_ALIASES).forEach(function (k) {
    NAME_TO_ID[k.toLowerCase()] = EXTRA_ALIASES[k];
  });

  var CONTINENT_COUNTRIES = {
    americas: {
      '美国': 1, '加拿大': 1, '墨西哥': 1, '哥斯达黎加': 1, '巴西': 1, '阿根廷': 1,
      '秘鲁': 1, '智利': 1, '哥伦比亚': 1, '古巴': 1, '波多黎各': 1, '巴拿马': 1,
      '厄瓜多尔': 1, '玻利维亚': 1, '危地马拉': 1, '多米尼加': 1, '牙买加': 1,
      '巴哈马': 1, '伯利兹': 1, '洪都拉斯': 1, '尼加拉瓜': 1, '乌拉圭': 1, '委内瑞拉': 1,
    },
    europe: {
      '西班牙': 1, '冰岛': 1, '法国': 1, '英国': 1, '意大利': 1, '德国': 1,
      '瑞士': 1, '荷兰': 1, '比利时': 1, '奥地利': 1, '葡萄牙': 1, '希腊': 1,
      '挪威': 1, '瑞典': 1, '芬兰': 1, '丹麦': 1, '捷克': 1, '波兰': 1,
      '匈牙利': 1, '爱尔兰': 1, '克罗地亚': 1, '罗马尼亚': 1, '保加利亚': 1,
      '塞尔维亚': 1, '斯洛伐克': 1, '斯洛文尼亚': 1, '卢森堡': 1, '波黑': 1, '黑山': 1,
    },
    asia: {
      '中国': 1, '中国香港': 1, '中国台湾': 1, '韩国': 1, '日本': 1, '新加坡': 1,
      '泰国': 1, '越南': 1, '马来西亚': 1, '印度尼西亚': 1, '菲律宾': 1, '印度': 1,
      '尼泊尔': 1, '斯里兰卡': 1, '马尔代夫': 1, '柬埔寨': 1, '老挝': 1, '缅甸': 1,
      '阿联酋': 1, '卡塔尔': 1, '土耳其': 1, '格鲁吉亚': 1, '哈萨克斯坦': 1, '蒙古': 1,
      '不丹': 1, '以色列': 1, '约旦': 1, '阿曼': 1, '沙特阿拉伯': 1, '乌兹别克斯坦': 1,
    },
  };

  var CONTINENT_PRESETS = {
    world: { label: '全球', centerLon: 8, centerLat: 26, zoom: 1.0 },
    americas: { label: '美洲', centerLon: -102, centerLat: 32, zoom: 2.1 },
    europe: { label: '欧洲', centerLon: -4, centerLat: 50, zoom: 3.6 },
    asia: { label: '亚洲', centerLon: 112, centerLat: 34, zoom: 3.4 },
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function isDarkTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function hashColorIndex(idStr, count) {
    var s = String(idStr || '0');
    var h = 0;
    for (var i = 0; i < s.length; i++) {
      h = (h * 31 + s.charCodeAt(i)) % 997;
    }
    return h % count;
  }

  function countryDisplayName(feature) {
    if (!feature) return '';
    var id = String(feature.id || '').padStart(3, '0');
    if (ID_TO_ZH[id]) return ID_TO_ZH[id];
    return (feature.properties && feature.properties.name) || '';
  }

  function resolveCountryIdFromName(name) {
    if (!name) return null;
    var trimmed = String(name).trim();
    if (NAME_TO_ID[trimmed]) return NAME_TO_ID[trimmed];
    if (NAME_TO_ID[trimmed.toLowerCase()]) return NAME_TO_ID[trimmed.toLowerCase()];
    var keys = Object.keys(ID_TO_ZH);
    for (var i = 0; i < keys.length; i++) {
      var zh = ID_TO_ZH[keys[i]];
      if (trimmed.indexOf(zh) !== -1) return keys[i];
    }
    return null;
  }

  function shortLabel(name) {
    var s = String(name || '').trim();
    if (s.indexOf(' · ') !== -1) {
      var parts = s.split(' · ');
      s = parts[parts.length - 1];
    } else if (s.indexOf(' & ') !== -1) {
      s = s.split(' & ')[0];
    }
    if (s.length > 7) return s.slice(0, 6) + '…';
    return s;
  }

  function buildPinSvg(visitor) {
    var st = VISITOR_STYLES[visitor] || VISITOR_STYLES.together;
    var fill = isDarkTheme() ? st.darkColor : st.color;
    return (
      '<svg viewBox="0 0 28 36" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<path d="M14 1C6.82 1 1 6.82 1 14c0 9.1 11.4 20.1 12.25 20.9a1.1 1.1 0 0 0 1.5 0C15.6 34.1 27 23.1 27 14 27 6.82 21.18 1 14 1z" fill="' +
      fill +
      '" stroke="#ffffff" stroke-width="1.8"/>' +
      st.iconSvg +
      '</svg>'
    );
  }

  document.addEventListener('DOMContentLoaded', function () {
    var stageEl = document.getElementById('footprints-map');
    var dataEl = document.getElementById('footprints-data');
    if (!stageEl || !dataEl) return;

    var footprints = [];
    try { footprints = JSON.parse(dataEl.textContent || '[]'); } catch (e) { footprints = []; }

    var fpById = {};
    footprints.forEach(function (fp) { fpById[String(fp.id)] = fp; });

    // Map DOM
    var canvas = document.getElementById('fp-map-canvas');
    var overlayEl = document.getElementById('fp-pins-overlay');
    var popoverEl = document.getElementById('fp-popover');
    var hudEl = document.getElementById('fp-hover-hud');
    var atlasUrl = stageEl.dataset.atlasUrl || '/static/vendor/map/countries-50m.json';
    var usStatesUrl = stageEl.dataset.usStatesUrl || '/static/vendor/map/us-states-10m.json';

    // Controls
    var filterPills = Array.prototype.slice.call(document.querySelectorAll('[data-fp-filter]'));
    var regionBtns = Array.prototype.slice.call(document.querySelectorAll('[data-fp-region]'));
    var labelsToggleBtn = document.getElementById('fp-labels-toggle');
    var zoomInBtn = document.getElementById('fp-zoom-in');
    var zoomOutBtn = document.getElementById('fp-zoom-out');
    var zoomResetBtn = document.getElementById('fp-zoom-reset');
    var openAddBtn = document.getElementById('fp-open-add-btn');

    // List DOM
    var listRows = Array.prototype.slice.call(document.querySelectorAll('[data-fp-row]'));
    var listScopeLabelEl = document.getElementById('fp-list-scope-label');
    var listScopeResetBtn = document.getElementById('fp-list-scope-reset');
    var listCountEl = document.getElementById('fp-list-visible-count');
    var listEmptyEl = document.getElementById('fp-list-empty');
    var listSearchInput = document.getElementById('fp-list-search');

    // Footprint Modal (Search-first + Manual Toggle)
    var fpModal = document.getElementById('footprint-modal');
    var fpModalTitle = document.getElementById('footprint-modal-title');
    var fpForm = document.getElementById('footprint-form');
    var fpSubmitBtn = document.getElementById('fp-submit-btn');
    var inputModeToggleBtn = document.getElementById('fp-input-mode-toggle');
    var searchModePanel = document.getElementById('fp-search-mode-panel');
    var manualFieldsPanel = document.getElementById('fp-manual-fields');
    var pickedSummaryEl = document.getElementById('fp-picked-summary');
    var searchErrorEl = document.getElementById('fp-search-error');
    var geoInput = document.getElementById('fp-geo-query');
    var geoBtn = document.getElementById('fp-geo-search-btn');
    var geoResults = document.getElementById('fp-geo-results');
    var popupDeleteForm = document.getElementById('fp-popup-delete-form');

    var fieldName = document.getElementById('id_name');
    var fieldVisitor = document.getElementById('id_visitor');
    var fieldCountry = document.getElementById('id_country');
    var fieldRegion = document.getElementById('id_region');
    var fieldLat = document.getElementById('id_latitude');
    var fieldLng = document.getElementById('id_longitude');
    var fieldDate = document.getElementById('id_visit_date');
    var fieldNotes = document.getElementById('id_notes');

    var state = {
      visitor: '',
      regionKey: 'world', // 'world' | 'americas' | 'europe' | 'asia'
      query: '',
      showLabels: false,
      selectedId: null,
      hoveredCountryId: null,
      inputMode: 'search', // 'search' | 'manual'
      interacting: false,
      zoom: 1.0,
      tx: 0,
      ty: 0,
      width: 960,
      height: 520,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
    };

    var activeFilterPill = document.querySelector('[data-fp-filter].is-active');
    if (activeFilterPill) state.visitor = activeFilterPill.dataset.visitor || '';

    // Pre-projected Path2D geometry caches (built ONCE on load -> 60fps pan/pinch!)
    var unitMercator = typeof window.d3 !== 'undefined'
      ? d3.geoMercator().scale(UNIT_SCALE).translate([0, 0])
      : null;
    var countryEntries = []; // { id, feature, path, colorIdx, minX, minY, maxX, maxY }
    var usStateEntries = []; // { id, feature, path, minX, minY, maxX, maxY }
    var graticulePath = null;
    var visitedCountriesCache = {};
    var visitedUsStatesCache = {};
    var animCancel = null;

    // Offscreen oversized vector snapshot canvas (0.2ms drawImage during pinch/pan!)
    var vecCanvas = document.createElement('canvas');
    var vecSnap = null; // { s, trX, trY, w, h, padX, padY, vw, vh, dpr, dark, visitor, hoveredId }
    var vecDirty = true;

    // Persistent DOM pool for pins (never destroyed during drag/pinch!)
    var pinLayerEl = document.createElement('div');
    pinLayerEl.className = 'fp-pins-layer';
    var labelLayerEl = document.createElement('div');
    labelLayerEl.className = 'fp-labels-layer';
    if (overlayEl) {
      overlayEl.innerHTML = '';
      overlayEl.appendChild(pinLayerEl);
      overlayEl.appendChild(labelLayerEl);
    }
    var pinNodesById = {};
    var lastPinTheme = null;
    var suppressClickUntil = 0;

    // rAF frame scheduler (coalesces 120Hz touch/wheel into 1 crisp render per frame)
    var rafScheduled = false;
    var tileFetchTimer = null;

    function scheduleRender() {
      if (rafScheduled) return;
      rafScheduled = true;
      requestAnimationFrame(function () {
        rafScheduled = false;
        renderFrame();
      });
    }

    function scheduleSettledTileFetch() {
      clearTimeout(tileFetchTimer);
      tileFetchTimer = setTimeout(function () {
        state.interacting = false;
        scheduleRender();
      }, 95);
    }

    // -----------------------------------------------------------------------
    // High-Zoom Detailed Esri World Topo Tile Cache (Parent Fallback During Pinch)
    // -----------------------------------------------------------------------
    var tileCache = {};
    var tileKeysOrder = [];
    var MAX_TILES = 160;

    function getTileKey(z, x, y) {
      return z + '/' + x + '/' + y;
    }

    function fetchOrGetTile(z, x, y, allowFetch) {
      var n = 1 << z;
      var wrappedX = ((x % n) + n) % n;
      if (y < 0 || y >= n) return null;
      var key = getTileKey(z, wrappedX, y);
      if (tileCache[key]) return tileCache[key];
      if (!allowFetch) return null;

      var url =
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/' +
        z + '/' + y + '/' + wrappedX;

      var entry = { status: 'loading', img: new Image() };
      entry.img.crossOrigin = 'anonymous';
      entry.img.onload = function () {
        entry.status = 'loaded';
        scheduleRender();
      };
      entry.img.onerror = function () {
        entry.status = 'error';
      };
      entry.img.src = url;

      tileCache[key] = entry;
      tileKeysOrder.push(key);
      if (tileKeysOrder.length > MAX_TILES) {
        var oldKey = tileKeysOrder.shift();
        delete tileCache[oldKey];
      }
      return entry;
    }

    function findParentLoadedTile(z, wrappedX, y) {
      for (var pz = z - 1; pz >= 4; pz--) {
        var shift = z - pz;
        var px = wrappedX >> shift;
        var py = y >> shift;
        var entry = tileCache[getTileKey(pz, px, py)];
        if (entry && entry.status === 'loaded') {
          var subCount = 1 << shift;
          var subX = wrappedX - (px << shift);
          var subY = y - (py << shift);
          return {
            img: entry.img,
            sx: (subX / subCount) * entry.img.width,
            sy: (subY / subCount) * entry.img.height,
            sw: entry.img.width / subCount,
            sh: entry.img.height / subCount,
          };
        }
      }
      return null;
    }

    // -----------------------------------------------------------------------
    // Modal Helpers: Search-First Add Footprint + Toggle to Manual Entry
    // -----------------------------------------------------------------------
    function openBackdrop(el) {
      if (!el) return;
      el.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }

    function clearGeoResults() {
      if (!geoResults) return;
      geoResults.innerHTML = '';
      geoResults.classList.remove('is-open');
    }

    function setFootprintInputMode(mode) {
      state.inputMode = mode === 'manual' ? 'manual' : 'search';
      var isManual = state.inputMode === 'manual';

      if (searchModePanel) searchModePanel.hidden = isManual;
      if (manualFieldsPanel) manualFieldsPanel.hidden = !isManual;
      if (inputModeToggleBtn) {
        inputModeToggleBtn.textContent = isManual ? '切换搜索地点' : '切换手动输入';
      }
      if (searchErrorEl) searchErrorEl.hidden = true;

      // Prevent hidden native required inputs from blocking form submit
      [fieldName, fieldLat, fieldLng].forEach(function (inp) {
        if (inp) inp.required = isManual;
      });
    }

    if (inputModeToggleBtn) {
      inputModeToggleBtn.addEventListener('click', function () {
        setFootprintInputMode(state.inputMode === 'manual' ? 'search' : 'manual');
        if (state.inputMode === 'manual' && fieldName) {
          fieldName.focus();
        } else if (state.inputMode === 'search' && geoInput) {
          geoInput.focus();
        }
      });
    }

    function showPickedSummary(name, country, region, lat, lng) {
      if (!pickedSummaryEl) return;
      var loc = [country, region].filter(Boolean).join(' · ');
      pickedSummaryEl.innerHTML =
        '<span>✅ 已定位：<strong>' + escapeHtml(name) + '</strong>' +
        (loc ? '（' + escapeHtml(loc) + '）' : '') +
        '</span>' +
        '<span class="mono muted" style="font-size:0.74rem;">' +
        Number(lat).toFixed(2) + ', ' + Number(lng).toFixed(2) +
        '</span>';
      pickedSummaryEl.hidden = false;
      if (searchErrorEl) searchErrorEl.hidden = true;
    }

    function openAddFootprintModal() {
      if (!fpForm) return;
      fpForm.action = fpForm.dataset.addUrl || '/book/footprints/add/';
      if (fpModalTitle) fpModalTitle.textContent = '新增足迹';
      if (fpSubmitBtn) fpSubmitBtn.textContent = '保存足迹';
      fpForm.reset();
      if (geoInput) geoInput.value = '';
      clearGeoResults();
      if (pickedSummaryEl) pickedSummaryEl.hidden = true;
      if (searchErrorEl) searchErrorEl.hidden = true;

      // Default to search mode when adding a new place
      setFootprintInputMode('search');
      openBackdrop(fpModal);
      if (geoInput) geoInput.focus();
    }

    function openEditFootprintModal(id) {
      var fp = fpById[String(id)];
      if (!fp || !fpForm) return;
      fpForm.action = fp.edit_url;
      if (fpModalTitle) fpModalTitle.textContent = '编辑足迹 · ' + fp.name;
      if (fpSubmitBtn) fpSubmitBtn.textContent = '更新足迹';
      if (geoInput) geoInput.value = '';
      clearGeoResults();
      if (pickedSummaryEl) pickedSummaryEl.hidden = true;
      if (searchErrorEl) searchErrorEl.hidden = true;

      if (fieldName) fieldName.value = fp.name || '';
      if (fieldVisitor) fieldVisitor.value = fp.visitor || 'together';
      if (fieldCountry) fieldCountry.value = fp.country || '';
      if (fieldRegion) fieldRegion.value = fp.region || '';
      if (fieldLat) fieldLat.value = fp.latitude != null ? fp.latitude : '';
      if (fieldLng) fieldLng.value = fp.longitude != null ? fp.longitude : '';
      if (fieldDate) fieldDate.value = fp.visit_date || '';
      if (fieldNotes) fieldNotes.value = fp.notes || '';

      setFootprintInputMode('manual');
      openBackdrop(fpModal);
    }

    if (fpForm) {
      fpForm.addEventListener('submit', function (e) {
        if (state.inputMode === 'search') {
          var hasName = fieldName && fieldName.value.trim();
          var hasLat = fieldLat && fieldLat.value.trim() !== '';
          var hasLng = fieldLng && fieldLng.value.trim() !== '';
          if (!hasName || !hasLat || !hasLng) {
            e.preventDefault();
            if (searchErrorEl) searchErrorEl.hidden = false;
            if (geoInput) geoInput.focus();
          }
        }
      });
    }

    function triggerDeleteFootprint(id) {
      var fp = fpById[String(id)];
      if (!fp || !popupDeleteForm) return;
      if (!window.confirm('确定要删除足迹「' + fp.name + '」吗？')) return;
      popupDeleteForm.action = fp.delete_url;
      popupDeleteForm.submit();
    }

    if (openAddBtn) openAddBtn.addEventListener('click', openAddFootprintModal);

    document.querySelectorAll('[data-fp-delete-form]').forEach(function (delForm) {
      delForm.addEventListener('submit', function (e) {
        e.stopPropagation();
        var name = delForm.dataset.fpName || '这条记录';
        if (!window.confirm('确定要删除「' + name + '」吗？')) e.preventDefault();
      });
    });

    document.querySelectorAll('[data-fp-edit]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        openEditFootprintModal(btn.dataset.fpEdit);
      });
    });

    // Geocoding search inside Add modal
    function runGeoSearch() {
      if (!geoInput || !geoResults) return;
      var q = geoInput.value.trim();
      if (!q) return;
      geoResults.innerHTML = '<div class="fp-geo-item">正在搜索地点...</div>';
      geoResults.classList.add('is-open');

      var url =
        'https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=6&accept-language=zh-CN,en&q=' +
        encodeURIComponent(q);

      fetch(url)
        .then(function (resp) { return resp.json(); })
        .then(function (items) {
          if (!Array.isArray(items) || !items.length) {
            geoResults.innerHTML =
              '<div class="fp-geo-item">未找到匹配结果，可尝试英文地名或点击右上角「切换手动输入」</div>';
            return;
          }
          geoResults.innerHTML = '';
          items.forEach(function (item) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'fp-geo-item';
            btn.textContent = item.display_name;
            btn.addEventListener('click', function () {
              var addr = item.address || {};
              var lat = Number(item.lat).toFixed(4);
              var lng = Number(item.lon).toFixed(4);
              var pickedName =
                addr.city || addr.town || addr.village || addr.county || q;
              var pickedCountry = addr.country || '';
              var pickedRegion = addr.state || addr.province || addr.region || '';

              if (fieldName) fieldName.value = pickedName;
              if (fieldCountry) fieldCountry.value = pickedCountry;
              if (fieldRegion) fieldRegion.value = pickedRegion;
              if (fieldLat) fieldLat.value = lat;
              if (fieldLng) fieldLng.value = lng;

              showPickedSummary(pickedName, pickedCountry, pickedRegion, lat, lng);
              clearGeoResults();
            });
            geoResults.appendChild(btn);
          });
        })
        .catch(function () {
          geoResults.innerHTML =
            '<div class="fp-geo-item">搜索暂时不可用，请点击右上角「切换手动输入」填写</div>';
        });
    }

    if (geoBtn) geoBtn.addEventListener('click', runGeoSearch);
    if (geoInput) {
      geoInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          runGeoSearch();
        }
      });
    }

    // -----------------------------------------------------------------------
    // Continent & Visitor Filtering
    // -----------------------------------------------------------------------
    function matchesActiveContinent(fp) {
      var rk = state.regionKey;
      if (!rk || rk === 'world') return true;
      var country = (fp.country || '').trim();
      var table = CONTINENT_COUNTRIES[rk];
      if (table && table[country]) return true;
      // Coordinate fallback for newly added countries not in dictionary
      if (rk === 'americas') return fp.longitude <= -30;
      if (rk === 'europe') return fp.longitude > -30 && fp.longitude <= 45 && fp.latitude >= 34;
      if (rk === 'asia') return fp.longitude > 45 && fp.latitude >= -10;
      return true;
    }

    function getMapFootprints() {
      return footprints.filter(function (fp) {
        return !state.visitor || fp.visitor === state.visitor;
      });
    }

    function getListFootprints() {
      var q = state.query;
      return footprints.filter(function (fp) {
        if (state.visitor && fp.visitor !== state.visitor) return false;
        if (!matchesActiveContinent(fp)) return false;
        if (!q) return true;
        var memTitles = (fp.memories || []).map(function (m) { return m.title; }).join(' ');
        var hay = (
          (fp.name || '') + ' ' +
          (fp.country || '') + ' ' +
          (fp.region || '') + ' ' +
          (fp.notes || '') + ' ' +
          memTitles
        ).toLowerCase();
        return hay.indexOf(q) !== -1;
      });
    }

    function rebuildVisitedCaches() {
      var mapFps = getMapFootprints();
      visitedCountriesCache = computeVisitedMap(mapFps, '_countryId');
      visitedUsStatesCache = computeVisitedMap(mapFps, '_usStateId');
      vecDirty = true;
    }

    function computeVisitedMap(matched, keyProp) {
      var map = {};
      matched.forEach(function (fp) {
        var cid = fp[keyProp];
        if (!cid) return;
        if (!map[cid]) map[cid] = { count: 0, together: 0, wanqing: 0, linzhou: 0 };
        map[cid].count += 1;
        if (fp.visitor === 'together') map[cid].together += 1;
        else if (fp.visitor === 'wanqing') map[cid].wanqing += 1;
        else if (fp.visitor === 'linzhou') map[cid].linzhou += 1;
      });
      Object.keys(map).forEach(function (cid) {
        var info = map[cid];
        if (info.together > 0) info.primaryVisitor = 'together';
        else if (info.wanqing > 0 && info.linzhou === 0) info.primaryVisitor = 'wanqing';
        else if (info.linzhou > 0 && info.wanqing === 0) info.primaryVisitor = 'linzhou';
        else info.primaryVisitor = 'together';
      });
      return map;
    }

    // -----------------------------------------------------------------------
    // Fast Affine Camera Math (Zero per-frame D3 re-projection!)
    // -----------------------------------------------------------------------
    function getBaseScale() {
      var scaleByW = state.width / (2 * Math.PI * 0.94);
      var scaleByH = state.height / 3.25;
      return Math.min(scaleByW, scaleByH);
    }

    function getCameraTransform() {
      var scale = getBaseScale() * state.zoom;
      var cyOffset = state.height * 0.08 * Math.min(1, 1.5 / state.zoom);
      return {
        scale: scale,
        s: scale / UNIT_SCALE,
        trX: state.width / 2 + state.tx,
        trY: state.height / 2 + cyOffset + state.ty,
      };
    }

    function projectUnit(ux, uy, cam) {
      return [cam.trX + ux * cam.s, cam.trY + uy * cam.s];
    }

    function invertScreenPoint(sx, sy) {
      if (!unitMercator) return null;
      var cam = getCameraTransform();
      var ux = (sx - cam.trX) / cam.s;
      var uy = (sy - cam.trY) / cam.s;
      var lonLat = unitMercator.invert([ux, uy]);
      if (!lonLat || isNaN(lonLat[0]) || isNaN(lonLat[1])) return null;
      if (lonLat[0] < -180 || lonLat[0] > 180 || lonLat[1] < -85 || lonLat[1] > 85) return null;
      return { lon: lonLat[0], lat: lonLat[1], ux: ux, uy: uy };
    }

    function clampPan() {
      var worldPx = 2 * Math.PI * getBaseScale() * state.zoom;
      var maxTx = Math.max(state.width * 0.35, worldPx * 0.52 - state.width * 0.25);
      var maxTy = Math.max(state.height * 0.45, worldPx * 0.44 - state.height * 0.2);
      state.tx = clamp(state.tx, -maxTx, maxTx);
      state.ty = clamp(state.ty, -maxTy, maxTy);
    }

    function findCountryAtLonLat(lon, lat, ux, uy) {
      var hasU = ux != null && uy != null;
      for (var i = 0; i < countryEntries.length; i++) {
        var c = countryEntries[i];
        if (hasU && (ux < c.minX || ux > c.maxX || uy < c.minY || uy > c.maxY)) continue;
        if (d3.geoContains(c.feature, [lon, lat])) {
          return c.feature;
        }
      }
      return null;
    }

    function findUsStateAtLonLat(lon, lat) {
      for (var i = 0; i < usStateEntries.length; i++) {
        if (d3.geoContains(usStateEntries[i].feature, [lon, lat])) {
          return usStateEntries[i].feature;
        }
      }
      return null;
    }

    // -----------------------------------------------------------------------
    // Persistent Pin DOM Pool (Zero DOM creation during drag/pinch!)
    // -----------------------------------------------------------------------
    function ensurePinPool() {
      var dark = isDarkTheme();
      var needRebuildSvg = lastPinTheme !== dark;
      lastPinTheme = dark;

      footprints.forEach(function (fp) {
        var key = String(fp.id);
        var btn = pinNodesById[key];
        if (!btn) {
          btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'fp-stage-pin is-' + fp.visitor;
          btn.title = fp.name + (fp.visit_date ? ' · ' + fp.visit_date : '');
          btn.setAttribute('aria-label', fp.name + '（' + fp.visitor_label + '）');
          btn.dataset.fpPinId = key;
          btn.innerHTML = buildPinSvg(fp.visitor);

          btn.addEventListener('mouseenter', function () {
            if (hudEl) {
              hudEl.textContent =
                fp.name +
                (fp.visit_date ? ' · ' + fp.visit_date : '') +
                '（' + fp.visitor_label + '）';
              hudEl.classList.add('is-visible');
            }
          });

          btn.addEventListener('mouseleave', function () {
            if (hudEl && !state.selectedId) {
              hudEl.classList.remove('is-visible');
            }
          });

          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            if (Date.now() < suppressClickUntil) return;
            state.selectedId = fp.id;
            showPopover(fp);
            scheduleRender();
          });

          pinLayerEl.appendChild(btn);
          pinNodesById[key] = btn;
        } else if (needRebuildSvg) {
          btn.innerHTML = buildPinSvg(fp.visitor);
        }
      });
    }

    // -----------------------------------------------------------------------
    // 60fps Offscreen Vector Snapshot + Canvas & Overlay Frame Renderer
    // -----------------------------------------------------------------------
    function resizeStage() {
      if (!canvas) return;
      var rect = stageEl.getBoundingClientRect();
      state.width = Math.max(240, Math.round(rect.width));
      state.height = Math.max(300, Math.round(rect.height));
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(state.width * state.dpr);
      canvas.height = Math.round(state.height * state.dpr);
      canvas.style.width = state.width + 'px';
      canvas.style.height = state.height + 'px';
      vecDirty = true;
      clampPan();
    }

    function rebuildVectorSnapshot(cam, dark) {
      var w = state.width;
      var h = state.height;
      var padX = Math.round(w * 0.25);
      var padY = Math.round(h * 0.25);
      var vw = w + padX * 2;
      var vh = h + padY * 2;
      var snapDpr = Math.min(state.dpr, 2);
      if (vw * snapDpr > 3600 || vh * snapDpr > 3600) {
        snapDpr = Math.min(snapDpr, 3600 / Math.max(vw, vh));
      }

      var pw = Math.max(1, Math.round(vw * snapDpr));
      var ph = Math.max(1, Math.round(vh * snapDpr));
      if (vecCanvas.width !== pw || vecCanvas.height !== ph) {
        vecCanvas.width = pw;
        vecCanvas.height = ph;
      }

      var vctx = vecCanvas.getContext('2d');
      var s = cam.s;
      var offTrX = cam.trX + padX;
      var offTrY = cam.trY + padY;

      // Visible unit-Mercator bounding box for fast viewport culling
      var vMinX = (0 - offTrX) / s;
      var vMaxX = (vw - offTrX) / s;
      var vMinY = (0 - offTrY) / s;
      var vMaxY = (vh - offTrY) / s;

      vctx.save();
      vctx.setTransform(snapDpr, 0, 0, snapDpr, 0, 0);
      vctx.clearRect(0, 0, vw, vh);
      vctx.translate(offTrX, offTrY);
      vctx.scale(s, s);

      if (graticulePath && state.zoom < 6) {
        vctx.lineWidth = 0.6 / s;
        vctx.strokeStyle = dark ? 'rgba(165, 210, 240, 0.1)' : 'rgba(42, 108, 152, 0.12)';
        vctx.stroke(graticulePath);
      }

      var pastel = dark ? PASTEL_DARK : PASTEL_LIGHT;
      var hoveredEntry = null;
      var useSoftUs = usStateEntries.length > 0 && state.zoom >= 1.8;
      var baseStroke = dark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.85)';

      for (var i = 0; i < countryEntries.length; i++) {
        var c = countryEntries[i];
        if (!c.path) continue;
        if (c.maxX < vMinX || c.minX > vMaxX || c.maxY < vMinY || c.minY > vMaxY) continue;
        var visited = visitedCountriesCache[c.id];
        var isHovered = !state.interacting && state.hoveredCountryId === c.id;
        if (isHovered) hoveredEntry = c;

        if (visited) {
          var vst = VISITOR_STYLES[visited.primaryVisitor] || VISITOR_STYLES.together;
          vctx.fillStyle = (c.id === '840' && useSoftUs)
            ? (dark ? vst.fillSoftDark : vst.fillSoftLight)
            : (dark ? vst.fillDark : vst.fillLight);
          vctx.fill(c.path);
          vctx.lineWidth = (isHovered ? 1.8 : 1.05) / s;
          vctx.strokeStyle = dark ? vst.strokeDark : vst.strokeLight;
          vctx.stroke(c.path);
        } else {
          vctx.fillStyle = pastel[c.colorIdx];
          vctx.fill(c.path);
          vctx.lineWidth = 0.65 / s;
          vctx.strokeStyle = baseStroke;
          vctx.stroke(c.path);
        }
      }

      if (usStateEntries.length && state.zoom >= 1.6) {
        var stateAlpha = clamp((state.zoom - 1.6) / 1.2, 0, 1);
        vctx.globalAlpha = stateAlpha;
        var unvisStateStroke = dark ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.9)';
        for (var j = 0; j < usStateEntries.length; j++) {
          var se = usStateEntries[j];
          if (!se.path) continue;
          if (se.maxX < vMinX || se.minX > vMaxX || se.maxY < vMinY || se.minY > vMaxY) continue;
          var sVis = visitedUsStatesCache[se.id];
          if (sVis) {
            var svst = VISITOR_STYLES[sVis.primaryVisitor] || VISITOR_STYLES.together;
            vctx.fillStyle = dark ? svst.fillDark : svst.fillLight;
            vctx.fill(se.path);
            vctx.lineWidth = 1.1 / s;
            vctx.strokeStyle = dark ? svst.strokeDark : svst.strokeLight;
            vctx.stroke(se.path);
          } else {
            vctx.lineWidth = 0.7 / s;
            vctx.strokeStyle = unvisStateStroke;
            vctx.stroke(se.path);
          }
        }
        vctx.globalAlpha = 1.0;
      }

      if (hoveredEntry && state.zoom < TILE_FADE_END) {
        vctx.lineWidth = 1.8 / s;
        vctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(31, 35, 32, 0.42)';
        vctx.stroke(hoveredEntry.path);
      }

      vctx.restore();

      vecSnap = {
        s: s,
        trX: cam.trX,
        trY: cam.trY,
        w: w,
        h: h,
        padX: padX,
        padY: padY,
        vw: vw,
        vh: vh,
        dark: dark,
        visitor: state.visitor,
        hoveredId: state.interacting ? null : state.hoveredCountryId,
      };
      vecDirty = false;
    }

    function renderDetailedTiles(ctx, cam, dark, tileAlpha) {
      if (tileAlpha <= 0.01) return;
      var scale = cam.scale;
      var worldPx = 2 * Math.PI * scale;
      var z = clamp(Math.floor(Math.log2(worldPx / 256) + 0.35), 4, 14);
      var n = 1 << z;
      var tileSize = worldPx / n;
      var originX = cam.trX - Math.PI * scale;
      var originY = cam.trY - Math.PI * scale;

      var minTileX = Math.floor((0 - originX) / tileSize);
      var maxTileX = Math.floor((state.width - originX) / tileSize);
      var minTileY = clamp(Math.floor((0 - originY) / tileSize), 0, n - 1);
      var maxTileY = clamp(Math.floor((state.height - originY) / tileSize), 0, n - 1);

      if ((maxTileX - minTileX + 1) * (maxTileY - minTileY + 1) > 72) return;

      var allowFetch = !state.interacting;
      ctx.save();
      ctx.globalAlpha = tileAlpha;
      if (dark) {
        ctx.filter = 'brightness(0.84) contrast(1.06) saturate(1.05)';
      }
      for (var ty = minTileY; ty <= maxTileY; ty++) {
        for (var tx = minTileX; tx <= maxTileX; tx++) {
          var wrappedX = ((tx % n) + n) % n;
          var dx = originX + tx * tileSize;
          var dy = originY + ty * tileSize;
          var entry = fetchOrGetTile(z, tx, ty, allowFetch);
          if (entry && entry.status === 'loaded') {
            ctx.drawImage(entry.img, dx, dy, tileSize + 0.6, tileSize + 0.6);
          } else {
            var parent = findParentLoadedTile(z, wrappedX, ty);
            if (parent) {
              ctx.drawImage(
                parent.img,
                parent.sx, parent.sy, parent.sw, parent.sh,
                dx, dy, tileSize + 0.6, tileSize + 0.6
              );
            }
          }
        }
      }
      ctx.restore();
    }

    function renderFrame() {
      if (!canvas || !countryEntries.length) return;

      var ctx = canvas.getContext('2d');
      var w = state.width;
      var h = state.height;
      var dark = isDarkTheme();
      var cam = getCameraTransform();
      var s = cam.s;

      ctx.save();
      ctx.scale(state.dpr, state.dpr);
      ctx.clearRect(0, 0, w, h);

      // 1. Ocean backdrop
      var wGrad = ctx.createLinearGradient(0, 0, 0, h);
      if (dark) {
        wGrad.addColorStop(0, '#132234');
        wGrad.addColorStop(0.5, '#182e45');
        wGrad.addColorStop(1, '#112031');
      } else {
        wGrad.addColorStop(0, '#dff1fb');
        wGrad.addColorStop(0.5, '#cce8f8');
        wGrad.addColorStop(1, '#b7ddf3');
      }
      ctx.fillStyle = wGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Ultra-fast GPU blit of cached oversized vector snapshot!
      var needRebuild =
        vecDirty ||
        !vecSnap ||
        vecSnap.dark !== dark ||
        vecSnap.visitor !== state.visitor ||
        vecSnap.w !== w ||
        vecSnap.h !== h;

      if (!needRebuild) {
        var k = s / vecSnap.s;
        var dxTest = cam.trX - (vecSnap.trX + vecSnap.padX) * k;
        var dyTest = cam.trY - (vecSnap.trY + vecSnap.padY) * k;
        var dwTest = vecSnap.vw * k;
        var dhTest = vecSnap.vh * k;

        if (!state.interacting) {
          var camMoved =
            Math.abs(k - 1) > 0.0005 ||
            Math.abs(cam.trX - vecSnap.trX) > 0.25 ||
            Math.abs(cam.trY - vecSnap.trY) > 0.25 ||
            vecSnap.hoveredId !== state.hoveredCountryId;
          if (camMoved) needRebuild = true;
        } else {
          // During active pinch/drag: only rebuild if panned past the 25% buffer or zoomed >2x
          if (
            k < 0.5 ||
            k > 2.15 ||
            dxTest > 2 ||
            dyTest > 2 ||
            dxTest + dwTest < w - 2 ||
            dyTest + dhTest < h - 2
          ) {
            needRebuild = true;
          }
        }
      }

      if (needRebuild) {
        rebuildVectorSnapshot(cam, dark);
      }

      if (vecSnap) {
        var drawK = s / vecSnap.s;
        var drawX = cam.trX - (vecSnap.trX + vecSnap.padX) * drawK;
        var drawY = cam.trY - (vecSnap.trY + vecSnap.padY) * drawK;
        var drawW = vecSnap.vw * drawK;
        var drawH = vecSnap.vh * drawK;
        ctx.drawImage(vecCanvas, drawX, drawY, drawW, drawH);
      }

      // 3. High-Zoom Esri World Topo Tiles (fade in smoothly when zoomed in!)
      var tileAlpha = clamp(
        (state.zoom - TILE_FADE_START) / (TILE_FADE_END - TILE_FADE_START),
        0,
        0.92
      );
      if (tileAlpha > 0.01) {
        renderDetailedTiles(ctx, cam, dark, tileAlpha);

        if (usStateEntries.length && !state.interacting) {
          var vMinX = (0 - cam.trX) / s;
          var vMaxX = (w - cam.trX) / s;
          var vMinY = (0 - cam.trY) / s;
          var vMaxY = (h - cam.trY) / s;
          ctx.save();
          ctx.translate(cam.trX, cam.trY);
          ctx.scale(s, s);
          ctx.globalAlpha = 0.55;
          for (var u = 0; u < usStateEntries.length; u++) {
            var ue = usStateEntries[u];
            var uVis = visitedUsStatesCache[ue.id];
            if (!uVis || !ue.path) continue;
            if (ue.maxX < vMinX || ue.minX > vMaxX || ue.maxY < vMinY || ue.minY > vMaxY) continue;
            var uvst = VISITOR_STYLES[uVis.primaryVisitor] || VISITOR_STYLES.together;
            ctx.lineWidth = 1.6 / s;
            ctx.strokeStyle = dark ? uvst.strokeDark : uvst.strokeLight;
            ctx.stroke(ue.path);
          }
          ctx.restore();
        }
      }

      ctx.restore();

      // 4. Fast Pin Transform Update & Optional Labels
      updatePersistentPinsAndLabels(cam);
      updatePopoverPosition(cam);
    }

    function updatePersistentPinsAndLabels(cam) {
      ensurePinPool();
      var compactPins = state.zoom >= 5.0;
      var visible = [];

      footprints.forEach(function (fp) {
        var btn = pinNodesById[String(fp.id)];
        if (!btn) return;
        var visitorOk = !state.visitor || fp.visitor === state.visitor;
        if (!visitorOk || fp._ux == null) {
          btn.style.display = 'none';
          return;
        }
        var pt = projectUnit(fp._ux, fp._uy, cam);
        var x = pt[0];
        var y = pt[1];
        if (x < -28 || x > state.width + 28 || y < -28 || y > state.height + 28) {
          btn.style.display = 'none';
          return;
        }
        btn.style.display = '';
        btn.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
        btn.classList.toggle('is-compact', compactPins);
        btn.classList.toggle('is-selected', String(fp.id) === String(state.selectedId));
        visible.push({ fp: fp, x: x, y: y });
      });

      // Labels ONLY shown when user clicked 🏷️ 地名
      if (!state.showLabels) {
        if (labelLayerEl.childNodes.length) labelLayerEl.innerHTML = '';
        return;
      }

      var labelFrag = document.createDocumentFragment();
      var occupiedBoxes = visible.map(function (item) {
        return [item.x - 10, item.y - 28, item.x + 10, item.y];
      });

      var labelOrder = visible.slice().sort(function (a, b) {
        if (String(a.fp.id) === String(state.selectedId)) return -1;
        if (String(b.fp.id) === String(state.selectedId)) return 1;
        var aSolo = a.fp.visitor !== 'together' ? 0 : 1;
        var bSolo = b.fp.visitor !== 'together' ? 0 : 1;
        if (aSolo !== bSolo) return aSolo - bSolo;
        return (b.fp.sort_date || '').localeCompare(a.fp.sort_date || '');
      });

      labelOrder.forEach(function (item) {
        var fp = item.fp;
        var x = item.x;
        var y = item.y;
        var isSelected = String(fp.id) === String(state.selectedId);
        var lblText = shortLabel(fp.name);
        var approxW = Math.min(108, Math.max(40, lblText.length * 11.5 + 14));
        var approxH = 20;

        var candidates = [
          [x + 12, y - 22],
          [x - approxW - 12, y - 22],
          [x - approxW / 2, y - 46],
          [x - approxW / 2, y + 4],
        ];

        var chosen = null;
        for (var c = 0; c < candidates.length; c++) {
          var cx1 = candidates[c][0];
          var cy1 = candidates[c][1];
          var cx2 = cx1 + approxW;
          var cy2 = cy1 + approxH;
          if (cx1 < 6 || cx2 > state.width - 6 || cy1 < 6 || cy2 > state.height - 44) continue;
          var hits = false;
          if (!isSelected) {
            for (var k = 0; k < occupiedBoxes.length; k++) {
              var b = occupiedBoxes[k];
              if (!(cx2 < b[0] || cx1 > b[2] || cy2 < b[1] || cy1 > b[3])) {
                hits = true;
                break;
              }
            }
          }
          if (!hits) {
            chosen = [cx1, cy1, cx2, cy2];
            break;
          }
        }

        if (!chosen && (isSelected || state.zoom >= 10.0)) {
          chosen = [x + 12, y - 22, x + 12 + approxW, y - 2];
        }
        if (!chosen) return;

        occupiedBoxes.push([chosen[0] - 2, chosen[1] - 2, chosen[2] + 2, chosen[3] + 2]);
        var lbl = document.createElement('button');
        lbl.type = 'button';
        lbl.className = 'fp-floating-label is-' + fp.visitor + (isSelected ? ' is-selected' : '');
        lbl.style.transform = 'translate3d(' + chosen[0].toFixed(1) + 'px,' + chosen[1].toFixed(1) + 'px,0)';
        lbl.textContent = lblText;
        lbl.addEventListener('click', function (e) {
          e.stopPropagation();
          if (Date.now() < suppressClickUntil) return;
          state.selectedId = fp.id;
          showPopover(fp);
          scheduleRender();
        });
        labelFrag.appendChild(lbl);
      });

      labelLayerEl.innerHTML = '';
      labelLayerEl.appendChild(labelFrag);
    }

    // -----------------------------------------------------------------------
    // Pin Story Popover
    // -----------------------------------------------------------------------
    function showPopover(fp) {
      if (!popoverEl) return;
      var locLine = [fp.country, fp.region].filter(Boolean).join(' · ');
      var metaParts = [];
      if (locLine) metaParts.push(escapeHtml(locLine));
      if (fp.visit_date) metaParts.push(escapeHtml(fp.visit_date));

      var memHtml = '';
      if (fp.memories && fp.memories.length) {
        memHtml =
          '<div class="fp-pop-memories">' +
          fp.memories
            .slice(0, 3)
            .map(function (m) {
              var cls = m.kind === 'post' ? 'is-post' : 'is-event';
              var icon = m.kind === 'post' ? '📝' : '✨';
              return (
                '<a class="fp-mem-chip ' + cls + '" href="' + escapeHtml(m.url) + '">' +
                icon + ' ' + escapeHtml(m.title) +
                '</a>'
              );
            })
            .join('') +
          '</div>';
      }

      popoverEl.innerHTML =
        '<div class="fp-pop-top">' +
          '<h4 class="fp-pop-title">' + escapeHtml(fp.name) + '</h4>' +
          '<button type="button" class="fp-pop-close" data-pop-close aria-label="关闭">✕</button>' +
        '</div>' +
        '<div class="fp-pop-sub">' +
          '<span class="fp-badge fp-badge-' + escapeHtml(fp.visitor) + '">' + escapeHtml(fp.visitor_label) + '</span>' +
          (metaParts.length ? '<span>' + metaParts.join(' · ') + '</span>' : '') +
        '</div>' +
        (fp.notes ? '<p class="fp-pop-notes">' + escapeHtml(fp.notes) + '</p>' : '') +
        memHtml +
        '<div class="fp-pop-actions">' +
          '<button type="button" class="fp-popup-btn" data-pop-edit="' + fp.id + '">编辑</button>' +
          '<button type="button" class="fp-popup-btn fp-popup-btn-danger" data-pop-delete="' + fp.id + '">删除</button>' +
        '</div>';

      popoverEl.classList.add('is-open');

      var closeBtn = popoverEl.querySelector('[data-pop-close]');
      if (closeBtn) closeBtn.addEventListener('click', function (e) { e.stopPropagation(); closePopover(); });
      var editBtn = popoverEl.querySelector('[data-pop-edit]');
      if (editBtn) editBtn.addEventListener('click', function (e) { e.stopPropagation(); openEditFootprintModal(editBtn.dataset.popEdit); });
      var delBtn = popoverEl.querySelector('[data-pop-delete]');
      if (delBtn) delBtn.addEventListener('click', function (e) { e.stopPropagation(); triggerDeleteFootprint(delBtn.dataset.popDelete); });

      updatePopoverPosition(getCameraTransform());
    }

    function closePopover() {
      state.selectedId = null;
      if (popoverEl) popoverEl.classList.remove('is-open');
      if (hudEl) hudEl.classList.remove('is-visible');
      scheduleRender();
    }

    function updatePopoverPosition(cam) {
      if (!popoverEl || !popoverEl.classList.contains('is-open') || !state.selectedId) return;
      var fp = fpById[String(state.selectedId)];
      if (!fp || fp._ux == null) return;
      var pt = projectUnit(fp._ux, fp._uy, cam);
      var popW = popoverEl.offsetWidth || 275;
      var popH = popoverEl.offsetHeight || 150;
      var left = clamp(pt[0] - popW / 2, 12, state.width - popW - 12);
      var top = pt[1] - popH - 36;
      if (top < 12) top = Math.min(pt[1] + 14, state.height - popH - 12);
      popoverEl.style.left = left.toFixed(1) + 'px';
      popoverEl.style.top = top.toFixed(1) + 'px';
    }

    // -----------------------------------------------------------------------
    // Smooth Camera Transitions
    // -----------------------------------------------------------------------
    function cancelAnim() {
      if (animCancel) {
        animCancel();
        animCancel = null;
      }
    }

    function animateTo(targetZoom, targetTx, targetTy, duration, onComplete) {
      cancelAnim();
      var start = performance.now();
      var ms = duration || 500;
      var sZoom = state.zoom;
      var sTx = state.tx;
      var sTy = state.ty;
      var stopped = false;
      var rafId = null;
      state.interacting = true;

      function tick(now) {
        if (stopped) return;
        var t = clamp((now - start) / ms, 0, 1);
        var ease = 1 - Math.pow(1 - t, 3);
        state.zoom = sZoom + (targetZoom - sZoom) * ease;
        state.tx = sTx + (targetTx - sTx) * ease;
        state.ty = sTy + (targetTy - sTy) * ease;
        clampPan();
        renderFrame();
        if (t < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          animCancel = null;
          state.interacting = false;
          scheduleRender();
          if (onComplete) onComplete();
        }
      }

      animCancel = function () {
        stopped = true;
        state.interacting = false;
        if (rafId) cancelAnimationFrame(rafId);
      };
      rafId = requestAnimationFrame(tick);
    }

    function computeCameraForLonLat(lon, lat, zoom) {
      var targetZoom = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
      var scale = getBaseScale() * targetZoom;
      var s = scale / UNIT_SCALE;
      var cyOffset = state.height * 0.08 * Math.min(1, 1.5 / targetZoom);
      var up = unitMercator([lon, lat]);
      var tx = up ? -up[0] * s : 0;
      var ty = up ? -up[1] * s - cyOffset : 0;
      return { zoom: targetZoom, tx: tx, ty: ty };
    }

    function flyToLonLat(lon, lat, zoom, onDone) {
      var cam = computeCameraForLonLat(lon, lat, zoom || 12);
      animateTo(cam.zoom, cam.tx, cam.ty, 520, onDone);
    }

    function applyContinentPreset(regionKey, instant) {
      state.regionKey = CONTINENT_PRESETS[regionKey] ? regionKey : 'world';
      regionBtns.forEach(function (b) {
        b.classList.toggle('is-active', b.dataset.fpRegion === state.regionKey);
      });

      var preset = CONTINENT_PRESETS[state.regionKey];
      var cam =
        state.regionKey === 'world'
          ? { zoom: 1.0, tx: 0, ty: 0 }
          : computeCameraForLonLat(preset.centerLon, preset.centerLat, preset.zoom);

      if (instant) {
        state.zoom = cam.zoom;
        state.tx = cam.tx;
        state.ty = cam.ty;
        clampPan();
        syncListAndMap();
      } else {
        syncListOnly();
        animateTo(cam.zoom, cam.tx, cam.ty, 520);
      }
    }

    // -----------------------------------------------------------------------
    // 60fps Drag, Simultaneous 2-Finger Pinch-Zoom + Pan, & Wheel Zoom
    // Bound on stageEl so 2-finger pinch works even if fingers touch pins!
    // (No click-to-annotate on map!)
    // -----------------------------------------------------------------------
    var pointerState = {
      activePointers: {},
      dragging: false,
      capturedIds: {},
      startedOnPin: false,
      movedDist: 0,
      lastX: 0,
      lastY: 0,
      pinchDist: 0,
      pinchMidX: 0,
      pinchMidY: 0,
    };

    function getStageCoords(clientX, clientY) {
      var rect = stageEl.getBoundingClientRect();
      return [clientX - rect.left, clientY - rect.top];
    }

    function isUiOverlayTarget(target) {
      return !!(
        target &&
        target.closest &&
        target.closest('.fp-floating-regions, .fp-zoom-controls, .fp-popover')
      );
    }

    function captureStagePointer(pointerId) {
      if (pointerState.capturedIds[pointerId]) return;
      try {
        stageEl.setPointerCapture(pointerId);
        pointerState.capturedIds[pointerId] = true;
      } catch (_) {}
    }

    function zoomBy(factor, clientX, clientY) {
      var oldZoom = state.zoom;
      var newZoom = clamp(oldZoom * factor, MIN_ZOOM, MAX_ZOOM);
      if (newZoom !== oldZoom) {
        var xy =
          clientX != null && clientY != null
            ? getStageCoords(clientX, clientY)
            : [state.width / 2, state.height / 2];
        var cx = state.width / 2;
        var cyOld = state.height / 2 + state.height * 0.08 * Math.min(1, 1.5 / oldZoom);
        var cyNew = state.height / 2 + state.height * 0.08 * Math.min(1, 1.5 / newZoom);
        var ratio = newZoom / oldZoom;
        state.tx = (xy[0] - cx) - (xy[0] - cx - state.tx) * ratio;
        state.ty = (xy[1] - cyNew) - (xy[1] - cyOld - state.ty) * ratio;
      }
      state.zoom = newZoom;
      clampPan();
    }

    stageEl.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    stageEl.addEventListener('gesturechange', function (e) { e.preventDefault(); });

    stageEl.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (isUiOverlayTarget(e.target)) return;

      cancelAnim();
      var onPinOrLabel = !!(
        e.target &&
        e.target.closest &&
        e.target.closest('.fp-stage-pin, .fp-floating-label')
      );
      pointerState.activePointers[e.pointerId] = { x: e.clientX, y: e.clientY };

      var keys = Object.keys(pointerState.activePointers);
      if (keys.length === 1) {
        pointerState.dragging = true;
        pointerState.startedOnPin = onPinOrLabel;
        pointerState.movedDist = 0;
        pointerState.lastX = e.clientX;
        pointerState.lastY = e.clientY;
        if (!onPinOrLabel) {
          captureStagePointer(e.pointerId);
          stageEl.classList.add('is-dragging');
        }
      } else if (keys.length === 2) {
        // Capture both fingers immediately for buttery 2-finger pinch zoom
        keys.forEach(function (pid) { captureStagePointer(Number(pid)); });
        var p1 = pointerState.activePointers[keys[0]];
        var p2 = pointerState.activePointers[keys[1]];
        pointerState.pinchDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        pointerState.pinchMidX = (p1.x + p2.x) / 2;
        pointerState.pinchMidY = (p1.y + p2.y) / 2;
        pointerState.movedDist = 999;
        state.interacting = true;
        suppressClickUntil = Date.now() + 300;
      }
    });

    stageEl.addEventListener('pointermove', function (e) {
      if (pointerState.activePointers[e.pointerId]) {
        pointerState.activePointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      }
      var keys = Object.keys(pointerState.activePointers);

      // Smooth simultaneous 2-finger pinch zoom + midpoint pan
      if (keys.length === 2) {
        var p1 = pointerState.activePointers[keys[0]];
        var p2 = pointerState.activePointers[keys[1]];
        var dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        var midX = (p1.x + p2.x) / 2;
        var midY = (p1.y + p2.y) / 2;

        if (pointerState.pinchDist > 4 && dist > 4) {
          state.interacting = true;
          state.tx += midX - pointerState.pinchMidX;
          state.ty += midY - pointerState.pinchMidY;
          zoomBy(dist / pointerState.pinchDist, midX, midY);
          scheduleRender();
        }
        pointerState.pinchDist = dist;
        pointerState.pinchMidX = midX;
        pointerState.pinchMidY = midY;
        pointerState.movedDist = 999;
        suppressClickUntil = Date.now() + 300;
        return;
      }

      // Single-finger / mouse drag pan
      if (pointerState.dragging && keys.length === 1) {
        var dx = e.clientX - pointerState.lastX;
        var dy = e.clientY - pointerState.lastY;
        pointerState.lastX = e.clientX;
        pointerState.lastY = e.clientY;
        pointerState.movedDist += Math.hypot(dx, dy);
        if (pointerState.movedDist > 4) {
          captureStagePointer(e.pointerId);
          stageEl.classList.add('is-dragging');
          state.interacting = true;
          state.tx += dx;
          state.ty += dy;
          clampPan();
          scheduleRender();
          suppressClickUntil = Date.now() + 260;
        }
        return;
      }

      // Desktop hover HUD (never runs during drag/pinch or touch)
      if (e.pointerType === 'mouse' && countryEntries.length && !state.interacting && e.target === canvas) {
        var xy = getStageCoords(e.clientX, e.clientY);
        var inv = invertScreenPoint(xy[0], xy[1]);
        var hovered = inv ? findCountryAtLonLat(inv.lon, inv.lat, inv.ux, inv.uy) : null;
        var nextId = hovered ? String(hovered.id || '').padStart(3, '0') : null;
        if (nextId !== state.hoveredCountryId) {
          state.hoveredCountryId = nextId;
          updateHoverHud(hovered);
          scheduleRender();
        }
      }
    });

    function endPointer(e) {
      var wasDragging = pointerState.dragging;
      var startedOnPin = pointerState.startedOnPin;
      var moved = pointerState.movedDist;
      delete pointerState.activePointers[e.pointerId];
      delete pointerState.capturedIds[e.pointerId];
      var remaining = Object.keys(pointerState.activePointers);

      if (remaining.length === 0) {
        pointerState.dragging = false;
        pointerState.startedOnPin = false;
        stageEl.classList.remove('is-dragging');
        if (moved >= 6) {
          suppressClickUntil = Date.now() + 260;
          scheduleSettledTileFetch();
        }
      } else if (remaining.length === 1) {
        var p = pointerState.activePointers[remaining[0]];
        pointerState.lastX = p.x;
        pointerState.lastY = p.y;
        pointerState.pinchDist = 0;
      }

      // Plain tap on empty map only dismisses an open pin popover (no map-click annotation)
      if (wasDragging && !startedOnPin && moved < 6 && remaining.length === 0 && state.selectedId) {
        closePopover();
      }
    }

    stageEl.addEventListener('pointerup', endPointer);
    stageEl.addEventListener('pointercancel', endPointer);
    stageEl.addEventListener('pointerleave', function () {
      if (state.hoveredCountryId !== null && !pointerState.dragging) {
        state.hoveredCountryId = null;
        updateHoverHud(null);
        scheduleRender();
      }
    });

    stageEl.addEventListener(
      'wheel',
      function (e) {
        if (e.target && e.target.closest && e.target.closest('.fp-popover')) return;
        e.preventDefault();
        cancelAnim();
        state.interacting = true;
        var factor = e.deltaY < 0 ? 1.24 : 1 / 1.24;
        zoomBy(factor, e.clientX, e.clientY);
        scheduleRender();
        scheduleSettledTileFetch();
      },
      { passive: false }
    );

    function updateHoverHud(feature) {
      if (!hudEl) return;
      if (!feature) {
        hudEl.classList.remove('is-visible');
        return;
      }
      var cid = String(feature.id || '').padStart(3, '0');
      var zhName = countryDisplayName(feature);
      var visited = visitedCountriesCache[cid];
      hudEl.textContent = visited
        ? zhName + ' · 已点亮 ' + visited.count + ' 处足迹'
        : zhName;
      hudEl.classList.add('is-visible');
    }

    // -----------------------------------------------------------------------
    // Sync List & Toolbar Controls
    // -----------------------------------------------------------------------
    function getActiveScopeLabel() {
      return (CONTINENT_PRESETS[state.regionKey] && CONTINENT_PRESETS[state.regionKey].label) || '全球';
    }

    function syncListOnly() {
      var matched = getListFootprints();
      var matchedIds = {};
      matched.forEach(function (fp) { matchedIds[String(fp.id)] = true; });

      listRows.forEach(function (row) {
        row.classList.toggle('is-hidden', !matchedIds[row.dataset.fpId]);
      });

      if (listScopeLabelEl) listScopeLabelEl.textContent = getActiveScopeLabel();
      if (listScopeResetBtn) listScopeResetBtn.hidden = state.regionKey === 'world';
      if (listCountEl) listCountEl.textContent = '共 ' + matched.length + ' 处';
      if (listEmptyEl) listEmptyEl.style.display = matched.length === 0 ? 'block' : 'none';
    }

    function syncListAndMap() {
      rebuildVisitedCaches();
      syncListOnly();
      if (state.selectedId) {
        var fp = fpById[String(state.selectedId)];
        if (fp && state.visitor && fp.visitor !== state.visitor) {
          closePopover();
        }
      }
      scheduleRender();
    }

    filterPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        filterPills.forEach(function (p) { p.classList.remove('is-active'); });
        pill.classList.add('is-active');
        state.visitor = pill.dataset.visitor || '';
        syncListAndMap();
      });
    });

    regionBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        closePopover();
        applyContinentPreset(btn.dataset.fpRegion, false);
      });
    });

    if (listScopeResetBtn) {
      listScopeResetBtn.addEventListener('click', function () {
        applyContinentPreset('world', false);
      });
    }

    if (labelsToggleBtn) {
      labelsToggleBtn.addEventListener('click', function () {
        state.showLabels = !state.showLabels;
        labelsToggleBtn.classList.toggle('is-active', state.showLabels);
        scheduleRender();
      });
    }

    if (zoomInBtn) {
      zoomInBtn.addEventListener('click', function () {
        cancelAnim();
        zoomBy(1.55);
        scheduleRender();
      });
    }

    if (zoomOutBtn) {
      zoomOutBtn.addEventListener('click', function () {
        cancelAnim();
        zoomBy(1 / 1.55);
        scheduleRender();
      });
    }

    if (zoomResetBtn) {
      zoomResetBtn.addEventListener('click', function () {
        applyContinentPreset('world', false);
      });
    }

    if (listSearchInput) {
      listSearchInput.addEventListener('input', function () {
        state.query = listSearchInput.value.trim().toLowerCase();
        syncListOnly();
      });
    }

    document.querySelectorAll('[data-fp-locate]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        var fp = fpById[el.dataset.fpLocate];
        if (!fp) return;
        stageEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        state.selectedId = fp.id;
        var targetZoom = fp.region === '加州' ? 14 : 9.5;
        flyToLonLat(fp.longitude, fp.latitude, targetZoom, function () {
          showPopover(fp);
        });
      });
    });

    document.querySelectorAll('[data-fp-expand-memories]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var row = btn.closest('[data-fp-row]');
        if (!row) return;
        var extra = row.querySelector('[data-fp-extra-memories]');
        if (!extra) return;
        extra.hidden = false;
        btn.hidden = true;
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.selectedId) {
        closePopover();
      }
    });

    new MutationObserver(function () { scheduleRender(); }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    var resizeTimer = null;
    function scheduleResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        resizeStage();
        scheduleRender();
      }, 60);
    }
    window.addEventListener('resize', scheduleResize);
    if (typeof window.ResizeObserver !== 'undefined') {
      new ResizeObserver(scheduleResize).observe(stageEl);
    }

    // -----------------------------------------------------------------------
    // Load Geometry, Pre-compile Path2D Caches, & Boot
    // -----------------------------------------------------------------------
    if (typeof window.d3 === 'undefined' || typeof window.topojson === 'undefined' || !unitMercator) {
      return;
    }

    resizeStage();

    Promise.all([
      fetch(atlasUrl).then(function (r) { return r.json(); }),
      fetch(usStatesUrl).then(function (r) { return r.json(); }).catch(function () { return null; }),
    ])
      .then(function (results) {
        var worldTopo = results[0];
        var usTopo = results[1];
        var unitPathGen = d3.geoPath(unitMercator);

        var worldFc = topojson.feature(worldTopo, worldTopo.objects.countries);
        countryEntries = [];
        (worldFc.features || []).forEach(function (feat) {
          var cid = String(feat.id || '').padStart(3, '0');
          if (cid === '010') return; // skip Antarctica
          var dStr = unitPathGen(feat);
          var b = unitPathGen.bounds(feat);
          countryEntries.push({
            id: cid,
            feature: feat,
            path: dStr ? new Path2D(dStr) : null,
            colorIdx: hashColorIndex(cid, PASTEL_LIGHT.length),
            minX: isFinite(b[0][0]) ? b[0][0] : -1e9,
            minY: isFinite(b[0][1]) ? b[0][1] : -1e9,
            maxX: isFinite(b[1][0]) ? b[1][0] : 1e9,
            maxY: isFinite(b[1][1]) ? b[1][1] : 1e9,
          });
        });

        usStateEntries = [];
        if (usTopo && usTopo.objects && usTopo.objects.states) {
          var statesFc = topojson.feature(usTopo, usTopo.objects.states);
          (statesFc.features || []).forEach(function (sf) {
            var sid = String(sf.id || '').padStart(2, '0');
            var sStr = unitPathGen(sf);
            var sb = unitPathGen.bounds(sf);
            usStateEntries.push({
              id: sid,
              feature: sf,
              path: sStr ? new Path2D(sStr) : null,
              minX: isFinite(sb[0][0]) ? sb[0][0] : -1e9,
              minY: isFinite(sb[0][1]) ? sb[0][1] : -1e9,
              maxX: isFinite(sb[1][0]) ? sb[1][0] : 1e9,
              maxY: isFinite(sb[1][1]) ? sb[1][1] : 1e9,
            });
          });
        }

        var gratStr = unitPathGen(d3.geoGraticule10());
        graticulePath = gratStr ? new Path2D(gratStr) : null;

        // Pre-project all footprints into unit Mercator space once
        footprints.forEach(function (fp) {
          var up = unitMercator([fp.longitude, fp.latitude]);
          if (up) {
            fp._ux = up[0];
            fp._uy = up[1];
          }
          var cid = resolveCountryIdFromName(fp.country);
          if (!cid) {
            var found = findCountryAtLonLat(fp.longitude, fp.latitude);
            if (found) cid = String(found.id || '').padStart(3, '0');
          }
          fp._countryId = cid;

          if (cid === '840' && usStateEntries.length) {
            var stFeat = findUsStateAtLonLat(fp.longitude, fp.latitude);
            if (stFeat) fp._usStateId = String(stFeat.id || '').padStart(2, '0');
          }
        });

        applyContinentPreset('world', true);
      })
      .catch(function (err) {
        if (hudEl) {
          hudEl.textContent = '地图数据加载失败，请刷新重试';
          hudEl.classList.add('is-visible');
        }
        console.error('Failed to load map geometry:', err);
      });
  });
})();
