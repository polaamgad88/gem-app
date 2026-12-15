"""Browser integration test against the current sibling backend and a fresh MariaDB."""
import logging
from pathlib import Path
from threading import Thread
import sys

from playwright.sync_api import sync_playwright, expect
from local_hr import ROOT, HOST, local_service


def check(page, url, password):
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("response", lambda res: errors.append((res.status, res.url)) if res.status >= 400 else None)
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(url) else route.abort())
    page.add_init_script("localStorage.setItem('gem_hr_lang','en')")
    page.set_default_timeout(6000)
    page.goto(url)
    frame = page.frame_locator("iframe")

    def click(text):
        frame.get_by_role("button", name=text, exact=True).first.click()

    def fill(**values):
        for key, value in values.items():
            frame.locator(f'[name="{key}"]').fill(value)

    def login(role):
        fill(username=role, company_code="CRISTAL", password=password)
        click("Sign in")
        expect(frame.locator("header b")).to_have_text(role)
        expect(frame.locator("#app")).not_to_have_attribute("aria-busy", "true")

    def visit(slug):
        page.select_option("#screens", slug)
        page.wait_for_function("slug=>document.querySelector('iframe').contentWindow.location.pathname.endsWith('/'+slug+'.html')", arg=slug)
        expect(frame.locator("#app header")).to_be_visible()
        expect(frame.locator("#app")).not_to_have_attribute("aria-busy", "true")
        expect(frame.locator("[role=alert]").first).to_be_empty()

    login("hr_admin")
    visit("hr-devices")
    click("Register device")
    fill(serial_no="LOCAL01", label="Local test", branch_name="Local")
    click("Save")
    expect(frame.locator(".secret")).to_be_visible()
    click("Close")
    expect(frame.get_by_text("LOCAL01")).to_be_visible()
    frame.locator("tbody").get_by_role("button", name="PIN mappings").click()
    click("Map PIN to employee")
    fill(device_pin="002", employee_id="3", effective_from="2026-04-01")
    click("Save")
    expect(frame.get_by_text("002", exact=True)).to_be_visible()
    visit("report-headcount")
    expect(frame.locator("tbody")).to_contain_text("3")
    visit("report-custom")
    expect(frame.locator("tbody")).to_contain_text("003")
    visit("time-locations")
    expect(frame.locator("tbody")).to_contain_text("Local test")
    connected = [p.stem for p in sorted((ROOT/"hr").glob("*.html")) if "./live.js" in p.read_text("utf8")]
    for slug in connected:
        visit(slug)
    click("Sign out")
    login("payroll_admin")
    for slug in ("finance-payroll","finance-advances","finance-financial","finance-payslips","report-disciplinary","report-misc-requests"):
        visit(slug)
    click("Sign out")
    login("employee")
    visit("hr-devices")
    expect(frame.get_by_text("Your account cannot access this section.")).to_be_visible()
    click("Sign out")
    expect(frame.locator("[name=password]")).to_be_visible()
    assert not errors, errors
    print("Local integration passed", len(connected), "connected pages, three accounts, registration and PIN mapping")


if __name__ == "__main__":
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    with local_service(ROOT.parent/"Zen-Hr-backend",Path(sys.argv[1])) as (server, password):
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as p:
                options = {} if Path(p.chromium.executable_path).exists() else {"channel":"msedge"}
                browser = p.chromium.launch(**options)
                check(browser.new_page(), f"http://{HOST}:{server.server_port}/", password)
                browser.close()
        finally:
            server.shutdown()
            thread.join()
