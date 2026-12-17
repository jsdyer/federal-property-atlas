"""Exercise the built starter at a project subpath in Chromium."""
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")
                page.wait_for_selector("#recordlist button")
                assert page.locator("#places option").count() > 1
                assert "Parcel " in page.locator("#recordlist button").first.inner_text()
                assert page.locator(".leaflet-container").count() == 1
                assert page.locator('#region option').count()==14
                assert page.input_value('#region')=='CA'
                page.fill('#query','Overnight Park')
                page.locator('#search-note button').wait_for()
                page.locator('#search-note button').click()
                assert page.input_value('#query') == '"Overnight Park"'
                assert "q=%22Overnight+Park%22" in page.url
                page.fill('#query','"no site 987654321"')
                assert page.locator('#count').inner_text().startswith('0 matching')
                assert '/surplus-crown/?region=CA&q=no+site+987654321' in page.locator('#search-note a').get_attribute('href')
                page.fill('#query','"CN Tower"')
                page.wait_for_function("document.querySelector('#recordlist').innerText.includes('CN Tower')")
                page.fill('#query','CN Tower')
                page.wait_for_function("document.querySelector('#recordlist').innerText.includes('CN Tower')")
                page.select_option('#region','NU')
                page.wait_for_function("document.querySelector('#recordlist').innerText.includes('Nunavut')")
                page.reload()
                page.wait_for_selector('#recordlist button')
                assert page.input_value('#region')=='NU' and not page.input_value('#query')
                page.locator("#order").select_option(index=1)
                assert page.locator("#recordlist button").count()>0
                page.locator("#query").fill("zzzz-no-such-match")
                page.wait_for_function("document.querySelector('#count').textContent.startsWith('0 matching')")
                page.locator("#clear").click()
                page.locator("#recordlist button").first.wait_for()
                page.locator("#recordlist button").nth(1).click()
                assert "?region=" in page.url and "id=" in page.url
                assert page.locator("#detail h2").inner_text().strip()
                with page.expect_download() as result:
                    page.click("#export")
                assert result.value.suggested_filename.endswith(".csv")
                page.select_option("#region","BC")
                page.locator("#query").fill("Fisgard")
                page.wait_for_function("document.querySelector('#detail h2')?.textContent.toLowerCase().includes('fisgard')")
                assert "Related Parks Canada designations" in page.locator("#detail").inner_text()
                page.reload()
                page.wait_for_function("document.querySelector('#detail h2')?.textContent.toLowerCase().includes('fisgard')")
                page.screenshot(path=str(screenshots / "desktop.png"))
                page.set_viewport_size({"width":390,"height":844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"))
                assert 'property=17454' in page.locator('#detail a').first.get_attribute('href')
                page.route('**/surplus-crown/data/status.json', lambda route: route.fulfill(json={'count':2,'retrieved':'2026-12-02'}))
                page.route('**/surplus-crown/data/CA.json', lambda route: route.fulfill(json=[{
                    'property':'02717','province':'Nova Scotia','id':'bank-02717','title':'Clements Park',
                    'kind':'Housing land bank','status':'Example stage'},
                    {'property':'12455','province':'Manitoba','id':'sale-12455','title':'Brandon'}]))
                page.locator('.related a').first.click()
                page.wait_for_selector('#results article')
                assert 'Clements Park' in page.locator('#results').inner_text()
                assert 'CFB Greenwood' in page.locator('#results').inner_text()
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.select_option('#region','MB')
                assert 'Brandon' in page.locator('#results').inner_text()
                assert 'GC Site - Brandon' in page.locator('#results').inner_text()
                assert page.locator('.sides a').first.get_attribute('href').startswith('../?region=MB')
                assert 'matched property numbers' in page.locator('#totals').inner_text()
                page.reload()
                page.wait_for_selector('#results article')
                assert page.input_value('#scope') == 'federal'
                page.select_option('#region','')
                page.fill('#q','no-match-here')
                assert 'No matching' in page.locator('#count').inner_text()
                page.fill('#q','Greenwood')
                page.locator('#results article > p a').click()
                page.wait_for_selector('#results article')
                assert 'property=02717' in page.url
                page.locator('.sides a').first.click()
                page.wait_for_selector('#detail dl')
                assert '02717 /' in page.locator('#detail').inner_text()
                # A long marker name must wrap as words even on narrow screens.
                rows = json.loads((ROOT / "dist/data/NS.json").read_text())
                row = next(r for r in rows if r.get("geo"))
                row["title"] = "Kejimkujik Seaside South West Port Mouton PID 70065214"
                page.route("**/data/NS.json", lambda route: route.fulfill(json=[row]))
                for width in (320, 1280):
                    page.set_viewport_size({"width": width, "height": 850})
                    page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/?region=NS&q=")
                    page.wait_for_selector("#recordlist button")
                    area = page.locator("#map")
                    area.hover()
                    label = page.locator(".leaflet-tooltip")
                    label.wait_for()
                    box, bounds = label.bounding_box(), area.bounding_box()
                    assert box["width"] > 130 and box["height"] < 120, box
                    assert bounds["x"] <= box["x"] <= bounds["x"] + bounds["width"] - box["width"]
                assert not errors, errors
                page.unroute_all()
                page.set_viewport_size({"width":320,"height":800})
                base=f"http://127.0.0.1:{server.server_port}/example-tool/"
                page.goto(base)
                page.locator('.familiar-start a').first.click()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                links = page.locator('.open-record').evaluate_all('(a)=>a.map(n=>n.href)')
                assert links
                for url in links:
                    page.goto(url)
                    page.wait_for_selector('#recordlist .active')
                    assert page.locator('#recordlist button').count()==1
                    assert page.locator('#detail h2').inner_text()==page.locator('#recordlist .active strong').inner_text()
                assert not errors,errors
                # Test routing with a controlled response independent of future source edits.
                status=json.loads((ROOT / 'dist/data/status.json').read_text())
                status['siteRegions']={'00012835':'MB','04014001':None}
                page.route('**/data/status.json', lambda route:route.fulfill(json=status))
                parcel=json.loads((ROOT / 'dist/data/NU.json').read_text())[0]
                parcel.update(id='example-00', contaminated=['00012835','04014001'])
                page.route('**/data/NU.json',lambda route:route.fulfill(json=[parcel]))
                page.goto(base+'?region=NU&id=example-00')
                target=page.locator('#detail a[href*="toxic-ground"]')
                assert target.get_attribute('href').endswith('?region=MB&id=00012835#detail')
                assert 'Manitoba' in target.inner_text()
                assert page.locator('#detail a[href*="contaminatedplaces"]').get_attribute('href').endswith('?site=04014001#details')
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                assert not errors,errors
                browser.close()
            print("Browser checks passed: map, filters, record links, CSV and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
