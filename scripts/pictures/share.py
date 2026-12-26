"""The picture a link to the site shows (media/share.jpg, 1200x630): the page's own first screen, without its buttons.

    python scripts/pictures/share.py --base http://127.0.0.1:8000
"""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--base", default="http://127.0.0.1:8000")
base = parser.parse_args().base
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1200, "height": 630}, reduced_motion="reduce")
    page.goto(base, wait_until="networkidle")
    page.add_style_tag(content=".nav nav,.nav .btn,.hello .btn,#rest,.down,.reel{display:none!important}.nav{background:none!important;box-shadow:none!important;backdrop-filter:none!important;padding:0!important;top:26px!important}.nav::after{display:none}#door{height:630px!important}.hello{padding-bottom:44px!important}h1{font-size:132px!important}.hello p{font-size:26px!important;margin-bottom:0!important}")
    page.wait_for_timeout(500)
    page.screenshot(path=str(Path(__file__).resolve().parents[2] / "media" / "share.jpg"), type="jpeg", quality=88)
    browser.close()
