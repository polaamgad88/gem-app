// Keep navigation in sync with the effective HR grants. API checks remain authoritative.
(() => {
  const api=window.GemHR;
  if (!api?.sso) return;
  const choice=document.querySelector('[data-workspace="hr"]');
  const nav=document.getElementById('ws-hr-nav');
  const links=Array.from(nav.querySelectorAll('a[data-page]'));
  const frame=document.getElementById('main-frame');
  const rules={
    'employees.read':'hr-profile report-leave-balances',
    'attendance.read':'hr-attendance hr-shifts time-logs time-missing time-shifts time-transactions',
    'attendance.manage':'hr-devices time-locations time-suggestions report-disciplinary',
    'leave.request':'hr-leaves time-leaves',
    'leave.approve':'hr-approvals hr-leaves time-leaves time-adjustments time-carryover report-leave-movements workflow-tasks',
    'overtime.request':'finance-overtime',
    'overtime.approve':'finance-overtime workflow-tasks',
    'employees.write':'hr-employees time-imports finance-flights finance-trips workflow-documents workflow-official workflow-templates workflow-categories workflow-feedback report-competencies report-flight-movements',
    'payroll.read_own':'finance-payslips finance-advances finance-expenses report-misc-requests',
    'payroll.read_all':'finance-financial finance-advances finance-payslips finance-expenses report-advances report-misc-requests report-payroll report-salary-packages workflow-tasks',
    'payroll.manage':'finance-payroll time-suggestions time-imports finance-parttime finance-reserves finance-allocations finance-cost-reports finance-project-timeline finance-timeline-comparison finance-project-summary report-disciplinary report-financial-movements report-salary-settlement report-reserved-cost report-bank-export report-bank-nonpayroll report-competitive-ratio report-social-insurance-2',
    'reports.read':'hr-employees report-custom report-employee-info report-headcount report-attendance-cumulative report-employee-attendance report-daily-worksheets report-monthly-worksheets report-termination'
  };
  let last, generation=0;
  const panel=document.getElementById('hr-availability');
  const setup=panel.querySelector('a'), retry=panel.querySelector('button');
  function showStatus(status) {
    const ar=localStorage.getItem('gem_hr_lang')==='ar';
    const t=(en,arabic)=>ar?arabic:en;
    panel.dir=ar?'rtl':'ltr';
    panel.hidden=false;
    const admin=['1','true'].includes(localStorage.getItem('is_admin'));
    const denied=status===403;
    setup.hidden=!(denied && admin);
    setup.textContent=t('HR administrator setup ↗','إعداد حسابات الموارد البشرية ↗');
    retry.hidden=denied || status===401;
    retry.textContent=t('Check again','إعادة المحاولة');
    panel.querySelector('[role=status]').textContent=denied
      ? t('No active HR access. Ask an HR administrator to check your employee link and roles.',
          'لا توجد صلاحيات نشطة. اطلب من مسؤول الموارد البشرية مراجعة ربط حسابك وصلاحياتك.')
      : status===401 ? t('Sign in to GEM again.','سجّل الدخول إلى GEM مرة أخرى.')
      : t('Could not reach HR. Check the server and try again.','تعذر الاتصال بالموارد البشرية. تحقق من الخادم وأعد المحاولة.');
  }
  retry.onclick=refresh;
  function apply(me,status) {
    const grants=new Set(me?.permissions||[]);
    const pages=new Set();
    if (grants.size) {
      pages.add('hr-dashboard');
      if (me.employee_id) pages.add('workflow-letters');
      if (me.roles.includes('system_admin') && grants.has('users.manage') && grants.has('roles.manage')) pages.add('hr-access');
      if (me.roles.some(role=>['hr_admin','system_admin'].includes(role))) for(const name of ['hr-cycles','hr-leave-rules']) pages.add(name);
      if (me.approver) pages.add('hr-approvals');
      for(const [permission,names] of Object.entries(rules))
        if(grants.has(permission)) for(const name of names.split(' ')) pages.add(name);
    }
    choice.hidden=!pages.size;
    if(pages.size) panel.hidden=true;
    else showStatus(me ? 403 : status);
    for(const a of links) {
      const name=a.dataset.page.replace(/\.html$/,'');
      a.toggleAttribute('data-denied',!pages.has(name) || api.parked.includes(name));
    }
    nav.dispatchEvent(new Event('hr-grants'));
    const signature=JSON.stringify([me?.user_id,me?.roles,me?.permissions,me?.employee_id]);
    const changed=last!==undefined && signature!==last;
    last=signature;
    if (!nav.hidden && !pages.size) {
      document.querySelector('[data-workspace="operations"]').click();
    } else if (!nav.hidden && changed) {
      const name=frame.getAttribute('src')?.split('/').pop().split('.')[0];
      if(pages.has(name)) frame.src=frame.src;
      else nav.querySelector('[data-page="hr-dashboard.html"]').click();
    }
  }
  async function refresh() {
    const seq=++generation;
    let me=null, status=401;
    try { if(api.signedIn()) me=await api.request('/auth/me'); }
    catch(error) { status=error.status || 503; }
    // A chosen approver may hold no approval grant. Show the page while something waits.
    if(me?.permissions?.length && !me.permissions.includes('leave.approve')) {
      try { me.approver=(await api.request('/approvals/pending')).approvals.length>0; } catch { me.approver=false; }
    }
    if(seq===generation) apply(me,status);
  }
  choice.hidden=true;
  links.forEach(a=>a.setAttribute('data-denied',''));
  document.getElementById('ws-trigger').addEventListener('click',refresh);
  window.addEventListener('focus',refresh);
  window.addEventListener('storage',event=>{
    if(event.key==='access_token'||event.key===null){ apply(null); refresh(); }
  });
  setInterval(()=>{if(!document.hidden && !nav.hidden)refresh();},60000);
  refresh();
})();
