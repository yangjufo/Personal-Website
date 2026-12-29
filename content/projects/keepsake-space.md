---
title: Keepsake Space
title_zh: 拾光手记
repo_name: keepsake-space
date: 2026-12-28
category: Vibe Coding
category_zh: Vibe Coding
language: Python
languages:
  Python: 44.0
  JavaScript: 32.0
  CSS: 24.0
tags:
  - Django
  - Canvas Map
  - Markdown Editor
  - Web Audio
pinned: true
position: 4
stars: 0
forks: 0
status: Interactive Demo
status_zh: 交互演示
image: /static/img/projects/keepsake-space.jpg
demo: /demos/keepsake-space/
excerpt: A warm editorial journal & memory space built with Django 5.2 and vanilla JS — featuring a live companionship timeline, split-pane Markdown editor, 60fps Path2D world footprints map, SVG milestone curves, and a draggable ambient music-box player.
excerpt_zh: 基于 Django 5.2 与原生前端打造的私人拾光手记空间，集实时陪伴时间轴、分栏 Markdown 编辑器、60fps Canvas 足迹世界地图、SVG 成长刻度曲线与可拖动悬浮音乐盒于一体。
highlights:
  - Five unified spaces — Moments timeline, Markdown Journal with split-pane live preview & fireworks easter eggs, 60fps Path2D world Footprints map, SVG weight Milestones, and a dedicated Pet Corner
  - Zero external frontend framework: custom D3/TopoJSON WebMercator Canvas map with Esri high-zoom tiles, draggable floating player, and light/dark theme tokens
  - Public Live Demo is statically pre-rendered from 100% synthetic data at build time with a zero-copyright Web Audio synthesizer, full localStorage sandbox CRUD, and EN/中文 toggle
highlights_zh:
  - 集成拾光时间轴、支持实时分栏预览与纪念日烟花彩蛋的 Markdown 手记、60fps 彩色世界足迹地图、SVG 成长刻度看板及萌宠专栏五大模块
  - 零重型前端框架依赖：自研 D3/TopoJSON 高帧率 Canvas 地图与精细瓦片融合、可拖动悬浮播放器与明暗双主题体系
  - 公开 Live Demo 基于 100% 虚构数据在构建期静态预渲染，内置零版权风险的 Web Audio 合成氛围音乐盒、完整本地沙盒读写与中英双语切换
---

## Overview

**Keepsake Space (拾光手记)** is a private editorial memory space engineered with **Django 5.2 LTS**, **Neon PostgreSQL**, and lightweight zero-framework vanilla JavaScript, pairing calm Douban-inspired minimalism with interactive visual storytelling.

> **Privacy-First Live Sandbox**: The interactive Live Demo is pre-rendered from a **100% fictional dataset** (*Leo & Maya* + *Mochi the cat*) inside an ephemeral build database—with zero personal photos, zero real records, and a zero-copyright **Web Audio API** ambient music-box synthesizer powering the draggable floating player. All edits stay strictly inside your browser's `localStorage` and can be reset anytime.

## Key Capabilities

1. **Moments Timeline & Live Companionship Timer**: Collapsible year-grouped feed with an inline Weibo-style composer, multi-day date ranges, inline tag popovers, and a real-time ticking anniversary counter.
2. **Markdown Journal & Split-Pane Editor**: Full writing workspace with formatting toolbar, emoji picker, live side-by-side preview, local draft recovery, interactive tag manager, lightbox illustrations, and celebration Canvas fireworks on anniversary articles.
3. **60fps Canvas Path2D World Footprints Map**: Pre-projected 50m world + 10m US states vector map blending seamlessly into high-zoom topographic tiles, with member filters, continent quick-jump, and memory chips linking pins directly to articles and timeline moments.
4. **Milestones & Pet Corner**: Pure-SVG trend curves tracking weight goals alongside a unified pet column mixing micro-moments and long-form diaries, plus instant site-wide search and a draggable Web Audio ambient player.
