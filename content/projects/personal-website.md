---
title: Personal Website
title_zh: 个人主页与项目作品集
repo_name: Personal-Website
date: 2026-12-28
category: Web & Tools
category_zh: Web 与效率工具
language: Python
languages:
  Python: 45
  CSS: 30
  HTML: 18
  JavaScript: 7
tags:
  - Python
  - Jinja2
  - Markdown
  - GitHub Pages
pinned: true
position: 7
stars: 2
forks: 0
status: Live Demo
status_zh: 在线演示
image: /static/img/projects/personal-website.jpg
source: https://github.com/yangjufo/Personal-Website
demo: https://www.jianyang995.com/
excerpt: Markdown-powered personal portfolio built with a custom Python static site generator, obsidian floating cards, luminous timeline, and slide-over drawer.
excerpt_zh: 基于自研 Python 静态站点生成器与 Markdown 驱动的作品集，采用深空科技悬浮卡片、时间轴与玻璃态详情抽屉并自动部署至 GitHub Pages。
highlights:
  - Evolved from a full Django + PostgreSQL app into a zero-backend Python SSG
  - Dark-first obsidian titanium floating cards with 3D hover tilt, slide-over drawer, and project timeline
  - Bilingual UI toggle (EN/中文), dark/light theme switcher, and instant '/' quick search
---

## Overview

A lightweight, fast personal portfolio and engineering blog statically generated from Markdown and YAML files, deployed automatically to **GitHub Pages** via GitHub Actions.

Originally created in 2018 with Django, the site has since evolved into a zero-maintenance static architecture where every project and post lives cleanly in version-controlled Markdown files.

## Design & Architecture

- **Custom Python SSG (`build.py`)**: Parses Markdown with YAML frontmatter, computes language breakdowns and timeline milestones, renders Jinja2 templates, and outputs a self-contained `dist/` bundle.
- **GitHub-Inspired Information Hierarchy**: Left developer profile rail paired with pinned project cards, an interactive multi-year project timeline, and README-framed detail views.
- **Zero-Framework Frontend**: Hand-crafted Vanilla CSS design system with light/dark theme tokens, crisp typography, responsive layouts, EN/中文 UI switching, and an instant `/` quick-search command palette.
- **Automated Publishing**: Pushing to `master` triggers `.github/workflows/pages.yml` to build and publish directly to GitHub Pages.
