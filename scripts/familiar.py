"""Build selected records from this edition and omit unavailable entries."""
import json
from html import escape as h
from urllib.parse import urlencode


def a(url, label, cls=''):
    return f'<a class="{cls}" href="{h(url)}">{h(label)}</a>'


def gallery(stage, tool):
    data = stage / 'data'
    status = json.loads((data/'status.json').read_text())
    rows = {r['id']:r for g in status['groups'] for r in json.loads((data/(g+'.json')).read_text())}
    picks = json.loads((stage/'familiar.json').read_text())
    if len({p[0] for p in picks}) != len(picks):
        raise ValueError('Duplicate familiar place anchor')
    cards, quick = {}, []
    for slug, key, name, story in picks:
        r = rows.get(key)
        if not r:
            continue
        url = '../?' + urlencode(dict(region=r['group'], q=key, id=key)) + '#detail'
        if len(quick)<3:
            quick.append(a('./familiar/#'+slug, name))
        region=cards.setdefault((r['province'],r['group']),[])
        evidence, source, source_label = detail(r,status)
        region.append(f"""<article id="{h(slug)}"><small>{h(r['place'])} · {h(r['province'])}</small>
        <h3>{h(name)}</h3><p>{h(story)}</p>
        <strong>{h(r['title'])}</strong><p>{h(r['owner'])} · {h(r['status'])}</p>{evidence}
        {a(url,'Open this record →','open-record')}{a(source,source_label+' ↗','evidence')}</article>""")
    folder = stage/'familiar'
    folder.mkdir()
    title = h(tool['title'])
    canonical = 'https://coolcode.ca'+tool['url']+'familiar/'
    menu,sections=[],[]
    for (name,code),items in sorted(cards.items()):
        anchor='region-'+code
        menu.append(a('#'+anchor,f'{name} ({len(items)})'))
        sections.append(f"""<section class="familiar-region" id="{h(anchor)}">
        <h2>{h(name)}</h2>{a('../?region='+code,'Map all '+name+' parcels →')}
        <div class="familiar-grid">{''.join(items)}</div><a href="#regions">↑ Choose another province or territory</a></section>""")
    (folder/'index.html').write_text(f"""<!doctype html><html lang="en-CA"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{HEADING} · {title}</title><meta name="description" content="{INTRO}">
    <link rel="canonical" href="{canonical}"><link rel="stylesheet" href="../style.css?v=canada">
    <script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></head>
    <body><header><nav><a href="../">← {title}</a><a href="https://coolcode.ca/">CoolCode.ca</a></nav>
    <div class="mast"><h1>{HEADING}</h1><p>{INTRO}</p></div></header>
    <main><p>Source files retrieved {h(status['retrieved'])}. {LIMIT}</p>
    <h2 id="regions">Choose a province or territory</h2>
    <div class="region-links">{''.join(menu)}</div>{''.join(sections)}<p><a href="../">Search the full collection →</a></p></main></body></html>""")
    if not cards:
        return ''
    return ('<div class="familiar-start"><strong>'+a('./familiar/','Explore '+str(sum(map(len,cards.values())))+' familiar places →')+
            '</strong> '+''.join(quick)+'</div>')

HEADING = 'Familiar federal properties across Canada'
INTRO = 'Which Montréal corporation appears on the CN Tower parcel? What buildings share Parliament Hill? Explore landmarks in all ten provinces and three territories.'
LIMIT = 'Each card describes one parcel. A custodian administers the federal interest. Other organizations may run the site. A zero building count describes this file only. The directory alone cannot establish availability for sale.'


def detail(r,status):
    area = 'Unreported area' if r['land'] is None else f"{r['land']:,} ha"
    buildings = 'Building count unavailable' if r['buildings'] is None else f"{r['buildings']:g} {'building' if r['buildings']==1 else 'buildings'} reported"
    evidence = (f"<p>{area} · {buildings}</p><p>Property {h(r['property'])} · Parcel {h(r['parcel'])}"
                f"<br>Record modified {h(r.get('updated') or 'date unavailable')}</p>")
    if r.get('structures'):
        examples = ' · '.join(h(name)+(f' ({h(str(year))})' if year else '') for name,year,_ in r['structures'][:2])
        evidence += '<p>From the structure list<br>'+examples+'</p>'
    source = next(x['url'] for x in status['sources'] if 'Directory of Federal Real Property' in x['name'])
    return evidence,source,'Federal directory files'
