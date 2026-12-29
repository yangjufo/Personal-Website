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

  // Inject subtle Back-to-Portfolio link + Demo badge once DOM is ready
  window.addEventListener("DOMContentLoaded", () => {
    const brandSlot = document.querySelector("header .flex.items-center.gap-2, header > div > div:first-child");
    if (brandSlot) {
      const back = document.createElement("a");
      back.href = "../../";
      back.textContent = "← 作品集";
      back.title = "返回作品集主页";
      back.className =
        "inline-flex items-center px-2 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-[#242830] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:opacity-85 transition mr-1";
      back.style.textDecoration = "none";
      brandSlot.prepend(back);

      const pill = document.createElement("span");
      pill.textContent = "LIVE DEMO · 虚构加州账本";
      pill.className =
        "hidden lg:inline-flex items-center ml-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EF5350]/10 text-[#EF5350] border border-[#EF5350]/25 whitespace-nowrap";
      brandSlot.append(pill);
    }

    // Add a Reset Demo Data action to settings menu if present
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
  });
})();
