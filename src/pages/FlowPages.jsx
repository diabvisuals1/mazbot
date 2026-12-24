import { t } from "../data/messages.js";
import BookingForm from './BookingForm.jsx';
import LiveInRoomDetails from '../components/LiveInRoomDetails.jsx';
import StoreCheckout from './StoreCheckout.jsx';
import {displayLabel} from '../data/display-labels.js';
import RoleSelection from '../components/RoleSelection.jsx';
import React, { lazy, useState } from 'react';
import { ImageExplorer } from '../components/ImageExplorer.jsx';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { services, helperDirectory, discoveryHelpers, roleHomes, localDate, uid, matchesHelper } from '../data/workflow.js';
import '../styles/flow.css';
import {BrandVisual, BrandIcon} from '../components/BrandVisual.jsx';
import { HelperProfessional, isProfessionalRoute } from './HelperProfessional.jsx';
import { EditBookingTerms, HelperBookingDetail } from './HelperBookings.jsx';
import { BookingHelperPortrait } from '../components/HelperPortrait.jsx';
import { bookingHelperPortrait } from '../data/helperPortrait.js';
import SchedulePage from './SchedulePage.jsx';
import SafetyCenter from './SafetyCenter.jsx';
import CompareHelpers from './CompareHelpers.jsx';
import { companyChannel } from '../data/bookingMessages.js';
import { BookingActivity, CompanyContact, OperationalConversation, ServiceProgress, ServiceWorkspace, TermsComparison } from './Workplace.jsx';
import { isBookingExpired, transitionBooking as applyBookingEvent } from '../data/bookingState.js';

import { Action, Input, Select, Textarea, Card, Empty, Form, Check, Shell, Hero, money } from './FlowControls.jsx';
export { Action } from './FlowControls.jsx';
const CompanyPages = lazy(() => import('./CompanyPages.jsx'));

function useFlow() {
  const app=useApp(), go=useNavigate(), w=app.workflow;
  const patch=values=>app.setWorkflow(old=>({...old,...values}));
  const select=b=>{patch({selectedBooking:b.id});go(`/flow/bookings/${b.id}`);};
  const update=(id,event,data)=>{
    const booking=app.bookings.find(b=>String(b.id)===String(id));
    const changed=applyBookingEvent(booking,event,w.role,data);
    app.setBookings(all=>all.map(b=>b===booking?changed:b));
    return changed;
  };
  return {app,go,w,patch,select,update};
}
export default function FlowPages() {
  const {pathname:p}=useLocation();
  const {workflow}=useApp();
  const companyBookingRoute=workflow.role==='company'&&(p==='/schedule'||p==='/flow/bookings'||p.startsWith('/flow/bookings/'));
  if(['/start','/onboarding','/auth','/verify','/complete-profile','/roles'].includes(p))return <Entry key={p} page={p}/>;
  if(p==='/flow/requirements'||p.startsWith('/flow/prepare/'))return <BookingForm/>;
  if(p==='/company/jobs')return <CompanyJobs/>;
  if(p.startsWith('/company/')||companyBookingRoute)return <CompanyPages key={p} page={p}/>;
  if(p==='/helpers/compare')return <CompareHelpers/>;
  if(p==='/services'||p==='/helpers'||p==='/helpers/filters'||p.startsWith('/flow/prepare/')||p==='/flow/requirements')return <Preparation key={p} page={p}/>;
  if(p==='/booking')return <BookingForm/>;
  if(p==='/schedule'||p==='/flow/bookings')return <RoleBookings/>;
  if(p==='/monitoring/tracking')return <CurrentTracking/>;
  if(p.startsWith('/flow/bookings/'))return <RoleBookingDetail key={p} id={p.split('/')[3]}/>;
  if(p.startsWith('/flow/message/'))return <OperationalConversation key={p} id={p.split('/')[3]}/>;
  if(p.startsWith('/helper/service/'))return <ServiceWorkspace key={p} id={p.split('/')[3]}/>;
  if(p.startsWith('/helper/'))return <HelperPages key={p} page={p}/>;
  if(p==='/checkout')return <StoreCheckout/>;
  if(p.startsWith('/orders/'))return <StoreCheckout orderId={p.split('/')[2]}/>;
  if(p.startsWith('/orders'))return <Checkout key={p} page={p}/>;
  if(p==='/flow/devices'||p.startsWith('/flow/device/'))return <Devices page={p}/>;
  if(p==='/flow/assistant')return <Assistant/>;
  if(p==='/flow/support')return <SafetyCenter/>;
  return <Shell title={t("Page not found")}><Empty text={t("Let's get you back home.")} to="/"/></Shell>;
}

