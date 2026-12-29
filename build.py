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
PROFILE_FILE = CONTENT_DIR / "profile.yaml"
TEMPLATES_DIR = ROOT_DIR / "templates"
STATIC_DIR = ROOT_DIR / "static"
DIST_DIR = ROOT_DIR / "dist"

SITE_TITLE = "Jian Yang"
SITE_URL = os.environ.get("SITE_URL", "https://www.jianyang995.com").rstrip("/")
BASE_PATH = os.environ.get("SITE_BASE_PATH", "").rstrip("/")
if BASE_PATH and not BASE_PATH.startswith("/"):
    BASE_PATH = "/" + BASE_PATH

POSTS_PER_PAGE = 8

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

LANGUAGE_COLORS = {
    "Python": "#3572A5",
    "C++": "#f34b7d",
    "Java": "#b07219",
    "JavaScript": "#e6c322",
    "TypeScript": "#3178c6",
    "HTML": "#e34c26",
    "CSS": "#2f81f7",
    "Shell": "#3fb950",
    "Go": "#00ADD8",
    "Rust": "#dea584",
    "SQL": "#e38c00",
    "Kotlin": "#F18E33",
    "D3.js": "#f9a03c",
    "Markdown": "#0969da",
    "Other": "#656d76",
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
    value = re.sub(r"\bc\+\+", "cpp", value)
    value = value.replace("+", "-plus-")
    value = re.sub(r"[^\w\s-]", "", value)
    value = re.sub(r"[-\s]+", "-", value).strip("-")
    return value or "item"


def strip_html(raw_html: str) -> str:
    text = re.sub(r"<[^>]+>", " ", raw_html)
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def estimate_reading_time(plain_text: str) -> int:
    # Support both English words and CJK characters
    cjk_chars = len(re.findall(r"[\u4e00-\u9fff]", plain_text))
    non_cjk_words = len(re.findall(r"[A-Za-z0-9_]+", plain_text))
    minutes = math.ceil((non_cjk_words / 220.0) + (cjk_chars / 350.0))
    return max(1, minutes)


def parse_date(raw: Any, fallback_path: Path | None = None) -> dt.datetime:
    if isinstance(raw, dt.datetime):
        return raw.replace(tzinfo=None)
    if isinstance(raw, dt.date):
        return dt.datetime(raw.year, raw.month, raw.day)
    if isinstance(raw, str) and raw.strip():
        text = raw.strip()
        for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M", "%Y-%m-%d", "%Y-%m"):
            try:
                return dt.datetime.strptime(text, fmt)
            except ValueError:
                continue
        if re.fullmatch(r"\d{4}", text):
            return dt.datetime(int(text), 1, 1)
    if fallback_path is not None:
        match = re.match(r"^(\d{4})-(\d{2})-(\d{2})", fallback_path.stem)
        if match:
            return dt.datetime(int(match.group(1)), int(match.group(2)), int(match.group(3)))
        return dt.datetime.fromtimestamp(fallback_path.stat().st_mtime)
    return dt.datetime.now()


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
                "markdown.extensions.sane_lists",
                TocExtension(slugify=lambda value, sep: slugify(value)),
            ],
            extension_configs={
                "markdown.extensions.codehilite": {
                    "guess_lang": False,
                    "css_class": "codehilite",
                }
            },
        )
        body_html = md.convert(md_text)
        toc_html = md.toc if "<li>" in md.toc else ""
        return body_html, toc_html

    paragraphs = [
        f"<p>{html.escape(block.strip()).replace(chr(10), '<br>')}</p>"
        for block in re.split(r"\n\s*\n", md_text.strip())
        if block.strip()
    ]
    return "\n".join(paragraphs), ""


