import BookingForm from './BookingForm.jsx';
import StoreCheckout from './StoreCheckout.jsx';
import {displayLabel} from '../data/display-labels.js';
import RoleSelection from '../components/RoleSelection.jsx';
import React, { useState } from 'react';
import { ImageExplorer } from '../components/ImageExplorer.jsx';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { services, helperDirectory, roleHomes, roleNames, localDate, uid, matchesHelper, transitionBooking } from '../data/workflow.js';
import '../styles/flow.css';
import {BrandVisual, BrandIcon} from '../components/BrandVisual.jsx';
import { appointmentFits } from '../data/helperDashboard.js';
import { HelperProfessional, isProfessionalRoute } from './HelperProfessional.jsx';
import { EditBookingTerms, HelperBookingDetail, HelperBookings } from './HelperBookings.jsx';

import { Action, Input, Select, Textarea, Card, Empty, Form, Check, Shell, Hero, money } from './FlowControls.jsx';
export { Action } from './FlowControls.jsx';

function useFlow() {
  const app=useApp(), go=useNavigate(), w=app.workflow;
  const patch=values=>app.setWorkflow(old=>({...old,...values}));
  const select=b=>{patch({selectedBooking:b.id});go(`/flow/bookings/${b.id}`);};
  const update=(id,event,data)=>{
    const booking=app.bookings.find(b=>String(b.id)===String(id));
    const changed=transitionBooking(booking,event,w.role,data);
    app.setBookings(all=>all.map(b=>b.id===booking.id?changed:b));
    return changed;
  };
  return {app,go,w,patch,select,update};
}
export default function FlowPages() {
  const {pathname:p}=useLocation();
  if(['/start','/onboarding','/auth','/verify','/complete-profile','/roles'].includes(p))return <Entry key={p} page={p}/>;
  if(p==='/flow/requirements'||p.startsWith('/flow/prepare/'))return <BookingForm/>;
  if(p==='/services'||p==='/helpers'||p==='/helpers/filters'||p.startsWith('/flow/prepare/')||p==='/flow/requirements')return <Preparation key={p} page={p}/>;
  if(p==='/booking')return <BookingForm/>;
  if(p==='/schedule'||p==='/flow/bookings')return <RoleBookings/>;
  if(p==='/monitoring/tracking')return <CurrentTracking/>;
  if(p.startsWith('/flow/bookings/'))return <RoleBookingDetail key={p} id={p.split('/')[3]}/>;
  if(p.startsWith('/helper/'))return <HelperPages key={p} page={p}/>;
  if(p.startsWith('/company/'))return <CompanyPages key={p} page={p}/>;
  if(p==='/checkout')return <StoreCheckout/>;
  if(p.startsWith('/orders/'))return <StoreCheckout orderId={p.split('/')[2]}/>;
  if(p.startsWith('/orders'))return <Checkout key={p} page={p}/>;
  if(p==='/flow/devices'||p.startsWith('/flow/device/'))return <Devices page={p}/>;
  if(p==='/flow/assistant')return <Assistant/>;
  if(p==='/flow/support')return <Support/>;
  return <Shell title="Page not found"><Empty text="Let's get you back home." to="/"/></Shell>;
}

