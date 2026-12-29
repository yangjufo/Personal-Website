# Personal-Website

A GitHub-inspired personal project portfolio and engineering blog statically generated from Markdown + YAML and automatically deployed to **GitHub Pages** via GitHub Actions.

## Highlights

- **Dark-First Obsidian Titanium Aesthetic**: Deep obsidian surfaces, frosted glass floating cards with 1px specular top rims, ice-cyan accents, and an optional Ice-Silver light mode toggle.
- **Zero-Clutter Project-First Homepage**: No personal bio block or multi-tab `Projects / Blog` pagination — all 9 projects open immediately in a 3×3 **Floating Cards** showcase with 3D mouse-tracking tilt and optical glass specular sheen.
- **Slide-Over Glass Detail Drawer + Shareable Pages**: Clicking any card or timeline node opens a frosted glass case-study drawer right on the homepage while keeping standalone `/projects/project/<slug>/` URLs for direct sharing.
- **Interactive Luminous Timeline (`2017–2026`)**: Toggle smoothly between `All`, `Cards`, and `Timeline` from the floating top glass dock, with live year scrubbing, category pills, search, and sorting.
- **Avatar-to-Profile (`/about/`), EN/中文 & `/` Search**: Click the circular avatar in the floating dock to visit the complete developer dossier & resume; press `/` anywhere for instant search.

## Editing Content

### Profile (`content/profile.yaml`)
Update your name, handle, status, bio (`bio` / `bio_zh`), location, social links, resume link, and focus areas directly in `content/profile.yaml`.

### Add a Project (`content/projects/*.md`)
Add a Markdown file under `content/projects/` (e.g. `content/projects/my-project.md`):

```markdown
---
title: My Project
title_zh: 我的项目
repo_name: My-Project
date: 2026-12-20
updated: 2026-12-28
category: Web & Tools
category_zh: Web 与效率工具
language: Python
languages:
  Python: 70
  JavaScript: 30
tags:
  - Python
  - GitHub Pages
pinned: true
position: 1
stars: 10
forks: 2
status: Live Demo
status_zh: 在线演示
source: https://github.com/yangjufo/my-project
demo: https://example.com
excerpt: Short summary shown on cards and timeline.
excerpt_zh: 展示在卡片与时间轴上的简短中文说明。
highlights:
  - Key architectural or product highlight
---

## Overview

Project details in **Markdown**.
```

### Add a Blog Post (`content/posts/*.md`)
Add a Markdown file under `content/posts/` (e.g. `content/posts/2026-12-20-my-post.md`):

```markdown
---
title: My Post Title
title_zh: 文章标题
date: 2026-12-20
category: Tech
category_zh: 技术
tags:
  - Python
  - Notes
excerpt: Optional short summary shown on the blog index.
excerpt_zh: 可选中文摘要。
---

Write your post content in **Markdown**.
```

Set `draft: true` in frontmatter to exclude a file from the published site.

## Local Preview

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python build.py
python -m http.server --directory dist 8000
```

Then open <http://localhost:8000/>.

## Deploying to GitHub Pages

1. Push to `master`.
2. In your GitHub repository go to **Settings -> Pages -> Build and deployment** and set **Source** to **GitHub Actions**.
3. *(Optional)* Bind your custom domain (`www.jianyang995.com`) under **Settings -> Pages -> Custom domain** and check **Enforce HTTPS**.
