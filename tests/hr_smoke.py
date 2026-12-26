"""Offline UI contract tests. Run with Python Playwright and Chromium or Edge."""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://gem.test"
TOKEN = "test-token"
PERMS = "attendance.read attendance.manage employees.read employees.write leave.request leave.approve payroll.read_all payroll.manage payroll.read_own overtime.request overtime.approve reports.read".split()
DEVICE = {"id": 3, "label": "<b>Test</b>", "enabled": 1, "serial_no": "TEST", "pending": 1}
responses = {
    "/auth/login": {"access_token": TOKEN},
    "/auth/me": {"username":"Test", "employee_id":2, "roles":["hr_admin"], "permissions":PERMS},
    "/auth/logout": {"message":"ok"},
    "/devices": {"devices":[DEVICE]},
    "/devices/events": {"events":[{"employee_id":7, "device_pin":"002", "device_id":3}]},
    "/devices/3/mappings": {"mappings":[]},
    "/devices/reconcile": {"preview_sha256":"abc", "metrics":{"worked_minutes":450}},
    "/employees/7":{"employee":{"id":7,"employment_no":"007","first_name_en":"Mona","last_name_en":"Sample","job_role_id":31,"job_role":"Accountant","department_id":32,"department":"Finance","location_id":33,"work_location":None,"project_id":None,"project":None}},
    "/employees":{"employees":[{"id":7,"employment_no":"007","first_name_en":"Mona","last_name_en":"Sample","first_name_ar":"منى","last_name_ar":"عينة","manager_id":8,"employee_status":"active"},
        {"id":8,"employment_no":"10","first_name_en":"Tarek","last_name_en":"Example","employee_status":"terminated"}]},
    "/leaves/requests":{"requests":[{"id":5,"status":"pending","employee_id":7}]},
    "/leaves/types":{"leave_types":[{"id":3,"name":"Annual"}]},
    "/leaves/requests/5/decision":{"status":"approved"},
    "/leaves/balances/2":{"balances":[]},
    "/employees/2":{"employee":{"id":2,"employment_no":"002","first_name_en":"Own","last_name_en":"Record","can_edit":True,
        "personal":{"mobile_number":"01001234567","phone_number":None,"personal_email":None,"address_text":"Cairo","birth_date":None,"marital_status":None}}},
    "/employees/me":{"employee_id":2,"changed":["address_text"]},
    "/workspace/overview":{"date":"2026-12-26","active_employees":240,"away_today":2,"attendance":[
            {"work_date":"2026-12-19","people":126,"no_check_out":"33"},{"work_date":"2026-12-21","people":131,"no_check_out":"86"}],
        "departments":[{"name_en":None,"name_ar":None,"total":167},{"name_en":"Traffic","name_ar":None,"total":40}],
        "leave_days":[{"name":"Annual","days":"161.0"}],
        "pending":{"leave":3,"leave_zenhr":75,"attendance_correction":0,"overtime":0,"financial":0}},
    "/payroll/payslips":{"payslips":[{"id":19,"net_salary":"300.00"}]},
    "/payroll/payslips/19":{"payslip":{"id":19},"calculation_lines":[{"amount":"300.00"}]},
    "/financial/requests/mine":{"requests":[]},
    "/financial/requests":{"request_id":1},
    "/financial/requestable-types":{"types":[
        {"request_type":"personal_loan","direction":"loan","notes_required":0,"minimum_service_days":90,"frequency_days":0,"max_installments":12,"maximum_amount":None},
        {"request_type":"salary_advance","direction":"loan","notes_required":0,"minimum_service_days":90,"frequency_days":365,"max_installments":1,"maximum_amount":None}]},
    "/financial/requests/9":{"request":{"id":9,"request_type":"personal_loan","amount":"6000.00","currency":"EGP","status":"pending"},"loan":None,"installments":[],
        "approvals":[{"step_number":1,"approver":"Payroll","status":"pending"}]},
    "/financial/requests/9/decision":{"status":"approved"},
    "/overtime/types":{"overtime_types":[{"id":9,"name":"Test type"}]},
    "/shifts":{"shifts":[{"id":1,"name":"Morning","start_time":"09:00:00","end_time":"17:00:00","days_off":[5]}]},
    "/shifts/assignments":{"assignments":[{"id":1,"shift_id":1,"shift_name":"Morning","effective_from":"2026-01-01","effective_to":None}]},
    "/leaves/balances/7":{"balances":[{"name":"Annual","leave_year":2026,"used_days":"7.000","remaining_days":"7.000"}]},
    "/leaves/zenhr-requests/44/decision":{"status":"rejected"},
    "/attendance/corrections":{"corrections":[]},
    "/payroll/periods":{"periods":[{"id":1,"pay_year":2026,"pay_month":11,"run_id":2},{"id":2,"pay_year":2026,"pay_month":12,"run_id":None}]},
    "/payroll/runs":{"run_id":3},
    "/payroll/runs/2":{"run":{"pay_year":2026,"pay_month":11,"source_report_name":"x"},"payslips":[{"id":19,"employee_id":7,"net_salary":"300.00"}]},
    "/payroll/runs/3":{"run":{"pay_year":2026,"pay_month":12},"payslips":[]},
    "/overtime/requests":{"requests":[]},
    "/attendance":{"attendance":[]},
    "/approvals/pending":{"approvals":[{"id":6,"request_type":"leave","employee":"Test person","requested_days":"1.00","steps":2,"step_number":1,"waiting_for":"other","note_required":True},
            {"id":9,"request_type":"personal_loan","employee":"Loan person","amount":"6000.00","currency":"EGP","installment_count":12,"steps":1,"step_number":1,"waiting_for":"Payroll","note_required":False}],
        "zenhr":[{"id":"archive-44","employee_id":7,"employment_no":"007","leave_type":"Sick","starts_at":"2026-12-21","ends_at":"2026-12-21","amount":1,"unit":"days","status":"ZenHR / Pending","zenhr_status":"Pending","read_only":True}]},
    "/approvals/requests/6":{"steps":[{"approver":"other","status":"pending"},{"approver":"HR","status":"pending"}]},
    "/leaves/requests/6/decision":{"status":"pending"},
    "/approvals/cycles":{"cycles":[],"options":{"user":[{"id":4,"name":"Reviewer"}],"department":[{"id":8,"name":"Sales"}],"section":[],"location":[],"job_role":[],"employee":[],"leave_type":[]}},
}
posts = []
asked = []
failures = {}
errors = []


