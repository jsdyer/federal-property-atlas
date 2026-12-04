import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from page_metadata import publish_metadata


class MetadataTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.url = "https://coolcode.ca/example/"
        (self.root / "sitemap.xml").write_text(
            f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>{self.url}</loc></url></urlset>')
        self.file = self.root / "index.html"
        self.file.write_text(f'<head><title>A &amp; B</title><meta name="description" content="&lt;/script&gt;">'
                             f'<link rel="canonical" href="{self.url}"></head><body>Original</body>')

    def test_shared_metadata_preserves_page_and_escapes_html(self):
        publish_metadata(self.root, "example", "Example")
        page = self.file.read_text()
        self.assertTrue(page.endswith("</head><body>Original</body>"))
        self.assertEqual(page.count('rel="canonical"'), 1)
        self.assertIn(f'property="og:url" content="{self.url}"', page)
        self.assertIn('name="twitter:title" content="A &amp; B"', page)
        schema = json.loads(page.split('application/ld+json">')[1].split('</script>')[0])
        self.assertEqual(schema["description"], "</script>")
        self.assertEqual(schema["breadcrumb"]["itemListElement"][-1]["item"], self.url)
        with self.assertRaises(ValueError):
            publish_metadata(self.root, "example", "Example")

    def test_wrong_canonical_stops_publication(self):
        self.file.write_text(self.file.read_text().replace(self.url, self.url + "other/"))
        with self.assertRaises(ValueError):
            publish_metadata(self.root, "example", "Example")
