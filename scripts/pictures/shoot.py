"""Every picture of the app on the site, taken again from a running copy (see README.md here).

    python scripts/pictures/shoot.py --base http://127.0.0.1:8047 --ids '{"sam": "…", "jim": "…", "lauren": "…"}'

Writes what the page shows into media/app/, and the app's own cards into app-cards/ beside this file: the page draws
those live (live.js, live.css), so look at the two side by side when the app changes. Dark, as the site is, and in the evening, when the app shows each city at dusk.
"""

from __future__ import annotations

import argparse
import datetime as dt
import io
import json
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

from PIL import Image
from playwright.sync_api import Page, sync_playwright

OUT = Path(__file__).resolve().parents[2] / "media" / "app"
CARDS = Path(__file__).resolve().parent / "app-cards"  # the app's own cards, to set beside the live ones. Not in git
ON_PAGE = ("overview", "money")
GL = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
KEY = "dev-key"
# what draws itself on Overview, in order: "in" comes up, "x" grows from its left
MARKS = [
    ["in", ".fp-title > span"],
    ["x", ".fp-part"],
    ["in", ".fp-week-rows > li"],
    ["x", ".fp-owed > i"],
    ["x", ".fp-gone-track > i"],
    ["x", ".fp-track > i"],
]
ZONES = {"sam": "America/Chicago", "jim": "America/Chicago", "lauren": "America/Los_Angeles"}


def save(png: bytes, name: str, width: int, quality: int = 82) -> None:
    picture = Image.open(io.BytesIO(png)).convert("RGB")
    if picture.width > width:
        picture = picture.resize((width, round(picture.height * width / picture.width)), Image.LANCZOS)
    path = (OUT if name.startswith(ON_PAGE) else CARDS) / f"{name}.webp"
    picture.save(path, "WEBP", quality=quality, method=6)
    print(f"{path.name:24} {picture.width}x{picture.height}  {path.stat().st_size // 1000} kB")


class Camera:
    def __init__(self, browser, base: str, ids: dict[str, str]) -> None:
        self.browser, self.base, self.ids = browser, base, ids

    def page(self, who: str, path: str, *, size=(1440, 900), scale=2.0, phone=False) -> Page:
        zone = ZONES.get(who, "America/Chicago")
        context = self.browser.new_context(
            viewport={"width": size[0], "height": size[1]},
            device_scale_factor=scale,
            color_scheme="dark",
            reduced_motion="reduce",
            locale="en-US",
            timezone_id=zone,
            is_mobile=phone,
            has_touch=phone,
        )
        context.add_init_script(f"localStorage.setItem('gregory_api_key', '{KEY}')")
        page = context.new_page()
        # the sun has just set where the company is, so the app shows its evening photograph
        dusk = dt.datetime.now(ZoneInfo(zone)).replace(hour=18, minute=20, second=0, microsecond=0)
        page.clock.set_fixed_time(dusk)
        where = path.replace("{id}", self.ids.get(who, ""))
        page.goto(self.base + where, wait_until="networkidle")
        page.wait_for_timeout(1800)
        return page

    def patch(self, who: str, body: dict) -> None:
        request = urllib.request.Request(
            f"{self.base}/api/v1/engagements/{self.ids[who]}",
            data=json.dumps(body).encode(),
            headers={"X-API-Key": KEY, "Content-Type": "application/json"},
            method="PATCH",
        )
        urllib.request.urlopen(request, timeout=20).read()


def settle(page: Page) -> None:
    """Scroll the page through once, so every chart has drawn, and come back to the top."""
    height = page.evaluate("document.documentElement.scrollHeight")
    for y in range(0, height, 500):
        page.evaluate(f"scrollTo(0, {y})")
        page.wait_for_timeout(180)
    page.evaluate("scrollTo(0, 0)")
    page.wait_for_timeout(500)


def card(page: Page, words: str, *, wide: bool = False):
    """The card that holds these words: the nearest box above them with the app's own rounded corners."""
    box = page.evaluate(
        """([words, wide]) => {
          const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let n; (n = walk.nextNode()); ) {
            if (n.textContent.trim() !== words || !n.parentElement.getClientRects().length) continue;
            for (let e = n.parentElement; e && e !== document.body; e = e.parentElement) {
              const r = e.getBoundingClientRect(), c = getComputedStyle(e);
              if (parseFloat(c.borderTopLeftRadius) >= 18 && r.height > 110 && r.width > (wide ? 800 : 200))
                return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height };
            }
          }
          return null;
        }""",
        [words, wide],
    )
    if not box:
        raise SystemExit(f"no card says {words!r}: the screen has changed, so change this picture's words")
    return box