def load_profile() -> dict[str, Any]:
    default_profile: dict[str, Any] = {
        "name": SITE_TITLE,
        "handle": "yangjufo",
        "avatar": "/static/img/profile.jpg",
        "status": "Always on the way",
        "status_zh": "持续探索，步履不停",
        "role": "Software Engineer & Builder",
        "role_zh": "软件工程师 · 开发者",
        "bio": "Building user-centric software, databases, data visualizations, and developer tools.",
        "bio_zh": "专注于软件工程、数据库系统、数据可视化与实用工具开发。",
        "location": "Bay Area, USA",
        "location_zh": "美国 · 旧金山湾区",
        "website": SITE_URL,
        "website_label": "jianyang995.com",
        "email": "yangjufo@gmail.com",
        "github": "https://github.com/yangjufo",
        "linkedin": "https://www.linkedin.com/in/jianyang995/",
        "facebook": "https://www.facebook.com/yangjufo",
        "resume": "",
        "focus_areas": [],
        "interests": {"en": "", "zh": ""},
    }
    if PROFILE_FILE.exists():
        loaded = yaml.safe_load(PROFILE_FILE.read_text(encoding="utf-8")) or {}
        default_profile.update(loaded)
    default_profile["avatar_url"] = url_for(str(default_profile.get("avatar") or "/static/img/profile.jpg"))
    return default_profile


def normalize_languages(raw_languages: Any, primary_language: str) -> list[dict[str, Any]]:
    lang_items: list[tuple[str, float]] = []
    if isinstance(raw_languages, dict) and raw_languages:
        for name, val in raw_languages.items():
            try:
                num = float(val)
                if num > 0:
                    lang_items.append((str(name).strip(), num))
            except (TypeError, ValueError):
                continue
    elif isinstance(raw_languages, list) and raw_languages:
        for entry in raw_languages:
            if isinstance(entry, dict) and entry.get("name"):
                lang_items.append((str(entry["name"]).strip(), float(entry.get("percent", 1))))
            elif isinstance(entry, str) and entry.strip():
                lang_items.append((entry.strip(), 1.0))

    if not lang_items and primary_language:
        lang_items = [(primary_language, 100.0)]

    total = sum(v for _, v in lang_items) or 1.0
    result = []
    for name, val in sorted(lang_items, key=lambda x: x[1], reverse=True):
        pct = round((val / total) * 100, 1)
        result.append(
            {
                "name": name,
                "percent": pct,
                "color": LANGUAGE_COLORS.get(name, LANGUAGE_COLORS["Other"]),
            }
        )
    return result


