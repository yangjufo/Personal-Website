---
title: Email Data Visualization
title_zh: 企业邮件数据可视化
repo_name: Email-Visualization
date: 2017-12-09
updated: 2026-11-29
category: Data Visualization
category_zh: 数据可视化
language: JavaScript
languages:
  HTML: 62.0
  JavaScript: 24.0
  Python: 13.0
  CSS: 1.0
tags:
  - D3.js
  - Data Visualization
  - Python
  - GitHub Pages
pinned: true
position: 2
stars: 13
forks: 5
status: Live Demo
status_zh: 在线演示
image: /static/img/projects/email-visualization.jpg
source: https://github.com/yangjufo/Email-Visualization
demo: https://emails.jianyang995.com/
excerpt: Interactive D3.js visual analytics suite for corporate email networks, employee behavior patterns, and communication anomalies from ChinaVis Challenge 2.
excerpt_zh: 基于 D3.js 构建的企业邮件交互式可视化分析平台（ChinaVis 挑战赛），从员工、邮件流向与业务三个维度揭示组织关系与行为规律。
highlights:
  - Built for ChinaVis 2016 Challenge 2 with offline Python (NLTK & pandas) preprocessing
  - Interactive D3.js force-directed relationship graphs, bullet charts, and time-frequency distributions
  - Live static web app hosted on GitHub Pages at emails.jianyang995.com
---

## Overview

A multi-view **Data Visualization** project created for the [ChinaVis 2016 Challenge 2](http://chinavis.org/2016/challenge.html). It analyzes internal and external corporate email datasets across three analytical lenses: **Employee**, **Email**, and **Business**.

Try the interactive visualization live at [emails.jianyang995.com](https://emails.jianyang995.com/).

## Data Pipeline & Tech Stack

- **Offline Preprocessing (`Python`)**: Cleaned raw email logs and extracted communication metadata using `pandas` and `nltk` (`address_data.py`).
- **Interactive Views (`D3.js`)**: Custom SVG visualizations with linked filtering, dynamic sorting, and hover/click drill-down interactions.
- **Static Deployment (`GitHub Pages`)**: Packaged as pure static HTML/JS/CSS + CSV/JSON datasets for instant loading and zero server overhead.

## Visual Analytics Highlights

### 1. Employee Volume & Time Frequency

Compares received (`in`) and sent (`out`) email volume per employee using proportionally scaled circles with dynamic category sorting. Clicking an employee reveals their hourly email sending cadence to identify working habits and leadership roles.

![Employee email count and sending frequency](https://raw.githubusercontent.com/yangjufo/Email-Visualization/master/readme/employee_1.png)

### 2. Communication Network & External Ratio

A force-directed relationship graph highlights communication density among key employees. Selecting any node dynamically updates a companion **bullet chart** comparing that employee's external-email ratio against the company baseline to distinguish internal coordinators from external-facing roles.

![Employee relationship graph and bullet chart](https://raw.githubusercontent.com/yangjufo/Email-Visualization/master/readme/employee_2.png)
