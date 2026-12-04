import React, { useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { BrandVisual } from '../components/BrandVisual.jsx';
import { BookingHelperPortrait } from '../components/HelperPortrait.jsx';
import { assignCompanyHelper, companyActiveStates, companyHistoryStates, companyId, companyRequestGroup, companyTeam, getAssignableHelpers } from '../data/companyWorkspace.js';
import { canStartService, transitionBooking } from '../data/bookingState.js';
import { bookingStage, dayCapacity } from '../data/operations.js';
import { companyChannel, companyMessagePath } from '../data/bookingMessages.js';
import { BookingActivity, ServiceProgress, TermsComparison } from './Workplace.jsx';
import { isAssignedHelper } from '../data/helperDashboard.js';
import { bookingTime, buildScheduleDay, dateKey, parseDate, scheduleGroup, scheduleStatus } from '../data/schedule.js';
import { money, Input, Select, Textarea } from './FlowControls.jsx';
import { BookingTile, ScheduleWeek, timeRange, Timeline, useScheduleClock } from './SchedulePage.jsx';
import { CompanyAction, CompanyChips, CompanyDialog, CompanyEmpty, CompanyIcon, CompanyPage, CompanyPill } from './CompanyControls.jsx';
import { CompanyHelperCard } from './CompanyTeam.jsx';

const recent = booking => booking.history?.at(-1)?.at || booking.createdAt || '';
const completed = status => ['Completed','Reviewed'].includes(status);
const labels = {'Issue reported':'Issue reported','Replacement requested':'Replacement requested', 'Refunded':'Refund decision recorded'};
const statusLabel = (booking,now) => labels[booking.status] || scheduleStatus(booking,'company',now);
const sortDate = (a,b) => (bookingTime(a).start??Infinity)-(bookingTime(b).start??Infinity);
const latestFirst = (a,b) => recent(b).localeCompare(recent(a));
const dayLabel = key => parseDate(key)?.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})||'Date to confirm';

export function CompanyAppointmentCard({ booking, member, returnPath }) {
  const group=scheduleGroup(booking);
  const tone=group==='Upcoming'?'peach':group==='Completed'?'cream':'mint';
  const name=member?.name||booking.helper||'Unassigned';
  return <Link className={'company-appointment '+tone} to={'/flow/bookings/'+encodeURIComponent(booking.id)} state={{ scheduleReturn:returnPath }}>
    <BookingHelperPortrait booking={booking} name={name} className="company-appointment-avatar" loading="lazy"/>
    <span className="company-appointment-main">
      <strong>{booking.service||'Home service'}</strong>
      <span className="company-appointment-helper">{name}</span>
      <span className="company-appointment-line"><CompanyIcon name="clock"/>{timeRange(bookingTime(booking))}</span>
      {booking.address&&<span className="company-appointment-line"><CompanyIcon name="pin"/>{booking.address}</span>}
    </span>
    <span className="company-appointment-side">
      <CompanyPill tone={tone}>{statusLabel(booking,new Date())}</CompanyPill>
      <span className="company-appointment-end">
        {booking.price!=null&&<b>{money(booking.price)}</b>}
        <span className="company-round-arrow"><CompanyIcon name="arrow"/></span>
      </span>
    </span>
  </Link>;
}

export function CompanyBookingCard({ booking, request=false, now=new Date() }) {
  const time=timeRange(bookingTime(booking)), tone=completed(booking.status)||['Confirmed','Active','Trial'].includes(booking.status)?'mint':'peach';
  const hours=booking.requirements?.hours ?? booking.hours;
  const href=request?'/company/requests/':'/flow/bookings/';
  return <Link className={'company-booking-card '+tone} to={href+encodeURIComponent(booking.id)}>
    {booking.helper ? <BookingHelperPortrait booking={booking} className="company-booking-portrait"/> : <BrandVisual context={booking.service}/>}
    <div><div className="company-booking-heading"><strong>{booking.service||'Home service'}</strong><CompanyPill tone={tone}>{statusLabel(booking,now)}</CompanyPill></div>
      <small><CompanyIcon name="person"/>{request?booking.owner||'House owner':(booking.helper||'Helper to be assigned')+' · '+(booking.owner||'House owner')}</small>
      <small><CompanyIcon name="clock"/>{request && booking.requirements?.workType ? booking.requirements.workType+' · ':''}{booking.date?parseDate(booking.date)?.toLocaleDateString('en-GB',{day:'numeric',month:'short'})+' · ':''}{time}</small>
      {request&&hours!=null&&<small>{hours} {Number(hours)===1?'hour':'hours'}</small>}
      {booking.address&&<small><CompanyIcon name="pin"/>{booking.address}</small>}
      {booking.price!=null&&<b>{money(booking.price)}</b>}
    </div><span className="company-round-arrow"><CompanyIcon name="arrow"/></span>
  </Link>;
}

