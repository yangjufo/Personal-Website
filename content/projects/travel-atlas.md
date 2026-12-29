---
title: Travel Atlas
title_zh: 足迹 · 2D/3D 旅行地图与手账
repo_name: travel-atlas
date: 2026-12-27
category: Vibe Coding
category_zh: Vibe Coding
language: TypeScript
languages:
  TypeScript: 78.0
  HTML: 14.0
  CSS: 8.0
tags:
  - TypeScript
  - Canvas 3D
  - Vite
  - Tailwind CSS
pinned: true
position: 1
stars: 0
forks: 0
status: Interactive Demo
status_zh: 交互演示
image: /static/img/projects/travel-atlas.jpg
demo: /demos/travel-atlas/
excerpt: Minimalist 2D/3D interactive travel footprint globe and journal built with Vite, TypeScript, and HTML5 Canvas — featuring orthographic globe projection, flight arcs, and chronological playback.
excerpt_zh: 极简留白风格的 2D/3D 旅行足迹地图与游记手账，基于 Vite、TypeScript 与 HTML5 Canvas 自绘 3D 地球仪、大圆航线与时间轴回放。
highlights:
  - Custom HTML5 Canvas 3D Orthographic Globe & 2D Robinson/Mercator world projection with bundled vector boundaries
  - Great-circle flight arcs, transport filtering, chronological timeline playback, and multi-dimensional travel insights
  - Public Live Demo runs 100% client-side on synthetic global sample data with localStorage sandbox editing
highlights_zh:
  - 基于 HTML5 Canvas 自研 3D 正射地球仪与 2D 精细矢量底图无缝切换，无重型第三方地图引擎依赖
  - 支持大圆航线轨迹、多出行方式筛选、时间轴动画回放、多维统计洞察与长短游记阅读器
  - 公开 Live Demo 完全运行在浏览器本地，采用 100% 虚构环球示例数据并支持本地沙盒编辑与重置
---

## Overview

**Travel Atlas** is a minimalist, high-whitespace interactive travel map and journal engineered with **Vite**, **TypeScript**, **Tailwind CSS v4**, and a custom **HTML5 Canvas** rendering engine.

> **Privacy-First Live Sandbox**: The interactive Live Demo hosted on this site runs **100% client-side** on a completely synthetic global travel dataset stored locally in your browser (`localStorage`), with zero backend connections or personal data.

## Key Capabilities

1. **Dual 3D Globe & 2D World Atlas**: Smooth drag rotation, inertia, zoom, and fly-to camera animations across both an orthographic 3D globe and a high-resolution 2D vector world map.
2. **Great-Circle Flight Arcs & Playback**: Visualizes intercontinental flight legs alongside chronological timeline playback across visited cities, lived residences, and wishlist destinations.
3. **Travel Analytics & Journal Reader**: Interactive country/continent coverage statistics, airline & transport breakdowns, and a clean reader/editor supporting short diaries and long-form travel essays.
4. **Automated Sanitized Demo Pipeline**: Built directly from the primary UI codebase via a zero-auth `DEMO_MODE` compile target with an automated privacy audit gate.
