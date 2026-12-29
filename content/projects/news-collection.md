---
title: News Collection
title_zh: 多分类新闻聚合与订阅站点
repo_name: News-Collection
date: 2017-06-27
updated: 2026-11-29
category: Web & Tools
category_zh: Web 与效率工具
language: Python
languages:
  Python: 76.0
  CSS: 12.0
  HTML: 11.4
  Shell: 0.6
tags:
  - Python
  - Flask
  - Spider
  - GitHub Pages
pinned: false
position: 10
stars: 5
forks: 0
status: Live Demo
status_zh: 在线演示
image: /static/img/projects/news-collection.jpg
source: https://github.com/yangjufo/News-Collection
demo: https://news.jianyang995.com/
excerpt: Categorized news reader and crawler originally built with Flask & SQLAlchemy, modernized into a static GitHub Pages archive with client-side search and subscriptions.
excerpt_zh: 最初基于 Flask 与爬虫构建的多分类新闻聚合网站，支持频道订阅与全文检索，并于 2026 年迁移为免运维的 GitHub Pages 静态站点。
highlights:
  - Categorized news reader covering Hot, Money, Entertainment, Technology, and Sports
  - Keyword search, pagination, and custom column subscription ordering
  - Modernized into a static GitHub Pages archive live at news.jianyang995.com
---

## Overview

**News Collection** is a categorized news reader originally developed with **Python**, **Flask**, **Flask-SQLAlchemy**, and automated web spiders. In late 2026, it was refactored to also publish as a zero-maintenance static archive site on GitHub Pages.

Explore the live archive at [news.jianyang995.com](https://news.jianyang995.com/).

## Key Features

1. **Multi-Category News Channels**: Organized streams across `Hot`, `Money`, `Entertainment`, `Technology`, and `Sports` with localized thumbnails.
2. **Pagination & Instant Search**: Fast keyword search across all headlines or scoped to an individual news channel.
3. **Personalized Subscriptions**: Users can customize their top 3 favorite categories to reorder the primary navigation bar (backed by SQLAlchemy in the Flask edition and `localStorage` in the static edition).
4. **Refreshable Snapshot Pipeline**: Includes `scripts/fetch_news_snapshot.py` to pull fresh articles into `docs/data/articles.json` on demand.
