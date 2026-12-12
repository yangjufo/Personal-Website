# Personal-Website

A static personal website (blog & projects showcase) built from Markdown files and automatically deployed to **GitHub Pages** via GitHub Actions.

## Adding Content

### New Blog Post
Add a Markdown file under `content/posts/` (e.g. `content/posts/2026-12-20-my-post.md`):

```markdown
---
title: My Post Title
date: 2026-12-20
category: Tech
tags:
  - Python
  - Notes
excerpt: Optional short summary shown on the blog index.
---

Write your post content in **Markdown**.
```

### New Project
Add a Markdown file under `content/projects/` (e.g. `content/projects/my-project.md`):

```markdown
---
title: My Project
date: 2026-12-20
category: Web
tags:
  - Python
image: /static/img/profile.jpg
position: 1
source: https://github.com/yangjufo/my-project
demo: https://example.com
excerpt: Short one-line summary.
---

Project details in **Markdown**.
```

Set `draft: true` in frontmatter to exclude a file from the published site.

## Local Preview

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python build.py
python -m http.server --directory dist 8000
```

Then open <http://localhost:8000/>.

## Deploying to GitHub Pages

1. Push to `master`.
2. In your GitHub repository go to **Settings -> Pages -> Build and deployment** and set **Source** to **GitHub Actions**.
3. *(Optional)* To bind your custom domain (`www.jianyang995.com`), enter `www.jianyang995.com` under **Settings -> Pages -> Custom domain** and add a `CNAME` DNS record pointing `www` to `yangjufo.github.io` (plus `A` records for apex `jianyang995.com`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`), then check **Enforce HTTPS**.