function Entry({ page }) {
 const {app,w,patch,go}=useFlow();
 if(page==='/start')return <Shell title={t("Your home, organized")} back={false}><Hero title={t("Life feels better with a little help.")} text={t("Find trusted help, care for your home, and keep everything together.")} image="/assets/b713a.png"/><div className="flow-brand">MAZBOT<span>{t("Home. Help. Harmony.")}</span></div><Action to="/onboarding">{t("Get started →")}</Action></Shell>;
 if(page==='/onboarding')return <Shell title={t("Welcome to MAZBOT")}><Hero title={t("One home for every role.")} text={t("Book reliable help, find your next job, or manage your team.")}/>{[['01','House Owner','Find help, book services and monitor your home.'],['02','House Helper','Receive requests, find jobs and manage your schedule.'],['03','Company','Manage helpers, assign bookings and support customers.']].map(([n,title,desc])=><Card key={n}><span className="flow-badge">{n}</span><h2>{t(title)}</h2><p>{t(desc)}</p></Card>)}<Action to="/auth">{t("Create account / Log in →")}</Action></Shell>;
 if(page==='/auth')return <Shell title={t("Let's get you connected")} subtitle={t("Sign up or return to your account")}><Form label={t("Continue with phone")} submit={v=>{const phone=v.phone.replace(/\s/g,'');if(!/^\+?\d{10,15}$/.test(phone))throw Error('Enter a phone number with 10–15 digits.');patch({phone,authenticated:false,verified:false});go('/verify');}}><Input label={t("Phone number")} name="phone" type="tel" autoComplete="tel" placeholder="+20 10 1234 5678" defaultValue={w.phone} required/><Check required>{t("My phone number is correct.")}</Check></Form></Shell>;
 if(page==='/verify')return <Shell title={t("Verify your phone")} subtitle={t(w.phone||'Start with your phone number')}>{!w.phone?<Action to="/auth">{t("Enter phone number")}</Action>:<Form label={t("Verify phone")} submit={v=>{if(v.code!=='123456')throw Error('Enter verification code 123456.');patch({authenticated:true,verified:true});go('/complete-profile');}}><Card tone="mint"><p>{t("Verification code")}</p><strong className="flow-code">123456</strong></Card><Input label={t("Verification code")} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/><Action secondary onClick={()=>app.setToast('Verification code: 123456')}>{t("Show code again")}</Action></Form>}</Shell>;
 if(page==='/complete-profile')return <Shell title={t("Make yourself at home")}><Form label={t("Choose your role")} submit={v=>{app.setProfile({...app.profile,...v});go('/roles');}}><Input label={t("Full name")} name="name" defaultValue={app.profile.name} required minLength={2}/><Input label={t("Email (optional)")} name="email" type="email" defaultValue={app.profile.email||''}/><Input label={t("City / area")} name="area" defaultValue={app.profile.area||''} required/></Form></Shell>;
 return <RoleSelection profiles={{owner:app.profile,helper:w.helper,company:w.company}} onChoose={(role, identity)=>{
   if(role==='owner')app.setProfile(current=>({...current,...identity}));
   app.setWorkflow(current=>({...current,role,onboarded:true,helperPreviewId:null,
     ...(role==='owner'?{}:{[role]:{...current[role],...identity}})}));
   go(roleHomes[role]);
 }}/>;
}

