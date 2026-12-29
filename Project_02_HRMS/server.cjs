const express=require('express'),bcrypt=require('bcryptjs'),crypto=require('node:crypto')
const demo=process.argv.includes('--demo')
if(!demo)require('dotenv').config()
const jwt=demo?null:require('jsonwebtoken'),secret=process.env.JWT_SECRET
const sessions=new Map(),app=express()
const date=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
const check=(ok,msg='Invalid input',status=400)=>{if(!ok)throw Object.assign(Error(msg),{status})}
function str(v,min=0,max=100){
 check(typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max,'Check required fields and lengths')
 return v.trim()
}
function validDate(v){
 check(typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v),'Invalid date')
 return v
}
function money(v){
 check(Number.isSafeInteger(v)&&v>=0&&v<=100000000,'Use whole rupees from 0 to 100000000')
 return v
}
const safe=({password,...rest})=>rest
const limits={Casual:12,Sick:10,Earned:15}
const keys=['employees','departments','attendance','leaves','payroll']
async function main(){
 if(!demo&&(!secret||secret.length<32))throw Error('Set JWT_SECRET to at least 32 random characters')
 const db=await require('./store.cjs')(demo?process.env.DEMO_FILE||'cedar.local.json':null)
 await require('./seed.cjs')(db,demo,date())
 app.use(express.json({limit:'16kb'}))
 const api=express.Router()
 app.use('/api',api)
 // Serialize requests for consistent leave reservations in the single-server edition.
 let queue=Promise.resolve()
 api.use((req,res,next)=>{
  res.set('Cache-Control','no-store')
  queue=queue.then(()=>new Promise(done=>{
   res.once('finish',done);res.once('close',done)
   if(res.destroyed)done();else next()
  }))
 })
 api.use(async(req,res,next)=>{
  const [people,teams,times,leaves,payroll]=await Promise.all(keys.map(k=>db.all(k)))
  const b=req.body||{}
  check(b&&typeof b==='object'&&!Array.isArray(b))
  if(req.path==='/auth/login'&&req.method==='POST'){
   const u=people.find(p=>p.email===str(b.email,3).toLowerCase())
   check(u?.active&&typeof b.password==='string'&&await bcrypt.compare(b.password,u.password),'Invalid credentials or inactive account',401)
   const token=demo?crypto.randomUUID():jwt.sign({sub:u._id},secret,{expiresIn:'8h'})
   if(demo)sessions.set(token,{id:u._id,until:Date.now()+28800000})
   return res.json({token})
  }
  const token=req.get('Authorization')?.split(' ')[1]
  let id
  try{if(demo){const s=sessions.get(token);if(s?.until>Date.now())id=s.id}
   else id=jwt.verify(token,secret,{algorithms:['HS256']}).sub}catch{}
  const me=people.find(p=>p._id===id&&p.active)
  check(me,'Please sign in',401)
  const admin=me.role==='Admin'
  const team=p=>me.role==='Manager'&&teams.some(t=>t.manager===id&&t._id===p.department)
  const visible=people.filter(p=>admin||p===me||team(p))
  const scope=r=>visible.some(p=>p._id===r.employee)
  const state={me:safe(me),today:date(),limits,demo,
   employees:visible.map(p=>{const {basic,allowance,deduction,...profile}=safe(p);return admin||p===me?safe(p):profile}),
   departments:teams.filter(t=>admin||t.manager===id||t._id===me.department),
   attendance:times.filter(scope),leaves:leaves.filter(scope),payroll:payroll.filter(r=>admin||r.employee===id)}
  Object.assign(req,{admin,me,team,state,people,teams,times,leaves,payroll,b})
  next()
 })
 api.get('/state',(req,res)=>res.json(req.state))
 for(const key of keys)api.get('/'+key,(req,res)=>res.json(req.state[key]))
 const hr=(req,res,next)=>{check(req.admin,'HR access required',403);next()}
 async function employee(req,res){
  const {people,teams,b,me}=req,old=people.find(p=>p._id===req.params.id)
  check(old||!req.params.id,'Employee not found',404)
  const email=str(b.email,5).toLowerCase(),name=str(b.name,2),role=b.role||'Employee'
  check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),'Invalid email')
  check(!people.some(p=>p!==old&&p.email===email),'Email already registered',409)
  check(['Manager','Employee','Admin'].includes(role)&&typeof b.active==='boolean')
  check(!b.department||teams.some(t=>t._id===b.department),'Unknown department')
  check(old!==me||role==='Admin'&&b.active,'Keep your own admin access')
  check(!old||!teams.some(t=>t.manager===old._id)||role==='Manager'&&b.active,'Reassign managed departments first')
  const phone=str(b.phone||'')
  check(!phone||/^\+?\d{10,15}$/.test(phone),'Use 10–15 digits')
  const basic=money(b.basic),allowance=money(b.allowance),deduction=money(b.deduction)
  check(deduction<=basic+allowance,'Deductions exceed earnings')
  let password=old?.password
  if(!old||b.password){
   check(typeof b.password==='string'&&b.password.length>=8&&Buffer.byteLength(b.password)<=72,'Password must be 8–72 bytes')
   password=await bcrypt.hash(b.password,10)
  }
  const row={...old,name,email,password,department:b.department||'',phone,designation:str(b.designation,2),role,active:b.active,joined:validDate(b.joined),basic,allowance,deduction}
  res.status(old?200:201).json(safe(await db.put('employees',row)))
 }
 api.post(['/employees','/auth/register'],hr,employee)
 api.put('/employees/:id',hr,employee)
 api.delete('/employees/:id',hr,async(req,res)=>{
  const id=req.params.id
  check(req.people.some(p=>p._id===id),'Unknown employee',404)
  check(id!==req.me._id&&!req.teams.some(t=>t.manager===id)&&![...req.times,...req.leaves,...req.payroll].some(r=>r.employee===id),'Protected record. Reassign teams or mark inactive to retain history.',409)
  await db.remove('employees',id);res.sendStatus(204)
 })
 async function department(req,res){
  const {teams,people,b}=req,old=teams.find(t=>t._id===req.params.id),name=str(b.name,2)
  check(old||!req.params.id,'Unknown department',404)
  check(!teams.some(t=>t!==old&&t.name.toLowerCase()===name.toLowerCase()),'Department already exists',409)
  check(!b.manager||people.some(p=>p.active&&p.role==='Manager'&&p._id===b.manager),'Choose an active manager')
  res.status(old?200:201).json(await db.put('departments',{...old,name,description:str(b.description||'',0,300),manager:b.manager||''}))
 }
 api.post('/departments',hr,department)
 api.put('/departments/:id',hr,department)
 api.delete('/departments/:id',hr,async(req,res)=>{
  check(!req.people.some(p=>p.department===req.params.id),'Transfer staff first',409)
  await db.remove('departments',req.params.id);res.sendStatus(204)
 })
 api.post('/attendance/:action',async(req,res)=>{
  const employee=req.me._id,day=date(),now=new Date().toISOString()
  const old=req.times.find(r=>r.employee===employee&&r.date===day)
  if(req.params.action==='checkin'){
   check(!old,'Already checked in',409)
   return res.status(201).json(await db.put('attendance',{employee,date:day,start:now,end:'',hours:0}))
  }
  check(req.params.action==='checkout'&&old&&!old.end,'No open shift today',409)
  res.json(await db.put('attendance',{...old,end:now,hours:+((Date.parse(now)-Date.parse(old.start))/3600000).toFixed(2)}))
 })
 api.post('/leaves',async(req,res)=>{
  const {b,leaves}=req,employee=req.me._id,type=b.type,from=validDate(b.from),to=validDate(b.to)
  check(typeof type==='string'&&Object.hasOwn(limits,type)&&from>=date()&&from<=to&&from.slice(0,4)===to.slice(0,4),'Select valid dates within one calendar year')
  const days=(Date.parse(to)-Date.parse(from))/86400000+1
  const used=leaves.filter(r=>r.employee===employee&&r.status!=='Rejected'&&r.from.slice(0,4)===from.slice(0,4))
  check(!used.some(r=>r.from<=to&&r.to>=from),'Overlapping leave',409)
  check(days+used.reduce((s,r)=>s+(r.type===type?r.days:0),0)<=limits[type],'Insufficient balance')
  res.status(201).json(await db.put('leaves',{employee,type,from,to,days,reason:str(b.reason,2,300),status:'Pending'}))
 })
 api.put('/leaves/:id/status',async(req,res)=>{
  const row=req.leaves.find(r=>r._id===req.params.id),status=req.b.status
  check(row,'Unknown leave',404)
  check(row.employee!==req.me._id&&(req.admin||req.team(req.people.find(p=>p._id===row.employee))),'Cannot review this leave',403)
  check(row.status==='Pending'&&['Approved','Rejected'].includes(status),'Invalid decision',409)
  res.json(await db.put('leaves',{...row,status,reviewer:req.me._id}))
 })
 api.post('/payroll',hr,async(req,res)=>{
  const {employee,month}=req.b,p=req.people.find(x=>x._id===employee&&x.active)
  check(p&&typeof month==='string'&&/^20\d\d-(0[1-9]|1[012])$/.test(month),'Choose employee and month')
  check(!req.payroll.some(r=>r.employee===employee&&r.month===month),'Payslip already generated',409)
  const {basic,allowance,deduction}=p
  res.status(201).json(await db.put('payroll',{employee,month,basic,allowance,deduction,net:basic+allowance-deduction}))
 })
 api.use((req,res)=>res.status(404).json({error:'Unknown endpoint'}))
 app.use((err,req,res,next)=>{
  if(!err.status)console.error(err)
  res.status(err.status||500).json({error:err.status?err.message:'Database or server error'})
 })
 
 app.use(express.static('dist'))
 if(process.env.IN_PROCESS==='yes')return app
 const port=Number(process.env.PORT||4200)
 app.listen(port,demo?'127.0.0.1':'0.0.0.0',()=>{
  const url='http://127.0.0.1:'+port
  console.log('Cedar running at '+url)
  if(demo&&process.argv.includes('--open')&&process.platform==='win32')
   require('node:child_process').execFile('explorer.exe',[url],()=>{})
 })
}
module.exports=main().catch(e=>{console.error(e.message);process.exit(1)})
