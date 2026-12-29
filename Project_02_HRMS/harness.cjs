// Run Express through Node HTTP objects without reserving a TCP port.
const http=require('node:http'),{Duplex}=require('node:stream'),fs=require('node:fs')
process.env.IN_PROCESS='yes'
process.env.DEMO_FILE='test-'+process.pid+'.local.json'
process.argv.push('--demo')
const ready=require('./server.cjs')
process.on('exit',()=>fs.rmSync(process.env.DEMO_FILE,{force:true}))
module.exports=async(method,url,body,token)=>{
 const app=await ready
 return new Promise((resolve,reject)=>{
  const socket=new Duplex({read(){},write(c,e,cb){cb()}})
  const req=new http.IncomingMessage(socket),res=new http.ServerResponse(req)
  req.method=method;req.url=url;req.httpVersion='1.1'
  req.headers={'content-type':'application/json',authorization:'Bearer '+token}
  if(body){const buf=Buffer.from(JSON.stringify(body));req.headers['content-length']=String(buf.length);req.push(buf)}
  req.complete=true;req.push(null)
  res.assignSocket(socket)
  const chunks=[]
   const write=res.write,end=res.end
  res.write=function(c,...a){chunks.push(Buffer.from(c));return write.call(this,c,...a)}
  res.end=function(c,...a){if(c&&typeof c!=='function')chunks.push(Buffer.from(c));return end.call(this,c,...a)}
  res.on('finish',()=>{const raw=Buffer.concat(chunks).toString();resolve({status:res.statusCode,raw})})
  res.on('error',reject)
  app(req,res)
 })
}
