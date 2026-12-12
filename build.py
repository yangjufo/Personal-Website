#!/usr/bin/env python3
"""Static site generator for Personal-Website (Markdown -> GitHub Pages)."""

from __future__ import annotations

import datetime as dt
import html
import json
import math
import os
import re
import shutil
import unicodedata
from collections import Counter, defaultdict
from email.utils import format_datetime
from pathlib import Path
from typing import Any
from xml.etree import ElementTree as ET

import yaml
from jinja2 import Environment, FileSystemLoader, select_autoescape

try:
    import markdown as md_lib
    from markdown.extensions.toc import TocExtension
except ImportError:  # Fallback only when running without pip packages installed
    md_lib = None
    TocExtension = None


ROOT_DIR = Path(__file__).resolve().parent
CONTENT_DIR = ROOT_DIR / "content"
POSTS_DIR = CONTENT_DIR / "posts"
PROJECTS_DIR = CONTENT_DIR / "projects"
TEMPLATES_DIR = ROOT_DIR / "templates"
STATIC_DIR = ROOT_DIR / "static"
DIST_DIR = ROOT_DIR / "dist"

SITE_TITLE = "Jian Yang"
SITE_URL = os.environ.get("SITE_URL", "https://www.jianyang995.com").rstrip("/")
BASE_PATH = os.environ.get("SITE_BASE_PATH", "").rstrip("/")
if BASE_PATH and not BASE_PATH.startswith("/"):
    BASE_PATH = "/" + BASE_PATH

POSTS_PER_PAGE = 5
PROJECTS_PER_PAGE = 4

MONTH_NAMES = {
    1: "January",
    2: "February",
    3: "March",
    4: "April",
    5: "May",
    6: "June",
    7: "July",
    8: "August",
    9: "September",
    10: "October",
    11: "November",
    12: "December",
}

SHORT_MONTH_NAMES = {
    1: "Jan",
    2: "Feb",
    3: "Mar",
    4: "Apr",
    5: "May",
    6: "June",
    7: "July",
    8: "Aug",
    9: "Sep",
    10: "Oct",
    11: "Nov",
    12: "Dec",
}


def url_for(path: str) -> str:
    if not path:
        return BASE_PATH + "/"
    if path.startswith(("http://", "https://", "mailto:", "#")):
        return path
    if not path.startswith("/"):
        path = "/" + path
    return f"{BASE_PATH}{path}"


def slugify(value: str) -> str:
    value = unicodedata.normalize("NFKC", str(value)).strip().lower()
    value = re.sub(r"[^\w\s-]", "", value)
    value = re.sub(r"[-\s]+", "-", value).strip("-")
    return value or "item"


def strip_html(raw_html: str) -> str:
    text = re.sub(r"<[^>]+>", " ", raw_html)
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def parse_date(raw: Any, fallback_path: Path) -> dt.datetime:
    if isinstance(raw, dt.datetime):
        return raw.replace(tzinfo=None)
    if isinstance(raw, dt.date):
        return dt.datetime(raw.year, raw.month, raw.day)
    if isinstance(raw, str) and raw.strip():
        text = raw.strip()
        for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M", "%Y-%m-%d"):
            try:
                return dt.datetime.strptime(text, fmt)
            except ValueError:
                continue
    match = re.match(r"^(\d{4})-(\d{2})-(\d{2})", fallback_path.stem)
    if match:
        return dt.datetime(int(match.group(1)), int(match.group(2)), int(match.group(3)))
    return dt.datetime.fromtimestamp(fallback_path.stat().st_mtime)


def split_frontmatter(raw_text: str) -> tuple[dict[str, Any], str]:
    text = raw_text.lstrip("\ufeff")
    if text.startswith("---"):
        parts = re.split(r"^---\s*$", text, maxsplit=2, flags=re.MULTILINE)
        if len(parts) == 3:
            meta = yaml.safe_load(parts[1]) or {}
            return meta, parts[2].lstrip("\r\n")
    return {}, text


def render_markdown(md_text: str) -> tuple[str, str]:
    if md_lib is not None:
        md = md_lib.Markdown(
            extensions=[
                "markdown.extensions.extra",
                "markdown.extensions.codehilite",
                TocExtension(slugify=lambda value, sep: slugify(value)),
            ]
        )
        body_html = md.convert(md_text)
        toc_html = md.toc
        return body_html, toc_html

    # Minimal fallback when markdown package is not installed locally
    paragraphs = [
        f"<p>{html.escape(block.strip()).replace(chr(10), '<br>')}</p>"
        for block in re.split(r"\n\s*\n", md_text.strip())
        if block.strip()
    ]
    return "\n".join(paragraphs), ""


