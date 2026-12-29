import React from 'react'
import {createRoot} from 'react-dom/client'
import {HashRouter, Routes, Route, useLocation} from 'react-router-dom'
import axios from 'axios'
import 'bootstrap/dist/css/bootstrap.min.css'
import './style.css'
import {createApp} from './ui.js'
const h=React.createElement
const root=createRoot(document.getElementById('root'))
const request=async(method,url,data,headers)=>{
 try{return (await axios({method,url,data,headers})).data}
 catch(e){throw Error(e.response?.data?.error||e.message)}
}
const demo=import.meta.env.MODE==='showcase'
if(demo)sessionStorage.removeItem('token')
const app=createApp(h,demo?async(...args)=>(await import('./preview.js')).preview(...args):request,render,demo)
function Screen(){useLocation();return app.view()}
function render(){
 root.render(h(HashRouter,null,h(Routes,null,h(Route,{path:'*',element:h(Screen)}))))
}
app.start()
