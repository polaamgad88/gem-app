'use strict';
window.hrWorkspace=({t,field,get,can,user,table,button,openView,esc,iso,root,details,modal,post,render,labels,people,entry})=>{
  const titles={draft:['مسودة الرواتب','Payroll draft'],policies:['سياسات الرواتب','Payroll policies'],
  "runs": [
    "تشغيل الرواتب",
    "Payroll runs"
  ],
  "flights": [
    "تذاكر الطيران",
    "Flight Tickets"
  ],
  "parttime": [
    "إدارة الشغل الجزئي",
    "Part-time Work"
  ],
  "trips": [
    "رحلات الشغل",
    "Business Trips"
  ],
  "reserves": [
    "التكاليف الاحتياطية الشهرية",
    "Monthly Reserved Costs"
  ],
  "allocations": [
    "توزيع مراكز التكلفة",
    "Cost Center Allocations"
  ],
  "costs": [
    "التكاليف المحسوبة والتقارير",
    "Calculated Costs & Reports"
  ],
  "timeline": [
    "الجداول الزمنية للمشاريع",
    "Project Timelines"
  ],
  "comparison": [
    "تقرير مقارنة الجداول الزمنية",
    "Timeline Comparison Report"
  ],
  "summary": [
    "تقرير ملخص المشروع",
    "Project Summary Report"
  ],
  "documents": [
    "الوثائق",
    "Documents"
  ],
  "letters": [
    "خطاباتي",
    "My Letters"
  ],
  "official": [
    "إدارة الخطابات الرسمية",
    "Official Letters"
  ],
  "templates": [
    "النماذج",
    "Templates"
  ],
  "categories": [
    "فئات المستندات",
    "Document Categories"
  ],
  "feedback": [
    "دورات التقييم والتغذية الراجعة",
    "Feedback Cycles"
  ],
  "competencies": [
    "تقرير كفاءات الموظفين",
    "Employee Competencies"
  ],
  "settlement": [
    "تقرير تسوية المرتب",
    "Salary Settlement"
  ],
  "reserved": [
    "تقرير التكلفة الاحتياطية",
    "Reserved Cost"
  ],
  "bank": [
    "تقرير تصدير نموذج البنك",
    "Bank Export"
  ],
  "nonpayroll": [
    "تقرير الحركات البنكية خارج المرتبات",
    "Non-Payroll Banking"
  ],
  "movements": [
    "تقرير حركات تذاكر الطيران",
    "Flight Tickets"
  ],
  "ratio": [
    "تقرير النسبة التنافسية",
    "Compensation Competitiveness"
  ],
  "insurance": [
    "استمارة ٢ - تقرير التأمينات الاجتماعية",
    "Social Insurance Form 2"
  ]
};
  const routes={
  "finance-flights": "flights",
  "finance-parttime": "parttime",
  "finance-trips": "trips",
  "finance-reserves": "reserves",
  "finance-allocations": "allocations",
  "finance-cost-reports": "costs",
  "finance-project-timeline": "timeline",
  "finance-timeline-comparison": "comparison",
  "finance-project-summary": "summary",
  "workflow-documents": "documents",
  "workflow-letters": "letters",
  "workflow-official": "official",
  "workflow-templates": "templates",
  "workflow-categories": "categories",
  "workflow-feedback": "feedback",
  "report-competencies": "competencies",
  "report-salary-settlement": "settlement",
  "report-reserved-cost": "reserved",
  "report-bank-export": "bank",
  "report-bank-nonpayroll": "nonpayroll",
  "report-flight-movements": "movements",
  "report-competitive-ratio": "ratio",
  "report-social-insurance-2": "insurance"
};
  const fields={
  "flights": "employee_id amount",
  "trips": "employee_id ends_on amount",
  "parttime": "employee_id ends_on quantity amount",
  "reserves": "project_code amount",
  "allocations": "employee_id project_code amount",
  "timeline": "project_code ends_on amount",
  "categories": "",
  "documents": "employee_id parent_id content",
  "templates": "content",
  "official": "employee_id content",
  "feedback": "employee_id ends_on content",
  "competencies": "employee_id quantity content",
  "nonpayroll": "employee_id amount"
};

  Object.assign(labels,{title:'العنوان',reference_code:'المرجع',starts_on:'من تاريخ',ends_on:'حتى تاريخ',content:'النص',project_code:'رمز المشروع',
    parent_id:'معرّف الفئة المعتمدة',quantity:'الكمية',review_note:'ملاحظة المراجعة',benchmark:'الراتب المرجعي',run_id:'رقم التشغيل',
    employee_ids:'معرّفات الموظفين مفصولة بفواصل',source_year:'السنة السابقة',adjusted_days_delta:'فرق الرصيد',
    package_type:'نوع الحزمة',entitled_overtime:'استحقاق الإضافي',taxable:'خاضع للضريبة',month:'الشهر',components:'المكونات'});
  function allowed(k){
    if(k==='letters')return !!user().employee_id;
    return can(['categories','documents','templates','official','feedback','competencies','flights','trips','movements'].includes(k)?'employees.write':'payroll.manage');
  }
  const number=(k,v)=>field(k,'number',v);
  const area=(k,optional=false)=>`<label>${esc(t(labels[k]||k,k.replaceAll('_',' ')))}<textarea name="${k}" rows="5" maxlength="10000" ${optional?'':'required'}></textarea></label>`;
  function create(k){
    const inputs=fields[k].split(' ').filter(Boolean).map(key=>{
      if(key==='content')return area(key);
      if(key.endsWith('_id'))return number(key);
      if(key==='quantity')return `<p>${k==='parttime'?t('الكمية بالساعات','Quantity in hours'):t('الدرجة من ١٠٠','Score out of 100')}</p>`+field(key);
      return field(key,key==='ends_on'?'date':'text');
    }).join('');
    modal(t(...titles[k]),field('title')+field('reference_code')+field('starts_on','date')+inputs,t('إرسال للمراجعة','Submit for review'),data=>post('/workspace/records/'+k,data));
  }
  function csv(rows){
    const cell=value=>{
      const raw=String(value??'');
      return '"'+(/^[\s]*[=+@-]/.test(raw)?"'":'')+raw.replaceAll('"','""')+'"';
    };
    const keys=Object.keys(rows[0]);
    const lines=[keys,...rows.map(r=>keys.map(k=>r[k]))].map(line=>line.map(cell).join(','));
    const url=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;link.download='bank-review-masked.csv';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function show(k,filters={},page=1){
    if(k==='policies'){
      const data=await get('/payroll/policies');
      const add=actionForm(t('سياسة جديدة','New policy'),field('policy_name')+number('version_number')+
        field('currency','text','EGP')+field('effective_from','date')+optional('effective_to','date')+
        field('monthly_hours')+field('monthly_salary_days')+field('overtime_divisor_hours')+
        optional('proration_method')+optional('tax_method')+optional('insurance_method')+
        '<p>JSON · policy_payload</p>'+area('policy_payload',true),'/payroll/policies',values=>{
          if(values.policy_payload)values.policy_payload=JSON.parse(values.policy_payload);
          return values;
        });
      root.querySelector('main').innerHTML='<section class="panel">'+add+table(data.policies)+'</section>';
      return;
    }
    if(k==='draft')return draft(filters.run_id);
    const record=k in fields||k==='letters';
    const today=iso(new Date());
    let inputs='',hint=t('المبالغ بالجنيه. الاعتماد منفصل عن الرواتب والصرف.','Amounts are EGP. Review decisions never post payroll or payments.');
    if(['bank','settlement'].includes(k)){
      inputs=number('run_id',filters.run_id);
      hint=t('مراجعة فقط. لا تستخدم للتحويل البنكي.','Review only. Account numbers are masked. Do not submit to a bank.');
    }else if(['insurance','ratio'].includes(k)){
      inputs=field('date','date',filters.date||today);
      if(k==='ratio')inputs+=field('benchmark','text',filters.benchmark)+field('currency','text',filters.currency||'EGP');
      hint=k==='ratio'?t('نسبة الأساسي إلى القيمة المرجعية بنفس العملة.','Basic salary as a percentage of your benchmark in the same currency.'):
        t('بيانات حزمة الراتب للمراجعة فقط.','Salary package data for review. Official Form 2 filing is unavailable.');
    }else if(!record&&k!=='runs'){
      inputs=field('from','date',filters.from||today.slice(0,8)+'01')+field('to','date',filters.to||today);
      hint=t('المعتمد حسب تاريخ البداية بالجنيه. الفئات قد تتداخل.','Approved entries by start date in EGP. Categories can overlap.');
    }else if(k==='runs')hint=t('حسابات أولية فقط. الاعتماد والصرف معطلان.','Unverified drafts. Approval and payment are disabled.');
    else if(['letters','official','templates','documents','categories','feedback'].includes(k))
      hint=t('سجل نصي. الخطابات المعتمدة تظهر للموظف.','Text records only. Employees see their approved official letters.');
    const panel=root.querySelector('main');
    panel.innerHTML=`<section class="panel"><p>${hint}</p>${inputs?`<form class="filters">${inputs}<button type="submit">${t('عرض','Show')}</button></form>`:''}
      ${k in fields?button(t('إضافة سجل','New record'),()=>create(k),'primary'):''}<div id="records"></div></section>`;
    const form=panel.querySelector('form');
    if(form){
      form.run=data=>show(k,data);
      if(!form.checkValidity())return;
      filters=Object.fromEntries(new FormData(form));
    }
    const url='/workspace/'+(record?'records/':'reports/')+k;
    const data=await get(url+'?'+new URLSearchParams({...filters,page,page_size:30}));
    const rows=data.records;
    panel.querySelector('#records').innerHTML=table(rows)+`<div class="bar">${page>1?button(t('السابق','Previous'),()=>show(k,filters,page-1)):''}
      ${k==='bank'&&rows.length?button(t('تصدير الصفحة المحجوبة','Export masked page'),()=>csv(rows)):''}
      ${rows.length===30?button(t('التالي','Next'),()=>show(k,filters,page+1)):''}</div>`;
  }
  async function draft(id){
    const {run,payslips}=await get('/payroll/runs/'+id);
    const sum=key=>payslips.reduce((n,s)=>n+Number(s[key]),0).toLocaleString('en',{minimumFractionDigits:2,maximumFractionDigits:2});
    const zero=payslips.filter(s=>Number(s.net_salary)===0).length;
    const card=(title,value)=>`<article><span>${title}</span><strong><bdi>${value}</bdi></strong></article>`;
    root.querySelector('main').innerHTML=`<div class="tiles figures">${card(t('الفترة','Period'),String(run.pay_month).padStart(2,'0')+'/'+run.pay_year)+
        card(t('عدد القسائم','Payslips'),payslips.length)+card(t('إجمالي الاستحقاقات','Total income'),sum('total_income'))+
        card(t('إجمالي الخصومات','Total deductions'),sum('total_deductions'))+card(t('إجمالي الصافي','Total net pay'),sum('net_salary'))}</div>
      <section class="panel"><p class="note">${run.source_report_name?t('هذه المسودة مستوردة من ZenHR للمراجعة فقط، ولا يُعاد حسابها هنا.','This draft came from ZenHR. It is for review only and is not recalculated here.'):
        t('هذه المسودة أُنشئت هنا. تحتاج سياسة رواتب مفعّلة وحزمة راتب لكل موظف قبل حسابها من صفحة تشغيل الرواتب.','This draft was created here. It needs an active payroll policy and a salary package for each employee before you calculate it in Payroll runs.')}
        ${zero?`<br>${t('قسائم صافيها 0.00','Payslips with 0.00 net pay')}: <b>${zero}</b>`:''}</p>
      ${run.source_report_name?'':`<div class="bar start">${button(t(...titles.runs),()=>openView('runs'))+button(t(...titles.policies),()=>openView('policies'))}</div>`}
      ${table(payslips)}</section>`;
  }
  function review(k,row){
    if(!(k in fields)||row.state!=='pending'||row.created_by===user().user_id||row.employee_id===user().employee_id)return '';
    return ['approved','rejected'].map((decision,i)=>{
      const title=i?t('رفض','Reject'):t('موافقة','Approve');
      return button(title,()=>modal(title,details(row)+field('review_note'),title,data=>post(`/workspace/records/${k}/${row.id}/decision`,{...data,decision})),i?'warn':'primary');
    }).join('');
  }

  const confirm=t('تأكيد','Confirm');
  const optional=(k,type='text')=>field(k,type,'',true);
  const dates=()=>number('year')+number('month');
  function actionForm(title,inputs,path,convert=data=>data){
    return button(title,()=>modal(title,inputs,t('مراجعة','Review'),data=>{
      const values=convert(data);
      modal(title,details(values),confirm,async()=>{
        const result=await get(path,values);
        await render(t('تم الحفظ','Saved'));
        modal(title,details(result));
      });
    }));
  }
  // Accounts without the employee list still type the numbers.
  function chooser(){
    return people().length?`<h3>${t('الموظفون','Employees')}</h3><div class="choices">${people().map(p=>
      `<label><input type="checkbox" data-pick value="${p.id}"><bdi>${esc(entry(p))}</bdi></label>`).join('')}</div>`:field('employee_ids');
  }
  function employeeForm(row){
    return actionForm(row?t('تعديل الاسم','Edit name'):t('إضافة موظف','Add employee'),
      (row?'':field('employment_no')+field('hire_date','date'))+
      ['first_name_en','last_name_en','first_name_ar','last_name_ar'].map(k=>field(k,'text',row?.[k]||'',k.endsWith('_ar'))).join(''),
      '/workspace/employees'+(row?'/'+row.id:''));
  }
  function packageForm(eid){
    const flags=['entitled_overtime','taxable','personal_exemption','family_exemption','is_resident'];
    const yesNo=[['','—'],['yes',t('نعم','Yes')],['no',t('لا','No')]];
    return actionForm(t('إضافة حزمة بتاريخ سريان','Add effective package'),
      number('employee_id',eid)+field('effective_from','date')+field('package_type',[['','—'],['net','Net'],['gross','Gross']])+
      field('basic_salary')+field('currency','text','EGP')+flags.map(k=>field(k,yesNo)).join('')+
      optional('social_insurance_salary')+optional('social_insurance_currency')+optional('social_insurance_rule')+
      optional('social_insurance_participation_date','date')+optional('personal_exemption_amount')+optional('family_exemption_amount')+
      optional('other_exemption_amount')+optional('salary_count','number')+
      '<p>JSON · [{"component_id":1,"amount":"100.00"}]</p>'+area('components',true),
      '/payroll/salary-packages',data=>{
        for(const k of flags)data[k]=data[k]==='yes';
        if(data.components)data.components=JSON.parse(data.components);
        return data;
      });
  }
  function tools(view,filters){
    const own=user();
    if(view==='employees'&&can('employees.write'))return employeeForm();
    if(view==='shifts'&&can('attendance.manage'))return actionForm(t('وردية جديدة','New shift'),
      field('name')+field('start_time','time')+field('end_time','time')+'<p>ISO 1–7 · 5,6</p>'+optional('days_off'),'/shifts',
      data=>({...data,days_off:data.days_off?data.days_off.split(',').map(Number):[]}));
    if(view==='balances'&&can('leave.approve')&&own.roles.some(role=>['hr_admin','system_admin'].includes(role))){
      return actionForm(t('فتح رصيد','Open balance'),number('employee_id',filters.employee_id)+number('leave_type_id')+number('year')+field('opening_days')+field('accrued_days'),'/leaves/balances')+
        actionForm(t('استحقاق شهري للشركة','Accrue company balances'),dates(),'/leaves/balances/accrue')+
        actionForm(t('ترحيل سنوي للشركة','Carry over company balances'),number('source_year'),'/leaves/balances/carryover');
    }
    if(view==='packages'&&can('payroll.manage'))return packageForm(filters.employee_id);
    if(view==='periods'&&can('payroll.manage'))return actionForm(t('فترة جديدة','New period'),dates(),'/payroll/periods')+
      button(t(...titles.runs),()=>openView('runs'))+button(t(...titles.policies),()=>openView('policies'));
    return '';
  }
  function rowTools(view,row,info,filters){
    if(view in titles){
      if(view==='policies'&&row.status==='draft')return info+actionForm(t('تفعيل السياسة','Activate policy'),
        details(row)+field('effective_from','date',row.effective_from),'/payroll/policies/'+row.id+'/activate');
      if(view==='runs'){
        const path='/payroll/runs/'+row.id;
        return button(t('فتح المسودة','Open draft'),()=>openView('draft',{run_id:row.id}),'primary')+
          (row.status==='draft'&&!row.imported?actionForm(t('تثبيت السياسة','Snapshot policy'),details(row)+number('policy_id'),path+'/policy-snapshot')+
          actionForm(t('حساب مسودة','Calculate draft'),chooser()+
          '<p>JSON · employment_allocations / component_allocations</p>'+area('employment_allocations',true)+area('component_allocations',true),
          path+'/calculate',data=>{
            const ticked=[...root.querySelectorAll('dialog [data-pick]:checked')].map(n=>Number(n.value));
            data.employee_ids=people().length?ticked:data.employee_ids.split(',').map(Number);
            if(!data.employee_ids.length)throw new Error(t('اختر موظفًا واحدًا على الأقل','Choose at least one employee'));
            for(const k of ['employment_allocations','component_allocations'])if(data[k])data[k]=JSON.parse(data[k]);
            return data;
          }):'');
      }
      return info+review(view,row);
    }
    if(view==='employees'&&can('employees.write'))return button(t('الملف الوظيفي','Employee profile'),()=>openView('employee',{employee_id:row.id}))+employeeForm(row);
    if(view==='balances'&&can('leave.approve')&&user().roles.some(role=>['hr_admin','system_admin'].includes(role))&&row.balance_id)
      return button(t('حركات الإجازات','Leave ledger'),()=>openView('transactions',{employee_id:Number(filters.employee_id),year:row.leave_year,leave_type_id:row.leave_type_id}))+
        actionForm(t('تسوية','Adjust balance'),details(row)+field('adjusted_days_delta')+field('reason'),'/leaves/balances/'+row.balance_id+'/adjust');
    if(view==='periods'&&can('payroll.manage'))return (row.run_id?button(t('فتح المسودة','Open draft'),()=>openView('draft',{run_id:row.run_id}),'primary'):
      button(t('إنشاء مسودة','Create draft'),()=>modal(t('إنشاء مسودة','Create draft'),details(row),confirm,async()=>
        openView('draft',{run_id:(await get('/payroll/runs',{period_id:row.id})).run_id})),'primary'))+
      button(t('التسويات','Adjustments'),()=>openView('adjustments',{period_id:row.id}))+info;
    return '';
  }
  return {routes,titles,allowed,show,tools,rowTools};
};
