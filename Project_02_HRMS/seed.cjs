const bcrypt=require('bcryptjs')
module.exports=async(db,demo,today)=>{
 if((await db.all('employees')).length)return
 const email=demo?'admin@cedar.test':process.env.ADMIN_EMAIL?.toLowerCase()
 const pass=demo?'Cedar@2026':process.env.ADMIN_PASSWORD
 if(!email?.includes('@')||!pass||pass.length<12&&!demo)throw Error('Set ADMIN_EMAIL and a 12+ character ADMIN_PASSWORD')
 const password=await bcrypt.hash(pass,10)
 const base={password,role:'Admin',active:true,designation:'HR Lead',department:'',joined:today,phone:'',basic:0,allowance:0,deduction:0}
 await db.put('employees',{...base,name:demo?'Disha Srivastava':'HR Admin',email})
 if(!demo)return
 const teams=[]
 for(const name of ['Engineering','Design','Operations','Marketing'])teams.push(await db.put('departments',{name,manager:'',description:''}))
 const people=[]
 for(const [i,name] of ['Aarav Mehta','Nisha Rao','Kabir Roy','Isha Bose','Neha Verma','Arjun Jain','Riya Sen','Om Patel','Sara Khan','Rohan Das','Mira Shah','Aditi Gupta'].entries()){
  const department=teams[[0,0,0,1,2,0,1,2,1,0,3,3][i]]._id
  const email=(!i?'manager':i===1?'employee':name.split(' ')[0].toLowerCase())+'@cedar.test'
  const user=await db.put('employees',{...base,department,email,name,role:i?'Employee':'Manager',designation:i?['Engineer','Designer','Coordinator','Marketer'][teams.findIndex(t=>t._id===department)]:'Team Lead',basic:38000+i*1300,allowance:5000,deduction:1800})
  people.push(user)
  if(!i)await db.put('departments',{...teams[0],manager:user._id})
  if(i!==1)await db.put('payroll',{employee:user._id,month:today.slice(0,7),basic:user.basic,allowance:5000,deduction:1800,net:user.basic+3200})
 }
 const shift=n=>new Date(Date.parse(today)+n*86400000).toISOString().slice(0,10)
 for(let day=0;day<7;day++)for(const [i,u] of people.entries()){
  if((day===0&&[1,6,9].includes(i))||(day>0&&i>= [0,11,8,10,7,9,6][day]))continue
  const date=shift(-day)
  await db.put('attendance',{employee:u._id,date,start:date+'T03:30:00Z',end:day?date+'T11:30:00Z':'',hours:day?8:0})
 }
 for(const [i,type] of ['Casual','Earned','Sick'].entries())await db.put('leaves',{employee:people[i+1]._id,type,from:shift(i+2),to:shift(i+2),days:1,status:'Pending',reason:['Family event','Personal work','Clinic appointment'][i]})
}
