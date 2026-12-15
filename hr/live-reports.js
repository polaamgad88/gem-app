'use strict';
  window.hrReports = ({t,field,get,can,user,table,button,openView,esc,iso,root})=>{
    const permissions={
      headcount:'employees.read',terminated:'employees.read',daily:'attendance.read',monthly:'attendance.read',
      cumulative:'attendance.read',locations:'attendance.manage',carry:'leave.approve',
      discipline:'attendance.manage payroll.manage',expenses:'payroll.read_all payroll.read_own',
      misc:'payroll.read_all payroll.read_own',custom:'employees.read attendance.read',
      tasks:'leave.approve attendance.manage overtime.approve payroll.read_all'
    };
    const allowed=k=>permissions[k].split(' ').some(can);
    async function all(path,key,params={}){
      const rows=[];
      for(let page=1;page<=100;page++){
        const query=new URLSearchParams({...params,page,page_size:100});
        const batch=(await get(path+'?'+query))[key];
        if(!Array.isArray(batch))throw new Error('Unexpected HR response');
        rows.push(...batch);
        if(batch.length<100)return rows;
      }
      throw new Error(t('قلل نطاق التقرير','Narrow the scope to fewer than 10,000 rows.'));
    }
    function summarize(rows,keys,metrics=[]){
      const groups=new Map();
      for(const row of rows){
        const id=JSON.stringify(keys.map(k=>row[k]));
        if(!groups.has(id))groups.set(id,{...Object.fromEntries(keys.map(k=>[k,row[k]])),records:0});
        const record=groups.get(id);
        record.records++;
        for(const k of metrics){
          if(record[k]===null)continue;
          record[k]=row[k]==null?null:(record[k]||0)+Number(row[k]);
        }
      }
      return [...groups.values()];
    }
    async function load(key,data){
      if(key==='headcount'||key==='terminated'){
        const rows=await all('/employees','employees');
        return key==='headcount'?summarize(rows,['employee_status','is_provisional']):rows.filter(r=>r.employee_status==='terminated');
      }
      if(key==='locations')return (await get('/devices')).devices.map(({branch_name,label,timezone,enabled})=>({branch_name,label,timezone,enabled}));
      if(key==='discipline')return (await get('/payroll/deduction-rules')).rules;
      if(key==='carry')return (await all('/leaves/ledger','transactions',data)).filter(r=>r.transaction_type==='carryover');
      if(key==='expenses'||key==='misc'){
        const rows=can('payroll.read_all')?await all('/financial/requests','requests'):(await get('/financial/requests/mine')).requests;
        return key==='expenses'?rows.filter(r=>r.request_type==='reimbursement'):rows;
      }
      if(key==='custom'&&data.source==='employees')return all('/employees','employees');
      let params={from:data.from,to:data.to};
      if(key==='daily')params={from:data.date,to:data.date};
      if(key==='monthly'){
        const [year,month]=data.month.split('-').map(Number);
        params={from:data.month+'-01',to:iso(new Date(year,month,0))};
      }
      const rows=await all('/attendance','attendance',params);
      if(key==='monthly'||key==='cumulative')return summarize(rows,['employee_id','employment_no'],['worked_minutes','lateness_minutes','early_out_minutes','overtime_minutes']);
      return rows;
    }
    async function tasks(){
      const queues=[
        ['leave.approve','/leaves/requests','requests','requests',t('إجازة','Leave')],
        ['attendance.manage','/attendance/corrections','corrections','corrections',t('تصحيح','Correction')],
        ['overtime.approve','/overtime/requests','requests','overtime',t('إضافي','Overtime')],
        ['payroll.read_all','/financial/requests','requests','finance',t('مالي','Financial')]
      ];
      let html='';
      for(const [permission,path,key,view,title] of queues){
        if(!can(permission))continue;
        const rows=(await all(path,key)).filter(r=>r.status==='pending');
        html+=button(title+' · '+rows.length,()=>openView(view))+table(rows.slice(0,20));
      }
      return html;
    }
    async function show(key,data={}){
      const today=iso(new Date());
      const input=(k,type,val)=>field(k,type,data[k]??val);
      const options=[];
      if(can('employees.read'))options.push(['employees',t('موظفون','Employees')]);
      if(can('attendance.read'))options.push(['attendance',t('حضور','Attendance')]);
      let fields='';
      if(key==='custom')fields=input('source',options,options[0][0]);
      if(key==='custom'||key==='cumulative')fields+=input('from','date',today.slice(0,8)+'01')+input('to','date',today);
      if(key==='daily')fields=input('date','date',today);
      if(key==='monthly')fields=input('month','month',today.slice(0,7));
      if(key==='carry')fields=input('employee_id','number',user().employee_id||'')+input('leave_type_id','number','')+input('year','number',new Date().getFullYear());
      const panel=root.querySelector('main');
      panel.innerHTML=`<section class="panel"><p>${t('حسب نطاق صلاحياتك والسجلات المتاحة فقط','Only records visible to your account are included.')}</p>
        ${fields?`<form class="filters">${fields}<button type="submit" class="primary">${t('عرض','Show')}</button></form>`:''}
        <div id="report"></div></section>`;
      const form=panel.querySelector('form');
      if(form){
        form.run=values=>show(key,values);
        if(!form.checkValidity())return;
        data=Object.fromEntries(new FormData(form));
      }
      const output=panel.querySelector('#report');
      if(key==='tasks'){
        output.innerHTML=await tasks();
        return;
      }
      const records=await load(key,data);
      function draw(rows,page=1){
        const start=(page-1)*30;
        output.innerHTML=table(rows.slice(start,start+30))+`<div class="bar">
        ${page>1?button(t('السابق','Previous'),()=>draw(rows,page-1)):''}
        <span>${rows.length} ${t('سجل','records')}</span>
        ${start+30<rows.length?button(t('التالي','Next'),()=>draw(rows,page+1)):''}</div>`;
      }
      if(key==='custom'&&records.length){
        const cols=Object.keys(records[0]);
        output.insertAdjacentHTML('beforebegin',`<form class="filters" id="cols">${cols.map((k,i)=>`<label><input name="c${i}" type="checkbox" checked>${esc(k)}</label>`).join('')}<button type="submit">${t('تحديث الأعمدة','Apply columns')}</button></form>`);
        panel.querySelector('#cols').run=values=>{
          const selected=cols.filter((k,i)=>values['c'+i]);
          if(!selected.length)throw new Error(t('اختر عمودًا','Select a column'));
          draw(records.map(row=>Object.fromEntries(selected.map(k=>[k,row[k]]))));
        };
      }
      draw(records);
    }
    return {permissions,allowed,show};
  };
