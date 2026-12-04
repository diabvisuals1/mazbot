import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { services, uid } from '../data/workflow.js';
import { Action, Card, Empty, Form, Input, Select, Shell, Textarea, money } from './FlowControls.jsx';

// Retained for a future recruitment journey. These screens are not mounted by the router.
export default function HelperRecruitment({ page }) {
  if (page === '/helper/jobs') return <Jobs/>;
  if (page.startsWith('/helper/jobs/')) return <JobDetail id={page.split('/')[3]}/>;
  if (page === '/helper/applications') return <Applications/>;
  return null;
}

function Applications() {
 const w=useApp().workflow, h=w.helper;
 return <Shell title="Your applications">{w.applications.filter(a=>a.helper===h.name).map(a=><Card key={a.id}><span className="flow-badge">{a.status}</span><h2>{a.title}</h2><p>{a.message}</p>{a.bookingId?<Action to={'/flow/bookings/'+a.bookingId}>Open service agreement</Action>:<Action secondary to={'/helper/jobs/'+a.jobId}>View job</Action>}{a.status==='Declined'&&<Action to="/helper/jobs">Browse other jobs</Action>}</Card>)}{!w.applications.some(a=>a.helper===h.name)&&<Empty text="No applications yet." to="/helper/jobs" action="Find jobs"/>}</Shell>;
}

function Jobs() {
 const w=useApp().workflow; const [search,setSearch]=useState('');const [service,setService]=useState('All');
 const jobs=w.jobs.filter(j=>j.open!==false&&(service==='All'||j.service===service)&&`${j.title} ${j.address}`.toLowerCase().includes(search.toLowerCase()));
 return <Shell title="Find your next job"><Input label="Search jobs" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Service or location"/><Select label="Service filter" value={service} onChange={e=>setService(e.target.value)}><option>All</option>{services.map(s=><option key={s}>{s}</option>)}</Select><Action secondary to="/helper/applications">Track applications</Action>{jobs.map(j=><Card key={j.id}><span className="flow-badge">{j.service}</span><h2>{j.title}</h2><p>{j.address} · {j.date}</p><strong>{money(j.price)}</strong><Action to={'/helper/jobs/'+j.id}>View job details</Action></Card>)}{!jobs.length&&<Empty text="No open jobs match your search."/>}<p className="flow-note">Companies can publish jobs from their dashboard.</p></Shell>;
}
function JobDetail({ id }) {
 const app=useApp(),go=useNavigate(),w=app.workflow; const job=w.jobs.find(j=>j.id===id);const application=w.applications.find(a=>a.jobId===id&&a.helper===w.helper.name);
 return <Shell title="Job details">{!job?<Empty text="Job not found." to="/helper/jobs"/>:<><Card tone="peach"><h2>{job.title}</h2><p>{job.description}</p><p>{job.address} · {job.date} at {job.time}</p><strong>{money(job.price)}</strong></Card>{application?<><span className="flow-badge">{application.status}</span><Action to="/helper/applications">Track application</Action>{application.status==='Declined'&&<Action secondary to="/helper/jobs">Browse other jobs</Action>}</>:job.open===false?<Empty text="This job is closed." to="/helper/jobs"/>:<Form label="Apply for job" submit={v=>{app.setWorkflow(old=>({...old,applications:[...old.applications,{id:uid(),jobId:id,title:job.title,helper:w.helper.name,message:v.message,status:'Applied'}]}));go('/helper/applications');}}><Textarea label="Why are you a good fit?" name="message" required minLength={5}/></Form>}</>}</Shell>;
}
