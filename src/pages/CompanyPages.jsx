import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import HomeWeek from '../components/HomeWeek.jsx';
import { useApp } from '../context/ScreenContext.jsx';
import { companyActiveStates, companyRequestGroup, companyRequestStates, companyTeam } from '../data/companyWorkspace.js';
import { isAssignedHelper, verificationState } from '../data/helperDashboard.js';
import { buildScheduleDay, countScheduleBookings, parseDate, weekStart } from '../data/schedule.js';
import { localDate } from '../data/workflow.js';
import { Input, Textarea } from './FlowControls.jsx';
import { CompanyAction, CompanyDocument, CompanyIcon, CompanyPage, CompanyPhoto, CompanyPill, teamArt } from './CompanyControls.jsx';
import { CompanyAppointmentCard, CompanyBookingCard, CompanyBookingDetail, CompanyRequests, CompanySchedule, CompanyServiceList } from './CompanyBookings.jsx';
import CompanyTeam from './CompanyTeam.jsx';
import { CompanyAnalytics, CompanyCommunications, CompanyIssues, TeamCapacity } from './CompanyOperations.jsx';
import { bookingStage, dayCapacity } from '../data/operations.js';
import './workplace.css';
import '../styles/company.css';

const byActivity = (a,b) => (b.history?.at(-1)?.at || b.createdAt || '').localeCompare(a.history?.at(-1)?.at || a.createdAt || '');
const dayTitle = new Intl.DateTimeFormat('en-GB', { weekday:'short', day:'numeric', month:'short' });