def load_markdown_items(directory: Path, kind: str) -> list[dict[str, Any]]:
    if not directory.exists():
        return []

    items: list[dict[str, Any]] = []
    for path in sorted(directory.glob("*.md")):
        meta, body_md = split_frontmatter(path.read_text(encoding="utf-8"))
        if meta.get("draft", False):
            continue

        title = str(meta.get("title") or path.stem).strip()
        created_time = parse_date(meta.get("date"), path)
        raw_slug = meta.get("slug") or re.sub(r"^\d{4}-\d{2}-\d{2}-", "", path.stem)
        slug = slugify(raw_slug)

        category_name = str(meta.get("category") or ("General" if kind == "post" else "Projects")).strip()
        category_slug = slugify(category_name)

        raw_tags = meta.get("tags") or []
        if isinstance(raw_tags, str):
            raw_tags = [t.strip() for t in raw_tags.split(",") if t.strip()]
        tags = [{"name": str(t).strip(), "slug": slugify(str(t))} for t in raw_tags if str(t).strip()]

        body_html, toc_html = render_markdown(body_md)
        plain_text = strip_html(body_html)
        excerpt = str(meta.get("excerpt") or "").strip()
        if not excerpt:
            excerpt = plain_text[:140] + ("..." if len(plain_text) > 140 else "")

        item: dict[str, Any] = {
            "title": title,
            "slug": slug,
            "created_time": created_time,
            "date_iso": created_time.strftime("%Y-%m-%d"),
            "date_display": f"{MONTH_NAMES[created_time.month]} {created_time.day}, {created_time.year}",
            "month_name": MONTH_NAMES[created_time.month],
            "category": {"name": category_name, "slug": category_slug},
            "tags": tags,
            "excerpt": excerpt,
            "body": body_html,
            "plain_text": plain_text,
            "toc": toc_html,
            "url": url_for(f"/blog/post/{slug}/") if kind == "post" else url_for(f"/projects/project/{slug}/"),
        }

        if kind == "project":
            raw_image = str(meta.get("image") or "/static/img/profile.jpg").strip()
            item["image"] = url_for(raw_image)
            item["position"] = int(meta.get("position", 0))
            item["source"] = str(meta.get("source") or "").strip()
            item["demo"] = str(meta.get("demo") or "").strip()

        items.append(item)

    if kind == "post":
        items.sort(key=lambda x: x["created_time"], reverse=True)
    else:
        items.sort(key=lambda x: (x["position"], -x["created_time"].timestamp()))
    return items


def build_pagination(page_num: int, total_pages: int, base_url: str) -> dict[str, Any]:
    if total_pages <= 1:
        return {"is_paginated": False}

    def page_url(n: int) -> str:
        return url_for(base_url) if n == 1 else url_for(f"{base_url.rstrip('/')}/page/{n}/")

    left = list(range(max(1, page_num - 2), page_num))
    right = list(range(page_num + 1, min(total_pages, page_num + 2) + 1))

    return {
        "is_paginated": True,
        "current_page": page_num,
        "total_pages": total_pages,
        "first": bool(left and left[0] > 1),
        "left_has_more": bool(left and left[0] > 2),
        "left": [{"num": n, "url": page_url(n)} for n in left],
        "current_url": page_url(page_num),
        "right": [{"num": n, "url": page_url(n)} for n in right],
        "right_has_more": bool(right and right[-1] < total_pages - 1),
        "last": bool(right and right[-1] < total_pages),
        "first_url": page_url(1),
        "last_url": page_url(total_pages),
    }


def write_page(rel_path: str, content: str) -> None:
    target = DIST_DIR / rel_path.lstrip("/")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content, encoding="utf-8")


def render_paginated_list(
    env: Environment,
    template_name: str,
    items: list[dict[str, Any]],
    per_page: int,
    base_url: str,
    list_key: str,
    extra_context: dict[str, Any],
) -> None:
    total_pages = max(1, math.ceil(len(items) / per_page))
    template = env.get_template(template_name)

    for page_num in range(1, total_pages + 1):
        start = (page_num - 1) * per_page
        page_items = items[start : start + per_page]
        context = {
            **extra_context,
            list_key: page_items,
            "pagination": build_pagination(page_num, total_pages, base_url),
        }
        out_path = (
            f"{base_url.strip('/')}/index.html"
            if page_num == 1
            else f"{base_url.strip('/')}/page/{page_num}/index.html"
        )
        write_page(out_path, template.render(**context))


