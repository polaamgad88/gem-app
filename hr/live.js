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
  const get = (path,body) => {
    if (body && /employees|imports/.test(path)) forget();
    return api.request(path,body);
  };
  // An older cached GEM page may not have the shared store yet.
  const local = {};
  const memo = api.memo || (async (key,load) => local[key] ??= await load());
  const forget = () => { api.forget?.(); for (const key in local) delete local[key]; };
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
    period_id:'معرّف الفترة',gross_salary:'الإجمالي',total_income:'إجمالي الدخل',total_deductions:'إجمالي الخصومات',run_status:'حالة المسودة',
    verification_code:'رمز التحقق',received_utc:'وقت الاستلام UTC',mapping_id:'معرّف الربط',seconds_since_seen:'الثواني منذ الاتصال',effective_date:'تاريخ السريان',
    submitted_at:'تاريخ الطلب',decided_at:'تاريخ القرار',overtime_type:'نوع الإضافي',entry_status:'حالة الحركة',requested_minutes:'الدقائق المطلوبة',
    is_provisional:'مؤقت',hours:'ساعات',days:'أيام',multiplier:'المعامل',payroll_inclusion:'الإدراج في الرواتب',source:'المصدر',holiday_date:'تاريخ العطلة',
    transaction_type:'نوع الحركة',quantity_days:'عدد الأيام',payslip:'قسيمة الراتب',calculation_lines:'تفاصيل الحساب',variance_minutes:'الفارق بالدقائق',
    id:'المعرّف',employee_id:'معرّف الموظف',employment_no:'الرقم الوظيفي',first_name_en:'الاسم الأول بالإنجليزية',last_name_en:'اسم العائلة بالإنجليزية',
    first_name_ar:'الاسم الأول بالعربية',last_name_ar:'اسم العائلة بالعربية',employee_status:'حالة الموظف',manager_id:'المدير',supervisor_id:'المشرف',hire_date:'تاريخ التعيين',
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
    event_ids:'البصمات',metrics:'الحسابات',file:'ملف إكسل',attendance:'ملف الحضور',payroll:'ملف الرواتب',
    employee:'الموظف',name_en:'الاسم بالإنجليزية',name_ar:'الاسم بالعربية',search:'ابحث بالاسم أو الرقم الوظيفي',duration:'المدة',unit:'الوحدة',
    user_email:'البريد الإلكتروني',job_role_id:'رقم المسمى الوظيفي',location_id:'رقم موقع العمل',project_id:'رقم المشروع',department_id:'رقم القسم',
    job_role:'المسمى الوظيفي',department:'القسم',section:'الشعبة',work_location:'موقع العمل',project:'المشروع',
    assignment_from:'في الوظيفة الحالية منذ',shift_name:'الوردية',old_in:'الحضور المسجل',old_out:'الانصراف المسجل',clocked_minutes:'دقائق التواجد',
    crosses_midnight:'تنتهي في اليوم التالي',is_default:'الوردية الأساسية',reported_employee_count:'عدد الموظفين',days_off:'أيام الراحة',
    payroll_status:'حالة الراتب',converted:'تم التحويل',converted_hours:'الساعات المحوّلة',hr_recommendation:'توصية الموارد البشرية',source_type:'نوع المصدر',
    source_row_number:'رقم الصف في الملف',source_sequence:'الترتيب في الملف',reviewed_start:'البداية بعد المراجعة',reviewed_end:'النهاية بعد المراجعة',
    source_table:'مصدر الحركة',note:'ملاحظة',memo:'ملاحظة',created_at:'تاريخ التسجيل',loan_type:'نوع السلفة',principal_amount:'أصل المبلغ',
    outstanding_amount:'المبلغ المتبقي',disbursement_method:'طريقة الصرف',direction:'الاتجاه',rule_name:'القاعدة',rule_type:'نوع القاعدة',
    monetary_amount:'قيمة الخصم',deduction_days:'أيام الخصم',expected_action_count:'عدد مرات التطبيق',drop_after_days:'تسقط بعد أيام',
    prevent_repeat_before_days:'لا تتكرر قبل أيام',run_number:'رقم التشغيل في الفترة',generated_at:'تاريخ الإنشاء',paid_days:'الأيام المدفوعة',
    settlement_type:'نوع التسوية',payment_method:'طريقة الدفع',transfer_amount:'مبلغ التحويل',bank_name:'البنك',account_hint:'آخر أرقام الحساب',
    social_insurance_salary:'راتب التأمينات',social_insurance_currency:'عملة التأمينات',social_insurance_rule:'قاعدة التأمينات',
    social_insurance_start_date:'بداية التأمينات',benchmark_percent:'النسبة من المرجع ٪',package_status:'حالة الحزمة',allowances_total:'إجمالي البدلات',
    total_salary:'إجمالي الراتب',recurring:'متكرر',personal_exemption:'إعفاء شخصي',family_exemption:'إعفاء عائلي',is_resident:'مقيم',
    other_exemption_amount:'إعفاء آخر',salary_payments_per_year:'عدد الرواتب في السنة',source_label_hint:'وصف المصدر',budget_egp:'الميزانية',
    allocated_egp:'الموزّع',reserved_egp:'المحجوز',total_egp:'الإجمالي بالجنيه',reserve_month:'الشهر',kind:'النوع',records:'العدد',reviewed_at:'تاريخ المراجعة',
    imported:'مستورد من ZenHR',zenhr_status:'الحالة في ZenHR',decision:'القرار في GEM',decision_note:'ملاحظة القرار',decided_by:'صاحب القرار',run_id:'رقم المسودة',payslip_count:'عدد القسائم',
    mobile_number:'الموبايل',phone_number:'هاتف آخر',personal_email:'البريد الشخصي',address_text:'العنوان السكني',birth_date:'تاريخ الميلاد',marital_status:'الحالة الاجتماعية',
    policy_name:'السياسة',version_number:'الإصدار',monthly_hours:'ساعات الشهر',monthly_salary_days:'أيام الراتب الشهري',overtime_divisor_hours:'ساعات حساب الإضافي',
    proration_method:'طريقة التناسب',tax_method:'طريقة الضريبة',insurance_method:'طريقة التأمينات'
  };
  labels.id = 'الرقم';
  const english = {id:'No.',employment_no:'Employee no.',employee_id:'Employee',manager_id:'Manager',supervisor_id:'Supervisor',shift_id:'Shift',leave_type_id:'Leave type',
    name_en:'Name in English',name_ar:'Name in Arabic',search:'Search by name or employee number',starts_at:'From',ends_at:'To',starts_on:'From',ends_on:'To',
    is_provisional:'Provisional',is_default:'Default shift',is_active:'Active',crosses_midnight:'Ends next day',reported_employee_count:'Employees',user_email:'Email',old_in:'Recorded in',old_out:'Recorded out',
    imported:'From ZenHR',zenhr_status:'Status in ZenHR',decision:'Decision in GEM',run_status:'Draft status',payslip_count:'Payslips',job_role_id:'Job role no.',location_id:'Work location no.',project_id:'Project no.',department_id:'Department no.',assignment_from:'In current job since',
    mobile_number:'Mobile',phone_number:'Other phone',address_text:'Home address',first_name_en:'First name in English',last_name_en:'Last name in English',first_name_ar:'First name in Arabic',last_name_ar:'Last name in Arabic'};
  labels.employee_id = 'الموظف';
  const sentence = s => s.replaceAll('_',' ').replace(/^./, c=>c.toUpperCase());
  const label = k => (en ? english[k] : labels[k]) || sentence(k);

  // Everyone this account may see, so tables, filters and forms can use names.
  // Accounts without employee access keep the numbers the API returns.
  let people = new Map(), numbers = new Map();
  const nameIn = (p,lang) => [p['first_name_'+lang],p['last_name_'+lang]].filter(Boolean).join(' ');
  const fullName = p => en ? nameIn(p,'en')||nameIn(p,'ar') : nameIn(p,'ar')||nameIn(p,'en');
  const entry = p => [fullName(p),p.employment_no].filter(Boolean).join(' · ');
  const person = id => people.get(Number(id));
  async function fetchPeople() {
    const rows = [];
    for (let page=1,width=1; page<=100; page+=width,width=4) {
      const batch = await Promise.all(Array.from({length:width},(_,i)=>get(`/employees?page=${page+i}&page_size=100`)));
      if (batch.some(b=>!Array.isArray(b.employees))) throw new Error('Invalid HR response');
      rows.push(...batch.flatMap(b=>b.employees));
      if (batch.at(-1).employees.length<100) break;
    }
    return rows.sort((a,b)=>String(a.employment_no).localeCompare(String(b.employment_no),'en',{numeric:true}));
  }
  async function loadPeople() {
    const rows = can('employees.read') ? await memo('people',fetchPeople) : [];
    people = new Map(rows.map(p=>[p.id,p]));
    numbers = new Map(rows.map(p=>[String(p.employment_no),p]));
  }
  const plain = s => String(s??'').toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').trim();
  const matches = (p,search) => {
    const text = plain([nameIn(p,'en'),nameIn(p,'ar'),p.employment_no].join(' '));
    return plain(search).split(/\s+/).every(word=>text.includes(word));
  };
  // Never guess from part of a name, because forms save what is chosen here.
  function findPerson(text) {
    const wanted = plain(text), all = [...people.values()];
    const exact = all.find(p=>plain(entry(p))===wanted) || all.find(p=>plain(p.employment_no)===wanted);
    if (exact) return exact;
    const same = all.filter(p=>[nameIn(p,'en'),nameIn(p,'ar')].some(n=>n&&plain(n)===wanted));
    return same.length===1 ? same[0] : undefined;
  }
  function peopleList() {
    return `<datalist id="people">${[...people.values()].map(p=>{
      const other=nameIn(p,en?'ar':'en');
      return `<option value="${esc(entry(p))}">${other&&other!==fullName(p)?esc(other):''}</option>`;}).join('')}</datalist>`;
  }

  // Leave types and shifts are also chosen and shown by name.
  const choices = {};
  const lists = {
    leave_type_id:['/leaves/types','leave_types','leave.request',['transactions','balances','carry']],
    shift_id:['/shifts','shifts','attendance.read',['attendance','assignments','daily','custom']]
  };
  async function loadChoices() {
    await Promise.all(Object.entries(lists).map(async([key,[path,name,permission,views]])=>{
      if (!views.includes(view) || !can(permission)) return;
      choices[key] = await memo(key,async()=>(await get(path))[name].map(x=>[x.id,x.name])).catch(()=>[]);
    }));
  }

  const words = {single:['أعزب / عزباء','Single'],married:['متزوج / متزوجة','Married'],divorced:['مطلق / مطلقة','Divorced'],widowed:['أرمل / أرملة','Widowed'],
    active:['نشط','Active'],inactive:['غير نشط','Inactive'],terminated:['انتهت خدمته','Terminated'],on_leave:['في إجازة','On leave'],unknown:['غير محدد','Unknown'],
    pending:['قيد الانتظار','Pending'],approved:['تمت الموافقة','Approved'],rejected:['مرفوض','Rejected'],cancelled:['ملغي','Cancelled'],draft:['مسودة','Draft'],
    processing:['قيد التنفيذ','Processing'],pending_approval:['بانتظار الاعتماد','Pending approval'],paid:['مدفوع','Paid'],unpaid:['غير مدفوع','Unpaid'],void:['ملغي','Void'],completed:['مكتمل','Completed'],
    retired:['متوقف','Retired'],scheduled:['مجدول','Scheduled'],posted:['مُرحّل','Posted'],waived:['مُعفى','Waived'],present:['حاضر','Present'],absent:['غائب','Absent'],
    weekend:['راحة أسبوعية','Weekend'],holiday:['عطلة','Holiday'],public_holiday:['عطلة رسمية','Public holiday'],working_day:['يوم عمل','Working day'],
    added_by_hr:['أضافتها الموارد البشرية','Added by HR'],'waiting_/_draft':['مسودة','Draft'],withdrawn:['مسحوب','Withdrawn'],
    imported_punches:['حضور وانصراف مسجّلان','In and out recorded'],incomplete_punches:['بصمة ناقصة','One punch missing'],
    import:['ملف مستورد','Imported file'],request:['طلب','Request'],automatic:['تلقائي','Automatic'],manual:['يدوي','Manual'],zenhr_archive:['أرشيف ZenHR','ZenHR archive'],
    unverified:['لم يُراجع','Not verified'],excluded:['غير مدرج','Excluded'],included:['مدرج','Included'],include:['إدراج','Include'],exclude:['استبعاد','Exclude'],
    income:['استحقاق','Income'],deduction:['خصم','Deduction'],company_expense:['تكلفة على الشركة','Company expense'],loan:['قرض','Loan'],
    personal_loan:['قرض','Personal loan'],salary_advance:['سلفة','Salary advance'],reimbursement:['مصاريف','Expense'],work_deduction:['خصم عمل','Work deduction'],
    other_deduction:['خصم آخر','Other deduction'],outside_payroll:['خارج الراتب','Outside payroll'],inside_payroll:['مع الراتب','With payroll'],
    leave:['إجازة','Leave'],overtime:['عمل إضافي','Overtime'],attendance_correction:['تصحيح حضور','Attendance correction'],gross:['إجمالي','Gross'],net:['صافي','Net'],
    opening:['رصيد افتتاحي','Opening'],accrual:['استحقاق','Accrual'],carryover:['ترحيل','Carryover'],approved_leave:['إجازة معتمدة','Approved leave'],
    manual_adjustment:['تسوية يدوية','Manual adjustment'],expiry:['انتهاء الرصيد','Expired'],reversal:['إلغاء حركة','Reversal'],import_correction:['تصحيح الاستيراد','Import correction']};
  const tones = {good:'active approved paid completed present included imported_punches',bad:'terminated rejected cancelled void absent',wait:'incomplete_punches pending pending_approval on_leave processing'};
  const code = v => String(v).trim().toLowerCase().replace(/[ -]+/g,'_');
  const word = v => words[code(v)] ? t(...words[code(v)]) : /^[a-z_]+$/.test(v) ? sentence(v) : v;
  const flag = /^(is_.+|enabled|imported|crosses_midnight|taxable|converted|recurring|entitled_overtime|.+_exemption)$/;
  const coded = /(^|_)(status|state|decision|direction|inclusion|recommendation|disbursement_method|source|day_type|request_type|loan_type|transaction_type|package_type|source_type)$/;
  const amountOf = (n,unit) => {
    const value=Number(n), names={days:['يوم','يومان','أيام'],hours:['ساعة','ساعتان','ساعات'],minutes:['دقيقة','دقيقتان','دقائق']}[unit];
    if (!names) return `${value} ${unit||''}`.trim();
    if (en) return `${value} ${value===1?unit.slice(0,-1):unit}`;
    return value===2 ? names[1] : `${value} ${Number.isInteger(value)&&value>2&&value<11?names[2]:names[0]}`;
  };
  const duration = row => row.requested_days!=null ? amountOf(row.requested_days,'days') : row.requested_hours!=null ? amountOf(row.requested_hours,'hours') :
    row.requested_minutes!=null ? amountOf(row.requested_minutes,'minutes') : row.amount!=null&&row.unit ? amountOf(row.amount,row.unit) : null;
  // Decided here while the ZenHR export still says pending.
  const zenhrDecision = row => `<span class="tag ${row.decision==='approved'?'good':'bad'}">${esc(word(row.decision))}<small>${t('ما زال معلقاً في ZenHR','Still pending in ZenHR')}</small></span>`;
  // One readable value for a table cell or a details line, as safe HTML.
  function show(row,k) {
    const v = row[k];
    if (['employee_id','manager_id','supervisor_id'].includes(k) && v!=null) return esc(person(v) ? entry(person(v)) : '#'+v);
    if (choices[k] && v!=null) return esc(choices[k].find(([id])=>id===v)?.[1] ?? v);
    if (v==null || v==='') return '—';
    if (flag.test(k) && ['Yes','No'].includes(v)) return v==='Yes' ? t('نعم','Yes') : t('لا','No');
    if (typeof v==='boolean' || (flag.test(k) && [0,1].includes(v))) return v ? t('نعم','Yes') : t('لا','No');
    if (coded.test(k) && typeof v==='string') {
      const old = v.match(/^ZenHR \/ (.+)$/), value = old ? old[1] : v;
      if (k==='status' && row.decision && code(value)==='pending') return zenhrDecision(row);
      const text = esc(word(value))+(old?`<small>${t('من ZenHR','From ZenHR')}</small>`:'');
      const tone = Object.keys(tones).find(x=>tones[x].split(' ').includes(code(value)));
      return /(status|state)$/.test(k) ? `<span class="tag ${tone||''}">${text}</span>` : text;
    }
    if (typeof v==='string' && /^\d{4}-\d\d-\d\d[T ]\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(v)) {
      if (v.slice(0,10)===row.work_date) return v.slice(11,16);
      return row.requested_days!=null && /^(starts|ends)_at$/.test(k) ? `<span class="fixed">${v.slice(0,10)}</span>` : `<span class="fixed">${v.slice(0,10)}</span> ${v.slice(11,16)}`;
    }
    if (typeof v==='string' && /^\d\d:\d\d:\d\d$/.test(v)) return v.slice(0,5);
    if (/^-?\d+(\.\d+)?$/.test(v)) {
      if (/(^|_)(minutes|days|hours|multiplier|quantity)$/.test(k)) return esc(Number(v));
      if (/(amount|salary|income|total_deductions|_total|_egp)$/.test(k)) return Number(v).toLocaleString('en',{minimumFractionDigits:2,maximumFractionDigits:2});
    }
    return /^\d{4}-\d\d-\d\d$/.test(v) ? `<span class="fixed">${v}</span>` : esc(v);
  }
  // The order HR reads a record in. Anything not listed goes where the star is.
  const order = `id employee_id employment_no name_en name_ar reference_code title name policy_name version_number serial_no label branch_name device_pin
    leave_type leave_type_id overtime_type request_type loan_type transaction_type rule_name kind project_code
    pay_year pay_month run_number work_date holiday_date attendance_status day_type shift_name shift_id first_in last_out punched_at
    worked_minutes lateness_minutes early_out_minutes overtime_minutes required_minutes clocked_minutes variance_minutes
    old_in old_out requested_in requested_out leave_year starts_at ends_at starts_on ends_on period_start period_end start_time end_time
    effective_date effective_from effective_to duration hours days requested_minutes quantity_days
    opening_days accrued_days used_days adjusted_days remaining_days
    basic_salary gross_salary total_income total_deductions net_salary principal_amount outstanding_amount amount currency multiplier
    employee_status job_role department section work_location project hire_date manager_id supervisor_id * status state entry_status payroll_status payroll_inclusion approval_status run_status source
    reason note notes memo review_note content submitted_at decided_at created_at reviewed_at`.split(/\s+/);
  const rank = k => order.includes(k) ? order.indexOf(k) : order.indexOf('*');
  const byRank = keys => [...keys].sort((a,b)=>rank(a)-rank(b));

  function details(obj) {
    if(obj===null || typeof obj!=='object')return esc(obj);
    if(Array.isArray(obj))return obj.map(item=>`<div class="item">${details(item)}</div>`).join('')||'—';
    const keys=byRank(Object.keys(obj)).filter(k=>!['company_id','read_only','source_payload'].includes(k)&&!(k==='id'&&/^archive-/.test(obj[k]))&&!(k==='employee_id'&&obj.employee));
    return `<dl>${keys.map(k=>{
      const nested=obj[k]&&typeof obj[k]==='object';
      return `<dt>${esc(label(k))}</dt><dd${nested?' class="nested"':''}>${nested?details(obj[k]):`<bdi>${show(obj,k)}</bdi>`}</dd>`;}).join('')}</dl>`;
  }
  const field = (k,type='text',val='',optional=false) => {
    const attrs = `name="${k}" ${optional?'':'required'}`;
    const extra = optional?t(' (اختياري)',' (optional)'):'';
    if (k==='employee_id' && people.size) {
      const chosen = person(val);
      return `<label>${label(k)}${extra}<input type="text" data-person list="people" dir="auto" autocomplete="off" ${optional?'':'required'}
        placeholder="${t('اكتب الاسم أو الرقم الوظيفي','Type a name or employee number')}" value="${esc(chosen?entry(chosen):val?'#'+val:'')}"><input type="hidden" name="${k}" value="${esc(val??'')}"></label>`;
    }
    if (choices[k]?.length && !Array.isArray(type)) type = [['','—'],...choices[k]];
    const control = Array.isArray(type)
      ? `<select ${attrs}>${type.map(([id,n])=>`<option value="${esc(id)}" ${String(id)===String(val)?'selected':''}>${esc(n)}</option>`).join('')}</select>`
      : `<input ${attrs} type="${type}" ${type==='file'?'accept=".xlsx"':`value="${esc(val)}"`} ${type==='number'?'min="1"':type==='password'?'autocomplete="current-password"':''}>`;
    return `<label>${label(k)}${extra}${control}</label>`;
  };
  const submit = title => `<button class="primary" type="submit">${esc(title)}</button>`;
  const errorBox = '<div role="alert"></div>';
  let actions = [], user, view, group, filters, page, busy=false;
  const can = p => user.permissions.includes(p);
  function button(text, action, style='', icon='') {
    const id = actions.push(action)-1;
    return `<button type="button" class="${style}" data-action="${id}">${icon?`<i class="fa-solid fa-${icon}" aria-hidden="true"></i><span>${esc(text)}</span>`:esc(text)}</button>`;
  }
  function modal(title, body, ok, callback) {
    $('dialog')?.remove();
    root.insertAdjacentHTML('beforeend',`<dialog aria-label="${esc(title)}"><form><h2>${esc(title)}</h2><div class="body">${body}</div>${errorBox}<div class="bar">${button(t('إغلاق','Close'),()=> $('dialog').close())}${ok?submit(ok):''}</div></form></dialog>`);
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
      if(value!=='') values[key]=form.elements.namedItem(key).type==='number'||key==='employee_id'||key in lists?Number(value):value;
    }
    if(form.run) run(()=>form.run(values));
  };
  root.oninput=root.onchange=e=>{
    const box=e.target;
    if(!box.matches('[data-person]'))return;
    const found=findPerson(box.value);
    box.nextElementSibling.value=found?found.id:'';
    box.setCustomValidity(box.value.trim()&&!found?t('اختر الموظف من القائمة','Choose an employee from the list'):'');
    if(e.type==='change'&&found)box.value=entry(found);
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
    const first=routes[location.pathname.split('/').pop().split('.')[0]] || 'home';
    // Staff open their own requests from the company money pages.
    await openView(['loans','expenses'].includes(first)&&user.employee_id&&!can('payroll.read_all')?'mine':first);
  }
  async function signOut(){try{await api.logout();}finally{login();}}
  const today = new Date();
  const iso = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  function openView(key, params={}, section=group) {
    view=key;page=1;
    // A page such as Corrections is in two sections. Stay in the one the user is in.
    group=groups[section]?.includes(key)?section:['draft','runs','policies'].includes(key)?3:groups.findIndex(g=>g.includes(key));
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
    ['employees','employee','imports'],
    ['attendance','corrections','overtime','entries','shifts','assignments','holidays','devices','events','mappings'],
    ['requests','balances','transactions','leaverules'],
    ['periods','payslips','packages','adjustments','deductions','loans','finance','mine'],
    ['approvals','requests','corrections','overtime','finance','cycles']
  ];
  const sections=[t('شؤون الموظفين','People'),t('الحضور والورديات','Attendance & shifts'),t('الإجازات','Leave'),t('الرواتب والتمويل','Pay & finance'),t('الموافقات','Approvals')];
  // One line under each title says what the page is for.
  const about={
    employees:['كل الموظفين. اضغط الملف الوظيفي لعرض بيانات الموظف.','Everyone in the company. Open Employee profile to see a person.'],
    attendance:['أول حضور وآخر انصراف لكل يوم.','First check-in and last check-out for each day.'],
    corrections:['طلبات الموظفين لإضافة بصمة نسوها أو تعديل وقت خاطئ. الموافقة تعدّل يوم الحضور.','Requests to add a forgotten punch or fix a wrong time. Approving one updates that attendance day.'],
    shifts:['مواعيد العمل المتاحة في الشركة.','The working hours the company uses.'],
    assignments:['الوردية المحددة لكل موظف وتاريخ بدايتها.','Which shift an employee works, and from which date.'],
    holidays:['العطلات الرسمية التي لا تُحسب أيام عمل.','Public holidays that are not working days.'],
    devices:['أجهزة البصمة المتصلة بالنظام.','Fingerprint devices connected to the system.'],
    events:['البصمات كما وصلت من الجهاز قبل اعتمادها في الحضور.','Raw punches from the devices, before they count as attendance.'],
    mappings:['ربط رقم الموظف على جهاز البصمة باسمه.','Links a number on the device to an employee.'],
    requests:['طلبات الإجازة والأذونات. المعلّق منها يمكن الموافقة عليه أو رفضه.','Leave and excuse requests. Pending ones can be approved or rejected.'],
    balances:['الأيام المستحقة والمستخدمة والمتبقية لكل نوع إجازة.','Days given, used and left for each leave type.'],
    transactions:['كل حركة أضافت أو خصمت أياماً من الرصيد.','Every change that added or took days from a balance.'],
    overtime:['طلبات العمل الإضافي التي تحتاج قراراً.','Overtime requests that need a decision.'],
    entries:['ساعات العمل الإضافي المسجلة.','Overtime hours already recorded.'],
    finance:['طلبات السلف والتعويضات والخصومات.','Loan, reimbursement and deduction requests.'],
    mine:['اطلب قرضاً أو سلفة أو مصاريف، وتابع حالة طلباتك.','Ask for a loan, an advance or an expense, and follow your requests.'],
    periods:['كل فترة لها مسودة رواتب واحدة. افتحها لمراجعة قسائم الموظفين.','Each period has one payroll draft. Open it to review the payslips.'],
    payslips:['راتب الموظف شهراً بشهر.','An employee\'s pay, month by month.'],
    packages:['الراتب المتفق عليه: الأساسي والبدلات. ليست قسيمة شهرية.','The agreed salary: basic pay and allowances. This is not a monthly payslip.'],
    adjustments:['مبالغ تُضاف أو تُخصم من راتب فترة معينة.','Amounts added to or taken from pay in one period.'],
    deductions:['خصومات مقترحة بسبب التأخير أو الغياب.','Deductions suggested for lateness or absence.'],
    loans:['القروض والسلف والمتبقي منها.','Loans and advances, and what is left to repay.'],
    approvals:['كل ما ينتظر قرارك في مكان واحد: الإجازات والإضافي وتصحيح الحضور والطلبات المالية.','Everything waiting for your decision in one place: leave, overtime, attendance corrections and money requests.'],
    cycles:['من يوافق على كل نوع طلب، وبأي ترتيب.','Who approves each kind of request, and in what order.'],
    leaverules:['أيام كل نوع إجازة وشروط طلبه.','Days and conditions for each leave type.']
  };
  // An approver chosen in a cycle may hold no approval grant. Others need no link to an empty inbox.
  // A view leaves the tabs too when every menu item that opens it is hidden in api.js.
  const parked = k => {
    const pages=Object.keys(routes).filter(page=>routes[page]===k);
    return pages.length>0 && pages.every(page=>(api.parked||[]).includes(page));
  };
  const offered = k => allowed(k) && (k!=='approvals'||view===k||can('leave.approve')) && (view===k||!parked(k));
  const workspace=window.hrWorkspace({t,field,get,can,user:()=>user,table,button,openView,esc,iso,root,details,modal,post,render,labels,people:()=>[...people.values()],entry});
  Object.assign(titles,workspace.titles);
  Object.assign(routes,workspace.routes);
  const approvals=window.hrApprovals({t,field,get,user:()=>user,button,openView,esc,root,details,modal,post,labels,person,fullName,duration,show});
  Object.assign(titles,approvals.titles);
  Object.assign(routes,approvals.routes);
  const reports=window.hrReports({t,field,get,can,user:()=>user,table,columns,button,openView,esc,iso,root});
  const allowed = key => {
    if (['employees','headcount','terminated','daily','monthly','cumulative','custom'].includes(key) && !can('reports.read')) return false;
    if(approvals.titles[key])return approvals.allowed(key);
    return workspace.titles[key]?workspace.allowed(key):reports.permissions[key]?reports.allowed(key):sources()[key][2].split(' ').some(can);
  };
  const tabs = keys => keys.filter(offered).map(k=>button(name(k),()=>openView(k),view===k?'primary':'')).join('');
  const byEmployee = ['employee','balances','transactions','assignments','packages','payslips'];
  function filterFields() {
    const number=k=>field(k,'number',filters[k]??'');
    const employee=field('employee_id','number',filters.employee_id??user.employee_id??'');
    if(view==='employees')return field('search','text',filters.search??'',true);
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
      return row?`${esc(row.first_in?.slice(11,16))} – ${esc(row.last_out?.slice(11,16))}<small>${esc(row.attendance_status&&word(row.attendance_status))}</small>`:t('لا يوجد سجل اليوم','No record today');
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

  // Shift and leave cards, on the dashboard for the signed-in employee and on every profile.
  const days=[['الاثنين','Mon'],['الثلاثاء','Tue'],['الأربعاء','Wed'],['الخميس','Thu'],['الجمعة','Fri'],['السبت','Sat'],['الأحد','Sun']];
  const isoDay = d => d.getDay()||7;
  function shiftCard(assignments,shifts,title){
    const day=iso(today);
    const current=assignments.find(a=>a.effective_from<=day&&(!a.effective_to||a.effective_to>=day));
    const next=[...assignments].reverse().find(a=>a.effective_from>day);
    const shift=current&&shifts.find(s=>s.id===current.shift_id);
    const hours=s=>s.start_time?.slice(0,5)==='00:00'&&s.end_time>='23:55'?t('ساعات مرنة','Flexible hours'):
      `<bdi dir="ltr">${esc(s.start_time?.slice(0,5))} – ${esc(s.end_time?.slice(0,5))}</bdi>${s.crosses_midnight?` <small>${t('تنتهي في اليوم التالي','ends next day')}</small>`:''}`;
    let body=`<p class="none">${t('لا توجد وردية محددة. راجع الموارد البشرية.','No shift is assigned. Ask HR.')}</p>`;
    if(shift){
      body=`<div class="figure">${hours(shift)}</div><p><bdi>${esc(shift.name)}</bdi> · ${t('منذ','since')} <bdi>${esc(current.effective_from)}</bdi></p>`;
      if(shift.days_off.length){
        const first=new Date(today);
        first.setDate(first.getDate()-(isoDay(first)+1)%7);
        body+=`<ol class="week">${Array.from({length:7},(_,i)=>{
          const d=new Date(first);
          d.setDate(d.getDate()+i);
          const off=shift.days_off.includes(isoDay(d));
          return `<li class="${off?'off':''}" ${iso(d)===day?'aria-current="date"':''}><span>${t(...days[isoDay(d)-1])}</span><b>${d.getDate()}</b><small>${off?t('راحة','Off'):t('عمل','Work')}</small></li>`;
        }).join('')}</ol>`;
      }else body+=`<p class="none">${t('أيام الراحة غير مسجلة لهذه الوردية.','Days off are not recorded for this shift.')}</p>`;
    }
    if(next)body+=`<p>${t('الوردية التالية','Next shift')}: <bdi>${esc(next.shift_name)}</bdi> · ${t('من','from')} <bdi>${esc(next.effective_from)}</bdi></p>`;
    return `<section class="panel"><h2>${title}</h2>${body}</section>`;
  }
  function leaveCard(balances,title){
    const years=balances.map(b=>Number(b.leave_year)), now=today.getFullYear();
    const year=years.includes(now)?now:Math.max(...years.filter(y=>y<now));
    const rows=balances.filter(b=>Number(b.leave_year)===year);
    const line=b=>{
      const used=Number(b.used_days), left=Number(b.remaining_days), total=used+left;
      const share=total>0?Math.min(100,Math.max(0,used/total*100)):0;
      const amount=n=>`<bdi>${esc(amountOf(Math.round(n*100)/100,'days'))}</bdi>`;
      return `<li><div><b><bdi>${esc(b.name)}</bdi></b><strong>${amount(left)} <small>${t('متبقي','left')}</small></strong></div>
        <div class="meter" aria-hidden="true"><i style="inline-size:${share}%"></i></div>
        <div><span>${t('المستخدم','Used')}: ${amount(used)}</span><span>${t('الإجمالي','Total')}: ${amount(total)}</span></div></li>`;
    };
    return `<section class="panel"><h2>${title}${rows.length?` · ${year}`:''}</h2>${rows.length?`<ul class="leave">${rows.map(line).join('')}</ul>`:
      `<p class="none">${t('لا يوجد رصيد إجازات مسجل.','No leave balance is recorded.')}</p>`}</section>`;
  }
  async function personCards(eid,shiftTitle,leaveTitle){
    const failed=title=>`<section class="panel"><h2>${title}</h2><p class="none">${t('تعذر التحميل','Unavailable')}</p></section>`;
    const parts=await Promise.all([
      can('attendance.read')&&Promise.all([get('/shifts/assignments?employee_id='+eid),get('/shifts')]).then(([a,s])=>shiftCard(a.assignments,s.shifts,shiftTitle)).catch(()=>failed(shiftTitle)),
      can('employees.read')&&get('/leaves/balances/'+eid).then(b=>leaveCard(b.balances,leaveTitle)).catch(()=>failed(leaveTitle))
    ]);
    return parts.filter(Boolean).join('');
  }
  async function own(){
    if(!user.employee_id)return;
    const html=await personCards(user.employee_id,t('ورديتي','My shift'),t('إجازاتي','My leave'));
    if(view!=='home'||!html)return;
    $('#own').innerHTML=`<div class="pair">${html}</div>`+(can('leave.request')?`<div class="bar start shortcuts">${button(t('طلب إجازة','Request leave'),()=>openView('requests'),'primary','plane-departure')}${can('employees.read')?button(t('بياناتي الشخصية','My details'),()=>openView('employee',{employee_id:user.employee_id}),'','id-card'):''}</div>`:'');
  }

  // Company figures for administrators. The API refuses everyone else.
  const count=n=>Number(n).toLocaleString('en',{maximumFractionDigits:1});
  const dayName=day=>new Intl.DateTimeFormat(t('ar-EG','en-GB'),{weekday:'short',day:'numeric',month:'short',numberingSystem:'latn'}).format(new Date(day+'T12:00'));
  const tableView=(heads,rows)=>`<details><summary>${t('عرض كجدول','Show as a table')}</summary><div class="scroll plain"><table><thead><tr>${heads.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r=>`<tr>${r.map(c=>`<td><bdi>${esc(c)}</bdi></td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  function barList(rows,most){
    const known=rows.filter(r=>r.name), rest=known.slice(most), top=known.slice(0,most);
    if(rest.length)top.push({name:t('أخرى','Other'),value:rest.reduce((n,r)=>n+r.value,0)});
    const unknown=rows.find(r=>!r.name);
    if(unknown)top.push({name:t('غير مسجل','Not recorded'),value:unknown.value,quiet:true});
    const max=Math.max(...top.map(r=>r.value));
    return `<ul class="hbars">${top.map(r=>`<li class="${r.quiet?'quiet':''}"><span><bdi>${esc(r.name)}</bdi></span><b>${count(r.value)}</b><i style="inline-size:${r.value/max*100}%"></i></li>`).join('')}</ul>`;
  }
  function attendanceChart(rows){
    const by=new Map(rows.map(r=>[r.work_date,r])), days=[];
    for(const d=new Date(rows[0].work_date+'T12:00'),end=rows.at(-1).work_date;iso(d)<=end;d.setDate(d.getDate()+1)){
      const r=by.get(iso(d));
      days.push({day:iso(d),people:Number(r?.people||0),none:Number(r?.no_check_out||0)});
    }
    const peak=Math.max(...days.map(d=>d.people)), step=[5,10,25,50,100,250,500,1000].find(n=>peak/n<=4)||5000, top=Math.ceil(peak/step)*step;
    const ticks=Array.from({length:top/step+1},(_,i)=>i*step);
    const every=Math.ceil(days.length/5);
    return `<div class="legend"><span><i></i>${t('حضور وانصراف','In and out')}</span><span><i class="two"></i>${t('بدون انصراف','No check-out')}</span></div>
      <p class="readout" id="readout"></p>
      <div class="plot" role="img" aria-label="${t('عدد الموظفين المسجل حضورهم كل يوم. الأرقام في الجدول أسفل الرسم.','Employees recorded each day. The numbers are in the table below.')}">
        ${ticks.map(n=>`<span class="tick" style="inset-block-end:${n/top*100}%"><b>${count(n)}</b></span>`).join('')}
        <div class="cols">${days.map((d,i)=>`<div data-i="${i}"><i class="two" style="block-size:${d.none/top*100}%"></i><i style="block-size:${(d.people-d.none)/top*100}%"></i></div>`).join('')}</div></div>
      <div class="dates">${days.map((d,i)=>`<span>${i%every===0?Number(d.day.slice(8))+'/'+Number(d.day.slice(5,7)):''}</span>`).join('')}</div>`+
      tableView([t('اليوم','Day'),t('الموظفون','Employees'),t('حضور وانصراف','In and out'),t('بدون انصراف','No check-out')],[...days].reverse().map(d=>[dayName(d.day),d.people,d.people-d.none,d.none]))+
      `<script type="application/json" id="days">${JSON.stringify(days)}</`+'script>';
  }
  function readDays(){
    const box=$('.cols');
    if(!box)return;
    const days=JSON.parse($('#days').textContent);
    const pick=i=>{
      box.querySelector('.on')?.classList.remove('on');
      box.children[i].classList.add('on');
      const d=days[i];
      $('#readout').innerHTML=`<b>${esc(dayName(d.day))}</b> · ${count(d.people)} ${t('موظف','employees')} · ${count(d.none)} ${t('بدون انصراف','without a check-out')}`;
    };
    box.onpointerover=box.onclick=e=>{const col=e.target.closest('[data-i]');if(col)pick(Number(col.dataset.i));};
    pick(days.length-1);
  }
  async function company(){
    if(!can('reports.read')||!user.roles.some(r=>['hr_admin','payroll_admin','system_admin'].includes(r)))return;
    let data;
    // An HR service without this update has no company figures. The rest of the page still works.
    try {data=await get('/workspace/overview');}
    catch(error) {if(error.status!==404&&view==='home')$('#company').innerHTML=`<p class="note">${t('تعذر تحميل أرقام الشركة.','Company figures could not be loaded.')}</p>`;return;}
    if(view!=='home'||!$('#company'))return;
    const last=data.attendance.at(-1), waiting=data.pending;
    const total=Object.values(waiting).reduce((a,b)=>a+Number(b),0);
    const tile=(key,icon,title,value,note)=>{
      const inner=`<span>${esc(title)}</span><strong>${count(value)}</strong><small>${note}</small>`;
      return offered(key)?`<button type="button" class="stat" data-action="${actions.push(()=>openView(key))-1}"><i class="fa-solid fa-${icon}" aria-hidden="true"></i>${inner}</button>`:
        `<div class="stat"><i class="fa-solid fa-${icon}" aria-hidden="true"></i>${inner}</div>`;
    };
    const kinds=[['leave',t('إجازات','Leave')],['leave_zenhr',t('إجازات معلقة في ZenHR','Leave pending in ZenHR')],['attendance_correction',t('تصحيح حضور','Attendance corrections')],['overtime',t('عمل إضافي','Overtime')],['financial',t('طلبات مالية','Financial')]]
      .map(([k,name])=>({name,value:Number(waiting[k])})).filter(r=>r.value).sort((a,b)=>b.value-a.value);
    const leave=data.leave_days.map(r=>({name:r.name,value:Number(r.days)}));
    const departments=data.departments.map(r=>({name:(en?r.name_en:r.name_ar)||r.name_en,value:Number(r.total)}));
    const panel=(title,sub,body)=>`<section class="panel"><h2>${title}</h2><p class="about">${sub}</p>${body}</section>`;
    const nothing=`<p class="none">${t('لا توجد بيانات بعد.','No data yet.')}</p>`;
    $('#company').innerHTML=`<div class="stats">${
      tile('employees','users',t('الموظفون الحاليون','Current employees'),data.active_employees,t('على رأس العمل','Employed now'))+
      tile('attendance','fingerprint',last&&last.work_date===data.date?t('حضروا اليوم','Clocked in today'):t('حضور آخر يوم مسجل','Clocked in, last recorded day'),last?.people||0,last?esc(dayName(last.work_date)):t('لا يوجد سجل','No record'))+
      tile('requests','plane-departure',t('في إجازة اليوم','On leave today'),data.away_today,t('إجازات معتمدة','Approved leave'))+
      tile('approvals','hourglass-half',t('طلبات معلقة','Pending requests'),total,t('كل الأنواع','All types'))}</div>
      <div class="charts">${panel(t('الحضور اليومي','Daily attendance'),t('٣٠ يوماً حتى آخر يوم مسجل. المس أي يوم لعرض أرقامه.','30 days up to the last recorded day. Touch a day to see its numbers.'),last?attendanceChart(data.attendance):nothing)}
      ${panel(t('الطلبات المعلقة','Pending requests'),t('ما ينتظر قراراً الآن','Waiting for a decision now'),kinds.length?barList(kinds,5):nothing)}
      ${panel(t('الموظفون حسب القسم','Employees by department'),t('الموظفون الحاليون','Current employees'),departments.length?barList(departments,7):nothing)}
      ${panel(t('أيام الإجازة والغياب','Leave and absence days'),t('أيام معتمدة حسب النوع في آخر ٩٠ يوماً','Approved days by type, last 90 days'),leave.length?barList(leave,6):nothing)}</div>`;
    readDays();
  }

  const icons={employees:'users',employee:'id-card',imports:'file-import',attendance:'fingerprint',corrections:'pen-to-square',overtime:'business-time',entries:'clock-rotate-left',shifts:'clock',
    assignments:'calendar-days',holidays:'umbrella-beach',devices:'network-wired',events:'inbox',mappings:'link',requests:'plane-departure',balances:'scale-balanced',transactions:'list-ul',leaverules:'book',
    periods:'calendar',payslips:'file-invoice-dollar',packages:'sack-dollar',adjustments:'sliders',deductions:'circle-minus',loans:'hand-holding-dollar',finance:'money-bill-transfer',mine:'receipt',approvals:'list-check',cycles:'diagram-project'};
  function dashboard(){
    // Approvals repeats pages from other sections, so only its own pages are listed.
    return groups.map((keys,i)=>{
      const links=keys.filter(offered).filter(k=>i!==4||['approvals','cycles'].includes(k));
      return links.length?`<section class="panel"><h2>${sections[i]}</h2><div class="tiles">${links.map(k=>button(name(k),()=>openView(k,{},i),'',icons[k])).join('')}</div></section>`:'';
    }).join('');
  }
  async function render(message='') {
    actions=[];
    const related=groups[group]||[];
    root.innerHTML=`<header class="bar head"><div><div class="eyebrow">GEM / HR</div><h1>${name(view)}</h1>${about[view]?`<p class="about">${esc(t(...about[view]))}</p>`:''}</div>
      <div class="bar"><b>${esc(user.username)}</b>${view==='home'?'':button(name('home'),()=>openView('home'),'mini','house')}
      ${button(t('تحديث','Refresh'),()=>{forget();return render();},'mini','rotate-right')}${api.sso?'':button(t('خروج','Sign out'),signOut)}</div></header>
      <nav>${tabs(related)}</nav><div role="status">${esc(message)}</div>${errorBox}<main></main>`;
    // On a phone the section links are one scrolling row.
    $('nav .primary')?.scrollIntoView({block:'nearest',inline:'center'});
    if(view==='home'){$('main').innerHTML='<div id="company"></div><div id="own"></div><div class="tiles" id="overview"></div>'+dashboard()+'<nav>'+tabs(Object.keys(reports.permissions))+'</nav>';await Promise.all([company(),overview(),own()]);return;}
    if(!allowed(view)){
      $('main').innerHTML=`<section class="panel">${t('ليس لديك صلاحية عرض هذا القسم','Your account cannot access this section.')}<nav>${tabs(['mine','payslips'])}</nav></section>`;
      return;
    }
    // The employee list itself is always read fresh. Search and paging reuse it.
    if(view==='employees'&&page===1&&!filters.search)forget();
    $('main').textContent=t('جار التحميل…','Loading…');
    try {await Promise.all([loadPeople().catch(error=>{if(view==='employees'||!api.signedIn())throw error;}),loadChoices()]);}
    finally {$('main').textContent='';}
    root.insertAdjacentHTML('beforeend',peopleList());
    if(approvals.titles[view])return approvals.show(view);
    if(workspace.titles[view])return workspace.show(view,filters);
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
    try {data=view==='employees'?searchPeople():await get(path+'?'+new URLSearchParams(query));}
    finally {$('#results').textContent='';}
    const rows=data[key];
    if(view==='employee')return profile(rows);
    if(!Array.isArray(rows))throw new Error('Invalid HR response');
    const back=button(t('السابق','Previous'),()=>{page--;return render();});
    const next=button(t('التالي','Next'),()=>{page++;return render();});
    $('#results').innerHTML=notes(rows)+table(rows)+(paged?`<div class="bar">${page>1?back:''}<span>${t('صفحة','Page')} ${page}</span>${(data.more??rows.length===25)?next:''}</div>`:'');
  }
  function searchPeople(){
    const found=[...people.values()].filter(p=>matches(p,filters.search));
    return {employees:found.slice((page-1)*25,page*25),more:found.length>page*25};
  }
  // Explains a page whose rows could be misread.
  function notes(rows){
    const zero=(key,k)=>view===key&&rows.length&&rows.every(r=>Number(r[k]??r.basic_salary)===0&&Number(r.basic_salary)===0);
    const text=zero('packages','total_salary')?t('ملف ZenHR يحتوي على 0.00 لراتب هذا الموظف، لذلك تظهر أي قسيمة له من ZenHR بقيمة 0.00. إذا كان له راتب، أضف حزمة بالمبلغ الصحيح.','The ZenHR file has 0.00 as this employee\'s salary, so any payslip from ZenHR is 0.00 too. If there is a salary, add a package with the right amount.'):
      zero('payslips','net_salary')?t('القسائم موجودة لكن مبالغها 0.00، لأن راتب الموظف في ملف ZenHR هو 0.00.','The payslips exist, but their amounts are 0.00 because the salary in the ZenHR file is 0.00.'):
      view==='attendance'&&rows.some(r=>r.attendance_status==='Incomplete punches')?t('«حضور وانصراف مسجّلان» يعني أن اليوم فيه بصمة دخول وبصمة خروج. «بصمة ناقصة» يعني أن إحداهما غير موجودة، ويمكن إضافتها بطلب تصحيح حضور.','"In and out recorded" means the day has both punches. "One punch missing" means one of them is not there. A correction request can add it.'):'';
    return text?`<p class="note">${text}</p>`:'';
  }
  // Length of service in whole years and months.
  function service(from){
    const start=new Date(from+'T00:00');
    let months=(today.getFullYear()-start.getFullYear())*12+today.getMonth()-start.getMonth();
    if(today.getDate()<start.getDate())months--;
    if(!(months>0))return '';
    const years=Math.floor(months/12), rest=months%12;
    const count=(n,[one,two,few,many],[single,plural])=>!n?'':en?`${n} ${n===1?single:plural}`:n===1?one:n===2?two:`${n} ${n<11?few:many}`;
    return [count(years,['سنة','سنتان','سنوات','سنة'],['year','years']),count(rest,['شهر','شهران','أشهر','شهراً'],['month','months'])].filter(Boolean).join(t(' و',' '));
  }
  function editOwn(row){
    const names=['first_name_ar','last_name_ar','first_name_en','last_name_en'], own=row.personal;
    const types={mobile_number:'tel',phone_number:'tel',personal_email:'email',address_text:'text',birth_date:'date',
      marital_status:[['','—'],...['single','married','divorced','widowed'].map(k=>[k,word(k)])]};
    modal(t('تعديل بياناتي','Edit my details'),`<div class="pairs">${names.map(k=>field(k,'text',row[k]??'',k.endsWith('_ar'))).join('')+
      Object.keys(types).map(k=>field(k,types[k],own[k]??'',true)).join('')}</div><p class="note">${t('التعديل يظهر هنا فوراً ولا يصل إلى ZenHR. لتعديل الوظيفة أو المدير أو تاريخ التعيين راجع الموارد البشرية.',
      'Changes show here at once and are not sent to ZenHR. For your job, manager or hire date, ask HR.')}</p>`,t('حفظ','Save'),
      // An emptied box clears the value, so send every field.
      data=>{
        if(['mobile_number','phone_number'].some(k=>data[k]&&!/^\+?\d[\d ()-]{5,24}$/.test(data[k].trim())))
          throw new Error(t('اكتب رقم الهاتف بأرقام إنجليزية، مثل 01001234567','Use digits for the phone number, for example 01001234567'));
        return post('/employees/me',Object.fromEntries([...names,...Object.keys(types)].map(k=>[k,data[k]??''])));
      });
  }
  async function profile(row){
    const other=nameIn(row,en?'ar':'en'), shown=fullName(row)||row.employment_no;
    const letters=shown.split(/\s+/).slice(0,2).map(w=>w[0]).join(en?'':' ').toUpperCase();
    // Names replace internal numbers. An HR service without them still sends only the numbers.
    const place=(k,number,always)=>k in row?(row[k]!=null||always)&&[k,row]:row[number]!=null&&[number,row];
    const list=items=>`<dl>${items.filter(Boolean).map(([k,from,html])=>`<dt>${esc(label(k))}</dt><dd>${from[k]==null||from[k]===''?`<span class="none">${t('غير مسجل','Not recorded')}</span>`:html||`<bdi>${show(from,k)}</bdi>`}</dd>`).join('')}</dl>`;
    const boss=k=>[k,row,row[k]&&person(row[k])?button(entry(person(row[k])),()=>openView('employee',{employee_id:row[k]}),'link'):row[k.replace('_id','_name')]?`<bdi>${esc(row[k.replace('_id','_name')])}</bdi>`:''];
    const long=row.hire_date&&row.employee_status!=='terminated'?service(row.hire_date):'';
    const link=(key,title=name(key))=>allowed(key)?button(title,()=>openView(key,{employee_id:row.id})):'';
    const own=row.personal, status=own?.marital_status;
    const personal=own?`<section class="panel wide"><div class="bar"><h2>${t('البيانات الشخصية','Personal details')}</h2>${row.can_edit?button(t('تعديل بياناتي','Edit my details'),()=>editOwn(row),'primary','pen'):''}</div>
      ${list([['mobile_number',own],['phone_number',own],['personal_email',own],['address_text',own],['birth_date',own],['marital_status',own,status&&esc(word(status))]])}
      <p class="none">${t('تظهر لصاحب الملف وللموارد البشرية فقط.','Only this employee and HR can see these.')}</p></section>`:'';
    $('#results').innerHTML=`<div class="who"><div class="face" aria-hidden="true">${esc(letters)}</div><div>
        <h2 dir="auto">${esc(shown)}</h2>${other&&other!==shown?`<p dir="auto">${esc(other)}</p>`:''}
        <p>${[row.job_role,row.department].filter(Boolean).map(x=>`<bdi>${esc(x)}</bdi>`).join(' · ')}</p></div>
        <div class="facts">${show(row,'employee_status')}<span>${t('رقم وظيفي','Employee no.')} <b>${esc(row.employment_no)}</b></span>${long?`<span>${t('مدة الخدمة','Service')} <b>${esc(long)}</b></span>`:''}</div></div>
      <div class="bar start">${link('attendance')+link('balances')+link('packages')+link('payslips')}</div>
      <div class="pair"><section class="panel"><h2>${t('الوظيفة','Job')}</h2>${list([place('job_role','job_role_id',true),place('department','department_id',true),place('section','section_id'),
        place('work_location','location_id',true),place('project','project_id'),['hire_date',row],row.assignment_from!==row.hire_date&&['assignment_from',row]])}</section>
      <section class="panel"><h2>${t('الإدارة والتواصل','Reporting and contact')}</h2>${list([boss('manager_id'),row.supervisor_id!=null&&boss('supervisor_id'),['user_email',row]])}</section></div>
      ${personal}<div class="pair" id="cards"></div>`;
    const cards=await personCards(row.id,t('الوردية','Shift'),t('الإجازات','Leave'));
    if($('#cards'))$('#cards').innerHTML=cards;
  }
  function cell(row,k){
    // Today's check-out may still come, so only earlier days are called missing.
    const missing=view==='attendance'&&k==='last_out'&&!row.last_out&&row.first_in&&row.work_date<iso(today);
    return missing?t('لم يُسجَّل انصراف','No check-out recorded'):show(row,k);
  }
  // On a phone each row becomes a card, so every value carries its column name.
  const labelled=(title,html)=>`<td data-label="${esc(title)}"${html==='—'?' class="nil"':''}><bdi>${html}</bdi></td>`;
  function table(rows,only){
    if(!rows.length)return `<div class="empty">${t('لا توجد سجلات','No records found')}</div>`;
    const shown=columns(rows).filter(c=>!only||only.includes(c.key));
    return `<div class="scroll"><table><thead><tr>${shown.map(c=>`<th>${esc(c.title)}</th>`).join('')}<th class="acts">${t('إجراءات','Actions')}</th></tr></thead>
      <tbody>${rows.map(row=>`<tr>${shown.map(c=>labelled(c.title,c.html(row))).join('')}<td class="acts">${rowActions(row)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  // These numbers are typed into other HR forms, so they stay visible.
  const numbered=['periods','runs','policies','categories','devices'];
  function columns(rows){
    const keys=new Set(rows.flatMap(Object.keys)), has=k=>rows.some(r=>r[k]!=null);
    const named=keys.has('first_name_en')||keys.has('first_name_ar');
    const owner=row=>named?row:person(row.employee_id)||numbers.get(String(row.employment_no));
    const out=[], add=(key,html,title=label(key))=>out.push({key,title,html});
    // Someone who sees only their own records needs no name on each one.
    const onlyMine=people.size===1&&!named&&rows.every(r=>r.employee_id===user.employee_id);
    if((named||has('employee_id')||has('employment_no'))&&!byEmployee.includes(view)&&!onlyMine){
      const known=rows.some(owner), number=row=>row.employment_no??owner(row)?.employment_no;
      if(known||!has('employment_no'))add('employee_id',row=>{
        const p=owner(row);
        return p?`<b>${esc(fullName(p)||null)}</b>`:row.employee_id!=null?esc('#'+row.employee_id):'—';
      },label('employee'));
      if(known||has('employment_no'))add('employment_no',row=>esc(number(row)));
    }
    if(['unit','requested_days','requested_hours'].some(has)){
      add('duration',row=>esc(duration(row)));
      for(const k of ['unit','requested_days','requested_hours','requested_minutes'])keys.delete(k);
      if(has('unit'))keys.delete('amount');
    }
    const skip=k=>['employment_no','employee_id','company_id','created_by','updated_by','approved_by','reviewed_by','read_only','first_name_en','last_name_en','first_name_ar','last_name_ar'].includes(k)||
      (k==='id'&&!numbered.includes(view))||(k==='source'&&view==='requests')||['zenhr_status','decision','decision_note','decided_by','decided_at','run_id'].includes(k)||(k==='leave_type_id'&&view==='balances')||(k==='is_provisional'&&!rows.some(r=>r[k]))||
      (k.endsWith('_id')&&!['manager_id','supervisor_id'].includes(k)&&!(choices[k]?.length&&!has(k.replace('_id','_name'))));
    for(const k of keys)if(!skip(k)&&(has(k)||(view==='attendance'&&k==='last_out'))&&!rows.some(r=>r[k]&&typeof r[k]==='object'))add(k,row=>cell(row,k));
    return out.sort((a,b)=>rank(a.key)-rank(b.key));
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
  async function requestMoney(kind){
    let types;
    try {({types}=await get('/financial/requestable-types'));}
    catch(error) {if(error.status===404)throw new Error(t('هذا الطلب يحتاج تحديث خدمة الموارد البشرية أولاً.','This request needs the HR service update first.'));throw error;}
    const rule=types.find(x=>x.request_type===kind);
    if(!rule)throw new Error(t('هذا الطلب غير متاح في شركتك.','Your company does not offer this request.'));
    const most=rule.max_installments, loan=rule.direction==='loan';
    const limits=[
      rule.minimum_service_days&&t(`بعد ${rule.minimum_service_days} يوماً من الخدمة`,`After ${rule.minimum_service_days} days of service`),
      rule.frequency_days&&t(`مرة كل ${rule.frequency_days} يوماً`,`Once every ${rule.frequency_days} days`),
      loan&&most&&(most===1?t('السداد على قسط واحد','Repaid in 1 installment'):t(`حتى ${most} قسطاً`,`Up to ${most} installments`)),
      rule.maximum_amount&&t(`بحد أقصى ${Number(rule.maximum_amount)} جنيه`,`At most ${Number(rule.maximum_amount)} EGP`),
      kind==='reimbursement'&&t('سلّم الإيصال للموارد البشرية. لا يمكن رفعه هنا بعد.','Give the receipt to HR. It cannot be uploaded here yet.')
    ].filter(Boolean);
    modal(word(kind),(limits.length?`<p class="note">${limits.map(esc).join('<br>')}</p>`:'')+field('amount')+
      (loan?(most===1?'':field('installment_count','number'))+field('first_installment_date','date'):'')+field('notes','text','',!rule.notes_required)+
      `<p class="note">${t('الطلب يُحفظ هنا ولا يصل إلى ZenHR.','This request is saved here. It is not sent to ZenHR.')}</p>`,
      t('إرسال الطلب','Submit request'),data=>post('/financial/requests',{...(loan&&most===1?{installment_count:1}:{}),...data,request_type:kind}));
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
    if(view==='mine'&&own)return [['personal_loan',t('طلب قرض','Request a loan')],['salary_advance',t('طلب سلفة','Request an advance')],['reimbursement',t('طلب مصاريف','Claim an expense')]]
      .map(([kind,title])=>button(title,()=>requestMoney(kind),'primary')).join('');
    if(['payslips','periods','packages'].includes(view)){
      const other={payslips:'packages',packages:'payslips'}[view];
      return (other&&filters.employee_id?button(name(other),()=>openView(other,{employee_id:filters.employee_id})):'')+`<p>${t('اعتماد وصرف الرواتب معطلان.','Payroll approval and payment are disabled.')}</p>`;
    }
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
    const detailPaths={loans:'/financial/loans/',payslips:'/payroll/payslips/',draft:'/payroll/payslips/'};
    const info=button(t('تفاصيل','Details'),async()=>modal(name(view),['finance','mine'].includes(view)?await approvals.money(id):details(detailPaths[view]?await get(detailPaths[view]+id):row)+
      (['requests','overtime','corrections'].includes(view)&&typeof id==='number'?await approvals.progress(id):'')));
    const extra=workspace.rowTools(view,row,info,filters);
    if(extra)return extra;
    if(view==='devices')return deviceActions(row);
    if(view==='employees')return button(name('employee'),()=>openView('employee',{employee_id:id}));
    if(view==='balances'&&can('leave.approve'))return button(name('transactions'),()=>openView('transactions',{employee_id:filters.employee_id,year:row.leave_year,leave_type_id:row.leave_type_id}));
    if(view==='events'&&!row.employee_id)return button(name('mappings'),()=>openView('mappings',{device_id:row.device_id}))+info;
    if(view==='events'&&row.employee_id&&!row.punch_id)return button(preview,()=>reconcile(row))+info;
    if(view==='mappings'&&!row.effective_to)return add(t('إنهاء الربط','Close mapping'),`/devices/${filters.device_id}/mappings/${id}/close`,details(row)+field('effective_to','date'));
    if(view==='periods')return button(name('adjustments'),()=>openView('adjustments',{period_id:id}))+info;
    if(view==='requests'&&row.read_only&&can('leave.approve')&&row.employee_id!==user.employee_id)return approvals.zenhrActions(row)+info;
    if(row.status!=='pending')return info;
    if(row.employee_id===user.employee_id){
      if(view==='requests')return button(t('إلغاء الطلب','Cancel request'),()=>confirmAction(name(view),`/leaves/requests/${id}/cancel`,{},row),'warn')+info;
      return info;
    }
    const paths={
      requests:can('leave.approve')&&'/leaves/requests',
      overtime:can('overtime.approve')&&user.roles.some(role=>['hr_admin','system_admin'].includes(role))&&'/overtime/requests',
      corrections:can('attendance.manage')&&'/attendance/corrections'
    };
    if(view==='finance')return button(name('approvals'),()=>openView('approvals'),'primary')+info;
    if(!paths[view])return info;
    return ['approve','reject'].map((op,i)=>{
      const title=i?t('رفض','Reject'):t('موافقة','Approve');
      return button(title,()=>{
        confirmAction(title,paths[view]+'/'+id+'/decision',{decision:op},row);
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
