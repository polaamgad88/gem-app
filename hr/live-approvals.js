'use strict';
// Approval inbox, approval cycles and leave rules. The API enforces every grant.
window.hrApprovals=({t,field,get,user,button,openView,esc,root,details,modal,post,labels,person,fullName,duration,show:cell})=>{
  const titles={approvals:['طلبات بانتظار قراري','Waiting for my approval'],
    cycles:['دورات الموافقات','Approval cycles'],leaverules:['قواعد الإجازات','Leave rules']};
  const routes={'hr-approvals':'approvals','hr-cycles':'cycles','hr-leave-rules':'leaverules'};
  const hr=()=>user().roles.some(role=>['hr_admin','system_admin'].includes(role));
  const allowed=view=>view==='approvals'||hr();
  const paths={leave:'/leaves/requests/',overtime:'/overtime/requests/',attendance_correction:'/attendance/corrections/'};
  const types={leave:t('إجازة','Leave'),overtime:t('عمل إضافي','Overtime'),attendance_correction:t('تصحيح حضور','Attendance correction')};
  // Money requests follow their own steps, so they are not cycle types.
  const money={personal_loan:t('قرض','Personal loan'),salary_advance:t('سلفة','Salary advance'),reimbursement:t('مصاريف','Expense'),
    work_deduction:t('خصم عمل','Work deduction'),other_deduction:t('خصم آخر','Other deduction')};
  const who={HR:t('الموارد البشرية','HR'),Payroll:t('مسؤول الرواتب','Payroll')};
  const total=r=>r.amount==null?duration(r):`${Number(r.amount).toLocaleString('en',{minimumFractionDigits:2})} ${r.currency}`+(r.installment_count?` · ${r.installment_count} ${t('قسط',r.installment_count===1?'installment':'installments')}`:'');
  Object.assign(labels,{note:'ملاحظة',priority:'الأولوية',is_active:'مفعّلة',accrual_method:'طريقة الاستحقاق',carryover_days:'أيام الترحيل',
    overdraw_days:'أيام مسموح تجاوزها',minimum_service_months:'أقل مدة خدمة بالشهور',notice_days:'أيام الإشعار المسبق',
    max_days_per_request:'أقصى أيام للطلب',max_hours_per_request:'أقصى ساعات للطلب',max_minutes_per_day:'أقصى دقائق في اليوم',
    max_requests_per_day:'أقصى طلبات في اليوم',max_minutes_per_month:'أقصى دقائق في الشهر',max_requests_per_month:'أقصى طلبات في الشهر',
    prorate_on_hire:'التناسب من تاريخ التعيين',employee_can_request:'يمكن للموظف طلبها',after_probation:'بعد فترة الاختبار فقط',
    once_in_service:'مرة واحدة أثناء الخدمة',counts_every_day:'تُحسب العطلات وأيام الراحة',attachment_required:'المستند مطلوب',notes_required:'السبب مطلوب'});
  const panel=html=>{root.querySelector('main').innerHTML=`<section class="panel">${html}</section>`;};
  // Callers list the actions first. They are shown last, as in the other tables.
  const last=([first,...rest])=>[...rest,first], acts=(i,all)=>i===all.length-1?' class="acts"':'';
  const grid=(heads,rows)=>rows.length?`<div class="scroll"><table><thead><tr>${last(heads).map((h,i,all)=>`<th${acts(i,all)}>${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(cells=>`<tr>${last(cells).map((c,i,all)=>`<td${i===all.length-1?' class="acts"':` data-label="${esc(last(heads)[i])}"${c==='—'?' class="nil"':''}`}>${i===all.length-1?c:`<bdi>${c}</bdi>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:
    `<div class="empty">${t('لا توجد سجلات','No records found')}</div>`;
  const yesNo=(key,value)=>field(key,[['yes',t('نعم','Yes')],['no',t('لا','No')]],value?'yes':'no');
  const status={approved:t('تمت الموافقة','Approved'),rejected:t('مرفوض','Rejected'),pending:t('قيد الانتظار','Waiting'),skipped:t('تم التجاوز','Skipped')};

  async function progress(id){
    let steps;
    try {({steps}=await get('/approvals/requests/'+id));}
    catch(error) {if(error.status===404)return '';throw error;}
    return list(steps);
  }
  function list(steps){
    if(!steps.length)return '';
    return `<h3>${t('خطوات الموافقة','Approval steps')}</h3><ol class="steps">${steps.map(s=>
      `<li><b>${esc(who[s.approver]||s.approver)}</b> · ${esc(status[s.status])}${s.decided_by&&s.decided_by!==s.approver?` · ${t('بواسطة','by')} ${esc(s.decided_by)}`:''}
      ${s.comments?`<small dir="auto">${esc(s.comments)}</small>`:''}</li>`).join('')}</ol>`;
  }
  // A money request with its steps and, once approved, its installments.
  async function moneyDetails(id){
    const {request,approvals,installments}=await get('/financial/requests/'+id);
    const {id:_,employment_no,first_name_en,last_name_en,payroll_period_id,created_at,...shown}=request;
    for(const k of Object.keys(shown))if(shown[k]==null)delete shown[k];
    return details(shown)+list(approvals)+(installments.length?`<h3>${t('الأقساط','Installments')}</h3>`+
      grid([t('الحالة','Status'),t('القسط','No.'),t('التاريخ','Due'),t('القيمة','Amount')],installments.map(i=>[cell(i,'status'),i.installment_number,cell(i,'due_date'),cell(i,'amount')])):'');
  }
  async function decide(row,op,title){
    const {note_required,waiting_for,steps,step_number,...summary}=row;
    const cash=money[row.request_type];
    if(!cash)summary.request_type=types[row.request_type];
    const why=note_required?`<p>${t('هذا الطلب بانتظار','This request is waiting for')} <b dir="auto">${esc(who[waiting_for]||waiting_for)}</b>. ${t('اكتب سبب اتخاذك القرار بدلاً منه.','Say why you are deciding for them.')}</p>`:'';
    modal(title,(cash?await moneyDetails(row.id):details(summary)+await progress(row.id))+why+(steps?field('note','text','',!note_required):''),title,
      data=>cash?post(`/financial/requests/${row.id}/decision`,{comments:data.note,decision:op==='approve'?'approved':'rejected'}):
        post(paths[row.request_type]+row.id+'/decision',{...data,decision:op}));
  }
  // ZenHR stays official: a decision here is a record for HR and changes no balance.
  function decideZenhr(row,op){
    const title={approve:t('موافقة','Approve'),reject:t('رفض','Reject'),undo:t('إلغاء القرار','Undo decision')}[op];
    const {status,source,employment_no,amount,unit,...summary}=row;
    summary.duration=duration(row);
    modal(title,`<p class="note">${op==='undo'?t('سيعود الطلب معلقاً هنا. إذا كنت سجلت القرار في ZenHR فعدّله هناك أيضاً.','The request goes back to pending here. If you entered the decision in ZenHR, change it there too.'):
      t('يُحفظ القرار هنا فقط ولا يصل إلى ZenHR. سجّل نفس القرار في ZenHR أيضاً، ورصيد الإجازات يتغير بعد تحديث البيانات منه.','This is saved here only. It is not sent to ZenHR. Enter the same decision in ZenHR too. The leave balance changes after the next ZenHR data update.')}</p>`+
      details(summary)+(op==='undo'?'':field('note','text','',true)),title,
      data=>post(`/leaves/zenhr-requests/${row.id.replace('archive-','')}/decision`,{...data,decision:op}));
  }
  function zenhrActions(row){
    // An HR service without this update does not send zenhr_status.
    if(String(row.zenhr_status).toLowerCase()!=='pending')return '';
    if(row.decision)return button(t('إلغاء القرار','Undo decision'),()=>decideZenhr(row,'undo'));
    return button(t('موافقة','Approve'),()=>decideZenhr(row,'approve'),'primary')+button(t('رفض','Reject'),()=>decideZenhr(row,'reject'),'warn');
  }
  async function inbox(){
    const {approvals,zenhr=[]}=await get('/approvals/pending');
    const mine=approvals.filter(r=>!r.note_required), others=approvals.filter(r=>r.note_required);
    const when=(r,k)=>esc(r[k]?r[k].slice(0,r.requested_days!=null?10:16).replace('T',' '):null);
    const owner=r=>person(r.employee_id)&&fullName(person(r.employee_id))||r.employee;
    const queue=rows=>grid([t('إجراءات','Actions'),t('الموظف','Employee'),t('الرقم الوظيفي','Employee no.'),t('الطلب','Request'),t('من','From'),t('إلى','To'),t('المدة','Amount'),t('السبب','Reason'),t('الخطوة','Step')],
      rows.map(r=>[button(t('موافقة','Approve'),()=>decide(r,'approve',t('موافقة','Approve')),'primary')+button(t('رفض','Reject'),()=>decide(r,'reject',t('رفض','Reject')),'warn'),
        `<b>${esc(owner(r))}</b>`,esc(r.employment_no),esc(money[r.request_type]||types[r.request_type])+(r.detail?' · '+esc(r.detail):''),when(r,'starts_at'),when(r,'ends_at'),esc(total(r)),esc(r.reason),
        r.steps?`${r.step_number}/${r.steps} · ${esc(who[r.waiting_for]||r.waiting_for)}`:t('قرار واحد','One decision')]));
    const count=n=>` <span class="tag">${n}</span>`;
    panel(`<h2>${t('بانتظار قراري','Waiting for me')}${count(mine.length)}</h2>`+(mine.length?queue(mine):`<p class="none">${t('لا يوجد طلب جديد ينتظر قرارك.','No new request is waiting for you.')}</p>`));
    if(others.length)root.querySelector('main').insertAdjacentHTML('beforeend',
      `<section class="panel"><h2>${t('بانتظار آخرين','Waiting for others')}${count(others.length)}</h2>${queue(others)}</section>`);
    if(zenhr.length)root.querySelector('main').insertAdjacentHTML('beforeend',
      `<section class="panel"><h2>${t('إجازات معلقة في ZenHR','Leave still pending in ZenHR')}${count(zenhr.length)}</h2>
      <p class="note">${t('القرار يُحفظ هنا فقط. سجّله في ZenHR أيضاً.','A decision is saved here only. Enter it in ZenHR too.')}</p>${
      grid([t('إجراءات','Actions'),t('الموظف','Employee'),t('الرقم الوظيفي','Employee no.'),t('الإجازة','Leave'),t('من','From'),t('إلى','To'),t('المدة','Amount')],
        zenhr.map(r=>[zenhrActions(r),`<b>${esc(person(r.employee_id)&&fullName(person(r.employee_id))||'#'+r.employment_no)}</b>`,esc(r.employment_no),esc(r.leave_type),cell(r,'starts_at'),cell(r,'ends_at'),esc(duration(r))]))}</section>`);
  }

  const kinds={department:t('القسم','Department'),section:t('الشعبة','Section'),location:t('موقع العمل','Work location'),
    job_role:t('المسمى الوظيفي','Job role'),employee:t('الموظف','Employee'),leave_type:t('نوع الإجازة','Leave type')};
  const manager=t('المدير المباشر','Direct manager'), unset=t('لم يتم اختيار شخص','No person chosen');
  async function cycles(){
    const data=await get('/approvals/cycles');
    const named=(kind,id)=>data.options[kind].find(o=>o.id===id)?.name||'#'+id;
    const step=s=>s.approver_kind==='manager'?manager:s.approver_user_id?named('user',s.approver_user_id):unset;
    const reach=c=>c.scopes.length?[...new Set(c.scopes.map(s=>s.kind))].map(k=>
      `${kinds[k]}: ${c.scopes.filter(s=>s.kind===k).map(s=>named(k,s.id)).join('، ')}`).join(' + '):t('الشركة كلها','Whole company');
    panel(`<p>${t('يُستخدم أول دورة مفعّلة تطابق الموظف حسب الأولوية. الرقم الأصغر أولاً. التعديل يخص الطلبات الجديدة فقط.','The first active cycle that matches the employee is used, lowest priority number first. Changes apply to new requests only.')}</p>
      <div class="bar">${button(t('دورة جديدة','New cycle'),()=>edit(null,data),'primary')}</div>`+
      grid([t('إجراءات','Actions'),t('الدورة','Cycle'),t('نوع الطلب','Request'),t('الحالة','Status'),t('الأولوية','Priority'),t('تنطبق على','Applies to'),t('الخطوات','Steps')],
        data.cycles.map(c=>[button(t('تعديل','Edit'),()=>edit(c,data)),esc(c.name),esc(types[c.request_type]),
          `<span class="tag">${c.is_active?t('مفعّلة','On'):t('متوقفة','Off')}</span>`,c.priority,esc(reach(c)),c.steps.map((s,i)=>`${i+1}. ${esc(step(s))}`).join('<br>')])));
  }
  function edit(cycle,data){
    const count=5, people=data.options.user.map(u=>['u'+u.id,u.name]);
    const steps=Array.from({length:count},(_,i)=>{
      const s=cycle?.steps[i];
      const value=!s?(cycle||i?'':'manager'):s.approver_kind==='manager'?'manager':s.approver_user_id?'u'+s.approver_user_id:'user';
      return `<label>${t('الخطوة','Step')} ${i+1}<select name="step${i}">${[['','—'],['manager',manager],['user',unset],...people].map(([id,n])=>
        `<option value="${esc(id)}" ${id===value?'selected':''}>${esc(n)}</option>`).join('')}</select></label>
        <label>${t('تجاوز بعد أيام (اختياري)','Skip after days (optional)')}<input name="skip${i}" type="number" min="1" max="90" value="${esc(s?.skip_after_days??'')}"></label>`;
    }).join('');
    const scopes=Object.entries(kinds).map(([kind,title])=>{
      const chosen=new Set(cycle?.scopes.filter(s=>s.kind===kind).map(s=>s.id));
      return `<details ${chosen.size?'open':''}><summary>${title} · ${chosen.size||t('الكل','All')}</summary><div class="choices">${data.options[kind].map(o=>
        `<label><input type="checkbox" data-kind="${kind}" value="${o.id}" ${chosen.has(o.id)?'checked':''}><span dir="auto">${esc(o.name)}</span></label>`).join('')||'—'}</div></details>`;
    }).join('');
    modal(cycle?cycle.name:t('دورة جديدة','New cycle'),field('name','text',cycle?.name||'')+field('request_type',Object.entries(types),cycle?.request_type)+
      field('priority','number',cycle?.priority??100)+yesNo('is_active',cycle?.is_active)+
      `<h3>${t('الخطوات بالترتيب','Steps in order')}</h3><div class="pairs">${steps}</div>
      <h3>${t('تنطبق على','Applies to')}</h3><p>${t('اتركها بدون اختيار لتشمل الشركة كلها. يجب أن يطابق الموظف كل فئة تختار منها.','Leave everything unticked for the whole company. An employee must match every group you tick in.')}</p>${scopes}`,
      t('حفظ','Save'),values=>{
        const chosen=[];
        for(let i=0;i<count;i++){
          const value=values['step'+i], wait=values['skip'+i];
          if(!value)continue;
          chosen.push({approver_kind:value==='manager'?'manager':'user',approver_user_id:/^u\d/.test(value)?Number(value.slice(1)):null,skip_after_days:wait??null});
        }
        return post('/approvals/cycles'+(cycle?'/'+cycle.id:''),{name:values.name,request_type:values.request_type,priority:values.priority,
          is_active:values.is_active==='yes',steps:chosen,
          scopes:[...root.querySelectorAll('dialog [data-kind]:checked')].map(n=>({kind:n.dataset.kind,id:Number(n.value)}))});
      });
  }

  const methods={annual:t('رصيد السنة من بدايتها','Whole year at its start'),daily:t('استحقاق يومي','Builds up daily'),
    monthly:t('استحقاق شهري','Builds up monthly'),none:t('بدون رصيد','No balance')};
  const flags=['prorate_on_hire','employee_can_request','after_probation','once_in_service','counts_every_day','attachment_required','notes_required'];
  const limits=['max_days_per_request','max_hours_per_request','max_minutes_per_day','max_requests_per_day','max_minutes_per_month','max_requests_per_month'];
  const caption=k=>t(labels[k],k.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase()));
  async function leaverules(){
    const data=await get('/leaves/policies');
    const bands=p=>p.bands.length?p.bands:p.entitlement_days==null?[]:[{from_service_years:0,entitlement_days:p.entitlement_days}];
    const yearly=p=>bands(p).map(b=>b.from_service_years?`${t('من','from')} ${b.from_service_years} ${t('سنوات','years')}: ${Number(b.entitlement_days)}`:`${Number(b.entitlement_days)} ${t('يوم','days')}`).join('<br>')||'—';
    const conditions=p=>[
      !p.employee_can_request&&t('تسجلها الموارد البشرية فقط','Only HR can record it'),
      p.after_probation&&t('بعد فترة الاختبار','After probation'),
      p.minimum_service_months&&`${t('بعد خدمة','After')} ${p.minimum_service_months} ${t('شهر','months of service')}`,
      p.once_in_service&&caption('once_in_service'),
      p.notice_days&&`${caption('notice_days')}: ${p.notice_days}`,
      Number(p.overdraw_days)&&`${caption('overdraw_days')}: ${Number(p.overdraw_days)}`,
      Number(p.carryover_days)&&`${caption('carryover_days')}: ${Number(p.carryover_days)}`,
      ...limits.map(k=>p[k]!=null&&`${caption(k)}: ${Number(p[k])}`),
      p.counts_every_day&&caption('counts_every_day'),p.attachment_required&&caption('attachment_required'),p.notes_required&&caption('notes_required')
    ].filter(Boolean).map(esc).join('<br>')||'—';
    panel(`<p>${t('كل تغيير يُضاف كإصدار جديد بتاريخ سريان. الإصدارات السابقة والأرصدة لا تتغير.','Each change is added as a new version from a date. Earlier versions and balances stay as they are.')}</p>
      <div class="bar">${button(t('قاعدة جديدة','New rule'),()=>rule(null,data,bands),'primary')}</div>`+
      grid([t('إجراءات','Actions'),t('الإجازة','Leave'),t('ساري من','From'),t('الاستحقاق','Entitlement'),t('أيام السنة','Days per year'),t('الشروط','Conditions')],
        data.policies.map(p=>[button(t('إصدار جديد','New version'),()=>rule(p,data,bands)),esc(p.leave_type),esc(p.effective_from),esc(methods[p.accrual_method]),yearly(p),conditions(p)])));
  }
  function rule(policy,data,bands){
    const old=policy?bands(policy):[];
    const whole=(k,value)=>`<label>${esc(caption(k))}<input name="${k}" type="number" min="0" step="any" value="${esc(value??'')}"></label>`;
    const rows=Array.from({length:3},(_,i)=>`<label>${t('من سنوات خدمة','From years of service')}<input name="years${i}" type="number" min="0" max="60" value="${esc(old[i]?.from_service_years??(i?'':0))}"></label>
      <label>${t('أيام السنة','Days per year')}<input name="days${i}" type="number" min="0" max="366" step="any" value="${esc(old[i]?Number(old[i].entitlement_days):'')}"></label>`).join('');
    modal(policy?policy.leave_type:t('قاعدة جديدة','New rule'),field('leave_type_id',data.leave_types.map(x=>[x.id,x.name]),policy?.leave_type_id)+field('effective_from','date')+
      field('accrual_method',Object.entries(methods),policy?.accrual_method||'annual')+`<div class="pairs">${rows}
      ${['carryover_days','overdraw_days','minimum_service_months','notice_days'].map(k=>whole(k,policy?Number(policy[k]||0):0)).join('')}${limits.map(k=>whole(k,policy?.[k]==null?'':Number(policy[k]))).join('')}
      ${flags.map(k=>yesNo(k,policy?policy[k]:['prorate_on_hire','employee_can_request'].includes(k))).join('')}</div>`,t('حفظ','Save'),values=>{
        const body={leave_type_id:Number(values.leave_type_id),effective_from:values.effective_from,accrual_method:values.accrual_method,bands:[]};
        if(body.accrual_method!=='none')for(let i=0;i<3;i++)if(values['days'+i]!=null)
          body.bands.push({from_service_years:values['years'+i]??0,entitlement_days:String(values['days'+i])});
        for(const k of ['carryover_days','overdraw_days'])body[k]=String(values[k]??0);
        for(const k of ['minimum_service_months','notice_days'])body[k]=values[k]??0;
        for(const k of limits)if(values[k]!=null)body[k]=/minutes|requests/.test(k)&&!/per_request$/.test(k)?values[k]:String(values[k]);
        for(const k of flags)body[k]=values[k]==='yes';
        return post('/leaves/policies',body);
      });
  }
  async function show(view){
    try {await ({approvals:inbox,cycles,leaverules})[view]();}
    catch(error) {
      if(error.status!==404)throw error;
      // The HR service may not have the approvals update yet. Say so instead of opening another page.
      panel(`<p>${t('هذه الصفحة تحتاج تحديث خدمة الموارد البشرية أولاً.','This page needs the HR service update first.')}</p>`+
        (view==='approvals'?`<div class="bar start">${button(t('طلبات الإجازة','Leave requests'),()=>openView('requests'))}</div>`:''));
    }
  }
  return {titles,routes,allowed,show,progress,money:moneyDetails,zenhrActions};
};