def build_rss(posts: list[dict[str, Any]]) -> str:
    rss = ET.Element("rss", version="2.0")
    channel = ET.SubElement(rss, "channel")
    ET.SubElement(channel, "title").text = f"{SITE_TITLE}'s Blog"
    ET.SubElement(channel, "link").text = f"{SITE_URL}{BASE_PATH}/"
    ET.SubElement(channel, "description").text = f"{SITE_TITLE}'s Blog"

    for post in posts[:20]:
        item = ET.SubElement(channel, "item")
        ET.SubElement(item, "title").text = f"[{post['category']['name']}] {post['title']}"
        link = f"{SITE_URL}{post['url']}"
        ET.SubElement(item, "link").text = link
        ET.SubElement(item, "guid").text = link
        ET.SubElement(item, "description").text = post["body"]
        pub_dt = post["created_time"].replace(tzinfo=dt.timezone.utc)
        ET.SubElement(item, "pubDate").text = format_datetime(pub_dt)

    return '<?xml version="1.0" encoding="utf-8"?>\n' + ET.tostring(rss, encoding="unicode")


def build_blog_sidebar(posts: list[dict[str, Any]]) -> dict[str, Any]:
    cat_counts = Counter((p["category"]["slug"], p["category"]["name"]) for p in posts)
    categories = [
        {"slug": slug, "name": name, "count": count, "url": url_for(f"/blog/category/{slug}/")}
        for (slug, name), count in sorted(cat_counts.items(), key=lambda x: x[0][1].lower())
    ]

    tag_map: dict[str, str] = {}
    for p in posts:
        for t in p["tags"]:
            tag_map[t["slug"]] = t["name"]
    tags = [
        {"slug": slug, "name": name, "url": url_for(f"/blog/tag/{slug}/")}
        for slug, name in sorted(tag_map.items(), key=lambda x: x[1].lower())
    ]

    archive_keys = sorted({(p["created_time"].year, p["created_time"].month) for p in posts}, reverse=True)
    archives = [
        {
            "year": y,
            "month": m,
            "label": f"{MONTH_NAMES[m]}, {y}",
            "url": url_for(f"/blog/archives/{y}/{m}/"),
        }
        for y, m in archive_keys
    ]

    return {
        "recent_posts": posts[:5],
        "blog_categories": categories,
        "blog_tags": tags,
        "blog_archives": archives,
    }


def build_projects_sidebar(projects: list[dict[str, Any]]) -> dict[str, Any]:
    cat_counts = Counter((p["category"]["slug"], p["category"]["name"]) for p in projects)
    categories = [
        {"slug": slug, "name": name, "count": count, "url": url_for(f"/projects/category/{slug}/")}
        for (slug, name), count in sorted(cat_counts.items(), key=lambda x: x[0][1].lower())
    ]

    tag_map: dict[str, str] = {}
    for p in projects:
        for t in p["tags"]:
            tag_map[t["slug"]] = t["name"]
    tags = [
        {"slug": slug, "name": name, "url": url_for(f"/projects/tag/{slug}/")}
        for slug, name in sorted(tag_map.items(), key=lambda x: x[1].lower())
    ]

    years = sorted({p["created_time"].year for p in projects}, reverse=True)
    archives = [
        {"year": y, "label": str(y), "url": url_for(f"/projects/archives/{y}/")}
        for y in years
    ]

    return {
        "recent_projects": projects[:5],
        "project_categories": categories,
        "project_tags": tags,
        "project_archives": archives,
    }