function Preparation({ page }) {
 const {app,w,patch,go}=useFlow(); const r=w.requirements;
 const choose=service=>{app.setService(service);app.setFilters(v=>({...v,service}));patch({requirements:{...r,service}});go('/flow/requirements');};
 if(page==='/services')return <Shell title={t("Find your kind of help")} subtitle={t("Services for everyday life")}><Hero title={t("A helping hand, just for you.")} text={t("Tell us what your home needs. We'll help you find a match.")} image="/assets/b713a.png"/><div className="flow-service-grid">{services.map((s,i)=><button key={s} onClick={()=>choose(s)}><BrandVisual context={s}/><strong>{s}</strong><small>{t("Explore helpers →")}</small></button>)}</div></Shell>;
 if(page==='/flow/requirements')return <Shell title={t("Service requirements")} subtitle={t(`01 / 03 · ${app.service}`)}><Form submit={v=>{patch({requirements:{...r,service:app.service,notes:v.notes,hours:Number(v.hours),trial:v.trial==='on'}});go('/flow/prepare/location');}}><Textarea label={t("What do you need help with?")} name="notes" defaultValue={r.notes} placeholder={t("Rooms, tasks, special requests…")} required minLength={5}/><Select label={t("Hours per visit")} name="hours" defaultValue={r.hours}>{[2,4,6,8].map(n=><option key={n}>{n}</option>)}</Select><Check name="trial" defaultChecked={r.trial}>{t("Start with a trial service")}</Check></Form></Shell>;
 if(page==='/flow/prepare/location')return <Shell title={t("Where & when?")} subtitle="02 / 03 · Location and schedule"><Form submit={v=>{patch({requirements:{...r,...v}});app.setBookingDraft(old=>({...old,...v}));app.setFilters(old=>({...old,date:v.date}));go('/flow/prepare/budget');}}><Input label={t("Home address")} name="address" defaultValue={r.address} minLength={8} required/><Input label={t("Preferred date")} name="date" type="date" min={localDate()} defaultValue={r.date} required/><Input label={t("Start time")} name="time" type="time" defaultValue={r.time} required/></Form></Shell>;
 if(page==='/flow/prepare/budget')return <Shell title={t("Your budget")} subtitle="03 / 03 · Set a daily limit"><Hero title={t("The right help, at the right price.")} text={t("Compare providers within your preferred budget.")}/><Form label={t("Find matching helpers")} submit={v=>{patch({requirements:{...r,budget:Number(v.budget)}});app.setFilters(old=>({...old,budget:Number(v.budget),service:app.service}));go('/helpers');}}><Input label={t("Maximum daily budget (EGP)")} name="budget" type="number" min="100" max="10000" defaultValue={r.budget} required/></Form></Shell>;
 const directory=discoveryHelpers(w);
 const list=directory.filter(h=>matchesHelper(h,app.filters));
 return <Shell title={t(`${app.service} helpers`)} subtitle={t(`${list.length} matching helpers`)}><div className="flow-toolbar"><Action secondary to="/helpers/filters">{t("Filters")}</Action><Action secondary to="/services">{t("Change service")}</Action></div>{list.map(h=><Card key={h.id}><div className="flow-provider"><img src={h.image||'/assets/b2a63.png'} alt=""/><div><h2>{t(h.name)}</h2><p>{t(h.services.join(' · '))}</p><small>★ {t(h.rating || 'New')} · {t(h.location||'Cairo')}</small><strong>{t(money(h.price))} / day</strong></div><button aria-label={t(`Save ${h.name}`)} onClick={()=>app.setSaved(old=>old.includes(h.id)?old.filter(id=>id!==h.id):[...old,h.id])}><BrandIcon name="heart" filled={app.saved.includes(h.id)}/></button></div><Action secondary onClick={()=>{app.setPerson(h.name);app.setHelperImage(h.image||'/assets/b2a63.png');app.setHelperPrice(h.price);patch({selectedHelper:h,selectedBooking:null});go('/helpers/profile');}}>{t("View profile →")}</Action></Card>)}{!list.length&&<Empty text={t("No helpers match these filters.")} to="/helpers/filters" action="Adjust filters"/>}</Shell>;
}

function RegisterBooking() {
 const {app,w,patch,go}=useFlow(); const r=w.requirements;
 return <Shell title={t("Booking registration")} subtitle={t("Review your request details")}><Card tone="peach"><div className="flow-provider"><BookingHelperPortrait booking={{helper:app.person}}/><div><h2>{t(app.person)}</h2><p>{t(app.service)}</p><strong>{t(money(app.helperPrice))} / day</strong></div></div></Card><Action secondary to="/chats/conversation">{t("Chat before booking")}</Action><Form label={t("Request booking")} submit={v=>{
   if(v.date<localDate())throw Error('Choose today or a future date.');
   const b={id:uid(),replacementFor:w.replacementFor||null,helper:app.person,helperImage:bookingHelperPortrait({helper:app.person},w,helperDirectory),ownerId:app.profile.id,owner:app.profile.name,service:app.service,price:app.helperPrice,...v,trialRequired:v.trial==='on',status:'Requested',history:[{status:'Requested',role:'owner',at:new Date().toISOString()}],createdAt:new Date().toISOString()};
   app.setBookings(old=>[...old,b]);app.setBookingDraft(null);patch({selectedBooking:b.id,replacementFor:null});go('/flow/bookings/'+b.id);
 }}><Input label={t("Date")} name="date" type="date" min={localDate()} defaultValue={r.date||app.filters.date} required/><Input label={t("Start time")} name="time" type="time" defaultValue={r.time||'10:00'} required/><Input label={t("Home address")} name="address" minLength={8} defaultValue={r.address} required/><Textarea label={t("Service requirements")} name="notes" defaultValue={r.notes} required/><Check name="trial" defaultChecked={r.trial}>{t("Trial service required")}</Check><p className="flow-note">{t("You can review your request from Schedule.")}</p></Form></Shell>;
}
function RoleBookings() {
 return <SchedulePage/>;
}
function RoleBookingDetail({ id }) {
 const { workflow }=useApp();
 return workflow.role==='helper' ? <HelperBookingDetail id={id}/> : <BookingDetail id={id}/>;
}
function CurrentTracking() {
  const {app,w}=useFlow();
  const booking=app.bookings.find(b=>b.id===w.selectedBooking) || app.bookings.slice().reverse().find(b=>['Confirmed','Trial','Active','Issue reported','Completion pending'].includes(b.status));
  return booking?<RoleBookingDetail id={String(booking.id)}/>:<Shell title={t("Service tracking")}><Empty text={t("Choose a booking to track.")} to="/schedule" action="Open schedule"/></Shell>;
}

