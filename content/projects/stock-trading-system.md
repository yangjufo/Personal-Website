---
title: Stock Trading System
title_zh: 股票交易撮合与展示系统
repo_name: Stock-Trading-System
date: 2018-10-18
category: Web & Tools
category_zh: Web 与效率工具
language: JavaScript
languages:
  JavaScript: 58.8
  CSS: 35.5
  HTML: 5.7
tags:
  - JavaScript
  - Node.js
  - Trading
  - Distributed Systems
pinned: false
position: 12
stars: 1
forks: 0
status: Open Source
status_zh: 开源项目
image: /static/img/projects/stock-trading-system.jpg
source: https://github.com/yangjufo/Stock-Trading-System
video: https://www.youtube.com/watch?v=RaDV6J1n9m8
excerpt: Core order-matching central processor and live web display center for a multi-component stock trading system built with Node.js.
excerpt_zh: 基于 Node.js 构建的股票交易系统核心撮合中心与前端展示模块，负责买卖指令校验、持仓余额核算、规则撮合与交易历史可视化。
highlights:
  - Central order processor handling buy/sell validation, balance checks, and rule-based execution
  - Real-time web display center rendering execution outcomes and instruction history
  - Multi-service distributed architecture with Node.js & EJS templates
---

## Overview

The **Central Processor** and **Display Center** subsystems of a modular stock trading platform built with **Node.js**.

Watch the [Frontend Video Demo on YouTube](https://www.youtube.com/watch?v=RaDV6J1n9m8).

## System Architecture

![Overall stock trading system architecture](https://raw.githubusercontent.com/yangjufo/Stock-Trading-System/master/readme/system_design.PNG)

## Core Responsibilities

### Central Processor

1. Receive and validate incoming buy, sell, and balance-check instructions from trading clients.
2. Verify stock positions and account cash balances prior to execution.
3. Match and settle instructions according to configured market matching rules.
4. Return real-time execution statuses and expose query interfaces for order history.

### Display Center

Visualizes live trade executions, order books, and historical client instructions through a responsive Node.js / EJS web interface.

![Component design diagram](https://raw.githubusercontent.com/yangjufo/Stock-Trading-System/master/readme/component_design.PNG)
