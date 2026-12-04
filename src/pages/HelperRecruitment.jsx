import { t } from "../data/messages.js";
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
 return <Shell title={t("Your applications")}>{w.applications.filter(a=>a.helper===h.name).map(a=><Card key={a.id}><span className="flow-badge">{t(a.status)}</span><h2>{t(a.title)}</h2><p>{t(a.message)}</p>{a.bookingId?<Action to={'/flow/bookings/'+a.bookingId}>{t("Open service agreement")}</Action>:<Action secondary to={'/helper/jobs/'+a.jobId}>{t("View job")}</Action>}{a.status==='Declined'&&<Action to="/helper/jobs">{t("Browse other jobs")}</Action>}</Card>)}{!w.applications.some(a=>a.helper===h.name)&&<Empty text={t("No applications yet.")} to="/helper/jobs" action="Find jobs"/>}</Shell>;
}

function Jobs() {
 const w=useApp().workflow; const [search,setSearch]=useState('');const [service,setService]=useState('All');
 const jobs=w.jobs.filter(j=>j.open!==false&&(service==='All'||j.service===service)&&`${j.title} ${j.address}`.toLowerCase().includes(search.toLowerCase()));
 return <Shell title={t("Find your next job")}><Input label={t("Search jobs")} value={search} onChange={e=>setSearch(e.target.value)} placeholder={t("Service or location")}/><Select label={t("Service filter")} value={service} onChange={e=>setService(e.target.value)}><option value="All">{t("All")}</option>{services.map(s=><option key={s}>{s}</option>)}</Select><Action secondary to="/helper/applications">{t("Track applications")}</Action>{jobs.map(j=><Card key={j.id}><span className="flow-badge">{t(j.service)}</span><h2>{t(j.title)}</h2><p>{t(j.address)} · {t(j.date)}</p><strong>{t(money(j.price))}</strong><Action to={'/helper/jobs/'+j.id}>{t("View job details")}</Action></Card>)}{!jobs.length&&<Empty text={t("No open jobs match your search.")}/>}<p className="flow-note">{t("Companies can publish jobs from their dashboard.")}</p></Shell>;
}
function JobDetail({ id }) {
 const app=useApp(),go=useNavigate(),w=app.workflow; const job=w.jobs.find(j=>j.id===id);const application=w.applications.find(a=>a.jobId===id&&a.helper===w.helper.name);
 return <Shell title={t("Job details")}>{!job?<Empty text={t("Job not found.")} to="/helper/jobs"/>:<><Card tone="peach"><h2>{t(job.title)}</h2><p>{t(job.description)}</p><p>{t(job.address)} · {t(job.date)}{t(" at ")}{t(job.time)}</p><strong>{t(money(job.price))}</strong></Card>{application?<><span className="flow-badge">{t(application.status)}</span><Action to="/helper/applications">{t("Track application")}</Action>{application.status==='Declined'&&<Action secondary to="/helper/jobs">{t("Browse other jobs")}</Action>}</>:job.open===false?<Empty text={t("This job is closed.")} to="/helper/jobs"/>:<Form label={t("Apply for job")} submit={v=>{app.setWorkflow(old=>({...old,applications:[...old.applications,{id:uid(),jobId:id,title:job.title,helper:w.helper.name,message:v.message,status:'Applied'}]}));go('/helper/applications');}}><Textarea label={t("Why are you a good fit?")} name="message" required minLength={5}/></Form>}</>}</Shell>;
}
