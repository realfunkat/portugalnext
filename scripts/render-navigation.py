"""Regenerate the static topic menus in the homepage and mastheads."""
from html import escape
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
SUBJECTS = [
    ('where-to-live', 'Where to live', [
        ('Western Algarve', [
            ('Burgau & Salema', '/places/burgau-and-salema/'),
            ('Praia da Luz', '/places/praia-da-luz/'),
            ('Lagos', '/places/lagos/'),
            ('Palmares', '/places/palmares/')]),
        ('Central Algarve', [
            ('Carvoeiro', '/places/carvoeiro/'),
            ('Vilamoura', '/places/vilamoura/'),
            ('Vale do Lobo', '/places/vale-do-lobo/'),
            ('Quinta do Lago', '/places/quinta-do-lago/')]),
        ('Hills & eastern Algarve', [
            ('Ombria', '/places/ombria/'),
            ('Tavira', '/places/tavira/'),
            ('Monte Rei', '/places/monte-rei/')]),
        ('', [('Comparing neighbourhoods', '/places/comparing-neighbourhoods/')])]),
    ('buying-and-owning', 'Buying & owning a home', [('', [
        ('Choosing a property', '/buying-your-home/choosing-a-property/'),
        ('The buying process', '/buying-your-home/buying-process/'),
        ('Property taxes & running costs', '/buying-your-home/costs-and-taxes/'),
        ('Banking & transfers', '/buying-your-home/banking/'),
        ('Handover & home care', '/buying-your-home/home-care/')])]),
    ('life-in-the-algarve', 'Life in the Algarve', [('', [
        ('Healthcare', '/life-in-the-algarve/healthcare/'),
        ('Cost of living', '/life-in-the-algarve/cost-of-living/'),
        ('Life through the seasons', '/life-in-the-algarve/through-the-seasons/'),
        ('Community & safety', '/life-in-the-algarve/community-and-safety/'),
        ('Travel & driving', '/life-in-the-algarve/travel/'),
        ('Golf & clubs', '/life-in-the-algarve/golf-and-clubs/'),
        ('Yachting & marinas', '/life-in-the-algarve/yachting-and-marinas/'),
        ('Dining', '/life-in-the-algarve/dining/'),
        ('Shopping & design', '/life-in-the-algarve/shopping-and-design/'),
        ('Spas & wellness', '/life-in-the-algarve/spas-and-wellness/'),
        ('Lisbon weekends', '/life-in-the-algarve/lisbon-weekends/')])]),
    ('moving-to-portugal', 'Moving to Portugal', [('', [
        ('Residence & visas', '/planning-your-move/residence-and-visas/'),
        ('Personal tax residency', '/planning-your-move/personal-tax-residency/'),
        ('Work & business', '/planning-your-move/work-and-business/'),
        ('Schools & family', '/planning-your-move/schools-and-family/'),
        ('Bringing pets', '/planning-your-move/pets/'),
        ('Moving checklist', '/planning-your-move/moving-checklist/')])]),
]
ADVISORY = [('Our services', '/our-services/'), ('Team', '/team/'),
            ('Private enquiry', '/private-client-enquiry/#enquiry')]

def link(label, url, current):
    marker = ' aria-current="page"' if current == url.split('#')[0] else ''
    return f'<a href="{url}"{marker}>{escape(label)}</a>'

def subjects(surface, current):
    sections = []
    for slug, title, groups in SUBJECTS:
        blocks = []
        for region, topics in groups:
            heading = f'<p class="subject-region">{escape(region)}</p>' if region else ''
            items = ''.join(f'<li>{link(label, url, current)}</li>' for label, url in topics)
            blocks.append(f'<div>{heading}<ul>{items}</ul></div>')
        anchor = f' id="{slug}"' if surface == 'home' else ''
        sections.append(f'<details class="subject" name="{surface}-subjects"{anchor}>'
                        f'<summary>{escape(title)}</summary><div class="subject-topics">'
                        + ''.join(blocks) + '</div></details>')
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
