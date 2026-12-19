"""Browser acceptance of the loopback connector with both sibling checkouts."""
from pathlib import Path
import logging
import subprocess
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright, expect
from local_hr import ROOT, HOST, local_service


def exercise(browser, url, password, http):
    context=browser.new_context()
    page=context.new_page()
    page.set_default_timeout(6000)
    context.add_init_script("localStorage.setItem('gem_hr_lang','en')")
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(url)
    page.locator('[name=username]').fill('reviewer')
    page.locator('[name=password]').fill('test-only')
    page.locator('button[type=submit]').click()
    page.wait_for_url("**/index.html")
    token = page.evaluate("localStorage.getItem('access_token')")
    auth={"Authorization":"GemSession "+token}
    endpoint=url+"zenhr/api/auth/"
    assert page.request.get(endpoint+"access",headers=auth).status==403
    operator=page.context.new_page()
    operator.set_default_timeout(6500)
    operator.on("pageerror",lambda e:errors.append(str(e)))
    operator.on("dialog",lambda d:d.accept())
    operator.goto(url+"hr/hr-access.html")
    for key,value in dict(company_code='CRISTAL',username='sandbox_operator',password=password).items():
        operator.locator('[name='+key+']').fill(value)
    operator.locator('#enter').click()
    expect(operator.locator('#issuer')).to_contain_text('3 employees · 164 available')
    operator.locator('#employee').select_option('1')
    operator.locator('#gem').select_option('71')
    operator.locator('[value=system_admin]').check()

    def save(message='HR access updated'):
        operator.locator('#evidence').fill('Synthetic review 001')
        with operator.expect_response(lambda r:r.url.endswith('/auth/access') and r.request.method=='POST'):
            operator.locator('#save').click()
        expect(operator.locator('#notice')).to_have_text(message)

    save()
    assert page.request.get(endpoint+'me',headers=auth).json()['roles']==['system_admin']
    assert page.request.get(endpoint+'roles',headers=auth).status==403
    page.locator('#ws-trigger').click()
    page.locator('[data-workspace=hr]').click()
    page.locator('[data-page="hr-access.html"]').click()
    frame=page.frame_locator('#main-frame')
    expect(frame.locator('#issuer')).to_contain_text('3 employees')
    frame.locator('#employee').select_option('1')
    expect(frame.locator('#edit')).to_be_hidden()
    data=page.request.get(endpoint+'access',headers=auth).json()['employees'][0]
    payload={**data,'action':'disable','evidence':'Attempt self update'}
    assert page.request.post(endpoint+'access',headers=auth,data=payload).status==403
    assert page.request.post(endpoint+'access',headers=auth,data=dict(payload,employee_id=4,gem_user_id=72)).status==404
    operator.locator('#employee').select_option('2')
    operator.locator('#gem').select_option('71')
    operator.locator('[value=employee]').check()
    save('One of these accounts is already linked')
    operator.locator('#refresh').click()
    expect(operator.locator('#notice')).to_have_text('')
    operator.locator('#employee').select_option('1')
    # A bad second pair must roll back the first.
    state=page.request.get(endpoint+'access',headers=auth).json()
    bad=dict(action='batch',evidence='Test batch',company_id=state['company_id'],provider=state['provider'],
             pairs=[dict(employee_id=2,employment_no='002',gem_user_id=72),
                    dict(employee_id=3,employment_no='wrong',gem_user_id=73)])
    assert page.request.post(endpoint+'access',headers=auth,data=bad).status==409
    from db import execute, commit
    with http.local_app.app_context():
        execute("UPDATE employees SET user_email='staff@example.invalid' WHERE id=2")
        execute("UPDATE employees SET user_email='lead@example.invalid' WHERE id=3")
        for n in range(1000,1161):
            execute("""INSERT INTO employees(company_id,employment_no,first_name_en,employee_status,hire_date,user_email)
                       VALUES(%s,%s,%s,'active','2025-01-01',%s)""",
                    (state['company_id'],str(n),f'Sample {n}',f'test{n}@example.invalid'))
        commit()
    operator.locator('#refresh').click()
    expect(operator.locator('#issuer')).to_contain_text('164 employees')
    operator.locator('#batchTitle').click()
    expect(operator.locator('#review input')).to_have_count(163)
    expect(operator.locator('#applyBatch')).to_be_disabled()
    operator.locator('#pairs').fill('002,72\n003,72')
    expect(operator.locator('#review input')).to_have_count(0)
    operator.locator('#pairs').fill('002,72\n003,73')
    expect(operator.locator('#review input')).to_have_count(2)
    operator.locator('#pairs').fill('')
    operator.locator('#selectAll').check()
    operator.locator('#batchEvidence').fill('Test signup')
    operator.locator('#applyBatch').click()
    expect(operator.locator('#notice')).to_have_text('Accounts linked · 163',timeout=30000)
    rows=page.request.get(endpoint+'access',headers=auth).json()['employees']
    assert sum(bool(e['automatic_roles']) and e['roles']=='employee' for e in rows)==163
    assert rows[0]['roles']=='system_admin'

    def check_access(name,role):
        c=browser.new_context()
        p=c.new_page()
        p.set_default_timeout(8500)
        p.goto(url)
        p.locator('[name=username]').fill(name)
        p.locator('[name=password]').fill('test-only')
        p.locator('button[type=submit]').click()
        p.wait_for_url('**/index.html')
        headers={'Authorization':'GemSession '+p.evaluate("localStorage.getItem('access_token')")}
        assert p.request.get(endpoint+'me',headers=headers).json()['roles']==[role]
        assert p.request.get(endpoint+'access',headers=headers).status==403
        assert p.request.get(url+'zenhr/api/payroll/periods',headers=headers).status==403
        p.locator('#ws-trigger').click()
        p.locator('[data-workspace=hr]').click()
        expect(p.locator('[data-page="hr-profile.html"]')).to_be_visible()
        expect(p.locator('[data-page="hr-access.html"]')).to_be_hidden()
        expect(p.locator('[data-page="finance-payroll.html"]')).to_be_hidden()
        expect(p.locator('[data-page="hr-approvals.html"]')).to_have_count(1)
        assert p.locator('[data-page="hr-approvals.html"]').is_visible()==(role=='manager')
        p.locator('#gem-hr-nav-search-input').fill('Payroll')
        expect(p.locator('[data-page="finance-payroll.html"]')).to_be_hidden()
        c.close()

    check_access('staff','employee')
    check_access('lead','employee')
    with http.local_app.app_context():
        execute("UPDATE employees SET manager_id=3 WHERE id=2",())
        commit()
    check_access('lead','manager')
    operator.locator('#employee').select_option('3')
    operator.locator('#action').select_option('roles')
    save()
    check_access('lead','employee')
    operator.locator('#action').select_option('automatic')
    save()
    check_access('lead','manager')
    with http.local_app.app_context():
        execute("UPDATE employees SET manager_id=NULL WHERE id=2",())
        commit()
    check_access('lead','employee')
    operator.locator('#employee').select_option('1')
    for action in ['disable','enable','roles','unlink']:
        operator.locator('#action').select_option(action)
        if action=='roles':
            operator.locator('[value=system_admin]').uncheck()
            operator.locator('[value=employee]').check()
        save()
        me=page.request.get(endpoint+'me',headers=auth)
        assert me.status==(403 if action in ('disable','unlink') else 200)
        if action=='roles':
            assert me.json()['roles']==['employee']
            assert page.request.get(endpoint+'access',headers=auth).status==403
    assert page.request.get(url+'api/logout',headers={'Authorization':'Bearer '+token}).ok
    assert page.request.get(endpoint+'me',headers=auth).status==401
    assert not errors,errors
    browser.close()


if __name__=='__main__':
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    with TemporaryDirectory() as temp, sync_playwright() as pw:
        proc=subprocess.Popen([sys.executable,'-B',str(ROOT/'tests/operations_test_server.py')],
                              cwd=temp,stdout=subprocess.PIPE,text=True)
        try:
            port=int(proc.stdout.readline())
            with local_service(ROOT.parent/'Zen-Hr-backend',Path(sys.argv[1]),single_login=True,
                               operations_port=port) as (http,password):
                thread=Thread(target=http.serve_forever,daemon=True)
                thread.start()
                try:
                    exercise(pw.chromium.launch(),f'http://{HOST}:{http.server_port}/',http.operator_password,http)
                finally:
                    http.shutdown()
                    thread.join()
        finally:
            proc.terminate()
            proc.wait()
    print('GEM route and HR account management acceptance passed')
