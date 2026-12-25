(() => {
  'use strict';
  const api = window.GemHR;
  const root = document.body.firstElementChild;
  root.className = 'live';
  if (location.protocol === 'file:') {
    const ar = localStorage.getItem('gem_hr_lang') !== 'en';
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    document.documentElement.lang = ar ? 'ar' : 'en';
    root.innerHTML = '<section class="panel login"><div class="eyebrow">GEM / HR</div><h1></h1><p></p>' +
      '<a dir="ltr" href="http://127.0.0.1:5082/" target="_blank" rel="noopener noreferrer">http://127.0.0.1:5082/</a></section>';
    root.querySelector('h1').textContent = ar ? 'شغّل خادم الموارد البشرية المحلي' : 'Start the local HR server';
    root.querySelector('p').textContent = ar
      ? 'لا يمكن فتح الموارد البشرية من ملف مباشر. شغّل Start-GEM-HR.cmd ثم افتح الرابط أدناه واستخدم حساب الاختبار وكلمة المرور المؤقتة.'
      : 'HR needs an HTTP connection. Run Start-GEM-HR.cmd, then open the link below and sign in with the local test account and temporary password.';
    return;
  }
  const en = localStorage.getItem('gem_hr_lang') === 'en';
  const t = (ar,eng) => en ? eng : ar;
  document.documentElement.lang = t('ar','en');
  document.documentElement.dir = document.body.dir = t('rtl','ltr');
  const theme = value => document.body.classList.toggle('hr-dark', value === 'dark');
  theme(localStorage.getItem('theme'));
  addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== parent) return;
    if (e.data?.theme) theme(e.data.theme);
    if (e.data?.gemHrLang) location.reload();
  });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  const esc = v => String(v ?? '—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const $ = s => root.querySelector(s);
  const get = api.request;
  const titles = {
    home:['لوحة المعلومات','HR dashboard'], employees:['الموظفون','Employees'], employee:['الملف الوظيفي','Employee profile'],
    attendance:['الحضور والانصراف','Attendance'], devices:['أجهزة البصمة','ZKTeco devices'], mappings:['ربط الأرقام','PIN mappings'],
    events:['سجل البصمات','Punch inbox'], corrections:['تصحيح الحضور','Corrections'], shifts:['الشفتات','Shifts'],
    assignments:['جدول الموظف','Assignments'], holidays:['العطلات','Holidays'], requests:['طلبات الإجازة','Leave requests'],
    balances:['أرصدة الإجازات','Leave balances'], transactions:['حركات الإجازات','Leave ledger'],
    overtime:['طلبات الإضافي','Overtime requests'], entries:['سجل الإضافي','Overtime entries'],
    finance:['الطلبات المالية','Financial requests'], mine:['طلباتي المالية','My financial requests'], loans:['القروض والسلف','Loans & advances'],
    periods:['فترات الرواتب','Payroll periods'], payslips:['قسائم الرواتب','Payslips'], packages:['حزم الرواتب','Salary packages'],
    adjustments:['التسويات','Adjustments'], deductions:['خصومات الحضور','Attendance deductions'], imports:['استيراد الملفات','Workbook imports']
  };
  Object.assign(titles,{"carry":["سجل الترحيل","Carryover ledger"],"locations":["فروع أجهزة الحضور","Attendance device branches"],"expenses":["طلبات التعويض","Reimbursements"],"tasks":["الطلبات المعلقة · أول ٢٠ لكل فئة","Pending requests · first 20 per queue"],"custom":["مُنشئ التقارير المخصصة","Custom Report Builder"],"discipline":["قواعد الخصم","Deduction rules"],"misc":["الطلبات المالية","Financial requests"],"headcount":["تقرير عدد الموظفين","Employee Headcount"],"cumulative":["تقرير الحضور والانصراف التراكمي","Cumulative Attendance"],"daily":["تقرير أوراق الشغل اليومية","Daily Work Sheets"],"monthly":["تقرير أوراق الشغل الشهرية","Monthly Work Sheets"],"terminated":["تقرير إنهاء الخدمة","Employee Termination"]});
  const name = k => t(...titles[k]);
  const labels = {
    period_id:'معرّف الفترة',gross_salary:'الإجمالي',total_income:'إجمالي الدخل',total_deductions:'إجمالي الخصومات',run_status:'حالة التشغيل',
    verification_code:'رمز التحقق',received_utc:'وقت الاستلام UTC',mapping_id:'معرّف الربط',seconds_since_seen:'الثواني منذ الاتصال',effective_date:'تاريخ السريان',
    submitted_at:'تاريخ الطلب',decided_at:'تاريخ القرار',overtime_type:'نوع الإضافي',entry_status:'حالة الحركة',requested_minutes:'الدقائق المطلوبة',
    is_provisional:'مؤقت',hours:'ساعات',days:'أيام',multiplier:'المعامل',payroll_inclusion:'الإدراج في الرواتب',source:'المصدر',holiday_date:'تاريخ العطلة',
    transaction_type:'نوع الحركة',quantity_days:'عدد الأيام',payslip:'قسيمة الراتب',calculation_lines:'تفاصيل الحساب',variance_minutes:'الفارق بالدقائق',
    id:'المعرّف',employee_id:'معرّف الموظف',employment_no:'الرقم الوظيفي',first_name_en:'الاسم بالإنجليزية',last_name_en:'اللقب بالإنجليزية',
    first_name_ar:'الاسم',last_name_ar:'اللقب',employee_status:'حالة الموظف',manager_id:'المدير',supervisor_id:'المشرف',hire_date:'تاريخ التعيين',
    company_code:'رمز الشركة',username:'اسم المستخدم',password:'كلمة المرور',from:'من',to:'إلى',date:'التاريخ',year:'السنة',
    work_date:'يوم العمل',attendance_status:'حالة الحضور',day_type:'نوع اليوم',first_in:'الحضور',last_out:'الانصراف',worked_minutes:'دقائق العمل',
    lateness_minutes:'دقائق التأخير',overtime_minutes:'دقائق الإضافي',early_out_minutes:'دقائق الانصراف المبكر',required_minutes:'الدقائق المطلوبة',
    planned_start:'بداية الوردية',planned_end:'نهاية الوردية',shift_id:'الوردية',start_time:'البداية',end_time:'النهاية',status:'الحالة',reason:'السبب',
    device_pin:'رقم البصمة',serial_no:'الرقم التسلسلي',label:'اسم الجهاز',branch_name:'الفرع',enabled:'مفعّل',timezone:'المنطقة الزمنية',
    last_seen_utc:'آخر اتصال UTC',last_upload_utc:'آخر رفع UTC',last_punch_local:'آخر بصمة محلية',pending:'قيد الانتظار',device_id:'الجهاز',
    effective_from:'ساري من',effective_to:'ساري حتى',state:'الحالة',punched_at:'وقت البصمة',punch_id:'رقم التسجيل',status_code:'رمز الحالة',
    requested_in:'الحضور المطلوب',requested_out:'الانصراف المطلوب',starts_at:'من',ends_at:'إلى',requested_days:'الأيام',requested_hours:'الساعات',
    name:'الاسم',leave_type_id:'نوع الإجازة',leave_type:'الإجازة',leave_year:'السنة',opening_days:'الافتتاحي',accrued_days:'المستحق',used_days:'المستخدم',
    remaining_days:'المتبقي',adjusted_days:'التسويات',overtime_type_id:'نوع الإضافي',amount:'القيمة',notes:'ملاحظات',request_type:'النوع',
    attachment_id:'معرّف المرفق',payroll_period_id:'فترة الرواتب',installment_count:'عدد الأقساط',first_installment_date:'أول قسط',currency:'العملة',
    pay_year:'السنة',pay_month:'الشهر',net_salary:'الصافي',basic_salary:'الأساسي',approval_status:'حالة الاعتماد',period_start:'البداية',period_end:'النهاية',
    event_ids:'البصمات',metrics:'الحسابات',file:'ملف إكسل',attendance:'ملف الحضور',payroll:'ملف الرواتب'
  };
  const label = k => (!en && labels[k]) || k.replaceAll('_',' ').replace(/^./, c=>c.toUpperCase());

  function details(obj) {
    if(obj===null || typeof obj!=='object')return esc(obj);
    if(Array.isArray(obj))return obj.map(item=>`<div class="item">${details(item)}</div>`).join('')||'—';
    return `<dl>${Object.entries(obj).map(([k,v])=>
      `<dt>${esc(label(k))}</dt><dd dir="auto"${v&&typeof v==='object'?' class="nested"':''}>${details(v)}</dd>`).join('')}</dl>`;
  }
  const field = (k,type='text',val='',optional=false) => {
    const attrs = `name="${k}" ${optional?'':'required'}`;
    const control = Array.isArray(type)
      ? `<select ${attrs}>${type.map(([id,n])=>`<option value="${esc(id)}" ${String(id)===String(val)?'selected':''}>${esc(n)}</option>`).join('')}</select>`
      : `<input ${attrs} type="${type}" ${type==='file'?'accept=".xlsx"':`value="${esc(val)}"`} ${type==='number'?'min="1"':type==='password'?'autocomplete="current-password"':''}>`;
    return `<label>${label(k)}${optional?t(' (اختياري)',' (optional)'):''}${control}</label>`;
  };
  const submit = title => `<button class="primary" type="submit">${esc(title)}</button>`;
  const errorBox = '<div role="alert"></div>';
  let actions = [], user, view, filters, page, busy=false;
  const can = p => user.permissions.includes(p);
  function button(text, action, style='', icon='') {
    const id = actions.push(action)-1;
    return `<button type="button" class="${style}" data-action="${id}">${icon?`<i class="fa-solid fa-${icon}"></i>`:''}${esc(text)}</button>`;
  }
  function modal(title, body, ok, callback) {
    $('dialog')?.remove();
    root.insertAdjacentHTML('beforeend',`<dialog aria-label="${esc(title)}"><h2>${esc(title)}</h2><form>${body}${errorBox}<div class="bar">${button(t('إغلاق','Close'),()=> $('dialog').close())}${ok?submit(ok):''}</div></form></dialog>`);
    const dialog = $('dialog');
    dialog.onclose=()=>dialog.remove();
    dialog.oncancel=e=>{if(busy)e.preventDefault();};
    dialog.querySelector('form').run=callback;
    dialog.showModal();
  }
  async function run(task) {
    if (busy) return;
    busy=true;
    root.classList.add('loading');
    root.setAttribute('aria-busy','true');
    try {
      const previous=$('dialog [role=alert]') || $('[role=alert]');
      if(previous)previous.textContent='';
      await task();
    } catch (err) {
      if (!api.signedIn()) login();
      const alert = $('dialog [role=alert]') || $('[role=alert]');
      if (alert) alert.textContent=err.message;
    } finally {
      busy=false;
      root.classList.remove('loading');
      root.removeAttribute('aria-busy');
    }
  }
  root.onclick=e=>{
    const node=e.target.closest('[data-action]');
    if (node) run(actions[node.dataset.action]);
  };
  root.onsubmit=e=>{
    e.preventDefault();
    const form=e.target;
    if(busy)return;
    const values={};
    for (const [key,value] of new FormData(form)) {
      if(value!=='') values[key]=form.elements.namedItem(key).type==='number'?Number(value):value;
    }
    if(form.run) run(()=>form.run(values));
  };
  function login() {
    if (api.sso) {
      root.innerHTML = '<section class="panel login"><h1>GEM HR</h1>' + errorBox +
        button(t('إعادة المحاولة','Retry'),start) + '</section>';
      root.querySelector('[role=alert]').textContent = t('سجل الدخول إلى GEM أولاً','Please sign in to GEM first.');
      return;
    }
    actions=[];
    root.innerHTML=`<form class="panel login"><div class="eyebrow">GEM / HR</div><h1>${t('تسجيل الدخول للموارد البشرية','Sign in to HR')}</h1>
      <p>${t('استخدم حساب الموارد البشرية للشركة','Use your company HR account.')}</p>
      ${field('company_code')+field('username')+field('password','password')}${errorBox}${submit(t('دخول','Sign in'))}</form>`;
    $('form').run=async data=>{await api.login(data);await start();};
  }
  async function start(){
    if (!api.signedIn()) return login();
    root.innerHTML=`<section class="panel">GEM HR ${errorBox}${button(t('إعادة المحاولة','Retry'),start)} ${api.sso?'':button(t('خروج','Sign out'),signOut)}</section>`;
    user=await get('/auth/me');
    await openView(routes[location.pathname.split('/').pop().split('.')[0]] || 'home');
  }
  async function signOut(){try{await api.logout();}finally{login();}}
  const today = new Date();
  const iso = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  function openView(key, params={}) {
    view=key;page=1;
    filters={...params};
    if(key==='attendance') {
      const begin=new Date(today);
      begin.setDate(begin.getDate()-30);
      filters={from:iso(begin),to:iso(today),...params};
    }
    return render();
  }

  const routes = {
"time-carryover":"carry","finance-expenses":"expenses","report-custom":"custom","report-disciplinary":"discipline","report-misc-requests":"misc","report-headcount":"headcount","report-attendance-cumulative":"cumulative","report-daily-worksheets":"daily","report-monthly-worksheets":"monthly","report-termination":"terminated","workflow-tasks":"tasks","time-locations":"locations",
  "hr-dashboard": "home",
  "hr-employees": "employees",
  "report-employee-info": "employees",
  "hr-profile": "employee",
  "hr-attendance": "attendance",
  "time-logs": "attendance",
  "report-employee-attendance": "attendance",
  "hr-devices": "devices",
  "time-missing": "corrections",
  "hr-shifts": "shifts",
  "time-shifts": "shifts",
  "hr-leaves": "requests",
  "time-leaves": "requests",
  "report-leave-balances": "balances",
  "time-adjustments": "transactions",
  "report-leave-movements": "transactions",
  "finance-overtime": "overtime",
  "time-transactions": "entries",
  "finance-financial": "finance",
  "finance-advances": "loans",
  "report-advances": "loans",
  "finance-payroll": "periods",
  "finance-payslips": "payslips",
  "report-payroll": "payslips",
  "report-salary-packages": "packages",
  "report-financial-movements": "adjustments",
  "time-suggestions": "deductions",
  "time-imports": "imports"
};

  // [path, collection, any permission, paginated]. The API enforces employee scope.
  function sources() {
    const eid=filters.employee_id || user.employee_id;
    return {
      employees:['/employees','employees','employees.read',true],
      employee:[`/employees/${eid}`,'employee','employees.read'],
      attendance:['/attendance','attendance','attendance.read',true],
      devices:['/devices','devices','attendance.manage'],
      events:['/devices/events','events','attendance.manage',true],
      mappings:[`/devices/${filters.device_id}/mappings`,'mappings','attendance.manage',true],
      corrections:['/attendance/corrections','corrections','attendance.read',true],
      shifts:['/shifts','shifts','attendance.read'],
      assignments:['/shifts/assignments','assignments','attendance.read'],
      holidays:['/leaves/holidays','holidays','attendance.read'],
      requests:['/leaves/requests','requests','leave.request leave.approve',true],
      balances:[`/leaves/balances/${eid}`,'balances','employees.read'],
      transactions:['/leaves/ledger','transactions','leave.approve',true],
      overtime:['/overtime/requests','requests','overtime.request overtime.approve',true],
      entries:['/overtime/entries','entries','attendance.read',true],
      finance:['/financial/requests','requests','payroll.read_all',true],
      mine:['/financial/requests/mine','requests','payroll.read_own'],
      loans:['/financial/loans','loans','payroll.read_all'],
      periods:['/payroll/periods','periods','payroll.manage'],
      payslips:['/payroll/payslips','payslips','payroll.read_all payroll.read_own',true],
      packages:[`/payroll/salary-packages/${eid}`,'packages','payroll.read_all payroll.read_own'],
      adjustments:['/payroll/adjustments','adjustments','payroll.manage'],
      deductions:['/payroll/attendance-deductions','deductions','attendance.manage payroll.manage',true],
      imports:['','','employees.write payroll.manage']
    };
  }
  const groups=[
    ['employees','employee','imports'],['attendance','corrections','shifts','assignments','holidays','devices','events','mappings'],
    ['approvals','requests','balances','transactions','corrections','overtime','entries','finance','mine','cycles','leaverules'],
    ['periods','payslips','packages','adjustments','deductions','loans','finance','mine']
  ];
  const workspace=window.hrWorkspace({t,field,get,can,user:()=>user,table,button,openView,esc,iso,root,details,modal,post,render,labels});
  Object.assign(titles,workspace.titles);
  Object.assign(routes,workspace.routes);
  const approvals=window.hrApprovals({t,field,get,user:()=>user,button,openView,esc,root,details,modal,post,labels});
  Object.assign(titles,approvals.titles);
  Object.assign(routes,approvals.routes);
  const reports=window.hrReports({t,field,get,can,user:()=>user,table,button,openView,esc,iso,root});
  const allowed = key => {
    if (['employees','headcount','terminated','daily','monthly','cumulative','custom'].includes(key) && !can('reports.read')) return false;
    if(approvals.titles[key])return approvals.allowed(key);
    return workspace.titles[key]?workspace.allowed(key):reports.permissions[key]?reports.allowed(key):sources()[key][2].split(' ').some(can);
  };
  const tabs = keys => keys.filter(allowed).map(k=>button(name(k),()=>openView(k),view===k?'primary':'')).join('');
  const byEmployee = ['employee','balances','transactions','assignments','packages','payslips'];
  function filterFields() {
    const number=k=>field(k,'number',filters[k]??'');
    const employee=field('employee_id','number',filters.employee_id??user.employee_id??'');
    if(view==='transactions')return employee+number('leave_type_id')+field('year','number',filters.year||today.getFullYear());
    if(byEmployee.includes(view))return employee;
    if(view==='adjustments')return number('period_id');
    if(view==='attendance')return field('from','date',filters.from)+field('to','date',filters.to)+field('employee_id','number',filters.employee_id,true);
    if(view==='events')return field('device_id','number',filters.device_id,true)+field('employee_id','number',filters.employee_id,true)+field('date','date',filters.date,true)+field('state',[['all',t('الكل','All')],['pending',t('معلق','Pending')],['unmapped',t('غير مربوط','Unmapped')],['applied',t('معتمد','Applied')]],filters.state);
    if(view==='mappings')return number('device_id');
    if(['requests','finance'].includes(view))return field('status',[['all',t('الكل','All')],['pending',t('معلق','Pending')],['approved',t('مقبول','Approved')],['rejected',t('مرفوض','Rejected')]],filters.status);
    return '';
  }

  async function overview(){
    const eid=user.employee_id;
    const day=iso(today);
    const cards=[];
    if(eid&&can('attendance.read'))cards.push(['attendance',`/attendance?employee_id=${eid}&from=${day}&to=${day}`,data=>{
      const row=data.attendance[0];
      return row?`${esc(row.first_in?.slice(11,16))} – ${esc(row.last_out?.slice(11,16))}<small>${esc(row.attendance_status)}</small>`:t('لا يوجد سجل اليوم','No record today');
    }]);
    if(eid&&can('employees.read'))cards.push(['balances',`/leaves/balances/${eid}`,data=>{
      const rows=data.balances.filter(b=>Number(b.leave_year)===today.getFullYear());
      return rows.map(b=>`<small>${esc(b.name)} · ${esc(b.remaining_days)} ${t('يوم','days')}</small>`).join('')||t('لا توجد أرصدة','No balances');
    }]);
    if(can('attendance.manage'))cards.push(['devices','/devices',data=>{
      const count=data.devices.reduce((n,d)=>n+Number(d.pending),0);
      return `${count} ${t('بصمة معلقة','pending punches')}<small>${data.devices.length} ${t('أجهزة','devices')}</small>`;
    }]);
    if(allowed('requests'))cards.push(['requests','/leaves/requests?status=pending&page_size=1',data=>
      data.requests.length?t('توجد طلبات معلقة','Pending requests'):t('لا طلبات معلقة','No pending requests')]);
    const results=await Promise.allSettled(cards.map(([,url])=>get(url)));
    if(!api.signedIn())return login();
    $('#overview').innerHTML=cards.map(([key,,format],i)=>{
      const result=results[i];
      const title=key==='attendance'?`${name(key)} · ${day}`:name(key);
      const content=result.status==='fulfilled'?format(result.value):t('تعذر التحميل','Unavailable');
      return `<article><span>${esc(title)}</span><strong>${content}</strong></article>`;
    }).join('');
  }

  function dashboard(){
    const icons=['address-book','clock','calendar-check','wallet'];
    return groups.map((group,i)=>{
      const keys=group.filter(allowed).filter(k=>!['mine','corrections','finance'].includes(k)||i===2);
      return keys.length?`<section class="panel"><h2>${[t('شؤون الموظفين','People'),t('إدارة الوقت','Time management'),t('الطلبات والموافقات','Requests & approvals'),t('الرواتب والتمويل','Pay & finance')][i]}</h2><div class="tiles">${keys.map(k=>button(name(k),()=>openView(k),'',icons[i])).join('')}</div></section>`:'';
    }).join('');
  }
  async function render(message='') {
    actions=[];
    const related=[...new Set(groups.filter(g=>g.includes(view)).flat())];
    root.innerHTML=`<header class="bar"><div><div class="eyebrow">GEM / HR</div><h1>${name(view)}</h1></div>
      <div class="bar"><b>${esc(user.username)}</b>${view==='home'?'':button(name('home'),()=>openView('home'))}
      ${button(t('تحديث','Refresh'),()=>render())}${api.sso?'':button(t('خروج','Sign out'),signOut)}</div></header>
      <nav>${tabs(related)}</nav><div role="status">${esc(message)}</div>${errorBox}<main></main>`;
    if(view==='home'){$('main').innerHTML='<div class="tiles" id="overview"></div>'+dashboard()+'<nav>'+tabs(Object.keys(reports.permissions))+'</nav>';return overview();}
    if(!allowed(view)){
      $('main').innerHTML=`<section class="panel">${t('ليس لديك صلاحية عرض هذا القسم','Your account cannot access this section.')}<nav>${tabs(['mine','payslips'])}</nav></section>`;
      return;
    }
    if(approvals.titles[view])return approvals.show(view);
    if(workspace.titles[view])return workspace.show(view);
    if(reports.permissions[view])return reports.show(view);
    if(view==='imports')return importForms();
    if(byEmployee.includes(view)&&!filters.employee_id&&user.employee_id)filters.employee_id=user.employee_id;
    const fields=filterFields();
    $('main').innerHTML=`<section class="panel">${fields?`<form class="filters">${fields}${submit(t('عرض','Show'))}</form>`:''}
      <div class="bar">${workspace.tools(view,filters)+toolsForView()}</div><div id="results"></div></section>`;
    if(fields){
      $('.filters').run=data=>openView(view,data);
      if(!$('.filters').checkValidity())return;
    }
    const [path,key,,paged]=sources()[view];
    const query={...filters};
    if(query.status==='all')delete query.status;
    if(['balances','employee','packages'].includes(view))delete query.employee_id;
    if(view==='mappings')delete query.device_id;
    if(paged)Object.assign(query,{page,page_size:25});
    $('#results').textContent=t('جار التحميل…','Loading…');
    let data;
    try {data=await get(path+'?'+new URLSearchParams(query));}
    finally {$('#results').textContent='';}
    const rows=data[key];
    if(view==='employee'){$('#results').innerHTML=details(rows);return;}
    if(!Array.isArray(rows))throw new Error('Invalid HR response');
    const back=button(t('السابق','Previous'),()=>{page--;return render();});
    const next=button(t('التالي','Next'),()=>{page++;return render();});
    $('#results').innerHTML=table(rows)+(paged?`<div class="bar">${page>1?back:''}<span>${t('صفحة','Page')} ${page}</span>${rows.length===25?next:''}</div>`:'');
  }
  function cell(row,k){
    // Today's check-out may still come, so only earlier days are called missing.
    const missing=view==='attendance'&&k==='last_out'&&!row.last_out&&row.first_in&&row.work_date<iso(today);
    return missing?t('لم يُسجَّل انصراف','No check-out recorded'):row[k];
  }
  function table(rows){
    if(!rows.length)return `<div class="empty">${t('لا توجد سجلات','No records found')}</div>`;
    const keys=Object.keys(rows[0]).filter(k=>(rows.some(r=>r[k]!=null)||(view==='attendance'&&k==='last_out'))&&!['company_id','created_by','updated_by'].includes(k)&&!rows.some(r=>r[k]&&typeof r[k]==='object'));
    return `<div class="scroll"><table><thead><tr><th>${t('إجراءات','Actions')}</th>${keys.map(k=>`<th>${esc(label(k))}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(row=>`<tr><td>${rowActions(row)}</td>${keys.map(k=>`<td dir="auto">${esc(cell(row,k))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  const save=t('حفظ','Save'), preview=t('معاينة','Preview'), reason=field('reason');
  const range=field('starts_at','datetime-local')+field('ends_at','datetime-local');
  const validity=field('effective_from','date')+field('effective_to','date','',true);
  const employeeId=()=>field('employee_id','number',filters.employee_id);
  async function post(path,body){
    const response=await get(path,body);
    const message=t('تم الحفظ','Saved')+(response.notice?` · ${t('هذه الإجازة تحتاج مستنداً. سلّمه للموارد البشرية لأن رفع الملفات غير متاح هنا بعد.',response.notice)}`:'');
    if(response.gateway_key){
      // Show the key before any refresh can fail. Remove it when the dialog closes.
      modal(t('مفتاح البوابة','Gateway key'),`<p>${t('احفظ المفتاح الآن في مكان آمن. يظهر مرة واحدة فقط.','Store this key securely now. It is shown only once.')}</p><code dir="ltr" class="secret">${esc(response.gateway_key)}</code>`);
      $('dialog').addEventListener('close',()=>run(()=>render(message)),{once:true});
      return;
    }
    await render(message);
  }
  function confirmAction(title,path,body,summary){
    modal(title,details(summary),t('تأكيد','Confirm'),()=>post(path,body));
  }
  function add(title,path,fields){
    return button(title,()=>modal(title,fields,save,data=>post(path,data)),'primary');
  }
  async function requestTime(leave,unit){
    const base=leave?'/leaves':'/overtime';
    const types=(await get(base+'/types'))[leave?'leave_types':'overtime_types'];
    const key=leave?'leave_type_id':'overtime_type_id';
    const options=types.filter(x=>x.can_request!==false&&(unit!=='requested_hours'?!(leave&&x.hours_only):x.allows_hourly&&!x.days_only)).map(x=>[x.id,x.name]);
    if(!options.length)throw new Error(t('لا توجد أنواع متاحة','No types available'));
    modal(name(view),field(key,options)+range+(leave?field(unit):'')+reason,t('إرسال الطلب','Submit request'),data=>{
      data[key]=Number(data[key]);
      return post(base+'/requests',data);
    });
  }
  function financialForm(loan){
    const options=loan?[['personal_loan',t('قرض','Personal loan')],['salary_advance',t('سلفة','Salary advance')]]:
      [['reimbursement',t('تعويض','Reimbursement')],['work_deduction',t('خصم عمل','Work deduction')],['other_deduction',t('خصم آخر','Other deduction')]];
    const extra=loan?field('installment_count','number')+field('first_installment_date','date'):field('payroll_period_id','number');
    modal(name('mine'),field('request_type',options)+field('amount')+extra+field('notes')+field('attachment_id','number','',true),
      t('إرسال الطلب','Submit request'),data=>post('/financial/requests',data));
  }
  function toolsForView(){
    const own=user.employee_id;
    if(view==='devices')return add(t('تسجيل جهاز','Register device'),'/devices',field('serial_no')+field('label')+field('branch_name'));
    if(view==='mappings'&&filters.device_id)return add(t('ربط رقم بموظف','Map PIN to employee'),`/devices/${filters.device_id}/mappings`,field('device_pin')+employeeId()+validity);
    if(view==='events')return button(t('مراجعة يوم عمل','Review workday'),()=>reconcile(filters),'primary');
    if(view==='attendance'&&own)return ['clock-in','clock-out'].map((op,i)=>{
      const title=i?t('تسجيل انصراف','Clock out'):t('تسجيل حضور','Clock in');
      return button(title,()=>confirmAction(title,'/attendance/'+op,{}, {employee_id:own}),i?'':'primary');
    }).join('');
    if(view==='corrections'&&own)return add(t('طلب تصحيح','Request correction'),'/attendance/corrections',field('work_date','date')+field('requested_in','datetime-local')+field('requested_out','datetime-local')+reason);
    if(view==='assignments'&&can('attendance.manage'))return add(t('تعيين وردية','Assign shift'),'/shifts/assignments',employeeId()+field('shift_id','number')+validity);
    if(view==='requests'&&own&&can('leave.request'))return button(t('إجازة بالأيام','Request days'),()=>requestTime(true,'requested_days'),'primary')+
      button(t('إجازة بالساعات','Request hours'),()=>requestTime(true,'requested_hours'));
    if(view==='overtime'&&own&&can('overtime.request'))return button(t('طلب إضافي','Request overtime'),()=>requestTime(false),'primary');
    if(view==='mine'&&own)return button(t('طلب مالي','Financial request'),()=>financialForm(false),'primary')+button(t('قرض أو سلفة','Loan or advance'),()=>financialForm(true));
    if(['payslips','periods','packages'].includes(view))return `<p>${t('اعتماد وصرف الرواتب معطلان.','Payroll approval and payment are disabled.')}</p>`;
    return '';
  }
  function reconcile(row){
    const title=t('مراجعة يوم العمل','Review workday');
    modal(title,field('employee_id','number',row.employee_id??'')+field('work_date','date',row.date??'')+
      `<p>${t('استخدم تاريخ بداية الوردية حتى لو انتهت في اليوم التالي.','Use the shift start date, including for overnight shifts.')}</p>`,preview,async data=>{
      const path='/devices/reconcile';
      const {preview_sha256,...summary}=await get(path,{...data,mode:'preview'});
      if(!preview_sha256)throw new Error('Missing preview digest');
      if(user.employee_id===data.employee_id)return modal(title,details(summary));
      modal(title,details(summary),t('تطبيق الحضور','Apply attendance'),()=>post(path,{...data,mode:'apply',preview_sha256}));
    });
  }
  function deviceActions(row){
    const path=`/devices/${row.id}/access`;
    const toggle=row.enabled?'disable':'enable';
    const action=(op,title)=>button(title,()=>confirmAction(title,path,{action:op},{serial_no:row.serial_no,branch_name:row.branch_name,action:op}),'warn');
    return button(name('events'),()=>openView('events',{device_id:row.id}))+button(name('mappings'),()=>openView('mappings',{device_id:row.id}))+
      action(toggle,row.enabled?t('تعطيل','Disable'):t('تفعيل','Enable'))+action('rotate',t('استبدال المفتاح وإلغاء القديم','Replace key and revoke old key'));
  }
  function rowActions(row){
    const id=row.id;
    const detailPaths={loans:'/financial/loans/',finance:'/financial/requests/',payslips:'/payroll/payslips/'};
    const info=button(t('تفاصيل','Details'),async()=>modal(name(view),details(detailPaths[view]?await get(detailPaths[view]+id):row)+
      (['requests','overtime','corrections'].includes(view)&&typeof id==='number'?await approvals.progress(id):'')));
    const extra=workspace.rowTools(view,row,info);
    if(extra)return extra;
    if(view==='devices')return deviceActions(row);
    if(view==='employees')return button(name('employee'),()=>openView('employee',{employee_id:id}));
    if(view==='balances'&&can('leave.approve'))return button(name('transactions'),()=>openView('transactions',{employee_id:filters.employee_id,year:row.leave_year,leave_type_id:row.leave_type_id}));
    if(view==='events'&&!row.employee_id)return button(name('mappings'),()=>openView('mappings',{device_id:row.device_id}))+info;
    if(view==='events'&&row.employee_id&&!row.punch_id)return button(preview,()=>reconcile(row))+info;
    if(view==='mappings'&&!row.effective_to)return add(t('إنهاء الربط','Close mapping'),`/devices/${filters.device_id}/mappings/${id}/close`,details(row)+field('effective_to','date'));
    if(view==='periods')return button(name('adjustments'),()=>openView('adjustments',{period_id:id}))+info;
    if(row.status!=='pending')return info;
    if(row.employee_id===user.employee_id){
      if(view==='requests')return button(t('إلغاء الطلب','Cancel request'),()=>confirmAction(name(view),`/leaves/requests/${id}/cancel`,{},row),'warn')+info;
      return info;
    }
    const paths={
      requests:can('leave.approve')&&'/leaves/requests',
      overtime:can('overtime.approve')&&user.roles.includes('hr_admin')&&'/overtime/requests',
      corrections:can('attendance.manage')&&'/attendance/corrections',
      finance:'/financial/requests'
    };
    if(!paths[view])return info;
    return ['approve','reject'].map((op,i)=>{
      const title=i?t('رفض','Reject'):t('موافقة','Approve');
      return button(title,async()=>{
        const decision=view==='finance'?['approved','rejected'][i]:op;
        const path=paths[view]+'/'+id;
        const summary=view==='finance'?await get(path):row;
        if(view==='finance'&&!summary.approvals.some(a=>a.approver_user_id===user.user_id&&a.status==='pending'))
          throw new Error(t('للمراجع المحدد فقط','Only the assigned reviewer can decide'));
        confirmAction(title,path+'/decision',{decision},summary);
      },i?'warn':'primary');
    }).join('')+info;
  }
  function importForms(){
    const form=(path,title,fields)=>button(title,()=>modal(title,fields,preview,async data=>{
      const upload=new FormData();
      upload.set('mode','preview');
      for(const [key,file] of Object.entries(data))upload.set(key,file);
      const result=await get('/imports/workbooks/'+path,upload);
      if(result.issues?.length)return modal(title,details(result));
      modal(title,details(result),t('تأكيد الاستيراد','Confirm import'),async()=>{
        upload.set('mode','import');
        if(result.sha256)upload.set('sha256',result.sha256);
        const saved=await get('/imports/workbooks/'+path,upload);
        modal(title,details(saved));
      });
    }));
    let html='';
    if(can('employees.write'))html+=form('employees',name('employees'),field('file','file'));
    if(can('payroll.manage'))html+=form('salary-packages',name('packages'),field('file','file'));
    if(can('employees.write')&&can('attendance.manage'))html+=form('attendance/april-2026',name('attendance')+' · 04/2026',field('attendance','file')+field('payroll','file'));
    $('main').innerHTML=`<section class="panel"><h2>${name('imports')}</h2><div class="bar">${html}</div></section>`;
  }
  run(start);
})();
