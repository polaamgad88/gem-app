"""Browser and HTTP tests with a temporary local GEM identity and real HR DB."""
import logging
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright, expect
from local_hr import ROOT, HOST, local_service


def exercise(browser, url, password, restart):
    page = browser.new_page()
    errors = []
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.set_default_timeout(9000)
    page.add_init_script("localStorage.setItem('gem_hr_lang','en')")
    frame = page.frame_locator("#main-frame")

    def login(username):
        page.goto(url)
        page.locator('[name=username]').fill(username)
        page.locator('[name=password]').fill(password)
        page.locator('button[type=submit]').click()
        page.wait_for_url("**/index.html")
        page.locator("#ws-trigger").click()
        if username == 'unlinked':
            expect(page.locator('[data-workspace=hr]')).to_be_hidden()
            return
        page.locator('[data-workspace=hr]').click()
        expect(frame.locator('[name=password]')).to_have_count(0)

    login("hr_admin")
    expect(frame.locator("header b")).to_have_text("hr_admin")
    page.locator('[data-page="hr-employees.html"]').click()
    expect(frame.locator("tbody")).to_contain_text("003")
    if not restart:
        frame.get_by_role("button",name="Add employee").click()
        for key,value in dict(employment_no="099",first_name_en="Local",last_name_en="Persist",hire_date="2026-01-01").items():
            frame.locator(f'[name="{key}"]').fill(value)
        frame.get_by_role("button",name="Review",exact=True).click()
        frame.get_by_role("button",name="Confirm",exact=True).click()
    expect(frame.locator("tbody")).to_contain_text("099")
    page.reload()
    expect(frame.locator("tbody")).to_contain_text("099")
    token = page.evaluate("localStorage.getItem('access_token')")
    headers = {"Authorization":"GemSession "+token}
    endpoint = url+"zenhr/api/auth/me"
    assert page.request.get(endpoint,headers=headers).status == 200
    assert page.request.get(endpoint,headers={"Authorization":"GemSession "+token+"abc"}).status==401
    assert page.request.get(url+"zenhr/api/payroll/periods",headers=headers).status==403
    page.locator("#logout-btn").click()
    page.wait_for_url("**/login.html")
    assert page.request.get(endpoint,headers=headers).status==401
    login("unlinked")
    denied=page.evaluate("localStorage.getItem('access_token')")
    assert page.request.get(endpoint,headers={"Authorization":"GemSession "+denied}).status==403
    expect(page.locator('[data-workspace=hr]')).to_be_hidden()
    panel=page.locator('#hr-availability')
    expect(panel).to_be_visible()
    expect(panel).to_contain_text("No active HR access")
    expect(panel.locator('a')).to_have_attribute('href','./hr/hr-access.html')
    expect(panel.locator('a')).to_be_visible()
    page.route('**/zenhr/api/auth/me',lambda route: route.fulfill(status=503,json={'message':'Offline'}))
    page.locator('#ws-trigger').click()
    page.locator('#ws-trigger').click()
    expect(panel).to_contain_text("Could not reach HR")
    expect(panel.locator('a')).to_be_hidden()
    page.unroute('**/zenhr/api/auth/me')
    panel.locator('button').click()
    expect(panel).to_contain_text("No active HR access")
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    with TemporaryDirectory() as folder, sync_playwright() as p:
        browser = p.chromium.launch()
        for restart in (False,True):
            with local_service(ROOT.parent/"Zen-Hr-backend",Path(sys.argv[1]),
                               single_login=True,profile=Path(folder)) as (server,password):
                thread=Thread(target=server.serve_forever,daemon=True)
                thread.start()
                try:
                    exercise(browser,f"http://{HOST}:{server.server_port}/",password,restart)
                finally:
                    server.shutdown()
                    thread.join()
        browser.close()
        print("SSO passed: one GEM login, HR navigation, reload, tamper denial, role isolation, logout, unlinked admin, database restart")
