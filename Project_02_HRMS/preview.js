import {connect,seed} from './generated.js'
const key='cedar-sample-v1'
const records=JSON.parse(localStorage.getItem(key)||'{}')
const db={
 async all(k){return structuredClone(records[k]||[])},
 async put(k,row){
  const item={_id:crypto.randomUUID(),...row}
  records[k]=[...(records[k]||[]).filter(r=>r._id!==item._id),item]
  return item
 },
 async remove(k,id){records[k]=records[k].filter(r=>r._id!==id)}
}
const routes=[], api={use(fn){this.auth=fn}}
for(const method of ['get','post','put','delete']){
 api[method]=(paths,...handlers)=>{
  for(const path of [paths].flat())routes.push({method,path,handlers})
 }
}
connect(api,db)
const ready=seed(db,true,new Date(Date.now()+19800000).toISOString().slice(0,10))
export async function preview(method,url,body,headers){
 await ready
 const path=url.slice(4),parts=path.split('/')
 const req={method,path,body,params:{},get:k=>headers[k]}
 let result,continued=false
 const res={status(){return this},json(data){result=data},sendStatus(){}}
 const next=()=>{continued=true}
 await api.auth(req,res,next)
 if(continued){
  const route=routes.find(r=>{
   const pattern=r.path.split('/')
   return r.method===method.toLowerCase()&&pattern.length===parts.length&&pattern.every((v,i)=>v.startsWith(':')||v===parts[i])
  })
  if(!route)throw Error('Unknown action')
  route.path.split('/').forEach((v,i)=>{if(v.startsWith(':'))req.params[v.slice(1)]=parts[i]})
  for(const handler of route.handlers){
   continued=false
   await handler(req,res,next)
   if(!continued)break
  }
 }
 localStorage.setItem(key,JSON.stringify(records))
 return result
}
