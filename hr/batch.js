// Prepare suggestions in memory. Only an administrator can approve exact pairs.
window.setupGemBatch = function({state, users, t, api, notice, load}) {
  const $ = id => document.getElementById(id);
  const form=$('batch');
  $('batchTitle').textContent=t('Set up employee access in bulk','إعداد صلاحيات الموظفين دفعة واحدة');
  $('instructions').textContent=t(
    'Review unique work email suggestions or paste two columns from Excel (employment number, GEM ID). Check each identity against your records. Managers need an active HR team. GEM admins receive employee access only.',
    'راجع اقتراحات البريد الوظيفي أو الصق عمودين من إكسل (الرقم الوظيفي، معرّف GEM). تحقق من الهويات. المدير يحتاج إلى فريق مسجل، ومسؤول GEM يحصل على صلاحيات الموظف فقط.');
  $('pairs').placeholder=t('Keep leading zeros, e.g. 013,72','احتفظ بالأصفار مثل 013,72');
  $('allLabel').textContent=t('I verified all eligible matches','تحققت من كل المطابقات المؤهلة');
  $('batchEvidence').placeholder=t('Review reference','مرجع المراجعة');
  $('applyBatch').textContent=t('Review and link','مراجعة وربط');
  form.reset();
  const available=state.employees.filter(e=>!e.user_id && !e.is_provisional && ['active','on_leave'].includes(e.employee_status));
  const assigned=new Set(state.employees.filter(e=>e.provider===state.provider).map(e=>e.gem_user_id));
  const key=value=>String(value||'').trim().toLowerCase();
  const unique=(list,fn,id)=>list.filter(item=>fn(item)===id).length===1;
  function preview() {
    const rows=$('pairs').value.trim();
    const candidates=rows ? rows.split(/\r?\n/).map(line=>{
      const parts=line.trim().split(/[,;\t]/).map(s=>s.trim());
      const e=available.find(item=>String(item.employment_no)===parts[0]);
      const u=parts.length===2 && users.find(item=>String(item.user_id)===parts[1]);
      return {e,u,label:line};
    }) : available.map(e=>{
      const email=key(e.user_email);
      const u=email.includes('@') && unique(state.employees,x=>key(x.user_email),email) &&
        unique(users,x=>key(x.email),email) && users.find(x=>key(x.email)===email);
      return {e,u,label:e.employment_no+' · '+e.employee_name};
    });
    const list=$('review');
    list.replaceChildren();
    $('selectAll').checked=false;
    const valid=[];
    for (const {e,u,label} of candidates) {
      const item=document.createElement('label');
      if (e && u && !assigned.has(u.user_id) &&
          unique(candidates,x=>x.e,e) && unique(candidates,x=>x.u,u)) {
        const box=document.createElement('input');
        box.type='checkbox';
        item.append(box,' '+e.employment_no+' · '+e.employee_name+' ↔ '+u.username+' #'+u.user_id);
        valid.push({box,pair:{employee_id:e.employee_id,employment_no:e.employment_no,gem_user_id:u.user_id}});
      } else item.textContent=t('Skipped · ','تم التجاوز · ')+label;
      list.append(item);
    }
    const update=()=>{
      const n=valid.filter(v=>v.box.checked).length;
      $('selectAll').checked=n>0 && n===valid.length;
      $('count').textContent=t('Selected','تم تحديد')+' '+n+' / '+valid.length+' · '+t('Skipped','تم التجاوز')+' '+(candidates.length-valid.length);
      $('applyBatch').disabled=n===0||n>500;
    };
    $('selectAll').onchange=()=>{for(const v of valid)v.box.checked=$('selectAll').checked;update();};
    list.onchange=update;
    update();
    form.onsubmit=async event=>{
      event.preventDefault();
      const pairs=valid.filter(v=>v.box.checked).map(v=>v.pair);
      if(!pairs.length||!confirm(t('Link verified accounts with automatic employee or manager access? ','ربط الحسابات المحددة بصلاحيات تلقائية؟ ')+pairs.length))return;
      $('applyBatch').disabled=true;
      try {
        const result=await api.request('/auth/access',{action:'batch',pairs,evidence:$('batchEvidence').value.trim(),
          provider:state.provider,company_id:state.company_id});
        await load(null,t('Accounts linked · ','تم ربط الحسابات · ')+result.linked);
      } catch(e) { notice(e.message,true);update(); }
    };
  }
  $('pairs').oninput=preview;
  preview();
};
