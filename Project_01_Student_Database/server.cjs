const express=require('express')
const mongoose=require('mongoose')
const {randomUUID}=require('node:crypto')
const app=express()
const Student=mongoose.model('Student', new mongoose.Schema({
  _id:String, name:String, roll:{type:String,unique:true}, branch:String,
  semester:Number, email:String, attendance:Number
},{versionKey:false}))
const persistent=!!process.env.MONGODB_URI
const ready=persistent?mongoose.connect(process.env.MONGODB_URI).then(()=>Student.init()):Promise.resolve()
const samples=['Ira Sen','Kabir Roy','Meera Suri','Anay Jain','Zoya Das','Vihaan Shah'].map((name,i)=>({
  _id:String(i),name,roll:'AB26'+(101+i),branch:['CSE','IT','ECE'][i%3],
  semester:[3,5,1][i%3],email:name.split(' ')[0].toLowerCase()+'@example.test',attendance:[92,84,72,98,67,86][i]
}))
app.use(express.json({limit:'4kb'}))
app.use('/api/students',async(req,res)=>{
  res.set('Cache-Control','no-store')
  await ready
  const rows=persistent?null:structuredClone(samples)
  if(!persistent && req.method!=='GET')return res.status(405).json({error:'Demo edits stay in the browser'})
  const id=req.path.slice(1)
  if(req.method==='GET'){
    const records=rows||await Student.find().sort({roll:1}).lean()
    if(!id)return res.json({records,demo:!persistent})
    const record=records.find(r=>r._id===id)
    return record?res.json(record):res.sendStatus(404)
  }
  if(req.method==='DELETE'&&id){
    return res.sendStatus((await Student.deleteOne({_id:id})).deletedCount?204:404)
  }
  if(!(req.method==='POST'&&!id||req.method==='PUT'&&id))return res.sendStatus(405)
  const r=normalize(req.body)
  if(!id)return res.status(201).json(await Student.create({...r,_id:randomUUID()}))
  const row=await Student.findByIdAndUpdate(id,{$set:r},{returnDocument:'after'})
  return row?res.json(row):res.sendStatus(404)
})
function normalize(b){
  const {name,roll,email,semester,attendance,branch}=b||{}
  if(![name,roll,email].every(x=>typeof x==='string'&&x.trim()&&x.length<=100)||
     !/^[a-z0-9-]{2,22}$/i.test(roll.trim())||!/^\S+@\S+\.\S+$/.test(email)||
     !['CSE','IT','ECE','ME','CE'].includes(branch)||!Number.isInteger(semester)||semester<1||semester>8||
     !Number.isInteger(attendance)||attendance<0||attendance>100)
    throw Object.assign(Error('Check student details'),{status:400})
  return {name:name.trim(),roll:roll.trim().toUpperCase(),email,semester,attendance,branch}
}
app.use((e,req,res,next)=>res.status(e.code===11000?409:e.status||500).json({error:e.code===11000?'Roll already registered':e.status===400?'Check student details':'Database error'}))
app.use(express.static('dist'))
if(require.main===module)ready.then(()=>app.listen(process.env.PORT||4300,'127.0.0.1',()=>console.log('CampusLedger running on localhost')))
module.exports={app,normalize}