function Entry({ page }) {
 const {app,w,patch,go}=useFlow();
 if(page==='/start')return <Shell title="Your home, organized" back={false}><Hero title="Life feels better with a little help." text="Find trusted help, care for your home, and keep everything together." image="/assets/b713a.png"/><div className="flow-brand">MAZBOT<span>Home. Help. Harmony.</span></div><Action to="/onboarding">Get started →</Action></Shell>;
 if(page==='/onboarding')return <Shell title="Welcome to MAZBOT"><Hero title="One home for every role." text="Book reliable help, find your next job, or manage your team."/>{[['01','House Owner','Find help, book services and monitor your home.'],['02','House Helper','Receive requests, find jobs and manage your schedule.'],['03','Company','Manage helpers, assign bookings and support customers.']].map(([n,title,desc])=><Card key={n}><span className="flow-badge">{n}</span><h2>{title}</h2><p>{desc}</p></Card>)}<Action to="/auth">Create account / Log in →</Action></Shell>;
 if(page==='/auth')return <Shell title="Let's get you connected" subtitle="Sign up or return to your account"><Form label="Continue with phone" submit={v=>{const phone=v.phone.replace(/\s/g,'');if(!/^\+?\d{10,15}$/.test(phone))throw Error('Enter a phone number with 10–15 digits.');patch({phone,authenticated:false,verified:false});go('/verify');}}><Input label="Phone number" name="phone" type="tel" autoComplete="tel" placeholder="+20 10 1234 5678" defaultValue={w.phone} required/><Check required>My phone number is correct.</Check></Form></Shell>;
 if(page==='/verify')return <Shell title="Verify your phone" subtitle={w.phone||'Start with your phone number'}>{!w.phone?<Action to="/auth">Enter phone number</Action>:<Form label="Verify phone" submit={v=>{if(v.code!=='123456')throw Error('Enter verification code 123456.');patch({authenticated:true,verified:true});go('/complete-profile');}}><Card tone="mint"><p>Verification code</p><strong className="flow-code">123456</strong></Card><Input label="Verification code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/><Action secondary onClick={()=>app.setToast('Verification code: 123456')}>Show code again</Action></Form>}</Shell>;
 if(page==='/complete-profile')return <Shell title="Make yourself at home"><Form label="Choose your role" submit={v=>{app.setProfile({...app.profile,...v});go('/roles');}}><Input label="Full name" name="name" defaultValue={app.profile.name} required minLength={2}/><Input label="Email (optional)" name="email" type="email" defaultValue={app.profile.email||''}/><Input label="City / area" name="area" defaultValue={app.profile.area||''} required/></Form></Shell>;
 return <RoleSelection onChoose={role=>{patch({role,onboarded:true});go(role==='company'&&!w.company.ready?'/company/profile':roleHomes[role]);}}/>;
}

function Preparation({ page }) {
 const {app,w,patch,go}=useFlow(); const r=w.requirements;
 const choose=service=>{app.setService(service);app.setFilters(v=>({...v,service}));patch({requirements:{...r,service}});go('/flow/requirements');};
 if(page==='/services')return <Shell title="Find your kind of help" subtitle="Services for everyday life"><Hero title="A helping hand, just for you." text="Tell us what your home needs. We'll help you find a match." image="/assets/b713a.png"/><div className="flow-service-grid">{services.map((s,i)=><button key={s} onClick={()=>choose(s)}><BrandVisual context={s}/><strong>{s}</strong><small>Explore helpers →</small></button>)}</div></Shell>;
 if(page==='/flow/requirements')return <Shell title="Service requirements" subtitle={`01 / 03 · ${app.service}`}><Form submit={v=>{patch({requirements:{...r,service:app.service,notes:v.notes,hours:Number(v.hours),trial:v.trial==='on'}});go('/flow/prepare/location');}}><Textarea label="What do you need help with?" name="notes" defaultValue={r.notes} placeholder="Rooms, tasks, special requests…" required minLength={5}/><Select label="Hours per visit" name="hours" defaultValue={r.hours}>{[2,4,6,8].map(n=><option key={n}>{n}</option>)}</Select><Check name="trial" defaultChecked={r.trial}>Start with a trial service</Check></Form></Shell>;
 if(page==='/flow/prepare/location')return <Shell title="Where & when?" subtitle="02 / 03 · Location and schedule"><Form submit={v=>{patch({requirements:{...r,...v}});app.setBookingDraft(old=>({...old,...v}));app.setFilters(old=>({...old,date:v.date}));go('/flow/prepare/budget');}}><Input label="Home address" name="address" defaultValue={r.address} minLength={8} required/><Input label="Preferred date" name="date" type="date" min={localDate()} defaultValue={r.date} required/><Input label="Start time" name="time" type="time" defaultValue={r.time} required/></Form></Shell>;
 if(page==='/flow/prepare/budget')return <Shell title="Your budget" subtitle="03 / 03 · Set a daily limit"><Hero title="The right help, at the right price." text="Compare providers within your preferred budget."/><Form label="Find matching helpers" submit={v=>{patch({requirements:{...r,budget:Number(v.budget)}});app.setFilters(old=>({...old,budget:Number(v.budget),service:app.service}));go('/helpers');}}><Input label="Maximum daily budget (EGP)" name="budget" type="number" min="100" max="10000" defaultValue={r.budget} required/></Form></Shell>;
 const directory=[...helperDirectory,...w.team.filter(h=>h.active!==false).map(h=>({...h,days:h.days||[0,1,2,3,4,5,6]}))];
 const list=directory.filter(h=>matchesHelper(h,app.filters));
 return <Shell title={`${app.service} helpers`} subtitle={`${list.length} matching helpers`}><div className="flow-toolbar"><Action secondary to="/helpers/filters">Filters</Action><Action secondary to="/services">Change service</Action></div>{list.map(h=><Card key={h.id}><div className="flow-provider"><img src={h.image||'/assets/b2a63.png'} alt=""/><div><h2>{h.name}</h2><p>{h.services.join(' · ')}</p><small>★ {h.rating || 'New'} · {h.location||'Cairo'}</small><strong>{money(h.price)} / day</strong></div><button aria-label={`Save ${h.name}`} onClick={()=>app.setSaved(old=>old.includes(h.id)?old.filter(id=>id!==h.id):[...old,h.id])}><BrandIcon name="heart" filled={app.saved.includes(h.id)}/></button></div><Action secondary onClick={()=>{app.setPerson(h.name);app.setHelperImage(h.image||'/assets/b2a63.png');app.setHelperPrice(h.price);patch({selectedHelper:h,selectedBooking:null});go('/helpers/profile');}}>View profile →</Action></Card>)}{!list.length&&<Empty text="No helpers match these filters." to="/helpers/filters" action="Adjust filters"/>}</Shell>;
}

function RegisterBooking() {
 const {app,w,patch,go}=useFlow(); const r=w.requirements;
 return <Shell title="Booking registration" subtitle="Review your request details"><Card tone="peach"><div className="flow-provider"><img src={app.helperImage} alt=""/><div><h2>{app.person}</h2><p>{app.service}</p><strong>{money(app.helperPrice)} / day</strong></div></div></Card><Action secondary to="/chats/conversation">Chat before booking</Action><Form label="Request booking" submit={v=>{
   if(v.date<localDate())throw Error('Choose today or a future date.');
   const b={id:uid(),replacementFor:w.replacementFor||null,helper:app.person,helperImage:app.helperImage,owner:app.profile.name,service:app.service,price:app.helperPrice,...v,trialRequired:v.trial==='on',status:'Requested',history:[{status:'Requested',role:'owner',at:new Date().toISOString()}],createdAt:new Date().toISOString()};
   app.setBookings(old=>[...old,b]);app.setBookingDraft(null);patch({selectedBooking:b.id,replacementFor:null});go('/flow/bookings/'+b.id);
 }}><Input label="Date" name="date" type="date" min={localDate()} defaultValue={r.date||app.filters.date} required/><Input label="Start time" name="time" type="time" defaultValue={r.time||'10:00'} required/><Input label="Home address" name="address" minLength={8} defaultValue={r.address} required/><Textarea label="Service requirements" name="notes" defaultValue={r.notes} required/><Check name="trial" defaultChecked={r.trial}>Trial service required</Check><p className="flow-note">You can review your request from Schedule.</p></Form></Shell>;
}
function RoleBookings() {
 return useApp().workflow.role==='helper' ? <HelperBookings/> : <BookingList/>;
}
function RoleBookingDetail({ id }) {
 return useApp().workflow.role==='helper' ? <HelperBookingDetail id={id}/> : <BookingDetail id={id}/>;
}
function BookingList() {
 const {app,w}=useFlow();
 const list=app.bookings;
 return <Shell title={w.role==='owner'?'Your schedule':'Bookings & schedule'} subtitle="Follow every request from start to finish"><Hero title="Everything in one place." text={`${list.length} requests in your schedule.`}/>{list.slice().reverse().map(b=><BookingCard key={b.id} b={b}/>)}{!list.length&&<Empty text="Your next service starts here." to={w.role==='owner'?'/services':'/helper/jobs'} action={w.role==='owner'?'Find a helper':'Find jobs'}/>}<Action secondary to={roleHomes[w.role]}>Back to home</Action></Shell>;
}
function CurrentTracking() {
  const {app,w}=useFlow();
  const booking=app.bookings.find(b=>b.id===w.selectedBooking) || app.bookings.slice().reverse().find(b=>['Confirmed','Trial','Active','Issue reported','Completion pending'].includes(b.status));
  return booking?<RoleBookingDetail id={String(booking.id)}/>:<Shell title="Service tracking"><Empty text="Choose a booking to track." to="/schedule" action="Open schedule"/></Shell>;
}
function BookingCard({ b }) { return <Card><span className="flow-badge">{b.status}</span><h2>{b.service}</h2><p>{b.helper} · {b.owner||'Home owner'}</p><p>{b.date} · {b.time}</p><strong>{money(b.price)}</strong><Action secondary to={'/flow/bookings/'+b.id}>View booking →</Action></Card>; }

function BookingDetail({ id }) {
 const {app,w,patch,go,update}=useFlow(); const b=app.bookings.find(x=>String(x.id)===id);
 const [error,setError]=useState(''); const [equipment,setEquipment]=useState(b?.equipment||[]);
 const [view,setView]=useState('');
 if(!b)return <Shell title="Booking not found"><Empty text="This request is no longer available." to="/schedule"/></Shell>;
 const owner=w.role==='owner', provider=w.role==='company', modern=b.agreementVersion===2;
 const act=(event,data={})=>{try{
   setError('');
   const terms=event==='propose'?data.proposal:event==='acceptChanges'?b.proposal:b;
   if(modern&&['accept','propose','acceptChanges','sign'].includes(event)&&!appointmentFits(b,terms,app.bookings,w.helper))throw Error('This time conflicts with the helper’s schedule. Choose another time.');
   update(id,event,data);setView('');
 }catch(e){setError(e.message);}};
 const restart=()=>{app.setService(b.service);app.setPerson(b.helper);app.setHelperPrice(b.price);patch({requirements:{...w.requirements,service:b.service,notes:b.notes,date:'',address:b.address,trial:b.trialRequired},replacementFor:b.id});go('/helpers');};
 const total=Number(b.price)+Number(b.equipmentTotal||0);
 return <Shell title="Booking details" subtitle={`Request ${String(b.id).slice(0,8)}`}><Card tone="mint"><span className="flow-badge">{b.status}</span><h2>{b.service}</h2><p>{b.helper} · {b.date} at {b.time}</p><p>{b.address}</p>{b.coordinates&&<a href={`https://www.openstreetmap.org/?mlat=${b.coordinates.lat}&mlon=${b.coordinates.lng}#map=17/${b.coordinates.lat}/${b.coordinates.lng}`} target="_blank" rel="noreferrer">View pinned location</a>}<p style={{whiteSpace:'pre-line'}}>{b.notes}</p>{b.requirements&&<div className="booking-request-summary"><p>{b.requirements.workType||'Daily'} · {b.requirements.duration||'1 month'} · {b.requirements.hours} hours per visit</p><p>{(b.requirements.days||[]).map(day=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][day]).join(' · ')}</p>{b.service==='Nanny'&&<p>{b.requirements.children||1} children · Ages: {(b.requirements.ages||[]).join(', ')||'To confirm'}</p>}<p>Budget: EGP {b.requirements.minBudget||0}–{b.requirements.budget} / day</p></div>}<strong>{money(b.price)} / service</strong>{b.trialRequired&&<p>Includes a trial service</p>}</Card>{error&&<p role="alert" className="flow-error">{error}</p>}
 <div className="flow-toolbar"><Action secondary onClick={()=>{app.setPerson(b.helper);app.setHelperImage(b.helperImage||app.helperImage);patch({selectedBooking:b.id});go('/chats/conversation');}}>Chat</Action><Action secondary to="/roles">Switch role</Action></div>
 {b.status==='Requested'&&<Card><h2>Waiting for a response</h2><p>Review your request details while you wait for a response.</p>{provider&&<><Action onClick={()=>act('accept')}>Accept request</Action><Action secondary onClick={()=>setView('changes')}>Propose changes</Action><Action secondary onClick={()=>act('decline')}>Decline request</Action></>}{owner&&<Action secondary onClick={()=>act('cancel')}>Cancel request</Action>}</Card>}
 {view==='changes'&&<EditBookingTerms booking={b} close={()=>setView('')} submit={proposal=>{
   if(modern&&!appointmentFits(b,proposal,app.bookings,w.helper))throw Error('Choose a time that fits the helper’s schedule.');
   update(id,'propose',{proposal});setError('');setView('');
 }}/>}
 {b.status==='Changes proposed'&&<Card><h2>Review proposed changes</h2><p>{b.proposal?.date} at {b.proposal?.time}{b.proposal?.hours?' · '+b.proposal.hours+' hours':''}</p><strong>{money(b.proposal?.price)}</strong><p>{b.proposal?.terms}</p><p>{b.proposal?.changeNote}</p>{(owner ? b.proposalBy!=='owner' : provider&&b.proposalBy==='owner')?<><Action onClick={()=>act('acceptChanges')}>Accept changes</Action><Action secondary onClick={()=>setView('changes')}>Suggest changes</Action><Action secondary onClick={()=>act('rejectChanges')}>Decline changes</Action></>:<p>Waiting for the other party’s decision.</p>}</Card>}
 {['Declined','Request closed','Cancelled','Replacement requested'].includes(b.status)&&<Card><h2>{b.status==='Replacement requested'?'Find a replacement':'Find another match'}</h2><p>Your previous request is kept in your history.</p>{owner&&<Action onClick={restart}>Browse other profiles</Action>}</Card>}
 {b.status==='Accepted'&&<Card><h2>Service agreement</h2><p>{b.helper} will provide {b.service.toLowerCase()} at {b.address} on {b.date} at {b.time} for {money(b.price)}.</p><p>{b.trialRequired?'A trial visit is included. You can continue, request a replacement, or end the agreement.':'You can report a service issue for company support.'}</p>{modern&&<dl><div><dt>House owner</dt><dd>{b.agreementAccepted?.owner?'Accepted':'Pending'}</dd></div><div><dt>House helper</dt><dd>{b.agreementAccepted?.helper?'Accepted':'Pending'}</dd></div></dl>}{owner&&!b.agreementAccepted?.owner&&<Form label="Accept service agreement" submit={()=>act('sign',modern?{}:{agreedAt:new Date().toISOString()})}><Check required>I have reviewed the service, schedule and price.</Check></Form>}{owner&&modern&&<Action secondary onClick={()=>setView('changes')}>Suggest changes</Action>}{owner&&<Action secondary onClick={()=>act('cancel')}>Cancel request</Action>}</Card>}
 {b.status==='Agreement signed'&&<Card><h2>Need equipment?</h2><p>Add optional equipment or continue without it.</p>{[['Monitoring Camera',300],['Mobility Ramp',300]].map(([name,price])=><Check key={name} disabled={!owner} checked={equipment.includes(name)} onChange={e=>setEquipment(old=>e.target.checked?[...old,name]:old.filter(x=>x!==name))}>{name} · {money(price)}</Check>)}{owner&&<Action onClick={()=>act('equipment',{equipment,equipmentTotal:equipment.length*300})}>{equipment.length?'Add equipment & continue':'Continue without equipment'}</Action>}</Card>}
 {b.status==='Summary ready'&&<Card><h2>Booking summary</h2><dl><div><dt>Service</dt><dd>{money(b.price)}</dd></div><div><dt>Equipment</dt><dd>{money(b.equipmentTotal)}</dd></div><div><dt>Total</dt><dd>{money(total)}</dd></div></dl>{owner&&<Form label="Confirm booking" submit={v=>act('pay',{paid:total,paymentMethod:v.method,paidAt:new Date().toISOString(),paymentReference:uid()})}><Select label="Payment method" name="method"><option>Card</option><option>Wallet</option></Select><Check required>I have reviewed the booking details.</Check></Form>}</Card>}
 {b.status==='Confirmed'&&<Card tone="peach"><h2>Booking confirmed</h2><p>Booking total: {money(b.paid)}.</p><p>Your service is on the schedule. {b.trialRequired?'The first visit is a trial.':''}</p>{provider?<Action onClick={()=>act('start')}>Start {b.trialRequired?'trial':'service'}</Action>:<p>The assigned helper can start the service from their schedule.</p>}<Action secondary to="/schedule">View schedule</Action></Card>}
 {b.status==='Trial'&&<Card><h2>How is your trial going?</h2>{owner?<><Action onClick={()=>act('continue')}>Continue service</Action><Action secondary onClick={()=>act('replace')}>Request replacement</Action><Action secondary onClick={()=>act('end')}>End agreement</Action></>:<p>Waiting for the owner's trial decision.</p>}</Card>}
 {b.status==='Active'&&<Card tone="mint"><h2>Service in progress</h2><div className="flow-progress"><span>Confirmed</span><span>Started</span><span>In progress</span></div>{provider&&<Action onClick={()=>act('complete',{completedAt:new Date().toISOString()})}>Mark service complete</Action>}<Action secondary to="/flow/devices">Connected devices</Action></Card>}
 {['Active','Trial','Confirmed'].includes(b.status)&&(owner||(w.role==='helper'&&provider))&&<Action secondary onClick={()=>setView('issue')}>Report an issue</Action>}
 {view==='issue'&&<Card><Form label="Save support request" submit={v=>act('issue',{issue:v.issue})}><Textarea label="What happened?" name="issue" required minLength={5}/></Form></Card>}
 {b.status==='Completion pending'&&<Card tone="mint"><h2>Confirm service completion</h2><p>The helper marked this service as completed.</p>{owner&&<Action onClick={()=>act('confirmCompletion',{completedAt:new Date().toISOString()})}>Confirm Completion</Action>}</Card>}
 {b.status==='Issue reported'&&<Card><h2>Company intervention</h2><p>{b.issue}</p>{w.role==='company'?<><Action onClick={()=>act('resolve',{resolution:'Resolved by company'})}>Resolve & resume service</Action><Action secondary onClick={()=>act('replace')}>Arrange replacement</Action><Action secondary onClick={()=>act('end')}>End agreement</Action></>:<p>Your support request is saved.</p>}</Card>}
 {b.status==='Ended'&&<Card><h2>Agreement ended</h2><p>The next step is a refund / compensation review.</p>{(owner||w.role==='company')&&<Action onClick={()=>act('refund')}>Request refund review</Action>}</Card>}
 {b.status==='Refund review'&&<Card><h2>Refund / compensation review</h2><p>Amount under review: {money(b.paid)}</p>{w.role==='company'?<Form label="Record refund decision" submit={v=>{if(Number(v.amount)>Number(b.paid||0))throw Error('Refund cannot exceed the recorded payment.');act('settleRefund',{refundAmount:Number(v.amount),refundReason:v.reason});}}><Input label="Refund amount (EGP)" name="amount" type="number" min="0" max={b.paid||0} defaultValue={b.paid||0} required/><Textarea label="Decision notes" name="reason" required/></Form>:<p>Awaiting review.</p>}</Card>}
 {b.status==='Refunded'&&<Card><h2>Review completed</h2><p>Refund decision saved: {money(b.refundAmount)}.</p><p>{b.refundReason}</p><Action to={roleHomes[w.role]}>Finish journey</Action></Card>}
 {['Completed','Reviewed'].includes(b.status)&&<Card tone="mint"><h2>Service completed</h2><dl><div><dt>Total</dt><dd>{money(total)}</dd></div><div><dt>Recorded payment</dt><dd>{money(b.paid)}</dd></div><div><dt>Balance</dt><dd>{money(Math.max(0,total-Number(b.paid||0)))}</dd></div></dl>{b.status==='Completed'&&owner&&<Form label="Submit review" submit={v=>act('review',{review:{rating:Number(v.rating),text:v.text}})}><Select label="Rating" name="rating">{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} stars</option>)}</Select><Textarea label="Your review" name="text" required minLength={3}/></Form>}{b.review&&<p>★ {b.review.rating} · {b.review.text}</p>}{owner&&<Action secondary onClick={()=>{app.setPerson(b.helper);app.setHelperPrice(b.price);app.setService(b.service);patch({selectedBooking:null,requirements:{...w.requirements,notes:b.notes,address:b.address,date:''}});go('/booking');}}>Renew / rebook</Action>}<Action secondary to={roleHomes[w.role]}>Finish journey</Action></Card>}
 <details className="flow-card"><summary>Request history</summary><ol className="flow-history">{(b.history||[]).map((h,i)=><li key={i}><strong>{h.status}</strong><small>{roleNames[h.role]} · {new Date(h.at).toLocaleString()}</small></li>)}</ol></details>
 </Shell>;
}

