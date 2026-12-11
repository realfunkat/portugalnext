"""Regenerate the static topic menus in the homepage and mastheads."""
from html import escape
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
SUBJECTS = [
    ('Where to live', '/where-to-live/', 'where-to-live'),
    ('Buying & owning a home', '/buying-your-home/', 'buying-and-owning'),
    ('Life in the Algarve', '/life-in-the-algarve/', 'life-in-the-algarve'),
    ('Moving to Portugal', '/planning-your-move/', 'moving-to-portugal'),
]
ADVISORY = [('Our services', '/our-services/'), ('For homeowners', '/for-homeowners/'),
            ('Team', '/team/'),
            ('Private enquiry', '/private-client-enquiry/#enquiry')]

def link(label, url, current):
    marker = ' aria-current="page"' if current == url.split('#')[0] else ''
    return f'<a href="{url}"{marker}>{escape(label)}</a>'

def subjects(surface, current):
    sections = []
    for label, url, slug in SUBJECTS:
        anchor = f' id="{slug}"' if surface == 'home' else ''
        active = ''
        if current == url:
            active = ' aria-current="page"'
        elif current.startswith(url) or (url == '/where-to-live/' and current.startswith(('/places/', '/monte-lemos-villas/'))):
            active = ' aria-current="location"'
        sections.append(f'<a class="subject subject-page" href="{url}"{anchor}{active}>{escape(label)}</a>')
    return '\n'.join(sections)

def fill(text, slot, content):
    start, end = f'<!-- {slot} -->', f'<!-- /{slot} -->'
    return re.sub(re.escape(start) + '.*?' + re.escape(end),
                  lambda _: start + '\n' + content + '\n' + end, text, flags=re.S)

def render():
    for path in ROOT.rglob('index.html'):
        source = path.read_text()
        current = '/' + path.relative_to(ROOT).as_posix().removesuffix('index.html')
        if '<!-- header topics -->' in source:
            advisory = ''.join(link(label, url, current) for label, url in ADVISORY)
            prompts = link('AI prompts', '/us/ai-prompts/', current)
            header = subjects('menu', current) + f'<div class="subject-advisory">{advisory}</div><div class="subject-tools">{prompts}</div>'
            result = fill(source, 'header topics', header)
            if current == '/':
                result = fill(result, 'home topics', subjects('home', current))
            if result != source:
                path.write_text(result)

if __name__ == '__main__':
    render()