def load_markdown_items(directory: Path, kind: str) -> list[dict[str, Any]]:
    if not directory.exists():
        return []

    items: list[dict[str, Any]] = []
    for path in sorted(directory.glob("*.md")):
        meta, body_md = split_frontmatter(path.read_text(encoding="utf-8"))
        if meta.get("draft", False):
            continue

        title = str(meta.get("title") or path.stem).strip()
        title_zh = str(meta.get("title_zh") or title).strip()
        created_time = parse_date(meta.get("date"), path)
        raw_slug = meta.get("slug") or re.sub(r"^\d{4}-\d{2}-\d{2}-", "", path.stem)
        slug = slugify(raw_slug)

        category_name = str(meta.get("category") or ("Notes" if kind == "post" else "Projects")).strip()
        category_zh = str(meta.get("category_zh") or category_name).strip()
        category_slug = slugify(category_name)

        raw_tags = meta.get("tags") or []
        if isinstance(raw_tags, str):
            raw_tags = [t.strip() for t in raw_tags.split(",") if t.strip()]
        tags = [{"name": str(t).strip(), "slug": slugify(str(t))} for t in raw_tags if str(t).strip()]

        body_html, toc_html = render_markdown(body_md)
        plain_text = strip_html(body_html)
        excerpt = str(meta.get("excerpt") or "").strip()
        if not excerpt:
            excerpt = plain_text[:155] + ("..." if len(plain_text) > 155 else "")
        excerpt_zh = str(meta.get("excerpt_zh") or excerpt).strip()

        item: dict[str, Any] = {
            "kind": kind,
            "title": title,
            "title_zh": title_zh,
            "slug": slug,
            "created_time": created_time,
            "year": created_time.year,
            "month": created_time.month,
            "date_iso": created_time.strftime("%Y-%m-%d"),
            "date_display": f"{SHORT_MONTH_NAMES[created_time.month]} {created_time.day}, {created_time.year}",
            "date_month_year": f"{SHORT_MONTH_NAMES[created_time.month]} {created_time.year}",
            "date_zh": f"{created_time.year}年{created_time.month}月",
            "month_name": MONTH_NAMES[created_time.month],
            "category": {"name": category_name, "name_zh": category_zh, "slug": category_slug},
            "tags": tags,
            "excerpt": excerpt,
            "excerpt_zh": excerpt_zh,
            "body": body_html,
            "plain_text": plain_text,
            "toc": toc_html,
            "reading_time": estimate_reading_time(plain_text),
            "url": url_for(f"/blog/post/{slug}/") if kind == "post" else url_for(f"/projects/project/{slug}/"),
        }

        if kind == "project":
            raw_image = str(meta.get("image") or "").strip()
            item["image"] = url_for(raw_image) if raw_image else ""
            item["position"] = int(meta.get("position", 99))
            item["pinned"] = bool(meta.get("pinned", False))
            item["source"] = str(meta.get("source") or "").strip()
            raw_demo = str(meta.get("demo") or "").strip()
            item["demo"] = url_for(raw_demo) if raw_demo else ""
            item["video"] = str(meta.get("video") or "").strip()
            item["stars"] = int(meta.get("stars", 0) or 0)
            item["forks"] = int(meta.get("forks", 0) or 0)
            item["status"] = str(meta.get("status") or ("Live" if item["demo"] else "Public")).strip()
            item["status_zh"] = str(meta.get("status_zh") or ("在线演示" if item["demo"] else "开源项目")).strip()

            primary_lang = str(meta.get("language") or (tags[0]["name"] if tags else "Other")).strip()
            item["language"] = primary_lang
            item["language_slug"] = slugify(primary_lang)
            item["language_color"] = LANGUAGE_COLORS.get(primary_lang, LANGUAGE_COLORS["Other"])
            item["languages"] = normalize_languages(meta.get("languages"), primary_lang)

            updated_raw = meta.get("updated")
            if updated_raw:
                updated_dt = parse_date(updated_raw)
                item["updated_time"] = updated_dt
                item["updated_iso"] = updated_dt.strftime("%Y-%m-%d")
                item["updated_display"] = f"{SHORT_MONTH_NAMES[updated_dt.month]} {updated_dt.year}"
                item["updated_zh"] = f"{updated_dt.year}年{updated_dt.month}月"
            else:
                item["updated_time"] = created_time
                item["updated_iso"] = item["date_iso"]
                item["updated_display"] = item["date_month_year"]
                item["updated_zh"] = item["date_zh"]

            item["period"] = str(meta.get("period") or item["date_month_year"]).strip()
            item["repo_name"] = str(meta.get("repo_name") or slug).strip()

            raw_highlights = meta.get("highlights") or []
            raw_highlights_zh = meta.get("highlights_zh") or []
            item["highlights"] = [str(h).strip() for h in raw_highlights if str(h).strip()]
            item["highlights_bilingual"] = [
                {
                    "en": h,
                    "zh": str(raw_highlights_zh[i]).strip() if i < len(raw_highlights_zh) and str(raw_highlights_zh[i]).strip() else h,
                }
                for i, h in enumerate(item["highlights"])
            ]

            raw_milestones = meta.get("milestones") or []
            milestones: list[dict[str, Any]] = []
            for ms in raw_milestones:
                if not isinstance(ms, dict) or not ms.get("date"):
                    continue
                ms_dt = parse_date(ms["date"])
                milestones.append(
                    {
                        "date": ms_dt,
                        "year": ms_dt.year,
                        "date_iso": ms_dt.strftime("%Y-%m-%d"),
                        "date_display": f"{SHORT_MONTH_NAMES[ms_dt.month]} {ms_dt.year}",
                        "date_zh": f"{ms_dt.year}年{ms_dt.month}月",
                        "kind": str(ms.get("kind") or "update").strip().lower(),
                        "badge": str(ms.get("badge") or "Update").strip(),
                        "badge_zh": str(ms.get("badge_zh") or "版本升级").strip(),
                        "summary": str(ms.get("summary") or "").strip(),
                        "summary_zh": str(ms.get("summary_zh") or ms.get("summary") or "").strip(),
                    }
                )
            item["milestones"] = milestones

        items.append(item)

    if kind == "post":
        items.sort(key=lambda x: x["created_time"], reverse=True)
    else:
        items.sort(key=lambda x: (0 if x["pinned"] else 1, x["position"], -x["created_time"].timestamp()))
    return items