export function CompanyRequests() {
  const app=useApp(), [params,setParams]=useSearchParams();
  const statuses=['All','New requests','Awaiting assignment','Awaiting helper','Negotiation','Agreement','Awaiting payment','Confirmed','Active','Completed','Issues','Closed','Expired'];
  const legacyFilters={ 'in review':'Negotiation', assigned:'Awaiting helper' };
  const filter=statuses.find(status=>status.toLowerCase()===params.get('status'))||legacyFilters[params.get('status')]||'All';
  const all=[...app.bookings].sort(latestFirst);
  const list=all.filter(b=>filter==='All'||(filter==='New requests'?companyRequestGroup(b)===filter:bookingStage(b)[0]===filter));
  return <CompanyPage>
    <CompanyChips options={statuses} label="Request status" value={filter} onSelect={status=>setParams(status==='All'?{}:{status:status.toLowerCase()},{replace:true})}/>
    {list.length?<div className="company-stack">{list.map(booking=><CompanyBookingCard key={booking.id} booking={booking} request/>)}</div>:
      <CompanyEmpty title={filter==='All'?'No booking requests':`No ${filter.toLowerCase()} requests`} detail="Requests for your team will appear here." art="/assets/a362e.png"/>}
  </CompanyPage>;
}

export function CompanySchedule() {
  const app=useApp(), {search}=useLocation(), [params,setParams]=useSearchParams();
  const now=useScheduleClock(), today=dateKey(now), date=parseDate(params.get('date'))?params.get('date'):today;
  const views=['Schedule','Upcoming','Active','Completed','Cancelled'];
  const view=views.includes(params.get('view'))?params.get('view'):'Schedule';
  const helper=params.get('helper')||'',service=params.get('service')||'',status=params.get('status')||'';
  const [filters,setFilters]=useState(Boolean(helper||service||status));
  const team=companyTeam(app.workflow);
  const selectedHelper=team.find(member=>member.id===helper);
  const update=(key,value)=>setParams(current=>{
    const next=new URLSearchParams(current);
    if(value)next.set(key,value);else next.delete(key);
    return next;
  });
  const list=app.bookings.filter(booking=>(!helper||(selectedHelper&&isAssignedHelper(booking,selectedHelper)))&&(!service||booking.service===service)&&(!status||booking.status===status));
  const scheduled=list.filter(booking=>companyActiveStates.includes(booking.status)||completed(booking.status));
  const day=buildScheduleDay(scheduled,date,{now});
  // Parallel work belongs to different helpers. Show chronological cards without a company-wide free-time band.
  const rows=day.rows.flatMap(entry=>entry.type==='booking'?[{...entry,concurrent:false}]:entry.type==='now'?[entry]:entry.currentTime?[entry.currentTime]:[]);
  const dayTimeline={...day,rows};
  const filtered=list.filter(booking=>{
    if(view==='Upcoming')return booking.status==='Confirmed'&&booking.date>=today;
    if(view==='Active')return companyActiveStates.includes(booking.status)&&booking.status!=='Confirmed';
    if(view==='Completed')return completed(booking.status);
    return ['Cancelled','Declined','Request closed'].includes(booking.status);
  }).sort(view==='Upcoming'?sortDate:latestFirst);
  const cardProps={role:'company',now,returnPath:'/company/bookings'+search};
  return <CompanyPage className="schedule-page company-schedule">
    <ScheduleWeek selected={date} today={today} bookings={scheduled} selectDay={value=>update('date',value)}/>
    <div className="company-section-heading"><h2>Bookings</h2><button className="company-text-link" aria-expanded={filters} onClick={()=>setFilters(!filters)}><CompanyIcon name="filter"/> Filters</button></div>
    {filters&&<section className="company-form-card"><div className="company-field-row equal"><Select label="Helper" value={helper} onChange={event=>update('helper',event.target.value)}><option value="">All helpers</option>{team.map(member=><option key={member.id} value={member.id}>{member.name}</option>)}</Select><Select label="Service" value={service} onChange={event=>update('service',event.target.value)}><option value="">All services</option>{[...new Set(app.bookings.map(booking=>booking.service))].filter(Boolean).map(value=><option key={value}>{value}</option>)}</Select></div><Select label="Booking status" value={status} onChange={event=>update('status',event.target.value)}><option value="">All statuses</option>{[...new Set(app.bookings.map(booking=>booking.status))].map(value=><option key={value}>{value}</option>)}</Select></section>}
    <CompanyChips options={views} value={view} label="Booking view" onSelect={value=>update('view',value==='Schedule'?'':value)}/>
    {view==='Schedule'?<><div className="company-section-heading"><h2>{dayLabel(date)}</h2><CompanyPill tone="mint">{day.count} {day.count===1?'service':'services'}</CompanyPill></div>
      {day.count?<Timeline day={dayTimeline} {...cardProps}/>:<CompanyEmpty title="No services on this date" art="/assets/a362e.png"/>}</>:
      filtered.length?<div className="company-stack">{filtered.map(booking=><BookingTile key={booking.id} {...cardProps} booking={booking} time={bookingTime(booking)} showDate/>)}</div>:<CompanyEmpty title={`No ${view.toLowerCase()} bookings`} art="/assets/a362e.png"/>}
    <div className="company-detail-actions"><CompanyAction secondary to="/company/active">Active Services</CompanyAction><CompanyAction secondary to="/company/completion">Service History</CompanyAction><CompanyAction secondary to="/company/capacity">Team Capacity</CompanyAction></div>
  </CompanyPage>;
}