function BookingDetail({ id }) {
 const {app,w,patch,go,update}=useFlow(); const b=app.bookings.find(x=>String(x.id)===id);
 const [error,setError]=useState(''); const [equipment,setEquipment]=useState(b?.equipment||[]);
 const [view,setView]=useState('');
 if(!b)return <Shell title={t("Booking not found")}><Empty text={t("This request is no longer available.")} to="/schedule"/></Shell>;
 const owner=w.role==='owner', provider=w.role==='company', modern=b.agreementVersion===2;
 const act=(event,data={})=>{try{
   setError('');
   const terms=event==='propose'?data.proposal:event==='acceptChanges'?b.proposal:b;
   const assignedHelper=[...w.team,...helperDirectory].find(member=>b.helperId?member.id===b.helperId:member.name===b.helper)||w.helper;
   if(modern&&['accept','propose','acceptChanges','sign'].includes(event)&&!app.checkAppointment(b,terms,assignedHelper))throw Error('This time conflicts with the helper’s schedule. Choose another time.');
   if(event==='approveTime'){
     const hours=Number(b.requirements?.hours??b.hours)+Number(b.extensionRequest?.minutes)/60;
     if(!app.checkAppointment(b,{...b,hours},assignedHelper)) throw Error('The additional time conflicts with the helper’s schedule.');
   }
   update(id,event,data);setView('');
 }catch(e){setError(e.message);}};
 const restart=()=>{app.setService(b.service);app.setPerson(b.helper);app.setHelperPrice(b.price);patch({requirements:{...w.requirements,service:b.service,notes:b.notes,date:'',address:b.address,trial:b.trialRequired},replacementFor:b.id});go('/helpers');};
 const rebook=()=>{
   const helper=[...w.team,...helperDirectory].find(item=>b.helperId?item.id===b.helperId:item.name===b.helper);
   if(!helper){patch({selectedBooking:null,replacementFor:null});go('/helpers');return;}
   app.setPerson(helper.name);app.setHelperPrice(b.price);app.setService(b.service);
   patch({selectedBooking:null,selectedHelper:helper,requirements:{...w.requirements,...b.requirements,service:b.service,address:b.address,date:'',time:b.time}});
   go('/booking');
 };
 const total=Number(b.price)+Number(b.equipmentTotal||0);
 const expired=isBookingExpired(b);
 return <Shell title={t("Booking details")} subtitle={t(`Request ${String(b.id).slice(0,8)}`)}><Card tone="mint"><span className="flow-badge">{t(b.status)}</span><h2>{t(b.service)}</h2>{b.helper&&<div className="flow-booking-helper"><BookingHelperPortrait booking={b}/><strong>{t(b.helper)}</strong></div>}<p>{t(b.date)}{t(" at ")}{t(b.time)}</p><p>{t(b.address)}</p>{b.coordinates&&<a href={`https://www.openstreetmap.org/?mlat=${b.coordinates.lat}&mlon=${b.coordinates.lng}#map=17/${b.coordinates.lat}/${b.coordinates.lng}`} target="_blank" rel="noreferrer">{t("View pinned location")}</a>}<p style={{whiteSpace:'pre-line'}}>{t(b.notes)}</p>{b.requirements&&<div className="booking-request-summary"><p>{t(b.requirements.workType||'Daily')} · {t(b.requirements.duration||'1 month')} · {t(b.requirements.hours)}{t(" hours per visit")}</p><p>{t((b.requirements.days||[]).map(day=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][day]).join(' · '))}</p>{b.service==='Nanny'&&<p>{t(b.requirements.children||1)}{t(" children · Ages: ")}{t((b.requirements.ages||[]).join(', ')||'To confirm')}</p>}<p>{t("Budget: EGP ")}{t(b.requirements.minBudget||0)}–{t(b.requirements.budget)} / day</p><LiveInRoomDetails requirements={b.requirements} /></div>}<strong>{t(money(b.price))} / service</strong>{b.trialRequired&&<p>{t("Includes a trial service")}</p>}</Card>{error&&<p role="alert" className="flow-error">{t(error)}</p>}
 <div className="flow-toolbar"><Action secondary onClick={()=>{app.setPerson(b.helper);app.setHelperImage(bookingHelperPortrait(b,w,helperDirectory));patch({selectedBooking:b.id});go('/chats/conversation');}}>{t("Chat")}</Action><Action secondary to="/roles">{t("Switch role")}</Action></div>
 {expired&&<Card><h2>{t("Request expired")}</h2><p>{t("The scheduled time has passed.")}</p><Action secondary onClick={restart}>{t("Choose a new time")}</Action></Card>}
 {b.status==='Requested'&&!expired&&<Card><h2>{t("Waiting for a response")}</h2><p>{t("Review your request details while you wait for a response.")}</p>{provider&&<><Action onClick={()=>act('accept')}>{t("Accept request")}</Action><Action secondary onClick={()=>setView('changes')}>{t("Propose changes")}</Action><Action secondary onClick={()=>act('decline')}>{t("Decline request")}</Action></>}{owner&&<Action secondary onClick={()=>act('cancel')}>{t("Cancel request")}</Action>}</Card>}
 {view==='changes'&&<EditBookingTerms booking={b} close={()=>setView('')} submit={proposal=>{
   const helper=w.team.find(member=>member.id===b.helperId)||w.helper;
   if(modern&&!app.checkAppointment(b,proposal,helper))throw Error('Choose a time that fits the helper’s schedule.');
   update(id,'propose',{proposal});setError('');setView('');
 }}/>}
 {b.status==='Changes proposed'&&<Card><h2>{t("Review proposed changes")}</h2><TermsComparison booking={b}/>{(owner ? b.proposalBy!=='owner' : provider&&b.proposalBy==='owner')?<><Action onClick={()=>act('acceptChanges')}>{t("Accept changes")}</Action><Action secondary onClick={()=>setView('changes')}>{t("Suggest changes")}</Action><Action secondary onClick={()=>act('rejectChanges')}>{t("Decline changes")}</Action></>:<p>{t("Waiting for the other party’s decision.")}</p>}</Card>}
 {['Declined','Request closed','Cancelled','Replacement requested'].includes(b.status)&&<Card><h2>{t(b.status==='Replacement requested'?'Replacement requested':'Find another match')}</h2>
   {b.status==='Replacement requested'&&companyChannel(b,w,'owner')?<p>{t("The company will review eligible replacements for this booking.")}</p>:<>
     <p>{t("Your previous request is kept in your history.")}</p>{owner&&<Action onClick={restart}>{t("Browse other profiles")}</Action>}</>}
 </Card>}
 {b.status==='Accepted'&&<Card><h2>{t("Service agreement")}</h2><p>{t(b.helper)}{t(" will provide ")}{t(b.service.toLowerCase())}{t(" at ")}{t(b.address)}{t(" on ")}{t(b.date)}{t(" at ")}{t(b.time)}{t(" for ")}{t(money(b.price))}.</p><p>{t(b.trialRequired?'A trial visit is included. You can continue, request a replacement, or end the agreement.':'You can report a service issue for company support.')}</p>{modern&&<dl><div><dt>{t("House owner")}</dt><dd>{t(b.agreementAccepted?.owner?'Accepted':'Pending')}</dd></div><div><dt>{t("House helper")}</dt><dd>{t(b.agreementAccepted?.helper?'Accepted':'Pending')}</dd></div></dl>}{owner&&!b.agreementAccepted?.owner&&<Form label={t("Accept service agreement")} submit={()=>act('sign',modern?{}:{agreedAt:new Date().toISOString()})}><Check required>{t("I have reviewed the service, schedule and price.")}</Check></Form>}{owner&&modern&&<Action secondary onClick={()=>setView('changes')}>{t("Suggest changes")}</Action>}{owner&&<Action secondary onClick={()=>act('cancel')}>{t("Cancel request")}</Action>}</Card>}
 {b.status==='Agreement signed'&&<Card><h2>{t("Need equipment?")}</h2><p>{t("Add optional equipment or continue without it.")}</p>{[['Monitoring Camera',300],['Mobility Ramp',300]].map(([name,price])=><Check key={name} disabled={!owner} checked={equipment.includes(name)} onChange={e=>setEquipment(old=>e.target.checked?[...old,name]:old.filter(x=>x!==name))}>{t(name)} · {t(money(price))}</Check>)}{owner&&<Action onClick={()=>act('equipment',{equipment,equipmentTotal:equipment.length*300})}>{t(equipment.length?'Add equipment & continue':'Continue without equipment')}</Action>}</Card>}
 {b.status==='Summary ready'&&<Card><h2>{t("Booking summary")}</h2><dl><div><dt>{t("Service")}</dt><dd>{t(money(b.price))}</dd></div><div><dt>{t("Equipment")}</dt><dd>{t(money(b.equipmentTotal))}</dd></div><div><dt>{t("Total")}</dt><dd>{t(money(total))}</dd></div></dl>{owner&&<Form label={t("Confirm booking")} submit={v=>act('pay',{paid:total,paymentMethod:v.method,paidAt:new Date().toISOString(),paymentReference:uid()})}><Select label={t("Payment method")} name="method"><option value="Card">{t("Card")}</option><option value="Wallet">{t("Wallet")}</option></Select><Check required>{t("I have reviewed the booking details.")}</Check></Form>}</Card>}
 {b.status==='Confirmed'&&<Card tone="peach"><h2>{t("Booking confirmed")}</h2><p>{t("Booking total: ")}{t(money(b.paid))}.</p><p>{t("Your service is on the schedule. ")}{t(b.trialRequired?'The first visit is a trial.':'')}</p>{provider?<Action onClick={()=>act('start')}>{t("Start ")}{t(b.trialRequired?'trial':'service')}</Action>:<p>{t("The assigned helper can start the service from their schedule.")}</p>}<Action secondary to="/schedule">{t("View schedule")}</Action></Card>}
 {b.status==='Trial'&&<Card><h2>{t("How is your trial going?")}</h2>{owner?<><Action onClick={()=>act('continue')}>{t("Continue service")}</Action><Action secondary onClick={()=>act('replace')}>{t("Request replacement")}</Action><Action secondary onClick={()=>act('end')}>{t("End agreement")}</Action></>:<p>{t("Waiting for the owner's trial decision.")}</p>}</Card>}
 {b.status==='Active'&&<Card tone="mint"><h2>{t("Service in progress")}</h2><div className="flow-progress"><span>{t("Confirmed")}</span><span>{t("Started")}</span><span>{t("In progress")}</span></div>{provider&&<Action onClick={()=>act('complete',{completedAt:new Date().toISOString()})}>{t("Mark service complete")}</Action>}<Action secondary to="/flow/devices">{t("Connected devices")}</Action></Card>}
 {['Active','Trial','Completion pending','Completed','Reviewed'].includes(b.status)&&<ServiceProgress booking={b} onApproval={owner&&b.status==='Active'?act:undefined}/>}
 <CompanyContact booking={b}/>
 {['Active','Trial','Confirmed'].includes(b.status)&&(owner||(w.role==='helper'&&provider))&&<Action secondary onClick={()=>setView('issue')}>{t("Report an issue")}</Action>}
 {view==='issue'&&<Card><Form label={t("Save support request")} submit={v=>act('issue',{issue:v.issue})}><Textarea label={t("What happened?")} name="issue" required minLength={5}/></Form></Card>}
 {b.status==='Completion pending'&&<Card tone="mint"><h2>{t("Confirm service completion")}</h2><p>{t("The helper marked this service as completed.")}</p>{owner&&<Action onClick={()=>act('confirmCompletion',{completedAt:new Date().toISOString()})}>{t("Confirm Completion")}</Action>}</Card>}
 {b.status==='Issue reported'&&<Card><h2>{t("Company intervention")}</h2><p>{t(b.issue)}</p>{w.role==='company'?<><Action onClick={()=>act('resolve',{resolution:'Resolved by company'})}>{t("Resolve & resume service")}</Action><Action secondary onClick={()=>act('replace')}>{t("Arrange replacement")}</Action><Action secondary onClick={()=>act('end')}>{t("End agreement")}</Action></>:<p>{t("Your support request is saved.")}</p>}</Card>}
 {b.status==='Ended'&&<Card><h2>{t("Agreement ended")}</h2><p>{t("The next step is a refund / compensation review.")}</p>{(owner||w.role==='company')&&<Action onClick={()=>act('refund')}>{t("Request refund review")}</Action>}</Card>}
 {b.status==='Refund review'&&<Card><h2>{t("Refund / compensation review")}</h2><p>{t("Amount under review: ")}{t(money(b.paid))}</p>{w.role==='company'?<Form label={t("Record refund decision")} submit={v=>{if(Number(v.amount)>Number(b.paid||0))throw Error('Refund cannot exceed the recorded payment.');act('settleRefund',{refundAmount:Number(v.amount),refundReason:v.reason});}}><Input label={t("Refund amount (EGP)")} name="amount" type="number" min="0" max={b.paid||0} defaultValue={b.paid||0} required/><Textarea label={t("Decision notes")} name="reason" required/></Form>:<p>{t("Awaiting review.")}</p>}</Card>}
 {b.status==='Refunded'&&<Card><h2>{t("Review completed")}</h2><p>{t("Refund decision saved: ")}{t(money(b.refundAmount))}.</p><p>{t(b.refundReason)}</p><Action to={roleHomes[w.role]}>{t("Finish journey")}</Action></Card>}
 {['Completed','Reviewed'].includes(b.status)&&<Card tone="mint"><h2>{t("Service completed")}</h2><dl><div><dt>{t("Total")}</dt><dd>{t(money(total))}</dd></div><div><dt>{t("Recorded payment")}</dt><dd>{t(money(b.paid))}</dd></div><div><dt>{t("Balance")}</dt><dd>{t(money(Math.max(0,total-Number(b.paid||0))))}</dd></div></dl>{b.status==='Completed'&&owner&&<Form label={t("Submit review")} submit={v=>act('review',{review:{rating:Number(v.rating),text:v.text}})}><Select label={t("Rating")} name="rating">{[5,4,3,2,1].map(n=><option key={n} value={n}>{n}{t(" stars")}</option>)}</Select><Textarea label={t("Your review")} name="text" required minLength={3}/></Form>}{b.review&&<p>★ {t(b.review.rating)} · {t(b.review.text)}</p>}{owner&&<Action secondary onClick={rebook}>{t("Renew / rebook")}</Action>}<Action secondary to={roleHomes[w.role]}>{t("Finish journey")}</Action></Card>}
 <BookingActivity booking={b}/>
 </Shell>;
}

