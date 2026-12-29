/* ==========================================================================
   Beancount CA Ledger — Zero-PII Static Demo Shim
   Intercepts /api/* requests and serves pre-computed synthetic Beancount
   analytics from ./demo-data.json plus localStorage sandbox transactions.
   Zero real accounts, zero Firebase auth, zero network calls to private APIs.
   ========================================================================== */
(function () {
  "use strict";

  const EXTRA_TX_KEY = "ledger_demo_extra_txns_v1";
  const DELETED_TX_KEY = "ledger_demo_deleted_txns_v1";
  const ALL_SCOPES = ["rsu", "real_estate", "retirement", "other"];

  let dataPromise = null;
  function loadDemoData() {
    if (!dataPromise) {
      dataPromise = fetch("./demo-data.json").then((res) => {
        if (!res.ok) throw new Error("Failed to load demo dataset");
        return res.json();
      });
    }
    return dataPromise;
  }

  function loadExtraTxns() {
    try {
      const parsed = JSON.parse(localStorage.getItem(EXTRA_TX_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveExtraTxns(list) {
    try {
      localStorage.setItem(EXTRA_TX_KEY, JSON.stringify(list));
    } catch {}
  }

  function loadDeletedKeys() {
    try {
      const parsed = JSON.parse(localStorage.getItem(DELETED_TX_KEY) || "[]");
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  function saveDeletedKeys(set) {
    try {
      localStorage.setItem(DELETED_TX_KEY, JSON.stringify(Array.from(set)));
    } catch {}
  }

  function jsonResp(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
      status,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  function normScopeKey(params) {
    const raw = params.get("include");
    if (!raw) return "all";
    const active = raw
      .split(",")
      .map((s) => s.trim())
      .filter((s) => ALL_SCOPES.includes(s));
    if (active.length === ALL_SCOPES.length) return "all";
    if (!active.includes("retirement") && active.includes("other")) return "no_ret";
    return "all";
  }

  function boolParam(params, key, def = false) {
    const v = params.get(key);
    if (v === null) return def;
    return v.toLowerCase() === "true" || v === "1";
  }

  function lookupWithFallback(dict, keys) {
    for (const k of keys) {
      if (dict && Object.prototype.hasOwnProperty.call(dict, k)) {
        return dict[k];
      }
    }
    if (dict) {
      const first = Object.keys(dict)[0];
      if (first !== undefined) return dict[first];
    }
    return {};
  }

  function parseYearParam(raw) {
    if (!raw || raw === "all" || raw === "0") return "all";
    return String(raw);
  }

  function filterTransactions(baseItems, params) {
    const deleted = loadDeletedKeys();
    const extras = loadExtraTxns();
    const merged = [...extras, ...baseItems].filter(
      (tx) => !deleted.has(`${tx.file}:${tx.lineno}`)
    );

    const q = (params.get("q") || "").trim().toLowerCase();
    const exactNote = (params.get("exact_note") || "").trim().toLowerCase();
    const account = (params.get("account") || "").trim();
    const yearRaw = params.get("year") || "";
    const year = yearRaw && yearRaw !== "all" && yearRaw !== "0" ? Number(yearRaw) : null;
    const quarter = params.get("quarter") ? Number(params.get("quarter")) : null;
    const month = params.get("month") ? Number(params.get("month")) : null;
    const excludeTaxes = boolParam(params, "exclude_taxes", false);
    const hideUnrealized = boolParam(params, "hide_unrealized", false);
    const limit = Math.max(1, Math.min(Number(params.get("limit") || 80) || 80, 300));
    const offset = Math.max(0, Number(params.get("offset") || 0) || 0);

    const filtered = merged.filter((tx) => {
      const dt = String(tx.date || "");
      const ty = Number(dt.slice(0, 4));
      const tm = Number(dt.slice(5, 7));
      if (year && ty !== year) return false;
      if (month && tm !== month) return false;
      if (quarter && Math.floor((tm - 1) / 3) + 1 !== quarter) return false;

      if (excludeTaxes) {
        const isTax = (tx.postings || []).some(
          (p) =>
            String(p.account || "").startsWith("Expenses:Taxes:") ||
            String(p.account || "").startsWith("Income:US:TaxRefund:")
        );
        if (isTax) return false;
      }

      if (hideUnrealized) {
        const isUnreal = (tx.postings || []).some(
          (p) => p.account === "Income:US:Investments:UnrealizedGains"
        );
        if (isUnreal) return false;
      }

      if (account) {
        const matchAcct = (tx.postings || []).some(
          (p) => p.account === account || String(p.account || "").startsWith(account + ":")
        );
        if (!matchAcct) return false;
      }

      if (exactNote) {
        const note = String(tx.display_note || tx.narration || "").trim().toLowerCase();
        if (note !== exactNote) return false;
      }

      if (q) {
        const hay = [
          tx.date,
          tx.payee,
          tx.raw_payee,
          tx.narration,
          tx.display_note,
          tx.category,
          tx.category_account,
          tx.account_label,
          ...(tx.tags || []),
          ...(tx.postings || []).map((p) => `${p.account} ${p.label}`),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    filtered.sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.lineno || 0) - (a.lineno || 0));

    let totalAmount = 0;
    for (const tx of filtered) {
      if (account) {
        for (const p of tx.postings || []) {
          if (p.account === account || String(p.account || "").startsWith(account + ":")) {
            totalAmount += Number(p.amount) || 0;
          }
        }
      } else {
        totalAmount += Number(tx.amount) || 0;
      }
    }

    return {
      total: filtered.length,
      total_amount: Math.round(totalAmount * 100) / 100,
      items: filtered.slice(offset, offset + limit),
    };
  }

  function buildCategoryHistoryFallback(items, account, kind, granularity) {
    const buckets = new Map();
    for (const tx of items) {
      for (const p of tx.postings || []) {
        if (p.account === account || String(p.account || "").startsWith(account + ":")) {
          const dt = String(tx.date || "");
          const ym = dt.slice(0, 7);
          const key =
            granularity === "year"
              ? dt.slice(0, 4)
              : granularity === "quarter"
                ? `${dt.slice(0, 4)}-Q${Math.floor((Number(dt.slice(5, 7)) - 1) / 3) + 1}`
                : ym;
          const raw = Number(p.amount) || 0;
          const val = kind === "income" ? -raw : raw;
          buckets.set(key, (buckets.get(key) || 0) + val);
        }
      }
    }
    const keys = Array.from(buckets.keys()).sort();
    const series = keys.map((k) => ({
      period: k,
      label: k,
      amount: Math.round((buckets.get(k) || 0) * 100) / 100,
    }));
    const total = series.reduce((s, r) => s + r.amount, 0);
    return {
      account,
      label: account.split(":").slice(-1)[0],
      kind,
      granularity,
      total: Math.round(total * 100) / 100,
      average: series.length ? Math.round((total / series.length) * 100) / 100 : 0,
      series,
    };
  }

  function buildDemoTxn(body, lineno) {
    const dt = String(body.date || new Date().toISOString().slice(0, 10));
    const payee = String(body.payee || "Demo Entry").trim();
    const narration = String(body.narration || "").trim();
    const rawPostings = Array.isArray(body.postings) ? body.postings : [];
    const postings = rawPostings.map((p) => ({
      account: String(p.account || "Expenses:Food:Dining"),
      label: String(p.account || "").split(":").slice(-1)[0] || "Account",
      amount: Math.round((Number(p.amount) || 0) * 100) / 100,
      currency: String(p.currency || "USD"),
    }));
    const exp = postings.find((p) => p.account.startsWith("Expenses:"));
    const inc = postings.find((p) => p.account.startsWith("Income:"));
    const kind = exp ? "expense" : inc ? "income" : "transfer";
    const primary = exp || inc || postings[0] || { account: "Expenses:Other", amount: 0 };
    const acctP = postings.find((p) => p.account.startsWith("Assets:") || p.account.startsWith("Liabilities:"));
    return {
      date: dt,
      payee,
      raw_payee: payee,
      narration,
      display_note: narration || payee,
      flag: "*",
      tags: ["demo"],
      file: "demo/sandbox.beancount",
      lineno,
      editable: true,
      amount: Math.abs(Number(primary.amount) || 0),
      kind,
      category: primary.label,
      category_account: primary.account,
      account_label: acctP ? acctP.label : primary.label,
      postings,
    };
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = async function demoFetch(input, opts = {}) {
    const rawUrl = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
    let urlObj;
    try {
      urlObj = new URL(rawUrl, window.location.origin);
    } catch {
      return origFetch(input, opts);
    }

    if (!urlObj.pathname.startsWith("/api/")) {
      return origFetch(input, opts);
    }

    const method = String(opts.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
    const path = urlObj.pathname;
    const params = urlObj.searchParams;

    if (path === "/api/auth/status") {
      return jsonResp({ auth_required: false, authenticated: true, email: "" });
    }
    if (path === "/api/logout" || path === "/api/login") {
      return jsonResp({ ok: true });
    }

    const data = await loadDemoData();

    if (path === "/api/accounts/list") {
      return jsonResp({ accounts: data.accounts_list || [] });
    }

    if (path === "/api/overview") {
      const y = parseYearParam(params.get("year"));
      const sc = normScopeKey(params);
      const hu = boolParam(params, "hide_unrealized", false) ? "1" : "0";
      return jsonResp(
        lookupWithFallback(data.overview, [
          `${y}|${sc}|${hu}`,
          `${y}|all|${hu}`,
          `${y}|all|0`,
          `2026|all|0`,
        ])
      );
    }

    if (path === "/api/accounts") {
      const sc = normScopeKey(params);
      const hu = boolParam(params, "hide_unrealized", false) ? "1" : "0";
      return jsonResp(
        lookupWithFallback(data.accounts, [`${sc}|${hu}`, `all|${hu}`, `all|0`])
      );
    }

    if (path === "/api/wealth") {
      const y = parseYearParam(params.get("year"));
      const q = params.get("quarter") || "";
      const m = params.get("month") || "";
      const sc = normScopeKey(params);
      const hu = boolParam(params, "hide_unrealized", false) ? "1" : "0";
      const it = boolParam(params, "include_taxes", false) ? "1" : "0";
      return jsonResp(
        lookupWithFallback(data.wealth, [
          `${y}|${q}|${m}|${sc}|${hu}|${it}`,
          `${y}|${q}|${m}|all|${hu}|${it}`,
          `${y}|${q}|${m}|all|0|${it}`,
          `${y}|${q}|${m}|all|0|1`,
          `${y}|||${sc}|${hu}|${it}`,
          `${y}|||all|0|1`,
          `2026|||all|0|1`,
        ])
      );
    }

    if (path === "/api/spending") {
      const y = parseYearParam(params.get("year"));
      const q = params.get("quarter") || "";
      const m = params.get("month") || "";
      const sc = normScopeKey(params);
      const it = boolParam(params, "include_taxes", false) ? "1" : "0";
      return jsonResp(
        lookupWithFallback(data.spending, [
          `${y}|${q}|${m}|${sc}|${it}`,
          `${y}|${q}|${m}|all|${it}`,
          `${y}|${q}|${m}|all|0`,
          `${y}|||all|${it}`,
          `${y}|||all|0`,
          `2026|||all|0`,
        ])
      );
    }

    if (path === "/api/income-statement") {
      const y = parseYearParam(params.get("year"));
      const q = params.get("quarter") || "";
      const m = params.get("month") || "";
      const sc = normScopeKey(params);
      const et = boolParam(params, "exclude_taxes", false) ? "1" : "0";
      return jsonResp(
        lookupWithFallback(data.income_statement, [
          `${y}|${q}|${m}|${sc}|${et}`,
          `${y}|${q}|${m}|all|${et}`,
          `${y}|${q}|${m}|all|0`,
          `${y}|||all|${et}`,
          `${y}|||all|0`,
          `2026|||all|0`,
        ])
      );
    }

    if (path === "/api/tax") {
      const y = parseYearParam(params.get("year"));
      return jsonResp(lookupWithFallback(data.tax, [y, "2026", "2025"]));
    }

    if (path === "/api/account-history") {
      const acct = params.get("account") || "";
      const hu = boolParam(params, "hide_unrealized", false) ? "1" : "0";
      return jsonResp(
        lookupWithFallback(data.account_history, [`${acct}|${hu}`, `${acct}|0`])
      );
    }

    if (path === "/api/category-history") {
      const acct = params.get("account") || "";
      const kind = (params.get("kind") || "expense").toLowerCase();
      const gran = (params.get("granularity") || "month").toLowerCase();
      const key = `${acct}|${kind}|${gran}`;
      if (data.category_history && data.category_history[key]) {
        return jsonResp(data.category_history[key]);
      }
      return jsonResp(buildCategoryHistoryFallback(data.transactions || [], acct, kind, gran));
    }

    if (path === "/api/transactions" && method === "GET") {
      return jsonResp(filterTransactions(data.transactions || [], params));
    }

    if (path === "/api/transactions" && method === "POST") {
      let body = {};
      try {
        body = JSON.parse(opts.body || "{}");
      } catch {}
      const extras = loadExtraTxns();
      const tx = buildDemoTxn(body, Date.now());
      extras.unshift(tx);
      saveExtraTxns(extras);
      return jsonResp({ ok: true, count: 1, demo: true }, 201);
    }

    if (path === "/api/transactions" && method === "PUT") {
      let body = {};
      try {
        body = JSON.parse(opts.body || "{}");
      } catch {}
      const extras = loadExtraTxns();
      const idx = extras.findIndex((t) => t.file === body.file && t.lineno === body.lineno);
      if (idx >= 0) {
        extras[idx] = buildDemoTxn(body, body.lineno);
        saveExtraTxns(extras);
      } else {
        const deleted = loadDeletedKeys();
        deleted.add(`${body.file}:${body.lineno}`);
        saveDeletedKeys(deleted);
        extras.unshift(buildDemoTxn(body, Date.now()));
        saveExtraTxns(extras);
      }
      return jsonResp({ ok: true, demo: true });
    }

    if (path === "/api/transactions" && method === "DELETE") {
      let body = {};
      try {
        body = JSON.parse(opts.body || "{}");
      } catch {}
      const extras = loadExtraTxns().filter(
        (t) => !(t.file === body.file && t.lineno === body.lineno)
      );
      saveExtraTxns(extras);
      const deleted = loadDeletedKeys();
      deleted.add(`${body.file}:${body.lineno}`);
      saveDeletedKeys(deleted);
      return jsonResp({ ok: true, demo: true });
    }

    if (path === "/api/import/preview" || path === "/api/import/commit") {
      return jsonResp(
        {
          error:
            "Public static Demo Mode uses synthetic pre-built Beancount data. Statement PDF/CSV parsing runs on the private Flask backend.",
        },
        400
      );
    }

    return jsonResp({ error: "Demo endpoint not available" }, 404);
  };

  // =========================================================================
  // Demo-Only Bilingual EN / 中文 Toggle (synced with Personal Website site-lang)
  // =========================================================================
  const LANG_KEY = "site-lang";
  function getDemoLang() {
    try {
      return localStorage.getItem(LANG_KEY) === "zh" ? "zh" : "en";
    } catch {
      return "en";
    }
  }

  const EXACT_EN_TO_ZH = {
    Ledger: "复式账本",
    "Personal Ledger": "个人账本",
    Portfolio: "作品集",
    "Back to Portfolio": "返回作品集",
    "← Portfolio": "← 作品集",
    "LIVE DEMO · Synthetic CA Ledger": "LIVE DEMO · 虚构加州账本",
    "Trans.": "明细",
    Stats: "统计",
    Accounts: "账户",
    Invest: "投资",
    Tax: "税务",
    Income: "收入",
    Expense: "支出",
    "Expense (+Tax)": "支出（含税）",
    Net: "净结余",
    "All Transactions →": "全部交易明细 →",
    "Load More": "加载更多",
    "Loading...": "加载中...",
    Assets: "总资产",
    Liabilities: "总负债",
    "Net Worth": "净资产",
    Debt: "负债率",
    "Zero / Closed": "显示零余额/已关户",
    "Asset Scope": "资产范围",
    Reset: "重置",
    "RSU Equity": "RSU 股票",
    "Employer RSU equity & taxes": "雇主 RSU 股权与税费",
    "Real Estate": "房产",
    "Property & mortgage": "不动产与房贷",
    Retirement: "退休账户",
    "401(k), Roth IRA, HSA/FSA": "401(k)、Roth IRA、HSA",
    Other: "其他账户",
    "Cash, brokerage, credit cards": "现金、券商、信用卡",
    Display: "显示设置",
    "Hide Unrealized Gains": "隐藏未实现收益",
    "Show cost basis only": "仅按投入成本显示",
    "Hide Taxes": "隐藏税费",
    "Exclude W-2 & tax entries": "排除 W-2 与税费记录",
    "↺ Reset Demo Sandbox": "↺ 重置示例沙盒",
    "Cash & Investments Portfolio (excl. Real Estate)": "现金与投资组合（不含房产）",
    "Unrealized Gain": "未实现收益",
    "YTD Gain": "年内收益",
    "All-Time Div/Int": "累计股息/利息",
    "Portfolio History": "组合历史曲线",
    "Portfolio History (Monthly)": "组合历史曲线（按月）",
    "Portfolio History (Quarterly)": "组合历史曲线（按季）",
    "Portfolio History (Yearly)": "组合历史曲线（按年）",
    "Portfolio Value": "组合市值",
    Investments: "投资资产",
    "Cash & Other": "现金与其他",
    "Cost basis": "成本基准",
    "Refresh Data": "刷新数据",
    "Toggle Privacy Blur": "隐私模糊开关",
    "Toggle Dark Mode": "切换深色模式",
    Settings: "设置",
    "Import Statement (PDF / CSV / XLSX)": "导入账单 (PDF / CSV / XLSX)",
    "Solid: value · Dashed: cost basis": "实线：市值 · 虚线：成本基准",
    "← Drag chart to view earlier history": "← 拖动图表查看更早历史",
    "Portfolio Allocation": "组合配置分布",
    "Tracked Accounts": "追踪账户明细",
    "Tap for P&L history": "点击查看盈亏曲线",
    "Tax Center": "税务中心",
    "Tax Planner": "税务规划器",
    "Single · CA": "单身 · 加州",
    Projection: "全年预测",
    YTD: "年初至今",
    "IRS Federal": "联邦税务 (IRS)",
    "CA FTB": "加州税务 (FTB)",
    Effective: "有效税率",
    Marginal: "边际税率",
    "Projected AGI": "预计调整后总收入 (AGI)",
    "Standard Deduction": "标准扣除额",
    "Projected Taxable": "预计应税收入",
    "YTD Withheld": "年内已预扣",
    "Projected Withheld": "预计全年预扣",
    "Projected Income Tax": "预计所得税",
    "Proj. Refund": "预计退税",
    "Proj. Tax Due": "预计补税",
    "FICA (SS + Medicare)": "FICA（社保 + 医保）",
    "Total Federal (incl. FICA)": "联邦总税负（含 FICA）",
    "CA SDI": "加州伤残险 (CA SDI)",
    "Total CA (incl. SDI)": "加州总税负（含 SDI）",
    "Incremental Tax Simulator (Single)": "增量收入税负模拟器（单身）",
    "Incremental Tax Simulator (2026 Single · CA)": "增量收入税负模拟器（2026 单身 · 加州）",
    "Live marginal estimate": "实时边际税率测算",
    "Extra Ordinary Income / Bonus / RSU / STCG ($)": "额外普通收入 / 奖金 / RSU / 短期资本利得 ($)",
    "Extra Long-Term Capital Gains LTCG ($)": "额外长期资本利得 LTCG ($)",
    "Extra Federal (+FICA)": "新增联邦税（含 FICA）",
    "Extra CA (+SDI)": "新增加州税（含 SDI）",
    "Est. Take-Home": "预计税后到手",
    "Annual Tax & Effective Rate": "年度税负与有效税率走势",
    "Tax Breakdown & Calculation": "税费拆解与计算明细",
    "Tap to expand": "点击展开",
    "Pre-Tax & Deductions": "税前抵扣与额度进度",
    "Reduces taxable income": "降低应税所得",
    "Net Worth History": "净资产走势",
    "Tap a point or drag to scroll": "点击数据点或横向拖动",
    "Asset Allocation": "资产配置结构",
    "Income & Expense Trend": "收支趋势对比",
    "With cumulative net savings": "含累计净储蓄曲线",
    "Cashflow Sankey": "现金流桑基图",
    "Income → Savings / Taxes / Living": "收入 → 储蓄 / 税费 / 生活支出",
    Back: "返回",
    "Cost Basis": "成本基准",
    "Total P&L": "累计盈亏",
    Return: "收益率",
    "Value vs Cost Basis": "市值 vs 成本",
    "Monthly balance": "月度余额",
    "Cumulative P&L": "累计盈亏",
    "Unrealized + Dividends": "未实现收益 + 股息",
    "Current Holdings": "当前持仓",
    "Tap holding to filter txns": "点击持仓筛选交易",
    Transactions: "交易记录",
    "Monthly Trend": "月度趋势",
    Subcategories: "二级分类",
    "Tap for trend & txns": "点击查看趋势与明细",
    "All Years": "全部年份",
    "All Months": "全部月份",
    Clear: "清除",
    "Edit Transaction": "编辑交易",
    "Add Transaction": "新增交易",
    Date: "日期",
    Payee: "商户 / 对象",
    "Note (Narration)": "备注说明",
    "Tags (comma-separated, optional)": "标签（逗号分隔，可选）",
    "Postings (must sum to 0)": "复式分录（借贷之和须为 0）",
    "+ Add Posting": "+ 添加分录行",
    "Auto-balance last": "自动配平末行",
    Delete: "删除",
    Save: "保存",
    Cancel: "取消",
    "Import Statement": "导入账单",
    Format: "格式",
    "Parse & Preview": "解析并预览",
    "Bank & Cash": "银行与现金",
    "Investments & Equity": "投资与股票",
    "Retirement & HSA": "退休与医保账户",
    "Credit Cards": "信用卡",
    "Brokerage Index Fund": "券商指数基金",
    "High-Yield Savings": "高息储蓄账户",
    Checking: "活期支票账户",
    Treasury: "国债投资",
    "Salary & Bonus": "薪资与奖金",
    "Dividends & Interest": "股息与利息",
    "Employer 401(k)/HSA Match": "雇主 401(k)/HSA 匹配",
    Housing: "住房",
    "Food & Dining": "餐饮食材",
    "Transport & Auto": "交通出行",
    Travel: "旅行差旅",
    Shopping: "购物消费",
    "Health & Fitness": "健康运动",
    Subscriptions: "订阅服务",
    Taxes: "税费",
    Rent: "房租",
    Groceries: "生鲜超市",
    "Dining Out": "外出就餐",
    "Coffee & Tea": "咖啡茶饮",
    "EV Charging": "新能源充电",
    "Auto Insurance": "车险",
    Flights: "机票",
    Hotels: "酒店",
    Monthly: "月",
    Quarterly: "季",
    Yearly: "年"
  };

  function translateEnToZh(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return raw;
    if (EXACT_EN_TO_ZH[trimmed]) {
      return raw.replace(trimmed, EXACT_EN_TO_ZH[trimmed]);
    }
    let s = raw;
    s = s.replace(/\bUnrealized\s+([+-]?\$[\d,.]+)/g, "未实现收益 $1");
    s = s.replace(/\bCost basis\s+(\$[\d,.]+)/gi, "成本基准 $1");
    s = s.replace(/\bCost\s+(\$[\d,.]+)/g, "成本 $1");
    s = s.replace(/\bBrokerage Index Fund\b/g, "券商指数基金");
    s = s.replace(/\bHigh-Yield Savings\b/g, "高息储蓄账户");
    s = s.replace(/\bChecking\b/g, "活期支票账户");
    s = s.replace(/\bTreasury\b/g, "国债投资");
    s = s.replace(/\bEffective\s+([\d.]+%)/g, "有效税率 $1");
    s = s.replace(/\bMarginal\s+([\d.]+%)/g, "边际税率 $1");
    s = s.replace(/\bTotal Extra\s*\(([^)]+)\)/g, "合计新增税负 ($1)");
    s = s.replace(/\b(\d+)\s+txns\b/g, "$1 笔交易");
    s = s.replace(/\bFull-Year Projection\b/g, "全年预测");
    s = s.replace(/\bYTD through\b/g, "截至");
    s = s.replace(/\bpaychecks\b/g, "期薪资");
    s = s.replace(/\best\.\s*remaining\b/g, "预计剩余");
    s = s.replace(/\bSavings Rate\b/g, "储蓄率");
    s = s.replace(/\bLiving Expenses\b/g, "生活支出");
    s = s.replace(/\bNet Savings\b/g, "净储蓄");
    return s;
  }

  const origTextMap = new WeakMap();
  const writtenTextMap = new WeakMap();
  const origAttrMap = new WeakMap();
  const ATTRS = ["placeholder", "title", "aria-label"];
  let isApplying = false;
  let rafScheduled = false;

  function processNode(root, lang) {
    if (root.nodeType === Node.TEXT_NODE) {
      const parent = root.parentElement;
      if (!parent || parent.tagName === "SCRIPT" || parent.tagName === "STYLE" || parent.id === "btn-demo-lang") {
        return;
      }
      const cur = root.nodeValue || "";
      if (!origTextMap.has(root)) {
        origTextMap.set(root, cur);
      } else if (writtenTextMap.has(root) && cur !== writtenTextMap.get(root)) {
        origTextMap.set(root, cur);
      }
      const base = origTextMap.get(root);
      const nextVal = lang === "zh" ? translateEnToZh(base) : base;
      writtenTextMap.set(root, nextVal);
      if (root.nodeValue !== nextVal) root.nodeValue = nextVal;
      return;
    }

    if (root.nodeType === Node.ELEMENT_NODE) {
      if (root.tagName === "SCRIPT" || root.tagName === "STYLE" || root.id === "btn-demo-lang") {
        return;
      }
      let saved = origAttrMap.get(root);
      for (const attr of ATTRS) {
        const val = root.getAttribute(attr);
        if (val === null) continue;
        if (!saved) {
          saved = {};
          origAttrMap.set(root, saved);
        }
        if (!(attr in saved)) saved[attr] = val;
        const nextVal = lang === "zh" ? translateEnToZh(saved[attr]) : saved[attr];
        if (val !== nextVal) root.setAttribute(attr, nextVal);
      }
    }

    const children = root.childNodes;
    for (let i = 0; i < children.length; i++) {
      processNode(children[i], lang);
    }
  }

  function updateLangUI(lang) {
    const btn = document.getElementById("btn-demo-lang");
    if (btn) {
      btn.textContent = lang === "en" ? "中文" : "EN";
      btn.title = lang === "en" ? "切换到中文" : "Switch to English";
      btn.setAttribute("aria-label", btn.title);
    }
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title =
      lang === "zh"
        ? "复式记账与税务分析看板 · 交互演示"
        : "Double-Entry Finance Ledger · Interactive Demo";
  }

  function applyLang(lang) {
    isApplying = true;
    try {
      if (document.body) processNode(document.body, lang);
      updateLangUI(lang);
    } finally {
      isApplying = false;
    }
  }

  function scheduleApply() {
    if (rafScheduled || isApplying) return;
    rafScheduled = true;
    requestAnimationFrame(() => {
      rafScheduled = false;
      applyLang(getDemoLang());
    });
  }

  // Inject compact Back link + DEMO badge into brand slot & declutter top-right actions
  window.addEventListener("DOMContentLoaded", () => {
    // Hide backend-only Import button and redundant Refresh button in static Demo Mode
    const importBtn = document.getElementById("btn-import");
    if (importBtn) importBtn.classList.add("hidden");
    const refreshBtn = document.getElementById("btn-refresh");
    if (refreshBtn) refreshBtn.classList.add("hidden");
    const privacyBtn = document.getElementById("btn-privacy");
    if (privacyBtn) {
      privacyBtn.classList.add("hidden", "sm:inline-flex");
    }

    const brandSlot = document.querySelector("header > div > div:first-child");
    if (brandSlot) {
      const back = document.createElement("a");
      back.href = "../../";
      back.title = "Back to Portfolio";
      back.setAttribute("aria-label", "Back to Portfolio");
      back.className =
        "inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 bg-slate-100 dark:bg-[#242830] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:opacity-85 transition";
      back.style.textDecoration = "none";
      back.innerHTML = '<span aria-hidden="true">←</span><span class="hidden sm:inline">Portfolio</span>';
      brandSlot.prepend(back);

      const pill = document.createElement("span");
      pill.textContent = "DEMO";
      pill.title = "LIVE DEMO · Synthetic CA Ledger";
      pill.className =
        "inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold tracking-wide bg-[#EF5350]/10 text-[#EF5350] border border-[#EF5350]/25 whitespace-nowrap shrink-0";
      brandSlot.append(pill);
    }

    const themeBtn = document.getElementById("btn-theme");
    if (themeBtn && themeBtn.parentElement && !document.getElementById("btn-demo-lang")) {
      const langBtn = document.createElement("button");
      langBtn.id = "btn-demo-lang";
      langBtn.type = "button";
      langBtn.className =
        "px-2 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-slate-100 dark:hover:bg-[#242830] transition text-slate-600 dark:text-slate-300";
      langBtn.addEventListener("click", () => {
        const next = getDemoLang() === "en" ? "zh" : "en";
        try {
          localStorage.setItem(LANG_KEY, next);
        } catch {}
        applyLang(next);
      });
      themeBtn.parentElement.insertBefore(langBtn, themeBtn);
    }

    const logoutWrap = document.getElementById("settings-logout-wrap");
    if (logoutWrap) {
      logoutWrap.classList.remove("hidden");
      logoutWrap.innerHTML =
        '<button type="button" id="btn-reset-demo-ledger" class="w-full text-left px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#242830] rounded-lg transition">↺ Reset Demo Sandbox</button>';
      const btn = document.getElementById("btn-reset-demo-ledger");
      if (btn) {
        btn.addEventListener("click", () => {
          localStorage.removeItem(EXTRA_TX_KEY);
          localStorage.removeItem(DELETED_TX_KEY);
          window.location.reload();
        });
      }
    }

    applyLang(getDemoLang());

    const observer = new MutationObserver(() => {
      if (isApplying) return;
      scheduleApply();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  });
})();
