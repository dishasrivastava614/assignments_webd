const assert=require('node:assert/strict')
delete process.env.MONGODB_URI
const {app,normalize}=require('./server.cjs')
const server=app.listen(0,'127.0.0.1',async()=>{
 try{
 const url='http://127.0.0.1:'+server.address().port+'/api/students'
 const {records,demo}=await (await fetch(url)).json()
 assert(demo&&records.length===6)
 const r=records[0]
 assert.equal(normalize({...r,roll:' ab12 '}).roll,'AB12')
 for(const bad of [{email:'x'},{roll:' '},{semester:9},{attendance:-1},{name:''}])assert.throws(()=>normalize({...r,...bad}))
 assert.equal((await fetch(url,{method:'POST'})).status,405)
 assert.equal((await fetch(url+'/missing')).status,404)
 console.log('9 checks passed')
 } finally{server.close()}
})
