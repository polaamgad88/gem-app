"""Browser integration test against the current sibling backend and a fresh MariaDB."""
import logging
import os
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
            # Employees are chosen by name or employment number, never by internal ID.
            frame.locator("[data-person]:visible" if key == "employee_id" else f'[name="{key}"]').last.fill(value)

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
    fill(device_pin="002", employee_id="003", effective_from="2026-04-01")
    click("Save")
    expect(frame.get_by_text("002", exact=True)).to_be_visible()
    visit("report-headcount")
    expect(frame.locator("tbody")).to_contain_text("3")
    visit("report-custom")
    expect(frame.locator("tbody")).to_contain_text("003")
    visit("time-locations")
    expect(frame.locator("tbody")).to_contain_text("Local test")
    visit("hr-employees")
    click("Add employee")
    fill(employment_no="009", hire_date="2026-01-01", first_name_en="New", last_name_en="Hire")
    click("Review")
    click("Confirm")
    expect(frame.locator("dialog")).to_contain_text("Employee")
    click("Close")
    expect(frame.locator("tbody")).to_contain_text("009")
    visit("workflow-official")
    click("New record")
    fill(reference_code="LET-1", employee_id="003", title="Employment letter", starts_on="2026-04-01",content="Synthetic letter")
    click("Submit for review")
    expect(frame.locator("tbody")).to_contain_text("LET-1")
    expect(frame.get_by_role("button",name="Approve",exact=True)).to_have_count(0)
    click("Sign out")
    login("hr_admin_review")
    click("Approve")
    fill(review_note="Reviewed locally")
    frame.locator("dialog button[type=submit]").click()
    expect(frame.locator("tbody")).to_contain_text("Approved")
    click("Sign out")
    login("hr_admin")
    connected = [p.stem for p in sorted((ROOT/"hr").glob("*.html")) if "./live.js" in p.read_text("utf8")]
    for slug in connected:
        visit(slug)
    assert len(connected)==66
    click("Sign out")
    login("payroll_admin")
    for slug in ("finance-payroll","finance-advances","finance-financial","finance-payslips","report-disciplinary","report-misc-requests"):
        visit(slug)
    visit("finance-payroll")
    click("New period")
    fill(year="2026", month="4")
    click("Review")
    click("Confirm")
    expect(frame.locator("dialog")).to_contain_text("2026-03-26")
    click("Close")
    click("Create draft")
    click("Review")
    click("Confirm")
    expect(frame.locator("dialog")).to_contain_text("Draft")
    click("Close")
    click("Payroll runs")
    expect(frame.locator("tbody")).to_contain_text("Snapshot policy")
    visit("finance-payroll")
    click("Payroll policies")
    click("New policy")
    fill(policy_name="Synthetic policy",version_number="1",effective_from="2026-01-01",
         monthly_hours="240",monthly_salary_days="30",overtime_divisor_hours="240")
    click("Review")
    click("Confirm")
    expect(frame.locator("dialog")).to_contain_text("Draft")
    click("Close")
    click("Activate policy")
    click("Review")
    click("Confirm")
    expect(frame.locator("dialog")).to_contain_text("Active")
    click("Close")
    visit("report-salary-packages")
    click("Add effective package")
    dialog = frame.locator("dialog")
    for key, value in {"effective_from":"2026-01-01","basic_salary":"6000","salary_count":"12","social_insurance_salary":"0"}.items():
        dialog.locator(f'[name="{key}"]').fill(value)
    dialog.locator("[data-person]").fill("003")
    dialog.locator('[name=package_type]').select_option("gross")
    for flag in ("taxable","personal_exemption","family_exemption","entitled_overtime","is_resident"):
        dialog.locator(f'[name="{flag}"]').select_option("yes" if flag=="is_resident" else "no")
    click("Review")
    click("Confirm")
    expect(dialog).to_contain_text("Package id")
    click("Close")
    visit("finance-payroll")
    click("Payroll runs")
    click("Snapshot policy")
    fill(policy_id="1")
    click("Review")
    click("Confirm")
    expect(dialog).to_contain_text("Synthetic policy")
    click("Close")
    click("Calculate draft")
    dialog.locator("label").filter(has_text="003").locator("[data-pick]").check()
    click("Review")
    click("Confirm")
    expect(dialog).to_contain_text("DRAFT ONLY")
    click("Close")
    click("Review run")
    expect(dialog).to_contain_text("6,000.00")
    click("Close")
    click("Sign out")
    login("employee")
    visit("workflow-letters")
    expect(frame.locator("tbody")).to_contain_text("Synthetic letter")
    visit("hr-devices")
    expect(frame.get_by_text("Your account cannot access this section.")).to_be_visible()
    click("Sign out")
    expect(frame.locator("[name=password]")).to_be_visible()
    assert not errors, errors
    print("Local integration passed", len(connected), "connected pages, four accounts, registration and PIN mapping")


if __name__ == "__main__":
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    with local_service(ROOT.parent/"Zen-Hr-backend",Path(sys.argv[1])) as (server, password):
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as p:
                options = {} if os.getenv("PLAYWRIGHT_BROWSERS_PATH") or Path(p.chromium.executable_path).exists() else {"channel":"msedge"}
                browser = p.chromium.launch(**options)
                check(browser.new_page(), f"http://{HOST}:{server.server_port}/", password)
                browser.close()
        finally:
            server.shutdown()
            thread.join()
