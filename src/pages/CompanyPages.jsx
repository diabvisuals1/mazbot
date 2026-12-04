import { t } from "../data/messages.js";
import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { verificationState } from '../data/helperDashboard.js';
import { Input, Textarea } from './FlowControls.jsx';
import { CompanyAction, CompanyDocument, CompanyIcon, CompanyPage, CompanyPhoto, CompanyPill } from './CompanyControls.jsx';
import { CompanyBookingDetail, CompanySchedule, CompanyServiceList } from './CompanyBookings.jsx';
import CompanyDashboard from './CompanyDashboard.jsx';
import CompanyRequests from './CompanyRequests.jsx';
import CompanyTeam from './CompanyTeam.jsx';
import { CompanyAnalytics, CompanyCommunications, CompanyIssues, TeamCapacity } from './CompanyOperations.jsx';
import './workplace.css';
import '../styles/company.css';

function CompanyProfile() {
  const app=useApp(),go=useNavigate();
  const company=app.workflow.company;
  const [logo,setLogo]=useState(company.avatar||''),[error,setError]=useState('');
  function submit(event) {
    event.preventDefault();
    const form=Object.fromEntries(new FormData(event.currentTarget));
    const data=Object.fromEntries(Object.entries(form).map(([name,value])=>[name,value.trim()]));
    if(data.name.length<2||data.registration.length<2||data.area.length<2){setError('Enter the company name, registration and service areas.');return;}
    if(data.phone&&!/^\+?\d{10,15}$/.test(data.phone.replace(/[\s()-]/g,''))){setError('Enter a valid company phone number.');return;}
    app.setWorkflow(current=>({...current,company:{...current.company,...data,avatar:logo,ready:true}}));
    app.setToast('Company profile saved.');go('/account');
  }
  return <CompanyPage className="company-registration"><header className="company-heading"><h2>{t("Company Information")}</h2><p>{t("Manage the details for your team.")}</p></header>
    <form onSubmit={submit}>
      <CompanyPhoto label={t("Upload Company Logo")} value={logo} onChange={setLogo}/>
      <Input label={t("Company Name")} name="name" defaultValue={company.name} required maxLength={80}/>
      <Input label={t("Business Registration Number")} name="registration" defaultValue={company.registration} required maxLength={60}/>
      <Input label={t("Contact Phone")} name="phone" type="tel" defaultValue={company.phone||''} maxLength={24}/>
      <Input label={t("Contact Email")} name="email" type="email" defaultValue={company.email||''} maxLength={100}/>
      <Input label={t("Service Areas")} name="area" defaultValue={company.area||''} required maxLength={160}/>
      <Textarea label={t("Company Description")} name="bio" defaultValue={company.bio||''} maxLength={600}/>
      {error&&<p role="alert" className="flow-error">{t(error)}</p>}
      <CompanyAction type="submit">{t("Save Changes ")}<CompanyIcon name="arrow"/></CompanyAction>
    </form>
    <CompanyAction secondary to="/company/verification">{t("Manage Verification")}</CompanyAction>
  </CompanyPage>;
}

function CompanyVerification() {
  const app=useApp();
  const company=app.workflow.company, files=company.businessDocuments||{};
  const state=verificationState(company.verification);
  const change=(key,file)=>app.setWorkflow(current=>({...current,company:{...current.company,
    businessDocuments:{...current.company.businessDocuments,[key]:file},verification:'Not submitted',verificationUpdatedAt:new Date().toISOString()}}));
  function submit() {
    app.setWorkflow(current=>({...current,company:{...current.company,ready:true,verification:'Pending review',verificationUpdatedAt:new Date().toISOString()}}));
    app.setToast('Business documents are ready for review.');
  }
  return <CompanyPage>
    <section className="company-booking-intro company-form-card mint"><img src="/assets/265f7.png" alt=""/><div><CompanyPill tone="mint">{t(state)}</CompanyPill><h2>{t("Verify Your Company")}</h2><p>{t(state==='Under review'?'Your documents are saved for review.':'Save your registration and any supporting documents on this device.')}</p></div></section>
    {!company.name&&<CompanyAction secondary to="/company/profile">{t("Complete Company Information")}</CompanyAction>}
    <CompanyDocument label={t("Business Registration")} file={files.registration} onChange={file=>change('registration',file)} required/>
    <CompanyDocument label={t("Supporting Document")} file={files.supporting} onChange={file=>change('supporting',file)}/>
    {company.documents?.length>0&&<p className="company-note">{t("Earlier submissions: ")}{t(company.documents.join(', '))}</p>}
    <CompanyAction disabled={!files.registration||!company.registration||['Verified','Under review'].includes(state)} onClick={submit}>{t("Submit for Review")}</CompanyAction>
    <CompanyAction secondary to="/account">{t("Back to Company Profile")}</CompanyAction>
  </CompanyPage>;
}

export default function CompanyPages({ page }) {
  const app=useApp();
  if(app.workflow.role!=='company')return <Navigate to="/roles" replace/>;
  if(page==='/company/dashboard')return <CompanyDashboard/>;
  if(page.startsWith('/company/helpers'))return <CompanyTeam page={page}/>;
  if(page==='/company/requests')return <CompanyRequests/>;
  if(page.startsWith('/company/requests/'))return <CompanyBookingDetail id={page.split('/').at(-1)} request/>;
  if(['/company/bookings','/schedule','/flow/bookings'].includes(page))return <CompanySchedule/>;
  if(page.startsWith('/flow/bookings/'))return <CompanyBookingDetail id={page.split('/').at(-1)}/>;
  if(page==='/company/active')return <CompanyServiceList/>;
  if(page==='/company/completion')return <CompanyServiceList history/>;
  if(page==='/company/profile')return <CompanyProfile/>;
  if(page==='/company/verification')return <CompanyVerification/>;
  if(page==='/company/capacity')return <TeamCapacity/>;
  if(page==='/company/analytics')return <CompanyAnalytics/>;
  if(page==='/company/messages')return <CompanyCommunications/>;
  if(page==='/company/issues')return <CompanyIssues/>;
  return <Navigate to="/company/dashboard" replace/>;
}