function HelperPages({ page }) {
 if (isProfessionalRoute(page)) return <HelperProfessional path={page}/>;
 if (page === '/helper/requests') return <Navigate to="/schedule?tab=Requests" replace/>;
 return <Navigate to="/account" replace/>;
}

function CompanyJobs() {
 const {w,patch}=useFlow();
 const decide=(application,status)=>patch({applications:w.applications.map(item=>item.id===application.id?{...item,status,decidedAt:new Date().toISOString()}:item)});
 return <Shell title={t("Jobs & applications")}><Card><h2>{t("Publish a job")}</h2><Form label={t("Publish job")} submit={v=>patch({jobs:[...w.jobs,{...v,price:Number(v.price),id:uid(),open:true}]})}><Input label={t("Job title")} name="title" required/><Select label={t("Service")} name="service">{services.map(s=><option key={s}>{s}</option>)}</Select><Textarea label={t("Requirements")} name="description" required/><Input label={t("Location / address")} name="address" required/><Input label={t("Date")} name="date" type="date" min={localDate()} required/><Input label={t("Time")} name="time" type="time" defaultValue="10:00" required/><Input label={t("Pay (EGP)")} name="price" type="number" min="100" defaultValue="450" required/></Form></Card><h2 className="flow-section">{t("Applications")}</h2>{w.applications.map(a=><Card key={a.id}><span className="flow-badge">{t(a.status)}</span><h2>{t(a.helper)}</h2><p>{t(a.title)}</p><p>{t(a.message)}</p>{a.status==='Applied'&&<><Action onClick={()=>decide(a,'Accepted')}>{t("Accept application")}</Action><Action secondary onClick={()=>decide(a,'Declined')}>{t("Decline application")}</Action></>}{a.bookingId&&<Action to={'/flow/bookings/'+a.bookingId}>{t("View agreement")}</Action>}</Card>)}{!w.applications.length&&<p className="flow-note">{t("Helper applications will appear here.")}</p>}<h2 className="flow-section">{t("Published jobs")}</h2>{w.jobs.map(j=><Card key={j.id}><h2>{t(j.title)}</h2><p>{t(j.open===false?'Closed':'Open')} · {t(money(j.price))}</p><Action secondary onClick={()=>patch({jobs:w.jobs.map(x=>x.id===j.id?{...x,open:x.open===false}:x)})}>{t(j.open===false?'Reopen job':'Close job')}</Action></Card>)}</Shell>;
}