def build() -> None:
    if DIST_DIR.exists():
        shutil.rmtree(DIST_DIR)
    DIST_DIR.mkdir(parents=True, exist_ok=True)

    # Copy static files
    if STATIC_DIR.exists():
        shutil.copytree(STATIC_DIR, DIST_DIR / "static")

    # GitHub Pages markers
    write_page(".nojekyll", "")
    cname_file = ROOT_DIR / "CNAME"
    if cname_file.exists():
        shutil.copy2(cname_file, DIST_DIR / "CNAME")

    posts = load_markdown_items(POSTS_DIR, kind="post")
    projects = load_markdown_items(PROJECTS_DIR, kind="project")

    blog_sidebar = build_blog_sidebar(posts)
    projects_sidebar = build_projects_sidebar(projects)

    env = Environment(
        loader=FileSystemLoader(str(TEMPLATES_DIR)),
        autoescape=select_autoescape(["html", "xml"]),
    )
    env.globals["url"] = url_for
    env.globals["current_year"] = dt.datetime.now().year

    # 1. Home & About
    write_page(
        "index.html",
        env.get_template("basic/index.html").render(
            recent_posts=posts[:2],
            recent_projects=projects[:2],
        ),
    )
    write_page("about/index.html", env.get_template("basic/about.html").render())

    # 2. Blog index, details, categories, tags, archives
    render_paginated_list(
        env,
        "myblog/index.html",
        posts,
        POSTS_PER_PAGE,
        "/blog/",
        "post_list",
        {"title": f"Blog | {SITE_TITLE}", **blog_sidebar},
    )

    post_detail_tpl = env.get_template("myblog/detail.html")
    for post in posts:
        write_page(
            f"blog/post/{post['slug']}/index.html",
            post_detail_tpl.render(post=post, **blog_sidebar),
        )

    posts_by_cat: dict[str, list[dict[str, Any]]] = defaultdict(list)
    posts_by_tag: dict[str, list[dict[str, Any]]] = defaultdict(list)
    posts_by_archive: dict[tuple[int, int], list[dict[str, Any]]] = defaultdict(list)
    for post in posts:
        posts_by_cat[post["category"]["slug"]].append(post)
        for tag in post["tags"]:
            posts_by_tag[tag["slug"]].append(post)
        posts_by_archive[(post["created_time"].year, post["created_time"].month)].append(post)

    for cat in blog_sidebar["blog_categories"]:
        render_paginated_list(
            env,
            "myblog/index.html",
            posts_by_cat[cat["slug"]],
            POSTS_PER_PAGE,
            f"/blog/category/{cat['slug']}/",
            "post_list",
            {"title": f"{cat['name']} | {SITE_TITLE}", **blog_sidebar},
        )

    for tag in blog_sidebar["blog_tags"]:
        render_paginated_list(
            env,
            "myblog/index.html",
            posts_by_tag[tag["slug"]],
            POSTS_PER_PAGE,
            f"/blog/tag/{tag['slug']}/",
            "post_list",
            {"title": f"{tag['name']} | {SITE_TITLE}", **blog_sidebar},
        )

    for arch in blog_sidebar["blog_archives"]:
        y, m = arch["year"], arch["month"]
        render_paginated_list(
            env,
            "myblog/index.html",
            posts_by_archive[(y, m)],
            POSTS_PER_PAGE,
            f"/blog/archives/{y}/{m}/",
            "post_list",
            {"title": f"{SHORT_MONTH_NAMES[m]} {y} | {SITE_TITLE}", **blog_sidebar},
        )

    # 3. Projects index, details, categories, tags, archives
    render_paginated_list(
        env,
        "myprojects/index.html",
        projects,
        PROJECTS_PER_PAGE,
        "/projects/",
        "project_list",
        {"title": f"Projects | {SITE_TITLE}", **projects_sidebar},
    )

    project_detail_tpl = env.get_template("myprojects/detail.html")
    for project in projects:
        write_page(
            f"projects/project/{project['slug']}/index.html",
            project_detail_tpl.render(project=project, **projects_sidebar),
        )

    projects_by_cat: dict[str, list[dict[str, Any]]] = defaultdict(list)
    projects_by_tag: dict[str, list[dict[str, Any]]] = defaultdict(list)
    projects_by_year: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for project in projects:
        projects_by_cat[project["category"]["slug"]].append(project)
        for tag in project["tags"]:
            projects_by_tag[tag["slug"]].append(project)
        projects_by_year[project["created_time"].year].append(project)

    for cat in projects_sidebar["project_categories"]:
        render_paginated_list(
            env,
            "myprojects/index.html",
            projects_by_cat[cat["slug"]],
            PROJECTS_PER_PAGE,
            f"/projects/category/{cat['slug']}/",
            "project_list",
            {"title": f"{cat['name']} | {SITE_TITLE}", **projects_sidebar},
        )

    for tag in projects_sidebar["project_tags"]:
        render_paginated_list(
            env,
            "myprojects/index.html",
            projects_by_tag[tag["slug"]],
            PROJECTS_PER_PAGE,
            f"/projects/tag/{tag['slug']}/",
            "project_list",
            {"title": f"{tag['name']} | {SITE_TITLE}", **projects_sidebar},
        )

    for arch in projects_sidebar["project_archives"]:
        y = arch["year"]
        render_paginated_list(
            env,
            "myprojects/index.html",
            projects_by_year[y],
            PROJECTS_PER_PAGE,
            f"/projects/archives/{y}/",
            "project_list",
            {"title": f"{y} | {SITE_TITLE}", **projects_sidebar},
        )

    # 4. Client-side search page + JSON index
    search_index = [
        {
            "title": p["title"],
            "url": p["url"],
            "date": p["date_display"],
            "date_iso": p["date_iso"],
            "category": p["category"]["name"],
            "category_url": url_for(f"/blog/category/{p['category']['slug']}/"),
            "excerpt": p["excerpt"],
            "body": p["plain_text"],
        }
        for p in posts
    ]
    write_page("search-index.json", json.dumps(search_index, ensure_ascii=False))
    write_page(
        "search/index.html",
        env.get_template("search/search.html").render(
            title=f"Search | {SITE_TITLE}",
            **blog_sidebar,
        ),
    )

    # 5. RSS feeds
    rss_xml = build_rss(posts)
    write_page("all/rss/index.xml", rss_xml)
    write_page("rss.xml", rss_xml)

    print(f"Built {len(posts)} post(s) and {len(projects)} project(s) into {DIST_DIR}")


if __name__ == "__main__":
    build()
