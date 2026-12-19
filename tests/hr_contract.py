"""Real Flask and MariaDB tests in the disposable local environment."""
from pathlib import Path
import sys
from local_hr import ROOT, local_service


def check(app, password):
    from hr_workspace import FIELDS
    from db import fetch_one
    client = app.test_client()
    tokens = {}

    def call(role, path, data=None, expected=None):
        if role not in tokens:
            login = client.post('/api/auth/login', json=dict(company_code='CRISTAL', username=role, password=password))
            assert login.status_code == 200, (role, login.status_code)
            tokens[role] = login.json['access_token']
        response = client.open('/api/'+path, method='POST' if data is not None else 'GET',
                               json=data, headers={'Authorization':'Bearer '+tokens[role]})
        assert response.status_code in (expected or [200, 201]), (role, path, response.status_code, response.json)
        return response.json

    hr, pay, emp = 'hr_admin', 'payroll_admin', 'employee'
    with app.app_context():
        foreign = fetch_one("SELECT id FROM employees WHERE employment_no='OTHER'")['id']
    profile = dict(first_name_en='Local', last_name_en='Hire', employment_no='0009', hire_date='2026-01-01')
    call(emp,'workspace/employees',profile,[403])
    eid = call(hr,'workspace/employees',profile)['employee_id']
    call(hr,'workspace/employees',profile,[409])
    call(hr,f'workspace/employees/{foreign}',profile,[404])
    call(hr,f'workspace/employees/{eid}',dict(profile, last_name_en='Changed'))
    assert call(hr,f'employees/{eid}')['employee']['last_name_en']=='Changed'
    base = dict(employee_id=3, amount='120.00', ends_on='2026-04-15', project_code='P1',
                content='Synthetic text', quantity='10.00')
    for kind, fields in FIELDS.items():
        role = pay if kind in ('parttime','nonpayroll','allocations','reserves','timeline') else hr
        path = 'workspace/records/'+kind
        payload = {key:base[key] for key in fields.split()}
        payload.update(title='Example', starts_on='2026-04-01', reference_code='0002')
        call(emp,path,payload,[403])
        if 'employee_id' in payload:
            call(role,path,dict(payload,employee_id=foreign),[404])
        rid = call(role,path,payload)['id']
        if kind == 'categories':
            base['parent_id'] = rid
        call(role,path,payload,[409])
        decision = dict(review_note='Checked locally',decision='approved')
        endpoint = f'{path}/{rid}/decision'
        call(role,endpoint,decision,[403])
        call(role+'_review',endpoint,decision)
        call(role+'_review',endpoint,decision,[409])
        assert call(role,path)['records'][0]['state']=='approved'
    assert len(call(emp,'workspace/records/letters')['records']) == 1
    assert not call(hr,'workspace/records/letters')['records']
    for report in ('reserved','comparison','costs','summary','movements'):
        path='workspace/reports/'+report+'?from=2026-04-01&to=2026-04-30'
        call(emp,path,expected=[403])
        assert call(hr if report=='movements' else pay,path)['records']
    package=dict(employee_id=3,effective_from='2026-01-01',package_type='gross',basic_salary='6000',
                 entitled_overtime=False,taxable=False,social_insurance_salary='0',currency='EGP',
                 personal_exemption=False,family_exemption=False,is_resident=True,salary_count=12)
    call(pay,'payroll/salary-packages',package)
    for report in ('insurance','ratio'):
        path=f'workspace/reports/{report}?date=2026-04-01&benchmark=6000&currency=EGP'
        assert call(pay,path)['records']
    period=call(pay,'payroll/periods',dict(year=2026,month=4))
    run=call(pay,'payroll/runs',dict(period_id=period['period_id']))['run_id']
    prefix=f'payroll/runs/{run}/'
    call(pay,prefix+'calculate',dict(employee_ids=[3]),[409])
    policy=call(pay,'payroll/policies',dict(policy_name='Test',version_number=1,effective_from='2026-01-01',
                monthly_hours=240,monthly_salary_days=30,overtime_divisor_hours=240))['policy_id']
    call(pay,f'payroll/policies/{policy}/activate',dict(effective_from='2026-01-01'))
    call(pay,prefix+'policy-snapshot',dict(policy_id=policy))
    assert call(pay,prefix+'calculate',dict(employee_ids=[3]))['status']=='draft'
    for report in ('bank','settlement'):
        path=f'workspace/reports/{report}?run_id={run}'
        call(hr,path,expected=[403])
        row=call(pay,path)['records'][0]
        assert row['run_status']=='draft' and 'account_number' not in row
    assert call(pay,'workspace/reports/runs')['records'][0]['status']=='draft'
    print('Passed record workflows, duplicate/tenant/role checks, policy snapshot, draft payroll and reports')


if __name__ == '__main__':
    with local_service(ROOT.parent/'Zen-Hr-backend', Path(sys.argv[1]), upgrade=True) as (server,password):
        check(server.local_app,password)
