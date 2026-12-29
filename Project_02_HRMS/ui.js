export function createApp(h,request,render,demo){
 let state,modal,error='',notice='',month='',filter='',query='',busy=false
 const api=(method,path,data)=>request(method,'/api/'+path,data,{Authorization:'Bearer '+sessionStorage.token})
 async function refresh(){
  if(sessionStorage.token)try{state=await api('GET','state');month ||=state.today.slice(0,7)}
  catch(e){error=e.message;state=null;sessionStorage.removeItem('token')}
  render()
 }
 function signout(){sessionStorage.removeItem('token');state=modal=null;error=notice=query=filter=month='';location.hash='/';render()}
 async function send(method,path,data){
  if(busy)return
  busy=true
  try{
   const result=await api(method,path,data)
   if(result?.token)sessionStorage.token=result.token
   modal=null;error='';notice=result?.token?'':'Changes saved'
   await refresh()
  }catch(e){error=e.message;render()}finally{busy=false}
 }
 const el=(tag,...c)=>h(tag,null,...c),box=(className,...c)=>h('div',{className},...c)
 const button=(label,onClick,className='primary')=>h('button',{type:'button',onClick,className},label)
 const actions=(...c)=>box('actions',...c)
 const open=(kind,row={})=>{modal={kind,row};error=notice='';render()}
 const link=(to,label,cls='')=>h('a',{href:'#/'+to,className:cls,onClick:()=>{query=filter=error=notice='';modal=null;render()}},label)
 const money=n=>'₹'+n.toLocaleString('en-IN')
 const field=(label,name,value='',kind='text',required=true)=>el('label',label,Array.isArray(kind)?
 h('select',{name,required,defaultValue:value},...kind.map(x=>h('option',{value:x[0]},x[1]))):
 h('input',{name,required,type:kind,defaultValue:value,...(kind==='number'?{min:0}:{})}))
 const form=(label,fn,...fields)=>h('form',{onSubmit:e=>{e.preventDefault();fn(Object.fromEntries(new FormData(e.currentTarget)))}},
 box('fields',...fields),error&&box('alertbox',error),h('button',{type:'submit',className:'primary'},label))
 const brand=boxBrand
 function boxBrand(){return box('brand',el('i','✳'),'Cedar')}
 function login(){
  const auth=data=>send('POST','auth/login',data)
  return box('signin',box('intro',brand(),box('art',el('b'),el('b'),el('b')),el('h1','Your team,',el('br'),'day by day.'),el('p','Teams, time off and payroll in one workspace.')),
  box('login',el('small','CEDAR  /  HRMS'),el('h1','Welcome back'),el('p','Sign in with the account created by HR.'),
  form('Sign in →',auth,field('Work email','email','','email'),field('Password','password','','password')),
  demo&&box('demo',el('p','Browser demo - use fictional data only. Choose a role'),actions(...['Admin','Manager','Employee'].map(r=>button(r,()=>auth({email:r.toLowerCase()+'@cedar.test',password:'Cedar@2026'}),'soft'))))))
 }
 function view(){
  if(!state)return login()
  const {me,today,employees,departments,attendance,leaves,payroll,limits}=state
  const admin=me.role==='Admin',staff=me.role!=='Employee'
  const pages={overview:'Overview',...(staff?{employees:'Employees',departments:'Departments'}:{}),attendance:'Attendance',leaves:'Leave requests',payroll:'Payroll',profile:'My profile'}
  let page=location.hash.slice(2)||'overview'
  if(!Object.hasOwn(pages,page))page='overview'
  const emp=id=>employees.find(p=>p._id===id),name=id=>emp(id)?.name||'Unassigned'
  const dept=id=>departments.find(t=>t._id===id)?.name||'Unassigned'
  const date=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
  const clock=d=>d?new Date(d).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'}):'—'
  const person=id=>box('person',el('i',name(id).split(' ').map(x=>x[0]).join('').slice(0,2)),el('strong',name(id)))
  const badge=s=>box('badgeStatus '+s,s)
  const table=(headers,rows)=>box('scroll',el('table',el('thead',el('tr',...headers.map(x=>el('th',x)))),el('tbody',...rows.map(r=>el('tr',...r.map(x=>el('td',x)))))),!rows.length&&box('empty','No records to show.'))
  const card=(title,body,action)=>box('panel',box('rowhead',el('h2',title),action),body)
  const teamOptions=[['','Unassigned'],...departments.map(t=>[t._id,t.name])]
  const members=t=>employees.filter(p=>p.department===t._id)
  const monthInput=h('input',{type:'month',value:month,onChange:e=>{if(e.target.value){month=e.target.value;render()}}})
  const pays=payroll.filter(r=>r.month===month)
  const total=pays.reduce((s,p)=>s+p.net,0)
  const pending=leaves.filter(r=>r.status==='Pending')
  const active=employees.filter(p=>p.active)
  const count=d=>attendance.filter(r=>r.date===d&&emp(r.employee)?.active).length
  const present=count(today)
  const stat=(text,n,sub)=>box('stat',el('span',text),el('b',n),el('small',sub))
  const shift=attendance.find(r=>r.date===today&&r.employee===me._id)
  const punch=shift?.end?badge('Completed'):button(shift?'Check out':'Check in',()=>send('POST','attendance/'+(shift?'checkout':'checkin'),{}))
  const leaveRows=rows=>table(['Employee','Type','Leave dates','Days','Status','Review'],rows.map(r=>[
   person(r.employee),r.type,el('span',date(r.from),r.days>1?' – '+date(r.to):'',el('small',r.reason)),r.days,badge(r.status),
   staff&&r.status==='Pending'&&r.employee!==me._id?actions(...['Approved','Rejected'].map(s=>button(s==='Approved'?'Approve':'Reject',()=>send('PUT','leaves/'+r._id+'/status',{status:s}),s==='Approved'?'soft':'danger'))):'—']))
  function overview(){
   const days=Array.from({length:7},(_,i)=>new Date(Date.parse(today)-(6-i)*86400000).toISOString().slice(0,10))
   return box('stack',box('stats',stat(staff?'Employees':'My account',staff?employees.length:me.role,staff?active.length+' active':dept(me.department)),stat('Present today',present,active.length-present+' absent'),stat('Pending leave',pending.length,'Awaiting review'),stat(admin?'Net payroll':'My net pay',money(total),month)),
   staff&&card('Department attendance',table(['Department','Active staff','Present today'],departments.map(d=>{const members=active.filter(p=>p.department===d._id);return [d.name,members.length,members.filter(p=>attendance.some(a=>a.employee===p._id&&a.date===today)).length]}))),
   box('charts',card('Daily attendance',box('bars',...days.map(d=>box('bar',el('b',count(d)),h('div',{className:d===today?'current':'',style:{height:(count(d)/Math.max(1,active.length)*120+3)+'px'}}),el('small',new Date(d).toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'}))))),el('small','Last 7 days')),
   staff?card('People by department',box('distribution',...departments.map(t=>el('div',box('rowhead',t.name,el('strong',members(t).length)),box('track',h('div',{style:{width:100*members(t).length/employees.length+'%'}})))),!departments.length&&'No departments yet'),link('departments','View all →')):card('My leave balance',balance())),
   card('Pending requests',leaveRows(pending.slice(0,4)),link('leaves','View all →')))
  }
  function balance(){
   return box('balance',...Object.entries(limits).map(([type,max])=>stat(type,max-leaves.filter(r=>r.employee===me._id&&r.type===type&&r.status!=='Rejected'&&r.from.startsWith(today.slice(0,4))).reduce((s,r)=>s+r.days,0),'of '+max+' days')))
  }
  function roster(){
   const rows=employees.filter(p=>(!filter||filter===p.department)&&[p.name,p.email,p.designation].join(' ').toLowerCase().includes(query.toLowerCase()))
   return card('Directory',table(['Name','Department','Designation','Status',''],rows.map(p=>[person(p._id),dept(p.department),p.designation,badge(p.active?'Active':'Inactive'),actions(button('Profile',()=>open('Profile',p),'soft'),admin&&button('Edit',()=>open('Employee',p),'soft'),admin&&p!==me&&p._id!==me._id&&button('Delete',()=>remove('employees',p),'danger'))])),
    actions(h('input',{placeholder:'Search employees',value:query,onInput:e=>{query=e.target.value;render()}}),h('select',{value:filter,onChange:e=>{filter=e.target.value;render()}},h('option',{value:''},'All departments'),...departments.map(t=>h('option',{value:t._id},t.name)))))
  }
  function remove(key,r){if(confirm('Delete '+r.name+'?'))send('DELETE',key+'/'+r._id)}
  function teams(){return box('teamgrid',...departments.map(t=>card(t.name,box('details',el('p',t.description),el('small','Manager · '+name(t.manager)),el('strong',members(t).length+' employees'),...members(t).map(p=>person(p._id))),admin&&actions(button('Edit',()=>open('Department',t),'soft'),button('Delete',()=>remove('departments',t),'danger')))),!departments.length&&'No departments yet')}
  function hours(){
   const rows=attendance.filter(r=>r.date.startsWith(month)).sort((a,b)=>b.start.localeCompare(a.start))
   return box('stack',card('Monthly attendance',table(['Employee','Days checked in','Hours worked'],employees.map(p=>{
    const shifts=rows.filter(r=>r.employee===p._id)
    return [person(p._id),shifts.length,shifts.reduce((s,r)=>s+r.hours,0).toFixed(2)]
   })),monthInput),card('Shift history',table(['Name','Date','In · IST','Out · IST','Hours'],rows.map(r=>[person(r.employee),date(r.date),clock(r.start),clock(r.end),r.end?r.hours:'—']))))
  }
  function pay(){return card('Net pay · '+money(total),table(['Employee','Basic','Allowances','Deductions','Net pay',''],pays.map(r=>[person(r.employee),...[r.basic,r.allowance,r.deduction,r.net].map(money),button('Payslip',()=>open('Salary slip',r),'soft')])),monthInput)}
  function profile(p){return box('details',person(p._id),p.designation+' · '+dept(p.department),p.email,p.phone||'No phone on file','Joined '+date(p.joined),p.role,badge(p.active?'Active':'Inactive'),p.basic!=null&&'Basic salary '+money(p.basic))}

  function dialog(){
   const {kind,row:r}=modal
   const save=(path,b)=>send(r._id?'PUT':'POST',path+(r._id?'/'+r._id:''),b)
   let content
   if(kind==='Employee')content=form(r._id?'Save changes':'Register employee',b=>save('employees',{...b,active:b.active==='yes',basic:+b.basic,allowance:+b.allowance,deduction:+b.deduction}),
    field('Full name','name',r.name),field('Email','email',r.email,'email'),field('Phone','phone',r.phone,'tel',false),field('Designation','designation',r.designation),
    field('Role','role',r.role||'Employee',['Employee','Manager','Admin'].map(x=>[x,x])),field('Department','department',r.department,teamOptions,false),
    field('Joining date','joined',r.joined||today,'date'),field('Status','active',r.active===false?'no':'yes',[['yes','Active'],['no','Inactive']]),
    ...['basic','allowance','deduction'].map(k=>field(k+' (₹)',k,r[k]||0,'number')),
    field(r._id?'New password (optional)':'Password (8+ chars)','password','','password',!r._id))
   if(kind==='Department')content=form('Save department',b=>save('departments',b),field('Name','name',r.name),field('Description','description',r.description,'text',false),field('Manager','manager',r.manager,[['','Unassigned'],...employees.filter(p=>p.role==='Manager'&&p.active).map(p=>[p._id,p.name])],false))
   if(kind==='Apply for leave')content=form('Submit request',b=>save('leaves',b),field('Type','type','Casual',Object.keys(limits).map(x=>[x,x])),field('Reason','reason'),field('From','from',today,'date'),field('To','to',today,'date'))
   if(kind==='Generate payslip')content=form('Generate',b=>{month=b.month;save('payroll',b)},field('Employee','employee','',[['','Choose employee'],...active.map(p=>[p._id,p.name])]),field('Month','month',month,'month'))
   if(kind==='Profile')content=profile(r)
   if(kind==='Salary slip')content=box('details',brand(),el('h2',name(r.employee)),emp(r.employee).email,r.month,table(['Component','Amount'],['basic','allowance','deduction','net'].map(k=>[k,money(r[k])])),button('Print / Save PDF',()=>window.print()))
   return box('overlay',box('dialog',box('rowhead',el('h2',kind),button('Close',()=>{modal=null;error='';render()},'soft')),content))
  }
  const views={overview,employees:roster,departments:teams,attendance:hours,leaves:()=>box('stack',card('My remaining days · '+today.slice(0,4),balance(),el('small','Pending requests reserve days')),card('Request history',leaveRows([...leaves].reverse()))),payroll:pay,profile:()=>card('Account details',profile(me))}
  const create={employees:'Employee',departments:'Department',leaves:'Apply for leave',payroll:'Generate payslip'}[page]
  const icons=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M9 3a4 4 0 1 0 .01 0 M17 4q6 4 0 7 M18 15q4 0 4 6','M3 21h18 M5 21V3h10v18 M15 9h5v12 M9 7h2 M9 11h2 M9 15h2','M12 3a9 9 0 1 0 .01 0 M12 7v5l4 2','M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4 M8 15l3 3 5-5','M3 5h18v15H3z M21 10h-7v5h7','M12 3a4 4 0 1 0 .01 0 M4 21a8 8 0 0 1 16 0']
  const icon=k=>h('svg',{viewBox:'0 0 24 24',width:19,height:19,fill:'none',stroke:'currentColor',strokeWidth:1.8},h('path',{d:icons[Object.keys(views).indexOf(k)]}))
  return box('shell',el('aside',brand(),el('small','WORKSPACE'),el('nav',...Object.entries(pages).map(([k,v])=>link(k,[icon(k),v],page===k?'selected':''))),box('account',person(me._id),el('small',me.role+(demo?' · Demo':'')),button('Sign out',signout,'logout'))),
   el('main',box('rowhead top',el('div',el('small',date(today)+'  ·  IST'),el('h1',pages[page])),actions(page==='overview'&&link('profile',person(me._id)),['overview','attendance'].includes(page)&&punch,create&&(admin||page==='leaves')&&button('+ '+create,()=>open(create)))),
   !modal&&error&&box('alertbox',error),notice&&box('success',notice),views[page]()),modal&&dialog())
 }
 window.addEventListener('hashchange',()=>{modal=null;error=notice='';render()})
 window.addEventListener('focus',()=>{if(state&&!modal&&!busy)refresh()})
 return {view,start:refresh,refresh}
}