function Checkout({ page }) {
 const {app,w,patch,go}=useFlow();const total=app.cart.reduce((sum,p)=>sum+p.quantity*p.price,0);
 if(page==='/orders')return <Shell title={t("Your orders")}>{w.orders.map(o=><Card key={o.id}><h2>{t("Order ")}{t(o.id.slice(0,8))}</h2><p>{t(o.status==='Confirmed'?'Saved':displayLabel(o.status))} · {t(money(o.total))}</p><Action to={'/orders/'+o.id}>{t("View order")}</Action></Card>)}{!w.orders.length&&<Empty text={t("No orders yet.")} to="/store" action="Explore store"/>}</Shell>;
 if(page.startsWith('/orders/')){
   const o=w.orders.find(o=>o.id===page.split('/')[2]);
   return <Shell title={t("Order confirmation")}>{o?<><Hero title={t("Your order details are saved.")} text={t("Everything in one place, ready to review.")}/>{o.items.map(i=><Card key={i.key}><h2>{t(i.name)}</h2><p>{t(i.quantity)} × {t(money(i.price))}</p></Card>)}<Card><p>{t(o.address)}</p><p>{t(displayLabel(o.payment))}</p><strong>{t("Total ")}{t(money(o.total))}</strong></Card><Action to="/store">{t("Continue shopping")}</Action><Action secondary to="/orders">{t("Order history")}</Action></>:<Empty text={t("Order not found.")} to="/orders"/>}</Shell>;
 }
 return <Shell title={t("Checkout")} subtitle={t("Delivery and order summary")}>{!app.cart.length?<Empty text={t("Your cart is empty.")} to="/store" action="Explore store"/>:<><Card><h2>{t(app.cart.reduce((s,i)=>s+i.quantity,0))}{t(" items")}</h2><strong>{t(money(total))}</strong></Card><Form label={t("Confirm order")} submit={v=>{const order={id:uid(),items:app.cart.map(p=>({...p})),total,...v,status:'Confirmed',createdAt:new Date().toISOString()};patch({orders:[...w.orders,order]});app.setCart([]);go('/orders/'+order.id);}}><Input label={t("Delivery address")} name="address" minLength={8} required/><Input label={t("Contact phone")} name="phone" type="tel" required pattern="[+0-9 ]{10,20}" defaultValue={w.phone}/><Select label={t("Payment method")} name="payment"><option value="Card">{t("Card")}</option><option value="Cash on delivery">{t("Cash on delivery")}</option></Select><Check required>{t("I have reviewed my order details.")}</Check></Form></>}</Shell>;
}
function Devices({ page }) {
 const {w,patch,app}=useFlow();const [zoom,setZoom]=useState(1);
 if(page.startsWith('/flow/device/')){
   const d=w.devices.find(d=>d.id===page.split('/')[3]);
   return <Shell title={t(d?.name||'Device not found')}>{d?<><span className="flow-badge">{t(d.online?'Available':'Offline')}</span>{d.online?<ImageExplorer src="/assets/living-room.png" alt={t("Living room preview")} cover/>:<Empty text={t("This camera is offline. Check power and connection.")}/>}<Action to="/flow/devices">{t("Back to devices")}</Action></>:<Action to="/flow/devices">{t("Connected devices")}</Action>}</Shell>;
 }
 return <Shell title={t("Connected devices")}><Hero title={t("Stay close to home.")} text={t("Choose a device to inspect its room preview.")} image="/assets/c4d8a.png"/>{w.devices.map(d=><Card key={d.id}><span className="flow-badge">{t(d.online?'Online':'Offline')}</span><h2>{t(d.name)}</h2><Action to={'/flow/device/'+d.id}>{t("Select device")}</Action></Card>)}<Check checked={w.cameraAlerts} onChange={e=>patch({cameraAlerts:e.target.checked})}>{t("Camera alerts")}</Check><Action secondary onClick={()=>app.setToast(w.devices.some(d=>!d.online)?'Bedroom camera is offline. Your other cameras are available.':'All cameras are available.')}>{t("Recent alerts")}</Action></Shell>;
}
function Assistant() {
 const {app}=useFlow(); const [question,setQuestion]=useState(''); const [answer,setAnswer]=useState('');
 return <Shell title={t("Home assistant")}><Hero title={t("What can we help you find?")} text={t("Quick guidance for your MAZBOT journey.")} image="/assets/b713a.png"/><Form label={t("Ask")} submit={()=>setAnswer(/camera|monitor/i.test(question)?'Open Connected devices to inspect a camera preview. Offline cameras need their power and connection checked.':/book|helper|clean/i.test(question)?'Choose a service, enter your requirements and schedule, then compare helpers. Your request appears in Schedule while the helper responds.':/pay|refund/i.test(question)?'Payment and refund status appear in your booking details. Company support reviews ended agreements.':'You can browse services, track bookings in Schedule, or contact company support using the links below.')}><Input label={t("Your question")} value={question} onChange={e=>setQuestion(e.target.value)} required/></Form>{answer&&<Card><p role="status">{answer}</p></Card>}<Action secondary to="/services">{t("Find a helper")}</Action><Action secondary to="/flow/devices">{t("Connected devices")}</Action><Action secondary to="/flow/support">{t("Contact support")}</Action></Shell>;
}