function DocumentFields({ current=[] }) { return <><Input label="Attach documents" name="documents" type="file" accept=".pdf,.jpg,.jpeg,.png" multiple required={!current.length}/>{current.length>0&&<p>Attached: {current.join(', ')}</p>}</>; }
function DocumentsForm({ title, data, onSave }) {
 const [files,setFiles]=useState(data.documents||[]);
 return <><h2>{title}</h2><Input label="Select documents" type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={e=>setFiles(Array.from(e.target.files).map(f=>f.name))}/><ul>{files.map(f=><li key={f}>{f}</li>)}</ul><Action disabled={!files.length} onClick={()=>onSave(files)}>Submit for review</Action></>;
}
function HelperPages({ page }) {
 const {app,w,patch,go}=useFlow(); const h=w.helper;
 if(w.role!=='helper')return <Shell title="House Helper account"><Action to="/roles">Switch to House Helper</Action></Shell>;
 if(isProfessionalRoute(page))return <HelperProfessional path={page}/>;
 if(page==='/helper/profile')return <Navigate to="/account" replace/>;
 if(page==='/helper/requests')return <Navigate to="/schedule?tab=Requests" replace/>;
 if(page==='/helper/jobs')return <Jobs/>;
 if(page.startsWith('/helper/jobs/'))return <JobDetail id={page.split('/')[3]}/>;
 if(page==='/helper/applications')return <Shell title="Your applications">{w.applications.filter(a=>a.helper===h.name).map(a=><Card key={a.id}><span className="flow-badge">{a.status}</span><h2>{a.title}</h2><p>{a.message}</p>{a.bookingId?<Action to={'/flow/bookings/'+a.bookingId}>Open service agreement</Action>:<Action secondary to={'/helper/jobs/'+a.jobId}>View job</Action>}{a.status==='Declined'&&<Action to="/helper/jobs">Browse other jobs</Action>}</Card>)}{!w.applications.some(a=>a.helper===h.name)&&<Empty text="No applications yet." to="/helper/jobs" action="Find jobs"/>}</Shell>;
 return <Shell title="Helper account"><Action to="/helper/home">Back to helper home</Action></Shell>;
}
function Jobs() {
 const {w}=useFlow(); const [search,setSearch]=useState('');const [service,setService]=useState('All');
 const jobs=w.jobs.filter(j=>j.open!==false&&(service==='All'||j.service===service)&&`${j.title} ${j.address}`.toLowerCase().includes(search.toLowerCase()));
 return <Shell title="Find your next job"><Input label="Search jobs" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Service or location"/><Select label="Service filter" value={service} onChange={e=>setService(e.target.value)}><option>All</option>{services.map(s=><option key={s}>{s}</option>)}</Select><Action secondary to="/helper/applications">Track applications</Action>{jobs.map(j=><Card key={j.id}><span className="flow-badge">{j.service}</span><h2>{j.title}</h2><p>{j.address} · {j.date}</p><strong>{money(j.price)}</strong><Action to={'/helper/jobs/'+j.id}>View job details</Action></Card>)}{!jobs.length&&<Empty text="No open jobs match your search."/>}<p className="flow-note">Companies can publish jobs from their dashboard.</p></Shell>;
}
function JobDetail({ id }) {
 const {w,patch,go}=useFlow(); const job=w.jobs.find(j=>j.id===id);const application=w.applications.find(a=>a.jobId===id&&a.helper===w.helper.name);
 return <Shell title="Job details">{!job?<Empty text="Job not found." to="/helper/jobs"/>:<><Card tone="peach"><h2>{job.title}</h2><p>{job.description}</p><p>{job.address} · {job.date} at {job.time}</p><strong>{money(job.price)}</strong></Card>{application?<><span className="flow-badge">{application.status}</span><Action to="/helper/applications">Track application</Action>{application.status==='Declined'&&<Action secondary to="/helper/jobs">Browse other jobs</Action>}</>:job.open===false?<Empty text="This job is closed." to="/helper/jobs"/>:<Form label="Apply for job" submit={v=>{patch({applications:[...w.applications,{id:uid(),jobId:id,title:job.title,helper:w.helper.name,message:v.message,status:'Applied'}]});go('/helper/applications');}}><Textarea label="Why are you a good fit?" name="message" required minLength={5}/></Form>}</>}</Shell>;
}

