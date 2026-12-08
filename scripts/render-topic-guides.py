"""Render the Algarve life and moving guides from their existing topic articles."""
from html import escape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
GROUPS = ('life-in-the-algarve', 'planning-your-move')
START, END = '<!-- guide chapters -->', '<!-- /guide chapters -->'


def add_styles(source, filenames):
    for filename in filenames:
        tag = f'<link rel="stylesheet" href="/assets/{filename}">'
        if tag not in source:
            source = source.replace('</head>', tag + '</head>')
    return source


def sidebar(topics, group, current=None):
    links = []
    for slug, label, _ in topics:
        target = f'#{slug}' if current is None else f'/{group}/#{slug}'
        active = ''
        if current == slug:
            target = '#fact-title'
            active = ' aria-current="page"'
        links.append(f'<a href="{escape(target)}"{active}>{escape(label)}</a>')
    return '<nav class="area-contents" aria-label="In this guide"><div class="area-section-links">' + ''.join(links) + '</div></nav>'


def chapter(article, slug, cover_src):
    body = re.search(r'<article\b[^>]*>(.*?)</article>', article, re.S)[1]
    body = re.sub(r'<nav class="guide-crumb".*?</nav>|<aside class="reading-invitation".*?</aside>|<a class="fact-next"[^>]*>.*?</a>', '', body, flags=re.S)
    # Each source article has its own anchor namespace, including its US notes.
    body = re.sub(r'(\bid="|\bhref="#)([^"]+)', lambda m: m[1] + slug + '--' + m[2], body)
    body = re.sub(r'(<\/?h)([1-5])\b', lambda m: m[1] + str(int(m[2]) + 1), body)
    body = re.sub(r'<figure\b[^>]*>.*?</figure>', lambda m: '' if f'src="{cover_src}"' in m[0] else m[0], body, flags=re.S)
    body = re.sub(r'<img\b[^>]*>', lambda m: re.sub(r' (?:loading|fetchpriority)="[^"]*"', '', m[0]).replace('<img', '<img loading="lazy"', 1), body)
    return f'<section class="area-section topic-chapter" id="{slug}" aria-labelledby="{slug}--fact-title">{body}</section>'


def render(group):
    hub = ROOT / group / 'index.html'
    source = hub.read_text()
    schema = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', source, re.S)[1])
    topics = []
    for item in schema['mainEntity']['itemListElement']:
        slug = item['url'].rstrip('/').rsplit('/', 1)[1]
        topics.append((slug, item['name'], f'/{group}/{slug}/'))
    cover_src = re.search(r'<main\b.*?<img\b[^>]*?src="([^"]+)"', source, re.S)[1]
    chapters = []
    for slug, _, url in topics:
        path = ROOT / url.strip('/') / 'index.html'
        detail = path.read_text()
        chapters.append(chapter(detail, slug, cover_src))
        # Keep bookmarked and indexed individual articles navigable as well.
        if '<!-- article topic links -->' not in detail:
            detail = re.sub(r'(<main\b[^>]*>)', r'\1<div class="area-columns"><!-- article topic links --><!-- /article topic links --><div class="area-reading">', detail, count=1)
            detail = detail.replace('</main>', '</div></div></main>', 1)
        detail = re.sub(r'<!-- article topic links -->.*?<!-- /article topic links -->', lambda _: '<!-- article topic links -->' + sidebar(topics, group, slug) + '<!-- /article topic links -->', detail, flags=re.S)
        path.write_text(add_styles(detail, ['places-map.css?v=4']))
    source = source.replace('topic-overviews.css?v=1', 'topic-overviews.css?v=2')
    source = add_styles(source, ['facts.css?v=2', 'places-map.css?v=4'])
    source = source.replace('<link rel="stylesheet" href="/assets/topic-overviews.css?v=2">', '')
    source = add_styles(source, ['topic-overviews.css?v=2'])
    for script in ['guide-location.js?v=4', 'home-guide.js?v=1']:
        if f'/assets/{script}' not in source:
            source = source.replace('</head>', f'<script defer src="/assets/{script}"></script></head>')
    content = START + '<div class="shell home-guide-body area-columns">' + sidebar(topics, group) + '<div class="area-reading">' + '\n'.join(chapters) + '</div></div>' + END
    first, rest = source.split(START, 1)
    hub.write_text(first + content + rest.split(END, 1)[1])


if __name__ == '__main__':
    for group in GROUPS:
        render(group)