def build_timeline(projects: list[dict[str, Any]]) -> dict[str, Any]:
    """Build chronological timeline with exactly one entry per project, grouped by year."""
    events: list[dict[str, Any]] = []

    for project in projects:
        events.append(
            {
                "event_type": "launch",
                "badge": project.get("status", "Project"),
                "badge_zh": project.get("status_zh", "项目发布"),
                "sort_time": project["created_time"],
                "year": project["created_time"].year,
                "date_iso": project["date_iso"],
                "date_display": project["date_month_year"],
                "date_zh": project["date_zh"],
                "project": project,
                "summary": project["excerpt"],
                "summary_zh": project["excerpt_zh"],
            }
        )

    events.sort(
        key=lambda e: (e["sort_time"].timestamp(), e["project"]["stars"]),
        reverse=True,
    )

    grouped: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for ev in events:
        grouped[ev["year"]].append(ev)

    years_sorted = sorted(grouped.keys(), reverse=True)
    year_groups = [
        {
            "year": y,
            "count": len(grouped[y]),
            "events": grouped[y],
        }
        for y in years_sorted
    ]

    # Activity cadence strip across all years from earliest to latest
    if years_sorted:
        min_year = min(years_sorted)
        max_year = max(years_sorted)
        cadence = []
        max_count = max(len(grouped[y]) for y in years_sorted) or 1
        for y in range(min_year, max_year + 1):
            cnt = len(grouped.get(y, []))
            level = 0
            if cnt > 0:
                ratio = cnt / max_count
                if ratio >= 0.75:
                    level = 4
                elif ratio >= 0.5:
                    level = 3
                elif ratio >= 0.25:
                    level = 2
                else:
                    level = 1
            cadence.append({"year": y, "count": cnt, "level": level})
    else:
        cadence = []

    return {
        "timeline_groups": year_groups,
        "timeline_years": years_sorted,
        "timeline_total": len(events),
        "timeline_cadence": cadence,
    }


def build_portfolio_stats(projects: list[dict[str, Any]], posts: list[dict[str, Any]]) -> dict[str, Any]:
    total_stars = sum(p["stars"] for p in projects)
    total_forks = sum(p["forks"] for p in projects)
    live_demos = sum(1 for p in projects if p["demo"])

    lang_counts = Counter(p["language"] for p in projects if p.get("language"))
    total_projects = len(projects) or 1
    top_languages = [
        {
            "name": lang,
            "count": count,
            "percent": round((count / total_projects) * 100, 1),
            "color": LANGUAGE_COLORS.get(lang, LANGUAGE_COLORS["Other"]),
            "slug": slugify(lang),
        }
        for lang, count in lang_counts.most_common()
    ]

    all_years = [p["year"] for p in projects]
    year_span = f"{min(all_years)}–{max(all_years)}" if all_years else str(dt.datetime.now().year)

    return {
        "project_count": len(projects),
        "post_count": len(posts),
        "total_stars": total_stars,
        "total_forks": total_forks,
        "live_demos": live_demos,
        "year_span": year_span,
        "top_languages": top_languages,
    }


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
        "prev_url": page_url(page_num - 1) if page_num > 1 else "",
        "next_url": page_url(page_num + 1) if page_num < total_pages else "",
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
    ET.SubElement(channel, "description").text = f"{SITE_TITLE} — Projects, Engineering Notes & Writing"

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
    cat_counts: dict[str, dict[str, Any]] = {}
    for p in posts:
        slug = p["category"]["slug"]
        if slug not in cat_counts:
            cat_counts[slug] = {
                "slug": slug,
                "name": p["category"]["name"],
                "name_zh": p["category"]["name_zh"],
                "count": 0,
                "url": url_for(f"/blog/category/{slug}/"),
            }
        cat_counts[slug]["count"] += 1
    categories = sorted(cat_counts.values(), key=lambda x: x["name"].lower())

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
            "label": f"{SHORT_MONTH_NAMES[m]} {y}",
            "label_zh": f"{y}年{m}月",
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