export function CompanyServiceList({ history = false }) {
  const app=useApp(),[filter,setFilter]=useState('All');
  const choices=history?['All','Completed','Cancelled','Refunded','Other']:['All','Confirmed','In progress','Issues','Completion pending'];
  const all=app.bookings.filter(booking=>(history?companyHistoryStates:companyActiveStates).includes(booking.status));
  const group=booking=>history?(completed(booking.status)?'Completed':['Cancelled','Declined','Request closed'].includes(booking.status)?'Cancelled':booking.status==='Refunded'?'Refunded':'Other'):
    ['Active','Trial'].includes(booking.status)?'In progress':booking.status==='Issue reported'?'Issues':booking.status;
  const list=all.filter(booking=>filter==='All'||group(booking)===filter).sort(history?latestFirst:sortDate);
  const reports=(app.workflow.reports||[]).filter(report=>report.bookingId?app.bookings.some(b=>b.id===report.bookingId):report.companyId===companyId(app.workflow));
  return <CompanyPage><CompanyChips options={choices} value={filter} label="Service status" onSelect={setFilter}/>
    {list.length?<div className="company-stack">{list.map(booking=><React.Fragment key={booking.id}><CompanyBookingCard booking={booking}/>{history&&(booking.completedAt||booking.review)&&<p className="company-note">{booking.completedAt&&new Date(booking.completedAt).toLocaleDateString('en-GB')} {booking.review&&`· ★ ${booking.review.rating} · ${booking.review.text}`}</p>}</React.Fragment>)}</div>:
      <CompanyEmpty title={history?'No services in this view':'No active services in this view'} art="/assets/a362e.png"/>}
    {!history&&reports.map(report=><section key={report.id} className="company-form-card"><CompanyPill>{report.status}</CompanyPill><h3>Support Request</h3><p>{report.text}</p></section>)}
    <CompanyAction secondary to={history?'/company/bookings':'/flow/support'}>{history?'Back to Bookings':'Get Support'}</CompanyAction>
  </CompanyPage>;
}

const decisionLabels={start:'Start Service',complete:'Mark Service Completed',resolve:'Resolve & Resume',replace:'Request Replacement',end:'End Agreement',refund:'Open Refund Review',settleRefund:'Record Refund Decision'};