function CompanyDashboard() {
  const app=useApp(), today=localDate();
  const [params,setParams]=useSearchParams();
  const selectedDate=parseDate(params.get('date')) ? params.get('date') : today;
  const calendarStart=parseDate(weekStart(selectedDate));
  const members=companyTeam(app.workflow);
  const { company }=app.workflow;
  const verification=verificationState(company.verification);
  const day=buildScheduleDay(app.bookings,selectedDate);
  const scheduled=[...day.rows.filter(row=>row.type==='booking').map(row=>row.booking),...day.unscheduled]
    .sort((a,b)=>Number(companyActiveStates.includes(b.status))-Number(companyActiveStates.includes(a.status)));
  const requests=app.bookings.filter(booking=>companyRequestStates.includes(booking.status)&&companyRequestGroup(booking)!=='Expired').sort(byActivity);
  const capacity=members.map(member=>dayCapacity(member,app.bookings,selectedDate,new Date()));
  const scopes=[
    ['Booking issues',app.bookings.filter(booking=>bookingStage(booking)[0]==='Issues').length,'/company/issues'],
    ['Requests without a helper',requests.filter(booking=>!booking.helperId&&!booking.helper).length,'/company/requests?status=awaiting+assignment'],
    ['Requests closing soon',requests.filter(booking=>booking.status==='Requested' && +new Date(booking.date+'T'+booking.time)-Date.now()<86_400_000).length,'/company/requests'],
    ['Verification reviews',members.filter(member=>verificationState(member.verification)==='Under review').length,'/company/helpers'],
    ['Schedule conflicts',capacity.filter(day=>day.conflicts.length).length,'/company/capacity'],
  ].filter(([,count])=>count>0);
  const stats=[
    ['Helpers with Free Time',capacity.filter(day=>day.free.length).length,'team','mint','/company/capacity?date='+selectedDate],
    ['Total Helpers',members.length,'team','peach','/company/helpers'],
    ['New Requests',requests.filter(booking=>companyRequestGroup(booking)==='New requests').length,'requests','cream','/company/requests?status=new+requests'],
    ['Scheduled Services',day.count,'calendar','mint','/company/bookings?date='+selectedDate],
  ];
  return <CompanyPage className="company-home">
    <Link className="company-reminder" to="/company/verification">
      <CompanyIcon name={verification==='Verified'?'check':'requests'}/>
      <span><strong>Company Verification</strong><small>{verification}</small></span>
      <CompanyIcon name="arrow"/>
    </Link>
    <section className="company-home-hero">
      <div><h2>Your team</h2><CompanyAction to="/company/helpers">Manage Helpers <CompanyIcon name="arrow"/></CompanyAction></div>
      <img src={teamArt} alt=""/>
    </section>
    <section><h2>Company Overview</h2><div className="company-overview-grid">{stats.map(([label,count,icon,tone,to])=><Link className={'company-stat '+tone} key={label} to={to}><span className="company-icon-box"><CompanyIcon name={icon}/></span><span><strong>{count}</strong><small>{label}</small></span></Link>)}</div></section>
    {!!scopes.length&&<details className="company-form-card company-detail"><summary>Needs Your Attention · {scopes.reduce((sum,[,count])=>sum+count,0)}</summary>
      {scopes.map(([label,count,path])=><Link className="company-history-link" key={label} to={path}>{label}<small>{count}</small></Link>)}
    </details>}
    <section className="company-home-schedule" aria-labelledby="company-home-schedule-title">
      <div className="company-section-heading">
        <h2 id="company-home-schedule-title">{selectedDate===today?'Today’s Schedule':dayTitle.format(parseDate(selectedDate))}</h2>
        <Link className="company-text-link" to={'/company/bookings?date='+selectedDate}>View Schedule <CompanyIcon name="arrow"/></Link>
      </div>
      <HomeWeek selected={selectedDate} startDate={calendarStart} onSelect={date=>setParams(date===today?{}:{date},{replace:true})}
        countForDate={date=>countScheduleBookings(app.bookings,date)} selectionId="company-home-selected-day"/>
      <div className="company-stack" aria-live="polite">
        {scheduled.length ? scheduled.slice(0,3).map(booking=><CompanyAppointmentCard key={booking.id} booking={booking}
          member={members.find(member=>isAssignedHelper(booking,member))} returnPath={'/company/dashboard'+(selectedDate===today?'':'?date='+selectedDate)}/>) :
          <p className="company-inline-empty">No services scheduled for this day.</p>}
      </div>
    </section>
    <section><h2>Quick Actions</h2><div className="company-quick-grid">{[
      ['Add Helper','add','/company/helpers/new/personal'],['Bookings','calendar','/company/bookings'],['View Requests','requests','/company/requests'],
    ].map(([label,icon,to])=><Link key={to} to={to}><CompanyIcon name={icon}/>{label}</Link>)}</div></section>
    <details className="company-form-card company-detail"><summary>Operations</summary>
      <CompanyAction secondary to="/company/capacity">Team Capacity</CompanyAction>
      <CompanyAction secondary to="/company/messages">Company Messages</CompanyAction>
      <CompanyAction secondary to="/company/issues">Issue Management</CompanyAction>
      <CompanyAction secondary to="/company/analytics">Performance & Payments</CompanyAction>
    </details>
    {requests.length>0&&<section><div className="company-section-heading"><h2>Recent Requests</h2><Link className="company-text-link" to="/company/requests">View All <CompanyIcon name="arrow"/></Link></div>{requests.slice(0,2).map(booking=><CompanyBookingCard key={booking.id} booking={booking} request/>)}</section>}
  </CompanyPage>;
}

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
  return <CompanyPage className="company-registration"><header className="company-heading"><h2>Company Information</h2><p>Manage the details for your team.</p></header>
    <form onSubmit={submit}>
      <CompanyPhoto label="Upload Company Logo" value={logo} onChange={setLogo}/>
      <Input label="Company Name" name="name" defaultValue={company.name} required maxLength={80}/>
      <Input label="Business Registration Number" name="registration" defaultValue={company.registration} required maxLength={60}/>
      <Input label="Contact Phone" name="phone" type="tel" defaultValue={company.phone||''} maxLength={24}/>
      <Input label="Contact Email" name="email" type="email" defaultValue={company.email||''} maxLength={100}/>
      <Input label="Service Areas" name="area" defaultValue={company.area||''} required maxLength={160}/>
      <Textarea label="Company Description" name="bio" defaultValue={company.bio||''} maxLength={600}/>
      {error&&<p role="alert" className="flow-error">{error}</p>}
      <CompanyAction type="submit">Save Changes <CompanyIcon name="arrow"/></CompanyAction>
    </form>
    <CompanyAction secondary to="/company/verification">Manage Verification</CompanyAction>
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
    <section className="company-booking-intro company-form-card mint"><img src="/assets/265f7.png" alt=""/><div><CompanyPill tone="mint">{state}</CompanyPill><h2>Verify Your Company</h2><p>{state==='Under review'?'Your documents are saved for review.':'Save your registration and any supporting documents on this device.'}</p></div></section>
    {!company.name&&<CompanyAction secondary to="/company/profile">Complete Company Information</CompanyAction>}
    <CompanyDocument label="Business Registration" file={files.registration} onChange={file=>change('registration',file)} required/>
    <CompanyDocument label="Supporting Document" file={files.supporting} onChange={file=>change('supporting',file)}/>
    {company.documents?.length>0&&<p className="company-note">Earlier submissions: {company.documents.join(', ')}</p>}
    <CompanyAction disabled={!files.registration||!company.registration||['Verified','Under review'].includes(state)} onClick={submit}>Submit for Review</CompanyAction>
    <CompanyAction secondary to="/account">Back to Company Profile</CompanyAction>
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
