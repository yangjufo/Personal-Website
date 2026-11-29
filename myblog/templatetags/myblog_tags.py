import re

from django import template
from django.db.models.aggregates import Count
from django.utils.html import escape
from django.utils.safestring import mark_safe
from ..models import Post, Category, Tag

register = template.Library()


@register.filter
def highlight(text, query):
    escaped_text = escape(text or '')
    if not query:
        return mark_safe(escaped_text)
    pattern = re.compile(re.escape(escape(query)), re.IGNORECASE)
    highlighted = pattern.sub(
        lambda m: f'<span class="highlighted">{m.group(0)}</span>',
        escaped_text,
    )
    return mark_safe(highlighted)


@register.simple_tag
def get_recent_posts(num=5):
    return Post.objects.all().order_by('-created_time')[:num]


@register.simple_tag
def archives():
    return Post.objects.dates('created_time', 'month', order='DESC')


@register.simple_tag
def get_categories():
    return Category.objects.annotate(num_posts=Count('post')).filter(num_posts__gt=0)


@register.simple_tag
def get_tags():
    return Tag.objects.annotate(num_posts=Count('post')).filter(num_posts__gt=0)
