---
title: Double-Entry Finance Ledger
title_zh: 复式记账与税务分析看板
repo_name: beancount-ledger
date: 2026-12-24
category: Vibe Coding
category_zh: Vibe Coding
language: Python
languages:
  Python: 56.0
  HTML: 38.0
  JavaScript: 6.0
tags:
  - Python
  - Beancount
  - Flask
  - Fintech Viz
pinned: true
position: 3
stars: 0
forks: 0
status: Interactive Demo
status_zh: 交互演示
image: /static/img/projects/beancount-ca-ledger.jpg
demo: /demos/beancount-ca-ledger/
excerpt: Plain-text double-entry accounting and US/California tax analytics web dashboard powered by Beancount v3 — tracking net worth, cash flow, investments, and tax brackets.
excerpt_zh: 基于 Beancount v3 纯文本复式记账引擎打造的个人财务与加州税务分析看板，涵盖净资产曲线、现金流、投资组合与联邦/州税估算。
highlights:
  - Full double-entry Beancount v3 analytics engine powering 5 views: Transactions, Cash Flow & Spending Stats, Accounts, Investments, and Tax Planner
  - Automated California W-2 tax summary tracking Federal/State brackets, Social Security wage cap, 401(k)/HSA contribution limits, and savings rate
  - Public Live Demo runs on a 3-year 100% synthetic Beancount ledger pre-computed at build time with live client-side search and sandbox entry creation
highlights_zh:
  - 基于 Beancount v3 引擎构建交易明细、收支现金流、账户资产、投资收益与税务规划五大交互视图
  - 内置美国联邦与加州 W-2 税务分析模型，实时追踪边际/有效税率、401(k) 与 HSA 年度额度进度及储蓄率
  - 公开 Live Demo 基于 3 年 100% 虚构账本在构建期生成静态快照，支持前端实时检索、筛选与本地沙盒记账
---

## Overview

**Double-Entry Finance Ledger** pairs **Beancount v3** plain-text double-entry accounting with a custom **Python / Flask** analytics engine and a responsive five-tab web dashboard tailored for multi-year wealth tracking and US/California tax modeling.

> **Privacy-First Live Sandbox**: The interactive Live Demo is built strictly from a **100% synthetic 3-year California software engineer ledger** (generic fictional accounts, payroll, investments, and daily expenses) with all analytics pre-computed into static JSON snapshots and audited automatically for zero personal data.

## Key Capabilities

1. **Net Worth & Multi-Scope Filtering**: Explore asset allocation, monthly net worth trajectories, and account histories with toggles for retirement accounts and unrealized market gains.
2. **Cash Flow & Category Drill-Down**: Compare income vs. living expenses and taxes across yearly, quarterly, and monthly windows with interactive category trend histories.
3. **US / California Tax Analytics & Planner**: Breaks down Federal Income, Social Security, Medicare, CA State Income, and CA SDI withholdings alongside 401(k)/HSA contribution caps.
4. **Instant Transaction Search & Sandbox Entry**: Search across 900+ synthetic double-entry postings by keyword, account, or period, and test adding or editing demo entries locally in `localStorage`.
