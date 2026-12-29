import sample from './samples.json'
import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
const api='/api/students', key='campusledger-v1', branches=['CSE','IT','ECE','ME','CE']
const empty={name:'',roll:'',semester:3,branch:'CSE',attendance:100,email:''}
function App(){
 const [rows,set]=useState([]),[demo,mode]=useState(null),[q,search]=useState(''),[b,filter]=useState(''),[low,toggle]=useState(false),[draft,edit]=useState(null),[err,warn]=useState(''),[busy,lock]=useState(false)
 useEffect(()=>{
  (import.meta.env.MODE==='preview'?Promise.resolve(sample):fetch(api).then(r=>r.json())).then(data=>{
   if(!data.records)throw Error()
   set(data.demo?JSON.parse(localStorage.getItem(key)||'null')??data.records:data.records)
   mode(data.demo)
  }).catch(()=>warn('Cannot load the register. Check your connection and reload.'))
 },[])
 const [sem,setSem]=useState(0)
 const visible=rows.filter(r=>(!sem||r.semester===sem)&&(!b||b===r.branch)&&(!low||r.attendance<75)&&[r.name,r.roll,r.email].join(' ').toLowerCase().includes(q.toLowerCase().trim()))
 async function change(row,del=false){
  if(busy||demo===null)return
  lock(true)
  try{
   let item={...row,name:row.name.trim(),roll:row.roll.trim().toUpperCase()}
   if(!del&&(!item.name||!item.roll))throw Error('Enter a name and roll number.')
   if(!del&&rows.some(r=>r._id!==row._id&&r.roll===item.roll))throw Error('Roll number already registered.')
   if(demo)item._id ||= crypto.randomUUID()
   else{
    const res=await fetch(api+(row._id?'/'+row._id:''),{method:del?'DELETE':row._id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})
    if(!res.ok)throw Error(res.status===409?'Roll already registered':'Unable to save. Reload and try again.')
    if(!del)item=await res.json()
   }
   const next=del?rows.filter(r=>r._id!==row._id):row._id?rows.map(r=>r._id===row._id?item:r):[item,...rows]
   if(demo)localStorage.setItem(key,JSON.stringify(next))
   set(next);edit(null);warn('')
   if(!del){search('');filter('');toggle(false);setSem(0)}
  }catch(e){warn(e.message)}finally{lock(false)}
 }
 const options=branches.map(v=><option key={v}>{v}</option>)
 return <main>
 <header><strong><i>CL</i> CampusLedger</strong><span>Disha Srivastava · CSE 16</span></header>
 <section><div><small>ACADEMIC RECORDS</small><h1>Student register</h1></div><button disabled={demo===null} onClick={()=>{warn('');edit(empty)}}>+ Add student</button></section>
 <article><div>Matching students<b>{visible.length}</b></div><div>Average attendance<b>{visible.length?Math.round(visible.reduce((s,r)=>s+r.attendance,0)/visible.length)+'%':'—'}</b></div><div>Below 75%<b>{visible.filter(r=>r.attendance<75).length}</b></div></article>
 <aside><input aria-label="Search" placeholder="Search name, roll or email" value={q} onChange={e=>search(e.target.value)}/><select aria-label="Branch" value={b} onChange={e=>filter(e.target.value)}><option value="">All branches</option>{options}</select><select aria-label="Semester" value={sem} onChange={e=>setSem(+e.target.value)}><option value="0">All semesters</option>{[1,2,3,4,5,6,7,8].map(n=><option key={n} value={n}>Semester {n}</option>)}</select><button aria-pressed={low} className={low?'':'light'} onClick={()=>toggle(!low)}>Below 75%</button></aside>
 {err&&!draft&&<p role="alert">{err}</p>}
 <div className="scroll"><table><thead><tr>{['Student','Roll number','Branch','Semester','Attendance','Actions'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>
 {visible.map(r=><tr key={r._id}><td><strong>{r.name}</strong><sub>{r.email}</sub></td><td>{r.roll}</td><td>{r.branch}</td><td>{r.semester}</td><td><em className={r.attendance<75?'red':''}>{r.attendance}%</em></td><td><button className="link" onClick={()=>{warn('');edit(r)}}>Edit</button><button className="link red" disabled={busy} onClick={()=>confirm('Remove '+r.name+'?')&&change(r,true)}>Delete</button></td></tr>)}
 </tbody></table>{!visible.length&&<p>{demo===null?'Loading…':'No matching students'}</p>}</div>
 <footer>{visible.length} of {rows.length} students · {demo?'Demo saved in this browser · Use fictional records only':demo===false?'MongoDB':'Connecting'}</footer>
 {draft&&<dialog ref={d=>{if(d&&!d.open)d.showModal()}} onCancel={()=>{edit(null);warn('')}}>
 <form onSubmit={e=>{e.preventDefault();change(draft)}}><h2>{draft._id?'Edit':'Add'} student</h2>
 {Object.keys(empty).map((f,i)=><label key={f}>{['Full name','Roll number','Semester','Branch','Attendance (%)','Email'][i]}
 {f==='branch'?<select value={draft.branch} onChange={e=>edit({...draft,branch:e.target.value})}>{options}</select>:<input required type={typeof empty[f]==='number'?'number':f==='email'?'email':'text'} min={f==='semester'?1:0} max={f==='semester'?8:100} maxLength={100} pattern={f==='roll'?'[A-Za-z0-9\\-]{2,22}':undefined} value={draft[f]} onChange={e=>edit({...draft,[f]:e.target.type==='number'&&e.target.value!==''?+e.target.value:e.target.value})}/>}</label>)}
 {err&&<p role="alert">{err}</p>}<section><button type="button" className="light" onClick={()=>{warn('');edit(null)}}>Cancel</button><button disabled={busy}>Save student</button></section></form></dialog>}
 </main>
}
createRoot(document.getElementById('root')).render(<App/>)