function CompanyPages({ page }) {
 const {app,w,patch,go}=useFlow(); const c=w.company;
 const save=values=>patch({company:{...c,...values}});
 if(w.role!=='company')return <Shell title="Company dashboard"><Action to="/roles">Switch to Company</Action></Shell>;
 if(page==='/company/profile')return <Shell title="Your company profile"><Form submit={v=>{save(v);go('/company/verification');}}><Input label="Company name" name="name" defaultValue={c.name} required/><Input label="Registration number" name="registration" defaultValue={c.registration} required/><Input label="Contact phone" name="phone" type="tel" defaultValue={c.phone||w.phone} required/><Input label="Service area" name="area" defaultValue={c.area||''} required/></Form></Shell>;
 if(page==='/company/verification')return <Shell title="Company verification"><DocumentsForm title="Business registration documents" data={c} onSave={documents=>{save({documents,verification:'Pending review',ready:true});go('/company/dashboard');}}/></Shell>;
 if(page==='/company/dashboard')return <Shell title={c.name||'Company dashboard'} subtitle="Your people. Your services."><Hero title="Keep every home in good hands." text={`${app.bookings.filter(b=>b.status==='Requested').length} booking requests · ${app.bookings.filter(b=>b.status==='Issue reported').length} issues to review.`}/><span className="flow-badge">Company verification: {displayLabel(c.verification)}</span><div className="flow-menu"><Action to="/company/helpers">Manage helpers →</Action><Action to="/company/requests">Booking requests & assignment →</Action><Action to="/company/active">Active services & support →</Action><Action to="/company/completion">Completed services →</Action><Action secondary to="/company/jobs">Jobs & applications</Action><Action secondary to="/company/profile">Edit company profile</Action><Action secondary to="/company/verification">Verification documents</Action></div></Shell>;
 if(page==='/company/helpers')return <ManageHelpers/>;
 if(page==='/company/requests')return <Shell title="Booking requests">{app.bookings.filter(b=>['Requested','Changes proposed','Accepted','Agreement signed'].includes(b.status)).map(b=><Card key={b.id}><h2>{b.service}</h2><p>{b.owner} · {b.status}</p><Select label={`Assign helper for ${b.service}`} value={b.helper} disabled={b.status==='Agreement signed'} onChange={e=>{const helper=[...helperDirectory,...w.team].find(h=>h.name===e.target.value);app.setBookings(all=>all.map(x=>x.id===b.id?{...x,helper:e.target.value,status:'Requested',proposal:null,proposalBy:null,agreementAccepted:{},helperId:helper?.id,helperImage:helper?.image,assignedBy:c.name,history:[...(x.history||[]),{status:'Helper assigned: '+e.target.value,role:'company',at:new Date().toISOString()}]}:x));}}>{[...new Set([b.helper,...helperDirectory.filter(h=>h.services.includes(b.service)).map(h=>h.name),...w.team.filter(h=>h.active!==false&&h.services.includes(b.service)).map(h=>h.name)])].map(name=><option key={name}>{name}</option>)}</Select><Action to={'/flow/bookings/'+b.id}>Review request / confirm assignment</Action></Card>)}{!app.bookings.some(b=>['Requested','Changes proposed','Accepted','Agreement signed'].includes(b.status))&&<Empty text="No pending booking requests."/>}</Shell>;
 if(page==='/company/active'||page==='/company/completion'){
   const statuses=page.endsWith('active')?['Summary ready','Confirmed','Trial','Active','Completion pending','Issue reported','Replacement requested','Ended','Refund review']:['Completed','Reviewed','Refunded','Declined','Cancelled','Request closed'];
   const bookings=app.bookings.filter(b=>statuses.includes(b.status));
   return <Shell title={page.endsWith('active')?'Active services & support':'Completion history'}>{bookings.map(b=><BookingCard key={b.id} b={b}/>)}{!bookings.length&&<Empty text="No services in this view yet."/>}{page.endsWith('active')&&w.reports.map(r=><Card key={r.id}><span className="flow-badge">{r.status}</span><h2>General support request</h2><p>{r.text}</p>{r.status!=='Resolved'&&<Action onClick={()=>patch({reports:w.reports.map(x=>x.id===r.id?{...x,status:'Resolved'}:x)})}>Mark resolved</Action>}</Card>)}<Action secondary to="/company/dashboard">Back to dashboard</Action></Shell>;
 }
 if(page==='/company/jobs')return <CompanyJobs/>;
 return <Shell title="Company dashboard"><Action to="/company/dashboard">Open dashboard</Action></Shell>;
}
function ManageHelpers() {
 const {app,w,patch}=useFlow();
 return <Shell title="Manage helpers"><Card tone="mint"><h2>Helper document review</h2><p>{w.helper.name||'No registered helper'}</p><p>{w.helper.documents.join(', ')||'No documents submitted'}</p><span className="flow-badge">{displayLabel(w.helper.verification)}</span>{w.helper.documents.length>0&&<><Action onClick={()=>patch({helper:{...w.helper,verification:'Verified',verificationUpdatedAt:new Date().toISOString(),verificationNote:''}})}>Mark verified</Action><Action secondary onClick={()=>patch({helper:{...w.helper,verification:'Additional information required',verificationUpdatedAt:new Date().toISOString(),verificationNote:'Replace any unreadable documents and submit again.'}})}>Request more documents</Action><Action secondary onClick={()=>patch({helper:{...w.helper,verification:'Verification unsuccessful',verificationUpdatedAt:new Date().toISOString(),verificationNote:'Review the submitted files before sending them again.'}})}>Record unsuccessful review</Action></>}</Card>{w.team.map(h=><Card key={h.id}><h2>{h.name}</h2><p>{h.services.join(', ')} · {money(h.price)}</p><Check checked={h.active!==false} onChange={e=>patch({team:w.team.map(x=>x.id===h.id?{...x,active:e.target.checked}:x)})}>Available for assignment</Check></Card>)}<Card><h2>Add a team member</h2><Form label="Add helper" submit={v=>patch({team:[...w.team,{id:uid(),name:v.name,services:[v.service],price:Number(v.price),rating:0,days:[0,1,2,3,4],image:'/assets/b2a63.png',active:true}]})}><Input label="Full name" name="name" required/><Select label="Service" name="service">{services.map(s=><option key={s}>{s}</option>)}</Select><Input label="Daily rate (EGP)" name="price" type="number" min="100" defaultValue="400" required/></Form></Card></Shell>;
}
function CompanyJobs() {
 const {app,w,patch}=useFlow();
 const decide=(a,status)=>{
   let bookingId=null;
   if(status==='Accepted'){
     const j=w.jobs.find(j=>j.id===a.jobId); bookingId=uid();
     app.setBookings(old=>[...old,{id:bookingId,agreementVersion:2,helperId:a.helper===w.helper.name?'registered-helper':undefined,helper:a.helper,owner:app.profile.name,service:j.service,price:j.price,date:j.date,time:j.time,address:j.address,notes:j.description,status:'Accepted',history:[{status:'Application accepted',role:'company',at:new Date().toISOString()}]}]);
   }
   patch({applications:w.applications.map(x=>x.id===a.id?{...x,status,bookingId}:x),jobs:status==='Accepted'?w.jobs.map(j=>j.id===a.jobId?{...j,open:false}:j):w.jobs});
 };
 return <Shell title="Jobs & applications"><Card><h2>Publish a job</h2><Form label="Publish job" submit={v=>patch({jobs:[...w.jobs,{...v,price:Number(v.price),id:uid(),open:true}]})}><Input label="Job title" name="title" required/><Select label="Service" name="service">{services.map(s=><option key={s}>{s}</option>)}</Select><Textarea label="Requirements" name="description" required/><Input label="Location / address" name="address" required/><Input label="Date" name="date" type="date" min={localDate()} required/><Input label="Time" name="time" type="time" defaultValue="10:00" required/><Input label="Pay (EGP)" name="price" type="number" min="100" defaultValue="450" required/></Form></Card><h2 className="flow-section">Applications</h2>{w.applications.map(a=><Card key={a.id}><span className="flow-badge">{a.status}</span><h2>{a.helper}</h2><p>{a.title}</p><p>{a.message}</p>{a.status==='Applied'&&<><Action onClick={()=>decide(a,'Accepted')}>Accept application</Action><Action secondary onClick={()=>decide(a,'Declined')}>Decline application</Action></>}{a.bookingId&&<Action to={'/flow/bookings/'+a.bookingId}>View agreement</Action>}</Card>)}{!w.applications.length&&<p className="flow-note">Helper applications will appear here.</p>}<h2 className="flow-section">Published jobs</h2>{w.jobs.map(j=><Card key={j.id}><h2>{j.title}</h2><p>{j.open===false?'Closed':'Open'} · {money(j.price)}</p><Action secondary onClick={()=>patch({jobs:w.jobs.map(x=>x.id===j.id?{...x,open:x.open===false}:x)})}>{j.open===false?'Reopen job':'Close job'}</Action></Card>)}</Shell>;
}

