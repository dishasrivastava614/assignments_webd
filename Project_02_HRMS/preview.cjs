// Reuse the same route callbacks for the offline, fictional-data preview.
const fs=require('node:fs')
const server=fs.readFileSync('server.cjs','utf8')
const seed=fs.readFileSync('seed.cjs','utf8')
const helpers=server.slice(server.indexOf('const date='),server.indexOf('async function main'))
const routes=server.slice(server.indexOf(' api.use(async'),server.indexOf(' api.use((req,res)=>res.status(404)'))
fs.writeFileSync('generated.js',[
 "import bcrypt from 'bcryptjs'",
 "const demo=true, sessions=new Map(),jwt=null,secret=null",
 helpers,
 seed.slice(seed.indexOf('module.exports=')).replace('module.exports=','export const seed='),
 'export function connect(api,db){',routes,'}'
].join('\n'))
