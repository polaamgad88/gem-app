"""Offline check of the menu items hidden in hr/api.js. Run with Python Playwright and Chromium or Edge."""
import json
import os
from pathlib import Path
import re
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

import hr_smoke

ROOT = Path(__file__).resolve().parents[1]
BASE = hr_smoke.BASE
API = (ROOT / "hr/api.js").read_text("utf8")
PARKED = re.findall(r"'([a-z0-9-]+)'", re.search(r"const parked = \[(.*?)\];", API, re.S)[1])
OWN = "attendance.read employees.read leave.request payroll.read_own overtime.request".split()


def visit(browser, permissions, roles, size, lang, bring_back=None):
    def handler(route):
        url = urlparse(route.request.url)
        if not route.request.url.startswith(BASE + "/"):
            return route.abort()
        if url.path == "/index.html":
            html = (ROOT / "index.html").read_text("utf8")
            html = html.replace('<script src="./scripts/delegate-landing.js"></script>', "")
            return route.fulfill(content_type="text/html", body=re.sub(r"<script>.*?</script>", "", html, flags=re.S))
        if url.path == "/hr/api.js" and bring_back:
            return route.fulfill(content_type="text/javascript", body=API.replace(f"'{bring_back}',", ""))
        if url.path.startswith("/zenhr/api/"):
            key = url.path[len("/zenhr/api"):]
            body = {"username": "Test", "user_id": 1, "employee_id": 2, "roles": roles, "permissions": permissions}
            if key != "/auth/me":
                body = hr_smoke.responses.get(key, {"records": [], "requests": []})
            return route.fulfill(content_type="application/json", body=json.dumps(body))
        file = ROOT / url.path[1:]
        return route.fulfill(path=file) if ".." not in url.path and file.is_file() else route.fulfill(status=404)

    context = browser.new_context(viewport=size)
    context.add_init_script(f"localStorage.setItem('access_token','x');localStorage.setItem('gem_hr_lang','{lang}')")
    page = context.new_page()
    page.set_default_timeout(15000)
    page.errors = []
    page.on("pageerror", lambda err: page.errors.append(str(err)))
    page.route("**/*", handler)
    page.goto(BASE + "/index.html?page=hr-dashboard.html", wait_until="domcontentloaded")
    expect(page.locator('#ws-hr-nav [data-page="hr-attendance.html"]')).not_to_have_attribute("data-denied", "")
    return page


def shown(page):
    return page.locator("#ws-hr-nav a[data-page]").evaluate_all(
        "all=>all.filter(a=>!a.hidden&&!a.hasAttribute('data-denied')).map(a=>a.dataset.page.replace('.html',''))")


def check(browser):
    assert len(PARKED) == len(set(PARKED)) == 22, PARKED
    wide, phone = {"width": 1536, "height": 900}, {"width": 390, "height": 844}
    everything = hr_smoke.PERMS + ["users.manage", "roles.manage"]
    # The test employee is also an approver, so Approvals counts among the 14.
    for permissions, roles, total in ((everything, ["system_admin"], 45), (OWN, ["employee"], 14)):
        for size in (wide, phone):
            for lang in ("ar", "en"):
                page = visit(browser, permissions, roles, size, lang)
                names = shown(page)
                assert len(names) == total and not set(names) & set(PARKED), (roles, len(names), names)
                tabs = page.frame_locator("#main-frame").locator("body")
                expect(tabs.get_by_role("button", name="Attendance" if lang == "en" else "الحضور والانصراف", exact=True).first).to_be_visible()
                for gone in ("Carryover ledger", "سجل الترحيل", "Pending requests · first 20 per queue", "الطلبات المعلقة · أول ٢٠ لكل فئة"):
                    expect(tabs.get_by_role("button", name=gone, exact=True)).to_have_count(0)
                assert not page.errors, page.errors
                page.context.close()

    # Search does not find a hidden item, and the page itself still opens.
    page = visit(browser, everything, ["system_admin"], wide, "en")
    page.locator("#gem-hr-nav-search input").fill("Templates")
    assert shown(page) == []
    for slug, title in (("workflow-templates", "Templates"), ("time-logs", "Attendance")):
        page.locator("#main-frame").evaluate("(el,src)=>{el.src=src}", f"./hr/{slug}.html")
        expect(page.frame_locator("#main-frame").locator("h1")).to_have_text(title)
    page.context.close()

    # Deleting one name from the list brings that item back.
    page = visit(browser, everything, ["system_admin"], wide, "en", bring_back="workflow-templates")
    assert len(shown(page)) == 46 and "workflow-templates" in shown(page)
    page.context.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        options = {} if os.getenv("PLAYWRIGHT_BROWSERS_PATH") or Path(p.chromium.executable_path).exists() else {"channel": "msedge"}
        browser = p.chromium.launch(**options)
        check(browser)
        browser.close()
        print("Hidden menu checks passed")