function Checkout({ page }) {
 const {app,w,patch,go}=useFlow();const total=app.cart.reduce((sum,p)=>sum+p.quantity*p.price,0);
 if(page==='/orders')return <Shell title="Your orders">{w.orders.map(o=><Card key={o.id}><h2>Order {o.id.slice(0,8)}</h2><p>{o.status==='Confirmed'?'Saved':displayLabel(o.status)} · {money(o.total)}</p><Action to={'/orders/'+o.id}>View order</Action></Card>)}{!w.orders.length&&<Empty text="No orders yet." to="/store" action="Explore store"/>}</Shell>;
 if(page.startsWith('/orders/')){
   const o=w.orders.find(o=>o.id===page.split('/')[2]);
   return <Shell title="Order confirmation">{o?<><Hero title="Your order details are saved." text="Everything in one place, ready to review."/>{o.items.map(i=><Card key={i.key}><h2>{i.name}</h2><p>{i.quantity} × {money(i.price)}</p></Card>)}<Card><p>{o.address}</p><p>{displayLabel(o.payment)}</p><strong>Total {money(o.total)}</strong></Card><Action to="/store">Continue shopping</Action><Action secondary to="/orders">Order history</Action></>:<Empty text="Order not found." to="/orders"/>}</Shell>;
 }
 return <Shell title="Checkout" subtitle="Delivery and order summary">{!app.cart.length?<Empty text="Your cart is empty." to="/store" action="Explore store"/>:<><Card><h2>{app.cart.reduce((s,i)=>s+i.quantity,0)} items</h2><strong>{money(total)}</strong></Card><Form label="Confirm order" submit={v=>{const order={id:uid(),items:app.cart.map(p=>({...p})),total,...v,status:'Confirmed',createdAt:new Date().toISOString()};patch({orders:[...w.orders,order]});app.setCart([]);go('/orders/'+order.id);}}><Input label="Delivery address" name="address" minLength={8} required/><Input label="Contact phone" name="phone" type="tel" required pattern="[+0-9 ]{10,20}" defaultValue={w.phone}/><Select label="Payment method" name="payment"><option>Card</option><option>Cash on delivery</option></Select><Check required>I have reviewed my order details.</Check></Form></>}</Shell>;
}
function Devices({ page }) {
 const {w,patch,app}=useFlow();const [zoom,setZoom]=useState(1);
 if(page.startsWith('/flow/device/')){
   const d=w.devices.find(d=>d.id===page.split('/')[3]);
   return <Shell title={d?.name||'Device not found'}>{d?<><span className="flow-badge">{d.online?'Available':'Offline'}</span>{d.online?<ImageExplorer src="/assets/living-room.png" alt="Living room preview" cover/>:<Empty text="This camera is offline. Check power and connection."/>}<Action to="/flow/devices">Back to devices</Action></>:<Action to="/flow/devices">Connected devices</Action>}</Shell>;
 }
 return <Shell title="Connected devices"><Hero title="Stay close to home." text="Choose a device to inspect its room preview." image="/assets/c4d8a.png"/>{w.devices.map(d=><Card key={d.id}><span className="flow-badge">{d.online?'Online':'Offline'}</span><h2>{d.name}</h2><Action to={'/flow/device/'+d.id}>Select device</Action></Card>)}<Check checked={w.cameraAlerts} onChange={e=>patch({cameraAlerts:e.target.checked})}>Camera alerts</Check><Action secondary onClick={()=>app.setToast(w.devices.some(d=>!d.online)?'Bedroom camera is offline. Your other cameras are available.':'All cameras are available.')}>Recent alerts</Action></Shell>;
}
function Assistant() {
 const {app}=useFlow(); const [question,setQuestion]=useState(''); const [answer,setAnswer]=useState('');
 return <Shell title="Home assistant"><Hero title="What can we help you find?" text="Quick guidance for your MAZBOT journey." image="/assets/b713a.png"/><Form label="Ask" submit={()=>setAnswer(/camera|monitor/i.test(question)?'Open Connected devices to inspect a camera preview. Offline cameras need their power and connection checked.':/book|helper|clean/i.test(question)?'Choose a service, enter your requirements and schedule, then compare helpers. Your request appears in Schedule while the helper responds.':/pay|refund/i.test(question)?'Payment and refund status appear in your booking details. Company support reviews ended agreements.':'You can browse services, track bookings in Schedule, or contact company support using the links below.')}><Input label="Your question" value={question} onChange={e=>setQuestion(e.target.value)} required/></Form>{answer&&<Card><p role="status">{answer}</p></Card>}<Action secondary to="/services">Find a helper</Action><Action secondary to="/flow/devices">Connected devices</Action><Action secondary to="/flow/support">Contact support</Action></Shell>;
}
function Support() {
 const {w,patch,app}=useFlow();
 return <Shell title="Support"><Form label="Save support request" submit={v=>{patch({reports:[...w.reports,{id:uid(),text:v.text,status:'Open'}]});app.setToast('Support request saved.');}}><Textarea label="How can we help?" name="text" required minLength={5}/></Form>{w.reports.map(r=><Card key={r.id}><span className="flow-badge">{r.status}</span><p>{r.text}</p></Card>)}</Shell>;
}
