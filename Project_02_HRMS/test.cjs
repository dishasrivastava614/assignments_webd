const call=require('./harness.cjs'),assert=require('node:assert/strict')
let n=0
async function run(){
 async function hit(who,method,path,body,status=200){
  const r=await call(method,'/api/'+path,body,who)
  assert.equal(r.status,status,path+' '+r.raw.slice(0,120))
  n++
  return r.raw?JSON.parse(r.raw):null
 }
 const login=async role=>(await hit(null,'POST','auth/login',{email:role+'@cedar.test',password:'Cedar@2026'})).token
 await hit(null,'GET','state',null,401)
 const a=await login('admin'),m=await login('manager'),e=await login('employee')
 const employee=await hit(e,'GET','state'),manager=await hit(m,'GET','state')
 assert.equal(employee.employees.length,1)
 assert(!JSON.stringify(manager).includes('password'))
 assert(!manager.employees.find(p=>p._id===employee.me._id).basic)
 await hit(e,'POST','employees',{},403)
 const t=await hit(a,'POST','departments',{name:'Support'},201)
 await hit(a,'PUT','departments/'+t._id,{name:'Service'})
 const p=await hit(a,'POST','auth/register',{...employee.me,email:'test@cedar.test',department:t._id,password:'Testing12'},201)
 await hit(a,'PUT','employees/'+p._id,{...p,active:false})
 await hit(a,'DELETE','employees/'+p._id,null,204)
 await hit(a,'DELETE','departments/'+t._id,null,204)
 await hit(e,'POST','attendance/checkin',{},201)
 await hit(e,'POST','attendance/checkin',{},409)
 await hit(e,'POST','attendance/checkout',{})
 const leave={from:employee.today,to:employee.today,reason:'Personal',type:'Sick'}
 const r=await hit(e,'POST','leaves',leave,201)
 await hit(e,'POST','leaves',leave,409)
 const decide=(id,status)=>hit(m,'PUT','leaves/'+id+'/status',{status:'Approved'},status)
 await decide(r._id,200)
 const all=await hit(a,'GET','leaves')
 await decide(all.find(x=>!manager.employees.some(p=>p._id===x.employee))._id,403)
 const pay={employee:employee.me._id,month:employee.today.slice(0,7)}
 const slip=await hit(a,'POST','payroll',pay,201)
 assert.equal(slip.net,employee.me.basic+employee.me.allowance-employee.me.deduction)
 await hit(a,'POST','payroll',pay,409)
 assert.equal((await hit(e,'GET','payroll')).length,1)
 console.log(n,'API checks passed')
}
run().catch(e=>{console.error(e);process.exitCode=1})
