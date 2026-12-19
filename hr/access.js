(() => {
  'use strict';
  const api = window.GemHR;
  const $ = id => document.getElementById(id);
  const ar = localStorage.getItem('gem_hr_lang') !== 'en';
  const t = (en, arabic) => ar ? arabic : en;
  document.documentElement.lang = ar ? 'ar' : 'en';
  document.documentElement.dir = ar ? 'rtl' : 'ltr';
  document.documentElement.classList.toggle('dark', (api ? parent : window).document.body.classList.contains('dark-mode'));
  const labels = {
    title:t('HR user management','إدارة مستخدمي الموارد البشرية'),
    lang:ar ? 'English' : 'العربية', exit:t('Sign out','خروج'),
    operator:t('Independent HR administrator','مسؤول نظام الموارد البشرية المستقل'),
    company:t('Company code','رمز الشركة'), username:t('HR username','اسم مستخدم الموارد البشرية'),
    password:t('HR password','كلمة المرور'), enter:t('Sign in','تسجيل الدخول'),
    directory:t('Employee accounts','حسابات الموظفين'), filter:t('Find by name, number or GEM ID','بحث بالاسم أو الرقم أو معرّف GEM'),
    person:t('HR employee','الموظف'), refresh:t('Refresh accounts','تحديث الحسابات'),
    settings:t('Manage access','إدارة الصلاحيات'), operation:t('Action','الإجراء'),
    identity:t('GEM account','حساب GEM'), roleTitle:t('HR roles','الأدوار'),
    reference:t('Review reference (5–250 characters)','مرجع المراجعة (٥–٢٥٠ حرفًا)'),
    save:t('Review changes','مراجعة التغييرات')
  };
  for (const [id,label] of Object.entries(labels)) $(id).textContent = label;
  const actions = {automatic:t('Restore automatic roles','استعادة الأدوار التلقائية'),link:t('Link account','ربط الحساب'), unlink:t('Unlink account','إلغاء الربط'),
    enable:t('Enable HR access','تفعيل الوصول'), disable:t('Disable HR access','تعطيل الوصول'),
    roles:t('Change roles','تعديل الأدوار')};
  const roles = {employee:t('Employee','موظف'), manager:t('Manager','مدير'), hr_admin:t('HR administrator','مسؤول موارد بشرية'),
    payroll_admin:t('Payroll administrator','مسؤول رواتب'), system_admin:t('System administrator · full access','مسؤول النظام · جميع الصلاحيات')};
  function notice(text, error=false) {
    $('notice').textContent = text;
    $('notice').classList.toggle('error',error);
    if (text) window.scrollTo(0,0);
  }
  $('lang').onclick = () => {localStorage.setItem('gem_hr_lang', ar?'en':'ar');location.reload();};
  if (!api) return notice(t('Open this page through the HR server.','افتح الصفحة من خادم الموارد البشرية.'),true);
  let state, users, row;
  const employeeLabel = e => [e.employment_no,e.employee_name,e.login,e.gem_user_id && 'GEM #'+e.gem_user_id].filter(Boolean).join(' · ');
  const gemLabel = u => u.username+' · GEM #'+u.user_id;
  function renderAction() {
    const link = $('action').value === 'link';
    $('gem').replaceChildren();
    if (link) {
      $('gem').add(new Option(t('Choose a verified account','اختر حسابًا تم التحقق منه'),''));
      for (const u of users) $('gem').add(new Option(gemLabel(u),u.user_id));
    } else {
      const match = users.find(u=>u.user_id===row.gem_user_id);
      $('gem').add(new Option(match?gemLabel(match):'GEM #'+row.gem_user_id,row.gem_user_id));
    }
    $('gem').disabled = !link;
    $('help').textContent = link && !users.length ?
      t('Sign in to GEM as an administrator in another tab, then refresh accounts.','سجّل الدخول إلى GEM كمسؤول في تبويب آخر ثم حدّث الحسابات.') :
      t('Verify both identities. Linking disables the HR password. Unlinking leaves it disabled.','تحقق من الهويتين. الربط يعطّل كلمة مرور الموارد البشرية وإلغاء الربط لا يعيدها.');
    $('choices').hidden = !($('action').value === 'roles' || (link && !row.user_id));
    $('roleTitle').textContent = labels.roleTitle + (link && !row.user_id ?
      t(' · Leave empty for automatic access',' · اتركها فارغة للصلاحيات التلقائية') : '');
    $('roles').replaceChildren();
    for (const code of state.roles) {
      const label=document.createElement('label'), box=document.createElement('input');
      box.type='checkbox'; box.value=code; box.checked=(row.roles||'').split(',').includes(code);
      label.append(box,' '+roles[code]); $('roles').append(label);
    }
    $('evidence').value='';
  }
  function choose() {
    row=state.employees.find(e=>e.employee_id===Number($('employee').value));
    $('edit').hidden=true;
    $('summary').textContent='';
    if (!row) return;
    const linked=Boolean(row.gem_user_id);
    const status=linked?(row.is_active?t('Enabled','مفعّل'):t('Disabled','معطّل')):t('Unlinked','غير مرتبط');
    $('summary').textContent=[status,row.employee_status,row.automatic_roles?t("Automatic · team checked on access","تلقائي · حسب الفريق"):null,...(row.roles||'').split(',').map(code=>roles[code])].filter(Boolean).join(' · ');
    if (row.user_id===state.actor || (linked && row.provider!==state.provider) ||
        (!state.standalone && row.auth_provider==='local')) {
      $('summary').textContent+=' · '+t('Independent review required','يتطلب مراجعة مستقلة');
      return;
    }
    $('action').replaceChildren();
    for (const key of linked?['roles','automatic',row.is_active?'disable':'enable','unlink']:['link'])
      $('action').add(new Option(actions[key],key));
    $('edit').hidden=false;
    renderAction();
  }
  function filter(selected) {
    $('employee').replaceChildren(new Option(t('Select employee','اختر الموظف'),''));
    for (const e of state.employees) {
      if (employeeLabel(e).toLowerCase().includes($('query').value.trim().toLowerCase()))
        $('employee').add(new Option(employeeLabel(e),e.employee_id));
    }
    if (selected) $('employee').value=selected;
    choose();
  }
  async function load(selected, message='') {
    $('panel').hidden=true;
    $('login').hidden=api.signedIn();
    if (!api.signedIn()) return;
    try {
      state=await api.request('/auth/access');
      $('exit').hidden=api.sso;
      users=[];
      const token=localStorage.getItem('access_token');
      if (token) {
        try {
          const response=await fetch('/api/users',{headers:{Authorization:'Bearer '+token},
            credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)});
          if (response.ok) users=(await response.json()).users.filter(u=>u.status===1 && Number.isSafeInteger(u.user_id));
        } catch { users=[]; }
      }
      $('issuer').textContent=state.provider+' · '+state.employees.length+' '+t('employees','موظف')+' · '+users.length+' '+t('available GEM accounts','حساب GEM متاح');
      window.setupGemBatch({state,users,t,api,notice,load});
      $('panel').hidden=false;
      $('query').value='';
      filter(selected);
      notice(message);
    } catch(e) { $('login').hidden=api.sso; notice(e.message,true); }
  }
  $('employee').onchange=choose;
  $('query').oninput=()=>filter();
  $('action').onchange=renderAction;
  $('refresh').onclick=()=>load();
  $('exit').onclick=async()=>{try { await api.logout(); } finally { location.reload(); }};
  $('login').onsubmit=async event=>{
    event.preventDefault();
    const values=Object.fromEntries(new FormData(event.target));
    event.target.reset();
    try { await api.login(values); await load(); } catch(e) { notice(e.message,true); }
  };
  $('edit').onsubmit=async event=>{
    event.preventDefault();
    const action=$('action').value;
    const selected=[...$('roles').querySelectorAll(':checked')].map(el=>el.value);
    const automatic=action==='link' && !row.user_id && !selected.length;
    if (action==='roles' && !selected.length) return notice(t('Choose at least one role','اختر دورًا واحدًا على الأقل'),true);
    const data={action,roles:selected,employee_id:row.employee_id,user_id:row.user_id,auth_version:row.auth_version,
      gem_user_id:Number($('gem').value),evidence:$('evidence').value.trim()};
    const review=[actions[action],employeeLabel(row),$('gem').selectedOptions[0].text,
      automatic?t('Automatic employee or verified manager','موظف أو مدير فريق مؤكد'):action==='automatic'?t('Replaces all roles with employee or verified team manager','استبدال جميع الأدوار بموظف أو مدير فريق'):selected.map(code=>roles[code]).join(', '),data.evidence];
    if (!confirm(review.join('\n'))) return;
    notice('');
    $('save').disabled=true;
    try {
      const payload=automatic?{action:'batch',company_id:state.company_id,provider:state.provider,
        evidence:data.evidence,pairs:[{employee_id:row.employee_id,employment_no:row.employment_no,gem_user_id:data.gem_user_id}]}:data;
      await api.request('/auth/access',payload);
      await load(data.employee_id,t('HR access updated','تم تحديث الصلاحيات'));
    } catch(e) { notice(e.message,true); } finally { $('save').disabled=false; }
  };
  load();
})();
