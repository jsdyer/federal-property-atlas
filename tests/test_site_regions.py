import io
from pathlib import Path
import sys
import unittest
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from refresh import site_regions


def inventory(*sites):
    xml = ''.join(
        f'<Site FederalSiteIdentifier="{key}"><PropertyNumber>{prop}</PropertyNumber>'
        f'<Location><Province>{region}</Province></Location></Site>'
        for key, prop, region in sites
    )
    stream = io.BytesIO()
    with ZipFile(stream, 'w') as archive:
        archive.writestr('sites.xml', f'<Sites>{xml}</Sites>')
    return stream.getvalue()


class SiteRegionTests(unittest.TestCase):
    def test_cross_border_and_unassigned(self):
        parcel = dict(property='00001', group='NU', contaminated=['000123', '000124'])
        second = dict(property='00002', group='NU', contaminated=['000125'])
        raw = inventory(('000125', '00002', 'Nunavut'), ('000123', '00001', 'Manitoba'),
                        ('000124', '00001', ''))
        self.assertEqual(site_regions([parcel, dict(parcel, group='MB'), second], raw),
                         {'000123':'MB', '000124':None})

    def test_incomplete_duplicate_and_reassigned_records_stop_refresh(self):
        parcel = dict(property='00001', group='NU', contaminated=['000123'])
        valid = ('000123', '00001', 'Manitoba')
        for raw in [inventory(), inventory(valid, valid),
                    inventory(('000123', '1', 'Manitoba')),
                    inventory(('123', '00001', 'Manitoba'))]:
            with self.assertRaises(ValueError):
                site_regions([parcel], raw)
        with self.assertRaises(ValueError):
            site_regions([parcel, dict(parcel, property='00002')], inventory(valid))