export function CompanyBookingDetail({ id, request = false }) {
  const app=useApp(),{state}=useLocation();
  const [dialog,setDialog]=useState(''),[selected,setSelected]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const [replacement,setReplacement]=useState(null);
  const booking=app.bookings.find(item=>String(item.id)===String(id));
  if(!booking)return <Navigate to={request?'/company/requests':'/company/bookings'} replace/>;
  const replacementTerms=booking.status==='Replacement requested' ? replacement : null;
  const terms=replacementTerms ? {...booking,...replacementTerms} : booking;
  const needsFutureTime=booking.status==='Replacement requested' && !(Date.parse(terms.date+'T'+terms.time)>Date.now());
  const candidates=getAssignableHelpers(app.workflow,terms,app.bookings).filter(member=>!booking.assignedAt||booking.helperId!==member.id);
  const canAssign=['Requested','Replacement requested'].includes(booking.status);
  const actions={Confirmed:canStartService(booking)?['start']:[],Trial:['replace','end'],Active:['complete','end'],'Issue reported':['resolve','replace','end'],Ended:['refund'],'Refund review':['settleRefund']}[booking.status]||[];
  const [stage,nextAction]=bookingStage(booking);
  const decision=dialog&&dialog!=='assign'?decisionLabels[dialog]:'Assign a Helper';
  const payment=booking.paid!=null?money(booking.paid)+' recorded':booking.status==='Summary ready'?'Awaiting payment':'Not recorded';
  const returnPath=state?.scheduleReturn;
  const fromHome=returnPath?.split('?')[0]==='/company/dashboard';
  const backTo=fromHome||returnPath?.split('?')[0]==='/company/bookings'?returnPath:request?'/company/requests':'/company/bookings';

  function confirm(event) {
    event.preventDefault();
    const fields=Object.fromEntries(new FormData(event.currentTarget));
    try {
      const note=fields.notes?.trim();
      const amount=Number(fields.amount);
      if(dialog==='settleRefund'&&(!Number.isFinite(amount)||amount<0||amount>Number(booking.paid||0))) throw new Error('Enter an amount within the payment recorded.');
      const change=dialog==='assign'?assignCompanyHelper(app.workflow,booking,selected,app.bookings,new Date(),replacementTerms):transitionBooking(booking,dialog,'company',{
        ...(dialog==='resolve'&&{resolution:note}), ...(dialog==='complete'&&{completionRequestedAt:new Date().toISOString()}),
        ...(dialog==='settleRefund'&&{refundAmount:amount,refundReason:note}),
      });
      app.setBookings(current=>current.map(item=>item.id===booking.id&&item.status===booking.status&&recent(item)===recent(booking)?change:item));
      setNotice(dialog==='assign'?`${change.helper} was assigned.`:'Booking updated.');
      setDialog('');setSelected('');setError('');
    } catch (err) { setError(err.message); }
  }

  return <CompanyPage>
    <section className="company-booking-intro company-form-card mint">{booking.helper?
      <BookingHelperPortrait booking={booking} className="company-booking-portrait"/>:<BrandVisual context={booking.service}/>}
      <div><CompanyPill tone="mint">{statusLabel(booking,new Date())}</CompanyPill><h2>{booking.service}</h2>
        {booking.helper&&<p><strong>{booking.helper}</strong></p>}<p>{booking.owner||'House owner'}</p></div></section>
    {notice&&<p className="company-success" role="status"><CompanyIcon name="check"/>{notice}</p>}
    <section className="company-form-card"><h3>Service Details</h3><dl>
      <div><dt>Assigned helper</dt><dd>{booking.helper||'Waiting for assignment'}</dd></div><div><dt>Schedule</dt><dd>{dayLabel(booking.date)} · {timeRange(bookingTime(booking))}</dd></div>
      <div><dt>Duration</dt><dd>{booking.requirements?.hours??booking.hours??'To confirm'} {booking.requirements?.hours||booking.hours?'hours':''}</dd></div>
      <div><dt>Location</dt><dd>{booking.address||'To confirm'}</dd></div><div><dt>Service value</dt><dd>{money(booking.price)}</dd></div></dl>
      {booking.notes&&<><h3>Requirements</h3><p className="company-booking-notes">{booking.notes}</p></>}
      {booking.proposal&&<><h3>Proposed Changes</h3><TermsComparison booking={booking}/></>}
      <p>{stage}{nextAction&&' · '+nextAction}</p>
    </section>
    {canAssign&&stage!=='Expired'&&<section className="company-form-card"><h3>Helper Assignment</h3><p>{booking.assignedAt?'The assigned helper can respond in their workspace.':'Choose a verified team member who can take this booking.'}</p>
      {booking.status==='Replacement requested'&&<><div className="company-field-row equal">
        <Input label="Replacement date" type="date" min={dateKey(new Date())} value={terms.date||''} onChange={event=>setReplacement({date:event.target.value,time:terms.time})}/>
        <Input label="Replacement time" type="time" value={terms.time||''} onChange={event=>setReplacement({date:terms.date,time:event.target.value})}/>
      </div><p>Both participants will review the agreement before the new helper can start.</p></>}
      {needsFutureTime&&<p className="company-note">Choose a future time to see available replacements.</p>}
      <CompanyAction disabled={!candidates.length||needsFutureTime} onClick={()=>{setError('');setDialog('assign');}}>Assign Helper</CompanyAction>{!candidates.length&&!needsFutureTime&&<>
      <p className="company-note">No other verified team member matches the service, location and time.</p>
      <CompanyAction secondary to="/company/capacity">Review another time</CompanyAction></>}</section>}
    <section className="company-form-card"><h3>Service Agreement</h3><dl><div><dt>House owner</dt><dd>{booking.agreementAccepted?.owner||(!booking.agreementVersion&&booking.agreedAt)?'Accepted':'Pending'}</dd></div><div><dt>House helper</dt><dd>{booking.agreementAccepted?.helper?'Accepted':'Pending'}</dd></div><div><dt>Payment</dt><dd>{payment}</dd></div></dl>
      {booking.status==='Completion pending'&&<p>Waiting for the house owner to confirm completion.</p>}
      {booking.status==='Refunded'&&<p>{money(booking.refundAmount)} decision recorded. {booking.refundReason}</p>}
    </section>
    {booking.issue&&<section className="company-form-card peach"><h3>Reported Issue</h3><p>{booking.issue}</p><p>{booking.history?.findLast(item=>item.event==='issue')?.at?.slice(0,10)}</p>{booking.resolution&&<p>{booking.resolution}</p>}</section>}
    {actions.map((action,index)=><CompanyAction key={action} secondary={index>0} onClick={()=>{setError('');setDialog(action);}}>{decisionLabels[action]}</CompanyAction>)}
    {booking.review&&<section className="company-form-card"><h3>Review</h3><p>★ {booking.review.rating} · {booking.review.text}</p></section>}
    {companyChannel(booking,app.workflow,'owner')&&<CompanyAction secondary to={companyMessagePath(booking,'owner')}>Message Homeowner</CompanyAction>}
    {companyChannel(booking,app.workflow,'helper')&&<CompanyAction secondary to={companyMessagePath(booking,'helper')}>Message Helper</CompanyAction>}
    {['Active','Trial','Completion pending'].includes(booking.status)&&<ServiceProgress booking={booking}/>}
    <BookingActivity booking={booking}/>
    <CompanyAction secondary to={backTo}>Back to {fromHome?'Home':request?'Requests':'Bookings'}</CompanyAction>
    {dialog&&<CompanyDialog title={decision} onClose={()=>{setDialog('');setError('');setSelected('');}} sheet>
      <form onSubmit={confirm}>
        {dialog==='assign'?<><p>Matches are verified for this service, area and time. The list prioritizes fewer commitments, then relevant experience.</p><div className="company-stack">{candidates.map(member=><div key={member.id}>
          <CompanyHelperCard member={member} bookings={app.bookings} status="Available" selected={selected===member.id} onClick={()=>setSelected(member.id)}/>
          <small>{dayCapacity(member,app.bookings,terms.date).intervals.length} other commitments that day</small>
        </div>)}</div></>:
          <p>{dialog==='settleRefund'?'Record a decision against the payment saved for this booking.':`Confirm this update for ${booking.owner || 'the house owner'} and ${booking.helper || 'the assigned helper'}.`}</p>}
        {dialog==='settleRefund'&&<Input label="Amount (EGP)" name="amount" type="number" min="0" max={Number(booking.paid||0)} step="0.01" required/>}
        {['resolve','settleRefund'].includes(dialog)&&<Textarea label="Decision notes" name="notes" required minLength={3}/>}
        {error&&<p className="flow-error" role="alert">{error}</p>}
        <CompanyAction type="submit" disabled={dialog==='assign'&&!selected}>{dialog==='assign'?'Confirm Assignment':decision}</CompanyAction>
      </form>
    </CompanyDialog>}
  </CompanyPage>;
}
