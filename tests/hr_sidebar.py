"""Test local-file HR startup and scrolling in the GEM shell without calling Operations."""
from pathlib import Path
import os
import tempfile
import re
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


def check(browser):
    page = browser.new_page(viewport={"width": 1536, "height": 760})
    page.set_default_timeout(15000)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))

    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith("file:") else route.abort())
    html = (ROOT / "index.html").read_text("utf8")
    html = re.sub(r'<script src="./scripts/delegate-landing.js"></script>', '', html)
    html = html.replace('src="./dashboard.html"', 'src="about:blank"')
    html = re.sub(r'<script>.*?</script>', '', html, flags=re.S)
    html = html.replace('="./', f'="{ROOT.as_uri()}/')
    with tempfile.TemporaryDirectory() as folder:
        shell = Path(folder) / "index.html"
        shell.write_text(html, encoding="utf8")
        page.goto(shell.as_uri() + "?page=hr-dashboard.html",wait_until="domcontentloaded",timeout=45000)
    nav = page.locator("#nav")
    search = page.locator("#gem-hr-nav-search")
    brand = page.locator(".drawer-brand")
    expect(search).to_be_visible()
    for size, lang in [((1536, 760), "ar"), ((1280, 720), "en"), ((390, 740), "ar"), ((740, 360), "en")]:
        page.set_viewport_size(dict(zip(("width", "height"), size)))
        page.locator(f'#gem-hr-language [data-lang="{lang}"]').evaluate("el=>el.click()")
        page.locator("#drawer").evaluate("el=>el.classList.add('open')")
        drawer = page.locator("#drawer")
        scroller = drawer if size[1] <= 520 else nav
        scroller.evaluate("el=>el.scrollTop=0")
        start = search.bounding_box()["y"]
        b = brand.bounding_box()
        assert start >= b["y"] + b["height"] - 1
        for offset in (80, 100000):
            moved = scroller.evaluate("(el,n)=>{el.scrollTop=n;return el.scrollTop}", offset)
            s = search.bounding_box()
            print(size, lang, "scrolled", moved, "search top", s["y"])
            assert moved > 0 and abs(start - moved - s["y"]) <= 1, errors
            if size[1] > 520:
                assert abs(brand.bounding_box()["y"] - b["y"]) <= 1
        assert s["y"] + s["height"] <= scroller.bounding_box()["y"] + 1
        page.keyboard.press("Control+k")
        expect(search.locator("input")).to_be_focused()
        expect(search).to_be_in_viewport(ratio=0.99)
        scroller.evaluate("el=>el.scrollTop=0")
        page.locator("#theme-toggle").evaluate("el=>el.click()")
    frame = page.frame_locator("#main-frame")
    expect(frame.get_by_role("link", name="http://127.0.0.1:5082/")).to_be_visible()
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as p:
        options = {} if os.getenv("PLAYWRIGHT_BROWSERS_PATH") or Path(p.chromium.executable_path).exists() else {"channel": "msedge"}
        browser = p.chromium.launch(**options)
        check(browser)
        browser.close()
