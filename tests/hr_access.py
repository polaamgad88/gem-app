"""Browser acceptance of the loopback connector with both sibling checkouts."""
from pathlib import Path
import logging
import subprocess
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright, expect
from local_hr import ROOT, HOST, local_service


def exercise(browser, url, password):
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
    expect(operator.locator('#issuer')).to_contain_text('3 employees · 2 available')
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
                    exercise(pw.chromium.launch(),f'http://{HOST}:{http.server_port}/',http.operator_password)
                finally:
                    http.shutdown()
                    thread.join()
        finally:
            proc.terminate()
            proc.wait()
    print('GEM route and HR account management acceptance passed')
