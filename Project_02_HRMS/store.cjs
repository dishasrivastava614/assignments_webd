const fs=require('node:fs')
const {randomUUID}=require('node:crypto')
const ref=model=>({type:String,ref:model})
const fields={
 employees:{name:String,email:{type:String,unique:true},password:String,role:{type:String,enum:['Admin','Manager','Employee']},active:Boolean,department:ref('departments'),designation:String,phone:String,joined:String,basic:Number,allowance:Number,deduction:Number},
 departments:{name:{type:String,unique:true},description:String,manager:ref('employees')},
 attendance:{employee:ref('employees'),date:String,start:String,end:String,hours:Number},
 leaves:{employee:ref('employees'),type:String,from:String,to:String,days:Number,reason:String,status:String,reviewer:ref('employees')},
 payroll:{employee:ref('employees'),month:String,basic:Number,allowance:Number,deduction:Number,net:Number}
}
module.exports=async function open(file){
 const models={},data=file && fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{}
 if(!file){
  const m=require('mongoose')
  await m.connect(process.env.MONGODB_URI)
  for(const [key,shape] of Object.entries(fields)){
   const schema=new m.Schema({_id:String,...shape},{versionKey:false})
   if(key==='attendance')schema.index({employee:1,date:1},{unique:true})
   if(key==='payroll')schema.index({employee:1,month:1},{unique:true})
   models[key]=m.model(key,schema,key)
   await models[key].init()
  }
 }
 const save=()=>{fs.writeFileSync(file+'.tmp',JSON.stringify(data));fs.renameSync(file+'.tmp',file)}
 return {
  async all(key){return file?structuredClone(data[key]||[]):models[key].find().lean()},
  async put(key,row){
   const item={_id:randomUUID(),...row}
   if(!file)return models[key].findOneAndReplace({_id:item._id},item,{upsert:true,returnDocument:'after',runValidators:true}).lean()
   data[key]=[...(data[key]||[]).filter(x=>x._id!==item._id),item]
   save()
   return item
  },
  async remove(key,id){
   if(!file)return models[key].deleteOne({_id:id})
   data[key]=data[key].filter(x=>x._id!==id)
   save()
  }
 }
}