def build_projects_taxonomy(projects: list[dict[str, Any]]) -> dict[str, Any]:
    cat_counts: dict[str, dict[str, Any]] = {}
    for p in projects:
        slug = p["category"]["slug"]
        if slug not in cat_counts:
            cat_counts[slug] = {
                "slug": slug,
                "name": p["category"]["name"],
                "name_zh": p["category"]["name_zh"],
                "count": 0,
                "url": url_for(f"/projects/category/{slug}/"),
            }
        cat_counts[slug]["count"] += 1
    categories = sorted(cat_counts.values(), key=lambda x: (-x["count"], x["name"].lower()))

    tag_counts: Counter[tuple[str, str]] = Counter()
    for p in projects:
        for t in p["tags"]:
            tag_counts[(t["slug"], t["name"])] += 1
    tags = [
        {"slug": slug, "name": name, "count": count, "url": url_for(f"/projects/tag/{slug}/")}
        for (slug, name), count in sorted(tag_counts.items(), key=lambda x: (-x[1], x[0][1].lower()))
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

    profile = load_profile()
    posts = load_markdown_items(POSTS_DIR, kind="post")
    projects = load_markdown_items(PROJECTS_DIR, kind="project")

    pinned_projects = [p for p in projects if p["pinned"]][:6]
    if not pinned_projects:
        pinned_projects = projects[:6]

    timeline_data = build_timeline(projects)
    portfolio_stats = build_portfolio_stats(projects, posts)
    blog_sidebar = build_blog_sidebar(posts)
    projects_taxonomy = build_projects_taxonomy(projects)

    env = Environment(
        loader=FileSystemLoader(str(TEMPLATES_DIR)),
        autoescape=select_autoescape(["html", "xml"]),
    )
    env.globals["url"] = url_for
    env.globals["current_year"] = dt.datetime.now().year
    env.globals["site_title"] = SITE_TITLE
    env.globals["profile"] = profile
    env.globals["stats"] = portfolio_stats

    # Serialize full project details for the instant Floating Detail Drawer on Home
    drawer_payload = {
        p["slug"]: {
            "slug": p["slug"],
            "repo_name": p["repo_name"],
            "title": p["title"],
            "title_zh": p["title_zh"],
            "category": p["category"]["name"],
            "category_zh": p["category"]["name_zh"],
            "status": p["status"],
            "status_zh": p["status_zh"],
            "date_display": p["date_month_year"],
            "date_zh": p["date_zh"],
            "updated_display": p["updated_display"],
            "updated_zh": p["updated_zh"],
            "updated_diff": p["updated_iso"] != p["date_iso"],
            "language": p["language"],
            "language_color": p["language_color"],
            "languages": p["languages"],
            "stars": p["stars"],
            "forks": p["forks"],
            "tags": [t["name"] for t in p["tags"]],
            "excerpt": p["excerpt"],
            "excerpt_zh": p["excerpt_zh"],
            "highlights": p["highlights_bilingual"],
            "image": p["image"],
            "source": p["source"],
            "demo": p["demo"],
            "video": p["video"],
            "url": p["url"],
            "reading_time": p["reading_time"],
            "body": p["body"],
        }
        for p in projects
    }
    projects_drawer_json = json.dumps(drawer_payload, ensure_ascii=False).replace("</", "<\\/")

    # 1. Home (Single-page Floating Cards Showcase + Interactive Project Timeline + Slide-over Drawer)
    write_page(
        "index.html",
        env.get_template("basic/index.html").render(
            active_tab="showcase",
            pinned_projects=pinned_projects,
            all_projects=projects,
            projects_drawer_json=projects_drawer_json,
            recent_posts=posts[:3],
            **projects_taxonomy,
            **timeline_data,
        ),
    )

    # 2. About Page (Profile README + Focus + Timeline Highlights)
    write_page(
        "about/index.html",
        env.get_template("basic/about.html").render(
            active_tab="about",
            pinned_projects=pinned_projects[:4],
            **timeline_data,
        ),
    )

    # 3. Projects Explorer (All Projects: Filterable Cards + Timeline + Repo List)
    projects_index_tpl = env.get_template("myprojects/index.html")
    write_page(
        "projects/index.html",
        projects_index_tpl.render(
            active_tab="projects",
            title=f"Projects | {SITE_TITLE}",
            filter_label="",
            filter_label_zh="",
            active_category="",
            active_tag="",
            active_year="",
            project_list=projects,
            **projects_taxonomy,
            **timeline_data,
        ),
    )

    # Project detail pages (GitHub Repository README layout)
    project_detail_tpl = env.get_template("myprojects/detail.html")
    for idx, project in enumerate(projects):
        related = [p for p in projects if p["slug"] != project["slug"]]
        related.sort(
            key=lambda p: (
                1 if p["category"]["slug"] == project["category"]["slug"] else 0,
                1 if p["language"] == project["language"] else 0,
                p["stars"],
            ),
            reverse=True,
        )
        write_page(
            f"projects/project/{project['slug']}/index.html",
            project_detail_tpl.render(
                active_tab="projects",
                project=project,
                related_projects=related[:3],
                prev_project=projects[idx - 1] if idx > 0 else None,
                next_project=projects[idx + 1] if idx < len(projects) - 1 else None,
                **projects_taxonomy,
            ),
        )

    # Static category, tag, and year archive routes for projects (preserves backward-compatible URLs)
    projects_by_cat: dict[str, list[dict[str, Any]]] = defaultdict(list)
    projects_by_tag: dict[str, list[dict[str, Any]]] = defaultdict(list)
    projects_by_year: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for project in projects:
        projects_by_cat[project["category"]["slug"]].append(project)
        for tag in project["tags"]:
            projects_by_tag[tag["slug"]].append(project)
        projects_by_year[project["created_time"].year].append(project)

    for cat in projects_taxonomy["project_categories"]:
        cat_projects = projects_by_cat[cat["slug"]]
        write_page(
            f"projects/category/{cat['slug']}/index.html",
            projects_index_tpl.render(
                active_tab="projects",
                title=f"{cat['name']} Projects | {SITE_TITLE}",
                filter_label=f"Category: {cat['name']}",
                filter_label_zh=f"分类：{cat['name_zh']}",
                active_category=cat["slug"],
                active_tag="",
                active_year="",
                project_list=cat_projects,
                **projects_taxonomy,
                **build_timeline(cat_projects),
            ),
        )

    for tag in projects_taxonomy["project_tags"]:
        tag_projects = projects_by_tag[tag["slug"]]
        write_page(
            f"projects/tag/{tag['slug']}/index.html",
            projects_index_tpl.render(
                active_tab="projects",
                title=f"#{tag['name']} Projects | {SITE_TITLE}",
                filter_label=f"Topic: #{tag['name']}",
                filter_label_zh=f"标签：#{tag['name']}",
                active_category="",
                active_tag=tag["slug"],
                active_year="",
                project_list=tag_projects,
                **projects_taxonomy,
                **build_timeline(tag_projects),
            ),
        )

    for arch in projects_taxonomy["project_archives"]:
        y = arch["year"]
        year_projects = projects_by_year[y]
        write_page(
            f"projects/archives/{y}/index.html",
            projects_index_tpl.render(
                active_tab="projects",
                title=f"{y} Projects | {SITE_TITLE}",
                filter_label=f"Year: {y}",
                filter_label_zh=f"年份：{y}",
                active_category="",
                active_tag="",
                active_year=str(y),
                project_list=year_projects,
                **projects_taxonomy,
                **build_timeline(year_projects),
            ),
        )

    # 4. Blog index, details, categories, tags, archives
    render_paginated_list(
        env,
        "myblog/index.html",
        posts,
        POSTS_PER_PAGE,
        "/blog/",
        "post_list",
        {
            "active_tab": "blog",
            "title": f"Blog | {SITE_TITLE}",
            "filter_label": "",
            "filter_label_zh": "",
            **blog_sidebar,
        },
    )

    post_detail_tpl = env.get_template("myblog/detail.html")
    for idx, post in enumerate(posts):
        write_page(
            f"blog/post/{post['slug']}/index.html",
            post_detail_tpl.render(
                active_tab="blog",
                post=post,
                prev_post=posts[idx - 1] if idx > 0 else None,
                next_post=posts[idx + 1] if idx < len(posts) - 1 else None,
                **blog_sidebar,
            ),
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
            {
                "active_tab": "blog",
                "title": f"{cat['name']} | {SITE_TITLE}",
                "filter_label": f"Category: {cat['name']}",
                "filter_label_zh": f"分类：{cat['name_zh']}",
                **blog_sidebar,
            },
        )

    for tag in blog_sidebar["blog_tags"]:
        render_paginated_list(
            env,
            "myblog/index.html",
            posts_by_tag[tag["slug"]],
            POSTS_PER_PAGE,
            f"/blog/tag/{tag['slug']}/",
            "post_list",
            {
                "active_tab": "blog",
                "title": f"#{tag['name']} | {SITE_TITLE}",
                "filter_label": f"Tag: #{tag['name']}",
                "filter_label_zh": f"标签：#{tag['name']}",
                **blog_sidebar,
            },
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
            {
                "active_tab": "blog",
                "title": f"{SHORT_MONTH_NAMES[m]} {y} | {SITE_TITLE}",
                "filter_label": f"Archive: {arch['label']}",
                "filter_label_zh": f"归档：{arch['label_zh']}",
                **blog_sidebar,
            },
        )

    # 5. Unified Client-side Search (Projects + Blog) + JSON index
    search_index = []
    for p in projects:
        search_index.append(
            {
                "type": "project",
                "title": p["title"],
                "title_zh": p["title_zh"],
                "url": p["url"],
                "date": p["date_month_year"],
                "date_zh": p["date_zh"],
                "date_iso": p["date_iso"],
                "category": p["category"]["name"],
                "category_zh": p["category"]["name_zh"],
                "category_url": url_for(f"/projects/category/{p['category']['slug']}/"),
                "language": p["language"],
                "language_color": p["language_color"],
                "stars": p["stars"],
                "tags": [t["name"] for t in p["tags"]],
                "excerpt": p["excerpt"],
                "excerpt_zh": p["excerpt_zh"],
                "body": p["plain_text"],
            }
        )
    for post in posts:
        search_index.append(
            {
                "type": "post",
                "title": post["title"],
                "title_zh": post["title_zh"],
                "url": post["url"],
                "date": post["date_display"],
                "date_zh": post["date_zh"],
                "date_iso": post["date_iso"],
                "category": post["category"]["name"],
                "category_zh": post["category"]["name_zh"],
                "category_url": url_for(f"/blog/category/{post['category']['slug']}/"),
                "language": "",
                "language_color": "",
                "stars": 0,
                "tags": [t["name"] for t in post["tags"]],
                "excerpt": post["excerpt"],
                "excerpt_zh": post["excerpt_zh"],
                "body": post["plain_text"],
            }
        )

    write_page("search-index.json", json.dumps(search_index, ensure_ascii=False))
    write_page(
        "search/index.html",
        env.get_template("search/search.html").render(
            active_tab="search",
            title=f"Search | {SITE_TITLE}",
            **blog_sidebar,
            **projects_taxonomy,
        ),
    )

    # 6. Custom 404 Page for GitHub Pages
    write_page(
        "404.html",
        env.get_template("basic/404.html").render(active_tab=""),
    )

    # 7. RSS feeds
    rss_xml = build_rss(posts)
    write_page("all/rss/index.xml", rss_xml)
    write_page("rss.xml", rss_xml)

    # 8. Optional synced static demos (e.g. from the demos-dist branch in CI or local preview)
    demos_copied = 0
    demos_dir_env = os.environ.get("DEMOS_DIR", "").strip()
    if demos_dir_env:
        demos_src = Path(demos_dir_env)
        if demos_src.is_dir():
            demos_dst = DIST_DIR / "demos"
            demos_dst.mkdir(parents=True, exist_ok=True)
            for child in sorted(demos_src.iterdir()):
                if child.is_dir() and not child.name.startswith("."):
                    target = demos_dst / child.name
                    if target.exists():
                        shutil.rmtree(target)
                    shutil.copytree(child, target)
                    demos_copied += 1

    print(
        f"Built {len(projects)} project(s), {len(posts)} post(s), "
        f"{timeline_data['timeline_total']} timeline event(s), and {demos_copied} demo(s) into {DIST_DIR}"
    )


if __name__ == "__main__":
    build()