def cut(page: Page, box: dict, pad: float = 0) -> bytes:
    clip = {"x": box["x"] - pad, "y": box["y"] - pad, "width": box["width"] + 2 * pad, "height": box["height"] + 2 * pad}
    return page.screenshot(clip=clip, full_page=True, animations="disabled")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--base", default="http://127.0.0.1:8047")
    parser.add_argument("--ids", required=True, help="the line scripts/pictures/seed.py printed last")
    parser.add_argument("--only", default="", help="take only the pictures whose name starts with this")
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    CARDS.mkdir(exist_ok=True)
    wanted = lambda name: name.startswith(args.only)  # noqa: E731

    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=GL)
        cam = Camera(browser, args.base, json.loads(args.ids))

        if wanted("overview"):
            # twice: whole, and without the marks that draw themselves on the page. overview.json says where each one stands
            parts = {}
            for name, size, scale, phone, width in (("overview", (1440, 1200), 2, False, 2880), ("overview-phone", (390, 1500), 3, True, 1080)):
                page = cam.page("sam", "/companies/{id}", size=size, scale=scale, phone=phone)
                # end the picture under a whole card, never through one
                bank = card(page, "In the bank")
                size = (size[0], round(bank["y"] + bank["height"]) + 20)
                page.set_viewport_size({"width": size[0], "height": size[1]})
                page.wait_for_timeout(900)
                save(page.screenshot(animations="disabled"), name, width)
                parts[name] = page.evaluate(
                    """([marks, W, H]) => marks.flatMap(([how, find]) => [...document.querySelectorAll(find)].map((e) => {
                      const r = e.getBoundingClientRect(), pad = how === "in" ? 4 : 0;
                      return [how, r.x - pad, r.y - pad, r.width + 2 * pad, r.height + 2 * pad];
                    })).filter(([, x, y, w, h]) => w > 2 && h > 2 && y < H).map(([how, x, y, w, h]) => [how, ...[x / W, y / H, w / W, h / H].map((v) => +v.toFixed(5))])""",
                    [MARKS, *size],
                )
                page.add_style_tag(content=", ".join(find for _, find in MARKS) + " { visibility: hidden !important }")
                page.wait_for_timeout(300)
                save(page.screenshot(animations="disabled"), name + "-bare", width, 78)
            (OUT / "overview.json").write_text(json.dumps(parts, separators=(",", ":")) + "\n")
        # the four cards that float over a photograph, as a phone shows them: narrow, with large words
        for name, who, words in (
            ("week", "sam", "Do this week"),
            ("sales", "sam", "Where sales came from"),
            ("feeds", "sam", "What feeds your numbers"),
        ):
            if wanted(name):
                path = "/companies/{id}" + {"sales": "/analytics", "feeds": "/data"}.get(name, "")
                page = cam.page(who, path, size=(390, 844), scale=3, phone=True)
                settle(page)
                save(cut(page, card(page, words)), name, 1080, 88)
        # the owners' three cards are cut to one height, so they stand level side by side
        level = 164
        if wanted("stock"):
            page = cam.page("sam", "/companies/{id}", size=(390, 844), scale=3, phone=True)
            settle(page)
            save(cut(page, {**card(page, "What runs out first"), "height": level}), "stock", 1080, 88)
        if wanted("bill"):
            page = cam.page("jim", "/companies/{id}", size=(390, 844), scale=3, phone=True)
            settle(page)
            save(cut(page, {**card(page, "The lines that prove it"), "height": level}), "bill", 1080, 88)
        if wanted("locked"):
            page = cam.page("lauren", "/companies/{id}", size=(390, 844), scale=3, phone=True)
            settle(page)
            top = page.get_by_text("Waiting at Seattle", exact=True).first.bounding_box()["y"] + page.evaluate("scrollY")
            save(cut(page, {**card(page, "Dollars waiting on locked stock"), "y": top - 20, "height": level}), "locked", 1080, 88)
        if wanted("ask"):
            # no AI model is called for a picture: with AI off, the app answers this one from the books alone
            cam.patch("sam", {"llm_allowed": False})
            try:
                page = cam.page("sam", "/companies/{id}", size=(390, 844), scale=3, phone=True)
                page.get_by_role("button", name="Ask Gregory").first.click()
                page.wait_for_timeout(900)
                field = page.locator("textarea").last
                field.fill("What changed last month?")
                field.press("Enter")
                page.wait_for_timeout(3500)
                page.evaluate("document.activeElement && document.activeElement.blur()")
                save(page.screenshot(animations="disabled"), "ask", 900)
            finally:
                cam.patch("sam", {"llm_allowed": True})
        if wanted("money"):
            page = cam.page("sam", "/companies/{id}", size=(1440, 1400))
            settle(page)
            box = card(page, "Where the money went", wide=True)
            below = "[...document.querySelectorAll('*')].find((e) => e.childElementCount === 0 && /^Kept( or lost)?, month by month$/.test(e.textContent.trim())).getBoundingClientRect().y + scrollY"
            # inside the card's own rim and under its title: the page gives it both
            inside = lambda b: {"x": b["x"] + 6, "y": b["y"] + 52, "width": b["width"] - 12, "height": page.evaluate(below) - b["y"] - 62}  # noqa: E731
            save(cut(page, inside(box)), "money", 2000, 84)
        if wanted("data"):
            page = cam.page("sam", "/companies/{id}/data", size=(920, 700), scale=2.5)
            settle(page)
            save(page.screenshot(animations="disabled"), "data", 2000)
        if wanted("start"):
            for size, scale, phone, tail in (((1200, 860), 1.5, False, ""), ((390, 600), 3, True, "-phone")):
                page = cam.page("", "/start", size=size, scale=scale, phone=phone)
                for tab, name in (("Books", "start-books"), ("Shop", "start-shop"), ("Warehouse", "start-warehouse")):
                    page.get_by_text(tab, exact=True).first.click()
                    page.wait_for_timeout(1300)
                    # the way in names warehouse companies beside it: a public picture leaves other people's names out
                    if tab == "Warehouse":
                        page.evaluate(
                            """() => {
                              const all = [...document.querySelectorAll("button, a")], says = (b) => b.textContent.trim();
                              const row = all.find((b) => says(b) === "Something else").getBoundingClientRect().y;
                              for (const b of all)
                                if (Math.abs(b.getBoundingClientRect().y - row) < 6 && !/^(Something else|Choose your warehouse)|Only reads/.test(says(b))) b.style.display = "none";
                            }"""
                        )
                    save(page.screenshot(animations="disabled"), name + tail, 1080 if phone else 1800)
        browser.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
