---
title: Excel & CSV Processor
title_zh: CSV / Excel 可视化数据处理工具
repo_name: Excel-Processor
date: 2021-12-21
updated: 2023-01-16
category: Web & Tools
category_zh: Web 与效率工具
language: Python
languages:
  Python: 42
  JavaScript: 25
  HTML: 18
  CSS: 15
tags:
  - Python
  - CSV
  - Excel
  - Desktop UI
  - Data Tool
pinned: true
position: 10
stars: 2
forks: 0
status: Desktop UI
status_zh: 桌面工具
image: /static/img/projects/excel-processor.jpg
source: https://github.com/yangjufo/Excel-Processor
video: https://youtu.be/liUIVDElbII
excerpt: Local desktop-style CSV and Excel workflow utility with a Python backend and web UI for filtered column summation and cross-file row matching.
excerpt_zh: 基于 Python 与 Web 界面构建的本地 CSV / Excel 数据处理工具，支持条件筛选汇总与跨文件多模式数据匹配，免写公式即可批量处理表格。
highlights:
  - No-code local UI combining Python data processing with an HTML/CSS/JS frontend
  - Conditional column summation with flexible row filter rules
  - Configurable cross-file join/diff matching across CSV and Excel workbooks
---

## Overview

A practical local **CSV & Excel processing application** built with a Python computation backend and an intuitive browser-rendered desktop interface. Designed for non-technical users who frequently need to filter, aggregate, and reconcile multiple spreadsheets without writing fragile formulas or scripts.

Watch the [Excel Processing Demo on YouTube](https://youtu.be/liUIVDElbII).

## Core Workflows

### 1. Conditional Column Sum

Load one or more CSV/Excel datasets, configure column-level filter rules, and compute accurate aggregations on target numerical columns in seconds.

![Load files and configure sum tasks](https://raw.githubusercontent.com/yangjufo/Excel-Processor/main/testing/csv/screenshots/sum-results.png)

### 2. Cross-File Data Matching

Compare and join two spreadsheets on a shared key column with optional pre-filtering. Supports set-style output modes:

| Present in File 1 | Present in File 2 | Output Columns |
| --- | --- | --- |
| Yes | Yes | Merged columns from both files (Inner Match) |
| Yes | No | Rows unique to File 1 (Left Only) |
| No | Yes | Rows unique to File 2 (Right Only) |

![Data match results view](https://raw.githubusercontent.com/yangjufo/Excel-Processor/main/testing/csv/screenshots/data-match-results.png)