def handler(route):
    req = route.request
    path = urlparse(req.url).path
    if not req.url.startswith(BASE + "/"):
        return route.abort()
    if path == "/":
        return route.fulfill(content_type="text/html", body='<script src="/hr/api.js"></script><meta name="viewport" content="width=device-width"><style>body{margin:0}iframe{width:100%;height:800px;border:0}</style><iframe src="/hr/hr-dashboard.html"></iframe>')
    if path.startswith("/hr/") and ".." not in path:
        return route.fulfill(path=ROOT / path[1:])
    if path.startswith("/zenhr/api/"):
        key = path[len("/zenhr/api"):]
        if key != "/auth/login" and req.headers.get("authorization") != "Bearer " + TOKEN:
            errors.append(key)
        if req.method == "GET":
            asked.append(req.url)
        if req.method == "POST":
            posts.append((key, req.post_data_json))
            if key == "/devices":
                return route.fulfill(json={"gateway_key":"synthetic-secret","device_id":4})
        if key in failures:
            return route.fulfill(status=failures[key],json={"message":"Test refusal"})
        if key not in responses:
            errors.append(key)
        return route.fulfill(json=responses.get(key, {}))
    route.abort()


def exercise(page):
    page.set_default_timeout(3500)
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.route("**/*", handler)
    page.add_init_script("if (!localStorage.getItem('gem_hr_lang')) localStorage.setItem('gem_hr_lang','en')")
    page.goto(BASE)
    frame = page.frame_locator("iframe")

    def click(title):
        frame.get_by_role("button", name=title, exact=True).first.click()

    def fill(**values):
        for key, value in values.items():
            # Employees are chosen by name or employment number, never by internal ID.
            frame.locator("[data-person]:visible" if key == "employee_id" else f'[name="{key}"]').last.fill(value)

    def navigate(slug):
        page.locator("iframe").evaluate("(el,slug)=>el.src='/hr/'+slug+'.html'", slug)
        page.wait_for_function("(slug)=>document.querySelector('iframe').contentWindow.location.pathname.endsWith(slug+'.html')", arg=slug)

    fill(company_code="demo", username="demo", password="synthetic")
    click("Sign in")
    expect(frame.get_by_text("1 pending punches", exact=False)).to_be_visible()
    figures = frame.locator("#company")
    for shown in ("240", "Mon 21 Dec", "131 employees · 86 without a check-out", "78", "Traffic", "Not recorded", "161"):
        expect(figures).to_contain_text(shown)
    expect(figures.locator(".cols>div")).to_have_count(3)
    figures.locator(".cols>div").first.click()
    expect(figures.locator(".readout")).to_contain_text("126 employees")
    # An employee edits only personal fields, and an emptied box is cleared.
    click("My details")
    click("Edit my details")
    expect(frame.locator("dialog [name=hire_date]")).to_have_count(0)
    fill(mobile_number="call me")
    click("Save")
    expect(frame.locator("dialog [role=alert]")).to_contain_text("Use digits")
    fill(mobile_number="01007654321", address_text="")
    click("Save")
    expect(frame.locator("dialog")).to_have_count(0)
    assert posts[-1] == ("/employees/me", {"first_name_ar":"", "last_name_ar":"", "first_name_en":"Own", "last_name_en":"Record",
        "mobile_number":"01007654321", "phone_number":"", "personal_email":"", "address_text":"", "birth_date":"", "marital_status":""})
    # The page also works with an HR service that has no company figures yet.
    failures["/workspace/overview"] = 404
    navigate("hr-dashboard")
    expect(frame.get_by_text("1 pending punches", exact=False)).to_be_visible()
    expect(figures).to_be_empty()
    del failures["/workspace/overview"]
    click("ZKTeco devices")
    expect(frame.get_by_text("<b>Test</b>")).to_be_visible()
    click("Register device")
    fill(serial_no="TEST2", label="Test 2", branch_name="Office")
    click("Save")
    expect(frame.locator(".secret")).to_have_text("synthetic-secret")
    click("Close")
    expect(frame.locator(".secret")).to_have_count(0)
    frame.locator("tbody").get_by_role("button", name="PIN mappings").click()
    click("Map PIN to employee")
    fill(device_pin="002", employee_id="007", effective_from="2026-04-01")
    click("Save")
    expect(frame.locator("dialog")).to_have_count(0)
    assert posts[-1] == ("/devices/3/mappings", {"device_pin":"002", "employee_id":7, "effective_from":"2026-04-01"})
    click("Punch inbox")
    click("Preview")
    fill(work_date="2026-04-01")
    frame.locator("dialog button[type=submit]").click()
    expect(frame.get_by_text("450", exact=False)).to_be_visible()
    assert posts[-1][1]["mode"] == "preview"
    failures["/devices/reconcile"] = 409
    click("Apply attendance")
    expect(frame.locator("dialog [role=alert]")).to_have_text("Test refusal")
    click("Close")
    del failures["/devices/reconcile"]
    click("Preview")
    fill(work_date="2026-04-01")
    frame.locator("dialog button[type=submit]").click()
    click("Apply attendance")
    expect(frame.locator("dialog")).to_have_count(0)
    assert posts[-1][1] == {"employee_id":7, "work_date":"2026-04-01", "mode":"apply", "preview_sha256":"abc"}
    navigate("hr-leaves")
    # Each phone card names its values and nothing runs off the side.
    expect(frame.locator("tbody td[data-label]").first).to_be_visible()
    assert frame.locator("html").evaluate("e=>e.scrollWidth<=e.clientWidth")
    # HR sees who asked, not an internal number.
    expect(frame.locator("tbody tr").first).to_contain_text("Mona Sample")
    expect(frame.locator("thead")).not_to_contain_text("No.")
    click("Request days")
    fill(starts_at="2026-04-01T09:00", ends_at="2026-04-01T17:00", requested_days="1", reason="test")
    click("Submit request")
    expect(frame.locator("dialog")).to_have_count(0)
    assert posts[-1][1]["leave_type_id"] == 3
    click("Approve")
    click("Confirm")
    expect(frame.locator("dialog")).to_have_count(0)
    assert posts[-1] == ("/leaves/requests/5/decision", {"decision":"approve"})
    navigate("hr-approvals")
    frame.locator("tr", has_text="Test person").get_by_role("button", name="Approve").click()
    expect(frame.locator(".steps li")).to_have_count(2)
    fill(note="Approver is away")
    frame.locator("dialog button[type=submit]").click()
    expect(frame.locator("dialog")).to_have_count(0)
    assert posts[-1] == ("/leaves/requests/6/decision", {"note":"Approver is away", "decision":"approve"})
    navigate("hr-cycles")
    click("New cycle")
    fill(name="Sales leave")
    frame.locator("[name=step1]").select_option("u4")
    frame.get_by_text("Department", exact=False).first.click()
    frame.get_by_label("Sales", exact=True).check()
    click("Save")
    expect(frame.locator("dialog")).to_have_count(0)
    assert posts[-1] == ("/approvals/cycles", {"name":"Sales leave", "request_type":"leave", "priority":100, "is_active":False,
        "steps":[{"approver_kind":"manager", "approver_user_id":None, "skip_after_days":None},
                 {"approver_kind":"user", "approver_user_id":4, "skip_after_days":None}],
        "scopes":[{"kind":"department", "id":8}]})
    navigate("hr-employees")
    frame.locator("tbody tr", has_text="Mona").get_by_role("button", name="Employee profile").click()
    profile = frame.locator("#results")
    for shown in ("Accountant", "Finance", "09:00 – 17:00", "Annual", "7 days left"):
        expect(profile).to_contain_text(shown)
    for hidden in ("31", "32", "33", "Project"):
        expect(profile.locator("dl").first).not_to_contain_text(hidden)
    navigate("hr-attendance")
    expect(frame.get_by_text("No records found")).to_be_visible()
    responses["/attendance"]["attendance"] = [
        {"id":2, "work_date":"2099-01-01", "first_in":"2099-01-01T09:00:00", "last_out":None},
        {"id":1, "work_date":"2026-04-02", "first_in":"2026-04-02T09:00:00", "last_out":None}]
    navigate("hr-attendance")
    expect(frame.locator("thead")).to_contain_text("Last out")
    expect(frame.get_by_text("No check-out recorded")).to_have_count(1)
    expect(frame.locator("tbody tr").nth(1)).to_contain_text("No check-out recorded")
    page.evaluate("localStorage.setItem('gem_hr_lang','ar')")
    navigate("hr-attendance")
    expect(frame.locator("thead")).to_contain_text("الانصراف")
    expect(frame.get_by_text("لم يُسجَّل انصراف")).to_have_count(1)
    page.evaluate("localStorage.setItem('gem_hr_lang','en')")
    responses["/attendance"]["attendance"] = []
    # A request still pending in ZenHR is decided here without leaving Approvals.
    navigate("hr-approvals")
    zenhr = frame.locator("tbody tr", has_text="Sick")
    zenhr.get_by_role("button", name="Reject").click()
    expect(frame.locator("dialog")).to_contain_text("It is not sent to ZenHR")
    frame.locator("dialog button[type=submit]").click()
    expect(frame.locator("dialog")).to_have_count(0)
    assert posts[-1] == ("/leaves/zenhr-requests/44/decision", {"decision":"reject"})
    before = frame.locator("nav button").all_inner_texts()
    click("Corrections")
    expect(frame.locator("h1")).to_have_text("Corrections")
    assert frame.locator("nav button").all_inner_texts() == before
    failures["/approvals/pending"] = 404
    click("Waiting for my approval")
    expect(frame.locator("main")).to_contain_text("needs the HR service update")
    del failures["/approvals/pending"]
    # An existing draft is opened. Only a period without one offers to create it.
    navigate("finance-payroll")
    click("Create draft")
    click("Confirm")
    expect(frame.locator("main")).to_contain_text("12/2026")
    assert posts[-1] == ("/payroll/runs", {"period_id":2})
    click("Payroll periods")
    click("Open draft")
    expect(frame.locator("tbody tr")).to_contain_text("Mona Sample")
    navigate("finance-payslips")
    click("Details")
    expect(frame.locator("dialog")).to_contain_text("300.00")
    click("Close")
    navigate("finance-financial")
    click("My financial requests")
    click("Request an advance")
    expect(frame.locator("dialog")).to_contain_text("Once every 365 days")
    expect(frame.locator("dialog [name=installment_count]")).to_have_count(0)
    fill(amount="50.00", first_installment_date="2026-04-01")
    click("Submit request")
    expect(frame.locator("dialog")).to_have_count(0)
    assert posts[-1] == ("/financial/requests", {"installment_count":1, "amount":"50.00", "first_installment_date":"2026-04-01", "request_type":"salary_advance"})
    click("Claim an expense")
    expect(frame.locator("[role=alert]").first).to_contain_text("does not offer")
    navigate("hr-approvals")
    loan = frame.locator("tr", has_text="Loan person")
    expect(loan).to_contain_text("6,000.00 EGP · 12 installments")
    loan.get_by_role("button", name="Approve").click()
    expect(frame.locator("dialog")).to_contain_text("Approval steps")
    frame.locator("dialog").get_by_role("button", name="Approve").click()
    expect(frame.locator("dialog")).to_have_count(0)
    assert posts[-1] == ("/financial/requests/9/decision", {"decision":"approved"})
    navigate("finance-financial")
    click("My financial requests")
    click("Request a loan")
    fill(amount="100.00", installment_count="2", first_installment_date="2026-04-01", notes="test")
    click("Submit request")
    expect(frame.locator("dialog")).to_have_count(0)
    assert posts[-1][1]["installment_count"] == 2
    navigate("finance-overtime")
    click("Request overtime")
    fill(starts_at="2026-04-01T17:00", ends_at="2026-04-01T18:00", reason="test")
    click("Submit request")
    expect(frame.locator("dialog")).to_have_count(0)
    assert posts[-1][1]["overtime_type_id"] == 9
    failures["/employees"] = 401
    navigate("hr-employees")
    expect(frame.locator("[name=password]")).to_be_visible()
    del failures["/employees"]
    fill(company_code="demo", username="demo", password="synthetic")
    click("Sign in")
    row = frame.locator("tbody tr").first
    expect(row.locator("td").first).to_have_text("Mona Sample")
    expect(row).to_contain_text("Tarek Example · 10")
    for text, count in (("tarek", 1), ("منى", 1), ("10", 1), ("nobody", 0), ("", 2)):
        fill(search=text)
        click("Show")
        expect(frame.locator("tbody tr")).to_have_count(count)
    navigate("hr-attendance")
    expect(frame.get_by_text("No records found")).to_be_visible()
    calls = len(asked)
    fill(employee_id="Tarek")
    click("Show")
    assert len(asked) == calls and frame.locator("[data-person]:invalid").count() == 1
    fill(employee_id="Tarek Example")
    click("Show")
    expect(frame.locator("[data-person]")).to_have_value("Tarek Example · 10")
    assert "employee_id=8" in asked[-1], asked[-1]
    responses["/auth/me"]["permissions"] = ["attendance.read"]
    navigate("hr-devices")
    expect(frame.get_by_text("Your account cannot access this section.")).to_be_visible()
    click("Sign out")
    expect(frame.locator("[name=password]")).to_be_visible()
    page.evaluate("localStorage.setItem('gem_hr_lang','ar')")
    page.frames[1].evaluate("localStorage.setItem('gem_hr_lang','ar');location.reload()")
    expect(frame.locator("html")).to_have_attribute("dir","rtl")
    expect(frame.get_by_role("button",name="دخول")).to_be_visible()
    assert not errors, errors
    assert not any(x in page.evaluate("JSON.stringify([localStorage,sessionStorage])") for x in [TOKEN,"synthetic-secret"])


if __name__ == "__main__":
    with sync_playwright() as p:
        options = {} if os.getenv("PLAYWRIGHT_BROWSERS_PATH") or Path(p.chromium.executable_path).exists() else {"channel":"msedge"}
        browser = p.chromium.launch(**options)
        exercise(browser.new_page(viewport={"width":390,"height":844}))
        browser.close()
        print("HR offline workflow checks passed")
