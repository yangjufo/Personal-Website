---
title: Health Sync Dashboard
title_zh: 健康与睡眠分析看板
repo_name: health-sync-dashboard
date: 2026-12-26
category: Vibe Coding
category_zh: Vibe Coding
language: JavaScript
languages:
  JavaScript: 62.0
  Kotlin: 24.0
  HTML: 11.0
  CSS: 3.0
tags:
  - JavaScript
  - Health Connect
  - Kotlin
  - Data Viz
pinned: true
position: 2
stars: 0
forks: 0
status: Interactive Demo
status_zh: 交互演示
image: /static/img/projects/health-sync-dashboard.jpg
demo: /demos/health-sync-dashboard/
excerpt: Minute-by-minute sleep hypnogram, workouts, steps, and vitals analytics dashboard paired with an Android Health Connect background sync companion.
excerpt_zh: 精确到分钟的睡眠分期切片（深睡/浅睡/REM/清醒）、运动、步数与体征分析看板，配套 Android Health Connect 后台自动同步架构。
highlights:
  - Minute-level sleep hypnogram visualization across Deep, Light, REM, Awake stages, plus nap detection and sleep efficiency scoring
  - Multi-tab telemetry covering Sleep, Workouts, Steps heatmaps, Vitals (HRV, Resting HR, SpO2, Body Composition), and Body Age insights
  - Public Live Demo generates 180 days of 100% synthetic deterministic biometric telemetry directly in the browser
highlights_zh:
  - 完整呈现分钟级睡眠阶段切片图（深睡 / 浅睡 / REM / 清醒）、午睡识别、睡眠效率与作息规律分析
  - 覆盖睡眠、运动负荷、步数热力图、心率 / HRV / 血氧体征与个性化健康建议引擎四大分析视图
  - 公开 Live Demo 采用纯前端确定性算法生成 180 天 100% 虚构健康样本，完全隔离真实数据与后端
---

## Overview

**Health Sync Dashboard** is a responsive sleep and biometric telemetry application combining a zero-framework **JavaScript + Tailwind CSS + SVG/Canvas** analytics dashboard with a native **Android Kotlin (Health Connect)** background export pipeline.

> **Privacy-First Live Sandbox**: The interactive Live Demo runs **100% client-side** on a deterministic 180-day synthetic dataset generated in the browser — zero real biometric records, zero cloud auth, and zero external sync endpoints.

## Key Capabilities

1. **Minute-by-Minute Sleep Hypnogram**: Inspect nightly Deep, Light, REM, and Awake stage slices, bedtime consistency, sleep debt, and 7-day moving averages.
2. **Workouts & Activity Heatmaps**: Filter across running, cycling, strength training, swimming, hiking, HIIT, and yoga with rolling calendar heatmaps and volume metrics.
3. **Vitals & Recovery Insights**: Tracks resting heart rate, HRV, SpO2, respiratory rate, body composition trends, and interactive body-age estimation (editable locally in `localStorage`).
4. **Local Client-Side Import Sandbox**: Supports browser-only parsing of standard JSON/XML/CSV health exports strictly in memory without uploading files to any server.
