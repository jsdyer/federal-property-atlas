"""Reuse each page's title, description and canonical in its published metadata."""
from html import escape
from html.parser import HTMLParser
import json
from xml.etree import ElementTree

ORIGIN = "https://coolcode.ca"
IMAGE = ORIGIN + "/assets/coolcode-share.png"
ALT = "CoolCode.ca · Canadian public data and browser tools"


class Head(HTMLParser):
    def __init__(self, markup):
        super().__init__()
        self.titles, self.descriptions, self.urls = [], [], []
        self.in_title = False
        self.feed(markup)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self.titles.append("")
            self.in_title = True
        if tag == "link" and a.get("rel") == "canonical":
            self.urls.append(a["href"])
        if tag == "meta":
            key = a.get("property") or a.get("name", "")
            if key == "description":
                self.descriptions.append(a["content"])
            if key.startswith(("og:", "twitter:")):
                raise ValueError("Social metadata already present")
        if tag == "script" and a.get("type") == "application/ld+json":
            raise ValueError("Structured data already present")

    def handle_data(self, data):
        if self.in_title:
            self.titles[-1] += data

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False


def publish_metadata(folder, slug, label):
    base = f"{ORIGIN}/{slug}/"
    urls = [node.text for node in ElementTree.parse(folder / "sitemap.xml").findall("./{*}url/{*}loc")]
    pages = sorted(folder.rglob("index.html"))
    expected = [base + path.relative_to(folder).as_posix().removesuffix("index.html") for path in pages]
    if sorted(urls) != sorted(expected):
        raise ValueError("Sitemap must list each published page once")
    for path, url in zip(pages, expected):
        head, end, body = path.read_text(encoding="utf-8").partition("</head>")
        info = Head(head)
        if not end or info.urls != [url] or len(info.titles) != 1 or len(info.descriptions) != 1:
            raise ValueError(f"Check title, description and canonical for {url}")
        title, description = info.titles[0].strip(), info.descriptions[0].strip()
        if not title or not description:
            raise ValueError(f"Empty metadata for {url}")
        crumbs = [("CoolCode", ORIGIN + "/"), (label, base)]
        if url != base:
            crumbs.append((title.removesuffix(" · CoolCode"), url))
        schema = {
            "@context": "https://schema.org", "@type": "WebPage", "url": url,
            "name": title, "description": description, "inLanguage": "en-CA", "image": IMAGE,
            "isPartOf": {"@id": ORIGIN + "/#website"},
            "breadcrumb": {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": i, "name": name, "item": link}
                for i, (name, link) in enumerate(crumbs, 1)]},
        }
        social = {
            "og:type": "website", "og:site_name": "CoolCode", "og:locale": "en_CA",
            "og:url": url, "og:title": title, "og:description": description,
            "og:image": IMAGE, "og:image:width": "1200", "og:image:height": "630",
            "og:image:alt": ALT, "twitter:card": "summary_large_image",
            "twitter:title": title, "twitter:description": description,
            "twitter:image": IMAGE, "twitter:image:alt": ALT,
        }
        tags = []
        for key, value in social.items():
            attr = "property" if key.startswith("og:") else "name"
            tags.append(f'<meta {attr}="{key}" content="{escape(value)}">')
        data = json.dumps(schema, ensure_ascii=False).replace("<", r"\u003c")
        tags.append(f'<script type="application/ld+json">{data}</script>')
        path.write_text(head + "\n" + "\n".join(tags) + "\n" + end + body, encoding="utf-8")
